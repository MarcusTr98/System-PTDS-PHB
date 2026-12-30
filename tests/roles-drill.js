import pg from 'pg';
import assert from 'node:assert/strict';
import {measureLayout} from './layout-drill.js';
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
const password=randomUUID(),env={...process.env,NODE_ENV:'test',BACKUP_MIRROR_DIR:'',DATABASE_URL:url.href,SECRETARY_PASSWORD:password,DEPUTY_PASSWORD:password,COMMANDER_PASSWORD:password,SUPER_ADMIN_PASSWORD:password,APP_PUBLIC_URL:'',PORT:'3291'};
const base='http://127.0.0.1:3291';
let child,browser;
const db=new pg.Pool({connectionString:url.href});
await pool.query('CREATE DATABASE '+name+' TEMPLATE template0');
try{
 if(process.env.CLEAN_INSTALL==='1')await installClean(env);
 else for(const t of ['db:setup:dev','db:seed:demo'])execFileSync('npm',['run',t],{env,stdio:'ignore'});
 child=spawn('node',[process.cwd()+'/backend/src/server.js'],{env,stdio:['ignore','pipe','inherit']});
 await new Promise((r,j)=>{child.stdout.once('data',r);child.once('exit',j)});
 browser=await chromium.launch();
  const api=(await browser.newContext()).request;
  const post=async(a,p,data)=>{let r=await a.post(base+'/api/'+p,{data,headers:data.incidentId?{'X-Incident-Id':data.incidentId}:{}});if(!r.ok())throw Error(p+' '+r.status())};
  await post(api,'admin/login',{username:'admin',password});
  await post(api,'su-kien/hien-tai',{name:'Diễn tập mưa lớn tại Hồng Bàng',type:'Mô phỏng'});
  const get=async path=>(await api.get(base+'/api/'+path)).json();
  const roles=['guest','admin','chihuypho','truongban','TO_TRUONG','THUONG_TRUC_DAN_SU'];
  const common=['map','areas','areas/sites','areas/cabinets','workspaces'];
  const internal=['overview','rescue','orders','warnings','reports','staff','system'];
  const checks=[],errors=[];
  const incidentId=(await get('su-kien/hien-tai')).data.id;
  const areaId=(await get('tong-quan')).areas[0].id;
  for(const [i,role] of roles.entries()){
    const ctx=await browser.newContext({serviceWorkers:'block'});
    const req=ctx.request;
    const command=i>0&&i<4;
    if(command)await post(req,'admin/login',{username:role,password});
    if(i>=4){
      const phone=i===4?'0000000101':'0000000201';
      const user=(await get('admin/users')).rows.find(x=>x.login===phone);
      const code=(await(await api.post(base+'/api/admin/pin',{data:{id:user.id}})).json()).activationCode;
      const pin=code==='682497'?'682498':'682497';
      await post(req,'admin/phone',{phone,pin:code});
      await post(req,'admin/my-pin',{current:code,pin});
      await post(req,'admin/phone',{phone,pin});
    }
    if(role==='guest'){
      const code=randomUUID();
      const body={incidentId,areaId,requestId:randomUUID(),landmark:'Cổng trường QA',status:'can_ho_tro',peopleCount:2,code};
      await post(req,'cong-dan/trang-thai',body);
      await post(req,'cong-dan/trang-thai',body);
      const result=await req.post(base+'/api/tra-cuu',{data:{code}});
      if((await result.json()).data.people_count!==2||(await get('tinh-hinh')).rows.length!==1)throw Error('Sai đối soát tin khách');
      await post(req,'tra-cuu',{code,status:'an_toan',count:2});
    }
    const csv=await req.post(base+'/api/xuat-csv',{data:{type:'areas',rows:1}});
    assert.equal(csv.status(),i?200:403);
    const duty=base+'/api/truc-ban';
    const expected=command?200:403;
    const [id,move]=[randomUUID(),randomUUID()];
    await db.query("INSERT INTO citizen_status_reports(id,request_id,status,people_count) VALUES($1,$2,'an_toan',1),($3,$4,'an_toan',1)",[id,randomUUID(),move,randomUUID()]);
    checks.push([role,'duty GET',(await req.get(duty)).status(),expected]);
    for(const data of [{id},{id,result:'Đã xác minh'},{id:move,incidentId}]){
      const response=await req.post(duty,{data,headers:data.incidentId?{'X-Incident-Id':incidentId}:{}});
      checks.push([role,'duty POST',response.status(),expected]);
    }
    const changed=await db.query('DELETE FROM citizen_status_reports WHERE id IN ($1,$2) RETURNING id,completed_at,incident_id,accepted_at',[id,move]);
    assert.equal(!!changed.rows.find(r=>r.id===id).completed_at,command);
    assert.equal(!!changed.rows.find(r=>r.id===id).accepted_at,command);
    assert.equal(changed.rows.find(r=>r.id===move).incident_id,command?incidentId:null);
    const sample=randomUUID();
    await db.query("INSERT INTO citizen_status_reports(id,request_id,incident_id,status,people_count,callback_phone) VALUES($1,$2,$3,'can_ho_tro',1,'0123456789')",[sample,randomUUID(),incidentId]);
    const assigned=await req.post(base+'/api/nhan-tin',{data:{id:sample,incidentId,assignArea:areaId},headers:{'X-Incident-Id':incidentId}});
    checks.push([role,'assign area',assigned.status(),expected]);
    const scoped=(await req.get(base+'/api/tinh-hinh'));
    if(scoped.ok()){
      const reports=(await scoped.json()).rows;
      assert.equal(reports.some(r=>r.id===sample && r.callback_phone==='0123456789'),command);
    }
    await db.query('DELETE FROM citizen_status_reports WHERE id=$1',[sample]);
    const paths=['tong-quan','diem-so-tan','to-dan-pho','thong-bao-cong-khai','ban-do/cong-khai','cong-dan/trang-thai','tinh-hinh','dieu-hanh/lenh','dieu-hanh/diem','danh-muc/vai-tro','su-kien/hien-tai','danh-sach-can-bo','admin/catalog','bao-cao/su-kien','nhat-ky','dieu-hanh/cau-cuu','admin/users'];
    for(const [k,path] of paths.entries()){
      const expected=k<6||(k<11&&i)||command?200:403;
      const status=(await req.get(base+'/api/'+path)).status();
      checks.push([role,path,status,expected]);
    }
    const views=!i?['public','login','map']:command?[...common,...internal]:common;
    const p=await ctx.newPage();
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    // Only stub the external document. The browser must allow it through CSP.
    await p.route('https://www.google.com/maps?*',r=>r.fulfill({contentType:'text/html',body:'<main>Map loaded</main>'}));
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>errors.push([role,e.message]));
    p.on('console',msg=>{
      if(msg.type()==='error' && /^(TypeError|ReferenceError|SyntaxError):/.test(msg.text()))errors.push([role,msg.text()]);
    });
    p.on('response',r=>{if(r.url().startsWith(base+'/api/')&&r.status()>=400)errors.push([role,r.status(),new URL(r.url()).pathname])});
    await p.goto(base+'/#page/'+views[0]);
    for(const width of [360,820,1440]){
      await p.setViewportSize({width,height:850});
      for(const v of views){
        await p.goto(base+'/#page/'+v);
        await p.waitForFunction(key=>document.body.dataset.page===key,v.split('/').pop(),{timeout:3000});
        if(width===360 && v==='areas'){
          await p.waitForSelector('#areas li');
          assert.ok(await p.locator('#areas li').count()<=6);
          assert.ok(await p.locator('#area-search').evaluate(e=>e.getBoundingClientRect().top<document.querySelector('#shared-map').getBoundingClientRect().top));
        }
        if(width===360 && v==='map' && i){
          await p.waitForSelector('#situation-query');
          assert.ok(await p.locator('#situation-query').evaluate(e=>e.offsetWidth>200 && document.querySelector('#situation-filter').offsetWidth>100));
        }
        if(v==='reports'){
          await p.waitForSelector('#report-content .field-chart');
          await p.waitForSelector('#export-report:enabled');
          if(role==='admin'&&width===360){
            const [file]=await Promise.all([p.waitForEvent('download'),p.click('#export-report')]);
            if(!file.suggestedFilename().endsWith('.csv')||await file.failure())throw Error('Lỗi xuất CSV');
          }
        }
        if(v==='areas/cabinets'&&!command&&process.env.CLEAN_INSTALL!=='1'){
          await p.waitForSelector('#stock-list article .map-tool-actions button');
          const aligned=await p.evaluate(()=>{
            const rows=new Map();
            for(const card of document.querySelectorAll('#stock-list article')){
              const top=card.getBoundingClientRect().top;
              const offsets=Array.from(card.querySelectorAll('p,iframe,button'),el=>el.getBoundingClientRect().top);
              if(rows.has(top)&&offsets.some((y,i)=>Math.abs(y-rows.get(top)[i])>1))return false;
              rows.set(top,offsets);
            }
            return rows.size>0&&document.querySelectorAll('[data-view="cabinets"] .info-tip').length===1;
          });
          if(!aligned)throw Error('Thẻ tủ cứu hộ lệch hàng ở chiều rộng '+width);
        }
        if(width===360&&process.env.CLEAN_INSTALL!=='1'){
          if(v==='public'){await p.waitForSelector('.weather-press h2');await p.waitForSelector('#public-sites h2');}
          const root=({'public':'#public-site-list','areas/sites':'#site-operations','areas/cabinets':'#stock-list'})[v];
          if(root){
            const frame=p.locator(root+' iframe.school-map').first();
            await frame.scrollIntoViewIfNeeded();
            await frame.contentFrame().getByText('Map loaded').waitFor();
            if(v==='public'){
              await p.goto(base+'/#page/map');
              await p.getByText('Ghim vị trí',{exact:true}).first().waitFor({state:'attached'});
              await p.evaluate(()=>window.dispatchEvent(new CustomEvent('located',{detail:[20.86,106.64]})));
              await p.goto(base+'/#page/public');
              await p.waitForSelector('#public-site-list .route-distance:visible');
              assert(await p.locator('#public-site-list .route-distance').first().evaluate(el=>el.textContent.includes('km đường chim bay') && el.getBoundingClientRect().bottom<=el.nextElementSibling.querySelector('button').getBoundingClientRect().top));
            }
            if(v==='areas/cabinets'){
              await p.locator(root).getByText('Xem bản đồ',{exact:true}).first().waitFor();
              if(await p.locator(root+' article').count()!==await p.locator(root+' iframe').count())throw Error('Thiếu bản đồ tủ');
              if(role==='admin'){
                await p.locator('#stock-list button[data-id]').first().click();
                await p.waitForSelector('#stock-panel[open]');
                await p.fill('#stock-form [name=count]','4');
                await p.click('#stock-form button[type=submit]');
                await p.click('dialog.question-box button[value=yes]');
                await p.getByText('Đã ghi kiểm kê áo phao.',{exact:true}).waitFor();
                await p.keyboard.press('Escape');
              }
              const cabinets=(await get('tong-quan')).cabinets;
              if(cabinets.length!==9||cabinets.some(c=>c.life_jackets!==4||c.buoys!==4))throw Error('Sai tồn tủ mẫu');
              await p.locator(root).getByText('Chỉ đường Google Maps',{exact:false}).first().waitFor();
            }
          }
          if(v==='overview'){
            await p.waitForSelector('#dash-cards a');
            const colors=await p.locator('#dash-cards a').evaluateAll(items=>items.map(item=>{const style=getComputedStyle(item);if(style.backgroundImage!=="none")throw Error("Thẻ tổng quan phải dùng màu đơn sắc");return style.backgroundColor;}));
            if(new Set(colors).size!==4)throw Error('Màu tổng quan trùng nhau');
          }
        }
        if(v==='system'){await p.waitForSelector('#backup-panel');if(await p.locator('#activity-log').count())throw Error('Visible audit log');}
        if(v==='system'&&role==='admin'){
          await p.locator('#readiness').evaluate(el=>el.open=true);
          await p.locator('#readiness p').first().waitFor();
        }
        await p.waitForTimeout(130);
        if(role==='admin'){
          if(v==='orders'){
            const box=await p.locator('#clusters input[type=search]').boundingBox();
            assert(box.width>180 && box.height>=44);
            if(width===1440)assert(box.x>(await p.locator('#order-title').boundingBox()).x);
          }
          if(v==='orders'||v==='rescue'){
            const key=v==='orders'?'order':'rescue';
            const status=p.locator('#'+key+'-filter-status');
            await status.selectOption({index:1});
            await p.locator('[data-view="'+v+'"] .filter-heading button').click();
            if(await status.inputValue()!=='')throw Error('Không đặt lại được bộ lọc '+v);
          }
          if(process.env.FORM_PREVIEW&&width===1440&&['overview','orders','rescue','reports','warnings'].includes(v)){
            await p.evaluate(()=>window.scrollTo(0,0));
            await p.screenshot({path:process.env.FORM_PREVIEW+v+'.png'});
          }
        }
        if(process.env.LAYOUT_AUDIT){
          await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
          // Resize the current screen without recording additional visits.
          const sizes=width===360?[360,320,390]:width===1440?[1440,1024]:[820];
          for(const size of sizes){
            if(size!==width)await p.setViewportSize({width:size,height:850});
            await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
            const issues=await p.evaluate(measureLayout);
            if(issues.length)errors.push([role,size,v,...issues]);
          }
          if(sizes.length>1)await p.setViewportSize({width,height:850});
        }
        const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        if(overflow>1)errors.push([role,width,v,overflow]);
      }
    }
    await ctx.close();console.log('checked',role,views.length*(process.env.LAYOUT_AUDIT?6:3));
  }
  if(process.env.QA_LOAD==='1'){
    const sessions=[],times=[];
    for(let i=0;i<12;i++){
      const username=['admin','truongban','chihuypho'][i%3];
      const ctx=await browser.newContext();
      await post(ctx.request,'admin/login',{username,password});
      sessions.push(ctx);
    }
    for(let round=0;round<60;round++){
      await Promise.all(sessions.map(async ctx=>{
        const start=performance.now();
        const r=await ctx.request.get(base+'/api/tinh-hinh');
        if(!r.ok()||(await r.json()).rows.length!==1)errors.push(['load',r.status()]);
        times.push(performance.now()-start);
      }));
      await new Promise(resolve=>setTimeout(resolve,500));
    }
    console.log('12 sessions',times.length,'reads, p95 ms',Math.ceil(times.sort((a,b)=>a-b)[Math.ceil(times.length*.95)-1]));
    for(const ctx of sessions)await ctx.close();
  }
  const stranger=await browser.newContext();
  const login=(client,pw)=>client.post(base+'/api/admin/login',{data:{username:'admin',password:pw}});
  for(let n=0;n<6;n++)assert.equal((await login(stranger.request,'wrong')).status(),401);
  assert.equal((await login(stranger.request,password)).status(),429);
  await post(api,'admin/logout',{});
  assert.equal((await login(api,'wrong')).status(),401);
  assert.equal((await login(api,password)).status(),200);
  assert.equal((await login(stranger.request,password)).status(),429);
  await db.query("UPDATE trusted_devices SET expires_at=now()-interval '1 day'");
  assert.equal((await login(api,password)).status(),429);
  await stranger.close();
  errors.push(...checks.filter(x=>x[2]!==x[3]));
  if(errors.length)throw Error(JSON.stringify(errors));
  console.log(checks.length,'lượt kiểm tra quyền đọc và ghi đạt');
} finally{
 await db.end();
 await browser?.close();
 child?.kill();
 if(child&&child.exitCode===null)await new Promise(r=>child.once('exit',r));
 await pool.query('DROP DATABASE '+name);
 await pool.end();
}
