// Armor Hub multiplayer, first version: up to 4 friends in tanks, on foot, in jeeps and in helicopters. Everyone picks a side in the lobby; the AI fills both sides.
// The host's browser runs the match. A friend's browser sends its controls, drives its own tank at once (prediction) and shows everyone else
// a moment in the past (interpolation). The host rewinds targets by that same moment when it checks a friend's shell, so what you aim at is what you hit.
// Loads last, after resume.js, and wraps functions on AH; no other file knows about it.
//
// TRUST: whatever arrives from another player is treated as hostile. Controls are fixed-size numbers, never text or code. Everything has a size
// and a rate limit, names are cut to plain letters, and text only reaches the page through textContent. The host decides all damage.
(function(A){
if(A.HEADLESS)return;
const T=THREE,TP=A.Tank.prototype,upd=TP.update,N=A.NET={mode:null,phase:null,max:4,side:null,sky:{},civ:new Map(),name:'Player',peers:[],lab:null,stats:{},url:window.AH_INVITE_URL||''};
const HZ=20,INFEVERY=2,SEND=1/30,WIN=64,LAG_MAX=0.35,CREDIT=0.25,HIST=0.6,PI2=Math.PI*2;
const MAXT=34,TYPES=['AP','HE','WP','ROCKET'],ZONES=['hull','turret','engine','track'],FACES=['front','left','right','rear'],WHY=['held every point','time ran out','ran out of tickets'],OWN=[null,'US','GER'];
const KINDS=['HE hit','HE burst, no damage','track hit','penetration','ricochet (angle)','no pen'];
const now=()=>performance.now()/1000,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=A.clamp,fin=(...v)=>v.every(x=>typeof x==='number'&&isFinite(x));
// what a friend's match changes in your menu, put back when you leave. Only these: anything else you set meanwhile (cursing, blood, voices) stays as you set it
 const myPick=()=>{const s=A.sel;return{map:s.map,team:s.team,veh:s.veh,foot:s.foot||null,era:s.era}};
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
 try{return sameMath(()=>build0.apply(this,arguments))}finally{if(low)A.sel.q='low';A.rand=r0;A.solids.forEach((o,i)=>{o.nid=i;o.hp0=o.hp});N.solids=A.solids.slice();N.mh=hash(N.solids.map(o=>[o.x,o.z,o.hy].map(v=>Math.round(v*20)).join()).join(';'))}};
const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);return h>>>0};
const mapHash=()=>N.mh;if(A.CROWD)A.CROWD.friends=150; // men a side with friends
const rules=()=>hash(JSON.stringify([window.ARC_SIG||[window.VEH,window.PH],41])); // both must run the same version of the game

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
// why the invite service said no. It sends the word, the text is ours
const CANT={code:'No match has that code. Codes end when the host closes or reloads the page, or an hour after the last friend joined. Ask your friend for a new link.',full:'That match is full.',busy:'Too many tries from your network. Wait a minute, then try again.',limit:'The free invite service has reached its limit for today. It opens again at midnight UTC.',
 net:'Your browser could not reach the invite service. Check that the address starts with https://, turn off any VPN or ad blocker for this page, or try another browser.'};
function connect(path,on){return new Promise((ok,bad)=>{const w=new WebSocket(N.url.replace(/^http/,'ws')+path+(path.includes('?')?'&':'?')+'why=1');let first=true;w.binaryType='arraybuffer';
 w.onmessage=e=>{if(e.data instanceof ArrayBuffer){if(w.bin)w.bin(e.data);return}let m;try{if(typeof e.data!=='string'||e.data.length>20000)return;m=JSON.parse(e.data)}catch(x){return}if(!m||typeof m!=='object')return;if(first){first=false;if(m.t==='no'){w.onclose=null;w.close();return bad(new Error(CANT[m.why]||CANT.net))}ok({w,m})}else on(m)};
 w.onclose=()=>{if(first){first=false;bad(new Error(CANT.net))}else on({t:'closed'})}})}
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
// a browser without WebRTC (switched off by a setting, an extension or Lockdown Mode) goes round through the invite service at once
const noRtc=()=>({none:true,seenL:[],seenR:[],signalingState:'closed',connectionState:'new',sig(){},close(){},getStats:async()=>new Map(),createDataChannel:(n,o)=>({id:o.id,readyState:'connecting',send(){},close(){}})});
function peerConn(ice,send){if(!window.RTCPeerConnection)return noRtc();const pc=new RTCPeerConnection({iceServers:[...(Array.isArray(ice)?ice:[]),...STUN],iceTransportPolicy:N.relayOnly?'relay':'all'});
 pc.seenL=[];pc.seenR=[];pc.onicecandidate=e=>{if(e.candidate&&e.candidate.candidate)cand(pc.seenL,e.candidate.candidate),send({candidate:e.candidate.candidate,sdpMid:e.candidate.sdpMid,sdpMLineIndex:e.candidate.sdpMLineIndex})};
 const wait=[];pc.sig=async s=>{try{if(s.candidate)cand(pc.seenR,s.candidate);if(s.sdp){for(const l of String(s.sdp).split('\n'))if(l.startsWith('a=candidate:'))cand(pc.seenR,l);await pc.setRemoteDescription({type:s.type,sdp:s.sdp});if(s.type==='offer'){await describe(pc);send({type:pc.localDescription.type,sdp:pc.localDescription.sdp})}for(const c of wait.splice(0))await pc.addIceCandidate(c)}
  else if(pc.remoteDescription)await pc.addIceCandidate(s);else if(wait.length<40)wait.push(s)}catch(e){console.warn('net signal',e.message)}};return pc}
const UNREL={ordered:false,maxRetransmits:0,negotiated:true,id:1},REL={ordered:true,negotiated:true,id:2};
function put(c,data){if(!c||c.readyState!=='open')return;if(c.id===1&&c.bufferedAmount>60000)return; // a slow line drops old states instead of queueing them
 c.send(data);const s=N.stats;s.out=(s.out||0)+(data.byteLength||data.length);s.msgs=(s.msgs||0)+1}

// ================= HOST =================
// A room outlives its matches. phase 'lobby': everyone is connected and the host picks the map; phase 'play': a match runs
N.host=async function(){noOffer();if(A.isRunning()&&A.range)throw new Error('Leave the shooting range first.');await needFoot();N.leave();N.outs=[];N.mode='host';N.who=new Map();N.nid=1;if(A.isRunning()){begin();if(A.crowd)A.crowd.apply(true)}else N.phase='lobby';
 try{await N.recode()}catch(e){N.leave();throw e}if(N.phase==='lobby')lobbyShow();return N.code};
N.recode=async()=>{const old=N.ws;N.ws=null;N.code=null;if(old&&N.peers.some(p=>p.via===old))say(old,{t:'lock',open:false});else if(old)try{old.close()}catch(e){}let w0=null;const{w,m}=await connect('/host',m=>{if(m.t==='gone'||m.t==='closed')for(const p of N.peers.slice())if(p.via===w0&&(m.t==='closed'||p.wid===m.id))dropPeer(p);if(N.ws===w0)hostSig(m)});if(N.mode!=='host'){w.close();return}if(m.t!=='code')throw new Error('No code came back.');w0=N.ws=w;w.bin=b=>{if(b.byteLength<7)return;const id=new DataView(b).getUint16(0),p=N.peers.find(q=>q.via===w&&q.wid===id);if(p)p.pipe.take(b)};N.ice=m.ice;N.code=m.code;for(const p of N.peers)p.old=true;clearInterval(N.beat);N.beat=setInterval(()=>{if(w.readyState===1)say(w,{t:'here'});else if(w.readyState===3||N.mode!=='host')clearInterval(N.beat)},25000);ui()};
const eraOf=k=>((A.mapEntry&&A.mapEntry(k)||{}).era)==='vn'?'vn':'ww2',setEra=k=>{A.sel.era=A.era=eraOf(k)};
function begin(){warmHands();limits(true);N.old=[];N.cn=0;N.fm=null;N.lastP=null;N.cap0=null;N.ships=0;N.gen=1;N.ev=[];N.tickT=0;N.tickN=0;N.changed=new Set();N.M=A.M;flyNet(true);for(const h of A.flyers||[]){h.tk=0;h.hist=[]}if(A.player.foot)A.player.gen=null;for(const t of A.tanks)fresh(t);N.phase='play';if(A.dropMatch)A.dropMatch()}
const tellAll=o=>{for(const p of N.peers)if(p.hi)reply(p,{...o,id:p.id})},wxList=map=>{const F=A.weather&&A.weather.forMap,q=[A.era,A.desert,A.M];if(!F)return[];A.era=eraOf(map);A.desert=false;A.M=null;try{return F(map)}finally{[A.era,A.desert,A.M]=q}},wxSel=map=>{const k=(A.sel.wx||{})[map];return wxList(map).some(o=>o[0]===k)?k:''},menMax=()=>Math.min(A.crowd.max(),A.CROWD.friends),menNow=()=>Math.min(A.crowd.want(),menMax()),lobFoot=()=>[[A.sel.foot,A.sel.team],...N.peers.map(p=>[p.pick,p.side])].some(([k,t])=>GUNK.includes(k)||heliOk(k,t,eraOf(A.sel.map))),setMsg=()=>{const S=A.matchset;if(!S)return{};const on=N.phase==='play';return{tix:on?A.tickets?A.tickets.max:0:Math.round(S.base(eraOf(A.sel.map),lobFoot())*S.k()),len:on?A.matchLen:S.len(),bots:on?tankN():S.nb(),real:!!(A.REAL&&A.REAL.on)}},tankN=()=>Math.round(A.tanks.filter(t=>!t.v.apc).length/2),lobbyMsg=()=>({t:'lobby',wx:N.phase==='play'?A.weather&&A.weather.name||'':wxSel(A.sel.map),men:A.crowd?menNow():0,...setMsg(),end:!!A.ended,map:A.sel.map,go:!!N.starting,on:N.phase==='play',L:[[0,cleanName(N.name),N.phase==='play'?A.player.gunKind||A.player.key||'':A.sel.foot||A.sel.veh,hostSide()],...N.peers.filter(p=>p.hi).map(p=>[p.id,p.name,p.pick||'',p.side])]});
const SIDES=['US','GER'],hostSide=()=>N.phase==='play'?A.playerTeam:A.sel.team,tellWaiting=()=>{for(const p of N.peers)if(p.wait)reply(p,{...lobbyMsg(),id:p.id})};
// a new friend starts on the side with fewer players, and can change it
const emptier=p=>{const n=tm=>N.peers.filter(q=>q!==p&&q.hi&&q.side===tm).length+(hostSide()===tm?1:0);return n(other(hostSide()))<n(hostSide())?other(hostSide()):hostSide()};
// the round is over, or the host went back to the menu: everyone stays connected
function hostLobby(){if(N.mode!=='host'||N.phase!=='play')return;N.phase='lobby';limits(false);for(const p of N.peers){const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p){t.net=null;delete t.update}dropMan(p);p.ready=p.wait=false;p.idx=null;p.q=[];clearTimeout(p.to)}for(const m of N.old||[])m.dispose();N.old=[];if(A.FLY&&A.FLY.hushAll)A.FLY.hushAll();tellAll(lobbyMsg());lobbySoon()}
N.start=async()=>{if(N.mode!=='host'||N.phase!=='lobby'||N.starting)return;N.starting=true;tellAll(lobbyMsg());lobbyHide();if(A.ended)lobby0.call(A);setEra(A.sel.map);if(GUNK.includes(A.sel.foot)){const e=A.mapEntry(A.sel.map)||{};A.sel.foot=gunIs(A.sel.foot,A.sel.team,e.era==='vn'?'vn':'ww2',e.allies||'US',A.axisOf?A.axisOf(A.sel.map):A.axis)}if(GUNK.indexOf(A.sel.foot)<0&&!heliOk(A.sel.foot,A.sel.team))A.sel.foot=null;let good=false;try{await needFoot();good=await A.deploy()}catch(e){}N.starting=false;if(N.mode!=='host')return;
 if(!good){tellAll(lobbyMsg());lobbyShow();return note('The map did not load. Try again or pick another.','bad')}begin();if(A.ticketReset&&N.peers.some(p=>GUNK.includes(p.pick)||heliOk(p.pick,p.side)))A.ticketReset(true);ui();for(const p of N.peers)if(p.hi)welcome(p)};
function welcome(p){p.wait=false;p.team=p.side;p.ready=false;p.idx=null;p.q=[];p.seq=0;p.pts=0;p.acAt=p.acN=null;p.credit=0;p.pev=[];dropMan(p);clearTimeout(p.to);p.to=setTimeout(()=>{if(!p.ready&&N.phase==='play')dropPeer(p)},90000);
 reply(p,{t:'welcome',map:A.sel.map,seed:A.mapSeed,lay:Number.isInteger(A.layout)?A.layout:null,team:p.team,wx:A.weather&&A.weather.name||null,len:A.matchLen,bots:tankN(),real:!!(A.REAL&&A.REAL.on),id:p.id})}
function hostSig(m){if(N.mode!=='host')return;if(m.t==='stale'){N.code=null;ui();lobbyFill();if(N.phase==='play')note('Your invite code has ended. Press U to get a new one.');return}if(m.t==='closed'){N.code=null;N.ws=null;ui();lobbyFill();return} // friends already in the match stay
 const p=N.peers.find(q=>q.wid===m.id&&!q.old);
 if(m.t==='gone'){if(p&&!p.hi)setTimeout(()=>{if(!p.hi)dropPeer(p)},3000);return} // they gave up: the seat is free again
 if(m.t==='knock'){if(!Number.isInteger(m.id)||N.peers.length>=N.max-1){say(N.ws,{t:'no',id:m.id});return}addPeer(m.id)}
 else if(m.t==='relay'&&p&&!p.via)goRound(p);
 else if(m.t==='sig'&&p&&m.s)p.pc.sig(m.s)}
function goRound(p){const u=p.u,r=p.r;p.via=N.ws;p.hi=false;p.pipe=pipe(N.ws,45,p.wid);p.u=p.pipe.u;p.r=p.pipe.r;p.u.onmessage=u.onmessage;p.r.onmessage=r.onmessage;u.onmessage=r.onmessage=r.onclose=p.pc.onconnectionstatechange=null;try{p.pc.close()}catch(e){}ui()}
function addPeer(wid){const id=N.nextId=(N.nextId||0)%200+1,p={id,wid,name:'Player',q:[],seq:0,credit:0,starve:0,lag:0.15,seen:now(),pts:0,pev:[],bad:0,ready:false,uOk:bucket(60,30),rOk:bucket(9,20),t0:now(),inBytes:0};N.peers.push(p);
 p.pc=peerConn(N.ice,s=>say(N.ws,{t:'sig',id:wid,s}));p.u=p.pc.createDataChannel('u',UNREL);p.r=p.pc.createDataChannel('r',REL);p.u.binaryType='arraybuffer';
 const guard=(ok,f)=>e=>{awake();if(!ok()||p.dead){if(p.dead||now()-stood>1.5)strike(p);return}p.inBytes+=e.data.byteLength||e.data.length||0;try{f(p,e.data)}catch(x){strike(p)}};
 const iu=lagged(guard(p.uOk,onInput)),ir=lagged(guard(p.rOk,onAsk),true);p.u.onmessage=iu;p.r.onmessage=ir;
 p.r.onclose=()=>dropPeer(p);p.pc.onconnectionstatechange=()=>{if(/failed|closed/.test(p.pc.connectionState))dropPeer(p)};
 p.to=setTimeout(()=>{if(!p.hi)dropPeer(p)},40000);ui();
 if(!p.pc.none)describe(p.pc).then(()=>say(N.ws,{t:'sig',id:wid,s:{type:'offer',sdp:p.pc.localDescription.sdp}}))}
let beat=now(),stood=-9;const awake=()=>{const t=now();if(t-beat>0.4)stood=t;beat=t};
function strike(p){if(++p.bad>40)dropPeer(p)} // a broken or hostile page is dropped
function dropPeer(p){if(p.dead)return;p.dead=true;clearTimeout(p.to);if(p.via)say(p.via,{t:'no',id:p.wid});N.peers=N.peers.filter(q=>q!==p);try{p.pc.close()}catch(e){}
 const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p){t.net=null;delete t.update;t.throttle=t.steer=0;t.mg=false;N.ev.push(['T',...row(p.idx)])}
 if(p.ready&&N.mode==='host'&&N.phase==='play'){const m=p.man||p.man0;if(p.climb){p.climb.t.climbBy=null;p.climb=null}if(m&&m.charges.length){retire(m);p.man=p.man0=null}N.ev.push(['Q',p.id])}dropMan(p);
 if(N.mode==='host'){if(N.phase==='lobby'&&p.hi&&!p.why&&!p.boot)note(p.name+' left','bad');else if(p.boot);else if(p.ready)note(p.name+(p.idx==null?' left.':' left. The AI has their tank.'),'bad');else if(!p.why)note(p.hi?p.name+' could not get in. Ask them to try again.':'A friend could not get in. '+reason(p.pc,'Your','Their'),'bad');if(N.phase==='lobby')tellAll(lobbyMsg())}ui();lobbyFill()}
N.kick=id=>{const p=N.peers.find(q=>q.id===id);if(!p||p.boot)return;p.boot=true;if(p.hi&&p.dev)(N.outs=N.outs||[]).push([p.dev,p.name]);reply(p,{t:'no',why:4});note('You removed '+p.name+'. They can\'t come back unless you let them.');setTimeout(()=>dropPeer(p),500)}; // half a second, so that they read why
N.letIn=dev=>{N.outs=(N.outs||[]).filter(q=>q[0]!==dev);listKey='';lobKey='';fill();lobbyFill()};
const turnAway=(p,why)=>{p.why=why;reply(p,{t:'no',why});note(p.name+' could not get in: '+(why===4?'you removed them. Press U to let them back in.':WHYNO[why]),'bad');if(why===1||why===2)hostDiffers(p.name);setTimeout(()=>dropPeer(p),1000)};
const fresh=t=>{do N.gen=(N.gen%250)+1;while(A.tanks.some(o=>o!==t&&o.gen===N.gen));t.gen=N.gen;t.hist=[];t._e={}};
const row=i=>{const t=A.tanks[i];return[i,t.key,t.team,t.slot,t.gen,t.net?t.net.id:t.isPlayer?0:-1,t.net?t.net.name:t.isPlayer?cleanName(N.name):'',r2(t.pos.x),r2(t.pos.z),r3(t.yaw),A.nameId?A.nameId(t):-1,Number.isInteger(t.ls)?t.ls:t.slot]};
{const ap=A.aiPaint;if(ap)A.aiPaint=function(t){t.ls=t.slot;return ap.apply(this,arguments)}} // the place its camo and kit were dealt for, which later swaps don't change
// may this side drive this tank here, and can the player pay for it?
function keyOk(k,team,pts){const V=window.VEH;if(typeof k!=='string'||!Object.prototype.hasOwnProperty.call(V,k))return false;const v=V[k];
 return v.team===team&&(v.era||'ww2')===A.era&&!v.apc&&(team!=='US'||(v.nat||'US')===(A.allies||'US'))&&(A.era!=='ww2'||!window.vehFits||window.vehFits(k,A.axis))&&window.vehCost(k)<=pts}
const pickOk=k=>typeof k==='string'&&(GUNK.includes(k)||isHeli(k)||Object.prototype.hasOwnProperty.call(window.VEH,k))?k:'';
const reply=(p,o)=>put(p.r,JSON.stringify(o));
// what a cameraman holds in his hands (prints.js)
N.picPut=(p,o)=>{if(N.mode==='guest')put(N.r,JSON.stringify(o));else if(p)put(p.r,JSON.stringify(o))};
function onAsk(p,d){if(!(typeof d==='string'&&d.length<14000&&d.startsWith('{"t":"vs"')&&A.VOICE&&A.VOICE.wants(p))&&(typeof d!=='string'||d.length>300&&!(A.PRINTS&&p.man&&A.PRINTS.fits(d))))return strike(p);const m=JSON.parse(d);if(!m||typeof m!=='object')return strike(p);p.seen=now();
 if(m.t==='hello'&&!p.hi){p.hi=true;p.name=cleanName(m.name);if(p.name==='Player')p.name='Player '+(p.id+1);if(m.rules!==rules())return turnAway(p,1);p.dev=typeof m.dev==='string'&&/^[a-z0-9]{8,24}$/.test(m.dev)?m.dev:'';if(p.dev&&(N.outs||[]).some(q=>q[0]===p.dev))return turnAway(p,4);p.pick=pickOk(m.key);p.side=emptier(p);if(N.phase==='lobby'){note(p.name+' joined the lobby');tellAll(lobbyMsg());ui();lobbyFill()}else{note(p.name+' is picking a side...');p.wait=true;tellWaiting();ui()}}
 else if(m.t==='here'&&p.hi);
 else if(m.t==='pick'&&p.hi){p.pick=pickOk(m.key);if(SIDES.includes(m.side))p.side=m.side;if(N.phase==='lobby'){tellAll(lobbyMsg());lobbyFill()}else tellWaiting()}
 else if(m.t==='paint'&&p.hi){const x=paintOk(m);if(!x)return strike(p);if(now()-(p.pnT||-99)>60){p.pnT=now();p.pn=0}if((p.pn=(p.pn||0)+1)<60)p.paint=x} // looks only; a flood of them is ignored
 else if(m.t==='go'&&p.wait){if(N.phase==='play')welcome(p)}
 else if(m.t==='ready'&&p.hi&&!p.ready){if(N.phase!=='play'||p.idx!=null)return;if(m.map!==mapHash())return turnAway(p,2);
  if(GUNK.includes(m.key)){p.pev=[];giveFoot(p,GUNK.indexOf(m.key),-1)}else if(heliOk(m.key,p.team)&&A.flyers.length){p.pev=[];giveHeli(p,m.key)}else{const i=aiTank(p);if(i<0)return turnAway(p,3);p.idx=i;give(p,keyOk(m.key,p.team,0)?m.key:A.eraDefault(p.team),true)}
  reply(p,{t:'state',roster:A.tanks.map((t,j)=>row(j)),tun:((A.vnLife||{}).tun||[]).map(t=>[r2(t.x),r2(t.z)]),pads:(A.flyers||[]).map(h=>flyRow(h).slice(1)),ships:((A.helis&&A.helis.state||{}).list||[]).filter(h=>h.nid&&SST.indexOf(h.st)>=0).map(shipRow),at:Math.round(A.time*1000),holes:A.holeRows?A.holeRows():[],solids:[...N.changed].map(o=>{const w=o.tower,q=[o.nid,o.alive?Math.max(1,Math.round(o.hp)):0];if(!w&&o.alive&&fin(o.hitX))q.push(o.hitX);if(w&&o.alive)q.push(r2(w.left),r2(w.t===undefined?0:w.dx),r2(w.t===undefined?0:w.dz));return q}),you:p.idx==null?-1:p.idx,pl:[[0,cleanName(N.name)],...N.peers.filter(q=>q.ready).map(q=>[q.id,q.name])],ch:[A.player,...N.peers.flatMap(q=>[q.man,q.man0]),...N.old].flatMap(s=>s&&s.foot?s.charges.filter(c=>c.row).map(c=>[...c.row.slice(1,-1),Math.round(c.t)]):[])});p.ready=true;waysFor(p);nadesFor(p);N.ev.push(['P',p.id,p.name]);p.seen=now();note(p.name+' joined your match'+(p.team===A.playerTeam?'':', on the other side'));ui()}
 else if(m.t==='spawn'&&p.hi){if(!p.ready||N.phase!=='play'||!keyOk(m.key,p.team,p.pts)||!isDown(p))return;if(p.man){const i=aiTank(p);if(i<0)return;const s=p.man;p.man=null;retire(s);p.idx=i}p.pts-=window.vehCost(m.key);give(p,m.key)}
 else if(m.t==='foot'&&p.hi){if(!p.ready||N.phase!=='play'||!isDown(p))return;const i=[0,1,2].includes(m.at)&&A.footHold(p.team,m.at)?m.at:-1;giveFoot(p,m.gun,i)}
 else if(m.t==='fly'&&p.hi){if(p.ready&&N.phase==='play'&&isDown(p)&&heliOk(m.k,p.team)&&A.flyers.length)giveHeli(p,m.k)}
 else if(m.t==='sl'&&p.hi){const t=p.idx!=null&&A.tanks[p.idx];if(p.ready&&t&&t.net===p&&t.alive&&!p.man&&!t.slDead&&A.hasLamp&&A.hasLamp(t)&&[0,1,2].includes(m.v))t.sl=m.v}
 else if(m.t==='en'&&p.hi){if(p.ready&&N.phase==='play'&&A.TOG)A.TOG.asked(p,m)} // landing craft and parachutes (together.js)
 else if(m.t==='pic'&&p.hi){if(p.ready&&N.phase==='play'&&p.man&&A.PRINTS&&!A.PRINTS.asked(p,m))strike(p)}
 else if(m.t==='ac'&&p.hi)acAsk(p);
 else if((m.t==='vc'||m.t==='vt'||m.t==='vm'||m.t==='vs')&&p.hi&&A.VOICE){if(!A.VOICE.ask(p,m))strike(p)}
 else if(m.t==='chat'&&p.hi)chatAsk(p,m.x);
 else if(m.t==='nd'&&p.hi)nadeAsk(p,m);
 else if(m.t==='aci'&&p.hi)acHits(p,m.q);
 else if(m.t==='med'&&p.hi){const s=p.man;if(!p.ready||N.phase!=='play'||!s||s.fly||p.climb||now()-(p.medAt||-9)<0.3)return;p.medAt=now();if(m.a==='skip'){if(s.down&&s.body)quiet(()=>A.medicTest.finish(s.body))}else if(m.a==='call'&&s.alive&&s.callMedic)quiet(()=>s.callMedic())}
 else if(m.t==='out'&&p.hi){if(p.ready&&N.phase==='play'&&p.idx!=null)climbOut(p,gunIx(m.gun,p.team))}
 else strike(p)}
// ---- text chat (chat.js): a friend sends only the words; the host cleans them, limits how many, and says who wrote them ----
function chatTell(id,n,s,x){tellAll({t:'chat',w:id,n,s,x});if(A.CHAT)A.CHAT.add(id,n,s===hostSide(),x,id===0)}
function chatAsk(p,x){if(typeof x!=='string'||!A.CHAT)return strike(p);if(!(p.chOk=p.chOk||bucket(0.5,5))())return;const t=A.CHAT.tidy(x);if(t)chatTell(p.id,p.name,N.phase==='play'&&p.team||p.side,t)}
N.chat=x=>{x=A.CHAT?A.CHAT.tidy(x):'';if(!x)return;if(N.mode==='host'){const n=cleanName(N.name);chatTell(0,n==='Player'?'Host':n,hostSide(),x)}else if(N.mode==='guest'&&N.hi)put(N.r,JSON.stringify({t:'chat',x}))};
N.vsend=(p,o)=>p?reply(p,o):put(N.r,JSON.stringify(o)); // voice chat (voice.js): who talks, who is muted, and the two messages that open the sound on the direct line
// down for a moment: only then may a player pick a new tank or come back on foot
const isDown=p=>{const b=p.man||A.tanks[p.idx];return !!b&&!b.alive&&!(b.down&&!b.fly)&&b.deadT>=1.5};
// puts the player in a new tank at their base
// a clear spot beside the host's tank, unless the host is down or in a fight
function beside(){const h=A.player;if(!h||!h.alive||h.foot||A.tanks.some(t=>t.alive&&t.team!==h.team&&Math.hypot(t.pos.x-h.pos.x,t.pos.z-h.pos.z)<150))return null;const near=[];
 for(let k=0;k<48;k++){const d=11+4*(k>>3),a=h.yaw+Math.PI/2+(k&7)*Math.PI/4,x=h.pos.x+Math.sin(a)*d,z=h.pos.z+Math.cos(a)*d;if(Math.abs(x)>A.HALF-20||Math.abs(z)>A.HALF-20||Math.abs(A.H(x,z)-A.H(h.pos.x,h.pos.z))>3)continue;
  if(A.tanks.some(t=>Math.hypot(t.pos.x-x,t.pos.z-z)<9))continue;A.solidsNear(x,z,14,near);if(near.some(o=>o.alive&&Math.hypot(o.x-x,o.z-z)<Math.hypot(o.hx||1,o.hz||1)+4.5))continue;return{x,z,yaw:h.yaw}}return null}
function put2(t,at){t.pos.set(at.x,A.H(at.x,at.z),at.z);t.yaw=at.yaw;t.aimYaw=at.yaw+(t.tur||0);t.sync()}
function give(p,key,first){const i=p.idx,o=A.tanks[i],pick=A.pickBot;A.pickBot=()=>key;let t;try{o.net=null;t=respawn0(o)}finally{A.pickBot=pick}
 {const bo=A.dday&&t.ride;if(bo&&!first){const d=bo.s-A.DDAY.again;if(d>0){bo.s-=d;t.pos.z+=d;bo.lz=t.pos.z;t.sync()}}const at=first&&!bo&&p.team===A.playerTeam&&beside();if(at)put2(t,at)}t.net=p;p.q.length=0;p.lastHE=false;p.starve=0;t.update=netUpdate;fresh(t);if(A.TOG)A.TOG.tank(p,t,first);N.ev.push(['T',...row(i)])}
// ---- a friend's controls: [1][u32 the moment they were looking at, ms][u32 first frame number][u8 n] then n frames of 10 bytes ----
const B={FIRE:1,MG:2,HE:4,REP:8,SMOKE:16,EXT:32,MILS:64,WP:128};
function onInput(p,d){if(d instanceof ArrayBuffer&&d.byteLength>=24&&new Uint8Array(d,0,1)[0]===3)return onSteps(p,d);if(d instanceof ArrayBuffer&&d.byteLength>=21&&new Uint8Array(d,0,1)[0]===5)return onFly(p,d);if(!(d instanceof ArrayBuffer)||d.byteLength<10||d.byteLength>10+WIN*10)return strike(p);const v=new DataView(d);if(v.getUint8(0)!==1)return strike(p);const n=v.getUint8(9);
 if(n<1||n>WIN||d.byteLength!==10+n*10)return strike(p);if(!p.ready)return;p.seen=now();if(p.man)return; // he is not in the tank any more
 const see=v.getUint32(1)/1000,first=v.getUint32(5);let last=p.q.length?p.q[p.q.length-1].seq:p.seq;if(first+n-1<=last)return;if(first+n-1>last+4000)return strike(p);
 const lag=clamp(A.time-see,0,LAG_MAX);p.lag+=(lag-p.lag)*0.15;
 for(let i=0;i<n;i++){const s=first+i;if(s<=last)continue;last=s;const o=10+i*10;
  p.q.push({seq:s,dt:clamp(v.getUint8(o),1,50)/1000,th:v.getInt8(o+1)/127,st:v.getInt8(o+2)/127,f:v.getUint8(o+3),ay:u16(v.getUint16(o+4)),ap:v.getInt16(o+6)/20000,mils:v.getUint16(o+8)})}
 if(p.q.length>200)p.q.splice(0,p.q.length-200)}
// ---- the same on foot, frames of 14 bytes ----
function onSteps(p,d){if(d.byteLength>10+WIN*14)return strike(p);const v=new DataView(d),n=v.getUint8(9);if(n<1||n>WIN||d.byteLength!==10+n*14)return strike(p);if(!p.ready)return;p.seen=now();if(!p.man||p.man.fly)return;
 const see=v.getUint32(1)/1000,first=v.getUint32(5);let last=p.q.length?p.q[p.q.length-1].seq:p.seq;if(first+n-1<=last)return;if(first+n-1>last+4000)return strike(p);const lag=clamp(A.time-see,0,LAG_MAX);p.lag+=(lag-p.lag)*0.15;
 let left=0;for(let i=0;i<n;i++)left+=v.getUint8(10+i*14)/1000;for(let i=0;i<n;i++){const s=first+i,o=10+i*14,seen1=see-left;left-=v.getUint8(o)/1000;if(s<=last)continue;last=s;p.q.push({seq:s,see:seen1,dt:clamp(v.getUint8(o),1,50)/1000,f:clamp(v.getInt8(o+1)/127,-1,1),s:clamp(v.getInt8(o+2)/127,-1,1),a:v.getUint8(o+3),yaw:u16(v.getUint16(o+4)),pitch:clamp(v.getInt16(o+6)/20000,-1.5,1.5),b:v.getUint8(o+8),sy:u16(v.getUint16(o+10)),sp:clamp(v.getInt16(o+12)/20000,-1.55,1.55)})}
 if(p.q.length>200)p.q.splice(0,p.q.length-200)}
function drive(t,f){t.throttle=clamp(f.th,-1,1);t.steer=clamp(f.st,-1,1);const rf=f.mils&32768;t.aimYaw=rf?t.yaw+t.tur:f.ay;t.aimPitch=rf?t.pitch:clamp(f.ap,-1.5,1.5);
 if(t.v.spaTable){t.milsMode=!!(f.f&B.MILS);t.mils=A.RSTATS.clampMils(t,f.mils&32767)}}
