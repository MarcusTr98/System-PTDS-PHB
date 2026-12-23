# Phòng thủ dân sự Hồng Bàng

Website giúp người dân báo tình trạng, cán bộ tổ tiếp nhận nhiệm vụ và Ban Chỉ huy theo dõi cứu hộ trên bản đồ. Tin báo và lệnh được cập nhật trực tiếp qua SSE.

[Hướng dẫn sử dụng](docs/HUONG_DAN_SU_DUNG.md) · [Giới thiệu website](docs/Gioi-thieu-PTDS-Hong-Bang.pptx) · [Phạm vi chức năng](docs/Chao-gia-he-thong-PTDS-Hong-Bang.docx)

![Tổng quan địa bàn trên máy tính](docs/images/overview.png)

| Người dùng | Chức năng chính |
| --- | --- |
| Người dân | Báo an toàn hoặc cần hỗ trợ, tìm điểm sơ tán và tủ cứu hộ. |
| Tổ trưởng và thường trực | Xem địa bàn được giao, xác nhận lệnh, cập nhật tiến độ và báo cáo. |
| Ban Chỉ huy | Theo dõi tin báo, điều phối lực lượng, duyệt lệnh và quản lý dữ liệu theo quyền. |

<details>
<summary>Xem giao diện trên máy tính bảng và điện thoại</summary>

<p align="center">
  <img src="docs/images/tablet.png" width="55%" alt="Tổng quan trên máy tính bảng">
  <img src="docs/images/mobile.png" width="35%" alt="Tổng quan trên điện thoại">
</p>

Ảnh chụp cùng một sự kiện diễn tập trên ba kích thước màn hình.

</details>

## Chạy thử trên máy cá nhân

Dùng Node.js 24 và PostgreSQL 14 trở lên. Tạo cơ sở dữ liệu cục bộ trống có tên kết thúc bằng `_demo`. Sao chép [tệp mẫu](.env.example) thành `.env`, điền `DATABASE_URL`, ba mật khẩu chỉ huy riêng và `MFA_KEY` gồm 64 ký tự hex.

```sh
npm ci --include=dev
npm run build
npm run db:setup:dev
npm run db:seed:demo
npm start
```

Mở [localhost:3000](http://localhost:3000). Đăng nhập bằng `admin` và mật khẩu đã đặt trong `SUPER_ADMIN_PASSWORD`.

## Phát triển và bảo trì

Xem [quy ước giao diện và bàn phím](docs/P2.md#quy-ước-giao-diện), [kiến trúc P2](docs/P2.md) và [hướng dẫn Render và Neon](docs/HUONG_DAN_DEPLOY_RENDER_NEON.md). Chạy `npm run lint`, `npm run format:check` và `npm run build` khi thay đổi frontend.

- [Backend](backend/src/) xử lý API, xác thực, nghiệp vụ và cập nhật trực tiếp. [Frontend](frontend/) chia theo giao diện chung, chức năng, bản đồ và dữ liệu.
- Chạy `npm test` để kiểm tra nhanh. Xem [điều kiện kiểm thử bàn giao](database/release/README.md#kiểm-thử-nội-bộ-trước-khi-triển-khai) trước khi chạy `npm run test:handover`.
- Với dữ liệu đang sử dụng, [sao lưu và kiểm tra phục hồi](database/release/README.md) trước khi chạy `npm run db:migrate`. Chỉ nạp dữ liệu mẫu vào cơ sở dữ liệu diễn tập.
- Dùng [schema.dbml](database/schema.dbml) để vẽ ERD và [từ điển dữ liệu](docs/TU_DIEN_DU_LIEU.md) để tra cứu các trường. Chạy `npm run db:generate` sau khi thêm migration.

## Truy cập bản thử và vận hành

- Trên Render, vào trang chủ và nhập mật khẩu bản demo. Phiên truy cập demo có thời hạn 8 giờ và hết hiệu lực khi tiến trình khởi động lại. Công cụ kiểm thử vẫn có thể dùng Basic Auth. Không dùng dữ liệu cá nhân thật trong bản thử.
- Trên Render preview và cơ sở dữ liệu `_demo` cục bộ ngoài production, cán bộ chưa từng đăng nhập, chưa có PIN hoặc mã riêng dùng số điện thoại và `000000`. Mã chỉ được nhận một lần. Đặt PIN mới trong 5 phút, rồi đăng nhập lại. Nếu hủy hoặc quá hạn, quản trị viên cấp lại mã riêng. Trong vận hành thật, dùng mã riêng có thời hạn 15 phút.
- Trong **Hồ sơ và công việc → Thiết bị đăng nhập**, kiểm tra trình duyệt và thời gian đăng nhập trước khi thu hồi phiên khác. Mỗi lần đăng nhập là một phiên. Hai phiên có thể cùng thuộc một máy.
- Trong danh mục điểm sơ tán, chọn cán bộ đang công tác để liên kết người quản lý. Chuyển trách nhiệm trước khi cho cán bộ ngừng công tác. Trường liên hệ dự phòng giữ thông tin văn bản cũ.
- Trước khi nâng cấp, sao lưu và thử phục hồi. Kiểm tra vai trò không có trong `work_roles`, phân công trùng thời gian kết thúc để trống, và thời điểm kết thúc trước lúc bắt đầu. Chạy `npm run db:migrate` đến 036 bằng tài khoản quản trị cơ sở dữ liệu. Ràng buộc `local_assignment` áp dụng cho bản ghi mới và khi sửa. Sau khi đối chiếu lịch sử, chạy `ALTER TABLE staff_assignments VALIDATE CONSTRAINT local_assignment` để kiểm tra toàn bộ.
- Cấu hình `UNIT_NAME`, `UNIT_LOGO` (URL HTTPS), `UNIT_COLOR` (màu hex có dấu # trong ngoặc kép) và `DUTY_PHONE` theo [.env.example](.env.example). Khởi động lại sau khi thay đổi. HSTS bật khi `APP_PUBLIC_URL` dùng HTTPS. CSP cho phép CSS nội tuyến phục vụ bản đồ và biểu đồ.
- Nhật ký hỗ trợ tìm kiếm, lọc loại thao tác và đọc 50 dòng mỗi lần. `npm run logs:retention` xem trước dữ liệu quá `LOG_RETENTION_DAYS` (mặc định đề xuất 180 ngày). Chỉ chạy `npm run logs:retention -- --apply` sau khi chốt chính sách và sao lưu. Lệnh này xóa các dòng cũ trong `activity_log`. Không có lịch xóa tự động.
- Dùng `/healthz` để kiểm tra HTTP và PostgreSQL từ dịch vụ giám sát bên ngoài. `ALERT_WEBHOOK` nhận JSON có trường `text` khi có phản hồi 5xx, tối đa một lần mỗi phút mỗi tiến trình. Cần dịch vụ bên ngoài để báo khi máy chủ dừng hẳn.
- CI chạy kiểm thử migration, nghiệp vụ, Chromium và phân quyền trên push và pull request. Với Render, chọn **After CI Checks Pass** nếu muốn chặn triển khai khi CI lỗi. `QA_LOAD=1 npm run test:roles` kiểm thử tải cục bộ với Playwright. `npm run test:cloud` dùng .env.render, mở 3 luồng SSE công khai và đọc 9 lần trên bản thử Render. Bài này chỉ kiểm tra kết nối và nhịp duy trì. Để xác minh cập nhật nghiệp vụ cần môi trường diễn tập riêng với nhiều máy và một thay đổi có kiểm soát.
