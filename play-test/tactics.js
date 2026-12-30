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
 cover:14, apart:5, bound:[14,24], boundNear:[9,15], near:110, pair:[0.7,1.3], pause:[1.4,2.8], close:24, // metres to look for cover, metres of one rush, seconds between rushes, metres at which everybody goes in
 pal:0.3, pin:0.11, pinMg:0.09, calm:0.3, pinned:0.62, aim:0.45, // a near miss adds this much fear; it fades so fast a second; from here he stays down; a frightened man aims this much worse
 broken:0.5, outnumbered:1.3, back:[28,45], rest:9, // share of the squad lost and odds that make it fall back, metres back, seconds before it goes forward again
 defend:0.18, threatened:0.3, flank:0.34, raid:0.15, foot:0.75, // shares of the squads
 engage:190, waveAt:[70,135], waveMen:0.55, waveMax:26, waveRun:40, storm:46, pals:75, escort:75, // enemies farther off than this don't stop a squad that isn't being shot at; attackers gather this far out, go when this share is there or after so many seconds, run for so long; a pinned enemy is stormed from here; squads this close work together; how far a squad looks for a tank to walk behind
 lane:[34,8,60,170], step:70, crowd:16, tanks:[170,220,110], // a front of lanes: metres between two, how many beside the middle one in all, metres between the lines one behind the other, where the men who go round walk; metres to a squad's next spot in its lane; radius in which it counts the men already there; a tank gets a squad from this near, loses it beyond, and it stays beside it within
 tank:70, hide:[5,8], hideAgain:25}; // metres the flankers swing out; an enemy tank this close sends them behind something, for so long, not again for
// From the infantry manuals of the time; manual and page beside each rule in RULES.md. flank, raid: shares of the squads; storm: metres from which a beaten enemy
// is rushed; hush: men who hold a point keep quiet until the enemy is this close; slope: they hold behind a crest; mgFirst: the machine gun opens, the riflemen stay down
const DOC=A.TACTICS.DOC={US:{flank:0.34,raid:0.15,storm:46},UK:{flank:0.4,raid:0.12,storm:46},SOV:{flank:0.3,raid:0.25,storm:52},AUS:{flank:0.4,raid:0.12,storm:46},
 GER:{flank:0.34,raid:0.12,storm:42,mgFirst:4,slope:1},JPN:{flank:0.45,raid:0.2,storm:62,hush:65,slope:1},NVA:{flank:0.5,raid:0.2,storm:46,hush:55}};
const doc=t=>t==='GER'?DOC[A.era==='vn'?'NVA':A.axis==='JPN'?'JPN':'GER']:DOC[A.allies]||DOC.US;
const S={bad:0,slope:0,squads:0,rush:0,cover:0,open:0,flank:0,back:0,assault:0,hide:0,wave:0,base:0,round:0,escort:0};
const X=A.tac={stats:S};
const guest=()=>!!(A.NET&&A.NET.mode==='guest'),on=()=>C.on&&!A.range&&A.M&&!guest();
// may this file give s orders? Everybody with a special job is left alone
const free=s=>s.alive&&!s.sq&&!s.snp&&!s.ride&&!s.car&&!s.amb&&!s.gh&&!s.entry&&!s.med&&!s.down&&!s.tun&&!s.dd&&!s.nest&&!s.vm&&!s.wpFire&&!s.bun&&!s.hs&&!s.pc&&!(s.sap>A.time);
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
// ---------- attacks go in together: the squads sent at a point gather out of close range, then all run ----------
const W={US:{st:'gather',t:0,p:null},GER:{st:'gather',t:0,p:null}};
function wave(team,L,p){const w=W[team],now=A.time;if(w.p!==p){w.p=p;w.st='gather';w.t=0}if(!p)return;let all=0,here=0,t0=0;for(const g of L){if(!g.job||g.job.p!==p||g.job.k==='hold')continue;const d=hyp(g.x-p.x,g.z-p.z);if(d>330)continue;all+=g.m.length;if(d<C.waveAt[1]+12){here+=g.m.length;if(d>45)t0=1}}
 if(w.st==='go'){if(now>w.t){w.st='gather';w.t=0}return}if(!t0)return;if(!w.t)w.t=now+C.waveMax;if(here>=all*C.waveMen&&here>5||now>w.t){w.st='go';w.t=now+C.waveRun;S.wave++;for(const g of L)if(g.job&&g.job.p===p&&g.job.k!=='hold'){g.till=Math.min(g.till||0,now+R(0,1.5));g.next=now+R(0,1.2);g.mark=null;g.via=hyp(g.x-p.x,g.z-p.z)<C.waveAt[1]+12?null:g.via}}}
