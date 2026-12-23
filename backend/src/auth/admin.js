import {disconnectDevice} from '../realtime/updates.js';
import {source} from './source.js';
import {preview,demoPin} from '../db/database.js';
import {checklistSql} from '../maintenance/checklist.js';
import {manageOtp,verifyOtp} from './mfa.js';
import {validGeometry} from '../shared/geometry.js';
import {promisify} from 'node:util';
import {scrypt,randomInt,randomBytes,timingSafeEqual,createHash} from 'node:crypto';
import {pool} from '../db/database.js';
import {readJson,HttpError} from '../shared/http-errors.js';

import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const derive=promisify(scrypt);
let backingUp=false;
async function backup(req){
  if(req.user.username!=='admin')throw new HttpError(403,'Chỉ Chỉ huy trưởng được sao lưu.');
  if(process.env.RENDER==='true')throw new HttpError(409,'Chạy npm run neon:backup trên máy quản trị để sao lưu Neon.');
  if(backingUp)throw new HttpError(409,'Một bản sao đang được tạo.');
  backingUp=true;
  try{
    await promisify(execFile)(process.execPath,[fileURLToPath(new URL('../maintenance/backup.js',import.meta.url))]);
    req.auditTarget='Đã phục hồi thử và đối chiếu dữ liệu';
    return {message:'Đã sao lưu và kiểm tra phục hồi lúc '+new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+'.'};
  }catch{
    throw new HttpError(500,'Sao lưu thất bại. Kiểm tra PostgreSQL, dung lượng và quyền tạo cơ sở dữ liệu tạm.');
  }finally{backingUp=false;}
}
const initial=new Map([['admin',process.env.SUPER_ADMIN_PASSWORD],
  ['chihuypho',process.env.DEPUTY_PASSWORD],['thuky',process.env.SECRETARY_PASSWORD]]);
