-- Google Maps entity pins, not viewport centres. No assertion of field verification.
WITH pins(name, category, address, expected_version, lat, lng) AS (VALUES
 -- https://www.google.com/maps?cid=14837370646011406614
 ('Điểm Trạm Y tế Hồng Bàng số 6','Y tế','05 Phạm Phú Thứ',2,20.86015,106.674124),
 -- https://www.google.com/maps?cid=3162583033850401365
 ('UBND phường Hồng Bàng','Chính quyền','01 Đinh Tiên Hoàng',3,20.8638851,106.6826716),
 -- https://www.google.com/maps?cid=13309634049195175525
 ('Công ty TNHH MTV Môi trường đô thị Hải Phòng','Môi trường','01 Lý Tự Trọng',3,20.8647572,106.6865125)
)
UPDATE partners p SET details = p.details || jsonb_build_object('latitude', s.lat, 'longitude', s.lng),
 version = p.version + 1
FROM pins s WHERE p.name = s.name AND p.category = s.category
 AND p.details->>'address' = s.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.version = s.expected_version AND NOT p.archived
 AND NOT (p.details ?| ARRAY['latitude','longitude','verified']);
