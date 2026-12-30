// Climbing in and out of tanks. Loaded last in A.loadFoot (range.js), after fly.js.
// Getting in: walk up to a friendly tank and press the "use" key; you climb the hull, drop through the hatch and the tank is yours.
// Getting out: A.leaveTank(), called by ui.js. Your crew stays in the tank and holds the spot for a while, then joins the battle by itself.
// The route is found on the model itself (rays from above along the line from where you stand to the hatch), so it needs no numbers per tank.
// While climbing the player is always the soldier (A.player.foot), so everything that can hit a man on foot can hit you here.
(function(A){'use strict';
const T=THREE,V3=T.Vector3,S=A.Soldier.prototype,hyp=Math.hypot,clamp=A.clamp;
// guesses, tuned for feel: seconds, metres
const C=A.CLIMB={reach:1.7,call:14,walk:3.4,up:2.3,down:4.6,min:1.5,max:2.1,drop:0.55,rise:0.5,camIn:0.4,camOut:0.4,wait:7,far:130,farFor:40};
let act=null,cam=null; // act: the climb going on, cam: the blend back to the tank's own camera
const ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
const _a=new V3(),_b=new V3(),_c=new V3(),ray=new T.Raycaster();
const can=(p,t)=>t.alive&&!t.isPlayer&&t.team===p.team&&!t.v.apc&&!t.rgMan&&!!t.tu&&A.tanks.indexOf(t)>=0;
// ---------- the route, in the hull's own frame ----------
const local=(t,x,y,z)=>t.mesh.worldToLocal(new V3(x,y,z)),world=(t,q,out)=>t.mesh.localToWorld((out||new V3()).copy(q));
function hatch(t){const [x,z,h]=A.hatchXZ(t);return t.mesh.worldToLocal(t.tu.localToWorld(new V3(x,t.v.tur.h+(h||0),z)))}
function skip(o,t){for(;o&&o!==t.mesh;o=o.parent)if(o===t.marker||o===t.gp||o.hips||t.rider&&o===t.rider.mesh||!o.visible)return true;return false}
// height of the tank under a point: hull, tracks and turret, but not the gun, the marker or men on it
function top(t,x,z){ray.set(t.mesh.localToWorld(new V3(x,9,z)),_b.set(0,-1,0).transformDirection(t.mesh.matrixWorld));ray.far=9;for(const h of ray.intersectObject(t.mesh,true))if(!skip(h.object,t))return 9-h.distance;return 0}
// from ground point g (hull frame, outside the hull) to the hatch: a list of points to step on
function low(t,g){const s=g.x<0?-1:1,X=t.v.dim.W/2+0.6,z=1.8,P=[g.clone()];if(Math.abs(g.x)<X-0.1)P.push(new V3(s*X,g.y,g.z));P.push(new V3(s*X,g.y,z),new V3(s*1.15,1.2,z),new V3(s*0.45,1.38,z));return P}
function route(t,g){t.sync();t.mesh.updateMatrixWorld(true);if(t.v.rockets)return low(t,g);const h=hatch(t),dx=h.x-g.x,dz=h.z-g.z,L=hyp(dx,dz),n=14,Y=[];for(let i=0;i<=n;i++)Y.push(top(t,g.x+dx*i/n,g.z+dz*i/n));Y[n]=h.y;
 let e=1;while(e<n-1&&Y[e]<0.5)e++; // the first place with something to stand on
 const P=[g.clone(),new V3(g.x+dx*(e-1)/n,g.y,g.z+dz*(e-1)/n)];let y=0;
 for(let i=e;i<n;i++){y=Math.min(Math.max(Y[i],y-0.4),h.y+0.35);const m=Math.min(Math.max(y,Y[Math.min(n,i+1)]),h.y+0.35);P.push(new V3(g.x+dx*i/n,m,g.z+dz*i/n));y=m}
 P.push(h);return P}
// seconds each piece takes; climbing up is slow, jumping down is quick
function times(P,down){const D=[0];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],v=b.y-a.y;D.push(D[i-1]+Math.max(hyp(b.x-a.x,b.z-a.z)/C.walk,Math.abs(v)/(down?C.down:C.up)))}
 const s=clamp(D[D.length-1],C.min,C.max)/D[D.length-1];return D.map(d=>d*s)}
