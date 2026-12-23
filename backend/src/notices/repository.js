import { pool } from '../db/database.js';
export const latest = () =>
  pool.query(
    'SELECT id,title,body,published_at FROM public_notices ORDER BY published_at DESC LIMIT 50'
  );
export const insert = ({ title, body }) =>
  pool.query('INSERT INTO public_notices(title,body) VALUES ($1,$2)', [title, body]);