async function matches(user,value){
  if(typeof value!=='string'||!value)return false;
  if(!user.password_hash){
    if(!user.username||user.access_group!=='command')return false;
    const secret=initial.get(user.username);
    return !!secret&&timingSafeEqual(digest(secret),digest(value));
  }
  const [salt,key]=user.password_hash.split(':');
  return timingSafeEqual(await derive(value,salt,64),Buffer.from(key,'hex'));
}
const production=process.env.NODE_ENV==='production';
const live=production&&!preview;
const environment=preview?'preview':live?'live':'local';
const digest=value=>createHash('sha256').update(value).digest();
const fingerprint=value=>digest(value||'').toString('hex');
const revoke=id=>pool.query('DELETE FROM login_sessions WHERE account_id=$1',[id]);
async function reserve(bucket){
  const result=await pool.query(`INSERT INTO login_limits VALUES($1,1,now()+interval '1 minute')
    ON CONFLICT(bucket) DO UPDATE SET
    attempts=CASE WHEN login_limits.until_at<now()-interval '30 minutes' THEN 1 ELSE login_limits.attempts+1 END,
    until_at=CASE WHEN login_limits.until_at<now()-interval '30 minutes' THEN now()+interval '1 minute'
      WHEN login_limits.attempts>=5 THEN now()+make_interval(secs=>60*(1<<least(4,login_limits.attempts-5)))
      ELSE login_limits.until_at END
    WHERE login_limits.attempts<6 OR login_limits.until_at<=now()
    RETURNING attempts`,[bucket]);
  if(!result.rowCount)throw new HttpError(429,'Quá nhiều lần thử từ mạng này. Vui lòng chờ rồi thử lại.');
}
const catalogs={
  sites:'SELECT id,code,name,address,capacity,latitude,longitude,assumptions,manager_id,manager,approach,photo FROM sites WHERE NOT is_example ORDER BY code',
  staff:`SELECT id,name,active,role,login_phone,(SELECT area_id FROM staff_assignments
    WHERE staff_id=staff.id AND ends_at IS NULL ORDER BY starts_at DESC LIMIT 1) AS area
    FROM staff WHERE NOT is_example ORDER BY name`,
  areas:`SELECT a.id,a.name,a.code,f.geometry->'coordinates'->0 AS longitude,f.geometry->'coordinates'->1 AS latitude
    FROM areas a LEFT JOIN map_features f ON f.demo_area_id=a.id WHERE NOT a.is_example ORDER BY a.code`,
  teams:'SELECT id,name FROM teams WHERE NOT is_example ORDER BY name',
  cabinets:'SELECT id,code,name,route,note,latitude,longitude,life_jackets,buoys FROM cabinet_directory ORDER BY name',
  public_notices:'SELECT id,title AS name,body FROM public_notices ORDER BY published_at DESC',
  map_features:'SELECT id,name,geometry,symbol,published FROM map_features WHERE demo_area_id IS NULL ORDER BY name'
};
function invalid(){throw new HttpError(400,'Kiểm tra tên, tọa độ và các khoảng sức chứa.');}
const validText=(value,max)=>typeof value==='string'&&value.length<=max;
async function update(b,client) {
  const table=b.table;
  if(!Object.hasOwn(catalogs,table)|| !validText(b.name,150)||!b.name.trim()||
    typeof b.id!=='string'||!(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(b.id))) invalid();
  const args=[b.id,b.name.trim()];
  let fields='name=$2';
  if(['sites','cabinets','areas'].includes(table)){
    const {latitude:lat,longitude:lng}=b;
    if(!(lat===null&&lng===null)&&
      !(Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180)) invalid();
    if(table==='areas'){
      if(lat!==null) await client.query(`INSERT INTO map_features(name,demo_area_id,geometry) VALUES($2,$1,$3)
        ON CONFLICT(demo_area_id) DO UPDATE SET geometry=excluded.geometry`,[b.id,b.name,{type:'Point',coordinates:[lng,lat]}]);
      else await client.query('DELETE FROM map_features WHERE demo_area_id=$1',[b.id]);
    }else{
      fields+=',latitude=$3,longitude=$4';
      args.push(lat,lng);
    }
  }
  if(table==='public_notices'){
    if(!validText(b.body,3000)||!b.body.trim()) invalid();
    fields='title=$2,body=$3'; args.push(b.body);
  }
  if(table==='map_features'){
    const g=b.geometry;
    if(!['pin','person','flag'].includes(b.symbol)||typeof b.published!=='boolean'||!validGeometry(g))invalid();
    fields+=',geometry=$3,symbol=$4,published=$5';args.push(g,b.symbol,b.published);
  }
  if(table==='cabinets'){
    if(!validText(b.route,200)||!validText(b.note,2000)) invalid();
    fields+=',route=$5,note=$6'; args.push(b.route,b.note);
    for(const [item,count] of [['Áo phao',b.life_jackets],['Phao',b.buoys]]){
      if(count!==null&&(!Number.isInteger(count)||count<0||count>2147483647)) invalid();
      const old=await client.query('SELECT id,quantity FROM cabinet_items WHERE cabinet_id=$1 AND item_name=$2',[b.id,item]);
      if(old.rowCount>1) throw new HttpError(409,'Tủ có nhiều dòng vật tư trùng tên. Cần đối chiếu trước.');
      if(old.rowCount && count===null) await client.query('DELETE FROM cabinet_items WHERE id=$1',[old.rows[0].id]);
      else if(old.rowCount) await client.query('UPDATE cabinet_items SET quantity=$2,checked_at=CASE WHEN quantity<>$2 THEN NULL ELSE checked_at END WHERE id=$1',[old.rows[0].id,count]);
      else if(count!==null) await client.query('INSERT INTO cabinet_items(cabinet_id,item_name,quantity) VALUES($1,$2,$3)',[b.id,item,count]);
    }
  }
  if(table==='staff'){
    if(typeof b.active!=='boolean') invalid();
    const phone=normalizePhone(b.login_phone);
    if(b.login_phone && !phone) throw new HttpError(400,'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.');
      const old=(await client.query('SELECT active,role,login_phone FROM staff WHERE id=$1 FOR UPDATE',[b.id])).rows[0];
      if(!old||typeof b.role!=='string'||!(await client.query('SELECT 1 FROM work_roles WHERE code=$1',[b.role])).rowCount) invalid();
      if(!b.active)b.area=null;
      if(b.area&&!(await client.query('SELECT 1 FROM areas WHERE id::text=$1 AND NOT is_example',[b.area])).rowCount) invalid();
      if(b.active&&['TO_TRUONG','THUONG_TRUC_DAN_SU'].includes(b.role)&&(!b.area||!phone))
        throw new HttpError(400,'Cần chọn tổ và nhập số điện thoại cho cán bộ đang công tác.');
      if(['CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY'].includes(b.role)&&b.area)
        throw new HttpError(400,'Chức danh chỉ huy thuộc toàn phường.');
      if(old.login_phone&&old.login_phone!==phone)
        throw new HttpError(400,'Không thể đổi số điện thoại đăng nhập. Hãy tạo hồ sơ riêng khi thay người.');
      if(old.role!==b.role&&(await client.query("SELECT 1 FROM users WHERE staff_id=$1 AND access_group='command'",[b.id])).rowCount)
        throw new HttpError(409,'Không đổi chức danh của tài khoản chỉ huy đã liên kết.');
      if((!b.active||b.role!=='CHI_HUY_TRUONG')&&(await client.query("SELECT 1 FROM users WHERE staff_id=$1 AND username='admin'",[b.id])).rowCount)
        throw new HttpError(409,'Không thể vô hiệu hóa Chỉ huy trưởng.');
      if(!b.active&&old.active&&(await client.query('SELECT 1 FROM sites WHERE manager_id=$1',[b.id])).rowCount)
        throw new HttpError(409,'Hãy chuyển người quản lý điểm trước khi ngừng công tác.');
      const result=await client.query('UPDATE staff SET name=$2,active=$3,role=$4,login_phone=$5 WHERE id=$1',[...args,b.active,b.role,phone]);
      if(old.login_phone!==phone){
        await client.query("UPDATE users SET password_hash=NULL WHERE staff_id=$1 AND access_group='staff'",[b.id]);
        await client.query('DELETE FROM push_devices WHERE user_id IN (SELECT id FROM users WHERE staff_id=$1)',[b.id]);
      }
      if(old.role!==b.role){
        await client.query('DELETE FROM staff_work_roles WHERE staff_id=$1 AND role_code=$2',[b.id,old.role]);
        await client.query('INSERT INTO staff_work_roles VALUES($1,$2) ON CONFLICT DO NOTHING',[b.id,b.role]);
      }
      const area=(await client.query('SELECT area_id FROM staff_assignments WHERE staff_id=$1 AND ends_at IS NULL ORDER BY starts_at DESC LIMIT 1',[b.id])).rows[0]?.area_id;
      if(old.active!==b.active||old.role!==b.role||old.login_phone!==phone||(area||null)!==(b.area||null)){
        await client.query(`UPDATE users SET auth_version=auth_version+1,
          activation_until=CASE WHEN activation_until IS NOT NULL THEN '-infinity'::timestamptz END WHERE staff_id=$1`,[b.id]);
        await client.query('DELETE FROM push_devices WHERE user_id IN (SELECT id FROM users WHERE staff_id=$1)',[b.id]);
      }
      if((area||null)!==(b.area||null)||old.role!==b.role){
        await client.query('UPDATE staff_assignments SET ends_at=now() WHERE staff_id=$1 AND ends_at IS NULL',[b.id]);
        if(b.area) await client.query('INSERT INTO staff_assignments(staff_id,area_id,role,starts_at) VALUES($1,$2,$3,now())',[b.id,b.area,b.role]);
      }
      return result;
  }
  if(table==='sites'){
    const {low,high,upperLow,upperHigh,facility,note}=b;
    const positive=n=>Number.isInteger(n)&&n>0&&n<=2147483647;
    const range=[low,high,upperLow,upperHigh];
    if(!validText(b.address,300)||!validText(facility,1000)||!validText(note,2000)||
      (b.capacity!==null&&!positive(b.capacity))||
      (!range.every(n=>n===null)&&(!range.every(positive)||low>high||upperLow>upperHigh||upperHigh>high||upperLow>low))) invalid();
    for(const key of ['manager','approach','photo'])if(b[key]!=null&&!validText(b[key],500))invalid();
    if(b.photo){
      if(!/^https:\/\/[^\s]+$/i.test(b.photo)||!URL.canParse(b.photo))invalid();
      const url=new URL(b.photo);
      if(url.username||url.password)invalid();
    }
    if(b.manager_id!==undefined){
      if(b.manager_id&&!(await client.query('SELECT 1 FROM staff WHERE id::text=$1 AND active AND NOT is_example FOR SHARE',[b.manager_id])).rowCount)
        throw new HttpError(400,'Chọn cán bộ đang công tác.');
      await client.query('UPDATE sites SET manager_id=$2 WHERE id=$1',[b.id,b.manager_id||null]);
    }
    const current=await client.query('SELECT capacity FROM sites WHERE id=$1 FOR UPDATE',[b.id]);
    if(current.rows[0]?.capacity!==b.capacity){
      const occupied=await client.query(`SELECT coalesce(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END),0)::int n
        FROM shelter_visits v JOIN incidents i ON i.id=v.incident_id
        WHERE v.site_id=$1 AND i.mode='thuc' AND i.status='dang_dien_ra'`,[b.id]);
      if(occupied.rows[0].n>(b.capacity??0))throw new HttpError(409,'Sức chứa mới thấp hơn số người đang ở điểm.');
    }
    fields+=',address=$5,capacity=$6,assumptions=$7,manager=coalesce($8,manager),approach=coalesce($9,approach),photo=coalesce($10,photo)';
    args.push(b.address,b.capacity,range.every(n=>n===null)&&!facility&&!note?null:{low,high,upperLow,upperHigh,facility,note},b.manager,b.approach,b.photo);
  }
  return client.query('UPDATE '+table+' SET '+fields+' WHERE id=$1',args);
}
const inserts={
  sites:'INSERT INTO sites(name,code) VALUES($1,$2)',
  areas:'INSERT INTO areas(name,code) VALUES($1,$2)',
  cabinets:"INSERT INTO cabinets(name,code,status) VALUES($1,$2,'chua_kiem_ke')",
  staff:'INSERT INTO staff(name,role) VALUES($1,$2)',
  teams:"INSERT INTO teams(name,availability) VALUES($1,'san_sang')",
  map_features:"INSERT INTO map_features(name,geometry) VALUES($1,'{}')",
  public_notices:"INSERT INTO public_notices(title,body) VALUES($1,'')"
};
export async function saveCatalog(req,provided){
  const body=provided??await readJson(req,4*1024*1024);
  const {table}=body;
  if(typeof table!=='string'||!Object.hasOwn(catalogs,table)) invalid();
  const rows=req.method==='POST'?body.rows:[body];
  if(req.user.username!=='admin'&&(req.method==='DELETE'||body.source==='csv'||rows?.length>1||table==='staff'))
    throw new HttpError(403,'Chỉ quản trị viên được quản lý cán bộ, xóa hoặc nhập hàng loạt.');
  const category=({staff:'Cán bộ',areas:'Tổ dân phố',sites:'Điểm sơ tán',teams:'Đội hỗ trợ',cabinets:'Tủ cứu hộ',map_features:'Bản đồ',public_notices:'Thông báo'})[table];
  req.auditTarget=(body.source==='csv'?'Nhập CSV · ':'')+category;
  if(!Array.isArray(rows)||!rows.length||rows.length>1000) invalid();
  const client=await pool.connect();
  let line=0;
  try{
    await client.query('BEGIN');
    if(table==='cabinets')await client.query("SELECT set_config('hb.actor',$1,true)",[req.user.username]);
    if(table==='staff')await client.query('SELECT pg_advisory_xact_lock(775128)');
    const ids=new Set();
    for(const row of rows){
      line++;
      const b={...row,table};
      if(!b.id&&req.method==='POST'){
        const args=[b.name];
        if(['sites','areas','cabinets'].includes(table)){
          if(typeof b.code!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(b.code)) invalid();
          args.push(b.code);
        }
        if(table==='staff'){
          if(!validText(b.role,100)) invalid();
          args.push(b.role);
        }
        b.id=(await client.query(inserts[table]+' RETURNING id',args)).rows[0].id;
        if(table==='staff') await client.query('INSERT INTO staff_work_roles VALUES($1,$2)',[b.id,b.role]);
      }
      if(typeof b.id!=='string'||ids.has(b.id)) invalid();
      ids.add(b.id);
      const where=table==='map_features'?' AND demo_area_id IS NULL':
        ['staff','areas','sites','teams'].includes(table)?' AND NOT is_example':'';
      const old=await client.query('SELECT * FROM '+table+' WHERE id::text=$1'+where+' FOR UPDATE',[b.id]);
      if(!old.rowCount) throw new HttpError(404,'Không tìm thấy bản ghi.');
      if(row.id&&req.method!=='DELETE'&&req.user.username!=='admin'&&['areas','sites','cabinets'].includes(table)){
        const point=table==='areas'?(await client.query(`SELECT geometry->'coordinates'->0 AS longitude,geometry->'coordinates'->1 AS latitude FROM map_features WHERE demo_area_id=$1`,[b.id])).rows[0]:old.rows[0];
        for(const key of ['latitude','longitude']){
          const previous=point?.[key]??null;
          if((previous===null?null:Number(previous))!==b[key])
            throw new HttpError(403,'Chỉ tài khoản Chỉ huy trưởng được đổi tọa độ đã lưu.');
        }
      }
      if(req.method==='DELETE'){
        if(table==='staff'){
          if((await client.query("SELECT 1 FROM users WHERE staff_id=$1 AND access_group='command'",[b.id])).rowCount)
            throw new HttpError(409,'Không thể xóa hồ sơ liên kết tài khoản chỉ huy.');
          req.auditTarget='Cán bộ · '+old.rows[0].name+' · '+b.id;
          await client.query('UPDATE audit_events SET former_actor_id=actor_id,actor_id=NULL WHERE actor_id=$1',[b.id]);
          await client.query('DELETE FROM staff_work_roles WHERE staff_id=$1',[b.id]);
          await client.query('DELETE FROM staff_assignments WHERE staff_id=$1',[b.id]);
        }
        if(table==='areas') await client.query('DELETE FROM map_features WHERE demo_area_id=$1',[b.id]);
        if(table==='cabinets') await client.query('DELETE FROM cabinet_items WHERE cabinet_id=$1',[b.id]);
        await client.query('DELETE FROM '+table+' WHERE id=$1',[b.id]);
      }else{
        if(b.code!==undefined&&b.code!==old.rows[0].code) throw new HttpError(409,'Không đổi mã trên bản ghi hiện có.');
        await update(b,client);
      }
    }
    if(table==='staff'&&req.method!=='DELETE'){
      const duplicate=await client.query(`SELECT r.name AS role,a.name AS area
        FROM staff s JOIN work_roles r ON r.code=s.role
        LEFT JOIN staff_assignments x ON x.staff_id=s.id AND x.ends_at IS NULL
        LEFT JOIN areas a ON a.id=x.area_id
        WHERE s.active AND NOT s.is_example AND s.role IN ('TO_TRUONG','THUONG_TRUC_DAN_SU','CHI_HUY_TRUONG','CHI_HUY_PHO','THU_KY')
        GROUP BY r.name,a.id HAVING count(DISTINCT s.id)>1 AND bool_or(s.id=ANY($1::uuid[])) LIMIT 1`,[[...ids]]);
      if(duplicate.rowCount){
        const {role,area}=duplicate.rows[0];
        throw new HttpError(409,(area?'Tổ '+area:'Phường')+' đã có '+role+'. Bỏ tích Đang công tác ở hồ sơ cũ trước khi thay người.');
      }
    }
    if(body.source==='csv')req.auditTarget+=' · '+ids.size+' dòng';
    else if(req.method!=='DELETE')req.auditTarget+=' · '+(rows[0].name||'')+' · '+[...ids][0];
    else if(table!=='staff')req.auditTarget+=' · '+body.id;
    await client.query('INSERT INTO activity_log(actor,method,route,status,target) VALUES($1,$2,$3,200,$4)',
      [req.user.username,req.method,req.url.split('?')[0],req.auditTarget]);
    await client.query('COMMIT');
    req.auditSaved=true;
    return {message:'Đã lưu '+ids.size+' bản ghi.',id:[...ids][0]};
  }catch(error){
    await client.query('ROLLBACK');
    const prefix=rows.length>1?'Dòng dữ liệu '+line+'. ':'';
    if(error instanceof HttpError) throw new HttpError(error.status,prefix+error.message);
    if(error.code==='23505') throw new HttpError(409,prefix+'Trùng mã hoặc số điện thoại.');
    if(error.code==='23503') throw new HttpError(409,prefix+'Dữ liệu đang được sử dụng hoặc liên kết không hợp lệ.');
    throw error;
  }finally{client.release();}
}
function normalizePhone(value){
  const phone=typeof value==='string'?value.replace(/[ .-]/g,'').replace(/^\+84/,'0'):'';
  return /^0\d{9}$/.test(phone)?phone:null;
}
const accountSql=`SELECT u.id,u.password_hash,u.activation_until,u.auth_version,u.totp_secret,u.last_login_at,u.username,u.staff_id,u.access_group,s.login_phone,s.name,s.role,
  (SELECT a.area_id FROM staff_assignments a WHERE a.staff_id=u.staff_id AND a.role=s.role AND a.starts_at<=now() AND (a.ends_at IS NULL OR a.ends_at>now())
   ORDER BY starts_at DESC LIMIT 1) AS area_id
  FROM users u LEFT JOIN staff s ON s.id=u.staff_id
  WHERE u.enabled AND (u.staff_id IS NULL OR (s.active AND NOT s.is_example))`;
