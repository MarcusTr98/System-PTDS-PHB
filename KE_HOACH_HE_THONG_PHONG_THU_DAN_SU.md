# Kế hoạch hệ thống điều hành phòng thủ dân sự phường Hồng Bàng

> Bản đề xuất ban đầu được giữ để đối chiếu. Xem [kế hoạch đang áp dụng](docs/KE_HOACH_DU_THI_VA_THI_DIEM.md) để theo dõi công việc hiện tại.

## 1. Mục tiêu và phạm vi

Xây dựng ứng dụng web cài được dạng PWA, dùng trên máy tính, máy tính bảng và điện thoại. Ban chỉ huy theo dõi tình hình, phát lệnh và tiếp nhận xác nhận. Trực ban tiếp nhận SOS, xác minh và phân công. Tổ dân phố rà soát, báo cáo; điểm sơ tán ghi nhận người đến/đi. Người dân xem cảnh báo và gửi yêu cầu hỗ trợ không cần tài khoản.

Nguồn yêu cầu là báo cáo đề xuất ngày 21/12/2026. Quy mô 38 tổ, khoảng 113.200 dân và 5 điểm trường là số liệu báo cáo, cần chủ quản xác nhận. Chưa có tên, vị trí, sức chứa và người phụ trách của 5 trường. Chưa có dữ liệu ranh giới, tuyến khảo sát và danh mục tủ để nhập chính thức.

### Phân kỳ

- Bản thử 6 tuần với 2 tổ gồm bản đồ, cảnh báo, SOS, trực ban, lệnh và xác nhận, QR tủ, cập nhật sức chứa cơ bản. Dữ liệu trường dùng thông tin khảo sát đã được duyệt.
- Mở rộng toàn phường gồm đủ 38 tổ, 5 điểm, quản lý hộ theo nhu cầu, phân tuyến, điều phối lực lượng, báo cáo và diễn tập đầy đủ sau khi thí điểm đạt yêu cầu.
- Ngoài phạm vi phần mềm gồm mua sắm vật tư, khảo sát thực địa, vận hành tổng đài và tích hợp tự động với hệ thống cơ quan khác khi chưa có thỏa thuận.

## 2. Quy trình và vai trò

| Vai trò | Công việc |
|---|---|
| Chỉ huy trưởng | Duyệt và phát lệnh, xem toàn phường, kết thúc sự kiện |
| Chỉ huy phó | Xử lý theo phạm vi được giao, thay mặt khi được ủy quyền |
| Trực ban | Tiếp nhận, gọi xác minh, đánh dấu tin trùng, phân công và theo dõi |
| Tổ trưởng | Xác nhận lệnh, rà soát và nhập báo cáo hộ theo tổ |
| Đội hỗ trợ | Nhận nhiệm vụ, cập nhật tiến độ và kết quả |
| Quản lý điểm | Ghi nhận đến/đi, sức chứa và nhu cầu tại điểm |
| Người dân | Xem thông báo công khai, gửi SOS, báo an toàn, quét QR |

Lệnh đi qua các trạng thái nháp, chờ duyệt, đã phát, đã nhận, đang thực hiện, đã báo cáo và đã đóng. Hai bước xác nhận khi phát. Lệnh sửa có bản đính chính liên kết lệnh gốc. Sau 5 phút chưa xác nhận, tạo nhắc việc cho trực ban để liên hệ bằng điện thoại. Ghi lịch sử thay đổi và thời điểm.

SOS đi qua mới nhận, đang xác minh, đã phân công, đang xử lý và đã kết thúc. Trực ban có thể gộp các tin cùng sự việc và giữ liên kết nguồn. SOS thiếu GPS dùng tổ và mốc địa phương. Không tự kết luận tin giả. Người dân được nhắc gọi 112/113/114/115 khi khẩn cấp hoặc không gửi được.

## 3. Kiến trúc đề xuất

- Frontend Vue 3, TypeScript, Vite, Vue Router và Pinia. PWA dùng manifest, service worker và IndexedDB cho dữ liệu công khai cùng hàng đợi gửi.
- Bản đồ Leaflet hiển thị nền bản đồ phù hợp và các lớp GeoJSON. Kiểm tra điều kiện sử dụng nhà cung cấp bản đồ trước khi lưu ngoại tuyến hoặc tải hàng loạt.
- Backend dùng Supabase PostgreSQL và PostGIS cho dữ liệu địa lý. Logic nghiệp vụ và thao tác nhiều bước đặt trong hàm cơ sở dữ liệu hoặc dịch vụ backend; dùng Supabase Auth cho tài khoản cán bộ.
- Backend xử lý công việc nền cho nhắc lệnh và gửi thông báo, lưu kết quả từng lần gửi. Có thể dùng Edge Functions và lịch chạy phù hợp với gói triển khai.
- Hosting frontend Cloudflare Pages. Chỉ cán bộ cần cập nhật trực tiếp dùng kênh realtime. Trang công khai lấy bản tóm tắt đã xuất bản theo chu kỳ khoảng 60 giây và hiển thị thời điểm cập nhật.
- Tách môi trường thử và vận hành. Chủ quản quyết định nơi lưu trữ, quyền truy cập và thời hạn lưu trước khi thu thập dữ liệu thật.

