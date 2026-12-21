const offlineDb = new Promise((resolve, reject) => {
  const request = indexedDB.open('hong-bang-dien-tap', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('queue', { keyPath: 'requestId' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function queueChange(method, value) {
  const db = await offlineDb;
  return new Promise((resolve, reject) => {
    const tx = db.transaction('queue', 'readwrite');
    const store = tx.objectStore('queue');
    const req = method === 'put' ? store.put(value) : method === 'delete' ? store.delete(value) : store.getAll();
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
  });
}
async function savePendingRescue(body) {
  await queueChange('put', body);
  await updateConnection();
}
async function updateConnection() {
  const pending = await queueChange('all');
  const banner = document.getElementById('connection-status');
  banner.textContent = (navigator.onLine ? 'Có kết nối mạng' : 'Đang ngoại tuyến') +
    ' · ' + pending.length + ' tin diễn tập chờ gửi';
}
let syncing = false;
async function syncPending() {
  if (syncing || !navigator.onLine) return;
  syncing = true;
  try {
    for (const body of await queueChange('all')) {
      try {
        await postRescue('/api/dien-tap/cau-cuu', body);
        await queueChange('delete', body.requestId);
      } catch { break; }
    }
  } finally { syncing = false; await updateConnection(); }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
window.addEventListener('online', () => { updateConnection(); syncPending(); });
window.addEventListener('offline', updateConnection);
document.getElementById('sync-pending').onclick = async () => { await syncPending(); if(navigator.onLine) await loadRescues().catch(()=>{}); };
updateConnection().then(syncPending).catch(() => {});
