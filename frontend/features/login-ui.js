import { addReveal, addDialogClose } from '../core/form-controls.js';
import { ask } from '../core/ui.js';
const el = (id) => document.getElementById(id);
const form = el('edit-catalog'),
  table = el('edit-table'),
  records = el('edit-record');
const status = el('edit-status');
let catalog;
async function api(path, body, method = 'POST') {
  const response = await fetch(
    '/api/admin/' + path,
    body
      ? {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.message);
  return data;
}
const columns = {
  sites:
    'id code name address capacity latitude longitude low high upperLow upperHigh facility note manager approach photo',
  cabinets: 'id code name route latitude longitude life_jackets buoys note',
  areas: 'id code name latitude longitude',
  teams: 'id name',
  staff: 'id name role area login_phone active',
  public_notices: 'id name body',
  map_features: 'id name geometry symbol published',
};
const labels = {
  id: 'ID',
  name: 'Tên',
  code: 'Mã',
  address: 'Địa chỉ',
  capacity: 'Sức chứa',
  latitude: 'Vĩ độ',
  longitude: 'Kinh độ',
  low: 'Tối đa từ (giả định)',
  high: 'Tối đa đến (giả định)',
  upperLow: 'Tầng 2+ từ (giả định)',
  upperHigh: 'Tầng 2+ đến (giả định)',
  manager: 'Phụ trách',
  approach: 'Lối tiếp cận',
  photo: 'Ảnh HTTPS',
  facility: 'Cơ sở vật chất',
  note: 'Ghi chú tham khảo',
  route: 'Sông / tuyến đường',
  life_jackets: 'Áo phao',
  buoys: 'Phao',
  role: 'Mã vai trò',
  area: 'Mã tổ',
  login_phone: 'Điện thoại',
  active: 'Đang công tác',
  body: 'Nội dung',
  geometry: 'GeoJSON',
  symbol: 'Biểu tượng',
  published: 'Công khai',
};
function render(adding = false) {
  const name = table.selectedOptions[0]?.text || 'danh mục';
  el('export-records').textContent = 'Xuất CSV · ' + name;
  el('import-records').textContent = 'Nhập CSV · ' + name;

  status.textContent = '';
  const item = adding
    ? Object.fromEntries(
        columns[table.value]
          .split(' ')
          .map((k) => [k, k === 'active' ? true : k === 'symbol' ? 'pin' : ''])
      )
    : catalog[table.value].find((row) => row.id === records.value);
  el('delete-record').disabled = adding || !item;
  if (!item) status.textContent = 'Danh mục trống.';
  {
    window.dispatchEvent(
      new CustomEvent('catalog-edit', { detail: { item, adding, catalog, table: table.value } })
    );
    return;
  }
}
function selectRecord(id) {
  records.replaceChildren();
  const labels = catalog[table.value].map((row) => {
    const area = catalog.areas.find((a) => a.id === row.area);
    const role = catalog.roles.find((r) => r.code === row.role);
    return [
      row.id,
      [area ? 'TDP ' + area.name : row.code, role?.name, row.name].filter(Boolean).join(' · '),
    ];
  });
  if (table.value === 'staff')
    labels.sort(
      (a, b) =>
        Number(b[1].startsWith('Chỉ huy trưởng')) - Number(a[1].startsWith('Chỉ huy trưởng')) ||
        a[1].localeCompare(b[1], 'vi')
    );
  for (const [key, label] of labels) records.add(new Option(label, key));
  if (id) records.value = id;
  render();
}
table.onchange = () => selectRecord();
records.onchange = () => render();
el('new-record').onclick = () => {
  records.selectedIndex = -1;
  render(true);
};
async function reloadDirectory(id, message) {
  catalog = await api('catalog');
  selectRecord(id);
  status.textContent = message;

  const { refresh } = await import('../core/app.js');
  await refresh();
  const { loadMapFeatures } = await import('../maps/map-editor.js');
  await loadMapFeatures();
}
el('delete-record').onclick = async () => {
  if (
    !records.value ||
    !(await ask(
      'Xóa ' +
        records.selectedOptions[0].textContent +
        ' và dữ liệu phụ thuộc như phân công, mốc hoặc vật tư?'
    ))
  )
    return;
  try {
    await api('catalog', { table: table.value, id: records.value }, 'DELETE');
    await reloadDirectory(null, 'Đã xóa.');
  } catch (e) {
    status.textContent = e.message;
  }
};
el('staff-download').onclick = () => exportRows('staff', el('staff-feedback'));
el('export-records').onclick = () => exportRows(table.value, status);
async function exportRows(key, output) {
  try {
    const data = await api('catalog');
    const keys = columns[key].split(' ');
    const { csvDownload } = await import('../data/data-exchange.js');
    await csvDownload(
      key + '.csv',
      [
        keys.map((k) => labels[k]),
        ...data[key].map((item) => {
          const row = { ...item, ...item.assumptions };
          if (key === 'staff') row.area = data.areas.find((a) => a.id === item.area)?.code || '';
          if (key === 'map_features') row.geometry = JSON.stringify(item.geometry);
          return keys.map((k) => row[k]);
        }),
      ],
      key
    );
  } catch (e) {
    output.textContent = e.message;
  }
}
let importKey;
el('staff-upload').onclick = () => {
  importKey = 'staff';
  el('catalog-file').click();
};
el('import-records').onclick = () => {
  importKey = table.value;
  el('catalog-file').click();
};
el('catalog-file').onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const key = importKey;
  const output = key === 'staff' ? el('staff-feedback') : status;
  try {
    catalog = await api('catalog');
    const { parseCsv, validateCsvFile } = await import('../data/csv-import.js');
    validateCsvFile(file);
    const [head, ...lines] = parseCsv(await file.text());
    const keys = columns[key].split(' ');
    if (
      !head ||
      head.length !== keys.length ||
      keys.some((k, i) => head[i] !== labels[k]) ||
      !lines.length
    )
      throw Error('Dùng đúng cột của tệp xuất từ danh mục này.');
    if (lines.length > 1000) throw Error('Mỗi lần nhập tối đa 1.000 dòng.');
    const rows = lines.map((line, i) => {
      const fail = () => {
        throw Error('Kiểm tra dòng dữ liệu ' + (i + 1));
      };
      if (line.length !== keys.length) fail();
      return Object.fromEntries(
        keys.map((k, j) => {
          let v = line[j].trim();
          if (/^'[=+@-]/.test(v)) v = v.slice(1);
          if (
            [
              'capacity',
              'latitude',
              'longitude',
              'low',
              'high',
              'upperLow',
              'upperHigh',
              'life_jackets',
              'buoys',
            ].includes(k)
          ) {
            if (v && !/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)) fail();
            v = v === '' ? null : Number(v);
            if (v !== null && !Number.isFinite(v)) fail();
          } else if (['active', 'published'].includes(k)) {
            if (!/^(true|false)$/i.test(v)) fail();
            v = v.toLowerCase() === 'true';
          } else if (k === 'geometry') v = JSON.parse(v);
          else if (k === 'area' && v) {
            v = catalog.areas.find((a) => a.code === v)?.id;
            if (!v) fail();
          }
          return [k, v];
        })
      );
    });
    const existing = rows.filter((r) => r.id).length;
    if (
      (key !== 'staff' && table.value !== key) ||
      !(await ask(
        'Cập nhật ' +
          existing +
          ' và thêm ' +
          (rows.length - existing) +
          ' bản ghi vào ' +
          (key === 'staff' ? 'Cán bộ' : table.selectedOptions[0].textContent) +
          '?'
      ))
    )
      return;
    const result = await api('catalog', { table: key, rows, source: 'csv' });
    if (key === 'staff') {
      await (await import('../core/app.js')).loadStaffDirectory();
      output.textContent = result.message;
    } else await reloadDirectory(result.id, result.message);
  } catch (e) {
    output.textContent = e.message;
  }
};
el('manage-data').onclick = async () => {
  try {
    catalog = await api('catalog');
    el('admin-directory').open = true;
    table.value = el('map-dataset').value;
    selectRecord();
    location.hash = 'page/staff';
    requestAnimationFrame(() => el('admin-directory').scrollIntoView());
  } catch (e) {
    el('map-download-status').textContent = e.message;
  }
};
async function openDirectory() {
  catalog = await api('catalog');
  selectRecord();
  el('admin-directory').hidden = false;
  el('manage-data').hidden = false;
  document.body.dataset.admin = 'true';
  window.dispatchEvent(new Event('adminready'));
}
form.onsubmit = async (event) => {
  event.preventDefault();
  const body = { table: table.value, id: records.value };
  for (const input of form.elements)
    if (input.name)
      body[input.name] =
        input.type === 'checkbox'
          ? input.checked
          : input.type === 'number'
            ? input.value === ''
              ? null
              : input.valueAsNumber
            : input.value.trim();
  try {
    if (body.table === 'map_features') body.geometry = JSON.parse(body.geometry);
    const result = body.id
      ? await api('catalog', body, 'PATCH')
      : await api('catalog', { table: body.table, rows: [body] });
    await reloadDirectory(result.id, result.message);
    if (dialog.open) {
      el('staff-feedback').textContent = 'Đã lưu hồ sơ ' + body.name + '.';
      dialog.close();
    }
  } catch (error) {
    status.textContent = error.message;
  }
};
export async function authenticate(path, form, requestOtp) {
  const result = await api(path, Object.fromEntries(new FormData(form)));
  if (result.setup) {
    const dialog = document.createElement('dialog');
    dialog.className = 'pin-dialog';
    const title = document.createElement('h2');
    dialog.append(title);
    document.body.append(dialog);
    dialog.onclose = () => location.reload();
    if (result.setup === 'password') {
      title.textContent = 'Đổi mật khẩu khởi tạo';
      const change = document.createElement('form');
      change.className = 'stack-form';
      change.innerHTML =
        '<p>Dùng 12–128 ký tự, gồm chữ và số.</p><label>Mật khẩu mới<input type="password" name="next" autocomplete="new-password" required minlength="12" maxlength="128"></label><label>Nhập lại<input type="password" name="repeat" autocomplete="new-password" required></label><button>Lưu và đăng nhập lại</button><p role="status"></p>';
      for (const input of change.querySelectorAll('input[type=password]')) addReveal(input);
      change.onsubmit = async (event) => {
        event.preventDefault();
        try {
          await api(
            'password',
            { current: form.elements.password.value, ...Object.fromEntries(new FormData(change)) },
            'PATCH'
          );
          form.reset();
          location.reload();
        } catch (error) {
          change.querySelector('[role=status]').textContent = error.message;
        }
      };
      dialog.append(change);
    } else {
      title.textContent = 'Bật xác thực hai bước để tiếp tục';
      form.reset();
      const panel = el('mfa-panel');
      dialog.append(panel);
      panel.open = true;
      setupFactor({ staff: true, group: 'command' });
    }
    addDialogClose(dialog);
    dialog.showModal();
    return;
  }
  if (result.requireOtp) {
    await requestOtp(form);
    return;
  }
  if (result.mustChange) {
    form.reset();
    const { changePin } = await import('./priority.js');
    changePin(null, true);
    return;
  }
  return result;
}
function setupFactor(session) {
  if (!session.staff) return;
  const form = el('mfa-form'),
    save = el('mfa-save'),
    feedback = el('mfa-feedback');
  let action = session.mfa ? 'disable' : 'start';
  el('mfa-description').textContent = session.mfa
    ? 'Đã bật. Cần mã hiện tại để tắt.'
    : 'Thêm mã từ ứng dụng Authenticator khi đăng nhập. Bạn sẽ cần đăng nhập lại sau khi xác nhận.';
  el('mfa-credential').textContent = session.group === 'staff' ? 'PIN hiện tại' : 'Mật khẩu hiện tại';
  save.textContent = session.mfa ? 'Tắt xác thực hai bước' : 'Tạo mã QR';
  el('mfa-code').hidden = !session.mfa;
  form.elements.code.required = session.mfa;
  form.onsubmit = async (e) => {
    e.preventDefault();
    save.disabled = true;
    feedback.textContent = '';
    try {
      const result = await api('mfa', { action, ...Object.fromEntries(new FormData(form)) });
      if (action === 'start') {
        action = 'confirm';
        el('mfa-qr').src = result.qr;
        el('mfa-secret').textContent = result.secret;
        el('mfa-setup').hidden = el('mfa-code').hidden = false;
        form.elements.code.required = true;
        save.textContent = 'Xác nhận và bật';
        form.elements.code.focus();
      } else {
        location.replace('/#page/login');
        location.reload();
      }
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      save.disabled = false;
    }
  };
  window.addEventListener('pagechanged', (e) => {
    if (e.detail !== 'workspaces') el('mfa-panel').open = false;
  });
  el('mfa-panel').addEventListener('toggle', () => {
    if (el('mfa-panel').open) return;
    form.reset();
    if (action === 'confirm') {
      action = 'start';
      save.textContent = 'Tạo mã QR';
      el('mfa-setup').hidden = el('mfa-code').hidden = true;
      form.elements.code.required = false;
      el('mfa-qr').removeAttribute('src');
      el('mfa-secret').textContent = '';
    }
  });
}
el('staff-logout').onclick = async () => {
  try {
    const sub = await navigator.serviceWorker
      ?.getRegistration()
      .then((r) => r?.pushManager?.getSubscription())
      .catch(() => null);
    await api('logout', { endpoint: sub?.endpoint });
    if (sub) await sub.unsubscribe().catch(() => {});
    history.replaceState(null, '', '/#page/public');
    location.reload();
  } catch (error) {
    await ask('Chưa đăng xuất được. ' + error.message, true);
  }
};
function showStaff(staff) {
  if (!staff) return;
  el('staff-logout').hidden = false;
  const link = el('profile-link');
  link.hidden = false;
  link.querySelector('span').textContent = 'Hồ sơ và công việc';
  link.setAttribute('aria-label', 'Không gian cá nhân · ' + staff.name);
  const initials = staff.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  link.querySelector('b').textContent = el('profile-avatar').textContent = initials;
}
async function showDevices() {
  const list = el('device-list');
  list.textContent = 'Đang tải…';
  try {
    const { rows } = await api('devices');
    list.replaceChildren();
    for (const device of rows) {
      const row = document.createElement('article'),
        info = document.createElement('small');
      const agent = device.agent || '';
      const browser = /Edg/.test(agent)
        ? 'Edge'
        : /Firefox|FxiOS/.test(agent)
          ? 'Firefox'
          : /Chrome|CriOS/.test(agent)
            ? 'Chrome'
            : /Safari/.test(agent)
              ? 'Safari'
              : 'Trình duyệt khác';
      const platform = ['Android', 'iPhone', 'iPad', 'Windows', 'Macintosh', 'Linux'].find((name) =>
        agent.includes(name)
      );
      info.textContent = [browser, platform].filter(Boolean).join(' · ');
      info.title = agent;
      row.append(device.current ? 'Thiết bị này' : 'Phiên khác', info);
      if (device.started)
        row.append('Đăng nhập ' + new Date(Number(device.started)).toLocaleString('vi-VN'));
      if (!device.current && device.id) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Thu hồi phiên';
        button.onclick = async () => {
          if (!(await ask('Đăng xuất thiết bị này?'))) return;
          button.disabled = true;
          try {
            await api('devices', { device: device.id });
            await showDevices();
          } catch (error) {
            button.disabled = false;
            await ask(error.message, true);
          }
        };
        row.append(button);
      }
      list.append(row);
    }
  } catch (error) {
    list.textContent = error.message;
  }
}
export async function initLogin(session) {
  el('devices').ontoggle = () => {
    if (el('devices').open) void showDevices();
  };
  if (session.group === 'command') el('mfa-panel').remove();
  else setupFactor(session);
  showStaff(session.staff);
  if (session.active) {
    if (session.staff.login !== 'admin') {
      for (const id of ['staff-files', 'add-person', 'delete-record', 'import-records'])
        el(id).hidden = true;
    }
    try {
      await openDirectory();
    } catch (error) {
      status.textContent = error.message;
      el('admin-directory').hidden = false;
    }
  }
}
window.addEventListener('positionchanged', async () => {
  try {
    catalog = await api('catalog');
    selectRecord(records.value);
  } catch (error) {
    status.textContent = error.message;
  }
});