// the player's own turret glide, without the sounds and messages that belong to the host's own tank
function runAs(t,dt){const r=A.onRepair,mg=t.mg;A.onRepair=null;t.mg=false;t.isPlayer=true;try{upd.call(t,dt)}finally{t.isPlayer=false;t.mg=mg;A.onRepair=r;t.sync()}if(t.mg&&t.alive)t.fireMG(dt)}
function netUpdate(dt){const t=this,p=t.net;if(!p||!t.alive){if(p){if(p.q.length)p.seq=p.q[p.q.length-1].seq;p.q.length=0}return upd.call(t,dt)}
 p.credit=Math.min(CREDIT,p.credit+dt);let ran=0;
 while(p.q.length&&t.alive){const f=p.q[0];if(f.dt>p.credit+0.05)break;p.q.shift();p.credit-=f.dt;p.seq=f.seq;ran+=f.dt; // the credit stops anyone from running their clock fast
  const a2=(f.f&(B.HE|B.WP))===(B.HE|B.WP)&&!!A.REAL&&!!A.REAL.alt(t),am=a2?'AP':f.f&B.WP&&t.v.rockets?'RKT':f.f&B.WP&&A.wp&&A.wp.has(t.v)?'WP':f.f&B.HE?'HE':'AP';if(am!==t.ammo){t.ammo=am;t.reloadT=Math.max(t.reloadT,t.v.reload*0.5)}
  if(am==='AP'&&!!t.altOn!==a2){t.altOn=a2;if(A.REAL.altLeft(t))t.reloadT=Math.max(t.reloadT,t.v.reload*0.5)}
  if(f.f&B.REP)t.startRepair();if(f.f&B.SMOKE)t.fireSmoke();if(f.f&B.EXT)t.extinguish();if(f.f&B.FIRE)t.fireMain();
  drive(t,f);const rf=!!(f.mils&32768)&&A.RG;t.mg=!rf&&!!(f.f&B.MG);runAs(t,f.dt);if(rf&&t.alive)A.RG.friend(t,f.ay,f.ap,!!(f.f&B.MG),f.dt)}
 if(ran)p.starve=0;else if((p.starve+=dt)>0.5){t.throttle=t.steer=0;t.mg=false;runAs(t,dt)}} // nobody answers: the tank stops, but still burns, reloads and can be hit
const bot0=A.updateBot;A.updateBot=function(t,dt){if(t.net)return;return bot0.apply(this,arguments)};
const respawn0=A.respawn;A.respawn=function(t){if(N.mode==='guest'){if(t===A.player&&!t.alive)put(N.r,JSON.stringify({t:'spawn',key:A.nextKey||t.key}));return t}
 if(t.net)return t; // stays down until its player picks a tank
 const n=respawn0.apply(this,arguments);if(N.mode==='host'){fresh(n);N.ev.push(['T',...row(A.tanks.indexOf(n))])}return n};
// ---- the host checks a friend's shell against the tanks as that friend saw them ----
const shells0=A.updateShells;A.updateShells=function(dt){if(N.mode!=='host'||N.phase!=='play'||!N.peers.length||!A.shells.some(s=>s.owner&&s.owner.net))return shells0(dt);
 const all=A.shells,mv=window.SFX&&SFX.moveShells;if(mv)SFX.moveShells=()=>{};
 try{A.shells=all.filter(s=>!(s.owner&&s.owner.net));shells0(dt);const keep=A.shells;
  for(const p of N.peers){const mineAll=all.filter(s=>s.owner&&s.owner.net===p);for(const lag of new Set(mineAll.map(s=>s.nlag===undefined?p.lag:s.nlag))){const own=mineAll.filter(s=>(s.nlag===undefined?p.lag:s.nlag)===lag),back=[];
   for(const t of A.tanks){if(t.net===p||!t.hist)continue;const h=at(t.hist,A.time-lag);if(!h)continue;back.push([t,t.pos.x,t.pos.y,t.pos.z,t.yaw,t.tur]);t.pos.set(h.x,h.y,h.z);t.yaw=h.yaw;t.tur=h.tur;t.sync()}
   const menB=[];for(const s of A.inf)if(s.alive&&s.hist&&!s.car&&!s.ride){const h=at(s.hist,A.time-lag);if(h){menB.push([s,s.x,s.y,s.z]);s.x=h.x;s.y=h.y;s.z=h.z}}
   const plB=[];for(const s of[A.player,...N.peers.map(q=>q.man)])if(s&&s.foot&&!s.fly&&s.net!==p&&s.alive&&s.hist){const h=at(s.hist,A.time-lag);if(h){plB.push([s,s.pos.x,s.pos.y,s.pos.z]);s.pos.set(h.x,h.y,h.z)}}
   A.shells=own;try{shells0(dt)}finally{for(const[s,x,y,z]of menB)if(s.alive){s.x=x;s.y=y;s.z=z}for(const[s,x,y,z]of plB)s.pos.set(x,y,z);for(const[t,x,y,z,yaw,tur]of back){t.pos.set(x,y,z);t.yaw=yaw;t.tur=tur;t.sync()}}keep.push(...A.shells)}}
  for(const s of all)if(s.owner&&s.owner.net&&s.owner.net.dead&&keep.indexOf(s)<0)keep.push(s);A.shells=keep}
 finally{if(mv){SFX.moveShells=mv;SFX.moveShells()}}};
function at(H,t){for(let i=H.length-1;i>0;i--){const a=H[i-1],b=H[i];if(a.t<=t){const k=clamp((t-a.t)/((b.t-a.t)||1),0,1);return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,yaw:a.yaw+wrap(b.yaw-a.yaw)*k,tur:a.tur+wrap(b.tur-a.tur)*k}}}return H[0]||null}
// ---- what happens on the host is told to the friends ----
if(A.RG)A.RG.tell=(t,y,p,who)=>{if(N.mode==='host'&&N.phase==='play'){const i=A.tanks.indexOf(t);if(i>=0)N.ev.push(['q',i,r3(y),r3(p),code(who)])}};
if(A.REAL)A.REAL.tell=(w,o,t)=>{if(N.mode!=='host'||N.phase!=='play')return;let a=null;for(const q of new Set([o&&o.net,t.net]))if(q&&q.pev&&q.pev.length<60)q.pev.push(['rx',a=a||A.REAL.pack(w,t),t.net===q?1:0])};
const spawn0=A.spawnShell;A.spawnShell=function(owner,p,vel,type,cal){
 if(owner&&owner.foot&&!owner.fly&&N.mode){if(inTick&&owner===N.man)N.shot=[Math.atan2(vel.x,vel.z),Math.asin(clamp(vel.y/(vel.length()||1),-1,1))];
  else if(owner.fr&&owner.fr.b&M2.SHOT){const f=owner.fr,c=Math.cos(f.sp),d=new V3(Math.sin(f.sy)*c,Math.sin(f.sp),Math.cos(f.sy)*c),e=Math.cos(f.pitch);if(d.x*Math.sin(f.yaw)*e+d.y*Math.sin(f.pitch)+d.z*Math.cos(f.yaw)*e>0.9)vel.copy(d.multiplyScalar(vel.length()))}} // the shot goes where the friend saw it go
 const s=spawn0.apply(this,arguments),k=TYPES.indexOf(type),i=N.mode==='host'&&k>=0?code(owner):-1;
 if(N.mode==='host'&&owner&&owner.fr)s.nlag=Math.round(clamp(A.time-owner.fr.see,0,LAG_MAX)*100)/100; // the very moment this shot was aimed at
 if(i!==-1)N.ev.push(['S',i,k,...[p.x,p.y,p.z,vel.x,vel.y,vel.z].map(r2),cal,A.wp&&A.wp._W.firing===owner?1:type==='AP'&&A.REAL&&A.REAL.on&&owner.v&&owner.altOn&&A.REAL.useAlt(owner)?2:0,...(owner.fly?[r3(owner.yaw+(k===3?dirOff(owner,s)[0]:0)),r3(k===3?dirOff(owner,s)[1]:0)]:[])]);return s};
// which way a helicopter's rocket pushes: its speed when it leaves, without the speed of the helicopter
const dirOff=(f,s)=>{const d=_v.copy(s.v).sub(f.vel).normalize();return[wrap(Math.atan2(d.x,d.z)-f.yaw),Math.asin(clamp(d.y,-1,1))]};
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
let apply=false,ownRun=false; // guest: true while a change ordered by the host is carried out; true while your own tank moves
const kill0=A.kill;A.kill=function(t,by){if(N.mode==='guest'&&!apply)return;const was=t.alive;
 if(N.mode==='host'&&was&&by&&by.net&&by.team!==t.team){by.net.pts++;A.bank[by.team]=(A.bank[by.team]||0)-1}
 const r=kill0.apply(this,arguments);
 if(N.mode&&was&&!t.alive){if(N.mode==='host')N.ev.push(['K',A.tanks.indexOf(t),code(by)]);const f=A.feed[0],nm=x=>x?x.isPlayer?'You':x.pname||(x.net&&x.net.name)||x.v.name:'';if(f)f.txt=(by?nm(by)+' ':'')+'destroyed '+(t.isPlayer?'you':nm(t))}return r};
const report0=A.report;A.report=function(r){if(N.mode==='guest'&&!apply){if(r.shooter===A.player)N.stats.sawHit=(N.stats.sawHit||0)+1;return}if(N.mode==='host'){const s=code(r.shooter),g=A.tanks.indexOf(r.target);
 if(s!==-1&&g>=0)N.ev.push(['R',s,g,Math.max(0,ZONES.indexOf(r.zone)),Math.max(0,FACES.indexOf(r.face)),r.res||0,Math.round(r.dmg||0),Math.max(0,KINDS.indexOf(r.kind)),r.pen?1:0,r.ob||0,Math.round(+r.spill||0),(r.fire?1:0)+(r.arc?(r.arc.spot?2:0)+(r.arc.weak?4:0):0),r.pct?1:0,...(r.split?[r.split.turret,r.split.track,r.split.hull].map(x=>Math.round(x)||0):[0,0,0]),...['turret','track','hull'].map(z=>Math.ceil(clamp(r.target.hp[z]/(r.target.v.hp[z]||1),0,1)*1000)),...(r.real&&(r.shooter.net||r.target.net)?[A.REAL.text(r)]:[])])}return report0.apply(this,arguments)};
const solid0=A.damageSolid;A.damageSolid=function(o,dmg,x,y,z,he){if(N.mode==='guest'&&!apply&&!(ownRun&&o.kind==='wall'))return;const w=o&&o.fwd||o;
 if(N.mode==='host'&&o&&o.alive&&w.nid!=null){N.changed.add(w);x=r2(x);y=r2(y);z=r2(z);N.ev.push(['D',w.nid,Math.round(dmg),r2(x),r2(y),r2(z),he?1:0])}return solid0.call(this,o,dmg,x,y,z,he)};
if(A.killInf){const f=A.killInf;A.killInf=function(s,by){const was=s&&s.alive,r=f.apply(this,arguments);if(N.mode==='host'&&was&&!s.alive&&by&&by.net&&by.team===s.team)N.ev.push(['k',code(by),r2(s.x),r2(s.z)]);return r}}
for(const k of['killInf','cdrHit','civKill','lampHit'])if(A[k]){const f=A[k];A[k]=function(){if(N.mode==='guest'&&!apply)return;return f.apply(this,arguments)}}
const fire0=TP.startFire;TP.startFire=function(){if(N.mode==='guest'&&!apply)return false;return fire0.apply(this,arguments)};
if(A.dig)A.onHole=q=>{if(N.mode==='host'&&N.phase==='play')N.ev.push(['ho',...q])}; // shell holes: the host digs, friends get the same ones (holes.js)
const smoke0=TP.fireSmoke;TP.fireSmoke=function(){const r=smoke0.apply(this,arguments);if(r&&N.mode==='host')N.ev.push(['F',A.tanks.indexOf(this)]);return r};
{const say0=A.say;if(say0)A.say=function(s){return s&&s.gh?false:say0.apply(this,arguments)}} // a real player never speaks the AI's lines
const points0=A.updatePoints;A.updatePoints=function(){if(N.mode!=='host')return points0.apply(this,arguments);const was=A.M.points.map(p=>p.owner),n0=A.inf.length;for(const p of N.peers){const m=p.man;if(m&&m.alive&&!m.fly)for(let i=0;i<3;i++)A.inf.push({alive:true,team:m.team,x:m.x,z:m.z})}
 let r;try{r=points0.apply(this,arguments)}finally{A.inf.length=n0} // a friend on foot counts for three men, like the host
 A.M.points.forEach((p,i)=>{if(p.owner&&p.owner!==was[i])for(const q of N.peers)if(q.team===p.owner)q.pts++});return r};
if(A.apcStep){const f=A.apcStep;A.apcStep=function(){if(N.mode!=='host'||N.phase!=='play')return f.apply(this,arguments);const was=A.tanks.slice();f.apply(this,arguments); // carriers join and leave the list of tanks
 for(let i=was.length-1;i>=0;i--)if(A.tanks.indexOf(was[i])<0)N.ev.push(['X',i]);A.tanks.forEach((t,i)=>{if(was.indexOf(t)<0){fresh(t);N.ev.push(['T',...row(i)])}})}}
let inInf=false;{const f=A.updateInf;A.updateInf=function(){if(N.mode==='guest'&&N.phase==='play')return;inInf=true;try{return f.apply(this,arguments)}finally{inInf=false}};const b=A.burst;A.burst=function(k,x,y,z,s){if(inInf&&k==='he'&&N.mode==='host'&&N.phase==='play')N.ev.push(['B',r2(x),r2(y),r2(z),r2(s||1)]);return b.apply(this,arguments)}}
if(A.spawnInf){const f=A.spawnInf;A.spawnInf=function(){return N.mode==='guest'&&N.up?null:f.apply(this,arguments)}} // on a friend's side the men come from the host
function hostStep(dt){if(A.M===N.M)menStep(dt);step0.call(A,dt);if(A.M!==N.M)return;shipsHost();if(hooked){menAfter(dt);flyAfter(dt);waysOut()}
 const tick=N.tickT+dt>=1/HZ;for(const t of A.tanks){if(!t.hist)fresh(t);const H=t.hist;if(t.net&&!tick&&H.length)continue;H.push({t:A.time,x:t.pos.x,y:t.pos.y,z:t.pos.z,yaw:t.yaw,tur:t.tur});while(H.length>2&&H[1].t<A.time-HIST)H.shift()}
 for(const p of N.peers)if(p.idx!=null){const t=A.tanks[p.idx];if(t&&t.net===p&&t.mesh&&t.alive){const e=t._e;if(e.x===undefined||Math.hypot(e.x-t.pos.x,e.z-t.pos.z)>4){e.x=t.pos.x;e.z=t.pos.z}const k=1-Math.exp(-dt/0.06);e.x+=(t.pos.x-e.x)*k;e.z+=(t.pos.z-e.z)*k;t.mesh.position.x=e.x;t.mesh.position.z=e.z}} // controls arrive in bursts: only the picture is smoothed
 if(A.ended){N.ev.push(['E',['US','GER','draw'].indexOf(A.ended.win),Math.max(0,WHY.indexOf(A.ended.why))])}
 lampsOut(dt);N.tickT+=dt;const send=N.tickT>=1/HZ||A.ended;if(!send)return;N.tickT=Math.min(N.tickT-1/HZ,1/HZ);N.tickN++;
 const live=N.peers.filter(p=>p.ready);if(live.length){const tell1=L=>JSON.stringify({t:'ev',at:Math.round(A.time*1000),ev:L}),ev=N.ev.length?tell1(N.ev):null;
  nadesTell();const near=N.tickN%INFEVERY===0,c=common(near);menAll();for(const p of live){if(A.REAL&&A.REAL.on){const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p&&t.v){const k=A.REAL.stateKey(t);if(k!==p.rk){p.rk=k;p.pev.push(['rd',A.REAL.stateRow(t)])}}}
   if(p.pev.length)put(p.r,tell1(N.ev.concat(p.pev.splice(0))));else if(ev)put(p.r,ev);put(p.u,withMen(p,stateFor(p,c),near))}}
 N.ev=[];if(A.ended)hostLobby()}
// ---- the state, 20 times a second: a part for everyone and a part for the one it goes to ----
const buf=new ArrayBuffer(3000),W=new DataView(buf);
// a craft far out at sea is past what the short number holds: beyond 600 m it counts in steps of 20 cm
const farZ=z=>Math.abs(z)<=600?z*50:Math.sign(z)*(30000+(Math.abs(z)-600)*5),zFar=v=>Math.abs(v)<=30000?v/50:Math.sign(v)*(600+(Math.abs(v)-30000)/5);
function common(withInf){let o=0;const u8=v=>{W.setUint8(o,v);o++},i8=v=>{W.setInt8(o,clamp(Math.round(v),-127,127));o++},u2=v=>{W.setUint16(o,v);o+=2},i2=v=>{W.setInt16(o,clamp(Math.round(v),-32767,32767));o+=2},f4=v=>{W.setFloat32(o,v);o+=4};
 f4(A.timeLeft);u2(A.score.US||0);u2(A.score.GER||0);for(const p of A.M.points){u8(OWN.indexOf(p.owner||null));i8(p.prog*127)}u8(A.hold?OWN.indexOf(A.hold.team):0);u8(A.hold?clamp(Math.ceil(A.hold.left),0,255):0);for(const v of A.ticketRow())u2(clamp(v,0,65535));
 u8(A.tanks.length);A.tanks.forEach((t,i)=>{const H=t.hp,V=t.v.hp;u8(t.gen);u8((t.alive?1:0)|(t.engineFire?2:0)|(t.mg&&t.alive?4:0)|(t.turretOut?8:0)|(t.immobile?16:0)|(t.repairT>0?32:0)|(t.fireSpread?64:0)|(A.time-(t._aT||-9)<0.3?128:0));
  i2(t.pos.x*50);i2(farZ(t.pos.z));u2(q16(t.yaw));u2(q16(t.tur));i2(t.pitch*20000);i8(t.speed*5);for(const z of['hull','turret','engine','track'])u8(Math.ceil(clamp(H[z]/(V[z]||1),0,1)*255))});
 u8(withInf?1:0);
 if(withInf){const L=(A.civ||[]).slice(0,20);u8(L.length);for(const c of L){if(!c.nid){N.cid=((N.cid||0)%250)+1;c.nid=N.cid}u8(c.nid);u8((c.v&3)|(c.alive?4:0)|(Math.max(0,CIV.indexOf(c.st))<<3));i2(c.x*50);i2(c.z*50);u8(q16(c.yaw)>>8)}}
 footCommon(u8,i8,i2,u2);flyCommon(u8,i8,i2,u2);
 return buf.slice(0,o)}
let MEN=76;let menL=[];function menAll(){menL=A.inf.filter(s=>!s.car&&!s.ride&&!s.gh);for(const s of menL)if(!s.nid||s.nM!==A.M){do N.nid=(N.nid%65000)+1;while(A.manVoice&&N.nid%3!==A.manVoice(s)%3||A.CARVED&&A.CARVED.badId(s,N.nid));s.nid=N.nid;s.nM=A.M}}
function withMen(p,c,near){MEN=76-2*Math.max(0,A.tanks.length-10);let L=menL;if(L.length<=MEN){if(!near)L=[]}else{const o=p.man?p.man.pos:A.tanks[p.idx]?A.tanks[p.idx].pos:{x:0,z:0};
  if(near||!p.nearM){const D=L.map(s=>[(s.x-o.x)*(s.x-o.x)+(s.z-o.z)*(s.z-o.z),s]).sort((a,b)=>a[0]-b[0]);p.nearM=new Set(D.slice(0,MEN).map(q=>q[1]));if(near)L=[...p.nearM]}
  if(!near){const F=L.filter(s=>!p.nearM.has(s)).sort((a,b)=>a.nid-b.nid);let i=F.findIndex(s=>s.nid>(p.farN||0));if(i<0)i=0;L=F.slice(i,i+MEN);if(L.length<MEN)L=L.concat(F.slice(0,Math.min(i,MEN-L.length)));p.farN=L.length?L[L.length-1].nid:0}}
 const n=c.byteLength,out=new Uint8Array(n+1+L.length*8),v=new DataView(out.buffer);out.set(new Uint8Array(c));let o=n;const c5=x=>clamp(Math.round(x*50),-32767,32767);v.setUint8(o++,L.length);
 for(const s of L){v.setUint16(o,s.nid);v.setInt16(o+2,c5(s.x));v.setInt16(o+4,c5(s.z));v.setUint8(o+6,q16(s.yaw||0)>>8);v.setUint8(o+7,(s.down&&A.medNet?(s.team==='US'?1:0)|(s.mg?4:0)|A.medNet.flags(s):(s.team==='US'?1:0)|(s.alive?2:0)|(s.mg?4:0)|((A.rooms&&A.rooms.up(s)?3:s.engT>0&&!s.cov?s.stance||0:0)<<3)|(s.burst>0?32:0)|(s.alive&&s.hold>0?64:0)|(s.snp&&s.snp.st===1&&!(s.snp.wild>0)&&s.snp.o&&s.snp.see?128:0)));o+=8}return out.buffer}
const CIV=['walk','work','flee','cower'];
const OWNB=54;
function stateFor(p,c){if(p.man)return p.man.fly?flyState(p,c):footState(p,c);const out=new Uint8Array(5+OWNB+c.byteLength),v=new DataView(out.buffer),t=A.tanks[p.idx];let o=0;v.setUint8(o,2);o++;v.setUint32(o,Math.round(A.time*1000));o+=4;
 v.setUint32(o,p.seq);o+=4;for(const x of[t.pos.x,t.pos.z,t.yaw,t.tur,t.pitch,t.speed,t.reloadT,t.repairT,t.repairCd,t.extCd]){v.setFloat32(o,x);o+=4}
 v.setUint16(o,t.apLeft);o+=2;v.setUint16(o,t.heLeft);o+=2;v.setUint8(o,t.mag||0);o++;v.setUint8(o,t.smokeLeft);o++;v.setUint8(o,t.extCharges);o++;v.setUint8(o,t.gen);o++;v.setUint16(o,Math.min(65535,p.pts));o+=2;
 out.set(new Uint8Array(c),5+OWNB);return out.buffer}

// ================= GUEST =================
N.join=async function(code){N.leave();noOffer();code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==8)throw new Error('A code has 8 letters and numbers.');N.mode='guest';N.up=false;N.snaps=[];N.evq=[];N.seq=0;N.pend=[];N.hist=[];N.ms=0;N.sendT=0;N.view=null;N.men=new Map();N.trk=new Map();N.err=[];N.who=new Map();N.gh=new Map();clearFoot();N.inMap=false;N.seats=[];N.phase=null;N.stat='Reaching your friend...';
 return new Promise(async(ok,bad)=>{let settled=false;const yes=()=>{settled=true;ok(true)},stop=e=>{const inMap=N.inMap;N.leave();if(inMap&&A.isRunning())A.toLobby();if(settled)tell('You are not in the match',e.message);else bad(e)};try{const{w,m}=await connect('/join?code='+code,m=>{if(N.via===w){if(m.t==='closed'||m.t==='no')N.r.onclose();return}if(N.ws!==w)return;if(m.t==='relay'){if(!N.hi)round();return}if(m.t==='sig'&&m.s)N.pc.sig(m.s);else if(m.t==='no')stop(new Error('The match is full or over.'));else if(m.t==='closed'&&!N.up)N.ws=null});
  N.ws=w;const pc=N.pc=peerConn(m.ice,s=>say(w,{t:'sig',s}));N.u=pc.createDataChannel('u',UNREL);N.r=pc.createDataChannel('r',REL);N.u.binaryType='arraybuffer';
  const uOk=bucket(60,60),rOk=bucket(80,400),ask=()=>{if(N.pc===pc&&!N.hi&&!N.via){N.stat='No direct line. Trying another way...';say(w,{t:'relay'})}};
  const round=()=>{const{u,r}=N,q=pipe(w,60);N.via=w;N.ws=null;w.bin=q.take;for(const k of['onmessage','onopen','onclose']){q.u[k]=u[k];q.r[k]=r[k];u[k]=r[k]=null}pc.onconnectionstatechange=null;pc.close();N.u=q.u;N.r=q.r;N.r.onopen()};setTimeout(ask,pc.none?0:12000);
  N.u.onmessage=lagged(e=>{if(uOk()&&N.mode==='guest')try{onState(e.data)}catch(x){N.badState=(N.badState||0)+1}});
  N.r.onmessage=lagged(e=>{if(!rOk()||N.mode!=='guest')return;try{onTell(e.data,yes,stop)}catch(x){console.warn('net',x)}},true);
  N.r.onopen=()=>put(N.r,JSON.stringify({t:'hello',name:cleanName(N.name),rules:rules(),key:N.foot||A.sel.veh,dev:devMark()}));
  N.r.onclose=()=>{if(N.pc===pc)lost('The host left, so the match is over.')};pc.onconnectionstatechange=()=>{if(N.pc===pc&&pc.connectionState==='failed'){if(!N.hi)ask();else lost('Lost the connection to the host.')}};
  setTimeout(()=>{if(N.pc===pc&&!N.hi)stop(noWay(pc))},35000)}catch(e){stop(e)}})};
const noWay=pc=>Object.assign(new Error('Your browser and the host\'s could not connect. '+reason(pc,'Your','The host\'s')),{again:true});
function lost(why){if(N.mode!=='guest'||!N.phase)return;N.leave();if(A.ended&&!document.getElementById('end').classList.contains('hide'))endNames(false);else A.toLobby();N.lastNote=why;tell('You are out of the match',why)}
const WHYNO=['','You and the host have different versions of the game.','You and the host have different versions of the map.','That side has no free tank.','The host removed you from this match.'];
// a random mark of this browser, told to the host only, so that a removed player stays out under any name
const devMark=()=>{let d=null;try{d=localStorage.getItem('ahmark')}catch(e){}if(!/^[a-z0-9]{8,24}$/.test(d||'')){d=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b+256).toString(16).slice(1)).join('');try{localStorage.setItem('ahmark',d)}catch(e){}}return d};
function onTell(d,ok,stop){if(typeof d!=='string'||d.length>65536)return;const m=JSON.parse(d);
 if(m.t==='no')return stop(Object.assign(new Error(WHYNO[m.why]||'The host said no.'),{differ:m.why===1||m.why===2}));
 if(m.t==='chat'){if(N.hi&&A.CHAT&&Number.isInteger(m.w)&&m.w>=0&&m.w<=200&&typeof m.x==='string'&&SIDES.includes(m.s))A.CHAT.add(m.w,cleanName(m.n),m.s===N.side,m.x,m.w===(N.phase==='lobby'?N.myId:N.id));return}
 if(m.t==='vs'||m.t==='vt'||m.t==='vl'){if(N.hi&&A.VOICE)A.VOICE.tell(m);return}
 if(m.t==='lobby'){if(!(window.MAP_LIST||[]).some(x=>x.key===m.map)||!Array.isArray(m.L))return;if(m.end&&N.up){setTimeout(()=>{if(N.mode==='guest')onTell(JSON.stringify({...m,end:false}),ok,stop)},1500);return} // the round's last moments are still being shown
  const first=!N.phase,was=N.phase;N.hi=true;N.heard=now();N.phase='lobby';N.up=false;N.myId=m.id;N.room={map:m.map,go:m.go===true,on:m.on===true,wx:wxList(m.map).some(o=>o[0]===m.wx)?m.wx:'',men:Number.isInteger(m.men)&&m.men>0&&m.men<=200?m.men:0,tix:Number.isInteger(m.tix)&&m.tix>0&&m.tix<65536?m.tix:0,len:A.matchset&&A.matchset.mins.includes(m.len)?m.len:0,bots:Number.isInteger(m.bots)&&m.bots>=3&&m.bots<=15?m.bots:0,real:m.real===true};
  if(first){N.keep=myPick();if(N.ws){const w=N.ws;N.ws=null;w.close()}}
  N.seats=m.L.slice(0,8).filter(q=>Array.isArray(q)&&Number.isInteger(q[0])).map(q=>[q[0],cleanName(q[1]),pickOk(q[2]),SIDES.includes(q[3])?q[3]:'US']);{const me=N.seats.find(q=>q[0]===m.id);if(me&&!first&&now()-(N.sideAt||-9)<3)me[3]=N.side;else N.side=me?me[3]:'US'}
  if(was==='play'){const E=A.isRunning()&&(N.evq||[]).flatMap(q=>q.ev).find(e=>Array.isArray(e)&&e[0]==='E');N.evq=[];if(E){event(E);finish();ui();return}N.who=new Map();if(A.isRunning())lobby0.call(A);lobbySoon()}else if(first){lobbyShow();ok(true)}else lobbyFill();ui();return}
 if(m.t==='welcome'&&(!N.hi||N.phase==='lobby')){clearTimeout(N.upTo);lobbyHide();if(A.ended)lobby0.call(A);N.phase='play';N.up=false;N.sky={};N.civ=new Map();N.heard=now();N.snaps=[];N.evq=[];N.seq=0;N.pend=[];N.hist=[];N.ms=0;N.sendT=0;N.view=null;N.men=new Map();N.trk=new Map();N.who=new Map();clearFoot();if(!(window.MAP_LIST||[]).some(x=>x.key===m.map)||!OWN.includes(m.team)||!m.team||!Number.isInteger(m.seed))return stop(new Error('bad welcome'));N.hi=true;N.id=m.id;N.seed=m.seed>>>0;N.lay=Number.isInteger(m.lay)&&m.lay>=0&&m.lay<64?m.lay:null;if(!N.keep)N.keep=myPick();
  const T0=freeTanks(m.map,m.team),key=T0.includes(A.sel.veh)?A.sel.veh:T0[0]||null;Object.assign(A.sel,{map:m.map,team:m.team,foot:null});if(key)A.sel.veh=key;setEra(m.map);limits(true);N.inMap=true;N.stat='Loading the map...';const pc0=N.pc;A.resumeWx=typeof m.wx==='string'&&/^[a-z0-9_]{1,20}$/i.test(m.wx)?m.wx:null;if(A.REAL)A.REAL.follow(m.real===true);if(A.matchset){A.matchset.force=A.matchset.okLen(m.len);A.matchset.forceN=Number.isInteger(m.bots)&&m.bots>=3&&m.bots<=15?m.bots:5}
  needFoot().then(()=>N.pc===pc0&&A.deploy()).then(good=>{N.seed=N.lay=null;A.resumeWx=null;if(A.matchset)A.matchset.force=null;if(N.mode!=='guest'||N.pc!==pc0){if(good&&!N.mode&&A.isRunning())A.toLobby();return}if(!good)return stop(new Error('The map did not load.'));N.M=N.joined=A.M;if(EN())EN().ready();for(const s of A.inf)if(s.mesh)A.scene.remove(s.mesh);A.inf=[];for(const c of A.civ||[])if(c.mesh)A.freeMesh(c.mesh);A.civ=[];N.civ=new Map();N.sky={};N.off=null;N.ht=null;N.side=m.team;if(A.vnLife)A.vnLife.on=false;A.shells=[];warmHands();put(N.r,JSON.stringify({t:'ready',map:mapHash(),key:N.foot||key||A.sel.veh}));N.stat='Taking your place in the match...';clearTimeout(N.ansT);N.ansT=clearTimeout(N.upTo);N.upTo=setTimeout(()=>{if(N.pc===pc0&&N.phase==='play'&&!N.up)stop(new Error('The host did not answer.'))},30000)}).catch(e=>{if(N.pc===pc0)stop(e)})}
 else if(m.t==='state'&&N.phase==='play'&&!N.up){if(!Array.isArray(m.roster)||m.roster.length<A.tanks.length||m.roster.length>MAXT||!Array.isArray(m.solids))return stop(new Error('bad state'));
  apply=true;try{for(const s of m.solids){const o=N.solids[s[0]];if(!o||!fin(s[1]))continue;const w=o.tower;if(!w&&fin(s[2]))o.hitX=clamp(s[2],-99,99);if(s[1]>0&&w&&w.t===undefined&&fin(s[2],s[3],s[4])){if(s[2]>0)w.left=Math.min(w.left,s[2]);else solid0(o,w.left+0.1,w.x+clamp(s[3],-1,1)*3,w.base+1,w.z+clamp(s[4],-1,1)*3)}if(s[1]>0)o.hp=s[1];else if(o.alive)solid0(o,1e7,o.x,o.y,o.z)}}finally{apply=false}
  if(A.holesClear){A.holesClear();for(const q of(Array.isArray(m.holes)?m.holes:[]).slice(0,40))A.holeIn(q)}
  N.you=-1;N.you0=m.you;for(const q of(Array.isArray(m.pl)?m.pl:[]).slice(0,8))if(Array.isArray(q)&&Number.isInteger(q[0])&&q[0]!==N.id)N.who.set(q[0],{i:null,name:cleanName(q[1])});for(const r of m.roster)setTank(r);for(const q of(Array.isArray(m.ch)?m.ch:[]).slice(0,20))if(Array.isArray(q))N.chq.push([now(),q]);if(Array.isArray(m.tun)&&A.vnLife){const P=A.vnLife.props||[];P.forEach((g,i)=>{const t=m.tun[i];if(Array.isArray(t)&&fin(t[0],t[1]))g.position.set(t[0],A.H(t[0],t[1]),t[1]);else g.visible=false})}
  if(Array.isArray(m.ships)&&fin(m.at))for(const q of m.ships.slice(0,2))if(Array.isArray(q))shipMsg(q,m.at/1000);N.flq=(Array.isArray(m.pads)?m.pads:[]).slice(0,8).filter(Array.isArray);N.up=true;clearTimeout(N.ansT);N.heard=now();N.t0=now();if(N.ws){const w=N.ws;N.ws=null;w.close()}ui();ok(true)}
 else if(m.t==='pic'){if(N.phase==='play'&&N.up&&A.PRINTS)A.PRINTS.told(m)}
 else if(m.t==='paint'){const x=paintOk(m);if(x&&Number.isInteger(m.id)&&m.id>=0&&m.id<99)N.paint.set(m.id,x)}
 else if(m.t==='ev'&&N.phase==='play'&&Array.isArray(m.ev)&&m.ev.length<400&&fin(m.at)){for(const e of m.ev)if(Array.isArray(e)&&e[0]==='H'&&N.up)try{shipMsg(e.slice(1),m.at/1000)}catch(x){console.warn('net ship',x)}N.evq.push(m)}}
