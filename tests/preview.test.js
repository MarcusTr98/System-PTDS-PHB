import test from 'node:test';
import assert from 'node:assert/strict';
import {configurePreview,neonUrl} from '../backend/src/auth/preview.js';
test('Render requires HTTPS preview and a direct Neon URL',()=>{
  const env={RENDER:'true',HB_MODE:'preview',NODE_ENV:'production',MFA_KEY:'a'.repeat(64),
    RENDER_EXTERNAL_URL:'https://test.onrender.com',
    DATABASE_URL:'postgresql://u:p@ep-abc.ap-southeast-1.aws.neon.tech/neondb?sslmode=require'};
  assert.equal(configurePreview(env),true);
  assert.equal(env.DUTY_PHONE,undefined);
  for(const DUTY_PHONE of [undefined,'0900000001']){
    const ward={...env,DUTY_PHONE,RENDER_EXTERNAL_URL:'https://ptds-hongbang.onrender.com'};
    configurePreview(ward);
    assert.equal(ward.DUTY_PHONE,'0907640098');
  }
  assert.equal(configurePreview({...env,HB_PREVIEW_PASSWORD:'old'}),true);
  assert.match(env.DATABASE_URL,/sslmode=verify-full/);
  assert.throws(()=>configurePreview({...env,MFA_KEY:''}));
  assert.throws(()=>neonUrl(env.DATABASE_URL.replace('abc.','abc-pooler.')));
  assert.throws(()=>neonUrl(env.DATABASE_URL.replace('neon.tech','example.org')));
  assert.equal(configurePreview({}),null);
});
test('Local shared mode requires the Render preview profile and a direct TLS connection',()=>{
  const env={HB_LOCAL_NEON:'1',PORT:'3003',HB_MODE:'preview',NODE_ENV:'production',MFA_KEY:'a'.repeat(64),
    DATABASE_URL:'postgresql://u:p@ep-abc.ap-southeast-1.aws.neon.tech/neondb'};
  assert.equal(configurePreview(env),true);
  assert.equal(env.APP_PUBLIC_URL,'http://localhost:3003');
  assert.match(env.DATABASE_URL,/sslmode=verify-full/);
  for(const change of [{PORT:'3000'},{NODE_ENV:'development'},{HB_MODE:'live'},{MFA_KEY:''},{DATABASE_URL:'postgresql://localhost/local'}])
    assert.throws(()=>configurePreview({...env,...change}));
});
