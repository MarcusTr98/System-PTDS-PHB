import '../config/env.js'
import {configurePreview} from '../auth/preview.js';
import pg from 'pg';
if (!process.env.DATABASE_URL) {
  throw new Error('Chưa có DATABASE_URL. Hãy tạo tệp .env theo hướng dẫn trong README.md.');
}
export const preview=configurePreview(process.env);
const database=new URL(process.env.DATABASE_URL);
export const demoPin=!!preview||(process.env.NODE_ENV!=='production'&&
  ['localhost','127.0.0.1','[::1]'].includes(database.hostname)&&
  (database.pathname.endsWith('_demo')||(database.pathname.endsWith('_test')&&process.env.DEMO_PIN==='1')));
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
