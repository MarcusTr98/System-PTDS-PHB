# Phát hành PostgreSQL • 001–054

Có 44 migration, đánh số không liên tục theo backend/src/db/migrations.js. Chọn một luồng sau.

* Cài sạch trên DB trống bằng `psql -X -v ON_ERROR_STOP=1 -d hb_new -f database/release/install.sql` sau khi tạo hb_new. File gồm DDL, view, trigger, dữ liệu trong migration, lịch sử checksum. Đối chiếu initial-counts.txt (9 vai trò, 4 tài khoản gồm tài khoản thư ký đã vô hiệu hóa, 14 đơn vị hoặc cơ sở, 44 dòng lịch sử). Đặt bí mật khởi tạo riêng theo .env.example và đổi ngay. Có một hồ sơ IT khởi tạo. Không có địa bàn hay sự kiện từ máy nguồn.
* DB đã dùng thì sao lưu trước, kiểm tra DATABASE_URL rồi chạy `npm run db:migrate`. Không chạy install.sql hay tự đánh dấu baseline. Nếu thiếu lịch sử hãy đối chiếu cấu trúc và dữ liệu trên bản sao trước.
* Diễn tập riêng dùng `npm run db:setup:dev` trên DB thử trống. Dữ liệu mẫu nằm trong mã seed. Không đưa dữ liệu này vào vận hành. Nhập danh mục đã duyệt theo docs/bieu_mau, kiểm tra tổ, điểm, tuyến, phân công, tài khoản rồi mới mở sự kiện.
* Muốn đủ dữ liệu đang có thì phục hồi cặp SQL riêng vào DB trống theo hướng dẫn dưới. Không cài SQL tổng trước khi restore.

## Sơ đồ và kiểm tra

Dùng [schema.dbml](../schema.dbml) để vẽ lại hoặc xem Mermaid trong ERD.md. Hai bản thể hiện bảng public, quan hệ FK đơn cột hiện tại. DBML có khóa chính, ràng buộc unique và nullability. Xem SQL để biết CHECK, index riêng phần, mặc định, trigger, view và quy tắc xóa. Không sửa migration đã áp dụng.

Sau khi thêm migration, chạy `npm run db:generate` từ gốc với .env cục bộ và quyền CREATEDB. Công cụ tạo DB ngẫu nhiên, cài SQL, chạy lại runner kiểm tra lịch sử, xuất hiện vật rồi xóa DB tạm. Rà lại dữ liệu nhúng trước khi phát hành. Chạy `psql -X -v ON_ERROR_STOP=1 -d hb_new -f database/release/audit.sql` trên đúng DB. Tổng bất hợp lệ bằng 0 không chứng minh an toàn nếu thiếu capacity. Không gộp legacy_bridges_022 với cabinets vì migration 023 đã chuyển dữ liệu.

## Sao lưu và phục hồi

Chạy `npm run db:backup` từ thư mục gốc với DATABASE_URL cục bộ, quyền CREATEDB và bộ công cụ PostgreSQL tương thích. Công cụ xuất cùng một ảnh chụp dữ liệu, thử phục hồi trên DB tạm và đối chiếu từng bảng public trước khi thay hai tệp cũ. Không chạy đồng thời với migration. Hai dòng đầu tiên của hai tệp (mỗi tệp một dòng) phải có cùng mã bản sao.

Bản mới dùng mã cặp trong SQL. Nếu nạp nhầm tệp, lệnh bên dưới sẽ dừng và hủy giao dịch. Nếu bị gián đoạn khi thay tệp, giữ nguyên các tệp ẩn và đuôi .old, chạy lại lệnh sao lưu từ nguồn còn nguyên vẹn để phục hồi cặp cũ trước khi công bố cặp mới. Không sao chép trong khi đang thay tệp.

Có thể đặt BACKUP_MIRROR_DIR trỏ tới thư mục riêng đã gắn từ kho lưu trữ độc lập, giới hạn quyền truy cập và mã hóa tại nơi lưu. Kiểm tra ổ đích đã gắn trước mỗi lần sao lưu. Hệ thống tệp phải hỗ trợ hard link và đổi tên trong cùng thư mục. Mỗi vị trí giữ cặp hiện hành, hai vị trí có thể khác phiên bản nếu một bên lỗi. Thử phục hồi định kỳ ở máy độc lập.

