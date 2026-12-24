import { pool } from '../db/database.js';
import { runMigrations } from '../db/migrations.js';
try {
  const argument = process.argv.slice(2);
  if (argument.length > 1 || (argument.length && !/^--baseline=\d{3}$/.test(argument[0])))
    throw new Error('Tham số hợp lệ: --baseline=NNN');
  await runMigrations(pool, { baseline: argument[0]?.split('=')[1] });
  console.log('Migration hoàn tất.');
} catch (error) {
  console.error('Migration thất bại:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
