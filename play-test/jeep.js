// Jeeps: one parked at every point and one at each start line. Get in, the squad climbs aboard, drive, get out anywhere.
(function(A){'use strict';
const T=THREE,V3=T.Vector3,S=A.Soldier.prototype,hyp=Math.hypot,clamp=A.clamp;
const J=A.JEEP={max:22,rev:6,acc:8.5,brake:17,coast:2.2,steer:1.5,reach:3.6,hp:100,back:45,idle:75,cam:6.4}; // speeds in m/s; numbers are for feel, not from a manual
A.jeeps=[];
// where people sit, in metres: left, up, forward. The driver is first
const SEAT=[[0.36,-0.22,-0.28],[-0.36,-0.22,-0.28],[0.38,-0.12,-1.12],[-0.38,-0.12,-1.12],[0,-0.02,-1.5]];
const WH=[[0.68,1.02],[-0.68,1.02],[0.68,-1.02],[-0.68,-1.02]];
// ---------- the model: one mesh for the body, four wheels ----------
const geo={};let wheelG=null;
function merge(parts){const P=[],N=[],C=[];for(const [g0,c] of parts){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position.array,n=g.attributes.normal.array,q=new T.Color(c);for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i])}for(let i=0;i<p.length;i+=3)C.push(q.r,q.g,q.b)}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(P,3));r.setAttribute('normal',new T.Float32BufferAttribute(N,3));r.setAttribute('color',new T.Float32BufferAttribute(C,3));return r}
const bx=(w,h,l,x,y,z,c,rx)=>{const g=new T.BoxGeometry(w,h,l);if(rx)g.rotateX(rx);g.translate(x,y,z);return [g,c]};
const cy=(r,l,x,y,z,c,ax)=>{const g=new T.CylinderGeometry(r,r,l,12);if(ax==='x')g.rotateZ(Math.PI/2);else if(ax==='z')g.rotateX(Math.PI/2);g.translate(x,y,z);return [g,c]};
function body(kind,c){const id=kind+c;if(geo[id])return geo[id];const D=new T.Color(c).multiplyScalar(0.72).getHex(),K=0x1b1c1a,M=0x3a3b36,SE=0x5b5236,L=0xd9d3b0,p=[];
 p.push(bx(0.9,0.14,3.1,0,0.42,0,K),bx(1.36,0.08,1.75,0,0.55,-0.62,D)); // frame and floor
 for(const s of[-1,1]){p.push(bx(0.06,0.34,1.0,s*0.68,0.74,-1.05,c),bx(0.06,0.16,0.75,s*0.68,0.64,-0.2,c),bx(0.3,0.05,0.86,s*0.62,0.82,1.02,c),bx(0.3,0.24,0.05,s*0.62,0.7,1.45,D),bx(0.3,0.05,0.5,s*0.6,0.6,0.42,D),bx(0.46,0.1,0.44,s*0.36,0.66,-0.32,SE),bx(0.46,0.42,0.09,s*0.36,0.9,-0.58,SE,-0.14))}
 p.push(bx(1.2,0.3,0.1,0,0.78,-1.18,SE,-0.1),bx(1.2,0.1,0.36,0,0.68,-0.98,SE),bx(1.36,0.34,0.06,0,0.74,-1.56,c),bx(1.3,0.38,0.06,0,0.84,0.34,D)); // rear bench, tail, dashboard
 if(kind==='kubel'){p.push(bx(1.0,0.1,1.2,0,0.92,0.92,c,0.16),bx(1.0,0.34,1.1,0,0.72,0.92,c),bx(0.98,0.3,0.06,0,0.72,1.5,c,-0.3),cy(0.3,0.14,0,1.07,1.0,K),cy(0.13,0.15,0,1.08,1.0,M));for(const s of[-1,1])p.push(bx(0.05,0.36,1.0,s*0.7,0.78,-0.25,c),cy(0.09,0.12,s*0.5,0.93,1.42,L,'z'))}
 else{p.push(bx(0.94,0.36,1.14,0,0.8,0.92,c),bx(0.86,0.05,1.1,0,1.0,0.92,c),bx(0.94,0.44,0.05,0,0.78,1.5,D));for(let i=-3;i<=3;i++)p.push(bx(0.035,0.32,0.02,i*0.08,0.8,1.53,K));for(const s of[-1,1])p.push(cy(0.085,0.06,s*0.36,0.84,1.52,L,'z'));p.push(cy(0.33,0.17,-0.28,0.92,-1.68,K,'z'),bx(0.18,0.36,0.1,0.42,0.86,-1.64,D));if(kind==='gaz')for(const s of[-1,1])p.push(bx(0.05,0.3,0.7,s*0.7,0.86,-0.1,c))}
 p.push(bx(1.44,0.12,0.09,0,0.46,1.66,D),bx(1.34,0.05,0.04,0,1.62,0.3,c),bx(1.34,0.05,0.04,0,1.06,0.36,c),bx(0.04,0.56,0.04,0,1.34,0.33,c));for(const s of[-1,1])p.push(bx(0.045,0.6,0.045,s*0.66,1.33,0.33,c)); // bumper and the open windscreen frame
 p.push(cy(0.022,0.5,0.36,0.95,0.16,K,'z'));{const g=new T.TorusGeometry(0.17,0.016,5,14);g.rotateX(-0.45);g.translate(0.36,1.02,0.02);p.push([g,K])}
 return geo[id]=merge(p)}
