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
    for (const path of ['/', '/public-directory.js', '/workspaces.js', '/navigation.js', '/style.css', '/api/to-dan-pho', '/api/diem-so-tan', '/app.js', '/workflows.js', '/view-data.js', '/operations.js', '/offline.js', '/sw.js',
      '/manifest.webmanifest', '/icon-192.png', '/leaflet.js', '/api/tong-quan',
      '/api/su-kien/hien-tai', '/api/dieu-hanh/chi-so', '/api/dieu-hanh/can-bo', '/api/dieu-hanh/diem',
      '/api/dieu-hanh/diem/TEST/qr', '/api/dieu-hanh/thong-bao',
      '/api/dieu-hanh/cau-cuu', '/api/dieu-hanh/lenh']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
    }
  } finally { server.kill(); }
});
