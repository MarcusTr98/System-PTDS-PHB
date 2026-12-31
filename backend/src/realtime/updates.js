import pg from 'pg';
import { source } from '../auth/source.js';
import { pool, preview } from '../db/database.js';
import { randomUUID } from 'node:crypto';
const instance = randomUUID();
const readOnly = process.env.HB_READ_ONLY === '1';
const distributed = process.env.PG_REALTIME === '1' || (preview && process.env.PG_REALTIME !== '0');
async function listen() {
  const db = new pg.Client({
    connectionString: readOnly
      ? process.env.DATABASE_URL
      : process.env.PG_LISTEN_URL || process.env.DATABASE_URL,
    ...(readOnly ? { options: '-c default_transaction_read_only=on' } : {}),
    connectionTimeoutMillis: 3000,
  });
  let stopped = false;
  function retry() {
    if (stopped) return;
    stopped = true;
    void db.end().catch(() => {});
    setTimeout(listen, 3000 + Math.random() * 5000).unref();
  }
  db.on('error', retry);
  db.on('end', retry);
  db.on('notification', ({ payload }) => {
    const [sender, change] = payload.split(':');
    if (sender !== instance && /^[a-z]+$/.test(change)) enqueue(change);
  });
  try {
    await db.connect();
    await db.query('LISTEN hb_changes');
    enqueue('incident');
    enqueue('intake');
    enqueue('directory');
  } catch {
    retry();
  }
}
if (distributed) void listen();
// Invalidate topics only. Data reads are independently authorized by adminGate.
const streams = new Map(),
  pending = new Set();
let timer;
export function disconnectDevice(device) {
  for (const [client, entry] of streams)
    if (entry.device === device) {
      client.end('event: revoked\ndata: logout\n\n');
      streams.delete(client);
    }
}
function topic(path) {
  if (/^\/api\/(su-kien|dieu-hanh\/su-kien)/.test(path)) return 'incident';
  if (path.startsWith('/api/vi-tri-chia-se')) return 'positions';
  if (/^\/api\/(ban-do|duyet)/.test(path)) return 'map';
  if (path === '/api/bai-viet' || path === '/api/thong-bao-cong-khai') return 'notices';
  if (/^\/api\/(admin\/(catalog|position)|danh-muc|tu-cuu-ho|dieu-hanh\/can-bo)/.test(path))
    return 'directory';
  if (/^\/api\/(truc-ban|cong-dan|tra-cuu|nhan-tin|dieu-hanh\/trang-thai)/.test(path)) return 'intake';
  if (/^\/api\/(diem-danh|dieu-hanh\/diem)/.test(path)) return 'sites';
  if (path.startsWith('/api/dieu-hanh/lenh/')) return 'orders';
  if (/^\/api\/(dieu-hanh|nguy-co|kho|bao-cao|admin\/(users|pin))/.test(path)) return 'operations';
}
const shared = new Set(['incident', 'directory', 'map', 'notices']);
export function watchChanges(req, res, path) {
  if (['/api/updates', '/api/public-updates'].includes(path) && req.method === 'GET') {
    const peer = path === '/api/public-updates' ? source(req) : null;
    if (peer) {
      let total = 0,
        local = 0;
      for (const entry of streams.values())
        if (entry.peer) {
          total++;
          if (entry.peer === peer) local++;
        }
      if (total >= 1500 || local >= 400) {
        res.writeHead(503, { 'Retry-After': '15', 'Cache-Control': 'no-store' });
        res.end();
        return true;
      }
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: ' + (2500 + Math.floor(Math.random() * 7500)) + '\n\n');
    streams.set(res, { peer, group: req.user?.access_group || 'public', device: req.device });
    const heartbeat = setInterval(() => res.write(': ping\n\n'), 15000);
    const expiry = setTimeout(() => res.end(), 240000 + Math.random() * 120000);
    res.once('close', () => {
      clearInterval(heartbeat);
      clearTimeout(expiry);
      streams.delete(res);
    });
    return true;
  }
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return false;
  const change = path === '/api/nguy-co' && req.method === 'PATCH' ? 'map' : topic(path);
  if (!path.startsWith('/api/') || ['/api/visit', '/api/push', '/api/da-doc'].includes(path))
    return false;
  res.once('finish', () => {
    const event = change && res.statusCode < 300 ? change : 'log';
    enqueue(event);
    if (distributed && !readOnly)
      pool
        .query("SELECT pg_notify('hb_changes',$1)", [instance + ':' + event])
        .catch(() => console.warn('Chưa đồng bộ SSE'));
  });
  return false;
}
function enqueue(event) {
  if (!streams.size) return;
  pending.add(event);
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    for (const [client, { group }] of streams) {
      const allowed = [...pending].filter(
        (t) =>
          group === 'command' || shared.has(t) || (group === 'staff' && ['sites', 'orders'].includes(t))
      );
      if (allowed.length && !client.writableNeedDrain)
        client.write('data: refresh ' + allowed.join(' ') + '\n\n');
    }
    pending.clear();
  }, 250);
}
