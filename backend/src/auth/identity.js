import { promisify } from 'node:util';
import { scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { pool, preview } from '../db/database.js';
const derive = promisify(scrypt);
const initial = new Map([
  ['admin', process.env.SUPER_ADMIN_PASSWORD],
  ['truongban', process.env.COMMANDER_PASSWORD],
  ['chihuypho', process.env.DEPUTY_PASSWORD],
]);
async function matches(user, value) {
  if (typeof value !== 'string' || !value) return false;
  if (!user.password_hash) {
    if (!user.username || user.access_group !== 'command') return false;
    const secret = initial.get(user.username);
    return !!secret && timingSafeEqual(digest(secret), digest(value));
  }
  const [salt, key] = user.password_hash.split(':');
  return timingSafeEqual(await derive(value, salt, 64), Buffer.from(key, 'hex'));
}
const production = process.env.NODE_ENV === 'production';
const live = production && !preview;
const environment = preview ? 'preview' : live ? 'live' : 'local';
const digest = (value) => createHash('sha256').update(value).digest();
const fingerprint = (value) => digest(value || '').toString('hex');
const revoke = (id) => pool.query('DELETE FROM login_sessions WHERE account_id=$1', [id]);
const accountSql = `SELECT u.id,u.password_hash,u.activation_until,u.auth_version,u.totp_secret,u.last_login_at,u.username,u.staff_id,u.access_group,s.login_phone,s.name,s.role,
  (SELECT a.area_id FROM staff_assignments a WHERE a.staff_id=u.staff_id AND a.role=s.role AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
   ORDER BY starts_at DESC LIMIT 1) AS area_id
  FROM users u LEFT JOIN staff s ON s.id=u.staff_id
  WHERE u.enabled AND (u.access_group<>'command' OR u.username IN ('admin','truongban','chihuypho')) AND (u.staff_id IS NULL OR (s.active AND NOT s.is_example))`;
function profile(user) {
  if (!user) return { active: false, staff: null, group: 'public' };
  const linkedName = user.name?.trim();
  const personalName =
    (user.username === 'admin' && ['IT cơ sở', 'Super Admin · IT cơ sở'].includes(linkedName)
      ? ''
      : linkedName) ||
    (user.username === 'admin' ? process.env.ADMIN_DISPLAY_NAME?.trim() : '') ||
    null;
  return {
    mfa: !!user.totp_secret,
    active: user.access_group === 'command',
    group: user.access_group,
    staff: {
      id: user.staff_id,
      personalName,
      name: personalName || user.username,
      role: user.role,
      area: user.area_id,
      phone: user.login_phone,
      lastLogin: user.last_login_at,
      login: user.access_group === 'command' ? user.username : user.login_phone,
    },
  };
}

export {
  derive,
  matches,
  production,
  live,
  environment,
  digest,
  fingerprint,
  revoke,
  accountSql,
  profile,
};
