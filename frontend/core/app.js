import {ask} from './ui.js';
import { el, getData, state } from './core.js';
export function mapSymbol(symbol, color = '#176b62') {
  const shapes = {
    sites:'<path d="M1 11 12 1l11 10-2 2-1-1v10H4V12l-1 1z" stroke-linejoin="round"/><path d="M9 22v-8h6v8" fill="white"/>',
    cabinets:'<path d="M4 2h5l3 6 3-6h5l-1 6 3 4-2 10H4L2 12l3-4z" stroke-linejoin="round"/><path d="M12 8v14M4 13h16M4 17h16" fill="none" stroke-width="1.8"/>',
    pin: '<path d="M12 22s8-8 8-14a8 8 0 1 0-16 0c0 6 8 14 8 14z"/><circle cx="12" cy="8" r="2.5" fill="white" stroke="none"/>',
    person: '<circle cx="12" cy="5" r="4"/><path d="M4 21v-4a8 8 0 0 1 16 0v4z"/>',
    flag: '<path d="M5 22V3h2v1c5-4 8 4 14 0v12c-6 4-9-4-14 0v6z"/>'
  };
  return L.divIcon({ className:'map-symbol', iconSize:[32,32], iconAnchor:[16,28],
    html:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="' + color + '" stroke="white" stroke-width="1.5">' +
      (shapes[symbol] || shapes.pin) + '</svg>' });
}
// Không sử dụng ghim mẫu đang mâu thuẫn với địa chỉ trường công bố.
export function locationConflict(s){
  return /phan ch[uâ]+u? trinh/i.test(s.name)&&(/11\s+Hùng Vương/i.test(s.address)||(+s.latitude===20.8655&&+s.longitude===106.6632));
}
export let map;
let layers;
export function updateMapGroup(group) {
  if (!map || !layers) return;
  for (const key of Object.keys(layers)) {
    const visible = el('layer-' + key).checked;
    if (visible) layers[key].addTo(map); else map.removeLayer(layers[key]);
  }
}
export function markerGroup(type){
  return new L.MarkerClusterGroup({maxClusterRadius:40,showCoverageOnHover:false,animate:false,
    iconCreateFunction:cluster=>L.divIcon({className:'pin-cluster cluster-'+type,iconSize:[36,36],html:'<b>'+cluster.getChildCount()+'</b>'})});
}
function initializeMap() {
  map = L.map('map', { zoomControl: false }).setView([20.86, 106.68], 11);
  L.control.zoom({ zoomInTitle: 'Phóng to', zoomOutTitle: 'Thu nhỏ', zoomInText: '+', zoomOutText: '−' }).addTo(map);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; Những người đóng góp OpenStreetMap',
    maxZoom: 19
  });
  const warning=el('tile-warning');
  let tileTimer,failed=false;
  tiles.on('loading',()=>{
    failed=false;
    clearTimeout(tileTimer);
    tileTimer=setTimeout(()=>{warning.hidden=false;},8000);
  }).on('tileerror',()=>{failed=true;warning.hidden=false;})
    .on('load',()=>{clearTimeout(tileTimer);warning.hidden=map.hasLayer(tiles)&&!failed;}).addTo(map);
  el('tile-light').onclick=()=>{
    clearTimeout(tileTimer);
    tiles.remove();
    warning.hidden=false;
    warning.querySelector('span').textContent='Đang dùng sơ đồ các điểm, không có nền đường phố.';
    el('tile-light').hidden=true;
    if(el('tile-addresses').hidden)el('tile-directory').click();
  };
  el('tile-retry').onclick=()=>{
    warning.hidden=true;
    warning.querySelector('span').textContent='Nền bản đồ tải chậm hoặc thiếu một số vùng.';
    el('tile-light').hidden=false;
    if(map.hasLayer(tiles))tiles.redraw();else tiles.addTo(map);
  };
  el('tile-directory').onclick=()=>{
    const directory=el('tile-addresses');
    directory.hidden=!directory.hidden;
    el('tile-directory').setAttribute('aria-expanded',String(!directory.hidden));
  };
  layers=Object.fromEntries(['areas','sites','cabinets'].map(k=>[k,markerGroup(k).addTo(map)]));
  const full=L.control({position:'topright'});
  full.onAdd=()=>{
    const b=document.createElement('button');
    b.type='button';b.className='full-map-toggle';b.textContent='⛶ Toàn màn hình';
    L.DomEvent.disableClickPropagation(b);
    function toggle(on){
      document.body.classList.toggle('expanded-map',on);
      b.textContent=on?'× Thu nhỏ':'⛶ Toàn màn hình';
      b.setAttribute('aria-pressed',String(on));
      requestAnimationFrame(()=>{map.invalidateSize();if(!on)el('map').scrollIntoView({block:'center'});});
    }
    b.onclick=()=>toggle(!document.body.classList.contains('expanded-map'));
    window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('expanded-map'))toggle(false);});
    window.addEventListener('pagechanged',()=>{if(document.body.classList.contains('expanded-map'))toggle(false);});
    return b;
  };
  full.addTo(map);
  for (const key of Object.keys(layers)) {
    el('layer-' + key).addEventListener('change', event => {
      updateMapGroup(document.body.dataset.group);
    });
  }
}
function renderList(id, items, describe) {
  const list = el(id);
  list.replaceChildren();

  for (const item of items) {
    const row = document.createElement('li');
    row.textContent = describe(item);
    list.append(row);
  }
}
const places=el('fixed-place');
const hint=el('position-status');
let placing=null;
function cancelPlacement(){
  placing=null;
  el('cancel-place').hidden=true;
  places.disabled=false;
  hint.textContent='';
}
function showPositionTools(){
  cancelPlacement();
  el('position-tools').hidden=document.body.dataset.operator!=='admin'||document.body.dataset.group!=='command';
}
window.addEventListener('adminready',showPositionTools);
window.addEventListener('viewgroupchange',showPositionTools);
window.addEventListener('hashchange',cancelPlacement);
el('cancel-place').onclick=cancelPlacement;
el('move-place').onclick=()=>{
  if(!places.value)return;
  window.dispatchEvent(new Event('placingfixed'));
  placing=places.selectedOptions[0];
  places.disabled=true;
  el('cancel-place').hidden=false;
  hint.textContent='Bấm lên bản đồ để đặt ghim '+placing.textContent;
};
async function placeOnClick({latlng}){
  if(!placing)return;
  const option=placing;
  cancelPlacement();
  if(!await ask('Lưu vị trí '+option.textContent+' tại '+latlng.lat.toFixed(6)+', '+latlng.lng.toFixed(6)+'?'))return;
  try{
    const response=await fetch('/api/admin/position',{method:'PATCH',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({cabinet:option.dataset.cabinet==='true',site:option.dataset.site==='true',id:option.value,latitude:latlng.lat,longitude:latlng.lng})});
    const result=await response.json();
    if(!response.ok)throw Error(result.message);
    await refresh();
    window.dispatchEvent(new Event('positionchanged'));
    hint.textContent='Đã lưu vị trí.';
  }catch(error){hint.textContent=error.message;}
}
function renderMap(data) {
  const previous=places.value;
  places.replaceChildren();
  for(const item of [...data.sites,...data.cabinets,...data.areas]){
    const site=!data.areas.includes(item);
    const prefix=site?(data.cabinets.includes(item)?'Tủ cứu hộ · ':''):'TDP ';
    const opt=new Option(prefix+item.name+((site?item.latitude==null:!item.marker)?' · chưa đặt':''),item.id);
    opt.dataset.cabinet=String(data.cabinets.includes(item));
    opt.dataset.site=String(site && !data.cabinets.includes(item));
    places.add(opt);
    if(previous===item.id)opt.selected=true;
  }
  Object.values(layers).forEach(layer => layer.clearLayers());
  const bounds = L.latLngBounds([]);
  for (const area of data.areas) {
    if(area.marker?.type==='Point'){
      const [lng,lat]=area.marker.coordinates;
      const label=document.createElement('span');
      label.textContent='TDP '+area.name;
      L.marker([lat,lng],{icon:mapSymbol('pin','#2362aa')}).bindTooltip(label,{direction:'top',offset:[0,-24]}).addTo(layers.areas);
      bounds.extend([lat,lng]);
    }
    if (!area.boundary) continue;
    try {
      const shape = L.geoJSON(area.boundary);
      const label = document.createElement('span');
      label.textContent = area.name;
      shape.bindTooltip(label).addTo(layers.areas);
      if (shape.getBounds().isValid()) bounds.extend(shape.getBounds());
    } catch { /* Bỏ qua GeoJSON chưa hợp lệ */ }
  }
  let points = 0;
  for (const key of ['sites', 'cabinets']) {
    for (const item of data[key]) {
      if(key==='sites'&&locationConflict(item))continue;
      const { latitude: lat, longitude: lng } = item;
      if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng) ||
          Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
      const label = document.createElement('span');
      label.textContent=item.name+(item.assumptions||item.code?.startsWith('DEMO-')?' · Vị trí tham khảo':'');
      if(key==='cabinets') label.textContent='Tủ cứu hộ · '+item.name;
      const color={sites:'#087064',cabinets:'#db580e'}[key];
      const pin=L.marker([lat,lng],{icon:mapSymbol(key,color)})
        .bindTooltip(label,{direction:'top',offset:[0,-24]}).addTo(layers[key]);
      if(key==='cabinets')pin.bindPopup(()=>{
        const box=document.createElement('div');
        const heading=document.createElement('strong');heading.textContent='Tủ cứu hộ · '+item.name;
        box.append(heading,document.createElement('br'),'Áo phao · '+(item.life_jackets??'—'),document.createElement('br'),'Phao · '+(item.buoys??'—'));
        const directions=document.createElement('a');
        directions.href='https://www.google.com/maps/dir/?'+new URLSearchParams({api:1,destination:[lat,lng].join(',')});
        directions.target='_blank';directions.rel='noopener noreferrer';
        directions.textContent='Chỉ đường Google Maps ↗';
        box.append(document.createElement('br'),directions);
        if(document.body.dataset.group==='command'){
          const link=document.createElement('a');link.textContent='Mở sổ tủ →';link.href='#page/areas/cabinets';
          link.onclick=()=>window.dispatchEvent(new CustomEvent('opencabinet',{detail:item.id}));
          box.append(document.createElement('br'),link);
        }
        return box;
      });
      if(key==='sites')pin.bindPopup(()=>{
        const popup=document.createElement('div');
        const title=document.createElement('strong');
        title.textContent=item.name;
        popup.append(title,document.createElement('br'),item.address||'');
        window.dispatchEvent(new CustomEvent('siteinfo',{detail:{item:popup,site:item,popup:true}}));
        return popup;
      });
      bounds.extend([lat, lng]);
      points++;
    }
  }
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
  el('map-note').textContent = bounds.isValid()
    ? 'Chạm hoặc rê chuột lên ghim để xem tên. Chọn cụm số để phóng to.'
    : 'Bản đồ tổng quan địa bàn.';
}
export async function refresh() {
  el('status').textContent = 'Đang tải dữ liệu…';
  el('refresh').disabled = true;
  try {
    const data = await getData('/api/tong-quan');
    const { loadIncident } = await import('../features/workflows.js');
    if(document.body.dataset.group!=='public') await loadIncident();
    for (const key of ['areas', 'sites', 'cabinets']) el('count-' + key).textContent = data.counts[key];
    renderList('areas', data.areas, x => x.code + ' · ' + x.name);
    renderMap(data);
    const directory=el('tile-addresses');
    directory.replaceChildren();
    for(const site of data.sites){
      const entry=document.createElement('li');
      entry.textContent=[site.name,site.address,locationConflict(site)?'Cần xác minh địa chỉ':''].filter(Boolean).join(' · ');
      directory.append(entry);
    }
    if(!data.sites.length)directory.textContent='Chưa có điểm sơ tán được công bố.';
    localStorage.setItem('hong-bang-areas', JSON.stringify(data.areas.map(({id,name}) => ({id,name}))));
    const select = el('rescue-area');
    select.replaceChildren(new Option('Chưa xác định', ''));
    for (const area of data.areas) select.add(new Option(area.name, area.id));
    const filterArea = el('rescue-filter-area');
    filterArea.replaceChildren(new Option('Tất cả', ''));
    for (const area of data.areas) filterArea.add(new Option(area.name, area.id));
    const orderAreas = el('order-areas');
    orderAreas.replaceChildren();
    for (const area of data.areas) orderAreas.add(new Option(area.name, area.id));
    const orderFilter = el('order-filter-area');
    orderFilter.replaceChildren(new Option('Tất cả', ''));
    for (const area of data.areas) orderFilter.add(new Option(area.name, area.id));
    window.dispatchEvent(new CustomEvent('directoryready',{detail:data}));
    state.ready = true;
    await loadPageData(document.body.dataset.page);
    el('status').textContent = 'Cập nhật lúc ' + new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (error) {
    el('status').textContent = error.message || 'Chưa kết nối được hệ thống.';
  } finally { el('refresh').disabled = false; }
}
initializeMap();
map.on('click',placeOnClick);
try { state.activeIncident=JSON.parse(localStorage.getItem('hong-bang-active-incident')||'null'); } catch {}
try {
  for (const area of JSON.parse(localStorage.getItem('hong-bang-areas') || '[]'))
    {el('rescue-area').add(new Option(area.name, area.id));el('citizen-area').add(new Option(area.name,area.id));}
} catch {}
el('refresh').addEventListener('click', refresh);



const contact=el('person-info');
el('info-close').onclick=()=>contact.close();
function node(tag,text,style){
  const item=document.createElement(tag);
  if(text)item.textContent=text;
  if(style)item.className=style;
  return item;
}
function personLink(p){
  const link=node('button',p.name,'person-link');
  link.onclick=()=>{
    contact.querySelector('h2').textContent=p.name;
    el('info-role').textContent=p.role_name+' · '+(p.area?'TDP '+p.area:'Ban chỉ huy phường');
    const phone=node(p.phone?'a':'span',p.phone||'—');
    if(p.phone)phone.href='tel:'+p.phone;
    el('info-phone').replaceChildren(phone);
    contact.showModal();
  };
  return link;
}
function orgCard(p){
  const button=personLink(p);
  button.prepend(node('small',p.role_name));
  return button;
}
function drawOrg(people,areas,search){
  people=people.filter(p=>p.active);
  const tree=el('org-tree');
  tree.replaceChildren();
  const leaders=people.filter(p=>!p.area_code);
  for(const p of leaders)tree.append(orgCard(p));
  const branches=node('div',null,'org-branches');
  for(const area of areas){
    const members=people.filter(p=>p.area_code===area.code);
    if(search&&!members.length)continue;
    const group=node('details');
    group.open=!!search;
    const head=node('summary','TDP '+area.name);
    head.append(node('small',String(members.length)));
    group.append(head);
    for(const p of members)group.append(orgCard(p));
    if(!members.length)group.append(node('p','Chưa phân công'));
    branches.append(group);
  }
  if(branches.childElementCount){
    tree.append(node('strong',branches.childElementCount+' tổ dân phố','org-root'),branches);
  }
}
let directoryRequest=0;
export async function loadStaffDirectory(){
  const version=++directoryRequest;
  const [{personAction},staff,areas]=await Promise.all([import('../features/login-ui.js'),getData('/api/danh-sach-can-bo'),getData('/api/to-dan-pho')]);
  if(version!==directoryRequest)return;
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
  const render=()=>{

    const query=normalize(el('staff-search').value.trim());
    const people=staff.data.filter(p=>normalize([p.name,p.role_name,p.area,p.area_code,p.phone,p.login].join(' ')).includes(query));
    el('staff-empty').hidden=people.length>0;
    drawOrg(people,areas.data,query);
    const list=el('staff');
    list.replaceChildren();
    for(const p of people){
      const row=list.insertRow();
      const name=row.insertCell();
      name.append(personLink(p));
      if(!p.active||!p.enabled)name.append(node('small',p.active?'Đã khóa':'Ngừng công tác'));
      row.insertCell().textContent=p.role_name;
      row.insertCell().textContent=p.area||'Toàn phường';
      row.insertCell().textContent=p.phone||'—';
      const actions=row.insertCell();
      const action=(label,op)=>{
        const btn=node('button',label,'secondary');
        btn.dataset.op=op;
        btn.onclick=async()=>{
          btn.disabled=true;
          try{await personAction(p,op);}finally{btn.disabled=false;}
        };
        actions.append(btn);
      };
      if(document.body.dataset.operator!=='admin'){actions.textContent='Chỉ xem';continue;}
      action('Sửa','edit');
      if(p.access_group!=='command'){
        if(p.active&&p.enabled&&p.user_id&&document.body.dataset.operator==='admin')action(p.has_pin?'Cấp lại mã':'Cấp mã kích hoạt','pin');
        if(p.user_id&&document.body.dataset.operator==='admin')action(p.enabled?'Khóa':'Mở khóa','lock');
        action('Xóa','delete');
      }
    }
  };
  el('staff-search').oninput=render;
  render();
}
const pageLoads = new Map();
export async function loadPageData(page) {
  const loaders = {
    overview: () => Promise.all([import('../features/operations.js').then(m => m.loadMetrics()), import('../features/workflows.js').then(m => m.loadRescues())]),
    rescue: () => import('../features/workflows.js').then(m => m.loadRescues()),
    orders: () => import('../features/workflows.js').then(m => m.loadOrders()),
    sites: () => import('../features/operations.js').then(m => m.loadOperations('sites')),
    staff: loadStaffDirectory,
    notifications: () => import('../features/operations.js').then(m => m.loadOperations('notifications')),
    workspaces: () => Promise.all([import('../features/workspaces.js').then(m => m.loadWorkspace()),import('../features/operations.js').then(m=>m.loadOperations('notifications'))])
  };
  if (!loaders[page]) return;
  const request = (pageLoads.get(page) || 0) + 1;
  pageLoads.set(page, request);
  const status = el('page-load-status');
  if (status) { status.hidden = false; status.textContent = 'Đang tải dữ liệu…'; }
  try {
    await loaders[page]();
    if (status && document.body.dataset.page === page && pageLoads.get(page) === request) status.hidden = true;
  } catch (error) {
    if (status && document.body.dataset.page === page && pageLoads.get(page) === request)
      status.textContent = error.message || 'Chưa tải được dữ liệu.';
  }
}