const going=g=>g.job&&g.job.k!=='hold'&&W[g.team].st==='go'&&W[g.team].p===g.job.p&&hyp(g.x-g.job.p.x,g.z-g.job.p.z)<C.waveAt[1]+40;
// ---------- the plan of a side: which squad does what ----------
function plan(team){const P=A.M.points,L=Q.filter(g=>g.team===team),n=L.length;if(!n)return;const o=A.homeIdx[team]===0?[0,1,2]:[2,1,0],todo=i=>A.todo?A.todo(team,i):P[i].owner!==team,want=o.filter(todo),J=[];
 const own=o.filter(i=>P[i].owner===team),hold=A.holdPt?A.holdPt(team):P[1];let left=n,fg=A.footGoal&&A.footGoal();
 const job=(p,k,c)=>{c=Math.min(left,Math.round(c));if(c>0&&p){left-=c;J.push({p,k,c,n:0})}};
 if(n>2&&own.length&&want.length){const f=own[own.length-1],nf=men(other(team),P[f].x,P[f].z,155),hot=nf>2;job(P[f],'hold',Math.max(1,n*(hot?(nf>men(team,P[f].x,P[f].z,110)*1.2?C.threatened*1.5:C.threatened):C.defend)))}
 if(fg)job(fg,P.indexOf(fg)>=0&&!todo(P.indexOf(fg))?'hold':'take',Math.max(1,left*C.foot));
 if(want.length){if(want[1]!==undefined&&n>9)job(P[want[1]],'take',n*doc(team).raid);if(n>2)job(P[want[0]],'flank',Math.max(1,left*doc(team).flank));job(P[want[0]],'take',left)}
 else if(A.modeOn&&A.modeOn())job(hold,'hold',left);
 else{const f=o[2];job(P[f],'hold',left*0.5);job(P[1],'hold',left*0.6);job(P[o[0]],'hold',left)}
 wave(team,L,want.length?P[want[0]]:null);const idle=[];for(const g of L){const q=g.job&&J.find(j=>j.p===g.job.p&&j.k===g.job.k&&j.n<j.c);if(q){q.n++;(q.u=q.u||{})[g.job.lane]=1}else idle.push(g)}
 for(const g of idle){let b=null,bs=1e9;for(const j of J){if(j.n>=j.c)continue;const d=hyp(j.p.x-g.x,j.p.z-g.z)*(1+0.5*j.n/j.c);if(d<bs){bs=d;b=j}}if(!b)b=J[0];if(!b)continue;b.n++;b.u=b.u||{};const[ax,az]=axis(team,b.p),lat=-(g.x-b.p.x)*az+(g.z-b.p.z)*ax;let l=0,ls=1e9;for(let i=0;i<b.c+2;i++){if(b.u[i])continue;const q=slot(b.k,i),v=b.k==='hold'?i:Math.abs(q.w-lat)+q.e*70;if(v<ls){ls=v;l=i}}b.u[l]=1;take(g,b,team,l)}guards(team,L)}
// A side attacks on a front. Slot 0 walks in the middle, the next ones left and right of it 34 m apart, then a second line behind the gaps, and so on. Only the middle
// squads go into the point itself; the others stop beside it, watch and fire. A squad that holds a point gets its own piece of ground around it.
const slot=(k,l)=>{if(k==='flank'){const s=l%2?1:-1;return{w:s*(C.lane[3]+(l>>1)*30),e:0}}if(k==='hold')return{w:((l*3)%7-3)*C.lane[0]*0.8,e:0};
 const n=C.lane[1]+1,e=Math.floor(l/n),i=l%n,s=i%2?1:-1;return{w:s*((i+1)>>1)*C.lane[0]+(e%2?C.lane[0]/2:0),e}};
