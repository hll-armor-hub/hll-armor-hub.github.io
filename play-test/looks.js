// Three looks on one set of models (Kevin, 2027-01-01 19:20Z): today's picture, claymation, carved puppets. Test only.
// Only the surface, the light and the grade change. Models, sizes, hits, distances and the camera are the same in every look.
//  clay:   everybody is modelling clay with thumbprints, tanks and houses are hand painted models with soft edges
//  puppet: men are carved and painted wood, houses are rubble, cracked plaster and slate, tanks are painted and chipped
// Loaded before world.js, which calls A.craft for every material. Current look: nothing here runs and its shaders are untouched.
(function(A){'use strict';
const T=window.THREE;if(!T)return;
const L=A.LOOK={CV:{value:null},mode:0,names:['Current','Clay','Puppet'],grade:0};const{floor,sqrt,abs,min,max,hypot,sin,cos}=Math;
// ---------- the sheets: ten tiling surfaces in one array texture. r,g slope, b light and dark, a mask (worn places) ----------
const TEX={value:null},UT={uSh:TEX};let size=0;
const CLAY=0,PAINT=1,STONE=2,BRICK=3,ROOF=4,WOOD=5,PLASTER=6,COBBLE=7,EARTH=8,CLOTH=9,NL=10;
let job=null,wk=null;
const finish=D=>{const N=512;job=null;if(wk&&wk.w)wk.w.terminate();wk=null;if(size!==N)put(D,N)};
function sheets(N){if(size===N)return;if(!job)job=pixels(N);let r;while(!(r=job.next()).done);finish(r.value)}
// start early. L.have() waits for it, L.soon(ms) does a few milliseconds here and says whether there is more to do
L.early=()=>{if(size||wk||job)return;try{const u=URL.createObjectURL(new Blob(['const{floor,sqrt,abs,min,max,hypot,sin,cos}=Math,[CLAY,PAINT,STONE,BRICK,ROOF,WOOD,PLASTER,COBBLE,EARTH,CLOTH,NL]=[0,1,2,3,4,5,6,7,8,9,10];'+pixels+';const j=pixels(512);let r;while(!(r=j.next()).done);postMessage(r.value,[r.value.buffer])'],{type:'text/javascript'})),q=wk={w:new Worker(u)};
 q.p=new Promise(ok=>{q.w.onmessage=e=>{if(wk===q)finish(e.data);ok(1)};q.w.onerror=e=>{if(e&&e.preventDefault)e.preventDefault();if(wk===q)wk=null;ok(0);slow()}}).finally(()=>URL.revokeObjectURL(u))}catch(e){wk=null;slow()}};
const slow=()=>{if(L.soon(8))setTimeout(slow,6)};
L.have=()=>size||!wk?Promise.resolve():Promise.race([wk.p,new Promise(r=>setTimeout(r,4000))]);
L.soon=ms=>{if(size)return false;if(!job)job=pixels(512);const t=performance.now();do{const r=job.next();if(r.done){finish(r.value);return false}}while(performance.now()-t<ms);return true};
function*pixels(N){let s=90210;const R=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296},c01=v=>v<0?0:v>1?1:v,ss=(a,b,x)=>{x=c01((x-a)/(b-a));return x*x*(3-2*x)};
 // tiling noise with a own number of cells each way
 const G=(nx,ny)=>{const g=Float32Array.from({length:nx*ny},R);ny=ny|0;return(x,y)=>{const u=x*nx,v=y*ny,i=floor(u),j=floor(v),e=u-i,f=v-j,a=e*e*(3-2*e),b=f*f*(3-2*f),i0=((i%nx)+nx)%nx,i1=(i0+1)%nx,j0=((j%ny)+ny)%ny*nx,j1=((j+1)%ny+ny)%ny*nx;return(g[j0+i0]*(1-a)+g[j0+i1]*a)*(1-b)+(g[j1+i0]*(1-a)+g[j1+i1]*a)*b}};
 // stones: nearest two points of a jittered, row-shifted grid
 const V=(nx,ny,jit)=>{const P=Array.from({length:nx*ny},()=>[R(),R(),R()]);return(x,y,o)=>{const v=y*ny,j=floor(v);let d1=9,d2=9,id=0;for(let b=-1;b<=1;b++){const r=((j+b)%ny+ny)%ny,sh=r&1?.5:0,u=x*nx+sh,i=floor(u);for(let a=-1;a<=1;a++){const c=((i+a)%nx+nx)%nx,p=P[r*nx+c],dx=abs(i+a+.5+(p[0]-.5)*jit-u),dy=abs(j+b+.5+(p[1]-.5)*jit-v),d=(dx**2.6+dy**2.6)**.3846;if(d<d1){d2=d1;d1=d;id=p[2]}else if(d<d2)d2=d}}o[0]=d2-d1;o[1]=id;o[2]=d1}};
 const D=new Uint8Array(N*N*4*NL),H=new Float32Array(N*N),n3=G(3,3),n6=G(6,6),n12=G(12,12),n25=G(25,25),n60=G(60,60),n120=G(120,120),q=[0,0,0];
 // f gives [height in metres, tone .5 = plain, mask]; span = metres one tile covers
 const lay=function*(k,span,f){const o=k*N*N*4;for(let y=0;y<N;y++){if(!(y&15))yield;for(let x=0;x<N;x++){const r=f(x/N,y/N),i=y*N+x;H[i]=r[0];D[o+i*4+2]=c01(r[1])*255;D[o+i*4+3]=c01(r[2])*255}}yield;
  const m=N/span/2;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,a=(H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N])*m,b=(H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x])*m;D[o+i*4]=c01(.5-a*.5)*255;D[o+i*4+1]=c01(.5-b*.5)*255}};
 // thumbs: soft ovals with ridges, 10 cm
 const th=Array.from({length:30},()=>[R(),R(),R()*3.14,.030+R()*.012,R()]),sm=Array.from({length:22},()=>[R(),R(),R()*3.14,.07+R()*.10,R()]);
 const wrap=d=>d-Math.round(d);
 yield*lay(CLAY,1.28,(x,y)=>{let h=(n6(x,y)-.5)*.020+(n12(x,y)-.5)*.012+(n25(x,y)-.5)*.004,t=.5+(n6(x,y)-.5)*.16,m=0;
  for(const p of th){const dx=wrap(x-p[0]),dy=wrap(y-p[1]);if(abs(dx)>.07||abs(dy)>.07)continue;const c=cos(p[2]),z=sin(p[2]),u=(dx*c+dy*z)/p[3],v=(-dx*z+dy*c)/p[3]/1.4,r=hypot(u,v);if(r<1.25){const e=1-ss(.72,1.2,r);h-=e*.0052;h+=e*.0011*sin(hypot(u*1.1,v+1.3)*19);h+=ss(.8,1.0,r)*(1-ss(1.0,1.25,r))*.0022;t-=e*.05;m=max(m,e)}}
  for(const p of sm){const dx=wrap(x-p[0]),dy=wrap(y-p[1]);if(abs(dx)>.2||abs(dy)>.2)continue;const c=cos(p[2]),z=sin(p[2]),u=(dx*c+dy*z)/p[3],v=(-dx*z+dy*c)/.018;if(abs(u)<1&&abs(v)<1.3)h-=(1-abs(u))*.0035*(1-ss(.5,1.3,abs(v)))}
  return[h,t,m]});
 const s1=G(90,5),s2=G(170,9);
 yield*lay(PAINT,2,(x,y)=>{const b=s1(x+n3(x,y)*.05,y),c=s2(x,y),l=n6(x,y),d=n25(x,y),chip=ss(.60,.66,n12(x,y)*.45+n25(x,y)*.33+n60(x,y)*.28);return[(b-.5)*.0025+(c-.5)*.0016+(n12(x,y)-.5)*.010-chip*.0022,.5+(b-.5)*.16+(l-.5)*.2+(d-.5)*.08,chip]});
 const v1=V(10,20,.60);
 yield*lay(STONE,3,(x,y)=>{v1(x+(n12(x,y)-.5)*.02,y+(n12(y,x)-.5)*.016,q);const e=ss(.03,.20,q[0]),id=q[1],r=n25(x,y),f=n60(x,y);return[e*.034+(id-.5)*.014*e+(r-.5)*.012*e+(f-.5)*.006,e<.25?.50+f*.10:.34+id*.34+(r-.5)*.16+(f-.5)*.12,1-e]});
 yield*lay(BRICK,3.2,(x,y)=>{const r=floor(y*26),u=x*13+(r&1?.5:0),i=floor(u),a=abs(u-i-.5)*2,b=abs(y*26-r-.5)*2,w=n60(x,y)*.16,e=(1-ss(.84,.97,a+w*.3))*(1-ss(.62,.88,b+w*.5)),id=sin(i%13*12.9+r*78.2)*43758.5,k=id-floor(id);return[e*.014+(n60(x,y)-.5)*.006,e<.4?.60:.34+k*.34+(n25(x,y)-.5)*.16,1-e]});
 yield*lay(ROOF,3.2,(x,y)=>{const r=floor(y*12),f=y*12-r,u=x*14+(r&1?.5:0),i=floor(u),a=abs(u-i-.5)*2,id=sin((i%14)*41.3+r*17.7)*43758.5,k=id-floor(id),id2=sin((i%14)*7.3+r*91.7)*23421.6,k2=id2-floor(id2),g=ss(.86,.98,a),low=ss(0,.10,f-.03*k2);return[(1-f)*.040*low+(k-.5)*.016-g*.016+(n60(x,y)-.5)*.004,(.34+k*.34+(n25(x,y)-.5)*.14)*(1-g*.5)*(.55+.45*low),k2>.93?1:0]});
 const g1=G(70,3),g2=G(150,6);
 yield*lay(WOOD,1.6,(x,y)=>{const w=x+(n3(x,y)-.5)*.16+(n6(x,y)-.5)*.02,a=g1(w,y),b=g2(w,y),ring=.5+.5*sin((w*22+n3(x,y)*3)*6.283),cut=n12(x*1,y)*.6+n25(x,y)*.4;return[-(a>.72?(a-.72)*.016:0)+(b-.5)*.0016+ring*.0016+(floor(cut*6)/6-.5)*.010,.5+(ring-.5)*.15+(a-.5)*.20+(b-.5)*.12,ss(.55,.64,n12(x,y)*.5+n25(x,y)*.28+b*.24)]});
 const cr=V(5,6,.95);
 yield*lay(PLASTER,4,(x,y)=>{cr(x+(n12(x,y)-.5)*.07+(n25(x,y)-.5)*.03,y+(n12(y,x)-.5)*.07+(n25(y,x)-.5)*.03,q);const k=(1-ss(.0,.022,q[0]))*ss(.42,.58,n6(x,y)),l=n6(x,y)*.5+n12(x,y)*.3+n25(x,y)*.2;return[(l-.5)*.026+(n60(x,y)-.5)*.007-k*.012,.5+(n3(x,y)-.5)*.18+(n12(x,y)-.5)*.14+(n60(x,y)-.5)*.10-k*.26,c01(n3(x,y)*.55+n6(x,y)*.3+n25(x,y)*.18+n60(x,y)*.05)]});
 const cb=V(18,20,.34);
 yield*lay(COBBLE,3.2,(x,y)=>{cb(x,y,q);const e=ss(.05,.42,q[0]);return[e*.026+(q[1]-.5)*.010*e+(n60(x,y)-.5)*.004,(.30+.14*e)+(q[1]-.5)*.26*e+(n25(x,y)-.5)*.12,1-e]});
 yield*lay(EARTH,5,(x,y)=>{const l=n6(x,y)*.35+n12(x,y)*.3+n25(x,y)*.2+n60(x,y)*.15,p=n120(x,y);return[(l-.5)*.12+(n25(x,y)-.5)*.03+(p>.8?(p-.8)*.08:0),.5+(l-.5)*.7+(p-.5)*.16+(p>.86?.14:0),n12(x,y)*.5+n25(x,y)*.5]});
 yield*lay(CLOTH,.5,(x,y)=>{const a=sin(x*N/4*3.1416)*sin(y*N/4*3.1416);return[a*.0004+(n6(x,y)-.5)*.014+(n12(x,y)-.5)*.006,.5+a*.05+(n12(x,y)-.5)*.14,n6(x,y)]});
 return D}
