-- Chỉ đọc dữ liệu. Kết quả mong đợi lần lượt là 38, 5, 38, 38, 6.
SELECT count(*) AS so_to_minh_hoa FROM areas
WHERE code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$';
SELECT count(*) AS so_diem_minh_hoa FROM sites WHERE code ~ '^MINH-HOA-T[1-5]$';
SELECT count(DISTINCT a.id) AS so_to_da_phan_diem
FROM areas a JOIN site_areas sa ON sa.area_id = a.id
JOIN sites s ON s.id = sa.site_id
WHERE a.code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$' AND s.code ~ '^MINH-HOA-T[1-5]$';
SELECT count(DISTINCT a.id) AS so_to_co_to_truong
FROM areas a JOIN staff_assignments x ON x.area_id = a.id
JOIN staff c ON c.id = x.staff_id
WHERE a.code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$'
  AND c.id = md5('hongbang-demo:staff:' || a.code)::uuid;
SELECT count(*) AS so_vai_tro FROM work_roles
WHERE code IN ('CHI_HUY_TRUONG','CHI_HUY_PHO','TRUC_BAN','TO_TRUONG','DOI_HO_TRO','QUAN_LY_DIEM');
