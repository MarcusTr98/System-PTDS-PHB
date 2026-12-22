import { refresh } from './app.js';

// Khởi tạo các biểu mẫu sau khi bản đồ và trạng thái chung đã sẵn sàng.
let session={group:'public'};
try{
  const response=await fetch('/api/admin/session',{cache:'no-store'});
  if(response.ok)session=await response.json();
}catch{}
document.body.dataset.group=session.group;
if(session.group==='command')document.body.dataset.operator=session.staff.login;
const {initUI}=await import('./ui.js');
initUI(session);
document.body.dataset.role=session.staff?.role||'';
await import('./workflows.js');
await import('./operations.js');
await import('./offline.js');
await import('./public-directory.js');
await import('./workspaces.js');
const {initLogin}=await import('./login-ui.js');
await initLogin(session);
const { loadMapFeatures } = await import('./map-editor.js');
await import('./map-location.js');
await import('./csv-import.js');
await import('./reports.js');
await import('./data-exchange.js');
const { showPage } = await import('./navigation.js');
const { loadPublicNotices } = await import('./public-directory.js');
void loadPublicNotices();
const {initField}=await import('./field.js');
initField(session);
const {setupLogistics}=await import('./logistics.js');
setupLogistics(session);
const {setupPriority}=await import('./priority.js');
setupPriority(session);
showPage();
void loadMapFeatures();
void refresh();
if(session.group!=='public'){
  const {startSituation}=await import('./situation.js');
  startSituation();
}
window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
