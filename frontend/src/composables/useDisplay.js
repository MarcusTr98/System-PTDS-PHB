import { reactive, shallowRef } from 'vue';
export const display = reactive({
  status: 'Đang tải dữ liệu…',
  loading: false,
  pageStatus: '',
  mapNote: 'Đang kiểm tra tọa độ…',
  tileWarning: '',
  addresses: false,
  staffArea: '',
});
export const areaOptions = shallowRef([]);
try {
  areaOptions.value = JSON.parse(localStorage.getItem('hong-bang-areas') || '[]');
} catch {}
export const refreshDirectory = () => import('../services/directory.js').then((m) => m.refresh());

export function syncAccount(session) {
  display.staff = session.staff;
  display.mfa = session.mfa;
  display.initials = session.staff?.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}
