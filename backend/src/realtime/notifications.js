import { contest } from '../config/env.js';
import { validate } from '../shared/schemas.js';
import { pool, preview } from '../db/database.js';
import { HttpError } from '../shared/http-errors.js';
import { z } from 'zod';
import { limit, hashCode } from './request.js';
import * as webpush from 'web-push';
let keys;
export async function vapid() {
  if (keys) return keys;
  const pair = webpush.generateVAPIDKeys();
  await pool.query('INSERT INTO push_keys VALUES(true,$1,$2) ON CONFLICT DO NOTHING', [
    pair.publicKey,
    pair.privateKey,
  ]);
  keys = (await pool.query('SELECT * FROM push_keys')).rows[0];
  return keys;
}
async function notifyHelp(id, delivered, urgent, sendNotification, token) {
  const devices = await pool.query(
    `SELECT d.subscription,r.incident_id IS NULL AS duty FROM push_devices d JOIN users u ON u.id=d.user_id
    LEFT JOIN staff s ON s.id=u.staff_id JOIN citizen_status_reports r ON r.id=$1
    WHERE r.status='can_ho_tro' AND ((r.incident_id IS NULL AND u.access_group='command') OR EXISTS(SELECT FROM incidents i WHERE i.id=r.incident_id AND i.status='dang_dien_ra' AND i.mode='thuc'))
    AND r.accepted_at IS NULL AND r.completed_at IS NULL AND u.enabled AND (u.staff_id IS NULL OR (s.active AND NOT s.is_example)) AND (u.access_group='command' OR u.password_hash IS NOT NULL) AND
    (u.access_group='command' OR r.area_id=(SELECT area_id FROM staff_assignments
    WHERE staff_id=s.id AND starts_at<=now() AND (ends_at IS NULL OR ends_at>now()) ORDER BY starts_at DESC LIMIT 1))`,
    [id]
  );
  if (!devices.rowCount) return;
  const k = await vapid();
  await Promise.allSettled(
    devices.rows.map(async ({ subscription, duty }) => {
      const key = hashCode(subscription.endpoint);
      if (delivered.includes(key)) return;
      try {
        await sendNotification(
          subscription,
          JSON.stringify({
            id,
            urgent,
            ...(duty ? { duty: true, token } : {}),
            exercise: !!preview || process.env.NODE_ENV !== 'production',
          }),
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
          'UPDATE help_jobs SET sent_at=coalesce(sent_at,now()), delivered=array_append(delivered,$2) WHERE report_id=$1 AND ack_token=$3',
          [id, key, token]
        );
      } catch (e) {
        if ([404, 410].includes(e.statusCode))
          await pool.query('DELETE FROM push_devices WHERE endpoint=$1', [subscription.endpoint]);
        else console.warn('Không gửi được thông báo nền', e.statusCode || 'offline');
      }
    })
  );
}
export async function push(req, path, b, send) {
  if (path === '/api/push-confirm') {
    limit(req, 'push-confirm', 300);
    const receipt = validate(
      z.object({ id: z.uuid(), token: z.uuid() }),
      b,
      'Mã xác nhận không hợp lệ.'
    );
    await pool.query(
      'UPDATE help_jobs SET confirmed_at=now(),push_failed=false WHERE report_id=$1 AND ack_token=$2 AND confirmed_at IS NULL',
      [receipt.id, receipt.token]
    );
    return send(true);
  }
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
    validate(
      z.object({
        keys: z.object({
          p256dh: z.string().regex(/^[\w-]{87}$/),
          auth: z.string().regex(/^[\w-]{22}$/),
        }),
      }),
      b,
      'Đăng ký không hợp lệ.'
    );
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
export async function markRead(req, b, send) {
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
// Claim a short lease before network I/O. A crashed worker leaves the job retryable.
export async function dispatchHelp(sendNotification = webpush.sendNotification) {
  if (contest) return null;
  await pool.query(`DELETE FROM help_jobs j USING citizen_status_reports r LEFT JOIN incidents i ON i.id=r.incident_id
    WHERE r.id=j.report_id AND
    (r.accepted_at IS NOT NULL OR r.completed_at IS NOT NULL OR r.status<>'can_ho_tro'
      OR i.status<>'dang_dien_ra' OR i.mode<>'thuc')`);
  const jobs = await pool.query(`WITH batch AS (
    SELECT j.report_id,r.urgent,r.incident_id IS NULL AS duty FROM help_jobs j JOIN citizen_status_reports r ON r.id=j.report_id
    WHERE due<=now() ORDER BY r.urgent DESC,due LIMIT 10 FOR UPDATE OF j SKIP LOCKED)
    UPDATE help_jobs j SET attempts=attempts+1,due=now()+interval '1 minute'
    FROM batch WHERE batch.report_id=j.report_id RETURNING j.*,batch.urgent,batch.duty`);
  await Promise.all(
    jobs.rows.map(async (job) => {
      const { report_id: id, attempts } = job;
      const remind = attempts === (job.urgent ? 3 : 4) || (job.duty && attempts >= 5);
      let token = job.ack_token;
      if (remind) {
        const reset = await pool.query(
          "UPDATE help_jobs SET delivered='{}',confirmed_at=NULL,sent_at=NULL,ack_token=gen_random_uuid() WHERE report_id=$1 AND attempts=$2 RETURNING ack_token",
          [id, attempts]
        );
        if (!reset.rowCount) return;
        token = reset.rows[0].ack_token;
      }
      await notifyHelp(id, remind ? [] : job.delivered, job.urgent, sendNotification, token);
      await pool.query(
        `UPDATE help_jobs SET push_failed=cardinality(delivered)=0,due=now()+make_interval(secs=>$3)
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
  if (contest) return;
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
