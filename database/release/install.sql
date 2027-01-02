-- Fresh database only. Includes migration data, no demo or user records from source DB.
BEGIN;
SELECT pg_advisory_xact_lock(734281904);
CREATE TABLE schema_migrations(filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now());

-- 001_schema.sql
-- PostgreSQL: lược đồ nghiệp vụ phòng thủ dân sự

CREATE TABLE areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  boundary jsonb,
  source text,
  verified_at timestamptz,
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE areas IS 'Tổ dân phố';
COMMENT ON COLUMN areas.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN areas.code IS 'Mã tổ dân phố';
COMMENT ON COLUMN areas.name IS 'Tên tổ dân phố';
COMMENT ON COLUMN areas.boundary IS 'Ranh giới dạng GeoJSON';
COMMENT ON COLUMN areas.source IS 'Nguồn dữ liệu';
COMMENT ON COLUMN areas.verified_at IS 'Thời điểm xác nhận';
COMMENT ON COLUMN areas.is_example IS 'Bản ghi minh họa';
COMMENT ON COLUMN areas.created_at IS 'Thời điểm tạo';
CREATE TABLE staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE staff IS 'Cán bộ và người phụ trách';
COMMENT ON COLUMN staff.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN staff.name IS 'Họ tên';
COMMENT ON COLUMN staff.role IS 'Vai trò công tác';
COMMENT ON COLUMN staff.active IS 'Đang tham gia';
COMMENT ON COLUMN staff.is_example IS 'Bản ghi minh họa';
COMMENT ON COLUMN staff.created_at IS 'Thời điểm tạo';
CREATE TABLE sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  address text,
  latitude double precision,
  longitude double precision,
  capacity integer,
  manager_id uuid REFERENCES staff(id),
  surveyed_at timestamptz,
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (capacity IS NULL OR capacity >= 0)
);
COMMENT ON TABLE sites IS 'Điểm sơ tán';
COMMENT ON COLUMN sites.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN sites.code IS 'Mã điểm, ví dụ T1';
COMMENT ON COLUMN sites.name IS 'Tên trường hoặc điểm';
COMMENT ON COLUMN sites.address IS 'Địa chỉ';
COMMENT ON COLUMN sites.latitude IS 'Vĩ độ';
COMMENT ON COLUMN sites.longitude IS 'Kinh độ';
COMMENT ON COLUMN sites.capacity IS 'Sức chứa đã khảo sát';
COMMENT ON COLUMN sites.manager_id IS 'Người phụ trách';
CREATE INDEX idx_sites_manager_id ON sites(manager_id);
COMMENT ON COLUMN sites.surveyed_at IS 'Ngày khảo sát';
COMMENT ON COLUMN sites.is_example IS 'Bản ghi minh họa';
COMMENT ON COLUMN sites.created_at IS 'Thời điểm tạo';
CREATE TABLE staff_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff(id),
  area_id uuid NOT NULL REFERENCES areas(id),
  role text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE staff_assignments IS 'Phân công cán bộ theo địa bàn';
COMMENT ON COLUMN staff_assignments.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN staff_assignments.staff_id IS 'Cán bộ';
CREATE INDEX idx_staff_assignments_staff_id ON staff_assignments(staff_id);
COMMENT ON COLUMN staff_assignments.area_id IS 'Tổ phụ trách';
CREATE INDEX idx_staff_assignments_area_id ON staff_assignments(area_id);
COMMENT ON COLUMN staff_assignments.role IS 'Vai trò tại tổ';
COMMENT ON COLUMN staff_assignments.starts_at IS 'Bắt đầu phân công';
COMMENT ON COLUMN staff_assignments.ends_at IS 'Kết thúc phân công';
COMMENT ON COLUMN staff_assignments.created_at IS 'Thời điểm tạo';
CREATE TABLE site_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  area_id uuid NOT NULL REFERENCES areas(id),
  priority integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE site_areas IS 'Phân tuyến tổ đến điểm sơ tán';
COMMENT ON COLUMN site_areas.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN site_areas.site_id IS 'Điểm sơ tán';
CREATE INDEX idx_site_areas_site_id ON site_areas(site_id);
COMMENT ON COLUMN site_areas.area_id IS 'Tổ dân phố';
CREATE INDEX idx_site_areas_area_id ON site_areas(area_id);
COMMENT ON COLUMN site_areas.priority IS 'Thứ tự ưu tiên';
COMMENT ON COLUMN site_areas.created_at IS 'Thời điểm tạo';
CREATE TABLE incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  mode text NOT NULL,
  status text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  type text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (mode IN ('thuc', 'dien_tap'))
);
COMMENT ON TABLE incidents IS 'Sự kiện điều hành và diễn tập';
COMMENT ON COLUMN incidents.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN incidents.name IS 'Tên sự kiện';
COMMENT ON COLUMN incidents.mode IS 'Chế độ thực tế hoặc diễn tập';
COMMENT ON COLUMN incidents.status IS 'Trạng thái sự kiện';
COMMENT ON COLUMN incidents.starts_at IS 'Bắt đầu';
COMMENT ON COLUMN incidents.ends_at IS 'Kết thúc';
COMMENT ON COLUMN incidents.type IS 'Loại sự kiện';
COMMENT ON COLUMN incidents.created_at IS 'Thời điểm tạo';
CREATE TABLE landmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id uuid REFERENCES areas(id),
  name text NOT NULL,
  kind text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE landmarks IS 'Mốc địa phương và địa điểm trên bản đồ';
COMMENT ON COLUMN landmarks.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN landmarks.area_id IS 'Tổ liên quan';
CREATE INDEX idx_landmarks_area_id ON landmarks(area_id);
COMMENT ON COLUMN landmarks.name IS 'Tên mốc';
COMMENT ON COLUMN landmarks.kind IS 'Loại địa điểm';
COMMENT ON COLUMN landmarks.latitude IS 'Vĩ độ';
COMMENT ON COLUMN landmarks.longitude IS 'Kinh độ';
COMMENT ON COLUMN landmarks.verified_at IS 'Ngày xác nhận';
COMMENT ON COLUMN landmarks.created_at IS 'Thời điểm tạo';
CREATE TABLE routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id uuid NOT NULL REFERENCES areas(id),
  site_id uuid NOT NULL REFERENCES sites(id),
  geometry jsonb NOT NULL,
  surveyed_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE routes IS 'Tuyến sơ tán đã khảo sát';
COMMENT ON COLUMN routes.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN routes.area_id IS 'Tổ xuất phát';
CREATE INDEX idx_routes_area_id ON routes(area_id);
COMMENT ON COLUMN routes.site_id IS 'Điểm đến';
CREATE INDEX idx_routes_site_id ON routes(site_id);
COMMENT ON COLUMN routes.geometry IS 'Đường đi GeoJSON';
COMMENT ON COLUMN routes.surveyed_at IS 'Ngày khảo sát';
COMMENT ON COLUMN routes.approved_at IS 'Ngày duyệt';
COMMENT ON COLUMN routes.created_at IS 'Thời điểm tạo';
CREATE TABLE road_conditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  geometry jsonb NOT NULL,
  description text NOT NULL,
  status text NOT NULL,
  verified_by uuid REFERENCES staff(id),
  verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE road_conditions IS 'Tình trạng đường';
COMMENT ON COLUMN road_conditions.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN road_conditions.incident_id IS 'Sự kiện';
CREATE INDEX idx_road_conditions_incident_id ON road_conditions(incident_id);
COMMENT ON COLUMN road_conditions.geometry IS 'Vị trí đoạn đường GeoJSON';
COMMENT ON COLUMN road_conditions.description IS 'Mô tả ngập hoặc vật cản';
COMMENT ON COLUMN road_conditions.status IS 'Trạng thái xác minh';
COMMENT ON COLUMN road_conditions.verified_by IS 'Người xác nhận';
CREATE INDEX idx_road_conditions_verified_by ON road_conditions(verified_by);
COMMENT ON COLUMN road_conditions.verified_at IS 'Thời điểm xác nhận';
COMMENT ON COLUMN road_conditions.expires_at IS 'Thời điểm cần kiểm tra lại';
COMMENT ON COLUMN road_conditions.created_at IS 'Thời điểm tạo';
CREATE TABLE cabinets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  latitude double precision,
  longitude double precision,
  status text NOT NULL,
  inspected_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE cabinets IS 'Tủ cứu hộ tại cầu';
