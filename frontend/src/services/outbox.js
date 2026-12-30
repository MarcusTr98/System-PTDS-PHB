// Shared by the page and the classic service worker.
globalThis.citizenBox = (() => {
  function transaction(mode, work) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('hb-citizen-v1', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('messages', { keyPath: 'code' });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result,
          tx = db.transaction('messages', mode);
        const req = work(tx.objectStore('messages'));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error);
        };
      };
    });
  }
  const put = (item) => transaction('readwrite', (s) => s.put(item));
  const remove = (code) => transaction('readwrite', (s) => s.delete(code));
  const list = () => transaction('readonly', (s) => s.getAll());
  // A late retry must not restore a deleted message or overwrite a receipt.
  const settle = (item, next) =>
    transaction('readwrite', (store) => {
      const req = store.get(item.code);
      req.onsuccess = () => {
        const current = req.result;
        if (current?.body && current.body.requestId === item.body.requestId) store.put(next);
      };
      return req;
    });
  async function deliver(item) {
    let response, data;
    try {
      response = await fetch('/api/cong-dan/trang-thai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Old queued requests predate the explicit unknown-location checkbox.
        body: JSON.stringify(
          item.body.status === 'can_ho_tro' &&
            !('unknownLocation' in item.body) &&
            item.body.latitude == null &&
            !item.body.landmark?.trim() &&
            !item.body.callback
            ? { ...item.body, unknownLocation: true }
            : item.body
        ),
        signal: AbortSignal.timeout?.(15000),
      });
      data = await response.json();
    } catch {
      return false;
    }
    if (response.ok && data.data?.id) {
      await settle(item, { code: item.code, time: Date.now(), sent: true });
      return true;
    }
    if (response.status >= 400 && response.status < 500 && response.status !== 429) {
      await settle(item, { ...item, error: data.message || 'Kiểm tra lại tin.' });
      return false;
    }
    return false;
  }
  async function flush() {
    let retry = false;
    for (const item of await list()) {
      if (item.sent && Date.now() - item.time > 86400000) await remove(item.code);
      if (item.body && !item.error && !(await deliver(item))) retry = true;
    }
    return !retry;
  }
  return { put, remove, list, deliver, flush };
})();
