# Rà soát trải nghiệm hiện tại

## Kết luận
Bản hiện tại là nguyên mẫu cục bộ. Trang Guest và hồ sơ mẫu đã được ghép vào ứng dụng, nhưng luồng trình diễn chưa hoàn chỉnh.

## Các điểm cần sửa

| Ưu tiên | Phát hiện | Hướng xử lý |
|---|---|---|
| Cao | Form tài khoản và mật khẩu mẫu không quyết định hồ sơ được chọn. Nút đăng nhập mẫu chỉ chuyển giao diện. | Ghi rõ chế độ xem trước và tách yêu cầu đăng nhập thực tế thành hạng mục riêng. |
| Cao | Các vai trò mẫu cùng mở trang tổng quan. Chưa có trang công việc riêng cho tổ trưởng. | Thiết kế trang theo vai trò với nội dung và hành động phù hợp. |
| Cao | Guest chỉ xem được danh sách tên tổ. Thông báo và điểm sơ tán vẫn là nội dung chờ. | Xác định danh mục công khai và bổ sung dữ liệu được duyệt. |
| Vừa | Tên 38 tổ được chép vào JavaScript và SQL. Hai danh sách có thể lệch nhau. | Dùng một nguồn dữ liệu danh mục cho phần hiển thị. |
| Vừa | Trang Guest ẩn menu nhưng vẫn dùng cùng bố cục sidebar và thanh trạng thái. | Tạo bố cục trang thông tin công khai riêng cho máy tính và điện thoại. |
| Vừa | Kiểm thử hiện chỉ kiểm tra phản hồi HTTP. | Bổ sung kiểm thử trình duyệt cho Home, mở hồ sơ mẫu, trở về Guest và bố cục điện thoại. |
| Vừa | Tài liệu tiến độ còn nhiều mô tả từ giai đoạn diễn tập. | Tách lịch sử và trạng thái hiện tại thành các mục rõ ràng. |

## Dữ liệu còn thiếu
- Nội dung giới thiệu và thông báo công khai đã duyệt.
- Danh sách điểm sơ tán, địa chỉ, tọa độ và thời điểm cập nhật.
- Kênh liên hệ chính thức của phường.
- Danh sách cán bộ, chức danh, tổ phụ trách và quy trình cấp tài khoản của đơn vị.

## Giới hạn rà soát
Đây là rà soát cấu trúc và trải nghiệm sử dụng qua mã nguồn. Chưa thực hiện nghiệm thu trên điện thoại hoặc kiểm thử đầy đủ các luồng nghiệp vụ.
