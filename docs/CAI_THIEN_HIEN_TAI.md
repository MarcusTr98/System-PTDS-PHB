# Cập nhật giao diện và nghiệp vụ

## Đã thay đổi

- Bỏ nhãn và luồng diễn tập khỏi giao diện. Sự kiện điều hành được mở và kết thúc trong trang tổng quan.
- Thống kê, cầu cứu, lệnh và lượt tại điểm gắn với sự kiện đang mở.
- Giữ lịch sử minh họa trong cơ sở dữ liệu và loại khỏi danh mục hiển thị.
- Thêm biểu mẫu điểm sơ tán, đội hỗ trợ và cán bộ. Thêm tìm kiếm tên tổ và cán bộ.
- Đổi phiên bản bộ nhớ đệm PWA để tải giao diện mới.

## Giới hạn hiện tại

Bản này chạy cục bộ để phát triển. Chưa có đăng nhập, xác định người thao tác thực tế hoặc kênh thông báo ngoài ứng dụng. Các vị trí và sức chứa chính thức chưa được cung cấp. Không sử dụng để điều hành tình huống thật.

## Kiểm tra

Đã chạy 012 và 013 trên PostgreSQL cục bộ. Có 38 tổ trong danh mục điều hành. Kiểm thử HTTP và API đọc thành công. Cần kiểm thử nghiệp vụ đầu cuối với dữ liệu được duyệt và trên điện thoại.

## Dữ liệu cần thêm

Xem [danh sách và biểu mẫu](DU_LIEU_CAN_CUNG_CAP.md).
