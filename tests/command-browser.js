import {TOTP} from 'otpauth';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

export async function commandSetup(password){
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch();
  try{
    const base='https://qa.example';
    const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(6000);
    // Model TLS termination. Keep every upstream request on the disposable local server.
    const active=new Set();
    let stopping=false;
    await page.route('**/*',async route=>{
      if(stopping)return route.abort();
      const task=relay(route);
      active.add(task);
      try{await task;}finally{active.delete(task);}
    });
    async function relay(route){
      const url=new URL(route.request().url());
      if(url.origin!==base || url.pathname.endsWith('updates'))return route.abort();
      const response=await route.fetch({url:'http://127.0.0.1:3297'+url.pathname+url.search,maxRedirects:0,headers:await route.request().allHeaders()});
      await route.fulfill({response});
    }
    await page.goto(base+'/#page/login');
    const login=async current=>{
      await page.click('.login-panel details summary');
      await page.fill('#login-ui [name=username]','chihuypho');
      await page.fill('#login-ui [name=password]',current);
      await page.click('#login-ui button:not([type=button])');
    };
    await login(password);
    const next=randomUUID()+'X1';
    await page.fill('dialog [name=next]',next);
    await page.fill('dialog [name=repeat]',next);
    await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'Lưu và đăng nhập lại'}).click()]);
    await login(next);
    await page.fill('dialog #mfa-form [name=current]',next);
    await page.click('dialog #mfa-save');
    await page.waitForSelector('dialog #mfa-secret');
    const otp=new TOTP({secret:await page.textContent('#mfa-secret')});
    await page.fill('#mfa-form [name=code]',otp.generate({timestamp:Date.now()-30000}));
    await Promise.all([page.waitForEvent('load'),page.click('dialog #mfa-save')]);
    await login(next);
    await page.fill('#login-ui [name=otp]',otp.generate());
    await Promise.all([page.waitForEvent('load'),page.click('#login-ui button:not([type=button])')]);
    const session=await page.evaluate(()=>fetch('/api/admin/session').then(r=>r.json()));
    assert.equal(session.mfa,true);
    stopping=true;
    await Promise.all([...active]);
    console.log('OK · Đổi mật khẩu, đăng ký MFA, đăng nhập OTP trên điện thoại');
  }finally{await browser.close();}
}
