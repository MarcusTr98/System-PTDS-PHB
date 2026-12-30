import { ask } from './ui.js';
import { postRescue } from './api.js';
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
    const req =
      method === 'put' ? store.put(value) : method === 'delete' ? store.delete(value) : store.getAll();
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
  });
}
const operator = document.body.dataset.operator;
async function ownPending() {
  if (!operator) return [];
  const rows = await queueChange('all');
  return rows.filter((r) => r.operator === operator || (!r.operator && operator === 'admin'));
}
export async function savePendingRescue(body) {
  await queueChange('put', { ...body, operator, queuedAt: Date.now() });
  await updateConnection();
}
async function updateConnection() {
  const pending = await ownPending();
  document.getElementById('sync-pending').hidden = !operator || !pending.length;
  const banner = document.getElementById('connection-status');
  banner.hidden = navigator.onLine && !pending.length && document.body.dataset.group !== 'public';
  banner.textContent =
    (navigator.onLine ? 'Có kết nối mạng' : 'Đang ngoại tuyến') +
    ' · ' +
    pending.length +
    ' tin chờ gửi';
  const panel = document.getElementById('pending-panel');
  const list = document.getElementById('pending-list');
  panel.hidden = !pending.length;
  document.getElementById('pending-summary').textContent = 'Tin chờ gửi (' + pending.length + ')';
  list.replaceChildren();
  for (const item of pending) {
    const row = document.createElement('div');
    row.className = 'pending-item';
    const text = document.createElement('p');
    const when = item.queuedAt ? new Date(item.queuedAt).toLocaleString('vi-VN') : 'Chưa rõ giờ gửi';
    text.textContent =
      when +
      ' · ' +
      item.peopleCount +
      ' người · ' +
      (item.notes || 'Tin cầu cứu') +
      ' · ' +
      (item.queueError ||
        (item.operator
          ? 'Chưa được tiếp nhận'
          : 'Tin cũ chưa rõ tài khoản. Kiểm tra trước khi gửi lại.'));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'secondary';
    remove.dataset.tone = 'danger';
    remove.textContent = 'Xóa tin chờ';
    remove.onclick = async () => {
      if (!(await ask('Xóa bản tin chưa gửi trên thiết bị này?'))) return;
      await queueChange('delete', item.requestId);
      await updateConnection();
    };
    row.append(text, remove);
    list.append(row);
  }
}
let syncing = false;
async function syncPending(retryBlocked = false) {
  if (document.body.dataset.group !== 'command' || syncing || !navigator.onLine) return;
  syncing = true;
  try {
    const queue = await ownPending();
    if (
      retryBlocked &&
      queue.some((r) => !r.operator) &&
      !(await ask('Có tin cũ chưa rõ người ghi. Xác nhận gửi lại bằng tài khoản này?'))
    )
      return;
    for (const body of queue) {
      if (!body.operator && !retryBlocked) continue;
      if (body.blocked && !retryBlocked) continue;
      try {
        await postRescue('/api/dieu-hanh/cau-cuu', { ...body, operator });
        await queueChange('delete', body.requestId);
      } catch (error) {
        await queueChange('put', {
          ...body,
          blocked: error.status === 409 || error.status === 400,
          queueError: error.message || 'Chưa gửi được.',
        });
        if (error instanceof TypeError) break;
      }
    }
  } finally {
    syncing = false;
    await updateConnection();
  }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
window.addEventListener('online', () => {
  updateConnection();
  syncPending();
});
window.addEventListener('offline', updateConnection);
if (operator)
  setInterval(() => {
    if (!document.hidden) void syncPending().catch(() => {});
  }, 30000);
document.getElementById('sync-pending').onclick = async () => {
  await syncPending(true);
  if (navigator.onLine)
    await import('../composables/useDispatch.js').then((m) => m.loadRescues()).catch(() => {});
};
updateConnection()
  .then(syncPending)
  .catch(() => {});
