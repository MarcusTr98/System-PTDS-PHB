-- Tách bản ghi minh họa cũ khỏi danh mục điều hành.
-- Giữ nguyên lịch sử đã tạo và các tên tổ do người dùng cung cấp.
BEGIN;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS type text;
ALTER TABLE areas ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
ALTER TABLE sites ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
UPDATE areas SET is_example=true WHERE code IN ('MAU-01','MAU-02') OR name LIKE 'Tổ dân phố minh họa %';
UPDATE sites SET is_example=true WHERE code='MAU-T1' OR code ~ '^MINH-HOA-T[1-5]$';
UPDATE staff SET is_example=true WHERE name LIKE '%minh họa%';
UPDATE teams SET is_example=true WHERE name LIKE '%minh họa%';
-- Khi chưa có người thao tác được xác định, để trống thay vì gán cán bộ giả.
ALTER TABLE audit_events ALTER COLUMN actor_id DROP NOT NULL;
ALTER TABLE shelter_visits ALTER COLUMN operator_id DROP NOT NULL;
COMMIT;