function wheel(){if(wheelG)return wheelG;return wheelG=merge([cy(0.36,0.17,0,0,0,0x191a18,'x'),cy(0.2,0.19,0,0,0,0x4c4f3c,'x'),bx(0.2,0.05,0.3,0,0,0,0x2b2d24)])}
// your side's car: Willys, Kübelwagen, M151 or GAZ-69
function kindOf(team){if(A.era==='vn')return team==='US'?['jeep',0x4a5233,'M151 jeep']:['gaz',0x565c3c,'GAZ-69'];const d=A.isDesertMap&&A.isDesertMap();if(team==='GER'&&A.axis==='JPN')return ['gaz',0x7a734c,'Type 95 Kurogane'];if(team==='GER')return ['kubel',d?0xa08c5c:0x666a55,'Kübelwagen'];return ['jeep',d?0x9a8658:0x525a35,'jeep']}
function mesh(k){const g=new T.Group(),m=A.mat(0xffffff,{vc:1});g.rotation.order='YXZ';g.add(new T.Mesh(body(k[0],k[1]),m));g.w=WH.map(w=>{const o=new T.Group(),q=new T.Mesh(wheel(),m);o.position.set(w[0],0.36,w[1]);o.rotation.order='YXZ';o.add(q);g.add(o);return q});return g}
// ---------- parking ----------
function spotNear(x,z,r0,r1){for(let k=0;k<90;k++){const a=Math.random()*6.283,r=r0+(r1-r0)*Math.random()+k*0.2,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(Math.abs(X)>A.HALF-15||Math.abs(Z)>A.HALF-15||A.isWater(X,Z)||A.indoors(X,Z,3)||Math.abs(A.H(X+1.5,Z)-A.H(X-1.5,Z))>0.9||Math.abs(A.H(X,Z+1.5)-A.H(X,Z-1.5))>0.9)continue;
  if(A.vegNear(A.tb,X,Z).some(i=>!A.trees[i].down&&hyp(A.trees[i].x-X,A.trees[i].z-Z)<3.2)||A.jeeps.some(j=>hyp(j.pos.x-X,j.pos.z-Z)<8))continue;return [X,Z]}return null}
