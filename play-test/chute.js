// Parachute drops (Kevin, 12-29 16:44Z). First time in a match: 30 seconds in the C-47, the jumpmaster's calls, flak, the jump, the canopy, the landing.
// After a death: over the drop zone at once, on the ground about 6 seconds later. Computer paratroopers come down the same way all through the match.
// Maps are switched on in entrance.js (A.ENT.MAPS, kind 'chute'). Loaded after entrance.js.
(function(A){'use strict';
const T=window.THREE,E=A.ENT;if(!T||!E)return;
const R=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,ez=k=>k*k*(3-2*k),PI=Math.PI;
const C=A.CHUTE={on:true,
 high:112,speed:48, // the plane: metres up, m/s
 ride:29,skipTo:1.2, // seconds before you jump; what a skip leaves
 fall:1.15,down:8.6,steer:4.2, // seconds until the canopy opens, metres a second down, metres a second you can steer
 again:{high:46,ride:1.5,down:10.5}, // the short one after a death
 stick:12,you:6, // men in your plane, and how many jump before you
 every:[55,80],drop:8, // computer paratroopers: seconds between planes, most men from one
 lie:22, // seconds a canopy stays on the ground
 info:{sme:['SAINTE-MÈRE-ÉGLISE','6 June 1944 · 505th Parachute Infantry','us'],smdm:['SAINTE-MARIE-DU-MONT','6 June 1944 · 506th Parachute Infantry','us'],driel:['DRIEL','21 September 1944 · 1st Polish Parachute Brigade','uk']}};
for(const m in C.info)E.use(m,'US','chute');
const on=()=>C.on&&A.M&&!A.range&&!A.HEADLESS&&E.kind('US')==='chute',guest=()=>!!(A.NET&&A.NET.mode==='guest'),hosts=()=>!!(A.NET&&A.NET.mode==='host'&&A.TOG);
// the same dice on every page
const dice=(n,i,k)=>{const v=Math.sin(n*12.9898+i*78.233+k*37.719)*43758.5453;return v-Math.floor(v)};
const me=()=>{const p=A.player;return p&&p.ride&&p.ride.ch?p.ride:null};
let planes=[],down=[],nextT=0,scene=null; // down: canopies lying on the ground
// ---------- a place to land: dry, open, on the map ----------
// not into a tree or a hedge
function clearOf(x,z){if(!A.vegNear)return true;if(A.tb)for(const i of A.vegNear(A.tb,x,z)){const t=A.trees[i];if(!t.down&&hyp(t.x-x,t.z-z)<4.2)return false}if(A.bb)for(const i of A.vegNear(A.bb,x,z)){const b=A.bushes[i];if(!b.flat&&hyp(b.x-x,b.z-z)<2.4)return false}return true}
const good=(x,z,r)=>Math.abs(x)<A.HALF-25&&Math.abs(z)<A.HALF-25&&!A.isWater(x,z)&&!A.indoors(x,z,r||1.6)&&(r<1||clearOf(x,z));
function spot(x,z,r){const L=A.HALF-30;x=cl(x,-L,L);z=cl(z,-L,L);for(let i=0;i<70;i++){const a=R(0,6.283),d=(i?R(0,1):0)*(r+i*.6),X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(good(X,Z))return [X,Z]}return null}
// ---------- shapes: plain boxes and tubes with a colour per corner, no shading needed inside ----------
class B{constructor(){this.p=[];this.c=[]}
 q(a,b,c,d,col,k){const h=new T.Color(col).multiplyScalar(k===undefined?1:k);for(const v of[a,b,c,a,c,d]){this.p.push(...v);this.c.push(h.r,h.g,h.b)}}
 box(w,h,l,col,x,y,z){const X=[x-w/2,x+w/2],Y=[y-h/2,y+h/2],Z=[z-l/2,z+l/2],v=(i,j,k)=>[X[i],Y[j],Z[k]];this.q(v(0,1,1),v(1,1,1),v(1,1,0),v(0,1,0),col,1.12);this.q(v(0,0,0),v(1,0,0),v(1,0,1),v(0,0,1),col,.55);this.q(v(1,0,1),v(1,0,0),v(1,1,0),v(1,1,1),col,.9);this.q(v(0,0,0),v(0,0,1),v(0,1,1),v(0,1,0),col,.8);this.q(v(0,0,1),v(1,0,1),v(1,1,1),v(0,1,1),col,.95);this.q(v(1,0,0),v(0,0,0),v(0,1,0),v(1,1,0),col,.75)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g}}
const FL=-.85,RAD=1.5; // floor and radius of the cabin; forward is +z, the door is on the left (+x) near the tail
const DOOR=[-4.5,-3.1];
function tube(b,r,inside){const n=24,st=[];for(let z=-6.2;z<=5.0;z+=.35)st.push(z);const at=(i,z)=>{const a=i/n*2*PI;return [Math.cos(a)*r,Math.sin(a)*r,z]};
 for(let s=0;s<st.length-1;s++)for(let i=0;i<n;i++){const z0=st[s],z1=st[s+1],a=(i+.5)/n*2*PI,x=Math.cos(a),y=Math.sin(a),zm=(z0+z1)/2;if(x>.55&&y>-.62&&y<.72&&zm>DOOR[0]&&zm<DOOR[1])continue;const win=Math.abs(y)<.2&&y>-.02&&Math.abs(zm%1.4+(zm<0?1.4:0)-.7)<.18&&zm>-2.6;if(win)continue;
  const rib=s%4===0,col=inside?rib?0x59604a:0x3d4335:0x4d5138,k=inside?.62+.3*(y*.5+.5)+(x>0&&zm<-2.4?.25:0):.7+.45*(y*.5+.5);
  const stripe=!inside&&zm>-3&&zm<.2?(Math.floor((zm+3)/.64)%2?0x22241f:0xd6d4c6):col;
  if(inside)b.q(at(i,z0),at(i,z1),at(i+1,z1),at(i+1,z0),col,k);else b.q(at(i,z1),at(i,z0),at(i+1,z0),at(i+1,z1),stripe,k)}}
let GO=null,GI=null,MO=null,GC=null,MC=null;
function outer(){if(GO)return GO;const b=new B(),O=0x4d5138,W=0xd6d4c6,K=0x22241f;tube(b,RAD+.06,false);
 const ring=(z0,r0,y0,z1,r1,y1,col)=>{const n=16;for(let i=0;i<n;i++){const p=(j,z,r,y)=>[Math.cos(j/n*2*PI)*r,Math.sin(j/n*2*PI)*r+y,z];b.q(p(i,z1,r1,y1),p(i,z0,r0,y0),p(i+1,z0,r0,y0),p(i+1,z1,r1,y1),col,.7+.45*(Math.sin((i+.5)/n*2*PI)*.5+.5))}};
 ring(4.7,1.55,0,6.6,1.25,-.1,O);ring(6.6,1.25,-.1,8.2,.55,-.3,O);ring(8.2,.55,-.3,8.6,.05,-.3,O);ring(-12,.18,.5,-6.1,1.56,0,O);b.box(1.7,.42,.7,0x1a1f22,0,.82,6.7);
 for(const s of[-1,1]){b.box(4.2,.42,4.2,O,s*3.4,-.95,1.6);b.box(8.6,.26,3.0,O,s*9.4,-.62,1.5);b.box(2.2,.16,1.9,O,s*14.6,-.4,1.4);for(let i=0;i<5;i++)b.box(.62,.3,3.06,i%2?K:W,s*(6.6+i*.62),-.62,1.5);ring(1.5,.75,-.8,4.6,.72,-.8,O);
  b.box(4,.12,1.5,O,s*2.1,.75,-10.7)}
 // engines: two short tubes, moved out to the wings
 const eng=s=>{const n=12,rr=(z0,r0,z1,r1,c)=>{for(let i=0;i<n;i++){const p=(j,z,r)=>[s*2.9+Math.cos(j/n*2*PI)*r,-.8+Math.sin(j/n*2*PI)*r,z];b.q(p(i,z1,r1),p(i,z0,r0),p(i+1,z0,r0),p(i+1,z1,r1),c,.7+.45*(Math.sin((i+.5)/n*2*PI)*.5+.5))}};rr(0,.3,2.4,.74,O);rr(2.4,.74,4.9,.72,O);rr(4.9,.72,5,.1,K)};eng(1);eng(-1);
 b.box(.14,2.9,1.9,O,0,2.1,-10.9);b.box(.13,1.2,1.4,O,0,.95,-9.6);return GO=b.geo()}
function inner(){if(GI)return GI;const b=new B();tube(b,RAD,true);
 b.box(2.36,.08,11.1,0x4a4a3c,0,FL-.04,-.6);for(let z=-5.8;z<4.8;z+=.7)b.box(2.3,.012,.05,0x33342b,0,FL+.006,z); // floor
 for(const s of[-1,1])b.box(.42,.06,s>0?6.6:9.8,0x6d6a50,s*1.06,FL+.45,s>0?1.4:-.4);
 b.box(.025,.025,10.6,0xb8b6a4,-.12,1.02,-.4); // the cable
 const cap=(z,f)=>{const n=20;for(let i=0;i<n;i++){const p=j=>[Math.cos(j/n*2*PI)*RAD,Math.sin(j/n*2*PI)*RAD,z],o=[0,0,z];f?b.q(o,p(i+1),p(i),o,0x34392d,.8):b.q(o,p(i),p(i+1),o,0x34392d,.9)}};cap(-6.15,false);cap(4.9,true);
 // the frame of the door
 for(const z of DOOR)b.box(.1,1.95,.09,0x787a60,1.22,.02,z);b.box(.1,.09,1.45,0x787a60,1.0,1.02,-3.8);b.box(.14,.22,.12,0x22231e,1.0,.72,-2.86);return GI=b.geo()}
const mat=()=>MO||(MO=new T.MeshBasicMaterial({vertexColors:true}));
function plane(cabin){const g=new T.Group();g.add(new T.Mesh(outer(),mat()));if(cabin){const m=new T.Mesh(inner(),mat());g.add(m);const lamp=new T.Mesh(new T.BoxGeometry(.09,.09,.09),new T.MeshBasicMaterial({color:0x3a1512,fog:false}));lamp.position.set(.96,.75,-2.82);g.add(lamp);g.lamp=lamp}
 g.pr=[];for(const s of[-1,1]){const m=new T.Mesh(new T.CircleGeometry(1.75,20),new T.MeshBasicMaterial({color:0x2a2c28,transparent:true,opacity:.22,side:2,depthWrite:false}));m.position.set(s*2.9,-.8,5.1);g.add(m)}
 g.traverse(o=>o.frustumCulled=false);A.scene.add(g);return g}
// ---------- canopies: one picture of a parachute, drawn many times ----------
let IM=null;const m4=new T.Matrix4(),qt=new T.Quaternion(),eu=new T.Euler(),vp=new T.Vector3(),vs=new T.Vector3();
function canopyGeo(){if(GC)return GC;const b=new B(),n=16,r=3.9,rows=5,pt=(i,j)=>{const a=i/n*2*PI,u=.12+(j/rows)*(PI/2-.12),k=1+(i%2?0:.045)*(j/rows);return [Math.cos(a)*Math.sin(u)*r*k,Math.cos(u)*r*.72+6.6,Math.sin(a)*Math.sin(u)*r*k]},P=[0x687046,0x59613c,0x747a50,0x4e5636];
 for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const c=P[(i*7+j*5+(i*j)%3)%4],s=.78+.3*(1-j/rows)+(i%2?.06:0);b.q(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),c,s)}
 for(let i=0;i<n;i+=2){const p=pt(i,rows),s=i<n/4||i>=n*3/4?1:-1,e=[s*.22,1.75,0],w=.018;b.q(p,[p[0]+w,p[1],p[2]+w],[e[0]+w,e[1],e[2]+w],e,0xc9c6b0,.8)}return GC=b.geo()}
