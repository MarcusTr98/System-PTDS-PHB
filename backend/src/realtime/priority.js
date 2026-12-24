import { validate } from '../shared/schemas.js';
import { logQuery } from '../operations/schemas.js';
import { source } from '../auth/source.js';
import * as webpush from 'web-push';
import { createHash, randomBytes } from 'node:crypto';
import { pool, preview } from '../db/database.js';
import { HttpError, readJson } from '../shared/http-errors.js';
import { withIncidentTransaction } from '../db/incident-transaction.js';

export const hashCode = (code) => createHash('sha256').update(code).digest('hex');
const limits = new Map();
export function limit(req, kind, max) {
  const now = Date.now();
  for (const [key, v] of limits) if (v.until < now) limits.delete(key);
  const key = kind + source(req);
  if (!limits.has(key)) limits.set(key, { until: now + 60000, n: 0 });
  if (++limits.get(key).n > max) throw new HttpError(429, 'Quá nhiều lần gửi. Vui lòng chờ một phút.');
}
function guestName(req) {
  const id = req.headers.cookie?.match(/(?:^|;\s*)hb_visit=([a-f0-9]{12})(?:;|$)/)?.[1];
  return id ? 'Khách #' + id : 'Khách';
}
export function audit(req, res, path) {
  if (
    !path.startsWith('/api/') ||
    req.method === 'GET' ||
    ['/api/visit', '/api/da-doc', '/api/push'].includes(path)
  )
    return;
  res.once('finish', () => {
    if (req.auditSaved) return;
    const actor =
      req.user?.access_group === 'staff' ? req.user.name : req.user?.username || guestName(req);
    pool
      .query('INSERT INTO activity_log(actor,method,route,status,target) VALUES($1,$2,$3,$4,$5)', [
        actor,
        req.method,
        path.slice(0, 180),
        res.statusCode,
        req.auditTarget || null,
      ])
      .catch(() => console.error('Không ghi được nhật ký thao tác.'));
  });
}
let keys;
async function vapid() {
  if (keys) return keys;
  const pair = webpush.generateVAPIDKeys();
  await pool.query('INSERT INTO push_keys VALUES(true,$1,$2) ON CONFLICT DO NOTHING', [
    pair.publicKey,
    pair.privateKey,
  ]);
  keys = (await pool.query('SELECT * FROM push_keys')).rows[0];
  return keys;
}
async function notifyHelp(id, delivered, urgent, sendNotification) {
  const devices = await pool.query(
    `SELECT d.subscription FROM push_devices d JOIN users u ON u.id=d.user_id
    LEFT JOIN staff s ON s.id=u.staff_id JOIN citizen_status_reports r ON r.id=$1
    WHERE r.status='can_ho_tro' AND EXISTS(SELECT FROM incidents i WHERE i.id=r.incident_id AND i.status='dang_dien_ra' AND i.mode='thuc')
    AND r.accepted_at IS NULL AND r.completed_at IS NULL AND u.enabled AND (u.staff_id IS NULL OR (s.active AND NOT s.is_example)) AND (u.access_group='command' OR u.password_hash IS NOT NULL) AND
    (u.access_group='command' OR r.area_id=(SELECT area_id FROM staff_assignments
    WHERE staff_id=s.id AND starts_at<=now() AND (ends_at IS NULL OR ends_at>now()) ORDER BY starts_at DESC LIMIT 1))`,
    [id]
  );
  if (!devices.rowCount) return;
  const k = await vapid();
  await Promise.allSettled(
    devices.rows.map(async ({ subscription }) => {
      const key = hashCode(subscription.endpoint);
      if (delivered.includes(key)) return;
      try {
        await sendNotification(
          subscription,
          JSON.stringify({ id, urgent, exercise: !!preview || process.env.NODE_ENV !== 'production' }),
          {
            TTL: 300,
            urgency: 'high',
            timeout: 8000,
            vapidDetails: {
              subject: process.env.VAPID_SUBJECT || 'mailto:admin@example.org',
              publicKey: k.public_key,
              privateKey: k.private_key,
            },
          }
        );
        await pool.query(
          'UPDATE help_jobs SET delivered=array_append(delivered,$2) WHERE report_id=$1',
          [id, key]
        );
      } catch (e) {
        if ([404, 410].includes(e.statusCode))
          await pool.query('DELETE FROM push_devices WHERE endpoint=$1', [subscription.endpoint]);
        else console.warn('Không gửi được thông báo nền', e.statusCode || 'offline');
      }
    })
  );
}
export async function priority(req, path, json, res) {
  const send = (data) => json(res, 200, { data });
  if (req.method === 'GET' && path === '/api/nhat-ky') {
    const q = new URL(req.url, 'http://localhost').searchParams;
    const before = q.get('before'),
      term = (q.get('q') || '').trim(),
      kind = q.get('kind') || '';
    validate(logQuery, { before, term, kind }, 'Kiểm tra bộ lọc nhật ký.');
    const result = await pool.query(
      `WITH entries AS (
      SELECT *,CASE
        WHEN route='/api/visit' THEN 'visit'
        WHEN route IN ('/api/admin/login','/api/admin/phone','/api/admin/logout') THEN 'login'
        WHEN route='/api/xuat-csv' THEN 'export'
        WHEN target LIKE 'Nhập CSV%' THEN 'import'
        WHEN method='DELETE' THEN 'delete'
        WHEN route LIKE '/api/dieu-hanh/lenh/%' OR route LIKE '/api/dieu-hanh/cau-cuu/%' THEN 'update'
        WHEN route='/api/dieu-hanh/phieu-tu-tin' THEN 'create'
        WHEN method IN ('PATCH','PUT') OR route IN ('/api/admin/pin','/api/admin/my-pin','/api/nhan-tin','/api/duyet') THEN 'update'
        WHEN route IN ('/api/admin/catalog','/api/dieu-hanh/can-bo','/api/dieu-hanh/lenh','/api/dieu-hanh/cau-cuu','/api/cong-dan/trang-thai','/api/thong-bao-cong-khai','/api/nguy-co','/api/danh-muc/diem','/api/danh-muc/doi') THEN 'create'
        ELSE 'other' END AS kind FROM activity_log
        WHERE route NOT IN ('/api/push','/api/da-doc') AND ($1::bigint IS NULL OR id<$1))
      SELECT * FROM entries WHERE strpos(lower(concat_ws(' ',actor,method,route,target,status)),lower($2))>0
      AND ($3='' OR ($3='error' AND status>=400) OR ($3='business' AND kind<>'visit') OR kind=$3 OR ($3='csv' AND kind IN ('import','export')))
      ORDER BY id DESC LIMIT 51`,
      [before || null, term, kind]
    );
    return json(res, 200, { data: result.rows.slice(0, 50), more: result.rowCount > 50 });
  }
  if (req.method === 'GET' && path === '/api/push') return send((await vapid()).public_key);
  if (req.method !== 'POST') throw new HttpError(405, 'Sai phương thức.');
  const b = await readJson(req, 5000);
  if (path === '/api/visit') {
    limit(req, 'visit', 180);
    const names = {
      public: 'Cổng thông tin',
      login: 'Đăng nhập',
      map: 'Bản đồ',
      overview: 'Tổng quan',
      rescue: 'Cầu cứu',
      orders: 'Lệnh điều hành',
      areas: 'Tổ dân phố',
      sites: 'Điểm sơ tán',
      cabinets: 'Tủ cứu hộ tại cầu',
      reports: 'Báo cáo',
      staff: 'Cán bộ',
      workspaces: 'Hồ sơ cá nhân',
      system: 'Nhật ký và sao lưu',
    };
    if (
      typeof b.page !== 'string' ||
      !Object.hasOwn(names, b.page) ||
      (!req.user && !['public', 'login', 'map'].includes(b.page))
    )
      throw new HttpError(400, 'Trang không hợp lệ.');
    let actor =
      req.user?.access_group === 'staff' ? req.user.name : req.user?.username || guestName(req);
    if (actor === 'Khách') {
      const id = randomBytes(6).toString('hex');
      res.appendHeader(
        'Set-Cookie',
        'hb_visit=' +
          id +
          '; Path=/; SameSite=Strict; HttpOnly' +
          (req.socket.encrypted || process.env.APP_PUBLIC_URL?.startsWith('https://') ? '; Secure' : '')
      );
      actor += ' #' + id;
    }
    await pool.query(
      "INSERT INTO activity_log(actor,method,route,status,target) VALUES($1,'VIEW','/api/visit',200,$2)",
      [actor, names[b.page]]
    );
    return send(true);
  }
  if (path === '/api/xuat-csv') {
    limit(req, 'export', 60);
    if (b.type === 'staff' && req.user?.username !== 'admin')
      throw new HttpError(403, 'Chỉ quản trị viên được xuất danh sách cán bộ.');
    if (
      req.user?.access_group !== 'command' &&
      !['sites', 'areas', 'map_features', 'cabinets', 'public_notices', 'notifications'].includes(b.type)
    )
      throw new HttpError(403, 'Không có quyền xuất danh mục này.');
    const types = {
      staff: 'Cán bộ',
      sites: 'Điểm sơ tán',
      areas: 'Tổ dân phố',
      teams: 'Đội',
      cabinets: 'Tủ cứu hộ',
      public_notices: 'Thông báo công khai',
      map_features: 'Bản đồ',
      reports: 'Báo cáo',
      rescue: 'Cầu cứu',
      orders: 'Lệnh',
      notifications: 'Thông báo',
    };
    if (
      typeof b.type !== 'string' ||
      !Object.hasOwn(types, b.type) ||
      !Number.isSafeInteger(b.rows) ||
      b.rows < 0 ||
      (b.type === 'reports' && !/^[0-9a-f-]{36}$/i.test(b.incident || ''))
    )
      throw new HttpError(400, 'Kiểm tra loại tệp.');
    req.auditTarget =
      'Xuất CSV · ' +
      types[b.type] +
      ' · ' +
      b.rows +
      ' dòng' +
      (b.type === 'reports' ? ' · ' + b.incident : '');
    return send(true);
  }
  if (path === '/api/push') {
    let url;
    try {
      url = new URL(b.endpoint);
    } catch {}
    if (
      !url ||
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(
        url.hostname
      )
    )
      throw new HttpError(400, 'Dịch vụ thông báo chưa được hỗ trợ.');
    if (b.check === true) {
      const registration = await pool.query(
        'SELECT registered_at FROM push_devices WHERE endpoint=$1 AND user_id=$2',
        [b.endpoint, req.user.id]
      );
      return send({ registered: registration.rowCount === 1 });
    }
    if (b.remove)
      await pool.query('DELETE FROM push_devices WHERE endpoint=$1 AND user_id=$2', [
        b.endpoint,
        req.user.id,
      ]);
    else {
      if (!/^[\w-]{87}$/.test(b.keys?.p256dh) || !/^[\w-]{22}$/.test(b.keys?.auth))
        throw new HttpError(400, 'Đăng ký không hợp lệ.');
      await pool.query(
        `WITH linked AS (
          UPDATE login_sessions SET state=jsonb_set(state,'{push}',to_jsonb($1::text))
          WHERE account_id=$2 AND state->>'device'=$4 RETURNING account_id
        ) INSERT INTO push_devices(endpoint,user_id,subscription) SELECT $1,account_id,$3 FROM linked
        ON CONFLICT(endpoint) DO UPDATE SET user_id=$2,subscription=$3,registered_at=now()`,
        [b.endpoint, req.user.id, b, req.device]
      );
    }
    return send(true);
  }
  if (path === '/api/da-doc') {
    const read = await pool.query(
      `INSERT INTO report_reads(user_id,report_id)
      SELECT $1,r.id FROM citizen_status_reports r JOIN incidents i ON i.id=r.incident_id
      WHERE r.id::text=$2 AND ($3 OR r.area_id=$4) AND i.mode='thuc' AND i.status='dang_dien_ra'
      ON CONFLICT(user_id,report_id) DO UPDATE SET read_at=report_reads.read_at`,
      [req.user.id, b.id, req.user.access_group === 'command', req.user.area_id]
    );
    if (!read.rowCount) throw new HttpError(404, 'Tin không còn hoạt động hoặc ngoài địa bàn.');
    return send(true);
  }
  limit(req, 'lookup', 30);
  if (typeof b.code !== 'string' || !/^[a-f0-9-]{36}$/i.test(b.code))
    throw new HttpError(400, 'Kiểm tra mã tra cứu.');
  const row = (
    await pool.query(
      `SELECT r.id,r.incident_id,r.status,r.people_count,r.created_at,r.updated_at,r.accepted_at,r.completed_at,
    coalesce(i.name,'Hàng chờ trực ban') AS name,i.status='dang_dien_ra' AS active FROM citizen_status_reports r LEFT JOIN incidents i ON i.id=r.incident_id
    WHERE receipt_hash=$1`,
      [hashCode(b.code)]
    )
  ).rows[0];
  if (!row) throw new HttpError(404, 'Không tìm thấy mã tra cứu.');
  req.auditTarget = row.id;
  if (b.status) {
    if (
      !['an_toan', 'can_ho_tro'].includes(b.status) ||
      !Number.isInteger(b.count) ||
      b.count < 1 ||
      b.count > 1000
    )
      throw new HttpError(400, 'Kiểm tra số người và tình trạng.');
    const changed = await withIncidentTransaction(pool, row.incident_id, async (c) => {
      const result = await c.query(
        `UPDATE citizen_status_reports
      SET status=$2,urgent=urgent AND $2='can_ho_tro',people_count=$3,updated_at=now() WHERE id=$1 AND completed_at IS NULL AND accepted_at IS NULL
      AND (status<>$2 OR people_count<>$3) RETURNING status,people_count,updated_at`,
        [row.id, b.status, b.count]
      );
      if (result.rowCount) {
        await c.query('DELETE FROM help_jobs WHERE report_id=$1', [row.id]);
        if (b.status === 'can_ho_tro') {
          await c.query('DELETE FROM report_reads WHERE report_id=$1', [row.id]);
          await c.query('INSERT INTO help_jobs(report_id) VALUES($1)', [row.id]);
        }
      }
      return result;
    });
    if (!changed.rowCount)
      throw new HttpError(409, 'Tin đã tiếp nhận hoặc nội dung không đổi. Tra cứu lại.');
    Object.assign(row, changed.rows[0]);
    if (row.status === 'can_ho_tro') wakeHelp();
  }
  const { id, incident_id, ...result } = row;
  return send(result);
}

