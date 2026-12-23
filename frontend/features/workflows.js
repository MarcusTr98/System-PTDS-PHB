import {ask} from '../core/ui.js';
import { el, getData, postRescue, state } from '../core/core.js';
import { refresh } from '../core/app.js';
import { savePendingRescue } from '../data/offline.js';
import { ViewData } from '../core/view-data.js';
let rescueRows = [];
let orderRows = [];
let rescueCoordinates = null;
const priorityLabels={khan_cap:'Khẩn cấp',cao:'Ưu tiên cao',thuong:'Thường',thap:'Ưu tiên thấp'};
const rescueLabels = { moi_nhan: 'Mới nhận', dang_xac_minh: 'Đang xác minh', da_phan_cong: 'Đã phân công', da_ket_thuc: 'Đã kết thúc' };
function renderRescueSummary() {
  const container = el('rescue-summary');
  container.replaceChildren();
  const max = Math.max(1, rescueRows.length);
  for (const [status, label] of Object.entries(rescueLabels)) {
    const count = rescueRows.filter(row => row.status === status).length;
    const row = document.createElement('div');
    row.className = 'summary-item';
    const text = document.createElement('span'); text.textContent = label + ' · ' + count;
    const track = document.createElement('div'); track.className = 'summary-track';
    const bar = document.createElement('div'); bar.className = 'summary-fill';
    bar.style.width = (count / max * 100) + '%';
    track.append(bar); row.append(text, track); container.append(row);
  }
  el('summary-updated').textContent = 'Cập nhật ' + new Date().toLocaleTimeString('vi-VN');
}
export async function loadRescueSummary() {
  if(import.meta.env?.PROD)return (await import('../src/composables/useDispatch.js')).loadRescues(true);
  const reports = await getData('/api/dieu-hanh/cau-cuu');
  rescueRows = reports.data;
  renderRescueSummary();
}
export async function loadRescues() {
  if(import.meta.env?.PROD)return (await import('../src/composables/useDispatch.js')).loadRescues();
  const [reports, teams] = await Promise.all([getData('/api/dieu-hanh/cau-cuu'), getData('/api/dieu-hanh/doi')]);
  rescueRows = reports.data;
  renderRescueSummary();
  renderRescues(teams.data);
}
let rescueTeams = [];
function renderRescues(teams = rescueTeams) {
  rescueTeams = teams;
  const list = el('rescue-list');
  const drafts=new Map([...list.querySelectorAll('textarea')].map(t=>[t.dataset.ticket,t.value]));
  list.replaceChildren();
  const labels = { moi_nhan: 'Mới nhận', dang_xac_minh: 'Đang xác minh', da_phan_cong: 'Đã phân công', da_ket_thuc: 'Đã kết thúc' };
  const actions = { moi_nhan: ['xac_minh', 'Xác minh'], dang_xac_minh: ['phan_cong', 'Phân công'], da_phan_cong: ['ket_thuc', 'Kết thúc'] };
  const statusFilter = el('rescue-filter-status').value;
  const areaFilter = el('rescue-filter-area').value;
  const filtered = ViewData.filterReports(rescueRows, { status: statusFilter, area: areaFilter, date: el('rescue-filter-date').value });
  el('rescue-filter-count').textContent = filtered.length + ' / ' + rescueRows.length + ' tin';
  if (!filtered.length) list.textContent = 'Chưa có tin phù hợp.';
  for (const report of filtered) {
    const card = document.createElement('article');
    card.className = 'rescue-card';
    const title = document.createElement('strong');
    title.textContent = (labels[report.status] || report.status) + ' · ' + (report.area_name || 'Chưa xác định tổ');
    const detail = document.createElement('p');
    detail.textContent = report.notes + ' · ' + report.people_count + ' người' + (report.team_name ? ' · ' + report.team_name : '');
    const time = document.createElement('small'); time.className = 'muted';
    time.textContent = new Date(report.received_at).toLocaleString('vi-VN');
    card.id='ticket-'+report.id;
    if(report.citizen_report_id)title.textContent+=' · Tin dân gửi';
    if(report.landmark)detail.textContent+=' · '+report.landmark;
    if(report.outcome)detail.textContent+=' · Kết quả: '+report.outcome;
    const badge=document.createElement('span');
    badge.className='ticket-priority';
    badge.dataset.level=report.priority;
    badge.textContent=priorityLabels[report.priority]||'Chưa phân loại';
    card.append(badge,title, time, detail);
    const action = actions[report.status];
    if (action) {
      let team,outcome;
      if(action[0]==='ket_thuc'){
        outcome=document.createElement('textarea');
        outcome.dataset.ticket=report.id;
        outcome.value=drafts.get(report.id)||'';
        outcome.required=true;outcome.maxLength=500;
        outcome.placeholder='Kết quả hỗ trợ (bắt buộc)';
        outcome.setAttribute('aria-label','Kết quả hỗ trợ');
        card.append(outcome);
      }
      if (action[0] === 'phan_cong') {
        team = document.createElement('select');
        for (const item of teams) team.add(new Option(item.name, item.id));
        card.append(team);
      }
      const button = document.createElement('button');
      button.textContent = action[1];
      button.onclick = async () => {
        button.disabled = true;
        try {
          if(outcome&&!outcome.value.trim()){outcome.focus();throw Error('Nhập kết quả hỗ trợ trước khi kết thúc.');}
          await postRescue('/api/dieu-hanh/cau-cuu/' + report.id, { action: action[0], teamId: team?.value,outcome:outcome?.value });
          el('situation-refresh').click();
          el('rescue-status').textContent = 'Đã cập nhật tin.';
          await loadRescues();
        } catch (error) { await ask(error.message,true); button.disabled = false; }
      };
      card.append(button);
    }
    list.append(card);
  }
}
el('rescue-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!state.activeIncident) { el('rescue-status').textContent = 'Chưa mở sự kiện điều hành.'; return; }
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  if(button.disabled)return;
  button.disabled = true;
  const body = { operator:document.body.dataset.operator,incidentId: state.activeIncident?.id, requestId: crypto.randomUUID(), areaId: el('rescue-area').value||null,
    peopleCount: Number(el('rescue-count').value), notes: el('rescue-notes').value, priority:el('rescue-priority').value, latitude:rescueCoordinates?.latitude ?? null, longitude:rescueCoordinates?.longitude ?? null, landmark:el('rescue-landmark').value };
  try {
    const result = await postRescue('/api/dieu-hanh/cau-cuu', body);
    el('rescue-status').textContent = result.message;
    el('rescue-notes').value = ''; el('rescue-landmark').value = ''; rescueCoordinates = null;
    await loadRescues().catch(()=>{el('rescue-status').textContent='Đã ghi nhận. Chưa tải lại được danh sách.';});
  } catch (error) {
    if (error instanceof TypeError) {
      try{await savePendingRescue(body);}catch{
        el('rescue-status').textContent='Không lưu được trên máy. Giữ lại nội dung và thử lại.';return;
      }
      el('rescue-status').textContent = 'Tin đang chờ gửi. Chưa được tiếp nhận.';
      el('rescue-notes').value = '';el('rescue-landmark').value='';rescueCoordinates=null;
    } else el('rescue-status').textContent = error.message;
  }
  finally { button.disabled = false; }
});

