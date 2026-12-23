import {pool} from '../db/database.js';
import {readJson,HttpError} from '../shared/http-errors.js';
import {withIncidentTransaction} from '../db/incident-transaction.js';
import {currentIncident} from './su-kien.js';
import {reportSnapshot} from './reports.js';

const limits=new Map();
function checkLimit(ip){
  const now=Date.now();
  for(const [key,value] of limits)if(now>=value.until)limits.delete(key);
  if(!limits.has(ip)) limits.set(ip,{until:now+60000,count:0});
  if(++limits.get(ip).count>5)throw new HttpError(429,'Quá nhiều tin nguy cơ. Vui lòng chờ một phút.');
}
export async function field(req,path,json,res){
  const post=req.method==='POST';
  const actor=req.user?.username;
  const send=data=>json(res,200,{data});
  if(path==='/api/nguy-co'&&post){
    checkLimit(req.socket.remoteAddress);
    const {kind,note,lat,lng,incident}=await readJson(req,3000);
    if(!['Ngập lụt','Sạt lở','Cần di dời','Nguy cơ khác'].includes(kind)||
      typeof note!=='string'||!note.trim()||note.length>300||!Number.isFinite(lat)||!Number.isFinite(lng)||
      Math.abs(lat)>90||Math.abs(lng)>180||!incident||incident!==(await currentIncident())?.id)
      throw new HttpError(400,'Kiểm tra sự kiện, vị trí và mô tả nguy cơ.');
    await withIncidentTransaction(pool,incident,async c=>{
      await c.query('SELECT pg_advisory_xact_lock(827310)');
      const result=await c.query(`INSERT INTO field_hazards(incident_id,kind,note,lat,lng)
        SELECT $1,$2,$3,$4,$5 WHERE NOT EXISTS(SELECT FROM field_hazards WHERE incident_id=$1 AND kind=$2
        AND abs(lat-$4)<0.0003 AND abs(lng-$5)<0.0003 AND created_at>now()-interval '10 minutes')`,
        [incident,kind,note.trim(),lat,lng]);
      if(!result.rowCount)throw new HttpError(409,'Đã có tin tương tự tại đây trong 10 phút qua.');
    });
    return send(true);
  }
  if(path==='/api/nguy-co'&&req.method==='GET'){
    const incident=await currentIncident();
    return send((await pool.query('SELECT * FROM field_hazards WHERE incident_id=$1 AND approved IS NOT FALSE ORDER BY created_at DESC',[incident?.id])).rows);
  }
  if(path==='/api/duyet'&&post){
    const {id,approved}=await readJson(req,512);
    if(typeof approved!=='boolean')throw new HttpError(400,'Chọn kết quả xác minh.');
    await withIncidentTransaction(pool,(await currentIncident())?.id,async c=>{
      const row=(await c.query(`UPDATE field_hazards SET approved=$2, reviewer=$3,reviewed_at=now()
        WHERE id::text=$1 AND (approved IS NULL OR (approved AND NOT $2)) AND incident_id IN (SELECT id FROM incidents WHERE status='dang_dien_ra' AND mode='thuc') RETURNING *`,[id,approved,actor])).rows[0];
      if(!row)throw new HttpError(409,'Tin không còn chờ duyệt.');
    });
    return send(true);
  }
  if(path==='/api/nhan-tin'&&post){
    const {id,incidentId}=await readJson(req,512);
    const result=await withIncidentTransaction(pool,(await currentIncident())?.id,c=>c.query(
      `UPDATE citizen_status_reports SET accepted_at=now(),accepted_by=$2 WHERE id::text=$1 AND incident_id::text=$3
       AND accepted_at IS NULL AND completed_at IS NULL AND status='can_ho_tro'
       AND incident_id IN (SELECT id FROM incidents WHERE status='dang_dien_ra' AND mode='thuc')`,[id,req.user.id,incidentId]));
    if(!result.rowCount)throw new HttpError(409,'Tin đã được tiếp nhận hoặc đã đóng.');
    req.auditTarget='Tiếp nhận tin · '+id;
    return send(true);
  }
  if(path==='/api/kho'&&(post||req.method==='GET')){
    const b=post?await readJson(req,45000):{};
    const id=post?b.incident:new URL(req.url,'http://localhost').searchParams.get('id');
    if(!(await pool.query("SELECT FROM incidents WHERE id::text=$1 AND mode='thuc'",[id])).rowCount)
      throw new HttpError(400,'Chọn sự kiện.');
    if(post){
      if(typeof b.content!=='string'||!b.content.trim()||b.content.length>10000)throw new HttpError(400,'Nhập nội dung báo cáo tối đa 10.000 ký tự.');
      const {sites,reports,incident,updatedAt,citizens,areas,revision}=await reportSnapshot(id);
      if(b.revision!==undefined&&b.revision!==revision)
        throw new HttpError(409,'Số liệu đã thay đổi. Bấm Cập nhật báo cáo và đối chiếu lại trước khi lưu.');
      const totals={an_toan:0,can_ho_tro:0,done:0};
      for(const r of citizens)totals[r.completed_at?'done':r.status]+=r.people_count;
      await pool.query('INSERT INTO report_versions(incident_id,author,content,snapshot) VALUES($1,$2,$3,$4)',
        [id,actor,b.content.trim(),{sites,reports,incident,updatedAt,totals,areas}]);
    }
    return send((await pool.query('SELECT * FROM report_versions WHERE incident_id=$1 ORDER BY created_at DESC',[id])).rows);
  }
  throw new HttpError(405,'Phương thức không hỗ trợ.');
}