Luồng dữ liệu chính là ứng dụng → API nghiệp vụ → PostgreSQL. Sự kiện nghiệp vụ tạo bản ghi thông báo; tiến trình nền gửi và ghi kết quả. Bản đồ công khai chỉ sử dụng dữ liệu đã được phép công bố.

## 4. Cơ sở dữ liệu

Dùng UUID cho khóa chính, thời gian lưu theo UTC và hiển thị giờ Việt Nam. Các bảng nghiệp vụ có thời điểm tạo, cập nhật và người thực hiện khi có tài khoản. Dùng khóa ngoại cho quan hệ; dữ liệu địa lý lưu theo hệ tọa độ WGS84 và kiểu không gian phù hợp.

| Bảng | Trường chính và quan hệ |
|---|---|
| areas | id, code, name, boundary, source, surveyed_at, approved_at |
| staff_profiles | id liên kết tài khoản, display_name, role, active |
| staff_assignments | staff_id, area_id hoặc site_id, role, valid_from, valid_to |
| incidents | id, name, type, status, mode thực/diễn tập, started_at, ended_at |
| sites | id, code T1–T5, name, address, location, capacity, manager_id, surveyed_at |
| site_areas | site_id, area_id, priority |
| landmarks | id, area_id, type, location, source, verified_at, public_label |
| routes | id, area_id, site_id, geometry, surveyed_at, approved_at, status |
| road_conditions | id, incident_id, geometry, type, status, verified_by, verified_at, expires_at |
| rescue_cabinets | id, code duy nhất, location, qr_slug, status, inspected_at |
| cabinet_items | cabinet_id, item_type, quantity, checked_at |
| orders | id, incident_id, template_id, title, summary, status, approved_by, published_at, supersedes_id |
| order_recipients | order_id, area_id hoặc staff_id, acknowledged_at, report_at, status |
| order_templates | id, name, content, version |
| sos_reports | id, incident_id, client_request_id duy nhất, location tùy chọn, area_id, landmark, people_count, notes, status, received_at, parent_id |
| safe_reports | id, incident_id, area_id, household_code tùy chọn, count, received_at, client_request_id |
| assignments | id, sos_id, team_id, assigned_at, accepted_at, completed_at, outcome |
| teams | id, name, contact, availability |
| household_records | id, area_id, household_code, contact tùy nhu cầu, member_count, assistance_notes, retention_until |
| shelter_visits | id, site_id, household_code tùy chọn, event đến/đi, count, client_request_id, recorded_at, operator_id |
| site_needs | id, site_id, category, quantity, unit, status, reported_at |
| cabinet_reports | id, cabinet_id, type, message, status, received_at |
| notifications | id, event_type, recipient_ref, channel, status, attempts, next_attempt_at, sent_at |
| audit_events | id, actor_id, action, entity_type, entity_id, occurred_at, summary |
| exercise_runs | id, name, starts_at, ends_at, status |

Tạo quan hệ incidents với các bản ghi vận hành, bao gồm lượt vào/ra, báo cáo tủ và nhiệm vụ khi phù hợp. Bổ sung incident_id hoặc exercise_run_id cho các bảng liên quan để tách dữ liệu diễn tập. Mỗi bản ghi diễn tập thuộc một phiên cụ thể. Nhật ký lưu thay đổi theo dạng chỉ bổ sung trong luồng ứng dụng.

Chỉ mục cho mã định danh, trạng thái và thời gian; chỉ mục không gian cho tọa độ và hình học. Tổng số người tại điểm được tính từ lượt đến/đi hợp lệ, có điều chỉnh được ghi lý do. Không cho số âm. Ghi nhận lượt và cập nhật tổng trong một giao dịch để tránh sai lệch khi nhiều người quét cùng lúc. Mã yêu cầu duy nhất giúp gửi lại khi mạng phục hồi mà không tạo bản ghi trùng.

## 5. Frontend

### Điều hành

- Dashboard một màn hình với bản đồ, danh sách SOS theo mức khẩn do trực ban xác nhận, số người tại từng điểm, lệnh chưa xác nhận.
- Bộ lọc theo tổ, trạng thái, thời gian và chế độ diễn tập. Hiển thị nguồn, thời gian cập nhật và tình trạng dữ liệu.
- Chi tiết SOS có lịch sử, vị trí, thao tác xác minh, gộp, phân công, hoàn tất.
- Soạn lệnh theo mẫu, chọn tổ nhận, xem trước và xác nhận hai bước. Theo dõi xác nhận từng tổ và báo cáo kết quả.
- Quản lý điểm, tuyến, tủ và tình trạng đường; chỉ hiển thị đường chặn đã xác nhận trong bản đồ công khai.

