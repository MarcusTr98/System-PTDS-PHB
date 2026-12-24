import { ref, shallowRef, nextTick } from 'vue';
import { getData, state } from '../services/api.js';
export const sites = shallowRef(null),
  sameIncident = ref(true),
  timestamp = ref('');
let generation = 0;
export async function loadSites(background = false) {
  if (background && !sites.value) return;
  const current = ++generation;
  const result = await getData('/api/dieu-hanh/diem');
  if (current !== generation) return;
  sameIncident.value = result.incidentId === (state.activeIncident?.id ?? null);
  timestamp.value = sameIncident.value
    ? 'Số người và nhu cầu · ' + new Date().toLocaleTimeString('vi-VN') + ' · Tự cập nhật mỗi 10 giây'
    : 'Sự kiện đã thay đổi. Bấm Cập nhật trước khi ghi lượt.';
  if (!sameIncident.value) return;
  if (!background) await import('../components/SiteCard.vue');
  if (current !== generation) return;
  sites.value = result;
  if (background) return;
  const selected =
    sessionStorage.getItem('focus-site') || new URLSearchParams(location.search).get('diem');
  sessionStorage.removeItem('focus-site');
  if (!selected) return;
  focusSite.value = selected;
  await nextTick();
  focusSite.value = '';
}
export const focusSite = ref('');
