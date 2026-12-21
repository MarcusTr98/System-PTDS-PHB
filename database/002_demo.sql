-- Chỉ dùng cho cơ sở dữ liệu thử nghiệm. Tên minh họa, chưa khảo sát.
BEGIN;
INSERT INTO areas (code, name, source) VALUES
  ('MAU-01', 'Tổ dân phố minh họa 01', 'Dữ liệu minh họa'),
  ('MAU-02', 'Tổ dân phố minh họa 02', 'Dữ liệu minh họa')
ON CONFLICT (code) DO NOTHING;
INSERT INTO sites (code, name) VALUES
  ('MAU-T1', 'Điểm sơ tán minh họa 1')
ON CONFLICT (code) DO NOTHING;
COMMIT;
