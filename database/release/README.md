# Phát hành PostgreSQL • 001–031

Có 21 migration, đánh số không liên tục theo backend/src/migrations.js. Chọn một luồng sau.

* Cài sạch trên DB trống bằng `psql -X -v ON_ERROR_STOP=1 -d hb_new -f database/release/install.sql` sau khi tạo hb_new. File gồm DDL, view, trigger, dữ liệu trong migration, lịch sử checksum. Đối chiếu initial-counts.txt (8 vai trò, 3 tài khoản chỉ huy, 21 dòng lịch sử). Đặt bí mật khởi tạo riêng theo .env.example và đổi ngay. Không có địa bàn, hồ sơ hay sự kiện từ máy nguồn.
* DB đã dùng thì sao lưu trước, kiểm tra DATABASE_URL rồi chạy `npm run db:migrate`. Không chạy install.sql hay tự đánh dấu baseline. Nếu thiếu lịch sử hãy đối chiếu cấu trúc và dữ liệu trên bản sao trước.
* Diễn tập riêng dùng `npm run db:setup:dev` trên DB thử trống. Dữ liệu mẫu nằm trong mã seed. Không đưa dữ liệu này vào vận hành. Nhập danh mục đã duyệt theo docs/bieu_mau, kiểm tra tổ, điểm, tuyến, phân công, tài khoản rồi mới mở sự kiện.
* Muốn đủ dữ liệu đang có thì phục hồi cặp SQL riêng vào DB trống theo hướng dẫn dưới. Không cài SQL tổng trước khi restore.

## Sơ đồ và kiểm tra

Dùng current.dbml để vẽ lại hoặc xem Mermaid trong ERD.md. Hai bản thể hiện bảng public, quan hệ FK đơn cột hiện tại. DBML có khóa chính, ràng buộc unique và nullability. Xem SQL để biết CHECK, index riêng phần, mặc định, trigger, view và quy tắc xóa. schema.dbml và schema.py ở thư mục cha chỉ phản ánh nền cũ. Không sửa migration đã áp dụng.

Sau khi thêm migration, chạy `node backend/src/export-schema.js` từ gốc với .env cục bộ và quyền CREATEDB. Công cụ tạo DB ngẫu nhiên, cài SQL, chạy lại runner kiểm tra lịch sử, xuất hiện vật rồi xóa DB tạm. Rà lại dữ liệu nhúng trước khi phát hành. Chạy `psql -X -v ON_ERROR_STOP=1 -d hb_new -f database/release/audit.sql` trên đúng DB. Tổng bất hợp lệ bằng 0 không chứng minh an toàn nếu thiếu capacity. Không gộp legacy_bridges_022 với cabinets vì migration 023 đã chuyển dữ liệu.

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
