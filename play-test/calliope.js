// The rocket Sherman: 60 tubes of 4.5-inch rockets over the turret, the US Army's Rocket Launcher T34E1, "Calliope". Own model, from the Army's own manual
// TM 9-394 (4.5-inch rocket materiel, public domain) and an Army photograph; sizes in metres, sources in build/rocket-sherman/NOTES.md. The T34E1 is steered by the gun
// shield, so the 75 mm can still fire. Rockets are the third kind of ammunition ('RKT', key 3): one for each press, one every half second while the trigger is held.
// Load after wp.js (Tank, spawnShell and wp's wraps must be there) and before custom.js. API: A.RKT.
(function(A){'use strict';
const T=window.THREE,V=window.VEH,H=Math.PI/2,R=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot;
const KEY='calliope',CAL=114;
// Real: 60 tubes, half a second between rockets, 850 ft/s, folding fins and a wide spread. Our own choice: spread in radians (made tighter than the real one), damage, refill, computer crews' salvos
const K=A.RKT={cal:CAL,mv:259,gap:0.5,spread:0.009,tank:{Heavy:45,Medium:90,Recon:220,Light:130,SPA:120},refill:2,bot:{near:70,far:430,wait:[25,45],n:[5,12]},snd:'calliope',vol:1.15};
V[KEY]=Object.assign({},V.m4a3,{name:'Sherman Calliope',both:1,rockets:{shells:60,name:'M8 4.5-inch rocket'}});delete V[KEY].pac;delete V[KEY].wp;
const fits0=window.vehFits;window.vehFits=(k,axis)=>V[k]&&V[k].both?true:fits0(k,axis); // on both fronts (Kevin, 12-30): in Europe as in history, on Iwo Jima by choice
{const Q=window.ROSTERS_BY_ERA.ww2,B=window.BOT_ROSTERS_BY_ERA.ww2;for(const [s,after] of[['US','m4'],['PAC','m4a3']]){if(Q[s].indexOf(KEY)<0)Q[s].splice(Q[s].indexOf(after)+1,0,KEY);if(B[s].indexOf(KEY)<0)B[s].push(KEY)}}
{const p0=A.pickBot;A.pickBot=function(team){const k=p0.apply(this,arguments);return k===KEY&&/^(omaha|utah)$/.test(A.mapKey||'')?A.eraDefault(team):k}} // no computer Calliope comes off the boats on 6 June
const has=v=>!!(v&&v.rockets),left=t=>{if(!t)return 0;if(t.rkLeft===undefined)t.rkLeft=has(t.v)?t.v.rockets.shells:0;return t.rkLeft};K.has=has;K.left=left;
// ---------- the launcher ----------
// tube places [x,y], in the launcher's own frame: 0,0 is the axle it swings on. Two layers of 18 on top, two layers of 6 under each side
const P=0.127,RO=0.0612,RI=0.0572,Z0=-0.43,Z1=Z0+2.286,TR={y:0.82,z:-0.45,x:1.06}; // TR: the axle, above the turret roof and behind the middle of the ring
const TUBES=[];for(let r=0;r<2;r++)for(let i=0;i<18;i++)TUBES.push([(i-8.5+(r?.25:-.25))*P,0.1+r*0.112]);for(const s of[-1,1])for(let r=0;r<2;r++)for(let i=0;i<6;i++)TUBES.push([s*(4.5*P)+(i-2.5+(r?.25:-.25))*P,-0.14-r*0.112]);
K.tubes=TUBES;
// the order they go off: from side to side, so that the tank isn't pushed round
const ORDER=TUBES.map((_,i)=>i).sort((a,b)=>(a*37%60)-(b*37%60));
const N=7;let GO=null,GI=null;function tubeGeo(){if(GO)return;const o=[],d=[],p=(r,i,z)=>{const a=(i+.5)/N*Math.PI*2;return[Math.cos(a)*r,Math.sin(a)*r,z]},q=(L,a,b,c,e)=>L.push(...a,...b,...c,...a,...c,...e);
 for(let i=0;i<N;i++){const j=i+1;q(o,p(RO,i,Z0),p(RO,j,Z0),p(RO,j,Z1),p(RO,i,Z1));q(o,p(RO,i,Z1),p(RO,j,Z1),p(RI,j,Z1),p(RI,i,Z1));
  q(d,p(RI,i,Z1),p(RI,j,Z1),p(RI,j,Z1-.3),p(RI,i,Z1-.3));d.push(...p(RI,i,Z1-.3),...p(RI,j,Z1-.3),0,0,Z1-.3);d.push(...p(RO,j,Z0),...p(RO,i,Z0),0,0,Z0+.03)}
 const g=a=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(a,3));b.computeVertexNormals();return b};GO=g(o);GI=g(d)}
