import { display } from '../composables/useDisplay.js';
import { state } from './api.js';
import { map, updateMapGroup, loadPageData } from './directory.js';
const viewGroups = {
  public: { home: 'public', pages: ['public', 'login', 'map'] },
  command: {
    home: 'overview',
    pages: [
      'overview',
      'map',
      'rescue',
      'orders',
      'sites',
      'cabinets',
      'partners',
      'areas',
      'reports',
      'warnings',
      'emergency',
      'articles',
      'staff',
      'system',
      'workspaces',
    ],
  },
  staff: { home: 'workspaces', pages: ['workspaces', 'map', 'sites', 'cabinets', 'areas', 'partners'] },
};
const currentGroup = document.body.dataset.group;
const access = viewGroups[currentGroup];
display.group = currentGroup;
display.home = access.home;
display.pages = access.pages;
const pageTitles = {
  system: 'Quản trị hệ thống',
  overview: 'Tổng quan',
  rescue: 'Tiếp nhận cầu cứu',
  orders: 'Lệnh điều hành',
  map: 'Bản đồ chung',
  articles: 'Tin bài',
  warnings: 'Thông báo',
  emergency: 'Cảnh báo khẩn cấp',
  reports: 'Báo cáo',
  login: 'Đăng nhập',
  public: 'Cổng thông tin',
  workspaces: 'Hồ sơ và công việc',
  sites: 'Điểm sơ tán',
  areas: 'Tổ dân phố',
  partners: 'Cơ quan, đơn vị và cơ sở',
  cabinets: 'Tủ cứu hộ tại cầu',
  staff: 'Cán bộ',
  notifications: 'Thông báo',
};
function closeDrawer() {
  document.body.classList.remove('drawer-open');
  display.drawer = false;
  syncMenu();
}
function openDrawer() {
  document.body.classList.add('drawer-open');
  display.drawer = true;
  syncMenu();
}
export function showPage() {
  const directQr = !location.hash && new URLSearchParams(location.search).has('baoTin');
  const report = (directQr || location.hash === '#page/map/report') && currentGroup !== 'command';
  const notices = location.hash === '#page/notifications';
  if (['#page/sites', '#page/cabinets'].includes(location.hash))
    history.replaceState(null, '', location.hash.replace('#page/', '#page/areas/'));
  const jobs = location.hash === '#page/jobs' && currentGroup !== 'public';
  const profile = location.hash === '#page/profile' && currentGroup !== 'public';
  display.workspaceTab = notices ? 'inbox' : profile ? 'profile' : 'jobs';
  const requested = report
    ? 'map'
    : jobs || profile || notices
      ? 'workspaces'
      : location.hash
          .slice(1)
          .replace(/^page\//, '')
          .replace(/^areas\//, '');
  const key = access.pages.includes(requested)
    ? requested
    : currentGroup === 'public' && requested && Object.hasOwn(pageTitles, requested)
      ? 'login'
      : access.home;
  const directory = ['areas', 'sites', 'cabinets', 'partners'].includes(key);
  const parent = directory ? 'areas' : ['warnings', 'emergency'].includes(key) ? 'articles' : key;
  const title =
    key === 'workspaces'
      ? { jobs: 'Công việc', inbox: 'Hộp tin', profile: 'Cá nhân' }[display.workspaceTab]
      : pageTitles[key];
  Object.assign(display, { directory, parent, page: key, title });
  if (report || key !== requested) history.replaceState(null, '', '#page/' + key);
  const mapPages = ['map', 'sites', 'areas'];
  display.mapVisible = mapPages.includes(key);
  if (document.body.dataset.page !== key) {
    void fetch('/api/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: key }),
      keepalive: true,
    }).catch(() => {});
  }
  document.body.dataset.page = key;
  display.pageStatus = '';
  if (state.ready) void loadPageData(key);
  window.dispatchEvent(new CustomEvent('pagechanged', { detail: key }));
  updateMapGroup();

  document.title = document.querySelector('meta[name=application-name]').content + ' · ' + title;
  closeDrawer();
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (report) requestAnimationFrame(() => window.dispatchEvent(new Event('openintake')));
  if (mapPages.includes(key) && typeof map !== 'undefined')
    requestAnimationFrame(() => map?.invalidateSize());
}
const compact = matchMedia('(max-width:800px)');
function syncMenu() {
  const expanded = compact.matches
    ? document.body.classList.contains('drawer-open')
    : !document.body.classList.contains('side-hidden');
  display.expanded = expanded;
  requestAnimationFrame(() => map?.invalidateSize());
}
if (localStorage.getItem('sidebar-hidden') === '1') document.body.classList.add('side-hidden');
compact.addEventListener('change', closeDrawer);
display.toggleMenu = () => {
  if (compact.matches) document.body.classList.contains('drawer-open') ? closeDrawer() : openDrawer();
  else localStorage.setItem('sidebar-hidden', document.body.classList.toggle('side-hidden') ? '1' : '0');
  syncMenu();
};
display.openDrawer = openDrawer;
display.closeDrawer = closeDrawer;
window.addEventListener('hashchange', showPage);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeDrawer();
});
display.contours = [];
for (let i = 0; i < 23; i++) {
  const rx = 45 + i * 9.5,
    ry = 24 + i * 5.5;
  let d = '';
  for (let j = 0; j <= 120; j++) {
    const a = (j / 120) * Math.PI * 2,
      ripple = 1 + 0.09 * Math.sin(3 * a + i * 0.08) + 0.05 * Math.cos(5 * a);
    const x = 388 + Math.cos(a) * rx * ripple,
      y = 89 + Math.sin(a) * ry * ripple;
    d += (j ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  display.contours.push(d + ' Z');
}
