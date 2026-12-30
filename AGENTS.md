# Chỉ dẫn frontend · Hệ thống phòng thủ dân sự phường Hồng Bàng

Áp dụng khi thay đổi giao diện trong dự án. Dùng lại biến CSS trong frontend/src/styles/theme.css, base.css và frontend/src/interface.css. Ưu tiên component Vue dùng chung. Giữ nhận diện do đơn vị cấu hình.

## Màu và chữ

- Nền thẻ trắng, viền #D4E5EE, chữ chính #153B54, chữ phụ #415E72. Hành động chính dùng #00766E, điều hướng dùng #0968AD. Dữ liệu cần đối chiếu dùng --data-color (#075F79) trên nền sáng. Dùng --danger (#A51D30) cho xóa hoặc khẩn cấp, vàng nâu cho cảnh báo. Không dựa vào màu đơn thuần, luôn có nhãn hoặc biểu tượng kèm theo.
- Dùng font hệ thống. Tiêu đề trang 24–28 px, tiêu đề khối 18–20 px, nội dung 15–16 px, chú thích 13–14 px. Giãn dòng nội dung 1,5–1,6. Nhãn nút 14–16 px, độ đậm 600. Ô nhập trên điện thoại ưu tiên 16 px.
- Trong lệnh, xác nhận và thông báo có dữ liệu cụ thể, dùng strong.data-value ở chính giá trị tên người, tài khoản, số điện thoại, tổ dân phố, địa điểm, sự kiện, số lượng quan trọng. Không tô cả câu. Với ask, truyền mảng xen kẽ chữ thường và giá trị, ví dụ ask(['Xóa ', name, '?']). Dùng nội suy Vue hoặc textContent, không đưa dữ liệu vào HTML thô. Không tự đoán danh tính từ văn bản tự do. Dùng tel: cho số có thể gọi và chỉ hiển thị liên hệ đúng quyền.
- Mục tiêu tương phản 4,5:1 cho chữ thường, 3:1 cho chữ lớn và thành phần điều khiển. Đảm bảo có chỉ báo focus bàn phím.

## Bố cục và tương tác

- Theo lưới 4 px. Khoảng cách giữa biểu tượng và chữ 4–8 px, giữa nút 8 px, giữa trường 12–16 px, giữa khối 16–24 px. Đệm thẻ 12–16 px trên điện thoại, 16–24 px trên máy tính. Bo góc nút 8 px và thẻ 12 px. Biểu tượng hành động 16–20 px, biểu tượng đối tượng bản đồ 24–32 px.
- Nút và vùng chạm chính tối thiểu 44 × 44 px. Mỗi nhóm có một hành động chính, nút phụ viền nhẹ, nút xóa tách rõ. Nhãn bắt đầu bằng động từ. Không tự căn phải đồng loạt. Cho phép xuống dòng, không cắt chữ tiếng Việt.
- Dùng nút chọn, radio, checkbox và danh sách cho lựa chọn hữu hạn. Dùng ghim bản đồ cho vị trí, để nhập tọa độ trong phần nâng cao. Giữ nhập tay cho thông tin tự do và số chính xác. Không chọn sẵn kết quả cứu hộ, trạng thái an toàn hoặc công khai thay người dùng.
- Thêm ở tiêu đề danh sách, sửa và xóa ngay trên thẻ. Mở hộp thoại đúng bản ghi theo ID hoặc mã ổn định. Hỗ trợ Esc, hủy, focus rõ ràng và phản hồi lỗi. Xóa luôn xác nhận kèm tên bản ghi. Tách nhập xuất CSV khỏi biểu mẫu nhanh.
- Cổng thông tin ưu tiên đọc tin, gọi khẩn cấp và lối tắt. Báo tin và định vị tại Bản đồ. Đối tượng bản đồ nằm cuối trang, 6 mục mỗi trang, biểu tượng trước tên và nút xem. Phân trang danh sách không ẩn ghim trên bản đồ.
- Tiếp nhận cầu cứu tập trung vào tin, vị trí, nguy cơ, liên hệ và kết quả. Không buộc chọn đội. Tủ cứu hộ dùng chung thẻ và bản đồ nhúng giữa cán bộ và BCH, chỉ người có quyền được thay đổi dữ liệu.
- Quản trị hệ thống và Công việc và hồ sơ ở menu tài khoản góc trên. Không lặp ở thanh bên. Ẩn nhật ký thao tác khỏi giao diện, giữ ghi nhận máy chủ.