function draw(){const L=[];for(const s of A.inf)if(s.pc&&s.pc.st>=2)L.push(s.pc);const r=me();if(r&&r.st===2)L.push(r);if(C.more)L.push(...C.more);for(const c of down)L.push(c);
 if(!IM||IM.parent!==A.scene){if(!L.length)return;MC=MC||new T.MeshBasicMaterial({vertexColors:true,side:2});IM=new T.InstancedMesh(canopyGeo(),MC,70);IM.frustumCulled=false;A.scene.add(IM)}
 let n=0;for(const c of L){if(n>=70)break;const k=c.open===undefined?1:cl(c.open,0,1);if(c.lie!==undefined){const u=cl(c.lie/1.6,0,1),q=C.lie-c.lie;vp.set(c.x+c.dx*u*3.4,c.y-6.2*.13*u-(q<3?(3-q)*.3:0),c.z+c.dz*u*3.4);eu.set(c.dz*u*.25,c.yaw,-c.dx*u*.25);vs.set(1.05,1-.87*ez(u),1.05)}
  else{vp.set(c.x,c.y,c.z);eu.set(c.sx||0,c.yaw||0,c.sz||0);vs.set(.16+.84*k,.55+.45*k,.16+.84*k)}
  IM.setMatrixAt(n++,m4.compose(vp,qt.setFromEuler(eu),vs))}IM.count=n;IM.instanceMatrix.needsUpdate=true}
