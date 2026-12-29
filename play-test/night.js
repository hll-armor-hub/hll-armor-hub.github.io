// Night on the Vietnam maps: parachute flares that light the ground, red signal stars, fire that lights up the dark, and period night vision.
// Khe Sanh, 1968: the light that let people see was white, from mortar and hand-fired flares under parachutes. Red stars were signals; two went up
// just before the attack on Hill 861. Night vision was the first-generation Starlight scope, and infrared sights that need an infrared lamp.
// For other files: A.flareLight(), A.nv.on, A.nv.toggle(tank), A.nv.render(renderer,scene,camera,{sight,over}), A.nightFlash(x,y,z,strength,seconds), A.initNight, A.nightTick.
(function(A){
const T=window.THREE,r=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v;
let S=null;
const isNight=()=>!!(A.weather&&/night/.test(A.weather.name))&&!A.range;
A.flareLight=()=>S&&S.night?Math.min(1,S.k*1.6):0; // 0 in the dark, 1 with flares burning near the player
function soft(pow,core){const s=64,d=new Uint8Array(s*s*4);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const q=Math.hypot((x+0.5)/s*2-1,(y+0.5)/s*2-1),v=Math.min(1,Math.max(0,1-q*core)*1.6+Math.pow(Math.max(0,1-q),pow)*0.75),i=(y*s+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(v*255)}
 const t=new T.DataTexture(d,s,s,T.RGBAFormat);t.needsUpdate=true;t.magFilter=t.minFilter=T.LinearFilter;return t}
// ---------- flares ----------
const NF=3,PER=3,TRAIL=9,NR=3,STARS=5;
A.initNight=function(scene){S=null;if(A.HEADLESS)return;if(A.initShellLights)A.initShellLights(scene);if(A.era!=='vn')return;const night=isNight();
 S={scene,night,boom:new T.PointLight(0xff8a3c,0,420,1.4),fl:[],red:[],next:2.5,left:0,cx:0,cz:0,redT:r(6,14),t:0,dir:new T.Vector3(-0.5,0.8,0.3).normalize(),k:0,warmK:0,redK:0,hemi:null,sun:null,c:new T.Color()};
 scene.add(S.boom);for(const o of scene.children){if(o.isHemisphereLight&&!S.hemi)S.hemi=o;else if(o.isDirectionalLight&&!S.sun)S.sun=o}
 if(!night)return;S.sun.intensity=0;
 const glow=S.glow=soft(2.2,7),puff=S.puff=soft(1.3,1);const sp=(map,col,add,order)=>{const s=new T.Sprite(new T.SpriteMaterial({map,color:col,transparent:true,depthWrite:false,fog:false,blending:add?T.AdditiveBlending:T.NormalBlending}));s.visible=false;s.renderOrder=order;scene.add(s);return s};
 const cg=new T.SphereGeometry(1,10,4,0,Math.PI*2,0,Math.PI/2),cm=new T.MeshBasicMaterial({color:0xb9b39c,side:T.DoubleSide,fog:false});
 for(let i=0;i<NF;i++){const chute=new T.Mesh(cg,cm);chute.scale.set(3.4,2,3.4);chute.visible=false;scene.add(chute);
  S.fl.push({on:false,p:new T.Vector3(),g:sp(glow,0xfff4d8,true,6),chute,tr:Array.from({length:TRAIL},()=>({s:sp(puff,0xcfc8b4,false,5),a:9})),ti:0,tt:0,k:0})}
 for(let i=0;i<NR;i++)S.red.push({on:false,p:new T.Vector3(),st:Array.from({length:STARS},()=>({s:sp(glow,0xff2a18,true,6),v:new T.Vector3()}))})
 for(const f of S.fl){f.L=new T.PointLight(0xffeccb,0,400,1.7);scene.add(f.L)}}; // each flare lights its own pool of ground
// Flares come in volleys. Three rounds go up over one stretch of ground, burst, sink on their parachutes and burn out; then it is dark until the next volley.
const DARK=[24,34]; // seconds of real darkness between two volleys, long enough to need night vision
function volley(){const W=A.nightNet&&A.nightNet.who&&A.nightNet.who(),me=W||(A.player?A.player.pos:{x:0,z:0}),c=W?null:A._cam,H=A.HALF*0.9,P0=A.M&&A.M.points;let P=P0,x,z;S.n=(S.n||0)+1;
 if(S.n%3===0&&P&&(P=P.filter(p=>Math.hypot(p.x-me.x,p.z-me.z)<300)).length){const p=P[Math.random()*P.length|0];x=p.x;z=p.z} // every third volley hangs over a point nearby
 else{const a=c?Math.atan2(-c.matrixWorld.elements[8],-c.matrixWorld.elements[10])+r(-0.6,0.6):r(0,6.283),d=r(110,230);x=me.x+Math.sin(a)*d;z=me.z+Math.cos(a)*d}
 S.cx=cl(x,-H,H);S.cz=cl(z,-H,H);S.a=r(0,6.283);S.left=PER;S.next=0}
// a round goes up from the ground, bursts high up and comes down slowly on its parachute, swinging and trailing smoke
function launch(f,i){const H=A.HALF*0.95,a=S.a+i*2.094+r(-0.4,0.4),d=r(70,140),x=cl(S.cx+Math.cos(a)*d,-H,H),z=cl(S.cz+Math.sin(a)*d,-H,H);
 f.on=true;f.up=2.6;f.x=x;f.z=z;f.gy=A.H(x,z);f.top=f.gy+r(95,135);f.life=f.max=r(24,29);f.vy=r(2.2,3);f.wx=r(-1.6,1.6);f.wz=r(-1.6,1.6);f.ph=r(0,6);f.sw=r(5,10);f.k=0;f.age=0;f.p.set(x,f.gy,z);for(const q of f.tr){q.a=9;q.s.visible=false}
 if(A.nightNet&&A.nightNet.tell)A.nightNet.tell([x,z,f.top-f.gy,f.max,f.vy,f.wx,f.wz,f.ph,f.sw]);
 if(window.SFX)SFX.clip('mortar',f.p,0.22,900)}
A.nightFlares=()=>S&&S.night?S.fl.filter(f=>f.on).map(f=>[f.x,f.z]):null;
// a flare the host sent up
A.nightFlare=a=>{const f=S&&S.night&&S.fl.find(q=>!q.on);if(!f)return;launch(f,0);[f.x,f.z]=a;f.gy=A.H(f.x,f.z);f.top=f.gy+a[2];f.life=f.max=a[3];[f.vy,f.wx,f.wz,f.ph,f.sw]=a.slice(4);f.p.set(f.x,f.gy,f.z)};
function flares(dt,cam){let sx=0,sy=0,sz=0,sum=0,burn=0;
 for(const f of S.fl){f.L.intensity=0;for(const q of f.tr)if(q.a<8){q.a+=dt;const u=q.a/8;q.s.visible=u<1;q.s.scale.setScalar(3+u*13);q.s.position.x+=1.2*dt;q.s.material.opacity=0.32*(1-u)*(1-u)*(0.25+0.75*f.k)}
  if(!f.on)continue;f.age+=dt;let size,bright;
  if(f.up>0){f.up-=dt;const u=1-Math.max(0,f.up)/2.6;f.p.set(f.x,f.gy+(f.top-f.gy)*(1-(1-u)*(1-u)),f.z);size=5;bright=0.7;f.g.material.color.setHex(0xffc070);f.chute.visible=false}
  else{f.life-=dt;if(f.life<=0||f.p.y<f.gy+12){f.on=false;f.k=0;f.g.visible=f.chute.visible=false;continue}
   f.x+=f.wx*dt;f.z+=f.wz*dt;f.top-=0;const w=f.age*0.9+f.ph;f.p.set(f.x+Math.sin(w)*f.sw,f.p.y-f.vy*dt,f.z+Math.cos(w*0.83)*f.sw*0.8);
   const lit=Math.min(1,(f.max-f.life)*1.6),end=Math.min(1,f.life/4),fk=0.86+0.1*Math.sin(S.t*31+f.ph)*Math.sin(S.t*13.7+f.ph*3)+(Math.random()-0.5)*0.08;f.k=lit*end*fk;burn++;
   f.g.material.color.setHex(0xfff3da).multiplyScalar(nv.on?7:1);size=24+f.p.distanceTo(cam.position)*0.11;bright=f.k;f.chute.visible=true;f.chute.position.set(f.p.x-Math.sin(w)*3,f.p.y+9,f.p.z-Math.cos(w*0.83)*2.4);f.chute.rotation.set(Math.cos(w*0.83)*0.25,0,-Math.sin(w)*0.25)}
  f.g.visible=true;f.g.position.copy(f.p);f.g.scale.setScalar(size);f.g.material.opacity=Math.min(1,bright);
  if((f.tt-=dt)<=0){f.tt=f.up>0?0.22:0.8;const q=f.tr[f.ti=(f.ti+1)%TRAIL];q.a=0;q.s.position.copy(f.p);q.s.position.y+=2}
  if(f.k>0){f.L.position.copy(f.p);f.L.intensity=f.k*0.85;const me=A.player.pos,dx=f.p.x-me.x,dy=f.p.y-me.y,dz=f.p.z-me.z,d=Math.hypot(dx,dy,dz)||1,w=f.k*Math.pow(cl(1-d/430,0,1),1.25)*1.7;sx+=dx/d*w;sy+=dy/d*w;sz+=dz/d*w;sum+=w}}
 S.burn=burn;if(A.nightNet&&A.nightNet.guest)S.next=5;else if((S.next-=dt)<=0){if(S.left>0){const f=S.fl.find(q=>!q.on);if(f){launch(f,PER-S.left);S.left--}S.next=S.left?r(0.7,1.5):1e9}else volley()}
 else if(S.next>1e8&&!S.fl.some(q=>q.on))S.next=r(DARK[0],DARK[1])
 const l=Math.hypot(sx,sy,sz);if(l>0.01){const u=1-Math.exp(-dt*4);S.dir.x+=(sx/l-S.dir.x)*u;S.dir.y+=(Math.max(0.28,sy/l)-S.dir.y)*u;S.dir.z+=(sz/l-S.dir.z)*u;S.dir.normalize()}
 S.k+=(Math.min(0.8,sum*0.62)-S.k)*(1-Math.exp(-dt*6))}
// red star cluster: the signal for an attack. Five stars go up together, spread, fall and burn out
function reds(dt,cam){let k=0;for(const c of S.red){if(!c.on)continue;c.t+=dt;if(c.t>7.5){c.on=false;for(const s of c.st)s.s.visible=false;continue}
  for(const s of c.st){s.s.visible=true;if(c.t<1.9)s.s.position.set(c.x,c.gy+(1-Math.pow(1-c.t/1.9,2))*c.h,c.z);else{s.v.y-=6*dt;s.v.multiplyScalar(1-0.55*dt);s.s.position.addScaledVector(s.v,dt)}
   const b=c.t<1.9?0.5:cl((7.5-c.t)/2.5,0,1)*r(0.8,1);s.s.material.opacity=b;s.s.material.color.setHex(0xff2a18).multiplyScalar(nv.on?5:1);s.s.scale.setScalar(c.t<1.9?5:11+s.s.position.distanceTo(cam.position)*0.04)}
  if(c.t>1.9)k=Math.max(k,cl((7.5-c.t)/2.5,0,1)*cl(1.6-Math.hypot(c.x-cam.position.x,c.z-cam.position.z)/420,0,1))}
 S.redK+=(k-S.redK)*(1-Math.exp(-dt*5));
 if((S.redT-=dt)<=0){S.redT=r(11,24);const c=S.red.find(q=>!q.on),P=A.M&&A.M.points,hq=A.M&&A.M.hq&&A.M.hq.GER;if(c&&P){const p=P[Math.random()*P.length|0],u=hq?r(0.1,0.55):0;c.on=true;c.t=0;c.x=p.x+(hq?(hq[0]-p.x)*u:0)+r(-60,60);c.z=p.z+(hq?(hq[1]-p.z)*u:0)+r(-60,60);if(Math.random()<0.5){const m=A.player.pos,a=r(0,6.283),d=r(170,380),H=A.HALF*0.95;c.x=cl(m.x+Math.cos(a)*d,-H,H);c.z=cl(m.z+Math.sin(a)*d,-H,H)}c.gy=A.H(c.x,c.z);c.h=r(75,110);for(const s of c.st){const a=r(0,6.283),q=r(4,13);s.v.set(Math.cos(a)*q,r(2,10),Math.sin(a)*q)}}}}
// ---------- fire in the dark ----------
A.nightFlash=function(x,y,z,k,sec){if(!S)return;const c=A.camPos;if(!c)return;const d=Math.hypot(x-c.x,z-c.z),v=k*Math.max(0,1-d/900);if(v<=0.05||S.f&&S.f.v*(S.f.t/S.f.s)>v)return;S.f={x,y:y+6,z,k,v,t:sec,s:sec}};
A.onBlaze=(x,y,z)=>{if(!S)return;S.blaze={x,y:y+30,z,t:9}}; // napalm along the edge of the map
const b0=A.burst;A.burst=function(kind,x,y,z,size){b0.apply(this,arguments);if(S&&S.night){if(kind==='kill')A.nightFlash(x,y,z,3.2,1.6);else if(kind==='he')A.nightFlash(x,y,z,2.6*Math.min(1.5,size||1),0.35);else if(kind==='muzzle')A.nightFlash(x,y,z,2,0.1)}};
A.nightTick=function(dt,cam){if(!S)return;S.t+=dt;if(!S.night){S.boom.intensity=0;return}
 flares(dt,cam);reds(dt,cam);
 const f=S.f;if(f){f.t-=dt;if(f.t<=0)S.f=null}
 const b=S.blaze;let bl=0;if(b){b.t-=dt;if(b.t<=0)S.blaze=null;else bl=Math.min(1,(9-b.t)*2)*Math.min(1,b.t/6)*r(0.85,1)}
 if(S.f){S.boom.position.set(f.x,f.y,f.z);S.boom.distance=150+f.k*50;S.boom.intensity=f.k*Math.pow(f.t/f.s,1.3)*r(0.85,1)}
 else if(b&&bl>0){S.boom.position.set(b.x,b.y,b.z);S.boom.distance=900;S.boom.intensity=bl*3.2}else S.boom.intensity=0;
 // the flares are the "sun" at night: it stands where they burn, so shadows swing and stretch as they drift down
 const s=S.sun,d=S.dir;if(s){s.intensity=0.07+S.k*0.3;s.color.setHex(0xfff0d2);S.c.setHex(0x9db4d8);s.color.lerp(S.c,1-cl(S.k*2,0,1));if(s.castShadow)s.position.copy(s.target.position).addScaledVector(d,190);else s.position.copy(d)}
 const h=S.hemi;if(h){h.intensity+=S.k*0.1+bl*0.28+S.redK*0.2;S.c.setHex(0x8ea6c4);h.color.copy(S.c);if(S.k>0)h.color.lerp(S.c.setHex(0xe9dfc4),cl(S.k*0.6,0,0.6));if(bl>0)h.color.lerp(S.c.setHex(0xff7a2c),bl*0.6);if(S.redK>0)h.color.lerp(S.c.setHex(0xff3020),S.redK*0.55)}
 const fg=S.scene.fog;if(fg){S.c.setHex(0x3a3a34);fg.color.lerp(S.c,cl(S.k*0.3,0,0.4));if(bl>0)fg.color.lerp(S.c.setHex(0x7a3410),bl*0.35);if(S.redK>0)fg.color.lerp(S.c.setHex(0x5a1410),S.redK*0.3);if(S.scene.background&&S.scene.background.isColor)S.scene.background.copy(fg.color)}};
// ---------- night vision ----------
// Three image tubes in a row. What that does to the picture: one green phosphor, a pinched soft edge, a milky veil, grain that boils when it is dark,
// lights that bloom into discs and smear when they move, and a tube that is slow to come up and is knocked out for a moment by a flash.
const nv=A.nv={on:false,kind:'star',t:0,over:0};let R=null;
A.nvKind=t=>!t||A.era!=='vn'?null:t.team==='US'?'star':'ir'; // the NVA had infrared sights (taken from a PT-76 in the A Shau valley), no Starlight scope
nv.toggle=t=>{const k=A.nvKind(t);if(!k)return null;nv.on=!nv.on;nv.kind=k;nv.t=0;nv.over=0;nv.fresh=true;return nv.on?k:'off'};
nv.off=()=>{nv.on=false};nv.kick=k=>{if(nv.on)nv.over=Math.max(nv.over,k)};
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
const mat=(fs,un)=>new T.ShaderMaterial({uniforms:un,vertexShader:VS,fragmentShader:'varying vec2 u;'+fs,depthTest:false,depthWrite:false});
function setup(rn){const typ=rn.capabilities.isWebGL2?T.HalfFloatType:T.UnsignedByteType,o={type:typ,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false},V=x=>({value:x});
 R={w:0,h:0,sc:new T.WebGLRenderTarget(4,4,Object.assign({},o,{depthBuffer:true})),a:new T.WebGLRenderTarget(4,4,o),b:new T.WebGLRenderTarget(4,4,o),c:new T.WebGLRenderTarget(4,4,o),d:new T.WebGLRenderTarget(4,4,o),p:[0,1].map(()=>new T.WebGLRenderTarget(4,4,o)),l:[0,1].map(()=>new T.WebGLRenderTarget(1,1,Object.assign({},o,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}))),i:0,
  cam:new T.Camera(),sce:new T.Scene(),q:new T.Mesh(new T.PlaneGeometry(2,2))};R.q.frustumCulled=false;R.sce.add(R.q);
 R.down=mat('uniform sampler2D m;uniform vec2 px;float g(vec2 o){float v=dot(texture2D(m,u+o*px).rgb,vec3(0.42,0.42,0.16));return v>=0.0&&v<4.0?v:v>=4.0?4.0:0.0;}void main(){gl_FragColor=vec4(0.25*(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.))));}',{m:V(null),px:V(new T.Vector2())});
 R.blur=mat('uniform sampler2D m;uniform vec2 px;void main(){float s=texture2D(m,u).r*0.227;s+=(texture2D(m,u+px*1.385).r+texture2D(m,u-px*1.385).r)*0.316;s+=(texture2D(m,u+px*3.231).r+texture2D(m,u-px*3.231).r)*0.0703;gl_FragColor=vec4(s);}',{m:V(null),px:V(new T.Vector2())});
 R.lum=mat('uniform sampler2D m,o;uniform float k,f;void main(){float s=0.0;for(int y=0;y<6;y++)for(int x=0;x<6;x++)s+=min(0.6,texture2D(m,vec2(0.2+float(x)*0.12,0.2+float(y)*0.12)).r);s/=36.0;float p=texture2D(o,vec2(0.5)).r;gl_FragColor=vec4(f>0.5?s:mix(p,s,s>p?min(1.0,k*3.5):k));}',{m:V(null),o:V(null),k:V(0),f:V(0)});
 R.tube=mat(`uniform sampler2D m,b1,b2,o,l;uniform float gain,fall,asp,over,f;uniform vec2 px;
float g(vec2 q){float v=dot(texture2D(m,q).rgb,vec3(0.42,0.42,0.16));return v>=0.0&&v<4.0?v:v>=4.0?4.0:0.0;}
void main(){vec2 c=(u-0.5)*vec2(asp,1.0);float r2=dot(c,c);vec2 q=0.5+(u-0.5)*(0.93+0.26*r2);
 float A=texture2D(l,vec2(0.5)).r;float G=gain/(A+0.028);float e=smoothstep(0.05,0.3,r2);
 float s=0.4*g(q)+0.15*(g(q+px)+g(q-px)+g(q+vec2(px.x,-px.y))+g(q-vec2(px.x,-px.y)));float w=texture2D(b1,q).r,h=texture2D(b2,q).r;
 float x=mix(s,w,0.16+0.62*e)*G;x+=max(0.0,w*G-1.6)*0.55+max(0.0,h*G-1.1)*0.6+h*G*0.13;x+=over*2.2;
 float p=texture2D(o,u).r;if(f<0.5)x=max(x,p*fall);gl_FragColor=vec4(min(x,8.0));}`,{m:V(null),b1:V(null),b2:V(null),o:V(null),l:V(null),gain:V(0.1),fall:V(0),asp:V(1),over:V(0),f:V(0),px:V(new T.Vector2())});
 R.fin=mat(`uniform sampler2D m;uniform float t,warm,asp,rad,day,grain,veil;uniform vec2 sz;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 c=(u-0.5)*vec2(asp,1.0);float r=length(c);float x=texture2D(m,u).r*warm;
 vec2 g=floor(gl_FragCoord.xy/sz);float n1=h(g+floor(t*30.0)*17.0),n2=h(floor(g*0.5)+floor(t*24.0)*31.0+7.0),n3=h(g+floor(t*20.0)*53.0+3.0);
 x+=veil+day*2.4;x=1.0-exp(-x);float nz=(n1*0.6+n2*0.4-0.5);x+=nz*grain*(0.10+0.34*sqrt(max(x,0.0))*(1.0-0.7*x));x+=step(0.9982,n3)*0.45*grain*(1.0-x);
 x+=(1.0-warm)*nz*0.25;x=clamp(x,0.0,1.0);
 vec3 k=mix(vec3(0.004,0.022,0.008),vec3(0.17,0.56,0.13),smoothstep(0.0,0.6,x));k=mix(k,vec3(0.70,1.0,0.48),smoothstep(0.5,1.0,x));
 float v=1.0-smoothstep(rad*0.84,rad,r);k*=v*(1.0-0.38*smoothstep(rad*0.35,rad,r));gl_FragColor=vec4(k,1.0);}`,{m:V(null),t:V(0),warm:V(0),asp:V(1),rad:V(0.6),day:V(0),grain:V(1),veil:V(0.05),sz:V(1.5)});
 R.fin.uniforms.sz.value=new T.Vector2(1.5,1.5)}
function pass(rn,m,to){R.q.material=m;rn.setRenderTarget(to);rn.render(R.sce,R.cam)}
const sz=new T.Vector2();
// scene through the tube, straight to the screen. o.sight: the gun sight draws its own ring; o.dt: frame time; o.rad: radius of the picture, 1 = screen height
nv.render=function(rn,scene,cam,o){o=o||{};if(!R)setup(rn);const dt=o.dt||0.016;nv.t+=dt;nv.over=Math.max(0,nv.over-dt*(0.5+nv.over*2.5));rn.getDrawingBufferSize(sz);if(o.w)sz.set(o.w,o.h); // o.w, o.h: size of the target when it is not the screen (AC-130)
 const w=Math.max(8,Math.round(sz.x*0.8)),h=Math.max(8,Math.round(sz.y*0.8));let fresh=nv.fresh;nv.fresh=false;
 if(w!==R.w||h!==R.h){R.w=w;R.h=h;R.sc.setSize(w,h);const a=w>>2||1,b=h>>2||1;R.a.setSize(a,b);R.b.setSize(a,b);R.c.setSize(a>>2||1,b>>2||1);R.d.setSize(a>>2||1,b>>2||1);for(const p of R.p)p.setSize(w,h);fresh=true}
 const old=rn.getRenderTarget(),gl=document.getElementById('gl');if(gl&&gl.style.filter!=='none'){nv.css=gl.style.filter;gl.style.filter='none'}
 rn.setRenderTarget(R.sc);rn.clear();rn.render(scene,cam);const sh=rn.shadowMap.autoUpdate;rn.shadowMap.autoUpdate=false;const U=R.down.uniforms;
 U.m.value=R.sc.texture;U.px.value.set(1/w,1/h);pass(rn,R.down,R.a);const B=R.blur.uniforms,bl=(s,d,x,y)=>{B.m.value=s.texture;B.px.value.set(x,y);pass(rn,R.blur,d)};
 const ax=1/R.a.width,ay=1/R.a.height,cx=1/R.c.width,cy=1/R.c.height;
 bl(R.a,R.c,ax*2,0);bl(R.c,R.d,0,cy);bl(R.d,R.c,cx,0);bl(R.c,R.d,0,cy*2);bl(R.d,R.c,cx*2,0);bl(R.c,R.d,0,cy);  // wide haze
 const j=R.i,n=R.i=1-j,L=R.lum.uniforms;L.m.value=R.a.texture;L.o.value=R.l[j].texture;L.k.value=1-Math.exp(-dt*1.1);L.f.value=fresh?1:0;pass(rn,R.lum,R.l[n]);
 bl(R.a,R.b,ax,0);bl(R.b,R.a,0,ay);
 const ir=nv.kind==='ir',C=R.tube.uniforms;C.m.value=R.sc.texture;C.b1.value=R.a.texture;C.b2.value=R.d.texture;C.o.value=R.p[j].texture;C.l.value=R.l[n].texture;C.gain.value=ir?0.34:0.55;C.fall.value=Math.exp(-dt*11);C.asp.value=w/h;C.over.value=nv.over;C.f.value=fresh?1:0;C.px.value.set(0.9/w,0.9/h);pass(rn,R.tube,R.p[n]);
 const F=R.fin.uniforms,wn=A.weather?A.weather.name:'';F.m.value=R.p[n].texture;F.t.value=(performance.now()/1000)%97;const q=cl(nv.t/1.7,0,1);F.warm.value=q*q*(3-2*q);F.asp.value=w/h;F.rad.value=o.rad||(o.sight?0.62:0.74);F.day.value=isNight()||o.dark?0:/dusk/.test(wn)?0.12:1;F.grain.value=ir?0.75:1;F.veil.value=ir?0.02:0.055;const z=Math.max(1,sz.y/620);F.sz.value.set(z,z);
 pass(rn,R.fin,old);rn.shadowMap.autoUpdate=sh};
nv.restore=()=>{if(nv.css===undefined)return;const gl=document.getElementById('gl');if(gl&&gl.style.filter==='none')gl.style.filter=nv.css;nv.css=undefined};
// a little more light in the scene while the tube is on: it turns starlight into a picture
nv.light=()=>{if(S&&S.hemi&&nv.on&&S.night)S.hemi.intensity+=nv.kind==='ir'?0.03:0.22};
})(window.AH);
