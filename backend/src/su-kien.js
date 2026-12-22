import { readJson } from './http-errors.js';
import { IncidentConflict } from './incident-transaction.js';
import { pool } from './database.js';
export async function currentIncident() {
  const r = await pool.query(`SELECT id,name,type,starts_at FROM incidents
    WHERE mode='thuc' AND status='dang_dien_ra' ORDER BY starts_at DESC LIMIT 1`);
  return r.rows[0] || null;
}
export async function handleIncidents(req, path, json, res) {
  if (path !== '/api/su-kien/hien-tai' && path !== '/api/su-kien/ket-thuc') return false;
  if (path === '/api/su-kien/hien-tai' && req.method === 'GET')
    return json(res,200,{data:await currentIncident()});
  if (req.method !== 'POST') return false;
  const body = await readJson(req, 2000);
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query('LOCK TABLE incidents IN SHARE ROW EXCLUSIVE MODE');
    const active = await c.query("SELECT id FROM incidents WHERE mode='thuc' AND status='dang_dien_ra' FOR UPDATE");
    if (path === '/api/su-kien/ket-thuc') {
      if (active.rowCount === 1 && body.incidentId !== active.rows[0].id) throw new IncidentConflict();
      if (active.rowCount !== 1) { await c.query('ROLLBACK'); return json(res,409,{message:'Chưa có một sự kiện đang mở.'}); }
      const pending = await c.query(`SELECT
        (SELECT count(*)::int FROM sos_reports WHERE incident_id=$1 AND status <> 'da_ket_thuc')  + (SELECT count(*)::int FROM citizen_status_reports WHERE incident_id=$1 AND status='can_ho_tro' AND completed_at IS NULL) AS reports,
        (SELECT count(*)::int FROM orders WHERE incident_id=$1 AND status <> 'da_dong') AS orders`, [active.rows[0].id]);
      if (pending.rows[0].reports || pending.rows[0].orders) {
        await c.query('ROLLBACK');
        return json(res, 409, { message: 'Còn tin hoặc lệnh chưa kết thúc. Hoàn tất trước khi kết thúc sự kiện.', pending: pending.rows[0] });
      }
      await c.query("UPDATE incidents SET status='da_ket_thuc',ends_at=now() WHERE id=$1",[active.rows[0].id]);
    } else {
      const b = body;
      if(typeof b.name!=='string'||!b.name.trim()||b.name.length>200||typeof b.type!=='string'||!b.type.trim()||b.type.length>80) {
        await c.query('ROLLBACK'); return json(res,400,{message:'Nhập tên và loại sự kiện.'});
      }
      if(active.rowCount) { await c.query('ROLLBACK'); return json(res,409,{message:'Đã có sự kiện đang mở.'}); }
      await c.query(`INSERT INTO incidents(name,type,mode,status,starts_at)
        VALUES ($1,$2,'thuc','dang_dien_ra',now())`,[b.name.trim(),b.type.trim()]);
    }
    await c.query('COMMIT');
    return json(res,200,{message:path.endsWith('ket-thuc')?'Đã kết thúc sự kiện.':'Đã mở sự kiện.'});
  } catch(e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
