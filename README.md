# Hệ thống điều hành phòng thủ dân sự phường Hồng Bàng

Ứng dụng dành cho cán bộ và người dân Việt Nam. Giao diện sử dụng tiếng Việt có dấu, từ ngữ gần gũi và hiển thị tốt trên điện thoại. Tên bảng và trường kỹ thuật dùng tiếng Anh để thuận tiện khi lập trình. Xem giải nghĩa từng trường trong [từ điển dữ liệu](docs/TU_DIEN_DU_LIEU.md).

## Trạng thái hiện tại

Đã có bản kế hoạch, lược đồ PostgreSQL, sơ đồ DBML, API đọc danh mục và trang khởi đầu tiếng Việt. Các chức năng SOS, phát lệnh, bản đồ, tài khoản cán bộ và PWA chưa được xây dựng. Đây là nền tảng phát triển, chưa dùng cho điều hành khẩn cấp thực tế.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| `database/schema.py` | Nguồn định nghĩa bảng, trường và giải nghĩa |
| `database/001_schema.sql` | Lệnh tạo bảng PostgreSQL |
| `database/schema.dbml` | Sơ đồ quan hệ để mở trong công cụ hỗ trợ DBML |
| `database/002_demo.sql` | Dữ liệu minh họa tùy chọn |
| `docs/TU_DIEN_DU_LIEU.md` | Bảng giải nghĩa tiếng Việt |
| `backend/src` | Kết nối PostgreSQL, tạo bảng và API |
| `frontend` | Trang tiếng Việt khởi đầu |
| `KE_HOACH_HE_THONG_PHONG_THU_DAN_SU.md` | Kế hoạch nghiệp vụ tổng thể |

## Chạy trên máy

Cần Node.js 24, PostgreSQL 14 trở lên và Python 3 nếu muốn tạo lại SQL/DBML. Tạo một cơ sở dữ liệu PostgreSQL trống tên `phong_thu_dan_su` bằng công cụ quản lý PostgreSQL của bạn. Có thể dùng cơ sở dữ liệu PostgreSQL do Supabase cung cấp nếu đơn vị đã chọn dịch vụ này.

1. Cài thư viện bằng `npm install`.
2. Sao chép `.env.example` thành `.env` và điền chuỗi kết nối PostgreSQL của môi trường phát triển vào `DATABASE_URL`. Không đưa tệp `.env` vào kho mã nguồn.
3. Chạy `npm run db:migrate` một lần trên cơ sở dữ liệu trống để tạo bảng. Lệnh này chưa có cơ chế quản lý phiên bản migration và sẽ báo lỗi nếu chạy lại trên các bảng đã tồn tại.
4. Nếu muốn xem dữ liệu mẫu, chạy `psql "$DATABASE_URL" -f database/002_demo.sql` trong phiên lệnh đã khai báo biến `DATABASE_URL`. Biến trong tệp `.env` không tự được nạp vào lệnh `psql`. Bạn cũng có thể mở tệp SQL trong công cụ quản lý PostgreSQL.
5. Chạy `npm start`, mở `http://localhost:3000`. Trang hiển thị danh mục tổ và điểm sơ tán. Dừng bằng Ctrl+C.

Khi chỉnh lược đồ trong `database/schema.py`, chạy `npm run db:generate` để tạo lại SQL, DBML và từ điển. Việc tạo lại tệp không thay đổi cơ sở dữ liệu đã chạy. Thay đổi trên cơ sở dữ liệu đang sử dụng cần migration mới.

## Mở sơ đồ

Mở `database/schema.dbml` bằng công cụ đọc DBML, chẳng hạn dbdiagram.io, để xem bảng và đường liên kết. Chỉ dùng lược đồ mẫu khi chưa thống nhất việc chia sẻ với dịch vụ bên ngoài. Có thể dùng công cụ cục bộ nếu đơn vị yêu cầu.

## Cách gọi API hiện có

| Phương thức | Đường dẫn | Ý nghĩa |
|---|---|---|
| GET | `/api/to-dan-pho` | Danh mục mã và tên tổ dân phố |
| GET | `/api/diem-so-tan` | Danh mục điểm sơ tán |

Server chỉ lắng nghe trên máy cục bộ ở giai đoạn này. API chưa phục vụ dữ liệu vận hành thật.

## Lộ trình 10 bước

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 1 | Phân tích báo cáo và xác định phạm vi | Đã có kế hoạch, cần chủ quản xác nhận |
| 2 | Lược đồ dữ liệu, sơ đồ và khung kết nối | Đã viết, cần kiểm thử với PostgreSQL |
| 3 | Hoàn thiện migration, dữ liệu mẫu và kiểm thử dữ liệu | Chưa làm |
| 4 | Tài khoản cán bộ và phân công theo vai trò | Chưa làm |
| 5 | Giao diện điều hành và bản đồ | Chưa làm |
| 6 | Tiếp nhận SOS, xác minh và phân công | Chưa làm |
| 7 | Soạn, duyệt, phát lệnh và xác nhận | Chưa làm |
| 8 | Điểm sơ tán, QR, tuyến và thông báo | Chưa làm |
| 9 | PWA, xử lý mất mạng và diễn tập | Chưa làm |
| 10 | Kiểm thử thực địa, hoàn thiện và bàn giao | Chưa làm |

Còn bước 3–10, cùng việc kiểm thử bước 2. Tiến độ phụ thuộc dữ liệu khảo sát và người phê duyệt. Không điền tên trường, sức chứa hay ranh giới giả vào dữ liệu chính thức.

## Seed 38 tổ minh họa

Trong pgAdmin, mở Query Tool của `phong_thu_dan_su`, mở `database/003_seed_38_to_minh_hoa.sql` rồi Execute. Kết quả truy vấn cuối là 38 mã TDP. Seed có thể chạy lại và giữ nguyên bản ghi đã có. Nếu đã nhập hai tổ MAU từ `002_demo.sql`, chúng vẫn xuất hiện riêng trong danh mục. Tên trong seed là minh họa, cần thay bằng danh mục địa phương đã xác nhận.

Theo dõi [tiến độ và bước tiếp theo](docs/TIEN_DO_VA_BUOC_TIEP_THEO.md).

## Bản diễn tập hiện tại

Xem [Hướng dẫn chạy và bàn giao](docs/HUONG_DAN_CHAY_VA_BAN_GIAO.md) và [tiến độ](docs/TIEN_DO_VA_BUOC_TIEP_THEO.md).

Với PostgreSQL cục bộ trống, dùng `npm run db:setup:dev`. Với cơ sở dữ liệu đã có, đối chiếu các tệp SQL đã chạy trước khi cập nhật. Kiểm tra trang và API bằng `npm test`.
