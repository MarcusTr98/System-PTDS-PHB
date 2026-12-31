// The contest uses the normal operational workflow in a disposable local database.
export function contestDatabase(env) {
  if (env.HB_CONTEST !== '1') return null;
  const url = new URL(env.DATABASE_URL);
  const suffix = env.NODE_ENV === 'test' ? '_test' : '_demo';
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !/^\/[a-zA-Z0-9_]+$/.test(url.pathname) ||
    !url.pathname.endsWith(suffix) ||
    url.search ||
    url.hash ||
    env.NODE_ENV === 'production' ||
    env.APP_ENV === 'production' ||
    env.RENDER === 'true' ||
    env.HB_LOCAL_NEON === '1'
  )
    throw Error('Hội thi chỉ dùng PostgreSQL cục bộ riêng có hậu tố ' + suffix);
  if (env.APP_PUBLIC_URL) {
    const origin = new URL(env.APP_PUBLIC_URL);
    if (origin.protocol !== 'https:' || origin.origin !== env.APP_PUBLIC_URL)
      throw Error('Địa chỉ hội thi phải là origin HTTPS.');
  }
  return url.pathname.slice(1);
}