## Kiểm tra trước khi bàn giao

Kiểm tra 320, 390, 768, 1024 và 1440 px, bàn phím, cuộn dọc, hộp thoại và trạng thái mất mạng. Thử khách, cán bộ, BCH. Không để cuộn ngang cả trang. Xác minh API thực thi quyền độc lập với việc ẩn nút. Chạy lint, build, npm test, kiểm thử vai trò và trình duyệt trên cơ sở dữ liệu thử nghiệm riêng. Không dùng dữ liệu thật để thử xóa hay phát cảnh báo.

## Quy tắc thẻ và phân trang

- Thẻ và tiêu đề dùng một khối thống nhất. Không kẻ vệt màu đậm ở cạnh, kể cả bằng bóng đổ hay phần tử giả. Dùng chữ, nhãn trạng thái và viền mảnh đồng đều để phân biệt mức độ.
- Đặt thanh phân trang ngay dưới danh sách. Phân trang gọn theo mẫu « 1 2 3 ». Dùng PageNumbers, hiển thị tối đa ba số gần trang hiện tại, đánh dấu aria-current, đặt tên truy cập cho hai nút chuyển trang và ẩn thanh khi chỉ có một trang. Giữ vùng chạm 44 px, giữ dữ liệu nhập khi lật trang và đưa về trang đầu khi đổi bộ lọc.
- Nút thông tin ⓘ nằm ở góc trên bên phải của khối tương ứng, chừa khoảng trống để không che tiêu đề và nút khác.
- Căn giữa hộp thoại theo khung nhìn, cho cuộn bên trong khi nội dung dài. Giữ một nút đóng ở đầu hộp thoại và hỗ trợ Esc.

## Màu nút theo chức năng

Dùng thuộc tính data-tone cho cả nút Vue, nút tạo bằng JavaScript và liên kết dạng nút. Một chức năng dùng cùng màu ở mọi màn, nền đơn sắc, không gradient hoặc bóng đậm.

| data-tone | Nền | Chữ | Ví dụ |
|---|---|---|---|
| primary | #00766E | #FFFFFF | Lưu, xác nhận, tiếp nhận, hoàn thành |
| navigate | #0968AD | #FFFFFF | Xem, liên hệ, bản đồ, chỉ đường |
| edit | #FFF4D6 | #855500 | Sửa, điều chỉnh thông tin |
| danger | #A51D30 | #FFFFFF | Xóa, thu hồi, gỡ cảnh báo |
| export | #6941A5 | #FFFFFF | Tải CSV, Word, Excel, PDF, in |
| secondary | #EFF8F8 | #006861 | Làm mới, lọc, chọn tất cả |
| neutral | #F1F5F9 | #475569 | Hủy, đóng, quay lại, bỏ qua |
| disabled | #E2E8F0 | #94A3B8 | Nút vô hiệu hóa, không phản ứng khi rê chuột |

- Rê chuột làm tối 8–10%, nhấn làm tối 15%. Đang chọn dùng màu chính và chữ trắng. Focus bàn phím có viền xanh. Khi xử lý dùng trạng thái busy của UiButton, hiện chỉ báo và ngăn bấm lặp.
- Cùng nhóm căn đều chiều cao. Trên điện thoại ưu tiên hai nút một hàng nếu đủ chỗ. Biểu tượng 16–20 px trên web và 18–20 px trên điện thoại.

## Nhập liệu trên mobile và web

