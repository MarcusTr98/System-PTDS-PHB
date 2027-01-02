-- Internal reference points only. 3 and 8 are street addresses.
-- 7 is approximate (former Sở Dầu station at 119, not confirmed as 119B).
-- Never publish coordinates or replace manually entered positions.
WITH pins(name,address,lat,lng) AS (VALUES
 -- https://www.google.com/maps?cid=14894327489489640612
 ('Điểm Trạm Y tế Hồng Bàng số 1','109 Điện Biên Phủ',20.8615073,106.6818653),
 -- https://www.google.com/maps?cid=12852583359818420903
 ('Điểm Trạm Y tế Hồng Bàng số 2','38 Đinh Tiên Hoàng',20.85973,106.6820089),
 -- https://www.google.com/maps?cid=10775652572476565371
 ('Điểm Trạm Y tế Hồng Bàng số 3','48 Phan Bội Châu',20.8573021,106.6795391),
 -- https://www.google.com/maps?cid=16087432922685520628
 ('Điểm Trạm Y tế Hồng Bàng số 4','72 Hùng Duệ Vương',20.8594517,106.6669021),
 -- https://www.google.com/maps?cid=1266886515979783799
 ('Điểm Trạm Y tế Hồng Bàng số 5','54 Hàm Nghi',20.8557152,106.6637363),
 -- https://www.google.com/maps?cid=4443074926433114040
 ('Điểm Trạm Y tế Hồng Bàng số 7','119B Hùng Vương',20.8690333,106.6558444),
 -- https://www.google.com/maps?cid=8351250340642781569
 ('Điểm Trạm Y tế Hồng Bàng số 8','92 Nguyễn Trung Thành',20.8715394,106.6334413)
)
UPDATE partners p SET details = p.details || jsonb_build_object('latitude', s.lat, 'longitude', s.lng)
 || CASE WHEN s.address = '119B Hùng Vương' THEN '{"approximate":true}'::jsonb ELSE '{}'::jsonb END,
 version = p.version + 1
FROM pins s WHERE p.name = s.name AND p.category = 'Y tế'
 AND p.details->>'address' = s.address || ', phường Hồng Bàng, Hải Phòng'
 AND NOT p.archived AND NOT (p.details @> '{"publishPoint":true}')
 AND NOT (p.details ?| ARRAY['latitude','longitude','verified']);
