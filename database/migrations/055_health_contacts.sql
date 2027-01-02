-- Sở Y tế Hải Phòng, rows 374–376. Match physical addresses, not old station numbers.
-- https://cdn.haiphong.gov.vn/gov-hpg/6530/tintuc/2025/10/danh-sach-tiem-chung-den-11.10.2025638959680789197755.pdf#page=27
WITH contacts(num,address,phone) AS (VALUES
 (4,'72 Hùng Duệ Vương','02253831213'),
 (7,'119B Hùng Vương','02253528975'),
 (8,'92 Nguyễn Trung Thành','02253749996')
)
UPDATE partners p SET details = p.details || jsonb_build_object('publicPhone', c.phone),
 version = p.version + 1
FROM contacts c WHERE p.name = 'Điểm Trạm Y tế Hồng Bàng số ' || c.num
 AND p.category='Y tế' AND NOT p.archived AND p.version=3
 AND p.details->>'address'=c.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.details @> '{"published":true}' AND NOT (p.details ? 'publicPhone');
