import {siteSummary} from './logistics.js';
import { el, getData } from './core.js';
import { orderPost } from './workflows.js';
import { refresh } from './app.js';
export async function loadMetrics() {
  const metrics = await getData('/api/dieu-hanh/chi-so');
  for (const key of ['sos','orders','people']) el('metric-' + key).textContent = metrics.data[key];
}
export async function loadSites() {
  const sites = await getData('/api/dieu-hanh/diem');
  const container = el('site-operations');
  container.replaceChildren();
  if (!sites.data.length) container.textContent='Chưa có điểm sơ tán trong danh mục.';
  if (sites.data.length && !sites.qrReady) {
    const warning = document.createElement('p');
    warning.textContent = 'QR đang dùng thử trên máy cục bộ. Cần cấu hình địa chỉ HTTPS trước khi in cho người dân.';
    container.append(warning);
  }
  for (const site of sites.data) {
    const card = document.createElement('article'); card.className = 'rescue-card'; card.id = 'site-' + site.code;
    const title = document.createElement('strong'); title.textContent = site.name + ' · ' + site.occupied + ' người';
    card.append(title);siteSummary(card,site);
    window.dispatchEvent(new CustomEvent('siteinfo',{detail:{item:card,site}}));
    const qr = document.createElement('a'); qr.href = '/api/dieu-hanh/diem/' + site.code + '/qr';
    qr.textContent = 'Mở / in QR điểm danh'; qr.target = '_blank'; qr.rel = 'noopener';
    const count = document.createElement('input'); count.type = 'number'; count.min = '1'; count.max = '1000'; count.value = '1'; count.setAttribute('aria-label','Số người');
    count.required=true;count.title='Số người *';
    const direction = document.createElement('select'); direction.add(new Option('Đến','den')); direction.add(new Option('Đi','di'));
    const save = document.createElement('button'); save.dataset.action='save';save.textContent = 'Ghi lượt';
    const msg = document.createElement('p'); msg.setAttribute('role','status');
    let pendingVisit = null;
    save.onclick = async () => {
      if(!count.reportValidity())return;
      const values = { direction:direction.value, count:Number(count.value) };
      if (!pendingVisit || pendingVisit.direction !== values.direction || pendingVisit.count !== values.count)
        pendingVisit = { ...values, requestId:crypto.randomUUID() };
      save.disabled = true;
      try {
        await orderPost('/api/dieu-hanh/diem/' + site.code + '/luot', pendingVisit);
        pendingVisit = null;
        await loadSites();
      } catch(e) { msg.textContent=e.message; }
      finally { save.disabled = false; }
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
      try { await orderPost('/api/dieu-hanh/diem/' + site.code + '/nhu-cau',{category:category.value,quantity:Number(quantity.value),unit:unit.value}); await loadSites(); }
      catch(e){msg.textContent=e.message;}
    };
    if(document.body.dataset.group==='staff'){container.append(card);continue;}
    const tools=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Ghi lượt đến, đi và nhu cầu';
    card.append(tools);
    tools.append(summary);
    const hint=document.createElement('p');hint.textContent='Chỉ ghi tay cho người không dùng QR.';tools.append(hint);card.insertBefore(qr,tools);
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
  if (selectedSite) document.getElementById('site-' + selectedSite)?.scrollIntoView({block:'center'});
}
async function loadNotifications() {
  const notifications = await getData('/api/dieu-hanh/thong-bao');
  const inbox=el('notifications'); inbox.replaceChildren();
  const labels={cau_cuu_moi:'Có tin cầu cứu mới',lenh_da_phat:'Đã phát lệnh',diem_gan_day:'Điểm sơ tán gần đầy'};
  if (!notifications.data.length) inbox.textContent='Chưa có thông báo.';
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
