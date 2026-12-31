# Sổ tay Phòng thủ dân sự Hồng Bàng

[Theo vai trò](#use) · [Cài đặt](#local) · [Phát triển](#dev) · [Vận hành](#ops) · [Render và Neon](#deploy) · [Vẽ ERD](#erd)

<a id="use"></a>

## Từ tin báo đến bàn giao ca

Tài liệu dành cho người dân, cán bộ tại tổ và Ban Chỉ huy. Đội kỹ thuật cài đặt, cấu hình và bảo trì hệ thống. Người sử dụng chỉ cần mở địa chỉ website do đơn vị cung cấp.

### 1. Chọn đúng tài khoản

| Người sử dụng | Bắt đầu từ đâu | Việc chính |
|---|---|---|
| Người dân | Cổng thông tin, không cần tài khoản | Xem thông báo, báo tình trạng và tìm điểm sơ tán |
| Tổ trưởng TDP, tổ đội trưởng dân quân | Đăng nhập bằng số điện thoại và PIN | Xem tin theo tổ, xác nhận lệnh và gửi kết quả |
| Phó Trưởng ban (chihuypho) | Đăng nhập → Ban chỉ huy | Điều phối, duyệt và phát lệnh |
| Trưởng ban (truongban) | Đăng nhập → Ban chỉ huy | Điều hành, phê duyệt, phát lệnh và báo cáo |
| Super Admin (admin) | Đăng nhập → Ban chỉ huy | IT cơ sở quản lý hồ sơ, tài khoản, danh mục, nhập CSV và sao lưu. Được thao tác lệnh như hai lãnh đạo |
| Lực lượng tại chỗ | Cổng thông tin như người dân | Xem tin công khai và gửi tình hình |

**Chạy thử hội thi trên máy đã cấu hình.** Dùng `npm run demo` với `.env.contest.local` trỏ tới PostgreSQL local riêng có hậu tố `_demo`. Ba tài khoản `admin`, `truongban`, `chihuypho` có cùng quyền. Người lập lệnh vẫn cần người khác duyệt. Tài khoản thư ký cũ bị vô hiệu hóa và hồ sơ được giữ để đối chiếu lịch sử. Mở **Thông tin và tuyên truyền** để soạn tin. Trang chủ có bài báo lưu trữ và thông báo của BCH ở hai mục riêng. Bản đồ mở trên nền đường phố, có đường dự phòng ngoại tuyến.

**Nâng cấp nhánh hội thi.** Cấu hình `COMMANDER_PASSWORD` riêng, chạy `npm run db:migrate` để áp dụng migration 040 và 041, sau đó `npm run build`. Tài khoản `admin` giữ thông tin đăng nhập IT, hồ sơ Trưởng ban liên kết sang `truongban`. Đăng nhập lại sau nâng cấp. Mã vai trò cũ `THUONG_TRUC_DAN_SU` được giữ để tương thích, hiển thị là Tổ đội trưởng dân quân. Rà soát phân công thực tế trước khi dùng.

**Dữ liệu hội thi.** Trên PostgreSQL local riêng có tên kết thúc bằng `_demo`, chạy `npm run db:seed:demo` để có các ghim nháp giả định và một sự kiện diễn tập đã kết thúc. Vào Báo cáo sơ bộ, chọn sự kiện mưa lớn. Các số liệu, sức chứa và vị trí mẫu cần được đối chiếu trước khi vận hành.

**Lần đầu đăng nhập chỉ huy.** Đổi mật khẩu khởi tạo, đăng nhập lại và làm theo hướng dẫn Authenticator khi vận hành chính thức. Giữ kín mã QR thiết lập và mã xác thực.

**Lần đầu đăng nhập tại tổ.** Nhập số điện thoại đã đăng ký và mã kích hoạt 6 số do admin cấp riêng. Mã có hạn 15 phút và chỉ dùng một lần. Khi được yêu cầu, nhập lại mã rồi đặt và xác nhận PIN cá nhân trong 5 phút. Nếu hủy hoặc hết hạn, liên hệ admin cấp mã mới. Nếu đã bật xác thực hai bước, nhập thêm mã từ ứng dụng xác thực.

**Trên điện thoại.** Dùng thanh dưới để mở các mục thường dùng, chọn **Thêm** để xem phần còn lại. Trên máy tính, dùng menu bên trái. Bấm **Địa bàn và cứu hộ** để mở ba danh mục con. Chọn tên tài khoản để vào **Hồ sơ và công việc**, xem **Thông báo** hoặc **Đăng xuất**. Nếu bị đổi tổ, khóa tài khoản hoặc cấp lại mã, hãy đăng nhập lại và kiểm tra địa bàn trước khi thao tác.

### 2. Người dân gửi tin và xem kết quả

1. Mở **Cổng thông tin → Báo tình trạng của tôi**. Kiểm tra sự kiện đang tiếp nhận.
2. Chọn **An toàn** hoặc **Cần hỗ trợ**, nhập số người và chọn tổ. Nếu có thể, bấm **Đính kèm vị trí của tôi**. Nếu không bật được vị trí, ghi rõ địa chỉ và mốc dễ nhận biết.
3. Ghi nhu cầu cụ thể, ví dụ “Hai người ở tầng hai, một người cần hỗ trợ di chuyển”. Bấm **Gửi yêu cầu hỗ trợ** hoặc **Báo an toàn** một lần.
4. Kiểm tra kết quả gửi và giữ kín mã tra cứu. Mở **Tin báo của tôi · Tra cứu và cập nhật** để xem tiến độ. Trước khi cán bộ tiếp nhận, có thể thay đổi số người hoặc trạng thái. Khi đã tiếp nhận, liên hệ trực ban nếu thông tin thay đổi.
5. Nếu mất mạng, tin chờ trên máy chưa được xác nhận đến trực ban. Giữ trang mở hoặc mở lại sau khi có mạng, chọn **Gửi lại tin đang chờ** và kiểm tra biên nhận. Không tạo tin mới chỉ vì phản hồi chậm. Khi cần trợ giúp khẩn cấp, liên hệ trực tiếp lực lượng tại địa phương.

**Tìm điểm sơ tán.** Chọn **Xem điểm sơ tán** hoặc mở **Bản đồ chung** và chạm biểu tượng ngôi nhà. Đối chiếu tên, địa chỉ và hướng tiếp cận. Nếu nền bản đồ lỗi, chọn **Thử lại** hoặc **Danh sách điểm sơ tán**. Xác nhận điểm đang mở và tuyến đi an toàn với cán bộ địa phương. Ghim ước tính không xác nhận đường đang đi được.

### 3. Cán bộ tổ nhận việc

1. Vào **Hồ sơ và công việc**. Kiểm tra tên, tổ và sự kiện. Nếu sai tổ, ngừng thao tác và báo admin.
2. Chạm cảnh báo tin mới hoặc mở **Thông báo**. Dùng **Bản đồ chung** để lọc tình trạng, tìm theo địa chỉ hoặc mốc. Tin thiếu tọa độ cần xác minh thêm. Đánh dấu đã đọc chỉ ghi nhận việc xem tin.
3. Trong **Lệnh gửi đến tổ**, đọc nội dung, đối chiếu tổ và thời hạn. Chọn **Xác nhận đã nhận lệnh**.
4. Sau khi thực hiện, nhập kết quả và chọn **Xác nhận hoàn thành**. Ghi rõ việc đã làm, số người đã hỗ trợ và việc còn cần phối hợp. Kiểm tra dòng **Đã báo cáo** trước khi rời trang.
5. Đăng ký thông báo nền trên thiết bị cá nhân nếu trình duyệt hỗ trợ. Sau khi đổi PIN, kiểm tra lại đăng ký. Nếu không nhận thông báo, mở lại trang và xác nhận với trực ban bằng kênh dự phòng.

### 4. Ban Chỉ huy điều hành một ca

#### Mở đợt và công bố thông tin

- Vào **Tổng quan**, kiểm tra **Sự kiện hiện tại**. Nếu chưa có, nhập tên và loại rồi chọn **Mở sự kiện**. Nếu đang trực cùng một đợt, chỉ thêm loại tình huống khi cần dùng chung số liệu.
- Vào **Hồ sơ và công việc → Công bố thông báo**, nhập tiêu đề và nội dung, kiểm tra thông tin dành cho công chúng rồi bấm **Công bố**. Không đưa mã truy cập và thông tin riêng của hộ dân vào thông báo.

#### Tiếp nhận và xử lý tin

1. Vào **Tiếp nhận cầu cứu**, đối chiếu tổ, mốc, số người và các tin tương tự. Bấm **Tiếp nhận**.
2. Nếu đã giải quyết xong và không điều đội, chọn **Hoàn thành tại chỗ**. Nếu cần điều đội, chọn **Lập phiếu cứu hộ**. Khi có phiếu, chọn **Mở phiếu cứu hộ** để tiếp tục.
3. Chọn **Xác minh**, chọn đội sẵn sàng rồi bấm **Phân công**. Nhập kết quả thực tế trước khi chọn **Kết thúc**. Phiếu đã liên kết sẽ cập nhật trạng thái tin gốc.
4. Nếu nhận tin qua điện thoại, tìm tin tương ứng trước. Chỉ dùng **Nhập hộ tin nhận qua điện thoại** khi chưa có tin để xử lý. Đóng phiếu không tự ghi lượt vào điểm sơ tán.

#### Soạn, duyệt và phát lệnh

1. Mở **Lệnh điều hành**, nhập tiêu đề và nội dung. Chọn từng tổ, cả cụm hoặc **Chọn tất cả tổ**. Đối chiếu số nơi nhận trước khi **Lưu lệnh nháp**.
2. Chỉ huy trưởng hoặc Chỉ huy phó khác người lập mở lệnh và chọn **Duyệt lệnh**. Kiểm tra lại rồi chọn **Phát lệnh**.
3. Theo dõi từng tổ đã xác nhận và đã báo cáo. Khi nhận phản hồi trực tiếp qua điện thoại, dùng chức năng ghi hộ đúng tổ và nêu nguồn thông tin. Hệ thống lưu tài khoản thực hiện. Chỉ đóng lệnh sau khi đủ báo cáo.

### 5. Quản lý địa bàn, lượt trú và vật tư

- **Tổ dân phố.** Tìm tổ, kiểm tra cán bộ phụ trách và ghim trên bản đồ. Báo admin khi địa chỉ hoặc tọa độ không đúng.
- **Điểm sơ tán.** Chọn đúng điểm → **Ghi lượt đến, đi và nhu cầu**. Chọn chiều, nhập số người và xác nhận. Khi dùng QR, đối chiếu tên điểm, số người và nút xác nhận đến hoặc rời điểm. QR chỉ ghi nhận tự khai. Cán bộ kiểm đếm thực tế và ghi xác nhận mỗi lượt đến, đi đúng một lần, kể cả với người đã quét QR. Chỉ số đang trú và sức chứa còn lại chỉ dựa vào số đã xác nhận. Khi bị chặn do thiếu hoặc vượt sức chứa, kiểm tra số liệu và liên hệ người phụ trách.
- **Nhu cầu tại điểm.** Chọn nhóm vật tư, nhập số lượng và đơn vị rồi chọn **Ghi nhu cầu**. Ghi nhu cầu không đồng nghĩa đã cấp hàng.
- **Tủ cứu hộ tại cầu.** Chọn đúng cầu và vật tư. Dùng **Nhập** khi bổ sung, **Xuất** khi cấp phát, **Kiểm kê** khi ghi số thực đếm. Nếu có người vừa cập nhật, tải lại, đối chiếu tồn và lịch sử trước khi ghi tiếp.

Ví dụ, điểm có 120 chỗ ghi 35 lượt đến và 3 lượt đi thì đang có 32 người, còn 88 chỗ. Không cộng số người tự khai hoặc số người trong phiếu cứu hộ vào số đang trú.

### 6. Quản trị và kiểm tra dữ liệu

1. Admin mở **Nhật ký và sao lưu → Kiểm tra dữ liệu và thiết lập chỉ huy**. Nếu có tài khoản chưa liên kết, đối chiếu quyết định phân công rồi chọn **Tạo và liên kết**. Hồ sơ IT được liên kết khi áp dụng migration 041. Không tạo thêm nếu đã có hồ sơ cùng chức danh.
2. Vào **Cán bộ**, tìm theo tên, chức danh hoặc tổ. Khi thêm người, kiểm tra số điện thoại, chức danh và tổ. Khi thay người, ngừng phân công cũ trước khi thêm mới. Ưu tiên khóa tài khoản khi tạm ngừng công tác.
3. Chọn **Cấp mã kích hoạt** hoặc **Cấp lại mã**. Trao riêng cho đúng cán bộ. Mã chỉ hiển thị một lần. Cấp lại làm mất hiệu lực PIN và phiên cũ.
4. Khi nhập CSV, xuất danh mục làm mẫu. Giữ ID để sửa, bỏ trống ID để thêm mới. Kiểm tra số dòng thêm và sửa trước khi xác nhận. Sau đó chọn **Kiểm tra lại** và xử lý từng nhóm cảnh báo. Ghim cũ cần xác minh phải chuyển kết quả đối chiếu cho đội kỹ thuật.
5. Trong **Nhật ký thao tác**, lọc tài khoản và loại hoạt động. Chọn **Xem trang** để tra lượt truy cập hoặc **Không thành công** để tìm thao tác lỗi.
6. Khi cần tạo bản sao, admin bấm **Sao lưu hệ thống**, xác nhận và chờ kết quả. Nếu lỗi hoặc mất kết nối, kiểm tra nhật ký và báo đội kỹ thuật. Đội kỹ thuật quản lý nơi lưu và phục hồi dữ liệu.

### 7. Cuối ca và xử lý sự cố

- Mở **Báo cáo sơ bộ**, chọn sự kiện và phạm vi một hoặc nhiều tổ. Kiểm tra số liệu gốc, bổ sung số lượt và ghi lý do điều chỉnh trong nhận xét. Chọn **Xem trước**, sau đó **Chốt và lưu vào kho**. Mở kho phiên bản để in lại, lưu PDF qua hộp thoại in hoặc tải Word và Excel. Số lượt theo nhiệm vụ tách riêng khỏi kiểm đếm tại điểm trú. Trang tính điểm sơ tán chỉ có khi chọn toàn phường.
- Trong **Thông tin và tuyên truyền**, mở nguồn bản tin, nhập cảnh báo và xem trước. Mặc định diễn tập chỉ hiển thị tại chỗ. Chỉ bỏ chọn diễn tập khi có chủ đích công bố.
- Mở **Báo cáo sơ bộ**, chọn đúng sự kiện. So sánh số người theo tổ, tin chờ, phiếu đang mở, phản hồi lệnh và sổ tại điểm. Lưu phiên bản hoặc chọn **Xuất báo cáo CSV** theo nhu cầu.
- Khi đổi ca, chuyển danh sách việc còn mở cho người tiếp nhận. Chỉ chọn **Kết thúc sự kiện** tại **Tổng quan** khi đợt thực sự kết thúc. Nếu hệ thống báo còn việc, quay lại phân hệ liên quan để xử lý.
- Đăng xuất trên máy dùng chung. Khi báo lỗi, gửi đội kỹ thuật thời điểm, vai trò, tên màn hình, thao tác và thông báo lỗi. Che thông tin riêng trong ảnh. Không gửi mật khẩu, PIN, mã xác thực hoặc mã tra cứu.

<a id="local"></a>

## Chạy bản diễn tập trên máy cá nhân

Cần Node.js 24, npm và PostgreSQL 14 trở lên. Chạy các lệnh từ thư mục gốc của dự án. Chỉ dùng dữ liệu giả cho bản diễn tập.

### 1. Chuẩn bị cơ sở dữ liệu và cấu hình

Tạo một cơ sở dữ liệu PostgreSQL trống trên máy, ví dụ bằng lệnh sau nếu tài khoản hiện tại có quyền tạo cơ sở dữ liệu.

```sh
createdb ptds_demo
cp -n .env.example .env
```

Lệnh sao chép giữ nguyên tệp `.env` đã có. Mở tệp và kiểm tra các biến dưới đây trước khi chạy tiếp. Để dùng `.env`, hãy để `APP_ENV` chưa được đặt trong terminal. Nếu đặt `APP_ENV=development`, ứng dụng đọc `.env.development`.

| Biến | Giá trị cho bản diễn tập |
| --- | --- |
| `DATABASE_URL` | Ví dụ `postgresql://USER:PASSWORD@localhost:5432/ptds_demo`. Thay thông tin đăng nhập PostgreSQL và giữ hậu tố `_demo` cho tên cơ sở dữ liệu. |
| `NODE_ENV` | `development` |
| `COMMANDER_PASSWORD` | Mật khẩu khởi tạo riêng của `truongban` |
| `SUPER_ADMIN_PASSWORD` | Mật khẩu khởi tạo của `admin` |
| `DEPUTY_PASSWORD` | Mật khẩu khởi tạo của `chihuypho` |
| `MFA_KEY` | Khóa ngẫu nhiên 32 byte, biểu diễn bằng 64 ký tự hex. Có thể tạo bằng `openssl rand -hex 32`. |

Đặt ba mật khẩu khác nhau. Giữ riêng tệp `.env` và khóa MFA. Xem các tùy chọn khác trong [tệp cấu hình mẫu](../.env.example).

### 2. Cài đặt và nạp dữ liệu mẫu

```sh
npm ci --include=dev
npm run build
npm run db:setup:dev
npm run db:seed:demo
```

Nếu lệnh khởi tạo báo đã có bảng `areas`, hãy kiểm tra lại `DATABASE_URL` trước khi tiếp tục. Với hệ thống đang sử dụng, làm theo [hướng dẫn nâng cấp](#nâng-cấp-cơ-sở-dữ-liệu) và bỏ qua bước nạp dữ liệu mẫu.

### 3. Khởi động và đăng nhập

```sh
npm start
```

Mở [trang chủ](http://localhost:3000) và đăng nhập lần đầu bằng `admin` với mật khẩu đã đặt trong `SUPER_ADMIN_PASSWORD`. Kiểm tra kết nối máy chủ và PostgreSQL tại [healthz](http://localhost:3000/healthz). Nếu đã đổi `PORT`, thay `3000` trong cả hai địa chỉ.

Những lần chạy tiếp theo chỉ cần `npm start` nếu mã nguồn và các gói phụ thuộc chưa thay đổi.

<a id="dev"></a>

## Phát triển và kiểm thử

Khi chỉnh sửa mã, chạy hai lệnh đầu trong hai terminal riêng. Mở ứng dụng ở cổng của backend rồi tải lại trang sau khi Vite dựng xong giao diện.

| Lệnh | Công dụng |
| --- | --- |
| `npm run dev` | Tự khởi động lại máy chủ khi mã backend thay đổi. |
| `npm run dev:ui` | Theo dõi thay đổi frontend và dựng lại giao diện bằng Vite. |
| `npm test` | Chạy các bài kiểm thử nhanh. |
| `npm run lint` và `npm run format:check` | Kiểm tra mã và định dạng. |
| `npm run build` | Dựng giao diện một lần để kiểm tra bản phát hành. |
| `npm run test:handover` | Chạy bộ kiểm thử bàn giao sau khi đáp ứng [điều kiện kiểm thử](../database/release/README.md#kiểm-thử-nội-bộ-trước-khi-triển-khai). |


### Cấu hình môi trường

| Cấu hình | Cách dùng |
| --- | --- |
| Không khai báo APP_ENV | Đọc .env như trước. Biến của tiến trình được ưu tiên. |
| APP_ENV=development | Đọc .env.development. Dùng NODE_ENV=development và database cục bộ. |
| APP_ENV=test | Đọc .env.test. Chỉ dùng PostgreSQL thử nghiệm riêng. |
| APP_ENV=staging | Đọc .env.staging hoặc biến dịch vụ. Đặt NODE_ENV=production với URL, bí mật và database thử độc lập. |
| APP_ENV=production | Đọc .env.production hoặc biến dịch vụ. Đặt NODE_ENV=production. Giữ kiểm tra dữ liệu, HTTPS và MFA hiện hành. |

Chọn APP_ENV từ trình khởi chạy. Tệp môi trường của từng cấu hình độc lập. Không đưa thông tin kết nối, khóa MFA hoặc mật khẩu vào biến VITE_ hay Git. Với Render preview, giữ nguyên cấu hình bảo vệ bản thử và URL Neon trực tiếp. Xem [hướng dẫn quản trị](#deploy).

### Giao diện

- `frontend/src/main.js` gắn AppLayout vào body trước khi khởi tạo bản đồ và phiên. 13 view giữ các ID, URL hash, nhãn tiếng Việt, thứ tự điều hướng và điểm gắn của biểu mẫu P0/P1. Nhóm người dùng do máy chủ xác định. Backend kiểm tra quyền độc lập cho từng yêu cầu.
- `components` dùng phần tử HTML gốc, trạng thái bận, nhãn hỗ trợ truy cập, bảng số và hộp thoại. Tailwind chỉ tạo các utility đã chọn, không thêm Preflight. Vite ghép các tệp trong `frontend/src/styles/` theo thứ tự khai báo ở `vite.config.js` thành `/style.css` để giữ thứ tự áp dụng CSS và cập nhật bộ nhớ đệm ngoại tuyến.
- `composables` quản lý dữ liệu và vòng đời. Danh sách dùng khóa nghiệp vụ, bộ lọc tính theo dữ liệu đầu vào. Khi đổi sự kiện, không tái dùng trạng thái nhập lượt của sự kiện trước. Phiếu, lệnh, báo cáo, lịch sử thao tác và thẻ điểm sơ tán được chia chunk.
- Vue quản lý tiếp nhận tin người dân, định vị khi gửi tin, hộp thông báo, mở và kết thúc sự kiện, soạn lệnh, chọn tổ nhận, phiếu cứu hộ, thêm điểm và tổ. Khi kết nối SSE mở lần đầu, trang công khai tải thông báo, trạng thái tiếp nhận và bản đồ. Nếu kết nối chậm, trang tự bắt đầu tải sau một giây. Khi kết nối lại, trang lấy dữ liệu mới.
- `services` gọi API thông báo và báo cáo. Module `services/api.js` tiếp tục gửi X-Incident-Id cho các thao tác yêu cầu. Các GET cùng URL trong cùng lượt đồng bộ dùng chung Promise. Không lưu kết quả GET qua các lượt cập nhật SSE.
- `useApplication` khởi tạo phiên sau khi Vue gắn giao diện. Các màn hình dùng hash để điều hướng và chia sẻ trạng thái qua composable. Đọc dữ liệu biểu mẫu bằng `v-model` và dùng template ref khi cần điều khiển phần tử.
- `LeafletCanvas.vue` quản lý bản đồ dùng chung. Khi chuyển sang trang không có bản đồ, component gỡ bản đồ, bộ theo dõi kích thước, bộ hẹn giờ và các sự kiện của bản đồ. Đăng ký lớp bản đồ bằng `mapLayer` hoặc `onMapReady` trong `src/maps/leaflet.js`.
- `services` chứa các hàm gọi API, SSE, nhập xuất CSV và hàng đợi ngoại tuyến. Vite vẫn xuất `/data/outbox.js` để service worker và trang dùng chung cơ chế gửi lại tin.

#### Quy ước giao diện

Các component nằm trong mã nguồn dự án, theo cách tổ chức của [shadcn-vue](https://www.shadcn-vue.com/docs/components/dialog). Giữ màu và kiểu nhận diện từ CSS hiện có. Dùng phần tử dialog của trình duyệt, đặt tên qua aria-labelledby, ưu tiên nút hủy khi xác nhận và trả tiêu điểm khi đóng. Nút bận vô hiệu hóa thao tác lặp, có aria-busy và tôn trọng tùy chọn giảm chuyển động.

Nhóm Địa bàn và cứu hộ gồm liên kết tới các trang hash riêng. Giữ vai trò navigation và aria-current. Mũi tên trái, phải, Home và End chuyển tiêu điểm, Enter mở trang, Escape đóng nhóm. Tìm cán bộ hiển thị số kết quả và chiếm cả hàng trên điện thoại.

`CatalogFields.vue` nhận bản ghi từ sự kiện `catalog-edit`. Thay bản ghi tạo lại các trường để giá trị cũ không đi theo. Chức danh và trạng thái công tác quyết định yêu cầu tổ và điện thoại. Backend kiểm tra lại khi ghi. Tên trường, cách chuyển số trống về null, CSV, API và quyền cập nhật tọa độ giữ như bản cũ.

### Mạng yếu và quay lui

Vite tạo index.html và sw.js cùng danh sách tài nguyên trong frontend/dist. Tệp JS và CSS có tên chứa hash được lưu lâu trên máy khách ngoài chế độ preview. Service Worker chỉ lấy tài nguyên cùng origin trong danh sách, ưu tiên cache với bundle đã định danh. Khi lỗi mạng, quá hạn hoặc lỗi 5xx, worker thử bản tĩnh đã lưu. Trình duyệt phải hoàn tất cài worker trực tuyến ít nhất một lần. API, phiên, phản hồi SSE và bản đồ bên ngoài không nằm trong danh sách. Giữ nguyên IndexedDB và localStorage khi chuyển phiên bản.

Chạy npm run build trước khi khởi động. Máy chủ chỉ phục vụ frontend/dist. Để quay lui, triển khai bản build đã kiểm thử trước đó. Giữ dữ liệu trình duyệt vì có thể còn tin chưa gửi.

### Backend và dữ liệu

server.js giữ thứ tự kiểm tra nguồn, xác thực, phân quyền và luồng SSE. middleware xử lý HTTP và tài nguyên tĩnh. routes phân luồng nghiệp vụ và tách truy vấn đọc. directory và notices tách truy vấn, xử lý và phản hồi. Zod kiểm tra cấu hình và giới hạn thông báo trước khi bỏ khoảng trắng. Trong `incidents`, controller chuyển yêu cầu thành tham số nghiệp vụ, service kiểm tra điều kiện và repository giữ khóa trong giao dịch. Khi còn tin hoặc lệnh cần xử lý, thao tác đóng sự kiện được hoàn tác. `directory/catalog.js` kiểm tra dữ liệu điểm và tổ trước khi ghi qua repository.

Trong `directory`, catalog-service kiểm tra quyền và số dòng, catalog-repository đọc và ghi trong giao dịch kèm nhật ký. staff-service dùng chung quy tắc ghi danh mục. Trong `reports`, repository đọc dữ liệu nhất quán bằng REPEATABLE READ, service nhóm theo tổ và tính phiên bản từ nội dung. Thời điểm đọc không làm đổi phiên bản.

Không có thay đổi DDL trong P2. Bộ xuất dựng database tạm và sinh lại SQL, DBML, ERD, số dòng ban đầu. Kiểm thử đối chiếu thứ tự cột với [từ điển](TU_DIEN_DU_LIEU.md). Xem [quy trình migration và hoàn tác](../database/release/README.md#hoàn-tác).

Rà soát tĩnh không thấy tên các bảng cabinet_reports, households, landmarks, legacy_bridges_022, order_templates, road_conditions, safe_reports, site_areas trong JavaScript backend ngoài thư mục maintenance. Có thể tồn tại phụ thuộc SQL, dữ liệu cũ hoặc báo cáo ngoài. Giữ nguyên các bảng và dữ liệu. Leaflet và markercluster được phục vụ dưới dạng tệp tĩnh nên vẫn cần trong dependencies. Thư viện build và kiểm tra mã chỉ cần trong giai đoạn build.

### Kiểm thử

Dùng PostgreSQL cục bộ thử nghiệm riêng với quyền tạo database, công cụ PostgreSQL cùng phiên bản và Playwright Chromium. Không dùng URL vận hành. Bài kiểm thử trình duyệt tự tạo và thu hồi database tạm.

| Lệnh | Phạm vi |
| --- | --- |
| npm run lint và npm run format:check | ESLint cho frontend, backend, test và cấu hình. Prettier cho toàn bộ backend, frontend và vite.config.js, trừ đầu ra build |
| npm run build và npm test | Build, kiểm tra tài nguyên offline, API, migration, báo cáo và chống lặp GET |
| node tests/upgrade-033.js | Nâng cấp 032 đến 036 và chạy lại |
| npm run test:browser và npm run test:roles | Dữ liệu diễn tập, 6 vai trò, 102 kiểm tra đọc, 138 lượt mở màn hình, kiểm kê, CSV, bản đồ |
| npm run test:handover | Chế độ production, cài SQL sạch, nghiệp vụ, QR, phục hồi, hàng đợi, trình duyệt, phân quyền |

`tests/catalog-drill.js` chạy trên bản Vue cài mới. Chỉ dùng database tạm. Bài kiểm tra thao tác tìm kiếm, đổi chức danh, xác nhận và hủy xóa, đối chiếu bản ghi sau khi tải lại danh mục. Các kiểm thử quyền API nằm trong `tests/business.integration.js`. Bài kiểm tra báo cáo xác nhận hoàn tác và trả kết nối khi truy vấn lỗi.

CI dùng PostgreSQL và Chromium. Bài mạng giới hạn dùng Chromium với độ trễ 150 ms, tải xuống 150.000 byte/giây và tải lên 75.000 byte/giây. Bài này đối chiếu tám biến màu gốc, chuyển trang, xoay màn hình và xác nhận mỗi API công khai nêu trên chỉ được gọi một lần khi khởi tạo. Trên bản Vue cài mới, `tests/write-drill.js` kiểm tra gửi một tin duy nhất, ghi lượt đến và đi, soạn lệnh, duyệt độc lập qua API và phát lệnh trên giao diện. Các bài cục bộ kiểm tra SSE, tải lại offline với worker thật, gửi lại đúng một lần và lỗi gửi thông báo nền. Dịch vụ bản đồ ngoài được chặn hoặc thay phản hồi trong kiểm thử. Cần nghiệm thu riêng GPS, camera quét QR, Web Push khi khóa màn hình, mạng di động yếu và giới hạn thực tế trên môi trường đích. Không dùng kết quả localhost làm cam kết về độ trễ trên Render hoặc Neon.

### Phạm vi P2.1 đến P2.4

- Vue quản lý ô OTP riêng theo từng biểu mẫu, số liệu tổng quan và danh sách địa chỉ bản đồ. Cả Leaflet và danh sách dùng chung quy tắc nhận biết địa chỉ cần xác minh. JavaScript dùng chung vẫn xử lý phiên, thiết bị, một số hộp thoại quản trị, bản đồ và tác nghiệp hiện trường.
- Báo cáo và nhật ký dùng UiSkeleton khi chờ dữ liệu. Phiên bản yêu cầu ngăn phản hồi cũ làm mất trạng thái tải của yêu cầu mới. Bảng sử dụng khoảng đệm dọc thống nhất và đường viền theo biến màu hiện tại.
- Vite tính phiên bản cache từ nội dung shell, manifest, biểu tượng, ảnh nền, Leaflet và MarkerCluster. Bộ nhớ đệm dữ liệu nghiệp vụ ngoại tuyến độc lập với cache tài nguyên giao diện.
- `operations/read-repository.js` tập trung truy vấn lệnh, phiếu và đội cứu hộ, điểm sơ tán, nguy cơ, phiên bản báo cáo và lịch sử tủ. `operations/schemas.js` kiểm tra đầu vào tạo lệnh và phiếu bằng Zod. Các giao dịch ghi vẫn giữ khóa, kiểm tra quyền và điều kiện sự kiện trong luồng xử lý hiện có.
- Đối chiếu trên PostgreSQL cài từ mã nguồn cho thấy bảy bảng trong danh sách rà soát có khóa ngoại liên quan. Bảng legacy_bridges_022 được đổi tên từ bridges tại migration 023. Không suy luận tình trạng sử dụng trên Neon từ số dòng cục bộ. Giữ nguyên cả tám bảng và các migration đã phát hành.

<a id="ops"></a>

## Vận hành và nâng cấp

### Truy cập bản thử và quản lý tài khoản

- Trên Render, khách mở trực tiếp [trang công khai](https://ptds-hongbang.onrender.com/#page/public). Chỉ dùng dữ liệu giả định. Cán bộ đăng nhập lần đầu bằng mã kích hoạt riêng do quản trị viên cấp.
- Chỉ trên cơ sở dữ liệu `_demo` cục bộ ngoài production, cán bộ chưa từng đăng nhập, chưa có PIN hoặc mã riêng dùng số điện thoại và `000000`. Mã chỉ được nhận một lần. Đặt PIN mới trong 5 phút, rồi đăng nhập lại. Nếu hủy hoặc quá hạn, quản trị viên cấp lại mã riêng. Trong vận hành thật, dùng mã riêng có thời hạn 15 phút.
- Trong **Hồ sơ và công việc → Thiết bị đăng nhập**, kiểm tra trình duyệt và thời gian đăng nhập trước khi thu hồi phiên khác. Mỗi lần đăng nhập là một phiên. Hai phiên có thể cùng thuộc một máy.
- Trong danh mục điểm sơ tán, chọn cán bộ đang công tác để liên kết người quản lý. Chuyển trách nhiệm trước khi cho cán bộ ngừng công tác. Trường liên hệ dự phòng giữ thông tin văn bản cũ.

### Nâng cấp cơ sở dữ liệu

1. [Sao lưu và thử phục hồi](../database/release/README.md) trước khi thay đổi dữ liệu.
2. Khi nâng cấp qua migration 036, kiểm tra các vai trò thiếu trong `work_roles`, các phân công trùng nhau có thời điểm kết thúc để trống và các bản ghi kết thúc trước lúc bắt đầu.
3. Chạy `npm run db:migrate` bằng tài khoản quản trị cơ sở dữ liệu.

Ràng buộc `local_assignment` áp dụng khi thêm hoặc sửa phân công. Sau khi đối chiếu dữ liệu lịch sử, kiểm tra toàn bộ bảng bằng câu lệnh sau.

```sql
ALTER TABLE staff_assignments VALIDATE CONSTRAINT local_assignment;
```

### Cấu hình và giám sát

- Cấu hình `UNIT_NAME`, `UNIT_LOGO` (URL HTTPS), `UNIT_COLOR` (màu hex có dấu # trong ngoặc kép) và `DUTY_PHONE` theo [.env.example](../.env.example). Khởi động lại sau khi thay đổi. HSTS bật khi `APP_PUBLIC_URL` dùng HTTPS. CSP cho phép CSS nội tuyến phục vụ bản đồ và biểu đồ.
- Nhật ký hỗ trợ tìm kiếm, lọc loại thao tác và đọc 50 dòng mỗi lần. `npm run logs:retention` xem trước dữ liệu quá `LOG_RETENTION_DAYS` (mặc định đề xuất 180 ngày). Chỉ chạy `npm run logs:retention -- --apply` sau khi chốt chính sách và sao lưu. Lệnh này xóa các dòng cũ trong `activity_log`. Không có lịch xóa tự động.
- Dùng `/healthz` để kiểm tra HTTP và PostgreSQL từ dịch vụ giám sát bên ngoài. `ALERT_WEBHOOK` nhận JSON có trường `text` khi có phản hồi 5xx, tối đa một lần mỗi phút mỗi tiến trình. Cần dịch vụ bên ngoài để báo khi máy chủ dừng hẳn.

### Kiểm thử trước khi triển khai

- CI chạy kiểm thử migration, nghiệp vụ, Chromium và phân quyền trên push và pull request. Với Render, chọn **After CI Checks Pass** nếu muốn chặn triển khai khi CI lỗi.
- `QA_LOAD=1 npm run test:roles` kiểm thử tải cục bộ với Playwright.
- `npm run test:cloud` dùng `.env.render`, mở 3 luồng SSE công khai và đọc 9 lần trên bản thử Render. Bài này chỉ kiểm tra kết nối và nhịp duy trì. Để xác minh cập nhật nghiệp vụ cần môi trường diễn tập riêng với nhiều máy và một thay đổi có kiểm soát.


### Môi trường

Dùng cơ sở dữ liệu, tên miền, khóa MFA, tài khoản và kho sao lưu riêng cho diễn tập. Render chỉ chấp nhận cấu hình preview có HTTPS và dấu hiệu dữ liệu mẫu. Không đưa dữ liệu thật vào bản preview. Máy chủ production từ chối các dấu hiệu diễn tập đã biết khi khởi động. Không dùng chung một database rồi đổi biến môi trường để chuyển chế độ.

Bản này thêm migration 033, giữ các cột cũ. Với cả preview và production, sao lưu, thử khôi phục rồi chạy `npm run db:migrate` bằng tài khoản quản trị trên đúng database trước khi triển khai. Cấp SELECT, INSERT, UPDATE, DELETE trên login_limits, login_sessions và help_jobs cho tài khoản ứng dụng. Máy chủ chỉ kiểm tra cấu trúc và quyền khi khởi động. Không cấp CREATE cho tài khoản chạy web. Sau nâng cấp, cán bộ phải kiểm đếm lại người đang trú vì lượt QR trước đây chỉ là tự khai. Mỗi người được cán bộ xác nhận đến và đi đúng một lần, kể cả đã quét mã. Mã thu hồi không thể dùng lại. Khi cấp lại, in và thay toàn bộ bản cũ.

Đặt DUTY_PHONE bằng số công vụ đã xác minh. Khi thiếu số, bản thử hiện 09076400xx dưới dạng văn bản. Bản chính thức yêu cầu APP_PUBLIC_URL dạng https://ten-mien-cua-don-vi (không có dấu / cuối), DUTY_PHONE_VERIFIED=1 sau khi đơn vị xác nhận số và TRUST_PROXY_HOPS từ 0 đến 8 (0 nếu không có proxy, production luôn phải khai báo, kể cả Render). Chạy npm run db:migrate để cài migration 044 trước khi cập nhật ứng dụng. Không thử gọi số khẩn cấp trong diễn tập. Chỉ đặt TRUST_PROXY_HOPS=1 nếu có đúng một proxy tin cậy trên mọi đường vào. Đối chiếu thực tế số proxy ghi nối tiếp X-Forwarded-For, đặt TRUST_PROXY_HOPS phù hợp và ngăn truy cập trực tiếp tới máy chủ. Local mặc định bỏ qua header này.

### Đăng bài lên cổng thông tin

Trong tài khoản Ban Chỉ huy, chọn **Tin bài → Thêm bài viết**. Nhập tiêu đề và nội dung, chọn một ảnh JPG, PNG hoặc WebP tối đa 12 MB. Có thể thêm chú thích hoặc nguồn ảnh. Trình duyệt chuyển ảnh sang JPEG với cạnh dài tối đa 1.600 px và dung lượng tối đa 750 KB. Chọn **Xem trước**, kiểm tra thông tin được phép công khai rồi chọn **Đăng bài** và xác nhận.

Bài mới vào mục Tin mới nhất. Chọn **Đặt làm tin nổi bật** trên bài đã đăng để thay bài nổi bật hiện tại. **Bỏ nổi bật** giữ bài trên cổng tin. Nếu chưa chọn bài, trang chủ chỉ hiển thị danh sách tin mới và tin khác. Chọn **Sửa bài** để sửa nội dung hoặc thay ảnh. Nếu giữ nguyên trường ảnh khi sửa, hệ thống giữ ảnh cũ. **Gỡ bài** sẽ xóa bài và ảnh khỏi cơ sở dữ liệu sau khi xác nhận. Đăng bài không phát cảnh báo.

Khi triển khai, chạy migration 044 và cấp quyền SELECT, INSERT, UPDATE, DELETE trên bảng `portal_articles` cho tài khoản ứng dụng. Cấu hình `DUTY_PHONE` riêng cho từng môi trường.

### Đăng nhập và tiếp nhận

Ở NODE_ENV=production, phải thay mật khẩu khởi tạo của từng tài khoản chỉ huy. Ngoài preview, tiếp tục đăng ký Authenticator và đăng nhập lại bằng mã mới. Bảo quản MFA_KEY riêng với SQL. Phiên thiết lập kéo dài 5 phút. Phiên thường kéo dài 60 phút, được gia hạn khi thao tác ghi có xác thực hoặc có tương tác bàn phím, chạm, chuột trong 15 phút cuối, tối đa 8 giờ. Sau khôi phục database, thu hồi phiên cũ trước khi mở truy cập.

Nhập sai sáu lần liên tiếp giới hạn theo tài khoản và địa chỉ nguồn. Thời gian chờ tăng dần đến 16 phút. Người cùng mạng có thể dùng chung địa chỉ. Tin khẩn được ưu tiên theo khai báo của người dân, cán bộ phải xác minh. Mốc cảnh báo đề xuất là 1 phút với tin khẩn, 3 phút với tin thường. Hàng đợi PostgreSQL thử gửi lại khi lỗi và bỏ thiết bị hết hiệu lực. Push cần thiết bị đã đăng ký và máy chủ đang chạy. Chỉ trạng thái tiếp nhận trong hệ thống xác nhận cán bộ đã nhận tin.

### Chính sách dữ liệu đề xuất

Chỉ thu số người, vị trí và mô tả cần thiết cho điều phối. Không yêu cầu giấy tờ cá nhân. Ban chỉ huy xem toàn phường, cán bộ tổ chỉ xem tin trong địa bàn được giao. Người dân giữ riêng mã tra cứu và liên hệ trực ban để đề nghị sửa hoặc xóa thông tin. Hạn chế xuất bản sao, ghi nhận người nhận và thu hồi quyền ngay khi đổi nhiệm vụ.

Sau lần đăng nhập đầy đủ, trình duyệt giữ cookie HttpOnly hb_device trong 30 ngày kể cả khi đăng xuất. Cookie chỉ cấp hạn mức thử riêng cho tài khoản đó. Đổi thông tin xác thực làm mất hiệu lực. Trên máy dùng chung, xóa dữ liệu trang sau ca trực. Quản trị viên có thể thu hồi bằng cách xóa các dòng trusted_devices của tài khoản.

Thời hạn mặc định là 90 ngày từ lúc đóng đợt hoặc hoàn thành tin ngoài đợt. Giữ tin ngoài đợt chưa hoàn thành. Xóa cả kết quả trực ban và số điện thoại trong nội dung tự do. Render thử chạy khi khởi động và mỗi 24 giờ khi máy chủ hoạt động. RETENTION_AUTO=0 tắt lịch. Với máy chủ thật, chỉ bật RETENTION_AUTO=1 sau khi duyệt chính sách. Chạy `node backend/src/maintenance/retention.js` để đếm dòng trong giao dịch chỉ đọc. Chỉ thêm `--apply` khi đơn vị đã phê duyệt thời hạn, kiểm tra nghĩa vụ lưu hồ sơ và không còn yêu cầu bảo toàn chứng cứ. RETENTION_DAYS thay đổi mốc này. Công cụ xóa tọa độ, mốc, mô tả, mã tra cứu ở tin dân, nội dung sao chép sang phiếu liên kết và danh sách tin dân trong phiên bản báo cáo. Tổng hợp vẫn được giữ. Rà riêng ghi chú tự do, hồ sơ lập tay, nhật ký, tệp xuất, dữ liệu trên thiết bị và bản sao. Không coi đây là tự động ẩn danh toàn hệ thống.

### Sao lưu

Máy quản trị cần PostgreSQL cục bộ để phục hồi thử. Tạo BACKUP_KEY ngẫu nhiên 32 byte dạng hex, riêng với MFA_KEY, đặt trong kho bí mật hoặc tệp .env.backup quyền 0600 ngoài Git và lưu bản khóa phục hồi ở nơi độc lập. Không gửi khóa kèm bản sao. Sao lưu dùng tệp SQL tạm quyền hạn chế, cần ổ đĩa mã hóa. Bản sao cũ dạng rõ cần xử lý riêng sau khi kiểm tra khôi phục.

- Chạy `npm run db:backup:watch` dưới trình quản lý dịch vụ trên máy quản trị. Thêm `-- --neon` cho Neon. Chỉ bật sau khi có quyền sao lưu. Tác vụ chạy ngay khi khởi động, lặp sau 24 giờ với local hoặc 7 ngày với Neon. Đổi chu kỳ bằng BACKUP_INTERVAL_DAYS. Nếu lỗi, thử lại sau 15 phút ở local hoặc sau 24 giờ ở Neon. Theo dõi nhật ký và dung lượng kho. Đặt BACKUP_MIRROR_DIR cho kho thứ hai.
- Dùng `npm run db:unseal -- đường-dẫn-thư-mục-id thư-mục-đích-riêng` để kiểm tra xác thực AES-GCM và lấy lại cặp SQL. Phục hồi vào database trống cách ly, thu hồi phiên, kiểm tra dữ liệu rồi mới chuyển dịch vụ.
- Đề xuất giữ 30 bản hằng ngày trong kho hạn chế truy cập, kiểm thử phục hồi mỗi tháng. Xóa theo quy trình của đơn vị khi hết hạn, kể cả kho phụ. Tác vụ không tự xóa bản cũ.


### Tài nguyên bản thử

Không chạy tác vụ giữ máy chủ thức. Khi không có tin, hàng đợi không truy vấn định kỳ. Tin mới đánh thức worker sau khi ghi thành công, tin tồn được kiểm tra khi tiến trình khởi động. Khi Render ngủ hoặc mất kết nối, lịch gửi lại có thể trễ. Không dùng bản miễn phí làm kênh trực khẩn cấp duy nhất.

Giữ NEON_APP_DATABASE_URL với tài khoản giới hạn riêng cho lệnh tạo cấu hình Render. NEON_DATABASE_URL chỉ dành cho máy quản trị. Không đưa BACKUP_KEY hoặc URL quản trị lên dịch vụ web.

Bản thử dùng một tiến trình. Hạn mức gửi công khai tính theo IP và loại tin trong tiến trình. Khi tăng số máy chủ cần chuyển bộ đếm này sang kho dùng chung. Bộ đếm đăng nhập và phiên đã dùng PostgreSQL. Nâng cấp này yêu cầu đăng nhập lại do ràng buộc môi trường trong phiên.

<a id="deploy"></a>

## Bản thử trên Render và Neon

[Website](https://ptds-hongbang.onrender.com) · [GitHub](https://github.com/MarcusTr98/System-PTDS-PHB) · [Render Dashboard](https://dashboard.render.com/) · [Neon Console](https://console.neon.tech/)

**Cập nhật giao diện hoặc backend** — xem mục 2. **Thay đổi database** — đọc mục 5 trước khi đẩy code. **Chuẩn bị trình diễn** — xem mục 7.

Các mốc demo dưới đây là lịch sử. Kiểm thử hiện tại dùng `codex/hoi-thi-ptds`. Khi phát hành P2 được phê duyệt, build bằng `npm ci --include=dev && npm run build`, khởi động bằng `npm start`. Chạy migration đến 039 trước khi khởi động bản mới. Xem [quy trình kiểm thử và quay lui](#dev).

### 1. Hệ thống đang chạy ở đâu?

| Thành phần | Nơi lưu và cách xem |
|---|---|
| Mã nguồn | GitHub, nhánh dự kiến triển khai là `codex/render-preview` |
| Frontend, Node.js, API, real-time SSE | Render → Web Service → Events và Logs |
| Dữ liệu online | Neon PostgreSQL tại Singapore. Mở project, chọn đúng branch và database trong Tables hoặc SQL Editor |
| Dữ liệu phát triển | PostgreSQL trên Mac, được chọn bằng `DATABASE_URL` trong `.env` |
| Phiên đăng nhập và kết nối SSE | Phiên ứng dụng nằm trong `login_sessions` trên PostgreSQL. Kết nối SSE nằm trong tiến trình Node.js |
| Bản sao thủ công | `backups/` cho local và `backups/neon/` cho online trên máy thực hiện sao lưu |

Trình duyệt kết nối qua HTTPS tới Render. Backend kết nối PostgreSQL trên Neon qua TLS. Có thể tắt máy Mac. Lệnh `npm start` vẫn dùng PostgreSQL riêng trên máy. Để dùng chung dữ liệu với Render, dùng chế độ dưới đây. Nhánh GitHub quản lý code, nhánh Neon quản lý dữ liệu. Đổi nhánh Git không đổi database.

#### Mở trên máy với dữ liệu chung

- Chạy `npm run build` rồi `npm run start:shared` và mở [localhost:3003](http://localhost:3003/). Lệnh dùng tài khoản ứng dụng từ `.env.render`, kiểm tra đích Neon với `.env`, chỉ lắng nghe trên máy cá nhân. Khi thay mã, cần build và khởi động lại.
- Cổng 3003 và Render thao tác trên cùng database. Sửa, gỡ hoặc đăng tin có hiệu lực trên dữ liệu chung. Không dùng cổng này để thử ghi, phát cảnh báo hay thử xóa. Không tự nhập dữ liệu cũ từ PostgreSQL riêng. Khi phiên bản mã hai bên khác nhau, chỉ các chức năng được cả hai phiên bản hỗ trợ mới cùng hiển thị. Tải lại để đọc thay đổi nếu phiên bản cũ chưa phát thông báo cập nhật qua PostgreSQL.
- Để xem dữ liệu công khai mà không ghi, chạy `npm run preview:readonly` rồi mở [localhost:3002](http://localhost:3002/). Không gửi tệp môi trường hoặc bản sao lưu lên Git.
- Kiểm thử trên database riêng theo hướng dẫn kiểm thử. Không thay `DATABASE_URL` trong `.env` bằng địa chỉ Neon.

### 2. Cập nhật website đang chạy

Trong Render, chọn dịch vụ → **Settings → Build & Deploy**. Kiểm tra đúng repository, **Branch** là `codex/render-preview` và **Auto-Deploy** là **On Commit** nếu muốn tự triển khai sau mỗi lần push. Nếu chọn **Off**, dùng **Manual Deploy → Deploy latest commit**. Nếu chọn **After CI Checks Pass**, cần có kiểm thử CI chạy và đạt. [Cơ chế deploy của Render](https://render.com/docs/deploys).

Chạy tại thư mục gốc dự án. Trước khi bắt đầu sửa, kiểm tra `git status`. Nếu đang có thay đổi dở ở nhánh khác, lưu công việc trước khi chuyển nhánh.

```bash
git status -sb
git switch codex/render-preview
git pull --ff-only origin codex/render-preview
```

Sau khi sửa, chỉ chọn đúng tệp cần đưa lên. Ví dụ dưới đây dành cho một thay đổi CSS. Thay đường dẫn và nội dung commit theo công việc thực tế.

```bash
npm test
git status --short
git add -- frontend/src/styles/
git diff --cached --stat
git diff --cached
git commit -m "Tối ưu giao diện trên điện thoại"
git push origin codex/render-preview
git rev-parse --short HEAD
```

Nếu kiểm thử lỗi hoặc có file ngoài dự kiến, dừng trước khi commit. Không ép push. Không commit mật khẩu, SQL sao lưu, hồ sơ cá nhân hay tài liệu khách hàng chưa duyệt.

Trong **Render → Events**, so mã commit với kết quả lệnh cuối. Chờ **Live**, kiểm tra [healthz](https://ptds-hongbang.onrender.com/healthz) rồi thử đăng nhập và mở dữ liệu. Healthz chạy `SELECT 1` với thời hạn 3 giây. Kiểm tra riêng dữ liệu và quyền truy cập. Push riêng lên `main` không cập nhật dịch vụ nếu Render đang theo dõi nhánh demo.

### 3. Chuyển GitHub sang Private

1. Kiểm tra dịch vụ dùng GitHub đã liên kết hay chỉ dùng URL repository công khai. Nếu là URL công khai, chuyển sang kết nối GitHub có xác thực trước.
2. Trong GitHub → Settings → Applications → Installed GitHub Apps → Render → Configure, kiểm tra quyền truy cập đúng repo `System-PTDS-PHB`. Nếu thuộc tổ chức, có thể cần quản trị viên tổ chức cấp quyền.
3. Trong repository → Settings → General → Danger Zone → Change repository visibility, chọn Private khi đã sẵn sàng.
4. Chạy thử Manual Deploy ngoài giờ demo. Kiểm tra log lấy mã nguồn và mã commit. Nếu lỗi quyền, kết nối lại GitHub và kiểm tra quyền của tài khoản triển khai.

GitHub Private chỉ giới hạn người xem mã nguồn. Website vẫn có địa chỉ Internet và lớp đăng nhập riêng. Nếu bí mật từng bị công khai, cần thay bí mật đó. [Kết nối Render với GitHub](https://render.com/docs/github).

### 4. Dựng lại bản demo khi cần

**Neon** — tạo project ở Singapore, chọn PostgreSQL 18 nếu có, chọn Just Postgres for now. Website đã có xác thực và SSE. Trong Connect, chọn đúng database, tắt Connection pooling để lấy URL trực tiếp. Không gửi URL qua chat.

| Biến hoặc tệp | Công dụng |
|---|---|
| `.env` → `DATABASE_URL` | PostgreSQL cục bộ |
| `.env` → `NEON_DATABASE_URL` | Kết nối quản trị Neon dùng từ máy được tin cậy để nhập và sao lưu |
| `.env.render` → `DATABASE_URL` | Kết nối cho ứng dụng bằng tài khoản Neon giới hạn quyền |
| Render → Environment | Cấu hình thực sự được sử dụng online. Sửa file trên máy không thay đổi môi trường Render |

Chỉ khi cần sao chép từ máy lên **Neon trống**, kiểm tra đúng đích và quyền đưa dữ liệu lên cloud, sau đó chạy `npm run neon:import`. Công cụ hiện kiểm tra 39 bảng. Nếu schema thay đổi phải rà lại công cụ trước. Không chạy lại để đồng bộ hoặc cập nhật database đang dùng.

**Render** — chọn New Web Service, kết nối GitHub và cấu hình như sau.

| Trường | Giá trị |
|---|---|
| Branch | `codex/render-preview` |
| Region | Singapore nếu có |
| Runtime / Root Directory | Node / để trống |
| Build / Start | `npm ci --include=dev && npm run build` / `npm start` |
| Instance | Free cho bản demo |
| Health Check Path | `/healthz` |

Trong Environment, dùng Add from .env nếu có. Bản cấu hình riêng hiện tại có 8 biến gồm `NODE_VERSION`, `NODE_ENV`, `HB_MODE`, `DATABASE_URL`, `MFA_KEY`, `SUPER_ADMIN_PASSWORD`, `DEPUTY_PASSWORD` và `COMMANDER_PASSWORD`. Kiểm tra Node 24, `NODE_ENV=production`, `HB_MODE=preview`. Render cấp cổng và URL dịch vụ. Mã hiện tại kiểm tra tên miền HTTPS kết thúc bằng `.onrender.com` và dữ liệu diễn tập.

**Giữ file cấu hình đã tạo riêng.** Lệnh `npm run render:env` trong repo lấy URL từ `NEON_DATABASE_URL` cùng các bí mật local. Chạy lại để tạo file mới có thể đưa quyền quản trị lên web. Khi dựng lại, cấp tài khoản ứng dụng riêng, giữ khóa MFA tương ứng dữ liệu và kiểm tra từng biến trước khi triển khai. Không gửi file này cho khách.

### 5. Xem và nâng cấp database

Mở Neon Console → project → chọn đúng branch, database và schema `public`. Dùng Tables để xem hoặc SQL Editor để truy vấn. Có thể đối chiếu endpoint với cấu hình ứng dụng trên máy riêng mà không chia sẻ mật khẩu.

```sql
SELECT current_database(), current_user, pg_size_pretty(pg_database_size(current_database()));
SELECT count(*) FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
SELECT count(*) FROM public.schema_migrations;
SELECT count(*) FROM public.staff;
```

Khi nhập lần đầu có 39 bảng và 22 migration. Số dòng nghiệp vụ sẽ thay đổi theo sử dụng.

Push code không tự chạy migration. Khi cần đổi cấu trúc, sao lưu Neon, thử trên bản sao, xác nhận database đích và dùng quyền quản trị riêng. `npm run db:migrate` đọc `DATABASE_URL`, mặc định là local trên Mac. Không chạy `install.sql` lên database đang hoạt động. Ưu tiên thêm cột tương thích với bản cũ trước khi deploy code mới. Xem [hướng dẫn SQL](../database/release/README.md).

### 6. Sao lưu và xử lý lỗi

Trên máy quản trị có PostgreSQL cục bộ, công cụ PostgreSQL tương thích và quyền tạo database thử, chạy từ thư mục gốc:

```bash
npm run neon:backup
```

Chờ thông báo đối chiếu thành công. Giữ cùng cặp `backups/neon/01-schema.sql` và `backups/neon/02-data.sql`. Mỗi lần chạy có thể thay cặp trước. Nếu cần giữ nhiều mốc, lưu riêng từng cặp đã mã hóa ở kho độc lập. Lưu khóa MFA ở nơi an toàn riêng. `npm run db:backup` sao lưu local. Hiện chưa có lịch tự chạy.

| Hiện tượng | Kiểm tra |
|---|---|
| Deploy lỗi | Events, Logs, quyền GitHub, nhánh, Node, biến môi trường và kết nối Neon |
| Website lỗi sau deploy | Xem bản deploy thành công trước và cân nhắc Rollback. Quay lui code không hoàn tác dữ liệu |
| Mất phiên | Đăng nhập lại sau khi dịch vụ khởi động. Không đặt lại PIN người dùng chỉ vì mất phiên |
| Máy chủ hoạt động nhưng không có dữ liệu | Kiểm tra đúng endpoint, branch Neon, quyền ứng dụng và sự kiện đang mở |
| Cần khôi phục SQL | Phục hồi vào database trống riêng, đối chiếu dữ liệu và thử đăng nhập trước khi đổi kết nối |

### 7. Trước khi trình diễn

Render và Neon có thể tạm ngưng khi không có lưu lượng. Dự trù thời gian khởi động trước buổi trình diễn và kiểm tra hạn mức trong dashboard của từng dịch vụ. Dữ liệu PostgreSQL vẫn nằm trên Neon. File ghi lên ổ tạm Render có thể mất khi deploy hoặc khởi động lại. Xem [Render Free](https://render.com/docs/free) và [Neon PostgreSQL](https://neon.com/docs/reference/compatibility).

- Mở website trước 3–5 phút, không deploy sát giờ trình diễn.
- Khách mở trực tiếp trang công khai. Tài khoản nghiệp vụ vẫn cần đăng nhập. Cán bộ mới cần mã kích hoạt riêng do quản trị viên cấp.
- Kiểm tra trên điện thoại qua 4G và laptop. Mở bản đồ, danh sách điểm sơ tán, thử cập nhật trên sự kiện diễn tập và kiểm tra màn hình còn lại.
- Chuẩn bị slide dự phòng. Gói miễn phí chỉ phù hợp trình diễn có kiểm soát. Trước vận hành thật cần chốt hạ tầng, bảo mật, quyền lưu dữ liệu và phương án khôi phục với đơn vị sử dụng.

<a id="erd"></a>

## Vẽ ERD từ PostgreSQL

Mở [schema.dbml](../database/schema.dbml) trong dbdiagram.io hoặc xem [sơ đồ Mermaid](../database/release/ERD.md). Ở migration 042 có 43 bảng, 341 cột và 56 liên kết trong DBML. Khung nhìn `cabinet_directory` được mô tả riêng trong [từ điển dữ liệu](TU_DIEN_DU_LIEU.md).

- Trong Mermaid, PK đánh dấu thành phần khóa chính, FK là khóa ngoại, UK là ràng buộc duy nhất trên một cột. Xem khối `indexes` trong DBML để đọc khóa ghép.
- Nét liền khi khóa ngoại thuộc khóa chính của bảng con, nét đứt cho các quan hệ còn lại. Vòng tròn biểu thị số lượng tối thiểu bằng 0, vạch đứng là 1, chân quạ là nhiều.
- Một tin trong `citizen_status_reports` có thể chưa có phiếu cứu hộ. Vì `help_jobs.report_id` là duy nhất, mỗi tin có tối đa một phiếu.
- Một cán bộ có thể có nhiều phân công trong lịch sử. Chỉ mục `one_current_area` chỉ giới hạn các dòng có `ends_at IS NULL`. Giữ quan hệ một–nhiều giữa `staff` và `staff_assignments`.
- Sau khi thêm migration, chạy `npm run db:generate` với tài khoản PostgreSQL cục bộ có quyền tạo database tạm. Đối chiếu từ điển dữ liệu, cập nhật nếu cần rồi chạy `npm test`. Xem [SQL cài mới](../database/release/install.sql) để kiểm tra chỉ mục có điều kiện và các ràng buộc CHECK.

## Thử tải và bản đồ ngoại tuyến

- Cần initdb và pg_ctl trên PATH. Dùng SOAK_SECONDS=900 npm run test:load để đo thêm 15 phút đọc và bộ nhớ. Chạy npm run test:load để dựng cụm PostgreSQL tạm, thử khóa bảng, 300 kết nối SSE, 300 lần gửi, gửi lại và khởi động lại PostgreSQL. Đo riêng P95 của POST. Đo lại trên hạ tầng triển khai trước khi nghiệm thu.
- /livez kiểm tra tiến trình. /healthz cần truy vấn được PostgreSQL. PG_LOG_STATS=1 ghi số kết nối mỗi 30 giây. Điều chỉnh PG_STATEMENT_MS cho tác vụ bảo trì dài.
- Khi chạy nhiều tiến trình, bật PG_REALTIME=1 trên tất cả và đặt PG_LISTEN_URL tới cùng database qua kết nối trực tiếp hỗ trợ LISTEN. Dành thêm một kết nối mỗi tiến trình.
- Mở bản đồ trực tuyến trước để cài service worker và lưu điểm công khai. Dữ liệu đường tham khảo trong frontend/src/maps/roads.json thuộc © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), phân phối theo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Trích Overpass ngày 28/07/2026 trong khung 20.835–20.91 Bắc, 106.56–106.71 Đông, làm tròn 5 chữ số, nhóm đường nhỏ và đường chính. Cần kiểm tra phạm vi và tình trạng đường thực tế trước khi dùng. Không tải hàng loạt tile.

## Mạng dùng chung và máy dùng chung

Đăng nhập có hạn mức 120 yêu cầu mỗi phút mỗi IP và thời gian chờ tăng dần riêng cho từng tài khoản sau 6 lần thử thất bại. Tin công dân có hạn mức 150 lần gửi mỗi phút mỗi IP. Khi nhận 429, giữ nguyên mã gửi và chờ theo Retry-After. Cấu hình TRUST_PROXY_HOPS đúng số proxy tin cậy. Tin chờ lưu tại trình duyệt. Dùng hồ sơ trình duyệt riêng cho từng cán bộ, đồng bộ trước bàn giao máy. Kiểm tra tin chưa rõ người ghi bằng tài khoản quản trị. Không đưa hồ sơ thương mại vào Git.

## Trực ban ngoài đợt

Chạy npm run db:migrate bằng tài khoản quản trị trước khi cập nhật máy chủ. Cấu hình DUTY_PHONE bằng số đã được đơn vị xác minh và khởi động lại dịch vụ. Khi chưa mở sự kiện, người dân vẫn gửi được tin. Chỉ huy vào Tổng quan → Trực ban, chọn Tiếp nhận rồi xác nhận chuyển từng tin vào đúng sự kiện thực. Giờ gửi và người nhận được giữ nguyên. Tin ngoài đợt chưa kích hoạt push, cần trực màn hình. Khi mất mạng, chỉ coi là đã gửi khi có biên nhận máy chủ.

Nghiệm thu tại địa bàn với 3–5 người, gồm tổ trưởng và người lớn tuổi, trên điện thoại qua 4G trong môi trường diễn tập riêng. Để mỗi người tự gửi, từ chối GPS, nhập mốc, tra cứu lại tin và tìm số trực ban. Ghi thời gian, số lần cần trợ giúp và mã lỗi, không ghi thông tin cá nhân. Đạt khi tất cả tự gửi và đối chiếu đúng tin trên màn hình trực ban.

<a id="ban-do-word"></a>
## Bản đồ và biên tập báo cáo

### Người dân và cán bộ

1. Trên bản đồ chung, chọn **Vệ tinh** để xem ảnh Esri World Imagery, chọn **Đường phố** để quay lại OpenStreetMap. Ảnh có thể cũ, không dùng để kết luận tuyến đường đang an toàn. Khi ngoại tuyến chỉ dùng nền đường dự phòng. Nhà cung cấp ảnh nhận yêu cầu theo ô bản đồ đang xem.
2. Tại điểm sơ tán, quét QR, nhập số người và gửi. Dùng lại cùng trình duyệt khi rời điểm. Cán bộ đối chiếu người thực tế trước khi ghi lượt. Không cộng tự khai QR vào số đang trú đã xác nhận.
3. Người dân không có chức năng xuất CSV địa bàn. Dữ liệu công khai cần cho bản đồ vẫn hiển thị. Số gọi lại chỉ phục vụ xác minh theo quyền.

### Ban Chỉ huy

- Chọn **Địa bàn và cứu hộ**, mở tổ dân phố, điểm sơ tán hoặc tủ cứu hộ. Khi tạo mới, bấm bản đồ hoặc kéo ghim rồi kiểm tra tọa độ trước khi lưu. Trên bản đồ chung, dải biểu tượng nằm trong **Ghim, đường và vùng nguy hiểm**. Kiểm tra tên gợi ý và quyền công khai.
- Từ lệnh, mở **Xem báo cáo sơ bộ sự kiện**. Kiểm tra sự kiện, tổ và thời điểm chốt. Dùng bộ lọc tổ và trạng thái khi đối soát tin. Tin hoàn thành ở cuối danh sách.
- Chọn **Cập nhật tình hình thiệt hại** trong quá trình xử lý. Chỉ chọn báo cáo tổng hợp đánh giá khi kết thúc khắc phục. Ghi nguồn, đơn vị, thời điểm và mức xác minh. Thiếu dữ liệu không có nghĩa là thiệt hại bằng 0.
- Trong bản xem trước, **Sửa báo cáo** cập nhật dự thảo. **Chốt và lưu vào kho** ghi báo cáo vào kho. **Tải Word** tải bản sinh từ dữ liệu ứng dụng. **Sửa bản sao Word** mở bản sao riêng để chỉnh bố cục, bảng và chữ. Có thể mở DOCX tin cậy tối đa 10 MB. Chọn **Tải bản sửa** trước khi đóng. Không tự đồng bộ bản sửa vào kho. Không có đồng biên tập thời gian thực.
- Trước khi ký, xác minh đơn vị ban hành, số, ngày, người nhận, thẩm quyền ký, phụ lục chuyên ngành và cách ngắt trang trên máy in. Đối chiếu Điều 16–18 [Nghị định 200/2025/NĐ-CP](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/200-ndcp.signed.pdf) và Phụ lục I [Nghị định 30/2020/NĐ-CP](https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf). Chưa có xác nhận mẫu chuyên ngành riêng của địa phương.

### Quản trị

Cập nhật tên thật trong hồ sơ. Nếu tài khoản admin còn tên mặc định IT cơ sở thì có thể đặt ADMIN_DISPLAY_NAME trong môi trường máy chủ và khởi động lại. Không ghi thông tin cá nhân thật vào tệp mẫu. Trình DOCX dùng @docx-editor.dev/vue và WebAssembly tải từ cùng máy chủ. Kiểm tra trình duyệt, phông chữ và chính sách sử dụng ảnh nền trước khi vận hành.

### Thông tin và tuyên truyền

- **Tin bài** dùng cho bài viết kèm ảnh. BCH chọn bài nổi bật.
- **Thông báo** dùng cho lịch tập huấn, kế hoạch, thông tin chung.
- **Cảnh báo khẩn cấp** dùng cho nguy cơ cần người dân hành động ngay. Chọn nhóm nguy cơ, nhập khu vực, hướng dẫn và hạn. Diễn tập chỉ xem trước trên thiết bị. Khi muốn công bố, bỏ chọn diễn tập và xác nhận. Toàn bộ khách truy cập cổng đều thấy cảnh báo ngay dưới menu đến khi hết hạn hoặc BCH gỡ sớm. Phạm vi mô tả không lọc người nhận.
