# Phòng thủ dân sự Hồng Bàng

**Ai cần hỗ trợ? Tổ nào đang đến? Điểm sơ tán nào còn chỗ?**

Người dân báo tình trạng, cán bộ tổ nhận việc, Ban Chỉ huy theo dõi từng tin trên bản đồ. Khi một tổ cập nhật tiến độ, màn hình điều hành tự đồng bộ qua SSE.

[Đọc sổ tay](docs/SO_TAY.md#use) · [Chạy bản diễn tập](docs/SO_TAY.md#local) · [Xem ERD](database/release/ERD.md) · [Tải DBML](database/schema.dbml)

![Tổng quan địa bàn Hồng Bàng trong một ca diễn tập](docs/images/overview.png)

<details>
<summary>Cùng một ca trực trên máy tính bảng và điện thoại</summary>

<p align="center">
  <img src="docs/images/tablet.png" width="55%" alt="Tổng quan trên máy tính bảng">
  <img src="docs/images/mobile.png" width="33%" alt="Tổng quan trên điện thoại">
</p>

</details>

## Chạy tại máy

Dùng Node.js 24 và PostgreSQL 14+. Lần đầu chạy, [tạo cơ sở dữ liệu diễn tập và cấu hình môi trường](docs/SO_TAY.md#local). Sau khi khởi tạo, chạy `npm run build` và `npm start` rồi mở [localhost:3000](http://localhost:3000).

[Phát triển](docs/SO_TAY.md#dev) · [Vận hành](docs/SO_TAY.md#ops) · [Triển khai](docs/SO_TAY.md#deploy) · [Từ điển dữ liệu](docs/TU_DIEN_DU_LIEU.md)
