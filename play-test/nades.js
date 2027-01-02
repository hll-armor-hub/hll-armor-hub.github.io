// Hand grenades and smoke, for the player on foot and for computer soldiers. Loads after ac130.js and before ui.js (index.html).
// Tuning is in A.NADES (KIND: every grenade, F: feel, AI: what computer soldiers do). Notes: build/smoke-nades/NOTES.md
// Flight, bounces and blasts run in N.step (wraps A.updateSmokes, so it runs inside A.step). The on-foot part installs itself once infantry.js is there.
(function(A){'use strict';
const T=window.THREE,V3=T.Vector3,clamp=A.clamp,hyp=Math.hypot,R=(a,b)=>a+Math.random()*(b-a),D2R=Math.PI/180;
// fuse: seconds. v: fastest throw, m/s. kill / hurt: metres. roll: how well it rolls (a stick hardly does)
const KIND={
 mk2:{name:'Mk 2 frag',fuse:4.5,v:18,kill:5,hurt:13,roll:.5},
 stick:{name:'Stick grenade 24',fuse:4.5,v:19,kill:4.5,hurt:9,roll:.12,stick:.36},
 egg:{name:'Egg grenade 39',fuse:4.5,v:19.5,kill:4,hurt:9,roll:.7},
 mills:{name:'Mills bomb',fuse:4,v:17.5,kill:5,hurt:13,roll:.55},
 f1:{name:'F-1 frag',fuse:4,v:18,kill:5.5,hurt:14,roll:.5},
 t97:{name:'Type 97 frag',fuse:4.5,v:18.5,kill:4,hurt:9,roll:.5},
 m26:{name:'M26 frag',fuse:4.5,v:19,kill:5,hurt:14,roll:.75},
 chicom:{name:'Chicom stick',fuse:4.5,v:19,kill:4,hurt:9,roll:.15,stick:.22},
 // smoke: the fuse, then it burns. Real ones burn one to two and a half minutes; shortened so a street doesn't stay shut
 m8:{name:'AN-M8 smoke',smoke:1,fuse:1.6,v:17,roll:.35,band:0xd8d6c8,body:0x6f7a55},
 nb39:{name:'Nebel 39 smoke',smoke:1,fuse:2.5,v:18,roll:.12,stick:.36,band:0xe8e4d8,body:0x59604f},
 no79:{name:'No. 79 smoke',smoke:1,fuse:2,v:17,roll:.35,band:0x3f7a4a,body:0x5d6147},
 rdg:{name:'RDG-1 smoke',smoke:1,fuse:2.5,v:17,roll:.15,stick:.24,band:0xb9a981,body:0x8b7b55},
 t94:{name:'Japanese smoke candle',smoke:1,fuse:2,v:16.5,roll:.3,band:0xe4dfd0,body:0x7b7550}};
const F={frags:2,smokes:2,full:.85,down:.34,rel:.1,tapK:.45,lift:11,burn:42,fade:9,r:8.5,h:5.5,windowPane:.2};
// Computer soldiers seldom throw (Kevin, 12-30: "dont let the NPC's spam that"). carry / smokeMen: share of the men who have one frag / one smoke, for the whole life. side: s between two frags
// of one side anywhere. near, nearT: no second frag within so many metres for so many s. you: s between two that land near you, youR: what counts as near. sideSmoke, squadSmoke: s between smokes, a side and a squad
const AI={carry:.65,smokeMen:.12,every:.4,own:[14,32],side:9,near:45,nearT:25,you:45,youR:22,sideSmoke:40,squadSmoke:120,air:3,clouds:3,min:11,max:35,flee:7.5,see:.78};
const N=A.NADES={KIND,F,AI,recent:[],live:[],clouds:[],wind:{x:.6,z:.3},stats:{frag:0,smoke:0,kills:0,fled:0,rooms:0}};
let id=0;
// what each side carried, in the order they come out of the pouch
N.kit=function(team){const vn=A.era==='vn';if(vn)return team==='US'?{f:['m26'],s:'m8'}:{f:['chicom'],s:'rdg'};
 if(team==='GER')return A.axis==='JPN'?{f:['t97'],s:'t94'}:{f:['stick','egg'],s:'nb39'};
 return A.allies==='UK'?{f:['mills'],s:'no79'}:A.allies==='SOV'?{f:['f1'],s:'rdg'}:{f:['mk2'],s:'m8'}};
const nation=t=>A.era==='vn'?(t==='US'?(A.allies==='AUS'?'an Australian':'an American'):'a North Vietnamese'):t==='GER'?(A.axis==='JPN'?'a Japanese':'a German'):A.allies==='UK'?'a British':A.allies==='SOV'?'a Soviet':'an American';
// matches with friends (the other half is in net.js): the host decides where a grenade ends and whom it hurts. On a friend's page every grenade is a ghost:
// it flies and bounces, then waits for the host's word (g.wait) and only shows the burst
const guest=()=>!!(A.NET&&A.NET.mode==='guest'&&A.NET.phase==='play'),shared=()=>!!(A.NET&&A.NET.mode);
// everyone on foot here: you, and on the host's page the friends too
const folk=()=>{const L=N.players&&N.players();if(L)return L;const m=A.footMe&&A.footMe();return m?[m]:[]};
// men with a special job neither throw nor run off
const tied=(s,win)=>s.ride||s.car||s.gh||s.gp||s.entry||s.med||s.down||s.tun||s.dd||s.nest||s.vm||s.wpFire||s.bun||s.hs&&!win||s.pc||s.amb||s.snp||s.house||s.sap>A.time;
const inBase=(x,z,r)=>{for(const k in A.M.hq){const h=A.M.hq[k];if(hyp(x-h[0],z-h[1])<62+(r||0))return true}return false};
const snd=(k,p,v,d,r)=>{if(window.SFX)return SFX.clip(k,p,v,d,r)};

// ---------- in the air ----------
// k: a KIND; p, v: {x,y,z}; own: who threw it (the player, or {team} for a computer soldier). Friends' games: call it with the same numbers on every machine
N.throw=function(k,p,v,own,opt){const K=KIND[k],g={id:++id,k,K,p:new V3(p.x,p.y,p.z),v:new V3(v.x,v.y,v.z),own,team:own&&own.team,t:0,fuse:K.fuse,rest:false,hits:0,room:null,q:new T.Quaternion().setFromEuler(new T.Euler(R(0,6),R(0,6),R(0,6))),w:new V3(R(-9,9),R(-3,3),R(-9,9)),mesh:null};
 if(opt)Object.assign(g,opt);N.live.push(g);N.stats[K.smoke?'smoke':'frag']++;if(N.live.length>24)drop(N.live[0]);if(!A.HEADLESS){g.mesh=world(k);A.scene.add(g.mesh)}if(N.onThrow)N.onThrow(g);return g};
function drop(g){const i=N.live.indexOf(g);if(i>=0)N.live.splice(i,1);if(g.mesh&&g.mesh.parent)g.mesh.parent.remove(g.mesh);g.mesh=null;g.dead=true}
const near=[],_n=new V3(),_w=new V3(),_d=new V3(),_q=new T.Quaternion(),RAD=.07;
// is there a dark pane where this ray meets the house? The houses are solid blocks with painted windows, so ask the picture itself
const _im=new T.Matrix4(),_o=new V3(),_e=new V3();
function pane(o,p,d){const G=o.geo;if(!G||!G.attributes||!G.attributes.color||!o.m4||o.stage)return false;_im.copy(o.m4).invert();_o.copy(p).addScaledVector(d,-1).applyMatrix4(_im);_e.copy(d).transformDirection(_im);
 const P=G.attributes.position.array,C=G.attributes.color.array,I=G.index&&G.index.array,n=I?I.length:P.length/3;let bt=3,bc=-1;
 for(let k=0;k<n;k+=3){const a=(I?I[k]:k)*3,b=(I?I[k+1]:k+1)*3,c=(I?I[k+2]:k+2)*3,ex=P[b]-P[a],ey=P[b+1]-P[a+1],ez=P[b+2]-P[a+2],fx=P[c]-P[a],fy=P[c+1]-P[a+1],fz=P[c+2]-P[a+2];
  const hx=_e.y*fz-_e.z*fy,hy=_e.z*fx-_e.x*fz,hz=_e.x*fy-_e.y*fx,det=ex*hx+ey*hy+ez*hz;if(Math.abs(det)<1e-9)continue;const f=1/det,sx=_o.x-P[a],sy=_o.y-P[a+1],sz=_o.z-P[a+2],u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;
  const qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex,v=f*(_e.x*qx+_e.y*qy+_e.z*qz);if(v<0||u+v>1)continue;const t=f*(fx*qx+fy*qy+fz*qz);if(t>0&&t<bt){bt=t;bc=a}}
 return bc>=0&&Math.max(C[bc],C[bc+1],C[bc+2])<F.windowPane}
N.pane=pane;
function glass(p,n){for(let i=0;i<9;i++)clod(p.x,p.y+R(-.3,.3),p.z,n.x*R(.5,3)+R(-1,1),R(-.5,2),n.z*R(.5,3)+R(-1,1),R(.05,.12),0x9fb0b0,.25);snd('nade_tink',p,1.1,60,1.5)}
function fly(g,h){const p=g.p,v=g.v;if(g.room)return;
 if(g.rest){ // on a slope it starts to roll again
  if(g.on){if(g.on.alive&&!g.on.tops)return;g.on=null;g.rest=false}else return}
 v.y-=9.81*h;_d.copy(v).multiplyScalar(h);let L=_d.length();if(L<1e-6)return;const dx=_d.x/L,dy=_d.y/L,dz=_d.z/L;let bt=L+RAD,hit=null,hn=null,ho=null;
 A.solidsNear(p.x,p.z,L+1,near);for(const o of near){const t=A.rayBox(p.x,p.y,p.z,dx,dy,dz,o,bt,_n);if(t>=0&&t<bt){bt=t;hit='solid';ho=o;hn=_w.set(_n.x*o.c+_n.z*o.s,_n.y,-_n.x*o.s+_n.z*o.c).clone()}}
 for(const t of A.tanks){if(hyp(t.pos.x-p.x,t.pos.z-p.z)>t.r+2)continue;const q=A.tankRay(t,p.x,p.y,p.z,dx,dy,dz,bt);if(q&&q.t<bt){bt=q.t;hit='tank';ho=t;const c=Math.cos(t.yaw),s=Math.sin(t.yaw);hn=_w.set(q.n.x*c+q.n.z*s,q.n.y,-q.n.x*s+q.n.z*c).clone()}}
 if(A.softHit){const q=A.softHit(p.x,p.y,p.z,dx,dy,dz,bt,_n,false);if(q&&q.t<bt){bt=q.t;hit='soft';ho=null;hn=_n.clone();if(!(hn.lengthSq()>.5))hn.set(-dx,0,-dz).normalize()}} // trunks, boats, poles
 const nx=p.x+_d.x,ny=p.y+_d.y,nz=p.z+_d.z,gy=(A.floorAt?A.floorAt(nx,nz,p.y):A.H(nx,nz))+RAD;
 if(hit){const sp=v.length();if(hit==='solid'&&ho.kind==='house'&&!ho.room&&sp>4&&Math.abs(hn.y)<.3){_d.set(dx,dy,dz);const at=p.clone().addScaledVector(_d,bt);
   if(pane(ho,at,_d)){g.room=ho;g.hole=at.clone().addScaledVector(hn,.15);g.hn=hn;p.copy(at).addScaledVector(_d,.9);v.set(0,0,0);glass(g.hole,hn);if(g.mesh)g.mesh.visible=false;ho.nadeT=A.time;N.stats.rooms++;return}}
  p.x+=dx*Math.max(0,bt-RAD);p.y+=dy*Math.max(0,bt-RAD);p.z+=dz*Math.max(0,bt-RAD);const vn=v.dot(hn);if(vn<0){v.addScaledVector(hn,-vn);v.multiplyScalar(hn.y>.7?.62:.7);v.addScaledVector(hn,-vn*(hit==='tank'?.34:.3))}
  p.addScaledVector(hn,.01);bump(g,sp,hit==='tank',hit==='solid'&&ho.kind==='house');if(hn.y>.7&&v.length()<.9){g.rest=true;v.set(0,0,0);g.on=hit==='solid'?ho:null;if(hit==='tank'){g.rest=false;v.set(hn.x*.5+R(-.6,.6),.4,hn.z*.5+R(-.6,.6))}}return}
 if(ny<gy){const n=A.normalAt(nx,nz),sp=v.length(),vn=v.dot(n);if(A.isWater(nx,nz)&&!A.onBridge(nx,nz)){if(ny<A.H(nx,nz)+.8&&!g.wet){g.wet=true;snd('stm',g.p,1.3,45,.85);spray(nx,A.H(nx,nz)+.8,nz,5,.35)}g.rest=true;p.set(nx,gy,nz);v.set(0,0,0);return}
  p.set(nx,gy,nz);const soft=A.winter?.6:1;if(vn<-1.1){v.addScaledVector(n,-vn);v.multiplyScalar(.52*soft);v.addScaledVector(n,-vn*.27*soft);bump(g,sp,false,!!A.groundK&&A.groundK(nx,gy,nz)==='stv')}
  else{ // rolling: the slope pulls, the ground holds
   v.addScaledVector(n,-vn);const s2=hyp(v.x,v.z),sl=hyp(n.x,n.z),hold=(1-g.K.roll)*6+1,pull=9.81*sl*n.y;if(s2>1e-3){const f=Math.max(0,s2-hold*h)/s2;v.x*=f;v.z*=f}if(pull>hold||s2>.25){v.x+=n.x*9.81*n.y*h*g.K.roll*2;v.z+=n.z*9.81*n.y*h*g.K.roll*2}
   if(hyp(v.x,v.z)<.12&&pull*g.K.roll*2<hold){v.set(0,0,0);g.rest=true}}return}
 p.set(nx,ny,nz)}
function bump(g,sp,steel,hard){g.hits++;g.w.multiplyScalar(.55);if(sp<1.2||g.t-(g.bT||-1)<.09)return;g.bT=g.t;const vol=clamp(sp/9,.12,1);snd(steel?'nade_tink':'nade_thud',g.p,(steel?1:hard?.5:.8)*vol,45,steel?.9:R(1.1,1.35));if(hard&&!steel)snd('nade_tink',g.p,.5*vol,45,1.05);if(!steel&&sp>4)A.fx('dust',g.p.x,g.p.y,g.p.z,R(-.3,.3),.6,R(-.3,.3),.5,.18,.6)}

// ---------- the blast ----------
const S0={cal:50,type:'NADE'};
function boom(g){const K=g.K,own=g.own,hp=g.p.clone(),room=g.room,wet=g.wet?.45:1;drop(g);if(N.onBoom&&!g.ghost)N.onBoom(g);
 if(g.ghost){show(g,hp,wet);return} // friends' games: the host decides who is hurt
 show(g,hp,wet);if(room){room.nadeT=A.time; // inside a house: the walls keep it in. Men marked as inside this house (s.house) are caught by it
  for(const q of A.inf)if(q.alive&&q.house===room){A.killInf(q,own,'HE');N.stats.kills++}if(room.alive)A.damageSolid(room,60,g.hole.x,g.hole.y,g.hole.z,true);return}
 const W=K.hurt*wet,C=K.kill*wet,at={x:hp.x,y:hp.y,z:hp.z},by=own&&own.foot?own:null;
 const roll=(d,low)=>d<C*(low?.75:1)?1:d<W?Math.pow(1-(d-C)/(W-C),1.5)*(low?.3:.7):0,open=(x,y,z)=>A.blastOpen(at,x,y,z);
 for(const q of A.inf){if(!q.alive||q.car)continue;const d=hyp(q.x-hp.x,q.y-hp.y,q.z-hp.z);if(d>W||A.inSpawn({team:q.team,pos:q})||!open(q.x,q.y,q.z))continue;const low=q.stance===2&&q.engT>0;
  if(Math.random()<roll(d,low)){N.stats.kills++;A.killInf(q,by||own,'HE');if(A.wound)A.wound(q,'HE',hp,null,clamp(d/(C*1.5),0,.99))}else{q.shock=A.time+2.5;if(q.engT>0&&!q.cov)q.stance=2}}
 if(by)for(const c of A.civ)if(c.alive){const y=A.H(c.x,c.z),d=hyp(c.x-hp.x,c.z-hp.z);if(d<W&&Math.random()<roll(d)&&open(c.x,y,c.z))A.civKill(c,'HE',hp,null,own)}
 for(const c of A.crew)if(c.alive&&!A.inSpawn({team:c.team,pos:c})){const d=hyp(c.x-hp.x,c.z-hp.z);if(d<W&&Math.random()<roll(d)&&open(c.x,A.H(c.x,c.z),c.z)){A.killCrew(c);if(A.wound)A.wound(c,'HE',hp,null,clamp(d/(C*1.5),0,.99))}}
 // you: your own counts as well, a friend's does not, as with shells
 for(const me of folk())if(!me.inTank&&(own===me||!own||own.team!==me.team)){const d=hyp(me.pos.x-hp.x,me.pos.y+.8-hp.y,me.pos.z-hp.z);if(d<W&&open(me.pos.x,me.pos.y,me.pos.z)){const seen=!A.footClear||A.footClear(hp.x,hp.y+.4,hp.z,me.pos.x,me.pos.y+me.eye*.7,me.pos.z);const sh=A.shake;me.hurt(235*Math.pow(1-d/W,1.5)*(me.crouched?.75:1)*(seen?1:.35),hp,own===me?'your own grenade':nation(g.team)+' grenade',own===me?null:own);if(me!==A.player)A.shake=sh}}
 if(A.bodyBlast)A.bodyBlast(hp,C*.8);
 if(A.jeeps&&A.jeepHurt)for(const j of A.jeeps.slice())if(!j.dead&&j.pos){const d=hyp(j.pos.x-hp.x,j.pos.z-hp.z);if(d<4.5)A.jeepHurt(j,Math.round(45*(1-d/5)),own)}
 // tanks: the armour shrugs it off. One right against a track hurts the track; one beside or in an open hatch gets the commander
 for(const t of A.tanks){if(!t.alive||own&&t.team===own.team||t.foot||A.inSpawn(t)||hyp(t.pos.x-hp.x,t.pos.z-hp.z)>t.r+3)continue;const h=t.isPlayer?A.hatchHead:t.cdrHead;
  if(h&&!t.cdrDead&&hp.distanceTo(h)<2.6&&open(h.x,h.y-1,h.z)){if(A.shotAt)A.shotAt(t);A.cdrHit(t,S0,hp,h.clone().sub(hp).normalize(),true);if(by)by.mark&&by.mark(1);continue}
  const c=Math.cos(t.yaw),s=Math.sin(t.yaw),x=hp.x-t.pos.x,z=hp.z-t.pos.z,lx=Math.abs(x*c-z*s),lz=Math.abs(x*s+z*c),v=t.v.dim;if(hp.y<t.pos.y+1.1&&Math.abs(lx-v.W/2)<.9&&lz<v.L/2+.5&&t.hp.track>0){if(A.shotAt)A.shotAt(t);A.dmg.applyDamage(t,'track',Math.ceil(t.v.hp.track*.3),own);if(window.SFX)SFX.trackHit(hp);if(by)by.mark&&by.mark(1)}}
 A.solidsNear(hp.x,hp.z,2,near);for(const o of near.slice())if(o.kind==='wall'&&A.circleBox(hp.x,hp.z,1.6,o.y,o))A.damageSolid(o,45,hp.x,hp.y,hp.z,true)}
// ---------- vfx: clods, crumbs, brick and glass. One draw call; each piece spins, falls at full size, lands, lies a few seconds and sinks in ----------
const CL=[],CN=120;let cm=null,cs=null;const _cm=new T.Matrix4(),_cs=new V3(),_cq=new T.Quaternion(),_ce=new T.Euler();
function clodMesh(){if(cm&&cs===A.scene)return cm;if(cm){if(cm.parent)cm.parent.remove(cm);cm.dispose();cm.geometry.dispose();CL.length=0}cs=A.scene;
 const g=new T.IcosahedronGeometry(.5,0),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=.72+.5*H(Math.round(x*40)+Math.round(y*40)*3,Math.round(z*40));P.setXYZ(i,x*k*1.15,y*k*.8,z*k)}g.computeVertexNormals();
 cm=new T.InstancedMesh(g,A.mat(0xffffff,{nosnap:1}),CN);cm.setColorAt(0,_c.setHex(0xffffff));cm.count=0;cm.frustumCulled=false;cs.add(cm);return cm}
function clod(x,y,z,vx,vy,vz,s,col,flat){if(A.debris)return A.debris(x,y,z,vx,vy,vz,s,col,flat);if(A.HEADLESS||!A.scene)return;if(CL.length>=CN)CL.shift();CL.push({x,y,z,vx,vy,vz,s,col,f:flat||1,t:0,d:0,a:R(0,6),b:R(0,6),w:R(-11,11),u:R(-9,9)})}
function clods(dt){if(A.HEADLESS||!CL.length&&!(cm&&cm.count))return;const M=clodMesh();let n=0;
 for(let i=CL.length-1;i>=0;i--){const p=CL[i];if(p.d){p.d+=dt;if(p.d>4.5){CL.splice(i,1);continue}}
  else{p.t+=dt;p.vy-=13*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.a+=p.w*dt;p.b+=p.u*dt;const h=A.H(p.x,p.z)+p.s*.2;if(p.y<h||p.t>6){p.y=h;if(p.vy<-3.5){p.vy*=-.22;p.vx*=.45;p.vz*=.45;p.w*=.4;p.u*=.4}else p.d=.001}}
  _ce.set(p.a,p.b,0);_cq.setFromEuler(_ce);_cs.set(p.s,p.s*p.f,p.s);_d.set(p.x,p.y-(p.d>3.5?(p.d-3.5)*p.s*.9:0),p.z);_cm.compose(_d,_cq,_cs);M.setMatrixAt(n,_cm);M.setColorAt(n++,_c.setHex(p.col))}
 M.count=n;M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true}
{const u0=A.updateFX;A.updateFX=function(dt){u0.apply(this,arguments);try{clods(dt)}catch(e){console.warn('clods',e)}}}
A.clod=clod;
const lowQ=()=>A.sel&&A.sel.q==='low',earth=()=>A.iwo?[0x35312d,.17,.16,.15]:A.desert?[0x9a8058,.50,.42,.30]:[0x4a3a28,.25,.20,.145];
// water: a short pale spray, no lumps
function spray(x,y,z,n,s){const F=A.fireFx;if(F)for(let i=0;i<n;i++)F.puff(x+R(-.2,.2),y,z+R(-.2,.2),R(-1,1),R(1.5,5)*Math.sqrt(s),R(-1,1),R(.5,.9),s*.5,s*1.9,.5,.66,.70,.70)}
// the burst: a blink of light, earth thrown out in separate spikes, crumbs, dust running along the ground, dark smoke that stays low. Far off only the big parts
function blast(x,y,z,wet,far){const F=A.fireFx,lo=lowQ()||far,E=earth(),add=F.add;
 add(0,x,y+.35,z,0,.5,0,.09,1.5,2.6,1,1,.86,.55,1);add(0,x,y+.3,z,0,1,0,.16,.7,1.3,.8,1,.45,.12,1);
 if(wet){for(let i=0;i<(lo?4:8);i++)add(1,x+R(-.3,.3),y+.9,z+R(-.3,.3),R(-1.3,1.3),R(4,9),R(-1.3,1.3),R(.5,.9),.5,1.5,.6,.68,.72,.72,0,0,1.6);spray(x,y+.9,z,lo?3:6,.9);return}
 const N1=lo?6:11,a0=R(0,6);for(let i=0;i<N1;i++){const a=a0+i/N1*6.283+R(-.25,.25),e=R(.55,1.25),v=R(5,10.5),c=Math.cos(e)*v,k=R(.8,1.15);add(1,x+Math.cos(a)*.35,y+.45,z+Math.sin(a)*.35,Math.cos(a)*c,Math.sin(e)*v*.8,Math.sin(a)*c,R(.24,.46),.35,R(.9,1.5),.95,E[1]*k,E[2]*k,E[3]*k,0,0,2.4)}
 for(let i=0,m=lo?4:8;i<m;i++){const a=i/m*6.283+R(0,.7),v=R(3.5,6.5);const q=[x+Math.cos(a)*.6,y+.3,z+Math.sin(a)*.6,Math.cos(a)*v,R(.1,.5),Math.sin(a)*v,R(1.6,2.8)];if(A.winter)F.puff(...q,.8,3.2,.55,.80,.82,.84);else A.fx('dust',...q,.55,.55)}
 for(let i=0;i<(lo?2:4);i++)F.puff(x+R(-.4,.4),y+.7,z+R(-.4,.4),R(-.6,.6),R(.5,1.3),R(-.6,.6),R(2.6,4.2),1,R(2.6,3.6),.62,.27,.25,.23);
 for(let i=0;i<(lo?4:9);i++){const a=R(0,6.283);F.spark(x,y+.25,z,Math.cos(a)*R(8,17),R(2,8),Math.sin(a)*R(8,17),R(.18,.32),.045)}
 if(!far)for(let i=0;i<(lo?7:16);i++){const a=R(0,6.283),v=R(1.5,6);clod(x,y+.25,z,Math.cos(a)*v,R(3.5,9.5),Math.sin(a)*v,i<4?R(.14,.24):R(.05,.12),A.winter&&i%2?0xc9ced2:E[0])}}
function show(g,hp,wet){const e=g.room?g.hole:hp,cam=A.camPos,d=cam?cam.distanceTo(hp):0,F=A.fireFx,on=F&&!A.HEADLESS&&d<700;
 if(g.room){const n=g.hn;if(on){F.add(0,e.x,e.y,e.z,n.x*2,0,n.z*2,.12,1,2,1,1,.8,.45,1);for(let i=0;i<(lowQ()?5:9);i++)A.fx(i%3?'dust':'dark',e.x,e.y,e.z,n.x*R(2,6)+R(-.7,.7),R(.1,1),n.z*R(2,6)+R(-.7,.7),R(1.4,2.8),.6,.9);if(d<250)for(let i=0;i<(lowQ()?5:11);i++)clod(e.x,e.y,e.z,n.x*R(3,8)+R(-2,2),R(1,4),n.z*R(3,8)+R(-2,2),R(.07,.18),i%3?0x7d7668:0x6b5136,i%3?1:.35)}}
 // the call stays, because others listen to it (night light, men ducking); its own cubes and round puff are left out
 else{const f0=A.fx,no=()=>{};no.off=1;A.fx=no;try{A.burst('he',hp.x,hp.y,hp.z,.5*wet)}finally{A.fx=f0}if(on)blast(hp.x,hp.y,hp.z,g.wet,d>250);if(!g.wet&&!g.on)A.crater(hp.x,hp.z,.95)}
 if(window.SFX)SFX.heBurst(e,g.room?.4:.55,g.room?1800:g.wet?600:20000);A.shake=Math.max(A.shake||0,.55*Math.max(0,1-d/26));if(A.onMuzzle&&!g.room)A.onMuzzle(hp,30)}

// ---------- smoke ----------
function pop(g,seed,t){const c={x:g.p.x,y:g.p.y,z:g.p.z,t:t||0,life:F.burn+F.fade,g:g.K?g:null,seed:seed===undefined?Math.random()*99:seed,r:0,dx:0,dz:0,hs:0};N.clouds.push(c);if(N.clouds.length>(A.sel&&A.sel.q==='low'&&!shared()?7:12))N.clouds.shift();if(g.ghost&&N.clock)c.born=N.evAt-c.t;g.cloud=c;if(N.onSmoke&&!g.ghost)N.onSmoke(c);return c}
N.pop=pop;N.boom=boom;N.drop=drop;
function fizz(g){if(N.onFizz&&!g.ghost)N.onFizz(g);if(g.room){for(let j=0;j<8;j++)A.fx('smoke',g.hole.x,g.hole.y,g.hole.z,g.hn.x*R(.5,2),R(.3,1),g.hn.z*R(.5,2),R(3,6),.6,.8);g.room.nadeT=A.time}drop(g)}
N.fizz=fizz;
// the cloud: thick at the can, thinner and wider downwind. It joins A.smokes as two circles, which everything that looks for a target already asks
function smokeStep(dt){for(let i=N.clouds.length-1;i>=0;i--){const c=N.clouds[i];c.t+=dt;if(c.born!==undefined&&guest())c.t=Math.max(c.t,N.clock()-c.born);if(c.t>c.life){N.clouds.splice(i,1);if(c.g)drop(c.g);continue}if(c.g&&!c.g.dead){c.x=c.g.p.x;c.y=c.g.p.y;c.z=c.g.p.z}
  const k=c.t>F.burn?Math.max(0,1-(c.t-F.burn)/F.fade):1;c.k=k;c.r=F.r*Math.min(1,Math.pow(c.t/8,.55));const d=Math.min(c.t,8)+Math.max(0,c.t-F.burn);c.dx=N.wind.x*d;c.dz=N.wind.z*d;
  if((c.hs-=dt)<=0&&c.t<F.burn){c.hs=4.3;snd('nade_hiss',c,c.t<1?1.2:.9,50,1)}
  if(c.t>1.4&&k>.35){const r=c.r*(.55+.45*k);A.smokes.push({x:c.x+c.dx*.2,z:c.z+c.dz*.2,r:r*.8,h:F.h,life:1e9,t:2,nd:c},{x:c.x+c.dx*.75,z:c.z+c.dz*.75,r,h:F.h,life:1e9,t:2,nd:c})}}}
// ---------- how a cloud looks: grenades here and the tanks' smoke shells (A.addSmoke) are the same thing, made of the puffs all smoke in the game is made of (A.fireFx, cookoff.js) ----------
// every puff is born at the can, climbs, spreads, drifts off with the wind and is born again: nothing is stored, so a cloud costs no memory and looks the same for everybody
const H=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)},LIFE=9;
const _c=new T.Color();let veil=null,vK=-1,fog=0,in_=0;
function cloud(c,R0,burn,grow,L,put){const cam=A.camPos,S=A.fireFx.sunDir(),K=c.k===undefined?1:c.k,ca=Math.sqrt(K),tear=(1-K)*.7;for(let i=0;i<L;i++){const off=i/L*LIFE,at=c.t+off*(1-Math.max(0,1-c.t/grow)),age=at%LIFE;if(c.t-age>burn)continue;const s=c.seed+Math.floor(at/LIFE)*3.7,u=age/LIFE,a=H(i,s)*6.283,open=Math.min(1,c.t/grow),rr=(.12+.88*Math.sqrt(H(i+31,s)))*R0*.92*Math.pow(u,.4)*(.35+.65*open);
  const x=c.x+Math.cos(a)*rr+N.wind.x*age*.9,z=c.z+Math.sin(a)*rr+N.wind.z*age*.9,g=A.H(x,z),size=R0*(.24+.8*Math.pow(Math.min(1,age/4.5),.6))*(.8+.45*H(i+7,s))*(.5+.5*open),y=Math.max(g,Math.min(c.y===undefined?g:c.y,g+8))+size*.36+(R0*.2*H(i+13,s)+.3)*u*1.6;
  const al=Math.min(1,age/.5)*Math.min(1,(LIFE-age)/2.6)*ca,lit=clamp(((x-c.x-N.wind.x*4)*S.x+(z-c.z-N.wind.z*4)*S.z+(y-g-R0*.35)*S.y)/R0,-1,1),b=(.83+.06*H(i+3,s))*(.88+(lit>0?.3:.14)*lit);put(x,y,z,size,al*2.6,b,b,b*(.955-.02*lit),i&3,H(i+5,s)*6.283+(H(i+9,s)-.5)*age*.12,tear,g);
  if(cam){const d=hyp(cam.x-x,(cam.y-y)*1.15,cam.z-z)*2;if(d<size)in_+=al*(1.1-d/size)*1.5}}}
