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

## Chạy và trình diễn

Xem [cài đặt, tài khoản, cập nhật và sao lưu](../README.md). Dùng cơ sở dữ liệu demo riêng đã chạy `npm run db:seed:demo`. Mở hai phiên trình duyệt riêng cho người dân và Ban chỉ huy.

1. Ban chỉ huy tạo sự kiện **DEMO – Mưa lớn**, đăng thông báo công khai.
2. Người dân xem thông báo, gửi một tin an toàn cho 5 người và một tin cần hỗ trợ cho 3 người. Giữ mã tin.
3. Ban chỉ huy chọn sự kiện ở **Báo cáo sơ bộ**, tìm theo mã hoặc tên tổ. Xác nhận hoàn thành tin 3 người. Kiểm tra còn 0 người chờ, 3 người đã hỗ trợ và 5 người tự báo an toàn.
4. Xem bản đồ, bật tắt lớp tổ dân phố, điểm sơ tán và tủ cứu hộ. Tải danh sách CSV của từng lớp. Ghi 12 lượt đến và 2 lượt đi tại một điểm trống còn đủ chỗ, đối chiếu số đang ở là 10.
5. Xuất báo cáo, kết thúc sự kiện và mở lại báo cáo lịch sử. Không cộng số đang trú ẩn vào tổng số người báo trạng thái.

Mã QR điểm sơ tán dùng địa chỉ ứng dụng. Nếu địa chỉ là localhost, điện thoại khác không truy cập được. Kiểm tra cấu hình APP_PUBLIC_URL và đường kết nối trước khi thử trên thiết bị khác.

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
| GET, POST | /api/cong-dan/trang-thai | Kiểm tra sự kiện và báo tình trạng |
| POST | /api/dieu-hanh/trang-thai/:id | Xác nhận hoàn thành hỗ trợ |
| GET | /api/bao-cao/so-bo?incident=… | Báo cáo theo sự kiện |
| GET, POST, PATCH, DELETE | /api/admin/catalog | Quản lý danh mục và nhập theo lô |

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
- [ ] Thử quyền truy cập bằng tài khoản chỉ huy, số điện thoại mẫu và trình duyệt chưa đăng nhập.
- [ ] Nhập lại CSV có dấu tiếng Việt, dấu phẩy và ô trống. Thử một dòng sai và kiểm tra toàn bộ tệp được hoàn tác.
