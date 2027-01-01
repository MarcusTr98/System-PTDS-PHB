import { contest } from '../config/env.js';
import { createHash } from 'node:crypto';
import { readSnapshot } from './repository.js';
export async function reportSnapshot(incident) {
  return assembleReport(await readSnapshot(incident));
}
export function assembleReport({
  coordination,
  hazards,
  needs,
  tasks,
  districts,
  event,
  sites,
  reports,
  citizens,
}) {
  const { as_of, ...incidentRow } = event.rows[0] || {};
  if (contest && as_of) incidentRow.mode = 'dien_tap';
  const data = {
    incident: as_of ? incidentRow : null,
    coordination: coordination?.rows ?? [],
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
      areaId: r.area_id ?? null,
      urgent: 0,
      unresolved: 0,
      response: { count: 0, ms: 0 },
      completion: { count: 0, ms: 0 },
      name: r.area || 'Chưa xác định',
      tickets: 0,
      waiting: 0,
      done: 0,
      safe: 0,
      noLocation: 0,
    };
    group.tickets++;
    if (r.urgent) group.urgent++;
    if (r.status === 'can_ho_tro') {
      if (!r.completed_at) group.unresolved++;
      recordDuration(group.response, r.created_at, r.accepted_at);
      recordDuration(group.completion, r.created_at, r.completed_at);
    }
    if (r.latitude == null || r.longitude == null) group.noLocation++;
    group[r.completed_at ? 'done' : r.status === 'an_toan' ? 'safe' : 'waiting'] += r.people_count;
    groups.set(r.area_id, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.waiting - a.waiting || a.name.localeCompare(b.name, 'vi')
  );
}

function recordDuration(metric, start, end) {
  if (!start || !end) return;
  const elapsed = new Date(end) - new Date(start);
  if (!Number.isFinite(elapsed) || elapsed < 0) return;
  metric.count++;
  metric.ms += elapsed;
}
