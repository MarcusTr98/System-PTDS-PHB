import {sendCitizen} from './priority.js';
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
      window.dispatchEvent(new CustomEvent("siteinfo",{detail:{item,site}}));
      list.append(item);
    }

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
  if(import.meta.env?.PROD){
    const {useNotices}=await import('../src/composables/useNotices.js');
    return useNotices().reload();
  }
  list.textContent = 'Đang tải…';
  try {
    const response = await fetch('/api/thong-bao-cong-khai');
    if (!response.ok) throw new Error();
    const { data } = await response.json();
    list.replaceChildren();
    if (!data.length) list.textContent = 'Không có thông báo mới.';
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

const citizenForm = document.getElementById('citizen-status-form');
const people=document.getElementById('citizen-people');
const less=document.getElementById('people-less');
const more=document.getElementById('people-more');
function updateCount(){
  less.disabled=!(people.valueAsNumber>1);
  more.disabled=people.valueAsNumber>=1000;
}
less.onclick=()=>{people.stepDown();updateCount();};
more.onclick=()=>{people.stepUp();updateCount();};
people.addEventListener('input',updateCount);
function updateCondition(){
  const condition=citizenForm.elements.condition.value;
  if(condition!=='can_ho_tro')document.getElementById('citizen-urgent').checked=false;
  document.getElementById('citizen-submit').textContent=condition==='can_ho_tro'?'Gửi yêu cầu hỗ trợ':
    condition==='an_toan'?'Báo an toàn':'Gửi tình trạng';
}
citizenForm.addEventListener('change',event=>{
  if(event.target.name==='condition')updateCondition();
});
let citizenCoordinates = null;
let locationRequest=0;
window.addEventListener('clearpoint',()=>{locationRequest++;citizenCoordinates=null;});
window.addEventListener('attachpoint',({detail:[latitude,longitude]})=>{
  locationRequest++;
  citizenCoordinates={latitude,longitude};
  document.getElementById('citizen-location-status').textContent='Đã đính kèm '+latitude.toFixed(6)+', '+longitude.toFixed(6);
});
document.getElementById('citizen-locate').addEventListener('click', () => {
  const status = document.getElementById('citizen-location-status');
  if (!navigator.geolocation) { status.textContent='Thiết bị chưa hỗ trợ định vị.'; return; }
  status.textContent='Đang xin quyền định vị của thiết bị…';
  const request=++locationRequest;
  navigator.geolocation.getCurrentPosition(({coords}) => {
    if(request!==locationRequest)return;
    window.dispatchEvent(new CustomEvent('located',{detail:[coords.latitude,coords.longitude]}));
    status.textContent='Đã chọn '+coords.latitude.toFixed(6)+', '+coords.longitude.toFixed(6)+'. Chỉ gửi khi xác nhận.';
  }, () => {
    if(request!==locationRequest)return;
    status.textContent='Chưa lấy được vị trí. Bạn vẫn có thể gửi tổ dân phố hoặc mốc gần đó.';
  }, {timeout:12000,maximumAge:30000});
});
citizenForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button=document.getElementById('citizen-submit');
  const result=document.getElementById('citizen-status-result');
  button.disabled=true;
  result.textContent='Đang gửi…';
  try {
    result.textContent=await sendCitizen({
        incidentId:button.dataset.incident, requestId:crypto.randomUUID(),
        status:citizenForm.elements.condition.value,
        urgent:citizenForm.elements.condition.value==='can_ho_tro'&&document.getElementById('citizen-urgent').checked,
        peopleCount:Number(document.getElementById('citizen-people').value),
        areaId:document.getElementById('citizen-area').value || null,
        landmark:document.getElementById('citizen-landmark').value,
        latitude:citizenCoordinates?.latitude ?? null,
        longitude:citizenCoordinates?.longitude ?? null,
        details:document.getElementById('citizen-details').value
    });
    locationRequest++;
    citizenForm.reset(); citizenCoordinates=null;
    document.getElementById('citizen-extra').open=false;
    updateCount();
    updateCondition();
    window.dispatchEvent(new Event('statussent'));
    document.getElementById('citizen-location-status').textContent='';
  } catch(error) { result.textContent=error.message || 'Mất kết nối. Trạng thái chưa được gửi.'; }
  finally { button.disabled=false; }
});

