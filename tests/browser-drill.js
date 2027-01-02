import {checkPublicPartners} from './partner-drill.js';
import assert from 'node:assert/strict';
import {checkContest} from './contest-browser.js';
import {checkCatalog} from './catalog-drill.js';
import {checkWrites} from './write-drill.js';
import {checkWeakNetwork} from './network-drill.js';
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
const password=randomUUID(),env={...process.env,NODE_ENV:'test',DEMO_PIN:'1',DUTY_PHONE:'',BACKUP_MIRROR_DIR:'',DATABASE_URL:url.href,DEPUTY_PASSWORD:password,COMMANDER_PASSWORD:password,SUPER_ADMIN_PASSWORD:password,APP_PUBLIC_URL:'',PORT:'3292'};
const base='http://127.0.0.1:3292';
let child,browser;
await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
try{
 if(process.env.CLEAN_INSTALL==='1')await installClean(env);
 else for(const t of ['db:setup:dev','db:seed:demo'])execFileSync('npm',['run',t],{env,stdio:'ignore'});
 child=spawn('node',[process.cwd()+'/backend/src/server.js'],{env,stdio:['ignore','pipe','inherit']});
 await new Promise((r,j)=>{child.stdout.once('data',r);child.once('exit',j)});
 browser=await chromium.launch();
 if(process.env.CLEAN_INSTALL==='1')await checkWeakNetwork(browser,base);
 const checkEye=async (page,selector)=>{
   const field=page.locator(selector);
   const value=await field.inputValue();
   for(const type of ['text','password']){
     await field.locator('xpath=ancestor::label[1]').locator('button.reveal-secret').click();
     if(selector.includes('.pin-dialog')){
       const cells=await field.locator('..').locator('span').allTextContents();
       if(cells.join('')!==(type==='text'?value:'●'.repeat(value.length)))throw Error('PIN hiển thị sai');
     }
     if(await field.getAttribute('type')!==type||await field.inputValue()!==value)throw Error('Lỗi hiện ẩn '+selector);
   }
 };
 const page=await browser.newPage({serviceWorkers:'block'});
 page.setDefaultTimeout(4000);
 const errors=[];page.on('pageerror',e=>errors.push(e));
 await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const api=(await browser.newContext()).request;
  const post=async(a,p,data)=>{let r=await a.post(base+'/api/'+p,{data,headers:data.incidentId?{'X-Incident-Id':data.incidentId}:{}});if(!r.ok())throw Error(p+' '+r.status())};
  await post(api,'admin/login',{username:'admin',password});
  await post(api,'su-kien/hien-tai',{name:'Diễn tập mưa lớn tại Hồng Bàng',type:'Mô phỏng'});
  const get=async path=>(await api.get(base+'/api/'+path)).json();
  const offline=await browser.newPage();
  try{
    await offline.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
    await offline.goto(base+'/#page/public');
    await offline.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:12000});
    const title='Thông báo '+randomUUID();
    await post(api,'thong-bao-cong-khai',{title,body:'Kiểm thử đồng bộ'});
    await offline.getByText(title).waitFor({timeout:10000});
    const endpoint='thong-bao-cong-khai';
    const topic=(await get(endpoint)).topics[0];
    await post(api,endpoint,{action:'alert',confirmed:true,topic,title:'Cảnh báo thử',scope:'Khu thử',body:'Mô phỏng',expiresAt:new Date(Date.now()+120000).toISOString()});
    await offline.locator('main .bulletin').getByText('Cảnh báo thử').waitFor({timeout:10000});
    await post(api,endpoint,{action:'withdraw',confirmed:true,id:(await get(endpoint)).alerts[0].id});
    await offline.locator('main .bulletin').waitFor({state:'detached',timeout:10000});
    const paths=await offline.evaluate(async()=>Promise.all((await caches.keys()).map(async key=>(await(await caches.open(key)).keys()).map(req=>new URL(req.url).pathname))));
    if(paths.flat().some(path=>path.startsWith('/api/')))throw Error('Cache chứa dữ liệu API');
    await offline.context().setOffline(true);
    await offline.reload({waitUntil:'domcontentloaded'});
    await offline.waitForSelector('#public-home:not([hidden])',{timeout:10000});
    await offline.goto(base+'/#page/map');
    await offline.waitForSelector('#map .leaflet-overlay-pane canvas',{timeout:10000,state:'attached'});
    await offline.waitForFunction(()=>document.getElementById('status').textContent.includes('Ngoại tuyến'),null,{timeout:10000});
    await offline.waitForSelector('#tile-addresses li',{state:'attached',timeout:10000});
    console.log('SSE thông báo, tải lại ngoại tuyến và phạm vi cache đạt');
  }finally{await offline.close();}
  const account=(await get('admin/users')).rows.find(u=>u.login==='0000000101');
  const activationCode='000000';
  const check=async()=>{const result=await page.evaluate(()=>[location.hash,document.body.dataset.group,innerWidth,document.documentElement.scrollWidth]);console.log(result);if(result[2]<result[3])throw Error('overflow')};
  await page.setViewportSize({width:360,height:760});
  await page.goto(base+'/#page/public');
  await page.waitForSelector('.public-brand .info-tip');
  const directions=new URL(await page.locator('.site-footer .office-directions').getAttribute('href'));
  assert.equal(directions.origin+directions.pathname,'https://www.google.com/maps/dir/');
  assert.equal(directions.searchParams.get('destination'),'856 Tôn Đức Thắng, Hồng Bàng, Hải Phòng, Việt Nam');
  assert.match(await page.locator('#copyright').innerText(),/Hệ thống thông tin Ban Chỉ huy phòng thủ dân sự/);
  await page.waitForSelector('#exercise-note');
  await page.waitForSelector('#duty-example');
  if(await page.locator('a[href*="00xx"]').count())throw Error('Số mẫu không được phép gọi');
  for(const width of [320,360,390,430,600]){
    await page.setViewportSize({width,height:820});
    await check();
    for(const selector of ['.public-brand img','.public-brand h1']){
      const box=await page.locator(selector).boundingBox();
      if(Math.abs(box.x+box.width/2-width/2)>1)throw Error('Lệch tiêu đề '+selector+' ở '+width);
    }
  }
  await page.setViewportSize({width:360,height:820});
  for(const number of [112,113,114,115]){
    if(!await page.locator('a[href="tel:'+number+'"] svg').isVisible())throw Error('Thiếu nút gọi '+number);
  }
  if(await page.locator('#shared-map').isVisible())throw Error('Bản đồ trên cổng tin');
  const headlines=await page.locator('#public-home .story strong').allTextContents();
  assert.equal(new Set(headlines).size,headlines.length);
  assert.equal(await page.locator('.news-highlights .story').count(),4);
  assert.equal(await page.locator('.news-highlights .lead').count(),0);
  assert.equal(await page.locator('.portal-tools input').count(),0);const searchNews=page.locator('#news-search input');
  await searchNews.fill('ngap ung');
  await searchNews.press('Enter');
  await page.waitForSelector('#news-index:focus');
  assert.equal(await page.locator('#news-index .story').count(),1);
  await page.locator('#news-search button').click();
  for(const width of [320,360,390,576,768]){
    await page.setViewportSize({width,height:820});
    await check();
    const nav=page.locator('.portal-nav');
    assert.deepEqual(await nav.getByRole('link').allTextContents(),['Trang chủ','Tin tức','Thông báo','Bản đồ','Điểm sơ tán','Báo tình trạng']);
    assert.equal(await page.locator('.header-login').isVisible(),false);
    assert.ok(await page.locator('.site-footer a[href="#page/login"]').isVisible());
    assert.ok(await nav.evaluate(el=>Array.from(el.querySelectorAll('a')).every(a=>a.offsetHeight>=44&&a.scrollWidth<=a.clientWidth+1)));
  }
  await page.setViewportSize({width:360,height:820});
  await page.locator('.portal-nav').getByText('Thông báo',{exact:true}).click();
  await page.waitForSelector('#ward-notices:focus');
  await checkPublicPartners(page);
  await page.click('#quick-areas');
  await page.waitForSelector('#public-areas:modal');
  const centered = await page.locator('#public-areas').evaluate(el=>{
    const r=el.getBoundingClientRect();
    return Math.abs(r.left+r.right-innerWidth)<2 && Math.abs(r.top+r.bottom-innerHeight)<2;
  });
  if(!centered)throw Error('Danh sách tổ chưa căn giữa');
  await page.keyboard.press('Escape');
  await page.click('#citizen-status-open');
  await page.waitForSelector('body[data-page=public] #citizen-status-panel');
  await page.waitForSelector('#citizen-status-panel[open]');
  await page.keyboard.press('Escape');
  await page.goto(base+'/#page/map');
  await page.locator('#map .office-marker').waitFor({state:'attached'});
  assert.equal(await page.locator('#map .office-marker').count(),1);
  const resetView=page.locator('#map .map-reset-view');
  await resetView.click();
  await page.locator('#map .leaflet-control-zoom-in').click();
  await resetView.focus();
  await page.keyboard.press('Enter');
  const office=page.locator('#shared-map .office-map');
  await office.locator('summary').click();
  const mapUrl=new URL(await office.locator('iframe').getAttribute('src'));
  if(!mapUrl.searchParams.get('q').startsWith('856 Tôn Đức Thắng'))throw Error('Sai địa chỉ thường trực');
  await office.locator('summary').click();
  await page.click('.receipt-panel summary');
  await page.waitForSelector('.receipt-panel input[name=code]');
  await page.click('.receipt-panel summary');
  await page.setViewportSize({width:360,height:740});
  await page.waitForSelector('#map.leaflet-container');
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  const rect=await page.locator('#map').boundingBox();
  console.log('Map 360x740',rect);
  if(Math.min(740,rect.y+rect.height)-Math.max(0,rect.y)<370)throw Error('Thiếu diện tích bản đồ');
  if(await page.locator('#layer-areas').isVisible())throw Error('Lớp bản đồ chưa thu gọn');
  await page.click('.layers-toggle');
  await page.waitForSelector('.layer-sheet:modal #layer-areas');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.layer-sheet',{state:'hidden'});
  await page.click('.report-entry');
  await page.check('#citizen-status-form [value=can_ho_tro]');
  await page.check('#citizen-urgent');
  if(!await page.locator('#citizen-status-form input[type=checkbox]:invalid').count())throw Error('Thiếu địa điểm');
  await page.fill('#citizen-callback','0123456789');
  if(!await page.locator('#citizen-status-form').evaluate(form=>form.checkValidity()))throw Error('Số gọi lại hợp lệ '+await page.locator('#citizen-status-form :invalid').evaluateAll(els=>els.map(el=>el.id+' '+el.validationMessage)));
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
  await check();
  await page.check('#citizen-status-form [value=an_toan]');
  if(await page.isChecked('#citizen-urgent')||await page.locator('#citizen-urgent').isVisible())throw Error('Mức khẩn cấp khi an toàn');
  await page.goto(base+'/#page/login');
  await page.waitForSelector('#phone-login');
  for(let pass=0;pass<2;pass++){
    await page.waitForSelector('#map .leaflet-map-pane',{state:'detached'});
    await page.goto(base+'/#page/map');
    await page.waitForFunction(()=>document.querySelectorAll('#map .leaflet-map-pane').length===1 && document.querySelectorAll('#map .legend-overlay').length===1);
    await page.goto(base+'/#page/login');
    await page.waitForSelector('#phone-login');
  }
  for(const width of [320,768,1440,360]){
    await page.setViewportSize({width,height:800});
    await check();
  }
  {
    assert.equal(await page.locator('#sidebar,#menu-toggle,#mobile-more,#drawer-scrim').count(),0);
    await page.locator('.portal-nav').getByRole('link',{name:'Trang chủ',exact:true}).waitFor();
    const toggle=async(id,value)=>{
      const input=page.locator('#'+id);
      const button=page.locator('[aria-controls="'+id+'"]');
      await input.fill(value);
      for(const type of ['text','password']){
        await button.click();
        if(await input.getAttribute('type')!==type||await input.inputValue()!==value)throw Error('Hiện ẩn '+id);
        if(id==='login-pin'){
          const cells=await page.locator('#phone-login .six-pin span').allTextContents();
          if(cells.join('')!==(type==='text'?value:'●'.repeat(6)))throw Error('Hiển thị PIN');
        }
      }
      await input.fill('');
    };
    await toggle('login-pin','123456');
    await page.click('.login-panel details summary');
    await toggle('login-password','kiem-tra-hien-an');
    await page.click('.login-panel details summary');
  }
  const login=async pin=>{
   await page.fill('#phone-login [name=phone]',account.login);
   await page.fill('#phone-login [name=pin]',pin);
   await page.click('#phone-login button:not([type=button])');
  };
  const checkInlineError=async text=>{
    const note=page.locator('.field-error:visible').filter({hasText:text}).first();
    await note.waitFor({timeout:3500});
    const id=await note.getAttribute('id');
    if(!await page.locator('[aria-invalid=true][aria-describedby~="'+id+'"]').count())throw Error('Lỗi thiếu liên kết '+text);
    if(await page.locator('dialog[role=alertdialog]:visible').count())throw Error('Lỗi nhập liệu mở hộp thoại');
  };
  await page.click('#phone-login button:not([type=button])');
  await checkInlineError('bắt buộc');
  await page.fill('#phone-login [name=phone]','abc123');
  await page.fill('#phone-login [name=pin]','123456');
  await page.click('#phone-login button:not([type=button])');
  await checkInlineError('số điện thoại');
  await login('345678');
  await checkInlineError('không hợp lệ');
  await login(activationCode);
  const personal=activationCode==='539812'?'539813':'539812';
  await page.fill('dialog [name=current]',activationCode);
  await page.fill('.pin-dialog [name=pin]','000000');
  await page.fill('.pin-dialog [name=repeat]','000000');
  for(const key of ['current','pin','repeat'])await checkEye(page,'.pin-dialog [name='+key+']');
  await page.click('.pin-dialog [data-action=save]');
  await checkInlineError('không được');
  for(const key of ['pin','repeat'])await page.fill('dialog [name='+key+']',personal);
  await Promise.all([page.waitForEvent('load'),page.click('.pin-dialog [data-action=save]')]);
  await login(personal);
  await page.waitForSelector('#staff-orders');
  await page.click('#staff-intake a');
  await page.waitForSelector('body[data-page=map] #citizen-status-panel');
  await page.goto(base+'/#page/notifications');
  await page.waitForSelector('#notifications');
  const previousSize=page.viewportSize();
  await page.setViewportSize({width:1440,height:850});
  await page.goto(base+'/#page/map');
  await page.waitForSelector('#map .leaflet-map-pane',{state:'attached'});
  await page.locator('#map .health-marker').nth(7).waitFor({state:'attached'});
  assert.equal(await page.locator('#map .health-marker').count(),8);
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:850});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    if(!await page.locator('#map').evaluate(el=>getComputedStyle(el).position!=='static' && getComputedStyle(el).overflow==='hidden'))
      throw Error('Bản đồ không giữ ghim trong khung ở độ rộng '+width);
    await check();
  }
  await page.setViewportSize(previousSize);
  await page.goto(base+'/#page/workspaces');
  await page.waitForSelector('[data-work=jobs]');
  await checkProfile(page);
  await page.click('#mfa-panel summary');
  await checkEye(page,'#mfa-form [name=current]');
  await page.click('#mfa-panel summary');
  await page.goto(base+'/#page/jobs');
  await page.waitForSelector('[data-work=jobs]');
  const other=(await browser.newContext()).request;
  const replay=await other.post(base+'/api/admin/phone',{data:{phone:account.login,pin:activationCode}});
  if(replay.status()!==401)throw Error('Mã ban đầu vẫn còn hiệu lực');
  await post(other,'admin/phone',{phone:account.login,pin:personal});
  const sessions=(await(await page.request.get(base+'/api/admin/devices')).json()).rows;
  if(sessions.length!==2)throw Error('Số phiên không đúng');
  await post(page.request,'admin/devices',{device:sessions.find(s=>!s.current).id});
  if((await other.get(base+'/api/tinh-hinh')).status()!==403)throw Error('Chưa thu hồi phiên');
  console.log('Đổi PIN demo, chặn dùng lại mã và thu hồi từ xa thành công');
  await check();
  const incidentId=(await get('su-kien/hien-tai')).data.id;
  const areaId=(await(await page.request.get(base+'/api/admin/session')).json()).staff.area;
  const deputy=(await browser.newContext()).request;
  await post(deputy,'admin/login',{username:'chihuypho',password});
  const ctx=await browser.newContext({serviceWorkers:'block'});const chief=ctx.request;await post(chief,'admin/login',{username:'truongban',password});const orderPath='dieu-hanh/lenh/'+(await(await chief.post(base+'/api/dieu-hanh/lenh',{data:{incidentId,title:'Lệnh thử',summary:'Diễn tập',areaIds:[areaId]},headers:{'X-Incident-Id':incidentId}})).json()).id;
  await post(deputy,orderPath,{action:'duyet',incidentId});
  await post(chief,orderPath,{action:'phat',incidentId});
  const task=page.locator('#staff-order-list article').filter({hasText:'Lệnh thử'}).first();
  await task.getByText('Chờ nhận lệnh').waitFor();
  await page.locator('.alert-bell[data-tone=danger]').waitFor({timeout:10000});
  await page.click('.alert-bell');
  await page.locator('.order-event').filter({hasText:'Lệnh thử'}).first().click();
  await page.locator('#bell-panel').waitFor({state:'hidden'});
  await task.getByRole('button',{name:'Xác nhận đã nhận lệnh'}).press('Enter');
  await task.locator('.progress-log summary').click();
  await task.getByLabel('Diễn biến hiện trường').fill('Đang hỗ trợ di chuyển');
  await task.getByLabel('Đơn vị tham gia').fill('Đơn vị thử');
  await task.getByRole('button',{name:'Gửi tiến độ'}).click();
  await task.getByText(/Đã ghi tiến độ/).waitFor();
  await task.locator('.progress-log summary').click();
  await task.getByLabel('Kết quả thực hiện').fill('Đã thực hiện');
  await task.getByRole('button',{name:'Tăng Số lượt người hỗ trợ'}).click();
  await task.locator('input[type=file]').setInputFiles('frontend/assets/icon-192.png');
  await task.getByRole('img',{name:'Ảnh sẽ gửi kèm báo cáo'}).waitFor();
  await task.getByRole('button',{name:'Bỏ ảnh'}).click();
  await task.locator('input[maxlength="160"]').fill('Cổng nhà văn hóa');
  const beforeReport=page.viewportSize();
  for(const width of [320,360,390,768,1024,1440]){
    await page.setViewportSize({width,height:850});
    await check();
    if(await task.evaluate(el=>el.scrollWidth>el.clientWidth+1))throw Error('Tràn thẻ lệnh '+width);
  }
  await page.setViewportSize(beforeReport);
  await task.getByRole('button',{name:'Gửi báo cáo hoàn thành'}).click();
  await task.getByText('Đã báo cáo',{exact:true}).waitFor();
  await task.getByText('Đã thực hiện',{exact:true}).waitFor();
  await task.getByText('Hỗ trợ 1 lượt').waitFor();
  await task.getByText('Cổng nhà văn hóa').waitFor();
  console.log('staff order ok');await checkContest({ctx,base});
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
  const item={code:randomUUID(),time:Date.now(),body:{incidentId,areaId,requestId:randomUUID(),peopleCount:2,urgent:true,landmark:'Cổng trường QA',status:'can_ho_tro'}};
  item.body.code=item.code;
  await page.context().setOffline(true);
  await page.evaluate(async item=>{await citizenBox.put(item);if(await citizenBox.flush())throw Error('offline');},item);
  await page.context().setOffline(false);
  await page.evaluate(async()=>{await Promise.all([citizenBox.flush(),citizenBox.flush()]);});
  if((await get('tinh-hinh')).rows.length!==1)throw Error('sync failed');
  async function checkHeaderAlert(){
    await page.locator('header .alert-bell[data-tone=danger] span').filter({hasText:/^1$/}).waitFor({timeout:18000});
    if(await page.locator('.help-alert[open],.intake-inbox:popover-open').count())throw Error('Cảnh báo tự mở hộp thoại');
    const size=page.viewportSize();
    for(const width of [320,360,390,768,1024,1440]){
      await page.setViewportSize({width,height:850});
      await check();
      await page.locator('.alert-bell').click({trial:true,timeout:3000});
    }
    await page.setViewportSize(size);
  }
  await checkHeaderAlert();
  await page.click('.alert-bell');
  await page.locator('.intake-inbox:popover-open').waitFor();
  await page.keyboard.press('Escape');
  console.log('offline delivery once');
  const logout=async()=>{
    const old=(await page.context().cookies()).find(c=>c.name==='hb_admin');
    await page.click('#account-menu summary');
    await Promise.all([page.waitForEvent('load'),page.click('#account-menu #staff-logout')]);
    if((await page.context().cookies()).some(c=>c.name==='hb_admin'))throw Error('Cookie còn tồn tại');
    const replay=await fetch(base+'/api/tinh-hinh',{headers:{Cookie:'hb_admin='+old.value}});
    if(replay.status!==403)throw Error('Phiên chưa bị thu hồi');
    console.log('Logout and session revocation OK');
  };
  await logout();
  await page.goto(base+'/#page/login');
  await page.click('.login-panel details summary');
  await page.fill('#login-ui [name=username]','admin');
  await page.fill('#login-ui [name=password]','wrong-password');
  await page.click('#login-ui button:not([type=button])');
  await checkInlineError('không hợp lệ');
  await page.fill('#login-ui [name=password]',password);
  await Promise.all([page.waitForEvent('load'),page.click('#login-ui button:not([type=button])')]);
  await page.goto(base+'/#page/workspaces');
  await post(api,'cong-dan/trang-thai',{duty:true,requestId:randomUUID(),code:randomUUID(),landmark:'Cổng trường QA',status:'can_ho_tro',peopleCount:2,details:'QA trực ban'});
  await page.goto(base+'/#page/overview');
  await page.reload();
  await checkHeaderAlert();
  await page.click('.dispatch-links a[href="#page/rescue"]');
  const duty=page.locator('.duty-queue');
  const ticket=duty.locator('article').filter({hasText:'QA trực ban'});
  await ticket.getByText('Tiếp nhận',{exact:true}).click();
  await ticket.locator('textarea').fill('Đã kiểm tra tại chỗ');
  await ticket.getByText('Hoàn thành',{exact:true}).click();
  await ticket.waitFor({state:'detached'});
  await duty.locator('select').selectOption('history');
  await ticket.getByText(/Đã kiểm tra tại chỗ/).waitFor();
  await page.goto(base+'/#page/workspaces');
  await checkProfile(page);
  await page.click('#password-settings summary');
  for(const key of ['current','next','repeat'])await checkEye(page,'#password-form [name='+key+']');
  await page.locator('#profile-role').filter({hasText:'Cán bộ thường trực phòng thủ dân sự'}).waitFor();
  await page.goto(base+'/#page/map');
  await page.locator('#map-feature-list [data-office=standing]').waitFor({state:'attached'});
  assert.equal(await page.locator('.office-map').count(),0);
  await page.goto(base+'/#page/staff');
  assert.equal(await page.locator('.office-map').count(),0);
  for(const title of ['Trưởng ban chỉ huy phòng thủ dân sự phường Hồng Bàng','Phó trưởng ban chỉ huy phòng thủ dân sự phường Hồng Bàng'])
    await page.locator('#org-tree').getByText(title,{exact:true}).first().waitFor({state:'attached'});
  await page.locator('#org-tree').getByText('Cán bộ thường trực phòng thủ dân sự',{exact:true}).first().waitFor({state:'attached'});

  await page.click('.directory-list summary');
  await page.waitForSelector('#staff [data-op=pin]');
  for(const width of [320,360,768,1024,1440]){
    await page.setViewportSize({width,height:800});
    await check();
    if(width===1440&&process.env.FORM_PREVIEW){
      await page.locator('#person-table').scrollIntoViewIfNeeded();
      await page.screenshot({path:process.env.FORM_PREVIEW+'staff.png'});
    }
    if(await page.locator('#staff button[data-op]').evaluateAll(buttons=>buttons.some(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)))throw Error('Tràn nút cán bộ');
  }
  if(process.env.CLEAN_INSTALL==='1'){
    await checkCatalog(page);
    await page.goto(base+'/#page/areas');
    await page.locator('.browse-records:visible').first().click();
    await page.waitForFunction(()=>document.querySelector('#edit-table').value==='areas');
    const [file]=await Promise.all([page.waitForEvent('download'),page.click('#export-records')]);
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.click('#import-records')]);
    const {readFile}=await import('node:fs/promises');
    await picker.setFiles({name:file.suggestedFilename(),mimeType:'text/csv',buffer:await readFile(await file.path())});
    await page.waitForSelector('dialog.question-box[open]');
    const [result]=await Promise.all([
      page.waitForResponse(r=>r.url()===base+'/api/admin/catalog'&&r.request().method()==='POST'),
      page.click('dialog.question-box button[value=yes]')
    ]);
    if(!result.ok()||(await get('tong-quan')).areas.length!==2)throw Error('Nhập lại CSV làm sai danh mục');
    await page.click('#admin-directory .dialog-close');
    console.log('Xuất và nhập lại CSV địa bàn đạt');
  }
  await page.setViewportSize({width:1024,height:768});
  await page.goto(base+'/#page/areas/sites');
  if(process.env.CLEAN_INSTALL==='1'){
    await page.setViewportSize({width:1440,height:850});
    const menu=page.locator('.side-nav .area-menu');
    await menu.locator('[data-section=sites]').focus();
    for(const [key,expected] of [['End','partners'],['ArrowRight','areas'],['ArrowLeft','partners'],['Home','areas']]){
      await page.keyboard.press(key);
      if(!await menu.locator('[data-section='+expected+']').evaluate(a=>a===document.activeElement))throw Error('Điều hướng '+key);
    }
    await page.keyboard.press('Escape');
    if(await menu.evaluate(m=>m.open||document.activeElement!==m.querySelector('summary')))throw Error('Đóng mục địa bàn');
    await page.setViewportSize({width:1024,height:768});
  }
  await page.locator('#site-form').evaluate(form=>{
    for(const parent of document.querySelectorAll('details'))if(parent.contains(form))parent.open=true;
  });
  await page.fill('#site-name','   ');
  await page.fill('#site-code','TEST-UI');
  await page.click('#site-form [type=submit]');
  await checkInlineError('khoảng trắng');
  await page.fill('#site-name','Điểm thử');
  await page.fill('#site-capacity','-2');
  await page.click('#site-form [type=submit]');
  await checkInlineError('tối thiểu');
  await page.fill('#site-capacity','1.5');
  await page.click('#site-form [type=submit]');
  await checkInlineError('số nguyên');
  await page.route('**/api/nguy-co',route=>route.fulfill({json:{data:[{id:randomUUID(),kind:'Cây đổ',note:'Điểm thử',lat:20.86,lng:106.65,created_at:new Date().toISOString(),approved:false}]}}));
  await page.goto(base+'/?admin#page/rescue');
  const risk=page.locator('.hazard-feed article').first();
  await risk.waitFor();
  assert.ok(await risk.locator('.publish-risk').isDisabled());
  await risk.locator('.verify-risk').click();
  assert.ok(await risk.locator('.publish-risk').isEnabled());
  for(const width of [320,360,390,768,1024,1440]){
    await page.setViewportSize({width,height:850});
    await check();
    assert.ok(await risk.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.querySelector('.risk-decision').getBoundingClientRect().top>el.querySelector('.risk-tools').getBoundingClientRect().bottom));
  }
  await page.setViewportSize({width:1024,height:768});
  await page.unroute('**/api/nguy-co');
  await checkHeaderAlert();
  await page.waitForSelector('#rescue-list',{state:'attached'});
  await page.waitForSelector('#triage button');
  await check();
  if(await page.locator('#team-form,#rescue-list select[aria-label="Đội hỗ trợ"]').count())throw Error('Còn bước chọn đội');
  await page.locator('.alert-bell span').filter({hasText:/^1$/}).waitFor({timeout:5000});
  await page.click('.alert-bell');
  await page.locator('.intake-inbox > button').filter({hasText:'Khẩn cấp'}).click({timeout:5000});
  await page.waitForSelector('#triage article');
  await page.waitForFunction(()=>document.querySelector('.alert-bell')?.ariaLabel.includes('0 chưa đọc'),null,{timeout:5000});
  if(await page.locator('.alert-bell span').textContent()!=='1')throw Error('Đọc tin làm mất số khẩn cấp');
  await page.locator('#triage').getByRole('button',{name:'Gợi ý liên hệ'}).first().click();
  const book=page.locator('.call-book[open]');
  await book.getByLabel('Gợi ý theo sự cố').selectOption({label:'Có người bị thương'});
  await book.locator('article').first().waitFor();
  assert.match(await book.locator('article').first().innerText(),/Y tế/);
  assert.equal(await book.locator('.urgent-lines a').first().getAttribute('href'),'tel:115');
  await book.getByRole('searchbox').fill('0225 3530 698');
  await book.locator('a[href="tel:02253530698"]').waitFor();
  await page.keyboard.press('Escape');
  const contactButton=page.locator('#triage button',{hasText:'Liên hệ địa bàn'}).first();
  await page.route('**/api/danh-sach-can-bo',r=>r.fulfill({json:{data:[{id:1,active:true,area:'Tổ thử',role_name:'Tổ trưởng',name:'Cán bộ thử',phone:'090 000 0000'}]}}));
  await contactButton.click();
  await page.selectOption('#triage .contact-list select',{label:'Tổ thử'});
  await page.waitForSelector('#triage .local-person a[href="tel:0900000000"]');
  if(await page.locator('#triage .local-person strong').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>16))throw Error('Tên liên hệ quá lớn');
  await contactButton.click();
  await page.unroute('**/api/danh-sach-can-bo');
  await page.locator('#triage button',{hasText:'Tiếp nhận'}).click();
  await page.locator('#triage button',{hasText:'Lập phiếu'}).click();
  await page.locator('#rescue-list button',{hasText:'Tiếp nhận'}).click();
  await page.fill('#rescue-list textarea','Đã hỗ trợ');
  await page.locator('#rescue-list button',{hasText:'Kết thúc'}).click();
  await page.locator('#rescue-list p',{hasText:'Kết quả: Đã hỗ trợ'}).waitFor();
  console.log('rescue workflow ok');
  if(process.env.CLEAN_INSTALL==='1'){await post(page.request,'admin/login',{username:'truongban',password});await page.reload();await checkWrites({page,browser,base,deputy,incidentId,get});}
  await page.setViewportSize({width:1440,height:920});await check();
  await logout();
  if(errors.length)throw errors[0];
  const context=await browser.newContext();
  const tab=await context.newPage();
  await tab.goto(base);
  await tab.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;});
  const [worker]=context.serviceWorkers();
  await tab.close();
  const visible=await worker.evaluate(async id=>{
    // Headless Chromium cannot display system notifications. Capture the worker's request.
    let pending,shown,confirmation;
    self.registration.showNotification=async(title,options)=>{shown=options;};
    const send=self.fetch.bind(self);
    self.fetch=async(url,init)=>{
      const response=await send(url,init);
      if(url==='/api/push-confirm')confirmation=response.status;
      return response;
    };
    const event=new PushEvent('push',{data:JSON.stringify({id,duty:true,urgent:true,exercise:true,token:crypto.randomUUID()})});
    event.waitUntil=task=>{pending=task;};
    self.dispatchEvent(event);
    await pending;
    return shown?.tag===id && shown?.body.includes('Trực ban') && confirmation===200;
  },randomUUID());
  if(!visible)throw Error('Không hiển thị thông báo khi đóng tab');
  await context.close();
  console.log('Duty notification after tab close OK (synthetic push)');
  const mobile=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await mobile.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const guest=await mobile.newPage();
  guest.setDefaultTimeout(6000);
  await guest.goto(base+'/#page/public');
  await guest.tap('#citizen-status-open');
  await guest.check('#citizen-status-form [value=can_ho_tro]');
  await guest.fill('#citizen-callback','0123456789');
  await mobile.setOffline(true);
  await guest.tap('#citizen-submit');
  await guest.waitForSelector('.send-receipt [role=alert]');
  await guest.waitForSelector('.send-receipt a[href^="tel:"]');
  await mobile.setOffline(false);
  await guest.locator('#citizen-status-result').filter({hasText:'Máy chủ đã nhận tin'}).waitFor();
  if(!await guest.evaluate(async()=>{const rows=await citizenBox.list();return rows.length===1 && rows[0].sent && !rows[0].body;}))throw Error('Không thu gọn biên nhận');
  await mobile.close();
  console.log('Mobile offline, reconnect and callback cleanup OK');
} finally{
 await browser?.close();
 child?.kill();
 if(child&&child.exitCode===null)await new Promise(r=>child.once('exit',r));
 await pool.query('DROP DATABASE '+name);
 await pool.end();
}

async function checkProfile(page){
  await page.goto(base+'/#page/profile');
  await page.waitForSelector('[data-work=profile]');
  assert.equal(await page.locator('[data-work=jobs]').isVisible(),false);
  await page.locator('#devices summary').click();
  await page.locator('#device-list .current').waitFor();
  const device=page.locator('#device-list article').first();
  assert.equal(await device.locator('button').count(),0);
  assert.ok(await device.evaluate(el=>parseFloat(getComputedStyle(el).paddingLeft)>=12&&el.scrollWidth<=el.clientWidth+1));
  await page.locator('#devices summary').press('Escape');
  const expectedName=(await (await page.request.get(base+'/api/admin/session')).json()).staff.name;
  for(const selector of ['#greeting','#account-name','#profile-name'])assert.ok((await page.locator(selector).textContent()).includes(expectedName));
}
