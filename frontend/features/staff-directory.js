import {el,getData} from '../core/core.js';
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
