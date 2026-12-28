// Armor Hub multiplayer, first version: up to 4 friends as tanks. Everyone picks a side in the lobby; the AI fills both sides.
// The host's browser runs the match. A friend's browser sends its controls, drives its own tank at once (prediction) and shows everyone else
// a moment in the past (interpolation). The host rewinds targets by that same moment when it checks a friend's shell, so what you aim at is what you hit.
// Loads last, after resume.js, and wraps functions on AH; no other file knows about it.
//
// TRUST: whatever arrives from another player is treated as hostile. Controls are fixed-size numbers, never text or code. Everything has a size
// and a rate limit, names are cut to plain letters, and text only reaches the page through textContent. The host decides all damage.
(function(A){
if(A.HEADLESS)return;
const T=THREE,TP=A.Tank.prototype,upd=TP.update,N=A.NET={mode:null,phase:null,max:4,side:null,sky:{},civ:new Map(),name:'Player',peers:[],lab:null,stats:{},url:window.AH_INVITE_URL||''};
const HZ=20,INFEVERY=2,SEND=1/30,WIN=64,LAG_MAX=0.3,CREDIT=0.25,HIST=0.6,PI2=Math.PI*2;
const MAXT=16,TYPES=['AP','HE','WP','ROCKET'],ZONES=['hull','turret','engine','track'],FACES=['front','left','right','rear'],WHY=['held every point','time ran out'],OWN=[null,'US','GER'];
const KINDS=['HE hit','HE burst, no damage','track hit','penetration','ricochet (angle)','no pen'];
const now=()=>performance.now()/1000,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=A.clamp,fin=(...v)=>v.every(x=>typeof x==='number'&&isFinite(x));
const cleanName=s=>(String(s==null?'':s).replace(/[^A-Za-z0-9 _-]/g,'').replace(/\s+/g,' ').trim().slice(0,16))||'Player';
const q16=a=>Math.round((((a%PI2)+PI2)%PI2)/PI2*65536)&65535,u16=v=>v/65536*PI2;
const other=t=>t==='US'?'GER':'US';

// ---- the same map for everyone: the map builder's dice are seeded, and both sides compare the result ----
// (A.rand only: three.js uses Math.random for its own ids, and how many it needs depends on what an earlier match left in memory)
// Browsers differ in the last digit of sin, cos and the like (Firefox and Chrome do). One such digit decides whether a wall gets 2 pieces or 3,
// so while the map is built these answers are rounded to 9 decimals, the same in every browser
const EXACT=['sin','cos','tan','asin','acos','atan','atan2','hypot','pow','exp','log'];
function sameMath(f){const old=EXACT.map(k=>Math[k]);EXACT.forEach((k,i)=>{const g=old[i];Math[k]=(...a)=>{const v=g(...a);return v<1e6&&v>-1e6?Math.round(v*1e9)/1e9:v}});try{return f()}finally{EXACT.forEach((k,i)=>{Math[k]=old[i]})}}
const build0=A.buildMap;A.buildMap=function(){const low=A.sel&&A.sel.q==='low';if(N.seed!=null&&N.lay!=null)A.resumeLay=N.lay; // the game's own pick of one of 8 house arrangements comes from the host
 if(low)A.sel.q='med'; // some maps plant fewer trees on the low setting, and trees are solid
 const seed=A.mapSeed=(N.seed!=null?N.seed:(Math.random()*4294967296))>>>0;let s=seed||1;const r0=A.rand;
 A.srand(1);A.rand=(a,b)=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return a+((t^t>>>14)>>>0)/4294967296*(b-a)};
 try{return sameMath(()=>build0.apply(this,arguments))}finally{if(low)A.sel.q='low';A.rand=r0;A.solids.forEach((o,i)=>{o.nid=i;o.hp0=o.hp});N.solids=A.solids.slice()}};
const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return h>>>0};
const mapHash=()=>hash(N.solids.map(o=>[o.x,o.z,o.hy].map(v=>Math.round(v*20)).join()).join(';'));
const rules=()=>hash(JSON.stringify([window.VEH,window.PH,4])); // both must run the same version of the game

// ---- connection ----
// limiter: n messages a second with a burst of b; false when over it
const bucket=(n,b)=>{let k=b,t=now();return()=>{const x=now();k=Math.min(b,k+(x-t)*n);t=x;if(k<1)return false;k--;return true}};
// test bench: delay (one way, ms), jitter and loss, applied to what arrives. Reliable messages stay in order
function lagged(fn,reliable){let last=0;return d=>{const L=N.lab;if(!L)return fn(d);if(!reliable&&Math.random()<L.loss)return;
 let at=now()*1000+L.d+Math.random()*L.j;if(reliable){if(Math.random()<L.loss)at+=L.d*2+50;at=last=Math.max(at,last)}setTimeout(()=>fn(d),at-now()*1000)}}
// ---- when no direct line opens: both channels over the socket of the invite service. Same messages, same checks ----
const enc=new TextEncoder(),dec=new TextDecoder();
function pipe(w,gap,wid){const c={},head=wid==null?0:2;let out=[],last=-1,due=false,tm=0;
 const flush=()=>{due=false;clearTimeout(tm);tm=0;if(!out.length||w.readyState!==1)return;last=now();const n=out.reduce((a,o)=>a+5+o.b.length,head),b=new Uint8Array(n),v=new DataView(b.buffer);let i=head;if(head)v.setUint16(0,wid);for(const o of out){b[i]=o.k;v.setUint32(i+1,o.b.length);b.set(o.b,i+5);i+=5+o.b.length}out=[];w.send(b)};
 const mk=id=>({id,readyState:'open',get bufferedAmount(){return w.bufferedAmount},close(){this.readyState='closed'},send(d){const t=typeof d==='string';if(id===1)out=out.filter(o=>o.k!==1); // of the quick kind only the newest counts
  out.push({k:id+(t?4:0),b:t?enc.encode(d):new Uint8Array(ArrayBuffer.isView(d)?d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength):d.slice(0))});if(due)return;if(now()-last>=gap){due=true;queueMicrotask(flush)}else if(!tm)tm=setTimeout(flush,gap)}});
 c.u=mk(1);c.r=mk(2);c.take=b=>{const v=new DataView(b);let i=head,n=0;while(i+5<=b.byteLength&&n++<64){const k=v.getUint8(i),l=v.getUint32(i+1);i+=5;if(l>b.byteLength-i)return;const d=b.slice(i,i+l);i+=l;const ch=(k&3)===1?c.u:(k&3)===2?c.r:null;if(ch&&ch.readyState==='open'&&ch.onmessage)ch.onmessage({data:k&4?dec.decode(d):d})}};return c}
function connect(path,on){return new Promise((ok,bad)=>{const w=new WebSocket(N.url.replace(/^http/,'ws')+path);let first=true;w.binaryType='arraybuffer';
 w.onmessage=e=>{if(e.data instanceof ArrayBuffer){if(w.bin)w.bin(e.data);return}let m;try{if(typeof e.data!=='string'||e.data.length>20000)return;m=JSON.parse(e.data)}catch(x){return}if(!m||typeof m!=='object')return;if(first){first=false;ok({w,m})}else on(m)};
 w.onclose=()=>{if(first){first=false;bad(new Error(path==='/host'?'Could not get a code right now. Try again in a few minutes.':'No match has that code. It may have expired. Ask your friend for a new link.'))}else on({t:'closed'})}})}
const say=(w,o)=>{if(w&&w.readyState===1)w.send(JSON.stringify(o))};
// Free helpers that tell a browser its own public address. One is enough; several help when a network blocks one, and show if the network is of the kind that blocks direct play
const STUN=['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302'].map(urls=>({urls}));
const cand=(L,c)=>{const m=/ (udp|tcp) \d+ (\S+) (\d+) typ (\w+)/i.exec(' '+c);if(m&&L.length<60)L.push({ip:m[2],port:m[3],typ:m[4],udp:/udp/i.test(m[1])})};
// why two browsers did not find each other, in plain words. me and them: how to call the two sides
function reason(pc,me,them){const pub=L=>new Set(L.filter(c=>c.udp&&c.typ==='srflx').map(c=>c.ip+' '+c.port)),shut=L=>!pub(L).size&&!L.some(c=>c.typ==='host'&&/^[23][0-9a-f]{3}:/i.test(c.ip)),hard=L=>{const n={};for(const q of pub(L)){const ip=q.split(' ')[0];if(ip.includes('.'))n[ip]=(n[ip]||0)+1}return Object.values(n).some(k=>k>1)};
 const l=pc.seenL,m=pc.seenR,tip=' Turn off any VPN, or try another network, such as a phone hotspot.';if(!pc.remoteDescription)return them+' browser did not answer. Reload the page there and try again.';
 if(shut(l)&&!pc.relayed)return me+' network or browser blocks direct connections.'+tip;if(shut(m))return them+' network or browser blocks direct connections.'+tip;
 if(hard(l)&&hard(m))return 'Both networks block direct connections.'+tip;if(hard(l))return me+' network probably blocks direct connections.'+tip;if(hard(m))return them+' network probably blocks direct connections.'+tip;return 'The two networks would not connect directly.'+tip}
// a browser now and then refuses its first try at an offer: ask again instead of leaving the friend outside
const describe=async pc=>{for(let i=0;;i++)try{return await pc.setLocalDescription()}catch(e){if(i>4||pc.signalingState==='closed')throw e;await new Promise(f=>setTimeout(f,200*(i+1)))}};
function peerConn(ice,send){const pc=new RTCPeerConnection({iceServers:[...(Array.isArray(ice)?ice:[]),...STUN],iceTransportPolicy:N.relayOnly?'relay':'all'});
 pc.seenL=[];pc.seenR=[];pc.onicecandidate=e=>{if(e.candidate&&e.candidate.candidate)cand(pc.seenL,e.candidate.candidate),send({candidate:e.candidate.candidate,sdpMid:e.candidate.sdpMid,sdpMLineIndex:e.candidate.sdpMLineIndex})};
 const wait=[];pc.sig=async s=>{try{if(s.candidate)cand(pc.seenR,s.candidate);if(s.sdp){for(const l of String(s.sdp).split('\n'))if(l.startsWith('a=candidate:'))cand(pc.seenR,l);await pc.setRemoteDescription({type:s.type,sdp:s.sdp});if(s.type==='offer'){await describe(pc);send({type:pc.localDescription.type,sdp:pc.localDescription.sdp})}for(const c of wait.splice(0))await pc.addIceCandidate(c)}
  else if(pc.remoteDescription)await pc.addIceCandidate(s);else if(wait.length<40)wait.push(s)}catch(e){console.warn('net signal',e.message)}};return pc}
const UNREL={ordered:false,maxRetransmits:0,negotiated:true,id:1},REL={ordered:true,negotiated:true,id:2};
function put(c,data){if(!c||c.readyState!=='open')return;if(c.id===1&&c.bufferedAmount>60000)return; // a slow line drops old states instead of queueing them
 c.send(data);const s=N.stats;s.out=(s.out||0)+(data.byteLength||data.length);s.msgs=(s.msgs||0)+1}

// ================= HOST =================
// A room outlives its matches. phase 'lobby': everyone is connected and the host picks the map; phase 'play': a match runs
N.host=async function(){noOffer();if(A.isRunning()&&(A.range||A.player.foot))throw new Error('Be in a tank in a normal match first.');N.leave();N.mode='host';N.who=new Map();N.nid=1;if(A.isRunning())begin();else N.phase='lobby';
 try{await N.recode()}catch(e){N.leave();throw e}if(N.phase==='lobby')lobbyShow();return N.code};
