import { ask } from '../services/ui.js';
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
export function useOrderForm(focusDraft) {
  const draft = reactive({ 'order-title': '', 'order-summary': '' });
  const source = ref(null);
  useWindowEvent('compose-from-report', async ({ detail: r }) => {
    if (busy.value || document.body.dataset.group !== 'command') return;
    if (
      (draft['order-title'] || draft['order-summary'] || selected.value.size) &&
      !(await ask('Thay nội dung lệnh đang soạn bằng tin đã chọn?'))
    )
      return;
    reset();
    source.value = { id: r.id, incidentId: r.incident_id };
    const kind = r.verification?.kind || r.case_kind || 'Yêu cầu hỗ trợ';
    draft['order-title'] = 'Xử lý · ' + kind;
    draft['order-summary'] = [
      r.directive?.note,
      r.area,
      r.landmark,
      r.point_role === 'scene' && r.latitude != null
        ? 'Vị trí sự cố ' + r.latitude + ', ' + r.longitude
        : null,
      r.people_count + ' người',
    ]
      .filter(Boolean)
      .join(' · ')
      .slice(0, 2000);
    if (areas.value.some((a) => a.id === r.area_id)) selected.value.add(r.area_id);
    feedback.value = 'Kiểm tra nội dung và tổ nhận trước khi lưu nháp.';
    location.hash = 'page/orders';
    requestAnimationFrame(focusDraft);
  });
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
    source.value = null;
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
        ...(source.value
          ? { sourceReportId: source.value.id, incidentId: source.value.incidentId }
          : {}),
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
  return { source, draft, feedback, areas, selected, groups, all, toggle, reset, submit, busy };
}
