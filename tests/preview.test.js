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
