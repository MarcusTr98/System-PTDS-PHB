# Kế hoạch hoàn thiện PTDS Hồng Bàng

Ưu tiên thông báo, tìm người báo cần hỗ trợ, theo dõi điểm trú ẩn và xuất báo cáo. Dùng máy và tài nguyên miễn phí hiện có. Chỉ xem xét dịch vụ trả phí sau khi được duyệt.

## Luồng dùng thử và việc cần xác nhận

1. Mở sự kiện. Người dân hoặc cán bộ đặt ghim, chọn tổ và gửi tin cần hỗ trợ. Kiểm tra ban chỉ huy và hai cán bộ đúng tổ, thử cả tin thiếu tổ và thiếu tọa độ. Ứng dụng kiểm tra tin mỗi 3 giây khi tab đang hiển thị. Đã tích hợp Web Push, cần nghiệm thu trên thiết bị thật.
2. Bấm thông báo để xem vị trí. Tại Tiếp nhận cầu cứu, bấm Tiếp nhận rồi Hoàn thành khi đã xử lý. Chỉ nhập tay cho tin nhận qua kênh khác. Tin nguy cơ cần xác minh trước khi công khai. Gỡ cảnh báo hết hiệu lực.
3. Thử lệnh theo cụm 14, 11 và 13 tổ. Đối chiếu danh sách nhận trước khi phát.
4. Tại Danh mục khác, cập nhật ảnh HTTPS, người phụ trách và lối vào từng trường. Xác minh hiện trạng, sức chứa, vị trí và lối đi với địa phương. Google Maps nhận tọa độ khi người dùng bấm chỉ đường. Khoảng cách trên web tính theo đường thẳng.
5. Ban chỉ huy ghi lượt đến, đi và nhu cầu. Người dân quét QR khi đến và khi rời điểm bằng cùng trình duyệt. Chỉ ghi tay những người chưa điểm danh bằng QR. Đối chiếu số thực tế, lưu báo cáo theo sự kiện và kiểm tra phiên bản, tác giả, thời gian.
6. Trước thí điểm, thử mất mạng trên thiết bị thật, kiểm tra quyền truy cập và kiểm tra cấp lại PIN khi thay cán bộ. Tiếp tục dùng tài nguyên miễn phí.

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

## Kiểm tra trên điện thoại thật

Dùng dữ liệu giả và một sự kiện diễn tập riêng. Tắt thông báo thử sau khi kết thúc.

1. Đăng nhập hai cán bộ cùng tổ trên hai máy, thêm một cán bộ tổ khác làm đối chứng. Kiểm tra đăng ký thông báo của từng máy, sau đó đóng tab.
2. Gửi một tin cần hỗ trợ có tọa độ. Ghi giờ gửi và giờ nhận của từng máy. Hai cán bộ đúng tổ và ban chỉ huy phải nhận được tin. Máy của tổ khác không được nhận. Mở thông báo để kiểm tra vị trí.
3. Chuyển sang chế độ máy bay sau khi tải biểu mẫu. Gửi một tin khác, ghi mã tra cứu và kiểm tra trạng thái chờ. Bật lại mạng, đối chiếu mã và xác nhận chỉ có một bản ghi.
4. Đối chiếu số người với sổ trực và báo cáo CSV. Ghi riêng lỗi thông báo nền, sai vị trí, tin trùng và thời gian chờ. Không dùng số liệu diễn tập làm dữ liệu thật.

## Trước khi thí điểm

- [ ] Đơn vị xác nhận [dữ liệu địa bàn](DU_LIEU_CAN_CUNG_CAP.md), quyền công bố, ca trực và đầu mối xử lý khi không có phản hồi.
- [ ] Tách dữ liệu trình diễn, kiểm tra kết nối HTTPS, quyền xem vị trí, thời hạn lưu dữ liệu và phương án dự phòng.
- [ ] Sau khi được phép, thử đối chiếu nội bộ song song với kênh chính thức. Dừng thử nếu mất tin, sai số, lộ dữ liệu hoặc làm chậm trực ban. Chưa mở tiếp nhận cầu cứu thật qua bản demo.