function park(j){const h=j.home,at=spotNear(h.x,h.z,h.r0,h.r1);if(!at)return false;j.pos.set(at[0],A.H(at[0],at[1]),at[1]);const c=A.M.points[1],w0=hyp(c.x-at[0],c.z-at[1])>40?Math.atan2(c.x-at[0],c.z-at[1]):Math.random()*6.283;j.yaw=w0; // parked with open ground ahead, towards the middle of the map if that is free
 for(const da of[0,0.4,-0.4,0.8,-0.8,1.2,-1.2,1.7,-1.7,2.3,-2.3,3.1]){const w=w0+da,X=at[0]+Math.sin(w)*28,Z=at[1]+Math.cos(w)*28;if(A.footClear(at[0],A.H(at[0],at[1])+1,at[1],X,A.H(X,Z)+1,Z)){j.yaw=w;break}}
 j.v=j.vx=j.vz=j.vy=j.st=0;j.px=j.rz=0;j.hp=J.hp;j.dead=0;j.idle=0;j.left=0;if(j.mesh)j.mesh.visible=true;settle(j,1);return true}
function setup(team){const k=kindOf(team);A.jeepM=A.M;A.jeeps=[];const P=A.M.points.map(p=>({x:p.x,z:p.z,r0:12,r1:26}));for(const t of['US','GER']){const h=A.M.hq[t];P.push({x:h[0],z:h[1],r0:12,r1:30})}
 for(const h of P){const j={home:h,pos:new V3(),yaw:0,name:k[2],spin:0,mesh:A.HEADLESS?null:mesh(k),driver:null};if(!park(j))continue;if(j.mesh)A.scene.add(j.mesh);A.jeeps.push(j)}}
function boom(j,by){if(j.dead)return;const d=j.driver;j.dead=J.back;const p=j.pos.clone();p.y+=0.6;A.burst('he',p.x,p.y,p.z,1.3);A.burst('kill',p.x,p.y,p.z);if(window.SFX)SFX.heBurst(p,1);if(j.mesh)j.mesh.visible=false;for(const s of A.inf)if(s.car===j)A.killInf(s,by,'HE');if(d){leave(d,true);d.hurt(400,p,by&&by.v?`a hit on the ${j.name} from a ${by.v.name}`:`the burning ${j.name}`,by)}}
A.jeepHurt=(j,n,by)=>{if(j.dead||by&&j.driver&&by.team===j.driver.team&&by!==j.driver)return;j.hp-=n;if(j.hp<=0)boom(j,by)};
// ---------- shells and blast ----------
const _a=new V3(),_b=new V3();
A.jeepShot=function(p0,d,len,s){let best=null;for(const j of A.jeeps){if(j.dead||s.owner&&(j.driver===s.owner||j.driver&&j.driver.team===s.owner.team))continue;const dx=j.pos.x-p0.x,dz=j.pos.z-p0.z,a=dx*d.x+dz*d.z;if(a<-3||a>len+3)continue;const c=Math.cos(j.yaw),n=Math.sin(j.yaw),ox=-(dx*c-dz*n),oz=-(dx*n+dz*c),oy=p0.y-j.pos.y,vx=d.x*c-d.z*n,vz=d.x*n+d.z*c;let t0=0,t1=len;
  for(const [o,v,lo,hi] of[[ox,vx,-0.72,0.72],[oy,d.y,0.25,1.05],[oz,vz,-1.65,1.65]]){if(Math.abs(v)<1e-6){if(o<lo||o>hi){t0=1;t1=0}continue}let q=(lo-o)/v,r=(hi-o)/v;if(q>r){const w=q;q=r;r=w}t0=Math.max(t0,q);t1=Math.min(t1,r)}
  if(t0<=t1&&(!best||t0<best.t))best={kind:'jeep',t:t0,j}}return best};
{const b0=A.footBlast;A.footBlast=function(hp,R,own,vx,vz){for(const j of A.jeeps){if(j.dead)continue;const d=j.pos.distanceTo(hp);if(d<R*1.6&&A.blastOpen(hp,j.pos.x,j.pos.y,j.pos.z,vx,vz)&&!(own&&j.driver&&own.team===j.driver.team&&own!==j.driver))A.jeepHurt(j,150*(1-d/(R*1.6)),own)}return b0.apply(this,arguments)}}
// ---------- getting in and out ----------
S.nearJeep=function(){if(this.rng||this.car)return null;let b=null,bd=J.reach;for(const j of A.jeeps){if(j.dead||j.driver)continue;const d=hyp(j.pos.x-this.pos.x,j.pos.z-this.pos.z);if(d<bd&&Math.abs(j.pos.y-this.pos.y)<2.5){bd=d;b=j}}return b};
function seat(s,j,i){s.car=j;s.cs=i;s.goal=[s.x,s.z];s.wp=s.cov=s.ck=s.ft=null;s.trail=[];s.engT=0;s.stance=0;s.hold=0;s.burst=0;s.inCov=false;if(A.footSeat)A.footSeat(s,true)}
function unseat(s,x,z){s.car=null;if(A.footSeat)A.footSeat(s,false);s.x=x;s.z=z;s.y=A.H(x,z);s.goal=[x,z];s.lx=x;s.lz=z}
function enter(p,j){p.car=j;j.driver=p;p.vel.set(0,0,0);p.crouched=false;p.slideT=0;p.ads=0;p.spr=0;p.sprT=0;p.gRl=0;p.reloadT=0;p.plant=0;p.queued=0;p.ground=true;p.pitch=-0.12;p.yaw=j.yaw;j.lookT=-9;j.lk=null;j.snap=0;j.bT=0.25;p.sqHold=null;
 if(j.mesh&&A.infMesh){const lk=A.SKINS&&A.SKINS.of(p),mt=p.team+(lk?JSON.stringify(lk):'');if(!j.man||j.manT!==mt){if(j.man)j.mesh.remove(j.man);j.man=A.infMesh(p.team,lk);j.manT=mt;if(j.man){if(A.footTorso)A.footTorso(j.man);j.man.scale.setScalar(1.05);const q=SEAT[0];j.man.position.set(q[0],q[1],q[2]);j.man.rotation.set(0,0,0);j.mesh.add(j.man)}}if(j.man)j.man.visible=true}
 if(window.SFX){SFX.engineStop();SFX.engineStart(47,'jeep',p.team==='GER',true);SFX.clip&&SFX.clip('inf_step',p.eyePos(),0.6,20)}}
