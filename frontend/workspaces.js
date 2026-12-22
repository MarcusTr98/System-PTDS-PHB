import {getData} from './core.js';
export async function loadWorkspace(){
  const [roles,session,info]=await Promise.all([getData('/api/danh-muc/vai-tro'),getData('/api/admin/session'),getData('/api/tong-quan')]);
  const user=session.staff;
  if(!user)return;
  document.getElementById('password-settings').hidden=!session.active;
  document.getElementById('password-login').value=user.login;
  document.getElementById('profile-name').textContent=user.name;
  const fields=document.getElementById('profile-fields');
  fields.replaceChildren();
  for(const [label,value] of [
    ['Địa bàn',info.areas.find(a=>a.id===user.area)?.name||(session.active?'Toàn phường':'Chưa phân tổ')],
    ['Tên đăng nhập',user.login],['Điện thoại',user.phone||'Chưa cập nhật'],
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
  const pages=[['map','Tình hình trên bản đồ'],['notifications','Thông báo'],['sites','Điểm sơ tán']];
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