// ways down (or up): both sides at the hatch, over the engine deck, and the front corners
function doors(t){const v=t.v.dim,h=hatch(t),z=clamp(h.z,-v.L*0.3,v.L*0.3),W=v.W/2+0.6,B=v.L/2+0.6;return [[W,z],[-W,z],[v.W*0.25,-B],[-v.W*0.25,-B],[W,-v.L*0.3],[-W,-v.L*0.3]]}
const near=[];
function free(t,x,z){if(A.indoors(x,z,0.5)||Math.abs(A.H(x,z)-t.pos.y)>2||Math.abs(x)>A.HALF-6||Math.abs(z)>A.HALF-6||A.tanks.some(o=>o!==t&&hyp(o.pos.x-x,o.pos.z-z)<o.r+0.8))return false;const g=A.H(x,z);A.solidsNear(x,z,1,near);return !near.some(o=>o.alive!==false&&o.y+o.hy>g+0.6&&A.circleBox(x,z,0.4,g,o))}
function way(t){let b=null,bs=-1e9,foe=null,fd=400;for(const o of A.tanks)if(o.alive&&o.team!==t.team){const d=o.pos.distanceTo(t.pos);if(d<fd){fd=d;foe=o}}
 doors(t).forEach(([x,z],i)=>{const q=t.mesh.localToWorld(new V3(x,0,z));if(!free(t,q.x,q.z))return;let s=-i*0.6-(A.isWater(q.x,q.z)?6:0);if(foe)s+=(hyp(foe.pos.x-q.x,foe.pos.z-q.z)-fd)*0.8;if(s>bs){bs=s;b=q}}); // the side away from the nearest enemy tank
 return b}
// ---------- the camera beside the tank ----------
function view(c,from){const t=c.t,v=t.v.dim,out=Math.atan2(c.side.x-t.pos.x,c.side.z-t.pos.z),R=v.L/2+3.7,H=v.H+t.v.tur.h,at=new V3(t.pos.x,t.pos.y+H*0.85,t.pos.z);let b=null,bs=-1e9;
 for(const d of[0.75,-0.75,0.35,-0.35,1.25,-1.25,1.8,-1.8,2.6,-2.6])for(const k of[1,0.72]){const a=out+d,x=at.x+Math.sin(a)*R*k,z=at.z+Math.cos(a)*R*k,y=Math.max(at.y+1.1,A.H(x,z)+1.3);if(!A.footClear(at.x,at.y+0.6,at.z,x,y,z))continue;
  let s=-Math.abs(d)*1.2-(1-k)*4;for(const i of A.vegNear(A.tb,x,z))if(!A.trees[i].down&&hyp(A.trees[i].x-x,A.trees[i].z-z)<3*A.trees[i].s)s-=4;if(from)s-=hyp(from.x-x,from.z-z)*0.12;if(s>bs){bs=s;b=new V3(x,y,z)}}
 return b||new V3(at.x+Math.sin(out)*2.5,at.y+3.5,at.z+Math.cos(out)*2.5)}