- Ưu tiên mở rộng UiInput và các component dùng chung. Giữ nhãn luôn thấy và liên kết đúng trường. Placeholder là ví dụ. Dùng ô có viền, dấu chọn, focus rõ, vùng chạm 44 × 44 px, chữ nhập 16 px trên mobile. Cho phép bấm cả nhãn radio và checkbox.
- Chọn type, inputmode, enterkeyhint và autocomplete đúng dữ liệu. Chỉ gợi ý thông tin của chính người nhập. Báo hộ, vị trí gặp nạn và hồ sơ người khác không điền từ hồ sơ cá nhân. Không lưu mật khẩu, PIN, OTP vào bộ nhớ ứng dụng. Dùng một input thực cho mã, cho dán mã và không tự gửi.
- Dùng kiểm tra chung trong services/validation.js. Báo lỗi tại trường sau khi rời ô hoặc gửi, cập nhật khi sửa. Liên kết aria-describedby, aria-invalid, mở phần thu gọn và focus lỗi đầu khi gửi. Giữ dữ liệu. Dành hộp thoại xác nhận cho thao tác nghiệp vụ. Giữ kiểm tra độc lập ở máy chủ.
- Cho tìm tổ không dấu theo tên hoặc mã và lưu lựa chọn theo ID. Không tự chọn kết quả đầu tiên. Dùng stepper kèm nhập tay cho số lượng. Giữ bộ lọc và dữ liệu trong phiên khi có thể, không tự lưu biểu mẫu nhạy cảm. Hỗ trợ xóa nhanh từ khóa, trạng thái tải, trống, lỗi, mất mạng và gửi lại.
- Chỉ dùng bảng trượt dưới cho công cụ ngắn như lớp bản đồ trên mobile. Hỗ trợ Esc, đóng, trả focus. Hộp thoại nghiệp vụ vẫn căn giữa. Đảm bảo bàn phím ảo không che trường đang nhập, hỗ trợ giảm chuyển động.
- Kiểm tra thêm 360 px, zoom 200%, cảm ứng, bàn phím, dán mã, trình duyệt Chromium, Firefox, WebKit và thiết bị thật khi có. Phân biệt kết quả mô phỏng và thiết bị thật. Không phát cảnh báo hay gọi thử số khẩn cấp.

## Giao diện điện thoại theo vai trò

- Giới hạn bố cục điện thoại ở chiều rộng tối đa 768 px. Khi đổi kích thước, giữ dữ liệu, bộ lọc và bản nháp. Kiểm tra lại màn laptop ở 1024 và 1440 px. Dùng useMobile khi cần thay đổi hành vi và CSS media query khi chỉ thay đổi trình bày.
- Mọi ô tìm kiếm trên web và mobile dùng UiSearchInput, kính lúp Lucide Search bên trái, nút xóa nhanh bên phải và nhãn truy cập rõ. Không lặp kính lúp bên ngoài ô. Trên điện thoại giữ ô cao ít nhất 48 px, chữ 16 px. Tìm tin bản đồ chiếm một dòng, trạng thái và cập nhật ở dòng tiếp.
- Người dân cần thấy định vị và báo tin sát bản đồ. Giữ nút gửi trong vùng nhìn thấy, chừa đệm cuộn để không che trường cuối hoặc lỗi nhập. Không tự xin vị trí. Chỉ sắp xếp theo khoảng cách khi đã có vị trí, không coi điểm gần nhất là điểm còn chỗ.
- Cán bộ ưu tiên Công việc và Hộp tin trước hồ sơ, tách cài đặt khỏi tin. Tra cứu địa bàn và điểm sơ tán đặt danh sách trước bản đồ. Tổ dân phố hiển thị 6 mục mỗi trang trên điện thoại, không ẩn ghim khi lật trang.
- BCH giữ chuông và số tin khẩn chưa xử lý, tách khỏi số chưa đọc. Luôn ưu tiên tiếp nhận khi có tin. Danh sách tổ nhận lệnh cuộn riêng để không che ô chọn hoặc nút lưu. Cho xem lại các tổ đã chọn và tách CSV khỏi hành động chính.
- Cảnh báo trên điện thoại có lịch dạng bảng trượt, nhập giờ trực tiếp, thời hạn nhanh và mô tả khu vực. Không diễn giải phạm vi mô tả thành bộ lọc người nhận. Không tự chuyển diễn tập sang công bố.
- Báo cáo mobile có bốn mục Tổng quan, Lập báo cáo, Đối soát và Kho báo cáo. Đổi mục không hủy biểu mẫu, không mất sự kiện đã chọn. Kiểm thử giữ nội dung, số liệu chỉnh tay, xem trước, lưu và xuất tệp bằng dữ liệu thử.
- Kính lúp nằm trong ô tìm kiếm, không tạo thêm nút mở tìm kiếm. Ô chọn tổ hỗ trợ gõ trực tiếp và điều hướng bàn phím. Dùng lịch lớn khi bấm vào trường ngày.
- Chỉ cho phép xuất dữ liệu địa bàn theo quyền trên máy chủ. Tách lượt tự khai QR khỏi số người cán bộ đã xác nhận. Khi mở báo cáo từ lệnh, đối chiếu đúng ID sự kiện.

