import { existsSync, readdirSync } from 'node:fs';
import { runtime } from '../config/runtime.js';
import { gzip, brotliCompress, constants } from 'node:zlib';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
const gzipAsync = promisify(gzip);
const brotli = promisify(brotliCompress);
const encoders = {
  br: (raw) => brotli(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }),
  gzip: gzipAsync,
};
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
  webp: 'image/webp',
  jpg: 'image/jpeg',
  woff2: 'font/woff2',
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
    /^\/assets\/[\w.-]+\.(js|css|jpg|webp|woff2)$/.test(path) &&
    existsSync(new URL(path.slice(1), dist))
  )
    register(path.slice(1));
  return files.has(path);
}
// Share pending reads and compression across concurrent clients. Retry after failures.
function cached(map, key, load) {
  if (!map.has(key)) {
    const pending = load().catch((error) => {
      map.delete(key);
      throw error;
    });
    map.set(key, pending);
  }
  return map.get(key);
}

function preferredEncoding(header = '') {
  const weights = new Map();
  for (const part of header.toLowerCase().split(',')) {
    const [name, quality] = part.trim().split(/\s*;\s*q\s*=\s*/);
    weights.set(name, quality === undefined ? 1 : Number(quality));
  }
  const weight = (name) => weights.get(name) ?? weights.get('*') ?? 0;
  const minimum = weights.get('identity') ?? 0;
  return ['br', 'gzip']
    .filter((name) => weight(name) > 0 && weight(name) >= minimum)
    .sort((a, b) => weight(b) - weight(a))[0];
}

async function encodedAsset(asset, encoding) {
  if (runtime.cache) {
    try {
      return await readFile(new URL('.compressed/' + asset.hash + '.' + encoding, dist));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return encoders[encoding](asset.raw);
}

export async function serveAsset(req, res, path, preview) {
  if (files.has(path)) {
    const [name, type] = files.get(path);
    const load = async () => {
      const raw = await readFile(new URL(name, dist));
      const hash = createHash('sha256').update(raw).digest('hex');
      return {
        hash,
        raw,
        variants: new Map(),
        etag: 'W/"' + hash + '"',
      };
    };
    const asset = await (runtime.cache ? cached(assets, name, load) : load());
    res.setHeader('Vary', 'Accept-Encoding');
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
    const encoding =
      asset.raw.length > 1024 && /text|javascript|json|svg|wasm/.test(type)
        ? preferredEncoding(req.headers['accept-encoding'])
        : undefined;
    const body = encoding
      ? await cached(asset.variants, encoding, () => encodedAsset(asset, encoding))
      : asset.raw;
    if (encoding) res.setHeader('Content-Encoding', encoding);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
    return res.end(body);
  }
}
