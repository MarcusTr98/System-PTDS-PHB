# Kế hoạch hoàn thiện PTDS Hồng Bàng

Ưu tiên thông báo, tìm người báo cần hỗ trợ, theo dõi điểm trú ẩn và xuất báo cáo. Dùng máy và tài nguyên miễn phí hiện có. Chỉ xem xét dịch vụ trả phí sau khi được duyệt.

## Kết quả kiểm thử

Đã thử Chromium ở chiều rộng 1366 và 390 px, tải CSV của 7 danh mục, nhập lại danh sách đội, đăng nhập hai nhóm, khóa tài khoản, lọc bản đồ và đối chiếu tin thiếu tọa độ. Đã kiểm thử CRUD qua API, tạo database trống, nạp dữ liệu hai lần và đối chiếu bản khôi phục. Còn thử trên thiết bị thật.

## Thứ tự thực hiện

| Bước | Công việc | Điều kiện hoàn thành |
|---|---|---|
| 1 | Chạy [kịch bản dùng thử](HUONG_DAN_DO_AN.md) trên máy tính và điện thoại | Ghi lại thiết bị, trình duyệt và lỗi. Thử chạm để xem tên ghim, đổi tab, tải CSV, sửa và nhập lại trên cả 7 danh mục |
| 2 | Kiểm tra bản đồ nội bộ trên thiết bị thật | Ban chỉ huy thấy tin mới khi đang mở ứng dụng, lọc theo tổ và trạng thái, mở được vị trí nếu có. Tin thiếu tọa độ vẫn hiện trong danh sách |
| 3 | Chốt quy tắc đếm người và hoàn thiện báo cáo | Gửi lại cùng một tin không tăng số đếm. Phân biệt tin và người, hoàn thành và an toàn. Số tại điểm bằng lượt đến trừ lượt đi. CSV khớp giao diện theo từng sự kiện |
| 4 | Kiểm tra phân quyền và nhật ký trước khi nhập dữ liệu thật | Người chưa đăng nhập không mở được API nội bộ. Tài khoản ngừng hoạt động mất quyền. Truy được người sửa, xóa, nhập và xuất. Số điện thoại tự khai chỉ dùng cho demo |
| 5 | Thử mất mạng và khôi phục | Phân biệt tin chờ với tin đã lưu. Không gửi nhầm sang sự kiện mới. Thử khôi phục bản sao trên cơ sở dữ liệu riêng và đối chiếu kết quả |
| 6 | Diễn tập một tổ với dữ liệu giả | Đối soát từng tin, số người và lượt tại điểm với sổ trực. Ghi thời gian xử lý và lỗi, thử lại các tình huống sai lệch |

## Trước khi thí điểm

- [ ] Đơn vị xác nhận [dữ liệu địa bàn](DU_LIEU_CAN_CUNG_CAP.md), quyền công bố, ca trực và đầu mối xử lý khi không có phản hồi.
- [ ] Tách dữ liệu trình diễn, kiểm tra kết nối HTTPS, quyền xem vị trí, thời hạn lưu dữ liệu và phương án dự phòng.
- [ ] Sau khi được phép, thử đối chiếu nội bộ song song với kênh chính thức. Dừng thử nếu mất tin, sai số, lộ dữ liệu hoặc làm chậm trực ban. Chưa mở tiếp nhận cầu cứu thật qua bản demo.
