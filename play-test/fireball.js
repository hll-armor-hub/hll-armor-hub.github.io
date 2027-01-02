// The burst when a tank is destroyed: a white flash, a boiling ball of fire that climbs and turns to black smoke, burning pieces, sparks, light.
// The pictures come from our own fire simulation (fireball_sim.py, two different balls of 64 frames), packed in snd-style data files fxball_0.js and fxball_1.js.
// It replaces the orange cubes of A.burst('kill') in world.js; everything else in that burst (earth, stones) stays. Numbers in A.BOOM = data/fireball.json in Unreal: change both.
// Hooks: A.burst, A.cook.soft / replay / replayEnd (kill cam), A.updateSmokes, A.startMatch. Loaded after cookoff.js, whose particles, glow and light it borrows (A.fireFx).
(function(A){'use strict';const T=window.THREE;
const C=A.BOOM={
 win:[4,11.08,0.5],mid:[-0.1,2],     // metres the picture shows from first to last frame, and where its middle is above the burst (written by the simulation)
 size:1.5,toss:1.3,power:[0.75,1.3],apc:0.7,
 life:4.6,ease:1.9,fade:0.5,pull:2.2, // s, how much it slows down while the smoke hangs, share of its life it fades over, m it is drawn in front of the tank
 second:[0.10,0.72,0.9],crown:[0.28,0.85,2.6], // delay, size, m aside / m up
 skirts:3,skirt:[0.04,0.36,1.5],
 lumps:[6,10],lumpV:[9,21],sparks:40,
 column:[8,0.8,0.4],                  // puffs of black smoke afterwards, first after, one every
 bang:0.38,cook:0.45};
const R=(a,b)=>a+Math.random()*(b-a),cl=(x,a,b)=>x<a?a:x>b?b:x,H=(x,z)=>A.H?A.H(x,z):0,N=26;
const camD=(x,z)=>{const c=A.camPos;return c?Math.hypot(c.x-x,c.z-z):60};
let mesh=null,L=[],lumps=[],lamps=[],rep=null,soft=0,last=null,wind={x:0.5,z:0.2};const tex=[null,null];
// place, size | seed, frame, which ball, opacity | heat
const VS=`varying vec2 vU;varying vec4 vC;
#include <fog_pars_vertex>
void main(){vec4 a=instanceMatrix[0];vC=instanceMatrix[1];vec4 mvPosition=viewMatrix*vec4(a.xyz,1.);vU=position.xy+.5;if(vC.x>.5)vU.x=1.-vU.x;
 // stands upright, turned to the camera
 vec3 up=vec3(0.,1.,0.),f=normalize(cameraPosition-a.xyz),s=normalize(cross(up,f));up=normalize(mix(up,cross(f,s),.6));
 mvPosition=viewMatrix*vec4(a.xyz+(s*position.x+up*position.y)*a.w,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,FS=`uniform sampler2D m0;uniform sampler2D m1;uniform float day;varying vec2 vU;varying vec4 vC;
#include <common>
#include <fog_pars_fragment>
vec3 cell(float n){vec2 p=(vec2(mod(n,8.),7.-floor(n/8.))+clamp(vU,.008,.992))/8.;return vC.z>.5?texture2D(m1,p).rgb:texture2D(m0,p).rgb;}
void main(){float n=floor(vC.y);vec3 t=mix(cell(n),cell(min(n+1.,63.)),vC.y-n);float a=clamp(t.b*1.06-.03,0.,1.)*vC.w;if(a<.004)discard;
 float h=t.r*1.17*.9;vec3 e=vec3(2.,.34,.03)*h*h+vec3(5.,2.1,.35)*pow(h,5.)+vec3(7.,5.2,2.4)*pow(h,14.);
 vec3 s=vec3(.05,.045,.042)*(.35+3.2*pow(t.g,1.2))*day;
 #ifdef USE_FOG
 s=mix(s,fogColor*fogColor,smoothstep(fogNear,fogFar,vFogDepth));e*=1.-.7*smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 vec3 c=s+e;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545))*a,a);}`;
function load(i){if(tex[i]||!window.FXBALL||!window.FXBALL[i])return;const im=new Image(),t=tex[i]=new T.Texture(im);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;im.onload=()=>{t.needsUpdate=true;t.ok=true};im.src=window.FXBALL[i]}
A.fireballLate=()=>{if(!mesh&&A.scene&&A.isRunning&&A.isRunning())build(A.scene)};
function build(sc){if(mesh){if(mesh.parent)mesh.parent.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null}L=[];lumps=[];lamps=[];rep=null;last=null;if(A.HEADLESS||!T||!sc)return;load(0);load(1);if(!tex[0]||!tex[1])return;
 const mat=new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{m0:{value:null},m1:{value:null},day:{value:1}}]),vertexShader:VS,fragmentShader:FS,fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation});
 mat.uniforms.m0.value=tex[0];mat.uniforms.m1.value=tex[1];mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,N);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;sc.add(mesh)}
const add=(x,y,z,s,life,k,delay)=>{if(L.length>=N)L.shift();L.push({x,y,z,s,life,k,t:-(delay||0),seed:Math.random()})};
const power=(x,z)=>{let b=null,bd=9;for(const t of A.tanks||[]){const d=(t.pos.x-x)**2+(t.pos.z-z)**2;if(d<bd){bd=d;b=t}}return !b?0.9:b.v.apc?C.apc:cl(0.5+(b.v.cal||40)/150,C.power[0],C.power[1])};
// one ball by itself, for charges that go off inside a wreck
function ball(x,y,z,s,delay){if(mesh)add(x,y,z,s,C.life*R(0.55,0.7),1,delay)}
function boom(x,y,z){if(!mesh)return;const now=rep?-1:A.time,q=A.sel&&A.sel.q,low=q==='low',F=A.fireFx;
 // the turret going up is a second burst in the same moment: a crown on top of the first one, not another whole explosion
 if(last&&now===last.t&&Math.hypot(x-last.x,z-last.z)<3){for(const b of L)if(b.of===last.n)b.s*=C.toss;add(x,y+C.crown[2]*last.S,z,last.S*C.crown[1]*C.toss,C.life,1,C.crown[0]);last=null;return}
 const S=power(x,z)*C.size,n=Math.random(),a0=R(0,6.283),far=camD(x,z)>450;if(!rep)y+=1.5;last={t:now,x,z,S,n};
 add(x,y,z,S*R(0.92,1.08),C.life*R(0.92,1.1),0,0);L[L.length-1].of=n;
 add(x+Math.cos(a0)*C.second[2]*S,y+0.2,z+Math.sin(a0)*C.second[2]*S,S*C.second[1]*R(0.9,1.1),C.life*R(0.75,0.95),1,C.second[0]);L[L.length-1].of=n;
 lamps.push({x,y:y+2.5*S,z,S,t:0,g:F&&F.glowAt?{}:null});if(lamps.length>4)end(lamps.shift());const lm=lamps[lamps.length-1];if(lm.g)lm.glow=F.glowAt(lm,x,z,20*Math.sqrt(S),0xff8a34);
 if(A.nightFlash&&!rep)A.nightFlash(x,y,z,1.3,0.9);if(far)return;
 for(let i=0;i<C.skirts;i++){const a=a0+2.1+i*6.283/C.skirts+R(-.4,.4);add(x+Math.cos(a)*C.skirt[2]*S,y-0.5*S,z+Math.sin(a)*C.skirt[2]*S,S*C.skirt[1]*R(0.8,1.2),C.life*R(0.4,0.55),1,C.skirt[0]*i)}
 if(!F)return;for(let i=low?14:C.sparks;i>0;i--)F.spark(x,y+0.4,z,R(-13,13),R(5,22),R(-13,13),R(0.7,1.8),R(0.08,0.17));
 for(let i=low?3:Math.round(R(...C.lumps));i>0;i--){const a=R(0,6.283),e=R(0.5,1.3),v=R(...C.lumpV);lumps.push({x,y:y+0.4,z,vx:Math.cos(a)*Math.cos(e)*v,vy:Math.sin(e)*v,vz:Math.sin(a)*Math.cos(e)*v,t:0,n:0,s:R(0.28,0.6),rest:0});if(lumps.length>30)lumps.shift()}
 for(let i=0;i<C.column[0];i++)lumps.push({puff:1,at:C.column[1]+i*C.column[2],t:0,x,y:y+(1.2+i*0.5)*S,z,S})}
function end(l){if(l&&l.glow)A.fireFx.glowSet(l.glow,l,0)}
const _d=T&&new T.Vector3();
function tick(dt){if(!mesh)return;const F=A.fireFx,cam=A._cam?A._cam.position:A.camPos;
 for(let i=lamps.length-1;i>=0;i--){const l=lamps[i];l.t+=dt;const k=l.t/2.4;if(k>=1){end(l);lamps.splice(i,1);continue}const b=Math.min(1,l.t*20)*(1-k)*(1-k)*Math.exp(-1.5*k)*l.S*R(0.92,1.08);if(F){F.askLight(l.x,l.y+l.t*2.2,l.z,b*(A.night&&A.night()?1.5:3.2),0xffa050,46*Math.sqrt(l.S),0.6);if(l.glow)F.glowSet(l.glow,l,b*0.8+0.001,0.4)}}
 for(let i=lumps.length-1;i>=0;i--){const p=lumps[i];p.t+=dt;if(p.puff){if(p.t<p.at)continue;lumps.splice(i,1);if(F)for(let j=0;j<2;j++)F.smoke(p.x+R(-1.3,1.3)*p.S,p.y+R(-1,1)*p.S,p.z+R(-1.3,1.3)*p.S,R(-.6,.6)+wind.x,R(2,4.4),R(-.6,.6)+wind.z,R(5,9),1.5*p.S,R(3.4,6)*p.S,0.4,R(0.07,0.15));continue}
  if(p.rest){if(p.t>p.rest||!F){lumps.splice(i,1);continue}if(Math.random()<dt*9)F.fire(p.x+R(-.15,.15),p.y+0.1,p.z+R(-.15,.15),R(-.2,.2),R(0.8,1.7),R(-.2,.2),R(0.35,0.6),p.s*1.2,p.s*1.7,0.85);continue}
  p.vy-=9.81*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const g=H(p.x,p.z);if(p.t>0.25&&p.y<g){p.y=g;p.rest=p.t+R(3,6);continue}if(p.t>7){lumps.splice(i,1);continue}
  if((p.n-=dt)<=0&&F){p.n=0.018+0.02*p.t;const j=Math.random()*dt,q=Math.max(0.35,1-p.t*0.28);F.fire(p.x-p.vx*j,p.y-p.vy*j,p.z-p.vz*j,p.vx*0.25,p.vy*0.25,p.vz*0.25,R(0.14,0.34),p.s*R(0.9,1.3)*q,p.s*0.5*q,0.85);if(Math.random()<0.6)F.smoke(p.x,p.y,p.z,R(-.3,.3),0.6,R(-.3,.3),R(0.8,1.5),p.s*0.8,p.s*3,0.2,0.12)}}
 for(let i=L.length-1;i>=0;i--){const b=L[i];b.t+=dt;if(b.t>=b.life)L.splice(i,1)}
 const M=mesh.instanceMatrix.array;let n=0;if(L.length&&cam&&tex[0].ok&&tex[1].ok){
  for(const b of L)b.d=(b.x-cam.x)**2+(b.y-cam.y)**2+(b.z-cam.z)**2;
  for(const b of L.slice().sort((p,q)=>q.d-p.d)){if(b.t<0)continue;const k=b.t/b.life,f=63*(1-Math.pow(1-k,C.ease)),u=Math.pow(f/63,C.win[2]),w=wind,dr=0.6*b.t*Math.min(1,b.t/3);
   let s=b.s*(C.win[0]+(C.win[1]-C.win[0])*u),o=Math.min(1,(1-k)/C.fade);_d.set(b.x+w.x*dr,b.y+b.s*(C.mid[0]+(C.mid[1]-C.mid[0])*u),b.z+w.z*dr);
   const dx=cam.x-_d.x,dy=cam.y-_d.y,dz=cam.z-_d.z,D=Math.hypot(dx,dy,dz)||1,p=Math.min(C.pull*b.s,D*0.4);_d.x+=dx/D*p;_d.y+=dy/D*p;_d.z+=dz/D*p;s*=(D-p)/D;
   o=o*o*(3-2*o)*cl(D/7,0,1);const i=n*16;M[i]=_d.x;M[i+1]=_d.y;M[i+2]=_d.z;M[i+3]=s;M[i+4]=b.seed;M[i+5]=f;M[i+6]=b.k;M[i+7]=o;n++}
  mesh.material.uniforms.day.value=A.night&&A.night()?0.3:1}
 mesh.count=n;if(n)mesh.instanceMatrix.needsUpdate=true}
// ---------- wiring ----------
{const b0=A.burst;A.burst=function(k,x,y,z){if(k!=='kill'||!mesh)return b0.apply(this,arguments);
 // the old burst without its cubes of fire and its square smoke
 const f0=A.fx;A.fx=function(q){if(q==='fire'||q==='flash'||q==='dark'||q==='smoke')return;return f0.apply(this,arguments)};try{b0.apply(this,arguments)}finally{A.fx=f0}
 if(soft)ball(x,y+1.6,z,C.cook*power(x,z));else boom(x,y,z)}}
// while a tank is being killed the grey smoke of its burst, and the haze that drifts round a wreck (short puffs, 5 s at most), is soft too; the smoke of guns and shells stays as it was
let killing=0,drift=0;for(const n of['kill','cookoff']){const f=A[n];if(f)A[n]=function(){killing++;try{return f.apply(this,arguments)}finally{killing--}}}
// every other small flame and black puff in the game (burning engines, wrecks, a thrown turret, burning men) was a cube too: now a soft one, as long as there is room for it
{const f0=A.fx;A.fx=function(k,x,y,z,vx,vy,vz,life,size,grow){const F=A.fireFx;if(mesh&&F&&(k==='fire'||k==='dark'||k==='smoke'&&(killing||drift&&life<=5))&&F.count()<F.cap*0.8){if(camD(x,z)>600)return;
  if(k==='fire')F.fire(x,y,z,vx,vy,vz,life*R(0.7,1.1),size*1.1,size*(0.9+0.4*(grow||0)),0.9);else F.smoke(x,y,z,vx*0.6,vy,vz*0.6,life*0.9,size*0.8,(size+(grow||0)*life*0.55)*1.2,k==='smoke'?0.32:0.6,k==='smoke'?R(0.2,0.3):R(0.06,0.11));return}return f0.apply(this,arguments)}}
if(A.cook){const s0=A.cook.soft;A.cook.soft=fn=>{soft++;try{s0(fn)}finally{soft--}};
 const r0=A.cook.replay,e0=A.cook.replayEnd;
 A.cook.replay=function(t,dt,on){if(!rep){const keep=on?L.splice(0):[],kl=on?lumps.splice(0):[];rep={L:[],lumps:[],lamps};if(!on){rep.L=L;rep.lumps=lumps;L=[];lumps=[]}else{L=keep;lumps=kl}lamps=on?lamps:[];last=null}tick(dt);return r0.apply(this,arguments)};
 A.cook.replayEnd=function(){if(rep){for(const l of lamps)if(!rep.lamps.includes(l))end(l);L=rep.L;lumps=rep.lumps;lamps=rep.lamps;rep=null;last=null}return e0.apply(this,arguments)}}
{const us=A.updateSmokes;A.updateSmokes=function(dt){try{if(!rep)tick(dt)}catch(e){console.warn('fireball',e)}drift=1;try{return us.apply(this,arguments)}finally{drift=0}}} // before the cook-off draws, so its light sees ours
{const sm=A.startMatch;A.startMatch=function(m,team,veh,sc){try{wind=A.windK(.9);build(sc||A.scene)}catch(e){console.warn('fireball',e)}return sm.apply(this,arguments)}}
A.fireball={boom,ball,tick,get cards(){return L}};
})(window.AH);
