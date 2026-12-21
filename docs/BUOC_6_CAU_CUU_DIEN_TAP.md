# Bước 6 — Cầu cứu diễn tập

Chạy tệp `database/007_dien_tap_cau_cuu.sql` trong Query Tool nếu dựng môi trường mới. Máy phát triển hiện tại đã chạy tệp này.

Dừng ứng dụng bằng Ctrl + C rồi chạy `npm start`. Mở http://localhost:3000 và tìm phần Tiếp nhận cầu cứu thử.

Chọn tổ, số người, nhập nội dung diễn tập rồi gửi. Trong danh sách xử lý, lần lượt bấm Xác minh, chọn đội và bấm Phân công, sau đó Kết thúc.

Luồng hiện chỉ dùng cho diễn tập cục bộ. Chưa có đăng nhập cán bộ, thông báo khẩn, tiếp nhận vị trí hay vận hành trực 24/7. Không dùng trang này để gửi cầu cứu thật.

Đã kiểm thử gửi tin và chuyển qua ba trạng thái trên PostgreSQL cục bộ. Nhật ký diễn tập có một tin kiểm thử đã kết thúc. Khi có chức năng đăng nhập, cần gắn người thao tác thực tế cho nhật ký. Hiện nhật ký dùng cán bộ trực ban minh họa.

Bước tiếp theo là phát lệnh và xác nhận của tổ dân phố.
