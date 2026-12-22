import { readFile } from 'node:fs/promises';
import { pool } from './database.js';
const files = ['001_schema.sql','004_vai_tro_nghiep_vu.sql','012_danh_muc_van_hanh.sql','014_thong_bao_cong_khai.sql','015_doi_tuong_ban_do.sql','016_bieu_tuong_ban_do.sql'];
try {
  const url = new URL(process.env.DATABASE_URL);
  if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname))
    throw new Error('Lệnh khởi tạo này chỉ dành cho PostgreSQL cục bộ.');
  const check = await pool.query("SELECT to_regclass('public.areas') AS existing");
  if (check.rows[0].existing) throw new Error('Cơ sở dữ liệu đã có bảng areas. Xem hướng dẫn cập nhật từng tệp trong docs.');
  for (const file of files) {
    await pool.query(await readFile(new URL('../../database/' + file, import.meta.url), 'utf8'));
    console.log('Đã chạy', file);
  }
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { await pool.end(); }