const shade=(c,k)=>{const o=new T.Color(c);o.multiplyScalar(k);return o.getHex()},STEEL=0x2c2b27,DK2=0x23211d;
function launcher(c){tubeGeo();const b=new A.GB(),dk=shade(c,.75),W=9*P+.02;
 for(const [x,y] of TUBES){b.add(GO,c,x,y,0);b.add(GI,DK2,x,y,0);b.box(.03,.05,.09,STEEL,x,y-.05,Z0-.03)} // tube, bore, release latch and contact arm at the breech
 for(const z of[0,.98]){b.box(W*2,.075,.09,dk,0,.0,z);b.box(W*2,.014,.06,dk,0,.283,z);                 // channel iron across, steel strap over the top
  for(const s of[-1,1]){b.box(.02,.3,.06,dk,s*W,.13,z);for(const x of[1.32,7.68])b.box(.02,.36,.06,dk,s*x*P,-.16,z);b.box(6.4*P,.014,.06,dk,s*4.5*P,-.323,z)}} // straps round the two packs below
 for(const s of[-1,1]){for(const z of[Z0+.08,.42]){b.box(.035,.34,.07,dk,s*(W+.02),.2,z);b.cyl(.035,.04,6,STEEL,s*(W+.02),.36,z,0,0,H)}  // lifting lugs
  b.cyl(.05,.16,10,STEEL,s*TR.x,0,0,0,0,H);b.box(.05,.06,1.05,dk,s*.13,-.02,.49)}                                                     // axle ends, rails either side of the strut
 b.box(.3,.06,.07,dk,0,-.05,.62);return b.mesh()}
// fixed to the turret: box posts on brackets, the balance springs in front of them
function posts(c,h){const b=new A.GB(),dk=shade(c,.75),y1=h+TR.y,z=TR.z;for(const s of[-1,1]){b.box(.13,y1-.1,.17,c,s*TR.x,.1+(y1-.1)/2,z);b.box(.17,.16,.21,dk,s*TR.x,y1-.02,z);for(const y of[.24,.62])b.box(.42,.1,.2,dk,s*(TR.x-.21),y,z);
  b.box(.06,.1,.1,STEEL,s*TR.x,y1-.95,z+.13);for(let i=0;i<13;i++)b.cyl(.05,.028,8,i%2?dk:STEEL,s*TR.x,y1-.86+i*.062,z+.15);b.cyl(.012,.5,4,STEEL,s*(TR.x-.1),.6,z-.12,.25,0,0)}
 return b.mesh()}
function strut(c){const b=new A.GB();for(const s of[-1,1])b.box(.035,1,.05,shade(c,.75),s*.07,.5,0);b.box(.14,.03,.06,STEEL,0,.35,0);b.box(.14,.03,.06,STEEL,0,.7,0);return b.mesh()}
{const b0=A.buildTank;A.buildTank=function(key,v){const r=b0.apply(this,arguments);if(!has(v)||!r||!r.tu)return r;
  const L=new T.Group(),c=v.col;L.add(launcher(c));L.position.set(0,v.tur.h+TR.y,TR.z);L.userData.czPart=1;const F=new T.Group();F.add(posts(c,v.tur.h));F.userData.czPart=1;const S=new T.Group();S.add(strut(c));S.userData.czPart=1;
  r.tu.add(L,F,S);r.tu.userData.rk={L,S,h:v.tur.h,l:v.tur.l};pose(r.tu.userData.rk,0);return r}}
