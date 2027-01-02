// The machine gun on the turret roof: a real gun that turns and fires, for the player's commander, a player on foot who climbs up,
// computer soldiers who jump on (units.js, updRider) and computer commanders. Only tanks that carried one. Loaded after commander.js.
// Hooks: models.js builds the gun (A.RG.build), units.js calls A.rgTick each step, ui.js the player's side, climb.js the climb (A.RG.foot), net.js friends.
(function(A){'use strict';
const T=window.THREE,V3=T.Vector3,D2R=Math.PI/180,hyp=Math.hypot,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// rof: seconds between rounds. belt, box: rounds in a belt and spare belts (chosen for play). rl: seconds to change it. hmg: hurts light armour. snd: audio.js
const KIND={
 M2:{name:'.50 cal M2',rof:0.125,v:890,cal:12.7,hmg:1,belt:100,box:4,rl:6,snd:'hmg',len:1.5,r:0.03,kick:1},
 M1919:{name:'.30 cal M1919',rof:0.11,v:820,cal:8,belt:200,box:3,rl:5,snd:'mmg',len:1.0,r:0.022,kick:0.5},
 MG34:{name:'MG 34',rof:0.075,v:760,cal:8,belt:50,box:9,rl:3.2,snd:'mg34',len:1.0,r:0.022,kick:0.5},
 DSHK:{name:'12.7 mm DShK',rof:0.11,v:850,cal:12.7,hmg:1,belt:50,box:7,rl:5.5,snd:'hmg',len:1.45,r:0.036,kick:1}};
const ON={m26:'M2',kingtiger:'MG34',m4:'M2',m4n:'M2',j75:'M2',j76:'M2',m105:'M2',m4a3:'M2',m4fl:'M2',grey:'M2',m48:'M2',m5:'M1919',honey:'M1919',centurion:'M1919',fsv:'M1919',pz4:'MG34',panther:'MG34',tiger:'MG34',t54:'DSHK'};
const ZERO=300; // metres
const R=A.RG={KIND,ON,up:62*D2R,down:-25*D2R,sh:0.135,back:0.86,near:0.42,low:0.5,high:0.78,cdrRange:200,tell:null,out:null};
R.kind=k=>KIND[ON[k]]||null;
R.has=t=>t&&t.v?R.kind(t.key):null;
const useable=t=>!!(R.has(t)&&t.alive&&t.tu&&!(t.turretOut&&t.v.pct));R.useable=useable;
// ---------- the model: a post on the rim of the hatch, the gun on top ----------
const ST=0x2d2e2c,DK=0x232422,AM=0x4b5030;
// The real sights, on one line SH above the barrel. .50 and .30: a leaf with a peep hole and a blade (FM 23-45); MG 34: V notch and post (US handbook on German weapons);
// DShK on the T-54: K-10T, a glass with a lit reticle (gunrf.ru), drawn by R.cross. The peep hole is bigger than the real one, so that you can see through it on a screen
const WS=0xc4c3b2;let TIP=null;
function sights(b,k){const S=R.sh;if(k==='DSHK'){b.box(0.05,0.05,0.12,ST,0,S-0.095,-0.2);b.box(0.012,0.115,0.05,DK,0.062,S,-0.2);b.box(0.012,0.115,0.05,DK,-0.062,S,-0.2);b.box(0.136,0.012,0.05,DK,0,S+0.057,-0.2);b.box(0.136,0.014,0.05,DK,0,S-0.057,-0.2);return}
 const mg=k==='MG34',zf=mg?0.72:0.24,w=mg?0.016:0.013;b.box(mg?0.02:0.05,0.03,0.05,ST,0,mg?0.055:0.07,zf);b.box(w,S-0.06,0.012,WS,0,(S+0.06)/2,zf);
 if(mg){b.box(0.05,0.05,0.03,ST,0,0.068,-0.24);for(const s of[-1,1])b.box(0.032,0.055,0.008,DK,s*0.031,S-0.03,-0.24,0,0,-s*0.45);return} // two plates lean apart: the V
 b.box(0.095,0.02,0.05,ST,0,0.075,-0.28);for(const s of[-1,1])b.box(0.007,0.115,0.008,DK,s*0.045,S-0.005,-0.28);b.box(0.097,0.007,0.008,DK,0,S+0.053,-0.28);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;b.box(0.0145,0.0065,0.008,DK,Math.sin(a)*0.026,S+Math.cos(a)*0.026,-0.28,0,0,-a)}for(const s of[-1,1])b.box(0.016,0.012,0.008,DK,s*0.036,S,-0.28)}
R.build=function(key,v,tu,GB){const K=R.kind(key);if(!K)return;const[x,z,h]=A.HATCH[key]||[0,-v.tur.l/2+.35],g=new T.Group(),p=new T.Group(),post=new T.Group(),a=new GB(),b=new GB(),H=Math.PI/2,L=K.len,r=K.r;
 if(ON[key]==='DSHK'){a.cyl(0.056,0.5,8,ST,0,-0.25,0);a.cyl(0.11,0.09,10,ST,0,-0.45,0);a.box(0.17,0.05,0.2,ST,0,-0.1,0);for(const s of[-1,1])a.box(0.025,0.14,0.16,ST,s*0.075,-0.05,0)} // a heavy gun stands on a thick post with a foot and a cradle
 else a.cyl(0.028,0.5,6,ST,0,-0.25,0);
 if(ON[key]==='MG34'){b.box(0.075,0.1,0.42,ST,0,0,-0.08);b.cyl(r*1.5,0.62,8,ST,0,0,0.42,H,0,0);b.cyl(r*0.7,L,6,DK,0,0,L/2,H,0,0);b.cyl(r*1.6,0.09,8,DK,0,0,L-0.02,H,0,0);b.box(0.05,0.11,0.24,0x3a2c20,0,-0.02,-0.4);b.cyl(0.085,0.1,10,DK,-0.09,-0.02,-0.05,0,0,H)} // belt drum on the left
 else{const big=K.hmg;b.box(big?0.1:0.08,big?0.15:0.13,big?0.62:0.48,ST,0,-0.01,-0.1);b.cyl(big?r*1.6:r*1.7,big?0.3:0.62,8,ST,0,0,big?0.34:0.44,H,0,0);b.cyl(r,L-0.1,7,DK,0,0,(L+0.1)/2,H,0,0);
  b.box(0.14,0.03,0.04,ST,0,-0.03,-0.46);for(const s of[-1,1])b.box(0.03,0.12,0.04,DK,s*0.06,-0.03,-0.48); // spade grips
  b.box(big?0.13:0.1,0.17,0.26,AM,-0.14,-0.05,0);if(ON[key]==='DSHK'){for(let k=0;k<4;k++)b.cyl(r*1.45,0.04,8,DK,0,0,0.5+k*0.09,H,0,0);b.box(0.1,0.1,0.11,DK,0,0,L)}}
 sights(b,ON[key]);post.add(a.mesh());p.add(b.mesh());p.position.z=post.position.z=R.near;g.position.set(x,v.tur.h+(h||0)+R.low,z);g.add(post);g.add(p);const m=new T.Object3D();m.position.z=L+0.06;p.add(m);tu.add(g);
 // at night the tip of the front blade shows a little, only to the man behind it (black iron can't be seen in the dark); R.eye turns it on, A.rgTick off
 let n=null;if(ON[key]!=='DSHK'&&!A.HEADLESS){const q=ON[key]==='MG34';n=new T.Mesh(TIP||(TIP=new T.BoxGeometry(1,1,1)),A.mat(0x8c8d7c,{basic:1}));n.scale.set(q?0.017:0.014,0.026,0.013);n.position.set(0,R.sh-0.0125,q?0.7195:0.2395);n.visible=false;p.add(n)}
 tu.rg={g,p,m,n,y0:v.tur.h+(h||0)}};
// ---------- where it points ----------
const _q=new T.Quaternion(),_a=new V3(),_b=new V3(),_d=new V3();
const world=(t,o)=>{t.tu.updateWorldMatrix(true,false);if(o)o.updateWorldMatrix(true,false)};
// turn the gun towards a direction in the world. k: how far it may turn now (radians), nothing: at once. Returns how far it is still off
R.aim=function(t,d,k){const G=t.tu&&t.tu.rg;if(!G)return 9;world(t);_q.setFromRotationMatrix(t.tu.matrixWorld).invert();_d.copy(d).normalize().applyQuaternion(_q);const y=Math.atan2(_d.x,_d.z),p=clamp(Math.asin(clamp(_d.y,-1,1)),R.down,R.up);
 let y0=t.rgY||0,p0=t.rgP||0;const dy=wrap(y-y0),dp=p-p0;if(k===undefined){y0=y;p0=p}else{y0=wrap(y0+clamp(dy,-k,k));p0+=clamp(dp,-k,k)}t.rgY=y0;t.rgP=p0;t.rgS=A.time;show(t);return hyp(wrap(y-y0),p-p0)};
function show(t){const G=t.tu&&t.tu.rg;if(!G)return;const u=t.rgU||0;G.g.position.y=G.y0+R.low+(R.high-R.low)*u;G.g.rotation.y=t.rgY||0;G.p.rotation.x=-(t.rgP||0);G.p.position.z=R.near-(t.rgK||0)*0.012}
R.muzzle=function(t,out){const G=t.tu.rg;world(t,G.m);return G.m.getWorldPosition(out||new V3())};
// where the eye is: behind the rear sight, on the line of sight. d: where he looks
R.eye=function(t,d,out){R.aim(t,d);const G=t.tu.rg;if(G.n)G.n.visible=!!(A.night&&A.night());world(t,G.p);return G.p.localToWorld((out||new V3()).set(0,R.sh,-R.back+(t.rgK||0)*0.012))};
R.dirOf=(y,p,out)=>(out||new V3()).set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p));
R.where=function(t,down,out){const G=t.tu.rg;world(t);return t.tu.localToWorld((out||new V3()).set(G.g.position.x,G.y0-(down||0),G.g.position.z))}; // the man's hatch
// ---------- one round. who: the owner of the round; o.rider: a computer soldier; o.own: the player hears it as his own; o.pic: only a picture (friends) ----------
R.round=function(t,who,d,o){const K=R.has(t),p=R.muzzle(t),s=A.spawnShell(who,p,_a.copy(d).normalize().multiplyScalar(K.v),'MG',K.cal);s.from=t;if(K.hmg)s.hmg=1;if(o.rider)s.rider=o.rider;t.rgL=A.time;t.rgK=1;if(!A.HEADLESS){if(o.own)A.fx('flash',p.x,p.y,p.z,0,0,0,0.04,K.hmg?0.24:0.17);else A.muz(p.x,p.y,p.z,d.x,d.z,0.05,K.hmg?0.62:0.42)}
 if(window.SFX){SFX.mg(p,!!o.own,!!o.own,K.snd);if(o.own)SFX.casing(p)}if(A.stats)A.stats.roof=(A.stats.roof||0)+1;
 if(R.tell&&!o.pic)R.tell(t,Math.atan2(d.x,d.z),Math.asin(clamp(d.y/(d.length()||1),-1,1)),who);return s};
