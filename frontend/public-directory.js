const publicAreaList = document.getElementById('public-area-list');
async function loadPublicAreas() {
  publicAreaList.textContent = 'Đang tải danh mục…';
  try {
    const response = await fetch('/api/to-dan-pho');
    if (!response.ok) throw new Error('Không tải được danh mục');
    const payload = await response.json();
    const rows = Array.isArray(payload) ? payload : payload.data;
    if (!Array.isArray(rows)) throw new Error('Dữ liệu chưa sẵn sàng');
    publicAreaList.replaceChildren();
    for (const row of rows) {
      const item = document.createElement('li');
      item.textContent = row.name;
      publicAreaList.append(item);
    }
    if (!rows.length) publicAreaList.textContent = 'Chưa có dữ liệu tổ dân phố.';
  } catch {
    publicAreaList.replaceChildren();
    const item = document.createElement('li');
    item.textContent = 'Chưa tải được danh sách. Kiểm tra kết nối rồi mở lại mục này.';
    publicAreaList.append(item);
  }
}
document.getElementById('public-areas-open').addEventListener('click', () => {
  const directory = document.getElementById('public-areas');
  directory.open = true;
  directory.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.getElementById('public-areas').addEventListener('toggle', event => {
  if (event.currentTarget.open) loadPublicAreas();
});

async function loadPublicSites() {
  const list = document.getElementById('public-site-list');
  list.textContent = 'Đang tải danh mục…';
  try {
    const response = await fetch('/api/diem-so-tan');
    if (!response.ok) throw new Error('Không tải được danh mục');
    const payload = await response.json();
    const rows = Array.isArray(payload) ? payload : payload.data;
    if (!Array.isArray(rows)) throw new Error('Dữ liệu chưa sẵn sàng');
    list.replaceChildren();
    for (const site of rows) {
      const item = document.createElement('li');
      item.textContent = site.name + (site.address ? ' · ' + site.address : '');
      list.append(item);
    }
    if (!rows.length) list.textContent = 'Chưa có điểm trong danh mục.';
  } catch {
    list.replaceChildren();
    const item = document.createElement('li');
    item.textContent = 'Chưa tải được danh sách. Kiểm tra kết nối rồi mở lại mục này.';
    list.append(item);
  }
}
document.getElementById('public-sites-open').addEventListener('click', () => {
  const directory = document.getElementById('public-sites');
  directory.open = true;
  directory.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.getElementById('public-sites').addEventListener('toggle', event => {
  if (event.currentTarget.open) loadPublicSites();
});
async function loadPublicNotices() {
  const list = document.getElementById('public-notices');
  list.textContent = 'Đang tải…';
  try {
    const response = await fetch('/api/thong-bao-cong-khai');
    if (!response.ok) throw new Error();
    const { data } = await response.json();
    list.replaceChildren();
    if (!data.length) list.textContent = 'Chưa có thông báo được công bố.';
    for (const notice of data) {
      const card = document.createElement('article'); card.className = 'notice-card';
      const title = document.createElement('h3'); title.textContent = notice.title;
      const time = document.createElement('small'); time.textContent = new Date(notice.published_at).toLocaleString('vi-VN');
      const body = document.createElement('p'); body.textContent = notice.body;
      card.append(title, time, body); list.append(card);
    }
  } catch { list.textContent = 'Chưa tải được thông báo. Kiểm tra kết nối rồi thử lại.'; }
}
document.getElementById('public-notice-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = document.getElementById('notice-status');
  try {
    const response = await fetch('/api/thong-bao-cong-khai', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: document.getElementById('notice-title').value, body: document.getElementById('notice-body').value })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    status.textContent = result.message; form.reset();
    await loadPublicNotices();
  } catch (error) { status.textContent = error.message || 'Chưa công bố được.'; }
});
export { loadPublicNotices };

document.getElementById('public-notices-link').addEventListener('click', event => {
  event.preventDefault();
  document.getElementById('public-notices').scrollIntoView({ block: 'start' });
});
