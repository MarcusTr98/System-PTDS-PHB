# Từ điển dữ liệu PostgreSQL 054

47 bảng, 381 cột và 1 khung nhìn. Đối chiếu [SQL cài mới](../database/release/install.sql), [sơ đồ](../database/release/ERD.md) và [DBML](../database/schema.dbml). Tài liệu chỉ mô tả cấu trúc, không chứa giá trị tài khoản.

## Cách đọc

- Cột cho phép NULL có thể chưa được ghi nhận. Số 0 là một giá trị đã ghi. Mặc định — nghĩa là không khai báo giá trị mặc định.
- Tin hộ dân, phiếu cứu hộ và lượt tại điểm là ba đơn vị thống kê khác nhau. Không cộng ba số để tính dân số.
- Quyền đăng nhập thuộc users. Chức danh và phân công địa bàn thuộc staff và staff_assignments. Người dân không có bản ghi đăng nhập riêng.
- cabinet_directory là khung nhìn tổng hợp từ cabinets và cabinet_items. Không cộng dữ liệu cầu cũ vào tồn kho.

## Mục lục

1. [Nhật ký sử dụng website](#activity_log) (`activity_log`, 7 cột)
2. [Tổ dân phố](#areas) (`areas`, 8 cột)
3. [Nhiệm vụ hỗ trợ](#assignments) (`assignments`, 8 cột)
4. [Lịch sử thao tác nghiệp vụ](#audit_events) (`audit_events`, 9 cột)
5. [Vật tư trong tủ](#cabinet_items) (`cabinet_items`, 6 cột)
6. [Lịch sử nhập, xuất và kiểm kê](#cabinet_log) (`cabinet_log`, 11 cột)
7. [Phản ánh về tủ cứu hộ](#cabinet_reports) (`cabinet_reports`, 8 cột)
8. [Tủ cứu hộ tại cầu](#cabinets) (`cabinets`, 10 cột)
9. [Tin tình trạng người dân](#citizen_status_reports) (`citizen_status_reports`, 30 cột)
10. [Nguy cơ tại hiện trường](#field_hazards) (`field_hazards`, 10 cột)
11. [Hộ dân cần theo dõi](#households) (`households`, 8 cột)
12. [Sự kiện điều hành và diễn tập](#incidents) (`incidents`, 8 cột)
13. [Mốc địa phương và địa điểm trên bản đồ](#landmarks) (`landmarks`, 8 cột)
14. [Dữ liệu cầu cũ lưu để đối chiếu](#legacy_bridges_022) (`legacy_bridges_022`, 8 cột)
15. [Ghim, đường và vùng bản đồ](#map_features) (`map_features`, 8 cột)
16. [Thông báo và kết quả gửi](#notifications) (`notifications`, 10 cột)
17. [Tổ nhận lệnh và xác nhận](#order_recipients) (`order_recipients`, 13 cột)
18. [Mẫu lệnh](#order_templates) (`order_templates`, 5 cột)
19. [Lệnh điều hành](#orders) (`orders`, 11 cột)
20. [Thông báo công khai](#public_notices) (`public_notices`, 5 cột)
21. [Thiết bị nhận thông báo](#push_devices) (`push_devices`, 4 cột)
22. [Cặp khóa thông báo nền](#push_keys) (`push_keys`, 3 cột)
23. [Lượt đọc tin của cán bộ](#report_reads) (`report_reads`, 3 cột)
24. [Phiên bản báo cáo](#report_versions) (`report_versions`, 6 cột)
25. [Tình trạng đường](#road_conditions) (`road_conditions`, 9 cột)
26. [Tuyến sơ tán đã khảo sát](#routes) (`routes`, 7 cột)
27. [Báo an toàn](#safe_reports) (`safe_reports`, 8 cột)
28. [Lịch sử cập nhật SQL](#schema_migrations) (`schema_migrations`, 3 cột)
29. [Lượt đến và đi tại điểm sơ tán](#shelter_visits) (`shelter_visits`, 11 cột)
30. [Phân tuyến tổ đến điểm sơ tán](#site_areas) (`site_areas`, 5 cột)
31. [Nhu cầu tại điểm sơ tán](#site_needs) (`site_needs`, 8 cột)
32. [Điểm sơ tán](#sites) (`sites`, 17 cột)
33. [Yêu cầu cầu cứu](#sos_reports) (`sos_reports`, 16 cột)
34. [Cán bộ và người phụ trách](#staff) (`staff`, 8 cột)
35. [Phân công cán bộ theo địa bàn](#staff_assignments) (`staff_assignments`, 7 cột)
36. [Vai trò của cán bộ](#staff_work_roles) (`staff_work_roles`, 2 cột)
37. [Đội hỗ trợ](#teams) (`teams`, 6 cột)
38. [Tài khoản đăng nhập](#users) (`users`, 12 cột)
39. [Danh mục vai trò](#work_roles) (`work_roles`, 3 cột)
40. [Hàng đợi nhắc hỗ trợ](#help_jobs) (`help_jobs`, 8 cột)
41. [Giới hạn đăng nhập](#login_limits) (`login_limits`, 3 cột)
42. [Phiên đăng nhập](#login_sessions) (`login_sessions`, 6 cột)

43. [Thiết bị tin cậy](#trusted_devices) (`trusted_devices`, 3 cột)
44. [Tin bài công khai](#portal_articles) (`portal_articles`, 9 cột)
45. [Cảnh báo khẩn cấp](#emergency_alerts) (`emergency_alerts`, 8 cột)
46. [Cơ quan, đơn vị và cơ sở](#partners) (6 cột)
47. [Nhật ký phối hợp](#partner_requests) (9 cột)

<a id="activity_log"></a>
## Nhật ký sử dụng website — `activity_log`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | bigint | Không | — | Mã định danh bản ghi |
| `at` | timestamptz | Không | now() | Thời điểm thao tác |
| `actor` | text | Không | — | Người thực hiện hoặc định danh khách |
| `method` | text | Không | — | Phương thức HTTP hoặc VIEW |
| `route` | text | Không | — | Đường dẫn API |
| `status` | integer | Không | — | Mã phản hồi HTTP |
| `target` | text | Có | — | Đối tượng thao tác |

<a id="areas"></a>
## Tổ dân phố — `areas`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `code` | text | Không | — | Mã tổ dân phố |
| `name` | text | Không | — | Tên tổ dân phố |
| `boundary` | jsonb | Có | — | Ranh giới dạng GeoJSON |
| `source` | text | Có | — | Nguồn dữ liệu |
| `verified_at` | timestamptz | Có | — | Thời điểm xác nhận |
| `is_example` | boolean | Không | false | Cờ bản ghi minh họa |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="assignments"></a>
## Nhiệm vụ hỗ trợ — `assignments`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `sos_id` | uuid | Không | — | Tin cầu cứu → `sos_reports.id` |
| `team_id` | uuid | Không | — | Đội được giao → `teams.id` |
| `assigned_at` | timestamptz | Không | — | Thời điểm giao |
| `accepted_at` | timestamptz | Có | — | Thời điểm nhận |
| `completed_at` | timestamptz | Có | — | Thời điểm hoàn thành |
| `outcome` | text | Có | — | Kết quả |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="audit_events"></a>
## Lịch sử thao tác nghiệp vụ — `audit_events`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `actor_id` | uuid | Có | — | Người thực hiện nếu có → `staff.id` |
| `action` | text | Không | — | Thao tác |
| `entity_type` | text | Không | — | Loại bản ghi |
| `entity_id` | uuid | Có | — | Mã bản ghi liên quan |
| `occurred_at` | timestamptz | Không | — | Thời điểm thao tác |
| `summary` | text | Không | — | Tóm tắt thay đổi |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `former_actor_id` | uuid | Có | — | Mã cán bộ gốc sau khi xóa hồ sơ |

<a id="cabinet_items"></a>
## Vật tư trong tủ — `cabinet_items`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `cabinet_id` | uuid | Không | — | Tủ cứu hộ → `cabinets.id` |
| `item_name` | text | Không | — | Tên vật tư |
| `quantity` | integer | Không | — | Số lượng |
| `checked_at` | timestamptz | Có | — | Ngày kiểm đếm |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="cabinet_log"></a>
## Lịch sử nhập, xuất và kiểm kê — `cabinet_log`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | bigint | Không | — | Mã định danh bản ghi |
| `cabinet_id` | uuid | Không | — | Mã tủ cứu hộ |
| `cabinet_name` | text | Không | — | Tên tủ tại thời điểm ghi |
| `item` | text | Không | — | Vật tư |
| `before_count` | integer | Có | — | Số lượng trước giao dịch |
| `after_count` | integer | Có | — | Số lượng sau giao dịch |
| `action` | text | Không | — | Thao tác thực hiện |
| `actor` | text | Không | — | Người thực hiện hoặc định danh khách |
| `note` | text | Không | ''::text | Ghi chú |
| `recorded_at` | timestamptz | Không | now() | Thời điểm ghi nhận |
| `request_id` | uuid | Có | — | Mã yêu cầu để xử lý gửi lại |

<a id="cabinet_reports"></a>
## Phản ánh về tủ cứu hộ — `cabinet_reports`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `cabinet_id` | uuid | Không | — | Tủ liên quan → `cabinets.id` |
| `incident_id` | uuid | Có | — | Sự kiện nếu có → `incidents.id` |
| `kind` | text | Không | — | Loại phản ánh |
| `message` | text | Có | — | Nội dung |
| `status` | text | Không | — | Trạng thái xử lý |
| `received_at` | timestamptz | Không | — | Thời điểm nhận |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="cabinets"></a>
## Tủ cứu hộ tại cầu — `cabinets`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `code` | text | Không | — | Mã tủ in trên QR |
| `name` | text | Không | — | Tên tủ |
| `latitude` | double precision | Có | — | Vĩ độ |
| `longitude` | double precision | Có | — | Kinh độ |
| `status` | text | Không | — | Tình trạng tủ |
| `inspected_at` | timestamptz | Có | — | Ngày kiểm tra |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `route` | text | Không | ''::text | Tuyến sông hoặc đường |
| `note` | text | Không | ''::text | Ghi chú |

<a id="citizen_status_reports"></a>
## Tin tình trạng người dân — `citizen_status_reports`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Có | — | Sự kiện liên quan → `incidents.id` |
| `request_id` | text | Không | — | Mã yêu cầu để xử lý gửi lại |
| `status` | text | Không | — | Trạng thái |
| `people_count` | integer | Không | — | Số người được khai báo |
| `area_id` | uuid | Có | — | Tổ dân phố liên quan → `areas.id` |
| `latitude` | double precision | Có | — | Vĩ độ |
| `longitude` | double precision | Có | — | Kinh độ |
| `landmark` | text | Có | — | Mốc nhận biết vị trí |
| `details` | text | Có | — | Chi tiết người gửi cung cấp |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `completed_at` | timestamptz | Có | — | Thời điểm hoàn thành |
| `accepted_at` | timestamptz | Có | — | Thời điểm trực ban tiếp nhận |
| `accepted_by` | uuid | Có | — | Tài khoản tiếp nhận → `users.id` |
| `receipt_hash` | text | Có | — | Giá trị băm mã tra cứu riêng của người dân |
| `updated_at` | timestamptz | Có | — | Lần cập nhật gần nhất |
| `urgent` | boolean | Không | false | Người gửi đánh dấu cần hỗ trợ khẩn |
| `transferred_at` | timestamp with time zone | Có | — | Thời điểm chuyển từ trực ban vào đợt |
| `duty_result` | text | Có | — | Kết quả xử lý trực ban |
| `duty_completed_by` | text | Có | — | Tài khoản hoàn thành |
| `duty_transferred_by` | text | Có | — | Tài khoản chuyển |
| `duty_accepted_by` | text | Có | — | Tài khoản nhận |
| `submission_hash` | text | Có | — | Dấu kiểm tra nội dung gửi ban đầu |
| `callback_phone` | varchar(16) | Có | — | Số gọi lại, chỉ BCH xem khi đang xử lý |
| `case_kind` | text | Có | — | Loại sự cố người báo chọn |
| `point_role` | text | Có | — | reporter là nơi người báo đứng, scene là nơi xảy ra sự cố |
| `verification` | jsonb | Có | — | Phân loại, nguy cơ và kết quả xác minh của BCH |
| `briefing` | jsonb | Có | — | Báo cáo nhanh, người lập và thời điểm |
| `directive` | jsonb | Có | — | Ý kiến chỉ đạo, người ghi và thời điểm |
| `scene_photo` | text | Có | — | Ảnh JPEG hiện trường, chỉ BCH |

<a id="field_hazards"></a>
## Nguy cơ tại hiện trường — `field_hazards`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện liên quan → `incidents.id` |
| `kind` | text | Không | — | Loại bản ghi |
| `note` | text | Không | — | Ghi chú |
| `lat` | double precision | Không | — | Vĩ độ |
| `lng` | double precision | Không | — | Kinh độ |
| `created_at` | timestamptz | Có | now() | Thời điểm tạo |
| `approved` | boolean | Có | — | Kết quả duyệt |
| `reviewer` | text | Có | — | Người xét duyệt |
| `reviewed_at` | timestamptz | Có | — | Thời điểm xét duyệt |

<a id="households"></a>
## Hộ dân cần theo dõi — `households`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `area_id` | uuid | Không | — | Tổ dân phố → `areas.id` |
| `code` | text | Không | — | Mã hộ do địa phương cấp |
| `member_count` | integer | Không | — | Số thành viên |
| `contact` | text | Có | — | Liên hệ khi cần |
| `assistance_notes` | text | Có | — | Nhu cầu hỗ trợ cần thiết |
| `retention_until` | date | Có | — | Ngày rà soát thời hạn lưu |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="incidents"></a>
## Sự kiện điều hành và diễn tập — `incidents`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `name` | text | Không | — | Tên sự kiện |
| `mode` | text | Không | — | Chế độ thực tế hoặc diễn tập |
| `status` | text | Không | — | Trạng thái sự kiện |
| `starts_at` | timestamptz | Không | — | Bắt đầu |
| `ends_at` | timestamptz | Có | — | Kết thúc |
| `type` | text | Có | — | Loại nghiệp vụ |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="landmarks"></a>
## Mốc địa phương và địa điểm trên bản đồ — `landmarks`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `area_id` | uuid | Có | — | Tổ liên quan → `areas.id` |
| `name` | text | Không | — | Tên mốc |
| `kind` | text | Không | — | Loại địa điểm |
| `latitude` | double precision | Không | — | Vĩ độ |
| `longitude` | double precision | Không | — | Kinh độ |
| `verified_at` | timestamptz | Có | — | Ngày xác nhận |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="legacy_bridges_022"></a>
## Dữ liệu cầu cũ lưu để đối chiếu — `legacy_bridges_022`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `code` | text | Không | — | Mã nghiệp vụ |
| `name` | text | Không | — | Tên hiển thị |
| `route` | text | Không | — | Tuyến sông hoặc đường |
| `latitude` | double precision | Không | — | Vĩ độ |
| `longitude` | double precision | Không | — | Kinh độ |
| `note` | text | Không | — | Ghi chú |
| `life_jackets` | integer | Có | — | NULL khi chưa kiểm kê, 0 khi xác nhận không có |

<a id="map_features"></a>
## Ghim, đường và vùng bản đồ — `map_features`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `name` | text | Không | — | Tên hiển thị |
| `geometry` | jsonb | Không | — | Hình học GeoJSON theo thứ tự kinh độ, vĩ độ |
| `published` | boolean | Không | false | Trạng thái công khai |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `symbol` | text | Không | 'pin'::text | Ký hiệu hiển thị bản đồ |
| `demo_area_id` | uuid | Có | — | Khóa liên kết ghim với tổ dân phố, dùng cả cho ghim thật → `areas.id` |
| `marker_origin` | text | Không | 'catalog'::text | Nguồn ghim. catalog là danh mục, seed là mẫu, review là ghim cũ chờ xác minh |

<a id="notifications"></a>
## Thông báo và kết quả gửi — `notifications`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện → `incidents.id` |
| `event_type` | text | Không | — | Loại sự kiện |
| `recipient_ref` | text | Không | — | Mã người hoặc nhóm nhận |
| `channel` | text | Không | — | Kênh gửi |
| `status` | text | Không | — | Trạng thái gửi |
| `attempts` | integer | Không | 0 | Số lần thử |
| `next_attempt_at` | timestamptz | Có | — | Lần thử tiếp theo |
| `sent_at` | timestamptz | Có | — | Thời điểm gửi |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="order_recipients"></a>
## Tổ nhận lệnh và xác nhận — `order_recipients`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `order_id` | uuid | Không | — | Lệnh → `orders.id` |
| `area_id` | uuid | Không | — | Tổ nhận → `areas.id` |
| `acknowledged_at` | timestamptz | Có | — | Thời điểm xác nhận |
| `report` | text | Có | — | Báo cáo thực hiện |
| `reported_at` | timestamptz | Có | — | Thời điểm báo cáo |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `acknowledged_by` | uuid | Có | — | Tài khoản thực sự xác nhận lệnh → `users.id` |
| `reported_by` | uuid | Có | — | Tài khoản thực sự báo cáo → `users.id` |
| `ack_staff` | uuid | Có | — | Mã cán bộ khi xác nhận lệnh, giữ lại khi tài khoản bị xóa |
| `report_staff` | uuid | Có | — | Mã cán bộ tại thời điểm báo cáo |
| `result_data` | jsonb | Có | — | Lượt hỗ trợ, sơ tán, vị trí và ảnh kết quả |
| `progress` | jsonb | Không | [] | Tiến độ và lực lượng tại từng lần cập nhật |

<a id="order_templates"></a>
## Mẫu lệnh — `order_templates`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `name` | text | Không | — | Tên mẫu |
| `content` | text | Không | — | Nội dung mẫu |
| `version` | integer | Không | 1 | Phiên bản |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="orders"></a>
## Lệnh điều hành — `orders`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện → `incidents.id` |
| `template_id` | uuid | Có | — | Mẫu lệnh → `order_templates.id` |
| `title` | text | Không | — | Tiêu đề |
| `summary` | text | Không | — | Tóm tắt việc cần làm |
| `status` | text | Không | — | Trạng thái lệnh |
| `approved_by` | uuid | Có | — | Người duyệt → `staff.id` |
| `published_at` | timestamptz | Có | — | Thời điểm phát |
| `supersedes_id` | uuid | Có | — | Lệnh được đính chính → `orders.id` |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `source_report_id` | uuid | Có | — | Tin nguồn → `citizen_status_reports.id` |

<a id="public_notices"></a>
## Thông báo công khai — `public_notices`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `title` | text | Không | — | Tiêu đề |
| `body` | text | Không | — | Nội dung thông báo |
| `published_at` | timestamptz | Không | now() | Thời điểm công bố |
| `expires_at` | timestamptz | Có | — | Hết hiệu lực trên cổng người dân |

<a id="push_devices"></a>
## Thiết bị nhận thông báo — `push_devices`

Khóa chính endpoint.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `endpoint` | text | Không | — | Địa chỉ nhận thông báo của trình duyệt |
| `user_id` | uuid | Không | — | Mã tài khoản → `users.id` |
| `subscription` | jsonb | Không | — | Thông tin đăng ký Web Push, giới hạn truy cập |
| `registered_at` | timestamptz | Không | now() | Thời điểm đăng ký |

<a id="push_keys"></a>
## Cặp khóa thông báo nền — `push_keys`

Khóa chính singleton.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `singleton` | boolean | Không | — | Khóa giới hạn một cấu hình |
| `public_key` | text | Không | — | Khóa công khai VAPID |
| `private_key` | text | Không | — | Khóa riêng VAPID, bảo mật |

<a id="report_reads"></a>
## Lượt đọc tin của cán bộ — `report_reads`

Khóa chính (user_id, report_id).

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `user_id` | uuid | Không | — | Mã tài khoản → `users.id` |
| `report_id` | uuid | Không | — | Mã tin tình trạng → `citizen_status_reports.id` |
| `read_at` | timestamptz | Có | now() | Thời điểm đọc tin |

<a id="report_versions"></a>
## Phiên bản báo cáo — `report_versions`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện liên quan → `incidents.id` |
| `author` | text | Không | — | Người lập |
| `content` | text | Không | — | Nội dung báo cáo |
| `snapshot` | jsonb | Không | — | Ảnh chụp số liệu tại thời điểm lưu |
| `created_at` | timestamptz | Có | now() | Thời điểm tạo |

<a id="road_conditions"></a>
## Tình trạng đường — `road_conditions`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện → `incidents.id` |
| `geometry` | jsonb | Không | — | Vị trí đoạn đường GeoJSON |
| `description` | text | Không | — | Mô tả ngập hoặc vật cản |
| `status` | text | Không | — | Trạng thái xác minh |
| `verified_by` | uuid | Có | — | Người xác nhận → `staff.id` |
| `verified_at` | timestamptz | Có | — | Thời điểm xác nhận |
| `expires_at` | timestamptz | Có | — | Thời điểm cần kiểm tra lại |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="routes"></a>
## Tuyến sơ tán đã khảo sát — `routes`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `area_id` | uuid | Không | — | Tổ xuất phát → `areas.id` |
| `site_id` | uuid | Không | — | Điểm đến → `sites.id` |
| `geometry` | jsonb | Không | — | Đường đi GeoJSON |
| `surveyed_at` | timestamptz | Có | — | Ngày khảo sát |
| `approved_at` | timestamptz | Có | — | Ngày duyệt |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="safe_reports"></a>
## Báo an toàn — `safe_reports`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện → `incidents.id` |
| `area_id` | uuid | Không | — | Tổ dân phố → `areas.id` |
| `household_id` | uuid | Có | — | Hộ liên quan nếu có → `households.id` |
| `count` | integer | Không | — | Số người báo an toàn |
| `client_request_id` | text | Không | — | Mã yêu cầu gửi lại |
| `received_at` | timestamptz | Không | — | Thời điểm tiếp nhận |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="schema_migrations"></a>
## Lịch sử cập nhật SQL — `schema_migrations`

Khóa chính filename.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `filename` | text | Không | — | Tên tệp migration |
| `checksum` | text | Không | — | Dấu kiểm tra nội dung migration |
| `applied_at` | timestamptz | Không | now() | Thời điểm áp dụng bản cập nhật |

<a id="shelter_visits"></a>
## Lượt đến và đi tại điểm sơ tán — `shelter_visits`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện → `incidents.id` |
| `site_id` | uuid | Không | — | Điểm sơ tán → `sites.id` |
| `household_id` | uuid | Có | — | Hộ liên quan nếu có → `households.id` |
| `direction` | text | Không | — | Lượt đến hoặc đi |
| `count` | integer | Không | — | Số người trong lượt |
| `client_request_id` | text | Không | — | Mã yêu cầu gửi lại |
| `recorded_at` | timestamptz | Không | — | Thời điểm ghi nhận |
| `operator_id` | uuid | Có | — | Người ghi nhận → `staff.id` |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `qr_hash` | text | Có | — | Giá trị băm mã nhóm sơ tán |

<a id="site_areas"></a>
## Phân tuyến tổ đến điểm sơ tán — `site_areas`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `site_id` | uuid | Không | — | Điểm sơ tán → `sites.id` |
| `area_id` | uuid | Không | — | Tổ dân phố → `areas.id` |
| `priority` | integer | Không | 1 | Thứ tự ưu tiên |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="site_needs"></a>
## Nhu cầu tại điểm sơ tán — `site_needs`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện → `incidents.id` |
| `site_id` | uuid | Không | — | Điểm sơ tán → `sites.id` |
| `category` | text | Không | — | Nhóm nhu cầu |
| `quantity` | integer | Không | — | Số lượng |
| `unit` | text | Không | — | Đơn vị tính |
| `status` | text | Không | — | Trạng thái đáp ứng |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="sites"></a>
## Điểm sơ tán — `sites`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `code` | text | Không | — | Mã điểm, ví dụ T1 |
| `name` | text | Không | — | Tên trường hoặc điểm |
| `address` | text | Có | — | Địa chỉ |
| `latitude` | double precision | Có | — | Vĩ độ |
| `longitude` | double precision | Có | — | Kinh độ |
| `capacity` | integer | Có | — | Sức chứa đã khảo sát |
| `manager_id` | uuid | Có | — | Người phụ trách → `staff.id` |
| `surveyed_at` | timestamptz | Có | — | Ngày khảo sát |
| `is_example` | boolean | Không | false | Cờ bản ghi minh họa |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `assumptions` | jsonb | Có | — | Thông tin ước tính, tách khỏi sức chứa đã xác minh |
| `manager` | text | Có | — | Người phụ trách |
| `approach` | text | Có | — | Lối tiếp cận điểm |
| `photo` | text | Có | — | Địa chỉ ảnh minh họa |
| `qr_key` | uuid | Không | gen_random_uuid() | Khóa QR của điểm, giới hạn chia sẻ |
| `qr_enabled` | boolean | Không | true | Cho phép sử dụng mã QR hiện tại của điểm |

<a id="sos_reports"></a>
## Yêu cầu cầu cứu — `sos_reports`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `incident_id` | uuid | Không | — | Sự kiện → `incidents.id` |
| `client_request_id` | text | Không | — | Mã yêu cầu để nhận diện gửi lại |
| `area_id` | uuid | Có | — | Tổ liên quan → `areas.id` |
| `latitude` | double precision | Có | — | Vĩ độ |
| `longitude` | double precision | Có | — | Kinh độ |
| `landmark` | text | Có | — | Mốc gần vị trí |
| `people_count` | integer | Có | — | Số người cần hỗ trợ |
| `notes` | text | Có | — | Thông tin bổ sung |
| `status` | text | Không | — | Trạng thái xử lý |
| `priority` | text | Có | — | Mức khẩn do trực ban xác định |
| `parent_id` | uuid | Có | — | Tin chính khi gộp trùng → `sos_reports.id` |
| `received_at` | timestamptz | Không | — | Thời điểm tiếp nhận |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `citizen_report_id` | uuid | Có | — | Tin gốc của phiếu cứu hộ, tối đa một phiếu cho một tin → `citizen_status_reports.id` |
| `outcome` | text | Có | — | Kết quả xử lý phiếu cứu hộ |

<a id="staff"></a>
## Cán bộ và người phụ trách — `staff`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `name` | text | Không | — | Họ tên |
| `role` | text | Không | — | Vai trò công tác → `work_roles.code` |
| `active` | boolean | Không | true | Đang tham gia |
| `is_example` | boolean | Không | false | Cờ bản ghi minh họa |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `demo_key` | text | Có | — | Mã dữ liệu diễn tập |
| `login_phone` | text | Có | — | Số điện thoại đăng nhập cán bộ |

<a id="staff_assignments"></a>
## Phân công cán bộ theo địa bàn — `staff_assignments`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `staff_id` | uuid | Không | — | Cán bộ → `staff.id` |
| `area_id` | uuid | Không | — | Tổ phụ trách → `areas.id` |
| `role` | text | Không | — | Vai trò tại tổ → `work_roles.code` |
| `starts_at` | timestamptz | Không | — | Bắt đầu phân công |
| `ends_at` | timestamptz | Có | — | Kết thúc phân công |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="staff_work_roles"></a>
## Vai trò của cán bộ — `staff_work_roles`

Khóa chính (staff_id, role_code).

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `staff_id` | uuid | Không | — | Mã hồ sơ cán bộ → `staff.id` |
| `role_code` | text | Không | — | Mã vai trò nghiệp vụ → `work_roles.code` |

<a id="teams"></a>
## Đội hỗ trợ — `teams`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `name` | text | Không | — | Tên đội |
| `contact` | text | Có | — | Thông tin liên hệ công vụ |
| `availability` | text | Không | — | Tình trạng sẵn sàng |
| `is_example` | boolean | Không | false | Cờ bản ghi minh họa |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

<a id="users"></a>
## Tài khoản đăng nhập — `users`

Khóa chính id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã định danh bản ghi |
| `username` | text | Không | — | Tên tài khoản nội bộ |
| `staff_id` | uuid | Có | — | Mã hồ sơ cán bộ → `staff.id` |
| `access_group` | text | Không | — | Nhóm tài khoản command hoặc staff |
| `enabled` | boolean | Không | true | Tài khoản được phép đăng nhập |
| `last_login_at` | timestamptz | Có | — | Lần đăng nhập gần nhất |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `password_hash` | text | Có | — | Giá trị băm mật khẩu, mã kích hoạt hoặc PIN |
| `totp_secret` | text | Có | — | Bí mật xác thực hai bước đã mã hóa |
| `totp_step` | bigint | Có | — | Bước thời gian OTP gần nhất đã dùng |
| `activation_until` | timestamptz | Có | — | Hạn kích hoạt. Mã đã dùng được đánh dấu -infinity |
| `auth_version` | bigint | Không | 0 | Phiên bản xác thực để thu hồi phiên cũ |

<a id="work_roles"></a>
## Danh mục vai trò — `work_roles`

Khóa chính code.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `code` | text | Không | — | Mã nghiệp vụ |
| `name` | text | Không | — | Tên hiển thị |
| `description` | text | Không | — | Mô tả |

<a id="help_jobs"></a>
## Hàng đợi nhắc hỗ trợ — `help_jobs`

Khóa chính report_id.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `report_id` | uuid | Không | — | Tin cần nhắc → `citizen_status_reports.id` |
| `due` | timestamptz | Không | now() | Thời điểm xử lý tiếp |
| `attempts` | integer | Không | 0 | Số lần thử |
| `delivered` | text[] | Không | {} | Danh sách đích đã gửi thành công |
| `push_failed` | boolean | Không | false | Không gửi được thông báo |
| `ack_token` | uuid | Không | gen_random_uuid() | Mã xác nhận hiển thị |
| `confirmed_at` | timestamp with time zone | Có | — | Thiết bị xác nhận hiển thị |
| `sent_at` | timestamp with time zone | Có | — | Lần đầu gửi thành công trong lượt nhắc |

<a id="trusted_devices"></a>
## Thiết bị tin cậy — `trusted_devices`

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `token_hash` | bytea | Không | — | Băm mã thiết bị gắn với thông tin xác thực |
| `account_id` | uuid | Không | — | Tài khoản users.id |
| `expires_at` | timestamptz | Không | — | Hạn dùng 30 ngày |

<a id="login_limits"></a>
## Giới hạn đăng nhập — `login_limits`

Khóa chính bucket.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `bucket` | bytea | Không | — | Khóa nhóm giới hạn |
| `attempts` | integer | Không | — | Số lần thử |
| `until_at` | timestamptz | Không | — | Mốc xét lại giới hạn |

<a id="login_sessions"></a>
## Phiên đăng nhập — `login_sessions`

Khóa chính token_hash. Dữ liệu phiên chỉ dùng nội bộ.

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải và tham chiếu |
|---|---|---|---|---|
| `token_hash` | bytea | Không | — | Giá trị băm mã phiên |
| `account_id` | uuid | Không | — | Tài khoản → `users.id` |
| `state` | jsonb | Không | — | Trạng thái xác thực và định danh thiết bị từ 036 |
| `expires` | bigint | Không | — | Hạn phiên theo hoạt động, mili giây Unix |
| `deadline` | bigint | Không | — | Hạn tối đa, mili giây Unix |
| `failures` | integer | Không | 0 | Số lần xác thực thất bại |

<a id="portal_articles"></a>
## Tin bài công khai — `portal_articles`

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã bài |
| `title` | text | Không | — | Tiêu đề |
| `body` | text | Không | — | Nội dung văn bản |
| `photo` | bytea | Không | — | Ảnh JPEG tối đa 750 KB |
| `caption` | text | Không | '' | Chú thích ảnh |
| `published_at` | timestamptz | Không | now() | Thời điểm đăng |
| `revision` | integer | Không | 1 | Phiên bản dùng khi sửa hoặc gỡ |
| `featured` | boolean | Không | false | Bài nổi bật do BCH chọn, tối đa một bài |
| `category` | text | Không | 'Tin chung' | Chuyên mục bài viết |

<a id="emergency_alerts"></a>
## Cảnh báo khẩn cấp — `emergency_alerts`

| Trường | Kiểu PostgreSQL | Cho NULL | Mặc định | Diễn giải |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã cảnh báo |
| `topic` | text | Không | — | Nhóm nguy cơ |
| `title` | text | Không | — | Tiêu đề |
| `scope` | text | Không | — | Mô tả khu vực |
| `body` | text | Không | — | Nội dung và hướng dẫn |
| `published_at` | timestamp with time zone | Không | now() | Giờ công bố |
| `expires_at` | timestamp with time zone | Không | — | Giờ hết hiệu lực |
| `withdrawn_at` | timestamp with time zone | Có | — | Giờ gỡ sớm |

<a id="partners"></a>
## Cơ quan, đơn vị và cơ sở — `partners`

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | gen_random_uuid() | Mã đơn vị |
| `name` | text | Không | — | Tên duy nhất trong danh mục hiện hành |
| `category` | text | Không | — | Nhóm lực lượng |
| `details` | jsonb | Không | {} | Địa chỉ, tọa độ, liên hệ, nguồn, ngày xác minh, năng lực và trạng thái. API ẩn phone và contact với cán bộ. published cho phép hiển thị trên cổng dân, publicPhone là số công khai riêng |
| `version` | integer | Không | 1 | Chống ghi đè khi hai người cùng sửa |
| `archived` | boolean | Không | false | Gỡ khỏi danh mục, giữ liên kết lịch sử |

<a id="partner_requests"></a>
## Nhật ký phối hợp — `partner_requests`

| Cột | Kiểu | Cho phép NULL | Mặc định | Ý nghĩa |
|---|---|---|---|---|
| `id` | uuid | Không | — | Mã đề nghị |
| `incident_id` | uuid | Không | — | Sự kiện |
| `ticket_id` | uuid | Có | — | Tin người dân khi mở từ tiếp nhận |
| `partner_id` | uuid | Không | — | Cơ quan, đơn vị và cơ sở |
| `unit_name` | text | Không | — | Tên đơn vị tại lúc đề nghị |
| `request` | text | Không | — | Nội dung ghi nhận nội bộ |
| `result` | text | Có | — | Kết quả do BCH nhập |
| `created_at` | timestamp with time zone | Không | now() | Lúc ghi nhận |
| `finished_at` | timestamp with time zone | Có | — | Lúc ghi kết quả |

## Khung nhìn `cabinet_directory`

Mỗi dòng tương ứng một tủ. Khung nhìn giữ các cột của `cabinets` và cộng `cabinet_items.quantity` theo `cabinet_id` và tên vật tư. Hai cột bổ sung là `life_jackets` cho áo phao và `buoys` cho phao, cùng kiểu integer. Nếu chưa có dòng vật tư tương ứng thì kết quả là NULL.

## Đối soát nghiệp vụ

- `citizen_status_reports.status` nhận `an_toan` hoặc `can_ho_tro`. Xem thêm accepted_at và completed_at để xác định tiến độ. Cột citizen_report_id trong sos_reports có ràng buộc duy nhất. Phiếu nhập hộ có thể không có tin gốc.
- `orders` lưu lệnh. `order_recipients` lưu trạng thái của từng tổ. Tài khoản xác nhận và tài khoản gửi báo cáo có thể khác nhau. Khi ghi hộ cần đối chiếu với nhật ký.
- `shelter_visits` là nguồn tính số đang ở điểm theo sự kiện. Cộng lượt den, trừ lượt di, gồm cả QR và nhập tay. Không cộng thêm số người trong phiếu cứu hộ.
- `users`, `push_devices`, `push_keys` và bản sao SQL chứa dữ liệu cần bảo vệ. Không đưa giá trị băm, khóa, mã tra cứu, thông tin liên lạc hay vị trí cá nhân vào tài liệu công khai.