// belts, for guns worked by a player. The computer's men pause between bursts instead
function belts(t){const K=R.has(t);if(t.rgN===undefined){t.rgN=K.belt;t.rgB=K.box}return K}
R.reload=function(t){const K=belts(t);if(t.rgR>0||t.rgB<=0||t.rgN>=K.belt)return false;t.rgR=K.rl;return true};
// the player's trigger, called every step. Returns the round that went out
R.pull=function(t,who,d,on,dt,o){const K=belts(t);t.rgC=Math.max(-0.05,(t.rgC||0)-dt);if(t.rgR>0){if((t.rgR-=dt)<=0){t.rgR=0;if(t.rgB>0){t.rgB--;t.rgN=K.belt}if(o.own&&window.SFX)SFX.click()}return null}
 if(t.rgN<=0){if(t.rgB>0)R.reload(t);else if(on&&o.own&&window.SFX&&A.time-(t.rgE||-9)>0.5){t.rgE=A.time;SFX.click()}return null}
 if(!on||t.rgC>0||(t.rgU||0)<0.9)return null;t.rgC+=K.rof;t.rgN--;const e=o.pure?0:0.0035;_b.copy(d).normalize();{const q=K.zero||(K.zero=(R.sh+4.905*(ZERO/K.v)**2*1.05)/ZERO),h=hyp(_b.x,_b.z)||1e-6;_b.x-=_b.x/h*_b.y*q;_b.z-=_b.z/h*_b.y*q;_b.y+=h*q;_b.normalize()} /* the barrel points up a touch, so that the round meets the line of sight at ZERO metres */if(e){_b.x+=A.rand(-e,e);_b.y+=A.rand(-e,e);_b.z+=A.rand(-e,e)}return R.round(t,who,_b.clone(),o)};
