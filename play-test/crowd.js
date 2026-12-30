// Big battles (Kevin, 12-28 23:47Z: "a fuck ton of infantry"): how many soldiers each side has, one set of draw calls for all of them, squads,
// spacing, reinforcements that keep up, and a guard that thins the crowd when a phone or PC can't keep up. Loaded after ac130.js, before ui.js.
// Hooks in units.js: open, refill, goal, cover, fire. All numbers in C.
(function(A){
const T=window.THREE,hyp=Math.hypot,R=(a,b)=>a+Math.random()*(b-a);
const C=A.CROWD={min:4,max:300,phoneMax:80,step:2,base:8,baseFoot:13, // base: soldiers a side the tickets and the rifles were balanced for
 phone:8,pc:200, // where the slider starts (Kevin, 12-30: "default should be 200 v 200"). A slow PC thins the crowd by itself, X.fps below
 friends:30, // most a side with friends: net.js sends at most 76 men in one packet
 squad:6,bodies:36,bodiesLow:12,far:110,plain:90}; // plain: past this a man is drawn as his simple box shape, a seventh of the triangles. bodies: jointed bodies (8 draw calls each) lying about at once; far: past this a rifle kill just drops
const X=A.crowd={live:null};
const phone=()=>A.CTRL.phone,sel=()=>A.sel||{};
// ---------- how many ----------
X.max=()=>phone()?C.phoneMax:C.max;
X.auto=()=>phone()?C.phone:C.pc;
X.want=()=>{const n=Number(sel().men);return n>0?Math.min(X.max(),Math.max(C.min,Math.round(n))):X.auto()};
X.side=()=>{let n=X.want();if(X.live!==null)n=Math.min(n,X.live);if(A.NET&&A.NET.mode)n=Math.min(n,C.friends);return n};
X.cap=()=>2*X.side(); // what A.infCap becomes
const base=()=>A.player&&A.player.foot?C.baseFoot:C.base;
// a bigger crowd shoots a little worse and each man costs fewer tickets, so a match lasts as long as before (measured: deaths a minute grow with men^0.86)
X.k=()=>A.range?1:Math.min(1,Math.sqrt(base()*2/Math.max(1,A.infCap)));
X.ticket=()=>A.range?1:Math.min(1,Math.pow(base()*2/Math.max(1,A.infCap),0.86));
// the slider moved, also in the middle of a match
X.set=function(n,now){if(n)A.sel.men=n;else delete A.sel.men;X.live=null;if(A.isRunning&&A.isRunning()&&!A.range)X.apply(now)};
X.apply=function(now){if(A.NET&&A.NET.mode==='guest')return;const o=A.infCap;A.infCap=X.cap();if(A.infCap<o)trim();else if(now)fill()};
const alive=t=>{let n=0;for(const s of A.inf)if(s.alive&&s.team===t&&!s.sq)n++;return n};
function trim(){for(const t of['US','GER']){let n=alive(t)-(t==='US'&&A.ddCap?A.ddCap():A.infCap/2);if(n<=0)continue;const L=A.inf.filter(s=>s.alive&&s.team===t&&!s.sq&&!s.ride&&!s.car&&!s.amb&&!s.wpFire&&!s.hs&&!s.nest&&!s.entry&&!s.pc&&!s.dd&&!s.gh).map(s=>[seen(s.x,s.z,1e9)?1:0,A.camPos?-hyp(s.x-A.camPos.x,s.z-A.camPos.z):0,s]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 for(const q of L){if(n--<=0)break;q[2].alive=false;q[2].deadT=99}}} // out of sight first, then the farthest; updateInf clears them away
function fill(){for(const t of['US','GER']){let n=A.infCap/2-alive(t)-A.ENTRY.pend[t];if(A.time>1){if(n>0)A.ENTRY.bring(t,Math.ceil(n));continue}while(n>0){squad(t,Math.min(n,C.squad),A.player&&A.player.foot?0:R(0.15,0.42));n-=C.squad}}}
// frames a second, about twice a second from ui.js. Resolution goes down first (ui.js), then men; they come back slowly
// If fewer men don't help, something else is slow: they all come back and it leaves them alone for the rest of the match
let slow=0,fast=0,told=null,was=0,off=false;
X.fps=function(f,scale){X.rate=f;if(!A.isRunning||!A.isRunning()||A.range||A.NET&&A.NET.mode||X.test)return;if(f<25&&scale<=0.72){fast=0;if(!off&&++slow>=(was?12:5)){slow=0;if(was&&f<was*1.08){off=true;X.live=null;X.apply();return}was=f;const n=X.side();if(n>C.min){X.live=Math.max(C.min,Math.floor(n*0.75));X.apply();if(told!==A.M){told=A.M;if(A.flash)A.flash('Fewer soldiers, to keep the game smooth')}}}}
 else{slow=0;if(f>50&&X.live!==null&&++fast>=40){fast=0;X.live=Math.min(X.want(),Math.ceil(X.live*1.15));if(X.live>=X.want())X.live=null;X.apply()}}};
{const m0=A.startMatch;A.startMatch=function(){slow=fast=was=0;off=false;X.live=null;return m0.apply(this,arguments)}}
// ---------- squads: they arrive together, share a goal and spread out around it ----------
const wet=(x,z)=>A.isWater(x,z)||A.indoors(x,z,0.6)||Math.abs(x)>A.HALF-15||Math.abs(z)>A.HALF-15;
function put(s,x,z){s.x=x;s.z=z;s.y=A.H(x,z);if(s.mesh)s.mesh.position.set(x,s.y,z)}
const onMe=(x,z)=>{const p=A.player;return !!p&&p.foot&&hyp(p.pos.x-x,p.pos.z-z)<7}; // not in your face when you start on foot
function about(x,z,r){for(let k=0;k<10;k++){const a=R(0,6.283),d=r*Math.sqrt(Math.random())+k*0.3,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(!wet(X,Z)&&!onMe(X,Z))return [X,Z]}return null}
const fr=new T.Frustum(),pm=new T.Matrix4(),sp=new T.Sphere(new T.Vector3(),1.5);let cam=null,zoomK=1;
function seen(x,z,far){const c=A.camPos;if(!c||!cam)return false;const d=hyp(x-c.x,z-c.z);if(d>far)return false;const y=A.H(x,z);sp.center.set(x,y+1,z);sp.radius=6;const v=fr.intersectsSphere(sp);sp.radius=1.5;if(!v)return d<25;return A.los?A.los({x:c.x,y:c.y,z:c.z},{x,y:y+1.5,z}):true}
function squad(team,n,fwd,side){const s=A.spawnInf(team,fwd);if(!s)return [];if(n<2&&!side)return [s];const h=A.M.hq[team],e=A.M.hq[team==='US'?'GER':'US'],L=hyp(e[0]-h[0],e[1]-h[1])||1,ux=(e[0]-h[0])/L,uz=(e[1]-h[1])/L;let x=s.x,z=s.z;
 if(side)for(let k=0;k<6;k++){const w=side*(1-k/6),X=x-uz*w,Z=z+ux*w;if(!wet(X,Z)){x=X;z=Z;break}}
 // never step out of thin air in front of you: come up from further back instead
 if(!fwd)for(let k=0;k<5&&seen(x,z,300/zoomK);k++){const b=[x-ux*35+R(-20,20),z-uz*35+R(-20,20)];if(wet(b[0],b[1]))continue;x=b[0];z=b[1]}
 if(onMe(x,z)){const p=about(x,z,12);if(p){x=p[0];z=p[1]}}const g={t:-99,at:null},M=[s];put(s,x,z);for(let i=1;i<n;i++)M.push(A.spawnInf(team,fwd));M.forEach((m,i)=>{m.grp=g;m.gi=i;if(i){const p=about(x,z,3+n*0.8);if(p)put(m,p[0],p[1]);else put(m,x,z)}});return M}
X.squad=squad;
// the opening wave, spread along the front. muster (Vietnam) puts part of your platoon around your tank
X.open=function(team,muster){const n=A.infCap/2,foot=A.player.foot,w=n<=12?0:Math.min(210,16*Math.sqrt(n));let m=0; // big sides: squads evenly along the front, in lines one behind the other
 for(const t of['US','GER'])for(let k=n;k>0;k-=C.squad)for(const s of squad(t,Math.min(k,C.squad),foot?0:0.18+0.05*(((n-k)/C.squad|0)%4)+R(0,0.03),w&&w*(((n-k)/C.squad*0.618+0.5)%1*2-1)))if(muster&&t===team&&m<Math.min(20,n*0.75))muster(s,2*m++)};
// reinforcements: today's pace for a small crowd, faster the more men are missing
const due={US:0,GER:0};X.refill=function(cnt,par,dt){for(const t of['US','GER']){const miss=par[t]-cnt[t];if(miss<=0){due[t]=0;continue}due[t]+=dt*Math.max(0.5,miss/7);const n=par[t]>12?Math.min(C.squad,Math.ceil(miss)):1;if(due[t]>=n||due[t]>0&&n===1&&Math.random()<dt*0.5){due[t]=0;const g={t:-99,at:null};let i=0;A.ENTRY.bring(t,n,s=>{s.grp=g;s.gi=i++})}}};
// s just picked s.goal: his squad keeps the one it has for a while, each man with his own spot
X.goal=function(s){const g=s.grp;if(!g||s.sq)return;if(!g.at||A.time-g.t>22){g.at=s.goal;g.t=A.time;return}if(s.goal===g.at)return;
 for(let k=0;k<4;k++){const a=s.gi*1.05+k,d=4+(s.gi%3)*3.2,x=g.at[0]+Math.sin(a)*d,z=g.at[1]+Math.cos(a)*d;if(!wet(x,z)){s.goal=[x,z];return}}};
// is a spot behind cover already somebody's?
X.taken=function(x,z,s){for(const o of around(x,z))if(o!==s&&o.alive&&(o.cov?hyp(o.cov[0]-x,o.cov[1]-z)<1.15:o.engT>0&&hyp(o.x-x,o.z-z)<1.15))return true;return false};
// ---------- elbow room: nobody stands inside anybody else ----------
const G=new Map(),CELL=4.5,key=(x,z)=>Math.floor(x/CELL)*8192+Math.floor(z/CELL),out=[];let turn=0,gt=0;
function around(x,z){out.length=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=G.get(key(x+i*CELL,z+j*CELL));if(a)for(const s of a)out.push(s)}return out}
X.around=around;
// men on the move under squad orders keep a few metres between them (tactics.js)
const marching=s=>{const o=s.tac&&s.or;return !!o&&o.k==='go'&&hyp(o.x-s.x,o.z-s.z)>4};
function space(dt){if((gt-=dt)<=0){gt=0.12;G.clear();for(const s of A.inf){if(!s.alive||s.ride||s.car)continue;const k=key(s.x,s.z),a=G.get(k);if(a)a.push(s);else G.set(k,[s])}}
 turn=(turn+1)%4;const L=A.inf;for(let i=turn;i<L.length;i+=4){const s=L[i];if(!s.alive||s.ride||s.car||s.gh||s.entry||s.tun||s.hs&&s.hs.st!=='come')continue;let x=0,z=0;const wide=marching(s);for(const o of around(s.x,s.z)){if(o===s||!o.alive||Math.abs((o.y||0)-(s.y||0))>1.8)continue;const dx=s.x-o.x,dz=s.z-o.z,d=hyp(dx,dz);if(d>1.25&&wide&&o.team===s.team&&d<4.5){const k=(4.5-d)/d*0.35;x+=dx*k;z+=dz*k;continue}if(d>1.25)continue;if(d<0.02){const a=i;x+=Math.sin(a);z+=Math.cos(a)}else{const k=(1.25-d)/d;x+=dx*k;z+=dz*k}}
  if(x||z){const l=hyp(x,z),m=Math.min(l,1.6*dt*4)/l;A.walk(s,s.x+x*m,s.z+z*m);s.y=A.H(s.x,s.z)+(s.lift||0);if(s.mesh&&s.mesh.isMesh){s.mesh.position.x=s.x;s.mesh.position.z=s.z}}}}
// ---------- limits on noise and smoke: what is near you goes first ----------
const used={},lim={shotFar:7,dust:45,ping:7};let sec=-1;
X.ok=(k,n)=>{if(A.time-sec>1||A.time<sec){sec=A.time;for(const q in used)used[q]=0}used[k]=(used[k]||0)+1;return used[k]<=(n||lim[k])};
X.near=(x,z,d)=>!A.camPos||hyp(A.camPos.x-x,A.camPos.z-z)*zoomK<d;
X.shot=s=>X.near(s.x,s.z,200)||X.ok('shotFar'); // may this shot be heard
// a man close to a burst goes flat
X.duck=(s,d,r)=>{if(s.sq||s.ride||s.car||s.engT>0||d>r||A.wading(s.x,s.z))return;s.engT=1.2;s.cov=null;s.inCov=false;s.stance=2;s.hold=1.2};
// ---------- bodies ----------
if(A.wound){const w0=A.wound;A.wound=function(q,kind,p,d,k){const m=q&&q.mesh;
 if(m&&m.isMesh&&q.bob!==undefined&&(kind==='rifle'||kind==='MG')&&!X.near(q.x,q.z,C.far))return; // too far to see more than a man going down
 const r=w0.apply(this,arguments);if(q&&q.bob!==undefined&&q.mesh&&q.mesh!==m)tidy();return r}}
function tidy(){const max=sel().q==='low'?C.bodiesLow:C.bodies,L=[];for(const s of A.inf)if(!s.alive&&s.lie&&s.mesh&&!s.gone&&s.deadT>1)L.push(s);if(L.length<max)return;let b=null,bs=-1;for(const s of L){const v=(A.camPos?hyp(s.x-A.camPos.x,s.z-A.camPos.z):0)+s.deadT*12;if(v>bs){bs=v;b=s}}if(b)b.deadT=999}
// ---------- drawing: every standing, running, kneeling, lying or falling soldier of one kind goes out in three draws (body, two legs) ----------
const sets=new Map(),cut=new Map();let home=null,lastT=0;
function split(g){let q=cut.get(g);if(q)return q;const n=g.attributes.position.count,lv=g.userData.leg||36,K=Object.keys(g.attributes);const part=(a,b,off)=>{const r=new T.BufferGeometry();for(const k of K){const t=g.attributes[k],z=t.itemSize;r.setAttribute(k,new T.BufferAttribute(t.array.slice(a*z,b*z),z))}if(off)r.translate(off,-0.82,0);return r};
 q=[part(lv*2,n),part(0,lv,0.12),part(lv,lv*2,-0.12)];cut.set(g,q);return q}
function make(set,cap){for(const im of set.im||[]){home.remove(im);im.dispose()}set.cap=cap;set.im=split(set.g).map(g=>{const im=new T.InstancedMesh(g,set.mat,cap);im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.frustumCulled=false;im.count=0;home.add(im);return im})}
const LX=[0,-0.12,0.12];
// the plain shape behind each rounded soldier (retro.js), with the painted sheet's coordinates it needs
const raw=new Map();if(A.ps&&A.ps.stand){const s0=A.ps.stand;A.ps.stand=function(g){const r=s0.apply(this,arguments);if(r!==g&&!raw.has(r)){const p=new T.BufferGeometry();for(const k of['position','normal','color'])p.setAttribute(k,g.attributes[k]);p.setAttribute('aT',g.attributes.position);raw.set(r,p)}return r}}
const setFor=(g,mat)=>{let q=sets.get(g);if(!q){q={g,mat,n:0};sets.set(g,q);make(q,64)}return q};
X.draw=function(c,far){if(A.HEADLESS||!A.scene||!c)return;if(home!==A.scene){home=A.scene;sets.clear()}cam=c;c.updateMatrixWorld();pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);fr.setFromProjectionMatrix(pm);
 zoomK=c.isPerspectiveCamera?Math.tan(c.fov*Math.PI/360)/0.7:1;const cx=c.matrixWorld.elements[12],cz=c.matrixWorld.elements[14],now=A.time,dt=now-lastT;lastT=now;far=far||1e9;
 if(A.gait&&A.gait.ready(A.renderer)){X.drawn=A.gait.draw(far,{fr,sp,zoomK,cx,cz,plain:C.plain});return} // gait.js: bodies that bend
 for(const q of sets.values())q.n=0;let men=0;
 for(const s of A.inf){const m=s.mesh;if(!m||!m.isMesh)continue;if(s.legs||!m.visible||m.parent!==home){m.layers.set(0);continue}m.layers.mask=0; // drawn here instead
  if(s.cx===undefined||dt<0||dt>0.5){s.cx=s.x;s.cz=s.z;s.cv=0;s.cph=s.cph||R(0,6)}
  if(dt>0){const v=Math.min(6,hyp(s.x-s.cx,s.z-s.cz)/dt);s.cx=s.x;s.cz=s.z;s.cv+=(v-s.cv)*Math.min(1,dt*10);s.cph+=s.cv*dt*2}
  const p=m.position;const D=hyp(p.x-cx,p.z-cz);if(D>far)continue;sp.center.set(p.x,p.y+0.9,p.z);if(!fr.intersectsSphere(sp))continue;
  const q=setFor(D*zoomK>C.plain&&raw.get(m.geometry)||m.geometry,m.material);if(q.mat!==m.material){q.mat=m.material;for(const im of q.im)im.material=q.mat}
  if(q.n>=q.cap){const old=q.im.map(im=>im.instanceMatrix.array),k=q.n;make(q,q.cap*2);q.im.forEach((im,i)=>im.instanceMatrix.array.set(old[i]));q.n=k}
  let a=0,b=0;const st=s.alive&&s.engT>0&&!s.cov?s.stance:0;
  if(st===1){m.scale.setScalar(1.1);m.position.y=s.y-0.44;a=-1.35;b=1.15}else if(st!==2&&s.alive){a=Math.sin(s.cph)*0.8*Math.min(1,s.cv/3.5);b=-a}
  m.updateMatrix();const e=m.matrix.elements,o=q.n*16;q.im[0].instanceMatrix.array.set(e,o);
  for(let i=1;i<3;i++){const t=q.im[i].instanceMatrix.array,w=i===1?a:b,cs=Math.cos(w),sn=Math.sin(w),x=LX[i];
   for(let j=0;j<3;j++){const X0=e[j],Y=e[4+j],Z=e[8+j];t[o+j]=X0;t[o+4+j]=Y*cs+Z*sn;t[o+8+j]=Z*cs-Y*sn;t[o+12+j]=e[12+j]+X0*x+Y*0.82}t[o+3]=t[o+7]=t[o+11]=0;t[o+15]=1}
  q.n++;men++}
 for(const q of sets.values())for(const im of q.im){im.count=q.n;im.visible=q.n>0;im.instanceMatrix.needsUpdate=true}X.drawn=men};
{const c0=A.cullVeg;let f0=1e9;A.cullVeg=function(c,far){const r=c0.apply(this,arguments);f0=far;X.draw(c,far);return r};X.redraw=c=>X.draw(c,f0)}
{const u0=A.updateInf;A.updateInf=function(dt){u0.apply(this,arguments);try{space(dt)}catch(e){console.warn('crowd',e)}}}
// ---------- the slider: at deployment and in the settings ----------
const say=n=>`${n} a side`;
X.ui=function(){const n=X.want(),auto=!(Number(sel().men)>0);for(const id of['men','smen']){const el=document.getElementById(id),v=document.getElementById(id+'V'),b=document.getElementById(id+'A');if(!el)continue;el.min=C.min;el.max=X.max();el.step=C.step;el.value=n;v.textContent=say(n);b.classList.toggle('on',auto);b.textContent='Automatic ('+X.auto()+')'}};
document.addEventListener('input',e=>{const id=e.target&&e.target.id;if(id!=='men'&&id!=='smen')return;X.set(+e.target.value);X.ui();if(A.saveSel)A.saveSel()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#menA,#smenA');if(!b)return;X.set(null);X.ui();if(A.saveSel)A.saveSel()});
})(window.AH);
