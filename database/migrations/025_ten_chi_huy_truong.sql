-- Chỉ thay tên mẫu của tài khoản chỉ huy trưởng, giữ nguyên hồ sơ đã chỉnh sửa.
UPDATE staff s SET name='Cán bộ mẫu A'
FROM users u WHERE u.staff_id=s.id AND u.username='admin'
AND s.role='CHI_HUY_TRUONG' AND s.name='Trần Văn A';