N.recode=async()=>{const old=N.ws;N.ws=null;N.code=null;if(old&&N.peers.some(p=>p.via===old))say(old,{t:'lock',open:false});else if(old)try{old.close()}catch(e){}let w0=null;const{w,m}=await connect('/host',m=>{if(m.t==='gone'||m.t==='closed')for(const p of N.peers.slice())if(p.via===w0&&(m.t==='closed'||p.wid===m.id))dropPeer(p);if(N.ws===w0)hostSig(m)});if(N.mode!=='host'){w.close();return}if(m.t!=='code')throw new Error('No code came back.');w0=N.ws=w;w.bin=b=>{if(b.byteLength<7)return;const id=new DataView(b).getUint16(0),p=N.peers.find(q=>q.via===w&&q.wid===id);if(p)p.pipe.take(b)};N.ice=m.ice;N.code=m.code;for(const p of N.peers)p.old=true;ui()};
const eraOf=k=>((A.mapEntry&&A.mapEntry(k)||{}).era)==='vn'?'vn':'ww2',setEra=k=>{A.sel.era=A.era=eraOf(k)};
function begin(){limits(true);N.ships=0;N.gen=1;N.ev=[];N.tickT=0;N.tickN=0;N.changed=new Set();N.M=A.M;for(const t of A.tanks)fresh(t);N.phase='play';if(A.dropMatch)A.dropMatch()}
const tellAll=o=>{for(const p of N.peers)if(p.hi)reply(p,{...o,id:p.id})},lobbyMsg=()=>({t:'lobby',end:!!A.ended,map:A.sel.map,go:!!N.starting,on:N.phase==='play',L:[[0,cleanName(N.name),N.phase==='play'?A.player.key||'':A.sel.veh,hostSide()],...N.peers.filter(p=>p.hi).map(p=>[p.id,p.name,p.pick||'',p.side])]});
const SIDES=['US','GER'],hostSide=()=>N.phase==='play'?A.playerTeam:A.sel.team,tellWaiting=()=>{for(const p of N.peers)if(p.wait)reply(p,{...lobbyMsg(),id:p.id})};
// a new friend starts on the side with fewer players, and can change it
const emptier=p=>{const n=tm=>N.peers.filter(q=>q!==p&&q.hi&&q.side===tm).length+(hostSide()===tm?1:0);return n(other(hostSide()))<n(hostSide())?other(hostSide()):hostSide()};
// the round is over, or the host went back to the menu: everyone stays connected
function hostLobby(){if(N.mode!=='host'||N.phase!=='play')return;N.phase='lobby';limits(false);for(const p of N.peers){const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p){t.net=null;delete t.update}p.ready=p.wait=false;p.idx=null;p.q=[];clearTimeout(p.to)}tellAll(lobbyMsg());lobbySoon()}
N.start=async()=>{if(N.mode!=='host'||N.phase!=='lobby'||N.starting)return;N.starting=true;tellAll(lobbyMsg());lobbyHide();if(A.ended)lobby0.call(A);A.sel.foot=null;setEra(A.sel.map);let good=false;try{good=await A.deploy()}catch(e){}N.starting=false;if(N.mode!=='host')return;
 if(!good){tellAll(lobbyMsg());lobbyShow();return note('The map did not load. Try again or pick another.','bad')}begin();ui();for(const p of N.peers)if(p.hi)welcome(p)};
function welcome(p){p.wait=false;p.team=p.side;p.ready=false;p.idx=null;p.q=[];p.seq=0;p.pts=0;p.credit=0;clearTimeout(p.to);p.to=setTimeout(()=>{if(!p.ready&&N.phase==='play')dropPeer(p)},90000);
 reply(p,{t:'welcome',map:A.sel.map,seed:A.mapSeed,lay:Number.isInteger(A.layout)?A.layout:null,team:p.team,wx:A.weather&&A.weather.name||null,id:p.id})}
function hostSig(m){if(N.mode!=='host')return;if(m.t==='stale'){N.code=null;ui();return}if(m.t==='closed'){N.code=null;N.ws=null;ui();lobbyFill();return} // friends already in the match stay
 const p=N.peers.find(q=>q.wid===m.id&&!q.old);
 if(m.t==='gone'){if(p&&!p.hi)setTimeout(()=>{if(!p.hi)dropPeer(p)},3000);return} // they gave up: the seat is free again
 if(m.t==='knock'){if(!Number.isInteger(m.id)||N.peers.length>=N.max-1){say(N.ws,{t:'no',id:m.id});return}addPeer(m.id)}
 else if(m.t==='relay'&&p&&!p.via)goRound(p);
 else if(m.t==='sig'&&p&&m.s)p.pc.sig(m.s)}
function goRound(p){const u=p.u,r=p.r;p.via=N.ws;p.hi=false;p.pipe=pipe(N.ws,45,p.wid);p.u=p.pipe.u;p.r=p.pipe.r;p.u.onmessage=u.onmessage;p.r.onmessage=r.onmessage;u.onmessage=r.onmessage=r.onclose=p.pc.onconnectionstatechange=null;try{p.pc.close()}catch(e){}ui()}
function addPeer(wid){const id=N.nextId=(N.nextId||0)%200+1,p={id,wid,name:'Player',q:[],seq:0,credit:0,starve:0,lag:0.15,seen:now(),pts:0,bad:0,ready:false,uOk:bucket(60,30),rOk:bucket(4,10),t0:now(),inBytes:0};N.peers.push(p);
 p.pc=peerConn(N.ice,s=>say(N.ws,{t:'sig',id:wid,s}));p.u=p.pc.createDataChannel('u',UNREL);p.r=p.pc.createDataChannel('r',REL);p.u.binaryType='arraybuffer';
 const guard=(ok,f)=>e=>{if(!ok()||p.dead){strike(p);return}p.inBytes+=e.data.byteLength||e.data.length||0;try{f(p,e.data)}catch(x){strike(p)}};
 const iu=lagged(guard(p.uOk,onInput)),ir=lagged(guard(p.rOk,onAsk),true);p.u.onmessage=iu;p.r.onmessage=ir;
 p.r.onclose=()=>dropPeer(p);p.pc.onconnectionstatechange=()=>{if(/failed|closed/.test(p.pc.connectionState))dropPeer(p)};
 p.to=setTimeout(()=>{if(!p.hi)dropPeer(p)},40000);ui();
 describe(p.pc).then(()=>say(N.ws,{t:'sig',id:wid,s:{type:'offer',sdp:p.pc.localDescription.sdp}}))}
function strike(p){if(++p.bad>40)dropPeer(p)} // a broken or hostile page is dropped
function dropPeer(p){if(p.dead)return;p.dead=true;clearTimeout(p.to);if(p.via)say(p.via,{t:'no',id:p.wid});N.peers=N.peers.filter(q=>q!==p);try{p.pc.close()}catch(e){}
 const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p){t.net=null;delete t.update;t.throttle=t.steer=0;t.mg=false;N.ev.push(['T',...row(p.idx)])}
 if(N.mode==='host'){if(N.phase==='lobby'&&p.hi&&!p.why)note(p.name+' left','bad');else if(p.ready)note(p.name+' left. The AI has their tank.','bad');else if(!p.why)note(p.hi?p.name+' could not get in. Ask them to try again.':'A friend could not get in. '+reason(p.pc,'Your','Their'),'bad');if(N.phase==='lobby')tellAll(lobbyMsg())}ui();lobbyFill()}
N.kick=id=>{const p=N.peers.find(q=>q.id===id);if(p)dropPeer(p)};
const turnAway=(p,why)=>{p.why=why;reply(p,{t:'no',why});note(p.name+' could not get in: '+WHYNO[why],'bad');setTimeout(()=>dropPeer(p),1000)};
const fresh=t=>{do N.gen=(N.gen%250)+1;while(A.tanks.some(o=>o!==t&&o.gen===N.gen));t.gen=N.gen;t.hist=[];t._e={}};
const row=i=>{const t=A.tanks[i];return[i,t.key,t.team,t.slot,t.gen,t.net?t.net.id:t.isPlayer?0:-1,t.net?t.net.name:t.isPlayer?cleanName(N.name):'',r2(t.pos.x),r2(t.pos.z),r3(t.yaw)]};
// may this side drive this tank here, and can the player pay for it?
function keyOk(k,team,pts){const V=window.VEH;if(typeof k!=='string'||!Object.prototype.hasOwnProperty.call(V,k))return false;const v=V[k];
 return v.team===team&&(v.era||'ww2')===A.era&&!v.apc&&(team!=='US'||(v.nat||'US')===(A.allies||'US'))&&(window.PH.cost[v.cls]||0)<=pts}
const pickOk=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(window.VEH,k)?k:'';
const reply=(p,o)=>put(p.r,JSON.stringify(o));
function onAsk(p,d){if(typeof d!=='string'||d.length>300)return strike(p);const m=JSON.parse(d);if(!m||typeof m!=='object')return strike(p);p.seen=now();
 if(m.t==='hello'&&!p.hi){p.hi=true;p.name=cleanName(m.name);if(p.name==='Player')p.name='Player '+(p.id+1);if(m.rules!==rules())return turnAway(p,1);p.pick=pickOk(m.key);p.side=emptier(p);if(N.phase==='lobby'){note(p.name+' joined the lobby');tellAll(lobbyMsg());ui();lobbyFill()}else{note(p.name+' is picking a side...');p.wait=true;tellWaiting();ui()}}
 else if(m.t==='here'&&p.hi);
 else if(m.t==='pick'&&p.hi){p.pick=pickOk(m.key);if(SIDES.includes(m.side))p.side=m.side;if(N.phase==='lobby'){tellAll(lobbyMsg());lobbyFill()}else tellWaiting()}
 else if(m.t==='go'&&p.wait){if(N.phase==='play')welcome(p)}
 else if(m.t==='ready'&&p.hi&&!p.ready){if(N.phase!=='play'||p.idx!=null)return;if(m.map!==mapHash())return turnAway(p,2);
  const i=A.tanks.findIndex(t=>t.team===p.team&&!t.net&&!t.isPlayer&&!t.v.apc);if(i<0)return turnAway(p,3);
  p.idx=i;give(p,keyOk(m.key,p.team,0)?m.key:A.eraDefault(p.team),true);
  reply(p,{t:'state',roster:A.tanks.map((t,j)=>row(j)),tun:((A.vnLife||{}).tun||[]).map(t=>[r2(t.x),r2(t.z)]),ships:((A.helis&&A.helis.state||{}).list||[]).filter(h=>h.nid&&SST.indexOf(h.st)>=0).map(shipRow),at:Math.round(A.time*1000),solids:[...N.changed].map(o=>[o.nid,o.alive?Math.max(1,Math.round(o.hp)):0]),you:i});p.ready=true;p.seen=now();note(p.name+' joined your match'+(p.team===A.playerTeam?'':', on the other side'));ui()}
 else if(m.t==='spawn'&&p.hi){if(!p.ready)return;const t=A.tanks[p.idx];if(t.alive||t.deadT<1.5||!keyOk(m.key,p.team,p.pts))return;p.pts-=window.PH.cost[window.VEH[m.key].cls]||0;give(p,m.key)}
 else strike(p)}
// puts the player in a new tank at their base
// a clear spot beside the host's tank, unless the host is down or in a fight
function beside(){const h=A.player;if(!h||!h.alive||h.foot||A.tanks.some(t=>t.alive&&t.team!==h.team&&Math.hypot(t.pos.x-h.pos.x,t.pos.z-h.pos.z)<150))return null;const near=[];
 for(let k=0;k<48;k++){const d=11+4*(k>>3),a=h.yaw+Math.PI/2+(k&7)*Math.PI/4,x=h.pos.x+Math.sin(a)*d,z=h.pos.z+Math.cos(a)*d;if(Math.abs(x)>A.HALF-20||Math.abs(z)>A.HALF-20||Math.abs(A.H(x,z)-A.H(h.pos.x,h.pos.z))>3)continue;
  if(A.tanks.some(t=>Math.hypot(t.pos.x-x,t.pos.z-z)<9))continue;A.solidsNear(x,z,14,near);if(near.some(o=>o.alive&&Math.hypot(o.x-x,o.z-z)<Math.hypot(o.hx||1,o.hz||1)+4.5))continue;return{x,z,yaw:h.yaw}}return null}
function put2(t,at){t.pos.set(at.x,A.H(at.x,at.z),at.z);t.yaw=at.yaw;t.aimYaw=at.yaw+(t.tur||0);t.sync()}
function give(p,key,first){const i=p.idx,o=A.tanks[i],pick=A.pickBot;A.pickBot=()=>key;let t;try{o.net=null;t=respawn0(o)}finally{A.pickBot=pick}
 {const at=first&&p.team===A.playerTeam&&beside();if(at)put2(t,at)}t.net=p;p.q.length=0;p.lastHE=false;p.starve=0;t.update=netUpdate;fresh(t);N.ev.push(['T',...row(i)])}
