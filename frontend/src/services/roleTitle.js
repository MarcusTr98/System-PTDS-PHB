const titles = new Map([
  ['CHI_HUY_TRUONG', 'Trưởng ban chỉ huy phòng thủ dân sự phường Hồng Bàng'],
  ['CHI_HUY_PHO', 'Phó trưởng ban chỉ huy phòng thủ dân sự phường Hồng Bàng'],
  ['IT_CO_SO', 'Cán bộ thường trực phòng thủ dân sự'],
]);
export function roleTitle(code, fallback) {
  return titles.get(code) ?? fallback;
}