const axis=(team,p)=>{const h=A.M.hq[team];let x=p.x-h[0],z=p.z-h[1];const L=hyp(x,z)||1;return[x/L,z/L]};
function take(g,j,team,lane){const p=j.p,[dx,dz]=axis(team,p),q=slot(j.k,lane),w=q.w+R(-5,5);g.side=w<0?-1:1;g.job={p,k:j.k,lane,w};g.dest=null;g.via=null;let ox,oz; // ox to the left of the way there, oz forward
 if(j.k==='hold'){const r=lane?lane<6?46:lane<13?78:105:0,a=lane<6?(lane-3)*0.95:lane<13?(lane-9)*0.62:(lane-16)*0.5;ox=Math.sin(a)*r;oz=Math.cos(a)*r*0.9}
 else if(j.k==='flank'){ox=Math.sign(w)*30;oz=8}
 else if(!q.e&&Math.abs(q.w)<40||q.e===1&&Math.abs(q.w)<20){ox=w*0.65;oz=q.e?-20:lane*7-6}
 else{ox=w;oz=-Math.abs(w)*0.3-q.e*C.lane[2]*0.6}
 for(let k=1;k>0&&!g.dest;k-=0.25){const x=p.x+(-dz*ox+dx*oz)*k,z=p.z+(dx*ox+dz*oz)*k;if(!wet(x,z))g.dest=[x,z]}if(!g.dest)g.dest=[p.x,p.z];
 if(j.k==='flank')S.flank++;if(g.st==='hold')g.st='move';g.mark=null}
// the next spot in the squad's own lane, or null when it is close enough to go straight to its place. Goes a little to the side of men who are there already
function laneSpot(g){const j=g.job,p=j.p,[dx,dz]=axis(g.team,p),a=(g.x-p.x)*dx+(g.z-p.z)*dz,b=-(g.x-p.x)*dz+(g.z-p.z)*dx,end=j.k==='flank'?-25:-95;if(a>end-15||hyp(g.dest[0]-g.x,g.dest[1]-g.z)<100)return null;
 let best=null,bs=1e9;for(let k=0;k<3&&!best;k++)for(const o of[0,24,-24]){const A2=Math.min(end,a+C.step+k*30),B=b+cl(j.w-b,-55,55)+o,x=p.x+dx*A2-dz*B,z=p.z+dz*A2+dx*B;if(wet(x,z))continue;const v=men(g.team,x,z,C.crowd)+Math.abs(o)*0.08;if(v<bs){bs=v;best=[x,z]}}return best}
// a squad for every tank: the nearest one that attacks. It keeps the tank until one of them is gone
function guards(team,L){for(const g of L){const t=g.esc;if(t&&(!t.alive||hyp(t.pos.x-g.x,t.pos.z-g.z)>C.tanks[1]||g.m.length<3||g.job&&g.job.k==='hold'))g.esc=null}
 for(const t of A.tanks){if(!t.alive||t.team!==team||t.foot||t.v.apc||L.some(g=>g.esc===t))continue;let b=null,bd=C.tanks[0];for(const g of L){if(g.esc||!g.job||g.job.k==='hold'||g.m.length<4)continue;const d=hyp(t.pos.x-g.x,t.pos.z-g.z);if(d<bd){bd=d;b=g}}if(b){b.esc=t;b.mark=null;b.escT=0;S.escort++}}}
