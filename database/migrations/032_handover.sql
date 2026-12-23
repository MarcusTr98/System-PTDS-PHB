-- demo_area_id is the legacy FK used for ALL ward markers.
ALTER TABLE map_features ADD COLUMN marker_origin text NOT NULL DEFAULT 'catalog'
  CHECK (marker_origin IN ('catalog','seed','review'));
UPDATE map_features SET marker_origin='review' WHERE demo_area_id IS NOT NULL;
COMMENT ON COLUMN map_features.marker_origin IS 'Nguồn ghim. Ghim cũ cần đối chiếu trước khi vận hành';