if(!import.meta.env?.PROD){
el('rescue-filter-status').onchange = () => renderRescues();
el('rescue-filter-area').onchange = () => renderRescues();
el('rescue-filter-date').onchange = () => renderRescues();
}

export async function orderPost(path, body) {
  return postRescue(path, body);
}
export async function loadOrders() {
  if(import.meta.env?.PROD)return (await import('../src/composables/useDispatch.js')).loadOrders();
  const { data } = await getData('/api/dieu-hanh/lenh');
  orderRows = data;
  renderOrders();
}
function renderOrders() {
  const data = orderRows;
  const list = el('order-list');
  list.replaceChildren();
  const filter = el('order-filter-status').value;
  const area = el('order-filter-area').value;
  const date = el('order-filter-date').value;
  const filtered = ViewData.filterOrders(data, { status: filter, area, date });
  el('order-filter-count').textContent = filtered.length + ' / ' + data.length + ' lệnh';
  if (!filtered.length) list.textContent = 'Chưa có lệnh phù hợp.';
  const labels = { nhap: 'Bản nháp', da_duyet: 'Đã duyệt', da_phat: 'Đã phát', da_dong: 'Đã đóng' };
  for (const order of filtered) {
    const card = document.createElement('article');
    card.className = 'rescue-card';
    const title = document.createElement('strong');
    title.textContent = order.title + ' · ' + (labels[order.status] || order.status);
    const summary = document.createElement('p');
    summary.textContent = order.summary;
    card.append(title, summary);
    const act = async body => {
      try {
        await orderPost('/api/dieu-hanh/lenh/' + order.id, body);
        el('order-status').textContent = 'Đã cập nhật lệnh.';
        await loadOrders();
      } catch (error) { el('order-status').textContent = error.message; }
    };
    const addButton = (text, body, target) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.onclick = () => act(body);
      target.append(button);
    };
    if (order.status === 'nhap') {
      if(order.independent&&['admin','chihuypho'].includes(document.body.dataset.operator))addButton('Duyệt lệnh', { action: 'duyet' }, card);
      else card.append('Chờ chỉ huy khác duyệt lệnh. ');
      const cancel = document.createElement('button');
      cancel.type = 'button'; cancel.className = 'secondary'; cancel.textContent = 'Hủy bản nháp';
      cancel.onclick = async () => { if (await ask('Hủy bản nháp này?')) act({ action:'huy_nhap' }); };
      card.append(cancel);
    }
    if (order.status === 'da_duyet'&&['admin','chihuypho'].includes(document.body.dataset.operator)) addButton('Phát lệnh', { action: 'phat' }, card);
    for (const recipient of order.recipients) {
      const row = document.createElement('div');
      row.className = 'recipient';
      const text = document.createElement('p');
      text.textContent = recipient.areaName + ' · ' + (recipient.report ? 'Đã báo cáo' : recipient.acknowledgedAt ? 'Đã xác nhận' : 'Chưa xác nhận');
      if(recipient.ackBy)text.textContent+=' · '+(recipient.proxyAck?'Xác nhận hộ':'Tổ xác nhận')+' ('+recipient.ackBy+')';
      if(recipient.reportBy)text.textContent+=' · '+(recipient.proxyReport?'Báo cáo hộ':'Tổ báo cáo')+' ('+recipient.reportBy+')';
      if(recipient.report)text.textContent+=' · '+recipient.report;
      row.append(text);
      if (order.status === 'da_phat' && !recipient.acknowledgedAt)
        addButton('Ghi nhận hộ tổ', { action: 'xac_nhan', areaId: recipient.areaId }, row);
      else if (order.status === 'da_phat' && !recipient.report) {
        const input = document.createElement('input');
        input.placeholder = 'Nội dung báo cáo';
        input.required = true;
        input.maxLength = 2000;
        row.append(input);
        const button = document.createElement('button');
        button.textContent = 'Ghi báo cáo hộ tổ';
        button.onclick = () => act({ action: 'bao_cao', areaId: recipient.areaId, report: input.value });
        row.append(button);
      }
      card.append(row);
    }
    if (order.status === 'da_phat' && order.recipients.every(x => x.report))
      addButton('Đóng lệnh', { action: 'dong' }, card);
    list.append(card);
  }
}
if(!import.meta.env?.PROD){
el('order-filter-status').onchange = renderOrders;
el('order-filter-area').onchange = renderOrders;
el('order-filter-date').onchange = renderOrders;
}
el('order-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const areaIds = Array.from(el('order-areas').selectedOptions, option => option.value);
  try {
    if(!areaIds.length) throw Error('Chọn ít nhất một tổ nhận lệnh.');
    await orderPost('/api/dieu-hanh/lenh', { title: el('order-title').value, summary: el('order-summary').value, areaIds });
    el('order-status').textContent = 'Đã lưu lệnh nháp.';
    form.reset();
    await loadOrders();
  } catch (error) { el('order-status').textContent = error.message; }
});

