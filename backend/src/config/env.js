import { contestDatabase } from './contest.js';
import { loadEnvFile } from 'node:process';

// APP_ENV is supplied by the launcher. Never mix a staging profile with local credentials.
const profiles = new Map([
  ['development', '.env.development'],
  ['staging', '.env.staging'],
  ['production', '.env.production'],
  ['test', '.env.test'],
]);
const profile = process.env.APP_ENV;
if (profile && !profiles.has(profile)) throw Error('APP_ENV không hợp lệ.');
try {
  if (process.env.HB_CONTEST !== '1') loadEnvFile(profiles.get(profile) ?? '.env');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

export const contestName = contestDatabase(process.env);
export const contest = !!contestName;
if (contest) {
  process.env.RETENTION_AUTO = '0';
  process.env.DUTY_PHONE = process.env.CONTEST_DUTY_PHONE || '';
  delete process.env.ALERT_WEBHOOK;
}