const lay=(c,dir)=>{const a=dir===undefined?R(0,6.283):dir;down.push({x:c.x,y:c.y,z:c.z,yaw:c.yaw||0,dx:Math.sin(a),dz:Math.cos(a),lie:0})};
// ---------- the way down, the same for everybody: q has x,y,z, vx,vz, T (where to land), st 1 falling, 2 canopy ----------
function drift(q,dt,v){const g=A.H(q.x,q.z);q.t+=dt;q.ph=(q.ph||0)+dt;
 if(q.st===1){q.vy-=9.8*dt;q.vx*=1-dt*.9;q.vz*=1-dt*.9;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;if(q.t>q.fall||q.y-g<20){q.st=2;q.open=0;q.t=0;return 'open'}return ''}
 q.open=Math.min(1,q.open+dt*2.4);q.vy+=(-v-q.vy)*(1-Math.exp(-3.2*dt));q.y+=q.vy*dt;const h=q.y-g,left=Math.max(.35,(h-9)/v),k=1-Math.exp(-1.6*dt);let wx=(q.T[0]-q.x)/left,wz=(q.T[1]-q.z)/left;const w=hyp(wx,wz),m=Math.max(11,h<9?14:0);if(w>m){wx*=m/w;wz*=m/w}q.vx+=(wx-q.vx)*k;q.vz+=(wz-q.vz)*k;if(h<6){q.vx+=(wx-q.vx)*k;q.vz+=(wz-q.vz)*k}q.x+=q.vx*dt;q.z+=q.vz*dt;
 const a=.13*Math.exp(-q.t*.16);q.sx=a*Math.sin(q.ph*2.1)+q.vz*.012;q.sz=a*Math.cos(q.ph*1.7)-q.vx*.012;return q.y<=g+.05?'down':''}
// ---------- computer paratroopers: ordinary soldiers of the match who come back into it from the air ----------
A.pcMan=function(s,dt){const q=s.pc;if(!A.inf.includes(s)){s.pc=null;return false}
 if(q.st===0){const r=q.pl;if(r.gone){free(s);return false}q.yaw=r.yaw+PI;if(q.pos)q.pos(s,q,dt);const w=r.at(q.lx,FL,q.lz);q.x=w[0];q.y=w[1];q.z=w[2]}
 else{const e=drift(q,dt,C.down*(q.k||1));if(e==='open'&&window.SFX&&A.camPos&&hyp(q.x-A.camPos.x,q.z-A.camPos.z)<70)SFX.thud(new T.Vector3(q.x,q.y,q.z),.5);
  if(e==='down'){const y=A.H(q.x,q.z);lay({x:q.x,y,z:q.z,yaw:q.yaw});s.x=q.x;s.z=q.z;const d=q.dead;if(s.prop)s.pc=null;else free(s);if(d&&!s.prop)kill0.apply(null,d);for(let i=0;i<5;i++)A.fx('dust',q.x,y+.1,q.z,R(-1.5,1.5),R(.3,1),R(-1.5,1.5),1,.3,1);return false}}
 if(s.mv){s.mv.x+=q.x-s.x;s.mv.z+=q.z-s.z}s.x=q.x;s.z=q.z;s.y=q.y;s.lift=q.y-A.H(q.x,q.z);s.yaw=q.st?q.yaw+(q.dead?.3*Math.sin(q.ph):0):q.face===undefined?q.yaw:q.face;s.stance=q.low?1:0;s.engT=q.low?.5:0;s.cov=s.ft=null;s.burst=0;s.shootT=1;s.gh=1;if(s.mesh){s.mesh.position.set(s.x,s.y,s.z);s.mesh.rotation.set(0,s.yaw,0);s.mesh.scale.setScalar(1.1)}return true};
