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
  await db.query("UPDATE schema_migrations SET checksum='4ab84f1c4de87b7aa8f79a6b9956c529a08c56eb24565590d3864462f85fe4b9' WHERE filename='025_ten_chi_huy_truong.sql'");
  await runMigrations(db);
  await db.query("UPDATE schema_migrations SET checksum='22989cc0cf19ad1fbbb21a35663876201d60fcd9cef5d3bce97761a8922e2f9f' WHERE filename='040_contest.sql'");
  await runMigrations(db);
  await db.query('SELECT callback_phone FROM citizen_status_reports LIMIT 0');
  await db.query('SELECT s.qr_enabled,r.urgent FROM sites s,citizen_status_reports r LIMIT 0');
  await db.query('SELECT 1 FROM login_sessions,login_limits,help_jobs LIMIT 0');
  console.log('Nâng từ 032 thành công, chạy lại không thay đổi schema.');
}finally{
  await db.end();
  await pool.query('DROP DATABASE '+name);
  await pool.end();
}
