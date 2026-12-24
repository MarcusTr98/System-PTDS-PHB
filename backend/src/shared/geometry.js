const point = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every(Number.isFinite) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 90;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function intersects(a, b, c, d) {
  for (const k of [0, 1])
    if (Math.max(a[k], b[k]) < Math.min(c[k], d[k]) || Math.max(c[k], d[k]) < Math.min(a[k], b[k]))
      return false;
  return cross(a, b, c) * cross(a, b, d) <= 0 && cross(c, d, a) * cross(c, d, b) <= 0;
}
export function validGeometry(g) {
  const p = g?.coordinates;
  if (!Array.isArray(p)) return false;
  if (g.type === 'Point')
    return (
      point(p) &&
      (g.radius == null || (Number.isInteger(g.radius) && g.radius >= 10 && g.radius <= 50000))
    );
  if (g.type === 'LineString') return p.length >= 2 && p.length <= 1000 && p.every(point);
  if (g.type !== 'Polygon' || p.length !== 1 || !Array.isArray(p[0])) return false;
  const v = p[0],
    n = v.length - 1;
  if (n < 3 || n > 200 || !v.every(point) || !same(v[0], v[n])) return false;
  for (let i = 0; i < n; i++) {
    if (!cross(v[i], v[i + 1], v[(i + 2) % n])) return false;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (intersects(v[i], v[i + 1], v[j], v[j + 1])) return false;
    }
  }
  return true;
}