// the launcher takes the gun's elevation; the strut runs from the gun shield up between the two lower packs
function pose(k,p){k.L.rotation.x=-p;const c=Math.cos(p),s=Math.sin(p),ay=k.h*.5+.3*c+.2*s,az=k.l/2-.3*s+.2*c,by=k.h+TR.y-.06*c+.62*s,bz=TR.z+.06*s+.62*c,dy=by-ay,dz=bz-az,l=hyp(dy,dz);k.S.position.set(0,ay,az);k.S.rotation.x=Math.atan2(dz,dy);k.S.scale.y=l}
K.pose=pose;
const TP=A.Tank.prototype;{const f=TP.sync;TP.sync=function(){const r=f.apply(this,arguments),k=this.tu&&this.tu.userData.rk;if(k)pose(k,this.pitch||0);return r}}
// where a tube's mouth or breech is in the world, worked out without the model so that it runs everywhere
const _e=new T.Euler(0,0,0,'YXZ'),_p=new T.Vector3();
function tubeAt(t,i,z,out){const [x,y]=TUBES[i],q=t.pitch||0,h=t.v.tur.h+TR.y+y*Math.cos(q)+z*Math.sin(q),d=TR.z-y*Math.sin(q)+z*Math.cos(q);out.set(x,0,d).applyAxisAngle(UP,t.tur||0);out.z+=t.Z.turZ;out.y=t.Z.turY+h;_e.set(-(t.pitchH||0),t.yaw,0);return out.applyEuler(_e).add(t.pos)}
const UP=new T.Vector3(0,1,0);K.tubeAt=tubeAt;
// ---------- firing ----------
{const c0=TP.canFireMain,f0=TP.fireMain;
 TP.canFireMain=function(){if(this.ammo!=='RKT')return c0.apply(this,arguments);return this.alive&&has(this.v)&&this.reloadT<=0&&!this.turretOut&&left(this)>0};
 TP.fireMain=function(){if(this.ammo!=='RKT')return f0.apply(this,arguments);if(!this.canFireMain())return false;
  const i=ORDER[(60-this.rkLeft)%60],d=this.muzzleWorld().d,p=tubeAt(this,i,Z1+.1,_p).clone(),g=()=>(Math.random()+Math.random()+Math.random()-1.5)*K.spread*2;
  d.x+=g();d.y+=g();d.z+=g();d.normalize();A.spawnShell(this,p,d.multiplyScalar(K.mv*R(.985,1.015)),'HE',CAL);this.rkLeft--;this.reloadT=K.gap;
  if(this.isPlayer){A.engage(this);A.shake=Math.max(A.shake||0,.12);if(A.onPlayerFire)A.onPlayerFire()}return true}}
// every rocket, also one that a friend's game tells us about: fire at both ends of the tube, the sound, and no glowing shell
const SMOKE={n:0};
{const s0=A.spawnShell;A.spawnShell=function(owner,p,vel,type,cal){const s=s0.apply(this,arguments);if(s&&type==='HE'&&cal===CAL&&owner&&has(owner.v)){s.rkt=1;s.dim=1;launch(owner,s)}return s}}
function launch(t,s){const p=s.org,v=s.v,l=v.length()||1,x=v.x/l,y=v.y/l,z=v.z/l,me=t===A.player,cam=A.camPos,d=cam?hyp(p.x-cam.x,p.z-cam.z):0;
 if(window.SFX&&SFX.clip&&!SFX.clip(K.snd,p,K.vol,1900,1,me?'lau':undefined)&&SFX.cannon)SFX.cannon(p,40,300,me);
 if(A.HEADLESS||d>700)return;const F=A.fireFx,bx=p.x-x*2.6,by=p.y-y*2.6,bz=p.z-z*2.6;if(A.onMuzzle)A.onMuzzle(p,60);
 if(!F)return;for(let i=0;i<4;i++)F.fire(p.x+x*i*.8,p.y+y*i*.8,p.z+z*i*.8,x*34,y*34,z*34,R(.1,.2),.35,.8,.95);
 for(let i=0;i<4;i++){const k=R(7,17);F.fire(bx,by,bz,-x*k+R(-1.5,1.5),-y*k+R(-.5,1.5),-z*k+R(-1.5,1.5),R(.12,.26),.3,1.1,.9)} // the blast out of the back
 for(let i=0;i<(d>250?1:3);i++){const k=R(3,11);F.smoke(bx-x*i*1.5,by-y*i*1.5,bz-z*i*1.5,-x*k+R(-.8,.8),-y*k*.5+R(.2,1),-z*k+R(-.8,.8),R(1.6,3),.6,R(2.2,3.8),.34,R(.42,.55))}}
// ---------- rockets in the air: a dart with fins; the motor burns out about 20 m from the tube, then a thin trail ----------
let IM=null;const CAP=48,_m=new T.Matrix4(),_q=new T.Quaternion(),_d=new T.Vector3(),FW=new T.Vector3(0,0,1),ONE=new T.Vector3(1,1,1);
function darts(){if(IM&&IM.parent===A.scene)return IM;if(!A.scene)return null;const b=new A.GB();b.cyl(.057,.6,6,0x4b4f34,0,0,0,H,0,0);b.cyl(.057,.2,6,0x6a6648,0,0,.4,H,0,0,.015);for(let i=0;i<3;i++)b.box(.3,.012,.13,STEEL,0,0,-.34,0,0,i*Math.PI/3);
 const m=b.mesh();IM=new T.InstancedMesh(m.geometry,m.material,CAP);IM.frustumCulled=false;IM.count=0;A.scene.add(IM);return IM}
