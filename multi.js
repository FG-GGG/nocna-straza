// Zamjena za Claude "room" API preko WebSocketa (koristi se samo izvan Claudea).
(function(){
 if(window.claude&&window.claude.use)return;
 const url=(location.protocol==='https:'?'wss://':'ws://')+location.host;
 let ws=null,myId=null,up=false,conn=[],lobbyClosed=[];const groups=new Map(),queue=[];
 const safe=(f,...a)=>{try{f(...a)}catch(e){console.error(e)}};
 const raw=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));};
 const whenUp=f=>{if(up)f();else queue.push(f);};
 function connect(){
  ws=new WebSocket(url);
  ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data);}catch(e){return;}
   if(m.t==='hello'){myId=m.peer;up=true;conn.forEach(f=>safe(f,true));for(const g of groups.values())g._rejoin();for(const q of queue.splice(0))q();return;}
   const g=groups.get(m.g);if(g)g._in(m);};
  ws.onclose=()=>{if(up){up=false;conn.forEach(f=>safe(f,false));}setTimeout(connect,1500);};
  ws.onerror=()=>{};
 }
 function mkGroup(name,joinedNow){
  const peers=new Map(),subs=new Map(),peerCbs=new Set();let mine={},joined=!!joinedNow,pendRes=null,pendRej=null,sch=false;
  const fire=()=>{if(sch)return;sch=true;setTimeout(()=>{sch=false;for(const f of peerCbs)safe(f);},0);};
  const g={
   _rejoin(){if(!joined)return;raw({t:'join',g:name});if(Object.keys(mine).length)raw({t:'pres',g:name,p:mine});},
   _in(m){
    if(m.t==='snap'){peers.clear();for(const x of m.list)peers.set(x.peer,x.presence||{});peers.set(myId,mine);fire();if(pendRes){pendRes(g);pendRes=null;pendRej=null;}}
    else if(m.t==='joined'){peers.set(m.peer,{});fire();}
    else if(m.t==='left'){peers.delete(m.peer);fire();}
    else if(m.t==='pres'){peers.set(m.peer,m.p||{});fire();}
    else if(m.t==='full'){if(pendRej){pendRej(new Error('full'));pendRes=null;pendRej=null;}}
    else if(m.t==='msg'){const a=subs.get(m.topic);if(a)for(const f of [...a])safe(f,{data:m.data,peer:m.peer,sameTab:false});}
   },
   _join(){return new Promise((res,rej)=>{pendRes=res;pendRej=rej;joined=true;whenUp(()=>raw({t:'join',g:name}));
     setTimeout(()=>{if(pendRej){pendRej(new Error('timeout'));pendRes=null;pendRej=null;}},8000);});},
   presence(p){mine=p;if(myId)peers.set(myId,mine);if(joined)whenUp(()=>raw({t:'pres',g:name,p}));return Promise.resolve();},
   peers(){const out=[];for(const [id,p] of peers)out.push({peer:id,sameTab:id===myId,presence:p});return out;},
   on(topic,fn){let a=subs.get(topic);if(!a){a=new Set();subs.set(topic,a);}a.add(fn);return()=>a.delete(fn);},
   emit(topic,data){if(joined)whenUp(()=>raw({t:'emit',g:name,topic,data}));return Promise.resolve();},
   onPeers(fn,errFn){peerCbs.add(fn);if(errFn&&name==='lobby')lobbyClosed.push(errFn);return()=>peerCbs.delete(fn);},
   onConnection(fn){conn.push(fn);if(up)safe(fn,true);return()=>{conn=conn.filter(x=>x!==fn);};},
   leave(){if(name!=='lobby'){joined=false;raw({t:'leave',g:name});groups.delete(name);peers.clear();}return Promise.resolve();}
  };
  return g;
 }
 const lobby=mkGroup('lobby',true);groups.set('lobby',lobby);
 lobby.join=function(name){
  name=String(name).toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,24);
  if(!name||name==='lobby')return Promise.reject(new Error('bad'));
  let g=groups.get(name);if(!g){g=mkGroup(name,false);groups.set(name,g);}
  return g._join();
 };
 window.claude={use:async n=>{if(n!=='room')return null;if(!ws)connect();return lobby;}};
})();
