import '../config/env.js';
import { configurePreview } from '../auth/preview.js';
import pg from 'pg';
if (!process.env.DATABASE_URL) {
  throw new Error('Chưa có DATABASE_URL. Hãy tạo tệp .env theo hướng dẫn trong README.md.');
}
export const preview = configurePreview(process.env);
const database = new URL(process.env.DATABASE_URL);
export const demoPin =
  process.env.NODE_ENV !== 'production' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(database.hostname) &&
  (database.pathname.endsWith('_demo') ||
    (database.pathname.endsWith('_test') && process.env.DEMO_PIN === '1'));
function setting(name, fallback) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1 || value > 2147483647)
    throw Error(name + ' không hợp lệ');
  return value;
}
const statement = setting('PG_STATEMENT_MS', 8000);
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ...(process.env.HB_READ_ONLY === '1' ? { options: '-c default_transaction_read_only=on' } : {}),
  max: setting('PG_POOL_MAX', 12),
  connectionTimeoutMillis: setting('PG_CONNECT_MS', 3000),
  idleTimeoutMillis: setting('PG_IDLE_MS', 30000),
  statement_timeout: statement,
  query_timeout: statement + 2000,
});
export function poolStats() {
  return { total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount };
}
pool.on('error', (error) => console.error('PostgreSQL idle connection', error.code, poolStats()));
export function dbUnavailable(error) {
  return (
    [
      'ECONNREFUSED',
      'ECONNRESET',
      'ETIMEDOUT',
      'EPIPE',
      '57P01',
      '57P02',
      '57P03',
      '08006',
      '08001',
      '53300',
      '57014',
    ].includes(error.code) ||
    /timeout exceeded when trying to connect|connection terminated|query read timeout|connection timeout/i.test(
      error.message
    )
  );
}
