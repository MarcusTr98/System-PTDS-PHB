import {installClean} from './clean-install.js';
// Optional Playwright installation. Restrict network access to the disposable local server.
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {spawn,execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const {pool}=await import(process.cwd()+'/backend/src/db/database.js');
const url=new URL(process.env.DATABASE_URL);
if(!['localhost','127.0.0.1'].includes(url.hostname))throw Error();
const name='hb_ui_'+randomUUID().replaceAll('-','')+'_test';
url.pathname='/'+name;
const password=randomUUID(),env={...process.env,NODE_ENV:'test',DUTY_PHONE:'',BACKUP_MIRROR_DIR:'',DATABASE_URL:url.href,DEPUTY_PASSWORD:password,SUPER_ADMIN_PASSWORD:password,APP_PUBLIC_URL:'',PORT:'3291'};
const base='http://127.0.0.1:3291';
let child,browser;
await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
try{
 if(process.env.CLEAN_INSTALL==='1')await installClean(env);
 else for(const t of ['db:setup:dev','db:seed:demo'])execFileSync('npm',['run',t],{env,stdio:'ignore'});
 child=spawn('node',[process.cwd()+'/backend/src/server.js'],{env,stdio:['ignore','pipe','inherit']});
 await new Promise((r,j)=>{child.stdout.once('data',r);child.once('exit',j)});
 browser=await chromium.launch();
 const page=await browser.newPage({serviceWorkers:'block'});
 page.setDefaultTimeout(4000);
 const errors=[];page.on('pageerror',e=>errors.push(e));
 await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const api=(await browser.newContext()).request;
  const post=async(a,p,data)=>{let r=await a.post(base+'/api/'+p,{data,headers:data.incidentId?{'X-Incident-Id':data.incidentId}:{}});if(!r.ok())throw Error(p+' '+r.status())};
  await post(api,'admin/login',{username:'admin',password});
  await post(api,'su-kien/hien-tai',{name:'Diễn tập mưa lớn tại Hồng Bàng',type:'Mô phỏng'});
  const get=async path=>(await api.get(base+'/api/'+path)).json();
  const account=(await get('admin/users')).rows.find(u=>u.login==='0000000101');
  const {activationCode}=await(await api.post(base+'/api/admin/pin',{data:{id:account.id}})).json();
  const check=async()=>{const result=await page.evaluate(()=>[location.hash,document.body.dataset.group,innerWidth,document.documentElement.scrollWidth]);console.log(result);if(result[2]<result[3])throw Error('overflow')};
  await page.setViewportSize({width:360,height:760});
  await page.goto(base+'/#page/public');
  await page.waitForSelector('.public-brand .info-tip');
  await page.waitForSelector('#exercise-note');
  await page.waitForSelector('#duty-example');
  if(await page.locator('a[href*="00xx"]').count())throw Error('Số mẫu không được phép gọi');
  for(const width of [320,360,430,600]){
    await page.setViewportSize({width,height:820});
    await check();
    for(const selector of ['.public-brand img','.public-brand h1']){
      const box=await page.locator(selector).boundingBox();
      if(Math.abs(box.x+box.width/2-width/2)>1)throw Error('Lệch tiêu đề '+selector+' ở '+width);
    }
  }
  await page.setViewportSize({width:360,height:820});
  await page.click('.receipt-panel summary');
  await page.waitForSelector('.receipt-panel input[name=code]');
  await page.click('.receipt-panel summary');
  await page.click('#citizen-status-open');
  await page.check('#citizen-status-form [value=can_ho_tro]');
  await page.check('#citizen-urgent');
  if(process.env.FORM_PREVIEW){
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await page.screenshot({path:process.env.FORM_PREVIEW+'home.png'});
  }
  await page.click('#people-more');
  if(await page.inputValue('#citizen-people')!=='2')throw Error('Tăng số người');
  await page.click('#people-less');
  if(await page.inputValue('#citizen-people')!=='1'||!await page.isDisabled('#people-less'))throw Error('Giảm số người');
  await page.click('#citizen-extra summary');
  await page.fill('#citizen-details','Cần di chuyển');
  await page.click('#citizen-extra summary');
  for(const width of [360,768,1280]){
    await page.setViewportSize({width,height:800});
    await check();
    if(process.env.FORM_PREVIEW){
      await page.setViewportSize({width,height:1050});
      const panel=page.locator('#citizen-status-panel');
      await panel.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await panel.screenshot({path:process.env.FORM_PREVIEW+width+'.png'});
    }
  }
  await page.setViewportSize({width:360,height:760});
  for(const number of [112,113,114,115]){
    if(!await page.locator('a[href="tel:'+number+'"] svg').isVisible())throw Error('Thiếu nút gọi '+number);
  }
  await check();
  await page.check('#citizen-status-form [value=an_toan]');
  if(await page.isChecked('#citizen-urgent')||await page.locator('#citizen-urgent').isVisible())throw Error('Mức khẩn cấp khi an toàn');
  await page.goto(base+'/#page/login');
  const login=async pin=>{
   await page.fill('#phone-login [name=phone]',account.login);
   await page.fill('#phone-login [name=pin]',pin);
   await page.click('#phone-login button');
  };
  await login(activationCode);
  const personal=activationCode==='539812'?'539813':'539812';
  await page.fill('dialog [name=current]',activationCode);
  for(const key of ['pin','repeat'])await page.fill('dialog [name='+key+']',personal);
  await Promise.all([page.waitForEvent('load'),page.click('.pin-dialog [data-action=save]')]);
  await login(personal);
  await page.waitForSelector('#staff-orders');
  await check();
  const incidentId=(await get('su-kien/hien-tai')).data.id;
  const areaId=(await(await page.request.get(base+'/api/admin/session')).json()).staff.area;
  const deputy=(await browser.newContext()).request;
  await post(deputy,'admin/login',{username:'chihuypho',password});
  const orderPath='dieu-hanh/lenh/'+(await(await api.post(base+'/api/dieu-hanh/lenh',{data:{incidentId,title:'Lệnh thử',summary:'Diễn tập',areaIds:[areaId]},headers:{'X-Incident-Id':incidentId}})).json()).id;
  await post(deputy,orderPath,{action:'duyet',incidentId});
  await post(api,orderPath,{action:'phat',incidentId});
  await page.click('#staff-order-list button');
  await page.fill('#staff-order-list textarea','Đã thực hiện');
  await page.click('#staff-order-list button');
  await page.getByText('Đã báo cáo · Đã thực hiện').waitFor();
  console.log('staff order ok');
  await page.goto(base+'/#page/map');
  if(await page.locator('#jump-map').count())throw Error('Nút đến bản đồ còn hiển thị');
  await page.waitForSelector('#tile-warning');
  await page.click('#tile-retry');
  await page.waitForSelector('#tile-warning');
  await check();
  await page.click('#tile-directory');
  
  await page.waitForSelector('#tile-addresses li');
  await check();
  await page.setViewportSize({width:430,height:810});await check();
  await page.setViewportSize({width:810,height:430});await check();
  const item={code:randomUUID(),time:Date.now(),body:{incidentId,areaId,requestId:randomUUID(),peopleCount:2,status:'can_ho_tro'}};
  item.body.code=item.code;
  await page.context().setOffline(true);
  await page.evaluate(async item=>{await citizenBox.put(item);if(await citizenBox.flush())throw Error('offline');},item);
  await page.context().setOffline(false);
  await page.evaluate(async()=>{await Promise.all([citizenBox.flush(),citizenBox.flush()]);});
  if((await get('tinh-hinh')).rows.length!==1)throw Error('sync failed');
  console.log('offline delivery once');
  const logout=async()=>{
    const old=(await page.context().cookies()).find(c=>c.name==='hb_admin');
    await page.click('#account-menu summary');
    await Promise.all([page.waitForEvent('load'),page.click('#staff-logout')]);
    if((await page.context().cookies()).some(c=>c.name==='hb_admin'))throw Error('Cookie còn tồn tại');
    const replay=await fetch(base+'/api/tinh-hinh',{headers:{Cookie:'hb_admin='+old.value}});
    if(replay.status!==403)throw Error('Phiên chưa bị thu hồi');
    console.log('Logout and session revocation OK');
  };
  await logout();
  await page.goto(base+'/#page/login');
  await page.click('.login-panel details summary');
  await page.fill('#login-ui [name=username]','admin');
  await page.fill('#login-ui [name=password]',password);
  await Promise.all([page.waitForEvent('load'),page.click('#login-ui button')]);
  await page.setViewportSize({width:1024,height:768});
  await page.goto(base+'/?admin#page/rescue');
  await page.waitForSelector('#rescue-list',{state:'attached'});
  await page.waitForSelector('#triage button');
  await check();
  await post(api,'danh-muc/doi',{name:'Đội diễn tập'});
  await page.locator('#triage button',{hasText:'Tiếp nhận'}).click();
  await page.locator('#triage button',{hasText:'Lập phiếu'}).click();
  for(const name of ['Xác minh','Phân công'])await page.locator('#rescue-list button',{hasText:name}).click();
  await page.fill('#rescue-list textarea','Đã hỗ trợ');
  await page.locator('#rescue-list button',{hasText:'Kết thúc'}).click();
  await page.locator('#rescue-list p',{hasText:'Kết quả: Đã hỗ trợ'}).waitFor();
  console.log('rescue workflow ok');
  await page.setViewportSize({width:1440,height:920});await check();
  await logout();
  if(errors.length)throw errors[0];
} finally{
 await browser?.close();
 child?.kill();
 if(child&&child.exitCode===null)await new Promise(r=>child.once('exit',r));
 await pool.query('DROP DATABASE '+name);
 await pool.end();
}
