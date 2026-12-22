import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,renameSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {pool} from './database.js';
import pg from 'pg';

const url=new URL(process.env.DATABASE_URL);
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)) throw Error('Chỉ sao lưu PostgreSQL cục bộ.');
const mac='/Applications/Postgres.app/Contents/Versions/latest/bin';
const bin=process.env.PG_BIN||(existsSync(mac)?mac:'');
const env={...process.env,PGHOST:url.hostname.replace(/[\[\]]/g,''),PGPORT:url.port||'5432'};
if(url.username) env.PGUSER=decodeURIComponent(url.username);
if(url.password) env.PGPASSWORD=decodeURIComponent(url.password);
function run(name,args){
  execFileSync(join(bin,name),['--no-password',...args],{env,stdio:'inherit'});
}
process.umask(0o077);
mkdirSync('backups',{recursive:true,mode:0o700});
const file='backups/hong-bang-'+new Date().toISOString().replace(/[:.]/g,'-')+'.dump';
async function inventory(db){
  const {rows}=await db.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
  const data={};
  for(const {tablename} of rows){
    const table='"'+tablename.replaceAll('"','""')+'"';
    const check=await db.query(`SELECT count(*) AS n,md5(string_agg(h,'' ORDER BY h)) AS fingerprint
      FROM (SELECT md5(row_to_json(t)::text) AS h FROM public.${table} t) r`);
    data[tablename]=check.rows[0];
  }
  return data;
}
try {
  run('pg_dump',['-Fc','-f',file+'.part',decodeURIComponent(url.pathname.slice(1))]);
  run('pg_restore',['--list','--file=/dev/null',file+'.part']);
  renameSync(file+'.part',file);
  console.log(file);
  if(process.argv.includes('--verify')){
    const name='hb_restore_'+randomUUID().replaceAll('-','');
    const temp=new URL(url);
    temp.pathname='/'+name;
    const restored=new pg.Pool({connectionString:temp.href});
    await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
    try {
      run('pg_restore',['--no-owner','--no-acl','--exit-on-error','-d',name,file]);
      const source=await inventory(pool);
      const copy=await inventory(restored);
      if(JSON.stringify(source)!==JSON.stringify(copy)) throw Error('Dữ liệu khác nhau. Kiểm tra thay đổi trong lúc sao lưu.');
      console.log('Khôi phục và đối chiếu thành công',Object.keys(copy).length,'bảng.');
    } finally {
      await restored.end();
      await pool.query('DROP DATABASE '+name);
    }
  }
} finally { await pool.end(); }