// ---------- start, step, end ----------
const noise=(s,v)=>{if(window.SFX&&SFX.clip)SFX.clip('inf_step',s.eyePos(),v,30)};
const clank=t=>{if(window.SFX&&SFX.thud)SFX.thud(world(t,hatch(t),_a),0.35)};
function begin(s,t,dir,g,P){const c={s,t,dir,k:0,P,D:times(P,dir==='out'),m:A.poseMesh(s.team,'body',s),pos:new V3(),yaw:s.yaw,ph:0,vy:0,ty:t.yaw+t.tur,tp:t.pitch,side:world(t,g),M:A.M,from:null,fromQ:new T.Quaternion(),was:null};
 c.dur=c.D[c.D.length-1]+(dir==='in'?C.drop:C.rise);if(A._cam){c.from=A._cam.position.clone();c.fromQ.copy(A._cam.quaternion);c.fov=A._cam.fov}c.cam=view(c,c.from);act=c;s.climb=c;if(t.marker)t.marker.scale.setScalar(0.001);document.body.classList.add('climb');if(c.m)A.scene.add(c.m);
 if(t.cdr){t.cdr.out=false;t.cdr.wait=C.wait} // the hatch is needed: the commander goes inside
 // a save in the middle of it puts you on the ground beside the tank
 s.snap=()=>({gun:s.gunKind,alive:s.alive,x:c.side.x,z:c.side.z,yaw:s.yaw,pitch:0,hp:s.hp.hull,rk:s.rk,sat:s.satchels+s.charges.length,mag:s.gMag,res:s.gRes});
 s.vel.set(0,0,0);s.ads=s.spr=s.sprT=s.plant=s.queued=0;s.gRl=0;s.reloadT=0;s.crouched=false;s.slideT=0;s.speed=0;place(c,0);return c}
function free1(c){if(c.t.marker)c.t.marker.scale.setScalar(1);document.body.classList.remove('climb');if(c.m){A.freeMesh(c.m);c.m=null}if(c.s.climb===c){c.s.climb=null;delete c.s.snap}if(act===c)act=null}
// where the man is after k seconds, and how he moves
function place(c,dt){const t=c.t,N=c.D.length-1,L=c.D[N],h=c.dir==='in'?c.P[N]:c.P[0],q=c.pos;let k=c.k,sink=0;t.mesh.updateMatrixWorld();
 if(c.dir==='in'){if(k>L){sink=(k-L)/C.drop;k=L}}else{if(k<C.rise){sink=1-k/C.rise;k=0}else k-=C.rise}
 let i=1;while(i<N&&c.D[i]<k)i++;const a=c.P[i-1],b=c.P[i],d=c.D[i]-c.D[i-1],f=d>0?clamp((k-c.D[i-1])/d,0,1):1;
 _a.copy(a).lerp(b,f);if(Math.abs(b.y-a.y)>0.5){const u=b.y>a.y;_a.y=a.y+(b.y-a.y)*(u?Math.min(1,f*1.12):f*f);const w=u?Math.max(0,f*1.6-0.6):Math.min(1,f*1.8);_a.x=a.x+(b.x-a.x)*w;_a.z=a.z+(b.z-a.z)*w} // up first, then across; off the edge, then down
 if(sink)_a.y=h.y-(c.roof?0.8:1.78)*ease(sink);world(t,_a,_b);if(!dt||sink)q.copy(_b);else{const e=1-Math.exp(-22*dt);c.vy=(_b.y-q.y)*e/dt;c.v=hyp(_b.x-q.x,_b.z-q.z)*e/dt;q.lerp(_b,e)}
 // he faces where he climbs to; in the hatch he faces the way the turret points
 const dx=c.P[N].x-c.P[0].x,dz=c.P[N].z-c.P[0].z;let w=Math.atan2(dx,dz)+t.yaw;if(sink)w=c.ty;c.yaw+=Math.atan2(Math.sin(w-c.yaw),Math.cos(w-c.yaw))*(dt?1-Math.exp(-14*dt):1);
 if(!c.m)return;c.m.position.copy(q);c.m.rotation.set(0,c.yaw,0);
 if(t.v.rockets&&_a.y>0.5&&!sink)A.setPose(c.m,0.45,1.05,-1.2,-1.0,-1.35,-0.9); // under the rockets
 else if(sink){const g=(t.v.rockets?0.3:1)*Math.sin(Math.min(1,sink*1.3)*Math.PI/2);A.setPose(c.m,t.v.rockets?0.5:0.82,t.v.rockets?0.6:0.12,-0.5-1.9*g,-0.5-1.9*g,0,0)} // hands on the rim, last thing you see
 else if(c.vy>0.9){c.ph+=dt*9;const s=Math.sin(c.ph);A.setPose(c.m,0.82,0.3,-2.3+s*0.5,-2.3-s*0.5,-0.7-s*0.6,-0.7+s*0.6)}
 else if(c.vy<-1.6)A.setPose(c.m,0.76,0.25,-1.2,-1.0,-0.5,0.3);
 else{const p0=c.ph;c.ph+=dt*(3+(c.v||0)*2.2);const s=Math.sin(c.ph)*Math.min(1,(c.v||0)/2);A.setPose(c.m,0.8,0.22,s*0.7,-s*0.7,-s*0.7,s*0.7);if(Math.floor(p0/Math.PI)!==Math.floor(c.ph/Math.PI))noise(c.s,0.45)}
 if((c.vy>0.9)!==c.up){c.up=c.vy>0.9;noise(c.s,0.7)}}
