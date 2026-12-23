ALTER TABLE sites ADD COLUMN qr_key uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE;
ALTER TABLE shelter_visits ADD COLUMN qr_hash text;
CREATE INDEX visit_qr_lookup ON shelter_visits(incident_id,qr_hash) WHERE qr_hash IS NOT NULL;

CREATE TABLE cabinet_log(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 cabinet_id uuid NOT NULL, cabinet_name text NOT NULL, item text NOT NULL,
 before_count int, after_count int, action text NOT NULL, actor text NOT NULL,
 note text NOT NULL DEFAULT '', recorded_at timestamptz NOT NULL DEFAULT now(),
 request_id uuid UNIQUE
);
CREATE INDEX cabinet_log_lookup ON cabinet_log(cabinet_id,id DESC);
CREATE FUNCTION log_cabinet_item() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE cid uuid:=coalesce(NEW.cabinet_id,OLD.cabinet_id);
BEGIN
  IF TG_OP='UPDATE' AND NEW.quantity=OLD.quantity AND NEW.checked_at IS NOT DISTINCT FROM OLD.checked_at THEN RETURN NULL; END IF;
  INSERT INTO cabinet_log(cabinet_id,cabinet_name,item,before_count,after_count,action,actor,note,request_id)
    SELECT cid,name,coalesce(NEW.item_name,OLD.item_name),OLD.quantity,NEW.quantity,
      coalesce(nullif(current_setting('hb.stock_action',true),''),'Danh mục'),
      coalesce(nullif(current_setting('hb.actor',true),''),'Hệ thống'),
      coalesce(current_setting('hb.stock_note',true),''),
      nullif(current_setting('hb.stock_request',true),'')::uuid
    FROM cabinets WHERE id=cid;
  RETURN NULL;
END $$;
CREATE TRIGGER cabinet_history AFTER INSERT OR UPDATE OR DELETE ON cabinet_items
FOR EACH ROW EXECUTE FUNCTION log_cabinet_item();
