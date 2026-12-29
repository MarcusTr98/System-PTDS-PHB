import { createHash } from 'node:crypto';
import { readSnapshot } from './repository.js';
export async function reportSnapshot(incident) {
  return assembleReport(await readSnapshot(incident));
}
export function assembleReport({ hazards, needs, tasks, districts, event, sites, reports, citizens }) {
  const { as_of, ...incidentRow } = event.rows[0] || {};
  const data = {
    incident: as_of ? incidentRow : null,
    hazards: hazards?.rows ?? [],
    needs: needs?.rows ?? [],
    tasks: tasks?.rows ?? [],
    districts: districts?.rows ?? [],
    sites: sites.rows,
    reports: reports.rows,
    citizens: citizens.rows,
    areas: byArea(citizens.rows),
  };
  const revision = createHash('sha256').update(JSON.stringify(data)).digest('hex');
  return { ...data, updatedAt: as_of, revision };
}
function byArea(rows) {
  const groups = new Map();
  for (const r of rows) {
    const group = groups.get(r.area_id) ?? {
      name: r.area || 'Chưa xác định',
      tickets: 0,
      waiting: 0,
      done: 0,
      safe: 0,
      noLocation: 0,
    };
    group.tickets++;
    if (r.latitude == null || r.longitude == null) group.noLocation++;
    group[r.completed_at ? 'done' : r.status === 'an_toan' ? 'safe' : 'waiting'] += r.people_count;
    groups.set(r.area_id, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.waiting - a.waiting || a.name.localeCompare(b.name, 'vi')
  );
}
