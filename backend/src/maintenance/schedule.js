import { archiveKey } from './archive.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { loadEnvFile } from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
try {
  loadEnvFile('.env.backup');
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}
try {
  loadEnvFile('.env');
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}
archiveKey();
const remote = process.argv[2] === '--neon';
const days = Number(process.env.BACKUP_INTERVAL_DAYS || (remote ? 7 : 1));
if (!Number.isInteger(days) || days < 1 || days > 365) throw Error('BACKUP_INTERVAL_DAYS không hợp lệ.');
const args = ['backend/src/maintenance/backup.js'];
if (remote) args.push('--neon');
for (;;) {
  try {
    await promisify(execFile)(process.execPath, args);
    console.log(new Date().toISOString(), 'Đã kiểm tra và mã hóa bản sao.');
    await sleep(days * 86400000);
  } catch {
    console.error(
      new Date().toISOString(),
      'Sao lưu lỗi. Kiểm tra kho lưu và PostgreSQL.',
      remote ? 'Thử lại sau 24 giờ.' : 'Thử lại sau 15 phút.'
    );
    await sleep(remote ? 86400000 : 900000);
  }
}