const dialog = el('staff-dialog');
el('cancel-person').onclick = () => dialog.close();
dialog.onclose = () => {
  el('admin-directory').append(form, status);
  table.value = 'sites';
  selectRecord();
};
window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
});
export async function personAction(person, op) {
  if (op === 'pin') {
    const { changePin } = await import('./priority.js');
    return changePin(person);
  }
  const message = el('staff-feedback');
  message.textContent = '';
  try {
    if (op === 'lock' || op === 'delete') {
      const label =
        op === 'delete'
          ? 'Xóa hồ sơ, phân công và tài khoản của'
          : person.enabled
            ? 'Khóa tài khoản của'
            : 'Mở khóa tài khoản của';
      if (!(await ask(label + ' ' + person.name + '?'))) return;
      if (op === 'delete') await api('catalog', { table: 'staff', id: person.id }, 'DELETE');
      else await api('users', { id: person.user_id, enabled: !person.enabled }, 'PATCH');
      await reloadDirectory(null, '');
      message.textContent =
        op === 'delete' ? 'Đã xóa ' + person.name + '.' : 'Đã cập nhật tài khoản ' + person.name + '.';
      return;
    }

    catalog = await api('catalog');
    table.value = 'staff';
    selectRecord(person?.id);
    if (!person) el('new-record').click();
    el('person-title').textContent = person ? 'Sửa hồ sơ · ' + person.name : 'Thêm cán bộ';
    dialog.append(form, status);
    await Promise.resolve();
    dialog.showModal();
    form.elements.namedItem('name')?.focus({ preventScroll: true });
  } catch (error) {
    message.textContent = error.message;
  }
}
el('add-person').onclick = () => personAction(null, 'new');
