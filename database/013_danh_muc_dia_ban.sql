-- Danh mục tên tổ do người dùng cung cấp, theo thứ tự TDP-01 đến TDP-38.
BEGIN;
WITH names(n,name) AS (VALUES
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
(37,'Cam Lộ 2'),(38,'Quỳnh Cư')
)
INSERT INTO areas(code,name,source)
SELECT 'TDP-'||lpad(n::text,2,'0'),name,'Danh sách do người dùng cung cấp' FROM names
ON CONFLICT(code) DO NOTHING;
INSERT INTO work_roles(code,name,description) VALUES
 ('TRUC_QUAN_SU','Trực quân sự','Vị trí trực theo tổ dân phố'),
 ('THU_KY','Thư ký','Tổng hợp nội dung và báo cáo điều hành')
ON CONFLICT(code) DO NOTHING;
COMMIT;
