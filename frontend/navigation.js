import { state } from './core.js';
import { map, updateMapGroup, loadPageData } from './app.js';
// Góc nhìn trình diễn điều chỉnh bố cục giao diện.
const viewGroups = {
  public: { home:'public', pages:['public','login','map'] },
  command: { home:'overview', pages:['overview','map','rescue','orders','sites','areas','reports','staff','workspaces','notifications'] },
  staff: { home:'workspaces', pages:['workspaces','map','rescue','orders','sites','areas','reports','notifications'] }
};
const groupSelect = document.getElementById('view-group');
let currentGroup = 'public';
export function applyGroup(group) {
  const changed = currentGroup !== group;
  currentGroup = group;
  groupSelect.value = group;
  document.body.dataset.group = group;
  const pages = viewGroups[group].pages;
  document.querySelectorAll('[data-nav]').forEach(link => {
    link.hidden = !pages.includes(link.dataset.nav);
  });
  document.getElementById('top-notifications').hidden = group === 'public';
  document.querySelector('.side-footer strong').textContent =
    { public:'Cổng thông tin', command:'Ban chỉ huy', staff:'Cán bộ tác nghiệp' }[group];
  if (changed) window.dispatchEvent(new Event('viewgroupchange'));
}
groupSelect.addEventListener('change', () => {
  applyGroup(groupSelect.value);
  location.hash = 'page/' + viewGroups[currentGroup].home;
  showPage();
});
const pageTitles = { overview:'Tổng quan', rescue:'Tiếp nhận cầu cứu', orders:'Lệnh điều hành',
  map:'Bản đồ chung', reports:'Báo cáo sơ bộ', login:'Đăng nhập', public:'Cổng thông tin', workspaces:'Công việc theo vai trò', sites:'Điểm sơ tán', areas:'Địa bàn', staff:'Cán bộ', notifications:'Thông báo' };
function closeDrawer() {
  document.body.classList.remove('drawer-open');
  document.getElementById('drawer-scrim').hidden = true;
  document.getElementById('menu-toggle').setAttribute('aria-expanded','false');
}
function openDrawer() {
  document.body.classList.add('drawer-open');
  document.getElementById('drawer-scrim').hidden = false;
  document.getElementById('menu-toggle').setAttribute('aria-expanded','true');
}
export function showPage() {
  const requested = location.hash.slice(1).replace(/^page\//, '');
  const key = Object.hasOwn(pageTitles, requested) ? requested : 'public';
  if (key === 'public' || key === 'login') applyGroup('public');
  else if (!viewGroups[currentGroup].pages.includes(key)) applyGroup(key === 'workspaces' ? 'staff' : 'command');
  else applyGroup(currentGroup);
  document.querySelectorAll('[data-view]').forEach(view => { view.hidden = view.dataset.view !== key; });
  document.querySelectorAll('[data-nav]').forEach(link => {
    const active = link.dataset.nav === key;
    link.classList.toggle('active',active);
    if (active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  });
  const mapPages = ['public','overview','map','rescue','sites','areas','reports'];
  document.getElementById('shared-map').hidden = !mapPages.includes(key);
  document.body.dataset.page = key;
  const status = document.getElementById('page-load-status');
  if (status) status.hidden = true;
  if (state.ready) void loadPageData(key);
  document.querySelectorAll('[data-worktab]').forEach(link => {
    link.hidden = !viewGroups[currentGroup].pages.includes(link.dataset.worktab);
    link.classList.toggle('active', link.dataset.worktab === key);
  });
  document.getElementById('cabinet-layer-label').hidden = currentGroup === 'public';
  if (typeof updateMapGroup === 'function') updateMapGroup(currentGroup);
  document.getElementById('current-page').textContent = pageTitles[key];
  document.title = pageTitles[key] + ' · Hồng Bàng';
  closeDrawer();
  window.scrollTo({ top:0, behavior:'instant' });
  if (mapPages.includes(key) && typeof map !== 'undefined') requestAnimationFrame(() => map?.invalidateSize());
}
document.getElementById('menu-toggle').onclick = openDrawer;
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
