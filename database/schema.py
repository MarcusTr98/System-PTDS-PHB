"""Nguồn định nghĩa lược đồ. Chạy python3 database/schema.py để xuất SQL và DBML."""
from pathlib import Path
# Từng trường có tên, kiểu PostgreSQL, nghĩa tiếng Việt và thuộc tính tùy chọn.
tables = {
"areas": ("Tổ dân phố", [
("code","text","Mã tổ dân phố","unique"),("name","text","Tên tổ dân phố"),("boundary","jsonb","Ranh giới dạng GeoJSON","null"),("source","text","Nguồn dữ liệu","null"),("verified_at","timestamptz","Thời điểm xác nhận","null")]),
"staff": ("Cán bộ và người phụ trách", [
("name","text","Họ tên"),("role","text","Vai trò công tác"),("active","boolean","Đang tham gia","default true")]),
"sites": ("Điểm sơ tán", [
("code","text","Mã điểm, ví dụ T1","unique"),("name","text","Tên trường hoặc điểm"),("address","text","Địa chỉ","null"),("latitude","double precision","Vĩ độ","null"),("longitude","double precision","Kinh độ","null"),("capacity","integer","Sức chứa đã khảo sát","null"),("manager_id","uuid","Người phụ trách","ref? staff"),("surveyed_at","timestamptz","Ngày khảo sát","null")]),
"staff_assignments": ("Phân công cán bộ theo địa bàn", [
("staff_id","uuid","Cán bộ","ref staff"),("area_id","uuid","Tổ phụ trách","ref areas"),("role","text","Vai trò tại tổ"),("starts_at","timestamptz","Bắt đầu phân công"),("ends_at","timestamptz","Kết thúc phân công","null")]),
"site_areas": ("Phân tuyến tổ đến điểm sơ tán", [
("site_id","uuid","Điểm sơ tán","ref sites"),("area_id","uuid","Tổ dân phố","ref areas"),("priority","integer","Thứ tự ưu tiên","default 1")]),
"incidents": ("Sự kiện điều hành và diễn tập", [
("name","text","Tên sự kiện"),("mode","text","Chế độ thực tế hoặc diễn tập"),("status","text","Trạng thái sự kiện"),("starts_at","timestamptz","Bắt đầu"),("ends_at","timestamptz","Kết thúc","null")]),
"landmarks": ("Mốc địa phương và địa điểm trên bản đồ", [
("area_id","uuid","Tổ liên quan","ref? areas"),("name","text","Tên mốc"),("kind","text","Loại địa điểm"),("latitude","double precision","Vĩ độ"),("longitude","double precision","Kinh độ"),("verified_at","timestamptz","Ngày xác nhận","null")]),
"routes": ("Tuyến sơ tán đã khảo sát", [
("area_id","uuid","Tổ xuất phát","ref areas"),("site_id","uuid","Điểm đến","ref sites"),("geometry","jsonb","Đường đi GeoJSON"),("surveyed_at","timestamptz","Ngày khảo sát","null"),("approved_at","timestamptz","Ngày duyệt","null")]),
"road_conditions": ("Tình trạng đường", [
("incident_id","uuid","Sự kiện","ref incidents"),("geometry","jsonb","Vị trí đoạn đường GeoJSON"),("description","text","Mô tả ngập hoặc vật cản"),("status","text","Trạng thái xác minh"),("verified_by","uuid","Người xác nhận","ref? staff"),("verified_at","timestamptz","Thời điểm xác nhận","null"),("expires_at","timestamptz","Thời điểm cần kiểm tra lại","null")]),
"cabinets": ("Tủ cứu hộ tại cầu", [
("code","text","Mã tủ in trên QR","unique"),("name","text","Tên tủ"),("latitude","double precision","Vĩ độ","null"),("longitude","double precision","Kinh độ","null"),("status","text","Tình trạng tủ"),("inspected_at","timestamptz","Ngày kiểm tra","null")]),
"cabinet_items": ("Vật tư trong tủ", [
("cabinet_id","uuid","Tủ cứu hộ","ref cabinets"),("item_name","text","Tên vật tư"),("quantity","integer","Số lượng"),("checked_at","timestamptz","Ngày kiểm đếm","null")]),
"order_templates": ("Mẫu lệnh", [
("name","text","Tên mẫu"),("content","text","Nội dung mẫu"),("version","integer","Phiên bản","default 1")]),
"orders": ("Lệnh điều hành", [
("incident_id","uuid","Sự kiện","ref incidents"),("template_id","uuid","Mẫu lệnh","ref? order_templates"),("title","text","Tiêu đề"),("summary","text","Tóm tắt việc cần làm"),("status","text","Trạng thái lệnh"),("approved_by","uuid","Người duyệt","ref? staff"),("published_at","timestamptz","Thời điểm phát","null"),("supersedes_id","uuid","Lệnh được đính chính","ref? orders")]),
"order_recipients": ("Tổ nhận lệnh và xác nhận", [
("order_id","uuid","Lệnh","ref orders"),("area_id","uuid","Tổ nhận","ref areas"),("acknowledged_at","timestamptz","Thời điểm xác nhận","null"),("report","text","Báo cáo thực hiện","null"),("reported_at","timestamptz","Thời điểm báo cáo","null")]),
"sos_reports": ("Yêu cầu cầu cứu", [
("incident_id","uuid","Sự kiện","ref incidents"),("client_request_id","text","Mã yêu cầu để nhận diện gửi lại","unique"),("area_id","uuid","Tổ liên quan","ref? areas"),("latitude","double precision","Vĩ độ","null"),("longitude","double precision","Kinh độ","null"),("landmark","text","Mốc gần vị trí","null"),("people_count","integer","Số người cần hỗ trợ","null"),("notes","text","Thông tin bổ sung","null"),("status","text","Trạng thái xử lý"),("priority","text","Mức khẩn do trực ban xác định","null"),("parent_id","uuid","Tin chính khi gộp trùng","ref? sos_reports"),("received_at","timestamptz","Thời điểm tiếp nhận")]),
"teams": ("Đội hỗ trợ", [
("name","text","Tên đội"),("contact","text","Thông tin liên hệ công vụ","null"),("availability","text","Tình trạng sẵn sàng")]),
"assignments": ("Nhiệm vụ hỗ trợ", [
("sos_id","uuid","Tin cầu cứu","ref sos_reports"),("team_id","uuid","Đội được giao","ref teams"),("assigned_at","timestamptz","Thời điểm giao"),("accepted_at","timestamptz","Thời điểm nhận","null"),("completed_at","timestamptz","Thời điểm hoàn thành","null"),("outcome","text","Kết quả","null")]),
"households": ("Hộ dân cần theo dõi", [
("area_id","uuid","Tổ dân phố","ref areas"),("code","text","Mã hộ do địa phương cấp","unique"),("member_count","integer","Số thành viên"),("contact","text","Liên hệ khi cần","null"),("assistance_notes","text","Nhu cầu hỗ trợ cần thiết","null"),("retention_until","date","Ngày rà soát thời hạn lưu","null")]),
"safe_reports": ("Báo an toàn", [
("incident_id","uuid","Sự kiện","ref incidents"),("area_id","uuid","Tổ dân phố","ref areas"),("household_id","uuid","Hộ liên quan nếu có","ref? households"),("count","integer","Số người báo an toàn"),("client_request_id","text","Mã yêu cầu gửi lại","unique"),("received_at","timestamptz","Thời điểm tiếp nhận")]),
"shelter_visits": ("Lượt đến và đi tại điểm sơ tán", [
("incident_id","uuid","Sự kiện","ref incidents"),("site_id","uuid","Điểm sơ tán","ref sites"),("household_id","uuid","Hộ liên quan nếu có","ref? households"),("direction","text","Lượt đến hoặc đi"),("count","integer","Số người trong lượt"),("client_request_id","text","Mã yêu cầu gửi lại","unique"),("recorded_at","timestamptz","Thời điểm ghi nhận"),("operator_id","uuid","Người ghi nhận","ref? staff")]),
"site_needs": ("Nhu cầu tại điểm sơ tán", [
("incident_id","uuid","Sự kiện","ref incidents"),("site_id","uuid","Điểm sơ tán","ref sites"),("category","text","Nhóm nhu cầu"),("quantity","integer","Số lượng"),("unit","text","Đơn vị tính"),("status","text","Trạng thái đáp ứng")]),
"cabinet_reports": ("Phản ánh về tủ cứu hộ", [
("cabinet_id","uuid","Tủ liên quan","ref cabinets"),("incident_id","uuid","Sự kiện nếu có","ref? incidents"),("kind","text","Loại phản ánh"),("message","text","Nội dung","null"),("status","text","Trạng thái xử lý"),("received_at","timestamptz","Thời điểm nhận")]),
"notifications": ("Thông báo và kết quả gửi", [
("incident_id","uuid","Sự kiện","ref incidents"),("event_type","text","Loại sự kiện"),("recipient_ref","text","Mã người hoặc nhóm nhận"),("channel","text","Kênh gửi"),("status","text","Trạng thái gửi"),("attempts","integer","Số lần thử","default 0"),("next_attempt_at","timestamptz","Lần thử tiếp theo","null"),("sent_at","timestamptz","Thời điểm gửi","null")]),
"audit_events": ("Lịch sử thao tác nghiệp vụ", [
("actor_id","uuid","Người thực hiện nếu có","ref? staff"),("action","text","Thao tác"),("entity_type","text","Loại bản ghi"),("entity_id","uuid","Mã bản ghi liên quan","null"),("occurred_at","timestamptz","Thời điểm thao tác"),("summary","text","Tóm tắt thay đổi")])
}
root = Path(__file__).resolve().parent
sql = ["-- PostgreSQL: lược đồ nghiệp vụ phòng thủ dân sự", "BEGIN;"]
refs = []
dbml = ["Project phong_thu_dan_su {", "  database_type: 'PostgreSQL'", "}"]
docs = ["# Từ điển cơ sở dữ liệu", "", "Tên kỹ thuật dùng trong mã nguồn. Tên và giải nghĩa tiếng Việt dùng khi trao đổi nghiệp vụ.", ""]
def fields(items):
    return [("id","uuid","Mã định danh bản ghi","pk")] + items + [("created_at","timestamptz","Thời điểm tạo","default now()")]
