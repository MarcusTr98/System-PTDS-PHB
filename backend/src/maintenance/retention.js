import { pool } from '../db/database.js';
import { retainCitizenData } from './citizen-data.js';
try {
  await retainCitizenData(process.argv[2] === '--apply');
} finally {
  await pool.end();
}
