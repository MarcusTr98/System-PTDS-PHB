import {TOTP} from 'otpauth';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

export async function commandSetup(password){
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch();
  try{
    const base='http://127.0.0.1:3297';
    const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    page.setDefaultTimeout(6000);
    await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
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
    const session=await page.request.get(base+'/api/admin/session');
    assert.equal((await session.json()).mfa,true);
    console.log('OK · Đổi mật khẩu, đăng ký MFA, đăng nhập OTP trên điện thoại');
  }finally{await browser.close();}
}
