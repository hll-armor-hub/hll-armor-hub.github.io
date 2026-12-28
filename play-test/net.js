// Armor Hub multiplayer, first version: up to 4 friends as tanks on one side, against the AI (or two sides with NET.versus).
// The host's browser runs the match. A friend's browser sends its controls, drives its own tank at once (prediction) and shows everyone else
// a moment in the past (interpolation). The host rewinds targets by that same moment when it checks a friend's shell, so what you aim at is what you hit.
// Loads last, after resume.js, and wraps functions on AH; no other file knows about it.
//
// TRUST: whatever arrives from another player is treated as hostile. Controls are fixed-size numbers, never text or code. Everything has a size
// and a rate limit, names are cut to plain letters, and text only reaches the page through textContent. The host decides all damage.
(function(A){
if(A.HEADLESS)return;
const T=THREE,TP=A.Tank.prototype,upd=TP.update,N=A.NET={mode:null,max:4,versus:false,name:'Player',peers:[],lab:null,stats:{},url:window.AH_INVITE_URL||''};
const HZ=20,INFEVERY=2,SEND=1/30,WIN=64,LAG_MAX=0.3,CREDIT=0.25,HIST=0.6,PI2=Math.PI*2;
const TYPES=['AP','HE','WP','ROCKET'],ZONES=['hull','turret','engine','track'],FACES=['front','left','right','rear'],WHY=['held every point','time ran out'],OWN=[null,'US','GER'];
const KINDS=['HE hit','HE burst, no damage','track hit','penetration','ricochet (angle)','no pen'];
const now=()=>performance.now()/1000,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=A.clamp,fin=(...v)=>v.every(x=>typeof x==='number'&&isFinite(x));
const cleanName=s=>(String(s==null?'':s).replace(/[^A-Za-z0-9 _-]/g,'').replace(/\s+/g,' ').trim().slice(0,16))||'Player';
const q16=a=>Math.round((((a%PI2)+PI2)%PI2)/PI2*65536)&65535,u16=v=>v/65536*PI2;
const other=t=>t==='US'?'GER':'US';

// ---- the same map for everyone: the map builder's dice are seeded, and both sides compare the result ----
// (A.rand only: three.js uses Math.random for its own ids, and how many it needs depends on what an earlier match left in memory)
const build0=A.buildMap;A.buildMap=function(){const seed=A.mapSeed=(N.seed!=null?N.seed:(Math.random()*4294967296))>>>0;let s=seed||1;const r0=A.rand;
 A.srand(1);A.rand=(a,b)=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return a+((t^t>>>14)>>>0)/4294967296*(b-a)};
 try{return build0.apply(this,arguments)}finally{A.rand=r0;A.solids.forEach((o,i)=>{o.nid=i;o.hp0=o.hp});N.solids=A.solids.slice()}};
const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return h>>>0};
const mapHash=()=>hash(N.solids.map(o=>[o.x,o.z,o.hy].map(v=>Math.round(v*20)).join()).join(';'));
const rules=()=>hash(JSON.stringify([window.VEH,window.PH,1])); // both must run the same version of the game

// ---- connection ----
// limiter: n messages a second with a burst of b; false when over it
const bucket=(n,b)=>{let k=b,t=now();return()=>{const x=now();k=Math.min(b,k+(x-t)*n);t=x;if(k<1)return false;k--;return true}};
// test bench: delay (one way, ms), jitter and loss, applied to what arrives. Reliable messages stay in order
function lagged(fn,reliable){let last=0;return d=>{const L=N.lab;if(!L)return fn(d);if(!reliable&&Math.random()<L.loss)return;
 let at=now()*1000+L.d+Math.random()*L.j;if(reliable){if(Math.random()<L.loss)at+=L.d*2+50;at=last=Math.max(at,last)}setTimeout(()=>fn(d),at-now()*1000)}}
function connect(path,on){return new Promise((ok,bad)=>{const w=new WebSocket(N.url.replace(/^http/,'ws')+path);let first=true;
 w.onmessage=e=>{let m;try{if(typeof e.data!=='string'||e.data.length>20000)return;m=JSON.parse(e.data)}catch(x){return}if(!m||typeof m!=='object')return;if(first){first=false;ok({w,m})}else on(m)};
 w.onclose=()=>{if(first){first=false;bad(new Error(path==='/host'?'Could not get a code right now. Try again in a few minutes.':'no match with that code'))}else on({t:'closed'})}})}
const say=(w,o)=>{if(w&&w.readyState===1)w.send(JSON.stringify(o))};
function peerConn(ice,send){const pc=new RTCPeerConnection({iceServers:Array.isArray(ice)?ice:[],iceTransportPolicy:N.relayOnly?'relay':'all'});
 pc.onicecandidate=e=>{if(e.candidate&&e.candidate.candidate)send({candidate:e.candidate.candidate,sdpMid:e.candidate.sdpMid,sdpMLineIndex:e.candidate.sdpMLineIndex})};
 const wait=[];pc.sig=async s=>{try{if(s.sdp){await pc.setRemoteDescription({type:s.type,sdp:s.sdp});if(s.type==='offer'){await pc.setLocalDescription();send({type:pc.localDescription.type,sdp:pc.localDescription.sdp})}for(const c of wait.splice(0))await pc.addIceCandidate(c)}
  else if(pc.remoteDescription)await pc.addIceCandidate(s);else if(wait.length<40)wait.push(s)}catch(e){console.warn('net signal',e.message)}};return pc}
const UNREL={ordered:false,maxRetransmits:0,negotiated:true,id:1},REL={ordered:true,negotiated:true,id:2};
function put(c,data){if(!c||c.readyState!=='open')return;if(c.id===1&&c.bufferedAmount>60000)return; // a slow line drops old states instead of queueing them
 c.send(data);const s=N.stats;s.out=(s.out||0)+(data.byteLength||data.length);s.msgs=(s.msgs||0)+1}

// ================= HOST =================
N.host=async function(){if(!A.isRunning()||A.range||A.era==='vn'||A.player.foot)throw new Error('start a WWII match in a tank first');N.leave();N.mode='host';N.gen=1;N.ev=[];N.tickT=0;N.tickN=0;N.nid=1;N.changed=new Set();N.M=A.M;
 for(const t of A.tanks)fresh(t);
 try{const{w,m}=await connect('/host',hostSig);if(m.t!=='code')throw new Error('no code');N.ws=w;N.ice=m.ice;N.code=m.code}catch(e){N.leave();throw e}ui();return N.code};
