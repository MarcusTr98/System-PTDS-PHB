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
export const activeAlerts = () =>
  pool.query(
    'SELECT id,topic,title,scope,body,published_at,expires_at FROM emergency_alerts WHERE withdrawn_at IS NULL AND expires_at>now() ORDER BY published_at DESC'
  );
export const saveAlert = (a) =>
  a.action === 'withdraw'
    ? pool.query(
        'UPDATE emergency_alerts SET withdrawn_at=now() WHERE id=$1 AND withdrawn_at IS NULL AND expires_at>now() RETURNING id',
        [a.id]
      )
    : pool.query(
        'INSERT INTO emergency_alerts(topic,title,scope,body,expires_at) SELECT $1,$2,$3,$4,$5 WHERE $5::timestamptz>now() RETURNING id',
        [a.topic, a.title, a.scope, a.body, a.expiresAt]
      );
