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
  if (env.RENDER !== 'true') {
    if (env.HB_LOCAL_NEON !== '1') return null;
    if (
      env.NODE_ENV !== 'production' ||
      env.HB_MODE !== 'preview' ||
      env.PORT !== '3003' ||
      !/^[a-f0-9]{64}$/i.test(env.MFA_KEY || '')
    )
      throw Error('Thiếu cấu hình kết nối Neon trên máy cá nhân.');
    env.DATABASE_URL = neonUrl(env.DATABASE_URL).href;
    env.APP_PUBLIC_URL = 'http://localhost:3003';
    return true;
  }
  const origin = new URL(env.RENDER_EXTERNAL_URL);
  if (
    origin.protocol !== 'https:' ||
    !origin.hostname.endsWith('.onrender.com') ||
    env.NODE_ENV !== 'production' ||
    env.HB_MODE !== 'preview' ||
    !/^[a-f0-9]{64}$/i.test(env.MFA_KEY || '')
  )
    throw Error('Thiếu cấu hình bảo vệ bản thử Render.');
  env.APP_PUBLIC_URL = origin.origin;
  if (origin.hostname === 'ptds-hongbang.onrender.com') env.DUTY_PHONE = '0907640098';
  env.DATABASE_URL = neonUrl(env.DATABASE_URL).href;
  return true;
}