function draw(put){const q=A.sel&&A.sel.q,L=q==='low'?9:q==='high'?22:16,cam=A.camPos;in_=0;
 const few=c=>{const d=cam?hyp(cam.x-c.x,cam.z-c.z):0;return d>700?0:d>260?Math.ceil(L*.6):L}; // far off fewer, bigger ones do
 for(const c of N.clouds)cloud(c,F.r,F.burn,7,few(c),put);
 for(const c of A.smokes)if(!c.wreck&&!c.nd&&!c.wp){if(c.seed===undefined)c.seed=Math.random()*99;c.k=c.t>c.life-6?Math.max(0,(c.life-c.t)/6):1;cloud(c,c.r,c.life-4,2.5,Math.ceil(few(c)*(q==='low'?1:1.25)),put)}
 // inside a cloud there is only grey
 fog+=(Math.min(.94,in_)-fog)*.12;const k=Math.round(fog*40)/40;if(k!==vK){vK=k;if(!veil){veil=document.createElement('div');veil.id='smokeveil';veil.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0';document.body.appendChild(veil)}veil.style.background=A.nv&&A.nv.on?'#2f6b38':A.night&&A.night()?'#3b3f46':'#bdbcb4';veil.style.opacity=k}}
if(A.fireFx&&A.fireFx.more)A.fireFx.more.push(draw);
N.draw=draw;

// ---------- one step ----------
let left=0;
// only the arm of a man whose grenade comes from the host, or of a friend: gait.js draws it, nothing is thrown
const swings=[];N.swing=(s,k,t)=>{if(!s||s.nd||swings.length>40)return;const a=s.nd={k,t:t||0,out:1,sw:1};swings.push({s,a})};
N.step=function(dt){for(let i=N.live.length-1;i>=0;i--){const g=N.live[i];if(!g||g.cloud&&g.rest)continue;let h=dt;while(h>1e-6){const q=Math.min(h,1/90);h-=q;fly(g,q)}g.t+=dt;
   if(g.mesh){g.mesh.position.copy(g.p);const m=g.w.length();if(!g.rest&&m>.1){_q.setFromAxisAngle(_d.copy(g.w).divideScalar(m),m*dt);g.q.premultiply(_q)}else if(g.rest&&!g.laid){g.laid=1;const e=new T.Euler().setFromQuaternion(g.q,'YXZ');g.q.setFromEuler(new T.Euler(Math.PI/2,e.y,0,'YXZ'))}g.mesh.quaternion.copy(g.q)}
   if(g.t>=g.fuse&&!g.cloud){if(g.wait){if(g.t>g.fuse+4)drop(g)}else if(!g.K.smoke)boom(g);else if(g.wet||g.room)fizz(g);else pop(g)}}
 for(let i=swings.length-1;i>=0;i--){const q=swings[i];q.a.t+=dt;if(!q.a.pn&&q.a.t>=.5){q.a.pn=1;if(q.s.alive)snd('nade_pin',{x:q.s.x,y:q.s.y+1.5,z:q.s.z},.7,18)}if(q.a.t>1.05||!q.s.alive){if(q.s.nd===q.a)q.s.nd=null;swings.splice(i,1)}}
 smokeStep(dt);if(!A.range&&!A.ended)brain(dt)};
{const u0=A.updateSmokes;A.updateSmokes=function(dt){if(A.smokes.length)A.smokes=A.smokes.filter(s=>!s.nd);u0.call(this,dt);try{N.step(dt)}catch(e){console.warn('nades',e)}}}
N.reset=function(){swings.length=0;for(const g of N.live.slice())drop(g);N.live.length=0;N.clouds.length=0;fog=0;if(veil)veil.style.opacity=0;vK=-1;N.wind=A.windK?A.windK(.6):{x:.5,z:.3};N.recent.length=0;last.US=last.GER=lastS.US=lastS.GER=-99;youT=-99;for(const k in N.stats)N.stats[k]=0};
{const s0=A.startMatch;A.startMatch=function(){N.reset();return s0.apply(this,arguments)}}

// ---------- computer soldiers ----------
const last={US:-99,GER:-99},lastS={US:-99,GER:-99};let youT=-99,turn=0;
// the throw that lands at x,y,z: {v} or null when a wall is in the way
function lob(ax,ay,az,x,y,z,vm){const dx=x-ax,dz=z-az,d=hyp(dx,dz),dh=y-ay;for(const deg of[40,55,24]){const a=deg*D2R,c=Math.cos(a),k=d*Math.tan(a)-dh;if(k<=0)continue;const v=Math.sqrt(9.81*d*d/(2*c*c*k));if(v>vm)continue;const vx=dx/d*v*c,vz=dz/d*v*c,vy=v*Math.sin(a),tt=d/(v*c);let ok=true,px=ax,py=ay,pz=az;
   for(let i=1;i<=9&&ok;i++){const t=tt*i/9.6,X=ax+vx*t,Y=ay+vy*t-4.905*t*t,Q=az+vz*t;if(A.wallHit(px,py,pz,X,Y,Q)>=0||Y<A.H(X,Q)-.1)ok=false;px=X;py=Y;pz=Q}if(ok)return {x:vx,y:vy,z:vz}}return null}
N.lob=lob;
const pals=(s,x,z,r)=>{let n=0;for(const q of A.inf)if(q.alive&&q!==s&&q.team===s.team&&hyp(q.x-x,q.z-z)<r)n++;const P=folk();if(A.player&&!P.includes(A.player))P.push(A.player);for(const me of P)if(me.team===s.team&&me.alive&&me.pos&&hyp(me.pos.x-x,me.pos.z-z)<r)n++;return n};
function start(s,k,v,yaw){s.nd={k,v,t:0};s.yaw=yaw;s.hold=Math.max(s.hold||0,1.1);s.burst=0;s.shootT=Math.max(s.shootT,1.4);if(N.onSwing)N.onSwing(s,k)}
const hush=(x,z,T0)=>{for(let i=N.recent.length-1;i>=0;i--){const q=N.recent[i];if(T0-q.t>AI.nearT)N.recent.splice(i,1);else if(hyp(q.x-x,q.z-z)<AI.near)return true}return false};
function think(s){if(s.ndF===undefined){s.ndF=Math.random()<AI.carry?1:0;s.ndS=Math.random()<AI.smokeMen?1:0;s.ndT=A.time+R(4,14)}
 if(!s.ndF&&!s.ndS||A.time<s.ndT||s.nd||s.flee||tied(s,true)||A.wading(s.x,s.z)||inBase(s.x,s.z,0))return;const o=s.ft,T0=A.time,kit=N.kit(s.team);
 // a frag for a man in cover, lying down or round a corner, close enough to reach
 if(s.ndF>0&&o&&o.alive&&s.engT>0&&T0-last[s.team]>AI.side){const me=o.foot,x=me?o.pos.x:o.x,z=me?o.pos.z:o.z,d=hyp(x-s.x,z-s.z);
  if(d>AI.min&&d<AI.max&&!inBase(x,z,10)&&!A.isWater(x,z)&&(me?T0-o.bornT>8&&(o.speed<2||o.crouched)&&!o.car:o.inCov||o.stance===2||d<26&&Math.random()<.35||!A.seesMan(s,o))&&!hush(x,z,T0)){
   const you=folk().some(p=>p.alive&&hyp(p.pos.x-x,p.pos.z-z)<AI.youR);let n=0;for(const g of N.live)if(!g.K.smoke){n++;if(hyp(g.p.x-x,g.p.z-z)<9)n=99}
   if(n<AI.air&&!(you&&T0-youT<AI.you)&&!pals(s,x,z,8.5)){const e=d*.055,k=kit.f[Math.floor(Math.random()*kit.f.length)],q=Math.max(0,1-(KIND[k].stick?1.8:3.4)/d),X=s.x+(x-s.x)*q+R(-e,e),Z2=s.z+(z-s.z)*q+R(-e,e),v=lob(s.x,s.y+1.8,s.z,X,me?o.pos.y:o.hs?o.y:A.H(X,Z2),Z2,KIND[k].v);
    if(v){s.ndF--;s.ndT=T0+R(...AI.own);last[s.team]=T0;N.recent.push({x,z,t:T0});if(you)youT=T0;start(s,k,v,Math.atan2(x-s.x,z-s.z));return}}}s.ndT=Math.max(s.ndT,T0+.5)}
 // smoke before a rush: his squad attacks, is under fire and has open ground in front of it
 const g=s.tac,f=g&&g.foe;if(s.ndS>0&&f&&!s.hs&&g.st==='fight'&&g.job&&g.job.k!=='hold'&&T0-lastS[s.team]>AI.sideSmoke&&T0-(g.smT||-999)>AI.squadSmoke&&N.clouds.length<AI.clouds){const L=hyp(f.x-s.x,f.z-s.z);
  if(L>40&&L<170){const m=Math.min(27,L*.42),X=s.x+(f.x-s.x)/L*m,Z2=s.z+(f.z-s.z)/L*m;if(!inBase(X,Z2,8)&&!A.isWater(X,Z2)&&!A.indoors(X,Z2,1)){const v=lob(s.x,s.y+1.8,s.z,X,A.H(X,Z2),Z2,KIND[kit.s].v);
    if(v){s.ndS--;lastS[s.team]=g.smT=T0;s.ndT=T0+R(...AI.own);start(s,kit.s,v,Math.atan2(X-s.x,Z2-s.z));g.mv=-1;g.till=Math.max(g.till||0,T0+4);return}}} // the others wait until it stands
  s.ndT=Math.max(s.ndT,T0+1.5)}}
// run from a grenade: most men see it after a moment and get out, some never do
function scare(){for(const g of N.live){if(g.K.smoke||g.room||g.t<.7)continue;for(const s of A.inf){if(!s.alive||s.flee||s.ndSeen===g.id||tied(s))continue;const d=hyp(s.x-g.p.x,s.z-g.p.z);if(d>AI.flee||Math.abs(s.y-g.p.y)>5)continue;s.ndSeen=g.id;if(Math.random()>AI.see)continue;
   if(A.wallHit(s.x,s.y+1.4,s.z,g.p.x,g.p.y+.4,g.p.z)>=0)continue;s.flee={g,t:R(.2,.65)};N.stats.fled++;if(A.say)A.say(s,'panic',true)}}}
function brain(dt){const L=A.inf,n=L.length;if(!n||guest())return;if(!N.off){let k=Math.ceil(n*dt/AI.every);while(k-->0){turn=(turn+1)%n;const s=L[turn];if(s&&s.alive)think(s)}}
 left-=dt;if(left<=0){left=.12;if(N.live.length)scare();}}
// after the game has moved the men: the arm, and the running
{const u0=A.updateInf;A.updateInf=function(dt){u0.call(this,dt);for(const s of A.inf){if(!s.alive){if(s.nd&&!s.nd.sw){const a=s.nd;s.nd=null;if(a.t>.3&&a.t<.55)N.throw(a.k,{x:s.x,y:s.y+1.3,z:s.z},{x:R(-1,1),y:1,z:R(-1,1)},s)}s.flee=null;continue}
  if(s.nd&&!s.nd.sw){const a=s.nd;a.t+=dt;
   if(!a.out&&a.t>=.5){a.out=1;snd('nade_pin',{x:s.x,y:s.y+1.5,z:s.z},.7,18);N.throw(a.k,{x:s.x,y:s.y+1.8,z:s.z},a.v,s)}if(a.t>1)s.nd=null}
  if(s.flee){const f=s.flee,g=f.g;f.t-=dt;if(g.dead||f.t<-3.5){s.flee=null;continue}if(f.t>0)continue;let dx=s.x-g.p.x,dz=s.z-g.p.z,d=hyp(dx,dz)||.1;if(d>12){s.flee=null;continue}
   if(!f.dir){f.dir=[dx/d,dz/d];for(const w of[0,.7,-.7,1.4,-1.4]){const c=Math.cos(w),q=Math.sin(w),x=(dx*c-dz*q)/d,z=(dx*q+dz*c)/d;if(A.wallHit(s.x,s.y+.8,s.z,s.x+x*6,s.y+.8,s.z+z*6)<0){f.dir=[x,z];break}}}
   s.engT=0;s.cov=null;s.inCov=false;s.stance=0;s.burst=0;s.hold=.05;s.shootT=Math.max(s.shootT,.8);if(A.walk(s,s.x+f.dir[0]*6.2*dt,s.z+f.dir[1]*6.2*dt))f.dir=null;s.y=A.H(s.x,s.z)+(s.lift||0);s.yaw=f.dir?Math.atan2(f.dir[0],f.dir[1]):s.yaw;if(s.mesh){s.mesh.position.set(s.x,s.y,s.z);s.mesh.rotation.set(0,s.yaw,0)}}}}}

// ---------- how they look lying in the grass ----------
const WG={};
function world(k){let g=WG[k];if(!g){const K=KIND[k],P=[],add=(geo,x,y,z,c)=>{geo.translate(x,y,z);const q=geo.toNonIndexed(),n=q.attributes.position.count,a=new Float32Array(n*3);_c.setHex(c).multiplyScalar(1.7);for(let i=0;i<n;i++)a.set([_c.r,_c.g,_c.b],i*3);q.setAttribute('color',new T.BufferAttribute(a,3));q.deleteAttribute('uv');P.push(q)},cy=(r,h,y,c,r2)=>add(new T.CylinderGeometry(r2||r,r,h,8),0,y,0,c);
  if(K.stick){const s=K.stick;cy(.013,s*.72,-s*.2,0x8a6a42);cy(.034,s*.32,s*.3,K.body||(k==='chicom'?0x3d3f3a:0x5a6152));if(K.band)cy(.036,.025,s*.34,K.band)}
  else if(K.smoke){cy(.032,.14,0,K.body);cy(.033,.03,.05,K.band);cy(.012,.03,.085,0x8c8a80)}
  else{const c={mk2:0x4d5436,egg:0x565c4a,mills:0x3c3a33,f1:0x49523a,t97:0x35332c,m26:0x4b5337}[k];const b=new T.SphereGeometry(.036,8,6);b.scale(1,1.32,1);add(b,0,0,0,c);cy(.013,.03,.055,0x7c7a6c);if(k!=='egg'&&k!=='t97')add(new T.BoxGeometry(.012,.07,.006),.03,.03,0,0x8a8878)}
  let n=0;for(const q of P)n+=q.attributes.position.count;const B=new T.BufferGeometry();for(const a of['position','normal','color']){const f=new Float32Array(n*3);let o=0;for(const q of P){f.set(q.attributes[a].array,o);o+=q.attributes[a].array.length}B.setAttribute(a,new T.BufferAttribute(f,3))}g=WG[k]=B}
 const m=new T.Mesh(g,A.mat(0xffffff,{vc:1,nosnap:1}));m.scale.setScalar(1.45);return m} // a little larger than life, so you can see it coming

// ================= the player on foot =================
A.footKeys=(A.footKeys||[]).concat([['i_nade','Grenade: tap for a short throw, hold to throw farther',['KeyQ','']],['i_smk','Smoke grenade: tap or hold',['KeyV','']]]);
A.footKeyShort=Object.assign(A.footKeyShort||{},{i_nade:'Grenade (hold: farther)',i_smk:'Smoke (hold: farther)'});
let btn=false;
function install(){const S=A.Soldier&&A.Soldier.prototype;if(!S||S.nadeOn)return;S.nadeOn=true;
 const M=A.FOOT_FEEL,ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},busy=p=>!p.alive||p.car||p.fly||p.inTank||p.climb||p.down||p.downed||p.plant||p.roof||p.medJ;
 const fill=p=>{p.nF=F.frags;p.nS=F.smokes;p.nI=0};N.fill=fill;
 S.nadeKind=function(sm){if(this.nF===undefined)fill(this);const k=N.kit(this.team);return sm?k.s:k.f[(this.nI||0)%k.f.length]};
 // press and let go
 S.nadeDown=function(sm){if(this.bp&&this.bipod)this.bipod();if(this.nF===undefined)fill(this);if(busy(this)||this.nd||A.inSpawn(this)&&!this.rng)return this.nd||busy(this)?undefined:this.say('No grenades at the start line','bad');
  if((sm?this.nS:this.nF)<=0){this.say(sm?'No smoke left':'No grenades left','bad');if(window.SFX)SFX.click();return}
  if(!guest()){if(this.gRl)this.gRl=0;if(this.reloadT>0)this.reloadT=0}this.next=null;this.nd={k:this.nadeKind(sm),sm,t:0,held:true,hold:0,pin:0,rel:-1};this.swT=M.swap*2;hands(this)};
 S.nadeUp=function(sm){const a=this.nd;if(a&&(sm===undefined||a.sm===sm))a.held=false};
 function step(p,dt){const a=p.nd;if(!a)return;if(busy(p)&&p.alive){p.nd=null;p.swT=0;return}a.t+=dt;
  // the gun stays down (half way through a weapon change) until the grenade is gone
  if(a.rel<.34)p.swT=Math.max(p.swT,M.swap+.001);if(a.t<F.down)p.swT=Math.max(M.swap+.001,M.swap*2-a.t);
  if(!a.pin&&a.t>.46){a.pin=1;snd('nade_pin',p.eyePos(new V3()),1.2,20)}
  if(a.t>.5&&a.held&&a.rel<0)a.hold+=dt;
  if(!a.held&&a.rel<0&&a.t>.62)a.rel=0;
  if(a.rel>=0){a.rel+=dt;if(!a.out&&a.rel>=F.rel){a.out=1;let k=a.hold<.12?F.tapK:clamp(.45+a.hold/F.full*.6,0,1);p.nadeThrow(a.k,k);if(a.sm){if(!p.rng)p.nS--}else{if(!p.rng)p.nF--;p.nI++}}if(a.rel>.42){p.nd=null;p.swT=Math.min(p.swT,M.swap)}}}
 // from the hand, a little above where you look; half of your own speed goes along
 S.nadeThrow=function(k,pw){const K=KIND[k],pt=clamp(this.pitch+F.lift*D2R*Math.cos(this.pitch),-1.5,1.45),y=this.yaw,s=K.v*(.35+.65*pw),d=new V3(Math.sin(y)*Math.cos(pt),Math.sin(pt),Math.cos(y)*Math.cos(pt)),e=this.eyePos(new V3()),rt=new V3(-Math.cos(y),0,Math.sin(y));
  const p=e.clone().addScaledVector(rt,.16).addScaledVector(d,.35),w=A.wallHit(e.x,e.y,e.z,p.x,p.y,p.z);if(w>=0)p.copy(e);const v=d.multiplyScalar(s);v.x+=this.vel.x*.5;v.z+=this.vel.z*.5;this.firedT=A.time-1.5;this.kickV-=.6;return N.throw(k,p,v,this)};
 // killed with the pin out: it rolls out of the hand
 {const d0=S.die;S.die=function(){const a=this.nd,was=this.alive;d0.apply(this,arguments);if(was&&!this.alive)this.ndDied=A.time;if(was&&!this.alive&&a){if(a.pin&&!a.out&&!this.rng)N.throw(a.k,{x:this.pos.x,y:this.pos.y+1,z:this.pos.z},{x:0,y:.5,z:0},this);this.nd=null;this.swT=0}};
  const t0=S.tick;S.tick=function(dt){step(this,dt);return t0.call(this,dt)};
  const v0=S.vitals;if(v0)S.vitals=function(dt){const k=this.rsK||0;v0.call(this,dt);if(k>1.9&&this.rsK===0&&!this.rsOn&&this.alive)fill(this)}; // a restock brings grenades too
  const s0=S.swap;S.swap=function(){if(this.nd)return;return s0.apply(this,arguments)};
  const r0=S.revive;if(r0)S.revive=function(){r0.apply(this,arguments);fill(this)};
  const m0=S.drawMore;S.drawMore=function(c,W,H,cam){if(m0)m0.call(this,c,W,H,cam);mark(this,c,W,H,cam)}}
 // on screen: how hard you throw, and a grenade lying near you
 const _v=new V3();
 function mark(p,c,W,H,cam){const x=W/2,y=H/2,a=p.nd;c.save();if(a&&a.rel<0&&a.t>.5){const k=clamp(a.hold/(F.full*.92),0,1);c.lineWidth=7;c.strokeStyle='rgba(0,0,0,.5)';c.beginPath();c.arc(x,y,24,-2.6,-.54);c.stroke();c.lineWidth=4;c.strokeStyle=k>=1?'#ffb35c':'#ffe9a8';c.beginPath();c.arc(x,y,24,-2.6,-2.6+2.06*Math.max(.03,k));c.stroke()}
  for(const g of N.live){if(g.K.smoke||g.room||g.own===p&&g.t<1.1)continue;const d=g.p.distanceTo(p.pos);if(d>g.K.hurt*.95)continue;_v.copy(g.p);_v.y+=.35;_v.project(cam);const an=Math.atan2(g.p.x-p.pos.x,g.p.z-p.pos.z)-p.yaw,front=_v.z<1&&Math.abs(_v.x)<.92&&Math.abs(_v.y)<.88;let X,Y;if(front){X=(_v.x+1)/2*W;Y=(1-_v.y)/2*H-22}else{const r=Math.min(W,H)*.3;X=x-Math.sin(an)*r;Y=y-Math.cos(an)*r}
   const hot=d<g.K.kill*1.3,s=hot?1+.14*Math.sin(A.time*22):1;c.save();c.translate(X,Y);c.scale(s,s);c.fillStyle=hot?'#e23a28':'#d98a2b';c.strokeStyle='rgba(0,0,0,.75)';c.lineWidth=3;c.beginPath();c.arc(0,0,15,0,7);c.stroke();c.fill();c.fillStyle='#fff6df';c.beginPath();c.ellipse(0,2.5,5.6,7,0,0,7);c.fill();c.fillRect(-2.2,-9,4.4,4.5);c.fillRect(1,-9,6,2);if(!front){c.rotate(-an);c.beginPath();c.moveTo(0,-25);c.lineTo(-6,-17);c.lineTo(6,-17);c.closePath();c.fillStyle=hot?'#e23a28':'#d98a2b';c.stroke();c.fill()}c.restore()}c.restore()}
 S.nadeHtml=function(){if(document.body.classList.contains('touch'))return '';if(this.nF===undefined)fill(this);const n=(k,s)=>`<b class="${this.nd&&!!this.nd.sm===s?'on':''}">${KIND[k].name}</b> `,q=this.rng;return '<br>'+n(this.nadeKind(false),false)+(q?'READY':this.nF||'NONE')+'<br>'+n(this.nadeKind(true),true)+(q?'READY':this.nS||'NONE')};
 // ---------- the hands: those of the first-person guns (fprig.js). Without them the gun just goes down for a moment ----------
 function hands(p){const X=A.FPK,h=p.hands;if(!X||!X.arm||!h||!h.scene)return;const a=p.nd,skin=A.FP.skin,sk=A.era==='vn'&&p.team==='GER'?skin.VN:p.team==='GER'&&A.axis==='JPN'?skin.JPN:skin.def;let q=h.nades;if(!q){q=h.nades={g:new T.Group(),m:{}};q.R=X.arm(q.g,false,sk,p.sleeve);q.L=X.arm(q.g,true,sk,p.sleeve);h.scene.add(q.g)}
  for(const k in q.m){q.m[k].body.visible=q.m[k].ring.visible=false}let m=q.m[a.k];if(!m){m=q.m[a.k]=model(X,a.k);q.g.add(m.body,m.ring)}q.cur=m;q.g.visible=false}
 S.nadePose=function(){const h=this.hands,q=h&&h.nades,a=this.nd;if(!q)return;const X=A.FPK,on=!!a&&a.t>.1&&a.rel<.36;q.g.visible=on;if(!on)return;
  const st=x=>A.FP.fps?Math.floor(x*A.FP.fps*1.6)/(A.FP.fps*1.6):x,t=st(a.t),r=a.rel<0?-1:a.rel,m=q.cur,K=KIND[a.k];
  // right hand: up into view, back behind the ear, then through. Left hand: takes the ring and pulls it away
  const up=ease((t-.1)/.24),back=ease((t-.56)/.2),go=r<0?0:ease(r/.13),end=r<0?0:ease((r-.13)/.22),mix=X.mix,w=Math.sin(this.swayT*2.3)*.003*(r<0?1:0);
  const at=[mix(mix(.065,K.stick?.25:.205,back),.05,go)-.10*end,mix(-.42,-.072,up)+(.085*back)+(.02*go)-(.42*end)+w,mix(mix(-.36,K.stick?-.20:-.31,back),-.56,go)+.10*end];
  const f=[mix(-.34,.12,back),mix(.80,.93,back)-1.0*go,mix(-.50,.34,back)-.95*go],b=[.86,mix(.30,-.10,back)+.4*go,mix(.42,.42,back)+.3*go];
  X.putArm(q.R,X.H('mag',at,f,b),EL[0],I4);const palm=q.R.h;
  m.body.visible=!a.out;m.body.position.copy(palm.position);m.body.quaternion.copy(palm.quaternion);_v.set(...m.at).multiplyScalar(A.FP.hand).applyQuaternion(palm.quaternion);m.body.position.add(_v);m.body.quaternion.multiply(m.turn);
  m.body.updateMatrix();const pin=_p2.set(...m.pin).applyMatrix4(m.body.matrix),pl=ease((t-.44)/.17),lx=ease((t-.12)/.26),out=ease((t-.60)/.2);
  const la=[mix(-.30,pin.x,lx)-.17*pl-.10*out,mix(-.42,pin.y,lx)-.03*pl-.42*out,mix(-.30,pin.z,lx)+.05*pl];X.putArm(q.L,X.HT('pinch',la,[.74,.42,-.52],[-.45,.82,.34],true),EL[1],I4);q.L.visible=out<.98;
  m.ring.visible=out<.98;if(pl<.02){m.ring.position.copy(m.body.position);m.ring.quaternion.copy(m.body.quaternion)}else{m.ring.position.set(la[0],la[1],la[2]);m.ring.quaternion.copy(m.body.quaternion);_v.set(...m.pin).applyQuaternion(m.body.quaternion);m.ring.position.sub(_v)}};
 const EL=[new V3(.30,-.50,.14),new V3(-.26,-.52,.02)],I4=new T.Matrix4(),_p2=new V3();
 {const q0=S.render;S.render=function(rn){const h=this.hands;if(h&&h.nades)this.nadePose();const a=this.nd,hide=a&&a.t>.26&&a.rel<.3&&h&&h.g;if(hide)h.g.visible=false;try{return q0.call(this,rn)}finally{if(hide)h.g.visible=true}}}
 button()}
// clay models, along y: the top with the fuse is up. at: where it sits in the palm, pin: where the ring hangs
function model(X,k){const K=KIND[k],P=X.Part,b=new P(),r=new P(),od=[.155,.165,.075],m={turn:new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0))};let pin;
 const lever=(top,len,o)=>b.use([.16,.17,.13],1).plate([[-top-.004,.008],[-top-.004,.013],[-top+.012,o+.004],[-top+len,o+.006],[-top+len,o+.003],[-top+.014,o]],0,.0055,.0009);
 const knobs=(zs,rad,n,s)=>{for(const z of zs)for(let i=0;i<n;i++){const a=(i+.5)/n*6.283;b.ball(Math.cos(a)*rad(z),Math.sin(a)*rad(z),z,s,s,s*1.15)}};
 if(K.stick){const s=K.stick*.8,h=k==='chicom'?.10:.115,hr=k==='chicom'?.026:.033;b.use('blond',0).rod(0,0,[[s*.62,.0135],[s*.55,.0125],[s*.1,.0115],[-s*.2,.0125]],14);b.use(K.smoke&&k==='rdg'?[.42,.33,.18]:k==='chicom'?[.07,.072,.062]:[.12,.135,.10],1).rod(0,0,[[-s*.2+.004,hr*.55],[-s*.2-.004,hr],[-s*.2-h,hr],[-s*.2-h-.006,hr*.8]],20);if(K.band!==undefined&&K.smoke)b.use([.75,.73,.66],1).rod(0,0,[[-s*.2-h*.42,hr*1.02],[-s*.2-h*.55,hr*1.02]],20);b.use('grey',1).rod(0,0,[[s*.66,.0145],[s*.62,.0145]],14);pin=[0,0,s*.72];
  r.use([.70,.66,.55],4).ball(0,0,s*.72,.0065,.0065,.0065).wire([[0,0,s*.66],[.002,.003,s*.69],[0,0,s*.72]],.0011,6);m.at=[-.004,-.034,-.058-(-s*.1)]}
 else if(K.smoke){const c=new T.Color(K.body),d=new T.Color(K.band),g=q=>[q.r**1.9,q.g**1.9,q.b**1.9];b.use(g(c),1).rod(0,0,[[.055,.029],[.05,.0305],[-.052,.0305],[-.058,.028]],22);b.use(g(d),1).rod(0,0,[[-.034,.0309],[-.05,.0309]],22);b.use('grey',1).rod(0,0,[[-.056,.012],[-.078,.010]],12);lever(.082,.11,.034);pin=[-.030,.004,-.074]}
 else if(k==='egg'){b.use([.13,.145,.105],1).rod(0,0,[[.040,.008],[.034,.020],[.018,.0285],[0,.030],[-.018,.0275],[-.032,.018],[-.037,.010]],22);b.rod(0,0,[[.002,.0312],[-.002,.0312]],22);b.use([.10,.19,.36],1).rod(0,0,[[-.036,.010],[-.054,.0095],[-.058,.007]],14);pin=[0,.002,-.070];r.use('grey',1).wire([[0,0,-.056],[0,.002,-.063],[0,.002,-.070]],.0012,6).ball(0,.002,-.070,.005,.005,.005)}
 else if(k==='m26'){b.use(od,1).rod(0,0,[[.044,.012],[.038,.022],[.020,.0285],[0,.0295],[-.020,.0275],[-.034,.018]],22);b.use([.55,.45,.08],1).rod(0,0,[[-.022,.0272],[-.026,.0252]],22);b.use('grey',1).rod(0,0,[[-.034,.011],[-.056,.0095]],12);lever(.060,.086,.031);pin=[-.028,.004,-.050]}
 else{const c={mk2:od,mills:[.085,.080,.068],f1:[.115,.135,.070],t97:[.070,.066,.052]}[k],hl=k==='t97'?.034:k==='mills'?.040:.042,rr=z=>.0265*Math.sqrt(Math.max(.12,1-(z/(hl*1.12))**2));b.use(c,1).rod(0,0,[[hl,.013],[hl*.7,rr(hl*.7)],[hl*.3,rr(hl*.3)],[0,.0262],[-hl*.3,rr(hl*.3)],[-hl*.7,rr(hl*.7)],[-hl,.013]],20);knobs([.028,.0145,0,-.0145,-.028].map(z=>z*hl/.040),rr,8,.0068);
  b.use('grey',1).rod(0,0,[[-hl,.0115],[-hl-.018,.0105],[-hl-.022,.008]],12);if(k==='t97'){b.use('brass',4).rod(0,0,[[-hl-.018,.008],[-hl-.036,.0075]],12);pin=[-.026,.003,-hl-.022]}else{lever(hl+.024,hl*1.7,.032);pin=[-.028,.004,-hl-.014]}}
 if(!K.stick){m.at=[-.012,-.040,-.062];if(k!=='egg'){r.use([.36,.34,.28],1).wire([[pin[0]+.022,pin[1],pin[2]],[pin[0]+.008,pin[1],pin[2]]],.0011,6);const c=[];for(let i=0;i<10;i++){const a=i/10*6.283;c.push([pin[0]+Math.cos(a)*.0105,pin[1]+Math.sin(a)*.0105,pin[2]])}r.wire(c,.0012,6,true)}}
 m.body=b.mesh();m.ring=r.mesh();m.pin=pin;return m}
