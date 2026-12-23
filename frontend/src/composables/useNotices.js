import { shallowRef } from 'vue';
import { fetchNotices } from '../services/notices.js';
const notices = shallowRef([]);
const status = shallowRef('Đang tải…');
let generation = 0;
export function useNotices() {
  async function reload() {
    const current = ++generation;
    try {
      const rows = await fetchNotices();
      if (current !== generation) return;
      notices.value = rows;
      status.value = rows.length ? '' : 'Không có thông báo mới.';
    } catch {
      if (current === generation)
        status.value = 'Chưa tải được thông báo. Kiểm tra kết nối rồi thử lại.';
    }
  }
  return { notices, status, reload };
}