COMMENT ON COLUMN cabinets.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN cabinets.code IS 'Mã tủ in trên QR';
COMMENT ON COLUMN cabinets.name IS 'Tên tủ';
COMMENT ON COLUMN cabinets.latitude IS 'Vĩ độ';
COMMENT ON COLUMN cabinets.longitude IS 'Kinh độ';
COMMENT ON COLUMN cabinets.status IS 'Tình trạng tủ';
COMMENT ON COLUMN cabinets.inspected_at IS 'Ngày kiểm tra';
COMMENT ON COLUMN cabinets.created_at IS 'Thời điểm tạo';
CREATE TABLE cabinet_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_id uuid NOT NULL REFERENCES cabinets(id),
  item_name text NOT NULL,
  quantity integer NOT NULL,
  checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (quantity >= 0)
);
COMMENT ON TABLE cabinet_items IS 'Vật tư trong tủ';
COMMENT ON COLUMN cabinet_items.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN cabinet_items.cabinet_id IS 'Tủ cứu hộ';
CREATE INDEX idx_cabinet_items_cabinet_id ON cabinet_items(cabinet_id);
COMMENT ON COLUMN cabinet_items.item_name IS 'Tên vật tư';
COMMENT ON COLUMN cabinet_items.quantity IS 'Số lượng';
COMMENT ON COLUMN cabinet_items.checked_at IS 'Ngày kiểm đếm';
COMMENT ON COLUMN cabinet_items.created_at IS 'Thời điểm tạo';
CREATE TABLE order_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  content text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE order_templates IS 'Mẫu lệnh';
COMMENT ON COLUMN order_templates.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN order_templates.name IS 'Tên mẫu';
COMMENT ON COLUMN order_templates.content IS 'Nội dung mẫu';
COMMENT ON COLUMN order_templates.version IS 'Phiên bản';
COMMENT ON COLUMN order_templates.created_at IS 'Thời điểm tạo';
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  template_id uuid REFERENCES order_templates(id),
  title text NOT NULL,
  summary text NOT NULL,
  status text NOT NULL,
  approved_by uuid REFERENCES staff(id),
  published_at timestamptz,
  supersedes_id uuid REFERENCES orders(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE orders IS 'Lệnh điều hành';
COMMENT ON COLUMN orders.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN orders.incident_id IS 'Sự kiện';
CREATE INDEX idx_orders_incident_id ON orders(incident_id);
COMMENT ON COLUMN orders.template_id IS 'Mẫu lệnh';
CREATE INDEX idx_orders_template_id ON orders(template_id);
COMMENT ON COLUMN orders.title IS 'Tiêu đề';
COMMENT ON COLUMN orders.summary IS 'Tóm tắt việc cần làm';
COMMENT ON COLUMN orders.status IS 'Trạng thái lệnh';
COMMENT ON COLUMN orders.approved_by IS 'Người duyệt';
CREATE INDEX idx_orders_approved_by ON orders(approved_by);
COMMENT ON COLUMN orders.published_at IS 'Thời điểm phát';
COMMENT ON COLUMN orders.supersedes_id IS 'Lệnh được đính chính';
CREATE INDEX idx_orders_supersedes_id ON orders(supersedes_id);
COMMENT ON COLUMN orders.created_at IS 'Thời điểm tạo';
CREATE TABLE order_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id),
  area_id uuid NOT NULL REFERENCES areas(id),
  acknowledged_at timestamptz,
  report text,
  reported_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE order_recipients IS 'Tổ nhận lệnh và xác nhận';
COMMENT ON COLUMN order_recipients.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN order_recipients.order_id IS 'Lệnh';
CREATE INDEX idx_order_recipients_order_id ON order_recipients(order_id);
COMMENT ON COLUMN order_recipients.area_id IS 'Tổ nhận';
CREATE INDEX idx_order_recipients_area_id ON order_recipients(area_id);
COMMENT ON COLUMN order_recipients.acknowledged_at IS 'Thời điểm xác nhận';
COMMENT ON COLUMN order_recipients.report IS 'Báo cáo thực hiện';
COMMENT ON COLUMN order_recipients.reported_at IS 'Thời điểm báo cáo';
COMMENT ON COLUMN order_recipients.created_at IS 'Thời điểm tạo';
CREATE TABLE sos_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  client_request_id text NOT NULL UNIQUE,
  area_id uuid REFERENCES areas(id),
  latitude double precision,
  longitude double precision,
  landmark text,
  people_count integer,
  notes text,
  status text NOT NULL,
  priority text,
  parent_id uuid REFERENCES sos_reports(id),
  received_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (people_count IS NULL OR people_count > 0)
);
COMMENT ON TABLE sos_reports IS 'Yêu cầu cầu cứu';
COMMENT ON COLUMN sos_reports.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN sos_reports.incident_id IS 'Sự kiện';
CREATE INDEX idx_sos_reports_incident_id ON sos_reports(incident_id);
COMMENT ON COLUMN sos_reports.client_request_id IS 'Mã yêu cầu để nhận diện gửi lại';
COMMENT ON COLUMN sos_reports.area_id IS 'Tổ liên quan';
CREATE INDEX idx_sos_reports_area_id ON sos_reports(area_id);
COMMENT ON COLUMN sos_reports.latitude IS 'Vĩ độ';
COMMENT ON COLUMN sos_reports.longitude IS 'Kinh độ';
COMMENT ON COLUMN sos_reports.landmark IS 'Mốc gần vị trí';
COMMENT ON COLUMN sos_reports.people_count IS 'Số người cần hỗ trợ';
COMMENT ON COLUMN sos_reports.notes IS 'Thông tin bổ sung';
COMMENT ON COLUMN sos_reports.status IS 'Trạng thái xử lý';
COMMENT ON COLUMN sos_reports.priority IS 'Mức khẩn do trực ban xác định';
COMMENT ON COLUMN sos_reports.parent_id IS 'Tin chính khi gộp trùng';
CREATE INDEX idx_sos_reports_parent_id ON sos_reports(parent_id);
COMMENT ON COLUMN sos_reports.received_at IS 'Thời điểm tiếp nhận';
COMMENT ON COLUMN sos_reports.created_at IS 'Thời điểm tạo';
CREATE TABLE teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact text,
  availability text NOT NULL,
  is_example boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE teams IS 'Đội hỗ trợ';
COMMENT ON COLUMN teams.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN teams.name IS 'Tên đội';
COMMENT ON COLUMN teams.contact IS 'Thông tin liên hệ công vụ';
COMMENT ON COLUMN teams.availability IS 'Tình trạng sẵn sàng';
COMMENT ON COLUMN teams.is_example IS 'Bản ghi minh họa';
COMMENT ON COLUMN teams.created_at IS 'Thời điểm tạo';
CREATE TABLE assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sos_id uuid NOT NULL REFERENCES sos_reports(id),
  team_id uuid NOT NULL REFERENCES teams(id),
  assigned_at timestamptz NOT NULL,
  accepted_at timestamptz,
  completed_at timestamptz,
  outcome text,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE assignments IS 'Nhiệm vụ hỗ trợ';
