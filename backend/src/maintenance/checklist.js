export const checklistSql = `
    SELECT 'Chỉ huy chưa liên kết hồ sơ' AS issue,username AS code
      FROM users WHERE access_group='command' AND enabled AND username<>'admin' AND staff_id IS NULL
    UNION ALL SELECT 'Cán bộ cần kích hoạt',s.id::text FROM users u JOIN staff s ON s.id=u.staff_id
      WHERE s.active AND u.enabled AND u.access_group='staff' AND NOT s.is_example
        AND (s.login_phone IS NULL OR u.password_hash IS NULL OR u.activation_until IS NOT NULL)
    UNION ALL SELECT 'Tổ thiếu cán bộ phụ trách',a.code FROM areas a WHERE NOT a.is_example AND NOT EXISTS(
      SELECT FROM staff_assignments x JOIN staff s ON x.staff_id=s.id JOIN users u ON u.staff_id=s.id
      WHERE x.area_id=a.id AND x.role=s.role AND s.active AND u.enabled AND x.starts_at<=now() AND (x.ends_at IS NULL OR x.ends_at>now()))
    UNION ALL SELECT 'Điểm cần đối chiếu vị trí, sức chứa hoặc phụ trách',code FROM sites
      WHERE NOT is_example AND (latitude IS NULL OR longitude IS NULL OR capacity IS NULL OR capacity<=0
        OR (NULLIF(trim(manager),'') IS NULL AND NOT EXISTS(SELECT FROM staff WHERE id=sites.manager_id AND active)) OR NULLIF(trim(address),'') IS NULL OR assumptions->>'low' IS NOT NULL OR code LIKE 'DEMO-%')
    UNION ALL SELECT 'Tủ thiếu vị trí hoặc kiểm kê',c.code FROM cabinets c
      WHERE c.latitude IS NULL OR c.longitude IS NULL OR
        (SELECT count(DISTINCT item_name) FROM cabinet_items WHERE cabinet_id=c.id
          AND item_name IN ('Áo phao','Phao') AND checked_at IS NOT NULL AND quantity IS NOT NULL)<2
    UNION ALL SELECT CASE WHEN f.marker_origin='seed' THEN 'Ghim diễn tập' ELSE 'Ghim cũ cần xác minh' END,a.code
      FROM map_features f JOIN areas a ON a.id=f.demo_area_id WHERE f.marker_origin<>'catalog'
    UNION ALL SELECT 'Tổ thiếu ghim',a.code FROM areas a WHERE NOT a.is_example AND NOT EXISTS(SELECT FROM map_features f WHERE f.demo_area_id=a.id)
    UNION ALL SELECT 'Thiếu danh mục',label FROM (VALUES ('Tổ dân phố',NOT EXISTS(SELECT FROM areas WHERE NOT is_example)),
      ('Điểm sơ tán',NOT EXISTS(SELECT FROM sites WHERE NOT is_example)),('Tủ cứu hộ',NOT EXISTS(SELECT FROM cabinets))) v(label,missing) WHERE missing
    UNION ALL SELECT 'Hồ sơ diễn tập',demo_key FROM staff WHERE demo_key IS NOT NULL
    ORDER BY issue,code`;
