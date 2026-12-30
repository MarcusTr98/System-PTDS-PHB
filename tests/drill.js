import {installClean} from './clean-install.js';
import {restoreDrill} from './restore-drill.js';
import {readdirSync,mkdirSync,mkdtempSync,rmSync,readFileSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {publishPair} from '../backend/src/maintenance/backup-pair.js';
// Create a disposable local database. Never seed or write to the source database.
import {execFileSync} from 'node:child_process';
import {randomUUID,randomBytes} from 'node:crypto';
import {pool} from '../backend/src/db/database.js';

const url=new URL(process.env.DATABASE_URL);
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Chỉ diễn tập trên PostgreSQL cục bộ.');
const name='hb_drill_'+randomUUID().replaceAll('-','')+'_test';
url.pathname='/'+name;
try {
  await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
  try {
    const env={...process.env,NODE_ENV:'test',BACKUP_MIRROR_DIR:'',DATABASE_URL:url.href,TEST_DATABASE_URL:url.href,APP_PUBLIC_URL:''};
    if(process.env.CLEAN_INSTALL==='1')await installClean(env);
    else for(const task of ['db:setup:dev','db:seed:demo'])execFileSync('npm',['run',task],{stdio:'inherit',env});
    if(process.env.RUN_UNIT==='1')execFileSync('npm',['test'],{stdio:'inherit',env});
    execFileSync('npm',['run','test:business'],{stdio:'inherit',env});
    execFileSync(process.execPath,['backend/src/maintenance/retention.js'],{stdio:'inherit',env});
    execFileSync(process.execPath,['backend/src/maintenance/readiness.js'],{env});
    const cwd=mkdtempSync(resolve(tmpdir(),'hb-backup-'));
    try{
      const mirror=resolve(cwd,'mirror');
      mkdirSync(mirror);
      const backup=resolve('backend/src/maintenance/backup.js');
      const secret={...env,BACKUP_KEY:randomBytes(32).toString('hex')};
      execFileSync(process.execPath,[backup],{cwd,env:secret,stdio:'pipe'});
      const archives=readdirSync(resolve(cwd,'backups'));
      assert.equal(archives.length,1);
      const id=archives[0];
      assert.match(id,/^[a-f0-9]{32}$/);
      const encrypted=resolve(cwd,'backups',id);
      assert.deepEqual(readdirSync(encrypted).sort(),['01-schema.sql.gcm','02-data.sql.gcm']);
      execFileSync(process.execPath,[resolve('backend/src/maintenance/unseal.js'),encrypted,cwd],{cwd,env:secret});
      await restoreDrill(pool,env,['01-schema.sql','02-data.sql'].map(file=>resolve(cwd,id,file)));
      console.log('OK · Phục hồi PostgreSQL từ cặp SQL đã giải mã');
      execFileSync(process.execPath,[backup,'--test-pair'],{cwd,env:{...env,BACKUP_MIRROR_DIR:mirror},stdio:'inherit'});
      const files=['01-schema.sql','02-data.sql'].map(f=>resolve(cwd,'backups',f));
      await restoreDrill(pool,env,files);
      const read=()=>['01-schema.sql','02-data.sql'].map(f=>readFileSync(resolve(mirror,f),'utf8'));
      const pair=read();
      assert.deepEqual(pair,files.map(f=>readFileSync(f,'utf8')));
      const guard=pair[0].match(/CREATE TABLE public.(hb_pair_\w+)/)[1];
      assert.ok(pair[1].includes('DROP TABLE public.'+guard+';'));
      assert.throws(()=>publishPair(mirror,files.reverse(),(from,to)=>{
        if(to.endsWith('02-data.sql'))throw Error('simulated failure');
        renameSync(from,to);
      }),/simulated failure/);
      assert.deepEqual(read(),pair);
    }finally{rmSync(cwd,{recursive:true,force:true});}
    execFileSync(process.execPath,['tests/p0-queue.js'],{env,stdio:'inherit'});
  } finally {
    await pool.query('DROP DATABASE '+name);
  }
} finally {await pool.end();}
