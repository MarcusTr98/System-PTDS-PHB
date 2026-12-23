# Hệ Thống Phòng Thủ Dân Sự - Hồng Bàng, Hải Phòng, Việt Nam

Ứng dụng web tiếng Việt cho máy tính và điện thoại. Giao diện có tổng quan, bản đồ, tiếp nhận cầu cứu, lệnh điều hành, điểm sơ tán, danh mục địa bàn, cán bộ và thông báo.

## Trạng thái

Bản phát triển chạy cục bộ. Giao diện không còn chế độ diễn tập. Dữ liệu minh họa cũ được giữ trong cơ sở dữ liệu và loại khỏi danh mục điều hành. Ứng dụng sử dụng sự kiện đang mở để tổng hợp lệnh, cầu cứu và lượt tại điểm.

**Chưa dùng để tiếp nhận cầu cứu hoặc phát lệnh thực tế.** Đã có tài khoản liên kết hồ sơ cán bộ. Cán bộ tổ dùng số điện thoại và PIN. Chưa nghiệm thu thông báo nền trên thiết bị thực tế. Cần chủ quản xác nhận dữ liệu và quy trình trước khi triển khai.

[Hướng dẫn sử dụng cho người vận hành](docs/HUONG_DAN_SU_DUNG.md)

[Kế hoạch chạy thử Internet dành cho đội triển khai](KE_HOACH_DEPLOY_THU.md)

## Chạy trên Mac

1. Cài Node.js 24 và PostgreSQL 14 trở lên.
2. Chạy `npm install`.
3. Tạo `.env` từ `.env.example`, điền `DATABASE_URL`, ba mật khẩu chỉ huy riêng và khóa MFA bí mật.
4. Với cơ sở dữ liệu trống, chạy `npm run db:setup:dev`.
5. Với cơ sở dữ liệu đã có từ phiên bản trước, xem mục cập nhật bên dưới.
6. Chạy `npm test` rồi `npm start`. Mở http://localhost:3000.

## Quản trị bản demo

Tài khoản Ban chỉ huy dùng mật khẩu riêng trong .env. admin dùng SUPER_ADMIN_PASSWORD, chihuypho dùng DEPUTY_PASSWORD, thuky dùng SECRETARY_PASSWORD. Khởi động lại máy chủ sau khi cấu hình. Cán bộ chưa có PIN cần mã kích hoạt riêng từ admin. Mã chỉ hiển thị khi cấp, có hạn 15 phút và được dùng một lần để mở phiên đặt PIN dài 5 phút. Nếu hủy hoặc quá hạn, cần cấp lại mã. Đổi PIN sẽ thu hồi các phiên và đăng ký thông báo nền cũ. PIN cá nhân đã đặt vẫn dùng được, trừ 000000.

### Xác thực hai bước

Cán bộ tổ vào **Hồ sơ và công việc → Xác thực hai bước**, nhập PIN hiện tại, quét mã bằng Authenticator và nhập mã 6 số. Cấu hình có hiệu lực sau khi xác nhận. Phiên cũ bị thu hồi. Khi đăng nhập lại, dùng mã mới sau khi đồng hồ chuyển kỳ. Muốn tắt, xác minh lại mật khẩu hoặc PIN và mã hiện tại.

Cấu hình `MFA_KEY` bằng 32 byte ngẫu nhiên viết dưới dạng 64 ký tự hex. Chỉ tạo một lần cho môi trường mới. Giữ riêng khóa này cùng cấu hình bí mật ngoài Git và ngoài bộ SQL. Nếu mất thiết bị cần quản trị viên xác minh danh tính và xử lý khôi phục thủ công. Không tự đổi khóa trên hệ thống đã kích hoạt MFA.

Mật khẩu trong .env chỉ dùng khi tài khoản chưa đổi mật khẩu. Ban chỉ huy vào Không gian cá nhân → Đổi mật khẩu để đặt mật khẩu mới. Các phiên khác sẽ hết hiệu lực.