## Bản đồ và báo cáo trên laptop

- Chỉ hiển thị dải biểu tượng trong công cụ vẽ. Tên gợi ý mô tả mục đích thực địa. Giữ tên đã nhập khi đổi biểu tượng. Kiểm tra ghim, kéo ghim và nhập số ở cả ba danh mục địa bàn. Không cho người thiếu quyền sửa tọa độ.
- Khi đổi nền đường phố và vệ tinh, giữ tâm, độ phóng, ghim, lớp đang bật và bản vẽ. Giữ ghi nguồn, không tải trước ảnh vệ tinh. Mất mạng vẫn phải dùng được đường dự phòng.
- Đặt tìm kiếm, tổ và trạng thái cùng hàng khi đủ rộng. Đẩy tin hoàn thành xuống cuối trước khi chia trang. Danh sách đối soát tin dùng bốn thẻ mỗi trang, hai cột trên laptop.
- Tên tài khoản lấy từ hồ sơ. Không tự suy tên từ chức vụ. Phân nhóm thông tin cá nhân và bảo mật.
- Tách kiểu chữ tài liệu hành chính khỏi kiểu tiêu đề thẻ. Kiểm thử cả bản in, DOCX và Excel. Báo cáo cập nhật khác báo cáo tổng hợp sau khắc phục. Không suy số thiệt hại từ lượt hỗ trợ.
- Trình sửa DOCX tải theo yêu cầu, làm việc trên bản sao trong trình duyệt. Không gửi tệp tới dịch vụ bên ngoài, không ghi đè dữ liệu đã chốt, cảnh báo trước khi đóng hoặc thay bản. Thử xuất và mở lại tệp bằng dữ liệu giả.
- Kiểm tra liên kết tài liệu sau khi dọn tệp. Giữ lịch sử migration, bản sao lưu, mẫu nhập và bản PPTX cho đến khi có yêu cầu thay thế.

## Phân khối và biểu tượng thao tác

- Mỗi màn có một h1. Mỗi nhóm công việc có tiêu đề h2 hoặc h3 mô tả nội dung và khung riêng, khoảng cách 16–24 px. Tách bộ lọc, kết quả, thao tác ghi, kho và đối soát. Không đặt thẻ lồng nhiều lớp hoặc thêm viền trang trí. Ẩn cả khung nếu tab con đang ẩn.
- Dùng lucide-vue-next cho điều khiển. Nhập từng icon theo tên, nét 2, màu currentColor, cỡ 18 px và cách chữ 6 px. Icon bổ trợ đặt trước nhãn, aria-hidden=true. Nút chỉ có hình cần aria-label, title, focus rõ và vùng chạm tối thiểu 44 px. Giữ ký hiệu nghiệp vụ trên bản đồ.
- Dùng Search cho tìm, Plus cho thêm, PencilLine cho sửa dữ liệu, FilePenLine cho sửa bản sao Word, Archive cho chốt vào kho, FileDown cho tải Word, Sheet cho Excel, Printer cho in hoặc PDF, Eye cho xem, X cho đóng, Trash2 cho xóa. Nhãn nêu động từ và đối tượng. Không dùng tên định dạng tệp làm nhãn duy nhất.
- Bản đồ dùng MapPin, Route, Pentagon, Radius, Undo2 cho ghim, vẽ đường, khoanh vùng, bán kính và lùi điểm. Sáu biểu tượng chọn ghim nằm cùng hàng, chỉ cho cuộn trong dải khi màn hình hẹp.
- Lời chào, menu và Cá nhân lấy cùng hồ sơ liên kết tài khoản. Nếu chưa có họ tên thì dùng tên đăng nhập, không suy đoán từ chức vụ.
