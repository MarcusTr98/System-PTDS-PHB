ALTER TABLE citizen_status_reports ADD COLUMN scene_photo text CHECK(length(scene_photo)<=180000);
ALTER TABLE order_recipients ADD COLUMN progress jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(progress)='array');
