import {configurePreview} from '../auth/preview.js';
import pg from 'pg';
import { loadEnvFile } from 'node:process';
try { loadEnvFile('.env'); } catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (!process.env.DATABASE_URL) {
  throw new Error('Chưa có DATABASE_URL. Hãy tạo tệp .env theo hướng dẫn trong README.md.');
}
export const preview=configurePreview(process.env);
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
