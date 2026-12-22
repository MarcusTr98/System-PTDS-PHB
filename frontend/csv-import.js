// Tên cột tiếng Việt được chấp nhận cùng tên cột kỹ thuật cũ.
const csvLabels = {
  code:'Mã', name:'Tên', address:'Địa chỉ', capacity:'Sức chứa', latitude:'Vĩ độ',
  longitude:'Kinh độ', role:'Vai trò', areaId:'Mã tổ', title:'Tiêu đề', body:'Nội dung',
  type:'Loại', peopleCount:'Số người', notes:'Ghi chú', summary:'Tóm tắt'
};
function csvColumnKey(value) {
  const label = value.trim();
  return Object.keys(csvLabels).find(key => csvLabels[key] === label) || label;
}
const csvForms = [
  { form: 'site-form', fields: { code:'site-code', name:'site-name', address:'site-address', capacity:'site-capacity', latitude:'site-lat', longitude:'site-lng' },
    endpoint:'/api/danh-muc/diem', payload: v => ({ ...v, capacity: v.capacity ? Number(v.capacity) : null,
      latitude: v.latitude ? Number(v.latitude) : null, longitude: v.longitude ? Number(v.longitude) : null }) },
  { form: 'team-form', fields: { name:'team-name' }, endpoint:'/api/danh-muc/doi', payload: v => v },
  { form: 'staff-form', fields: { name:'staff-name', role:'staff-role', areaId:'staff-area' },
    endpoint:'/api/dieu-hanh/can-bo', payload: v => ({ ...v, areaId: v.areaId || null }) },
  { form: 'public-notice-form', fields: { title:'notice-title', body:'notice-body' } },
  { form: 'incident-form', fields: { name:'incident-title', type:'incident-type' } },
  { form: 'rescue-form', fields: { areaId:'rescue-area', peopleCount:'rescue-count', notes:'rescue-notes' } },
  { form: 'order-form', fields: { title:'order-title', summary:'order-summary' } },
  { form: 'map-feature-form', fields: { name:'feature-name', latitude:'feature-lat', longitude:'feature-lng' },
    endpoint:'/api/ban-do', payload: v => ({ name:v.name, published:false,
      geometry:{ type:'Point', coordinates:[v.longitude ? Number(v.longitude) : NaN, v.latitude ? Number(v.latitude) : NaN] } }) }
];
export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === ',') { row.push(field); field = ''; }
    else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); if (row.some(x => x.trim())) rows.push(row);
      row = []; field = '';
    } else field += c;
  }
  if (quoted) throw new Error('Dấu ngoặc kép trong CSV chưa đóng.');
  row.push(field); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
for (const config of csvForms) {
  const form = document.getElementById(config.form);
  if (!form) continue;
  const keys = Object.keys(config.fields);
  const panel = document.createElement('details'); panel.className = 'csv-panel';
  const summary = document.createElement('summary'); summary.textContent = 'Nhập từ tệp CSV';
  const download = document.createElement('button'); download.type = 'button'; download.className = 'secondary';
  download.textContent = 'Tải file mẫu';
  download.onclick = () => {
    const url = URL.createObjectURL(new Blob(['\uFEFF' + keys.map(key => csvLabels[key] || key).join(',') + '\r\n'], { type:'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = config.form + '.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.csv,text/csv';
  input.setAttribute('aria-label', 'Chọn file CSV');
  const status = document.createElement('p'); status.setAttribute('role','status');
  const action = document.createElement('button'); action.type = 'button'; action.textContent = config.endpoint ? 'Nhập danh mục' : 'Điền vào biểu mẫu';
  action.disabled = true;
  let records = [];
  input.onchange = async () => {
    records = []; action.disabled = true;
    try {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 1000000) throw new Error('File tối đa 1 MB.');
      const [rawHeader, ...rows] = parseCsv(await file.text());
      const header = rawHeader?.map(csvColumnKey);
      if (!header || keys.some(key => !header.map(x => x.trim()).includes(key))) throw new Error('Tên cột chưa khớp file mẫu.');
      if (!rows.length || rows.length > 500) throw new Error('Chọn từ 1 đến 500 dòng dữ liệu.');
      records = rows.map(row => Object.fromEntries(keys.map(key => [key, (row[header.findIndex(h => h.trim() === key)] || '').trim()])));
      status.textContent = records.length + ' dòng. ' + (config.endpoint ? 'Kiểm tra file trước khi nhập.' : 'Sẽ điền dòng đầu để bạn xem lại.');
      action.disabled = false;
    } catch (error) { status.textContent = error.message; }
  };
  action.onclick = async () => {
    if (!records.length) return;
    if (!config.endpoint) {
      for (const key of keys) document.getElementById(config.fields[key]).value = records[0][key];
      status.textContent = 'Đã điền dòng đầu. Kiểm tra và hoàn tất biểu mẫu.';
      return;
    }
    if (!confirm('Nhập ' + records.length + ' dòng vào danh mục?')) return;
    action.disabled = true;
    let done = 0;
    for (const record of records) {
      try {
        const payload = config.payload(record);
        if (config.form === 'staff-form') {
          const area = document.getElementById('staff-area');
          const match = [...area.options].find(option => option.value === payload.areaId ||
            option.dataset.code === payload.areaId || option.textContent === payload.areaId);
          if (payload.areaId && !match) throw new Error('Không tìm thấy tổ phụ trách.');
          payload.areaId = match?.value || null;
        }
        const response = await fetch(config.endpoint, { method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify(payload) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Chưa nhập được.');
        done++;
      } catch (error) {
        records = records.slice(done);
        status.textContent = 'Đã nhập ' + done + ' dòng. Dừng tại dòng ' + (done + 2) + ' · ' + error.message;
        action.disabled = false; return;
      }
    }
    records = []; input.value = '';
    status.textContent = 'Đã nhập ' + done + ' dòng. Bấm Cập nhật để làm mới danh mục.';
  };
  panel.append(summary, download, input, action, status);
  form.insertAdjacentElement('afterend', panel);
}
