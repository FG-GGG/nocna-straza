// Noćna straža – poslužitelj: statične datoteke + WebSocket "room" relay.
const http=require('http'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,MAXP=12,MAXMSG=262144;
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.json':'application/json'};
const zlib=require('zlib'),crypto=require('crypto');
const FILES=['/index.html','/multi.js','/geo-zagreb-centar.js','/imagery-zagreb-centar.js','/imagery-zagreb-centar.jpg'];
// datoteke se komprimiraju jednom (brotli + gzip) i drže u memoriji; ETag omogućuje 304 pri ponovnom učitavanju
const cache=new Map();
function load(u,mt){const c=cache.get(u);if(c&&c.mt===mt)return c.p;
  const p=new Promise((ok,no)=>fs.readFile(path.join(__dirname,u),(e,b)=>{if(e)return no(e);
    const etag='"'+crypto.createHash('md5').update(b).digest('hex').slice(0,16)+'"';
    if(!/\.(html|js|json|css)$/.test(u))return ok({raw:b,etag});
    zlib.brotliCompress(b,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:9,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:b.length}},(e1,br)=>{
      zlib.gzip(b,{level:9},(e2,gz)=>ok({raw:b,br:e1?null:br,gz:e2?null:gz,etag}));});}));
  cache.set(u,{mt,p});p.catch(()=>cache.delete(u));return p;}
const srv=http.createServer((req,res)=>{
  let u=decodeURIComponent((req.url||'/').split('?')[0]);if(u==='/')u='/index.html';
  if(u==='/healthz'){res.end('ok');return;}
  if(!FILES.includes(u)){res.statusCode=404;res.end('not found');return;}
  fs.stat(path.join(__dirname,u),(e0,st)=>{if(e0){res.statusCode=404;res.end('not found');return;}
    load(u,st.mtimeMs).then(f=>{
      res.setHeader('Content-Type',MIME[path.extname(u)]||'application/octet-stream');res.setHeader('Cache-Control','no-cache');res.setHeader('ETag',f.etag);res.setHeader('Vary','Accept-Encoding');
      if(req.headers['if-none-match']===f.etag){res.statusCode=304;res.end();return;}
      const ae=req.headers['accept-encoding']||'';let body=f.raw;
      if(f.br&&/\bbr\b/.test(ae)){body=f.br;res.setHeader('Content-Encoding','br');}else if(f.gz&&/\bgzip\b/.test(ae)){body=f.gz;res.setHeader('Content-Encoding','gzip');}
      res.setHeader('Content-Length',body.length);res.end(body);
    }).catch(()=>{res.statusCode=404;res.end('not found');});});
});
const wss=new WebSocketServer({server:srv,maxPayload:MAXMSG,perMessageDeflate:false});
const groups=new Map(); // name -> Map(peer -> {ws,presence})
const send=(ws,o)=>{if(ws.readyState===1)ws.send(typeof o==='string'?o:JSON.stringify(o));};
const okName=n=>typeof n==='string'&&/^[a-z0-9-]{1,24}$/.test(n);
function leave(ws,g){const m=groups.get(g);if(!m||!ws.groups.has(g))return;ws.groups.delete(g);m.delete(ws.id);
  for(const [,v] of m)send(v.ws,{t:'left',g,peer:ws.id});if(!m.size)groups.delete(g);}
wss.on('connection',ws=>{
  ws.id=Math.random().toString(36).slice(2,10);ws.groups=new Set();ws.alive=true;ws.n=0;ws.t0=Date.now();
  send(ws,{t:'hello',peer:ws.id});
  ws.on('pong',()=>{ws.alive=true;});
  ws.on('message',raw=>{
    const now=Date.now();if(now-ws.t0>1000){ws.t0=now;ws.n=0;}if(++ws.n>400){ws.close();return;}
    let m;try{m=JSON.parse(raw);}catch(e){return;}
    if(!m||!okName(m.g))return;
    if(m.t==='join'){
      let G=groups.get(m.g);if(!G){G=new Map();groups.set(m.g,G);}
      if(!G.has(ws.id)){
        if(m.g!=='lobby'&&G.size>=MAXP){send(ws,{t:'full',g:m.g});return;}
        G.set(ws.id,{ws,presence:{}});ws.groups.add(m.g);
        for(const [id,v] of G)if(id!==ws.id)send(v.ws,{t:'joined',g:m.g,peer:ws.id});
      }
      send(ws,{t:'snap',g:m.g,list:[...G].map(([id,v])=>({peer:id,presence:v.presence}))});
    }else if(m.t==='leave')leave(ws,m.g);
    else{
      const G=groups.get(m.g);if(!G||!G.has(ws.id))return;
      if(m.t==='pres'){G.get(ws.id).presence=m.p;const out=JSON.stringify({t:'pres',g:m.g,peer:ws.id,p:m.p});for(const [id,v] of G)if(id!==ws.id)send(v.ws,out);}
      else if(m.t==='emit'&&typeof m.topic==='string'&&m.topic.length<24){const out=JSON.stringify({t:'msg',g:m.g,peer:ws.id,topic:m.topic,data:m.data});for(const [id,v] of G)if(id!==ws.id)send(v.ws,out);}
    }
  });
  ws.on('close',()=>{for(const g of [...ws.groups])leave(ws,g);});
  ws.on('error',()=>{});
});
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue;}ws.alive=false;try{ws.ping();}catch(e){}}},20000);
FILES.forEach(u=>fs.stat(path.join(__dirname,u),(e,st)=>{if(!e)load(u,st.mtimeMs).catch(()=>{});}));
srv.listen(PORT,()=>console.log('Noćna straža na portu '+PORT));
