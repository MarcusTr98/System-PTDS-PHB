import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {readJson} from '../backend/src/shared/http-errors.js';

const parse=body=>readJson(Readable.from([body]));
test('Chặn dữ liệu lỗi kể cả trong bản ghi nhập hàng loạt',async()=>{
  for(const bad of ['{"a":1e400}','{"rows":[{"name":"   "}]}','{"text":"\\u0000"}',
    '{"text":"\\u200b"}','{"title":"\\ud800"}','{"__proto__":{}}',Buffer.from([0x7b,34,97,34,58,34,255,34,125])]){
    await assert.rejects(parse(bad),{status:400});
  }
});
test('Chấp nhận tiếng Việt, xuống dòng, số 0 và trường tùy chọn',async()=>{
  const record={name:'Tổ dân phố 1',note:'Dòng 1\nDòng 2',count:0,optional:'',area:null};
  assert.deepEqual(await parse(JSON.stringify(record)),record);
});
