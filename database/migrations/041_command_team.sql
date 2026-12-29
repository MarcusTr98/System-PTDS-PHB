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