function put(D,N){const t=new T.DataArrayTexture(D,N,N,NL);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=A.sel&&A.sel.q==='high'?4:1;t.needsUpdate=true;if(TEX.value)TEX.value.dispose();TEX.value=t;size=N}
// ---------- what a colour is made of. GB (models.js) writes the number beside the colour: aK = material, metres above the foot, metres below the top ----------
const KIND=L.KIND=new Map(),kd=(k,a)=>a.forEach(c=>KIND.set(c,k));
const K={plaster:1,stone:2,brick:3,slate:4,tile:4,paint:5,glass:6,cloth:7,wood:8,sack:9};
kd(1,[0xb9ae98,0xc6bca4,0xa89e8b,0xcbbd9d,0xb0a48c,0xa7a294,0xbfae90,0xd0c5ad,0xb9ad94]);kd(2,[0xa79c86,0x9b917e,0xb2a68e,0xada28c,0xb0a58f,0x9a9282,0x9b917d,0xb0a58d,0xc0b59e,0xa59b86,0x9a907b,0x8f8672,0x857d6e]);
kd(3,[0x8a5a48,0x94634e,0x7a5648]);kd(4,[0x47484c,0x505156,0x3f4146,0x565350,0x6e4436,0x43454a,0x4a4c50]);kd(5,[0x5d6b70,0x6a4a3c,0x4c5a45,0x8a8478,0x54616e,0x7b6a50,0x5a2f2a,0x2f4436,0x2d3b52,0x5b4a30,0x3d3a38,0xbfb6a2,0xcfc6b2,0xc9bd98]);
kd(6,[0x25272a,0x23252a,0x1f2124,0x1d1b19,0x1f1c1a,0x2a2826,0x1e1d1b]);kd(7,[0x8c3a30,0x3e5a48,0xa8966a,0x4a5a72]);kd(8,[0x3b2e22,0x6b5236,0x4f3d29,0x5e4a33,0x6f5b3c,0x5a4531,0x4a3a2a,0x3a2c20,0x6b3d2c,0x5a4a3a,0x6e5a3e]);kd(9,[0x9c8a62,0x857553,0x8f7f58]);
// ---------- the surface, in the shader ----------
const VP='varying vec3 vCp;varying vec3 vCn;varying vec3 vCk;attribute vec3 aK;\n';
const FP=`precision highp sampler2DArray;uniform sampler2DArray uSh;varying vec3 vCp;varying vec3 vCn;varying vec3 vCk;
vec3 cSlope=vec3(0.0),cEm=vec3(0.0);float cGloss=0.0,cPow=20.0,cWrap=0.0;
vec4 cT(vec2 u,float l){vec4 t=texture(uSh,vec3(u,l));t.rg=(t.rg-0.5)*2.0;return t;}
// tilt the normal by a slope given along u and v, whatever the body was bent or turned into
vec3 cBump(vec3 n,vec3 vp,vec2 u,vec2 sl,float k){vec3 a=dFdx(vp),b=dFdy(vp);vec2 s=dFdx(u),t=dFdy(u);vec3 p=cross(b,n),q=cross(n,a),U=p*s.x+q*t.x,W=p*s.y+q*t.y;float m=inversesqrt(max(max(dot(U,U),dot(W,W)),1e-20));return normalize(n+(U*sl.x+W*sl.y)*m*k);}
`;
// how each kind of thing is drawn. C: 1 clay, 2 puppet
const common=`vec3 cn=normalize(vCn+vec3(1e-6)),an=abs(cn);vec3 cc=diffuseColor.rgb,c0=cc;float cl=dot(cc,vec3(0.3,0.59,0.11)),px=length(fwidth(vCp)),nearK=1.0-smoothstep(0.02,0.09,px);vec2 bu;vec2 sl=vec2(0.0);float kn=1.0;
`;
const dom='bu=an.y>max(an.x,an.z)?vCp.xz:an.x>an.z?vec2(vCp.z,vCp.y):vCp.xy;\n';
const world=C=>common+`float AML=dot(ambientLightColor,vec3(0.3333));
#if NUM_HEMI_LIGHTS > 0
AML+=dot(hemisphereLights[0].skyColor,vec3(0.3333));
#endif
#ifdef USE_INSTANCING
 bu=vec2(atan(vCp.x,vCp.z)*0.5,vCp.y);{vec4 w=cT(bu*vec2(0.8,0.5),5.0);sl=w.rg*1.6;cc*=0.55+w.b*0.9;cGloss=0.05;}
#else
 float kd=floor(vCk.x+0.5);if(kd<0.5){kd=cl<0.17?6.0:cc.r>cc.b*1.42&&cl<0.42?8.0:cl>0.52?1.0:2.0;if(cc.g>cc.r*1.03&&cc.g>cc.b*1.08)kd=10.0;}
 if(kd>4.5&&kd<5.5&&cl>0.58)kd=1.0;${C===2?'float fr=vCk.x-1.0;if(kd<1.5&&fr>0.03&&vCk.y<2.0+fr*5.0-0.45)kd=2.0;':''}
 vec3 tn=an.y>0.97?vec3(1.0,0.0,0.0):normalize(vec3(cn.z,0.0,-cn.x)),bt=an.y>0.97?vec3(0.0,0.0,1.0):normalize(cross(cn,tn));bu=vec2(dot(vCp,tn),dot(vCp,bt));if(an.y<=0.97&&bt.y<0.0)bu.y=-bu.y;
${C===2?` if(kd>10.5&&kd<12.5){vec2 g=vCk.yz,e=min(fract(g),1.0-fract(g))/max(fwidth(g),vec2(1e-4)),w0=max(vec2(1.0),vec2(0.055,0.07)/max(fwidth(g),vec2(1e-4)));float bars=1.0-smoothstep(w0.x-0.7,w0.x+0.7,e.x)*smoothstep(w0.y-0.7,w0.y+0.7,e.y);float id=fract(sin(dot(floor(g),vec2(12.9,78.2))+floor(vCp.x+vCp.z))*43758.5);
   if(kd<11.5){vec2 q=vCk.yz/vec2(2.0,4.0)-vec2(0.5,0.42);cEm=mix(vec3(0.80,0.56,0.28),vec3(0.34,0.20,0.09),clamp(length(q)*1.7+(id-0.5)*0.35,0.0,1.0))*(1.0-bars)*0.80;cc=vec3(0.16,0.11,0.07);}else{cc=mix(vec3(0.10,0.12,0.14)+0.05*id,vec3(0.24,0.18,0.13),bars);cGloss=0.5*(1.0-bars);cPow=40.0;cEm=vec3(0.10,0.115,0.125)*(1.0-bars)*(0.5+0.7*id);}}
 else if(kd>12.5){if(kd>13.5){vec4 w=cT(bu*0.9,6.0);cc*=0.6+0.7*w.b;sl=w.rg;if(vCk.x>14.1&&vCk.x<14.3){float s=texture(uSh,vec3(bu*vec2(0.16,0.07),8.0)).a;cc*=vec3(0.71,0.69,0.67)*(1.04-0.20*smoothstep(0.45,0.85,s));}else if(vCk.x>14.3)cc*=mix(1.0,0.5,smoothstep(5.0,14.0,length(vViewPosition)));}else if(vCk.x>13.1){vec4 w=cT(bu*vec2(0.5,0.16),1.0);float seam=vCk.x>13.3?1.0:0.0;if(seam<0.5){float s=bu.x*52.0;sl.x=cos(s)*0.9*nearK;cc*=0.92+0.14*sin(s)*nearK;}else{float s=abs(fract(bu.x*1.6)-0.5);cc*=1.0-0.35*smoothstep(0.455,0.48,s);sl.x=(fract(bu.x*1.6)-0.5)*2.0*smoothstep(0.44,0.47,s);}cc=mix(cc*(0.72+0.55*w.b),vec3(0.34,0.20,0.12)*(0.6+0.8*w.b),smoothstep(0.35,0.85,w.a*0.55+texture(uSh,vec3(bu*vec2(0.3,0.09),8.0)).a*0.55)*0.55);cGloss=0.12;cPow=18.0;}}
 else`:''} if(kd<1.5){vec4 p=cT(bu*0.25,6.0);${C===1?`vec4 h=cT(bu*0.78,0.0);sl=p.rg*1.2+h.rg*0.9;cc*=0.62+0.42*p.b+0.34*h.b;`:`
  float w=p.a*0.62+texture(uSh,vec3(bu*0.071+0.3,6.0)).a*0.52+0.16*(1.0-smoothstep(0.0,1.6,vCk.y))+0.06*(1.0-smoothstep(0.0,0.8,vCk.z));bool ov=vCk.x<0.9&&vCk.x>0.6;if(ov)w-=0.055;if(vCk.x<0.6&&vCk.x>0.5)w-=0.115;float fl=step(0.7,vCk.y+vCk.z);float off=fl*smoothstep(0.665,0.685,w),rim=fl*smoothstep(0.625,0.665,w)*(1.0-off);
  vec4 b=ov?cT(bu*0.3125,3.0):cT(bu*0.3333,2.0);if(ov)cc=mix(cc,vec3(0.50,0.29,0.22),off);sl=mix(p.rg*1.5,b.rg*1.6,off);cc*=mix(0.60+0.80*p.b,0.40+0.72*b.b,off);cc*=mix(vec3(1.0,0.98,0.93),vec3(0.86,0.84,0.80),off);cc*=1.0+rim*0.07;sl+=vec2(0.0,0.25)*rim;`}}
 else if(kd<2.5){vec4 b=cT(bu*0.3333,2.0);${C===1?`vec4 h=cT(bu*0.78,0.0);sl=b.rg*1.0+h.rg*0.9;cc*=0.50+0.62*b.b+0.30*h.b;`:`float mo=b.a;sl=b.rg*1.5;vec3 j=mix(vec3(0.33,0.31,0.28),vec3(0.29,0.28,0.26),b.b);cc=mix(cc,vec3(cl),0.35)*(0.30+1.10*b.b)*mix(vec3(0.94,0.97,1.0),vec3(1.05,0.98,0.88),smoothstep(0.40,0.62,b.b));cc=mix(cc,j,b.a*0.85);`}}
 else if(kd<3.5){vec4 b=cT(bu*0.3125,3.0);sl=b.rg*${C===1?'1.1':'1.6'};cc=mix(cc*(0.45+1.1*b.b),vec3(0.50,0.46,0.38)*(0.7+0.5*b.b),b.a*0.75);${C===1?'vec4 h=cT(bu*0.78,0.0);sl+=h.rg*0.8;cc*=0.85+0.3*h.b;':'cc*=0.80+0.40*texture(uSh,vec3(bu*0.055,8.0)).a;'}}
 else if(kd<4.5){vec4 b=cT(bu*vec2(0.3125,0.3125),4.0);sl=b.rg*${C===1?'1.0':'1.5'};cc=cc*(0.50+1.15*b.b)+${C===1?'0.02':'0.035'};${C===1?'vec4 h=cT(bu*0.78,0.0);sl+=h.rg*0.7;cc*=0.85+0.3*h.b;':'vec4 m=cT(bu*0.2,8.0);cc=mix(cc,vec3(0.30,0.31,0.17)*(0.6+0.6*b.b),smoothstep(0.52,0.66,m.a)*0.70);cc=mix(cc,cc*vec3(0.90,0.98,1.10),0.6);'}cGloss=0.10;cPow=14.0;}
 else if(kd<5.5||kd>7.5&&kd<8.5){bool lg=vCk.x>8.1&&vCk.x<8.4;if(lg)bu=bu.yx;vec4 w=cT(bu*vec2(0.9,0.62),5.0);${C===1?'vec4 h=cT(bu*0.78,0.0);sl=w.rg*0.7+h.rg*1.0;cc*=0.64+0.4*w.b+0.32*h.b;cGloss=0.06;':'float ch=kd<5.5?smoothstep(0.35,0.6,w.a):0.0;sl=w.rg*1.8;cc=mix(cc,vec3(0.40,0.30,0.20),ch*0.85);cc*=0.52+0.96*w.b;cGloss=0.10*(1.0-ch);if(vCk.x>8.42&&vCk.x<8.49){float s=fract(bu.y*1.15+w.b*0.25);cc=mix(cc,vec3(cl),0.42)*vec3(1.05,1.0,0.92)*(0.60+0.05*s)*(0.75+0.5*texture(uSh,vec3(bu*0.13,8.0)).b);sl.y-=0.06*smoothstep(0.85,1.0,s);}if(vCk.x>8.3&&vCk.x<8.4){float s=fract(bu.x*5.4);cc*=1.0-0.45*smoothstep(0.84,0.97,s);sl.x+=(s-0.5)*0.5;}else if(lg){float s=fract(bu.x*3.1);cc*=0.62+0.5*sin(s*3.1416);sl.x+=(s-0.5)*1.3;}'}}
 else if(kd<6.5){cc=max(cc*0.55,vec3(0.030,0.036,0.042));${C===2?'{vec4 w=cT(bu*vec2(0.5,0.35),5.0);cc=vec3(0.150,0.125,0.100)*(0.5+0.9*w.b)*mix(1.0,0.5,smoothstep(0.3,3.2,vCk.y));cEm=vec3(0.56,0.50,0.43)*AML*0.13*(0.35+0.9*w.b)*mix(1.0,0.45,smoothstep(0.3,3.2,vCk.y));if(vCk.x>6.35&&vCk.x<6.45){float v=fract(vCk.y/3.25),f=floor(vCk.y/3.25),id=fract(sin(dot(vec2(f,floor((bu.x)*0.32)),vec2(12.9,78.2)))*43758.5);float g=mix(1.0,0.55,smoothstep(0.25,0.62,v));if(id<0.55)g*=1.0-0.4*step(abs(v-0.60-id*0.12),0.022);cc=vec3(0.056,0.046,0.036)*g*(0.7+0.6*w.b);cEm=vec3(0.085,0.074,0.060)*AML*(0.6+0.8*w.b)*g;\n#ifdef USE_FOG\nif(vCk.z<3.0&&fract(id*7.3)<0.8){cc=vec3(0.0);cEm=fogColor*0.9;}\n#endif\n}}':''}float m=max(1.0-smoothstep(0.42,0.5,abs(fract(bu.y*0.9)-0.5)),0.0);sl=(texture(uSh,vec3(bu*0.3,0.0)).rg-0.5)*0.16;cGloss=0.55;cPow=50.0;}
 else if(kd<7.5){vec4 w=cT(bu*1.1,9.0);sl=w.rg*1.5;cc*=0.55+0.9*w.b;}
 else if(kd<9.5){vec4 w=cT(bu*1.3,9.0),h=cT(bu*0.5,0.0);vec2 sb=bu*vec2(2.15,4.1);sb.x+=0.5*mod(floor(sb.y),2.0)+0.13*sin(floor(sb.y)*5.0);vec2 sf=fract(sb)-0.5;float sj=smoothstep(0.34,0.50,abs(sf.x))*0.55+smoothstep(0.28,0.50,abs(sf.y))*0.9+smoothstep(0.50,0.68,length(sf))*0.5;float id=fract(sin(dot(floor(sb),vec2(12.9,78.2)))*43758.5);sl=w.rg*0.8+h.rg*1.1+sf*vec2(1.0,2.4)*nearK;cc*=(0.66+0.62*w.b+0.2*h.b)*(0.90+0.22*id)*(1.0-0.34*clamp(sj,0.0,1.0));}
 else{vec4 w=cT(bu*0.5,8.0);sl=w.rg*1.2;cc*=0.5+1.0*w.b;}
 if(vCk.x>0.5&&vCk.x<10.5&&an.y<0.9){float ft=1.0-smoothstep(0.0,1.3,vCk.y+(texture(uSh,vec3(bu*0.25,6.0)).a-0.5)*1.3);cc=mix(cc,cc*vec3(0.58,0.53,0.43),ft*${C===1?'0.55':'0.8'});if(kd<4.0)cc*=mix(0.62,1.0,smoothstep(0.0,0.75,vCk.z));}
#endif
 if(vCk.x<5.5||vCk.x>6.5&&vCk.x<10.5){sl*=0.78;cc=mix(cc,c0*0.95,0.28)*1.13;}
 if(an.y<0.9&&(vCk.x<3.5||vCk.x>4.5&&vCk.x<5.5||vCk.x>13.5))cc/=1.0+1.25*max(0.0,dot(cc,vec3(0.3333))-0.40);
 if(an.y>=0.9&&(vCk.x<3.5||vCk.x>4.5&&vCk.x<5.5)&&dot(c0,vec3(0.3333))<0.82)cc/=1.0+2.0*max(0.0,dot(cc,vec3(0.3333))-0.18);
 if(an.y>=0.9&&vCk.x>13.5&&dot(c0,vec3(0.3333))<0.82)cc/=1.0+2.2*max(0.0,dot(cc,vec3(0.3333))-0.24);`;
