# Kế hoạch kỹ thuật trước khi thí điểm tại Hồng Bàng

**Mục tiêu đề xuất** là diễn tập tại hai tổ dân phố và một điểm sơ tán. Đơn vị chủ quản chọn địa bàn, người trực và tiêu chí nghiệm thu. Chỉ dùng dữ liệu diễn tập đến khi đơn vị xác nhận dữ liệu, quy trình và điều kiện vận hành.

## Kết quả sau khi sửa bản 031

| Nhóm | Kết quả trên dữ liệu thử | Còn cần xác nhận |
|---|---|---|
| P0 · Tài khoản | Từ chối mã chung, mã hết hạn, mã đã dùng. Hai lần đăng nhập đồng thời chỉ một phiên được đổi PIN. Đổi tổ rồi chuyển về, khóa rồi mở lại đều không làm phiên cũ có hiệu lực. | Đối chiếu chủ tài khoản, giao mã riêng và xác nhận lại đăng ký nhận thông báo. |
| P0 · Điều phối | Hai yêu cầu cho một tin trả cùng mã phiếu. Chặn hoàn thành trực tiếp khi đã có phiếu. Kiểm tra cả nhập hộ, xác minh, giao đội, đóng phiếu và đối chiếu lượt trú. | Chốt quy trình hoàn thành tại chỗ và trách nhiệm trực ban. |
| P0 · Phân quyền | Tổ không xem nháp, không phản hồi hộ tổ khác, không vào báo cáo toàn phường. Phân biệt xác nhận và báo cáo hộ. | Chỉ huy xác nhận danh sách phân công thực tế. |
| P0 · Dữ liệu và sao lưu | Bổ sung kiểm tra dấu vết diễn tập và lệnh db:readiness. Đối chiếu 39 bảng, đăng nhập và đọc lại báo cáo sau phục hồi. Thử sai mã cặp SQL và lỗi thay tệp thứ hai. | Khảo sát ghim, sức chứa, kiểm kê có người ký. Kiểm tra kho sao lưu độc lập ngoài máy chủ. |
| P1 · Trình duyệt | Chromium ở các chiều rộng 360, 430, 810, 1024 và 1440 px. Đã thử nhận và phản hồi lệnh, lỗi nền bản đồ, xem địa chỉ thay thế và hoàn tất phiếu. Một tin lưu khi ngoại tuyến, hai lượt đồng bộ đồng thời cho đúng một bản ghi. | Thử iOS và Android thật, khóa màn hình, từ chối quyền, thông báo nền và mạng chập chờn. |
| P1 · Nhật ký và tải | Tách lượt xem khỏi bộ lọc nghiệp vụ mặc định. Một lượt chạy với 20 yêu cầu đọc tình hình đồng thời trên localhost, cùng phiên, trả đúng dữ liệu, p95 37 ms. Hai lượt QR tranh chỗ cuối, chỉ một lượt thành công. | Chốt tải mục tiêu và chạy nhiều phiên độc lập trong thời gian dài. Số đo cục bộ chưa đại diện cho vận hành. |

Đã chạy npm test (16/16), npm run test:drill và npm run test:browser. Chưa thay đổi cơ sở dữ liệu vận hành. Xem README.md để triển khai và quay lui. Các bảng kế hoạch bên dưới ghi lại phạm vi và tiêu chí ban đầu.

## Kết quả trước đợt sửa

- Đã sửa lỗi địa chỉ dính liền với hướng dẫn Google Maps trong `frontend/field.js`. Ảnh mới cho thấy hai dòng tách biệt. Bộ kiểm thử `npm test` đạt 16/16.
- Trên PostgreSQL tạm và hai phiên Chromium, tin gửi từ biểu mẫu công khai xuất hiện trong hàng chờ trực ban đang mở mà không tải lại trang. Tin của tổ Lý Thường Kiệt có 3 người cần hỗ trợ. Toàn phường có 4 tin, trong đó 2 tin báo 9 người cần hỗ trợ và 2 tin báo 9 người an toàn.
- Đã chạy các bước xử lý phiếu cứu hộ qua API với tài khoản diễn tập và chụp giao diện từng trạng thái. Đã dùng hai tài khoản chỉ huy riêng để soạn, duyệt rồi phát lệnh và ghi nhận phản hồi của một tổ. Chưa kiểm tra việc nhận lệnh trên điện thoại thật của từng tổ.
- Đã ghi 35 lượt đến, 3 lượt đi. Giao diện hiển thị 32 người đang trú, còn 88 trên 120 chỗ. Các số này độc lập với tin khai báo. Bản sao SQL trên máy thử đã qua bước khôi phục và đối chiếu của ứng dụng.
- Ảnh máy tính, máy tính bảng và điện thoại dùng các kích thước trình duyệt. Việc tải được nền bản đồ trong phiên này chưa chứng minh bản đồ luôn khả dụng. Chưa có kết quả thử tải, nghiệm thu thông báo nền hoặc cam kết thời gian xử lý.

## P0. Hoàn thành trước khi mở cho người dùng bên ngoài

