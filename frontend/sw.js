const CACHE = 'hong-bang-shell-v34';
const SHELL = ['/', '/field.js', '/core.js', '/situation.js', '/bootstrap.js', '/style.css', '/app.js', '/workflows.js', '/view-data.js', '/operations.js', '/navigation.js', '/public-directory.js', '/workspaces.js', '/login-ui.js', '/map-editor.js', '/map-location.js', '/csv-import.js', '/reports.js', '/offline.js', '/leaflet.js', '/leaflet.css', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...SHELL, '/data-exchange.js'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('hong-bang-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !(SHELL.includes(url.pathname) || url.pathname === '/data-exchange.js')) return;
  event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match(url.pathname))));
});