function hostSig(m){if(N.mode!=='host')return;if(m.t==='stale'){N.code=null;ui();return}if(m.t==='closed'){N.code=null;N.ws=null;ui();return} // friends already in the match stay
 const p=N.peers.find(q=>q.id===m.id);
 if(m.t==='knock'){if(!Number.isInteger(m.id)||N.peers.length>=N.max-1){say(N.ws,{t:'no',id:m.id});return}addPeer(m.id)}
 else if(m.t==='sig'&&p&&m.s)p.pc.sig(m.s)}
function addPeer(id){const p={id,name:'Player',q:[],seq:0,credit:0,starve:0,lag:0.15,pts:0,bad:0,ready:false,uOk:bucket(60,30),rOk:bucket(4,10),t0:now(),inBytes:0};N.peers.push(p);
 p.pc=peerConn(N.ice,s=>say(N.ws,{t:'sig',id,s}));p.u=p.pc.createDataChannel('u',UNREL);p.r=p.pc.createDataChannel('r',REL);p.u.binaryType='arraybuffer';
 const guard=(ok,f)=>e=>{if(!ok()||p.dead){strike(p);return}p.inBytes+=e.data.byteLength||e.data.length||0;try{f(p,e.data)}catch(x){strike(p)}};
 const iu=lagged(guard(p.uOk,onInput)),ir=lagged(guard(p.rOk,onAsk),true);p.u.onmessage=iu;p.r.onmessage=ir;
 p.r.onclose=()=>dropPeer(p);p.pc.onconnectionstatechange=()=>{if(/failed|closed/.test(p.pc.connectionState))dropPeer(p)};
 setTimeout(()=>{if(!p.ready)dropPeer(p)},90000);
 p.pc.setLocalDescription().then(()=>say(N.ws,{t:'sig',id,s:{type:'offer',sdp:p.pc.localDescription.sdp}}))}
function strike(p){if(++p.bad>40)dropPeer(p)} // a broken or hostile page is dropped
function dropPeer(p){if(p.dead)return;p.dead=true;N.peers=N.peers.filter(q=>q!==p);try{p.pc.close()}catch(e){}
 const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p){t.net=null;delete t.update;t.throttle=t.steer=0;t.mg=false;note(p.name+' left. The AI has their tank.');N.ev.push(['T',...row(p.idx)])}ui()}
N.kick=id=>{const p=N.peers.find(q=>q.id===id);if(p)dropPeer(p)};
const fresh=t=>{t.gen=N.gen=(N.gen%250)+1;t.hist=[];t._e={}};
const row=i=>{const t=A.tanks[i];return[i,t.key,t.team,t.slot,t.gen,t.net?t.net.id:t.isPlayer?0:-1,t.net?t.net.name:t.isPlayer?cleanName(N.name):'']};
// may this side drive this tank here, and can the player pay for it?
function keyOk(k,team,pts){const V=window.VEH;if(typeof k!=='string'||!Object.prototype.hasOwnProperty.call(V,k))return false;const v=V[k];
 return v.team===team&&(v.era||'ww2')===A.era&&!v.apc&&(team!=='US'||(v.nat||'US')===(A.allies||'US'))&&(window.PH.cost[v.cls]||0)<=pts}
const reply=(p,o)=>put(p.r,JSON.stringify(o));
function onAsk(p,d){if(typeof d!=='string'||d.length>300)return strike(p);const m=JSON.parse(d);if(!m||typeof m!=='object')return strike(p);
 if(m.t==='hello'&&!p.hi){p.hi=true;p.name=cleanName(m.name);if(m.rules!==rules()){reply(p,{t:'no',why:1});setTimeout(()=>dropPeer(p),1000);return}
  const mine=A.playerTeam,n=tm=>N.peers.filter(q=>q.team===tm).length+(tm===mine?1:0);p.team=N.versus&&n(other(mine))<n(mine)?other(mine):mine;
  reply(p,{t:'welcome',map:A.sel.map,seed:A.mapSeed,team:p.team,wx:A.weather&&A.weather.name||null,id:p.id})}
 else if(m.t==='ready'&&p.hi&&!p.ready){if(m.map!==mapHash()){reply(p,{t:'no',why:2});setTimeout(()=>dropPeer(p),1000);return}
  const i=A.tanks.findIndex(t=>t.team===p.team&&!t.net&&!t.isPlayer);if(i<0){reply(p,{t:'no',why:3});setTimeout(()=>dropPeer(p),1000);return}
  p.idx=i;give(p,keyOk(m.key,p.team,0)?m.key:A.eraDefault(p.team));
  reply(p,{t:'state',roster:A.tanks.map((t,j)=>row(j)),solids:[...N.changed].map(o=>[o.nid,o.alive?Math.max(1,Math.round(o.hp)):0]),you:i});p.ready=true;note(p.name+' joined');ui()}
 else if(m.t==='spawn'&&p.ready){const t=A.tanks[p.idx];if(t.alive||t.deadT<1.5||!keyOk(m.key,p.team,p.pts))return;p.pts-=window.PH.cost[window.VEH[m.key].cls]||0;give(p,m.key)}
 else strike(p)}
// puts the player in a new tank at their base
function give(p,key){const i=p.idx,o=A.tanks[i],pick=A.pickBot;A.pickBot=()=>key;let t;try{o.net=null;t=respawn0(o)}finally{A.pickBot=pick}
 t.net=p;p.q.length=0;p.lastHE=false;p.starve=0;t.update=netUpdate;fresh(t);N.ev.push(['T',...row(i)])}
// ---- a friend's controls: [1][u32 the moment they were looking at, ms][u32 first frame number][u8 n] then n frames of 10 bytes ----
const B={FIRE:1,MG:2,HE:4,REP:8,SMOKE:16,EXT:32,MILS:64};
function onInput(p,d){if(!(d instanceof ArrayBuffer)||d.byteLength<10||d.byteLength>10+WIN*10)return strike(p);const v=new DataView(d);if(v.getUint8(0)!==1)return strike(p);const n=v.getUint8(9);
 if(n<1||n>WIN||d.byteLength!==10+n*10)return strike(p);if(!p.ready)return;
 const see=v.getUint32(1)/1000,first=v.getUint32(5);let last=p.q.length?p.q[p.q.length-1].seq:p.seq;if(first+n-1<=last)return;if(first+n-1>last+4000)return strike(p);
 const lag=clamp(A.time-see,0,LAG_MAX);p.lag+=(lag-p.lag)*0.15;
 for(let i=0;i<n;i++){const s=first+i;if(s<=last)continue;last=s;const o=10+i*10;
  p.q.push({seq:s,dt:clamp(v.getUint8(o),1,50)/1000,th:v.getInt8(o+1)/127,st:v.getInt8(o+2)/127,f:v.getUint8(o+3),ay:u16(v.getUint16(o+4)),ap:v.getInt16(o+6)/20000,mils:v.getUint16(o+8)})}
 if(p.q.length>200)p.q.splice(0,p.q.length-200)}
