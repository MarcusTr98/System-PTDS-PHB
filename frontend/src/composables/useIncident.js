import { reactive, useTemplateRef, ref, shallowRef } from 'vue';
import { getData, postRescue, state } from '../services/api.js';
import { ask } from '../services/ui.js';
export const incident = shallowRef(null);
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
  const draft = reactive({ 'incident-title': '', 'incident-type': '', 'extra-type': '' });
  const compound = useTemplateRef('compound');
  const busy = ref(false),
    message = ref('');
  async function change(action, form) {
    if (busy.value) return;
    const incidentId = incident.value?.id;
    if (
      action === 'ket-thuc' &&
      !(await ask(['Kết thúc sự kiện ', incident.value?.name || 'đang mở', '?']))
    )
      return;
    const body =
      action === 'hien-tai'
        ? { name: draft['incident-title'], type: draft['incident-type'] }
        : action === 'bo-sung'
          ? { incidentId, type: draft['extra-type'] }
          : { incidentId };
    busy.value = true;
    try {
      const response = await postRescue('/api/su-kien/' + action, body);
      form?.reset();
      if (form) for (const key in draft) draft[key] = '';
      if (action === 'bo-sung') {
        message.value = response.message;
        compound.value.$el.open = false;
      }
      const { refresh } = await import('../services/directory.js');
      await refresh();
    } catch (error) {
      message.value = error.message;
    } finally {
      busy.value = false;
    }
  }
  return { draft, incident, busy, message, change };
}
