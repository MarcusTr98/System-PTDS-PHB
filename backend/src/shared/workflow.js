// Các chuyển trạng thái nghiệp vụ được dùng chung trong API và kiểm thử.
const rescueTransitions = Object.freeze({
  xac_minh: ['moi_nhan', 'dang_xac_minh'],
  phan_cong: ['dang_xac_minh', 'da_phan_cong'],
  hoan_tat: ['dang_xac_minh', 'da_ket_thuc'],
  ket_thuc: ['da_phan_cong', 'da_ket_thuc'],
});
const orderTransitions = Object.freeze({
  huy_nhap: ['nhap', 'da_dong'],
  duyet: ['nhap', 'da_duyet'],
  phat: ['da_duyet', 'da_phat'],
  dong: ['da_phat', 'da_dong'],
});
export function rescueTransition(action) {
  return Object.hasOwn(rescueTransitions, action) ? [...rescueTransitions[action]] : null;
}
export function orderTransition(action, status) {
  const next = Object.hasOwn(orderTransitions, action) ? orderTransitions[action] : null;
  return next && next[0] === status ? [...next] : null;
}
export function visitTotalAfter(current, direction, count, capacity) {
  if (
    !Number.isInteger(current) ||
    !['den', 'di'].includes(direction) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 1000
  ) {
    return { valid: false };
  }
  const total = current + (direction === 'den' ? count : -count);
  return {
    valid: total >= 0 && (direction === 'di' || (Number.isInteger(capacity) && total <= capacity)),
    total,
  };
}
