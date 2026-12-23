import { readJson } from '../shared/http-errors.js';
import { pool } from '../db/database.js';
export async function handleDirectory(req,path,json,res) {
  if (path === '/api/danh-muc/vai-tro' && req.method === 'GET') {
    const result = await pool.query('SELECT code,name,description FROM work_roles ORDER BY name');
    return json(res, 200, { data:result.rows });
  }
  if (!['/api/danh-muc/diem','/api/danh-muc/doi'].includes(path)) return false;
  const sites=path.endsWith('/diem');
  if (req.method==='GET') {
    const r=await pool.query(sites
      ? 'SELECT code,name,address,capacity FROM sites WHERE is_example=false ORDER BY code'
      : 'SELECT id,name FROM teams WHERE is_example=false ORDER BY name');
    return json(res,200,{data:r.rows});
  }
  if (req.method!=='POST') return false;
  const b = await readJson(req, 4000);
  if(typeof b.name!=='string'||!b.name.trim()||b.name.length>200)
    return json(res,400,{message:'Nhập tên danh mục.'});
  let id;
  if(sites){
    if(typeof b.code!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(b.code)||
      (b.address!=null&&(typeof b.address!=='string'||b.address.length>300))||
      (b.capacity!=null&&(!Number.isInteger(b.capacity)||b.capacity<1||b.capacity>2147483647))||
      (b.latitude!=null&&(!Number.isFinite(b.latitude)||Math.abs(b.latitude)>90))||
      (b.longitude!=null&&(!Number.isFinite(b.longitude)||Math.abs(b.longitude)>180))||
      ((b.latitude==null)!==(b.longitude==null)))
      return json(res,400,{message:'Kiểm tra mã, sức chứa và cặp tọa độ.'});
    const r=await pool.query(`INSERT INTO sites(code,name,address,capacity,latitude,longitude)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(code) DO NOTHING RETURNING id`,
      [b.code,b.name.trim(),b.address||null,b.capacity??null,b.latitude??null,b.longitude??null]);
    if(!r.rowCount)return json(res,409,{message:'Mã điểm đã tồn tại.'});
    id=r.rows[0].id;
  }else id=(await pool.query('INSERT INTO teams(name,availability) VALUES($1,\'san_sang\') RETURNING id',[b.name.trim()])).rows[0].id;
  req.auditTarget=(b.source==='csv'?'Nhập CSV · ':'')+(sites?'Điểm sơ tán':'Đội hỗ trợ')+' · '+b.name.trim()+' · '+id;
  return json(res,200,{message:'Đã thêm danh mục.'});
}
