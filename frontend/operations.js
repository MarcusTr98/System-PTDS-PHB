async function loadOperations() {
  const [metrics, sites, notifications, staff] = await Promise.all([
    getData('/api/dien-tap/chi-so'), getData('/api/dien-tap/diem'),
    getData('/api/dien-tap/thong-bao'), getData('/api/dien-tap/can-bo')
  ]);
  for (const key of ['sos','orders','people']) el('metric-' + key).textContent = metrics.data[key];
  const roles = el('staff-role'), areas = el('staff-area');
  roles.replaceChildren(); areas.replaceChildren();
  for (const r of staff.roles) roles.add(new Option(r.name, r.code));
  for (const a of staff.areas) areas.add(new Option(a.name, a.id));
  const container = el('site-operations');
  container.replaceChildren();
  for (const site of sites.data) {
    const card = document.createElement('article'); card.className = 'rescue-card'; card.id = 'site-' + site.code;
    const title = document.createElement('strong'); title.textContent = site.name + ' · ' + site.occupied + ' người';
    const qr = document.createElement('a'); qr.href = '/api/dien-tap/diem/' + site.code + '/qr';
    qr.textContent = 'Mở mã QR'; qr.target = '_blank'; qr.rel = 'noopener';
    const count = document.createElement('input'); count.type = 'number'; count.min = '1'; count.max = '1000'; count.value = '1'; count.setAttribute('aria-label','Số người');
    const direction = document.createElement('select'); direction.add(new Option('Đến','den')); direction.add(new Option('Đi','di'));
    const save = document.createElement('button'); save.textContent = 'Ghi lượt';
    const msg = document.createElement('p'); msg.setAttribute('role','status');
    save.onclick = async () => {
      try { await orderPost('/api/dien-tap/diem/' + site.code + '/luot', {direction:direction.value,count:Number(count.value),requestId:crypto.randomUUID()}); await loadOperations(); }
      catch(e) { msg.textContent=e.message; }
    };
    const category = document.createElement('select');
    for (const [v,t] of [['nuoc','Nước'],['thuc_an','Thức ăn'],['y_te','Y tế'],['dien','Điện'],['khac','Khác']]) category.add(new Option(t,v));
    const quantity = document.createElement('input'); quantity.type='number'; quantity.min='1'; quantity.value='1'; quantity.setAttribute('aria-label','Số lượng nhu cầu');
    const unit = document.createElement('input'); unit.placeholder='Đơn vị, ví dụ lít';
    const need = document.createElement('button'); need.textContent='Ghi nhu cầu';
    need.onclick = async () => {
      try { await orderPost('/api/dien-tap/diem/' + site.code + '/nhu-cau',{category:category.value,quantity:Number(quantity.value),unit:unit.value}); msg.textContent='Đã ghi nhu cầu.'; }
      catch(e){msg.textContent=e.message;}
    };
    card.append(title,document.createElement('br'),qr,document.createElement('br'),count,direction,save,document.createElement('br'),category,quantity,unit,need,msg);
    container.append(card);
  }
  const selectedSite = new URLSearchParams(location.search).get('diem');
  if (selectedSite) document.getElementById('site-' + selectedSite)?.scrollIntoView({block:'center'});
  const inbox=el('notifications'); inbox.replaceChildren();
  const labels={cau_cuu_moi:'Có tin cầu cứu mới',lenh_da_phat:'Đã phát lệnh',diem_gan_day:'Điểm sơ tán gần đầy'};
  if (!notifications.data.length) inbox.textContent='Chưa có thông báo.';
  for(const n of notifications.data){
    const row=document.createElement('p'); row.textContent=(labels[n.event_type]||n.event_type)+' · '+new Date(n.created_at).toLocaleString('vi-VN');
    if(n.status==='moi'){const b=document.createElement('button');b.textContent='Đã đọc';b.onclick=async()=>{try{await orderPost('/api/dien-tap/thong-bao/'+n.id,{});await loadOperations();}catch(e){row.append(e.message);}};row.append(b);}
    inbox.append(row);
  }
}
el('staff-form').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;
  try{
    const r=await orderPost('/api/dien-tap/can-bo',{name:el('staff-name').value,role:el('staff-role').value,areaId:el('staff-area').value});
    el('staff-status').textContent=r.message;form.reset();await loadOperations();
  }catch(e){el('staff-status').textContent=e.message;}
});