R.text=t=>{const K=belts(t);return `<b class="on">${K.name}</b> ${t.rgR>0?'RELOADING':t.rgN<=0?'EMPTY':t.rgN+' / '+t.rgB*K.belt}`};
// full again at a point your side holds, a belt every 6 s
function restock(t,dt){const K=belts(t);if(t.rgB>=K.box&&t.rgN>0)return;if((t.rgQ=(t.rgQ||0)+dt)<6)return;t.rgQ=0;const h=A.M.hq&&A.M.hq[t.team];if(A.range||h&&hyp(t.pos.x-h[0],t.pos.z-h[1])<45||A.M.points.some(p=>p.owner===t.team&&hyp(t.pos.x-p.x,t.pos.z-p.z)<45))t.rgB=Math.min(K.box,t.rgB+1)}
// ---------- who has it ----------
R.on=null; // the tank whose roof gun the player's commander holds
const riderOff=t=>{const s=t.rider;if(!s||!s.ride)return;A.knockRider(s,null,0,true);t.riderCd=A.time+25};
R.free=riderOff;
// ui.js, every frame while the player's commander holds it: d = where he looks
R.mine=function(p,d,fire,dt){if(!useable(p))return false;R.on=p;p.rgOut=A.time;if(p.rider)riderOff(p);R.aim(p,d);const s=R.pull(p,p,d,fire,dt,{own:true});R.out={yaw:Math.atan2(d.x,d.z),pitch:Math.asin(clamp(d.y,-1,1)),fire:!!fire};if(s)A.shake=Math.max(A.shake||0,0.05*R.has(p).kick);return s||true};
R.leave=()=>{R.on=null;R.out=null};
// a friend's commander (net.js, on the host): his view and trigger, one frame of his
R.friend=function(t,yaw,pitch,fire,dt){if(!useable(t)||t.cdrDead)return;t.rgOut=A.time;if(t.rider)riderOff(t);const d=R.dirOf(yaw,clamp(pitch,-0.6,1.2),new V3());R.aim(t,d);t.rgU=Math.min(1,(t.rgU||0)+dt/0.35);R.pull(t,t,d,fire,dt,{pure:true})};
// a round somebody else's gun fired, told by the host: a picture and its sound
R.show=function(t,yaw,pitch,who){if(!useable(t))return;const d=R.dirOf(yaw,pitch,new V3());t.rgU=1;R.aim(t,d);t.rgOut=A.time;t.rgFoot=!!(who&&who.foot);R.round(t,who||t,d,{pic:true})};
// ---------- computer commanders: out of the hatch and no tank fight, so he works the gun on infantry in sight ----------
const E=new V3();
function foe(t){R.where(t,-0.75,E);let a=null,b=null,ad=R.cdrRange,bd=ad;for(const o of A.inf){if(!o.alive||o.team===t.team||o.ride)continue;const d=hyp(o.x-E.x,o.z-E.z);if(d<ad){b=a;bd=ad;a=o;ad=d}else if(d<bd){b=o;bd=d}}
 for(const o of[a,b])if(o&&A.seesFoe(E,o))return o;return null}
