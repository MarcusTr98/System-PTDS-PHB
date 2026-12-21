# Dữ liệu cần cung cấp

## Ưu tiên 1 — Danh mục cán bộ

Điền [mẫu cán bộ](bieu_mau/can_bo.csv). Mỗi dòng là một vị trí cần xác nhận. Danh sách đang dự kiến 38 tổ trưởng, 38 người trực quân sự, một chỉ huy trưởng, một chỉ huy phó và một thư ký. Điều chỉnh số lượng chức danh theo quyết định thực tế.

- Họ tên và chức danh công tác.
- Mã tổ theo thứ tự 38 tên đã cung cấp. Để trống mã tổ với chức danh toàn phường.
- Liên hệ công vụ nếu đơn vị cho phép và có nhu cầu sử dụng.
- Người duyệt danh sách và ngày hiệu lực của phân công.

Không gửi mật khẩu, mã xác thực hoặc giấy tờ định danh qua cuộc trò chuyện. Việc cấp tài khoản thực tế cần quy trình riêng của đơn vị chủ quản. Ứng dụng hiện chưa có đăng nhập.

## Ưu tiên 2 — Điểm sơ tán

Điền [mẫu điểm sơ tán](bieu_mau/diem_so_tan.csv) với tên trường, địa chỉ, sức chứa đã xác nhận và tọa độ WGS84. Bổ sung người phụ trách theo danh mục cán bộ. Cần nguồn và ngày khảo sát. Có thể điều chỉnh số điểm theo thực tế.

## Ưu tiên 3 — Bản đồ

- Ranh giới 38 tổ ở dạng GeoJSON hoặc dữ liệu bản đồ được đơn vị quản lý cung cấp.
- Danh mục tủ cứu hộ và vị trí đã xác nhận.
- Tuyến sơ tán được khảo sát, điểm đến, tổ phục vụ, ngày duyệt và nguồn.
- Danh sách đoạn đường cần theo dõi cùng nguồn cập nhật.

## Ưu tiên 4 — Quy trình

- Ai được mở, duyệt và kết thúc sự kiện, lệnh.
- Các mức ưu tiên cầu cứu và thời hạn phản hồi.
- Danh sách đội hỗ trợ và thông tin liên hệ công vụ được phép sử dụng.
- Mẫu lệnh, báo cáo và quy trình cập nhật quân số.
- Kênh thông báo được phép sử dụng, người trực và phương án khi mất mạng.
- Đơn vị chủ quản, nơi lưu trữ, thời hạn lưu và quy trình bàn giao dữ liệu.

## Định dạng

Các tệp CSV dùng UTF-8, có thể mở bằng Excel hoặc Numbers. Mẫu CSV là biểu mẫu thu thập, chưa có chức năng nhập hàng loạt trong ứng dụng. Có thể điền từng danh mục qua giao diện hiện có.
