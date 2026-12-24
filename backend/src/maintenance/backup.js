import { archive, archiveKey } from './archive.js';
import { publishPair } from './backup-pair.js';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync, closeSync, appendFileSync, unlinkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { pool } from '../db/database.js';
import pg from 'pg';
import { neonUrl } from '../auth/preview.js';

const url = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
  throw Error('Chỉ sao lưu PostgreSQL cục bộ.');
const remote = process.argv[2] === '--neon';
const testPair =
  process.argv[2] === '--test-pair' &&
  process.env.NODE_ENV === 'test' &&
  /^\/hb_drill_[a-f0-9]{32}_test$/.test(url.pathname);
const demoPair =
  process.argv[2] === '--demo-import' &&
  process.env.NODE_ENV !== 'production' &&
  /_(demo|test)$/.test(url.pathname);
const encrypted = !testPair && !demoPair;
if (encrypted && !process.env.BACKUP_KEY && existsSync('.env.backup'))
  process.loadEnvFile('.env.backup');
const key = encrypted ? archiveKey() : null;
const target = remote ? neonUrl(process.env.NEON_DATABASE_URL) : url;
const db = remote ? new pg.Pool({ connectionString: target.href }) : pool;
const mac = '/Applications/Postgres.app/Contents/Versions/latest/bin';
const bin = process.env.PG_BIN || (existsSync(mac) ? mac : '');
const env = { ...process.env, PGHOST: url.hostname.replace(/[\[\]]/g, ''), PGPORT: url.port || '5432' };
if (url.username) env.PGUSER = decodeURIComponent(url.username);
if (url.password) env.PGPASSWORD = decodeURIComponent(url.password);
const dumpEnv = remote
  ? {
      ...env,
      PGHOST: target.hostname,
      PGPORT: target.port || '5432',
      PGUSER: decodeURIComponent(target.username),
      PGPASSWORD: decodeURIComponent(target.password),
      PGSSLMODE: 'verify-full',
      PGSSLROOTCERT: 'system',
    }
  : env;
for (const vars of [env, dumpEnv]) {
  for (const k of Object.keys(vars))
    if (
      ![
        'PATH',
        'HOME',
        'LANG',
        'TMPDIR',
        'PGHOST',
        'PGPORT',
        'PGUSER',
        'PGPASSWORD',
        'PGSSLMODE',
        'PGSSLROOTCERT',
      ].includes(k)
    )
      delete vars[k];
}
function run(name, args, stdout = 'inherit') {
  execFileSync(join(bin, name), ['--no-password', ...args], {
    env: name === 'pg_dump' ? dumpEnv : env,
    stdio: ['ignore', stdout, 'inherit'],
  });
}
process.umask(0o077);
const dir = remote ? 'backups/neon' : 'backups';
mkdirSync(dir, { recursive: true, mode: 0o700 });
const schema = dir + '/01-schema.sql',
  data = dir + '/02-data.sql';
async function inventory(db) {
  const { rows } = await db.query(
    "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"
  );
  const data = {};
  for (const { tablename } of rows) {
    const table = '"' + tablename.replaceAll('"', '""') + '"';
    const check = await db.query(`SELECT count(*) AS n,md5(string_agg(h,'' ORDER BY h)) AS fingerprint
      FROM (SELECT md5(row_to_json(t)::text) AS h FROM public.${table} t) r`);
    data[tablename] = check.rows[0];
  }
  return data;
}
const source = await db.connect();
try {
  await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  await source.query("SET LOCAL TIME ZONE 'UTC'");
  const lock = await source.query('SELECT pg_try_advisory_xact_lock(734281905) AS acquired');
  if (!lock.rows[0].acquired) throw Error('Đã có tác vụ sao lưu.');
  if (demoPair) {
    const demo = await source.query(
      "SELECT EXISTS(SELECT FROM staff WHERE demo_key IS NOT NULL) OR EXISTS(SELECT FROM sites WHERE code LIKE 'DEMO-%') AS ok"
    );
    if (!demo.rows[0].ok) throw Error('Chỉ xuất dữ liệu diễn tập để khởi tạo Neon.');
  }
  const snapshot = (await source.query('SELECT pg_export_snapshot() AS id')).rows[0].id;
  const dump = (mode, file) => {
    const fd = openSync(file, 'a', 0o600);
    try {
      run(
        'pg_dump',
        [
          '--no-owner',
          '--no-acl',
          '--snapshot=' + snapshot,
          mode,
          decodeURIComponent(target.pathname.slice(1)),
        ],
        fd
      );
    } finally {
      closeSync(fd);
    }
  };
  const id = randomUUID().replaceAll('-', '');
  const name = 'hb_restore_' + id;
  const temp = new URL(url);
  temp.pathname = '/' + name;
  const restored = new pg.Pool({ connectionString: temp.href, options: '-c timezone=UTC' });
  const a = schema + '.' + id,
    b = data + '.' + id;
  try {
    for (const file of [a, b])
      appendFileSync(file, '-- Hong Bang backup ' + id + '\n', { flag: 'wx', mode: 0o600 });
    dump('--schema-only', a);
    appendFileSync(a, '\nCREATE TABLE public.hb_pair_' + id + ' (guard integer);\n');
    appendFileSync(b, '\nDROP TABLE public.hb_pair_' + id + ';\n');
    // Suspend only the two application triggers during import, leaving FK checks active.
    const triggers = (action) => {
      appendFileSync(b, '\nALTER TABLE public.staff ' + action + ' TRIGGER staff_user_insert;\n');
      appendFileSync(b, 'ALTER TABLE public.cabinet_items ' + action + ' TRIGGER cabinet_history;\n');
    };
    triggers('DISABLE');
    dump('--data-only', b);
    triggers('ENABLE');
    await pool.query('CREATE DATABASE ' + name + ' TEMPLATE template0');
    try {
      run('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-q', '-1', '-d', name, '-f', a, '-f', b]);
      const original = await inventory(source);
      const copy = await inventory(restored);
      if (JSON.stringify(original) !== JSON.stringify(copy))
        throw Error('Dữ liệu khôi phục không khớp.');
      console.log('Đã đối chiếu', Object.keys(copy).length, 'bảng.');
    } finally {
      await restored.end();
      await pool.query('DROP DATABASE ' + name);
    }
    const mirror = process.env.BACKUP_MIRROR_DIR;
    if (mirror && !existsSync(mirror)) throw Error('Chưa gắn thư mục sao lưu thứ hai.');
    if (encrypted) {
      console.log(await archive(dir, [a, b], id, key));
      if (mirror) await archive(mirror, [a, b], id, key);
    } else {
      if (mirror) publishPair(mirror, [a, b]);
      publishPair(dir, [a, b]);
      console.log(schema, data);
    }
  } finally {
    for (const file of [a, b]) if (existsSync(file)) unlinkSync(file);
  }
} finally {
  await source.query('ROLLBACK');
  source.release();
  if (remote) await db.end();
  await pool.end();
}
