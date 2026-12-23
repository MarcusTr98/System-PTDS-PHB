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
  loadEnvFile(profiles.get(profile) ?? '.env');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