function setTank(r){const[i,key,team,slot,gen,who,name,x,z,yaw,nm,ls]=r;if(!Number.isInteger(i)||i<0||i>A.tanks.length||i>=MAXT||!Object.prototype.hasOwnProperty.call(window.VEH,key)||(team!=='US'&&team!=='GER')||!Number.isInteger(slot)||slot<0||slot>14)return;
 const o=A.tanks[i]||{},me=who===N.id;if(!o.v&&!window.VEH[key].apc)return;people(i,who,name,team);if(o.gen===gen&&o.key===key){o.pname=who>=0?cleanName(name):'';if(me)sitIn(i,o);return}
 if(o.mesh)A.scene.remove(o.mesh);if(o.flyTur){A.scene.remove(o.flyTur);A.flying=A.flying.filter(f=>f.o!==o.flyTur)}
 const nt=A.nameTank,tn=nt&&A.nameById&&Number.isInteger(nm)&&nm>=0?A.nameById(nm):null;if(typeof tn==='string')A.nameTank=t=>nt(t,tn);const ap=A.aiPaint;if(ap&&Number.isInteger(ls)&&ls>=0&&ls<40)A.aiPaint=t=>{const s=t.slot;t.slot=ls;try{ap(t)}finally{t.slot=s}};let n;try{n=A.spawnTank(key,team,me,slot)}finally{if(nt)A.nameTank=nt;A.aiPaint=ap}A.tanks.pop();A.tanks[i]=n;n.gen=gen;if(fin(x,z,yaw)&&Math.abs(x)<A.HALF&&Math.abs(z)<A.HALF)put2(n,{x,z,yaw:wrap(yaw)});n.pname=who>=0?cleanName(name):'';n.extCharges=me?n.extCharges:0;
 if(me){const w=A.player;if(w&&w.foot){N.man=null;w.charges=[];w.dispose()}N.you=i;A.player=n;N.hist=[];N.pend=[];N.flags=0;own(n);A.nextKey=null;A.uiSpawn();const d=document.getElementById('dead');if(d)d.classList.add('hide')}}
// who sits in which tank, from the host's list: tells you when someone comes or goes
function people(i,who,name,team){for(const[id,q]of N.who)if(q.i===i&&id!==who)q.i=null;
 if(!Number.isInteger(who)||who<0||who===N.id||N.who.size>8)return;const q=N.who.get(who);if(q){q.i=i;q.team=team}else N.who.set(who,{i,name:cleanName(name),team})}
// your own tank acts at once; the same frame number carries the order to the host
function own(t){const f=(name,bit)=>{const g=TP[name];t[name]=function(){const r=g.apply(this,arguments);if(r!==false)N.flags|=bit;return r}};f('fireMain',B.FIRE);f('startRepair',B.REP);f('fireSmoke',B.SMOKE);f('extinguish',B.EXT)}
function ownFrame(p,ms){const rf=A.RG&&A.RG.on===p?A.RG.out:null,q=v=>Math.round(clamp(v||0,-1,1)*127),fr={seq:++N.seq,ms,th:q(p.throttle),st:q(p.steer),ay:q16(rf?rf.yaw:p.aimYaw),ap:clamp(Math.round((rf?rf.pitch:p.aimPitch)*20000),-32767,32767),mils:clamp(Math.round(p.mils||0),0,32767)|(rf?32768:0),
  f:(N.flags||0)|(p.mg||rf&&rf.fire?B.MG:0)|(p.ammo==='HE'?B.HE:p.ammo==='WP'||p.ammo==='RKT'?B.WP:p.ammo==='AP'&&A.REAL&&A.REAL.alt(p)&&A.REAL.useAlt(p)?B.HE|B.WP:0)|(p.milsMode?B.MILS:0)};N.flags=0;
 p.throttle=fr.th/127;p.steer=fr.st/127;p.aimYaw=rf?p.yaw+p.tur:u16(fr.ay);p.aimPitch=rf?p.pitch:fr.ap/20000;ownRun=true;try{upd.call(p,ms/1000)}finally{ownRun=false} // drives on exactly the numbers that are sent
 if(N.pend.length&&N.pend[0].foot||N.hist.length&&N.hist[0].tur===undefined){N.pend=[];N.hist=[]} // the last steps on foot belong to another body
 N.pend.push(fr);if(N.pend.length>WIN)N.pend.shift();N.hist.push({at:now(),seq:fr.seq,x:p.pos.x,z:p.pos.z,yaw:p.yaw,tur:p.tur,pitch:p.pitch,speed:p.speed,reloadT:p.reloadT,repairT:p.repairT,repairCd:p.repairCd,extCd:p.extCd,apLeft:p.apLeft,heLeft:p.heLeft,mag:p.mag,smokeLeft:p.smokeLeft,extCharges:p.extCharges});if(N.hist.length>240)N.hist.shift()}
function sendInput(){const L=N.pend;if(!L.length)return;if(L[0].fly)return sendFly(L);if(L[0].foot){const b=new ArrayBuffer(10+L.length*14),v=new DataView(b);v.setUint8(0,3);v.setUint32(1,Math.max(0,Math.round((N.view||0)*1000)));v.setUint32(5,L[0].seq);v.setUint8(9,L.length);
  L.forEach((f,i)=>{const o=10+i*14;v.setUint8(o,f.ms);v.setInt8(o+1,f.f);v.setInt8(o+2,f.s);v.setUint8(o+3,f.a);v.setUint16(o+4,f.ay);v.setInt16(o+6,f.ap);v.setUint8(o+8,f.b);v.setUint16(o+10,f.sy);v.setInt16(o+12,f.sp)});return put(N.u,b)}
 const b=new ArrayBuffer(10+L.length*10),v=new DataView(b);v.setUint8(0,1);v.setUint32(1,Math.max(0,Math.round((N.view||0)*1000)));v.setUint32(5,L[0].seq);v.setUint8(9,L.length);
 L.forEach((f,i)=>{const o=10+i*10;v.setUint8(o,f.ms);v.setInt8(o+1,f.th);v.setInt8(o+2,f.st);v.setUint8(o+3,f.f);v.setUint16(o+4,f.ay);v.setInt16(o+6,f.ap);v.setUint16(o+8,f.mils)});put(N.u,b)}
function onState(d){if(!(d instanceof ArrayBuffer)||d.byteLength<5+OWNF+18||d.byteLength>3000||!N.up)return;const v=new DataView(d);const kind=v.getUint8(0);if(kind!==2&&kind!==4&&kind!==6)return;let o=1;const f4=()=>{const x=v.getFloat32(o);o+=4;if(!isFinite(x))throw new Error('number');return x},u8=()=>v.getUint8(o++),i8=()=>v.getInt8(o++),u2=()=>{o+=2;return v.getUint16(o-2)},i2=()=>{o+=2;return v.getInt16(o-2)},u4=()=>{o+=4;return v.getUint32(o-4)};
 const s={t:u4()/1000,at:now()};N.inB=(N.inB||0)+d.byteLength;if(N.snaps.length&&s.t<=N.snaps[N.snaps.length-1].t)return; // late or doubled
 const me=kind===6?readFly(u4,u8,u2,f4):kind===4?readMan(u4,u8,u2,f4):{ack:u4()};if(kind===2){for(const k of['x','z','yaw','tur','pitch','speed','reloadT','repairT','repairCd','extCd'])me[k]=f4();me.apLeft=u2();me.heLeft=u2();me.mag=u8();me.smokeLeft=u8();me.extCharges=u8();me.gen=u8();me.pts=u2()}
 s.left=f4();s.us=u2();s.ger=u2();s.pts=A.M.points.map(()=>[OWN[u8()]||null,i8()/127]);s.hold=[OWN[u8()]||null,u8()];s.tk=[u2(),u2(),u2()];const n=u8();if(n<6||n>MAXT)return;s.tanks=[];s.gen=new Map();
 for(let i=0;i<n;i++){const q={gen:u8(),f:u8(),x:i2()/50,z:zFar(i2()),yaw:u16(u2()),tur:u16(u2()),pitch:i2()/20000,speed:i8()/5,hp:[u8()/255,u8()/255,u8()/255,u8()/255]};s.tanks.push(q);s.gen.set(q.gen,q)}
 if(u8()){const c=u8();s.civ=[];for(let i=0;i<Math.min(c,20);i++)s.civ.push({id:u8(),f:u8(),x:i2()/50,z:i2()/50,yaw:u8()/256*PI2})}
 s.men=[];s.jp=[];for(let i=Math.min(u8(),4);i>0;i--){const q={id:u8(),gen:u8(),f:u8(),x:i2()/50,z:i2()/50,yo:u2(),yaw:u16(u2()),pit:i8()/80,n:u8()};q.pr=q.yo>32767;q.yo=(q.yo&32767)/100;s.men.push(q)};for(let i=Math.min(u8(),8);i>0;i--)s.jp.push({hi:u8(),d:u8(),f:u8(),x:i2()/50,z:i2()/50,yaw:u16(u2()),v:i8()/4});for(const j of s.jp)j.n=j.f>>1&7;readShips(u8,i8,i2,u2,s);const inf=[];for(let i=u8();i>0;i--)inf.push({t:s.t,id:u2(),x:i2()/50,z:i2()/50,yaw:u8()/256*PI2,f:u8()});
 for(const q of inf){let L=N.trk.get(q.id);if(!L){if(N.trk.size>=500)continue;N.trk.set(q.id,L=[])}L.push(q);if(L.length>8)L.shift()}
 N.heard=now();N.snaps.push(s);if(N.snaps.length>40)N.snaps.shift();if(kind===6)fixFly(me,s);else if(kind===4)fixMan(me,s);else fix(me,s)}
// compares your tank with the host's at the same frame number and takes out the difference, a bit at a time
function fix(m,s){const p=A.player;while(N.pend.length&&N.pend[0].seq<=m.ack)N.pend.shift();if(!p.isPlayer||p.foot||p.gen!==m.gen)return;A.myPoints=m.pts;const mine=s.tanks[N.you];if(mine&&mine.gen===p.gen){hp(p,mine);p.engineFire=!!(mine.f&2);p.fireSpread=!!(mine.f&64)}
 while(N.hist.length&&N.hist[0].seq<m.ack)N.hist.shift();const h=N.hist[0];if(!h||h.seq!==m.ack||!p.alive)return;{const o=s.t-h.at;N.off=N.off==null||Math.abs(o-N.off)>1?o:N.off+(o-N.off)*0.05}if(p.ride&&p.ride.rec)return;const far=Math.hypot(m.x-h.x,m.z-h.z);N.err.push(far);if(N.err.length>4000)N.err.shift();
 const add=(k,e)=>{p[k]+=e;for(const q of N.hist)q[k]+=e},snap=far>5,K=snap?1:0.25;const ex=(m.x-h.x)*K,ez=(m.z-h.z)*K;if(Math.hypot(ex,ez)>0.002){p.pos.x+=ex;p.pos.z+=ez;for(const q of N.hist){q.x+=ex;q.z+=ez}}if(snap)N.stats.snaps=(N.stats.snaps||0)+1;
 for(const k of['yaw','tur'])add(k,wrap(m[k]-h[k])*K);for(const k of['pitch','speed'])add(k,(m[k]-h[k])*K);
 for(const k of['reloadT','repairT','repairCd','extCd'])if(Math.abs(m[k]-h[k])>0.12)add(k,m[k]-h[k]);for(const k of['apLeft','heLeft','mag','smokeLeft','extCharges'])if(m[k]!==h[k])add(k,m[k]-h[k]);
 for(const k of['reloadT','repairT','repairCd','extCd'])p[k]=Math.max(0,p[k])}
function hp(t,s){['hull','turret','engine','track'].forEach((z,i)=>{t.hp[z]=s.hp[i]*(t.v.hp[z]||0)});t.turretOut=!!(s.f&8);t.immobile=!!(s.f&16)}
// the moment everyone else is shown at: the newest state, minus a little more than the line's own unevenness
function clock(dt){const S=N.snaps;if(!S.length)return false;const L=S.slice(-20).map(s=>s.at-s.t),mn=Math.min(...L),late=L.map(x=>x-mn).sort((a,b)=>a-b)[Math.floor(L.length*0.95)];N.delay=(N.delay||0.1)+((0.075+late)-(N.delay||0.1))*0.05;
 const want=now()-mn-N.delay;if(N.view==null||Math.abs(want-N.view)>0.5)N.view=want;else N.view+=dt*(1+clamp((want-N.view)*2,-0.12,0.12));return true}
function guestStep(dt){A.time+=dt;if(N.phase!=='play')return;if(!N.up||A.M!==N.M)return;if(A.press&&A.press.tick)A.press.tick(dt);lampAsk();if(!clock(dt))return;if(hooked)footMap();const S=N.snaps;let p=A.player;
 if(p.foot){if(now()-(N.ftAt||0)>0.15&&(p._mine||p.fly)){p.inp={f:0,s:0,sprint:false,ads:false};if(p.fly){Object.assign(p.i,{t:0,y:0,lvl:true});p.kp=p.kr=0;p.fR=p.fM=p.fG=false}p.tick(dt);N.ftAt=0}} // a hidden page: he stands still, but the host still hears from him
 else{N.ms+=dt*1000;while(N.ms>=1){const ms=Math.min(50,Math.floor(N.ms));N.ms-=ms;if(p.alive)ownFrame(p,ms);else upd.call(p,ms/1000)}}
 if((N.sendT+=dt)>=SEND){N.sendT=Math.min(N.sendT-SEND,SEND);sendInput()}
 while(N.evq.length&&N.evq[0].at/1000<=N.view)for(const e of(G9&&(G9.evAt=N.evq[0].at/1000),N.evq.shift().ev)){apply=true;try{event(e)}catch(x){console.warn('net event',x)}finally{apply=false}if(A.ended)return finish()}
 p=A.player;
 // the two states around that moment
 let i=S.length-1;while(i>0&&S[i].t>N.view)i--;const a=S[i],b=S[i+1]||null,k=b?clamp((N.view-a.t)/(b.t-a.t),0,1):0,ex=b?0:clamp(N.view-a.t,0,0.12);if(!b)N.stats.dry=(N.stats.dry||0)+dt;
 A.tanks.forEach((t,j)=>{if(t===p)return;const x=a.gen.get(t.gen),y=b&&b.gen.get(t.gen);if(!x){if(t.alive)upd.call(t,0);return}const go=y?k:0;
  const px=x.x+(go?(y.x-x.x)*go:Math.sin(x.yaw)*x.speed*ex),pz=x.z+(go?(y.z-x.z)*go:Math.cos(x.yaw)*x.speed*ex),yaw=x.yaw+(go?wrap(y.yaw-x.yaw)*go:0),tur=x.tur+(go?wrap(y.tur-x.tur)*go:0),pit=x.pitch+(go?(y.pitch-x.pitch)*go:0);
  if(!t.alive){upd.call(t,dt);return}hp(t,x);t.engineFire=!!(x.f&2);t.mg=!!(x.f&4);t.repairT=x.f&32?1:0;t.extCharges=0;t.pos.x=px;t.pos.z=pz;t.yaw=yaw;t.tur=tur;t.pitch=pit;t.speed=x.speed;t.throttle=x.speed/t.maxV;t.steer=0;t.aimYaw=yaw+tur;t.aimPitch=pit;
  if(t.repairT>0){t.repairT=1;t.immobile=true}upd.call(t,dt);t.pos.x=px;t.pos.z=pz;t.yaw=yaw;t.tur=tur;t.pitch=pit;t.speed=x.speed;t.sync()});if(A.rgTick)A.rgTick(dt,true);
 waysIn(dt);men(dt);civs(dt);ships(dt);if(hooked){flyGuest(dt,a,b,k);ghosts(dt,a,b,k);jeepsGuest(dt,a,b,k);chargesGuest(dt);const all=A.tanks;A.tanks=[];try{A.updateInf(dt)}finally{A.tanks=all}if(A.HEADS)A.HEADS.players([p,...[...N.gh.values()].map(g=>g.s)]);if(A.medNet)A.medNet.frame(dt,medGet)}if(A.snipeGlints&&!A.HEADLESS)A.snipeGlints(); // legs, wheels and climbing men; no AI runs here
 const save=A.tanks.map(t=>[t,{...t.hp},t.turretOut,t.immobile,t.engineFire]);A.updateShells(dt);for(const[t,h,to,im,ef]of save){Object.assign(t.hp,h);t.turretOut=to;t.immobile=im;t.engineFire=ef} // shells here are only pictures
 A.updateFlying(dt);A.updateSmokes(dt);A.updateTracks(dt);A.updateFX(dt);A.updateCraters(dt);A.updateVeg(dt);A.updateSolids(dt);if(A.updateChatter)A.updateChatter(dt);if(A.iwo&&A.iwoStep)A.iwoStep(dt);if(A.flameStep)A.flameStep(dt);if(A.ENT&&A.ENT.frame)A.ENT.frame(dt);
 A.timeLeft=Math.max(0,a.left);A.score.US=a.us;A.score.GER=a.ger;A.hold=a.hold[0]?{team:a.hold[0],left:a.hold[1]}:null;A.ticketShow(...a.tk);
 A.M.points.forEach((q,j)=>{const[o,g]=a.pts[j];q.prog=g;if(o!==q.owner){const was=q.owner;q.owner=o;if(q.flag)q.flag.material=A.mat(o==='US'?0x6e9de0:o==='GER'?0xe05a4a:0xdedad0,{basic:1});if(A.onPoint)A.onPoint(q,was)}})}
// soldiers, 10 times a second
function men(dt){const T1=N.snaps.length?N.snaps[N.snaps.length-1].t:0,drop=id=>{N.trk.delete(id);const s=N.men.get(id);if(!s)return;if(A.medNet)A.medNet.gone(s);if(s.mesh)A.scene.remove(s.mesh);N.men.delete(id);const j=A.inf.indexOf(s);if(j>=0)A.inf.splice(j,1)};
 for(const[id,L]of N.trk){if(T1-L[L.length-1].t>1.6){drop(id);continue}if(N.view<L[0].t)continue;let i=L.length-1;while(i>0&&L[i].t>N.view)i--;const q=L[i],y=L[i+1],o=L[i-1];
  let s=N.men.get(id);const team=q.f&1?'US':'GER';if(s&&s.team!==team){drop(id);continue}const fresh=!s;if(!s){s={team,nid:id,x:q.x,z:q.z,y:0,alive:true,deadT:0,bob:Math.random()*6,mesh:A.infMesh(team),mg:!!(q.f&4),stance:0,yaw:q.yaw};N.men.set(id,s);A.inf.push(s)}
  s.sq=N.sq&&N.sq.has(id)?N.man:'other';let x=q.x,z=q.z,w=q.yaw,far=o&&q.t-o.t>0.2||y&&y.t-q.t>0.2;
  if(y){const k=clamp((N.view-q.t)/(y.t-q.t),0,1);x+=(y.x-q.x)*k;z+=(y.z-q.z)*k;w+=wrap(y.yaw-q.yaw)*k}
  else if(o&&q.f&2&&!(q.f&64)&&q.t-o.t<1.2){const g=q.t-o.t,vx=(q.x-o.x)/g,vz=(q.z-o.z)/g;if(vx*vx+vz*vz<64){const e=clamp(N.view-q.t,0,0.6);x+=vx*e;z+=vz*e}} // the next word on him isn't here yet: he walks on
  if(far&&!fresh&&hyp(x-s.x,z-s.z)<6){const k=Math.min(1,dt*9);s.x+=(x-s.x)*k+0;s.z+=(z-s.z)*k;s.yaw+=wrap(w-s.yaw)*k}else{s.x=x;s.z=z;s.yaw=w}s.y=A.H(s.x,s.z);s.lift=0;if(outs.size&&q.f&2)stepOut(s);if(A.dday&&A.ddShore&&team==='US'&&q.f&2){const e=A.ddShore(s.x)-6-s.z,dk=A.DDAY.sea+0.32;if(e>-2.6&&e<12&&s.y<dk){const g=s.y;s.y=Math.max(g,dk+(g-dk)*clamp(-e/2.6,0,1));s.lift=s.y-g}}if(A.iwo&&A.TOG&&q.f&2)A.TOG.lift(s);const up3=(q.f>>3&3)===3;if(A.rooms&&q.f&2)A.rooms.ghost(s,up3);const st=up3?0:q.f>>3&3,m=s.mesh;s.engT=st?1:0;s.stance=st;s.cov=null;s.snp=q.f&128?GLINT:null;s.hot=!!(q.f&64);
  if(!(q.f&2)){if(s.alive){s.alive=false;s.deadT=0;s.flat=st===2}s.deadT+=dt;if(A.medNet&&A.medNet.fallen(s,q.f,dt))continue;if(m){m.scale.setScalar(1.1);m.position.set(s.x,s.y+0.1,s.z);m.rotation.set(s.flat?1.55:Math.min(Math.PI/2,s.deadT*4),s.yaw,0)}continue}
  if(!s.alive){if(A.medNet)A.medNet.up(s);if(!s.alive)continue}s.bob+=dt*10;if(m){m.position.set(s.x,s.y+(q.f&64?(st===2?0.16:0):Math.abs(Math.sin(s.bob))*0.08),s.z);m.rotation.set(st===2?1.5:st===1?0.12:0,s.yaw,0);m.scale.set(1.1,st===1?0.74:1.1,1.1)}
  if(q.f&32&&(s.fT=(s.fT||0)-dt)<=0){s.fT=s.mg?0.1:A.rand(0.2,0.4);const h=st===2?0.3:st===1?1.05:1.4,fx=s.x+Math.sin(s.yaw)*0.9,fz=s.z+Math.cos(s.yaw)*0.9;A.muz(fx,s.y+h,fz,Math.sin(s.yaw),Math.cos(s.yaw),0.05,s.mg?0.5:0.38);A.shotEar(s,{x:fx,y:s.y+h,z:fz})}}}
function gone(i){const o=A.tanks[i];if(!o||i<6||!o.v.apc)return;if(o.mesh)A.scene.remove(o.mesh);if(o.flyTur){A.scene.remove(o.flyTur);A.flying=A.flying.filter(f=>f.o!==o.flyTur)}A.tanks.splice(i,1)}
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
// ---- searchlights and commanders ----
let lampT=0;function lampsOut(dt){const all=(lampT-=dt)<=0;if(all)lampT=5;A.tanks.forEach((t,i)=>{const s=(t.sl||0)|(t.slDead?4:0)|(t.cdrDead?8:0);if(s!==(t._lm||0)||all&&s){t._lm=s;N.ev.push(['l',i,t.gen,s])}})}
function lampIn(n){const t=A.tanks[n[0]],s=n[2];if(!t||t.gen!==n[1]||!Number.isInteger(s)||s<0||s>15)return;const own=t===A.player;if(s&4&&!t.slDead&&A.lampHit){const a=apply;apply=true;try{const p=A.lampAt&&A.lampAt(t,new V3());if(p)A.lampHit(t,p,null);t.slDead=true;t.sl=0}finally{apply=a}}
 if(!own){t.sl=t.slDead?0:Math.min(2,s&3);t.cdrDead=!!(s&8)}else if(s&8&&!t.cdrDead){t.cdrDead=true;if(A.onCommanderHit)A.onCommanderHit(false)}} // your own commander is yours: the host can't see whether you look out of the hatch
// a friend's own switch goes to the host
function lampAsk(){const p=A.player,v=p&&!p.foot&&p.alive&&A.hasLamp&&A.hasLamp(p)?p.sl||0:0;if(p!==N.lmP){N.lmP=p;N.lmV=0}if(v!==N.lmV&&now()-(N.lmT||-9)>0.3){N.lmV=v;N.lmT=now();put(N.r,JSON.stringify({t:'sl',v}))}}
// ---- flares at night: the host sends them up, over one of the players each time ----
function nightNet(on){A.nightNet=!on?null:N.mode==='guest'?{guest:true}:{who(){const L=[A.player,...N.peers.map(p=>p.man||p.idx!=null&&A.tanks[p.idx])].filter(b=>b&&b.pos);const b=L[Math.random()*L.length|0];return b?b.pos:null},tell(a){if(N.mode==='host'&&N.phase==='play')N.ev.push(['L',...a.map(r2)])}}}
// ---- the AC-130 ----
const G8=A.ac130,G8N=[480,120,18],okG8=()=>!!(G8&&G8.strike);function limits(on){nightNet(on);if(!G8)return;if(!okG8()){G8.lim=on;return}
 const g=N.mode==='guest';G8.spawn=on?spawn0:null;G8.ask=on&&g?()=>{if(!(now()-(N.acAsk||-9)<3)){N.acAsk=now();put(N.r,JSON.stringify({t:'ac'}))}return true}:null;
 G8.remote=on&&g?(i,x,z,dx,dy,dz)=>{(N.acQ=N.acQ||[]).push([i,r2(x),r2(z),r2(dx),r2(dy),r2(dz)]);if(!N.acW)N.acW=setTimeout(()=>{N.acW=0;while(N.acQ.length){const q=N.acQ.splice(0,6);if(N.mode==='guest'&&N.up)put(N.r,JSON.stringify({t:'aci',q}))}},200)}:null;if(!on)N.acQ=[]}
if(G8&&!okG8())for(const k of['canCall','call'])if(G8[k]){const f=G8[k];G8[k]=function(){return G8.lim?false:f.apply(this,arguments)}} // an older game file: no gunship with friends
// host: a friend asks for it
function acAsk(p){const t=p.idx!=null&&A.tanks[p.idx],w=A.time-(p.acAt==null?-1e9:p.acAt);if(!okG8()||!p.ready||N.phase!=='play'||A.ended||A.era!=='vn'||p.team!=='US'||p.man||!t||t.net!==p||!t.alive||p.pts<G8.cost||A.timeLeft<20||w<240)return;p.pts-=G8.cost;p.acAt=A.time;p.acN=[0,0,0];p.pev.push(['V',-1])}
// host: where its rounds came down. Only while it can be up there, and never more than it carries
function acHits(p,q){const t=A.tanks[p.idx];if(!okG8()||!Array.isArray(q)||q.length>6||p.acAt==null||!p.acN)return strike(p);if(A.time-p.acAt>125||N.phase!=='play'||A.ended||!t||t.net!==p)return;
 for(const e of q){if(!Array.isArray(e)||e.length!==6||!fin(...e)||![0,1,2].includes(e[0])||Math.abs(e[1])>620||Math.abs(e[2])>620)return strike(p);const i=e[0];if(++p.acN[i]>G8N[i])return;
  const el=A.time-p.acAt;if(p.acN[i]>[12*el+24,2*el+4,el/5+2][i])return; // faster than the gun can fire
  const P=new V3(e[1],A.H(e[1],e[2]),e[2]),d=new V3(e[3],Math.min(-0.2,e[4]),e[5]);if(d.length()<0.3||d.length()>2)d.set(0,-1,0);d.normalize();if(i===2&&A.dig)A.dig(P.x,P.z,2.8);G8.strike(t,P,i,d);acTell(t,P,i,d);if(i===2)G8.boom2(P,d)}}
const acTell=(o,P,i,d)=>N.ev.push(['V',code(o),i,r2(P.x),r2(P.z),r2(d.x),r2(d.y),r2(d.z)]);
if(okG8()){G8.hostTell=(o,P,i,d)=>{if(N.mode==='host'&&N.phase==='play')acTell(o,P,i,d)}}
// ---- hand grenades and smoke (nades.js). A friend's grenade flies on his own page at once; he tells the host, who checks it, throws the real one and tells everyone.
// 'nt' number,thrower,team,kind,place,speed,age,the thrower's own count: it flies. 'nb' number,place,water,house (window and wall): it burst. 'nz' the same: smoke that came to nothing.
// 'ns' number,place,seed,age: a cloud. 'na' man,kind: a soldier's arm. 'nx' count: the host said no. 'nc' body,frags,smokes,last count: what you have left
const G9=A.NADES&&A.NADES.pop?A.NADES:null,KN=G9?Object.keys(G9.KIND):[],nadeBy=nid=>G9.live.find(g=>g.nid===nid);
if(G9){G9.evAt=0;G9.clock=()=>N.view||0;G9.players=()=>N.mode==='host'&&N.phase==='play'&&hooked?men1():null;
 const on=()=>N.mode==='host'&&N.phase==='play',row9=g=>['nt',g.nid,code(g.own),g.team==='US'?1:0,KN.indexOf(g.k),r2(g.p.x),r2(g.p.y),r2(g.p.z),r2(g.v.x),r2(g.v.y),r2(g.v.z),r2(g.t),g.cn||0],end=(k,g)=>{if(on()&&g.nid)N.ev.push([k,g.nid,r2(g.p.x),r2(g.p.y),r2(g.p.z),g.wet?1:0,...(g.room?[g.hole.x,g.hole.y,g.hole.z,g.hn.x,g.hn.y,g.hn.z].map(r2):[])])};
 G9.row=row9;G9.cloudRow=c=>['ns',c.g&&c.g.nid||0,r2(c.x),r2(c.y),r2(c.z),r2(c.seed),r2(c.t)];
 G9.onThrow=g=>{if(N.mode==='guest'&&N.phase==='play'){if(g.ghost)return;g.ghost=g.wait=1;if(g.own!==A.player)return;g.cn=N.ndN=(N.ndN||0)%60000+1;(N.ndP=N.ndP||[]).push([g.cn,g.K.smoke?1:0]);if(N.ndP.length>8)N.ndP.shift();
   put(N.r,JSON.stringify({t:'nd',n:g.cn,k:KN.indexOf(g.k),p:[g.p.x,g.p.y,g.p.z].map(r2),v:[g.v.x,g.v.y,g.v.z].map(r2)}));return}
  if(!on())return;g.nid=N.ndI=(N.ndI||0)%60000+1;N.ev.push(row9(g));const q=g.own&&g.own.net&&g.own.net.g;if(q)G9.swing(q,g.k,.42)};
 G9.onBoom=g=>end('nb',g);G9.onFizz=g=>end('nz',g);G9.onSmoke=c=>{if(on())N.ev.push(G9.cloudRow(c))};G9.onSwing=(s,k)=>{if(on()&&s.nid&&s.nM===A.M)N.ev.push(['na',s.nid,KN.indexOf(k)])}}
// host: a friend throws. Only what he carries, from where he stands, no faster than an arm can
function nadeAsk(p,m){const no=()=>{p.ndL=m.n;if(p.pev.length<60)p.pev.push(['nx',m.n])};if(!G9||!Number.isInteger(m.n)||m.n<1||m.n>60000||!KN[m.k]||![m.p,m.v].every(a=>Array.isArray(a)&&a.length===3&&fin(...a)))return strike(p);if(!p.ready)return;
 const s=p.man,k=KN[m.k],K=G9.KIND[k],[x,y,z]=m.p,sp=hyp(...m.v);if(!s||s.fly||s.car||p.climb||s.roof||A.CAM&&A.CAM.is&&A.CAM.is(s)||N.phase!=='play'||A.ended)return no();if(s.nF===undefined)G9.fill(s);
 const kit=G9.kit(s.team),dead=!s.alive;if(!(K.smoke?kit.s===k&&s.nS>0:kit.f.includes(k)&&s.nF>0)||A.inSpawn(s)||now()-(p.ndAt||-9)<0.7)return no();
 if(dead&&(sp>1.5||s.ndUsed||A.time-(s.ndDied===undefined?-99:s.ndDied)>2)||hyp(x-s.x,z-s.z)>4||Math.abs(y-s.y-1.4)>3||sp>K.v+6)return no();
 if(dead)s.ndUsed=true;p.ndAt=now();p.ndL=m.n;if(K.smoke)s.nS--;else{s.nF--;s.nI=(s.nI||0)+1}const e=dead?null:s.eyePos(new V3());if(e&&A.wallHit(e.x,e.y,e.z,x,y,z)>=0)G9.throw(k,e,{x:m.v[0],y:m.v[1],z:m.v[2]},s,{cn:m.n});else G9.throw(k,{x,y,z},{x:m.v[0],y:m.v[1],z:m.v[2]},s,{cn:m.n})}
