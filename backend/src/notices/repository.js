import { pool } from '../db/database.js';
export const latest = () =>
  pool.query(
    'SELECT id,title,body,published_at,expires_at FROM public_notices WHERE expires_at IS NULL OR expires_at>now() ORDER BY published_at DESC LIMIT 50'
  );
export const insert = ({ title, body, expiresAt }) =>
  pool.query('INSERT INTO public_notices(title,body,expires_at) VALUES ($1,$2,$3)', [
    title,
    body,
    expiresAt,
  ]);