function free(s){s.pc=null;s.lift=0;s.gh=0;s.stance=0;s.engT=0;s.y=A.H(s.x,s.z);s.goal=s.wp=null;s.trail=[];s.hold=R(.2,1);if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}
// hit under the canopy: he hangs in it and comes down dead. Inside a plane nobody can be hit
const kill0=A.killInf;A.killInf=function(s){if(s&&s.pc&&s.alive){if(!s.pc.st||s.pc.dead)return;s.pc.dead=Array.from(arguments);if(window.SFX)SFX.splat({x:s.x,y:s.y+1.1,z:s.z});return}return kill0.apply(this,arguments)};
function jump(s,r,T0,n){const q=s.pc,R=n===undefined?(a,b)=>a+Math.random()*(b-a):((k)=>(a,b)=>a+dice(n,q.i,++k)*(b-a))(0),d=[Math.sin(r.yaw),Math.cos(r.yaw)];q.st=1;q.t=0;q.fall=R(.8,1.3);q.vx=d[0]*r.v*.8;q.vz=d[1]*r.v*.8;q.vy=-1;q.T=T0;q.yaw=R(0,6.283);q.low=false;q.k=R(.92,1.1);const w=r.at(2.1,FL-.4,-3.8);q.x=w[0];q.y=w[1];q.z=w[2]}
// ---------- a plane on its way ----------
function fly(o){const r=Object.assign({t:0,bank:0,pitch:0,v:C.speed},o);r.g=plane(o.cabin);const e=new T.Euler(0,0,0,'YXZ'),v=new T.Vector3();
 r.at=(x,y,z)=>{v.set(x,y,z).applyEuler(e.set(r.pitch,r.yaw,r.bank,'YXZ'));return [r.x+v.x,r.y+v.y,r.z+v.z]};
 r.move=dt=>{r.t+=dt;r.x+=Math.sin(r.yaw)*r.v*dt;r.z+=Math.cos(r.yaw)*r.v*dt;r.g.position.set(r.x,r.y,r.z);r.g.rotation.set(r.pitch,r.yaw,r.bank,'YXZ')};r.move(0);planes.push(r);return r}
const drop=r=>{A.scene.remove(r.g);r.gone=true};
// idle men of the airborne side, far from you and out of your sight
function idle(n){const p=A.player,L=[];if(!p)return L;for(const s of A.inf)if(s.alive&&s.team==='US'&&!s.sq&&!s.ride&&!s.car&&!s.pc&&!s.dd&&!s.snp&&!s.nest&&!s.gh&&!s.entry&&!s.med&&!s.tun&&!(s.engT>0)&&hyp(s.x-p.pos.x,s.z-p.pos.z)>170)L.push(s);L.sort(()=>Math.random()-.5);return L.slice(0,n)}
function pass(){const men=idle(C.drop);if(men.length<4)return false;const f=A.footFrontPoint?A.footFrontPoint('US'):A.M.points[1],h=A.M.hq.US,dx=h[0]-f.x,dz=h[1]-f.z,L=hyp(dx,dz)||1,k=Math.min(L,R(120,190))/L,c=spot(f.x+dx*k,f.z+dz*k,40);if(!c)return false;
 const yaw=Math.atan2(-dx,-dz)+R(-.7,.7),s=Math.sin(yaw),z=Math.cos(yaw),far=C.speed*17,y=Math.max(A.H(c[0],c[1]),0)+C.high+R(-6,14);
 const r=fly({x:c[0]-s*far,z:c[1]-z*far,y,yaw,ai:1,c,men});men.forEach((m,i)=>{m.pc={st:0,pl:r,lx:0,lz:-2+i*.6,i};m.sq=null;m.grp=null;m.lift=0});
 if(hosts()){r.seed=r0();r.L=men.map((m,i)=>row(r,i,men.length));A.NET.ev.push(['ep',r.seed,r.x,r.z,r.y,r.yaw,men.length,...r.L.flat()].map(v=>typeof v==='number'?Math.round(v*1000)/1000:v))}return true}
const r0=()=>1+Math.floor(Math.random()*9999),row=(r,i,n)=>{const a=(i-n/2)*13;return spot(r.c[0]+Math.sin(r.yaw)*a+R(-9,9),r.c[1]+Math.cos(r.yaw)*a+R(-9,9),10)||r.c};
// a friend's page: the same plane from the host's note, with pictures of the men; the real ones appear where these come down
C.event=function(e){const[k,x,z,y,yaw,n,...L]=e.slice(1);if(!on()||!guest()||![k,x,z,y,yaw,n,...L].every(Number.isFinite)||!Number.isInteger(n)||n<1||n>12||L.length!==n*2||hyp(x,z)>2500||y>400)return;
 const r=fly({x,z,y,yaw,ai:1,men:[],seed:k,L:[]});for(let i=0;i<n;i++){const m=E.spawn();m.sq='other';m.grp=null;m.pc={st:0,pl:r,lx:0,lz:-2+i*.6,i};r.men.push(m);r.L.push([L[i*2],L[i*2+1]])}};
