// Read-only checks against the original local directory and both isolated rehearsals.
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import assert from 'node:assert/strict';
import pg from 'pg';
import { contestDatabase } from '../backend/src/config/contest.js';
const url = new URL(parseEnv(readFileSync('.env.contest.local', 'utf8')).DATABASE_URL);
const scenarios = parseEnv(readFileSync('.env.scenarios.local', 'utf8'));
assert.notEqual(scenarios.flood, scenarios.fire);
for (const key of ['original', 'flood', 'fire']) {
  if (key !== 'original') {
    assert.match(scenarios[key], /^hb_replay_[a-f0-9]{32}_demo$/);
    url.pathname = '/' + scenarios[key];
  }
  const expected = contestDatabase({ ...process.env, HB_CONTEST: '1', DATABASE_URL: url.href });
  const db = new pg.Client({ connectionString: url.href });
  await db.connect();
  const read = async (sql, params = []) => (await db.query(sql, params)).rows;
  try {
    await db.query('BEGIN READ ONLY');
    assert.equal((await read('SELECT current_database() name'))[0].name, expected);
    const [base] = await read(`SELECT
 (SELECT count(*)::int FROM staff WHERE active) staff,
 (SELECT count(*)::int FROM areas) areas,
 (SELECT array_agg(capacity ORDER BY capacity) FROM sites) sites,
 (SELECT count(*)::int FROM partners WHERE NOT archived AND details @> '{"published":true}') published,
 (SELECT count(*)::int FROM partners WHERE NOT archived AND details @> '{"published":true,"publishPoint":true}') pins,
 (SELECT count(*)::int FROM incidents WHERE name NOT LIKE '[Giả định]%· Hồng Bàng') incidents,
 (SELECT count(*)::int FROM orders WHERE summary NOT LIKE '[Giả định]%Dự kiến%') orders,
 (SELECT count(*)::int FROM citizen_status_reports WHERE request_id NOT LIKE 'scenario-%') reports`);
    assert.deepEqual(base, {
      staff: 79,
      areas: 38,
      sites: [600, 700, 900, 1000],
      published: 14,
      pins: 3,
      incidents: 2,
      orders: 7,
      reports: 9,
    });
    if (key === 'original') {
      console.log(key, base);
      continue;
    }
    const events = await read(
      "SELECT id,name FROM incidents WHERE status='dang_dien_ra' AND mode='thuc'"
    );
    assert.equal(events.length, 1);
    const flood = key === 'flood';
    assert.equal(
      events[0].name,
      flood ? '[Giả định] Ngập lụt · Hồng Bàng' : '[Giả định] Cháy nổ · Hồng Bàng'
    );
    const id = [events[0].id];
    const [r] = await read(
      `SELECT count(*)::int n,count(distinct area_id)::int areas,
 count(*) filter(where status='can_ho_tro')::int help,count(*) filter(where urgent)::int urgent,
 sum(people_count)::int people, bool_and(details like '[Giả định]%' AND landmark like '[Giả định]%' AND completed_at IS NULL) labelled
 FROM citizen_status_reports WHERE incident_id=$1`,
      id
    );
    assert.deepEqual(r, {
      n: flood ? 20 : 5,
      areas: flood ? 5 : 1,
      help: flood ? 6 : 3,
      urgent: 2,
      people: flood ? 120 : 25,
      labelled: true,
    });
    const [o] = await read(
      `SELECT count(*)::int n,bool_and(status='nhap' AND published_at IS NULL AND title LIKE '[Giả định]%' AND summary LIKE '[Giả định]%') draft FROM orders WHERE incident_id=$1`,
      id
    );
    assert.deepEqual(o, { n: flood ? 3 : 2, draft: true });
    const [resources] = await read(
      `SELECT count(*)::int units,sum((details->>'personnel')::int)::int people FROM partners WHERE name LIKE '[Giả định]%' AND details->>'equipment' LIKE '[Giả định]%' AND details->>'vehicles' LIKE '[Giả định]%' AND details->>'published'='false'`
    );
    assert.deepEqual(resources, { units: flood ? 3 : 4, people: flood ? 45 : 30 });
    assert.equal(
      (await read("SELECT id FROM teams WHERE name LIKE '[Giả định]%'")).length,
      resources.units
    );
    assert.equal(
      (
        await read(
          "SELECT id FROM field_hazards WHERE incident_id=$1 AND note LIKE '[Giả định]%' AND approved IS NULL",
          id
        )
      ).length,
      flood ? 8 : 1
    );
    for (const table of ['shelter_visits', 'partner_requests', 'report_versions'])
      assert.equal((await read('SELECT id FROM ' + table + ' WHERE incident_id=$1', id)).length, 0);
    console.log(key, r, o, resources);
  } finally {
    await db.query('ROLLBACK');
    await db.end();
  }
}
