import { h, render } from 'vue';
import { Scan } from 'lucide-vue-next';
import { streetTiles, streetUrl } from './streets.js';
import { display } from '../composables/useDisplay.js';
import { el } from '../services/api.js';
export function mapSymbol(symbol, color = '#176b62') {
  const shapes = {
    office:
      '<path d="M1 11 12 1l11 10-2 2-2-2v11H5V11l-2 2Z" stroke-linejoin="round"/><path fill="white" stroke="none" d="M10 15h4v7h-4zM7 11h3v3H7zm7 0h3v3h-3z"/>',
    sites:
      '<path d="M1 11 12 1l11 10-2 2-1-1v10H4V12l-1 1z" stroke-linejoin="round"/><path d="M9 22v-8h6v8" fill="white"/>',
    cabinets:
      '<path d="M4 2h5l3 6 3-6h5l-1 6 3 4-2 10H4L2 12l3-4z" stroke-linejoin="round"/><path d="M12 8v14M4 13h16M4 17h16" fill="none" stroke-width="1.8"/>',
    pin: '<path d="M12 22s8-8 8-14a8 8 0 1 0-16 0c0 6 8 14 8 14z"/><circle cx="12" cy="8" r="2.5" fill="white" stroke="none"/>',
    person: '<circle cx="12" cy="5" r="4"/><path d="M4 21v-4a8 8 0 0 1 16 0v4z"/>',
    fire: '<path d="M10 1c1 6-7 8-7 14a9 9 0 0 0 18 0c0-4-2-7-4-9 0 3-1 4-2 5C16 6 13 3 10 1Z"/><path fill="white" stroke="none" d="M12 12c0 2-4 4-4 6a4 4 0 0 0 8 0c0-2-2-4-4-6Z"/>',
    flood: '<path d="M12 1Q-5 22 12 23Q29 22 12 1Z"/><path d="M6 15Q9 12 12 15T18 15" fill="none"/>',
    tree: '<path d="M12 1 3 12h4L1 19h9v4h4v-4h9l-6-7h4Z"/>',
    slide:
      '<path d="M1 22V3h6l5 9 10 10Z"/><circle cx="16" cy="7" r="4"/><circle cx="21" cy="13" r="3"/>',
    flag: '<path d="M5 22V3h2v1c5-4 8 4 14 0v12c-6 4-9-4-14 0v6z"/>',
  };
  return L.divIcon({
    className: symbol === 'office' ? 'map-symbol office-marker' : 'map-symbol',
    iconSize: symbol === 'office' ? [44, 44] : [32, 32],
    iconAnchor: symbol === 'office' ? [22, 41] : [16, 28],
    html:
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="' +
      color +
      '" stroke="white" stroke-width="1.5">' +
      (shapes[symbol] || shapes.pin) +
      '</svg>',
  });
}

