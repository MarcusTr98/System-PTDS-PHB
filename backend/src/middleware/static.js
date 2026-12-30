import { existsSync, readdirSync } from 'node:fs';
import { runtime } from '../config/runtime.js';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
const compress = promisify(gzip);
const assets = new Map();
import { readFile } from 'node:fs/promises';
const dist = new URL('../../../frontend/dist/', import.meta.url);
if (!existsSync(new URL('index.html', dist))) throw Error('Cần chạy npm run build trước khi khởi động.');
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  wasm: 'application/wasm',
  js: 'text/javascript',
  png: 'image/png',
  jpg: 'image/jpeg',
  webmanifest: 'application/manifest+json',
};
const files = new Map();
function register(name) {
  const type = types[name.split('.').at(-1)];
  if (type) files.set(name === 'index.html' ? '/' : '/' + name, [name, type]);
}
for (const name of readdirSync(dist, { recursive: true })) register(name);
export function hasAsset(path) {
  if (
    !runtime.cache &&
    /^\/assets\/[\w.-]+\.(js|css)$/.test(path) &&
    existsSync(new URL(path.slice(1), dist))
  )
    register(path.slice(1));
  return files.has(path);
}
export async function serveAsset(req, res, path, preview) {
  if (files.has(path)) {
    const [name, type] = files.get(path);
    let asset = assets.get(name);
    if (!asset) {
      const raw = await readFile(new URL(name, dist));
      const zipped =
        raw.length > 1024 && /text|javascript|json|svg/.test(type) ? await compress(raw) : null;
      asset = { raw, zipped, etag: 'W/"' + createHash('sha256').update(raw).digest('hex') + '"' };
      if (runtime.cache) assets.set(name, asset);
    }
    if (!preview) {
      res.setHeader(
        'Cache-Control',
        path.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : type.startsWith('image/')
            ? 'public, max-age=3600'
            : 'no-cache'
      );
      res.setHeader('ETag', asset.etag);
      if (req.headers['if-none-match'] === asset.etag) {
        res.writeHead(304);
        return res.end();
      }
    }
    res.setHeader('Vary', 'Accept-Encoding');
    const zipped =
      asset.zipped && req.headers['accept-encoding']?.split(',').some((v) => v.trim() === 'gzip');
    if (zipped) res.setHeader('Content-Encoding', 'gzip');
    res.writeHead(200, { 'Content-Type': type });
    return res.end(zipped ? asset.zipped : asset.raw);
  }
}
