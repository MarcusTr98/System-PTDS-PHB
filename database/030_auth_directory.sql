ALTER TABLE users ADD COLUMN totp_secret text, ADD COLUMN totp_step bigint;
-- Preserve references to historical records without offering this location.
UPDATE sites SET is_example=true
WHERE code='DEMO-TRU-4' AND name='THPT Dân Lập Phan Chu Trinh';
