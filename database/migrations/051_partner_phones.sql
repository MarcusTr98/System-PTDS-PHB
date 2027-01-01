-- Public office contacts only. Do not override edits, unpublish decisions or field verification.
WITH contacts(name, address, phone) AS (VALUES
 -- https://hongbang.haiphong.gov.vn/tiep-can-thong-tin/phuong-hong-bang-cong-bo-cong-khai-dau-moi-tiep-nhan-thong-tin-978853
 ('UBND phường Hồng Bàng','01 Đinh Tiên Hoàng','02253885998'),
 -- https://hongbang.haiphong.gov.vn/tin-tuc-su-kien/chu-dong-phong-ngua-dau-tranh-hieu-qua-voi-cac-loai-toi-pham-tren-dia-ban-phuong-hong-bang-769815
 ('Công an phường Hồng Bàng','88 Điện Biên Phủ','02253838856'),
 -- https://urencohp.com.vn/lien-he/hai-phong-urenco-1.html
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','01 Lý Tự Trọng','02253747787'),
 -- https://cdn.haiphong.gov.vn/gov-hpg/6326/tintuc/2025/2/ke-hoach-gtclqg-13-2-2025-_7_.signed638753801075371761.pdf#page=11
 ('Công ty TNHH MTV Thoát nước Hải Phòng','01 Lý Tự Trọng','02253822543'),
 -- https://cdn.haiphong.gov.vn/gov-hpg/1/tintuc/2026/5/bc-cap-gpmt639134816288045391.pdf#page=134
 ('Công ty Điện lực Hải Phòng','09 Trần Hưng Đạo','19006769')
)
UPDATE partners p SET details = p.details || jsonb_build_object('publicPhone', c.phone),
 version = p.version + 1
FROM contacts c WHERE p.name = c.name AND NOT p.archived AND p.version = 2
 AND p.details->>'address' = c.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.details @> '{"published":true}' AND NOT (p.details ? 'publicPhone');
