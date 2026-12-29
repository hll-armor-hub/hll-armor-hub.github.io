// Infantry that fights in squads (Kevin, 12-29: "the infantry are kind of like a mob ... the AI just needs more nuance"). Loaded right after crowd.js.
// A side's squads get different jobs (attack, go round the flank, hold a point). A squad walks in formation, takes cover when it meets the enemy, and
// moves by halves: one half fires while the other runs to the next cover. Near misses pin men down. Too many losses: it falls back and joins others.
// The ordinary soldier code (units.js) still walks, aims and shoots; this file only decides where a man goes and when he stays. The host decides, guests see it.
// Your own four men (squad.js), snipers, riders, crews and landing craft are left alone. All numbers in C.
(function(A){'use strict';
const hyp=Math.hypot,R=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v,PI=Math.PI;
const C=A.TACTICS={on:true,size:6,join:70,split:75, // men a squad; metres in which a lone man joins one; farther from his squad than this he looks for another
 think:[0.5,1], see:215, night:0.6, // seconds between a squad's decisions; metres at which it notices the enemy by itself
 gap:8, stride:36, // metres between men on the march; how far ahead the squad's next spot lies
 cover:14, apart:3.2, bound:[14,24], pause:[1.4,2.8], close:24, // metres to look for cover, metres of one rush, seconds between rushes, metres at which everybody goes in
 pin:0.11, pinMg:0.09, calm:0.3, pinned:0.62, aim:0.45, // a near miss adds this much fear; it fades so fast a second; from here he stays down; a frightened man aims this much worse
 broken:0.5, outnumbered:1.3, back:[28,45], rest:9, // share of the squad lost and odds that make it fall back, metres back, seconds before it goes forward again
 defend:0.18, threatened:0.3, flank:0.34, raid:0.15, foot:0.75, // shares of the squads
 road:34, wide:120, lane:[60,130], tank:70, hide:[5,8], hideAgain:25}; // metres the flankers swing out; an enemy tank this close sends them behind something, for so long, not again for
const S={squads:0,rush:0,cover:0,open:0,flank:0,back:0,assault:0,hide:0};
const X=A.tac={stats:S};
const guest=()=>!!(A.NET&&A.NET.mode==='guest'),on=()=>C.on&&!A.range&&A.M&&!guest();
// may this file give s orders? Everybody with a special job is left alone
const free=s=>s.alive&&!s.sq&&!s.snp&&!s.ride&&!s.car&&!s.amb&&!s.gh&&!s.entry&&!s.med&&!s.down&&!s.tun&&!s.dd&&!s.nest&&!s.vm&&!s.wpFire&&!s.bun&&!s.pc&&!(s.sap>A.time);
const other=t=>t==='US'?'GER':'US',wet=(x,z)=>Math.abs(x)>A.HALF-15||Math.abs(z)>A.HALF-15||A.isWater(x,z)||A.indoors(x,z,0.5);
let Q=[],nextM=0,M=null,last=-1,uid=0;const cmd={US:0,GER:0};
// ---------- who belongs together ----------
const T0={US:[],GER:[]};
function muster(){const G=new Set(),lone=[];T0.US.length=T0.GER.length=0;for(const s of A.inf){if(s.alive&&!s.ride&&!s.gh)T0[s.team].push(s);if(!free(s)){s.tac=null;s.or=null;continue}if(!s.tac)s.or=null;const g=s.grp;if(!g||g.team&&g.team!==s.team||g.x!==undefined&&hyp(s.x-g.x,s.z-g.z)>C.split&&g.m.length>1){lone.push(s);continue}if(!G.has(g)){G.add(g);g.m=[];g.team=s.team}g.m.push(s)}
 const L=[...G];for(const g of L)centre(g);
 // two men are not a squad: they join the next one with room
 for(const g of L)if(g.m.length<3)for(const s of g.m.splice(0))lone.push(s);
 for(const s of lone){let b=null,bd=C.join;for(const g of L){if(g.team!==s.team||!g.m.length||g.m.length>=C.size)continue;const d=hyp(g.x-s.x,g.z-s.z);if(d<bd){bd=d;b=g}}
  if(!b){b={team:s.team,m:[],t:-99,at:null};L.push(b)}s.grp=b;s.or=null;b.m.push(s);centre(b)}
 Q=L.filter(g=>g.m.length);S.squads=Q.length;for(const g of Q){if(!g.id){g.id=++uid;g.st='move';g.next=0;g.fear=0;g.side=uid%2?1:-1;g.lost=0;g.full=g.m.length}
  if(g.m.length>g.full)g.full=g.m.length;g.m.sort((a,b)=>(b.mg?1:0)-(a.mg?1:0));g.m.forEach((s,i)=>{s.tac=g;s.gi=i;s.el=s.mg?0:g.m.length>3?(i<g.m.length/2?0:1):i%2})}} // half 0 has the machine gun
function centre(g){let x=0,z=0;for(const s of g.m){x+=s.x;z+=s.z}const n=g.m.length||1;g.x=x/n;g.z=z/n}
// ---------- where the enemy is: men by squares of 60 m, so a squad only looks at the ones close by ----------
const CELL=60,grid={US:new Map(),GER:new Map()},key=(x,z)=>Math.floor(x/CELL)*4096+Math.floor(z/CELL);
function chart(){for(const t of['US','GER']){const m=grid[t];m.clear();for(const s of T0[t]){if(!s.alive)continue;const k=key(s.x,s.z),a=m.get(k);if(a)a.push(s);else m.set(k,[s])}}}
const men=(team,x,z,r)=>{let n=0;const m=grid[team];for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){const a=m.get(i*4096+j);if(a)for(const s of a)if(s.alive&&hyp(s.x-x,s.z-z)<r)n++}return n};
function nearest(team,x,z,r){let b=null,bd=r;const m=grid[team];for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){const a=m.get(i*4096+j);if(a)for(const s of a){if(!s.alive)continue;const d=hyp(s.x-x,s.z-z);if(d<bd){bd=d;b=s}}}return b}
function sense(g){const now=A.time,foe=other(g.team);let b=null,bd=1e9;
 for(const s of g.m){const o=s.ft;if(!o||!o.alive||!(s.burst>0||s.engT>0||s.see))continue;const p=o.foot?o.pos:o,d=hyp(p.x-g.x,p.z-g.z);if(d<bd){bd=d;b=p}}
 if(!b){const o=nearest(foe,g.x,g.z,C.see*(A.night&&A.night()?C.night:1));if(o){const s=g.m[Math.random()*g.m.length|0];if(A.seesMan(s,o,true))b=o}}
 if(b)g.foe={x:b.x,z:b.z,t:now};else if(g.foe&&now-g.foe.t>7)g.foe=null;
 g.tank=null;for(const t of A.tanks){if(!t.alive||t.team===g.team)continue;const d=hyp(t.pos.x-g.x,t.pos.z-g.z);if(d<C.tank&&A.wallHit(t.pos.x,t.pos.y+2.2,t.pos.z,g.x,A.H(g.x,g.z)+1.4,g.z)<0){g.tank=t;break}}}