// the long bright streak of the motor, as in the Army's photograph: a glow with a white core from the tube to the rocket, and a short one out of the back
let BM=null;const BCAP=24,_c=new T.Color(),_s=new T.Vector3(),_o=new T.Vector3();
function beams(){if(BM&&BM.parent===A.scene)return BM;if(!A.scene)return null;const g=new T.CylinderGeometry(.5,1,1,8,5,true);g.rotateX(-H);g.translate(0,0,.5);{const a=g.attributes.position,c=[];for(let i=0;i<a.count;i++){const z=a.getZ(i),k=Math.min(1,z*1.6)*(z>.99?.5:1);c.push(k,k,k)}g.setAttribute('color',new T.Float32BufferAttribute(c,3))}BM=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}),BCAP);BM.setColorAt(0,_c);BM.frustumCulled=false;BM.renderOrder=4;BM.count=0;A.scene.add(BM);return BM}
function beam(){if(A.HEADLESS)return;let n=0;const cam=A.camPos,put=(p,q,w,l,r,g,b)=>{if(n>=BCAP)return;_m.compose(p,q,_s.set(w,w,l));BM.setMatrixAt(n,_m);BM.setColorAt(n++,_c.setRGB(r,g,b))};
 for(const s of A.shells||[]){if(!s.rkt||s.t>.3||cam&&hyp(s.org.x-cam.x,s.org.z-cam.z)>900||!beams())continue;const k=1-s.t/.3,l=s.org.distanceTo(s.p),L=Math.min(l,24+l*.3);if(l<.5)continue;_d.copy(s.v).normalize();_q.setFromUnitVectors(FW,_d);_o.copy(s.p).addScaledVector(_d,-L);
  put(_o,_q,.2,L,.5*k,.26*k,.09*k);put(_o,_q,.09,L,.95*k,.8*k,.55*k);if(s.t<.1){const j=1-s.t/.1;_o.copy(s.org).addScaledVector(_d,-6.5);put(_o,_q,.3,3.9,.5*j,.28*j,.1*j)}}
 if(BM){BM.count=n;if(n){BM.instanceMatrix.needsUpdate=true;BM.instanceColor.needsUpdate=true}}}