function drive(t,f){t.throttle=clamp(f.th,-1,1);t.steer=clamp(f.st,-1,1);t.aimYaw=f.ay;t.aimPitch=clamp(f.ap,-1.5,1.5);
 if(t.v.spaTable){t.milsMode=!!(f.f&B.MILS);t.mils=clamp(f.mils,40,800)}}
// the player's own turret glide, without the sounds and messages that belong to the host's own tank
function runAs(t,dt){const r=A.onRepair,mg=t.mg;A.onRepair=null;t.mg=false;t.isPlayer=true;try{upd.call(t,dt)}finally{t.isPlayer=false;t.mg=mg;A.onRepair=r;t.sync()}if(t.mg&&t.alive)t.fireMG(dt)}
function netUpdate(dt){const t=this,p=t.net;if(!p||!t.alive){if(p){if(p.q.length)p.seq=p.q[p.q.length-1].seq;p.q.length=0}return upd.call(t,dt)}
 p.credit=Math.min(CREDIT,p.credit+dt);let ran=0;
 while(p.q.length&&t.alive){const f=p.q[0];if(f.dt>p.credit+0.05)break;p.q.shift();p.credit-=f.dt;p.seq=f.seq;ran+=f.dt; // the credit stops anyone from running their clock fast
  const he=!!(f.f&B.HE);if(he!==(t.ammo==='HE')){t.ammo=he?'HE':'AP';t.reloadT=Math.max(t.reloadT,t.v.reload*0.5)}
  if(f.f&B.REP)t.startRepair();if(f.f&B.SMOKE)t.fireSmoke();if(f.f&B.EXT)t.extinguish();if(f.f&B.FIRE)t.fireMain();
  drive(t,f);t.mg=!!(f.f&B.MG);runAs(t,f.dt)}
 if(ran)p.starve=0;else if((p.starve+=dt)>0.5){t.throttle=t.steer=0;t.mg=false;runAs(t,dt)}} // nobody answers: the tank stops, but still burns, reloads and can be hit
const bot0=A.updateBot;A.updateBot=function(t,dt){if(t.net)return;return bot0.apply(this,arguments)};
const respawn0=A.respawn;A.respawn=function(t){if(N.mode==='guest'){if(t===A.player&&!t.alive)put(N.r,JSON.stringify({t:'spawn',key:A.nextKey||t.key}));return t}
 if(t.net)return t; // stays down until its player picks a tank
 const n=respawn0.apply(this,arguments);if(N.mode==='host'){fresh(n);N.ev.push(['T',...row(A.tanks.indexOf(n))])}return n};
// ---- the host checks a friend's shell against the tanks as that friend saw them ----
const shells0=A.updateShells;A.updateShells=function(dt){if(N.mode!=='host'||!N.peers.length||!A.shells.some(s=>s.owner&&s.owner.net))return shells0(dt);
 const all=A.shells,mv=window.SFX&&SFX.moveShells;if(mv)SFX.moveShells=()=>{};
 try{A.shells=all.filter(s=>!(s.owner&&s.owner.net));shells0(dt);const keep=A.shells;
  for(const p of N.peers){const own=all.filter(s=>s.owner&&s.owner.net===p);if(!own.length)continue;const back=[];
   for(const t of A.tanks){if(t.net===p||!t.hist)continue;const h=at(t.hist,A.time-p.lag);if(!h)continue;back.push([t,t.pos.x,t.pos.y,t.pos.z,t.yaw,t.tur]);t.pos.set(h.x,h.y,h.z);t.yaw=h.yaw;t.tur=h.tur;t.sync()}
   A.shells=own;try{shells0(dt)}finally{for(const[t,x,y,z,yaw,tur]of back){t.pos.set(x,y,z);t.yaw=yaw;t.tur=tur;t.sync()}}keep.push(...A.shells)}
  for(const s of all)if(s.owner&&s.owner.net&&s.owner.net.dead&&keep.indexOf(s)<0)keep.push(s);A.shells=keep}
 finally{if(mv){SFX.moveShells=mv;SFX.moveShells()}}};
function at(H,t){for(let i=H.length-1;i>0;i--){const a=H[i-1],b=H[i];if(a.t<=t){const k=clamp((t-a.t)/((b.t-a.t)||1),0,1);return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,yaw:a.yaw+wrap(b.yaw-a.yaw)*k,tur:a.tur+wrap(b.tur-a.tur)*k}}}return H[0]||null}
// ---- what happens on the host is told to the friends ----
const spawn0=A.spawnShell;A.spawnShell=function(owner,p,vel,type,cal){const s=spawn0.apply(this,arguments),k=TYPES.indexOf(type),i=N.mode==='host'&&k>=0?A.tanks.indexOf(owner):-1;
 if(i>=0)N.ev.push(['S',i,k,...[p.x,p.y,p.z,vel.x,vel.y,vel.z].map(r2),cal]);return s};
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
let apply=false,ownRun=false; // guest: true while a change ordered by the host is carried out; true while your own tank moves
const kill0=A.kill;A.kill=function(t,by){if(N.mode==='guest'&&!apply)return;const was=t.alive;
 if(N.mode==='host'&&was&&by&&by.net&&by.team!==t.team){by.net.pts++;A.bank[by.team]=(A.bank[by.team]||0)-1}
 const r=kill0.apply(this,arguments);
 if(N.mode&&was&&!t.alive){if(N.mode==='host')N.ev.push(['K',A.tanks.indexOf(t),by?A.tanks.indexOf(by):-1]);const f=A.feed[0],nm=x=>x?x.isPlayer?'You':x.pname||(x.net&&x.net.name)||x.v.name:'';if(f)f.txt=(by?nm(by)+' ':'')+'destroyed '+(t.isPlayer?'you':nm(t))}return r};
const report0=A.report;A.report=function(r){if(N.mode==='guest'&&!apply){if(r.shooter===A.player)N.stats.sawHit=(N.stats.sawHit||0)+1;return}if(N.mode==='host'){const s=A.tanks.indexOf(r.shooter),g=A.tanks.indexOf(r.target);
 if(s>=0&&g>=0)N.ev.push(['R',s,g,Math.max(0,ZONES.indexOf(r.zone)),Math.max(0,FACES.indexOf(r.face)),r.res||0,Math.round(r.dmg||0),Math.max(0,KINDS.indexOf(r.kind)),r.pen?1:0,r.ob||0,r.spill?1:0,r.fire?1:0])}return report0.apply(this,arguments)};
const solid0=A.damageSolid;A.damageSolid=function(o,dmg,x,y,z,he){if(N.mode==='guest'&&!apply&&!(ownRun&&o.kind==='wall'))return;const w=o&&o.fwd||o;
 if(N.mode==='host'&&o&&o.alive&&w.nid!=null){N.changed.add(w);N.ev.push(['D',w.nid,Math.round(dmg),r2(x),r2(y),r2(z),he?1:0])}return solid0.apply(this,arguments)};
