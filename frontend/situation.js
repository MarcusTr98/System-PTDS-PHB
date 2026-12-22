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
      const snapshot=JSON.stringify(data);
      if(previous!==snapshot){
        previous=snapshot;
        rows=data.rows;
        render();
      }
      timestamp.textContent=data.incident?data.incident.name+' · '+new Date().toLocaleTimeString('vi-VN'):'Chưa mở sự kiện';
    }catch(error){
      if(error.status===403){
        layer.clearLayers();
        history.replaceState(null,'','/#page/login');
        location.reload();
      }
      timestamp.textContent='Chưa cập nhật được · dữ liệu có thể đã cũ';
    }finally{pending=false;}
  }
  el('situation').hidden=false;
  query.oninput=filter.onchange=render;
  el('situation-refresh').onclick=load;
  document.addEventListener('visibilitychange',load);
  window.addEventListener('pagechanged',load);
  window.addEventListener('incidentchange',load);
  setInterval(load,5000);
  load();
}
