import { reactive, shallowRef } from 'vue';
export const display = reactive({
  status: 'Đang tải dữ liệu…',
  loading: false,
  pageStatus: '',
  mapNote: 'Đang kiểm tra tọa độ…',
  tileWarning: '',
  light: false,
  addresses: false,
  staffArea: '',
});
export const areaOptions = shallowRef([]);
try {
  areaOptions.value = JSON.parse(localStorage.getItem('hong-bang-areas') || '[]');
} catch {}
export const refreshDirectory = () => import('../../core/app.js').then((m) => m.refresh());