function ground(s,c){free1(c);s.pos.set(c.side.x,A.H(c.side.x,c.side.z),c.side.z);s.floor=s.pos.y;s.vel.set(0,0,0);s.ground=true;s.eye=1.3;s.land=0.08}
function done(c){const s=c.s,t=c.t;if(c.roof){free1(c);A.RG.mount(s,t);return}if(c.dir==='out'){ground(s,c);s.yaw=c.look;s.pitch=0;s.sqOn=false;s.sqYaw=s.yaw;return} // sqOn: the squad forms up again
 cam={p:A._cam?A._cam.position.clone():null,q:A._cam?A._cam.quaternion.clone():null,k:0,t};free1(c);take(s,t)}
// ---------- the tank changes hands ----------
let man=null; // you, while you sit in the tank: gun, ammunition, satchels already set
function bury(s){if(s){const l=s.charges.slice();s.dispose();s.charges=l;return l.length?s:null}return null}
let old=[]; // charges of yours that still tick after a new life
function take(s,t){release();const z=A.tanks.find(o=>o.team===t.team&&o.slot===0&&!o.v.apc);if(z&&z!==t){z.slot=t.slot;t.slot=0;if(z.bot)z.bot.role=null}
 const c=t.cdr;if(c&&c.mesh)A.freeMesh(c.mesh);t.cdr=null;t.cdrHead=null;t.cdrDead=false;t.isPlayer=true;t.bot=null;t.throttle=t.steer=0;t.mg=false;t._hy=t._hp=undefined;t.aimYaw=t.yaw+t.tur;t.aimPitch=t.pitch;t.kept=true;
 if(A.squadDrop)A.squadDrop();A._sqOld=null;s.inTank=true;s.inAt=A.time;man=s;A.player=t;if(A.footOverlay)A.footOverlay(0);if(A.uiSwap)A.uiSwap(false);clank(t)}