// ---------- the plan of a side: which squad does what ----------
function plan(team){const P=A.M.points,L=Q.filter(g=>g.team===team),n=L.length;if(!n)return;const o=A.homeIdx[team]===0?[0,1,2]:[2,1,0],todo=i=>A.todo?A.todo(team,i):P[i].owner!==team,want=o.filter(todo),J=[];
 const own=o.filter(i=>P[i].owner===team),hold=A.holdPt?A.holdPt(team):P[1];let left=n,fg=A.footGoal&&A.footGoal();
 const job=(p,k,c)=>{c=Math.min(left,Math.round(c));if(c>0&&p){left-=c;J.push({p,k,c,n:0})}};
 if(n>2&&own.length&&want.length){const f=own[own.length-1],hot=men(other(team),P[f].x,P[f].z,95)>2;job(P[f],'hold',Math.max(1,n*(hot?C.threatened:C.defend)))}
 if(fg)job(fg,P.indexOf(fg)>=0&&!todo(P.indexOf(fg))?'hold':'take',Math.max(1,left*C.foot));
 if(want.length){if(want[1]!==undefined&&n>5)job(P[want[1]],'take',n*C.raid);if(n>2)job(P[want[0]],'flank',Math.max(1,left*C.flank));job(P[want[0]],'take',left)}
 else if(A.modeOn&&A.modeOn())job(hold,'hold',left);
 else{const f=o[2];job(P[f],'hold',left*0.5);job(P[1],'hold',left*0.6);job(P[o[0]],'hold',left)}
 const idle=[];for(const g of L){const q=g.job&&J.find(j=>j.p===g.job.p&&j.k===g.job.k&&j.n<j.c);if(q){q.n++;(q.u=q.u||{})[g.job.lane]=1}else idle.push(g)}
 for(const g of idle){let b=null,bs=1e9;for(const j of J){if(j.n>=j.c)continue;const d=hyp(j.p.x-g.x,j.p.z-g.z)*(1+0.5*j.n/j.c);if(d<bs){bs=d;b=j}}if(!b)b=J[0];if(!b)continue;b.n++;b.u=b.u||{};let l=0;while(b.u[l]&&l<40)l++;b.u[l]=1;take(g,b,team,l)}}
