// Machine guns that are really manned, and bunkers that blow up (Kevin, 12-29 16:35Z). Loaded after dday.js.
// The concrete bunkers of Omaha, Utah and other maps and the pillboxes of Iwo Jima become hollow: a slit, a door at the back, a machine gun on its mount
// and a soldier with both hands on it. Shells, rockets and satchels destroy them, a burst through the slit does it at once, and a destroyed one stays silent
// for the rest of the match. The sandbag nests of Omaha (dday.js) work the same way. Only damage travels to friends, so everybody sees the same bunkers. Numbers in C.
(function(A){'use strict';
const T=window.THREE,{sin,cos,abs,min,max,hypot:hyp,PI,exp,atan2}=Math,cl=(v,a,b)=>v<a?a:v>b?b:v,R=(a,b)=>a+Math.random()*(b-a),ang=a=>atan2(sin(a),cos(a));
const C=A.BUNK={share:.35,least:4,leastDday:10, // most guns manned at once: this share of the defenders, but at least so many
 reach:330, // a gun is manned while an enemy is this close
 man:7,walk:4.2, // seconds until the next gunner sets off; how fast he goes, m/s
 arc:.82, // how far the gun swings to each side, radians
 bite:{shell:.26,big:.4,rocket:.34,ap:.04}, // share of a bunker one hit takes: tank HE, 105 mm and up, bazooka, solid shot
 nestHp:700,blast:5.5, // metres round a bunker that goes up in which nobody lives
 tank:{range:240,first:[5,14],again:[7,15]}, // computer tanks shell a firing bunker from this far, seconds between shells
 sap:{near:9,rate:.07,fuse:4.5}}; // attackers beside a bunker: chance a second that one of them lays a charge, seconds it burns
const guest=()=>!!(A.NET&&A.NET.mode==='guest'),other=t=>t==='US'?'GER':'US',GY=1.40,GN=1.05; // height of the gun above the floor: bunker, sandbag nest
let L=[],V=null,time=0,tick=0,scan=0,deb=[],fires=[];A.bunkers=()=>L;
const h1=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
const wx=(o,x,z)=>o.x+x*o.c+z*o.s,wz=(o,x,z)=>o.z-x*o.s+z*o.c;
// ---------- the hollow bunker ----------
const CON=[0x8d8a82,0x86837b,0x94918a],DARK=0x37352f,IN=0x4b4841;
function slab(b,w,h,d,c,x,y,z,rx,ry,rz){b.add(A._w.bgeo(),c,x,y,z,rx||0,ry||0,rz||0,w,h,d)}
function hollow(o,jp){const W=o.hx*2,D=o.hz*2,t=.8,f=.9,sw=W>9?2.2:W>7?1.9:1.6;let F=-99,lo=99;for(const a of[-1,-.5,0,.5,1])for(const b of[-1,-.5,0,.5,1]){const h=A.H(wx(o,a*o.hx,b*o.hz),wz(o,a*o.hx,b*o.hz));lo=min(lo,h);if(abs(a)<1&&abs(b)<1)F=max(F,h)}F+=.06;
 const B=min(-.6,lo-F-.7),top=2.95,S=[],door=W*.5-t-1.35, // everything below in metres from the floor
 part=(x,z,w,d,y0,y1,c)=>{S.push([x,z,w,d,y0,y1,c]);const k=A.addSolid({x:wx(o,x,z),z:wz(o,x,z),y:F+(y0+y1)/2,hx:w/2,hy:(y1-y0)/2,hz:d/2,yaw:o.yaw,kind:'bunker',hp:o.hp,max:o.max});k.fwd=o;k.part=1;return k};
 const zf=D/2-f/2,P=[part(0,zf,W,f,B,1.03,0),part(0,zf,W,f,1.8,2.2,1)];
 for(const s of[-1,1]){P.push(part(s*(W/2+sw)/2,zf,W/2-sw,f,1.03,1.8,0));P.push(part(s*(W/2-t/2),-f/2,t,D-f,B,2.2,2))}
 P.push(part(-(W/2-t+.0)/2+door/2-t/4,-D/2+t/2,W/2-t+door+t/2,t,B,2.2,0)); // the back wall, a gap for the door on one side
 P.push(part(0,-f/2,W-t*2,D-f,B,0,3));
 o.y=F+(2.2+top)/2;o.hy=(top-2.2)/2;o.bk={F,B,W,D,sw,t,f,P,top,hx:o.hx,hz:o.hz};o.hp=o.max;
 if(!A.HEADLESS&&o.geo){const b=new A.GB(),sd=o.x*3.1+o.z*1.7;o.m4=new T.Matrix4().compose(new T.Vector3(o.x,F,o.z),new T.Quaternion().setFromEuler(new T.Euler(0,o.yaw,0)),new T.Vector3(1,1,1));
  for(const[x,z,w,d,y0,y1,c]of S)slab(b,w,y1-y0,d,c===3?IN:CON[c],x,(y0+y1)/2,z);
  slab(b,W*1.08,top-2.2,D*1.08,0x7f7d77,0,(2.2+top)/2,0);slab(b,W-t*2,.04,D-f-t,DARK,0,2.18,0);
  for(const s of[-1,1])slab(b,.05,2.2,D-f-t,DARK,s*(W/2-t-.03),1.1,-.05);slab(b,W-t*2,1.0,.05,DARK,0,.52,D/2-f-.03);slab(b,W-t*2-1.4,2.2,.05,DARK,-.7,1.1,-D/2+t+.03);
  for(let y=.55;y<2.9;y+=.62)if(y<1||y>2.2)slab(b,W*1.004,.035,D*1.004,0x6f6c65,0,y,0); // the marks of the planks it was cast in
  slab(b,sw*2+.5,.16,.5,0x77746d,0,1.92,D/2+.18);slab(b,sw*2,.1,f+.25,0x6b6861,0,1.0,D/2-f/2);
  for(let i=0;i<7;i++)slab(b,.62,.24,.36,[0x8f7c55,0x84724e,0x978560][i%3],-sw+(i+.5)*sw*2/7+(h1(sd,i)-.5)*.1,1.0+h1(i,sd)*.02-.02,D/2+.02,0,(h1(sd,i+9)-.5)*.3,0);
  slab(b,.8,.55,.5,0x4d5037,-W*.5+t+.6,.3,-.2);slab(b,.36,.26,.5,0x43452f,W*.18,.13,D/2-f-1.1,0,.4,0);slab(b,.36,.26,.5,0x43452f,W*.18+.05,.39,D/2-f-1.12,0,.3,0); // crates and belts beside the gun
  for(let i=0;i<9;i++){const w=.7+h1(i,sd)*1.3;slab(b,w,.14,w*.8,jp?0x4b4a2f:0x5f6a3e,(h1(sd,i+20)-.5)*W*.95,top+.05,(h1(sd,i+40)-.5)*D*.95,0,h1(i,sd+3)*3,0)} // turf on the roof
  const E=jp?0x3c3935:0x6c6a48;for(const s of[-1,1]){b.wedge(1.9,1.7,D*.95,E,s*(W/2+.6),B<-1?-.6:-.35,-.2,0,s>0?0:PI,0);slab(b,1.8,1.5,D*.9,E,s*(W/2+.35),-.15,-.2,0,0,-s*.75)}
  o.geo=b.mesh().geometry;o.wv=null;A._w.dirty(o)}
 return{kind:'bunker',o,x:o.x+o.s*(o.hz-f),z:o.z+o.c*(o.hz-f),y:F,yaw0:o.yaw,g:GY,sit:0,team:'GER',door:[wx(o,door+.65,-o.hz-1.6),wz(o,door+.65,-o.hz-1.6)],in1:[wx(o,door+.65,-o.hz+1.4),wz(o,door+.65,-o.hz+1.4)],from:[wx(o,door+.65,-o.hz-12),wz(o,door+.65,-o.hz-12)],man:null,t:0,ca:0}}
{const b0=A.buildMap;A.buildMap=function(){const M=b0.apply(this,arguments);L=[];V=null;deb=[];fires=[];time=tick=scan=0;if(A.tropical||A.desert||A.range)return M;const jp=A.axis==='JPN'||!!A.iwo;
 for(const o of A.solids.slice())if(o.kind==='bunker'&&(o.hp===4200&&o.hx===4||(o.hp===3200||o.hp===4600)&&jp))L.push(hollow(o,jp));
 if(A.dday&&A.ddState)for(const n of A.ddState().nests){const S=[];A.solidsNear(n.x,n.z,4,S);const q=S.filter(o=>o.kind==='bunker'&&o.max===700&&hyp(o.x-n.x,o.z-n.z)<3);if(!q.length)continue;let o=q[0];for(const k of q)if(k.hx>o.hx)o=k;for(const k of q)if(k!==o)k.fwd=o;o.hp=o.max=C.nestHp;o.nestP=q;
   const e={kind:'nest',o,x:n.x,z:n.z-1.22,y:A.H(n.x,n.z),yaw0:PI,g:GN,sit:1,team:'GER',from:[n.x,n.z+11],man:null,t:0,ca:0};o.bkL=e;L.push(e)}
 for(const e of L){e.o.bkL=e;e.jp=jp;let n=0,Y=e.y+e.g;for(const a of[-.6,-.3,0,.3,.6]){let up=-9;for(let d=5;d<130;d+=5){const h=A.H(e.x+sin(e.yaw0+a)*d,e.z+cos(e.yaw0+a)*d);if((h+1.2-Y)/d>=up)n++;up=max(up,(h-Y)/d)}}e.blind=n<25} // dug in so low that he sees next to nothing: manned last
 if(L.length&&!A.HEADLESS)guns(jp);if(A.flushTiles&&!A.HEADLESS)A.flushTiles();return M}}
// ---------- the guns: one drawing for all barrels, one for all mounts. Metres, muzzle to +z, the pivot at 0 ----------
const M4=new T.Matrix4(),QT=new T.Quaternion(),EU=new T.Euler(0,0,0,'YXZ'),_p=new T.Vector3(),_s=new T.Vector3(1,1,1);
function guns(jp){const S=0x2a2b2a,S2=0x1f201f,WD=0x4c3320,g=new A.GB(),m=new A.GB(),n=new A.GB();
 if(jp){ // Type 92: ribbed barrel, round flash hider, two grips
  g.cyl(.026,.62,10,S,0,.02,.52,PI/2,0,0);for(let i=0;i<9;i++)g.cyl(.047,.018,10,S2,0,.02,.18+i*.042,PI/2,0,0);g.cyl(.04,.09,10,S2,0,.02,.86,PI/2,0,0,.028);g.box(.12,.16,.5,S,0,0,-.12);g.box(.16,.05,.2,S2,0,.10,-.05);g.box(.34,.02,.10,0x9a7f3c,.12,.045,.02);
  for(const s of[-1,1]){g.box(.10,.03,.04,S,s*.09,.05,-.40);g.cyl(.018,.13,8,WD,s*.13,0,-.42)}g.box(.03,.05,.03,S2,0,.13,-.18)}
 else{ // MG 42: slotted square jacket, flared muzzle, stamped receiver, wooden butt, belt from the left
  g.box(.062,.075,.56,S,0,.02,.42);for(let i=0;i<7;i++)for(const s of[-1,1])g.box(.004,.03,.05,0x080808,s*.033,.022,.20+i*.073);g.cyl(.018,.12,8,S2,0,.02,.74,PI/2,0,0);g.cyl(.036,.08,10,S2,0,.02,.82,PI/2,0,0,.022);
  g.box(.075,.10,.52,S,0,.01,-.11);g.box(.09,.025,.24,S2,0,.07,-.02);g.box(.05,.05,.12,S2,0,0,-.41);g.box(.05,.13,.20,WD,0,-.015,-.54);g.box(.04,.13,.05,WD,0,-.10,-.27,.3,0,0);g.box(.012,.05,.012,S2,0,.11,.62);g.box(.03,.03,.02,S2,0,.09,-.14);
  for(let i=0;i<9;i++)g.box(.075,.008,.014,0xa08338,.06+Math.min(i,4)*.022,.03-Math.max(0,i-3)*.022,-.03,0,0,-.2-i*.14);g.box(.15,.13,.10,0x4d5037,.17,-.14,-.03)}
 const legs=(b,h,z)=>{const D=0x33352d,leg=(x,z1)=>{const l=hyp(x,h,z1);EU.set(0,0,0);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x/l,-h/l,z1/l)),e=new T.Euler().setFromQuaternion(q);b.cyl(.026,l,8,D,x/2,-.06-h/2+.03,z1/2+z,e.x,e.y,e.z);b.box(.09,.03,.12,D,x,-h-.03,z1+z)};leg(0,.5);leg(-.42,-.42);leg(.42,-.42);b.box(.11,.06,.44,D,0,-.09,-.06);b.box(.05,.09,.05,D,0,-.05,.05);b.cyl(.05,.10,10,D,0,-.11,0)};
 legs(m,GY-.08,0);legs(n,GN-.08,0);const mk=(b,k)=>{const im=new T.InstancedMesh(b.mesh().geometry,A.mat(0xffffff,{vc:1}),k);im.frustumCulled=false;if(A.shadows)im.castShadow=true;A.scene.add(im);return im};
 V={gun:mk(g,L.length),mount:mk(m,L.length),low:mk(n,L.length)};const db=new A.GB();slab(db,1,1,1,0x86837b,0,0,0);V.deb=mk(db,36);V.deb.count=0;draw(true)}