for(const k of['killInf','cdrHit','civKill','lampHit'])if(A[k]){const f=A[k];A[k]=function(){if(N.mode==='guest'&&!apply)return;return f.apply(this,arguments)}}
const fire0=TP.startFire;TP.startFire=function(){if(N.mode==='guest'&&!apply)return false;return fire0.apply(this,arguments)};
const smoke0=TP.fireSmoke;TP.fireSmoke=function(){const r=smoke0.apply(this,arguments);if(r&&N.mode==='host')N.ev.push(['F',A.tanks.indexOf(this)]);return r};
const points0=A.updatePoints;A.updatePoints=function(){if(N.mode!=='host')return points0.apply(this,arguments);const was=A.M.points.map(p=>p.owner),r=points0.apply(this,arguments);
 A.M.points.forEach((p,i)=>{if(p.owner&&p.owner!==was[i])for(const q of N.peers)if(q.team===p.owner)q.pts++});return r};
function hostStep(dt){step0.call(A,dt);if(A.M!==N.M){N.leave();return}
 for(const t of A.tanks){if(!t.hist)fresh(t);const H=t.hist;H.push({t:A.time,x:t.pos.x,y:t.pos.y,z:t.pos.z,yaw:t.yaw,tur:t.tur});while(H.length>2&&H[1].t<A.time-HIST)H.shift()}
 for(const p of N.peers)if(p.idx!=null){const t=A.tanks[p.idx];if(t&&t.net===p&&t.mesh&&t.alive){const e=t._e;if(e.x===undefined||Math.hypot(e.x-t.pos.x,e.z-t.pos.z)>4){e.x=t.pos.x;e.z=t.pos.z}const k=1-Math.exp(-dt/0.06);e.x+=(t.pos.x-e.x)*k;e.z+=(t.pos.z-e.z)*k;t.mesh.position.x=e.x;t.mesh.position.z=e.z}} // controls arrive in bursts: only the picture is smoothed
 if(A.ended){N.ev.push(['E',['US','GER','draw'].indexOf(A.ended.win),Math.max(0,WHY.indexOf(A.ended.why))])}
 N.tickT+=dt;const send=N.tickT>=1/HZ||A.ended;if(!send)return;N.tickT=Math.min(N.tickT-1/HZ,1/HZ);N.tickN++;
 const live=N.peers.filter(p=>p.ready);if(live.length){const ev=N.ev.length?JSON.stringify({t:'ev',at:Math.round(A.time*1000),ev:N.ev}):null;
  const c=common(N.tickN%INFEVERY===0);for(const p of live){if(ev)put(p.r,ev);put(p.u,stateFor(p,c))}}
 N.ev=[];if(A.ended){const L=N.peers.slice();setTimeout(()=>{if(N.mode==='host')N.leave()},4000)}}
// ---- the state, 20 times a second: a part for everyone and a part for the one it goes to ----
const buf=new ArrayBuffer(2400),W=new DataView(buf);
function common(withInf){let o=0;const u8=v=>{W.setUint8(o,v);o++},i8=v=>{W.setInt8(o,clamp(Math.round(v),-127,127));o++},u2=v=>{W.setUint16(o,v);o+=2},i2=v=>{W.setInt16(o,clamp(Math.round(v),-32767,32767));o+=2},f4=v=>{W.setFloat32(o,v);o+=4};
 f4(A.timeLeft);u2(A.score.US||0);u2(A.score.GER||0);for(const p of A.M.points){u8(OWN.indexOf(p.owner||null));i8(p.prog*127)}u8(A.hold?OWN.indexOf(A.hold.team):0);u8(A.hold?clamp(Math.ceil(A.hold.left),0,255):0);
 u8(A.tanks.length);A.tanks.forEach((t,i)=>{const H=t.hp,V=t.v.hp;u8(t.gen);u8((t.alive?1:0)|(t.engineFire?2:0)|(t.mg&&t.alive?4:0)|(t.turretOut?8:0)|(t.immobile?16:0)|(t.repairT>0?32:0)|(t.fireSpread?64:0));
  i2(t.pos.x*50);i2(t.pos.z*50);u2(q16(t.yaw));u2(q16(t.tur));i2(t.pitch*20000);i8(t.speed*5);for(const z of['hull','turret','engine','track'])u8(Math.ceil(clamp(H[z]/(V[z]||1),0,1)*255))});
 if(withInf){const L=A.inf.filter(s=>!s.car&&!s.ride).slice(0,60);u8(L.length);for(const s of L){if(!s.nid||s.nM!==A.M){s.nid=N.nid=(N.nid%65000)+1;s.nM=A.M}u2(s.nid);i2(s.x*50);i2(s.z*50);u8(q16(s.yaw||0)>>8);u8((s.team==='US'?1:0)|(s.alive?2:0)|(s.mg?4:0)|((s.engT>0&&!s.cov?s.stance||0:0)<<3)|(s.burst>0?32:0)|(s.hold>0?64:0))}}
 else u8(255);
 return buf.slice(0,o)}
const OWNB=54;
function stateFor(p,c){const out=new Uint8Array(5+OWNB+c.byteLength),v=new DataView(out.buffer),t=A.tanks[p.idx];let o=0;v.setUint8(o,2);o++;v.setUint32(o,Math.round(A.time*1000));o+=4;
 v.setUint32(o,p.seq);o+=4;for(const x of[t.pos.x,t.pos.z,t.yaw,t.tur,t.pitch,t.speed,t.reloadT,t.repairT,t.repairCd,t.extCd]){v.setFloat32(o,x);o+=4}
 v.setUint16(o,t.apLeft);o+=2;v.setUint16(o,t.heLeft);o+=2;v.setUint8(o,t.mag||0);o++;v.setUint8(o,t.smokeLeft);o++;v.setUint8(o,t.extCharges);o++;v.setUint8(o,t.gen);o++;v.setUint16(o,Math.min(65535,p.pts));o+=2;
 out.set(new Uint8Array(c),5+OWNB);return out.buffer}