COMMENT ON COLUMN assignments.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN assignments.sos_id IS 'Tin cầu cứu';
CREATE INDEX idx_assignments_sos_id ON assignments(sos_id);
COMMENT ON COLUMN assignments.team_id IS 'Đội được giao';
CREATE INDEX idx_assignments_team_id ON assignments(team_id);
COMMENT ON COLUMN assignments.assigned_at IS 'Thời điểm giao';
COMMENT ON COLUMN assignments.accepted_at IS 'Thời điểm nhận';
COMMENT ON COLUMN assignments.completed_at IS 'Thời điểm hoàn thành';
COMMENT ON COLUMN assignments.outcome IS 'Kết quả';
COMMENT ON COLUMN assignments.created_at IS 'Thời điểm tạo';
CREATE TABLE households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id uuid NOT NULL REFERENCES areas(id),
  code text NOT NULL UNIQUE,
  member_count integer NOT NULL,
  contact text,
  assistance_notes text,
  retention_until date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (member_count > 0)
);
COMMENT ON TABLE households IS 'Hộ dân cần theo dõi';
COMMENT ON COLUMN households.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN households.area_id IS 'Tổ dân phố';
CREATE INDEX idx_households_area_id ON households(area_id);
COMMENT ON COLUMN households.code IS 'Mã hộ do địa phương cấp';
COMMENT ON COLUMN households.member_count IS 'Số thành viên';
COMMENT ON COLUMN households.contact IS 'Liên hệ khi cần';
COMMENT ON COLUMN households.assistance_notes IS 'Nhu cầu hỗ trợ cần thiết';
COMMENT ON COLUMN households.retention_until IS 'Ngày rà soát thời hạn lưu';
COMMENT ON COLUMN households.created_at IS 'Thời điểm tạo';
CREATE TABLE safe_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  area_id uuid NOT NULL REFERENCES areas(id),
  household_id uuid REFERENCES households(id),
  count integer NOT NULL,
  client_request_id text NOT NULL UNIQUE,
  received_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (count > 0)
);
COMMENT ON TABLE safe_reports IS 'Báo an toàn';
COMMENT ON COLUMN safe_reports.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN safe_reports.incident_id IS 'Sự kiện';
CREATE INDEX idx_safe_reports_incident_id ON safe_reports(incident_id);
COMMENT ON COLUMN safe_reports.area_id IS 'Tổ dân phố';
CREATE INDEX idx_safe_reports_area_id ON safe_reports(area_id);
COMMENT ON COLUMN safe_reports.household_id IS 'Hộ liên quan nếu có';
CREATE INDEX idx_safe_reports_household_id ON safe_reports(household_id);
COMMENT ON COLUMN safe_reports.count IS 'Số người báo an toàn';
COMMENT ON COLUMN safe_reports.client_request_id IS 'Mã yêu cầu gửi lại';
COMMENT ON COLUMN safe_reports.received_at IS 'Thời điểm tiếp nhận';
COMMENT ON COLUMN safe_reports.created_at IS 'Thời điểm tạo';
CREATE TABLE shelter_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  site_id uuid NOT NULL REFERENCES sites(id),
  household_id uuid REFERENCES households(id),
  direction text NOT NULL,
  count integer NOT NULL,
  client_request_id text NOT NULL UNIQUE,
  recorded_at timestamptz NOT NULL,
  operator_id uuid REFERENCES staff(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (count > 0),
  CHECK (direction IN ('den', 'di'))
);
COMMENT ON TABLE shelter_visits IS 'Lượt đến và đi tại điểm sơ tán';
COMMENT ON COLUMN shelter_visits.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN shelter_visits.incident_id IS 'Sự kiện';
CREATE INDEX idx_shelter_visits_incident_id ON shelter_visits(incident_id);
COMMENT ON COLUMN shelter_visits.site_id IS 'Điểm sơ tán';
CREATE INDEX idx_shelter_visits_site_id ON shelter_visits(site_id);
COMMENT ON COLUMN shelter_visits.household_id IS 'Hộ liên quan nếu có';
CREATE INDEX idx_shelter_visits_household_id ON shelter_visits(household_id);
COMMENT ON COLUMN shelter_visits.direction IS 'Lượt đến hoặc đi';
COMMENT ON COLUMN shelter_visits.count IS 'Số người trong lượt';
COMMENT ON COLUMN shelter_visits.client_request_id IS 'Mã yêu cầu gửi lại';
COMMENT ON COLUMN shelter_visits.recorded_at IS 'Thời điểm ghi nhận';
COMMENT ON COLUMN shelter_visits.operator_id IS 'Người ghi nhận';
CREATE INDEX idx_shelter_visits_operator_id ON shelter_visits(operator_id);
COMMENT ON COLUMN shelter_visits.created_at IS 'Thời điểm tạo';
CREATE TABLE site_needs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  site_id uuid NOT NULL REFERENCES sites(id),
  category text NOT NULL,
  quantity integer NOT NULL,
  unit text NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (quantity > 0)
);
COMMENT ON TABLE site_needs IS 'Nhu cầu tại điểm sơ tán';
COMMENT ON COLUMN site_needs.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN site_needs.incident_id IS 'Sự kiện';
CREATE INDEX idx_site_needs_incident_id ON site_needs(incident_id);
COMMENT ON COLUMN site_needs.site_id IS 'Điểm sơ tán';
CREATE INDEX idx_site_needs_site_id ON site_needs(site_id);
COMMENT ON COLUMN site_needs.category IS 'Nhóm nhu cầu';
COMMENT ON COLUMN site_needs.quantity IS 'Số lượng';
COMMENT ON COLUMN site_needs.unit IS 'Đơn vị tính';
COMMENT ON COLUMN site_needs.status IS 'Trạng thái đáp ứng';
COMMENT ON COLUMN site_needs.created_at IS 'Thời điểm tạo';
CREATE TABLE cabinet_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_id uuid NOT NULL REFERENCES cabinets(id),
  incident_id uuid REFERENCES incidents(id),
  kind text NOT NULL,
  message text,
  status text NOT NULL,
  received_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE cabinet_reports IS 'Phản ánh về tủ cứu hộ';
COMMENT ON COLUMN cabinet_reports.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN cabinet_reports.cabinet_id IS 'Tủ liên quan';
CREATE INDEX idx_cabinet_reports_cabinet_id ON cabinet_reports(cabinet_id);
COMMENT ON COLUMN cabinet_reports.incident_id IS 'Sự kiện nếu có';
CREATE INDEX idx_cabinet_reports_incident_id ON cabinet_reports(incident_id);
COMMENT ON COLUMN cabinet_reports.kind IS 'Loại phản ánh';
COMMENT ON COLUMN cabinet_reports.message IS 'Nội dung';
COMMENT ON COLUMN cabinet_reports.status IS 'Trạng thái xử lý';
COMMENT ON COLUMN cabinet_reports.received_at IS 'Thời điểm nhận';
COMMENT ON COLUMN cabinet_reports.created_at IS 'Thời điểm tạo';
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  event_type text NOT NULL,
  recipient_ref text NOT NULL,
  channel text NOT NULL,
  status text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE notifications IS 'Thông báo và kết quả gửi';