// Claim a short lease before network I/O. A crashed worker leaves the job retryable.
export async function dispatchHelp(sendNotification = webpush.sendNotification) {
  await pool.query(`DELETE FROM help_jobs j USING citizen_status_reports r, incidents i
    WHERE r.id=j.report_id AND i.id=r.incident_id AND
    (r.accepted_at IS NOT NULL OR r.completed_at IS NOT NULL OR r.status<>'can_ho_tro'
      OR i.status<>'dang_dien_ra' OR i.mode<>'thuc')`);
  const jobs = await pool.query(`WITH batch AS (
    SELECT j.report_id,r.urgent FROM help_jobs j JOIN citizen_status_reports r ON r.id=j.report_id
    WHERE due<=now() ORDER BY r.urgent DESC,due LIMIT 10 FOR UPDATE OF j SKIP LOCKED)
    UPDATE help_jobs j SET attempts=attempts+1,due=now()+interval '1 minute'
    FROM batch WHERE batch.report_id=j.report_id RETURNING j.*,batch.urgent`);
  await Promise.all(
    jobs.rows.map(async (job) => {
      const { report_id: id, attempts } = job;
      const remind = attempts === (job.urgent ? 3 : 4);
      if (remind)
        await pool.query("UPDATE help_jobs SET delivered='{}' WHERE report_id=$1 AND attempts=$2", [
          id,
          attempts,
        ]);
      await notifyHelp(id, remind ? [] : job.delivered, job.urgent, sendNotification);
      await pool.query(
        `UPDATE help_jobs SET due=now()+make_interval(secs=>$3)
      WHERE report_id=$1 AND attempts=$2`,
        [id, attempts, [0, 20, 40, 120, 300][attempts] || 900]
      );
    })
  );
  const {
    rows: [next],
  } = await pool.query('SELECT extract(epoch FROM (min(due)-now()))*1000 AS delay FROM help_jobs');
  return next.delay === null ? null : Math.max(100, Number(next.delay));
}

// A committed report wakes this process. On restart, recover all outstanding leases.
// With an empty queue there is no periodic SQL keeping a serverless database awake.
let timer,
  running = false,
  again = false;
export function wakeHelp() {
  if (running) {
    again = true;
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(runHelp, 0).unref();
}
async function runHelp() {
  running = true;
  let delay;
  try {
    delay = await dispatchHelp();
  } catch (error) {
    console.error('Lỗi hàng đợi thông báo. Sẽ thử lại.', error.code || error.name);
    delay = 15000;
  } finally {
    running = false;
    if (again) {
      again = false;
      wakeHelp();
    } else if (delay !== null) timer = setTimeout(runHelp, Math.min(delay, 900000)).unref();
  }
}
