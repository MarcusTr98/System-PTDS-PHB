// Initial demo values only. Never replace stock movements or claim a physical inspection.
export async function fillDemoStock(client) {
  await client.query('LOCK TABLE cabinet_items IN SHARE ROW EXCLUSIVE MODE');
  const { rows } = await client.query(`INSERT INTO cabinet_items(cabinet_id,item_name,quantity)
    SELECT c.id,items.name,4 FROM cabinets c CROSS JOIN (VALUES ('Áo phao'),('Phao')) items(name)
    WHERE c.code IN ('CAU-HVT','CAU-BINH','CAU-LL','CAU-TB','CAU-TL','CAU-BD','CAU-AD','CAU-NCB','CAU-XM')
      AND EXISTS(SELECT FROM staff WHERE demo_key IS NOT NULL)
      AND NOT EXISTS(SELECT FROM cabinet_items i WHERE i.cabinet_id=c.id AND i.item_name=items.name)
    RETURNING cabinet_id`);
  return rows.length;
}
