import { refresh } from './core/app.js';

// Khởi tạo các biểu mẫu sau khi bản đồ và trạng thái chung đã sẵn sàng.
let session={group:'public'};
try{
  const response=await fetch('/api/admin/session',{cache:'no-store'});
  if(response.ok)session=await response.json();
}catch{}
document.body.dataset.group=session.group;
if(session.staff){
  // Only deliberate activity can renew an idle session. Background polls never do.
  let nextCheck=0;
  async function touch(event){
    if(!event.isTrusted||document.hidden||!navigator.onLine||Date.now()<nextCheck)return;
    nextCheck=Date.now()+5*60000;
    try{
      const response=await fetch('/api/admin/session',{headers:{'X-HB-Active':'1'},cache:'no-store'});
      if(response.ok){
        const current=await response.json();
        if(current.staff?.login!==session.staff.login||current.group!==session.group)location.reload();
      }
    }catch{nextCheck=Date.now()+30000;}
  }
  for(const event of ['pointerdown','keydown'])document.addEventListener(event,touch,{passive:true});
}
if(session.group==='command')document.body.dataset.operator=session.staff.login;
const {initUI}=await import('./core/ui.js');
initUI(session);
document.body.dataset.role=session.staff?.role||'';
const [{initLogin},directory]=await Promise.all([
  import('./features/login-ui.js'),
  import.meta.env?.PROD?null:import('./features/public-directory.js'),
  import.meta.env?.PROD?null:import('./features/operations.js'),
  import('./data/offline.js'),
  import.meta.env?.PROD?null:import('./features/workflows.js')
]);
await initLogin(session);
const { loadMapFeatures } = await import('./maps/map-editor.js');
await import('./maps/map-location.js');
if(document.body.dataset.operator==='admin')await import('./data/csv-import.js');
if(!import.meta.env?.PROD)await import('./features/reports.js');
await import('./data/data-exchange.js');
const { showPage } = await import('./core/navigation.js');
if(directory)void directory.loadPublicNotices();
const {initField}=await import('./features/field.js');
initField(session);
const {setupLogistics}=await import('./features/logistics.js');
setupLogistics(session);
const {setupPriority}=await import('./features/priority.js');
setupPriority(session);
if(import.meta.env?.PROD)window.dispatchEvent(new Event('publicready'));
showPage();
if(!import.meta.env?.PROD||session.group!=='public')void loadMapFeatures();
void refresh();
if(session.group!=='public'){
  const {startSituation}=await import('./features/situation.js');
  startSituation();
}
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});

fetch('/api/branding').then(r=>r.json()).then(({unit,logo,color,demoPin})=>{
  if(unit){
    for(const id of ['unit-name','login-unit'])document.getElementById(id).textContent=unit;
    document.querySelector('.side-footer small').textContent=unit;
    document.querySelector('.identity').setAttribute('aria-label','Phòng thủ dân sự · '+unit);
    document.querySelector('.public-brand h1').textContent='Phòng thủ dân sự '+unit;
    document.querySelector('.public-brand + p').textContent='Thông tin và hướng dẫn dành cho người dân trên địa bàn '+unit+'.';
    document.querySelector('.hero-kicker').textContent='Hệ thống Phòng thủ dân sự · '+unit;
    document.title='Phòng thủ dân sự · '+unit;
  }
  if(logo)for(const mark of document.querySelectorAll('img.brand-mark,.public-brand img')){
    mark.alt=unit||'Logo đơn vị';mark.src=logo;
  }
  if(color)document.documentElement.style.setProperty('--teal',color);
  if(demoPin)document.getElementById('pin-help').textContent='Lần đầu dùng mã 000000 và đặt PIN riêng trong 5 phút. Nếu đã được cấp mã thay thế, hãy dùng mã đó.';
}).catch(()=>{});
