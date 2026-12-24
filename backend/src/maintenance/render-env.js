import { loadEnvFile } from 'node:process';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { neonUrl } from '../auth/preview.js';
loadEnvFile('.env');
const runtime = neonUrl(process.env.NEON_APP_DATABASE_URL);
if (
  process.env.NEON_DATABASE_URL &&
  runtime.username === neonUrl(process.env.NEON_DATABASE_URL).username
)
  throw Error('Phải dùng tài khoản ứng dụng riêng, không dùng tài khoản quản trị.');
const settings = {
  NODE_VERSION: '24',
  NODE_ENV: 'production',
  HB_MODE: 'preview',
  HB_PREVIEW_PASSWORD: randomBytes(24).toString('hex'),
  DATABASE_URL: runtime.href,
  MFA_KEY: process.env.MFA_KEY,
};
if (!/^[a-f0-9]{64}$/i.test(settings.MFA_KEY || '')) throw Error('Kiểm tra MFA_KEY');
for (const key of ['SUPER_ADMIN_PASSWORD', 'DEPUTY_PASSWORD', 'SECRETARY_PASSWORD']) {
  if (!process.env[key] || /[\r\n]/.test(process.env[key])) throw Error('Kiểm tra ' + key);
  settings[key] = process.env[key];
}
writeFileSync(
  '.env.render',
  Object.entries(settings)
    .map(([k, v]) => k + '=' + JSON.stringify(v))
    .join('\n') + '\n',
  { flag: 'wx', mode: 0o600 }
);
console.log('Đã tạo .env.render riêng tư cho Render. Không chia sẻ tệp.');
