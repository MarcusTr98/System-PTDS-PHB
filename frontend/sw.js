const CACHE = 'hong-bang-shell-v43';
const SHELL = ['/', '/logistics.js','/clusters.js','/clusters.css','/ui.js','/background.jpg','/priority.js','/outbox.js','/field.js', '/core.js', '/situation.js', '/bootstrap.js', '/style.css', '/app.js', '/workflows.js', '/view-data.js', '/operations.js', '/navigation.js', '/public-directory.js', '/workspaces.js', '/login-ui.js', '/map-editor.js', '/map-location.js', '/csv-import.js', '/reports.js', '/offline.js', '/leaflet.js', '/leaflet.css', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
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
importScripts('/outbox.js');
self.addEventListener('sync',event=>{
  if(event.tag==='citizen-send')event.waitUntil(citizenBox.flush().then(async ok=>{
    for(const client of await self.clients.matchAll())client.postMessage('outbox');
    if(!ok)throw Error('Chờ gửi lại');
  }));
});
self.addEventListener('push',event=>{
  const id=event.data?.json()?.id;
  if(!/^[a-f0-9-]{36}$/i.test(id))return;
  event.waitUntil(self.registration.showNotification('Có tin cần hỗ trợ',{
    body:'Mở bản đồ để kiểm tra tình hình.',icon:'/icon-192.png',vibrate:[200,100,200],tag:id,data:id
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/?tin='+encodeURIComponent(event.notification.data)+'#page/map'));
});
