import {createHash} from 'node:crypto';
import { pool } from '../db/database.js';
export async function preliminaryReport(incident, json, res) {
  if (!incident) return json(res, 409, { message: 'Chưa mở sự kiện điều hành.' });
  const data=await reportSnapshot(incident);
  if(!data.incident)return json(res,404,{message:'Không tìm thấy sự kiện.'});
  return json(res,200,{data});
}
export async function reportSnapshot(incident){
  const db=await pool.connect();
  try {
    await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const event=await db.query("SELECT id,name,status,starts_at,now() AS as_of FROM incidents WHERE id=$1 AND mode='thuc'",[incident]);
    const sites=await db.query(`SELECT s.code,s.name,s.capacity,count(v.id)::int AS visit_events,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END) FILTER (WHERE v.qr_hash IS NOT NULL),0)::int AS qr,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END) FILTER (WHERE v.qr_hash IS NULL),0)::int AS manual,
      COALESCE(sum(v.count) FILTER (WHERE v.qr_hash IS NULL AND v.direction='den'),0)::int AS arrivals,
      COALESCE(sum(v.count) FILTER (WHERE v.qr_hash IS NULL AND v.direction='di'),0)::int AS departures
      FROM sites s LEFT JOIN shelter_visits v ON v.site_id=s.id AND v.incident_id=$1
      WHERE s.is_example=false GROUP BY s.id ORDER BY s.code`, [incident]);
    const reports=await db.query(`SELECT status,count(*)::int AS count,sum(people_count)::int AS people,
      count(*) FILTER(WHERE people_count IS NULL)::int AS missing
      FROM sos_reports WHERE incident_id=$1 GROUP BY status ORDER BY status`,[incident]);
    const citizens=await db.query(`SELECT r.id,r.status,r.people_count,r.completed_at,r.landmark,r.details,
      r.latitude,r.longitude,r.area_id,a.name AS area FROM citizen_status_reports r
      LEFT JOIN areas a ON a.id=r.area_id WHERE r.incident_id=$1 ORDER BY r.created_at DESC,r.id`, [incident]);
    await db.query('COMMIT');
    const {as_of,...incidentRow}=event.rows[0]||{};
    const data={incident:as_of?incidentRow:null,sites:sites.rows,reports:reports.rows,
      citizens:citizens.rows,areas:byArea(citizens.rows)};
    const revision=createHash('sha256').update(JSON.stringify(data)).digest('hex');
    return {...data,updatedAt:as_of,revision};
  } catch(error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {db.release();}
}

function byArea(rows){
  const groups=new Map();
  for(const r of rows){
    const group=groups.get(r.area_id)??{name:r.area||'Chưa xác định',tickets:0,waiting:0,done:0,safe:0,noLocation:0};
    group.tickets++;
    if(r.latitude==null||r.longitude==null)group.noLocation++;
    group[r.completed_at?'done':r.status==='an_toan'?'safe':'waiting']+=r.people_count;
    groups.set(r.area_id,group);
  }
  return [...groups.values()].sort((a,b)=>b.waiting-a.waiting||a.name.localeCompare(b.name,'vi'));
}
