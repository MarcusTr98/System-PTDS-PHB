// Read-only verification on the Mac. Only this client trusts the local certificate.
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { get } from 'node:https';
const { qrOrigin, contest } = await (await fetch('http://127.0.0.1:3001/api/branding')).json();
assert.ok(contest && qrOrigin);
const cert = new X509Certificate(readFileSync('backups/wifi/HongBang.cer'));
async function check(path, status, origin = qrOrigin) {
  const res = await new Promise((resolve, reject) =>
    get(qrOrigin + path, { ca: cert.toString(), headers: { Origin: origin }, timeout: 5000 }, resolve)
      .on('error', reject)
      .on('timeout', function () {
        this.destroy(Error('Hết thời gian'));
      })
  );
  assert.ok(res.socket.authorized);
  assert.equal(res.statusCode, status, path);
  let body = '';
  for await (const chunk of res) body += chunk;
  return body;
}
await check('/', 200);
await check('/api/admin/users', 403);
await check('/api/chi-huy', 403);
await check('/api/branding', 403, 'https://example.invalid');
assert.equal(JSON.parse(await check('/api/admin/session', 200)).group, 'public');
const { data } = JSON.parse(await check('/api/cong-dan/trang-thai', 200));
assert.ok(data.incident?.id);
assert.equal(data.duty, '0907640098');
const html = await check('/?baoTin=' + data.incident.id, 200);
const entry = html.match(/<script type="module" src="(\/assets\/main-[^"]+\.js)"/)?.[1];
assert.ok(entry && readFileSync('frontend/dist/index.html', 'utf8').includes(entry));
await check(entry, 200);
if (process.env.CHECK_FLOOD_QR === '1') {
  const { scanQr } = await import('./scan-qr.js');
  assert.match(data.incident.name, /Ngập lụt/);
  await scanQr({ path: () => 'backups/wifi/QR-ngap.png' }, qrOrigin, data.incident.id);
}
console.log('HTTPS khách đạt', qrOrigin, cert.fingerprint256);
