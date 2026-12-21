-- Dữ liệu giả định phục vụ phát triển. Không dùng để điều hướng thực địa.
-- Chạy sau 003 và 004. Không tạo tài khoản đăng nhập.
BEGIN;
DO $$
BEGIN
  IF (SELECT count(*) FROM areas WHERE code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$') <> 38 THEN
    RAISE EXCEPTION 'Cần đủ 38 mã TDP-01 đến TDP-38 trước khi chạy seed này';
  END IF;
END $$;

INSERT INTO sites (code, name)
SELECT 'MINH-HOA-T' || n, 'Điểm sơ tán minh họa ' || n
FROM generate_series(1, 5) AS n
ON CONFLICT (code) DO NOTHING;

-- Chia tổ theo vòng để thử quan hệ. Tuyến thực tế cần khảo sát và phê duyệt.
INSERT INTO site_areas (id, site_id, area_id, priority)
SELECT md5('hongbang-demo:site-area:' || a.code)::uuid, s.id, a.id, 1
FROM areas a
JOIN sites s ON s.code = 'MINH-HOA-T' || (((substring(a.code from 5)::int - 1) % 5) + 1)
WHERE a.code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$'
ON CONFLICT (id) DO NOTHING;

-- Mỗi tổ có một cán bộ minh họa, không chứa thông tin cá nhân thật.
INSERT INTO staff (id, name, role)
SELECT md5('hongbang-demo:staff:' || a.code)::uuid,
       'Tổ trưởng minh họa ' || a.code, 'TO_TRUONG'
FROM areas a
WHERE a.code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$'
ON CONFLICT (id) DO NOTHING;

INSERT INTO staff_assignments (id, staff_id, area_id, role, starts_at)
SELECT md5('hongbang-demo:assignment:' || a.code)::uuid,
       md5('hongbang-demo:staff:' || a.code)::uuid, a.id, 'TO_TRUONG', now()
FROM areas a
WHERE a.code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$'
ON CONFLICT (id) DO NOTHING;

INSERT INTO staff (id, name, role)
SELECT md5('hongbang-demo:role:' || code)::uuid,
       name || ' minh họa', code
FROM work_roles WHERE code <> 'TO_TRUONG'
ON CONFLICT (id) DO NOTHING;

INSERT INTO staff_work_roles (staff_id, role_code)
SELECT id, role FROM staff
WHERE role = 'TO_TRUONG' AND id IN (
  SELECT md5('hongbang-demo:staff:' || code)::uuid FROM areas
  WHERE code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$'
)
ON CONFLICT DO NOTHING;

INSERT INTO staff_work_roles (staff_id, role_code)
SELECT md5('hongbang-demo:role:' || code)::uuid, code
FROM work_roles WHERE code <> 'TO_TRUONG'
ON CONFLICT DO NOTHING;
COMMIT;
