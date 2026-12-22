import {getData} from './core.js';
export async function loadWorkspace(){
  const roles=await getData('/api/danh-muc/vai-tro');
  const role=roles.data.find(r=>r.code===document.body.dataset.role);
  document.getElementById('role-workspace-title').textContent=role?.name||'Ban chỉ huy';
  const links=document.getElementById('role-workspace-links');
  links.replaceChildren();
  const pages=[['map','Tình hình trên bản đồ'],['notifications','Thông báo'],['sites','Điểm sơ tán']];
  if(document.body.dataset.group==='command') pages.push(['staff','Quản lý danh mục'],['reports','Báo cáo']);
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
