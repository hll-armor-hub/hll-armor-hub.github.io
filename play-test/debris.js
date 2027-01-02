// What flies when something is hit: rubble, clods, splinters, plates, drops and flashes. No cubes (Kevin, 2027-01-01 and 01-02: "square particle effects ... i don't like that").
// Loads LAST (after feedback.js) and only changes what A.fx and A.burst draw; who calls them, damage, sound and the network stay as they were.
// Two draw calls in all: CH (solid pieces that spin, land at full size, lie and sink in) and BT (flat cards: flashes, drops). Smoke, dust and fire stay with A.fireFx (cookoff.js).
(function(A){'use strict';
const T=window.THREE;if(!A||!T||A.debris)return;
const R=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot,cl=(x,a,b)=>x<a?a:x>b?b:x,TAU=6.283;
const CAP={low:{ch:110,bt:90,k:.45,far:260},med:{ch:260,bt:170,k:.8,far:420},high:{ch:420,bt:260,k:1,far:600}};
let Q=CAP.med,scene=null,CH=null,BT=null,ch=[],bt=[],warm=0,ctx=null;
const S=A.debrisStats={ch:0,bt:0,drop:0};
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3(),_c=new T.Color();
const gnd=(x,z)=>A.floorAt&&!A.HEADLESS?A.H(x,z):A.H(x,z),camD=(x,z)=>{const c=A.camPos;return c?hyp(c.x-x,c.z-z):50};

// ---------- the two meshes ----------
function rock(){const g=new T.IcosahedronGeometry(.5,0),P=g.attributes.position,h=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q)};
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=.68+.6*h(Math.round(x*40)+Math.round(y*40)*3,Math.round(z*40));P.setXYZ(i,x*k*1.1,y*k*.85,z*k)}g.computeVertexNormals();
 // cut faces: each a little different, every fifth one freshly broken and pale
 const C=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const f=i/3|0,v=f%5===2?1.2:.86+.16*h(f,7);C[i*3]=C[i*3+1]=C[i*3+2]=v}g.setAttribute('color',new T.BufferAttribute(C,3));return g}
