import test from 'node:test';
import assert from 'node:assert/strict';
import {source} from '../backend/src/auth/source.js';
test('Chỉ đọc địa chỉ tại số proxy đã tin cậy',()=>{
  const req={headers:{'x-forwarded-for':'198.51.100.1, 192.0.2.1, 10.0.0.1'},socket:{remoteAddress:'127.0.0.1'}};
  assert.equal(source(req,{}),'127.0.0.1');
  assert.equal(source(req,{RENDER:'true'}),'10.0.0.1');
  assert.equal(source(req,{TRUST_PROXY_HOPS:'2'}),'192.0.2.1');
  assert.equal(source(req,{TRUST_PROXY_HOPS:'4'}),'127.0.0.1');
  req.headers['x-forwarded-for']='bad';
  assert.equal(source(req,{RENDER:'true'}),'127.0.0.1');
});
