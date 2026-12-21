import { pool } from './database.js';
import { notify } from './diem-so-tan.js';
const incident = '00000000-0000-4000-8000-000000000601';
const actor = "md5('hongbang-demo:role:TRUC_BAN')::uuid";
async function bodyOf(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk.toString();
    if (text.length > 16000) throw new Error('Nội dung quá dài.');
  }
  try { return JSON.parse(text); } catch { throw new Error('Nội dung chưa đúng định dạng.'); }
}
async function audit(client, action, id) {
  await client.query(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, occurred_at, summary)
    VALUES (${actor}, $1, 'orders', $2, now(), 'Lệnh diễn tập')`, [action, id]);
}
export async function handleOrders(req, path, json, res) {
  const base = '/api/dien-tap/lenh';
  if (path === base && req.method === 'GET') {
    const r = await pool.query(`SELECT o.id, o.title, o.summary, o.status, o.published_at,
      COALESCE(json_agg(json_build_object('areaId', a.id, 'areaName', a.name,
      'acknowledgedAt', x.acknowledged_at, 'report', x.report) ORDER BY a.code)
      FILTER (WHERE a.id IS NOT NULL), '[]') AS recipients
      FROM orders o LEFT JOIN order_recipients x ON x.order_id=o.id
      LEFT JOIN areas a ON a.id=x.area_id WHERE o.incident_id=$1
      GROUP BY o.id ORDER BY o.created_at DESC`, [incident]);
    return json(res, 200, { data: r.rows });
  }
  if (req.method !== 'POST') return false;
  if (path === base) {
    const b = await bodyOf(req);
    if (typeof b.title !== 'string' || !b.title.trim() || b.title.length > 200 ||
        typeof b.summary !== 'string' || !b.summary.trim() || b.summary.length > 2000 ||
        !Array.isArray(b.areaIds) || !b.areaIds.length || b.areaIds.length > 100 ||
        b.areaIds.some(x => typeof x !== 'string' || !/^[0-9a-f-]{36}$/i.test(x)))
      return json(res, 400, { message: 'Nhập tiêu đề, nội dung và chọn ít nhất một tổ.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const ids = [...new Set(b.areaIds)];
      const found = await client.query('SELECT id FROM areas WHERE id=ANY($1::uuid[])', [ids]);
      if (found.rowCount !== ids.length) {
        await client.query('ROLLBACK');
        return json(res, 400, { message: 'Có tổ dân phố chưa tồn tại.' });
      }
      const order = await client.query(`INSERT INTO orders (incident_id, title, summary, status)
        VALUES ($1,$2,$3,'nhap') RETURNING id`, [incident, b.title.trim(), b.summary.trim()]);
      const id = order.rows[0].id;
      await client.query(`INSERT INTO order_recipients (order_id, area_id)
        SELECT $1, unnest($2::uuid[])`, [id, ids]);
      await audit(client, 'tao_nhap', id);
      await client.query('COMMIT');
      return json(res, 200, { id, message: 'Đã lưu lệnh nháp.' });
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  const match = path.match(/^\/api\/dien-tap\/lenh\/([0-9a-f-]{36})$/i);
  if (!match) return false;
  const b = await bodyOf(req);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const row = await client.query('SELECT status FROM orders WHERE id=$1 AND incident_id=$2 FOR UPDATE', [match[1], incident]);
    if (!row.rowCount) { await client.query('ROLLBACK'); return json(res, 404, { message: 'Không tìm thấy lệnh.' }); }
    const status = row.rows[0].status;
    const next = { duyet: ['nhap','da_duyet'], phat: ['da_duyet','da_phat'], dong: ['da_phat','da_dong'] }[b.action];
    if (next && status === next[0]) {
      if (b.action === 'dong') {
        const pending = await client.query('SELECT count(*)::int AS n FROM order_recipients WHERE order_id=$1 AND reported_at IS NULL', [match[1]]);
        if (pending.rows[0].n) { await client.query('ROLLBACK'); return json(res, 409, { message: 'Còn tổ chưa báo cáo.' }); }
      }
      await client.query(`UPDATE orders SET status=$1,
        approved_by=CASE WHEN $2='duyet' THEN ${actor} ELSE approved_by END,
        published_at=CASE WHEN $2='phat' THEN now() ELSE published_at END WHERE id=$3`,
        [next[1], b.action, match[1]]);
      if (b.action === 'phat') await notify(client, 'lenh_da_phat');
    } else if (status === 'da_phat' && ['xac_nhan','bao_cao'].includes(b.action) && typeof b.areaId === 'string') {
      let result;
      if (b.action === 'xac_nhan') {
        result = await client.query(`UPDATE order_recipients SET acknowledged_at=COALESCE(acknowledged_at,now())
          WHERE order_id=$1 AND area_id=$2 RETURNING id`, [match[1], b.areaId]);
      } else {
        if (typeof b.report !== 'string' || !b.report.trim() || b.report.length > 2000) {
          await client.query('ROLLBACK'); return json(res, 400, { message: 'Nhập báo cáo tối đa 2.000 ký tự.' });
        }
        result = await client.query(`UPDATE order_recipients SET report=$1, reported_at=now()
          WHERE order_id=$2 AND area_id=$3 AND acknowledged_at IS NOT NULL AND reported_at IS NULL RETURNING id`,
          [b.report.trim(), match[1], b.areaId]);
      }
      if (!result.rowCount) { await client.query('ROLLBACK'); return json(res, 409, { message: 'Tổ chưa xác nhận hoặc đã báo cáo.' }); }
    } else { await client.query('ROLLBACK'); return json(res, 409, { message: 'Lệnh chưa ở trạng thái phù hợp.' }); }
    await audit(client, b.action, match[1]);
    await client.query('COMMIT');
    return json(res, 200, { message: 'Đã cập nhật lệnh diễn tập.' });
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
