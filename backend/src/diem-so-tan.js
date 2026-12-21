import { pool } from './database.js';
import QRCode from 'qrcode';
const incident = '00000000-0000-4000-8000-000000000601';
const operator = "md5('hongbang-demo:role:TRUC_BAN')::uuid";
async function bodyOf(req) {
  let s = '';
  for await (const chunk of req) {
    s += chunk.toString();
    if (s.length > 12000) throw new Error('Nội dung quá dài.');
  }
  return JSON.parse(s);
}
export async function notify(client, type, channel = 'trong_ung_dung') {
  await client.query(`INSERT INTO notifications (incident_id,event_type,recipient_ref,channel,status,sent_at)
    VALUES ($1,$2,'can_bo_dien_tap',$3,'moi',now())`, [incident, type, channel]);
}
export async function handleSites(req, path, json, res) {
  const base = '/api/dien-tap/diem';
  if (path === base && req.method === 'GET') {
    const r = await pool.query(`SELECT s.code, s.name, s.capacity,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count WHEN v.direction='di' THEN -v.count ELSE 0 END),0)::int AS occupied
      FROM sites s LEFT JOIN shelter_visits v ON v.site_id=s.id AND v.incident_id=$1
      WHERE s.code ~ '^MINH-HOA-T[1-5]$' GROUP BY s.id ORDER BY s.code`, [incident]);
    return json(res, 200, { data: r.rows });
  }
  const qr = path.match(/^\/api\/dien-tap\/diem\/(MINH-HOA-T[1-5])\/qr$/);
  if (qr && req.method === 'GET') {
    const baseUrl = process.env.APP_PUBLIC_URL || 'http://localhost:' + (process.env.PORT || 3000);
    const svg = await QRCode.toString(new URL('/?diem=' + qr[1], baseUrl).toString(), { type: 'svg', margin: 2 });
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
    return res.end(svg);
  }
  const visit = path.match(/^\/api\/dien-tap\/diem\/(MINH-HOA-T[1-5])\/luot$/);
  if (visit && req.method === 'POST') {
    const b = await bodyOf(req);
    if (!['den','di'].includes(b.direction) || !Number.isInteger(b.count) || b.count < 1 || b.count > 1000 ||
        typeof b.requestId !== 'string' || !b.requestId || b.requestId.length > 100)
      return json(res, 400, { message: 'Kiểm tra loại lượt và số người.' });
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const site = await c.query('SELECT id,capacity FROM sites WHERE code=$1 FOR UPDATE', [visit[1]]);
      if (!site.rowCount) { await c.query('ROLLBACK'); return json(res,404,{message:'Không tìm thấy điểm.'}); }
      const id = site.rows[0].id;
      const old = await c.query('SELECT id FROM shelter_visits WHERE client_request_id=$1', [b.requestId]);
      if (old.rowCount) { await c.query('ROLLBACK'); return json(res,200,{message:'Lượt đã được ghi nhận.'}); }
      const total = await c.query(`SELECT COALESCE(sum(CASE WHEN direction='den' THEN count ELSE -count END),0)::int AS n
        FROM shelter_visits WHERE incident_id=$1 AND site_id=$2`, [incident,id]);
      const after = total.rows[0].n + (b.direction === 'den' ? b.count : -b.count);
      if (after < 0 || (site.rows[0].capacity != null && after > site.rows[0].capacity)) {
        await c.query('ROLLBACK'); return json(res,409,{message:'Số người sau cập nhật vượt sức chứa hoặc nhỏ hơn 0.'});
      }
      await c.query(`INSERT INTO shelter_visits (incident_id,site_id,direction,count,client_request_id,recorded_at,operator_id)
        VALUES ($1,$2,$3,$4,$5,now(),${operator})`, [incident,id,b.direction,b.count,b.requestId]);
      if (site.rows[0].capacity && after >= site.rows[0].capacity * .9)
        await notify(c, 'diem_gan_day');
      await c.query('COMMIT');
      return json(res,200,{message:'Đã ghi nhận lượt diễn tập.'});
    } catch(e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  }
  const need = path.match(/^\/api\/dien-tap\/diem\/(MINH-HOA-T[1-5])\/nhu-cau$/);
  if (need && req.method === 'POST') {
    const b = await bodyOf(req);
    if (!['nuoc','thuc_an','y_te','dien','khac'].includes(b.category) ||
      !Number.isInteger(b.quantity) || b.quantity < 1 || typeof b.unit !== 'string' || !b.unit.trim() || b.unit.length > 30)
      return json(res,400,{message:'Kiểm tra nhóm, số lượng và đơn vị.'});
    const r = await pool.query(`INSERT INTO site_needs (incident_id,site_id,category,quantity,unit,status)
      SELECT $1,id,$2,$3,$4,'moi' FROM sites WHERE code=$5 RETURNING id`, [incident,b.category,b.quantity,b.unit.trim(),need[1]]);
    return json(res,r.rowCount ? 200 : 404,{message:r.rowCount ? 'Đã ghi nhu cầu.' : 'Không tìm thấy điểm.'});
  }
  if (path === '/api/dien-tap/thong-bao' && req.method === 'GET') {
    const r = await pool.query(`SELECT id,event_type,status,created_at FROM notifications
      WHERE incident_id=$1 AND channel='trong_ung_dung' ORDER BY created_at DESC LIMIT 100`, [incident]);
    return json(res,200,{data:r.rows});
  }
  const read = path.match(/^\/api\/dien-tap\/thong-bao\/([0-9a-f-]{36})$/i);
  if (read && req.method === 'POST') {
    await pool.query("UPDATE notifications SET status='da_doc' WHERE id=$1 AND incident_id=$2 AND channel='trong_ung_dung'", [read[1],incident]);
    return json(res,200,{message:'Đã đánh dấu đã đọc.'});
  }
  return false;
}