// ---------- cover: behind something, on the side away from fx,fz, close to x,z ----------
const near=[];let rays=0;
const taken=(g,x,z,s)=>{for(const q of g.m)if(q!==s&&(q.or?hyp(q.or.x-x,q.or.z-z):hyp(q.x-x,q.z-z))<C.apart)return true;for(const q of A.crowd.around(x,z))if(q!==s&&q.alive&&q.team===g.team&&(q.or?hyp(q.or.x-x,q.or.z-z):hyp(q.x-x,q.z-z))<4)return true;return A.crowd.taken(x,z,s)};
function cover(g,s,x,z,fx,fz,hide){A.solidsNear(x,z,C.cover,near);let b=null,bs=1e9;const L=[];for(const o of near){if(o.hy<0.4||o.r>40)continue;const gy=A.H(o.x,o.z),top=o.y+o.hy-gy;if(top<0.7)continue;
  let ex=o.x-fx,ez=o.z-fz,el=hyp(ex,ez)||1;ex/=el;ez/=el;const lone=o.r<1.1&&near.length<3?5:0,put=(lx,lz,tall)=>{const cx=o.x+lx*o.c+lz*o.s,cz=o.z-lx*o.s+lz*o.c,d=hyp(cx-x,cz-z),left=tall&&(cx-o.x)*ez-(cz-o.z)*ex<0;if(d<C.cover)L.push([d+(tall?1.5:0)+(left?2.5:0)+lone,cx,cz,tall])},lx=ex*o.c-ez*o.s,lz=ex*o.s+ez*o.c,sx=Math.sign(lx)||1,sz=Math.sign(lz)||1; // his side, in the thing's own axes
  if(top>1.45&&!hide){const m=0.75,ax=Math.abs(lx)*o.hz>Math.abs(lz)*o.hx; // tall: at the corners of the far side, to lean out and fire
   if(ax)for(const w of[-1,1])put(sx*(o.hx+m),w*(o.hz-0.1),1);else for(const w of[-1,1])put(w*(o.hx-0.1),sz*(o.hz+m),1)}
  else{const ax=Math.abs(lx)*o.hz>Math.abs(lz)*o.hx,e=ax?o.hz:o.hx,n=Math.min(3,Math.floor(e/1.8));for(let k=-n;k<=n;k++)if(ax)put(sx*(o.hx+0.7),k*1.8,0);else put(k*1.8,sz*(o.hz+0.7),0)}}
 if(A.holeCover)A.holeCover(x,z,fx,fz,C.cover,L);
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
const go=(s,x,z,o)=>{const q=o||{};s.or={x,z,k:'go',at:q.at||0,cov:!!q.cov,st:q.st===undefined?1:q.st,v:q.v||1,end:A.time+3+hyp(x-s.x,z-s.z)/2.6,goal:[x,z],n:0};s.wp=open(s.x,s.z,x,z)?[x,z]:null;s.trail=[];s.ck=null},
 stay=(s,o)=>{s.or={x:s.x,z:s.z,k:'post',cov:!!(o&&o.cov),st:o&&o.st!==undefined?o.st:1,end:1e9,goal:[s.x,s.z],n:0}};
function toCover(g,s,x,z,f,v,at){const c=cover(g,s,x,z,f.x,f.z);if(c)go(s,c.x,c.z,{cov:c.cov,st:c.st,v:v||1.25,at});else if(wet(x,z))stay(s,{st:2});else go(s,x,z,{st:2,v:v||1.25})}
// how frightened the men around the enemy we know of look: they have stopped firing
const fearThere=(g,f)=>{let n=0,k=0;for(const s of T0[other(g.team)])if(s.alive&&hyp(s.x-f.x,s.z-f.z)<16){n++;k+=s.sup||0}return n?k/n:0};
const engaged=(g,f,run,keep)=>{if(keep)return true;const d=hyp(f.x-g.x,f.z-g.z),hot=A.time-(g.hot||-99)<5;return g.st==='fight'?d<C.engage*1.3||hot:d<C.engage*(run?0.7:1)||hot&&fearOf(g)>(run?0.2:0.05)};
const fearOf=(g,e)=>{let n=0,f=0;for(const s of g.m)if(e===undefined||s.el===e){n++;f+=s.sup||0}return n?f/n:0},half=(g,e)=>g.m.filter(s=>s.el===e);
const settled=(g,e)=>{for(const s of g.m)if((e===undefined||s.el===e)&&s.or&&s.or.k==='go')return false;return true};
// a place near x,z that far guns can't see but whose own near ground can be covered: just behind a rise
function crest(x,z,f){let b=null,bs=0;const L=hyp(f.x-x,f.z-z)||1,ux=(f.x-x)/L,uz=(f.z-z)/L;for(let i=0;i<12;i++){const a=i*0.524,d=i%3*13+8,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(wet(X,Z))continue;const y=A.H(X,Z);let top=-99,at=0;for(let k=12;k<=60;k+=8){const h=A.H(X+ux*k,Z+uz*k);if(h>top){top=h;at=k}}const v=top-y;if(at>=20&&v>1.3&&v<9){const s=Math.min(v,3)-d*0.03;if(s>bs){bs=s;b=[X,Z]}}}return b}
// ---------- one decision of a squad ----------
function think(g){const now=A.time;centre(g);sense(g);g.next=now+R(...C.think);if(!g.job)return;const f=g.foe,n=g.m.length,keep=g.job.k==='hold';
 // a tank with nothing between it and us: get behind a house or wall
 if(g.tank&&g.st!=='hide'&&!(now<g.hideOk)&&!(f&&hyp(f.x-g.x,f.z-g.z)<30)){let k=0;const p=g.tank.pos;for(const s of g.m){const c=cover(g,s,s.x,s.z,p.x,p.z,true);if(c){go(s,c.x,c.z,{cov:true,st:1,v:1.35});k++}else stay(s,{st:2})}g.hideOk=now+C.hideAgain;if(k){S.hide++;g.st='hide';g.till=now+R(...C.hide);return}}
 if(g.st==='hide'){if(now<g.till)return;g.st='move';g.mark=null}
 const run=going(g);
 if(f&&engaged(g,f,run,keep)){const d=hyp(f.x-g.x,f.z-g.z);
  if(g.st!=='fight'){ // first shots: everybody down behind the nearest thing that stops a bullet
   g.st='fight';g.was=n;g.mgT=doc(g.team).mgFirst&&g.m[0].mg&&hyp(f.x-g.x,f.z-g.z)>60?now+doc(g.team).mgFirst:0;g.mv=-1;g.till=now+R(1.6,3.2);{const D=d||1,px=-(f.z-g.z)/D,pz=(f.x-g.x)/D;for(const s of g.m){const w=(s.gi-(n-1)/2)*6,l=(s.x-g.x)*px+(s.z-g.z)*pz,q=cl(w-l*0.5,-16,16);toCover(g,s,s.x+px*q,s.z+pz*q,f)}}return}
  if(now<g.till&&!(g.mv>=0&&settled(g,g.mv)))return;
  const foes=men(other(g.team),f.x,f.z,45),us=men(g.team,g.x,g.z,45);if(n>(g.was||0))g.was=n;
  if(n<=g.was*(1-C.broken)&&foes>us*C.outnumbered&&!(now<g.rest)){ // half of them gone and too many over there: back to the next cover, some firing
   S.back++;const D=d||1,ux=(g.x-f.x)/D,uz=(g.z-f.z)/D,l=R(...C.back);for(const s of g.m)toCover(g,s,s.x+ux*l,s.z+uz*l,f,1.35);g.was=n;g.rest=now+C.rest;g.till=now+5;g.mv=-1;return}
  const post=keep&&hyp(g.x-g.dest[0],g.z-g.dest[1])<45;
  if(now<g.rest||post&&d>18){ // holding: stay put, men who lie in the open look again
   g.mv=-1;g.till=now+R(2,4);for(const s of g.m)if(!s.or||s.or.k==='post'&&!s.or.cov&&(s.sup||0)<0.4&&Math.random()<0.35)toCover(g,s,s.x,s.z,f);return}
  {const e=fearThere(g,f);const others=Q.filter(q=>q!==g&&q.team===g.team&&now<q.asT&&q.foe&&hyp(q.foe.x-f.x,q.foe.z-f.z)<30).length;if(others<2&&(d<C.close&&us>=foes*0.8||d<doc(g.team).storm&&(e>0.45&&us>=foes*0.7||run&&us>=foes))){S.assault++;g.asT=now+6;for(const s of g.m){const a=s.gi*1.05+R(-0.4,0.4),r=R(4,13),x=f.x+Math.sin(a)*r,z=f.z+Math.cos(a)*r;if(!wet(x,z))go(s,x,z,{st:1,v:1.4})}g.mv=-1;g.till=now+3.5+d*0.08;return}}
  // another of our squads is in the same fight: the nearer one with a machine gun pins them down, the other goes round on its own side
  let base=false,round=0;if(!keep){for(const q of Q){if(q===g||q.team!==g.team||q.st!=='fight'||!q.foe||hyp(q.x-g.x,q.z-g.z)>C.pals||hyp(q.foe.x-f.x,q.foe.z-f.z)>45)continue;const dq=hyp(q.x-q.foe.x,q.z-q.foe.z),v=(q.m[0].mg?18:0)-dq,m=(g.m[0].mg?18:0)-d;if(v>m||v===m&&q.id<g.id){const c=(q.x-f.x)*(g.z-f.z)-(q.z-f.z)*(g.x-f.x);round=c>0?1:-1}else base=true}
   if(round)base=false;if(base&&!run&&d<150&&g.mv<0&&(g.baseN=(g.baseN||0)+1)<5){S.base++;for(const s of g.m)s.shootT=Math.min(s.shootT,R(0,0.7));g.till=now+R(2,3.2);return}if(!base||g.baseN>=5)g.baseN=0;if(round)S.round++}
  // fire and move: the half that is less pinned runs, the other fires. The machine gun half moves when it is left behind
  if(g.mv>=0){g.mv=-1;g.till=now+R(...C.pause);return}
  let e=1;const A0=half(g,0),B0=half(g,1);if(!B0.length)e=0;else if(A0.length){const D=L=>{let m=0;for(const s of L)m+=hyp(s.x-f.x,s.z-f.z);return m/L.length};if(D(A0)>D(B0)+11||fearOf(g,1)>C.pinned&&fearOf(g,0)<C.pinned*0.6)e=0}
  if(fearOf(g,e)>C.pinned){g.till=now+R(1,1.8);return} // pinned: wait for it to slacken
  const w=d>45?(round?round*R(0.6,1):g.side*(g.job.k==='flank'?R(0.45,0.85):run?R(0,0.25):R(0.1,0.5))):0,a0=Math.atan2(f.x-g.x,f.z-g.z)+w,l=Math.min(R(...(d<C.near?C.boundNear:C.bound))*(run?1.35:d>90&&us>=foes?1.25:1),Math.max(6,d-12)),a=[0,0.5,-0.5,0.95,-0.95].map(q=>[a0+q,men(g.team,g.x+Math.sin(a0+q)*l,g.z+Math.cos(a0+q)*l,13)+Math.abs(q)*3]).sort((p,q)=>p[1]-q[1])[0][0],ux=Math.sin(a),uz=Math.cos(a);S.rush++;
  // never leave cover for a place without any, unless the enemy's fire is beaten down
  const go1=e?B0.length?B0:A0:A0,beaten=us>=foes*1.5||fearThere(g,f)>0.4||(g.stuckN||0)>2;let ok=0;const P0=go1.map(s=>{const x=s.x+ux*l+R(-2,2),z=s.z+uz*l+R(-2,2),c=cover(g,s,x,z,f.x,f.z);if(c&&c.cov)ok++;return [s,c,x,z]});
  if(!beaten&&ok<go1.length/2){S.bad++;S.rush--;g.stuckN=(g.stuckN||0)+1;g.side=-g.side;for(const s of g.m)s.shootT=Math.min(s.shootT,R(0,0.8));g.till=now+R(1.2,2.2);return}g.stuckN=0;
  let last=0;P0.forEach(([s,c,x,z],i)=>{const at=now+(i>>1)*R(...C.pair);last=at-now;if(!beaten&&!(c&&c.cov))return;if(c)go(s,c.x,c.z,{cov:c.cov,st:c.st,v:1.3,at});else if(!wet(x,z))go(s,x,z,{st:2,v:1.3,at})});for(const s of g.m)if(s.el!==e||!A0.length||!B0.length)s.shootT=Math.min(s.shootT,R(0,0.5));g.mv=e;g.till=now+l/4+2.2+last;return}
 if(g.st==='fight'){if(now<g.till)return;g.st='move';g.mark=null} // nobody left to shoot at: on with the job
 if(!g.via&&!(now<g.viaT)){g.viaT=now+2;g.via=laneSpot(g)}const to=g.via||g.dest,D=hyp(to[0]-g.x,to[1]-g.z);if(g.via&&D<24){g.via=null;g.viaT=0;g.mark=null;g.next=now;return}
 if(!g.via&&D<24){if(g.st!=='hold'||now>g.till){const fresh=g.st!=='hold';g.st='hold';g.till=now+R(14,26);const e=A.M.hq[other(g.team)],f0={x:e[0],z:e[1]};g.face=Math.atan2(e[0]-g.x,e[1]-g.z);if(fresh&&keep&&doc(g.team).slope){const q=crest(to[0],to[1],f0);if(q&&hyp(q[0]-g.job.p.x,q[1]-g.job.p.z)<42){S.slope++;to[0]=q[0];to[1]=q[1]}} // there: spread out behind what there is and watch
   for(const s of g.m){if(!fresh&&Math.random()<0.6)continue;const a=s.gi*1.05+R(-0.4,0.4),r=R(8,17);toCover(g,s,to[0]+Math.sin(a)*r,to[1]+Math.cos(a)*r,f0,0.9)}}return}
 // the start line: wait for the others in cover, facing the point
 {const j=g.job,p=j.p,dp=hyp(p.x-g.x,p.z-g.z);if(j.k==='take'&&W[g.team].p===p&&W[g.team].st==='gather'&&dp>C.waveAt[0]&&dp<C.waveAt[1]){if(g.st!=='wait'){g.st='wait';g.face=Math.atan2(p.x-g.x,p.z-g.z);for(const s of g.m)toCover(g,s,s.x+R(-3,3),s.z+R(-3,3),p,1.1)}return}if(g.st==='wait'){g.st='move';g.mark=null}}
 // on the march: the next spot, and everyone's place around it
 g.st='move';if(g.mark&&hyp(g.mark[0]-g.x,g.mark[1]-g.z)>18&&now<g.mark[2])return;
 if(!g.nv||g.nv.to!==to)g.nv={x:0,z:0,to};g.nv.x=g.x;g.nv.z=g.z;let w=A.nav?A.nav.toward(g.nv,to):to,tk=null;{const t=g.esc;if(t&&t.alive&&hyp(t.pos.x-g.x,t.pos.z-g.z)<C.tanks[2])tk=t}
 if(tk&&!(tk.speed>0.8)){g.tk=tk;if(now<g.escT)return;g.escT=now+R(7,11);const f=tk.forward(),e=A.M.hq[other(g.team)],f0=g.foe||{x:e[0],z:e[1]};g.face=Math.atan2(f0.x-tk.pos.x,f0.z-tk.pos.z); // it stands: the squad lies left and right of it and watches its sides
  for(const s of g.m){const a=(s.gi%2?1:-1)*(tk.r+4+(s.gi>>1)*6),b=2-(s.gi>>1)*4;toCover(g,s,tk.pos.x-f.z*a+f.x*b,tk.pos.z+f.x*a+f.z*b,f0,1.1)}return}
 if(tk){const f=tk.forward(),h=2,x=tk.pos.x+f.x*(tk.speed*2.2-h),z=tk.pos.z+f.z*(tk.speed*2.2-h);if(wet(x,z))tk=null;else w=[x,z]}g.tk=tk;let dx=w[0]-g.x,dz=w[1]-g.z,l=hyp(dx,dz)||1;const k=Math.min(C.stride,l);dx/=l;dz/=l;const mx=g.x+dx*k,mz=g.z+dz*k,wary=!A.nav||!A.nav.on()||hyp(g.dest[0]-g.x,g.dest[1]-g.z)<230||now-(g.hot||-99)<20;g.mark=[mx,mz,now+(tk?1.6:9)];g.face=Math.atan2(dx,dz);
 for(const s of g.m){const i=s.gi,sd=i%2?1:-1,r=(i+1)>>1;let a,b;if(tk){a=sd*(tk.r+2+r*2);b=-r*5}else if(wary){a=sd*r*C.gap*1.1;b=-r*C.gap*0.5}else{a=sd*3;b=-i*C.gap*0.9} // near the enemy a wedge, else two files
  if(!tk)b+=wary?(n>>2)*C.gap*0.5:(n-1)*C.gap*0.4;if(!tk){a+=R(-1.3,1.3);b+=R(-1.3,1.3)}let x=mx+dz*a+dx*b,z=mz-dx*a+dz*b;if(wet(x,z)){x=mx+R(-2,2);z=mz+R(-2,2);if(wet(x,z)){x=w[0];z=w[1]}}
  const lag=(g.x-s.x)*dx+(g.z-s.z)*dz+b;go(s,x,z,{st:1,v:cl(1.08+lag*0.05,0.6,1.5)})}}
// ---------- every step: orders become what the soldier code understands ----------
function drive(s,g,dt){if(s.sup>0)s.sup=Math.max(0,s.sup-C.calm*dt);const o=s.or;if(!o){s.goal=s.goal||[s.x,s.z];return}
 if(s.hold>0.9||s.flee||s.nd)return; // something else has hold of him: a shock, a grenade
 if(o.k==='go'&&A.time<o.at){s.engT=1.5;s.cov=null;s.hold=0.3;return} // his turn comes
 if(o.k==='go'){const d=hyp(o.x-s.x,o.z-s.z);
  if(d<1||d<2.3&&!o.cov||A.time>o.end||o.n>3){o.k='post';if(d>2.5){o.cov=false;if(!g.foe){o.st=0}}s.cov=null;return}
  if((s.sup||0)>0.85&&d>4&&!(A.time<s.up)){s.dn=A.time+R(0.7,1.6);s.up=s.dn+3}
  if(A.time<s.dn){s.engT=1;s.cov=null;s.inCov=false;s.stance=2;s.hold=0.3;return} // thrown flat in the middle of the run, then on
  s.tacV=o.v;if(A.time>(s.gapT||0)){s.gapT=A.time+0.3;const L=d||1,vx=(o.x-s.x)/L,vz=(o.z-s.z)/L;s.gapK=1;for(const q of A.crowd.around(s.x,s.z)){if(q===s||!q.alive||q.team!==s.team)continue;const ax=q.x-s.x,az=q.z-s.z,p=ax*vx+az*vz;if(p>0.1&&ax*ax+az*az<16)s.gapK=0.5}}s.tacV*=s.gapK;s.advT=0.4;s.goal=o.goal;if(d<7&&o.cov){if(!s.cov){o.n++;s.cov=[o.x,o.z];s.engT=1.5;s.stance=1}else s.engT=1.5}else{s.cov=null;s.engT=0;s.inCov=false;s.stance=0;s.hold=0}return}
 // in position
 s.tacV=1;s.goal=o.goal;if(s.st0!==undefined)s.st0=undefined;if(!g.foe&&o.st===0||!g.foe&&g.st==='move'){s.engT=0;s.stance=0;s.cov=null;s.hold=0.3;s.yaw=g.face===undefined?s.yaw:turn(s.yaw,g.face+((s.gi%3)-1)*0.7,dt);return}
 if(g.st==='fight'&&g.mv>=0&&s.el!==g.mv&&s.shootT>1.1)s.shootT=R(0.5,1.1); // covering fire while the others run
 const D=doc(g.team);if(D.hush&&g.job&&g.job.k==='hold'&&A.time-(g.hot||-99)>8&&!(g.foe&&hyp(g.foe.x-s.x,g.foe.z-s.z)<D.hush)||A.time<g.mgT&&!s.mg){s.shootT=Math.max(s.shootT,0.6);s.burst=0}
 s.engT=1.5;s.cov=null;s.hold=0.4;s.inCov=o.cov;let st=o.st;if(s.burst>0||s.shootT<0.55)s.upT=A.time+0.5;else if(st===1&&o.cov&&!s.mg&&(s.sup||0)>0.15&&!(A.time<s.upT))st=2; // up to fire, down behind it again
 if((s.sup||0)>0.7)s.low=A.time+R(1,2.2);if(A.time<s.low)st=2;s.stance=st; // under fire he gets lower still
 if(!(s.ft&&s.ft.alive))s.yaw=turn(s.yaw,g.foe?Math.atan2(g.foe.x-s.x,g.foe.z-s.z):(g.face||0)+((s.gi%3)-1)*0.8,dt)}
const turn=(a,b,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.min(1,dt*5);
// ---------- called from units.js ----------
X.goal=s=>{const o=s.or;if(!s.goal){if(o)o.n=9;s.goal=o?o.goal:[s.x,s.z]}return true}; // true: he has his orders, no random goal
X.aim=s=>1-C.aim*Math.min(1,s.sup||0);
X.miss=(s,o)=>{if(o.foot||o.sup===undefined&&!o.tac)return;const k=s.mg?C.pinMg:C.pin;o.sup=Math.min(1,(o.sup||0)+k*(o.inCov?0.7:1));const g=o.tac;if(g){g.hot=A.time;const q=g.m[Math.random()*g.m.length|0];if(q!==o&&hyp(q.x-o.x,q.z-o.z)<8)q.sup=Math.min(1,(q.sup||0)+k*0.6)}};
X.step=function(dt){if(!on()){for(const s of A.inf)s.tac=null;Q.length=0;return}const now=A.time;if(M!==A.M||now<last){M=A.M;Q=[];nextM=0;cmd.US=cmd.GER=0;for(const k of['US','GER']){W[k].p=null;W[k].st='gather';W[k].t=0}for(const k in S)S[k]=0}last=now;if(!(dt>0))return;
 if(now>=nextM){nextM=now+0.5;muster();chart()}for(const t of['US','GER'])if(now>=cmd[t]){cmd[t]=now+R(2.5,3.5);plan(t)}
 let n=0;const most=2+Math.ceil(Q.length/20);for(const g of Q){if(now<g.next)continue;g.m=g.m.filter(s=>s.alive&&s.tac===g);if(!g.m.length){g.next=now+9;continue}think(g);if(++n>=most)break}
 for(const s of A.inf){const g=s.tac;if(!g)continue;if(!free(s)){s.tac=null;continue}drive(s,g,dt)}};
// a man falls: the squad knows it is under fire, and the men beside him get down
{const k0=A.killInf;A.killInf=function(s){const g=s&&s.alive&&s.tac;if(g&&C.on){g.hot=A.time;for(const q of g.m)if(q!==s&&hyp(q.x-s.x,q.z-s.z)<18)q.sup=Math.min(1,(q.sup||0)+C.pal)}return k0.apply(this,arguments)}}
X.squads=()=>Q;X.waves=W;
X.busy=s=>!!(s.tac&&(s.tac.st==='fight'||s.or&&s.or.k==='go'&&s.or.v>1.2)); // for medics: better not call this man away
{const u0=A.updateInf;A.updateInf=function(dt){try{X.step(dt)}catch(e){console.warn('tactics',e);C.on=false;for(const s of A.inf)s.tac=null}return u0.apply(this,arguments)}} // if it ever fails, the old behaviour takes over
})(window.AH);