function outAt(j,side,f){const c=Math.cos(j.yaw),n=Math.sin(j.yaw);return [j.pos.x+c*side+n*f,j.pos.z-n*side+c*f]}
function leave(p,force){const j=p.car;if(!j)return;let at=null;for(const [s,f] of[[1.5,-0.2],[-1.5,-0.2],[0,-2.6],[0,2.6]]){const q=outAt(j,s,f);if(!A.indoors(q[0],q[1],0.5)){at=q;break}}if(!at)at=[j.pos.x,j.pos.z];p.car=null;j.driver=null;j.idle=0;j.left=A.time;if(j.man)j.man.visible=false;p.pos.set(at[0],A.H(at[0],at[1]),at[1]);p.floor=p.pos.y;p.yaw=force?p.yaw:j.yaw;p.pitch=0;p.vel.set(0,0,0);p.speed=0;p.eye=1.3;p.sqYaw=j.yaw;
 const O=[[-1.6,0.2],[1.7,-1.6],[-1.7,-1.5],[0.6,-2.8]];let i=0;for(const s of A.inf)if(s.car===j&&s.alive){const o=O[i++%4];let q=outAt(j,o[0],o[1]);if(A.indoors(q[0],q[1],0.5))q=at;unseat(s,q[0],q[1])}
 if(window.SFX)SFX.engineStop()}
{const u0=S.use;S.use=function(){if(!this.alive)return;if(this.car){if(Math.abs(this.car.v)>7){this.say('Slow down to get out','bad');return}leave(this);return}if(!this.nearCharge()){const j=this.nearJeep();if(j){enter(this,j);return}}u0.call(this)}}
for(const k of['trigger','reload','crouch','jump','swap','wheel','order']){const f=S[k];if(f)S[k]=function(){if(this.car)return;return f.apply(this,arguments)}}
{const l0=S.look;S.look=function(dx,dy,k){if(this.car&&(dx||dy)){this.car.lookT=A.time;l0.call(this,dx,dy,k*1.25);this.pitch=clamp(this.pitch,-0.75,0.35);this.lagX=this.lagY=0;return}return l0.call(this,dx,dy,k)}}
{const d0=S.die;S.die=function(){const c=this.car,was=this.alive;const r=d0.apply(this,arguments);if(c&&was&&!this.alive&&this.car)leave(this,true);return r}}
{const d0=S.dispose;S.dispose=function(){if(this.car)leave(this,true);return d0.apply(this,arguments)}}
// ---------- driving ----------
function settle(j,k){const c=Math.cos(j.yaw),n=Math.sin(j.yaw),h=(x,z)=>A.HV(j.pos.x+c*x+n*z,j.pos.z-n*x+c*z),fl=h(0.68,1.02),fr=h(-0.68,1.02),bl=h(0.68,-1.02),br=h(-0.68,-1.02),px=-Math.atan2((fl+fr-bl-br)/2,2.04),rz=Math.atan2((fl+bl-fr-br)/2,1.36);j.px+=(clamp(px,-0.7,0.7)-j.px)*k;j.rz+=(clamp(rz,-0.6,0.6)-j.rz)*k;j.g=(fl+fr+bl+br)/4;
 if(j.mesh){j.mesh.position.copy(j.pos);j.mesh.rotation.set(j.px-(j.dip||0),j.yaw,j.rz+(j.lean||0));for(let i=0;i<4;i++){j.mesh.w[i].rotation.x=j.spin;j.mesh.w[i].parent.rotation.y=i<2?-(j.st||0)*0.5:0}}}
