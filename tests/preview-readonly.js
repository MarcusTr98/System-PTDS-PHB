// Run manually from project root. Check only the project's preview, never dial or submit.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
const origin='https://ptds-hongbang.onrender.com';
const password=parseEnv(readFileSync('.env.render','utf8')).HB_PREVIEW_PASSWORD;
assert.ok(password);
const headers={Authorization:'Basic '+Buffer.from('demo:'+password).toString('base64')};
const read=(path,auth=true)=>fetch(origin+path,{headers:auth?headers:{},redirect:'error',signal:AbortSignal.timeout(45000)});
assert.equal((await read('/healthz',false)).status,200);
assert.equal((await read('/',false)).status,401);
for(const path of ['/','/style.css','/bootstrap.js','/features/public-directory.js','/features/priority.js',
  '/features/situation.js','/features/operations.js','/features/workflows.js','/features/logistics.js','/sw.js']){
  const res=await read(path);
  assert.equal(res.status,200,path);
  assert.match(res.headers.get('cache-control'),/no-store/);
  const file=path==='/'?'/index.html':path==='/style.css'?'/assets/style.css':path;
  assert.ok(await res.text()===readFileSync('frontend'+file,'utf8'),'Bản chưa khớp '+path);
}
const overview=await read('/api/tong-quan');
assert.match(overview.headers.get('content-security-policy')||'',/frame-src https:\/\/www\.google\.com\/maps/);
const {cabinets}=await overview.json();
assert.ok(cabinets.length>0);
console.log('Tủ có số liệu áo phao và phao',cabinets.filter(c=>c.life_jackets!=null&&c.buoys!=null).length,'/',cabinets.length);
const status=await read('/api/cong-dan/trang-thai');
assert.equal(status.status,200);
const {data}=await status.json();
assert.equal(data.exercise,true);
const session=await (await read('/api/admin/session')).json();
assert.equal(session.group,'public');
for(const path of ['/api/tinh-hinh','/api/admin/users','/api/admin/readiness','/api/nhat-ky','/api/dieu-hanh/diem','/api/bao-cao/su-kien']){
  assert.equal((await read(path)).status,403,path);
}
console.log('OK · Health, Basic Auth, 10 tệp, chế độ diễn tập, phiên khách, 6 API nội bộ bị từ chối.');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch();
try{
  const page=await browser.newPage({httpCredentials:{origin,username:'demo',password},serviceWorkers:'block',viewport:{width:360,height:780}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  await page.route('**/*',route=>{
    const request=route.request();
    if(new URL(request.url()).origin!==origin)return route.abort();
    if(request.method()!=='GET')return route.fulfill({status:200,json:{data:true}});
    return route.continue({headers:{...request.headers(),...headers}});
  });
  await page.goto(origin+'/#page/public',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#exercise-note');
  if(!data.duty)await page.waitForSelector('#duty-example');
  assert.equal(await page.locator('a[href*="00xx"],#jump-map').count(),0);
  for(const number of [112,113,114,115])assert.ok(await page.locator('a[href="tel:'+number+'"] svg').isVisible());
  await page.click('#citizen-status-open');
  await page.click('label:has(input[value="can_ho_tro"])');
  await page.check('#citizen-urgent');
  await page.click('#people-more');
  assert.equal(await page.inputValue('#citizen-people'),'2');
  await page.click('label:has(input[value="an_toan"])');
  assert.equal(await page.isChecked('#citizen-urgent'),false);
  assert.equal(await page.isVisible('#citizen-urgent'),false);
  await page.click('.receipt-panel summary');
  await page.waitForSelector('.receipt-panel input[name=code]');
  for(const width of [320,360,430,768,1440]){
    await page.setViewportSize({width,height:850});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    if(width<600){
      const box=await page.locator('.public-brand h1').boundingBox();
      assert.ok(Math.abs(box.x+box.width/2-width/2)<=1);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('OK · Chromium online, nút gọi, số mẫu, hai trạng thái, số người, tra cứu và 5 kích thước.');
}finally{await browser.close();}
