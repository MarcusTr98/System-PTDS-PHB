const el=id=>document.getElementById(id);
const form=el('edit-catalog'), table=el('edit-table'), records=el('edit-record');
const status=el('edit-status');
let catalog;
async function api(path,body,method='POST'){
  const response=await fetch('/api/admin/'+path,body?{
    method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }:{});
  const data=await response.json();
  if(!response.ok) throw Error(data.message);
  return data;
}
const columns={
  sites:'id code name address capacity latitude longitude low high upperLow upperHigh facility note',
  cabinets:'id code name route latitude longitude life_jackets buoys note',
  areas:'id code name latitude longitude', teams:'id name',
  staff:'id name role area login_phone active',public_notices:'id name body',
  map_features:'id name geometry symbol published'
};
const labels={id:'ID',name:'Tên',code:'Mã',address:'Địa chỉ',capacity:'Sức chứa',latitude:'Vĩ độ',longitude:'Kinh độ',
  low:'Tối đa từ (giả định)',high:'Tối đa đến (giả định)',upperLow:'Tầng 2+ từ (giả định)',upperHigh:'Tầng 2+ đến (giả định)',
  facility:'Cơ sở vật chất',note:'Ghi chú tham khảo',route:'Sông / tuyến đường',life_jackets:'Áo phao',buoys:'Phao',
  role:'Mã vai trò',area:'Mã tổ',login_phone:'Điện thoại',active:'Đang công tác',body:'Nội dung',geometry:'GeoJSON',symbol:'Biểu tượng',published:'Công khai'};