const citizenOpen=document.getElementById('citizen-status-open');
const citizenPanel=document.getElementById('citizen-status-panel');
citizenOpen.addEventListener('click', event => {
  event.preventDefault();
  void checkIntake();
  citizenPanel.hidden=false;
  citizenPanel.scrollIntoView({behavior:'smooth',block:'start'});
  citizenForm.querySelector('input[name=condition]').focus({preventScroll:true});
});
async function checkIntake(){
  const label=document.getElementById('citizen-intake-state');
  const submit=document.getElementById('citizen-submit');
  try {
    const response=await fetch('/api/cong-dan/trang-thai');
    const payload=await response.json();
    if(!response.ok) throw new Error();
    const duty=document.getElementById('duty-call');
    document.getElementById('exercise-note').hidden=!payload.data.exercise;
    document.getElementById('duty-example').hidden=!payload.data.exercise||!!payload.data.duty;
    duty.hidden=!payload.data.duty;
    if(!payload.data.duty)duty.removeAttribute('href');
    if(payload.data.duty)duty.href='tel:'+payload.data.duty;
    if(payload.data.accepting) {
      if(submit.disabled&&!submit.dataset.incident)document.getElementById('citizen-status-result').textContent='';
      if(!submit.dataset.incident)submit.disabled=false;
      submit.dataset.incident=payload.data.incident.id;
      localStorage.setItem('hb-intake',submit.dataset.incident);
      label.textContent='Đang tiếp nhận · '+payload.data.incident.name;
    } else {
      delete submit.dataset.incident;
      localStorage.removeItem('hb-intake');
      label.textContent='Hiện chưa mở đợt nhận báo trạng thái';
      submit.disabled=true;
      const result=document.getElementById('citizen-status-result');
      result.textContent='Bạn có thể gửi tin khi đợt tiếp nhận bắt đầu.';
    }
  } catch {
    delete submit.dataset.incident;
    const cached=localStorage.getItem('hb-intake');
    if(cached){
      label.textContent='Mất kết nối · lưu tin chờ gửi theo sự kiện gần nhất';
      submit.dataset.incident=cached;submit.disabled=false;return;
    }
    label.textContent='Chưa kiểm tra được kết nối';
    submit.disabled=true;
    document.getElementById('citizen-status-result').textContent='Kiểm tra kết nối và tải lại trang để xem trạng thái tiếp nhận.';
  }
}
if(document.body.dataset.group!=='command'){
  void checkIntake();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void checkIntake();});
}

if(document.body.dataset.group==='public'){
  let stream;
  async function update(topics){
    if(document.hidden)return;
    if(topics.includes('notices')||topics.includes('directory'))void loadPublicNotices();
    if(topics.includes('incident'))void checkIntake();
    if(topics.includes('directory')){
      if(document.getElementById('public-sites').open)void loadPublicSites();
      if(document.getElementById('public-areas').open)void loadPublicAreas();
      if(!citizenForm.querySelector(':focus'))void import('../core/app.js').then(m=>m.refresh());
    }
    if(topics.includes('map'))void import('../maps/map-editor.js').then(m=>m.loadMapFeatures());
  }
  function connect(){
    stream?.close();
    if(!window.EventSource||document.hidden||!navigator.onLine)return;
    stream=new EventSource('/api/public-updates');
    stream.onmessage=e=>update(e.data.split(' ').slice(1));
    stream.onopen=()=>update(['notices','incident','map']);
  }
  document.addEventListener('visibilitychange',connect);
  window.addEventListener('online',connect);
  window.addEventListener('pagehide',()=>stream?.close());
  setInterval(()=>{if(stream?.readyState!==1)void update(['notices','incident','map']);},30000);
  connect();
}
