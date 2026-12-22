import { readJson } from './http-errors.js';
import { lockActiveIncident } from './incident-transaction.js';
import { pool } from './database.js';
import { orderTransition } from './workflow.js';
import { notify } from './diem-so-tan.js';

async function audit(client, action, id, staffId) {
  await client.query(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, occurred_at, summary)
    VALUES ($3, $1, 'orders', $2, now(), 'Lệnh điều hành')`, [action, id, staffId]);
}
export async function handleOrders(req, path, json, res) {
  const incident = req.incidentId;
  const base = '/api/dieu-hanh/lenh';
  if (path === base && req.method === 'GET') {
    const r = await pool.query(`SELECT o.id, EXISTS(SELECT FROM audit_events e WHERE e.entity_type='orders' AND e.entity_id=o.id AND e.action='tao_nhap' AND e.actor_id<>$2) AS independent, o.title, o.summary, o.status, o.published_at, o.created_at,
      COALESCE(json_agg(json_build_object('areaId', a.id, 'areaName', a.name,
      'acknowledgedAt', x.acknowledged_at, 'report', x.report) ORDER BY a.code)
      FILTER (WHERE a.id IS NOT NULL), '[]') AS recipients
      FROM orders o LEFT JOIN order_recipients x ON x.order_id=o.id
      LEFT JOIN areas a ON a.id=x.area_id WHERE o.incident_id=$1
      GROUP BY o.id ORDER BY o.created_at DESC`, [incident,req.user.staff_id]);
    return json(res, 200, { data: r.rows });
  }
  if (req.method !== 'POST') return false;
  if (path === base) {
    if(!req.user.staff_id)return json(res,403,{message:'Cần liên kết hồ sơ cán bộ trước khi lập lệnh.'});
    const b = await readJson(req);
    if (typeof b.title !== 'string' || !b.title.trim() || b.title.length > 200 ||
        typeof b.summary !== 'string' || !b.summary.trim() || b.summary.length > 2000 ||
        !Array.isArray(b.areaIds) || !b.areaIds.length || b.areaIds.length > 100 ||
        b.areaIds.some(x => typeof x !== 'string' || !/^[0-9a-f-]{36}$/i.test(x)))
      return json(res, 400, { message: 'Nhập tiêu đề, nội dung và chọn ít nhất một tổ.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await lockActiveIncident(client, incident);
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
      await audit(client, 'tao_nhap', id, req.user.staff_id);
      await client.query('COMMIT');
      return json(res, 200, { id, message: 'Đã lưu lệnh nháp.' });
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  const match = path.match(/^\/api\/dieu-hanh\/lenh\/([0-9a-f-]{36})$/i);
  if (!match) return false;
  const b = await readJson(req);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
      await lockActiveIncident(client, incident);
    const row = await client.query('SELECT status FROM orders WHERE id=$1 AND incident_id=$2 FOR UPDATE', [match[1], incident]);
    if (!row.rowCount) { await client.query('ROLLBACK'); return json(res, 404, { message: 'Không tìm thấy lệnh.' }); }
    const status = row.rows[0].status;
    const next = orderTransition(b.action, status);
    if (next) {
      if(['duyet','phat'].includes(b.action)){
        const author=await client.query("SELECT actor_id FROM audit_events WHERE entity_type='orders' AND entity_id=$1 AND action='tao_nhap'",[match[1]]);
        if(!['admin','chihuypho'].includes(req.user.username)||!req.user.staff_id||
          (b.action==='duyet'&&(!author.rows[0]?.actor_id||author.rows[0].actor_id===req.user.staff_id))){
          await client.query('ROLLBACK');
          return json(res,403,{message:'Cần chỉ huy có hồ sơ, người duyệt khác người lập. Tạo lại nháp nếu thiếu tác giả.'});
        }
      }
      if (b.action === 'dong') {
        const pending = await client.query('SELECT count(*)::int AS n FROM order_recipients WHERE order_id=$1 AND reported_at IS NULL', [match[1]]);
        if (pending.rows[0].n) { await client.query('ROLLBACK'); return json(res, 409, { message: 'Còn tổ chưa báo cáo.' }); }
      }
      await client.query(`UPDATE orders SET status=$1,
        approved_by=CASE WHEN $2='duyet' THEN $4 ELSE approved_by END,
        published_at=CASE WHEN $2='phat' THEN now() ELSE published_at END WHERE id=$3`,
        [next[1], b.action, match[1],req.user.staff_id]);
      if (b.action === 'phat') await notify(client, 'lenh_da_phat', incident);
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
    await audit(client, b.action, match[1], req.user.staff_id);
    await client.query('COMMIT');
    return json(res, 200, { message: 'Đã cập nhật lệnh.' });
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
