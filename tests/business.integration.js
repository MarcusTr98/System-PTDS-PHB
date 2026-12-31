// Chạy trên cơ sở dữ liệu PostgreSQL cục bộ riêng có tên kết thúc bằng _test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {TOTP} from 'otpauth';
import { randomBytes,randomUUID } from 'node:crypto';
import { once } from 'node:events';
import pg from 'pg';

const connection = process.env.TEST_DATABASE_URL;
if (!connection) throw new Error('Cần TEST_DATABASE_URL trỏ tới cơ sở dữ liệu kiểm thử riêng.');
const url = new URL(connection);
if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname) || !url.pathname.endsWith('_test')) {
  throw new Error('Chỉ chạy trên PostgreSQL cục bộ có tên kết thúc bằng _test.');
}
test('Luồng nghiệp vụ trên PostgreSQL', { timeout: 30000 }, async () => {
  const port = 3199;
  const base = 'http://127.0.0.1:' + port;
  const password=randomUUID();
  let cookie="";
  let enrolled=false;
  const server = spawn(process.execPath, ['backend/src/server.js'], {
    env: { ...process.env, TRUST_PROXY_HOPS:'1', MFA_KEY:randomBytes(32).toString('hex'), COMMANDER_PASSWORD:password,SUPER_ADMIN_PASSWORD:password, DEPUTY_PASSWORD:password, SECRETARY_PASSWORD:password, DATABASE_URL: connection, PORT: String(port) },
    stdio: ['ignore','pipe','pipe']
  });
  let output = '';
  server.stderr.on('data', chunk => { output += chunk; });
  let opened = false;
  let areaId;
  let incidentId = '';
  const request = async (path, body, expected = 200) => {
    const response = await fetch(base + path, body === undefined ? {headers:{Cookie:cookie}} : {
      method: 'POST', headers: { Cookie:cookie, 'Content-Type': 'application/json', 'X-Incident-Id': incidentId, Origin:base }, body: JSON.stringify(body)
    });
    const result = await response.json();
    assert.equal(response.status, expected, path + ' ' + JSON.stringify(result));
    return result;
  };
  try {
    await Promise.race([
      new Promise((resolve, reject) => {
        server.stdout.on('data', chunk => {
          if (chunk.toString().includes('Ứng dụng đang chạy')) resolve();
        });
        server.once('exit', code => reject(new Error('Server dừng: ' + code + ' ' + output)));
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Server chưa sẵn sàng')), 10000).unref())
    ]);
    await request('/api/danh-muc/doi',{name:'unauthorized'},403);
    await request('/api/tinh-hinh',undefined,403);
    await request('/api/tu-cuu-ho',undefined,403);
    await request('/api/admin/users',undefined,403);
    await request('/api/admin/login',{username:'admin',password:randomUUID()},401);
    const login=await fetch(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'admin',password})});
    assert.equal(login.status,200);
    cookie=login.headers.get('set-cookie').split(';')[0];
    await request('/api/visit',{page:'areas'});
    assert.ok((await request('/api/nhat-ky?kind=visit')).data.some(r=>r.actor==='admin'&&r.target==='Tổ dân phố'));
    assert.ok((await request('/api/nhat-ky?kind=login')).data.some(r=>r.actor==='admin'));
    const catalog=await fetch(base+'/api/admin/catalog',{headers:{Cookie:cookie}});
    assert.equal(catalog.status,200);
    const directoryUrl=base+'/api/admin/catalog';
    const mutate=(method,body,auth=cookie)=>fetch(directoryUrl,{method,headers:{Cookie:auth,'Content-Type':'application/json'},body:JSON.stringify(body)});
    await request('/api/admin/login',{username:'thuky',password},401);let chief; for(const username of ['truongban','chihuypho']){
      const signIn=await fetch(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
      assert.equal(signIn.status,200);
      const auth=signIn.headers.get('set-cookie').split(';')[0];
      for(const [path,body] of [['/api/danh-muc/doi',{name:'Đội CSV '+username,source:'csv'}],['/api/xuat-csv',{type:'staff',rows:1}]]){
        const result=await fetch(base+path,{method:'POST',headers:{Cookie:auth,'Content-Type':'application/json'},body:JSON.stringify(body)});
        assert.equal(result.status,200);
      }
      if(username==='truongban')chief=auth;const cabinet={code:'C-'+randomUUID(),name:'Tủ kiểm thử',route:'Sông',note:'',latitude:20,longitude:106,life_jackets:5,buoys:2};
      const add=(rows)=>mutate('POST',{table:'cabinets',rows},auth);
      assert.equal((await add([cabinet,{...cabinet,code:'T-'+randomUUID(),buoys:-1}])).status,400);
      assert.equal((await mutate('POST',{table:'cabinets',rows:[cabinet,{...cabinet,code:'T-'+randomUUID(),buoys:-1}]})).status,400);
      const saved=await add([cabinet]);
      assert.equal(saved.status,200);
      const {id}=await saved.json();
      assert.equal((await mutate('PATCH',{table:'cabinets',id,...cabinet,buoys:0},auth)).status,200);
      assert.equal((await mutate('PATCH',{table:'cabinets',id,...cabinet,latitude:21,buoys:0},auth)).status,200);
      assert.equal((await fetch(base+'/api/admin/position',{method:'PATCH',headers:{Cookie:auth,'Content-Type':'application/json'},
        body:JSON.stringify({id,latitude:21,longitude:106,site:false,cabinet:true})})).status,200);
      const overview=await (await fetch(base+'/api/tong-quan')).json();
      assert.equal(overview.cabinets.find(r=>r.id===id).buoys,0);
      assert.equal(overview.cabinets.find(r=>r.id===id).life_jackets,5);
      const path='/api/tu-cuu-ho';
      const issue={id,item:'Áo phao',action:'Xuất',count:2,expected:5,note:'Test',requestId:randomUUID()};
      await request(path,issue);
      await request(path,issue);
      assert.equal((await request(path+'?id='+id)).data[0].after_count,3);
      await request(path,{...issue,requestId:randomUUID()},409);
      await request(path,{...issue,expected:3,count:4,requestId:randomUUID()},409);
      await request(path,{...issue,expected:3,action:'Nhập',requestId:randomUUID()});
      await request(path,{...issue,action:'Kiểm kê',requestId:randomUUID()});
      assert.equal((await mutate('DELETE',{table:'cabinets',id},auth)).status,200);
    }
    const setup=await request('/api/admin/mfa',{action:'start',current:password});
    assert.match(setup.qr,/^data:image/);
    const totp=new TOTP({secret:setup.secret});
    const otp=totp.generate();
    await request('/api/admin/mfa',{action:'confirm',current:password,code:otp});
    enrolled=true;
    await request('/api/admin/users',undefined,403);
    const authBody={username:'admin',password};
    assert.equal((await request('/api/admin/login',authBody)).requireOtp,true);
    await request('/api/admin/login',{...authBody,otp},401);
    const next=totp.generate({timestamp:Date.now()+30000});
    const second=await fetch(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...authBody,otp:next})});
    assert.equal(second.status,200);
    cookie=second.headers.get('set-cookie').split(';')[0];
    await request('/api/admin/login',{...authBody,otp:next},401);
    assert.equal((await request('/api/admin/session')).mfa,true);
    for(const [table,row] of Object.entries({
      areas:{code:'T-'+randomUUID(),latitude:20,longitude:106},
      sites:{code:'T-'+randomUUID(),latitude:null,longitude:null,address:'',capacity:null,low:null,high:null,upperLow:null,upperHigh:null,facility:'',note:''},
      staff:{role:'TO_TRUONG',active:false,area:'',login_phone:''},teams:{},
      public_notices:{body:'Thử thông báo'},
      map_features:{geometry:{type:'LineString',coordinates:[[106,20],[106,21]]},symbol:'pin',published:false}
    })){
      const item={name:'Mẫu thử',...row};
      const created=await mutate('POST',{table,rows:[item]});
      assert.equal(created.status,200,created.ok?table:await created.clone().text());
      const {id}=await created.json();
      assert.equal((await mutate('PATCH',{...item,table,id,name:'Đã sửa'})).status,200,table);
      assert.equal((await mutate('DELETE',{table,id})).status,200,table);
    }
    assert.equal((await request('/api/su-kien/hien-tai')).data, null, 'Cần cơ sở dữ liệu kiểm thử không có sự kiện đang mở');
    const db = new pg.Pool({ connectionString:connection });
    const id = randomUUID();
    const inserted = await db.query('INSERT INTO areas(code,name) VALUES($1,$2) RETURNING id',
      ['TEST-' + id.slice(0,8), 'Tổ kiểm thử ' + id]);
    areaId = inserted.rows[0].id;
    const otherArea=(await db.query('SELECT id FROM areas WHERE id<>$1 LIMIT 1',[areaId])).rows[0].id;
    await db.end();
    await request('/api/su-kien/hien-tai', { name: 'DEMO kiểm thử ' + randomUUID(), type: 'Mô phỏng' });
    opened = true;
    const incident = (await request('/api/su-kien/hien-tai')).data;
    incidentId = incident.id;
    await request('/api/su-kien/bo-sung',{incidentId,type:'Ngập'});
    await request('/api/su-kien/bo-sung',{incidentId,type:'Ngập'},400);
    const combined=(await request('/api/su-kien/hien-tai')).data;
    assert.equal(combined.id,incidentId);
    assert.equal(combined.type,incident.type+' + Ngập');
    const statusPath = '/api/cong-dan/trang-thai';
    const citizen = { incidentId, requestId:randomUUID(), areaId, landmark:'Cổng trường QA',status:'can_ho_tro', peopleCount:3 };
    const receipt=randomUUID();
    await request(statusPath,{...citizen,incidentId:undefined},409);
    await request(statusPath,{...citizen,requestId:''},400);
    await request(statusPath,{...citizen,urgent:'yes'},400);
    await request(statusPath,{...citizen,landmark:' ',peopleCount:1000,urgent:true},400);
    await request(statusPath,{...citizen,callback:'123'},400);
    const submission={...citizen,areaId:null,code:receipt,urgent:true,callback:'0123456789'};
    assert.equal((await fetch(base+'/api/updates')).status,403);
    const updates=await fetch(base+'/api/updates',{headers:{Cookie:cookie},signal:AbortSignal.timeout(4000)});
    assert.match(updates.headers.get('content-type'),/event-stream/);
    const reader=updates.body.getReader();
    const concurrent=await Promise.all([1,2,3].map(async()=>{
      const r=await fetch(base+statusPath,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(submission)});
      return {status:r.status,data:(await r.json()).data};
    }));
    let event='';
    while(!event.includes('data: refresh')){
      const chunk=await reader.read();
      assert.equal(chunk.done,false);
      event+=new TextDecoder().decode(chunk.value);
    }
    assert.ok(!event.includes(receipt));
    await reader.cancel();
    assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,200,201]);
    const help=concurrent[0].data;
    assert.ok(concurrent.every(r=>r.data.id===help.id));
    assert.equal((await request('/api/tinh-hinh')).rows[0].urgent,true);
    assert.equal((await request('/api/tinh-hinh')).rows[0].callback_phone,submission.callback);
    assert.ok(!JSON.stringify(await request('/api/tra-cuu',{code:receipt})).includes(submission.callback));
    await request('/api/nhan-tin',{id:help.id,incidentId,assignArea:areaId});
    await request('/api/nhan-tin',{id:help.id,incidentId,assignArea:areaId},409);
    await request(statusPath,{...submission,callback:'0123456788'},409);
    await request(statusPath,{...submission,urgent:false},409);
    await request(statusPath,{...submission,latitude:20.87,longitude:106.66},409);
    await request(statusPath,{...submission,landmark:'Địa điểm khác'},409);
    await request('/api/da-doc',{id:help.id});
    assert.equal((await request('/api/tra-cuu',{code:receipt})).data.people_count,3);
    await request('/api/tra-cuu',{code:help.id},404);
    await request('/api/tra-cuu',{code:receipt,status:'an_toan',count:3});
    await request('/api/tra-cuu',{code:receipt,status:'can_ho_tro',count:3});
    assert.equal((await request('/api/tinh-hinh')).rows[0].seen,false);
    await request('/api/da-doc',{id:help.id});
    await request('/api/da-doc',{id:help.id});
    assert.equal((await request('/api/tinh-hinh')).rows[0].seen,true);
    assert.equal((await request('/api/push',{check:true,endpoint:'https://fcm.googleapis.com/test'})).data.registered,false);
    assert.ok((await request('/api/push')).data);
    assert.ok((await request('/api/nhat-ky')).data.length);
    await request(statusPath,{...citizen,code:receipt,callback:submission.callback});
    const deputy=await fetch(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({username:'chihuypho',password})});
    const accepts=await Promise.all([cookie,deputy.headers.get('set-cookie').split(';')[0]].map(Cookie=>
      fetch(base+'/api/nhan-tin',{method:'POST',headers:{Cookie,'Content-Type':'application/json'},body:JSON.stringify({id:help.id,incidentId})})));
    assert.deepEqual(accepts.map(r=>r.status).sort(),[200,409]);
    assert.ok((await request('/api/tinh-hinh')).rows[0].accepted_at);
    await request('/api/tra-cuu',{code:receipt,status:'an_toan',count:3},409);
    const hazard={incident:incidentId,kind:'Cháy nổ',note:'Tin thử',lat:20.87,lng:106.66};
    await request('/api/nguy-co',hazard);
    await request('/api/nguy-co',hazard,409);
    const fromProxy=ip=>fetch(base+'/api/nguy-co',{method:'POST',headers:{'Content-Type':'application/json','X-Forwarded-For':ip},body:JSON.stringify(hazard)});
    for(let i=0;i<5;i++)assert.equal((await fromProxy('192.0.2.10')).status,409);
    assert.equal((await fromProxy('198.51.100.9, 192.0.2.10')).status,429);
    assert.equal((await fromProxy('192.0.2.11')).status,409);
    const hazardId=(await request('/api/nguy-co')).data[0].id;
    const visible=async()=> (await request('/api/ban-do/cong-khai')).data.some(h=>h.id===hazardId);
    assert.equal(await visible(),false);
    await request('/api/duyet',{id:hazardId,approved:true});
    assert.equal(await visible(),true);
    assert.equal((await request('/api/ban-do/cong-khai')).data.find(h=>h.id===hazardId).symbol,'fire');
    await request('/api/duyet',{id:hazardId,approved:false});
    assert.equal(await visible(),false);
    for(const content of ['Bản đầu','Cập nhật'])await request('/api/kho',{incident:incidentId,content});
    const versions=(await request('/api/kho?id='+incidentId)).data;
    assert.equal(versions.length,2);
    assert.equal(versions[1].snapshot.totals.can_ho_tro,3);
    await request(statusPath,{...citizen,requestId:randomUUID(),status:'an_toan',peopleCount:5},201);
    await request('/api/su-kien/ket-thuc',{incidentId},409);
    const teamName = 'DEMO ' + randomUUID();
    await request('/api/danh-muc/doi', { name: teamName });
    const team = (await request('/api/dieu-hanh/doi')).data.find(x => x.name === teamName);
    assert.ok(team);
    const link=()=>request('/api/dieu-hanh/phieu-tu-tin',{id:help.id,incidentId});
    const [firstTicket,secondTicket]=await Promise.all([link(),link()]);
    assert.equal(firstTicket.id,secondTicket.id);
    await request('/api/dieu-hanh/trang-thai/'+help.id,{},409);
    const linked='/api/dieu-hanh/cau-cuu/'+firstTicket.id;
    await request(linked,{action:'xac_minh'});
    await request(linked,{action:'phan_cong',teamId:team.id});
    await request(linked,{action:'ket_thuc'},400);
    await request(linked,{action:'ket_thuc',outcome:'Đã hỗ trợ tại chỗ'});
    const people=(await request('/api/bao-cao/so-bo?incident='+incidentId)).data.citizens;
    assert.equal(people.length,2);
    assert.equal(people.find(r=>r.completed_at).people_count,3);
    assert.equal(people.find(r=>r.status==='an_toan').people_count,5);
    const loginPhone='000'+String(Math.floor(Math.random()*10000000)).padStart(7,'0');
    const person={name:'Kiểm thử tài khoản',active:true,role:'TO_TRUONG',area:areaId,login_phone:loginPhone};
    const newAccount=await mutate('POST',{table:'staff',rows:[person]});
    assert.equal(newAccount.status,200);
    const staffId=(await newAccount.json()).id;
    const getUsers=async()=> (await request('/api/admin/users')).rows;
    const account=(await getUsers()).find(u=>u.login===loginPhone);
    assert.equal(account.access_group,'staff');
    assert.equal((await mutate('POST',{table:'staff',rows:[{...person,login_phone:'009'+loginPhone.slice(3)}]})).status,409);
    await request('/api/dieu-hanh/can-bo',{name:'Thử trùng',role:'TO_TRUONG',areaId,login_phone:'009'+loginPhone.slice(3)},409);
    const phone=pin=>fetch(base+'/api/admin/phone',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:loginPhone,pin})});
    assert.equal((await phone('000000')).status,401);
    const issue=async()=> (await request('/api/admin/pin',{id:account.id})).activationCode;
    const expired=await issue();
    const clock=new pg.Pool({connectionString:connection});
    try{await clock.query("UPDATE users SET activation_until=now()-interval '1 minute' WHERE id=$1",[account.id]);}finally{await clock.end();}
    assert.equal((await phone(expired)).status,401);
    const current=await issue();
    const claims=await Promise.all([phone(current),phone(current)]);
    assert.deepEqual(claims.map(r=>r.status).sort(),[200,401]);
    const temp=claims.find(r=>r.ok);
    assert.equal(temp.status,200);
    assert.equal((await temp.json()).mustChange,true);
    const savedAdmin=cookie;
    cookie=temp.headers.get('set-cookie').split(';')[0];
    await request('/api/tinh-hinh',undefined,403);
    await request('/api/admin/mfa',{action:'start',current},403);
    await request('/api/admin/my-pin',{current,pin:'000000'},400);
    await request('/api/admin/my-pin',{current,pin:current==='618294'?'617294':'618294'});
    await request('/api/admin/phone',{phone:loginPhone,pin:current},401);
    cookie=savedAdmin;
    assert.equal((await mutate('PATCH',{...person,id:staffId,table:'staff',login_phone:'008'+loginPhone.slice(3)})).status,400);
    assert.equal((await mutate('PATCH',{...person,id:staffId,table:'staff',active:false})).status,200);
    const replacement=await mutate('POST',{table:'staff',rows:[{...person,login_phone:'009'+loginPhone.slice(3)}]});
    assert.equal(replacement.status,200);
    assert.equal((await mutate('PATCH',{...person,id:staffId,table:'staff'})).status,409);
    await mutate('DELETE',{table:'staff',id:(await replacement.json()).id});
    assert.equal((await mutate('PATCH',{...person,id:staffId,table:'staff'})).status,200);

    await request('/api/admin/phone',{phone:loginPhone},401);
    const reset=await issue();
    const pin=reset==='729531'?'729532':'729531';
    const claimed=await phone(reset);
    cookie=claimed.headers.get('set-cookie').split(';')[0];
    await request('/api/admin/my-pin',{current:reset,pin});
    cookie=savedAdmin;
    await request('/api/admin/pin',{id:account.id,pin},400);
    await request('/api/admin/phone',{phone:loginPhone,pin:'wrong'},401);
    const badPin=(i=7)=>fetch(base+'/api/admin/phone',{method:'POST',headers:{'Content-Type':'application/json','X-Forwarded-For':'192.0.2.'+(100+i)},body:JSON.stringify({phone:'0000098765',pin:'000000'})});
    for(let i=0;i<6;i++)assert.equal((await badPin(i)).status,401);
    const blockedLogin=await badPin();assert.equal(blockedLogin.status,429);assert.ok(Number(blockedLogin.headers.get('retry-after'))>0);
    const phoneLogin=await fetch(base+'/api/admin/phone',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:loginPhone,pin})});
    assert.equal(phoneLogin.status,200);
    let staffCookie=phoneLogin.headers.get('set-cookie').split(';')[0];
    for(const auth of [await phone(pin),await fetch(base+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'truongban',password})})]){
      const headers={Cookie:auth.headers.get('set-cookie').split(';')[0]};
      const logout=opts=>fetch(base+'/api/admin/logout',{method:'POST',headers,...opts});
      assert.equal((await logout({body:'bad'})).status,415);
      assert.equal((await logout({headers:{...headers,Origin:'https://invalid.example'}})).status,403);
      assert.equal((await logout()).status,200);
      assert.equal((await fetch(base+'/api/tinh-hinh',{headers})).status,403);
      assert.equal((await logout()).status,200);
    }
    const readAsStaff=path=>fetch(base+path,{headers:{Cookie:staffCookie}});
    assert.equal((await readAsStaff('/api/admin/users')).status,403);
    assert.equal((await readAsStaff('/api/bao-cao/su-kien')).status,403);
    assert.equal((await readAsStaff('/api/nhat-ky')).status,403);
    await request('/api/xuat-csv',{type:'reports',incident:incidentId,rows:20});
    await request('/api/xuat-csv',{type:'unknown',rows:0},400);
    assert.ok((await request('/api/nhat-ky?kind=business')).data.every(r=>r.kind!=='visit'));
    const logs=await request('/api/nhat-ky?kind=csv&q='+incidentId);
    assert.ok(logs.data.some(r=>r.actor==='admin'&&r.target.includes('Báo cáo')));
    assert.equal((await readAsStaff('/api/kho?id='+incidentId)).status,403);
    assert.equal((await readAsStaff('/api/nguy-co')).status,403);
    assert.equal((await mutate('DELETE',{table:'staff',id:staffId},staffCookie)).status,403);
    const noArea=(await request(statusPath,{...citizen,requestId:randomUUID(),areaId:null,status:'an_toan'},201)).data;
    const other=await fetch(base+'/api/da-doc',{method:'POST',headers:{Cookie:staffCookie,'Content-Type':'application/json'},body:JSON.stringify({id:noArea.id})});
    assert.equal(other.status,404);
    assert.equal((await request('/api/tinh-hinh')).rows.length,3);
    const staffRows=(await (await readAsStaff('/api/tinh-hinh')).json()).rows;
    assert.equal(staffRows.length,2);
    assert.ok(staffRows.every(row=>!row.callback_phone));
    const orders='/api/dieu-hanh/lenh';
    const bell=orders+'?bell=1';
    const draft={title:'Lệnh hai tổ',summary:'Kiểm thử',areaIds:[areaId,otherArea]};
    cookie=chief;
    const pathOrder=orders+'/'+(await request(orders,draft)).id;
    cookie=staffCookie;
    assert.equal((await request(orders)).data.length,0);
    assert.deepEqual((await request(bell)).data,[]);
    await request(orders,draft,403);
    await request(pathOrder,{action:'duyet'},403);
    cookie=deputy.headers.get('set-cookie').split(';')[0];
    await request(pathOrder,{action:'duyet'});
    cookie=chief;
    await request(pathOrder,{action:'phat'});
    cookie=staffCookie;
    assert.equal((await request(orders)).data[0].recipients.length,1);
    assert.deepEqual((await request(bell)).data.map(x=>[x.kind,x.areaId]),[['sent',areaId]]);
    await request(pathOrder,{action:'xac_nhan',areaId:otherArea},403);
    await request(pathOrder,{action:'xac_nhan',areaId});
    await request(pathOrder,{action:'xac_nhan',areaId},409);
    await request(pathOrder,{action:'bao_cao',areaId,report:'Đã nhận',result:{people:8,evacuated:3,location:'Cầu'}});
    cookie=chief;
    assert.deepEqual((await request(bell)).data.map(x=>[x.kind,x.areaId]),[['completed',areaId],['received',areaId]]);
    await request(pathOrder,{action:'xac_nhan',areaId:otherArea});
    await request(pathOrder,{action:'bao_cao',areaId:otherArea,report:'Ghi hộ'});
    assert.deepEqual((await request(orders)).data[0].recipients.map(r=>r.proxyReport).sort(),[false,true]);
    await request(pathOrder,{action:'dong'});
    assert.ok((await request('/api/dieu-hanh/thong-bao')).data.some(n=>n.event_type==='hoan_thanh'&&n.people==='8'));
    const taskSnapshot=(await request('/api/bao-cao/so-bo?incident='+incidentId)).data;
    assert.equal(taskSnapshot.tasks.find(t=>t.area_id===areaId).result.people,8);
    cookie=savedAdmin;
    const reassignment=new pg.Pool({connectionString:connection});
    let newArea;
    try{newArea=(await reassignment.query('INSERT INTO areas(code,name) VALUES($1,$2) RETURNING id',['TMP-'+id.slice(0,8),'Tổ mới '+id])).rows[0].id;}
    finally{await reassignment.end();}
    for(const area of [newArea,areaId]){
      assert.equal((await mutate('PATCH',{...person,id:staffId,table:'staff',area})).status,200);
      assert.equal((await readAsStaff('/api/tinh-hinh')).status,403);
    }
    const relogin=await phone(pin);
    assert.equal(relogin.status,200);
    staffCookie=relogin.headers.get('set-cookie').split(';')[0];
    const changeAccess=enabled=>fetch(base+'/api/admin/users',{method:'PATCH',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({id:account.id,enabled})});
    assert.equal((await changeAccess(false)).status,200);
    assert.equal((await readAsStaff('/api/tinh-hinh')).status,403);
    await request('/api/admin/phone',{phone:loginPhone},401);
    assert.equal((await changeAccess(true)).status,200);
    assert.equal((await readAsStaff('/api/tinh-hinh')).status,403);
    assert.equal((await mutate('DELETE',{table:'staff',id:staffId})).status,200);
    const deleted=(await request("/api/nhat-ky?kind=delete")).data.filter(r=>r.target?.includes(staffId));
    assert.equal(deleted.length,1);
    assert.ok(deleted[0].target.includes(person.name));
    assert.equal((await getUsers()).some(u=>u.id===account.id),false);
    const report = { incidentId: incident.id, requestId: randomUUID(), areaId,
      priority:'khan_cap',peopleCount: 2, notes: 'Tin kiểm thử DEMO' };
    await request('/api/dieu-hanh/cau-cuu',{...report,operator:'chihuypho'},409);
    const created = await request('/api/dieu-hanh/cau-cuu', report);
    const first=(await request('/api/dieu-hanh/cau-cuu')).data[0];
    assert.equal(first.id,created.id);
    assert.equal(first.priority,'khan_cap');
    const repeated = await request('/api/dieu-hanh/cau-cuu', report);
    assert.equal(repeated.id, created.id);
    await request('/api/dieu-hanh/cau-cuu', { ...report, notes:'Nội dung khác' }, 409);
    await request('/api/su-kien/ket-thuc', { incidentId }, 409);
    const rescuePath = '/api/dieu-hanh/cau-cuu/' + created.id;
    await request(rescuePath, { action: 'xac_minh' });
    await request(rescuePath, { action: 'phan_cong', teamId: team.id });
    await request(rescuePath, { action: 'ket_thuc', outcome:'Hoàn thành' });
    cookie=chief;const order = await request('/api/dieu-hanh/lenh', {
      title: 'Lệnh DEMO', summary: 'Nội dung mô phỏng', areaIds: [areaId]
    });
    const orderPath = '/api/dieu-hanh/lenh/' + order.id;
    await request(orderPath, { action: 'phat' }, 409);
    await request(orderPath, { action: 'duyet' },403);
    const adminCookie=cookie;
    cookie=deputy.headers.get('set-cookie').split(';')[0];
    await request('/api/admin/users');
    await request('/api/admin/readiness');
    await request('/api/admin/pin',{},400);
    await request(orderPath, { action: 'duyet' });
    cookie=adminCookie;
    await request(orderPath, { action: 'phat' });
    await request(orderPath, { action: 'xac_nhan', areaId });
    await request(orderPath, { action: 'bao_cao', areaId, report: 'Báo cáo DEMO' });
    await request(orderPath, { action: 'dong' });cookie=savedAdmin;
    const code = 'TEST-' + randomUUID().slice(0, 8);
    await request('/api/danh-muc/diem', { code, name: 'Điểm DEMO', capacity: 10 });
    const edit=(payload,auth)=>fetch(base+'/api/admin/catalog',{method:'PATCH',headers:{Cookie:auth,'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const directory=await (await fetch(base+'/api/admin/catalog',{headers:{Cookie:cookie}})).json();
    const entry=directory.sites.find(s=>s.code===code);
    const custodian=directory.staff.find(s=>s.active);
    const change={...entry,manager_id:custodian.id,table:'sites',address:'A',low:10,high:20,upperLow:5,upperHigh:12,facility:'B',note:'C'};
    assert.equal((await edit(change,'')).status,403);
    assert.equal((await edit({...change,low:30},cookie)).status,400);
    assert.equal((await edit(change,cookie)).status,200);
    assert.equal((await edit({...change,manager_id:randomUUID()},cookie)).status,400);
    assert.equal((await request('/api/dieu-hanh/diem')).data.find(s=>s.code===code).manager,custodian.name);
    const visitPath = '/api/dieu-hanh/diem/' + code + '/luot';
    const visit = { direction: 'den', count: 8, requestId: randomUUID() };
    assert.equal((await edit({...change,capacity:null},cookie)).status,200);
    await request(visitPath,visit,409);
    assert.equal((await edit(change,cookie)).status,200);
    const firstVisit = await request(visitPath, visit);
    assert.equal((await edit({...change,capacity:7},cookie)).status,409);
    const repeatedVisit = await request(visitPath, visit);
    assert.equal(firstVisit.id, repeatedVisit.id);
    await request(visitPath, { ...visit, count:7 }, 409);
    await request(visitPath, { direction: 'den', count: 3, requestId: randomUUID() }, 409);
    await request(visitPath, { direction: 'di', count: 2, requestId: randomUUID() });
    const site = (await request('/api/dieu-hanh/diem')).data.find(x => x.code === code);
    assert.equal(site.occupied, 6);
    const dbQr=new pg.Pool({connectionString:connection});
    const key=(await dbQr.query('select qr_key from sites where code=$1',[code])).rows[0].qr_key;
    await dbQr.end();
    const scan={key,device:randomUUID(),incidentId,direction:'den',count:4,requestId:randomUUID()};
    const pathQr='/api/diem-danh';
    assert.equal((await request(pathQr,scan)).data.occupied,6);
    assert.equal((await request(pathQr,scan)).data.inside,4);
    const snapshot=(await request('/api/bao-cao/so-bo?incident='+incidentId)).data;
    await request('/api/kho',{incident:incidentId,content:'Đối soát',revision:snapshot.revision});
    const shelter=snapshot.sites.find(s=>s.code===code);
    assert.deepEqual([shelter.qr,shelter.manual,shelter.arrivals-shelter.departures],[4,6,6]);
    const area=snapshot.areas.find(a=>a.done===3);
    assert.deepEqual([area.tickets,area.safe,area.waiting],[2,5,0]);
    assert.equal(snapshot.reports.reduce((n,r)=>n+r.people,0),5);
    await request(pathQr,{...scan,requestId:randomUUID()},409);
    await request(pathQr,{...scan,count:5,device:randomUUID(),requestId:randomUUID()},409);
    await request(visitPath,{direction:'di',count:7,requestId:randomUUID()},409);
    for(const remaining of [2,0]){
      assert.equal((await request(pathQr,{...scan,direction:'di',count:2,requestId:randomUUID()})).data.inside,remaining);
    }
    const groups=[randomUUID(),randomUUID()].map(device=>({...scan,device,requestId:randomUUID()}));
    const arrivals=await Promise.all(groups.map(body=>fetch(base+pathQr,{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})));
    assert.deepEqual(arrivals.map(r=>r.status).sort(),[200,200]);
    const timings=await Promise.all(Array.from({length:50},async()=>{
      const start=performance.now();
      const result=await request('/api/tinh-hinh');
      assert.equal(result.rows.length,3);
      return performance.now()-start;
    }));
    console.log('50 lượt đọc đồng thời, p95 (ms)',Math.ceil(timings.sort((a,b)=>a-b)[47]));
    const winner=groups[arrivals.findIndex(r=>r.ok)];
    assert.equal((await request(pathQr,{...winner,direction:'di',requestId:randomUUID()})).data.occupied,6);
    const qrPath='/api/dieu-hanh/diem/'+code+'/qr';
    const revision=site.qr_revision;
    assert.ok(revision);
    await request(qrPath,{action:'revoke',revision});
    await request(qrPath,{action:'rotate',revision},409);
    await request(pathQr,{key,device:randomUUID()},404);
    const revoked=(await request('/api/dieu-hanh/diem')).data.find(x=>x.code===code);
    assert.equal(revoked.qr_enabled,false);
    await request(qrPath,{action:'rotate',revision:revoked.qr_revision});
    await request(pathQr,{key,device:randomUUID()},404);
    const qrResponse=await fetch(base+qrPath,{headers:{Cookie:cookie}});
    assert.match(qrResponse.headers.get('content-type'),/svg/);
    await request('/api/kho',{incident:incidentId,content:'Dữ liệu cũ',revision:snapshot.revision},409);
    await request('/api/su-kien/ket-thuc',{incidentId});
    opened=false;
  } finally {
    try{
      if(opened)await request('/api/su-kien/ket-thuc',{incidentId}).catch(()=>{});
    }finally{
      server.kill();
      if(server.exitCode===null&&server.signalCode===null)await once(server,'exit');
      if(enrolled){
        const cleanup=new pg.Pool({connectionString:connection});
        try{await cleanup.query("UPDATE users SET totp_secret=NULL,totp_step=NULL WHERE username='admin'");}
        finally{await cleanup.end();}
      }
    }
  }
});