const near=[];
function drive(j,p,dt){const I=p?p.inp:null,f=I?clamp(I.f,-1,1):0,s=I?clamp(I.s,-1,1):0,wet=A.wading&&A.wading(j.pos.x,j.pos.z),top=J.max*(wet?0.32:1);
 j.st+=(s-j.st)*(1-Math.exp(-7*dt));const v0=j.v;
 if(!I)j.v-=Math.sign(j.v)*Math.min(Math.abs(j.v),9*dt);else if(f>0)j.v+=(j.v<0?J.brake:J.acc*(1-clamp(j.v/top,0,1)*0.85))*f*dt;else if(f<0)j.v+=(j.v>0.3?J.brake:J.acc*0.8)*f*dt;else j.v-=Math.sign(j.v)*Math.min(Math.abs(j.v),J.coast*dt);
 if(j.v>top)j.v+=(top-j.v)*Math.min(1,3*dt);j.v=Math.max(-J.rev,j.v);
 const dy=-j.st*J.steer*clamp(j.v/6,-1,1)/(1+Math.abs(j.v)/15)*dt;j.yaw+=dy;if(p){p.yaw+=dy;
  // hold the look key: the view stays where you turn it, and swings back when you let go
  const lk=!!(A.keyHeld&&A.keyHeld('i_look'));if(lk){if(!j.lk)j.lk=[p.yaw-j.yaw,p.pitch];j.lookT=A.time;j.snap=0}else if(j.lk){j.snap=0.35;j.back=j.lk;j.lk=null}
  if(j.snap>0){j.snap-=dt;const e=j.yaw+j.back[0]-p.yaw,k=1-Math.exp(-dt/0.06);p.yaw+=Math.atan2(Math.sin(e),Math.cos(e))*k;p.pitch+=(j.back[1]-p.pitch)*k}
  if(A.time-j.lookT>1.4&&Math.abs(j.v)>3){const e=Math.atan2(Math.sin(j.yaw-p.yaw),Math.cos(j.yaw-p.yaw));p.yaw+=e*Math.min(1,dt*2.2);p.pitch+=(-0.12-p.pitch)*Math.min(1,dt*2)}}
 const sn=Math.sin(j.yaw),cs=Math.cos(j.yaw),g=1-Math.exp(-(j.vy?0.2:5.5)*dt);j.vx+=(sn*j.v-j.vx)*g;j.vz+=(cs*j.v-j.vz)*g;
 let x=j.pos.x+j.vx*dt,z=j.pos.z+j.vz*dt,hx=0,hz=0;const gy=A.HV(x,z);
 for(const o of[1.05,-1.05]){const X=x+sn*o,Z=z+cs*o;A.solidsNear(X,Z,1.6,near);for(const w of near){if(w.alive===false||w.y+w.hy-gy<0.55)continue;const q=A.circleBox(X,Z,0.85,gy,w);if(q){x+=q[0];z+=q[1];hx+=q[0];hz+=q[1]}}
  for(const i of A.vegNear(A.tb,X,Z)){const t=A.trees[i];if(t.down)continue;const ex=X-t.x,ez=Z-t.z,d=hyp(ex,ez);if(d<1.1&&d>0.01){if(Math.abs(j.v)>10){A.knockTree(i,sn*Math.sign(j.v),cs*Math.sign(j.v),true);j.v*=0.45;j.vx*=0.45;j.vz*=0.45;A.shake=Math.max(A.shake||0,0.5);A.jeepHurt(j,10,null);if(j.dead)return}else{const k=(1.1-d)/d;x+=ex*k;z+=ez*k;hx+=ex*k;hz+=ez*k}}}}
 for(const t of A.tanks){const v=t.v.dim,c=Math.cos(t.yaw),n=Math.sin(t.yaw),ex=x-t.pos.x,ez=z-t.pos.z;if(Math.abs(ex)+Math.abs(ez)>14)continue;let lx=ex*c-ez*n,lz=ex*n+ez*c;const wx=v.W/2+1,wz=v.L/2+1.1;if(Math.abs(lx)<wx&&Math.abs(lz)<wz){const ox=x,oz=z;if(wx-Math.abs(lx)<wz-Math.abs(lz))lx=Math.sign(lx||1)*wx;else lz=Math.sign(lz||1)*wz;x=t.pos.x+lx*c+lz*n;z=t.pos.z-lx*n+lz*c;hx+=x-ox;hz+=z-oz}}
 const hl=hyp(hx,hz);if(hl>0.001){const nx=hx/hl,nz=hz/hl,into=-(j.vx*nx+j.vz*nz);if(into>0){j.vx+=nx*into;j.vz+=nz*into;const al=j.vx*sn+j.vz*cs;j.v=Math.abs(al)<Math.abs(j.v)?al:j.v;if(into>5){A.shake=Math.max(A.shake||0,clamp(into/16,0.2,0.9));if(window.SFX)SFX.thud(j.pos,1);A.jeepHurt(j,(into-5)*2.2,null);if(j.dead)return}}}
 const L=A.HALF-8;x=clamp(x,-L,L);z=clamp(z,-L,L);j.pos.x=x;j.pos.z=z;
 // springs, bumps and short jumps
 settle(j,1-Math.exp(-12*dt));if(j.vy||j.pos.y>j.g+0.28){j.vy=(j.vy||(j.gv||0)*0.6)-9.81*dt;j.pos.y+=j.vy*dt;if(j.pos.y<=j.g){if(j.vy<-3.5){A.shake=Math.max(A.shake||0,0.4);if(window.SFX)SFX.thud(j.pos,0.7)}j.pos.y=j.g;j.vy=0}}else{const y0=j.pos.y;j.pos.y+=(j.g-j.pos.y)*(1-Math.exp(-24*dt));j.gv=dt>0?(j.pos.y-y0)/dt:0}
 j.dip=(j.dip||0)+(clamp((j.v-v0)/Math.max(dt,0.001)*0.004,-0.07,0.05)-(j.dip||0))*(1-Math.exp(-7*dt));j.lean=(j.lean||0)+(clamp(-j.st*j.v*0.0042,-0.09,0.09)-(j.lean||0))*(1-Math.exp(-7*dt));j.spin+=j.v*dt/0.36;
 if(!A.HEADLESS&&Math.abs(j.v)>5&&!j.vy&&Math.random()<dt*Math.abs(j.v)*1.1)A.fx(wet?'splash':'dust',x-sn*1.5+cs*(Math.random()<0.5?0.6:-0.6),j.pos.y+0.2,z-cs*1.5,A.rand(-0.5,0.5),A.rand(0.4,1.1),A.rand(-0.5,0.5),0.9,0.35,1.3);
 // enemies in front of the bumper
 if(p&&Math.abs(j.v)>6)for(const q of A.inf){if(!q.alive||q.ride||q.car||q.team===p.team)continue;const ex=q.x-x,ez=q.z-z;if(ex*ex+ez*ez>7)continue;const lz=(ex*sn+ez*cs)*Math.sign(j.v),lx=ex*cs-ez*sn;if(Math.abs(lx)<0.95&&lz>0&&lz<2.2){A.killInf(q,p,'run over');if(A.wound)A.wound(q,'crush',q,null);p.mark(2);j.v*=0.93}}}
{const t0=S.tick;S.tick=function(dt){const j=this.car;if(!j||!this.alive)return t0.call(this,dt);drive(j,this,dt);if(!this.car)return;
 this.pos.copy(j.pos);this.pos.y+=0.15;this.floor=this.pos.y;this.vel.set(j.vx,0,j.vz);this.speed=Math.abs(j.v);this.tur=this.yaw;this.eye=1.45;this.roll*=0.8;this.bob=0;this.ads=0;this.tickCharges(dt);if(this.mk>0)this.mk-=dt;if(this.vitals)this.vitals(dt);
 // the squad climbs aboard, one after the other
 if((j.bT-=dt)<=0){j.bT=0.22;const used=A.inf.filter(s=>s.car===j).map(s=>s.cs);for(const s of A.inf)if(s.alive&&s.sq===this&&!s.car&&!s.ride&&hyp(s.x-j.pos.x,s.z-j.pos.z)<45){let i=1;while(used.includes(i))i++;if(i<SEAT.length){seat(s,j,i);if(window.SFX)SFX.clip('inf_step',{x:j.pos.x,y:j.pos.y+1,z:j.pos.z},0.4,20)}break}}
 if(window.SFX)SFX.engineSet(Math.min(1,Math.abs(j.v)/J.max),Math.abs(this.inp.f),j.st)}}
