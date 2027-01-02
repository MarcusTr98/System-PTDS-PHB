-- Only the eight original health locations. Preserve explicit opt-outs and edited pins.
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
 ('Điểm Trạm Y tế Hồng Bàng số 6','05 Phạm Phú Thứ',20.86015,106.674124),
 -- https://www.google.com/maps?cid=4443074926433114040
 ('Điểm Trạm Y tế Hồng Bàng số 7','119B Hùng Vương',20.8690333,106.6558444),
 -- https://www.google.com/maps?cid=8351250340642781569
 ('Điểm Trạm Y tế Hồng Bàng số 8','92 Nguyễn Trung Thành',20.8715394,106.6334413)
)
UPDATE partners p SET details=p.details || '{"publishPoint":true}'::jsonb, version=p.version+1
FROM pins s WHERE p.name=s.name AND p.category='Y tế' AND NOT p.archived
 AND p.details->>'address'=s.address || ', phường Hồng Bàng, Hải Phòng'
 AND p.details @> jsonb_build_object('published',true,'latitude',s.lat,'longitude',s.lng)
 AND NOT (p.details ? 'publishPoint')
 AND (s.address <> '119B Hùng Vương' OR p.details @> '{"approximate":true}');