function aiPlanes(dt){for(let i=planes.length-1;i>=0;i--){const r=planes[i];if(r.gone){planes.splice(i,1);continue}if(r.mine)continue;r.move(dt);
  if(r.burn){r.burn+=dt;r.pitch+=dt*.035;r.bank+=dt*.12*r.burn*.3;r.y-=dt*r.burn*4.5;if(Math.random()<dt*45){const w=r.at(2.9,-.6,0);A.fx('fire',w[0],w[1],w[2],R(-2,2),R(-1,1),R(-2,2),R(.4,.9),R(.9,1.8),1);A.fx('dark',w[0],w[1],w[2],R(-1,1),R(0,2),R(-1,1),R(2,3.5),1.2,2.4)}if(r.y<A.H(cl(r.x,-A.HALF,A.HALF),cl(r.z,-A.HALF,A.HALF))+4||r.burn>14){if(r.y<40){A.burst('he',r.x,Math.max(0,r.y),r.z,4);if(window.SFX)SFX.heBurst({x:r.x,y:r.y,z:r.z},2)}drop(r)}continue}
  if(r.ai){const run=(r.t-15.6)/.42;for(const m of r.men){const q=m.pc;if(q&&q.pl===r&&!q.st&&run>q.i){jump(m,r,r.L?r.L[q.i]:row(r,q.i,r.men.length),r.seed)}}
   const p=A.camPos;if(p&&!E.live()){const d=hyp(r.x-p.x,r.z-p.z),v=.5*cl(1-(d-60)/520,0,1);hum=Math.max(hum,v)}if(r.t>5&&r.t<26&&Math.random()<dt*1.3)burst(r,R(18,60),.5)}
  if(r.t>(r.life||38))drop(r)}}
let hum=0,hummed=false;
// a burst of flak near plane r
function burst(r,d,v){const a=R(0,6.283),w=r.at(Math.cos(a)*d,Math.sin(a)*d*.55,R(-6,30));A.fx('flash',w[0],w[1],w[2],0,0,0,.09,2.6);for(let i=0;i<5;i++)A.fx('dark',w[0]+R(-1.4,1.4),w[1]+R(-1.4,1.4),w[2]+R(-1.4,1.4),R(-1,1),R(-.6,.6),R(-1,1),R(3,5),R(1.4,2.6),.5);if(window.SFX)SFX.heBurst({x:w[0],y:w[1],z:w[2]},v)}
const trace=r=>{if(!E.shot)return;const s=R(-1,1),b=r.at(R(6,40)*(Math.random()<.8?1:-1),R(-9,16),R(-16,20)),x=cl(b[0]+R(-160,160),-590,590),z=cl(b[2]+R(-160,160),-590,590),y=A.H(x,z)+2;for(let i=0;i<5;i++)E.shot([x,y,z],[b[0]+s*i,b[1],b[2]+i],-i*.1)};
// ---------- you ----------
// quick: the short one. T0: where you would have stood
function board(p,quick){if(p.entry&&A.ENTRY)A.ENTRY.stopPlayer(p);p.from=null;const o=arguments[2],hum=o?o.men:hosts()?A.TOG.humans():1;const T0=[p.pos.x,p.pos.z],yaw=p.yaw,H0=Math.max(A.H(T0[0],T0[1]),0),hi=quick?C.again.high:C.high,sec=quick?C.again.ride:C.ride,back=quick?30:58,s=Math.sin(yaw),c=Math.cos(yaw);
 const far=C.speed*sec+back;const r=fly({x:T0[0]-s*far,z:T0[1]-c*far,y:H0+hi,yaw,cabin:true,mine:true});
 Object.assign(r,{ch:1,ent:true,foot:true,p,st:0,quick,left:sec,T:T0,face:yaw,open:0,eye:.8,lx:-.05,lz:quick?-3.6:2.3,ang:0,men:[],wing:[]});
 p.ride=r;p.crouched=false;p.vel.set(0,0,0);p.yaw=quick?yaw+PI/2:yaw+PI+.12;p.pitch=quick?-.12:0;p.sqOn=true; // the squad forms up once you are down
 if(!quick){const n=C.stick;for(let i=0;i<n;i++){if(i>=C.you&&i<C.you+hum)continue;const m=E.spawn();m.sq=m.grp=null;m.snp=null;const k=i<C.you?i:i-1,side=k%2?1:-1,z=k<C.you?-2.0+Math.floor(k/2)*.95:1.3+(k-C.you>>1)*1.0;m.pc={st:0,pl:r,i,lx:side*.98,lz:z,seat:[side*.98,z],low:true,up:0,pos:manAt};r.men.push(m)}
  r.wing.push(fly({x:r.x+c*46-s*14,z:r.z-s*46-c*14,y:r.y+3,yaw,life:C.ride+9}),fly({x:r.x-c*44-s*22,z:r.z+s*44-c*22,y:r.y+7,yaw,life:C.ride+9}));for(const w of r.wing)w.sisters=1}
 sit(p,r);return r}