function draw(all){if(!V)return;let a=0,b=0;for(let i=0;i<L.length;i++){const e=L[i],s=e.man,m=s&&s.alive&&e.in&&s.mv;e.yaw=m?m.yaw:e.yaw===undefined?e.yaw0:e.yaw;e.pit=m?cl(m.ap||0,-.3,.3):.02;const gone=e.dead&&e.kind==='bunker';
  _s.setScalar(gone?0:1);_p.set(e.x,e.y+e.g,e.z);if(e.dead&&!gone){_p.y=e.y+.22;EU.set(.25,e.yaw+.7,1.25)}else{const k=m?m.kick*.028:0;_p.x-=sin(e.yaw)*k;_p.z-=cos(e.yaw)*k;EU.set(e.pit,e.yaw,0)}
  V.gun.setMatrixAt(i,M4.compose(_p,QT.setFromEuler(EU),_s));
  if(all){EU.set(e.dead&&!gone?1.3:0,e.yaw0,0);_p.set(e.x,e.y+(e.dead&&!gone?.3:e.g),e.z);M4.compose(_p,QT.setFromEuler(EU),_s);if(e.sit)V.low.setMatrixAt(b++,M4);else V.mount.setMatrixAt(a++,M4)}}
 V.gun.instanceMatrix.needsUpdate=true;if(all){V.mount.count=a;V.low.count=b;V.mount.instanceMatrix.needsUpdate=V.low.instanceMatrix.needsUpdate=true}}
