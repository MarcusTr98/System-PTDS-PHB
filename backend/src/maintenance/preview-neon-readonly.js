import { parseEnv } from 'node:util';
import { readFileSync } from 'node:fs';
import { neonUrl } from '../auth/preview.js';

if (process.env.RENDER === 'true') throw Error('Chỉ xem trước trên máy cá nhân.');
const app = neonUrl(parseEnv(readFileSync('.env.render', 'utf8')).DATABASE_URL);
const local = parseEnv(readFileSync('.env', 'utf8'));
const owner = neonUrl(local.NEON_DATABASE_URL);
if (app.host !== owner.host || app.pathname !== owner.pathname || app.username === owner.username)
  throw Error('Kiểm tra lại database và tài khoản ứng dụng Render.');
Object.assign(process.env, {
  DATABASE_URL: app.href,
  APP_ENV: 'development',
  NODE_ENV: 'development',
  HB_READ_ONLY: '1',
  PORT: '3002',
  DUTY_PHONE: local.DUTY_PHONE || '',
  RETENTION_AUTO: '0',
  PG_REALTIME: '1',
});
await import('../server.js');
