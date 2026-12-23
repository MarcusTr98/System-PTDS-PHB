import {pool} from '../db/database.js';
const days=Number(process.env.RETENTION_DAYS||90);
const apply=process.argv[2]==='--apply';
if(!Number.isInteger(days)||days<1||days>3650)throw Error('RETENTION_DAYS không hợp lệ.');
const client=await pool.connect();
try{
  await client.query('BEGIN');
  const {rows}=await client.query(`SELECT id FROM incidents WHERE status='da_ket_thuc'
    AND ends_at<now()-make_interval(days=>$1) FOR UPDATE`,[days]);
  const ids=rows.map(r=>r.id);
  const queries=[
    'UPDATE citizen_status_reports SET latitude=NULL,longitude=NULL,landmark=NULL,details=NULL,receipt_hash=NULL WHERE incident_id=ANY($1) AND coalesce(latitude::text,landmark,details,receipt_hash) IS NOT NULL',
    "UPDATE report_versions SET snapshot=snapshot-'citizens' WHERE incident_id=ANY($1) AND snapshot ? 'citizens'",
    "UPDATE sos_reports SET latitude=NULL,longitude=NULL,landmark=NULL,notes='Đã ẩn thông tin liên hệ' WHERE incident_id=ANY($1) AND citizen_report_id IS NOT NULL"
  ];
  console.log(apply?'Xử lý':'Xem trước',rows.length,'sự kiện đã đóng quá',days,'ngày');
  for(const sql of queries){
    const result=await client.query(sql,[ids]);
    console.log(result.rowCount,'dòng',sql.split(' ')[1]);
  }
  await client.query(apply?'COMMIT':'ROLLBACK');
}finally{client.release();await pool.end();}