// every squad has its own road to the point: lane 0 straight on, 1 and 2 to the left and right of it, 3 and 4 further out ... and its own part of the ground there
function take(g,j,team,lane){const p=j.p,h=A.M.hq[team];let dx=p.x-h[0],dz=p.z-h[1],L=hyp(dx,dz)||1;dx/=L;dz/=L;const sd=lane%2?1:-1,row=(lane+1)>>1,n=Math.max(1,(j.c-1)/2),w=j.k==='flank'?sd*Math.min(C.lane[1],C.lane[0]+(lane>>1)*22+R(0,12)):sd*row*Math.min(C.road,C.wide/n)+R(-6,6);g.side=w<0?-1:1;
 g.job={p,k:j.k,lane};g.dest=null;const D=hyp(p.x-g.x,p.z-g.z),deep=j.k==='hold'?-14:lane%3*9-9;for(let k=1;k>0&&!g.dest;k-=0.25){const x=p.x+(-dz*cl(w,-32,32)+dx*deep)*k,z=p.z+(dx*cl(w,-32,32)+dz*deep)*k;if(!wet(x,z))g.dest=[x,z]}if(!g.dest)g.dest=[p.x,p.z];g.via=null;
 if(D>130&&Math.abs(w)>20){if(j.k==='flank')S.flank++;const b=j.k==='flank'?30:75;for(let k=1;k>0.2&&!g.via;k-=0.25){const x=p.x-dx*b-dz*w*k,z=p.z-dz*b+dx*w*k;if(!wet(x,z))g.via=[x,z]}}
 if(g.st==='hold')g.st='move';g.mark=null}
