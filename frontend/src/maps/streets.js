export function streetEmbed(q, zoom) {
  const params = new URLSearchParams({ q, t: 'm', hl: 'vi', output: 'embed' });
  if (zoom) params.set('z', zoom);
  return 'https://www.google.com/maps?' + params;
}

export const streetUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export function streetTiles() {
  return L.tileLayer(streetUrl, {
    referrerPolicy: 'strict-origin-when-cross-origin',
    attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap · ODbL</a>',
    maxZoom: 19,
  });
}
