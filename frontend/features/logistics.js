import { el } from '../core/core.js';
import { map, mapSymbol } from '../core/app.js';

function node(tag, text, cls) {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
export function setupLogistics({ group }) {
  const box = node('div', null, 'map-legend');
  box.append(node('strong', 'Chú giải bản đồ'));
  const grid = node('div');
  box.append(grid);
  for (const [shape, color, label] of [
    ['pin', '#2362aa', 'Tổ dân phố'],
    ['sites', '#087064', 'Điểm sơ tán'],
    ['cabinets', '#db580e', 'Tủ cứu hộ'],
    ['flag', '#bc1c2a', 'Nguy cơ đã xác minh'],
    ['person', '#2563eb', 'Vị trí của tôi'],
    ['person', '#8054a8', 'Vị trí chia sẻ'],
    ['pin', '#176b62', 'Ghim công khai'],
    ['pin', '#b36a18', 'Ghim nháp'],
  ]) {
    if (color === '#b36a18' && group !== 'command') continue;
    const entry = node('span'),
      icon = node('i');
    icon.innerHTML = mapSymbol(shape, color).options.html;
    entry.append(icon, label);
    grid.append(entry);
  }
  for (const [symbol, color, label] of [
    ['12', '#235791', 'Số ghim trong cụm'],
    ['!', '#c32b32', 'Cần hỗ trợ'],
    ['✓', '#14744d', 'An toàn'],
    ['✓', '#435370', 'Đã hỗ trợ'],
  ]) {
    if (group === 'public' && symbol !== '12') continue;
    const entry = node('span'),
      icon = node('b', symbol);
    icon.style.background = color;
    entry.append(icon, label);
    grid.append(entry);
  }
  const zone = node('span');
  zone.append(node('i', null, 'danger-swatch'), 'Vùng nguy hiểm');
  grid.append(zone);
  const line = node('span');
  line.append(node('i', null, 'line-swatch'), 'Đường đã vẽ');
  grid.append(line);
  el('map-note').before(box);
  const control = L.control({ position: 'bottomleft' });
  control.onAdd = () => {
    const copy = box.cloneNode(true);
    copy.classList.add('legend-overlay');
    L.DomEvent.disableClickPropagation(copy);
    L.DomEvent.disableScrollPropagation(copy);
    return copy;
  };
  control.addTo(map);
}
