async function loadList(url, id) {
  const response = await fetch(url);
  const body = await response.json();
  if (!response.ok) throw new Error(body.message);
  const list = document.getElementById(id);
  list.replaceChildren();
  for (const item of body.data) {
    const row = document.createElement('li');
    row.textContent = item.code + ' · ' + item.name;
    list.append(row);
  }
  if (!body.data.length) {
    const row = document.createElement('li');
    row.textContent = 'Chưa có dữ liệu.';
    list.append(row);
  }
}
async function refresh() {
  const status = document.getElementById('status');
  status.textContent = 'Đang tải dữ liệu…';
  try {
    await Promise.all([loadList('/api/to-dan-pho', 'areas'), loadList('/api/diem-so-tan', 'sites')]);
    status.textContent = 'Đã cập nhật danh mục.';
  } catch (error) {
    status.textContent = error.message || 'Chưa kết nối được hệ thống.';
  }
}
document.getElementById('refresh').addEventListener('click', refresh);
refresh();
