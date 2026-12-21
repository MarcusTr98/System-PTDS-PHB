-- 38 tổ minh họa cho môi trường phát triển.
-- Tên và mã là giả định để chạy thử. Chưa có ranh giới hay người phụ trách chính thức.
-- Có thể chạy lại. Các mã đã tồn tại được giữ nguyên.
BEGIN;

INSERT INTO areas (code, name, source)
SELECT
  'TDP-' || lpad(n::text, 2, '0'),
  'Tổ dân phố minh họa ' || lpad(n::text, 2, '0'),
  'Dữ liệu minh họa 38 tổ, chưa xác nhận'
FROM generate_series(1, 38) AS n
ON CONFLICT (code) DO NOTHING;

COMMIT;

-- Kiểm tra số tổ theo bộ mã minh họa.
SELECT count(*) AS so_to_minh_hoa
FROM areas
WHERE code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$';