// all jeeps, every step: rolling to a stop, passengers, wrecks and strays
{const u0=A.updateInf;A.updateInf=function(dt){const p=A.player;if(p&&p.foot&&!A.range&&A.jeepM!==A.M)setup(p.team);if(A.jeepM!==A.M)A.jeeps=[];u0(dt);if(!A.jeeps.length)return;
 for(const j of A.jeeps){if(j.dead){if((j.dead-=dt)<=0&&!park(j))j.dead=5;continue}if(!j.driver&&(Math.abs(j.v)>0.05||j.vy))drive(j,null,dt);if(j.dead)continue;
  for(const t of A.tanks){if(!t.alive||Math.abs(t.speed)<1.5)continue;const dx=j.pos.x-t.pos.x,dz=j.pos.z-t.pos.z;if(dx*dx+dz*dz>40||j.driver&&t.team===j.driver.team)continue;const c=Math.cos(t.yaw),n=Math.sin(t.yaw);if(Math.abs(dx*c-dz*n)<t.v.dim.W/2+0.4&&Math.abs(dx*n+dz*c)<t.v.dim.L/2+0.9){boom(j,t);break}}
  if(j.dead)continue;
  if(!j.driver&&j.left){j.idle+=dt;if(j.idle>J.idle){j.idle=J.idle-5;if(!p||hyp(p.pos.x-j.pos.x,p.pos.z-j.pos.z)>120)park(j)}}
  if(j.mesh&&A.camPos)j.mesh.visible=hyp(A.camPos.x-j.pos.x,A.camPos.z-j.pos.z)<420}
 for(const s of A.inf){const j=s.car;if(!j)continue;if(!s.alive){s.car=null;s.y=A.H(s.x,s.z);if(s.mesh){s.mesh.position.y=s.y;s.mesh.rotation.set(0,s.yaw,0)}continue}const q=SEAT[s.cs]||SEAT[4];_a.set(q[0],q[1],q[2]).applyEuler(_e.set(j.px-(j.dip||0),j.yaw,j.rz+(j.lean||0),'YXZ')).add(j.pos);s.x=_a.x;s.z=_a.z;s.y=_a.y;s.yaw=j.yaw+(s.cs===2?0.9:s.cs===3?-0.9:s.cs===4?Math.PI:0);if(s.mesh){s.mesh.position.copy(_a);s.mesh.rotation.set(j.px,s.yaw,s.cs===4?0:j.rz);s.mesh.scale.setScalar(1.05)}}}}