function render(adding=false){
  form.replaceChildren();
  status.textContent='';
  const item=adding?Object.fromEntries(columns[table.value].split(' ').map(k=>[k,k==='active'?true:k==='symbol'?'pin':''])):
    catalog[table.value].find(row=>row.id===records.value);
  el('delete-record').disabled=adding||!item;
  if(!item){status.textContent='Danh mục trống.';return;}
  const data={...item,...item.assumptions};
  function field(key,label,type='text'){
    const wrapper=document.createElement('label');
    wrapper.textContent=label;
    const input=document.createElement(type==='textarea'?'textarea':'input');
    if(type!=='textarea') input.type=type;
    if(key==='code') input.readOnly=!adding;
    input.name=key;
    if(type==='checkbox') input.checked=data[key];
    else input.value=data[key]??'';
    if(type==='number') input.step=['latitude','longitude'].includes(key)?'any':'1';
    input.required=key==='name';
    wrapper.append(input);
    form.append(wrapper);
  }
  if('code' in item) field('code','Mã');
  field('name',table.value==='public_notices'?'Tiêu đề':'Tên');
  if(table.value==='public_notices') field('body','Nội dung công khai','textarea');
  if(table.value==='map_features'){
    data.geometry=adding?'':JSON.stringify(item.geometry);
    field('geometry','GeoJSON · Point hoặc LineString','textarea');
    field('symbol','Biểu tượng · pin, flag hoặc person');
    field('published','Công khai','checkbox');
  }
  if('active' in item){
    field('login_phone','Số điện thoại đăng nhập','tel');
    field('active','Đang công tác','checkbox');
    for(const [key,label,options] of [['role','Chức danh',catalog.roles],['area','Tổ phụ trách',catalog.areas]]){
      const wrapper=document.createElement('label');
      wrapper.textContent=label;
      const select=document.createElement('select');
      select.name=key;
      if(key==='area') select.add(new Option('Toàn phường',''));
      for(const row of options) select.add(new Option(row.name,row.id||row.code));
      select.value=item[key]||'';
      wrapper.append(select);
      form.append(wrapper);
    }
  }
  if('latitude' in item){
    field('latitude','Vĩ độ','number');
    field('longitude','Kinh độ','number');
  }
  if(table.value==='cabinets'){
    field('route','Sông / tuyến đường');
    field('buoys','Số phao · để trống nếu chưa kiểm kê','number');
    field('life_jackets','Số áo phao · để trống nếu chưa kiểm kê','number');
    field('note','Lưu ý khi thiên tai · thông tin tham khảo chưa xác minh','textarea');
  }
  if(table.value==='sites'){
    field('address','Địa chỉ');
    field('capacity','Sức chứa đã xác nhận · để trống nếu chưa khảo sát','number');
    const title=document.createElement('h3');
    title.textContent='Giả định chưa xác minh · chỉ dùng minh họa';
    form.append(title);
    field('facility','Cơ sở vật chất','textarea');
    for(const [key,label] of Object.entries({low:'Sức chứa tối đa từ',high:'Đến',upperLow:'Tầng 2 trở lên từ',upperHigh:'Đến'}))
      field(key,label+' (người)','number');
    field('note','Ghi chú điều hành','textarea');
  }
  const button=document.createElement('button');
  button.textContent=adding?'Tạo bản ghi':'Lưu thay đổi';
  form.append(button);
}
function selectRecord(id){
  records.replaceChildren();
  const labels=catalog[table.value].map(row=>{
    const area=catalog.areas.find(a=>a.id===row.area);
    const role=catalog.roles.find(r=>r.code===row.role);
    return [row.id,[area?'TDP '+area.name:row.code,role?.name,row.name].filter(Boolean).join(' · ')];
  });
  if(table.value==='staff') labels.sort((a,b)=>a[1].localeCompare(b[1],'vi'));
  for(const [key,label] of labels) records.add(new Option(label,key));
  if(id) records.value=id;
  render();
}
table.onchange=()=>selectRecord();
records.onchange=()=>render();
el('new-record').onclick=()=>{records.selectedIndex=-1;render(true);};
async function reloadDirectory(id,message){
  catalog=await api('catalog');
  selectRecord(id);
  status.textContent=message;
  if(el('accounts').open)await loadAccounts();
  const {refresh}=await import('./app.js');
  await refresh();
  const {loadMapFeatures}=await import('./map-editor.js');
  await loadMapFeatures();
}
el('delete-record').onclick=async()=>{
  if(!records.value||!confirm('Xóa '+records.selectedOptions[0].textContent+' và dữ liệu phụ thuộc như phân công, mốc hoặc vật tư?'))return;
  try{
    await api('catalog',{table:table.value,id:records.value},'DELETE');
    await reloadDirectory(null,'Đã xóa.');
  }catch(e){status.textContent=e.message;}
};
el('export-records').onclick=async()=>{
  try{
    const key=table.value;
    const data=await api('catalog');
    const keys=columns[key].split(' ');
    const {csvDownload}=await import('./data-exchange.js');
    csvDownload(key+'.csv',[keys.map(k=>labels[k]),...data[key].map(item=>{
      const row={...item,...item.assumptions};
      if(key==='staff')row.area=data.areas.find(a=>a.id===item.area)?.code||'';
      if(key==='map_features')row.geometry=JSON.stringify(item.geometry);
      return keys.map(k=>row[k]);
    })]);
  }catch(e){status.textContent=e.message;}
};
el('import-records').onclick=()=>el('catalog-file').click();
el('catalog-file').onchange=async event=>{
  const file=event.target.files[0];
  event.target.value='';
  if(!file)return;
  try{
    const key=table.value;
    const {parseCsv}=await import('./csv-import.js');
    const [head,...lines]=parseCsv(await file.text());
    const keys=columns[key].split(' ');
    if(!head||head.length!==keys.length||keys.some((k,i)=>head[i]!==labels[k])||!lines.length)
      throw Error('Dùng đúng cột của tệp xuất từ danh mục này.');
    const rows=lines.map((line,i)=>{
      const fail=()=>{throw Error('Kiểm tra dòng dữ liệu '+(i+1));};
      if(line.length!==keys.length) fail();
      return Object.fromEntries(keys.map((k,j)=>{
        let v=line[j].trim();
        if(/^'[=+@-]/.test(v))v=v.slice(1);
        if(['capacity','latitude','longitude','low','high','upperLow','upperHigh','life_jackets','buoys'].includes(k)){
          v=v===''?null:Number(v);
          if(v!==null&&!Number.isFinite(v))fail();
        }else if(['active','published'].includes(k)){
          if(!/^(true|false)$/i.test(v))fail();
          v=v.toLowerCase()==='true';
        }else if(k==='geometry')v=JSON.parse(v);
        else if(k==='area'&&v){
          v=catalog.areas.find(a=>a.code===v)?.id;
          if(!v)fail();
        }
        return [k,v];
      }));
    });
    const existing=rows.filter(r=>r.id).length;
    if(table.value!==key||!confirm('Cập nhật '+existing+' và thêm '+(rows.length-existing)+' bản ghi vào '+table.selectedOptions[0].textContent+'?'))return;
    const result=await api('catalog',{table:key,rows});
    await reloadDirectory(result.id,result.message);
  }catch(e){status.textContent=e.message;}
};
el('manage-data').onclick=async()=>{
  try{
    catalog=await api('catalog');
    table.value=el('map-dataset').value;
    selectRecord();
    location.hash='page/staff';
  }catch(e){el('map-download-status').textContent=e.message;}
};
async function openDirectory(){
  catalog=await api('catalog');
  selectRecord();
  el('admin-directory').hidden=false;
  el('manage-data').hidden=false;
  document.body.dataset.admin='true';
  window.dispatchEvent(new Event('adminready'));
}
form.onsubmit=async event=>{
  event.preventDefault();
  const body={table:table.value,id:records.value};
  for(const input of form.elements) if(input.name)
    body[input.name]=input.type==='checkbox'?input.checked:input.type==='number'?(input.value===''?null:input.valueAsNumber):input.value.trim();
  try{
    if(body.table==='map_features')body.geometry=JSON.parse(body.geometry);
    const result=body.id?await api('catalog',body,'PATCH'):await api('catalog',{table:body.table,rows:[body]});
    await reloadDirectory(result.id,result.message);
  }catch(error){status.textContent=error.message;}
};
el('login-ui').onsubmit=async event=>{
  event.preventDefault();
  const login=event.currentTarget;
  try{
    await api('login',Object.fromEntries(new FormData(login)));
    login.reset();
    history.replaceState(null,'','/#page/overview');
    location.reload();
  }catch(error){el('login-ui-status').textContent=error.message;}
};
el('staff-logout').onclick=async()=>{
  try{await api('logout',{});history.replaceState(null,'','/#page/public');location.reload();}
  catch(error){status.textContent=error.message;}
};
function showStaff(staff){
  if(!staff) return;
  el('staff-logout').hidden=false;
  const username=document.createElement('span');
  username.textContent=staff.name+' · ';
  el('staff-logout').replaceChildren(username,'Đăng xuất');

}
el('phone-login').onsubmit=async event=>{
  event.preventDefault();
  try{
    const result=await api('phone',Object.fromEntries(new FormData(event.currentTarget)));
    showStaff(result.staff);
    history.replaceState(null,'','/#page/workspaces');
    location.reload();
  }catch(error){el('login-ui-status').textContent=error.message;}
};
export async function initLogin(session){
  showStaff(session.staff);
  if(session.active){
    try{await openDirectory();}
    catch(error){status.textContent=error.message;el('admin-directory').hidden=false;}
  }
}
window.addEventListener('positionchanged',async()=>{
  try {
    catalog=await api('catalog');
    selectRecord(records.value);
  } catch(error){status.textContent=error.message;}
});

let accounts=[];
function renderAccounts(){
  const tbody=el('account-table').tBodies[0];
  tbody.replaceChildren();
  const search=el('account-search').value.trim().toLowerCase();
  for(const user of accounts){
    if(![user.name,user.area,user.login].join(' ').toLowerCase().includes(search))continue;
    const row=tbody.insertRow();
    const command=user.access_group==='command';
    const status=!user.enabled?'Đã khóa':user.active===false?'Ngừng công tác':!user.login?'Thiếu số điện thoại':'Hoạt động';
    for(const value of [user.name||user.login,user.area||(command?'Toàn phường':'Chưa phân tổ'),user.login||'—',
      user.last_login_at?new Date(user.last_login_at).toLocaleString('vi-VN'):'Chưa đăng nhập',status])
      row.insertCell().textContent=value;
    const cell=row.insertCell();
    if(command)continue;
    const action=document.createElement('button');
    action.type='button';
    action.className='secondary';
    action.textContent=user.enabled?'Khóa':'Mở khóa';
    action.onclick=async()=>{
      if(!confirm(action.textContent+' tài khoản '+user.name+'?'))return;
      action.disabled=true;
      try{
        await api('users',{id:user.id,enabled:!user.enabled},'PATCH');
        await loadAccounts();
      }catch(error){el('account-status').textContent=error.message;}
      finally{action.disabled=false;}
    };
    cell.append(action);
  }
  el('account-status').textContent=tbody.rows.length+' / '+accounts.length+' tài khoản';
}
async function loadAccounts(){
  try{
    accounts=(await api('users')).rows;
    renderAccounts();
  }catch(error){el('account-status').textContent=error.message;}
}
el('accounts').ontoggle=()=>{if(el('accounts').open)void loadAccounts();};
el('account-search').oninput=renderAccounts;
