import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const tickets = new Map();
export async function demoGate(req, res, path, verify) {
  if (path === '/demo-login.js' && req.method === 'GET') {
    const script = await readFile(new URL('../../../frontend/demo-login.js', import.meta.url));
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    res.end(script);
    return true;
  }
  const ticket = req.headers.cookie?.match(/(?:^|;\s*)__Host-demo=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (verify(req.headers.authorization) || tickets.get(ticket) > Date.now()) {
    if (path !== '/demo') return false;
    res.writeHead(303, { Location: '/' });
    res.end();
    return true;
  }
  const submit = path === '/demo' && req.method === 'POST';
  if (submit && req.headers.origin === process.env.APP_PUBLIC_URL) {
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 2048) {
        res.writeHead(413);
        res.end();
        return true;
      }
    }
    const password = new URLSearchParams(body).get('password');
    if (password && verify('Basic ' + Buffer.from('demo:' + password).toString('base64'))) {
      for (const [id, end] of tickets) if (end <= Date.now()) tickets.delete(id);
      const id = randomBytes(32).toString('hex');
      tickets.set(id, Date.now() + 28800000);
      res.writeHead(303, {
        Location: '/',
        'Set-Cookie': '__Host-demo=' + id + '; Max-Age=28800; Secure; HttpOnly; SameSite=Strict; Path=/',
      });
      res.end();
      return true;
    }
  }
  if ((path === '/' && req.method === 'GET' && req.headers.accept?.includes('text/html')) || submit) {
    const html = await readFile(new URL('../../../frontend/demo.html', import.meta.url), 'utf8');
    res.writeHead(submit ? 401 : 200, {
      'Referrer-Policy': 'same-origin',
      'Content-Type': 'text/html; charset=utf-8',
    });
    res.end(html.replace('<!--error-->', submit ? 'Không thể truy cập. Kiểm tra lại mật khẩu.' : ''));
  } else {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Cần đăng nhập bản thử.' }));
  }
  return true;
}
