SELECT code,name FROM areas WHERE code ~ '^TDP-(0[1-9]|[12][0-9]|3[0-8])$' ORDER BY code;
SELECT r.name AS vai_tro,count(*) AS so_can_bo
FROM staff_work_roles sr JOIN work_roles r ON r.code=sr.role_code
WHERE r.code IN ('TRUC_QUAN_SU','TO_TRUONG','CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY')
GROUP BY r.name ORDER BY r.name;