const tank=C=>common+dom+(C===1?`{vec4 p=cT(bu*0.5,1.0),h=cT(bu*0.78,0.0);sl=p.rg*1.6+h.rg*0.85;cc=mix(vec3(dot(cc,vec3(0.3,0.59,0.11))),cc,0.98);cc*=0.68+0.36*p.b+0.34*h.b;cc=mix(cc,cc*vec3(0.66,0.56,0.44),0.55*(1.0-smoothstep(0.1,1.3,vCp.y+(h.b-0.5)))*step(0.0,vCp.y));cGloss=0.10;cPow=10.0;
 float cv=length(fwidth(cn))/max(px,1e-5);cc*=1.0+0.16*smoothstep(6.0,20.0,cv)*nearK;}`:
`{vec4 p=cT(bu*0.5,1.0),w=cT(bu*0.62,5.0),h=cT(bu*0.9+0.37,1.0);float cv=length(fwidth(cn))/max(px,1e-5),ed=smoothstep(7.0,18.0,cv)*nearK;
 float ch=max(p.a*0.9,smoothstep(0.42,0.62,ed*(0.25+h.b+h.a*0.5)));sl=p.rg*1.9+w.rg*0.5+(p.a*(1.0-p.a))*vec2(1.2,1.2);
 cc*=(0.50+0.62*p.b+0.40*w.b)*1.16;vec3 bare=mix(vec3(0.17,0.125,0.095),vec3(0.34,0.25,0.17),w.b);cc=mix(cc,bare,ch*0.50);
 float st=smoothstep(0.52,0.72,texture(uSh,vec3(bu*vec2(0.9,0.13),1.0)).b)*(1.0-an.y);cc=mix(cc,cc*vec3(0.70,0.56,0.42),st*0.5);
 cc=mix(cc,vec3(0.29,0.245,0.18)*(0.7+0.6*w.b),0.62*(1.0-smoothstep(0.0,1.25,vCp.y+(h.b-0.5)*1.4))*step(0.0,vCp.y));cc=mix(cc,cc*1.12+vec3(0.03,0.026,0.018),smoothstep(0.6,0.95,cn.y)*0.6);cGloss=0.16*(1.0-ch);cPow=18.0;}`);
