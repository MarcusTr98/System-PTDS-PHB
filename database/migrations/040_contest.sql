-- Keep technical credentials with IT, link the operational profile to a separate login.
INSERT INTO users(username,access_group) VALUES ('truongban','command');
WITH previous AS (SELECT staff_id FROM users WHERE username='admin'),
detached AS (UPDATE users SET staff_id=NULL,auth_version=auth_version+1 WHERE username='admin' RETURNING id)
UPDATE users SET staff_id=(SELECT staff_id FROM previous) WHERE username='truongban' AND EXISTS(SELECT FROM detached);
UPDATE work_roles SET name='Trưởng ban BCH' WHERE code='CHI_HUY_TRUONG';
UPDATE work_roles SET name='Phó Trưởng ban BCH' WHERE code='CHI_HUY_PHO';
UPDATE work_roles SET name='Tổ đội trưởng dân quân' WHERE code='THUONG_TRUC_DAN_SU';
UPDATE staff SET name='Nguyễn Hoàng Việt' WHERE demo_key='CHI_HUY_TRUONG' AND name='Trần Quang Bằng';
UPDATE staff SET name='Trần Quang Bằng' WHERE demo_key='CHI_HUY_PHO' AND name='Ngô Văn B';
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
