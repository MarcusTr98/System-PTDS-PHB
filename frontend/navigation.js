const pageTitles = { overview:'Tổng quan', rescue:'Tiếp nhận cầu cứu', orders:'Lệnh điều hành',
  'accounts-preview':'Quản lý hồ sơ mẫu', 'recipient-preview':'Công việc của tổ trưởng', sites:'Điểm sơ tán', areas:'Địa bàn', staff:'Cán bộ', notifications:'Thông báo' };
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
function showPage() {
  const requested = location.hash.slice(1).replace(/^page\//, '');
  const key = Object.hasOwn(pageTitles, requested) ? requested : 'overview';
  document.querySelectorAll('[data-view]').forEach(view => { view.hidden = view.dataset.view !== key; });
  document.querySelectorAll('[data-nav]').forEach(link => {
    const active = link.dataset.nav === key;
    link.classList.toggle('active',active);
    if (active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  });
  document.getElementById('current-page').textContent = pageTitles[key];
  document.title = pageTitles[key] + ' · Hồng Bàng';
  closeDrawer();
  window.scrollTo({ top:0, behavior:'instant' });
  if (key === 'overview' && typeof map !== 'undefined') requestAnimationFrame(() => map?.invalidateSize());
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
showPage();
