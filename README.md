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

## Cập nhật cơ sở dữ liệu cũ

Với cơ sở dữ liệu hiện có, sao lưu trước khi cập nhật. Kiểm tra bằng Query Tool:

```sql
SELECT to_regclass('public.areas') AS areas,
       to_regclass('public.work_roles') AS work_roles,
       to_regclass('public.staff_work_roles') AS staff_work_roles,
       to_regclass('public.public_notices') AS public_notices,
       to_regclass('public.map_features') AS map_features;
```

Với kết quả areas, work_roles và staff_work_roles đã tồn tại, giữ nguyên danh sách TDP. Chạy `012_danh_muc_van_hanh.sql` nếu còn thiếu các cột bổ sung, sau đó chạy `014_thong_bao_cong_khai.sql` và `015_doi_tuong_ban_do.sql` nếu hai bảng tương ứng chưa có. Không chạy lại `001_schema.sql` trên database hiện có.

Kiểm tra cột bằng `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public' AND column_name IN ('is_example','type','actor_id','operator_id') ORDER BY table_name, column_name;`.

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
