let lastAlert = 0;
function monitor(res, path) {
  res.once('finish', () => {
    if (res.statusCode < 500) return;
    const event = {
      status: res.statusCode,
      route: path.split('/')[1] === 'api' ? 'api' : 'web',
      time: new Date().toISOString(),
    };
    console.error(JSON.stringify(event));
    const url = process.env.ALERT_WEBHOOK;
    if (!url?.startsWith('https://') || Date.now() - lastAlert < 60000) return;
    lastAlert = Date.now();
    fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'PTDS ' + JSON.stringify(event) }),
      signal: AbortSignal.timeout(4000),
    })
      .then((r) => {
        if (!r.ok) console.error('Webhook HTTP', r.status);
      })
      .catch(() => console.error('Không gửi được cảnh báo'));
  });
}
export function setHeaders(res, path) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  if (path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
  monitor(res, path);
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; frame-src https://www.google.com/maps https://www.google.com/maps/ https://maps.google.com/maps; form-action 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; connect-src 'self' https://api.open-meteo.com; worker-src 'self' blob:"
  );
  if (process.env.APP_PUBLIC_URL?.startsWith('https://'))
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
}
export function acceptRequest(req, path, res, json, trustedOrigin) {
  function reject(...args) {
    json(...args);
    return false;
  }
  const origin = req.headers.origin;
  if (origin) {
    let expected;
    try {
      expected = new URL(trustedOrigin || process.env.APP_PUBLIC_URL || 'http://' + req.headers.host)
        .origin;
    } catch {}
    if (!expected || origin !== expected)
      return reject(res, 403, { message: 'Nguồn gửi yêu cầu không được phép.' });
  }
  const emptyLogout =
    path === '/api/admin/logout' &&
    req.method === 'POST' &&
    !req.headers['transfer-encoding'] &&
    (req.headers['content-length'] ?? '0') === '0';
  if (
    !emptyLogout &&
    path.startsWith('/api/') &&
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json'
  )
    return reject(res, 415, { message: 'API yêu cầu Content-Type application/json.' });
  return true;
}
