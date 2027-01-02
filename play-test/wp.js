// White phosphorus (WP) main-gun rounds: only the guns that really had one carry them (VEH[k].wp in data.js: US/British 75 mm M64,
// 105 mm M60, the M48's 90 mm M313). A WP shell bursts with a blinding white flash, throws burning phosphorus out in the classic "octopus"
// of arcing white trails, and the burning bits keep smoking on the ground. The dense white cloud blocks bot sight like other smoke
// (it joins A.smokes), and anything the phosphorus lands on catches: men, grass, bushes, trees and thatch huts (world.js A.burnAt).
// API: A.wp = { has(v), left(t), next(t), impact(x,y,z,shooter,dir,cal), update(dt), reset(scene,quality) }.
// Self-installing: wraps Tank canFireMain/fireMain (ammo 'WP' fires as an HE-family shell flagged s.wpShell, from t.wpLeft), A.spawnShell,
// A.updateSmokes (keeps the clouds in A.smokes and runs update), A.startMatch (reset) and A.updateRestock (slow WP restock), so units.js
// needs no edits. Load after units.js.
(function(A){'use strict';const T=window.THREE;
const CAP={low:{smoke:150,flame:90,glow:70,streak:9,fires:16,trail:0.12,far:170},med:{smoke:300,flame:170,glow:120,streak:14,fires:30,trail:0.08,far:230},high:{smoke:480,flame:260,glow:190,streak:19,fires:46,trail:0.05,far:300}};
let Q=CAP.med,qn='med',scene=null,inst=false;
const P={smoke:[],flame:[],glow:[]};const M={};let flash=null,light=null;
const W={clouds:[],shells:[],booms:[],streaks:[],embers:[],burning:[],flashes:[],lit:[],smoulder:[],me:null,stats:{impacts:0,infLit:0,infBurned:0,civBurned:0,vegLit:0},wind:{x:0.5,z:0.2}};
const R=(a,b)=>a+Math.random()*(b-a);
const camD=(x,z)=>{const c=A.camPos;return c?Math.hypot(c.x-x,c.z-z):0};
// ---------- particle pools: instanced, with a per-instance alpha (aA) so smoke can thin out instead of only shrinking ----------
function alphaMat(m){m.onBeforeCompile=sh=>{sh.vertexShader='attribute float aA;\nvarying float vA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vA=aA;');
 sh.fragmentShader='varying float vA;\n'+sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.a*=vA;')};return m}
const CARD='vec2 zq=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vQ=vec3(position.xy,fract(instanceMatrix[0].z/max(zq.x,.001)*3.7));vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);mvPosition.xy+=position.xy*zq*1.35;gl_Position=projectionMatrix*mvPosition;';
function card(m,body){alphaMat(m);const f=m.onBeforeCompile;m.onBeforeCompile=sh=>{f(sh);sh.vertexShader='varying vec3 vQ;\n'+sh.vertexShader.replace('#include <project_vertex>',CARD);sh.fragmentShader='varying vec3 vQ;\n'+sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n'+body)};m.customProgramCacheKey=()=>'wpcard'+body.length;return m}
const FLAME='vec2 q=vQ.xy;float t=q.y*.5+.5,s=vQ.z*6.283;q.x+=(.2*sin(q.y*3.1+s)+.11*sin(q.y*7.3-s*3.))*t;float w=mix(.62,.16,t*t),d=length(vec2(q.x/w,(q.y+.25)*(q.y<-.25?1.35:.84)));float a=1.-smoothstep(.2,1.,d+.16*sin(q.x*9.+s*5.)*sin(q.y*8.-s));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.9,.6),.75*(1.-smoothstep(0.,.55,d)));gl_FragColor.a*=a;';
const GLOW='float d=length(vQ.xy);gl_FragColor.a*=min(1.,pow(max(0.,1.-d),2.2)*.75+(1.-smoothstep(.1,.28,d)));';
function mkPool(k,geo,mat,n){const g=geo.clone();g.setAttribute('aA',new T.InstancedBufferAttribute(new Float32Array(n),1));const im=new T.InstancedMesh(g,mat,n);im.count=0;im.frustumCulled=false;
 im.setColorAt(0,new T.Color(1,1,1));im.renderOrder=k==='smoke'?3:4;scene.add(im);M[k]=im}
function build(){if(A.HEADLESS||!scene||!T)return;dispose();
 const blob=new T.PlaneGeometry(2,2);
 mkPool('flame',blob,card(new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),FLAME),Q.flame);
 mkPool('glow',blob,card(new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),GLOW),Q.glow);
 blob.dispose();
 const fc=document.createElement('canvas');fc.width=fc.height=64;{const c=fc.getContext('2d'),G=c.createRadialGradient(32,32,0,32,32,32);G.addColorStop(0,'#fff');G.addColorStop(.25,'rgba(255,252,240,.85)');G.addColorStop(.6,'rgba(255,240,205,.22)');G.addColorStop(1,'rgba(255,230,180,0)');c.fillStyle=G;c.fillRect(0,0,64,64)}flash=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(fc),color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));flash.visible=false;flash.renderOrder=5;scene.add(flash);
 if(qn==='high'){light=new T.PointLight(0xfff2dc,0,70,1.6);scene.add(light)}} // one light, always in the scene so it never forces a shader rebuild
function dispose(){for(const k in M){const im=M[k];if(im.parent)im.parent.remove(im);im.geometry.dispose();im.material.dispose();delete M[k]}
 if(flash){if(flash.parent)flash.parent.remove(flash);flash.material.map.dispose();flash.material.dispose();flash=null}if(light){if(light.parent)light.parent.remove(light);light=null}}
function add(k,x,y,z,vx,vy,vz,life,s0,s1,a,r,g,b,grav){const L=P[k];if(L.length>=Q[k])L.shift();
 L.push({x,y,z,vx,vy,vz,t:0,life,s0,s1,a,r,g,b,grav:grav||0,rx:Math.random()*6.3,ry:Math.random()*6.3});}
const full=k=>k==='smoke'?!A.fireFx||A.fireFx.smokeFull():P[k].length>Q[k]*0.85;
// white WP smoke (a touch of warm/grey variety), grey-brown vegetation smoke, flame colours
const WPW=A.WPW=[1.04,1.14]; // the whitest smoke in the game
const wsm=(x,y,z,vx,vy,vz,life,s0,s1,a)=>{const c=R(WPW[0],WPW[1]);if(A.fireFx)A.fireFx.puff(x,y,z,vx,vy,vz,life,s0*2.2,s1*2,a*2.2,c,c,c*R(0.97,1))};
const gsm=(x,y,z,vx,vy,vz,life,s0,s1,a,dk)=>{const c=R(0.3,0.42)*(dk||1);if(A.fireFx)A.fireFx.puff(x,y,z,vx,vy,vz,life,s0*2.2,s1*2,a*1.5,c*1.05,c,c*0.92)};
const fl=(x,y,z,vx,vy,vz,life,s0,s1,a)=>{const k=Math.random();add('flame',x,y,z,vx,vy,vz,life,s0,s1,a,1,0.45+k*0.4,0.08+k*0.25)};
const wd=k=>Math.max(.5,1-.5*k.t/2.6); // a trail gets thinner toward its tip
const glw=(x,y,z,vx,vy,vz,life,s0,s1,a,grav)=>add('glow',x,y,z,vx,vy,vz,life,s0,s1,a,1,R(0.95,1),R(0.8,0.95),grav);
// ---------- impact ----------
function cloud(x,z,r,life){const c={x,z,r:0,rMax:r,life,t:0,wp:true};W.clouds.push(c);if(W.clouds.length>8)W.clouds.shift();return c}
// all distances and times of the burning, the same as in unreal/cook-off.md
const B=A.WPBURN={reach:{75:12,90:14,105:17},sure:0.6,edge:0.5, // m from the burst: everyone within sure x reach catches fire, at the edge half of them
 piece:3,pieceP:0.95,lying:1.6,                // a burning piece landing (m, chance), stepping on one that lies there (m)
 life:[3.5,6.5],                               // s a man runs burning before he drops
 me:{life:4.5,hurt:17,every:0.25},             // you on foot: s it burns, health a second (100 is full)
 glow:[30,45],glowR:.95,light:1.3};           // s the ground stays lit, times the throw radius, strength of the light
function lightInf(q,own,civ){if(!q||!q.alive||q.wpFire||q.car)return;q.wpFire={t:0,life:R(B.life[0],B.life[1]),own,civ:!!civ,head:Math.random()*6.283,bt:0,ph:Math.random()*6};W.burning.push(q);W.stats.infLit++;
 // the walking soldier is one solid mesh: swap in the jointed body, so he can flail and run like the burning tank crews
 const m=q.mesh;if(!civ&&m&&!m.hips&&A.poseMesh){const n=A.poseMesh(q.team,'body',q);if(n){n.position.copy(m.position);n.rotation.set(0,q.yaw||0,0);A.scene.remove(m);A.scene.add(n);q.mesh=n;q.legs=null}}}
// you on foot
function lightMe(own){const p=A.footMe&&A.footMe();if(!p||A.inSpawn(p))return;if(!W.me){W.me={t:0,ht:0,own};if(p.say)p.say('YOU ARE ON FIRE','bad')}else W.me.t=Math.min(W.me.t,1)}
let edge=null;function burnMe(dt){const p=A.footMe&&A.footMe(),f=W.me;if(!p)W.me=null;let k=0;if(p&&f){f.t+=dt;if(f.t>B.me.life||A.isWater&&A.isWater(p.pos.x,p.pos.z))W.me=null;else{k=Math.min(1,(B.me.life-f.t)/1.2)*R(0.8,1);
   if((f.ht-=dt)<=0){f.ht=B.me.every;p.hurt(B.me.hurt*B.me.every,null,f.own&&f.own.v&&f.own.v.flame?'a flamethrower':'white phosphorus',f.own&&f.own.team!==p.team?f.own:null)}}}
 if(A.HEADLESS||typeof document==='undefined')return;if(!edge){if(!k)return;edge=document.createElement('div');edge.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(ellipse at 50% 40%,rgba(255,120,20,0) 55%,rgba(255,120,20,.4) 82%,rgba(255,190,80,.85) 105%)';document.body.appendChild(edge)}edge.style.opacity=k.toFixed(2)}
// everyone near, whichever side: soldiers, villagers, bailed-out crews and you on foot. burst: sure close in, thinning out to `edge` at the rim
function scorchMen(x,z,r,own,p,burst){p=p==null?1:p;const at={x,y:A.H(x,z)+0.5,z},op=own&&own.pos,hit=(a,b)=>{const d=Math.hypot(a-x,b-z);if(d>=r||d>1&&!A.blastOpen(at,a,A.H(a,b),b,op?x-op.x:0,op?z-op.z:0))return false;const u=d/r;return Math.random()<(burst?(u<B.sure?1:1-(1-B.edge)*(u-B.sure)/(1-B.sure)):p)};
 for(const q of A.inf||[])if(q.alive&&!q.ride&&!q.wpFire&&hit(q.x,q.z))lightInf(q,own,false);
 for(const c of A.civ||[])if(c.alive&&!c.wpFire&&hit(c.x,c.z))lightInf(c,own,true);
 for(const c of A.crew||[])if(c.alive&&!c.burn&&hit(c.x,c.z)){c.burn=true;c.burnT=c.burnT||4;if(c.st==='run'||c.st==='leave'){c.st='burn';c.k=0}}
 const m=A.footMe&&A.footMe();if(m&&hit(m.pos.x,m.pos.z))lightMe(own)}
function impact(x,y,z,shooter,dir,cal){install();cal=cal||75;const big=cal>=100,Rs=big?26:cal>=90?22:18;W.stats.impacts++;
 const g=A.H?A.H(x,z):y;y=Math.max(y,g);
 W.flashes.push({x,y:y+1,z,t:0,s:big?11:8});
 const hd=dir&&(dir.x||dir.z)?Math.hypot(dir.x,dir.z):0,fx=hd?dir.x/hd:0,fz=hd?dir.z/hd:0;
 // the burst itself: a brilliant white ball that billows out fast and slows
 const nb=qn==='low'?10:qn==='med'?16:24;for(let i=0;i<nb;i++){const a=Math.random()*6.283,u=R(0.2,1),sp=R(4,11);
  wsm(x+fx*2,y+R(0.5,2),z+fz*2,Math.cos(a)*sp*u+fx*3,R(1.5,7),Math.sin(a)*sp*u+fz*3,R(7,11),R(1.5,2.8),R(6,11)*(big?1.3:1),0.95)}
 for(let i=0;i<8;i++)glw(x,y+1,z,R(-9,9),R(2,10),R(-9,9),R(0.25,0.5),R(0.5,1),0.2,1,9);
 // the octopus: burning phosphorus thrown out on arcs, each trailing white smoke
 const n=Q.streak+(big?4:0);for(let i=0;i<n;i++){const a=i/n*6.283+R(-0.25,0.25),vy=R(8,20),tf=2*vy/9.8,rng=Rs*Math.sqrt(R(0.12,1)),vh=rng/tf;
  W.streaks.push({x,y:y+0.8,z,vx:Math.cos(a)*vh+fx*R(1,4),vy,vz:Math.sin(a)*vh+fz*R(1,4),tr:0,own:shooter,t:0,sz:R(.6,1.2)})}
 // the round's heart burns where it lands, with the cloud over it
 {const life=R(B.glow[0],B.glow[1]);W.embers.push({x,y:g,z,t:0,life,pt:0,big:2,ht:0});
  if(A.fireFx){const o={x,y:g,z,t:0,life};o.glow=A.fireFx.glowAt(o,x,z,Rs*B.glowR,0xffe9bd);W.lit.push(o);if(W.lit.length>4){const q=W.lit.shift();A.fireFx.glowSet(q.glow,q,0)}}}
 cloud(x,z,Rs*0.75,R(40,55));
 W.stats.vegLit+=A.burnAt?A.burnAt(x,z,Rs*0.42,0.85):0;scorchMen(x,z,B.reach[big?105:cal>=90?90:75],shooter,1,true);
 if(A.camPos&&A.shake!==undefined){const d=camD(x,z);A.shake=Math.max(A.shake||0,0.25*Math.max(0,1-d/90))}}
// ---------- per-frame ----------
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3(),_c=new T.Color();
// one burning man: arms up, reeling, flames on him (the same moves as a burning tank crewman in units.js)
function burnMan(q,f,dt){f.ph+=dt*9;const m=q.mesh,p=f.ph,s=Math.sin(p);if(m&&m.hips&&A.setPose)A.setPose(m,0.82,0.12+Math.sin(p*0.7)*0.2,-2.5+Math.sin(p*1.3)*0.7,-2.2+Math.cos(p*1.1)*0.7,s*0.6,-s*0.6);if(A.HEADLESS||camD(q.x,q.z)>Q.far)return;
 const y=q.y||0;if(A.fireFx&&Math.random()<dt*17)A.fireFx.fire(q.x+R(-0.25,0.25),y+R(0.4,1.7),q.z+R(-0.25,0.25),R(-.3,.3),R(1.4,2.8),R(-.3,.3),R(0.3,0.5),0.55,1.1,0.9);
 if(Math.random()<dt*9)A.fx('fire',q.x+R(-0.25,0.25),y+R(0.5,1.7),q.z+R(-0.25,0.25),R(-.3,.3),R(1.2,2.4),R(-.3,.3),0.42,0.45,1.1);if(Math.random()<dt*5)wsm(q.x,y+1.6,q.z,R(-.2,.2),R(1,2),R(-.2,.2),R(2,3.5),0.4,R(1.2,2),0.6)}
function update(dt){if(!dt)return;install();const H=A.H||(()=>0);
 // shells we fired as WP: when one dies, burst it where it went off (the HE burst's spot this frame)
 for(let i=W.shells.length-1;i>=0;i--){const s=W.shells[i];if(s.alive&&s.t<20)continue;W.shells.splice(i,1);if(s._wpDone||s.alive)continue;s._wpDone=1;
  let best=null,bd=900;for(const b of W.booms){const d=(b.x-s.p.x)**2+(b.z-s.p.z)**2;if(d<bd){bd=d;best=b}}
  const p=best||s.p;if(best||s.p.y<H(s.p.x,s.p.z)+15)impact(p.x,p.y,p.z,s.owner,s.v,s.wpCal)}
 W.booms.length=0;
 // streamers
 for(let i=W.streaks.length-1;i>=0;i--){const k=W.streaks[i];k.t+=dt;k.vy-=9.8*dt;k.vx*=1-dt*0.25;k.vz*=1-dt*0.25;k.x+=k.vx*dt;k.y+=k.vy*dt;k.z+=k.vz*dt;
  if((k.tr-=dt)<=0){k.tr=Q.trail;wsm(k.x,k.y,k.z,R(-0.3,0.3),R(0.1,0.6),R(-0.3,0.3),R(5,9),0.45,R(2.2,3.4)*wd(k),0.95)}
  const g=H(k.x,k.z);if(k.y<=g+0.1||k.t>5){W.streaks.splice(i,1);
   W.embers.push({x:k.x,y:g,z:k.z,t:0,life:R(18,40),pt:R(0,0.4),big:0,own:k.own,ht:R(0,0.3)});if(W.embers.length>60)W.embers.shift();
   for(let j=0;j<3;j++)glw(k.x,g+0.2,k.z,R(-3,3),R(1,4),R(-3,3),R(0.2,0.45),0.35,0.1,1,9);
   if(A.burnAt)W.stats.vegLit+=A.burnAt(k.x,k.z,2.8,0.75);scorchMen(k.x,k.z,B.piece,k.own,B.pieceP)}}
 // burning phosphorus on the ground: white plumes, keeps lighting what is next to it now and then
 for(let i=W.embers.length-1;i>=0;i--){const e=W.embers[i];e.t+=dt;if(e.t>e.life){W.embers.splice(i,1);continue}
  const k=1-e.t/e.life;if((e.pt-=dt)<=0){const d=camD(e.x,e.z);e.pt=(e.big?0.12:R(0.3,0.55))*(d>Q.far?3:1)/(0.4+k*0.6)*(full('smoke')?2.5:1);
   if(d<Q.far*1.6)wsm(e.x+R(-0.4,0.4)*(1+e.big),e.y+0.3,e.z+R(-0.4,0.4)*(1+e.big),W.wind.x*0.4,R(1.2,2.6)*(e.big?1.6:1),W.wind.z*0.4,R(5,9),e.big?R(1.5,2.5):0.4,(e.big?R(5,9):R(2,3.6))*(0.5+k*0.5),0.85*k+0.15);
   if(A.fireFx&&(e.ht=(e.ht||0)-dt)<=0){const d=camD(e.x,e.z);e.ht=R(0.22,0.34);if(d<Math.min(160,Q.far)&&A.fireFx.count()<A.fireFx.cap*0.75){const s=e.big?R(3.4,4.4):R(1.3,1.9);A.fireFx.add(0,e.x,e.y+0.3,e.z,0,0.3,0,0.5,s*0.9,s,0.3+0.4*k,1,0.8,0.5,1)} // a soft halo that keeps glowing
    if(e.t>0.5&&e.t<e.life*0.8)scorchMen(e.x,e.z,B.lying,e.own,0.5)}
   if(Math.random()<0.08*dt*60*0.2&&A.burnAt)A.burnAt(e.x,e.z,1.8,0.3,1,1)}}
 // the cloud's main body keeps billowing for a while
 for(let i=W.clouds.length-1;i>=0;i--){const c=W.clouds[i];c.t+=dt;if(c.t>c.life){W.clouds.splice(i,1);continue}
  const k=c.t>c.life-10?(c.life-c.t)/10:1;c.r=c.rMax*Math.min(1,c.t/3)*(0.6+0.4*k);c.x+=W.wind.x*dt*0.3;c.z+=W.wind.z*dt*0.3;
  if(c.t<c.life-6&&!full('smoke')&&Math.random()<dt*(c.t<6?14:5)*k&&camD(c.x,c.z)<Q.far*2){const a=Math.random()*6.283,rr=Math.sqrt(Math.random())*c.r;
   wsm(c.x+Math.cos(a)*rr,H(c.x,c.z)+R(0.5,4),c.z+Math.sin(a)*rr,W.wind.x+R(-0.3,0.3),R(0.3,1.4),W.wind.z+R(-0.3,0.3),R(8,13),R(2,3),R(6,10),0.75*k+0.1)}}
 // men on fire: flail and run blind, then drop; burning men light the grass they cross
 for(let i=W.burning.length-1;i>=0;i--){const q=W.burning[i],f=q.wpFire;f.t+=dt;if(!q.alive){if(f.scr)try{f.scr()}catch(e){};W.burning.splice(i,1);q.wpFire=null;W.smoulder.push({x:q.x,y:q.y||H(q.x,q.z),z:q.z,t:0});W.embers.push({x:q.x,y:q.y||H(q.x,q.z),z:q.z,t:0,life:R(6,11),pt:0,big:0});continue}
  if(Math.random()<dt*2.4)f.head+=R(-1.3,1.3);q.wp=null;q.goal=[q.x+Math.sin(f.head)*8,q.z+Math.cos(f.head)*8];q.cov=null;q.inCov=false;q.hold=q.burst=q.stance=0;burnMan(q,f,dt);if(f.civ){q.st='flee';q.stT=2}else{q.shootT=Math.max(q.shootT||0,2);q.engT=0}
  if(A.burnScream){f.st='burn';f.alive=true;f.x=q.x;f.y=q.y||0;f.z=q.z;A.burnScream(f,dt)}
  if((f.bt-=dt)<=0){f.bt=0.8;if(A.burnAt)A.burnAt(q.x,q.z,1.6,0.25,2,1)}
  if(f.t>=f.life){if(f.scr)try{f.scr()}catch(e){};if(f.civ){if(A.civKill)A.civKill(q,'fire',{x:q.x,y:(q.y||0)+1,z:q.z},null,f.own);W.stats.civBurned++}else{A.killInf(q,f.own,'fire');W.stats.infBurned++;if(q.mesh&&q.mesh.hips&&!q.lie)q.lie={dir:1,p:[R(-0.1,0.15),R(-3,-2.2),R(-3,-2.2),R(-0.3,0.3),R(-0.3,0.3)],y:0,vy:0,vx:0,vz:0}}}}
 burnMe(dt);
 // the light it leaves: a white burst, then a steady glow that sinks over half a minute and more
 if(A.fireFx)for(let i=W.lit.length-1;i>=0;i--){const o=W.lit[i];o.t+=dt;const u=o.t/o.life;if(u>=1){A.fireFx.glowSet(o.glow,o,0);W.lit.splice(i,1);continue}const k=(1+.5*Math.max(0,1-o.t/.4))*Math.min(1,(1-u)*1.5);A.fireFx.glowSet(o.glow,o,k*0.42,0.65);A.fireFx.askLight(o.x,o.y+3.5,o.z,k*B.light,0xffe6b8,55,0.9)}
 // bodies keep burning for a moment
 for(let i=W.smoulder.length-1;i>=0;i--){const s=W.smoulder[i];s.t+=dt;if(s.t>5){W.smoulder.splice(i,1);continue}if(A.fireFx&&Math.random()<dt*14*(1-s.t/5))A.fireFx.fire(s.x+R(-0.5,0.5),s.y+0.2,s.z+R(-0.5,0.5),0,R(0.8,1.8),0,R(0.3,0.5),0.4,0.75,0.85)}
 // vegetation and hut fires (state in world.js)
 const fires=A.fires||[];let fl0=0;for(const f of fires){const d=camD(f.x,f.z);if(d>Q.far*1.5)continue;const k=f.t/f.life,ramp=Math.min(1,k/0.12)*Math.min(1,(1-k)/0.25),lod=d>Q.far*0.6?0.35:1;
  const rate=(f.k==='tree'?14:f.k==='hut'?14:6)*ramp*lod*(full('flame')?0.4:1);if(Math.random()<rate*dt*2){fl0++;const a=Math.random()*6.283,rr=Math.random()*f.r,hh=f.k==='bush'?R(0,f.h*0.6):R(f.h*0.15,f.h*0.85);
   fl(f.x+Math.cos(a)*rr,f.y+hh,f.z+Math.sin(a)*rr,R(-0.3,0.3)+W.wind.x*0.3,R(2,4.5),R(-0.3,0.3)+W.wind.z*0.3,R(0.45,0.9),R(0.7,1.3)*(f.k==='bush'?0.9:f.k==='hut'?2:1.9),0.15,0.9)}
  if(!full('smoke')&&Math.random()<dt*(f.k==='bush'?1:1.8)*Math.max(ramp,k>0.6?0.5:0)*lod)gsm(f.x+R(-1,1),f.y+f.h*R(0.6,1),f.z+R(-1,1),W.wind.x*0.6,R(1.2,2.4),W.wind.z*0.6,R(6,10),R(1,2),R(4,7)*(f.k==='hut'?1.4:1),0.7,k>0.7?0.75:1);
  if(Math.random()<dt*0.8*ramp*lod)glw(f.x+R(-1,1),f.y+f.h*R(0.3,0.9),f.z+R(-1,1),R(-1,1),R(2,5),R(-1,1),R(0.8,1.6),0.12,0.04,0.9,-0.4)} // sparks go up
 // flash: brightest thing on the field for a moment
 for(let i=W.flashes.length-1;i>=0;i--){const f=W.flashes[i];f.t+=dt;if(f.t>0.45)W.flashes.splice(i,1)}
 // particles
 for(const k in P){const L=P[k];for(let i=L.length-1;i>=0;i--){const p=L[i];p.t+=dt;if(p.t>=p.life){L.splice(i,1);continue}
  const dr=k==='smoke'?1-dt*0.9:1-dt*0.3;p.vx*=dr;p.vz*=dr;p.vy=p.vy*(k==='smoke'?1-dt*0.4:1)-p.grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
  if(p.grav>0){const g=H(p.x,p.z);if(p.y<g){p.y=g;p.vy*=-0.2;p.vx*=0.4;p.vz*=0.4}}}}
 render()}
function render(){if(A.HEADLESS||!M.flame)return;
 for(const k in M){const im=M[k],L=P[k],aa=im.geometry.attributes.aA;let n=0;
  for(const p of L){const u=p.t/p.life;let s,a;
   if(k==='smoke'){s=p.s0+(p.s1-p.s0)*(1-(1-u)*(1-u));a=p.a*Math.min(1,u*8)*(1-u)*(1-u*0.3)}
   else if(k==='flame'){s=p.s0+(p.s1-p.s0)*u;a=p.a*(1-u)}else{s=p.s0+(p.s1-p.s0)*u;a=p.a*(1-u*u)}
   _p.set(p.x,p.y,p.z);_e.set(p.rx+u,p.ry,0);_q.setFromEuler(_e);if(k==='flame')_s.set(s,s*1.7,s);else _s.set(s,s*(k==='smoke'?0.85:1),s);_m.compose(_p,_q,_s);im.setMatrixAt(n,_m);
   _c.setRGB(p.r,p.g,p.b);if(k==='flame'){_c.g*=1-u*0.5;_c.b*=1-u}im.setColorAt(n,_c);aa.array[n]=a;n++}
  // live streamer heads and burning lumps on the ground
  if(k==='glow'){for(const s of W.streaks){if(n>=Q.glow)break;_p.set(s.x,s.y,s.z);_q.identity();_s.setScalar(0.42*(s.sz||1));_m.compose(_p,_q,_s);im.setMatrixAt(n,_m);_c.setRGB(1,.94,.78);im.setColorAt(n,_c);aa.array[n]=1;n++}
   for(const e of W.embers){if(n>=Q.glow)break;const k2=1-e.t/e.life,fk=(0.75+Math.random()*0.1)*(e.sz=e.sz||R(.6,1.2));_p.set(e.x,e.y+0.15,e.z);_q.identity();_s.set((e.big?1.4:0.45)*fk,(e.big?0.6:0.3)*fk,(e.big?1.4:0.45)*fk);_m.compose(_p,_q,_s);im.setMatrixAt(n,_m);
    _c.setRGB(1,.94,.78);im.setColorAt(n,_c);aa.array[n]=0.35+0.65*k2;n++}}
  im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;aa.needsUpdate=true}
 if(flash){const f=W.flashes[W.flashes.length-1];if(f){const u=f.t/0.45;flash.visible=true;flash.position.set(f.x,f.y,f.z);flash.scale.setScalar(3*f.s*(0.35+Math.min(1,u*5)*0.65));flash.material.opacity=(1-u)*(1-u)}else flash.visible=false}
 if(light){const f=W.flashes[W.flashes.length-1];if(f){light.position.set(f.x,f.y+2,f.z);light.intensity=4.5*(1-f.t/0.45);light.distance=90}
  else{let best=null,bd=1e9;for(const e of W.embers){const d=camD(e.x,e.z)+(e.big?-20:0);if(d<bd){bd=d;best=e}}if(!best)for(const f2 of A.fires||[]){const d=camD(f2.x,f2.z);if(d<bd){bd=d;best=f2}}
   if(best&&bd<120){light.position.set(best.x,(best.y||0)+2.5,best.z);light.color.setHex(best.k?0xff9a40:0xfff0d8);light.distance=35;light.intensity=(best.k?1.6*(0.75+Math.random()*0.35):1.1)}else light.intensity=0}}}
// ---------- reset ----------
function reset(sc,q){install();scene=sc||A.scene||null;qn=CAP[q]?q:(A.sel&&CAP[A.sel.q]?A.sel.q:'med');Q=CAP.med;A.fireCap=Q.fires;
 for(const k in P)P[k].length=0;for(const k of['clouds','shells','booms','streaks','embers','burning','flashes','lit','smoulder'])W[k].length=0;W.me=null;if(edge)edge.style.opacity=0;
 for(const k in W.stats)W.stats[k]=0;W.wind=A.windK(.7);build()}
// ---------- ammo ----------
const has=v=>!!(v&&v.wp&&v.wp.shells>0);
const left=t=>{if(!t)return 0;if(t.wpLeft===undefined)t.wpLeft=has(t.v)?t.v.wp.shells:0;return t.wpLeft};
const next=t=>t.ammo==='AP'?'HE':t.ammo==='HE'&&has(t.v)?'WP':'AP';
// ---------- wraps (no units.js edits needed) ----------
function install(){if(inst||!A.Tank||!A.spawnShell||!A.updateSmokes)return;inst=true;const TP=A.Tank.prototype;
 const can0=TP.canFireMain,fire0=TP.fireMain;
 TP.canFireMain=function(){if(this.ammo!=='WP')return can0.call(this);if(left(this)<=0)return false;const h=this.heLeft;this.ammo='HE';this.heLeft=1;const r=can0.call(this);this.ammo='WP';this.heLeft=h;return r};
 TP.fireMain=function(){let wp=this.ammo==='WP';
  if(!wp&&!this.isPlayer&&this.ammo==='HE'&&has(this.v)&&left(this)>0&&Math.random()<0.22)wp=true; // bot crews with WP use some of it on infantry, as HE
  if(!wp)return fire0.call(this);if(left(this)<=0)return false;const was=this.ammo,h=this.heLeft;this.ammo='HE';this.heLeft=this.wpLeft;W.firing=this;let r;
  try{r=fire0.call(this)}finally{W.firing=null;this.wpLeft=this.heLeft;this.heLeft=h;this.ammo=was}return r};
 const sp0=A.spawnShell;A.spawnShell=function(owner,p,vel,type,cal){const s=sp0.apply(this,arguments);
  if(W.firing&&owner===W.firing&&type==='HE'&&s){s.wpShell=1;s.wpCal=cal;s.cal=cal*0.6;W.shells.push(s)}return s}; // the M64's burster is small: a smaller HE blast, the phosphorus does the rest
 const b0=A.burst;A.burst=function(k,x,y,z){if(k==='he'&&W.shells.length){W.booms.push({x,y,z});if(W.booms.length>16)W.booms.shift()}return b0.apply(this,arguments)};
 const us0=A.updateSmokes;A.updateSmokes=function(dt){A.smokes=A.smokes.filter(s=>!s.wp);us0.call(this,dt);try{update(dt)}catch(e){console.warn('wp',e)}
  for(const c of W.clouds)if(c.t>1.2&&c.r>2)A.smokes.push({x:c.x,z:c.z,r:c.r,life:1e9,t:2,wp:true})}; // seen by A.smokeBlocks; never drawn by updateSmokes
 const sm0=A.startMatch;A.startMatch=function(m,team,veh,sc){const r=sm0.apply(this,arguments);try{reset(sc||A.scene)}catch(e){console.warn('wp reset',e)}return r};
 if(A.updateRestock){const rs0=A.updateRestock;A.updateRestock=function(dt){rs0.call(this,dt);for(const t of A.tanks||[])if(t.restock&&has(t.v)&&left(t)<t.v.wp.shells){t.wpRt=(t.wpRt||0)+dt;if(t.wpRt>6){t.wpRt=0;t.wpLeft++}}}}}
install();setTimeout(install,0);
A.wp={scorch:scorchMen,has,left,next,impact,update,reset,stats:W.stats,_W:W};
})(window.AH);
