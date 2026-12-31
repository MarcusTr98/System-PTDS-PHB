import { loadEnvFile } from 'node:process';
import { writeFileSync } from 'node:fs';
import { neonUrl } from '../auth/preview.js';
import { dutyPhone } from '../shared/schemas.js';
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
  DATABASE_URL: runtime.href,
  MFA_KEY: process.env.MFA_KEY,
};
if (process.env.DUTY_PHONE) {
  if (!dutyPhone.safeParse(process.env.DUTY_PHONE).success) throw Error('Kiểm tra DUTY_PHONE');
  settings.DUTY_PHONE = process.env.DUTY_PHONE;
}
if (!/^[a-f0-9]{64}$/i.test(settings.MFA_KEY || '')) throw Error('Kiểm tra MFA_KEY');
for (const key of ['SUPER_ADMIN_PASSWORD', 'COMMANDER_PASSWORD', 'DEPUTY_PASSWORD']) {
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