// ---- a friend's controls: [1][u32 the moment they were looking at, ms][u32 first frame number][u8 n] then n frames of 10 bytes ----
const B={FIRE:1,MG:2,HE:4,REP:8,SMOKE:16,EXT:32,MILS:64,WP:128};
function onInput(p,d){if(!(d instanceof ArrayBuffer)||d.byteLength<10||d.byteLength>10+WIN*10)return strike(p);const v=new DataView(d);if(v.getUint8(0)!==1)return strike(p);const n=v.getUint8(9);
 if(n<1||n>WIN||d.byteLength!==10+n*10)return strike(p);if(!p.ready)return;p.seen=now();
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
  const am=f.f&B.WP&&A.wp&&A.wp.has(t.v)?'WP':f.f&B.HE?'HE':'AP';if(am!==t.ammo){t.ammo=am;t.reloadT=Math.max(t.reloadT,t.v.reload*0.5)}
  if(f.f&B.REP)t.startRepair();if(f.f&B.SMOKE)t.fireSmoke();if(f.f&B.EXT)t.extinguish();if(f.f&B.FIRE)t.fireMain();
  drive(t,f);t.mg=!!(f.f&B.MG);runAs(t,f.dt)}
 if(ran)p.starve=0;else if((p.starve+=dt)>0.5){t.throttle=t.steer=0;t.mg=false;runAs(t,dt)}} // nobody answers: the tank stops, but still burns, reloads and can be hit
const bot0=A.updateBot;A.updateBot=function(t,dt){if(t.net)return;return bot0.apply(this,arguments)};
const respawn0=A.respawn;A.respawn=function(t){if(N.mode==='guest'){if(t===A.player&&!t.alive)put(N.r,JSON.stringify({t:'spawn',key:A.nextKey||t.key}));return t}
 if(t.net)return t; // stays down until its player picks a tank
 const n=respawn0.apply(this,arguments);if(N.mode==='host'){fresh(n);N.ev.push(['T',...row(A.tanks.indexOf(n))])}return n};
// ---- the host checks a friend's shell against the tanks as that friend saw them ----
const shells0=A.updateShells;A.updateShells=function(dt){if(N.mode!=='host'||N.phase!=='play'||!N.peers.length||!A.shells.some(s=>s.owner&&s.owner.net))return shells0(dt);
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
 if(i>=0)N.ev.push(['S',i,k,...[p.x,p.y,p.z,vel.x,vel.y,vel.z].map(r2),cal,A.wp&&A.wp._W.firing===owner?1:0]);return s};
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
let apply=false,ownRun=false; // guest: true while a change ordered by the host is carried out; true while your own tank moves
const kill0=A.kill;A.kill=function(t,by){if(N.mode==='guest'&&!apply)return;const was=t.alive;
 if(N.mode==='host'&&was&&by&&by.net&&by.team!==t.team){by.net.pts++;A.bank[by.team]=(A.bank[by.team]||0)-1}
 const r=kill0.apply(this,arguments);
 if(N.mode&&was&&!t.alive){if(N.mode==='host')N.ev.push(['K',A.tanks.indexOf(t),by?A.tanks.indexOf(by):-1]);const f=A.feed[0],nm=x=>x?x.isPlayer?'You':x.pname||(x.net&&x.net.name)||x.v.name:'';if(f)f.txt=(by?nm(by)+' ':'')+'destroyed '+(t.isPlayer?'you':nm(t))}return r};
const report0=A.report;A.report=function(r){if(N.mode==='guest'&&!apply){if(r.shooter===A.player)N.stats.sawHit=(N.stats.sawHit||0)+1;return}if(N.mode==='host'){const s=A.tanks.indexOf(r.shooter),g=A.tanks.indexOf(r.target);
 if(s>=0&&g>=0)N.ev.push(['R',s,g,Math.max(0,ZONES.indexOf(r.zone)),Math.max(0,FACES.indexOf(r.face)),r.res||0,Math.round(r.dmg||0),Math.max(0,KINDS.indexOf(r.kind)),r.pen?1:0,r.ob||0,r.spill?1:0,r.fire?1:0,r.pct?1:0,...(r.split?[r.split.turret,r.split.track,r.split.hull].map(x=>Math.round(x)||0):[0,0,0])])}return report0.apply(this,arguments)};
const solid0=A.damageSolid;A.damageSolid=function(o,dmg,x,y,z,he){if(N.mode==='guest'&&!apply&&!(ownRun&&o.kind==='wall'))return;const w=o&&o.fwd||o;
 if(N.mode==='host'&&o&&o.alive&&w.nid!=null){N.changed.add(w);N.ev.push(['D',w.nid,Math.round(dmg),r2(x),r2(y),r2(z),he?1:0])}return solid0.apply(this,arguments)};
for(const k of['killInf','cdrHit','civKill','lampHit'])if(A[k]){const f=A[k];A[k]=function(){if(N.mode==='guest'&&!apply)return;return f.apply(this,arguments)}}
const fire0=TP.startFire;TP.startFire=function(){if(N.mode==='guest'&&!apply)return false;return fire0.apply(this,arguments)};
const smoke0=TP.fireSmoke;TP.fireSmoke=function(){const r=smoke0.apply(this,arguments);if(r&&N.mode==='host')N.ev.push(['F',A.tanks.indexOf(this)]);return r};
const points0=A.updatePoints;A.updatePoints=function(){if(N.mode!=='host')return points0.apply(this,arguments);const was=A.M.points.map(p=>p.owner),r=points0.apply(this,arguments);
 A.M.points.forEach((p,i)=>{if(p.owner&&p.owner!==was[i])for(const q of N.peers)if(q.team===p.owner)q.pts++});return r};
if(A.apcStep){const f=A.apcStep;A.apcStep=function(){if(N.mode!=='host'||N.phase!=='play')return f.apply(this,arguments);const was=A.tanks.slice();f.apply(this,arguments); // carriers join and leave the list of tanks
 for(let i=was.length-1;i>=0;i--)if(A.tanks.indexOf(was[i])<0)N.ev.push(['X',i]);A.tanks.forEach((t,i)=>{if(was.indexOf(t)<0){fresh(t);N.ev.push(['T',...row(i)])}})}}
let inInf=false;{const f=A.updateInf;A.updateInf=function(){inInf=true;try{return f.apply(this,arguments)}finally{inInf=false}};const b=A.burst;A.burst=function(k,x,y,z,s){if(inInf&&k==='he'&&N.mode==='host'&&N.phase==='play')N.ev.push(['B',r2(x),r2(y),r2(z),r2(s||1)]);return b.apply(this,arguments)}}
if(A.spawnInf){const f=A.spawnInf;A.spawnInf=function(){return N.mode==='guest'&&N.up?null:f.apply(this,arguments)}} // on a friend's side the men come from the host
function hostStep(dt){step0.call(A,dt);if(A.M!==N.M)return;shipsHost();
 for(const t of A.tanks){if(!t.hist)fresh(t);const H=t.hist;H.push({t:A.time,x:t.pos.x,y:t.pos.y,z:t.pos.z,yaw:t.yaw,tur:t.tur});while(H.length>2&&H[1].t<A.time-HIST)H.shift()}
 for(const p of N.peers)if(p.idx!=null){const t=A.tanks[p.idx];if(t&&t.net===p&&t.mesh&&t.alive){const e=t._e;if(e.x===undefined||Math.hypot(e.x-t.pos.x,e.z-t.pos.z)>4){e.x=t.pos.x;e.z=t.pos.z}const k=1-Math.exp(-dt/0.06);e.x+=(t.pos.x-e.x)*k;e.z+=(t.pos.z-e.z)*k;t.mesh.position.x=e.x;t.mesh.position.z=e.z}} // controls arrive in bursts: only the picture is smoothed
 if(A.ended){N.ev.push(['E',['US','GER','draw'].indexOf(A.ended.win),Math.max(0,WHY.indexOf(A.ended.why))])}
 N.tickT+=dt;const send=N.tickT>=1/HZ||A.ended;if(!send)return;N.tickT=Math.min(N.tickT-1/HZ,1/HZ);N.tickN++;
 const live=N.peers.filter(p=>p.ready);if(live.length){const ev=N.ev.length?JSON.stringify({t:'ev',at:Math.round(A.time*1000),ev:N.ev}):null;
  const c=common(N.tickN%INFEVERY===0);for(const p of live){if(ev)put(p.r,ev);put(p.u,stateFor(p,c))}}
 N.ev=[];if(A.ended)hostLobby()}
// ---- the state, 20 times a second: a part for everyone and a part for the one it goes to ----
const buf=new ArrayBuffer(2400),W=new DataView(buf);
function common(withInf){let o=0;const u8=v=>{W.setUint8(o,v);o++},i8=v=>{W.setInt8(o,clamp(Math.round(v),-127,127));o++},u2=v=>{W.setUint16(o,v);o+=2},i2=v=>{W.setInt16(o,clamp(Math.round(v),-32767,32767));o+=2},f4=v=>{W.setFloat32(o,v);o+=4};
 f4(A.timeLeft);u2(A.score.US||0);u2(A.score.GER||0);for(const p of A.M.points){u8(OWN.indexOf(p.owner||null));i8(p.prog*127)}u8(A.hold?OWN.indexOf(A.hold.team):0);u8(A.hold?clamp(Math.ceil(A.hold.left),0,255):0);
 u8(A.tanks.length);A.tanks.forEach((t,i)=>{const H=t.hp,V=t.v.hp;u8(t.gen);u8((t.alive?1:0)|(t.engineFire?2:0)|(t.mg&&t.alive?4:0)|(t.turretOut?8:0)|(t.immobile?16:0)|(t.repairT>0?32:0)|(t.fireSpread?64:0));
  i2(t.pos.x*50);i2(t.pos.z*50);u2(q16(t.yaw));u2(q16(t.tur));i2(t.pitch*20000);i8(t.speed*5);for(const z of['hull','turret','engine','track'])u8(Math.ceil(clamp(H[z]/(V[z]||1),0,1)*255))});
 if(withInf){const L=A.inf.filter(s=>!s.car&&!s.ride).slice(0,60);u8(L.length);for(const s of L){if(!s.nid||s.nM!==A.M){s.nid=N.nid=(N.nid%65000)+1;s.nM=A.M}u2(s.nid);i2(s.x*50);i2(s.z*50);u8(q16(s.yaw||0)>>8);u8((s.team==='US'?1:0)|(s.alive?2:0)|(s.mg?4:0)|((s.engT>0&&!s.cov?s.stance||0:0)<<3)|(s.burst>0?32:0)|(s.hold>0?64:0))}}
 else u8(255);
 if(withInf){const L=(A.civ||[]).slice(0,20);u8(L.length);for(const c of L){if(!c.nid){N.cid=((N.cid||0)%250)+1;c.nid=N.cid}u8(c.nid);u8((c.v&3)|(c.alive?4:0)|(Math.max(0,CIV.indexOf(c.st))<<3));i2(c.x*50);i2(c.z*50);u8(q16(c.yaw)>>8)}}
 return buf.slice(0,o)}
const CIV=['walk','work','flee','cower'];
const OWNB=54;
function stateFor(p,c){const out=new Uint8Array(5+OWNB+c.byteLength),v=new DataView(out.buffer),t=A.tanks[p.idx];let o=0;v.setUint8(o,2);o++;v.setUint32(o,Math.round(A.time*1000));o+=4;
 v.setUint32(o,p.seq);o+=4;for(const x of[t.pos.x,t.pos.z,t.yaw,t.tur,t.pitch,t.speed,t.reloadT,t.repairT,t.repairCd,t.extCd]){v.setFloat32(o,x);o+=4}
 v.setUint16(o,t.apLeft);o+=2;v.setUint16(o,t.heLeft);o+=2;v.setUint8(o,t.mag||0);o++;v.setUint8(o,t.smokeLeft);o++;v.setUint8(o,t.extCharges);o++;v.setUint8(o,t.gen);o++;v.setUint16(o,Math.min(65535,p.pts));o+=2;
 out.set(new Uint8Array(c),5+OWNB);return out.buffer}

