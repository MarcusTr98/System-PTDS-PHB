import {TOTP} from 'otpauth';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import pg from 'pg';
import {pool} from '../backend/src/db/database.js';

const url=new URL(process.env.DATABASE_URL);
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname));
const name='hb_delivery_'+randomUUID().replaceAll('-','');
url.pathname='/'+name;
const password=randomUUID();
const env={...process.env,NODE_ENV:'production',DUTY_PHONE:'0000000000',DUTY_PHONE_VERIFIED:'1',TRUST_PROXY_HOPS:'1',MFA_KEY:randomUUID().replaceAll('-','').repeat(2),DATABASE_URL:url.href,SUPER_ADMIN_PASSWORD:password,DEPUTY_PASSWORD:password,APP_PUBLIC_URL:'',PORT:'3297'};
const db=new pg.Client({connectionString:url.href});
async function start(expectBlocked,work){
  const child=spawn(process.execPath,['backend/src/server.js'],{env,stdio:['ignore','pipe','pipe']});
  let err='';
  child.stderr.on('data',data=>err+=data);
  const end=once(child,'exit');
  try{
    const running=await Promise.race([once(child.stdout,'data').then(()=>true),end.then(()=>false)]);
    assert.equal(running,!expectBlocked);
    if(expectBlocked)assert.match(err,expectBlocked===true?/Không dùng cơ sở dữ liệu diễn tập/:expectBlocked);
    if(work)await work();
  }finally{child.kill();await end;}
}
await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
try{
  await db.connect();
  await db.query(readFileSync('database/release/install.sql','utf8'));
  await start(/APP_PUBLIC_URL/);
  env.APP_PUBLIC_URL='https://qa.example';
  env.DUTY_PHONE_VERIFIED='0';
  await start(/DUTY_PHONE/);
  env.DUTY_PHONE_VERIFIED='1';
  delete env.TRUST_PROXY_HOPS;
  await start(/TRUST_PROXY_HOPS/);
  env.TRUST_PROXY_HOPS='9';
  await start(/TRUST_PROXY_HOPS/);
  env.TRUST_PROXY_HOPS='1';
  // Recreate the pre-042 state only in this disposable delivery database.
  await db.query(`ALTER TABLE citizen_status_reports DROP COLUMN callback_phone;
    DELETE FROM schema_migrations WHERE filename='042_callback.sql'`);
  await start(/citizen_status_reports\.callback_phone .*migration 042/);
  for(let pass=0;pass<2;pass++)
    execFileSync(process.execPath,['backend/src/maintenance/migrate.js'],{env,stdio:'inherit'});
  assert.equal((await db.query("SELECT FROM schema_migrations WHERE filename='042_callback.sql'")).rowCount,1);
  let saved;
  await start(false,async()=>{
    const send=(path,body,Cookie='')=>fetch('http://127.0.0.1:3297/api/admin/'+path,{method:'POST',headers:{Cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const attempt=ip=>fetch('http://127.0.0.1:3297/api/admin/login',{method:'POST',
      headers:{'Content-Type':'application/json','X-Forwarded-For':ip},body:JSON.stringify({username:'admin',password:'invalid'})});
    for(let i=0;i<6;i++)assert.equal((await attempt('192.0.2.1')).status,401);
    assert.equal((await attempt('198.51.100.1, 192.0.2.1')).status,429);
    await db.query("UPDATE login_limits SET until_at=now()-interval '1 second'");
    assert.equal((await attempt('192.0.2.1')).status,401);
    assert.equal((await db.query("SELECT until_at>now()+interval '100 seconds' AS longer FROM login_limits WHERE attempts=7")).rows[0].longer,true);
    const otherNetwork=await attempt('192.0.2.2');
    assert.equal(otherNetwork.status,429);
    assert.ok(Number(otherNetwork.headers.get('retry-after'))>100);
    // Simulate the cooldown ending in this disposable database.
    await db.query("UPDATE login_limits SET until_at=now()-interval '1 second' WHERE attempts=7");
    const intake=await fetch('http://127.0.0.1:3297/api/cong-dan/trang-thai').then(r=>r.json());
    assert.equal(intake.data.exercise,false);
    assert.equal(intake.data.duty,env.DUTY_PHONE);
    const auth=await send('login',{username:'admin',password});
    let cookie=auth.headers.get('set-cookie').split(';')[0];
    assert.equal((await auth.json()).setup,'password');
    assert.equal((await send('catalog',{},cookie)).status,403);
    const next=randomUUID()+'A1';
    const changed=await fetch('http://127.0.0.1:3297/api/admin/password',{method:'PATCH',
      headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({current:password,next,repeat:next})});
    assert.equal(changed.status,200);
    const first=await send('login',{username:'admin',password:next});
    assert.equal((await first.json()).setup,'mfa');
    cookie=first.headers.get('set-cookie').split(';')[0];
    assert.equal((await send('catalog',{},cookie)).status,403);
    const setup=await (await send('mfa',{current:next,action:'start'},cookie)).json();
    const otp=new TOTP({secret:setup.secret});
    assert.equal((await send('mfa',{current:next,action:'confirm',code:otp.generate({timestamp:Date.now()-30000})},cookie)).status,200);
    const logged=await send('login',{username:'admin',password:next,otp:otp.generate()});
    saved=cookie=logged.headers.get('set-cookie').split(';')[0];
    assert.equal((await send('mfa',{current:next,action:'disable'},cookie)).status,403);
    assert.equal((await send('catalog',{table:'areas',rows:[{code:'TDP-A',name:'Tổ A',latitude:20.86,longitude:106.68}]},cookie)).status,200);
  });
  await start(false,async()=>{
    const session=()=>fetch('http://127.0.0.1:3297/api/admin/session',{headers:{Cookie:saved}}).then(r=>r.json());
    assert.equal((await session()).active,true);
    const deadline=Date.now()+25*60000;
    await db.query('UPDATE login_sessions SET deadline=$1,expires=$2',[deadline,Date.now()+100000]);
    const getExpiry=async()=>Number((await db.query('SELECT expires FROM login_sessions')).rows[0].expires);
    const before=await getExpiry();
    await session();
    assert.equal(await getExpiry(),before);
    const active=await fetch('http://127.0.0.1:3297/api/admin/session',{headers:{Cookie:saved,'X-HB-Active':'1'}});
    assert.match(active.headers.get('set-cookie'),/Max-Age=/);
    assert.equal(await getExpiry(),deadline);
    await db.query('UPDATE login_sessions SET expires=0');
    assert.equal((await session()).active,false);
  });
  {
    const {commandSetup}=await import('./command-browser.js');
    await start(false,()=>commandSetup(password));
  }
  await db.query("UPDATE map_features SET marker_origin='review'");
  await start(true);
  const verify=lat=>execFileSync(process.execPath,['backend/src/maintenance/verify-marker.js','TDP-A',lat,'106.68','QA'],{env,stdio:'pipe'});
  assert.throws(()=>verify('20.11'));
  verify('20.86');
  await start(false);
  await db.query("UPDATE map_features SET marker_origin='seed'");
  await start(true);
  console.log('Production OK · ghim thật, ghim chờ xác minh và ghim mẫu');
}finally{
  await db.end();
  await pool.query('DROP DATABASE '+name);
  await pool.end();
}
