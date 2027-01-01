-- Sở Y tế Hải Phòng, 11/10/2025, row 372. Only this site matches both number
-- and address without conflicting newer phone data. This is not an emergency line.
-- https://cdn.haiphong.gov.vn/gov-hpg/6530/tintuc/2025/10/danh-sach-tiem-chung-den-11.10.2025638959680789197755.pdf#page=27
UPDATE partners SET details = details || '{"publicPhone":"02253530698"}'::jsonb,
 version = version + 1
WHERE name = 'Điểm Trạm Y tế Hồng Bàng số 2' AND category = 'Y tế'
 AND details->>'address' = '38 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng'
 AND version = 2 AND NOT archived AND details @> '{"published":true}'
 AND NOT (details ? 'publicPhone');
