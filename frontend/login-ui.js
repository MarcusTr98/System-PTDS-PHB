import {ask} from './ui.js';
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
  sites:'id code name address capacity latitude longitude low high upperLow upperHigh facility note manager approach photo',
  cabinets:'id code name route latitude longitude life_jackets buoys note',
  areas:'id code name latitude longitude', teams:'id name',
  staff:'id name role area login_phone active',public_notices:'id name body',
  map_features:'id name geometry symbol published'
};
const labels={id:'ID',name:'Tên',code:'Mã',address:'Địa chỉ',capacity:'Sức chứa',latitude:'Vĩ độ',longitude:'Kinh độ',
  low:'Tối đa từ (giả định)',high:'Tối đa đến (giả định)',upperLow:'Tầng 2+ từ (giả định)',upperHigh:'Tầng 2+ đến (giả định)',
  manager:'Phụ trách',approach:'Lối tiếp cận',photo:'Ảnh HTTPS',facility:'Cơ sở vật chất',note:'Ghi chú tham khảo',route:'Sông / tuyến đường',life_jackets:'Áo phao',buoys:'Phao',
  role:'Mã vai trò',area:'Mã tổ',login_phone:'Điện thoại',active:'Đang công tác',body:'Nội dung',geometry:'GeoJSON',symbol:'Biểu tượng',published:'Công khai'};
