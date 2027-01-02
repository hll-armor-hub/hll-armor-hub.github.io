// Where men come from (Kevin, 12-29: "infantry needs to spawn from some where realistic instead of out of thin air"): house doors that open, bunkers,
// trenches and foxholes they climb out of, trucks and half-tracks that drive up, and, out of everybody's sight, the tree line. Hueys, APCs, landing craft
// and tunnels (tunnels.js) keep their own code. Loaded after ac130.js (and crowd.js), before ui.js. All numbers in C. Friends: see NOTES.md, "online".
(function(A){
const T=window.THREE,hyp=Math.hypot,R=(a,b)=>a+Math.random()*(b-a),cl=A.clamp,other=t=>t==='US'?'GER':'US';
const C={reach:135,far:280,man:45,tank:60,look:170,gap:0.7,open:0.35,heat:40, // metres: how far from the fight's own side to look, enemies closer than man/tank close an entrance, seen from up to look; seconds: between two men, door swing, how long a deadly door is left alone
 doors:12,show:230, // doors drawn at once, and how far away
 truckEvery:[95,150],first:[20,60],speed:12,run:330,truckHp:90,wreck:45,men:[3,6]};
const N=A.ENTRY={C,list:[],cars:[],pend:{US:0,GER:0},st:{door:0,bunker:0,trench:0,hole:0,truck:0,trees:0,edge:0,none:0}};
let M=null,Q=[],seq=0;
// ---------- the entrances of a map, in building order: the same list for everyone in a shared match ----------
// where the way out of a bunker is: by strength, [across, side, width, height, painted already]
const BUNK={3600:[2.1,-1,1,1.6,1],4200:[0,-1,1.1,1.9,0],5000:[0,-1,1.1,1.5,0]};
function dry(x,z){return !A.isWater(x,z)&&!A.isMarsh(x,z)&&!A.indoors(x,z,0.5)&&Math.abs(x)<A.HALF-12&&Math.abs(z)<A.HALF-12}
function put(k,o,lx,lz,s,w,h,c,up){const x=o.x+lx*o.c+lz*o.s,z=o.z-lx*o.s+lz*o.c,nx=o.s*s,nz=o.c*s;if(!dry(x+nx*1.4,z+nz*1.4)||!dry(x+nx*2.8,z+nz*2.8))return;add({k,o,x,z,nx,nz,w,h,c,up:up||0})}
function add(e){e.i=N.list.length;e.free=0;e.op=0;e.till=0;e.hot=0;e.used=-99;e.y=A.H(e.x,e.z);N.list.push(e);return e}
N.add=e=>add(Object.assign({nx:0,nz:1,w:1,h:1.5,up:0},e)); // for other files: {k:'hole',x,z,nx,nz}
function scan(){M=A.M;N.list=[];Q=[];N.pend.US=N.pend.GER=0;for(const c of N.cars)drop(c);N.cars=[];for(const t of['US','GER'])next[t]=R(...C.first);roads=null;pool.length=0;
 for(const o of A.solids){if(o.fwd||o.tower)continue;
  if(o.door)for(const d of o.door)put('door',o,d[0],d[1],Math.sign(d[1])||1,d[2],d[3],d[4],d[5]);
  else if(o.bk){if(o.max!==4200)continue;const q=o.bk,up=q.F-A.H(o.x+(q.W/2-1.5)*o.c-o.hz*o.s,o.z-(q.W/2-1.5)*o.s-o.hz*o.c);put('bunker',o,q.W/2-1.5,-o.hz,-1,1.2,2.1,null,up>0.3?up:0)}
  else if(o.kind==='bunker'&&BUNK[o.max]&&!o.cover){const b=BUNK[o.max];put('bunker',o,b[0],b[1]*o.hz,b[1],b[2],b[3],b[4]?null:0)}
  else if(o.kind==='wall'&&o.max===300&&Math.abs(o.hx-1.3)<0.01){for(const s of[-1,1]){const x=o.x+s*o.s*(o.hz+0.7),z=o.z+s*o.c*(o.hz+0.7);if(dry(x,z)&&dry(x+s*o.s*1.4,z+s*o.c*1.4)){add({k:'hole',o,x,z,nx:s*o.s,nz:s*o.c,w:1,h:1,up:0});break}}}}
 for(const t of M.trenches||[]){let left=8;for(let i=0;i<t.length-1;i++){const a=t[i],b=t[i+1],L=hyp(b[0]-a[0],b[1]-a[1]);if(L<1)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;for(;left<L;left+=16){const x=a[0]+dx*left,z=a[1]+dz*left;for(const s of[1,-1]){const nx=-dz*s,nz=dx*s;if(dry(x,z)&&dry(x+nx*1.5,z+nz*1.5)&&dry(x+nx*2.6,z+nz*2.6)){add({k:'trench',x,z,nx,nz,w:1,h:1,up:0});break}}}left-=L}}}
N.ready=()=>{if(A.M&&M!==A.M)scan();return N.list};
// ---------- who can see it ----------
let cam=null;const fr=new T.Frustum(),pm=new T.Matrix4(),sp=new T.Sphere(new T.Vector3(),4);
N.foes=()=>[];N.eyes=()=>[]; // friends: net.js returns [{x,y,z},...] here, each friend looks every way at once
function seen(x,z){const y=A.H(x,z)+1.3,c=A.camPos,look=(e)=>{for(let i=1;i<12;i++){const k=i/12;if(A.H(e.x+(x-e.x)*k,e.z+(z-e.z)*k)>e.y+(y-e.y)*k+0.3)return false}return A.wallHit(e.x,e.y,e.z,x,y,z)<0};
 for(const e of N.eyes()){const d=hyp(e.x-x,e.z-z);if(d<14||d<260&&look(e))return true}
 if(!c||!cam)return false;const d=hyp(c.x-x,c.z-z);if(d<14)return true;if(d>520)return false;pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);sp.center.set(x,y,z);return fr.intersectsSphere(sp)&&look(c)}
N.seen=seen;
{const c0=A.cullVeg;if(c0)A.cullVeg=function(c){cam=c;return c0.apply(this,arguments)}}
// an enemy too close, or one who looks straight at it
function safe(team,x,z,man){const y=A.H(x,z)+1.3,near=[];for(const s of A.inf){if(!s.alive||s.team===team)continue;const d=hyp(s.x-x,s.z-z);if(d<man)return false;if(d<C.look)near.push([d,s.x,s.y+1.4,s.z])}
 const p=A.player;for(const t of A.tanks.concat(p&&p.foot?[p]:[],N.foes())){if(!t.alive||t.team===team)continue;const d=hyp(t.pos.x-x,t.pos.z-z);if(d<(t.foot?man:C.tank))return false;if(d<C.look*1.4)near.push([d*0.6,t.pos.x,t.pos.y+(t.foot?1.5:2.3),t.pos.z])}
 near.sort((a,b)=>a[0]-b[0]);for(let i=0;i<Math.min(7,near.length);i++){const q=near[i];if(A.wallHit(q[1],q[2],q[3],x,y,z)<0)return false}
 for(const s of A.M.points)if(s.owner===other(team)&&hyp(s.x-x,s.z-z)<70)return false;return true}
const good=(e,team)=>(!e.o||e.o.alive&&!e.o.stage)&&A.time>=e.hot;
// the best way in for a side near x, z. o: reach, man (closest enemy allowed), to (a door that faces this way is better), max men already waiting
N.pick=function(team,x,z,o){o=o||{};const h=A.M.hq[team],g=A.M.hq[other(team)],L=[],r=o.reach||C.reach;for(const e of N.ready()){const d=hyp(e.x-x,e.z-z);if(d>r||!good(e,team)||o.keep&&hyp(e.x-o.to.x,e.z-o.to.z)<o.keep||hyp(e.x-h[0],e.z-h[1])>hyp(e.x-g[0],e.z-g[1])+120)continue;const w=e.free-A.time;if(w>4)continue;
  let c=d+Math.max(0,w)*25+(A.time-e.used<12?25:0)+Math.random()*(o.calm?8:45);if(o.to){const l=hyp(o.to.x-e.x,o.to.z-e.z)||1;c-=35*(e.nx*(o.to.x-e.x)+e.nz*(o.to.z-e.z))/l}L.push([c,e])}
 L.sort((a,b)=>a[0]-b[0]);for(let i=0;i<Math.min(14,L.length);i++){const e=L[i][1];if(safe(team,e.x+e.nx*2,e.z+e.nz*2,o.man||C.man))return e}return null};
// ---------- sending a man out ----------
// fn(s) runs when he appears; s0: a man who is already in the fight and joins it again here
N.send=function(e,team,fn,s0,extra){const at=Math.max(A.time+C.open,e.free);e.free=at+C.gap;e.used=A.time;e.till=e.free+0.7;Q.push({e,team,at,fn,s0,extra});if(s0)s0.sent=at+2;if(!s0&&!extra)N.pend[team]++;if(N.onSend)N.onSend(e.i,team,at);return at};
function place(s,x,y,z,yaw){s.x=x;s.z=z;s.y=y;s.yaw=yaw;if(s.mesh){s.mesh.position.set(x,y,z);s.mesh.rotation.set(0,yaw,0)}}
function clear(s){s.goal=s.wp=s.cov=s.ck=s.ft=null;s.trail=[];s.burst=0;s.engT=0;s.stance=0;s.hold=0;s.inCov=false;s.navP=null;s.shootT=R(0.9,2)}
function start(q){const e=q.e;if(!q.s0&&!q.extra)N.pend[q.team]=Math.max(0,N.pend[q.team]-1);if(q.s0&&(!q.s0.alive||q.s0.pc||q.s0.dd||q.s0.nest||q.s0.ride||q.s0.car||q.s0.down||q.s0.med))return;
 // the house fell or an enemy stands at the door by now: another way in
 if(!good(e)||!q.again&&!safe(q.team,e.x+e.nx*2,e.z+e.nz*2,14)){const b=!q.again&&N.pick(q.team,e.x,e.z,{reach:C.far});if(b){N.send(b,q.team,q.fn,q.s0,q.extra);Q[Q.length-1].again=1}else if(!q.s0)hidden(q.team,1,q.fn);return}
 const s=q.s0||A.spawnInf(q.team);if(!s)return;N.st[e.k]=(N.st[e.k]||0)+1;clear(s);s.from=e;s.outT=A.time;s.entry={k:e.k,t:0,x:e.x,z:e.z,nx:e.nx,nz:e.nz,up:e.up};move(s,0);if(q.fn)q.fn(s)}
// one step of a man on his way out; true while it lasts
const LEN={door:0.95,bunker:0.95,hole:0.85,trench:0.85,jump:0.55};
function pose(n){const T0=LEN[n.k]||0.9,k=Math.min(1,n.t/T0);let d,y=0;
 if(n.k==='door'||n.k==='bunker'){d=-0.75+(n.up?3.6:2.9)*k;if(n.up)y=d<0.4?n.up:n.up*Math.max(0,1-(d-0.4)/1.7)}
 else if(n.k==='jump'){d=1.3*k;y=0.95*(1-k*k)}
 else{d=k<0.6?0:1.5*(k-0.6)/0.4;y=-1.55*Math.pow(1-Math.min(1,k/0.75),1.3)}
 return [d,y,k]}
N.pose=pose;
function move(s,dt){const n=s.entry;n.t+=dt;const [d,y,k]=pose(n),yaw=Math.atan2(n.nx,n.nz);
 const x=n.x+n.nx*d,z=n.z+n.nz*d;place(s,x,A.H(x,z)+y,z,yaw);s.bob+=dt*10;if(s.mesh){if(k<0.7&&(n.k==='hole'||n.k==='trench'))s.mesh.rotation.x=0.35;s.mesh.scale.setScalar(1.1)}
 if(k>=1){s.entry=null;if(s.goal)s.trail=[]}return true}
N.move=move;
// nobody can see this spot: men come up from the tree line or the rear, as far back as it takes
function hidden(team,n,fn){const a=anchor(team),h=A.M.hq[team],e=A.M.hq[other(team)],L=hyp(h[0]-e[0],h[1]-e[1])||1,ux=(h[0]-e[0])/L,uz=(h[1]-e[1])/L;let b=null,tree=0;
 for(let i=0;i<26&&!b;i++){const d=20+i*13,x=a[0]+ux*d+R(-1,1)*(25+d*0.4),z=a[1]+uz*d+R(-1,1)*(25+d*0.4);let X=cl(x,-A.HALF+16,A.HALF-16),Z=cl(z,-A.HALF+16,A.HALF-16);tree=0;
  const V=A.tb?A.vegNear(A.tb,X,Z):[];if(V.length){const t=A.trees[V[Math.random()*V.length|0]];if(t&&!t.down){X=t.x+ux*1.4;Z=t.z+uz*1.4;tree=1}}
  if(dry(X,Z)&&!seen(X,Z)&&safe(team,X,Z,C.man+10))b=[X,Z]}
 if(!b){N.st.none++;b=[h[0]+R(-25,25),h[1]+R(-25,25)];for(let i=0;i<30&&(!dry(b[0],b[1])||seen(b[0],b[1]));i++)b=[h[0]+R(-1,1)*(25+i*3),h[1]+R(-1,1)*(25+i*3)]}else N.st[tree?'trees':'edge']+=n;
 for(let i=0;i<n;i++){const s=A.spawnInf(team);if(!s)return;let x=b[0],z=b[1];for(let k=0;i&&k<6;k++){x=b[0]+R(-1,1)*(2+n*0.6);z=b[1]+R(-1,1)*(2+n*0.6);if(dry(x,z)&&!seen(x,z))break;x=b[0];z=b[1]}clear(s);place(s,x,A.H(x,z),z,Math.atan2(-ux,-uz));if(fn)fn(s)}}
// where reinforcements are wanted: as before, at the held point nearest the enemy, near you when you are on foot, or at the start line
function anchor(team){let f=A.footFront&&A.footFront(team);if(f)return f;const q=A.M.hq[other(team)];if(Math.random()<0.6){let b=null,bd=1e9;for(const p of A.M.points)if(p.owner===team){const d=hyp(p.x-q[0],p.z-q[1]);if(d<bd){bd=d;b=p}}if(b)return [b.x,b.z]}return A.M.hq[team]}
// n reinforcements for a side, together
N.bring=function(team,n,fn){N.ready();if(!A.M||A.range){for(let i=0;i<n;i++)A.spawnInf(team);return}
 for(let left=n;left>0;){const a=anchor(team);
  const e=N.pick(team,a[0],a[1])||N.pick(team,a[0],a[1],{reach:C.far}),k=Math.min(left,6);if(e)for(let i=0;i<k;i++)N.send(e,team,fn);else hidden(team,k,fn);left-=k}};
// a door where men die is left alone for a while
{const k0=A.killInf;A.killInf=function(s){if(s.alive){if(s.from&&A.time-s.outT<7)s.from.hot=A.time+C.heat;if(s.entry){s.entry=null;s.y=Math.max(s.y,A.H(s.x,s.z));if(s.mesh)s.mesh.position.y=s.y}}return k0.apply(this,arguments)}}
// ---------- doors on screen: a dark opening and a leaf that swings, only for the few in use near you ----------
const pool=[];let boxG=null;
function show(e){let g=pool.find(q=>!q.e);if(!g){if(pool.length>=C.doors)return null;boxG=boxG||new T.BoxGeometry(1,1,1);g={g:new T.Group(),hole:new T.Mesh(boxG,A.mat(0x12100d)),leaf:new T.Group(),lm:new T.Mesh(boxG,A.mat(0x4a3a2a))};g.leaf.add(g.lm);g.g.add(g.hole);g.g.add(g.leaf);pool.push(g)}
 const w=Math.min(e.w,1.5),h=Math.min(e.h,2.4),y=e.o.y-e.o.hy+(e.o.lowY||0)+e.up;g.e=e;g.g.position.set(e.x,y,e.z);g.g.rotation.y=Math.atan2(e.nx,e.nz);g.hole.scale.set(w,h,0.04);g.hole.position.set(0,h/2,0.1);g.hole.visible=!(e.o.room&&e.k==='door'); // a real doorway stands open already
 g.leaf.visible=!!e.c;g.leaf.position.set(-w/2,h/2,0.13);if(e.c){g.lm.scale.set(w,h,0.07);g.lm.position.set(w/2,0,0);g.lm.material=A.mat(e.c)}if(g.g.parent!==A.scene)A.scene.add(g.g);g.g.visible=true;return g}
function doors(dt){const c=A.camPos;for(const e of live){const want=A.time<e.till&&(!e.o||e.o.alive&&!e.o.stage)?1:0;const was=e.op;e.op=cl(e.op+(want?dt/C.open:-dt/0.5),0,1);const near=c&&!A.HEADLESS&&hyp(c.x-e.x,c.z-e.z)<C.show;
  if(!was&&e.op&&near&&window.SFX&&hyp(c.x-e.x,c.z-e.z)<60)SFX.thud({x:e.x,y:e.y+1,z:e.z},0.18);
  let g=pool.find(q=>q.e===e);if(near&&e.op>0&&!g)g=show(e);if(g&&(!near||e.op<=0||!e.o.alive||e.o.stage)){g.g.visible=false;g.e=null}else if(g)g.leaf.rotation.y=-(e.op*e.op*(3-2*e.op))*1.95;
  if(!want&&e.op<=0)live.delete(e)}}
const live=N.live=new Set();N.open=function(i,sec){const e=N.ready()[i];if(e&&(e.k==='door'||e.k==='bunker')){e.till=Math.max(e.till,A.time+sec);live.add(e)}}; // friends: net.js calls this for a guest
// ---------- trucks and half-tracks ----------
const next={US:20,GER:20};let roads=null;
// the roads as a net of spots 8 m apart; two roads that come close are joined
function net(){const P=[],K=new Map(),key=(x,z)=>Math.floor(x/9)*4096+Math.floor(z/9),link=(a,b)=>{if(a!==b&&!P[a].n.includes(b)){P[a].n.push(b);P[b].n.push(a)}};
 for(const r of A.M.roads){let last=-1;for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1],L=hyp(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/8));for(let k=i?1:0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
   if(Math.abs(x)>A.HALF-6||Math.abs(z)>A.HALF-6||A.isWater(x,z)&&!A.onBridge(x,z)||A.indoors(x,z,1.5)){last=-1;continue}const me=P.length;P.push({x,z,n:[]});if(last>=0)link(last,me);last=me;
   for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const q of K.get(key(x+u*9,z+v*9))||[])if(q!==me-1&&hyp(P[q].x-x,P[q].z-z)<7)link(q,me);const c=key(x,z);if(K.has(c))K.get(c).push(me);else K.set(c,[me])}}}
 let best=0,g=0;const C=[];P.forEach((p,i)=>{if(p.g)return;g++;let n=0;const S=[i];p.g=g;while(S.length){n++;for(const b of P[S.pop()].n)if(!P[b].g){P[b].g=g;S.push(b)}}C[g]=n;if(n>(C[best]||0))best=g});P.main=best;return P}
