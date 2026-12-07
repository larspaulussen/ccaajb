// Zero-dependency server. Run: ADMIN_TOKEN=secret node server.js
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=__dirname,PORT=process.env.PORT||3000,TOKEN=process.env.ADMIN_TOKEN||'changeme';
const DATA=process.env.DATA_DIR||path.join(ROOT,'data');fs.mkdirSync(DATA,{recursive:true});
const RESP=path.join(DATA,'responses.jsonl'),AI=path.join(DATA,'ai_results.jsonl');
const cfg=f=>JSON.parse(fs.readFileSync(path.join(ROOT,'config',f),'utf8'));
const lines=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)):[];
const send=(res,code,body,type='application/json')=>{res.writeHead(code,{'Content-Type':type});res.end(typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body))};
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const PUB=path.join(ROOT,'public');
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),p=u.pathname;
  const ok=()=>(req.headers['x-admin-token']||u.searchParams.get('token'))===TOKEN;
  try{
    if(p==='/api/config')return send(res,200,{study:cfg('study.json'),jokes:cfg('jokes.json')});
    if(p==='/api/responses'&&req.method==='POST'){
      let b='';req.on('data',c=>{b+=c;if(b.length>1e6)req.destroy()});
      req.on('end',()=>{try{const r=JSON.parse(b);r.id=crypto.randomUUID();r.receivedAt=new Date().toISOString();
        fs.appendFileSync(RESP,JSON.stringify(r)+'\n');send(res,200,{ok:true,id:r.id})}catch(e){send(res,400,{error:'bad json'})}});return}
    if(p==='/api/admin/responses'||p==='/api/admin/ai'){
      if(!ok())return send(res,401,{error:'bad token'});
      return send(res,200,lines(p.endsWith('ai')?AI:RESP))}
    const f=path.normalize(path.join(PUB,p==='/'?'index.html':p));
    if(!f.startsWith(PUB)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return send(res,404,'Not found','text/plain');
    send(res,200,fs.readFileSync(f),MIME[path.extname(f)]||'application/octet-stream');
  }catch(e){send(res,500,{error:String(e)})}
}).listen(PORT,()=>{console.log(`Study:  http://localhost:${PORT}/\nAdmin:  http://localhost:${PORT}/admin.html`);
  if(TOKEN==='changeme')console.warn('WARNING: set ADMIN_TOKEN before deploying.')});
