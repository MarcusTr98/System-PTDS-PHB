# Hướng dẫn đồ án

## Phạm vi

Ứng dụng phát triển cục bộ minh họa việc tổng hợp thông tin phòng thủ dân sự. Màn hình công việc theo vai trò dùng chung dữ liệu phát triển. Bản hiện tại chưa có tài khoản cán bộ thực tế, dữ liệu khảo sát đầy đủ hoặc nghiệm thu vận hành. Không sử dụng để tiếp nhận cầu cứu thật.

## Kiến trúc

```mermaid
flowchart LR
  UI["Web / PWA"] --> API["Node.js HTTP API"]
  API --> DB["PostgreSQL"]
  UI --> IDB["IndexedDB: tin chờ"]
  UI --> MAP["Leaflet / bản đồ nền"]
  API --> FILE["Tệp giao diện"]
```

Frontend dùng HTML, CSS và JavaScript. Backend chia theo nhóm nghiệp vụ trong `backend/src`. PostgreSQL lưu danh mục và bản ghi theo sự kiện. Service worker lưu vỏ ứng dụng. Khi mất mạng, tin cầu cứu được lưu trên thiết bị và thử gửi lại khi ứng dụng mở và có mạng. Trạng thái chờ chưa xác nhận tiếp nhận.

## Vai trò xem trước

Mở **Công việc theo vai trò** và chọn nhóm công việc. Các liên kết mở danh sách nghiệp vụ dùng chung của môi trường phát triển. Mở **Cổng thông tin** để xem danh mục công khai.

## Chạy trên máy mới

1. Cài Node.js 24 và PostgreSQL 14 trở lên.
2. Chạy `npm install`.
3. Tạo `.env` theo `.env.example`, trỏ đến cơ sở dữ liệu PostgreSQL cục bộ dành riêng cho đồ án.
4. Với cơ sở dữ liệu trống, chạy `npm run db:setup:dev`.
5. Chạy `npm test`, sau đó `npm start` và mở http://localhost:3000.

Nếu đã có dữ liệu, đối chiếu lịch sử SQL và hướng dẫn trong README trước khi cập nhật. Lệnh khởi tạo dành cho cơ sở dữ liệu trống.

## API hiện có

| Phương thức | Đường dẫn | Nội dung |
|---|---|---|
| GET | /api/tong-quan | Danh mục và dữ liệu bản đồ |
| GET | /api/to-dan-pho | Danh mục tổ |
| GET | /api/su-kien/hien-tai | Sự kiện đang mở |
| POST | /api/su-kien/hien-tai | Mở sự kiện với name, type |
| POST | /api/su-kien/ket-thuc | Kết thúc sự kiện |
| GET, POST | /api/dieu-hanh/cau-cuu | Danh sách hoặc ghi nhận tin |
| POST | /api/dieu-hanh/cau-cuu/:id | Cập nhật trạng thái |
| GET, POST | /api/dieu-hanh/lenh | Danh sách hoặc tạo bản nháp |
| POST | /api/dieu-hanh/lenh/:id | Cập nhật vòng đời lệnh |
| GET | /api/dieu-hanh/diem | Tổng hợp tại điểm |
| POST | /api/dieu-hanh/diem/:code/luot | Ghi lượt |
| POST | /api/dieu-hanh/diem/:code/nhu-cau | Ghi nhu cầu |
| GET | /api/dieu-hanh/thong-bao | Hộp thông báo |

## Dữ liệu địa bàn

Sau khi khởi tạo cơ sở dữ liệu trống, nhập danh mục TDP đã được xác nhận. Các tệp SQL hiện tại không tự tạo danh mục tổ minh họa.

## Kịch bản bảo vệ 5–10 phút

Dùng cơ sở dữ liệu phát triển riêng. Mọi tên và số liệu dưới đây đều giả lập.

1. Mở cổng thông tin, tra cứu danh mục và chọn nhóm công việc.
2. Mở tổng quan, giới thiệu bản đồ và trạng thái sự kiện.
3. Tạo sự kiện tên **DEMO – Mưa lớn**, loại **Mô phỏng**.
4. Ghi một tin mẫu tại một tổ, chuyển lần lượt qua các trạng thái. Tạo đội mẫu nếu danh sách trống.
5. Tạo một lệnh mẫu, duyệt, phát, xác nhận và ghi báo cáo cho tổ nhận, sau đó đóng lệnh.
6. Thêm điểm **DEMO-01**, tên **Điểm mẫu**, sức chứa 100. Ghi một lượt 12 người đến và một lượt 2 người đi, kiểm tra tổng 10.
7. Trình bày danh sách tin chờ và giới hạn đồng bộ. Chỉ thử mất mạng trên thiết bị đã tải ứng dụng trước.
8. Kết thúc sự kiện và trình bày kết quả kiểm thử.