// ================= GUEST =================
N.join=async function(code){N.leave();noOffer();code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==8)throw new Error('A code has 8 letters and numbers.');N.mode='guest';N.up=false;N.snaps=[];N.evq=[];N.seq=0;N.pend=[];N.hist=[];N.ms=0;N.sendT=0;N.view=null;N.men=new Map();N.err=[];N.who=new Map();N.inMap=false;N.seats=[];N.phase=null;N.stat='Reaching your friend...';
 return new Promise(async(ok,bad)=>{let settled=false;const yes=()=>{settled=true;ok(true)},stop=e=>{const inMap=N.inMap;N.leave();if(inMap&&A.isRunning())A.toLobby();if(settled)tell('You are not in the match',e.message);else bad(e)};try{const{w,m}=await connect('/join?code='+code,m=>{if(N.via===w){if(m.t==='closed'||m.t==='no')N.r.onclose();return}if(N.ws!==w)return;if(m.t==='relay'){if(!N.hi)round();return}if(m.t==='sig'&&m.s)N.pc.sig(m.s);else if(m.t==='no')stop(new Error('The match is full or over.'));else if(m.t==='closed'&&!N.up)N.ws=null});
  N.ws=w;const pc=N.pc=peerConn(m.ice,s=>say(w,{t:'sig',s}));N.u=pc.createDataChannel('u',UNREL);N.r=pc.createDataChannel('r',REL);N.u.binaryType='arraybuffer';
  const uOk=bucket(60,60),rOk=bucket(80,400),ask=()=>{if(N.pc===pc&&!N.hi&&!N.via){N.stat='No direct line. Trying another way...';say(w,{t:'relay'})}};
  const round=()=>{const{u,r}=N,q=pipe(w,60);N.via=w;N.ws=null;w.bin=q.take;for(const k of['onmessage','onopen','onclose']){q.u[k]=u[k];q.r[k]=r[k];u[k]=r[k]=null}pc.onconnectionstatechange=null;pc.close();N.u=q.u;N.r=q.r;N.r.onopen()};setTimeout(ask,12000);
  N.u.onmessage=lagged(e=>{if(uOk()&&N.mode==='guest')try{onState(e.data)}catch(x){N.badState=(N.badState||0)+1}});
  N.r.onmessage=lagged(e=>{if(!rOk()||N.mode!=='guest')return;try{onTell(e.data,yes,stop)}catch(x){console.warn('net',x)}},true);
  N.r.onopen=()=>put(N.r,JSON.stringify({t:'hello',name:cleanName(N.name),rules:rules(),key:A.sel.veh}));
  N.r.onclose=()=>{if(N.pc===pc)lost('The host left, so the match is over.')};pc.onconnectionstatechange=()=>{if(N.pc===pc&&pc.connectionState==='failed'){if(!N.hi)ask();else lost('Lost the connection to the host.')}};
  setTimeout(()=>{if(N.pc===pc&&!N.hi)stop(noWay(pc))},35000)}catch(e){stop(e)}})};
const noWay=pc=>Object.assign(new Error('Your browser and the host\'s could not connect. '+reason(pc,'Your','The host\'s')),{again:true});
function lost(why){if(N.mode!=='guest'||!N.phase)return;N.leave();A.toLobby();N.lastNote=why;tell('You are out of the match',why)}
const WHYNO=['','You and the host have different versions of the game. Both reload the page.','The map came out differently. Both reload the page.','That side has no free tank.'];
function onTell(d,ok,stop){if(typeof d!=='string'||d.length>65536)return;const m=JSON.parse(d);
 if(m.t==='no')return stop(new Error(WHYNO[m.why]||'The host said no.'));
 if(m.t==='lobby'){if(!(window.MAP_LIST||[]).some(x=>x.key===m.map)||!Array.isArray(m.L))return;if(m.end&&N.up){setTimeout(()=>{if(N.mode==='guest')onTell(JSON.stringify({...m,end:false}),ok,stop)},1500);return} // the round's last moments are still being shown
  const first=!N.phase,was=N.phase;N.hi=true;N.heard=now();N.phase='lobby';N.up=false;N.myId=m.id;N.room={map:m.map,go:m.go===true,on:m.on===true};
  if(first){N.keep={...A.sel};if(N.ws){const w=N.ws;N.ws=null;w.close()}}
  N.seats=m.L.slice(0,8).filter(q=>Array.isArray(q)&&Number.isInteger(q[0])).map(q=>[q[0],cleanName(q[1]),pickOk(q[2]),SIDES.includes(q[3])?q[3]:'US']);{const me=N.seats.find(q=>q[0]===m.id);if(me&&!first&&now()-(N.sideAt||-9)<3)me[3]=N.side;else N.side=me?me[3]:'US'}
  if(was==='play'){N.who=new Map();if(A.isRunning())lobby0.call(A);lobbySoon()}else if(first){lobbyShow();ok(true)}else lobbyFill();ui();return}
 if(m.t==='welcome'&&(!N.hi||N.phase==='lobby')){lobbyHide();if(A.ended)lobby0.call(A);N.phase='play';N.up=false;N.sky={};N.civ=new Map();N.heard=now();N.snaps=[];N.evq=[];N.seq=0;N.pend=[];N.hist=[];N.ms=0;N.sendT=0;N.view=null;N.men=new Map();N.who=new Map();if(!(window.MAP_LIST||[]).some(x=>x.key===m.map)||!OWN.includes(m.team)||!m.team||!Number.isInteger(m.seed))return stop(new Error('bad welcome'));N.hi=true;N.id=m.id;N.seed=m.seed>>>0;N.lay=Number.isInteger(m.lay)&&m.lay>=0&&m.lay<64?m.lay:null;if(!N.keep)N.keep={...A.sel};
  const T0=freeTanks(m.map,m.team),key=T0.includes(A.sel.veh)?A.sel.veh:T0[0]||null;Object.assign(A.sel,{map:m.map,team:m.team,foot:null});if(key)A.sel.veh=key;setEra(m.map);limits(true);N.inMap=true;N.stat='Loading the map...';const pc0=N.pc;A.resumeWx=typeof m.wx==='string'&&/^[a-z0-9_]{1,20}$/i.test(m.wx)?m.wx:null;
  A.deploy().then(good=>{N.seed=N.lay=null;A.resumeWx=null;if(N.mode!=='guest'||N.pc!==pc0){if(good&&!N.mode&&A.isRunning())A.toLobby();return}if(!good)return stop(new Error('The map did not load.'));N.M=A.M;for(const s of A.inf)if(s.mesh)A.scene.remove(s.mesh);A.inf=[];for(const c of A.civ||[])if(c.mesh)A.freeMesh(c.mesh);A.civ=[];N.civ=new Map();N.sky={};N.off=null;N.ht=null;N.side=m.team;if(A.vnLife)A.vnLife.on=false;A.shells=[];put(N.r,JSON.stringify({t:'ready',map:mapHash(),key:key||A.sel.veh}));N.stat='Taking your place in the match...';setTimeout(()=>{if(N.pc===pc0&&!N.up)stop(new Error('The host did not answer.'))},30000)})}
 else if(m.t==='state'&&N.phase==='play'&&!N.up){if(!Array.isArray(m.roster)||m.roster.length<A.tanks.length||m.roster.length>MAXT||!Array.isArray(m.solids))return stop(new Error('bad state'));
  apply=true;try{for(const s of m.solids){const o=N.solids[s[0]];if(!o||!fin(s[1]))continue;if(s[1]>0)o.hp=s[1];else if(o.alive)solid0(o,1e7,o.x,o.y,o.z)}}finally{apply=false}
  N.you=m.you;for(const r of m.roster)setTank(r);if(Array.isArray(m.tun)&&A.vnLife){const P=A.vnLife.props||[];P.forEach((g,i)=>{const t=m.tun[i];if(Array.isArray(t)&&fin(t[0],t[1]))g.position.set(t[0],A.H(t[0],t[1]),t[1]);else g.visible=false})}
  if(Array.isArray(m.ships)&&fin(m.at))for(const q of m.ships.slice(0,2))if(Array.isArray(q))shipMsg(q,m.at/1000);N.up=true;N.heard=now();N.t0=now();if(N.ws){const w=N.ws;N.ws=null;w.close()}ui();ok(true)}
 else if(m.t==='ev'&&N.phase==='play'&&Array.isArray(m.ev)&&m.ev.length<400&&fin(m.at)){for(const e of m.ev)if(Array.isArray(e)&&e[0]==='H'&&N.up)try{shipMsg(e.slice(1),m.at/1000)}catch(x){console.warn('net ship',x)}N.evq.push(m)}}
function setTank(r){const[i,key,team,slot,gen,who,name,x,z,yaw]=r;if(!Number.isInteger(i)||i<0||i>A.tanks.length||i>=MAXT||!Object.prototype.hasOwnProperty.call(window.VEH,key)||(team!=='US'&&team!=='GER')||!Number.isInteger(slot)||slot<0||slot>9)return;
 const o=A.tanks[i]||{},me=who===N.id;if(!o.v&&!window.VEH[key].apc)return;people(i,who,name);if(o.gen===gen&&o.key===key){o.pname=who>=0?cleanName(name):'';return}
 if(o.mesh)A.scene.remove(o.mesh);if(o.flyTur){A.scene.remove(o.flyTur);A.flying=A.flying.filter(f=>f.o!==o.flyTur)}
 const n=A.spawnTank(key,team,me,slot);A.tanks.pop();A.tanks[i]=n;n.gen=gen;if(fin(x,z,yaw)&&Math.abs(x)<A.HALF&&Math.abs(z)<A.HALF)put2(n,{x,z,yaw:wrap(yaw)});n.pname=who>=0?cleanName(name):'';n.extCharges=me?n.extCharges:0;
 if(me){A.player=n;N.hist=[];N.pend=[];N.flags=0;own(n);A.nextKey=null;A.uiSpawn();const d=document.getElementById('dead');if(d)d.classList.add('hide')}}
// who sits in which tank, from the host's list: tells you when someone comes or goes
function people(i,who,name){for(const[id,q]of N.who)if(q.i===i&&id!==who){N.who.delete(id);if(N.up)note(q.name+' left. The AI has their tank.','bad')}
 if(!Number.isInteger(who)||who<0||who===N.id)return;const had=N.who.has(who);N.who.set(who,{i,name:cleanName(name)});if(!had&&N.up)note(cleanName(name)+' joined')}
// your own tank acts at once; the same frame number carries the order to the host
function own(t){const f=(name,bit)=>{const g=TP[name];t[name]=function(){const r=g.apply(this,arguments);if(r!==false)N.flags|=bit;return r}};f('fireMain',B.FIRE);f('startRepair',B.REP);f('fireSmoke',B.SMOKE);f('extinguish',B.EXT)}
function ownFrame(p,ms){const q=v=>Math.round(clamp(v||0,-1,1)*127),fr={seq:++N.seq,ms,th:q(p.throttle),st:q(p.steer),ay:q16(p.aimYaw),ap:clamp(Math.round(p.aimPitch*20000),-32767,32767),mils:clamp(Math.round(p.mils||0),0,65535),
  f:(N.flags||0)|(p.mg?B.MG:0)|(p.ammo==='HE'?B.HE:p.ammo==='WP'?B.WP:0)|(p.milsMode?B.MILS:0)};N.flags=0;
 p.throttle=fr.th/127;p.steer=fr.st/127;p.aimYaw=u16(fr.ay);p.aimPitch=fr.ap/20000;ownRun=true;try{upd.call(p,ms/1000)}finally{ownRun=false} // drives on exactly the numbers that are sent
 N.pend.push(fr);if(N.pend.length>WIN)N.pend.shift();N.hist.push({at:now(),seq:fr.seq,x:p.pos.x,z:p.pos.z,yaw:p.yaw,tur:p.tur,pitch:p.pitch,speed:p.speed,reloadT:p.reloadT,repairT:p.repairT,repairCd:p.repairCd,extCd:p.extCd,apLeft:p.apLeft,heLeft:p.heLeft,mag:p.mag,smokeLeft:p.smokeLeft,extCharges:p.extCharges});if(N.hist.length>240)N.hist.shift()}
