# Trung tâm điều hành phòng thủ dân sự Hồng Bàng

Ứng dụng web tiếng Việt cho máy tính và điện thoại. Giao diện có tổng quan, bản đồ, tiếp nhận cầu cứu, lệnh điều hành, điểm sơ tán, danh mục địa bàn, cán bộ và thông báo.

## Trạng thái

Bản phát triển chạy cục bộ. Giao diện không còn chế độ diễn tập. Dữ liệu minh họa cũ được giữ trong cơ sở dữ liệu và loại khỏi danh mục điều hành. Ứng dụng sử dụng sự kiện đang mở để tổng hợp lệnh, cầu cứu và lượt tại điểm.

**Chưa dùng để tiếp nhận cầu cứu hoặc phát lệnh thực tế.** Chưa có đăng nhập cán bộ, xác định người thao tác thực tế, thông báo ngoài ứng dụng hoặc nghiệm thu vận hành. Cần chủ quản xác nhận dữ liệu và quy trình trước khi triển khai.

## Chạy trên Mac

1. Cài Node.js 24 và PostgreSQL 14 trở lên.
2. Chạy `npm install`.
3. Tạo `.env` từ `.env.example` và điền `DATABASE_URL` của PostgreSQL cục bộ.
4. Với cơ sở dữ liệu trống, chạy `npm run db:setup:dev`.
5. Với cơ sở dữ liệu đã có từ phiên bản trước, xem mục cập nhật bên dưới.
6. Chạy `npm test` rồi `npm start`. Mở http://localhost:3000.

## Cập nhật cơ sở dữ liệu cũ

Trong Query Tool của pgAdmin, sao lưu theo quy trình của đơn vị trước khi cập nhật. Với cơ sở dữ liệu đã chạy đến 010, chạy `database/012_danh_muc_van_hanh.sql` rồi `database/013_danh_muc_dia_ban.sql`. Hai tệp giữ lịch sử cũ. Nếu chưa nhập tên theo danh sách người dùng, đối chiếu `010` trước khi cập nhật.

## Danh mục và dữ liệu

Tên 38 tổ theo danh sách người dùng cung cấp, thứ tự mã TDP-01 đến TDP-38. Bản ghi minh họa cũ được đánh dấu `is_example`. Danh mục điểm và cán bộ chính thức cần được cung cấp, xác nhận và nhập.

[Xem dữ liệu cần cung cấp và mẫu CSV](docs/DU_LIEU_CAN_CUNG_CAP.md).

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `frontend/` | Giao diện responsive, bản đồ, PWA |
| `backend/src/` | API và xử lý nghiệp vụ |
| `database/` | SQL, DBML và nguồn sinh lược đồ |
| `docs/` | Hướng dẫn, từ điển dữ liệu và biểu mẫu |
| `tests/` | Kiểm thử HTTP và API đọc |

## Kiểm tra

`npm test` chạy kiểm thử đọc trang và API với PostgreSQL đã khởi tạo. Lược đồ DBML nằm tại `database/schema.dbml`. Các tài liệu bước cũ trong `docs/` lưu lịch sử phát triển.

## Việc còn lại

- Danh sách cán bộ, đội hỗ trợ, điểm sơ tán và bản đồ chính thức.
- Tích hợp đăng nhập và quản lý tài khoản theo phương án của đơn vị chủ quản.
- Xác định người thực hiện thực tế cho lịch sử thao tác.
- Kênh thông báo ngoài ứng dụng, kiểm thử trên điện thoại và nghiệm thu thực địa.
