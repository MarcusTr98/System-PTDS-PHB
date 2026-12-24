// Invoked only after the business drill on its disposable database. No external push.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {pool} from '../backend/src/db/database.js';
import {dispatchHelp} from '../backend/src/realtime/notifications.js';
const url=new URL(process.env.DATABASE_URL);
assert.ok(['localhost','127.0.0.1'].includes(url.hostname)&&/^\/hb_drill_[a-f0-9]{32}_test$/.test(url.pathname));
const row=async(sql,args)=>(await pool.query(sql,args)).rows[0];
try{
  const {id:event}=await row("INSERT INTO incidents(name,mode,status,starts_at) VALUES('QA','thuc','dang_dien_ra',now()) RETURNING id");
  const {id}=await row(`INSERT INTO citizen_status_reports(incident_id,request_id,status,people_count,urgent,details,latitude,longitude)
    VALUES($1,$2,'can_ho_tro',1,true,'QA',20,106) RETURNING id`,[event,randomUUID()]);
  await pool.query('INSERT INTO help_jobs(report_id) VALUES($1)',[id]);
  const endpoint='https://example.invalid/'+randomUUID();
  const device=await pool.query(`INSERT INTO push_devices(endpoint,user_id,subscription)
    SELECT $1,id,$2 FROM users WHERE username='admin'`,[endpoint,{endpoint}]);
  assert.equal(device.rowCount,1);
  const sent=[];
  const mock=async(sub,body)=>{
    if(sub.endpoint!==endpoint)return;
    sent.push(JSON.parse(body));
    if(sent.length===1)throw Object.assign(Error('offline'),{statusCode:503});
  };
  const due=()=>pool.query('UPDATE help_jobs SET due=now() WHERE report_id=$1',[id]);
  await Promise.all([dispatchHelp(mock),dispatchHelp(mock)]);
  assert.equal(sent.length,1);
  assert.deepEqual(sent[0],{id,urgent:true,exercise:true});
  await due();
  await dispatchHelp(mock);
  assert.equal(sent.length,2);
  await due();
  await dispatchHelp(mock);
  assert.equal(sent.length,3,'Nhắc lại tin khẩn');
  await due();
  await dispatchHelp(mock);
  assert.equal(sent.length,3,'Không gửi lặp khi thiết bị đã nhận');
  await pool.query('UPDATE citizen_status_reports SET accepted_at=now(),accepted_by=(SELECT id FROM users WHERE username=$2) WHERE id=$1',[id,'admin']);
  assert.equal(await dispatchHelp(mock),null);
  assert.equal(sent.length,3);
  const duty=await row("INSERT INTO citizen_status_reports(request_id,status,people_count,urgent) VALUES($1,'can_ho_tro',2,true) RETURNING id",[randomUUID()]);
  await pool.query('INSERT INTO help_jobs(report_id) VALUES($1)',[duty.id]);
  await Promise.all([dispatchHelp(mock),dispatchHelp(mock)]);
  assert.equal(sent.length,4);
  assert.equal(sent[3].duty,true);
  assert.equal(sent[3].id,duty.id);
  assert.ok(sent[3].token);
  for(let n=0;n<2;n++){
    await pool.query('UPDATE help_jobs SET due=now() WHERE report_id=$1',[duty.id]);
    await dispatchHelp(mock);
  }
  assert.equal(sent.length,5);
  assert.notEqual(sent[4].token,sent[3].token);
  await pool.query('UPDATE citizen_status_reports SET accepted_at=now() WHERE id=$1',[duty.id]);
  assert.equal(await dispatchHelp(mock),null);
  assert.equal(sent.length,5);
  const purge=(...args)=>execFileSync(process.execPath,['backend/src/maintenance/retention.js',...args],{env:{...process.env,RETENTION_DAYS:'90'}});
  const read=()=>row('SELECT details,latitude,people_count FROM citizen_status_reports WHERE id=$1',[id]);
  purge('--apply');
  assert.equal((await read()).details,'QA');

  await pool.query("UPDATE citizen_status_reports SET details='0900000000',latitude=21,longitude=106 WHERE id=$1",[duty.id]);
  purge('--apply');
  assert.equal((await row('SELECT details FROM citizen_status_reports WHERE id=$1',[duty.id])).details,'0900000000');
  await pool.query("UPDATE citizen_status_reports SET completed_at=now()-interval '91 days',duty_result='0900000000' WHERE id=$1",[duty.id]);
  await pool.query("UPDATE incidents SET starts_at=now()-interval '101 days',ends_at=now()-interval '100 days',status='da_ket_thuc' WHERE id=$1",[event]);
  purge();
  assert.equal((await row('SELECT details FROM citizen_status_reports WHERE id=$1',[duty.id])).details,'0900000000');
  assert.equal((await read()).details,'QA');
  purge('--apply');
  assert.deepEqual(await row('SELECT details,duty_result,latitude,longitude FROM citizen_status_reports WHERE id=$1',[duty.id]),{details:null,duty_result:null,latitude:null,longitude:null});
  assert.deepEqual(await read(),{details:null,latitude:null,people_count:1});
  console.log('OK · Hai worker, gửi lại, nhắc khẩn, dừng khi nhận, bảo toàn số liệu khi hết hạn');
}finally{await pool.end();}
