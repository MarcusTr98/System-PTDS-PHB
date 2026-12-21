-- PostgreSQL: lược đồ nghiệp vụ phòng thủ dân sự
BEGIN;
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
COMMIT;