// trucks and half-tracks: aK.x 0 painted steel, 1 canvas, 2 plank, 3 rubber and black parts. Clay keeps the tank surface
const veh=C=>C===1?tank(1):common+dom+`{float kd=floor(vCk.x+0.5);vec4 g=cT(bu*0.45,8.0),h=cT(bu*0.9+0.37,1.0);vec3 soil=vec3(vCk.y,vCk.z,vCk.z*0.78);float dust=(1.0-smoothstep(0.55,1.25,vCp.y+(h.b-0.5)*0.5))*step(0.0,vCp.y);
 if(kd<0.5){float cv=length(fwidth(cn))/max(px,1e-5),ed=smoothstep(7.0,18.0,cv)*nearK;sl=g.rg*0.28;cc*=VEHK*(0.86+0.28*g.b);
  float st=smoothstep(0.55,0.75,texture(uSh,vec3(bu*vec2(0.9,0.13),1.0)).b)*(1.0-an.y);cc*=mix(vec3(1.0),vec3(0.80,0.72,0.62),st*0.35);
  cc=mix(cc,vec3(0.36,0.35,0.33)*(0.7+0.5*g.b),ed*smoothstep(0.50,0.66,h.b)*0.75);cc=mix(cc,soil*(0.8+0.4*g.b),0.30*dust);cGloss=0.12;cPow=18.0;}
 else if(kd<1.5){vec4 w=cT(bu*1.1,9.0);float f=vCp.z,q=min(min(abs(f-0.1),abs(f+0.95)),min(abs(f+2.0),abs(f+3.0))),hp=1.0-smoothstep(0.0,0.16,q);
  sl=w.rg*0.8+g.rg*0.2;cc*=VEHK*(0.80+0.26*w.b+0.08*g.b)*mix(0.98,1.05,hp)*(1.0-0.08*smoothstep(0.10,0.20,q)*(1.0-smoothstep(0.20,0.34,q)));cGloss=0.03;}
 else if(kd<2.5){vec4 w=cT(bu*0.62,5.0);sl=w.rg*1.1;cc*=VEHK*(0.55+0.85*w.b);cGloss=0.05;}
 else{sl=g.rg*0.5;cc*=0.75+0.5*g.b;cc=mix(cc,soil*(0.8+0.4*g.b),0.26*dust);cGloss=0.06;}}`.replace(/VEHK/g,'0.84');