| Việc cần làm | Vị trí và người phụ trách đề xuất | Điều kiện đạt |
|---|---|---|
| Thay mã PIN khởi tạo dùng chung bằng mã một lần riêng, có hạn dùng. Thu hồi phiên cũ khi đổi người hoặc khóa tài khoản. | Backend và quản trị phường. Kiểm tra `backend/src/admin.js`, quy trình cấp lại PIN và dữ liệu tài khoản hiện hữu. | Tài khoản mới không thể kích hoạt bằng mã mặc định. Mã đã dùng hoặc hết hạn không dùng lại được. Người bị thu hồi quyền mất quyền đọc và nhận tin nội bộ. |
| Liên kết tin dân gửi với phiếu điều phối. Hiện tại tiếp nhận tin và lập phiếu là hai thao tác riêng. | Backend và giao diện. Rà `backend/src/field.js`, `backend/src/cau-cuu.js`, `frontend/field.js` và `frontend/workflows.js`. Thêm liên kết có ràng buộc dữ liệu, giữ luồng nhập hộ qua điện thoại. | Hai người trực cùng thao tác chỉ tạo một phiếu cho cùng tin. Lưu người nhận, thời gian, đội và kết quả. Một phiếu đóng không tự sinh lượt sơ tán. |
| Nghiệm thu phân quyền theo tổ và sự kiện, kể cả khi đổi tổ trong phiên. Xác định ai thực sự xác nhận lệnh và ai ghi hộ. | Backend và cán bộ nghiệp vụ. Rà `backend/src/lenh.js`, `backend/src/updates.js` và các API đọc, ghi, xuất dữ liệu. | Tài khoản tổ A không đọc hay xuất tin riêng tổ B. Người soạn không tự duyệt lệnh. Khi ghi hộ, nhật ký phân biệt người thao tác và đơn vị phản hồi. |
| Xác minh danh mục địa bàn, ghim, sức chứa và số lượng vật tư. Tách môi trường diễn tập khỏi môi trường vận hành. | Ban Chỉ huy, tổ trưởng và cán bộ tại điểm. Rà `backend/src/seed-demo.js` và các tham số vị trí minh họa trong `frontend/field.js`. | Có người xác nhận từng điểm, ngày kiểm kê và sức chứa. Dữ liệu mẫu không xuất hiện trong báo cáo vận hành. Ghim chưa xác minh có cảnh báo rõ. |
| Kiểm tra sao lưu độc lập và phương án quay lui. | Vận hành và quản trị. Rà `backend/src/backup.js`. Giữ hai tệp hiện hành theo yêu cầu, lưu bản sao có kiểm soát ngoài máy chủ. | Phục hồi cấu trúc trước, nạp dữ liệu sau trên máy sạch. Đối chiếu bản ghi và thử đăng nhập, xem báo cáo. Diễn tập sự cố khi thay tệp. Không ghép tệp của hai lần sao lưu khác nhau. |

## P1. Kiểm tra trong đợt diễn tập có giám sát

| Tình huống | Việc cần làm và bằng chứng cần lưu |
|---|---|
| Mất mạng, tab ẩn, màn hình khóa | Thử trên Safari iOS và Chrome Android thật. Tách kết quả cho trang đang mở, thông báo nền và khi từ chối quyền. Ghi thời gian gửi, nhận tại máy chủ, hiển thị và xác nhận. Sau kết nối lại, đối chiếu mã tin, không đếm hai lần. Duy trì kênh điện thoại dự phòng. |
| Bản đồ chậm hoặc không tải | Tái hiện khi mạng yếu và đổi hướng màn hình. Kiểm tra `frontend/app.js` và `frontend/field.js`. Bổ sung trạng thái lỗi, nút thử lại và danh sách địa chỉ luôn truy cập được. Kiểm tra cảnh báo nổi không che nút trên màn hình 360–430 px. |
| Nhật ký thiếu ngữ cảnh | Rà `backend/src/priority.js` và `frontend/priority.js`. Một số dòng thêm mới còn thiếu tên đối tượng. Lưu mã, nhãn dễ đọc, người thực hiện và kết quả. Tách thao tác xem trang khỏi nghiệp vụ. Không ghi mã tra cứu, PIN hoặc nội dung riêng tư vào nhật ký. |
| Tải lớn và chốt số liệu | Thống nhất với phường số phiên đồng thời dự kiến, thời gian phản hồi và tỷ lệ lỗi cho phép trước khi chạy. Dùng dữ liệu tổng hợp trên môi trường thử. Kiểm tra nhiều lượt đến cùng lúc tại điểm gần đầy và đồng bộ sau gián đoạn. Ghi độ trễ p95, số lỗi, số tin bị mất hoặc trùng. |

## P2. Sau khi nghiệm thu thí điểm

- So sánh hai cách trực với cùng kịch bản. Đo từ lúc nhận tin đến lúc phân công, số tin bỏ sót, số phiếu trùng và chênh lệch giữa danh sách với kiểm đếm tại điểm. Ghi rõ số lượt thử và điều kiện mạng.
- Chỉ mở rộng theo cụm sau khi xử lý lỗi P0 và có biên bản đánh giá P1. Trước khi dùng cho nhiều phường, chọn phương án tách dữ liệu, xác định phạm vi quản trị và kiểm tra tải lại.
- Báo giá riêng phần triển khai ban đầu và vận hành định kỳ sau khảo sát. Làm rõ trách nhiệm nhập dữ liệu, đào tạo, hạ tầng, thời gian hỗ trợ và phục hồi.

**Hồ sơ bàn giao đề xuất** gồm ma trận quyền, danh mục đã xác nhận, kết quả kiểm thử thiết bị và tải, biên bản phục hồi, danh sách lỗi có người phụ trách và quyết định cho phép hoặc hoãn vận hành.