// ================= GUEST =================
N.join=async function(code){N.leave();code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==8)throw new Error('a code has 8 letters and numbers');N.mode='guest';N.up=false;N.snaps=[];N.evq=[];N.seq=0;N.pend=[];N.hist=[];N.ms=0;N.sendT=0;N.view=null;N.men=new Map();N.err=[];
 return new Promise(async(ok,bad)=>{const stop=e=>{N.leave();bad(e)};try{const{w,m}=await connect('/join?code='+code,m=>{if(N.ws!==w)return;if(m.t==='sig'&&m.s)N.pc.sig(m.s);else if(m.t==='no')stop(new Error('the match is full or over'));else if(m.t==='closed'&&!N.up)N.ws=null});
  N.ws=w;const pc=N.pc=peerConn(m.ice,s=>say(w,{t:'sig',s}));N.u=pc.createDataChannel('u',UNREL);N.r=pc.createDataChannel('r',REL);N.u.binaryType='arraybuffer';
  const uOk=bucket(60,60),rOk=bucket(80,400);
  N.u.onmessage=lagged(e=>{if(uOk()&&N.mode==='guest')try{onState(e.data)}catch(x){N.badState=(N.badState||0)+1}});
  N.r.onmessage=lagged(e=>{if(!rOk()||N.mode!=='guest')return;try{onTell(e.data,ok,stop)}catch(x){console.warn('net',x)}},true);
  N.r.onopen=()=>put(N.r,JSON.stringify({t:'hello',name:cleanName(N.name),rules:rules()}));
  N.r.onclose=()=>{if(N.pc===pc)lost('The host left, so the match is over.')};pc.onconnectionstatechange=()=>{if(N.pc===pc&&pc.connectionState==='failed')lost('Lost the connection to the host.')};
  setTimeout(()=>{if(N.pc===pc&&!N.hi)stop(new Error('could not connect to the host'))},25000)}catch(e){stop(e)}})};
function lost(why){if(N.mode!=='guest')return;const up=N.up;N.leave();if(up&&!A.ended){A.toLobby();note(why);N.lastNote=why}}
const WHYNO=['','You and the host have different versions of the game. Both reload the page.','The map came out differently. Both reload the page.','That side has no free tank.'];
function onTell(d,ok,stop){if(typeof d!=='string'||d.length>65536)return;const m=JSON.parse(d);
 if(m.t==='no')return stop(new Error(WHYNO[m.why]||'the host said no'));
 if(m.t==='welcome'&&!N.hi){if(!(window.MAP_LIST||[]).some(x=>x.key===m.map)||!OWN.includes(m.team)||!m.team||!Number.isInteger(m.seed))return stop(new Error('bad welcome'));N.hi=true;N.id=m.id;N.seed=m.seed>>>0;N.keep={...A.sel};
  const key=keyOkFor(A.sel.veh,m.team)?A.sel.veh:null;Object.assign(A.sel,{map:m.map,team:m.team,foot:null});A.resumeWx=typeof m.wx==='string'&&/^[a-z0-9_]{1,20}$/i.test(m.wx)?m.wx:null;
  A.deploy().then(good=>{N.seed=null;A.resumeWx=null;if(!good||N.mode!=='guest')return stop(new Error('the map did not load'));N.M=A.M;for(const s of A.inf)if(s.mesh)A.scene.remove(s.mesh);A.inf=[];A.shells=[];put(N.r,JSON.stringify({t:'ready',map:mapHash(),key:key||A.sel.veh}))})}
 else if(m.t==='state'&&N.hi&&!N.up){if(!Array.isArray(m.roster)||m.roster.length!==A.tanks.length||!Array.isArray(m.solids))return stop(new Error('bad state'));
  apply=true;try{for(const s of m.solids){const o=N.solids[s[0]];if(!o||!fin(s[1]))continue;if(s[1]>0)o.hp=s[1];else if(o.alive)solid0(o,1e7,o.x,o.y,o.z)}}finally{apply=false}
  N.you=m.you;for(const r of m.roster)setTank(r);N.up=true;N.t0=now();if(N.ws){const w=N.ws;N.ws=null;w.close()}ui();ok(true)}
 else if(m.t==='ev'&&Array.isArray(m.ev)&&m.ev.length<400&&fin(m.at))N.evq.push(m)}
const keyOkFor=(k,team)=>{const v=window.VEH[k];return!!v&&v.team===team};
function setTank(r){const[i,key,team,slot,gen,who,name]=r;if(!Number.isInteger(i)||i<0||i>=A.tanks.length||!Object.prototype.hasOwnProperty.call(window.VEH,key)||(team!=='US'&&team!=='GER')||!Number.isInteger(slot)||slot<0||slot>9)return;
 const o=A.tanks[i],me=who===N.id;if(o.gen===gen&&o.key===key){o.pname=who>=0?cleanName(name):'';return}
 if(o.mesh)A.scene.remove(o.mesh);if(o.flyTur){A.scene.remove(o.flyTur);A.flying=A.flying.filter(f=>f.o!==o.flyTur)}
 const n=A.spawnTank(key,team,me,slot);A.tanks.pop();A.tanks[i]=n;n.gen=gen;n.pname=who>=0?cleanName(name):'';n.extCharges=me?n.extCharges:0;
 if(me){A.player=n;N.hist=[];N.pend=[];N.flags=0;own(n);A.nextKey=null;A.uiSpawn();const d=document.getElementById('dead');if(d)d.classList.add('hide')}}
// your own tank acts at once; the same frame number carries the order to the host
function own(t){const f=(name,bit)=>{const g=TP[name];t[name]=function(){const r=g.apply(this,arguments);if(r!==false)N.flags|=bit;return r}};f('fireMain',B.FIRE);f('startRepair',B.REP);f('fireSmoke',B.SMOKE);f('extinguish',B.EXT)}
function ownFrame(p,ms){const q=v=>Math.round(clamp(v||0,-1,1)*127),fr={seq:++N.seq,ms,th:q(p.throttle),st:q(p.steer),ay:q16(p.aimYaw),ap:clamp(Math.round(p.aimPitch*20000),-32767,32767),mils:clamp(Math.round(p.mils||0),0,65535),
  f:(N.flags||0)|(p.mg?B.MG:0)|(p.ammo==='HE'?B.HE:0)|(p.milsMode?B.MILS:0)};N.flags=0;
 p.throttle=fr.th/127;p.steer=fr.st/127;p.aimYaw=u16(fr.ay);p.aimPitch=fr.ap/20000;ownRun=true;try{upd.call(p,ms/1000)}finally{ownRun=false} // drives on exactly the numbers that are sent
 N.pend.push(fr);if(N.pend.length>WIN)N.pend.shift();N.hist.push({seq:fr.seq,x:p.pos.x,z:p.pos.z,yaw:p.yaw,tur:p.tur,pitch:p.pitch,speed:p.speed,reloadT:p.reloadT,repairT:p.repairT,repairCd:p.repairCd,extCd:p.extCd,apLeft:p.apLeft,heLeft:p.heLeft,mag:p.mag,smokeLeft:p.smokeLeft,extCharges:p.extCharges});if(N.hist.length>240)N.hist.shift()}