// a man: aK.x 1 skin, 2 head, 3 helmet, 4 cloth, 5 leather, 6 gun
const man=C=>common+dom+`float kd=floor(vCk.x+0.5);bool skin=kd>0.5&&kd<2.5;float red=cc.r-cc.b;float gs=smoothstep(0.76,0.90,cc.b/max(cc.r,0.01));if(kd>2.5&&kd<4.5)cc*=mix(${C===2?'vec3(1.24,1.15,0.90)':'vec3(1.07,1.03,0.89)'},vec3(0.80,0.89,0.96),gs);\n`+(C===2?`if(kd>19.5){cc=texture(uCv,vec3(vCk.yz,kd-20.0)).rgb*CVK;cGloss=0.10;cPow=14.0;cWrap=0.12;}else `:'')+(C===1?`{vec4 h=cT(bu*1.0,0.0),h2=cT(bu*2.3+0.4,0.0);sl=h.rg*1.25+h2.rg*(skin?0.25:0.55);cc*=0.70+0.60*h.b;if(skin&&red>0.03)cc=mix(vec3(dot(cc,vec3(0.3,0.59,0.11))),cc,0.66)*1.12;else cc=mix(vec3(dot(cc,vec3(0.3,0.59,0.11))),cc,1.08);cGloss=skin?0.09:0.05;cPow=7.0;cWrap=0.30;kn=skin?0.75:1.0;if(kd>5.5){sl*=0.5;cGloss=0.12;}}`:
`{if(skin){bool hd=kd>1.5;vec4 w=cT(vec2(vCp.x+vCp.z*0.35,vCp.y)*vec2(3.4,1.5),5.0);sl=w.rg*(hd?0.35:0.9)*nearK;float wm=smoothstep(0.02,0.08,red),g=dot(cc,vec3(0.3,0.59,0.11));
   vec3 pa=mix(vec3(g),cc,0.50)*vec3(1.24,1.21,1.14)*(0.88+0.24*w.b),wo=mix(vec3(g),cc,0.62)*vec3(1.22,1.13,0.97)*(0.74+0.52*w.b);cc=mix(cc,hd?pa:wo,wm);
   if(hd){vec2 q=vec2(abs(vCp.x)-0.066,vCp.y-1.548);float bl=(1.0-smoothstep(0.004,0.046,length(q*vec2(1.0,1.1))))*smoothstep(0.02,0.05,vCp.z)*wm;cc=mix(cc,cc*vec3(1.06,0.74,0.68),bl*0.62);
    float ol=smoothstep(0.55,0.68,texture(uSh,vec3(vCp.xy*1.7,1.0)).a*0.6+w.a*0.5);cc=mix(cc,cc*vec3(0.80,0.66,0.52),ol*0.30*wm);}
   else{float ws=abs(vCp.y-0.850);cc*=1.0-0.65*(1.0-smoothstep(0.002,0.006,ws));}
   cGloss=0.14;cPow=16.0;cWrap=0.18;}
  else if(kd>2.5&&kd<3.5){vec4 p=cT(bu*1.3,1.0),w=cT(bu*1.6,5.0);float ch=smoothstep(0.3,0.7,p.a);sl=p.rg*1.2+w.rg*0.5;cc*=0.55+0.5*p.b+0.4*w.b;cc=mix(cc,vec3(0.36,0.27,0.18),ch*0.6);cGloss=0.18;cPow=20.0;}
  else if(kd>4.5){vec4 w=cT(bu*2.2,5.0);sl=w.rg*1.2;cc*=0.55+0.9*w.b;cGloss=0.22;cPow=26.0;}
  else{vec4 w=cT(bu*1.9,9.0),p=cT(bu*1.5,1.0);sl=w.rg*0.6*nearK;cc*=0.66+0.33*w.b+0.35*p.b;cc=mix(cc,cc*1.25+0.02,smoothstep(0.5,0.9,p.a)*0.5);cGloss=0.05;}
  // cut with a knife: planes instead of round flesh
  vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(fn,normal)<0.0)fn=-fn;normal=normalize(mix(normal,fn,(skin?0.34:0.30)*nearK));
  cc=mix(cc,cc*vec3(0.62,0.55,0.45),0.6*(1.0-smoothstep(0.05,0.55,vCp.y+(w0()-0.5)*0.5)));}`);
