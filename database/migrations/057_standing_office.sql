-- 856 Tôn Đức Thắng. Correct only the original, unpublished office fixture.
UPDATE map_features
SET name='Cơ quan thường trực phòng thủ dân sự',
    geometry='{"type":"Point","coordinates":[106.6515714,20.8669073]}'::jsonb
WHERE name IN ('[Giả định] Cơ quan thường trực · BCH quân sự phường Hồng Bàng',
               'Cơ quan thường trực · BCH quân sự phường Hồng Bàng')
  AND geometry='{"type":"Point","coordinates":[106.675,20.864]}'::jsonb
  AND symbol='flag' AND NOT published AND demo_area_id IS NULL;
