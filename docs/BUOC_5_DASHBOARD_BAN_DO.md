# Bước 5 — Tổng quan và bản đồ

## Chạy thử

Trong Terminal VS Code, dừng ứng dụng bằng Ctrl + C nếu đang chạy. Chạy lại `npm start`, sau đó mở http://localhost:3000.

Trang hiển thị số tổ, điểm sơ tán, tủ cứu hộ, danh mục và cán bộ minh họa. Có thể bật tắt từng lớp bản đồ và bấm điểm để xem tên.

## Dữ liệu bản đồ

Bản đồ đọc ranh giới GeoJSON từ `areas.boundary` và tọa độ từ `sites`, `cabinets`. Tọa độ dùng vĩ độ và kinh độ WGS84. Hiện chưa có dữ liệu khảo sát nên chưa có dấu điểm. Chỉ nhập vị trí đã được địa phương xác nhận.

Bản đồ nền lấy từ OpenStreetMap qua mạng và hiển thị ghi công trên bản đồ. Khi mất mạng, nền có thể không tải được.

## Phạm vi hiện tại

Đã kiểm tra trang, thư viện bản đồ và API trên máy phát triển. Kết quả cơ sở dữ liệu hiện tại gồm 38 tổ, 6 điểm và 0 tủ. Một điểm là MAU-T1 của seed minh họa cũ. Dashboard chưa hiển thị số SOS, lệnh hay quân số thực tế.

## Việc tiếp theo

- Bổ sung ranh giới và tọa độ khảo sát khi có dữ liệu chính thức.
- Hoàn thiện chỉ số nghiệp vụ trên dashboard.
- Bước 6 tập trung vào tiếp nhận và theo dõi cầu cứu.