Trong Cán bộ và phân công, có thể thêm, sửa, xóa, xuất và nhập CSV cho tổ dân phố, điểm sơ tán, tủ cứu hộ, cán bộ, đội hỗ trợ, ghim và đường, thông báo công khai. Dùng Xuất CSV tại đây để lấy mẫu nhập, giữ ID cho dòng cập nhật, xóa ID cho dòng tạo mới. Giữ số điện thoại ở định dạng văn bản. Nhập tối đa 1.000 dòng mỗi lần. Tệp tải nhanh trên bản đồ dùng để tra cứu. Phiên hết hạn sau một giờ. Người dân có thể gửi trạng thái, báo nguy cơ và dùng mã riêng để tra cứu hoặc cập nhật tin chưa tiếp nhận. Máy chủ kiểm tra tài khoản và quyền truy cập khi gọi API nội bộ.

Sau migration, chạy npm run db:seed:demo trên PostgreSQL cục bộ có tên kết thúc bằng `_demo` hoặc `_test`. Khi vận hành, đặt `NODE_ENV=production` để chặn khởi động trên DB thử hoặc có dấu vết seed. Quy mô, khoảng sức chứa và ghi chú của 4 trường là giả định. Cột capacity dành riêng cho số liệu đã xác nhận.

## Đăng nhập và bản đồ nội bộ

- Bảng `users` liên kết với `staff`. Bộ mẫu gồm 3 tài khoản chỉ huy dùng mật khẩu và 76 cán bộ tổ đăng nhập bằng số mẫu và PIN riêng. Tài khoản cán bộ được tạo cùng hồ sơ. Đổi chức danh không tự cấp quyền chỉ huy.
- Mở **Cán bộ và phân công** để tìm, khóa hoặc mở tài khoản cán bộ tổ. Sau khi khóa, phiên cũ không được dùng lại. Phiên đăng nhập lưu trong bộ nhớ máy chủ và mất khi khởi động lại.
- Thử số mẫu `0000000101` cho tổ đầu tiên trên database demo. Cán bộ chỉ thấy tin người dân của tổ mình. Ban chỉ huy xem toàn phường. Không đưa dữ liệu cá nhân thật vào bản dùng thử.
- SSE làm mới các màn hình liên quan đến sự kiện, tin dân, cứu hộ, điểm sơ tán, lệnh, bản đồ, địa bàn, thông báo, báo cáo và nhân sự trong một tiến trình Node. Các API đọc vẫn kiểm tra quyền riêng. Biểu mẫu đang sửa có thể hoãn cập nhật. Giữ chu kỳ 3 giây cho tin và 10 giây cho điểm khi đang xem. Tắt buffering ở proxy cho /api/updates và /api/public-updates. Tin thiếu tọa độ chỉ hiện ở danh sách. Tìm theo tổ, mốc hoặc mã tin. Số người là tổng theo tin khai báo, có thể trùng.

Lệnh mới ghi nhận cán bộ thao tác. Chỉ admin hoặc chihuypho có hồ sơ cán bộ được duyệt, phát lệnh. Người lập không được tự duyệt. Nháp cũ thiếu người lập cần tạo lại. Phải xác nhận sức chứa trước khi ghi lượt đến bằng QR hoặc nhập tay. Lượt đi vẫn được đối soát riêng.

## Địa bàn và cứu hộ

Chọn Tổ dân phố, Điểm sơ tán hoặc Tủ cứu hộ tại cầu trong cùng mục. Liên kết cũ đến điểm sơ tán và sổ tủ được chuyển đến đúng mục con. Cán bộ tổ xem danh sách, ban chỉ huy quản lý lượt, mã QR và giao dịch kiểm kê.

## Dùng thử nhóm 1

