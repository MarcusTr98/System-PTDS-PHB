import QRCode from 'qrcode';
import { validate } from '../shared/schemas.js';
import { scanKey, scanEntry, qrChange } from './schemas.js';
import { pool } from '../db/database.js';
import { HttpError, readJson } from '../shared/http-errors.js';
import { hashCode, limit } from '../realtime/request.js';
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

export async function manageQr(req, code, json, res) {
  if (req.method === 'POST') {
    const { action, revision } = validate(qrChange, await readJson(req, 256), 'Thao tác không hợp lệ.');
    const updated = await pool.query(
      'UPDATE sites SET qr_enabled=$2,qr_key=gen_random_uuid() WHERE code=$1 AND NOT is_example AND md5(qr_key::text)=$3',
      [code, action === 'rotate', revision]
    );
    if (!updated.rowCount)
      return json(res, 409, {
        message: 'Mã QR đã thay đổi hoặc điểm không còn tồn tại. Hãy tải lại danh sách.',
      });
    req.auditTarget = action + ' QR · ' + code;
    return json(res, 200, { ok: true });
  }
  if (req.method === 'GET') {
    const baseUrl = process.env.APP_PUBLIC_URL || 'http://localhost:' + (process.env.PORT || 3000);
    const site = (
      await pool.query('SELECT qr_key FROM sites WHERE qr_enabled AND code=$1 AND NOT is_example', [
        code,
      ])
    ).rows[0];
    if (!site) return json(res, 404, { message: 'Không có điểm sơ tán này.' });
    const link = new URL('/?diem=' + site.qr_key + '#page/public', baseUrl);
    const svg = await QRCode.toString(link.href, { type: 'svg', margin: 4, width: 400 });
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
    return res.end(svg);
  }
}