// host: how many each friend has left, whenever it changes (a throw, a restock, a new life)
function nadesTell(){if(G9&&G9.fill)for(const p of N.peers){const s=p.man;if(!p.ready||!s||s.fly)continue;if(s.nF===undefined)G9.fill(s);const r=[s.gen,s.nF,s.nS,p.ndL||0],k=r.join();if(k!==p.ndK){p.ndK=k;p.pev.push(['nc',...r])}}}
// a friend who comes in late gets what lies and hangs there
function nadesFor(p){if(G9)for(const g of G9.live)if(g.nid&&!g.cloud&&!g.room)p.pev.push(G9.row(g));if(G9)for(const c of G9.clouds)p.pev.push(G9.cloudRow(c))}
function nadeEvent(k,n){if(!['nt','nb','nz','ns','na','nx','nc'].includes(k))return false;if(!fin(...n))return true;const far=(x,y,z)=>Math.abs(x)>A.HALF+80||Math.abs(z)>A.HALF+80||Math.abs(y)>600;
 if(k==='nt'){if(n.length!==12||!KN[n[3]]||far(n[4],n[5],n[6])||hyp(n[7],n[8],n[9])>60)return true;const a=actor(n[1]),me=n[1]===-10-N.id;if(me&&n[11]){const g=G9.live.find(g=>g.cn===n[11]&&!g.nid);if(g){g.nid=n[0];return true}}
  G9.throw(KN[n[3]],{x:n[4],y:n[5],z:n[6]},{x:n[7],y:n[8],z:n[9]},a||{team:n[2]?'US':'GER'},{ghost:1,wait:1,nid:n[0],team:n[2]?'US':'GER',t:clamp(n[10],0,10)});const h=!me&&a&&a.foot&&N.gh.get(-10-n[1]);if(h)G9.swing(h.g,KN[n[3]],.42)}
 else if(k==='nb'||k==='nz'){const g=nadeBy(n[0]);if(!g||far(n[1],n[2],n[3]))return true;g.p.set(n[1],n[2],n[3]);g.wet=!!n[4];if(n.length===11&&!far(n[5],n[6],n[7])){g.hole=new V3(n[5],n[6],n[7]);g.hn=new V3(n[8],n[9],n[10]);g.room=g.room||{}}else g.room=null;(k==='nb'?G9.boom:G9.fizz)(g)}
 else if(k==='ns'){if(n.length!==6||far(n[1],n[2],n[3]))return true;const g=n[0]&&nadeBy(n[0]);if(g){g.p.set(n[1],n[2],n[3]);g.room=null;if(g.mesh)g.mesh.visible=true}if(!g||!g.cloud)G9.pop(g||{p:new V3(n[1],n[2],n[3]),ghost:1},n[4],clamp(n[5],0,60))}
 else if(k==='na'){const s=N.men.get(n[0]);if(s&&s.alive&&KN[n[1]])G9.swing(s,KN[n[1]],0)}
 else if(k==='nx'){const g=G9.live.find(g=>g.cn===n[0]&&!g.nid);if(g)G9.drop(g)}
 else{const s=N.man;N.ndP=(N.ndP||[]).filter(q=>q[0]>n[3]||n[3]-q[0]>30000);if(s&&s.gen===n[0]){const w=b=>N.ndP.filter(q=>q[1]===b).length;s.nF=Math.max(0,clamp(n[1]|0,0,9)-w(0));s.nS=Math.max(0,clamp(n[2]|0,0,9)-w(1));if(s.nI===undefined)s.nI=0}}
 return true}
function event(e){if(!Array.isArray(e))return;const n=e.slice(1),t=actor(n[0]);
 if(e[0]==='T')return setTank(n);
 if(e[0]==='X')return gone(n[0]);
 if(e[0]==='rx'){const w=A.REAL&&A.REAL.on&&Array.isArray(n[0])&&A.REAL.unpack(n[0]);if(w&&A.REAL.show){N.stats.xray=(N.stats.xray||0)+1;A.REAL.show(w,!!n[1])}return}
 if(e[0]==='rd'){if(A.REAL&&A.player&&!A.player.foot&&Array.isArray(n[0]))A.REAL.stateTake(A.player,n[0]);return}
 if(e[0]==='en'||e[0]==='eh'){if(A.TOG)A.TOG.event(e);return}
 if(e[0]==='ep'){if(A.CHUTE)A.CHUTE.event(e);return}
 if(e[0]==='Y'&&Array.isArray(n[0])){if(A.portraits&&A.portraits.told)A.portraits.told(n[0]);return}
 if(e[0]==='ho'){if(A.holeIn)A.holeIn(n);return}
 if(e[0]==='l')return lampIn(n);
 if(e[0]==='q'){if(A.RG&&t&&t!==A.player&&n.length===4&&fin(...n)&&Math.abs(n[1])<4&&Math.abs(n[2])<1.6){const w=actor(n[3]);if(!w||w!==N.man)A.RG.show(t,n[1],n[2],w)}return}
 if(e[0]==='s')return snipeIn(n);
 if(G9&&nadeEvent(e[0],n))return;
 if(e[0]==='L'){if(A.nightFlare&&n.length===9&&fin(...n)&&Math.abs(n[0])<=A.HALF&&Math.abs(n[1])<=A.HALF&&n[2]>50&&n[2]<200&&n[3]>5&&n[3]<40&&n[4]>0.5&&n[4]<10)A.nightFlare(n);return}
 if(e[0]==='V'){if(!okG8())return;if(n[0]===-1){if(N.acAsk)G8.begin();return}if(!t||t===A.player||!fin(...n)||![0,1,2].includes(n[1])||Math.abs(n[2])>620||Math.abs(n[3])>620)return;const P=new V3(n[2],A.H(n[2],n[3]),n[3]),d=new V3(n[4],Math.min(-0.1,n[5]),n[6]);if(d.length()>2)return;d.normalize();G8.show(t,P,n[1],d);if(n[1]===2)G8.boom2(P,d);N.stats.ac=(N.stats.ac||0)+1;return}
 if(e[0]==='P'){if(Number.isInteger(n[0])&&n[0]!==N.id&&N.who.size<8){const nm=cleanName(n[1]),q=N.who.get(n[0]);if(q)q.name=nm;else N.who.set(n[0],{i:null,name:nm});note(nm+' joined')}return}
 if(e[0]==='Q'){const q=N.who.get(n[0]);if(q){N.who.delete(n[0]);note(q.name+' left','bad')}return}
 if(hooked&&wayEvent(e[0],n))return;
 if(hooked&&(flyEvent(e[0],n)||footEvent(e[0],n)))return;
 if(e[0]==='B'){if(fin(...n)){A.burst('he',n[0],n[1],n[2],clamp(n[3],0.1,3));if(window.SFX)SFX.heBurst({x:n[0],y:n[1],z:n[2]},clamp(n[3],0.1,3))}return}
 if(e[0]==='A'){if(SKY[n[0]]&&Number.isInteger(n[1]))N.sky[SKY[n[0]]]=n[1]>>>0;return}
 if(e[0]==='S'){if(!t||t===A.player||t===N.man||!fin(...n)||!TYPES[n[1]])return;const p=new T.Vector3(n[2],n[3],n[4]),v=new T.Vector3(n[5],n[6],n[7]);if(v.length()>2000||n[8]>400)return;if(t.fly)return flyShot(t,p,v,n);const w=n[9]===1&&A.wp&&A.wp._W;if(w)w.firing=t;try{const o=A.spawnShell(t,p,v,TYPES[n[1]],n[8]);if(n[9]===2&&o)o.alt=1;if(t.foot){rocketBody(o,t);const K=t.kit;if(window.SFX&&K)SFX.clip(K.snd,p,K.vol,1600,K.rate)||SFX.cannon(p,K.cal,K.mv,false);A.muz(p.x,p.y,p.z,v.x,v.z,0.05,0.28);if(A.onMuzzle)A.onMuzzle(p,22);N.stats.shots=(N.stats.shots||0)+1;return}}finally{if(w)w.firing=null}if(t.v&&(t.v.flame||t.v.rockets&&n[8]===114)){N.stats.shots=(N.stats.shots||0)+1;return}A.gunFlash(v,()=>A.burst('muzzle',p.x,p.y,p.z,Math.min(n[8],150)/60));if(A.onMuzzle)A.onMuzzle(p,Math.min(n[8],150));if(window.SFX)SFX.cannon(p,Math.min(n[8],150),Math.max(t.v.mv,240),false);t.recoil=0.3;N.stats.shots=(N.stats.shots||0)+1}
 else if(e[0]==='K'){if(t){kill0Guest(t,actor(n[1]));if(okG8()&&G8.on&&n[1]===code(A.player)&&t.team!==A.player.team)G8.credit()}}
 else if(e[0]==='R'){const g=A.tanks[n[1]],rw=Array.isArray(n[18])?n.splice(18)[0]:null;if(!t||!g||!fin(...n))return;if(t===A.player)N.stats.realHit=(N.stats.realHit||0)+1;report0({...(rw&&A.REAL?A.REAL.untext(rw):{}),shooter:t,target:g,zone:ZONES[n[2]]||'hull',face:FACES[n[3]]||'front',res:n[4],dmg:n[5],kind:KINDS[n[6]]||'no pen',pen:!!n[7],ob:n[8],spill:n[15]===undefined?!!n[9]:n[9],...(n[15]===undefined?{}:{left:{turret:clamp(n[15],0,1000)/1000,track:clamp(n[16],0,1000)/1000,hull:clamp(n[17],0,1000)/1000}}),fire:!!(n[10]&1),...(n[10]>1?{arc:{spot:n[10]&2?'spot':'',weak:!!(n[10]&4)}}:{}),...(n[11]?{pct:true,split:{turret:n[12],track:n[13],hull:n[14]}}:{})})}
 else if(e[0]==='D'){const o=N.solids[n[0]];if(o&&fin(...n))solid0(o,n[1],n[2],n[3],n[4],!!n[5])}
 else if(e[0]==='F'){if(t&&t!==A.player){t.smokeLeft=Math.max(1,t.smokeLeft);smoke0.call(t)}}
 else if(e[0]==='E')A.ended={win:['US','GER','draw'][n[0]]||'draw',why:WHY[n[1]]||'time ran out'},A.ended.why==='ran out of tickets'&&A.tickets&&SIDES.includes(A.ended.win)&&(A.tickets[other(A.ended.win)]=0)}
function kill0Guest(t,by){A.kill(t,by)}
function finish(){const e=A.ended;clearFoot();N.phase='lobby';N.up=false;N.who=new Map();lobbySoon();if(A.onEnd)A.onEnd(e)}