### Tổ trưởng và đội hỗ trợ

- Giao diện điện thoại với danh sách lệnh, nút xác nhận, báo cáo và nhiệm vụ.
- Nhập hộ theo tổ, báo số người đã sơ tán và các trường hợp cần hỗ trợ theo phạm vi được giao.
- Xem tuyến khảo sát và điểm đến, cập nhật kết quả. Hiển thị rõ dữ liệu chờ đồng bộ.

### Điểm sơ tán

- Quét QR điểm, nhập số người đến/đi, xem chỗ còn lại và lịch sử.
- Báo nhu cầu nước, thực phẩm, y tế, điện dự phòng. Cảnh báo khi đạt khoảng 90% sức chứa, gợi ý điểm khác còn chỗ theo tuyến đã khảo sát.

### Người dân

- Bốn nút lớn Cầu cứu, Đi sơ tán, Báo an toàn, Gọi khẩn cấp.
- Giữ SOS 2 giây, xin vị trí khi có thể, gửi thông tin tối thiểu rồi bổ sung số người và nhu cầu. Nếu không có GPS chọn tổ và mốc.
- Cảnh báo ngắn theo ba ý chuyện gì, làm gì, đến đâu. Có nút đọc bằng giọng nói khi thiết bị hỗ trợ.
- QR tủ mở trang theo mã tủ, hiện số gọi khẩn và ba lựa chọn có người gặp nạn, tủ hỏng/thiếu, gửi lời nhắn.
- Khi mất mạng hiển thị trạng thái chưa gửi, cho phép thử lại và gọi trực tiếp. Dữ liệu đã lưu chỉ đồng bộ khi trình duyệt cho phép, có mạng và ứng dụng được mở lại nếu cần.

## 6. Backend và API nghiệp vụ

Các đường dẫn dưới đây là hợp đồng đề xuất cho lớp API, có thể triển khai qua hàm backend hoặc dịch vụ ứng dụng.

| Phương thức và đường dẫn | Chức năng |
|---|---|
| GET /public/alerts | Cảnh báo đã xuất bản, thời gian cập nhật |
| GET /public/map | Lớp bản đồ công khai và trạng thái điểm |
| GET /public/routes | Tuyến đã duyệt theo tổ và điểm |
| POST /public/sos | Nhận SOS và trả mã tiếp nhận |
| POST /public/safe-reports | Ghi nhận báo an toàn |
| GET /public/cabinets/{code} | Thông tin tủ theo QR |
| POST /public/cabinets/{code}/reports | Báo hỏng, thiếu hoặc nhắn tin |
| GET /operations/dashboard | Tổng hợp sự kiện cho cán bộ |
| GET /operations/sos | Danh sách SOS theo bộ lọc |
| POST /operations/sos/{id}/verify | Ghi kết quả xác minh |
| POST /operations/sos/{id}/merge | Liên kết tin trùng |
| POST /operations/sos/{id}/assign | Giao nhiệm vụ |
| POST /operations/orders | Tạo lệnh nháp |
| POST /operations/orders/{id}/approve | Ghi xác nhận duyệt |
| POST /operations/orders/{id}/publish | Phát lệnh đã duyệt |
| POST /operations/orders/{id}/ack | Tổ trưởng xác nhận |
| POST /operations/orders/{id}/reports | Gửi báo cáo thực hiện |
| POST /operations/sites/{id}/visits | Ghi lượt đến/đi |
| POST /operations/sites/{id}/needs | Báo nhu cầu |
| GET /operations/reports | Tổng hợp chỉ số theo sự kiện |

Kiểm tra dữ liệu đầu vào, trạng thái hợp lệ và phạm vi vai trò trong từng thao tác. Các thao tác ghi trả mã bản ghi, trạng thái và thời điểm. Lỗi trả thông báo dễ hiểu để giao diện xử lý. Với SOS và lượt đến/đi, dùng mã yêu cầu phía máy để nhận diện lần gửi lại.

Tiến trình nền kiểm tra lệnh quá hạn, tạo nhắc việc và gửi Web Push, email hoặc Telegram theo kênh đã được chủ quản chấp thuận. Theo dõi kết quả, thử lại có giới hạn và báo trực ban khi thất bại. Zalo và loa phường trong bản thử được thực hiện theo quy trình thủ công nếu chưa có tích hợp được phê duyệt. Không gửi tọa độ hoặc thông tin cá nhân vào nhóm thông báo công khai.

## 7. Dữ liệu thực địa và vận hành