Trên máy đích, dùng đúng host, port và tài khoản PostgreSQL. Từ thư mục gốc, chạy theo thứ tự sau trên DB mới.

```sh
createdb hb_restore
psql -X -v ON_ERROR_STOP=1 -1 -d hb_restore -f backups/01-schema.sql -f backups/02-data.sql
psql -X -v ON_ERROR_STOP=1 -d hb_restore -f database/release/audit.sql
```

psql nạp khung trước, sau đó nạp dữ liệu bằng COPY trong cùng giao dịch. Nếu gặp lỗi, dừng và kiểm tra trước khi chuyển ứng dụng. Không chạy seed hay install.sql trên DB phục hồi. Cấp lại quyền, kiểm tra đăng nhập, số liệu theo sự kiện và chỉ đổi DATABASE_URL sau khi xác nhận. Bản sao không chứa vai trò PostgreSQL, quyền hệ thống hay .env. Giữ riêng .env cùng MFA_KEY trong kho bí mật. Phục hồi đúng khóa cũ để giải mã thông tin Authenticator sau khi chuyển máy.

Cặp SQL chứa dữ liệu cá nhân và khóa dịch vụ dưới dạng chưa mã hóa. Không đưa vào Git hay gửi khách. Lưu thêm bản mã hóa của cả cặp trên thiết bị độc lập để phòng mất máy. Hiện chạy thủ công, mỗi lần thành công chỉ giữ bộ mới nhất.

## Quản lý migration

Với cơ sở dữ liệu trống, `npm run db:setup:dev` áp dụng toàn bộ migration và ghi lịch sử vào `schema_migrations`. Có thể dùng `npm run db:migrate` để áp dụng các phiên bản còn thiếu. Runner kiểm tra checksum và chạy trong một giao dịch.

Với cơ sở dữ liệu cũ chưa có lịch sử, hãy sao lưu và đối chiếu các bảng, cột và nội dung SQL đã chạy. Chỉ sau khi xác nhận phiên bản cuối cùng đã áp dụng, truyền baseline tương ứng. Ví dụ với cơ sở dữ liệu đã chạy đến 016.

```sh
npm run db:migrate -- --baseline=016
```

Baseline ghi nhận các phiên bản đến mốc đã chọn và chạy phần còn lại. Kiểm tra tự động chỉ xác nhận một số bảng và cột. Nếu lược đồ cũ khác SQL, cần đối chiếu thủ công trước khi nhận baseline. Migration 017 yêu cầu tối đa một sự kiện thực đang mở.

## Kiểm thử nội bộ trước khi triển khai

- `npm test` kiểm tra các trường hợp nền. `npm run test:handover` cần Playwright và Chromium đã cài, PostgreSQL cục bộ có quyền tạo DB, các cổng 3199, 3291, 3292 và 3297 trống. Có thể chỉ định PLAYWRIGHT_MODULE và PLAYWRIGHT_BROWSERS_PATH. Trên macOS/Linux, chạy `QA_LOAD=1 npm run test:handover` để thêm thử tải.
- Kiểm tra production chạy trên DB riêng, thêm tổ có tọa độ rồi khởi động lại, chặn ghim mẫu và ghim chưa duyệt, từ chối tọa độ xác nhận sai. Bộ nghiệp vụ, trình duyệt và phân quyền mỗi bộ dùng DB mới từ install.sql, tự tạo hồ sơ thử bằng API và khởi động lại trước khi kiểm tra. Chạy thêm `npm run test:drill`, `npm run test:browser`, `npm run test:roles` không bật CLEAN_INSTALL để kiểm tra dữ liệu mẫu.
- Kết quả lịch sử trước 042 gồm 102 lượt kiểm tra API đọc, 138 lượt mở trang ở 360, 820 và 1440 px cho sáu vai trò. Đã kiểm tra PIN, xác thực bổ sung, khóa và đổi tổ, thu hồi phiên, quyền nhập và xóa, phân công cứu hộ, duyệt và phát lệnh, phản hồi, đồng bộ lại, giới hạn chỗ và QR, báo cáo, khôi phục 42 bảng, lỗi sai cặp và lỗi thay tệp. Lượt thử tải riêng với 12 phiên của ba tài khoản chỉ huy có 720 lượt đọc tình hình, p95 20 ms. Đây là phép đo localhost ngắn hạn.
- Chưa kiểm thử từng tổ hợp CRUD và tệp CSV trên từng thiết bị. Chromium giả lập kích thước và chặn dịch vụ ngoài. Bài kiểm thử tải lại ngoại tuyến dùng Service Worker thật, tách khỏi các bài giao diện còn lại.