function fly(dt){beam();if(A.HEADLESS)return;let n=0;const F=A.fireFx,cam=A.camPos;for(const s of A.shells||[]){if(!s.rkt||!s.alive)continue;const m=n<CAP&&darts();if(!m)break;_d.copy(s.v).normalize();_q.setFromUnitVectors(FW,_d);_m.compose(s.p,_q,ONE);m.setMatrixAt(n++,_m);
  if(!F||cam&&hyp(s.p.x-cam.x,s.p.z-cam.z)>650)continue;const o=s.rq||(s.rq=s.org.clone()),l=o.distanceTo(s.p),burn=s.p.distanceTo(s.org)<70,st=burn?1.5:6;let k=0;
  for(let a=0;a<l&&k<14;a+=st,k++){const u=a/(l||1),x=s.p.x+(o.x-s.p.x)*u,y=s.p.y+(o.y-s.p.y)*u,z=s.p.z+(o.z-s.p.z)*u;if(burn)F.fire(x,y,z,s.v.x*.1,s.v.y*.1,s.v.z*.1,R(.08,.16),.32,.5,.9);
   if(k%2===0||!burn)F.smoke(x,y,z,R(-.3,.3),R(.1,.5),R(-.3,.3),R(.7,1.5),.16,R(.7,1.2),burn?.3:.15,R(.5,.62))}o.copy(s.p)}
 if(IM){IM.count=n;if(n)IM.instanceMatrix.needsUpdate=true}}
{const f=A.updateFX;A.updateFX=function(dt){try{fly(dt)}catch(e){console.warn('rocket',e)}return f.apply(this,arguments)}}
// ---------- what one does to a tank: like a 105 mm HE shell, it rarely goes through (units.js hitTank asks) ----------
K.dmg=(s,t,face)=>Math.round((K.tank[t.v.cls]||90)*(1-(t.v.res[face]||0)/100));
// ---------- refill, at a base your side holds ----------
if(A.updateRestock){const f=A.updateRestock;A.updateRestock=function(dt){f.apply(this,arguments);for(const t of A.tanks||[])if(t.restock&&has(t.v)&&left(t)<t.v.rockets.shells){t.rkT=(t.rkT||0)+dt;if(t.rkT>K.refill){t.rkT=0;t.rkLeft++}}}}
// key 3 and the phone's ammo button
if(A.wp){const f=A.wp.next;A.wp.next=t=>has(t&&t.v)?(t.ammo==='AP'?'HE':t.ammo==='HE'&&left(t)>0?'RKT':'AP'):f(t)}
// ---------- computer crews: a short salvo at infantry or at a point the enemy holds, never with a tank close by or friends near the target ----------
A.rocketAI=function(t,b,dt){if(!has(t.v)||t.net)return false;let q=b.rk;if(!q){if(left(t)<1||!((b.rkW=b.rkW===undefined?R(4,14):b.rkW-dt)<0))return false;b.rkW=1.5;
  const o=b.target;if(o&&o.alive&&t.pos.distanceTo(o.pos)<240||t.turretOut||A.inSpawn(t))return false;const c=[];if(b.infT&&!b.infT.foot)c.push([b.infT.x,b.infT.z]);{const I=A.inf||[];for(let k=0,i=Math.random()*I.length|0;k<I.length&&c.length<5;k+=7){const f=I[(i+k)%I.length];if(f.alive&&f.team!==t.team&&!f.ride)c.push([f.x,f.z])}}for(const p of A.M&&A.M.points||[])if(p.owner&&p.owner!==t.team)c.push([p.x,p.z]);
  for(const [x,z] of c){const d=hyp(x-t.pos.x,z-t.pos.z);if(d<K.bot.near||d>K.bot.far)continue;const near=(X,Z)=>hyp(X-x,Z-z)<22;if(A.tanks.some(f=>f!==t&&f.alive&&f.team===t.team&&near(f.pos.x,f.pos.z))||(A.inf||[]).some(f=>f.alive&&f.team===t.team&&near(f.x,f.z)))continue;const y=A.H(x,z)+1.5;
   if(!A.los({x:t.pos.x,y:t.pos.y+3.4,z:t.pos.z},{x,y,z}))continue;q=b.rk={x,z,y,n:Math.round(R(...K.bot.n)),till:A.time+16,ox:0,oz:0};break}if(!q)return false}
 const done=()=>{b.rk=null;b.rkW=R(...K.bot.wait);if(t.ammo==='RKT')t.ammo='AP';t.reloadT=Math.max(t.reloadT,2);return false};
 if(q.n<=0||left(t)<1||A.time>q.till||t.turretOut||b.target&&b.target.alive&&t.pos.distanceTo(b.target.pos)<200)return done();
 const X=q.x+q.ox,Z=q.z+q.oz,d=hyp(X-t.pos.x,Z-t.pos.z);t.aimYaw=Math.atan2(X-t.pos.x,Z-t.pos.z);t.aimPitch=A.ballisticPitch(d,q.y-t.pos.y-3.4,K.mv);t.mg=false;
 const e=t.aimYaw-t.yaw-t.tur;if(Math.abs(Math.atan2(Math.sin(e),Math.cos(e)))<.03&&Math.abs(t.aimPitch-t.pitchH-t.pitch)<.02&&t.reloadT<=0){for(const f of A.tanks){if(f===t||!f.alive||f.team!==t.team)continue;const x=f.pos.x-t.pos.x,z=f.pos.z-t.pos.z,al=x*Math.sin(t.aimYaw)+z*Math.cos(t.aimYaw);if(al>0&&al<d&&Math.abs(x*Math.cos(t.aimYaw)-z*Math.sin(t.aimYaw))<f.r+3)return done()}
  t.ammo='RKT';if(t.fireMain()){q.n--;q.ox=R(-9,9);q.oz=R(-9,9)}}return true};
// ---------- nets, branches and straps on the launcher itself (custom.js hands over its tools); the paint comes with the tank's own scheme ----------
A.launcherKit=function(L,s,X,winter){const db=new X.DB(),r=X.rng(s.seed*97+5),g=[L.children[0].userData.czG0||L.children[0].geometry],dc=s.deco||{},W=9*P;
 if(dc.net){X.sheet(db,g,-W-.18,W+.18,Z0-.05,Z1-.32,9,8,2,.05,X.NETC,r,.34,null)}
 if(dc.foliage){const lc=winter?X.SNOWLEAF:X.LEAF;for(let i=0;i<16;i++){const sx=i%2?1:-1,z=Z0+.1+(i>>1)/7*1.75;X.branch(db,[sx*(W-(i%3)*.3),.24,z],[sx*.7,1,0],r,.32+r()*.25,lc)}}
 if(dc.tarp){X.sheet(db,g,-W-.05,W+.05,Z0-.02,Z0+.75,8,3,2,.03,[X.TARP,X.TARPG],r,0,null)}
 return db.mesh()};
})(window.AH);