function sendInput(){const L=N.pend;if(!L.length)return;const b=new ArrayBuffer(10+L.length*10),v=new DataView(b);v.setUint8(0,1);v.setUint32(1,Math.max(0,Math.round((N.view||0)*1000)));v.setUint32(5,L[0].seq);v.setUint8(9,L.length);
 L.forEach((f,i)=>{const o=10+i*10;v.setUint8(o,f.ms);v.setInt8(o+1,f.th);v.setInt8(o+2,f.st);v.setUint8(o+3,f.f);v.setUint16(o+4,f.ay);v.setInt16(o+6,f.ap);v.setUint16(o+8,f.mils)});put(N.u,b)}
function onState(d){if(!(d instanceof ArrayBuffer)||d.byteLength<5+OWNB+18||d.byteLength>2400||!N.up)return;const v=new DataView(d);if(v.getUint8(0)!==2)return;let o=1;const f4=()=>{const x=v.getFloat32(o);o+=4;if(!isFinite(x))throw new Error('number');return x},u8=()=>v.getUint8(o++),i8=()=>v.getInt8(o++),u2=()=>{o+=2;return v.getUint16(o-2)},i2=()=>{o+=2;return v.getInt16(o-2)},u4=()=>{o+=4;return v.getUint32(o-4)};
 const s={t:u4()/1000,at:now()};N.inB=(N.inB||0)+d.byteLength;if(N.snaps.length&&s.t<=N.snaps[N.snaps.length-1].t)return; // late or doubled
 const me={ack:u4()};for(const k of['x','z','yaw','tur','pitch','speed','reloadT','repairT','repairCd','extCd'])me[k]=f4();me.apLeft=u2();me.heLeft=u2();me.mag=u8();me.smokeLeft=u8();me.extCharges=u8();me.gen=u8();me.pts=u2();
 s.left=f4();s.us=u2();s.ger=u2();s.pts=A.M.points.map(()=>[OWN[u8()]||null,i8()/127]);s.hold=[OWN[u8()]||null,u8()];const n=u8();if(n<10||n>MAXT)return;s.tanks=[];s.gen=new Map();
 for(let i=0;i<n;i++){const q={gen:u8(),f:u8(),x:i2()/50,z:i2()/50,yaw:u16(u2()),tur:u16(u2()),pitch:i2()/20000,speed:i8()/5,hp:[u8()/255,u8()/255,u8()/255,u8()/255]};s.tanks.push(q);s.gen.set(q.gen,q)}
 const k=u8();if(k!==255){s.inf=[];for(let i=0;i<k;i++)s.inf.push({id:u2(),x:i2()/50,z:i2()/50,yaw:u8()/256*PI2,f:u8()});const c=u8();s.civ=[];for(let i=0;i<Math.min(c,20);i++)s.civ.push({id:u8(),f:u8(),x:i2()/50,z:i2()/50,yaw:u8()/256*PI2})}
 N.heard=now();N.snaps.push(s);if(N.snaps.length>40)N.snaps.shift();fix(me,s)}
// compares your tank with the host's at the same frame number and takes out the difference, a bit at a time
function fix(m,s){const p=A.player;while(N.pend.length&&N.pend[0].seq<=m.ack)N.pend.shift();if(!p.isPlayer||p.gen!==m.gen)return;A.myPoints=m.pts;const mine=s.tanks[N.you];if(mine&&mine.gen===p.gen){hp(p,mine);p.engineFire=!!(mine.f&2);p.fireSpread=!!(mine.f&64)}
 while(N.hist.length&&N.hist[0].seq<m.ack)N.hist.shift();const h=N.hist[0];if(!h||h.seq!==m.ack||!p.alive)return;{const o=s.t-h.at;N.off=N.off==null||Math.abs(o-N.off)>1?o:N.off+(o-N.off)*0.05}const far=Math.hypot(m.x-h.x,m.z-h.z);N.err.push(far);if(N.err.length>4000)N.err.shift();
 const add=(k,e)=>{p[k]+=e;for(const q of N.hist)q[k]+=e},snap=far>5,K=snap?1:0.25;const ex=(m.x-h.x)*K,ez=(m.z-h.z)*K;if(Math.hypot(ex,ez)>0.002){p.pos.x+=ex;p.pos.z+=ez;for(const q of N.hist){q.x+=ex;q.z+=ez}}if(snap)N.stats.snaps=(N.stats.snaps||0)+1;
 for(const k of['yaw','tur'])add(k,wrap(m[k]-h[k])*K);for(const k of['pitch','speed'])add(k,(m[k]-h[k])*K);
 for(const k of['reloadT','repairT','repairCd','extCd'])if(Math.abs(m[k]-h[k])>0.12)add(k,m[k]-h[k]);for(const k of['apLeft','heLeft','mag','smokeLeft','extCharges'])if(m[k]!==h[k])add(k,m[k]-h[k]);
 for(const k of['reloadT','repairT','repairCd','extCd'])p[k]=Math.max(0,p[k])}
function hp(t,s){['hull','turret','engine','track'].forEach((z,i)=>{t.hp[z]=s.hp[i]*(t.v.hp[z]||0)});t.turretOut=!!(s.f&8);t.immobile=!!(s.f&16)}
// the moment everyone else is shown at: the newest state, minus a little more than the line's own unevenness
function clock(dt){const S=N.snaps;if(!S.length)return false;const L=S.slice(-20).map(s=>s.at-s.t),mn=Math.min(...L),late=L.map(x=>x-mn).sort((a,b)=>a-b)[Math.floor(L.length*0.95)];N.delay=(N.delay||0.1)+((0.075+late)-(N.delay||0.1))*0.05;
 const want=now()-mn-N.delay;if(N.view==null||Math.abs(want-N.view)>0.5)N.view=want;else N.view+=dt*(1+clamp((want-N.view)*2,-0.12,0.12));return true}
