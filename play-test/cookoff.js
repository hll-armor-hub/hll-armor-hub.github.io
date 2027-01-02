// Ammunition cook-off: the second way a tank dies, beside the turret being blown off. The charges inside catch fire: smoke first, then jets of
// flame out of the hatches that surge and sink, rounds crackling and popping at random, sparks, the odd bigger bang, then it burns down.
// Works for every tank by itself: it finds the hatches from A.HATCH (commander.js) and the tank's own measurements, and drops a ray on the model to
// get the exact roof height. A tank can name its own openings with v.vents:[[x,z,'t'|'h',strength],...] ('t' turret frame, 'h' hull frame), nothing needs it.
// All numbers are in A.COOK; the same ones are in unreal/cook-off.md, keep them equal.
// Also here: the soft fire and smoke particles, the glow on the ground and the one fire light, which white phosphorus (wp.js) uses too (A.fireFx).
// Hooks: units.js asks A.cook.pick / start / busy, ui.js calls A.cook.replay / replayEnd for the kill cam. It runs from A.updateSmokes.
(function(A){'use strict';const T=window.THREE;
const C=A.COOK={
 toss:0.3,cook:0.4,          // how a tank dies: turret blown off at once, ammunition burns; the rest just stops and smokes
 casemate:0.5,forced:0.5,    // no turret to throw: chance that it burns. forced (fire reached the ammunition, HE on an APC): chance it burns rather than throws
 delay:[0.8,4.5],            // s of smoke before the charges catch
 jets:[7,13],                // s of jets
 die:[3,5],                  // s of burning down
 rise:0.6,                   // s for a jet to reach full height
 height:[5,10],             // m, flame height of the main hatch at full surge for a 75 mm tank (times power)
 surgeEvery:[1.1,3],surge:[0.7,1.8], // s between surges, s each lasts
 popSlow:3.5,popFast:[14,26],cluster:[0.5,1.5],clusterEvery:[0.8,2.2], // rounds a second between clusters and in one, s a cluster lasts, s between
 tracer:0.12,                // chance a round that pops flies off as a streak
 bangEvery:[3,7],            // s between bigger bangs
 finale:0.15,                // chance the turret still goes at the end of the jets
 bail:0.75,bailBurn:0.45,    // chance some of the crew get out, chance each of them is on fire
 holdMax:22};                // s after death the wreck may stay for the fire to finish
// one wind for all smoke in a match, by the map, so every player's drifts the same way
let wK='',wA=0;const wang=()=>{const k=String(A.mapKey||'');if(k!==wK){wK=k;let h=7;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))%6283;wA=h/1000}return wA};
A.windK=k=>({get x(){return Math.cos(wang())*k},get z(){return Math.sin(wang())*k}});
const R=(a,b)=>a+Math.random()*(b-a),rr=a=>R(a[0],a[1]),cl=(x,a,b)=>x<a?a:x>b?b:x,H=(x,z)=>A.H?A.H(x,z):0;
const camD=(x,z)=>{const c=A.camPos;return c?Math.hypot(c.x-x,c.z-z):60};
// s: puffs for guns, shells, dust and white phosphorus; e: for the clouds of smoke grenades and smoke shells (nades.js)
const CAP={low:{s:280,e:280,n:130,far:450,glow:3,light:0},med:{s:280,e:280,n:300,far:450,glow:6,light:1},high:{s:280,e:280,n:460,far:450,glow:8,light:1}};
let Q=CAP.med,scene=null,mesh=null,light=null,glows=[],L=[],S=[],list=[],rep=null,wind={x:0.5,z:0.2};const more=[],E=[],D=[];let en=0;
const st=A.cookStats={cook:0,toss:0,plain:0,pops:0,bangs:0,finale:0};

