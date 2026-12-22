// Create a disposable local database. Never seed or write to the source database.
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {pool} from '../backend/src/database.js';

const url=new URL(process.env.DATABASE_URL);
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Chỉ diễn tập trên PostgreSQL cục bộ.');
const name='hb_drill_'+randomUUID().replaceAll('-','')+'_test';
url.pathname='/'+name;
try {
  await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
  try {
    const env={...process.env,DATABASE_URL:url.href,TEST_DATABASE_URL:url.href,APP_PUBLIC_URL:''};
    for(const task of ['db:setup:dev','db:seed:demo','test:business']){
      execFileSync('npm',['run',task],{stdio:'inherit',env});
    }
  } finally {
    await pool.query('DROP DATABASE '+name);
  }
} finally {await pool.end();}