const ground=(C,road)=>common+`bu=vCp.xz;{float sat=(max(cc.r,max(cc.g,cc.b))-min(cc.r,min(cc.g,cc.b)))/max(cl,0.05);float pv=${road?'1.0':'smoothstep(0.34,0.20,sat)*smoothstep(0.26,0.33,cl)'};
 vec4 e=cT(bu*0.2,8.0),e2=cT(bu*0.063+0.2,8.0),c=cT(bu*0.3125,7.0);float mud=smoothstep(${C===2?'0.57,0.72':'0.50,0.64'},e2.a*0.55+e.a*0.35+0.06);${C===1?'vec4 h=cT(bu*0.78,0.0);':''}
 float cov=pv*(1.0-mud*${road?'0.55':'0.8'});sl=mix(e.rg*1.15+e2.rg*0.5,c.rg*${C===1?'1.15':'1.6'},cov);vec3 g0=cc*(0.42+1.1*e.b)*(0.72+0.56*e2.b),g1=mix(cc,vec3(cl)*vec3(1.05,1.0,0.90),0.5)*(0.44+1.20*c.b);
 ${C===2?'float wet=0.0,pud=0.0;{vec3 VV=normalize(vViewPosition);float nv=max(dot(normal,VV),0.0),fz=pow(1.0-nv,4.0);pud=cov*smoothstep(0.525,0.565,e2.a*0.72+e2.b*0.30+(c.a-0.5)*0.05);g1*=vec3(0.56,0.60,0.67);mud*=0.6;sl*=1.0-0.93*pud;g1=mix(g1,g1*0.42,pud);float am=dot(ambientLightColor,vec3(0.3333));cEm=vec3(0.50,0.54,0.58)*am*(pud*(0.16+0.62*fz)+cov*(1.0-pud)*c.b*0.13*fz);wet=cov;}':''}vec3 mc=${C===2?'vec3(0.215,0.195,0.165)':'vec3(0.285,0.235,0.165)'}*(0.5+1.0*e.b);g0*=vec3(0.90,1.04,0.84);g0=mix(g0,mc,smoothstep(0.56,0.70,e2.a)*0.42);cc=mix(mix(g0,mc,pv*0.8),g1,cov);cGloss=0.10*pv*(1.0-cov)+0.04${C===2?'+0.16*wet':''};cPow=24.0;sl*=0.8;cc=mix(cc,c0*0.90,0.25)*1.10;${C===1?'sl=sl*0.8+h.rg*0.85;cc*=0.82+0.36*h.b;':''}}`;
// water (Kevin 01-02: "like its stone?"). Without a kind of its own it got the stone of a wall. Long low swells that drift, never a tile pattern, and the sky where you look across it
const WT={value:0};
const water=C=>common+`bu=vCp.xz;
#define WTX(u) (texture(uSh,vec3(u,8.0),1.6)-vec4(0.5,0.5,0.0,0.0))*vec4(2.0,2.0,1.0,1.0)
 {float far=1.0-smoothstep(0.05,0.9,px);vec2 q=bu+vec2(sin(bu.y*0.31+uWt*0.5),cos(bu.x*0.27-uWt*0.4))*0.7;
 vec4 a=WTX(q*vec2(0.045,0.085)+vec2(uWt*0.010,uWt*0.016)),b=WTX(q.yx*vec2(0.15,0.075)+vec2(-uWt*0.022,uWt*0.013));float m=texture(uSh,vec3(bu*0.011+0.4,8.0)).b,br=step(cc.b*1.15,cc.r);
 sl=(a.rg*0.30+b.rg*0.26)*far;vec3 V=normalize(vViewPosition);float nv=clamp(dot(normal,V)+(sl.x+sl.y)*0.35,0.0,1.0),fz=pow(1.0-nv,3.0),am=dot(ambientLightColor,vec3(0.3333));
 #if NUM_HEMI_LIGHTS > 0
 am+=dot(hemisphereLights[0].skyColor,vec3(0.3333));
 #endif
 cc=mix(cc,vec3(cl)*vec3(0.92,1.0,1.03),0.14)*(0.40+0.30*m)*(1.0+(a.b-0.5+(b.b-0.5)*0.6*far)*mix(0.34,0.95,br))*mix(vec3(1.0),vec3(0.78,0.86,0.70),br);cEm=vec3(0.47,0.55,0.62)*min(am,1.2)*(mix(0.07,0.02,br)+mix(0.36,0.31,br)*fz)*mix(vec3(1.0),vec3(1.0,1.0,0.86),br)*(0.92+(a.b+b.b-1.0)*mix(0.28,0.75,br)*far);cGloss=0.15;cPow=60.0;}`;