1. Trong **Cán bộ và phân công → Danh sách cán bộ và thao tác**, chọn **Cấp mã kích hoạt** hoặc **Cấp lại mã**. Cấp riêng cho từng người và trao đổi qua kênh riêng. Chỉ admin được cấp mã và quản lý khóa tài khoản. Số điện thoại đăng nhập đã lưu không thể sửa. Cán bộ tự đổi trong **Hồ sơ và công việc**.
2. Trong sự kiện đang mở, gửi thử tin khi mất mạng sau khi đã tải trang. Tin chờ được lưu trong IndexedDB trên thiết bị. Giữ trang mở hoặc mở lại khi có mạng nếu trình duyệt không hỗ trợ đồng bộ nền. Tin của sự kiện đã đóng không được chuyển sang sự kiện khác. Xóa tin lỗi và mã lưu trên máy dùng chung sau khi đối chiếu.
3. Giữ kín mã tra cứu. Người có mã có thể sửa số người và trạng thái trước khi cán bộ tiếp nhận. Khi đã tiếp nhận chỉ có thể xem tiến độ. Tin cũ trước migration 028 không có mã riêng.
4. Tại **Hồ sơ và công việc**, bật âm và rung cho phiên hiện tại. Dùng **Kiểm tra thông báo** để xem quyền trình duyệt và đăng ký của tài khoản trên máy này. Nút này không gửi thông báo thử. Đăng ký thông báo nền trên thiết bị hỗ trợ, qua HTTPS hoặc localhost. Cấu hình APP_PUBLIC_URL theo địa chỉ web và VAPID_SUBJECT bằng địa chỉ liên hệ dạng mailto của đơn vị trước thí điểm. Khóa VAPID tạo tự động trong PostgreSQL. Thử mở thông báo trên điện thoại khi đóng tab, xác nhận đúng địa bàn và vị trí. Không dùng thông báo nền làm kênh duy nhất.
5. Ban chỉ huy tra cứu **Nhật ký và sao lưu → Nhật ký thao tác** theo tài khoản, mã, lỗi, xóa hoặc nhập và xuất CSV. Mỗi lần tải tối đa 50 dòng. Nhật ký xuất CSV ghi nhận yêu cầu từ giao diện, không xác nhận tệp đã được lưu trên máy. Nhật ký ghi tài khoản, thời gian, API, mã kết quả và đối tượng nếu có. Không lưu nội dung biểu mẫu trong nhật ký. Bản sao database chứa khóa riêng, dữ liệu đăng ký thiết bị và thông tin nhạy cảm, cần giới hạn truy cập.

## Quản lý migration

Với cơ sở dữ liệu trống, `npm run db:setup:dev` áp dụng toàn bộ migration và ghi lịch sử vào `schema_migrations`. Có thể dùng `npm run db:migrate` để áp dụng các phiên bản còn thiếu. Runner kiểm tra checksum và chạy trong một giao dịch.

Với cơ sở dữ liệu cũ chưa có lịch sử, hãy sao lưu và đối chiếu các bảng, cột và nội dung SQL đã chạy. Chỉ sau khi xác nhận phiên bản cuối cùng đã áp dụng, truyền baseline tương ứng. Ví dụ với cơ sở dữ liệu đã chạy đến 016.

```sh
npm run db:migrate -- --baseline=016
```

Baseline ghi nhận các phiên bản đến mốc đã chọn và chạy phần còn lại. Kiểm tra tự động chỉ xác nhận một số bảng và cột. Nếu lược đồ cũ khác SQL, cần đối chiếu thủ công trước khi nhận baseline. Migration 017 yêu cầu tối đa một sự kiện thực đang mở.

## Vòng đời sự kiện

Các thao tác điều hành gửi mã sự kiện đang xem qua `X-Incident-Id`. Giao dịch ghi giữ khóa sự kiện đến khi hoàn tất. Kết thúc sự kiện yêu cầu các tin và lệnh đã đóng. Bản nháp có thể hủy từ danh sách lệnh. Tin chờ thuộc sự kiện đã đóng cần được xem xét thủ công trên thiết bị.

## Danh mục và dữ liệu

