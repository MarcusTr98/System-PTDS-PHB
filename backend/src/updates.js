// Broadcast invalidation only. Every data read still goes through adminGate.
const listeners=new Set();
let timer;
export function watchChanges(req,res,path){
  if(path==='/api/updates'&&req.method==='GET'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'});
    res.write('retry: 5000\n\n');
    listeners.add(res);
    const heartbeat=setInterval(()=>res.write(': ping\n\n'),15000);
    // Force periodic reauthorization even for an idle tab.
    const expiry=setTimeout(()=>res.end(),60000);
    res.once('close',()=>{
      clearInterval(heartbeat);
      clearTimeout(expiry);
      listeners.delete(res);
    });
    return true;
  }
  if(['GET','HEAD','OPTIONS'].includes(req.method)||!/^\/api\/(cong-dan|tra-cuu|nhan-tin|su-kien|dieu-hanh|diem-danh|admin\/catalog|danh-muc)(\/|$)/.test(path))return false;
  res.once('finish',()=>{
    if(!listeners.size||res.statusCode>=300||timer)return;
    timer=setTimeout(()=>{
      timer=null;
      for(const client of listeners)if(!client.writableNeedDrain)client.write('data: refresh\n\n');
    },250);
  });
  return false;
}
