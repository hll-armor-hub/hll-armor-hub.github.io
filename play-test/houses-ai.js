// Soldiers and houses: they hold rooms, fire out of the windows, and clear houses the enemy is in. Your squad takes the windows of the house you are in.
// A man with s.hs is moved here (called from A.updateInf); aiming and firing stay with units.js. The host decides, guests only see it. Loaded after tactics.js.
(function(A){'use strict';
const X=A.rooms,hyp=Math.hypot,R=(a,b)=>a+Math.random()*(b-a),cl=A.clamp;
const C=A.HOUSES={on:true,think:1.1,reach:46,share:.24,perHouse:4,perChurch:8,perSquad:2,storm:3,stormAgain:9,hold:[45,85],idle:22,run:4.3,stairs:2.7,facing:.15,foe:16,sight:170,eager:1};
const S=X.stats={in:0,storm:0,taken:0,out:0,shots:0};let last=-1,M=null;const next={US:0,GER:0};
const guest=()=>!!(A.NET&&A.NET.mode==='guest'),other=t=>t==='US'?'GER':'US';
const busy=s=>!s.alive||s.hs||s.snp||s.ride||s.car||s.amb||s.gh||s.entry||s.med||s.down||s.tun||s.dd||s.nest||s.vm||s.wpFire||s.bun||s.pc||s.sap>A.time||s.flee||s.nd;
const within=(o,s)=>{const p=X.local(o,s.x,s.z);return o.room.zone?o.room.zone(p[0],p[1]):Math.abs(p[0])<o.hx&&Math.abs(p[1])<o.hz};
const isUp=(o,y)=>y-o.y>o.room.F1-.5?1:0;
function quit(s){const h=s.hs;if(h&&h.post&&h.post.by===s)h.post.by=null;s.hs=null;s.goal=s.wp=s.cov=s.ck=null;s.trail=[];s.engT=0;s.hold=0;s.inCov=false;s.navP=null}
X.quit=quit;
// the nearest free door for a man
function doorFor(o,s){let b=null,bd=1e9;for(const D of o.room.door){if(!D.ok)continue;const d=hyp(D.ox-s.x,D.oz-s.z);if(d<bd){bd=d;b=D}}return b}
function send(s,o,post,k){const D=doorFor(o,s);if(!D)return false;s.tac=null;s.or=null;s.cov=null;s.wp=null;s.trail=[];s.navP=null;s.hs={o,post,k,D,st:within(o,s)?'in':'come',t:0,end:A.time+22,till:A.time+R(...C.hold),seen:A.time,P:null};if(post)post.by=s;S.in++;if(k==='storm')S.storm++;return true}
// who is in which house
const men=new Map();function count(){men.clear();for(const s of A.inf){if(!s.alive||s.gh)continue;if(s.hs){const m=men.get(s.hs.o)||{US:[],GER:[]};m[s.team].push(s);men.set(s.hs.o,m)}}
 const p=A.footMe&&A.footMe();for(const q of[p,...((A.NET&&A.NET.peers)||[]).map(p=>p.man)])if(q&&q.alive&&q.foot){const h=A.inHouse(q.pos.x,q.pos.y+.5,q.pos.z);if(h){const m=men.get(h.o)||{US:[],GER:[]};m[q.team].push(q);men.set(h.o,m)}}}
const inside=(o,t)=>((men.get(o)||{})[t]||[]).filter(s=>s.foot||s.hs&&(s.hs.st==='in'||s.hs.st==='post'));
// the best free window towards tx,tz
function window_(o,tx,tz,s){let b=null,bs=C.facing;for(const p of o.room.post){if(p.by&&p.by.alive&&p.by.hs&&p.by.hs.post===p)continue;const dx=tx-p.x,dz=tz-p.z,l=hyp(dx,dz)||1,v=(Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz)/l+(p.f?.18:0)+R(0,.2)-(s?hyp(p.x-s.x,p.z-s.z)*.004:0);if(v>bs){bs=v;b=p}}return b}
// the enemy nearest to a house, kept for one round of decisions
const fcache=new Map();function foeNear(o,foe){let q=fcache.get(o);if(q)return q;q=[C.sight,null];for(const s of A.inf){if(!s.alive||s.team!==foe||s.ride||s.pc)continue;const d=hyp(s.x-o.x,s.z-o.z);if(d<q[0]){q[0]=d;q[1]=s}}fcache.set(o,q);return q}
function decide(team){fcache.clear();const L=A.tac&&A.tac.squads?A.tac.squads().filter(g=>g.team===team):[];let n=0,all=0;for(const s of A.inf)if(s.alive&&s.team===team){all++;if(s.hs)n++}let left=Math.ceil(all*C.share)-n;if(left<=0)return;const foe=other(team),e=A.M.hq[foe];
 for(const g of L){if(left<=0)break;const G=g.m.filter(s=>!busy(s));if(!G.length)continue;const f=g.foe,keep=g.job&&g.job.k==='hold';let bo=null,bd=C.reach,bk='';
  for(const o of X.list){if(!o.alive||!o.room.g)continue;const d=hyp(o.x-g.x,o.z-g.z);if(d>C.reach)continue;const theirs=inside(o,foe).length,ours=(men.get(o)||{})[team]||[];
   if(theirs){if(A.time<(o.room.again||0)||ours.length>=C.storm)continue;if(d-14<bd){bd=d-14;bo=o;bk='storm'}}
   else if((keep||f||g.st==='hold'||C.eager)&&!o.stage&&ours.length<Math.min(o.whole?C.perChurch:C.perHouse,o.room.post.length)){const q=foeNear(o,foe),v=d+q[0]*.35;if(q[1]&&q[0]>C.foe&&v-60<bd){bd=v-60;bo=o;bk='hold'}}}
  if(!bo||Math.random()<.35&&bk==='hold')continue;const t=foeNear(bo,foe)[1]||f||{x:e[0],z:e[1]},k=Math.min(left,bk==='storm'?C.storm:C.perSquad,bk==='storm'?G.length:Math.ceil(G.length/2));G.sort((a,b)=>hyp(a.x-bo.x,a.z-bo.z)-hyp(b.x-bo.x,b.z-bo.z));let sent=0;
  for(const s of G){if(sent>=k)break;if(hyp(s.x-bo.x,s.z-bo.z)>C.reach)break;const p=window_(bo,t.x,t.z,s);if(!p&&bk==='hold')break;if(send(s,bo,p,bk)){sent++;left--}}if(bk==='storm'&&sent)bo.room.again=A.time+C.stormAgain}}
// your own four: they take the windows of the house you are in, and come out with you
let sqT=0;function yours(){for(const p of[A.footMe&&A.footMe(),...((A.NET&&A.NET.peers)||[]).map(p=>p.man)]){if(!p||!p.alive)continue;const h=A.inHouse(p.pos.x,p.pos.y+.5,p.pos.z);p.hsT=h?(p.hsO===h.o?(p.hsT||0)+.5:0):0;p.hsO=h?h.o:null;
  for(const s of A.inf){if(!s.alive||s.sq!==p)continue;if(s.hs){if(s.hs.o!==p.hsO&&hyp(p.pos.x-s.hs.o.x,p.pos.z-s.hs.o.z)>s.hs.o.r+4&&s.hs.st!=='go')leave(s);continue}
   if(h&&p.hsT>=1&&!busy(s)&&hyp(s.x-p.pos.x,s.z-p.pos.z)<34){const e=p.yaw,w=window_(h.o,p.pos.x+Math.sin(e)*60+R(-60,60),p.pos.z+Math.cos(e)*60+R(-60,60),s);if(w){send(s,h.o,w,'sq');s.hs.till=1e9}}}}}
function leave(s){const h=s.hs;if(!h)return;if(h.post&&h.post.by===s)h.post.by=null;h.post=null;if(h.st==='come'||!within(h.o,s))return quit(s);h.st='go';h.P=null;h.end=A.time+16;S.out++}
X.leave=leave;
A.houseStep=function(dt){if(!X.list.length||guest()||A.range||!C.on)return;if(M!==A.M||A.time<last){M=A.M;next.US=next.GER=0;for(const k in S)S[k]=0}last=A.time;
 for(const t of['US','GER'])if(A.time>=next[t]){next[t]=A.time+C.think*R(.8,1.3);count();decide(t)}
 if((sqT-=dt)<=0){sqT=.5;yours();strays()}};
// a man inside the walls with nothing to do there (the house was hit, or he lost his job on the way) walks out; seen twice in a row, so nobody passing a door is caught
const _n=[];function strays(){for(const s of A.inf){if(busy(s)||s.sq){s.strayT=0;continue}A.solidsNear(s.x,s.z,.5,_n);let o=null;for(let q of _n){if(q.room&&q.room.whole)q=q.room.whole;if(q.alive&&q.room&&q.room.g&&within(q,s)){o=q;break}}
  if(!o){s.strayT=0;continue}if((s.strayT=(s.strayT||0)+1)<3)continue;s.strayT=0;if(!send(s,o,null,'hold'))continue;S.in--;S.stray=(S.stray||0)+1;s.hs.st='in';leave(s)}}
{const u0=A.updateInf;A.updateInf=function(dt){A.houseStep(dt);return u0.apply(this,arguments)}}
{const k0=A.killInf;A.killInf=function(s){if(s&&s.hs&&s.alive&&s.hs.post&&s.hs.post.by===s)s.hs.post.by=null;return k0.apply(this,arguments)}}
// an enemy he can see in the same house, or one close by outside the door
function threat(s,h){let b=null,bd=13;const m=men.get(h.o);const L=m&&m[other(s.team)];if(L)for(const o of L){if(!o.alive||o.gunKind==='cam')continue;const d=hyp((o.foot?o.pos.x:o.x)-s.x,(o.foot?o.pos.z:o.z)-s.z);if(d<bd&&A.seesMan(s,o)){bd=d;b=o}}return b}
// the nearest enemies he could see from his window; `near` = the nearest of all, whichever side he is on
let near=null;const _c=[];function scan(s,p){const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw);near=null;let nd=C.sight;_c.length=0;for(const o of A.inf){if(!o.alive||o.team===s.team||o.ride||o.hs&&o.hs.o===s.hs.o)continue;const dx=o.x-s.x,dz=o.z-s.z,d=hyp(dx,dz);if(d>C.sight)continue;if(d<nd){nd=d;near=o}if((dx*fx+dz*fz)/d>.5)_c.push([d,o])}
 for(let k=0;k<4&&_c.length;k++){let b=0;for(let i=1;i<_c.length;i++)if(_c[i][0]<_c[b][0])b=i;const q=_c[b][1];_c[b]=_c[_c.length-1];_c.pop();if(A.seesMan(s,q,true))return q}return null}
const body=(s,dt)=>{s.y=A.H(s.x,s.z)+(s.lift||0);s.bob+=dt*10;if(s.mesh){s.mesh.position.set(s.x,s.y+Math.abs(Math.sin(s.bob))*.06,s.z);s.mesh.rotation.set(0,s.yaw,0);s.mesh.scale.set(1.1,1.1,1.1)}};
// true: moved here. false: units.js goes on with him (walking up to the house, aiming and firing at his window)
A.houseMan=function(s,dt){const h=s.hs,o=h.o,r=o.room;h.t+=dt;if(!o.alive||!r.g||A.wading(s.x,s.z)){quit(s);return false}
 if(h.torn){h.torn=0;if(s.sq===null||!s.sq)if(Math.random()<.75)leave(s);if(!s.hs)return false;h.P=null;if(h.post&&r.post.indexOf(h.post)<0)h.post=null}
 if(h.st==='come'){ // outside: run to the door
  const D=h.D,d=hyp(D.ox-s.x,D.oz-s.z);if(A.time>h.end){quit(s);return false}s.engT=0;s.cov=null;s.hold=0;s.stance=0;s.inCov=false;s.tacV=1;s.advT=.4;
  if(!h.goal||s.goal!==h.goal){s.goal=h.goal=[D.ox,D.oz]}if(d<16&&clearWay(s,D.ox,D.oz)||d<3)s.wp=[D.ox,D.oz];if(d<1.1||within(o,s)){h.st='in';h.P=null;h.end=A.time+18}return false}
 if((h.lk=(h.lk||0)-dt)<=0){h.lk=.22;h.foe=threat(s,h);if(h.foe){s.ft=h.foe;h.seen=A.time;const q=h.foe.foot?h.foe.pos:h.foe;s.yaw=Math.atan2(q.x-s.x,q.z-s.z);if(!(s.burst>0)){s.burst=s.mg?6:3;s.bT=R(.12,.4);S.shots++}}}
 if(h.foe&&h.foe.alive){still(s,0);return false} // face to face: stand and fire
 if(h.st==='post'){const p=h.post;if(!p){h.st='in';h.P=null;h.end=A.time+18;return true}const d=hyp(p.x-s.x,p.z-s.z);if(d>.6){if(X.push)X.push.push(d);h.st='in';h.P=null;h.end=A.time+18;return true}
  if(s.ft&&s.ft.alive&&s.see)h.seen=A.time;if(!(s.ft&&s.ft.alive))s.yaw+=Math.atan2(Math.sin(p.yaw+Math.sin(A.time*.4+p.x)*.6-s.yaw),Math.cos(p.yaw+Math.sin(A.time*.4+p.x)*.6-s.yaw))*Math.min(1,dt*3);
  if((s.sup||0)>0)s.sup=Math.max(0,s.sup-.3*dt);still(s,(s.sup||0)>.75?1:0);
  if((h.sc=(h.sc||0)-dt)<=0){h.sc=R(.7,1.2);if(!(s.ft&&s.ft.alive&&s.see)&&!(s.burst>0)){const f=scan(s,p);if(f){s.ft=f;h.seen=A.time;s.yaw=Math.atan2(f.x-s.x,f.z-s.z);s.burst=s.mg?6+(Math.random()*7|0):2+(Math.random()*4|0);s.bT=R(.1,.5);s.shootT=R(1.3,2.8);S.shots++}
   else if(h.k!=='sq'&&A.time-h.seen>7&&near){const w=window_(o,near.x,near.z,s);h.seen=Math.max(h.seen,A.time-4);if(w&&w!==p&&Math.cos(w.yaw-p.yaw)<.6){p.by=null;w.by=s;h.post=w;h.st='in';h.P=null;h.end=A.time+18;return true}}}} // the fight is on the other side of the house
  if(h.k!=='sq'&&(A.time>h.till&&A.time-h.seen>6||A.time-h.seen>C.idle))leave(s);return false}
 // inside, on the way to a window, to an enemy, or out
 if(A.time>h.end){quitOut(s);return !!s.hs}
 if(!h.P){let to;if(h.st==='go'){const D=h.out=doorFor(o,s);if(!D){quitOut(s);return false}to=[0,...X.local(o,D.ix,D.iz)]}
  else{let e=null;if(h.k==='storm'){let bd=1e9;for(const q of inside(o,other(s.team))){const p=q.foot?q.pos:q,d=hyp(p.x-s.x,p.z-s.z)+(isUp(o,p.y)!==isUp(o,s.y)?9:0);if(d<bd){bd=d;e=p}}}
   if(e){const l=X.local(o,e.x,e.z);to=[isUp(o,e.y),l[0],l[1]];h.hunt=1}else{if(h.hunt){h.hunt=0;h.k='hold';h.till=A.time+R(...C.hold);h.end=A.time+18;S.taken++}if(!h.post){h.post=window_(o,...A.M.hq[other(s.team)],s)||r.post.find(p=>!p.by);if(h.post)h.post.by=s}if(!h.post){leave(s);if(s.hs)h.P=null;return !!s.hs}to=[h.post.f,h.post.lx,h.post.lz]}}
  const f=isUp(o,s.y),D=h.D,l=within(o,s)?X.local(o,s.x,s.z):X.local(o,D.ix,D.iz);const P=X.route(o,[f,l[0],l[1]],to);if(!P){if(h.st==='go'||h.miss>2){quitOut(s);return false}h.miss=(h.miss||0)+1;if(h.post&&h.post.by===s)h.post.by=null;h.post=null;return true}
  h.P=P.map(p=>X.world(o,p[0],p[1]));if(!within(o,s))h.P.unshift([D.ox,D.oz],[D.ix,D.iz]);if(h.st==='go')h.P.push([h.out.ox,h.out.oz]);h.i=0;h.re=A.time+1.4;h.ck=[s.x,s.z,A.time]}
 if(h.hunt&&A.time>h.re){h.P=null;return true} // he may have moved
 const q=h.P[h.i],dx=q[0]-s.x,dz=q[1]-s.z,d=hyp(dx,dz);if(d<.22){if(++h.i>=h.P.length){h.P=null;if(h.st==='go'){quit(s);return false}if(h.hunt){h.post=null;return true}h.st='post';s.x=q[0];s.z=q[1];h.seen=A.time;return true}return true}
 const st=s.lift>1&&s.lift<r.F1+o.y-A.H(s.x,s.z)-.3,v=Math.min(d/Math.max(dt,1e-3),st?C.stairs:C.run);A.walk(s,s.x+dx/d*v*dt,s.z+dz/d*v*dt);const a=Math.atan2(dx,dz);s.yaw+=Math.atan2(Math.sin(a-s.yaw),Math.cos(a-s.yaw))*Math.min(1,dt*12);s.engT=0;s.hold=0;s.stance=0;s.cov=null;s.inCov=false;body(s,dt);
 if(A.time-h.ck[2]>1.2){if(hyp(s.x-h.ck[0],s.z-h.ck[1])<.35){h.P=null;h.miss=(h.miss||0)+1;if(h.miss>4){quitOut(s);return false}}h.ck=[s.x,s.z,A.time]}return true};
const still=(s,st)=>{s.engT=1.5;s.cov=null;s.hold=.4;s.inCov=true;s.stance=st;s.goal=[s.x,s.z];s.wp=null;s.advT=0};
// gave up inside the walls: put him outside the nearest door, unless somebody could see that
function quitOut(s){const h=s.hs;if(!h)return;if(X.why)X.why.push([h.k,h.st,h.miss|0,A.time>h.end?1:0,X.list.indexOf(h.o),...X.local(h.o,s.x,s.z).map(v=>+v.toFixed(1)),+(s.y-h.o.y-h.o.room.F0).toFixed(1)].join());if(!within(h.o,s))return quit(s);const D=doorFor(h.o,s)||h.D;S.lost=(S.lost||0)+1;if(D&&!(A.ENTRY&&A.ENTRY.seen(D.ox,D.oz))){s.x=D.ox;s.z=D.oz;s.lift=0;return quit(s)}h.miss=0;h.P=null;h.st='go';h.end=A.time+12}
function clearWay(s,x,z){const n=Math.ceil(hyp(x-s.x,z-s.z)/1.5);for(let i=1;i<n;i++){const k=i/n;if(A.indoors(s.x+(x-s.x)*k,s.z+(z-s.z)*k,.5))return false}return true}
// ---------- you ----------
// climbing out of a window: head down, or the eye would go through the wall above it
X.you=function(p){const h=A.inHouse(p.pos.x,p.pos.y+.4,p.pos.z);p.room=h};
})(window.AH);