Danh mục tổ dân phố được nhập theo dữ liệu thực tế do người dùng cung cấp. Bản ghi minh họa cũ được đánh dấu `is_example`. Danh mục điểm và cán bộ chính thức cần được cung cấp, xác nhận và nhập.

[Xem dữ liệu cần cung cấp và mẫu CSV](docs/DU_LIEU_CAN_CUNG_CAP.md).

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `frontend/` | Giao diện responsive, bản đồ, PWA |
| `backend/src/` | API và xử lý nghiệp vụ |
| `database/` | SQL, DBML và nguồn sinh lược đồ |
| `docs/` | Hướng dẫn, từ điển dữ liệu và biểu mẫu |
| `tests/` | Kiểm thử HTTP và API đọc |

## Kiểm tra

`npm test` chạy kiểm thử đọc trang và API với PostgreSQL đã khởi tạo. Lược đồ DBML nằm tại `database/schema.dbml`. Xem [từ điển dữ liệu nền](docs/TU_DIEN_DU_LIEU.md) cùng các migration bổ sung trong database/.

## Sao lưu dữ liệu cục bộ

- Chạy `npm run db:backup` để xuất và tự phục hồi thử hai tệp `backups/01-schema.sql` và `backups/02-data.sql`. Mỗi lần thành công thay thế bộ trước. Cần quyền tạo DB cục bộ và pg_dump, psql trong PATH hoặc PG_BIN.
- Khôi phục vào DB mới bằng `createdb hb_restore` rồi `psql -X -v ON_ERROR_STOP=1 -1 -d hb_restore -f backups/01-schema.sql -f backups/02-data.sql`. Không chạy install.sql hoặc seed. Xem [hướng dẫn chi tiết](database/release/README.md).

### Điểm sơ tán và tủ cứu hộ

- Trước khi in mã, đặt `APP_PUBLIC_URL` thành địa chỉ HTTPS mà điện thoại truy cập được qua proxy đến ứng dụng cục bộ. Khởi động lại ứng dụng và quét thử từng mã. Khi đổi địa chỉ, cần in lại mã.
- Trong sự kiện đang mở, mỗi trình duyệt ghi một nhóm 1–100 người. Quét lại để ghi số người rời điểm. Đổi thiết bị hoặc xóa dữ liệu trình duyệt có thể gây đếm trùng. Cán bộ cần đối chiếu tại chỗ. Lượt đi nhập tay chỉ trừ người đã ghi tay.
- Chọn tủ và từng loại vật tư để kiểm kê lần đầu. Sau đó ghi số lượng nhập hoặc xuất. Nếu tồn kho đã thay đổi, cập nhật danh sách và kiểm tra lại trước khi ghi.

### Diễn tập cục bộ

Chạy `npm run test:drill` với PostgreSQL cục bộ, tài khoản có quyền tạo database và cổng 3199 còn trống. Lệnh tạo database tạm, áp dụng migration, nạp dữ liệu mẫu, kiểm tra nghiệp vụ rồi xóa database tạm. Kịch bản thử ba lần gửi cùng một tin, hai chỉ huy tiếp nhận đồng thời và hai nhóm quét QR khi chỉ còn chỗ cho một nhóm.

Khi mất mạng, tin ghi hộ được giữ theo tài khoản trên trình duyệt. Trang đang mở thử lại khi có mạng và mỗi 30 giây khi đang hiển thị. Tin đã bị từ chối do sai sự kiện cần đối chiếu trước khi xử lý. Tin cũ chưa có thông tin tài khoản chỉ hiện cho admin và cần xác nhận trước khi gửi lại. Không xóa dữ liệu trình duyệt khi còn tin chờ.

## Hồ sơ đánh giá và bộ SQL tổng

- [Chức năng và phạm vi sử dụng](docs/Chao-gia-he-thong-PTDS-Hong-Bang.docx).
- [Cài đặt, dữ liệu, kiểm tra và phục hồi](database/release/README.md). Dùng [DBML cập nhật](database/release/current.dbml) hoặc [ERD](database/release/ERD.md) cho toàn bộ migration thay cho sơ đồ nền.

