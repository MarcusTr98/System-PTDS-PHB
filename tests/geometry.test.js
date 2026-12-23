import test from 'node:test';
import assert from 'node:assert/strict';
import {validGeometry} from '../backend/src/shared/geometry.js';

test('Vùng nguy hiểm phải khép kín, không tự cắt hoặc suy biến',()=>{
  const polygon=points=>validGeometry({type:'Polygon',coordinates:[points]});
  const a=[106,20],b=[107,20],c=[107,21],d=[106,21];
  assert.ok(polygon([a,b,c,d,a]));
  for(const shape of [[a,b,c],[a,b,c,d],[a,c,b,d,a],[a,b,b,a],[a,b,[108,20],a]])
    assert.equal(polygon(shape),false);
});
test('Giới hạn bán kính và tọa độ',()=>{
  const circle=radius=>validGeometry({type:'Point',coordinates:[106,20],radius});
  for(const r of [10,500,50000])assert.ok(circle(r));
  for(const r of [9,50001,1.5,'100'])assert.equal(circle(r),false);
  assert.equal(validGeometry({type:'Point',coordinates:[20,106]}),false);
});
