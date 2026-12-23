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
npm ci
npm run db:setup:dev
npm run db:seed:demo
npm start
```

Mở [localhost:3000](http://localhost:3000). Đăng nhập bằng `admin` và mật khẩu đã đặt trong `SUPER_ADMIN_PASSWORD`.

## Phát triển và bảo trì

- [Backend](backend/src/) xử lý API, xác thực, nghiệp vụ và cập nhật trực tiếp. [Frontend](frontend/) chia theo giao diện chung, chức năng, bản đồ và dữ liệu.
- Chạy `npm test` để kiểm tra nhanh. Xem [điều kiện kiểm thử bàn giao](database/release/README.md#kiểm-thử-nội-bộ-trước-khi-triển-khai) trước khi chạy `npm run test:handover`.
- Với dữ liệu đang sử dụng, [sao lưu và kiểm tra phục hồi](database/release/README.md) trước khi chạy `npm run db:migrate`. Chỉ nạp dữ liệu mẫu vào cơ sở dữ liệu diễn tập.
- Dùng [schema.dbml](database/schema.dbml) để vẽ ERD và [từ điển dữ liệu](docs/TU_DIEN_DU_LIEU.md) để tra cứu các trường. Chạy `npm run db:generate` sau khi thêm migration.
