import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { pool } from '../backend/src/db/database.js';
import { spawn,execFileSync } from 'node:child_process';
const base = 'http://127.0.0.1:3198';
let server;
test('Trang và API trên cơ sở dữ liệu tạm', async (t) => {
  const url=new URL(process.env.DATABASE_URL);
  assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
  const name='hb_smoke_'+randomUUID().replaceAll('-','')+'_test';
  url.pathname='/'+name;
  const env={...process.env,NODE_ENV:'test',DATABASE_URL:url.href,PORT:'3198',APP_PUBLIC_URL:'https://test.example'};
  await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
  t.after(async()=>{await pool.query('DROP DATABASE '+name);await pool.end();});
  execFileSync(process.execPath,['backend/src/maintenance/setup-dev.js'],{env});
  server = spawn(process.execPath, ['backend/src/server.js'], {
    env, stdio: ['ignore','pipe','pipe']
  });
  try {
    let output = '';
    server.stderr.on('data', chunk => { output += chunk; });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Server chưa sẵn sàng: ' + output)), 5000);
      server.stdout.on('data', chunk => {
        if (chunk.toString().includes('Ứng dụng đang chạy')) { clearTimeout(timer); resolve(); }
      });
      server.once('exit', code => {
        clearTimeout(timer);
        reject(new Error('Server dừng: ' + code + ' ' + output));
      });
    });
    assert.equal((await fetch(base+'/healthz')).status,200);
    {
      const html=await (await fetch(base+'/')).text();
      assert.match(html,/src="\/assets\/main-[\w-]+\.js"/);
      const sw=await (await fetch(base+'/sw.js')).text();
      const shell=JSON.parse(sw.match(/^const SHELL = (.*);$/m)[1]);
      assert.ok(shell.includes('/')&&shell.includes('/data/outbox.js'));
      assert.ok(shell.some(path=>path.startsWith('/assets/_roads-')));
      assert.ok(!shell.some(path=>/^\/assets\/(WordCopy|docx|plain-metafile|jpeg-cmyk)-/.test(path)),
        'Không tải trước trình sửa Word và bộ giải mã ảnh DOCX');
      for(const path of shell){
        assert.ok(!path.startsWith('/api/'));
        const response=await fetch(base+path);
        assert.equal(response.status,200,path);
        if(path.startsWith('/assets/'))assert.match(response.headers.get('cache-control'),/immutable/);
        await response.arrayBuffer();
      }
    }
    const css=await fetch(base+'/style.css',{headers:{'Accept-Encoding':'gzip'}});
    assert.equal(css.headers.get('content-encoding'),'gzip');
    const original = await css.text();
    for (const [accepted, expected] of [
      ['gzip, br', 'br'], ['gzip, br;q=0', 'gzip'], ['br;q=0.2, gzip;q=0.8','gzip'],
      ['identity', null], ['br;q=0, gzip;q=0', null],
    ]) {
      const response = await fetch(base+'/style.css',{headers:{'Accept-Encoding':accepted}});
      assert.equal(response.headers.get('content-encoding'),expected);
      assert.equal(await response.text(),original);
    }
    assert.match(css.headers.get('content-security-policy'),/frame-ancestors 'none'/);
    assert.equal(css.headers.get('strict-transport-security'),'max-age=31536000');
    assert.equal((await fetch(base+'/style.css',{headers:{'If-None-Match':css.headers.get('etag')}})).status,304);
    for (const path of ['/', '/style.css', '/api/to-dan-pho', '/api/diem-so-tan', '/sw.js',
      '/manifest.webmanifest', '/icon-192.png', '/leaflet.js', '/api/tong-quan',
      '/api/su-kien/hien-tai', '/api/dieu-hanh/chi-so', '/api/dieu-hanh/can-bo', '/api/dieu-hanh/diem',
      '/api/dieu-hanh/diem/TEST/qr', '/api/dieu-hanh/thong-bao',
      '/api/dieu-hanh/cau-cuu', '/api/dieu-hanh/lenh']) {
      const response = await fetch(base + path);
      assert.equal(response.status, path.startsWith('/api/dieu-hanh/')||path.startsWith('/api/su-kien/')?403:200, path);
    }
  } finally { if(server.exitCode===null){const exited=once(server,"exit");server.kill();await exited;} }
});