## Triển khai bản 032

1. Dừng ghi, giữ bản sao đã kiểm tra của phiên bản trước và lưu cấu hình bí mật riêng. Chạy `npm run db:backup` khi PostgreSQL cục bộ và công cụ sao lưu đã sẵn sàng. Cất cặp SQL trước nâng cấp ở nơi được kiểm soát vì lần sao lưu sau sẽ thay thế cặp hiện hành.
2. Kiểm tra đích DATABASE_URL, chạy `npm run db:migrate`, sau đó `npm run db:readiness`. Lệnh rà soát chỉ đọc dữ liệu, có thể in mã hồ sơ nội bộ. Kiểm tra cả các tài khoản chỉ huy chưa liên kết hồ sơ. Trên DB sạch, admin mở **Nhật ký và sao lưu → Kiểm tra dữ liệu và thiết lập chỉ huy** để tạo hồ sơ cho từng tài khoản đã được phê duyệt. Liên kết admin sau cùng rồi đăng nhập lại. Không gán quyền theo tên hiển thị.
3. Khởi động lại máy chủ, kiểm tra đăng nhập từng vai trò. Cán bộ tổ vào **Hồ sơ và công việc → Lệnh gửi đến tổ** để xác nhận và báo cáo. Ban chỉ huy có thể ghi hộ, xem người thao tác và phân biệt phản hồi trực tiếp.
4. Trong **Cầu cứu**, tiếp nhận tin rồi chọn **Lập phiếu cứu hộ** hoặc **Hoàn thành tại chỗ**. Phiếu cần xác minh, phân công đội và nhập kết quả trước khi đóng. Lượt đến điểm sơ tán được ghi riêng.
5. Nếu phải quay lui, giữ lại dữ liệu phát sinh để đối soát, phục hồi cặp trước nâng cấp sang DB mới, kiểm tra báo cáo rồi chuyển cấu hình và mã nguồn về phiên bản tương ứng. Không chạy bản mới trên DB thiếu migration 032.

`npm run test:drill` kiểm tra nghiệp vụ, khôi phục, lỗi ghép cặp SQL và lỗi thay tệp. `npm run test:browser` cần Playwright và Chromium đã cài, có thể chỉ định đường dẫn module bằng PLAYWRIGHT_MODULE. Dùng cổng 3291 trống và PostgreSQL cục bộ có quyền tạo DB. Phép thử chủ động chặn tải nền bản đồ và tắt service worker để kiểm tra hàng chờ ở trang đang mở.


## Kiểm thử nội bộ trước khi triển khai

- `npm test` kiểm tra 16 trường hợp nền. `npm run test:handover` cần Playwright và Chromium đã cài, PostgreSQL cục bộ có quyền tạo DB, các cổng 3199, 3291 và 3297 trống. Có thể chỉ định PLAYWRIGHT_MODULE và PLAYWRIGHT_BROWSERS_PATH. Trên macOS/Linux, chạy `QA_LOAD=1 npm run test:handover` để thêm thử tải.
- Kiểm tra production chạy trên DB riêng, thêm tổ có tọa độ rồi khởi động lại, chặn ghim mẫu và ghim chưa duyệt, từ chối tọa độ xác nhận sai. Bộ nghiệp vụ, trình duyệt và phân quyền mỗi bộ dùng DB mới từ install.sql, tự tạo hồ sơ thử bằng API và khởi động lại trước khi kiểm tra. Chạy thêm `npm run test:drill`, `npm run test:browser`, `npm run test:roles` không bật CLEAN_INSTALL để kiểm tra dữ liệu mẫu.
- Kết quả cục bộ gồm 102 lượt kiểm tra API đọc, 138 lượt mở trang ở 360, 820 và 1440 px cho sáu vai trò. Đã kiểm tra PIN, xác thực bổ sung, khóa và đổi tổ, thu hồi phiên, quyền nhập và xóa, phân công cứu hộ, duyệt và phát lệnh, phản hồi, đồng bộ lại, giới hạn chỗ và QR, báo cáo, khôi phục 39 bảng, lỗi sai cặp và lỗi thay tệp. Lượt thử tải riêng với 12 phiên của ba tài khoản chỉ huy có 720 lượt đọc tình hình, p95 30 ms. Đây là phép đo localhost ngắn hạn.
- Chưa kiểm thử từng tổ hợp CRUD và tệp CSV trên từng thiết bị. Chromium giả lập kích thước, chặn dịch vụ ngoài và tắt service worker trong bài thử giao diện.