function guestStep(dt){A.time+=dt;if(N.phase!=='play')return;if(!N.up||A.M!==N.M)return;if(!clock(dt))return;const S=N.snaps,p=A.player;
 N.ms+=dt*1000;while(N.ms>=1){const ms=Math.min(50,Math.floor(N.ms));N.ms-=ms;if(p.alive)ownFrame(p,ms);else upd.call(p,ms/1000)}
 if((N.sendT+=dt)>=SEND){N.sendT=Math.min(N.sendT-SEND,SEND);sendInput()}
 while(N.evq.length&&N.evq[0].at/1000<=N.view)for(const e of N.evq.shift().ev){apply=true;try{event(e)}catch(x){console.warn('net event',x)}finally{apply=false}if(A.ended)return finish()}
 // the two states around that moment
 let i=S.length-1;while(i>0&&S[i].t>N.view)i--;const a=S[i],b=S[i+1]||null,k=b?clamp((N.view-a.t)/(b.t-a.t),0,1):0,ex=b?0:clamp(N.view-a.t,0,0.12);if(!b)N.stats.dry=(N.stats.dry||0)+dt;
 A.tanks.forEach((t,j)=>{if(t===p)return;const x=a.gen.get(t.gen),y=b&&b.gen.get(t.gen);if(!x){if(t.alive)upd.call(t,0);return}const go=y?k:0;
  const px=x.x+(go?(y.x-x.x)*go:Math.sin(x.yaw)*x.speed*ex),pz=x.z+(go?(y.z-x.z)*go:Math.cos(x.yaw)*x.speed*ex),yaw=x.yaw+(go?wrap(y.yaw-x.yaw)*go:0),tur=x.tur+(go?wrap(y.tur-x.tur)*go:0),pit=x.pitch+(go?(y.pitch-x.pitch)*go:0);
  if(!t.alive){upd.call(t,dt);return}hp(t,x);t.engineFire=!!(x.f&2);t.mg=!!(x.f&4);t.repairT=x.f&32?1:0;t.extCharges=0;t.pos.x=px;t.pos.z=pz;t.yaw=yaw;t.tur=tur;t.pitch=pit;t.speed=x.speed;t.throttle=x.speed/t.maxV;t.steer=0;t.aimYaw=yaw+tur;t.aimPitch=pit;
  if(t.repairT>0){t.repairT=1;t.immobile=true}upd.call(t,dt);t.pos.x=px;t.pos.z=pz;t.yaw=yaw;t.tur=tur;t.pitch=pit;t.speed=x.speed;t.sync()});
 men(dt);civs(dt);ships(dt);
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
function gone(i){const o=A.tanks[i];if(!o||i<10||!o.v.apc)return;if(o.mesh)A.scene.remove(o.mesh);if(o.flyTur){A.scene.remove(o.flyTur);A.flying=A.flying.filter(f=>f.o!==o.flyTur)}A.tanks.splice(i,1)}
// villagers walk with the soldiers' states
function civs(dt){const S=N.snaps.filter(s=>s.civ);let i=S.length-1;while(i>0&&S[i].t>N.view)i--;const a=S[i],b=S[i+1];if(!a)return;const k=b?clamp((N.view-a.t)/(b.t-a.t),0,1):0,seen=new Set();
 for(const q of a.civ){seen.add(q.id);let c=N.civ.get(q.id);const v=Math.min(2,q.f&3),st=CIV[q.f>>3&3];if(!c){c={team:'CIV',v,x:q.x,z:q.z,y:0,yaw:q.yaw,alive:true,deadT:0,ph:Math.random()*6,mesh:A.HEADLESS?null:A.poseMesh('CIV','civ'+v)};if(c.mesh){c.mesh.rotation.order='YXZ';A.scene.add(c.mesh)}N.civ.set(q.id,c);A.civ.push(c)}
  if(!(q.f&4)){if(c.alive){c.alive=false;c.lie={dir:1,p:[0,-1.5,-1.5,0,0],y:0,vy:0,vx:0,vz:0}}c.deadT+=dt;if(c.mesh&&A.lieDown)A.lieDown(c,dt);continue}
  const y=b&&b.civ.find(o=>o.id===q.id)||q,m=c.mesh;c.x=q.x+(y.x-q.x)*k;c.z=q.z+(y.z-q.z)*k;c.yaw=q.yaw+wrap(y.yaw-q.yaw)*k;c.y=A.H(c.x,c.z);c.st=st;c.ph+=dt*(st==='flee'?11:st==='walk'?3:2);if(!m)continue;const w=Math.sin(c.ph);m.position.set(c.x,c.y,c.z);m.rotation.set(0,c.yaw,0);
  if(st==='walk')A.setPose(m,0.82,0.05,w*0.4,v===1?-0.9:-w*0.4,-w*0.45,w*0.45);else if(st==='flee')A.setPose(m,0.82,0.3,w*1.1-0.3,-w*1.1-0.3,-w*0.9,w*0.9);else if(st==='work')A.setPose(m,0.76,1.05,-0.95+w*0.2,-0.8-w*0.2,-0.15,0.2);else A.setPose(m,0.4,0.65,-2.7,-2.7,-1.45,-1.45)}
 for(const[id,c]of N.civ)if(!seen.has(id)){if(c.mesh)A.freeMesh(c.mesh);N.civ.delete(id);const j=A.civ.indexOf(c);if(j>=0)A.civ.splice(j,1)}}
// ---- the Hueys that land troops. They fly by the game's own code on both sides; the host sends each new ship, and corrections.
// A friend sees them where they will be when the friend's shot gets to the host, so aiming at one works as it looks ----
const SHIP=['x','y','z','yaw','v','hp','hold','ex','t','vx','vy','vz','wait','ta','fall','roll','pitch','troops','dropped'],SST=['wait','in','land','out','fall'];
const shipRow=h=>[h.nid,SST.indexOf(h.st),h.mode==='tail'?1:0,h.lead?1:0,r2(h.lz[0]),r2(h.lz[1]),r2(h.org[0]),r2(h.org[1]),...SHIP.map(k=>r3(+h[k]||0))];
function shipsHost(){const H=A.helis&&A.helis.state;if(!H||H.M!==A.M)return;for(const h of H.list){if(SST.indexOf(h.st)<0)continue;const first=!h.nid;if(first)h.nid=N.ships=(N.ships||0)%60000+1;if(first||h.nst!==h.st||h.nhp-h.hp>=20||A.time-h.nt>1){N.ev.push(['H',...shipRow(h)]);h.nst=h.st;h.nhp=h.hp;h.nt=A.time}}}
function shipMsg(n,at){const H0=A.helis;if(!H0||!fin(...n)||n.length!==8+SHIP.length||!SST[n[1]]||A.era!=='vn')return;const st=SST[n[1]],q={};SHIP.forEach((k,i)=>{q[k]=n[8+i]});if([q.x,q.z,n[4],n[5],n[6],n[7]].some(v=>Math.abs(v)>5000)||Math.abs(q.y)>3000)return;
 let S=H0.state,h=S&&S.M===A.M&&S.list.find(o=>o.nid===n[0]);
 if(!h){if(S&&S.M===A.M&&S.list.filter(o=>o.st!=='wreck').length>=2)return;const old=new Set(S?S.list:[]);if(!H0.force({n:1}))return;S=H0.state;h=S.list.find(o=>!old.has(o));if(!h)return;h.nid=n[0];h.lead=!!n[3];h.lz=[n[4],n[5]];h.org=[n[6],n[7]];for(const k of SHIP)h[k]=q[k];h.pq=null;h.wait=st==='wait'?q.wait-clamp((N.ht||at)-at,0,1):0;h.nf=1e9;S.next=1e9;
  if(st!=='wait'){H0.update(0.001);if(st!=='fall'){h.st=st;for(const k of SHIP)h[k]=q[k]}}h.trk=[];if(st!=='fall')return}
 h.hp=q.hp;if(st==='land'&&q.hold)h.hold=q.hold;if(h.st==='wreck'||h.st==='off')return;
 if(st==='fall'){if(h.st!=='fall'){H0.shoot(S.list.filter(o=>o.st!=='wreck'&&o.st!=='off').indexOf(h),n[2]?'tail':'kill');for(const k of SHIP)h[k]=q[k];h.trk=[];h.cor=null}return}
 const was=SST.indexOf(h.st),is=n[1];if(is>was){h.st=st;for(const k of SHIP)h[k]=q[k];h.trk=[];h.cor=null;return}
 const p=h.trk&&h.trk.find(o=>o[0]>=at);if(!p)return;const e=[q.x-p[1],q.y-p[2],q.z-p[3]],d=Math.hypot(...e);N.stats.ship=Math.max(N.stats.ship||0,d);if(d>25){h.x+=e[0];h.y+=e[1];h.z+=e[2];h.trk=[];h.cor=null}else h.cor=e}
function ships(dt){const H0=A.helis;if(!H0||A.era!=='vn')return;const want=now()+(N.off!=null?N.off:N.view-now()+0.15);if(N.ht==null||Math.abs(want-N.ht)>1)N.ht=want;const d=dt*(1+clamp((want-N.ht)*2,-0.15,0.15));N.ht+=d;
 for(const s of A.shells)s._hd=1;const S=H0.state;if(S)S.next=1e9;H0.update(d);const S1=H0.state;if(!S1)return;S1.next=1e9;
 for(const h of S1.list){h.nf=1e9;if(!h.nid||h.st==='wreck'||h.st==='off')continue;if(h.cor){const k=Math.min(1,d*3);h.x+=h.cor[0]*k;h.y+=h.cor[1]*k;h.z+=h.cor[2]*k;h.cor=h.cor.map(v=>v*(1-k))}(h.trk=h.trk||[]).push([N.ht,h.x,h.y,h.z]);while(h.trk.length>200)h.trk.shift()}}
// ---- the air war in the distance (napalm, jets, bombers, planes coming down): the host's timer fires, and both sides roll the same dice for that one event ----
const SKY=['nap','crash','jets','heli','carpet','big'];
if(A.ambience&&A.ambience.update){const u0=A.ambience.update,rnd0=Math.random;let S0=null,armed=null;const done=()=>{Math.random=rnd0;armed=null};
 const arm=(k,seed)=>{armed=k;let s=seed>>>0;Math.random=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
 const hook=S=>{S0=S;for(const k of SKY){if(!(k in S.tm2))continue;let v=S.tm2[k];Object.defineProperty(S.tm2,k,{configurable:true,enumerable:true,get:()=>N.mode==='guest'&&N.phase==='play'?(N.sky[k]!=null?0:1e9):v,
  set:x=>{if(armed===k){done();if(N.mode!=='guest')v=x;return}const g=N.mode==='guest'&&N.phase==='play';if(g){if(x<=0&&N.sky[k]!=null){const q=N.sky[k];N.sky[k]=null;arm(k,q)}return}v=x;if(x<=0&&N.mode==='host'&&N.phase==='play'){const q=rnd0()*4294967296>>>0;if(N.peers.length)N.ev.push(['A',SKY.indexOf(k),q]);arm(k,q);N.stats.sky=(N.stats.sky||0)+1}}})}};
 A.ambience.update=function(){const S=A.ambience.state;if(N.mode&&S&&S!==S0&&S.tm2)hook(S);try{return u0.apply(this,arguments)}finally{if(armed)done()}}}
// ---- what is not in multiplayer yet ----
let lt=null,limited=false;function limits(on){if(on===limited)return;limited=on;document.body.classList.toggle('netplay',on);if(on){lt=A.leaveTank;A.leaveTank=()=>{note('Climbing out is not in multiplayer yet','bad');return false}}else A.leaveTank=lt}
if(A.loadFoot){const f=A.loadFoot;A.loadFoot=function(){return limited?Promise.resolve(false):f.apply(this,arguments)}}
{const g=A.ac130;if(g)for(const k of['canCall','call'])if(g[k]){const f=g[k];g[k]=function(){return limited?false:f.apply(this,arguments)}}
 const st=document.createElement('style');st.textContent='body.netplay #dFoot{display:none!important}';document.head.appendChild(st)}
function event(e){if(!Array.isArray(e))return;const n=e.slice(1),t=A.tanks[n[0]];
 if(e[0]==='T')return setTank(n);
 if(e[0]==='X')return gone(n[0]);
 if(e[0]==='B'){if(fin(...n)){A.burst('he',n[0],n[1],n[2],clamp(n[3],0.1,3));if(window.SFX)SFX.heBurst({x:n[0],y:n[1],z:n[2]},clamp(n[3],0.1,3))}return}
 if(e[0]==='A'){if(SKY[n[0]]&&Number.isInteger(n[1]))N.sky[SKY[n[0]]]=n[1]>>>0;return}
 if(e[0]==='S'){if(!t||t===A.player||!fin(...n)||!TYPES[n[1]])return;const p=new T.Vector3(n[2],n[3],n[4]),v=new T.Vector3(n[5],n[6],n[7]);if(v.length()>2000||n[8]>400)return;const w=n[9]&&A.wp&&A.wp._W;if(w)w.firing=t;try{A.spawnShell(t,p,v,TYPES[n[1]],n[8])}finally{if(w)w.firing=null}A.burst('muzzle',p.x,p.y,p.z,Math.min(n[8],150)/60);if(A.onMuzzle)A.onMuzzle(p,Math.min(n[8],150));if(window.SFX)SFX.cannon(p,Math.min(n[8],150),Math.max(t.v.mv,240),false);t.recoil=0.3;N.stats.shots=(N.stats.shots||0)+1}
 else if(e[0]==='K'){if(t)kill0Guest(t,A.tanks[n[1]]||null)}
 else if(e[0]==='R'){const g=A.tanks[n[1]];if(!t||!g||!fin(...n))return;if(t===A.player)N.stats.realHit=(N.stats.realHit||0)+1;report0({shooter:t,target:g,zone:ZONES[n[2]]||'hull',face:FACES[n[3]]||'front',res:n[4],dmg:n[5],kind:KINDS[n[6]]||'no pen',pen:!!n[7],ob:n[8],spill:!!n[9],fire:!!n[10],...(n[11]?{pct:true,split:{turret:n[12],track:n[13],hull:n[14]}}:{})})}
 else if(e[0]==='D'){const o=N.solids[n[0]];if(o&&fin(...n))solid0(o,n[1],n[2],n[3],n[4],!!n[5])}
 else if(e[0]==='F'){if(t&&t!==A.player){t.smokeLeft=Math.max(1,t.smokeLeft);smoke0.call(t)}}
 else if(e[0]==='E')A.ended={win:['US','GER','draw'][n[0]]||'draw',why:WHY[n[1]]||'time ran out'}}
function kill0Guest(t,by){A.kill(t,by)}
function finish(){const e=A.ended;N.phase='lobby';N.up=false;N.who=new Map();lobbySoon();if(A.onEnd)A.onEnd(e)}

// ================= BOTH =================
const step0=A.step;let lastStep=0;A.step=function(dt){lastStep=now();if(N.mode==='host'&&N.phase==='play')return hostStep(dt);if(N.mode==='guest'&&N.phase==='play')return guestStep(dt);return step0.call(this,dt)};
// a menu or a hidden tab stops the draw loop; with friends in the match the clock must go on. A small worker keeps time, since hidden pages may not
let pump=null;function tick(){if(!N.mode)return;if(!A.isRunning()){if(N.phase==='play'&&!A.ended){if(N.mode==='host')hostLobby();else if(N.up)N.leave()}return}if(N.phase!=='play')return;let gap=now()-lastStep;if(gap<0.12)return;gap=Math.min(gap,0.3);while(gap>0){const d=Math.min(0.05,gap);gap-=d;A.step(d);if(!N.mode||A.ended)break}}
function startPump(){if(pump)return;try{pump=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'})));pump.onmessage=tick}catch(e){pump=setInterval(tick,50)}}startPump();
N.leave=function(){const m=N.mode;N.mode=null;N.phase=null;limits(false);N.starting=false;N.seed=N.lay=null;lobbyHide();N.hi=N.up=false;N.code=null;if(N.ws){const w=N.ws;N.ws=null;w.onmessage=null;try{w.close()}catch(e){}}
 if(m==='host')for(const p of N.peers.slice())dropPeer(p);N.peers=[];N.who=new Map();if(m==='guest'){if(N.pc)try{N.pc.close()}catch(e){}N.pc=null;if(N.via){const w=N.via;N.via=null;w.onmessage=null;try{w.close()}catch(e){}}if(N.keep){Object.assign(A.sel,N.keep);N.keep=null}}ui()};
// the game saves the running match every second and offers it again after a reload. A shared match is never saved, and that offer never covers an invite.
// (its timer holds the original save function, so the stop sits in getStats, which only the save calls)
if(A.getStats){const f=A.getStats;A.getStats=function(){if(N.mode)throw new Error('a shared match is not saved');return f.apply(this,arguments)}}
const noOffer=()=>{const e=document.getElementById('resume');if(e)e.remove()};
const lobby0=A.toLobby;A.toLobby=function(){if(N.mode==='host'&&N.phase==='play')hostLobby();else N.leave();return lobby0.apply(this,arguments)};addEventListener('pagehide',()=>N.leave());
// ---- messages: a stack at the top for everyone to see, and a window in the middle for what must not be missed. Text goes in with textContent only ----
const el=(tag,txt,p,css)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(css)e.style.cssText=css;if(p)p.appendChild(e);return e};
const FONT="'Archivo Narrow','Arial Narrow',sans-serif",BTN='display:block;margin:8px 0 0;padding:9px 12px;width:100%;font:600 15px '+FONT+';cursor:pointer;border:1px solid #6b6545;',GO=BTN+'background:#c9b36a;color:#1a190f',DULL=BTN+'background:#3a3828;color:#e8e2cc',FIELD='display:block;width:100%;margin:6px 0;padding:8px;font:16px '+FONT+';background:#12110b;color:#efe9d6;border:1px solid #6b6545';
const btn=(p,t,f,css)=>{const b=el('button',t,p,css||DULL);b.addEventListener('click',f);return b};
let toasts=null;function note(t,kind){if(!toasts)toasts=el('div','',document.body,'position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:70;pointer-events:none;text-align:center'),toasts.id='nettoast';
 const e=el('div',t,toasts,'margin:0 0 6px;padding:8px 16px;font:700 20px '+FONT+';color:#fff;background:'+(kind==='bad'?'rgba(120,38,28,.92)':'rgba(38,84,42,.92)')+';border:1px solid rgba(255,255,255,.35);max-width:min(720px,90vw)');while(toasts.children.length>4)toasts.firstChild.remove();setTimeout(()=>e.remove(),t.length>70?20000:7000)}
let win=null;const shut=()=>{if(win)win.remove();win=null};
function open(title){shut();if(document.pointerLockElement)document.exitPointerLock();win=el('div','',document.body,'position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(8,8,5,.82)');win.id='netwin';
 const c=el('div','',win,'width:min(400px,92vw);max-height:92vh;overflow:auto;padding:18px 20px;background:#1d1c13;color:#e8e2cc;border:1px solid #8a8258;font:16px/1.45 '+FONT);el('div',title,c,'font:700 24px '+FONT+';margin-bottom:6px');return c}
function tell(title,why,again){const c=open(title);el('div',why,c);if(again)btn(c,'Try again',again,GO);btn(c,again?'Back to the menu':'OK',()=>{shut();ui()},again?DULL:GO)}
const WARN='Heads up: this is a direct connection. Anyone you play with may be able to see your internet (IP) address, so only play with people you know. If you\'re OK with that, click OK.';
const warnIn=(p,t)=>{el('div',t,p,'margin:10px 0;padding:6px 10px;border-left:3px solid #e0a83a;color:#f3dfae;font-size:14px').className='netwarn'};
try{N.name=cleanName(localStorage.getItem('ahname'))}catch(e){}
function nameIn(p){el('div','Your name, shown over your tank',p,'margin-top:10px;font-size:14px');const i=el('input','',p,FIELD);i.maxLength=16;i.placeholder='Your name';i.className='netname';i.value=N.name==='Player'?'':N.name;i.addEventListener('input',()=>{N.name=cleanName(i.value);try{localStorage.setItem('ahname',N.name)}catch(e){}})}
// nothing connects, not even to the invite service, before this is answered. Asked every time
function agree(title,go,no,noText){const c=open(title);nameIn(c);warnIn(c,WARN);btn(c,'OK',()=>{shut();current(go)},GO);btn(c,noText||'Cancel',()=>{shut();if(no)no();ui()})}
// joining fills the screen until you are really in, or says plainly that you are not
function enter(code){if(N.mode)N.leave();const c=open('Joining your friend'),line=el('div','Reaching your friend...',c);btn(c,'Cancel',()=>{N.gaveUp=true;const m=N.inMap;N.leave();if(m&&A.isRunning())A.toLobby();shut();ui()});N.gaveUp=false;const tm=setInterval(()=>{line.textContent=N.stat||''},200);
 N.join(code).catch(e=>{if(!e.again||N.gaveUp)throw e;N.stat='That did not connect. Trying once more...';return new Promise(f=>setTimeout(f,1500)).then(()=>{if(N.gaveUp)throw e;return N.join(code)})}).then(()=>{shut();note(N.phase==='lobby'?'You are in the lobby':'You are in '+hostName()+'\'s match')},e=>{if(!N.gaveUp)tell('You are not in the match',e.message,()=>enter(code))}).finally(()=>{clearInterval(tm);ui()})}
const hostName=()=>{const h=N.who&&N.who.get(0);return h&&h.name!=='Player'?h.name:'your friend'};
const linked=()=>{const m=/#join=([A-Za-z0-9]{8})(?![A-Za-z0-9])/.exec(location.hash);return m?m[1].toUpperCase():null};
// a copy of the page from before an update can't play with a new one: say so before anyone connects
const VER=((document.querySelector('script[src*="net.js?v="]')||{}).src||'').split('v=')[1]||'';let verAt=-1e9,verNew=false;
async function stale(){if(!VER)return false;if(now()-verAt>20){try{const r=await fetch(location.pathname+'?fresh='+Date.now(),{cache:'no-store'}),m=r.ok&&/net\.js\?v=([0-9a-f]+)/.exec(await r.text());if(m){verNew=m[1]!==VER;verAt=now()}}catch(e){}}return verNew}
const reload=()=>{const u=new URL(location.href);u.searchParams.set('v',Date.now().toString(36));location.replace(u.href)};
const current=f=>stale().then(old=>{if(!old)return f();const c=open('There is a newer version');el('div','This page is an old copy, and old copies cannot play with new ones. Reload to get the new one. Your friends should reload too.',c);btn(c,'Reload now',reload,GO);btn(c,'Later',()=>{shut();ui()})});
// opened from a friend's link: joining is the only big choice, so nobody starts a solo match by mistake
function invited(){const code=linked();if(!code||N.mode||A.isRunning()||!N.url)return;noOffer();const drop=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}};agree('A friend invited you to a match',()=>enter(code),drop,'No thanks, open the game instead')}
addEventListener('hashchange',invited);setTimeout(invited,0);
// ---- the panel: at the bottom left of the menu, under the minimap in a match ----
let box=null,list=null,listKey='';const SPOT={menu:'left:12px;bottom:12px;max-width:260px',match:'right:12px;top:50%;transform:translateY(-50%);max-width:260px'};
const PKEY='KeyU';let shownBox=false;
const place=k=>{box.style.cssText='position:fixed;z-index:23;background:rgba(24,24,18,.95);color:#e8e2cc;font:15px/1.4 '+FONT+';padding:10px 12px;border:1px solid #6b6545;'+SPOT[k]};
function ui(msg){if(!box){box=el('div');box.id='netbox';document.body.appendChild(box)}place(A.isRunning()?'match':'menu');box.textContent='';list=null;listKey='';if(!N.url||(A.isRunning()?!shownBox:N.phase==='lobby')){box.style.display='none';return}
 const err=e=>{tell('That did not work',e.message);ui()};
 if(N.mode==='host'){el('div',N.code?'Your friends type this code:':'The old code has expired. Friends in the match stay.',box);
  if(N.code){el('div',N.code.slice(0,4)+' '+N.code.slice(4),box,'font:bold 22px monospace;letter-spacing:2px');warnIn(box,'Send it only to people you know: they can see your internet (IP) address.');btn(box,'Copy link',()=>navigator.clipboard.writeText(location.href.split('#')[0]+'#join='+N.code).then(()=>ui('Link copied.'),()=>ui('Could not copy. Send the code instead.')))}
  else btn(box,'Get a new code',()=>{ui('Getting a code...');N.recode().then(()=>ui(),err)},GO);
  list=el('div','',box);fill()}
 else if(N.mode==='guest'){if(N.up){list=el('div','',box);fill()}else el('div','Joining...',box)}
 else{el('b','Want to play with a friend?',box);if(A.isRunning())el('div','You are playing alone.',box);
  if(A.isRunning())btn(box,'Invite friends to this match',()=>agree('Invite friends',()=>{ui('Getting a code...');N.host().catch(err)}));
  else{btn(box,'Host a match',()=>agree('Host a match',()=>{ui('Getting a code...');N.host().catch(err)}));
   const i=el('input','',box,FIELD);i.maxLength=9;i.placeholder='Code from a friend';i.className='netcode';i.value=linked()||'';btn(box,'Join',()=>{const c=i.value;agree('Join a friend',()=>enter(c))})}}
 if(A.isRunning())el('div','U hides this. Friends can join while you play.',box,'margin-top:8px;font-size:13px;color:#b5ad8f');if(msg)el('div',msg,box)}
addEventListener('keydown',e=>{if(e.code!==PKEY||e.repeat||e.ctrlKey||e.metaKey||!A.isRunning()||/INPUT|TEXTAREA/.test((e.target||{}).tagName||''))return;shownBox=!shownBox;if(shownBox&&document.pointerLockElement)document.exitPointerLock();ui()});
// the key list on screen gets a line for it
function guideRow(){const g=document.getElementById('guide');if(!g||!g.children.length||g.querySelector('.netkey'))return;const b=el('b','U',g);b.className='netkey';el('span','Players',g)}
// who is in the match and how good each line is
function fill(){if(!list)return;const t=now(),L=[];
 if(N.mode==='host'){L.push([-1,N.name==='Player'?'You':N.name+' (you)','host','#9fd08a']);for(const p of N.peers){const gap=t-p.seen;L.push([p.id,p.name,!p.hi?'connecting':p.wait?'picking a side':!p.ready?'loading the map':gap>2?'not answering, '+Math.round(gap)+' s':'connected'+(p.team===A.playerTeam?'':' · other side')+(p.via?' · through the server':p.rtt?' · '+p.rtt+' ms':''),!p.ready?'#e8c860':gap>2?'#e07a6a':'#9fd08a'])}}
 else if(N.up){const gap=t-N.heard;L.push([-1,N.name==='Player'?'You':N.name+' (you)',gap>2?'connection lost, '+Math.round(gap)+' s':'connected'+(N.rtt?' · '+N.rtt+' ms':''),gap>2?'#e07a6a':'#9fd08a']);for(const[id,q]of N.who)L.push([-1,id===0&&q.name==='Player'?'Your friend':q.name,(id===0?'host':'in the match')+(A.tanks[q.i]&&A.player&&A.tanks[q.i].team!==A.player.team?' · other side':''),'#9fd08a'])}
 const key=JSON.stringify(L);if(key===listKey)return;listKey=key;list.textContent='';el('b','In this match: '+L.length+' of '+N.max,list,'display:block;margin-top:8px');
 for(const[id,n,st,c]of L){const r=el('div','',list,'margin:3px 0');el('span','● ',r,'color:'+c);el('span',n,r,'font-weight:700');el('span',' '+st,r,'color:'+c+';font-size:13px');if(id>=0){const b=el('button','remove',r,'margin-left:8px;font-size:12px');b.addEventListener('click',()=>N.kick(id))}}
 if(N.mode==='host'&&!N.peers.length)el('div','Nobody has joined yet.',list,'color:#e8c860')}
let ago=0;const ping=(pc,o)=>pc.getStats().then(S=>S.forEach(x=>{if(x.type==='candidate-pair'&&x.state==='succeeded'&&x.currentRoundTripTime>0&&(x.nominated||x.selected))o.rtt=Math.round(x.currentRoundTripTime*1000)})).catch(()=>{});
let shown=null,quietNote=false;setInterval(()=>{const s=A.isRunning()+'|'+N.mode+'|'+(A.isRunning()?'':A.sel.map);if(s!==shown){shown=s;ui()}else fill();guideRow();lobbyTick();
 if(++ago%3===0){if(N.mode==='host')for(const p of N.peers)ping(p.pc,p);else if(N.phase)ping(N.pc,N)}
 if(N.up||(N.mode==='guest'&&N.phase==='lobby')){const gap=now()-N.heard;if(gap>(N.up?20:45))lost('The host\'s game stopped answering.');else if(gap>(N.up?2.5:8)&&!quietNote){quietNote=true;note('No answer from the host. Waiting...','bad')}else if(gap<1&&quietNote){quietNote=false;note('Connected again')}}else quietNote=false},1000);
// ---- names over friends' tanks and dots on the maps ----
let cam=null,layer=null;const tags=[],_v=new T.Vector3();
const grabCam=()=>{const R=A.renderer;if(!R||R._net)return;R._net=true;const f=R.render;R.render=function(sc,c){if(sc===A.scene&&c&&c.isPerspectiveCamera)cam=c;return f.apply(this,arguments)}};
N.friends=()=>{const L=[];if(N.mode==='host')for(const p of N.peers){const t=p.ready&&A.tanks[p.idx];if(t&&t.net===p)L.push([p.name,t])}if(N.mode==='guest'&&N.up)for(const[id,q]of N.who){const t=A.tanks[q.i];if(t&&t!==A.player)L.push([id===0&&q.name==='Player'?'Host':q.name,t])}return L.filter(([,t])=>t.alive&&A.player&&t.team===A.player.team)};
// a green arrow over each friend; who it is shows when you look at them. Nothing in the gun sight or binoculars. Green dots on the maps, with names on the big one
function drawTags(){requestAnimationFrame(drawTags);grabCam();const on=N.phase==='play'&&A.isRunning()&&cam&&!win?N.friends():[];if(!layer){if(!on.length)return;layer=el('div','',document.body,'position:fixed;inset:0;z-index:11;pointer-events:none;overflow:hidden');layer.id='nettags'}
 const cl=document.body.classList,sight=cl.contains('sight')||cl.contains('binos'),W=innerWidth,H=innerHeight,maps=['mini','mapcv'].map(id=>{const c=document.getElementById(id),r=c&&c.getBoundingClientRect();return r&&r.width>10&&r.height>10?r:null});if(maps[1])maps[0]=null;layer.style.zIndex=maps[1]?13:11;
 while(tags.length<on.length){const n=el('div','',layer,'position:absolute;left:0;top:0;text-align:center;white-space:nowrap');n.className='nettag';const nm=el('div','',n,'font:700 17px '+FONT+';color:#c9f7b8;text-shadow:0 0 3px #000,0 0 3px #000,0 1px 2px #000');el('div','',n,'width:0;height:0;margin:2px auto 0;border:8px solid transparent;border-top:11px solid #3fdc4a;border-bottom:0;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000)');
  const d=el('div','',layer,'position:absolute;left:0;top:0;white-space:nowrap;font:700 13px '+FONT+';color:#fff;text-shadow:0 0 2px #000,0 0 2px #000');el('span','',d,'display:inline-block;width:9px;height:9px;border-radius:50%;background:#3fdc4a;border:1px solid #031;vertical-align:middle;margin-right:3px');el('span','',d);tags.push({n,nm,d})}
 tags.forEach((g,i)=>{const o=on[i];g.n.style.display=g.d.style.display='none';if(!o)return;const[name,t]=o;
  if(!sight&&!maps[1]){const top=t.v.dim.H+((t.v.tur&&t.v.tur.h)||0);_v.set(t.pos.x,t.pos.y+top/2,t.pos.z).project(cam);const mx=_v.x*W/2,my=_v.y*H/2,dist=t.pos.distanceTo(cam.position)||1,size=(t.v.dim.L||6)/dist*H/(2*Math.tan(cam.fov*Math.PI/360));
   _v.set(t.pos.x,t.pos.y+top+1.6,t.pos.z).project(cam);if(_v.z<1&&Math.abs(_v.x)<1.05&&Math.abs(_v.y)<1.05){const look=Math.hypot(mx,my)<Math.max(H*0.07,size*0.75),tx=look?name+' · '+Math.round(t.pos.distanceTo(A.player.pos))+' m':'';if(g.tx!==tx)g.nm.textContent=g.tx=tx;g.n.style.display='';g.n.style.transform=`translate(${((_v.x+1)/2*W).toFixed(1)}px,${((1-_v.y)/2*H).toFixed(1)}px) translate(-50%,-100%)`}}
  const r=maps[1]||maps[0];if(r){const S=Math.min(r.width,r.height),k=S/A.SIZE,x=r.left+(r.width-S)/2+(t.pos.x+A.HALF)*k,y=r.top+(r.height-S)/2+(t.pos.z+A.HALF)*k;g.d.lastChild.textContent=maps[1]?name:'';g.d.style.display='';g.d.style.transform=`translate(${(x-5.5).toFixed(1)}px,${y.toFixed(1)}px) translateY(-50%)`}})}
// ---- the lobby: before the first round and after each one ----
let lob=null,lobKey='',lobAt=0;
const lobbyHide=()=>{if(lob)lob.remove();lob=null;lobAt=0};
function lobbySoon(){lobbyHide();if(A.isRunning()||A.ended){lobAt=now()+(A.ended?12:0.3);if(A.ended)note('Back to the lobby in a few seconds')}else lobbyShow()} // time to read the report first
for(const id of['again','endMenu']){const b=document.getElementById(id);if(b)b.addEventListener('click',e=>{if(N.phase!=='lobby')return;e.stopImmediatePropagation();e.preventDefault();lobbyShow()},true)}
function lobbyShow(){if(N.phase!=='lobby')return;lobAt=0;if(A.isRunning()||A.ended){lobby0.call(A);A.ended=null}if(document.pointerLockElement)document.exitPointerLock();if(!lob){lob=el('div','',document.body,'position:fixed;inset:0;z-index:24;overflow:auto;background:rgba(14,14,9,.96);color:#e8e2cc;font:16px/1.4 '+FONT);lob.id='netlobby'}lobKey='';ui();lobbyFill()}
const sideName=(map,team)=>{const e=A.mapEntry(map)||{};if(e.era==='vn')return team==='GER'?'North Vietnamese':e.allies==='AUS'?'Australians':'Americans';return team==='GER'?'Germans':e.allies==='UK'?'British':e.allies==='SOV'?'Soviets':'Americans'};
const freeTanks=(map,team)=>{const e=A.mapEntry(map)||{},al=e.allies||'US';return Object.keys(window.VEH).filter(k=>{const v=window.VEH[k];return v.team===team&&(v.era||'ww2')===(e.era||'ww2')&&!v.apc&&(team!=='US'||(v.nat||'US')===al)&&!(window.PH.cost[v.cls]>0)})};
function lobbyFill(){if(!lob||N.phase!=='lobby')return;const host=N.mode==='host',map=host?A.sel.map:N.room.map,team=host?A.sel.team:N.side,maps=window.MAP_LIST||[],T0=freeTanks(map,team);
 if(host&&!maps.some(m=>m.key===map)){A.sel.map=maps[0].key;setEra(A.sel.map);return lobbyFill()}if(T0.length&&!T0.includes(A.sel.veh)){A.sel.veh=['m4','m48'].find(k=>T0.includes(k))||T0[0];if(!host)tellPick()}
 const seats=host?[[0,cleanName(N.name),A.sel.veh,team],...N.peers.map(p=>[p.id,p.hi?p.name:'A friend',p.hi?p.pick:null,p.side||null,p])]:N.seats,key=JSON.stringify([map,team,A.sel.veh,N.code,N.room&&N.room.go,N.room&&N.room.on,seats.map(q=>q.slice(0,4))]);if(key===lobKey)return;lobKey=key;const top=lob.scrollTop;lob.textContent='';
 const c=el('div','',lob,'max-width:980px;margin:0 auto;padding:18px 16px 40px'),pick=(p,t,on,f)=>{const b=btn(p,t,f,'padding:8px 12px;margin:0 6px 6px 0;cursor:pointer;font:600 15px '+FONT+';border:1px solid '+(on?'#c9b36a':'#6b6545')+';background:'+(on?'#c9b36a':'#2a281c')+';color:'+(on?'#1a190f':'#e8e2cc'));b.className=on?'on':'';return b},head=t=>el('div',t,c,'font:700 18px '+FONT+';margin:14px 0 6px;color:#c9b36a');
 el('div',host?'Your lobby':'Lobby',c,'font:700 32px '+FONT);const hn=seats[0]&&seats[0][1]!=='Player'?seats[0][1]:'The host';
 if(host){const w=el('div','',c,'display:flex;flex-wrap:wrap;gap:12px;align-items:center');if(N.code){el('span','Code',w);el('span',N.code.slice(0,4)+' '+N.code.slice(4),w,'font:bold 26px monospace;letter-spacing:2px');const b=btn(w,'Copy link',()=>navigator.clipboard.writeText(location.href.split('#')[0]+'#join='+N.code).then(()=>{b.textContent='Link copied'},()=>{b.textContent='Send the code instead'}),'padding:8px 12px;cursor:pointer;background:#3a3828;color:#e8e2cc;border:1px solid #6b6545;font:600 15px '+FONT)}
   else btn(w,'Get a new code for more friends',e=>{e.target.disabled=true;N.recode().then(()=>lobbyFill(),x=>{note(x.message,'bad');lobKey='';lobbyFill()})},'padding:8px 12px;cursor:pointer;background:#3a3828;color:#e8e2cc;border:1px solid #6b6545;font:600 15px '+FONT);
  warnIn(c,'Send it only to people you know: they can see your internet (IP) address.')}
 head('Players: '+seats.length+' of '+N.max);const two=el('div','',c,'display:flex;flex-wrap:wrap;gap:12px');
 const line=(w,[id,n,k,tm,p])=>{const d=el('div','',w,'margin:3px 0');el('span','● ',d,'color:'+(tm===team?'#3fdc4a':tm?'#e07a6a':'#e8c860'));el('span',(n==='Player'?(id===0?'Host':'Player'):n)+(id===(host?0:N.myId)?' (you)':id===0?' (host)':''),d,'font-weight:700');el('span',k===null?' connecting':k&&freeTanks(map,tm).includes(k)?'  '+window.VEH[k].name:'',d,'color:#b5ad8f');if(p)btn(d,'remove',()=>N.kick(id),'margin-left:10px;font-size:12px')};
 for(const tm of SIDES){const w=el('div','',two,'flex:1 1 280px;border:1px solid '+(tm===team?'#c9b36a':'#6b6545')+';padding:10px 12px'),L=seats.filter(q=>q[3]===tm);w.className='netside';el('div',sideName(map,tm),w,'font:700 20px '+FONT);for(const q of L)line(w,q);if(!L.length)el('div','Only AI tanks',w,'color:#b5ad8f');
  if(tm===team)el('div','You fight here. AI tanks fill the rest.',w,'margin-top:8px;font-size:14px;color:#b5ad8f');else btn(w,'Fight for the '+sideName(map,tm),()=>N.setSide(tm),'margin-top:8px;padding:9px 14px;cursor:pointer;font:600 15px '+FONT+';background:#3a3828;color:#e8e2cc;border:1px solid #6b6545')}
 for(const q of seats)if(!q[3])line(c,q);
 if(host){for(const era of['ww2','vn']){head(era==='vn'?'Vietnam maps':'World War II maps');const m=el('div','',c);for(const e of maps)if((e.era||'ww2')===era)pick(m,e.name||e.key,e.key===map,()=>{A.sel.map=e.key;setEra(e.key);sync()})}}
 else{head(hn+(N.room.on?' is already playing':N.room.go?' is starting the match':' is choosing the map'));el('div',((A.mapEntry(map)||{}).name||map),c,'font-size:20px;font-weight:700')}
 head('Your tank');const v=el('div','',c);for(const k of T0)pick(v,window.VEH[k].name,k===A.sel.veh,()=>{A.sel.veh=k;if(host)sync();else{tellPick();lobbyFill()}});el('div','Bigger tanks cost points that you earn in battle.',c,'font-size:14px;color:#b5ad8f');
 const f=el('div','',c,'margin-top:20px;display:flex;gap:10px;flex-wrap:wrap');if(host){const b=btn(f,'START THE MATCH',()=>N.start(),'padding:14px 28px;cursor:pointer;font:700 20px '+FONT+';background:#c9b36a;color:#1a190f;border:0');b.id='netstart'}else if(N.room.on){const b=btn(f,'JOIN THE MATCH',()=>{b.disabled=true;b.textContent='Joining...';put(N.r,'{"t":"go"}')},'padding:14px 28px;cursor:pointer;font:700 20px '+FONT+';background:#c9b36a;color:#1a190f;border:0');b.id='netgo'}else el('div',N.room.go?'Loading...':'Waiting for '+hn+' to start.',f,'padding:12px 0;font-size:18px');
 btn(f,host?'Close the lobby':'Leave',()=>{N.leave();A.toLobby()},'padding:14px 18px;cursor:pointer;background:#3a3828;color:#e8e2cc;border:1px solid #6b6545;font:600 16px '+FONT);lob.scrollTop=top}
// a player picks a side; a tank the new side does not have makes way for one it has (lobbyFill)
N.setSide=tm=>{if(!SIDES.includes(tm)||N.phase!=='lobby')return;if(N.mode==='host'){A.sel.team=tm;return sync()}N.side=tm;N.sideAt=now();const me=N.seats.find(q=>q[0]===N.myId);if(me)me[3]=tm;if(freeTanks(N.room.map,tm).includes(A.sel.veh))tellPick();lobbyFill()};
const tellPick=()=>put(N.r,JSON.stringify({t:'pick',key:A.sel.veh,side:N.side}));
const sync=()=>{if(A.saveSel)A.saveSel();tellAll(lobbyMsg());lobbyFill()};
function lobbyTick(){if(lobAt&&now()>=lobAt)lobbyShow();if(ago%4===1){if(N.mode==='host'&&N.phase==='lobby')tellAll(lobbyMsg());else if(N.mode==='host')tellWaiting();else if(N.mode==='guest'&&N.phase==='lobby')put(N.r,'{"t":"here"}')}}
requestAnimationFrame(drawTags);
N.diag=()=>({mode:N.mode,delay:N.delay,view:N.view,stats:N.stats,snaps:N.snaps&&N.snaps.length});
})(window.AH);
