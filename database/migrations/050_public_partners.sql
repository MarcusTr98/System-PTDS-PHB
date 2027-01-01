-- Publish only untouched public-source entries from 049. New units remain private.
WITH directory(name,category,address,source_no) AS (VALUES
 ('Công an phường Hồng Bàng','Công an','88 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',0),
 ('Điểm Trạm Y tế Hồng Bàng số 1','Y tế','109 Điện Biên Phủ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 2','Y tế','38 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 3','Y tế','48 Phan Bội Châu, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 4','Y tế','72 Hùng Duệ Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 5','Y tế','54 Hàm Nghi, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 6','Y tế','05 Phạm Phú Thứ, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 7','Y tế','119B Hùng Vương, phường Hồng Bàng, Hải Phòng',1),
 ('Điểm Trạm Y tế Hồng Bàng số 8','Y tế','92 Nguyễn Trung Thành, phường Hồng Bàng, Hải Phòng',1),
 ('Công ty Điện lực Hải Phòng','Điện lực','09 Trần Hưng Đạo, phường Hồng Bàng, Hải Phòng',2),
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','Môi trường','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',3),
 ('Công ty TNHH MTV Thoát nước Hải Phòng','Thoát nước','01 Lý Tự Trọng, phường Hồng Bàng, Hải Phòng',4),
 ('UBND phường Hồng Bàng','Chính quyền','01 Đinh Tiên Hoàng, phường Hồng Bàng, Hải Phòng',5),
 ('Đội Cảnh sát PCCC và CNCH khu vực 1','PCCC và CNCH','',6)
)
UPDATE partners p SET details=p.details || '{"published":true}'::jsonb,version=version+1
FROM directory d WHERE p.name=d.name AND p.category=d.category AND p.version=1
AND NOT p.archived AND p.details->>'address'=d.address AND p.details ? 'source'
AND NOT (p.details ? 'published');