// where a man of your stick is: on the bench, standing in line, shuffling to the door
function manAt(s,q,dt){const r=q.pl;if(r.up)q.up=Math.min(1,q.up+dt*1.3);q.low=q.up<.35;const u=ez(q.up),line=Math.max(0,q.i-(r.out||0)),x=-.08,z=-3.55+line*.72+(q.i>C.you?.5:0);q.zz=q.zz===undefined?-3.55+q.i*.66:q.zz+cl(z-q.zz,-3*dt,3*dt);q.lx=q.seat[0]+(x+(line<1&&r.go?.75:0)-q.seat[0])*u;q.lz=q.seat[1]+(q.zz-q.seat[1])*u;q.face=q.up<.4?r.yaw-PI/2*Math.sign(q.seat[0]):r.yaw+PI-(line<1?PI/2:0)+.1*Math.sin(A.time*1.3+q.i)}
const _w=new T.Vector3();
function sit(p,r){const w=r.at(r.lx,FL,r.lz);p.pos.set(w[0],w[1],w[2]);p.eye=r.eyeH||1.62;p.ground=true;p.vel.set(0,0,0);p.speed=0;p.ads=0;p.spr=0;p.bob=0}
const say=(w,t,o)=>E.say(w,t,o);
function start(p,o){const r=board(p,false,o),I=C.info[A.mapKey]||['','',''],us=I[2]==='us',men=r.men,jm=(t,o)=>say('Jumpmaster',t,Object.assign({yell:1,sec:2},o)),clip=(L,sec)=>us?E.manSay(men,L,sec):null;r.eyeH=1.12;
 E.start({kind:'chute',eta:()=>r.left,skip(){if(A.NET&&A.NET.mode&&A.TOG.skip(r))return;r.left=Math.min(r.left,C.skipTo);r.up=1;r.out=C.you;r.go=1;for(const m of men)if(m.pc&&!m.pc.st){m.pc.up=1;if(m.pc.i<C.you)jump(m,r,near(r,m.pc.i))}r.x=r.T[0]-Math.sin(r.yaw)*(58+C.speed*r.left);r.z=r.T[1]-Math.cos(r.yaw)*(58+C.speed*r.left);for(const w of r.wing)drop(w);r.lz=-3.6;r.lx=-.05;lamp(r,1)},
  done:()=>r.st>=2||p.ride!==r,dead:false,tick(dt,e){E.engine(r.st?null:'plane',.6);flakTick(r,dt,e)},
  beats:[[99,()=>E.title(I[0],I[1],5.5)],[25.6,()=>us?clip(["My mom still thinks I'm a cook.",'I joined for the free trip to France. Nobody mentioned the walking.'],3):E.manSay(men,['Is it just me, or is Holland mostly ditches?'],3)],
   [22.4,()=>{lamp(r,0);E.buzzer();E.shout('GET READY!');jm('Get ready!')}],[19.8,()=>{r.up=1;jm('Stand up!')}],[17.2,()=>{jm('Hook up!');if(window.SFX)SFX.reload&&SFX.reload()}],
   [15,()=>{burst(r,16,1.1);shake(r,1)}],[14.2,()=>jm('Check equipment!')],[12.2,()=>{const w=r.wing[0];if(w){w.burn=.01;const a=w.at(2.9,-.6,0);A.burst('he',a[0],a[1],a[2],2);if(window.SFX)SFX.heBurst({x:a[0],y:a[1],z:a[2]},1.3)}shake(r,.8)}],
   [11.4,()=>clip(['Holy shit, that almost took my head off!','Oh shit, oh shit, oh shit!'],2)||say('Paratrooper',"They're hit! They're going down!",{sec:2})],[9.6,()=>{E.shout('10 SECONDS');jm('Stand in the door!')}],[7,()=>{burst(r,13,1.2);shake(r,1.3);clip(['God, if you\'re listening, now would be fucking great!','Keep your head down, Ohio!'],2)}],
   [C.you*.55+.5,()=>{lamp(r,1);E.buzzer();r.go=1;E.shout('GO! GO! GO!');jm('Go! Go! Go!',{sec:2.6})}],[.7,()=>clip(["Jump! Don't land on your rifle!"],2)||jm('Go!',{sec:1.2})]]});return r}