function sendInput(){const L=N.pend;if(!L.length)return;const b=new ArrayBuffer(10+L.length*10),v=new DataView(b);v.setUint8(0,1);v.setUint32(1,Math.max(0,Math.round((N.view||0)*1000)));v.setUint32(5,L[0].seq);v.setUint8(9,L.length);
 L.forEach((f,i)=>{const o=10+i*10;v.setUint8(o,f.ms);v.setInt8(o+1,f.th);v.setInt8(o+2,f.st);v.setUint8(o+3,f.f);v.setUint16(o+4,f.ay);v.setInt16(o+6,f.ap);v.setUint16(o+8,f.mils)});put(N.u,b)}
function onState(d){if(!(d instanceof ArrayBuffer)||d.byteLength<5+OWNB+18||d.byteLength>2400||!N.up)return;const v=new DataView(d);if(v.getUint8(0)!==2)return;let o=1;const f4=()=>{const x=v.getFloat32(o);o+=4;if(!isFinite(x))throw new Error('number');return x},u8=()=>v.getUint8(o++),i8=()=>v.getInt8(o++),u2=()=>{o+=2;return v.getUint16(o-2)},i2=()=>{o+=2;return v.getInt16(o-2)},u4=()=>{o+=4;return v.getUint32(o-4)};
 const s={t:u4()/1000,at:now()};N.inB=(N.inB||0)+d.byteLength;if(N.snaps.length&&s.t<=N.snaps[N.snaps.length-1].t)return; // late or doubled
 const me={ack:u4()};for(const k of['x','z','yaw','tur','pitch','speed','reloadT','repairT','repairCd','extCd'])me[k]=f4();me.apLeft=u2();me.heLeft=u2();me.mag=u8();me.smokeLeft=u8();me.extCharges=u8();me.gen=u8();me.pts=u2();
 s.left=f4();s.us=u2();s.ger=u2();s.pts=A.M.points.map(()=>[OWN[u8()]||null,i8()/127]);s.hold=[OWN[u8()]||null,u8()];const n=u8();if(n!==A.tanks.length)return;s.tanks=[];
 for(let i=0;i<n;i++)s.tanks.push({gen:u8(),f:u8(),x:i2()/50,z:i2()/50,yaw:u16(u2()),tur:u16(u2()),pitch:i2()/20000,speed:i8()/5,hp:[u8()/255,u8()/255,u8()/255,u8()/255]});
 const k=u8();if(k!==255){s.inf=[];for(let i=0;i<k;i++)s.inf.push({id:u2(),x:i2()/50,z:i2()/50,yaw:u8()/256*PI2,f:u8()})}
 N.snaps.push(s);if(N.snaps.length>40)N.snaps.shift();fix(me,s)}
// compares your tank with the host's at the same frame number and takes out the difference, a bit at a time
function fix(m,s){const p=A.player;while(N.pend.length&&N.pend[0].seq<=m.ack)N.pend.shift();if(!p.isPlayer||p.gen!==m.gen)return;A.myPoints=m.pts;const mine=s.tanks[N.you];if(mine&&mine.gen===p.gen){hp(p,mine);p.engineFire=!!(mine.f&2);p.fireSpread=!!(mine.f&64)}
 while(N.hist.length&&N.hist[0].seq<m.ack)N.hist.shift();const h=N.hist[0];if(!h||h.seq!==m.ack||!p.alive)return;const far=Math.hypot(m.x-h.x,m.z-h.z);N.err.push(far);if(N.err.length>4000)N.err.shift();
 const add=(k,e)=>{p[k]+=e;for(const q of N.hist)q[k]+=e},snap=far>5,K=snap?1:0.25;const ex=(m.x-h.x)*K,ez=(m.z-h.z)*K;if(Math.hypot(ex,ez)>0.002){p.pos.x+=ex;p.pos.z+=ez;for(const q of N.hist){q.x+=ex;q.z+=ez}}if(snap)N.stats.snaps=(N.stats.snaps||0)+1;
 for(const k of['yaw','tur'])add(k,wrap(m[k]-h[k])*K);for(const k of['pitch','speed'])add(k,(m[k]-h[k])*K);
 for(const k of['reloadT','repairT','repairCd','extCd'])if(Math.abs(m[k]-h[k])>0.12)add(k,m[k]-h[k]);for(const k of['apLeft','heLeft','mag','smokeLeft','extCharges'])if(m[k]!==h[k])add(k,m[k]-h[k]);
 for(const k of['reloadT','repairT','repairCd','extCd'])p[k]=Math.max(0,p[k])}
function hp(t,s){['hull','turret','engine','track'].forEach((z,i)=>{t.hp[z]=s.hp[i]*(t.v.hp[z]||0)});t.turretOut=!!(s.f&8);t.immobile=!!(s.f&16)}
// the moment everyone else is shown at: the newest state, minus a little more than the line's own unevenness
function clock(dt){const S=N.snaps;if(!S.length)return false;const L=S.slice(-20).map(s=>s.at-s.t),mn=Math.min(...L),late=L.map(x=>x-mn).sort((a,b)=>a-b)[Math.floor(L.length*0.95)];N.delay=(N.delay||0.1)+((0.075+late)-(N.delay||0.1))*0.05;
 const want=now()-mn-N.delay;if(N.view==null||Math.abs(want-N.view)>0.5)N.view=want;else N.view+=dt*(1+clamp((want-N.view)*2,-0.12,0.12));return true}