function release(){for(const t of A.tanks)if(t.held){t.held=0;t.heldBy=null}}
S.nearTank=function(r){if(this.rng||this.car||this.fly||this.climb||!this.alive)return null;let b=null,bd=r||C.call;for(const t of A.tanks){if(!can(this,t))continue;const v=t.v.dim,c=Math.cos(t.yaw),n=Math.sin(t.yaw),dx=this.pos.x-t.pos.x,dz=this.pos.z-t.pos.z,d=hyp(Math.max(0,Math.abs(dx*c-dz*n)-v.W/2),Math.max(0,Math.abs(dx*n+dz*c)-v.L/2));if(d<bd&&Math.abs(this.pos.y-t.pos.y)<2.5){bd=d;b=t}}this.nT=bd;return b};
const still=t=>Math.abs(t.speed)<0.6;
function enter(s,t){const v=t.v.dim;t.sync();t.mesh.updateMatrixWorld(true);const g=local(t,s.pos.x,s.pos.y,s.pos.z);
 if(g.z>v.L/2-0.2&&Math.abs(g.x)<v.W*0.32)g.x=(g.x<0?-1:1)*v.W*0.32; // beside the gun, not along it
 t.held=t.held||0;t.haltT=0;return begin(s,t,'in',g,route(t,g))}
{const u0=S.use;S.use=function(){if(this.climb)return;if(this.alive&&!this.car&&!this.fly&&!this.rng&&!this.nearCharge()&&!this.nearJeep()&&!(this.nearHeli&&this.nearHeli())){const t=this.nearTank();if(t){if(still(t)&&this.nT<C.reach)enter(this,t);else{t.haltT=A.time+C.wait;this.say(still(t)?'Get closer to climb in':'They are stopping for you','good')}return}}return u0.call(this)}}
// out of the tank. Returns false when it can't be done now
A.leaveTank=function(){const t=A.player;if(!t||t.foot||!t.alive||A.range||act||!t.tu)return false;if(Math.abs(t.speed)>2){A.flash('Stop the tank to climb out','bad');return false}
 t.sync();t.mesh.updateMatrixWorld(true);const at=way(t);if(!at){A.flash('No room to climb out here','bad');return false}
 if(A.uiLeave)A.uiLeave();const look=A._cam?Math.atan2(-A._cam.matrixWorld.elements[8],-A._cam.matrixWorld.elements[10]):t.yaw+t.tur;let s=man&&man.team===t.team?man:null;man=null;
 if(!s){A.player={foot:true,team:t.team,charges:[],rockets:[],dispose(){}};s=A.toFoot(A.sel&&['mg','carbine','bar','sniper','smg'].indexOf(A.sel.footGun)>=0?A.sel.footGun:'rifle',-1)} // the first time out: a fresh kit
 else s.hp.hull=Math.min(100,s.hp.hull+(A.time-s.inAt)*20);
 s.inTank=false;s.look0=null;s.arcs=[];s.hitT=-99;s.firedT=-99;A.player=s;
 // your crew stays behind and holds
 t.isPlayer=false;t.kept=false;t.bot={};t.throttle=t.steer=0;t.mg=false;t.milsMode=false;if(t.ammo==='WP'||t.ammo==='RKT')t.ammo='AP';t.cdr=null;t.cdrHead=null;t.mesh.visible=true;release();t.held=1;t.heldBy=s;t.farT=0;
 if(!t.marker){const m=new T.Mesh(A.markGeo||new T.OctahedronGeometry(0.35,0),A.mat(0x3d8bff,{basic:1}));m.position.y=t.v.dim.H+t.v.tur.h+1.6;t.mesh.add(m);t.marker=m}
 const g=local(t,at.x,A.H(at.x,at.z),at.z),P=route(t,g).reverse();s.yaw=look;s.pitch=0;if(A.uiSwap)A.uiSwap(true);const c=begin(s,t,'out',g,P);c.look=look;s.sqOn=true;clank(t);return true};
