// Units: tanks (player + bots), shells and ballistics, damage, infantry, capture points, match.
(function(A){
const T=THREE,D2R=Math.PI/180;
A.tanks=[];A.shells=[];A.inf=[];A.feed=[];A.time=0;
const CLS_LETTER={Recon:'R',Light:'L',Medium:'M',Heavy:'H'};
const FACES=['front','left','right','rear'];
const M48TUR=1.65;
const SLOPE={m26:46,kingtiger:50,calliope:47,m4a3:47,m4fl:47,hago:45,chiha:45,shinhoto:45,m4:40,m4n:44,j75:47,j76:47,m5:48,grey:30,m105:40,pz4:12,panther:55,tiger:8,luchs:20,puma:35,brumm:12,pz3n:10,m48:45,t54:45,centurion:45,t34:50,is1:30,t70:30,ba10:30,kv2:30}; // t34: real glacis is 60, 50 is an effective PH so head-on shots still pen as the hub says // front plate slope, degrees from vertical (m48/t54: PH.vn.frontSlope, effective, see data.js)
// ---------- tank mesh (low-poly, PS1) ----------
function box(w,h,d,col,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),A.mat(col));m.position.set(x,y,z);return m}
function cyl(r1,r2,h,n,col){return new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),A.mat(col))}
function darker(c,k){const o=new T.Color(c);o.multiplyScalar(k);return o.getHex()}
function buildTankMesh(key,v){
 const g=new T.Group(),d=v.dim,L=d.L,W=d.W,H=d.H,tw=d.tw;const col=v.col,dk=darker(col,0.72),tr=0x33312c;
 const hullY=0.55,hh=H-0.75;
 const isW=!!v.wheels;
 // running gear
 if(!isW){for(const s of[-1,1]){g.add(box(tw,0.85,L*0.96,tr,s*(W/2-tw/2),0.45,0));
  const n=key==='pz4'||key==='brumm'?8:key==='tiger'||key==='panther'?8:key==='pz3n'?6:key==='luchs'?5:key.startsWith('m4')||key[0]==='j'||key==='m105'?6:4;
  for(let i=0;i<n;i++){const w=cyl(0.33,0.33,tw+0.06,7,0x2b2a26);w.rotation.z=Math.PI/2;w.position.set(s*(W/2-tw/2),0.36,-L*0.4+i*(L*0.8/(n-1)));g.add(w)}
  g.add(box(tw+0.1,0.06,L*0.98,dk,s*(W/2-tw/2),0.92,0))}}
 else{const n=v.wheels/2;for(const s of[-1,1])for(let i=0;i<n;i++){const w=cyl(0.5,0.5,0.35,8,0x22211e);w.rotation.z=Math.PI/2;w.position.set(s*(W/2-0.18),0.5,-L*0.36+i*(L*0.72/(n-1)));g.add(w)}}
 // hull
 const hw=isW?W-0.2:W-2*tw+0.25;
 g.add(box(hw,hh,L*0.9,col,0,hullY+hh/2,-L*0.03));
 g.add(box(W-0.05,0.22,L*0.92,dk,0,hullY+hh-0.05,-L*0.02)); // fender line / sponsons
 const sl=({m4:56,m105:56})[key]||SLOPE[key]||20,fl=Math.min(1.8,hh/Math.cos(sl*D2R)*0.8);const glacis=box(hw,0.25,fl,col,0,hullY+hh*0.55,L*0.43);glacis.rotation.x=-(90-sl)*D2R*0.9+Math.PI/2*0;glacis.rotation.x=sl*D2R-Math.PI/2+Math.PI/2*0.98;g.add(glacis);
 g.add(box(hw*0.9,0.12,L*0.28,dk,0,hullY+hh+0.07,-L*0.31)); // engine deck
 for(let i=0;i<3;i++)g.add(box(hw*0.7,0.05,0.12,0x2c2a26,0,hullY+hh+0.15,-L*0.24-i*0.22)); // grilles
 if(v.camo){for(let i=0;i<5;i++){const s=box(A.rand(0.5,1.2),0.04,A.rand(0.8,1.6),i%2?0x4f5a35:0x6b4a32,A.rand(-hw/2.6,hw/2.6),hullY+hh+0.13,A.rand(-L*0.35,L*0.35));s.rotation.y=A.rand(0,3);g.add(s)}}
 // turret
 const tu=new T.Group();tu.position.set(v.tur.x||0,hullY+hh,v.tur.z);g.add(tu);
 const t=v.tur;let tbody;
 if(v.casemate){tbody=box(t.w,t.h,t.l,col,0,t.h/2,0);tu.add(tbody);const fr=box(t.w,t.h*0.7,0.3,col,0,t.h*0.5,t.l/2);fr.rotation.x=-0.5;tu.add(fr)}
 else if(t.cast){tbody=cyl(t.w/2,t.w/2*1.05,t.h,8,col);tbody.position.y=t.h/2;tbody.scale.z=t.l/t.w;tu.add(tbody);tu.add(box(t.w*0.4,0.3,0.6,col,0,t.h+0.12,-0.25))}
 else{tbody=box(t.w,t.h,t.l,col,0,t.h/2,0);tu.add(tbody);tu.add(cyl(0.38,0.4,0.32,7,dk).translateY(t.h+0.15).translateZ(-t.l*0.25))}
 if(t.skirts)for(const s of[-1,1])tu.add(box(0.06,t.h*0.9,t.l*0.95,dk,s*(t.w/2+0.22),t.h*0.45,-0.05));
 if(v.camo){for(let i=0;i<3;i++){const s=box(0.6,0.04,0.7,i%2?0x4f5a35:0x6b4a32,A.rand(-t.w/3,t.w/3),t.h+0.03,A.rand(-t.l/3,t.l/3));tu.add(s)}}
 // US star / German cross decals
 const isUS=v.team==='US';
 if(!v.casemate)for(const s of[-1,1]){const dec=box(0.02,0.45,0.45,isUS?0xe9e6d8:0x1e1e1c,s*(t.w/2+0.01)*(t.cast?1.0:1),t.h*0.5,0);dec.rotation.x=isUS?0:Math.PI/4;tu.add(dec)}
 // gun
 const gp=new T.Group();gp.position.set(0,t.h*0.5,v.casemate?t.l/2+0.1:t.l/2);tu.add(gp);
 const r=Math.max(0.05,v.cal/1000*1.1);const brl=cyl(r,r*1.15,v.gunL,6,dk);brl.rotation.x=Math.PI/2;brl.position.z=v.gunL/2;gp.add(brl);
 gp.add(box(Math.min(t.w*0.5,0.8),0.45,0.35,col,0,0,0.05)); // mantlet
 if(v.brake){const b=cyl(r*2.1,r*2.1,0.35,6,0x2b2a26);b.rotation.x=Math.PI/2;b.position.z=v.gunL;gp.add(b)}
 const muzzle=new T.Object3D();muzzle.position.z=v.gunL+0.2;gp.add(muzzle);
 return {g,tu,gp,muzzle,hullTop:hullY+hh}}
// ---------- hit zones in tank-local space (x right, y up, z forward) ----------
function zonesFor(v){const d=v.dim,L=d.L,W=d.W,H=d.H,tw=d.tw,hh=H-0.75,isW=!!v.wheels;const hw=isW?W-0.2:W-2*tw+0.25;
 return {hull:{x:0,y:0.55+hh/2,z:-L*0.02,hx:hw/2,hy:hh/2,hz:L*0.45},
  trL:{x:-(W/2-tw/2),y:0.47,z:0,hx:tw/2+(isW?0.1:0),hy:0.5,hz:L*0.48},trR:{x:(W/2-tw/2),y:0.47,z:0,hx:tw/2+(isW?0.1:0),hy:0.5,hz:L*0.48},
  tur:{x:0,y:0.55+hh+v.tur.h/2,z:-(v.tur.back||0)/2,hx:v.tur.w/2,hy:v.tur.h/2,hz:(v.tur.l+(v.tur.back||0))/2},engZ:-L/2+L*0.3,turY:0.55+hh,turZ:v.tur.z,
  spo:v.pct?{x:0,y:(0.97+0.55+hh)/2,z:-L*0.01,hx:W/2,hy:(0.55+hh-0.97)/2,hz:L*0.47}:null}} // spo: the hull over the tracks, so shells no longer pass through it (Vietnam tanks)
// ---------- Tank ----------
let tid=0;
A.Tank=function(key,team,isPlayer,x,z,yaw){
 const v=window.VEH[key];this.id=++tid;this.key=key;this.v=v;this.team=team;this.isPlayer=!!isPlayer;
 this.pos=new T.Vector3(x,A.H(x,z),z);this.yaw=yaw;this.speed=0;this.tur=0;this.pitch=0;this.aimYaw=yaw;this.aimPitch=0;
 this.hp={...v.hp};this.alive=true;this.immobile=false;this.turretOut=false;this.reloadT=0;this.ammo='AP';
 this.apLeft=v.apShells;this.heLeft=v.heShells||v.munitions||30;this.mag=v.mag||0;this.burstT=0;this.mgT=0;this.mgHeat=0;
 this.Z=zonesFor(v);this.r=Math.max(v.dim.L,v.dim.W)*0.42;this.maxV=v.speed/3.6;this.throttle=0;this.steer=0;this.fire=false;this.mg=false;
 this.repairT=0;this.repairCd=0;this.fixWait=0;this.smokeLeft=2;this.milsMode=false;this.mils=v.spaTable?A.RSTATS.start({v,key}):0;this.deadT=0;this.lastHitBy=null;this.pitchH=0;this.rollH=0;this.bot=isPlayer?null:{};this.holes=0;this.marks=[];this.engineFire=false;this.fireT=0;this.fireSpread=false;this.extCharges=window.PH.extinguishers;this.extCd=0;
 this.turnRate=({Recon:50,Light:44,Medium:34,Heavy:26,SPA:30})[v.cls]*D2R*(v.turnK||1);
 if(!A.HEADLESS){const m=A.buildTank(key,v);this.mesh=m.g;this.tu=m.tu;this.gp=m.gp;this.muzzle=m.muzzle;if(A.shadows)this.mesh.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});A.scene.add(this.mesh);
  // team marker so friend and foe read at a glance
  if(team===A.playerTeam&&!isPlayer){const mk=new T.Mesh(A.markGeo||(A.markGeo=new T.OctahedronGeometry(0.38,0).scale(0.55,1,0.55)),A.mat(0x3d8bff,{basic:1}));mk.position.y=v.dim.H+v.tur.h+1.6;this.mesh.add(mk);this.marker=mk}}
 this.sync()};
const TP=A.Tank.prototype;
TP.forward=function(){return new T.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw))};
TP.sync=function(){if(!this.mesh)return;this.mesh.position.copy(this.pos);this.mesh.rotation.set(0,0,0);this.mesh.rotateY(this.yaw);this.mesh.rotateX(-this.pitchH);this.mesh.rotateZ(this.rollH);
 this.tu.rotation.y=this.tur;this.gp.rotation.x=-this.pitch;if(this.marker)this.marker.visible=!this.isPlayer&&this.alive};
TP.muzzleWorld=function(){ // position and direction of the bore, analytic (works headless)
 const v=this.v,Z=this.Z;const ty=this.yaw+this.tur;const pitch=this.pitch+this.pitchH;
 const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw);const tz=Z.turZ;
 const tx=(v.apc||v.tur.gy)&&v.tur.x||0; // APC cupola sits off the centreline (M113: right front)
 const base=new T.Vector3(this.pos.x+sy*tz+cy*tx,this.pos.y+Z.turY+(v.tur.gy||v.tur.h*0.5),this.pos.z+cy*tz-sy*tx);if(v.tur.gx){base.x+=Math.cos(ty)*v.tur.gx;base.z-=Math.sin(ty)*v.tur.gx}
 const dir=new T.Vector3(Math.sin(ty)*Math.cos(pitch),Math.sin(pitch),Math.cos(ty)*Math.cos(pitch));
 const off=(v.casemate?v.tur.l/2+0.1:v.tur.l/2)+v.gunL+0.2;return {p:base.clone().addScaledVector(dir,off),d:dir}};
TP.fireSmoke=function(){if(!this.alive||this.smokeLeft<=0)return false;this.smokeLeft--;const f=this.forward();const d=22;const x=this.pos.x+Math.sin(this.yaw+this.tur)*d,z=this.pos.z+Math.cos(this.yaw+this.tur)*d;
 A.addSmoke(x,z,11,30);if(window.SFX)SFX.heBurst({x,y:this.pos.y,z},0.35);return true};
TP.damaged=function(){const H=this.v.hp;return this.immobile||this.turretOut||this.hp.engine<H.engine||this.hp.track<H.track||this.hp.turret<H.turret||this.hp.hull<H.hull*window.PH.repairHullCap};
// who repairs by the computer's rule: not you, not a friend's tank (t.net, net.js)
const aiFix=t=>!t.isPlayer&&!t.net;
// shot at: every shell, rocket or flame that strikes, bounces too; MG only where it really hurts. Stops a computer tank's repair (what is mended stays, no 40 s wait after it)
A.shotAt=function(t){t.fixWait=window.PH.botRepairWait;if(t.repairT>0&&aiFix(t))t.repairT=0};
TP.startRepair=function(){if(this.fixWait>0&&aiFix(this))return false;if(!this.alive||this.repairT>0||this.repairCd>0||!this.damaged())return false;this.repairT=window.PH.repairTime;this.speed=0;return true};
TP.classLetter=function(){return CLS_LETTER[this.v.cls]||CLS_LETTER[window.PH.spaClass]};
TP.canFireMain=function(){if(!this.alive||this.reloadT>0)return false;if(this.v.flame)return this.heLeft>0&&!this.turretOut;if(this.v.cls==='SPA'&&Math.abs(this.speed)>2.2)return false;
 if(this.ammo==='AP'&&this.apLeft<=0)return false;if(this.ammo==='HE'&&this.heLeft<=0)return false;return true};
TP.fireMain=function(){if(!this.canFireMain())return false;const v=this.v;if(v.flame)return A.flameFire(this);const m=this.muzzleWorld();let speed=A.RSTATS.mv(this,this.ammo);
 let d=m.d;
 if(this.milsMode&&v.spaTable){ // SPA indirect: gun elevation = mils above the hull; shell speed chosen so flat-ground range matches the hub table exactly
  const R=A.clamp(A.RSTATS.range(this,this.mils),40,1400),th=this.mils*2*Math.PI/6400;speed=Math.sqrt(9.81*R/Math.sin(2*th))}
 A.spawnShell(this,m.p,d.clone().multiplyScalar(speed),this.ammo,v.cal);
 if(this.ammo==='AP')this.apLeft--;else this.heLeft--;
 if(v.mag){this.mag--;if(this.mag<=0){this.mag=v.mag;this.reloadT=v.reload}else this.reloadT=1/v.rof}else this.reloadT=v.reload;
 const fc=Math.min(v.cal,150);A.gunFlash(this.isPlayer?null:d,()=>A.burst('muzzle',m.p.x,m.p.y,m.p.z,fc/60));if(A.onMuzzle)A.onMuzzle(m.p,fc);if(window.SFX)SFX.cannon(m.p,fc,Math.max(v.mv,240),this.isPlayer);
 this.recoil=0.3;if(this.isPlayer){A.engage(this);A.shake=Math.max(A.shake||0,fc/250);if(window.SFX)SFX.own('fly',speed);if(A.onPlayerFire)A.onPlayerFire()}return true};
TP.fireMG=function(dt){if(this.turretOut&&this.v.pct)return;this.mgT-=dt;if(!this.alive||this.mgT>0)return;this.mgT=this.v.mgRof||0.11;const m=this.muzzleWorld();
 const d=m.d.clone(),k=this.v.mgSpread||1;d.x+=A.rand(-0.006,0.006)*k;d.y+=A.rand(-0.004,0.006)*k;d.z+=A.rand(-0.006,0.006)*k;d.normalize(); // mgSpread: APC pintle guns, looser than a coax
 const p=m.p.clone().addScaledVector(new T.Vector3(Math.cos(this.yaw+this.tur),0,-Math.sin(this.yaw+this.tur)),0.35);
 const sh=A.spawnShell(this,p,d.multiplyScalar(820),'MG',8);if(this.v.hmg&&sh)sh.hmg=this.v.hmg;if(window.SFX&&(this.isPlayer||Math.random()<0.8))SFX.mg(p,this.isPlayer,this.isPlayer,this.v.hmg?'hmg':this.team==='GER'&&A.era!=='vn'&&A.axis!=='JPN'?'mg34':'mmg');if(this.isPlayer&&window.SFX)SFX.casing(p)};
// ---------- engine fires: a penetration (mostly on the engine) can set the engine bay alight ----------
// burning drains engine and hull HP, slows the tank; after PH.fireSpreadT s it spreads (faster drain, cook-off risk). extinguish() puts it out (limited charges).
TP.startFire=function(by){if(!this.alive||this.engineFire)return false;this.engineFire=true;this.fireT=0;this.fireBy=by||this.lastHitBy;
 if(!this.isPlayer){const r=window.PH.botExtinguish||[3,8];this.botExtT=A.rand(r[0],r[1])}A.stats&&(A.stats.fires=(A.stats.fires||0)+1);
 if(A.onEngineFire)A.onEngineFire(this);return true};
TP.canExtinguish=function(){return this.alive&&this.engineFire&&this.extCharges>0&&this.extCd<=0};
TP.extinguish=function(){if(!this.canExtinguish())return false;this.extCharges--;this.extCd=window.PH.extinguishCd;this.endFire('out');A.stats&&(A.stats.ext=(A.stats.ext||0)+1);return true};
TP.endFire=function(why){if(!this.engineFire)return;this.engineFire=false;this.fireSpread=false;this.fireWhy=why;const ft=this.fireT;this.fireT=0;
 if(!A.HEADLESS&&why==='out'){const p=this.enginePt();for(let i=0;i<6;i++)A.fx('smoke',p.x+A.rand(-0.6,0.6),p.y+0.3,p.z+A.rand(-0.6,0.6),A.rand(-.4,.4),A.rand(1,2.2),A.rand(-.4,.4),2.2,0.9,0.9)} // extinguisher cloud
 if(A.onFireOut)A.onFireOut(this,why,ft)};
TP.enginePt=function(){const L=this.v.dim.L,w=toWorld(this.pos.x,this.pos.z,this.yaw,0,-L*0.36);return {x:w[0],y:this.pos.y+this.Z.turY+0.1,z:w[1]}};
TP.updateFire=function(dt){if(!this.engineFire)return;const PH=window.PH;this.fireT+=dt;this.extCd=Math.max(0,this.extCd-dt);
 if(!this.isPlayer&&this.extCharges>0&&this.fireT>=(this.botExtT||5)&&this.extinguish())return;
 if(!this.fireSpread&&this.fireT>=PH.fireSpreadT){this.fireSpread=true;if(A.onFireSpread)A.onFireSpread(this)}
 const k=this.fireSpread?PH.fireSpreadMult:1;const H=this.hp;
 const fk=this.v.fireK||1;H.engine=Math.max(0,H.engine-PH.fireEngineDrain*k*fk*dt);H.hull=Math.max(0,H.hull-PH.fireHullDrain*k*fk*dt);if(H.engine<=0)this.immobile=true;
 if(!A.HEADLESS){const p=this.enginePt(),L=this.v.dim.L,hw=this.v.dim.W*0.3;const c=Math.cos(this.yaw),s=Math.sin(this.yaw);
  const n=dt*(this.fireSpread?30:16);for(let i=0;i<3;i++)if(Math.random()<n/3){const lx=A.rand(-hw,hw),lz=A.rand(-L*0.12,L*0.12);
   A.fx('fire',p.x+lx*c+lz*s,p.y+A.rand(0,0.25),p.z-lx*s+lz*c,A.rand(-.3,.3),A.rand(1.6,3.2)*(this.fireSpread?1.3:1),A.rand(-.3,.3),A.rand(0.35,0.6),this.fireSpread?0.7:0.45,1.0)}
  if(Math.random()<dt*(this.fireSpread?5:3))A.fx('dark',p.x,p.y+0.8,p.z,A.rand(-.3,.3),A.rand(1.8,3),A.rand(-.3,.3),this.fireSpread?3.5:2.6,0.8,0.95)}
 if(H.hull<=0){A.kill(this,this.fireBy);return}
 if(this.fireSpread&&Math.random()<dt*PH.fireCookoffRate&&!this.v.casemate){this._forceCook=true;H.hull=0;A.kill(this,this.fireBy)}};
// ---------- movement ----------
const tmpS=[];
// ---------- driving: the hull as it is drawn, a turned rectangle (half width, half length). this.r stays for spawns and the AI's distances ----------
const HULLX={churchill3:[1.85,4.1],churchill7:[1.85,4.1],avre:[1.85,4.1],firefly:[1.31,3.2],centurion:[1.75,3.95]}; // drawn bigger than dim says
if(window.TANKHD)for(const k in HULLX)if(window.TANKHD[k])delete HULLX[k]; // the new models' sizes are true
const hullOf=t=>t._hull&&t._hull.v===t.v?t._hull:(t._hull={v:t.v,w:HULLX[t.key]?HULLX[t.key][0]:t.v.dim.W/2+0.04,l:HULLX[t.key]?HULLX[t.key][1]:t.v.dim.L/2+0.08});
// is a spot (dx,dz from the tank's middle) within m of the hull? s,c = sin and cos of its heading
const inHull=(h,s,c,dx,dz,m)=>{const x=Math.max(0,Math.abs(dx*c-dz*s)-h.w),z=Math.max(0,Math.abs(dx*s+dz*c)-h.l);return x*x+z*z<=m*m};
// two hulls: the shortest way for the first (middle at dx,dz from the second) out of the second, or null
const _hp=[0,0];function hullPush(a,ya,b,yb,dx,dz){let best=1e9;const sa=Math.sin(ya),ca=Math.cos(ya),sb=Math.sin(yb),cb=Math.cos(yb),C=Math.abs(sa*sb+ca*cb),S=Math.abs(sa*cb-ca*sb);
 for(let i=0;i<4;i++){const x=i===0?sa:i===1?ca:i===2?sb:cb,z=i===0?ca:i===1?-sa:i===2?cb:-sb;
  const R=i===0?a.l+b.l*C+b.w*S:i===1?a.w+b.w*C+b.l*S:i===2?b.l+a.l*C+a.w*S:b.w+a.w*C+a.l*S,d=dx*x+dz*z,o=R-Math.abs(d);
  if(o<=0)return null;if(o<best-1e-4){best=o;const k=d<0?-o:o;_hp[0]=x*k;_hp[1]=z*k}}return _hp}
A.hull={of:hullOf,push:hullPush,has:inHull};
// the part of an aim error to close this frame: hull motion (ff) is cancelled at once, the rest eases in over ~40 ms
function glide(err,ff,dt){return ff+(err-ff)*(1-Math.exp(-dt/0.04))}
TP.update=function(dt){
 if(!this.alive){this.deadT+=dt;if(this.brew&&!this.brew.done)return; // cookoff.js draws this one
  const wk=this.deadT<20?1:Math.max(0.25,1-(this.deadT-20)/40);if(Math.random()<dt*2.5*wk)A.fx('dark',this.pos.x+A.rand(-0.8,0.8),this.pos.y+2,this.pos.z+A.rand(-0.8,0.8),A.rand(-.3,.3),A.rand(2,3.2),A.rand(-.3,.3),4,0.6,0.85);
  if(this.deadT<6&&Math.random()<dt*8)A.fx('fire',this.pos.x,this.pos.y+1.6,this.pos.z,A.rand(-1,1),A.rand(1,3),A.rand(-1,1),0.6,1,1);return}
 const v=this.v;if(v.flame)this.flOver=this.reloadT>0?Math.max(0,dt-this.reloadT):0;this.reloadT=Math.max(0,this.reloadT-dt);if(this.recoil)this.recoil=Math.max(0,this.recoil-dt);this.repairCd=Math.max(0,this.repairCd-dt);this.fixWait=Math.max(0,(this.fixWait||0)-dt);
 if(this.repairT>0){ // repairing: crew out with tools; the tank is held in place until it's done (one press always finishes)
  this.throttle=0;this.steer=0;this.speed*=Math.max(0,1-dt*4);
  {this.repairT-=dt;const H=v.hp,k=dt/window.PH.repairTime;for(const z of['engine','track','turret'])this.hp[z]=Math.min(H[z],this.hp[z]+H[z]*k*1.2);
   this.hp.hull=Math.min(Math.max(this.hp.hull,H.hull*window.PH.repairHullCap),this.hp.hull+H.hull*k*0.5);if(this.hp.hull>H.hull*window.PH.repairHullCap&&this.hp.hull<H.hull)this.hp.hull=Math.max(this.hp.hull,0);
   if(!aiFix(this)){if(this.hp.engine>0&&this.hp.track>0)this.immobile=false;if(this.hp.turret>0)this.turretOut=false}if(window.SFX&&this.isPlayer&&this.repairT>1)SFX.reload('fix');
   if(this.repairT<=0){this.repairT=0;this.repairCd=window.PH.repairCd;if(this.hp.engine>0&&this.hp.track>0)this.immobile=false;if(this.hp.turret>0)this.turretOut=false;if(this.isPlayer&&A.onRepair)A.onRepair('done')}}}
 this.extCd=Math.max(0,this.extCd-(this.engineFire?0:dt));if(this.engineFire){this.updateFire(dt);if(!this.alive)return} // repairs don't put fires out
 // turret traverse toward aim (degrees/s placeholder by class), gun elevation
 if(!this.turretOut||v.pct){let want=this.aimYaw-this.yaw-this.tur;want=Math.atan2(Math.sin(want),Math.cos(want));const step=v.trav*D2R*dt*(this.turretOut?window.PH.vn.turretOutTrav:1);
  if(this.isPlayer){want=glide(want,this._hy===undefined?0:Math.atan2(Math.sin(this._hy-this.yaw),Math.cos(this._hy-this.yaw)),dt);this._hy=this.yaw} // same top speed, but it glides onto the aim point
  this.tur+=A.clamp(want,-step,step);
  if(v.casemate){this.tur=A.clamp(this.tur,-(v.swing||10)*D2R,(v.swing||10)*D2R)}}
 const EL=v.elev||[-8,20,14],maxP=(this.milsMode&&v.spaTable)||v.lob?45*D2R:EL[1]*D2R;/* lob: the AVRE's Petard is lobbed */let wantP=this.milsMode&&v.spaTable?this.mils*2*Math.PI/6400:this.aimPitch-this.pitchH;
 wantP=A.clamp(wantP,EL[0]*D2R,maxP);let dP=wantP-this.pitch;const ff=this._hp===undefined?0:this._hp-this.pitchH,eS=EL[2]*D2R*dt;this._hp=this.pitchH;if(this.isPlayer)dP=glide(dP,ff,dt);
 this.pitch=A.clamp(this.pitch+ff+A.clamp(dP-ff,-eS,eS),EL[0]*D2R,maxP); // the hub's gun speed limits aiming; the hull rocking over bumps is cancelled on top, so the aim stays smooth
 // drive
 let maxV=A.RSTATS.top(this,this.maxV);const marsh=A.isMarsh(this.pos.x,this.pos.z);const wade=A.wading(this.pos.x,this.pos.z);if(wade)maxV*=0.55;else if(marsh)maxV*=0.45;if(v.pct&&this.hp.track<=0)maxV*=window.PH.vn.firstGear;if(this.engineFire)maxV*=window.PH.fireSpeedMult;
 if(this.immobile||this.repairT>0){this.throttle=0;this.steer=0}
 const target=this.throttle>0?maxV*this.throttle:this.throttle<0?-Math.min(maxV,this.maxV)*A.RSTATS.back(this)*(-this.throttle):0;
 const acc=this.throttle===0||!v.pull?(this.throttle===0?3.5:2.2)*(v.cls==='Heavy'?0.7:1):A.RSTATS.acc(this);this.speed+=A.clamp(target-this.speed,-acc*dt*1.6,acc*dt);
 // slope: uphill slows
 const f=this.forward();const ahead=A.HV(this.pos.x+f.x*2,this.pos.z+f.z*2)-A.HV(this.pos.x-f.x*2,this.pos.z-f.z*2);this.speed-=ahead*0.35*dt*Math.sign(this.speed||1);
 const turnK=1-Math.min(0.5,Math.abs(this.speed)/(this.maxV*2.2));this.yaw+=this.steer*this.turnRate*dt*turnK*(this.speed<-0.3?-1:1);
 let nx=this.pos.x+f.x*this.speed*dt,nz=this.pos.z+f.z*this.speed*dt;
 // structures
 A.solidsNear(nx,nz,this.r+12,tmpS);
 // the hull is three circles in a row, each as wide as the tank, so it can park right against a wall
 const hw=v.dim.W*0.5,he=Math.max(0,v.dim.L*0.49-hw);
 let nose=0;for(const o of tmpS){let push=null,pk=0;for(const k of[he,0,-he]){const q=A.circleBox(nx+f.x*k,nz+f.z*k,hw,this.pos.y,o);if(q&&(!push||q[0]*q[0]+q[1]*q[1]>push[0]*push[0]+push[1]*push[1])){push=q;pk=k}}if(!push)continue;
  if(o.kind==='wall'&&Math.abs(this.speed)>1.6){A.damageSolid(o,9999,o.x,o.y,o.z);this.speed*=0.75;continue}
  const pl=Math.hypot(push[0],push[1])||1;nx+=push[0];nz+=push[1];if(pk)nose+=(push[0]*f.z-push[1]*f.x)/pk;this.speed*=1-0.4*((push[0]*f.x+push[1]*f.z)/pl)**2} // scraping along a wall slows it less than driving into one
 if(nose&&this.throttle)this.yaw+=A.clamp(nose,-0.4*dt,0.4*dt);
 const HB=hullOf(this); // trees, bushes, tanks and men meet the hull itself
 // trees and bushes
 for(const i of A.vegNear(A.tb,nx,nz)){const t=A.trees[i];if(t.down&&(t.low||!t.cut))continue;const dx=t.x-nx,dz=t.z-nz;if(inHull(HB,f.x,f.z,dx,dz,0.3)){if(t.down)A.crushStump(i);else if(Math.abs(this.speed)>0.8){A.knockTree(i,f.x*Math.sign(this.speed),f.z*Math.sign(this.speed),true);this.speed*=0.8}else{nx=this.pos.x;nz=this.pos.z}}}
 if(Math.abs(this.speed)>0.3)for(const i of A.vegNear(A.bb,nx,nz)){const b=A.bushes[i];if(b.flat)continue;const dx=b.x-nx,dz=b.z-nz;if(inHull(HB,f.x,f.z,dx,dz,0.4)){A.flattenBush(i);this.speed*=0.97}}
 // other tanks
 for(const o of A.tanks){if(o===this)continue;const dx=nx-o.pos.x,dz=nz-o.pos.z,d=Math.hypot(dx,dz);if(d>14||d<0.01)continue;
  if(!o.v||!o.v.dim||o.foot||o.fly){const m=this.r+o.r;if(d<m){const k=(m-d)/d*0.5;nx+=dx*k;nz+=dz*k;this.speed*=0.9}continue}
  const q=hullPush(HB,this.yaw,hullOf(o),o.yaw,dx,dz);if(!q)continue;const pl=Math.hypot(q[0],q[1])||1,k=o.alive?0.5:1; // two live tanks each give way by half, a wreck doesn't
  nx+=q[0]*k;nz+=q[1]*k;this.speed*=1-0.4*((q[0]*f.x+q[1]*f.z)/pl)**2} // sliding along its side costs no speed, driving into it does
 // infantry under the tracks
 for(const s of A.inf){if(!s.alive||s.ride)continue;const dx=s.x-nx,dz=s.z-nz;if(!this.isPlayer&&!this.net&&s.team===this.team){const e=Math.hypot(dx,dz)||0.1,w=this.r*0.9+0.6;if(e<w&&Math.abs(this.speed)>0.5){const c=dx*f.z-dz*f.x>=0?1:-1;A.walk(s,s.x+f.z*c*5*dt,s.z-f.x*c*5*dt)}continue} // our own men jump clear of a computer tank
  if(inHull(HB,f.x,f.z,dx,dz,0)&&Math.abs(this.speed)>1){A.killInf(s,this,'run over');if(A.wound)A.wound(s,'crush',s,null)}}
 if(this.isPlayer&&Math.abs(this.speed)>1)for(const c of A.civ){if(!c.alive)continue;const dx=c.x-nx,dz=c.z-nz;if(inHull(HB,f.x,f.z,dx,dz,0))A.civKill(c,'crush',c,null,this)}
 if(Math.abs(this.speed)>1)for(const c of A.crew){if(!c.alive||c.st==='out'||c.st==='jump')continue;const dx=c.x-nx,dz=c.z-nz;if(inHull(HB,f.x,f.z,dx,dz,0)){A.killCrew(c);if(A.wound)A.wound(c,'crush',c,null)}}
 const lim=A.HALF-6+(this.ride&&this.ride.ent?900:0);nx=A.clamp(nx,-lim,lim);nz=A.clamp(nz,-lim,lim);
 this.pos.x=nx;this.pos.z=nz;
 const L=v.dim.L*0.45,Wd=v.dim.W*0.45,cy=Math.cos(this.yaw),sy=Math.sin(this.yaw);
 const hf=A.HV(nx+sy*L,nz+cy*L),hb=A.HV(nx-sy*L,nz-cy*L),hl=A.HV(nx-cy*Wd,nz+sy*Wd),hr=A.HV(nx+cy*Wd,nz-sy*Wd);
 this.pos.y=(hf+hb+hl+hr)/4;const h0=this.pitchH;this.pitchH+=(Math.atan2(hf-hb,2*L)-this.pitchH)*Math.min(1,dt*6);if(A.nearHole&&A.nearHole(nx,nz)){this.pitch=A.clamp(this.pitch-(this.pitchH-h0),EL[0]*D2R,maxP);this._hp=this.pitchH} /* the gun keeps its aim over a shell hole */this.rollH+=(Math.atan2(hl-hr,2*Wd)-this.rollH)*Math.min(1,dt*6);
 trackStep(this);
 {const as=Math.abs(this.speed);if(as>1&&!A.HEADLESS){const dry=!wade&&!A.winter&&!marsh&&!(A.weather&&A.weather.wet);const rate=dry?(as>3?as*0.6:as*0.4):as*0.3;
  if(wade){if(Math.random()<dt*(6+as*2.5)){const sd=Math.random()<0.5?-1:1,k=A.rand(-0.5,0.5)*v.dim.L,o=sd*v.dim.W*0.55;A.fx('splash',this.pos.x+f.x*k+o*cy,this.pos.y+0.85,this.pos.z+f.z*k-o*sy,sd*cy*A.rand(0.5,1.8)+f.x*as*0.3,A.rand(0.8,1.8+as*0.25),-sd*sy*A.rand(0.5,1.8)+f.z*as*0.3,0.7,A.rand(0.12,0.3),0.7,5)}}
  else if(Math.random()<dt*rate){const sd=Math.random()<0.5?-1:1,off=v.dim.W/2-v.dim.tw/2,bk=v.dim.L*0.5*Math.sign(this.speed||1);const bx=this.pos.x-f.x*bk+sd*off*cy,bz=this.pos.z-f.z*bk-sd*off*sy;const big=dry&&as>3;
   A.fx('dust',bx,this.pos.y+0.35,bz,A.rand(-.3,.3)-f.x*as*0.08,A.rand(0.3,0.8),A.rand(-.3,.3)-f.z*as*0.08,big?2.4:1.4,big?1.0:0.7,big?1.6:0.8)}}}
 if(this.mg)this.fireMG(dt);
 this.sync()};
// ---------- track marks: two dark strips behind moving tanks (pooled instanced quads on the terrain), fading after ~40 s ----------
const TRK={mesh:null,scene:undefined,cap:0,born:null,w:null,head:0,fadeT:0};
const _tm=new T.Matrix4(),_tn=new T.Vector3(),_tf=new T.Vector3(),_tr=new T.Vector3(),_tc=new T.Color(),_tz=new T.Matrix4().makeScale(0,0,0);
A.trackLife=40;
function trkInit(){const cap=A.trackCap||(A.craterCap<=30?300:A.craterCap<=45?600:900);if(TRK.born&&TRK.scene===A.scene&&TRK.cap===cap)return;
 if(TRK.mesh){if(TRK.mesh.parent)TRK.mesh.parent.remove(TRK.mesh);TRK.mesh.dispose&&TRK.mesh.dispose();TRK.mesh=null}
 TRK.cap=cap;TRK.born=new Float32Array(cap).fill(-1e9);TRK.w=new Float32Array(cap);TRK.head=0;TRK.scene=A.scene;
 if(!A.HEADLESS&&A.scene){const g=TRK.geo||(TRK.geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const mt=TRK.mat||(TRK.mat=new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
  const im=new T.InstancedMesh(g,mt,cap);im.frustumCulled=false;im.renderOrder=1;for(let i=0;i<cap;i++)im.setMatrixAt(i,_tz);im.setColorAt(0,_tc.set(0x333333));im.instanceColor.needsUpdate=true;A.scene.add(im);TRK.mesh=im}}
A.tracksOff=(x,z,r)=>{if(!TRK.mesh||!TRK.born)return;const a=TRK.mesh.instanceMatrix.array;for(let i=0;i<TRK.cap;i++){const o=i*16;if(Math.hypot(a[o+12]-x,a[o+14]-z)<r+0.6){for(let q=0;q<16;q++)a[o+q]=0;TRK.born[i]=-1e9}}TRK.mesh.instanceMatrix.needsUpdate=true};
A.resetTracks=function(){TRK.scene=undefined;TRK.born=null;for(const t of A.tanks)t._tk=null};
A.trackCount=()=>{if(!TRK.born)return 0;let n=0;for(let i=0;i<TRK.cap;i++)if(A.time-TRK.born[i]<A.trackLife)n++;return n};
A.trackInfo=()=>({cap:TRK.cap,mesh:!!TRK.mesh});
function trackStep(t){const ls=t._tk;if(!ls){t._tk={x:t.pos.x,z:t.pos.z};return}const dx=t.pos.x-ls.x,dz=t.pos.z-ls.z,d=Math.hypot(dx,dz);if(d<1.3)return;
 ls.x=t.pos.x;ls.z=t.pos.z;if(d>6)return; // respawn or teleport
 const mx=t.pos.x-dx/2,mz=t.pos.z-dz/2;if(A.isWater(mx,mz)||A.onBridge(mx,mz))return;trkInit();
 const v=t.v,off=v.dim.W/2-v.dim.tw/2,w=v.wheels?0.34:v.dim.tw*0.92,hd=Math.atan2(dx,dz),ch=Math.cos(hd),sh=Math.sin(hd),len=d+0.2;
 const mud=A.isMarsh(mx,mz),ice=A.isIce&&A.isIce(mx,mz);const col=A.winter?(ice?0x7c7f80:mud?0x3a3028:0x4d4239):mud?0x1f1910:0x3b3224; // ruts: dark in mud, grey-brown in snow
 for(const side of[-1,1]){const px=mx+side*off*ch,pz=mz-side*off*sh;_tn.copy(A.normalAt(px,pz));_tf.set(sh,0,ch);_tr.crossVectors(_tn,_tf).normalize();_tf.crossVectors(_tr,_tn).normalize();
  const i=TRK.head;TRK.head=(i+1)%TRK.cap;TRK.born[i]=A.time;TRK.w[i]=w;
  if(TRK.mesh){_tr.multiplyScalar(w);_tf.multiplyScalar(len);_tm.makeBasis(_tr,_tn,_tf);_tm.setPosition(px,A.H(px,pz)+0.07,pz);TRK.mesh.setMatrixAt(i,_tm);
   _tc.setHex(col);const j=0.92+Math.random()*0.12;_tc.multiplyScalar(j);TRK.mesh.setColorAt(i,_tc)}}
 if(TRK.mesh){TRK.mesh.instanceMatrix.needsUpdate=true;TRK.mesh.instanceColor.needsUpdate=true}}
A.updateTracks=function(dt){if(!TRK.born||!TRK.mesh)return;TRK.fadeT-=dt;if(TRK.fadeT>0)return;TRK.fadeT=0.5;const L=A.trackLife,F=10,a=TRK.mesh.instanceMatrix.array;let ch=false;
 for(let i=0;i<TRK.cap;i++){const age=A.time-TRK.born[i];if(age<L-F||age>L+1.5)continue;const k=Math.max(0,(L-age)/F);const o=i*16;const cl=Math.hypot(a[o],a[o+1],a[o+2]);
  if(k<=0){for(let q=0;q<16;q++)a[o+q]=0}else if(cl>1e-6){const f=TRK.w[i]*k/cl;a[o]*=f;a[o+1]*=f;a[o+2]*=f}ch=true}
 if(ch)TRK.mesh.instanceMatrix.needsUpdate=true};
// ---------- shells ----------
A.spawnShell=function(owner,p,vel,type,cal){const s={owner,p:p.clone(),v:vel.clone(),type,cal,t:0,skips:0,rico:false,alive:true,trail:0,org:p.clone(),o0:p.clone()};if(type!=='MG'&&owner&&owner.v&&owner.v.demo&&!s.rider)s.demo=1;/* AVRE demolition charge: bursts on whatever it hits */if(owner&&owner.Z&&owner.pos&&type!=='ROCKET'){const o=owner.pos,dx=p.x-o.x,dz=p.z-o.z,l=Math.hypot(dx,dz);if(l>0.5&&l<14&&Math.abs(p.y-o.y)<8){const w=A.wallHit(o.x,p.y,o.z,p.x,p.y,p.z);if(w>=0){const k=Math.max(0,w-0.05)/l;s.p.set(o.x+dx*k,p.y,o.z+dz*k);s.org=s.p.clone();s.v.set(dx/l,0,dz/l).multiplyScalar(vel.length())}}}A.shells.push(s);return s};
const _n=new T.Vector3(),_d=new T.Vector3(),tmp2=[];
// The model decides whether and where a shot meets the tank (A.tankMesh, hitshape.js); the boxes say which armour zone and which face that is
function tankRay(t,px,py,pz,dx,dy,dz,maxT){if(A.REAL&&A.REAL.on)return A.REAL.ray(t,px,py,pz,dx,dy,dz,maxT);const ax=t.pos.x-px,ay=t.pos.y+1-py,az=t.pos.z-pz,k=ax*dx+ay*dy+az*dz,rr=t.v.dim.L*0.75+2;if(k<-rr||k>maxT+rr||ax*ax+ay*ay+az*az-k*k>rr*rr)return null;
 const m=A.tankMesh?A.tankMesh(t,px,py,pz,dx,dy,dz,maxT):undefined;if(m===undefined)return tankBoxes(t,px,py,pz,dx,dy,dz,maxT);if(m===null)return null;
 const B=9,x=px+dx*(m.t-B),y=py+dy*(m.t-B),z=pz+dz*(m.t-B),b=tankBoxes(t,x,y,z,dx,dy,dz,B*2,m.part)||tankBoxes(t,x,y,z,dx,dy,dz,B*2);if(b){b.t=m.t;return b}
 // a fender, a bag or a spare wheel outside every box: the zone it hangs on, the side it was hit from
 const c=Math.cos(t.yaw),s=Math.sin(t.yaw),X=px+dx*m.t-t.pos.x,Z=pz+dz*m.t-t.pos.z,lp=new T.Vector3(X*c-Z*s,py+dy*m.t-t.pos.y,X*s+Z*c),ld=new T.Vector3(dx*c-dz*s,dy,dx*s+dz*c),n=Math.abs(ld.x)>Math.abs(ld.z)?new T.Vector3(-Math.sign(ld.x),0,0):new T.Vector3(0,0,-Math.sign(ld.z)||1);
 return {t:m.t,zone:m.part!=='hull'?'turret':Math.abs(lp.x)>t.Z.hull.hx-0.1&&lp.y<1?'track':'hull',n,lp,ld,turYaw:0}}
function tankBoxes(t,px,py,pz,dx,dy,dz,maxT,part){ // test segment vs a tank's zones; returns {t,zone,face,normalLocal,dirLocal}
 const cx=t.pos.x-px,cy=t.pos.y+1-py,cz=t.pos.z-pz;const proj=cx*dx+cy*dy+cz*dz;const rr=t.v.dim.L*0.75+2;
 if(proj<-rr||proj>maxT+rr)return null;const qx=cx-dx*proj,qy=cy-dy*proj,qz=cz-dz*proj;if(qx*qx+qy*qy+qz*qz>rr*rr)return null;
 const c=Math.cos(t.yaw),s=Math.sin(t.yaw);const Z=t.Z;
 const lx=(px-t.pos.x)*c-(pz-t.pos.z)*s,lz=(px-t.pos.x)*s+(pz-t.pos.z)*c,ly=py-t.pos.y;
 const ldx=dx*c-dz*s,ldz=dx*s+dz*c,ldy=dy;let best=null;
 const test=(b,name,ox,oz,oyaw)=>{const o={x:b.x+(ox||0)+(oyaw?b.z*Math.sin(oyaw):0),y:b.y,z:(oyaw?b.z*Math.cos(oyaw):b.z)+(oz||0),hx:b.hx,hy:b.hy,hz:b.hz,c:Math.cos(oyaw||0),s:Math.sin(oyaw||0)};
  const n=new T.Vector3();const tt=A.rayBox(lx,ly,lz,ldx,ldy,ldz,o,maxT,n);if(tt>=0&&(!best||tt<best.t)){
   // normal back to tank frame if the box itself is yawed (turret)
   if(oyaw){const nx=n.x*Math.cos(oyaw)+n.z*Math.sin(oyaw),nz=-n.x*Math.sin(oyaw)+n.z*Math.cos(oyaw);n.x=nx;n.z=nz}
   best={t:tt,zone:name,n,lp:new T.Vector3(lx+ldx*tt,ly+ldy*tt,lz+ldz*tt),ld:new T.Vector3(ldx,ldy,ldz),turYaw:oyaw||0}}};
 if(!part||part==='hull'){test(Z.hull,'hull');if(Z.spo)test(Z.spo,'hull');test(Z.trL,'track');test(Z.trR,'track')}
 if(!part||part!=='hull')test(Z.tur,'turret',0,Z.turZ,t.tur);
 if(best&&best.zone==='turret'){best.lp.y+=0}
 const tb=Z.tur;if(best&&best.zone==='turret'){} // turret box y is relative to hull top
 return best}
// turret zone sits on the hull top: shift its y
const _zfix=function(t){};
function faceOf(hit){ // which hull face (or turret face, in turret frame) was struck
 let n=hit.n.clone();if(hit.zone==='turret'&&hit.turYaw){const c=Math.cos(-hit.turYaw),s=Math.sin(-hit.turYaw);const x=n.x*c+n.z*s,z=-n.x*s+n.z*c;n.x=x;n.z=z}
 if(n.y>0.5)return 1; // top deck: treat like the side row (placeholder)
 if(n.z>0.5)return 0;if(n.z<-0.5)return 3;return n.x>0?2:1}
A.tankRay=tankRay;A.faceOf=faceOf;
// which classes get through here. The Panther's turret cheeks, either side of its mantlet, give way to medium guns too
A.penFor=function(t,hit,face){const p=t.v.pen[face];if(t.key!=='panther'||hit.zone!=='turret'||face!==0||hit.n.y>0.5)return p;
 const a=hit.turYaw,x=hit.lp.x*Math.cos(a)-(hit.lp.z-t.Z.turZ)*Math.sin(a);hit.cheek=Math.abs(x)>0.62;return hit.cheek?'MH':p};
A.updateShells=function(dt){
 for(let i=A.shells.length-1;i>=0;i--){const s=A.shells[i];if(!s.alive){if(s.snd){s.snd.end(0);s.snd=null}A.shells.splice(i,1);continue}
  const mgq=s.type==='MG'&&!s.flew,q0=mgq?s.p.clone():null;let rem=dt;while(rem>0&&s.alive){const h=Math.min(rem,0.02);rem-=h;stepShell(s,h)}
  if(A.camPos&&window.SFX&&!(s.owner&&s.owner.isPlayer)&&!s.flew&&s.alive){const c=A.camPos; // rounds going past your ear
   if(mgq){const dx=s.p.x-q0.x,dy=s.p.y-q0.y,dz=s.p.z-q0.z,k=((c.x-q0.x)*dx+(c.y-q0.y)*dy+(c.z-q0.z)*dz)/(dx*dx+dy*dy+dz*dz||1);
    if(k<=1){s.flew=true;if(k>=0){const p={x:q0.x+dx*k,y:q0.y+dy*k,z:q0.z+dz*k},m=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(m<14)SFX.whiz(p,m,s.v&&s.v.length?s.v.length():undefined)}}}
   else if(!s.rico){const v=s.v,tc=((c.x-s.p.x)*v.x+(c.y-s.p.y)*v.y+(c.z-s.p.z)*v.z)/(v.lengthSq()||1); // time to its closest pass
    if(tc<=0)s.flew=true;else if(tc<0.42){s.flew=true;const p={x:s.p.x+v.x*tc,y:s.p.y+v.y*tc,z:s.p.z+v.z*tc},m=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(m<35)SFX.flyby(s,tc,m,p)}}}
  s.t+=dt;if(s.t>9||Math.abs(s.p.x)>800||Math.abs(s.p.z)>800||s.p.y<-50)s.alive=false;
  if(s.snd&&(!s.alive||s.rico)){s.snd.end(A.camPos?s.p.distanceTo(A.camPos):0);s.snd=null}
 }if(window.SFX&&SFX.moveShells)SFX.moveShells()} // the glowing bolts are drawn by tracers.js
// a tank shell fells the tree; solid shot flies on, high explosive bursts on it. With friends every machine flies the same shell and fells the same tree
function fell(s,i){s.felled=i;A.knockTree(i,_d.x,_d.z);return s.type==='AP'&&!s.demo}
function stepShell(s,h){
 const p0=s.p.clone();s.v.y-=9.81*h;s.v.multiplyScalar(1-(s.type==='MG'?0.12:0.02)*h);const p1=p0.clone().addScaledVector(s.v,h);
 const seg=p1.clone().sub(p0);const len=seg.length();if(len<1e-6)return;_d.copy(seg).divideScalar(len);
 let best=null;
 // tanks
 for(const t of A.tanks){if((t===s.owner||t===s.from)&&s.t<0.3)continue;const hit=tankRay(t,p0.x,p0.y,p0.z,_d.x,_d.y,_d.z,len);if(hit&&(!best||hit.t<best.t)){best={kind:'tank',t:hit.t,tank:t,hit}}}
 if(s.type==='MG'&&A.tankMesh)for(const t of A.tanks){if((t===s.owner||t===s.from)&&s.t<0.3)continue;const x=t.pos.x-p0.x,z=t.pos.z-p0.z,k=x*_d.x+z*_d.z;if(k<-9||k>len+9||x*x+z*z-k*k>90)continue;const b=A.tankMesh(t,p0.x,p0.y,p0.z,_d.x,_d.y,_d.z,best?best.t:len,true);if(b)best={kind:'solid',t:b.t,o:A.PROP,n:new T.Vector3(0,1,0),tree:-1}} // a gun barrel stops bullets, a shell passes it
 // structures
 A.solidsNear((p0.x+p1.x)/2,(p0.z+p1.z)/2,len/2+6,tmp2);
 for(const o of tmp2){const tt=A.rayBox(p0.x,p0.y,p0.z,_d.x,_d.y,_d.z,o,len,_n);if(tt>=0&&(!best||tt<best.t))best={kind:'solid',t:tt,o,n:_n.clone()}}
 if(A.softHit){const q=A.softHit(p0.x,p0.y,p0.z,_d.x,_d.y,_d.z,best?best.t:len,_n,false);if(q&&!(q.o.kind==='tree'&&s.felled===q.o.i))best={kind:'solid',t:q.t,o:q.o,n:_n.clone(),tree:q.o.kind==='tree'?q.o.i:-1}} // trunks, boats, tents: hitshape.js
 // infantry (MG and HE direct)
 const own=s.owner===A.player&&!!A.gait&&!!A.gait.seen;if(s.type!=='AP'||true)for(const q of A.inf){if(!q.alive||q===s.rider)continue;if(s.bul){if(!(q.prop||q.dd&&q.dd.boat&&q.team===s.owner.team)){const h=A.manHit(own?A.gait.seen(q):q,p0,_d,len);if(h&&(!best||h.t<best.t))best={kind:'inf',t:h.t,q,z:h.z}}continue} // the player's rifle: measured on head, body and legs, your own side too (Kevin, Dec 31)
  const w=own?A.gait.seen(q):q,cx=w.x-p0.x,cy=w.y+0.9-p0.y,cz=w.z-p0.z;const pr=cx*_d.x+cy*_d.y+cz*_d.z;if(pr<0||pr>len)continue;
  const ex=cx-_d.x*pr,ey=cy-_d.y*pr,ez=cz-_d.z*pr;if(ex*ex+ey*ey*0.3+ez*ez<0.45*0.45&&(!best||pr<best.t))best={kind:'inf',t:pr,q}}
 if(A.civ.length&&s.owner&&(s.owner.isPlayer||s.owner.net)&&!s.rider)for(const q of A.civ){if(!q.alive)continue;const pr=civRay(q,p0,len);if(pr>=0&&(!best||pr<best.t))best={kind:'civ',t:pr,q}} // villagers (Vietnam)
 // crew bailing out, and commanders out of the hatch (enemy fire only)
 {const m=A.footMe&&A.footMe();if(m&&s.owner&&s.owner!==m&&(s.bul||s.owner.team!==m.team)){const h=A.manHit(m,p0,_d,len);if(h&&(!best||h.t<best.t))best={kind:'me',t:h.t,me:m,z:h.z}}} // the player on foot
 if(A.jeepShot&&A.jeeps.length){const h=A.jeepShot(p0,_d,len,s);if(h&&(!best||h.t<best.t))best=h}
 if(A.ENTRY&&A.ENTRY.cars.length){const h=A.ENTRY.shot(p0,_d,len,s);if(h&&(!best||h.t<best.t))best=h}
 for(const q of A.crew){if(!q.alive)continue;const pr=nearPt(p0,q.x,q.y+0.9,q.z,len,0.5,0.3);if(pr>=0&&(!best||pr<best.t))best={kind:'crew',t:pr,q}}
 for(const t of A.tanks){const c=t.isPlayer?A.hatchHead:t.cdrHead;if(!c||t.cdrDead||!t.alive||(s.owner&&s.owner.team===t.team)||A.inSpawn(t))continue;const pr=nearPt(p0,c.x,c.y-0.25,c.z,len,0.38,0.6);if(pr>=0&&(!best||pr<best.t))best={kind:'cdr',t:pr,tank:t}}
 for(const t of A.tanks){if(t.key!=='m48'||t.slDead||!t.alive||(s.owner&&s.owner.team===t.team)||A.inSpawn(t)||!A.lampAt||!A.lampAt(t,_lp))continue;const pr=nearPt(p0,_lp.x,_lp.y,_lp.z,len,0.4,1);if(pr>=0&&(!best||pr<best.t))best={kind:'lamp',t:pr,tank:t}} // searchlight
 // terrain: sample along the segment
 const n=Math.max(1,Math.ceil(len/1.5));for(let k=1;k<=n;k++){let tt=len*k/n;const x=p0.x+_d.x*tt,y=p0.y+_d.y*tt,z=p0.z+_d.z*tt;
  const gh=A.isWater(x,z)&&!A.onBridge(x,z)?A.H(x,z)+0.8:A.H(x,z);if(y<gh){if(!A.isWater(x,z)){let a=len*(k-1)/n;for(let i=0;i<5;i++){const m=(a+tt)/2;if(p0.y+_d.y*m<A.H(p0.x+_d.x*m,p0.z+_d.z*m))tt=m;else a=m}}if(!best||tt<best.t)best={kind:'ground',t:tt,water:A.isWater(x,z)};break}}
 {const q=A.holeRay?A.holeRay(p0.x,p0.y,p0.z,_d.x,_d.y,_d.z,len):-1;if(q>=0&&(!best||q<best.t))best={kind:'ground',t:q,water:false}}
 if(A.bodyHit&&s.type!=='HE'){const b=A.bodyHit(p0,_d,len);if(b&&(!best||b.t<best.t)&&b.q!==s.through){A.wound(b.q,s.type,p0.clone().addScaledVector(_d,b.t),_d);if(s.type==='MG'){s.alive=false;return}s.through=b.q}}
 if(!best){s.p.copy(p1);return}
 const hp=p0.clone().addScaledVector(_d,best.t);if(s.type==='ROCKET')return A.rocketAt(s,best,hp);if(A.trace)A.trace(s,hp);
 if(best.kind==='tank'){hitTank(s,best.tank,best.hit,hp);if(s.demo&&!s._boom){s.alive=false;explode(s,hp)}}
 else if(best.kind==='solid'){if(best.tree>=0&&s.type!=='MG'&&fell(s,best.tree)){s.p.copy(hp).addScaledVector(_d,0.6);return}hitSolid(s,best.o,hp,best.n)}
 else if(best.kind==='jeep'){A.burst('spark',hp.x,hp.y,hp.z);if(window.SFX)SFX.ping(hp);if(s.type==='MG'){A.jeepHurt(best.j,s.hmg?9:3,s.owner);s.alive=false}else{A.jeepHurt(best.j,400,s.owner);s.p.copy(hp);if(s.type==='HE'||s.demo)explode(s,hp);else s.p.addScaledVector(_d,2)}}
 else if(best.kind==='lorry'){A.burst('spark',hp.x,hp.y,hp.z);if(window.SFX)SFX.ping(hp);if(s.type==='MG'){A.ENTRY.hurt(best.j,s.bul?1.5:3,s.owner);s.alive=false}else{A.ENTRY.hurt(best.j,400,s.owner);s.p.copy(hp);if(s.type==='HE'||s.demo)explode(s,hp);else s.p.addScaledVector(_d,2)}}
 else if(best.kind==='me'){A.footHurt(best.me,s,best.z,hp,_d);if(s.type==='MG')s.alive=false;else{s.p.copy(hp);if(s.type==='HE'||s.demo)explode(s,hp);else s.p.addScaledVector(_d,0.5)}}
 else if(best.kind==='inf'&&s.bul){s.alive=false;A.bulletMan(s,best.q,best.z,hp,_d)}
 else if(best.kind==='inf'||best.kind==='crew'){const q=best.q;if(best.kind==='inf')A.killInf(q,s.rider?null:s.owner,s.type==='MG'?'MG':'shell');else{A.killCrew(q);if(s.bul)s.owner.mark(q.team===s.owner.team?1:2)}if(s.type==='MG')A.hsGun=s.bul?{gun:s.bul,z:hp.y-q.y>1.5?0:1}:s.hmg?'fifty':'tank';if(A.wound)A.wound(q,s.type,hp,_d,0);A.hsGun=null;
  if(s.type==='MG')s.alive=false;else{s.p.copy(hp);if(s.type==='HE'||s.demo)explode(s,hp);else{s.p.addScaledVector(_d,0.5);s.through=q;if(window.SFX&&s.owner&&s.owner.isPlayer)SFX.hitTick(1,99)}}} // solid shot goes straight on through a man
 else if(best.kind==='civ'){A.civKill(best.q,s.type==='MG'?'MG':s.type==='HE'?'HE':'AP',hp,_d,s.owner);if(s.bul&&s.owner.mark)s.owner.mark(1);if(s.type==='MG')s.alive=false;else{s.p.copy(hp);if(s.type==='HE'||s.demo)explode(s,hp);else s.p.addScaledVector(_d,0.5)}}
 else if(best.kind==='lamp'){A.lampHit(best.tank,hp,s.owner);if(s.type==='MG')s.alive=false;else{s.p.copy(hp);if(s.type==='HE'||s.demo)explode(s,hp)}} // solid shot goes on into the turret
 else if(best.kind==='cdr'){A.cdrHit(best.tank,s,hp,_d.clone());if(s.type==='MG')s.alive=false;else{s.p.copy(hp);if(s.type==='HE'||s.demo)explode(s,hp);else s.p.addScaledVector(_d,0.5)}}
 else hitGround(s,hp,best.water)}
// where the segment p0 + _d passes a point within r (height counts ky as much), or -1
const _lp=new T.Vector3();
// a villager's head, body and legs in the pose civPose draws: upright, bent over at work, or crouched low
const CIVP={walk:[0.82,0.05],flee:[0.82,0.3],work:[0.78,1.05],cower:[0.4,0.65]};
function capRay(p0,len,ax,ay,az,bx,by,bz,r){const ux=bx-ax,uy=by-ay,uz=bz-az,wx=p0.x-ax,wy=p0.y-ay,wz=p0.z-az,b=_d.x*ux+_d.y*uy+_d.z*uz,c=ux*ux+uy*uy+uz*uz,e=_d.x*wx+_d.y*wy+_d.z*wz,f=ux*wx+uy*wy+uz*wz,D=c-b*b;
 let s=D>1e-6?Math.min(1,Math.max(0,(f-b*e)/D)):0;const t=Math.min(len,Math.max(0,s*b-e));s=c>0?Math.min(1,Math.max(0,(f+b*t)/c)):0;const x=wx+_d.x*t-ux*s,y=wy+_d.y*t-uy*s,z=wz+_d.z*t-uz*s;return x*x+y*y+z*z<r*r?t:-1}
function civRay(q,p0,len){const dx=q.x-p0.x,dz=q.z-p0.z,a=dx*_d.x+dz*_d.z;if(a<-3||a>len+3)return -1;const[h,l]=CIVP[q.st]||CIVP.walk,s=Math.sin(l),c=Math.cos(l),fx=Math.sin(q.yaw)*s,fz=Math.cos(q.yaw)*s,y=q.y+h,at=k=>[q.x+fx*k,y+c*k,q.z+fz*k];
 let b=-1;for(const t of[capRay(p0,len,...at(0.68),...at(0.98),0.21),capRay(p0,len,...at(0.05),...at(0.5),0.3),h<0.6?capRay(p0,len,q.x,y,q.z,q.x+Math.sin(q.yaw)*0.75,q.y+0.3,q.z+Math.cos(q.yaw)*0.75,0.26):capRay(p0,len,q.x,q.y+0.1,q.z,q.x,y,q.z,0.24)])if(t>=0&&(b<0||t<b))b=t;return b}
function nearPt(p0,x,y,z,len,r,ky){const cx=x-p0.x,cy=y-p0.y,cz=z-p0.z,pr=cx*_d.x+cy*_d.y+cz*_d.z;if(pr<0||pr>len)return -1;const ex=cx-_d.x*pr,ey=cy-_d.y*pr,ez=cz-_d.z*pr;return ex*ex+ey*ey*ky+ez*ez<r*r?pr:-1}
function hitGround(s,hp,water){
 const n=A.normalAt(hp.x,hp.z);const sp=s.v.length();const dir=s.v.clone().divideScalar(sp);const graze=Math.asin(A.clamp(-dir.dot(n),-1,1))/D2R;
 if(water&&s.flame){s.alive=false;return}
 if(water){A.fx('smoke',hp.x,hp.y,hp.z,0,4,0,1.2,1.5,2);s.alive=false;if(s.type==='HE'||s.demo)A.burst('he',hp.x,hp.y,hp.z,0.6);return}
 if(s.type==='MG'){if(graze<14&&Math.random()<0.45){reflect(s,n,0.45,0.25);s.p.copy(hp).addScaledVector(n,0.2);return}A.burst('puff',hp.x,hp.y,hp.z);s.alive=false;return}
 if(s.type==='AP'&&graze<window.PH.skipDeg&&s.skips<2&&sp>150){ // Fury-style skip: bounces back up and flies off
  reflect(s,n,0.55,0.12);s.skips++;s.p.copy(hp).addScaledVector(n,0.3);if(A.sparkFan)A.sparkFan(hp,s.v,12);A.burst('divot',hp.x,hp.y,hp.z);A.crater(hp.x,hp.z,0.9);if(window.SFX){SFX.ricochet(hp,s.cal>=75,s,s.owner&&s.owner.isPlayer);if(s.owner&&s.owner.isPlayer)SFX.own('miss',hp)}return}
 s.alive=false;
 if(s.type==='HE'||s.demo)explode(s,hp);else{A.burst('divot',hp.x,hp.y,hp.z);A.crater(hp.x,hp.z,s.cal>80?1.4:1.0);if(window.SFX){SFX.divot(hp);if(s.owner&&s.owner.isPlayer&&!s.rico)SFX.own('miss',hp)}}}
function reflect(s,n,keep,spread){const d=s.v.dot(n);s.v.addScaledVector(n,-2*d);s.v.multiplyScalar(keep);s.v.x+=A.rand(-1,1)*spread*s.v.length();s.v.y+=Math.abs(A.rand(0,1))*spread*s.v.length()*0.5;s.v.z+=A.rand(-1,1)*spread*s.v.length();s.rico=true}
// a high-explosive shell from a tank's gun; rockets, helicopters, the AC-130, satchels and phosphorus keep their own blast
const tankHE=s=>{const o=s.owner;return !!(o&&o.v&&!o.foot&&!o.fly&&!s.rkt&&!s.ac&&!s.wpShell&&(s.type==='HE'||s.demo))};
// earth and dust kicked up all the way out to where the splinters reach
function splinters(p,r){const c=A.camPos;if(A.HEADLESS||c&&Math.hypot(c.x-p.x,c.z-p.z)>450)return;const n=A.sel&&A.sel.q==='low'?8:18,k=Math.min(2.2,r/17),F=A.fireFx,x=p.x,y=p.y,z=p.z;
 for(let i=0;i<n*1.6;i++){const a=Math.random()*6.283,o=A.rand(1,7)*k;A.fx('dirt',x,y+0.3,z,Math.sin(a)*o,A.rand(7,17)*Math.sqrt(k),Math.cos(a)*o,1.8,A.rand(0.12,0.34),0,14)}
 if(F&&F.count()<F.cap*0.8){for(let i=0;i<n*0.7;i++)F.smoke(x+A.rand(-1,1)*k,y+0.5,z+A.rand(-1,1)*k,A.rand(-1.6,1.6)*k,A.rand(1.5,9)*k,A.rand(-1.6,1.6)*k,A.rand(1.6,3.2),1.1*k,A.rand(3.4,5.2)*k,0.6,A.rand(0.1,0.24));for(let i=0;i<n*0.4;i++)F.fire(x,y+0.6,z,A.rand(-7,7)*k,A.rand(1,7)*k,A.rand(-7,7)*k,A.rand(0.25,0.5),1.1*k,2.6*k,0.9)}

 for(let i=0;i<n;i++){const a=(i+Math.random())*6.283/n,d=r*(0.3+0.7*Math.random()),X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d,Y=A.H(X,Z);if(Math.abs(Y-y)>5||A.isWater(X,Z))continue;if(F&&F.count()<F.cap*0.8)F.smoke(X,Y+0.2,Z,Math.sin(a)*1.5,1.1,Math.cos(a)*1.5,1.2,0.35,1.5,0.4,0.4);A.fx('dirt',X,Y,Z,Math.sin(a)*2,A.rand(3,6),Math.cos(a)*2,0.9,0.16,0,16)}}
function explode(s,hp){if(s.flame){s.alive=false;A.flameHit(s,hp);return}const vx=s.v?s.v.x:0,vz=s.v?s.v.z:0,reach=q=>A.blastOpen(hp,q.x,q.y,q.z,vx,vz); // HE burst: infantry, structures, recon vehicles only
 const own=s.owner,big=s.cal>=100;const E=window.PH.he,R0=s.demo?9:window.PH.heRadius(s.cal),tk=tankHE(s),sure=tk?s.demo?E.demo:E.sure(s.cal):0,far=Math.min(E.farMax,sure*E.far),R=tk?sure/1.6:R0;s.alive=false;s._boom=1;const RK=s.wpShell?0.5:1.6; // RK: how far out it kills; a phosphorus round has a small burster and burns the rest (wp.js). demo: the Petard's charge, a 9 m blast (PH)
 if(!tk)A.burst('he',hp.x,hp.y,hp.z,big?2.2:s.cal>=70?1.2:0.7);if(window.SFX)SFX.heBurst(hp,big?2:tk?s.cal/60:s.cal/80);if(s.type==='HE')if(window.SFX&&own.isPlayer)SFX.own('he',hp);
 A.crater(hp.x,hp.z,(big?4.2:s.cal>=70?2.4:1.4)*(tk?1.25:1));if(A.dig&&(s.demo||big&&s.type==='HE'&&!s.wpShell)&&Math.abs(hp.y-A.H(hp.x,hp.z))<1.3)A.dig(hp.x,hp.z,s.demo?3.7:Math.min(3.7,2.7+(s.cal-105)*0.02)); // big ones dig a real hole (holes.js)
if(big)A.shake=Math.max(A.shake||0,0.5*Math.max(0,1-hp.distanceTo(A.camPos||hp)/120));else if(tk&&s.cal>=70)A.shake=Math.max(A.shake||0,0.3*Math.max(0,1-hp.distanceTo(A.camPos||hp)/90));
 for(const q of A.inf){if(!q.alive)continue;const dq=Math.hypot(q.x-hp.x,q.z-hp.z);if(tk){const mate=own.team===q.team,mg=q.ride&&!q.ride.pas&&q.ride.st!=='approach',r=(mate?R0:R)*(mg?window.PH.riderHeKillFrac:1.6);
  if(dq<r?mg||reach(q):!mg&&!mate&&dq<far&&!(A.NET&&A.NET.mode==='guest')&&Math.random()<(1-(1-E.edge)*(dq-sure)/(far-sure))*(q.stance===2&&q.engT>0?E.low:1)&&reach(q)){A.killInf(q,own,'HE');if(A.wound)A.wound(q,'HE',hp,null,mg?0.7:Math.min(1,dq/sure))}else if(!mg)A.crowd.duck(q,dq,far*1.5);continue}
  if(q.ride&&!q.ride.pas&&q.ride.st!=='approach'){if(dq<R*window.PH.riderHeKillFrac){A.killInf(q,own,'HE');if(A.wound)A.wound(q,'HE',hp,null,0.7)}}else if(dq<R*RK&&reach(q)){A.killInf(q,own,'HE');if(A.wound)A.wound(q,'HE',hp,null,dq/(R*RK))}else A.crowd.duck(q,dq,R*RK*2.4+3)}
 if(own&&(own.isPlayer||own.net))for(const c of A.civ)if(c.alive&&Math.hypot(c.x-hp.x,c.z-hp.z)<R0*RK&&A.blastOpen(hp,c.x,A.H(c.x,c.z),c.z,vx,vz))A.civKill(c,'HE',hp,null,own);
 for(const c of A.crew)if(c.alive&&Math.hypot(c.x-hp.x,c.z-hp.z)<(own&&c.team===own.team?R0:R)*RK&&A.blastOpen(hp,c.x,A.H(c.x,c.z),c.z,vx,vz)){A.killCrew(c);if(A.wound)A.wound(c,'HE',hp,null,Math.hypot(c.x-hp.x,c.z-hp.z)/(R*1.6))}
 if(A.footBlast)A.footBlast(hp,s.wpShell?R*0.5:R,own,vx,vz);if(A.ENTRY&&A.ENTRY.cars.length)A.ENTRY.blast(hp,s.wpShell?R*0.5:R,own,vx,vz);
 if(A.bodyBlast)A.bodyBlast(hp,R);
 if(A.apc.on&&own&&!A.range)apcSplash(hp,R,own,s.struck,s.cal<60?0.1:own.fly?0.5:1); // Vietnam APCs (no-op elsewhere)
 if(tk){A.burst('he',hp.x,hp.y,hp.z,big?1.8:s.cal>=70?1:0.7);splinters(hp,far)} // after the men: their blood would push the earth and smoke out of the full list of effects
 if(tk&&!A.range)for(const o of A.tanks){if(!o.alive||o.v.cls!=='Recon'||o.v.take||o.team===own.team||o===s.struck||A.inSpawn(o))continue;const d=Math.hypot(o.pos.x-hp.x,o.pos.z-hp.z);if(d>=sure||!A.blastOpen(hp,o.pos.x,o.pos.y,o.pos.z,vx,vz))continue;A.shotAt(o);if(o.isPlayer)A.engage(o);applyDamage(o,'hull',Math.round((A.ARC&&A.ARC.on()&&own.v.arc?own.v.arc.dmg:own.v.ap)*E.car*(1-d/sure)),own)} // splinters through an armoured car's thin plate
 for(const t of A.tanks){const c=t.isPlayer?A.hatchHead:t.cdrHead;if(c&&!t.cdrDead&&t.team!==own.team&&!A.inSpawn(t)&&hp.distanceTo(c)<R*0.5&&A.blastOpen(hp,c.x,c.y-1,c.z,vx,vz))A.cdrHit(t,s,hp,c.clone().sub(hp).normalize(),true)}
 const pl=A.player;if(pl&&pl.alive&&Math.hypot(pl.pos.x-hp.x,pl.pos.z-hp.z)<20)A.engage(pl);
 for(const q of A.inf)if(q.ride&&q.ride.pas&&q.ride.st!=='approach'&&Math.hypot(q.x-hp.x,q.z-hp.z)<R0*1.2+3)A.knockRider(q,hp,0.35); // passengers on the player's tank; MG riders stay put
 A.solidsNear(hp.x,hp.z,R+8,tmp2);for(const o of tmp2){if(o===s.hitO&&o.kind==='house')continue;if(o.kind==='rubble')continue;if(o.kind==='house'&&!A.tropical){const q=A.circleBox(hp.x,hp.z,R*0.55,o.y,o);if(q)A.damageSolid(o,own.v.ap*window.PH.heDmgVsStruct*(tk?E.house:0.16),hp.x,hp.y,hp.z,true);continue}const dx=Math.max(0,Math.abs(hp.x-o.x)-o.r);if(dx<R)A.damageSolid(o,own.v.ap*window.PH.heDmgVsStruct*(tk?E.wall:0.5),hp.x,hp.y,hp.z,true)}}
function hitSolid(s,o,hp,n){
 if(s.type==='MG'){A.burst('puff',hp.x,hp.y,hp.z);if(Math.random()<0.3&&!o.chip){}s.alive=false;return}
 s.alive=false;const own=s.owner;s.hitO=o;
 if(s.type==='HE'||s.demo){A.damageSolid(o,own.v.ap*window.PH.heDmgVsStruct,hp.x,hp.y,hp.z,true);explode(s,hp)}
 else{A.damageSolid(o,own.v.ap*window.PH.apDmgVsStruct,hp.x,hp.y,hp.z);A.burst('chip',hp.x,hp.y,hp.z);if(window.SFX)SFX.divot(hp);if(window.SFX&&own.isPlayer)SFX.own('miss',hp);}}
function hitTank(s,t,hit,hp){if(s.flame){s.alive=false;A.flameHit(s,hp,t);return}if(t.cdr)t.cdr.scare=A.time;
 const own=s.owner;
 if(s.type==='MG'){if(s.hmg&&A.REAL&&A.REAL.on){if(t.alive&&own&&own.team!==t.team&&!A.inSpawn(t))A.REAL.hit(s,t,hit,hp)}else if(s.hmg&&t.v.take&&t.alive&&own&&own.team!==t.team&&!A.inSpawn(t))hmgHit(s,t,hit,own);
  if(window.SFX)SFX.ping(hp);A.burst('ping',hp.x,hp.y,hp.z);
  if(Math.random()<0.55){const wn=localToWorldN(t,hit.n);reflect(s,wn,0.5,0.35);s.p.copy(hp).addScaledVector(wn,0.2)}else s.alive=false;return}
 if(t.isPlayer)A.engage(t); // MG riders stay on: only a penetration (below) or HE right beside them can kill them
 if(!t.alive){if(window.SFX&&own.isPlayer)SFX.own('miss',hp);s.alive=false;A.burst('spark',hp.x,hp.y,hp.z);return}
 if(A.inSpawn(t)){s.alive=false;A.burst('spark',hp.x,hp.y,hp.z);if(window.SFX)SFX.ping(hp);return} // spawn protection
 A.shotAt(t);
 if(A.REAL&&A.REAL.on){s.struck=t;A.REAL.hit(s,t,hit,hp);return}
 if(t.v.take){thinHit(s,t,hit,hp,own);return} // Vietnam light vehicles
 const face=faceOf(hit),v=t.v;const res=v.res[face]/100,arc=A.ARC&&A.ARC.on()&&v.arc?A.ARC.sum(s,t,hit,face,own):null;
 const report={shooter:own,target:t,zone:hit.zone,face:FACES[face],res:arc?arc.mm:v.res[face],dmg:0,pen:false,kind:''};if(arc){report.arc=arc;report.pct=!!v.pct}const give=(z,n)=>{const g=A.ARC.give(t,z,n,own);report.spill=g.spill;report.split=g.split};
 if(A.range)Object.assign(report,{type:s.type,shell:s,hp0:{...t.hp},at:hp.clone(),dist:Math.round(own.pos.distanceTo(hp)),base:Math.round(own.v.ap*(s.type==='HE'?window.PH.heDmgFrac:1))});
 if(s.type==='HE'){s.alive=false;s.struck=t;
  if(arc){give(arc.zone,arc.dmg);report.dmg=arc.dmg;report.zone=arc.zone;report.kind='HE hit';report.pen=true}
  else if(t.v.cls==='Recon'||s.rkt){const dmg=s.rkt?A.RKT.dmg(s,t,face):Math.round(own.v.ap*window.PH.heDmgFrac*(1-res));report.spill=applyDamage(t,hit.zone==='hull'&&hit.lp.z<t.Z.engZ?'engine':hit.zone,dmg,own)||0;report.dmg=dmg;report.kind='HE hit';report.pen=true}
  else report.kind='HE burst, no damage';
  addMark(t,hit,hp,'he',s.v);
  explode(s,hp);if(window.SFX)SFX.heBurst(hp,0.8);A.report(report);return}
 // AP: hub pen table by attacker class, plus obliquity (slope) for auto-ricochets
 let zone=arc?arc.zone:hit.zone;if(zone==='hull'&&hit.lp.z<t.Z.engZ)zone='engine';
 const letter=own.classLetter();const canPen=arc?arc.f>0||arc.flat:A.penFor(t,hit,face).indexOf(letter)>=0;
 let nrm=hit.n.clone();if(face===0&&zone!=='turret'&&zone!=='track'){const sl=(SLOPE[t.key]||0)*D2R;nrm.set(0,Math.sin(sl),Math.cos(sl))}
 const ob=Math.acos(A.clamp(-hit.ld.clone().normalize().dot(nrm),-1,1))/D2R;
 if(A.range)Object.assign(report,{ob:arc?arc.ob:Math.round(ob),cls:letter,need:A.penFor(t,hit,face),cheek:!!hit.cheek});
 const dmgBase=s.cal<=25?own.v.ap:own.v.ap;
 const VN=!!v.pct&&!arc;if(VN&&(zone==='turret'||zone==='track'))report.res=0; // no face resistance there
 // HLL Vietnam percent model (A.era==='vn' tanks); WWII path below is unchanged
 if((arc?hit.zone:zone)==='track'&&window.PH.trackNoPenCheck){s.alive=false;const dmg=arc?arc.dmg:VN?vnHit(t,'track',face,own):Math.round(dmgBase*(1-res));if(arc){report.zone=arc.zone;give(arc.zone,dmg)}else if(!VN)applyDamage(t,'track',dmg,own);A.burst('spark',hp.x,hp.y,hp.z);if(window.SFX)SFX.trackHit(hp);if(window.SFX&&own.isPlayer)SFX.own('pen',hp);addMark(t,hit,hp,'track',s.v);
  report.dmg=dmg;report.pen=true;report.kind='track hit';if(VN){report.pct=true;report.split=t.lastVN}A.report(report);return}
 const R0=window.PH.autoRicochetDeg,RB=window.PH.ricoBandDeg||0;const glance=arc?!arc.f:!(VN&&zone==='turret')&&(ob>=R0||(ob>R0-RB&&Math.random()<(ob-(R0-RB))/RB)); // Vietnam: the turret takes shells from any angle, only the hull bounces them (Kevin's video)
 if(canPen&&!glance){s.alive=false;const dmg=arc?arc.dmg:VN?vnHit(t,zone,face,own):Math.round(dmgBase*(1-res));if(arc)give(zone,dmg);else if(!VN)report.spill=applyDamage(t,zone,dmg,own)||0;
  A.burst('pen',hp.x,hp.y,hp.z);if(window.SFX)SFX.pen(hp);if(window.SFX&&own.isPlayer)SFX.own('pen',hp);addMark(t,hit,hp,'pen',s.v);if(t.rider&&Math.random()<window.PH.riderPenKill)A.killInf(t.rider,own,'shell');
  if(t.alive&&!t.engineFire&&Math.random()<(zone==='engine'?window.PH.fireChanceEngine:window.PH.fireChanceOther))t.startFire(own);report.fire=t.engineFire&&t.fireT===0;report.dmg=dmg;report.pen=true;report.kind='penetration';report.zone=zone;if(VN){if(zone==='turret')report.spill=t.lastVN.hull>0;report.pct=true;report.split=t.lastVN}A.report(report);return}
 // non-pen: sparks and a ricochet that keeps flying
 addMark(t,hit,hp,'rico',s.v);const wn=localToWorldN(t,hit.n);reflect(s,wn,0.55,0.18);s.p.copy(hp).addScaledVector(wn,0.3);s.owner=own;if(A.sparkFan)A.sparkFan(hp,s.v,26);
 A.burst("spark",hp.x,hp.y,hp.z);if(window.SFX)SFX.ricochet(hp,s.cal>=75,s,own.isPlayer);if(window.SFX&&own.isPlayer)SFX.own('ric',hp);report.kind=canPen?'ricochet (angle)':'no pen';report.zone=zone;report.ob=arc?arc.ob:Math.round(ob);A.report(report)}
function localToWorldN(t,n){const c=Math.cos(t.yaw),s=Math.sin(t.yaw);return new T.Vector3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c).normalize()}
// ---------- battle damage that stays on the tank: holes, gouges, scorch, bent fenders (tank-local, on the hull/turret/gun mesh) ----------
const MKG={};let mkRay=null;const MARK_CAP=14;
function mdisc(P,r,h,n,c,ox,oy){const g=new T.CylinderGeometry(r,r*0.94,h,n);g.rotateX(Math.PI/2);g.translate(ox||0,oy||0,h/2);const cc=new T.Color(c);const k=g.attributes.position.count;const ca=new Float32Array(k*3);for(let i=0;i<k;i++){ca[i*3]=cc.r;ca[i*3+1]=cc.g;ca[i*3+2]=cc.b}g.setAttribute('color',new T.BufferAttribute(ca,3));P.push(g)}
function markGeo(kind){if(MKG[kind])return MKG[kind];const P=[];
 if(kind==='pen'){mdisc(P,0.24,0.012,9,0x3a332c);mdisc(P,0.16,0.02,8,0x231f1b,0.02,-0.015);mdisc(P,0.095,0.03,8,0x8c8478);mdisc(P,0.07,0.04,7,0x070606)} // scorched ring, bright torn lip, black hole
 else if(kind==='rico'){cbox(P,0.5,0.1,0.016,0,0,0.008,0x4e4a43);cbox(P,0.46,0.05,0.03,0.02,0,0.015,0xd2ccbd);cbox(P,0.12,0.08,0.034,0.22,0,0.017,0x9d978a)} // gouge along the shell path, bright scraped metal
 else if(kind==='scuff'){cbox(P,0.45,0.18,0.016,0,0,0.008,0x3d3a35);cbox(P,0.36,0.06,0.026,0,0.03,0.013,0xa9a397)}
 else if(kind==='he'){mdisc(P,0.36,0.01,8,0x4a443c);mdisc(P,0.26,0.016,7,0x332e29,0.08,0.04);mdisc(P,0.17,0.022,7,0x26221e,-0.08,-0.05);
  for(let i=0;i<6;i++){const a=i*1.37+0.4,rr=0.2+0.25*((i*0.618)%1);cbox(P,0.035,0.035,0.028,Math.cos(a)*rr,Math.sin(a)*rr,0.014,0xa8a296)}} // soot patch + fragment pocks
 MKG[kind]=mergeGeos(P);return MKG[kind]}
function pushMark(t,m){t.marks.push(m);while(t.marks.length>MARK_CAP){const o=t.marks.shift();if(o.parent)o.parent.remove(o)}}
const _mo=new T.Vector3(),_mdir=new T.Vector3(),_mx=new T.Vector3(),_my=new T.Vector3(),_mz=new T.Vector3(),_mm=new T.Matrix4(),_mi=new T.Matrix4();
function addMark(t,hit,hp,kind,vel){t.holes++;if(A.HEADLESS||!t.mesh||!t.alive&&kind!=='pen')return;
 if(kind==='track')return addFender(t,hit,hp,vel);
 _mdir.copy(vel||new T.Vector3(0,0,1));if(_mdir.lengthSq()<1e-6)_mdir.set(0,0,1);_mdir.normalize();
 if(!mkRay)mkRay=new T.Raycaster();t.mesh.updateMatrixWorld(true);_mo.copy(hp).addScaledVector(_mdir,-2.5);mkRay.set(_mo,_mdir);mkRay.far=5;
 const hits=mkRay.intersectObject(t.mesh,true);let h=null;
 for(const x of hits){const o=x.object;if(!o.visible||o===t.marker||o.userData.mark||!x.face)continue;let p=o,skip=false;while(p&&p!==t.mesh){if(p.userData&&(p.userData.pool||p.userData.mark)){skip=true;break}p=p.parent}if(!skip){h=x;break}}
 let parent=t.mesh,pt,nr,dl;
 if(h){let p=h.object;while(p&&p!==t.mesh){if(p===t.gp){parent=t.gp;break}if(p===t.tu){parent=t.tu;break}p=p.parent}
  parent.updateMatrixWorld(true);_mi.copy(parent.matrixWorld).invert();pt=h.point.clone().applyMatrix4(_mi);
  nr=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(nr.dot(_mdir)>0)nr.negate();nr.transformDirection(_mi);dl=_mdir.clone().transformDirection(_mi)}
 else{ // fall back to the armour zone box the shell struck (tank frame, turret frame for the turret)
  pt=hit.lp.clone();nr=hit.n.clone();dl=hit.ld.clone().normalize();
  if(hit.zone==='turret'&&t.tu){parent=t.tu;pt.z-=t.Z.turZ;pt.y-=t.Z.turY;const c=Math.cos(-t.tur),s=Math.sin(-t.tur);for(const v of[pt,nr,dl]){const x=v.x*c+v.z*s,z=-v.x*s+v.z*c;v.x=x;v.z=z}}}
 _mz.copy(nr).normalize();_mx.copy(dl).addScaledVector(_mz,-dl.dot(_mz));if(_mx.lengthSq()<1e-4||kind!=='rico'&&kind!=='scuff'){_mx.set(Math.random()-0.5,Math.random()-0.5,Math.random()-0.5);_mx.addScaledVector(_mz,-_mx.dot(_mz));if(_mx.lengthSq()<1e-4)_mx.set(_mz.y,-_mz.x,0).add(new T.Vector3(0,_mz.z,-_mz.y))}
 _mx.normalize();_my.crossVectors(_mz,_mx);_mm.makeBasis(_mx,_my,_mz);
 const m=new T.Mesh(markGeo(kind),A.mat(0xffffff,{vc:1,clear:1}));m.userData.mark=kind;m.quaternion.setFromRotationMatrix(_mm);m.position.copy(pt).addScaledVector(_mz,0.004);
 const sc=(parent===t.gp?0.45:1)*(kind==='he'?A.rand(0.8,1.25):A.rand(0.85,1.15));m.scale.setScalar(sc);if(!t.alive)m.material=A.mat(0x2a2724);
 parent.add(m);pushMark(t,m);if(kind==='pen'&&A.hotRing)A.hotRing(m,vel)}
// track hit: a bent or torn-off fender section over the struck track (a dark bent plate; the original fender stays merged in the hull mesh)
function addFender(t,hit,hp,vel){if(!t.mesh||t.v.wheels)return;const v=t.v,d=v.dim,side=hit.lp.x>=0?1:-1;const front=hit.lp.z>=0;const key=(side>0?'R':'L')+(front?'F':'B');
 t.fenders=t.fenders||{};if(t.fenders[key]||Math.random()<0.4){return addMark(t,{...hit,zone:'hull'},hp,'scuff',vel)}
 const g=MKG.fender||(MKG.fender=new T.BoxGeometry(1,1,1));const m=new T.Mesh(g,A.mat(darker(v.col,0.62)));m.userData.mark='fender';
 const tw=d.tw+0.12,len=A.rand(0.55,0.85),zEnd=(front?1:-1)*(d.L*0.47);
 const hingeZ=zEnd-(front?1:-1)*len;const bend=A.rand(0.45,0.9)*(Math.random()<0.6?1:-0.6),twist=A.rand(-0.35,0.35);
 const piv=new T.Group();piv.position.set(side*(d.W/2-d.tw/2),1.0+A.rand(0,0.05),hingeZ);piv.rotation.set((front?-1:1)*bend,0,twist);
 m.scale.set(tw,0.035,len);m.position.set(0,0,(front?1:-1)*len/2);piv.add(m);t.mesh.add(piv);piv.userData.mark='fenderpiv';
 t.fenders[key]=1;pushMark(t,piv);
 if(!A.HEADLESS)for(let i=0;i<4;i++)A.fx('stone',hp.x,hp.y,hp.z,A.rand(-3,3),A.rand(2,5),A.rand(-3,3),1.4,0.18,0,16)}
// ---------- HLL Vietnam damage (hub Tankulator, percent of health; constants in PH.vn, see data.js) ----------
// turret: 86 to turret; on the breaking shot the leftover spills to the hull (x62/72); a broken turret passes hits to the hull.
// tracks: 75 to tracks; breaking shot spills leftover x48/50 to hull; then 40 hull per track hit. hull: ap x (1 - face reduction).
// Engine compartment hits are hull hits that also wear the engine down (four pools, Kevin's video). Tracks at 0: first gear only. Engine at 0: stopped.
// Turret at 0: slow traverse, no coax. Returns the total % dealt (for the hit report), sets t.lastVN.
function vnHit(t,zone,face,by,k,how){if(!t.alive)return 0;let P=window.PH.vn;const v=t.v,H=t.hp,o={turret:0,track:0,hull:0}; // k: a weapon weaker than a tank shell (rockets); t.dry: only a sum, nothing blows up
 const K=(k||1)*(by&&by.v&&by.v.dmgK||1); // dmgK: a light gun (PT-76) deals a fraction of the hub numbers
 const Q=v.take;if(Q){const L=how==='ROCKET'?(by&&by.fly?0.5:1):how==='HE'&&k<1?k:by&&by.v&&by.v.dmgK?P.lightK:1,side=face===0?0:face===3?2:1; // light vehicles: how = 'HE', 'ROCKET' (a helicopter's does half) or a solid shell
  const d=how==='ROCKET'?Q.rocket[side]*L:how==='HE'?Q.he*L:(100-v.res[face])*L;
  if(zone==='turret'){o.turret=Math.min(H.turret,100*L);o.hull=v.apc||how==='HE'?d:P.thinTurret*L}else if(zone==='track'){o.track=Math.min(H.track,100*L);o.hull=d*P.trackHull}else{o.hull=d;if(zone==='engine')H.engine=Math.max(0,H.engine-P.engineDmg*L)}}
 else{
 if(K!==1)P={...P,turretDmg:P.turretDmg*K,trackDmg:P.trackDmg*K,trackDeadHull:P.trackDeadHull*K,engineDmg:P.engineDmg*K};
 if(zone==='turret'){if(H.turret>0){o.turret=Math.min(H.turret,P.turretDmg);const left=P.turretDmg-o.turret;if(left>0)o.hull=left*P.turretSpill}else o.hull=P.turretDmg*P.turretDeadSpill}
 else if(zone==='track'){const d=P.trackDmg*(P.faceToTracks?(1-v.res[face]/100):1);if(H.track>0){o.track=Math.min(H.track,d);const left=d-o.track;if(left>0)o.hull=left*P.trackSpill}else o.hull=P.trackDeadHull}
 else{o.hull=v.ap*K*(1-v.res[face]/100);if(zone==='engine')H.engine=Math.max(0,H.engine-P.engineDmg)}}
 t.lastHitBy=by;H.turret=Math.max(0,H.turret-o.turret);H.track=Math.max(0,H.track-o.track);const hb=H.hull;H.hull=Math.max(0,H.hull-o.hull);o.hullDealt=hb-H.hull;t.lastVN=o;
 if(H.engine<=0)t.immobile=true;if(H.turret<=0)t.turretOut=true;
 if(H.hull<=1e-6){H.hull=0;if(t.dry)t.alive=false;else A.kill(t,by)}
 return Math.round(o.turret+o.track+o.hullDealt)}
A.vnHit=vnHit;
function applyDamage(t,zone,dmg,by){if(!t.alive)return;t.lastHitBy=by;
 const hit=z=>{t.hp[z]=Math.max(0,t.hp[z]-dmg)};let spill=0;if(zone==='turret'&&dmg>t.hp.turret){spill=dmg-t.hp.turret;t.hp.hull=Math.max(0,t.hp.hull-spill)} // what a knocked-out turret can't absorb goes into the hull
 if(zone==='engine'){hit('engine');hit('hull')}else hit(zone==='turret'?'turret':zone==='track'?'track':'hull'); // engine hits also hurt the hull (your rule)
 if(t.hp.engine<=0||t.hp.track<=0)t.immobile=true;
 if(t.hp.turret<=0){if(window.PH.turretZeroKills)t.hp.hull=0;else t.turretOut=true}
 if(t.hp.hull<=0)A.kill(t,by);return spill}
A.kill=function(t,by){if(!t.alive)return;t.alive=false;t.deadT=0;t.speed=0;const how=A.cook?A.cook.pick(t):(t._forceCook||Math.random()<window.PH.cookoffChance)&&!t.v.casemate?'toss':'',boom=()=>A.burst('kill',t.pos.x,t.pos.y,t.pos.z);if(how==='cook')A.cook.soft(boom);else boom();if(window.SFX)SFX.heBurst(t.pos,2.2);
 if(t.mesh){t.mesh.traverse(o=>{if(o.isMesh&&o!==t.marker)o.material=A.mat(0x2a2724)})}
 // ammo cook-off at random (PH chance): the turret is thrown about 15 m (50 ft) up, spins, and lands
 if(t.engineFire)t.endFire('dead');
 if(how==='toss')A.cookoff(t);else if(how==='cook')A.cook.start(t);else if(t.tu){t.tu.rotation.z=A.rand(-0.3,0.3);t.tu.position.y+=0.15}
 A.score[by&&by.team||'?']=(A.score[by&&by.team||'?']||0)+1;if(by&&by.team&&by.team!==t.team){if(by.isPlayer)A.myPoints++;else A.bank[by.team]=(A.bank[by.team]||0)+1}
 A.feed.unshift({t:A.time,txt:(by?(by.isPlayer?'You':by.v.name)+' ':'')+'destroyed '+(t.isPlayer?'you':t.v.name),team:by?by.team:''});if(A.feed.length>5)A.feed.pop();
 if(t.rider)A.knockRider(t.rider,null,0.6);if(t.pass)for(const q of t.pass.slice())A.knockRider(q,null,0.6);A.bailOut(t);
 if(A.onKill)A.onKill(t,by)};
A.dmg={FACES,SLOPE,applyDamage,addMark,explode}; // for infantry.js
A.report=function(r){if(A.onReport)A.onReport(r);if(A.range)A.rangeReport(r)};
A.inSpawn=t=>{const h=A.M.hq[t.team];return Math.hypot(t.pos.x-h[0],t.pos.z-h[1])<62};
// smoke clouds: block sight for bots, drawn as drifting grey puffs
A.smokes=[];
A.addSmoke=function(x,z,r,life,wreck){A.smokes.push({x,z,r,life,t:0,wreck:!!wreck});if(A.smokes.length>10)A.smokes.shift()};
A.updateSmokes=function(dt){for(let i=A.smokes.length-1;i>=0;i--){const s=A.smokes[i];s.t+=dt;if(s.t>s.life){A.smokes.splice(i,1);continue}
  const grow=Math.min(1,s.t/2.5);const k=s.t>s.life-6?(s.life-s.t)/6:1;if(s.wreck&&Math.random()<dt*4*k){const wz=.5;const a=Math.random()*6.283,rr=Math.sqrt(Math.random())*s.r*grow;
   A.fx('smoke',s.x+Math.sin(a)*rr,A.H(s.x,s.z)+A.rand(0.5,3),s.z+Math.cos(a)*rr,A.rand(0.3,0.9),A.rand(0.1,0.5),A.rand(-0.2,0.3),A.rand(5,8)*wz+1,(A.rand(6,9)*grow+2)*wz,0.75)}}};
A.smokeBlocks=function(a,b){for(const s of A.smokes){if(s.t<1.2||s.t>s.life-3)continue;const dx=b.x-a.x,dz=b.z-a.z,L2=dx*dx+dz*dz||1;let k=((s.x-a.x)*dx+(s.z-a.z)*dz)/L2;k=Math.max(0,Math.min(1,k));
  const px=a.x+dx*k-s.x,pz=a.z+dz*k-s.z,py=a.y+(b.y-a.y)*k-A.H(s.x,s.z);if(px*px+pz*pz<s.r*s.r*0.8&&py<(s.h||9))return true}return false};
A.flying=[];
A.cookoff=function(t){t.cooked=true;const p=t.pos;A.burst('kill',p.x,p.y+1.5,p.z);A.shake=Math.max(A.shake||0,t.isPlayer?1.2:0.4*Math.max(0,1-p.distanceTo(A.camPos||p)/200));
 if(window.SFX){SFX.heBurst(p,3.2);for(let i=1;i<9;i++)setTimeout(()=>{if(window.SFX&&A.running!==false)SFX.heBurst({x:p.x,y:p.y+1,z:p.z},A.rand(0.4,1))},i*A.rand(220,520))}
 t.cookT=7;A.addSmoke(p.x,p.z,4,18,true);if(A.chatterEvent)setTimeout(()=>A.chatterEvent('boom',p.x,p.z),900);
 if(!t.tu||A.HEADLESS)return;const tu=t.tu;tu.updateMatrixWorld();const wp=new T.Vector3(),wq=new T.Quaternion();tu.getWorldPosition(wp);tu.getWorldQuaternion(wq);
 tu.parent.remove(tu);tu.position.copy(wp);tu.quaternion.copy(wq);A.scene.add(tu);t.flyTur=tu;if(A.propAdd)A.propAdd(tu);
 const a=Math.random()*6.283,h=A.rand(1.5,4.5);A.flying.push({o:tu,v:new T.Vector3(Math.sin(a)*h,A.rand(16.5,18),Math.cos(a)*h),w:new T.Vector3(A.rand(-3,3),A.rand(-4,4),A.rand(-3,3)),t:0,bounced:false,rest:false})};
A.updateFlying=function(dt){for(const f of A.flying){if(f.rest)continue;f.t+=dt;f.v.y-=9.8*dt;f.o.position.addScaledVector(f.v,dt);f.o.rotation.x+=f.w.x*dt;f.o.rotation.y+=f.w.y*dt;f.o.rotation.z+=f.w.z*dt;
  if(f.t<1.2&&Math.random()<dt*25)A.fx('fire',f.o.position.x,f.o.position.y-0.5,f.o.position.z,0,-1,0,0.5,1,1);
  const g=A.H(f.o.position.x,f.o.position.z)+0.3;if(f.o.position.y<g&&f.v.y<0){f.o.position.y=g;
   if(!f.bounced&&f.v.y<-6){f.bounced=true;f.v.y*=-0.25;f.v.x*=0.4;f.v.z*=0.4;f.w.multiplyScalar(0.3);A.fx('dust',f.o.position.x,g,f.o.position.z,0,1,0,3,1,1);if(window.SFX)SFX.trackHit(f.o.position)}
   else{f.rest=true;f.o.rotation.x=A.rand(-0.4,0.4)+(Math.random()<0.3?Math.PI:0);f.o.rotation.z=A.rand(-0.4,0.4);A.fx('dust',f.o.position.x,g,f.o.position.z,0,1,0,3,1,1)}}}
 for(const t of A.tanks){if(t.cookT>0){t.cookT-=dt;if(Math.random()<dt*18)A.fx('fire',t.pos.x+A.rand(-0.6,0.6),t.pos.y+1.8,t.pos.z+A.rand(-0.6,0.6),A.rand(-.3,.3),A.rand(4,7),A.rand(-.3,.3),1.1,1,1)}}};
// ---------- infantry (ambient, capped) ----------
let infGeo={};
const isVN=()=>A.era==='vn';
const isUK=team=>team==='US'&&A.allies==='UK'&&A.era!=='vn'; // British side on maps with allies:'UK' (team id stays 'US')
const isSOV=team=>team==='US'&&A.allies==='SOV'&&A.era!=='vn'; // Soviet side on maps with allies:'SOV' (team id stays 'US')
const isAUS=team=>team==='US'&&A.allies==='AUS'&&A.era==='vn'; // Australian side on Vietnam maps with allies:'AUS' (team id stays 'US'; see anzac.js)
const isJPN=team=>team==='GER'&&A.axis==='JPN'&&A.era!=='vn'; // Japanese side on maps with axis:'JPN' (team id stays 'GER')
const isMAR=team=>team==='US'&&A.axis==='JPN'&&A.era!=='vn'; // and the US Marines facing it
A.axisOf=k=>{const e=A.mapEntry&&A.mapEntry(k),M=window.MAPS&&window.MAPS[k];return (e&&e.axis)||(M&&M.axis)||null};
const natKey=team=>isJPN(team)?'JPN':isMAR(team)?'MAR':isUK(team)?'UK':isSOV(team)?'SOV':isAUS(team)?'AUS':team; // geometry cache key per nation
const isDesert=()=>A.era!=='vn'&&!!(A.desert||(A.M&&A.M.biome==='desert')||(A.mapEntry&&A.mapKey&&(A.mapEntry(A.mapKey)||{}).biome==='desert')); // desert maps: Afrika Korps and khaki drill
A.isDesertMap=isDesert;A.infMesh=(t,look)=>infMesh(t,look);
function infMesh(team,look){if(A.HEADLESS)return null;const uk=isUK(team),sv=isSOV(team),ds=isDesert(),ek=(isVN()?'vn':'')+natKey(team)+(ds?'D':'');if(!infGeo[ek]){const parts=[];const vn=isVN();
  const jp=isJPN(team),mr=isMAR(team),col=jp?[0x857c50,0x7a7149,0xcfa583]:mr?[0x6f7655,0x68704f,0xd2ae8c]:vn?(isAUS(team)?[0x4f5a3c,0x4b5539,0xd2ae8c]:team==='US'?[0x5d6140,0x575a3c,0xd2ae8c]:[0x70724f,0x6a6c4a,0xd2ae8c]):sv?[0x7f7b52,0x6a6846,0xd2ae8c]:uk?(ds?[0xa48d60,0x9b855a,0xd2ae8c]:[0x7b6e4b,0x6e6243,0xd2ae8c]):ds&&team==='GER'?[0x8a7f56,0x837850,0xd2ae8c]:team==='US'?[0x8a7d55,0x5e5a3e,0xd2ae8c]:[0x66766c,0x4e5a54,0xd2ae8c];
  const add=(w,h,d,x,y,z,c)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);const cc=new T.Color(c);const n=g.attributes.position.count;const ca=new Float32Array(n*3);for(let i=0;i<n;i++){ca[i*3]=cc.r;ca[i*3+1]=cc.g;ca[i*3+2]=cc.b}g.setAttribute('color',new T.BufferAttribute(ca,3));parts.push(g)};
  // legs, torso, arms, head, team-shaped helmet, pack and rifle, so a soldier reads at range
  for(const x of[-0.12,0.12])add(0.17,0.82,0.2,x,0.41,0,col[1]);
  add(0.5,0.62,0.3,0,1.12,0,col[0]);add(0.54,0.1,0.32,0,0.86,0,0x3b3022);
  for(const x of[-0.33,0.33])add(0.14,0.58,0.16,x,1.1,0.06,col[0]);
  add(0.22,0.24,0.24,0,1.56,0,col[2]);
  if(jp){ // Imperial Japanese Army: Type 90 helmet (round dome, short flare, small star), khaki tunic, leather belt and pouches, wrapped leggings, a blanket roll
   add(0.35,0.13,0.37,0,1.73,0,0x6d6845);add(0.42,0.035,0.44,0,1.665,0,0x67623f);add(0.24,0.06,0.26,0,1.82,0,0x6d6845);add(0.05,0.05,0.02,0,1.74,0.19,0xb79a45);
   add(0.52,0.07,0.33,0,0.9,0,0x5b4128);for(const x of[-0.13,0.13]){add(0.13,0.1,0.08,x,0.92,0.18,0x5b4128);add(0.18,0.36,0.21,x*0.93,0.24,0,0x6a623f)}add(0.34,0.24,0.16,0,1.24,-0.23,0x7b6f48);add(0.42,0.1,0.14,0,1.42,-0.22,0x8d835a)}
  else if(mr){ // US Marine: M1 helmet with the spotted cloth cover, sage-green herringbone twill, canvas pack and leggings
   add(0.36,0.15,0.38,0,1.73,0,0x76744c);add(0.42,0.04,0.44,0,1.66,0,0x6b6c46);for(const q of[[-0.1,0.12,0x4d5a37],[0.09,0.05,0x5c4b32],[-0.03,-0.1,0x4d5a37],[0.12,-0.12,0x8b8558]])add(0.1,0.02,0.09,q[0],1.81,q[1],q[2]);
   for(const x of[-0.13,0.13]){add(0.05,0.48,0.02,x,1.16,0.16,0x8a8560);add(0.13,0.12,0.07,x,0.95,0.18,0x857f5b);add(0.18,0.32,0.21,x*0.93,0.22,0,0x9a9169)}add(0.36,0.42,0.17,0,1.18,-0.24,0x7e7a56);add(0.38,0.1,0.13,0,1.42,-0.25,0x8a8560)}
  else if(vn&&isAUS(team)){ // Australian digger (anzac.js): slouch hat (left brim turned up) or floppy jungle hat, jungle greens, '56 pattern webbing, L1A1 SLR
   {const hc=0x5a5e3b;add(0.5,0.025,0.52,0,1.66,0,hc);add(0.3,0.13,0.32,0,1.73,0,hc);add(0.31,0.03,0.33,0,1.7,0,0x3a3024);add(0.025,0.16,0.26,-0.25,1.73,0,hc)} // brim, crown, puggaree band, brim turned up on the left
   for(const x of[-0.13,0.13]){add(0.06,0.5,0.02,x,1.16,0.16,0x55593a);add(0.13,0.15,0.07,x,0.98,0.18,0x50543a)} // webbing braces, basic pouches
   add(0.3,0.26,0.14,0,1.0,-0.23,0x4f5338);add(0.1,0.16,0.1,0.22,0.96,-0.14,0x4a4e36); // bum pack, water bottle
   add(0.05,0.08,0.34,0.26,1.12,0.0,0x4a3220);add(0.05,0.09,0.42,0.26,1.13,0.36,0x1d1d1c);add(0.04,0.05,0.26,0.26,1.15,0.68,0x1d1d1c);add(0.04,0.14,0.07,0.26,1.03,0.36,0x1d1d1c)} // SLR: wooden butt, receiver, barrel, 20-rd magazine
  else if(vn&&team==='US'){ // Vietnam GI: M1 helmet with a cloth cover and band, olive flak vest over OG-107 fatigues, butt pack, M16
   add(0.36,0.16,0.38,0,1.73,0,0x66673f);add(0.42,0.04,0.44,0,1.66,0,0x5c5d39);add(0.37,0.03,0.39,0,1.7,0,0x2f2f25);add(0.12,0.08,0.03,0.08,1.72,0.19,0xd8d4c4); // cover, rim, band, a card in the band
   add(0.56,0.46,0.36,0,1.16,0,0x4a4f34);for(const x of[-0.13,0.13])add(0.05,0.36,0.02,x,1.16,0.185,0x3d412b); // flak vest, front closures
   add(0.3,0.2,0.14,0,0.98,-0.24,0x55593a);add(0.08,0.14,0.08,-0.24,0.92,0.06,0x3e4130); // butt pack, ammo pouch
   add(0.05,0.08,0.82,0.26,1.12,0.26,0x1d1d1c);add(0.05,0.07,0.2,0.26,1.2,0.2,0x1d1d1c);add(0.04,0.12,0.06,0.26,1.03,0.3,0x1d1d1c)} // M16, carry handle, magazine
  else if(vn){ // NVA: pith helmet (sun helmet), khaki-green uniform, chest rig, small pack, AK
   add(0.52,0.03,0.54,0,1.65,0,0x7a7a4e);add(0.36,0.11,0.38,0,1.71,0,0x7a7a4e);add(0.26,0.07,0.28,0,1.79,0,0x76764b);add(0.1,0.08,0.03,0,1.72,0.19,0xb23a2c); // brim, crown, dome top, badge
   add(0.42,0.2,0.06,0,1.16,0.17,0x6a5c3c);for(const x of[-0.12,0,0.12])add(0.1,0.14,0.04,x,1.13,0.21,0x5e5236); // chest rig with mag pouches
   add(0.3,0.3,0.14,0,1.2,-0.23,0x5a5c3e);
   add(0.05,0.07,0.36,0.26,1.12,0.02,0x6a4426);add(0.05,0.08,0.38,0.26,1.13,0.38,0x232321);add(0.04,0.05,0.3,0.26,1.15,0.7,0x232321);add(0.04,0.16,0.07,0.26,1.03,0.42,0x2a2a28)} // AK: stock, receiver, barrel, curved mag
  else if(uk){ // British Tommy: Brodie 'tin hat' (wide flat brim) with netting, khaki battledress (khaki drill in the desert), '37 webbing: braces, basic pouches, small pack
   {const hc=ds?0x8a7d55:0x565a3c,hc2=ds?0x817449:0x4f5336;add(0.56,0.025,0.58,0,1.67,0,hc);add(0.3,0.1,0.32,0,1.72,0,hc);add(0.2,0.04,0.22,0,1.78,0,hc2)}for(const q of[-0.1,0.1])add(0.58,0.012,0.02,0,1.735,q,0x3d3f2c); // brim, crown, netting
   for(const x of[-0.13,0.13]){add(0.06,0.5,0.02,x,1.16,0.16,0x9a9070);add(0.06,0.5,0.02,x,1.16,-0.16,0x9a9070);add(0.14,0.16,0.07,x,1.2,0.18,0x948a68)} // webbing braces, basic pouches
   add(0.32,0.3,0.14,0,1.22,-0.24,0x8f8664);add(0.52,0.07,0.33,0,0.9,0,0x948a68)} // small pack, belt
  else if(sv){ // Red Army: SSh-40 helmet (deep rounded dome, short flared rim), khaki gymnastyorka, belt, pouches, veshmeshok, PPSh-41 with its drum
   add(0.38,0.15,0.4,0,1.73,0,0x4b5638);add(0.44,0.03,0.46,0,1.665,0,0x4b5638);add(0.28,0.05,0.3,0,1.825,0,0x47523a);add(0.05,0.05,0.02,0,1.74,0.205,0xa82a22); // dome, rim, crown, red star
   add(0.52,0.07,0.33,0,0.9,0,0x5a4a32);add(0.03,0.32,0.06,0,1.16,0.16,0x6f6c4a);for(const x of[-0.13,0.13])add(0.12,0.12,0.07,x,0.98,0.18,0x5e5034); // belt, placket, pouches
   add(0.3,0.3,0.14,0,1.2,-0.23,0x8a7f5a); // veshmeshok sack
   add(0.05,0.08,0.34,0.26,1.12,0.04,0x6b4423);add(0.06,0.08,0.34,0.26,1.13,0.38,0x232321);add(0.05,0.06,0.2,0.26,1.14,0.64,0x2a2a28);add(0.04,0.16,0.16,0.26,1.03,0.36,0x2a2a28)} // PPSh: wooden stock, receiver, barrel jacket, drum
  else if(ds&&team==='GER'){ // Afrika Korps: tropical field cap with a long peak and goggles on the crown, olive-tan tunic, tan webbing, bread bag
   add(0.27,0.11,0.29,0,1.72,-0.01,0x857a50);add(0.25,0.03,0.14,0,1.665,0.17,0x7c7149);add(0.2,0.04,0.05,0,1.76,0.1,0x2a2a24);for(const x of[-0.06,0.06])add(0.06,0.05,0.04,x,1.765,0.13,0x6f7470); // cap, peak, goggle strap and lenses
   for(const x of[-0.13,0.13]){add(0.06,0.5,0.02,x,1.16,0.16,0x9a8a62);add(0.12,0.14,0.07,x,1.0,0.18,0x8f7f58)} // Y-straps, ammo pouches
   add(0.22,0.24,0.1,-0.2,0.98,-0.18,0x9a8c66);add(0.14,0.38,0.1,0.18,1.0,-0.2,0x8e7f5a)} // bread bag, gas-mask can in sand
  else if(team==='US'){add(0.34,0.14,0.36,0,1.73,0,0x55593a);add(0.4,0.04,0.42,0,1.66,0,0x55593a);add(0.36,0.4,0.16,0,1.18,-0.24,0x6a6448)}
  else{add(0.34,0.15,0.36,0,1.74,0,0x4c5550);add(0.46,0.05,0.48,0,1.64,0.02,0x4c5550);add(0.06,0.12,0.4,-0.22,1.62,0,0x4c5550);add(0.06,0.12,0.4,0.22,1.62,0,0x4c5550);add(0.14,0.38,0.1,0.18,1.0,-0.2,0x3a3a30)}
  if(!vn&&!sv)add(0.06,0.07,1.1,0.26,1.12,0.3,0x3a2c20);
  const merged=mergeGeos(parts);infGeo[ek]=merged}
 const ps=!!A.ps,m=new T.Mesh(ps?look&&A.SKINS?A.SKINS.dress(infGeo[ek],'stand',look,ek):A.ps.stand(infGeo[ek],ek):infGeo[ek],A.mat(0xffffff,ps?{vc:1,man:1}:{vc:1}));m.scale.setScalar(1.1);A.scene.add(m);return m}
function mergeGeos(gs){let n=0;gs.forEach(g=>{g=g.toNonIndexed?g:g;n+=g.toNonIndexed().attributes.position.count});const pos=new Float32Array(n*3),col=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
 gs.forEach(g0=>{const g=g0.toNonIndexed();g.computeVertexNormals();pos.set(g.attributes.position.array,o*3);col.set(g.attributes.color.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count});
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(pos,3));r.setAttribute('color',new T.BufferAttribute(col,3));r.setAttribute('normal',new T.BufferAttribute(nor,3));return r}
A.infCap=16;
A.spawnInf=function(team,fwd){let hq=A.M.hq[team];const eq=A.M.hq[team==='US'?'GER':'US'];
 // reinforcements come up at the held point nearest the enemy, now and then; the opening wave starts part way up the field
 if(fwd)hq=[hq[0]+(eq[0]-hq[0])*fwd,hq[1]+(eq[1]-hq[1])*fwd];else if(A.footFront&&(fwd=A.footFront(team)))hq=fwd;else if(Math.random()<0.6){let b=null,bd=1e9;for(const p of A.M.points)if(p.owner===team){const d=Math.hypot(p.x-eq[0],p.z-eq[1]);if(d<bd){bd=d;b=p}}if(b)hq=[b.x,b.z]}
 let x=hq[0]+A.rand(-25,25),z=hq[1]+A.rand(-25,25);for(let k=0;k<6&&(A.isWater(x,z)||A.indoors(x,z,0.5));k++){x=hq[0]+A.rand(-30,30);z=hq[1]+A.rand(-30,30)}
 const s={team,x,z,y:A.H(x,z),alive:true,deadT:0,goal:null,shootT:A.rand(1,4),bob:Math.random()*6,mesh:infMesh(team),yaw:0,prone:false,mg:Math.random()<0.2,stance:0};if(s.mesh)s.mesh.rotation.order='YXZ';A.inf.push(s);return s};
// ---- infantry small arms: one round from s at o. Hits drop the man through killInf and the gore paths; misses kick up dirt. Tracers and flashes use the capped FX pool
const FF_RANGE=240,_near=[],_tv=new T.Vector3();let _ffSec=0,_ffSnd=0,_ffTr=0;
A.ffStats={shots:0,kills:0};
// does a hedge, bush or tall grass hide the point b from the eye a? Leaves near the eye (his own hedge) don't count, nor those right by a man who has just fired (hot).
// Fixed sizes, so every quality level plays the same. Rounds fly through: this is only for "can he see him"
const _vr=()=>A.desert?[1,0.95]:A.tropical?[1.05,1.75]:[1.5,1.6];
A.veil=function(ax,ay,az,bx,by,bz,hot){if(!A.bb||!A.bushes.length)return false;const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.hypot(dx,dz);if(L<4)return false;const ux=dx/L,uz=dz/L,[R,H]=_vr(),C=24,S=A.HALF,e=hot?3.5:0.7;
 let i=Math.floor((ax+S)/C),j=Math.floor((az+S)/C);const si=ux>0?1:-1,sj=uz>0?1:-1,tx=Math.abs(ux)>1e-9?C/Math.abs(ux):1e9,tz=Math.abs(uz)>1e-9?C/Math.abs(uz):1e9;
 let nx=tx<1e9?((i+(si>0?1:0))*C-S-ax)/ux:1e9,nz=tz<1e9?((j+(sj>0?1:0))*C-S-az)/uz:1e9;
 for(let n=0;n<60;n++){const a=A.bb.get(A.vegKey(i,j));
  if(a)for(let k=0;k<a.length;k++){const b=A.bushes[a[k]];if(b.flat||b.sunk)continue;const ex=b.x-ax,ez=b.z-az,p=ex*ux+ez*uz;if(p<2.5||p>L-e)continue;const c=ex*uz-ez*ux,r=R*b.s;if(c>r||c<-r)continue;const y=ay+dy*p/L-b.y;if(y<H*b.s&&y>-0.5)return true}
  if(Math.min(nx,nz)>L)return false;if(nx<nz){nx+=tx;i+=si}else{nz+=tz;j+=sj}}
 return false};
const _hot=o=>o.foot?A.time-o.firedT<2:o.burst>0;
// may a gunner at E (a tank, a roof gun) shoot at the man o? Head or chest in sight: no wall, ground, smoke or hedge between
A.seesFoe=function(E,o){const x=o.foot?o.pos.x:o.x,y=o.foot?o.pos.y:o.y,z=o.foot?o.pos.z:o.z,st=o.foot?0:o.engT>0&&!o.cov?o.stance:0,hi=o.foot?o.eye:st===2?0.5:st===1?1.3:1.7,lo=o.foot?o.eye*0.6:st===2?0.3:st===1?0.8:1.1,h=_hot(o);
 return los(E,{x,y:y+lo,z})&&!A.veil(E.x,E.y,E.z,x,y+lo,z,h)||los(E,{x,y:y+hi,z})&&!A.veil(E.x,E.y,E.z,x,y+hi,z,h)};
// can soldier s see and hit soldier o (or you on foot)? Eye to chest, then to the top of the head; ground, walls and knocked-out or living tanks in between stop it
const eyeH=s=>s.engT>0&&!s.cov?(s.stance===2?0.45:s.inCov?1.3:1.2):1.5;
A.seesMan=function(s,o,smoke){const st=o.foot?0:o.engT>0&&!o.cov?o.stance:0,x=o.foot?o.pos.x:o.x,z=o.foot?o.pos.z:o.z,y=o.foot?o.pos.y:o.y,ax=s.x,ay=s.y+eyeH(s),az=s.z;
 const hi=o.foot?o.eye:st===2?0.5:st===1?1.3:1.7,lo=o.foot?o.eye*0.6:st===2?0.3:st===1?0.8:1.1,dx=x-ax,dz=z-az,L=Math.hypot(dx,dz);if(L<0.5)return true;
 if(smoke&&A.smokes.length&&A.smokeBlocks({x:ax,y:ay,z:az},{x,y:y+hi,z}))return false;
 {const h=_hot(o);if((A.veil(ax,ay,az,x,y+lo,z,h)||A.wallHit(ax,ay,az,x,y+lo,z)>=0)&&(A.veil(ax,ay,az,x,y+hi,z,h)||A.wallHit(ax,ay,az,x,y+hi,z)>=0))return false}
 const n=Math.min(40,Math.ceil(L/6));for(let i=1;i<n;i++){const k=i/n;if(A.H(ax+dx*k,az+dz*k)>ay+(y+hi-ay)*k+0.35)return false}
 const l=Math.hypot(dx,y+hi-ay,dz),ux=dx/l,uy=(y+hi-ay)/l,uz=dz/l;for(const t of A.tanks){const ex=t.pos.x-ax,ez=t.pos.z-az,p=(ex*dx+ez*dz)/L;if(p<-1||p>L+1)continue;const c=(ex*dz-ez*dx)/L;if(c>t.r||c<-t.r)continue;if(tankRay(t,ax,ay,az,ux,uy,uz,l-0.3))return false}
 return true};
// the man picked is behind a wall: the nearest one he can see instead, trying a few
const _alt=[];A.seenMan=function(s,not){_alt.length=0;for(const o of A.inf){if(!o.alive||o.team===s.team||o.ride||o===not)continue;const d=Math.hypot(o.x-s.x,o.z-s.z);if(d<FF_RANGE)_alt.push([d,o])}
 for(let k=0;k<3&&_alt.length;k++){let b=0;for(let i=1;i<_alt.length;i++)if(_alt[i][0]<_alt[b][0])b=i;const q=_alt[b];_alt[b]=_alt[_alt.length-1];_alt.pop();if(A.seesMan(s,q[1],true))return q}return null};
// behind something tall there is no shooting over it: go to its corner instead, or stay in the open
function corner(s,t){const c=s.cov,ex=c[0]-t.x,ez=c[1]-t.z,L=Math.hypot(ex,ez)||1,q={x:0,z:0,y:0,engT:1,cov:null,stance:1,inCov:true};let b=null,bd=16;
 for(const w of[0,3,-3,5,-5,7.5,-7.5]){const x=c[0]-ez/L*w,z=c[1]+ex/L*w,d=Math.hypot(x-s.x,z-s.z);if(d>=bd||A.indoors(x,z,0.4)||A.isWater(x,z))continue;q.x=x;q.z=z;q.y=A.H(x,z);if(A.seesMan(q,t)){if(!w)return c;b=[x,z];bd=d}}return b}
// the part of a man that s can hit right now: chest, head, hips, in that order; -1 = every line ends on a wall
function bareAt(s,o,os,th){const a=s.y+eyeH(s);for(const h of os===2?[th,0.45]:os===1?[th,1.25,0.6]:[th,1.6,0.8])if(A.wallHit(s.x,a,s.z,o.x,o.y+h,o.z)<0)return h;return -1}
function infShot(s,o){if(A.time-(s.seeT||-9)>0.3||s.seeO!==o){s.seeT=A.time;s.seeO=o;s.see=A.seesMan(s,o)}if(!s.see){s.burst=0;return} // he went behind a wall: hold fire
 const dx=o.x-s.x,dz=o.z-s.z,d=Math.hypot(dx,dz);if(d>FF_RANGE+20||d<0.5)return;{const fx=Math.sin(s.yaw)*0.9,fz=Math.cos(s.yaw)*0.9;if(A.wallHit(s.x,s.y+1.5,s.z,s.x+fx,s.y+1.5,s.z+fz)>=0){s.burst=0;return}} // his barrel would stick through a wall taller than he is: wait
 A.ffStats.shots++;
 if(A.time-_ffSec>1){_ffSec=A.time;_ffSnd=0;_ffTr=0}
 const st=s.engT>0&&!s.cov?s.stance:0,mh=eyeH(s),fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),mx=s.x+fx*(st===2?1.9:0.9),mz=s.z+fz*(st===2?1.9:0.9),my=s.y+mh;
 const os=o.engT>0&&!o.cov?o.stance:0,cover=o.inCov&&o.engT>0;
 const p=(s.nest?0.17:s.mg?0.05:0.08)*(o.nest?0.4:1)*Math.max(0.35,1.3-d/FF_RANGE)*(os===2?0.45:os===1?0.7:1)*(cover?0.5:1)*(o.sq?0.24:1)*A.crowd.k()*(A.tac?A.tac.aim(s):1);const me=o.foot;let hit=me?A.footShot(s,o,d):Math.random()<p; // me: the player on foot, footmatch.js decides
 let th=os===2?0.25:os===1?0.9:1.25;if(hit&&!me){const h=bareAt(s,o,os,th);if(h<0)hit=false;else th=h} // the wall decides, at the moment of the shot
 let ix=o.x,iy=o.y+th,iz=o.z;
 if(hit&&me)iy=o.y+o.eye*0.7;else if(hit){A.ffStats.kills++;A.killInf(o,null,s.mg?'MG':'rifle');if(A.wound)A.wound(o,s.mg?'MG':'rifle',{x:ix,y:iy,z:iz},{x:dx,y:0,z:dz})}
 else{if(A.tac)A.tac.miss(s,o);const sp=1+d*0.02;ix+=A.rand(-sp,sp)+dx/d*A.rand(0,6);iz+=A.rand(-sp,sp)+dz/d*A.rand(0,6);iy=A.H(ix,iz)+A.rand(0,0.6)}
 if(!A.HEADLESS)A.shotEar(s,{x:mx,y:my,z:mz},s.mg);
 if(A.HEADLESS)return;
 const mq=A.gait&&A.gait.muzzle(s);if(mq)A.muz(mq[0],mq[1],mq[2],dx,dz,0.05,s.mg?0.5:0.38);else A.muz(mx,my,mz,dx,dz,0.05,s.mg?0.5:0.38);let wall=false;
 if(_ffTr<22&&(s.mg||Math.random()<0.6)){_ffTr++;let bx=ix,by=iy,bz=iz;const w=A.wallHit(mx,my,mz,ix,iy,iz),in1=A.wallHit(s.x,my,s.z,mx,my,mz)>=0;if(w>=0){const k=w/(Math.hypot(ix-mx,iy-my,iz-mz)||1);bx=mx+(ix-mx)*k;by=my+(iy-my)*k;bz=mz+(iz-mz)*k;wall=!hit;A.burst('puff',bx,by,bz)}
  const ex=bx-mx,ey=by-my,ez=bz-mz,el=Math.hypot(ex,ey,ez)||1;_tv.set(ex/el,ey/el,ez/el);if(A.bolt&&el>2.3&&!in1)A.bolt(mx+_tv.x*2,my+_tv.y*2,mz+_tv.z*2,_tv,el-2,s.team,s.mg)}
 if(!hit&&!wall&&Math.random()<0.5&&A.crowd.near(ix,iz,260)&&A.crowd.ok('dust'))A.fx('dust',ix,A.H(ix,iz)+0.15,iz,A.rand(-0.3,0.3),A.rand(0.6,1.4),A.rand(-0.3,0.3),0.6,0.35,0.9)}
A.killInf=function(s,by,how){if(!s.alive)return;s.alive=false;s.deadT=0;if(by&&by.isPlayer&&A.onInfKill)A.onInfKill(s,how)};
A.updateInf=function(dt){
 passMgr(dt);
 for(let i=A.inf.length-1;i>=0;i--){const s=A.inf[i];
  if(s.pc&&A.pcMan&&A.pcMan(s,dt))continue; // under a parachute (chute.js)
  if(s.dd&&A.ddMan(s,dt))continue; // coming off a landing craft (dday.js)
  if((s.car||s.med)&&s.alive)continue; // helping a wounded man: medic.js; in a jeep: jeep.js moves him
  if(s.hs&&s.alive&&A.houseMan(s,dt))continue; // on his way through a house (houses-ai.js)
  if(s.entry&&s.alive){A.ENTRY.move(s,dt);continue} // on his way out of a door, a trench or a truck (spawns.js)
  if(s.ride&&updRider(s,dt))continue;
  if(s.alive&&!s.ride&&!s.hs){s.rideT=(s.rideT??A.rand(0,2))-dt;if(s.rideT<=0){s.rideT=2;riderTry(s)}}
  if(!s.alive){s.deadT+=dt;if(s.lie)A.lieDown(s,dt);else if(s.mesh){if(s.stance){s.pr=s.stance===2&&s.engT>0;s.stance=0;s.mesh.scale.setScalar(1.1)}s.mesh.rotation.x=s.pr?1.55:Math.min(Math.PI/2,s.deadT*4);s.mesh.position.y=s.y+0.1}
   if(s.deadT>14+(s.keep||0)){if(s.mesh){if(s.mesh.userData&&s.mesh.userData.pool)freeMesh(s.mesh);else A.scene.remove(s.mesh)}A.inf.splice(i,1)}continue}
  if(s.tac?!A.tac.goal(s):!s.goal||!s.sq&&Math.random()<dt*0.05){const pts=A.M.points.filter(p=>p.owner!==s.team);let p=pts.length?pts[Math.floor(Math.random()*pts.length)]:A.M.points[1];
   if(Math.random()<0.6){const o=A.homeIdx[s.team]===0?[0,1,2]:[2,1,0];for(const i of o)if(A.M.points[i].owner!==s.team){p=A.M.points[i];break}}
   let ex=null;if(Math.random()<0.45){const en=A.inf.filter(o=>o.alive&&o.team!==s.team&&!o.ride);if(en.length){const o=en[Math.floor(Math.random()*en.length)],k=A.rand(0.55,0.8);ex=[s.x+(o.x-s.x)*k,s.z+(o.z-s.z)*k]}} // push toward the enemy so the lines meet
   if(A.footGoal){const g=Math.random()<0.6&&A.footGoal();if(g){p=g;ex=null}}
   for(let k=0;k<5;k++){s.goal=ex?[ex[0]+A.rand(-20,20),ex[1]+A.rand(-20,20)]:[p.x+A.rand(-35,35),p.z+A.rand(-35,35)];if(!A.indoors(s.goal[0],s.goal[1],1)&&!A.isWater(s.goal[0],s.goal[1]))break}if(!ex||s.grp)A.crowd.goal(s);s.wp=null;s.trail=[];s.ck=null}
  // firefights: pick an enemy soldier in range, get down (behind cover when some is close), fire bursts with flashes and tracers; after a while bound forward
  let tgt=null;s.shootT-=dt;
  if(s.burst>0){s.bT-=dt;if(s.bT<=0){s.burst--;s.bT=s.mg?A.rand(0.08,0.11):A.rand(0.16,0.34);if(s.ft&&s.ft.alive)infShot(s,s.ft);else s.burst=0}}
  if(s.advT>0)s.advT-=dt;
  if(s.shootT<=0){s.shootT=A.rand(1.3,2.8);let bd=FF_RANGE,bw=1e9;for(const o of A.inf){if(!o.alive||o.team===s.team||o.ride)continue;const d=Math.hypot(o.x-s.x,o.z-s.z);if(d>=FF_RANGE)continue;const w=d*(0.75+Math.random()*0.6);if(w<bw){bw=w;bd=d;tgt=o}}
   if(tgt&&!A.seesMan(s,tgt,true)){const q=A.seenMan(s,tgt);tgt=q?q[1]:null;bd=q?q[0]:FF_RANGE}
   if(A.footTarget){const m=A.footTarget(s,bd);if(m){tgt=m.o;bd=m.d}}
   if(tgt&&!(s.advT>0&&bd>60)){s.ft=tgt;s.yaw=Math.atan2(tgt.x-s.x,tgt.z-s.z);
    if(!(s.engT>0)&&!s.tac){s.engT=A.rand(5,10);s.cov=null;s.inCov=false;
     A.solidsNear(s.x,s.z,14,_near);let bc=1e9;for(const o of _near){if(o.hy<0.5)continue;const ex=o.x-tgt.x,ez=o.z-tgt.z,el=Math.hypot(ex,ez)||1,n=o.r>1.6?2:0;
      for(let k=-n;k<=n;k++){const cx=o.x+ex/el*(o.r+1.1)-ez/el*k*1.4,cz=o.z+ez/el*(o.r+1.1)+ex/el*k*1.4,cd=Math.hypot(cx-s.x,cz-s.z);if(cd<bc&&cd<16&&!A.indoors(cx,cz,0.4)&&!A.isWater(cx,cz)&&!A.crowd.taken(cx,cz,s)){bc=cd;s.cov=[cx,cz]}}}
     if(s.cov)s.cov=corner(s,tgt.foot?{x:tgt.x,z:tgt.z,y:tgt.pos.y,pos:tgt.pos,eye:tgt.eye,foot:true}:tgt);
     s.stance=s.cov?1:(Math.random()<(bd<170?0.6:0.4)?2:1)}
    s.burst=s.mg?6+Math.floor(Math.random()*7):2+Math.floor(Math.random()*4);s.bT=A.rand(0.05,0.4);if(!s.cov&&!s.tac)s.hold=Math.max(s.hold||0,1.6)}
   else{s.ft=null; // ping enemy tanks nearby with small arms
    for(const t of A.tanks){if(!t.alive||t.team===s.team)continue;const d=Math.hypot(t.pos.x-s.x,t.pos.z-s.z);if(d<90&&Math.random()<0.4&&A.wallHit(s.x,s.y+1.4,s.z,t.pos.x,t.pos.y+1.6,t.pos.z)<0&&A.crowd.ok('ping')){if(window.SFX){SFX.rifle({x:s.x,y:s.y+1.4,z:s.z},s);setTimeout(()=>SFX.ping(t.pos),d/0.8)}A.burst('ping',t.pos.x+A.rand(-1,1),t.pos.y+1.4,t.pos.z+A.rand(-1,1));break}}}}
  const wade=A.wading(s.x,s.z);if(wade){s.engT=0;s.stance=0;s.hold=0;s.cov=null;s.inCov=false} // no lying down or stopping in the river
  if(s.engT>0){if(!s.ft||!s.ft.alive){s.engT=Math.min(s.engT,1.2)}s.engT-=dt;if(s.engT<=0){s.engT=0;s.cov=null;s.inCov=false;s.stance=0;s.hold=0;s.advT=A.rand(3,6)}
   else if(!s.cov){s.hold=Math.max(s.hold||0,0.2);if(s.ft&&s.ft.alive)s.yaw=Math.atan2(s.ft.x-s.x,s.ft.z-s.z)}}
  if(s.cov){const cx=s.cov[0]-s.x,cz=s.cov[1]-s.z,cd=Math.hypot(cx,cz);if(cd<0.7||!(s.engT>0)){s.cov=null;s.inCov=s.engT>0;s.hold=Math.max(s.hold||0,0.3)}
   else{const up=A.gait?A.gait.k(s):1,nx=s.x+cx/cd*5.2*up*dt,nz=s.z+cz/cd*5.2*up*dt;if(A.walk(s,nx,nz))s.cov=null;s.yaw=Math.atan2(cx,cz);s.hold=0.01}}
  else   if(s.hold>0){s.hold-=dt}else{
   const to=s.wp||(A.nav?A.nav.toward(s,s.goal):s.goal),dx=to[0]-s.x,dz=to[1]-s.z,d=Math.hypot(dx,dz);if(s.wp&&d<0.8)s.wp=null;else if(d>(s.wp?0.1:2)){const sk=(A.gait?A.gait.k(s):1)*(wade?0.55:1)*(s.shock>A.time?0.62:1)*(s.team==='US'&&A.vnMoraleK||1)*(s.sq?s.sqV||1:s.tac?s.tacV||1:1);let vx=dx/d*4.2*sk,vz=dz/d*4.2*sk; // Vietnam: shaken men move slow

    // step aside from tanks
    for(const t of A.tanks){const ex=s.x-t.pos.x,ez=s.z-t.pos.z,e=Math.hypot(ex,ez);if(e<12&&e>0.1){vx+=ex/e*5;vz+=ez/e*5}}
    const nx=s.x+vx*dt,nz=s.z+vz*dt,o=A.walk(s,nx,nz);s.wpT=(s.wpT||0)-dt;if(o&&s.wpT<=0){s.wpT=0.5;s.wp=A.detour(s,s.goal,o)}if(wade&&!A.HEADLESS&&Math.random()<dt*3)A.fx('splash',s.x,s.y+0.85,s.z,A.rand(-.5,.5),A.rand(0.5,1.2),A.rand(-.5,.5),0.5,0.22,0.6,4);s.yaw=Math.atan2(vx,vz);
    // no headway for a while: step off in some open direction, then start over
    if(!s.ck)s.ck=[s.x,s.z,0,0];else if((s.ck[2]+=dt)>2.5){const stuck=Math.hypot(s.x-s.ck[0],s.z-s.ck[1])<1.5;const n=stuck?s.ck[3]+1:0;s.ck=[s.x,s.z,0,n];
     if(n>2)s.goal=null;else if(n){s.trail=[];for(let k=0;k<6;k++){const a=Math.random()*6.283,x=s.x+Math.sin(a)*6,z=s.z+Math.cos(a)*6;if(!A.indoors(x,z)&&!A.isWater(x,z)){s.wp=[x,z];s.wpT=1.5;break}}}}}}
  s.y=A.H(s.x,s.z)+(s.lift||0);s.bob+=dt*10;
  if(s.mesh){const st=s.engT>0&&!s.cov?s.stance:0;s.mesh.position.set(s.x,s.y+(s.hold>0?(st===2?0.16:0):Math.abs(Math.sin(s.bob))*0.08),s.z);s.mesh.rotation.set(st===2?1.5:st===1?0.12:0,s.yaw,0);s.mesh.scale.set(1.1,st===1?0.74:1.1,1.1)}}
 const cnt={US:0,GER:0};for(const s of A.inf)if(s.alive&&!s.sq)cnt[s.team]++;if(A.ENTRY)for(const t of['US','GER'])cnt[t]+=A.ENTRY.pend[t];
 const half=A.infCap/2,par={US:half,GER:A.era==='vn'?half+Math.min(3,Math.max(0,cnt.US-half)/2):half}; // the NVA bring up one man for every two extra the Hueys land
 A.crowd.refill(cnt,par,dt)};
// ---------- crew bail-outs and MG riders (posable low-poly soldiers, capped) ----------
A.crew=[];A.crewQ=[];A.crewCap=8;A.riderCap=3;
const PGEO={},POOL={};
function cbox(parts,w,h,d,x,y,z,c){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);const cc=new T.Color(c);const n=g.attributes.position.count;const ca=new Float32Array(n*3);for(let i=0;i<n;i++){ca[i*3]=cc.r;ca[i*3+1]=cc.g;ca[i*3+2]=cc.b}g.setAttribute('color',new T.BufferAttribute(ca,3));parts.push(g)}
function poseGeo(team,kind){const jp=isJPN(team),mr=isMAR(team),vn=isVN(),uk=isUK(team),sv=isSOV(team),ds=!vn&&isDesert(),k=(vn?'vn':'')+natKey(team)+(ds?'D':'')+kind;if(PGEO[k])return PGEO[k];if(team==='CIV')return PGEO[k]=civGeo(kind);const crew=kind==='crew';
 let top=crew?(team==='US'?0x6b6545:0x26262a):(team==='US'?0x8a7d55:0x66766c),leg=crew?(team==='US'?0x57523a:0x26262a):(team==='US'?0x5e5a3e:0x4e5a54),skin=0xd2ae8c;
 if(sv){top=crew?0x3c3f46:0x7f7b52;leg=crew?0x383b42:0x6a6846} // Soviet: khaki gymnastyorka; tank crews in dark blue-grey overalls
 if(uk){top=crew?0x5e5a40:0x7b6e4b;leg=crew?0x58543c:0x6e6243} // British: khaki battledress; crews in denim-ish overalls
 if(ds){if(uk){top=crew?0x9a875c:0xa48d60;leg=crew?0x928058:0x9b855a}else if(team==='GER'){top=crew?0x857a52:0x8a7f56;leg=crew?0x7f744d:0x837850}} // desert: khaki drill / Afrika Korps olive-tan
 if(vn&&isAUS(team)){top=0x4f5a3c;leg=0x4b5539}else if(vn){top=crew?(team==='US'?0x585b3c:0x3d4030):(team==='US'?0x4a4f34:0x70724f);leg=crew?(team==='US'?0x54573a:0x3a3d2e):(team==='US'?0x575a3c:0x6a6c4a)}
 if(jp){top=crew?0x7d7650:0x857c50;leg=crew?0x736c47:0x7a7149}else if(mr){top=crew?0x6a7050:0x6f7655;leg=crew?0x646a4b:0x68704f}
 const hd=[],hole=[],tor=[],arm=[],lg=[],mg=[];
 cbox(tor,0.5,0.62,0.3,0,0.31,0,top);cbox(tor,0.54,0.1,0.32,0,0.04,0,crew?0x2a2420:0x3b3022);cbox(hd,0.22,0.24,0.24,0,0.74,0,skin);cbox(hd,0.23,0.16,0.04,0,0.76,-0.12,0x3a2a1c);
 if(jp&&crew){cbox(hd,0.3,0.15,0.32,0,0.89,0,0x4f3f28);for(const x of[-0.14,0.14])cbox(hd,0.05,0.18,0.14,x,0.77,0,0x4f3f28);cbox(hd,0.3,0.05,0.05,0,0.86,0.15,0x2a2a28)} // padded tank helmet, goggles
 else if(jp){cbox(hd,0.35,0.13,0.37,0,0.91,0,0x6d6845);cbox(hd,0.42,0.035,0.44,0,0.845,0,0x67623f);cbox(hd,0.24,0.06,0.26,0,1.0,0,0x6d6845);cbox(tor,0.34,0.24,0.16,0,0.42,-0.23,0x7b6f48);cbox(tor,0.52,0.07,0.33,0,0.08,0,0x5b4128);cbox(tor,0.05,1.1,0.06,0.14,0.3,-0.32,0x4a3220)} // Type 90 helmet, pack, long Arisaka
 else if(mr&&!crew){cbox(hd,0.36,0.15,0.38,0,0.91,0,0x76744c);cbox(hd,0.42,0.04,0.44,0,0.84,0,0x6b6c46);cbox(hd,0.1,0.02,0.09,-0.1,0.99,0.1,0x4d5a37);cbox(hd,0.1,0.02,0.09,0.09,0.99,-0.06,0x5c4b32);cbox(tor,0.36,0.42,0.17,0,0.38,-0.24,0x7e7a56);cbox(tor,0.06,1.0,0.07,0.14,0.3,-0.35,0x3a2c20)}
 else if(vn&&isAUS(team)&&crew){cbox(hd,0.27,0.06,0.3,0,0.88,0,0x141416);cbox(hd,0.3,0.07,0.28,0.05,0.93,-0.01,0x141416);for(const x of[-0.15,0.15])cbox(hd,0.05,0.12,0.12,x,0.78,0,0x2a2a28)} // RAAC black beret over a headset (anzac.js)
 else if(vn&&isAUS(team)){cbox(hd,0.5,0.025,0.52,0,0.84,0,0x5a5e3b);cbox(hd,0.3,0.13,0.32,0,0.91,0,0x5a5e3b);cbox(hd,0.025,0.16,0.26,-0.25,0.91,0,0x5a5e3b);cbox(tor,0.3,0.26,0.14,0,0.16,-0.23,0x4f5338);cbox(tor,0.06,1.0,0.07,0.14,0.3,-0.21,0x3a2c20)} // slouch hat, bum pack, SLR
 else if(vn){if(crew&&team==='US'){cbox(hd,0.32,0.2,0.34,0,0.9,-0.01,0x56593a);for(const x of[-0.16,0.16])cbox(hd,0.05,0.14,0.14,x,0.77,0,0x56593a);cbox(hd,0.04,0.04,0.14,0.1,0.72,0.14,0x1a1a1a)} // CVC helmet, ear cups, boom mic
  else if(crew){cbox(hd,0.28,0.14,0.31,0,0.89,0,0x2f2b24);for(const x of[-0.07,0.07])cbox(hd,0.04,0.05,0.31,x,0.97,0,0x24211c);for(const x of[-0.14,0.14])cbox(hd,0.04,0.16,0.14,x,0.77,0,0x2f2b24)} // padded tank helmet with ribs and ear flaps
  else if(team==='US'){cbox(hd,0.36,0.16,0.38,0,0.91,0,0x66673f);cbox(hd,0.42,0.04,0.44,0,0.84,0,0x5c5d39);cbox(hd,0.37,0.03,0.39,0,0.88,0,0x2f2f25);cbox(tor,0.3,0.2,0.14,0,0.18,-0.22,0x55593a)} // covered helmet with band, butt pack (torso is the flak vest colour)
  else{cbox(hd,0.52,0.03,0.54,0,0.83,0,0x7a7a4e);cbox(hd,0.36,0.11,0.38,0,0.89,0,0x7a7a4e);cbox(hd,0.26,0.07,0.28,0,0.97,0,0x76764b);cbox(tor,0.42,0.2,0.06,0,0.34,0.17,0x6a5c3c);cbox(tor,0.3,0.3,0.14,0,0.38,-0.23,0x5a5c3e)}} // pith helmet, chest rig, pack
else if(crew&&sv){cbox(hd,0.3,0.15,0.33,0,0.89,0,0x2b2720);for(const x of[-0.08,0,0.08])cbox(hd,0.05,0.05,0.33,x,0.97,0,0x221f1a);for(const x of[-0.15,0.15])cbox(hd,0.04,0.17,0.15,x,0.77,0,0x2b2720);cbox(hd,0.26,0.05,0.05,0,0.85,0.16,0x3a3a36)} // padded tankist helmet (shlemofon): three ribs, ear flaps, goggles
 else if(crew&&uk){cbox(hd,0.27,0.06,0.3,0,0.88,0,0x141416);cbox(hd,0.3,0.07,0.28,0.05,0.93,-0.01,0x141416);cbox(hd,0.07,0.06,0.03,-0.08,0.9,0.155,0xb9a35a)} // black RTR beret with cap badge
 else if(crew&&team==='US'){cbox(hd,0.3,0.15,0.32,0,0.89,-0.01,0x4a3a26);for(const x of[-0.14,0.14])cbox(hd,0.05,0.16,0.13,x,0.77,0,0x4a3a26);cbox(hd,0.3,0.05,0.05,0,0.86,0.15,0x2a2a28)} // padded tanker helmet, goggles
 else if(crew&&ds&&team==='GER'){cbox(hd,0.26,0.1,0.29,0,0.9,-0.01,0x857a50);cbox(hd,0.24,0.03,0.13,0,0.855,0.17,0x7c7149);cbox(hd,0.2,0.04,0.05,0,0.94,0.1,0x2a2a24)} // DAK crew: tropical field cap with peak, goggles
 else if(crew){cbox(hd,0.25,0.1,0.29,0,0.91,0,0x1a1a1c);cbox(hd,0.27,0.03,0.31,0,0.865,0,0x1a1a1c)} // black side cap, black wrap jacket
 else if(!crew&&ds&&team==='GER'){cbox(hd,0.27,0.11,0.29,0,0.9,-0.01,0x857a50);cbox(hd,0.25,0.03,0.14,0,0.845,0.17,0x7c7149);cbox(hd,0.2,0.04,0.05,0,0.94,0.1,0x2a2a24);cbox(tor,0.22,0.24,0.1,-0.2,0.18,-0.18,0x9a8c66);cbox(tor,0.06,1.0,0.07,0.14,0.3,-0.21,0x3a2c20)} // Afrika Korps: tropical cap, goggles, bread bag, rifle
 else if(sv){cbox(hd,0.38,0.15,0.4,0,0.91,0,0x4b5638);cbox(hd,0.44,0.03,0.46,0,0.845,0,0x4b5638);cbox(hd,0.28,0.05,0.3,0,1.005,0,0x47523a);cbox(tor,0.3,0.3,0.14,0,0.38,-0.23,0x8a7f5a);cbox(tor,0.52,0.07,0.33,0,0.08,0,0x5a4a32);cbox(tor,0.04,0.16,0.16,0.14,0.2,0.2,0x2a2a28)} // SSh-40, veshmeshok, belt, PPSh drum
 else if(uk){{const hc=ds?0x8a7d55:0x565a3c;cbox(hd,0.56,0.025,0.58,0,0.85,0,hc);cbox(hd,0.3,0.1,0.32,0,0.9,0,hc);cbox(hd,0.2,0.04,0.22,0,0.96,0,ds?0x817449:0x4f5336)}cbox(tor,0.32,0.3,0.14,0,0.4,-0.24,0x8f8664);for(const x of[-0.13,0.13])cbox(tor,0.14,0.16,0.07,x,0.4,0.18,0x948a68);cbox(tor,0.06,1.0,0.07,0.14,0.3,-0.21,0x3a2c20)} // Brodie helmet, small pack, pouches
 else if(team==='US'){cbox(hd,0.34,0.14,0.36,0,0.91,0,0x55593a);cbox(hd,0.4,0.04,0.42,0,0.84,0,0x55593a);cbox(tor,0.36,0.4,0.16,0,0.38,-0.24,0x6a6448);cbox(tor,0.06,1.0,0.07,0.14,0.3,-0.21,0x3a2c20)}
 else{cbox(hd,0.34,0.15,0.36,0,0.92,0,0x4c5550);cbox(hd,0.46,0.05,0.48,0,0.82,0.02,0x4c5550);cbox(tor,0.14,0.38,0.1,0.18,0.2,-0.2,0x3a3a30);cbox(tor,0.06,1.0,0.07,0.14,0.3,-0.21,0x3a2c20)}
 cbox(arm,0.14,0.58,0.16,0,-0.27,0,top);cbox(arm,0.12,0.1,0.12,0,-0.6,0,skin);
 cbox(lg,0.17,0.82,0.2,0,-0.41,0,leg);cbox(lg,0.18,0.12,0.27,0,-0.77,0.03,0x2a2218);
 if(!crew){cbox(mg,0.05,0.42,0.05,0,-0.21,0,0x2b2b2b);cbox(mg,0.11,0.13,0.62,0,0.06,0.1,0x2f2f2d);cbox(mg,0.07,0.07,0.6,0,0.07,0.7,0x252524);cbox(mg,0.1,0.16,0.08,0,0.0,-0.25,0x2f2f2d)} // pintle MG on a post
 // the same chest with a shell hole clean through it, raw inside
 for(const x of[-0.17,0.17])cbox(hole,0.16,0.62,0.3,x,0.31,0,top);cbox(hole,0.19,0.15,0.3,0,0.545,0,top);cbox(hole,0.19,0.27,0.3,0,0.135,0,top);cbox(hole,0.54,0.1,0.32,0,0.04,0,0x2a2420);
 for(const x of[-0.092,0.092])cbox(hole,0.02,0.21,0.31,x,0.37,0,0x4a0d09);for(const y of[0.275,0.465])cbox(hole,0.19,0.02,0.31,0,y,0,0x4a0d09);
 const hg=mergeGeos(hd);hg.translate(0,-0.76,0);
 PGEO[k]={hd:hg,hole:mergeGeos(hole),tor:mergeGeos(tor),arm:mergeGeos(arm),leg:mergeGeos(lg),mg:mg.length?mergeGeos(mg):null};return PGEO[k]}
function poseMesh(team,kind,who){if(A.HEADLESS)return null;const look=who&&kind==='body'&&A.SKINS?A.SKINS.of(who):null;const pk=(isVN()?'vn':'')+natKey(team)+(!isVN()&&isDesert()?'D':'')+kind+(A.ps?'R':'')+(look?JSON.stringify(look):'');const pl=POOL[pk]||(POOL[pk]=[]);let m=pl.pop();
 if(!m){const ps=!!A.ps,G=ps?look?A.SKINS.dress(poseGeo(team,kind),'pose',look,(isVN()?'vn':'')+natKey(team)+(!isVN()&&isDesert()?'D':'')):A.ps.pose(poseGeo(team,kind),(isVN()?'vn':'')+natKey(team)+(!isVN()&&isDesert()?'D':''),kind):poseGeo(team,kind),mat=A.mat(0xffffff,ps?{vc:1,man:1}:{vc:1});m=new T.Group();m.rotation.order='YXZ';m.userData.pool=pk;
  const hips=new T.Group();hips.position.y=0.82;m.add(hips);m.tor=new T.Mesh(G.tor,mat);hips.add(m.tor);m.head=new T.Mesh(G.hd,mat);m.head.position.y=0.76;hips.add(m.head);m.geo=G;
  const arms=[-0.33,0.33].map(x=>{const a=new T.Group();a.position.set(x,0.56,0.04);a.add(new T.Mesh(G.arm,mat));hips.add(a);return a});
  const legs=[-0.12,0.12].map(x=>{const l=new T.Group();l.position.set(x,0.82,0);l.add(new T.Mesh(G.leg,mat));m.add(l);return l});
  m.hips=hips;m.arms=arms;m.legs=legs;if(G.mg){const g=new T.Mesh(G.mg,ps?A.mat(0xffffff,{vc:1}):mat);g.position.set(0.05,0.8,0.6);g.visible=false;m.add(g);m.gun=g}m.scale.setScalar(1.1);
  if(A.shadows)m.traverse(o=>{if(o.isMesh)o.castShadow=true})}
 if(A.mendBody)A.mendBody(m);if(A.CLAY)A.CLAY.face(m,who);m.visible=true;m.scale.setScalar(1.1);m.rotation.set(0,0,0);m.position.set(0,0,0);setPose(m,0.82,0,0,0,0,0);if(m.gun)m.gun.visible=false;return m}
A.poseMesh=poseMesh;A.freeMesh=m=>freeMesh(m);A.setPose=(...a)=>setPose(...a);
function freeMesh(m){if(!m)return;if(m.parent)m.parent.remove(m);m.visible=false;const pl=POOL[m.userData.pool];if(pl&&pl.length<30&&pl.indexOf(m)<0)pl.push(m)}
function setPose(m,hy,lean,aL,aR,lL,lR){if(!m)return;m.hips.position.y=hy;m.hips.rotation.x=lean;m.arms[0].rotation.x=aL;m.arms[1].rotation.x=aR;m.legs[0].rotation.x=lL;m.legs[1].rotation.x=lR;
 m.legs[0].position.y=m.legs[1].position.y=hy;if(A.knees)A.knees(m,hy,aL,aR,lL,lR)}
const lerp=(a,b,k)=>a+(b-a)*Math.max(0,Math.min(1,k)),ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
function toWorld(px,pz,yaw,lx,lz){const c=Math.cos(yaw),s=Math.sin(yaw);return [px+lx*c+lz*s,pz-lx*s+lz*c]}
// --- crew: 1-3 bail out of about half the kills (most cook-offs); on a cook-off some are on fire ---
A.bailOut=function(t){const ch=t.cooked?0.8:0.35;if(Math.random()>ch)return;const n=1+Math.floor(Math.random()*3);const v=t.v,Z=t.Z;
 const hat=[];if(!v.casemate&&!t.cooked)hat.push([A.rand(-0.25,0.25),Z.turY+v.tur.h,v.tur.z]);else hat.push([0,Z.turY,v.tur.z]);
 hat.push([-v.dim.W*0.22,Z.turY,v.dim.L*0.3],[v.dim.W*0.22,Z.turY,v.dim.L*0.3]);if(v.rockets)hat.splice(0,3,[-.5,1.2,2.25],[.5,1.2,2.25]); // not up through the rockets
 for(let i=0;i<n;i++){const h=hat[i%hat.length];A.crewQ.push({at:A.time+(t.cooked?A.rand(0.35,1.1):A.rand(0.8,2.4))+i*A.rand(0.3,0.7),team:t.team,px:t.pos.x,py:t.pos.y,pz:t.pos.z,yaw:t.yaw,W:v.dim.W,h,
  burn:t.cooked&&(i===0||Math.random()<0.45)})}};
function spawnCrew(q){let act=0,oldest=null;for(const c of A.crew){if(c.st==='down'){if(!oldest||c.t>oldest.t)oldest=c}else act++}
 if(act>=A.crewCap)return;if(A.crew.length>=A.crewCap){if(!oldest)return;freeMesh(oldest.mesh);A.crew.splice(A.crew.indexOf(oldest),1)}
 const side=q.h[0]>0.05?1:q.h[0]<-0.05?-1:(Math.random()<0.5?-1:1);const hp=toWorld(q.px,q.pz,q.yaw,q.h[0],q.h[2]);const gp=toWorld(q.px,q.pz,q.yaw,side*(q.W/2+A.rand(0.9,1.6)),q.h[2]+A.rand(-0.8,0.8));
 const hq=A.M.hq[q.team];const away=Math.atan2(gp[0]-q.px,gp[1]-q.pz),home=Math.atan2(hq[0]-gp[0],hq[1]-gp[1]);const mix=Math.atan2(Math.sin(away)+Math.sin(home)*1.3,Math.cos(away)+Math.cos(home)*1.3);
 const c={team:q.team,st:'out',t:0,k:0,x:hp[0],y:q.py+q.h[1],z:hp[1],hx:hp[0],hz:hp[1],hy:q.py+q.h[1],gx:gp[0],gz:gp[1],yaw:away,head:(q.burn?away:mix)+A.rand(-0.4,0.4),burn:q.burn,
  burnT:A.rand(2.6,4.6),runT:A.rand(14,22),sp:q.burn?A.rand(3.4,4.6):A.rand(4.8,5.8),ph:Math.random()*6,alive:true,mesh:poseMesh(q.team,'crew')};
 if(c.mesh)A.scene.add(c.mesh);A.crew.push(c);A.stats&&A.stats.bail++;if(A.onBail)A.onBail(c)}
A.killCrew=function(c){if(!c.alive)return;c.alive=false;if(c.st==='out'||c.st==='jump')c.drop=[c.x,c.y,c.z]; // shot on the tank: he tumbles off it
 if(c.st!=='down'&&c.st!=='fall'){c.st='fall';c.k=0}};
A.updateCrew=function(dt){
 for(let i=A.crewQ.length-1;i>=0;i--){if(A.time>=A.crewQ[i].at){spawnCrew(A.crewQ[i]);A.crewQ.splice(i,1)}}
 if(A.crewQ.length>24)A.crewQ.splice(0,A.crewQ.length-24);
 for(let i=A.crew.length-1;i>=0;i--){const c=A.crew[i];c.t+=dt;c.k+=dt;const m=c.mesh;if(c.burn&&A.burnScream)A.burnScream(c,dt);
  if(c.st==='out'){const k=ease(c.k/0.6);c.y=c.hy-1.1+1.1*k;setPose(m,0.82,0.15,-2.6+k*1.2,-2.8+k*1.4,0,0);if(c.k>=0.6){c.st='jump';c.k=0}}
  else if(c.st==='jump'){const k=Math.min(1,c.k/0.6);c.x=lerp(c.hx,c.gx,k);c.z=lerp(c.hz,c.gz,k);const g=A.H(c.gx,c.gz);c.y=lerp(c.hy,g,k*k)+Math.sin(k*Math.PI)*0.6;c.yaw=Math.atan2(c.gx-c.hx,c.gz-c.hz);
   setPose(m,lerp(0.82,0.6,Math.sin(k*Math.PI)),0.3,-1.6,-1.4,-0.7*Math.sin(k*Math.PI),0.5*Math.sin(k*Math.PI));if(c.k>=0.6){c.st=c.burn?'burn':'run';c.k=0;c.y=g}}
  else if(c.st==='run'||c.st==='burn'){const burn=c.st==='burn';
   if(burn){if(Math.random()<dt*2.2)c.head+=A.rand(-1.1,1.1)}else{const hq=A.M.hq[c.team];const want=Math.atan2(hq[0]-c.x,hq[1]-c.z);c.head+=Math.atan2(Math.sin(want-c.head),Math.cos(want-c.head))*Math.min(1,dt*0.4)}
   c.yaw+=Math.atan2(Math.sin(c.head-c.yaw),Math.cos(c.head-c.yaw))*Math.min(1,dt*(burn?6:4));
   const sp=c.sp*(c.k<0.4?c.k/0.4:1);const nx=c.x+Math.sin(c.yaw)*sp*dt,nz=c.z+Math.cos(c.yaw)*sp*dt;if(A.walk(c,nx,nz)){c.trn=c.trn||(Math.random()<0.5?-1:1);c.head+=c.trn*dt*5}else c.trn=0;
   const lim=A.HALF-8;c.x=A.clamp(c.x,-lim,lim);c.z=A.clamp(c.z,-lim,lim);c.y=A.H(c.x,c.z);c.ph+=dt*sp*2.1;const s=Math.sin(c.ph);
   if(burn){setPose(m,0.82,0.12+Math.sin(c.ph*0.7)*0.2,-2.5+Math.sin(c.ph*1.3)*0.7,-2.2+Math.cos(c.ph*1.1)*0.7,s*0.6,-s*0.6);
    if(Math.random()<dt*26)A.fx('fire',c.x+A.rand(-0.25,0.25),c.y+A.rand(0.5,1.7),c.z+A.rand(-0.25,0.25),A.rand(-.3,.3),A.rand(1.2,2.4),A.rand(-.3,.3),0.42,0.55,1.3);
    if(Math.random()<dt*4)A.fx('dark',c.x,c.y+1.8,c.z,A.rand(-.2,.2),A.rand(1,2),A.rand(-.2,.2),2,0.5,0.9);
    if(c.k>c.burnT){c.st='fall';c.k=0;c.alive=false}}
   else{setPose(m,0.8,0.28,s*0.75,-s*0.75,-s*0.7,s*0.7);if(c.k>c.runT){c.st='leave';c.k=0}}}
  else if(c.st==='leave'){ // reached cover: walk on toward HQ, gone once nobody's looking (or after a while)
   const hq=A.M.hq[c.team];c.yaw=Math.atan2(hq[0]-c.x,hq[1]-c.z);const nx=c.x+Math.sin(c.yaw)*2.2*dt,nz=c.z+Math.cos(c.yaw)*2.2*dt;A.walk(c,nx,nz);c.y=A.H(c.x,c.z);c.ph+=dt*4.6;const s=Math.sin(c.ph);setPose(m,0.82,0.08,s*0.4,-s*0.4,-s*0.45,s*0.45);
   const far=!A.camPos||Math.hypot(c.x-A.camPos.x,c.z-A.camPos.z)>70;if((far&&c.k>4)||c.k>30||Math.hypot(c.x-hq[0],c.z-hq[1])<30){freeMesh(m);A.crew.splice(i,1);continue}}
  else if(c.st==='fall'){const k=ease(c.k/0.6);if(c.drop){const j=Math.min(1,c.k/0.6);c.x=lerp(c.drop[0],c.gx,j);c.z=lerp(c.drop[2],c.gz,j);c.y=lerp(c.drop[1],A.H(c.gx,c.gz),j*j)}else c.y=A.H(c.x,c.z);if(m){m.rotation.x=k*Math.PI/2;setPose(m,lerp(0.82,0.75,k),lerp(0.2,0.05,k),lerp(-1.5,-2.9,k),lerp(-1,-2.7,k),lerp(0,0.15,k),lerp(0,-0.1,k))}
   if(c.burn&&Math.random()<dt*20)A.fx('fire',c.x+Math.sin(c.yaw)*0.8*k,c.y+lerp(1.2,0.3,k),c.z+Math.cos(c.yaw)*0.8*k,0,A.rand(1,2),0,0.4,0.5,1.2);if(c.k>=0.6){c.st='down';c.k=0;c.alive=false}}
  else if(c.st==='down'){ // lies still; the flames die down to a wisp of smoke
   if(c.burn){const r=c.k<3?(1-c.k/3)*18:0;const len=0.9;const bx=c.x+Math.sin(c.yaw)*len,bz=c.z+Math.cos(c.yaw)*len;
    if(Math.random()<dt*r)A.fx('fire',lerp(c.x,bx,Math.random()),c.y+0.3,lerp(c.z,bz,Math.random()),0,A.rand(0.8,1.6),0,0.38,0.45*(1-c.k/3)+0.15,1.2);
    if(c.k<9&&Math.random()<dt*3)A.fx('dark',bx,c.y+0.5,bz,A.rand(-.1,.1),A.rand(0.6,1.2),A.rand(-.1,.1),2.5,0.4,1)}
   if(c.k>25){freeMesh(m);A.crew.splice(i,1);continue}}
  if(m){m.position.set(c.x,c.y+(c.st==='down'||c.st==='fall'?0.15*(c.st==='down'?1:Math.min(1,c.k/0.6)):0),c.z);m.rotation.y=c.yaw;if(c.st!=='fall'&&c.st!=='down')m.rotation.x=0}}};
// --- MG riders: a friendly soldier climbs onto a stopped tank and works the roof MG ---
A.riderCount=()=>{let n=0;for(const s of A.inf)if(s.ride&&!s.ride.pas)n++;return n};
function riderTry(s){if(s.ride||s.sq||A.riderCount()>=A.riderCap)return;for(const t of A.tanks){if(!t.alive||t.v.rockets||t.team!==s.team||t.rider||t.v.apc||t.v.casemate||t.v.cls==='SPA'||t.rgMan||A.time-(t.rgOut===undefined?-9:t.rgOut)<2||A.hatchOpen&&A.hatchOpen(t)||Math.abs(t.speed)>2.2||t.repairT>0||(t.riderCd||0)>A.time||A.inSpawn(t))continue;
  const d=Math.hypot(t.pos.x-s.x,t.pos.z-s.z);if(d>28||d<3)continue;if(Math.random()>0.03)return;
  s.ride={t,st:'approach',k:0};t.rider=s;s.goal=null;s.hold=0;if(A.say&&Math.random()<0.5)A.say(s,'friendTank',true);return}}
A._riderTry=riderTry;
// --- passengers: friendly infantry hitch a ride on the PLAYER's tank (hull deck, sides and back, never the turret) ---
// The player stops (<0.6 m/s for 1.5 s) near friendly infantry: up to 3 run over, climb up the side or the back, and sit with
// their legs over the edge. They ride along while you drive and hop off when the tank is engaged: main gun fired, a shell hits it,
// HE lands within 20 m, or an enemy tank is within 250 m with line of sight. If the tank dies they're thrown off.
A.passCap=3;
function dropPass(t,s){if(t&&t.pass){const i=t.pass.indexOf(s);if(i>=0)t.pass.splice(i,1)}}
function passSeats(t){if(t._seats)return t._seats;const v=t.v,d=v.dim,Z=t.Z,L=d.L,hw=v.wheels?d.W-0.2:d.W-2*d.tw+0.25;
 const R=Math.hypot(v.tur.l/2,v.tur.w/2);const sx=hw/2-0.15,rear=-L*0.47;
 const zA=Math.max(rear+0.9,Math.min(Z.turZ-R-0.25,-L*0.12)),zB=Math.max(rear+0.5,Math.min(zA-0.6,-L*0.33));
 t._seats=[{x:-sx,z:zA,ox:-1,oz:0,e:d.W/2-sx},{x:sx,z:zB,ox:1,oz:0,e:d.W/2-sx},{x:-(hw/2-0.3),z:rear+0.25,ox:0,oz:-1,e:0.25}];
 for(const q of t._seats){q.yo=Math.atan2(q.ox,q.oz);q.yi=q.yo+Math.PI}return t._seats}
// ground point outside the seat; walk round the hull instead of through it
function passGoal(t,s,r){const q=passSeats(t)[r.seat];const u=q.e+0.45;const gl={x:q.x+q.ox*u,z:q.z+q.oz*u};
 const c=Math.cos(t.yaw),sn=Math.sin(t.yaw);const dx=s.x-t.pos.x,dz=s.z-t.pos.z;const lx=dx*c-dz*sn,lz=dx*sn+dz*c;
 const d=t.v.dim,bx=d.W/2+0.25,bz=d.L/2+0.25;const clear=(ax,az,b)=>{for(let i=1;i<8;i++){const k=i/8,x=ax+(b.x-ax)*k,z=az+(b.z-az)*k;if(Math.abs(x)<bx&&Math.abs(z)<bz)return false}return true};
 let g=gl;r.wp=false;if(!clear(lx,lz,gl)){let best=null,bd=1e9;for(const cx of[-1,1])for(const cz of[-1,1]){const c0={x:cx*(d.W/2+0.9),z:cz*(d.L/2+0.9)};const ds=Math.hypot(c0.x-lx,c0.z-lz);
   if(ds<0.8||!clear(lx,lz,c0))continue;const sc=ds+Math.hypot(gl.x-c0.x,gl.z-c0.z)+(clear(c0.x,c0.z,gl)?0:6);if(sc<bd){bd=sc;best=c0}}if(best){g=best;r.wp=true}}
 return toWorld(t.pos.x,t.pos.z,t.yaw,g.x,g.z)}
function passWorld(t,s,lx,ly,lz,ly2){const w=toWorld(t.pos.x,t.pos.z,t.yaw,lx,lz);s.x=w[0];s.z=w[1];s.y=t.pos.y+ly;s.yaw=t.yaw+ly2}
A.engage=function(t){if(!t)return;t.engT=A.time;t.passCd=Math.max(t.passCd||0,A.time+15);if(!t.pass||!t.pass.length)return;let said=false;
 for(const s of t.pass.slice()){const r=s.ride;if(!r)continue;if(r.st==='approach'){endRide(s,true);continue}
  if(r.st==='pclimb'||r.st==='sit'){r.st='pdown';r.k=0;r.d0=r.lp?{...r.lp}:null;r.dl=A.rand(0,0.25);if(!said&&A.say){said=A.say(s,'hop',true)}}}};
function updPass(s,t,r,dt){const q=passSeats(t)[r.seat],m=r.m,D=t.Z.turY;
 if(r.st==='pclimb'){ // reach up, pull up over the track or rear plate, knee onto the deck, then turn and sit (1.75 s)
  const k=r.k,P=u=>[q.x+q.ox*u,q.z+q.oz*u];let u,y,lean,aL,aR,lL,lR,hy=0.82,yw=q.yi;
  if(k<0.4){const a=ease(k/0.4);u=q.e+0.45;y=a*0.3;lean=a*0.35;aL=aR=-2.9*a;lL=-1.1*a;lR=0}
  else if(k<0.85){const a=ease((k-0.4)/0.45);u=lerp(q.e+0.45,q.e+0.15,a);y=lerp(0.3,D-0.45,a);lean=lerp(0.35,1.0,a);aL=lerp(-2.9,-0.9,a);aR=lerp(-2.9,-1.1,a);lL=lerp(-1.1,-1.5,a);lR=lerp(0,0.4,a)}
  else if(k<1.2){const a=ease((k-0.85)/0.35);u=lerp(q.e+0.15,Math.max(0.05,q.e-0.4),a);y=lerp(D-0.45,D,a);lean=lerp(1.0,0.4,a);aL=lerp(-0.9,-0.5,a);aR=lerp(-1.1,-0.5,a);lL=lerp(-1.5,-1.3,a);lR=lerp(0.4,-0.2,a);hy=lerp(0.6,0.5,a)}
  else{const a=ease((k-1.2)/0.55);u=lerp(Math.max(0.05,q.e-0.4),0,a);y=D;yw=q.yi+Math.PI*a*(q.ox>0?-1:1);lean=lerp(0.4,0.08,a);aL=lerp(-0.5,-0.65,a);aR=lerp(-0.5,-0.4,a);lL=lerp(-1.3,-1.15,a);lR=lerp(-0.2,-1.3,a);hy=lerp(0.5,0.12,a)}
  const p=P(u);r.lp={x:p[0],y,z:p[1],yw,hy};if(m){m.position.set(p[0],y,p[1]);m.rotation.set(0,yw,0);setPose(m,hy,lean,aL,aR,lL,lR)}passWorld(t,s,p[0],y,p[1],yw);
  if(k>=1.75){r.st='sit';r.k=0;r.ph=Math.random()*6}return true}
 if(r.st==='sit'){ // sitting on the deck edge, legs over the side; a little sway with the ride
  const sp=Math.min(1,Math.abs(t.speed)/5);r.ph+=dt*(3+sp*6);const w=Math.sin(r.ph),w2=Math.cos(r.ph*1.3);
  r.lp={x:q.x,y:D,z:q.z,yw:q.yo,hy:0.12};if(m){m.position.set(q.x,D+Math.abs(w)*0.025*sp,q.z);m.rotation.set(0,q.yo+w2*0.03,0);setPose(m,0.12,0.08+w*0.04*sp,-0.65+w2*0.05,-0.4,-1.15+w*0.12*sp,-1.3-w*0.12*sp)}
  passWorld(t,s,q.x,D,q.z,q.yo);return true}
 if(r.st==='pdown'){ // stand up, step to the edge, jump (then the usual hop: land, get up, carry on as infantry)
  if(r.k<r.dl){if(r.d0)passWorld(t,s,r.d0.x,D,r.d0.z,r.d0.yw);return true}const a=ease((r.k-r.dl)/0.35),o=r.d0||{x:q.x,z:q.z,yw:q.yo,hy:0.12};
  const ex=q.x+q.ox*q.e*0.8,ez=q.z+q.oz*q.e*0.8;const x=lerp(o.x,ex,a),z=lerp(o.z,ez,a);const yw=Math.atan2(Math.sin(o.yw)*(1-a)+q.ox*a,Math.cos(o.yw)*(1-a)+q.oz*a);
  if(m){m.position.set(x,D,z);m.rotation.set(0,yw,0);setPose(m,lerp(o.hy,0.62,a),lerp(0.1,0.45,a),lerp(-0.6,-1.2,a),lerp(-0.4,-1.0,a),lerp(-1.2,-0.7,a),lerp(-1.3,0.1,a))}
  passWorld(t,s,x,D,z,yw);if(r.k-r.dl>=0.35){A.stats&&(A.stats.phop=(A.stats.phop||0)+1);A.knockRider(s,null,0,true)}return true}
 return true}
let pmT=0;
function passMgr(dt){const t=A.player;if(!t||t.foot)return;if(!t.pass)t.pass=[];
 for(let i=t.pass.length-1;i>=0;i--){const s=t.pass[i];if(!s.ride||s.ride.t!==t||A.inf.indexOf(s)<0)t.pass.splice(i,1)}
 if(!t.alive)return;t.stopT=Math.abs(t.speed)<0.6?(t.stopT||0)+dt:0;
 pmT-=dt;if(pmT>0)return;pmT=0.4;
 // enemy armour in sight within 250 m counts as engaged
 const E={x:t.pos.x,y:t.pos.y+2.6,z:t.pos.z};t.enemySeen=false;
 for(const o of A.tanks){if(!o.alive||o.team===t.team)continue;const d=Math.hypot(o.pos.x-t.pos.x,o.pos.z-t.pos.z);if(d<250&&los(E,{x:o.pos.x,y:o.pos.y+2,z:o.pos.z})){t.enemySeen=true;break}}
 if(t.enemySeen&&t.pass.length)A.engage(t);
 if(t.enemySeen||t.v.casemate||t.stopT<1.5||(t.passCd||0)>A.time||A.time-(t.engT??-99)<10||t.pass.length>=A.passCap)return;
 const used=t.pass.map(s=>s.ride.seat);const free=[0,1,2].filter(i=>used.indexOf(i)<0);if(!free.length)return;
 let best=null,bd=35;for(const s of A.inf){if(!s.alive||s.ride||s.team!==t.team||s.hold>0.6||s.nest||s.hs||s.entry||s.pc||s.dd||s.gh)continue;const d=Math.hypot(s.x-t.pos.x,s.z-t.pos.z);if(d<bd){bd=d;best=s}}
 if(!best)return;let seat=free[0],sd=1e9;for(const i of free){const q=passSeats(t)[i];const g=toWorld(t.pos.x,t.pos.z,t.yaw,q.x+q.ox*(q.e+0.45),q.z+q.oz*(q.e+0.45));const d=Math.hypot(g[0]-best.x,g[1]-best.z);if(d<sd){sd=d;seat=i}}
 best.ride={t,st:'approach',k:0,pas:true,seat,quiet:t.pass.length>0};best.goal=null;best.hold=0;t.pass.push(best)}
function rearPt(t){const L=t.v.dim.L;return toWorld(t.pos.x,t.pos.z,t.yaw,0.3,-L*0.47-0.5)}
function endRide(s,alive){const r=s.ride,t=r&&r.t;if(t&&t.rider===s){t.rider=null;t.riderCd=A.time+25}dropPass(t,s);s.ride=null;
 if(alive){if(r&&r.m)freeMesh(r.m);if(s.base){s.mesh=s.base;s.mesh.visible=true;s.base=null}s.goal=null;s.hold=0.5}
 else if(r&&r.m){if(s.base){A.scene.remove(s.base);s.base=null}s.mesh=r.m}}
A.knockRider=function(s,from,deadP,hop){const r=s&&s.ride;if(!r||r.st==='fall'||r.st==='getup')return;const t=r.t;
 if(r.st==='approach'){endRide(s,true);return}
 if(t.rider===s){t.rider=null;t.riderCd=A.time+25}dropPass(t,s);
 const dx=s.x-(from?from.x:t.pos.x),dz=s.z-(from?from.z:t.pos.z),dl=Math.hypot(dx,dz)||1;const f=t.forward(),ts=t.alive?t.speed:0;
 r.vx=dx/dl*A.rand(2.5,4)+f.x*ts*0.8;r.vz=dz/dl*A.rand(2.5,4)+f.z*ts*0.8;r.vy=A.rand(2,3.6);r.spin=A.rand(5,9)*(Math.random()<0.5?-1:1);if(hop){const k=1.6/Math.hypot(r.vx,r.vz)||0;r.vx*=k;r.vz*=k;r.vy=2.2;r.spin=0}r.dead=!s.alive||Math.random()<(deadP??0.5);
 r.st='fall';r.k=0;r.yaw=s.yaw;r.rx=0;if(A.stats)A.stats[hop?'hop':'knock']=(A.stats[hop?'hop':'knock']||0)+1;
 if(r.m){r.m.updateMatrixWorld(true);A.scene.attach(r.m);r.m.rotation.order='YXZ';const p=r.m.position;s.x=p.x;s.y=p.y;s.z=p.z;r.m.gun&&(r.m.gun.visible=false)}};
function riderLocal(t){const v=t.v;if(A.RG&&A.RG.useable(t)){const[x,z,h]=A.hatchXZ(t);return {x,y:v.tur.h+(h||0)-0.8,z}}return {x:-v.tur.w*0.28,y:v.tur.h,z:-v.tur.l*0.3}} // rear-left of the roof, kneeling, so he stays under the aim line
function riderWorld(t,s){const v=t.v,Z=t.Z,L=riderLocal(t);const ty=t.yaw+t.tur;const b=toWorld(t.pos.x,t.pos.z,t.yaw,0,Z.turZ);const p=toWorld(b[0],b[1],ty,L.x,L.z);s.x=p[0];s.z=p[1];s.y=t.pos.y+Z.turY+L.y}
function updRider(s,dt){const r=s.ride,t=r.t;r.k+=dt;const m=r.m;
 if(r.st==='approach'){if(!s.alive||!t.alive||Math.abs(t.speed)>(r.pas?1.5:3)||r.k>14){endRide(s,true);return false}
  const g=r.pas?passGoal(t,s,r):rearPt(t);const dx=g[0]-s.x,dz=g[1]-s.z,d=Math.hypot(dx,dz);if(d>0.6){const sp=Math.min(4.6,d/dt);s.x+=dx/d*sp*dt;s.z+=dz/d*sp*dt;s.yaw=Math.atan2(dx,dz)}
  s.y=A.H(s.x,s.z);s.bob+=dt*10;if(s.mesh){s.mesh.position.set(s.x,s.y+Math.abs(Math.sin(s.bob))*0.08,s.z);s.mesh.rotation.set(0,s.yaw,0)}
  if(d<=0.6&&!(r.pas&&r.wp)){r.st=r.pas?'pclimb':'climb';r.k=0;A.stats&&A.stats[r.pas?'pmount':'mount']++;if(r.pas&&A.say&&!r.quiet)A.say(s,'mount',true);if(!A.HEADLESS&&t.mesh){s.base=s.mesh;if(s.base)s.base.visible=false;r.m=poseMesh(s.team,'rider');t.mesh.add(r.m);s.mesh=r.m}}
  return true}
 if(r.st==='fall'){r.vy-=9.8*dt;s.x+=r.vx*dt;s.y+=r.vy*dt;s.z+=r.vz*dt;r.rx+=r.spin*dt;const g=A.H(s.x,s.z);
  if(m){m.position.set(s.x,Math.max(g,s.y),s.z);m.rotation.set(r.rx,r.yaw,0);setPose(m,0.82,0.3,-2.4,-1.8,-0.9,0.6)}
  if(s.y<=g&&r.vy<0){s.y=g;if(r.dead){if(s.alive)A.killInf(s,null,'fell');endRide(s,false);s.deadT=0.4;if(m){m.rotation.set(Math.PI/2,r.yaw,0);setPose(m,0.82,0,-2.8,-0.4,0.2,-0.1)}return false}
   if(!s.alive){endRide(s,false);s.deadT=0.4;return false}r.st='getup';r.k=0;r.rx0=((r.rx%(2*Math.PI))+3*Math.PI)%(2*Math.PI)-Math.PI;
   if(Math.abs(r.rx0)>0.2)r.rx0=Math.sign(r.rx0)*Math.PI/2}return true}
 if(r.st==='getup'){if(!s.alive){endRide(s,false);s.deadT=0.4;return false}const k=ease(r.k/0.9);s.y=A.H(s.x,s.z);
  if(m){m.position.set(s.x,s.y+0.15*(1-k),s.z);m.rotation.set(r.rx0*(1-k),r.yaw,0);setPose(m,lerp(0.82,0.6,Math.sin(k*Math.PI)),0.4*(1-k),-1.2*(1-k),-1.6*(1-k),-0.8*Math.sin(k*Math.PI),0)}
  if(r.k>=0.9){s.yaw=r.yaw;endRide(s,true)}return true}
 // on the tank: knocked off by death, speed or a hit (hits call knockRider directly)
 if(!s.alive){A.knockRider(s,null,1);return true}
 if(!t.alive){A.knockRider(s,null,0.6);return true}
 if(r.pas)return updPass(s,t,r,dt);
 const v=t.v,Z=t.Z,L=v.dim.L,deck=Z.turY,zr=-L*0.47;
 if(r.st==='climb'){ // up the rear plate: reach, pull up with the arms, knee onto the deck, stand (1.2 s)
  const k=r.k;let y,z,lean,aL,aR,lL,lR,hy=0.82;
  if(k<0.4){const a=ease(k/0.4);y=a*0.3;z=zr-0.45;lean=a*0.35;aL=aR=-2.9*a;lL=-1.1*a;lR=0}
  else if(k<0.85){const a=ease((k-0.4)/0.45);y=lerp(0.3,deck-0.45,a);z=lerp(zr-0.45,zr-0.15,a);lean=lerp(0.35,1.0,a);aL=lerp(-2.9,-0.9,a);aR=lerp(-2.9,-1.1,a);lL=lerp(-1.1,-1.5,a);lR=lerp(0,0.4,a)}
  else{const a=ease((k-0.85)/0.35);y=lerp(deck-0.45,deck,a);z=lerp(zr-0.15,zr+0.4,a);lean=lerp(1.0,0.15,a);aL=lerp(-0.9,-0.3,a);aR=lerp(-1.1,-0.3,a);lL=lerp(-1.5,0,a);lR=lerp(0.4,0,a);hy=lerp(0.6,0.82,a)}
  if(m){m.position.set(0.3,y,z);m.rotation.set(0,0,0);setPose(m,hy,lean,aL,aR,lL,lR)}
  const w=toWorld(t.pos.x,t.pos.z,t.yaw,0.3,z);s.x=w[0];s.z=w[1];s.y=t.pos.y+y;s.yaw=t.yaw;
  if(k>=1.2){r.st='step';r.k=0;if(m&&t.tu){t.tu.attach(m);r.p0=m.position.clone();r.y0=m.rotation.y}}return true}
 if(r.st==='step'){ // walk up to the turret roof and take the MG (0.7 s), turret frame
  const a=ease(r.k/0.7),P=riderLocal(t);if(m&&r.p0){m.position.set(lerp(r.p0.x,P.x,a),lerp(r.p0.y,P.y,a)+Math.sin(a*Math.PI)*0.35,lerp(r.p0.z,P.z,a));m.rotation.set(0,lerp(r.y0||0,0,a),0);const s2=Math.sin(a*Math.PI*2);setPose(m,0.78,0.3,-0.6+s2*0.3,-0.6-s2*0.3,-s2*0.8,s2*0.8)}
  riderWorld(t,s);if(r.k>=0.7){r.st='man';r.k=0;r.ly=0;r.mgT=0;r.burst=0;r.pause=A.rand(0.5,1.5);if(m&&m.gun)m.gun.visible=!(A.RG&&A.RG.useable(t))}return true}
 // manning the roof MG until he is killed or the tank dies: near-constant bursts at enemy infantry in sight within ~200 m;
 // with none about, at enemy armour in sight (their vicinity) or into likely positions toward the enemy (suppression)
 riderWorld(t,s);const RG=A.RG&&A.RG.useable(t)?A.RG:null;r.scan=(r.scan||0)-dt;const PH=window.PH,E={x:s.x,y:s.y+1.5,z:s.z};
 if(r.scan<=0){r.scan=0.5;const cand=[];for(const o of A.inf){if(!o.alive||o.team===s.team)continue;const d=Math.hypot(o.x-s.x,o.z-s.z);if(d<PH.riderMgRange)cand.push([d,o])}
  cand.sort((a,b)=>a[0]-b[0]);let b=null;for(let i=0;i<Math.min(3,cand.length);i++){const o=cand[i][1];if(A.seesFoe(E,o)){b=o;break}}
  if(b){r.mode='inf';r.tgt=b}else{r.tgt=null;
   if(r.mode==='inf')r.mode=null;let tk=null,td=PH.riderTankRange;
   for(const o of A.tanks){if(!o.alive||o.team===s.team)continue;const d=Math.hypot(o.pos.x-s.x,o.pos.z-s.z);if(d<td&&A.los(E,{x:o.pos.x,y:o.pos.y+1.6,z:o.pos.z})){td=d;tk=o}}
   if(tk){if(r.mode!=='tank'||r.tk!==tk||A.time>(r.apT||0)){r.mode='tank';r.tk=tk;r.apT=A.time+A.rand(1.5,3);const a=Math.random()*6.283,rr=A.rand(1.5,5);r.ap={x:tk.pos.x+Math.sin(a)*rr,z:tk.pos.z+Math.cos(a)*rr,y:0};r.ap.y=Math.max(A.H(r.ap.x,r.ap.z)+0.5,tk.pos.y+A.rand(0.4,2))}}
   else if(r.mode!=='sup'||A.time>(r.apT||0)){r.mode=null;r.tk=null; // suppress a likely spot: hedge or tree line toward the next enemy point / their HQ
    const P=A.M.points;let gx,gz,gd=1e9;for(const p of P){if(p.owner===s.team)continue;const d=Math.hypot(p.x-s.x,p.z-s.z);if(d<gd){gd=d;gx=p.x;gz=p.z}}
    if(gx===undefined){const h=A.M.hq[s.team==='US'?'GER':'US'];gx=h[0];gz=h[1]}
    const base=Math.atan2(gx-s.x,gz-s.z);for(let k=0;k<3;k++){const a=base+A.rand(-0.7,0.7),rr=A.rand(60,170);const x=s.x+Math.sin(a)*rr,z=s.z+Math.cos(a)*rr;const y=A.H(x,z)+A.rand(0.4,1.4);
     if(A.los(E,{x,y:y+0.6,z})){r.mode='sup';r.ap={x,y,z};r.apT=A.time+A.rand(4,8);break}}
    if(!r.mode)r.apT=A.time+1}}}
 const tg=r.mode==='inf'&&r.tgt&&r.tgt.alive?r.tgt:null;if(r.mode==='inf'&&!tg){r.mode=null;r.scan=0}
 const ap=tg?{x:tg.x,y:tg.y+0.9,z:tg.z}:(r.mode==='tank'||r.mode==='sup')?r.ap:null;
 const ty=t.yaw+t.tur;let want=ap?Math.atan2(ap.x-s.x,ap.z-s.z)-ty:0;want=Math.atan2(Math.sin(want),Math.cos(want));
 r.ly+=A.clamp(Math.atan2(Math.sin(want-r.ly),Math.cos(want-r.ly)),-2.8*dt,2.8*dt);s.yaw=ty+r.ly;
 let firing=ap&&Math.abs(Math.atan2(Math.sin(want-r.ly),Math.cos(want-r.ly)))<0.12;if(RG&&ap){firing=RG.rider(t,s,ap,dt);r.ly=t.rgY||0;s.yaw=ty+r.ly}
 if(m){m.rotation.set(0,r.ly,0);const j=firing&&r.burst>0?Math.sin(A.time*60)*0.03:0;if(RG)RG.grip(m,t);else setPose(m,0.5,0.22+j,-1.35+j,-1.45-j,-1.3,0.95)}
 if(firing){if(r.burst<=0){r.pause-=dt;if(r.pause<=0){if(tg){r.burst=Math.floor(A.rand(6,13));r.pause=A.rand(0.5,1.4)}else{r.burst=Math.floor(A.rand(4,10));r.pause=A.rand(1,3)}}}
  else{r.mgT-=dt;if(r.mgT<=0&&RG){r.mgT=RG.has(t).rof;r.burst--;RG.riderShot(t,s,ap,tg?0.02:r.mode==='tank'?0.035:0.05);A.stats&&(A.stats.rshots=(A.stats.rshots||0)+1)}
   else if(r.mgT<=0){r.mgT=0.11;r.burst--;const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);const p=new T.Vector3(s.x+sn*1.45,s.y+0.95,s.z+c*1.45);
    const sp=tg?0.02:r.mode==='tank'?0.035:0.05;const d=new T.Vector3(ap.x-p.x,ap.y-p.y,ap.z-p.z).normalize();d.x+=A.rand(-sp,sp);d.y+=A.rand(-0.4,0.6)*sp;d.z+=A.rand(-sp,sp);d.normalize();
    const sh=A.spawnShell(t,p,d.multiplyScalar(820),'MG',8);sh.rider=s;A.stats&&(A.stats.rshots=(A.stats.rshots||0)+1,A.stats['r_'+(tg?'inf':r.mode)]=(A.stats['r_'+(tg?'inf':r.mode)]||0)+1);
    if(!A.HEADLESS)A.muz(p.x,p.y,p.z,ap.x-p.x,ap.z-p.z,0.05,0.45);if(window.SFX){if(t.team==='GER'&&A.era!=='vn')SFX.infMg(p,s,r.burst);else if(Math.random()<0.8)SFX.mg(p,false)}}}}
 else r.burst=0;
 return true}
// ---------- capture points (warfare style: only the next point along your line) ----------
A.initPoints=function(){const M=A.M;const aT=M.a_side==='ger'?'GER':'US',bT=aT==='US'?'GER':'US';A.homeIdx={[aT]:0,[bT]:2};
 const ringOnGround=(g,p)=>{const q=g.attributes.position;for(let k=0;k<q.count;k++)q.setY(k,A.H(p.x+q.getX(k),p.z+q.getZ(k))-p.y);return g};
 M.points.forEach((p,i)=>{p.owner=null;p.prog=0;p.y=A.H(p.x,p.z);
  if(!A.HEADLESS){const fl=new T.Group();const pole=new T.Mesh(new T.CylinderGeometry(0.08,0.08,9,4),A.mat(0x4a4540));pole.position.y=4.5;fl.add(pole);if(A.propAdd)A.propAdd(fl);
   const fg=new T.Mesh(new T.BoxGeometry(0.05,1.2,2),A.mat(0xffffff,{basic:1}));fg.position.set(0,8.3,1);fl.add(fg);p.flag=fg;
   const ring=new T.Mesh(ringOnGround(new T.RingGeometry(43.5,44.5,96).rotateX(-Math.PI/2),p),A.mat(0xffffff,{basic:1,op:0.5,side:1}));ring.position.y=0.3;fl.add(ring);p.ring=ring;
   fl.position.set(p.x,p.y,p.z);A.scene.add(fl)}})};
A.canCapture=function(team,i){const P=A.M.points;if(P[i].owner===team)return false;const h=A.homeIdx[team],dir=h===0?1:-1;const prev=i-dir;if(prev<0||prev>2)return true;return P[prev].owner===team};
A.updatePoints=function(dt){const P=A.M.points;
 P.forEach((p,i)=>{let us=0,ger=0;for(const t of A.tanks)if(t.alive&&Math.hypot(t.pos.x-p.x,t.pos.z-p.z)<45){if(t.team==='US')us+=3;else ger+=3}
  for(const s of A.inf)if(s.alive&&Math.hypot(s.x-p.x,s.z-p.z)<45){if(s.team==='US')us++;else ger++}
  {const m=A.footMe&&A.footMe();if(m&&m.gunKind!=='cam'&&Math.hypot(m.pos.x-p.x,m.pos.z-p.z)<45){if(m.team==='US')us+=3;else ger+=3}} // the player on foot takes a point like a tank does
  p.us=us;p.ger=ger;let rate=0;
  if(us>ger&&(p.owner==='US'||A.canCapture('US',i)))rate=0.035;else if(ger>us&&(p.owner==='GER'||A.canCapture('GER',i)))rate=-0.035;
  p.prog=A.clamp(p.prog+rate*dt,-1,1);const was=p.owner;if(p.prog>=1)p.owner='US';else if(p.prog<=-1)p.owner='GER';else if(p.owner==='US'&&p.prog<0.5)p.owner=null;else if(p.owner==='GER'&&p.prog>-0.5)p.owner=null;
  if(was!==p.owner&&p.owner){A.bank[p.owner]=(A.bank[p.owner]||0)+1;if(p.owner===A.playerTeam)A.myPoints++}
  if(was!==p.owner&&A.onPoint)A.onPoint(p,was);if(was!==p.owner&&p.owner&&A.chatterEvent)A.chatterEvent("cap",p.x,p.z);
  if(p.flag){p.flag.material=A.mat(p.owner==='US'?0x6e9de0:p.owner==='GER'?0xe05a4a:0xdedad0,{basic:1})}})};
// ---------- bots ----------
const ROSTER_WW2={US:['m4','m4','m4','j76','j75','m5','grey','m105'],GER:['pz4','pz4','pz4','panther','tiger','luchs','puma','brumm','pz3n']};
A.era=A.era||'ww2';
A.botRoster=()=>{const R0=botRoster0(),b=A.M&&A.M.bots;return b&&A.era!=='vn'?Object.assign({},R0,b):R0}; // a map can name its own computer tanks
const botRoster0=()=>{const R=(window.BOT_ROSTERS_BY_ERA&&window.BOT_ROSTERS_BY_ERA[A.era])||ROSTER_WW2;if(A.axis==='JPN'&&A.era!=='vn'&&R.JPN)return {US:R.PAC,GER:R.JPN};return (A.allies==='UK'||A.allies==='SOV'||A.allies==='AUS')&&R[A.allies]?{US:R[A.allies],GER:R.GER}:R}; // British / Soviet maps: the Allied pool is that nation's
A.eraDefault=team=>{const d=window.ERA_DEFAULT&&window.ERA_DEFAULT[A.era];if(A.axis==='JPN'&&A.era!=='vn')return team==='US'?'m4a3':'shinhoto';if(team==='US'&&A.allies==='UK')return d&&d.UK||'cromwell';if(team==='US'&&A.allies==='SOV')return d&&d.SOV||'t34';if(team==='US'&&A.allies==='AUS'&&A.era==='vn')return d&&d.AUS||'centurion';return d&&d[team]||(team==='US'?'m4':'pz4')};
A.pickBot=team=>{const R=A.botRoster()[team];let k=R[Math.floor(Math.random()*R.length)];const c=window.vehCost(k);
 if(c>0){if((A.bank[team]||0)>=c)A.bank[team]-=c;else k=A.eraDefault(team)}return k};
A.spawnTank=function(key,team,isPlayer,slot){const hq=A.M.hq[team];const enemy=A.M.hq[team==='US'?'GER':'US'];const yaw=Math.atan2(enemy[0]-hq[0],enemy[1]-hq[1]);
 const a=(slot||0)*1.3;const x=hq[0]+Math.cos(a)*14*(1+((slot||0)%3)),z=hq[1]+Math.sin(a)*14*(1+((slot||0)%3));const t=new A.Tank(key,team,isPlayer,x,z,yaw);t.slot=slot;if(A.aiPaint)A.aiPaint(t);clearStart(t);A.tanks.push(t);return t}; // camos.js: camo and markings that fit the map
// a start position up against a house (some house arrangements on Tobruk and Stalingrad): the nearest free spot instead
function clearStart(t){const free=(x,z)=>{const g=A.H(x,z);if(Math.abs(x)>A.HALF-10||Math.abs(z)>A.HALF-10||A.isWater(x,z))return false;A.solidsNear(x,z,t.r+3,tmp2);for(const o of tmp2)if(o.alive!==false&&o.y+o.hy-g>1&&A.circleBox(x,z,t.r,g,o))return false;return !A.tanks.some(q=>q.alive&&Math.hypot(q.pos.x-x,q.pos.z-z)<q.r+t.r+1)};
 const x=t.pos.x,z=t.pos.z;if(A.range||!A.M||free(x,z))return;for(let r=3;r<=36;r+=3)for(let i=0;i<12;i++){const a=i*Math.PI/6,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(free(X,Z)){t.pos.x=X;t.pos.z=Z;t.pos.y=A.H(X,Z);if(t.sync)t.sync();return}}}
function los(a,b){ // terrain, buildings and smoke between two points; a single tree trunk hides no tank
 if(A.smokes.length&&A.smokeBlocks(a,b))return false;
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=Math.hypot(dx,dy,dz);const n=Math.ceil(L/12);
 for(let i=1;i<n;i++){const k=i/n;const x=a.x+dx*k,y=a.y+dy*k,z=a.z+dz*k;if(A.H(x,z)>y)return false}
 const g=A.bigOnly;A.bigOnly=true;const w=A.wallHit(a.x,a.y,a.z,b.x,b.y,b.z);A.bigOnly=g;return w<0||w>L-0.3}
A.los=los;
function ballisticPitch(dist,dh,v){ // low-arc elevation to hit a point dist away, dh higher
 const g=9.81,v2=v*v,r=v2*v2-g*(g*dist*dist+2*dh*v2);if(r<0)return 45*D2R;return Math.atan((v2-Math.sqrt(r))/(g*dist))}
A.ballisticPitch=ballisticPitch;
function feelBlocked(t,ang,reach){ // a building along a heading, sampled at three distances with the tank's width
 for(const k of[0.35,0.7,1]){const L=t.r+1+(reach-t.r-1)*k;if(L<=0)continue;const x=t.pos.x+Math.sin(ang)*L,z=t.pos.z+Math.cos(ang)*L;
  A.solidsNear(x,z,t.r+6,tmp2);for(const o of tmp2)if(o.kind!=='wall'&&A.circleBox(x,z,t.r*0.85,t.pos.y,o))return true}return false}
function spawnExit(t,g){ // own HQ only: the cover rows sit 50-84 m out, |lateral| < 32; the open lanes run past both ends
 const h=A.M.hq[t.team],e=A.M.hq[t.team==='US'?'GER':'US'];const a=Math.atan2(e[0]-h[0],e[1]-h[1]),fx=Math.sin(a),fz=Math.cos(a);
 const px=t.pos.x-h[0],pz=t.pos.z-h[1],bA=px*fx+pz*fz,bL=px*fz-pz*fx,qx=g[0]-h[0],qz=g[1]-h[1],gA=qx*fx+qz*fz,gL=qx*fz-qz*fx;
 let side=Math.sign(bL)||Math.sign(gL)||1;const pt=(al,la)=>[h[0]+fx*al+fz*la,h[1]+fz*al-fx*la];
 const pick=(al)=>{let p=pt(al,side*46);if(A.isWater(p[0],p[1])){side=-side;p=pt(al,side*46);if(A.isWater(p[0],p[1]))return null}return p};
 if(gA>90&&bA<92&&bA>-30&&Math.abs(bL)<90){if(Math.abs(bL)<40)return pick(A.clamp(bA+6,44,96));return pick(98)}
 if(gA<52&&Math.abs(gL)<40&&bA>=48&&bA<130&&Math.abs(bL)<90){if(Math.abs(bL)>=40)return pick(42);return pick(bA>84?94:A.clamp(bA,44,94))}
 return null}
// steering shared by the tank bots and the Vietnam APCs: goal / flank waypoint / unstick detour, feelers, parking, reversing out when stuck
function driveBot(t,dt,engaging){const b=t.bot,v=t.v;
 if(b.det&&(A.time>b.det[2]||Math.hypot(b.det[0]-t.pos.x,b.det[1]-t.pos.z)<6))b.det=null;
 if(b.wp&&Math.hypot(b.wp[0]-t.pos.x,b.wp[1]-t.pos.z)<18)b.wp=null;
 if(b.goal&&!t.immobile&&t.repairT<=0){
  // steer for: an unstick detour, the flank waypoint, or the goal; out of our own spawn through the open lanes at the ends of the cover rows
  let g=b.det||b.wp||b.goal;if(A.inside&&!A.range){const q=A.inside(g[0],g[1],8);g[0]=q[0];g[1]=q[1]} // computer crews keep inside the marker posts
  const ex=b.det?null:spawnExit(t,g);if(ex)g=ex;else if(A.nav&&!b.det)g=A.nav.toward(t,g);
  const dist=Math.hypot(g[0]-t.pos.x,g[1]-t.pos.z);let want=Math.atan2(g[0]-t.pos.x,g[1]-t.pos.z);
  // keep some room from friends and wrecks instead of nosing into them
  let ux=Math.sin(want),uz=Math.cos(want);for(const o of A.tanks){if(o===t||(o.alive&&o.team!==t.team))continue;const ox=t.pos.x-o.pos.x,oz=t.pos.z-o.pos.z,od=Math.hypot(ox,oz);
   if(od<16&&od>0.1&&(ox*ux+oz*uz)<od*0.3){const k=(16-od)/16*1.1;ux+=ox/od*k;uz+=oz/od*k}}
  want=Math.atan2(ux,uz);
  // obstacle feelers (buildings), refreshed a few times a second, sticking to one side so they don't flip-flop
  b.feelT=(b.feelT||0)-dt;if(b.feelT<=0){b.feelT=0.15;const reach=Math.min(t.r+11,dist+2);const pref=b.dev>0?1:b.dev<0?-1:(t.slot%2?1:-1);b.dev=0;
   for(const off of[0,0.45,0.9,1.4,2.0,2.6]){if(!feelBlocked(t,want+off*pref,reach)){b.dev=off*pref;break}if(off&&!feelBlocked(t,want-off*pref,reach)){b.dev=-off*pref;break}if(off===2.6)b.dev=2.6*pref}}
  want+=b.dev||0;
  const dy=Math.atan2(Math.sin(want-t.yaw),Math.cos(want-t.yaw));
  const arrive=b.curRole==='hold'||b.curRole==='support'?7:10;
  if(g===b.goal){if(dist<arrive)b.atGoal=true;else if(dist>arrive*2.5)b.atGoal=false}else b.atGoal=false;
  // parked at the goal: face the enemy side and stay put (hull toward the threat), don't wander
  if(b.atGoal&&!b.flank&&!b.retreat){const e=A.M.hq[t.team==='US'?'GER':'US'];const tgt=b.target?b.target.pos:{x:e[0],z:e[1]};const fy=Math.atan2(tgt.x-t.pos.x,tgt.z-t.pos.z);const dd=Math.atan2(Math.sin(fy-t.yaw),Math.cos(fy-t.yaw));t.steer=Math.abs(dd)>0.35?A.clamp(dd*2,-1,1):0;t.throttle=0}
  else{t.steer=A.clamp(dy*2,-1,1);let thr=Math.abs(dy)>1.2?0.25:engaging&&v.cls!=='Light'&&v.cls!=='Recon'?0.35:0.9;
   if(dist<40&&Math.abs(dy)>0.35)thr=Math.min(thr,0.3); // tight turn close to the spot: slow down rather than orbit it
   t.throttle=thr}}
 else{t.throttle=0;if(!b.goal)t.steer=0;if(!b.goal&&!t.immobile)b.think=Math.min(b.think,0.15)}
 if(v.cls==='SPA'&&engaging)t.throttle=0;
 // stuck: back off, swinging toward the clearer side, then take a short detour that way
 b.stuck=(b.stuck||0)+(t.throttle>0.2&&Math.abs(t.speed)<0.4?dt:-dt);b.stuck=Math.max(0,b.stuck);b.stuckN=Math.max(0,(b.stuckN||0)-dt/25);
 if(b.stuck>2){b.stuck=0;b.stuckN++;const l=feelBlocked(t,t.yaw-1.2,16),r=feelBlocked(t,t.yaw+1.2,16);const sd=l&&!r?1:r&&!l?-1:(Math.random()<0.5?1:-1);
  const a=t.yaw+sd*1.3;const dx=t.pos.x+Math.sin(a)*20,dz=t.pos.z+Math.cos(a)*20;b.det=[dx,dz,A.time+8];b.rev=1.4;b.revSteer=-sd;
  if(b.stuckN>3){b.stuckN=0;b.goal=null;b.goalKey=null;b.flank=false;b.wp=null}}
 if(b.rev>0){b.rev-=dt;t.throttle=-1;t.steer=b.revSteer||1}
 if(t.repairT>0||t.immobile){t.throttle=0;t.steer=0}
}
// the nearest enemy soldier a tank can see, out of the closest few and the one it is on; then for 1.5 s the place where it lost him
const _mf=[];function manFor(t,b){const E={x:t.pos.x,y:t.pos.y+2.4,z:t.pos.z},old=b.infT;_mf.length=0;
 for(const s of A.inf){if(!s.alive||s.team===t.team)continue;const d=Math.hypot(s.x-t.pos.x,s.z-t.pos.z);if(d>=200)continue;if(_mf.length<6)_mf.push([d,s]);else{let w=0;for(let i=1;i<6;i++)if(_mf[i][0]>_mf[w][0])w=i;if(d<_mf[w][0])_mf[w]=[d,s]}}
 _mf.sort((a,c)=>a[0]-c[0]);for(const q of _mf)if(A.seesFoe(E,q[1])){b.infAt={x:q[1].x,y:q[1].y,z:q[1].z,spot:A.time};return q[1]}
 if(old&&!old.spot&&!old.foot&&old.alive&&A.seesFoe(E,old)){b.infAt={x:old.x,y:old.y,z:old.z,spot:A.time};return old}
 return old&&b.infAt&&A.time-b.infAt.spot<1.5?b.infAt:null}
A.updateBot=function(t,dt){const b=t.bot;if(!t.alive)return;const v=t.v;
 b.think=(b.think||0)-dt;b.aimErr=b.aimErr??A.rand(0.76,1.61);
 if(b.think<=0){b.think=A.rand(0.4,0.8);
  // roles: by slot, two push the next point, one flanks it, one holds the point we own nearest the fight; SPAs support from behind
  if(!b.role)b.role=v.cls==='SPA'&&!v.lob?'support':(['push','push','flank','hold','push'][(t.slot||0)%5]);
  const P=A.M.points;const order=A.homeIdx[t.team]===0?[0,1,2]:[2,1,0];let ai=-1;for(const i of order){if(P[i].owner!==t.team){ai=i;break}}
  const att=ai>=0?P[ai]:null;let held=null;for(const i of order){if(P[i].owner===t.team)held=P[i];if(i===ai)break}
  // if nothing to attack, or the point we hold is under threat, defend it
  let role=b.role;if(!att)role='hold';if(held&&role!=='support'){const theirs=t.team==='US'?held.ger:held.us,ours=t.team==='US'?held.us:held.ger;if(theirs>ours&&theirs>0)role='push_def'}
  const obj=role==='hold'?(held||att):role==='push_def'?held:att;
  if(b.retreat&&((b.goal&&!(t.fixWait>0)&&Math.hypot(b.goal[0]-t.pos.x,b.goal[1]-t.pos.z)<20)||t.hp.hull>=v.hp.hull*0.5)){b.retreat=false;b.goalKey=null;b.goal=null}
  if(b.retreat&&!b.goal){const hq=A.M.hq[t.team];b.goal=[hq[0]+A.rand(-30,30),hq[1]+A.rand(-30,30)]}
  b.flankCd=Math.max(0,(b.flankCd||0)-0.6);
  const key=role+':'+(obj?obj.name:'');
  if(!b.retreat&&!b.flank&&obj&&(b.goalKey!==key||!b.goal)){b.goalKey=key;b.goalObj=obj;b.wp=null;b.atGoal=false;const hq=A.M.hq[t.team];
   const dx=hq[0]-obj.x,dz=hq[1]-obj.z,dl=Math.hypot(dx,dz)||1,hx=dx/dl,hz=dz/dl;
   if(role==='support'){const r=A.rand(200,300);b.goal=[obj.x+hx*r+A.rand(-40,40),obj.z+hz*r+A.rand(-40,40)]}
   else if(role==='hold'&&obj===held){ // overwatch: 45-70 m on our side of the point, tucked behind a building if one is near
    const r=A.rand(45,70),side=A.rand(-30,30);let gx=obj.x+hx*r-hz*side,gz=obj.z+hz*r+hx*side;A.solidsNear(gx,gz,35,tmp2);let bs=null,bd2=1e9;
    for(const o of tmp2){if(o.hy<1.2)continue;const d=Math.hypot(o.x-gx,o.z-gz);if(d<bd2){bd2=d;bs=o}}
    if(bs){const ox=obj.x-bs.x,oz=obj.z-bs.z,ol=Math.hypot(ox,oz)||1;gx=bs.x-ox/ol*(bs.r+6);gz=bs.z-oz/ol*(bs.r+6)}b.goal=[gx,gz]}
   else{const a=(t.slot||0)*1.257+A.rand(-0.4,0.4),r=A.rand(10,28);b.goal=[obj.x+Math.cos(a)*r,obj.z+Math.sin(a)*r];
    if(role==='flank'){const s=(t.slot%2?1:-1)*A.rand(90,140);const wx=obj.x+hx*90-hz*s,wz=obj.z+hz*90+hx*s;if(!A.isWater(wx,wz))b.wp=[wx,wz]}}
   if(A.isWater(b.goal[0],b.goal[1]))b.goal=[obj.x,obj.z]}
  b.curRole=role;
  // target: nearest visible enemy tank
  let best=null,bd=(v.lob||v.flame?v.range||250:v.cls==='SPA'?420:360)*(A.sightK?A.sightK(t):1);
  for(const o of A.tanks){if(!o.alive||o.team===t.team||A.inSpawn(o))continue;let d=t.pos.distanceTo(o.pos)*(o.isPlayer?0.5:1)*(o.v.apc?1.8:1)*(A.litK?A.litK(o):1);if(d<bd&&A.brain)d*=A.brain.weigh(t,o);if(d<bd){const a=t.pos.clone();a.y+=2.4;const c=o.pos.clone();c.y+=1.4;if(los(a,c)){bd=d;best=o}}}
  if(A.era!=='vn'&&best&&b.target&&best!==b.target&&b.target.alive&&!A.inSpawn(b.target)&&!best.isPlayer){const o=b.target,d=t.pos.distanceTo(o.pos);if(d<bd*1.5&&d<360){const a=t.pos.clone();a.y+=2.4;const c=o.pos.clone();c.y+=1.4;if(los(a,c))best=o}} // stay on the tank we are already aiming at unless another is much closer
  if(best)b.lastSeen=[best.pos.x,best.pos.z,A.time];
  if(best!==b.target){b.target=best;b.lock=0;b.ex=null}
  if(!b.ex||A.time-b.exT>0.6){b.ex=[A.rand(-1,1),A.rand(-1,1)];b.exT=A.time}
  // badly hurt: pull back toward the HQ to stay alive
  if(t.hp.hull<v.hp.hull*0.3&&!b.retreat){b.retreat=true;b.flank=false;b.wp=null;const hq=A.M.hq[t.team];b.goal=[hq[0]+A.rand(-30,30),hq[1]+A.rand(-30,30)];}
  // can't pen the face they show me: swing round to their side
  else if(best&&v.cls!=='SPA'&&!b.retreat&&role!=='hold'){const o=best;const toMe=Math.atan2(t.pos.x-o.pos.x,t.pos.z-o.pos.z);const rel=Math.atan2(Math.sin(toMe-o.yaw),Math.cos(toMe-o.yaw));
   const face=Math.abs(rel)<0.8?0:Math.abs(rel)>2.4?3:(rel>0?2:1);const dOf=t.pos.distanceTo(o.pos);
   if(!(A.REAL&&A.REAL.on?A.REAL.can(t,o,face):A.ARC&&A.ARC.on()?A.ARC.can(t,o,face):o.v.pen[face].indexOf(t.classLetter())>=0)&&b.flankCd<=0&&dOf<260){
    if(!b.flank||A.time-b.flankRe>7){const side=rel>=0?1:-1;const a=o.yaw+side*Math.PI/2;const r=A.clamp(dOf*0.8,50,140);
     const gx=o.pos.x+Math.sin(a)*r,gz=o.pos.z+Math.cos(a)*r;if(!A.isWater(gx,gz)){b.goal=[gx,gz];b.flankRe=A.time;if(!b.flank)b.flankT0=A.time;b.flank=true;b.atGoal=false;b.wp=null}}
    if(b.flank&&A.time-b.flankT0>22){b.flank=false;b.flankCd=30;b.goal=null;b.goalKey=null}} // gave up: hold and aim for the tracks
   else if(b.flank){b.flank=false;b.goal=null;b.goalKey=null}}
  else if(b.flank&&(!best||role==='hold')){b.flank=false;b.goal=null;b.goalKey=null}
  const ft=A.footThreat&&A.footThreat(t,best);if(ft){b.target=null;b.infT=ft}
  else if(!best)b.infT=manFor(t,b);else b.infT=null}
 // tracks or engine knocked out while someone is shooting at me: smoke first, then fix it behind the screen
 
 if((t.immobile||t.hp.track<=0||t.hp.hull<v.hp.hull*0.45)&&!b.target&&t.startRepair()){}
 if(t.repairT>0){t.throttle=0;t.steer=0}
 const engaging=b.target&&t.pos.distanceTo(b.target.pos)<(v.lob?(v.range||250)*0.95:v.flame?v.range*0.7:v.cls==='SPA'?400:230);
 driveBot(t,dt,engaging);
 // a gun fixed in the hull (Brummbar): the driver has to point the whole tank at the target
 if(v.casemate&&(b.target||b.infT)&&!b.retreat&&!t.immobile&&t.repairT<=0&&!(b.rev>0)){const o=b.target?b.target.pos:b.infT,a=Math.atan2(o.x-t.pos.x,o.z-t.pos.z)-t.yaw,dd=Math.atan2(Math.sin(a),Math.cos(a));
  if(b.target||Math.abs(dd)<1){t.throttle=0;t.steer=Math.abs(dd)>0.05?A.clamp(dd*2,-1,1):0}}
 // aim and fire
 t.mg=false;if(v.flame&&b.flM>A.time&&t.canFireMain())t.fireMain(); // a burn lasts at least a second and a half
 if(b.target&&(!b.target.alive||A.inSpawn(b.target)))b.target=null;
 if(A.rocketAI&&A.rocketAI(t,b,dt)){} // calliope.js
 else if(b.target){const o=b.target;const d=t.pos.distanceTo(o.pos);b.lock+=dt;const ex=b.ex||[0,0];
  // aim point: hull centre, or tracks if my class can't pen the face they show me
  const toMe=Math.atan2(t.pos.x-o.pos.x,t.pos.z-o.pos.z);let rel=Math.atan2(Math.sin(toMe-o.yaw),Math.cos(toMe-o.yaw));const face=Math.abs(rel)<0.8?0:Math.abs(rel)>2.4?3:(rel>0?2:1);
  const canPen=A.REAL&&A.REAL.on?A.REAL.can(t,o,face):A.ARC&&A.ARC.on()?A.ARC.can(t,o,face):o.v.pen[face].indexOf(t.classLetter())>=0;let ay=o.v.pct?A.clamp(1.2+o.Z.turY-M48TUR,0.9,1.4):1.2;if(!canPen)ay=0.5;
  const sp=!canPen&&A.ARC?A.ARC.aimSpot(t,o,face,d):null;if(sp)ay=sp.y;const mvA=A.RSTATS.mv(t,'AP'),tx=o.pos.x+(sp?sp.x:0)+o.forward().x*o.speed*d/mvA,tz=o.pos.z+(sp?sp.z:0)+o.forward().z*o.speed*d/mvA;
  // aim error is held for ~0.6 s and shrinks as the gunner settles (same spread as before, no per-frame twitch)
  const err=b.aimErr*Math.max(1.2,1.3-b.lock*0.4);t.aimYaw=Math.atan2(tx-t.pos.x,tz-t.pos.z)+ex[0]*err*0.004*(1+d/400);
  const mz=t.muzzleWorld();t.ammo=t.apLeft<=0&&t.heLeft>0&&(v.cls==='SPA'||o.v.cls==='Recon')?'HE':'AP'; // AP for tanks; HE only when AP is gone and it can still hurt
  t.aimPitch=ballisticPitch(d,o.pos.y+ay-mz.p.y,t.ammo==='HE'&&v.heMv||mvA)+ex[1]*err*0.0025*(1+d/300);
  const yawErr=Math.abs(Math.atan2(Math.sin(t.aimYaw-t.yaw-t.tur),Math.cos(t.aimYaw-t.yaw-t.tur)));
  // don't fire through a friend or a wreck in the line
  let clear=true;for(const f of A.tanks){if(f===t||f===o||(f.alive&&f.team!==t.team))continue;const fx=f.pos.x-t.pos.x,fz=f.pos.z-t.pos.z;const along=fx*Math.sin(t.aimYaw)+fz*Math.cos(t.aimYaw);
   if(along>0&&along<d){const side=Math.abs(fx*Math.cos(t.aimYaw)-fz*Math.sin(t.aimYaw));if(side<f.r+1.2){clear=false;break}}}
  if(v.flame){const on=b.flH>A.time,pe=Math.abs(t.aimPitch-t.pitchH-t.pitch);if(clear&&d<v.range*0.92&&b.lock>1.2&&yawErr<(on?0.35:0.03)&&pe<(on?0.12:0.02)){if(!on&&t.reloadT<=0){b.flH=A.time+A.rand(2.5,5);b.flM=A.time+1.5}if(t.canFireMain())t.fireMain()}} // once lit, the gunner stays on the trigger and sweeps after the target
  else if(clear&&yawErr<0.02&&Math.abs(t.aimPitch-t.pitchH-t.pitch)<0.012&&b.lock>1.2&&(!v.lob||d<(v.range||250))&&t.canFireMain())t.fireMain()}
 else if(b.infT){if(!b.infT.spot&&A.time>(b.infN||0)){b.infN=A.time+0.25;const q=b.infT;if(A.seesFoe({x:t.pos.x,y:t.pos.y+2.4,z:t.pos.z},q)){const p=q.foot?q.pos:q;b.infAt={x:p.x,y:p.y,z:p.z,spot:A.time}}else if(b.infAt&&A.time-b.infAt.spot<1.5)b.infT=b.infAt}const s=b.infT;const d=Math.hypot(s.x-t.pos.x,s.z-t.pos.z);t.aimYaw=Math.atan2(s.x-t.pos.x,s.z-t.pos.z);const mz=t.muzzleWorld();t.aimPitch=v.heMv&&d>60&&t.heLeft>0&&(!s.foot||s.alive&&A.footHe(t))?ballisticPitch(d,s.y+0.8-mz.p.y,v.heMv):Math.atan2(s.y+0.8-mz.p.y,d);
  const yawErr=Math.abs(Math.atan2(Math.sin(t.aimYaw-t.yaw-t.tur),Math.cos(t.aimYaw-t.yaw-t.tur)));if(yawErr<0.05&&d<220&&(!s.foot||s.alive&&A.footMg(t)))t.mg=true;
  if(v.flame){if(d<v.range*0.9&&(!s.foot||A.footMg(t))){t.aimPitch=ballisticPitch(d,s.y+0.6-mz.p.y,v.mv);if(yawErr<(b.flH>A.time?0.35:0.12)&&t.canFireMain()){if(!(b.flH>A.time)){b.flH=A.time+A.rand(2.5,5);b.flM=A.time+1.5}t.fireMain()}}}
  else if((!s.foot||s.alive&&A.footHe(t))&&d>60&&d<300&&t.heLeft>0&&!s.spot&&yawErr<0.03&&Math.random()<dt*0.2){t.ammo='HE';t.fireMain();t.ammo='AP'}}
 else{t.aimYaw=A.era==='vn'?t.yaw:watchYaw(t);t.aimPitch=t.pitchH}};
// nothing in sight: keep the turret on the nearest enemy a friend has in sight, else where we last saw one, else on the way the enemy comes from
function watchYaw(t){const b=t.bot;if(b.watchT>A.time&&b.watchT<A.time+1)return b.watch;b.watchT=A.time+0.5;let bd=450,o=null;
 for(const f of A.tanks){const e=f.alive&&f.team===t.team&&f.bot&&f.bot.target;if(!e||!e.alive)continue;const d=t.pos.distanceTo(e.pos);if(d<bd){bd=d;o=e.pos}}
 if(!o&&b.lastSeen&&A.time-b.lastSeen[2]<12)o={x:b.lastSeen[0],z:b.lastSeen[1]};
 if(!o){const e=A.M.hq[t.team==='US'?'GER':'US'],g=b.goalObj;o=g&&!b.retreat&&Math.hypot(g.x-t.pos.x,g.z-t.pos.z)>90?g:{x:e[0],z:e[1]}}
 return b.watch=Math.atan2(o.x-t.pos.x,o.z-t.pos.z)}
// ---------- Vietnam APCs (A.era==='vn' only; bot-driven, never the player's) ----------
// Each side keeps 1-2 (PH.apc.perSide), never more than PH.apc.max on the map (phones). An APC drives up from its HQ toward the front
// point, parks short of it behind cover, drops a squad through the normal infantry code (that side's look), then stays and gives fire
// support with its MGs on infantry and crews (on armour the rounds only spark). Shot at by a tank it reverses off and takes a spot further back.
// Damage: v.take in data.js. A tank shell needs one hit from the side or rear, two from the front. Respawns PH.apc.respawn s after.
A.apc={on:false,slots:[],pool:null,spawned:0,drops:0,men:0};
A.apcInit=function(){const P=window.PH.apc,B=window.APC_BY_ERA;A.apc.slots=[];A.apc.spawned=A.apc.drops=A.apc.men=0;A.apc.on=!!(P&&B&&B[A.era]&&!A.range&&A.M);if(!A.apc.on)return;
 const n=()=>P.perSide[0]+Math.floor(Math.random()*(P.perSide[1]-P.perSide[0]+1));let nU=n(),nG=n();while(nU+nG>P.max){if(nU>=nG)nU--;else nG--}
 A.apc.pool=B[A.era];let k=0;for(const[tm,c]of[['US',nU],['GER',nG]])for(let i=0;i<c;i++)A.apc.slots.push({team:tm,slot:10+k++,t:null,reT:A.rand(4,12)+i*25})};
function dropTank(t){if(t.mesh)A.scene.remove(t.mesh);if(t.flyTur){A.scene.remove(t.flyTur);A.flying=A.flying.filter(f=>f.o!==t.flyTur)}const i=A.tanks.indexOf(t);if(i>=0)A.tanks.splice(i,1)}
A.apcStep=function(dt){const P=window.PH.apc;for(const sl of A.apc.slots){const t=sl.t;if(t&&t.alive)continue;
  if(t){if(t.deadT<P.respawn)continue;dropTank(t);sl.t=null;sl.reT=0}
  sl.reT-=dt;if(sl.reT>0)continue;let live=0;for(const o of A.tanks)if(o.v.apc)live++;if(live>=P.max)continue;
  const pool=A.apc.pool[sl.team],n=A.spawnTank(pool[Math.random()*pool.length|0],sl.team,false,sl.slot);n.apLeft=n.heLeft=0;n.slot=1+sl.slot%4;sl.t=n;A.apc.spawned++}}; // slot 10+ only spreads the spawn spot; radio.js call signs go 0-4
// where to park: on our side of the point we're going for (or the one we hold nearest the enemy), tucked behind a building if one is near
function apcStage(t,back){const P=A.M.points,order=A.homeIdx[t.team]===0?[0,1,2]:[2,1,0];let obj=null;for(const i of order)if(P[i].owner!==t.team){obj=P[i];break}if(!obj)obj=P[order[2]];
 const hq=A.M.hq[t.team],dx=hq[0]-obj.x,dz=hq[1]-obj.z,dl=Math.hypot(dx,dz)||1,hx=dx/dl,hz=dz/dl,R=window.PH.apc.dropBack;
 const r=Math.min(dl-40,A.rand(R[0],R[1])+(back||0)),sd=A.rand(-35,35);let gx=obj.x+hx*r-hz*sd,gz=obj.z+hz*r+hx*sd;A.solidsNear(gx,gz,30,tmp2);let bs=null,bd=1e9;
 for(const o of tmp2){if(o.hy<1.2)continue;const d=Math.hypot(o.x-gx,o.z-gz);if(d<bd){bd=d;bs=o}}
 if(bs){const ox=obj.x-bs.x,oz=obj.z-bs.z,ol=Math.hypot(ox,oz)||1;gx=bs.x-ox/ol*(bs.r+5);gz=bs.z-oz/ol*(bs.r+5)}
 if(A.isWater(gx,gz)||A.indoors(gx,gz,2)){gx=obj.x+hx*r;gz=obj.z+hz*r}return {g:[gx,gz],obj}}
// troops out: M113 by the rear ramp, BTR-50 over the open top's sides, BTR-60 through the side hatches
function apcDropOne(t,b){const v=t.v,L=v.dim.L,W=v.dim.W;let alive=0;for(const s of A.inf)if(s.alive&&s.team===t.team)alive++;if(alive>=A.infCap/2+12)return false; // cap
 const s=A.spawnInf(t.team);if(!s)return false;const side=v.wheels||t.key==='btr50';const sg=Math.random()<0.5?-1:1;
 const w=side?toWorld(t.pos.x,t.pos.z,t.yaw,sg*(W/2+0.7),A.rand(-L*0.25,L*0.1)):toWorld(t.pos.x,t.pos.z,t.yaw,A.rand(-0.6,0.6),-L/2-0.9);
 s.x=w[0];s.z=w[1];s.y=A.H(s.x,s.z);s.yaw=t.yaw;const o=b.obj||A.M.points[1];s.goal=[o.x+A.rand(-25,25),o.z+A.rand(-25,25)];s.wp=null;s.trail=[];s.ck=null;s.apcSq=t.id;s.shootT=A.rand(1.5,3);
 if(s.mesh)s.mesh.position.set(s.x,s.y,s.z);A.apc.men++;if(A.onApcDrop)try{A.onApcDrop(t,s,b.squad)}catch(e){}return true} // onApcDrop: anzac.js
A.updateAPC=function(t,dt){const b=t.bot,v=t.v,P=window.PH.apc;t.mg=false;if(!t.alive)return;b.curRole='hold';b.target=null;
 if(!b.st){b.st='drive';b.squad=0;b.back=0;const s=apcStage(t,0);b.goal=s.g;b.obj=s.obj;b.atGoal=false;b.bOn=true;b.bT=A.rand(1,2)}
 b.think=(b.think||0)-dt;
 if(b.think<=0){b.think=A.rand(0.3,0.5);
  // threat: hit lately, an enemy tank that has me as its target, or the player laying his gun on me
  let thr=b.shotT&&A.time-b.shotT<4;
  if(!thr)for(const o of A.tanks){if(!o.alive||o.team===t.team||o.v.apc)continue;const d=o.pos.distanceTo(t.pos);if(d>320)continue;
   if(o.bot&&o.bot.target===t){thr=true;break}
   if(o.isPlayer&&d<300){const a=Math.atan2(t.pos.x-o.pos.x,t.pos.z-o.pos.z);if(Math.abs(Math.atan2(Math.sin(o.aimYaw-a),Math.cos(o.aimYaw-a)))<0.05){thr=true;break}}}
  if(thr&&b.st!=='reverse'&&b.st!=='drop'&&!t.immobile){b.st='reverse';b.revT=A.rand(3.5,5.5);b.revSteer=A.rand(-0.5,0.5);b.back=Math.min(120,b.back+40);b.shotT=0}
  // the push moved on: follow it up once the point is ours
  if(b.st==='support'&&b.obj&&b.obj.owner===t.team&&(b.supT||0)>20){const s=apcStage(t,b.back);b.goal=s.g;b.obj=s.obj;b.atGoal=false;b.st='drive';b.supT=0}
  // MG target: nearest enemy soldier or bailed-out crewman in range and in sight
  let best=null,bd=P.mgRange;for(const q of A.inf){if(!q.alive||q.team===t.team)continue;const d=Math.hypot(q.x-t.pos.x,q.z-t.pos.z);if(d<bd){bd=d;best=q}}
  for(const c of A.crew){if(!c.alive||c.team===t.team)continue;const d=Math.hypot(c.x-t.pos.x,c.z-t.pos.z);if(d<bd){bd=d;best=c}}
  if(best&&!A.seesFoe({x:t.pos.x,y:t.pos.y+t.Z.turY+0.8,z:t.pos.z},best))best=null;
  // no men in sight: an enemy carrier or light tank, whose sides a heavy MG can get through
  if(!best&&v.hmg){let o=null,od=P.mgRange;for(const e of A.tanks){if(!e.alive||e.team===t.team||!e.v.take||A.inSpawn(e))continue;const d=e.pos.distanceTo(t.pos);if(d<od&&los({x:t.pos.x,y:t.pos.y+t.Z.turY+0.8,z:t.pos.z},{x:e.pos.x,y:e.pos.y+1.4,z:e.pos.z})){od=d;o=e}}
   if(o)best={get x(){return o.pos.x},get y(){return o.pos.y+0.6},get z(){return o.pos.z},get alive(){return o.alive}}}
  b.mgT=best;
  if(t.hp.track<=0||t.immobile)t.startRepair()}
 if(b.st==='drive'){driveBot(t,dt,false);if(b.atGoal){b.st=b.squad?'support':'drop';b.dropT=0}}
 else if(b.st==='drop'){t.throttle=0;t.steer=0;b.dropT+=dt;const n=b.nDrop||(b.nDrop=v.troops[0]+Math.floor(Math.random()*(v.troops[1]-v.troops[0]+1)));
  if(b.dropT>0.8+b.squad*0.35&&b.squad<n){if(apcDropOne(t,b))b.squad++;else b.squad=n}
  if(b.squad>=n&&b.dropT>0.8+n*0.35+0.5){b.st='support';b.supT=0;A.apc.drops++}}
 else if(b.st==='reverse'){b.revT-=dt;t.throttle=-1;t.steer=b.revSteer;if(b.revT<=0||t.immobile){const s=apcStage(t,b.back);b.goal=s.g;b.obj=s.obj;b.atGoal=false;b.st='drive'}}
 else{b.supT=(b.supT||0)+dt;driveBot(t,dt,false)}
 if(t.immobile||t.repairT>0){t.throttle=0;t.steer=0}
 // fire support: bursts from the main MG (the turret pivot is the cupola / MG mount), ACAV side M60s on the side facing the target
 const q=b.mgT;if(q&&q.alive){const d=Math.hypot(q.x-t.pos.x,q.z-t.pos.z);t.aimYaw=Math.atan2(q.x-t.pos.x,q.z-t.pos.z);const mz=t.muzzleWorld();t.aimPitch=Math.atan2(q.y+0.7-mz.p.y,d);
  b.bT-=dt;if(b.bT<=0){b.bOn=!b.bOn;b.bT=b.bOn?A.rand(1,2.2):A.rand(0.7,1.6)}
  const yawErr=Math.abs(Math.atan2(Math.sin(t.aimYaw-t.yaw-t.tur),Math.cos(t.aimYaw-t.yaw-t.tur)));if(b.bOn&&yawErr<0.08&&b.st!=='drop'){t.mg=true;A.apc.shots=(A.apc.shots||0)+1}
  if(t.mg&&v.sideMG){b.sT=(b.sT||0)-dt;if(b.sT<=0){b.sT=0.13;const lx=Math.cos(t.yaw)*(q.x-t.pos.x)-Math.sin(t.yaw)*(q.z-t.pos.z),sg=lx>=0?1:-1;
   const w=toWorld(t.pos.x,t.pos.z,t.yaw,sg*(v.dim.W/2-0.3),-v.dim.L*0.18),p=new T.Vector3(w[0],t.pos.y+t.Z.turY+0.62,w[1]);
   const dd=new T.Vector3(q.x-p.x,q.y+0.8-p.y,q.z-p.z).normalize();dd.x+=A.rand(-0.012,0.012);dd.y+=A.rand(-0.006,0.01);dd.z+=A.rand(-0.012,0.012);dd.normalize();
   if(Math.abs(Math.atan2(Math.sin(Math.atan2(dd.x,dd.z)-t.yaw-sg*Math.PI/2),Math.cos(Math.atan2(dd.x,dd.z)-t.yaw-sg*Math.PI/2)))<1.3){A.spawnShell(t,p,dd.multiplyScalar(850),'MG',8);if(window.SFX&&Math.random()<0.5)SFX.mg(p,false)}}}}
 else{t.aimYaw=t.yaw;t.aimPitch=t.pitchH}};
// a tank shell on a light vehicle (v.take in data.js): no bounces off plate this thin, HE hurts it too, sums in vnHit
const GLK=0.05; // a 40 mm grenade (the Cobra's) against a light vehicle, next to a tank gun's HE
function thinHit(s,t,hit,hp,own){s.alive=false;s.struck=t;const v=t.v,he=s.type==='HE'||!!s.demo,gl=he&&s.cal<60?GLK:1,face=faceOf(hit);let zone=hit.zone;if(zone==='hull'&&hit.lp.z<t.Z.engZ)zone='engine';
 const report={shooter:own,target:t,zone,face:FACES[face],res:zone==='turret'||zone==='track'||he?0:v.res[face],dmg:0,pen:true,kind:he?'HE hit':zone==='track'?'track hit':'penetration',pct:true};
 if(A.range)Object.assign(report,{type:s.type,shell:s,hp0:{...t.hp},at:hp.clone(),dist:Math.round(own.pos.distanceTo(hp)),base:he?v.take.he:100,ob:0,cls:own.classLetter(),need:v.pen[face],cheek:false});
 if(t.bot)t.bot.shotT=A.time;t._forceCook=v.apc&&(he&&gl===1||Math.random()<0.5); // a carrier often burns out
 report.dmg=vnHit(t,zone,face,own,gl,he?'HE':'AP');report.split=t.lastVN;if(zone==='turret')report.spill=t.lastVN.hull>0;
 A.burst('pen',hp.x,hp.y,hp.z);if(window.SFX){zone==='track'?SFX.trackHit(hp):SFX.pen(hp);if(own&&own.isPlayer)SFX.own('pen',hp)}addMark(t,hit,hp,he?'he':zone==='track'?'track':'pen',s.v);
 if(t.alive){t._forceCook=false;if(t.rider&&Math.random()<window.PH.riderPenKill)A.killInf(t.rider,own,'shell');
  if(zone!=='track'&&!t.engineFire&&Math.random()<(v.apc?window.PH.apc.fire:zone==='engine'?window.PH.fireChanceEngine:window.PH.fireChanceOther)*(gl<1?0.1:1)){t.startFire(own);report.fire=true}}
 else if(v.apc&&t.cooked)t.cookT=24;
 if(he)explode(s,hp);A.report(report)}
// 12.7 and 14.5 mm rounds chew through light plate, slowly and mostly from the side or rear
function hmgHit(s,t,hit,own){const f=faceOf(hit),d=t.v.take.hmg[f===0?0:f===3?2:1]*s.hmg;if(!d||hit.zone==='track')return;A.shotAt(t);if(t.bot)t.bot.shotT=A.time;t.lastHitBy=own;t.hp.hull=Math.max(0,t.hp.hull-d);if(t.isPlayer)A.engage(t);if(t.hp.hull<=0)A.kill(t,own)}
// HE landing beside an APC: blast and fragments through the thin plate
function apcSplash(hp,R,own,struck,k){for(const o of A.tanks){if(!o.alive||!o.v.apc||o===struck||A.inSpawn(o))continue;const d=Math.hypot(o.pos.x-hp.x,o.pos.z-hp.z);if(d>R*0.8+2)continue;
 o.hp.hull=Math.max(0,o.hp.hull-Math.round((45*(1-d/(R*0.8+2))+10)*(k||1)));o.lastHitBy=own;A.shotAt(o);if(o.bot)o.bot.shotT=A.time;if(o.hp.hull<=0){o._forceCook=true;A.kill(o,own);if(o.cooked)o.cookT=24}}}
// ---------- match ----------
A.startMatch=function(mapKey,team,vehKey,scene){A.era=A.era==='vn'?'vn':'ww2';
 {const e=A.mapEntry&&A.mapEntry(mapKey),M=window.MAPS&&window.MAPS[mapKey];A.allies=(e&&e.allies)||(M&&M.allies)||'US';A.axis=A.era==='vn'?null:A.axisOf(mapKey);if(A.range){const V=window.VEH[vehKey];if(V&&(V.nat==='JPN'||V.pac))A.axis='JPN'}} // 'UK': the Allied ('US' team) side is British on this map
 if(window.VEH[vehKey]&&(window.VEH[vehKey].era||'ww2')!==A.era)vehKey=A.eraDefault(team); // never mix eras
 {const V=window.VEH[vehKey];if(A.range){if(V&&(V.nat==='UK'||V.nat==='SOV'||V.nat==='AUS'))A.allies=V.nat}else if(V&&V.team==='US'&&A.era==='ww2'&&((V.nat||'US')!==(A.allies==='UK'||A.allies==='SOV'?A.allies:'US')))vehKey=A.eraDefault(team);else if(!A.range&&V&&V.team==='US'&&A.era==='vn'&&!V.apc&&(V.nat||'US')!==(A.allies==='AUS'?'AUS':'US'))vehKey=A.eraDefault(team)} // Vietnam: Australian maps get Australian tanks only // never mix nations (the range: your tank's nation)
 if(!A.range&&A.era==='ww2'&&!window.vehFits(vehKey,A.axis))vehKey=A.eraDefault(team); // Japanese tanks and the Marines' Shermans only on Iwo Jima, and nothing else there
 if(A.setChatEra)A.setChatEra(A.era);
 A.flying=[];A.crew=[];if(A.resetChatter)A.resetChatter();A.crewQ=[];A.smokes=[];A.playerTeam=team;A.myPoints=0;A.bank={US:0,GER:0};A.tanks=[];A.shells=[];A.inf=[];A.feed=[];A.time=0;A.score={US:0,GER:0};A.ended=null;A.hold=null;
 A.M=A.buildMap(mapKey,scene);for(const[k,q]of[['US','start_us'],['GER','start_ger']]){const s=window.MAPS[mapKey][q];if(s)A.M.hq[k]=[s[0]-A.HALF,s[1]-A.HALF]} // a start moved for balance, after the houses are placed
 A.resetTracks();A.M.a_side=window.MAPS[mapKey].a_side||'us';A.vegIndex();A.initPoints();
 const enemy=team==='US'?'GER':'US';
 A.player=A.footStart&&!A.range?A.footStart(team):A.spawnTank(vehKey,team,true,0); // footStart: set by ui.js when the player starts on foot
 if(A.range){A.rangeSetup();A.timeLeft=1e9;return}
 const nT=A.tanksASide?A.tanksASide():5;for(let i=1;i<nT;i++)A.spawnTank(A.pickBot(team),team,false,i);
 for(let i=0;i<nT;i++)A.spawnTank(A.pickBot(enemy),enemy,false,i);
 A.crowd.open(team,A.era==='vn'?muster:null); // Vietnam: most of your platoon starts around your tank
 A.apcInit();
 A.timeLeft=window.PH.matchMin*60};
// a man of the opening wave stands near the player's tank, off to its sides and ahead, on open ground
function muster(s,i){const p=A.player.pos,yw=A.player.yaw;for(let k=0;k<14;k++){const a=yw+(i%4<2?-1:1)*A.rand(0.35,1.5),d=A.rand(10,24)+k*0.6,x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;
 if(A.isWater(x,z)||A.indoors(x,z,0.6)||A.tanks.some(t=>Math.hypot(t.pos.x-x,t.pos.z-z)<t.r+1.5))continue;s.x=x;s.z=z;s.y=A.H(x,z);s.yaw=yw+A.rand(-0.4,0.4);s.hold=A.rand(1.5,6);if(s.mesh){s.mesh.position.set(x,s.y,z);s.mesh.rotation.y=s.yaw}return}}
A.respawn=function(t){const i=A.tanks.indexOf(t);if(t.mesh)A.scene.remove(t.mesh);if(t.flyTur){A.scene.remove(t.flyTur);A.flying=A.flying.filter(f=>f.o!==t.flyTur)}const key=t.isPlayer?(A.nextKey||t.key):A.pickBot(t.team);const n=A.spawnTank(key,t.team,t.isPlayer,t.slot);A.tanks.splice(A.tanks.indexOf(n),1);A.tanks[i]=n;if(t.isPlayer)A.player=n;return n};
// shells come back at a base your side holds (or at your own start line): a full load takes about 25 s
A.updateRestock=function(dt){for(const t of A.tanks){const v=t.v,mh=v.heShells||v.munitions||30,was=t.restock;t.restock=false;if(!t.alive||(t.apLeft>=v.apShells&&t.heLeft>=mh)){if(was&&t.isPlayer&&t.alive&&A.onRestock)A.onRestock('full');continue}
  const hq=A.M.hq[t.team];if(!(Math.hypot(t.pos.x-hq[0],t.pos.z-hq[1])<45||A.M.points.some(p=>p.owner===t.team&&Math.hypot(t.pos.x-p.x,t.pos.z-p.z)<45)))continue;
  t.restock=true;t.rsA=(t.rsA||0)+dt*v.apShells/25;t.rsH=(t.rsH||0)+dt*mh/25;const a=Math.floor(t.rsA),h=Math.floor(t.rsH);t.rsA-=a;t.rsH-=h;t.apLeft=Math.min(v.apShells,t.apLeft+a);t.heLeft=Math.min(mh,t.heLeft+h)}};
A.step=function(dt){if(A.oobStep)A.oobStep(A.ended?0:dt);if(A.ended)return;A.time+=dt;A.timeLeft-=dt;
 for(const t of A.tanks){if(!t.isPlayer&&!A.range){if(t.v.apc)A.updateAPC(t,dt);else A.updateBot(t,dt)}t.update(dt)}if(A.updateCdr)A.updateCdr(dt);if(A.rgTick)A.rgTick(dt);
 for(const t of A.tanks.slice())if(!t.alive&&t.deadT>window.PH.respawn&&!t.isPlayer&&!A.range&&!t.v.apc&&!(A.cook&&A.cook.busy(t)))A.respawn(t);
 if(A.apc.on&&!A.range)A.apcStep(dt);
 A.updateShells(dt);A.updateFlying(dt);A.updateSmokes(dt);A.updateTracks(dt);A.updateChatter&&A.updateChatter(dt);A.updateInf(dt);A.updateCrew(dt);if(A.updateGore)A.updateGore(dt);if(A.range)A.rangeTick(dt);else{A.updatePoints(dt);A.updateRestock(dt)}A.updateFX(dt);A.updateCraters(dt);A.updateVeg(dt);A.updateSolids(dt);
 if(A.range)return;
 const P=A.M.points;const own=tm=>P.filter(p=>p.owner===tm).length;
 const all=own('US')===3?'US':own('GER')===3?'GER':null; // A.hold: the side holding all three and the seconds left until that wins
 if(!all)A.hold=null;else{if(!A.hold||A.hold.team!==all)A.hold={team:all,left:window.PH.holdAll};A.hold.left-=dt}
 A.ticketStep(dt); // tickets.js
 if(A.hold&&A.hold.left<=0)A.ended={win:all,why:'held every point'};else A.ended=A.ticketWin();
 if(A.ended&&A.onEnd)A.onEnd(A.ended)};
// ---------- Vietnam life (A.era==='vn' only; team 'GER' is the NVA): villagers in the hamlets and paddies, tunnel ambushes, booby traps,
// and how the US squad takes it. Everything is capped and pooled; anything graphic goes through gore.js and its two Settings switches.
A.civ=[];A.vnStats={civ:0,civDead:0,civByPlayer:0,amb:0,ambMen:0,traps:0,kinds:{},panic:0,vomit:0,refuse:0,flee:0};
const VL={on:false,tun:[],dng:[],pend:[],props:[]};const rr=A.rand,goreOn=()=>!!(A.sel&&A.sel.gore!==false);
function ccone(parts,r,h,n,x,y,z,c){const g=new T.ConeGeometry(r,h,n);g.translate(x,y,z);const cc=new T.Color(c),k=g.attributes.position.count,ca=new Float32Array(k*3);for(let i=0;i<k;i++){ca[i*3]=cc.r;ca[i*3+1]=cc.g;ca[i*3+2]=cc.b}g.setAttribute('color',new T.BufferAttribute(ca,3));parts.push(g)}
function ccyl(parts,r,h,n,x,y,z,c){const g=new T.CylinderGeometry(r,r*0.8,h,n);g.translate(x,y,z);const cc=new T.Color(c),k=g.attributes.position.count,ca=new Float32Array(k*3);for(let i=0;i<k;i++){ca[i*3]=cc.r;ca[i*3+1]=cc.g;ca[i*3+2]=cc.b}g.setAttribute('color',new T.BufferAttribute(ca,3));parts.push(g)}
// villagers: 0 a man in black pajamas, 1 a woman in brown carrying two baskets on a shoulder pole, 2 an elder in faded grey-brown. All in a conical non la
function civGeo(kind){const v=+kind.slice(3)||0,top=[0x1c1b1d,0x4b3625,0x3e3832][v],leg=[0x19181a,0x2a2522,0x34302b][v],skin=v===2?0xb48a64:0xc89d74,straw=0xd0bc86;
 const hd=[],hole=[],tor=[],arm=[],lg=[];cbox(tor,0.46,0.6,0.27,0,0.31,0,top);cbox(tor,0.48,0.07,0.29,0,0.03,0,0x26201a);cbox(hd,0.21,0.23,0.23,0,0.74,0,skin);cbox(hd,0.22,0.14,0.05,0,0.77,-0.11,0x141210);
 ccone(hd,0.4,0.24,12,0,0.97,0,straw);ccone(hd,0.405,0.03,12,0,0.86,0,0xb9a670);
 if(v===1){cbox(tor,0.05,0.05,1.55,0.2,0.64,0,0x7a5a32);for(const z of[-0.7,0.7]){for(const x of[0.12,0.28])cbox(tor,0.012,0.62,0.012,x,0.33,z,0x8a7550);ccyl(tor,0.24,0.24,9,0.2,-0.08,z,0x8f7a4c);ccyl(tor,0.2,0.05,9,0.2,0.05,z,v?0x4f6a2a:0x5b4a2a)}} // đòn gánh: pole on the shoulder, baskets of rice shoots front and back
 cbox(arm,0.13,0.56,0.15,0,-0.26,0,top);cbox(arm,0.11,0.1,0.11,0,-0.59,0,skin);
 cbox(lg,0.16,0.6,0.19,0,-0.3,0,leg);cbox(lg,0.12,0.18,0.13,0,-0.68,0,skin);cbox(lg,0.13,0.04,0.24,0,-0.79,0.03,0x2a2218);
 for(const x of[-0.16,0.16])cbox(hole,0.14,0.6,0.27,x,0.31,0,top);cbox(hole,0.18,0.15,0.27,0,0.535,0,top);cbox(hole,0.18,0.25,0.27,0,0.125,0,top);for(const x of[-0.09,0.09])cbox(hole,0.02,0.21,0.28,x,0.37,0,0x4a0d09);
 const hg=mergeGeos(hd);hg.translate(0,-0.76,0);return {hd:hg,hole:mergeGeos(hole),tor:mergeGeos(tor),arm:mergeGeos(arm),leg:mergeGeos(lg),mg:null}}
A._civGeo=civGeo;
// ---- setup ----
function vnInit(){for(const c of A.civ)if(c.mesh)freeMesh(c.mesh);for(const p of VL.props)if(p.parent)p.parent.remove(p);A.civ=[];VL.props=[];VL.tun=[];VL.dng=[];VL.pend=[];VL.vom=[];VL.pits=[];
 for(const k in A.vnStats)A.vnStats[k]=k==='kinds'?{}:0;VL.on=A.era==='vn'&&!A.range&&!!A.M;A.vnMoraleK=1;VL.civK=0;if(!VL.on)return;
 if(!VL.bw&&A.burst){VL.bw=1;const b0=A.burst;A.burst=function(k,x,y,z){if(VL.on&&k!=='muzzle'&&k!=='ping'&&k!=='puff'){VL.dng.push({x,z,t:A.time,big:k==='he'||k==='kill'});if(VL.dng.length>14)VL.dng.shift()}return b0.apply(this,arguments)}}
 const M=A.M,H=A.HALF||600,hq=M.hq,farHQ=(x,z,d)=>Math.hypot(x-hq.US[0],z-hq.US[1])>d&&Math.hypot(x-hq.GER[0],z-hq.GER[1])>d,ok=(x,z)=>Math.abs(x)<H-20&&Math.abs(z)<H-20&&!A.isWater(x,z)&&!A.indoors(x,z,0.8);
 // hamlets: the map's towns, else paddy fields, else open ground away from the bases
 VL.homes=[];for(const t of M.towns||[])if(farHQ(t[0],t[1],90))VL.homes.push({x:t[0],z:t[1],r:Math.max(30,t[2]*0.8)});
 if(VL.homes.length<2&&A.paddyAt)for(let k=0;k<200&&VL.homes.length<4;k++){const x=rr(-H*0.8,H*0.8),z=rr(-H*0.8,H*0.8);if(A.paddyAt(x,z)&&farHQ(x,z,140)&&ok(x,z))VL.homes.push({x,z,r:45})}
 for(let k=0;k<100&&VL.homes.length<2;k++){const x=rr(-H*0.7,H*0.7),z=rr(-H*0.7,H*0.7);if(farHQ(x,z,160)&&ok(x,z))VL.homes.push({x,z,r:40})}
 VL.cap=14;for(let i=0;i<VL.cap;i++)civSpawn(true);
 // tunnel mouths: by hedges and the jungle edge, or on a paddy dyke; never near the bases
 const veg=(A.bushes||[]).concat(A.trees||[]);for(let k=0;k<400&&VL.tun.length<8;k++){let x,z;
  if(veg.length&&Math.random()<0.65){const v=veg[Math.random()*veg.length|0];if(!v)continue;const a=rr(0,6.283);x=v.x+Math.sin(a)*rr(2,4);z=v.z+Math.cos(a)*rr(2,4)}
  else{x=rr(-H*0.85,H*0.85);z=rr(-H*0.85,H*0.85);if(!A.paddyAt||!(A.paddyAt(x,z)&&!A.paddyAt(x+5,z))){continue}x+=2.5}
  if(!ok(x,z)||!farHQ(x,z,170)||VL.tun.some(t=>Math.hypot(t.x-x,t.z-z)<90))continue;let pt=false;for(const p of M.points)if(Math.hypot(p.x-x,p.z-z)<20)pt=true;if(pt)continue;
  VL.tun.push({x,z,y:A.H(x,z),used:0});if(!A.HEADLESS&&A.scene)tunnelMesh(x,z)}
 VL.ambT=rr(45,80);VL.trapT=rr(35,70);VL.civT=0;VL.shT=rr(40,70);VL.civRe=20}
function tunnelMesh(x,z){const g=new T.Group(),y=A.H(x,z);g.position.set(x,y,z);g.rotation.y=rr(0,6.283);
 const hole=new T.Mesh(new T.CircleGeometry(0.48,10).rotateX(-Math.PI/2),A.mat(0x070605,{basic:1}));hole.position.y=0.05;g.add(hole);
 const rim=new T.Mesh(new T.RingGeometry(0.46,0.75,10).rotateX(-Math.PI/2),A.mat(0x4a3a26,{}));rim.position.y=0.04;g.add(rim);
 const lid=new T.Mesh(new T.BoxGeometry(0.85,0.07,0.85),A.mat(0x4b3d24,{}));lid.position.set(0.85,0.18,0.1);lid.rotation.set(0.15,0.4,0.5);g.add(lid);
 const leaf=new T.Mesh(new T.BoxGeometry(0.8,0.04,0.8),A.mat(0x3c4d24,{}));leaf.position.set(0.85,0.24,0.1);leaf.rotation.copy(lid.rotation);g.add(leaf);A.scene.add(g);VL.props.push(g)}
function civSpawn(init){if(!VL.homes.length)return null;const h=VL.homes[Math.random()*VL.homes.length|0];let x=h.x,z=h.z;
 for(let k=0;k<8;k++){const a=rr(0,6.283),d=rr(0,h.r);x=h.x+Math.sin(a)*d;z=h.z+Math.cos(a)*d;if(!A.isWater(x,z)&&!A.indoors(x,z,0.6))break}
 if(!init&&A.camPos&&Math.hypot(x-A.camPos.x,z-A.camPos.z)<150)return null;
 const r=Math.random(),v=r<0.4?0:r<0.75?1:2,c={team:'CIV',v,x,z,y:A.H(x,z),yaw:rr(0,6.283),alive:true,deadT:0,home:h,st:'walk',stT:rr(2,8),goal:null,ph:Math.random()*6,mesh:A.HEADLESS?null:poseMesh('CIV','civ'+v),scT:0};
 if(c.mesh){c.mesh.rotation.order='YXZ';A.scene.add(c.mesh)}A.civ.push(c);A.vnStats.civ++;return c}
// ---- villagers ----
function danger(c){let best=null,bd=1e9;for(const d of VL.dng){if(A.time-d.t>7)continue;const e=Math.hypot(d.x-c.x,d.z-c.z);if(e<(d.big?85:45)&&e<bd){bd=e;best=[d.x,d.z]}}
 for(const s of A.inf){if(!s.alive||!(s.engT>0)&&!s.amb)continue;const e=Math.hypot(s.x-c.x,s.z-c.z);if(e<40&&e<bd){bd=e;best=[s.x,s.z]}}
 for(const t of A.tanks){if(!t.alive)continue;const e=Math.hypot(t.pos.x-c.x,t.pos.z-c.z);if(e<(Math.abs(t.speed)>1?22:12)&&e<bd){bd=e;best=[t.pos.x,t.pos.z]}}return best?{p:best,d:bd}:null}
function civPose(c,dt){const m=c.mesh;if(!m)return;const g=A.H(c.x,c.z);m.position.set(c.x,g,c.z);m.rotation.set(0,c.yaw,0);let hy=0.82,ln=0,aL=0,aR=0,lL=0,lR=0;const w=Math.sin(c.ph);
 if(c.st==='walk'){ln=0.05;aL=w*0.4;aR=c.v===1?-0.9:-w*0.4;lL=-w*0.45;lR=w*0.45;m.position.y+=Math.abs(Math.cos(c.ph))*0.04}
 else if(c.st==='flee'){ln=0.3;aL=w*1.1-0.3;aR=-w*1.1-0.3;lL=-w*0.9;lR=w*0.9;m.position.y+=Math.abs(Math.cos(c.ph))*0.08}
 else if(c.st==='work'){ln=1.05+Math.sin(c.ph*0.4)*0.08;aL=-0.95+Math.sin(c.ph*0.8)*0.2;aR=-0.8-Math.sin(c.ph*0.8)*0.2;lL=-0.15;lR=0.2;hy=0.76}
 else if(c.st==='cower'){hy=0.4;ln=0.65+Math.sin(c.ph*2.6)*0.05;aL=aR=-2.7;lL=lR=-1.45} // crouched low, hands over the head, shaking
 setPose(m,hy,ln,aL,aR,lL,lR)}
function civStep(dt){const cap=VL.cap;let alive=0;
 for(let i=A.civ.length-1;i>=0;i--){const c=A.civ[i];
  if(!c.alive){c.deadT+=dt;if(c.mesh&&c.lie)A.lieDown(c,dt);if(c.deadT>25){if(c.mesh)freeMesh(c.mesh);A.civ.splice(i,1)}continue}alive++;
  c.chk=(c.chk||0)-dt;if(c.chk<=0){c.chk=rr(0.4,0.7);const dg=danger(c);if(dg){c.fear=A.time;if(c.st!=='flee'&&c.st!=='cower'){A.vnStats.flee++;c.scT=0}
    if(dg.d<30||c.st==='flee'){c.st='flee';c.stT=rr(5,9);const a=Math.atan2(c.x-dg.p[0],c.z-dg.p[1])+rr(-0.5,0.5);c.goal=[c.x+Math.sin(a)*45,c.z+Math.cos(a)*45]}else{c.st='cower';c.stT=rr(5,10)}}}
  c.stT-=dt;if(c.stT<=0){if(c.st==='flee'){c.st='cower';c.stT=rr(4,9)}else if(c.st==='walk'&&Math.random()<0.5&&!(c.fear>A.time-30)){c.st='work';c.stT=rr(8,20)}else{c.st='walk';c.stT=rr(8,20);c.goal=null}}
  if(c.st==='walk'&&!c.goal){const h=c.home,a=rr(0,6.283),d=rr(0,h.r);c.goal=[h.x+Math.sin(a)*d,h.z+Math.cos(a)*d]}
  if((c.st==='walk'||c.st==='flee')&&c.goal){const dx=c.goal[0]-c.x,dz=c.goal[1]-c.z,d=Math.hypot(dx,dz);if(d<1){c.goal=null;if(c.st==='walk'){c.st='work';c.stT=rr(6,14)}}else{
    const sp=c.st==='flee'?4.6:(c.v===2?0.9:1.25);let vx=dx/d*sp,vz=dz/d*sp;for(const t of A.tanks){const ex=c.x-t.pos.x,ez=c.z-t.pos.z,e=Math.hypot(ex,ez);if(e<14&&e>0.1){vx+=ex/e*4;vz+=ez/e*4}}
    const nx=c.x+vx*dt,nz=c.z+vz*dt,L=(A.HALF||600)-10;if(A.isWater(nx,nz)&&!A.onBridge(nx,nz)||Math.abs(nx)>L||Math.abs(nz)>L)c.goal=null;else{if(A.walk(c,nx,nz))c.goal=null}c.yaw=Math.atan2(vx,vz);c.ph+=dt*sp*2.4}}
  else c.ph+=dt*2;
  if(c.st==='cower'||c.st==='flee'){c.scT-=dt;if(c.scT<=0){c.scT=rr(2.5,6);if(window.SFX&&SFX.scream&&A.camPos&&Math.hypot(c.x-A.camPos.x,c.z-A.camPos.z)<60&&Math.random()<0.35){const vol=(A.sel&&A.sel.vol?A.sel.vol.inf:1)*0.45;SFX.scream({x:c.x,y:c.y+1.4,z:c.z},c.v===1?1.25:c.v===2?0.95:1.08,vol)}}}
  c.y=A.H(c.x,c.z);civPose(c,dt)}
 VL.civRe-=dt;if(alive<cap&&VL.civRe<=0){VL.civRe=rr(18,30);civSpawn(false)}}
// a villager dies. Only the player's gun and tracks kill them (no other unit ever targets them); the squad answers it with horror, never approval
A.civKill=function(c,how,hp,dir,by){if(!c||!c.alive)return;c.alive=false;c.deadT=0;A.vnStats.civDead++;const fw=dir?Math.sin(c.yaw)*dir.x+Math.cos(c.yaw)*dir.z:1;
 c.lie={dir:fw<-0.1?-1:1,p:[rr(-0.1,0.2),rr(-3,0.4),rr(-3,0.4),rr(-0.4,0.3),rr(-0.3,0.4)],y:0,vy:0,vx:0,vz:0};
 if(A.wound&&c.mesh)A.wound(c,how,hp||{x:c.x,y:c.y+1,z:c.z},dir,how==='HE'?0.6:0);
 for(const o of A.civ)if(o.alive&&Math.hypot(o.x-c.x,o.z-c.z)<60){o.st='flee';o.stT=rr(6,10);const a=Math.atan2(o.x-c.x,o.z-c.z);o.goal=[o.x+Math.sin(a)*50,o.z+Math.cos(a)*50];o.fear=A.time}
 VL.dng.push({x:c.x,z:c.z,t:A.time,big:true});if(by&&by.isPlayer)civByPlayer(c)};
function civByPlayer(c){const S=A.vnStats;S.civByPlayer++;VL.shT=Math.min(VL.shT,rr(5,10));VL.civK=Math.min(1,VL.civK+0.3);A.vnMoraleK=1-0.4*VL.civK;
 A.feed.unshift({t:A.time,txt:'Civilians killed',team:''});if(A.feed.length>5)A.feed.pop();
 if(VL.civCd>A.time)return;VL.civCd=A.time+6;const pl=A.player,px=pl?pl.pos.x:c.x,pz=pl?pl.pos.z:c.z;
 if(A.callouts&&pl&&pl.team==='US')try{A.callouts.event('civilians',{scared:true})}catch(e){}
 const near=A.inf.filter(s=>s.alive&&!s.ride&&s.team==='US'&&Math.min(Math.hypot(s.x-px,s.z-pz),Math.hypot(s.x-c.x,s.z-c.z))<130).sort((a,b)=>Math.hypot(a.x-px,a.z-pz)-Math.hypot(b.x-px,b.z-pz));
 for(const s of near){s.hold=Math.max(s.hold||0,rr(6,12));s.shock=A.time+rr(45,90);S.refuse++;if(pl)s.yaw=Math.atan2(px-s.x,pz-s.z)} // they stop and stare at the tank
 if(near[0])sayNow(near[0],'civ');if(near[1])VL.pend.push({t:A.time+rr(1.6,2.6),f:()=>sayNow(near[1],'civ')});if(near[2])VL.pend.push({t:A.time+rr(4,6),f:()=>sayNow(near[2],'shaken')})}
function sayNow(s,kind){return s&&s.alive&&A.sayForce?A.sayForce(s,kind):false}
// ---- tunnel ambushes: a squad of NVA comes up out of a hidden tunnel mouth behind the US infantry and opens up ----
function ambush(){const P=A.camPos;let best=null,bs=-1e9;
 for(const t of VL.tun){let nd=1e9,nus=null;for(const s of A.inf){if(!s.alive||s.ride||s.team!=='US')continue;const d=Math.hypot(s.x-t.x,s.z-t.z);if(d<nd){nd=d;nus=s}}
  const pd=A.player?Math.hypot(A.player.pos.x-t.x,A.player.pos.z-t.z):1e9;if(nd>150&&pd>130)continue;const sc=-Math.abs(nd-55)-(P?Math.hypot(P.x-t.x,P.z-t.z)*0.3:0)-t.used*60+rr(0,40);if(sc>bs){bs=sc;best={t,nus}}}
 if(!best)return false;const t=best.t;t.used++;let alive=0;for(const s of A.inf)if(s.alive&&s.amb)alive++;const n=Math.min(6-alive,3+(Math.random()*4|0));if(n<2)return false;
 A.vnStats.amb++;for(let i=0;i<n;i++)VL.pend.push({t:A.time+0.2+i*rr(0.5,0.9),f:()=>emerge(t,best.nus)});
 VL.pend.push({t:A.time+1.2,f:()=>{const us=A.inf.filter(s=>s.alive&&!s.ride&&s.team==='US'&&Math.hypot(s.x-t.x,s.z-t.z)<90);for(const s of us){s.shootT=Math.min(s.shootT,rr(0.2,0.8));s.hold=Math.max(s.hold||0,rr(0.5,1.5));s.shock=Math.max(s.shock||0,A.time+15)}
  us.sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z));if(us[0])sayNow(us[0],'ambush');if(us[1])VL.pend.push({t:A.time+2,f:()=>sayNow(us[1],'panic')});
  const pl=A.player;if(pl&&pl.alive&&pl.team==='US'&&A.callouts&&Math.hypot(pl.pos.x-t.x,pl.pos.z-t.z)<180)try{const rel=Math.atan2(t.x-pl.pos.x,t.z-pl.pos.z)-pl.yaw;let n=Math.round(rel/(Math.PI/6))%12;n=(n+12)%12||12;A.callouts.event('ambush',{clock:n,scared:true})}catch(e){}}});
 VL.dng.push({x:t.x,z:t.z,t:A.time+1,big:false});return true}
function emerge(t,tg){const s=A.spawnInf('GER');if(!s)return;const a=rr(0,6.283);s.x=t.x+Math.sin(a)*0.3;s.z=t.z+Math.cos(a)*0.3;s.y=t.y;s.amb=true;s.emT=0;s.hold=1.4;s.shootT=rr(1.4,2.4);s.mg=Math.random()<0.25;
 const g=tg&&tg.alive?tg:null;s.goal=g?[g.x+rr(-8,8),g.z+rr(-8,8)]:null;s.yaw=g?Math.atan2(g.x-s.x,g.z-s.z):a;A.vnStats.ambMen++;if(A.vnStats.ambMen%4===1)VL.pend.push({t:A.time+1.5,f:()=>sayNow(s,'ambush')})}
function ambStep(dt){for(const s of A.inf){if(!s.amb||!s.alive||s.emT==null||s.emT>=1.4)continue;s.emT+=dt;const k=Math.min(1,s.emT/1.4),dy=-1.7*(1-k);if(s.mesh){s.mesh.position.y=A.H(s.x,s.z)+dy;s.mesh.rotation.x=0}}} // rises out of the hole
// ---- booby traps: invisible until one goes. Punji pit, tripwire grenade, bouncing mine, swinging spike trap ----
function trap(){const P=A.camPos,hq=A.M.hq.US;let c=null,bd=1e9;
 for(const s of A.inf){if(!s.alive||s.ride||s.car||s.team!=='US'||s.engT>0||s.hold>0||s.vm||s.amb||s.entry)continue;if(Math.hypot(s.x-hq[0],s.z-hq[1])<80||A.indoors(s.x,s.z,0.6))continue;const d=P?Math.hypot(P.x-s.x,P.z-s.z):rr(0,100);if(d<bd){bd=d;c=s}}
 if(!c||(P&&bd>160&&Math.random()<0.6))return false;const r=Math.random(),kind=r<0.4?'punji':r<0.65?'wire':r<0.85?'betty':'swing';A.vnStats.traps++;A.vnStats.kinds[kind]=(A.vnStats.kinds[kind]||0)+1;
 const x=c.x,z=c.z,y=A.H(x,z),g=goreOn(),fw={x:Math.sin(c.yaw),y:0,z:Math.cos(c.yaw)};
 if(kind==='punji'){A.killInf(c,null,'trap');c.keep=6;if(window.SFX&&SFX.thud){SFX.trap({x,y,z})}pitMesh(c,x,z,y,g);
  if(g){if(A.wound)A.wound(c,'rifle',{x,y:y+0.5,z},{x:0,y:1,z:0});c.lie=null;c.pit={t:0,y,yaw:c.yaw};screamFor(c,2)}}
 else if(kind==='wire'){if(window.SFX&&SFX.click)try{SFX.click()}catch(e){}VL.pend.push({t:A.time+rr(0.9,1.4),f:()=>blast(x+fw.x*0.6,z+fw.z*0.6,4.5,0.8,c)});c.hold=1.5}
 else if(kind==='betty'){if(window.SFX&&SFX.click)try{SFX.click()}catch(e){}c.hold=1;const rec=window.SFX&&SFX.sample&&SFX.sample('mine_bouncing');if(rec)VL.pend.push({t:A.time+0.23,f:()=>SFX.clip('mine_bouncing',{x,y,z},1.9,1600)});VL.pend.push({t:A.time+0.5,f:()=>{A.fx('dirt',x,y+0.3,z,0,6,0,0.5,0.25,0,16);if(window.SFX&&SFX.thud)SFX.thud({x,y,z},0.6)}});VL.pend.push({t:A.time+0.85,f:()=>blast(x,z,7,1.1,c,true,rec)})}
 else{A.killInf(c,null,'trap');if(window.SFX&&SFX.thud){SFX.trap({x,y:y+1,z})}swingMesh(x,z,y,c.yaw,g);if(g&&A.wound){A.wound(c,'rifle',{x,y:y+1.1,z},{x:-fw.x,y:0.1,z:-fw.z});A.wound(c,'rifle',{x,y:y+0.8,z},{x:-fw.x,y:0.1,z:-fw.z});if(c.lie){c.lie.vx=-fw.x*2.5;c.lie.vz=-fw.z*2.5;c.lie.vy=0.8}screamFor(c,1)}}
 VL.dng.push({x,z,t:A.time,big:true});VL.pend.push({t:A.time+(kind==='wire'||kind==='betty'?1.3:0.4),f:()=>react(x,z,kind)});
 if(A.press)A.press.ev('trap',x,y+0.5,z,{delay:kind==='wire'||kind==='betty'?1.6:0.9,keep:3,far:120});const pl=A.player;if(pl&&pl.alive&&pl.team==='US'&&A.callouts&&Math.hypot(pl.pos.x-x,pl.pos.z-z)<120)VL.pend.push({t:A.time+3,f:()=>{try{A.callouts.event('trap',{scared:true})}catch(e){}}});return true}
function blast(x,z,R,sz,vic,legs,heard){const y=A.H(x,z),g=goreOn();A.burst('he',x,y+(legs?0.9:0.2),z,sz);if(window.SFX&&!heard&&!(SFX.clip&&SFX.clip('mine_blast',{x,y,z},1.8,1600)))SFX.heBurst({x,y,z},sz);A.crater(x,z,legs?1.1:0.9);
 for(const q of A.inf){if(!q.alive||q.ride)continue;const d=Math.hypot(q.x-x,q.z-z);if(q===vic||d<R*(q.team==='US'?0.55:0.45)&&A.blastOpen({x,y,z},q.x,q.y,q.z)&&Math.random()<(q===vic?1:0.6)){A.killInf(q,null,'trap');if(g&&A.wound){if(legs&&q===vic&&A.goreLimbs)A.goreLimbs(q,['legL','legR'],{x:0,y:1,z:0},3);A.wound(q,'HE',{x,y,z},null,q===vic?(legs?0.8:0.6):Math.min(0.99,0.75+d/R*0.3))}}
  else if(d<R*1.8&&q.team==='US'){q.hold=Math.max(q.hold||0,rr(2,4));q.stance=2}}}
function screamFor(c,n){if(!window.SFX||!SFX.scream)return;let k=0;const go=()=>{if(k++>=n||A.era!=='vn')return;const o=SFX.scream({x:c.x,y:c.y+0.4,z:c.z},rr(0.92,1.12),(A.sel&&A.sel.vol?A.sel.vol.inf:1),null,'shot');if(o)VL.pend.push({t:A.time+o.len+rr(0.1,0.4),f:go})};go()}
function pitMesh(c,x,z,y,g){if(A.HEADLESS||!A.scene)return;const grp=new T.Group();grp.position.set(x,y,z);const hole=new T.Mesh(new T.PlaneGeometry(1.5,1.5).rotateX(-Math.PI/2),A.mat(0x0a0806,{basic:1}));hole.position.y=0.04;grp.add(hole);
 for(let i=0;i<4;i++){const b=new T.Mesh(new T.BoxGeometry(1.6,0.05,0.12),A.mat(0x5a4a2c,{}));b.position.set(rr(-0.6,0.6),0.06,rr(-0.7,0.7));b.rotation.set(rr(-0.5,0.5),rr(0,3),rr(-0.6,0.6));grp.add(b)} // the broken lid of sticks and leaves
 if(g)for(let i=0;i<9;i++){const st=new T.Mesh(new T.BoxGeometry(0.04,0.75,0.04),A.mat(i<5&&A.sel&&A.sel.blood!==false?0x5a120c:0x6a5634,{}));st.position.set(rr(-0.4,0.4),-0.05+rr(0,0.35),rr(-0.4,0.4));st.rotation.set(rr(-0.3,0.3),0,rr(-0.3,0.3));grp.add(st)} // stakes through him, the tips dark
 A.scene.add(grp);VL.props.push(grp);VL.pits.push({grp,t:0,c})}
function swingMesh(x,z,y,yaw,g){if(A.HEADLESS||!A.scene)return;const pv=new T.Group();pv.position.set(x,y+3.1,z);pv.rotation.y=yaw+Math.PI/2;const b=new T.Mesh(new T.BoxGeometry(0.9,1.2,0.12),A.mat(0x4e3d24,{}));b.position.y=-1.9;pv.add(b);
 for(let i=0;i<12;i++){const sp=new T.Mesh(new T.BoxGeometry(0.03,0.03,0.42),A.mat(g&&i%2&&A.sel&&A.sel.blood!==false?0x5a120c:0x3a3226,{}));sp.position.set(rr(-0.38,0.38),rr(-0.5,0.5),0.26);b.add(sp)}
 for(const x2 of[-0.3,0.3]){const rp=new T.Mesh(new T.BoxGeometry(0.02,1.4,0.02),A.mat(0x6b5a3a,{}));rp.position.set(x2,-0.65,0);pv.add(rp)}pv.rotation.z=0;pv.userData.sw=-1.3;A.scene.add(pv);VL.props.push(pv);VL.pits.push({grp:pv,t:0,swing:1})}
// men who saw it: freeze, scream for a medic, curse; some go down on a knee and throw up
function react(x,z,kind){const near=A.inf.filter(s=>s.alive&&!s.ride&&s.team==='US'&&Math.hypot(s.x-x,s.z-z)<40).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));if(!near.length)return;
 A.vnStats.panic++;let nv=0;for(const s of near){s.hold=Math.max(s.hold||0,rr(4,8));s.shock=A.time+rr(30,60);s.yaw=Math.atan2(x-s.x,z-s.z);if(nv<2&&!s.vm&&Math.random()<0.45){nv++;VL.pend.push({t:A.time+rr(1.5,4),f:()=>vomit(s)})}}
 sayNow(near[0],'trap');if(near[1])VL.pend.push({t:A.time+rr(2.2,3.2),f:()=>sayNow(near[1],goreOn()?'medic':'trap')});if(near[2])VL.pend.push({t:A.time+rr(5,7),f:()=>sayNow(near[2],'panic')})}
function vomit(s){if(!s.alive||s.ride||s.vm)return;A.vnStats.vomit++;s.hold=Math.max(s.hold||0,7);s.vm={t:0,len:rr(4.5,6.5),m:A.HEADLESS?null:poseMesh(s.team,'body',s),rt:rr(0.3,0.8)};
 if(s.vm.m){A.scene.add(s.vm.m);if(s.mesh)s.mesh.visible=false}if(A.press)A.press.ev('vomit',s.x,s.y+0.9,s.z,{delay:1.2,keep:3,far:40});if(Math.random()<0.5)VL.pend.push({t:A.time+rr(0.2,1),f:()=>sayNow(s,'vomit')});VL.vom.push(s)}
function vomStep(dt){for(let i=VL.vom.length-1;i>=0;i--){const s=VL.vom[i],V=s.vm;if(!V){VL.vom.splice(i,1);continue}V.t+=dt;
  if(!s.alive||s.ride||V.t>V.len||!A.inf.includes(s)){if(V.m)freeMesh(V.m);if(s.mesh&&!s.gone)s.mesh.visible=true;s.vm=null;VL.vom.splice(i,1);continue}
  s.hold=Math.max(s.hold,0.3);const k=Math.min(1,V.t/0.5),heave=Math.max(0,Math.sin(V.t*5.5))*0.25;
  if(V.m){V.m.position.set(s.x,A.H(s.x,s.z),s.z);V.m.rotation.set(0,s.yaw,0);setPose(V.m,0.82-0.36*k,(0.55+heave)*k,-0.7*k,-0.5*k,-1.5*k,0.25*k)}
  V.rt-=dt;if(V.rt<=0){V.rt=rr(1.6,2.6);if(window.SFX&&SFX.retch&&A.camPos&&Math.hypot(s.x-A.camPos.x,s.z-A.camPos.z)<70)SFX.retch({x:s.x,y:s.y+0.8,z:s.z},A.sel&&A.sel.vol?A.sel.vol.inf:1);
   if(!A.HEADLESS)for(let j=0;j<5;j++)A.fx('dirt',s.x+Math.sin(s.yaw)*0.55,s.y+0.75,s.z+Math.cos(s.yaw)*0.55,Math.sin(s.yaw)*rr(0.3,1)+rr(-0.3,0.3),rr(-0.5,0.4),Math.cos(s.yaw)*rr(0.3,1)+rr(-0.3,0.3),0.7,0.06,0,14)}}}
function pitStep(dt){for(let i=VL.pits.length-1;i>=0;i--){const P=VL.pits[i];P.t+=dt;
  if(P.swing){const u=Math.min(1,P.t/0.35);P.grp.rotation.z=-1.3*(1-u*u)+(u>=1?Math.sin(P.t*6)*0.25*Math.exp(-(P.t-0.35)*1.5):0)}
  if(P.c){const c=P.c;if(c.mesh&&c.pit&&A.inf.includes(c)){const m=c.mesh,tw=Math.sin(P.t*14)*Math.max(0,1-P.t/5)*0.15;m.position.set(c.x,c.pit.y-0.95,c.z);m.rotation.set(0,c.pit.yaw,0);if(m.hips)setPose(m,0.82,0.35+tw,-2.5+tw*3,-1.9-tw*2,-0.4,0.3)}} // impaled in the pit, still moving at first
  if(P.t>21){if(P.grp.parent)P.grp.parent.remove(P.grp);const j=VL.props.indexOf(P.grp);if(j>=0)VL.props.splice(j,1);VL.pits.splice(i,1)}}}
// ---- the squad after a massacre: slower, hesitant, refusing to go forward, more panic lines; it lasts the match ----
function moraleStep(dt){if(VL.civK<=0)return;VL.shT-=dt;if(VL.shT>0)return;VL.shT=rr(6,12);const pl=A.player;
 for(const s of A.inf)if(s.alive&&!s.ride&&s.team==='US'&&!(s.engT>0)&&Math.random()<0.25*VL.civK){s.hold=Math.max(s.hold||0,rr(3,7));s.shock=Math.max(s.shock||0,A.time+20);A.vnStats.refuse++}
 const P=A.camPos;if(P&&Math.random()<0.5){const F=A.inf.filter(s=>s.alive&&!s.ride&&s.team==='US'&&s.hold>0&&Math.hypot(s.x-P.x,s.z-P.z)<70);if(F.length)sayNow(F[Math.random()*F.length|0],'shaken')}
 if(pl&&pl.alive&&pl.team==='US'&&A.callouts&&Math.random()<0.35)try{A.callouts.event('shaken',{})}catch(e){}}
function vnStep(dt){if(!VL.on)return;
 for(let i=VL.pend.length-1;i>=0;i--){const p=VL.pend[i];if(A.time>=p.t){VL.pend.splice(i,1);try{p.f()}catch(e){console.warn('vnlife',e)}}}
 civStep(dt);ambStep(dt);vomStep(dt);pitStep(dt);moraleStep(dt);
 if((VL.ambT-=dt)<=0)VL.ambT=ambush()?rr(110,200):rr(15,25);
 if((VL.trapT-=dt)<=0)VL.trapT=trap()?rr(95,150):rr(8,14)}
{const u0=A.updateInf;A.updateInf=function(dt){u0(dt);try{vnStep(dt)}catch(e){console.warn('vnlife',e);VL.on=false}}}
{const s0=A.startMatch;A.startMatch=function(){const r=s0.apply(this,arguments);try{vnInit()}catch(e){console.warn('vnlife init',e);VL.on=false}return r}}
// ---- safety net: whatever goes wrong with a man above, no body stays and nobody hangs around half dead. Runs on its own clock ----
A.BODY={max:28,ride:20,fixed:{}}; // s a dead man may stay at the very most, s a man may tumble off a tank; fixed counts what the net had to clear
{const u0=A.updateInf,note=k=>{A.BODY.fixed[k]=(A.BODY.fixed[k]||0)+1};let n=0;
 const lose=m=>{if(!m)return;if(m.userData.pool)freeMesh(m);else if(m.parent)m.parent.remove(m)};
 const bury=s=>{const r=s.ride;if(r){if(r.t&&r.t.rider===s)r.t.rider=null;dropPass(r.t,s);lose(r.m);s.ride=null}lose(s.base);s.base=null;if(s.vm){lose(s.vm.m);s.vm=null}lose(s.mesh);s.mesh=null};
 A.updateInf=function(dt){try{u0(dt)}catch(e){console.warn('infantry',e);note('error')}if((n+=dt)<0.5)return;const d=n;n=0;
  for(let i=A.inf.length-1;i>=0;i--){const s=A.inf[i];
   if(!s.alive||!isFinite(s.x+s.y+s.z)){s.net=(s.net||0)+d;if(s.net>A.BODY.max||s.alive){note('soldier');s.alive=false;bury(s);A.inf.splice(i,1)}continue}
   const r=s.ride;if(r&&r.st!=='fall'&&r.st!=='getup'){if(A.tanks.indexOf(r.t)<0){note('rider');A.knockRider(s,null,0,true)}}
   else if(r){r.net=(r.net||0)+d;if(r.net>A.BODY.ride){note('rider');endRide(s,true)}}
   if(s.car&&(s.car.dead||A.jeeps&&A.jeeps.indexOf(s.car)<0)){note('jeep');s.car=null;if(A.footSeat)A.footSeat(s,false)}
   if(s.mesh&&!s.mesh.parent&&!s.ride&&A.scene){note('unseen');A.scene.add(s.mesh)}}
  for(let i=A.crew.length-1;i>=0;i--){const c=A.crew[i];if(c.t>100){note('crew');lose(c.mesh);A.crew.splice(i,1)}}
  for(let i=A.civ.length-1;i>=0;i--){const c=A.civ[i];if(!c.alive&&(c.net=(c.net||0)+d)>A.BODY.max+4){note('villager');lose(c.mesh);A.civ.splice(i,1)}}}}
A.vnLife=VL;A.vnTrap=trap;A.vnAmbush=ambush;
})(window.AH);
// ---------- infantry chatter: original lines, a little silly, shown as bubbles and spoken where the phone has a voice ----------
// Sparse on purpose: an ambient line every 18-35 s near the camera; events (boom, capture, mounting) have their own ~8 s cooldown.
// Each team/kind draws from a shuffled deck, so no line repeats until the whole deck has been heard.
(function(A){
const L={US:{
 idle:["Anybody got a dry sock? Asking for the whole platoon.","Sarge said it's a short walk. Sarge said that in Sicily too.","I joined for the free trip to France. Nobody mentioned the walking.",
  "When I get home I'm opening a diner. Pancakes. Just pancakes.","Who keeps putting hedgerows around every single field?","My mom still thinks I'm a cook.","Is it lunch yet? It feels like lunch.",
  "Okay, which way is Berlin? Roughly?","I traded my chocolate for a cow. Long story. The cow left.","Ten bucks says that steeple has a sniper in it.","My rifle's cleaner than my socks. Priorities.",
  "Three days in France and I still can't say croissant.","If this hedgerow has another hedgerow behind it, I quit.","Who packed my rations? It's crackers and regret.","I wrote my girl a letter. It's mostly about mud.",
  "Somebody tell the cows we're the good guys.","Fifth apple orchard today. I'm basically a farmer now.","Hey Doc, does foot rot count as a wound?","My helmet's got more dents than my dad's Ford.",
  "Lieutenant's map is upside down. I'm not gonna be the one to say it.","Bet the Navy's eating steak right now.","I can hear my stomach over the artillery.","Back home I was scared of my neighbor's goose. Look at me now.",
  "Every French village looks the same. Pretty, though.","Carry the radio, they said. It'll be fun, they said.","I named my rifle Betty. Betty gets me.","Pretty sure I've walked to Paris and back twice.",
  "If we win this I'm sleeping for a month.","My boots squeak. The whole German army knows I'm coming.","Who's got the cards? I owe somebody forty cigarettes.","Somebody check on Miller, he's talking to the hedge again.",
  "Is it bonjour or bon voyage? I keep saying both.","I've had this canteen of coffee since England. It's vintage now.","Stay spread out. One grenade, one guy. Basic math.","My kid brother wanted to come. I told him the food's bad. It's worse.",
  "Quiet sector, huh? Real quiet. Love the quiet.","I swear this mud is following me.","Rumor is there's hot chow at the CP. Rumor is a liar.","My feet have filed a formal complaint.",
  "Eyes open. This road's too nice.","Gum? I got gum. I got nothing else, but I got gum.","Sarge, if I find a bicycle can I keep it?","Why do the cows get the shady side of the field?",
  "I'm telling my grandkids I won this war personally.","Keep your head down, Ohio!","This field better be worth it."],
 friendTank:["Big friend coming through! Make a hole!","Hey tankers, got room for one more?","Nice ride, fellas! Mind the toes!","Go get 'em, tin can!","That tank's louder than my uncle at Thanksgiving.",
  "Stay behind the Sherman, it's a walking wall.","Tank's here! Okay, now I'm brave.","Hey tank, there's a machine gun in that barn. Go say hi.","Smells like gasoline and good news.",
  "Our armor's up, keep pace with it!","Careful, I don't think that thing has brakes.","Tankers get seats. Seats! Lucky dogs."],
 enemyTank:["TANK! Get off the road!","Where's the bazooka guy? Where is he ALWAYS?","Panzer! That is definitely a Panzer!","Everybody find a ditch! Any ditch!",
  "Enemy armor! Nobody try to look cool, just hide!","That's a big one. That's a really big one.","Tank on the left! My other left!","Call it in! Panzer at the tree line!",
  "Don't shoot it with your rifle, it just makes it mad!","Get me a bazooka, a tank destroyer, a miracle, anything!","It's turning the turret our way. Bye!"],
 boom:["Whoa! That turret just left for the moon!","Did everybody see that? Tell me you saw that!","Somebody write that down, that was a home run!","Holy smokes, there goes the hat!",
  "That's gonna leave a mark.","I felt that one in my teeth.","Scratch one tank! Drinks are on Ohio!","Turret's airborne! Is that a new record?","Nobody's driving that one home.",
  "Fireworks! And it's not even the Fourth.","That's one less thing to worry about."],
 fire:["They're shooting at us! Rude!","Down! Down! Get down!","Medic! ...never mind, I'm good!","Return fire, return fire!","Contact front! Where's front? THAT way!",
  "That one went right past my ear!","Hit the dirt! The dirt hit back!","Machine gun! Stay low and crawl!","Who's shooting? Somebody find who's shooting!",
  "Okay that was close. I'm moving.","Suppress that window!"],
 cap:["Point's ours! Somebody plant something!","That's how Brooklyn does it!","Hold it, boys, they'll want it back.","Flag's up! Well, imagine a flag.","Dig in! This dirt is ours now.",
  "Got it! Nobody touch anything, could be booby-trapped.","Area secure! Mostly! Probably!","Good work, fellas, now don't get comfy.","We took it! Write home about it later.",
  "Set up the MG, they're coming back for sure.","Another town on the list. Can't pronounce this one either."],
 mount:["Mind if we hitch a ride?","Taxi! Hold up, tankers!","Room on the back? Great, I'm taking the warm part.","Free ride! Best day in France so far.","Scoot over, Joe, it's my turn on the deck.",
  "My feet thank you, tankers.","Climbing aboard! Don't hit the gas yet!","Engine deck's warm. I may never leave.","Giddy up, iron horse!","We'll watch your back, you watch the road.","Two stops to Berlin, please."],
 hop:["Contact! Everybody off!","Off the tank, off the tank!","That's our stop! Go go go!","Bail off! Spread out!","Thanks for the ride! Now we work!","Getting off before the shooting part!",
  "Dismount! Find cover!","Jump! Don't land on your rifle!","Ride's over, boys, hit the ground!","They've spotted us! Off!"]},
GER:{ // German infantry speak German only (bubble and voice: the UI picks a German voice for team GER)
 idle:["Hans, du hast gesagt, das hier ist ein ruhiger Abschnitt.","Ja, ja, ich grabe ja schon. Schon wieder.","Mein Gott, noch eine Hecke.","Der Kaffee ist Ersatz, das Brot ist Ersatz. Nur der Dreck ist echt.","Paul, dein Helm sitzt verkehrt herum.",
  "Schnell, schnell! Meine Beine sind nicht schnell.","Wer hat den Tiger in die Scheune gestellt?","Ich war Bäcker. Ein guter Bäcker. Und jetzt das hier.","Ist das unsere Artillerie oder deren? Weiß kein Mensch.","Ach, meine Stiefel sind voller Acker.",
  "Meine Mutter schickt jede Woche Socken. Vierzig Paar Socken und nichts zu essen.","Der Feldwebel sagt, ausruhen können wir nach dem Krieg.","Seit Ostern keine anständige Wurst mehr gesehen.","Klaus, hör auf, die Kühe zu füttern. Die sind nicht auf unserer Seite.",
  "Jemand hat meinen guten Löffel geklaut. Das ist das eigentliche Verbrechen hier.","Bei uns in Bayern gibt es richtige Berge. Das hier ist nur buckliges Gras.","Mein Kamerad schnarcht lauter als die Artillerie.","Graben, marschieren, graben. Ich bin ein sehr müder Maulwurf.",
  "Laut Karte ist hier eine Straße. Die Karte lügt.","Bitte, nur einen Tag ohne Regen. Einen einzigen.","Ich hab meinem Mädchen geschrieben. Es geht hauptsächlich um Kartoffeln.","Otto hat Wein im Keller gefunden. Jetzt ist Otto sehr mutig.",
  "Wunderbar. Noch ein Obstgarten. Heute Abend wieder Äpfel.","Wenn der Leutnant fragt: Ich war die ganze Zeit hier.","Mein Gewehr ist älter als ich und meckert weniger.","Kopf runter, Willi! Du hast nur den einen.",
  "Im Radio heißt es, alles läuft nach Plan. Welcher Plan?","Wer hat die Ziehharmonika mitgebracht? Weg damit, die hören uns doch.","Diese Stiefel sind für Paraden gemacht, nicht für Matsch.","Ich vermisse mein Fahrrad. Gutes Rad. Schnelles Rad.",
  "Den Kirchturm da mag ich nicht. Keiner mag den Kirchturm.","Gefreiter Braun, aufwachen, du hast Wache.","Meine Oma marschiert schneller als diese Kolonne.","Noch eine Hecke, und ich werde selbst zum Igel.",
  "Zu ruhig. Ruhig ist nie gut.","Wenn das vorbei ist, schlafe ich ein Jahr. Vielleicht zwei.","Auseinander, Männer. Eine Granate, ein Mann.","Feldpost ist da! Für alle, außer für mich.",
  "Wer kocht hier? Riecht wie ein Stiefel. Ach so. Es ist ein Stiefel.","Ruhe! Ich will die Motoren hören.","Danke für nichts, Regen.","Hat jemand Feuer? Meine Streichhölzer sind seit Tagen nass.",
  "Die Feldküche kommt später, sagen sie. Seit drei Tagen später.","Mein Spaten hat mehr gearbeitet als die halbe Kompanie.","Wer liegt schon wieder auf meinem Platz im Graben?","Ich hab das Brot für morgen schon gegessen. Und das für übermorgen.",
  "Kalt heute. Meine Zehen haben sich abgemeldet.","Fritz, das ist kein Tarnnetz, das ist meine Decke.","Noch zwei Stunden bis zur Ablösung. Oder zwanzig. Wer zählt schon."],
 friendTank:["Unser Panzer! Bleibt dahinter!","Panzer kommt, aus dem Weg!","Gut, die große Katze ist da.","Pass auf die Ketten auf, Klaus!","Na endlich. Jetzt haben wir eine Chance.",
  "Panzer! Da ist ein MG in der Hecke, hilf uns mal!","Bleibt dicht am Panzer, das ist unser Regenschirm.","Die Panzerleute haben Sitze und ein Dach. Muss schön sein.","Hans, stell dich nicht hinter den Auspuff, sonst stinkst du eine Woche.",
  "Panzer vor! Endlich mal gute Nachrichten.","Platz machen, der hält für niemanden an.","Langsam da vorne, wir laufen nicht so schnell!"],
 enemyTank:["Achtung! Ami-Panzer!","Sherman! Wer hat die Panzerfaust?","Panzer! Ab in den Graben!","Da kommt die Blechbüchse!","Panzer von links! Laufen, nicht bewundern!",
  "Wo ist unsere Pak? Wo ist die eigentlich jemals?","Feindpanzer! Nicht mit dem Gewehr, das macht ihn nur wütend.","Der sieht uns! Weg, weg!","Holt den Panzerschreck! Schnell!",
  "Das ist ein großes Problem mit Ketten dran.","Der Turm dreht sich. Schlechtes Zeichen. Sehr schlecht.","Alle flach hinlegen und nicht bewegen!"],
 boom:["Der Turm fliegt!","So funktionieren Türme aber nicht!","Hast du das gesehen? So hoch!","Ha! Holt mal jemand den Hut zurück!","Mein Gott, der ist erledigt.",
  "Jawohl! Kaputt!","Das hab ich bis in den Magen gespürt.","Mit dem fährt keiner mehr nach Hause.","Der Turm landet bestimmt in Paris.","Wie Feuerwerk an Silvester!","Wunderbar. Laut, aber wunderbar.","Das gibt eine Beule. Eine große."],
 fire:["Die schießen! Runter!","Achtung! Deckung!","Sanitäter! ...nein, geht schon.","Feuer erwidern, Feuer erwidern!","Feind in der Hecke!","Die war knapp am Ohr vorbei!",
  "Köpfe runter, Männer!","Maschinengewehr! Kriechen, kriechen!","Woher kommt das? Findet ihn!","Zu nah! Ich geh hier weg!","Aufs Fenster schießen!","Liegen bleiben! Nicht aufstehen!"],
 cap:["Das Feld gehört uns! Vorerst.","Hier halten, die kommen wieder.","Gut! Jetzt graben. Schon wieder.","Haben wir! Macht es euch bloß nicht bequem.","Jawohl! MG in Stellung!",
  "Punkt genommen. Sagt mal jemand dem Feldwebel Bescheid.","Wieder unser! Das geht hin und her wie beim Fußball.","Schaut mal im Keller nach. Wegen der Sicherheit. Und wegen dem Wein.","Eingraben, Männer, die kommen immer zurück.",
  "Noch ein Dorf. Den Namen kann ich auch nicht aussprechen.","Gute Arbeit! Jetzt warten wir auf den Beschuss."],
 mount:["Panzertaxi! Wartet auf uns!","Hinten noch Platz? Danke!","Das Motordeck ist warm! Herrlich!","Meine Füße sagen danke schön.","Ich steig auf, noch nicht losfahren!","Freifahrt! Bester Tag seit Wochen.",
  "Wir passen hinten auf, ihr auf die Straße.","Rutsch rüber, Willi, das ist mein Platz.","Fährt der nach Hause? Nein? Schade.","Ja, viel besser als laufen.","Halt still, du eiserner Gaul."],
 hop:["Feindberührung! Alle runter!","Runter vom Panzer!","Unsere Haltestelle! Los, los!","Danke fürs Mitnehmen, jetzt wird gearbeitet!","Runter, bevor es knallt!","Ausschwärmen! Deckung suchen!",
  "Springen! Vorsicht, die Ketten!","Fahrt ist vorbei, Männer, runter!","Die sehen uns! Runter, runter!","Absitzen! Schnell!"]}};
// Soviet infantry (Allied side on maps with allies:'SOV'): Red Army riflemen, Russian only (no pack: the phone's ru-RU voice reads them).
L.SOV={
 idle:["Махорки не найдётся?","Скорей бы кухня приехала.","Мать писала, в деревне всё тихо.","Опять копать. Всю войну копаем.","Ноги промочил. Сапоги текут.","До Берлина ещё топать и топать.",
  "Сто граммов бы сейчас.","Политрук опять стихи читать будет.","Товарищ сержант, а когда спать?","Земля тут хорошая. Чернозём.","Каска тяжёлая, зато голова цела.",
  "Вася, не храпи в окопе.","После войны женюсь. Честное слово.","Держись ближе к танку, ребята."],
 boom:["Ложись!","Мина! Ложись!","Артналёт! В укрытие!","Мать честная, близко!","Голову не поднимать!","Ой, мамочки!","Санитар! Сюда!"],
 fire:["Огонь!","Бей фашистов!","Короткими, короткими!","Вон он, в окне! Огонь!","Патроны! Диск давай!","Не жалей патронов!","Гранату! Гранату туда!"],
 panic:["Откуда бьют?! Откуда?!","Пулемёт! Не высовываться!","Ой, мамочки, мамочки...","Санитар! Санитара сюда!","Не бежать! Ни шагу назад!","Ребята, они везде!","Твою мать, рядом рвётся!"],
 cap:["Точка наша! Закрепляемся!","Окапываться! Быстро!","Взяли! Ура!","Держать позицию, ни шагу назад!"],
 mount:["На броню, ребята!","Подвинься, это моё место.","Держись крепче, механик гонит.","Хорошо ехать, а не топать.","Прокати до Берлина, браток!","Ноги на гусеницу не ставь!"],
 hop:["С брони! Живо!","Слезай, приехали!","Рассыпаться! В укрытие!","Спешиться! Вперёд!","Осторожно, гусеница!","Ура! Вперёд, за мной!"]};
// British infantry (Allied side on maps with allies:'UK'): Tommies, tea and understatement. 'shown~spoken' gives a separate spoken form.
L.UK={
 idle:["Anyone fancy a brew? I've got the kettle and half a biscuit.","Lovely bit of countryside, this. Shame about the Germans.","Mum thinks I'm guarding a lighthouse in Kent.","Another orchard. I shan't eat an apple again as long as I live.",
  "Right then lads, keep your heads down and your tea hot.","Is it just me, or is Holland mostly ditches?","Corporal says it's a short walk to Arnhem. Corporal said that about Caen.","I'd give my left boot for a proper fry-up.",
  "Chin up, Nobby. Could be raining. Oh. It is raining.","Don't mind me, just having a little sit-down in this ditch.","Bit nippy, isn't it?","If that windmill has a sniper in it, I'm writing to my MP.",
  "My feet have handed in their notice.","They told me the Dutch would have cheese. Where's the cheese?","Keep spread out, chaps. One grenade, one bloke.",
  "Lieutenant's reading the map upside down again. Not my place to say.~Leftenant's reading the map upside down again. Not my place to say.",
  "When this is over I'm opening a tea shop. Scones. Just scones.","Who packed this compo ration? It's all oatmeal blocks and sorrow.","Stiff upper lip, lads. Stiff everything, really, it's freezing.",
  "Quiet, isn't it? I don't care for quiet.","Pass the char, there's a good chap.~Pass the char, there's a good chahp.","I could murder a pint of bitter.",
  "Steady on, Higgins, that's my mess tin.","Bloody polders. Flat as a pancake and twice as soggy.~Bluddy polders. Flat as a pancake and twice as soggy.",
  "Cor blimey, me boots are full o' canal.~Cor blimey, my boots are full of canal.","Och, this is nothing. You should see Glasgow in August.",
  "Ey up, Sarge. Any chance of a brew?~Eh up, Sarge. Any chance of a brew?","Duw, my socks are wetter than the Rhondda.~Dew, my socks are wetter than the Rhondda.","I say, has anyone seen my good pipe?",
  "Chip chip, cheerio, and all that. Which way is the front?","Bully beef again. Bob's your uncle, Fanny's your aunt, and I'm still hungry.","Sergeant says if I polish my boots once more he'll make me Prime Minister.",
  "Blimey, it's colder than a mother-in-law's welcome.","Crikey, my tea's gone cold. Again.","Keep calm and dig in, as my nan says. She doesn't, actually."],
 friendTank:["Here comes the cavalry! Make way!","Hello, tankies! Room for a small one?","Stay behind the Cromwell, lads, it's a walking garden wall.","Go on, give them what for!",
  "Smells like petrol and good news.","Tank's here! Right, I feel ever so much braver.","Oi, tank! Machine gun in that farmhouse. Do pop round.","Mind my toes, you great tin elephant!",
  "Keep pace with the armour, chaps!","Lucky beggars get seats. Seats!","Cor, look at her go. Lovely bit of kit.","Ey up, tankies are here. About time an' all.~Eh up, tankies are here. About time and all.",
  "Morning, gentlemen! Got the kettle on in there?","Och, follow the big tin can, lads."],
 enemyTank:["Where's the PIAT? Where's the PIAT man?","Panzer! That is most definitely a Panzer!","Everyone into the ditch! Any ditch!",
  "Enemy armour! Don't try to look brave, just hide!","Crikey, that's a big one.","Tank on the left! No, your other left!","Don't shoot it with your rifle, you'll only annoy it!",
  "Get on the blower, we need anti-tank up here!","Turret's turning our way. Cheerio!","Gordon Bennett, that's a Tiger!","Blimey, he's got a gun the size of a drainpipe!",
  "Bloody hell, it's coming this way!~Bluddy hell, it's coming this way!","Leg it, lads! Leg it!"],
 boom:["Blimey! That turret's gone to the moon!","Did you see that? Tell me you saw that!","Jolly good shot, whoever that was!","Cor, there goes his hat!",
  "That's going to leave a mark.","Felt that one in my fillings.","Nobody's driving that one home.","Fireworks! And it's not even Guy Fawkes.","Well, that's rather done for, isn't it?",
  "Bob's your uncle, he's brewed up!","Lovely! Absolutely lovely!","Strewth, I felt that in my boots!"],
 fire:["They're shooting at us! How rude!","Down! Get down!","Medic! Oh, never mind, I'm all right.","Return fire, chaps!","Contact front! Which way's front? That way!",
  "That one went right past my ear!","Hit the deck! The deck hit back!","Spandau! Keep low and crawl!","Who's shooting? Somebody find him!","Steady on, that was close!",
  "Bren gun, give 'em a squirt!~Bren gun, give them a squirt!","Cheeky blighters are in the hedge!","Keep your heads down, lads, you only get one!","Rapid fire! Show 'em the mad minute!~Rapid fire! Show them the mad minute!"],
 panic:["Bloody hell, they're shooting at us!~Bluddy hell, they're shooting at us!","Oh crikey, oh crikey, oh crikey!","Where the devil is that coming from?!","Get down! Get your bloody head down!","Blimey, that nearly took my head off!",
  "I'm hit! No, wait. I'm not hit. Phew.","Shoot back, for heaven's sake!","They're everywhere! Steady, steady!","Keep calm and keep your head down!","Mother of God, that was close!",
  "Gordon Bennett, I want my mum!","Strewth! Strewth! Strewth!","Medic! Somebody! Anybody!","Mortars! Get in the hole!"],
 cap:["Objective taken! Somebody put the kettle on!","That's how it's done in Yorkshire!","Hold it, lads, they'll want it back.","Union Jack's up! Well, imagine one.","Dig in! This mud is ours now.",
  "Got it! Nobody touch anything, could be booby-trapped.","Secure! Mostly. Probably.","Good work, chaps. Don't get comfortable.","Bren gun over there, they'll be back.","Another village I can't pronounce.",
  "Tally-ho! Jolly good show!","Bob's your uncle, it's ours!","Right then, lads. Tea break. Five minutes.","Rule Britannia, and pass the biscuits!"],
 mount:["Mind if we hitch a ride?","Taxi! Hold on, tankies!","Room on the back? Splendid, I'll take the warm bit.","Free ride! Best day in Holland so far.",
  "My feet thank you, gentlemen.","Climbing aboard! Don't hit the throttle yet!","Engine deck's lovely and warm. I may never leave.","Gee up, iron horse!","Two to Arnhem, please.",
  "Cor, first class travel this is!","Ta very much, driver. Mind the bumps.","Any chance of a cuppa up here?"],
 hop:["Contact! Everybody off!","Off the tank, off the tank!","That's our stop! Go go go!","Debus! Spread out!","Thanks for the lift! Now we earn our pay!","Getting off before the noisy bit!",
  "Dismount! Find some cover!","Jump! Mind the tracks!","Ride's over, lads, hit the ground!","They've spotted us! Off!","Cheerio, tankies! Mind how you go!","Off we pop! Into the ditch!"]};
// Vietnam era: US lines in English (GI banter), NVA (team 'GER') lines in Vietnamese only; spoken with a vi-VN voice.
const LV={US:{
 idle:["Anybody seen my other sock? It walked off on its own in this humidity.","Day forty of rain. Or the same rain, just very committed.","My boots have grown a whole new ecosystem.",
  "Short-timer here. Twenty-nine and a wake-up.","Who traded my peaches for ham and lima beans? Who does that?","Sarge says the hill's got a number, not a name. Figures.",
  "I came for the beaches. Nobody said the beaches were mostly mud.","This elephant grass is taller than my whole family.","Mail call better have cookies. Crushed cookies are fine.",
  "Leeches. Again. I'm basically a buffet.","When I get back to the World I'm buying a car with air conditioning.","Keep five meters, guys. Don't bunch up.",
  "Hey Doc, is it normal my feet are this color?","I swear the heat's got a heat of its own.","Pass the bug juice, these mosquitoes are organized.",
  "Told my girl it's like summer camp. With more helicopters.","Who's got a P-38? This pound cake isn't opening itself.","Lieutenant's reading the map again. Everybody act natural.",
  "That's not fog, that's my canteen evaporating.","My helmet cover's got more writing on it than my yearbook.","One more rice paddy and I'm learning to farm.",
  "Heard there's ice cream at the firebase. Heard wrong, probably.","Choppers sound like home now. That's weird, right?","Easy on the water, it's a long walk to that ridge.",
  "My rifle's cleaner than my mess kit. Priorities.","I miss cold milk. Just one glass of cold milk.","Wet season, dry season. I only ever see wet season.",
  "Somebody find a radio, I need some Motown.","Quiet out here. Too quiet. I hate the quiet.","Rumor says hot chow tonight. Rumor's been wrong all year.",
  "My poncho leaks. My poncho liner leaks. I leak.","Bet the Air Force has a swimming pool."],
 friendTank:["Patton coming through! Make a hole!","Hey tankers, got air conditioning in there? No? Thought so.","Stay behind the tank, it eats the bullets so we don't have to.",
  "Go get 'em, big green!","Love that diesel smell. Smells like backup.","Tank's up! Okay, now I'm brave.","Careful with those tracks, I just got my boots dry.",
  "Tankers get seats and a roof. Lucky dogs.","Hey tank, bunker on the ridge. Go knock.","Keep pace with the armor!","That thing's louder than my uncle's pickup."],
 enemyTank:["Enemy tank! On the ridge!","Where's the LAW? Who's got the LAW?","Tank! Get off the trail!","That's a big one. That's a really big one.",
  "Don't shoot it with your rifle, you'll just annoy it!","Find a ditch! Any ditch!","Get on the horn, we need armor up here!","Turret's turning our way! Move!",
  "Where's the recoilless? Somebody get the recoilless!","Tank in the tree line! Eleven o'clock!","Okay, nobody try to look cool. Just hide."],
 boom:["Whoa! That turret's headed for orbit!","Tell me somebody got that on film!","Scratch one tank!","Felt that one in my fillings.","Nobody's driving that one home.",
  "Fourth of July came early!","Somebody call that in. Big kaboom.","Turret's airborne! New record!","That's gonna leave a mark.","Ooh. That's a lot of fire."],
 fire:["Taking fire! Get down!","Contact! Tree line!","Doc! ...never mind, I'm good.","Return fire! Return fire!","That one zipped right past my ear!",
  "Stay low! Crawl, crawl!","Where's it coming from? Somebody find it!","Hit the dirt! The dirt's mostly water!","Machine gun! Heads down!","Pop smoke! Pop smoke!"],
 cap:["Hill's ours! For now.","Dig in, they'll want it back.","Secure! Mostly! Probably!","Set up the sixty, they're coming back for sure.","Good work. Don't get comfortable.",
  "Another hill with a number for a name.","We took it! Somebody tell the brass.","Check that bunker before anybody sits down.","Flag's up! Well, picture a flag.","Perimeter, people! Eyes out!"],
 mount:["Room on the deck? Great, I'm taking the warm part.","Taxi! Hold up, tankers!","Free ride! Best day in-country.","My feet thank you, Patton.",
  "Climbing aboard, don't hit the gas yet!","Scoot over, Martinez, it's my turn on the deck.","We'll watch the tree line, you watch the trail.",
  "Riding beats walking any day.","Engine deck's toasty. I may never leave.","Giddy up, iron horse!"],
 hop:["Contact! Everybody off!","Off the tank! Spread out!","That's our stop! Go go go!","Thanks for the lift, now we work!","Getting off before the loud part!",
  "Dismount! Find cover!","Jump! Mind the tracks!","Ride's over, hit the ground!","They've spotted us! Off!"]},
GER:{ // NVA: Vietnamese only
 idle:["Mưa cả tuần rồi, quần áo chẳng bao giờ khô.","Ai lấy mất cái bát của tôi thế?","Nhớ nồi cơm của mẹ quá.","Đường mòn này dài hơn tôi tưởng nhiều.",
  "Đôi dép lốp này còn bền hơn chân tôi.","Muỗi ở đây to như chim sẻ.","Tối nay ăn gì? Lại cơm nắm à?","Thằng Thắng ngáy còn to hơn pháo.","Đi khẽ thôi, nói bé thôi.",
  "Về quê, tôi sẽ ngủ ba ngày liền.","Cái mũ cối này nóng như cái nồi.","Lá ngụy trang héo hết rồi, thay lá mới đi.","Lâu lắm rồi chưa có thư nhà.",
  "Đỉa! Lại đỉa nữa rồi!","Trong rừng này con đường nào cũng giống nhau.","Bản đồ bảo có suối. Suối đâu?","Trời nóng thế này, uống bao nhiêu nước cũng không đủ.",
  "Giãn ra, đừng đi sát nhau.","Nhớ canh gác cho cẩn thận đấy.","Cơm hôm nay có muối vừng, sang quá!","Đôi chân này đi hết cả dãy Trường Sơn rồi.",
  "Yên tĩnh quá. Yên tĩnh thế này là không ổn.","Mẹ mà thấy tôi bẩn thế này thì mắng cho một trận.","Hết chiến tranh, tôi về mở quán phở.",
  "Võng của tôi lại bị ai nằm rồi.","Hôm nay đến lượt ai nấu cơm? Không phải tôi đâu nhé."],
 friendTank:["Xe tăng ta đến rồi! Bám theo nó!","Tránh đường cho xe tăng!","Có xe tăng đi cùng, yên tâm hẳn.","Coi chừng xích xe đấy!","Các anh lái xe sướng thật, có chỗ ngồi.",
  "Đi sát xe tăng, nó đỡ đạn cho mình.","Xe tăng ơi, có ụ súng trên đồi kìa!","Chậm thôi, bọn tôi đi bộ đấy!","Nghe tiếng máy mà ấm lòng.","Bám sát xe tăng!"],
 enemyTank:["Xe tăng địch! Nấp đi!","Xe tăng Mỹ! B40 đâu? Ai cầm B40?","Xe tăng bên trái! Chạy đi, đừng đứng nhìn!","Nó quay tháp pháo về phía mình rồi!",
  "Đừng bắn súng trường vào nó, vô ích!","Xuống hầm! Mau lên!","Gọi B41 lên đây!","To quá! Cái xe này to quá!","Xe tăng ở bìa rừng!","Nằm im, đừng nhúc nhích!"],
 boom:["Tháp pháo bay lên trời rồi!","Các cậu thấy chưa? Bay cao thế!","Xong rồi! Nó cháy rồi!","Nổ to thật, ù cả tai.","Chiếc đó không về được nữa.",
  "Như pháo hoa ngày Tết!","Ôi, tháp pháo rơi đâu mất rồi?","Hạ được một chiếc!","Rung hết cả ruột gan.","Khói đen kìa, nó đi đời rồi."],
 fire:["Nó bắn đấy! Nằm xuống!","Nấp đi! Nấp đi!","Cứu thương! À thôi, không sao.","Bắn trả! Bắn trả!","Viên đó sượt qua tai tôi!","Súng máy! Bò thấp xuống!",
  "Đạn ở đâu ra thế? Tìm nó đi!","Sát quá! Tôi đổi chỗ đây.","Bắn vào bụi cây kia!","Cúi đầu xuống!"],
 cap:["Chỗ này của ta rồi!","Đào công sự đi, địch sẽ quay lại.","Chiếm được rồi! Đừng ngồi nghỉ vội.","Đặt súng máy ở đây!","Tốt lắm, các đồng chí!",
  "Lại một ngọn đồi nữa.","Báo cho chỉ huy biết đi.","Giữ vững chỗ này!","Kiểm tra hầm trước khi ngồi xuống.","Thắng rồi! Nhưng đừng vui sớm."],
 mount:["Cho đi nhờ với!","Chờ với, xe tăng ơi!","Trên này còn chỗ không? Cảm ơn!","Nắp máy ấm thật, sướng quá.","Đôi chân tôi cảm ơn các anh.",
  "Đi nhờ còn hơn đi bộ!","Lên rồi! Đừng chạy vội!","Bọn tôi canh phía sau cho.","Xích ra một chút, chỗ của tôi đấy.","Cho đi thẳng vào Sài Gòn nhé!"],
 hop:["Có địch! Xuống hết!","Xuống xe! Xuống xe!","Đến nơi rồi! Nhanh lên!","Cảm ơn đã cho đi nhờ, giờ làm việc thôi!","Xuống mau, sắp nổ to rồi!",
  "Tản ra! Tìm chỗ nấp!","Nhảy đi! Cẩn thận xích xe!","Hết chuyến rồi, xuống đất!","Lộ rồi! Xuống mau!"]}};
// Vietnam moments (vnlife below): booby traps, tunnel ambushes, the player killing villagers, men coming apart
Object.assign(LV.US,{
 panic:["Where's it coming from?! Where the hell is it coming from?!","I can't see 'em! I can't see anything!","Oh God, oh God, oh God.","Get down! Get your damn head down!",
  "Somebody shoot back! Anybody!","They're in the trees! They're everywhere!","I'm not dying in this shithole! Not today!","Mama... I want to go home.","Keep firing! Don't stop!","Doc! Where's Doc?!"],
 trap:["Medic! Medic! Oh Jesus, MEDIC!","Don't move! Nobody fucking move!","He's on the stakes! Oh God, he's on the stakes!","Booby trap! Freeze! Everybody freeze!",
  "Get him out! Get him out of there!","Watch your feet! Watch where you step!","Oh Christ, his legs... his legs are gone!","Tripwire! Son of a bitch, tripwire!",
  "Don't look at him. Don't look. Just keep your eyes on the trail.","I told him. I told him to walk in my steps.","Corpsman up! Corpsman up!","Fuck this place! Fuck this whole goddamn country!"],
 medic:["Hold on, man, hold on! Doc's coming!","Press on it! Press on it harder!","Stay with me! Look at me! Stay with me!","Oh God, there's so much blood.",
  "Somebody get a dust-off in here!","I can't stop it! I can't stop the bleeding!","Don't you die on me! Don't you fucking die!","Talk to me, buddy. Talk to me."],
 vomit:["I'm gonna be sick... oh God...","Don't look at it. Don't look at it.","I can't... I can't breathe...","That smell... Jesus, that smell."],
 ambush:["They came out of the ground! The ground!","Tunnel! Spider hole behind us!","Ambush! Ambush! Left side!","Where'd they come from?! There was nobody there!",
  "They're popping up behind the paddy wall!","Frag the hole! Somebody frag that hole!","They were under us the whole time!","Contact rear! They're behind us!"],
 civ:["Cease fire! Cease fire! Those are civilians!","What the hell did you just do?!","Those were farmers, man! Just farmers!","Stop! Stop the gun! There's kids out there!",
  "Jesus Christ, what's wrong with you?!","That's murder! You hear me? That's murder!","I'm not doing this. I'm not doing this shit.","Somebody stop that tank!",
  "Oh God... that was a woman. That was an old woman.","Check your fire! God damn it, check your fire!"],
 shaken:["I can't stop seeing it.","We're not supposed to... this isn't what we're supposed to do.","I'm not going up there. I'm not.","My hands won't stop shaking.",
  "Nobody says a word about this. Ever.","Why'd they do that? Why'd they do that?","I just want to go home.","I don't care what the LT says, I'm staying right here."]});
Object.assign(LV.GER,{
 panic:["Nó bắn từ đâu?! Từ đâu?!","Nằm xuống! Cúi đầu xuống!","Trời ơi, trời ơi!","Bắn lại đi! Ai bắn lại đi chứ!","Mẹ ơi...","Chúng nó ở khắp nơi!","Đừng chạy! Giữ vị trí!","Mẹ kiếp, gần quá!"],
 ambush:["Xông lên! Ra khỏi hầm!","Bắn! Bắn bọn Mỹ đi!","Đánh nhanh, rút nhanh!","Ra! Ra hết! Nhanh lên!","Tiêu diệt chúng nó!","Nổ súng!"],
 civ:["Chúng nó bắn vào dân!","Bọn Mỹ giết dân làng rồi!","Trời ơi, bà con ơi!"]});
const LANG={ww2:{US:'en-US',GER:'de-DE',UK:'en-GB',SOV:'ru-RU'},vn:{US:'en-US',GER:'vi-VN'}};
let CUR=L;A.chatLines=L;A.chatLinesByEra={ww2:L,vn:LV};A.chatLang=LANG.ww2; // line language by team, for the UI's voice pick
const decks={},lastLine={};
A.setChatEra=function(era){const e=era==='vn'?'vn':'ww2';CUR=e==='vn'?LV:L;A.chatLines=CUR;A.chatLang=e==='ww2'&&A.axis==='JPN'?Object.assign({},LANG.ww2,{GER:'ja-JP'}):e==='ww2'&&A.allies==='SOV'?Object.assign({},LANG.ww2,{US:'ru-RU'}):e==='vn'&&A.allies==='AUS'?Object.assign({},LANG.vn,{US:'en-AU'}):LANG[e];for(const k in decks)delete decks[k]}; // Soviet maps: the Allied line language is Russian
const FRESH={enemyTank:45,ambush:0,trap:0,medic:30}; // warnings that may come again in a round (shortest gap, s) once all their lines were heard; the rest are heard once (fresh.js)
function draw(team,kind,s){if(s)s.vMute=false;if(team==='US'&&CUR===LV&&A.allies==='AUS'&&A.ausLine)return A.ausLine(kind,s) // Australian lines (anzac.js)
 if(team==='US'&&CUR===L&&(A.allies==='UK'||A.allies==='SOV'))team=A.allies; // British / Soviet infantry on allies:'UK' / 'SOV' maps
 if(team==='GER'&&CUR===L&&A.axis==='JPN'&&L.JPN)team='JPN'; // Japanese infantry (japan.js)
 let k=team+kind,src=CUR[team][kind]||CUR[team].idle,d;if(kind==='panic'&&team==='US'&&CUR===LV&&vnPanic().length)src=vnP; // American panic in Vietnam: the recorded WW2 takes that fit
 if(A.pacLines)src=A.pacLines(team,kind,src);src=A.clean.list(src);
 if(s&&A.manLines){const m=A.manLines(s,kind,src,CUR[team],L.US);if(!m)return null;src=m.l;k=team+m.k+m.v;s.vMute=!!m.mute} // one man, one voice (manvoice.js)
 if(FRESH[kind]===undefined&&!A.fresh.pace('inf '+k,src))return null;
 const line=A.fresh.choose(src,FRESH[kind]);if(line)A.fresh.said('inf '+k);return line}
let cd=A.rand(10,18),ecd=0,lastSpk=null;A.chatStats={lines:0,byKind:{}};
A.resetChatter=function(){dng.length=0;cd=A.rand(10,18);ecd=0;lastSpk=null};
// under fire: in a firefight (soldiers), or something burst close by in the last seconds. Works for soldiers and tanks
const dng=[];let bw=false;const CALMK={idle:1,mount:1,cap:1,friendTank:1};
A.underFire=function(o){if(!o)return false;if(!o.v&&o.engT>0)return true;const p=o.pos||o,T=A.time;for(const d of dng)if(T-d.t<(o.v?8:6)&&T>=d.t&&Math.hypot(d.x-p.x,d.z-p.z)<(d.big?25:12))return true;return false};
function hookBurst(){if(bw||!A.burst)return;bw=true;const b0=A.burst;A.burst=function(k,x,y,z){if(k!=='muzzle'&&k!=='ping'&&k!=='puff'){dng.push({x,z,t:A.time,big:k==='he'||k==='kill'});if(dng.length>40)dng.shift()}return b0.apply(this,arguments)}}
let vnP=null;const vnPanic=()=>vnP=vnP||(L.US.panic||[]).filter(x=>!/hedge|quiet sector/i.test(x));
// speak one line; ev=true for event lines (their own cooldown, may cut into the ambient timer)
A.say=function(s,kind,ev){if(!s||!s.alive||s===lastSpk||A.CHUTE&&A.CHUTE.quiet())return false;if(ev?ecd>0:cd>0)return false;const P=A.camPos;if(!P)return false;const d=Math.hypot(s.x-P.x,s.z-P.z);if(d>75)return false;
 if(CALMK[kind]&&A.underFire(s))kind=Math.random()<0.6?'panic':'fire'; // no calm chat from a man being shot at
 let line=draw(s.team,kind,s);if(!line)return false;{const i=line.indexOf('~');s.sayTxt=i>=0?line.slice(i+1):null;if(i>=0)line=line.slice(0,i)}lastSpk=s;s.sayT=3.4;if(ev){ecd=kind==='panic'?A.rand(4,6.5):A.rand(7,9);cd=Math.max(cd,A.rand(8,12))}else{cd=A.rand(18,35);ecd=Math.max(ecd,4)}
 A.chatStats.lines++;A.chatStats.byKind[kind]=(A.chatStats.byKind[kind]||0)+1;if(A.onChatter)A.onChatter(s,line,d);return true};
A.sayForce=function(s,kind){ecd=0;if(lastSpk===s)lastSpk=null;return A.say(s,kind,true)};
A.chatterEvent=function(kind,x,z){if(ecd>0)return;let best=null,bd=60;for(const s of A.inf){if(!s.alive||s===lastSpk)continue;const d=Math.hypot(s.x-x,s.z-z);if(d<bd){bd=d;best=s}}if(best)A.say(best,kind,true)};
let pT=0;A.updateChatter=function(dt){hookBurst();cd-=dt;ecd-=dt;pT-=dt;for(const s of A.inf)if(s.sayT>0)s.sayT-=dt;
 if(pT<=0){pT=0.7;if(ecd<=0&&A.camPos){const P=A.camPos,F=A.inf.filter(s=>s.alive&&s!==lastSpk&&Math.hypot(s.x-P.x,s.z-P.z)<65&&A.underFire(s));if(F.length&&Math.random()<0.6)A.say(F[Math.floor(Math.random()*F.length)],'panic',true)}} // men in a firefight lose it, often
 if(cd>0||!A.camPos)return;
 const P=A.camPos;const near=A.inf.filter(s=>s.alive&&s!==lastSpk&&Math.hypot(s.x-P.x,s.z-P.z)<75);if(!near.length){cd=2;return}const s=near[Math.floor(Math.random()*near.length)];
 let kind='idle';for(const t of A.tanks){if(!t.alive)continue;const d=Math.hypot(t.pos.x-s.x,t.pos.z-s.z);if(d<35){kind=t.team===s.team?'friendTank':'enemyTank';if(kind==='enemyTank')break}}
 if(kind==='friendTank'&&Math.random()<0.5)kind='idle'; // don't comment on every passing tank
 if(A.underFire(s)&&kind!=='enemyTank')kind=Math.random()<0.5?'fire':'panic';if(!A.say(s,kind))cd=2};
})(window.AH);
