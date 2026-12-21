import { readFile } from 'node:fs/promises';
import { pool } from './database.js';
try {
  const sql = await readFile(new URL('../../database/001_schema.sql', import.meta.url), 'utf8');
  await pool.query(sql);
  console.log('Đã tạo các bảng cơ sở dữ liệu.');
} catch (error) {
  console.error('Chưa tạo được bảng:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
