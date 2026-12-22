import {map} from './app.js';
import {getData,el} from './core.js';

const states={
  help:['Cần hỗ trợ','#c32b32','!'],
  safe:['An toàn','#14744d','✓'],
  done:['Đã hỗ trợ','#435370','✓']
};
function kind(r){return r.completed_at?'done':r.status==='an_toan'?'safe':'help';}
function normalized(text){return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');}
export function startSituation(){
  const layer=L.layerGroup().addTo(map);
  const list=el('situation-list');
  const filter=el('situation-filter');
  const query=el('situation-query');
  const timestamp=el('situation-time');
  let rows=[],pending=false,previous='';
  function render(){
    layer.clearLayers();
    list.replaceChildren();
    let missing=0;
    const people={help:0,safe:0,done:0};
    const search=normalized(query.value.trim());
    const matches=rows.filter(r=>(!filter.value||filter.value===kind(r))&&
      normalized([r.id,r.area,r.landmark].join(' ')).includes(search));
    matches.sort((a,b)=>Number(kind(b)==='help')-Number(kind(a)==='help'));
    for(const r of matches){
      const key=kind(r);
      const [label,color,sign]=states[key];
      people[key]+=r.people_count;
      const item=document.createElement('button');
      item.type='button';
      item.style.borderLeft='5px solid '+color;
      item.textContent=[label,r.people_count+' người',r.area,r.landmark,r.id.slice(0,8)].filter(Boolean).join(' · ');
      list.append(item);
      if(r.latitude==null||r.longitude==null){
        missing++;
        item.textContent+=' · Chưa có tọa độ';
        item.disabled=true;
        continue;
      }
      const text=document.createElement('span');
      text.textContent=item.textContent;
      const marker=L.marker([r.latitude,r.longitude],{
        zIndexOffset:key==='help'?2000:1000,
        icon:L.divIcon({className:'situation-icon',iconSize:[28,28],
          html:'<b style="background:'+color+'">'+sign+'</b>'})
      }).bindTooltip(text,{direction:'top'}).addTo(layer);
      item.onclick=()=>{
        map.getContainer().scrollIntoView({block:'center'});
        map.setView(marker.getLatLng(),Math.max(map.getZoom(),16),{animate:false});
        marker.openTooltip();
      };
    }
    el('situation-count').textContent='Theo tin đã lọc · Cần hỗ trợ '+people.help+' · An toàn '+people.safe+' · Đã hỗ trợ '+people.done+' người';
    el('situation-title').textContent=matches.length+' tin · '+missing+' chưa có tọa độ';
  }
  async function load(){
    if(pending||document.hidden)return;
    pending=true;
    try{
      const data=await getData('/api/tinh-hinh');
      if(document.body.dataset.page==='overview')await dashboard(data).catch(()=>{el('dash-time').textContent='Chưa cập nhật được số liệu';});
      const snapshot=JSON.stringify(data);
      if(previous!==snapshot){
        previous=snapshot;
        rows=data.rows;
        window.dispatchEvent(new CustomEvent("intake",{detail:data}));
        render();
      }
      timestamp.textContent=data.incident?data.incident.name+' · '+new Date().toLocaleTimeString('vi-VN'):'Chưa mở sự kiện';
    }catch(error){
      if(error.status===403){
        layer.clearLayers();
        history.replaceState(null,'','/#page/login');
        location.reload();
      }
      el('dash-time').textContent='Mất kết nối · số liệu có thể đã cũ';
      timestamp.textContent='Chưa cập nhật được · dữ liệu có thể đã cũ';
    }finally{pending=false;}
  }
  el('situation').hidden=false;
  query.oninput=filter.onchange=render;
  el('situation-refresh').onclick=load;
  document.addEventListener('visibilitychange',load);
  window.addEventListener('pagechanged',load);
  window.addEventListener('incidentchange',load);
  setInterval(load,3000);
  load();
}

async function dashboard({incident,rows}){
  if(document.body.dataset.page!=='overview')return;
  const sites=(await getData('/api/dieu-hanh/diem')).data;
  const totals={help:0,safe:0,done:0};
  const byArea=new Map();
  for(const row of rows){
    totals[kind(row)]+=row.people_count;
    if(kind(row)!=='help')continue;
    const name=row.area||'Chưa xác định tổ';
    byArea.set(name,(byArea.get(name)||0)+row.people_count);
  }
  const cards=el('dash-cards');
  cards.replaceChildren();
  const metrics=[
    ['Cần hỗ trợ',totals.help,'help'],['Báo an toàn',totals.safe,'safe'],
    ['Đã hỗ trợ',totals.done,'done'],['Đang trú ẩn',sites.reduce((n,r)=>n+r.occupied,0),'sites']
  ];
  for(const [title,total,key] of metrics){
    const a=document.createElement('a');
    a.href=key==='sites'?'#page/sites':'#page/map';
    a.className='dash-'+key;
    a.textContent=title+' ↗';
    const value=document.createElement('strong');
    value.textContent=incident?total.toLocaleString('vi-VN'):'—';
    a.append(value);
    if(key!=='sites')a.onclick=()=>{
      el('situation-query').value='';
      el('situation-filter').value=key;
      el('situation-filter').dispatchEvent(new Event('change'));
      el('situation-list').parentElement.open=true;
    };
    cards.append(a);
  }
  function chart(id,items,empty){
    const host=el(id);
    host.replaceChildren();
    if(!items.length){host.textContent=empty;return;}
    const max=Math.max(1,...items.map(r=>r[1]));
    for(const [name,count,capacity] of items){
      const row=document.createElement('div');
      const label=document.createElement('span');
      const number=document.createElement('b');
      label.textContent=name;
      number.textContent=count+(capacity?' / '+capacity:' người');
      const bar=document.createElement('progress');
      bar.max=capacity||max;
      bar.value=count;
      bar.setAttribute('aria-label',name);
      row.append(label,number);
      if(capacity||id==='dash-areas')row.append(bar);
      host.append(row);
    }
  }
  chart('dash-areas',[...byArea].sort((a,b)=>b[1]-a[1]),incident?'Chưa có tin cần hỗ trợ.':'Mở sự kiện để theo dõi tin mới.');
  chart('dash-sites',incident?sites.map(s=>[s.name,s.occupied,s.capacity]):[],incident?'Chưa có điểm sơ tán.':'Chưa có sự kiện để tính lượt đến và đi.');
  el('dash-time').textContent='Theo tin khai báo · Đơn vị người · '+new Date().toLocaleTimeString('vi-VN');
}