// ---------- the man behind it (numbers: see "key poses" in gait.js; both hands sit on the gun, his own rifle is put away) ----------
const K=1.1,BACK=[.74,.80],SIDE=.13, // how far behind the pivot he stands, and to the left of it, so the butt is at his right shoulder
 POSE=[ // standing at the slit, kneeling behind the sandbags
 [0,.735,-.02, .10,-.22,0, .30,-.26,0, .02,.02,.06, -.17,.09,-.30,.12,-.5,-.35,0,1, .17,.09,.22,0,.12,.2,0,1, 0,-70,0, 0,0,0, 0,0,0,0, -.8,-.8,-.2, .8,-.8,-.1, 0,0,0,0],
 [0,.455,-.04, .10,-.25,0, .24,-.30,0, .04,.02,.06, -.16,.15,-.34,1.05,-.15,-.3,-.2,1, .17,.09,.30,0,.12,.3,.5,1, 0,-70,0, 0,0,0, 0,0,0,0, -.8,-.8,-.2, .8,-.8,-.1, 0,0,0,0]].map(a=>Float32Array.from(a));
const HAND={de:[[0,-.10,-.29],[.035,-.05,-.50]],jp:[[-.13,0,-.42],[.13,0,-.42]]};
A.gunPose=function(p,s,m){const e=s.gp;if(!e||!e.in||e.dead)return;p.set(POSE[e.sit]);const H=e.jp?HAND.jp:HAND.de,q=cl(m.ap||0,-.3,.3),y=e.g/K,z=BACK[e.sit]/K,x=e.jp?0:-SIDE/K,c=cos(q),n=sin(q),k=m.kick*.025;
 for(let i=0;i<2;i++){const h=H[i],o=i?35:45;p[o]=x+h[0]/K;p[o+1]=y+(h[1]*c-h[2]*n)/K;p[o+2]=z+(h[1]*n+h[2]*c)/K-k}
 p[6]+=q*.5;p[9]+=q*.4;p[29]=-70};
{const G=A.gait;if(G){const f=G.muzzle;G.muzzle=function(s){const e=s.gp;if(!e||!e.in||!s.alive)return f.apply(this,arguments);const y=s.mv?s.mv.yaw:s.yaw,q=s.mv?s.mv.ap:0;return[e.x+sin(y)*cos(q)*.95,e.y+e.g-sin(q)*.95,e.z+cos(y)*cos(q)*.95]}}}
function stand(e,s){const y=s.mv?s.mv.yaw:s.yaw,b=BACK[e.sit],d=e.jp?0:SIDE;s.x=e.x-sin(y)*b+cos(y)*d;s.z=e.z-cos(y)*b-sin(y)*d;const h=A.H(s.x,s.z);s.lift=e.kind==='bunker'?e.y-h:0;s.y=h+s.lift;if(s.mv){s.mv.x=s.x;s.mv.z=s.z}if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}
function leave(e){const s=e.man;if(s){s.gp=null;if(s.alive){s.nest=0;s.lift=0;s.goal=null;s.hold=0}}e.man=null;e.in=false}
// he sees and shoots from the muzzle, and only as far round as the gun swings
{const f=A.seesMan;A.seesMan=function(s,o,k){const e=s.gp;if(!e||!e.in)return f.apply(this,arguments);const x=o.foot?o.pos.x:o.x,z=o.foot?o.pos.z:o.z,a=atan2(x-e.x,z-e.z);if(abs(ang(a-e.yaw0))>C.arc)return false;return f.call(this,{x:e.x+sin(a)*1.15,z:e.z+cos(a)*1.15,y:e.y+e.g-1.45,engT:0,team:s.team},o,k)}}
const lost=e=>{let b=null,bd=170;for(const p of A.M.points){const d=hyp(p.x-e.x,p.z-e.z);if(d<bd){bd=d;b=p}}return A.dday?A.M.points[1].owner==='US':!!b&&b.owner===other(e.team)}; // the ground round it is taken: nobody comes back
function post(dt){const first=time<1;
 if((tick-=dt)<=0){tick=.7;const F={US:[],GER:[]};for(const s of A.inf)if(s.alive&&!s.dd)F[s.team].push(s.x,s.z);for(const t of A.tanks)if(t.alive)F[t.team].push(t.pos.x,t.pos.z);if(A.player&&A.player.foot&&A.player.alive)F[A.player.team].push(A.player.pos.x,A.player.pos.z);
  let n=0;const W=[];for(const e of L){const E=F[other(e.team)];let d=1e9;for(let i=0;i<E.length;i+=2)d=min(d,hyp(E[i]-e.x,E[i+1]-e.z));e.near=d;if(e.man)n++;else if(!e.dead&&(first||d<C.reach)&&d>(e.kind==='nest'?40:16)&&!lost(e))W.push(e)}
  const cap=max(A.dday?C.leastDday:C.least,Math.round(A.infCap/2*C.share));W.sort((a,b)=>(a.blind?1e4:0)-(b.blind?1e4:0)+a.near-b.near);for(const e of W){if(n>=cap)break;if(e.t>0)continue;send(e,first);n++}}
 for(const e of L){if(!e.man)e.t-=dt;const s=e.man;if(!s)continue;
  if(!s.alive||A.inf.indexOf(s)<0||s.sq){if(s.alive)leave(e);e.man=null;e.in=false;e.t=C.man*R(.7,1.5);continue}
  if(e.dead){leave(e);continue}
  s.goal=[s.x,s.z];s.wp=s.cov=null;s.advT=0;s.hold=max(s.hold||0,.5);s.snp=null;s.mg=true;s.rideT=1e9;
  if(!e.in){s.engT=0;s.burst=0;s.stance=0;const P=e.kind==='bunker'?[e.door,e.in1,null]:[null],q=P[e.leg]||[e.x-sin(e.yaw0)*BACK[e.sit]+cos(e.yaw0)*SIDE,e.z-cos(e.yaw0)*BACK[e.sit]-sin(e.yaw0)*SIDE],dx=q[0]-s.x,dz=q[1]-s.z,d=hyp(dx,dz),v=C.walk*dt;
   if(d<=v+.05){s.x=q[0];s.z=q[1];if(++e.leg>=P.length){e.in=true;s.yaw=e.yaw0;s.engT=.6;s.shootT=min(s.shootT,.8)}}else{s.x+=dx/d*v;s.z+=dz/d*v;s.yaw=atan2(dx,dz)}
   const h=A.H(s.x,s.z);s.lift=e.kind==='bunker'&&e.leg>0?(e.y-h)*(e.leg>1?1:cl(1-hyp(s.x-e.in1[0],s.z-e.in1[1])/2.4,0,1)):0;s.y=h+s.lift;if(s.mesh)s.mesh.position.set(s.x,s.y,s.z);continue}
  s.engT=max(s.engT,.6);s.stance=e.sit;s.inCov=false;if(!s.ft||!s.ft.alive)s.yaw=e.yaw0+sin(time*.37+e.x)*.45; // sweeps the ground while he looks for someone
  const a=ang(s.yaw-e.yaw0);if(abs(a)>C.arc){s.yaw=e.yaw0+C.arc*Math.sign(a);s.burst=0}stand(e,s)}}