// ================= ON FOOT, IN AND OUT OF TANKS, JEEPS =================
// The game knows one soldier, A.player. Here every player on foot has a Soldier of their own: on the host p.man for each friend, moved by that friend's
// frames through the game's own code; on a friend's page their own (predicted like their tank) and a ghost for everyone else's.
// Loaded from the game's own files by A.loadFoot; the hooks below go on top of them, once, and do nothing outside a shared match.
const GUNK=['rifle','mg','carbine','bar','sniper','smg','cam'],gunBits=s=>({mg:8,carbine:64,smg:72,bar:128,cam:136,sniper:192})[s.gunKind]|(s.gunKind==='sniper'&&s.ads>0.5&&s.cur==='gun'?8:0),bitsGun=f=>(f&200)===136?'cam':(f&192)===192?'sniper':(f&200)===72?'smg':f&8?'mg':f&64?'carbine':f&128?'bar':'rifle',gunFits=(k,team,era,al,ax=A.axis)=>k==='smg'?era!=='vn'&&(team==='GER'?ax!=='JPN':al!=='UK'&&al!=='SOV'):k==='rifle'||k==='mg'||k==='sniper'||k==='cam'||(k==='carbine'||k==='bar')&&team==='US'&&era!=='vn'&&al!=='UK'&&al!=='SOV',
gunIs=(k,team,era=A.era,al=A.allies,ax=A.axis)=>gunFits(k,team,era,al,ax)?k:k==='bar'?'mg':'rifle',gunIx=(g,team)=>GUNK.indexOf(gunIs(GUNK[Number.isInteger(g)?g:0]||'rifle',team)),SLOTS=['gun','rocket','satchel'],M1={FIRE:1,ADS:2,RUN:4,TRIG:8,JUMP:16,CROUCH:32,LOAD:64,USE:128},M2={ORDER:4,SHOT:8,BIPOD:16,ROOF:32,MODE:64};
const V3=T.Vector3,hyp=Math.hypot,nop=()=>{},CLIMB_IN=2.3,CLIMB_OUT=2.1;let S=null,raw=0,cur,inTick=false,lastWhat='',fl=0,fl2=0,sw=0;
if(A.underFire){const f=A.underFire;A.underFire=function(o){return!!(o&&o.hot&&!o.v&&visiting())||f.apply(this,arguments)}}
const direct=f=>{raw++;try{return f()}finally{raw--}},hosting=()=>N.mode==='host'&&N.phase==='play',visiting=()=>N.mode==='guest'&&N.phase==='play';
const plain=s=>String(s==null?'':s).replace(/[^A-Za-z0-9 .,:()\/'\u00c0-\u017f-]/g,'').slice(0,90);
const as=(m,f)=>{const c=cur;cur=m;try{return f()}finally{cur=c}};
// a player or tank as a number for the friends: 0 and up a tank, -1 nobody, -10 and down a player on foot
const code=x=>!x?-1:x.foot?-10-(x.net?x.net.id:x.gid||0):A.tanks.indexOf(x);
const actor=n=>!Number.isInteger(n)?null:n>=0?A.tanks[n]||null:n>-10?null:-10-n===N.id?N.man:N.fg.get(-10-n)||(N.gh.get(-10-n)||{}).s||null;
const nameOf=x=>!x?'The enemy':x.isPlayer?cleanName(N.name):x.pname||(x.net&&x.net.name)||x.v&&x.v.name||'The enemy';
const myOverlay=()=>{const q=A.player;if(A.footOverlay)A.footOverlay(q&&q.foot?q.alive?Math.pow(clamp(1-q.hp.hull/100,0,1),0.8):0.75:0)};
// a friend's soldier runs on the host's page: sounds and shakes that belong to the player himself stay off there
const MUTE=['click','ui','own','hitTick','reload','engineStart','engineStop','engineSet'];let hush=0;
// a friend's MG 42 or M60 sounds like any soldier's: from where it stands, and it never pushes your other sounds down the way your own gun does
const mgMen=new Map();
function theirMg(p,k){const X=window.SFX;if(!X||!X.infMg)return;let m=null;for(const q of mgMen.values())if(q.k===k&&hyp(q.x-p.x,q.z-p.z)<4)m=q;if(!m){if(mgMen.size>8)mgMen.clear();m={k,team:k==='mg42'?'GER':'US',mgEnd:0};mgMen.set(m,m)}m.x=p.x;m.z=p.z;X.infMg(p,m,3)}
function quiet(f){if(hush)return f();const X=window.SFX,old=X?[...MUTE,'mg','clip'].map(k=>[k,X[k]]):[],sh=A.shake,pf=A.onPlayerFire;hush++;if(X){for(const k of MUTE)X[k]=nop;const mg=X.mg,cl=X.clip,hm=X.handMg;if(hm){old.push(['handMg',hm]);X.handMg=(p,k)=>theirMg(p,k)}X.mg=(p,a,o,k)=>mg(p,a,false,k);if(cl)X.clip=(k,p,v,d,r)=>cl(k,p,v,d,r)}A.onPlayerFire=null;
 try{return f()}finally{hush--;for(const[k,v]of old)X[k]=v;A.shake=sh;A.onPlayerFire=pf;myOverlay()}}
const loadFoot0=A.loadFoot;if(loadFoot0)A.loadFoot=function(){return loadFoot0.apply(this,arguments).then(ok=>{if(ok)hookFoot();return ok})};
const needFoot=()=>A.loadFoot().then(ok=>{if(!ok)throw new Error('A part of the game did not load. Check your connection and try again.')});
const men1=()=>{const L=[],h=N.me0&&N.me0();if(h)L.push(h);for(const p of N.peers)if(p.man&&p.man.alive&&!p.man.fly)L.push(p.man);return L};
let hooked=false;function hookFoot(){if(hooked||!A.Soldier||!A.CLIMB||!A.CLIMB.ready)return;hooked=true;S=A.Soldier.prototype;hookFly();
 N.me0=A.footMe;A.footMe=s=>s&&s.snp&&hosting()?snipeMark(s):cur!==undefined?cur:N.me0();const wrap1=(o,k,g)=>{const f=o[k];if(f)o[k]=g(f)};
 // enemies pick among everyone on foot, a blast reaches everyone
 wrap1(A,'footTarget',f=>function(s,bd){if(!hosting())return f.apply(this,arguments);let b=null;for(const m of men1())if(m.team!==s.team){const r=as(m,()=>f(s,bd));if(r&&(!b||r.d<b.d))b=r}return b});
 wrap1(A,'footThreat',f=>function(t,best){if(!hosting())return f.apply(this,arguments);let b=null,bd=1e9;for(const m of men1())if(m.team!==t.team){const r=as(m,()=>f(t,best)),d=r?r.pos.distanceTo(t.pos):1e9;if(d<bd){bd=d;b=r}}return b});
 wrap1(A,'footBlast',f=>function(hp,R,own){if(!hosting())return f.apply(this,arguments);as(null,()=>f(hp,R,own));const J=A.jeeps,mine=N.me0();for(const m of men1()){const sh=A.shake;A.jeeps=[];try{as(m,()=>f(hp,R,own))}finally{A.jeeps=J;if(m!==mine)A.shake=sh}}});
 wrap1(A,'footGoal',f=>function(){if(!hosting()||cur!==undefined)return f();const L=men1();return L.length?as(L[Math.random()*L.length|0],f):null});
 wrap1(A,'footFront',f=>function(team){if(!hosting())return f(team);const L=men1();if(!L.length)return null;const m=L[Math.random()*L.length|0],h=A.player;A.player=m;try{return as(m,()=>f(team))}finally{A.player=h}});
 wrap1(A,'jeepShot',f=>function(p0,d,len,s){let b=f.apply(this,arguments);if(hosting()&&s.owner)for(const p of N.peers){const m=p.man;if(!m||!m.alive||m.fly||m===s.owner||!s.bul&&m.team===s.owner.team)continue;const h=A.manHit(m,p0,d,len);if(h&&(!b||h.t<b.t))b={kind:'me',t:h.t,me:m,z:h.z}}return b});
 // a player's rifle against a player: the same damage as against any other man
 wrap1(A,'rocketAt',f=>function(s){return s&&s.owner&&s.owner!==A.player?quiet(()=>f.apply(this,arguments)):f.apply(this,arguments)});
 wrap1(A,'footHurt',f=>function(me,s,z){const G=s.bul,o=s.owner;if(!G||!N.mode)return f.apply(this,arguments);const mate=o.team===me.team,was=me.alive;me.hurt(G.dmg[z]*clamp(1.15-s.p.distanceTo(s.org)/900,0.6,1),o.pos,nameOf(o)+(mate?', your own side,':'')+' with the '+G.name,o);if(mate&&was&&!me.alive&&hosting()){note(nameOf(o)+' killed a teammate: '+nameOf(me)+(o.isPlayer?'':'. Press U to remove players.'),'bad');if(o.net)N.ev.push(['k',code(o),r2(me.x),r2(me.z)]);else if(o.isPlayer&&A.tk&&A.tk.man)A.tk.man(me.x,me.z)}if(A.HEADS&&was&&!me.alive&&hosting())A.HEADS.player(me,G,z,s.v);const k=mate||me.alive?1:z===0?3:2,far=s.p.distanceTo(s.org0||s.org);if(o.net)o.net.tick1=far>60?2:1;if(o.mark)o.mark(k);if(o.net)o.net.tick1=0;else if(o===A.player&&window.SFX)SFX.hitTick(k,far)});
 wrap1(A,'bulletMan',f=>function(s,q,z,hp,d){if(visiting()){for(let i=0;i<3;i++)A.fx('blood',hp.x,hp.y,hp.z,d.x*2+A.rand(-1,1),A.rand(0.2,1.4),d.z*2+A.rand(-1,1),0.5,0.07,0,7);return}const p=s.owner.net;if(p)p.tick1=s.p.distanceTo(s.org0||s.org)>60?2:1;try{return f.apply(this,arguments)}finally{if(p)p.tick1=0}});
 // squads: each player has their own four men
 wrap1(A,'squadForm',f=>function(p,old){if(!hosting())return f.apply(this,arguments);const all=A.inf,keep=new Set(A.inf=all.filter(s=>!s.sq||s.sq===p||s.sq===old));try{return f(p,old)}finally{A.inf=all.concat(A.inf.filter(s=>!keep.has(s)))}});
 wrap1(A,'squadDrop',f=>function(){if(!hosting())return f();for(const s of A.inf)if(s.sq&&!s.sq.net)s.sq=null});
 wrap1(S,'nearTank',f=>function(r){if(!N.mode||N.phase!=='play')return f.call(this,r);const all=A.tanks;A.tanks=all.filter((t,i)=>!t.net&&!t.climbBy&&!(N.mode==='guest'&&[...N.who.values()].some(q=>q.i===i)));try{return f.call(this,r)}finally{A.tanks=all}});
 wrap1(A,'updateBot',f=>function(t,dt){if(t.climbBy){t.throttle=t.steer=0;t.mg=false;t.aimYaw=t.yaw+t.tur;t.aimPitch=t.pitch;return}const r=f.apply(this,arguments);if(t.nheld&&!t.net){t.throttle=t.steer=0;if(t.bot){t.bot.stuck=0;t.bot.rev=0}}return r});
 wrap1(A,'jeepHurt',f=>function(){return visiting()?undefined:f.apply(this,arguments)});
 // the buttons of the "you are down" screen and the key to climb out: a friend asks, the host does it
 wrap1(A,'toFoot',f=>function(g,i){if(visiting()&&!raw){if(isHeli(g))ask({t:'fly',k:g});else ask({t:'foot',gun:Math.max(0,GUNK.indexOf(g)),at:Number.isInteger(i)?i:-1});return A.player}if(N.mode&&GUNK.indexOf(g)<0&&!heliOk(g,A.player.team))g='rifle';return f.call(this,g,i)});
 wrap1(A,'toTank',f=>function(key){if(visiting()){ask({t:'spawn',key});return A.player}if(hosting())freeSlot0(A.player.team);return f.apply(this,arguments)});
 wrap1(A,'leaveTank',f=>function(){if(!visiting()||raw)return f.apply(this,arguments);const t=A.player;if(!t||t.foot||!t.alive||A.CLIMB.now())return false;if(Math.abs(t.speed)>2){A.flash('Stop the tank to climb out','bad');return false}put(N.r,JSON.stringify({t:'out',gun:Math.max(0,GUNK.indexOf(A.sel.footGun))}));return true});
 // satchels and deaths are told to everyone
 wrap1(S,'place',f=>function(b){const r=f.apply(this,arguments);if(hosting()){const c=this.charges[this.charges.length-1];if(c){c.nid=N.cn=(N.cn||0)%60000+1;const t=b.tank,p=t?b.hit.lp:b.p,n=t?b.hit.n:b.n;N.ev.push(c.row=['G',c.nid,code(this),t?A.tanks.indexOf(t):-1,r3(p.x),r3(p.y),r3(p.z),r3(n.x),r3(n.y),r3(n.z)]);c.row.push(Math.round(c.t))}}return r});
 wrap1(S,'removeCharge',f=>function(c){if(hosting()&&c.nid)N.ev.push(['g',c.nid]);return f.apply(this,arguments)});
 wrap1(S,'blow',f=>function(c){if(hosting()){const p=c.at();N.ev.push(['W',r2(p.x),r2(p.y),r2(p.z)])}return f.apply(this,arguments)});
 wrap1(S,'die',f=>function(what,by){const was=this.alive,r=f.apply(this,arguments);if(was&&!this.alive&&!(this.down&&!this.fly)&&hosting()&&this!==A.player&&this.gunKind!=='cam'&&A.ticketLoss)A.ticketLoss(this.team,'man');if(was&&!this.alive&&!(this.down&&!this.fly)&&hosting())N.ev.push(['Z',-10-code(this),code(by),plain(what)]);return r});
 wrap1(A,'onFootDead',f=>function(p,by){if(!N.mode||N.phase!=='play')return f.apply(this,arguments);if(p===A.player)f.apply(this,arguments);else{A.feed.unshift({t:A.time,txt:'',team:other(p.team)});if(A.feed.length>5)A.feed.pop()}A.feed[0].txt=(by&&by===A.player?'You':nameOf(by))+' killed '+(p===A.player?'you':nameOf(p))});
 wrap1(A,'updateInf',f=>function(dt){const r=f.apply(this,arguments);if(N.mode==='host')for(let i=A.inf.length-1;i>=0;i--)if(A.inf[i].gh&&!A.inf[i].dd&&!A.inf[i].pc)A.inf.splice(i,1);return r})}
// a map's jeeps are set out even when the host sits in a tank; the host's pads and anti-aircraft guns too, and a friend gets those from the host
function footMap(){if(N.fm===A.M||!hooked)return;N.fm=A.M;flyNet(true);const k=A.knockTree,p=A.player;if(N.mode!=='host')A.knockTree=nop;A.player=p.foot?p:{foot:true,alive:false,team:p.team,pos:p.pos,charges:[]};try{A.updateInf(0)}finally{A.knockTree=k;A.player=p}
 for(const q of(N.flq||[]).splice(0))flyPad(q);
 const H=[...A.M.points.map(q=>[q.x,q.z]),...['US','GER'].map(t=>A.M.hq[t])];for(const j of A.jeeps)j.hi=H.findIndex(q=>q[0]===j.home.x&&q[1]===j.home.z);N.homes=H}
function warmHands(){const p=A.player;if(!A.gunBuild||!p||p.foot||N.warm===A.M)return;N.warm=A.M;try{const s=recruit(stub(p.team),gunIs(GUNK.includes(A.sel.footGun)?A.sel.footGun:'rifle',p.team),-1,true);s.dispose()}catch(e){}myOverlay()}
// the computer's snipers: whom of the players one may aim at (the game's own rules still decide), what a friend sees and hears of his shot, and the glint of players behind a scope
const GLINT={st:1,o:true,see:true,wild:0};
function snipeMark(s){const L=[...N.peers.map(p=>p.man)],h=N.me0();if(h)L.push(h);let b=null,bd=1e9;for(const m of L){if(!m||!m.alive||m.fly||m.car||m.climb||m.net&&m.net.climb||m.gunKind==='cam'||m.team===s.team)continue;if(m===s.snp.o)return m;const d=hyp(m.pos.x-s.x,m.pos.z-s.z);if(d<bd){bd=d;b=m}}return b}
A.onSnipe=(s,o,hit)=>{if(hosting()&&s.nid!=null)N.ev.push(['s',s.nid,o.foot?code(o):0,hit?1:0])};
function snipeIn(n){const s=N.men.get(n[0]);if(!s||!s.alive||!fin(...n)||n.length!==3)return;const h=s.stance===2?0.45:1.2,k=s.stance===2?1.7:0.9,m={x:s.x+Math.sin(s.yaw)*k,y:s.y+h,z:s.z+Math.cos(s.yaw)*k};A.muz(m.x,m.y,m.z,Math.sin(s.yaw),Math.cos(s.yaw),0.05,0.42);if(window.SFX){SFX.rifle(m,s);const p=A.player;if(!n[2]&&p.foot&&p.alive&&n[1]===code(p)&&n[1])SFX.whiz({x:p.pos.x+A.rand(-0.8,0.8),y:p.pos.y+1.5,z:p.pos.z+A.rand(-0.8,0.8)},0.8)}}
A.glintMore=put=>{if(!N.mode||N.phase!=='play')return;const f=(s,on)=>{if(on&&s.alive&&!s.car&&!s._car)put(s.pos.x,s.pos.y+(s.eye||1.6),s.pos.z,s.yaw,1)};if(N.mode==='host'){for(const p of N.peers)if(p.man&&!p.man.fly)f(p.man,(gunBits(p.man)&200)===200)}else for(const g of N.gh.values())if(g.s)f(g.s,g.s.scopeUp)};
const stub=team=>({foot:true,team,charges:[],rockets:[],dispose(){}});
// a new soldier from the game's own code, without making him the player of this page
function plainHands(f){const b=A.gunBuild;if(!b)return f();A.gunBuild=null;try{return f()}finally{A.gunBuild=b}}
function recruit(old,gun,at,own,walk){const h=A.player,E=A.ENTRY||{},go=()=>direct(()=>quiet(()=>A.toFoot(gun,at)));A.player=old;E.others=true;E.skip=!walk;try{return own?go():plainHands(go)}finally{E.others=E.skip=false;A.player=h;myOverlay()}}

// ---- host: a friend's soldier ----
const onFoot=p=>!!p.man;
function giveFoot(p,g,at){g=gunIx(g,p.team);const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p)letGo(p,t);const old=p.man||p.man0||stub(p.team);p.man=p.man0=null;const s=recruit(old,GUNK[g],at,false,true);suit(p,s);p.pev.push(['M',s.gen,g,r2(s.pos.x),r2(s.pos.z),r3(s.yaw),...wayRow(s)]);if(A.TOG)A.TOG.foot(p,s,at)}
N.tell=o=>put(N.r,JSON.stringify(o));
function suit(p,s){p.man=s;p.climb=null;p.q.length=0;p.starve=0;s.isPlayer=false;s.net=p;s.gen=p.mgen=(p.mgen||0)%250+1;s.hist=[];if(s.man)s.man.own=0;s.inp={f:0,s:0,sprint:false,ads:false};
 s.say=(x,c)=>{if(p.pev.length<60)p.pev.push(['Y',plain(x),c==='good'?1:c==='bad'?2:0])};s.mark=k=>{if(p.pev.length<60)p.pev.push(['m',k,p.tick1|0])};
 s.hurt=function(n,from){const h=this.hp.hull,r=S.hurt.apply(this,arguments);if(this.hp.hull<h&&from&&p.pev.length<60)p.pev.push(['h',r2(from.x),r2(from.z)]);return r}}
// the AI has the tank again
function letGo(p,t){t.bot=t.bot||{};t.net=null;delete t.update;t.throttle=t.steer=0;t.mg=false;if(t.ammo==='WP'||t.ammo==='RKT')t.ammo='AP';p.idx=null;N.ev.push(['T',...row(A.tanks.indexOf(t))])}
// the host's own place in the tank line (slot 0) must be an AI tank whenever the host is on foot
function freeSlot0(team){const z=A.tanks.find(t=>t.team===team&&t.slot===0&&!t.v.apc);if(!z||!z.net)return;const o=A.tanks.find(t=>t.team===team&&!t.net&&!t.isPlayer&&!t.climbBy&&!t.v.apc);if(o){z.slot=o.slot;o.slot=0}}
function aiTank(p){const L=A.tanks.map((t,i)=>[t,i]).filter(([t])=>t.team===p.team&&!t.net&&!t.isPlayer&&!t.climbBy&&!t.v.apc);L.sort((a,b)=>(a[0].alive-b[0].alive)||((a[0].slot===0)-(b[0].slot===0)));return L.length?L[0][1]:-1}
function retire(s){if(!s)return;for(const q of A.inf)if(q.sq===s)q.sq=null;for(const t of A.tanks)if(t.nheld===s)t.nheld=null;if(s.car)quiet(()=>{s.alive=true;s.car.v=0;S.use.call(s)});s.alive=false;s.net=s.net||{id:0};if(s.charges.length)N.old.push(s);else quiet(()=>s.dispose())}
function dropMan(p){if(p.climb){p.climb.t.climbBy=null;p.climb=null}const s=p.man||p.man0;p.man=p.man0=null;if(s){for(const q of A.inf)if(q.sq===s)q.sq=null;for(const t of A.tanks)if(t.nheld===s)t.nheld=null;quiet(()=>s.dispose())}if(p.g){if(p.g.mesh)A.scene.remove(p.g.mesh);p.g=null}}
// one frame of a soldier, the same on both sides: the presses, then the step
function manFrame(s,f){const I=s.inp;s.yaw=f.yaw;s.pitch=f.pitch;I.f=f.f;I.s=f.s;I.fire=!!(f.a&M1.FIRE);I.ads=!!(f.a&M1.ADS);I.sprint=!!(f.a&M1.RUN);if(s.setFire)s.setFire(f.b>>6&3);if(f.b&3)s.swap(SLOTS[(f.b&3)-1]);if(f.a&M1.LOAD)s.reload();if(f.a&M1.CROUCH)s.crouch();if(f.a&M1.JUMP)s.jump();if(f.b&M2.BIPOD&&S.bipod)S.bipod.call(s);if(f.a&M1.TRIG)s.trigger();S.tick.call(s,f.dt)}
function manStep(p,dt){const s=p.man;const sq=A._sqOld;A._sqOld=p.sqOld;try{
 if(p.climb||!s.alive){if(p.q.length)p.seq=p.q[p.q.length-1].seq;p.q.length=0;if(p.climb)climbStep(p,dt);else S.tick.call(s,dt);return}
 p.credit=Math.min(CREDIT,p.credit+dt);let ran=0;
 while(p.q.length&&s.alive&&p.man===s&&!p.climb){const f=p.q[0];if(f.dt>p.credit+0.05)break;p.q.shift();p.credit-=f.dt;p.seq=f.seq;ran+=f.dt;s.fr=f;if(f.a&M1.USE&&!s.ride){useFor(p,s);if(p.man!==s)break}if(f.b&M2.ROOF&&!p.climb&&!s.car&&A.RG)roofFor(p,s);if(f.b&M2.ORDER)S.order.call(s);if(!p.climb)manFrame(s,f);s.fr=null}
 if(ran)p.starve=0;else if((p.starve+=dt)>0.5){s.inp={f:0,s:0,sprint:false,ads:false};S.tick.call(s,dt)}
 }finally{p.sqOld=A._sqOld;A._sqOld=sq}}
// up to the roof gun of a tank, and down again
function roofDown(p,s){const q=A.RG.off(s);p.pev.push(['j',r2(q.x),r2(q.y),r2(q.z)])}
function roofFor(p,s){if(s.roof)return roofDown(p,s);const t=A.RG.near4(s);if(!t||t.climbBy)return;if(Math.abs(t.speed)<0.6&&s.nT<A.CLIMB.reach){t.climbBy=p;t.haltT=0;p.climb={dir:'in',roof:1,t,k:0,dur:CLIMB_IN,a:s.pos.clone()};s.vel.set(0,0,0);p.pev.push(['I',A.tanks.indexOf(t),t.gen,CLIMB_IN,1])}
 else{t.haltT=A.time+A.CLIMB.wait;s.say(Math.abs(t.speed)<0.6?'Get closer to climb up':'They are stopping for you','good')}}
function useFor(p,s){if(s.roof)return roofDown(p,s);if(s.medUse&&s.medUse())return;if(s.car||s.nearCharge()||s.nearJeep())return S.use.call(s);const hl=s.nearHeli&&s.nearHeli();if(hl)return boardHeli(p,s,hl);const t=s.nearTank();if(!t)return;const still=Math.abs(t.speed)<0.6;
 if(still&&s.nT<A.CLIMB.reach){t.climbBy=p;t.haltT=0;p.climb={dir:'in',t,k:0,dur:CLIMB_IN,a:s.pos.clone()};s.vel.set(0,0,0);p.pev.push(['I',A.tanks.indexOf(t),t.gen,CLIMB_IN])}
 else{t.haltT=A.time+A.CLIMB.wait;s.say(still?'Get closer to climb in':'They are stopping for you','good')}}
function roofDown2(p,s,t){const q=A.RG.off(s,t);p.pev.push(['j',r2(q.x),r2(q.y),r2(q.z)])} // somebody was quicker
const hatchAt=t=>{const[x,z,h]=A.hatchXZ(t);t.mesh.updateMatrixWorld(true);return t.tu.localToWorld(new V3(x,t.v.tur.h+(h||0),z))};
// where a man gets off: one of the same six places climb.js uses, away from the nearest enemy tank
function exitSpot(t){t.sync();const v=t.v.dim,h=t.mesh.worldToLocal(hatchAt(t)),z=clamp(h.z,-v.L*0.3,v.L*0.3),W=v.W/2+0.6,B=v.L/2+0.6,L=[];let foe=null,fd=400,b=null,bs=-1e9;for(const o of A.tanks)if(o.alive&&o.team!==t.team){const d=o.pos.distanceTo(t.pos);if(d<fd){fd=d;foe=o}}
 [[W,z],[-W,z],[v.W*0.25,-B],[-v.W*0.25,-B],[W,-v.L*0.3],[-W,-v.L*0.3]].forEach(([x,z],i)=>{const q=t.mesh.localToWorld(new V3(x,0,z)),g=A.H(q.x,q.z);if(A.indoors(q.x,q.z,0.5)||Math.abs(g-t.pos.y)>2||Math.abs(q.x)>A.HALF-6||Math.abs(q.z)>A.HALF-6||A.tanks.some(o=>o!==t&&hyp(o.pos.x-q.x,o.pos.z-q.z)<o.r+0.8))return;A.solidsNear(q.x,q.z,1,L);if(L.some(o=>o.alive!==false&&o.y+o.hy>g+0.6&&A.circleBox(q.x,q.z,0.4,g,o)))return;
  let s=-i*0.6-(A.isWater(q.x,q.z)?6:0);if(foe)s+=(hyp(foe.pos.x-q.x,foe.pos.z-q.z)-fd)*0.8;if(s>bs){bs=s;b=q}});return b}
function climbOut(p,g){const t=A.tanks[p.idx];if(!t||t.net!==p||!t.alive||p.man)return;const tellNo=x=>p.pev.push(['Y',x,2]);if(t.ride)return tellNo('Wait until the craft has landed');if(Math.abs(t.speed)>2)return tellNo('Stop the tank to climb out');const at=exitSpot(t);if(!at)return tellNo('No room to climb out here');
 const i=p.idx;let s=p.man0;letGo(p,t);t.bot=t.bot||{};if(s){s.hp.hull=Math.min(100,s.hp.hull+(A.time-(p.inAt||0))*20);p.man0=null}else s=recruit(stub(p.team),GUNK[g],-1);suit(p,s);s.arcs=[];s.hitT=s.firedT=-99;s.bornT=A.time;s.crouched=false;s.pos.copy(hatchAt(t));s.vel.set(0,0,0);
 for(const o of A.tanks)if(o.nheld===s)o.nheld=null;t.nheld=s;t.farT=0;t.climbBy=p;p.climb={dir:'out',t,k:0,dur:CLIMB_OUT,b:new V3(at.x,A.H(at.x,at.z),at.z)};p.pev.push(['O',i,t.gen,s.gen,GUNK.indexOf(s.gunKind),r2(at.x),r2(at.z),CLIMB_OUT])}
function climbStep(p,dt){const c=p.climb,s=p.man,t=c.t,end=()=>{t.climbBy=null;p.climb=null},g=(x,z)=>{s.pos.set(x,A.H(x,z),z);s.floor=s.pos.y;s.vel.set(0,0,0);s.ground=true};
 if(!s.alive){end();return}s.tickCharges(dt);if(!t.alive||A.tanks.indexOf(t)<0){const up=s.pos.y-t.pos.y>0.8;end();g(s.pos.x,s.pos.z);if(up)s.hurt(400,t.pos,'the exploding '+t.v.name,t.lastHitBy);return}
 c.k+=dt;s.speed=2;s.crouched=false;s.eye=1.3;const h=hatchAt(t),a=c.dir==='in'?c.a:c.b,q=clamp(c.k/(c.dur-0.5),0,1),k=c.dir==='in'?q:1-clamp((c.k-0.5)/(c.dur-0.5),0,1),w=clamp(k*1.6-0.6,0,1),gy=A.H(a.x,a.z);
 s.pos.set(a.x+(h.x-a.x)*w,gy+(h.y-gy)*Math.min(1,k*1.5),a.z+(h.z-a.z)*w);const sink=c.dir==='in'?clamp((c.k-c.dur+0.5)/0.5,0,1):clamp(1-c.k/0.5,0,1);s.pos.y-=1.7*sink;if(t.v.rockets)s.pos.set(a.x,gy,a.z);s.yaw=Math.atan2(h.x-a.x,h.z-a.z)+(c.dir==='in'?0:Math.PI);
 if(c.k<c.dur)return;end();if(c.dir==='out'){g(a.x,a.z);s.sqOn=false;return}if(c.roof){if(!t.rgMan&&A.RG.useable(t))A.RG.mount(s,t);else roofDown2(p,s,t);return}
 // he sits in it: the tank is the friend's
 const i=A.tanks.indexOf(t);for(const x of A.inf)if(x.sq===s)x.sq=null;for(const o of A.tanks)if(o.nheld===s)o.nheld=null;p.sqOld=null;s.sqOn=false;p.man0=s;p.man=null;p.inAt=A.time;p.idx=i;p.q.length=0;p.starve=0;t.net=p;t.update=netUpdate;t.throttle=t.steer=0;t.mg=false;t.haltT=0;freeSlot0(t.team);N.ev.push(['T',...row(i)])}
// before the game's own step: everyone on foot, tanks that wait, charges of men who are gone
// ---- doors, trenches and trucks the men come from (spawns.js). The host decides, friends draw ----
// 'wd' x,z,seconds: a door opens. 'wm' man,kind,x,z,nx,nz,up,since: a man steps out. 'wt' truck,side,kind,route: a truck comes. 'wg' truck,state,place,speed,men,how: what it does (state -1: gone)
const WAY=['door','bunker','hole','trench','jump'],EN=()=>A.ENTRY&&A.ENTRY.pose?A.ENTRY:null,outs=new Map();let toldT={},toldM=null;
if(EN()){const E=EN();E.eyes=()=>{if(!hosting())return[];const L=[];for(const p of N.peers){const b=p.man||(p.idx!=null?A.tanks[p.idx]:null);if(b&&b.pos)L.push({x:b.pos.x,y:b.pos.y+(p.man?1.6:2.6),z:b.pos.z})}return L};
 E.foes=()=>hosting()?N.peers.map(p=>p.man).filter(m=>m&&m.alive&&!m.fly):[];
 E.onIn=e=>{if(hosting()&&!E.others&&(e.k==='door'||e.k==='bunker'))N.ev.push(['wd',r2(e.x),r2(e.z),1.4])}}
const carRow=c=>['wt',c.id,c.team==='US'?1:0,EN().KINDS.indexOf(c.kind),...c.r.W.flatMap(p=>[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10])],carNow=(c,how)=>['wg',c.id,EN().ST.indexOf(c.st),r2(c.s),r2(c.v),c.n,how];
// a friend who comes in late hears of the trucks that are there
function waysFor(p){const E=EN();if(E)for(const c of E.cars)if(!c.gone)p.pev.push(carRow(c),carNow(c,2))}
function waysOut(){const E=EN();if(!E||!hosting())return;if(toldM!==A.M){toldM=A.M;toldT={}}
 for(const e of E.live){if(e.k!=='door'&&e.k!=='bunker')continue;if(e.till>(e.told||0)+0.05&&e.till>A.time){e.told=e.till;N.ev.push(['wd',r2(e.x),r2(e.z),r2(e.till-A.time)])}}
 let all=false;for(const s of A.inf){const n=s.entry;if(!n||n.told||!s.alive)continue;n.told=1;if((!s.nid||s.nM!==A.M)&&!all){all=true;menAll()}if(s.nid)N.ev.push(['wm',s.nid,Math.max(0,WAY.indexOf(n.k)),r2(n.x),r2(n.z),r3(n.nx),r3(n.nz),r2(n.up||0),r2(n.t)])}
 const now1={};for(const c of E.cars){now1[c.id]=1;let q=toldT[c.id];if(!q){q=toldT[c.id]={t:-9};N.ev.push(carRow(c))}if(q.st!==c.st||q.n!==c.n||(Math.abs(c.v)>0.05||q.v)&&A.time-q.t>=0.2){N.ev.push(carNow(c,c.st==='dead'&&c.ram?1:0));q.st=c.st;q.n=c.n;q.v=Math.abs(c.v)>0.05?1:0;q.t=A.time}}
 for(const id in toldT)if(!now1[id]){delete toldT[id];N.ev.push(['wg',+id,-1,0,0,0,0])}}
// which way in the host gave a friend's new soldier, for his own page
const wayRow=s=>{const e=s.entry&&s.entry.e;return e?[Math.max(0,WAY.indexOf(e.k)),r2(e.x),r2(e.z),r3(e.nx),r3(e.nz)]:[]};
const inMap=(x,z)=>Math.abs(x)<=A.HALF+60&&Math.abs(z)<=A.HALF+60,doorAt=(x,z)=>{let b=null,bd=0.6;for(const e of EN().ready())if(e.k==='door'||e.k==='bunker'){const d=hyp(e.x-x,e.z-z);if(d<bd){bd=d;b=e}}return b};
function walkIn(s,w){const E=EN();if(!E||w.length!==5||!fin(...w)||!WAY[w[0]]||!inMap(w[1],w[2])||Math.abs(hyp(w[3],w[4])-1)>0.05)return;let e=null;if(w[0]<2)e=doorAt(w[1],w[2]);if(!e)e={k:w[0]<2?'trench':WAY[w[0]],x:w[1],z:w[2],nx:w[3],nz:w[4]};E.playerIn(s,e)}
function wayEvent(k,n){const E=EN();if(!E||!['wd','wm','wt','wg'].includes(k))return false;if(!fin(...n))return true;E.ready();
 if(k==='wd'){const e=n.length===3&&doorAt(n[0],n[1]),m=A.player.entry;if(e&&!(m&&m.e===e))E.open(e.i,clamp(n[2],0,6))}
 else if(k==='wm'){if(n.length===8&&WAY[n[1]]&&inMap(n[2],n[3])&&Math.abs(n[4])<=1&&Math.abs(n[5])<=1&&outs.size<200)outs.set(n[0],{k:WAY[n[1]],x:n[2],z:n[3],nx:n[4],nz:n[5],up:clamp(n[6],0,4),t:clamp(n[7],0,2)})}
 else if(k==='wt'){const m=(n.length-3)/2,W=[];if(!Number.isInteger(m)||m<2||m>400||!E.KINDS[n[2]]||E.cars.length>=12)return true;for(let i=0;i<m;i++){const x=n[3+i*2],z=n[4+i*2];if(!inMap(x,z))return true;W.push([x,z])}E.carIn(n[0],n[1]?'US':'GER',E.KINDS[n[2]],W)}
 else if(n.length===6){if(n[1]===-1)E.carGone(n[0]);else if(E.ST[n[1]])E.carSet(n[0],n[1],n[2],clamp(n[3],-15,15),clamp(Math.round(n[4]),0,8),n[5])}
 return true}
// a friend's page: men on their way out stand where the host has them, step by step, also in height
function waysIn(dt){const E=EN();if(!E)return;for(const[id,n]of outs){n.t+=dt;if(n.t>1.05)outs.delete(id)}E.guest(dt)}
function stepOut(s){const n=outs.get(s.nid);if(!n)return;const[d,y,k]=EN().pose(n);if(k>=1)return;s.x=n.x+n.nx*d;s.z=n.z+n.nz*d;s.y=A.H(s.x,s.z)+y;s.yaw=Math.atan2(n.nx,n.nz)}
function menStep(dt){if(!hooked)return;footMap();if(!A.jeeps.length)A.jeeps.push({dead:1e9,hi:-1,pos:new V3(0,-99,0),yaw:0,v:0,home:{x:0,z:0,r0:0,r1:1}}); // the list must not be empty: jeepShot is only asked when there is one
 const some=N.peers.some(p=>p.man||p.man0)||N.old.length;if(some)quiet(()=>{for(const p of N.peers.slice()){if(p.man&&p.man.fly)flyStep(p,dt);else if(p.man)manStep(p,dt);else if(p.man0){const s=p.man0;s.alive=false;s.tickCharges(dt);s.alive=true}}
  for(const s of N.old.slice()){s.tickCharges(dt);if(!s.charges.length){N.old.splice(N.old.indexOf(s),1);s.dispose()}}});
 for(const t of A.tanks){const s=t.nheld;if(!s)continue;if(!s.alive||!s.net||s.net.man!==s)t.nheld=null;else if(hyp(s.pos.x-t.pos.x,s.pos.z-t.pos.z)>A.CLIMB.far){if((t.farT=(t.farT||0)+dt)>A.CLIMB.farFor){t.nheld=null;s.say('Your crew takes the tank into the fight','good')}}else t.farT=0}
 // more men in the field when players are among them
 const n=N.peers.some(p=>p.man),low=A.sel.q==='low'?22:28;if(n&&!A.player.foot&&A.infCap<low){N.cap0=A.infCap;A.infCap=low}else if(!n&&N.cap0!=null){if(!A.player.foot)A.infCap=N.cap0;N.cap0=null}}
// after it: what the others must know about the host's own body, where everyone was, and the figures on the host's screen
function menAfter(dt){const tick=N.tickT+dt>=1/HZ; // a friend's steps arrive in bursts: keep only the moments that are sent, because those are what the others saw
 for(const t of A.tanks)if(!t.hist){fresh(t);N.ev.push(['T',...row(A.tanks.indexOf(t))])}
 if(A.player!==N.lastP){for(const t of[N.lastP,A.player])if(t&&!t.foot){const i=A.tanks.indexOf(t);if(i>=0)N.ev.push(['T',...row(i)])}N.lastP=A.player}
 const h=A.player;if(h.foot&&h.gen==null){h.gen=N.hgen=(N.hgen||0)%250+1;h.hist=[]}
 const keep=o=>{const H=o.hist||(o.hist=[]);H.push({t:A.time,x:o.x,y:o.y,z:o.z,yaw:0,tur:0});while(H.length>2&&H[1].t<A.time-HIST)H.shift()};
 if(N.peers.some(p=>p.ready))for(const s of A.inf)if(s.alive&&!s.car&&!s.ride)keep(s);if(h.foot&&!h.fly)keep(h);
 for(const p of N.peers){const s=p.man;if(!s||s.fly){if(p.g){if(p.g.mesh)A.scene.remove(p.g.mesh);p.g=null}continue}if(tick||!s.hist.length)keep(s);if(!p.g||p.g.gen!==s.gen){if(p.g&&p.g.mesh)A.scene.remove(p.g.mesh);p.g={gh:1,of:s,sq:'other',gen:s.gen,x:s.x,z:s.z,y:s.y}}
  const g=p.g;if(!s.ride)g.pc=g.rd=null;const k=hyp(g.x-s.x,g.z-s.z)>4?1:1-Math.exp(-dt/0.05),en=s.ride&&A.TOG&&A.TOG.ghost(p.id,g);if(en)figure(g,s,en[0],en[1],en[2],dt);else figure(g,s,g.x+(s.x-g.x)*k,g.y+(s.y-g.y)*k,g.z+(s.z-g.z)*k,dt);if(A.medNet)A.medNet.figure(s,g,dt)}}
// the figure of another player: the same model as the game's soldiers, so footmatch.js gives him walking legs
const floorFor=(s,x,z)=>{if(!A.floorAt)return A.H(x,z);const f=A.floorAt(s.x,s.z,s.y+.3);return f-A.H(s.x,s.z)>.3?f:A.floorAt(x,z,s.y+.3)};
function figure(g,s,x,y,z,dt){const team=s.team,pr=A.prone&&A.prone(s),pc=s.alive&&g.pc||null,st=pr?2:pc?pc.low?1:0:s.crouched?1:0;if(pr){x-=Math.sin(s.yaw)*1.6;z-=Math.cos(s.yaw)*1.6;y=floorFor(s,x,z)}if(!g.mesh&&A.infMesh){menLooks();g.mesh=A.infMesh(team,g.look);if(g.mesh)g.mesh.rotation.order='YXZ'}const v=dt>0?hyp(x-g.x,z-g.z)/dt:0;g.team=team;g.x=x;g.y=y;g.z=z;g.yaw=A.TOG&&A.TOG.look?A.TOG.look(g,s,pc?pc.face:null,dt):pc?pc.face:s.yaw;g.engT=1;g.cov=null;g.stance=st;g.bob=(g.bob||0)+dt*Math.min(v,7)*2;const m=g.mesh;
 if(!s.alive){if(g.alive!==false){g.alive=false;g.deadT=0;const o=g.of;if(o&&A.medLay&&!o.body&&!o._car)A.medLay(o)}g.deadT+=dt;if(g.of&&g.of.body&&g.of.body.doll){if(m)m.visible=false;return}if(m){m.visible=true;m.scale.setScalar(1.1);m.position.set(x,floorFor(s,x,z)+0.1,z);m.rotation.set(Math.min(Math.PI/2,g.deadT*4),g.yaw,0)}return}g.alive=true;if(g.of&&g.of.body&&!g.of.down&&A.medClear)A.medClear(g.of);if(!m)return;
 m.visible=!s.car;m.position.set(x,y+(st===2?0.2:Math.abs(Math.sin(g.bob))*0.06*Math.min(1,v/3)),z);m.rotation.set(st===2?1.5:st&&!pc?0.12:0,g.yaw,0);m.scale.set(1.1,st===1&&!pc&&!g.legs?0.74:1.1,1.1)}
// players on foot and jeeps, at the end of every state
const JP=j=>j.hi>=0;
function footCommon(u8,i8,i2,u2){const L=[];if(A.player.foot&&!A.player.fly)L.push([0,A.player]);for(const p of N.peers)if(p.man&&!p.man.fly)L.push([p.id,p.man]);u8(L.length);
 for(const[id,s]of L){u8(id);u8(s.gen||0);u8((s.alive?1:0)|(s.crouched?2:0)|(s.car?4:0)|gunBits(s)|(s.team==='US'?16:0)|(s.climb||s.net&&s.net.climb?32:0));i2(s.x*50);i2(s.z*50);u2(clamp(Math.round((s.y-A.H(s.x,s.z))*100),0,32767)|(A.prone&&A.prone(s)?32768:0));u2(q16(s.yaw));i8(s.pitch*80);u8((s.gN||0)&255)}
 const J=(A.jeeps||[]).filter(JP);u8(J.length);for(const j of J){let n=0;for(const s of A.inf)if(s.car===j&&s.alive)n++;u8(j.hi);u8(j.driver?j.driver.net?j.driver.net.id:0:255);u8((j.dead?1:0)|(Math.min(4,n)<<1));i2(j.pos.x*50);i2(j.pos.z*50);u2(q16(j.yaw));i8(j.v*4)}}
const OWNF=49;
function footState(p,c){const s=p.man,out=new Uint8Array(5+OWNF+c.byteLength),v=new DataView(out.buffer);let o=0;const u8=x=>{v.setUint8(o,x);o++},u2=x=>{v.setUint16(o,clamp(Math.round(x)||0,0,65535));o+=2},f4=x=>{v.setFloat32(o,x);o+=4};
 u8(4);v.setUint32(1,Math.round(A.time*1000));v.setUint32(5,p.seq);o=9;u8(s.gen);u8((s.alive?1:0)|(s.crouched?2:0)|(s.loaded?4:0)|(s.sqHold?8:0)|(p.climb?16:0)|(s.rsOn?32:0)|(s.bp?64:0)|(s.roof?128:0));f4(s.x);f4(s.y);f4(s.z);u8(clamp(Math.ceil(s.hp.hull),0,100));u8(Math.max(0,SLOTS.indexOf(s.cur)));u8(s.gMag||0);u2(s.gRes);u8(s.rk);u8(s.satchels);u2(Math.max(0,s.gRl)*1000);u2(Math.max(0,s.reloadT)*1000);u2(p.pts);
 u8(s.car&&JP(s.car)?s.car.hi:255);f4(s.car?s.car.yaw:0);f4(s.car?s.car.v:0);const q=A.inf.filter(x=>x.alive&&x.sq===s);u8(q.length);for(let i=0;i<4;i++)u2(q[i]&&q[i].nid||0);out.set(new Uint8Array(c),5+OWNF);return out.buffer}

// ---- friend: your own soldier ----
function ask(o){put(N.r,JSON.stringify(o));const p=A.player;setTimeout(()=>{if(visiting()&&A.player===p&&!p.alive&&A.footDeadUI)A.footDeadUI()},1500)} // no answer or a no: the choice comes back
function mine(s,gen){s.gen=gen;N.man=s;N.ftAt=now();N.hist=[];N.pend=[];N.ms=0;fl=fl2=sw=0;N.you=-1;if(s._mine)return;s._mine=true;s.isPlayer=true;
 for(const[k,b]of[['trigger',M1.TRIG],['reload',M1.LOAD],['crouch',M1.CROUCH],['jump',M1.JUMP]])s[k]=function(){if(raw||inTick)return S[k].call(this);if(this.down&&(k==='jump'||k==='reload')){this.skipDead=true;if(A.medAsk)A.medAsk('skip');return}if(k==='reload'&&A.CTRL.touch&&this.medLab&&this.medLab()){fl|=M1.USE;return}if(this.alive&&!this.climb)fl|=b};
 s.swap=function(to){if(raw||inTick)return S.swap.call(this,to);if(!to&&A.CAM.is(this)){S.swap.call(this);return}const L=this.slots,n=this.next||this.cur;to=to||L[(L.indexOf(n)+1)%L.length];if(L.includes(to))sw=SLOTS.indexOf(to)+1};
 s.use=function(){if(raw||inTick)return S.use.call(this);if(this.down){this.skipDead=true;if(A.medAsk)A.medAsk('skip');return}if(!this.alive||this.climb)return;if(this.car&&Math.abs(this.car.v)>7){this.say('Slow down to get out','bad');return}fl|=M1.USE};
 s.roofUse=function(){if(raw||inTick)return S.roofUse.call(this);if(!this.alive||this.climb)return;if(!this.roof&&!A.RG.near4(this))return S.roofUse.call(this);fl2|=M2.ROOF};
 s.order=function(){if(this.alive&&this.sqN)fl2|=M2.ORDER};s.bipod=function(){if(this.alive&&!this.climb)fl2|=M2.BIPOD};s.hurt=s.boomNear=s.tickCharges=s.mark=nop;s.die=function(){return apply?S.die.apply(this,arguments):undefined};
 s.place=function(b){if(raw)return S.place.call(this,b);this.satchels--;S.swap.call(this,this.slots[0]);if(window.SFX)SFX.clip('inf_satchel',b.p,1.5,60)};
 s.vitals=function(dt){for(const a of this.arcs)a.t-=dt;while(this.arcs.length&&this.arcs[0].t<=0)this.arcs.shift();myOverlay()};
 s.tick=function(dt){N.ftAt=now();if(!this.alive)return S.tick.call(this,dt);N.ms+=dt*1000;while(N.ms>=1&&this.alive&&A.player===this){const ms=Math.min(50,Math.floor(N.ms));N.ms-=ms;soldierFrame(this,ms)}}}
function soldierFrame(p,ms){const I=p.inp,q=v=>Math.round(clamp(v||0,-1,1)*127),fr={foot:true,seq:++N.seq,ms,f:q(I.f),s:q(I.s),a:fl|(I.fire?M1.FIRE:0)|(I.ads?M1.ADS:0)|(I.sprint?M1.RUN:0),b:fl2|sw|(p.fm&3)*M2.MODE,ay:q16(p.yaw),ap:Math.round(clamp(p.pitch,-1.5,1.5)*20000),sy:0,sp:0};fl=fl2=sw=0;if(p.nd){fr.a&=~(M1.FIRE|M1.ADS|M1.TRIG|M1.LOAD);fr.b&=~3}
 const keep={...I};N.shot=null;inTick=true;try{manFrame(p,{dt:ms/1000,yaw:p.yaw+wrap(u16(fr.ay)-p.yaw),pitch:fr.ap/20000,f:fr.f/127,s:fr.s/127,a:fr.a,b:fr.b})}finally{inTick=false;Object.assign(I,keep)}
 if(N.shot){fr.b|=M2.SHOT;fr.sy=q16(N.shot[0]);fr.sp=Math.round(clamp(N.shot[1],-1.55,1.55)*20000)}
 if(A.player!==p)return;if(N.pend.length&&!N.pend[0].foot||N.hist.length&&N.hist[0].tur!==undefined){N.pend=[];N.hist=[]}N.pend.push(fr);if(N.pend.length>WIN)N.pend.shift();const j=p.car;N.hist.push({at:now(),seq:fr.seq,x:p.x,y:p.y,z:p.z,jy:j?j.yaw:0,jv:j?j.v:0,car:j?j.hi:255,cr:!!p.crouched,bp:!!p.bp,ld:!!p.loaded,cur:p.next||p.cur,mag:p.gMag,res:p.gRes,rk:p.rk,sat:p.satchels,rl:Math.max(0,p.gRl),rr:Math.max(0,p.reloadT)});if(N.hist.length>240)N.hist.shift()}
function readMan(u4,u8,u2,f4){const m={foot:true,ack:u4(),gen:u8(),f:u8(),x:f4(),y:f4(),z:f4(),hp:u8(),cur:u8(),mag:u8(),res:u2(),rk:u8(),sat:u8(),rl:u2()/1000,rr:u2()/1000,pts:u2(),car:u8(),jy:f4(),jv:f4(),n:u8(),sq:[]};for(let i=0;i<4;i++)m.sq.push(u2());return m}
function fixMan(m,s){const p=A.player;while(N.pend.length&&N.pend[0].seq<=m.ack)N.pend.shift();if(!p.foot||p.fly||p.gen!==m.gen)return;A.myPoints=m.pts;p.sqN=m.n;p.sqHold=m.f&8?{}:null;p.rsOn=!!(m.f&32);N.sq=new Set(m.sq);if(p.alive)p.hp.hull=Math.max(1,m.hp);
 while(N.hist.length&&N.hist[0].seq<m.ack)N.hist.shift();const h=N.hist[0];if(!h||h.seq!==m.ack||!p.alive)return;{const o=s.t-h.at;N.off=N.off==null||Math.abs(o-N.off)>1?o:N.off+(o-N.off)*0.05}if(p.climb||m.f&16||A.TOG&&A.TOG.free())return;if(p.roof){if(m.f&128)N.rfT=0;else if(!N.rfT)N.rfT=now();else if(now()-N.rfT>1.5){N.rfT=0;A.RG.offAt(p,m.x,m.y,m.z);N.hist=[]}return}if(m.f&128)return; // up on a roof gun the tank says where he is
 if(m.car!==(p.car?p.car.hi:255)){if(m.car!==h.car)setCar(p,m);return}if(h.car!==m.car)return;
 const far=hyp(m.x-h.x,m.z-h.z);N.err.push(far);if(N.err.length>4000)N.err.shift();const snap=far>4,K=snap?1:0.25,o=p.car?p.car.pos:p.pos,ex=(m.x-h.x)*K,ez=(m.z-h.z)*K,ey=(m.y-h.y)*K;if(snap)N.stats.snaps=(N.stats.snaps||0)+1;
 if(hyp(ex,ez)>0.002){o.x+=ex;o.z+=ez;if(p.bp){p.bp.x+=ex;p.bp.z+=ez}if(p.car)p.pos.copy(o);for(const q of N.hist){q.x+=ex;q.z+=ez}}if(!p.car&&Math.abs(m.y-h.y)>0.05){p.pos.y+=ey;for(const q of N.hist)q.y+=ey}
 if(p.car){const a=wrap(m.jy-h.jy)*K,b=(m.jv-h.jv)*K;p.car.yaw+=a;p.yaw+=a;p.car.v+=b;for(const q of N.hist){q.jy+=a;q.jv+=b}return}
 const set=(k,hk,v)=>{if(h[hk]===v)return;p[k]=v;for(const q of N.hist)q[hk]=v},add=(k,hk,v)=>{const e=v-h[hk];if(!e)return;p[k]=Math.max(0,p[k]+e);for(const q of N.hist)q[hk]+=e};
 {const v=!!(m.f&64);if(v!==h.bp){if(!!p.bp!==v)direct(()=>v?S.bipod.call(p):S.unmount.call(p));for(const q of N.hist)q.bp=v}}if(!p.bp)set('crouched','cr',!!(m.f&2));add('gMag','mag',m.mag);add('gRes','res',m.res);add('rk','rk',m.rk);add('satchels','sat',m.sat);if(h.ld!==!!(m.f&4))set('loaded','ld',!!(m.f&4));if(Math.abs(m.rl-h.rl)>0.15)add('gRl','rl',m.rl);if(Math.abs(m.rr-h.rr)>0.15)add('reloadT','rr',m.rr)}
// in or out of a jeep, because the host says so
function setCar(p,m){if(p.car){p.car.v=0;direct(()=>S.use.call(p))}N.hist=[];const j=m.car===255?null:jeepOf(m.car);if(!j){p.pos.set(m.x,m.y,m.z);return}j.driver=null;j.dead=0;j.pos.set(m.x,A.H(m.x,m.z),m.z);j.yaw=m.jy;p.pos.copy(j.pos);p.nearJeep=()=>j;p.nearCharge=()=>null;try{direct(()=>S.use.call(p))}finally{delete p.nearJeep;delete p.nearCharge}}
// a new life on foot
function newMan(gen,g,x,z,yaw,way){const w=A.player,team=w.team;const keep=w.foot?w.charges:[];if(w.foot){w.charges=[];w.dispose()}else w.isPlayer=false;const s=recruit(stub(team),GUNK[g]||'rifle',-1,true);s.pos.set(x,A.H(x,z),z);s.floor=s.pos.y;s.yaw=yaw;s.bornT=A.time;s.charges=keep;A.player=s;mine(s,gen);if(way&&way.length)walkIn(s,way);A.uiSwap(true);A.squadDrop&&(A._sqOld=null);const d=document.getElementById('dead');if(d)d.classList.add('hide')}
const stretch=(dur,e)=>{const c=A.CLIMB.now();if(!c||c.s!==A.player)return null;const n=c.D.length-1,k=Math.max(0.3,dur-e)/(c.D[n]||1);c.D=c.D.map(x=>x*k);c.dur=dur;return c};
function climbIn(i,gen,dur,roof){const p=A.player,t=A.tanks[i];if(!p.foot||!p.alive||p.climb||p.car||!t||t.gen!==gen||!t.mesh)return;t.speed=0;p.nearTank=()=>{p.nT=0;return t};p.nearCharge=p.nearJeep=()=>null;try{direct(()=>S.use.call(p))}finally{delete p.nearTank;delete p.nearCharge;delete p.nearJeep}const c=stretch(dur,A.CLIMB.drop);if(c&&roof)c.roof=true}
function climbDown(i,tg,gen,g,x,z,dur){const t=A.tanks[i];let ok=false;if(t&&t.gen===tg&&A.player===t&&t.alive){t.speed=0;const f=A.indoors;A.indoors=(X,Z)=>hyp(X-x,Z-z)>1;const tf=A.toFoot;A.toFoot=(k,i)=>tf(GUNK[g]||'rifle',i);try{ok=direct(()=>A.leaveTank())}finally{A.indoors=f;A.toFoot=tf}}
 for(const k of['fireMain','startRepair','fireSmoke','extinguish'])if(t)delete t[k];if(!ok||!A.player.foot)return newMan(gen,g,x,z,t?t.yaw:0);const s=A.player;s.isPlayer=true;mine(s,gen);s.alive=true;const c=stretch(dur,A.CLIMB.rise);if(c){c.side.x=x;c.side.z=z}}
// the host gave you this tank: end the climb if it still runs, then take the controls
function sitIn(i,t){const p=A.player;if(p!==t){const c=A.CLIMB&&A.CLIMB.now();if(c&&c.s===p&&c.t===t){c.k=c.dur;direct(()=>S.tick.call(p,0.001))}if(A.player!==t){if(p.foot){p.charges=[];p.dispose()}A.player=t;t.isPlayer=true;t.bot=null;t.kept=true;if(A.uiSwap)A.uiSwap(false)}}
 N.you=i;N.hist=[];N.pend=[];N.flags=0;N.ms=0;t.isPlayer=true;own(t)}
// ---- friend: everyone else on foot, and the jeeps ----
function dropGhost(id){const g=N.gh.get(id);if(!g)return;N.gh.delete(id);if(g.g.mesh)A.scene.remove(g.g.mesh);const i=A.inf.indexOf(g.g);if(i>=0)A.inf.splice(i,1);if(g.s){for(const c of g.s.charges)N.loose.push(c);g.s.charges=[];g.s.dispose()}}
// ---- medics (medic.js decides on the host, these are the messages) ----
// a man is his number, a player -10 and down. 'd',0 player,seconds: he is down; 'd',1 helper,wounded,what; 'd',2 who[,x,z]: back on his feet
const MEDST=[0,'run','grab','drag','near','gag','patch','come','tend','last'],medId=x=>!x?0:x.me?code(x.me):x.foot?code(x):x.nid||0,medGet=(n,fig)=>n>0?N.men.get(n)||null:n===-10-N.id?N.man:fig?(N.gh.get(-10-n)||{}).g||null:(N.gh.get(-10-n)||{}).s||null;
A.medOthers=()=>{if(visiting())return N.gh?[...N.gh.values()].map(g=>g.s).filter(s=>s&&s.body):[];if(!hosting())return[];const L=[];for(const p of N.peers)if(p.man&&!p.man.fly)L.push(p.man);return L};
A.medTell=e=>{if(!hosting())return;const k=e[0],a=medId(e[1]);if(!a)return;if(k===0)N.ev.push(['d',0,a,e[2]]);else if(k===2)N.ev.push(['d',2,a,...e.slice(2).map(r2)]);else if(k===3)N.ev.push(['d',3,a,e[2]]);else{const b=medId(e[2]),i=Math.max(0,MEDST.indexOf(e[3]));if(b||!i)N.ev.push(['d',1,a,b,i])}};
// a head shot off (headshot.js): who, which way, seed
A.headTell=(q,x,z,s)=>{if(!hosting())return;const a=medId(q);if(a)N.ev.push(['hd',a,r2(x),r2(z),s])};
A.medAsk=a=>{if(visiting())put(N.r,JSON.stringify({t:'med',a}))};
function medEvent(n){if(!fin(...n)||n.length>5||!Number.isInteger(n[1]))return;const M=A.medNet;if(n[0]===0){const s=n[1]<=-10&&medGet(n[1]);if(s)M.down(s,clamp(n[2],1,60))}else if(n[0]===1){if(n[3]&&!MEDST[n[3]])return;M.job(n[1],n[2],MEDST[n[3]]||0)}else if(n[0]===3){const s=n[1]>0&&medGet(n[1]);if(s&&M.last)M.last(s,n[2])}else if(n[0]===2){const s=medGet(n[1]);if(!s)return;if(n[1]>0)M.rise(s);else if(n.length===4&&Math.abs(n[2])<=A.HALF&&Math.abs(n[3])<=A.HALF){M.back(s,n[2],n[3]);if(s===A.player){N.hist=[];N.pend=[]}}}}
function clearFoot(){outs.clear();if(EN()&&N.mode==='guest')EN().clear();if(A.medNet)A.medNet.clear();clearFly();if(!N.gh)N.gh=new Map();for(const id of[...N.gh.keys()])dropGhost(id);N.ch=new Map();N.chq=[];N.loose=[];N.sq=null;N.man=null;N.fm=null}
function ghosts(dt,a,b,k){const seen=new Set();for(const q of a.men){if(q.id===N.id)continue;seen.add(q.id);let g=N.gh.get(q.id);const team=q.f&16?'US':'GER',w=N.who.get(q.id);
  if(!g||g.gen!==q.gen){const keep=g&&g.s?g.s.charges:[];if(g)g.s.charges=[];dropGhost(q.id);const s=recruit(stub(team),bitsGun(q.f),-1);s.isPlayer=false;s.gid=q.id;s.charges=keep;s.hurt=s.die=s.mark=s.boomNear=s.tickCharges=nop;g={gen:q.gen,s,n:q.n,g:{gh:1,of:s,sq:'other',x:q.x,z:q.z,y:0}};N.gh.set(q.id,g);A.inf.push(g.g)}
  const s=g.s,y=b&&b.men.find(o=>o.id===q.id&&o.gen===q.gen)||q,x=q.x+(y.x-q.x)*k,z=q.z+(y.z-q.z)*k;s.pname=w?w.name:'Player';s.pos.set(x,A.H(x,z)+q.yo+(y.yo-q.yo)*k,z);const en=A.TOG&&A.TOG.ghost(q.id,g.g);if(en)s.pos.set(en[0],en[1],en[2]);s.yaw=s.tur=q.yaw+wrap(y.yaw-q.yaw)*k;s.pitch=q.pit;s.crouched=!!(q.f&2);s.scopeUp=(q.f&200)===200;s.lying=q.pr;s.eye=q.pr?.45:s.crouched?1.08:1.68;s.alive=!!(q.f&1);s.car=null;s._car=!!(q.f&4);figure(g.g,{team,lying:s.lying,crouched:s.crouched,yaw:s.yaw,pitch:s.pitch,alive:s.alive,car:s._car},s.pos.x,s.pos.y,s.pos.z,dt);
  const d=(q.n-g.n)&255;g.n=q.n;if(d&&d<30&&s.alive)shots(s,Math.min(d,3));s.tickRockets()}
 for(const id of N.gh.keys())if(!seen.has(id))dropGhost(id)}
function shots(s,n){const G=s.gun;if(G.cam){if(window.SFX&&SFX.shutter)SFX.shutter(s.eyePos(new V3()),G.cam);return}const d=s.dir(new V3()),p=s.eyePos(new V3()).addScaledVector(d,0.9);p.y-=0.1;A.muz(p.x,p.y,p.z,d.x,d.z,0.05,G.mg?0.5:0.38);if(A.bolt&&(G.mg||!G.auto||Math.random()<0.5)){let L=400;for(let r=4;r<400;r+=6)if(A.H(p.x+d.x*r,p.z+d.z*r)>p.y+d.y*r){L=r;break}if(A.wallHit){const w=A.wallHit(p.x,p.y,p.z,p.x+d.x*L,p.y+d.y*L,p.z+d.z*L);if(w>=0)L=w}A.bolt(p.x+d.x,p.y+d.y,p.z+d.z,d,L,s.team,!!G.mg)}if(!window.SFX)return;for(let i=0;i<(G.snd?1:n);i++)if(G.snd)theirMg(p,G.snd);else if(G.mg)SFX.mg(p,true,false,G.sk);else SFX.rifle(p,{team:s.team,clip:0,gk:G.snd1})}
// the body and motor of someone else's rocket; its smoke trail is the game's own
let rktG=null;function rocketBody(s,o){if(!rktG)rktG=new T.CylinderGeometry(0.05,0.05,0.6,8).rotateX(Math.PI/2);const g=new T.Group();g.add(new T.Mesh(rktG,A.mat(0x4b5a34)));const f=new T.Mesh(new T.SphereGeometry(0.09,8,6),A.mat(0xffd27a,{basic:1}));f.position.z=-0.4;g.add(f);A.scene.add(g);g.position.y=-99;o.rockets.push({s,o:g,off:new V3(),tr:0})}
const jeepOf=hi=>{let j=A.jeeps.find(q=>q.hi===hi);if(j||!N.homes||!N.homes[hi])return j||null;const src=A.jeeps.find(q=>q.mesh);if(!src)return null;const m=src.mesh.clone();m.w=m.children.slice(1,5).map(o=>o.children[0]);while(m.children.length>5)m.remove(m.children[5]);A.scene.add(m);j={hi,home:{x:N.homes[hi][0],z:N.homes[hi][1],r0:12,r1:26},pos:new V3(),yaw:0,name:src.name,spin:0,mesh:m,driver:null,v:0,vx:0,vz:0,vy:0,st:0,px:0,rz:0,hp:100,dead:0,idle:0,left:0};A.jeeps.push(j);return j};
const SEATS=[[0.36,-0.22,-0.28],[-0.36,-0.22,-0.28],[0.38,-0.12,-1.12],[-0.38,-0.12,-1.12],[0,-0.02,-1.5]]; // from jeep.js
function seated(j,want,team,look){const key=want.join()+team+(look?JSON.stringify(look):'');if(j.sk===key||!j.mesh)return;j.sk=key;for(const m of j.sm||[])j.mesh.remove(m);j.sm=want.map(i=>{const m=A.infMesh(team,i?null:look),q=SEATS[i];A.footTorso(m);m.scale.setScalar(1.05);m.position.set(...q);m.rotation.set(0,i===2?0.9:i===3?-0.9:i===4?Math.PI:0,0);j.mesh.add(m);return m})}
function jeepsGuest(dt,a,b,k){for(const q of a.jp){const j=jeepOf(q.hi);if(!j)continue;const me=A.player.foot&&A.player.car===j;j.left=j.idle=0;j.hp=100;if(q.f&1){if(!j.dead){const p=j.pos;A.burst('he',p.x,p.y+0.6,p.z,1.3);A.burst('kill',p.x,p.y+0.6,p.z);if(window.SFX)SFX.heBurst(p,1);if(j.mesh)j.mesh.visible=false}j.dead=1e9;if(!me){j.driver=null;j.v=0}continue}
   if(j.dead){j.dead=0;if(j.mesh)j.mesh.visible=true}const g=q.d===255||q.d===N.id?null:(N.gh.get(q.d)||{}).s,L=[];if(g)L.push(0);for(let i=1;i<=q.n;i++)L.push(i);seated(j,L,g?g.team:me?A.player.team:j.t0||'US',g?g.look:me&&A.SKINS?A.SKINS.of(A.player):null);if(g)j.t0=g.team;if(me)continue;
   const y=b&&b.jp.find(o=>o.hi===q.hi)||q,far=hyp(y.x-q.x,y.z-q.z)>15,kk=far?0:k,x=q.x+(y.x-q.x)*kk,z=q.z+(y.z-q.z)*kk,v=q.v+(y.v-q.v)*kk;j.driver=g||(q.d!==255?{team:'',foot:true}:null);j.yaw=q.yaw+wrap(y.yaw-q.yaw)*kk;j.pos.set(x,A.H(x,z),z);j.spin+=v*dt/0.36;j.vx=Math.sin(j.yaw)*v;j.vz=Math.cos(j.yaw)*v;j.v=j.driver?v:0;j.vy=0;lay(j,dt);
   if(Math.abs(v)>5&&Math.random()<dt*Math.abs(v))A.fx('dust',x-Math.sin(j.yaw)*1.5,j.pos.y+0.2,z-Math.cos(j.yaw)*1.5,A.rand(-0.5,0.5),A.rand(0.4,1.1),A.rand(-0.5,0.5),0.9,0.35,1.3)}}
// a jeep on the ground under its four wheels
function lay(j,dt){if(!j.mesh)return;const c=Math.cos(j.yaw),n=Math.sin(j.yaw),h=(x,z)=>A.H(j.pos.x+c*x+n*z,j.pos.z-n*x+c*z),a=h(0.68,1.02),b=h(-0.68,1.02),d=h(0.68,-1.02),e=h(-0.68,-1.02),k=1-Math.exp(-12*dt);j.px+=(clamp(-Math.atan2((a+b-d-e)/2,2.04),-0.7,0.7)-j.px)*k;j.rz+=(clamp(Math.atan2((a+d-b-e)/2,1.36),-0.6,0.6)-j.rz)*k;j.pos.y=(a+b+d+e)/4;j.mesh.position.copy(j.pos);j.mesh.rotation.set(j.px,j.yaw,j.rz);for(const w of j.mesh.w)w.rotation.x=j.spin}
function chargesGuest(dt){for(const q of N.chq.splice(0))if(!chargeMsg(q[1])&&now()-q[0]<4)N.chq.push(q);for(const c of[...[...N.ch.values()].map(q=>q.c)]){c.t=Math.max(0,c.t-dt);if((c.tick-=dt)>0)continue;c.tick=c.t<5?0.4:1;const p=c.at();if(window.SFX&&p.distanceTo(A.player.pos)<25)SFX.click();A.fx('spark',p.x,p.y,p.z,A.rand(-1,1),1.5,A.rand(-1,1),0.35,0.07,0,6)}}
function chargeMsg(n){const[nid,own,ti,x,y,z,nx,ny,nz,t]=n;if(n.length!==10||!fin(...n)||N.ch.size>30||t>200||N.ch.has(nid))return true;const o=actor(own),k=ti>=0?A.tanks[ti]:null;if(!o||!o.foot||ti>=0&&(!k||!k.mesh))return false;const v=new V3(x,y,z),q=new V3(nx,ny,nz);if(q.lengthSq()<0.1)return true;const w=[o.satchels,o.cur,o.next,o.swT,o.gRl,o.reloadT];direct(()=>S.place.call(o,k?{tank:k,hit:{lp:v,n:q},p:k.pos.clone()}:{p:v,n:q}));[o.satchels,o.cur,o.next,o.swT,o.gRl,o.reloadT]=w;const c=o.charges[o.charges.length-1];c.t=t;N.ch.set(nid,{c,o});return true}
// a new body for the player waits until the page has finished drawing this frame, which began with the old one
const swapBody=f=>Promise.resolve().then(()=>{if(!visiting()||!N.up)return;apply=true;try{f()}catch(e){console.warn('net body',e)}finally{apply=false}});
function footEvent(k,n){const p=A.player;
 if(k==='d'){if(A.medNet)medEvent(n);return true}
 if(k==='hd'){if(A.HEADS&&n.length===4&&fin(...n)&&Number.isInteger(n[0])&&Math.abs(n[1])<=1.01&&Math.abs(n[2])<=1.01&&n[3]>0&&n[3]<256)A.HEADS.told(medGet(n[0]),n[1],n[2],n[3]);return true}
 if(k==='k'){if(A.tk&&A.tk.man&&n.length===3&&n.every(Number.isFinite)&&actor(n[0])===A.player)A.tk.man(n[1],n[2]);return true}
 if(k==='M'){if(fin(...n))swapBody(()=>newMan(n[0],n[1],n[2],n[3],n[4],n.slice(5)))}
 else if(k==='I'){if(fin(...n))climbIn(n[0],n[1],clamp(n[2],0.8,5),n[3]===1)}
 else if(k==='j'){if(fin(...n)&&n.length===3&&p.foot&&p.alive&&A.RG){const c=A.CLIMB.now();if(c&&c.s===p)c.k=Math.max(c.k,c.dur);if(p.climb)direct(()=>S.tick.call(p,0.001));A.RG.offAt(p,n[0],n[1],n[2]);N.hist=[]}}
 else if(k==='O'){if(fin(...n))swapBody(()=>climbDown(n[0],n[1],n[2],n[3],n[4],n[5],clamp(n[6],0.8,5)))}
 else if(k==='Y'){A.flash(plain(n[0]),n[1]===1?'good':n[1]===2?'bad':'')}
 else if(k==='m'){const s=N.man,m=clamp(n[0]|0,0,3);if(s&&p===s){Object.getPrototypeOf(s).mark.call(s,m);if(n[1]&&window.SFX)SFX.hitTick(m,n[1]===2?999:0)}}
 else if(k==='h'){if(p.fly){if(p.alive&&fin(n[0],n[1]))Object.getPrototypeOf(p).warn.call(p,{x:n[0],z:n[1]})}else if(p.foot&&p.alive&&fin(n[0],n[1])){p.arcs.push({x:n[0],z:n[1],t:1.3});if(p.arcs.length>5)p.arcs.shift();p.punch+=A.rand(0.004,0.012);if(window.SFX)SFX.thud(p.eyePos(),0.45)}}
 else if(k==='Z'){const by=actor(n[1]);if(A.medNet)A.medNet.dead(n[0]===N.id?N.man:(N.gh.get(n[0])||{}).s);if(n[0]===N.id){const m=N.man;if(!p.foot&&m&&N.you<0){p.isPlayer=false;A.player=m;m.inTank=false;m.alive=true;A.uiSwap(true);N.man=m;m.die(plain(n[2]),by);return true}if(p.foot&&p.alive){const f=A.inSpawn;A.inSpawn=()=>false;try{S.die.call(p,plain(n[2])||'the enemy',by)}finally{A.inSpawn=f}}}else{const g=N.gh.get(n[0]),w=N.who.get(n[0]);A.feed.unshift({t:A.time,txt:(by&&by===N.man?'You':nameOf(by))+' killed '+(w?w.name:'a player'),team:other(g?g.s.team:'US')});if(A.feed.length>5)A.feed.pop()}}
 else if(k==='G'){if(!chargeMsg(n)&&N.chq.length<20)N.chq.push([now(),n])}
 else if(k==='g'){const q=N.ch.get(n[0]);if(q){N.ch.delete(n[0]);S.removeCharge.call(q.o,q.c);if(q.c.o.parent)q.c.o.parent.remove(q.c.o)}}
 else if(k==='W'){if(!fin(...n))return;const v=new V3(n[0],n[1],n[2]);A.burst('he',v.x,v.y+0.5,v.z,2.6);A.crater(v.x,v.z,4.6);if(window.SFX)SFX.heBurst(v,3);if(A.onMuzzle)A.onMuzzle(v,140);A.shake=Math.max(A.shake||0,1.1*Math.max(0,1-v.distanceTo(p.pos)/140))}
 else return false;return true}

// ================= HELICOPTERS (Vietnam, US side) =================
// Needs the hooks in fly.js (patch-fly-net.py). The host has a pilot (A.FLY.Flyer, in p.man) for each friend who flies and steps it with that friend's
// frames through the game's own flight code. A friend's own helicopter answers at once; every state from the host is put in and the frames the host
// has not seen yet are flown again on top (fixFly), so both sides stay on the same path. Everyone else's helicopter is a pilot without a stick (N.fg).
const HELK=['huey','cobra'],FL={FIRE:1,MG:2,GL:4,HOVER:8,HELP:16,LOOK:32,USE:64},isHeli=k=>HELK.includes(k),heliOk=(k,team,era)=>isHeli(k)&&team==='US'&&(era||A.era)==='vn';
const _q0=new T.Quaternion(),_q1=new T.Quaternion(),flyBody=x=>!!(x&&x.fly),pidOf=x=>x?x.net?x.net.id:x===A.player?N.mode==='guest'?N.id:0:x.gid:255;
const crewL=()=>{const L=[];if(flyBody(A.player)&&A.player.alive)L.push(A.player);for(const p of N.peers)if(flyBody(p.man)&&p.man.alive)L.push(p.man);return L};
const people3=()=>[A.player,...N.peers.map(p=>p.man||A.tanks[p.idx])].filter(Boolean);
let treeTell=false;
function flyNet(on){const F=A.FLY;if(!F||!F.Flyer)return;if(!on){if(F.net){F.hushAll();F.net=null}return}if(F.net&&F.net.guest===(N.mode==='guest'))return;
 F.net={guest:N.mode==='guest',crew:crewL,near:(x,z,r)=>people3().some(q=>q.pos&&hyp(q.pos.x-x,q.pos.z-z)<r),
  // a friend's shot meets the helicopter where that friend saw it
  past(f,s){const p=s.owner&&s.owner.net,H=f.h.hist;if(!p||!H||!H.length)return null;const lag=s.nlag===undefined?p.lag:s.nlag;return[flyAt(H,A.time-lag-(N.dt||0.016)),flyAt(H,A.time-lag)]},
  hit(o,f){if(N.mode!=='host'||!o||o.foe)return;if(o.foot){if(o.mark)o.mark(1);return}if(now()-(o._hhT||-9)<1.5)return;o._hhT=now();if(o.net&&o.net.pev)o.net.pev.push(['Y','Helicopter hit',1]);else if(o===A.player)A.flash('Helicopter hit','good')},
  rifle(f,q){if(f.net&&q.nid&&f.net.pev.length<60)f.net.pev.push(['r',q.nid])},
  rpg(o,v){if(N.mode==='host')N.ev.push(['L',...[o.x,o.y,o.z,v.x,v.y,v.z].map(r2)])}}}
function flyAt(H,t){for(let i=H.length-1;i>0;i--){const a=H[i-1],b=H[i];if(a.t<=t){const k=clamp((t-a.t)/((b.t-a.t)||1),0,1);return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,q:a.q.clone().slerp(b.q,k)}}}return H[0]}
const flyRow=h=>['u',h.hid,HELK.indexOf(h.k),r3(h.pad.x),r3(h.pad.z),r3(h.pad.yaw)];
let flyHooked=false;function hookFly(){const F=A.FLY;if(flyHooked||!F||!F.Flyer)return;flyHooked=true;const P=F.Flyer.prototype;
 {const f=A.knockTree;A.knockTree=function(i,x,z){const t=A.trees[i];if(treeTell&&hosting()&&t&&!t.down)N.ev.push(['J',i,r2(x||0),r2(z||0)]);return f.apply(this,arguments)}}
 {const f=P.objects;P.objects=function(){const w=treeTell;treeTell=true;try{return f.apply(this,arguments)}finally{treeTell=w}}}
 {const f=P.crash;P.crash=function(what,by){const was=this.alive;if(!was||!N.mode||N.phase!=='play')return f.apply(this,arguments);const mineIs=this===A.player,dead=A.footDeadUI,own=Object.prototype.hasOwnProperty.call(this,'say'),say=this.say;by=by||this.by;
  if(!mineIs){A.footDeadUI=null;this.say=nop}try{f.apply(this,arguments)}finally{A.footDeadUI=dead;if(!mineIs){if(own)this.say=say;else delete this.say}}
  const w=plain(this.dw||what||'a crash'),q=A.feed[0];if(q){q.team=by&&by.team||'GER';q.txt=by?(by===A.player||by===N.man?'You':nameOf(by))+' shot down '+(mineIs?'you':nameOf(this)):mineIs?'You went down: '+w:nameOf(this)+' went down: '+w}
  if(hosting()){N.ev.push(['C',pidOf(this),by?code(by):-1,w]);if(!mineIs&&A.ticketLoss)A.ticketLoss(this.team,'heli');if(by&&by.team!==this.team){if(by.net)by.net.pts=(by.net.pts||0)+1;else if(by===A.player)A.myPoints++}}}}}