COMMENT ON COLUMN notifications.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN notifications.incident_id IS 'Sự kiện';
CREATE INDEX idx_notifications_incident_id ON notifications(incident_id);
COMMENT ON COLUMN notifications.event_type IS 'Loại sự kiện';
COMMENT ON COLUMN notifications.recipient_ref IS 'Mã người hoặc nhóm nhận';
COMMENT ON COLUMN notifications.channel IS 'Kênh gửi';
COMMENT ON COLUMN notifications.status IS 'Trạng thái gửi';
COMMENT ON COLUMN notifications.attempts IS 'Số lần thử';
COMMENT ON COLUMN notifications.next_attempt_at IS 'Lần thử tiếp theo';
COMMENT ON COLUMN notifications.sent_at IS 'Thời điểm gửi';
COMMENT ON COLUMN notifications.created_at IS 'Thời điểm tạo';
CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES staff(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  occurred_at timestamptz NOT NULL,
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE audit_events IS 'Lịch sử thao tác nghiệp vụ';
COMMENT ON COLUMN audit_events.id IS 'Mã định danh bản ghi';
COMMENT ON COLUMN audit_events.actor_id IS 'Người thực hiện nếu có';
CREATE INDEX idx_audit_events_actor_id ON audit_events(actor_id);
COMMENT ON COLUMN audit_events.action IS 'Thao tác';
COMMENT ON COLUMN audit_events.entity_type IS 'Loại bản ghi';
COMMENT ON COLUMN audit_events.entity_id IS 'Mã bản ghi liên quan';
COMMENT ON COLUMN audit_events.occurred_at IS 'Thời điểm thao tác';
COMMENT ON COLUMN audit_events.summary IS 'Tóm tắt thay đổi';
COMMENT ON COLUMN audit_events.created_at IS 'Thời điểm tạo';

INSERT INTO schema_migrations(filename,checksum) VALUES ('001_schema.sql','0372ca72349d85114586e05e695070ddc5649ea7994ba82d22c63f8ce2d1c717');

-- 004_vai_tro_nghiep_vu.sql
-- Danh mục vai trò công tác của cán bộ, dùng cho quản lý phân công.

CREATE TABLE IF NOT EXISTS work_roles (
  code text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_work_roles (
  staff_id uuid NOT NULL REFERENCES staff(id),
  role_code text NOT NULL REFERENCES work_roles(code),
  PRIMARY KEY (staff_id, role_code)
);
COMMENT ON TABLE work_roles IS 'Danh mục vai trò công tác';
COMMENT ON TABLE staff_work_roles IS 'Vai trò công tác của cán bộ';
INSERT INTO work_roles (code, name, description) VALUES
 ('CHI_HUY_TRUONG', 'Chỉ huy trưởng', 'Chỉ huy chung và duyệt lệnh'),
 ('CHI_HUY_PHO', 'Chỉ huy phó', 'Điều hành theo phân công'),
 ('TRUC_BAN', 'Trực ban', 'Tiếp nhận và theo dõi sự việc'),
 ('TO_TRUONG', 'Tổ trưởng tổ dân phố', 'Xác nhận lệnh và báo cáo theo tổ'),
 ('DOI_HO_TRO', 'Đội hỗ trợ', 'Thực hiện nhiệm vụ được giao'),
 ('QUAN_LY_DIEM', 'Quản lý điểm sơ tán', 'Theo dõi lượt đến đi và nhu cầu')
ON CONFLICT (code) DO NOTHING;

INSERT INTO schema_migrations(filename,checksum) VALUES ('004_vai_tro_nghiep_vu.sql','9d886b7e802c7e692138115e8d1d73c709a4b09d5b52dfb0f13fdddd976b9cb9');

-- 012_danh_muc_van_hanh.sql
-- Tách bản ghi minh họa cũ khỏi danh mục điều hành.
-- Giữ nguyên lịch sử đã tạo và các tên tổ do người dùng cung cấp.

ALTER TABLE incidents ADD COLUMN IF NOT EXISTS type text;
ALTER TABLE areas ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
ALTER TABLE sites ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS is_example boolean NOT NULL DEFAULT false;
UPDATE areas SET is_example=true WHERE code IN ('MAU-01','MAU-02') OR name LIKE 'Tổ dân phố minh họa %';
UPDATE sites SET is_example=true WHERE code='MAU-T1' OR code ~ '^MINH-HOA-T[1-5]$';
UPDATE staff SET is_example=true WHERE name LIKE '%minh họa%';
UPDATE teams SET is_example=true WHERE name LIKE '%minh họa%';
-- Khi chưa có người thao tác được xác định, để trống thay vì gán cán bộ giả.
ALTER TABLE audit_events ALTER COLUMN actor_id DROP NOT NULL;
ALTER TABLE shelter_visits ALTER COLUMN operator_id DROP NOT NULL;

INSERT INTO schema_migrations(filename,checksum) VALUES ('012_danh_muc_van_hanh.sql','e2ef757062a434533b660ca68a555e1fc86dd7933e4d7f719acbe7fcf95b0d5e');

-- 014_thong_bao_cong_khai.sql

CREATE TABLE IF NOT EXISTS public_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations(filename,checksum) VALUES ('014_thong_bao_cong_khai.sql','60c4d0dd85a0e6bb1b0e79108772735e974be1a883d2140c582e68bd4eb81c6b');

-- 015_doi_tuong_ban_do.sql

CREATE TABLE IF NOT EXISTS map_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  geometry jsonb NOT NULL,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations(filename,checksum) VALUES ('015_doi_tuong_ban_do.sql','6a86e83d7c2a5e908625e0cd7ea70a196b7a32ed9a3a7e0ecf8581612e384080');

-- 016_bieu_tuong_ban_do.sql

ALTER TABLE map_features ADD COLUMN IF NOT EXISTS symbol text NOT NULL DEFAULT 'pin';

INSERT INTO schema_migrations(filename,checksum) VALUES ('016_bieu_tuong_ban_do.sql','53f77b0f74bf9f01a73f96381c8d41b58b70d919d63f548d52cb52c0feb60028');

-- 017_mot_su_kien_dang_mo.sql
-- Mỗi thời điểm chỉ có một sự kiện thực đang diễn ra.

CREATE UNIQUE INDEX IF NOT EXISTS incidents_one_active_real
  ON incidents ((1)) WHERE mode='thuc' AND status='dang_dien_ra';

INSERT INTO schema_migrations(filename,checksum) VALUES ('017_mot_su_kien_dang_mo.sql','bea88e048a912c0f9c36313ac242fbb2dd9081a0405c7c9ac7a5abc423ce922c');

-- 018_bao_trang_thai_nguoi_dan.sql

CREATE TABLE IF NOT EXISTS citizen_status_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  request_id text NOT NULL UNIQUE,
  status text NOT NULL CHECK (status IN ('an_toan','can_ho_tro')),
  people_count integer NOT NULL CHECK (people_count BETWEEN 1 AND 1000),
  area_id uuid REFERENCES areas(id),
  latitude double precision,
  longitude double precision,
  landmark text,
  details text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CHECK (latitude IS NULL OR abs(latitude) <= 90),
  CHECK (longitude IS NULL OR abs(longitude) <= 180)
);
CREATE INDEX IF NOT EXISTS idx_citizen_status_incident_created
  ON citizen_status_reports(incident_id, created_at DESC);

INSERT INTO schema_migrations(filename,checksum) VALUES ('018_bao_trang_thai_nguoi_dan.sql','7f4480c5e39a003d0e4c606f9477a33d341dbf6c26436f76cd077ed54abd0020');

-- 019_theo_doi.sql
ALTER TABLE citizen_status_reports ADD COLUMN completed_at timestamptz;
ALTER TABLE staff ADD COLUMN demo_key text UNIQUE;
ALTER TABLE map_features ADD COLUMN demo_area_id uuid UNIQUE REFERENCES areas(id);
INSERT INTO work_roles(code,name,description) VALUES
('THU_KY','Thư ký','Tổng hợp báo cáo sự kiện'),
('THUONG_TRUC_DAN_SU','Thường trực dân sự','Nhận thông báo và theo dõi tình hình tại tổ')
ON CONFLICT DO NOTHING;

INSERT INTO schema_migrations(filename,checksum) VALUES ('019_theo_doi.sql','b878a200bcbbb52f8d2b782e5c14ff347a44b8839485f9febcf635c0e9ab388f');

-- 020_gia_dinh.sql
ALTER TABLE sites ADD COLUMN assumptions jsonb;

INSERT INTO schema_migrations(filename,checksum) VALUES ('020_gia_dinh.sql','134158b55aa3bcb64e4d006d87022b8fa3ba98a1e277477feb88bfe41d2b8c37');

-- 021_can_bo.sql
ALTER TABLE staff ADD COLUMN login_phone text UNIQUE;
-- Số mô phỏng, không gửi SMS. Giữ nguyên tên cá nhân đã được sửa.
UPDATE staff SET login_phone = '0000000' || CASE role WHEN 'TO_TRUONG' THEN '1' ELSE '2' END || right(demo_key,2)
WHERE demo_key ~ '^(TO_TRUONG|THUONG_TRUC_DAN_SU)TDP-[0-9]{2}$';

INSERT INTO schema_migrations(filename,checksum) VALUES ('021_can_bo.sql','18ed39bb09e3abe5c6128df513a1fcb87768618bb6dfb54e04c891406310f823');

-- 022_cau.sql
CREATE TABLE bridges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  route text NOT NULL,
  latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180),
  note text NOT NULL,
  life_jackets integer CHECK(life_jackets >= 0)
);
COMMENT ON COLUMN bridges.life_jackets IS 'NULL khi chưa kiểm kê, 0 khi xác nhận không có';

INSERT INTO schema_migrations(filename,checksum) VALUES ('022_cau.sql','50f2cfdf4b3c94755da28818d969359334f3709496c8ce7aa0247ecc18eb6d25');

-- 023_tu_cuu_ho.sql
ALTER TABLE cabinets ADD COLUMN route text NOT NULL DEFAULT '', ADD COLUMN note text NOT NULL DEFAULT '';
INSERT INTO cabinets(id,code,name,latitude,longitude,status,route,note)
SELECT id,code,name,latitude,longitude,'chua_kiem_ke',route,note FROM bridges;
INSERT INTO cabinet_items(cabinet_id,item_name,quantity)
SELECT id,'Áo phao',life_jackets FROM bridges WHERE life_jackets IS NOT NULL;
ALTER TABLE bridges RENAME TO legacy_bridges_022;
CREATE VIEW cabinet_directory AS
SELECT c.*,
  (SELECT sum(quantity)::int FROM cabinet_items WHERE cabinet_id=c.id AND item_name='Áo phao') life_jackets,
  (SELECT sum(quantity)::int FROM cabinet_items WHERE cabinet_id=c.id AND item_name='Phao') buoys
FROM cabinets c;

INSERT INTO schema_migrations(filename,checksum) VALUES ('023_tu_cuu_ho.sql','ad10a9c586f24edf63a9cad8701c0a792925c3d38e813ae63170e5a013585063');

-- 024_users.sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  staff_id uuid UNIQUE REFERENCES staff(id) ON DELETE CASCADE,
  access_group text NOT NULL CHECK(access_group IN ('command','staff')),
  enabled boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (access_group='command' OR staff_id IS NOT NULL)
);
INSERT INTO users(username,staff_id,access_group)
SELECT accounts.username,s.id,'command'
FROM (VALUES ('admin','CHI_HUY_TRUONG'),('chihuypho','CHI_HUY_PHO'),('thuky','THU_KY')) accounts(username,role)
LEFT JOIN staff s ON s.demo_key=accounts.role;

-- Tài khoản mới từ danh mục chỉ có quyền đọc, kể cả khi đổi chức danh.
CREATE FUNCTION sync_staff_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.demo_key IN ('CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY') THEN
    UPDATE users SET staff_id=NEW.id WHERE staff_id IS NULL AND username=CASE NEW.demo_key
      WHEN 'CHI_HUY_TRUONG' THEN 'admin' WHEN 'CHI_HUY_PHO' THEN 'chihuypho' ELSE 'thuky' END;
  ELSIF NOT NEW.is_example THEN
    INSERT INTO users(username,staff_id,access_group) VALUES('staff-'||NEW.id,NEW.id,'staff')
    ON CONFLICT(staff_id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER staff_user_insert AFTER INSERT ON staff FOR EACH ROW EXECUTE FUNCTION sync_staff_user();
INSERT INTO users(username,staff_id,access_group)
SELECT 'staff-'||id,id,'staff' FROM staff WHERE NOT is_example ON CONFLICT(staff_id) DO NOTHING;
CREATE INDEX citizen_reports_incident_area ON citizen_status_reports(incident_id,area_id);

INSERT INTO schema_migrations(filename,checksum) VALUES ('024_users.sql','9179c1f1207c0f12b48d24a4b422ab37236e2c7b27b0cbdea3e2ead9bfccdad2');

-- 025_ten_chi_huy_truong.sql
-- Chỉ thay tên mẫu của tài khoản chỉ huy trưởng, giữ nguyên hồ sơ đã chỉnh sửa.
UPDATE staff s SET name='Cán bộ mẫu A'
FROM users u WHERE u.staff_id=s.id AND u.username='admin'
AND s.role='CHI_HUY_TRUONG' AND s.name='Trần Văn A';

INSERT INTO schema_migrations(filename,checksum) VALUES ('025_ten_chi_huy_truong.sql','f2557aad529985941244229907bee8678014aaa31513cdb0067a54acdd60a7a4');

-- 026_password.sql
ALTER TABLE users ADD COLUMN password_hash text;

INSERT INTO schema_migrations(filename,checksum) VALUES ('026_password.sql','c06f0ec2f7a10a340c00a88ef904566d9e4a7e90e3b2f2824070de89f01ac3f1');

-- 027_field.sql
ALTER TABLE citizen_status_reports ADD accepted_at timestamptz, ADD accepted_by uuid REFERENCES users ON DELETE SET NULL;
ALTER TABLE sites ADD manager text, ADD approach text, ADD photo text;
CREATE TABLE field_hazards(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), incident_id uuid NOT NULL REFERENCES incidents ON DELETE CASCADE,
 kind text NOT NULL, note text NOT NULL, lat double precision NOT NULL, lng double precision NOT NULL,
 created_at timestamptz DEFAULT now(), approved boolean, reviewer text, reviewed_at timestamptz);
