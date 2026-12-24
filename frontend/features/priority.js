import {ask} from '../core/ui.js';
import {el,getData,postRescue} from '../core/core.js';
import '../data/outbox.js';
function element(tag,text,cls){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text)e.textContent=text;
  return e;
}
function button(label,fn){
  const b=element('button',label);b.type='button';b.className='secondary';
  b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){await ask(e.message,true);}finally{b.disabled=false;}};
  return b;
}
export async function changePin(person,initial=false){
  if(person){
    if(!await ask('Cấp mã kích hoạt mới cho '+person.name+'? PIN cũ và các phiên đăng nhập sẽ hết hiệu lực.'))return;
    try{
      const {activationCode}=await postRescue('/api/admin/pin',{id:person.user_id});
      await ask('Mã kích hoạt của '+person.name+' là '+activationCode+'. Chỉ hiển thị lần này. Giao riêng cho cán bộ, dùng một lần trong 15 phút. Sau khi đăng nhập, đổi PIN trong 5 phút.',true);
    }catch(err){await ask(err.message,true);}
    return;
  }
  const dialog=element('dialog'),form=element('form'),msg=element('p');
  dialog.className='pin-dialog';form.className='stack-form';
  form.append(element('h2',initial?'Đổi PIN trước khi tiếp tục':'Đổi PIN cá nhân'));
  for(const [name,title] of [['current',initial?'Nhập lại mã kích hoạt':'PIN hiện tại'],['pin','PIN mới · 6 số'],['repeat','Nhập lại PIN mới']]){

    const label=element('label',title),input=element('input');
    Object.assign(input,{name,type:'password',inputMode:'numeric',pattern:'[0-9]{6}',maxLength:6,required:true,autocomplete:name==='current'?'current-password':'new-password'});
    label.append(input);form.append(label);
  }

  if(initial)form.append(element('small','Hoàn tất trong 5 phút. Nếu hủy, hãy liên hệ quản trị viên để cấp lại mã.'));
  const save=element('button','Lưu PIN');save.dataset.action='save';
  form.append(element('small','Thay PIN sẽ đăng xuất các phiên của cán bộ và gỡ đăng ký thông báo nền.'),save,button('Hủy',()=>dialog.close()),msg);
  msg.setAttribute('role','status');
  form.onsubmit=async e=>{
    e.preventDefault();save.disabled=true;
    const {pin,repeat,current}=Object.fromEntries(new FormData(form));
    try{
      if(pin!==repeat)throw Error('PIN không khớp.');
      await postRescue('/api/admin/my-pin',{pin,current});
      dialog.close();
      location.hash='page/login';location.reload();
    }catch(err){msg.textContent=err.message;}finally{save.disabled=false;}
  };
  dialog.append(form);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
}
let refreshBox=async()=>{};
export async function sendCitizen(body){
  const item={code:crypto.randomUUID(),time:Date.now(),body};
  body.code=item.code;
  if(!body.incidentId&&!body.duty)throw Error('Chưa xác định sự kiện. Cần kết nối để kiểm tra.');
  let saved=false;
  try{
    const entries=await citizenBox.list();
    if(entries.some(x=>x.sent&&Date.now()-x.time<60000)&&
       !await ask('Máy này vừa gửi tin. Nếu cần đổi tình trạng, hãy tra cứu tin cũ. Bạn vẫn muốn gửi tin riêng cho nhóm khác?'))
      throw Error('Đã hủy gửi tin mới.');
    if(entries.some(x=>x.body&&!x.error&&x.body.incidentId===body.incidentId&&
      ['urgent','areaId','landmark','status','peopleCount','details','latitude','longitude'].every(k=>body[k]===x.body[k])))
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
    const latest=(await citizenBox.list()).find(x=>x.code===item.code);
    if(latest?.error){await refreshBox();throw Error(latest.error+' Tin chưa được xác nhận. Kiểm tra mã tra cứu trước khi gửi lại.');}
    navigator.serviceWorker?.ready.then(r=>r.sync?.register('citizen-send')).catch(()=>{});
  }
  await refreshBox();
  return (sent?'Máy chủ đã nhận tin. Cán bộ chưa xác nhận tiếp nhận.':'Đã lưu trên máy, chưa xác nhận gửi thành công. Xem hàng chờ bên dưới.')+' Giữ kín mã tra cứu '+item.code;
}
function receipts(){
  const panel=element('details'),list=element('div'),msg=element('p'),form=element('form');
  panel.className='csv-panel receipt-panel';
  panel.append(element('summary','Tin báo của tôi · Tra cứu và cập nhật'),
    element('p','Mỗi tin báo tình trạng có một mã riêng. Chọn “Tra cứu” bên cạnh tin đã lưu trên máy này hoặc nhập mã bạn nhận được khi gửi tin.'),
    element('p','Bạn có thể xem cán bộ đã tiếp nhận chưa và sửa tình trạng, số người trước khi tin được tiếp nhận. Giữ kín mã này.'),
    list,form,msg);
  form.className='stack-form';
  form.innerHTML='<label>Mã tra cứu tin báo<input name="code" placeholder="Dán mã của tin đã gửi" maxlength="36" required autocomplete="off"></label><button>Tra cứu</button>';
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
      msg.textContent=[r.name,state,r.people_count+' người',new Date(r.updated_at||r.created_at).toLocaleString('vi-VN'),r.active||!r.incident_id?'':'Sự kiện đã đóng'].filter(Boolean).join(' · ');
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
    if(rows.length)list.append(element('h3','Tin đã gửi và tin chờ gửi trên máy này'),element('small','Mã đã gửi lưu trên máy tối đa 24 giờ khi ứng dụng hoạt động. Xóa mã sau khi sao chép nếu dùng máy chung.'));
    for(const item of rows.sort((a,b)=>b.time-a.time)){
      const line=element('article');line.className='rescue-card';
      line.append(element('strong',item.sent?'Đã gửi':item.error||'Chờ gửi · chưa xác nhận'),
        element('small',new Date(item.time).toLocaleString('vi-VN')),element('p',item.code));
      if(item.body)line.append(element('p',(item.body.status==='an_toan'?'Báo an toàn':'Cần hỗ trợ')+' · '+item.body.peopleCount+' người'));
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
  const pushState=element('p');
  pushState.id='push-state';pushState.setAttribute('role','status');
  el('notifications').before(tools,pushState);
  async function checkPush(){
    if(!window.isSecureContext)return 'Cần HTTPS hoặc localhost để nhận thông báo nền.';
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return 'Trình duyệt chưa hỗ trợ thông báo nền.';
    if(Notification.permission==='denied')return 'Trình duyệt đã chặn thông báo. Hãy mở quyền trong cài đặt trang.';
    if(Notification.permission!=='granted')return 'Chưa cấp quyền thông báo nền trên máy này.';
    const reg=await navigator.serviceWorker.getRegistration();
    const sub=await reg?.pushManager.getSubscription();
    if(!sub)return 'Chưa bật thông báo nền trên máy này.';
    const {data}=await postRescue('/api/push',{endpoint:sub.endpoint,check:true});
    return data.registered?'Máy này đã đăng ký nhận thông báo cho tài khoản hiện tại.':'Chưa đăng ký cho tài khoản hiện tại. Bấm Bật thông báo nền.';
  }
  async function inspect(){
    try{pushState.textContent=await checkPush();}
    catch{pushState.textContent='Chưa kiểm tra được đăng ký. Kiểm tra kết nối rồi thử lại.';}
  }
  void inspect();
  if(session.group==='staff')tools.append(button('Đổi PIN',()=>changePin()));
  const audio=button('Bật âm báo và rung',async()=>{
    if(sound){await sound.close();sound=null;audio.textContent='Bật âm báo và rung';return;}
    sound=new AudioContext();await sound.resume();signal();audio.textContent='Tắt âm báo và rung';
  });
  tools.append(audio,button('Kiểm tra thông báo',inspect),button('Bật thông báo nền',async()=>{
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Thiết bị chưa hỗ trợ thông báo nền.');
    if(await Notification.requestPermission()!=='granted')throw Error('Chưa cấp quyền thông báo.');
    const reg=await navigator.serviceWorker.getRegistration();
    if(!reg?.active)throw Error('Chưa có dịch vụ nền. Tải lại trang qua HTTPS.');
    const {data:key}=await getData('/api/push');
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    await postRescue('/api/push',sub.toJSON());await inspect();await ask('Đã đăng ký thông báo nền.',true);
  }),button('Tắt thông báo nền',async()=>{
    const sub=await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
    if(sub){await postRescue('/api/push',{endpoint:sub.endpoint,remove:true});await sub.unsubscribe();}
    await inspect();await ask('Đã tắt thông báo nền.',true);
  }));
  if(session.group==='command'){
    if(import.meta.env?.PROD){
      if(session.staff.login==='admin')setupReadiness();
      window.dispatchEvent(new CustomEvent('commandready',{detail:session.staff.login}));
      return;
    }
    const logs=element('details'),body=element('div');logs.className='csv-panel';
    logs.id='activity-log';
    if(session.staff.login==='admin'){
      setupReadiness();
      el('backup-panel').hidden=false;
      const backup=el('backup-now'),result=el('backup-result');
      backup.onclick=async()=>{
        if(!await ask('Tạo bản sao mã hóa mới và kiểm tra phục hồi trên máy chủ?'))return;
        backup.disabled=true;
        result.textContent='Đang sao lưu và đối chiếu dữ liệu…';
        try{
          const response=await fetch('/api/admin/backup',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
          const data=await response.json();
          result.textContent=data.message;
        }catch{result.textContent='Mất kết nối. Kiểm tra nhật ký trước khi thử lại.';}
        finally{backup.disabled=false;void load();}
      };
    }
    const tools=element('form'),query=element('input'),kind=element('select'),status=element('p');
    query.type='search';query.maxLength=80;query.placeholder='Tài khoản, mã hoặc thao tác';
    query.setAttribute('aria-label','Tìm nhật ký');
    kind.setAttribute('aria-label','Loại thao tác');
    const actions={visit:'Xem trang',login:'Đăng nhập',create:'Thêm mới',update:'Cập nhật',delete:'Xóa',import:'Nhập CSV',export:'Xuất CSV',other:'Nghiệp vụ khác'};
    for(const [k,v] of Object.entries({business:'Nghiệp vụ và đăng nhập','':'Tất cả thao tác',...actions,login:'Đăng nhập / đăng xuất',error:'Không thành công'}))kind.add(new Option(v,k));
    const more=button('Xem thêm',()=>load(true));
    more.hidden=true;status.role='status';
    tools.append(query,kind,element('button','Tra cứu'));
    const headings=element('div',null,'audit-head');
    for(const text of ['Thời gian','Người thực hiện','Thao tác','Chi tiết','Kết quả'])headings.append(element('span',text));
    body.className='audit-list';
    logs.append(element('summary','Nhật ký thao tác'),tools,status,headings,body,more);
    let cursor,seq=0,params;
    async function load(next=false){
      const current=++seq;
      if(!next){
        body.replaceChildren();
        params=new URLSearchParams({q:query.value.trim(),kind:kind.value});
      }else params.set('before',cursor);
      more.hidden=true;status.textContent='Đang tải…';
      try{
        const result=await getData('/api/nhat-ky?'+params);
        if(seq!==current)return;
        for(const r of result.data){
          const row=element('article');
          const label=r.route==='/api/admin/logout'?'Đăng xuất':r.route==='/api/admin/backup'?'Sao lưu hệ thống':actions[r.kind];
          const subject=r.target||({'/api/admin/phone':'Cán bộ tổ','/api/admin/login':'Ban chỉ huy','/api/admin/users':'Tài khoản','/api/admin/password':'Mật khẩu','/api/admin/pin':'PIN cán bộ','/api/admin/my-pin':'PIN cá nhân','/api/tu-cuu-ho':'Kho vật tư','/api/admin/catalog':'Danh mục','/api/cong-dan/trang-thai':'Tình trạng người dân','/api/nguy-co':'Tin nguy cơ','/api/nhan-tin':'Tiếp nhận tin'})[r.route]||'';
          const date=new Date(r.at);
          const time=element('time',date.toLocaleTimeString('vi-VN')+' · '+date.toLocaleDateString('vi-VN'));
          time.dateTime=r.at;
          row.append(time,element('span',r.actor,'actor'),element('span',label,'operation'),
            element('span',subject||'—','subject'),element('span',r.status>=400?'Lỗi '+r.status:'Thành công','outcome'));
          if(r.status>=400)row.className='failed';
          body.append(row);
        }
        cursor=result.data.at(-1)?.id;
        more.hidden=!result.more;
        status.textContent=body.childElementCount?body.childElementCount+' thao tác':'Không tìm thấy thao tác.';
      }catch(e){if(current===seq)status.textContent=e.message;}
    }
    tools.onsubmit=e=>{e.preventDefault();void load();};
    kind.onchange=()=>load();
    logs.ontoggle=()=>{if(logs.open)void load();};
    window.addEventListener('activitychanged',()=>{
      if(logs.open&&document.body.dataset.page==='system'&&!params?.has('before'))void load();
    });
    el('system-history').append(logs);
    window.addEventListener('pagechanged',({detail})=>{
      if(detail==='system'){
        if(logs.open)void load();
        else logs.open=true;
      }
    });
  }
}

function setupReadiness(){
  const panel=element('details',null,'csv-panel');
  panel.id='readiness';
  const report=element('div'),summary=element('summary','Kiểm tra dữ liệu và thiết lập chỉ huy');
  panel.append(summary,button('Kiểm tra lại',refresh),report);
  el('backup-panel').before(panel);
  panel.ontoggle=()=>{if(panel.open)void refresh();};
  let version=0;
  async function refresh(){
    const key=++version;
    report.textContent='Đang kiểm tra…';
    try{
      const {rows,https,mirror}=await getData('/api/admin/readiness');
      if(key!==version)return;
      report.replaceChildren(element('p',rows.length+' mục cần rà soát. Một hồ sơ có thể xuất hiện ở nhiều nhóm.'));
      if(!https)report.append(element('p','Chưa cấu hình địa chỉ HTTPS cho QR và thông báo nền.'));
      if(!mirror)report.append(element('p','Chưa cấu hình nơi lưu bản sao thứ hai.'));
      const groups=new Map();
      for(const {issue,code} of rows){
        if(!groups.has(issue))groups.set(issue,[]);
        groups.get(issue).push(code);
      }
      for(const [issue,codes] of groups){
        const group=element('details');
        group.append(element('summary',issue+' ('+codes.length+')'));
        report.append(group);
        if(issue!=='Chỉ huy chưa liên kết hồ sơ'){
          group.append(element('p',codes.join(' · ')));
          continue;
        }
        group.open=true;
        for(const login of codes){
          const form=element('form'),input=element('input'),label=element('label',login+' · Họ và tên'),save=element('button','Tạo và liên kết');
          input.required=true;input.maxLength=100;
          label.append(input);form.append(label,save);group.append(form);
          form.onsubmit=async event=>{
            event.preventDefault();
            const name=input.value.trim();
            if(!name||!await ask('Tạo hồ sơ '+name+' cho '+login+'? Người dùng cần đăng nhập lại.'))return;
            save.disabled=true;
            try{
              const result=await postRescue('/api/admin/command-profile',{login,name});
              if(result.relogin){location.replace('/#page/login');location.reload();return;}
              await refresh();
            }catch(error){await ask(error.message,true);}
            finally{save.disabled=false;}
          };
        }
      }
    }catch(error){if(key===version)report.textContent=error.message;}
  }
}