def quote(s):
    return "'" + s.replace("'","''") + "'"
tables['incidents'][1].append(('type','text','Loại sự kiện','null'))
for table in ('areas','sites','staff','teams'):
    tables[table][1].append(('is_example','boolean','Bản ghi minh họa','default false'))
for name,(label,items) in tables.items():
    lines=[]
    b=[f"Table {name} {{", f"  Note: '{label}'"]
    docs += [f"## {label} — `{name}`", "", "| Trường | Kiểu PostgreSQL | Giải nghĩa |", "|---|---|---|"]
    for col,typ,meaning,*rest in fields(items):
        opt=rest[0] if rest else ""
        constraint = " PRIMARY KEY DEFAULT gen_random_uuid()" if opt=="pk" else ""
        if opt=="unique": constraint=" NOT NULL UNIQUE"
        elif opt.startswith("default "): constraint=" NOT NULL DEFAULT " + opt[8:]
        elif not opt or opt=="": constraint=" NOT NULL"
        elif opt.startswith("ref "): constraint=f" NOT NULL REFERENCES {opt[4:]}(id)"
        elif opt.startswith("ref? "): constraint=f" REFERENCES {opt[5:]}(id)"
        lines.append(f"  {col} {typ}{constraint}")
        attrs=[]
        if opt=="pk": attrs=["pk","default: `gen_random_uuid()`"]
        elif opt=="unique": attrs=["not null","unique"]
        elif opt.startswith("ref "):
            attrs=["not null"]
            refs.append(f"Ref: {name}.{col} > {opt[4:]}.id")
        elif opt.startswith("ref? "):
            attrs=[]
            refs.append(f"Ref: {name}.{col} > {opt[5:]}.id")
        elif opt.startswith("default "): attrs=["not null",f"default: `{opt[8:]}`"]
        elif opt!="null": attrs=["not null"]
        attrs.append("note: " + quote(meaning))
        dbml_type = f'"{typ}"' if " " in typ else typ
        b.append(f"  {col} {dbml_type} [{', '.join(attrs)}]")
        docs.append(f"| `{col}` | `{typ}` | {meaning} |")
    checks = {
      "sites": ["capacity IS NULL OR capacity >= 0"],
      "cabinet_items": ["quantity >= 0"],
      "sos_reports": ["people_count IS NULL OR people_count > 0"],
      "households": ["member_count > 0"],
      "safe_reports": ["count > 0"],
      "shelter_visits": ["count > 0", "direction IN ('den', 'di')"],
      "site_needs": ["quantity > 0"],
      "incidents": ["mode IN ('thuc', 'dien_tap')"]
    }
    lines += [f"  CHECK ({expr})" for expr in checks.get(name, [])]
    sql.append(f"CREATE TABLE {name} (\n" + ",\n".join(lines) + "\n);")
    sql.append(f"COMMENT ON TABLE {name} IS {quote(label)};")
    for col,typ,meaning,*rest in fields(items):
        sql.append(f"COMMENT ON COLUMN {name}.{col} IS {quote(meaning)};")
        if rest and rest[0].startswith(("ref ", "ref? ")):
            sql.append(f"CREATE INDEX idx_{name}_{col} ON {name}({col});")
    dbml.append("\n".join(b+["}"]))
    docs.append("")
