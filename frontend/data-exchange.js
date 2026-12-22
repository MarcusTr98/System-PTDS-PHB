function csvDownload(filename, rows) {
  const csv = rows.map(row => row.map(value => '"' + String(value ?? '').replace(/"/g,'""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type:'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const exports = [
  { anchor:'site-form', title:'Xuất danh mục điểm sơ tán', path:'/api/tong-quan',
    rows: data => [['Mã','Tên','Địa chỉ','Sức chứa','Vĩ độ','Kinh độ'], ...data.sites.map(x => [x.code,x.name,x.address,x.capacity,x.latitude,x.longitude])] },
  { anchor:'team-form', title:'Xuất danh mục đội', path:'/api/danh-muc/doi',
    rows: data => [['Tên'], ...data.data.map(x => [x.name])] },
  { anchor:'staff-form', title:'Xuất danh mục cán bộ', path:'/api/dieu-hanh/can-bo',
    rows: data => [['Họ tên','Vai trò'], ...data.staff.map(x => [x.name,x.roles.join(', ')])] },
  { anchor:'area-search', title:'Xuất danh mục địa bàn', path:'/api/to-dan-pho',
    rows: data => [['Mã','Tên'], ...data.data.map(x => [x.code,x.name])] },
  { anchor:'map-feature-form', title:'Xuất đối tượng bản đồ', path:'/api/ban-do',
    rows: data => [['Tên','Biểu tượng','Hình học','Công khai'], ...data.data.map(x => [x.name,x.symbol,JSON.stringify(x.geometry),x.published])] }
];
for (const item of exports) {
  const anchor = document.getElementById(item.anchor);
  if (!anchor) continue;
  const row = document.createElement('div'); row.className = 'data-exchange';
  const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary';
  button.textContent = item.title + ' CSV';
  const status = document.createElement('span'); status.setAttribute('role','status');
  button.onclick = async () => {
    button.disabled = true;
    try {
      const response = await fetch(item.path);
      if (!response.ok) throw new Error();
      csvDownload(item.anchor + '.csv', item.rows(await response.json()));
      status.textContent = 'Đã tạo tệp tải xuống.';
    } catch { status.textContent = 'Chưa xuất được dữ liệu.'; }
    finally { button.disabled = false; }
  };
  row.append(button,status);
  if (anchor.matches('form')) anchor.insertAdjacentElement('afterend',row);
  else anchor.closest('label')?.insertAdjacentElement('afterend',row);
}
