import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import pg from 'pg';
import {pool} from '../backend/src/db/database.js';
import {runMigrations} from '../backend/src/db/migrations.js';

const url=new URL(process.env.DATABASE_URL);
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname));
const name='hb_upgrade_'+randomUUID().replaceAll('-','')+'_test';
url.pathname='/'+name;
const db=new pg.Pool({connectionString:url.href});
await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
try{
  const previous=readFileSync('database/release/install.sql','utf8').split('-- 033_safety.sql')[0];
  await db.query(previous+'\nCOMMIT;');
  assert.equal((await db.query("SELECT max(filename) AS last FROM schema_migrations")).rows[0].last,'032_handover.sql');
  await runMigrations(db);
  await runMigrations(db);
  await db.query('SELECT s.qr_enabled,r.urgent FROM sites s,citizen_status_reports r LIMIT 0');
  await db.query('SELECT 1 FROM login_sessions,login_limits,help_jobs LIMIT 0');
  console.log('Nâng từ 032 thành công, chạy lại không thay đổi schema.');
}finally{
  await db.end();
  await pool.query('DROP DATABASE '+name);
  await pool.end();
}
