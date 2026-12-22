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
