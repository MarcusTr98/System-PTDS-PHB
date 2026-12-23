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
const env={...process.env,NODE_ENV:'production',DATABASE_URL:url.href,SUPER_ADMIN_PASSWORD:password,APP_PUBLIC_URL:'',PORT:'3297'};
const db=new pg.Client({connectionString:url.href});
async function start(expectBlocked,work){
  const child=spawn(process.execPath,['backend/src/server.js'],{env,stdio:['ignore','pipe','pipe']});
  let err='';
  child.stderr.on('data',data=>err+=data);
  const end=once(child,'exit');
  try{
    const running=await Promise.race([once(child.stdout,'data').then(()=>true),end.then(()=>false)]);
    assert.equal(running,!expectBlocked);
    if(expectBlocked)assert.match(err,/Không dùng cơ sở dữ liệu diễn tập/);
    if(work)await work();
  }finally{child.kill();await end;}
}
await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
try{
  await db.connect();
  await db.query(readFileSync('database/release/install.sql','utf8'));
  await start(false,async()=>{
    const send=(path,body,Cookie='')=>fetch('http://127.0.0.1:3297/api/admin/'+path,{method:'POST',headers:{Cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const auth=await send('login',{username:'admin',password});
    const cookie=auth.headers.get('set-cookie').split(';')[0];
    assert.equal((await send('catalog',{table:'areas',rows:[{code:'TDP-A',name:'Tổ A',latitude:20.86,longitude:106.68}]},cookie)).status,200);
  });
  await start(false);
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
