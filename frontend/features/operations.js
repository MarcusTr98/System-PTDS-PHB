import {siteSummary} from './logistics.js';
import { el, getData, state } from '../core/core.js';
import { orderPost } from './workflows.js';
import { refresh } from '../core/app.js';
export async function loadMetrics() {
  const metrics = await getData('/api/dieu-hanh/chi-so');
  for (const key of ['sos','orders','people']) el('metric-' + key).textContent = metrics.data[key];
}
const search=el('find-site'),roomFilter=el('room-filter');
const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
function filterSites(){
  const cards=el('site-operations').querySelectorAll(':scope > article');
  const phrase=normalize(search.value.trim());
  let count=0;
  for(const card of cards){
    card.hidden=!card.dataset.search.includes(phrase)||!!roomFilter.value&&roomFilter.value!==card.dataset.room;
    if(!card.hidden)count++;
  }
  const message=count?'Hiển thị '+count+' / '+cards.length+' điểm':'Không có điểm phù hợp.';
  if(el('site-matches').textContent!==message)el('site-matches').textContent=message;
}
function tagSite(card,s){
  card.dataset.search=normalize([s.code,s.name,s.address].join(' '));
  card.dataset.room=!s.capacity?'unknown':s.occupied>=s.capacity?'full':'free';
}
if(!import.meta.env?.PROD)search.oninput=roomFilter.onchange=filterSites;
el('jump-sites').onclick=()=>{search.focus({preventScroll:true});search.scrollIntoView({block:'center'});};
let generation=0,polling=false;
async function pollSites(){
  if(document.hidden||document.body.dataset.page!=='sites'||polling)return;
  polling=true;
  try{await loadSites(true);}
  catch{el('sites-time').textContent='Chưa cập nhật được. Số liệu có thể đã cũ.';}
  finally{polling=false;}
}
if(!import.meta.env?.PROD){
setInterval(pollSites,10000);
window.addEventListener('siteschanged',pollSites);
window.addEventListener('online',pollSites);
document.addEventListener('visibilitychange',pollSites);
}
export async function loadSites(background=false) {
  if(import.meta.env?.PROD)return (await import('../src/composables/useSites.js')).loadSites(background);
  const container=el('site-operations');
  if(background&&!container.dataset.ready)return;
  const current=background?generation:++generation;
  const sites=await getData('/api/dieu-hanh/diem');
  if(current!==generation)return;
  const equalEvent=sites.incidentId===(state.activeIncident?.id??null);
  el('sites-time').textContent=equalEvent?'Số người và nhu cầu · '+new Date().toLocaleTimeString('vi-VN')+' · Tự cập nhật mỗi 10 giây':'Sự kiện đã thay đổi. Bấm Cập nhật trước khi ghi lượt.';
  container.inert=!equalEvent;
  if(!equalEvent)return;
  if(background&&sites.data.length===container.querySelectorAll(':scope > article').length&&sites.data.every(s=>el('site-'+s.code))){
    for(const site of sites.data){
      const card=document.getElementById('site-'+site.code);
      if(!card)continue;
      card.querySelector(":scope > strong").textContent=site.name+' · '+site.occupied+' người';
      tagSite(card,site);
      siteSummary(card,site);
      card.dispatchEvent(new CustomEvent('capacitychange',{detail:site}));
      card.dispatchEvent(new CustomEvent('needsupdated',{detail:site.needs}));
    }
    filterSites();
    return;
  }
  container.dataset.ready='true';
  container.replaceChildren();

  if (sites.data.length && !sites.qrReady) {
    const warning = document.createElement('p');
    warning.textContent = 'Cấu hình HTTPS trước khi phát mã QR cho người dân.';
    container.append(warning);
  }
  for (const site of sites.data) {
    const card = document.createElement('article'); card.className = 'rescue-card'; card.id = 'site-' + site.code;
    const title = document.createElement('strong'); title.textContent = site.name + ' · ' + site.occupied + ' người';
    tagSite(card,site);
    card.append(title);siteSummary(card,site);
    window.dispatchEvent(new CustomEvent('siteinfo',{detail:{item:card,site}}));
    const qr = document.createElement('a'); qr.href = '/api/dieu-hanh/diem/' + site.code + '/qr';
    qr.textContent = 'Mở / in QR điểm danh'; qr.target = '_blank'; qr.rel = 'noopener';
    const command=document.body.dataset.group==='command';
    qr.hidden=!command||!site.qr_enabled;
    const qrStatus=document.createElement('small');
    let revision=site.qr_revision;
    function showQR(data){
      revision=data.qr_revision;
      qr.hidden=!command||!data.qr_enabled;
      qrStatus.textContent=data.qr_enabled?'QR đang hoạt động':'QR đã thu hồi';
    }
    card.addEventListener('capacitychange',e=>showQR(e.detail));
    if(command){
      card.append(qrStatus);
      showQR(site);
      for(const [action,label] of [['rotate','Cấp QR mới'],['revoke','Thu hồi QR']]){
        const button=document.createElement('button');
        button.textContent=label;
        button.onclick=async()=>{
          if(!confirm(label+' cho '+site.name+'? Mã cũ sẽ ngừng hoạt động.'))return;
          button.disabled=true;
          try{
            const response=await fetch(qr.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,revision})});
            if(!response.ok)throw Error((await response.json()).message);
            await loadSites();
          }catch(error){alert(error.message);}finally{button.disabled=false;}
        };
        card.append(button);
      }
    }
    const count = document.createElement('input'); count.type = 'number'; count.min = '1'; count.max = '1000'; count.value = '1'; count.setAttribute('aria-label','Số người');
    count.required=true;count.title='Số người *';
    const direction = document.createElement('select'); direction.add(new Option('Đến','den')); direction.add(new Option('Đi','di'));
    const save = document.createElement('button'); save.dataset.action='save';save.textContent = 'Ghi lượt';
    const msg = document.createElement('p'); msg.setAttribute('role','status');
    let pendingVisit = null;
    direction.setAttribute('aria-label','Hướng di chuyển');
    count.inputMode='numeric';
    function validateVisit(){
      const arrival=direction.value==='den';
      const room=site.capacity==null?0:Math.max(0,site.capacity-site.occupied);
      count.max=arrival?Math.min(1000,room):1000;
      save.disabled=arrival&&!room;
      save.textContent=arrival?'Ghi lượt đến':'Ghi lượt đi';
      hint.textContent=save.disabled?(site.capacity?'Điểm đã đầy. Chỉ ghi lượt đi.':'Cần xác nhận sức chứa trước khi ghi lượt đến.'):'Xác nhận mỗi người một lần, kể cả người đã tự khai QR.';
    }
    direction.onchange=validateVisit;
    card.addEventListener('capacitychange',e=>{
      Object.assign(site,e.detail);
      if(!count.disabled)validateVisit();
    });
    save.onclick = async () => {
      if(!count.reportValidity())return;
      const values = { direction:direction.value, count:Number(count.value) };
      if (!pendingVisit || pendingVisit.direction !== values.direction || pendingVisit.count !== values.count)
        pendingVisit = { ...values, requestId:crypto.randomUUID() };
      count.disabled=direction.disabled=save.disabled=true;
      try {
        await orderPost('/api/dieu-hanh/diem/' + site.code + '/luot', pendingVisit);
        pendingVisit = null;
        await loadSites();
      } catch(e) { msg.textContent=e.message; }
      finally { count.disabled=direction.disabled=false;validateVisit(); }
    };
    const category = document.createElement('select');
    for (const [v,t] of [['nuoc','Nước'],['thuc_an','Thức ăn'],['y_te','Y tế'],['dien','Điện'],['khac','Khác']]) category.add(new Option(t,v));
    const quantity = document.createElement('input'); quantity.type='number'; quantity.min='1'; quantity.value='1'; quantity.setAttribute('aria-label','Số lượng nhu cầu');
    const unit = document.createElement('input'); unit.placeholder='Đơn vị, ví dụ lít';
    quantity.required=unit.required=true;
    unit.maxLength=30;unit.placeholder='Đơn vị * (lít, kg…)';
    const need = document.createElement('button'); need.dataset.action='save';need.textContent='Ghi nhu cầu';
    need.onclick = async () => {
      if(!quantity.reportValidity()||!unit.reportValidity())return;
      if(need.disabled)return;
      need.disabled=true;
      try { await orderPost('/api/dieu-hanh/diem/' + site.code + '/nhu-cau',{category:category.value,quantity:Number(quantity.value),unit:unit.value}); await loadSites(); }
      catch(e){msg.textContent=e.message;}finally{need.disabled=false;}
    };
    if(document.body.dataset.group==='staff'){container.append(card);continue;}
    const tools=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Ghi lượt đến, đi và nhu cầu';
    card.append(tools);
    tools.append(summary);
    const hint=document.createElement('p');hint.textContent='Xác nhận mỗi người một lần, kể cả người đã tự khai QR.';tools.append(hint);validateVisit();card.insertBefore(qr,tools);
    for(const controls of [[count,direction,save],[category,quantity,unit,need]]){
      const row=document.createElement('div');
      row.className='site-entry';
      for(const control of controls){
        if(control.required){
          const label=document.createElement('label');
          label.textContent=control.getAttribute('aria-label')||'Đơn vị';
          label.append(control);row.append(label);
        }else row.append(control);
      }
      tools.append(row);
    }
    tools.append(msg);
    container.append(card);
  }
  const selectedSite = sessionStorage.getItem('focus-site')||new URLSearchParams(location.search).get('diem');sessionStorage.removeItem('focus-site');
  if(selectedSite){search.value='';roomFilter.value='';}
  filterSites();
  if (selectedSite) document.getElementById('site-' + selectedSite)?.scrollIntoView({block:'center'});
}
async function loadNotifications() {
  const notifications = await getData('/api/dieu-hanh/thong-bao');
  const inbox=el('notifications'); inbox.replaceChildren();
  const labels={cau_cuu_moi:'Có tin cầu cứu mới',lenh_da_phat:'Đã phát lệnh',diem_gan_day:'Điểm sơ tán gần đầy'};
  if (!notifications.data.length) inbox.textContent='Không có thông báo mới.';
  for(const n of notifications.data){
    const row=document.createElement('p'); row.textContent=(labels[n.event_type]||n.event_type)+' · '+new Date(n.created_at).toLocaleString('vi-VN');
    if(n.status==='moi'&&document.body.dataset.group==='command'){const b=document.createElement('button');b.textContent='Đã đọc';b.onclick=async()=>{try{await orderPost('/api/dieu-hanh/thong-bao/'+n.id,{});await loadNotifications();}catch(e){row.append(e.message);}};row.append(b);}
    inbox.append(row);
  }
}
export function loadOperations(page = 'overview') {
  const loaders = { overview:loadMetrics, sites:loadSites,  notifications:loadNotifications };
  return loaders[page]?.() || Promise.resolve();
}
el('team-form').addEventListener('submit',async event=>{
  event.preventDefault();
  try{const r=await orderPost('/api/danh-muc/doi',{name:el('team-name').value});el('team-status').textContent=r.message;el('team-form').reset();}
  catch(e){el('team-status').textContent=e.message;}
});
el('site-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const number=id=>el(id).value===''?null:Number(el(id).value);
  try{
    const r=await orderPost('/api/danh-muc/diem',{code:el('site-code').value,name:el('site-name').value,
      address:el('site-address').value,capacity:number('site-capacity'),latitude:number('site-lat'),longitude:number('site-lng')});
    el('site-status').textContent=r.message;el('site-form').reset();await refresh();
  }catch(e){el('site-status').textContent=e.message;}
});