function send(e,first){const s=A.spawnInf(e.team,0);if(!s)return;e.man=s;s.gp=e;s.nest=1;s.mg=true;s.grp=null;s.snp=null;s.ride=null;s.rideT=1e9;s.yaw=e.yaw0;e.leg=0;e.in=false;if(first){e.in=true;s.mv=null;stand(e,s);s.engT=.6}else{s.x=e.from[0]+R(-1,1);s.z=e.from[1]+R(-1,1);s.y=A.H(s.x,s.z);if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}}
// a friend's game only gets the soldiers' places: whoever stands behind a gun is its gunner
function find(dt){if((scan-=dt)<=0){scan=.3;for(const e of L){if(e.man&&A.inf.indexOf(e.man)<0)e.man=null;if(e.man||e.dead)continue;const X=e.x-sin(e.yaw0)*BACK[e.sit],Z=e.z-cos(e.yaw0)*BACK[e.sit];for(const s of A.inf)if(s.alive&&!s.gp&&s.team===e.team&&abs(s.x-X)<.75&&abs(s.z-Z)<.75){e.man=s;s.gp=e;e.in=true;break}}}
 for(const e of L){const s=e.man;if(!s)continue;if(!s.alive||e.dead||hyp(s.x-e.x,s.z-e.z)>1.8){s.gp=null;s.lift=0;e.man=null;e.in=false}else stand(e,s)}}
