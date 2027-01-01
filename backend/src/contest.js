import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const profile = parseEnv(readFileSync('.env.contest.local', 'utf8'));
const choice = process.argv[2];
const scenario = ['flood', 'fire'].includes(choice);
const replay = scenario ? parseEnv(readFileSync('.env.scenarios.local', 'utf8'))[choice] : choice;
if (scenario && !replay) throw Error('Chưa cấu hình bản sao tình huống.');
if (scenario) console.log(choice === 'flood' ? '[Giả định] Ngập lụt' : '[Giả định] Cháy nổ');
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
  PORT:
    scenario && process.env.HB_WIFI !== '1'
      ? choice === 'flood'
        ? '3101'
        : '3102'
      : profile.PORT || '3001',
});
await import('./server.js');
