import { el, getData } from './core.js';
import { orderPost } from './workflows.js';
import { refresh } from './app.js';
export async function loadMetrics() {
  const metrics = await getData('/api/dieu-hanh/chi-so');
  for (const key of ['sos','orders','people']) el('metric-' + key).textContent = metrics.data[key];
}
async function loadStaffOptions() {
  const staff = await getData('/api/dieu-hanh/can-bo');
  const roles = el('staff-role'), areas = el('staff-area');
  roles.replaceChildren(); areas.replaceChildren(new Option('Toàn phường',''));
  for (const r of staff.roles) roles.add(new Option(r.name, r.code));
  for (const a of staff.areas) {
    const option = new Option(a.name, a.id);
    option.dataset.code = a.code;
    areas.add(option);
  }
}
async function loadSites() {
  const sites = await getData('/api/dieu-hanh/diem');
  const container = el('site-operations');
  container.replaceChildren();
  if (!sites.data.length) container.textContent='Chưa có điểm sơ tán trong danh mục.';
  for (const site of sites.data) {
    const card = document.createElement('article'); card.className = 'rescue-card'; card.id = 'site-' + site.code;
    const title = document.createElement('strong'); title.textContent = site.name + ' · ' + site.occupied + ' người';
    const qr = document.createElement('a'); qr.href = '/api/dieu-hanh/diem/' + site.code + '/qr';
    qr.textContent = 'Mở mã QR'; qr.target = '_blank'; qr.rel = 'noopener';
    const count = document.createElement('input'); count.type = 'number'; count.min = '1'; count.max = '1000'; count.value = '1'; count.setAttribute('aria-label','Số người');
    const direction = document.createElement('select'); direction.add(new Option('Đến','den')); direction.add(new Option('Đi','di'));
    const save = document.createElement('button'); save.textContent = 'Ghi lượt';
    const msg = document.createElement('p'); msg.setAttribute('role','status');
    let pendingVisit = null;
    save.onclick = async () => {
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
    const need = document.createElement('button'); need.textContent='Ghi nhu cầu';
    need.onclick = async () => {
      try { await orderPost('/api/dieu-hanh/diem/' + site.code + '/nhu-cau',{category:category.value,quantity:Number(quantity.value),unit:unit.value}); msg.textContent='Đã ghi nhu cầu.'; }
      catch(e){msg.textContent=e.message;}
    };
    if(document.body.dataset.group==='staff'){card.append(title);container.append(card);continue;}
    card.append(title,document.createElement('br'),qr,document.createElement('br'),count,direction,save,document.createElement('br'),category,quantity,unit,need,msg);
    container.append(card);
  }
  const selectedSite = new URLSearchParams(location.search).get('diem');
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
  const loaders = { overview:loadMetrics, sites:loadSites, staff:loadStaffOptions, notifications:loadNotifications };
  return loaders[page]?.() || Promise.resolve();
}
el('staff-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;
  try{
    const r=await orderPost('/api/dieu-hanh/can-bo',{name:el('staff-name').value,role:el('staff-role').value,areaId:el('staff-area').value});
    el('staff-status').textContent=r.message;form.reset();await loadStaffOptions();
  }catch(e){el('staff-status').textContent=e.message;}
});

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
