# Trung tâm điều hành phòng thủ dân sự Hồng Bàng

Ứng dụng web tiếng Việt cho máy tính và điện thoại. Giao diện có tổng quan, bản đồ, tiếp nhận cầu cứu, lệnh điều hành, điểm sơ tán, danh mục địa bàn, cán bộ và thông báo.

## Trạng thái

Bản phát triển chạy cục bộ. Giao diện không còn chế độ diễn tập. Dữ liệu minh họa cũ được giữ trong cơ sở dữ liệu và loại khỏi danh mục điều hành. Ứng dụng sử dụng sự kiện đang mở để tổng hợp lệnh, cầu cứu và lượt tại điểm.

**Chưa dùng để tiếp nhận cầu cứu hoặc phát lệnh thực tế.** Chưa có đăng nhập cán bộ, xác định người thao tác thực tế, thông báo ngoài ứng dụng hoặc nghiệm thu vận hành. Cần chủ quản xác nhận dữ liệu và quy trình trước khi triển khai.

[Hướng dẫn đồ án, kiến trúc, API và kịch bản bảo vệ](docs/HUONG_DAN_DO_AN.md)

## Chạy trên Mac

1. Cài Node.js 24 và PostgreSQL 14 trở lên.
2. Chạy `npm install`.
3. Tạo `.env` từ `.env.example` và điền `DATABASE_URL` của PostgreSQL cục bộ.
4. Với cơ sở dữ liệu trống, chạy `npm run db:setup:dev`.
5. Với cơ sở dữ liệu đã có từ phiên bản trước, xem mục cập nhật bên dưới.
6. Chạy `npm test` rồi `npm start`. Mở http://localhost:3000.

## Quản lý migration

Với cơ sở dữ liệu trống, `npm run db:setup:dev` áp dụng toàn bộ migration và ghi lịch sử vào `schema_migrations`. Có thể dùng `npm run db:migrate` để áp dụng các phiên bản còn thiếu. Runner kiểm tra checksum và chạy trong một giao dịch.

Với cơ sở dữ liệu cũ chưa có lịch sử, hãy sao lưu và đối chiếu các bảng, cột và nội dung SQL đã chạy. Chỉ sau khi xác nhận phiên bản cuối cùng đã áp dụng, truyền baseline tương ứng. Ví dụ với cơ sở dữ liệu đã chạy đến 016.

```sh
npm run db:migrate -- --baseline=016
```

Baseline ghi nhận các phiên bản đến mốc đã chọn và chạy phần còn lại. Kiểm tra tự động chỉ xác nhận một số bảng và cột. Nếu lược đồ cũ khác SQL, cần đối chiếu thủ công trước khi nhận baseline. Migration 017 yêu cầu tối đa một sự kiện thực đang mở.

## Vòng đời sự kiện

Các thao tác điều hành gửi mã sự kiện đang xem qua `X-Incident-Id`. Giao dịch ghi giữ khóa sự kiện đến khi hoàn tất. Kết thúc sự kiện yêu cầu các tin và lệnh đã đóng. Bản nháp có thể hủy từ danh sách lệnh. Tin chờ thuộc sự kiện đã đóng cần được xem xét thủ công trên thiết bị.

## Danh mục và dữ liệu

Danh mục tổ dân phố được nhập theo dữ liệu thực tế do người dùng cung cấp. Bản ghi minh họa cũ được đánh dấu `is_example`. Danh mục điểm và cán bộ chính thức cần được cung cấp, xác nhận và nhập.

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
