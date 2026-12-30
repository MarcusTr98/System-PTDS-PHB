# Nghiệm thu bản cập nhật 042

Nhánh `codex/hoi-thi-ptds`, mốc đầu `d582131`. Các phép thử dùng PostgreSQL riêng, dữ liệu giả và Chromium headless. Chưa triển khai lên hệ thống công cộng.

## Kiểm tra bổ sung sau cập nhật giao diện và tài liệu

- Cài lại thư viện từ package-lock.json, build Vite, ESLint và Prettier đạt. Bộ kiểm thử ghi nhận 39 ca đơn vị, một ca tích hợp nghiệp vụ và 132 lượt kiểm tra quyền. Khôi phục thử và đối chiếu 43 bảng.
- Chromium trên cơ sở dữ liệu thử riêng kiểm tra chọn ghim ở ba danh mục, chuyển nền vệ tinh và đường phố bằng ảnh giả lập, sửa nội dung dự thảo, mở và xuất lại bản DOCX, đối chiếu nội dung trong XML. Không dùng kết quả này để xác nhận ảnh thực địa, máy in, thiết bị vật lý hoặc tính hợp lệ khi phát hành văn bản.
- Bộ soạn DOCX tải riêng khi cần. Vite cảnh báo tệp JavaScript lớn. Kiểm tra thời gian lần mở đầu trên mạng triển khai.
- [Hướng dẫn sử dụng](SO_TAY.md#ban-do-word). PPTX giữ nguyên phiên bản cũ.

## Kết quả lịch sử tại máy phát triển

| Phạm vi | Kết quả |
|---|---|
| Chất lượng mã | Lint, Prettier, build và kiểm tra khoảng trắng Git đạt |
| Đơn vị, tích hợp | 38/38 bài trong npm test và bộ test:business đạt trong test:drill |
| Phân quyền | 132 lượt đọc/ghi qua API trên 6 nhóm tài khoản đạt. Có kiểm tra gán tổ, số gọi lại và tra cứu công dân |
| Di chuyển dữ liệu | Nâng cấp từ 032, nhận diện đúng hai checksum lịch sử của 025 và 040, chạy lại và cài SQL sạch đạt |
| Khôi phục | Đối chiếu 43 bảng, đăng nhập và đối chiếu báo cáo sau khôi phục đạt |
| Trình duyệt | Kiểm tra các màn hình mẫu tại 320, 360, 390, 768, 1024 và 1440 px. Bản đồ tại 360×740 bắt đầu ở y≈158 px và cao 451 px |
| Mất mạng | Biểu mẫu cảm ứng mô phỏng lưu tin, hiện cảnh báo, đồng bộ lại và bỏ nội dung khỏi hàng chờ sau khi có biên nhận |
| Tải cục bộ | 300 yêu cầu song song chia trên 3 IP mô phỏng, 300 phản hồi 201, P95 141 ms. 300 kết nối SSE nhận được thay đổi. Kiểm thử ngừng và khởi động lại PostgreSQL đạt |
| Dung lượng | Dữ liệu đường giảm từ 620,76 xuống 226,71 KB, gzip từ 139,66 xuống 78,80 KB. JS chính tăng từ 292,44 lên 302,29 KB, gồm cả logic gửi tin để hỗ trợ mất mạng trước lần gửi đầu |

Bản cài mới và seed dùng tên mẫu. Các bản ghi đã cấu hình ở đơn vị và lịch sử Git không được viết lại. Tin có thể trùng được nhóm để cán bộ đối chiếu theo mốc hoặc tọa độ và khoảng cách thời gian giữa các tin liên tiếp tối đa 10 phút. Giữ nguyên từng mã báo và kết quả xử lý. Mốc 100 người chỉ dùng để nhắc kiểm tra. Khi không thể cung cấp GPS, mốc hay số gọi lại, người báo phải xác nhận ngoại lệ. Tin tồn từ ứng dụng cũ được giữ để đồng bộ.

## Điều kiện trước khi vận hành

1. Sao lưu và kiểm tra khả năng khôi phục. Chạy `npm run db:migrate` bằng tài khoản quản trị cho cơ sở dữ liệu hiện hữu trước khi khởi động bản mới. Chỉ dùng install.sql cho cơ sở dữ liệu trống. Ứng dụng cần cột callback_phone của 042.
2. Cấu hình APP_PUBLIC_URL là origin HTTPS, không kèm đường dẫn. Xác nhận số công vụ với đơn vị, đặt DUTY_PHONE rồi mới đặt DUTY_PHONE_VERIFIED=1. Cờ này là xác nhận của người vận hành. Ứng dụng không kiểm tra chủ thuê bao.
3. Với máy chủ hiện chỉ lắng nghe loopback ở chế độ chính thức, ưu tiên một reverse proxy HTTPS tại cùng máy, chỉ cho phép proxy chuyển tiếp vào ứng dụng. Đặt TRUST_PROXY_HOPS=1 khi đã xác nhận đúng một proxy tin cậy. Nếu có nhiều lớp, kiểm tra từng tuyến, cách chuẩn hóa X-Forwarded-For và khả năng bỏ qua proxy. Không suy ra số lớp từ tên nhà cung cấp. Xem [hướng dẫn về proxy](https://expressjs.com/en/guide/behind-proxies/).
4. Đo lại qua mạng di động và Wi-Fi trên môi trường thử. Hạn mức hiện tại là 150 tin/phút/IP, 400 kết nối SSE công khai/IP và 1.500 kết nối SSE công khai mỗi tiến trình. Người dùng chung IP có thể cùng chạm hạn mức. Đối chiếu phản hồi 429, 503 và thời gian đồng bộ với lưu lượng dự kiến.
5. Xác nhận lịch lưu giữ theo chính sách đơn vị. Cột số gọi lại được xử lý cùng GPS và nội dung khi chạy tác vụ ẩn dữ liệu hết hạn. Kiểm tra RETENTION_DAYS, lịch chạy tác vụ, quyền truy cập bản sao lưu và xóa biên nhận trên thiết bị dùng chung.
6. Dùng dữ liệu mẫu trên Android Chrome và iOS Safari thật. Thử bàn phím ảo, từ chối GPS, gửi ngoại lệ, xoay màn hình, ngắt mạng rồi nối lại, khóa màn hình, đối chiếu một mã báo duy nhất và xác nhận số gọi lại chỉ xuất hiện với BCH đang xử lý. Không gọi số khẩn cấp hoặc phát cảnh báo thật.
7. Chạy lại CI sau khi đưa mã lên kho. Bộ kiểm tra tại máy dùng bản Playwright tương thích Chromium có sẵn qua PLAYWRIGHT_MODULE. CI dùng phiên bản trong package-lock.json.
