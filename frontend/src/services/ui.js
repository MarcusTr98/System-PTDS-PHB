import { initValidation } from './validation.js';
import { confirmAction } from '../composables/useConfirm.js';
export function ask(message, notice = false, title) {
  return confirmAction(message, notice, title);
}
function pinBoxes(input) {
  if (input.closest('.six-pin')) return;
  const wrap = document.createElement('span');
  wrap.className = 'six-pin';
  input.before(wrap);
  wrap.append(input);
  const cells = Array.from({ length: 6 }, () => {
    const cell = document.createElement('span');
    cell.setAttribute('aria-hidden', 'true');
    wrap.append(cell);
    return cell;
  });
  const draw = () => {
    input.value = input.value.replace(/\D/g, '').slice(0, 6);
    cells.forEach((c, i) => {
      c.textContent = input.value[i] ? (input.type === 'text' ? input.value[i] : '●') : '';
      c.classList.toggle('cursor', i === Math.min(5, input.selectionStart ?? input.value.length));
    });
  };
  for (const event of ['input', 'focus', 'keyup', 'click', 'select', 'change', 'pin-visibility'])
    input.addEventListener(event, draw);
  input.form?.addEventListener('reset', () => queueMicrotask(draw));
  draw();
}
export function initUI(session) {
  initValidation();
  const clock = document.getElementById('local-clock');
  if (!clock.hasAttribute('data-vue-clock')) {
    const fmt = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const mobile = matchMedia('(max-width:700px)');
    const short = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    function tick() {
      const now = new Date();
      clock.dateTime = now.toISOString();
      clock.textContent = (mobile.matches ? short : fmt).format(now);
      clock.title = fmt.format(now);
    }
    mobile.addEventListener('change', tick);
    tick();
    setInterval(tick, 15000);
  }
  setupHeader(session);
  setupHints();
  startWeather();
  document.getElementById('copyright').textContent =
    '© ' + new Date().getFullYear() + ' · Hệ thống phòng thủ dân sự phường Hồng Bàng';
  const greeting = document.getElementById('greeting');
  if (session.staff) {
    const person = document.createElement('strong');
    person.className = 'data-value';
    person.textContent = session.staff.personalName || session.staff.name;
    greeting.replaceChildren('Xin chào, Đồng chí ', person);
  } else greeting.textContent = 'Xin chào bạn';

  document.addEventListener('input', (e) => {
    const n = e.target;
    if (!n.form) return;
    const [lat, lng] = ['latitude', 'longitude'].map(
      (k) =>
        n.form.elements.namedItem(k) ||
        n.form.querySelector(k === 'latitude' ? '#feature-lat,#site-lat' : '#feature-lng,#site-lng')
    );
    if (lat && lng && (n === lat || n === lng)) {
      lat.required = lng.value !== '';
      lng.required = lat.value !== '';
    }
  });
  document.addEventListener('reset', (e) => {
    for (const n of e.target.querySelectorAll(
      '[name=latitude],[name=longitude],#site-lat,#site-lng,#feature-lat,#feature-lng'
    ))
      n.required = false;
  });
  const selector = '#phone-login input[name=pin],.pin-dialog input[inputmode=numeric]';
  document.querySelectorAll(selector).forEach(pinBoxes);
  new MutationObserver((changes) => {
    for (const change of changes)
      for (const n of change.addedNodes) {
        if (n.nodeType !== 1 || n.closest('.six-pin')) continue;
        if (n.matches(selector)) pinBoxes(n);
        else n.querySelectorAll(selector).forEach(pinBoxes);
      }
  }).observe(document.body, { subtree: true, childList: true });
}

