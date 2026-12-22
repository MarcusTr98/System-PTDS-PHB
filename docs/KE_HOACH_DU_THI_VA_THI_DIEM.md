# PTDS Hồng Bàng · Kế hoạch dự thi và thí điểm

Phạm vi chính là thông báo và nắm tình hình. Người dân báo an toàn hoặc cần hỗ trợ. Cán bộ tìm tin và cập nhật kết quả. Chỉ huy xem số người tại từng điểm và xuất báo cáo sự kiện. Không bắt buộc giao nhiệm vụ hay phát lệnh cho tin người dân.

## Nguyên tắc chi phí

- [ ] Dùng máy, điện thoại và mạng có sẵn. Giữ Node.js, PostgreSQL, Leaflet và PWA. Chạy kiểm thử tại máy. Không thuê máy chủ, mua tên miền, dùng dịch vụ yêu cầu thẻ, dùng thử có tự gia hạn hoặc phát sinh phí vượt hạn mức.
- [ ] Trình diễn trên máy cục bộ. Nếu cần điện thoại truy cập trực tiếp, thử trước đường kết nối HTTPS trên thiết bị thật. Nếu chưa có, dùng video quay sẵn kèm demo trực tiếp trên máy tính. Không mở máy phát triển ra Internet.
- [ ] Bản đồ nền trực tuyến hiện phụ thuộc mạng. Chuẩn bị lớp điểm, ranh giới được phép dùng và danh sách địa điểm có thể đọc khi thiếu bản đồ nền. Không tải hàng loạt ô bản đồ. Ghi nguồn và quyền sử dụng trong hồ sơ.
- [ ] Nếu thể lệ yêu cầu URL công khai, đánh giá riêng phương án miễn phí cho dữ liệu giả. Chỉ xem xét chi phí sau phê duyệt riêng. Thiếu hạ tầng phù hợp thì giữ phạm vi diễn tập.

## Chặng A · Bản dùng thử

- [x] Seed cục bộ 79 hồ sơ, 38 mốc tham khảo và 5 trường dự kiến. Chạy `npm run db:migrate` rồi `npm run db:seed:demo` trên cơ sở dữ liệu demo riêng. Dữ liệu này hiển thị trong danh mục ứng dụng. Chạy lại không ghi đè tên đã sửa.
- [x] Tìm theo mã tin, tổ, mốc, nội dung và lọc trạng thái trong Báo cáo sơ bộ. Xác nhận hoàn thành cho cả nhóm trong một tin. Tổng hợp CSV theo sự kiện, tính người theo từng tin và tách số đang trú ẩn.
- [ ] Tài khoản chỉ huy trưởng quản trị, sửa hồ sơ và nhập danh sách. Xác nhận quyền các vai trò khác.
- [ ] Kiểm thử nhận thông báo, tìm tin và xuất báo cáo trên điện thoại. Đối chiếu số liệu khi có nhiều tin từ cùng một nhóm người.
- [ ] Xác minh các điểm trú ẩn, tọa độ và sức chứa trước khi công bố.

## Chặng B · Diễn tập nội bộ trước khi dùng thật

Dự kiến 1–2 tuần sau bản thi, tùy thời gian phối hợp. Bắt đầu với một tổ, một trực ban, một người chỉ huy và một đội hỗ trợ. Dùng dữ liệu giả trong buổi diễn tập.

- [ ] Đơn vị xác nhận người phụ trách, phạm vi, ca trực, kênh chính thức, thời hạn xác nhận và cách chuyển cấp khi không có phản hồi.
- [ ] Kiểm tra dữ liệu bằng [mẫu cán bộ](bieu_mau/can_bo.csv), [mẫu đội hỗ trợ](bieu_mau/doi_ho_tro.csv) và [mẫu điểm sơ tán](bieu_mau/diem_so_tan.csv). Đánh dấu dữ liệu được phép công bố. Chỉ nhập dữ liệu thật vào môi trường đã được duyệt.
- [ ] Tách môi trường thi và thử nghiệm, bỏ tài khoản mẫu, cấp tài khoản cá nhân. Kiểm tra HTTPS, cấu hình Origin, phân quyền theo tổ, nhật ký, giới hạn gửi, thu hồi tài khoản và xử lý dữ liệu lưu trên thiết bị.
- [ ] Thống nhất dữ liệu được thu thập, người được xem, thời hạn lưu và cách xóa. Thử sao lưu, phục hồi, mất điện, mất mạng, đổi ca, gửi trùng, sự kiện đóng giữa lúc gửi và trực ban không phản hồi.
- [ ] Đối soát từng yêu cầu với sổ trực. Lưu biên bản, sửa và thử lại mọi lỗi làm mất tin, sai quyền hoặc sai trạng thái. Đơn vị quyết định có cho phép thử thực tế hay không.

## Chặng C · Nếu có thiên tai và đã được phép thí điểm

Chỉ dùng để một nhóm cán bộ đối chiếu, tổng hợp các việc đã nhận qua kênh chính thức. Chưa mở cổng nhận cầu cứu thật cho người dân trong đợt này. Không phụ thuộc vào ứng dụng để phát lệnh hoặc xác nhận cứu hộ.

- [ ] Trước ca, người phụ trách xác nhận hệ thống, kết nối, danh sách người trực và phương án dự phòng đang hoạt động. Nếu chưa đạt chặng B, không bắt đầu.
- [ ] Trong ca, dừng thử ngay nếu mất tin, lệch số liệu, không rõ người nhận, lộ dữ liệu hoặc làm chậm trực ban. Báo người phụ trách và đối soát theo sổ trực chính thức.
- [ ] Sau ca, tổng hợp số yêu cầu, sai lệch, thời gian thao tác và phản hồi cán bộ. Chỉ mở rộng phạm vi sau khi đơn vị đánh giá.

## Việc chưa đưa vào phạm vi

AI, ứng dụng di động riêng, camera, cảm biến, quản lý kho chuyên sâu, SMS trả phí và triển khai đồng loạt 38 tổ. Sau khi được duyệt mới lập đề xuất nâng cấp dựa trên số liệu thử nghiệm.
