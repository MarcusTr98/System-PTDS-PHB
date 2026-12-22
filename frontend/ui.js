export function ask(message,notice=false){
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');
    dialog.className='question-box';
    dialog.innerHTML='<form method="dialog"><h2 id="question-title"></h2><p></p><div><button class="secondary" value="no">Hủy</button><button value="yes"></button></div></form>';
    dialog.setAttribute('aria-labelledby','question-title');
    dialog.querySelector('h2').textContent=notice?'Thông báo':'Xác nhận thao tác';
    dialog.querySelector('p').textContent=message;
    const [cancel,ok]=dialog.querySelectorAll('button');
    cancel.hidden=notice;
    ok.textContent=notice?'Đóng':'Xác nhận';
    if(/^Xóa|^Gỡ|^Hủy bản/i.test(message))ok.dataset.action='delete';
    dialog.onclose=()=>{resolve(dialog.returnValue==='yes');dialog.remove();};
    document.body.append(dialog);dialog.showModal();
  });
}
function pinBoxes(input){
  if(input.closest('.six-pin'))return;
  const wrap=document.createElement('span');
  wrap.className='six-pin';
  input.before(wrap);wrap.append(input);
  const cells=Array.from({length:6},()=>{
    const cell=document.createElement('span');
    cell.setAttribute('aria-hidden','true');wrap.append(cell);return cell;
  });
  const draw=()=>{
    input.value=input.value.replace(/\D/g,'').slice(0,6);
    cells.forEach((c,i)=>{
      c.textContent=input.value[i]?'●':'';
      c.classList.toggle('cursor',i===Math.min(5,input.selectionStart??input.value.length));
    });
  };
  for(const event of ['input','focus','keyup','click','select','change'])input.addEventListener(event,draw);
  input.form?.addEventListener('reset',()=>queueMicrotask(draw));
  draw();
}
export function initUI(session){
  const clock=document.getElementById('local-clock');
  const fmt=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',weekday:'long',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  function tick(){const now=new Date();clock.dateTime=now.toISOString();clock.textContent=fmt.format(now);}
  tick();setInterval(tick,15000);
  document.getElementById('greeting').textContent=session.staff?'Xin chào, '+session.staff.name:'Xin chào · Hồng Bàng, Hải Phòng';
  document.getElementById('copyright').textContent='© '+new Date().getFullYear()+' · Hệ Thống Phòng Thủ Dân Sự – Hồng Bàng, Hải Phòng';
  document.addEventListener('input',e=>{
    const n=e.target;
    if(!n.form)return;
    const [lat,lng]=['latitude','longitude'].map(k=>n.form.elements.namedItem(k)||n.form.querySelector(k==='latitude'?'#feature-lat,#site-lat':'#feature-lng,#site-lng'));
    if(lat&&lng&&(n===lat||n===lng)){
      lat.required=lng.value!=='';
      lng.required=lat.value!=='';
    }
  });
  document.addEventListener('reset',e=>{
    for(const n of e.target.querySelectorAll('[name=latitude],[name=longitude],#site-lat,#site-lng,#feature-lat,#feature-lng'))n.required=false;
  });
  const selector='#phone-login input[name=pin],.pin-dialog input[inputmode=numeric]';
  document.querySelectorAll(selector).forEach(pinBoxes);
  new MutationObserver(changes=>{
    for(const change of changes)for(const n of change.addedNodes){
      if(n.nodeType!==1||n.closest('.six-pin'))continue;
      if(n.matches(selector))pinBoxes(n);
      else n.querySelectorAll(selector).forEach(pinBoxes);
    }
  }).observe(document.body,{subtree:true,childList:true});
}
