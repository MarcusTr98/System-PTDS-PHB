// Invalidate topics only. Data reads are independently authorized by adminGate.
const streams=new Map(),pending=new Set();
let timer;
export function disconnectDevice(device){
  for(const [client,entry] of streams)if(entry.device===device){
    client.end('event: revoked\ndata: logout\n\n');
    streams.delete(client);
  }
}
function topic(path){
  if(/^\/api\/(su-kien|dieu-hanh\/su-kien)/.test(path))return 'incident';
  if(path.startsWith('/api/vi-tri-chia-se'))return 'positions';
  if(/^\/api\/(ban-do|duyet)/.test(path))return 'map';
  if(path==='/api/thong-bao-cong-khai')return 'notices';
  if(/^\/api\/(admin\/(catalog|position)|danh-muc|tu-cuu-ho|dieu-hanh\/can-bo)/.test(path))return 'directory';
  if(/^\/api\/(cong-dan|tra-cuu|nhan-tin|dieu-hanh\/trang-thai)/.test(path))return 'intake';
  if(/^\/api\/(diem-danh|dieu-hanh\/diem)/.test(path))return 'sites';
  if(path.startsWith('/api/dieu-hanh/lenh/'))return 'orders';
  if(/^\/api\/(dieu-hanh|nguy-co|kho|bao-cao|admin\/(users|pin))/.test(path))return 'operations';
}
const shared=new Set(['incident','directory','map','notices']);
export function watchChanges(req,res,path){
  if(['/api/updates','/api/public-updates'].includes(path)&&req.method==='GET'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'});
    res.write('retry: 4000\n\n');
    streams.set(res,{group:req.user?.access_group||'public',device:req.device});
    const heartbeat=setInterval(()=>res.write(': ping\n\n'),15000);
    const expiry=setTimeout(()=>res.end(),60000);
    res.once('close',()=>{
      clearInterval(heartbeat);
      clearTimeout(expiry);
      streams.delete(res);
    });
    return true;
  }
  if(['GET','HEAD','OPTIONS'].includes(req.method))return false;
  const change=topic(path);
  if(!path.startsWith('/api/')||['/api/visit','/api/push','/api/da-doc'].includes(path))return false;
  res.once('finish',()=>{
    if(!streams.size)return;
    pending.add(change&&res.statusCode<300?change:'log');
    if(timer)return;
    timer=setTimeout(()=>{
      timer=null;
      for(const [client,{group}] of streams){
        const allowed=[...pending].filter(t=>group==='command'||shared.has(t)||(group==='staff'&&['sites','orders'].includes(t)));
        if(allowed.length&&!client.writableNeedDrain)client.write('data: refresh '+allowed.join(' ')+'\n\n');
      }
      pending.clear();
    },250);
  });
  return false;
}
