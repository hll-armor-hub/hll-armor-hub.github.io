// The landing ride and the parachute drop with friends (Kevin, 12-29 17:46Z: everything multiplayer). One boat or one plane for everyone on foot,
// tanks in their own craft at the same moment. The host writes down each ride once: where it goes and when it arrives, on the host's clock. Every page plays it
// from that note, so nobody waits for a slow player: who comes late steps in where the boat is by then, or gets the short ride. Loaded after chute.js; net.js calls it.
(function(A){'use strict';
const T=window.THREE,E=A.ENT,C=A.CHUTE;if(!T||!E||!C)return;
const N=()=>A.NET||{},host=()=>N().mode==='host'&&N().phase==='play',guest=()=>N().mode==='guest',hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,fin=(...a)=>a.every(Number.isFinite),r2=v=>Math.round(v*100)/100;
const G=A.TOG={late:3,LAND:140}; // with less than this many seconds left nobody steps in any more; how far from the planned spot a friend may come down
let hi=0,recs=[],seq=0,air=new Map(),decks=[],opened=false,T0=0,off=[],sent=0,mineAt=0,ack=0,wasRide=null;
G.reset=()=>{hi=0;recs=[];air=new Map();decks=[];opened=false;T0=0;off=[];ack=0;wasRide=null};
const now=()=>guest()?N().view||0:A.time;
// seconds to go <-> metres to go, the same braking curve as the boats themselves
const RUN={boat:()=>[8,E.boat.speed],quick:()=>[A.DDAY.brake,A.DDAY.ride],amtrac:()=>[14,9.2]};
const sOf=(k,t)=>{const[b,v]=RUN[k](),tb=2*b/v;return t<=0?0:t>tb?b+(t-tb)*v:b*(t/tb)*(t/tb)},tOf=(k,s)=>{const[b,v]=RUN[k]();return s>b?(s-b)/v+2*b/v:2*b/v*Math.sqrt(s/b)};
const SEAT=[[0,0],[-.85,.45],[.85,.45],[0,1.15],[-.8,1.4],[.8,1.4]]; // where you and your friends stand, metres from the first one
const friends=()=>N().peers||[],usFriends=()=>friends().filter(p=>(p.team||p.side)==='US');
G.us=()=>usFriends().length;G.humans=()=>Math.max(1,Math.min(6,usFriends().length+1));
const kind=()=>E.kind('US'),kitBoard=()=>kind()==='amtrac'?A.iwoBoard:A.ddKit&&A.ddKit.board;
const tell=e=>{if(host())N().ev.push(e)};
const note=q=>['en',q.n,q.k,q.q?1:0,r2(q.x),r2(q.z||0),r2(q.yaw||0),r2(q.T),q.S.map(s=>s.slice()),q.L||0,q.ai||0];
const post=q=>tell(note(q));
G.shared=r=>!!(r&&r.rec);
// somebody who isn't there: holds a boat or a plane this page's own player is not in
const nobody=(x,z,yaw)=>({foot:true,alive:true,dummy:1,team:'US',pos:new T.Vector3(x||0,0,z||0),vel:new T.Vector3(),yaw:yaw||0,pitch:0});
const add=q=>{recs.push(q);if(recs.length>24)recs=recs.filter(o=>o.r&&!over(o)||o===q);return q};
const over=q=>q.k==='chute'?now()>q.T+45:q.k==='tank'?now()>q.T+8:now()>q.T+20;
const clockOf=q=>()=>sOf(q.run,q.T-now());
function boatRide(q,p,seat){const t=q.T-now(),r=kitBoard()(p,Math.max(.02,sOf(q.run,t)),0,q.x);if(!r)return null;r.rec=q;r.clk=clockOf(q);const s=SEAT[seat%6]||SEAT[0];r.sx=s[0];r.sz=s[1];r.ent=true;if(p.dummy)r.grp=1;if(q.run==='amtrac')r.dir=-1;q.r=r;return r}
const own=()=>A.player;
// ---------- the host: the first ride of the match ----------
function open(){opened=true;const p=own(),k=kind(),us=usFriends();if(!host()||!k)return;const foot=p.foot&&!p.fly&&p.team==='US';
 if(k==='boat'||k==='amtrac'){const far=k==='boat'?E.boat.far:150;T0=A.time+tOf(k,far);let r=foot?p.ride:null;if(!r&&!us.length)return;
  const q=add({n:++seq,k:'boat',run:k,first:1,x:r?r.x:lane(0),T:r?A.time+tOf(k,r.s):T0,S:r?[[0,0,0]]:[]});T0=q.T;if(r){r.rec=q;r.clk=clockOf(q);q.r=r}else{r=boatRide(q,nobody());if(r)E.crew(r,12)}post(q)}
 else if(k==='chute'&&foot){if(p.ride&&p.ride.ch&&!p.ride.rec)plane0(p,false,p.ride)}
 else if(k==='chute'&&us.length){const h=A.M.hq.US,f=A.footFrontPoint?A.footFrontPoint('US'):A.M.points[1],yaw=Math.atan2(f.x-h[0],f.z-h[1]);const at=C.spot(h[0]+Math.sin(yaw)*30,h[1]+Math.cos(yaw)*30,40)||h;plane0(nobody(at[0],at[1],yaw),false)}}
const lane=i=>A.M.hq.US[0]+(kind()==='amtrac'?[-102,102,-119]:[9,-9,18,-18,27,-27])[i%(kind()==='amtrac'?3:6)];
// a plane on the host: p is you or nobody. Everything the others need to fly the same one is written down
function plane0(p,quick,r0){const x=r0?r0.T[0]:p.pos.x,z=r0?r0.T[1]:p.pos.z,yaw=r0?r0.yaw:p.yaw,men=quick?0:Math.max(1,Math.min(6,usFriends().length+(p.dummy?0:1))),r=r0||C.board(p,quick,{men});const q=add({n:++seq,k:'chute',q:quick,first:!quick,x,z,yaw,T:A.time+r.left,S:p.dummy?[]:[[0,0,0]],ai:men});if(!quick){q.L=[];for(let i=0;i<C.stick;i++){const t=C.near(r,i);q.L.push(Math.round(t[0]*10)/10,Math.round(t[1]*10)/10)}}
 hang(q,r,p.dummy?-1:0);post(q);return r}
function hang(q,r,seat){r.rec=q;r.sh=1;r.base=q.T-now();r.i=C.you+Math.max(0,seat);q.r=r;if(seat>=0&&!r.p.dummy)C.seatMe(r);if(seat>0&&!r.p.dummy){r.left=r.base+seat*.55;r.T=C.near(r,C.you+seat)}}
// called by chute.js when you jump in again, and by entrance.js for the short boat
G.plane=(p,quick)=>host()?plane0(p,quick):null;
G.quickBoat=r=>{if(!host()||r.rec)return;const q=add({n:++seq,k:'boat',run:'quick',x:r.x,q:1,T:A.time+tOf('quick',r.s),S:[[0,0,0]]});r.rec=q;r.clk=clockOf(q);q.r=r;post(q)};
// ---------- the host: a friend gets a body ----------
const EN=(q,seat)=>({en:1,c:{},ent:true,rec:q,seat,st:0,t:0});
const ready=()=>{for(const q of recs)if(!over(q))post(q)};
G.foot=function(p,s,at){if(!host()||!kind())return;const first=p.enF!==A.M;p.enF=A.M;if(first)ready();if(s.team!=='US')return;if(at>=0)return;const k=kind();
 const q=first&&recs.find(q=>q.first&&(q.k==='boat'||q.k==='chute')&&q.T-A.time>G.late);
 if(q){let n=0;while(q.S.some(o=>o[1]===n))n++;if(n<6){seat(q,p,s,n);post(q);return}}
 quick(p,s)};
function seat(q,p,s,n){q.S=q.S.filter(o=>o[0]!==p.id);q.S.push([p.id,n,s.gen]);if(s.entry&&A.ENTRY)A.ENTRY.stopPlayer(s);s.from=null;s.ride=EN(q,n);s.sqOn=true;s.oobIn=false;s.vel.set(0,0,0);air.delete(p.id);for(const o of A.inf)if(o.sq===s)o.sq=null}
function quick(p,s){const k=kind();if(k==='amtrac')return;
 if(k==='boat'){if(!A.ddBeach||!A.ddBeach())return;const q=add({n:++seq,k:'boat',run:'quick',q:1,x:lane(1+seq),T:A.time+tOf('quick',E.again),S:[]});seat(q,p,s,0);const r=boatRide(q,nobody());if(r)E.crew(r,9);post(q)}
 else{const x=s.pos.x,z=s.pos.z,q=add({n:++seq,k:'chute',q:1,x,z,yaw:s.yaw,T:A.time+C.again.ride,S:[]});seat(q,p,s,0);const r=C.board(nobody(x,z,s.yaw),true,{men:0});hang(q,r,-1);post(q)}}
// a friend's first tank comes in with the first wave
G.tank=function(p,t,first){if(!host()||!kind())return;const f1=p.enF!==A.M;p.enF=A.M;if(f1)ready();if(t.team!=='US'||kind()==='chute')return;const left=T0-A.time;if(!first||left<G.late)return;const k=kind();
 let r=t.ride;if(!r)r=kitBoard()(t,sOf(k,left),0,A.M.hq.US[0]+[51,-51,85,-85,119,-119][p.id%6]);if(!r)return;const q=add({n:++seq,k:'tank',run:k,x:r.x,T:T0,S:[[p.id,0,t.gen]],first:1});tankRide(q,r,t)};
function tankRide(q,r,t){r.clk=clockOf(q);r.rec=q;r.ent=true;r.lz=null;r.s=r.clk();q.r=r;const f=k1(q)==='amtrac'?-1:1;t.pos.x=r.x;t.pos.z=r.z1-f*r.s+f*.6;post(q)}
const k1=q=>q.run;
// ---------- the host: what a friend says about his own ride ----------
G.asked=function(p,m){const s=p.man;
 if(m.k==='s'){if(s&&s.ride&&s.ride.en&&!s.ride.rec.q&&s.ride.st===0){const q=s.ride.rec;q.S=q.S.filter(o=>o[0]!==p.id);post(q);if(kind()==='amtrac'){s.ride=null;s.sqOn=false;const z=q.r?q.r.z1-9:s.pos.z;put(s,q.x+6,z);tell(['eh',p.id,9,r2(q.x+6),0,r2(z)])}else{if(q.k==='chute')s.pos.set(q.x,A.H(q.x,q.z),q.z),s.yaw=q.yaw;quick(p,s)}return}
  const t=p.idx!=null&&A.tanks[p.idx],r=t&&t.net===p&&t.ride;if(r&&r.rec&&r.st===0&&r.s>E.skipTo){const q=add({n:++seq,k:'tank',run:r.rec.run,q:1,x:r.x,T:A.time+tOf(r.rec.run,E.skipTo),S:[[p.id,0,t.gen]]});tankRide(q,r,t)}return}
 if(m.k!=='p'||!s||!s.ride||!s.ride.en||s.ride.rec.k!=='chute'||m.n!==s.ride.rec.n||!fin(m.x,m.y,m.z))return;const q=s.ride.rec,x=cl(m.x,-A.HALF+20,A.HALF-20),z=cl(m.z,-A.HALF+20,A.HALF-20);
 if(now()<q.T-1.5)return; // nobody jumps before the light is green
 if(m.s===9)return down(p,s,x,z);const h=cl(m.y,A.H(x,z),260);heard(p.id,m.s===2?2:1,x,h,z);s.ride.st=1;tell(['eh',p.id,m.s===2?2:1,r2(x),r2(h),r2(z)])};
function down(p,s,x,z){const q=s.ride.rec;if(hyp(x-q.x,z-q.z)>G.LAND||A.isWater(x,z)||A.indoors(x,z,.3)){const a=C.spot(q.x,q.z,14)||[q.x,q.z];x=a[0];z=a[1]}s.ride=null;s.sqOn=false;s.bornT=A.time;put(s,x,z);land(p.id,x,z,s.yaw);tell(['eh',p.id,9,r2(x),0,r2(z)])}
const put=(s,x,z)=>{const y=A.H(x,z);s.pos.set(x,y,z);s.floor=y;s.ground=true;s.vel.set(0,0,0)};
// ---------- everyone: where the others are while they fall ----------
function heard(id,st,x,y,z){let a=air.get(id);const t=now();if(!a||a.st===9)air.set(id,a={x,y,z,vx:0,vy:0,vz:0,ph:id});else{const d=Math.max(.05,t-a.t);a.vx=cl((x-a.tx)/d,-60,60);a.vy=cl((y-a.ty)/d,-40,5);a.vz=cl((z-a.tz)/d,-60,60)}a.tx=x;a.ty=y;a.tz=z;a.t=t;if(st===2&&a.st!==2)a.open=0;a.st=st}
function land(id,x,z,yaw){const a=air.get(id);air.delete(id);if(a&&id!==N().id)C.lay({x,y:A.H(x,z),z,yaw:yaw||0})}
// ---------- a friend: the host's notes ----------
G.event=function(e){const n=e.slice(1);
 if(e[0]==='eh'){const[id,st,x,y,z]=n;if(!Number.isInteger(id)||!fin(x,y,z)||hyp(x,z)>1600||y>300)return;if(st===9){land(id,x,z);if(id===N().id){ack=0;const p=own();if(p.foot&&p.ride){leave(p.ride);put(p,x,z)}}}else if(id!==N().id)heard(id,st,x,y,z);return}
 const[i,k,q,x,z,yaw,t,S,L,ai]=n;if(!Number.isInteger(i)||!['boat','chute','tank'].includes(k)||!fin(x,z,yaw,t)||hyp(x,z)>1200||!Array.isArray(S)||S.length>8||S.some(s=>!Array.isArray(s)||s.length!==3||!s.every(Number.isInteger)||s[1]<0||s[1]>5))return;
 if(L&&(!Array.isArray(L)||L.length!==C.stick*2||!fin(...L)))return;let r=recs.find(o=>o.n===i);if(r){r.S=S;return}if(!kind()||k==='chute'!==(kind()==='chute'))return;
 add({n:i,k,q:!!q,first:!q,x,z,yaw,T:t,S,L:L||null,ai:cl(ai|0,0,6),run:kind()==='amtrac'?'amtrac':q&&k==='boat'?'quick':'boat'})};
// you step off a ride the others stay on
function leave(r){const p=own();if(p.ride===r)p.ride=null;if(A.ddRide===r)A.ddRide=null;if(A.iwoRide===r)A.iwoRide=null;if(E.live())E.stop(true);if(!r.rec)return;const d=nobody(p.pos.x,p.pos.z);d.ride=r;r.p=d;r.grp=1;r.me=null;if(r.st&&r.rec.k==='chute')r.st=0}
// ---------- skip: only your own ride gets shorter ----------
G.skip=function(r){if(!G.shared(r))return false;if(r.rec.q)return true;if(guest()){N().tell({t:'en',k:'s'});return true}
 const q=r.rec,p=own();q.S=q.S.filter(o=>o[0]!==0);post(q);leave(r);
 if(q.k==='chute'){p.pos.set(q.x,0,q.z);p.yaw=q.yaw;plane0(p,true)}
 else if(kind()==='amtrac'){put(p,q.x+6,r.z1-9);p.sqOn=false}
 else{const b=A.ddKit.board(p,E.again,0,lane(1+seq));if(b)E.ddAgain(b)}return true};
// ---------- every step ----------
const me=()=>guest()?N().id:0;
function join(q,s){const p=own();q.on=1;
 if(q.k==='tank'){p.ddR=p.iwR=true;let r=p.ride&&p.ride.c?p.ride:null;if(r&&r.rec){r.rec=q;r.clk=clockOf(q);q.r=r;return}r=boatRide(q,p,0);if(!r)return;if(kind()==='amtrac')E.amtrac();else E.ddFirst(r);return}
 if(p.ride&&p.ride.rec)leave(p.ride);
 if(q.k==='boat'){if(q.r)return void swap(q,p,s);const r=boatRide(q,p,s[1]);if(!r)return;p.sqOn=true;if(q.q)E.ddAgain(r);else if(kind()==='amtrac')E.amtrac();else E.ddFirst(r);return}
 p.pos.set(q.x,0,q.z);p.yaw=q.yaw;const r=q.q?C.board(p,true,{men:0}):C.start(p,{men:q.ai});hang(q,r,s[1]);if(q.q){E.shout('GO!');C.lamp(r,1);E.engine('plane',.5)}place(r)}
// the boat was already here without you in it: take the place of nobody
function swap(q,p,s){const r=q.r,z=SEAT[s[1]]||SEAT[0];r.p=p;r.grp=0;r.lz=null;p.ride=r;r.sx=z[0];r.sz=z[1];if(kind()==='amtrac')A.iwoRide=r;else A.ddRide=r;p.yaw=kind()==='amtrac'?Math.PI:0}
function watch(q){q.on=1;if(q.k==='tank'||q.r)return;if(q.k==='boat'){if(q.T-now()<.2)return;const r=boatRide(q,nobody());if(r)E.crew(r,q.q?9:12);return}
 if(q.T-now()<-2)return;const r=C.board(nobody(q.x,q.z,q.yaw),q.q,{men:q.q?0:q.ai});hang(q,r,-1);place(r)}
// puts a plane where the clock says it is
function place(r){const q=r.rec,s=Math.sin(q.yaw),c=Math.cos(q.yaw),d=(q.q?30:58)+C.speed*r.base;r.x=q.x-s*d;r.z=q.z-c*d;r.move(0);for(const w of r.wing||[])if(!w.gone&&!w.burn&&!w.set){w.set=1;const L=r.sec||C.ride,k=C.speed*(r.base-L);w.x-=s*k;w.z-=c*k;w.t+=L-r.base;w.life=L+9}}
G.frame=function(dt){if(!N().mode||N().phase!=='play'||A.HEADLESS)return;G.fn=(G.fn||0)+1;if(guest()&&N().up&&hi<1.2&&(hi+=dt)>=1.2&&!E.live()&&!(own().ride))E.opening();if(!kind())return;if(host()&&!opened)open();const p=own(),id=me(),t=now();
 if(guest())for(const q of recs){const s=q.S.find(s=>s[0]===id),in1=s&&p.alive&&p.gen===s[2]&&(q.k==='tank'?!p.foot:p.foot&&!p.fly);if(in1&&!q.me&&!over(q)&&(q.k==='chute'?q.T-t>-1:q.T-t>.3)){q.me=1;join(q,s)}
  else if(!q.on&&!s&&!over(q))watch(q);
  else if(!q.on&&s&&!q.q&&t>q.T-2.5&&!in1&&!over(q))watch(q)}
 if(p.ride&&p.ride.rec){p.oobIn=false;p.oobT=0} // out at sea or in the plane: no minefield warning
 if(host())for(const o of friends()){const v=o.idx!=null&&A.tanks[o.idx];if(v&&v.ride&&v.ride.rec)v.oobIn=false}
 for(const q of recs){const r=q.r;if(!r)continue;if(q.k==='chute')stick(q,r,dt);else if(q.k==='boat')boat(q,r,dt)}
 for(const[i,a]of air){a.ph+=dt;if(a.open!==undefined)a.open=Math.min(1,a.open+dt*2.4);const g=Math.min(.35,t-a.t),k=1-Math.exp(-9*dt);a.x+=(a.tx+a.vx*g-a.x)*k;a.y+=(a.ty+a.vy*g-a.y)*k;a.z+=(a.tz+a.vz*g-a.z)*k;a.y=Math.max(a.y,A.H(a.x,a.z));a.sx=.05*Math.sin(a.ph*2.1);a.sz=.05*Math.cos(a.ph*1.7);if(t-a.t>6)air.delete(i)}
 C.more=[...air.values()].filter(a=>a.st===2);
 report(p,dt);if(host())bodies(dt);for(let i=off.length-1;i>=0;i--)if((off[i][0]-=dt)<=0)off.splice(i,1)[0][1]()};
// men on a friend's page are only pictures: they go when the host's real ones step off
const wipe=L=>{for(const s of L||[]){if(s.mesh)A.scene.remove(s.mesh);const i=A.inf.indexOf(s);if(i>=0)A.inf.splice(i,1)}};
function boat(q,r,dt){if(guest()&&r.crew&&!q.wiped){for(const s of r.crew)if(s.dd)E.man(s,dt);if(r.st>=2||r.out){q.wiped=1;const L=r.crew;off.push([.12,()=>wipe(L)])}}
 else if(host()&&r.grp&&r.dir<0&&r.st>=2&&r.crew){for(const s of r.crew)if(s.dd&&s.dd.boat===r)E.off(s);r.crew=null}
 if(r.p.dummy&&r.st>=2)r.p.alive=false}
function stick(q,r,dt){if(r.gone||q.done)return;if(!r.p.dummy&&r.p.ride!==r){r.p=nobody(q.x,q.z);r.p.ride=r}r.base=q.T-now();const g=guest();if(!q.q&&!r.p.dummy&&r.base<19.8&&!r.up){r.up=1;if(!r.g.sig)C.lamp(r,0)}if(r.p.dummy){if(r.base<22.4&&r.base>0&&!r.lit){r.lit=1;C.lamp(r,0)}if(r.base<19.8)r.up=1;if(r.base<3.8&&!r.grn){r.grn=1;C.lamp(r,1)}r.move(dt)}if(r.base<3.8)r.go=1;
 const d=(q.q?30:58)+C.speed*r.base,e=(q.x-Math.sin(r.yaw)*d-r.x)*Math.sin(r.yaw)+(q.z-Math.cos(r.yaw)*d-r.z)*Math.cos(r.yaw);if(Math.abs(e)>12){r.x+=Math.sin(r.yaw)*e;r.z+=Math.cos(r.yaw)*e}else{r.x+=Math.sin(r.yaw)*e*Math.min(1,dt);r.z+=Math.cos(r.yaw)*e*Math.min(1,dt)}
 if(!r.p.dummy&&r.st===0){const w=r.base+(r.i-C.you)*.55;r.left=Math.abs(w-r.left)>.3?w:r.left+(w-r.left)*Math.min(1,dt)}
 let out=0;for(let i=0;i<C.stick;i++)if(r.base<(C.you-i)*.55+.2)out=i+1;r.out=out;
 for(const m of r.men){const o=m.pc;if(!o)continue;if(!o.st&&o.pl===r&&o.i<out)C.jump(m,r,[q.L[o.i*2],q.L[o.i*2+1]],q.n)}
 if(r.base<-9){q.done=1;r.sh=0;r.mine=false;r.life=r.t+4}}
// what the others must know about your own fall, ten times a second
function report(p,dt){const r=p.foot&&p.ride&&p.ride.ch&&p.ride.rec?p.ride:null;if(wasRide&&wasRide!==r){const w=wasRide;wasRide=null;if(p.alive&&!p.ride&&w.st===2){if(guest()){ack=now()+3;N().tell({t:'en',k:'p',n:w.rec.n,s:9,x:r2(p.pos.x),y:r2(p.pos.y),z:r2(p.pos.z)})}else tell(['eh',0,9,r2(p.pos.x),0,r2(p.pos.z)])}}
 if(!r)return;wasRide=r;if(r.st===0||(sent-=dt)>0)return;sent=.1;const o=[r2(p.pos.x),r2(p.pos.y),r2(p.pos.z)];if(guest())N().tell({t:'en',k:'p',n:r.rec.n,s:r.st,x:o[0],y:o[1],z:o[2]});else tell(['eh',0,r.st,...o])}
// the host's rules for a friend's body: it is where his seat or his parachute is
function bodies(dt){for(const p of friends()){const s=p.man;if(!s||!s.ride||!s.ride.en)continue;const e=s.ride,q=e.rec,r=q.r;if(!s.alive){s.ride=null;continue}s.oobIn=false;s.vel.set(0,0,0);s.ground=true;
  if(q.k==='boat'){if(!r||r.st>=2||r.out){s.ride=null;s.sqOn=false;s.bornT=A.time;if(r){decks.push([s,r]);spotOn(r,e.seat,s)}else put(s,q.x,s.pos.z);continue}spotOn(r,e.seat,s)}
  else{const a=air.get(p.id);if(a){s.pos.set(a.x,a.y,a.z);s.floor=a.y}else if(r&&!r.gone){const w=seatAt(q,r,e.seat);s.pos.set(w[0],w[1],w[2]);s.floor=w[1]}
   if(A.time>q.T+e.seat*.55+(a?28:5))down(p,s,q.x,q.z)}}
 for(let i=decks.length-1;i>=0;i--){const[s,r]=decks[i],f=r.dir<0?-1:1,c=r.c,front=c.z+f*(c.L/2-.75),d=(front-s.pos.z)*f;if(!s.alive||s.ride||r.st>=3||Math.abs(s.pos.x-r.x)>c.W/2+1||d<-.4||d>c.L){decks.splice(i,1);continue}
  const w=c.W/2-.55;s.pos.x=cl(s.pos.x,r.x-w,r.x+w);if((s.pos.z-c.z)*f<-c.L/2+2.9)s.pos.z=c.z-f*(c.L/2-2.9);const y=c.y+.3*cl(1+d/3,0,1);if(s.pos.y<y)s.pos.y=y;s.floor=Math.max(s.floor||0,y);s.ground=true}}
const seatPos=(r,n)=>{const s=SEAT[n%6],f=r.dir<0?-1:1;return[r.x+s[0]*f,r.c.y+.32,r.c.z+f*(-1.9+s[1])]};
const spotOn=(r,n,s)=>{const w=seatPos(r,n);s.pos.set(w[0],w[1],w[2]);s.floor=w[1]};
// a friend's place in the plane: the bench opposite the door, then the line. The same shuffle as everyone else's
function seatAt(q,r,n){const o=(q.H=q.H||{})[n]=q.H&&q.H[n]||{i:C.you+n,seat:C.seatOf(C.you+n),up:r.up&&r.base<18?1:0,pl:r,st:0,pal:1};if(!q.q&&!(r.pals||(r.pals=[])).some(m=>m.pc===o))r.pals.push({pc:o});if(o.f!==G.fn){o.f=G.fn;const dt=o.t?cl(now()-o.t,0,.1):0;o.t=now();if(q.q){o.lx=-.05;o.lz=-3.6}else C.manAt(null,o,dt)}return r.at(o.lx,C.FL,o.lz)}
// where another player is to be drawn while something carries him; null: where the host's states say
G.ghost=function(id,g){if(g){g.pc=null;g.rd=null}if(id===me())return null;const a=air.get(id);if(a)for(const q of recs)if(q.H){const s=q.S.find(s=>s[0]===id);if(s&&q.H[s[1]])q.H[s[1]].st=1}let w=a?[a.x,a.y,a.z]:null;if(w&&g)g.rd=AIR;if(!w)for(let i=recs.length-1;i>=0;i--){const q=recs[i],s=q.S.find(s=>s[0]===id),r=q.r;if(!s||!r||q.k==='tank')continue;if(q.k==='boat'){if(r.st<2&&!r.out&&q.T-now()>-1.3){w=seatPos(r,s[1]);if(g)g.rd=r.dir<0?BOATB:BOAT}}else if(!r.gone&&q.T-now()+s[1]*.55>-.8){w=seatAt(q,r,s[1]);if(g){g.rd=AIR;if(!q.q)g.pc=q.H[s[1]]}}break}
 if(!w)return null;if(g){if(g.mv){g.mv.x+=w[0]-g.x;g.mv.z+=w[2]-g.z}g.x=w[0];g.y=w[1];g.z=w[2]}return w};
// Kevin, 2027-01-02: you see where your friends look. His view comes with every state already (yaw, pitch). Seated or standing in line his body keeps its place and
// head and chest turn; in the boat he turns round on his feet once he looks far to the side. Maps without a ride: during the opening call the head leads and the body follows.
// Called by figure() in net.js, drawn by gait.js through A.lookPose. Numbers from the puppeteer and the art director: small looks are the head alone, the head leads and the chest comes after
const BOAT={b:0,lim:1.15},BOATB={b:Math.PI,lim:1.15},AIR={b:null,lim:.55},STAND={b:null,lim:0},ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
G.LOOK={on:true,head:1.05,chest:.8,from:.26,part:.45,up:.85,upSide:.43,down:.8,fast:13,cap:6,slow:5,feet:2.5}; // radians and per second: head past the chest, most the chest turns, where it starts, its part; up straight ahead and far to the side
const chestOf=y=>Math.sign(y)*cl((Math.abs(y)-G.LOOK.from)*G.LOOK.part,0,G.LOOK.chest);
G.look=function(g,s,face,dt){const D=E.live(),K=G.LOOK,rd=!K.on||s.alive===false?null:g.rd||(D&&D.kind==='open'&&!s.car&&!s._car&&!s.lying&&!(A.prone&&s.slots&&A.prone(s))?STAND:null),yaw=s.yaw;let l=g.lk;if(!rd){if(l&&((l.w-=dt*4)<=0))g.lk=null;return face===null?yaw:face}
 if(!l)l=g.lk={y:0,c:0,p:0,w:0,f:0,ph:0,b:rd.b===null?yaw:rd.b,rd};l.w=Math.min(1,l.w+dt*4);if(l.rd!==rd){l.rd=rd;l.b=rd.b===null?yaw:rd.b}
 let b=face,go=0;if(face===null){const d=ang(yaw-l.b);if(Math.abs(d)>rd.lim)l.tn=1;if(l.tn){const v=rd===STAND?9:K.feet;const t=cl(d*(1-Math.exp(-dt*5)),-v*dt,v*dt);l.b=ang(l.b+t);l.y-=t;if(Math.abs(d)<.2)l.tn=0;else go=rd===BOAT||rd===BOATB?1:0}b=l.b}
 l.f+=(go-l.f)*(1-Math.exp(-dt*9));l.ph+=dt*8;
 let y=ang(yaw-b);if(Math.abs(y)>2.5&&y*l.y<0)y=-y;const c=chestOf(y),c1=Math.sign(y)*Math.min(Math.abs(y),Math.abs(c)+K.head),k=1-Math.exp(-dt*K.fast),m=K.cap*dt;l.y+=cl((c1-l.y)*k,-m,m);l.c+=(chestOf(l.y)-l.c)*(1-Math.exp(-dt*K.slow));
 const up=K.up-(K.up-K.upSide)*Math.min(1,Math.abs(l.y)/1.6);l.p+=cl((cl(s.pitch||0,-K.down,up)-l.p)*k,-m,m);return b};
// the pose: numbers 6-8 chest, 9-11 head (pitch + is down, yaw + is to his left), 13 and 21 how high the boots are: he steps round instead of sliding
A.lookPose=function(p,l){const w=l.w,K=G.LOOK,h=cl(l.y,l.c-K.head,l.c+K.head);p[7]+=l.c*w;p[6]-=l.p*.15*w;p[9]+=(-l.p-p[9])*w;p[10]+=(h-p[10])*w;p[11]*=1-w;if(l.f>.02){const a=Math.sin(l.ph);p[13]+=.07*Math.max(0,a)*l.f;p[21]+=.07*Math.max(0,-a)*l.f}};
// corrections from the host wait while something carries you, and until it has heard where you landed
G.free=()=>{const p=own();return !!(p.foot&&p.ride)||ack>now()};
// men running off a craft on Iwo Jima stand on its deck, not under it
G.lift=function(s){if(s.team!=='US')return;for(const q of recs){const r=q.r;if(!r||q.k!=='boat'||!(r.dir<0)||r.st<1||r.st>2)continue;const o=(s.z-r.c.z)*-1-r.c.L/2+.7;if(Math.abs(s.x-r.x)<2.2&&o>-9&&o<2.6){const y=r.c.y+.3,h=s.y;s.y=o<0?Math.max(h,y):Math.max(h,y+(h-y)*cl(o/2.6,0,1));s.lift=s.y-h}}};
G.state=()=>({recs,air,decks});
{const f=E.begin;E.begin=function(){G.reset();return f.apply(this,arguments)}}
{const f=E.frame;E.frame=function(dt){f.apply(this,arguments);try{G.frame(dt)}catch(e){if(!G.err){G.err=1;console.warn('together',e)}}}}
})(window.AH);
