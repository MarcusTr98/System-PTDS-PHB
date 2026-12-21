# Từ điển cơ sở dữ liệu

Tên kỹ thuật dùng trong mã nguồn. Tên và giải nghĩa tiếng Việt dùng khi trao đổi nghiệp vụ.

## Tổ dân phố — `areas`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `code` | `text` | Mã tổ dân phố |
| `name` | `text` | Tên tổ dân phố |
| `boundary` | `jsonb` | Ranh giới dạng GeoJSON |
| `source` | `text` | Nguồn dữ liệu |
| `verified_at` | `timestamptz` | Thời điểm xác nhận |
| `is_example` | `boolean` | Bản ghi minh họa |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Cán bộ và người phụ trách — `staff`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `name` | `text` | Họ tên |
| `role` | `text` | Vai trò công tác |
| `active` | `boolean` | Đang tham gia |
| `is_example` | `boolean` | Bản ghi minh họa |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Điểm sơ tán — `sites`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `code` | `text` | Mã điểm, ví dụ T1 |
| `name` | `text` | Tên trường hoặc điểm |
| `address` | `text` | Địa chỉ |
| `latitude` | `double precision` | Vĩ độ |
| `longitude` | `double precision` | Kinh độ |
| `capacity` | `integer` | Sức chứa đã khảo sát |
| `manager_id` | `uuid` | Người phụ trách |
| `surveyed_at` | `timestamptz` | Ngày khảo sát |
| `is_example` | `boolean` | Bản ghi minh họa |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Phân công cán bộ theo địa bàn — `staff_assignments`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `staff_id` | `uuid` | Cán bộ |
| `area_id` | `uuid` | Tổ phụ trách |
| `role` | `text` | Vai trò tại tổ |
| `starts_at` | `timestamptz` | Bắt đầu phân công |
| `ends_at` | `timestamptz` | Kết thúc phân công |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Phân tuyến tổ đến điểm sơ tán — `site_areas`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `site_id` | `uuid` | Điểm sơ tán |
| `area_id` | `uuid` | Tổ dân phố |
| `priority` | `integer` | Thứ tự ưu tiên |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Sự kiện điều hành và diễn tập — `incidents`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `name` | `text` | Tên sự kiện |
| `mode` | `text` | Chế độ thực tế hoặc diễn tập |
| `status` | `text` | Trạng thái sự kiện |
| `starts_at` | `timestamptz` | Bắt đầu |
| `ends_at` | `timestamptz` | Kết thúc |
| `type` | `text` | Loại sự kiện |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Mốc địa phương và địa điểm trên bản đồ — `landmarks`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `area_id` | `uuid` | Tổ liên quan |
| `name` | `text` | Tên mốc |
| `kind` | `text` | Loại địa điểm |
| `latitude` | `double precision` | Vĩ độ |
| `longitude` | `double precision` | Kinh độ |
| `verified_at` | `timestamptz` | Ngày xác nhận |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Tuyến sơ tán đã khảo sát — `routes`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `area_id` | `uuid` | Tổ xuất phát |
| `site_id` | `uuid` | Điểm đến |
| `geometry` | `jsonb` | Đường đi GeoJSON |
| `surveyed_at` | `timestamptz` | Ngày khảo sát |
| `approved_at` | `timestamptz` | Ngày duyệt |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Tình trạng đường — `road_conditions`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `incident_id` | `uuid` | Sự kiện |
| `geometry` | `jsonb` | Vị trí đoạn đường GeoJSON |
| `description` | `text` | Mô tả ngập hoặc vật cản |
| `status` | `text` | Trạng thái xác minh |
| `verified_by` | `uuid` | Người xác nhận |
| `verified_at` | `timestamptz` | Thời điểm xác nhận |
| `expires_at` | `timestamptz` | Thời điểm cần kiểm tra lại |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Tủ cứu hộ tại cầu — `cabinets`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `code` | `text` | Mã tủ in trên QR |
| `name` | `text` | Tên tủ |
| `latitude` | `double precision` | Vĩ độ |
| `longitude` | `double precision` | Kinh độ |
| `status` | `text` | Tình trạng tủ |
| `inspected_at` | `timestamptz` | Ngày kiểm tra |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Vật tư trong tủ — `cabinet_items`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `cabinet_id` | `uuid` | Tủ cứu hộ |
| `item_name` | `text` | Tên vật tư |
| `quantity` | `integer` | Số lượng |
| `checked_at` | `timestamptz` | Ngày kiểm đếm |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Mẫu lệnh — `order_templates`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `name` | `text` | Tên mẫu |
| `content` | `text` | Nội dung mẫu |
| `version` | `integer` | Phiên bản |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Lệnh điều hành — `orders`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `incident_id` | `uuid` | Sự kiện |
| `template_id` | `uuid` | Mẫu lệnh |
| `title` | `text` | Tiêu đề |
| `summary` | `text` | Tóm tắt việc cần làm |
| `status` | `text` | Trạng thái lệnh |
| `approved_by` | `uuid` | Người duyệt |
| `published_at` | `timestamptz` | Thời điểm phát |
| `supersedes_id` | `uuid` | Lệnh được đính chính |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Tổ nhận lệnh và xác nhận — `order_recipients`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `order_id` | `uuid` | Lệnh |
| `area_id` | `uuid` | Tổ nhận |
| `acknowledged_at` | `timestamptz` | Thời điểm xác nhận |
| `report` | `text` | Báo cáo thực hiện |
| `reported_at` | `timestamptz` | Thời điểm báo cáo |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Yêu cầu cầu cứu — `sos_reports`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `incident_id` | `uuid` | Sự kiện |
| `client_request_id` | `text` | Mã yêu cầu để nhận diện gửi lại |
| `area_id` | `uuid` | Tổ liên quan |
| `latitude` | `double precision` | Vĩ độ |
| `longitude` | `double precision` | Kinh độ |
| `landmark` | `text` | Mốc gần vị trí |
| `people_count` | `integer` | Số người cần hỗ trợ |
| `notes` | `text` | Thông tin bổ sung |
| `status` | `text` | Trạng thái xử lý |
| `priority` | `text` | Mức khẩn do trực ban xác định |
| `parent_id` | `uuid` | Tin chính khi gộp trùng |
| `received_at` | `timestamptz` | Thời điểm tiếp nhận |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Đội hỗ trợ — `teams`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `name` | `text` | Tên đội |
| `contact` | `text` | Thông tin liên hệ công vụ |
| `availability` | `text` | Tình trạng sẵn sàng |
| `is_example` | `boolean` | Bản ghi minh họa |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Nhiệm vụ hỗ trợ — `assignments`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `sos_id` | `uuid` | Tin cầu cứu |
| `team_id` | `uuid` | Đội được giao |
| `assigned_at` | `timestamptz` | Thời điểm giao |
| `accepted_at` | `timestamptz` | Thời điểm nhận |
| `completed_at` | `timestamptz` | Thời điểm hoàn thành |
| `outcome` | `text` | Kết quả |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Hộ dân cần theo dõi — `households`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `area_id` | `uuid` | Tổ dân phố |
| `code` | `text` | Mã hộ do địa phương cấp |
| `member_count` | `integer` | Số thành viên |
| `contact` | `text` | Liên hệ khi cần |
| `assistance_notes` | `text` | Nhu cầu hỗ trợ cần thiết |
| `retention_until` | `date` | Ngày rà soát thời hạn lưu |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Báo an toàn — `safe_reports`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `incident_id` | `uuid` | Sự kiện |
| `area_id` | `uuid` | Tổ dân phố |
| `household_id` | `uuid` | Hộ liên quan nếu có |
| `count` | `integer` | Số người báo an toàn |
| `client_request_id` | `text` | Mã yêu cầu gửi lại |
| `received_at` | `timestamptz` | Thời điểm tiếp nhận |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Lượt đến và đi tại điểm sơ tán — `shelter_visits`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `incident_id` | `uuid` | Sự kiện |
| `site_id` | `uuid` | Điểm sơ tán |
| `household_id` | `uuid` | Hộ liên quan nếu có |
| `direction` | `text` | Lượt đến hoặc đi |
| `count` | `integer` | Số người trong lượt |
| `client_request_id` | `text` | Mã yêu cầu gửi lại |
| `recorded_at` | `timestamptz` | Thời điểm ghi nhận |
| `operator_id` | `uuid` | Người ghi nhận |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Nhu cầu tại điểm sơ tán — `site_needs`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `incident_id` | `uuid` | Sự kiện |
| `site_id` | `uuid` | Điểm sơ tán |
| `category` | `text` | Nhóm nhu cầu |
| `quantity` | `integer` | Số lượng |
| `unit` | `text` | Đơn vị tính |
| `status` | `text` | Trạng thái đáp ứng |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Phản ánh về tủ cứu hộ — `cabinet_reports`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `cabinet_id` | `uuid` | Tủ liên quan |
| `incident_id` | `uuid` | Sự kiện nếu có |
| `kind` | `text` | Loại phản ánh |
| `message` | `text` | Nội dung |
| `status` | `text` | Trạng thái xử lý |
| `received_at` | `timestamptz` | Thời điểm nhận |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Thông báo và kết quả gửi — `notifications`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `incident_id` | `uuid` | Sự kiện |
| `event_type` | `text` | Loại sự kiện |
| `recipient_ref` | `text` | Mã người hoặc nhóm nhận |
| `channel` | `text` | Kênh gửi |
| `status` | `text` | Trạng thái gửi |
| `attempts` | `integer` | Số lần thử |
| `next_attempt_at` | `timestamptz` | Lần thử tiếp theo |
| `sent_at` | `timestamptz` | Thời điểm gửi |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Lịch sử thao tác nghiệp vụ — `audit_events`

| Trường | Kiểu PostgreSQL | Giải nghĩa |
|---|---|---|
| `id` | `uuid` | Mã định danh bản ghi |
| `actor_id` | `uuid` | Người thực hiện nếu có |
| `action` | `text` | Thao tác |
| `entity_type` | `text` | Loại bản ghi |
| `entity_id` | `uuid` | Mã bản ghi liên quan |
| `occurred_at` | `timestamptz` | Thời điểm thao tác |
| `summary` | `text` | Tóm tắt thay đổi |
| `created_at` | `timestamptz` | Thời điểm tạo |

## Vai trò công tác — work_roles

| Trường | Kiểu | Giải nghĩa |
|---|---|---|
| code | text | Mã vai trò |
| name | text | Tên vai trò |
| description | text | Mô tả công việc |

## Vai trò của cán bộ — staff_work_roles

| Trường | Kiểu | Giải nghĩa |
|---|---|---|
| staff_id | uuid | Cán bộ |
| role_code | text | Mã vai trò công tác |