// ---------- cover: behind something, on the side away from fx,fz, close to x,z ----------
const near=[];let rays=0;
const taken=(g,x,z,s)=>{for(const q of g.m)if(q!==s&&(q.or?hyp(q.or.x-x,q.or.z-z):hyp(q.x-x,q.z-z))<C.apart)return true;return A.crowd.taken(x,z,s)};
function cover(g,s,x,z,fx,fz,hide){A.solidsNear(x,z,C.cover,near);let b=null,bs=1e9;const L=[];for(const o of near){if(o.hy<0.4||o.r>40)continue;const gy=A.H(o.x,o.z),top=o.y+o.hy-gy;if(top<0.7)continue;
  let ex=o.x-fx,ez=o.z-fz,el=hyp(ex,ez)||1;ex/=el;ez/=el;const put=(lx,lz,tall)=>{const cx=o.x+lx*o.c+lz*o.s,cz=o.z-lx*o.s+lz*o.c,d=hyp(cx-x,cz-z);if(d<C.cover)L.push([d+(tall?1.5:0),cx,cz,tall])},lx=ex*o.c-ez*o.s,lz=ex*o.s+ez*o.c,sx=Math.sign(lx)||1,sz=Math.sign(lz)||1; // his side, in the thing's own axes
  if(top>1.45&&!hide){const m=0.75,ax=Math.abs(lx)*o.hz>Math.abs(lz)*o.hx; // tall: at the corners of the far side, to lean out and fire
   if(ax)for(const w of[-1,1])put(sx*(o.hx+m),w*(o.hz-0.1),1);else for(const w of[-1,1])put(w*(o.hx-0.1),sz*(o.hz+m),1)}
  else{const ax=Math.abs(lx)*o.hz>Math.abs(lz)*o.hx,e=ax?o.hz:o.hx,n=Math.min(3,Math.floor(e/1.8));for(let k=-n;k<=n;k++)if(ax)put(sx*(o.hx+0.7),k*1.8,0);else put(k*1.8,sz*(o.hz+0.7),0)}}
 L.sort((a,b)=>a[0]-b[0]);let n=0;for(const q of L){if(n>=5)break;if(A.isWater(q[1],q[2])||A.indoors(q[1],q[2],0.42)||taken(g,q[1],q[2],s))continue;n++;const y=A.H(q[1],q[2]);
  if(hide){rays++;if(A.wallHit(fx,A.H(fx,fz)+2.2,fz,q[1],y+1,q[2])<0)continue;b=q;break}
  // it has to stop a bullet to a man lying there, and he should still be able to fire from it; first spot that does both, else the nearest
  if(q[3]){rays++;const fy=A.H(fx,fz)+1.2,D=hyp(fx-q[1],fz-q[2])||1,px=-(fz-q[2])/D,pz=(fx-q[1])/D;let see=false;for(const w of[0,0.7,-0.7]){const a=q[1]+px*w,c=q[2]+pz*w;if(!A.indoors(a,c,0.3)&&A.wallHit(a,y+1.25,c,fx,fy,fz)<0){see=true;q[1]=a;q[2]=c;break}}if(!see){if(q[0]+9<bs){bs=q[0]+9;b=q}continue}}
  if(q[0]<bs){bs=q[0];b=q}break}
 if(b){S.cover++;return {x:b[1],z:b[2],cov:true,st:1}}
 if(hide)return null;
 // nothing to hide behind: the lowest of a few spots with rising ground in front, and lie down
 let h=null,hs=-1e9;for(let k=0;k<5;k++){const a=R(0,6.283),d=k?R(2,9):0,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(wet(X,Z)||taken(g,X,Z,s))continue;const D=hyp(fx-X,fz-Z)||1,y=A.H(X,Z),v=Math.max(A.H(X+(fx-X)/D*4,Z+(fz-Z)/D*4),A.H(X+(fx-X)/D*9,Z+(fz-Z)/D*9))-y,q=Math.min(v,0.9)*6-d*0.25+(A.isMarsh&&A.isMarsh(X,Z)?1:0);if(q>hs){hs=q;h=[X,Z,v]}}
 S.open++;return h?{x:h[0],z:h[1],cov:h[2]>0.35,st:2}:null}
// ---------- orders for one man ----------
// nothing but open ground on the straight way there? Then he walks it himself instead of from square to square of the town map, where everybody would end up in one line
function open(ax,az,bx,bz){const d=hyp(bx-ax,bz-az),n=Math.ceil(d/2.5);if(d>60)return false;for(let i=1;i<n;i++){const k=i/n,x=ax+(bx-ax)*k,z=az+(bz-az)*k;if(A.indoors(x,z,0.7)||A.isWater(x,z))return false}return true}
const go=(s,x,z,o)=>{const q=o||{};s.or={x,z,k:'go',cov:!!q.cov,st:q.st===undefined?1:q.st,v:q.v||1,end:A.time+3+hyp(x-s.x,z-s.z)/2.6,goal:[x,z],n:0};s.wp=open(s.x,s.z,x,z)?[x,z]:null;s.trail=[];s.ck=null},
 stay=(s,o)=>{s.or={x:s.x,z:s.z,k:'post',cov:!!(o&&o.cov),st:o&&o.st!==undefined?o.st:1,end:1e9,goal:[s.x,s.z],n:0}};
