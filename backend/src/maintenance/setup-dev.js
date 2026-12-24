import { pool } from '../db/database.js';
import { runMigrations } from '../db/migrations.js';
try {
  const url = new URL(process.env.DATABASE_URL);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    throw new Error('Lệnh khởi tạo này chỉ dành cho PostgreSQL cục bộ.');
  const check = await pool.query("SELECT to_regclass('public.areas') AS existing");
  if (check.rows[0].existing)
    throw new Error('Cơ sở dữ liệu đã có bảng areas. Dùng hướng dẫn migration trong README.');
  await runMigrations(pool);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
