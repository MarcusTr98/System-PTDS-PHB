ALTER TABLE citizen_status_reports
  ADD COLUMN case_kind text CHECK (case_kind IN ('Cháy nổ','Ngập lụt','Khác')),
  ADD COLUMN point_role text CHECK (point_role IS NULL OR (point_role IN ('reporter','scene') AND latitude IS NOT NULL AND longitude IS NOT NULL)),
  ADD COLUMN verification jsonb,
  ADD COLUMN briefing jsonb,
  ADD COLUMN directive jsonb;
ALTER TABLE orders ADD COLUMN source_report_id uuid REFERENCES citizen_status_reports(id) ON DELETE SET NULL;
CREATE INDEX orders_source_report ON orders(source_report_id) WHERE source_report_id IS NOT NULL;