## Cài mới và xác minh ghim dành cho đội kỹ thuật

1. Chuẩn bị Node.js 24, PostgreSQL có bộ công cụ cùng phiên bản máy chủ, tạo database trống tên riêng cho khách. Chạy `npm ci --include=dev` và `npm run build`. Dùng tệp mẫu .env.example để tạo .env. Điền DATABASE_URL, ba mật khẩu riêng và MFA_KEY 32 byte dạng hex. Đặt NODE_ENV=production và APP_PUBLIC_URL bằng địa chỉ HTTPS công khai, không kèm đường dẫn. Đặt máy chủ web sau proxy HTTPS chuyển tới localhost, tắt đệm phản hồi cho hai đường dẫn SSE /api/updates và /api/public-updates.
2. Chạy `psql -X -v ON_ERROR_STOP=1 -d TEN_DB -f database/release/install.sql` trên đúng máy chủ. Không nạp dữ liệu demo. Với DB đã có lịch sử, sao lưu rồi chạy `npm run db:migrate` thay cho install.sql.
3. Chạy `npm start`. Đăng nhập admin, vào **Nhật ký và sao lưu → Kiểm tra dữ liệu và thiết lập chỉ huy**. Đối chiếu quyết định phân công, tạo liên kết thuky, chihuypho rồi admin. Liên kết admin sẽ yêu cầu đăng nhập lại. Chỉ tạo một lần cho mỗi tài khoản. Nếu chức danh đã có hồ sơ, dừng và đối chiếu để tránh trùng. Đổi mật khẩu ban đầu theo từng tài khoản.
4. Nhập tổ, điểm sơ tán, tủ, đội và cán bộ. Xác minh vị trí ngoài thực địa, ghi sức chứa, người phụ trách và kiểm kê. Dùng mã kích hoạt riêng cho từng cán bộ, kiểm tra phạm vi tổ và thiết bị nhận tin.
5. Chạy `npm run db:readiness`. Danh sách trống chưa thay thế biên bản khảo sát. Với DB nâng cấp, cột demo_area_id cũ là khóa liên kết. Nguồn ghim dùng marker_origin. Ghim cũ ở trạng thái review, phải đối chiếu từng ghim với hồ sơ đã ký trước khi chạy `npm run db:verify-marker -- MA_TO VI_DO KINH_DO "NGUOI_XAC_NHAN"`. Lệnh chỉ chấp nhận tọa độ trùng và ghi nhật ký. Không chuyển hồ sơ diễn tập thành dữ liệu thật bằng cách đổi nhãn.
6. Cấu hình BACKUP_MIRROR_DIR tới thư mục riêng trên ổ độc lập đã gắn và có quyền hạn chế, hỗ trợ hard link. Kiểm tra mount trước khi chạy. `npm run db:backup` cần quyền tạo DB tạm. Thực hiện phục hồi trên máy khác theo [hướng dẫn SQL](#sao-lưu-và-phục-hồi), kiểm tra tài khoản và báo cáo. Lưu khóa cấu hình riêng. Đối chiếu mã cặp ở hai vị trí sau mỗi đợt sao lưu. Nếu cần quay lui, đóng ghi, giữ dữ liệu mới để đối soát và khôi phục đúng cặp SQL cùng phiên bản ứng dụng tương ứng.

## Hoàn tác

Runner khóa theo giao dịch và thực hiện ROLLBACK nếu một bước lỗi. Giữ nguyên migration đã phát hành và checksum. Nếu cần quay lui sau COMMIT, dừng luồng ghi, giữ bản sao trạng thái hiện tại, phục hồi bản sao trước nâng cấp vào database trống riêng. Chạy audit.sql, đối chiếu số dòng và kiểm thử đăng nhập, quyền, QR, báo cáo. Đối chiếu và chuyển các ghi phát sinh sau bản sao trước khi chuyển kết nối. Giữ nguyên database nguồn cho đến khi nghiệm thu. Nếu chỉ cần quay lại giao diện, triển khai lại bản build Vue đã kiểm thử và khởi động lại, không phục hồi database.