function toCover(g,s,x,z,f,v){const c=cover(g,s,x,z,f.x,f.z);if(c)go(s,c.x,c.z,{cov:c.cov,st:c.st,v:v||1.25});else if(wet(x,z))stay(s,{st:2});else go(s,x,z,{st:2,v:v||1.25})}
const fearOf=(g,e)=>{let n=0,f=0;for(const s of g.m)if(e===undefined||s.el===e){n++;f+=s.sup||0}return n?f/n:0},half=(g,e)=>g.m.filter(s=>s.el===e);
const settled=(g,e)=>{for(const s of g.m)if((e===undefined||s.el===e)&&s.or&&s.or.k==='go')return false;return true};
// ---------- one decision of a squad ----------
function think(g){const now=A.time;centre(g);sense(g);g.next=now+R(...C.think);if(!g.job)return;const f=g.foe,n=g.m.length,keep=g.job.k==='hold';
 // a tank with nothing between it and us: get behind a house or wall
 if(g.tank&&g.st!=='hide'&&!(now<g.hideOk)&&!(f&&hyp(f.x-g.x,f.z-g.z)<30)){let k=0;const p=g.tank.pos;for(const s of g.m){const c=cover(g,s,s.x,s.z,p.x,p.z,true);if(c){go(s,c.x,c.z,{cov:true,st:1,v:1.35});k++}else stay(s,{st:2})}g.hideOk=now+C.hideAgain;if(k){S.hide++;g.st='hide';g.till=now+R(...C.hide);return}}
 if(g.st==='hide'){if(now<g.till)return;g.st='move';g.mark=null}
 if(f){const d=hyp(f.x-g.x,f.z-g.z);
  if(g.st!=='fight'){ // first shots: everybody down behind the nearest thing that stops a bullet
   g.st='fight';g.was=n;g.mv=-1;g.till=now+R(1.6,3.2);{const D=d||1,px=-(f.z-g.z)/D,pz=(f.x-g.x)/D;for(const s of g.m){const w=(s.gi-(n-1)/2)*3,l=(s.x-g.x)*px+(s.z-g.z)*pz,q=cl(w-l*0.4,-9,9);toCover(g,s,s.x+px*q,s.z+pz*q,f)}}return}
  if(now<g.till&&!(g.mv>=0&&settled(g,g.mv)))return;
  const foes=men(other(g.team),f.x,f.z,45),us=men(g.team,g.x,g.z,45);if(n>(g.was||0))g.was=n;
  if(n<=g.was*(1-C.broken)&&foes>us*C.outnumbered&&!(now<g.rest)){ // half of them gone and too many over there: back to the next cover, some firing
   S.back++;const D=d||1,ux=(g.x-f.x)/D,uz=(g.z-f.z)/D,l=R(...C.back);for(const s of g.m)toCover(g,s,s.x+ux*l,s.z+uz*l,f,1.35);g.was=n;g.rest=now+C.rest;g.till=now+5;g.mv=-1;return}
  const post=keep&&hyp(g.x-g.job.p.x,g.z-g.job.p.z)<55;
  if(now<g.rest||post&&d>18){ // holding: stay put, men who lie in the open look again
   g.mv=-1;g.till=now+R(2,4);for(const s of g.m)if(!s.or||s.or.k==='post'&&!s.or.cov&&(s.sup||0)<0.4&&Math.random()<0.35)toCover(g,s,s.x,s.z,f);return}
  if(d<C.close&&us>=foes*0.8){S.assault++;for(const s of g.m){const a=R(0,6.283),r=R(1,6),x=f.x+Math.sin(a)*r,z=f.z+Math.cos(a)*r;if(!wet(x,z))go(s,x,z,{st:1,v:1.4})}g.mv=-1;g.till=now+3.5;return}
  // fire and move: the half that is less pinned runs, the other fires. The machine gun half moves when it is left behind
  if(g.mv>=0){g.mv=-1;g.till=now+R(...C.pause);return}
  let e=1;const A0=half(g,0),B0=half(g,1);if(!B0.length)e=0;else if(A0.length){const D=L=>{let m=0;for(const s of L)m+=hyp(s.x-f.x,s.z-f.z);return m/L.length};if(D(A0)>D(B0)+11||fearOf(g,1)>C.pinned&&fearOf(g,0)<C.pinned*0.6)e=0}
  if(fearOf(g,e)>C.pinned){g.till=now+R(1,1.8);return} // pinned: wait for it to slacken
  const w=d>45?g.side*(g.job.k==='flank'?R(0.45,0.85):R(0.1,0.5)):0,a=Math.atan2(f.x-g.x,f.z-g.z)+w,l=Math.min(R(...C.bound),Math.max(6,d-12)),ux=Math.sin(a),uz=Math.cos(a);S.rush++;
  for(const s of e?B0.length?B0:A0:A0)toCover(g,s,s.x+ux*l+R(-2,2),s.z+uz*l+R(-2,2),f,1.3);for(const s of g.m)if(s.el!==e||!A0.length||!B0.length)s.shootT=Math.min(s.shootT,R(0,0.5));g.mv=e;g.till=now+l/4+2.2;return}
 if(g.st==='fight'){if(now<g.till)return;g.st='move';g.mark=null} // nobody left to shoot at: on with the job
 const to=g.via||g.dest,D=hyp(to[0]-g.x,to[1]-g.z);if(g.via&&D<22){g.via=null;g.mark=null;return}
 if(!g.via&&D<24){if(g.st!=='hold'||now>g.till){const fresh=g.st!=='hold';g.st='hold';g.till=now+R(14,26);const e=A.M.hq[other(g.team)],f0={x:e[0],z:e[1]};g.face=Math.atan2(e[0]-g.x,e[1]-g.z); // there: spread out behind what there is and watch
   for(const s of g.m){if(!fresh&&Math.random()<0.6)continue;const a=s.gi*1.05+R(-0.4,0.4),r=R(9,21);toCover(g,s,to[0]+Math.sin(a)*r,to[1]+Math.cos(a)*r,f0,0.9)}}return}
 // on the march: the next spot, and everyone's place around it
 g.st='move';if(g.mark&&hyp(g.mark[0]-g.x,g.mark[1]-g.z)>18&&now<g.mark[2])return;
 if(!g.nv||g.nv.to!==to)g.nv={x:0,z:0,to};g.nv.x=g.x;g.nv.z=g.z;const w=A.nav?A.nav.toward(g.nv,to):to;let dx=w[0]-g.x,dz=w[1]-g.z,l=hyp(dx,dz)||1;const k=Math.min(C.stride,l);dx/=l;dz/=l;const mx=g.x+dx*k,mz=g.z+dz*k,wary=D<150||now-(g.hot||-99)<20;g.mark=[mx,mz,now+9];g.face=Math.atan2(dx,dz);
 for(const s of g.m){const i=s.gi,sd=i%2?1:-1,r=(i+1)>>1;let a,b;if(wary){a=sd*r*C.gap*1.1;b=-r*C.gap*0.5}else{a=sd*2.2;b=-i*C.gap*0.8} // near the enemy a wedge, else two files
  b+=wary?(n>>2)*C.gap*0.5:(n-1)*C.gap*0.4;a+=R(-1.3,1.3);b+=R(-1.3,1.3);let x=mx+dz*a+dx*b,z=mz-dx*a+dz*b;if(wet(x,z)){x=mx+R(-2,2);z=mz+R(-2,2);if(wet(x,z)){x=w[0];z=w[1]}}
  const lag=(g.x-s.x)*dx+(g.z-s.z)*dz+b;go(s,x,z,{st:1,v:cl(1.08+lag*0.05,0.6,1.5)})}}
