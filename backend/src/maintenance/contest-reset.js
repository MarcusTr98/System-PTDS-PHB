import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEnv, isDeepStrictEqual } from 'node:util';
import pg from 'pg';
import { contestDatabase } from '../config/contest.js';
import { runMigrations } from '../db/migrations.js';
import { archive, archiveKey } from './archive.js';

const profile = parseEnv(readFileSync('.env.contest.local', 'utf8'));
const url = new URL(profile.DATABASE_URL);
const source = contestDatabase({ ...process.env, HB_CONTEST: '1', DATABASE_URL: url.href });
const [action, id] = process.argv.slice(2);
const valid = /^[a-f0-9]{32}$/;
if (!source || !((action === 'save' && !id) || (action === 'restore' && valid.test(id ?? ''))))
  throw Error('Dùng demo:save hoặc demo:restore -- <mã bản lưu>.');
const key = archiveKey(parseEnv(readFileSync('.env.backup', 'utf8')));
const root = 'backups/contest';
const mac = '/Applications/Postgres.app/Contents/Versions/latest/bin';
const bin = process.env.PG_BIN || (existsSync(mac) ? mac : '');
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  PGHOST: url.hostname.replace(/[\[\]]/g, ''),
  PGPORT: url.port || '5432',
};
if (url.username) env.PGUSER = decodeURIComponent(url.username);
if (url.password) env.PGPASSWORD = decodeURIComponent(url.password);
const tmp = await mkdtemp(join(tmpdir(), 'hb-contest-'));
const db = new pg.Client({ connectionString: url.href });
async function counts(client) {
  return (
    await client.query(`SELECT (SELECT count(*) FROM staff WHERE active) AS staff,
   (SELECT count(*) FROM sites) AS sites,(SELECT count(*) FROM incidents) AS incidents,
   (SELECT count(*) FROM orders) AS orders,(SELECT count(*) FROM citizen_status_reports) AS reports`)
  ).rows[0];
}
try {
  await db.connect();
  if (action === 'save') {
    await mkdir(root, { recursive: true, mode: 0o700 });
    const code = randomUUID().replaceAll('-', '');
    const files = ['manifest', 'snapshot'].map((f) => join(tmp, f));
    await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const snapshot = (await db.query('SELECT pg_export_snapshot() AS id')).rows[0].id;
    await writeFile(files[0], JSON.stringify({ source, counts: await counts(db) }));
    execFileSync(
      join(bin, 'pg_dump'),
      [
        '-Fc',
        '--snapshot=' + snapshot,
        '-f',
        files[1],
        ...['login_sessions', 'trusted_devices', 'push_devices', 'push_keys'].map(
          (t) => '--exclude-table-data=public.' + t
        ),
        source,
      ],
      { env }
    );
    await db.query('COMMIT');
    await archive(root, files, code, key);
    console.log('Đã lưu mã hóa', code);
  } else {
    const folder = await archive(tmp, join(root, id), id, key, true);
    const meta = JSON.parse(readFileSync(join(folder, '01-schema.sql'), 'utf8'));
    if (meta.source !== source) throw Error('Bản lưu thuộc hồ sơ khác.');
    const name = 'hb_replay_' + randomUUID().replaceAll('-', '') + '_demo';
    await db.query('CREATE DATABASE ' + name + ' TEMPLATE template0');
    url.pathname = '/' + name;
    const copy = new pg.Client({ connectionString: url.href });
    try {
      execFileSync(
        join(bin, 'pg_restore'),
        ['--single-transaction', '--no-owner', '--no-acl', '-d', name, join(folder, '02-data.sql')],
        { env }
      );
      const restored = new pg.Pool({ connectionString: url.href });
      try {
        await runMigrations(restored);
      } finally {
        await restored.end();
      }
      await copy.connect();
      const actual = await counts(copy);
      if (!isDeepStrictEqual(actual, meta.counts)) throw Error('Số liệu phục hồi không khớp.');
      await copy.end();
      console.log(actual);
      console.log('Chạy sau khi dừng bản local: npm run demo -- ' + name);
    } catch (error) {
      await copy.end();
      await db.query('DROP DATABASE ' + name);
      throw error;
    }
  }
} finally {
  await db.end();
  await rm(tmp, { recursive: true, force: true });
}