// ---- host: a friend's helicopter ----
// runs a piece of the game that swaps the player, with a friend's body as the player, and hands back the new body
function asOther(old,f){const h=A.player,keep=['uiSpawn','uiSwap','footOverlay','squadDrop'].map(k=>[k,A[k]]),sq=A._sqOld;for(const[k]of keep)A[k]=nop;A.player=old;try{direct(()=>quiet(f));return A.player}finally{A.player=h;for(const[k,v]of keep)A[k]=v;A._sqOld=sq;myOverlay()}}
const freeSquad=s=>{for(const q of A.inf)if(q.sq===s)q.sq=null;for(const t of A.tanks)if(t.nheld===s)t.nheld=null};
function giveHeli(p,k){const t=p.idx!=null&&A.tanks[p.idx];if(t&&t.net===p)letGo(p,t);const old=p.man||p.man0||stub(p.team);p.man=p.man0=null;freeSquad(old);suitFly(p,asOther(old,()=>A.toFoot(k)))}
function suitFly(p,f){p.man=f;p.climb=null;p.sqOld=null;p.q.length=0;p.starve=0;f.isPlayer=false;f.rem=true;f.net=p;f.coach=9;f.gen=p.mgen=(p.mgen||0)%250+1;f.pname=p.name;p.fT=A.time;p.fL=0;f.h.hist=[];f.h.vis=null;f.h.look=null;f.h._pl='';
 f.say=(x,c)=>{if(p.pev.length<60)p.pev.push(['Y',plain(x),c==='good'?1:c==='bad'?2:0])};f.mark=k=>{if(p.pev.length<60)p.pev.push(['m',k,0])};f.warn=q=>{if(q&&p.pev.length<60)p.pev.push(['h',r2(q.x),r2(q.z)])};
 if(!f.h.tk){f.h.tk=1;N.ev.push(flyRow(f.h))}p.pev.push(['N',f.gen,f.h.hid])}
function flyStep(p,dt){const f=p.man;if(!f.alive){if(p.q.length)p.seq=p.q[p.q.length-1].seq;p.q.length=0;Object.getPrototypeOf(f).tick.call(f,dt);return}
 p.credit=Math.min(CREDIT,p.credit+dt);let ran=0;f.tickCharges(dt);if(f.mk>0)f.mk-=dt;f.arcs.length=0;
 while(p.q.length&&f.alive&&p.man===f){const q=p.q[0];if(q.dt>p.credit+0.05)break;p.q.shift();p.credit-=q.dt;p.seq=q.seq;ran+=q.dt;p.fT+=q.dt;f.fr=q;
  if(q.b&FL.USE){const s=f.fs;if(s.on&&hyp(s.vx,s.vy,s.vz)<=2.5){f.fr=null;leaveHeli(p,f);break}f.say('Land first to get out','bad')}
  const i=f.i;i.t=q.t;i.y=q.y;i.p=q.p;i.r=q.r;i.lvl=!!(q.b&FL.HOVER);i.help=!!(q.b&FL.HELP);f.fR=!!(q.b&FL.FIRE);f.fM=!!(q.b&FL.MG);f.fG=!!(q.b&FL.GL);f.look1=!!(q.b&FL.LOOK);f.lk[0]=q.lx;f.lk[1]=q.ly;f.run(q.dt);f.fr=null}
 if(ran)p.starve=0;else if((p.starve+=dt)>0.5&&p.man===f){Object.assign(f.i,{t:0,y:0,p:0,r:0,lvl:true,help:true});f.fR=f.fM=f.fG=false;p.fT+=dt;f.run(dt)}} // nobody answers: she hovers
function leaveHeli(p,f){const g=f.man&&f.man.gun||'rifle',s=plainHands(()=>asOther(f,()=>A.FLY.getOut(f)));f.h.vis=null;suit(p,s);p.pev.push(['M',s.gen,Math.max(0,GUNK.indexOf(g)),r2(s.pos.x),r2(s.pos.z),r3(s.yaw)])}
function boardHeli(p,s,h){freeSquad(s);suitFly(p,asOther(s,()=>A.FLY.board(s,h)))}
// Frames arrive in bursts. What others see, and what a shot is checked against, is where she would be if they came evenly
const myPaint=h=>{h.look=null;h._pl='';if(h.m&&!h.wreck)h.m.paint(A.HELI.get(h.k))};
function flyHist(dt){N.dt=dt;for(const h of A.flyers||[]){const f=h.driver,s=h.fs;if(!f){h.vis=null;continue}if(!h.tk){h.tk=1;N.ev.push(flyRow(h))}const p=f.net;let e=0;if(p){const late=A.time-p.fT;p.fL+=(late-p.fL)*Math.min(1,dt*1.5);if(Math.abs(late-p.fL)>0.25)p.fL=late;e=clamp(late-p.fL,-0.08,0.08)}
  const x=s.x+s.vx*e,y=s.y+s.vy*e,z=s.z+s.vz*e,q=new T.Quaternion(s.qx,s.qy,s.qz,s.qw),H=h.hist||(h.hist=[]);H.push({t:A.time,x,y,z,q});while(H.length>2&&H[1].t<A.time-HIST)H.shift();
  if(!p){h.vis=null;if(h.look)myPaint(h);continue}const v=h.vis,k=1-Math.exp(-dt/0.07);if(!v||hyp(v.x-x,v.y-y,v.z-z)>8){h.vis={...s,x,y,z};continue}const X=v.x+s.vx*dt,Y=v.y+s.vy*dt,Z=v.z+s.vz*dt;_q0.set(v.qx,v.qy,v.qz,v.qw).slerp(q,k);Object.assign(v,s,{x:X+(x-X)*k,y:Y+(y-Y)*k,z:Z+(z-Z)*k,qx:_q0.x,qy:_q0.y,qz:_q0.z,qw:_q0.w,ra:(v.ra+s.rpm*31*dt)%6283})}}
function flyAfter(dt){flyHist(dt);for(const p of N.peers.slice())if(flyBody(p.man)&&p.man.alive)quiet(()=>p.man.shots())}
// ---- the controls: [5] and the same head as the others, then frames of 11 bytes ----
function onFly(p,d){if(d.byteLength>10+WIN*11)return strike(p);const v=new DataView(d),n=v.getUint8(9);if(n<1||n>WIN||d.byteLength!==10+n*11)return strike(p);if(!p.ready)return;p.seen=now();if(!flyBody(p.man))return;
 const see=v.getUint32(1)/1000,first=v.getUint32(5);let last=p.q.length?p.q[p.q.length-1].seq:p.seq;if(first+n-1<=last)return;if(first+n-1>last+4000)return strike(p);const lag=clamp(A.time-see,0,LAG_MAX);p.lag+=(lag-p.lag)*0.15;
 let left=0;for(let i=0;i<n;i++)left+=v.getUint8(10+i*11)/1000;for(let i=0;i<n;i++){const s=first+i,o=10+i*11,seen1=see-left;left-=v.getUint8(o)/1000;if(s<=last)continue;last=s;const a=k=>clamp(v.getInt8(o+k)/127,-1,1);
  p.q.push({seq:s,see:seen1,dt:clamp(v.getUint8(o),1,50)/1000,t:a(1),y:a(2),p:a(3),r:a(4),b:v.getUint8(o+5),lx:clamp(v.getInt16(o+6)/10000,-2.6,2.6),ly:clamp(v.getInt16(o+8)/10000,-1,0.6)})}
 if(p.q.length>200)p.q.splice(0,p.q.length-200)}
// ---- state: everything about your own helicopter, and a row for each one that is not standing on its pad ----
const FS=['x','y','z','vx','vy','vz','qx','qy','qz','qw','wx','wy','wz','thr','rpm','hp','eng','tl'],OWNH=89;
function flyState(p,c){const f=p.man,s=f.fs,out=new Uint8Array(5+OWNH+c.byteLength),v=new DataView(out.buffer);let o=9;v.setUint8(0,6);v.setUint32(1,Math.round(A.time*1000));v.setUint32(5,p.seq);v.setUint8(o++,f.gen);v.setUint8(o++,(f.alive?1:0)|(f.svcOn?2:0)|(s.on?4:0));
 for(const k of FS){v.setFloat32(o,s[k]);o+=4}v.setFloat32(o,f.down>0?f.down:0);o+=4;v.setUint8(o++,clamp(s.rk,0,255));for(const x of[s.mg,s.gl,p.pts]){v.setUint16(o,clamp(Math.round(x)||0,0,65535));o+=2}out.set(new Uint8Array(c),5+OWNH);return out.buffer}
