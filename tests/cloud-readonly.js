// Read-only smoke test for the project's existing Render preview.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
const origin='https://ptds-hongbang.onrender.com';
const password=parseEnv(readFileSync('.env.render','utf8')).HB_PREVIEW_PASSWORD;
assert.ok(password);
const headers={Authorization:'Basic '+Buffer.from('demo:'+password).toString('base64')};
const read=(path,signal=AbortSignal.timeout(60000))=>fetch(origin+path,{headers,signal,redirect:'error'});
assert.equal((await read('/healthz')).status,200);
const controller=new AbortController();
const timer=setTimeout(()=>controller.abort(),45000);
try{
  const clients=await Promise.all(Array.from({length:3},async()=>{
    const stream=await read('/api/public-updates',controller.signal);
    assert.equal(stream.status,200);
    assert.match(stream.headers.get('content-type'),/text\/event-stream/);
    const reader=stream.body.pipeThrough(new TextDecoderStream()).getReader();
    let data='';
    while(!data.includes('retry:')){
      const chunk=await reader.read();
      assert.ok(!chunk.done);
      data+=chunk.value;
    }
    return reader;
  }));
  console.log(clients.length,'kết nối SSE');
  const times=[];
  for(let round=0;round<3;round++)await Promise.all(clients.map(async()=>{
    const start=performance.now();
    const result=await read('/api/cong-dan/trang-thai',controller.signal);
    assert.equal(result.status,200);
    assert.ok((await result.json()).data.exercise);
    times.push(Math.round(performance.now()-start));
  }));
  console.log('Thời gian 9 lượt đọc (ms)',times.sort((a,b)=>a-b));
  await Promise.all(clients.map(async reader=>{
    let data='';
    while(!data.includes(': ping')){
      const chunk=await reader.read();
      assert.ok(!chunk.done);
      data+=chunk.value;
    }
  }));
  console.log('Đã nhận heartbeat trên cả ba kết nối');
}finally{clearTimeout(timer);controller.abort();}
