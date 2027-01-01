export function coordinationSummary(rows) {
  const units = new Set(rows.map((r) => r.partner_id || r.unit_name)).size;
  const completed = rows.filter((r) => r.result?.trim()).length;
  return { units, total: rows.length, completed, pending: rows.length - completed };
}

export function pointOf(row) {
  if (!row || row.latitude == null || row.longitude == null) return null;
  const pair = [row.latitude, row.longitude];
  if (pair.some((n) => typeof n !== 'number' && (typeof n !== 'string' || !n.trim()))) return null;
  const [lat, lng] = pair.map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

export function distanceKm(a, b) {
  if (!a || !b) return null;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
