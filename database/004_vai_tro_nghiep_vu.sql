-- Danh mục vai trò công tác của cán bộ, dùng cho quản lý phân công.
BEGIN;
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
COMMIT;
