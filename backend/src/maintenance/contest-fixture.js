// Only called by seed-demo on an isolated local database ending in _demo.
export async function contestFixture(db) {
  const name = '[Giả định] Mưa lớn và sơ tán tại Hồng Bàng';
  if ((await db.query('SELECT 1 FROM incidents WHERE name=$1', [name])).rowCount) return;
  const {
    rows: [event],
  } = await db.query(
    `INSERT INTO incidents(name,mode,type,status,starts_at,ends_at)
 VALUES($1,'dien_tap','Mô phỏng','da_ket_thuc',now()-interval '6 hours',now()) RETURNING id`,
    [name]
  );
  const { rows: areas } = await db.query(
    "SELECT id,name FROM areas WHERE code LIKE 'TDP-%' AND NOT is_example ORDER BY code LIMIT 6"
  );
  const { rows: sites } = await db.query(
    "SELECT id,name FROM sites WHERE code LIKE 'DEMO-TRU-%' AND NOT is_example ORDER BY code LIMIT 4"
  );
  if (areas.length < 6 || sites.length < 4) throw Error('Cần đủ danh mục tổ và điểm sơ tán mẫu.');
  for (const [i, area] of areas.entries()) {
    const site = sites[i % 4],
      evacuated = [12, 6, 15, 4, 0, 8][i];
    const {
      rows: [order],
    } = await db.query(
      `INSERT INTO orders(incident_id,title,summary,status,published_at) VALUES ($1,$2,$3,'da_dong',now()-interval '5 hours') RETURNING id`,
      [
        event.id,
        evacuated ? 'Hỗ trợ sơ tán' : 'Khoanh vùng cây gãy',
        '[Giả định] Kiểm tra địa bàn và hỗ trợ hộ bị ảnh hưởng',
      ]
    );
    await db.query(
      `INSERT INTO order_recipients(order_id,area_id,acknowledged_at,reported_at,report,result_data) VALUES ($1,$2,now()-interval '4 hours',now()-interval '1 hour',$3,$4)`,
      [
        order.id,
        area.id,
        evacuated ? 'Đã đưa người dân đến ' + site.name : 'Đã đặt biển cảnh báo và dọn lối đi.',
        { people: evacuated + i + 2, evacuated, location: area.name },
      ]
    );
    if (evacuated)
      await db.query(
        `INSERT INTO shelter_visits(incident_id,site_id,direction,count,client_request_id,recorded_at) VALUES ($1,$2,'den',$3,$4,now()-interval '2 hours'),($1,$2,'di',$3,$5,now())`,
        [event.id, site.id, evacuated, event.id + '-in-' + i, event.id + '-out-' + i]
      );
  }
  for (const [kind, lat, lng] of [
    ['Ngập lụt', 20.861, 106.682],
    ['Sạt lở', 20.874, 106.662],
    ['Cây đổ', 20.859, 106.672],
  ])
    await db.query(
      "INSERT INTO field_hazards(incident_id,kind,note,lat,lng,approved) VALUES ($1,$2,'[Giả định] Đã xử lý',$3,$4,true)",
      [event.id, kind, lat, lng]
    );
  await db.query(
    "INSERT INTO site_needs(incident_id,site_id,category,quantity,unit,status) VALUES ($1,$2,'nuoc',50,'chai','moi'),($1,$2,'thuc_an',20,'suất','moi')",
    [event.id, sites[0].id]
  );
}