// ---------- the soldier while he climbs ----------
{const t0=S.tick;S.tick=function(dt){const c=this.climb;if(!c||!this.alive)return t0.call(this,dt);const t=c.t;
 if(!t.alive||A.tanks.indexOf(t)<0||!t.mesh){const on=c.dir==='in'?c.k>0.5:c.k<c.dur-0.4;c.lost=true;if(on)this.hurt(400,t.pos,`the exploding ${t.v.name}`,t.lastHitBy);if(this.alive)ground(this,c);return}
 c.k+=dt;place(c,dt);this.pos.copy(c.pos);this.floor=this.pos.y;this.eye=1.3;this.vel.set(0,0,0);this.speed=2;this.tur=this.yaw;this.tickCharges(dt);if(this.mk>0)this.mk-=dt;if(this.vitals)this.vitals(dt);
 if(this.alive&&c.k>=c.dur)done(c)}}
{const d0=S.die;S.die=function(){const was=this.alive,r=d0.apply(this,arguments),c=this.climb;if(c&&was&&!this.alive){c.dead=0;c.y0=c.pos.y}return r}}
{const d0=S.dispose;S.dispose=function(){if(this.climb)free1(this.climb);return d0.apply(this,arguments)}}
for(const k of['trigger','reload','crouch','jump','swap','wheel','look','order']){const f=S[k];if(f)S[k]=function(){if(this.climb)return;return f.apply(this,arguments)}}
// shot off the tank: he folds up, and goes down to the ground if there is none of the tank under him
function fall(c,dt){c.dead+=dt;if(!c.m)return;const k=Math.min(1,c.dead/0.5),e=k*k,t=c.t;if(c.floor===undefined){const q=!c.lost&&t.mesh?local(t,c.pos.x,c.pos.y,c.pos.z):null,y=q?top(t,q.x,q.z):0;c.floor=y>0.4?t.mesh.localToWorld(new V3(q.x,y,q.z)).y:A.H(c.pos.x,c.pos.z);c.floor=Math.min(c.floor,c.pos.y+0.1)}
 c.fv=(c.fv||0)+11*dt;c.pos.y=Math.max(c.floor,c.pos.y-c.fv*dt);c.m.position.copy(c.pos);c.m.position.y+=0.16*e;c.m.rotation.set(-e*Math.PI/2*0.96,c.yaw,0);A.setPose(c.m,0.82,-0.05*e,-1.3*e,-0.5*e,-0.3*e,0.1*e)}
// ---------- the picture ----------
const _q=new T.Quaternion(),_m=new T.Matrix4(),UP=new V3(0,1,0);
{const c0=S.cam;S.cam=function(cm){if(this.inTank)return;const c=this.climb;if(!c)return c0.call(this,cm); // inTank: the last frame of getting in is still drawn from here
 const k=ease(c.k/C.camIn);_a.copy(c.pos);_a.y+=0.95;if(c.dir==='in'&&c.k>c.dur-C.drop)_a.y=Math.max(_a.y,c.cy||0);c.cy=_a.y;const s=(c.at||(c.at=_a.clone())).lerp(_a,0.18);
 cm.position.copy(c.cam);_m.lookAt(c.cam,s,UP);_q.setFromRotationMatrix(_m);if(c.from&&k<1){cm.position.lerpVectors(c.from,c.cam,k);_q.slerp(c.fromQ,1-k)}
 if(c.dir==='out'&&this.alive){const e=ease((c.k-c.dur+C.camOut)/C.camOut);if(e>0){_b.set(c.side.x,A.H(c.side.x,c.side.z)+1.5,c.side.z);cm.position.lerp(_b,e);_c.set(_b.x+Math.sin(c.look),_b.y,_b.z+Math.cos(c.look));_m.lookAt(_b,_c,UP);_q.slerp(new T.Quaternion().setFromRotationMatrix(_m),e)}}
 if(c.m)c.m.visible=!this.alive||cm.position.distanceTo(_a)>1.9; // never look through his back
 cm.quaternion.copy(_q);const sh=Math.min(0.5,A.shake||0);cm.rotateX(A.rand(-1,1)*sh*0.014);cm.rotateY(A.rand(-1,1)*sh*0.014)}}
{const f0=S.fov;S.fov=function(){return this.climb||this.inTank?62:f0.call(this)}}
{const r0=S.render;S.render=function(){if(this.climb||this.inTank)return;return r0.apply(this,arguments)}}
{const a0=S.aimText;S.aimText=function(){return this.climb||this.inTank?'':a0.apply(this,arguments)}}
// ui.js calls this once the tank's own camera is set: a short glide from the climb to it
A.climbCam=function(cm){if(!cam)return;if(!cam.p||A.player!==cam.t){cam=null;return}cam.k+=Math.min(0.05,A.time-(cam.a===undefined?A.time:cam.a))/0.55;cam.a=A.time;if(cam.k>=1){cam=null;return}const e=ease(cam.k);cm.position.lerpVectors(cam.p,cm.position,e);cm.quaternion.slerp(cam.q,1-e)};
// ---------- words ----------
{const h0=S.hint;S.hint=function(key){if(this.climb||this.inTank)return [];const l=h0.call(this,key);if(this.alive&&!this.car&&!this.fly&&!this.rng&&!this.nearJeep()&&!(this.nearHeli&&this.nearHeli())){const t=this.nearTank();if(t&&(!still(t)||this.nT<C.reach))l.push(['ok',still(t)?`${key('i_use')} to climb into ${t.held?'your':'the'} ${t.v.name}`:`${key('i_use')} to stop the ${t.v.name}`])}return l}}
{const d0=S.draw;S.draw=function(c,W,H,cm){if(this.inTank)return;if(this.climb){if(this.alive&&this.drawMore)this.drawMore(c,W,H,cm);return}d0.apply(this,arguments);if(!this.alive||this.rng||this.ads>0.4||this.car||this.fly)return;
 for(const t of A.tanks){if(!t.held||!t.alive||t.heldBy!==this)continue;const d=hyp(t.pos.x-this.pos.x,t.pos.z-this.pos.z);if(d<7)continue;_a.set(t.pos.x,t.pos.y+t.v.dim.H+t.v.tur.h+2.4,t.pos.z).project(cm);if(_a.z>1||Math.abs(_a.x)>1||Math.abs(_a.y)>1)continue;const X=(_a.x+1)/2*W,Y=(1-_a.y)/2*H,s=`YOUR TANK ${Math.round(d)} m`;c.font='bold 15px VT323,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.75)';c.strokeText(s,X,Y);c.fillStyle='#ffe9a8';c.fillText(s,X,Y)}c.textAlign='left'}}
