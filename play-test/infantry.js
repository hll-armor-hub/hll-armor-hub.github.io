// Playing on foot in first person: movement, look, aiming, weapons in hand, rockets and satchel charges.
// Loaded only when someone plays on foot (A.loadFoot in range.js). A.Soldier stands in for the player's tank as A.player: it has the same
// fields the rest of the game reads (pos, team, v, hp, alive, isPlayer) plus foot:true. ui.js feeds it input and draws the world,
// this file does the rest. guns.js adds the rifles and machine guns, footmatch.js everything a real match needs (health, spawning, enemies).
(function(A){
const T=window.THREE,D2R=Math.PI/180,clamp=A.clamp,V3=T.Vector3;
// Feel, all in one place. Speeds in m/s.
const M=A.FOOT_FEEL={run:4.6,sprint:6.9,crouch:2.4,aim:2.6,back:0.85,side:0.92, // the launcher is heavy, so a little below Call of Duty's rifle speeds
 accel:15,brake:18,air:2.2,jump:4.3,grav:13,slideV:9.2,slideEnd:3,slideT:0.8,slideCd:0.35,
 eye:1.68,eyeCrouch:1.08,eyeSlide:0.74,eyeK:14,adsIn:0.2,adsOut:0.16,sprintOut:0.16,swap:0.34,fov:65,fovAds:42,fovSprint:5,zoomIron:1.8,zoomScope:1.3}; // zoomIron, zoomScope: how much larger the gun and its sights are drawn while aiming
const EYE=.16; // metres the player's eye keeps from a drawn wall
const HANDS=Math.tan(27.5*D2R);
const HIP_SPREAD=1.7*D2R,PLANT=0.9,REACH=2.4,SAT_KILL_TANK=3; // satchel on the ground this close to a hull still kills it: a guess
const D=A.dmg; // damage helpers shared by units.js

// ---------- damage ----------
// what a rocket does where this ray meets the tank. WWII: 420 AP, gets through what a medium tank's AP does (Armor Hub).
// Vietnam (Kevin's video): never through the front hull, the turret from any angle, a third less from the side, 4 hits from the rear.
A.rocketCheck=function(t,hit){let face=A.faceOf(hit),zone=hit.zone;if(zone==='hull'&&hit.lp.z<t.Z.engZ)zone='engine';const VN=!!t.v.pct,d=hit.ld;
 if(VN&&hit.n.y>0.5&&(zone==='hull'||zone==='engine'))face=Math.abs(d.x)>Math.abs(d.z)?(d.x<0?2:1):d.z<0?0:3; // a rocket that skims onto the deck counts for the side it came from
 let n=hit.n.clone();if(face===0&&hit.n.y<=0.5&&zone==='hull'){const sl=(D.SLOPE[t.key]||0)*D2R;n.set(0,Math.sin(sl),Math.cos(sl))}
 const ob=Math.acos(clamp(-d.clone().normalize().dot(n),-1,1))/D2R,soft=VN&&(zone==='turret'||zone==='track');
 const need=A.penFor(t,hit,face),can=zone==='track'||(VN?zone==='turret'||face!==0||!!t.v.take:need.indexOf('M')>=0);
 return {face,zone,ob,can,need,VN,soft,res:soft?0:t.v.res[face],cheek:!!hit.cheek}};
A.rocketAt=function(s,best,hp){const own=s.owner,k=own.kit;s.alive=false;s.p.copy(hp);own.boomNear(hp,3.2,'your own rocket');
 if(best.kind!=='tank'){if(best.kind==='solid')A.damageSolid(best.o,k.ap*window.PH.heDmgVsStruct,hp.x,hp.y,hp.z,true);D.explode(s,hp);if(window.SFX)SFX.own('miss',hp);return}
 const t=best.tank,hit=best.hit;pop(hp);t.rockT=A.time;own.firedT=A.time;if(t.cdr)t.cdr.scare=A.time;
 if(!t.alive){if(window.SFX)SFX.own('miss',hp);return}
 if(!A.range&&A.inSpawn(t)){A.burst('spark',hp.x,hp.y,hp.z);if(window.SFX)SFX.ping(hp);return} // spawn protection
 A.shotAt(t);
 const c=A.rocketCheck(t,hit),P=window.PH,arc=A.ARC&&A.ARC.on()&&t.v.arc&&!t.v.take?A.ARC.rocket(k,t,hit,c.face):null;if(arc){c.zone=arc.zone;c.res=arc.mm;c.can=arc.f>0||arc.flat;c.ob=arc.ob;c.VN=false}const z=c.zone;
 const r={shooter:own,target:t,zone:z,face:D.FACES[c.face],res:c.res,dmg:0,pen:false,kind:'',type:'ROCKET',shell:s,hp0:{...t.hp},at:hp.clone(),dist:Math.round(own.pos.distanceTo(hp)),base:arc?arc.f:c.VN?k.vn:k.ap,arc,pct:!!(arc&&t.v.pct),ob:Math.round(c.ob),cls:'M',need:c.need,cheek:c.cheek,scale:k.vn/t.v.ap};
 const glance=arc?!arc.f:c.can&&z!=='track'&&!c.soft&&(c.ob>=P.autoRicochetDeg||c.ob>P.autoRicochetDeg-P.ricoBandDeg&&Math.random()<(c.ob-(P.autoRicochetDeg-P.ricoBandDeg))/P.ricoBandDeg);
 if(c.can&&!glance){
  if(c.VN){r.dmg=A.vnHit(t,z,c.face,own,r.scale,'ROCKET');if(t.bot)t.bot.shotT=A.time;r.split=t.lastVN;r.pct=true;if(z==='turret')r.spill=t.lastVN.hull>0}
  else if(arc){const g=A.ARC.give(t,z,r.dmg=arc.dmg,own);r.spill=g.spill;r.split=g.split;if(t.bot)t.bot.shotT=A.time}
  else{r.dmg=Math.round(k.ap*(1-c.res/100));r.spill=D.applyDamage(t,z,r.dmg,own)||0}
  A.burst(z==='track'?'spark':'pen',hp.x,hp.y,hp.z);if(window.SFX){z==='track'?SFX.trackHit(hp):SFX.pen(hp);SFX.own('pen',hp)}D.addMark(t,hit,hp,z==='track'?'track':'pen',s.v);
  if(z!=='track'&&t.alive&&!t.engineFire&&Math.random()<(z==='engine'?P.fireChanceEngine:P.fireChanceOther)){t.startFire(own);r.fire=true}
  r.pen=true;r.kind=z==='track'?'track hit':'penetration'}
 else{r.kind=c.can?'ricochet (angle)':'no pen';D.addMark(t,hit,hp,'he',s.v);A.burst('spark',hp.x,hp.y,hp.z);if(window.SFX){SFX.ricochet(hp,false,null,true);SFX.own('ric',hp)}}
 own.mark(t.alive?r.dmg?1:0:2);A.report(r)};
function pop(p){A.fx('flash',p.x,p.y,p.z,0,0,0,0.1,1.6);for(let i=0;i<4;i++)A.fx('smoke',p.x,p.y,p.z,A.rand(-1.5,1.5),A.rand(0.3,2),A.rand(-1.5,1.5),1.4,0.5,1.4);if(window.SFX)SFX.heBurst(p,0.55)}

// ---------- the soldier ----------
const _d=new V3(),_v=new V3(),near=[];
class Soldier{
 constructor(kit,x,z,yaw,fuse,gun){this.foot=true;this.rng=!!A.range;this.isPlayer=true;this.alive=true;this.key='foot';this.kit=kit;this.team=kit.team;this.fuse=fuse||30;this.kitKey=kit.key;
  this.v={name:kit.name,cls:'Medium',gun:'',ap:kit.ap,mv:kit.mv,cal:kit.cal,reload:kit.reload,apShells:kit.carry,heShells:1,dim:{H:1.8,L:0.6,W:0.6,tw:0},tur:{h:0},hp:{hull:100,turret:1,engine:1,track:1},res:[0,0,0,0]};
  this.hp={...this.v.hp};this.pos=new V3(x,A.H(x,z),z);this.vel=new V3();this.yaw=this.tur=yaw;this.pitch=0;this.speed=0;this.r=0.35;this.reloadT=0;this.pass=[];this.lastVN=null;this.start=[x,z,yaw];
  this.inp={f:0,s:0,sprint:false,ads:false};this.crouched=false;this.ground=true;this.eye=M.eye;this.slideT=0;this.slideCd=0;this.ph=0;this.ads=0;this.spr=0;this.sprT=0;this.swayT=Math.random()*50;this.bob=0;this.roll=0;
  this.gun=gun||null;this.slots=(gun?['gun']:[]).concat(kit.none?[]:['rocket'],['satchel']);this.cur=this.rng||!gun?'rocket':'gun';this.next=null;this.swT=0;this.loaded=true;this.rk=kit.none?0:kit.carry;this.satchels=kit.none?2:1;this.rcP=this.rcY=0;this.plant=0;this.queued=0;this.kick=0;this.kickV=0;this.punch=0;this.lagX=this.lagY=0;this.land=0;this.mk=0;this.mkKind=0;this.rockets=[];this.charges=[];this.deadT=0;this.shY=0;this.shP=0;this.fresh=0;
  this.drops=dropTable(kit);buildHands(this);if(gun)this.gunInit()}
 get x(){return this.pos.x}get y(){return this.pos.y}get z(){return this.pos.z}
 classLetter(){return 'M'}
 dir(out){const y=this.yaw+this.shY+this.rcY,p=clamp(this.pitch+this.shP+this.rcP,-1.5,1.5);return (out||new V3()).set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p))}
 eyePos(out){return (out||new V3()).set(this.pos.x,this.pos.y+this.eye,this.pos.z)}
 // raw mouse, applied at once: no smoothing between the hand and the view
 look(dx,dy,k){if(!this.alive)return;this.yaw-=dx*k;let dp=-dy*k;if(this.rcT>0&&dp<0){const u=Math.min(this.rcT,-dp);this.rcT-=u;this.rcP=Math.max(0,this.rcP-u);dp+=u} // pulling down against the recoil takes it out
  this.pitch=clamp(this.pitch+dp,-85*D2R,85*D2R);this.lagX=clamp(this.lagX+dx*k,-0.2,0.2);this.lagY=clamp(this.lagY+dy*k,-0.2,0.2)}
 // ---- presses
 trigger(){if(!this.alive||this.swT>0)return;if(this.cur==='gun')return this.gunTrigger();if(this.cur==='satchel'){if(this.satchels&&!this.plant){if(this.spot())this.plant=0.001;else this.say('Get closer: put it on the tank or on the ground','bad')}return}
  if(!this.loaded){if(this.reloadT<=0&&this.rk>0)this.reload();else if(this.rk<=0){this.say('No rockets left: restock on a point your side holds','bad');if(window.SFX)SFX.click();return}else if(window.SFX)SFX.click();return}this.queued=0.4}
 reload(){if(this.alive&&this.cur==='gun')return this.gunReload();if(!this.alive||this.loaded||this.rk<=0||this.reloadT>0||this.cur!=='rocket'||this.swT>0)return;this.reloadT=this.kit.reload;if(window.SFX)SFX.clip('inf_reload',this.eyePos(),1.1,30,clamp(4/this.kit.reload,0.8,1.25))}
 crouch(){if(!this.alive)return;const hs=Math.hypot(this.vel.x,this.vel.z);if(this.slideT>0){this.slideT=0;this.crouched=true;return}
  if(this.ground&&this.slideCd<=0&&this.sprT>0.12&&hs>M.run){this.slideT=M.slideT;this.slideCd=M.slideT+M.slideCd;_v.set(this.vel.x/hs,0,this.vel.z/hs);this.sl=[_v.x,_v.z];this.crouched=true;if(window.SFX)SFX.clip('inf_slide',this.eyePos(),0.5,30);return}
  this.crouched=!this.crouched}
 jump(){if(!this.alive)return;if(this.crouched&&this.slideT<=0){this.crouched=false;return}if(!this.ground)return;this.slideT=0;this.crouched=false;this.ground=false;this.vel.y=M.jump;step(this,0.6)}
 swap(to){if(!this.alive||this.plant)return;const now=this.next||this.cur,S=this.slots;to=to||S[(S.indexOf(now)+1)%S.length];if(now===to)return;if(S.indexOf(to)<0)return;if(this.gRl)this.gRl=0;this.next=to;if(this.swT<=0)this.swT=M.swap*2;if(this.reloadT>0){this.reloadT=0}if(window.SFX)SFX.ui(1)}
 wheel(d){const S=this.slots;this.swap(S[(S.indexOf(this.next||this.cur)+d+S.length)%S.length])}
 use(){if(!this.alive)return;const c=this.nearCharge();if(c){this.removeCharge(c);this.satchels++;if(window.SFX)SFX.ui(0);this.say('Satchel taken back','good')}}
 nearCharge(){const e=this.eyePos(new V3());let b=null,bd=2.6;for(const c of this.charges){const d=c.at().distanceTo(e);if(d<bd){bd=d;b=c}}return b}
 say(t,c){if(A.flash)A.flash(t,c)}
 mark(k){this.mk=0.45;this.mkKind=k}
 // ---- one step
 tick(dt){const I=this.inp;if(!this.alive){this.deadT+=dt;this.eye+=(0.25-this.eye)*(1-Math.exp(-6*dt));this.roll+=(0.9-this.roll)*(1-Math.exp(-5*dt));this.vel.set(0,0,0);this.tickCharges(dt);if(this.rng&&this.deadT>2.2)this.revive();return}
  const G=this.cur==='gun'?this.gun:null,ads=I.ads&&this.swT<=0&&!this.plant&&(G?!(this.gRl>0):this.cur==='rocket'&&this.reloadT<=0),moving=Math.hypot(I.f,I.s)>0.1;
  const wantSpr=I.sprint&&I.f>0.4&&!ads&&this.queued<=0&&!this.plant&&this.slideT<=0&&!(G&&I.fire&&this.gMag>0);if(wantSpr&&this.crouched)this.crouched=false;
  this.sprT=wantSpr&&moving?this.sprT+dt:0;this.spr=clamp(this.spr+(this.sprT>0?dt/0.18:-dt/M.sprintOut),0,1);this.ads=clamp(this.ads+(ads&&this.spr<0.5?dt/(G?G.adsIn:M.adsIn):-dt/M.adsOut),0,1);
  // movement: quick to start, quicker to stop
  let sp=this.crouched?M.crouch:this.sprT>0?M.sprint:M.run;if(G)sp*=G.mob;sp+=(Math.min(sp,this.crouched?1.7:G?G.aimV:M.aim)-sp)*this.ads;if(this.plant)sp=0;
  const l=Math.max(1,Math.hypot(I.f,I.s)),f=I.f/l*(I.f<0?M.back:1),s=I.s/l*M.side,sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),wx=(sy*f-cy*s)*sp,wz=(cy*f+sy*s)*sp;
  this.slideCd-=dt;
  if(this.slideT>0){this.slideT-=dt;const k=Math.max(0,this.slideT/M.slideT),v=M.slideEnd+(M.slideV-M.slideEnd)*Math.pow(k,0.7);const b=0.6*dt;this.sl[0]+=(-cy*I.s)*b;this.sl[1]+=(sy*I.s)*b;const q=Math.hypot(...this.sl)||1;this.vel.x=this.sl[0]/q*v;this.vel.z=this.sl[1]/q*v;if(this.slideT<=0&&I.sprint&&I.f>0.4)this.crouched=false;
   if(Math.random()<dt*22)A.fx('dust',this.pos.x,this.pos.y+0.1,this.pos.z,A.rand(-0.6,0.6),0.5,A.rand(-0.6,0.6),0.7,0.25,0.9)}
  else{const k=1-Math.exp(-(this.ground?moving?M.accel:M.brake:M.air)*dt);this.vel.x+=(wx-this.vel.x)*k;this.vel.z+=(wz-this.vel.z)*k}
  if(A.wading&&A.isWater&&A.isWater(this.pos.x,this.pos.z)&&!(A.onBridge&&A.onBridge(this.pos.x,this.pos.z))){this.vel.x*=1-3*dt;this.vel.z*=1-3*dt}
  this.move(dt);
  // height: gravity, landing, steps
  const g=this.floor;if(!this.ground){this.vel.y-=M.grav*dt;this.pos.y+=this.vel.y*dt;if(this.pos.y<=g){this.land=clamp(-this.vel.y*0.02,0,0.16);this.pos.y=g;this.vel.y=0;this.ground=true;step(this,1)}}
  else if(this.pos.y-g>0.55){this.ground=false;this.vel.y=0}else this.pos.y+=(g-this.pos.y)*(1-Math.exp(-22*dt));
  this.speed=Math.hypot(this.vel.x,this.vel.z);this.tur=this.yaw;
  const eh=this.slideT>0?M.eyeSlide:this.crouched?M.eyeCrouch:M.eye;this.eye+=(eh-this.eye)*(1-Math.exp(-M.eyeK*dt));if(A.eyeStop&&!this.ride&&!this.entry)this.head();
  if(this.ground&&this.slideT<=0&&this.speed>0.6){const p0=this.ph;this.ph+=dt*(1.1+this.speed*0.29)*Math.PI;if(Math.floor(p0/Math.PI)!==Math.floor(this.ph/Math.PI))step(this,this.crouched?0.25:this.sprT>0?0.85:0.55)}
  this.bob+=((this.ground&&this.slideT<=0?clamp(this.speed/M.sprint,0,1):0)-this.bob)*(1-Math.exp(-9*dt));
  this.roll+=((this.slideT>0?0.07:-I.s*0.012*(1-this.ads))-this.roll)*(1-Math.exp(-9*dt));
  // breathing sway: only while aiming, less when crouched, more just after a run or while moving
  this.swayT+=dt;this.tired=clamp((this.tired||0)+(this.sprT>0?dt/5:-dt/2.5),0,1);const a=(this.crouched?0.13:0.26)*(1+this.tired*1.4+clamp(this.speed/M.aim,0,1)*0.9)*D2R*this.ads*(G?G.sway:1)*(this.breath?this.breath(dt):1),w=this.swayT;
  this.shY=a*(Math.sin(w*0.93)+0.45*Math.sin(w*2.17+1));this.shP=a*(0.8*Math.sin(w*1.37+0.6)+0.4*Math.sin(w*2.9));
  this.weapon(dt);this.tickCharges(dt);if(this.mk>0)this.mk-=dt;if(this.vitals)this.vitals(dt)}
 move(dt){const w={x:this.pos.x,y:this.pos.y,z:this.pos.z,you:1,lift:0},nx=this.pos.x+this.vel.x*dt,nz=this.pos.z+this.vel.z*dt;A.walk(w,nx,nz);let x=w.x,z=w.z;
  for(let n=0;n<2;n++)for(const t of A.tanks){if(t===this)continue;const v=t.v.dim;if(this.pos.y>t.pos.y+v.H+(t.v.rockets?2:0))continue;const c=Math.cos(t.yaw),s=Math.sin(t.yaw),dx=x-t.pos.x,dz=z-t.pos.z;let lx=dx*c-dz*s,lz=dx*s+dz*c;const hx=v.W/2+this.r,hz=v.L/2+this.r;
   if(Math.abs(lx)<hx&&Math.abs(lz)<hz){if(hx-Math.abs(lx)<hz-Math.abs(lz))lx=Math.sign(lx||1)*hx;else lz=Math.sign(lz||1)*hz;x=t.pos.x+lx*c+lz*s;z=t.pos.z-lx*s+lz*c}}
  const L=A.HALF-6+(this.ride&&this.ride.ent?900:0);x=clamp(x,-L,L);z=clamp(z,-L,L);if(dt>0){const ax=(x-this.pos.x)/dt,az=(z-this.pos.z)/dt;if(Math.hypot(ax-this.vel.x,az-this.vel.z)>0.3){this.vel.x=ax;this.vel.z=az;if(this.slideT>0&&Math.hypot(ax,az)<M.crouch)this.slideT=0}}
  const ox=this.pos.x,oz=this.pos.z;this.pos.x=x;this.pos.z=z;if(A.wallNear&&!this.ride&&!this.entry)this.keepOut(ox,oz);if(this.pos.x!==x||this.pos.z!==z){const u=this.pos.x,v=this.pos.z;w.x=u;w.z=v;w.y=this.pos.y;w.lift=0;A.walk(w,u,v);x=this.pos.x;z=this.pos.z}
  this.floor=A.H(x,z)+(w.lift||0);if(w.lift>0&&this.floor-this.pos.y>0)this.pos.y=Math.max(this.pos.y,Math.min(this.floor,this.floor+.25-this.eye));if(w.rm&&A.rooms)A.rooms.you(this)}
 // the eye keeps EYE metres from whatever is drawn: stones, frames and shutters stick out of the plain box that stops the feet
 keepOut(ox,oz){const P=this.pos,y=P.y+this.eye,t=A.eyeStop(ox,y,oz,P.x,y,P.z,true);if(t>=0){const l=Math.hypot(P.x-ox,P.z-oz),k=Math.max(0,t-.05)/l;P.x=ox+(P.x-ox)*k;P.z=oz+(P.z-oz)*k}
  for(let i=0;i<3;i++){const d=A.wallNear(P.x,y,P.z,EYE),N=A.NEAR;if(d>=EYE-.002||!N.f)break;const dx=P.x-N.x,dz=P.z-N.z,h=Math.hypot(dx,dz);if(h<.02||h<Math.abs(y-N.y))break;const m=(EYE-d)/h,x=P.x+dx*m,z=P.z+dz*m;if(A.eyeStop(P.x,y,P.z,x,y,z)>=0)break;P.x=x;P.z=z}
  const d=A.wallNear(P.x,y,P.z,.08);if(d<.08&&A.wallNear(ox,y,oz,.08)>d){P.x=ox;P.z=oz}} // a corner with no room: stay where you were
 // under a ceiling, a beam or a stair: no jumping or standing up through it
 head(){const P=this.pos,b=Math.min(.9,this.eye-.05),t=A.eyeStop(P.x,P.y+b,P.z,P.x,P.y+this.eye+EYE,P.z);if(t<0)return;const top=P.y+b+t-EYE;if(!this.ground&&this.vel.y>0)this.vel.y=0;if(!this.ground&&top-this.eye>this.floor)P.y=Math.min(P.y,top-this.eye);else this.eye=Math.max(Math.min(this.eye,.74),Math.min(this.eye,top-P.y))}
 weapon(dt){
  if(this.swT>0){const h=this.swT;this.swT-=dt;if(h>M.swap&&this.swT<=M.swap&&this.next){this.cur=this.next;this.next=null;this.queued=0;showWeapon(this)}}
  if(this.reloadT>0){this.reloadT-=dt;if(this.reloadT<=0){this.reloadT=0;this.loaded=true;this.fresh=0.25;if(window.SFX)SFX.click()}}
  else if(!this.loaded&&this.cur==='rocket'&&this.swT<=0&&(this.wait=(this.wait||0)-dt)<=0)this.reload();
  if(this.gun)this.gunTick(dt);
  if(this.queued>0&&this.cur!=='gun'){this.queued-=dt;if(this.cur!=='rocket'||!this.loaded)this.queued=0;else if(this.spr<0.25&&this.swT<=0){this.queued=0;this.fire()}}
  if(this.plant){const sp=this.spot();if(!sp||this.cur!=='satchel')this.plant=0;else if((this.plant+=dt)>=PLANT){this.plant=0;this.place(sp)}}
  // kick: a stiff spring for the weapon, a slower one for the view
  this.kickV+=(-this.kick*190-this.kickV*17)*dt;this.kick+=this.kickV*dt;this.punch*=Math.exp(-7*dt);const q=Math.exp(-13*dt);this.lagX*=q;this.lagY*=q;this.land*=Math.exp(-9*dt);this.fresh=Math.max(0,this.fresh-dt)}
 fire(){const k=this.kit,d=this.dir(new V3()),sp=HIP_SPREAD*(1-this.ads)*(this.crouched?0.6:1)*(1+clamp(this.speed/M.run,0,1)*0.5);
  if(sp>0){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*sp;const rx=new V3(-Math.cos(this.yaw),0,Math.sin(this.yaw)),up=new V3().crossVectors(rx,d).normalize();d.addScaledVector(rx,Math.cos(a)*Math.tan(r)).addScaledVector(up,Math.sin(a)*Math.tan(r)).normalize()}
  const e=this.eyePos(new V3()),p=e.clone().addScaledVector(d,0.35);if(A.wallHit(e.x,e.y,e.z,p.x,p.y,p.z)>=0)p.copy(e).addScaledVector(d,.02);const s=A.spawnShell(this,p,d.clone().multiplyScalar(k.mv),'ROCKET',k.cal);
  const rt=new V3(-Math.cos(this.yaw),0,Math.sin(this.yaw)),mz=e.clone().addScaledVector(d,1.1).addScaledVector(rt,0.13);mz.y-=0.08;
  this.rockets.push({s,o:flyMesh(k),off:mz.clone().sub(e.clone().addScaledVector(d,1.1)),tr:0});
  this.loaded=false;if(!this.rng)this.rk--;this.wait=0.55;this.kickV+=k.kick;this.punch=k.punch*D2R;this.land+=0.02;A.shake=Math.max(A.shake||0,k.shake);
  if(k.blast){A.fx('flash',mz.x,mz.y,mz.z,0,0,0,0.05,0.28);if(A.onMuzzle)A.onMuzzle(mz,22);const b=e.clone().addScaledVector(d,-1.3);for(let i=0;i<9;i++)A.fx('smoke',b.x,b.y-0.1,b.z,-d.x*A.rand(4,15)+A.rand(-1,1),A.rand(-0.2,1),-d.z*A.rand(4,15)+A.rand(-1,1),A.rand(0.8,1.6),0.4,1.9);
   for(let i=0;i<7;i++)A.fx('dust',this.pos.x+A.rand(-1,1),this.pos.y+0.15,this.pos.z+A.rand(-1,1),A.rand(-2,2),A.rand(0.3,1),A.rand(-2,2),1.3,0.4,1.3)}
  if(window.SFX){SFX.clip(k.snd,e,k.vol,1600,k.rate,'lau')||SFX.cannon(e,k.cal,k.mv,true)}if(A.onPlayerFire)A.onPlayerFire()}
 // ---- satchel charges
 spot(){const e=this.eyePos(new V3()),d=this.dir(new V3());let b=null;for(const t of A.tanks){if(t===this||!t.alive)continue;const h=A.tankRay(t,e.x,e.y,e.z,d.x,d.y,d.z,REACH);if(h&&(!b||h.t<b.t))b={t:h.t,tank:t,hit:h}}
  A.solidsNear(e.x,e.z,REACH,near);for(const o of near){const n=new V3(),t=A.rayBox(e.x,e.y,e.z,d.x,d.y,d.z,o,REACH,n);if(t>=0&&(!b||t<b.t))b={t,n:new V3(n.x*o.c+n.z*o.s,n.y,-n.x*o.s+n.z*o.c)}}
  if(!b)for(let t=0.3;t<=REACH;t+=0.1){const y=e.y+d.y*t;if(y<A.H(e.x+d.x*t,e.z+d.z*t)){b={t,n:new V3(0,1,0)};break}}
  if(b)b.p=e.addScaledVector(d,b.t);return b}
 place(b){this.satchels--;const o=satchelMesh(this.kit);o.scale.setScalar(1.15);const t=b.tank,c={t:this.fuse,o,tank:t,hit:b.hit,tick:0,at:()=>o.getWorldPosition(new V3())};
  const n=t?b.hit.n.clone():b.n.clone();
  if(t&&t.mesh){o.position.copy(b.hit.lp).addScaledVector(n,0.09);t.mesh.add(o)}else{o.position.copy(b.p).addScaledVector(n,0.09);A.scene.add(o)}
  o.quaternion.setFromUnitVectors(new V3(0,0,1),n.normalize());this.charges.push(c);this.swap(this.slots[0]);
  if(window.SFX)SFX.clip('inf_satchel',b.p,1.5,60)}
 removeCharge(c){if(c.o.parent)c.o.parent.remove(c.o);this.charges=this.charges.filter(x=>x!==c)}
 tickCharges(dt){for(const c of this.charges.slice()){if(c.tank&&A.tanks.indexOf(c.tank)<0){this.removeCharge(c);if(this.rng)this.satchels=1;continue}c.t-=dt;c.tick-=dt;
   if(c.tick<=0){c.tick=c.t<5?0.4:1;const p=c.at();if(window.SFX&&p.distanceTo(this.pos)<25)SFX.thud?SFX.click():0;A.fx('spark',p.x,p.y,p.z,A.rand(-1,1),1.5,A.rand(-1,1),0.35,0.07,0,6)}
   if(c.t<=0)this.blow(c)}}
 blow(c){const p=c.at();this.removeCharge(c);if(this.rng)this.satchels=1;
  // the tank it sits on, and any other whose hull is right beside it
  for(const t of A.tanks.slice()){if(t===this||!t.alive||!this.rng&&(t.team===this.team||A.inSpawn(t)))continue;let h=c.tank===t?c.hit:null;if(!h){const v=t.v.dim,cs=Math.cos(t.yaw),sn=Math.sin(t.yaw),dx=p.x-t.pos.x,dz=p.z-t.pos.z,lx=Math.abs(dx*cs-dz*sn)-v.W/2,lz=Math.abs(dx*sn+dz*cs)-v.L/2;if(Math.hypot(Math.max(0,lx),Math.max(0,lz))>SAT_KILL_TANK)continue}
   const r={shooter:this,target:t,zone:'hull',face:h?D.FACES[A.faceOf(h)]:'side',res:0,pen:true,kind:'satchel',type:'SATCHEL',hp0:{...t.hp},at:p.clone(),dist:Math.round(this.pos.distanceTo(p)),base:0,dmg:Math.round(t.hp.hull),shell:{}};
   t.hp.hull=0;t.lastHitBy=this;A.kill(t,this);this.mark(2);A.report(r)}
  D.explode({owner:this,cal:155,type:'SATCHEL',demo:1,p:p.clone(),v:new V3()},p);A.burst('he',p.x,p.y+0.5,p.z,2.6);A.crater(p.x,p.z,4.6);if(window.SFX)SFX.heBurst(p,3);A.shake=Math.max(A.shake||0,1.1*Math.max(0,1-p.distanceTo(this.pos)/140));if(A.onMuzzle)A.onMuzzle(p,140);
  this.boomNear(p,SAFE,'your own satchel')}
 boomNear(p,r,what){if(this.alive&&p.distanceTo(this.pos)<r&&A.blastOpen(p,this.pos.x,this.pos.y,this.pos.z))this.die(what)}
 die(what,by){if(!this.alive||!this.rng&&A.inSpawn(this))return;this.alive=false;this.deadT=0;this.hp.hull=0;this.queued=this.plant=0;this.say(`KILLED by ${what}`,'bad');if(window.SFX&&SFX.thud)SFX.thud(this.pos);if(!this.rng&&A.onFootDead)A.onFootDead(this,by)}
 revive(){const [x,z,y]=this.start;this.alive=true;this.hp.hull=100;this.pos.set(x,A.H(x,z),z);this.yaw=y;this.pitch=0;this.roll=0;this.eye=M.eye;this.crouched=false;this.ground=true;this.slideT=0;this.loaded=true;this.reloadT=0;if(A.range)A.rangeReset()}
 // ---- the picture
 fov(){const a=ease(this.ads);return M.fov+((this.cur==='gun'?this.gun.fov:M.fovAds)-M.fov)*a+M.fovSprint*this.spr*(1-a)+(this.slideT>0?3:0)}
 cam(c){const b=this.bob*(1-this.ads*0.85),e=this.eyePos(_v);e.y+=-Math.abs(Math.sin(this.ph))*0.045*b-this.land;const x=Math.cos(this.ph)*0.028*b;e.x-=Math.cos(this.yaw)*x;e.z+=Math.sin(this.yaw)*x;
  c.position.copy(e);const sh=Math.min(0.5,A.shake||0),d=this.dir(_d);c.lookAt(e.x+d.x,e.y+d.y,e.z+d.z);c.rotateX(this.punch+A.rand(-1,1)*sh*0.012);c.rotateY(A.rand(-1,1)*sh*0.012);c.rotateZ(-this.roll)}
 render(rn){if(!this.alive)return;const h=this.hands,a=ease(this.ads),k=this.kit,sat=this.cur==='satchel',G=this.cur==='gun'?this.gun:null,g=h.g;
  const idle=1-a,t=this.swayT,sw=this.swT>0?Math.sin(Math.PI*clamp(this.swT/(M.swap*2),0,1)):0,rl=G?(this.gRl>0?1-this.gRl/this.gRlM:-1):this.reloadT>0?1-this.reloadT/k.reload:-1,s=ease(this.spr),sl=this.slideT>0?1:0;h.sl=(h.sl||0)+(sl-(h.sl||0))*0.2;
  const H=sat?[0.14,-0.37,-0.72]:G?G.hip:k.hip,S=sat?H:G?h.sightAt:k.sight,b=this.bob*(1-a*0.9);let x=H[0]+(S[0]-H[0])*a,y=H[1]+(S[1]-H[1])*a,z=H[2]+(S[2]-H[2])*a;
  x+=Math.cos(this.ph)*0.014*b+Math.sin(t*0.9)*0.002*idle-this.lagX*0.14*(1-a*(G?0.93:0.7));y+=-Math.abs(Math.sin(this.ph))*0.016*b+Math.sin(t*1.6)*0.0025*idle+this.lagY*0.14*(1-a*(G?0.93:0.7))-this.land*0.5;z+=this.kick*0.06;const st=G?1-a*0.9:1; // the sights of a gun stay on the aim while the view turns
  let rx=0.02*idle+this.kick*(G?0.03*(1-a*0.55):0.05)-this.lagY*0.35*st,ry=0.07*idle-this.lagX*0.45*st,rz=-this.lagX*0.25*st;
  rx-=s*0.3;ry+=s*0.55;x-=s*0.05;y-=s*0.09;rz+=h.sl*0.35;y-=h.sl*0.03;y-=sw*0.55;rx-=sw*0.7;
  if(this.plant){const q=ease(clamp(this.plant/PLANT,0,1));z-=0.32*q;y+=0.1*q;x-=0.1*q}
  let lh=0;if(G){const q=this.gunPose(h,rl);x+=q[0];y+=q[1];z+=q[2];rx+=q[3];ry+=q[4];rz+=q[5]}else if(rl>=0){const dip=Math.sin(Math.PI*clamp(rl*1.04,0,1)),e=Math.min(1,dip*1.7);if(k.toss){const out=rl<0.42;y-=out?ease(rl/0.42)*0.9:(1-ease((rl-0.42)/0.35>1?1:(rl-0.42)/0.35))*0.8;rz+=out?rl*2:0;h.ext&&(h.ext.position.z=out?0:0.22*(1-ease(clamp((rl-0.78)/0.12,0,1))))}else{y-=0.1*e;rx+=0.42*e;rz+=0.3*e;x-=0.05*e;lh=e}}
  g.position.set(x,y,z);g.rotation.set(rx,ry,rz);if(h.war)h.war.visible=this.loaded||rl>0.62;if(h.load){h.load.visible=!k.toss&&rl>0.25&&rl<0.66;h.load.position.z=k.front?-1.25+0.3*clamp((rl-0.25)/0.4,0,1):0.95-0.75*clamp((rl-0.25)/0.4,0,1)}
  if(h.left){h.left.position.y=h.ly-lh*0.05;h.left.position.z=h.lz+(k.front?-0.25:0.3)*lh}
  if(A.FPK)A.FPK.arms(this);this.handLight(h);h.cam.aspect=innerWidth/innerHeight;h.cam.fov=2*Math.atan(HANDS/(1+((G?G.scope?M.zoomScope:M.zoomIron:1)-1)*a))/D2R;h.cam.updateProjectionMatrix();if(A.FPK)A.FPK.light(rn,h);const ac=rn.autoClear;rn.autoClear=false;rn.clearDepth();rn.render(h.scene,h.cam);rn.autoClear=ac}
 // the hands take the light of the world around them: dark at night, green through the Starlight scope
 handLight(h){const nv=A.nv&&A.nv.on,n=A.night&&A.night(),k=nv?0.55:n?0.3:1;if(h.lk===k&&h.ln===nv)return;h.lk=k;h.ln=nv;if(A.FPK)A.FPK.world(nv,n);h.hemi.intensity=0.95*k;h.sun.intensity=0.85*k;h.hemi.color.setHex(nv?0x7dff8a:n?0xa9b8d8:0xe4ebe8);h.sun.color.setHex(nv?0x7dff8a:n?0xb8c4e0:0xfff1da)}
 // rockets in the air: the body, its motor glow and a thin trail of smoke
 tickRockets(){for(let i=this.rockets.length-1;i>=0;i--){const r=this.rockets[i],s=r.s;if(!s.alive){A.scene.remove(r.o);this.rockets.splice(i,1);continue}const p=s.p,k=Math.max(0,1-s.t/0.25);r.o.position.copy(p).addScaledVector(r.off,k);r.o.lookAt(_v.copy(p).add(s.v));
   const d=p.distanceTo(s.org);while(this.kit.blast&&r.tr<d&&r.tr<70){r.tr+=2.2;A.fx('smoke',p.x+A.rand(-0.1,0.1),p.y,p.z+A.rand(-0.1,0.1),A.rand(-0.2,0.2),A.rand(0,0.4),A.rand(-0.2,0.2),1.1,0.16,0.45)}}}
 dispose(){for(const r of this.rockets)A.scene.remove(r.o);for(const c of this.charges.slice())this.removeCharge(c);this.rockets=[];this.hands.scene.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 // crosshair, drop marks, hit marker, fuse. W, H in CSS pixels
 draw(c,W,H,cam){const x=W/2,y=H/2;if(!this.alive)return;c.lineCap='butt';const line=(x0,y0,x1,y1,w,col)=>{c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=w+2;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()};
  const tf=Math.tan(cam.fov*D2R/2),px=a=>Math.tan(a)/tf*H/2;
  if(this.cur==='rocket'&&this.ads<0.6&&this.spr<0.6){const g=px(HIP_SPREAD*(this.crouched?0.6:1)*(1+clamp(this.speed/M.run,0,1)*0.5))*(1-this.ads)+3,l=8,o=1-this.ads/0.6;c.globalAlpha=o;const col=this.loaded?'#fff':'#ff9b7d';line(x-g-l,y,x-g,y,2,col);line(x+g,y,x+g+l,y,2,col);line(x,y-g-l,x,y-g,2,col);line(x,y+g,x,y+g+l,2,col);c.globalAlpha=1}
  if(this.cur==='rocket'&&this.ads>=0.6){c.globalAlpha=(this.ads-0.6)/0.4;const col=this.loaded?'#ffe9a8':'#ff9b7d';line(x-16,y,x-5,y,1.5,col);line(x+5,y,x+16,y,1.5,col);line(x,y-14,x,y-5,1.5,col);c.fillStyle=col;c.fillRect(x-1,y-1,2,2);
   // hold the mark for the range on the target: each is where the rocket is at that distance
   c.font='15px VT323,monospace';c.textAlign='left';c.textBaseline='middle';let ly=y+8;for(const q of this.drops){const yy=y+px(q.a);if(yy>H-40||yy<ly)continue;ly=yy+13;line(x-7,yy,x+7,yy,1.5,col);c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.7)';c.strokeText(q.r,x+12,yy);c.fillStyle=col;c.fillText(q.r,x+12,yy)}c.globalAlpha=1}
  if(this.cur==='satchel'){c.fillStyle='#fff';c.beginPath();c.arc(x,y,2.5,0,7);c.fill();if(this.plant){c.strokeStyle='#ffe9a8';c.lineWidth=4;c.beginPath();c.arc(x,y,20,-1.571,-1.571+6.283*this.plant/PLANT);c.stroke()}}
  if(this.cur==='gun')this.gunCross(c,x,y,line,px);if(this.drawMore)this.drawMore(c,W,H,cam);
  if(this.mk>0){const k=this.mk/0.45,u=Math.max(1,H/800),r=(6+Math.max(0,k-0.7)*22)*u,e=r+(this.mkKind>1?17:12)*u;c.globalAlpha=Math.min(1,k*2);const col=this.mkKind>1?'#ff4a3a':this.mkKind?'#fff':'#b9b4a4';for(const [i,j] of[[1,1],[1,-1],[-1,1],[-1,-1]])line(x+i*r,y+j*r,x+i*e,y+j*e,this.mkKind>1?3:2,col);c.globalAlpha=1}
  for(const q of this.charges){const p=q.at(),d=p.distanceTo(this.pos);p.y+=0.4;p.project(cam);if(p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;const X=(p.x+1)/2*W,Y=(1-p.y)/2*H-10,t=`${Math.ceil(q.t)} s`;c.font='bold 20px VT323,monospace';c.textAlign='center';c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.75)';c.strokeText(t,X,Y);c.fillStyle=d<SAFE?'#ff8a6a':'#a5e573';c.fillText(t,X,Y)}
  c.textAlign='left';c.textBaseline='alphabetic'}
 // what the thing under the crosshair would take: used by the aim helper line
 aimText(cam){const o=cam.position,d=this.dir(new V3());let b=null;for(const t of A.tanks){if(t===this||!t.alive)continue;const h=A.tankRay(t,o.x,o.y,o.z,d.x,d.y,d.z,700);if(h&&(!b||h.t<b.h.t))b={t,h}}
  if(!b||this.cur!=='rocket')return '';{const x=A.ARC&&A.ARC.on()&&A.ARC.aim(b.t,b.h,this);if(x)return x}const c=A.rocketCheck(b.t,b.h),m=Math.round(b.t.pos.distanceTo(this.pos)),F=['front','left side','right side','rear'][c.face],flat=c.can&&!c.soft&&c.zone!=='track'&&c.ob>=window.PH.autoRicochetDeg;
  return `${b.t.v.name} · ${m} m<br><b class="${c.can&&!flat?'ok':'no'}">${(c.cheek?'turret cheek':c.zone).toUpperCase()} · ${F} ${c.res}% · ${flat?'too sharp an angle':c.can?'rocket gets through':'no pen for rockets'}</b>`}
 // short hints under the top edge; key(action) names the mapped key
 hint(key){if(!this.alive)return [];const L=[],c=this.charges[0];if(c){const d=c.at().distanceTo(this.pos);L.push([c.t<8&&d<SAFE?'fire':d<SAFE?'':'ok',`SATCHEL ${Math.ceil(c.t)} s · ${d<SAFE?`get ${SAFE} m away, you are at ${Math.round(d)} m`:'safe'}`]);if(this.nearCharge())L.push(['low',`${key('i_use')} to take the satchel back`])}
  if(this.cur==='satchel'&&this.satchels&&!this.plant)L.push(['low',this.spot()?`${key('i_fire')} to set the satchel, ${this.fuse} s fuse`:'Walk up to the tank and look at the spot for the satchel']);return L}
 status(){return {rocket:!this.rng&&this.rk<=0?'NONE LEFT':!this.rng&&this.loaded?this.rk+' LEFT':this.loaded?'LOADED':this.reloadT>0?`RELOADING ${this.reloadT.toFixed(1)} s`:'EMPTY',rel:this.loaded?1:this.reloadT>0?1-this.reloadT/this.kit.reload:0}}
}
const SAFE=30; // satchel kill radius against people, m
const ease=k=>k*k*(3-2*k);
function step(s,vol){if(window.SFX)SFX.clip('inf_step',{x:s.pos.x,y:s.pos.y+1,z:s.pos.z},vol*0.75,20)}
// how far below the line of sight the rocket is at each range, with the same gravity and drag as every shell in units.js
function dropTable(k){const out=[];let x=0,y=0,vx=k.mv,vy=0,n=0;const R=[50,100,150,200,250,300];for(let i=0;i<4000&&n<R.length;i++){const h=0.005;vy-=9.81*h;vx*=1-0.02*h;vy*=1-0.02*h;x+=vx*h;y+=vy*h;if(x>=R[n]){out.push({r:R[n],a:Math.atan2(-y,x)});n++}}return out}

// ---------- models: everything from simple shapes, at real sizes in metres ----------
const mats={},mat=(c,b)=>mats[c+(b?'b':'')]||(mats[c+(b?'b':'')]=b?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
function tube(g,r0,r1,l,x,y,z,c,open){const m=new T.Mesh(new T.CylinderGeometry(r1,r0,l,18,1,!!open),mat(c));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);if(open)m.material=Object.assign(mat(c).clone(),{side:T.DoubleSide});g.add(m);return m} // r0 at the back (+z), r1 at the front
function box(g,w,h,l,x,y,z,c,rx,ry,rz){const m=new T.Mesh(A.ps?A.ps.block(w,h,l):new T.BoxGeometry(w,h,l),mat(c));m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m}
function arm(g,x,y,z,ex,ey,ez,c){const o=new T.Group(),a=new V3(x,y,z),b=new V3(ex,ey,ez),l=a.distanceTo(b),q=new T.Quaternion().setFromUnitVectors(new V3(0,0,1),b.clone().sub(a).normalize());
 const s=new T.Mesh(new T.CylinderGeometry(0.052,0.04,l,10),mat(c));s.rotation.x=Math.PI/2;s.position.z=l/2+0.04;const cuff=new T.Mesh(new T.CylinderGeometry(0.046,0.046,0.05,10),mat(c));cuff.rotation.x=Math.PI/2;cuff.position.z=0.07;const f=new T.Group();f.add(s,cuff);f.quaternion.copy(q);o.add(f);
 const sk=0xb98a68;box(o,0.075,0.05,0.085,0,0,0,sk);for(let i=0;i<4;i++)box(o,0.017,0.034,0.05,-0.028+i*0.0188,0.022,-0.052,i%2?0xb08060:sk,0.55);box(o,0.02,0.05,0.026,x>0?-0.044:0.044,0.018,-0.01,sk,0,0,x>0?0.4:-0.4);o.position.copy(a);g.add(o);return o}
// the rocket or bomb itself, pointing to -z; also used in flight
function warhead(k){const g=new T.Group();if(k.shape==='rpg2'){tube(g,0.04,0.041,0.16,0,0,0,0x4b5a34);tube(g,0.041,0.012,0.15,0,0,-0.155,0x4b5a34);tube(g,0.012,0.014,0.03,0,0,-0.245,0x8d8a7c);tube(g,0.016,0.03,0.1,0,0,0.13,0x3d4a2b);tube(g,0.016,0.016,0.24,0,0,0.3,0x6b5a40)}
 else if(k.shape==='piat'){tube(g,0.042,0.042,0.14,0,0,0,0x6a5f36);tube(g,0.042,0.012,0.12,0,0,-0.13,0x6a5f36);tube(g,0.02,0.03,0.12,0,0,0.12,0x4a4a40);tube(g,0.045,0.045,0.07,0,0,0.21,0x4a4a40,true)}
 else{const r=k.cal/2000*0.95,c=k.shape==='psch'?0x5d6257:0x4f5a35;tube(g,r,r,0.14,0,0,0,c);tube(g,r,0.008,0.13,0,0,-0.135,c);tube(g,r*0.55,r*0.8,0.26,0,0,0.2,c);box(g,r*2,0.004,0.09,0,0,0.33,0x3a3d2c);box(g,0.004,r*2,0.09,0,0,0.33,0x3a3d2c)}return g}
function flyMesh(k){const o=new T.Group(),w=warhead(k);w.rotation.y=Math.PI;w.scale.setScalar(1.5);o.add(w);if(k.blast){const f=new T.Mesh(new T.SphereGeometry(0.09,8,6),mat(0xffd27a,1));f.scale.z=2.6;f.position.z=-0.6;o.add(f)}A.scene.add(o);o.position.y=-99;return o}
function satchelMesh(k){const g=new T.Group(),nva=k.key==='rpg2',c=nva?0x5b6244:0x6b6238;box(g,0.3,0.22,0.12,0,0,0,c);box(g,0.31,0.1,0.13,0,0.07,0.004,nva?0x4e5539:0x5d5530);box(g,0.03,0.12,0.135,-0.08,0.05,0.004,0x3c3722);box(g,0.03,0.12,0.135,0.08,0.05,0.004,0x3c3722);
 const s=new T.Mesh(new T.TorusGeometry(0.12,0.009,6,16,Math.PI),mat(0x4a4429));s.position.set(0,0.1,0);g.add(s);tube(g,0.012,0.012,0.09,0.11,0.12,0.03,0x8d8a7c).rotation.x=0;return g}
const SLEEVE={bazooka:0x6e6a48,psch:0x5b6259,piat:0x7a6644,law:0x4f5a35,rpg2:0x56603f};
function buildHands(p){const k=p.kit,scene=new T.Scene(),hemi=new T.HemisphereLight(0xe4ebe8,0x4a4838,0.95);scene.add(hemi);const sun=new T.DirectionalLight(0xfff1da,0.85);sun.position.set(-0.7,1.2,0.5);scene.add(sun);
 const cam=new T.PerspectiveCamera(55,1,0.02,10),g=new T.Group();scene.add(g);const L=new T.Group(),S=new T.Group();g.add(L,S);const h=p.hands={scene,cam,g,L,S,hemi,sun},sl=p.sleeve=k.sleeve||SLEEVE[k.key];
 const OD=0x4a5232,steel=0x3a3c38,wood=0x7a5433;
 if(k.shape==='bazooka'){tube(L,0.034,0.034,1.37,0,0,0.02,OD,true);tube(L,0.041,0.04,0.05,0,0,-0.65,steel,true);for(const a of[0,1.57,3.14,4.71]){box(L,0.004,0.004,0.12,Math.cos(a)*0.045,Math.sin(a)*0.045,0.74,steel)}tube(L,0.052,0.052,0.012,0,0,0.79,steel,true);
  tube(L,0.038,0.038,0.05,0,0,0.05,steel);tube(L,0.038,0.038,0.04,0,0,-0.2,steel);box(L,0.035,0.12,0.05,0,-0.1,0.0,wood,0.25);box(L,0.03,0.015,0.13,0,-0.055,-0.03,steel);box(L,0.03,0.05,0.26,0,-0.075,0.24,wood);box(L,0.03,0.14,0.05,0,-0.1,0.38,wood);box(L,0.006,0.07,0.01,-0.045,0.035,-0.5,steel);box(L,0.012,0.05,0.008,-0.05,0.02,0.0,steel);h.war=null}
 else if(k.shape==='psch'){const c=0x5f6350;tube(L,0.048,0.048,1.6,0,0,0,c,true);tube(L,0.054,0.053,0.05,0,0,-0.78,steel,true);tube(L,0.06,0.053,0.05,0,0,0.8,steel,true);box(L,0.03,0.12,0.045,0,-0.11,0,0x2f2b26,0.2);box(L,0.05,0.05,0.14,0,-0.07,-0.02,steel);box(L,0.05,0.13,0.03,0,-0.11,0.34,steel);box(L,0.12,0.02,0.05,0,-0.17,0.34,steel);for(const z of[-0.35,0.2])tube(L,0.052,0.052,0.03,0,0,z,steel);box(L,0.008,0.07,0.012,-0.058,0.03,-0.45,steel);box(L,0.02,0.045,0.01,-0.06,0.025,0.02,steel)}
 else if(k.shape==='piat'){const c=0x4e5038;tube(L,0.042,0.042,0.62,0,0,0.12,c);tube(L,0.045,0.045,0.03,0,0,-0.2,steel);const tr=tube(L,0.047,0.047,0.3,0,0,-0.36,c,true);tr.geometry=new T.CylinderGeometry(0.047,0.047,0.3,14,1,true,-Math.PI/2-0.2,Math.PI+0.4);tr.rotation.set(-Math.PI/2,0,0);
  box(L,0.03,0.12,0.045,0,-0.1,0.05,steel,0.25);box(L,0.015,0.01,0.16,0,-0.13,-0.03,steel);box(L,0.06,0.2,0.05,0,-0.04,0.46,0x6e6644);box(L,0.02,0.22,0.02,0,-0.14,-0.17,steel);box(L,0.008,0.07,0.01,-0.052,0.04,-0.18,steel);box(L,0.02,0.05,0.01,-0.055,0.035,0.1,steel);h.war=warhead(k);h.war.position.set(0,0.005,-0.38);L.add(h.war)}
 else if(k.shape==='law'){const c=0x525a38;tube(L,0.04,0.04,0.62,0,0,-0.12,c,true);const ex=new T.Group();tube(ex,0.034,0.034,0.4,0,0,0.36,0x3d4330,true);tube(ex,0.043,0.04,0.04,0,0,0.55,0x3a3c30,true);L.add(ex);h.ext=ex;tube(L,0.044,0.044,0.03,0,0,-0.42,0x3a3c30,true);box(L,0.028,0.022,0.14,0,0.048,0.05,0x33362a);box(L,0.004,0.06,0.03,-0.012,0.075,-0.38,steel);box(L,0.012,0.035,0.006,-0.012,0.07,0.12,steel);box(L,0.082,0.006,0.1,0,-0.03,-0.2,0xc9b64a)}
 else{tube(L,0.021,0.021,1.05,0,0,0.05,steel,true);tube(L,0.034,0.034,0.42,0,0,0.12,wood);tube(L,0.036,0.036,0.02,0,0,-0.09,steel);tube(L,0.036,0.036,0.02,0,0,0.33,steel);box(L,0.026,0.11,0.04,0,-0.08,-0.14,0x2f2b26,0.25);box(L,0.02,0.03,0.12,0,-0.035,-0.13,steel);box(L,0.006,0.06,0.008,-0.005,0.045,-0.42,steel);box(L,0.014,0.04,0.008,-0.005,0.045,-0.15,steel);h.war=warhead(k);h.war.position.set(0,0,-0.56);L.add(h.war)}
 if(!k.toss){h.load=warhead(k);h.load.visible=false;L.add(h.load)}
 const r=k.shape==='law'?[0.05,0.0,0.05]:k.shape==='rpg2'?[0.002,-0.09,-0.13]:[0.004,-0.115,0.01],l=k.shape==='law'?[-0.01,-0.055,-0.24]:k.shape==='rpg2'?[-0.004,-0.045,0.0]:[-0.006,-(k.shape==='psch'?0.068:0.056),-0.3];
 if(k.shape==='rpg2')l[2]=-0.3,l[1]=-0.035;
 arm(L,...r,0.14,-0.42,0.5,sl);h.left=arm(L,...l,-0.34,-0.4,0.42,sl);h.ly=h.left.position.y;h.lz=h.left.position.z;
 const b=satchelMesh(k);S.add(b);arm(S,0.13,-0.07,0.06,0.2,-0.38,0.5,sl);arm(S,-0.15,-0.05,0.05,-0.32,-0.36,0.48,sl);showWeapon(p)}
function showWeapon(p){if(p.hands.N)p.hands.N.visible=p.cur==='gun';p.hands.L.visible=p.cur==='rocket';p.hands.S.visible=p.cur==='satchel'}
A.Soldier=Soldier;A.footKit={tube,box,arm,mat,showWeapon};
})(window.AH);