const leaf=C=>common+`bu=vec2(vCp.x+vCp.z,vCp.y);vec4 q1=cT(bu*0.34,8.0),q2=cT(bu*1.15+0.3,${C===1?'0.0':'5.0'});cc*=${C===1?'vec3(0.74,0.70,0.60)':'vec3(0.68,0.63,0.52)'}*(0.30+1.40*q1.b)*(0.55+0.90*q2.b)*(abs(vL.z-6.0)<0.5?1.9:1.0);sl=q1.rg*1.2+q2.rg*${C===1?'1.1':'0.8'};cWrap=0.2;`;
const KNEE=`
 {vec3 kt=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;float kneeG=dot(kt,vec3(0.3,0.59,0.11));if(kneeG>0.48){float kl=0.48+0.17*(1.0-exp(-(kneeG-0.48)/0.17)),kw=smoothstep(0.48,0.75,kneeG)*smoothstep(1.1,1.5,kt.r/max(kt.b,0.01));vec3 kc=mix(kt,vec3(kneeG),0.22*kw)*mix(vec3(1.0),vec3(1.05,0.975,0.98),kw)*(kl/kneeG);reflectedLight.directDiffuse=kc*0.5;reflectedLight.indirectDiffuse=kc*0.5;}}
`;
const LITE=`
 {vec3 ld=vec3(0.0),lc=vec3(0.0);
 #if NUM_DIR_LIGHTS>0
  ld=directionalLights[0].direction;lc=directionalLights[0].color;
 #endif
 vec3 V=normalize(vViewPosition),Hh=normalize(ld+V);float fac=max(dot(normal,ld),0.0),seen=clamp(dot(reflectedLight.directDiffuse,vec3(1.0))/max(dot(lc*diffuseColor.rgb*0.31831*fac,vec3(1.0)),1e-4),0.0,1.0);
 if(cGloss>0.0)reflectedLight.directDiffuse+=lc*cGloss*pow(max(dot(normal,Hh),0.0),cPow)*seen*step(0.001,fac)*0.318;
 if(cWrap>0.0)reflectedLight.directDiffuse+=lc*diffuseColor.rgb*0.31831*cWrap*(1.0-fac)*smoothstep(-0.6,0.5,dot(normal,ld))*mix(vec3(1.0),vec3(1.12,0.92,0.80),0.6);
 totalEmissiveRadiance+=cEm;
 float rim=pow(1.0-max(dot(normal,V),0.0),3.0);reflectedLight.indirectDiffuse+=diffuseColor.rgb*rim*RIMK*(0.4+0.6*max(normal.y,0.0));}
`;
// world.js hands over every lit material once. While a look is on its shader gets these lines; in the current look it stays exactly as it was
A.craft=function(m,opt){if(opt.basic||m.userData.craft)return m;m.userData.craft=1;const b0=m.onBeforeCompile,k0=m.customProgramCacheKey,own=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'),t=opt.man?'man':opt.veh?'veh':opt.tank||opt.steel?'tank':opt.leaf?'leaf':opt.gnd?'gnd':opt.road?'road':opt.water?'water':'world';
 m.onBeforeCompile=function(sh,rn){b0.call(m,sh,rn);if(t==='man')sh.uniforms.uCv=L.CV;if(t==='water')sh.uniforms.uWt=WT;if(L.mode)paint(sh,t,L.mode)};
 // three.js keys a program on this text too, so each look and kind keeps its own
 m.customProgramCacheKey=()=>(own?k0.call(m):b0.toString().length+t)+(L.mode?'|look'+L.mode+t+(A.Q.bump?'':'flat'):'');return m};
function paint(sh,t,C){sh.uniforms.uSh=TEX;const mn=t==='man';if(mn&&C===2)sh.uniforms.uCv=L.CV;
 sh.vertexShader=VP+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 ${C===2&&t==='world'?'if(aK.x>4.2&&aK.x<6.3&&fract(aK.x)>0.2)gl_Position=vec4(2.0,2.0,2.0,1.0);':''}vCk=aK;vCn=normal;${mn?'vCp=aT;':`{vec3 cs=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
 #ifdef USE_INSTANCING
 cs*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 #endif
 vCp=position*cs;}`}`);
 const body={world,tank,veh,man,leaf,water,gnd:c=>ground(c,false),road:c=>ground(c,true)}[t](C);
 if(t==='leaf'){const fs=sh.fragmentShader;sh.fragmentShader=fs.replace('lk=smoothstep(1.0,2.6,','lk=0.8*smoothstep(2.5,6.0,').replace('smoothstep(0.9,2.2,min','0.8*smoothstep(2.0,5.0,min');if(sh.fragmentShader===fs)console.warn('looks: leaf shader changed')}
 sh.fragmentShader=FP+(t==='water'?'uniform float uWt;\n':'')+(mn&&C===2?'uniform sampler2DArray uCv;\n#define CVK vec3(0.86)\n':'')+(mn?'float w0(){return texture(uSh,vec3(vCp.xy*0.9,8.0)).b;}\n':'')+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {${body}
 ${A.Q.bump?'normal=cBump(normal,-vViewPosition,bu,sl,kn*(1.0-0.6*smoothstep(0.02,0.25,px)));':''}diffuseColor.rgb=clamp(cc,0.0,1.0);}`).replace('#include <lights_fragment_end>','#include <lights_fragment_end>'+(t==='gnd'||t==='road'?KNEE:'')+LITE.replace('RIMK',mn?'(0.16+0.22*smoothstep(0.004,0.03,length(fwidth(vCp))))':C===1?'0.16':'0.10'))}
