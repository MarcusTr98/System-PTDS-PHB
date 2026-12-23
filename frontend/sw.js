const CACHE = 'hong-bang-shell-v66';
const SHELL = ['/', '/data/data-exchange.js','/core/report-data.js', '/features/staff-directory.js', '/features/logistics.js','/clusters.js','/clusters.css','/core/ui.js','/core/validation.js','/background.jpg','/features/priority.js','/data/outbox.js','/features/field.js', '/core/core.js', '/features/situation.js', '/bootstrap.js', '/style.css', '/core/app.js', '/features/workflows.js', '/core/view-data.js', '/features/operations.js', '/core/navigation.js', '/features/public-directory.js', '/features/workspaces.js', '/features/login-ui.js', '/maps/map-editor.js', '/maps/map-location.js', '/data/csv-import.js', '/features/reports.js', '/data/offline.js', '/leaflet.js', '/leaflet.css', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('hong-bang-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !SHELL.includes(url.pathname)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(url.pathname!=='/' && (url.pathname.startsWith('/assets/') || !navigator.onLine)){
      const hit=await cache.match(url.pathname);
      if(hit)return hit;
    }
    try{
      const response=await fetch(event.request,{signal:AbortSignal.timeout?.(8000)});
      if(response.status<500)return response;
      return await cache.match(url.pathname)||response;
    }catch{return await cache.match(url.pathname)||Response.error();}
  })());
});
importScripts('/data/outbox.js');
self.addEventListener('sync',event=>{
  if(event.tag==='citizen-send')event.waitUntil(citizenBox.flush().then(async ok=>{
    for(const client of await self.clients.matchAll())client.postMessage('outbox');
    if(!ok)throw Error('Chờ gửi lại');
  }));
});
self.addEventListener('push',event=>{
  const {id,urgent,exercise}=event.data?.json()||{};
  if(!/^[a-f0-9-]{36}$/i.test(id))return;
  event.waitUntil(self.registration.showNotification((exercise?'DIỄN TẬP · ':'')+(urgent?'Tin khẩn cấp':'Có tin cần hỗ trợ'),{
    body:'Mở bản đồ để kiểm tra tình hình.',icon:'/icon-192.png',vibrate:[200,100,200],tag:id,data:id
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/?tin='+encodeURIComponent(event.notification.data)+'#page/map'));
});
