import {archiveKey} from './archive.js';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {loadEnvFile} from 'node:process';
import {setTimeout as sleep} from 'node:timers/promises';
try{loadEnvFile('.env.backup');}catch(e){if(e.code!=='ENOENT')throw e;}
try{loadEnvFile('.env');}catch(e){if(e.code!=='ENOENT')throw e;}
archiveKey();
const args=['backend/src/maintenance/backup.js'];
if(process.argv[2]==='--neon')args.push('--neon');
for(;;){
  try{
    await promisify(execFile)(process.execPath,args);
    console.log(new Date().toISOString(),'Đã kiểm tra và mã hóa bản sao.');
    await sleep(86400000);
  }catch{
    console.error(new Date().toISOString(),'Sao lưu lỗi. Kiểm tra kho lưu và PostgreSQL. Thử lại sau 15 phút.');
    await sleep(900000);
  }
}
