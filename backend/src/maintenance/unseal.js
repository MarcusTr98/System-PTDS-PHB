import { archive, archiveKey } from './archive.js';
import { basename } from 'node:path';
import { loadEnvFile } from 'node:process';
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
const [, , source, target] = process.argv;
if (!target || !source || !/^[a-f0-9]{32}$/.test(basename(source)))
  throw Error('Cần thư mục bản sao và thư mục đích riêng.');
console.log(await archive(target, source, basename(source), archiveKey(), true));