// ---------- damage ----------
let hit={o:null,x:0,y:0,z:0,k:0};
{const f=A.damageSolid;A.damageSolid=function(o,dmg,x,y,z,he){if(!o.alive)return;const w=o.fwd||o,e=w.bkL;if(!e||!w.alive)return f.apply(this,arguments);
 // one burst reaches several walls at once: only its strongest bite counts
 let k;if(dmg>=1e5)k=99;else if(e.kind==='nest')k=dmg/w.max;else{const b=w.bk,c=C.bite,lx=(x-w.x)*w.c-(z-w.z)*w.s,lz=(x-w.x)*w.s+(z-w.z)*w.c,inside=he&&abs(lx)<b.W/2-b.t+.15&&abs(lz)<b.D/2-b.f+.25&&y>b.F-.3&&y<b.F+2.3;
  k=inside?9:!he?c.ap*dmg/172:dmg>670&&dmg<674?c.rocket:dmg>=1500?c.big:c.shell*dmg/1104;k*=4200/w.max;if(b.W>9)k*=1.0}
 if(hit.o===w&&abs(hit.x-x)<.02&&abs(hit.y-y)<.02&&abs(hit.z-z)<.02&&A.time-hit.t<.2){const d=k-hit.k;if(d<=0)return;hit.k=k;k=d}else hit={o:w,x,y,z,k,t:A.time};
 const was=w.hp/w.max;w.hp-=k*w.max;if(w.hp<=0){if(dmg>=1e5)blow(e,x,y,z);else if(guest())w.hp=1;else A.damageSolid(w,1e5,x,y,z,true);return} // the last blow goes out as an order of its own, so a friend never keeps a bunker the host has lost
 if(e.kind==='nest'){A.burst('puff',x,y,z);return}
 if(!A.HEADLESS){const dx=x-w.x,dz=z-w.z,l=hyp(dx,dz)||1;for(let i=0;i<(k>.1?9:2);i++)A.fx('stone',x,y,z,dx/l*R(1,6)+R(-2,2),R(1,6),dz/l*R(1,6)+R(-2,2),2.4,R(.2,.6),0,14);A.fx('dust',x,y,z,dx/l,.6,dz/l,2.6,1.2,1.2);if(k>.1)scar(w,x,y,z,was)}}}
// a shell bite in the concrete, dark with bent bars
function scar(o,x,y,z,sd){if((o.scars=(o.scars||0)+1)>5||!o.geo)return;if(A.holeVerts&&!A.debrisOff){const H=A.holeVerts(Object.assign({},o,{hx:o.bk.W/2,hz:o.bk.D/2}),x,Math.min(Math.max(y,o.bk.F+.4),o.bk.F+2.5),z,.75,0x8a867b,false);if(H){o.geo=A._w.vertsGeo(A._w.geoVerts(o.geo).concat(H));o.wv=null;A._w.dirty(o)}return}const b=new A.GB(),q=o.bk,lx=(x-o.x)*o.c-(z-o.z)*o.s,lz=(x-o.x)*o.s+(z-o.z)*o.c,side=q.W/2-abs(lx)<q.D/2-abs(lz),v=cl(y-q.F,.2,2.7),n=o.scars*7+o.x;
 for(let i=0;i<8;i++){const a=i*.785,r=i?R0(n,i)*.35+.35:0,w=i?.35+R0(n,i+9)*.45:1.1,u=cos(a)*r,j=sin(a)*r,c=i%3?0x5d5a53:0x2b2926,t=.06+i*.012;if(side)slab(b,t,w*.8,w,c,Math.sign(lx)*(q.W/2+.01),v+j,lz+u,R0(n,i+3)*3,0,0);else slab(b,w,w*.8,t,c,lx+u,v+j,Math.sign(lz)*(q.D/2+.01),0,0,R0(n,i+3)*3)}
 o.geo=A._w.vertsGeo(A._w.geoVerts(o.geo).concat(A._w.geoVerts(b.mesh().geometry)));o.wv=null;A._w.dirty(o)}
