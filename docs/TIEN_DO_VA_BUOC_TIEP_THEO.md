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
| 3 | Migration, seed, kiểm thử dữ liệu | Đã chạy và kiểm tra 38 tổ, 5 điểm, 38 phân tuyến minh họa |
| 4 | Tài khoản và vai trò cán bộ | Đã tạo danh mục 6 vai trò, cán bộ và phân công minh họa; còn phần đăng nhập ứng dụng |
| 5 | Dashboard và bản đồ | Đã có tổng quan danh mục và lớp bản đồ, chờ tọa độ khảo sát |
| 6 | Tiếp nhận SOS và phân công | Đã kiểm thử luồng diễn tập cục bộ |
| 7 | Lệnh điều hành và xác nhận | Đã kiểm thử luồng diễn tập cục bộ |
| 8 | Điểm sơ tán, QR và thông báo | Đã có lượt đến/đi, nhu cầu, QR và thông báo trong ứng dụng |
| 9 | PWA, ngoại tuyến và diễn tập | Đã có vỏ PWA và hàng đợi tin diễn tập, cần thử trên thiết bị |
| 10 | Kiểm thử thực địa và bàn giao | Đã có kiểm thử HTTP và tài liệu, còn kiểm thử thực địa |

Sau khi nhập seed, kiểm tra danh mục trong trang localhost:3000 và xác nhận có 38 mã TDP. Bước tiếp theo là bổ sung kiểm thử dữ liệu và quản lý phiên bản migration trước khi xây dựng tài khoản cán bộ.

## Kho mã nguồn

Repository riêng tư [System-PTDS-PHB](https://github.com/MarcusTr98/System-PTDS-PHB). Khi cập nhật tiếp, lưu mã nguồn và tài liệu, giữ tệp .env ở máy phát triển.

## Cập nhật bước 3–4

Đã thêm 004, 005 và 006. Xem [hướng dẫn chạy](BUOC_3_4_DATABASE_VA_CAN_BO.md). Cần xác nhận kết quả trên PostgreSQL trước khi đánh dấu hoàn tất.

## Kết quả mới

Đã chạy 004–006 trên PostgreSQL cục bộ. Kết quả 38 / 5 / 38 / 38 / 6. Đã thêm danh sách cán bộ minh họa vào trang ứng dụng.

## Cập nhật bước 5

Đã thêm dashboard tiếng Việt, bản đồ Leaflet, bộ lọc lớp và API tổng quan. Kiểm thử HTTP và đọc PostgreSQL thành công. Dữ liệu hiện có 38 tổ, 6 điểm gồm một điểm MAU từ seed cũ, 0 tủ. Chưa có tọa độ hay ranh giới khảo sát nên bản đồ chưa ghim các điểm. Dashboard chưa tổng hợp SOS, lệnh và quân số tại điểm.

Bước tiếp theo là bổ sung dữ liệu địa lý đã khảo sát và hoàn thiện tổng hợp nghiệp vụ. Sau đó triển khai bước 6 về tiếp nhận và theo dõi cầu cứu.

## Cập nhật bước 6

Đã thêm luồng gửi tin diễn tập, xác minh, phân công và kết thúc. Kiểm thử tự động thành công, có một tin kiểm thử đã kết thúc trong cơ sở dữ liệu. Chức năng chưa dùng cho cầu cứu thực tế. Bước tiếp theo là bước 7 về lệnh điều hành và xác nhận.

## Cập nhật bước 7

Đã có lệnh nháp, duyệt, phát, xác nhận theo tổ, báo cáo và đóng. Kiểm thử PostgreSQL thành công. Còn bước 8–10 và phần đăng nhập cán bộ thực tế. Xem [hướng dẫn](BUOC_7_LENH_DIEN_TAP.md).


## Cập nhật tổng hợp

- Bước 4 có danh mục và thêm phân công cán bộ minh họa. Tài khoản đăng nhập thực tế chưa có.
- Bước 5 có chỉ số cầu cứu, lệnh, số người tại điểm và bản đồ. Dữ liệu địa lý chính thức chưa có.
- Bước 8 có QR, lượt đến/đi, nhu cầu và hộp thông báo trong ứng dụng. Các kênh bên ngoài chưa tích hợp.
- Bước 9 có manifest, service worker và hàng đợi IndexedDB cho tin diễn tập. Cần kiểm thử ngoại tuyến trên thiết bị.
- Bước 10 đã chạy `npm test`, kiểm tra giao diện và API cục bộ. Còn nghiệm thu thực địa, thử tải và bàn giao vận hành.

Xem [hướng dẫn chạy và bàn giao](HUONG_DAN_CHAY_VA_BAN_GIAO.md).

## Giao diện responsive và danh mục mới

Đã thiết kế lại thanh điều hướng, tổng quan, các màn hình nghiệp vụ và bố cục điện thoại. Đã kiểm tra giao diện máy tính trong trình duyệt. Đã nhập 38 tên tổ do người dùng cung cấp và 38 vị trí trực quân sự minh họa bằng migration 010. Chưa có tài khoản đăng nhập thực tế. Cần kiểm thử thêm trên điện thoại.

## Cập nhật giao diện điều hành

Đã tách dữ liệu minh họa, bỏ chế độ diễn tập trên giao diện và thêm quản lý sự kiện. Xem [cập nhật hiện tại](CAI_THIEN_HIEN_TAI.md) và [dữ liệu cần cung cấp](DU_LIEU_CAN_CUNG_CAP.md). Chưa sẵn sàng vận hành thực tế.
