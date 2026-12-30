# Kế hoạch chạy thử PTDS Hồng Bàng trên Internet

**Đề xuất cho anh duyệt** — Dùng máy của đội triển khai, một database thử độc lập và Cloudflare Tunnel có tên với một tên miền phụ được bảo vệ bằng Cloudflare Access. Mục tiêu là mở web bằng liên kết HTTPS trên điện thoại và máy tính, thử đủ ba nhóm người dùng qua mạng ngoài. Chưa công bố địa chỉ hay mở dịch vụ.

## Chọn phương án

| Phương án | Chi phí dự kiến | Phù hợp |
|---|---|---|
| Máy sẵn có, tên miền phụ và Cloudflare Tunnel có tên | Có thể không phát sinh tiền thuê máy hoặc phí Access cho nhóm nhỏ nếu đã có tên miền và đáp ứng điều kiện gói miễn phí. Vẫn cần điện, Internet và máy luôn thức. | Ưu tiên cho buổi demo có khách, kiểm tra QR, phiên đăng nhập và SSE qua HTTPS. Cần quyền cấu hình DNS. |
| Quick Tunnel tạm thời | Không cần mua tên miền cho buổi xem nhanh. URL tạm có thể thay đổi. | Chỉ xem giao diện với dữ liệu giả và giới hạn người xem. Không dùng để chốt real-time. |
| Máy chủ riêng do đội triển khai quản lý | Cần báo giá máy, tên miền và sao lưu sau khi biết tải và thời gian phục vụ. | Chọn nếu cần chạy liên tục, không phụ thuộc máy cá nhân hoặc muốn tổ chức thí điểm dài ngày. |

[Cloudflare Zero Trust](https://www.cloudflare.com/plans/zero-trust-services/) có gói miễn phí dành cho nhóm nhỏ dưới 50 người. [Quick Tunnels](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/) giới hạn 200 yêu cầu đang xử lý và không hỗ trợ Server-Sent Events. Website dùng SSE tại `/api/updates` và `/api/public-updates`. Phải kiểm tra thực tế luồng SSE trên tên miền thử. Việc trình duyệt tự tải lại dữ liệu theo chu kỳ không đủ để xác nhận SSE hoạt động.

## Trình tự triển khai dự kiến

1. **Chuẩn bị bản thử.** Dùng bản sao mã nguồn riêng. Không sao chép .env, thư mục backups hoặc dữ liệu đang vận hành. Tạo PostgreSQL riêng có tên kết thúc bằng _demo. Chỉ cấp quyền vào DB thử. Tạo bí mật đăng nhập, MFA_KEY và PORT riêng, ví dụ 3300. Dùng `npm ci`, `npm run db:setup:dev`, `npm run db:seed:demo` trên đích trống đã xác nhận. Khởi tạo tài khoản thử cho từng vai trò. Nếu muốn thử cấu hình production, dùng DB sạch khác theo install.sql, tạo danh mục giả bằng giao diện và giữ nguyên cơ chế chặn seed.
2. **Giới hạn người xem trước khi mở.** Chọn tên miền phụ, ví dụ demo-ptds.ten-mien-cua-anh. Tạo [ứng dụng Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/) cho toàn bộ hostname, chỉ cho phép email được mời. Kiểm tra cửa sổ ẩn danh bị chặn. Người dân trong buổi thử cũng qua lớp bảo vệ này, sau đó sử dụng cổng công khai không cần tài khoản nội bộ.
3. **Kết nối.** Đội kỹ thuật thiết lập [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/) tới `http://127.0.0.1:3300`. Chỉ định APP_PUBLIC_URL đúng URL HTTPS, không thêm dấu gạch chéo cuối. Không công bố cổng PostgreSQL, thư mục dự án hoặc máy chủ cổng 3000. Không lưu cache API. Bật chống ngủ máy trong thời gian thử. Kiểm tra giới hạn gửi tin do các yêu cầu qua tunnel có thể dùng chung địa chỉ proxy.
4. **Diễn tập.** Dùng hai điện thoại trên 4G và một máy tính trên Wi-Fi. Một máy gửi tin, một tài khoản tiếp nhận, tổ trưởng xác nhận lệnh. Thử thêm QR, từ chối GPS, tắt mạng rồi gửi lại, chuyển tài khoản và mở lại trang sau khi khóa màn hình.
5. **Kết thúc.** Dừng tunnel, thu hồi quyền truy cập và token, gỡ bản ghi DNS thử, đăng xuất thiết bị dùng chung. Đối chiếu dữ liệu và lưu biên bản đã loại thông tin riêng. Xử lý DB thử theo thời hạn được duyệt. Không chuyển DB diễn tập thành DB của khách.

## Tiêu chí duyệt buổi demo

- Mọi URL nhạy cảm đều bị chặn với người ngoài danh sách mời. Không có dữ liệu thật trên máy thử.
- Đăng nhập và đăng xuất đúng vai trò. Tổ A không thấy tin riêng của tổ B. Người lập không tự duyệt lệnh.
- Hai luồng SSE truyền sự kiện khi mở web. Ghi thời điểm gửi, nhận và hiển thị qua hai mạng. Kiểm tra lại sau khi mất mạng. Không ghi trùng tin, phiếu và lượt QR.
- Mã QR dẫn tới đúng hostname HTTPS. Thử thông báo nền trên thiết bị thật, ghi riêng kết quả iOS và Android. Có phương án liên lạc khi thiết bị không nhận được thông báo.
- Nếu kết nối không ổn định, dừng phiên Internet và chuyển sang trình diễn trực tiếp trên máy thử. Chưa xem kết quả demo là cam kết vận hành 24/7.

**Cần chốt trước khi mở** — Tên miền sẵn có và quyền DNS, máy chạy thử, danh sách email khách mời, thời gian mở và người trực kỹ thuật. Đội triển khai chịu trách nhiệm cấu hình, bảo trì và thu hồi quyền. Khách chỉ đăng nhập và thao tác nghiệp vụ.

## Kiểm tra bổ sung trước khi mở thử

- Dùng Node.js 24, npm ci và npm run build. Khởi động lại máy chủ sau khi build. Kiểm tra tệp .wasm trả về application/wasm, CSP giữ hạn chế thực thi script và cho phép WebAssembly.
- Kiểm tra số trực ban, chuỗi proxy, giới hạn kết nối, tài khoản quản trị, sao lưu và khôi phục. Không dùng dữ liệu thật để thử cảnh báo.
- Đối chiếu điều khoản và ghi nguồn Esri World Imagery, OpenStreetMap. Kiểm tra mất mạng và đường dự phòng. Mở bản sao Word, sửa và tải về bằng máy dự kiến dùng để in.
- Xem [sổ tay](docs/SO_TAY.md#ban-do-word) và [hướng dẫn cơ sở dữ liệu 042](database/release/README.md).