const R0=(a,b)=>h1(a*1.37+b,b*2.11);
// who fired: the shell or rocket that burst just here, for the message
function byWhom(x,y,z){let b=null,d=22;for(const s of A.shells||[]){if(s.type==='MG'||!s.owner||s.alive)continue;const q=hyp(s.p.x-x,s.p.y-y,s.p.z-z);if(q<d){d=q;b=s.owner}}const p=A.player;if(!b&&p&&p.foot&&p.alive&&(p.rockets||[]).some(r=>r&&r.p&&hyp(r.p.x-x,r.p.z-z)<14))b=p;return b}
let sapper=null;
function blow(e,x,y,z,quiet){const o=e.o;if(!o.alive)return;const by=sapper||(quiet?null:byWhom(x,y,z)),bk=e.kind==='bunker',cx=bk?o.x:e.x,cz=bk?o.z:e.z,cy=e.y;o.alive=false;o.hp=0;e.dead=true;for(const k of bk?o.bk.P:o.nestP)k.alive=false;
 const s=e.man;if(!guest()&&!quiet){const own=by||null;for(const q of A.inf)if(q.alive&&(q===s&&e.in||hyp(q.x-cx,q.z-cz)<(bk?C.blast:2.6))&&!q.dd){A.killInf(q,own,'HE');if(A.wound)A.wound(q,'HE',{x:cx,y:cy+.6,z:cz},null,q===s?.15:.6)}if(A.footBlast)A.footBlast(new T.Vector3(cx,cy+1,cz),bk?C.blast-1:2.5,own&&own.pos?own:{team:other(A.player.team),pos:new T.Vector3(cx,cy,cz)},0,0)}
 if(s){e.man=null;e.in=false}
 if(bk){const h=A.addSolid({x:o.x,z:o.z,y:e.y+.2,hx:o.hx*.86,hy:.85,hz:o.hz*.86,yaw:o.yaw,kind:'rubble',hp:1,max:1});h.rubble=true;o.heap=h}
 if(A.HEADLESS)return;ruin(e);draw(true);if(quiet)return;
 A.burst('he',cx,cy+1,cz,bk?2.4:1.1);if(window.SFX){SFX.heBurst({x:cx,y:cy+1,z:cz},bk?3:1.2);if(bk)SFX.crumble(o)}const c=A.camPos,d=c?hyp(c.x-cx,c.z-cz):200;A.shake=max(A.shake||0,(bk?1.1:.5)*max(0,1-d/170));
 if(bk){if(A.onCollapse)A.onCollapse(o);const fx=o.s,fz=o.c;for(let i=0;i<16;i++)A.fx('fire',cx+fx*o.hz,cy+1.4,cz+fz*o.hz,fx*R(6,17)+R(-3,3),R(0,5),fz*R(6,17)+R(-3,3),R(.3,.7),R(.8,1.7),2.2); // a tongue of fire out of the slit
  for(let i=0;i<14;i++)A.fx(i%2?'dark':'dust',cx+R(-3,3),cy+R(1,3),cz+R(-3,3),R(-3,3),R(2,6),R(-3,3),R(3.5,6),R(1.4,2.4),1.4);
  for(let i=0;i<11&&deb.length<36;i++){const a=R(0,6.28),v=R(3,11),q=R(.35,1.25);deb.push({x:cx+cos(a)*2,y:cy+2.4,z:cz+sin(a)*2,vx:cos(a)*v,vy:R(7,16),vz:sin(a)*v,a:R(0,6),b:R(0,6),wa:R(-6,6),wb:R(-6,6),s:[q,q*R(.4,.8),q*R(.6,1.3)],t:0})}
  fires.push({x:cx,y:cy+1,z:cz,t:0,n:0,pop:R(.5,1.1)});if(fires.length>5)fires.shift()}
 if(by&&by===A.player&&A.flash)A.flash(bk?'BUNKER DESTROYED':'MACHINE GUN NEST DESTROYED','good')}