function readFly(u4,u8,u2,f4){const m={fly:true,ack:u4(),gen:u8(),f:u8()};for(const k of FS)m[k]=f4();m.down=f4();m.rk=u8();m.mg=u2();m.gl=u2();m.pts=u2();return m}
const atRest=h=>!h.driver&&!h.dead&&h.fs.on&&!(h.fs.rpm>0)&&hyp(h.fs.x-h.pad.x,h.fs.z-h.pad.z)<0.6;
function flyCommon(u8,i8,i2,u2){const L=A.era==='vn'?(A.flyers||[]).filter(h=>!atRest(h)).slice(0,8):[];u8(L.length);for(const h of L){const f=h.driver,s=h.fs,H=h.hist,w=f&&H&&H.length?H[H.length-1]:s,C=A.FLY.heli[h.k];u8(h.hid);u8((h.k==='cobra'?1:0)|(h.dead?2:0)|(f&&f.mgOn&&f.alive?4:0)|(f&&f.down>0?8:0)|(s.on?16:0));u8(pidOf(f));u8(f&&f.gen||0);i2(w.x*50);i2(w.y*50);i2(w.z*50);for(const k of['qx','qy','qz','qw'])i2(s[k]*32000);u8(s.rpm*255);u8(clamp(Math.ceil(s.hp/C.hp*255),0,255));i8(s.ty*60);i8(s.tp*120)}
 const S=L.some(h=>h.driver)?A.FLY.sites.slice(0,3):[];u8(S.length);for(const q of S){u8((q.dead?0:1)|(A.time-q.lastF<0.3?2:0));u8(q.tg?pidOf(q.tg):255);i2(q.x*50);i2(q.z*50);u2(q16(q.yaw));i8(q.el*80)}}
function readShips(u8,i8,i2,u2,s){s.fly=[];s.aa=[];for(let i=Math.min(u8(),8);i>0;i--)s.fly.push({hid:u8(),f:u8(),d:u8(),gen:u8(),x:i2()/50,y:i2()/50,z:i2()/50,q:new T.Quaternion(i2()/32000,i2()/32000,i2()/32000,i2()/32000).normalize(),rpm:u8()/255,hp:u8()/255,ty:i8()/60,tp:i8()/120});for(let i=Math.min(u8(),3);i>0;i--)s.aa.push({f:u8(),tg:u8(),x:i2()/50,z:i2()/50,yaw:u16(u2()),el:i8()/80})}
// ---- friend: your own helicopter ----
function flyPad(n){const F=A.FLY;if(!F||!F.net||A.era!=='vn'||n.length!==5||!fin(...n)||!HELK[n[1]]||!Number.isInteger(n[0])||n[0]<1||n[0]>250||Math.abs(n[2])>A.HALF||Math.abs(n[3])>A.HALF||A.flyers.length>=8||A.flyers.some(h=>h.hid===n[0]))return;F.add(HELK[n[1]],{x:n[2],z:n[3],yaw:n[4],y:A.H(n[2],n[3])},n[0])}
function newPilot(gen,hid){const F=A.FLY,h=A.flyers.find(q=>q.hid===hid),w=A.player;if(!h)return;const keep=w.foot?w.charges:[];if(h.driver&&h.driver.rem)dropFly(h.driver.gid);if(h.dead){h.dead=0;F.rest(h)}if(w.foot){w.charges=[];w.dispose()}else w.isPlayer=false;
 h.vis=null;const f=new F.Flyer(h,null);myPaint(h);f.charges=keep;A.player=f;f.gen=gen;f.h.fs.rpm=Math.max(f.h.fs.rpm,0.25);N.man=f;N.ftAt=now();N.hist=[];N.pend=[];N.ms=0;N.you=-1;fl=0;f.ve=new V3();f.vq=new T.Quaternion();
 const P=F.Flyer.prototype;for(const k of['hurt','crash','goDown','die','mark','boomNear','tickCharges'])f[k]=nop;f.use=function(){if(this.alive)fl|=FL.USE};
 f.bump=function(v){if(this.redo)return;if(v>F.hard){A.shake=Math.max(A.shake||0,.7);if(window.SFX)SFX.thud(this.pos,1)}else if(v>2&&window.SFX)SFX.thud(this.pos,.4)};
 f.tick=function(dt){N.ftAt=now();if(!this.alive)return P.tick.call(this,dt);if(this.mk>0)this.mk-=dt;for(const a of this.arcs)a.t-=dt;while(this.arcs.length&&this.arcs[0].t<=0)this.arcs.shift();const k=Math.exp(-dt/0.12);this.ve.multiplyScalar(k);this.vq.slerp(_q0.identity(),1-k);
  N.ms+=dt*1000;while(N.ms>=1&&this.alive&&A.player===this){const ms=Math.min(50,Math.floor(N.ms));N.ms-=ms;pilotFrame(this,ms)}};
 // the picture: a correction is taken out bit by bit, and the part of a millisecond not flown yet is added, so nothing jerks
 f.cam=function(c){const s=this.fs,o=[s.x,s.y,s.z,s.qx,s.qy,s.qz,s.qw],e=this.alive?N.ms/1000:0;s.x+=this.ve.x+s.vx*e;s.y+=this.ve.y+s.vy*e;s.z+=this.ve.z+s.vz*e;_q1.set(s.qx,s.qy,s.qz,s.qw).premultiply(this.vq).normalize();s.qx=_q1.x;s.qy=_q1.y;s.qz=_q1.z;s.qw=_q1.w;try{return P.cam.call(this,c)}finally{[s.x,s.y,s.z,s.qx,s.qy,s.qz,s.qw]=o}};
 A.uiSwap(true);const d=document.getElementById('dead');if(d)d.classList.add('hide')}
function pilotFrame(f,ms){const i=f.i,s=f.fs,q=v=>Math.round(clamp(v||0,-1,1)*127),dt=ms/1000;f.stick(dt);const fr={fly:true,seq:++N.seq,ms,t:q(i.t),y:q(i.y),p:q(i.p),r:q(i.r),b:(f.fR?FL.FIRE:0)|(f.fM?FL.MG:0)|(f.fG||f.glT>0?FL.GL:0)|(i.lvl?FL.HOVER:0)|(i.help?FL.HELP:0)|(f.look1?FL.LOOK:0)|(fl&FL.USE),lx:Math.round(clamp(f.lk[0],-2.6,2.6)*10000),ly:Math.round(clamp(f.lk[1],-1,0.6)*10000)};fl=0;
 const keep=[i.t,i.y];i.t=fr.t/127;i.y=fr.y/127;i.p=fr.p/127;i.r=fr.r/127;const inp={t:i.t,y:i.y,p:i.p,r:i.r,lvl:!!i.lvl,help:!!i.help};f.run(dt);i.t=keep[0];i.y=keep[1];if(A.player!==f)return;
 if(N.pend.length&&!N.pend[0].fly){N.pend=[];N.hist=[]}N.pend.push(fr);if(N.pend.length>WIN)N.pend.shift();N.hist.push({at:now(),seq:fr.seq,dt,i:inp,x:s.x,y:s.y,z:s.z,rk:s.rk,mg:s.mg,gl:s.gl});if(N.hist.length>240)N.hist.shift()}
function sendFly(L){const b=new ArrayBuffer(10+L.length*11),v=new DataView(b);v.setUint8(0,5);v.setUint32(1,Math.max(0,Math.round((N.view||0)*1000)));v.setUint32(5,L[0].seq);v.setUint8(9,L.length);
 L.forEach((f,i)=>{const o=10+i*11;v.setUint8(o,f.ms);['t','y','p','r'].forEach((k,j)=>v.setInt8(o+1+j,f[k]));v.setUint8(o+5,f.b);v.setInt16(o+6,f.lx);v.setInt16(o+8,f.ly)});put(N.u,b)}
// the host's state goes in, then the frames it has not seen are flown again
function fixFly(m,st){const f=A.player;while(N.pend.length&&N.pend[0].seq<=m.ack)N.pend.shift();if(!flyBody(f)||f.gen!==m.gen)return;A.myPoints=m.pts;while(N.hist.length&&N.hist[0].seq<m.ack)N.hist.shift();const h=N.hist[0];if(!f.alive)return;
 if(!(m.f&1)){if((f.goneT=f.goneT||now())<now()-1.5)A.FLY.Flyer.prototype.crash.call(f,'a crash');return}if(!h||h.seq!==m.ack)return;
 {const o=st.t-h.at;N.off=N.off==null||Math.abs(o-N.off)>1?o:N.off+(o-N.off)*0.05}const far=hyp(m.x-h.x,m.y-h.y,m.z-h.z);N.err.push(far);if(N.err.length>4000)N.err.shift();
 const s=f.fs,ox=s.x+f.ve.x,oy=s.y+f.ve.y,oz=s.z+f.ve.z;_q1.set(s.qx,s.qy,s.qz,s.qw).premultiply(f.vq);const was=s.hp;for(const k of FS)s[k]=m[k];s.on=m.f&4?1:0;f.svcOn=!!(m.f&2);if(m.down>0&&!(f.down>0)){A.burst('he',s.x,s.y,s.z,.8);if(window.SFX)SFX.heBurst(f.pos,1.2)}f.down=m.down;
 if(s.hp<was-0.5){f.hitT=A.time;A.shake=Math.max(A.shake||0,Math.min(.6,(was-s.hp)*.05))}
 for(const k of['rk','mg','gl']){const e=m[k]-h[k];if(e){s[k]=Math.max(0,s[k]+e);for(const q of N.hist)q[k]+=e}}
 h.x=s.x;h.y=s.y;h.z=s.z;const kt=A.knockTree,sh=A.shake;A.knockTree=nop;f.redo=true;try{for(let i=1;i<N.hist.length;i++){const q=N.hist[i],I=f.down>0?{...q.i,t:0,lvl:false,help:false}:q.i,hp0=s.hp;s.pw=f.down>0?0.42:s.eng>60?1:0.7+0.3*Math.max(0,s.eng)/60;s.tr=s.tl>0?1:0;A.FLY.step(s,I,q.dt);f.objects(q.dt);s.hp=hp0;q.x=s.x;q.y=s.y;q.z=s.z}}finally{A.knockTree=kt;f.redo=false;A.shake=sh}
 f.ve.set(ox-s.x,oy-s.y,oz-s.z);if(f.ve.length()>8){f.ve.set(0,0,0);f.vq.identity();N.stats.snaps=(N.stats.snaps||0)+1}else f.vq.copy(_q1).multiply(_q0.set(s.qx,s.qy,s.qz,s.qw).invert()).normalize();f.sync()}
// ---- friend: everyone else's helicopters, the parked ones and the anti-aircraft guns ----
function dropFly(id){const f=N.fg.get(id);if(!f)return;N.fg.delete(id);f.dispose();f.h._gl=0}
function clearFly(){if(A.FLY&&A.FLY.hushAll)A.FLY.hushAll();if(!N.fg)N.fg=new Map();for(const id of[...N.fg.keys()])dropFly(id);N.flq=[]}
function flyGuest(dt,a,b,k){const F=A.FLY;if(!F||!F.net||!a.fly)return;const me=A.player,here=new Map(a.fly.map(q=>[q.hid,q])),seen=new Set();
 for(const h of A.flyers){const own=flyBody(me)&&me.h===h;if(own&&me.alive){h.vis=null;continue}const q=here.get(h.hid),s=h.fs;
  if(!q){if(h._out){h._out=0;h.gv=null;if(!own)F.rest(h);h.dead=0}continue}h._out=1;const y=b&&b.fly.find(o=>o.hid===q.hid&&!((o.f^q.f)&2)&&hyp(o.x-q.x,o.z-q.z)<30),v=h.gv||(h.gv=new V3());if(y&&b.t>a.t)v.set(y.x-q.x,y.y-q.y,y.z-q.z).divideScalar(b.t-a.t);const ex=y?0:clamp(N.view-a.t,0,0.12),kk=y?k:0;
  s.x=q.x+(y?(y.x-q.x)*kk:v.x*ex);s.y=q.y+(y?(y.y-q.y)*kk:v.y*ex);s.z=q.z+(y?(y.z-q.z)*kk:v.z*ex);_q0.copy(q.q);if(y)_q0.slerp(y.q,kk);s.qx=_q0.x;s.qy=_q0.y;s.qz=_q0.z;s.qw=_q0.w;s.vx=v.x;s.vy=v.y;s.vz=v.z;s.rpm=q.rpm;s.hp=q.hp*F.heli[h.k].hp;s.on=q.f&16?1:0;s.ty=q.ty;s.tp=q.tp;s.ra=(s.ra+s.rpm*31*dt)%6283;
  if(q.f&2){if(!h.dead)h.dead=1e9;if(!h.wreck)F.wreck(h);continue}h.dead=0;if(h.wreck)F.unwreck(h);if(q.d===255||q.d===N.id)continue;
  seen.add(q.d);let f=N.fg.get(q.d);if(f&&(f.h!==h||f.gen!==q.gen)){dropFly(q.d);f=null}
  if(!f){if(h.driver&&h.driver.rem)dropFly(h.driver.gid);const hp0=s.hp;f=new F.Flyer(h,null);s.hp=hp0;f.isPlayer=false;f.rem=true;f.gid=q.d;f.gen=q.gen;f.coach=9;for(const n of['hurt','goDown','die','mark','boomNear','tickCharges','say','warn'])f[n]=nop;N.fg.set(q.d,f);h.look=null;h._pl=''}
  const w=N.who.get(q.d);f.pname=w?w.name:'Player';f.down=q.f&8?1:0;f.mgOn=q.f&4?1:0;f.sync();f.looks(dt);if(f.mgOn){s.mg=s.mg>100?s.mg:5000;f.cM-=dt;let n=0;while(f.cM<=0&&n++<3){f.cM+=1/F.mgRate;f.burst()}}else f.cM=0;f.rounds.length=0;f.rockets.length=0}
 for(const[id,f]of N.fg)if(!seen.has(id))dropFly(id);
 // the guns that shoot at them
 a.aa.forEach((q,i)=>{let s=F.sites[i];if(!s)F.sites.push(s=F.mkSite());if(hyp(s.x-q.x,s.z-q.z)>1){s.x=q.x;s.z=q.z;s.y=A.H(q.x,q.z);s.own.pos.set(s.x,s.y+1.5,s.z);if(s.m)s.m.g.position.set(s.x,s.y,s.z)}if(!s.m)F.siteMesh(s);const up=!!(q.f&1);if(up===!!s.dead){s.dead=up?0:1e9;if(!up)A.burst('he',s.x,s.y+.6,s.z,.9);s.m.top.visible=up;for(const m of s.men||[])m.visible=up}
  s.yaw+=wrap(q.yaw-s.yaw)*Math.min(1,dt*12);s.el=q.el;s.m.top.rotation.set(-s.el,s.yaw,0);const g=q.f&2&&up&&pilotOf(q.tg);if(!g){s.t=0;return}s.lastF=A.time;if((s.t-=dt)<=0){s.t=1/F.aa.rate;s.n=(s.n||0)+1;F.showFire(s.own,s.x,s.y+1.6,s.z,g,0.02,s.n%7===0)}});
 a.tanks.forEach(q=>{if(!(q.f&128))return;const t=A.tanks.find(o=>o.gen===q.gen);if(!t||!t.alive)return;if((t._rT=(t._rT||0)-dt)>0)return;t._rT=0.12;let g=null,bd=1e9;for(const f of[me,...N.fg.values()])if(flyBody(f)&&f.alive&&f.team!==t.team){const d=f.pos.distanceTo(t.pos);if(d<bd){bd=d;g=f}}if(g)F.showFire({team:t.team,isPlayer:false,foe:1,v:t.v,pos:t.pos,mark:nop,boomNear:nop},t.pos.x,t.pos.y+2.9,t.pos.z,g,0.034,(t._rn=(t._rn||0)+1)%6===0)})}
const pilotOf=id=>id===N.id?flyBody(A.player)&&A.player.alive?A.player:null:N.fg.get(id)||null;
function flyEvent(k,n){const F=A.FLY,p=A.player;if(!F||!F.net)return false;
 if(k==='u')flyPad(n);
 else if(k==='N'){if(fin(...n))swapBody(()=>newPilot(n[0],n[1]))}
 else if(k==='J'){if(Number.isInteger(n[0])&&A.trees[n[0]]&&fin(...n))A.knockTree(n[0],n[1],n[2])}
 else if(k==='L'){if(fin(...n)&&hyp(n[3],n[4],n[5])<300)F.showRpg(n[0],n[1],n[2],new V3(n[3],n[4],n[5]))}
 else if(k==='r'){const s=N.men.get(n[0]);if(s&&s.alive&&flyBody(p)){const f=p.fs,d=new V3(f.x-s.x,f.y-s.y-1.4,f.z-s.z),l=d.length()||1;d.divideScalar(l);if(A.bolt)A.bolt(s.x,s.y+1.4,s.z,d,l,'GER',!!s.mg);if(window.SFX&&SFX.rifle)SFX.rifle({x:s.x,y:s.y+1.4,z:s.z},s)}}
 else if(k==='C'){const f=n[0]===N.id?p:N.fg.get(n[0]);if(!flyBody(f)||!f.alive)return true;const by=actor(n[1]),a=apply;apply=false;f.dw=null;f.by=null;try{F.Flyer.prototype.crash.call(f,plain(n[2])||'a crash',by||undefined)}finally{apply=a}}
 else return false;return true}
// a rocket or a grenade from someone else's helicopter
function flyShot(t,p,v,n){const s=t.fs,o=A.spawnShell(t,p,v,TYPES[n[1]],n[8]);N.stats.shots=(N.stats.shots||0)+1;A.fx('flash',p.x,p.y,p.z,s.vx,s.vy,s.vz,.07,n[1]===3?.7:.35);if(n[1]!==3){if(window.SFX)SFX.clip('m60_burst',p,.45,900,.55);return}
 const c=Math.cos(n[11]),d=o.dir=new V3(Math.sin(n[10])*c,Math.sin(n[11]),Math.cos(n[10])*c);A.FLY.air.push(o);for(let i=0;i<2;i++)A.fx('smoke',p.x-d.x*2,p.y-d.y*2,p.z-d.z*2,-d.x*4+s.vx,-.3,-d.z*4+s.vz,.45,.22,.7);if(A.onMuzzle)A.onMuzzle(p,20);if(window.SFX)SFX.clip('inf_rpg',p,1.5,1500,A.rand(1.12,1.24))||SFX.clip('rpg',p,1.5,1500,1.15)}