function guestStep(dt){A.time+=dt;if(!N.up||A.M!==N.M)return;if(!clock(dt))return;const S=N.snaps,p=A.player;
 N.ms+=dt*1000;while(N.ms>=1){const ms=Math.min(50,Math.floor(N.ms));N.ms-=ms;if(p.alive)ownFrame(p,ms);else upd.call(p,ms/1000)}
 if((N.sendT+=dt)>=SEND){N.sendT=Math.min(N.sendT-SEND,SEND);sendInput()}
 while(N.evq.length&&N.evq[0].at/1000<=N.view)for(const e of N.evq.shift().ev){apply=true;try{event(e)}catch(x){console.warn('net event',x)}finally{apply=false}if(A.ended)return finish()}
 // the two states around that moment
 let i=S.length-1;while(i>0&&S[i].t>N.view)i--;const a=S[i],b=S[i+1]||null,k=b?clamp((N.view-a.t)/(b.t-a.t),0,1):0,ex=b?0:clamp(N.view-a.t,0,0.12);if(!b)N.stats.dry=(N.stats.dry||0)+dt;
 A.tanks.forEach((t,j)=>{const x=a.tanks[j],y=b&&b.tanks[j];if(!x||t===p)return;if(x.gen!==t.gen){if(t.alive)upd.call(t,0);return}const go=y&&y.gen===x.gen?k:0;
  const px=x.x+(go?(y.x-x.x)*go:Math.sin(x.yaw)*x.speed*ex),pz=x.z+(go?(y.z-x.z)*go:Math.cos(x.yaw)*x.speed*ex),yaw=x.yaw+(go?wrap(y.yaw-x.yaw)*go:0),tur=x.tur+(go?wrap(y.tur-x.tur)*go:0),pit=x.pitch+(go?(y.pitch-x.pitch)*go:0);
  if(!t.alive){upd.call(t,dt);return}hp(t,x);t.engineFire=!!(x.f&2);t.mg=!!(x.f&4);t.repairT=x.f&32?1:0;t.extCharges=0;t.pos.x=px;t.pos.z=pz;t.yaw=yaw;t.tur=tur;t.pitch=pit;t.speed=x.speed;t.throttle=x.speed/t.maxV;t.steer=0;t.aimYaw=yaw+tur;t.aimPitch=pit;
  if(t.repairT>0){t.repairT=1;t.immobile=true}upd.call(t,dt);t.pos.x=px;t.pos.z=pz;t.yaw=yaw;t.tur=tur;t.pitch=pit;t.speed=x.speed;t.sync()});
 men(dt);
 const save=A.tanks.map(t=>[t,{...t.hp},t.turretOut,t.immobile,t.engineFire]);A.updateShells(dt);for(const[t,h,to,im,ef]of save){Object.assign(t.hp,h);t.turretOut=to;t.immobile=im;t.engineFire=ef} // shells here are only pictures
 A.updateFlying(dt);A.updateSmokes(dt);A.updateTracks(dt);A.updateFX(dt);A.updateCraters(dt);A.updateVeg(dt);A.updateSolids(dt);
 A.timeLeft=Math.max(0,a.left);A.score.US=a.us;A.score.GER=a.ger;A.hold=a.hold[0]?{team:a.hold[0],left:a.hold[1]}:null;
 A.M.points.forEach((q,j)=>{const[o,g]=a.pts[j];q.prog=g;if(o!==q.owner){const was=q.owner;q.owner=o;if(q.flag)q.flag.material=A.mat(o==='US'?0x6e9de0:o==='GER'?0xe05a4a:0xdedad0,{basic:1});if(A.onPoint)A.onPoint(q,was)}})}
// soldiers, 10 times a second
function men(dt){const S=N.snaps.filter(s=>s.inf);let i=S.length-1;while(i>0&&S[i].t>N.view)i--;const a=S[i],b=S[i+1];if(!a)return;const k=b?clamp((N.view-a.t)/(b.t-a.t),0,1):0,nx=b?new Map(b.inf.map(q=>[q.id,q])):null,seen=new Set();
 for(const q of a.inf){seen.add(q.id);let s=N.men.get(q.id);const team=q.f&1?'US':'GER';if(!s){if(N.men.size>80)continue;s={team,x:q.x,z:q.z,y:0,alive:true,deadT:0,bob:Math.random()*6,mesh:A.infMesh(team),mg:!!(q.f&4),stance:0,yaw:0};N.men.set(q.id,s);A.inf.push(s)}
  const y=nx&&nx.get(q.id)||q;s.x=q.x+(y.x-q.x)*k;s.z=q.z+(y.z-q.z)*k;s.yaw=q.yaw+wrap(y.yaw-q.yaw)*k;s.y=A.H(s.x,s.z);const st=q.f>>3&3,m=s.mesh;
  if(!(q.f&2)){if(s.alive){s.alive=false;s.deadT=0;s.flat=st===2}s.deadT+=dt;if(m){m.scale.setScalar(1.1);m.position.set(s.x,s.y+0.1,s.z);m.rotation.set(s.flat?1.55:Math.min(Math.PI/2,s.deadT*4),s.yaw,0)}continue}
  s.bob+=dt*10;if(m){m.position.set(s.x,s.y+(q.f&64?(st===2?0.16:0):Math.abs(Math.sin(s.bob))*0.08),s.z);m.rotation.set(st===2?1.5:st===1?0.12:0,s.yaw,0);m.scale.set(1.1,st===1?0.74:1.1,1.1)}
  if(q.f&32&&(s.fT=(s.fT||0)-dt)<=0){s.fT=s.mg?0.1:A.rand(0.2,0.4);const h=st===2?0.3:st===1?1.05:1.4,fx=s.x+Math.sin(s.yaw)*0.9,fz=s.z+Math.cos(s.yaw)*0.9;A.fx('flash',fx,s.y+h,fz,0,0,0,0.05,s.mg?0.5:0.38);if(window.SFX&&A.camPos&&Math.hypot(fx-A.camPos.x,fz-A.camPos.z)<150)SFX.rifle({x:fx,y:s.y+h,z:fz},s)}}
 for(const[id,s]of N.men)if(!seen.has(id)){if(s.mesh)A.scene.remove(s.mesh);N.men.delete(id);const j=A.inf.indexOf(s);if(j>=0)A.inf.splice(j,1)}}
function event(e){if(!Array.isArray(e))return;const n=e.slice(1),t=A.tanks[n[0]];
 if(e[0]==='T')return setTank(n);
 if(e[0]==='S'){if(!t||t===A.player||!fin(...n)||!TYPES[n[1]])return;const p=new T.Vector3(n[2],n[3],n[4]),v=new T.Vector3(n[5],n[6],n[7]);if(v.length()>2000||n[8]>400)return;spawn0.call(A,t,p,v,TYPES[n[1]],n[8]);A.burst('muzzle',p.x,p.y,p.z,Math.min(n[8],150)/60);if(A.onMuzzle)A.onMuzzle(p,Math.min(n[8],150));if(window.SFX)SFX.cannon(p,Math.min(n[8],150),Math.max(t.v.mv,240),false);t.recoil=0.3;N.stats.shots=(N.stats.shots||0)+1}
 else if(e[0]==='K'){if(t)kill0Guest(t,A.tanks[n[1]]||null)}
 else if(e[0]==='R'){const g=A.tanks[n[1]];if(!t||!g||!fin(...n))return;if(t===A.player)N.stats.realHit=(N.stats.realHit||0)+1;report0({shooter:t,target:g,zone:ZONES[n[2]]||'hull',face:FACES[n[3]]||'front',res:n[4],dmg:n[5],kind:KINDS[n[6]]||'no pen',pen:!!n[7],ob:n[8],spill:!!n[9],fire:!!n[10]})}
 else if(e[0]==='D'){const o=N.solids[n[0]];if(o&&fin(...n))solid0(o,n[1],n[2],n[3],n[4],!!n[5])}
 else if(e[0]==='F'){if(t&&t!==A.player){t.smokeLeft=Math.max(1,t.smokeLeft);smoke0.call(t)}}
 else if(e[0]==='E')A.ended={win:['US','GER','draw'][n[0]]||'draw',why:WHY[n[1]]||'time ran out'}}
