import { pointOf } from './coordination.js';
import { shallowRef } from 'vue';
export const partnerTicket = shallowRef(null);
export function coordinateTicket(row) {
  partnerTicket.value = {
    id: row.id,
    incidentId: row.incident_id,
    point: pointOf(row),
    label:
      row.point_role === 'scene'
        ? 'Nơi xảy ra sự cố'
        : row.point_role === 'reporter'
          ? 'Vị trí người báo'
          : 'Vị trí kèm tin',
    kind: row.verification?.kind || row.case_kind,
  };
  location.hash = 'page/areas/partners';
}
export const categories = [
  'Y tế',
  'Công an',
  'PCCC và CNCH',
  'Điện lực',
  'Môi trường',
  'Thoát nước',
  'Vận chuyển và sơ tán',
  'Chính quyền',
  'Khác',
];
export const states = ['Chưa xác nhận', 'Sẵn sàng', 'Đang huy động', 'Tạm ngừng'];
export function recommended(kind) {
  if (kind === 'Cháy nổ') return ['PCCC và CNCH', 'Công an', 'Điện lực', 'Y tế'];
  if (kind === 'Ngập lụt') return ['Thoát nước', 'Điện lực', 'Vận chuyển và sơ tán', 'PCCC và CNCH'];
  return [];
}

const byName = new Intl.Collator('vi', { numeric: true });
export function sortPartners(rows, priority = []) {
  const order = [...new Set([...priority, ...categories])];
  const rank = (r) => {
    const i = order.indexOf(r.category);
    return (r.details?.state === 'Tạm ngừng' ? order.length + 1 : 0) + (i < 0 ? order.length : i);
  };
  return rows.sort(
    (a, b) =>
      rank(a) - rank(b) || (a.km ?? Infinity) - (b.km ?? Infinity) || byName.compare(a.name, b.name)
  );
}
