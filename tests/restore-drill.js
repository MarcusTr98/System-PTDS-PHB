import {spawn,execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {join} from 'node:path';
import assert from 'node:assert/strict';

// Called only by drill.js with a fresh database and synthetic data.
export async function restoreDrill(pool,env,files){
  const url=new URL(env.DATABASE_URL);
  const name='hb_check_'+randomUUID().replaceAll('-','')+'_test';
  url.pathname='/'+name;
  const mac='/Applications/Postgres.app/Contents/Versions/latest/bin';
  const bin=join(env.PG_BIN||(existsSync(mac)?mac:''),'psql');
  const dbEnv={...env,DATABASE_URL:url.href,PGHOST:url.hostname.replace(/[\[\]]/g,''),PGPORT:url.port||'5432'};
  if(url.username)dbEnv.PGUSER=decodeURIComponent(url.username);
  if(url.password)dbEnv.PGPASSWORD=decodeURIComponent(url.password);
  const run=(...args)=>execFileSync(bin,['-X','-w','-q','-1','-v','ON_ERROR_STOP=1','-d',name,...args],{env:dbEnv,stdio:'pipe'});
  await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
  try{
    run('-f',files[0]);
    const guard=run('-At','-c',"SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'hb_pair_%'").toString().trim();
    assert.match(guard,/^hb_pair_[0-9a-f]{32}$/);
    assert.throws(()=>run('-c','ALTER TABLE public.'+guard+' RENAME TO hb_pair_wrong;', '-f',files[1]),/hb_pair_/);
    run('-f',files[1]);
    const password=randomUUID();
    const server=spawn(process.execPath,['backend/src/server.js'],{
      env:{...dbEnv,PORT:'3199',SUPER_ADMIN_PASSWORD:password},stdio:['ignore','pipe','inherit']});
    const exit=once(server,'exit');
    try{
      await Promise.race([once(server.stdout,'data'),exit.then(()=>{throw Error('Máy chủ phục hồi dừng');})]);
      const base='http://127.0.0.1:3199/api/';
      const auth=await fetch(base+'admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'admin',password})});
      assert.equal(auth.status,200);
      const headers={Cookie:auth.headers.get('set-cookie').split(';')[0]};
      const events=await (await fetch(base+'bao-cao/su-kien',{headers})).json();
      const report=await (await fetch(base+'bao-cao/so-bo?incident='+events.data[0].id,{headers})).json();
      assert.equal(report.data.citizens.length,3);
      console.log('Đăng nhập và đối chiếu báo cáo sau khôi phục thành công.');
    }finally{server.kill();await exit;}
  }finally{await pool.query('DROP DATABASE '+name);}
}