// what is left: torn walls, the roof broken in two and sunk between them, bars, soot. Made from its place on the map, so it is the same for everybody
function ruin(e){const o=e.o,n=o.x*1.3+o.z*.7,b=new A.GB(),bar=0x4a382c;
 if(e.kind==='nest'){for(const k of o.nestP){k.rubble=true;k.kind='wall';const g=new A.GB();for(let i=0;i<9;i++)slab(g,.5+R0(n,i)*.2,.2,.42,[0x6f6043,0x5f523a,0x7a6b4b][i%3],(R0(n+k.hx,i+5)-.5)*k.hx*2.6,-k.hy+.1+R0(i,n)*.22,(R0(n,i+15)-.5)*2.2,R0(n,i)*.6,R0(i,n+4)*3,R0(n+2,i)*.6);k.geo=g.mesh().geometry;k.wv=null;A._w.dirty(k)}return}
 const q=o.bk,W=q.W,D=q.D,B=q.B,col=i=>[0x6f6c65,0x5e5b54,0x7a776f,0x46433d][i%4],stub=(x,z,w,d,h,i)=>{const m=max(2,Math.round(max(w,d)/1.1)),al=w>d;for(let k=0;k<m;k++){const hh=h*(.45+R0(n+i,k)*.75),u=(k+.5)/m-.5;slab(b,al?w/m*1.02:w,hh-B,al?d:d/m*1.02,col(k+i),x+(al?u*w:0),(hh+B)/2,z+(al?0:u*d));if(k%2)b.cyl(.02,.8,5,bar,x+(al?u*w:0),hh+.3,z+(al?0:u*d),R0(k,n)*1.2-.6,0,R0(n,k+3)*1.2-.6)}};
 stub(0,D/2-.45,W,.9,1.0,1);stub(-W/2+.4,-.45,.8,D-.9,1.5,5);stub(W/2-.4,-.45,.8,D-.9,1.2,9);stub(-.7,-D/2+.4,W-1.4,.8,1.6,13);
 slab(b,W*.55,.62,D*.98,0x66635c,-W*.24,.95,.1,.05,.06,-.42);slab(b,W*.5,.62,D*.9,0x5c5952,W*.27,.85,-.2,-.09,-.08,.5);slab(b,W*.9,.3,D*.85,0x2c2a26,0,.12,0);
 for(let i=0;i<26;i++){const a=R0(n,i)*6.283,r=(.35+R0(i,n)*.95),s=.3+R0(n+1,i)*.75,X=cos(a)*r*W*.62,Z=sin(a)*r*D*.66,g=A.H(wx(o,X,Z),wz(o,X,Z))-e.y;slab(b,s,s*.6,s*.85,col(i),X,max(g,abs(X)<W/2&&abs(Z)<D/2?.35:g)+s*.18,Z,R0(i,n+2)*2,R0(i,n+5)*3,R0(n+6,i)*2)}
 for(let i=0;i<9;i++)b.cyl(.022,1.5,5,bar,(R0(n,i+50)-.5)*W*.8,1.5,(R0(n,i+60)-.5)*D*.8,R0(i,n)*2-1,0,R0(i,n+1)*2-1);
 o.geo=b.mesh().geometry;o.wv=null;o.rubble=true;o.kind='wall';A._w.dirty(o)}
// ---------- attackers: tanks shell the slit, men lay charges ----------
let ch=[];
function charges(dt){const S=C.sap;for(const e of L){if(e.dead||e.kind!=='bunker'||e.ch||e.near>40)continue;let b=null,bd=S.near;for(const s of A.inf)if(s.alive&&s.team!==e.team&&!s.dd&&!s.ride&&!s.sq&&!s.entry&&!s.pc&&!s.snp){const d=hyp(s.x-e.o.x,s.z-e.o.z)-e.o.hz;if(d<bd){bd=d;b=s}}
  if(b&&Math.random()<S.rate*dt){const dx=b.x-e.o.x,dz=b.z-e.o.z,l=hyp(dx,dz)||1,r=min(l,e.o.r+.3);ch.push(e.ch={e,x:e.o.x+dx/l*r,z:e.o.z+dz/l*r,t:S.fuse});b.sap=A.time+S.fuse+1;b.tac=null;b.or=null;b.engT=0;b.stance=0;b.hold=0;b.cov=null;b.advT=S.fuse+2;b.goal=[b.x+dx/l*24,b.z+dz/l*24];b.wp=null}}
 for(let i=ch.length-1;i>=0;i--){const c=ch[i];c.t-=dt;if(c.e.dead){ch.splice(i,1);continue}if(!A.HEADLESS&&Math.random()<dt*22){const y=A.H(c.x,c.z)+.3;A.fx('spark',c.x,y,c.z,R(-1,1),R(1,2.5),R(-1,1),.3,.07,0,6);if(Math.random()<.4)A.fx('smoke',c.x,y,c.z,0,.8,0,1,.15,.6)}
  if(c.t<=0){ch.splice(i,1);A.damageSolid(c.e.o,1e5,c.x,A.H(c.x,c.z)+.5,c.z,true)}}}
{const f=A.updateBot;A.updateBot=function(t,dt){const r=f.apply(this,arguments),b=t.bot,v=t.v,Q=C.tank;if(!L.length||guest()||!b||!t.alive||b.target||b.retreat||v.apc||v.flame||v.lob||v.casemate||t.repairT>0||t.turretOut||!(t.heLeft>0))return r;
 if(b.bkT===undefined)b.bkT=A.time+R(...Q.first);if(A.time<b.bkT)return r;
 let e=b.bk;if(!e||e.dead||!e.man||A.time>b.bkEnd){e=b.bk=null;let bd=Q.range;const m=t.muzzleWorld().p;for(const q of L){if(q.dead||q.team===t.team||!q.man||!q.in)continue;const d=hyp(q.x-t.pos.x,q.z-t.pos.z);if(d>=bd||d<25)continue;if(abs(ang(atan2(t.pos.x-q.x,t.pos.z-q.z)-q.yaw0))>1.2)continue;const fx=q.x+sin(q.yaw0)*1.3,fz=q.z+cos(q.yaw0)*1.3;if(A.wallHit(m.x,m.y,m.z,fx,q.y+q.g,fz)>=0)continue;bd=d;e=q}
  if(!e){b.bkT=A.time+2;return r}b.bk=e;b.bkEnd=A.time+9;b.bkE=[R(-1,1),R(-1,1)]}
 const d=hyp(e.x-t.pos.x,e.z-t.pos.z),m=t.muzzleWorld().p,sp=d*.0045;t.mg=false;t.aimYaw=atan2(e.x-t.pos.x,e.z-t.pos.z)+b.bkE[0]*sp/d*1.6;t.aimPitch=A.ballisticPitch(d,e.y+e.g-m.y,A.RSTATS.mv(t,'HE'))+b.bkE[1]*sp/d;
 if(abs(ang(t.aimYaw-t.yaw-t.tur))<.012&&abs(t.aimPitch-t.pitchH-t.pitch)<.01){const a=t.ammo;t.ammo='HE';if(t.canFireMain()&&!A.tanks.some(o=>{if(o===t)return false;const x=o.pos.x-t.pos.x,z=o.pos.z-t.pos.z,l=x*sin(t.aimYaw)+z*cos(t.aimYaw);return l>0&&l<d&&abs(x*cos(t.aimYaw)-z*sin(t.aimYaw))<o.r+1})){t.fireMain();b.bk=null;b.bkT=A.time+R(...Q.again)}t.ammo=a}
 return r}}
