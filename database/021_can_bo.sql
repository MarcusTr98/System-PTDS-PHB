ALTER TABLE staff ADD COLUMN login_phone text UNIQUE;
-- Số mô phỏng, không gửi SMS. Giữ nguyên tên cá nhân đã được sửa.
UPDATE staff SET login_phone = '0000000' || CASE role WHEN 'TO_TRUONG' THEN '1' ELSE '2' END || right(demo_key,2)
WHERE demo_key ~ '^(TO_TRUONG|THUONG_TRUC_DAN_SU)TDP-[0-9]{2}$';