// ---------- every step: orders become what the soldier code understands ----------
function drive(s,g,dt){if(s.sup>0)s.sup=Math.max(0,s.sup-C.calm*dt);const o=s.or;if(!o){s.goal=s.goal||[s.x,s.z];return}
 if(s.hold>0.9||s.flee||s.nd)return; // something else has hold of him: a shock, a grenade
 if(o.k==='go'){const d=hyp(o.x-s.x,o.z-s.z);
  if(d<1||d<2.3&&!o.cov||A.time>o.end||o.n>3){o.k='post';if(d>2.5){o.cov=false;if(!g.foe){o.st=0}}s.cov=null;return}
  if((s.sup||0)>0.85&&d>4&&!(A.time<s.up)){s.dn=A.time+R(0.7,1.6);s.up=s.dn+3}
  if(A.time<s.dn){s.engT=1;s.cov=null;s.inCov=false;s.stance=2;s.hold=0.3;return} // thrown flat in the middle of the run, then on
  s.tacV=o.v;s.advT=0.4;s.goal=o.goal;if(d<7&&o.cov){if(!s.cov){o.n++;s.cov=[o.x,o.z];s.engT=1.5;s.stance=1}else s.engT=1.5}else{s.cov=null;s.engT=0;s.inCov=false;s.stance=0;s.hold=0}return}
 // in position
 s.tacV=1;s.goal=o.goal;if(s.st0!==undefined)s.st0=undefined;if(!g.foe&&o.st===0||!g.foe&&g.st==='move'){s.engT=0;s.stance=0;s.cov=null;s.hold=0.3;s.yaw=g.face===undefined?s.yaw:turn(s.yaw,g.face+((s.gi%3)-1)*0.7,dt);return}
 if(g.st==='fight'&&g.mv>=0&&s.el!==g.mv&&s.shootT>1.1)s.shootT=R(0.5,1.1); // covering fire while the others run
 s.engT=1.5;s.cov=null;s.hold=0.4;s.inCov=o.cov;let st=o.st;if((s.sup||0)>0.7)s.low=A.time+R(1,2.2);if(A.time<s.low)st=2;s.stance=st; // under fire he gets lower still
 if(!(s.ft&&s.ft.alive))s.yaw=turn(s.yaw,g.foe?Math.atan2(g.foe.x-s.x,g.foe.z-s.z):(g.face||0)+((s.gi%3)-1)*0.8,dt)}