const defaults = new WeakMap();
export function setDefaultBounds(target, bounds) {
  defaults.set(target, bounds);
}
export function addViewReset(target, reset) {
  const center = target.getCenter(),
    zoom = target.getZoom();
  const control = L.control({ position: 'topright' });
  control.onAdd = () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-reset-view';
    button.dataset.tone = 'secondary';
    button.title = 'Về khung chuẩn';
    render(h(Scan, { size: 18, 'aria-hidden': true }), button);
    button.append('Về khung chuẩn');
    L.DomEvent.disableClickPropagation(button);
    L.DomEvent.disableScrollPropagation(button);
    button.onclick = () => {
      target.stop();
      target.invalidateSize({ pan: false });
      if (reset) return reset();
      const bounds = defaults.get(target);
      if (bounds?.isValid())
        target.fitBounds(bounds, { padding: [24, 24], maxZoom: 16, animate: false });
      else target.setView(center, zoom, { animate: false });
    };
    return button;
  };
  control.addTo(target);
}
export let map;
export const layers = Object.fromEntries(['areas', 'sites', 'cabinets'].map((k) => [k, markerGroup(k)]));
const installers = new Set();
export function onMapReady(install) {
  installers.add(install);
  if (map) install(map);
  return () => installers.delete(install);
}
export function mapLayer(layer, enabled = () => true, signal) {
  const remove = onMapReady((instance) => {
    if (enabled()) layer.addTo(instance);
  });
  signal?.addEventListener('abort', remove, { once: true });
  return layer;
}
export function updateMapGroup() {
  if (!map) return;
  for (const key of Object.keys(layers)) {
    const visible = el('layer-' + key).checked;
    if (visible) layers[key].addTo(map);
    else map.removeLayer(layers[key]);
  }
}
export function markerGroup(type) {
  return new L.MarkerClusterGroup({
    maxClusterRadius: 40,
    showCoverageOnHover: false,
    animate: false,
    iconCreateFunction: (cluster) =>
      L.divIcon({
        className: 'pin-cluster cluster-' + type,
        iconSize: [36, 36],
        html: '<b>' + cluster.getChildCount() + '</b>',
      }),
  });
}
export function mountMap(host) {
  const controller = new AbortController();
  const { signal } = controller;
  const listen = (target, event, handler) => target.addEventListener(event, handler, { signal });
  display.tileWarning = '';

  map = L.map(host, { maxZoom: 19, zoomControl: false, zoomAnimation: false }).setView(
    [20.86, 106.68],
    11
  );
  L.control
    .zoom({ zoomInTitle: 'Phóng to', zoomOutTitle: 'Thu nhỏ', zoomInText: '+', zoomOutText: '−' })
    .addTo(map);
  const tiles = streetTiles();
  const imagery =
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  const osmCredit = tiles.options.attribution;
  const imageryCredit =
    '<a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9">Esri World Imagery · Maxar, Earthstar Geographics, GIS User Community</a>';
  const baseControl = L.control({ position: 'topleft' });
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.dataset.tone = 'secondary';
  toggle.textContent = 'Vệ tinh';
  toggle.title = 'Đổi nền bản đồ · ảnh tham khảo, không theo thời gian thực';
  const labels = L.tileLayer(
    'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 19, maxNativeZoom: 16, attribution: 'Esri · HERE · Garmin', zIndex: 3 }
  );
  tiles.on('remove', () => labels.remove());
  let satellite = false;
  tiles.on('add', () => {
    if (satellite) labels.addTo(map);
  });
  function selectBase(next) {
    satellite = next;
    toggle.textContent = next ? 'Đường phố' : 'Vệ tinh';
    tiles.remove();
    tiles.options.attribution = next ? imageryCredit : osmCredit;
    tiles.setUrl(next ? imagery : streetUrl, true);
    if (navigator.onLine) {
      clearRoads();
      display.tileWarning = '';
      tiles.addTo(map);
    }
  }
  baseControl.onAdd = () => {
    L.DomEvent.disableClickPropagation(toggle);
    return toggle;
  };
  baseControl.addTo(map);
  listen(toggle, 'click', () => selectBase(!satellite));
  const missing = 'Nền bản đồ tải chậm hoặc thiếu một số vùng.';
  let tileTimer,
    failed = false,
    roads;
  async function offlineRoads() {
    clearTimeout(tileTimer);
    tiles.remove();
    if (roads) return;
    display.tileWarning = missing;
    const { default: lines } = await import('virtual:roads');
    if (signal.aborted || roads || (!failed && navigator.onLine)) return;
    roads = drawRoads(map, lines);
    display.tileWarning = 'Bản đồ đường ngoại tuyến · 28/07/2026 · Chỉ để tham khảo';
  }
  function clearRoads() {
    failed = false;
    if (roads)
      map.attributionControl.removeAttribution(
        '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap · ODbL</a>'
      );
    roads?.remove();
    roads = null;
  }
  listen(window, 'offline', () => {
    failed = true;
    void offlineRoads();
  });
  if (!navigator.onLine) {
    failed = true;
    void offlineRoads();
  }
  let errors = 0;
  tiles
    .on('loading', () => {
      errors = 0;
      clearTimeout(tileTimer);
      tileTimer = setTimeout(() => {
        display.tileWarning = missing;
      }, 8000);
    })
    .on('tileerror', () => {
      errors++;
    })
    .on('load', () => {
      clearTimeout(tileTimer);
      if (!map.hasLayer(tiles)) return;
      if (
        errors &&
        !Array.from(tiles.getContainer().querySelectorAll('img')).some((img) => img.naturalWidth > 0)
      ) {
        // Leaflet still reads the map after firing load. Detach only once it returns.
        queueMicrotask(() => {
          if (signal.aborted || !map.hasLayer(tiles) || tiles.isLoading()) return;
          if (satellite) {
            selectBase(false);
            display.tileWarning = 'Không tải được ảnh vệ tinh. Đã chuyển về đường phố.';
            return;
          }
          failed = true;
          void offlineRoads();
        });
      } else display.tileWarning = errors ? missing : '';
    });
  if (navigator.onLine) tiles.addTo(map);
  display.retryTiles = () => {
    clearRoads();
    display.tileWarning = '';
    if (map.hasLayer(tiles)) tiles.redraw();
    else tiles.addTo(map);
  };
  listen(window, 'online', display.retryTiles);
  updateMapGroup();
  const full = L.control({ position: 'topright' });
  full.onAdd = () => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'full-map-toggle';
    b.textContent = '⛶ Toàn màn hình';
    L.DomEvent.disableClickPropagation(b);
    function toggle(on) {
      document.body.classList.toggle('expanded-map', on);
      b.textContent = on ? '× Thu nhỏ' : '⛶ Toàn màn hình';
      b.setAttribute('aria-pressed', String(on));
      requestAnimationFrame(() => {
        if (signal.aborted) return;
        map.invalidateSize();
        if (!on) host.scrollIntoView({ block: 'center' });
      });
    }
    b.onclick = () => toggle(!document.body.classList.contains('expanded-map'));
    listen(window, 'keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('expanded-map')) toggle(false);
    });
    listen(window, 'pagechanged', () => {
      if (document.body.classList.contains('expanded-map')) toggle(false);
    });
    return b;
  };
  full.addTo(map);
  addViewReset(map);
  for (const key of Object.keys(layers)) {
    listen(el('layer-' + key), 'change', updateMapGroup);
  }

  for (const install of installers) install(map);
  return () => {
    controller.abort();
    clearTimeout(tileTimer);
    document.body.classList.remove('expanded-map');
    tiles.off('loading').off('load').off('tileerror');
    map.remove();
    map = undefined;
    display.retryTiles = undefined;
  };
}

