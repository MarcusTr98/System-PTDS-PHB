// Run manually from project root. Check only the project's preview, never dial or submit.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const origin='https://ptds-hongbang.onrender.com';
const read=path=>fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(45000)});
assert.equal((await read('/healthz')).status,200);
const home=await read('/');
assert.equal(home.status,200);
assert.match(home.headers.get('cache-control'),/no-store/);
assert.equal(await home.text(),readFileSync('frontend/dist/index.html','utf8'));
assert.equal((await (await read('/api/branding')).json()).demoPin,false);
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
console.log('OK · Health, truy cập công khai, chế độ diễn tập, phiên khách, 6 API nội bộ bị từ chối.');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch();
try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:360,height:780}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.name));
  await page.route('**/*',route=>{
    const request=route.request();
    if(new URL(request.url()).origin!==origin)return route.abort();
    if(request.method()!=='GET')return route.fulfill({status:200,json:{data:true}});
    return route.continue();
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
  await page.keyboard.press('Escape');
  await page.goto(origin+'/#page/map');
  await page.click('.receipt-panel summary');
  await page.waitForSelector('.receipt-panel input[name=code]');
  const widths=[320,360,390,430,768,1024,1440];
  for(const width of widths){
    await page.setViewportSize({width,height:850});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,'Bản đồ '+width);
  }
  await page.goto(origin+'/#page/public');
  await page.waitForSelector('.public-brand h1');
  for(const width of widths){
    await page.setViewportSize({width,height:850});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    if(width<600){
      const box=await page.locator('.public-brand h1').boundingBox();
      assert.ok(Math.abs(box.x+box.width/2-width/2)<=1);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('OK · Chromium online, nút gọi, số mẫu, hai trạng thái, số người, tra cứu và 7 kích thước.');
}finally{await browser.close();}
