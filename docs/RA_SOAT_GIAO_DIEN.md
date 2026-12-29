# Rà soát giao diện Hệ thống phòng thủ dân sự phường Hồng Bàng

Phạm vi gồm 14 màn hình theo quyền khách, cán bộ địa bàn và Ban chỉ huy (BCH). Đối chiếu điều hướng, biểu mẫu, nguồn dữ liệu và bộ kiểm thử. Đây là đề xuất để duyệt, chưa di chuyển chức năng. Đã khôi phục bố cục nút trước đợt căn phải và bổ sung thẻ tin báo chí.

## Ưu tiên 1 — Rút ngắn đường gửi và nhận tin

| Màn hình | Vướng mắc | Đề xuất |
|---|---|---|
| Cổng thông tin | Tìm điểm sơ tán và xem thông báo đều xuất hiện ở lối tắt, thẻ giới thiệu rồi mới tới nội dung. Biểu mẫu báo tình trạng chen giữa các khối đọc tin. | Hiển thị ngay cảnh báo còn hiệu lực, rồi đến tin địa phương và danh bạ. Giữ gọi khẩn cấp và một lối tắt Báo tin. Bỏ các thẻ chỉ dẫn lặp. Phân biệt tin lưu trữ với cảnh báo của BCH. |
| Bản đồ | Chọn vị trí rồi báo tình trạng sẽ chuyển khách sang Cổng thông tin, cán bộ sang Công việc. Báo nguy cơ lại gửi ngay trên bản đồ. | Mở biểu mẫu tại chỗ. Chọn An toàn, Cần hỗ trợ hoặc Báo nguy cơ. Dùng chung vị trí, giữ riêng luồng xác minh nguy cơ. Có thể nhập mốc địa chỉ ngay khi GPS bị từ chối hoặc bản đồ chưa tải. Chỉ đính kèm vị trí khi người gửi đồng ý. |
| Tiếp nhận cầu cứu | Tin người dân hiện trên bản đồ, hàng đợi trực ban và danh sách xử lý. Dễ hiểu nhầm cần xử lý ba lần. | Bản đồ để tìm vị trí, tổng quan đếm tin chờ. Bấm vào tin mở đúng hồ sơ trong Tiếp nhận. Tách hàng chờ cứu người và xác minh nguy cơ. Giữ nhập hộ qua điện thoại. |
| Hồ sơ và công việc | Hồ sơ, đổi mật khẩu, thiết bị, báo hộ, lệnh và thông báo dùng chung trang. Chuông cũng dẫn về đây. | Mở mặc định việc cần làm. Tách Hồ sơ và bảo mật thành thẻ riêng. Chuông mở thẳng hộp tin. Báo hộ dùng lại biểu mẫu trên bản đồ và ghi rõ người gửi hộ. |

## Ưu tiên 2 — Một nơi chỉnh sửa cho từng loại dữ liệu

| Màn hình | Vướng mắc | Đề xuất |
|---|---|---|
| Cán bộ | Danh mục khác chứa cả điểm, tổ, đội, tủ, ghim và thông báo. | Chỉ giữ sơ đồ, hồ sơ, tài khoản và phân công. Chuyển nhập hàng loạt về màn hình chuyên môn, giữ nguyên quyền và định dạng CSV. |
| Cảnh báo và thông báo | Có thể quản lý thông báo qua danh mục ở Cán bộ. Danh mục chỉ thể hiện tên và nội dung, thiếu nguồn, phạm vi và thời gian như biểu mẫu cảnh báo. | Một nơi soạn, xem trước, phát và gỡ tin công khai. Tách khỏi chuông nội bộ. Thu gọn báo tham khảo, ưu tiên bản tin chính thức. |
| Tổ dân phố | Vừa có danh sách địa bàn vừa có danh mục quản trị. | Tra cứu, cập nhật và nhập danh sách tại Địa bàn. Mở bản đồ với tổ đã chọn. |
| Điểm sơ tán | Cổng, bản đồ và màn nghiệp vụ đều có danh sách nhưng phục vụ nhu cầu khác nhau. | Giữ tra cứu công khai và tìm gần tôi. Cập nhật sức chứa, lượt đến, đi và đối soát tại Điểm sơ tán. Dùng thống nhất tên này thay cho Điểm trú ẩn. |
| Tủ cứu hộ tại cầu | Có bảng tồn, bản đồ riêng và lớp tủ trên bản đồ chung. | Giữ bảng tồn, cập nhật và lịch sử tại Tủ cứu hộ. Xem vị trí mở bản đồ chung lọc đúng tủ. |
| Quản trị hệ thống | Kiểm tra sẵn sàng và sao lưu khác nghiệp vụ trực ban. | Giữ tách riêng. Không đưa nhật ký thao tác trở lại giao diện. |

## Ưu tiên 3 — Làm gọn các màn điều hành

| Màn hình | Đề xuất |
|---|---|
| Tổng quan | Giữ sự kiện hiện tại, tin cần xử lý, lệnh chờ và tình hình sơ tán. Số liệu dẫn sang danh sách đã lọc. Gộp số đếm trùng, thu gọn danh mục và giải thích. |
| Lệnh điều hành | Giữ soạn, duyệt, phát và theo dõi ở BCH. Tổ chỉ nhận và xác nhận kết quả trong Công việc. Không gộp phát lệnh với đăng tin công khai. |
| Báo cáo | Thống nhất tên Báo cáo ở menu và tiêu đề. Chọn sự kiện, phạm vi toàn phường hoặc một tổ, rà số liệu, xem trước rồi in hoặc tải. Phân biệt Excel thống kê với CSV dữ liệu gốc. |
| Đăng nhập | Giữ hai cách đăng nhập theo đối tượng. Dùng nhãn Cán bộ địa bàn và Ban chỉ huy. Chỉ hiện hướng dẫn bổ sung khi cần. |

## Quy ước đề xuất

- Mỗi khối có một hành động chính. Dùng nút viền cho hành động phụ, màu đỏ dành cho thao tác nguy hiểm hoặc khẩn cấp. Chờ duyệt từng vị trí nút.
- Rút “Đính kèm vị trí của tôi” thành “Gắn vị trí”, “Báo tình trạng tại vị trí của tôi” thành “Báo tại đây”, “Tải danh sách CSV” thành “Tải CSV”. Giữ rõ “Gửi yêu cầu hỗ trợ” ở bước xác nhận.
- Giữ thông tin khẩn cấp, trạng thái gửi, quyền riêng tư, dữ liệu giả định và thời điểm cập nhật luôn dễ thấy. Thu hướng dẫn dài vào mục Trợ giúp.
- Khi thay luồng, kiểm tra khách và cán bộ trên điện thoại, từ chối GPS, mất mạng, gửi lại không trùng, BCH nhận đúng một hồ sơ và có thể mở vị trí. Kiểm tra quyền riêng cho từng thao tác, kể cả đường dẫn trực tiếp.