dbml += ["""Table work_roles {
  code text [pk]
  name text [not null]
  description text [not null]
  Note: 'Vai trò công tác, tạo trong migration 004'
}""", """Table staff_work_roles {
  staff_id uuid [not null]
  role_code text [not null]
  indexes {
    (staff_id, role_code) [pk]
  }
  Note: 'Vai trò công tác của cán bộ'
}"""]
refs += ["Ref: staff_work_roles.staff_id > staff.id", "Ref: staff_work_roles.role_code > work_roles.code"]
docs += ["## Vai trò công tác — work_roles", "", "| Trường | Kiểu | Giải nghĩa |", "|---|---|---|", "| code | text | Mã vai trò |", "| name | text | Tên vai trò |", "| description | text | Mô tả công việc |", "", "## Vai trò của cán bộ — staff_work_roles", "", "| Trường | Kiểu | Giải nghĩa |", "|---|---|---|", "| staff_id | uuid | Cán bộ |", "| role_code | text | Mã vai trò công tác |", ""]
sql.append("COMMIT;")
(root/"001_schema.sql").write_text("\n".join(sql)+"\n")
(root/"schema.dbml").write_text("\n\n".join(dbml+refs)+"\n")
(root.parent/"docs"/"TU_DIEN_DU_LIEU.md").write_text("\n".join(docs)+"\n")
