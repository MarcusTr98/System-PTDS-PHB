import {csvDownload} from '../data/data-exchange.js';
import {map} from '../core/app.js';
import {ask} from '../core/ui.js';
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
    for (const item of data) reportIncident.add(new Option(item.name+' · '+new Date(item.starts_at).toLocaleString('vi-VN')+' · '+(item.status==='dang_dien_ra'?'Đang mở':'Đã kết thúc'), item.id));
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
    for (const value of values) row.insertCell().textContent = value ?? '—';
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
const caution='Một người có thể xuất hiện trong nhiều tin. Không cộng tin ghi hộ với tin người dân gửi. Số đang trú tính riêng bằng lượt đến trừ lượt đi.';
function sections({sites,reports,areas}) {
  const check=s=>{
    const current=s.arrivals-s.departures;
    if(current<0||s.qr<0||s.manual<0||current!==s.manual)return 'Kiểm tra lượt';
    if(s.capacity==null)return 'Cần xác nhận';
    return current>s.capacity?'Vượt sức chứa':current===s.capacity?'Đã đầy':'Còn '+(s.capacity-current)+' chỗ';
  };
  return [
    ['Tin người dân theo tổ',['Tổ dân phố','Số tin','Còn cần hỗ trợ (người)','Đã hỗ trợ (người)','An toàn (người)','Tin thiếu tọa độ'],
      areas.map(a=>[a.name,a.tickets,a.waiting,a.done,a.safe,a.noLocation])],
    ['Đối soát điểm sơ tán',['Mã','Điểm','Sức chứa','Đến','Đi','Đang trú','Tự khai QR (riêng)','Cán bộ xác nhận','Đối soát'],
      sites.map(s=>[s.code,s.name,s.capacity??'Chưa rõ',s.arrivals,s.departures,s.arrivals-s.departures,s.qr,s.manual,check(s)])],
    ['Tin cán bộ ghi hộ',['Trạng thái','Số tin','Số người đã khai','Tin thiếu số người'],
      reports.map(r=>[reportLabels[r.status]||r.status,r.count,r.people??'Chưa rõ',r.missing])]
  ];
}
function reconcile(data){
  const heading=document.createElement('h3');
  heading.textContent='Đối soát theo sự kiện';
  const note=document.createElement('p');
  note.className='report-note';
  note.textContent=caution;
  reportContent.append(heading,note);
  for(const [title,headers,rows] of sections(data)){
    if(!rows.length)continue;
    const block=document.createElement('details'),label=document.createElement('summary');
    label.textContent=title+' · '+rows.length;
    const wrap=document.createElement('div');
    wrap.className='report-scroll';
    if(rows.length)wrap.append(reportTable(headers,rows));
    block.open=rows.length>0;
    block.append(label,wrap);
    reportContent.append(block);
  }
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
  reportContent.append(title,publish,reportTable(['Theo tin khai báo','Số người'],summary(data)),search,filter,list);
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
    const { incident, sites, updatedAt } = reportData;
    if(document.body.dataset.page==='reports'){
      const shared=document.getElementById('shared-map');
      shared.hidden=incident.status!=='dang_dien_ra';
      if(!shared.hidden)requestAnimationFrame(()=>map.invalidateSize());
    }
    reportStatus.textContent = incident.name + ' · Cập nhật ' + new Date(updatedAt).toLocaleString('vi-VN');
    reconcile(reportData);
    window.dispatchEvent(new CustomEvent('reportloaded',{detail:{incident,sites,revision:reportData.revision,totals:summary(reportData)}}));
    showCitizens(reportData);
    exportReport.disabled = false;
  } catch (error) { if (request === reportRequest) reportStatus.textContent = error.message || 'Chưa tải được báo cáo.'; }
}
document.getElementById('refresh-report').onclick = loadReportIncidents;
reportIncident.onchange = loadPreliminaryReport;
window.addEventListener('reportschanged',loadReportIncidents);
window.addEventListener('pagechanged', () => {
  if (document.body.dataset.group==='command' && location.hash === '#page/reports') loadReportIncidents();
});
exportReport.onclick = async () => {
  if (!reportData) return;
  const rows = [
    ['Báo cáo sơ bộ', reportData.incident.name],
    ['Thời điểm tổng hợp', new Date(reportData.updatedAt).toLocaleString('vi-VN')],
    ['Theo tin khai báo','Số người'], ...summary(reportData), [],
    ['Mã sự kiện',reportData.incident.id], [caution],
    ...sections(reportData).flatMap(([title,headers,rows])=>[[],[title],headers,...rows])
  ];
  try{await csvDownload('bao-cao-'+reportData.incident.id.slice(0,8)+'-'+new Date(reportData.updatedAt).toISOString().slice(0,10).replaceAll('-','')+'.csv',rows,'reports',reportData.incident.id);}
  catch(error){reportStatus.textContent=error.message;}
};