CREATE TABLE report_versions(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), incident_id uuid NOT NULL REFERENCES incidents,
 author text NOT NULL, content text NOT NULL, snapshot jsonb NOT NULL, created_at timestamptz DEFAULT now());

INSERT INTO schema_migrations(filename,checksum) VALUES ('027_field.sql','20f2384e71fa9ce97a1fb2f4cc16e8fd2e522a408f84bce233a267492b2e65a9');

-- 028_priority.sql
ALTER TABLE citizen_status_reports ADD receipt_hash text UNIQUE, ADD updated_at timestamptz;
CREATE TABLE activity_log(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 at timestamptz NOT NULL DEFAULT now(), actor text NOT NULL, method text NOT NULL,
 route text NOT NULL, status int NOT NULL, target text);
CREATE TABLE push_keys(singleton boolean PRIMARY KEY CHECK(singleton), public_key text NOT NULL,private_key text NOT NULL);
CREATE TABLE push_devices(endpoint text PRIMARY KEY,user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 subscription jsonb NOT NULL, registered_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE report_reads(user_id uuid REFERENCES users ON DELETE CASCADE,report_id uuid REFERENCES citizen_status_reports ON DELETE CASCADE,
 read_at timestamptz DEFAULT now(),PRIMARY KEY(user_id,report_id));

INSERT INTO schema_migrations(filename,checksum) VALUES ('028_priority.sql','31e068b6de4e920365077d0f6a9146e296389607df4d186eed769e04954866c9');

-- 029_operations.sql
ALTER TABLE sites ADD COLUMN qr_key uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE;
ALTER TABLE shelter_visits ADD COLUMN qr_hash text;
CREATE INDEX visit_qr_lookup ON shelter_visits(incident_id,qr_hash) WHERE qr_hash IS NOT NULL;

CREATE TABLE cabinet_log(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 cabinet_id uuid NOT NULL, cabinet_name text NOT NULL, item text NOT NULL,
 before_count int, after_count int, action text NOT NULL, actor text NOT NULL,
 note text NOT NULL DEFAULT '', recorded_at timestamptz NOT NULL DEFAULT now(),
 request_id uuid UNIQUE
);
CREATE INDEX cabinet_log_lookup ON cabinet_log(cabinet_id,id DESC);
CREATE FUNCTION log_cabinet_item() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE cid uuid:=coalesce(NEW.cabinet_id,OLD.cabinet_id);
BEGIN
  IF TG_OP='UPDATE' AND NEW.quantity=OLD.quantity AND NEW.checked_at IS NOT DISTINCT FROM OLD.checked_at THEN RETURN NULL; END IF;
  INSERT INTO cabinet_log(cabinet_id,cabinet_name,item,before_count,after_count,action,actor,note,request_id)
    SELECT cid,name,coalesce(NEW.item_name,OLD.item_name),OLD.quantity,NEW.quantity,
      coalesce(nullif(current_setting('hb.stock_action',true),''),'Danh mục'),
      coalesce(nullif(current_setting('hb.actor',true),''),'Hệ thống'),
      coalesce(current_setting('hb.stock_note',true),''),
      nullif(current_setting('hb.stock_request',true),'')::uuid
    FROM cabinets WHERE id=cid;
  RETURN NULL;
END $$;
CREATE TRIGGER cabinet_history AFTER INSERT OR UPDATE OR DELETE ON cabinet_items
FOR EACH ROW EXECUTE FUNCTION log_cabinet_item();

INSERT INTO schema_migrations(filename,checksum) VALUES ('029_operations.sql','1c3e8f3b9af2f358412c85b568d0fc9dff91a69cc69687748b8d599b82ffa52c');

-- 030_auth_directory.sql
ALTER TABLE users ADD COLUMN totp_secret text, ADD COLUMN totp_step bigint;
-- Preserve references to historical records without offering this location.
UPDATE sites SET is_example=true
WHERE code='DEMO-TRU-4' AND name='THPT Dân Lập Phan Chu Trinh';

INSERT INTO schema_migrations(filename,checksum) VALUES ('030_auth_directory.sql','70d52dd7cfe964781c7a8eaf61e61d388ead64e33b76b36cf52ffc7305e1b3a3');

-- 031_field_readiness.sql
-- NULL means a personal PIN (or an unprovisioned account if hash is NULL).
-- A spent activation stays expired until the restricted session sets a personal PIN.
ALTER TABLE users ADD COLUMN activation_until timestamptz,
  ADD COLUMN auth_version bigint NOT NULL DEFAULT 0;

ALTER TABLE sos_reports ADD COLUMN citizen_report_id uuid UNIQUE REFERENCES citizen_status_reports(id),
  ADD COLUMN outcome text CHECK (length(outcome) BETWEEN 1 AND 500);
ALTER TABLE order_recipients ADD COLUMN acknowledged_by uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN reported_by uuid REFERENCES users(id) ON DELETE SET NULL;

-- Retain pseudonymous attribution after a staff account is removed.
ALTER TABLE audit_events ADD COLUMN former_actor_id uuid;
ALTER TABLE order_recipients ADD COLUMN ack_staff uuid, ADD COLUMN report_staff uuid;

INSERT INTO schema_migrations(filename,checksum) VALUES ('031_field_readiness.sql','c0aaf2dd9b0580b1c974362c812bd75720e8a303366d1e8f97cad1db6ac89585');

-- 032_handover.sql
-- demo_area_id is the legacy FK used for ALL ward markers.
ALTER TABLE map_features ADD COLUMN marker_origin text NOT NULL DEFAULT 'catalog'
  CHECK (marker_origin IN ('catalog','seed','review'));
UPDATE map_features SET marker_origin='review' WHERE demo_area_id IS NOT NULL;
COMMENT ON COLUMN map_features.marker_origin IS 'Nguồn ghim. Ghim cũ cần đối chiếu trước khi vận hành';

INSERT INTO schema_migrations(filename,checksum) VALUES ('032_handover.sql','880351a093942750f8087a8182fb7be66c1b3ee96457d6cc62240aa0799bfabf');

-- 033_safety.sql
CREATE TABLE login_sessions (
 token_hash bytea PRIMARY KEY, account_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 state jsonb NOT NULL, expires bigint NOT NULL, deadline bigint NOT NULL,
 failures int NOT NULL DEFAULT 0
);
CREATE INDEX login_expiry ON login_sessions(expires);
CREATE TABLE login_limits (
 bucket bytea PRIMARY KEY, attempts int NOT NULL, until_at timestamptz NOT NULL
);
ALTER TABLE sites ADD COLUMN qr_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE citizen_status_reports ADD COLUMN urgent boolean NOT NULL DEFAULT false;
CREATE TABLE help_jobs (
 report_id uuid PRIMARY KEY REFERENCES citizen_status_reports(id) ON DELETE CASCADE,
 due timestamptz NOT NULL DEFAULT now(), attempts int NOT NULL DEFAULT 0,
 delivered text[] NOT NULL DEFAULT '{}'
);
CREATE INDEX help_due ON help_jobs(due);

INSERT INTO schema_migrations(filename,checksum) VALUES ('033_safety.sql','1b029121d125c6bcf3c292f58c960a311a6bf7b5bf8f655126b89f8824f4f7d0');

-- 034_operations.sql
ALTER TABLE login_sessions ADD CONSTRAINT session_window CHECK (expires<=deadline AND failures>=0);
ALTER TABLE login_limits ADD CONSTRAINT login_attempts CHECK (attempts>=0);
ALTER TABLE help_jobs ADD CONSTRAINT help_attempts CHECK (attempts>=0);
ALTER TABLE activity_log ADD CONSTRAINT http_status CHECK (status BETWEEN 100 AND 599);
ALTER TABLE staff_assignments ADD CONSTRAINT assignment_window CHECK (ends_at IS NULL OR ends_at>=starts_at);
CREATE UNIQUE INDEX one_current_area ON staff_assignments(staff_id) WHERE ends_at IS NULL;
CREATE INDEX log_retention ON activity_log(at);
CREATE INDEX sessions_by_account ON login_sessions(account_id);

INSERT INTO schema_migrations(filename,checksum) VALUES ('034_operations.sql','2d3af7bb9dc5773d3c20decb3eedafd6e7d2881cd2d0b8eb895bf244b73794c2');

-- 035_roles.sql
ALTER TABLE staff ADD CONSTRAINT staff_role_code FOREIGN KEY(role) REFERENCES work_roles(code);
ALTER TABLE staff_assignments ADD CONSTRAINT assignment_role_code FOREIGN KEY(role) REFERENCES work_roles(code);
ALTER TABLE staff_assignments ADD CONSTRAINT local_assignment CHECK (role NOT IN ('CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY')) NOT VALID;

INSERT INTO schema_migrations(filename,checksum) VALUES ('035_roles.sql','c23503fe8c2c6d6766519b7eb735cd73ba366ff01635207515d5a8150c56a9c1');

-- 036_device_ids.sql
-- Give existing sessions a separate, non-secret identifier for remote sign-out.
UPDATE login_sessions
SET state=jsonb_set(state,'{device}',to_jsonb(replace(gen_random_uuid()::text,'-','')))
WHERE NOT (state ? 'device');

INSERT INTO schema_migrations(filename,checksum) VALUES ('036_device_ids.sql','d69ae9fa131cca85f46379526f6bff64089268d2d7b994efcfd0e2b3f977a41b');

-- 037_duty.sql
ALTER TABLE citizen_status_reports ALTER COLUMN incident_id DROP NOT NULL,
 ADD COLUMN transferred_at timestamptz;
CREATE INDEX pending_duty ON citizen_status_reports(urgent DESC,created_at) WHERE incident_id IS NULL;

INSERT INTO schema_migrations(filename,checksum) VALUES ('037_duty.sql','af7d77f714e088cac47d5bc21d3ada8056594442f11cfd7d217f7ffa75e86194');

-- 038_duty_history.sql
ALTER TABLE citizen_status_reports
 ADD COLUMN duty_result text,
 ADD COLUMN duty_completed_by text,
 ADD COLUMN duty_transferred_by text,
 ADD COLUMN duty_accepted_by text,
 ADD COLUMN submission_hash text;
CREATE INDEX duty_history ON citizen_status_reports ((coalesce(transferred_at,completed_at)) DESC)
 WHERE transferred_at IS NOT NULL OR (incident_id IS NULL AND completed_at IS NOT NULL);
ALTER TABLE help_jobs ADD COLUMN push_failed boolean NOT NULL DEFAULT false,
 ADD COLUMN ack_token uuid NOT NULL DEFAULT gen_random_uuid(),
 ADD COLUMN confirmed_at timestamptz,
 ADD COLUMN sent_at timestamptz;
INSERT INTO help_jobs(report_id)
 SELECT id FROM citizen_status_reports WHERE incident_id IS NULL AND accepted_at IS NULL
 AND completed_at IS NULL AND status='can_ho_tro' ON CONFLICT DO NOTHING;

INSERT INTO schema_migrations(filename,checksum) VALUES ('038_duty_history.sql','c4a56681e5824733b3afb460d5773863a9a25fd386d419b8e4348c0891a28d07');

-- 039_trusted_devices.sql
CREATE TABLE trusted_devices (
 token_hash bytea PRIMARY KEY,
 account_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX trusted_expiry ON trusted_devices(expires_at);

INSERT INTO schema_migrations(filename,checksum) VALUES ('039_trusted_devices.sql','f4cb300915d5f0161cbc54fbc4e07f714034b5c90eb99e9e398e279331d5d988');

-- 040_contest.sql
-- Keep technical credentials with IT, link the operational profile to a separate login.
INSERT INTO users(username,access_group) VALUES ('truongban','command');
WITH previous AS (SELECT staff_id FROM users WHERE username='admin'),
detached AS (UPDATE users SET staff_id=NULL,auth_version=auth_version+1 WHERE username='admin' RETURNING id)
UPDATE users SET staff_id=(SELECT staff_id FROM previous) WHERE username='truongban' AND EXISTS(SELECT FROM detached);
UPDATE work_roles SET name='Trưởng ban BCH' WHERE code='CHI_HUY_TRUONG';
UPDATE work_roles SET name='Phó Trưởng ban BCH' WHERE code='CHI_HUY_PHO';
UPDATE work_roles SET name='Tổ đội trưởng dân quân' WHERE code='THUONG_TRUC_DAN_SU';
UPDATE staff SET name='Cán bộ mẫu A' WHERE demo_key='CHI_HUY_TRUONG' AND name='Cán bộ mẫu A';
UPDATE staff SET name='Cán bộ mẫu B' WHERE demo_key='CHI_HUY_PHO' AND name='Ngô Văn B';
ALTER TABLE public_notices ADD COLUMN expires_at timestamptz;
ALTER TABLE order_recipients ADD COLUMN result_data jsonb;
CREATE OR REPLACE FUNCTION sync_staff_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.demo_key IN ('CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY') THEN
    UPDATE users SET staff_id=NEW.id WHERE staff_id IS NULL AND username=CASE NEW.demo_key
      WHEN 'CHI_HUY_TRUONG' THEN 'truongban' WHEN 'CHI_HUY_PHO' THEN 'chihuypho' ELSE 'thuky' END;
  ELSIF NOT NEW.is_example THEN
    INSERT INTO users(username,staff_id,access_group) VALUES('staff-'||NEW.id,NEW.id,'staff')
    ON CONFLICT(staff_id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;

INSERT INTO schema_migrations(filename,checksum) VALUES ('040_contest.sql','4b8ee3ca4d83dacac626bbc6c365dc43c0bafb3d30bae102a353fd0417aad438');

-- 041_command_team.sql
-- Keep historical authors and approvals intact while retiring secretary access.
UPDATE users SET enabled=false,auth_version=auth_version+1
 WHERE username='thuky' OR staff_id IN (SELECT id FROM staff WHERE role='THU_KY');
UPDATE staff SET active=false WHERE role='THU_KY';
INSERT INTO work_roles(code,name,description) VALUES ('IT_CO_SO','Super Admin · IT cơ sở','Quản trị và điều hành');
DO $$
DECLARE tech uuid;
BEGIN
 IF EXISTS (SELECT FROM users WHERE username='admin' AND staff_id IS NULL) THEN
   INSERT INTO staff(name,role) VALUES ('IT cơ sở','IT_CO_SO') RETURNING id INTO tech;
   DELETE FROM users WHERE staff_id=tech AND access_group='staff' AND password_hash IS NULL;
   INSERT INTO staff_work_roles VALUES(tech,'IT_CO_SO');
   UPDATE users SET staff_id=tech,auth_version=auth_version+1 WHERE username='admin';
 END IF;
END $$;

INSERT INTO schema_migrations(filename,checksum) VALUES ('041_command_team.sql','17af703d221d770dbc1c936979ee80465307ce4a68cb5402089a3d57035e85e5');

-- 042_callback.sql
ALTER TABLE citizen_status_reports ADD COLUMN callback_phone varchar(16)
 CHECK (callback_phone ~ '^(0[1-9][0-9]{8,9}|[+]84[1-9][0-9]{8,9})$');

INSERT INTO schema_migrations(filename,checksum) VALUES ('042_callback.sql','412a095121d7c5ba095b12b7772691b8a1c7ac53ad8d7c85bd5e8c8ffcf9f781');

-- 043_articles.sql
CREATE TABLE portal_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 20000),
  photo bytea NOT NULL CHECK (octet_length(photo) BETWEEN 32 AND 750000),
  caption text NOT NULL DEFAULT '' CHECK (length(caption) <= 300),
  published_at timestamptz NOT NULL DEFAULT now(),
  revision integer NOT NULL DEFAULT 1
);
CREATE INDEX portal_articles_latest ON portal_articles (published_at DESC, id DESC);

INSERT INTO schema_migrations(filename,checksum) VALUES ('043_articles.sql','9cdd3544549905aef01c9afb93eef972cc4dc4551dbd7606cee512f4b6b727e0');

-- 044_featured_article.sql
ALTER TABLE portal_articles ADD COLUMN featured boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX portal_articles_one_featured ON portal_articles (featured) WHERE featured;

INSERT INTO schema_migrations(filename,checksum) VALUES ('044_featured_article.sql','7673ab131b8d84948544eb82838cb50b71024cf04381d7f8669e6361a4ef3386');

-- 045_emergency_alerts.sql
CREATE TABLE emergency_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  title text NOT NULL,
  scope text NOT NULL,
  body text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > published_at),
  withdrawn_at timestamptz
);
CREATE INDEX active_alert_expiry ON emergency_alerts(expires_at) WHERE withdrawn_at IS NULL;

