import { shallowRef } from 'vue';
import { fetchNotices } from '../services/notices.js';
const notices = shallowRef([]);
const status = shallowRef('Đang tải…');
let timer;
function expire() {
  clearTimeout(timer);
  const now = Date.now();
  notices.value = notices.value.filter((n) => !n.expires_at || Date.parse(n.expires_at) > now);
  const next = Math.min(
    ...notices.value.filter((n) => n.expires_at).map((n) => Date.parse(n.expires_at))
  );
  if (Number.isFinite(next)) timer = setTimeout(expire, Math.min(2147483647, next - now));
  if (!notices.value.length) status.value = 'Không có thông báo mới.';
}
let generation = 0;
export function useNotices() {
  async function reload() {
    const current = ++generation;
    try {
      const rows = await fetchNotices();
      if (current !== generation) return;
      notices.value = rows;
      status.value = '';
      expire();
    } catch {
      if (current === generation)
        status.value = 'Chưa tải được thông báo. Kiểm tra kết nối rồi thử lại.';
    }
  }
  return { notices, status, reload };
}
