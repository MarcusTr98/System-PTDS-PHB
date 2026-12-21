import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
const base = 'http://127.0.0.1:3198';
let server;
test('Trang và API đọc dữ liệu phát triển', async () => {
  server = spawn(process.execPath, ['backend/src/server.js'], {
    env: { ...process.env, PORT: '3198' }, stdio: 'ignore'
  });
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      try { await fetch(base); ready = true; break; } catch { await delay(100); }
    }
    assert.ok(ready, 'Ứng dụng khởi động được');
    for (const path of ['/', '/app.js', '/operations.js', '/offline.js', '/sw.js',
      '/manifest.webmanifest', '/icon-192.png', '/leaflet.js', '/api/tong-quan',
      '/api/dien-tap/chi-so', '/api/dien-tap/can-bo', '/api/dien-tap/diem',
      '/api/dien-tap/diem/MINH-HOA-T1/qr', '/api/dien-tap/thong-bao',
      '/api/dien-tap/cau-cuu', '/api/dien-tap/lenh']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
    }
  } finally { server.kill(); }
});
