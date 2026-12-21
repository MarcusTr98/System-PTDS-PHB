# Tiến độ dự án Hồng Bàng

## Lần cập nhật này

- Đã có tệp `database/003_seed_38_to_minh_hoa.sql` tạo 38 tổ minh họa.
- Seed dùng mã TDP-01 đến TDP-38. Chạy lại không tạo thêm bản ghi cùng mã.
- Seed chưa chứa tên chính thức, ranh giới hoặc cán bộ phụ trách. Cần danh mục được địa phương xác nhận để nhập dữ liệu thật.
- Nếu đã chạy `002_demo.sql`, hai tổ mã MAU-01 và MAU-02 vẫn còn. Tổng danh mục có thể là 40. Hai tổ này là dữ liệu thử độc lập.

## Lộ trình 10 bước

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 1 | Phân tích báo cáo | Đã có kế hoạch |
| 2 | Database, ERD, kết nối | Đã có nền tảng, người dùng báo đọc dữ liệu thành công |
| 3 | Migration, seed, kiểm thử dữ liệu | Đang làm, đã thêm seed 38 tổ minh họa |
| 4 | Tài khoản và vai trò cán bộ | Tiếp theo |
| 5 | Dashboard và bản đồ | Chưa làm |
| 6 | Tiếp nhận SOS và phân công | Chưa làm |
| 7 | Lệnh điều hành và xác nhận | Chưa làm |
| 8 | Điểm sơ tán, QR và thông báo | Chưa làm |
| 9 | PWA, ngoại tuyến và diễn tập | Chưa làm |
| 10 | Kiểm thử thực địa và bàn giao | Chưa làm |

Sau khi nhập seed, kiểm tra danh mục trong trang localhost:3000 và xác nhận có 38 mã TDP. Bước tiếp theo là bổ sung kiểm thử dữ liệu và quản lý phiên bản migration trước khi xây dựng tài khoản cán bộ.

## Kho mã nguồn

Repository riêng tư [System-PTDS-PHB](https://github.com/MarcusTr98/System-PTDS-PHB). Khi cập nhật tiếp, lưu mã nguồn và tài liệu, giữ tệp .env ở máy phát triển.
