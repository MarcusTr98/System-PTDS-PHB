// Install the delivery SQL, exercise first-run setup, then restart without any seed data.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';

export async function installClean(env){
  const url=new URL(env.DATABASE_URL);
  assert.match(url.pathname,/^\/hb_(ui|drill)_[a-f0-9]{32}_test$/);
  const db=new pg.Client({connectionString:url.href});
  await db.connect();
  try{await db.query(readFileSync('database/release/install.sql','utf8'));}
  finally{await db.end();}
  const password=randomUUID();
  const base='http://127.0.0.1:3297/api/';
  for(let pass=0;pass<2;pass++){
    const child=spawn(process.execPath,['backend/src/server.js'],{env:{...env,PORT:'3297',SUPER_ADMIN_PASSWORD:password,DEPUTY_PASSWORD:password},stdio:['ignore','pipe','inherit']});
    const end=once(child,'exit');
    try{
      await Promise.race([once(child.stdout,'data'),end.then(()=>{throw Error('Không khởi động được');})]);
      let cookie='';
      async function call(path,body,status=200){
        const r=await fetch(base+path,{method:body?'POST':'GET',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
        const result=await r.json();
        assert.equal(r.status,status,path+' '+result.message);
        if(path==='admin/login')cookie=r.headers.get('set-cookie').split(';')[0];
        return result;
      }
      await call('admin/login',{username:'admin',password});
      if(pass===0){
        for(const login of ['thuky','chihuypho','truongban'])await call('admin/command-profile',{login,name:'Kiểm thử '+login});
        await call('admin/login',{username:'admin',password});
        await call('admin/command-profile',{login:'truongban',name:'Lặp'},409);
        const area={code:'TDP-A',name:'Tổ A',latitude:20.86,longitude:106.68};
        const {id}=await call('admin/catalog',{table:'areas',rows:[area]});
        await call('admin/catalog',{table:'areas',source:'csv',rows:[{...area,id,latitude:20.87},{...area,code:'TDP-B',name:'Tổ B'}]});
        for(const [role,login_phone] of [['TO_TRUONG','0000000101'],['THUONG_TRUC_DAN_SU','0000000201']])
          await call('admin/catalog',{table:'staff',rows:[{role,login_phone,name:'Kiểm thử '+role,area:id,active:true}]});
        await call('danh-muc/diem',{code:'SITE-A',name:'Điểm A',capacity:50,address:'Khu A'});
        await call('admin/login',{username:'chihuypho',password});
        await call('admin/command-profile',{login:'truongban',name:'Lặp'},403);
        await call('admin/readiness',undefined,403);
      }else{
        const areas=(await call('tong-quan')).areas;
        assert.equal(areas.length,2);
        assert.equal(areas[0].marker.coordinates[1],20.87);
        assert.ok(!(await call('admin/readiness')).rows.some(r=>/Ghim|diễn tập|Chỉ huy/.test(r.issue)));
        console.log('Cài SQL sạch và khởi động lại thành công.');
      }
    }finally{child.kill();await end;}
  }
}