// phones: two buttons beside the others
function button(){if(document.getElementById('bNade')||!document.getElementById('tbtn'))return;const st=document.createElement('style');st.textContent='#bNade,#bSmk{display:none}body.touch.foot #bNade,body.touch.foot #bSmk{display:block;width:60px;height:60px;font-size:13px;line-height:1.05;padding:0}#bNade{right:116px;bottom:14px;background:rgba(74,84,48,.72)}#bSmk{right:196px;bottom:166px;background:rgba(96,96,90,.72)}#bNade.no,#bSmk.no{opacity:.4}';document.head.appendChild(st);
 for(const [i,t,sm]of[['bNade','FRAG',false],['bSmk','SMOKE',true]]){const b=document.createElement('button');b.className='tb';b.id=i;b.textContent=t;const p=()=>A.player&&A.player.foot&&A.player.nadeDown?A.player:null;b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();const q=p();if(q)q.nadeDown(sm)},{passive:false});for(const v of['touchend','touchcancel'])b.addEventListener(v,e=>{e.preventDefault();const q=p();if(q)q.nadeUp(sm)},{passive:false});document.getElementById('tbtn').appendChild(b)}
 setInterval(()=>{const q=A.player;if(!q||!q.foot||!q.nadeDown)return;if(q.nF===undefined)N.fill(q);const f=(i,n,t)=>{const b=document.getElementById(i),s=q.rng?t:t+' '+n;if(b.textContent!==s)b.textContent=s;b.classList.toggle('no',!q.rng&&n<=0)};f('bNade',q.nF,'FRAG');f('bSmk',q.nS,'SMOKE')},250)}
// ui.js asks this on every key press on foot; letting go is watched here
A.footAct=function(c,e,bound,p){if(!p.nadeDown||p.fly)return false;let on=false;for(const [a,sm]of[['i_nade',false],['i_smk',true]])if(bound(a,c)){on=true;if(!(e&&e.repeat)){p.nadeDown(sm);if(p.nd)p.nd.code=c}}return on};
if(!A.HEADLESS&&typeof addEventListener==='function'){const up=c=>{const p=A.player;if(c==='ShiftRight')c='ShiftLeft';if(p&&p.nd&&(p.nd.code===c||c===null))p.nadeUp()};addEventListener('keyup',e=>up(e.code),true);addEventListener('mouseup',e=>up('Mouse'+e.button),true);addEventListener('blur',()=>up(null))}
if(A.loadFoot){const l0=A.loadFoot;A.loadFoot=function(){const r=l0.apply(this,arguments);return r&&r.then?r.then(v=>{install();return v}):(install(),r)}}
install();N.install=install;
})(window.AH);
