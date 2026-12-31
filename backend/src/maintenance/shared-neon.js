import { parseEnv } from 'node:util';
import { readFileSync } from 'node:fs';
import { neonUrl } from '../auth/preview.js';

if (process.env.RENDER === 'true') throw Error('Chỉ chạy trên máy cá nhân.');
const settings = parseEnv(readFileSync('.env.render', 'utf8'));
const local = parseEnv(readFileSync('.env', 'utf8'));
const app = neonUrl(settings.DATABASE_URL);
const owner = neonUrl(local.NEON_DATABASE_URL);
if (app.host !== owner.host || app.pathname !== owner.pathname || app.username === owner.username)
  throw Error('Kiểm tra lại database và tài khoản ứng dụng Render.');
if (settings.NODE_ENV !== 'production' || settings.HB_MODE !== 'preview')
  throw Error('Cần cấu hình Render preview.');
Object.assign(process.env, settings, {
  APP_ENV: 'production',
  HB_LOCAL_NEON: '1',
  HB_READ_ONLY: '0',
  PORT: '3003',
  PG_REALTIME: '1',
  PG_LISTEN_URL: app.href,
  TRUST_PROXY_HOPS: '0',
  DUTY_PHONE: settings.DUTY_PHONE || local.DUTY_PHONE || '',
  RETENTION_AUTO: '0',
});
console.log('Dữ liệu dùng chung với Render. Mọi thay đổi được ghi trực tiếp vào Neon.');
await import('../server.js');
