import { existsSync, readdirSync } from 'node:fs';
import { runtime } from '../config/runtime.js';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
const compress = promisify(gzip);
const assets = new Map();
import { readFile } from 'node:fs/promises';
const files = new Map([
  ['/staff-directory.js', ['features/staff-directory.js', 'text/javascript']],
  ['/report-data.js', ['core/report-data.js', 'text/javascript']],
  ['/validation.js', ['core/validation.js', 'text/javascript; charset=utf-8']],
  ['/core.js', ['core/core.js', 'text/javascript; charset=utf-8']],
  ['/bootstrap.js', ['bootstrap.js', 'text/javascript; charset=utf-8']],
  ['/data-exchange.js', ['data/data-exchange.js', 'text/javascript; charset=utf-8']],
  ['/view-data.js', ['core/view-data.js', 'text/javascript; charset=utf-8']],
  ['/reports.js', ['features/reports.js', 'text/javascript; charset=utf-8']],
  ['/map-location.js', ['maps/map-location.js', 'text/javascript; charset=utf-8']],
  ['/logistics.js', ['features/logistics.js', 'text/javascript; charset=utf-8']],
  ['/priority.js', ['features/priority.js', 'text/javascript; charset=utf-8']],
  ['/outbox.js', ['data/outbox.js', 'text/javascript; charset=utf-8']],
  ['/field.js', ['features/field.js', 'text/javascript; charset=utf-8']],
  ['/csv-import.js', ['data/csv-import.js', 'text/javascript; charset=utf-8']],
  ['/map-editor.js', ['maps/map-editor.js', 'text/javascript; charset=utf-8']],
  ['/situation.js', ['features/situation.js', 'text/javascript; charset=utf-8']],
  ['/login-ui.js', ['features/login-ui.js', 'text/javascript; charset=utf-8']],
  ['/workspaces.js', ['features/workspaces.js', 'text/javascript; charset=utf-8']],
  ['/public-directory.js', ['features/public-directory.js', 'text/javascript; charset=utf-8']],
  ['/navigation.js', ['core/navigation.js', 'text/javascript; charset=utf-8']],
  ['/sw.js', ['sw.js', 'text/javascript; charset=utf-8']],
  ['/offline.js', ['data/offline.js', 'text/javascript; charset=utf-8']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json']],
  ['/icon-192.png', ['assets/icon-192.png', 'image/png']],
  ['/icon-512.png', ['assets/icon-512.png', 'image/png']],
  ['/', ['index.html', 'text/html; charset=utf-8']],
  [
    '/clusters.js',
    ['../node_modules/leaflet.markercluster/dist/leaflet.markercluster-global.js', 'text/javascript'],
  ],
  [
    '/clusters.css',
    ['../node_modules/leaflet.markercluster/dist/MarkerCluster.Default.css', 'text/css'],
  ],
  ['/leaflet.js', ['../node_modules/leaflet/dist/leaflet.js', 'text/javascript; charset=utf-8']],
  ['/leaflet.css', ['../node_modules/leaflet/dist/leaflet.css', 'text/css; charset=utf-8']],
  ['/background.jpg', ['assets/background.jpg', 'image/jpeg']],
  ['/ui.js', ['core/ui.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['assets/style.css', 'text/css; charset=utf-8']],
  ['/operations.js', ['features/operations.js', 'text/javascript; charset=utf-8']],
  ['/workflows.js', ['features/workflows.js', 'text/javascript; charset=utf-8']],
  ['/app.js', ['core/app.js', 'text/javascript; charset=utf-8']],
]);
// Keep previous public URLs for cached clients. New modules use their physical paths.
for (const [file, type] of [...files.values()]) {
  if (file.includes('/') && !file.startsWith('../')) files.set('/' + file, [file, type]);
}

const dist = new URL('../../../frontend/dist/', import.meta.url);
const modern =
  runtime.ui === 'vue' || (runtime.ui === 'auto' && existsSync(new URL('index.html', dist)));
const bundleFile = /^[a-zA-Z0-9_.-]+\.(js|css)$/;
function register(file) {
  if (bundleFile.test(file))
    files.set('/assets/' + file, [
      'dist/assets/' + file,
      file.endsWith('.js') ? 'text/javascript' : 'text/css',
    ]);
}
if (modern) {
  files.set('/', ['dist/index.html', 'text/html; charset=utf-8']);
  files.set('/sw.js', ['dist/sw.js', 'text/javascript; charset=utf-8']);
  for (const file of readdirSync(new URL('assets/', dist))) register(file);
}
export function hasAsset(path) {
  // Watch builds change the filenames without restarting the local HTTP server.
  if (modern && !runtime.cache && path.startsWith('/assets/') && !files.has(path)) {
    const name = path.slice('/assets/'.length);
    if (bundleFile.test(name) && existsSync(new URL('assets/' + name, dist))) register(name);
  }
  return files.has(path);
}
export async function serveAsset(req, res, path, preview) {
  if (files.has(path)) {
    const [name, type] = files.get(path);
    let asset = assets.get(name);
    if (!asset) {
      const raw = await readFile(
        new URL(
          name.startsWith('../') ? '../../../' + name.slice(3) : '../../../frontend/' + name,
          import.meta.url
        )
      );
      const zipped =
        raw.length > 1024 && /text|javascript|json|svg/.test(type) ? await compress(raw) : null;
      asset = { raw, zipped, etag: 'W/"' + createHash('sha256').update(raw).digest('hex') + '"' };
      if (runtime.cache) assets.set(name, asset);
    }
    if (!preview) {
      res.setHeader(
        'Cache-Control',
        path.startsWith('/assets/') && name.startsWith('dist/')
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