const lamp=(r,g)=>{if(r.g.lamp){r.g.lamp.material.color.setHex(g?0x35ff5a:0xff2a18);r.g.lamp.scale.setScalar(1.5)}};
const shake=(r,k)=>{A.shake=Math.max(A.shake||0,k);r.kick=(r.kick||0)+k*.11*(Math.random()<.5?-1:1)};
const near=(r,i)=>{const a=(i-C.you)*11+R(-3,3),b=R(8,20)*(Math.random()<.5?-1:1),s=Math.sin(r.yaw),c=Math.cos(r.yaw);return spot(r.T[0]+s*a+c*b,r.T[1]+c*a-s*b,8)||r.T};
function flakTick(r,dt,e){if(r.st)return;if(e<18&&(r.ft=(r.ft||0)-dt)<=0){r.ft=R(.35,1.3);burst(r,R(20,75),R(.3,.7));if(Math.random()<.35)shake(r,R(.2,.5))}if(e<15&&(r.tt=(r.tt||0)-dt)<=0){r.tt=R(.12,.5);trace(r)}}
// every step while something carries you
function step(p,r,dt){r.move(dt);if(r.st===0){r.left-=dt;r.kick=(r.kick||0)*Math.exp(-1.1*dt);r.kv=(r.kv||0)+(-r.bank*7-(r.kv||0)*1.6)*dt+r.kick*dt*9;r.bank+=r.kv*dt+Math.sin(r.t*.9)*.0006;r.pitch=.02*Math.sin(r.t*.7);
   if(r.up){r.u=Math.min(1,(r.u||0)+dt*1.1);r.eyeH=1.12+.5*ez(r.u)}
   if(r.go&&!r.quick&&!r.sh)for(const m of r.men){const q=m.pc;if(q&&!q.st&&q.pl===r&&q.i<C.you&&r.left<(C.you-q.i)*.55+.2){jump(m,r,near(r,q.i));r.out=q.i+1}}
   if(!r.quick&&r.up){const k=Math.max(0,(r.i||C.you)-(r.out||0)),z=-3.55+k*.72+(k?.45:0);r.lz+=cl(z-r.lz,-3*dt,3*dt);r.lx+=((k?-.42:-.05)-r.lx)*dt*2}
   if(r.left<.55){r.lx+=(1.05-r.lx)*dt*7;const w=r.yaw+PI/2,d=Math.atan2(Math.sin(w-p.yaw),Math.cos(w-p.yaw));p.yaw+=d*Math.min(1,dt*7);p.pitch+=(-.25-p.pitch)*dt*5}
   sit(p,r);
   if(r.left<=0){r.st=1;r.t0=0;const w=r.at(2.1,FL-.3,-3.8),s=Math.sin(r.yaw),c=Math.cos(r.yaw),q=r.me={st:1,t:0,fall:r.quick?.45:C.fall,x:w[0],y:w[1],z:w[2],vx:s*r.v*.8,vz:c*r.v*.8,vy:-1.5,T:r.T,ph:0};r.go=1;E.engine(null,0);
    // the rest of the stick follows you out
    for(const m of r.men){const q=m.pc;if(q&&!q.st)q.wait=(q.i-C.you)*.55}
    r.look=p.yaw}
   return}
 if(!r.sh)for(const m of r.men){const q=m.pc;if(q&&!q.st&&(q.wait-=dt)<=0){jump(m,r,near(r,q.i))}}
 const q=r.me,I=p.inp0||{};
 if(q.st===2){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),f=I.f||0,d=I.s||0,h=q.y-A.H(q.x,q.z);if(h>9&&(f||d)){const l=Math.max(1,hyp(f,d)),k=C.steer*dt*1.5/l,x=r.T[0]+(s*f-c*d)*k,z=r.T[1]+(c*f+s*d)*k,L=A.HALF-30;if(Math.abs(x)<L&&Math.abs(z)<L)r.T=q.T=[x,z]}
  if(h<(r.ok?14:45)&&(r.ok||0)<2){r.ok=h<14?2:1;if(!good(r.T[0],r.T[1]))r.T=q.T=spot(r.T[0],r.T[1],7)||r.T}}
 const e=drift(q,dt,r.quick?C.again.down:C.down);p.pos.set(q.x,q.y,q.z);p.eye=1.62;p.ground=false;p.vel.set(0,0,0);r.x0=q.x;
 if(e==='open'){r.st=2;A.shake=Math.max(A.shake||0,1.1);r.jolt=1;if(window.SFX){SFX.thud(p.eyePos(new T.Vector3()),1.4);E.wind&&E.wind(.35)}const w=r.face,d=Math.atan2(Math.sin(w-p.yaw),Math.cos(w-p.yaw));r.turn=d}
 // the canopy opens and turns you towards the fight
 if(r.st===2&&r.turn){const k=Math.min(1,dt*1.8),d=r.turn*k;r.turn-=d;if(Math.abs(r.turn)<.01)r.turn=0;p.yaw+=d;p.pitch+=(-.3-p.pitch)*dt*1.2}
 if(r.st===2&&!r.quick){if((r.tt=(r.tt||0)-dt)<=0){r.tt=R(.15,.7);const x=q.x+R(-90,90),z=q.z+R(-90,90);if(E.shot)for(let i=0;i<4;i++)E.shot([x,A.H(cl(x,-590,590),cl(z,-590,590))+1.5,z],[q.x+R(-9,9),q.y+R(-3,12),q.z+R(-9,9)],-i*.09);if(window.SFX&&Math.random()<.4)SFX.whiz({x:q.x+R(-3,3),y:q.y+1.6,z:q.z+R(-3,3)},R(1,4))}}
 if(e==='down'){const y=A.H(q.x,q.z);const bk=p.yaw+PI;lay({x:q.x+Math.sin(bk)*3,y,z:q.z+Math.cos(bk)*3,yaw:q.yaw||0},bk);p.ride=null;p.pos.set(q.x,y,q.z);p.floor=y;p.ground=true;p.vel.set(0,0,0);p.land=.16;p.eye=.75;p.punch=.05;p.bornT=A.time;for(const s of A.inf)if(s.sq===p)s.sq=null;p.sqOn=false;A.shake=Math.max(A.shake||0,.7);if(window.SFX){SFX.thud(p.eyePos(new T.Vector3()),1);E.wind&&E.wind(0)}for(let i=0;i<9;i++)A.fx('dust',q.x,y+.1,q.z,R(-2,2),R(.3,1.2),R(-2,2),1.1,.4,1.2);if(!r.sh){r.mine=false;r.life=r.t+6}}}
