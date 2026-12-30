import { roleLabels } from './role-labels.js';
import { pool } from '../db/database.js';
import { HttpError } from '../shared/http-errors.js';
import { id as recordId } from '../shared/schemas.js';
import {
  catalogRecord,
  featureFields,
  staffFields,
  catalogCode,
  invalid,
  validText,
  normalizePhone,
} from './catalog-validation.js';
export const catalogs = {
  sites:
    'SELECT id,code,name,address,capacity,latitude,longitude,assumptions,manager_id,manager,approach,photo FROM sites WHERE NOT is_example ORDER BY code',
  staff: `SELECT id,name,active,role,login_phone,(SELECT area_id FROM staff_assignments
    WHERE staff_id=staff.id AND ends_at IS NULL ORDER BY starts_at DESC LIMIT 1) AS area
    FROM staff WHERE NOT is_example AND role<>'THU_KY' ORDER BY name`,
  areas: `SELECT a.id,a.name,a.code,f.geometry->'coordinates'->0 AS longitude,f.geometry->'coordinates'->1 AS latitude
    FROM areas a LEFT JOIN map_features f ON f.demo_area_id=a.id WHERE NOT a.is_example ORDER BY a.code`,
  teams: 'SELECT id,name FROM teams WHERE NOT is_example ORDER BY name',
  cabinets:
    'SELECT id,code,name,route,note,latitude,longitude,life_jackets,buoys FROM cabinet_directory ORDER BY name',
  public_notices: 'SELECT id,title AS name,body FROM public_notices ORDER BY published_at DESC',
  map_features:
    'SELECT id,name,geometry,symbol,published FROM map_features WHERE demo_area_id IS NULL ORDER BY name',
};
export async function readCatalog() {
  const data = {};
  for (const [key, sql] of Object.entries(catalogs)) data[key] = (await pool.query(sql)).rows;
  data.roles = (
    await pool.query(`SELECT code,name FROM ${roleLabels} roles WHERE code<>'THU_KY' ORDER BY name`)
  ).rows;
  return data;
}
async function update(b, client) {
  const table = b.table;
  if (!Object.hasOwn(catalogs, table) || !catalogRecord.safeParse(b).success) invalid();
  const args = [b.id, b.name.trim()];
  let fields = 'name=$2';
  if (['sites', 'cabinets', 'areas'].includes(table)) {
    const { latitude: lat, longitude: lng } = b;
    if (
      !(lat === null && lng === null) &&
      !(Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180)
    )
      invalid();
    if (table === 'areas') {
      if (lat !== null)
        await client.query(
          `INSERT INTO map_features(name,demo_area_id,geometry) VALUES($2,$1,$3)
        ON CONFLICT(demo_area_id) DO UPDATE SET geometry=excluded.geometry`,
          [b.id, b.name, { type: 'Point', coordinates: [lng, lat] }]
        );
      else await client.query('DELETE FROM map_features WHERE demo_area_id=$1', [b.id]);
    } else {
      fields += ',latitude=$3,longitude=$4';
      args.push(lat, lng);
    }
  }
  if (table === 'public_notices') {
    if (!validText(b.body, 3000) || !b.body.trim()) invalid();
    fields = 'title=$2,body=$3';
    args.push(b.body);
  }
  if (table === 'map_features') {
    const g = b.geometry;
    if (!featureFields.safeParse(b).success) invalid();
    fields += ',geometry=$3,symbol=$4,published=$5';
    args.push(g, b.symbol, b.published);
  }
  if (table === 'cabinets') {
    if (!validText(b.route, 200) || !validText(b.note, 2000)) invalid();
    fields += ',route=$5,note=$6';
    args.push(b.route, b.note);
    for (const [item, count] of [
      ['Áo phao', b.life_jackets],
      ['Phao', b.buoys],
    ]) {
      if (count !== null && (!Number.isInteger(count) || count < 0 || count > 2147483647)) invalid();
      const old = await client.query(
        'SELECT id,quantity FROM cabinet_items WHERE cabinet_id=$1 AND item_name=$2',
        [b.id, item]
      );
      if (old.rowCount > 1)
        throw new HttpError(409, 'Tủ có nhiều dòng vật tư trùng tên. Cần đối chiếu trước.');
      if (old.rowCount && count === null)
        await client.query('DELETE FROM cabinet_items WHERE id=$1', [old.rows[0].id]);
      else if (old.rowCount)
        await client.query(
          'UPDATE cabinet_items SET quantity=$2,checked_at=CASE WHEN quantity<>$2 THEN NULL ELSE checked_at END WHERE id=$1',
          [old.rows[0].id, count]
        );
      else if (count !== null)
        await client.query('INSERT INTO cabinet_items(cabinet_id,item_name,quantity) VALUES($1,$2,$3)', [
          b.id,
          item,
          count,
        ]);
    }
  }
  if (table === 'staff') {
    if (!staffFields.safeParse(b).success) invalid();
    const phone = normalizePhone(b.login_phone);
    if (b.login_phone && !phone)
      throw new HttpError(400, 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.');
    const old = (
      await client.query('SELECT active,role,login_phone FROM staff WHERE id=$1 FOR UPDATE', [b.id])
    ).rows[0];
    if (b.role === 'THU_KY' || (b.role === 'IT_CO_SO' && old?.role !== b.role)) invalid();
    if (!old || !(await client.query('SELECT 1 FROM work_roles WHERE code=$1', [b.role])).rowCount)
      invalid();
    if (!b.active) b.area = null;
    if (
      b.area &&
      !(await client.query('SELECT 1 FROM areas WHERE id::text=$1 AND NOT is_example', [b.area]))
        .rowCount
    )
      invalid();
    if (b.active && ['TO_TRUONG', 'THUONG_TRUC_DAN_SU'].includes(b.role) && (!b.area || !phone))
      throw new HttpError(400, 'Cần chọn tổ và nhập số điện thoại cho cán bộ đang công tác.');
    if (['CHI_HUY_TRUONG', 'CHI_HUY_PHO', 'IT_CO_SO'].includes(b.role) && b.area)
      throw new HttpError(400, 'Chức danh chỉ huy thuộc toàn phường.');
    if (old.login_phone && old.login_phone !== phone)
      throw new HttpError(
        400,
        'Không thể đổi số điện thoại đăng nhập. Hãy tạo hồ sơ riêng khi thay người.'
      );
    if (
      old.role !== b.role &&
      (await client.query("SELECT 1 FROM users WHERE staff_id=$1 AND access_group='command'", [b.id]))
        .rowCount
    )
      throw new HttpError(409, 'Không đổi chức danh của tài khoản chỉ huy đã liên kết.');
    if (
      !b.active &&
      (await client.query("SELECT 1 FROM users WHERE staff_id=$1 AND access_group='command'", [b.id]))
        .rowCount
    )
      throw new HttpError(409, 'Không thể vô hiệu hóa cán bộ đã liên kết tài khoản chỉ huy.');
    if (
      !b.active &&
      old.active &&
      (await client.query('SELECT 1 FROM sites WHERE manager_id=$1', [b.id])).rowCount
    )
      throw new HttpError(409, 'Hãy chuyển người quản lý điểm trước khi ngừng công tác.');
    const result = await client.query(
      'UPDATE staff SET name=$2,active=$3,role=$4,login_phone=$5 WHERE id=$1',
      [...args, b.active, b.role, phone]
    );
    if (old.login_phone !== phone) {
      await client.query(
        "UPDATE users SET password_hash=NULL WHERE staff_id=$1 AND access_group='staff'",
        [b.id]
      );
      await client.query(
        'DELETE FROM push_devices WHERE user_id IN (SELECT id FROM users WHERE staff_id=$1)',
        [b.id]
      );
    }
    if (old.role !== b.role) {
      await client.query('DELETE FROM staff_work_roles WHERE staff_id=$1 AND role_code=$2', [
        b.id,
        old.role,
      ]);
      await client.query('INSERT INTO staff_work_roles VALUES($1,$2) ON CONFLICT DO NOTHING', [
        b.id,
        b.role,
      ]);
    }
    const area = (
      await client.query(
        'SELECT area_id FROM staff_assignments WHERE staff_id=$1 AND ends_at IS NULL ORDER BY starts_at DESC LIMIT 1',
        [b.id]
      )
    ).rows[0]?.area_id;
    if (
      old.active !== b.active ||
      old.role !== b.role ||
      old.login_phone !== phone ||
      (area || null) !== (b.area || null)
    ) {
      await client.query(
        `UPDATE users SET auth_version=auth_version+1,
          activation_until=CASE WHEN activation_until IS NOT NULL THEN '-infinity'::timestamptz END WHERE staff_id=$1`,
        [b.id]
      );
      await client.query(
        'DELETE FROM push_devices WHERE user_id IN (SELECT id FROM users WHERE staff_id=$1)',
        [b.id]
      );
    }
    if ((area || null) !== (b.area || null) || old.role !== b.role) {
      await client.query(
        'UPDATE staff_assignments SET ends_at=now() WHERE staff_id=$1 AND ends_at IS NULL',
        [b.id]
      );
      if (b.area)
        await client.query(
          'INSERT INTO staff_assignments(staff_id,area_id,role,starts_at) VALUES($1,$2,$3,now())',
          [b.id, b.area, b.role]
        );
    }
    return result;
  }
  if (table === 'sites') {
    const { low, high, upperLow, upperHigh, facility, note } = b;
    const positive = (n) => Number.isInteger(n) && n > 0 && n <= 2147483647;
    const range = [low, high, upperLow, upperHigh];
    if (
      !validText(b.address, 300) ||
      !validText(facility, 1000) ||
      !validText(note, 2000) ||
      (b.capacity !== null && !positive(b.capacity)) ||
      (!range.every((n) => n === null) &&
        (!range.every(positive) ||
          low > high ||
          upperLow > upperHigh ||
          upperHigh > high ||
          upperLow > low))
    )
      invalid();
    for (const key of ['manager', 'approach', 'photo'])
      if (b[key] != null && !validText(b[key], 500)) invalid();
    if (b.photo) {
      if (!/^https:\/\/[^\s]+$/i.test(b.photo) || !URL.canParse(b.photo)) invalid();
      const url = new URL(b.photo);
      if (url.username || url.password) invalid();
    }
    if (b.manager_id !== undefined) {
      if (
        b.manager_id &&
        !(
          await client.query(
            'SELECT 1 FROM staff WHERE id::text=$1 AND active AND NOT is_example FOR SHARE',
            [b.manager_id]
          )
        ).rowCount
      )
        throw new HttpError(400, 'Chọn cán bộ đang công tác.');
      await client.query('UPDATE sites SET manager_id=$2 WHERE id=$1', [b.id, b.manager_id || null]);
    }
    const current = await client.query('SELECT capacity FROM sites WHERE id=$1 FOR UPDATE', [b.id]);
    if (current.rows[0]?.capacity !== b.capacity) {
      const occupied = await client.query(
        `SELECT coalesce(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END),0)::int n
        FROM shelter_visits v JOIN incidents i ON i.id=v.incident_id
        WHERE v.site_id=$1 AND i.mode='thuc' AND i.status='dang_dien_ra'`,
        [b.id]
      );
      if (occupied.rows[0].n > (b.capacity ?? 0))
        throw new HttpError(409, 'Sức chứa mới thấp hơn số người đang ở điểm.');
    }
    fields +=
      ',address=$5,capacity=$6,assumptions=$7,manager=coalesce($8,manager),approach=coalesce($9,approach),photo=coalesce($10,photo)';
    args.push(
      b.address,
      b.capacity,
      range.every((n) => n === null) && !facility && !note
        ? null
        : { low, high, upperLow, upperHigh, facility, note },
      b.manager,
      b.approach,
      b.photo
    );
  }
  return client.query('UPDATE ' + table + ' SET ' + fields + ' WHERE id=$1', args);
}
const inserts = {
  sites: 'INSERT INTO sites(name,code) VALUES($1,$2)',
  areas: 'INSERT INTO areas(name,code) VALUES($1,$2)',
  cabinets: "INSERT INTO cabinets(name,code,status) VALUES($1,$2,'chua_kiem_ke')",
  staff: 'INSERT INTO staff(name,role) VALUES($1,$2)',
  teams: "INSERT INTO teams(name,availability) VALUES($1,'san_sang')",
  map_features: "INSERT INTO map_features(name,geometry) VALUES($1,'{}')",
  public_notices: "INSERT INTO public_notices(title,body) VALUES($1,'')",
};
export async function writeCatalog(req, table, rows, body) {
  const client = await pool.connect();
  let line = 0;
  try {
    await client.query('BEGIN');
    if (table === 'cabinets')
      await client.query("SELECT set_config('hb.actor',$1,true)", [req.user.username]);
    if (table === 'staff') await client.query('SELECT pg_advisory_xact_lock(775128)');
    const ids = new Set();
    for (const row of rows) {
      line++;
      const b = { ...row, table };
      if (!b.id && req.method === 'POST') {
        const args = [b.name];
        if (['sites', 'areas', 'cabinets'].includes(table)) {
          if (!catalogCode.safeParse(b.code).success) invalid();
          args.push(b.code);
        }
        if (table === 'staff') {
          if (!validText(b.role, 100) || ['THU_KY', 'IT_CO_SO'].includes(b.role)) invalid();
          args.push(b.role);
        }
        b.id = (await client.query(inserts[table] + ' RETURNING id', args)).rows[0].id;
        if (table === 'staff')
          await client.query('INSERT INTO staff_work_roles VALUES($1,$2)', [b.id, b.role]);
      }
      if (!recordId.safeParse(b.id).success || ids.has(b.id)) invalid();
      ids.add(b.id);
      const where =
        table === 'map_features'
          ? ' AND demo_area_id IS NULL'
          : ['staff', 'areas', 'sites', 'teams'].includes(table)
            ? ' AND NOT is_example'
            : '';
      const old = await client.query(
        'SELECT * FROM ' + table + ' WHERE id::text=$1' + where + ' FOR UPDATE',
        [b.id]
      );
      if (!old.rowCount) throw new HttpError(404, 'Không tìm thấy bản ghi.');
      if (
        row.id &&
        req.method !== 'DELETE' &&
        !['admin', 'truongban', 'chihuypho'].includes(req.user.username) &&
        ['areas', 'sites', 'cabinets'].includes(table)
      ) {
        const point =
          table === 'areas'
            ? (
                await client.query(
                  `SELECT geometry->'coordinates'->0 AS longitude,geometry->'coordinates'->1 AS latitude FROM map_features WHERE demo_area_id=$1`,
                  [b.id]
                )
              ).rows[0]
            : old.rows[0];
        for (const key of ['latitude', 'longitude']) {
          const previous = point?.[key] ?? null;
          if ((previous === null ? null : Number(previous)) !== b[key])
            throw new HttpError(403, 'Chỉ IT và lãnh đạo BCH được đổi tọa độ đã lưu.');
        }
      }
      if (req.method === 'DELETE') {
        if (table === 'staff') {
          if (
            (
              await client.query("SELECT 1 FROM users WHERE staff_id=$1 AND access_group='command'", [
                b.id,
              ])
            ).rowCount
          )
            throw new HttpError(409, 'Không thể xóa hồ sơ liên kết tài khoản chỉ huy.');
          req.auditTarget = 'Cán bộ · ' + old.rows[0].name + ' · ' + b.id;
          await client.query(
            'UPDATE audit_events SET former_actor_id=actor_id,actor_id=NULL WHERE actor_id=$1',
            [b.id]
          );
          await client.query('DELETE FROM staff_work_roles WHERE staff_id=$1', [b.id]);
          await client.query('DELETE FROM staff_assignments WHERE staff_id=$1', [b.id]);
        }
        if (table === 'areas')
          await client.query('DELETE FROM map_features WHERE demo_area_id=$1', [b.id]);
        if (table === 'cabinets')
          await client.query('DELETE FROM cabinet_items WHERE cabinet_id=$1', [b.id]);
        await client.query('DELETE FROM ' + table + ' WHERE id=$1', [b.id]);
      } else {
        if (b.code !== undefined && b.code !== old.rows[0].code)
          throw new HttpError(409, 'Không đổi mã trên bản ghi hiện có.');
        await update(b, client);
      }
    }
    if (table === 'staff' && req.method !== 'DELETE') {
      const duplicate = await client.query(
        `SELECT r.name AS role,a.name AS area
        FROM staff s JOIN ${roleLabels} r ON r.code=s.role
        LEFT JOIN staff_assignments x ON x.staff_id=s.id AND x.ends_at IS NULL
        LEFT JOIN areas a ON a.id=x.area_id
        WHERE s.active AND NOT s.is_example AND s.role IN ('TO_TRUONG','THUONG_TRUC_DAN_SU','CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY')
        GROUP BY r.name,a.id HAVING count(DISTINCT s.id)>1 AND bool_or(s.id=ANY($1::uuid[])) LIMIT 1`,
        [[...ids]]
      );
      if (duplicate.rowCount) {
        const { role, area } = duplicate.rows[0];
        throw new HttpError(
          409,
          (area ? 'Tổ ' + area : 'Phường') +
            ' đã có ' +
            role +
            '. Bỏ tích Đang công tác ở hồ sơ cũ trước khi thay người.'
        );
      }
    }
    if (body.source === 'csv') req.auditTarget += ' · ' + ids.size + ' dòng';
    else if (req.method !== 'DELETE')
      req.auditTarget += ' · ' + (rows[0].name || '') + ' · ' + [...ids][0];
    else if (table !== 'staff') req.auditTarget += ' · ' + body.id;
    await client.query(
      'INSERT INTO activity_log(actor,method,route,status,target) VALUES($1,$2,$3,200,$4)',
      [req.user.username, req.method, req.url.split('?')[0], req.auditTarget]
    );
    await client.query('COMMIT');
    req.auditSaved = true;
    return { message: 'Đã lưu ' + ids.size + ' bản ghi.', id: [...ids][0] };
  } catch (error) {
    await client.query('ROLLBACK');
    const prefix = rows.length > 1 ? 'Dòng dữ liệu ' + line + '. ' : '';
    if (error instanceof HttpError) throw new HttpError(error.status, prefix + error.message);
    if (error.code === '23505') throw new HttpError(409, prefix + 'Trùng mã hoặc số điện thoại.');
    if (error.code === '23503')
      throw new HttpError(409, prefix + 'Dữ liệu đang được sử dụng hoặc liên kết không hợp lệ.');
    throw error;
  } finally {
    client.release();
  }
}
