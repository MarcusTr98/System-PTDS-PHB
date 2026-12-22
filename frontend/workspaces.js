const workspaceGroups = {
  'Chỉ huy trưởng': [['overview','Tổng quan địa bàn'],['orders','Theo dõi lệnh'],['staff','Cán bộ và phân công']],
  'Chỉ huy phó': [['overview','Tổng quan địa bàn'],['orders','Theo dõi lệnh']],
  'Thư ký': [['orders','Tổng hợp lệnh'],['notifications','Thông báo'],['staff','Danh mục cán bộ']],
  'Trực ban': [['rescue','Tiếp nhận cầu cứu'],['notifications','Thông báo'],['overview','Tổng quan']],
  'Tổ trưởng': [['orders','Xem xác nhận và báo cáo'],['notifications','Thông báo']],
  'Quản lý điểm': [['sites','Ghi lượt và nhu cầu'],['notifications','Thông báo']]
};
const workspaceRole = document.getElementById('workspace-role');
for (const name of Object.keys(workspaceGroups)) workspaceRole.add(new Option(name, name));
function renderWorkspace() {
  const links = document.getElementById('role-workspace-links');
  links.replaceChildren();
  document.getElementById('role-workspace-title').textContent = 'Công việc · ' + workspaceRole.value;
  for (const [page, label] of workspaceGroups[workspaceRole.value] || []) {
    const link = document.createElement('a');
    link.href = '#page/' + page; link.textContent = label; links.append(link);
  }
}
workspaceRole.addEventListener('change', renderWorkspace);
renderWorkspace();
const groupMetrics = {
  'Chỉ huy trưởng': [['sos','Tin đang mở'],['orders','Lệnh đã phát'],['people','Người tại điểm']],
  'Chỉ huy phó': [['sos','Tin đang mở'],['orders','Lệnh đã phát']],
  'Thư ký': [['orders','Lệnh đã phát']],
  'Trực ban': [['sos','Tin đang mở']],
  'Tổ trưởng': [['orders','Lệnh đã phát']],
  'Quản lý điểm': [['people','Người tại điểm']]
};
let workspaceRequest = 0;
async function loadWorkspaceSummary() {
  const request = ++workspaceRequest;
  const summary = document.getElementById('workspace-summary');
  const metrics = groupMetrics[workspaceRole.value] || [];
  summary.textContent = 'Đang tải số liệu…';
  try {
    const response = await fetch('/api/dieu-hanh/chi-so');
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (request !== workspaceRequest) return;
    summary.replaceChildren();
    for (const [key, label] of metrics) {
      const item = document.createElement('article');
      const title = document.createElement('span'); title.textContent = label;
      const value = document.createElement('strong'); value.textContent = result.data[key];
      item.append(title, value); summary.append(item);
    }
  } catch {
    if (request === workspaceRequest) summary.textContent = 'Chưa tải được số liệu sự kiện.';
  }
}
workspaceRole.addEventListener('change', loadWorkspaceSummary);
window.addEventListener('hashchange', () => {
  if (location.hash === '#page/workspaces') loadWorkspaceSummary();
});
if (location.hash === '#page/workspaces') loadWorkspaceSummary();
