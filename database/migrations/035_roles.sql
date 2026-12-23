ALTER TABLE staff ADD CONSTRAINT staff_role_code FOREIGN KEY(role) REFERENCES work_roles(code);
ALTER TABLE staff_assignments ADD CONSTRAINT assignment_role_code FOREIGN KEY(role) REFERENCES work_roles(code);
ALTER TABLE staff_assignments ADD CONSTRAINT local_assignment CHECK (role NOT IN ('CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY')) NOT VALID;