// your own satchel beside a bunker brings it down (infantry.js loads later, so this waits for it)
let hooked=false;function hook(){const S=A.Soldier&&A.Soldier.prototype;if(hooked||!S||!S.blow)return;hooked=true;const f=S.blow;S.blow=function(c){const p=c.at(),was=sapper;sapper=this;try{for(const e of L){if(e.dead||e.kind!=='bunker')continue;const o=e.o,x=(p.x-o.x)*o.c-(p.z-o.z)*o.s,z=(p.x-o.x)*o.s+(p.z-o.z)*o.c;if(hyp(max(0,abs(x)-o.hx),max(0,abs(z)-o.hz))<2.6)A.damageSolid(o,1e5,p.x,p.y,p.z,true)}return f.apply(this,arguments)}finally{sapper=was}}}
// ---------- every step ----------
function show(dt){if(!V)return;draw(false);let n=0;for(let i=deb.length-1;i>=0;i--){const q=deb[i];q.t+=dt;if(q.t>14){deb.splice(i,1);continue}if(!q.still){q.vy-=15*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.a+=q.wa*dt;q.b+=q.wb*dt;const g=A.H(q.x,q.z)+q.s[1]*.3;if(q.y<g){q.y=g;if(q.vy<-5){A.fx('dust',q.x,g,q.z,0,.8,0,1.4,q.s[0]*.8,1);q.vy*=-.25;q.vx*=.45;q.vz*=.45;q.wa*=.4;q.wb*=.4}else q.still=true}}}
 for(const q of deb){const k=q.t>12?max(0,(14-q.t)/2):1;_p.set(q.x,q.y,q.z);EU.set(q.a,q.b,0);_s.set(q.s[0]*k,q.s[1]*k,q.s[2]*k);V.deb.setMatrixAt(n++,M4.compose(_p,QT.setFromEuler(EU),_s))}_s.set(1,1,1);V.deb.count=n;if(n)V.deb.instanceMatrix.needsUpdate=true;
 for(let i=fires.length-1;i>=0;i--){const f=fires[i];f.t+=dt;if(f.t>38){fires.splice(i,1);continue}const w=f.t>26?(38-f.t)/12:1;if(Math.random()<dt*5*w)A.fx('dark',f.x+R(-1.6,1.6),f.y+R(0,.8),f.z+R(-1.6,1.6),R(-.3,.8),R(1.6,3),R(-.3,.3),R(3.5,5.5),R(.7,1.2),1.1);if(f.t<20&&Math.random()<dt*7)A.fx('fire',f.x+R(-1.4,1.4),f.y+R(-.1,.4),f.z+R(-1.4,1.4),0,R(1,2.4),0,R(.4,.7),R(.4,.9),.9);
  if(f.n<6&&(f.pop-=dt)<=0){f.n++;f.pop=R(.25,1.3);A.fx('flash',f.x+R(-1,1),f.y+.4,f.z+R(-1,1),0,0,0,.09,R(1,2.2));for(let j=0;j<7;j++)A.fx('spark',f.x,f.y+.5,f.z,R(-7,7),R(3,11),R(-7,7),R(.4,.9),.12,0,10);if(window.SFX&&SFX.ping&&f.n%2)SFX.heBurst({x:f.x,y:f.y,z:f.z},.3)}}} // the ammunition inside goes off
let warm=0;function each(dt){if(!L.length||A.range)return;hook();time+=dt;if(guest()){find(dt);show(dt);return}if(!A.ended){post(dt);charges(dt)}show(dt)}
{const f=A.updateInf;A.updateInf=function(dt){const r=f.apply(this,arguments);if(!guest())each(dt);return r}}
{const f=A.updateFX;A.updateFX=function(dt){if(guest())each(dt);return f.apply(this,arguments)}}
// a match picked up after a reload keeps its destroyed bunkers
{const r0=A.ruins,b0=A.ruinsBack;A.ruins=()=>(r0?r0():[]).concat(L.map((e,i)=>e.o.hp<e.o.max?['b'+i,e.dead?0:e.o.hp/e.o.max]:0).filter(Boolean));A.ruinsBack=Q=>{if(!Array.isArray(Q))return;if(b0)b0(Q.filter(q=>typeof q[0]==='number'));for(const q of Q)if(typeof q[0]==='string'){const e=L[+q[0].slice(1)];if(!e||!isFinite(q[1]))continue;if(q[1]>0)e.o.hp=q[1]*e.o.max;else blow(e,0,0,0,true)}}}
{const f=A.startMatch;if(f)A.startMatch=function(){ch=[];return f.apply(this,arguments)}}
})(window.AH);
