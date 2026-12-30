import { display, syncAccount } from '../composables/useDisplay.js';
import { changePin } from './pin.js';
import { ask } from './ui.js';
import { el } from './api.js';
const form = el('edit-catalog'),
  table = el('edit-table'),
  records = el('edit-record');
const status = el('edit-status');
let catalog;
import { api } from './admin.js';
const columns = {
  sites:
    'id code name address capacity latitude longitude low high upperLow upperHigh facility note manager approach photo',
  cabinets: 'id code name route latitude longitude life_jackets buoys note',
  areas: 'id code name latitude longitude',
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
  window.dispatchEvent(
    new CustomEvent('catalog-edit', { detail: { item, adding, catalog, table: table.value } })
  );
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
        Number(b[1].startsWith('Trưởng ban')) - Number(a[1].startsWith('Trưởng ban')) ||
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

  const { refresh } = await import('./directory.js');
  await refresh();
  const { loadMapFeatures } = await import('../maps/map-editor.js');
  await loadMapFeatures();
  if (document.body.dataset.page === 'warnings') {
    const { useNotices } = await import('../composables/useNotices.js');
    await useNotices().reload();
  }
}
el('delete-record').onclick = deleteRecord;
async function deleteRecord() {
  const key = table.value,
    id = records.value;
  if (
    !records.value ||
    !(await ask([
      'Xóa ',
      records.selectedOptions[0].textContent,
      ' và dữ liệu phụ thuộc như phân công, mốc hoặc vật tư?',
    ]))
  )
    return;
  try {
    await api('catalog', { table: key, id }, 'DELETE');
    await reloadDirectory(null, 'Đã xóa.');
  } catch (e) {
    if (modal.open) status.textContent = e.message;
    else await ask(e.message, true);
  }
}
el('staff-download').onclick = () => exportRows('staff', el('staff-feedback'));
el('export-records').onclick = () => exportRows(table.value, status);
async function exportRows(key, output) {
  try {
    const data = await api('catalog');
    const keys = columns[key].split(' ');
    const { csvDownload } = await import('./data-exchange.js');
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
    const { parseCsv, validateCsvFile } = await import('./csv-import.js');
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
      await (await import('./directory.js')).loadStaffDirectory();
      output.textContent = result.message;
    } else await reloadDirectory(result.id, result.message);
  } catch (e) {
    output.textContent = e.message;
  }
};
import { catalogPages } from './catalogPages.js';
function selectPage() {
  const target = catalogPages[document.body.dataset.page];
  if (!target || !catalog || dialog.open) return;
  if (table.value !== target.table) {
    table.value = target.table;
    selectRecord();
  }
}
const modal = el('admin-directory');
let openRequest = 0;
window.addEventListener('pagechanged', () => {
  openRequest++;
  modal.close();
  selectPage();
});
window.addEventListener('openrecord', async ({ detail: { action, record } }) => {
  const request = ++openRequest;
  const target = catalogPages[document.body.dataset.page];
  if (!target || dialog.open) return;
  try {
    const latest = await api('catalog');
    if (request !== openRequest) return;
    catalog = latest;
    table.value = target.table;
    const row =
      record &&
      catalog[target.table].find((item) =>
        record.code ? item.code === record.code : item.id === record.id
      );
    if (record && !row) throw Error('Bản ghi đã thay đổi. Hãy cập nhật lại danh sách.');
    selectRecord(row?.id);
    if (action === 'delete') {
      await deleteRecord();
      return;
    }
    if (action === 'add') el('new-record').click();
    modal.dataset.mode = action;
    modal.showModal();
  } catch (error) {
    await ask(error.message, true);
  }
});
el('manage-data').onclick = () => {
  const key = el('map-dataset').value;
  const page = key === 'map_features' ? 'map' : 'areas/' + key;
  const show = () =>
    window.dispatchEvent(new CustomEvent('openrecord', { detail: { action: 'browse' } }));
  if (document.body.dataset.page === page.split('/').pop()) show();
  else {
    window.addEventListener('pagechanged', () => requestAnimationFrame(show), { once: true });
    location.hash = 'page/' + page;
  }
};
async function openDirectory() {
  catalog = await api('catalog');
  table.value = catalogPages[document.body.dataset.page]?.table || 'sites';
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
    if (modal.open && modal.dataset.mode !== 'browse') modal.close();
    if (dialog.open) {
      if (body.table === 'staff' && body.id && body.id === display.staff?.id) {
        const row = catalog.staff.find((r) => r.id === body.id);
        if (row?.name)
          syncAccount({
            staff: { ...display.staff, name: row.name, personalName: row.name },
            mfa: display.mfa,
          });
      }
      el('staff-feedback').textContent = 'Đã lưu hồ sơ ' + body.name + '.';
      dialog.close();
    }
  } catch (error) {
    status.textContent = error.message;
  }
};
export async function initDirectory(session) {
  if (session.active) {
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
  table.value = catalogPages[document.body.dataset.page]?.table || 'sites';
  selectRecord();
};
window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
});
export async function personAction(person, op) {
  if (op === 'pin') {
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
      if (!(await ask([label + ' ', person.name, '?']))) return;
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
    dialog.append(form, status, el('cancel-person'));
    await Promise.resolve();
    dialog.showModal();
    form.elements.namedItem('name')?.focus({ preventScroll: true });
  } catch (error) {
    message.textContent = error.message;
  }
}
el('add-person').onclick = () => personAction(null, 'new');
