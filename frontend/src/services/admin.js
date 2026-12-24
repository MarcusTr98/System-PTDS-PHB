import { ask } from './ui.js';
export async function logout() {
  try {
    const sub = await navigator.serviceWorker
      ?.getRegistration()
      .then((r) => r?.pushManager?.getSubscription())
      .catch(() => null);
    await api('logout', { endpoint: sub?.endpoint });
    if (sub) await sub.unsubscribe().catch(() => {});
    history.replaceState(null, '', '/#page/public');
    location.reload();
  } catch (error) {
    await ask('Chưa đăng xuất được. ' + error.message, true);
  }
}

export async function api(path, body, method = 'POST') {
  const response = await fetch(
    '/api/admin/' + path,
    body
      ? {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.message);
  return data;
}
