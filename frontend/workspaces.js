import { getData } from './core.js';

// Mã vai trò lấy từ danh mục work_roles. Nhãn hiển thị do danh mục cung cấp.
const tasks = {
  CHI_HUY_TRUONG: { links:[['overview','Tổng quan địa bàn'],['orders','Theo dõi lệnh'],['staff','Cán bộ và phân công']], metrics:['sos','orders','people'] },
  CHI_HUY_PHO: { links:[['overview','Tổng quan địa bàn'],['orders','Theo dõi lệnh']], metrics:['sos','orders'] },
  TRUC_BAN: { links:[['rescue','Tiếp nhận cầu cứu'],['notifications','Thông báo'],['overview','Tổng quan']], metrics:['sos'] },
  TO_TRUONG: { links:[['orders','Xem xác nhận và báo cáo'],['notifications','Thông báo']], metrics:['orders'] },
  DOI_HO_TRO: { links:[['rescue','Theo dõi tin'],['notifications','Thông báo']], metrics:['sos'] },
  QUAN_LY_DIEM: { links:[['sites','Ghi lượt và nhu cầu'],['notifications','Thông báo']], metrics:['people'] }
};
const labels = { sos:'Tin đang mở', orders:'Lệnh đã phát', people:'Người tại điểm' };
const role = document.getElementById('workspace-role');
let roleRequest = 0;
let summaryRequest = 0;

function renderWorkspace() {
  const links = document.getElementById('role-workspace-links');
  links.replaceChildren();
  document.getElementById('role-workspace-title').textContent = 'Công việc · ' + (role.selectedOptions[0]?.textContent || 'Vai trò');
  for (const [page, label] of tasks[role.value]?.links || []) {
    const link = document.createElement('a');
    link.href = '#page/' + page; link.textContent = label; links.append(link);
  }
}
export async function loadWorkspaceSummary() {
  const request = ++summaryRequest;
  const summary = document.getElementById('workspace-summary');
  const metrics = tasks[role.value]?.metrics || [];
  summary.textContent = 'Đang tải số liệu…';
  try {
    const result = await getData('/api/dieu-hanh/chi-so');
    if (request !== summaryRequest) return;
    summary.replaceChildren();
    for (const key of metrics) {
      const item = document.createElement('article');
      const title = document.createElement('span'); title.textContent = labels[key];
      const value = document.createElement('strong'); value.textContent = result.data[key];
      item.append(title, value); summary.append(item);
    }
  } catch {
    if (request === summaryRequest) summary.textContent = 'Chưa tải được số liệu sự kiện.';
  }
}
export async function loadWorkspace() {
  const request = ++roleRequest;
  const result = await getData('/api/danh-muc/vai-tro');
  if (request !== roleRequest) return;
  const selected = role.value;
  role.replaceChildren();
  for (const item of result.data) role.add(new Option(item.name, item.code));
  if (result.data.some(item => item.code === selected)) role.value = selected;
  renderWorkspace();
  await loadWorkspaceSummary();
}
role.addEventListener('change', () => { renderWorkspace(); void loadWorkspaceSummary(); });
