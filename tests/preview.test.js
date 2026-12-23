import test from 'node:test';
import assert from 'node:assert/strict';
import {configurePreview,neonUrl} from '../backend/src/auth/preview.js';
test('Render requires gated HTTPS preview and a direct Neon URL',()=>{
  const env={RENDER:'true',HB_MODE:'preview',NODE_ENV:'production',MFA_KEY:'a'.repeat(64),
    RENDER_EXTERNAL_URL:'https://test.onrender.com',HB_PREVIEW_PASSWORD:'x'.repeat(32),
    DATABASE_URL:'postgresql://u:p@ep-abc.ap-southeast-1.aws.neon.tech/neondb?sslmode=require'};
  const check=configurePreview(env);
  assert.equal(check(),false);
  assert.equal(check('Basic '+Buffer.from('demo:'+env.HB_PREVIEW_PASSWORD).toString('base64')),true);
  assert.match(env.DATABASE_URL,/sslmode=verify-full/);
  assert.throws(()=>configurePreview({...env,HB_PREVIEW_PASSWORD:''}));
  assert.throws(()=>neonUrl(env.DATABASE_URL.replace('abc.','abc-pooler.')));
  assert.throws(()=>neonUrl(env.DATABASE_URL.replace('neon.tech','example.org')));
  assert.equal(configurePreview({}),null);
});

import {demoGate} from '../backend/src/auth/demo-gate.js';
import {Readable} from 'node:stream';
test('Cổng demo yêu cầu đúng nguồn, mật khẩu và cookie hợp lệ',async t=>{
  const origin='https://test.onrender.com';
  const old=process.env.APP_PUBLIC_URL;
  process.env.APP_PUBLIC_URL=origin;
  t.after(()=>{if(old===undefined)delete process.env.APP_PUBLIC_URL;else process.env.APP_PUBLIC_URL=old;});
  async function check(path,headers,body){
    const req=Object.assign(Readable.from([body||'']),{method:body?'POST':'GET',headers});
    const res={writeHead(status,fields){this.status=status;this.fields=fields;},end(html){this.html=html;}};
    const handled=await demoGate(req,res,path,h=>h==='Basic '+Buffer.from('demo:secret').toString('base64'));
    return handled?res:null;
  }
  assert.match((await check('/',{accept:'text/html'})).html,/Truy cập bản demo/);
  assert.equal((await check('/api/admin/session',{})).status,401);
  assert.equal((await check('/demo',{origin:'https://example.org'},'password=secret')).status,401);
  assert.equal((await check('/demo',{origin},'password=wrong')).status,401);
  const success=await check('/demo',{origin},'password=secret');
  assert.equal(success.status,303);
  const token=success.fields['Set-Cookie'];
  assert.match(token,/Secure; HttpOnly; SameSite=Strict/);
  assert.equal(await check('/api/admin/session',{cookie:token.split(';')[0]}),null);
});