// ---------- the picture: drawn at full size, painted sky behind it, then the Band of Brothers grade Kevin picked on 12-31 ----------
const GR=`vec3 lin(vec3 x){return mix(x/12.92,pow((x+0.055)/1.055,vec3(2.4)),step(0.04045,x));}vec3 srg(vec3 x){x=max(x,vec3(0.0));return mix(x*12.92,1.055*pow(x,vec3(1.0/2.4))-0.055,step(0.0031308,x));}
float bd(float h,float a,float b,float s){float d=abs(mod(h-(a+b)*0.5+180.0,360.0)-180.0);return clamp(((b-a)*0.5+s-d)/s,0.0,1.0);}
vec3 bob(vec3 p){float mx=max(p.r,max(p.g,p.b)),mn=min(p.r,min(p.g,p.b)),d=mx-mn+1e-6,h=(mx==p.r?mod((p.g-p.b)/d,6.0):mx==p.g?(p.b-p.r)/d+2.0:(p.r-p.g)/d+4.0)*60.0,c=clamp(d/(mx+1e-6)*5.0,0.0,1.0);
 vec3 x=lin(p)*EXPO;float g=bd(h,62.0,165.0,18.0)*c,b=bd(h,185.0,260.0,20.0)*c,w=bd(h,5.0,42.0,12.0)*c,Y=dot(x,vec3(0.2126,0.7152,0.0722)),s=0.66;s=mix(s,0.52,g);s=mix(s,0.28,b);s=mix(s,0.88,w);
 s=min(s*SATK,1.25);x=max(vec3(Y)+(x-Y)*s,vec3(0.0))*(1.0+(vec3(1.07,0.975,0.84)-1.0)*g);vec3 q=srg(x);float y=clamp(dot(q,vec3(0.2126,0.7152,0.0722)),0.0,1.0);q*=mix(vec3(0.98,1.0,1.0),vec3(1.012,1.008,0.955),y);q=0.40+(q-0.40)*1.17;
 q=mix(q,0.12*exp((min(q,vec3(0.12))-0.12)/0.12),step(q,vec3(0.12)));q=mix(q,0.78+0.22*tanh((q-0.78)/0.22),step(vec3(0.78),q));return clamp(0.004+q*0.996,0.0,1.0);}
`;
L.GR=GR;
const FS=`precision highp float;precision highp sampler2DArray;uniform sampler2D tC;uniform highp sampler2D tD;uniform sampler2DArray uSh;uniform vec2 size,hf;uniform mat3 rot;uniform float t,sky,C,lm;uniform vec2 nf;
#define EXPO (C<1.5?1.42:1.62)
#define SATK (C<1.5?1.0:1.02)
`+GR+`void main(){vec2 uv=gl_FragCoord.xy/size;vec3 c=min(texture2D(tC,uv).rgb,vec3(1.0));float d=texture2D(tD,uv).r;
 if(d>0.999999&&sky>0.0){vec3 v=normalize(rot*vec3((uv*2.0-1.0)*hf,-1.0));float h=smoothstep(0.0,0.30,v.y);vec2 u=v.xz/(abs(v.y)+0.16);
  float a=texture(uSh,vec3(u*0.030+t*0.0004,8.0)).b,b=texture(uSh,vec3(u*0.085+a*0.05+t*0.0007,8.0)).b,e=texture(uSh,vec3(u*0.011+0.4,8.0)).b,q=a*0.42+b*0.20+e*0.50;
  float br=0.5;vec3 dk=c*(C<1.5?vec3(0.60,0.62,0.66):vec3(0.40,0.43,0.48)),lt=c*(C<1.5?vec3(1.10,1.06,0.98):vec3(0.80,0.84,0.90));vec3 s=mix(dk,lt,smoothstep(0.40,0.68,q+(br-0.5)*0.16));c=mix(c*1.04,s,h*sky);}
 if(C>1.5){float z0=2.0*d-1.0,zl=2.0*nf.x*nf.y/(nf.y+nf.x-z0*(nf.y-nf.x));if(d<0.999999)c=mix(c,vec3(0.55,0.58,0.61)*lm,0.42*(1.0-exp(-max(zl-12.0,0.0)/170.0)));}c=bob(c);if(C>1.5)c*=mix(vec3(0.95,1.0,1.08),vec3(0.995,1.0,1.03),c.g);vec2 z=uv-0.5;c*=1.0-dot(z,z)*0.30;gl_FragColor=vec4(c,1.0);}`;
let P=null;const sz=new T.Vector2();
function setup(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const rt=new T.WebGLRenderTarget(8,8,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,stencilBuffer:false});rt.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType);
 const m=new T.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS,depthTest:false,depthWrite:false,uniforms:{tC:{value:rt.texture},tD:{value:rt.depthTexture},uSh:TEX,size:{value:new T.Vector2()},hf:{value:new T.Vector2()},rot:{value:new T.Matrix3()},t:{value:0},sky:{value:1},C:{value:1},lm:{value:1},nf:{value:new T.Vector2()}}}),s=new T.Scene(),q=new T.Mesh(g,m);q.frustumCulled=false;s.add(q);P={rt,m,s,cam:new T.Camera()}}
L.draw=function(rn,scene,cam){WT.value=(A.time||0)%3000;if(!L.mode||!rn.capabilities.isWebGL2||A.nv&&A.nv.on||A.ac130&&A.ac130.on)return false;if(!P)setup();rn.getDrawingBufferSize(sz);const w=sz.x,h=sz.y,sm=A.Q.smooth;if(P.rt.width!==w||P.rt.height!==h)P.rt.setSize(w,h);if(P.rt.samples!==sm){P.rt.dispose();P.rt.samples=sm}
 const old=rn.getRenderTarget(),au=rn.shadowMap.autoUpdate;if(au&&rn.shadowMap.enabled&&A.SHADOWS){rn.shadowMap.autoUpdate=false;if(A.SHADOWS.due(scene,cam))rn.shadowMap.needsUpdate=true}if(L.cull)L.cull(cam);rn.setRenderTarget(P.rt);A.psSoft.value=sm?1:0;try{rn.render(scene,cam)}finally{A.psSoft.value=0;rn.setRenderTarget(old)}
 const u=P.m.uniforms,th=Math.tan(cam.fov*Math.PI/360)/(cam.zoom||1);u.size.value.set(w,h);u.hf.value.set(th*cam.aspect,th);u.rot.value.setFromMatrix4(cam.matrixWorld);u.t.value=(A.time||0)%5000;u.sky.value=A.night&&A.night()?.4:1;u.C.value=L.mode;u.nf.value.set(cam.near,cam.far);{const f=scene.fog&&scene.fog.color;u.lm.value=f?min(1.1,(f.r+f.g+f.b)/3/.62):1}rn.shadowMap.autoUpdate=false;rn.render(P.s,P.cam);rn.shadowMap.autoUpdate=au;return true};
// ---------- switching ----------
L.extra=new Set(); // materials made from others (gait.js) that must follow the switch
L.of=look=>look==='clay'?1:look==='puppet'?2:0;
// lines on screen: today's size counts CSS pixels, which on a phone is a third of the real ones. Never below today's, and the speed watch in ui.js can still go down to it
L.scale=function(s,dyn,q,phone){if(!L.mode)return s*max(dyn,.7);const d=window.devicePixelRatio||1;return max(s*min(1,dyn*(d>1.3?1:1)),min(d,max(s,A.Q.lines/innerHeight))*dyn)};L.floor=()=>L.mode&&(window.devicePixelRatio||1)>1.3?.45:.7;
L.set=function(look){L.mode=L.of(look);if(L.mode)sheets(512);if(L.dressUp)L.dressUp();for(const m of L.extra)m.needsUpdate=true};
// the browser's own colour filter on the canvas belongs to the current look only
L.css=()=>{const g=document.getElementById('gl');if(!g)return;let st=document.getElementById('lookcss');if(!st){st=document.createElement('style');st.id='lookcss';st.textContent='canvas#gl.craft{filter:none!important;image-rendering:auto!important}';document.head.appendChild(st)}g.classList.toggle('craft',!!L.mode)};
L.light=()=>L.mode===1?[.66,.92]:L.mode===2?[1.04,.80]:null;
L.tex=()=>{if(!TEX.value)sheets(512);return TEX.value};L.kind=(c)=>KIND.get(c)||0;
})(window.AH=window.AH||{});
