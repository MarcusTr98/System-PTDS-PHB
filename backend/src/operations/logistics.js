import { validate } from '../shared/schemas.js';
import { scanKey, scanEntry, stockChange, stockQuery } from './schemas.js';
import { cabinetHistory } from './read-repository.js';
import { pool } from '../db/database.js';
import { HttpError, readJson } from '../shared/http-errors.js';
import { hashCode, limit } from '../realtime/priority.js';
import { currentIncident } from './su-kien.js';
import { withIncidentTransaction } from '../db/incident-transaction.js';

const error = (message, status = 400) => {
  throw new HttpError(status, message);
};
export async function scanSite(req, json, res) {
  if (req.method !== 'POST') error('Chỉ nhận yêu cầu POST.', 405);
  limit(req, 'scan', 180);
  const b = await readJson(req, 2000);
  validate(scanKey, b, 'Mã điểm không hợp lệ.');
  const event = await currentIncident();
  if (!event) error('Chưa mở sự kiện tiếp nhận.', 409);
  if (b.direction && b.incidentId !== event.id) error('Đợt tiếp nhận đã thay đổi. Quét lại mã.', 409);
  const token = hashCode(event.id + b.device);
  const result = await withIncidentTransaction(pool, event.id, async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [token]);
    const site = (
      await c.query(
        'SELECT id,name,address,capacity FROM sites WHERE qr_enabled AND qr_key=$1 AND NOT is_example FOR UPDATE',
        [b.key]
      )
    ).rows[0];
    if (!site) error('Mã điểm không còn hiệu lực.', 404);
    req.auditTarget = site.id;
    const active = (
      await c.query(
        `SELECT site_id,sum(CASE WHEN direction='den' THEN count ELSE -count END)::int AS n
      FROM shelter_visits WHERE incident_id=$1 AND qr_hash=$2 GROUP BY site_id
      HAVING sum(CASE WHEN direction='den' THEN count ELSE -count END)>0`,
        [event.id, token]
      )
    ).rows[0];
    if (active && active.site_id !== site.id)
      error('Bạn đang được ghi nhận tại điểm khác. Hãy xác nhận rời điểm đó trước.', 409);
    const total = (
      await c.query(
        `SELECT coalesce(sum(CASE WHEN direction='den' THEN count ELSE -count END),0)::int n
      FROM shelter_visits WHERE incident_id=$1 AND site_id=$2 AND qr_hash IS NULL`,
        [event.id, site.id]
      )
    ).rows[0].n;
    const info = {
      name: site.name,
      address: site.address,
      incidentId: event.id,
      event: event.name,
      capacity: site.capacity,
      occupied: total,
      inside: active?.n || 0,
    };
    if (!b.direction) return info;
    validate(scanEntry, b, 'Kiểm tra số người, từ 1 đến 100.');
    const requestId = 'qr-' + hashCode(token + b.requestId);
    const old = (await c.query('SELECT * FROM shelter_visits WHERE client_request_id=$1', [requestId]))
      .rows[0];
    if (old) {
      if (old.site_id !== site.id || old.direction !== b.direction || old.count !== b.count)
        error('Lượt đã ghi với nội dung khác.', 409);
      return info;
    }
    const arrival = b.direction === 'den';
    if (arrival && site.capacity == null)
      error('Điểm chưa xác nhận sức chứa. Liên hệ cán bộ tại điểm.', 409);
    if (arrival && active) error('Đã ghi nhận đến. Không cần quét thêm.', 409);
    if (!arrival && b.count > info.inside) error('Số người đi vượt số đã đăng ký.', 409);
    const after = total + (arrival ? b.count : -b.count);
    if (arrival && site.capacity != null && after > site.capacity)
      error('Không đủ chỗ theo sức chứa xác nhận. Liên hệ cán bộ tại điểm.', 409);
    await c.query(
      `INSERT INTO shelter_visits(incident_id,site_id,direction,count,client_request_id,recorded_at,qr_hash)
      VALUES($1,$2,$3,$4,$5,now(),$6)`,
      [event.id, site.id, b.direction, b.count, requestId, token]
    );

    return { ...info, inside: info.inside + (arrival ? b.count : -b.count) };
  });
  return json(res, 200, { data: result });
}

export async function stock(req, json, res) {
  if (req.method === 'GET') {
    const q = new URL(req.url, 'http://localhost').searchParams;
    const id = q.get('id'),
      before = q.get('before');
    validate(stockQuery, { id, before }, 'Chọn tủ hợp lệ.');
    const { rows } = await cabinetHistory(id, before);
    return json(res, 200, { data: rows });
  }
  if (req.method !== 'POST') error('Sai phương thức.', 405);
  const { id, item, action, count, note, requestId, expected } = validate(
    stockChange,
    await readJson(req, 3000),
    'Kiểm tra tủ, vật tư, số lượng và ghi chú.'
  );
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    if (!(await c.query('SELECT id FROM cabinets WHERE id=$1 FOR UPDATE', [id])).rowCount)
      error('Không tìm thấy tủ.', 404);
    const prior = (await c.query('SELECT * FROM cabinet_log WHERE request_id=$1', [requestId])).rows[0];
    const rows = (
      await c.query('SELECT id,quantity FROM cabinet_items WHERE cabinet_id=$1 AND item_name=$2', [
        id,
        item,
      ])
    ).rows;
    if (rows.length > 1) error('Có nhiều bản ghi cùng vật tư. Cần đối chiếu.', 409);
    const current = rows[0]?.quantity ?? null;
    if (prior) {
      if (
        prior.cabinet_id !== id ||
        prior.item !== item ||
        prior.action !== action ||
        prior.note !== note.trim() ||
        (action === 'Kiểm kê' ? prior.after_count : Math.abs(prior.after_count - prior.before_count)) !==
          count
      )
        error('Mã thao tác đã sử dụng.', 409);
    } else {
      if (expected !== current) error('Tồn kho đã thay đổi. Cập nhật lại trước khi ghi.', 409);
      if (current === null && action !== 'Kiểm kê')
        error('Cần kiểm kê lần đầu trước khi xuất hoặc nhập.', 409);
      const next = action === 'Kiểm kê' ? count : current + (action === 'Nhập' ? count : -count);
      if (next < 0 || next > 2147483647) error('Số lượng vượt phạm vi tồn kho.', 409);
      await c.query(
        "SELECT set_config('hb.actor',$1,true),set_config('hb.stock_action',$2,true),set_config('hb.stock_note',$3,true),set_config('hb.stock_request',$4,true)",
        [req.user.username, action, note.trim(), requestId]
      );
      if (rows.length)
        await c.query(
          "UPDATE cabinet_items SET quantity=$1,checked_at=CASE WHEN $2='Kiểm kê' THEN now() ELSE checked_at END WHERE id=$3",
          [next, action, rows[0].id]
        );
      else
        await c.query(
          'INSERT INTO cabinet_items(cabinet_id,item_name,quantity,checked_at) VALUES($1,$2,$3,now())',
          [id, item, next]
        );
    }
    await c.query('COMMIT');
    return json(res, 200, {
      message: 'Đã ghi ' + action.toLowerCase() + ' ' + item.toLowerCase() + '.',
    });
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
