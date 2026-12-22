import {ask} from './ui.js';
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
function summary({citizens,sites}) {
  const count = predicate => citizens.filter(predicate).reduce((n,r)=>n+r.people_count,0);
  return [
    ['Báo an toàn',count(r=>r.status==='an_toan')],
    ['Tổng cần hỗ trợ',count(r=>r.status==='can_ho_tro')],
    ['Đã hoàn thành hỗ trợ',count(r=>r.completed_at)],
    ['Còn cần hỗ trợ',count(r=>r.status==='can_ho_tro' && !r.completed_at)],
    ['Đang trú ẩn',sites.reduce((n,s)=>n+s.arrivals-s.departures,0)]
  ];
}
function showCitizens(data) {
  const title = document.createElement('h3');
  title.textContent='Tình hình theo tin người dân gửi';
  const search=document.createElement('input');
  search.type='search';
  search.placeholder='Tìm mã tin, tổ, mốc vị trí, nội dung';
  search.setAttribute('aria-label',search.placeholder);
  const filter=document.createElement('select');
  filter.setAttribute('aria-label','Lọc tình trạng');
  for (const label of ['Tất cả','An toàn','Cần hỗ trợ','Đã hoàn thành']) filter.add(new Option(label,label));
  const list=document.createElement('div');
  list.style.overflowX='auto';
  function render() {
    const rows=[];
    for(const r of data.citizens) {
      const status=r.completed_at?'Đã hoàn thành':r.status==='an_toan'?'An toàn':'Cần hỗ trợ';
      if(filter.selectedIndex && filter.value!==status) continue;
      const row=[status,r.people_count,r.area,r.landmark,r.details,r.latitude==null?'':r.latitude+', '+r.longitude,r.id];
      if(row.join(' ').toLowerCase().includes(search.value.trim().toLowerCase())) rows.push(row);
    }
    const table=reportTable(['Trạng thái','Người','Tổ','Mốc','Thông tin','Tọa độ','Mã tin','Cập nhật'],rows);
    rows.forEach(([status,count,,,,,id],i)=>{
      const cell=table.tBodies[0].rows[i].insertCell();
      if(status!=='Cần hỗ trợ'||data.incident.status!=='dang_dien_ra') return;
      const button=document.createElement('button');
      button.textContent='Hoàn thành';
      button.onclick=async()=>{
        if(!await ask('Đã hỗ trợ xong toàn bộ '+count+' người trong tin này?')) return;
        button.disabled=true;
        try {
          const response=await fetch('/api/dieu-hanh/trang-thai/'+id,{method:'POST',
            headers:{'Content-Type':'application/json','X-Incident-Id':data.incident.id},body:'{}'});
          if(!response.ok) throw Error((await response.json()).message);
          await loadPreliminaryReport();
        } catch(error) { reportStatus.textContent=error.message; button.disabled=false; }
      };
      cell.append(button);
    });
    list.replaceChildren(rows.length?table:'Không có tin phù hợp.');
  }
  search.oninput=filter.onchange=render;
  render();
  const publish=document.createElement('button');
  publish.textContent='Soạn thông báo cho người dân';
  publish.onclick=()=>{
    location.hash='page/workspaces';
    window.addEventListener('pagechanged',()=>requestAnimationFrame(()=>{
      document.getElementById('notice-title').focus();
      document.getElementById('public-notice-form').scrollIntoView({block:'center'});
    }),{once:true});
  };
  const note=document.createElement('p');
  note.className='report-note';
  note.textContent='Số người có thể trùng giữa các tin. Số đang trú ẩn tính riêng theo lượt đến và đi.';
  reportContent.append(title,publish,reportTable(['Theo tin khai báo','Số người'],summary(data)),
    note,search,filter,list);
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
    window.dispatchEvent(new CustomEvent('reportloaded',{detail:{incident,sites,totals:summary(reportData)}}));
    showCitizens(reportData);
    reportContent.append(siteTitle, reportTable(['Mã điểm','Tên điểm','Sức chứa','Người đến','Người đi','Hiện có'],
      sites.map(s => [s.code,s.name,s.capacity,s.arrivals,s.departures,s.arrivals-s.departures])),
      rescueTitle, reportTable(['Trạng thái','Số tin'], reports.map(r => [reportLabels[r.status] || r.status,r.count])));
    exportReport.disabled = false;
  } catch (error) { if (request === reportRequest) reportStatus.textContent = error.message || 'Chưa tải được báo cáo.'; }
}
document.getElementById('refresh-report').onclick = loadReportIncidents;
reportIncident.onchange = loadPreliminaryReport;
window.addEventListener('hashchange', () => {
  if (document.body.dataset.group==='command' && location.hash === '#page/reports') loadReportIncidents();
});
if (document.body.dataset.group==='command' && location.hash === '#page/reports') loadReportIncidents();
exportReport.onclick = () => {
  if (!reportData) return;
  const rows = [
    ['Báo cáo sơ bộ', reportData.incident.name],
    ['Thời điểm tổng hợp', new Date(reportData.updatedAt).toLocaleString('vi-VN')],
    ['Theo tin khai báo','Số người'], ...summary(reportData), [],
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
