import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const profile = parseEnv(readFileSync('.env.contest.local', 'utf8'));
const replay = process.argv[2];
if (replay) {
  if (!/^hb_replay_[a-f0-9]{32}_demo$/.test(replay)) throw Error('Tên bản phục hồi không hợp lệ.');
  const url = new URL(profile.DATABASE_URL);
  url.pathname = '/' + replay;
  profile.DATABASE_URL = url.href;
}
Object.assign(process.env, {
  HB_CONTEST: '1',
  CONTEST_DUTY_PHONE: profile.DUTY_PHONE || '',
  DATABASE_URL: profile.DATABASE_URL || '',
  APP_PUBLIC_URL: profile.APP_PUBLIC_URL || '',
  PORT: profile.PORT || '3001',
});
await import('./server.js');
