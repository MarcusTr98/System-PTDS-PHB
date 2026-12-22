ALTER TABLE cabinets ADD COLUMN route text NOT NULL DEFAULT '', ADD COLUMN note text NOT NULL DEFAULT '';
INSERT INTO cabinets(id,code,name,latitude,longitude,status,route,note)
SELECT id,code,name,latitude,longitude,'chua_kiem_ke',route,note FROM bridges;
INSERT INTO cabinet_items(cabinet_id,item_name,quantity)
SELECT id,'Áo phao',life_jackets FROM bridges WHERE life_jackets IS NOT NULL;
ALTER TABLE bridges RENAME TO legacy_bridges_022;
CREATE VIEW cabinet_directory AS
SELECT c.*,
  (SELECT sum(quantity)::int FROM cabinet_items WHERE cabinet_id=c.id AND item_name='Áo phao') life_jackets,
  (SELECT sum(quantity)::int FROM cabinet_items WHERE cabinet_id=c.id AND item_name='Phao') buoys
FROM cabinets c;
