# Hướng dẫn chạy và bàn giao bản diễn tập

## Chạy trên Mac

1. Mở thư mục dự án trong VS Code. Mở Terminal.
2. Chạy `npm install`.
3. Dùng tệp `.env` chứa chuỗi kết nối PostgreSQL của máy phát triển, theo mẫu `.env.example`.
4. Nếu là cơ sở dữ liệu cục bộ hoàn toàn mới, chạy `npm run db:setup:dev`. Lệnh tạo bảng và dữ liệu minh họa. Nếu đã có bảng, lệnh dừng lại.
5. Chạy `npm start` và mở http://localhost:3000.
6. Chạy `npm test` để kiểm tra trang và các API đọc dữ liệu.

## Máy đã có dữ liệu

Máy phát triển hiện tại đã chạy tới tệp 010. Không cần chạy lại 001. Với máy có dữ liệu từ trước, đối chiếu tệp đã chạy và chạy các tệp SQL còn thiếu theo thứ tự số trong Query Tool. Tệp 002 là mẫu cũ tùy chọn. Tệp 006 dùng để đọc kết quả kiểm tra.

## Các chức năng diễn tập

- Tổng quan địa bàn, các lớp bản đồ và số liệu theo sự kiện diễn tập.
- Danh mục vai trò và thêm phân công cán bộ minh họa.
- Gửi, xác minh, phân công và kết thúc tin cầu cứu diễn tập.
- Soạn, duyệt, phát, xác nhận, báo cáo và đóng lệnh diễn tập.
- Ghi lượt đến/đi, nhu cầu tại điểm, tạo QR và thông báo trong ứng dụng.
- PWA có vỏ trang ngoại tuyến và hàng đợi tin cầu cứu diễn tập. Khi kết nối lại hoặc mở ứng dụng, trang thử gửi lại. Tin đang chờ chưa được tiếp nhận.

## Mã QR

Mã QR trỏ đến địa chỉ ứng dụng kèm mã điểm. Mặc định dùng localhost nên điện thoại khác chưa mở được. Địa chỉ triển khai cần được đơn vị chủ quản cung cấp qua `APP_PUBLIC_URL`. Chỉ phát hành QR sau khi địa chỉ và điểm thực địa được xác nhận.

## Phạm vi kiểm thử

Đã kiểm tra cú pháp JavaScript, chạy migration 009 cục bộ, kiểm tra HTTP, API đọc, tạo QR và ghi lượt đến/đi. Đã mở giao diện thử để xác nhận dữ liệu hiển thị. `npm test` kiểm tra HTTP và API đọc. Chưa kiểm thử cài PWA trên nhiều thiết bị hoặc mất mạng thực địa.

## Phần cần hoàn thiện trước vận hành thật

- Tích hợp tài khoản cán bộ và xác định người thao tác thực tế. Hiện vai trò và nhật ký sử dụng cán bộ minh họa.
- Xác nhận quy trình duyệt, phạm vi phân công, nguồn ranh giới, tọa độ và sức chứa chính thức.
- Thông báo hiện nằm trong ứng dụng. Email, Web Push, Zalo và các kênh bên ngoài chưa được tích hợp.
- Xây dựng quy trình trực, đối soát dữ liệu, thử tải, sao lưu và khôi phục cùng đơn vị chủ quản.
- Tách môi trường diễn tập và vận hành, kiểm thử đầu cuối trên điện thoại, mạng yếu và khi mất điện.

Không dùng bản phát triển này để tiếp nhận cầu cứu thực tế.


## Giao diện và danh mục mới

Giao diện máy tính có thanh điều hướng bên trái. Trên điện thoại, thanh điều hướng nhanh nằm dưới cùng và menu mở các mục còn lại.

Tệp `010_danh_muc_38_to_va_phan_cong.sql` cập nhật tên 38 tổ theo danh sách người dùng cung cấp, tạo 38 vị trí trực quân sự minh họa và vị trí thư ký minh họa. Mã TDP-01 đến TDP-38 theo thứ tự danh sách. Tệp giữ các tên tổ đã được chỉnh riêng. Chạy `011_kiem_tra_danh_muc_to.sql` để xem kết quả.

Danh mục cán bộ là vị trí công tác minh họa. Chưa có chức năng đăng nhập hay tài khoản truy cập thực tế. Các chức danh chỉ huy trưởng và chỉ huy phó đã có trong seed 005. Cần danh sách cán bộ và quy trình quản lý tài khoản được chủ quản xác nhận trước khi triển khai đăng nhập.

Sau khi cập nhật mã nguồn, chạy `npm install`, `npm test`, rồi `npm start`. Nếu trang còn giao diện cũ, tải lại trang. PWA đã đổi phiên bản bộ nhớ đệm.
