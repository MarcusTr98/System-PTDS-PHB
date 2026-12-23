import { readJson } from '../shared/http-errors.js';
import { lockActiveIncident, withIncidentTransaction } from '../db/incident-transaction.js';
import { pool } from '../db/database.js';
import QRCode from 'qrcode';
import { visitTotalAfter } from '../shared/workflow.js';

export async function notify(client, type, incident, channel = 'trong_ung_dung') {
  await client.query(`INSERT INTO notifications (incident_id,event_type,recipient_ref,channel,status,sent_at)
    VALUES ($1,$2,'can_bo',$3,'moi',now())`, [incident, type, channel]);
}
export async function handleSites(req, path, json, res) {
  const incident = req.incidentId;
  const base = '/api/dieu-hanh/diem';
  if (path === base && req.method === 'GET') {
    const r = await pool.query(`SELECT s.qr_enabled,CASE WHEN $2::boolean THEN md5(s.qr_key::text) END AS qr_revision,s.code, s.name, s.capacity,s.address,s.latitude,s.longitude,coalesce((SELECT name FROM staff WHERE id=s.manager_id),s.manager) AS manager,s.approach,s.assumptions,s.photo,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END) FILTER(WHERE v.qr_hash IS NOT NULL),0)::int AS qr_count,
      (SELECT json_agg(json_build_object('category',category,'quantity',quantity,'unit',unit)) FROM site_needs WHERE site_id=s.id AND incident_id=$1) AS needs,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count WHEN v.direction='di' THEN -v.count ELSE 0 END) FILTER(WHERE v.qr_hash IS NULL),0)::int AS occupied
      FROM sites s LEFT JOIN shelter_visits v ON v.site_id=s.id AND v.incident_id=$1
      WHERE s.is_example=false GROUP BY s.id ORDER BY s.code`, [incident,req.user.access_group==='command']);
    const qrReady = /^https:\/\//i.test(process.env.APP_PUBLIC_URL || '');
    return json(res, 200, { data: r.rows, qrReady, incidentId:incident });
  }
  const qr = path.match(/^\/api\/dieu-hanh\/diem\/([A-Za-z0-9_-]+)\/qr$/);
  if(qr&&req.method==='POST'){
    const {action,revision}=await readJson(req,256);
    if(!['rotate','revoke'].includes(action))return json(res,400,{message:'Thao tác không hợp lệ.'});
    const updated=await pool.query('UPDATE sites SET qr_enabled=$2,qr_key=gen_random_uuid() WHERE code=$1 AND NOT is_example AND md5(qr_key::text)=$3',[qr[1],action==='rotate',revision]);
    if(!updated.rowCount)return json(res,409,{message:'Mã QR đã thay đổi hoặc điểm không còn tồn tại. Hãy tải lại danh sách.'});
    req.auditTarget=action+' QR · '+qr[1];
    return json(res,200,{ok:true});
  }
  if (qr && req.method === 'GET') {
    const baseUrl = process.env.APP_PUBLIC_URL || 'http://localhost:' + (process.env.PORT || 3000);
    const site=(await pool.query('SELECT qr_key FROM sites WHERE qr_enabled AND code=$1 AND NOT is_example',[qr[1]])).rows[0];
    if(!site)return json(res,404,{message:'Không có điểm sơ tán này.'});
    const link=new URL('/?diem='+site.qr_key+'#page/public',baseUrl);
    const svg=await QRCode.toString(link.href,{type:'svg',margin:4,width:400});
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
    return res.end(svg);
  }
  const visit = path.match(/^\/api\/dieu-hanh\/diem\/([A-Za-z0-9_-]+)\/luot$/);
  if (visit && req.method === 'POST') {
    const b = await readJson(req, 12000);
    if (!['den','di'].includes(b.direction) || !Number.isInteger(b.count) || b.count < 1 || b.count > 1000 ||
        typeof b.requestId !== 'string' || b.requestId.startsWith('qr-') || !b.requestId || b.requestId.length > 100)
      return json(res, 400, { message: 'Kiểm tra loại lượt và số người.' });
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await lockActiveIncident(c, incident);
      const site = await c.query('SELECT id,capacity FROM sites WHERE code=$1 AND is_example=false FOR UPDATE', [visit[1]]);
      if (!site.rowCount) { await c.query('ROLLBACK'); return json(res,404,{message:'Không tìm thấy điểm.'}); }
      const id = site.rows[0].id;
      const old = await c.query('SELECT id,incident_id,site_id,direction,count FROM shelter_visits WHERE client_request_id=$1', [b.requestId]);
      if (old.rowCount) {
        const prior = old.rows[0];
        await c.query('ROLLBACK');
        if (b.requestId.startsWith('qr-') || prior.incident_id !== incident || prior.site_id !== id || prior.direction !== b.direction || prior.count !== b.count)
          return json(res,409,{message:'Mã yêu cầu đã được dùng cho nội dung khác.'});
        return json(res,200,{id:prior.id,message:'Lượt đã được ghi nhận.'});
      }
      const total = await c.query(`SELECT COALESCE(sum(CASE WHEN direction='den' THEN count ELSE -count END),0)::int AS n
        FROM shelter_visits WHERE incident_id=$1 AND site_id=$2 AND qr_hash IS NULL`, [incident,id]);
      const result = visitTotalAfter(total.rows[0].n, b.direction, b.count, site.rows[0].capacity);
      const after = result.total;
      if (!result.valid) {
        await c.query('ROLLBACK'); return json(res,409,{message:site.rows[0].capacity==null?'Cần xác nhận sức chứa trước khi ghi lượt đến.':'Số người sau cập nhật vượt sức chứa hoặc nhỏ hơn 0.'});
      }
      const inserted = await c.query(`INSERT INTO shelter_visits (incident_id,site_id,direction,count,client_request_id,recorded_at,operator_id)
        VALUES ($1,$2,$3,$4,$5,now(),$6) ON CONFLICT (client_request_id) DO NOTHING RETURNING id`, [incident,id,b.direction,b.count,b.requestId,req.user.staff_id]);
      if (!inserted.rowCount) {
        await c.query('ROLLBACK');
        return json(res,409,{message:'Mã yêu cầu đã được dùng. Vui lòng kiểm tra lượt đã ghi.'});
      }
      if (site.rows[0].capacity && total.rows[0].n < site.rows[0].capacity * .9 && after >= site.rows[0].capacity * .9)
        await notify(c, 'diem_gan_day', incident);
      await c.query('COMMIT');
      return json(res,200,{id:inserted.rows[0].id,message:'Đã ghi nhận lượt.'});
    } catch(e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  }
  const need = path.match(/^\/api\/dieu-hanh\/diem\/([A-Za-z0-9_-]+)\/nhu-cau$/);
  if (need && req.method === 'POST') {
    const b = await readJson(req, 12000);
    if (!['nuoc','thuc_an','y_te','dien','khac'].includes(b.category) ||
      !Number.isInteger(b.quantity) || b.quantity < 1 || b.quantity > 2147483647 || typeof b.unit !== 'string' || !b.unit.trim() || b.unit.length > 30)
      return json(res,400,{message:'Kiểm tra nhóm, số lượng và đơn vị.'});
    const r = await withIncidentTransaction(pool, incident, c => c.query(`INSERT INTO site_needs (incident_id,site_id,category,quantity,unit,status)
      SELECT $1,id,$2,$3,$4,'moi' FROM sites WHERE code=$5 AND is_example=false RETURNING id`, [incident,b.category,b.quantity,b.unit.trim(),need[1]]));
    return json(res,r.rowCount ? 200 : 404,{message:r.rowCount ? 'Đã ghi nhu cầu.' : 'Không tìm thấy điểm.'});
  }
  if (path === '/api/dieu-hanh/thong-bao' && req.method === 'GET') {
    const r = await pool.query(`SELECT id,event_type,status,created_at FROM notifications
      WHERE incident_id=$1 AND channel='trong_ung_dung' ORDER BY created_at DESC LIMIT 100`, [incident]);
    return json(res,200,{data:r.rows});
  }
  const read = path.match(/^\/api\/dieu-hanh\/thong-bao\/([0-9a-f-]{36})$/i);
  if (read && req.method === 'POST') {
    await withIncidentTransaction(pool, incident, c => c.query("UPDATE notifications SET status='da_doc' WHERE id=$1 AND incident_id=$2 AND channel='trong_ung_dung'", [read[1],incident]));
    return json(res,200,{message:'Đã đánh dấu đã đọc.'});
  }
  return false;
}