function startWeather() {
  const box = document.getElementById('weather');
  const title = box.querySelector('b'),
    info = box.querySelector('small');
  const compact = document.createElement('span');
  compact.className = 'weather-compact';
  compact.textContent = 'Hải Phòng';
  box.append(compact);
  const period = 15 * 60 * 1000;
  let last = 0,
    pending = false;
  function display(w, stale) {
    document.getElementById('weather').hidden = false;
    const code = w.weather_code;
    const condition =
      code === 0
        ? 'Trời quang'
        : code <= 3
          ? 'Có mây'
          : code <= 48
            ? 'Sương mù'
            : code <= 57
              ? 'Mưa phùn'
              : code <= 67
                ? 'Có mưa'
                : code <= 77
                  ? 'Tuyết'
                  : code <= 82
                    ? 'Mưa rào'
                    : code <= 86
                      ? 'Mưa tuyết'
                      : 'Dông';
    const time = new Date(w.time * 1000).toLocaleTimeString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
    });
    compact.textContent = 'Hải Phòng · ' + Math.round(w.temperature_2m) + '°C';
    compact.dataset.detail = stale ? 'Dữ liệu cũ' : condition + ' · ' + time;
    title.textContent = 'Hải Phòng · ' + Math.round(w.temperature_2m) + '°C · ' + condition;
    info.textContent =
      (stale ? 'Dữ liệu cũ · ' : '') +
      'Gió ' +
      Math.round(w.wind_speed_10m) +
      ' km/h · ' +
      time +
      ' · Open-Meteo';
  }
  async function update() {
    if (document.hidden || pending || Date.now() - last < period) return;
    pending = true;
    try {
      const response = await fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=20.866&longitude=106.665&current=temperature_2m,weather_code,wind_speed_10m&timeformat=unixtime',
        { signal: AbortSignal.timeout(9000), referrerPolicy: 'no-referrer' }
      );
      if (!response.ok) throw Error();
      const { current: w } = await response.json();
      if (![w?.time, w?.temperature_2m, w?.weather_code, w?.wind_speed_10m].every(Number.isFinite))
        throw Error();
      last = Date.now();
      display(w, last - w.time * 1000 > 2 * period);
      try {
        localStorage.setItem('hp-weather', JSON.stringify(w));
      } catch {}
    } catch {
      document.getElementById('weather').hidden = true;
      try {
        const cached = JSON.parse(localStorage.getItem('hp-weather'));
        if (cached && Date.now() - cached.time * 1000 < 4 * period) display(cached, true);
      } catch {}
    } finally {
      pending = false;
    }
  }
  void update();
  setInterval(update, period);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('online', update);
}

function setupHeader(session) {
  const menu = document.getElementById('account-menu');
  if (!session.staff) return;

  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) || e.target.closest('.account-options a,.account-options button'))
      menu.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  window.addEventListener('pagechanged', () => (menu.open = false));
}

