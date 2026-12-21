-- Danh sách tên tổ do người dùng cung cấp. Thứ tự mã được gán theo danh sách.
-- Cán bộ dưới đây là vị trí công tác minh họa, chưa phải tài khoản đăng nhập.
BEGIN;
CREATE TEMP TABLE ten_to_nhap (n integer PRIMARY KEY, ten text NOT NULL) ON COMMIT DROP;
INSERT INTO ten_to_nhap VALUES
(1,'Lý Thường Kiệt'),(2,'Phan Bội Châu'),(3,'Phạm Hồng Thái'),
(4,'Hoàng Văn Thụ'),(5,'Quang Trung'),(6,'Đinh Tiên Hoàng'),
(7,'Trần Hưng Đạo'),(8,'Cù Chính Lan'),(9,'Minh Khai'),
(10,'Bạch Đằng'),(11,'Chương Dương'),(12,'Tam Bạc'),
(13,'Hạ Lý'),(14,'Thế Lữ'),(15,'Tiền Đức'),(16,'Trại Chuối'),
(17,'Hàm Nghi'),(18,'Đội Văn'),(19,'Xi Măng'),(20,'Tiến Bộ'),
(21,'Thượng Lý'),(22,'Nguyễn Hồng Quân'),(23,'Đình Hạ'),
(24,'Vinhomes số 1'),(25,'Vinhomes số 2'),(26,'An Chân'),
(27,'Kiến Thiết'),(28,'Đoàn Kết'),(29,'An Lạc'),(30,'Sở Dầu'),
(31,'Quang Đàm'),(32,'Tôn Đức Thắng'),(33,'An Trì'),
(34,'Hùng Vương'),(35,'Cam Lộ 1'),(36,'Cam Lộ 3'),
(37,'Cam Lộ 2'),(38,'Quỳnh Cư');
INSERT INTO areas(code,name,source)
SELECT 'TDP-'||lpad(n::text,2,'0'),ten,'Danh sách do người dùng cung cấp'
FROM ten_to_nhap ON CONFLICT (code) DO NOTHING;
-- Chỉ thay tên minh họa ban đầu. Giữ nguyên các tên đã được chỉnh riêng.
UPDATE areas a SET name=t.ten, source='Danh sách do người dùng cung cấp'
FROM ten_to_nhap t WHERE a.code='TDP-'||lpad(t.n::text,2,'0')
AND a.name='Tổ dân phố minh họa '||lpad(t.n::text,2,'0');

INSERT INTO work_roles(code,name,description) VALUES
('TRUC_QUAN_SU','Trực quân sự','Vị trí trực theo tổ dân phố'),
('THU_KY','Thư ký','Tổng hợp nội dung và báo cáo điều hành')
ON CONFLICT (code) DO NOTHING;

INSERT INTO staff(id,name,role)
SELECT md5('hongbang-demo:military:'||a.code)::uuid,
       'Trực quân sự minh họa · '||a.name,'TRUC_QUAN_SU'
FROM areas a JOIN ten_to_nhap t ON a.code='TDP-'||lpad(t.n::text,2,'0')
ON CONFLICT (id) DO NOTHING;
INSERT INTO staff_work_roles(staff_id,role_code)
SELECT md5('hongbang-demo:military:'||a.code)::uuid,'TRUC_QUAN_SU'
FROM areas a JOIN ten_to_nhap t ON a.code='TDP-'||lpad(t.n::text,2,'0')
ON CONFLICT DO NOTHING;
INSERT INTO staff_assignments(id,staff_id,area_id,role,starts_at)
SELECT md5('hongbang-demo:military-assignment:'||a.code)::uuid,
       md5('hongbang-demo:military:'||a.code)::uuid,a.id,'TRUC_QUAN_SU',now()
FROM areas a JOIN ten_to_nhap t ON a.code='TDP-'||lpad(t.n::text,2,'0')
ON CONFLICT (id) DO NOTHING;
INSERT INTO staff(id,name,role)
VALUES (md5('hongbang-demo:role:THU_KY')::uuid,'Thư ký minh họa','THU_KY')
ON CONFLICT (id) DO NOTHING;
INSERT INTO staff_work_roles(staff_id,role_code)
VALUES (md5('hongbang-demo:role:THU_KY')::uuid,'THU_KY')
ON CONFLICT DO NOTHING;
COMMIT;