const VS=`attribute vec4 aC;attribute vec4 aV;attribute vec4 aK;varying vec2 u;varying vec4 c;varying vec4 k;
#include <fog_pars_vertex>
void main(){u=position.xy*2.;c=aC;k=aK;vec4 mvPosition=viewMatrix*vec4(instanceMatrix[3].xyz,1.);vec2 v=(viewMatrix*vec4(aV.xyz,0.)).xy;float l=length(v);
 vec2 up=l>.001?v/l:vec2(0.,1.);if(aK.x<.5&&l<=.001)up=vec2(sin(aK.y),cos(aK.y));float s=instanceMatrix[0].x,st=1.+aV.w*min(1.,l);
 mvPosition.xy+=vec2(up.y,-up.x)*position.x*s+up*(position.y*s*st+(aK.x<.5?s*st*.32*min(1.,l):0.));
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,FS=`uniform float day;varying vec2 u;varying vec4 c;varying vec4 k;
#include <common>
#include <fog_pars_fragment>
void main(){float f=0.;
 #ifdef USE_FOG
 f=smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 float r=length(u);if(k.x<.5){ // a flash: hot middle, torn rays, never the same twice
  vec2 p=u;p.y+=.5*k.z;float q=length(p),a=atan(p.x,p.y),s=k.y;
  float ray=.38+.17*sin(a*2.+s*5.)*sin(a*3.-s*9.)+.09*sin(a*7.+s*13.+q*5.)+.06*sin(a*17.-s*3.-q*9.)+.34*k.z*pow(max(0.,cos(a)),3.)+.3*k.w*pow(abs(sin(a)),6.);
  float g=1.-smoothstep(ray*.1,max(.12,ray)*1.35,q);g*=1.-smoothstep(.8,1.,r);if(g<.01)discard;float h=1.-smoothstep(0.,.42,q);
  gl_FragColor=vec4(mix(c.rgb,vec3(1.,.95,.78),h*.9)*g*c.a*(1.-f*.7),g*c.a*.25);}
 else{ // a drop: thin tail, round head
  float w=.7*smoothstep(-1.,.5,u.y)*sqrt(max(0.,1.-max(0.,u.y)*max(0.,u.y)));float a=(1.-smoothstep(w*.55,w+.02,abs(u.x)))*c.a;if(a<.02)discard;
  vec3 o=c.rgb*day;
  #ifdef USE_FOG
  o=mix(o,fogColor,f);
  #endif
  gl_FragColor=vec4(o*a,a);}
}`;
function drop1(m){if(m){if(m.parent)m.parent.remove(m);m.geometry.dispose();if(m.dispose)m.dispose()}}
function build(){drop1(CH);if(BT)BT.material.dispose();drop1(BT);CH=BT=null;ch=[];bt=[];scene=A.scene;if(!scene||A.HEADLESS)return;Q=CAP[A.sel&&A.sel.q]||CAP.med;
 CH=new T.InstancedMesh(rock(),A.mat(0xffffff,{nosnap:1,vc:1}),Q.ch);CH.setColorAt(0,_c.setHex(0xffffff));CH.frustumCulled=false;scene.add(CH);
 const g=new T.PlaneGeometry(1,1),n=Q.bt;for(const k of['aC','aV','aK']){const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}
 const m=new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{day:{value:1}}]),vertexShader:VS,fragmentShader:FS,fog:true,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation});
 BT=new T.InstancedMesh(g,m,n);BT.frustumCulled=false;BT.renderOrder=5;scene.add(BT);warm=3}
const ready=()=>{if(A.HEADLESS)return false; // A.debrisOff: only the effects page sets it, to show the old effects next to the new
 if(scene!==A.scene)build();return !!CH};

// ---------- pieces ----------
// a solid piece. sx, sy, sz: metres. lie: seconds it stays on the ground
function chunk(x,y,z,vx,vy,vz,sx,sy,sz,col,lie,grav){if(!ready())return;if(ch.length>=Q.ch){ // the one lying longest makes room
  let b=-1,m=0;for(let i=0;i<ch.length;i+=3)if(ch[i].d>m){m=ch[i].d;b=i}if(b<0){S.drop++;return}ch.splice(b,1)}
 S.ch++;ch.push({x,y,z,vx,vy,vz,sx,sy,sz,col,lie:lie||4,g:grav||13,t:0,d:0,a:R(0,6),b:R(0,6),w:R(-10,10)/(1+sx*2),u:R(-8,8)/(1+sx*2)})}
// mode 0 flash, 1 drop. str: how long for its speed
function bit(mode,x,y,z,vx,vy,vz,size,life,r,g,b,a,str,grav,fwd,side){if(!ready())return;if(bt.length>=Q.bt)bt.shift();S.bt++;bt.push({mode,x,y,z,vx,vy,vz,s:size,life,t:0,r,g,b,a,str:str||0,g0:grav||0,f:fwd||0,w:side||0,sd:R(0,TAU)})}
function step(dt){if(A.HEADLESS||!CH||scene!==A.scene)return;let n=0;
 for(let i=ch.length-1;i>=0;i--){const p=ch[i];if(p.d){p.d+=dt;if(p.d>p.lie+1.2){ch[i]=ch[ch.length-1];ch.pop();continue}}
  else{p.t+=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.a+=p.w*dt;p.b+=p.u*dt;
   if(p.vy<0){const h=gnd(p.x,p.z)+Math.min(p.sy,p.sx)*.22;if(p.y<h||p.t>7){p.y=h;if(p.vy<-4&&p.sx<1){p.vy*=-.2;p.vx*=.45;p.vz*=.45;p.w*=.4;p.u*=.4}else{p.d=.001;if(p.sz>p.sx*2.5){p.a=R(-.12,.12)}}}}}
  const sink=p.d>p.lie?(p.d-p.lie)/1.2*Math.max(p.sy,p.sx):0;_e.set(p.a,p.b,0);_q.setFromEuler(_e);_p.set(p.x,p.y-sink,p.z);_s.set(p.sx,p.sy,p.sz);_m.compose(_p,_q,_s);CH.setMatrixAt(n,_m);CH.setColorAt(n++,_c.setHex(p.col))}
 // the first pictures of a match draw one piece of nothing, so the graphics card has both ready before the first shot
 if(warm&&!n){_m.makeScale(0,0,0);CH.setMatrixAt(0,_m);CH.setColorAt(0,_c.setHex(0));n=1}
 CH.count=n;CH.visible=n>0;if(n){CH.instanceMatrix.needsUpdate=true;CH.instanceColor.needsUpdate=true}
 const M=BT.instanceMatrix.array,C=BT.geometry.attributes.aC.array,V=BT.geometry.attributes.aV.array,K=BT.geometry.attributes.aK.array;n=0;
 for(let i=0;i<bt.length;i++){const p=bt[i];if(p.seen)p.t+=dt;p.seen=1;if(p.t>=p.life)continue;bt[n]=p;if(p.mode){p.vy-=p.g0*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  const u=p.t/p.life,j=n*16,q=n*4,s=p.mode?p.s:p.s*(.75+.5*u);M.fill(0,j,j+16);M[j]=M[j+5]=M[j+10]=s;M[j+12]=p.x;M[j+13]=p.y;M[j+14]=p.z;M[j+15]=1;
  C[q]=p.r;C[q+1]=p.g;C[q+2]=p.b;C[q+3]=p.a*(p.mode?Math.min(1,(1-u)*3):1-u*u*.8);V[q]=p.vx;V[q+1]=p.vy;V[q+2]=p.vz;V[q+3]=p.str;K[q]=p.mode;K[q+1]=p.sd;K[q+2]=p.f;K[q+3]=p.w;n++}
 bt.length=n;if(warm&&!n){M.fill(0,0,16);n=1}if(warm)warm--;BT.count=n;BT.visible=n>0;if(n){BT.instanceMatrix.needsUpdate=true;for(const k of['aC','aV','aK'])BT.geometry.attributes[k].needsUpdate=true;BT.material.uniforms.day.value=A.night&&A.night()?.34:1}}

// ---------- what things are made of ----------
const earth=()=>A.iwo?[0x35312d,.17,.16,.15]:A.desert?[0x9a8058,.50,.42,.30]:A.tropical?[0x5a3d28,.29,.20,.14]:[0x4a3a28,.25,.20,.145];
const WOOD=[0x4a3826,0x5a4630,0x6b5238],STEEL=[0x2c2c2a,0x3a3833,0x1f1e1c],STONE=[0x8d877a,0x7d7668,0x99917f,0x6b6558],near=[];
const mixc=(h,k)=>{_c.setHex(h).multiplyScalar(k);_c.r=Math.min(1,_c.r);_c.g=Math.min(1,_c.g);_c.b=Math.min(1,_c.b);return _c.getHex()};
// the colours of this very house: walls, roof and trim out of its own mesh, without the dark window panes
function colours(o){if(o.dbC)return o.dbC;const mo=A.LOOK&&A.LOOK.madeOf&&o.kind==='house'?A.LOOK.madeOf(o):null;if(mo&&mo.wall!==undefined){const b=mo.wallIs===1||mo.wallIs===2?0x8a8272:mo.wallIs===.75||mo.wallIs===3?0x7c4a38:mo.wall;o.dbC=[mo.wall,mo.wall,mo.wall,b,b,mo.roof===undefined?b:mo.roof];_c.setHex(mo.wall);o.dbD=[.80+_c.r*.25,.765+_c.g*.25,.67+_c.b*.25];return o.dbC}
 const a=o.geo&&o.geo.attributes&&o.geo.attributes.color,L=[];if(a){for(let i=0,n=a.count,t=0;t<60&&L.length<14;t++){i=(i*7+t*131+17)%n;const r=a.getX(i),g=a.getY(i),b=a.getZ(i);const hi=Math.max(r,g,b);if(hi>.16&&(r>=b*.97||hi-Math.min(r,g,b)<.05))L.push(_c.setRGB(cl(r,0,1),cl(g,0,1),cl(b,0,1)).getHex())}}
 o.dbC=L.length?L:STONE;_c.setHex(o.dbC[0]);o.dbD=[.80+_c.r*.25,.765+_c.g*.25,.67+_c.b*.25];return o.dbC}
function solidAt(x,y,z,r){if(!A.solidsNear)return null;near.length=0;A.solidsNear(x,z,r,near);let b=null,bd=1e9;for(const o of near){if(!o.geo)continue;const rx=x-o.x,rz=z-o.z,d=Math.max(Math.abs(rx*o.c-rz*o.s)-o.hx,Math.abs(rx*o.s+rz*o.c)-o.hz);if(d<bd&&d<r){bd=d;b=o}}return b}
const falls=[];let j=1;
const wallc=(h,k)=>{_c.setHex(h);const m=Math.max(_c.r,_c.g,_c.b,.02);return mixc(h,Math.max(k,.5/m))}; // never so dark that it reads as black
function piece(x,y,z,vx,vy,vz,s,o,lie,grav){const L=o?colours(o):STONE,k=Math.random();if(o&&k<.2&&s>.14)chunk(x,y,z,vx,vy,vz,s*.28,s*.24,s*R(2.2,4),WOOD[Math.random()*3|0],lie,grav); // a beam or a splinter
 else if(o&&k<.36&&s>.2)chunk(x,y,z,vx,vy,vz,s*1.15,s*.28,s*.9,wallc(L[Math.random()*L.length|0],1),lie,grav); // a slab of plaster or a roof tile
 else chunk(x,y,z,vx,vy,vz,s*R(.8,1.25),s*R(.55,.95),s*R(.7,1.1),wallc(L[Math.random()*L.length|0],R(.94,1.04)),lie,grav)}
const flash=(x,y,z,size,life,dir,side)=>{const d=dir||0;bit(0,x,y,z,d?d.x:0,d?d.y||0:0,d?d.z:0,size,life,1,.44,.10,1,d?.5:0,0,d?1:0,side||0)};
const wet=(x,y,z)=>A.isWater&&A.isWater(x,z)&&!(A.onBridge&&A.onBridge(x,z))&&y<A.H(x,z)+2.5;

// ---------- the bursts ----------
// a shell on the ground: a blink of light, separate spikes of earth, a ring of dust as far as it is dangerous, dark smoke that stays
// on low, and far away, dust has fewer but larger puffs, so that it hides as much as on high (zs)
function shell(x,y,z,k){const F=A.fireFx,E=earth(),d=camD(x,z),q=Q.k*(d>260?.5:1),sk=Math.sqrt(k),zs=1/Math.sqrt(q),pf=(a,b,c,u,v,w,t,s0,s1,...r)=>F.puff(a,b,c,u,v,w,t,s0*zs,s1*zs,...r);if(!F||d>900)return;flash(x,y+.5*k,z,4.6*sk,.09);
 if(wet(x,y,z)){for(let i=0;i<14*q+3;i++)F.add(1,x+R(-.5,.5)*k,y+1,z+R(-.5,.5)*k,R(-1.6,1.6),R(.5,12)*sk,R(-1.6,1.6),R(.9,1.5),1.2*k,2.8*k,.8,.66,.70,.70,0,0,1);for(let i=0;i<5*q+2;i++)F.add(1,x+R(-.4,.4)*k,y+.9,z+R(-.4,.4)*k,R(-.8,.8),R(.4,3.5),R(-.8,.8),R(1.2,1.9),1.5*k,2.6*k,.8,.66,.70,.70,0,0,.5);for(let i=0;i<5*q+2;i++)pf(x+R(-1,1)*k,y+.4,z+R(-1,1)*k,R(-2.5,2.5),R(.2,1),R(-2.5,2.5),R(1.8,3),1.3*k,3*k,.9,.66,.70,.70);for(let i=0;i<14*q;i++)drops(x,y+1,z,R(-4,4),R(6,13)*sk,R(-4,4),1.5,R(.1,.22));return}
 const up=y-A.H(x,z),o=up>1.3||d<300&&solidAt(x,y,z,.7*k)?solidAt(x,y,z,1.4):null;
 if(o){colours(o);const D=o.dbD;let nx=x-o.x,nz=z-o.z,l=hyp(nx,nz)||1;nx/=l;nz/=l;
  for(let i=0;i<9*q+2;i++)pf(x+R(-.6,.6)*k,y+R(-.5,.8),z+R(-.6,.6)*k,nx*R(1,6)+R(-1.5,1.5),R(.2,2.2),nz*R(1,6)+R(-1.5,1.5),R(3,5.5),1.1*k,R(3,4.6)*sk,1.35,D[0],D[1],D[2]);
  for(let i=0;i<4*q+1;i++)pf(x,y+.4,z,nx*R(0,2),R(.8,2.4),nz*R(0,2),R(3.5,6),1.2*k,R(3,4.4)*sk,1.4,.40,.37,.34);
  for(let i=0;i<16*q;i++)piece(x,y,z,nx*R(1,8)+R(-3,3),R(1,8),nz*R(1,8)+R(-3,3),R(.08,.42)*sk,o,R(5,9));return}
 const N=Math.round(14*q)+3,a0=R(0,6);for(let i=0;i<N;i++){const a=a0+i/N*TAU+R(-.25,.25),e=R(.6,1.35),v=R(8,16)*sk,c=Math.cos(e)*v,j=R(.8,1.2);F.add(1,x+Math.cos(a)*.5*k,y+.7*k,z+Math.sin(a)*.5*k,Math.cos(a)*c,Math.sin(e)*v*.8,Math.sin(a)*c,R(.32,.62),.6*k,R(1.5,2.6)*sk,.95,E[1]*j,E[2]*j,E[3]*j,0,0,2.3)}
 const m=Math.round(13*q)+3;for(let i=0;i<m;i++){const a=i/m*TAU+R(0,.5),v=R(5,11)*sk,X=x+Math.cos(a)*.8,Z=z+Math.sin(a)*.8,w=A.winter?[.78,.80,.82]:A.iwo?[.34,.32,.29]:A.desert?[.80,.69,.50]:A.tropical?[.55,.42,.31]:[.56,.50,.40];pf(X,y+.5,Z,Math.cos(a)*v,R(.05,.4),Math.sin(a)*v,R(3.5,6.5),1.1*sk,R(3.4,5.2)*sk,1.25,w[0],w[1],w[2])}
 for(let i=0,m2=Math.round(10*q)+3;i<m2;i++)pf(x+R(-1.2,1.2)*k,y+(.5+2.6*i/m2)*k,z+R(-1.2,1.2)*k,R(-1.1,1.1),.1+1.1*i/m2,R(-1.1,1.1),R(7,9.5)-3.5*i/m2,1.5*k,R(3.6,5.4)*sk,1.4,.47,.435,.40);
 for(let i=0;i<(d>260?0:16*q);i++){const a=R(0,TAU),v=R(1.5,7)*sk,s=i<5?R(.2,.42)*sk:R(.07,.17);chunk(x,y+.4,z,Math.cos(a)*v,R(5,13)*sk,Math.sin(a)*v,s*1.1,s*.8,s,A.winter&&i%2?0xc9ced2:mixc(E[0],R(.8,1.15)),R(4,7))}}
function drops(x,y,z,vx,vy,vz,life,s,red){if(red)bit(1,x,y,z,vx,vy,vz,s,life,.52,.06,.045,.97,.9,10);else bit(1,x,y,z,vx,vy,vz,s,life,.72,.77,.78,.6,1.4,10)}
// a house comes down: pieces in its own colours break off where its walls were, and dust rolls out along the street before it climbs
function collapse(x,y,z){const F=A.fireFx,d=camD(x,z),q=Q.k*(d>260?.5:1),zs=1/Math.sqrt(q),pf=(a,b,c,u,v,w,t,s0,s1,...r)=>F.puff(a,b,c,u,v,w,t,s0*zs,s1*zs,...r);let o=null,bd=1;for(const s of A.solids)if(s.geo&&s.kind==='house'&&Math.abs(s.x-x)<bd&&hyp(s.x-x,s.z-z)<bd){bd=hyp(s.x-x,s.z-z);o=s} // it counts as gone already, so solidsNear leaves it out
 if(d>1100||!F)return;const hx=o?o.hx:3,hz=o?o.hz:3,H=o?(o.h0||o.hy)*2:3,c=o?o.c:1,s=o?o.s:0;let D=[.62,.57,.49];if(o){colours(o);D=o.dbD;falls.push({x,z,r:hyp(hx,hz)+2,o,t:A.time,big:cl(Math.cbrt(hx*hz*H)/5.2,.5,1.6)});if(falls.length>8)falls.shift()}
 const edge=()=>{const t=Math.random()*(hx+hz)*2,e=t<hx*2?[t-hx,Math.random()<.5?-hz:hz,1]:[Math.random()<.5?-hx:hx,t-hx*2-hz,0],nx=e[2]?0:Math.sign(e[0]),nz=e[2]?Math.sign(e[1]):0;return[x+e[0]*c+e[1]*s,z-e[0]*s+e[1]*c,nx*c+nz*s,-nx*s+nz*c]};
 const big=cl(Math.cbrt(hx*hz*H)/5.2,.5,1.6);
 if(d<Q.far)for(let i=0;i<(20+36*big)*q;i++){const e=edge(),h=R(.15,1)*H,v=R(.3,4.2);piece(e[0],y+h,e[1],e[2]*v+R(-.8,.8),R(-1,2.5),e[3]*v+R(-.8,.8),i%6===0?R(.5,1)*Math.min(1,big+.2):Math.pow(Math.random(),2)*.45+.09,o,R(7,12),11)}
 const n=Math.round((16+14*big)*q)+4;for(let i=0;i<n;i++){const e=edge(),v=R(3,8.5);pf(e[0]+e[2]*1.2,y+R(1.4,3)*big,e[1]+e[3]*1.2,e[2]*v+R(-1.2,1.2),R(.1,.7),e[3]*v+R(-1.2,1.2),R(4.5,8),R(2.6,3.8)*big,R(6,9)*big,2.3,D[0]*(j=R(.84,1)),D[1]*j,D[2]*j)}
 for(let i=0;i<26*q*big+3;i++)pf(x+R(-.9,.9)*hx,y+1.5+H*R(0,.5),z+R(-.9,.9)*hz,R(-1.2,1.2),R(.2,2.4),R(-1.2,1.2),R(5,9.5),R(3.4,4.8)*big,R(7,10)*big,2.2,D[0]*(j=R(.82,.98)),D[1]*j,D[2]*j)}
// a shot into a wall: a puff in the wall's colour and a few crumbs
function chip(x,y,z){const o=solidAt(x,y,z,1.2),F=A.fireFx;let nx=0,nz=0;if(o){nx=x-o.x;nz=z-o.z;const l=hyp(nx,nz)||1;nx/=l;nz/=l;colours(o)}const D=o?o.dbD:[.6,.56,.48];
 if(F)for(let i=0;i<2;i++)F.puff(x,y,z,nx*R(.8,2.4)+R(-.4,.4),R(.1,.7),nz*R(.8,2.4)+R(-.4,.4),R(1.3,2.2),.35,R(1.1,1.7),1,D[0],D[1],D[2]);if(camD(x,z)<Q.far*.5)for(let i=0;i<7*Q.k;i++)piece(x,y,z,nx*R(.5,4.5)+R(-1.8,1.8),R(.5,4.5),nz*R(.5,4.5)+R(-1.8,1.8),R(.05,.19),o,R(3,6))}
// a solid shot into the ground: a narrow fan of earth
function divot(x,y,z){const F=A.fireFx,E=earth();if(wet(x,y,z)){for(let i=0;i<8;i++)drops(x,y+.8,z,R(-1.6,1.6),R(4,9),R(-1.6,1.6),1.2,R(.08,.18));if(F)for(let i=0;i<3;i++)F.add(1,x,y+.9,z,R(-.5,.5),R(5,9),R(-.5,.5),R(.5,.8),.4,1.1,.6,.68,.72,.72,0,0,1.6);return}
 if(F){for(let i=0;i<6*Q.k+1;i++){const j=R(.85,1.15);F.add(1,x+R(-.2,.2),y+.5,z+R(-.2,.2),R(-2.4,2.4),R(5,11),R(-2.4,2.4),R(.28,.5),.35,R(.9,1.4),.9,E[1]*j,E[2]*j,E[3]*j,0,0,2.2)}for(let i=0;i<3;i++)A.fx('dust',x,y+.3,z,R(-2.5,2.5),R(.2,.9),R(-2.5,2.5),R(1.6,2.6),.7,.8)}
 for(let i=0;i<9*Q.k;i++){const s=i<3?R(.14,.28):R(.05,.12);chunk(x,y+.2,z,R(-2.6,2.6),R(4,10),R(-2.6,2.6),s*1.1,s*.8,s,A.winter&&i%2?0xc9ced2:mixc(E[0],R(.8,1.15)),R(3,6))}}
// a tank gun: star with side jets, a little smoke forward, dust off dry ground
function muzzle(x,y,z,size){const m=A.mzDir,F=A.fireFx;if(m)A.muz(x,y,z,m.x,m.z,.08,1.2*size);else flash(x,y,z,2*size,.08);if(!F)return;const l=m?hyp(m.x,m.z)||1:1,dx=m?m.x/l:0,dz=m?m.z/l:0;
 for(let i=0;i<3;i++)F.puff(x+dx*i*.4,y,z+dz*i*.4,dx*R(3,8)+R(-.5,.5),R(0,.6),dz*R(3,8)+R(-.5,.5),R(1,1.6),.5*size,R(1.2,1.9)*size,.34,.64,.62,.58);
 if(size>.9&&!wet(x,y,z)&&camD(x,z)<Q.far&&y-A.H(x,z)<3.6)for(let i=0;i<5*Q.k;i++){const a=R(0,TAU),X=x+dx*R(0,2.5),Z=z+dz*R(0,2.5);A.fx('dust',X,A.H(X,Z)+.25,Z,Math.cos(a)*R(1.5,4)+dx*1.5,R(.1,.5),Math.sin(a)*R(1.5,4)+dz*1.5,R(1.4,2.4),.6*size,.55)}}
const OWN={he:(x,y,z,s)=>shell(x,y,z,s),collapse,chip,divot,muzzle:(x,y,z,s)=>muzzle(x,y,z,s)};

// ---------- in between ----------
const none=()=>{};none.off=1;
const fx0=A.fx;A.fx=function(k,x,y,z,vx,vy,vz,life,size,grow,grav){if(A.debrisOff||!A.fireFx||!ready())return fx0.apply(this,arguments);const F=A.fireFx;
 switch(k){
 case'flash':{const D=ctx&&ctx.dir;flash(x,y,z,size*(D?2.3:1.9),Math.max(.045,life),D,D&&ctx.big?1:0);return}
 case'dirt':{const E=earth(),s=size*R(.55,1);chunk(x,y,z,vx,vy,vz,s*1.1,s*.75,s,A.winter&&Math.random()<.4?0xc9ced2:mixc(E[0],R(.8,1.15)),R(2.5,5),grav);return}
 case'stone':{if(camD(x,z)>Q.far)return;if(ctx&&ctx.metal){const s=size*R(.7,1.6);chunk(x,y,z,vx,vy,vz,s*1.2,s*.2,s*R(.6,1.3),STEEL[Math.random()*3|0],R(5,9),grav);return}
  let o=ctx&&ctx.o;if(!o)for(const f of falls)if(A.time-f.t<8&&hyp(f.x-x,f.z-z)<f.r)o=f.o;piece(x,y,z,vx,vy,vz,size*R(.35,.9),o||solidAt(x,y,z,1.2),R(4,8),grav);return}
 case'splash':{drops(x,y,z,vx,vy,vz,life*1.2,size*.55);if(size>.15&&Math.random()<.4)F.puff(x,y,z,vx*.6,vy*.45,vz*.6,life,size*.9,size*3,.34,.68,.72,.72);return}
 case'blood':{for(let i=0;i<2;i++)drops(x,y,z,vx*R(.7,1.25),vy*R(.7,1.25),vz*R(.7,1.25),life,size*R(.45,.93),1);if(Math.random()<.22&&camD(x,z)<60)F.puff(x,y,z,vx*.35,vy*.3,vz*.35,.35,size*1.4,size*4.5,.42,.40,.05,.04);return}
 case'dust':for(const f of falls)if(A.time-f.t<3.2&&hyp(f.x-x,f.z-z)<f.r*1.4){const D=f.o.dbD,q=f.big;F.puff(x,y,z,vx*1.3,vy,vz*1.3,life*1.25,1.6*q+.8,R(4.5,7)*q,1.5,D[0]*(j=R(.84,1)),D[1]*j,D[2]*j);return}break;
 case'spark':F.spark(x,y,z,vx,vy,vz,life,Math.min(.07,size*.5));return
 case'fire':if(F.count()>=F.cap*.8)return} // crowded: fewer flames, never cubes
 return fx0.apply(this,arguments)};
const b0=A.burst;A.burst=function(k,x,y,z,size){const f=A.fx;if(f.off||A.debrisOff||!OWN[k]||!A.fireFx||!ready()){if(k!=='kill')return b0.apply(this,arguments);const c=ctx;ctx={metal:1};try{return b0.apply(this,arguments)}finally{ctx=c}}
 // the old call still runs, because night light, ducking men, sparks and the network listen to it; only what it draws is left out
 A.fx=none;const m=A.muz;if(k==='muzzle')A.muz=none;try{b0.apply(this,arguments)}finally{A.fx=f;A.muz=m}OWN[k](x,y,z,size||1)};
{const m0=A.muz;if(m0)A.muz=function(x,y,z,dx,dz,life,size){const c=ctx,l=hyp(dx,dz)||1;ctx={dir:{x:dx/l,y:0,z:dz/l},big:size>.9};try{return m0.apply(this,arguments)}finally{ctx=c}}}
{const d0=A.damageSolid;A.damageSolid=function(o){const c=ctx;ctx={o};try{return d0.apply(this,arguments)}finally{ctx=c}}}
{const u0=A.updateFX;A.updateFX=function(dt){u0.apply(this,arguments);try{if(ready())step(dt)}catch(e){console.warn('debris',e)}}}
{const s0=A.startMatch;A.startMatch=function(){falls.length=0;const r=s0.apply(this,arguments);try{ready()}catch(e){console.warn('debris',e)}return r}}
// grenades (nades.js) throw their clods and glass through here
A.debris=(x,y,z,vx,vy,vz,s,col,flat)=>chunk(x,y,z,vx,vy,vz,s*1.1,s*(flat||.8),s,col,4);
A.debrisN=()=>[ch.length,bt.length];

// ---------- a broken hole in a wall, in place of dark blocks (Kevin, 01-02: "one effect still has blocks ... I don't want any placeholder vfx") ----------
// corners for A._w.vertsGeo in the frame of o.m4: dark middle, broken core, pale spalled edge, cracks. null: the shot went through an opening, draw nothing
const _ho=new T.Vector3(),_hn=new T.Vector3();
// which spots around a hit are bare wall: the faces in the wall's own plane, minus windows, doors and frames standing proud of it. col: the color of the biggest face there
const wallAt=(o,px,py,pz,n,U,W,R)=>{const g=o.geo,P=g&&g.attributes.position,C=g&&g.attributes.color;if(!P)return null;const X=g.index,N=X?X.count:P.count,L=[],D=[],a=[0,0,0,0,0,0],id=q=>X?X.getX(q):q;let big=0,col=null,base=0;
 for(let t=0;t<N;t+=3){let ok=true,pr=0,u0=99,u1=-99,v0=99,v1=-99,dm=0;for(let q=0;q<3&&ok;q++){const i=id(t+q),x=P.getX(i)-px,y=P.getY(i)-py,z=P.getZ(i)-pz,d=x*n[0]+y*n[1]+z*n[2];if(d<-.35||d>1.5){ok=false;break}if(d>.35)pr++;const u=x*U[0]+y*U[1]+z*U[2],v=x*W[0]+y*W[1]+z*W[2];a[q*2]=u;a[q*2+1]=v;dm+=d/3;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
  if(!ok||u0>R||u1<-R||v0>R||v1<-R)continue;if(pr){D.push([...a,9]);continue}const i=id(t),l=C?C.getX(i)+C.getY(i)+C.getZ(i):1,dk=l<.16;(dk?D:L).push([...a,dm]);if(!dk&&C){const k=Math.abs((a[2]-a[0])*(a[5]-a[1])-(a[4]-a[0])*(a[3]-a[1]));if(k>big){big=k;base=dm;col=[C.getX(i),C.getY(i),C.getZ(i)]}}}
 const hit=(T,u,v)=>{let b=null;for(const q of T){const s=(a,b,c,d)=>(u-c)*(b-d)-(a-c)*(v-d),e=s(q[0],q[1],q[2],q[3]),f=s(q[2],q[3],q[4],q[5]),g=s(q[4],q[5],q[0],q[1]);if(!((e<-1e-6||f<-1e-6||g<-1e-6)&&(e>1e-6||f>1e-6||g>1e-6))&&(!b||q[6]>b[6]))b=q}return b};
 const f=(u,v)=>{const w=hit(L,u,v);if(!w||Math.abs(w[6]-base)>.045)return false;const k=hit(D,u,v);return!k||k[6]<w[6]-.02};f.col=col;f.base=base;f.here=()=>{const w=hit(L,0,0);if(w)f.base=base=w[6];return!!w};return f};
// the puppet look reads a surface's material from its exact color (dark = window glass): name the colors of a hole, bare stone = 7, stain = as its wall
const named=new Map();let kind0=null;const hx=(r,g,b)=>Math.round(r*255)<<16|Math.round(g*255)<<8|Math.round(b*255);
const label=(r,g,b,w)=>{const K=A.LOOK;if(!K||!K.kind)return[r,g,b];if(!kind0){kind0=K.kind;K.kind=function(h){const k=named.get(h);return k===undefined?kind0.apply(this,arguments):k}}
 const k=w?kind0.call(K,hx(w[0],w[1],w[2])):7,f=w?255:40;r=Math.round(r*f)/f;g=Math.round(g*f)/f;b=Math.round(b*f)/f;let h=hx(r,g,b);if(w&&h===hx(w[0],w[1],w[2]))return[r,g,b];for(let i=0;i<3&&!named.has(h)&&kind0.call(K,h);i++){b=Math.min(1,b+1/255);h=hx(r,g,b)}if(named.size<6000)named.set(h,k);return[r,g,b]};
const SLIDE=[[0,0],[.3,0],[-.3,0],[0,.3],[.6,0],[-.6,0],[.35,.35],[-.35,.35],[0,.6],[0,-.4],[1,0],[-1,0],[.7,.5],[-.7,.5],[1.4,0],[-1.4,0],[.15,0],[-.15,0],[.45,0],[-.45,0],[.8,0],[-.8,0],[.15,.45],[-.15,.45],[0,.9],[0,-.8],[1.2,0],[-1.2,0]];
A.holeVerts=function(o,x,y,z,s,hex,dark){const M=o.m4?o.m4.elements:null,bx=M?M[12]:o.x,by=M?M[13]:o.y,bz=M?M[14]:o.z,C=o.c===undefined?Math.cos(o.yaw||0):o.c,S=o.s===undefined?Math.sin(o.yaw||0):o.s;
 const rx=x-bx,rz=z-bz;let px=rx*C-rz*S,py=y-by,pz=rx*S+rz*C;const side=o.hx-Math.abs(px)<o.hz-Math.abs(pz),n=[side?Math.sign(px)||1:0,0,side?0:Math.sign(pz)||1];
 if(A.meshRay&&o.geo&&M){const wx=n[0]*C+n[2]*S,wz=-n[0]*S+n[2]*C,t=A.meshRay(x+wx*2.5,y,z+wz*2.5,-wx,0,-wz,o,4,_hn);if(t<0)return null;px+=n[0]*(2.5-t);pz+=n[2]*(2.5-t);if(side?Math.abs(px)<o.hx-.7:Math.abs(pz)<o.hz-.7)return null;if(_hn.x*n[0]+_hn.z*n[2]>.5&&Math.abs(_hn.y)<.6){n[0]=_hn.x;n[1]=_hn.y;n[2]=_hn.z}}
 else if(side)px=n[0]*o.hx;else pz=n[2]*o.hz;
 const ul=hyp(n[0],n[2])||1,U=[n[2]/ul,0,-n[0]/ul],W=[n[1]*U[2]-n[2]*U[1],n[2]*U[0]-n[0]*U[2],n[0]*U[1]-n[1]*U[0]],out=[],K=13,sd=Math.abs(x*3.7+z*5.3+y*9.1),h=(i,j)=>{const q=Math.sin(sd+i*127.1+j*311.7)*43758.5453;return q-Math.floor(q)};
 _c.setHex(hex);let chip=false,B=[_c.r,_c.g,_c.b];const w0=wallAt(o,px,py,pz,n,U,W,3);
 if(w0){if(w0.col)B=w0.col;let at=null;for(const f of[1,.75,.55,.38,.28]){const r=.56*s*f+.3*Math.min(1,1.4*s*f)+(f<.5?.05:.15);at=SLIDE.find(q=>{for(let i=0;i<12;i++){const a=i/12*TAU;if(!w0(q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r))return false}return w0(q[0],q[1])});if(at){s*=f;break}}
  if(!at){const c=q=>{for(let i=0;i<8;i++)if(!w0(q[0]+Math.cos(i*.785)*.13,q[1]+Math.sin(i*.785)*.13))return false;return w0(q[0],q[1])};at=SLIDE.find(c)||w0.here()&&SLIDE.find(c);if(!at)return null;s=.2;chip=true} // no room: a chip, so a hit never looks like a miss
  for(let i=0;i<2;i++){const V=i?W:U;px+=V[0]*at[i];py+=V[1]*at[i];pz+=V[2]*at[i]}px+=n[0]*w0.base;py+=n[1]*w0.base;pz+=n[2]*w0.base;w0.at=at}
 const P=(u,v,d)=>[px+U[0]*u+W[0]*v+n[0]*d,py+U[1]*u+W[1]*v+n[1]*d,pz+U[2]*u+W[2]*v+n[2]*d],red=B[0]>B[1]*1.45,own=red&&!!(A.LOOK&&A.LOOK.kind),mk=own?[.46,.30,.255]:red?[.33,.125,.085]:[(B[0]*1.5+.3*.5)/2,(B[1]*1.5+.28*.5)/2,(B[2]*1.5+.24*.5)/2];
 const tri=(a,b,c,k,g,nx,C=B)=>{const Q=[a,b,c];for(let i=0;i<3;i++){const q=Q[i],e=k.length?k[i]:k;out.push([q[0],q[1],q[2],nx[0],nx[1],nx[2],...label(Math.min(1,C[0]*e+g),Math.min(1,C[1]*e+g*.95),Math.min(1,C[2]*e+g*.88),C===B?B:null)])}};
 const r=[];for(let i=0;i<K;i++){const a=i/K*TAU+(h(i,1)-.5)*.3,j=.72+.5*h(i,2);r.push([Math.cos(a),Math.sin(a)*.88,.34*s*(.8+.4*h(i,3)),.56*s*j])}
 // the bare patch: its rim wanders 15 to 25 cm outside the hole; courses are cut off at the rim
 const M0=18,rim=[];for(let i=0;i<M0;i++)rim.push(.56*s+(own?.07+.07*h(i,21):.1+.24*h(i,21)*(i%3?1:.5))*Math.min(1,1.4*s));const Ra=a=>{const q=((a/TAU+1)%1)*M0,i=Math.floor(q)%M0,f=q-Math.floor(q);return rim[i]*(1-f)+rim[(i+1)%M0]*f},cut=(u,v)=>{const l=hyp(u,v)||1e-4,R=Ra(Math.atan2(v,u));return l>R?[u*R/l,v*R/l]:[u,v]},Pc=(u,v)=>{const q=cut(u,v);return P(q[0],q[1],.032)};
 const cw=red?.26:.36,ch=red?.083:.18,jt=red?.013:.018,ro=.56*s+.34,in0=.3*s,jc=own?[.56,.51,.41]:mk,jk=own?1:.56;if(!chip)for(let j=-Math.ceil(ro/ch);j<ro/ch;j++){const v0=j*ch,v1=v0+ch-jt;
  for(let i=-Math.ceil(ro/cw)-1;i<=ro/cw;i++){const u0=(i+(j&1)*.5)*cw,u1=u0+cw,um=(u0+u1)/2,l=hyp(um,v0+ch/2);if(hyp(Math.max(0,Math.abs(um)-cw/2),Math.max(0,Math.abs(v0+ch/2)-ch/2))>Ra(Math.atan2(v0+ch/2,um))||l+cw*.55<in0)continue;const k=own?.86+.28*h(i+50,j+70):.78+.4*h(i+50,j+70),a=Pc(u0,v0),b=Pc(u1-jt,v0),c=Pc(u1-jt,v1),e=Pc(u0,v1);tri(a,b,c,k,0,n,mk);tri(a,c,e,k,0,n,mk);
   const f=Pc(u0,v1+jt),g=Pc(u1,v1+jt),c2=Pc(u1,v1);tri(e,c2,g,jk,0,n,jc);tri(e,g,f,jk,0,n,jc);if(l<ro-.05){const b2=Pc(u1,v0);tri(b,b2,c2,jk,0,n,jc);tri(b,c2,c,jk,0,n,jc)}}}
 for(let i=0;i<K;i++){const A0=r[i],B0=r[(i+1)%K],q=(R,k,d)=>P(R[0]*R[k],R[1]*R[k],d),up=(A0[1]+B0[1])/2,nu=[n[0]-W[0]*up*.5,n[1]-W[1]*up*.5,n[2]-W[2]*up*.5];
  tri(P(0,0,.05),q(A0,2,.06),q(B0,2,.06),dark?.07:.08,.002,n,mk); // the hole
  const k1=(dark?.3:.46)-.14*up+.12*h(i,5);tri(q(A0,2,.06),q(A0,3,.04),q(B0,3,.04),k1*(own?4.5:1),.004,nu,mk);tri(q(A0,2,.06),q(B0,3,.04),q(B0,2,.06),k1*.9*(own?4.5:1),.004,nu,mk)} // broken core, its upper side in shade
 // a soft stain: dust and soot run down, darkest under the patch, gone at its edges
 {const top=-(.56*s+.1),len=.34+.24*h(3,60),hw=.3*s+.1,row=[[0,.9,.56],[.35,.8,.64],[.7,.55,.82],[1,.3,1]],ok=!w0||w0(w0.at[0],w0.at[1]+top-len-.05)&&w0(w0.at[0]-hw,w0.at[1]+top-len*.6)&&w0(w0.at[0]+hw,w0.at[1]+top-len*.6);if(ok)for(let m=0;m<3;m++)for(let e=-2;e<2;e++){const V=(m,e)=>{const R=row[m],x=e/2*hw*R[1]+(Math.abs(e)<2?.05*(h(m,e+64)-.5):0);return[P(x,top+(m?0:.12)-len*R[0],.02),Math.abs(e)===2?1:R[2]+(1-R[2])*Math.abs(e)*.35]},a=V(m,e),b=V(m,e+1),c=V(m+1,e+1),f=V(m+1,e);tri(a[0],b[0],c[0],[a[1],b[1],c[1]],0,n);tri(a[0],c[0],f[0],[a[1],c[1],f[1]],0,n)}}
 // both ways round, so it shows whatever the order of the corners
 const f=out.length;for(let i=0;i<f;i+=3){const[a,b,c]=[out[i],out[i+1],out[i+2]],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];if((uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]<0){out[i+1]=c;out[i+2]=b}}
 return out};
{let g=null;A.rockGeo=()=>{if(!g){g=rock();g.deleteAttribute('color');if(g.attributes.uv)g.deleteAttribute('uv')}return g}}
A.holeCol=o=>{if(!o.geo)return 0x9a9284;colours(o);return o.dbC&&o.dbC.length?o.dbC[0]:0x9a9284};
})(window.AH);
