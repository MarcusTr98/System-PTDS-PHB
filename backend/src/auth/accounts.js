import { validate } from '../shared/schemas.js';
import { accountChange, profileInput } from './schemas.js';
import { pool } from '../db/database.js';
import { readJson, HttpError } from '../shared/http-errors.js';
import { revoke } from './identity.js';
export async function accounts({ req, path, json, res, read, user }) {
  if (path === '/api/admin/command-profile' && req.method === 'POST') {
    if (!['admin', 'truongban', 'chihuypho'].includes(user.username))
      throw new HttpError(403, 'Chỉ quản trị viên được tạo hồ sơ chỉ huy.');
    const { login, name } = validate(
      profileInput,
      await readJson(req, 1024),
      'Kiểm tra tài khoản và tên chỉ huy.'
    );
    const roles = new Map([
      ['truongban', 'CHI_HUY_TRUONG'],
      ['chihuypho', 'CHI_HUY_PHO'],
    ]);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(775128)');
      const target = await client.query(
        "SELECT id FROM users WHERE username=$1 AND access_group='command' AND staff_id IS NULL FOR UPDATE",
        [login]
      );
      if (!target.rowCount) throw new HttpError(409, 'Tài khoản đã liên kết hồ sơ.');
      const role = roles.get(login);
      if (
        (await client.query('SELECT FROM staff WHERE role=$1 AND active AND NOT is_example', [role]))
          .rowCount
      )
        throw new HttpError(409, 'Đã có hồ sơ cùng chức danh. Hãy đối chiếu trước khi tạo.');
      const {
        rows: [person],
      } = await client.query('INSERT INTO staff(name,role) VALUES($1,$2) RETURNING id', [
        name.trim(),
        role,
      ]);
      // The staff trigger creates an unprovisioned login in this same transaction.
      await client.query(
        "DELETE FROM users WHERE staff_id=$1 AND access_group='staff' AND password_hash IS NULL",
        [person.id]
      );
      await client.query('INSERT INTO staff_work_roles VALUES($1,$2)', [person.id, role]);
      await client.query('UPDATE users SET staff_id=$1,auth_version=auth_version+1 WHERE id=$2', [
        person.id,
        target.rows[0].id,
      ]);
      await client.query(
        "INSERT INTO activity_log(actor,method,route,status,target) VALUES($3,'POST',$1,200,$2)",
        [path, 'Liên kết ' + login + ' · ' + person.id, user.username]
      );
      await client.query('COMMIT');
      req.auditSaved = true;
      return json(res, 200, { id: person.id, relogin: false });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  if (path === '/api/admin/users' && read) {
    const { rows } =
      await pool.query(`SELECT u.id,u.access_group,u.enabled,u.last_login_at,s.name,s.active,
      CASE WHEN u.access_group='command' THEN u.username ELSE s.login_phone END AS login,
      a.name AS area FROM users u LEFT JOIN staff s ON s.id=u.staff_id
      LEFT JOIN LATERAL (SELECT area_id FROM staff_assignments WHERE staff_id=s.id AND ends_at IS NULL
        ORDER BY starts_at DESC LIMIT 1) sa ON true LEFT JOIN areas a ON a.id=sa.area_id
      WHERE u.username<>'thuky' AND s.role IS DISTINCT FROM 'THU_KY' ORDER BY (u.username='admin') DESC,u.access_group,a.code,s.name`);
    return json(res, 200, { rows });
  }
  if (path === '/api/admin/users' && req.method === 'PATCH') {
    const { id, enabled } = validate(accountChange, await readJson(req), 'Kiểm tra tài khoản.');
    const result = await pool.query(
      "UPDATE users SET enabled=$2,auth_version=auth_version+1,activation_until=CASE WHEN NOT $2 AND activation_until IS NOT NULL THEN '-infinity'::timestamptz ELSE activation_until END WHERE id::text=$1 AND access_group='staff'",
      [id, enabled]
    );
    if (!result.rowCount) throw new HttpError(409, 'Chỉ được khóa hoặc mở tài khoản cán bộ.');
    if (!enabled) await pool.query('DELETE FROM push_devices WHERE user_id=$1', [id]);
    req.auditTarget = (enabled ? 'Mở khóa' : 'Khóa') + ' tài khoản · ' + id;
    if (!enabled) await revoke(id);
    return json(res, 200, { enabled });
  }
  return false;
}