function commander(t,c,dt){const g=t._rg||(t._rg={scan:Math.random(),n:0,w:1,t:0});if((g.scan-=dt)<=0){g.scan=0.7;g.o=foe(t)}const o=g.o&&g.o.alive?g.o:null;if(!o){g.n=0;return}
 t.rgOut=A.time;R.where(t,-0.75,E);_a.set(o.x-E.x,o.y+0.9-E.y,o.z-E.z).normalize();const off=R.aim(t,_a,2.4*dt);if(off>0.1||(t.rgU||0)<0.9)return;
 if(g.n<=0){if((g.w-=dt)<=0){g.n=5+(Math.random()*7|0);g.w=A.rand(1.2,2.8)}return}
 if((g.t-=dt)<=0){g.t=R.has(t).rof;g.n--;const e=0.026;R.round(t,t,new V3(_a.x+A.rand(-e,e),_a.y+A.rand(-0.4,0.6)*e,_a.z+A.rand(-e,e)),{})}}
// a computer soldier on the gun (units.js): where he aims, and the round
R.rider=function(t,s,ap,dt){if(!useable(t))return false;R.where(t,-0.75,E);_a.set(ap.x-E.x,ap.y-E.y,ap.z-E.z);t.rgOut=A.time;return R.aim(t,_a,2.8*dt)<0.12&&(t.rgU||0)>0.9};
R.riderShot=function(t,s,ap,sp){R.muzzle(t,E);const d=new V3(ap.x-E.x,ap.y-E.y,ap.z-E.z).normalize();d.x+=A.rand(-sp,sp);d.y+=A.rand(-0.4,0.6)*sp;d.z+=A.rand(-sp,sp);R.round(t,t,d,{rider:s})};
const grip=(m,t)=>A.setPose(m,0.82,0.1,-1.25-(t.rgP||0),-1.25-(t.rgP||0),0,0);R.grip=grip;
// ---------- every step ----------
A.rgTick=function(dt,guest){const me=A.player;for(const t of A.tanks){const G=t.tu&&t.tu.rg;if(!G)continue;if(G.n)G.n.visible=false;if(!t.alive){if(t._rgM){A.freeMesh(t._rgM);t._rgM=null}continue}
  const c=t.cdr;if(!guest&&!t.isPlayer&&!t.net&&!t.rider&&!t.rgMan&&!A.range&&c&&c.out&&c.k>0.95&&!t.cdrDead&&!A.inSpawn(t)&&useable(t)){commander(t,c,dt);if(c.mesh){c.mesh.rotation.y=A.time-(t.rgOut===undefined?-9:t.rgOut)<1?t.rgY||0:0;if(c.mesh.rotation.y){c.mesh.head.rotation.y=0;grip(c.mesh,t)}}}
  else if(c&&c.mesh&&!t.cdrDead){const on=t.net&&A.time-(t.rgOut===undefined?-9:t.rgOut)<1;c.mesh.rotation.y=on?t.rgY||0:0;if(on){c.mesh.head.rotation.y=0;grip(c.mesh,t)}}
  const used=A.time-(t.rgOut===undefined?-9:t.rgOut)<1.5,u=clamp((t.rgU||0)+(used?dt:-dt)/0.35,0,1);
  if(!used&&!guest&&A.hatchOpen&&A.hatchOpen(t)){t.rgY=(t.rgY||0)+wrap(1.75-(t.rgY||0))*(1-Math.exp(-6*dt));t.rgP=(t.rgP||0)*Math.exp(-6*dt);t.rgS=A.time-9} // you look out without holding it: swung aside, out of your view
  else if(!used&&t.rgS&&A.time-t.rgS>3){t.rgY=wrap((t.rgY||0)*Math.exp(-3*dt));t.rgP=(t.rgP||0)*Math.exp(-3*dt);if(Math.abs(t.rgY)+Math.abs(t.rgP)<0.004)t.rgY=t.rgP=t.rgS=0} // back to straight ahead
  if(t.rgK)t.rgK=t.rgK<0.02?0:t.rgK*Math.exp(-28*dt);t.rgU=u;show(t);if(t===me||t.net||t.rgMan)restock(t,dt);
  // on a friend's page nobody else runs the men on the roof: show one while the gun is at work
  if(guest&&t!==me){const on=A.time-(t.rgOut===undefined?-9:t.rgOut)<2.5&&!t.rgFoot;if(on&&!t._rgM)t._rgM=A.poseMesh(t.team,'crew');else if(!on&&t._rgM){A.freeMesh(t._rgM);t._rgM=null}const m=t._rgM;if(m){if(m.parent!==t.tu)t.tu.add(m);m.position.set(G.g.position.x,G.y0-0.8,G.g.position.z);m.rotation.y=t.rgY||0;grip(m,t)}}}};
