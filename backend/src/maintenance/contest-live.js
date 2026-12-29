// Local _demo only. The operational screens require an open incident in this isolated DB.
export async function openContest(db) {
  if (
    (
      await db.query("SELECT FROM incidents WHERE status='dang_dien_ra' OR name=$1", [
        '[Diễn tập] Mưa lớn, cây đổ và ngập đường',
      ])
    ).rowCount
  )
    return;
  const {
    rows: [event],
  } = await db.query(
    "INSERT INTO incidents(name,mode,type,status,starts_at) VALUES ($1,'thuc','Mô phỏng','dang_dien_ra',now()-interval '90 minutes') RETURNING id",
    ['[Diễn tập] Mưa lớn, cây đổ và ngập đường']
  );
  const {
    rows: [order],
  } = await db.query(
    `INSERT INTO orders(incident_id,title,summary,status,published_at) VALUES ($1,'[Diễn tập] Rà soát điểm ngập và hộ cần hỗ trợ','Kiểm tra lối đi an toàn, cập nhật số lượt hỗ trợ và sơ tán.','da_phat',now()-interval '50 minutes') RETURNING id`,
    [event.id]
  );
  const { rows: areas } = await db.query(
    "SELECT id,name FROM areas WHERE code BETWEEN 'TDP-01' AND 'TDP-09' ORDER BY code"
  );
  for (const [i, area] of areas.entries()) {
    const done = i >= 4,
      ack = done || i === 1;
    await db.query(
      `INSERT INTO order_recipients(order_id,area_id,acknowledged_at,reported_at,report,result_data)
 VALUES($1,$2,CASE WHEN $3 THEN now()-interval '35 minutes' END,CASE WHEN $4 THEN now()-interval '10 minutes' END,$5,$6)`,
      [
        order.id,
        area.id,
        ack,
        done,
        done ? 'Đã kiểm tra và hỗ trợ di chuyển.' : null,
        done ? { people: i * 3, evacuated: i, location: area.name } : null,
      ]
    );
    await db.query(
      `INSERT INTO citizen_status_reports(incident_id,request_id,status,people_count,area_id,latitude,longitude,landmark,details)
 SELECT $1,$2,$3,$4,$5,(geometry->'coordinates'->>1)::float+0.00038,(geometry->'coordinates'->>0)::float-0.0004,$6,$7 FROM map_features WHERE demo_area_id=$5`,
      [
        event.id,
        'demo-' + event.id + i,
        done ? 'an_toan' : 'can_ho_tro',
        (i % 4) + 1,
        area.id,
        area.name,
        done ? '[Giả định] Gia đình đã an toàn.' : '[Giả định] Nước ngập lối đi, cần hỗ trợ di chuyển.',
      ]
    );
  }
  const { rows: sites } = await db.query(
    "SELECT id FROM sites WHERE code LIKE 'DEMO-TRU-%' ORDER BY code LIMIT 4"
  );
  for (const [i, site] of sites.entries()) {
    await db.query(
      "INSERT INTO shelter_visits(incident_id,site_id,direction,count,client_request_id,recorded_at) VALUES ($1,$2,'den',$3,$4,now())",
      [event.id, site.id, [12, 8, 6, 4][i], event.id + '-den-' + i]
    );
    await db.query(
      "INSERT INTO site_needs(incident_id,site_id,category,quantity,unit,status) VALUES ($1,$2,$3,$4,$5,'moi')",
      [event.id, site.id, i % 2 ? 'thuc_an' : 'nuoc', 10 + i * 5, i % 2 ? 'suất' : 'chai']
    );
  }
  await db.query(
    `INSERT INTO public_notices(title,body) VALUES ('[Diễn tập] Cập nhật tình hình mưa lớn tại Hồng Bàng','Tình huống giả định phục vụ hội thi. Các điểm ngập, sạt lở và cây nguy hiểm trên bản đồ chỉ dùng để minh họa. Đây không phải cảnh báo thực tế.')`
  );
  await db.query(
    `INSERT INTO field_hazards(incident_id,kind,note,lat,lng,approved) VALUES ($1,'Cây đổ','[Giả định] Chờ xác minh hiện trường',20.857,106.676,NULL),($1,'Ngập lụt','[Giả định] Đã xác minh',20.861,106.679,true)`,
    [event.id]
  );
}
