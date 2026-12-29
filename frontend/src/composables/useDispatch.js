import { computed, shallowRef, ref } from 'vue';
import { ViewData } from '../services/view-data.js';
import { getData } from '../services/api.js';
function collection(filter) {
  const rows = shallowRef([]),
    filters = ref({ area: '', status: '', date: '' }),
    ready = ref(false);
  const filtered = computed(() => Object.values(filters.value).some(Boolean));
  function clearFilters() {
    filters.value = { area: '', status: '', date: '' };
  }
  function set(data) {
    rows.value = data;

    ready.value = true;
  }
  return {
    rows,
    filters,
    filtered,
    clearFilters,
    visible: computed(() => filter(rows.value, filters.value)),

    set,
    ready,
  };
}
export const rescue = collection(ViewData.filterReports);
export const orders = collection(ViewData.filterOrders);
export const teams = shallowRef([]);
export const dutyCount = ref(null);
export const updated = ref('');
export const rescueLabels = {
  moi_nhan: 'Mới nhận',
  dang_xac_minh: 'Đang xác minh',
  da_phan_cong: 'Đã phân công',
  da_ket_thuc: 'Đã kết thúc',
};
export const breakdown = computed(() =>
  Object.entries(rescueLabels).map(([status, label]) => {
    const count = rescue.rows.value.filter((item) => item.status === status).length;
    return { label, count, width: (count / Math.max(1, rescue.rows.value.length)) * 100 + '%' };
  })
);
let rescueRequest = 0,
  orderRequest = 0;
export async function loadRescues(summaryOnly = false) {
  const current = ++rescueRequest;
  const [reports, groups] = await Promise.all([
    getData('/api/dieu-hanh/cau-cuu'),
    summaryOnly ? null : getData('/api/dieu-hanh/doi'),
    document.body.dataset.page === 'rescue' ? import('../components/RescueCard.vue') : null,
  ]);
  if (current !== rescueRequest) return;
  rescue.set(reports.data);
  if (groups) teams.value = groups.data;
  updated.value = 'Cập nhật ' + new Date().toLocaleTimeString('vi-VN');
}
export async function loadOrders() {
  const current = ++orderRequest;
  const { data } = await getData('/api/dieu-hanh/lenh');
  if (current === orderRequest) orders.set(data);
}