## Kiểm thử nghiệp vụ tự động

Tạo PostgreSQL cục bộ riêng có tên kết thúc bằng `_test`, khởi tạo bằng `npm run db:setup:dev` khi trỏ `DATABASE_URL` đến cơ sở dữ liệu đó. Chạy `TEST_DATABASE_URL` trỏ đến cùng cơ sở dữ liệu khi gọi `npm run test:business`. Bài thử tạo bản ghi DEMO, mở và kết thúc sự kiện. Các bản ghi được giữ trong cơ sở dữ liệu kiểm thử để đối chiếu. Không chạy đồng thời với phiên phát triển trên cùng cơ sở dữ liệu.

## Phiếu kiểm thử trình duyệt

- [ ] Chọn nhóm công việc và mở cổng thông tin.
- [ ] Chuyển trang bằng menu máy tính và điện thoại.
- [ ] Lọc tin theo trạng thái, tổ và ngày.
- [ ] Kiểm tra số liệu biểu đồ sau khi cập nhật tin.
- [ ] Kiểm tra lượt đến, đi và trường hợp vượt sức chứa.
- [ ] Kiểm tra tin chờ khi mất mạng và sau khi có mạng.
- [ ] Kiểm tra trường hợp sự kiện kết thúc khi còn tin chờ.
- [ ] Ghi thiết bị, trình duyệt, ngày thử và kết quả vào báo cáo.

## Dữ liệu cần xác nhận

Tên và ranh giới địa bàn, danh mục điểm, sức chứa, thời điểm khảo sát, vai trò công tác và nội dung công khai cần được đơn vị cung cấp xác nhận. Dùng biểu mẫu trong `docs/bieu_mau` khi thu thập. Không nhập dữ liệu cá nhân thật vào bộ trình diễn.

## Thông báo công khai và bản đồ chung

Bản đồ dùng chung cho cổng thông tin và không gian cán bộ. Bản đồ hiển thị các vị trí có tọa độ trong danh mục phát triển. Cần xác nhận dữ liệu trước khi dùng thực tế.

Bản mới có bảng `public_notices`. Với cơ sở dữ liệu đã tồn tại, chạy tệp `database/014_thong_bao_cong_khai.sql` trên cơ sở dữ liệu phát triển trước khi mở ứng dụng. Cơ sở dữ liệu mới được tạo bảng qua `npm run db:setup:dev`.

API `GET /api/thong-bao-cong-khai` đọc thông báo đã công bố. Biểu mẫu trong trang Thông báo ghi nội dung công khai qua `POST` của cùng đường dẫn. Bản dev chưa có quy trình duyệt công bố.

## Ghim và vẽ trên bản đồ

Với cơ sở dữ liệu hiện có, chạy `database/015_doi_tuong_ban_do.sql` sau tệp 014. Khi khởi tạo cơ sở dữ liệu trống bằng `npm run db:setup:dev`, bảng được tạo trong quá trình khởi tạo.

1. Chọn góc nhìn Ban chỉ huy hoặc Cán bộ tác nghiệp và mở Bản đồ chung.
2. Bấm **Ghim điểm** rồi chọn vị trí. Với đường, bấm **Vẽ đường** rồi chọn lần lượt ít nhất hai đỉnh.
3. Nhập tên và lưu. Dùng **Lùi một điểm** hoặc **Hủy** khi cần.
4. Bấm **Công khai** để hiển thị đối tượng cho người dân. Có thể ẩn công khai hoặc xóa trong danh sách.
5. Bật hoặc tắt lớp **Ghim và đường** để xem dữ liệu.

Đường nối các đỉnh được chọn bằng đoạn thẳng. Ứng dụng chưa tự tính đường đi theo mạng lưới giao thông. Các đường dùng cho hướng dẫn thực tế cần được khảo sát và xác nhận.

## Biểu tượng và báo cáo sơ bộ

Trên cơ sở dữ liệu hiện có, chạy `database/016_bieu_tuong_ban_do.sql` sau tệp 015. Khi ghim, chọn biểu tượng ghim, hình người hoặc lá cờ rồi lưu. Các điểm cũ mặc định dùng biểu tượng ghim.

Các tab trên bản đồ mở Cầu cứu, Điểm sơ tán, Địa bàn và Báo cáo trong cùng khu vực làm việc. Báo cáo sơ bộ cho phép chọn sự kiện đang mở hoặc đã kết thúc, xem số người đến và đi theo điểm, số tin cầu cứu theo trạng thái và xuất CSV. Các số liệu được tổng hợp từ lượt đã ghi nhận.

Các danh mục có nút xuất CSV cạnh biểu mẫu. Nút nhập CSV và tải mẫu nằm trong mục Nhập từ tệp CSV.
