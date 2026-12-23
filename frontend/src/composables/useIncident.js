import { ref, shallowRef } from 'vue';
import { el, getData, postRescue, state } from '../../core/core.js';
import { ask } from '../../core/ui.js';
const incident = shallowRef(null);
export const metrics = shallowRef({});
let generation = 0;
export async function loadIncident() {
  const token = ++generation;
  const result = await getData('/api/su-kien/hien-tai');
  if (token !== generation) return;
  state.activeIncident = incident.value = result.data;
  window.dispatchEvent(new Event('incidentchange'));
  if (result.data) localStorage.setItem('hong-bang-active-incident', JSON.stringify(result.data));
  else localStorage.removeItem('hong-bang-active-incident');
}
export async function loadMetrics() {
  const { data } = await getData('/api/dieu-hanh/chi-so');
  metrics.value = data;
}
export function useIncident() {
  const busy = ref(false),
    message = ref('');
  async function change(action, form) {
    if (busy.value) return;
    const incidentId = incident.value?.id;
    if (action === 'ket-thuc' && !(await ask('Kết thúc sự kiện đang mở?'))) return;
    const body =
      action === 'hien-tai'
        ? { name: el('incident-title').value, type: el('incident-type').value }
        : action === 'bo-sung'
          ? { incidentId, type: el('extra-type').value }
          : { incidentId };
    busy.value = true;
    try {
      const response = await postRescue('/api/su-kien/' + action, body);
      form?.reset();
      if (action === 'bo-sung') {
        message.value = response.message;
        el('compound').open = false;
      }
      const { refresh } = await import('../../core/app.js');
      await refresh();
    } catch (error) {
      message.value = error.message;
    } finally {
      busy.value = false;
    }
  }
  return { incident, busy, message, change };
}
