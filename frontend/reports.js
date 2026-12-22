const reportStatus = document.getElementById('report-status');
const reportContent = document.getElementById('report-content');
const exportReport = document.getElementById('export-report');
let reportData = null;
let reportRequest = 0;
const reportIncident = document.getElementById('report-incident');
async function loadReportIncidents() {
  try {
    const response = await fetch('/api/bao-cao/su-kien');
    if (!response.ok) throw new Error();
    const { data } = await response.json();
    const selected = reportIncident.value;
    reportIncident.replaceChildren();
    for (const item of data) reportIncident.add(new Option(item.name, item.id));
    if (data.some(item => item.id === selected)) reportIncident.value = selected;
    if (!data.length) { reportStatus.textContent = 'Chưa có sự kiện để tổng hợp.'; return; }
    await loadPreliminaryReport();
  } catch { reportStatus.textContent = 'Chưa tải được danh sách sự kiện.'; }
}
const reportLabels = { moi_nhan:'Mới nhận', dang_xac_minh:'Đang xác minh', da_phan_cong:'Đã phân công', da_ket_thuc:'Đã kết thúc' };
function reportTable(headers, rows) {
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for (const title of headers) {
    const cell = document.createElement('th'); cell.textContent = title; head.append(cell);
  }
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value ?? 'Chưa có';
  }
  return table;
}
async function loadPreliminaryReport() {
  const request = ++reportRequest;
  reportData = null; exportReport.disabled = true;
  if (!reportIncident.value) { reportStatus.textContent = 'Chọn sự kiện để tổng hợp.'; return; }
  reportContent.replaceChildren(); reportStatus.textContent = 'Đang tổng hợp…';
  try {
    const response = await fetch('/api/bao-cao/so-bo?incident=' + encodeURIComponent(reportIncident.value));
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Chưa tải được báo cáo.');
    if (request !== reportRequest) return;
    reportData = result.data;
    const { incident, sites, reports, updatedAt } = reportData;
    reportStatus.textContent = incident.name + ' · Cập nhật ' + new Date(updatedAt).toLocaleString('vi-VN');
    const siteTitle = document.createElement('h3'); siteTitle.textContent = 'Số người tại các điểm';
    const rescueTitle = document.createElement('h3'); rescueTitle.textContent = 'Cầu cứu theo trạng thái';
    reportContent.append(siteTitle, reportTable(['Mã điểm','Tên điểm','Sức chứa','Người đến','Người đi','Hiện có'],
      sites.map(s => [s.code,s.name,s.capacity,s.arrivals,s.departures,s.arrivals-s.departures])),
      rescueTitle, reportTable(['Trạng thái','Số tin'], reports.map(r => [reportLabels[r.status] || r.status,r.count])));
    exportReport.disabled = false;
  } catch (error) { if (request === reportRequest) reportStatus.textContent = error.message || 'Chưa tải được báo cáo.'; }
}
document.getElementById('refresh-report').onclick = loadReportIncidents;
reportIncident.onchange = loadPreliminaryReport;
window.addEventListener('hashchange', () => {
  if (location.hash === '#page/reports') loadReportIncidents();
});
if (location.hash === '#page/reports') loadReportIncidents();
exportReport.onclick = () => {
  if (!reportData) return;
  const rows = [
    ['Báo cáo sơ bộ', reportData.incident.name],
    ['Thời điểm tổng hợp', new Date(reportData.updatedAt).toLocaleString('vi-VN')],
    ['Mã điểm','Tên điểm','Sức chứa','Người đến','Người đi','Hiện có'],
    ...reportData.sites.map(s => [s.code,s.name,s.capacity,s.arrivals,s.departures,s.arrivals-s.departures]),
    [], ['Trạng thái cầu cứu','Số tin'],
    ...reportData.reports.map(r => [reportLabels[r.status] || r.status,r.count])
  ];
  const csv = rows.map(row => row.map(value => '"' + String(value ?? '').replace(/"/g,'""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type:'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = 'bao-cao-so-bo.csv'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