// ---------- every step ----------
// a tank somebody climbs on does nothing at all; one that waits still aims and shoots, but stays where it is
{const b0=A.updateBot;A.updateBot=function(t,dt){if(act&&act.t===t&&act.dead===undefined){t.throttle=t.steer=0;t.mg=false;t.aimYaw=act.ty;t.aimPitch=act.tp;return}
 b0.call(this,t,dt);if(t.held||t.haltT>A.time){t.throttle=t.steer=0;const b=t.bot;if(b){b.stuck=0;b.rev=0}}}}
{const u0=A.updateInf;A.updateInf=function(dt){u0(dt);const p=A.player;
 if(act){if(act.s!==p||act.M!==A.M)free1(act);else if(act.dead!==undefined)fall(act,dt)}
 if(man){if(p&&p.foot||A.M!==man.mapM&&man.mapM){if(p!==man){const s=bury(man);if(s&&!A.range)old.push(s)}man=null}else{man.mapM=A.M;man.pos.copy(p.pos);man.tickCharges(dt)}}
 for(let i=old.length-1;i>=0;i--){const s=old[i];if(s.mapM!==A.M){for(const c of s.charges.slice())s.removeCharge(c)}else s.tickCharges(dt);if(!s.charges.length)old.splice(i,1)}
 for(const t of A.tanks)if(t.held){if(!t.heldBy){if(p&&p.foot&&!p.fly)t.heldBy=p;else t.held=0}else if(t.heldBy!==p||!p.alive)t.held=0,t.heldBy=null; // heldBy is empty after a reload (resume.js keeps held)
  else if(hyp(p.pos.x-t.pos.x,p.pos.z-t.pos.z)>C.far){if((t.farT=(t.farT||0)+dt)>C.farFor){t.held=0;t.heldBy=null;A.flash('Your crew takes the tank into the fight','good')}}else t.farT=0}}}
C.now=()=>act;C.way=way;C.toGun=(s,t)=>{const c=enter(s,t);c.roof=true;return c};if(A.RG)A.RG.foot(S,C);C.ready=true;
})(window.AH);
