import { ask } from './ui.js';

import { map, onMapReady } from '../maps/leaflet.js';
import { locationConflict, el } from './api.js';

const node = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function button(text, action) {
  const b = node('button', text, 'secondary');
  b.dataset.tone = 'navigate';
  b.type = 'button';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await action();
    } catch (e) {
      await ask(e.message, true);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
export function focusPoint(coords, name) {
  if (!map) {
    const stop = onMapReady(() => {
      stop();
      requestAnimationFrame(() => {
        if (map) focusPoint(coords, name);
      });
    });
    location.hash = 'page/map';
    return;
  }
  el('map').scrollIntoView({ block: 'center' });
  map.invalidateSize();
  map.flyTo(coords, 17, { duration: 0.45 });
  map.openPopup(node('strong', name), coords, { autoPan: false });
}
let origin;
export function setOrigin(value) {
  origin = value;
  window.dispatchEvent(new CustomEvent('routeorigin', { detail: value }));
  document.querySelectorAll('.route-distance').forEach(updateDistance);
}
function updateDistance(label) {
  label.hidden = !origin;
  label.textContent = origin
    ? (L.latLng(origin).distanceTo(label.dataset.point.split(',').map(Number)) / 1000).toFixed(2) +
      ' km đường chim bay'
    : '';
}
function destinationMap(item, name, dest, destination, popup = false) {
  if (!popup && dest.every(Number.isFinite)) {
    const frame = node('iframe', null, 'school-map');
    frame.loading = 'lazy';
    frame.title = 'Google Maps · ' + name;
    frame.referrerPolicy = 'no-referrer';
    frame.allowFullscreen = true;
    frame.src =
      'https://www.google.com/maps?' +
      new URLSearchParams({ q: destination, z: 17, t: 'k', hl: 'vi', output: 'embed' });
    item.prepend(frame);
  }
  const actions = node('div', null, 'map-tool-actions');
  if (!popup) actions.append(button('Xem bản đồ', () => focusPoint(dest, name)));
  const distance = node('div', null, 'route-distance');
  distance.dataset.point = dest.join(',');
  updateDistance(distance);
  item.append(distance);
  actions.append(
    button('Chỉ đường Google Maps ↗', () => {
      const params = new URLSearchParams({ api: 1, destination });
      if (origin) params.set('origin', origin.join(','));
      window.open('https://www.google.com/maps/dir/?' + params, '_blank', 'noopener,noreferrer');
    })
  );
  item.append(actions);
}

export function cabinetMap(item, cabinet) {
  if (cabinet.latitude == null || cabinet.longitude == null) {
    item.append(node('small', 'Chưa có tọa độ của tủ.'));
    return;
  }
  const point = [Number(cabinet.latitude), Number(cabinet.longitude)];
  destinationMap(item, cabinet.name, point, point.join(','));
  item.append(node('small', 'Vị trí tham khảo · Kiểm tra lối tiếp cận trước khi đi.'));
}

export function siteInfo(item, s, popup = false) {
  if (s.photo && !popup) {
    const img = node('img', null, 'site-photo');
    img.alt = s.name;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.src = s.photo;
    img.onerror = () => img.remove();
    item.prepend(img);
  }
  if (s.occupied != null && (s.address || s.manager)) {
    const details = node('p', s.address || '');
    if (s.manager)
      details.append(
        s.address ? ' · Phụ trách ' : 'Phụ trách ',
        node('strong', s.manager, 'data-value')
      );
    item.append(details);
  }
  if (s.approach) item.append(node('p', s.approach));
  if (locationConflict(s)) {
    item.append(
      node(
        'p',
        'Địa chỉ chưa khớp với thông tin trường công bố. Tạm ẩn ghim và chỉ đường để xác minh.',
        'field-error'
      )
    );
  } else if (s.latitude != null && s.longitude != null) {
    const dest = [Number(s.latitude), Number(s.longitude)];
    const sample = [
      [20.8698, 106.6492],
      [20.8612, 106.6738],
      [20.8768, 106.6415],
      [20.8685, 106.6715],
    ].some(([lat, lng]) => lat === dest[0] && lng === dest[1]);
    const address = s.name.includes('Lương Thế Vinh') ? 'Đường số 7, KĐT Him Lam, Hồng Bàng' : s.address;
    const destination = sample
      ? [s.name, address, 'Hải Phòng, Việt Nam'].filter(Boolean).join(', ')
      : dest.join(',');
    const note = node('details', null, 'route-note');
    note.append(node('summary', 'ⓘ Lưu ý chỉ đường'));
    if (sample)
      note.append(
        node('small', 'Google Maps tra theo tên và địa chỉ. Ghim nội bộ và khoảng cách chỉ là ước tính.')
      );
    item.append(note);
    destinationMap(item, s.name, dest, destination, popup);
    note.append(
      node(
        'small',
        'Tuyến tham khảo, chưa kiểm chứng ngập hoặc đường cấm. Xác nhận điểm đang mở trước khi đi.'
      )
    );
  }
  const names = { nuoc: 'Nước', thuc_an: 'Thức ăn', y_te: 'Y tế', dien: 'Điện', khac: 'Khác' };
  if (s.occupied != null) {
    const needs = node('p', null, 'site-needs');
    const display = (current) => {
      needs.hidden = !current?.length;
      needs.textContent =
        'Nhu cầu đã ghi · ' +
        (current?.map((n) => names[n.category] + ' ' + n.quantity + ' ' + n.unit).join(', ') || '');
    };
    display(s.needs);
    item.addEventListener('needsupdated', (e) => display(e.detail));
    item.append(needs);
  }
}
