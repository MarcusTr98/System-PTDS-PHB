import {disconnectDevice} from '../realtime/updates.js';
import {networkLimit} from './rate-limit.js';
import {preview,demoPin} from '../db/database.js';
import {checklistSql} from '../maintenance/checklist.js';
import {manageOtp,verifyOtp} from './mfa.js';
import {invalid, validText, normalizePhone} from '../directory/catalog-validation.js';
import {saveCatalog} from '../directory/catalog-service.js';
import {readCatalog} from '../directory/catalog-repository.js';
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
  if(!result.rowCount){
 const {rows}=await pool.query('SELECT ceil(extract(epoch FROM until_at-now())) AS seconds FROM login_limits WHERE bucket=$1',[bucket]);
 const error=new HttpError(429,'Quá nhiều lần thử cho tài khoản này. Vui lòng chờ rồi thử lại.');
 error.retryAfter=Number(rows[0]?.seconds||60);
 throw error;
}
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
    await networkLimit(req,'login',120);
    const bucket=digest(account);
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
    const data=await readCatalog();
    return json(res,200,data);
  }
  if(path==='/api/admin/catalog'&&['POST','PATCH','DELETE'].includes(req.method))
    return json(res,200,await saveCatalog(req,await readJson(req,4*1024*1024)));
  return false;
}