function setupHints() {
  const hints = {
    public: 'Chọn Báo tin trên bản đồ để gửi tình trạng. Giữ mã riêng để tra cứu tin.',
    login: 'Cán bộ tổ dùng số điện thoại và PIN. Ban chỉ huy mở phần đăng nhập bên dưới.',
    overview:
      'Chọn từng ô để xem chi tiết. Số liệu tính theo tin của sự kiện đang mở, có thể trùng người.',
    map: 'Bật lớp cần xem. Chạm ghim để xem thông tin. Ghim đỏ hình cờ là nguy cơ đã xác minh.',
    rescue: 'Nhận tin trước khi xử lý. Chỉ bấm Hoàn thành khi đã hỗ trợ đủ số người trong tin.',
    orders: 'Nhập tiêu đề và nội dung, chọn từng tổ hoặc cả cụm rồi lưu nháp để duyệt trước khi phát.',
    cabinets:
      'Chọn tủ và vật tư, kiểm kê số thực tế trước lần nhập hoặc xuất đầu tiên. Xem lịch sử bên dưới.',
    sites:
      'Mở mục ghi lượt tại từng điểm. Số đang trú bằng tổng lượt đến trừ tổng lượt đi trong sự kiện.',
    areas: 'Tìm theo tên hoặc mã tổ. Bấm Xem để định vị. Tệp CSV chứa tất cả các tổ.',
    reports: 'Chọn sự kiện, kiểm tra số liệu, nhập nhận xét và lưu phiên bản để giữ lịch sử.',
    staff:
      'Mở danh sách để thêm hoặc sửa hồ sơ. Bỏ tích Đang công tác trước khi thay người cùng chức danh.',
    warnings: 'Chọn nguồn tin, kiểm tra phạm vi và thời gian trước khi công bố.',
    workspaces: 'Bật thông báo trong Hộp thông báo. Đổi thông tin đăng nhập trong Hồ sơ.',
  };
  const tooltip = document.createElement('div');
  tooltip.id = 'help-tip';
  tooltip.role = 'tooltip';
  tooltip.hidden = true;
  document.body.append(tooltip);
  let active;
  function hide() {
    tooltip.hidden = true;
    active = null;
  }
  function attach(host, text) {
    if (!host) return;
    const icon = document.createElement('button');
    icon.type = 'button';
    icon.className = 'info-tip';
    icon.textContent = 'i';
    icon.setAttribute('aria-label', 'Hướng dẫn');
    icon.setAttribute('aria-describedby', 'help-tip');
    function show() {
      active = icon;
      tooltip.textContent = text;
      tooltip.hidden = false;
      const r = icon.getBoundingClientRect();
      tooltip.style.left =
        Math.max(10, Math.min(innerWidth - tooltip.offsetWidth - 10, r.right - tooltip.offsetWidth)) +
        'px';
      tooltip.style.top =
        (r.bottom + tooltip.offsetHeight + 10 < innerHeight
          ? r.bottom + 6
          : r.top - tooltip.offsetHeight - 6) + 'px';
    }
    icon.onmouseenter = icon.onfocus = icon.onclick = show;
    icon.onmouseleave = icon.onblur = hide;
    host.classList.add('hint-host');
    host.append(icon);
  }
  for (const [key, text] of Object.entries(hints)) {
    const view = document.querySelector('[data-view="' + key + '"]:not(button)');
    attach(view?.querySelector('.page-heading,.hero,.public-brand,#stock-heading') || view, text);
  }
  attach(
    document.getElementById('position-tools'),
    'IT và lãnh đạo BCH chọn tổ dân phố, điểm sơ tán hoặc tủ cứu hộ cần sửa. Bấm Chọn lại vị trí, chạm bản đồ và xác nhận để cập nhật tọa độ cho mọi người.'
  );
  attach(
    document.querySelector('.situation-heading'),
    'Xem tin người dân đã gửi trong sự kiện hiện tại. Lọc theo tình trạng, tìm tổ, mốc hoặc mã tin. Mở danh sách để xem vị trí. Tin thiếu tọa độ chỉ hiện trong danh sách. Cập nhật tin tải lại dữ liệu.'
  );
  attach(
    document.querySelector('#map-editor'),
    'Khoanh vùng bằng ít nhất 3 đỉnh hoặc đặt tâm và bán kính theo mét. Nhập tên rồi lưu. Vùng công khai cần được gỡ thủ công.'
  );
  attach(
    document.querySelector('#site-form')?.closest('section'),
    'Dùng mã riêng cho mỗi điểm. Chọn ghim hoặc nhập đủ hai tọa độ.'
  );
  attach(
    document.querySelector('.incident-panel'),
    'Mở đợt tiếp nhận mới hoặc thêm thiên tai đồng thời vào đợt đang mở.'
  );
  document.addEventListener('pointerdown', (e) => {
    if (e.target !== active) hide();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
  });
  window.addEventListener('scroll', hide, true);
  window.addEventListener('pagechanged', () => {
    hide();
    document.querySelectorAll('dialog.entry-modal[open]').forEach((dialog) => dialog.close());
  });
}
