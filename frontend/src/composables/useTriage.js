import { signal } from '../services/audio.js';
import { focusPoint } from '../services/fieldTools.js';
import { shallowRef, computed, ref, nextTick } from 'vue';
import { postRescue } from '../services/api.js';
import { ask } from '../services/ui.js';
import { useWindowEvent } from './useWindowEvent.js';
import { rescue, loadRescues } from './useDispatch.js';
import { display } from './useDisplay.js';
export const situationList = shallowRef(null),
  tickets = new Map();
const intake = shallowRef({ rows: [] });
export const pending = computed(() =>
  intake.value.rows.filter((r) => r.status === 'can_ho_tro' && !r.completed_at)
);
const seen = ref(new Set());
export const fresh = computed(() => pending.value.filter((r) => !r.seen && !seen.value.has(r.id)));
export const overdue = computed(() => pending.value.filter((r) => r.overdue));
export const selectedTicket = ref(null),
  triagePanel = shallowRef(null);
export function openTicket(id) {
  selectedTicket.value = id;
  location.hash = 'page/rescue';
}
export function useTriage() {
  let previous = new Set(),
    deepLink = new URLSearchParams(location.search).get('tin');
  useWindowEvent('pagechanged', ({ detail }) => {
    if (detail !== 'rescue') selectedTicket.value = null;
    else if (selectedTicket.value)
      nextTick(() => {
        const target = triagePanel.value;
        if (!target) return;
        target.scrollIntoView({ block: 'center' });
        target.querySelector('article')?.focus({ preventScroll: true });
      });
  });
  useWindowEvent('intake', ({ detail }) => {
    intake.value = detail;
    for (const r of detail.rows)
      if (r.seen || r.completed_at || r.status === 'an_toan') seen.value.delete(r.id);
    const linked = pending.value.find((r) => r.id === deepLink);
    if (linked) {
      deepLink = null;
      void viewReport(linked);
    }
    if (fresh.value.some((r) => !previous.has(r.id))) signal();
    previous = new Set(fresh.value.map((r) => r.id));
  });
}
export async function mark(row) {
  seen.value.add(row.id);
  try {
    await postRescue('/api/da-doc', { id: row.id });
    await display.reloadSituation?.();
  } catch {
    seen.value.delete(row.id);
  }
}
export async function viewReport(row) {
  if (!row) return;
  void mark(row);
  location.hash = 'page/map';
  display.query = row.id;
  display.filter = '';
  display.listOpen = true;
  display.renderSituation?.();

  requestAnimationFrame(() => {
    if (row.latitude != null)
      focusPoint([row.latitude, row.longitude], row.landmark || row.area || 'Cần hỗ trợ');
    else situationList.value?.scrollIntoView({ block: 'center' });
  });
}
export const busy = ref(false);
export async function processReport(row, ticket = false, assignArea = null) {
  if (busy.value) return;
  busy.value = true;
  try {
    const body = { id: row.id, incidentId: intake.value.incident.id };
    if (assignArea) {
      await postRescue('/api/nhan-tin', { ...body, assignArea });
    } else if (ticket) {
      const { id } = row.ticket_id
        ? { id: row.ticket_id }
        : await postRescue('/api/dieu-hanh/phieu-tu-tin', body);
      location.hash = 'page/rescue';
      rescue.clearFilters();
      await loadRescues();
      await nextTick();
      tickets.get(id)?.$el?.scrollIntoView({ block: 'center' });
    } else {
      if (row.accepted_at && !(await ask('Xác nhận đã hỗ trợ xong tại chỗ?'))) return;
      await postRescue(row.accepted_at ? '/api/dieu-hanh/trang-thai/' + row.id : '/api/nhan-tin', body);
    }
    await display.reloadSituation?.();
  } catch (error) {
    await ask(error.message, true);
  } finally {
    busy.value = false;
  }
}
