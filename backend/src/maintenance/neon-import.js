import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pool } from '../db/database.js';
import { neonUrl } from '../auth/preview.js';

const url = neonUrl(process.env.NEON_DATABASE_URL);
const mac = '/Applications/Postgres.app/Contents/Versions/latest/bin';
const bin = process.env.PG_BIN || (existsSync(mac) ? mac : '');
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  PGHOST: url.hostname,
  PGPORT: url.port || '5432',
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGSSLMODE: 'verify-full',
  PGSSLROOTCERT: 'system',
};
const psql = (args, input) =>
  execFileSync(
    join(bin, 'psql'),
    [
      '-X',
      '-w',
      '-q',
      '-v',
      'ON_ERROR_STOP=1',
      '-d',
      decodeURIComponent(url.pathname.slice(1)),
      ...args,
    ],
    { env, input, stdio: ['pipe', 'pipe', 'pipe'], encoding: 'utf8' }
  );
const empty = "NOT EXISTS(SELECT FROM pg_class WHERE relnamespace='public'::regnamespace)";
try {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env.DATABASE_URL).hostname))
    throw Error('Nguồn phải là PostgreSQL cục bộ.');
  if (psql(['-Atc', 'SELECT ' + empty]).trim() !== 't') throw Error('Neon đã có dữ liệu, dừng nhập.');
  if (process.env.BACKUP_KEY || process.env.NODE_ENV === 'production')
    throw Error('Chỉ nhập bản diễn tập cục bộ chưa mã hóa.');
  execFileSync(process.execPath, ['backend/src/maintenance/backup.js', '--demo-import'], {
    stdio: 'inherit',
  });
  const files = ['backups/01-schema.sql', 'backups/02-data.sql'];
  const data = readFileSync(files[1], 'utf8');
  const tables = [...data.matchAll(/^COPY public\.(\w+) .* FROM stdin;\n([\s\S]*?)^\\\.$/gm)];
  if (tables.length !== 42) throw Error('Cần rà lại danh mục bảng trước khi nhập.');
  const check = tables
    .map(
      ([, name, body]) =>
        'IF (SELECT count(*) FROM public."' +
        name +
        '") <> ' +
        (body.split('\n').length - 1) +
        " THEN RAISE EXCEPTION 'Sai số dòng'; END IF;"
    )
    .join('\n');
  psql([
    '-1',
    '-c',
    'DO $$ BEGIN IF NOT (' + empty + ") THEN RAISE EXCEPTION 'DB đã có dữ liệu'; END IF; END $$",
    '-f',
    files[0],
    '-f',
    files[1],
    '-c',
    'DO $$ BEGIN ' + check + ' END $$',
    '-c',
    'DELETE FROM trusted_devices; DELETE FROM login_sessions; DELETE FROM login_limits; DELETE FROM push_devices; DELETE FROM push_keys; DELETE FROM help_jobs;',
  ]);
  console.log('Đã nạp và đối chiếu số dòng 42 bảng trên Neon.');
} catch (error) {
  console.error(
    error.status !== undefined
      ? 'Lỗi PostgreSQL. Kiểm tra kết nối trực tiếp, phiên bản và quyền Neon.'
      : error.message
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
