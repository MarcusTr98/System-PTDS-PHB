import {ask} from './ui.js';
import { postRescue } from './core.js';
const offlineDb = new Promise((resolve, reject) => {
  const request = indexedDB.open('hong-bang-dieu-hanh', 1);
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
export async function savePendingRescue(body) {
  await queueChange('put', body);
  await updateConnection();
}
async function updateConnection() {
  const pending = await queueChange('all');
  const banner = document.getElementById('connection-status');
  banner.textContent = (navigator.onLine ? 'Có kết nối mạng' : 'Đang ngoại tuyến') +
    ' · ' + pending.length + ' tin chờ gửi';
  const panel = document.getElementById('pending-panel');
  const list = document.getElementById('pending-list');
  panel.hidden = !pending.length;
  document.getElementById('pending-summary').textContent = 'Tin chờ gửi (' + pending.length + ')';
  list.replaceChildren();
  for (const item of pending) {
    const row = document.createElement('div'); row.className = 'pending-item';
    const text = document.createElement('p');
    text.textContent = (item.notes || 'Tin cầu cứu') + ' · ' + (item.queueError || 'Chưa được tiếp nhận');
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'secondary';
    remove.textContent = 'Xóa tin chờ';
    remove.onclick = async () => {
      if (!await ask('Xóa bản tin chưa gửi trên thiết bị này?')) return;
      await queueChange('delete', item.requestId); await updateConnection();
    };
    row.append(text, remove); list.append(row);
  }
}
let syncing = false;
async function syncPending(retryBlocked = false) {
  if (document.body.dataset.group!=='command'||syncing || !navigator.onLine) return;
  syncing = true;
  try {
    for (const body of await queueChange('all')) {
      if (body.blocked && !retryBlocked) continue;
      try {
        await postRescue('/api/dieu-hanh/cau-cuu', body);
        await queueChange('delete', body.requestId);
      } catch (error) {
        await queueChange('put', { ...body, blocked: error.status === 409 || error.status === 400,
          queueError: error.message || 'Chưa gửi được.' });
        if (error instanceof TypeError) break;
      }
    }
  } finally { syncing = false; await updateConnection(); }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
window.addEventListener('online', () => { updateConnection(); syncPending(); });
window.addEventListener('offline', updateConnection);
document.getElementById('sync-pending').onclick = async () => { await syncPending(true); if(navigator.onLine) await import('./workflows.js').then(m => m.loadRescues()).catch(()=>{}); };
updateConnection().then(syncPending).catch(() => {});