// ---------- a player on foot: climb up, stand in the hatch, fire; climb.js hands over S (the soldier) and C (the climb) ----------
R.foot=function(S,C){
 R.near4=function(s){if(!s.alive||s.rng||s.car||s.fly||s.climb||s.roof||s.ride||s.entry)return null;const t=s.nearTank();return t&&useable(t)&&!t.rgMan?t:null};
 // the key: up to the gun, or down again. Returns true when it did something
 S.roofUse=function(){if(this.climb)return false;if(this.roof){R.off(this);return true}const t=R.near4(this);if(!t){this.say(this.nearTank()?'This tank has no roof gun':'Stand by a friendly tank with a roof gun','bad');return false}
  if(Math.abs(t.speed)<0.6&&this.nT<C.reach){C.toGun(this,t);return true}t.haltT=A.time+C.wait;this.say(Math.abs(t.speed)<0.6?'Get closer to climb up':'They are stopping for you','good');return true};
 R.mount=function(s,t){if(!useable(t))return R.off(s,t);if(t.rider)riderOff(t);if(s.bp&&s.unmount)s.unmount(true);s.roof=t;t.rgMan=s;t.haltT=0;s.ads=0;s.vel.set(0,0,0);s.crouched=false;s.yaw=t.yaw+t.tur+(t.rgY||0);s.pitch=0;s.rgH=0;s.rgZ=0;s.rgW=0;if(t.cdr){t.cdr.out=false;t.cdr.wait=9}
  s.snap=()=>{const q=C.way(t)||{x:t.pos.x+Math.cos(t.yaw)*3,z:t.pos.z-Math.sin(t.yaw)*3};return{gun:s.gunKind,alive:s.alive,x:q.x,z:q.z,yaw:s.yaw,pitch:0,hp:s.hp.hull,rk:s.rk,sat:s.satchels+s.charges.length,mag:s.gMag,res:s.gRes}};stand(s,t);if(s.isPlayer&&A.uiRoof)A.uiRoof();return true};
 const drop=s=>{const t=s.roof;s.roof=null;delete s.snap;if(t&&t.rgMan===s){t.rgMan=null;if(t.cdr)t.cdr.wait=4}return t};R.drop=drop;
 // jump off, on the side away from the nearest enemy tank. Returns the place
 R.off=function(s,t0){const t=drop(s)||t0;t.sync();t.mesh.updateMatrixWorld(true);const w=C.way(t),x=w?w.x:t.pos.x+Math.cos(t.yaw)*(t.v.dim.W/2+0.7),z=w?w.z:t.pos.z-Math.sin(t.yaw)*(t.v.dim.W/2+0.7);return R.offAt(s,x,t.pos.y+t.v.dim.H*0.75,z)};
 R.offAt=function(s,x,y,z){drop(s);s.pos.set(x,Math.max(y,A.H(x,z)),z);s.floor=A.H(x,z);s.vel.set(0,0,0);s.ground=false;s.eye=1.6;if(s.isPlayer&&A.uiRoof)A.uiRoof();return s.pos};
 function stand(s,t){R.where(t,0.8,s.pos);s.floor=s.pos.y;s.ground=true;s.eye=1.78}
 const d=new V3();
 {const f=S.tick;S.tick=function(dt){const t=this.roof;if(!t||!this.alive)return f.call(this,dt);
   if(!t.alive||A.tanks.indexOf(t)<0||!t.tu||t.isPlayer||t.net){const y=t.pos.y+1.5;drop(this);if(!t.alive)this.hurt(400,t.pos,`the exploding ${t.v.name}`,t.lastHitBy);if(this.alive)R.offAt(this,t.pos.x+t.v.dim.W/2+0.7,y,t.pos.z);return}
   if(!useable(t)){R.off(this);return}
   const I=this.inp;t.rgOut=A.time;stand(this,t);this.vel.set(0,0,0);this.speed=this.sprT=this.spr=this.ads=this.queued=this.plant=0;this.gRl=0;this.bob*=0.9;this.roll*=0.9;this.shY=this.shP=this.rcP=this.rcY=0;this.tur=this.yaw;this.pitch=clamp(this.pitch,-25*D2R,R.up);this.rgZ=clamp((this.rgZ||0)+(I.ads?dt:-dt)/0.18,0,1);
   this.punch*=Math.exp(-7*dt);R.dirOf(this.yaw,this.pitch,d);R.aim(t,d);if(R.pull(t,this,d,!!I.fire,dt,{own:!!this.isPlayer&&this===A.player,pure:!this.isPlayer})){this.firedT=A.time;if(this===A.player)A.shake=Math.max(A.shake||0,0.05*R.has(t).kick)}
   this.tickCharges(dt);if(this.mk>0)this.mk-=dt;if(this.vitals)this.vitals(dt)}}
 {const f=S.wheel;S.wheel=function(d){if(!this.roof)return f.apply(this,arguments);const i=clamp((this.rgW||0)-Math.sign(d),0,2);if(i!==(this.rgW||0)&&window.SFX)SFX.click();this.rgW=i}} // the wheel zooms
 for(const k of['trigger','crouch','jump','swap','order']){const f=S[k];if(f)S[k]=function(){if(this.roof)return;return f.apply(this,arguments)}}
 {const f=S.reload;S.reload=function(){if(this.roof){R.reload(this.roof);return}return f.apply(this,arguments)}}
 {const f=S.use;S.use=function(){if(this.roof){R.off(this);return}return f.apply(this,arguments)}}
 {const f=S.die;S.die=function(){const t=drop(this);if(t){R.where(t,0,this.pos);this.floor=this.pos.y}return f.apply(this,arguments)}}
 {const f=S.dispose;S.dispose=function(){drop(this);return f.apply(this,arguments)}}
 {const f=S.cam;S.cam=function(cm){const t=this.roof;if(t&&this.alive&&t.tu){stand(this,t);R.dirOf(this.yaw,this.pitch,d);R.aim(t,d);const o=f.apply(this,arguments);R.eye(t,d,cm.position);return o}return f.apply(this,arguments)}}
 {const f=S.fov;S.fov=function(){return this.roof?(66-26*(this.rgZ||0))/Math.sqrt([1,2,3.5][this.rgW||0]):f.call(this)}}
 {const f=S.render;S.render=function(){if(this.roof)return;return f.apply(this,arguments)}}
 {const f=S.aimText;S.aimText=function(){return this.roof?'':f.apply(this,arguments)}}
 {const f=S.draw;S.draw=function(c,W,H,cm){if(!this.roof||!this.alive)return f.apply(this,arguments);R.cross(c,W,H,this.roof,cm);if(this.drawMore)this.drawMore(c,W,H,cm)}}
 {const f=S.hint;S.hint=function(key){if(this.roof){const t=this.roof;return t.rgN<=0&&t.rgB<=0?[['bad','No belts left: they come back at a point your side holds'],['ok',`${key('i_roof')} to get down`]]:A.time-(this.rgH=this.rgH||A.time)<8?[['ok',`${key('i_roof')} to get down, ${key('i_aim')} or wheel to zoom`]]:[]}
   const l=f.apply(this,arguments);if(this.alive&&!this.climb&&!this.inTank&&!this.car&&!this.fly){const t=R.near4(this);if(t&&this.nT<C.reach&&Math.abs(t.speed)<0.6)l.push(['ok',`${key('i_roof')} to man its ${R.has(t).name}`])}return l}}
};
// on the screen: nothing for the guns with metal sights, you aim with those. The T-54's glass shows a lit reticle, at any distance on the aim point
R.cross=(c,W,H,t,cm)=>{if(!t||ON[t.key]!=='DSHK')return;const x=W/2,y=H/2,f=H/2/Math.tan((cm&&cm.fov||66)*D2R/2),q=a=>Math.tan(a*D2R)*f;c.strokeStyle='rgba(255,150,60,.95)';c.lineWidth=Math.max(1.5,H/540*1.5);c.beginPath();for(const a of[1.1,2.9]){c.moveTo(x+q(a),y);c.arc(x,y,q(a),0,Math.PI*2)}for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(x+a*q(0.35),y+b*q(0.35));c.lineTo(x+a*q(3.6),y+b*q(3.6))}c.stroke();c.fillStyle='rgba(255,150,60,.95)';c.fillRect(x-1,y-1,2,2)};
})(window.AH);