const turn=(a,b,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.min(1,dt*5);
// ---------- called from units.js ----------
X.goal=s=>{const o=s.or;if(!s.goal){if(o)o.n=9;s.goal=o?o.goal:[s.x,s.z]}return true}; // true: he has his orders, no random goal
X.aim=s=>1-C.aim*Math.min(1,s.sup||0);
X.miss=(s,o)=>{if(o.foot||o.sup===undefined&&!o.tac)return;const k=s.mg?C.pinMg:C.pin;o.sup=Math.min(1,(o.sup||0)+k*(o.inCov?0.7:1));const g=o.tac;if(g){g.hot=A.time;const q=g.m[Math.random()*g.m.length|0];if(q!==o&&hyp(q.x-o.x,q.z-o.z)<8)q.sup=Math.min(1,(q.sup||0)+k*0.6)}};
X.step=function(dt){if(!on()){for(const s of A.inf)s.tac=null;Q.length=0;return}const now=A.time;if(M!==A.M||now<last){M=A.M;Q=[];nextM=0;cmd.US=cmd.GER=0;for(const k in S)S[k]=0}last=now;if(!(dt>0))return;
 if(now>=nextM){nextM=now+0.5;muster();chart()}for(const t of['US','GER'])if(now>=cmd[t]){cmd[t]=now+R(2.5,3.5);plan(t)}
 let n=0;const most=2+Math.ceil(Q.length/20);for(const g of Q){if(now<g.next)continue;g.m=g.m.filter(s=>s.alive&&s.tac===g);if(!g.m.length){g.next=now+9;continue}think(g);if(++n>=most)break}
 for(const s of A.inf){const g=s.tac;if(!g)continue;if(!free(s)){s.tac=null;continue}drive(s,g,dt)}};
X.squads=()=>Q;
X.busy=s=>!!(s.tac&&(s.tac.st==='fight'||s.or&&s.or.k==='go'&&s.or.v>1.2)); // for medics: better not call this man away
{const u0=A.updateInf;A.updateInf=function(dt){try{X.step(dt)}catch(e){console.warn('tactics',e);C.on=false;for(const s of A.inf)s.tac=null}return u0.apply(this,arguments)}} // if it ever fails, the old behaviour takes over
})(window.AH);