const _e=new T.Euler();
// ---------- the picture from the car ----------
{const c0=S.cam;let cd=J.cam;S.cam=function(c){const j=this.car;if(!j||!this.alive)return c0.call(this,c);const y=this.yaw,pt=this.pitch-0.1,cp=Math.cos(pt);_a.set(j.pos.x,j.pos.y+1.75,j.pos.z);_b.set(-Math.sin(y)*cp,-Math.sin(pt),-Math.cos(y)*cp);
 let want=J.cam+Math.abs(j.v)*0.05;for(const d of[want,want*0.6,want*0.35]){want=d;if(A.footClear(_a.x,_a.y,_a.z,_a.x+_b.x*d,_a.y+_b.y*d,_a.z+_b.z*d))break}cd+=(want-cd)*(want<cd?0.5:0.08);
 c.position.copy(_a).addScaledVector(_b,cd);c.position.y=Math.max(c.position.y+0.5,A.H(c.position.x,c.position.z)+0.6);const sh=Math.min(0.5,A.shake||0);c.lookAt(_a.x-_b.x*8,_a.y-_b.y*8+0.2,_a.z-_b.z*8);c.rotateX(A.rand(-1,1)*sh*0.014);c.rotateY(A.rand(-1,1)*sh*0.014)}}
{const r0=S.render;S.render=function(){if(this.car)return;return r0.apply(this,arguments)}}
{const f0=S.fov;S.fov=function(){return this.car?64+Math.min(10,Math.abs(this.car.v)*0.45):f0.call(this)}}
{const a0=S.aimText;S.aimText=function(){return this.car?'':a0.apply(this,arguments)}}
{const d0=S.draw;S.draw=function(c,W,H,cam){if(this.car){if(this.alive&&this.drawMore)this.drawMore(c,W,H,cam);return}d0.apply(this,arguments);
 // a small label over parked jeeps close by
 if(!this.alive||this.rng||this.ads>0.4)return;for(const j of A.jeeps){if(j.dead||j.driver)continue;const d=hyp(j.pos.x-this.pos.x,j.pos.z-this.pos.z);if(d>160||d<4)continue;_a.set(j.pos.x,j.pos.y+2.3,j.pos.z).project(cam);if(_a.z>1||Math.abs(_a.x)>1||Math.abs(_a.y)>1)continue;const X=(_a.x+1)/2*W,Y=(1-_a.y)/2*H,t=`${j.name.toUpperCase().replace('M151 ','')} ${Math.round(d)} m`;c.globalAlpha=clamp(1.2-d/170,0.35,0.95);c.font='bold 15px VT323,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.75)';c.strokeText(t,X,Y);c.fillStyle='#ffe9a8';c.fillText(t,X,Y)}c.globalAlpha=1;c.textAlign='left'}}
{const h0=S.hint;S.hint=function(key){if(this.alive&&this.car){const j=this.car,L=[['ok',`${key('i_use')} to get out`]];if(j.hp<60)L.push(['fire',`THE ${j.name.toUpperCase()} IS BADLY HIT`]);return L}const L=h0.call(this,key),j=this.alive&&this.cur!=='satchel'&&this.nearJeep();if(j)L.push(['ok',`${key('i_use')} to drive the ${j.name}`]);return L}}
})(window.AH);