export function drawRoads(map, lines) {
  const renderer = L.canvas();
  const roads = L.layerGroup(
    lines.map((paths, i) =>
      L.polyline(
        paths.map((deltas) => {
          const points = [];
          let lat = 0,
            lng = 0;
          for (let j = 0; j < deltas.length; j += 2) {
            lat += deltas[j];
            lng += deltas[j + 1];
            points.push([lat / 1e5, lng / 1e5]);
          }
          return points;
        }),
        {
          renderer,
          interactive: false,
          color: i ? '#af7536' : '#819198',
          weight: i ? 3 : 1,
        }
      )
    )
  ).addTo(map);
  map.attributionControl.addAttribution(
    '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap · ODbL</a>'
  );
  return roads;
}

// Small maps share street tiles and switch to the bundled road network when offline.
export function addStreetMap(target, onError) {
  const tiles = streetTiles();
  let disposed = false,
    roads,
    loading = false;
  async function fallback() {
    if (disposed || roads || loading) return;
    loading = true;
    try {
      const { default: lines } = await import('virtual:roads');
      if (!disposed && !target.hasLayer(tiles)) roads = drawRoads(target, lines);
    } catch {
      if (!disposed) onError();
    } finally {
      loading = false;
    }
  }
  function offline() {
    tiles.remove();
    void fallback();
  }
  function online() {
    if (disposed) return;
    if (roads) {
      roads.remove();
      roads = null;
      target.attributionControl.removeAttribution(tiles.options.attribution);
    }
    tiles.addTo(target);
  }
  tiles.on('load', () =>
    queueMicrotask(() => {
      if (
        !disposed &&
        target.hasLayer(tiles) &&
        !tiles.isLoading() &&
        !Array.from(tiles.getContainer().querySelectorAll('img')).some((img) => img.naturalWidth)
      )
        offline();
    })
  );
  window.addEventListener('offline', offline);
  window.addEventListener('online', online);
  target.once('unload', () => {
    disposed = true;
    window.removeEventListener('offline', offline);
    window.removeEventListener('online', online);
  });
  if (navigator.onLine) online();
  else offline();
}

export function healthIcon() {
  const cross = document.createElement('span');
  cross.textContent = '✚';
  return L.divIcon({ className: 'unit-marker health-marker', html: cross, iconSize: [32, 32] });
}