function way(from,goal){const P=roads,D=new Float64Array(P.length).fill(1e9),F=new Int32Array(P.length).fill(-1),H=[[0,from]];D[from]=0;while(H.length){let m=0;for(let i=1;i<H.length;i++)if(H[i][0]<H[m][0])m=i;const [d,a]=H[m];H[m]=H[H.length-1];H.pop();if(a===goal)break;if(d>D[a])continue;for(const b of P[a].n){const e=d+hyp(P[a].x-P[b].x,P[a].z-P[b].z);if(e<D[b]){D[b]=e;F[b]=a;H.push([e,b])}}}
 if(D[goal]>1e8)return null;const W=[];for(let c=goal;c>=0;c=F[c])W.push([P[c].x,P[c].z]);W.reverse();for(let k=0;k<2;k++)for(let i=1;i<W.length-1;i++)W[i]=[(W[i-1][0]+W[i][0]*2+W[i+1][0])/4,(W[i-1][1]+W[i][1]*2+W[i+1][1])/4];const S=[0];for(let i=1;i<W.length;i++)S.push(S[i-1]+hyp(W[i][0]-W[i-1][0],W[i][1]-W[i-1][1]));return {W,S,L:S[S.length-1]}}
function at(r,s){const S=r.S;s=cl(s,0,r.L);let i=1;while(i<S.length-1&&S[i]<s)i++;const k=(s-S[i-1])/((S[i]-S[i-1])||1),a=r.W[i-1],b=r.W[i];return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
// which kind a side has: the North Vietnamese come on foot, and nobody lands on a beach by road
function kind(team){if(A.era==='vn')return team==='US'?'m35':null;if(team==='GER'&&A.axis==='JPN'||team==='US'&&/iwojima|omaha|utah/.test(A.mapKey||''))return null;const half=Math.random()<0.4;if(team==='GER')return half?'sdkfz':'blitz';return A.allies==='US'&&half?'m3':'gmc'}
function dispatch(team){const k=kind(team);if(!k)return false;roads=roads||net();if(roads.length<8)return false;const h=A.M.hq[team],g=A.M.hq[other(team)],pts=A.homeIdx[team]===0?[0,1,2]:[2,1,0],f=A.M.points[pts.find(i=>A.M.points[i].owner!==team)??pts[2]];let src=-1,sd=1e9;
 roads.forEach((p,i)=>{if(p.g!==roads.main)return;const edge=Math.abs(p.x)>A.HALF-45||Math.abs(p.z)>A.HALF-45,d=hyp(p.x-h[0],p.z-h[1]);if(d>hyp(p.x-g[0],p.z-g[1]))return;const c=d-(edge?160:0);if(c<sd){sd=c;src=i}});if(src<0){N.why='nosrc';return false}
 // it stops about 130 m short of the point its side fights for next, on its own side of it
 const D0=hyp(f.x-h[0],f.z-h[1]),L=roads.map((p,i)=>[p.g===roads.main?Math.abs(hyp(p.x-f.x,p.z-f.z)-130)+0.4*Math.max(0,hyp(p.x-h[0],p.z-h[1])-D0+60)+Math.random()*25:1e9,i]).filter(q=>q[0]<110).sort((x,y)=>x[0]-y[0]);let r=null,spare=null;
 for(let i=0,n=0;i<L.length&&n<6&&!r;i+=5){const p=roads[L[i][1]];if(!safe(team,p.x,p.z,85))continue;n++;r=way(src,L[i][1]);if(r&&r.L<60)r=null;if(r){const e=at(r,r.L-1.5),b=at(r,r.L-5);if(!pulls(e[0],e[1],Math.atan2(e[0]-b[0],e[1]-b[1]),{r,s:r.L-1.5})){spare=spare||r;r=null}}}r=r||spare;if(!r){N.why='noway'+L.length;return false}
 let s=Math.max(0,r.L-C.run);const ok=s=>{const p=at(r,s);return !seen(p[0],p[1])&&safe(team,p[0],p[1],90)};while(s>0&&!ok(s))s=Math.max(0,s-30);if(!ok(s)){N.why='seen';return false}
 const big=Math.min(1,A.infCap/60),c={team,kind:k,r,s,s0:s,v:0,n:Math.round(C.men[0]+(C.men[1]-C.men[0])*big),st:'in',t:0,hp:C.truckHp,pos:new T.Vector3(),yaw:0,spin:0,id:++seq};N.pend[team]+=c.res=Math.ceil(c.n/2);look(c);set(c);N.cars.push(c);if(N.onCar)N.onCar(c);return true}
function toHQ(team,x,z){roads=roads||net();const h=A.M.hq[team];let a=-1,ad=45,b=-1,bd=1e9;roads.forEach((p,i)=>{if(p.g!==roads.main)return;let d=hyp(p.x-x,p.z-z);if(d<ad){ad=d;a=i}d=hyp(p.x-h[0],p.z-h[1]);if(d<bd){bd=d;b=i}});if(a<0||a===b)return null;const p=roads[a],y=Math.atan2(p.x-x,p.z-z);for(let d=3;d<ad;d+=3)if(!room(x+Math.sin(y)*d,z+Math.cos(y)*d,y,null))return null;const r=way(b,a);return r&&r.W}
N.truck=dispatch;N.at=at;N.testRoute=()=>{N.ready();roads=roads||net();const o={spots:roads.length,links:roads.reduce((a,p)=>a+p.n.length,0)};for(const t of['US','GER']){let n=0;const why=[];for(let i=0;i<20;i++){const l=N.cars.length;if(dispatch(t)){n++;why.push(Math.round(N.cars[l].r.L-N.cars[l].s));release(N.cars[l]);drop(N.cars[l]);N.cars.length=l}else why.push(N.why)}o[t]=[n,kind(t),why.join(' ')]}return o};
function set(c,dt){const p=at(c.r,c.s),q=at(c.r,Math.min(c.r.L,c.s+2.2)),b=at(c.r,Math.max(0,c.s-2.2)),h2=0;let f=hyp(q[0]-b[0],q[1]-b[1])>0.5?Math.atan2(q[0]-b[0],q[1]-b[1]):c.yaw;if(dt===undefined||c.yw===undefined)c.yaw=c.yw=f;else c.yaw=c.yw+=Math.atan2(Math.sin(f-c.yw),Math.cos(f-c.yw))*Math.min(1,dt*6);f=c.yaw;const y1=A.H(q[0],q[1]),y0=A.H(b[0],b[1]);c.pos.set(p[0],A.H(p[0],p[1])+0.3,p[1]);c.sn=Math.sin(f);c.cs=Math.cos(f);if(!c.g)return;c.g.position.copy(c.pos);c.g.rotation.set(-Math.atan2(y1-y0,4.4),f,0,'YXZ');for(const w of c.w)w.rotation.x=c.spin}
// ---------- turning round and the drive home ----------
// A truck that has let its men off makes a U-turn when there is room, else it turns in two or three pulls inside the road, else it backs up until one of them fits.
// Every pull is a short road (r) driven forwards (d 1) or backwards (d -1); each gets a new number, so a friend's page plays it like any other truck
const TURN=[[8.5,[[1,180]]],[7.5,[[1,90],[-1,90]]],[7.5,[[1,60],[-1,60],[1,60]]],[7,[[1,42],[-1,48],[1,45],[-1,45]]]];
const road=W=>{const S=[0];for(let i=1;i<W.length;i++)S.push(S[i-1]+hyp(W[i][0]-W[i-1][0],W[i][1]-W[i-1][1]));return {W,S,L:S[S.length-1]}};
// room for the whole truck here? h: the way it faces. slack: a road it came by is wide enough already
function room(x,z,h,me,wide){const s=Math.sin(h),c=Math.cos(h);if(Math.abs(x)>A.HALF-8||Math.abs(z)>A.HALF-8)return false;for(const d of[-2.7,0,2.7]){const X=x+s*d,Z=z+c*d;if(A.isWater(X,Z)&&!A.onBridge(X,Z)||A.isMarsh(X,Z)||A.indoors(X,Z,wide||1.35))return false;if(A.tb)for(const i of A.vegNear(A.tb,X,Z)){const t=A.trees[i];if(!t.down&&hyp(t.x-X,t.z-Z)<1.7)return false}}
 for(const t of A.tanks)if(hyp(t.pos.x-x,t.pos.z-z)<6.5)return false;for(const o of N.cars)if(o!==me&&hyp(o.pos.x-x,o.pos.z-z)<7)return false;return true}
// the pulls from x, z, facing h; null when something is in the way
function pulls(x,z,h,me){for(const [R0,P] of TURN)for(const side of[1,-1]){let X=x,Z=z,H=h,ok=true;const L=[];for(const [d,deg] of P){const n=Math.max(4,Math.round(deg/9)),a=deg*Math.PI/180/n,W=[[X,Z]];for(let i=0;i<n&&ok;i++){const m=H+side*a/2,l=2*R0*Math.sin(a/2);X+=Math.sin(m)*l*d;Z+=Math.cos(m)*l*d;H+=side*a;W.push([X,Z]);ok=room(X,Z,H,me)}if(!ok)break;if(d<0)W.reverse();L.push({r:road(W),d})}
  if(ok){const b=homeway(me,X,Z,H);if(b){L.push({r:b,d:1,home:1});return L}}}return null}
// back along the way it came, eased onto the road from where the turn ended
function homeway(c,x,z,h){const o=c.r,s0=Math.min(o.L,c.s),B=[];let bs=s0,bd=1e9;for(let s=s0;s>Math.max(0,s0-40);s-=1){const p=at(o,s),d=hyp(p[0]-x,p[1]-z);if(d<bd){bd=d;bs=s}}
 if(bs<6)return null;const n=Math.min(bs-2,Math.max(16,bd*3.2)),sx=Math.sin(h),sz=Math.cos(h);for(let d=0;d<n;d+=2){const k=d/n,e=k*k*(3-2*k),p=at(o,bs-d);const X=x+sx*d+(p[0]-x-sx*d)*e,Z=z+sz*d+(p[1]-z-sz*d)*e;B.push([X,Z])}
 for(let i=1;i<B.length-1;i++)if(!room(B[i][0],B[i][1],Math.atan2(B[i+1][0]-B[i-1][0],B[i+1][1]-B[i-1][1]),c,1.2)&&hyp(...(p=>[p[0]-B[i][0],p[1]-B[i][1]])(at(o,bs-i*2)))>1.2)return null;
 for(let i=o.S.length-1;i>=0;i--)if(o.S[i]<bs-n-1)B.push(o.W[i]);return B.length>2&&B.length<390?road(B):null}
function leg(c){const l=c.legs.shift();c.r=l.r;c.dir=l.d;c.home=!!l.home;c.s=l.d>0?0:l.r.L;c.v=0;c.id=++seq;c.lt=0.35;set(c,0)}
const bend=(r,s)=>{const a=at(r,s),b=at(r,s+4),c=at(r,s+9),d=at(r,s+13);if(hyp(d[0]-c[0],d[1]-c[1])<1||hyp(b[0]-a[0],b[1]-a[1])<1)return 0;const u=Math.atan2(b[0]-a[0],b[1]-a[1])-Math.atan2(d[0]-c[0],d[1]-c[1]);return Math.abs(Math.atan2(Math.sin(u),Math.cos(u)))},ease=(c,w)=>Math.min(w,C.speed/(1+2.2*Math.max(bend(c.r,c.s),bend(c.r,c.s-9))));
N.pulls=(c)=>pulls(c.pos.x,c.pos.z,c.yaw,c);
function drop(c){if(c.g&&c.g.parent)c.g.parent.remove(c.g);c.g=null;c.gone=true}
function release(c){if(c.res){N.pend[c.team]=Math.max(0,N.pend[c.team]-c.res);c.res=0}}
function out(c){const s=A.spawnInf(c.team);c.n--;if(c.n<=0)release(c);if(!s)return;N.st.truck++;clear(s);const w=(c.n%2?0.5:-0.5),bx=c.pos.x-c.sn*3.4+c.cs*w,bz=c.pos.z-c.cs*3.4-c.sn*w,l=c.n%3-1,nx=-c.sn+c.cs*l*0.6,nz=-c.cs-c.sn*l*0.6,m=hyp(nx,nz);s.outT=A.time;s.entry={k:'jump',t:0,x:bx,z:bz,nx:nx/m,nz:nz/m};move(s,0);if(c.riders)c.riders.forEach((r,i)=>{if(i>=c.n)r.visible=false});if(N.onCarMan)N.onCarMan(c)}
N.hurt=function(c,n,by){if(A.NET&&A.NET.mode==='guest'||c.st==='dead'||by&&by.team===c.team)return;c.hp-=n;if(c.hp<=0)boom(c,by)};
function boom(c,by){const p=c.pos.clone();p.y+=1;const men=c.n;c.n=0;release(c);c.st='dead';c.t=0;c.v=0;A.burst('he',p.x,p.y,p.z,1.4);A.burst('kill',p.x,p.y,p.z);if(window.SFX)SFX.heBurst(p,1);
 for(let i=0;i<men;i++){const s=A.spawnInf(c.team);if(!s)break;const a=R(0,6.283),d=R(1.8,3.6),x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;clear(s);place(s,x,A.H(x,z),z,a);if(i<men*0.7){A.killInf(s,by,'HE');if(A.wound)A.wound(s,'HE',p,null,0.6)}}
 if(c.riders)for(const r of c.riders)r.visible=false;if(c.g)c.g.traverse(o=>{if(o.isMesh)o.material=A.mat(0x1d1a17)})}
function cars(dt){for(const t of['US','GER'])if((next[t]-=dt)<=0){next[t]=N.cars.some(c=>c.team===t&&c.st!=='dead')?8:dispatch(t)?R(...C.truckEvery):12}
 for(let i=N.cars.length-1;i>=0;i--){const c=N.cars[i];c.t+=dt;
  if(c.st==='dead'){smoke(c,dt);if(c.t>C.wreck&&(!seen(c.pos.x,c.pos.z)||c.t>C.wreck*4)){drop(c);N.cars.splice(i,1)}continue}
  let want=0;if(c.st==='in'){const left=c.r.L-c.s;want=ease(c,Math.min(C.speed,2.5+left*0.55));let stop=left<1.5;if((c.chk=(c.chk||0)-dt)<=0){c.chk=0.5;c.bad=!safe(c.team,c.pos.x+c.sn*12,c.pos.z+c.cs*12,60)}if(c.bad)stop=true;
    if(block(c,1)){want=0;if((c.wait=(c.wait||0)+dt)>3)stop=true}else c.wait=0;if(stop){want=0;if(c.v<1){c.st='out';c.t=0;c.next=0.25}}}
  else if(c.st==='out'){if(c.n>0){if((c.next-=dt)<=0){c.next=0.42;out(c)}}else if(c.t>1&&(c.next-=dt)<-0.8){c.st='back';c.t=0}}
  else if(!c.legs){ // empty: look for room to turn, backing up a little at a time while there is none
   if((c.tt=(c.tt||0)-dt)<=0){c.tt=0.4;if(Math.abs(c.v)<0.3||c.v<0){const L=pulls(c.pos.x,c.pos.z,c.yaw,c);if(L){c.legs=L;c.v=0;leg(c)}}}
   if(!c.legs){want=block(c,-1)?0:-3;if(c.s<=0.5){if(!seen(c.pos.x,c.pos.z)){drop(c);N.cars.splice(i,1);continue}want=0}}}
  else{const left=c.dir>0?c.r.L-c.s:c.s;if(c.lt>0){c.lt-=dt;want=0}else if(left<0.12&&c.legs.length){leg(c)}else if(!c.home)want=c.dir*Math.min(4.2,0.6+left*0.9);else{want=ease(c,Math.min(C.speed,3+c.s*0.3,0.4+left*0.55));
    if((left<1.5||c.s>120)&&!seen(c.pos.x,c.pos.z)){drop(c);N.cars.splice(i,1);continue}if(left<0.5)want=0}
   if(want&&block(c,c.dir))want=0;
   // stuck half way for long: let it go when nobody looks
   c.stk=Math.abs(c.v)<0.2?(c.stk||0)+dt:0;if(c.stk>25&&!seen(c.pos.x,c.pos.z)){drop(c);N.cars.splice(i,1);continue}}
  const a=(Math.abs(want)>Math.abs(c.v)?4:9)*dt;c.v+=cl(want-c.v,-a,a);c.s=cl(c.s+c.v*dt,0,c.r.L);c.spin+=c.v*dt/0.5;set(c,dt);
  dust(c,dt);
  for(const t of A.tanks){if(!t.alive||Math.abs(t.speed)<1.5)continue;const dx=c.pos.x-t.pos.x,dz=c.pos.z-t.pos.z;if(dx*dx+dz*dz>80)continue;const lx=dx*c.cs-dz*c.sn,lz=dx*c.sn+dz*c.cs;if(Math.abs(lx)<t.v.dim.W/2+0.8&&Math.abs(lz)<t.v.dim.L/2+2.6){if(t.team===c.team)while(c.n>0)out(c);c.ram=1;boom(c,t.team===c.team?null:t);break}}}}
// a guest: a truck the host told of, and what it does now. Between two words from the host it rolls on by itself
const ST=['in','out','back','dead'];
N.KINDS=['m35','blitz','sdkfz','m3','gmc'];N.ST=ST;
function burnt(c){if(c.riders)for(const r of c.riders)r.visible=false;if(c.g)c.g.traverse(o=>{if(o.isMesh)o.material=A.mat(0x1d1a17)})}
N.carIn=function(id,team,kind,W){N.carGone(id);const S=[0];for(let i=1;i<W.length;i++)S.push(S[i-1]+hyp(W[i][0]-W[i-1][0],W[i][1]-W[i-1][1]));const c={id,team,kind,r:{W,S,L:S[S.length-1]},s:0,hs:0,v:0,hv:0,n:6,st:'in',t:0,hp:C.truckHp,pos:new T.Vector3(),yaw:0,spin:0,far:1};look(c);set(c);N.cars.push(c)};
N.carGone=function(id){const i=N.cars.findIndex(c=>c.id===id);if(i>=0){drop(N.cars[i]);N.cars.splice(i,1)}};
N.carSet=function(id,st,s,v,n,how){const c=N.cars.find(c=>c.id===id);if(!c||c.st==='dead')return;c.hs=cl(s,0,c.r.L);c.hv=v;if(c.far){c.far=0;c.s=c.hs;c.v=v;set(c);const o=N.cars.find(o=>o!==c&&o.team===c.team&&o.kind===c.kind&&o.st==='back'&&hyp(o.pos.x-c.pos.x,o.pos.z-c.pos.z)<5);if(o){c.yaw=c.yw=o.yaw;c.spin=o.spin;if(o.g)o.g.visible=false}}c.n=n;if(c.riders)c.riders.forEach((r,i)=>{if(i>=n)r.visible=false});
 if(ST[st]!==c.st){c.st=ST[st];c.t=0}set(c,0);if(c.st==='dead'){c.v=c.hv=0;burnt(c);if(how===2)c.t=26;else{if(!how)A.burst('he',c.pos.x,c.pos.y+1,c.pos.z,1.4);A.burst('kill',c.pos.x,c.pos.y+1,c.pos.z);if(window.SFX&&!how)SFX.heBurst({x:c.pos.x,y:c.pos.y+1,z:c.pos.z},1)}}};
N.guest=function(dt){N.ready();for(const c of N.cars){c.t+=dt;if(c.st==='dead'){smoke(c,dt);continue}c.v+=(c.hv-c.v)*Math.min(1,dt*8);c.hs=cl(c.hs+c.hv*dt,0,c.r.L);c.s=cl(c.s+c.v*dt,0,c.r.L);const e=c.hs-c.s;c.s+=Math.abs(e)>8?e:e*Math.min(1,dt*4);c.spin+=c.v*dt/0.5;set(c,dt);dust(c,dt)}doors(dt)};
N.clear=()=>{for(const c of N.cars)drop(c);N.cars=[]};
function smoke(c,dt){if(!A.HEADLESS&&c.t<C.wreck&&Math.random()<dt*5){A.fx('dark',c.pos.x+R(-1,1),c.pos.y+2,c.pos.z+R(-1,1),R(-.4,.4),R(2,3.5),R(-.4,.4),5,1.3,1.4);if(c.t<25)A.fx('fire',c.pos.x+R(-1,1),c.pos.y+1,c.pos.z+R(-1.5,1.5),0,R(1,2),0,0.7,1.1,1)}}
function dust(c,dt){if(!A.HEADLESS&&Math.abs(c.v)>4&&Math.random()<dt*9)A.fx('dust',c.pos.x-c.sn*3,c.pos.y+0.2,c.pos.z-c.cs*3,R(-.5,.5),R(.4,1),R(-.5,.5),1.1,0.5,1.2)}
function block(c,dir){for(const t of A.tanks){const dx=t.pos.x-c.pos.x,dz=t.pos.z-c.pos.z,f=(dx*c.sn+dz*c.cs)*dir;if(f>0&&f<13&&Math.abs(dx*c.cs-dz*c.sn)<3.4)return true}for(const o of N.cars)if(o!==c){const dx=o.pos.x-c.pos.x,dz=o.pos.z-c.pos.z,f=(dx*c.sn+dz*c.cs)*dir;if(f>0&&f<11&&Math.abs(dx*c.cs-dz*c.sn)<2.6)return true}return false}
// shells: the same box test as the jeeps; blast through hurtNear, called from explode in units.js
N.shot=function(p0,d,len,s){let best=null;for(const c of N.cars){if(c.st==='dead'||s.owner&&s.owner.team===c.team)continue;const dx=p0.x-c.pos.x,dz=p0.z-c.pos.z;if(Math.abs(dx)+Math.abs(dz)>len+14)continue;const o=[dx*c.cs-dz*c.sn,p0.y-c.pos.y,dx*c.sn+dz*c.cs],v=[d.x*c.cs-d.z*c.sn,d.y,d.x*c.sn+d.z*c.cs],B=[[-1.1,1.1],[0.4,2.4],[-3.2,3.2]];let a=0,b=len;for(let i=0;i<3;i++){if(Math.abs(v[i])<1e-6){if(o[i]<B[i][0]||o[i]>B[i][1])a=1e9;continue}const q=(B[i][0]-o[i])/v[i],r=(B[i][1]-o[i])/v[i];a=Math.max(a,Math.min(q,r));b=Math.min(b,Math.max(q,r))}if(a<=b&&(!best||a<best.t))best={kind:'lorry',t:a,j:c}}return best};
N.blast=function(hp,r,own,vx,vz){for(const c of N.cars.slice()){const d=hyp(c.pos.x-hp.x,c.pos.z-hp.z);if(d<r*1.5&&A.blastOpen(hp,c.pos.x,c.pos.y,c.pos.z,vx,vz))N.hurt(c,160*(1-d/(r*1.5)),own)}};
// ---------- the vehicles: one mesh and three axles each ----------
const G={};let whl=null;const GGRAY=0x484c44,GYEL=0x70613a;
// what each face is made of, for looks.js: canvas, plank, rubber or black parts; all else is painted steel
// the dust on their lower edge has the color of the map's soil (red, green; blue follows in the shader)
const soil=()=>{const k=String(A.mapKey||'');return /khesanh|dakto|longtan/.test(k)?[.34,.19]:A.desert?[.46,.38]:/iwojima/.test(k)?[.16,.15]:/foy|stalingrad|kharkov/.test(k)?[.36,.35]:/omaha|utah/.test(k)?[.38,.32]:[.25,.205]};
function kinds(g,l){const S=soil(),c=g.attributes.color,n=c.count,k=new Float32Array(n*3),q=l.map(h=>new T.Color(h)),s=c.normalized&&!(c.array instanceof Float32Array)?1/255:1;for(let i=0;i<n;i++){const r=c.array[i*c.itemSize]*s,G=c.array[i*c.itemSize+1]*s,b=c.array[i*c.itemSize+2]*s,j=q.findIndex(o=>Math.abs(o.r-r)+Math.abs(o.g-G)+Math.abs(o.b-b)<.012);k[i*3]=j<0?0:Math.min(j+1,3);k[i*3+1]=S[0];k[i*3+2]=S[1]}g.setAttribute('aK',new T.BufferAttribute(k,3));return g}
function model(k){const col=k==='m35'?0x4a5233:k==='blitz'||k==='sdkfz'?(A.desert?0x826c46:/stalingrad|kharkov/.test(A.mapKey||'')?GGRAY:GYEL):A.allies==='SOV'?0x4c5a3a:A.desert?0x9a8658:0x525a35,id=k+col+soil();if(G[id])return G[id];const b=new A.GB(),D=new T.Color(col).multiplyScalar(0.72).getHex(),K=0x1c1b18,CAN=k==='blitz'?0x6b6249:0x656043,half=k==='m3'||k==='sdkfz';
 b.box(1.0,0.22,6.0,K,0,0.72,-0.1);
 if(!half){b.box(1.15,0.75,1.5,col,0,1.25,2.35);b.box(1.0,0.6,0.08,K,0,1.2,3.12);for(const s of[-1,1]){b.box(0.5,0.1,1.25,D,s*0.8,1.12,2.35);b.box(0.2,0.2,0.1,0xcfc9aa,s*0.45,1.5,3.12)}
  b.box(1.95,0.85,1.2,col,0,1.25,1.05);b.box(1.9,0.62,1.1,0x20221f,0,1.98,1.05);b.box(1.98,0.1,1.25,k==='gmc'||k==='m35'?CAN:col,0,2.33,1.05); // cab
  b.box(2.2,0.12,3.9,D,0,1.0,-1.55);for(const s of[-1,1])b.box(0.07,0.6,3.9,col,s*1.08,1.35,-1.55);b.box(2.2,0.6,0.07,col,0,1.35,0.4);b.box(2.0,0.1,0.4,0x5b5236,-0,1.12,-3.3);
  for(const z of[0.1,-0.95,-2.0,-3.0]){for(const s of[-1,1])b.box(0.06,1.1,0.06,K,s*1.05,2.1,z)}b.box(2.12,0.08,3.4,CAN,0,2.72,-1.45);for(const s of[-1,1]){b.box(0.05,0.75,3.4,CAN,s*1.07,2.32,-1.45);b.box(0.75,0.07,3.4,CAN,s*0.72,2.66,-1.45,0,0,-s*0.3)}}
 else{b.box(1.15,0.8,1.5,col,0,1.3,2.3);b.box(1.2,0.7,0.08,D,0,1.3,3.08,-0.12);for(const s of[-1,1]){b.box(0.5,0.1,1.2,D,s*0.85,1.12,2.3);b.box(0.08,1.05,4.6,col,s*(k==='sdkfz'?0.98:1.05),1.65,-0.85,0,0,k==='sdkfz'?s*0.18:0);b.box(0.36,0.62,2.7,K,s*0.95,0.48,-1.55);b.box(0.38,0.1,2.8,D,s*0.95,0.84,-1.55)}
  b.box(2.05,0.5,0.08,col,0,2.0,1.45,-0.2);b.box(1.6,0.14,0.1,K,0,2.08,1.52,-0.2);b.box(2.0,0.1,4.5,D,0,1.1,-0.85);b.box(0.72,1.0,0.07,col,-0.7,1.65,-3.12);b.box(0.72,1.0,0.07,col,0.7,1.65,-3.12);b.box(0.09,0.12,1.0,K,0,2.55,1.2);b.box(0.06,0.5,0.06,K,0,2.3,0.9)}
 b.box(2.1,0.14,0.12,D,0,0.72,3.25);return G[id]=kinds(b.mesh().geometry,[CAN,0x5b5236,K,0x20221f])}
function look(c){if(A.HEADLESS||!A.scene)return;const m=A.mat(0xffffff,{vc:1,tank:1,veh:1}),g=c.g=new T.Group();g.rotation.order='YXZ';g.add(new T.Mesh(model(c.kind),m));if(!whl){const b=new A.GB();for(const s of[-1,1]){b.cyl(0.48,0.26,10,0x1b1a17,s*0.95,0,0,0,0,Math.PI/2);b.cyl(0.24,0.3,8,0x55583f,s*0.95,0,0,0,0,Math.PI/2);b.box(0.31,0.12,0.4,0x2b2c22,s*0.95,0,0)}whl=kinds(b.mesh().geometry,[-1,-1,0x1b1a17])}
 const half=c.kind==='m3'||c.kind==='sdkfz';c.w=(half?[2.25]:c.kind==='blitz'?[2.3,-2.1]:[2.3,-1.6,-2.65]).map(z=>{const w=new T.Mesh(whl,m);w.position.set(0,0.48,z);g.add(w);return w});
 c.riders=[];if(A.infMesh)for(let i=0;i<Math.min(6,c.n);i++){const r=A.infMesh(c.team);if(!r)break;r.scale.setScalar(0.95);r.position.set(i%2?0.62:-0.62,0.42,-2.75+(i>>1)*1.05);r.rotation.set(0,i%2?-1.2:1.2,0);g.add(r);c.riders.push(r)}
 if(A.shadows)g.traverse(o=>{if(o.isMesh)o.castShadow=true});A.scene.add(g)}
// ---------- every step ----------
{const u0=A.updateInf;A.updateInf=function(dt){if(A.range||!A.M||A.NET&&A.NET.mode==='guest')return u0.apply(this,arguments);N.ready();for(let i=0;i<Q.length;i++)if(Q[i].at-C.open<=A.time)live.add(Q[i].e);
 for(let i=Q.length-1;i>=0;i--)if(A.time>=Q[i].at){const q=Q[i];Q.splice(i,1);start(q)}
 const r=u0.apply(this,arguments);cars(dt);for(const e of live)if(e.k!=='door'&&e.k!=='bunker')live.delete(e);doors(dt);return r}}
N.draw=doors; // a guest calls this every frame
// ---------- you, on foot: out of a door, a bunker or a trench, moving within a moment ----------
N.forPlayer=function(team,x,z,to,reach,man,keep){if(A.NET&&A.NET.mode==='guest'||N.skip||A.range||!A.M)return null;const e=N.pick(team,x,z,{reach,man,to,keep,calm:1});if(!e||e.up)return null;return e};
// open ground without a door or a trench: you jump off the back of a truck that stands there. at: where you would have stood
N.onTruck=function(team,at){const k=!(A.NET&&A.NET.mode==='guest')&&!N.skip&&!A.range&&A.M&&(N.ready(),kind(team));if(!k)return null;const h=A.M.hq[team],g=A.M.hq[other(team)],a0=Math.atan2(g[0]-at.x,g[1]-at.z);
 for(const da of[Math.PI,2.5,-2.5,1.9,-1.9,1.3,-1.3]){const a=a0+da,W=[],S=[];let ok=true;for(let d=-10;d<=70;d+=8){const x=at.x+Math.sin(a)*d,z=at.z+Math.cos(a)*d;if(d<8&&!dry(x,z)||A.indoors(x,z,1.8)||A.tanks.some(t=>hyp(t.pos.x-x,t.pos.z-z)<7)){ok=d>26;break}if(Math.abs(x)>A.HALF-8||Math.abs(z)>A.HALF-8)break;W.push([x,z]);S.push(d+10)}if(!ok||W.length<4)continue;
  W.reverse();const pre=toHQ(team,W[0][0],W[0][1]),r=road(pre?pre.concat(W):W),L=r.L,c={team,kind:k,r,s:L-7,v:0,n:0,st:'out',t:0,next:3.5,hp:C.truckHp,pos:new T.Vector3(),yaw:0,spin:0,id:++seq};look(c);set(c);N.cars.push(c);if(N.onCar)N.onCar(c);
  return {k:'jump',car:c,x:c.pos.x-c.sn*3.3,z:c.pos.z-c.cs*3.3,nx:-c.sn,nz:-c.cs}}return null};
let porch=null;
let porchP=null;
N.playerIn=function(p,e){if(N.onIn)N.onIn(e);if(N.others){if(e.k==='door'||e.k==='bunker'){e.till=A.time+1.4;live.add(e)}}else porchP=p;p.entry={e,t:0,L:e.k==='door'||e.k==='bunker'?0.75:0.6};e.used=A.time;e.free=A.time+1;p.from=e;p.yaw=p.tur=Math.atan2(e.nx,e.nz);p.pitch=0;N.playerMove(p,0);
 if(N.others||A.HEADLESS||!A.scene||e.k!=='door'&&e.k!=='bunker')return;if(porch&&porch.parent)porch.parent.remove(porch);const w=1.15,h=2.15,g=porch=new T.Group(),m=A.mat(0x17130f),bx=(a,b,c,x,y,z,q)=>{const o=new T.Mesh(boxG||(boxG=new T.BoxGeometry(1,1,1)),q||m);o.scale.set(a,b,c);o.position.set(x,y,z);return o};
 for(const s of[-1,1])g.add(bx(0.5,h+0.6,1.0,s*(w/2+0.25),h/2,0.05));g.add(bx(w+1,0.6,1.0,0,h+0.3,0.05));const f=new T.Group();f.position.set(-w/2,h/2,0.6);f.add(bx(w,h,0.06,w/2,0,0,A.mat(e.c||0x4a3a2a)));g.add(f);g.leaf=f;g.position.set(e.x,A.H(e.x,e.z),e.z);g.rotation.y=p.yaw;A.scene.add(g)};
N.playerMove=function(p,dt){const n=p.entry,e=n.e;n.t+=dt;const k=Math.min(1,n.t/n.L),door=e.k==='door'||e.k==='bunker';let d,y=0;if(door)d=0.12+2.3*Math.max(0,(k-0.25)/0.75);else if(e.k==='jump'){d=1.8*k;y=0.95*(1-k*k)}else{d=1.5*k*k;y=-1.15*(1-Math.min(1,k/0.8))}
 const x=e.x+e.nx*d,z=e.z+e.nz*d;if(n.x!==undefined&&hyp(p.pos.x-n.x,p.pos.z-n.z)>1.5)return stop(p);p.pos.x=n.x=x;p.pos.z=n.z=z;p.floor=A.H(x,z)+y;p.pos.y=p.floor;p.ground=true;const v=door?3.2:2;p.vel.set(e.nx*v,0,e.nz*v);if(porch&&p===porchP&&porch.leaf){const o=Math.min(1,n.t/0.32);porch.leaf.rotation.y=-o*(2-o)*1.85}if(k>=1)stop(p)};
function stop(p){p.entry=null;const g=p===porchP?porch:null;if(g)porch=null;if(g)g.parent&&g.parent.remove(g);const e=p.from;if(e&&(e.k==='door'||e.k==='bunker')){e.op=1;e.till=A.time+1.2;live.add(e)}}
N.stopPlayer=stop;
{const m0=A.startMatch;if(m0)A.startMatch=function(){if(porch){porch.parent&&porch.parent.remove(porch);porch=null}live.clear();for(const g of pool){g.e=null;g.g.visible=false}M=null;return m0.apply(this,arguments)}}
})(window.AH);
