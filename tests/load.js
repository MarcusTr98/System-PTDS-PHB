// Private socket and disposable cluster. Never restart the developer's database.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';
const root = mkdtempSync('/tmp/hb-'),
  dir = root + '/db';
const ctl = (...args) => execFileSync('pg_ctl', ['-D', dir, '-w', ...args], { stdio: 'inherit' });
const url = 'postgresql://postgres@localhost/postgres?host=' + encodeURIComponent(root);
const base = 'http://127.0.0.1:3379';
let server,
  db,
  running = false;
const sockets = new Set();
import { request } from 'node:http';
function fetch(url, { method, headers, body, signal } = {}) {
  return new Promise((resolve, reject) => {
    const req = request(url, { method, headers, signal, agent: false }, (res) => {
      resolve({
        stream: res,
        status: res.statusCode,
        text: async () => {
          for await (const _ of res) void _;
        },
      });
    });
    sockets.add(req);
    req.on('close', () => sockets.delete(req));
    req.on('error', reject);
    req.end(body);
  });
}
try {
  execFileSync('initdb', ['-U', 'postgres', '-D', dir, '-A', 'trust', '-E', 'UTF8', '--locale=C']);
  const start = () => {
    ctl('start', '-l', root + '/log', '-o', '-k ' + root + " -c listen_addresses=''");
    running = true;
  };
  start();
  db = new pg.Client({ connectionString: url });
  await db.connect();
  await db.query(readFileSync('database/release/install.sql', 'utf8'));
  const password = randomUUID();
  server = spawn(process.execPath, ['backend/src/server.js'], {
    env: {
      ...process.env,
      APP_ENV: 'test',
      NODE_ENV: 'test',
      DATABASE_URL: url,
      PORT: '3379',
      TRUST_PROXY_HOPS: '1',
      SUPER_ADMIN_PASSWORD: password,
      DEPUTY_PASSWORD: randomUUID(),
      ALERT_WEBHOOK: '',
      PG_STATEMENT_MS: '1500',
      PG_REALTIME: '1',
      PG_LISTEN_URL: url,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Startup failed');
    }),
  ]);
  const status = '/api/cong-dan/trang-thai';
  const get = async (path) => (await fetch(base + path, { signal: AbortSignal.timeout(6000) })).status;
  let cookie = '';
  async function call(path, body) {
    const response = await globalThis.fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
    return { status: response.status, ...(await response.json()) };
  }
  const queue = '/api/truc-ban';
  assert.equal((await call(queue)).status, 403);
  const report = {
    duty: true,
    requestId: randomUUID(),
    status: 'can_ho_tro',
    peopleCount: 2,
    code: randomUUID(),
  };
  const { data: pending } = await call(status, report);
  assert.ok(pending.id);
  assert.equal((await call('/api/admin/login', { username: 'admin', password })).status, 200);
  assert.equal((await call(queue)).rows[0].id, pending.id);
  const claims = await Promise.all([call(queue, { id: pending.id }), call(queue, { id: pending.id })]);
  assert.deepEqual(claims.map((x) => x.status).sort(), [200, 409]);
  const { id: incidentId } = (
    await db.query(
      "INSERT INTO incidents(name,mode,status,starts_at) VALUES('QA','thuc','dang_dien_ra',now()) RETURNING id"
    )
  ).rows[0];
  assert.equal((await call(queue, { id: pending.id, incidentId })).status, 200);
  assert.equal((await call(queue, { id: pending.id, incidentId })).status, 409);
  assert.equal((await call(status, report)).data.createdAt, pending.createdAt);
  assert.equal((await call(queue)).rows.length, 0);
  console.log('Duty intake, claim and transfer OK');
  await db.query('BEGIN; LOCK incidents IN ACCESS EXCLUSIVE MODE');
  assert.equal(await get(status), 503);
  await db.query('ROLLBACK');
  const sessions = await Promise.all(
    Array.from({ length: 300 }, () => fetch(base + '/api/public-updates'))
  );
  const received = new Set(),
    retries = new Set();
  for (const s of sessions) {
    assert.equal(s.status, 200);
    let data = '';
    s.stream.setEncoding('utf8');
    s.stream.on('data', (chunk) => {
      data = (data + chunk).slice(-1024);
      const retry = data.match(/retry: (\d+)/);
      if (retry) retries.add(retry[1]);
      if (/data: refresh .*map/.test(data)) received.add(s);
    });
  }
  await db.query("SELECT pg_notify('hb_changes','drill:map')");

  const items = Array.from({ length: 300 }, (_, i) => ({
    requestId: randomUUID(),
    incidentId,
    status: i % 2 ? 'an_toan' : 'can_ho_tro',
    peopleCount: 1,
  }));
  async function send(body, i) {
    const t = performance.now();
    const r = await fetch(base + status, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '192.0.2.' + (1 + (i % 3)) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    await r.text();
    return { status: r.status, ms: performance.now() - t };
  }
  const results = await Promise.all(items.map(send));
  const p95 = results.map((x) => x.ms).sort((a, b) => a - b)[284];
  console.log({
    p95,
    errors: results.filter((x) => x.status >= 500).length,
    created: results.filter((x) => x.status === 201).length,
  });
  assert.ok(results.every((x) => x.status === 201));
  assert.ok(p95 < 2000);
  assert.equal((await send(items[0], 0)).status, 200);
  assert.deepEqual(
    new Set(
      (await db.query('SELECT request_id FROM citizen_status_reports')).rows.map((x) => x.request_id)
    ),
    new Set([report.requestId, ...items.map((x) => x.requestId)])
  );
  for (let i = 0; i < 50 && received.size < 300; i++)
    await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(received.size, 300);
  assert.ok(retries.size > 100);
  console.log('SSE', received.size, 'clients, retry intervals', retries.size);
  const duration = Number(process.env.SOAK_SECONDS || 0);
  for (let second = 0; second < duration; second++) {
    const startTime = Date.now();
    const codes = await Promise.all(Array.from({ length: 30 }, () => get(status)));
    assert.ok(codes.every((code) => code === 200));
    if (second % 15 === 0)
      console.log(
        'second',
        second,
        'rss KiB',
        execFileSync('ps', ['-o', 'rss=', '-p', String(server.pid)], { encoding: 'utf8' }).trim()
      );
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 1000 - Date.now() + startTime)));
  }
  await db.end();
  db = null;
  ctl('stop', '-m', 'fast');
  running = false;
  assert.equal(await get('/livez'), 200);
  assert.equal(await get('/healthz'), 503);
  start();
  assert.equal(await get(status), 200);
  console.log('Restart OK');
} finally {
  for (const socket of sockets) socket.destroy();
  server?.kill();
  await db?.end();
  if (running) ctl('stop', '-m', 'fast');
  rmSync(root, { recursive: true, force: true });
}