// ---------- picture: one draw call for all fire, smoke and sparks. Each particle is packed in its instance matrix ----------
// column 0: place, size; 1: speed, stretch; 2: colour, opacity; 3: sprite, turn, how solid it is (0 pure light, 1 smoke), heat
const VS=`uniform vec3 sun;varying vec4 vQ;varying vec3 vN;varying vec2 vU;varying vec4 vC;varying vec3 vK;varying float vL;
#include <fog_pars_vertex>
void main(){vec4 a=instanceMatrix[0],b=instanceMatrix[1],d=instanceMatrix[3];vC=instanceMatrix[2];vK=vec3(d.z,d.w,d.x);
 vec4 mvPosition=viewMatrix*vec4(a.xyz,1.);vec2 v=(viewMatrix*vec4(b.xyz,0.)).xy;float l=length(v),s=b.w*min(1.,l*.25);vec2 up=l>.01&&b.w>0.?v/l:vec2(sin(d.y),cos(d.y));
 vec2 p=position.xy;vU=(p+.5+vec2(mod(d.x,2.),floor(d.x*.5)))*.5;vec2 o=vec2(up.y,-up.x)*p.x*a.w+up*p.y*a.w*(1.+s);vL=o.y/a.w+.5;mvPosition.xy+=o;vN=(viewMatrix*vec4(sun,0.)).xyz;
 vQ=vec4(o/a.w*2.,d.w<-.5?(a.y+dot(viewMatrix[1].xy,o)-b.y)/max(.3,a.w*.13):9.,d.w<-.5?b.x:0.);
 vC.a*=smoothstep(2.,7.,-mvPosition.z); // thins out right in front of the camera, so it never blinds a sight
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`,FS=`uniform sampler2D map;uniform float day;varying vec4 vQ;varying vec3 vN;varying vec2 vU;varying vec4 vC;varying vec3 vK;varying float vL;
#include <common>
#include <fog_pars_fragment>
void main(){vec4 q=texture2D(map,vU);float m=q.r;if(vK.y<-.5)m*=smoothstep(0.,1.,vQ.z)*smoothstep(vQ.w-.6,vQ.w+.05,q.g+.05);float a=min(m*vC.a,.96);if(a<.004)discard;float f=0.;
 #ifdef USE_FOG
 f=smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 vec3 c=vC.rgb;if(vK.y<-.5){float z=sqrt(max(0.,1.-min(1.,dot(vQ.xy,vQ.xy)))),w=clamp(dot(vec3(vQ.xy,z),vN)*.5+.5,0.,1.);c*=day*(.52+.5*w+.18*(q.g-.5));}else if(vK.x>.9&&vK.y<=0.)c*=day*(.46+.42*vL+.5*q.g);if(vK.y>0.){float h=clamp(m*1.5-.35,0.,1.)*vK.y;c=mix(c,vec3(1.,.93,.62),h*h);c*=1.+h*.5;}
 #ifdef USE_FOG
 c=mix(c,fogColor,f*vK.x);
 #endif
 a*=1.-f*(1.-vK.x*.5);gl_FragColor=vec4(c*a,a*vK.x);}`;