INSERT INTO schema_migrations(filename,checksum) VALUES ('045_emergency_alerts.sql','40e93a8313cb4f4ae3645986764efd3d77da8aa378b73bcd1439024d8dd91ab3');

-- 046_article_category.sql
ALTER TABLE portal_articles ADD COLUMN category text NOT NULL DEFAULT 'Tin chung';

INSERT INTO schema_migrations(filename,checksum) VALUES ('046_article_category.sql','261e63033fbc8ee93365f9de7259bd09512d244a3d2f8e75385d924075299d09');

-- 047_intake_workflow.sql
ALTER TABLE citizen_status_reports
  ADD COLUMN case_kind text CHECK (case_kind IN ('Cháy nổ','Ngập lụt','Khác')),
  ADD COLUMN point_role text CHECK (point_role IS NULL OR (point_role IN ('reporter','scene') AND latitude IS NOT NULL AND longitude IS NOT NULL)),
  ADD COLUMN verification jsonb,
  ADD COLUMN briefing jsonb,
  ADD COLUMN directive jsonb;
ALTER TABLE orders ADD COLUMN source_report_id uuid REFERENCES citizen_status_reports(id) ON DELETE SET NULL;
CREATE INDEX orders_source_report ON orders(source_report_id) WHERE source_report_id IS NOT NULL;

