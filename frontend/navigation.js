import { state } from './core.js';
import { map, updateMapGroup, loadPageData } from './app.js';
const viewGroups={
  public:{home:'public',pages:['public','login','map']},
  command:{home:'overview',pages:['overview','map','rescue','orders','sites','cabinets','areas','reports','staff','workspaces' ]},
  staff:{home:'workspaces',pages:['workspaces','map','sites','cabinets','areas' ]}
};
const currentGroup=document.body.dataset.group;
const access=viewGroups[currentGroup];
document.querySelector('.identity').href='#page/'+access.home;
document.querySelectorAll('[data-nav]').forEach(link=>{
  link.hidden=!access.pages.includes(link.dataset.nav)||
    (currentGroup==='command'&&link.closest('.mobile-nav')&&['orders'].includes(link.dataset.nav));
});
document.getElementById('top-notifications').hidden=currentGroup==='public';
document.querySelector('.side-footer strong').textContent={public:'Cổng thông tin',command:'Ban chỉ huy',staff:'Cán bộ tác nghiệp'}[currentGroup];
const pageTitles = { overview:'Tổng quan', rescue:'Tiếp nhận cầu cứu', orders:'Lệnh điều hành',
  map:'Bản đồ chung', reports:'Báo cáo sơ bộ', login:'Đăng nhập', public:'Cổng thông tin', workspaces:'Hồ sơ và công việc', sites:'Điểm sơ tán', areas:'Tổ dân phố', cabinets:'Tủ cứu hộ tại cầu', staff:'Cán bộ', notifications:'Thông báo' };
const areaMenus=document.querySelectorAll('.area-menu');
function closeAreaMenus(){
  for(const menu of areaMenus)menu.open=false;
}
for(const menu of areaMenus){
  const trigger=menu.querySelector('summary');
  menu.onpointerenter=e=>{if(e.pointerType==='mouse')menu.open=true;};
  menu.onpointerleave=e=>{if(e.pointerType==='mouse')menu.open=false;};
  trigger.onclick=e=>{
    if(e.detail&&e.pointerType==='mouse'&&menu.open)e.preventDefault();
  };
  menu.onfocusout=e=>{if(!menu.contains(e.relatedTarget))menu.open=false;};
  menu.onkeydown=e=>{
    if(e.key==='Escape'){e.stopPropagation();menu.open=false;trigger.focus();}
  };
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeAreaMenus));
}
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.area-menu'))closeAreaMenus();
});
function closeDrawer() {
  document.body.classList.remove('drawer-open');
  document.getElementById('drawer-scrim').hidden = true;
  syncMenu();
}
function openDrawer() {
  document.body.classList.add('drawer-open');
  document.getElementById('drawer-scrim').hidden = false;
  syncMenu();
}
export function showPage() {
  const notices=location.hash==='#page/notifications';
  if(['#page/sites','#page/cabinets'].includes(location.hash))history.replaceState(null,'',location.hash.replace('#page/','#page/areas/'));
  const requested = notices?'workspaces':location.hash.slice(1).replace(/^page\//, '').replace(/^areas\//,'');
  const key=access.pages.includes(requested)?requested:
    (currentGroup==='public'&&requested&&Object.hasOwn(pageTitles,requested)?'login':access.home);
  const directory=['areas','sites','cabinets'].includes(key);
  const parent=directory?'areas':key;
  closeAreaMenus();
  for(const link of document.querySelectorAll('[data-section]')){
    if(link.dataset.section===key)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if(notices||key!==requested)history.replaceState(null,'','#page/'+key);
  document.querySelectorAll('[data-view]').forEach(view => { view.hidden = view.dataset.view !== key; });
  document.querySelectorAll('[data-nav]').forEach(link => {
    const active = link.dataset.nav === parent;
    link.classList.toggle('active',active);
    if (active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  });
  const mapPages = ['public','overview','map','rescue','sites','cabinets','areas','reports'];
  document.getElementById('shared-map').hidden = !mapPages.includes(key);
  document.body.dataset.page = key;
  const status = document.getElementById('page-load-status');
  if (status) status.hidden = true;
  if (state.ready) void loadPageData(key);
  document.querySelectorAll('[data-worktab]').forEach(link => {
    link.hidden = !viewGroups[currentGroup].pages.includes(link.dataset.worktab);
    link.classList.toggle('active', link.dataset.worktab === parent);
  });
  window.dispatchEvent(new CustomEvent('pagechanged',{detail:key}));
  if (typeof updateMapGroup === 'function') updateMapGroup(currentGroup);
  document.getElementById('current-page').textContent = pageTitles[key];
  document.title = document.querySelector('meta[name=application-name]').content + ' · ' + pageTitles[key];
  closeDrawer();
  window.scrollTo({ top:0, behavior:'instant' });
  if(notices&&key==='workspaces') requestAnimationFrame(()=>document.getElementById('notifications').closest('section').scrollIntoView({block:'center'}));
  if (mapPages.includes(key) && typeof map !== 'undefined') requestAnimationFrame(() => map?.invalidateSize());
}
const menu=document.getElementById('menu-toggle');
const compact=matchMedia('(max-width:800px)');
function syncMenu(){
  const expanded=compact.matches?document.body.classList.contains('drawer-open'):!document.body.classList.contains('side-hidden');
  menu.setAttribute('aria-expanded',String(expanded));
  menu.title=expanded?'Thu gọn menu':'Mở menu';
  menu.setAttribute('aria-label',menu.title);
  menu.setAttribute('aria-controls','sidebar');
  requestAnimationFrame(()=>map?.invalidateSize());
}
if(localStorage.getItem('sidebar-hidden')==='1')document.body.classList.add('side-hidden');
compact.addEventListener('change',closeDrawer);
menu.onclick=()=>{
  if(compact.matches)document.body.classList.contains('drawer-open')?closeDrawer():openDrawer();
  else localStorage.setItem('sidebar-hidden',document.body.classList.toggle('side-hidden')?'1':'0');
  syncMenu();
};
document.getElementById('mobile-more').onclick = openDrawer;
document.getElementById('drawer-scrim').onclick = closeDrawer;
document.querySelectorAll('.side-nav a, .mobile-nav a, .identity').forEach(link => link.addEventListener('click', closeDrawer));
window.addEventListener('hashchange', showPage);
window.addEventListener('keydown', event => { if (event.key === 'Escape') closeDrawer(); });
const contourGroup = document.getElementById('contours');
for (let i=0; i<23; i++) {
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  const rx=45+i*9.5, ry=24+i*5.5;
  let d='';
  for (let j=0; j<=120; j++) {
    const a=j/120*Math.PI*2, ripple=1+.09*Math.sin(3*a+i*.08)+.05*Math.cos(5*a);
    const x=388+Math.cos(a)*rx*ripple, y=89+Math.sin(a)*ry*ripple;
    d+=(j?' L':'M')+x.toFixed(1)+' '+y.toFixed(1);
  }
  path.setAttribute('d',d+' Z'); contourGroup.append(path);
}
