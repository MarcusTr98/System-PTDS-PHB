const accountPreview = document.getElementById('account-preview');
const accountDialog = document.getElementById('account-dialog');
const previewRole = document.getElementById('preview-role');
const previewName = document.getElementById('preview-name');
const previewNames = {
  guest: 'Khách',
  commander: 'Chỉ huy trưởng / Admin mẫu',
  deputy: 'Chỉ huy phó mẫu',
  secretary: 'Thư ký mẫu',
  recipient: 'Người nhận lệnh mẫu'
};
function showAccountPreview(role) {
  const name = previewNames[role];
  document.body.classList.toggle("guest-preview", role === "guest");
  if (role !== "guest") { accountDialog.close(); location.hash = role === "recipient" ? "page/recipient-preview" : "page/overview"; }
  document.getElementById('accounts-preview-link').hidden = role !== 'commander';
  previewRole.value = role;
  previewName.textContent = name;
  document.getElementById('preview-login').hidden = role !== 'guest';
  document.getElementById('preview-show').hidden = role !== 'guest';
  document.getElementById('preview-reset').hidden = role === 'guest';
  document.getElementById('account-title').textContent = role === 'guest' ? 'Tài khoản' : 'Hồ sơ mẫu';
  accountPreview.textContent = role === 'guest' ? 'Tài khoản' : 'Hồ sơ · ' + name;
}
accountPreview.addEventListener('click', () => accountDialog.showModal());
document.getElementById('preview-show').addEventListener('click', () => showAccountPreview(previewRole.value));
document.getElementById('preview-reset').addEventListener('click', () => showAccountPreview('guest'));

showAccountPreview('guest');
document.getElementById('guest-login').addEventListener('click', () => accountDialog.showModal());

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
    if (!rows.length) publicAreaList.textContent = 'Chưa có tổ dân phố.';
  } catch {
    publicAreaList.textContent = 'Chưa tải được danh mục. Vui lòng thử lại.';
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

const sampleForm = document.getElementById('profile-sample-form');
const sampleList = document.getElementById('profile-sample-list');
const sampleArea = document.getElementById('profile-sample-area');
fetch('/api/to-dan-pho').then(response => response.json()).then(payload => {
  const rows = Array.isArray(payload) ? payload : payload.data;
  for (const area of rows || []) sampleArea.add(new Option(area.name, area.code));
}).catch(() => {});
sampleForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = document.getElementById('profile-sample-name').value.trim();
  if (!name) return;
  const role = document.getElementById('profile-sample-role').value;
  const area = sampleArea.value ? sampleArea.selectedOptions[0].textContent : 'Toàn phường / chưa chọn';
  const item = document.createElement('li');
  item.textContent = name + ' · ' + role + ' · ' + area;
  sampleList.append(item);
  document.getElementById('profile-sample-status').textContent = 'Đã thêm hồ sơ mẫu trong phiên này.';
  sampleForm.reset();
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
    list.textContent = 'Chưa tải được danh mục. Vui lòng thử lại.';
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