export async function loadIncident() {
  const result=await getData('/api/su-kien/hien-tai');
  state.activeIncident=result.data;
  window.dispatchEvent(new Event("incidentchange"));
  if(state.activeIncident) localStorage.setItem('hong-bang-active-incident',JSON.stringify(state.activeIncident));
  else localStorage.removeItem('hong-bang-active-incident');
  el('incident-name').textContent=state.activeIncident ? state.activeIncident.name : 'Chưa mở sự kiện';
  el('incident-form').hidden=!!state.activeIncident;
  el('compound').hidden=!state.activeIncident;
  el('close-incident').hidden=!state.activeIncident;
}
el('incident-form').addEventListener('submit',async event=>{
  event.preventDefault();
  try {
    await orderPost('/api/su-kien/hien-tai',{name:el('incident-title').value,type:el('incident-type').value});
    el('incident-form').reset(); await refresh();
  }catch(e){el('incident-message').textContent=e.message;}
});
el('close-incident').onclick=async()=>{
  if(!await ask('Kết thúc sự kiện đang mở?'))return;
  try{await orderPost('/api/su-kien/ket-thuc',{incidentId:state.activeIncident?.id});await refresh();}
  catch(e){el('incident-message').textContent=e.message;}
};

function searchableList(inputId,listId) {
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
  const input=el(inputId);
  input.addEventListener('input',()=>{
    const tokens=normalize(input.value.trim()).split(/[^a-z0-9]+/).filter(Boolean);
    let count=0;
    for(const row of el(listId).children){
      const text=normalize(row.dataset.search||row.textContent).replace(/[^a-z0-9]/g,'');
      row.hidden=!tokens.every(t=>text.includes(t));
      if(!row.hidden)count++;
    }
    el('area-total').textContent=count?count+' / '+el(listId).children.length+' tổ dân phố':'Không tìm thấy tổ phù hợp.';
  });
}
if(!import.meta.env?.PROD)searchableList('area-search','areas');


el('rescue-locate').addEventListener('click', () => {
  const status = el('rescue-location-status');
  if (!navigator.geolocation) { status.textContent = 'Thiết bị chưa hỗ trợ định vị.'; return; }
  status.textContent = 'Đang lấy vị trí. Trình duyệt sẽ yêu cầu quyền định vị.';
  navigator.geolocation.getCurrentPosition(({coords}) => {
    rescueCoordinates = { latitude:coords.latitude, longitude:coords.longitude };
    status.textContent = 'Đã gắn vị trí hiện tại vào tin cầu cứu.';
  }, () => { status.textContent = 'Chưa lấy được vị trí. Bạn có thể mô tả mốc gần đó.'; }, {timeout:12000,maximumAge:30000});
});

el('compound-form').onsubmit=async e=>{
  e.preventDefault();
  const submit=e.target.querySelector('button');
  submit.disabled=true;
  try{
    const result=await orderPost('/api/su-kien/bo-sung',{incidentId:state.activeIncident?.id,type:el('extra-type').value});
    el('incident-message').textContent=result.message;
    e.target.reset();
    el('compound').open=false;
    await refresh();
  }catch(err){el('incident-message').textContent=err.message;}
  finally{submit.disabled=false;}
};