1. Xin danh mục 38 tổ, ranh giới chính thức, người phụ trách và danh sách liên hệ.
2. Khảo sát T1–T5 về địa chỉ, tọa độ, sức chứa, nguy cơ ngập, kết cấu, nước, điện, vệ sinh và lối xe cứu thương. Phân tuyến từng tổ sau khi khảo sát.
3. Lập danh mục tủ, mã QR ổn định, vị trí, số lượng vật tư và ngày kiểm tra.
4. Ghi nguồn, ngày khảo sát và người xác nhận cho từng lớp. Mục tiêu sai số vị trí không quá 5 m cần được kiểm tra thực địa.
5. Chủ quản rà soát căn cứ pháp lý hiện hành, mục đích thu thập, phạm vi chia sẻ, thời hạn lưu và quy trình xóa. Chỉ thu dữ liệu hộ thật sự cần cho điều phối. Giữ danh sách hộ cần hỗ trợ bằng phương án giấy theo quy trình địa phương.
6. Chuẩn bị quy trình mất mạng, mất điện, liên hệ qua điện thoại, bộ đàm và loa. Bản đồ và hướng dẫn chỉ là thông tin hỗ trợ, lực lượng tại chỗ quyết định tuyến thực tế.

## 8. Tiến độ và bàn giao

| Thời gian | Kết quả |
|---|---|
| Tuần 1 | Chốt quy trình, dữ liệu 2 tổ, khảo sát trường và tủ; dựng khung ứng dụng, cơ sở dữ liệu và bản đồ |
| Tuần 2 | Giao diện dân, SOS và QR; hàng đợi khi mất mạng; trực ban nhận tin |
| Tuần 3 | Xác minh, gộp, phân công; điểm sơ tán ghi lượt vào/ra; kiểm thử luồng |
| Tuần 4 | Soạn, duyệt, phát lệnh và xác nhận; bảng theo dõi theo tổ |
| Tuần 5 | Nhắc quá hạn, thông báo, tuyến khảo sát, báo cáo và diễn tập |
| Tuần 6 | Chạy thử 2 tổ, kiểm thử người lớn tuổi, sửa lỗi, bàn giao tài liệu và đánh giá mở rộng |

Lộ trình là ước tính cho một người làm cùng AI khi dữ liệu và người duyệt có sẵn. Cần thời gian riêng cho khảo sát và phê duyệt. Mở rộng toàn phường phụ thuộc kết quả thí điểm và khối lượng dữ liệu còn thiếu.

Bàn giao mã nguồn frontend/backend, migration và dữ liệu mẫu, hướng dẫn chạy và triển khai, tài liệu API, hướng dẫn cán bộ, kịch bản diễn tập, danh sách lỗi còn mở và quy trình sao lưu/khôi phục đã thử.

## 9. Nghiệm thu

- Người trên 60 tuổi gửi được SOS trong 30 giây không cần hướng dẫn trong bài thử có quan sát.
- SOS đến trực ban, xác minh, phân công và đóng được; gửi lại sau mất mạng không tạo trùng.
- Đo tỷ lệ tổ xác nhận trong 5 phút và thời gian từ nhận SOS đến phân công. Thống nhất ngưỡng đạt với chủ quản trước thí điểm.
- Tổng quân số tại điểm khớp lượt đến/đi và số kiểm đếm thực tế trong bài diễn tập. Cảnh báo khi gần đầy và gợi ý điểm còn chỗ.
- Lệnh chưa duyệt không được phát trong quy trình; đính chính và lịch sử tra cứu được.
- Kiểm thử 300 người thao tác đồng thời và ít nhất 3.000 người xem theo kịch bản tải riêng. Ghi độ trễ, tỷ lệ lỗi và giới hạn dịch vụ thực tế.
- Kiểm thử mất mạng, khôi phục kết nối, thông báo thất bại và tách dữ liệu diễn tập khỏi dữ liệu thật.

## 10. Chi phí và quyết định cần chốt

Các công cụ đề xuất có lựa chọn mã nguồn mở hoặc gói miễn phí. Mức 0 đồng chỉ là mục tiêu cho bản thử trong hạn mức dịch vụ. Chi phí nhân công, khảo sát, thiết bị, vận hành, tên miền riêng và dịch vụ vượt hạn mức cần lập dự toán riêng. Không coi 5 triệu đồng trong báo cáo là báo giá cho toàn bộ hệ thống.

Trước khi triển khai cần chủ quản xác nhận nơi lưu trữ, người phê duyệt, phạm vi thí điểm, quy trình trực 24/7, danh mục kênh thông báo, nguồn dữ liệu bản đồ và ngân sách khi vượt gói miễn phí. Kiểm tra điều khoản và hạn mức thực tế của nhà cung cấp tại thời điểm triển khai. Không dựa vào tác vụ ping để cam kết dịch vụ luôn hoạt động.
