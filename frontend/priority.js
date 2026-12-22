import {ask} from './ui.js';
import {el,getData,postRescue} from './core.js';
import './outbox.js';
function element(tag,text){
  const e=document.createElement(tag);
  if(text)e.textContent=text;
  return e;
}
function button(label,fn){
  const b=element('button',label);b.type='button';b.className='secondary';
  b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){await ask(e.message,true);}finally{b.disabled=false;}};
  return b;
}
export function changePin(person,first=false){
  const dialog=element('dialog'),form=element('form'),msg=element('p');
  dialog.className='pin-dialog';form.className='stack-form';
  form.append(element('h2',person?'Đặt PIN · '+person.name:first?'Đổi PIN ban đầu':'Đổi PIN cá nhân'));
  for(const [name,title] of [['current','PIN hiện tại'],['pin','PIN mới · 6 số'],['repeat','Nhập lại PIN mới']]){
    if(person&&name==='current')continue;
    const label=element('label',title),input=element('input');
    Object.assign(input,{name,type:'password',inputMode:'numeric',pattern:'[0-9]{6}',maxLength:6,required:true,autocomplete:name==='current'?'current-password':'new-password'});
    label.append(input);form.append(label);
  }
  if(first){form.elements.current.value='000000';form.elements.current.closest('label').hidden=true;}
  const save=element('button','Lưu PIN');save.dataset.action='save';
  form.append(element('small','Thay PIN sẽ đăng xuất các phiên của cán bộ và gỡ đăng ký thông báo nền.'),save,button('Hủy',()=>dialog.close()),msg);
  msg.setAttribute('role','status');
  form.onsubmit=async e=>{
    e.preventDefault();save.disabled=true;
    const {pin,repeat,current}=Object.fromEntries(new FormData(form));
    try{
      if(pin!==repeat)throw Error('PIN không khớp.');
      const result=await postRescue('/api/admin/'+(person?'pin':'my-pin'),{id:person?.user_id,pin,current});
      dialog.close();
      if(person)el('staff-feedback').textContent=result.message;
      else {location.hash='page/login';location.reload();}
    }catch(err){msg.textContent=err.message;}finally{save.disabled=false;}
  };
  dialog.append(form);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
}
let refreshBox=async()=>{};
export async function sendCitizen(body){
  const item={code:crypto.randomUUID(),time:Date.now(),body};
  body.code=item.code;
  if(!body.incidentId)throw Error('Chưa xác định sự kiện. Cần kết nối để kiểm tra.');
  let saved=false;
  try{
    const entries=await citizenBox.list();
    if(entries.some(x=>x.sent&&Date.now()-x.time<60000)&&
       !await ask('Máy này vừa gửi tin. Nếu cần đổi tình trạng, hãy tra cứu tin cũ. Bạn vẫn muốn gửi tin riêng cho nhóm khác?'))
      throw Error('Đã hủy gửi tin mới.');
    if(entries.some(x=>x.body&&!x.error&&x.body.incidentId===body.incidentId&&
      ['areaId','landmark','status','peopleCount','details','latitude','longitude'].every(k=>body[k]===x.body[k])))
      throw Error('Tin này đã ở hàng chờ.');
    await citizenBox.put(item);saved=true;
  }catch(e){if(e.message==='Tin này đã ở hàng chờ.'||e.message==='Đã hủy gửi tin mới.')throw e;}
  let sent=false;
  if(saved)sent=await citizenBox.deliver(item);
  else{
    try{await postRescue('/api/cong-dan/trang-thai',body);sent=true;}
    catch{throw Error('Không xác nhận được tin và không lưu được trên máy. Mã tra cứu '+item.code);}
  }
  if(!sent){
    navigator.serviceWorker?.ready.then(r=>r.sync?.register('citizen-send')).catch(()=>{});
  }
  await refreshBox();
  return (sent?'Máy chủ đã nhận tin. Cán bộ chưa xác nhận tiếp nhận.':'Đã lưu trên máy, chưa xác nhận gửi thành công. Xem hàng chờ bên dưới.')+' Giữ kín mã tra cứu '+item.code;
}
function receipts(){
  const panel=element('details'),list=element('div'),msg=element('p'),form=element('form');
  panel.className='csv-panel receipt-panel';
  panel.append(element('summary','Tra cứu, cập nhật tình trạng và tin chờ gửi'),list,form,msg);
  form.className='stack-form';
  form.innerHTML='<label>Mã tra cứu riêng<input name="code" maxlength="36" required autocomplete="off"></label><button>Tra cứu</button>';
  msg.setAttribute('role','status');
  el('citizen-status-panel').after(panel);
  const edits=element('form');edits.className='stack-form';edits.hidden=true;
  edits.innerHTML='<label>Tình trạng<select name="status"><option value="can_ho_tro">Cần hỗ trợ</option><option value="an_toan">Đã an toàn</option></select></label><label>Số người<input type="number" min="1" max="1000" required name="count"></label><button>Cập nhật tin</button>';
  panel.append(edits);
  const code=form.elements.code;
  code.oninput=()=>{edits.hidden=true;msg.textContent='';};
  async function lookup(payload={}){
    edits.hidden=true;
    const key=code.value.trim();
    try{
      const {data:r}=await postRescue('/api/tra-cuu',{code:key,...payload});
      if(key!==code.value.trim())return;
      const state=r.completed_at?'Đã hoàn thành':r.accepted_at?'Cán bộ đã tiếp nhận':r.status==='an_toan'?'Đã báo an toàn':'Đang chờ tiếp nhận';
      msg.textContent=[r.name,state,r.people_count+' người',new Date(r.updated_at||r.created_at).toLocaleString('vi-VN'),r.active?'':'Sự kiện đã đóng'].filter(Boolean).join(' · ');
      edits.elements.status.value=r.status;edits.elements.count.value=r.people_count;
      edits.hidden=!r.active||!!r.completed_at||!!r.accepted_at;
    }catch(e){msg.textContent=e.message;}
  }
  form.onsubmit=e=>{e.preventDefault();lookup();};
  edits.onsubmit=async e=>{
    e.preventDefault();
    if(await ask('Cập nhật tin đã gửi? Khi báo an toàn, tin sẽ rời hàng chờ hỗ trợ.'))
      lookup({status:edits.elements.status.value,count:Number(edits.elements.count.value)});
  };
  refreshBox=async()=>{
    const rows=await citizenBox.list().catch(()=>[]);
    list.replaceChildren();
    if(rows.length)list.append(element('small','Mã đã gửi lưu trên máy tối đa 24 giờ khi ứng dụng hoạt động. Xóa mã sau khi sao chép nếu dùng máy chung.'));
    for(const item of rows.sort((a,b)=>b.time-a.time)){
      const line=element('article');line.className='rescue-card';
      line.append(element('strong',item.sent?'Đã gửi':item.error||'Chờ gửi · chưa xác nhận'),element('p',item.code));
      if(!item.sent)panel.open=true;
      line.append(button('Tra cứu',()=>{code.value=item.code;return lookup();}),
        button(item.sent?'Xóa mã trên máy':'Bỏ tin trên máy',async()=>{
          if(await ask('Xóa trên máy? Thao tác này không thu hồi tin đã đến máy chủ.')){await citizenBox.remove(item.code);await refreshBox();}
        }));
      list.append(line);
    }
  };
  async function sync(){try{if(navigator.onLine)await citizenBox.flush();await refreshBox();}catch{msg.textContent='Không truy cập được bộ nhớ máy.';}}
  list.after(button('Gửi lại tin đang chờ',sync));
  window.addEventListener('online',sync);
  navigator.serviceWorker?.addEventListener('message',e=>{if(e.data==='outbox')refreshBox();});
  setInterval(()=>{if(!document.hidden&&navigator.onLine)sync();},30000);
  void sync();
}
let sound;
export function signal(){
  if(!sound)return;
  const tone=sound.createOscillator(),volume=sound.createGain();
  volume.gain.value=.09;tone.frequency.value=760;tone.connect(volume).connect(sound.destination);
  tone.start();tone.stop(sound.currentTime+.35);
  navigator.vibrate?.([180,90,180]);
}
export function setupPriority(session){
  if(session.group!=='command')receipts();
  if(session.group==='public')return;
  const tools=element('div');tools.className='map-tool-actions';
  el('notifications').before(tools);
  if(session.group==='staff')tools.append(button('Đổi PIN',()=>changePin()));
  const audio=button('Bật âm báo và rung',async()=>{
    if(sound){await sound.close();sound=null;audio.textContent='Bật âm báo và rung';return;}
    sound=new AudioContext();await sound.resume();signal();audio.textContent='Tắt âm báo và rung';
  });
  tools.append(audio,button('Bật thông báo nền',async()=>{
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Thiết bị chưa hỗ trợ thông báo nền.');
    if(await Notification.requestPermission()!=='granted')throw Error('Chưa cấp quyền thông báo.');
    const reg=await navigator.serviceWorker.getRegistration();
    if(!reg?.active)throw Error('Chưa có dịch vụ nền. Tải lại trang qua HTTPS.');
    const {data:key}=await getData('/api/push');
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    await postRescue('/api/push',sub.toJSON());await ask('Đã đăng ký thông báo nền.',true);
  }),button('Tắt thông báo nền',async()=>{
    const sub=await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
    if(sub){await postRescue('/api/push',{endpoint:sub.endpoint,remove:true});await sub.unsubscribe();}
    await ask('Đã tắt thông báo nền.',true);
  }));
  if(session.group==='command'){
    const logs=element('details'),body=element('div');logs.className='csv-panel';
    logs.append(element('summary','Nhật ký · 100 thao tác gần nhất'),body);
    logs.ontoggle=async()=>{
      if(!logs.open)return;
      try{
        const {data}=await getData('/api/nhat-ky');body.replaceChildren();
        for(const r of data)body.append(element('p',[new Date(r.at).toLocaleString('vi-VN'),r.actor,r.method,r.route,r.target,r.status].filter(Boolean).join(' · ')));
      }catch(e){body.textContent=e.message;}
    };
    el('notifications').closest('section').after(logs);
  }
}
