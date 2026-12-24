const CACHE = 'build-required';
const SHELL = [];
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('hong-bang-shell-') && k !== CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !SHELL.includes(url.pathname)
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (url.pathname !== '/' && (url.pathname.startsWith('/assets/') || !navigator.onLine)) {
        const hit = await cache.match(url.pathname);
        if (hit) return hit;
      }
      try {
        const response = await fetch(event.request, { signal: AbortSignal.timeout?.(8000) });
        if (response.status < 500) return response;
        return (await cache.match(url.pathname)) || response;
      } catch {
        return (await cache.match(url.pathname)) || Response.error();
      }
    })()
  );
});
importScripts('/data/outbox.js');
self.addEventListener('sync', (event) => {
  if (event.tag === 'citizen-send')
    event.waitUntil(
      citizenBox.flush().then(async (ok) => {
        for (const client of await self.clients.matchAll()) client.postMessage('outbox');
        if (!ok) throw Error('Chờ gửi lại');
      })
    );
});
self.addEventListener('push', (event) => {
  const { id, urgent, exercise, duty, token } = event.data?.json() || {};
  if (!/^[a-f0-9-]{36}$/i.test(id)) return;
  event.waitUntil(
    self.registration
      .showNotification(
        (exercise ? 'DIỄN TẬP · ' : '') + (urgent ? 'Tin khẩn cấp' : 'Có tin cần hỗ trợ'),
        {
          body: duty ? 'Mở Trực ban để tiếp nhận tin.' : 'Mở bản đồ để kiểm tra tình hình.',
          icon: '/icon-192.png',
          vibrate: [200, 100, 200],
          tag: id,
          data: duty ? { duty, id } : id,
          renotify: true,
        }
      )
      .then(() => {
        if (duty && token)
          return fetch('/api/push-confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, token }),
          }).catch(() => {});
      })
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.openWindow(
      event.notification.data?.duty
        ? '/#page/overview'
        : '/?tin=' + encodeURIComponent(event.notification.data) + '#page/map'
    )
  );
});