function profile(user){
  if(!user) return {active:false,staff:null,group:'public'};
  return {mfa:!!user.totp_secret,active:user.access_group==='command',group:user.access_group,
    staff:{id:user.staff_id,name:user.name||user.username,role:user.role,area:user.area_id,phone:user.login_phone,lastLogin:user.last_login_at,login:user.access_group==='command'?user.username:user.login_phone}};
}
const publicReads=new Set(['/api/public-updates','/api/tong-quan','/api/to-dan-pho','/api/diem-so-tan','/api/thong-bao-cong-khai',
  '/api/ban-do/cong-khai','/api/cong-dan/trang-thai']);
const staffReads=new Set(['/api/updates','/api/tinh-hinh','/api/dieu-hanh/thong-bao','/api/dieu-hanh/diem',
  '/api/dieu-hanh/chi-so','/api/danh-muc/vai-tro','/api/su-kien/hien-tai']);
export async function adminGate(req,path,json,res){
  const token=req.headers.cookie?.match(/(?:^|;\s*)hb_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
  const now=Date.now();
  const sid=token&&digest(token);
  const read=req.method==='GET';
  if(read&&publicReads.has(path))return false;
  const account=token&&(await pool.query(`SELECT ls.state AS session, current_user_data.* FROM login_sessions ls
    JOIN LATERAL (${accountSql} AND u.id=ls.account_id) AS current_user_data ON true
    WHERE ls.token_hash=$1 AND ls.expires>$2 AND ls.deadline>$2 AND ls.state->>'environment'=$3`,[sid,now,environment])).rows[0];
  const session=account?.session;
  if(account)delete account.session;
  const forget=()=>pool.query('DELETE FROM login_sessions WHERE token_hash=$1',[sid]);
  const save=()=>pool.query('UPDATE login_sessions SET state=$2 WHERE token_hash=$1',[sid,session]);
  async function countFailure(max){
    const row=(await pool.query('UPDATE login_sessions SET failures=failures+1 WHERE token_hash=$1 RETURNING failures',[sid])).rows[0];
    if(!row||row.failures>=max){await forget();throw new HttpError(429,'Vui lòng đăng nhập lại.');}
  }
  res.setHeader('Cache-Control','no-store');
  const cookie=(value,age)=>res.setHeader('Set-Cookie',
    'hb_admin='+value+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age+(req.socket.encrypted||process.env.APP_PUBLIC_URL?.startsWith('https://')?'; Secure':''));
  if(path.startsWith('/api/admin/')) res.setHeader('Cache-Control','no-store');
  if(['/api/admin/login','/api/admin/phone'].includes(path)&&req.method==='POST'){

    const b=await readJson(req,1024);
    const admin=path==='/api/admin/login';
    const phone=normalizePhone(b.phone);
    const account=admin?'command:'+b.username:'staff:'+phone;
    const bucket=digest(JSON.stringify([source(req),account]));
    await reserve(bucket);
    const valid=admin?typeof b.username==='string':phone;
    const user=valid&&(await pool.query(accountSql+(admin?
      " AND u.access_group='command' AND u.username=$1":
      " AND u.access_group='staff' AND s.login_phone=$1"),[admin?b.username:phone])).rows[0];
    const firstDemo=user&&!admin&&demoPin&&
      !user.password_hash&&!user.last_login_at&&user.activation_until==null&&b.pin==='000000';
    const initialPin=!!(firstDemo||(user&&!admin&&user.activation_until!=null));
    if(!firstDemo&&(!user||(!admin&&(!user.password_hash||typeof b.pin!=='string'||b.pin==='000000'||!/^\d{6}$/.test(b.pin)))||
        (initialPin&&!(user.activation_until>now))||!await matches(user,admin?b.password:b.pin))){
      throw new HttpError(401,'Thông tin đăng nhập không hợp lệ.');
    }
    if(user.totp_secret){
      if(!b.otp){
        // A correct first factor is a challenge, not a failed OTP attempt.
        await pool.query('UPDATE login_limits SET attempts=greatest(0,attempts-1) WHERE bucket=$1',[bucket]);
        req.auditSaved=true;
        return json(res,200,{requireOtp:true});
      }
      await verifyOtp(user,b.otp);
    }
    if(initialPin){
      // Only one concurrent login can claim this activation code.
      const used=firstDemo?await pool.query(`UPDATE users SET activation_until='-infinity'
        WHERE id=$1 AND enabled AND password_hash IS NULL AND auth_version=$2 AND activation_until IS NULL AND last_login_at IS NULL`,
        [user.id,user.auth_version]):await pool.query(`UPDATE users SET activation_until='-infinity'
        WHERE id=$1 AND enabled AND password_hash=$2 AND auth_version=$3 AND activation_until>clock_timestamp()`,
        [user.id,user.password_hash,user.auth_version]);
      if(!used.rowCount)throw new HttpError(401,'Mã đã dùng hoặc hết hạn.');
    }
    await pool.query('DELETE FROM login_limits WHERE bucket=$1',[bucket]);req.user=user;
    req.auditTarget=initialPin?'Đổi PIN lần đầu':user.name||user.username;
    await pool.query('DELETE FROM login_sessions WHERE expires<=$1',[now]);
    await pool.query("DELETE FROM login_limits WHERE until_at<now()-interval '30 minutes'");
    await forget();
    const key=randomBytes(32).toString('hex');
    await pool.query('UPDATE users SET last_login_at=now() WHERE id=$1',[user.id]);
    const restricted=production&&admin&&(!user.password_hash||(live&&!user.totp_secret));
    const age=initialPin||restricted?300:3600;
    const state={device:randomBytes(16).toString('hex'),agent:req.headers['user-agent']?.slice(0,180),started:now,firstDemo:!!firstDemo,environment,group:user.access_group,initialPin,version:user.auth_version,area:user.area_id,role:user.role,username:user.username,credential:fingerprint(user.password_hash),factor:fingerprint(user.totp_secret),id:user.id,phone:user.login_phone};
    await pool.query('INSERT INTO login_sessions(token_hash,account_id,state,expires,deadline) VALUES($1,$2,$3,$4,$5)',
      [digest(key),user.id,state,now+age*1000,now+(age===300?300000:28800000)]);
    cookie(key,age);
    if(restricted)return json(res,200,{setup:user.password_hash?'mfa':'password'});
    if(initialPin)return json(res,200,{mustChange:true});
    return json(res,200,profile(user));
  }
  if(path==='/api/admin/logout'&&req.method==='POST'){
    req.user=session;
    if(session&&(req.headers['transfer-encoding']||Number(req.headers['content-length'])>0)){
      const body=await readJson(req);
      if(typeof body?.endpoint==='string'&&body.endpoint)
        await pool.query('DELETE FROM push_devices WHERE user_id=$1 AND endpoint=$2',[session.id,body.endpoint]);
    }
    await forget();cookie('',0);return json(res,200,{active:false});
  }
  const guestWrite=req.method==='POST'&&['/api/visit','/api/xuat-csv','/api/diem-danh','/api/cong-dan/trang-thai','/api/nguy-co','/api/tra-cuu'].includes(path);
  let user=account||null;
  if(user&&(user.auth_version!==session.version||user.area_id!==session.area||user.role!==session.role||fingerprint(user.password_hash)!==session.credential||fingerprint(user.totp_secret)!==session.factor||user.username!==session.username||user.access_group!==session.group))user=null;
  if(user?.access_group==='staff'&&(!user.login_phone||user.login_phone!==session.phone)) user=null;
  if(!user&&token){await forget();cookie('',0);}
  if(production&&user?.access_group==='command'&&(!user.password_hash||(live&&!user.totp_secret))){
    const allowed=user.password_hash?'/api/admin/mfa':'/api/admin/password';
    if(path!==allowed){
      if(path==='/api/admin/session')return json(res,200,profile(null));
      if(guestWrite)user=null;
      else throw new HttpError(403,'Hoàn tất đổi mật khẩu và xác thực hai bước.');
    }
  }
  if(guestWrite){req.user=user?.access_group==='staff'&&session.initialPin?null:user;return false;}
  if(user?.access_group==='staff'&&session.initialPin&&path!=='/api/admin/my-pin'){
    if(path==='/api/admin/session')return json(res,200,profile(null));
    throw new HttpError(403,'Đổi PIN ban đầu trước khi sử dụng.');
  }
  if(path==='/api/admin/session'&&read&&(!user||req.headers['x-hb-active']!=='1'))return json(res,200,profile(user));
  const activity=path==='/api/admin/session'&&read;
  const staffOrder=user?.access_group==='staff'&&user.area_id&&
    ((read&&path==='/api/dieu-hanh/lenh')||(req.method==='POST'&&/^\/api\/dieu-hanh\/lenh\/[a-f0-9-]{36}$/i.test(path)));
  if(!user||!activity&&!staffOrder&&user.access_group!=='command'&&path!=='/api/admin/devices'&&!(read&&staffReads.has(path))&&!['/api/push','/api/da-doc','/api/admin/my-pin','/api/admin/mfa'].includes(path))
    throw new HttpError(403,'Tài khoản không có quyền truy cập.');
  req.user=user;
  req.device=session.device;
  if((!read||activity)&&!session.initialPin){
    const renewed=await pool.query(`UPDATE login_sessions SET expires=least(deadline,$2::bigint+3600000)
      WHERE token_hash=$1 AND expires<$2::bigint+900000 AND deadline>expires RETURNING expires`,[sid,now]);
    if(renewed.rowCount)cookie(token,Math.floor((renewed.rows[0].expires-now)/1000));
  }
  if(path==='/api/admin/devices'){
    if(read){
      const {rows}=await pool.query(`SELECT state->>'device' AS id,state->>'agent' AS agent,state->>'started' AS started,
        token_hash=$2 AS current,expires FROM login_sessions WHERE account_id=$1 AND expires>$3 AND deadline>$3
        AND state->>'environment'=$4 AND state->>'version'=$5 ORDER BY expires DESC`,[user.id,sid,now,environment,String(user.auth_version)]);
      return json(res,200,{rows});
    }
    if(req.method!=='POST')throw new HttpError(405,'Sai phương thức.');
    const {device}=await readJson(req,512);
    if(typeof device!=='string'||!/^[0-9a-f]{32}$/.test(device))throw new HttpError(400,'Thiết bị không hợp lệ.');
    const removed=await pool.query(`WITH revoked AS (
      DELETE FROM login_sessions WHERE account_id=$1 AND token_hash<>$2 AND state->>'device'=$3
      RETURNING state->>'push' AS endpoint
    ), detached AS (
      DELETE FROM push_devices WHERE user_id=$1 AND endpoint IN (SELECT endpoint FROM revoked)
    ) SELECT 1 FROM revoked`,[user.id,sid,device]);
    if(!removed.rowCount)throw new HttpError(404,'Không tìm thấy phiên khác.');
    disconnectDevice(device);
    req.auditTarget='Thu hồi phiên từ xa';
    return json(res,200,{ok:true});
  }
  if(activity)return json(res,200,profile(user));
  if(path==='/api/admin/readiness'&&read){
    if(user.username!=='admin')throw new HttpError(403,'Chỉ quản trị viên được rà soát.');
    const {rows}=await pool.query(checklistSql);
    if(live){
      const missing=await pool.query(`SELECT username AS code,
        CASE WHEN password_hash IS NULL THEN 'Chỉ huy cần đổi mật khẩu' ELSE 'Chỉ huy chưa bật MFA' END AS issue
        FROM users WHERE access_group='command' AND enabled AND (password_hash IS NULL OR totp_secret IS NULL)`);
      rows.push(...missing.rows);
    }
    if(!/^(?:0|\+84)\d{9,10}$/.test(process.env.DUTY_PHONE||''))rows.push({issue:'Chưa có số trực ban đã xác minh',code:'DUTY_PHONE'});
    return json(res,200,{rows,https:!!process.env.APP_PUBLIC_URL?.startsWith('https://'),mirror:!!process.env.BACKUP_MIRROR_DIR});
  }
  if(path==='/api/admin/command-profile'&&req.method==='POST'){
    if(user.username!=='admin')throw new HttpError(403,'Chỉ quản trị viên được tạo hồ sơ chỉ huy.');
    const {login,name}=await readJson(req,1024);
    const roles=new Map([['admin','CHI_HUY_TRUONG'],['chihuypho','CHI_HUY_PHO'],['thuky','THU_KY']]);
    if(!roles.has(login)||!validText(name,100)||!name.trim())invalid();
    const client=await pool.connect();
    try{
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(775128)');
      const target=await client.query("SELECT id FROM users WHERE username=$1 AND access_group='command' AND staff_id IS NULL FOR UPDATE",[login]);
      if(!target.rowCount)throw new HttpError(409,'Tài khoản đã liên kết hồ sơ.');
      const role=roles.get(login);
      if((await client.query('SELECT FROM staff WHERE role=$1 AND active AND NOT is_example',[role])).rowCount)
        throw new HttpError(409,'Đã có hồ sơ cùng chức danh. Hãy đối chiếu trước khi tạo.');
      const {rows:[person]}=await client.query('INSERT INTO staff(name,role) VALUES($1,$2) RETURNING id',[name.trim(),role]);
      // The staff trigger creates an unprovisioned login in this same transaction.
      await client.query("DELETE FROM users WHERE staff_id=$1 AND access_group='staff' AND password_hash IS NULL",[person.id]);
      await client.query('INSERT INTO staff_work_roles VALUES($1,$2)',[person.id,role]);
      await client.query('UPDATE users SET staff_id=$1,auth_version=auth_version+1 WHERE id=$2',[person.id,target.rows[0].id]);
      await client.query("INSERT INTO activity_log(actor,method,route,status,target) VALUES('admin','POST',$1,200,$2)",[path,'Liên kết '+login+' · '+person.id]);
      await client.query('COMMIT');
      req.auditSaved=true;
      return json(res,200,{id:person.id,relogin:login==='admin'});
    }catch(error){await client.query('ROLLBACK');throw error;}
    finally{client.release();}
  }
  if(path==='/api/admin/backup'&&req.method==='POST')return json(res,200,await backup(req));
  if(path==='/api/admin/mfa'&&req.method==='POST'){
    const body=await readJson(req,1024);
    if(live&&user.access_group==='command'&&body.action==='disable')throw new HttpError(403,'Chỉ huy phải bật MFA.');
    await countFailure(7);
    if(!await matches(user,body.current))throw new HttpError(401,'Mật khẩu hoặc PIN chưa đúng.');
    const result=await manageOtp(user,session,body);
    if(result.secret)await save();
    if('enabled' in result){
      await revoke(user.id);
      cookie('',0);
    }
    return json(res,200,result);
  }
  if(['/api/admin/users','/api/admin/pin'].includes(path)&&user.username!=='admin')
    throw new HttpError(403,'Chỉ Chỉ huy trưởng được quản lý tài khoản.');
  if(['/api/admin/pin','/api/admin/my-pin'].includes(path)&&req.method==='POST'){
    const self=path.endsWith('my-pin');
    const {id,current,pin:requested}=await readJson(req,1024);
    if(!self&&requested!==undefined)throw new HttpError(400,'Hệ thống tự tạo mã kích hoạt riêng.');
    const pin=self?requested:String(randomInt(100000,1000000));
    if(self&&(user.access_group!=='staff'||!(session.initialPin&&session.firstDemo&&current==='000000')&&!await matches(user,current))){
      await countFailure(5);
      throw new HttpError(400,'PIN hiện tại chưa đúng.');
    }
    if(typeof pin!=='string'||!/^\d{6}$/.test(pin)||pin===current)throw new HttpError(400,'Nhập PIN mới gồm 6 chữ số.');
    const target=self?user.id:id;
    const prior=self?user:(await pool.query(`SELECT u.password_hash,u.auth_version FROM users u JOIN staff s ON s.id=u.staff_id
      WHERE u.id::text=$1 AND u.access_group='staff' AND u.enabled AND s.active AND s.login_phone IS NOT NULL`,[target])).rows[0];
    if(!prior)throw new HttpError(400,'Chọn cán bộ đang công tác có số điện thoại và tài khoản đang mở.');
    if(pin==='000000'||(prior.password_hash&&await matches(prior,pin)))
      throw new HttpError(400,'PIN mới không được là 000000 hoặc trùng PIN cũ.');
    const salt=randomBytes(16).toString('hex');
    const hash=salt+':'+(await derive(pin,salt,64)).toString('hex');
    const updated=await pool.query(`WITH changed AS (
      UPDATE users SET password_hash=$2,auth_version=auth_version+1,
        activation_until=CASE WHEN $4::boolean THEN NULL ELSE now()+interval '15 minutes' END
      WHERE id::text=$1 AND enabled AND access_group='staff' AND auth_version=$3 RETURNING id,activation_until
    ), removed AS (DELETE FROM push_devices WHERE user_id IN (SELECT id FROM changed))
    SELECT * FROM changed`,[target,hash,prior.auth_version,self]);
    if(!updated.rowCount)throw new HttpError(400,'Chọn tài khoản cán bộ tổ.');
    req.auditTarget=(self?'Đổi PIN cá nhân':'Cấp mã kích hoạt')+' · '+target;
    await revoke(target);
    if(!self)return json(res,200,{activationCode:pin,expiresAt:updated.rows[0].activation_until});
    cookie('',0);
    return json(res,200,{message:'Đã cập nhật PIN. Cán bộ cần đăng nhập lại.'});
  }
  if(path==='/api/admin/password'&&req.method==='PATCH'){
    const {current,next,repeat}=await readJson(req,4096);
    if(typeof next!=='string'||next!==repeat||next!==next.trim()||next.length<12||next.length>128||next===current||!/[\p{L}]/u.test(next)||!/[0-9]/.test(next))
      throw new HttpError(400,'Mật khẩu phải khớp, khác mật khẩu cũ, có chữ và số, dài 12–128 ký tự, không có khoảng trắng đầu cuối.');
    if(!await matches(user,current)){
      await countFailure(5);
      throw new HttpError(400,'Mật khẩu hiện tại chưa đúng.');
    }
    const salt=randomBytes(16).toString('hex');
    const hash=salt+':'+(await derive(next,salt,64)).toString('hex');
    const changed=await pool.query("UPDATE users SET password_hash=$2 WHERE id=$1 AND access_group='command' AND password_hash IS NOT DISTINCT FROM $3",[user.id,hash,user.password_hash]);
    if(!changed.rowCount)throw new HttpError(409,'Phiên đã thay đổi. Hãy đăng nhập lại.');
    await pool.query('DELETE FROM login_sessions WHERE account_id=$1 AND token_hash<>$2',[user.id,sid]);
    session.credential=fingerprint(hash);
    await save();
    return json(res,200,{message:'Đã đổi mật khẩu và đăng xuất các phiên khác.'});
  }
  if(path==='/api/admin/users'&&read){
    const {rows}=await pool.query(`SELECT u.id,u.access_group,u.enabled,u.last_login_at,s.name,s.active,
      CASE WHEN u.access_group='command' THEN u.username ELSE s.login_phone END AS login,
      a.name AS area FROM users u LEFT JOIN staff s ON s.id=u.staff_id
      LEFT JOIN LATERAL (SELECT area_id FROM staff_assignments WHERE staff_id=s.id AND ends_at IS NULL
        ORDER BY starts_at DESC LIMIT 1) sa ON true LEFT JOIN areas a ON a.id=sa.area_id
      ORDER BY (u.username='admin') DESC,u.access_group,a.code,s.name`);
    return json(res,200,{rows});
  }
  if(path==='/api/admin/users'&&req.method==='PATCH'){
    const {id,enabled}=await readJson(req);
    if(typeof id!=='string'||typeof enabled!=='boolean') throw new HttpError(400,'Kiểm tra tài khoản.');
    const result=await pool.query("UPDATE users SET enabled=$2,auth_version=auth_version+1,activation_until=CASE WHEN NOT $2 AND activation_until IS NOT NULL THEN '-infinity'::timestamptz ELSE activation_until END WHERE id::text=$1 AND access_group='staff'",[id,enabled]);
    if(!result.rowCount)throw new HttpError(409,'Chỉ được khóa hoặc mở tài khoản cán bộ.');
    if(!enabled)await pool.query('DELETE FROM push_devices WHERE user_id=$1',[id]);
    req.auditTarget=(enabled?'Mở khóa':'Khóa')+' tài khoản · '+id;
    if(!enabled)await revoke(id);
    return json(res,200,{enabled});
  }
  if(path==='/api/admin/position'&&req.method==='PATCH'){
    if(user.username!=='admin')throw new HttpError(403,'Chỉ tài khoản Chỉ huy trưởng được đổi vị trí.');
    const {id,latitude,longitude,site,cabinet}=await readJson(req);
    if(typeof id!=='string'||typeof site!=='boolean'||!Number.isFinite(latitude)||Math.abs(latitude)>90||
       !Number.isFinite(longitude)||Math.abs(longitude)>180) invalid();
    const result=cabinet===true?
      await pool.query('UPDATE cabinets SET latitude=$2,longitude=$3 WHERE id::text=$1',[id,latitude,longitude]):site?
      await pool.query('UPDATE sites SET latitude=$2,longitude=$3 WHERE id::text=$1 AND NOT is_example',[id,latitude,longitude]):
      await pool.query(`INSERT INTO map_features(demo_area_id,name,geometry)
        SELECT id,name,$2 FROM areas WHERE id::text=$1 AND NOT is_example
        ON CONFLICT(demo_area_id) DO UPDATE SET geometry=excluded.geometry`,[id,{type:'Point',coordinates:[longitude,latitude]}]);
    if(!result.rowCount) throw new HttpError(404,'Không tìm thấy địa điểm.');
    return json(res,200,{message:'Đã lưu vị trí.'});
  }
  if(path==='/api/admin/catalog'&&req.method==='GET'){
    const data={};
    for(const [key,sql] of Object.entries(catalogs)) data[key]=(await pool.query(sql)).rows;
    data.roles=(await pool.query('SELECT code,name FROM work_roles ORDER BY name')).rows;
    return json(res,200,data);
  }
  if(path==='/api/admin/catalog'&&['POST','PATCH','DELETE'].includes(req.method))
    return json(res,200,await saveCatalog(req));
  return false;
}