function render(adding=false){
  const name=table.selectedOptions[0]?.text||'danh mục';
  el('export-records').textContent='Xuất CSV · '+name;
  el('import-records').textContent='Nhập CSV · '+name;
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
    input.required=['name','body','geometry','symbol'].includes(key)||(key==='code'&&adding);
    if(key==='login_phone'){
      input.readOnly=!!item.login_phone;
      input.pattern='0[0-9]{9}';input.maxLength=10;
      input.placeholder='10 số, bắt đầu bằng 0';
    }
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
      select.name=key;select.required=key==='role';
      if(key==='area') select.add(new Option('Toàn phường',''));
      for(const row of options) select.add(new Option(row.name,row.id||row.code));
      select.value=item[key]||(key==='role'?'TO_TRUONG':'');
      wrapper.append(select);
      form.append(wrapper);
    }
  }
  if('active' in item){
    const {role,area,active,login_phone}=form.elements;
    const sync=()=>{
      const local=['TO_TRUONG','THUONG_TRUC_DAN_SU'].includes(role.value)&&active.checked;
      area.required=local;
      login_phone.required=local&&!login_phone.readOnly;
      area.disabled=['CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY'].includes(role.value);
      if(area.disabled)area.value='';
    };
    role.onchange=active.onchange=sync;sync();
  }
  if('latitude' in item){
    field('latitude','Vĩ độ','number');
    field('longitude','Kinh độ','number');
    for(const [key,max] of [['latitude',90],['longitude',180]]){
      const input=form.elements[key];
      input.min=-max;input.max=max;
      if(item.id&&document.body.dataset.operator!=='admin'){
        input.readOnly=true;input.title='Chỉ Chỉ huy trưởng được đổi tọa độ đã lưu.';
      }
    }
  }
  if(table.value==='cabinets'){
    field('route','Sông / tuyến đường');
    field('buoys','Số phao · để trống nếu chưa kiểm kê','number');
    field('life_jackets','Số áo phao · để trống nếu chưa kiểm kê','number');
    field('note','Lưu ý khi thiên tai · thông tin tham khảo chưa xác minh','textarea');
  }
  if(table.value==='sites'){
    field('address','Địa chỉ');
    field('manager','Người quản lý');
    field('approach','Lối tiếp cận công khai');
    field('photo','Liên kết ảnh thực tế (HTTPS)','url');
    field('capacity','Sức chứa đã xác nhận · để trống nếu chưa khảo sát','number');

    field('facility','Cơ sở vật chất','textarea');
    for(const [key,label] of Object.entries({low:'Sức chứa tối đa từ',high:'Đến',upperLow:'Tầng 2 trở lên từ',upperHigh:'Đến'}))
      field(key,label+' (ước tính, người)','number');
    field('note','Ghi chú điều hành','textarea');
  }
  const button=document.createElement('button');
  button.dataset.action=adding?'create':'save';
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
  if(table.value==='staff') labels.sort((a,b)=>Number(b[1].startsWith('Chỉ huy trưởng'))-Number(a[1].startsWith('Chỉ huy trưởng'))||a[1].localeCompare(b[1],'vi'));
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

  const {refresh}=await import('./app.js');
  await refresh();
  const {loadMapFeatures}=await import('./map-editor.js');
  await loadMapFeatures();
}
el('delete-record').onclick=async()=>{
  if(!records.value||!await ask('Xóa '+records.selectedOptions[0].textContent+' và dữ liệu phụ thuộc như phân công, mốc hoặc vật tư?'))return;
  try{
    await api('catalog',{table:table.value,id:records.value},'DELETE');
    await reloadDirectory(null,'Đã xóa.');
  }catch(e){status.textContent=e.message;}
};
el('staff-download').onclick=()=>exportRows('staff',el('staff-feedback'));
el('export-records').onclick=()=>exportRows(table.value,status);
async function exportRows(key,output){
  try{
    const data=await api('catalog');
    const keys=columns[key].split(' ');
    const {csvDownload}=await import('./data-exchange.js');
    await csvDownload(key+'.csv',[keys.map(k=>labels[k]),...data[key].map(item=>{
      const row={...item,...item.assumptions};
      if(key==='staff')row.area=data.areas.find(a=>a.id===item.area)?.code||'';
      if(key==='map_features')row.geometry=JSON.stringify(item.geometry);
      return keys.map(k=>row[k]);
    })],key);
  }catch(e){output.textContent=e.message;}
}
let importKey;
el('staff-upload').onclick=()=>{importKey='staff';el('catalog-file').click();};
el('import-records').onclick=()=>{importKey=table.value;el('catalog-file').click();};
el('catalog-file').onchange=async event=>{
  const file=event.target.files[0];
  event.target.value='';
  if(!file)return;
  const key=importKey;
  const output=key==='staff'?el('staff-feedback'):status;
  try{
    catalog=await api('catalog');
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
    if((key!=='staff'&&table.value!==key)||!await ask('Cập nhật '+existing+' và thêm '+(rows.length-existing)+' bản ghi vào '+(key==='staff'?'Cán bộ':table.selectedOptions[0].textContent)+'?'))return;
    const result=await api('catalog',{table:key,rows,source:'csv'});
    if(key==='staff'){
      await (await import('./app.js')).loadStaffDirectory();
      output.textContent=result.message;
    }else await reloadDirectory(result.id,result.message);
  }catch(e){output.textContent=e.message;}
};
el('manage-data').onclick=async()=>{
  try{
    catalog=await api('catalog');
    el('admin-directory').open=true;
    table.value=el('map-dataset').value;
    selectRecord();
    location.hash='page/staff';
    requestAnimationFrame(()=>el('admin-directory').scrollIntoView());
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
    if(dialog.open){
      el('staff-feedback').textContent='Đã lưu hồ sơ '+body.name+'.';
      dialog.close();
    }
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
  try{
    const sub=await navigator.serviceWorker?.getRegistration().then(r=>r?.pushManager?.getSubscription()).catch(()=>null);
    await api('logout',{endpoint:sub?.endpoint});
    if(sub)await sub.unsubscribe().catch(()=>{});history.replaceState(null,'','/#page/public');location.reload();}
  catch(error){status.textContent=error.message;}
};
function showStaff(staff){
  if(!staff) return;
  el('staff-logout').hidden=false;
  const link=el('profile-link');
  link.hidden=false;
  link.querySelector('span').textContent='Hồ sơ và công việc';
  link.setAttribute('aria-label','Không gian cá nhân · '+staff.name);
  const initials=staff.name.trim().split(/\s+/).slice(-2).map(w=>w[0]).join('').toUpperCase();
  link.querySelector('b').textContent=el('profile-avatar').textContent=initials;
}
el('phone-login').onsubmit=async event=>{
  event.preventDefault();
  try{
    const result=await api('phone',Object.fromEntries(new FormData(event.currentTarget)));
    if(result.mustChange){
      event.target.reset();
      const {changePin}=await import('./priority.js');
      return changePin(null,true);
    }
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

const dialog=el('staff-dialog');
el('cancel-person').onclick=()=>dialog.close();
dialog.onclose=()=>{
  el('admin-directory').append(form,status);
  table.value='sites';
  selectRecord();
};
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
export async function personAction(person,op){
  if(op==='pin'){
    const {changePin}=await import('./priority.js');
    return changePin(person);
  }
  const message=el('staff-feedback');
  message.textContent='';
  try{
    if(op==='lock'||op==='delete'){
      const label=op==='delete'?'Xóa hồ sơ, phân công và tài khoản của':person.enabled?'Khóa tài khoản của':'Mở khóa tài khoản của';
      if(!await ask(label+' '+person.name+'?'))return;
      if(op==='delete')await api('catalog',{table:'staff',id:person.id},'DELETE');
      else await api('users',{id:person.user_id,enabled:!person.enabled},'PATCH');
      await reloadDirectory(null,'');
      message.textContent=op==='delete'?'Đã xóa '+person.name+'.':'Đã cập nhật tài khoản '+person.name+'.';
      return;
    }
    form.replaceChildren();
    catalog=await api('catalog');
    table.value='staff';
    selectRecord(person?.id);
    if(!person)el('new-record').click();
    el('person-title').textContent=person?'Sửa hồ sơ · '+person.name:'Thêm cán bộ';
    dialog.append(form,status);
    dialog.showModal();
    form.elements.namedItem('name')?.focus({preventScroll:true});
  }catch(error){message.textContent=error.message;}
}
el('add-person').onclick=()=>personAction(null,'new');
