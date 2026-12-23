import {cabinetMap} from './field.js';
import {el,getData,postRescue} from '../core/core.js';
import {map,mapSymbol,refresh} from '../core/app.js';
import {ask} from '../core/ui.js';

function node(tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function legend(group){
  const box=node('div',null,'map-legend');
  box.append(node('strong','Chú giải bản đồ'));
  const grid=node('div');
  box.append(grid);
  for(const [shape,color,label] of [
    ['pin','#2362aa','Tổ dân phố'],['sites','#087064','Điểm sơ tán'],['cabinets','#db580e','Tủ cứu hộ'],
    ['flag','#bc1c2a','Nguy cơ đã xác minh'],['person','#2563eb','Vị trí của tôi'],['person','#8054a8','Vị trí chia sẻ'],
    ['pin','#176b62','Ghim công khai'],['pin','#b36a18','Ghim nháp']
  ]){
    if(color==='#b36a18'&&group!=='command')continue;
    const entry=node('span'),icon=node('i');
    icon.innerHTML=mapSymbol(shape,color).options.html;
    entry.append(icon,label);grid.append(entry);
  }
  for(const [symbol,color,label] of [
    ['12','#235791','Số ghim trong cụm'],['!','#c32b32','Cần hỗ trợ'],['✓','#14744d','An toàn'],['✓','#435370','Đã hỗ trợ']
  ]){
    if(group==='public'&&symbol!=='12')continue;
    const entry=node('span'),icon=node('b',symbol);
    icon.style.background=color;entry.append(icon,label);grid.append(entry);
  }
  const zone=node('span');zone.append(node('i',null,'danger-swatch'),'Vùng nguy hiểm');grid.append(zone);
  const line=node('span');line.append(node('i',null,'line-swatch'),'Đường đã vẽ');grid.append(line);
  el('map-note').before(box);
  const control=L.control({position:'bottomleft'});
  control.onAdd=()=>{
    const copy=box.cloneNode(true);copy.classList.add('legend-overlay');
    L.DomEvent.disableClickPropagation(copy);L.DomEvent.disableScrollPropagation(copy);
    return copy;
  };
  control.addTo(map);
}

export function siteSummary(card,s){
  const block=node('div',null,'visit-summary');
  const cap=s.capacity;
  block.append(node('b',cap?(s.occupied>=cap?'Hết chỗ':'Còn '+(cap-s.occupied)+' / '+cap+' chỗ'):'Cần xác nhận số chỗ'));
  if(cap){
    const bar=node('progress');bar.max=cap;bar.value=s.occupied;
    bar.setAttribute('aria-label','Số người đang trú trên sức chứa');
    if(s.occupied>=cap*.9)block.classList.add('near-limit');
    block.append(bar);
  }
  block.append(node('small','Tự khai QR · '+s.qr_count+' người (không cộng vào số đang trú) | Đã xác nhận · '+s.occupied+' người'));
  const old=card.querySelector('.visit-summary');
  if(old)old.replaceWith(block);
  else card.append(block);
}

async function scan(key){
  const dialog=node('dialog',null,'pin-dialog qr-check');
  const close=node('button','Đóng','secondary');
  close.onclick=()=>dialog.close();
  const heading=node('h2','Điểm danh tại nơi sơ tán'),info=node('p'),status=node('p','Đang kiểm tra mã…');
  status.setAttribute('role','status');
  const form=node('form',null,'stack-form');form.hidden=true;
  form.innerHTML='<label>Số người<input type="number" name="count" min="1" max="100" value="1" required></label><button data-action="save"></button>';
  const button=form.querySelector('button'),count=form.elements.count;
  dialog.append(heading,info,form,status,close);document.body.append(dialog);dialog.showModal();
  dialog.onclose=()=>{
    dialog.remove();
    const url=new URL(location.href);url.searchParams.delete('diem');history.replaceState(null,'',url);
  };
  try{
    const device=localStorage.getItem('hb-qr-device')||crypto.randomUUID();
    localStorage.setItem('hb-qr-device',device);
    const send=async body=>(await postRescue('/api/diem-danh',{device,key,...body})).data;
    const r=await send({});
    heading.textContent=r.name;
    info.textContent=[r.address,r.event,r.inside?'Nhóm bạn đã tự khai '+r.inside+' người tại điểm.':r.capacity?'Còn '+Math.max(0,r.capacity-r.occupied)+' chỗ.':'Liên hệ cán bộ để xác nhận chỗ.'].filter(Boolean).join(' · ');
    button.textContent=r.inside?'Tự khai rời điểm':'Tự khai đã đến';
    if(!r.inside&&(!r.capacity||r.occupied>=r.capacity)){
      form.hidden=true;
      status.textContent='Chưa thể ghi lượt đến. Vui lòng liên hệ cán bộ tại điểm.';
      return;
    }
    count.max=r.inside||Math.min(100,r.capacity-r.occupied);count.value=r.inside||1;
    status.textContent=r.inside?'Nhập số người rời đi.':'Mỗi nhóm chỉ tự khai một lần. Gặp cán bộ để xác nhận số người. Dùng lại trình duyệt này khi rời điểm.';
    form.hidden=false;
    let pending;
    form.onsubmit=async e=>{
      e.preventDefault();button.disabled=true;
      try{
        if(pending?.count!==count.valueAsNumber)pending={count:count.valueAsNumber,direction:r.inside?'di':'den',requestId:crypto.randomUUID(),incidentId:r.incidentId};
        const updated=await send(pending);
        form.hidden=true;info.textContent=r.event;
        status.textContent='Đã lưu tự khai cho '+pending.count+' người '+(r.inside?'rời điểm.':'đến điểm.')+' Nhóm còn '+updated.inside+' người theo tự khai. Vui lòng báo cán bộ xác nhận lượt này.';
      }catch(err){status.textContent=err.message||'Chưa xác nhận được. Thử lại trên thiết bị này.';}
      finally{button.disabled=false;}
    };
  }catch(err){status.textContent=err.message||'Không thể điểm danh. Nhờ cán bộ ghi tay.';}
}

function stockBook(){
  el('stock-directory').hidden=el('stock-panel').hidden=false;
  const host=el('stock-list'),form=el('stock-form'),history=el('stock-history'),status=el('stock-status');
  const item=form.elements.namedItem("item");
  const {actionType,count,note}=form.elements;
  let selected,rows=[],last,version=0,pending;
  const quantity=(c,name)=>name==='Áo phao'?c.life_jackets:c.buoys;
  const fmt=n=>n??'—';
  function inputs(){
    const c=rows.find(r=>r.id===selected);
    if(!c)return;
    const current=quantity(c,item.value);
    if(current==null)actionType.value='Kiểm kê';
    actionType.disabled=current==null;
    count.min=actionType.value==='Kiểm kê'?0:1;
    el('stock-label').textContent=(actionType.value==='Kiểm kê'?'Số thực tế':'Số lượng')+' · Tồn '+fmt(current);
    count.value='';pending=null;
  }
  item.onchange=actionType.onchange=inputs;
  async function logs(more=false){
    const seq=++version;
    el('stock-more').hidden=true;
    if(!more){history.replaceChildren();last=null;}
    try{
      const {data}=await getData('/api/tu-cuu-ho?id='+selected+(last?'&before='+last:''));
      if(seq!==version)return;
      if(!data.length&&!last)history.replaceChildren();
      for(const r of data){
        const line=node('article');
        line.append(node('strong',r.action+' · '+r.item+' · '+fmt(r.before_count)+' → '+fmt(r.after_count)),
          node('small',new Date(r.recorded_at).toLocaleString('vi-VN')+' · '+r.actor));
        if(r.note)line.append(node('p',r.note));
        history.append(line);
      }
      last=data.at(-1)?.id;el('stock-more').hidden=data.length<50;
    }catch(e){status.textContent=e.message;}
  }
  function select(id,scroll){
    const c=rows.find(r=>r.id===id);if(!c)return;
    selected=id;form.hidden=false;
    for(const b of host.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
    const preview=el('stock-map');
    preview.replaceChildren();
    cabinetMap(preview,c);
    el('stock-name').textContent=c.name+' · '+c.route;
    note.value='';inputs();status.textContent='';void logs();
    if(scroll)el('stock-panel').scrollIntoView({block:'start'});
  }
  window.addEventListener('directoryready',({detail})=>{
    rows=detail.cabinets;
    host.replaceChildren();
    for(const c of rows){
      const b=node('button',null,'secondary');b.dataset.id=c.id;
      b.append(node('strong',c.name),node('span','Áo phao · '+fmt(c.life_jackets)),node('span','Phao · '+fmt(c.buoys)));
      b.onclick=()=>select(c.id,true);host.append(b);
    }
    if(!rows.length){el('stock-map').replaceChildren();form.hidden=true;history.replaceChildren();host.replaceChildren();return;}
    selected=rows.find(c=>c.id===selected)?.id||rows[0].id;
    if(document.body.dataset.page==='cabinets')select(selected,false);
  });
  let openFromMap=false;
  window.addEventListener('opencabinet',e=>{
    selected=e.detail;
    if(document.body.dataset.page==='cabinets')select(selected,true);
    else openFromMap=true;
  });
  window.addEventListener('pagechanged',e=>{if(e.detail==='cabinets'){
    select(selected,false);
    if(openFromMap)requestAnimationFrame(()=>el('stock-panel').scrollIntoView({block:'start'}));
    openFromMap=false;
  }});
  el('stock-more').onclick=()=>logs(true);
  el('stock-refresh').onclick=refresh;
  form.onsubmit=async e=>{
    e.preventDefault();
    const c=rows.find(r=>r.id===selected);
    const payload={id:selected,item:item.value,action:actionType.value,count:count.valueAsNumber,note:note.value.trim(),expected:quantity(c,item.value)};
    if(payload.action==='Xuất'&&payload.count>payload.expected){status.textContent='Số lượng vượt tồn kho.';return;}
    if(!await ask(c.name+' · '+payload.action+' '+payload.count+' '+payload.item.toLowerCase()+'?'))return;
    const signature=JSON.stringify(payload);
    if(pending?.signature!==signature)pending={signature,id:crypto.randomUUID()};
    const save=form.querySelector('button');save.disabled=true;
    try{
      const response=await postRescue('/api/tu-cuu-ho',{...payload,requestId:pending.id});
      await refresh();status.textContent=response.message;
    }catch(err){status.textContent=err.message;}
    finally{save.disabled=false;}
  };
}

export function setupLogistics(session){
  legend(session.group);
  if(!import.meta.env?.PROD&&session.group==='command')stockBook();
  if(!import.meta.env?.PROD&&session.group==='staff'){
    el('stock-directory').hidden=false;
    el('stock-refresh').onclick=refresh;
    window.addEventListener('directoryready',({detail})=>{
      el('stock-list').replaceChildren(...detail.cabinets.map(c=>{
        const row=node('article',null,'rescue-card');
        row.append(node('strong',c.name),node('p',c.route||''),node('p','Áo phao · '+(c.life_jackets??'—')+'   Phao · '+(c.buoys??'—')));
        cabinetMap(row,c);
        return row;
      }));
    });
  }
  const key=new URLSearchParams(location.search).get('diem');
  if(key?.length===36)void scan(key);
  el('sites-sync').onclick=async()=>{await refresh();};
}
