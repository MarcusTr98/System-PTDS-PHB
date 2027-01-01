# Phòng thủ dân sự Hồng Bàng

**Ai cần hỗ trợ? Tổ nào đang đến? Điểm sơ tán nào còn chỗ?**

Người dân báo tình trạng, cán bộ tổ nhận việc, Ban Chỉ huy theo dõi từng tin trên bản đồ. Khi một tổ cập nhật tiến độ, màn hình điều hành tự đồng bộ qua SSE.

[Đọc sổ tay](docs/SO_TAY.md#use) · [Chạy bản diễn tập](docs/SO_TAY.md#local) · [Xem ERD](database/release/ERD.md) · [Tải DBML](database/schema.dbml)

## Bản đồ và báo cáo

- Bấm **Vệ tinh** trên bản đồ chung để xem ảnh Esri. Bấm **Đường phố** để quay lại OpenStreetMap. Ảnh chỉ dùng tham khảo.
- Địa bàn có ghim cho tổ, điểm sơ tán và tủ cứu hộ. Chỉ công cụ vẽ đối tượng hiển thị dải biểu tượng.
- Trong **Báo cáo**, chọn sự kiện và tổ. **Sửa báo cáo** cập nhật bản dự thảo. **Sửa bản sao Word** tạo bản sao chỉnh sửa ngay trong trình duyệt. [Đọc hướng dẫn và giới hạn](docs/SO_TAY.md#ban-do-word).
- [Quy tắc giao diện](AGENTS.md) · [Kế hoạch thử](KE_HOACH_DEPLOY_THU.md) · [Mẫu nhập CSV](docs/bieu_mau). Tệp PPTX là bản trình bày cũ.

## Chạy tại máy

Dùng Node.js 24 và PostgreSQL 14+. Lần đầu chạy, [tạo cơ sở dữ liệu diễn tập và cấu hình môi trường](docs/SO_TAY.md#local). Sau khi khởi tạo, chạy `npm run build` và `npm start` rồi mở [localhost:3001](http://localhost:3001) khi có hồ sơ hội thi `.env.contest.local`. Trên máy này `npm start`, `npm run dev` và `npm run demo` cùng dùng bản hội thi. Khi triển khai, cấu hình DATABASE_URL riêng và chạy migration 047–053 trước khi đổi phiên bản. Không sao chép đè tài khoản hay kết quả nhiệm vụ giữa các môi trường.

[Phát triển](docs/SO_TAY.md#dev) · [Vận hành](docs/SO_TAY.md#ops) · [Triển khai](docs/SO_TAY.md#deploy) · [Từ điển dữ liệu](docs/TU_DIEN_DU_LIEU.md)
