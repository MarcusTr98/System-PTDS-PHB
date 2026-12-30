// Presentation labels only. Keep role codes and authorization unchanged.
export const roleLabels = `(SELECT code, description, CASE code
  WHEN 'CHI_HUY_TRUONG' THEN 'Trưởng ban chỉ huy phòng thủ dân sự phường Hồng Bàng'
  WHEN 'CHI_HUY_PHO' THEN 'Phó trưởng ban chỉ huy phòng thủ dân sự phường Hồng Bàng'
  WHEN 'IT_CO_SO' THEN 'Cán bộ thường trực phòng thủ dân sự'
  ELSE name END AS name FROM work_roles)`;
