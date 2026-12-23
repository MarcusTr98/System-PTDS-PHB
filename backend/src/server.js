import {demoGate} from './auth/demo-gate.js';
import {gzip} from 'node:zlib';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const compress=promisify(gzip);
const assets=new Map();
let lastAlert=0;
function monitor(res,path){
  res.once('finish',()=>{
    if(res.statusCode<500)return;
    const event={status:res.statusCode,route:path.split('/')[1]==='api'?'api':'web',time:new Date().toISOString()};
    console.error(JSON.stringify(event));
    const url=process.env.ALERT_WEBHOOK;
    if(!url?.startsWith('https://')||Date.now()-lastAlert<60000)return;
    lastAlert=Date.now();
    fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({text:'PTDS '+JSON.stringify(event)}),signal:AbortSignal.timeout(4000)})
      .then(r=>{if(!r.ok)console.error('Webhook HTTP',r.status);})
      .catch(()=>console.error('Không gửi được cảnh báo'));
  });
}
import {watchChanges} from "./realtime/updates.js";
import {scanSite,stock} from './operations/logistics.js';
import {priority,audit,wakeHelp} from './realtime/priority.js';
import {field} from './operations/field.js';
import {adminGate} from './auth/admin.js';
import { HttpError } from './shared/http-errors.js';
import { IncidentConflict } from './db/incident-transaction.js';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pool,preview,demoPin } from './db/database.js';
import { handleRescue } from './operations/cau-cuu.js';
import { handleOrders } from './operations/lenh.js';
import { handleSites } from './operations/diem-so-tan.js';
import { handleStaff } from './operations/can-bo.js';
import { currentIncident, handleIncidents } from './operations/su-kien.js';
import { handlePublicNotices } from './operations/public-notices.js';
import { handleMapFeatures } from './maps/map-features.js';
import { handlePresence } from './maps/map-presence.js';
import { preliminaryReport } from './operations/reports.js';
import { handleDirectory } from './operations/danh-muc.js';
import { completeCitizenReport, handleCitizenStatus } from './operations/citizen-status.js';
const files = new Map([
  ['/validation.js',['core/validation.js','text/javascript; charset=utf-8']],
  ['/core.js', ['core/core.js', 'text/javascript; charset=utf-8']],
  ['/bootstrap.js', ['bootstrap.js', 'text/javascript; charset=utf-8']],
  ['/data-exchange.js', ['data/data-exchange.js', 'text/javascript; charset=utf-8']],
  ['/view-data.js', ['core/view-data.js', 'text/javascript; charset=utf-8']],
  ['/reports.js', ['features/reports.js', 'text/javascript; charset=utf-8']],
  ['/map-location.js', ['maps/map-location.js', 'text/javascript; charset=utf-8']],
  ['/logistics.js',['features/logistics.js','text/javascript; charset=utf-8']],
  ['/priority.js',['features/priority.js','text/javascript; charset=utf-8']],
  ['/outbox.js',['data/outbox.js','text/javascript; charset=utf-8']],
  ['/field.js',['features/field.js','text/javascript; charset=utf-8']],
  ['/csv-import.js', ['data/csv-import.js', 'text/javascript; charset=utf-8']],
  ['/map-editor.js', ['maps/map-editor.js', 'text/javascript; charset=utf-8']],
  ['/situation.js', ['features/situation.js', 'text/javascript; charset=utf-8']],
  ['/login-ui.js', ['features/login-ui.js', 'text/javascript; charset=utf-8']],
  ['/workspaces.js', ['features/workspaces.js', 'text/javascript; charset=utf-8']],
  ['/public-directory.js', ['features/public-directory.js', 'text/javascript; charset=utf-8']],
  ['/navigation.js', ['core/navigation.js', 'text/javascript; charset=utf-8']],
  ['/sw.js', ['sw.js', 'text/javascript; charset=utf-8']],
  ['/offline.js', ['data/offline.js', 'text/javascript; charset=utf-8']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json']],
  ['/icon-192.png', ['assets/icon-192.png', 'image/png']],
  ['/icon-512.png', ['assets/icon-512.png', 'image/png']],
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/clusters.js',['../node_modules/leaflet.markercluster/dist/leaflet.markercluster-global.js','text/javascript']],
  ['/clusters.css',['../node_modules/leaflet.markercluster/dist/MarkerCluster.Default.css','text/css']],
  ['/leaflet.js', ['../node_modules/leaflet/dist/leaflet.js', 'text/javascript; charset=utf-8']],
  ['/leaflet.css', ['../node_modules/leaflet/dist/leaflet.css', 'text/css; charset=utf-8']],
  ['/background.jpg',['assets/background.jpg','image/jpeg']],
  ['/ui.js',['core/ui.js','text/javascript; charset=utf-8']],
  ['/style.css', ['assets/style.css', 'text/css; charset=utf-8']],
  ['/operations.js', ['features/operations.js', 'text/javascript; charset=utf-8']],
  ['/workflows.js', ['features/workflows.js', 'text/javascript; charset=utf-8']],
  ['/app.js', ['core/app.js', 'text/javascript; charset=utf-8']]
]);
// Keep previous public URLs for cached clients. New modules use their physical paths.
for (const [file, type] of [...files.values()]) {
  if (file.includes('/') && !file.startsWith('../')) files.set('/'+file, [file,type]);
}
const queries = new Map([
  ['/api/danh-sach-can-bo', `SELECT s.id,s.login_phone AS phone,r.code AS role_code,s.active,u.enabled,u.id AS user_id,(u.password_hash IS NOT NULL) AS has_pin,u.access_group,u.last_login_at,CASE WHEN u.access_group='command' THEN u.username ELSE s.login_phone END AS login,s.name, r.name AS role_name,a.name AS area,a.code AS area_code
    FROM staff s JOIN staff_work_roles sr ON sr.staff_id = s.id
    JOIN work_roles r ON r.code = sr.role_code
    LEFT JOIN users u ON u.staff_id=s.id
    LEFT JOIN staff_assignments sa ON sa.staff_id=s.id AND sa.role=r.code AND sa.ends_at IS NULL
    LEFT JOIN areas a ON a.id=sa.area_id
    WHERE s.is_example=false ORDER BY s.active DESC,(r.code='CHI_HUY_TRUONG') DESC,(r.code='CHI_HUY_PHO') DESC,(r.code='THU_KY') DESC,a.code NULLS FIRST, r.code='CHI_HUY_TRUONG' DESC,r.code='CHI_HUY_PHO' DESC,r.code='THU_KY' DESC,r.code='TO_TRUONG' DESC,s.name`],
  ['/api/to-dan-pho', 'SELECT code, name FROM areas WHERE is_example=false ORDER BY code'],
  ['/api/diem-so-tan', 'SELECT code, name, address, capacity,latitude,longitude,assumptions,approach,photo FROM sites WHERE is_example=false ORDER BY code']
]);
function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("X-Frame-Options","DENY");
  if(path.startsWith("/api/"))res.setHeader("Cache-Control","no-store");
  monitor(res,path);
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; frame-src https://www.google.com/maps https://www.google.com/maps/ https://maps.google.com/maps; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; connect-src 'self' https://api.open-meteo.com; worker-src 'self' blob:");
  if(process.env.APP_PUBLIC_URL?.startsWith('https://'))res.setHeader('Strict-Transport-Security','max-age=31536000');
  if(path==='/healthz'&&req.method==='GET'){
    res.setHeader('Cache-Control','no-store');
    try{await pool.query({text:'SELECT 1',query_timeout:3000});return json(res,200,{ok:true});}
    catch{return json(res,503,{ok:false});}
  }
  if(preview){
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    try{if(await demoGate(req,res,path,preview))return;}
    catch{return json(res,500,{message:'Không thể mở bản thử.'});}
  }
  if(path==='/api/branding'&&req.method==='GET'){
    const {UNIT_NAME,UNIT_LOGO,UNIT_COLOR}=process.env;
    return json(res,200,{unit:UNIT_NAME,logo:UNIT_LOGO?.startsWith('https://')?UNIT_LOGO:null,
      color:/^#[a-f0-9]{6}$/i.test(UNIT_COLOR)?UNIT_COLOR:null,
      demoPin});
  }
  audit(req,res,path);
  try {
    {
      const origin = req.headers.origin;
      if (origin) {
        let expected;
        try { expected = new URL(process.env.APP_PUBLIC_URL||'http://' + req.headers.host).origin; } catch {}
        if (!expected || origin !== expected) return json(res, 403, { message:'Nguồn gửi yêu cầu không được phép.' });
      }
      const emptyLogout = path === '/api/admin/logout' && req.method === 'POST'
        && !req.headers['transfer-encoding'] && (req.headers['content-length'] ?? '0') === '0';
      if (!emptyLogout && path.startsWith('/api/') && !['GET','HEAD','OPTIONS'].includes(req.method) && (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json')
        return json(res, 415, { message:'API yêu cầu Content-Type application/json.' });
    }
    if(req.method!=='GET')watchChanges(req,res,path);
    if (path.startsWith('/api/') && await adminGate(req,path,json,res) !== false) return;
    if(req.method==='GET'&&watchChanges(req,res,path))return;
    if(path==='/api/diem-danh')return await scanSite(req,json,res);
    if(path==='/api/tu-cuu-ho')return await stock(req,json,res);
    if(['/api/visit','/api/tra-cuu','/api/push','/api/nhat-ky','/api/xuat-csv','/api/da-doc'].includes(path))return await priority(req,path,json,res);
    if(['/api/nguy-co','/api/duyet','/api/nhan-tin','/api/kho'].includes(path))return await field(req,path,json,res);
    if (path==='/api/tinh-hinh' && req.method==='GET'){
      const incident=await currentIncident();
      const rows=incident?(await pool.query(`SELECT r.id,r.urgent,r.status,r.people_count,
        (r.status='can_ho_tro' AND r.accepted_at IS NULL AND r.completed_at IS NULL AND
         now()>=coalesce(r.updated_at,r.created_at)+CASE WHEN r.urgent THEN interval '1 minute' ELSE interval '3 minutes' END) AS overdue,r.completed_at, (SELECT id FROM sos_reports WHERE citizen_report_id=r.id) AS ticket_id,r.latitude,r.longitude,
        EXISTS(SELECT FROM report_reads WHERE report_id=r.id AND user_id=$4) AS seen,r.updated_at,r.landmark,r.details,r.accepted_at,r.created_at,a.name AS area FROM citizen_status_reports r
        LEFT JOIN areas a ON a.id=r.area_id WHERE r.incident_id=$1 AND ($2::boolean OR r.area_id=$3)
        ORDER BY r.urgent DESC,r.created_at DESC`,[incident.id,req.user.access_group==='command',req.user.area_id,req.user.id])).rows:[];
      return json(res,200,{incident,rows});
    }
    if (path === '/api/bao-cao/su-kien' && req.method === 'GET') {
      const result = await pool.query("SELECT id,name,status,starts_at FROM incidents WHERE mode='thuc' ORDER BY starts_at DESC LIMIT 100");
      return json(res, 200, { data:result.rows });
    }
    if (path === '/api/bao-cao/so-bo' && req.method === 'GET') {
      const id = new URL(req.url, 'http://localhost').searchParams.get('incident');
      if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
        return json(res, 400, { message:'Chọn sự kiện cần tổng hợp.' });
      return await preliminaryReport(id, json, res);
    }
    if (path.startsWith('/api/vi-tri-chia-se')) {
      const handled = await handlePresence(req, path, json, res);
      if (handled !== false) return;
    }
    if (path.startsWith('/api/ban-do')) {
      const handled = await handleMapFeatures(req, path, json, res);
      if (handled !== false) return;
    }
    if (path === '/api/cong-dan/trang-thai') {
      const handled = await handleCitizenStatus(req,path,json,res);
      if (handled !== false) return;
    }
    if (path === '/api/thong-bao-cong-khai') {
      const handled = await handlePublicNotices(req, json, res);
      if (handled !== false) return;
    }
    if (path.startsWith('/api/danh-muc/')) {
      const handled=await handleDirectory(req,path,json,res);
      if(handled!==false)return;
    }
    if (path.startsWith('/api/su-kien/')) {
      const handled = await handleIncidents(req,path,json,res);
      if (handled !== false) return;
    }
    if (path.startsWith('/api/dieu-hanh/')) {
      const incident = await currentIncident();
      req.incidentId = incident?.id || null;
      if (req.method === 'POST' && !path.startsWith('/api/dieu-hanh/can-bo') && !/^\/api\/dieu-hanh\/diem\/[\w-]+\/qr$/.test(path) &&
          (!incident || req.headers['x-incident-id'] !== incident.id))
        throw new IncidentConflict();
    }
    const completion = path.match(/^\/api\/dieu-hanh\/trang-thai\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i);
    if (completion && req.method === 'POST') return await completeCitizenReport(req,completion[1],json,res);
    if (path.startsWith('/api/dieu-hanh/diem') || path.startsWith('/api/dieu-hanh/thong-bao')) {
      const handled = await handleSites(req, path, json, res);
      if (handled !== false) return;
    }
    if (path.startsWith('/api/dieu-hanh/can-bo')) {
      const handled = await handleStaff(req, path, json, res);
      if (handled !== false) return;
    }
    if (path === '/api/dieu-hanh/chi-so' && req.method === 'GET') {
      const r = await pool.query(`SELECT
        (SELECT count(*)::int FROM sos_reports WHERE incident_id=$1 AND status <> 'da_ket_thuc') AS sos,
        (SELECT count(*)::int FROM orders WHERE incident_id=$1 AND status='da_phat') AS orders,
        (SELECT COALESCE(sum(CASE WHEN direction='den' THEN count ELSE -count END),0)::int FROM shelter_visits WHERE qr_hash IS NULL AND incident_id=$1) AS people,
        (SELECT count(*)::int FROM notifications WHERE incident_id=$1 AND status='moi') AS notifications`,[req.incidentId]);
      return json(res,200,{data:r.rows[0]});
    }
    if (path.startsWith('/api/dieu-hanh/lenh')) {
      const handled = await handleOrders(req, path, json, res);
      if (handled !== false) return;
    }
    if (path.startsWith('/api/dieu-hanh/')) {
      const handled = await handleRescue(req, path, json, res);
      if (handled !== false) return;
    }
    if (req.method !== 'GET') return json(res, 405, { message: 'Phương thức chưa hỗ trợ.' });
    if (files.has(path)) {
      const [name, type] = files.get(path);
      let asset=assets.get(name);
      if(!asset){
        const raw=await readFile(new URL(name.startsWith('../') ? '../../' + name.slice(3) : '../../frontend/' + name, import.meta.url));
        const zipped=raw.length>1024&&/text|javascript|json|svg/.test(type)?await compress(raw):null;
        asset={raw,zipped,etag:'W/"'+createHash('sha256').update(raw).digest('hex')+'"'};
        if(process.env.NODE_ENV==='production')assets.set(name,asset);
      }
      if(!preview){
        res.setHeader('Cache-Control',type.startsWith('image/')?'public, max-age=3600':'no-cache');
        res.setHeader('ETag',asset.etag);
        if(req.headers['if-none-match']===asset.etag){res.writeHead(304);return res.end();}
      }
      res.setHeader('Vary','Accept-Encoding');
      const zipped=asset.zipped&&req.headers['accept-encoding']?.split(',').some(v=>v.trim()==='gzip');
      if(zipped)res.setHeader('Content-Encoding','gzip');
      res.writeHead(200, { 'Content-Type': type });
      return res.end(zipped?asset.zipped:asset.raw);
    }
    if (path === '/api/tong-quan') {
      const [counts, areas, sites, cabinets] = await Promise.all([
        pool.query(`SELECT (SELECT count(*)::int FROM areas WHERE is_example=false) AS areas,
          (SELECT count(*)::int FROM sites WHERE is_example=false) AS sites,
          (SELECT count(*)::int FROM cabinets) AS cabinets`),
        pool.query('SELECT a.id,a.code,a.name,a.boundary,f.id AS marker_id,f.geometry AS marker FROM areas a LEFT JOIN map_features f ON f.demo_area_id=a.id WHERE NOT a.is_example ORDER BY a.code'),
        pool.query('SELECT id, code, name, address, capacity, latitude, longitude,assumptions,approach,photo FROM sites WHERE is_example=false ORDER BY code'),
        pool.query('SELECT id,code,name,route,latitude,longitude,life_jackets,buoys FROM cabinet_directory ORDER BY name')
      ]);
      return json(res, 200, { counts: counts.rows[0], areas: areas.rows,
        sites: sites.rows, cabinets: cabinets.rows, updatedAt: new Date().toISOString() });
    }
    if (queries.has(path)) {
      const result = await pool.query(queries.get(path));
      return json(res, 200, { data: result.rows });
    }
    return json(res, 404, { message: 'Không tìm thấy trang.' });
  } catch (error) {
    if (error instanceof HttpError || error instanceof IncidentConflict) return json(res, error.status, { message: error.message });
    if (['ECONNREFUSED','ETIMEDOUT','57P01','08006','08001'].includes(error.code))
      return json(res, 503, { message: 'Dịch vụ dữ liệu tạm thời chưa sẵn sàng.' });
    console.error(error.message);
    return json(res, 500, { message: 'Chưa xử lý được yêu cầu. Vui lòng thử lại.' });
  }
});
if(process.env.NODE_ENV==='production'){
  const {rows}=await pool.query(`SELECT current_database() ~* '_(demo|test)$'
    OR EXISTS(SELECT FROM staff WHERE demo_key IS NOT NULL)
    OR EXISTS(SELECT FROM sites WHERE code LIKE 'DEMO-%')
    OR EXISTS(SELECT FROM map_features WHERE marker_origin <> 'catalog') AS demo`);
  if(preview&&!rows[0].demo)throw Error('Bản thử chỉ dùng dữ liệu diễn tập.');
  if(!preview&&rows[0].demo)throw Error('Không dùng cơ sở dữ liệu diễn tập cho vận hành.');
}
// The runtime role must never need DDL privileges.
const schema=await pool.query(`SELECT
  bool_and(coalesce(has_table_privilege(to_regclass(name),'SELECT')
    AND has_table_privilege(to_regclass(name),'INSERT')
    AND has_table_privilege(to_regclass(name),'UPDATE')
    AND has_table_privilege(to_regclass(name),'DELETE'),false))
  AND EXISTS(SELECT FROM information_schema.columns WHERE table_schema='public' AND table_name='sites' AND column_name='qr_enabled')
  AND EXISTS(SELECT FROM information_schema.columns WHERE table_schema='public' AND table_name='citizen_status_reports' AND column_name='urgent')
  AS ready FROM unnest(ARRAY['public.login_limits','public.login_sessions','public.help_jobs']) AS tables(name)`);
if(!schema.rows[0].ready){
  await pool.end();
  throw Error('Kiểm tra migration 033 và quyền đọc, ghi trên login_limits, login_sessions, help_jobs. Dùng tài khoản quản trị riêng để chạy npm run db:migrate.');
}
wakeHelp();
server.listen(Number(process.env.PORT || 3000), preview?'0.0.0.0':'127.0.0.1', () => {
  console.log('Ứng dụng đang chạy tại http://localhost:' + (process.env.PORT || 3000));
});