function kill0Guest(t,by){A.kill(t,by)}
function finish(){const e=A.ended;const k=N.keep;N.leave();if(A.onEnd)A.onEnd(e)}

// ================= BOTH =================
const step0=A.step;let lastStep=0;A.step=function(dt){lastStep=now();if(N.mode==='host')return hostStep(dt);if(N.mode==='guest'&&N.hi)return guestStep(dt);return step0.call(this,dt)};
// a menu or a hidden tab stops the draw loop; with friends in the match the clock must go on. A small worker keeps time, since hidden pages may not
let pump=null;function tick(){if(!N.mode)return;if(!A.isRunning()){if(!A.ended&&(N.mode==='host'||N.up))N.leave();return}let gap=now()-lastStep;if(gap<0.12)return;gap=Math.min(gap,0.3);while(gap>0){const d=Math.min(0.05,gap);gap-=d;A.step(d);if(!N.mode||A.ended)break}}
function startPump(){if(pump)return;try{pump=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'})));pump.onmessage=tick}catch(e){pump=setInterval(tick,50)}}startPump();
N.leave=function(){const m=N.mode;N.mode=null;N.seed=null;N.hi=N.up=false;N.code=null;if(N.ws){const w=N.ws;N.ws=null;w.onmessage=null;try{w.close()}catch(e){}}
 if(m==='host')for(const p of N.peers.slice())dropPeer(p);N.peers=[];if(m==='guest'){if(N.pc)try{N.pc.close()}catch(e){}N.pc=null;if(N.keep){Object.assign(A.sel,N.keep);N.keep=null}}ui()};
const save0=A.saveMatch;if(save0)A.saveMatch=function(){return N.mode==='guest'?false:save0.apply(this,arguments)}; // a friend's copy of the match is not theirs to resume
const lobby0=A.toLobby;A.toLobby=function(){N.leave();return lobby0.apply(this,arguments)};addEventListener('pagehide',()=>N.leave());
function note(t){if(A.isRunning()&&A.flash)A.flash(t,'good')}
// ---- a small panel: host, or type a code. Text goes in with textContent only ----
let box=null;const el=(tag,txt,p)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(p)p.appendChild(e);return e};
const WARN='Heads up: this is a direct connection. Anyone you play with may be able to see your internet (IP) address, so only play with people you know. If you\'re OK with that, click OK.';
// nothing connects, not even to the invite service, before this is answered. Asked every time
const agree=go=>{box.textContent='';warn(WARN);box.lastChild.classList.add('netask');place('ask');for(const[t,f]of[['OK',go],['Cancel',()=>ui()]]){const b=el('button',t,box);b.style.cssText='margin:6px 6px 0 0;padding:8px 14px';b.addEventListener('click',f)}box.querySelector('button').focus()};
const warn=t=>{const w=el('div',t,box);w.className='netwarn';w.style.cssText='margin:6px 0;padding:6px 8px;border-left:3px solid #e0a83a;color:#f3dfae;font-size:13px'};
// the question sits in the middle; on the menu the panel covers the poster, not the buttons; in a match it sits under the minimap
const SPOT={ask:'left:50%;top:50%;transform:translate(-50%,-50%);max-width:360px',menu:'left:12px;bottom:12px;max-width:260px',match:'right:12px;top:200px;max-width:260px'};
const place=k=>{box.style.cssText='position:fixed;z-index:60;background:rgba(24,24,18,.95);color:#e8e2cc;font:14px/1.4 sans-serif;padding:10px 12px;border:1px solid #6b6545;'+SPOT[k]};
function ui(msg){if(!box){box=el('div');box.id='netbox';document.body.appendChild(box)}place(A.isRunning()?'match':'menu');
 box.textContent='';const B2=(t,f)=>{const b=el('button',t,box);b.style.cssText='display:block;margin:6px 0;padding:8px 10px;width:100%';b.addEventListener('click',f);return b},err=e=>ui(e.message);
 if(!N.url){box.style.display='none';return}box.style.display='';
 if(N.mode==='host'){el('div',N.code?'Your friends type this code:':'New friends can\'t join with the old code',box);if(N.code){const c=el('div',N.code.slice(0,4)+' '+N.code.slice(4),box);c.style.cssText='font:bold 22px monospace;letter-spacing:2px';warn('Send it only to people you know: they can see your internet (IP) address.');B2('Copy link (press Esc for the mouse)',()=>navigator.clipboard.writeText(location.href.split('#')[0]+'#join='+N.code).then(()=>ui('Link copied.'),()=>ui('Could not copy. Send the code instead.')))}
  for(const p of N.peers){const r=el('div',p.name+(p.ready?'':' (loading)')+' ',box),b=el('button','remove',r);b.addEventListener('click',()=>N.kick(p.id))}}
 else if(N.mode==='guest')el('div',N.up?'In a friend\'s match':'Joining...',box);
 else{el('b','Want to play with a friend?',box);const nm=el('input','',box);nm.maxLength=16;nm.placeholder='Your name';nm.value=N.name==='Player'?'':N.name;nm.style.cssText='display:block;width:100%;margin:6px 0';nm.addEventListener('input',()=>{N.name=cleanName(nm.value)});
  if(A.isRunning())B2('Invite friends to this match',()=>agree(()=>{ui('Getting a code...');N.host().catch(err)}));
  else{B2('Host a match on '+((A.mapEntry&&A.mapEntry(A.sel.map)||{}).name||'this map'),()=>agree(()=>{const e=A.mapEntry&&A.mapEntry(A.sel.map);if(A.sel.era==='vn'||(e&&e.era==='vn'))return ui('Matches with friends only work on the WWII maps for now.');
   ui('Loading the map...');A.sel.foot=null;A.deploy().then(ok=>ok?N.host():ui('The map did not load.')).catch(err)}));
   const i=el('input','',box);i.maxLength=9;i.placeholder='Code from a friend';i.style.cssText='display:block;width:100%';const m=/#join=([A-Za-z0-9]{8})/.exec(location.hash);if(m)i.value=m[1].toUpperCase();B2('Join',()=>{const c=i.value;agree(()=>{ui('Joining...');N.join(c).catch(err)})})}}
 if(msg)el('div',msg,box)}
let shown=null;setInterval(()=>{const s=A.isRunning()+'|'+N.mode+'|'+(A.isRunning()?'':A.sel.map);if(s!==shown&&!(box&&box.querySelector('.netask'))){shown=s;ui()}},1000);
N.diag=()=>({mode:N.mode,delay:N.delay,view:N.view,stats:N.stats,snaps:N.snaps&&N.snaps.length});
})(window.AH);