// four ragged puffs, drawn once
function sprites(){const N=64,S=N*2,d=new Uint8Array(S*S*4),g=[];const n2=(s,x,y)=>{const h=(i,j)=>{const q=Math.sin(i*127.1+j*311.7+s*74.7)*43758.5453;return q-Math.floor(q)},i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
 for(let k=0;k<4;k++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+0.5)/N*2-1,v=(y+0.5)/N*2-1,r=Math.hypot(u,v),n=n2(k,x/13,y/13)*0.55+n2(k+9,x/6,y/6)*0.3+n2(k+19,x/3,y/3)*0.15;
  let a=cl((1-r)*1.7-(n-0.32)*1.25*Math.min(1,r*2.2),0,1);a=a*a*(3-2*a)*cl((1-r)*8,0,1);const i=((y+(k>>1)*N)*S+x+(k%2)*N)*4;d[i]=d[i+2]=Math.round(a*255);d[i+1]=Math.round(255*cl((n-0.22)*1.9,0,1));d[i+3]=255}
 const t=new T.DataTexture(d,S,S,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t}
let tex=null;
function build(sc){dispose();scene=sc;if(A.HEADLESS||!sc||!T)return;Q=CAP[A.sel&&A.sel.q]||CAP.med;tex=tex||sprites();
 const mat=new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{map:{value:null},day:{value:1},sun:{value:new T.Vector3(.4,.8,.4)}}]),vertexShader:VS,fragmentShader:FS,fog:true,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation});
 mat.uniforms.map.value=tex;mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,Q.n+170+Q.s+Q.e);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=4;sc.add(mesh);
 // light on the ground: a soft disc that follows the terrain, set down once per fire
 const gm=()=>new T.ShaderMaterial({uniforms:{c:{value:new T.Color()},k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float k;void main(){float r=max(0.,1.-length(u));gl_FragColor=vec4(c*k*r*r*(.6+.9*r*r),1.);}',transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 for(let i=0;i<Q.glow;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1,12,12),gm());m.visible=false;m.frustumCulled=false;m.renderOrder=2;sc.add(m);glows.push({m,own:null})}
 if(Q.light){light=new T.PointLight(0xff9a40,0,40,1.5);sc.add(light)}} // always in the scene, so it never forces the shaders to be rebuilt
function dispose(){if(mesh){if(mesh.parent)mesh.parent.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null}for(const g of glows){if(g.m.parent)g.m.parent.remove(g.m);g.m.geometry.dispose();g.m.material.dispose()}glows=[];if(light&&light.parent)light.parent.remove(light);light=null;L=[];S=[];list=[];rep=null}
// k: 0 fire, 1 smoke, 2 spark
function add(k,x,y,z,vx,vy,vz,life,s0,s1,a,r,g,b,heat,grav,str){if(!mesh)return;let sm=0;for(const p of L)if(p.k===1)sm++;if(k===1){if(sm>=170)return}else if(L.length-sm>=Q.n)L.splice(L.findIndex(p=>p.k!==1),1); // smoke has its own room, as much on every level
 L.push({k,x,y,z,vx,vy,vz,t:0,life,s0,s1,a,r,g,b,heat:heat||0,grav:grav||0,str:str||0,sp:Math.random()*4|0,rot:Math.random()*6.28,d:0})}
// a puff of any smoke or dust that isn't a burning tank's: guns, shells, engines, phosphorus. Never crowds out the fires. false: no pictures here
function puff(x,y,z,vx,vy,vz,life,s0,s1,a,r,g,b){if(!mesh)return false;if(camD(x,z)>Q.far*1.6)return true;if(S.length>=Q.s)S.shift();
 S.push({k:1,x,y,z,vx,vy,vz,t:0,life,s0,s1,a,r,g,b,heat:0,grav:0,str:0,sp:Math.random()*4|0,rot:Math.random()*6.28,d:0});return true}
// one puff of a standing cloud, for this picture only
function put(x,y,z,s,a,r,g,b,sp,rot,tear,gy){if(en>=Q.e)return;const p=E[en]||(E[en]={k:9,vx:0,vy:0,vz:0,str:0,heat:0,t:0,life:1});en++;p.x=x;p.y=y;p.z=z;p.s0=s;p.a=a;p.r=r;p.g=g;p.b=b;p.sp=sp;p.rot=rot;if(gy===undefined){p.heat=p.vx=p.vy=0}else{p.heat=-1;p.vx=tear;p.vy=gy}}
// the map's sun, for clouds and who else asks
let sunS=null;const sunV=T&&new T.Vector3(.4,.8,.4);function sunDir(){if(scene&&sunS!==scene){sunS=scene;let b=null;scene.traverse(o=>{if(o.isDirectionalLight&&(!b||o.intensity>b.intensity))b=o});if(b){sunV.copy(b.position);if(b.target)sunV.sub(b.target.position);if(sunV.lengthSq()<1e-6)sunV.set(.4,.8,.4);sunV.normalize()}}return sunV}
const fire=(x,y,z,vx,vy,vz,life,s0,s1,a,heat)=>{const k=Math.random();add(0,x,y,z,vx,vy,vz,life,s0,s1,a,1,0.34+k*0.2,0.05+k*0.06,heat===undefined?1:heat,0,0.35)};
const smoke=(x,y,z,vx,vy,vz,life,s0,s1,a,c)=>add(1,x,y,z,vx,vy,vz,life,s0,s1,a,c*1.04,c,c*0.95);
const spark=(x,y,z,vx,vy,vz,life,s)=>add(2,x,y,z,vx,vy,vz,life,s,s*0.5,1,1,0.72,0.3,1,9,3.2);
const m4=new Float32Array(16);
function draw(){if(!mesh)return;const c=A._cam||null,cp=c?c.position:A.camPos;en=0;for(const f of more)try{f(put)}catch(e){console.warn('smoke',e)}D.length=0;for(const p of L)D.push(p);for(const p of S)D.push(p);for(let i=0;i<en;i++)D.push(E[i]);mesh.visible=D.length>0;if(!D.length){mesh.count=0;return}
 mesh.material.uniforms.sun.value.copy(sunDir());mesh.material.uniforms.day.value=A.night&&A.night()?.34:1;if(cp)for(const p of D)p.d=(p.x-cp.x)**2+(p.y-cp.y)**2+(p.z-cp.z)**2;D.sort((a,b)=>b.d-a.d);const M=mesh.instanceMatrix.array;let n=0;
 for(const p of D){const u=p.t/p.life,i=n*16;let s=p.s0+(p.s1-p.s0)*(p.k===1?1-(1-u)*(1-u):u),a,r=p.r,g=p.g,b=p.b,so,h=p.heat;
  if(p.k===9){a=p.a;s=p.s0;so=1}else if(p.k===1){a=p.a*Math.min(1,p.t*3.5)*(1-u);so=1;if(!p.str&&!A.debrisOff){h=-1;if(!(p.gn-->0)){p.gn=9;p.gy=H(p.x,p.z)}}}else if(p.k===2){a=u<0.6?1:(1-u)/0.4;so=0}else{a=p.a*Math.min(1,u*10+0.4)*(1-u*u);h*=1-u*0.9;g*=1-u*0.45;b*=1-u;const q=1-u*0.35;r*=q;so=0.45}
  M[i]=p.x;M[i+1]=p.y;M[i+2]=p.z;M[i+3]=s;if(p.k===1&&h<0){M[i+4]=u>.45?(u-.45)*.85:0;M[i+5]=p.gy}else{M[i+4]=p.vx;M[i+5]=p.vy}M[i+6]=p.vz;M[i+7]=p.str;M[i+8]=r;M[i+9]=g;M[i+10]=b;M[i+11]=a;M[i+12]=p.sp;M[i+13]=p.rot+u*(p.sp-1.5)*0.6;M[i+14]=so;M[i+15]=h;n++}
 mesh.count=n;mesh.instanceMatrix.needsUpdate=true}
function move(dt,L){for(let i=L.length-1;i>=0;i--){const p=L[i];p.t+=dt;if(p.t>=p.life){L.splice(i,1);continue}
  if(p.k===2){p.vy-=p.grav*dt;if(p.y<H(p.x,p.z)+0.05&&p.vy<0){p.vy*=-0.3;p.vx*=0.5;p.vz*=0.5}}else{const d=1-Math.min(0.9,dt*(p.k===1?0.7:1.5));p.vx=p.vx*d+wind.x*(1-d)*1.6;p.vz=p.vz*d+wind.z*(1-d)*1.6;p.vy*=1-dt*(p.k===1?0.22:0.9)}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}}
// a glow on the ground at x,z with radius r; returns the handle, set h.k each frame (0 frees it), nearest fires win when there are too many
function glowAt(own,x,z,r,col){let g=glows.find(q=>!q.own);if(!g){let bd=camD(x,z);for(const q of glows){const d=camD(q.x,q.z);if(d>bd){bd=d;g=q}}if(!g)return null;if(g.own)g.own.glow=null}
 g.own=own;g.x=x;g.z=z;g.r=r;const P=g.m.geometry.attributes.position;for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){const X=x+(i/6-1)*r,Z=z+(j/6-1)*r;P.setXYZ(j*13+i,X,H(X,Z)+0.14,Z)}P.needsUpdate=true;g.m.material.side=T.DoubleSide;g.m.material.uniforms.c.value.setHex(col);g.m.material.uniforms.k.value=0;g.m.visible=true;return g}
function glowSet(g,own,k,day){if(!g||g.own!==own)return;if(k<=0){g.own=null;g.m.visible=false;own.glow=null}else g.m.material.uniforms.k.value=k*(A.night&&A.night()?1:day||0.3)}
// the one light goes to whatever burns brightest near the camera this frame
let want=null;function askLight(x,y,z,k,col,reach,day){if(!light)return;const d=camD(x,z);if(d>240)return;if(!(A.night&&A.night()))k*=day||0.45;const v=k/(1+d/40);if(!want||v>want.v)want={v,x,y,z,k,col,reach}}
function lightTick(){if(!light)return;const w=want;want=null;if(!w){light.intensity=0;return}light.position.set(w.x,w.y,w.z);light.color.setHex(w.col);light.distance=w.reach;light.intensity=w.k*R(0.8,1.1)}

// ---------- the openings ----------
const ray=T&&new T.Raycaster(),_v=T&&new T.Vector3(),_d=T&&new T.Vector3(),_n=T&&new T.Vector3();
function vents(t){const v=t.v,Z=t.Z,tu=t.tu,W=v.dim.W,LL=v.dim.L,out=[];let V=v.vents;
 if(!V){const h=A.HATCH&&A.HATCH[t.key]||[0,-v.tur.l*0.12],w=v.tur.w*0.24;V=[[h[0],h[1],'t',1]];
  // the second roof hatch sits across the turret from the commander's; small turrets have one opening
  if(v.tur.w>1.3)V.push([Math.abs(h[0])>0.12?-h[0]:w,h[1]*0.6+0.05,'t',0.75]);
  if(!v.wheels&&!v.apc)V.push([-W*0.2,LL*0.27,'h',0.5],[W*0.2,LL*0.27,'h',0.5]);else V.push([0,-LL*0.2,'h',0.6])}
 t.mesh.updateMatrixWorld(true);
 for(const [x,z,f,k] of V){const o=f==='t'&&tu?tu:t.mesh,top=f==='t'?v.tur.h:Z.turY;_v.set(x,top+3,z);o.localToWorld(_v);_d.set(0,-1,0).transformDirection(o.matrixWorld);let y=null;
  try{ray.set(_v,_d);ray.near=0;ray.far=5;const hit=ray.intersectObject(o,true).find(q=>q.object!==t.marker);if(hit&&hit.distance<4.4)y=hit.point.clone()}catch(e){}
  const p=y||o.localToWorld(new T.Vector3(x,top,z));_n.set(0,1,0).transformDirection(o.matrixWorld);
  const lean=f==='t'?0.06:0.22;_d.set(Math.sign(x)*lean,0,f==='h'?0.12:0).transformDirection(o.matrixWorld).multiplyScalar(lean); // hull hatches blow outward a little
  out.push({p,n:_n.clone().add(_d).normalize(),w:k*R(0.8,1.1),s:0,tu:f==='t'})}
 return out}
const pick=t=>{const r=Math.random(),cas=t.v.casemate||!t.tu&&!A.HEADLESS;let k;if(t._forceCook)k=cas||r<C.forced?'cook':'toss';else if(cas)k=r<C.casemate?'cook':'';else k=r<C.toss?'toss':r<C.toss+C.cook?'cook':'';st[k||'plain']++;return k};
function make(t,fast){const cal=t.v.cal||40,pow=t.v.apc?0.55:cl(0.5+cal/150,0.6,1.35),B={t,m:t.mesh,T:0,pow,delay:fast?0.4:rr(C.delay),jets:rr(C.jets),die:rr(C.die),hgt:rr(C.height),lv:0,surgeT:0,surge:0,popT:0,clT:rr(C.clusterEvery),cl:0,clR:0,bangT:rr(C.bangEvery),
  finale:!fast&&!t.v.casemate&&!t.v.apc&&Math.random()<C.finale,em:0,sm:0,on:false,done:false,glow:null,lit:0};B.end=B.delay+B.jets+B.die;return B}
function start(t){const B=make(t);t.brew=B;list.push(B);const b0=A.crewQ?A.crewQ.length:0;
 // the crew get out while it only smokes; bailOut (called by A.kill right after) handles the rest
 t.brewBail=b0;return B}
{const bo=A.bailOut;if(bo)A.bailOut=function(t){if(!t.brew)return bo.apply(this,arguments);if(Math.random()>C.bail)return;const n0=A.crewQ.length;for(let i=0;i<9&&A.crewQ.length===n0;i++)bo.call(this,t);
 for(let i=n0;i<A.crewQ.length;i++){const q=A.crewQ[i];q.at=A.time+R(0.4,1)*t.brew.delay+(i-n0)*0.4;q.burn=q.at-A.time>t.brew.delay*0.7&&Math.random()<C.bailBurn*1.6}}} // the last ones out are the ones on fire
// the kill burst of a tank that will cook off: its square smoke puffs become soft ones
let softOn=false;{const f0=A.fx;A.fx=function(k,x,y,z,vx,vy,vz,life,size,grow){if(softOn&&mesh&&(k==='dark'||k==='smoke'))return void smoke(x,y,z,vx*0.6,vy,vz*0.6,life*0.8,size*0.7,(grow||1)*0.9,0.5,0.1);return f0.apply(this,arguments)}}
function soft(fn){softOn=true;try{fn()}finally{softOn=false}}
const busy=t=>!!(t&&t.brew&&!t.brew.done&&t.deadT<C.holdMax);

// ---------- sound ----------
const at=p=>({x:p.x,y:p.y,z:p.z}),clip=(k,p,v,d,r)=>!!(window.SFX&&SFX.clip&&SFX.clip(k,at(p),v,d,r));
let sndT=0,sndN=0;const room=()=>{if(A.time-sndT>1||A.time<sndT){sndT=A.time;sndN=0}return sndN++<30}; // over all burning tanks together
// ---------- one burning tank ----------
function pop(B,big){const V=B.V,o=V[Math.random()*V.length|0],p=o.p,d=camD(p.x,p.z);st.pops++;if(room())clip('cook_pop',p,R(0.5,1.3),420,R(0.85,1.3));if(d>Q.far)return;
 const n=big?22:5+(Math.random()*7|0);for(let i=0;i<n;i++)spark(p.x,p.y+0.2,p.z,o.n.x*5+R(-5,5),R(4,big?16:11),o.n.z*5+R(-5,5),R(0.4,1.1),R(0.09,0.16));
 add(0,p.x,p.y+0.5,p.z,0,2,0,0.09,1.1,1.7,0.9,1,0.85,0.55,1);
 if(Math.random()<C.tracer){const a=R(0,6.283),e=R(0.25,1.3),s=R(35,70);add(2,p.x,p.y+0.3,p.z,Math.cos(a)*Math.cos(e)*s,Math.sin(e)*s,Math.sin(a)*Math.cos(e)*s,R(0.7,1.5),0.16,0.12,1,1,0.6,0.25,1,9,9)}}
function bang(B){st.bangs++;const o=B.V[0],p=o.p;B.surge=1.5;B.surgeT=R(0.6,1.1);for(let i=0;i<3;i++)clip('cook_pop',p,1.25,500,R(0.7,0.85));for(let i=0;i<3;i++)pop(B,i===0);if(camD(p.x,p.z)<Q.far){if(A.fireball)A.fireball.ball(p.x,p.y+0.9,p.z,A.BOOM.bang*B.pow);for(let i=0;i<(A.fireball?3:9);i++)fire(p.x,p.y+0.4,p.z,R(-4,4),R(3,9),R(-4,4),R(0.4,0.75),0.8,R(2.2,3.6)*B.pow,0.8);for(let i=0;i<4;i++)smoke(p.x,p.y+1.5,p.z,R(-2,2),R(2,5),R(-2,2),R(3,4.5),1.2,3.8,0.6,0.09)}
 A.shake=Math.max(A.shake||0,0.25*Math.max(0,1-camD(p.x,p.z)/70))}
function step(B,dt,share){B.T+=dt;const t=B.t,far=Q.far;if(!B.V)B.V=vents(t);const V=B.V,c=V[0].p,d=camD(c.x,c.z),lod=d>far?0:share*(d>far*0.45?0.55:1),hot=lod*Math.min(1.5,Q.n/300),x=B.T-B.delay;
 const G=B.glow;
 if(x<0){ // smoke from every opening, thin and pale at first, then thick and black
  const k=B.T/B.delay;B.sm+=dt*(5+16*k)*lod;while(B.sm>1){B.sm--;const o=V[Math.random()*V.length|0];smoke(o.p.x+R(-0.1,0.1),o.p.y+0.05,o.p.z+R(-0.1,0.1),o.n.x*2+R(-0.3,0.3),R(1.5,2.5)+k*2.5,o.n.z*2+R(-0.3,0.3),R(2.2,3.6),0.35,1.3+k*1.4,0.35+k*0.4,0.42-k*0.32)}
  if(k>0.55&&Math.random()<dt*6*lod){const o=V[0];fire(o.p.x,o.p.y,o.p.z,0,R(1,2.5),0,0.3,0.3,0.7,0.8);if(Math.random()<0.4)pop(B)}return}
 if(!B.on){B.on=true;clip('cook_light',c,0.6,700);if(A.chatterEvent)A.chatterEvent('boom',c.x,c.z);if(A.nightFlash)A.nightFlash(c.x,c.y,c.z,2.2,0.8);
  B.glow=glowAt(B,c.x,c.z,15*Math.sqrt(B.pow),0xff7a24);if(lod>0)for(const o of V)for(let i=0;i<5;i++)fire(o.p.x,o.p.y,o.p.z,o.n.x*4+R(-3,3),R(5,13),o.n.z*4+R(-3,3),R(0.35,0.6),0.6,2.4*o.w*B.pow,0.9)}
 const burn=x<B.jets,k=burn?Math.min(1,x/C.rise):Math.max(0,1-(x-B.jets)/B.die);
 if(burn){if((B.surgeT-=dt)<=0){if(B.surge>0.5){B.surge=0;B.surgeT=rr(C.surgeEvery)}else{B.surge=R(0.8,1.2);B.surgeT=rr(C.surge);for(const o of V)o.g=R(0.25,1);V[Math.random()*V.length|0].g=1;if(room())clip('cook_jet',c,0.32*Math.min(1,B.pow),600,R(0.9,1.1))}}
  if((B.bangT-=dt)<=0){B.bangT=rr(C.bangEvery);bang(B)}}
 else B.surge=0;
 // rounds going off, in clusters, thinning out as it burns down
 if((B.clT-=dt)<=0){if(B.clR){B.clR=0;B.clT=rr(C.clusterEvery)*(burn?1:1.6)}else{B.clR=rr(C.popFast);B.popT=0;B.clT=rr(C.cluster)}}
 if((B.popT-=dt)<=0){B.popT=-Math.log(1-Math.random())/Math.max(0.2,(B.clR||C.popSlow)*(burn?1:k));if(x>0.3&&B.T<B.end-0.5)pop(B)}
 // the jets
 let top=0;for(const o of V){const goal=k*(burn?0.42+0.58*B.surge*(o.g===undefined?1:o.g):0.4*k)*o.w;o.s+=(goal-o.s)*Math.min(1,dt*(goal>o.s?7:3.2));const s=o.s*R(0.88,1.06),h=B.hgt*B.pow*s;top=Math.max(top,h);if(lod<=0||s<0.03)continue;
  const sp=3+h*1.9,life=cl(h/sp*1.35,0.16,0.7);B.em+=dt*(24+34*s)*hot;let g=0;while(B.em>1&&g++<8){B.em--;const j=0.05+0.05*s,f=R(0.75,1.1)*sp;
   fire(o.p.x+R(-0.12,0.12),o.p.y+R(-0.05,0.25),o.p.z+R(-0.12,0.12),(o.n.x+R(-j,j))*f,o.n.y*f,(o.n.z+R(-j,j))*f,life*R(0.8,1.15),0.45+0.25*s,(0.8+1.25*s)*R(0.8,1.2)*B.pow,0.92)}
  B.sm+=dt*(2.6+4.2*s)*lod*(o===V[0]?1.4:0.6);while(B.sm>1){B.sm--;smoke(o.p.x+o.n.x*h*0.8+R(-0.4,0.4),o.p.y+h*R(0.55,0.95)+0.5,o.p.z+o.n.z*h*0.8+R(-0.4,0.4),R(-0.4,0.4),R(3,5.5),R(-0.4,0.4),R(3.5,6),1.1,R(3,5)*Math.sqrt(B.pow),0.72,R(0.04,0.1))}}
 B.lv+=(cl(top/7,0,1.3)-B.lv)*Math.min(1,dt*9);glowSet(G,B,Math.max(0.02,B.lv*R(0.5,0.66)));askLight(c.x+wind.x,c.y+1+top*0.35,c.z+wind.z,1.1+B.lv*2.3,0xff8a34,34+B.lv*16);
 if(!burn&&B.finale){B.finale=false;st.finale++;if(A.tanks.includes(t)&&t.tu&&!t.flyTur&&A.cookoff){A.cookoff(t);t.cookT=2;for(const o of V)if(o.tu){o.p.copy(t.pos);o.p.y+=t.Z.turY;o.w*=0.8}}}
 if(B.T>=B.end){B.done=true;if(B.glow)glowSet(B.glow,B,0)}}
function tick(dt){if(rep)return;const near=list.filter(B=>camD(B.t.pos.x,B.t.pos.z)<Q.far).length,share=Math.min(1.9,240/(105*Math.max(1,near)));
 for(let i=list.length-1;i>=0;i--){const B=list[i];if(B.done||A.tanks.indexOf(B.t)<0||B.t.alive){if(B.glow)glowSet(B.glow,B,0);B.done=true;list.splice(i,1);continue}
  if(A.HEADLESS){B.T+=dt;if(B.T>=B.end)B.done=true;continue}
  try{step(B,dt,share)}catch(e){console.warn('cook-off',e);B.done=true}}
 if(A.HEADLESS)return;move(dt,L);move(dt,S);draw();lightTick()}
// ---------- kill cam: the match stands still, so it plays a short burn of its own and puts everything back afterwards ----------
function replay(t,dt,boom){if(!mesh)return;if(!rep){rep={L,B:t.brew?make(t,true):null};L=[];for(const g of glows)g.m.material.uniforms.k.value=0}if(boom&&rep.B){step(rep.B,dt,1);move(dt,L)}move(dt,S);draw();lightTick()}
function replayEnd(){if(!rep)return;if(rep.B&&rep.B.glow)glowSet(rep.B.glow,rep.B,0);L=rep.L;rep=null;draw()}
// ---------- wiring ----------
{const us=A.updateSmokes;A.updateSmokes=function(dt){us.apply(this,arguments);try{tick(dt)}catch(e){console.warn('cook-off',e)}}} // loaded before wp.js, so its lights and particles are in place when wp runs
{const sm=A.startMatch;A.startMatch=function(m,team,veh,sc){try{const a=Math.random()*6.283;wind=A.windK(.9);build(sc||A.scene)}catch(e){console.warn('cook-off',e)}return sm.apply(this,arguments)}}
A.cook={soft,pick,start,busy,replay,replayEnd,get list(){return list}};
A.fireFx={sunDir,puff,more,smokeFull:()=>S.length>Q.s*.85,puffs:()=>[L.length,S.length,en],fire,smoke,spark,add,glowAt,glowSet,askLight,count:()=>L.length,get cap(){return Q.n}};
})(window.AH);
