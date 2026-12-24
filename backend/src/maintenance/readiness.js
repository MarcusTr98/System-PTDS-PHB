import { pool } from '../db/database.js';
import { checklistSql } from './checklist.js';
try {
  const { rows } = await pool.query(checklistSql);
  console.table(rows);
  console.log('Số mục cần rà soát', rows.length);
} finally {
  await pool.end();
}