## Cài mới và xác minh ghim dành cho đội kỹ thuật

1. Chuẩn bị Node.js 24, PostgreSQL có bộ công cụ cùng phiên bản máy chủ, tạo database trống tên riêng cho khách. Chạy `npm ci`. Dùng tệp mẫu .env.example để tạo .env. Điền DATABASE_URL, ba mật khẩu riêng và MFA_KEY 32 byte dạng hex. Đặt NODE_ENV=production và APP_PUBLIC_URL bằng địa chỉ HTTPS công khai, không kèm đường dẫn. Đặt máy chủ web sau proxy HTTPS chuyển tới localhost, tắt đệm phản hồi cho hai đường dẫn SSE /api/updates và /api/public-updates.
2. Chạy `psql -X -v ON_ERROR_STOP=1 -d TEN_DB -f database/release/install.sql` trên đúng máy chủ. Không nạp dữ liệu demo. Với DB đã có lịch sử, sao lưu rồi chạy `npm run db:migrate` thay cho install.sql.
3. Chạy `npm start`. Đăng nhập admin, vào **Nhật ký và sao lưu → Kiểm tra dữ liệu và thiết lập chỉ huy**. Đối chiếu quyết định phân công, tạo liên kết thuky, chihuypho rồi admin. Liên kết admin sẽ yêu cầu đăng nhập lại. Chỉ tạo một lần cho mỗi tài khoản. Nếu chức danh đã có hồ sơ, dừng và đối chiếu để tránh trùng. Đổi mật khẩu ban đầu theo từng tài khoản.
4. Nhập tổ, điểm sơ tán, tủ, đội và cán bộ. Xác minh vị trí ngoài thực địa, ghi sức chứa, người phụ trách và kiểm kê. Dùng mã kích hoạt riêng cho từng cán bộ, kiểm tra phạm vi tổ và thiết bị nhận tin.
5. Chạy `npm run db:readiness`. Danh sách trống chưa thay thế biên bản khảo sát. Với DB nâng cấp, cột demo_area_id cũ là khóa liên kết. Nguồn ghim dùng marker_origin. Ghim cũ ở trạng thái review, phải đối chiếu từng ghim với hồ sơ đã ký trước khi chạy `npm run db:verify-marker -- MA_TO VI_DO KINH_DO "NGUOI_XAC_NHAN"`. Lệnh chỉ chấp nhận tọa độ trùng và ghi nhật ký. Không chuyển hồ sơ diễn tập thành dữ liệu thật bằng cách đổi nhãn.
6. Cấu hình BACKUP_MIRROR_DIR tới thư mục riêng trên ổ độc lập đã gắn và có quyền hạn chế, hỗ trợ hard link. Kiểm tra mount trước khi chạy. `npm run db:backup` cần quyền tạo DB tạm. Thực hiện phục hồi trên máy khác theo [hướng dẫn SQL](../database/release/README.md), kiểm tra tài khoản và báo cáo. Lưu khóa cấu hình riêng. Đối chiếu mã cặp ở hai vị trí sau mỗi đợt sao lưu. Nếu cần quay lui, đóng ghi, giữ dữ liệu mới để đối soát và khôi phục đúng cặp SQL cùng phiên bản ứng dụng tương ứng.