// ================= BOTH =================
const step0=A.step;let lastStep=0;A.step=function(dt){lastStep=now();if(N.mode==='host'&&N.phase==='play')return hostStep(dt);if(N.mode==='guest'&&N.phase==='play')return guestStep(dt);return step0.call(this,dt)};
// a menu or a hidden tab stops the draw loop; with friends in the match the clock must go on. A small worker keeps time, since hidden pages may not
let pump=null;function tick(){awake();if(!N.mode)return;if(!A.isRunning()){if(N.phase==='play'&&!A.ended){if(N.mode==='host')hostLobby();else if(N.up)N.leave()}return}if(N.phase!=='play')return;let gap=now()-lastStep;if(gap<0.12)return;gap=Math.min(gap,0.3);while(gap>0){const d=Math.min(0.05,gap);gap-=d;A.step(d);if(!N.mode||A.ended)break}}
function startPump(){if(pump)return;try{pump=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'})));pump.onmessage=tick}catch(e){pump=setInterval(tick,50)}}startPump();
N.leave=function(){const m=N.mode;N.mode=null;N.phase=null;limits(false);clearFoot();flyNet(false);if(m==='guest'&&A.FLY&&A.FLY.clear&&A.era==='vn')A.FLY.clear();N.starting=false;N.seed=N.lay=null;lobbyHide();N.hi=N.up=false;N.code=null;if(N.ws){const w=N.ws;N.ws=null;w.onmessage=null;try{w.close()}catch(e){}}
 if(m==='host')for(const p of N.peers.slice())dropPeer(p);N.peers=[];N.who=new Map();if(m==='guest'){if(N.pc)try{N.pc.close()}catch(e){}N.pc=null;if(N.via){const w=N.via;N.via=null;w.onmessage=null;try{w.close()}catch(e){}}if(N.keep){Object.assign(A.sel,N.keep);N.keep=null}if(A.REAL)A.REAL.unfollow()}N.lastP=null;ui()};
// the game saves the running match every second and offers it again after a reload. A shared match is never saved, and that offer never covers an invite.
// (its timer holds the original save function, so the stop sits in getStats, which only the save calls)
if(A.getStats){const f=A.getStats;A.getStats=function(){if(N.mode)throw new Error('a shared match is not saved');return f.apply(this,arguments)}}
const noOffer=()=>{const e=document.getElementById('resume');if(e)e.remove()};
const lobby0=function(){endNames(false);return lobby00.apply(this,arguments)},lobby00=A.toLobby;A.toLobby=function(){if(N.mode==='host'&&N.phase==='play')hostLobby();else N.leave();return lobby0.apply(this,arguments)};addEventListener('pagehide',()=>N.leave());
// ---- messages: a stack at the top for everyone to see, and a window in the middle for what must not be missed. Text goes in with textContent only ----
const el=(tag,txt,p,css)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(css)e.style.cssText=css;if(p)p.appendChild(e);return e};
const FONT="'Archivo Narrow','Arial Narrow',sans-serif",BTN='display:block;margin:8px 0 0;padding:9px 12px;width:100%;font:600 15px '+FONT+';cursor:pointer;border:1px solid #6b6545;',GO=BTN+'background:#c9b36a;color:#1a190f',DULL=BTN+'background:#3a3828;color:#e8e2cc',FIELD='display:block;width:100%;margin:6px 0;padding:8px;font:16px '+FONT+';background:#12110b;color:#efe9d6;border:1px solid #6b6545';
const btn=(p,t,f,css)=>{const b=el('button',t,p,css||DULL);b.addEventListener('click',f);return b};
let toasts=null;function note(t,kind){if(!toasts)toasts=el('div','',document.body,'position:fixed;left:50%;top:132px;transform:translateX(-50%);z-index:70;pointer-events:none;text-align:center'),toasts.id='nettoast';
 const e=el('div',t,toasts,'margin:0 0 6px;padding:8px 16px;font:700 20px '+FONT+';color:#fff;background:'+(kind==='bad'?'rgba(120,38,28,.92)':'rgba(38,84,42,.92)')+';border:1px solid rgba(255,255,255,.35);max-width:min(720px,90vw)');while(toasts.children.length>4)toasts.firstChild.remove();setTimeout(()=>e.remove(),t.length>70?20000:7000)}
let win=null;const shut=()=>{if(win)win.remove();win=null};
function open(title){shut();if(document.pointerLockElement)document.exitPointerLock();win=el('div','',document.body,'position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(8,8,5,.82)');win.id='netwin';
 const c=el('div','',win,'width:min(400px,92vw);max-height:92vh;overflow:auto;padding:18px 20px;background:#1d1c13;color:#e8e2cc;border:1px solid #8a8258;font:16px/1.45 '+FONT);el('div',title,c,'font:700 24px '+FONT+';margin-bottom:6px');return c}
function tell(title,why,again){const c=open(title);el('div',why,c);if(again)btn(c,'Try again',again,GO);btn(c,again?'Back to the menu':'OK',()=>{shut();ui()},again?DULL:GO)}
const WARN='Heads up: this is a direct connection. Anyone you play with may be able to see your internet (IP) address, so only play with people you know. If you\'re OK with that, click OK.';
const warnIn=(p,t)=>{el('div',t,p,'margin:10px 0;padding:6px 10px;border-left:3px solid #e0a83a;color:#f3dfae;font-size:14px').className='netwarn'};
try{N.name=cleanName(localStorage.getItem('ahname'))}catch(e){}
function nameIn(p){el('div','Your name, shown to your friends',p,'margin-top:10px;font-size:14px');const i=el('input','',p,FIELD);i.maxLength=16;i.placeholder='Your name';i.className='netname';i.value=N.name==='Player'?'':N.name;i.addEventListener('input',()=>{N.name=cleanName(i.value);try{localStorage.setItem('ahname',N.name)}catch(e){}})}
// nothing connects, not even to the invite service, before this is answered. Asked every time
function agree(title,go,no,noText,again){const c=open(title);nameIn(c);warnIn(c,WARN);btn(c,'OK',()=>{shut();current(go,again)},GO);btn(c,noText||'Cancel',()=>{shut();if(no)no();ui()})}
// joining fills the screen until you are really in, or says plainly that you are not
function enter(code){if(N.mode)N.leave();const c=open('Joining your friend'),line=el('div','Reaching your friend...',c);btn(c,'Cancel',()=>{N.gaveUp=true;const m=N.inMap;N.leave();if(m&&A.isRunning())A.toLobby();shut();ui()});N.gaveUp=false;const tm=setInterval(()=>{line.textContent=N.stat||''},200);
 N.join(code).catch(e=>{if(!e.again||N.gaveUp)throw e;N.stat='That did not connect. Trying once more...';return new Promise(f=>setTimeout(f,1500)).then(()=>{if(N.gaveUp)throw e;return N.join(code)})}).then(()=>{shut();note(N.phase==='lobby'?'You are in the lobby':'You are in '+hostName()+'\'s match')},e=>{if(!N.gaveUp){if(e.differ)friendDiffers(code);else tell('You are not in the match',e.message,()=>enter(code))}}).finally(()=>{clearInterval(tm);ui()})}
const hostName=()=>{const h=N.who&&N.who.get(0);return h&&h.name!=='Player'?h.name:'your friend'};
const linked=()=>{const m=/#join=([A-Za-z0-9]{8})(?![A-Za-z0-9])/.exec(location.hash);return m?m[1].toUpperCase():null};
// a copy of the page from before an update can't play with a new one: say so before anyone connects
// The page itself (build-trial.py) knows its version and reloads at most once by itself. AH_FRESH is missing in local tests: then nothing is checked
const FR=()=>window.AH_FRESH||{check:async()=>null,auto:()=>false,again:()=>null,reload:()=>location.reload()},codeOf=c=>String(c||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
function update(title,why,again,no){const c=open(title);el('div',why,c);btn(c,'Update now',()=>FR().reload(again),GO);btn(c,no||'Not now',()=>{shut();ui()})}
const current=(f,again)=>FR().check().then(old=>{if(!old)return f();if(FR().auto(again)){open('Getting the newest version...');return}
 const run=A.isRunning(),kept=run&&A.saveMatch&&A.saveMatch();update('There is a newer version','You have an old version of the game, and old and new ones can\'t play together.'+(kept?' Your match is saved: you can pick it up again after the update.':''),run?null:again,run?'Keep playing':'Not now')});
// the friend's side of a mismatch: say who has the old game
function friendDiffers(code){FR().check().then(old=>{if(old===null)update('You are not in the match','One of you has an older version of the game. Update, and ask your friend to update too.',code);
 else if(old)update('You have an older version','Your friend has a newer version of the game. Update, then you go straight back to their invite.',code);
 else tell('Your friend has an older version','You have the newest one. Ask your friend to reload the page and send you a new code.')})}
// the host's side. In a running match only the note at the side of the screen, never a window
function hostDiffers(name){FR().check().then(old=>{if(!old)return;if(A.isRunning()||N.phase==='play')return note('You have an older version of the game than '+name+'. Reload the page after this match.','bad');
 update('You have an older version',name+' has a newer version of the game. Update, then host again and send a new code. The lobby closes.','host')})}
// opened from a friend's link: joining is the only big choice, so nobody starts a solo match by mistake
function invited(){const code=linked();if(!code||N.mode||A.isRunning()||!N.url)return;noOffer();const drop=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}};agree('A friend invited you to a match',()=>enter(code),drop,'No thanks, open the game instead')}
addEventListener('hashchange',invited);setTimeout(()=>{if(linked())return invited();if(FR().again()==='host'&&N.url&&!N.mode&&!A.isRunning())hostAsk()},0);
// ---- sound: a computer that is busy (hosting, or another heavy program) gets a longer audio buffer, so short stalls are not heard. 60 ms is too short to notice ----
for(const k of['AudioContext','webkitAudioContext']){const C=window[k];if(C&&!C._net){const W=class extends C{constructor(o){super({latencyHint:0.06,...o})}};W._net=true;try{window[k]=W}catch(e){}}}
// what the player hears as a cut: the audio clock falls behind the real one (gap), the game rebuilds its sound (restart), or the page itself stands still (stall)
const snd={gaps:0,stalls:0,c:null,a:0,t:0,last:now()};N.snd=snd;
setInterval(()=>{const c=window.SFX&&SFX.ctx,t=now(),late=t-snd.last;snd.last=t;if(late>0.45&&!document.hidden)snd.stalls++;if(!c||c.state!=='running'||document.hidden){snd.c=null;return}
 const st=c.playbackStats||c.playoutStats,n=st&&(st.underrunEvents??st.fallbackFramesEvents);if(Number.isFinite(n)){snd.gaps=n;return}
 if(snd.c!==c){snd.c=c;snd.a=c.currentTime;snd.t=t;return}const d=(t-snd.t)-(c.currentTime-snd.a);if(d>0.12){snd.gaps++;snd.a=c.currentTime;snd.t=t}else if(d<0){snd.a=c.currentTime;snd.t=t}},250);
N.sound=()=>{const h=window.SFX&&SFX.health;return h?'Sound: '+(h.state==='running'?'on':h.state||'off')+' · restarts '+h.rebuilds+' · gaps '+snd.gaps+' · page stalls '+snd.stalls:''};
// ---- the panel: at the bottom left of the menu, under the minimap in a match ----
let box=null,list=null,listKey='';const SPOT={menu:'left:12px;bottom:12px;max-width:260px',match:'right:12px;top:50%;transform:translateY(-50%);max-width:260px'};
const PKEY='KeyU';let shownBox=false;
const place=k=>{box.style.cssText='position:fixed;z-index:23;background:rgba(24,24,18,.95);color:#e8e2cc;font:15px/1.4 '+FONT+';padding:10px 12px;border:1px solid #6b6545;'+SPOT[k]};
const hostAsk=()=>agree('Host a match',()=>{ui('Getting a code...');N.host().catch(e=>{tell('That did not work',e.message);ui()})},null,null,'host');
function ui(msg){if(!box){box=el('div');box.id='netbox';document.body.appendChild(box)}place(A.isRunning()?'match':'menu');box.textContent='';list=null;listKey='';if(!N.url||(A.isRunning()?!shownBox:N.phase==='lobby')){box.style.display='none';return}
 const err=e=>{tell('That did not work',e.message);ui()};
 if(N.mode==='host'){el('div',N.code?'Your friends type this code:':'The old code has expired. Friends in the match stay.',box);
  if(N.code){el('div',N.code.slice(0,4)+' '+N.code.slice(4),box,'font:bold 22px monospace;letter-spacing:2px');warnIn(box,'Send it only to people you know: they can see your internet (IP) address.');btn(box,'Copy link',()=>navigator.clipboard.writeText(location.href.split('#')[0]+'#join='+N.code).then(()=>ui('Link copied.'),()=>ui('Could not copy. Send the code instead.')))}
  else btn(box,'Get a new code',()=>{ui('Getting a code...');N.recode().then(()=>ui(),err)},GO);
  list=el('div','',box);fill()}
 else if(N.mode==='guest'){if(N.up){list=el('div','',box);fill()}else el('div','Joining...',box)}
 else{el('b','Want to play with a friend?',box);if(A.isRunning())el('div','You are playing alone.',box);
  if(A.isRunning())btn(box,'Invite friends to this match',()=>agree('Invite friends',()=>{ui('Getting a code...');N.host().catch(err)}));
  else{btn(box,'Host a match',hostAsk);
   const i=el('input','',box,FIELD);i.maxLength=9;i.placeholder='Code from a friend';i.className='netcode';i.value=linked()||'';btn(box,'Join',()=>{const c=i.value;agree('Join a friend',()=>enter(c),null,null,codeOf(c))})}}
 if(A.VOICE&&N.mode&&(N.mode==='host'||N.up))A.VOICE.box(box);
 if(A.isRunning())el('div','U hides this. Friends can join while you play.',box,'margin-top:8px;font-size:13px;color:#b5ad8f');if(msg)el('div',msg,box)}
addEventListener('keydown',e=>{if(e.code!==PKEY||e.repeat||e.ctrlKey||e.metaKey||!A.isRunning()||/INPUT|TEXTAREA/.test((e.target||{}).tagName||''))return;shownBox=!shownBox;if(shownBox&&document.pointerLockElement)document.exitPointerLock();ui()});
// the key list on screen gets a line for it
function guideRow(){const g=document.getElementById('guide');if(!g||!g.children.length||g.querySelector('.netkey'))return;const ck=N.mode&&A.chatKey&&A.chatKey(),vk=ck&&A.VOICE&&A.voiceKey().replace(' (left of 1)',''),b=el('b',ck?'U · '+ck+(vk?' · '+vk:''):'U',g);b.className='netkey';el('span',ck?'Players · Chat'+(vk?' · Talk':''):'Players',g)}
// who is in the match and how good each line is
function outRows(w){for(const[dev,n]of N.outs||[]){const r=el('div','',w,'margin:3px 0;color:#b5ad8f');el('span',n+' (removed)',r);const b=el('button','let back in',r,'margin-left:8px;font-size:12px');b.addEventListener('click',()=>N.letIn(dev))}}
function fill(){if(!list)return;const t=now(),L=[];
 if(N.mode==='host'){L.push([-1,N.name==='Player'?'You':N.name+' (you)','host','#9fd08a']);for(const p of N.peers){const gap=t-p.seen;L.push([p.id,p.name,!p.hi?'connecting':p.wait?'picking a side':!p.ready?'loading the map':gap>2?'not answering, '+Math.round(gap)+' s':'connected'+(p.team===A.playerTeam?'':' · other side')+(p.via?' · through the server':p.rtt?' · '+p.rtt+' ms':''),!p.ready?'#e8c860':gap>2?'#e07a6a':'#9fd08a'])}}
 else if(N.up){const gap=t-N.heard;L.push([-1,N.name==='Player'?'You':N.name+' (you)',gap>2?'connection lost, '+Math.round(gap)+' s':'connected'+(N.rtt?' · '+N.rtt+' ms':''),gap>2?'#e07a6a':'#9fd08a']);for(const[id,q]of N.who)L.push([-1,id===0&&q.name==='Player'?'Your friend':q.name,(id===0?'host':'in the match')+(A.player&&bodyOf(id,q)&&bodyOf(id,q).team!==A.player.team?' · other side':''),'#9fd08a',id])}
 const key=JSON.stringify([L,N.sound(),N.mode==='host'?N.outs:0]);if(key===listKey)return;listKey=key;list.textContent='';if(N.sound())el('div',N.sound(),list,'font-size:13px;color:#b5ad8f');el('b','In this match: '+L.length+' of '+N.max,list,'display:block;margin-top:8px');
 for(const[id,n,st,c,vid]of L){const r=el('div','',list,'margin:3px 0');el('span','● ',r,'color:'+c);el('span',n,r,'font-weight:700');el('span',' '+st,r,'color:'+c+';font-size:13px');if(A.VOICE)A.VOICE.tag(r,vid===undefined?id:vid);if(id>=0){const b=el('button','remove',r,'margin-left:8px;font-size:12px');b.addEventListener('click',()=>N.kick(id))}}
 if(N.mode==='host')outRows(list);
 if(N.mode==='host'&&!N.peers.length)el('div','Nobody has joined yet.',list,'color:#e8c860')}
let ago=0;const ping=(pc,o)=>pc.getStats().then(S=>S.forEach(x=>{if(x.type==='candidate-pair'&&x.state==='succeeded'&&x.currentRoundTripTime>0&&(x.nominated||x.selected))o.rtt=Math.round(x.currentRoundTripTime*1000)})).catch(()=>{});
let shown=null,quietNote=false;setInterval(()=>{const s=A.isRunning()+'|'+N.mode+'|'+(A.isRunning()?'':A.sel.map);if(s!==shown){shown=s;ui()}else fill();guideRow();lobbyTick();
 if(ago%3===0)for(const p of N.peers)if(p.bad>0)p.bad--; // a stray bad message is forgiven in time
 if(++ago%3===0){if(N.mode==='host')for(const p of N.peers)ping(p.pc,p);else if(N.phase)ping(N.pc,N)}
 if(N.up||(N.mode==='guest'&&N.phase==='lobby')){const gap=now()-N.heard;if(gap>(N.up?20:45))lost('The host\'s game stopped answering.');else if(gap>(N.up?2.5:8)&&!quietNote){quietNote=true;note('No answer from the host. Waiting...','bad')}else if(gap<1&&quietNote){quietNote=false;note('Connected again')}}else quietNote=false},1000);
// ---- a green arrow over friends, dots on the maps, and a name plate for any real player you look at in the open ----
let cam=null,layer=null;const tags=[],_v=new T.Vector3();
const grabCam=()=>{const R=A.renderer;if(!R||R._net)return;R._net=true;const f=R.render;R.render=function(sc,c){if(sc===A.scene&&c&&c.isPerspectiveCamera)cam=c;return f.apply(this,arguments)}};
const bodyOf=(id,q)=>A.tanks[q.i]||N.fg.get(id)||(N.gh.get(id)||{}).s;
const solid=t=>!t.foot||t.fly,topOf=t=>t.fly?2.7:t.foot?t.eye+0.15:t.v.dim.H+((t.v.tur&&t.v.tur.h)||0); // a helicopter's place is its middle, everything else stands on it
// everyone real who is alive, except you: [name, tank or soldier, on your side]
N.players=()=>{const L=[],p=A.player;if(!p)return L;if(N.mode==='host')for(const q of N.peers){const t=q.ready&&(q.man||A.tanks[q.idx]);if(t&&t.net===q)L.push([q.name,t])}if(N.mode==='guest'&&N.up)for(const[id,q]of N.who){const t=bodyOf(id,q);if(t&&t!==p)L.push([id===0&&q.name==='Player'?'Host':q.name,t])}return L.filter(([,t])=>t.alive||t.down&&!t.fly).map(([n,t])=>[n,t,t.team===p.team])};
N.friends=()=>N.players().filter(q=>q[2]);
// can the eye see that point? Ground, buildings, smoke, trees and other tanks all hide it
const _e=new T.Vector3(),_w=new T.Vector3();
function seesPoint(a,b,t){if(!(A.footClear||A.los)(...(A.footClear?[a.x,a.y,a.z,b.x,b.y,b.z]:[a,b])))return false;const L=a.distanceTo(b);_w.copy(b).sub(a).divideScalar(L||1);
 for(const o of A.tanks)if(o!==t&&o!==A.player&&o.mesh&&A.tankRay(o,a.x,a.y,a.z,_w.x,_w.y,_w.z,L-0.5))return false;
 for(let r=3;r<L-1;r+=3){const x=a.x+_w.x*r,z=a.z+_w.z*r,y=a.y+_w.y*r;for(const i of A.vegNear(A.tb,x,z)){const q=A.trees[i];if(q.down)continue;const k=(q.x-x)*_w.x+(q.z-z)*_w.z;if(Math.abs(k)>2)continue;const h=y-A.H(q.x,q.z),d=Math.hypot(q.x-x-_w.x*k,q.z-z-_w.z*k);if(h<8*q.s&&d<(h<1.8*q.s?0.45:1.7)*q.s)return false}for(const i of A.vegNear(A.bb,x,z)){const q=A.bushes[i];if(q.flat)continue;const k=(q.x-x)*_w.x+(q.z-z)*_w.z;if(Math.abs(k)<=2&&y-A.H(q.x,q.z)<1.6*q.s&&Math.hypot(q.x-x-_w.x*k,q.z-z-_w.z*k)<q.s)return false}}return true}
const inOpen=t=>{const c=t._see||(t._see={});if(now()-(c.at||0)<0.1)return c.v;c.at=now();const h=t.fly?1:t.foot?t.eye:topOf(t),far=solid(t)?1500:350,dark=A.night&&A.night()&&!(A.nv&&A.nv.on)?90:far;if(cam.position.distanceTo(t.pos)>Math.min(far,dark))return c.v=false;_e.copy(t.pos);_e.y+=h*0.9;let v=seesPoint(cam.position,_e,t);if(!v){_e.y=t.pos.y+(t.fly?-0.8:h*0.5);v=seesPoint(cam.position,_e,t)}return c.v=v};
// Friends carry a green arrow (not in the gun sight or binoculars) and a dot on the maps. Enemy players carry nothing.
// The plate with the name comes up only while you look at a player with nothing in between, and never over the aiming point
const plate=p=>{const n=el('div','',p,'position:absolute;left:0;top:0;display:flex;align-items:center;gap:7px;padding:3px 10px 3px 8px;white-space:nowrap;border-radius:4px;background:rgba(12,14,10,.86);border:2px solid #3fdc4a;font:700 17px '+FONT+';color:#fff');n.className='netname1';el('span','PLAYER',n,'font-size:11px;letter-spacing:1px;padding:1px 5px;border-radius:2px;color:#10120c;background:#3fdc4a');el('span','',n);return n};
function drawTags(){requestAnimationFrame(drawTags);grabCam();const on=N.phase==='play'&&A.isRunning()&&cam&&!win?N.players():[];if(!layer){if(!on.length)return;layer=el('div','',document.body,'position:fixed;inset:0;z-index:11;pointer-events:none;overflow:hidden');layer.id='nettags'}
 const cl=document.body.classList,sight=cl.contains('sight')||cl.contains('binos'),W=innerWidth,H=innerHeight,maps=['mini','mapcv'].map(id=>{const c=document.getElementById(id),r=c&&c.getBoundingClientRect();return r&&r.width>10&&r.height>10?r:null});if(maps[1])maps[0]=null;layer.style.zIndex=maps[1]?13:11;
 while(tags.length<on.length){const n=el('div','',layer,'position:absolute;left:0;top:0;width:0;height:0;border:8px solid transparent;border-top:11px solid #3fdc4a;border-bottom:0;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000)');n.className='nettag';
  const d=el('div','',layer,'position:absolute;left:0;top:0;width:9px;height:9px;border-radius:50%;background:#3fdc4a;border:1px solid #031');tags.push({n,d,p:plate(layer)})}
 tags.forEach((g,i)=>{const o=on[i];g.n.style.display=g.d.style.display=g.p.style.display='none';if(!o)return;const[name,t,own]=o;
  if(!maps[1]&&A.player.alive){const top=topOf(t),tall=2*Math.tan(cam.fov*Math.PI/360);_v.set(t.pos.x,t.pos.y+(t.fly?0:top/2),t.pos.z);const dist=_v.distanceTo(cam.position)||1;_v.project(cam);const front=_v.z<1,mx=_v.x*W/2,my=_v.y*H/2,size=(!solid(t)?(t.car||t._car?3:1.8):t.v.dim.L||6)/dist*H/tall;
   _v.set(t.pos.x,t.pos.y+top+(solid(t)?1.6:0.5),t.pos.z).project(cam);const x=(_v.x+1)/2*W,y=(1-_v.y)/2*H;
   if(own&&!sight&&front&&Math.abs(_v.x)<1.05&&Math.abs(_v.y)<1.05){g.n.style.display='';g.n.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`}
   if(front&&Math.hypot(mx,my)<Math.max(H*0.06,size*0.75)&&inOpen(t)){if(g.name!==name)g.p.lastChild.textContent=g.name=name;const c=own?'#3fdc4a':'#ff5a45';if(g.c!==c)g.p.style.borderColor=g.p.firstChild.style.background=g.c=c;g.p.style.display='flex';const Y=Math.max(40,Math.min(y-(own&&!sight?14:2),H/2-(sight?H*0.1:26))); // always clear of the crosshair
    g.p.style.transform=`translate(${Math.max(80,Math.min(W-80,x)).toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`}}
  const r=own&&(maps[1]||maps[0]);if(r){const S=Math.min(r.width,r.height),k=S/A.SIZE,x=r.left+(r.width-S)/2+(t.pos.x+A.HALF)*k,y=r.top+(r.height-S)/2+(t.pos.z+A.HALF)*k;g.d.style.display='';g.d.style.transform=`translate(${(x-5.5).toFixed(1)}px,${(y-5.5).toFixed(1)}px)`}})}
// ---- everyone's own paint job: sent as a row of small numbers, checked, and put on their tank on every screen. Only looks ----
const MARKS=['none','star','starb','circle','cross','both','flash'],PCOL=['white','black','red','yellow','blue'],SIGNS=['','tri','sq','cir'];
N.paint=new Map();
const schemes=()=>Object.keys(A.custom.schemes),paintRow=k=>{const s=A.custom.get(k);return[schemes().indexOf(s.scheme),Math.round(s.cov*100),Math.round(s.wear*100),s.seed,Math.max(0,MARKS.indexOf(s.mark)),Math.max(0,PCOL.indexOf(s.numCol)),s.num?+s.num:-1,s.num.length,s.cs?1:0,A.custom.decos.reduce((n,d,i)=>n|(s.deco[d[0]]?1<<i:0),0),Math.max(0,SIGNS.indexOf(s.sign)),Math.max(0,PCOL.indexOf(s.signCol))]};
const PMAX=()=>[schemes().length-1,100,100,9999,MARKS.length-1,3,999,3,1,(1<<A.custom.decos.length)-1,SIGNS.length-1,PCOL.length-1];
// {k: the tank it is for, v: the row}, or null for rubbish. k '' = no paint of their own on what they drive now
// m: the soldier's outfit (skins.js), sent along whatever he drives
function paintOk(m){const x=tankOk(m);if(x&&m.m!==undefined){if(!A.SKINS||!A.SKINS.rowOk(m.m))return null;x.m=m.m.slice()}return x}
function menLooks(){if(!A.SKINS)return;for(const[x,s,g]of N.mode==='host'?N.peers.map(q=>[q.paint,q.man,q.g]):[...N.gh].map(([id,g])=>[N.paint.get(id),g.s,g.g])){if(!x||!x.m||!s||s.fly)continue;const j=x.m+s.team;if(s._lk!==j){s._lk=j;s.look=A.SKINS.unrow(x.m,s.team)}if(g&&g._lk!==j){g._lk=j;g.look=s.look;if(g.mesh){A.scene.remove(g.mesh);g.mesh=null;g.legs=null}}}}
function tankOk(m){if(m.k==='')return{k:'',v:[]};if(isHeli(m.k)){const K=Object.keys(A.HELI.SKINS),v=m.v;return Array.isArray(v)&&v.length===2&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<K.length&&typeof v[1]==='string'&&v[1].length<=14&&A.HELI.clean({skin:'green',name:v[1]}).name===v[1]?{k:m.k,v:v.slice()}:null}const M=PMAX(),v=m.v;if(typeof m.k!=='string'||!Object.prototype.hasOwnProperty.call(window.VEH,m.k)||!Array.isArray(v)||v.length!==M.length||v.some((x,i)=>!Number.isInteger(x)||x<(i===6?-1:0)||x>M[i]))return null;return{k:m.k,v:v.slice()}}
const paintLook=v=>{const deco={};A.custom.decos.forEach((d,i)=>{if(v[9]&1<<i)deco[d[0]]=1});return{auto:0,scheme:schemes()[v[0]],cov:v[1]/100,wear:v[2]/100,seed:v[3],mark:MARKS[v[4]],numCol:PCOL[v[5]],num:v[6]<0?'':String(v[6]).padStart(v[7],'0'),cs:v[8],deco,sign:SIGNS[v[10]],signCol:PCOL[v[11]]}};
let paintSent='';const heliRow=k=>{const l=A.HELI.get(k);return[Object.keys(A.HELI.SKINS).indexOf(l.skin),l.name]};
function paintTick(){if(!N.mode){paintSent='';if(N.paint.size)N.paint.clear();return}if(!A.custom||!A.custom.applyLook||N.phase!=='play'||!A.isRunning()||N.mode==='guest'&&!N.up){paintSent='';return}
 const p=A.player,k=p&&p.fly&&p.alive?p.gunKind:p&&!p.foot&&p.alive&&!p.kept?p.key:'',me=p&&(!p.foot||p.fly)&&!p.alive?null:{k,v:isHeli(k)?heliRow(k):k?paintRow(k):[]}; // a tank taken over from the AI keeps the look it had
 const all=N.mode==='host'?[[0,me],...N.peers.map(q=>[q.id,q.paint])]:null;
 if(me&&A.SKINS)me.m=A.SKINS.row(p.team);
 if(me){const s=JSON.stringify(me);if(all){N.mine=me}else if(s!==paintSent){paintSent=s;put(N.r,JSON.stringify({t:'paint',...me}))}}
 if(all){all[0][1]=N.mine;for(const q of N.peers){if(!q.ready){q.told={};continue}q.told=q.told||{};for(const[id,x]of all)if(x&&id!==q.id){const s=JSON.stringify(x);if(q.told[id]!==s){q.told[id]=s;reply(q,{t:'paint',id,...x})}}}}
 const who=N.mode==='host'?N.peers.filter(q=>q.ready&&!q.man).map(q=>[q.paint,A.tanks[q.idx]]):[...N.who].map(([id,q])=>[N.paint.get(id),A.tanks[q.i]]);
 for(const[x,f]of N.mode==='host'?N.peers.map(q=>[q.paint,q.ready&&q.man]):[...N.fg].map(([id,f])=>[N.paint.get(id),f])){if(!x||!flyBody(f)||!f.alive||x.k!==f.gunKind)continue;const h=f.h,s=JSON.stringify(x.v)+!!h.m;if(h._pl===s||h.wreck)continue;h._pl=s;h.look={skin:Object.keys(A.HELI.SKINS)[x.v[0]],name:x.v[1]};if(h.m)h.m.paint(h.look)}
 menLooks();
 for(const[x,t]of who){if(!x||!t||t===A.player||t.foot||!t.mesh||!t.alive||x.k!==t.key)continue;const s=t.gen+JSON.stringify(x.v);if(t._pnt===s)continue;t._pnt=s;t.look=paintLook(x.v);A.custom.applyLook(t.mesh,t.key,t.look,{tu:t.tu,gp:t.gp});if(A.shadows)t.mesh.traverse(o=>{if(o.isMesh&&o!==t.marker)o.castShadow=o.receiveShadow=true})}}
setInterval(paintTick,700);
// ---- the lobby: before the first round and after each one ----
let lob=null,lobKey='',lobAt=0;
const lobbyHide=()=>{if(lob)lob.remove();lob=null;lobAt=0};
function lobbySoon(){lobbyHide();if(A.ended)endNames(true);else if(A.isRunning())lobAt=now()+0.3;else lobbyShow()} // the report and its pictures stay until the player goes on, or the host starts the next round
function endNames(on){const b=document.getElementById('again'),m=document.getElementById('endMenu');if(b)b.textContent=on?'TO THE LOBBY':'PLAY AGAIN';if(m)m.style.display=on?'none':''}
for(const id of['again','endMenu']){const b=document.getElementById(id);if(b)b.addEventListener('click',e=>{if(N.phase!=='lobby')return;e.stopImmediatePropagation();e.preventDefault();lobbyShow()},true)}
function lobbyShow(){if(N.phase!=='lobby')return;lobAt=0;if(A.isRunning()||A.ended){lobby0.call(A);A.ended=null}if(document.pointerLockElement)document.exitPointerLock();if(!lob){lob=el('div','',document.body,'position:fixed;inset:0;z-index:24;overflow:auto;background:rgba(14,14,9,.96);color:#e8e2cc;font:16px/1.4 '+FONT);lob.id='netlobby'}lobKey='';ui();lobbyFill()}
const sideName=(map,team)=>{const e=A.mapEntry(map)||{};if(e.era==='vn')return team==='GER'?'North Vietnamese':e.allies==='AUS'?'Australians':'Americans';if(A.axisOf&&A.axisOf(map)==='JPN')return team==='GER'?'Japanese':'US Marines';return team==='GER'?'Germans':e.allies==='UK'?'British':e.allies==='SOV'?'Soviets':'Americans'};
const freeTanks=(map,team,paid)=>{const e=A.mapEntry(map)||{},al=e.allies||'US';return Object.keys(window.VEH).filter(k=>{const v=window.VEH[k];return v.team===team&&(v.era||'ww2')===(e.era||'ww2')&&!v.apc&&(team!=='US'||(v.nat||'US')===al)&&((e.era||'ww2')!=='ww2'||!window.vehFits||window.vehFits(k,A.axisOf&&A.axisOf(map)))&&!window.vehCost(k)===!paid})};
const heliName=k=>A.HELI&&A.HELI.TYPES[k]?A.HELI.TYPES[k].name:k==='huey'?'Huey':'Cobra';
let menDrag=false;for(const e of['pointerup','pointercancel','blur'])addEventListener(e,()=>{if(menDrag){menDrag=false;setTimeout(()=>lobbyFill(),0)}});
function lobbyFill(){if(!lob||N.phase!=='lobby'||menDrag)return;const host=N.mode==='host',map=host?A.sel.map:N.room.map,team=host?A.sel.team:N.side,maps=window.MAP_LIST||[],T0=freeTanks(map,team);
 if(host&&!maps.some(m=>m.key===map)){A.sel.map=maps[0].key;setEra(A.sel.map);return lobbyFill()}if(T0.length&&!T0.includes(A.sel.veh)){A.sel.veh=['m4','m48'].find(k=>T0.includes(k))||T0[0];if(!host)tellPick()}
 const fits=k=>GUNK.includes(k)||heliOk(k,team,eraOf(map)),ft=host?(fits(A.sel.foot)?A.sel.foot:null):fits(N.foot)?N.foot:null,seats=host?[[0,cleanName(N.name),ft||A.sel.veh,team],...N.peers.map(p=>[p.id,p.hi?p.name:'A friend',p.hi?p.pick:null,p.side||null,p])]:N.seats,key=JSON.stringify([map,team,A.sel.veh,ft,hooked,N.code,N.room&&N.room.go,N.room&&N.room.on,host?[(N.outs||[]).length,wxSel(map),A.sel.tix,A.sel.mins,A.sel.bots,lobFoot(),!!(A.REAL&&A.REAL.on)]:[N.room.real,N.room.wx,N.room.men,N.room.tix,N.room.len,N.room.bots],seats.map(q=>q.slice(0,4))]);if(key===lobKey)return;lobKey=key;const top=lob.scrollTop;lob.textContent='';
 const c=el('div','',lob,'max-width:980px;margin:0 auto;padding:18px 16px 40px'),pick=(p,t,on,f)=>{const b=btn(p,t,f,'padding:8px 12px;margin:0 6px 6px 0;cursor:pointer;font:600 15px '+FONT+';border:1px solid '+(on?'#c9b36a':'#6b6545')+';background:'+(on?'#c9b36a':'#2a281c')+';color:'+(on?'#1a190f':'#e8e2cc'));b.className=on?'on':'';return b},head=t=>el('div',t,c,'font:700 18px '+FONT+';margin:14px 0 6px;color:#c9b36a');
 el('div',host?'Your lobby':'Lobby',c,'font:700 32px '+FONT);const hn=seats[0]&&seats[0][1]!=='Player'?seats[0][1]:'The host';
 if(host){const w=el('div','',c,'display:flex;flex-wrap:wrap;gap:12px;align-items:center');if(N.code){el('span','Code',w);el('span',N.code.slice(0,4)+' '+N.code.slice(4),w,'font:bold 26px monospace;letter-spacing:2px');const b=btn(w,'Copy link',()=>navigator.clipboard.writeText(location.href.split('#')[0]+'#join='+N.code).then(()=>{b.textContent='Link copied'},()=>{b.textContent='Send the code instead'}),'padding:8px 12px;cursor:pointer;background:#3a3828;color:#e8e2cc;border:1px solid #6b6545;font:600 15px '+FONT)}
   else btn(w,'Get a new code for more friends',e=>{e.target.disabled=true;N.recode().then(()=>lobbyFill(),x=>{note(x.message,'bad');lobKey='';lobbyFill()})},'padding:8px 12px;cursor:pointer;background:#3a3828;color:#e8e2cc;border:1px solid #6b6545;font:600 15px '+FONT);
  warnIn(c,'Send it only to people you know: they can see your internet (IP) address.')}
 head('Players: '+seats.length+' of '+N.max);const two=el('div','',c,'display:flex;flex-wrap:wrap;gap:12px');
 const line=(w,[id,n,k,tm,p])=>{const d=el('div','',w,'margin:3px 0');el('span','● ',d,'color:'+(tm===team?'#3fdc4a':tm?'#e07a6a':'#e8c860'));el('span',(n==='Player'?(id===0?'Host':'Player'):n)+(id===(host?0:N.myId)?' (you)':id===0?' (host)':''),d,'font-weight:700');el('span',k===null?' connecting':GUNK.includes(k)?'  on foot':heliOk(k,tm,eraOf(map))?'  '+heliName(k):k&&freeTanks(map,tm).includes(k)?'  '+window.VEH[k].name:'',d,'color:#b5ad8f');if(A.VOICE&&k!==null)A.VOICE.tag(d,id);if(p)btn(d,'remove',()=>N.kick(id),'margin-left:10px;font-size:12px')};
 for(const tm of SIDES){const w=el('div','',two,'flex:1 1 280px;border:1px solid '+(tm===team?'#c9b36a':'#6b6545')+';padding:10px 12px'),L=seats.filter(q=>q[3]===tm);w.className='netside';el('div',sideName(map,tm),w,'font:700 20px '+FONT);for(const q of L)line(w,q);if(!L.length)el('div','Only AI soldiers and tanks',w,'color:#b5ad8f');
  if(tm===team)el('div','You fight here. AI tanks and soldiers fill the rest.',w,'margin-top:8px;font-size:14px;color:#b5ad8f');else btn(w,'Fight for the '+sideName(map,tm),()=>N.setSide(tm),'margin-top:8px;padding:9px 14px;cursor:pointer;font:600 15px '+FONT+';background:#3a3828;color:#e8e2cc;border:1px solid #6b6545')}
 for(const q of seats)if(!q[3])line(c,q);if(host)outRows(c);if(A.VOICE)A.VOICE.box(c);
 if(host){for(const era of['ww2','vn']){head(era==='vn'?'Vietnam maps':'World War II maps');const m=el('div','',c);for(const e of maps)if((e.era||'ww2')===era)pick(m,e.name||e.key,e.key===map,()=>{A.sel.map=e.key;setEra(e.key);sync()})}
  head('Time of day and weather');{const w=el('div','',c),cur=wxSel(map);w.id='netwx';for(const[k,n]of[['','Random'],...wxList(map)])pick(w,n,k===cur,()=>{const o=A.sel.wx={...A.sel.wx};if(k)o[map]=k;else delete o[map];sync()})}
  if(A.crowd){head('Soldiers');const w=el('label','',c,'display:flex;flex-wrap:wrap;gap:12px;align-items:center'),i=el('input','',w,'flex:0 1 320px;height:32px;accent-color:#c9b36a'),t=el('span','',w),say=()=>{t.textContent=menNow()+' a side'};i.id='netmen';i.type='range';i.min=A.CROWD.min;i.max=menMax();i.step=A.CROWD.step;i.value=menNow();i.setAttribute('aria-label','Soldiers a side');say();
   i.addEventListener('pointerdown',()=>{menDrag=true});i.addEventListener('input',()=>{A.crowd.set(+i.value);say()});i.addEventListener('change',()=>{if(A.saveSel)A.saveSel();tellAll(lobbyMsg())})}
  if(A.matchset){const S=A.matchset;head('Tickets a side');let w=el('div','',c);w.id='nettix';for(const[k,n]of S.names(eraOf(map),lobFoot()))pick(w,n,k===S.k(),()=>{S.setK(k);sync()});head('Tanks a side');w=el('div','',c);w.id='netbots';for(const n of S.bots)if(n<=S.botMax())pick(w,String(n),n===S.nb(),()=>{S.setNb(n);sync()});head('Time limit');w=el('div','',c);w.id='netlen';for(const n of S.mins)pick(w,n+' min',n===S.len(),()=>{S.setLen(n);sync()})}
  if(A.REAL){head('Tank damage');const w=el('div','',c);w.id='netreal';for(const[k,n]of[[false,'Arcade'],[true,'Realistic']])pick(w,n,k===A.REAL.on,()=>{A.REAL.set(k);sync()})}}
 else{head(hn+(N.room.on?' is already playing':N.room.go?' is starting the match':' is choosing the map'));el('div',((A.mapEntry(map)||{}).name||map),c,'font-size:20px;font-weight:700');const x=wxList(map).find(o=>o[0]===N.room.wx),w=el('div',(x?x[1]:'Random weather')+(N.room.men?', '+N.room.men+' soldiers a side':'')+(N.room.bots&&N.room.bots!==5?', '+N.room.bots+' tanks a side':'')+(N.room.tix?', '+N.room.tix+' tickets':'')+(N.room.len?', '+N.room.len+' minutes':'')+(N.room.real?', realistic tank damage':''),c,'color:#b5ad8f');w.id='netset'}
 head('Your place in the fight');{const v=el('div','',c),e=A.mapEntry(map)||{};const fe=e.era==='vn'?'vn':'ww2',fa=e.allies||'US',fx=A.axisOf?A.axisOf(map):A.axis;for(const g of GUNK){if(!gunFits(g,team,fe,fa,fx))continue;const ax=A.axis;if(A.axisOf)A.axis=A.axisOf(map);const G=hooked&&A.gunFor?A.gunFor(team,g,e.era==='vn'?'vn':'ww2',e.allies||'US'):null;A.axis=ax;pick(v,'On foot: '+(G?G.name:{mg:'machine gun',carbine:'M1 Carbine',bar:'BAR',smg:'submachine gun',sniper:'sniper rifle',cam:'camera'}[g]||'rifle'),!!ft&&!isHeli(ft)&&gunIs(ft,team,fe,fa,fx)===g,()=>{A.sel.footGun=g;if(host){A.sel.foot=g;sync()}else{N.foot=g;tellPick();lobbyFill()}})}
  if(heliOk('huey',team,eraOf(map))){const w=el('div','',c);for(const g of HELK)pick(w,'Fly: '+heliName(g),ft===g,()=>{if(host){A.sel.foot=g;sync()}else{N.foot=g;tellPick();lobbyFill()}});if(A.HELI&&A.HELI.menu)pick(w,'Helicopter paint',false,()=>{const r=el('div','',document.body,'position:fixed;inset:0;z-index:30;overflow:auto;background:#14140d');r.id='custroot2';const done=()=>{r.remove();lobKey='';lobbyFill()};A.HELI.menu(r,{type:isHeli(ft)?ft:'huey',onClose:done})})}}const v=el('div','',c);for(const k of T0)pick(v,window.VEH[k].name,!ft&&k===A.sel.veh,()=>{A.sel.veh=k;if(host)A.sel.foot=null;else N.foot=null;if(host)sync();else{tellPick();lobbyFill()}});el('div','On foot you can drive jeeps, climb into any tank of your side and, on the American side in Vietnam, fly the helicopters at the base. Bigger tanks cost points that you earn in battle, 1 for each kill or capture.'+(P=>P.length?' Here: '+P.map(k=>window.VEH[k].name+' '+window.vehCost(k)).join(', ')+'.':'')(freeTanks(map,team,true)),c,'font-size:14px;color:#b5ad8f');
 const f=el('div','',c,'margin-top:20px;display:flex;gap:10px;flex-wrap:wrap');if(host){const b=btn(f,'START THE MATCH',()=>N.start(),'padding:14px 28px;cursor:pointer;font:700 20px '+FONT+';background:#c9b36a;color:#1a190f;border:0');b.id='netstart'}else if(N.room.on){const b=btn(f,'JOIN THE MATCH',()=>{b.disabled=true;b.textContent='Joining...';put(N.r,'{"t":"go"}')},'padding:14px 28px;cursor:pointer;font:700 20px '+FONT+';background:#c9b36a;color:#1a190f;border:0');b.id='netgo'}else el('div',N.room.go?'Loading...':'Waiting for '+hn+' to start.',f,'padding:12px 0;font-size:18px');
 btn(f,host?'Close the lobby':'Leave',()=>{N.leave();A.toLobby()},'padding:14px 18px;cursor:pointer;background:#3a3828;color:#e8e2cc;border:1px solid #6b6545;font:600 16px '+FONT);lob.scrollTop=top}
// a player picks a side; a tank the new side does not have makes way for one it has (lobbyFill)
N.setSide=tm=>{if(!SIDES.includes(tm)||N.phase!=='lobby')return;if(N.mode==='host'){A.sel.team=tm;return sync()}N.side=tm;N.sideAt=now();const me=N.seats.find(q=>q[0]===N.myId);if(me)me[3]=tm;if(freeTanks(N.room.map,tm).includes(A.sel.veh))tellPick();lobbyFill()};
const tellPick=()=>put(N.r,JSON.stringify({t:'pick',key:N.foot||A.sel.veh,side:N.side}));
const sync=()=>{if(A.saveSel)A.saveSel();tellAll(lobbyMsg());lobbyFill()};
function lobbyTick(){if(lobAt&&now()>=lobAt)lobbyShow();if(ago%4===1){if(N.mode==='host'&&N.phase==='lobby')tellAll(lobbyMsg());else if(N.mode==='host')tellWaiting();else if(N.mode==='guest'&&N.phase==='lobby')put(N.r,'{"t":"here"}')}}
requestAnimationFrame(drawTags);
setInterval(()=>{const p=A.player;if(N.mode&&N.phase==='play'&&hooked&&A.FPK&&A.FPK.warm&&p&&!p.foot&&p.alive&&A.isRunning())A.FPK.warm(p.team,gunIs(GUNK.includes(A.sel.footGun)?A.sel.footGun:'rifle',p.team))},2000);
setInterval(()=>{if(N.phase==='lobby'&&!hooked&&!N.footTry){N.footTry=true;needFoot().then(()=>lobbyFill(),()=>{N.footTry=false})}},1500); // the soldiers' part of the game loads while everyone is still in the lobby
N.diag=()=>({mode:N.mode,delay:N.delay,view:N.view,stats:N.stats,snaps:N.snaps&&N.snaps.length});
})(window.AH);
