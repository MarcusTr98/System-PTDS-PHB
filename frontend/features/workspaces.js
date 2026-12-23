import {getData,postRescue} from '../core/core.js';
export async function loadWorkspace(){
  const [roles,session,info]=await Promise.all([getData('/api/danh-muc/vai-tro'),getData('/api/admin/session'),getData('/api/tong-quan')]);
  const user=session.staff;
  if(!user)return;
  const panel=document.getElementById('staff-orders');
  panel.hidden=session.group!=='staff'||!user.area;
  if(!panel.hidden)await loadLocalOrders();
  document.getElementById('password-settings').hidden=!session.active;
  document.getElementById('password-login').value=user.login;
  document.getElementById('profile-name').textContent=user.name;
  const fields=document.getElementById('profile-fields');
  fields.replaceChildren();
  for(const [label,value] of [
    ['Địa bàn',info.areas.find(a=>a.id===user.area)?.name||(session.active?'Toàn phường':'Chưa phân tổ')],
    ['Tên đăng nhập',user.login],['Điện thoại',user.phone||'—'],
    ['Đăng nhập gần nhất',user.lastLogin?new Date(user.lastLogin).toLocaleString('vi-VN'):'—']
  ]){
    const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=value;box.append(dt,dd);fields.append(box);
  }
  const role=roles.data.find(r=>r.code===user.role);
  document.getElementById('role-workspace-title').textContent='Công việc của tôi';
  document.getElementById('profile-role').textContent=role?.name||'Ban chỉ huy';
  const links=document.getElementById('role-workspace-links');
  links.replaceChildren();
  const pages=[['map','Tình hình trên bản đồ'],['notifications','Thông báo'],['areas/sites','Điểm sơ tán']];
  if(document.body.dataset.group==='command') pages.push(['staff','Cán bộ và phân công'],['reports','Báo cáo']);
  for(const [page,label] of pages){
    const link=document.createElement('a');
    link.href='#page/'+page;
    link.textContent=label;
    links.append(link);
  }
  const {incident,rows}=await getData('/api/tinh-hinh');
  const pending=rows.filter(r=>r.status==='can_ho_tro'&&!r.completed_at);
  document.getElementById('workspace-summary').textContent=incident?
    incident.name+' · '+pending.length+' tin cần hỗ trợ trong phạm vi phụ trách':'Chưa mở sự kiện.';
}

const passwordForm=document.getElementById('password-form');
const feedback=document.getElementById('password-status');
passwordForm.onsubmit=async event=>{
  event.preventDefault();
  const {current,next,repeat}=Object.fromEntries(new FormData(passwordForm));
  if(next===current||next!==next.trim()||!/[\p{L}]/u.test(next)||!/[0-9]/.test(next)){
    feedback.textContent='Mật khẩu mới cần khác mật khẩu cũ, có chữ và số, không có khoảng trắng đầu cuối.';return;
  }
  if(next!==repeat){feedback.textContent='Hai mật khẩu mới chưa khớp.';return;}
  const submit=passwordForm.querySelector('button');
  submit.disabled=true;
  try{
    const response=await fetch('/api/admin/password',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({current,next,repeat})});
    feedback.textContent=(await response.json()).message;
    if(response.ok)passwordForm.reset();
  }catch{feedback.textContent='Lỗi kết nối. Hãy kiểm tra lại trước khi gửi.';}
  finally{submit.disabled=false;}
};
window.addEventListener('hashchange',()=>{
  passwordForm.reset();
  feedback.textContent='';
  document.getElementById('password-settings').open=false;
});

async function loadLocalOrders(){
  const list=document.getElementById('staff-order-list');
  const {data,incidentId}=await getData('/api/dieu-hanh/lenh');
  if(list.querySelector('form[data-editing]'))return;
  list.replaceChildren();
  if(!data.length)list.textContent='Không có lệnh gửi đến tổ trong sự kiện này.';
  for(const order of data){
    const recipient=order.recipients[0];
    const card=document.createElement('article');
    card.className='rescue-card';
    const title=document.createElement('strong'),summary=document.createElement('p');
    title.textContent=order.title+' · '+recipient.areaName;
    summary.textContent=order.summary;
    card.append(title,summary);list.append(card);
    if(recipient.report||order.status!=='da_phat'){
      card.append('Đã báo cáo · '+recipient.report);
      continue;
    }
    const form=document.createElement('form'),submit=document.createElement('button'),status=document.createElement('p');
    const reporting=!!recipient.acknowledgedAt;
    const input=document.createElement('textarea');
    if(reporting){
      input.maxLength=2000;input.required=true;input.placeholder='Kết quả thực hiện';
      input.setAttribute('aria-label','Kết quả thực hiện');form.append(input);
    }
    submit.textContent=reporting?'Gửi báo cáo':'Xác nhận đã nhận lệnh';
    status.setAttribute('role','status');form.append(submit,status);card.append(form);
    form.onsubmit=async e=>{
      e.preventDefault();submit.disabled=true;
      try{
        await postRescue('/api/dieu-hanh/lenh/'+order.id,{
          incidentId,areaId:recipient.areaId,action:reporting?'bao_cao':'xac_nhan',report:input.value
        });
        delete form.dataset.editing;
        await loadLocalOrders();
      }catch(error){status.textContent=error.message;submit.disabled=false;}
    };
  }
}