INSERT INTO schema_migrations(filename,checksum) VALUES ('047_intake_workflow.sql','b2fa8f9037055893221e48a36a0f2f5aff3691c8c3d96133532cd9058dafab29');

-- 048_field_updates.sql
ALTER TABLE citizen_status_reports ADD COLUMN scene_photo text CHECK(length(scene_photo)<=180000);
ALTER TABLE order_recipients ADD COLUMN progress jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(progress)='array');

INSERT INTO schema_migrations(filename,checksum) VALUES ('048_field_updates.sql','71fa487a101cc7c5b71d4c57e11555aead0a42eb3643d4e560b02a6a63c78b8c');

-- 049_partners.sql
CREATE TABLE partners (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL,
 category text NOT NULL,
 details jsonb NOT NULL DEFAULT '{}',
 version integer NOT NULL DEFAULT 1,
 archived boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX partner_name ON partners(lower(name)) WHERE NOT archived;
CREATE TABLE partner_requests (
 id uuid PRIMARY KEY,
 incident_id uuid NOT NULL REFERENCES incidents ON DELETE CASCADE,
 ticket_id uuid REFERENCES citizen_status_reports ON DELETE SET NULL,
 partner_id uuid NOT NULL REFERENCES partners,
 unit_name text NOT NULL,
 request text NOT NULL,
 result text,
 created_at timestamptz NOT NULL DEFAULT now(),
 finished_at timestamptz
);
CREATE INDEX partner_incident ON partner_requests(incident_id,created_at);
-- Address records only. No availability, dispatch location or contact is inferred.
WITH sources AS (VALUES
 (0,'https://congan.haiphong.gov.vn/Gioi-thieu/So-dien-thoai-duong-day-nong-3401.html?lang=1'),
 (1,'https://congbao.haiphong.gov.vn/3rdparty/pdfjs/web/viewer.html?file=%2Fupload%2F105430%2F20260424%2FNQ17_DS_a85e7.pdf'),
 (2,'https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2025/7/57-tb638876696696294583.pdf#page=1'),
 (3,'https://cdn.haiphong.gov.vn/gov-hpg/6846/tintuc/2025/12/3.-snnmt-huong-dan-tu-choi-tiep-nhan-ctrsh.signed639010676561722167.pdf#page=5'),
 (4,'https://cdn.haiphong.gov.vn/gov-hpg/1/tintuc/2025/3/dieule638773682182439120.pdf#page=5'),
 (5,'https://hongbang.haiphong.gov.vn/pho-bien-giao-duc-phap-luat/phuong-hong-bang-cong-bo-cong-khai-dau-moi-tiep-nhan-thong-tin-978853'),
 (6,'https://congan.haiphong.gov.vn/Tin-hoat-dong-cua-CATP/Tin-PCCC--CNCH/Doi-Canh-sat-PCCC-va-CNCH-khu-vuc-1-kip-thoi-cuu-3-nguoi-mac-ket-trong-vu-chay-o-39-Dien-Bien-Phu-phuong-Hong-Bang-188828.html?lang=1')
), directory AS (VALUES
 ('Công an phường Hồng Bàng','Công an','88 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',0),
 ('Điểm Trạm Y tế Hồng Bàng số 1','Y tế','109 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 2','Y tế','38 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 3','Y tế','48 Phan Bội Châu, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 4','Y tế','72 Hùng Duệ Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 5','Y tế','54 Hàm Nghi, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 6','Y tế','05 Phạm Phú Thứ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 7','Y tế','119B Hùng Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 8','Y tế','92 Nguyễn Trung Thành, phường Hồng Bàng, Hải Phòng',1),
 ('Công ty Điện lực Hải Phòng','Điện lực','09 Trần Hưng Đạo, phường Hồng Bàng, Hải Phòng',2),
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','Môi trường','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',3),
 ('Công ty TNHH MTV Thoát nước Hải Phòng','Thoát nước','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',4),
 ('UBND phường Hồng Bàng','Chính quyền','01 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',5),
 ('Đội Cảnh sát PCCC và CNCH khu vực 1','PCCC và CNCH','',6)
)
INSERT INTO partners(name, category, details)
 SELECT name,category,jsonb_build_object('address',address,'source',url,'state','Chưa xác nhận')
 FROM directory d(name,category,address,num) JOIN sources s(num,url) USING(num);

INSERT INTO schema_migrations(filename,checksum) VALUES ('049_partners.sql','07043702e4b576317dcf82eeeae28d6768a4c2bde2057173c2f6a64d3daa80d7');

-- 050_public_partners.sql
-- Publish only untouched public-source entries from 049. New units remain private.
WITH directory(name,category,address,source_no) AS (VALUES
 ('Công an phường Hồng Bàng','Công an','88 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',0),
 ('Điểm Trạm Y tế Hồng Bàng số 1','Y tế','109 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 2','Y tế','38 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 3','Y tế','48 Phan Bội Châu, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 4','Y tế','72 Hùng Duệ Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 5','Y tế','54 Hàm Nghi, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 6','Y tế','05 Phạm Phú Thứ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 7','Y tế','119B Hùng Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 8','Y tế','92 Nguyễn Trung Thành, phường Hồng Bàng, Hải Phòng',1),
 ('Công ty Điện lực Hải Phòng','Điện lực','09 Trần Hưng Đạo, phường Hồng Bàng, Hải Phòng',2),
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','Môi trường','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',3),
 ('Công ty TNHH MTV Thoát nước Hải Phòng','Thoát nước','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',4),
 ('UBND phường Hồng Bàng','Chính quyền','01 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',5),
 ('Đội Cảnh sát PCCC và CNCH khu vực 1','PCCC và CNCH','',6)
)
UPDATE partners p SET details=p.details || '{"published":true}'::jsonb,version=version+1
FROM directory d WHERE p.name=d.name AND p.category=d.category AND p.version=1
AND NOT p.archived AND p.details->>'address'=d.address AND p.details ? 'source'
AND NOT (p.details ? 'published');

INSERT INTO schema_migrations(filename,checksum) VALUES ('050_public_partners.sql','50eaa2b1793bd31f1270f7bc12e5414008c6dc8698409bb32557c5559d72473a');

-- 051_partner_phones.sql
-- Public office contacts only. Do not override edits, unpublish decisions or field verification.
WITH contacts(name, address, phone) AS (VALUES
 -- https://hongbang.haiphong.gov.vn/tiep-can-thong-tin/phuong-hong-bang-cong-bo-cong-khai-dau-moi-tiep-nhan-thong-tin-978853
 ('UBND phường Hồng Bàng','01 Đinh Tiên Hoàng','02253885998'),
 -- https://hongbang.haiphong.gov.vn/tin-tuc-su-kien/chu-dong-phong-ngua-dau-tranh-hieu-qua-voi-cac-loai-toi-pham-tren-dia-ban-phuong-hong-bang-769815
 ('Công an phường Hồng Bàng','88 Điện Biên Phủ','02253838856'),
 -- https://urencohp.com.vn/lien-he/hai-phong-urenco-1.html
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','01 Lý Tự Trọng','02253747787'),
 -- https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2025/2/ke-hoach-gtclqg-13-2-2025-_7_.signed638753801075371761.pdf#page=11
 ('Công ty TNHH MTV Thoát nước Hải Phòng','01 Lý Tự Trọng','02253822543'),
 -- https://cdn.haiphong.gov.vn/gov-hpg/1/tintuc/2026/5/bc-cap-gpmt639134816288045391.pdf#page=134
 ('Công ty Điện lực Hải Phòng','09 Trần Hưng Đạo','19006769')
)
UPDATE partners p SET details = p.details || jsonb_build_object('publicPhone', c.phone),
 version = p.version + 1
FROM contacts c WHERE p.name = c.name AND NOT p.archived AND p.version = 2
 AND p.details->>'address' = c.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.details @> '{"published":true}' AND NOT (p.details ? 'publicPhone');

INSERT INTO schema_migrations(filename,checksum) VALUES ('051_partner_phones.sql','1501bba2e746285fed5b9ff65ce110480144593ac26141e341bd2765fa22ecb3');

-- 052_health_phone.sql
-- Sở Y tế Hải Phòng, 11/10/2025, row 372. Only this site matches both number
-- and address without conflicting newer phone data. This is not an emergency line.
-- https://cdn.haiphong.gov.vn/gov-hpg/6530/tintuc/2025/10/danh-sach-tiem-chung-den-11.10.2025638959680789197755.pdf#page=27
UPDATE partners SET details = details || '{"publicPhone":"02253530698"}'::jsonb,
 version = version + 1
WHERE name = 'Điểm Trạm Y tế Hồng Bàng số 2' AND category = 'Y tế'
 AND details->>'address' = '38 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng'
 AND version = 2 AND NOT archived AND details @> '{"published":true}'
 AND NOT (details ? 'publicPhone');

INSERT INTO schema_migrations(filename,checksum) VALUES ('052_health_phone.sql','b192b0f8e77196b68e27243c297b185afcb28da37e26159a43638e32cd00fdcf');

-- 053_partner_points.sql
-- Google Maps entity pins, not viewport centres. No assertion of field verification.
WITH pins(name, category, address, expected_version, lat, lng) AS (VALUES
 -- https://www.google.com/maps?cid=14837370646011406614
 ('Điểm Trạm Y tế Hồng Bàng số 6','Y tế','05 Phạm Phú Thứ',2,20.86015,106.674124),
 -- https://www.google.com/maps?cid=3162583033850401365
 ('UBND phường Hồng Bàng','Chính quyền','01 Đinh Tiên Hoàng',3,20.8638851,106.6826716),
 -- https://www.google.com/maps?cid=13309634049195175525
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','Môi trường','01 Lý Tự Trọng',3,20.8647572,106.6865125)
)
UPDATE partners p SET details = p.details || jsonb_build_object('latitude', s.lat, 'longitude', s.lng),
 version = p.version + 1
FROM pins s WHERE p.name = s.name AND p.category = s.category
 AND p.details->>'address' = s.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.version = s.expected_version AND NOT p.archived
 AND NOT (p.details ?| ARRAY['latitude','longitude','verified']);

INSERT INTO schema_migrations(filename,checksum) VALUES ('053_partner_points.sql','5d8b087f46778367ac05d63bb130453b38279084dd289d035f03fa208e11b504');

-- 054_health_points.sql
-- Internal reference points only. 3 and 8 are street addresses.
-- 7 is approximate (former Sở Dầu station at 119, not confirmed as 119B).
-- Never publish coordinates or replace manually entered positions.
WITH pins(name,address,lat,lng) AS (VALUES
 -- https://www.google.com/maps?cid=14894327489489640612
 ('Điểm Trạm Y tế Hồng Bàng số 1','109 Điện Biên Phủ',20.8615073,106.6818653),
 -- https://www.google.com/maps?cid=12852583359818420903
 ('Điểm Trạm Y tế Hồng Bàng số 2','38 Đinh Tiên Hoàng',20.85973,106.6820089),
 -- https://www.google.com/maps?cid=10775652572476565371
 ('Điểm Trạm Y tế Hồng Bàng số 3','48 Phan Bội Châu',20.8573021,106.6795391),
 -- https://www.google.com/maps?cid=16087432922685520628
 ('Điểm Trạm Y tế Hồng Bàng số 4','72 Hùng Duệ Vương',20.8594517,106.6669021),
 -- https://www.google.com/maps?cid=1266886515979783799
 ('Điểm Trạm Y tế Hồng Bàng số 5','54 Hàm Nghi',20.8557152,106.6637363),
 -- https://www.google.com/maps?cid=4443074926433114040
 ('Điểm Trạm Y tế Hồng Bàng số 7','119B Hùng Vương',20.8690333,106.6558444),
 -- https://www.google.com/maps?cid=8351250340642781569
 ('Điểm Trạm Y tế Hồng Bàng số 8','92 Nguyễn Trung Thành',20.8715394,106.6334413)
)
UPDATE partners p SET details = p.details || jsonb_build_object('latitude', s.lat, 'longitude', s.lng)
 || CASE WHEN s.address = '119B Hùng Vương' THEN '{"approximate":true}'::jsonb ELSE '{}'::jsonb END,
 version = p.version + 1
FROM pins s WHERE p.name = s.name AND p.category = 'Y tế'
 AND p.details->>'address' = s.address || ', phường Hồng Bàng, Hải Phòng'
 AND NOT p.archived AND NOT (p.details @> '{"publishPoint":true}')
 AND NOT (p.details ?| ARRAY['latitude','longitude','verified']);

INSERT INTO schema_migrations(filename,checksum) VALUES ('054_health_points.sql','44345ef2497d7af06ecfe764717cce00eab7c6850ab494c7520247137e60c7e2');

-- 055_health_contacts.sql
-- Sở Y tế Hải Phòng, rows 374–376. Match physical addresses, not old station numbers.
-- https://cdn.haiphong.gov.vn/gov-hpg/6530/tintuc/2025/10/danh-sach-tiem-chung-den-11.10.2025638959680789197755.pdf#page=27
WITH contacts(num,address,phone) AS (VALUES
 (4,'72 Hùng Duệ Vương','02253831213'),
 (7,'119B Hùng Vương','02253528975'),
 (8,'92 Nguyễn Trung Thành','02253749996')
)
UPDATE partners p SET details = p.details || jsonb_build_object('publicPhone', c.phone),
 version = p.version + 1
FROM contacts c WHERE p.name = 'Điểm Trạm Y tế Hồng Bàng số ' || c.num
 AND p.category='Y tế' AND NOT p.archived AND p.version=3
 AND p.details->>'address'=c.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.details @> '{"published":true}' AND NOT (p.details ? 'publicPhone');

INSERT INTO schema_migrations(filename,checksum) VALUES ('055_health_contacts.sql','3e4d20f66414aa3d120d04d2490c4afed64c9007a0bce5af78ed6f0c5f84e2c5');

-- 056_public_health_points.sql
-- Only the eight original health locations. Preserve explicit opt-outs and edited pins.
WITH pins(name,address,lat,lng) AS (VALUES
 -- https://www.google.com/maps?cid=14894327489489640612
 ('Điểm Trạm Y tế Hồng Bàng số 1','109 Điện Biên Phủ',20.8615073,106.6818653),
 -- https://www.google.com/maps?cid=12852583359818420903
 ('Điểm Trạm Y tế Hồng Bàng số 2','38 Đinh Tiên Hoàng',20.85973,106.6820089),
 -- https://www.google.com/maps?cid=10775652572476565371
 ('Điểm Trạm Y tế Hồng Bàng số 3','48 Phan Bội Châu',20.8573021,106.6795391),
 -- https://www.google.com/maps?cid=16087432922685520628
 ('Điểm Trạm Y tế Hồng Bàng số 4','72 Hùng Duệ Vương',20.8594517,106.6669021),
 -- https://www.google.com/maps?cid=1266886515979783799
 ('Điểm Trạm Y tế Hồng Bàng số 5','54 Hàm Nghi',20.8557152,106.6637363),
 ('Điểm Trạm Y tế Hồng Bàng số 6','05 Phạm Phú Thứ',20.86015,106.674124),
 -- https://www.google.com/maps?cid=4443074926433114040
 ('Điểm Trạm Y tế Hồng Bàng số 7','119B Hùng Vương',20.8690333,106.6558444),
 -- https://www.google.com/maps?cid=8351250340642781569
 ('Điểm Trạm Y tế Hồng Bàng số 8','92 Nguyễn Trung Thành',20.8715394,106.6334413)
)
UPDATE partners p SET details=p.details || '{"publishPoint":true}'::jsonb, version=p.version+1
FROM pins s WHERE p.name=s.name AND p.category='Y tế' AND NOT p.archived
 AND p.details->>'address'=s.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.details @> jsonb_build_object('published',true,'latitude',s.lat,'longitude',s.lng)
 AND NOT (p.details ? 'publishPoint')
 AND (s.address <> '119B Hùng Vương' OR p.details @> '{"approximate":true}');

INSERT INTO schema_migrations(filename,checksum) VALUES ('056_public_health_points.sql','84ef1632e3cabc2fdf2627a19abc8a1b2662d8769feffc5c43eb7d08dcec4ea0');

-- 057_standing_office.sql
-- 856 Tôn Đức Thắng. Correct only the original, unpublished office fixture.
UPDATE map_features
SET name='Cơ quan thường trực phòng thủ dân sự',
    geometry='{"type":"Point","coordinates":[106.6515714,20.8669073]}'::jsonb
WHERE name IN ('[Giả định] Cơ quan thường trực · BCH quân sự phường Hồng Bàng',
               'Cơ quan thường trực · BCH quân sự phường Hồng Bàng')
  AND geometry='{"type":"Point","coordinates":[106.675,20.864]}'::jsonb
  AND symbol='flag' AND NOT published AND demo_area_id IS NULL;

INSERT INTO schema_migrations(filename,checksum) VALUES ('057_standing_office.sql','85ff4ccf37ab690bb944b564bc878f94010a57eaa1165d00e4b27c326a663858');
COMMIT;