// ---------- hooks on the player ----------
function hook(){const S=A.Soldier&&A.Soldier.prototype;if(!S||S.chH)return;S.chH=1;const ch=s=>s.ride&&s.ride.ch?s.ride:null,held=s=>ch(s)||s.ride&&s.ride.en;
 {const f=S.tick;S.tick=function(dt){const r=ch(this);if(!r||!this.alive)return f.call(this,dt);this.inp0={f:this.inp.f,s:this.inp.s};this.inp.fire=this.inp.ads=false;step(this,r,dt);this.tur=this.yaw}}
 for(const k of['jump','crouch','swap','reload','trigger','use','order'])if(S[k]){const f=S[k];S[k]=function(){if(held(this))return;return f.apply(this,arguments)}}
 {const f=S.render;S.render=function(){if(ch(this))return;return f.apply(this,arguments)}}
 {const f=S.draw;S.draw=function(){if(ch(this))return;return f.apply(this,arguments)}}
 {const f=S.cam;S.cam=function(c){f.call(this,c);const r=ch(this);if(!r)return;if(r.st===0){const a=this.yaw-r.yaw;c.rotateZ(r.bank*Math.cos(a));c.rotateX(r.bank*Math.sin(a))}else{const q=r.me;if(q.st===1){const k=q.t/q.fall;c.rotateZ(1.1*Math.sin(k*2.6));c.rotateX(-.5*Math.sin(k*PI))}else{const a=this.yaw,sx=q.sx||0,sz=q.sz||0;c.rotateZ((sz*Math.cos(a)+sx*Math.sin(a))*.9+.7*Math.max(0,1-q.t*1.6)*Math.sin(q.t*7));c.rotateX((sx*Math.cos(a)-sz*Math.sin(a))*.7)}}}}
 {const f=A.toFoot;if(f)A.toFoot=function(g,i){const o=A.player,d=o.alive===false&&!o.fly,n=f.apply(this,arguments);if(on()&&d&&n&&n!==o&&!o.net&&n.foot&&!n.fly&&n.team==='US'&&!(i>=0)){if(hosts())A.TOG.plane(n,true);else board(n,true);E.shout('GO!');if((C.info[A.mapKey]||[])[2]==='us')E.manSay(A.inf.filter(s=>s.alive&&s.team==='US').slice(0,12),["Jump! Don't land on your rifle!"],2);lamp(n.ride,1);if(n.ride)E.engine('plane',.5)}return n}}}
// ---------- start, step, reload ----------
Object.assign(C,{board,start,pass,spot,near,jump,lay,lamp,manAt,FL});
C.reset=()=>{C.more=null;planes=[];down=[];IM=null;hum=0;nextT=R(5,9);scene=A.scene};
{const f=E.begin;E.begin=function(){C.reset();return f.apply(this,arguments)}}
{const f=E.other;E.other=function(k){if(k!=='chute')return f?f(k):false;hook();const p=A.player;if(!on())return false;if(!p.foot){nextT=4;return false}start(p);return true}}
{const f=E.frame;E.frame=function(dt){hook();f.apply(this,arguments);if(!on())return;if(scene!==A.scene)C.reset();hum=0;aiPlanes(dt);const r=me();if(!r){for(const q of planes)if(q.mine&&!q.sh)q.mine=false}
 if(guest())for(const s of A.inf.slice())if(s.prop&&s.pc&&!A.pcMan(s,dt)){if(s.mesh)A.scene.remove(s.mesh);const i=A.inf.indexOf(s);if(i>=0)A.inf.splice(i,1)}
 if(hum>.02){E.engine('plane',hum);hummed=true}else if(hummed&&!E.live()&&!(r&&!r.st)){E.engine(null,0);hummed=false}
 for(let i=down.length-1;i>=0;i--)if((down[i].lie+=dt)>C.lie)down.splice(i,1);
 if(!A.ended&&!guest()&&!(r&&!r.quick)&&(nextT-=dt)<=0)nextT=pass()?R(C.every[0],C.every[1]):8;draw()}}
// the plane comes from beyond the edge of the map: no minefield warning on the way in
{const f=A.oobStep;if(f)A.oobStep=function(){const o=me();if(!o)return f.apply(this,arguments);const w=A.EDGE.on;A.EDGE.on=false;try{return f.apply(this,arguments)}finally{A.EDGE.on=w}}}
// a saved match: nobody hangs in the air, everybody stands somewhere dry
E.afterResume=()=>{if(E.kind('US')!=='chute')return;for(const r of planes)drop(r);planes=[];const h=A.M.hq.US,fix=(x,z)=>good(x,z,.3)?null:spot(Math.abs(x)<A.HALF-25&&Math.abs(z)<A.HALF-25?x:h[0],Math.abs(x)<A.HALF-25&&Math.abs(z)<A.HALF-25?z:h[1],14);
 for(const s of A.inf){const was=s.pc;if(was)free(s);if(s.team!=='US'||!was&&Math.abs(s.x)<A.HALF-6&&Math.abs(s.z)<A.HALF-6)continue;const q=fix(s.x,s.z);if(q){s.x=q[0];s.z=q[1];s.y=A.H(s.x,s.z);if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}}
 const p=A.player;if(p&&p.foot&&!p.fly){p.ride=null;const q=fix(p.pos.x,p.pos.z);if(q)p.pos.set(q[0],A.H(q[0],q[1]),q[1])}};
})(window.AH);
