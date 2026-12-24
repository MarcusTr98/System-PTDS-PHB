import { withIncidentTransaction } from '../db/incident-transaction.js';
import {networkLimit} from '../auth/rate-limit.js';
import {hashCode,wakeHelp} from '../realtime/priority.js';
import { readJson } from '../shared/http-errors.js';
import { pool,preview } from '../db/database.js';
import { currentIncident } from './su-kien.js';

export async function handleCitizenStatus(req, path, json, res) {
  if (path !== '/api/cong-dan/trang-thai') return false;
  if (req.method === 'GET') {
    const incident = await currentIncident();
    return json(res, 200, { data:{ exercise:!!preview||process.env.NODE_ENV!=='production', duty:/^(?:0|\+84)\d{9,10}$/.test(process.env.DUTY_PHONE||'')?process.env.DUTY_PHONE:null, accepting:true, incident:incident ? {id:incident.id,name:incident.name}:null } });
  }
  if (req.method !== 'POST') return false;
  const incident = await currentIncident();

  await networkLimit(req,'status',150);
  const body = await readJson(req, 6000);
  const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  const urgent=body.urgent??false;
  if(typeof urgent!=='boolean'||(urgent&&body.status!=='can_ho_tro'))return json(res,400,{message:'Kiểm tra mức khẩn cấp.'});
  if (!['an_toan','can_ho_tro'].includes(body.status) ||
      !Number.isInteger(body.peopleCount) || body.peopleCount < 1 || body.peopleCount > 1000 ||
      (body.areaId && !uuid(body.areaId)) ||
      (body.latitude != null && (!Number.isFinite(body.latitude) || Math.abs(body.latitude)>90)) ||
      (body.longitude != null && (!Number.isFinite(body.longitude) || Math.abs(body.longitude)>180)) ||
      ((body.latitude == null) !== (body.longitude == null)) ||
      (body.landmark != null && (typeof body.landmark !== 'string' || body.landmark.length>200)) ||
      (body.details != null && (typeof body.details !== 'string' || body.details.length>1000)))
    return json(res,400,{message:'Kiểm tra trạng thái, số người và thông tin vị trí.'});
  if(body.areaId&&!(await pool.query('SELECT FROM areas WHERE id=$1 AND NOT is_example',[body.areaId])).rowCount)
    return json(res,400,{message:'Kiểm tra lại tổ dân phố.'});
  const requestId=body.requestId;
  if(typeof requestId!=='string'||!requestId.trim()||requestId.length>100)
    return json(res,400,{message:'Thiếu mã gửi hợp lệ. Kiểm tra tin trước khi gửi lại.'});
  const duty=body.incidentId==null&&(!incident||body.duty===true);
  if (!duty && (!incident||body.incidentId !== incident.id))
    return json(res,409,{message:'Sự kiện đã thay đổi. Hãy tải lại trang.'});
  if(body.code!=null&&!uuid(body.code))return json(res,400,{message:'Mã tra cứu không hợp lệ.'});
  const receipt=body.code?hashCode(body.code):null;
  const save=async client => {
    const saved=await client.query(`INSERT INTO citizen_status_reports
    (incident_id,request_id,status,people_count,area_id,latitude,longitude,landmark,details,receipt_hash,urgent)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    ON CONFLICT DO NOTHING RETURNING id,created_at`,
    [duty?null:incident.id,requestId,body.status,body.peopleCount,body.areaId || null,body.latitude ?? null,
      body.longitude ?? null,body.landmark?.trim() || null,body.details?.trim() || null,receipt,urgent]);
    if(!duty&&saved.rowCount&&body.status==='can_ho_tro')
      await client.query('INSERT INTO help_jobs(report_id) VALUES($1)',[saved.rows[0].id]);
    return saved;
  };
  const result=duty?await save(pool):await withIncidentTransaction(pool,incident.id,save);
  if(result.rowCount){
    req.auditTarget=result.rows[0].id;
    if(!duty&&body.status==='can_ho_tro')wakeHelp();
  }
  if (result.rowCount) return json(res,201,{data:{id:result.rows[0].id,createdAt:result.rows[0].created_at,status:'da_gui'}});
  const old=await pool.query(`SELECT id,created_at,incident_id,transferred_at,status,people_count FROM citizen_status_reports
    WHERE request_id=$1 AND urgent=$8 AND receipt_hash IS NOT DISTINCT FROM $2 AND area_id IS NOT DISTINCT FROM $3
    AND latitude IS NOT DISTINCT FROM $4 AND longitude IS NOT DISTINCT FROM $5
    AND landmark IS NOT DISTINCT FROM $6 AND details IS NOT DISTINCT FROM $7`,
    [requestId,receipt,body.areaId||null,body.latitude??null,body.longitude??null,body.landmark?.trim()||null,body.details?.trim()||null,urgent]);
  if (!old.rowCount || (duty?old.rows[0].incident_id&&!old.rows[0].transferred_at:old.rows[0].incident_id!==incident.id) || old.rows[0].status!==body.status || old.rows[0].people_count!==body.peopleCount)
    return json(res,409,{message:'Mã gửi đã được dùng cho một báo cáo khác.'});
  return json(res,200,{data:{id:old.rows[0].id,createdAt:old.rows[0].created_at,status:'da_gui_truoc_do'}});
}

export async function completeCitizenReport(req, id, json, res) {
  const result = await withIncidentTransaction(pool,req.incidentId, async client => {
    await client.query('SELECT id FROM citizen_status_reports WHERE id=$1 AND incident_id=$2 FOR UPDATE',[id,req.incidentId]);
    return client.query(`UPDATE citizen_status_reports SET completed_at=now()
      WHERE id=$1 AND incident_id=$2 AND status='can_ho_tro' AND accepted_at IS NOT NULL AND completed_at IS NULL
      AND NOT EXISTS(SELECT FROM sos_reports WHERE citizen_report_id=$1)`,[id,req.incidentId]);
  });
  req.auditTarget='Hỗ trợ tại chỗ · '+id;
  return result.rowCount ? json(res,200,{message:'Đã hoàn thành.'})
    : json(res,409,{message:'Tin không còn chờ hỗ trợ.'});
}
