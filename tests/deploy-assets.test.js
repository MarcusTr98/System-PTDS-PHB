import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

const dist = new URL('../frontend/dist/', import.meta.url);
const read = (name) => readFileSync(new URL(name, dist));

test('Gói triển khai giải nén đúng nội dung build', () => {
  const files = readdirSync(dist, { recursive: true });
  assert.ok(files.includes('index.html'));
  for (const name of files) {
    if (!/\.(js|css|html|wasm|webmanifest)$/.test(name)) continue;
    const raw = read(name);
    if (raw.length <= 1024) continue;
    const key = '.compressed/' + createHash('sha256').update(raw).digest('hex');
    assert.ok(brotliDecompressSync(read(key + '.br')).equals(raw), name);
    assert.ok(gunzipSync(read(key + '.gzip')).equals(raw), name);
  }
});

test('Trang đầu hoãn CSS báo cáo nhưng vẫn giữ màn báo cáo ngoại tuyến', () => {
  const html = read('index.html').toString();
  const shell = JSON.parse(
    read('sw.js')
      .toString()
      .match(/^const SHELL = (.*);$/m)[1]
  );
  assert.match(html, /assets\/main-.*\.css/);
  assert.doesNotMatch(html, /ReportPanel-|WordCopy-/);
  assert.ok(shell.some((path) => /ReportPanel-.*\.css$/.test(path)));
  assert.ok(!shell.some((path) => path.includes('WordCopy-')));
  for (const path of shell) assert.ok(read(path === '/' ? 'index.html' : path.slice(1)).length, path);
});
