import { computed, ref, shallowRef } from 'vue';
import { postRescue, el } from '../../core/core.js';
import { useWindowEvent } from './useWindowEvent.js';
import { loadOrders } from './useDispatch.js';

const labels = [
  'Trung tâm & ven sông Tam Bạc',
  'Trại Chuối – Thượng Lý – Vinhomes',
  'Sở Dầu – Hùng Vương – Quỳnh Cư',
  'Tổ khác',
];
function cluster(code) {
  const number = Number(code.replace(/^TDP-/, ''));
  if (!(number >= 1 && number <= 38)) return 3;
  return number <= 14 ? 0 : number <= 25 ? 1 : 2;
}
export function useOrderForm() {
  const areas = shallowRef([]),
    selected = ref(new Set()),
    busy = ref(false);
  const groups = computed(() =>
    labels
      .map((label, index) => ({ label, rows: areas.value.filter((row) => cluster(row.code) === index) }))
      .filter((group) => group.rows.length)
  );
  const all = computed(() => areas.value.length > 0 && selected.value.size === areas.value.length);
  function toggle(rows, checked) {
    for (const row of rows) {
      if (checked) selected.value.add(row.id);
      else selected.value.delete(row.id);
    }
  }
  function reset() {
    selected.value.clear();
  }
  useWindowEvent('directoryready', ({ detail }) => {
    if (document.body.dataset.group !== 'command') return;
    areas.value = detail.areas;
    const available = new Set(areas.value.map((row) => row.id));
    for (const id of selected.value) if (!available.has(id)) selected.value.delete(id);
  });
  async function submit(event) {
    if (busy.value) return;
    const form = event.currentTarget;
    const areaIds = areas.value.filter((row) => selected.value.has(row.id)).map((row) => row.id);
    busy.value = true;
    try {
      if (!areaIds.length) throw Error('Chọn ít nhất một tổ nhận lệnh.');
      await postRescue('/api/dieu-hanh/lenh', {
        title: el('order-title').value,
        summary: el('order-summary').value,
        areaIds,
      });
      el('order-status').textContent = 'Đã lưu lệnh nháp.';
      form.reset();
      await loadOrders();
    } catch (error) {
      el('order-status').textContent = error.message;
    } finally {
      busy.value = false;
    }
  }
  return { areas, selected, groups, all, toggle, reset, submit, busy };
}
