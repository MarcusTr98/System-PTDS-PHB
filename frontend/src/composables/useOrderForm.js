import { reactive, computed, ref, shallowRef } from 'vue';
import { postRescue } from '../services/api.js';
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
  const draft = reactive({ 'order-title': '', 'order-summary': '' });
  const feedback = ref('');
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
    draft['order-title'] = '';
    draft['order-summary'] = '';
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
        title: draft['order-title'],
        summary: draft['order-summary'],
        areaIds,
      });
      feedback.value = 'Đã lưu lệnh nháp.';
      form.reset();
      await loadOrders();
    } catch (error) {
      feedback.value = error.message;
    } finally {
      busy.value = false;
    }
  }
  return { draft, feedback, areas, selected, groups, all, toggle, reset, submit, busy };
}
