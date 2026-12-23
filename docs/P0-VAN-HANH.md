# Kiểm soát trước khi vận hành

## Môi trường

Dùng cơ sở dữ liệu, tên miền, khóa MFA, tài khoản và kho sao lưu riêng cho diễn tập. Render chỉ chấp nhận cấu hình preview có Basic Auth và dấu hiệu dữ liệu mẫu. Không đưa dữ liệu thật vào bản preview. Máy chủ production từ chối các dấu hiệu diễn tập đã biết khi khởi động. Không dùng chung một database rồi đổi biến môi trường để chuyển chế độ.

Bản này thêm migration 033, giữ các cột cũ. Với cả preview và production, sao lưu, thử khôi phục rồi chạy `npm run db:migrate` bằng tài khoản quản trị trên đúng database trước khi triển khai. Cấp SELECT, INSERT, UPDATE, DELETE trên login_limits, login_sessions và help_jobs cho tài khoản ứng dụng. Máy chủ chỉ kiểm tra cấu trúc và quyền khi khởi động. Không cấp CREATE cho tài khoản chạy web. Sau nâng cấp, cán bộ phải kiểm đếm lại người đang trú vì lượt QR trước đây chỉ là tự khai. Mỗi người được cán bộ xác nhận đến và đi đúng một lần, kể cả đã quét mã. Mã thu hồi không thể dùng lại. Khi cấp lại, in và thay toàn bộ bản cũ.

Đặt DUTY_PHONE bằng số công vụ đã xác minh. Cổng ẩn nút trực ban khi thiếu số. Không thử gọi số khẩn cấp trong diễn tập. Render mặc định tin một proxy từ phải qua trái. Đối chiếu thực tế số proxy ghi nối tiếp X-Forwarded-For, đặt TRUST_PROXY_HOPS phù hợp và ngăn truy cập trực tiếp tới máy chủ. Local mặc định bỏ qua header này.

## Đăng nhập và tiếp nhận

Ở NODE_ENV=production, phải thay mật khẩu khởi tạo của từng tài khoản chỉ huy. Ngoài preview, tiếp tục đăng ký Authenticator và đăng nhập lại bằng mã mới. Bảo quản MFA_KEY riêng với SQL. Phiên thiết lập kéo dài 5 phút. Phiên thường kéo dài 60 phút, được gia hạn khi thao tác ghi có xác thực trong 15 phút cuối, tối đa 8 giờ. Sau khôi phục database, thu hồi phiên cũ trước khi mở truy cập.

Nhập sai sáu lần liên tiếp giới hạn theo tài khoản và địa chỉ nguồn. Thời gian chờ tăng dần đến 16 phút. Người cùng mạng có thể dùng chung địa chỉ. Tin khẩn được ưu tiên theo khai báo của người dân, cán bộ phải xác minh. Mốc cảnh báo đề xuất là 1 phút với tin khẩn, 3 phút với tin thường. Hàng đợi PostgreSQL thử gửi lại khi lỗi và bỏ thiết bị hết hiệu lực. Push cần thiết bị đã đăng ký và máy chủ đang chạy. Chỉ trạng thái tiếp nhận trong hệ thống xác nhận cán bộ đã nhận tin.

## Chính sách dữ liệu đề xuất

Chỉ thu số người, vị trí và mô tả cần thiết cho điều phối. Không yêu cầu giấy tờ cá nhân. Ban chỉ huy xem toàn phường, cán bộ tổ chỉ xem tin trong địa bàn được giao. Người dân giữ riêng mã tra cứu và liên hệ trực ban để đề nghị sửa hoặc xóa thông tin. Hạn chế xuất bản sao, ghi nhận người nhận và thu hồi quyền ngay khi đổi nhiệm vụ.

Đề xuất rà soát sau 90 ngày từ khi đóng sự kiện. Chạy `node backend/src/maintenance/retention.js` để xem số dòng trong giao dịch được hoàn tác. Chỉ thêm `--apply` khi đơn vị đã phê duyệt thời hạn, kiểm tra nghĩa vụ lưu hồ sơ và không còn yêu cầu bảo toàn chứng cứ. RETENTION_DAYS thay đổi mốc này. Công cụ xóa tọa độ, mốc, mô tả, mã tra cứu ở tin dân, nội dung sao chép sang phiếu liên kết và danh sách tin dân trong phiên bản báo cáo. Tổng hợp vẫn được giữ. Rà riêng ghi chú tự do, hồ sơ lập tay, nhật ký, tệp xuất, dữ liệu trên thiết bị và bản sao. Không coi đây là tự động ẩn danh toàn hệ thống.

## Sao lưu

Máy quản trị cần PostgreSQL cục bộ để phục hồi thử. Tạo BACKUP_KEY ngẫu nhiên 32 byte dạng hex, riêng với MFA_KEY, đặt trong kho bí mật hoặc tệp .env.backup quyền 0600 ngoài Git và lưu bản khóa phục hồi ở nơi độc lập. Không gửi khóa kèm bản sao. Sao lưu dùng tệp SQL tạm quyền hạn chế, cần ổ đĩa mã hóa. Bản sao cũ dạng rõ cần xử lý riêng sau khi kiểm tra khôi phục.

- Chạy `npm run db:backup:watch` dưới trình quản lý dịch vụ trên máy quản trị. Thêm `-- --neon` cho Neon. Tác vụ chạy ngay, lặp lại sau 24 giờ, thử lại sau 15 phút nếu lỗi. Theo dõi nhật ký và dung lượng kho. Đặt BACKUP_MIRROR_DIR cho kho thứ hai.
- Dùng `npm run db:unseal -- đường-dẫn-thư-mục-id thư-mục-đích-riêng` để kiểm tra xác thực AES-GCM và lấy lại cặp SQL. Phục hồi vào database trống cách ly, thu hồi phiên, kiểm tra dữ liệu rồi mới chuyển dịch vụ.
- Đề xuất giữ 30 bản hằng ngày trong kho hạn chế truy cập, kiểm thử phục hồi mỗi tháng. Xóa theo quy trình của đơn vị khi hết hạn, kể cả kho phụ. Tác vụ không tự xóa bản cũ.
