import {randomUUID} from 'node:crypto';
import {withIncidentTransaction} from '../db/incident-transaction.js';
import { readJson, HttpError } from '../shared/http-errors.js';
import { lockActiveIncident } from '../db/incident-transaction.js';
import { pool } from '../db/database.js';
import { rescueTransition } from '../shared/workflow.js';
import { notify } from './diem-so-tan.js';
export async function handleRescue(req, path, json, res) {
  const exerciseId = req.incidentId;
  if(path==='/api/dieu-hanh/phieu-tu-tin'&&req.method==='POST'){
    const {id,incidentId}=await readJson(req,512);
    if(typeof id!=='string'||incidentId!==exerciseId)throw new HttpError(409,'Kiểm tra lại tin và sự kiện.');
    const ticket=await withIncidentTransaction(pool,exerciseId,async client=>{
      // Serialize creation and direct completion on the same citizen row.
      const {rows:[source]}=await client.query(`SELECT * FROM citizen_status_reports
        WHERE id::text=$1 AND incident_id=$2 AND status='can_ho_tro' AND accepted_at IS NOT NULL FOR UPDATE`,[id,exerciseId]);
      if(!source)throw new HttpError(409,'Cần tiếp nhận tin trước khi lập phiếu.');
      const existing=await client.query('SELECT id FROM sos_reports WHERE citizen_report_id=$1',[id]);
      if(existing.rowCount)return existing.rows[0];
      if(source.completed_at)throw new HttpError(409,'Tin đã hoàn thành.');
      const {rows:[created]}=await client.query(`INSERT INTO sos_reports
        (incident_id,citizen_report_id,client_request_id,area_id,latitude,longitude,landmark,people_count,notes,status,priority,received_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'moi_nhan',$11,$10) RETURNING id`,
        [exerciseId,id,randomUUID(),source.area_id,source.latitude,source.longitude,source.landmark,source.people_count,
          source.details||'Người dân cần hỗ trợ',source.created_at,source.urgent?'khan_cap':'thuong']);
      await client.query(`INSERT INTO audit_events(actor_id,action,entity_type,entity_id,occurred_at,summary)
        VALUES($1,'lap_phieu','sos_reports',$2,now(),'Lập phiếu từ tin người dân')`,[req.user.staff_id,created.id]);
      await notify(client,'cau_cuu_moi',exerciseId);
      return created;
    });
    req.auditTarget='Phiếu cứu hộ · '+ticket.id;
    return json(res,200,ticket);
  }
  if (path === '/api/dieu-hanh/doi' && req.method === 'GET') {
    const r = await pool.query("SELECT id, name FROM teams WHERE is_example=false AND availability='san_sang' ORDER BY name");
    return json(res, 200, { data: r.rows });
  }
  if (path === '/api/dieu-hanh/cau-cuu' && req.method === 'GET') {
    const r = await pool.query(`SELECT s.id,s.citizen_report_id,s.outcome, s.area_id, s.latitude, s.longitude, s.landmark, s.priority, s.status, s.notes, s.people_count, s.received_at,
      a.name AS area_name, t.name AS team_name FROM sos_reports s
      LEFT JOIN areas a ON a.id=s.area_id
      LEFT JOIN LATERAL (SELECT team_id FROM assignments WHERE sos_id=s.id ORDER BY assigned_at DESC LIMIT 1) x ON true
      LEFT JOIN teams t ON t.id=x.team_id WHERE s.incident_id=$1 ORDER BY
        (s.status='da_ket_thuc'),CASE s.priority WHEN 'khan_cap' THEN 0 WHEN 'cao' THEN 1 WHEN 'thuong' THEN 2 ELSE 3 END,
        s.received_at DESC,s.id`, [exerciseId]);
    return json(res, 200, { data: r.rows });
  }
  if (path === '/api/dieu-hanh/cau-cuu' && req.method === 'POST') {
    const body = await readJson(req, 12000);
    if(body.operator!==undefined&&body.operator!==req.user.username)
      return json(res,409,{message:'Tài khoản đã thay đổi. Đăng nhập đúng tài khoản ghi tin.'});
    if (body.incidentId !== exerciseId) return json(res,409,{message:'Sự kiện đã thay đổi. Vui lòng tải lại.'});
    const validUuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    if (typeof body.requestId !== 'string' || !body.requestId || body.requestId.length > 100 ||
        (body.areaId != null && !validUuid(body.areaId)) ||
        (body.latitude != null && (!Number.isFinite(body.latitude) || Math.abs(body.latitude) > 90)) ||
        (body.longitude != null && (!Number.isFinite(body.longitude) || Math.abs(body.longitude) > 180)) ||
        ((body.latitude == null) !== (body.longitude == null)) ||
        (body.landmark != null && (typeof body.landmark !== 'string' || body.landmark.length > 200)) ||
        (body.priority != null && !['thap','thuong','cao','khan_cap'].includes(body.priority)) ||
        typeof body.notes !== 'string' || !body.notes.trim() || body.notes.length > 1000 ||
        !Number.isInteger(body.peopleCount) || body.peopleCount < 1 || body.peopleCount > 1000)
      return json(res, 400, { message: 'Nhập nội dung và số người từ 1 đến 1.000.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await lockActiveIncident(client, exerciseId);
      const r = await client.query(`INSERT INTO sos_reports
        (incident_id, client_request_id, area_id, latitude, longitude, landmark, people_count, notes, status, priority, received_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'moi_nhan',$9,now())
        ON CONFLICT (client_request_id) DO NOTHING RETURNING id`,
        [exerciseId, body.requestId, body.areaId || null, body.latitude ?? null, body.longitude ?? null, body.landmark?.trim() || null, body.peopleCount, body.notes.trim(), body.priority || 'thuong']);
      if (r.rowCount) await notify(client, 'cau_cuu_moi', exerciseId);
      const existing = r.rowCount ? r : await client.query(
        'SELECT id,incident_id,area_id,latitude,longitude,landmark,people_count,notes,priority FROM sos_reports WHERE client_request_id=$1', [body.requestId]);
      if (!r.rowCount && (!existing.rowCount || existing.rows[0].incident_id !== exerciseId ||
          existing.rows[0].area_id !== (body.areaId || null) || existing.rows[0].people_count !== body.peopleCount ||
          existing.rows[0].notes !== body.notes.trim() || existing.rows[0].latitude !== (body.latitude ?? null) || existing.rows[0].longitude !== (body.longitude ?? null) || existing.rows[0].landmark !== (body.landmark?.trim() || null) || existing.rows[0].priority !== (body.priority || 'thuong'))) {
        await client.query('ROLLBACK');
        return json(res, 409, { message: 'Mã yêu cầu đã được dùng cho nội dung khác.' });
      }
      await client.query('COMMIT');
      req.auditTarget='Phiếu cứu hộ · '+existing.rows[0].id;
      return json(res, 200, { id: existing.rows[0].id, message: r.rowCount ? 'Đã nhận tin.' : 'Tin đã được ghi nhận trước đó.' });
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  const match = path.match(/^\/api\/dieu-hanh\/cau-cuu\/([0-9a-f-]{36})$/i);
  if (match && req.method === 'POST') {
    const body = await readJson(req, 12000);
    const transition = rescueTransition(body.action);
    if (!transition) return json(res, 400, { message: 'Thao tác chưa phù hợp.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await lockActiveIncident(client, exerciseId);
      const [before, after] = transition;
      const outcome=typeof body.outcome==='string'?body.outcome.trim():'';
      if(body.action==='ket_thuc'&&(!outcome||outcome.length>500))
        throw new HttpError(400,'Nhập kết quả hỗ trợ từ 1 đến 500 ký tự.');
      const changed = await client.query(`UPDATE sos_reports SET status=$1,outcome=$5
        WHERE id=$2 AND incident_id=$3 AND status=$4 RETURNING id,citizen_report_id`, [after, match[1], exerciseId, before, body.action==='ket_thuc'?outcome:null]);
      if (!changed.rowCount) {
        await client.query('ROLLBACK');
        return json(res, 409, { message: 'Tin đã thay đổi hoặc chưa đến bước này. Hãy tải lại.' });
      }
      if (body.action === 'phan_cong') {
        if (typeof body.teamId!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.teamId)) {
          await client.query('ROLLBACK');
          return json(res, 400, { message: 'Chọn đội hỗ trợ.' });
        }
        const team = await client.query("SELECT id FROM teams WHERE id=$1 AND is_example=false AND availability='san_sang' FOR UPDATE", [body.teamId]);
        if (!team.rowCount) {
          await client.query('ROLLBACK');
          return json(res, 409, { message: 'Đội hỗ trợ hiện không sẵn sàng.' });
        }
        await client.query("UPDATE teams SET availability='dang_nhiem_vu' WHERE id=$1", [body.teamId]);
        await client.query('INSERT INTO assignments (sos_id, team_id, assigned_at) VALUES ($1,$2,now())', [match[1], body.teamId]);
      }
      if (body.action === 'ket_thuc') {
        if(changed.rows[0].citizen_report_id){
          const done=await client.query(`UPDATE citizen_status_reports SET completed_at=now()
            WHERE id=$1 AND incident_id=$2 AND completed_at IS NULL RETURNING id`,[changed.rows[0].citizen_report_id,exerciseId]);
          if(!done.rowCount)throw new HttpError(409,'Tin gốc đã thay đổi. Kiểm tra lại phiếu.');
        }
        await client.query("UPDATE teams SET availability='san_sang' WHERE id=(SELECT team_id FROM assignments WHERE sos_id=$1 ORDER BY assigned_at DESC LIMIT 1)", [match[1]]);
        await client.query(`UPDATE assignments SET completed_at=now()
          WHERE id=(SELECT id FROM assignments WHERE sos_id=$1 ORDER BY assigned_at DESC LIMIT 1)
          AND completed_at IS NULL`, [match[1]]);
      }
      await client.query(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, occurred_at, summary)
        VALUES ($4,$1,'sos_reports',$2,now(),$3)`, [body.action, match[1], 'Thao tác điều hành',req.user.staff_id]);
      req.auditTarget='Phiếu '+match[1]+' · '+after;
      await client.query('COMMIT');
      return json(res, 200, { message: 'Đã cập nhật tin.' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  return false;
}
