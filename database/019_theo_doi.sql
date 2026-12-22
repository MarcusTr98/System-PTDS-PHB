ALTER TABLE citizen_status_reports ADD COLUMN completed_at timestamptz;
ALTER TABLE staff ADD COLUMN demo_key text UNIQUE;
ALTER TABLE map_features ADD COLUMN demo_area_id uuid UNIQUE REFERENCES areas(id);
INSERT INTO work_roles(code,name,description) VALUES
('THU_KY','Thư ký','Tổng hợp báo cáo sự kiện'),
('THUONG_TRUC_DAN_SU','Thường trực dân sự','Nhận thông báo và theo dõi tình hình tại tổ')
ON CONFLICT DO NOTHING;
