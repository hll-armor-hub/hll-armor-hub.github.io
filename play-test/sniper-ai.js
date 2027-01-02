// The computer's snipers: one or two a side. They look for a covered place well behind the fight, take their time, miss sometimes, and their scope glints while they aim.
// They never shoot into a starting area, at a man who has just come in, or through anything a bullet can't pass. Loads after units.js, in every match. Tuning: A.SNIPE.
(function(A){
const T=window.THREE,clamp=A.clamp,hyp=Math.hypot;
const C=A.SNIPE={on:true,back:[95,210],range:420,near:55,aim:[2.4,4.2],aimMe:[3,4.6],bolt:[3.2,5.5],hit:.62,me:.5,dmg:62,grace:14,head:0,moveAfter:4};
C.stats={shots:0,kills:0,atMe:0,hitMe:0,walls:0};
const perSide=()=>A.infCap>=22?2:1,foe=t=>t==='US'?'GER':'US';
const home=(x,z)=>{for(const t of['US','GER']){const h=A.M.hq[t];if(hyp(x-h[0],z-h[1])<75)return true}return false};
const who=t=>A.era==='vn'?(t==='US'?(A.allies==='AUS'?'Australian':'US'):'North Vietnamese'):t==='GER'?(A.axis==='JPN'?'Japanese':'German'):A.allies==='UK'?'British':A.allies==='SOV'?'Soviet':'American';
const on=()=>C.on&&A.M&&!A.range&&A.inf;
// ---------- who ----------
{const f0=A.spawnInf;A.spawnInf=function(team,fwd){const s=f0.apply(this,arguments);if(!s||!on()||s.mg)return s;let n=0;for(const q of A.inf)if(q!==s&&q.alive&&q.snp&&q.team===team)n++;if(n<perSide()&&(A.time||0)-(C['t'+team]===undefined?-99:C['t'+team])>25||n<perSide()&&(A.time||0)<2){s.snp={st:0,t:A.rand(0,1),n:0,mag:5,perch:null,o:null,aim:0};C['t'+team]=A.time||0}return s}}
// ---------- where: behind the point being fought for, off to one side, with a view of it and something to hide behind ----------
const near=[];
function front(team){const P=A.M.points,o=A.homeIdx[team]===0?[0,1,2]:[2,1,0];for(const i of o)if(P[i].owner!==team)return P[i];return P[o[2]]}
const open=(ax,ay,az,bx,by,bz)=>{const L=hyp(bx-ax,by-ay,bz-az),n=Math.min(40,Math.ceil(L/8));for(let i=1;i<n;i++){const k=i/n;if(A.H(ax+(bx-ax)*k,az+(bz-az)*k)>ay+(by-ay)*k+.2)return false}return A.wallHit(ax,ay,az,bx,by,bz)<0};
function perch(s){const p=front(s.team),h=A.M.hq[s.team],a0=Math.atan2(h[0]-p.x,h[1]-p.z);let b=null,bs=-1e9;const E=[];for(const o of A.inf)if(o.alive&&o.team!==s.team&&!o.ride&&!home(o.x,o.z)&&hyp(o.x-p.x,o.z-p.z)<230)E.push(o);for(let k=0;k<12;k++){const a=a0+A.rand(-1.05,1.05),d=A.rand(C.back[0],C.back[1]);let x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;if(s.snp.near&&k<8){const q=A.rand(0,6.283),l=A.rand(18,75);x=s.x+Math.sin(q)*l;z=s.z+Math.cos(q)*l;if(hyp(x-p.x,z-p.z)<C.near)continue}
  A.solidsNear(x,z,18,near);let c=null,cd=1e9;for(const o of near){if(o.hy<.4)continue;const ex=o.x-p.x,ez=o.z-p.z,el=hyp(ex,ez)||1,side=k%2?1:-1,cx=o.x+ex/el*.6-ez/el*side*(o.r+.7),cz=o.z+ez/el*.6+ex/el*side*(o.r+.7),q=hyp(cx-x,cz-z);if(q<cd&&!A.indoors(cx,cz,.4)&&!A.isWater(cx,cz)){cd=q;c=[cx,cz]}}
  if(c)[x,z]=c;if(Math.abs(x)>A.HALF-25||Math.abs(z)>A.HALF-25||A.isWater(x,z)||A.indoors(x,z,.5)||home(x,z))continue;const y=A.H(x,z);
  let v=(c?14:0)+(y-A.H(p.x,p.z))*1.2-hyp(x-s.x,z-s.z)*.13;for(let i=0;i<4&&E.length;i++){const o=E[Math.floor(Math.random()*E.length)],D=hyp(o.x-x,o.z-z);if(D<C.near*1.5)v-=20;else if(D<C.range&&open(x,y+1.1,z,o.x,o.y+1.2,o.z))v+=14}for(const [ox,oz]of[[0,0],[25,0],[-25,0],[0,25],[0,-25]])if(open(x,y+1.1,z,p.x+ox,A.H(p.x+ox,p.z+oz)+1.3,p.z+oz))v+=12;
  for(const q of A.inf)if(q!==s&&q.alive&&q.snp&&q.team===s.team&&q.snp.perch&&hyp(q.snp.perch[0]-x,q.snp.perch[1]-z)<45)v-=25;if(v>bs){bs=v;b=[x,z]}}
 return b||[p.x+Math.sin(a0)*130,p.z+Math.cos(a0)*130]}
// ---------- whom ----------
function target(s){let b=null,bd=1e9;const me=A.footMe&&A.footMe(s);
 for(const o of A.inf){if(!o.alive||o.team===s.team||o.ride||o.car)continue;const d=hyp(o.x-s.x,o.z-s.z),w=d*(o.snp?.6:o.mg?.75:1)*(o===s.snp.o?.5:1);if(d>C.range||w>=bd||home(o.x,o.z))continue;if(!A.seesMan(s,o,true))continue;bd=w;b=o}
 if(me&&me.gunKind!=='cam'&&me.team!==s.team&&!A.inSpawn(me)&&!home(me.pos.x,me.pos.z)&&A.time-me.bornT>C.grace){const d=hyp(me.pos.x-s.x,me.pos.z-s.z),dark=A.night&&A.night()?.6:1,see=(A.time-me.firedT<4?380:me.crouched&&me.speed<1?120:me.speed>5?270:210)*dark;
  let n=0;for(const q of A.inf)if(q!==s&&q.alive&&q.snp&&q.snp.o===me)n++;if(!n&&d<see&&d*.8<bd&&A.seesMan(s,me,true))b=me}
 return b}
const pos=o=>o.foot?o.pos:o;
function shot(s,o){const p=pos(o),dx=p.x-s.x,dz=p.z-s.z,d=hyp(dx,dz),q=s.snp;s.yaw=Math.atan2(dx,dz);const st=s.stance,my=s.y+(st===2?.45:1.2),f=1/(d||1),mx=s.x+dx*f*(st===2?1.7:.9),mz=s.z+dz*f*(st===2?1.7:.9),os=!o.foot&&o.engT>0&&!o.cov?o.stance:0,ty=p.y+(o.foot?o.eye*.72:os===2?.3:os===1?.85:1.25);
 C.stats.shots++;q.n++;q.mag--;let hit;if(o.foot){C.stats.atMe++;hit=Math.random()<C.me*clamp(1.25-d/420,.35,1.1)*(q.meN?1:.3)*(o.speed>6?.35:o.speed>2?.6:1)*(o.crouched?.8:1);q.meN=(q.meN||0)+1}else hit=Math.random()<C.hit*clamp(1.2-d/520,.35,1)*(os===2?.6:os===1?.8:1)*(o.inCov?.6:1)*(o.sq?.5:1);
 let ix=p.x,iy=ty,iz=p.z;if(!hit){const m=.5+d*.004;ix+=A.rand(-1,1)*m;iz+=A.rand(-1,1)*m;iy+=A.rand(-.2,.9)}
 const w0=A.wallHit(s.x,my,s.z,mx,my,mz),w=A.wallHit(mx,my,mz,ix,iy,iz),wall=w0>=0||w>=0&&w<hyp(ix-mx,iy-my,iz-mz)-.05;if(wall){hit=false;C.stats.walls++}
 if(o.foot&&(A.inSpawn(o)||!o.alive))hit=false;
 if(A.onSnipe)A.onSnipe(s,o,hit);
 if(hit){if(o.foot){C.stats.hitMe++;o.hurt(C.dmg,s,'a '+who(s.team)+' sniper')}else{C.stats.kills++;A.killInf(o,null,'rifle');if(A.wound)A.wound(o,'rifle',{x:ix,y:iy,z:iz},{x:dx,y:0,z:dz})}}
 if(A.HEADLESS)return;const m={x:mx,y:my,z:mz};if(window.SFX){SFX.rifle(m,s);if(o.foot&&!hit&&!wall)SFX.whiz({x:ix,y:iy,z:iz},.8)}
 A.muz(mx,my,mz,dx,dz,.05,.42);const k=w>=0?w/(hyp(ix-mx,iy-my,iz-mz)||1):1,bx=mx+(ix-mx)*k,by=my+(iy-my)*k,bz=mz+(iz-mz)*k;if(wall)A.burst('puff',bx,by,bz);else if(!hit&&!o.foot)A.fx('dust',ix,A.H(ix,iz)+.15,iz,0,1,0,.6,.35,.9)}
// ---------- each step: his own orders go in before the ordinary soldier code runs, which still does the walking ----------
function think(s,dt){const q=s.snp;q.t-=dt;
 if(q.wild>0){q.wild-=dt;s.stance=s.stance||0;q.o=null;q.aim=0;return}
 let close=1e9;if(q.t<=0){for(const o of A.inf)if(o.alive&&o.team!==s.team&&!o.ride)close=Math.min(close,hyp(o.x-s.x,o.z-s.z));if(close<C.near){q.wild=7;q.st=0;s.shootT=.3;s.engT=0;return}}
 s.shootT=9;s.burst=0;s.cov=null; // the ordinary firefight code stays out of it
 if(!q.perch){q.perch=perch(s);q.near=1;q.st=0;q.walk=0;s.wp=null;s.trail=[]}
 s.goal=q.perch;
 if(q.st===0){s.engT=0;s.ft=null;q.walk+=dt;const d=hyp(q.perch[0]-s.x,q.perch[1]-s.z);if(d<3||q.walk>75&&!home(s.x,s.z)){q.st=1;s.stance=Math.random()<.5?2:1;q.t=A.rand(1,2)}return}
 s.engT=1.5;s.inCov=true;s.hold=.4;s.ft=q.o&&q.o.alive?q.o:null;
 if(q.o){const p=pos(q.o),me=q.o.foot,bad=!q.o.alive||q.o.ride||q.o.car||hyp(p.x-s.x,p.z-s.z)>C.range*1.1||home(p.x,p.z)||me&&(A.inSpawn(q.o)||A.footMe(s)!==q.o);if(bad){q.o=null;q.aim=0;q.t=A.rand(.8,2);return}
  s.yaw=Math.atan2(p.x-s.x,p.z-s.z);if((q.lk=(q.lk||0)-dt)<=0){q.lk=.3;q.see=A.seesMan(s,q.o,true);if(q.see)q.lost=0}
  if(!q.see){q.lost+=dt;if(q.lost>2.5){q.o=null;q.aim=0;q.t=.5}return}
  q.aim-=dt;if(q.aim<=0){shot(s,q.o);const again=q.mag>0;if(!again)q.mag=5;q.o=null;q.t=again?A.rand(...C.bolt):A.rand(7,9);q.was=A.time;if(q.n>=C.moveAfter&&Math.random()<.5){q.n=0;q.perch=null}}return}
 if(q.t<=0){q.t=A.rand(.7,1.4);const o=target(s);if(o){if(q.last!==o)q.meN=0;q.last=o;q.o=o;q.see=true;q.lost=0;q.lk=.3;q.aim=A.rand(...(o.foot?C.aimMe:C.aim))}else if((q.idle=(q.idle||0)+1)>35){q.idle=0;q.perch=null}}}
A.snipeGlints=glints;
{const u0=A.updateInf;A.updateInf=function(dt){if(on())for(const s of A.inf)if(s.snp&&s.alive&&!s.ride&&!s.car){if(s.sq)s.snp=null;else think(s,dt)}const r=u0.apply(this,arguments);if(!A.HEADLESS)glints();return r}}
// ---------- the glint of his scope: the sun in the front lens, seen from where he is looking ----------
const N=4;let pool=null,tex=null,at=null;
function star(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.16,'rgba(255,252,235,.95)');r.addColorStop(.36,'rgba(255,245,215,.28)');r.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=r;g.fillRect(0,0,64,64);g.globalCompositeOperation='lighter';for(const [w,h]of[[60,2.4],[2.4,60]]){g.fillStyle='rgba(255,250,230,.75)';g.beginPath();g.ellipse(32,32,w/2,h/2,0,0,7);g.fill()}return new T.CanvasTexture(c)}
function glints(){const cp=A.camPos||A._cam&&A._cam.position;if(!A.scene||!cp)return;if(at!==A.scene){at=A.scene;tex=tex||star();pool=[];for(let i=0;i<N;i++){const m=new T.Sprite(new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));m.visible=false;m.renderOrder=9000;m.name='glint';A.scene.add(m);pool.push(m)}}
 let i=0;const dim=A.night&&A.night()?.45:1;const put=(x,y,z,yaw,aim)=>{if(i>=N)return;const dx=cp.x-x,dz=cp.z-z,d=hyp(dx,dz);if(d<18||d>700)return;const c=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/d;if(c<.86)return;const f=clamp((c-.86)/.12,0,1),tw=.62+.38*Math.sin(A.time*7+x)*Math.sin(A.time*3.1+z),m=pool[i++];m.visible=true;m.position.set(x+dx/d*.9,y,z+dz/d*.9);m.scale.setScalar(clamp(d*.027,.8,7)*(.55+.45*f)*(.75+.35*tw));m.material.opacity=dim*f*tw*(aim?1:.6)};
 for(const s of A.inf){const q=s.snp;if(!q||!s.alive||!s.mesh||s.mesh.visible===false||q.st!==1||q.wild>0||!(q.o&&q.see))continue;put(s.x,s.y+(s.stance===2?.5:1.25),s.z,s.yaw,1)}
 if(A.glintMore)A.glintMore(put); // players behind a scope (multiplayer)
 for(;i<N;i++)pool[i].visible=false}
})(window.AH);
