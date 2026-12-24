import { createHash, timingSafeEqual } from 'node:crypto';

export function neonUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error('Thiếu hoặc sai URL PostgreSQL của Neon.');
  }
  if (
    url.protocol !== 'postgresql:' ||
    !/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname) ||
    url.hostname.includes('-pooler.') ||
    !url.password ||
    !url.username ||
    url.pathname.length < 2
  )
    throw Error('Cần URL PostgreSQL trực tiếp của Neon.');
  const clean = new URL(url.href);
  clean.search = '?sslmode=verify-full';
  clean.hash = '';
  return clean;
}

export function configurePreview(env) {
  if (env.RENDER !== 'true') return null;
  const origin = new URL(env.RENDER_EXTERNAL_URL);
  if (
    origin.protocol !== 'https:' ||
    !origin.hostname.endsWith('.onrender.com') ||
    env.NODE_ENV !== 'production' ||
    env.HB_MODE !== 'preview' ||
    !/^\S{24,128}$/.test(env.HB_PREVIEW_PASSWORD || '') ||
    !/^[a-f0-9]{64}$/i.test(env.MFA_KEY || '')
  )
    throw Error('Thiếu cấu hình bảo vệ bản thử Render.');
  env.APP_PUBLIC_URL = origin.origin;
  env.DATABASE_URL = neonUrl(env.DATABASE_URL).href;
  const digest = (value) => createHash('sha256').update(value).digest();
  const expected = digest('Basic ' + Buffer.from('demo:' + env.HB_PREVIEW_PASSWORD).toString('base64'));
  return (header) => timingSafeEqual(expected, digest(header || ''));
}
