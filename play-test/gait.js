// How soldiers move (Kevin, 12-29 15:05Z): real knees, elbows and a waist; walk, run, crouch, prone, and everything in between.
// One man = 14 bones worked out here from a few key poses (feet and hands are placed, knees and elbows follow), bent by the graphics card.
// Every man of one kind still goes out in ONE draw. Bones travel in a small texture, one row a man. Only looks: positions, hits and aim stay with units.js.
// Loaded after crowd.js. All poses in "key poses", all speeds in C.
(function(A){'use strict';
const T=window.THREE;if(!T)return;
const C=A.GAIT={down:2.7,up:3.0,turn:11,turnLow:6,near:45,half:70,quarter:150}; // stance steps a second (0 stands, 1 kneels, 2 hands down, 3 lies); turning a second; from half / quarter metres on a man's pose is worked out every 2nd / 4th picture
const G=A.gait={on:true,ms:0,posed:0};
const K=1.1,NB=14,NT=17,W=NT*2,{sin,cos,abs,min,max,sqrt,hypot,PI,exp,atan2,floor}=Math;
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
// ---------- the figure: straight arms and legs, more rings where he bends. Made from the same boxes as the standing man of retro.js ----------
// part numbers ride along in the x coordinate (10 metres a part) so that skins.js can cut the cloth into camouflage without knowing about them
const BODY=0,HEAD=1,LEGR=2,LEGL=3,ARMR=4,ARML=5,GUN=6,OFF=10;
const LEG=[[-1,.77,.70],[-.62,.88,.87],[-.36,1.08,1.14],[-.17,1.02,1.03],[-.06,1.0,1.06],[.03,1.04,1.13],[.12,1.08,1.12],[.25,1.13,1.13],[.5,1.25,1.24],[.76,1.36,1.33],[.95,1.24,1.23],[1.05,.80,.80]];
const ARM=[[-1,.71,.69],[-.7,.86,.86],[-.34,1.1,1.08],[-.14,1.02,1.03],[-.02,1.0,1.04],[.12,1.06,1.06],[.45,1.28,1.26],[.8,1.36,1.36],[.97,.99,1.03],[1.05,.46,.46]];
const isGun=b=>abs(b.c[0]-.26)<.021&&b.c[1]>.97&&b.c[1]<1.27&&b.h[0]<.04;
function figure(g,plain){const X=A.ps.kitOf,{boxes,turn,kit,face,boot,PR,ACC,geo}=X,Z=[0,0,0],L=boxes(g,Z),o=ACC(),n=plain?4:X.limb(),nb=plain?5:X.body();
 const put=(part,f)=>{const i=o.P.length;f();for(let k=i;k<o.P.length;k+=3)o.P[k]+=part*OFF},slim=pr=>plain?pr.filter((q,i)=>i===0||i===pr.length-1||[2,4,8].includes(i)):pr;
 const DOME=[[-1,1,1],[.5,.9,.9],[1.5,.45,.45]],small=b=>turn(o,b.c,b.h,1,b.h[0]>.12?6:4,b.c[1]>1.6&&b.h[1]>.045&&b.h[0]>.12?DOME:PR.disc,.9,b.col,null,Z);
 for(const s of[-1,1])put(s<0?LEGR:LEGL,()=>{const q=L[s<0?0:1];turn(o,q.c,q.h,1,n,slim(LEG),.95,q.col,null,Z);if(plain)turn(o,[.12*s,.07,.045],[.07,.07,.15],2,4,PR.disc,.75,[.115,.09,.066],null,Z);else boot(o,.12*s,Z);for(const k of L.slice(7))if(k.c[1]<.5&&k.c[0]*s>0)plain?small(k):kit(o,k)});
 put(BODY,()=>turn(o,L[2].c,L[2].h,1,nb,PR.torso,.78,L[2].col,null,Z));
 const sk=L[6].col;for(const s of[-1,1])put(s<0?ARMR:ARML,()=>{const q=L[s<0?4:5];turn(o,q.c,q.h,1,n,slim(ARM),1,q.col,null,Z);turn(o,[q.c[0],.79,.065],[.047,.062,.055],1,plain?4:6,PR.ball,1,sk,null,Z)});
 put(HEAD,()=>{if(plain)turn(o,L[6].c,L[6].h,1,5,PR.disc,.9,sk,null,Z);else{face(o,L[6],Z);turn(o,[0,1.44,-.005],[.062,.06,.066],1,n,PR.rod,1,sk,null,Z)}});
 for(const k of[L[3],...L.slice(7)]){if(k.c[1]<.5&&abs(k.c[0])>=.01)continue;put(k.c[1]>1.56||k.c[1]>1.5&&k.h[1]<.07&&abs(k.c[2])>.1&&k.h[0]<.1?HEAD:isGun(k)?GUN:BODY,()=>{if(!plain)return kit(o,k);if(k.c[1]>1.59&&k.c[1]<1.64&&abs(k.c[0])>.2&&k.h[2]>.15||max(...k.h)<.05)return;if(isGun(k)){const e=k.h.indexOf(max(...k.h));turn(o,k.c,k.h,e,4,PR.disc,.8,k.col,null,Z)}else small(k)})}
 return geo(o)}
// bones: 0 hips 1 chest 2 head 3 4 right arm 5 6 left arm 7 8 9 right leg 10 11 12 left leg 13 rifle. Right is -x
const PIV=[[0,.82,0],[0,1,0],[0,1.45,0],[-.33,1.36,.06],[-.33,1.10,.06],[.33,1.36,.06],[.33,1.10,.06],[-.12,.82,0],[-.12,.43,0],[-.12,.09,0],[.12,.82,0],[.12,.43,0],[.12,.09,0],[.26,1.085,.02]];
function held(r,b){const I=r.index&&r.index.array,p=r.attributes.position.array,n=p.length/3;if(!I)return;const u=new Int32Array(n).map((_,i)=>i),f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i},hd=i=>b[i*3+1]===2;for(let i=0;i<I.length;i+=3)if(hd(I[i])){const a=f(I[i]);u[f(I[i+1])]=a;u[f(I[i+2])]=a}
 const B=new Map();for(let i=0;i<n;i++)if(hd(i)){const k=f(i),y=p[i*3+1],z=p[i*3+2],q=B.get(k);if(q){q[0]=min(q[0],y);q[1]=max(q[1],y);q[2]=max(q[2],z)}else B.set(k,[y,y,z])}
 for(let i=0;i<n;i++)if(hd(i)){const q=B.get(f(i));if(q[2]>.17&&q[0]>1.47&&q[1]<1.6)b[i*3]=2}}
function weigh(r){const p=r.attributes.position.array,n=p.length/3,b=new Float32Array(p.length);for(let i=0;i<n;i++){const part=Math.round(p[i*3]/OFF),x=p[i*3]-=part*OFF,y=p[i*3+1];let a=0,c=0,w=0;
  if(part===BODY){a=0;c=1;w=ss(.87,1.06,y)}else if(part===HEAD){a=1;c=2;w=y<1.56&&hypot(x,p[i*3+2])<.085?ss(1.40,1.50,y):1}else if(part===GUN)a=c=13;
  else if(part===LEGR||part===LEGL){const q=part===LEGR?7:10;if(y>.66){a=0;c=q;w=1-.45*ss(.7,.86,y)}else if(y>.2){a=q;c=q+1;w=1-ss(.36,.50,y)}else{a=q+1;c=q+2;w=1-ss(.09,.15,y)}}
  else{const q=part===ARMR?3:5;if(y>1.25){a=1;c=q;w=1-.35*ss(1.3,1.41,y)}else{a=q;c=q+1;w=1-ss(1.04,1.16,y)}}
  b[i*3]=a;b[i*3+1]=c;b[i*3+2]=w}
 held(r,b);r.setAttribute('aB',new T.BufferAttribute(b,3));r.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3);return r}
// which boxes (and which outfit) a standing man was made from
const src=new WeakMap(),far=new Map(),full=new Map();let making=0;
G.hook=function(){if(G.hooked||!A.ps||!A.ps.stand||!A.ps.kitOf)return;G.hooked=1;const s0=A.ps.stand;A.ps.stand=function(g){if(making)return figure(g,making===2);const r=s0.apply(this,arguments);if(!src.has(r))src.set(r,{g});return r}};
G.weigh=g=>weigh(g);G.hook();
function hookSkins(){const S=A.SKINS;if(!S||S._gait||!S.dress)return;S._gait=1;const d0=S.dress;S.dress=function(g,kind,look){const r=d0.apply(this,arguments);if(kind==='stand'&&!making)src.set(r,{g,look});return r}}
hookSkins();
function shape(r,plain){const M=plain?far:full;let q=M.get(r);if(q!==undefined)return q;const s=src.get(r);q=null;if(s){making=plain&&!s.look?2:1;try{q=weigh(s.look?A.SKINS.dress(s.g,'stand',Object.assign({},s.look,{_g:1})):figure(s.g,plain))}finally{making=0}}M.set(r,q);return q}
// ---------- the cloth and the graphics card ----------
const BT={value:null};let bones=null,rows=0;
const need=n=>{if(n<=rows)return;let r=max(64,rows);while(r<n)r*=2;rows=r;if(BT.value)BT.value.dispose();bones=new Float32Array(W*4*rows);const t=new T.DataTexture(bones,W,rows,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;BT.value=t};
const mats=new Map();
function skinMat(m,kind){let q=mats.get(m);if(!q)mats.set(m,q={});if(q[kind])return q[kind];const c=new T.MeshLambertMaterial({color:m.color,vertexColors:m.vertexColors,flatShading:m.flatShading,side:m.side}),b0=m.onBeforeCompile,k0=m.customProgramCacheKey?m.customProgramCacheKey():'';if(m.emissive)c.emissive.copy(m.emissive);
 c.onBeforeCompile=(sh,rn)=>{b0.call(m,sh,rn);if(kind==='crowd'){sh.uniforms.uBo=BT;if(A.CABLIT)Object.assign(sh.uniforms,A.CABLIT);else Object.assign(sh.uniforms,{uCabP:{value:new T.Vector4()},uCabC:{value:new T.Color()}});
   sh.fragmentShader='varying vec3 vJ;varying float vCabL;uniform vec3 uCabC;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(vJ.z>0.0)diffuseColor.rgb=mix(diffuseColor.rgb,vJ.y<.35&&abs(vJ.x)<.9?vec3(.843,.804,.706):vec3(.196,.071,.063),smoothstep(.003,.009,vJ.z));').replace('#include <output_fragment>','#include <output_fragment>\nif(vCabL>0.0){float cL=dot(gl_FragColor.rgb,vec3(.3,.5,.2));gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*.2+mix(gl_FragColor.rgb,vec3(cL),.8)*uCabC*1.1,vCabL);}');
   sh.vertexShader='varying vec3 vJ;uniform vec4 uCabP;varying float vCabL;\nuniform highp sampler2D uBo;\nattribute vec3 aB;\nattribute float aRow;\nvec3 qrot(vec4 q,vec3 v){return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\n'+sh.vertexShader
    .replace('#include <beginnormal_vertex>','int bR=int(aRow+0.5),bA=int(aB.x+0.5)*2,bC=int(aB.y+0.5)*2;vec4 qA=texelFetch(uBo,ivec2(bA,bR),0),qC=texelFetch(uBo,ivec2(bC,bR),0);vec3 tA=texelFetch(uBo,ivec2(bA+1,bR),0).xyz,tC=texelFetch(uBo,ivec2(bC+1,bR),0).xyz;\nvec3 objectNormal=normalize(mix(qrot(qA,normal),qrot(qC,normal),aB.z)+vec3(1e-6));')
    .replace('#include <begin_vertex>','vec3 pJ=position;vJ=vec3(0.0);if(bC==4&&bA!=4&&aB.z>.5){float jw=texelFetch(uBo,ivec2(5,bR),0).w;if(jw>0.0){float dn=(1.0-smoothstep(1.5352,1.5375,pJ.y))*smoothstep(.06,.11,pJ.z);\n#ifdef USE_COLOR\nif(pJ.y>1.53&&pJ.y<1.5405&&distance(color.rgb,vec3(.4314,.2118,.1647))<.012){dn=clamp(.5-.9*normal.y,0.0,1.0);vJ=vec3(abs(pJ.x)>.02?sign(pJ.x):0.0,dn,jw);pJ.x*=1.0-.25*dn*smoothstep(0.0,.02,jw);}\n#endif\npJ.y-=jw*dn;}}\nvec3 transformed=mix(qrot(qA,pJ)+tA,qrot(qC,pJ)+tC,aB.z);\nvCabL=uCabP.w>0.0&&distance((modelMatrix*instanceMatrix*vec4(0.0,1.0,0.0,1.0)).xyz,uCabP.xyz)<6.5?uCabP.w:0.0;')}
  else sh.vertexShader='attribute vec2 aBend;\nvec3 bnd(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);}\n'+sh.vertexShader
    .replace('#include <beginnormal_vertex>','float bW=aBend.x*(1.0-smoothstep(aBend.y-0.07,aBend.y+0.07,position.y));vec3 objectNormal=bnd(normal,bW);')
    .replace('#include <begin_vertex>','vec3 bP=vec3(0.0,aBend.y,0.0);vec3 transformed=bnd(position-bP,bW)+bP;')};
 c.customProgramCacheKey=()=>'gait'+kind+(m.customProgramCacheKey?m.customProgramCacheKey():'');if(A.LOOK)A.LOOK.extra.add(c);return q[kind]=c}
// ---------- numbers: quaternions as plain arrays, a pose as a row of 48 numbers ----------
const qe=(o,p,y,r)=>{const a=sin(p/2),b=cos(p/2),c=sin(y/2),d=cos(y/2),e=sin(r/2),f=cos(r/2);o[0]=a*d*f+b*c*e;o[1]=b*c*f-a*d*e;o[2]=b*d*e-a*c*f;o[3]=b*d*f+a*c*e;return o}; // YXZ
const rot=(q,x,y,z,o)=>{const a=q[0],b=q[1],c=q[2],w=q[3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);o[0]=x+w*tx+b*tz-c*ty;o[1]=y+w*ty+c*tx-a*tz;o[2]=z+w*tz+a*ty-b*tx;return o};
const qb=(o,x,y,z)=>{const t=x[0]+y[1]+z[2];if(t>0){const s=sqrt(t+1)*2;o[3]=s/4;o[0]=(y[2]-z[1])/s;o[1]=(z[0]-x[2])/s;o[2]=(x[1]-y[0])/s}else if(x[0]>y[1]&&x[0]>z[2]){const s=sqrt(1+x[0]-y[1]-z[2])*2;o[3]=(y[2]-z[1])/s;o[0]=s/4;o[1]=(y[0]+x[1])/s;o[2]=(z[0]+x[2])/s}
 else if(y[1]>z[2]){const s=sqrt(1+y[1]-x[0]-z[2])*2;o[3]=(z[0]-x[2])/s;o[0]=(y[0]+x[1])/s;o[1]=s/4;o[2]=(z[1]+y[2])/s}else{const s=sqrt(1+z[2]-x[0]-y[1])*2;o[3]=(x[1]-y[0])/s;o[0]=(z[0]+x[2])/s;o[1]=(z[1]+y[2])/s;o[2]=s/4}return o};
// ---------- key poses. z forward, x to his left, y up, metres on the figure (drawn 1.1 times as big); angles in radians: pitch + leans forward / points down, yaw + to his left ----------
// p: hips place, pr/cr/hr: hips, chest and head pitch yaw roll. r, l: ankle x y z, toe pitch, toe yaw, where the knee points. w: grip from the hips, wr: pitch yaw roll of the rifle. lh: left hand off the rifle and on this spot. re, le: where the elbows point
const N=48,key=o=>Float32Array.from([...o.p,...o.pr,...o.cr,...o.hr,...o.r,...o.l,...o.w,...o.wr,...(o.lh?[0,...o.lh]:[1,.2,.9,.4]),...(o.re||[-.6,-1,-.5]),...(o.le||[.5,-1,-.2]),...(o.rh?[0,...o.rh]:[1,-.2,.9,.3])]);
const READY=key({p:[0,.795,0],pr:[.02,-.15,0],cr:[.06,-.28,0],hr:[.04,0,0],r:[-.15,.09,-.10,0,-.4,-.35,0,1],l:[.13,.09,.13,0,.12,.1,0,1],w:[-.15,.15,.21],wr:[-.28,.9,0]}),
 AIM=key({p:[0,.775,0],pr:[.05,-.45,0],cr:[.17,-.68,0],hr:[.12,-.04,.12],r:[-.17,.09,-.2,.05,-.7,-.5,0,1],l:[.14,.09,.2,0,.05,.15,0,1],w:[-.09,.51,.27],wr:[0,0,0],re:[-.9,-.7,-.1],le:[.35,-1,.1]}),
 KNEEL=key({p:[0,.455,0],pr:[.08,-.35,0],cr:[.2,-.62,0],hr:[.12,-.04,.12],r:[-.15,.15,-.29,1.05,-.15,-.3,-.2,1],l:[.14,.09,.36,0,.05,.25,.5,1],w:[-.08,.5,.27],wr:[0,0,0],re:[-.9,-.7,-.1],le:[.3,-1,.15]}),
 PLANT=key({p:[.05,.37,.32],pr:[.85,-.15,0],cr:[1.22,-.2,0],hr:[.35,-.05,0],r:[-.13,.14,-.03,1.35,0,-.25,-.6,.8],l:[.22,.14,-.06,1.35,0,.3,-.6,.8],w:[-.17,-.06,.62],wr:[-.12,.25,0],lh:[.27,.07,.93],re:[-.9,.1,-.3],le:[.7,.2,-.4]}),
 PRONE=key({p:[.13,.13,.72],pr:[1.52,-.2,0],cr:[1.26,-.42,0],hr:[.02,0,.08],r:[-.05,.09,.06,1.75,-.5,-.8,-.25,0],l:[.40,.09,.09,1.75,.5,.8,-.25,0],w:[-.21,.19,.74],wr:[0,0,0],re:[-.9,-.75,.1],le:[.8,-.8,.15]}),
 HUNCH=key({p:[0,.60,0],pr:[.28,-.15,0],cr:[.55,-.3,0],hr:[.05,0,0],r:[-.13,.09,0,0,-.15,-.2,0,1],l:[.13,.09,0,0,.1,.2,0,1],w:[-.12,.33,.34],wr:[-.04,.35,0]}),
 BACKSWING=key({p:[0,.77,-.03],pr:[-.05,-.6,0],cr:[-.12,-1.0,.05],hr:[-.05,.1,0],r:[-.17,.09,-.24,0,-.9,-.5,0,1],l:[.14,.09,.24,-.1,.05,.1,0,1],w:[.10,.1,.27],wr:[-.3,.5,0],rh:[-.42,1.42,-.40],re:[-.6,-.1,-1]}),
 THROW=key({p:[0,.74,.08],pr:[.2,.2,0],cr:[.45,.55,-.05],hr:[.1,0,0],r:[-.17,.14,-.26,.6,-.4,-.3,0,1],l:[.14,.09,.26,0,.05,.1,0,1],w:[.13,.05,.27],wr:[-.1,.5,0],rh:[-.14,1.42,.72],re:[-1,.2,0]}),
 KNEES=key({p:[0,.40,.06],pr:[.3,0,.05],cr:[.75,-.1,.12],hr:[1.0,0,.1],r:[-.15,.14,-.28,1.3,0,-.3,-.4,1],l:[.16,.14,-.24,1.3,0,.35,-.4,1],w:[-.1,-.05,.45],wr:[.3,.8,0],lh:[.28,.35,.35],rh:[-.3,.3,.3],re:[-.6,0,-1],le:[.6,0,-1]}),
 FACE=key({p:[.02,.11,.62],pr:[1.55,.12,.05],cr:[1.6,-.1,.1],hr:[1.5,.5,.2],r:[-.12,.08,-.06,1.8,-.4,-.7,-.2,.2],l:[.34,.08,.16,1.8,.6,1,-.1,.3],w:[-.35,-.07,.55],wr:[0,.5,1.4],lh:[.55,.05,1.25],rh:[-.42,.05,.95],re:[-1,.1,0],le:[1,.1,.2]}),
 BACK=key({p:[0,.11,-.50],pr:[-1.5,.1,0],cr:[-1.55,-.1,.05],hr:[-1.3,.4,0],r:[-.2,.09,.06,-.4,-.7,-.7,1,.3],l:[.16,.09,.16,-.2,.3,.2,1,.3],w:[.45,-.07,-.3],wr:[0,.8,1.4],lh:[.52,.05,-.95],rh:[-.45,.05,-.65],re:[-1,.1,0],le:[1,.1,0]});
// one foot through its step. u: 0 heel lands .. d toe leaves .. 1. While it is down it moves back exactly as fast as he moves on, so boots don't slide
const F=[0,0,0];function foot(u,d,run,a,b){if(u<d){const k=u/d;F[0]=mix(a,b,k);F[1]=.09+.10*ss(.62,1,k)+.02*(1-ss(0,.15,k));F[2]=-.28*(1-ss(0,.2,k))*(1-run*.6)+.75*ss(.6,1,k)}
 else{const k=(u-d)/(1-d),e=k*k*(3-2*k);F[0]=mix(b,a,e)-run*.10*sin(PI*min(1,k*1.6))*(k<.625?1:0);const h=sin(PI*Math.pow(k,mix(.85,.66,run)));F[1]=mix(.19,.11,k)+h*mix(.055,.33,run);F[2]=mix(.75,-.28*(1-run*.6),ss(.1,.9,k))+run*.55*h*(1-k)}return F}
const AB=.71; // how far a boot goes back while it is down
const duty=v=>mix(.60,.34,ss(1.5,3.6,v)),stride=v=>K*AB/duty(v); // metres on the ground for two steps
const M0=new Float32Array(N),M1=new Float32Array(N),M2=new Float32Array(N),P=new Float32Array(N),Q=new Float32Array(N);
const into=(o,a,b,k)=>{for(let i=0;i<N;i++)o[i]=a[i]+(b[i]-a[i])*k;return o};
// upright: v metres a second, ph 0..1, low: bent double, aim 0..1, mx mz: which way he goes seen from himself
function steps(o,base,m,v,low){const w=ss(.15,.9,v);o.set(base);if(w<=0)return o;const run=ss(1.7,3.8,v),d=duty(v),ph=m.ph,mx=m.mx,mz=m.mz,sd=min(1,abs(mx)*1.0),a=.28*(1-.35*sd),b=a-AB*(1-.35*sd),B=low?HUNCH:base;
 if(low)into(o,base,HUNCH,w);
 for(let s=0;s<2;s++){const u=(ph+s*.5)%1,f=foot(u,d,run*(low?.5:1),a,b),i=12+s*8,x=s?.115:-.115,W1=mix(1,.7,run);o[i]=mix(o[i],x*W1+f[0]*mx,w);o[i+1]=mix(o[i+1],f[1],w);o[i+2]=mix(o[i+2],f[0]*mz+run*.02,w);o[i+3]=mix(o[i+3],f[2]*mz,w);o[i+4]=mix(o[i+4],(s?.1:-.1)*(1-run),w);o[i+5]=mix(o[i+5],s?.08:-.08,w);o[i+6]=mix(o[i+6],0,w);o[i+7]=1}
 const t=(ph-d/2)*4*PI,sw=sin((ph-d/2)*2*PI+PI/2),bob=mix(.014*cos(t),-.034*cos(t),run); // sw: +1 when the right boot is far forward
 if(!low){o[1]=mix(o[1],mix(.772,.735,run)+bob,w);o[3]=mix(o[3],mix(.04,.14,run)*mz,w);o[6]=mix(o[6],mix(.07,.30,run)*mz+.02*run*cos(t+.6),w);o[7]=mix(o[7],-.1,w);o[9]=mix(o[9],.05,w);o[10]=mix(o[10],0,w);o[11]=mix(o[11],0,w)}else o[1]+=bob*.5*w;
 const tw=mix(.10,.20,run)*w*mz;o[4]=mix(o[4],0,w*.6)+tw*sw;o[7]-=tw*sw*.75;o[5]+=.035*sin((ph-d/2)*2*PI)*w;o[8]-=.03*sin((ph-d/2)*2*PI)*w;o[0]+=.016*sin((ph-d/2)*2*PI)*w;
 if(!low&&run>0){const r=run*w;o[28]=mix(o[28],-.15+.035*sw,r);o[29]=mix(o[29],.20+.02*cos(t+1),r);o[30]=mix(o[30],.22-.02*sw,r);o[31]=mix(o[31],-.42+.05*sw,r);o[32]=mix(o[32],.98+.10*sw,r);o[33]=0}else{o[29]+=.008*cos(t)*w;o[28]+=.012*sw*w}
 return o}
function crawl(o,m,v){o.set(PRONE);const w=ss(.05,.35,v);if(w<=0)return o;const a=sin(m.ph*2*PI),R=max(0,a)*w,L=max(0,-a)*w; // a knee drawn up beside him, the elbows take turns
 o[12]-=.24*R;o[14]+=.30*R;o[17]=-1;o[20]+=.24*L;o[22]+=.30*L;o[4]+=.10*a*w;o[7]-=.12*a*w;o[5]+=.08*a*w;o[1]+=.015*w;o[30]+=.05*a*w;o[29]+=.03*w;o[32]+=.3*w;o[8]+=.10*a*w;return o}
// between the four stances the numbers run along one smooth line, so he can turn back at any moment
const lineOf=q=>q<=1?0:1;
function blend(o,m,v){const q=m.q;if(q<.001)return steps(o,into(Q,READY,AIM,m.aim),m,v,false);if(q>2.999)return crawl(o,m,v);
 const i=min(2,floor(q)),t=q-i;let a,b;const p0=()=>steps(M0,into(Q,READY,AIM,m.aim),m,v,false),p1=()=>steps(M1,KNEEL,m,v,true);
 if(i===0){a=p0();b=p1();into(o,a,b,t*t*(3-2*t));o[13]+=.05*sin(PI*t);o[14]-=.05*sin(PI*t);return o} // the right boot lifts and goes back
 if(i===1){a=p1();b=PLANT;const e=t*t*(2-t);return into(o,a,b,e)}
 a=PLANT;b=crawl(M2,m,v);const e=t*(1+t-t*t);return into(o,a,b,e)} // slopes meet at "hands down": no stop on the way
// ---------- from the numbers to 14 bones ----------
const J=Array.from({length:NB},()=>[0,0,0]),BQ=Array.from({length:NB},()=>[0,0,0,1]),v0=[0,0,0],vx=[0,0,0],vy=[0,0,0],vz=[0,0,0],hR=[0,0,0],hL=[0,0,0],tq=[0,0,0,1];
// two bones from a to c, joint towards the pole. fwd +1: folds forward at the joint like an elbow; -1 like a knee
function limb(ja,jb,qa,qc,c,l1,l2,px,py,pz,knee){let dx=c[0]-ja[0],dy=c[1]-ja[1],dz=c[2]-ja[2],d=sqrt(dx*dx+dy*dy+dz*dz)||1e-4,D=cl(d,abs(l1-l2)+.05,(l1+l2)*.999);dx/=d;dy/=d;dz/=d;const k=px*dx+py*dy+pz*dz;px-=k*dx;py-=k*dy;pz-=k*dz;let pl=sqrt(px*px+py*py+pz*pz);if(pl<1e-4){px=0;py=0;pz=1;pl=1}px/=pl;py/=pl;pz/=pl;
 const a=(l1*l1-l2*l2+D*D)/(2*D),h=sqrt(max(0,l1*l1-a*a));for(let i=0;i<3;i++){const e=i===0?dx:i===1?dy:dz,p=i===0?px:i===1?py:pz;jb[i]=ja[i]+e*a+p*h;c[i]=ja[i]+e*D}
 const sg=knee?1:-1; // his front: the side the knee points to, or away from the elbow's point
 for(let s=0;s<2;s++){const A0=s?jb:ja,B0=s?c:jb,L=s?l2:l1;vy[0]=(A0[0]-B0[0])/L;vy[1]=(A0[1]-B0[1])/L;vy[2]=(A0[2]-B0[2])/L;let zx=px*sg,zy=py*sg,zz=pz*sg;const m=zx*vy[0]+zy*vy[1]+zz*vy[2];zx-=m*vy[0];zy-=m*vy[1];zz-=m*vy[2];const l=sqrt(zx*zx+zy*zy+zz*zz)||1;vz[0]=zx/l;vz[1]=zy/l;vz[2]=zz/l;
  vx[0]=vy[1]*vz[2]-vy[2]*vz[1];vx[1]=vy[2]*vz[0]-vy[0]*vz[2];vx[2]=vy[0]*vz[1]-vy[1]*vz[0];qb(s?qc:qa,vx,vy,vz)}}
let lhY=-.02,lhZ=.30; // where this man's gun wants his left hand
// carved men (carvedmen-game.js). BR BL: the balls of the wrists, GO: the middle of the grip, all as the hands were carved round the rifle; FR FL: a hand on its forearm when it isn't on the rifle
const BR=[-.040,.008,-.060],BL=[.050,-.052,.235],GO=[.006,.015,.020],FR=[0,0,0,1],FL=[0,0,0,1],wR=[0,0,0],wL=[0,0,0],q1=[0,0,0,1],q2=[0,0,0,1];let fixed=false;
const qm=(a,b,o)=>{const[x,y,z,w]=a,[X,Y,Z,V]=b;o[0]=w*X+x*V+y*Z-z*Y;o[1]=w*Y-x*Z+y*V+z*X;o[2]=w*Z+x*Y-y*X+z*V;o[3]=w*V-x*X-y*Y-z*Z;return o},qi=(a,o)=>{o[0]=-a[0];o[1]=-a[1];o[2]=-a[2];o[3]=a[3];return o};
const bone=(out,b,q,j,v)=>{const o=b*8;out[o]=q[0];out[o+1]=q[1];out[o+2]=q[2];out[o+3]=q[3];rot(q,v[0],v[1],v[2],v0);out[o+4]=j[0]-v0[0];out[o+5]=j[1]-v0[1];out[o+6]=j[2]-v0[2]};
function wrist(t,g,ball,dy,dz,on,spot,sh){rot(BQ[13],ball[0]+GO[0],ball[1]+GO[1]+dy,ball[2]+GO[2]+dz,v0);for(let i=0;i<3;i++)t[i]=g[i]+v0[i];if(on<1){const a=sh[0]-spot[0],b=sh[1]-spot[1],c=sh[2]-spot[2],l=.07/(hypot(a,b,c)||1);t[0]=mix(spot[0]+a*l,t[0],on);t[1]=mix(spot[1]+b*l,t[1],on);t[2]=mix(spot[2]+c*l,t[2],on)}}
function hand(out,b,arm,fix,on,w,ball){qm(BQ[arm],fix,q1);const g=BQ[13];if(on>=1)for(let i=0;i<4;i++)q1[i]=g[i];else if(on>0){const s=(q1[0]*g[0]+q1[1]*g[1]+q1[2]*g[2]+q1[3]*g[3]<0?-1:1)*on;let l=0;for(let i=0;i<4;i++){q1[i]=q1[i]*(1-on)+g[i]*s;l+=q1[i]*q1[i]}l=sqrt(l)||1;for(let i=0;i<4;i++)q1[i]/=l}bone(out,b,q1,w,ball)}
function fixHands(){if(fixed)return;fixed=true;const o=new Float32Array(NT*8);lhY=-.02;lhZ=.30;solve(Float32Array.from(AIM),o,true,0);qm(qi(BQ[4],q2),BQ[13],FR);qm(qi(BQ[6],q2),BQ[13],FL)}
// a corner of the left hand, hung on a straight arm of the jointed body. w 1: a place, 0: a direction
G.hang=(p,w)=>{fixHands();const o=[0,0,0];rot(FL,p[0]-BL[0]*w,p[1]-BL[1]*w,p[2]-BL[2]*w,o);if(w){o[0]+=.33;o[1]+=.868;o[2]+=.06}return o};
function solve(p,out,cv,jaw){const add=(j,a,q,x,y,z)=>{rot(q,x,y,z,v0);j[0]=a[0]+v0[0];j[1]=a[1]+v0[1];j[2]=a[2]+v0[2];return j};
 J[0][0]=p[0];J[0][1]=max(.135,p[1]);J[0][2]=p[2];qe(BQ[0],p[3],p[4],p[5]);qe(BQ[1],p[6],p[7],p[8]);qe(BQ[2],p[9],p[10],p[11]);
 add(J[1],J[0],BQ[0],0,.18,0);add(J[2],J[1],BQ[1],0,.45,0);if(cv){add(J[3],J[1],BQ[1],-.232,.362,-.004);add(J[5],J[1],BQ[1],.232,.362,-.004)}else{add(J[3],J[1],BQ[1],-.285,.36,.02);add(J[5],J[1],BQ[1],.285,.36,.02)}
 const g=J[13];g[0]=p[0]+p[28];g[1]=p[1]+p[29];g[2]=p[2]+p[30];qe(BQ[13],p[31],p[32],p[33]);
 hR[0]=g[0];hR[1]=g[1]-.015;hR[2]=g[2];if(p[44]<1)for(let i=0;i<3;i++)hR[i]=mix(p[45+i],hR[i],p[44]);
 add(hL,g,BQ[13],0,lhY,lhZ);if(p[34]<1)for(let i=0;i<3;i++)hL[i]=mix(p[35+i],hL[i],p[34]);
 if(cv){wrist(wR,g,BR,0,0,p[44],[p[45],p[46],p[47]],J[3]);wrist(wL,g,BL,lhY+.02,lhZ-.30,p[34],[p[35],p[36],p[37]],J[5]);
  limb(J[3],J[4],BQ[3],BQ[4],wR,.26,.232,p[38],p[39],p[40],false);limb(J[5],J[6],BQ[5],BQ[6],wL,.26,.232,p[41],p[42],p[43],false);hand(out,14,4,FR,p[44],wR,BR);hand(out,15,6,FL,p[34],wL,BL);
  const J_=A.CARVED.JAW,v=A.CARVED.piv,a=jaw*J_.turn*.5;q2[0]=sin(a);q2[1]=q2[2]=0;q2[3]=cos(a);qm(BQ[2],q2,q1);add(vx,J[2],BQ[2],v[0],v[1]-1.45-jaw*J_.drop,v[2]);bone(out,16,q1,vx,v)}
 else{limb(J[3],J[4],BQ[3],BQ[4],hR,.26,.31,p[38],p[39],p[40],false);limb(J[5],J[6],BQ[5],BQ[6],hL,.26,.31,p[41],p[42],p[43],false)}
 for(let s=0;s<2;s++){const b=7+s*3,i=12+s*8;add(J[b],J[0],BQ[0],(s?1:-1)*(cv?.12:.105),.0,0);const c=J[b+2];c[0]=p[i];{const th=p[i+3];c[1]=max(.09,p[i+1],th>0?.092*cos(th)+.205*sin(th):.09)}c[2]=p[i+2];limb(J[b],J[b+1],BQ[b],BQ[b+1],c,.39,.34,p[i+5],p[i+6],p[i+7],true);qe(BQ[b+2],p[i+3],p[i+4],0)}
 for(let b=0;b<NB;b++){const o=b*8,q=BQ[b],v=PIV[b];out[o]=q[0];out[o+1]=q[1];out[o+2]=q[2];out[o+3]=q[3];rot(q,v[0],v[1],v[2],v0);out[o+4]=J[b][0]-v0[0];out[o+5]=J[b][1]-v0[1];out[o+6]=J[b][2]-v0[2]}}
// ---------- each man, every step: how fast, which way, how low ----------
const ang=a=>atan2(sin(a),cos(a)),stanceOf=s=>s.engT>0&&!s.cov?s.stance|0:0;
const fresh=s=>s.mv={x:s.x,z:s.z,vx:0,vz:0,v:0,ph:Math.random(),mx:0,mz:1,q:stanceOf(s)===2?3:stanceOf(s),aim:0,yaw:s.yaw||0,ap:0,kick:0,b:0,id:Math.random(),n:0,out:null,t:-9,m:null,air:0};
let last=-1;function tick(){const now=A.time||0;if(now===last)return;let dt=now-last;last=now;const jump=dt<0||dt>.5;dt=cl(dt,0,.1);
 for(const s of A.REALGUNS?A.REALGUNS.men():A.inf){if(!s.alive)continue;const m=s.mv||fresh(s);const X=s.x-m.x,Z=s.z-m.z;m.x=s.x;m.z=s.z;if(jump||X*X+Z*Z>9){m.vx=m.vz=0;continue}
  const st=stanceOf(s),want=st===2?3:st;if(m.q!==want)m.q=m.q<want?min(want,m.q+dt*C.down):max(want,m.q-dt*C.up);
  const k=1-exp(-dt*10);if(dt>0){m.vx+=(cl(X/dt,-7,7)-m.vx)*k;m.vz+=(cl(Z/dt,-7,7)-m.vz)*k}m.v=hypot(m.vx,m.vz);
  const y=s.yaw||0;m.yaw+=ang(y-m.yaw)*(1-exp(-dt*(m.q>1.6?C.turnLow:C.turn)));
  if(m.v>.12){m.ph=(m.ph+m.v*dt/(m.q>2?1.1:stride(m.v)))%1;const fx=sin(m.yaw),fz=cos(m.yaw),z=(m.vx*fx+m.vz*fz)/m.v,x=(m.vx*fz-m.vz*fx)/m.v;m.mx+=(x-m.mx)*k;m.mz+=(z-m.mz)*k}
  const foe=s.ft&&s.ft.alive!==false?s.ft:null,hot=foe&&(s.engT>0||s.burst>0);m.aim+=((hot&&m.v<1.5?1:0)-m.aim)*(1-exp(-dt*8));
  let ap=0;if(hot){const t=foe.pos||foe,d=hypot(t.x-s.x,t.z-s.z);if(d>2)ap=cl(-atan2((t.y||0)-s.y,d),-.6,.6)}m.ap+=(ap-m.ap)*(1-exp(-dt*6));
  if(s.burst<m.b)m.kick=1;m.b=s.burst||0;m.kick*=exp(-dt*13)}}
{const u0=A.updateInf;A.updateInf=function(dt){u0.apply(this,arguments);tick()}}
// a man on his way up from the ground isn't running yet (units.js multiplies his speed by this)
G.k=s=>{const q=s.mv?s.mv.q:0;return q<.2?1:q>1.4?.1:mix(1,.35,(q-.2)/1.2)};
// how low he really is at this moment, for the player's bullets (guns.js)
G.st=s=>{const q=s.mv?s.mv.q:-1;return q<0?stanceOf(s):q>2.1?2:q>.5?1:0};
// ---------- the pose of one man now ----------
function pose(s,m,now,near){let p=blend(P,m,m.v);if(s.gp&&s.alive&&A.gunPose)A.gunPose(p,s,m);if(s.pc&&s.alive&&A.pcPose)A.pcPose(p,s,m); // a gunner's hands are on his gun (bunkers.js)
 if(s.alive){if(m.q<2.5){const b=sin(now*1.7+m.id*40),w=1-ss(.2,1,m.v);p[6]+=.012*b*w;p[29]+=.006*b*w;if(m.q<.5&&m.aim<.3)p[10]+=.45*w*ss(.3,.8,abs(sin(now*.23+m.id*30)))*sin(now*.31+m.id*50)} // breathing, a look around
  if(m.kick>.02){p[30]-=.045*m.kick;p[31]-=.05*m.kick;p[6]-=.03*m.kick}
  if(abs(m.ap)>.01){const w=max(m.aim,cl(m.q,0,1));p[31]+=m.ap*w;p[6]+=m.ap*.5*w*(m.q<2?1:.3);p[9]+=m.ap*.7*w;if(m.q<2)p[29]-=sin(m.ap)*.12*w}
  const a=s.nd;if(a&&m.q<1.6){const t=a.t||0;if(t<.5)into(p,p,BACKSWING,ss(0,.28,t)*(1-ss(.36,.5,t)));if(t>.36&&t<1.05)into(p,p,THROW,ss(.36,.5,t)*(1-ss(.62,1.05,t)))}
  if(s.entry&&s.mesh&&s.mesh.rotation.x>.1){p[6]+=.35;p[3]+=.15}}
 else{const t=s.deadT||0;if(m.dead===undefined){m.dead=m.id<.62?1:2;m.v=0}if(m.q>1.6)into(p,p,FACE,ss(0,.55,t));else{const E=m.dead===2&&m.q<.6?BACK:FACE;into(p,p,KNEES,ss(0,.30,t)*(E===BACK?.55:1));into(p,p,E,ss(.16,.68,t)*ss(0,.68,t))}}
 if(s.lk&&s.alive&&A.lookPose)A.lookPose(p,s.lk); // a friend looking around in the boat or plane (together.js)
 // boots and belly on the slope, for men close enough to see it
 let tilt=0;const low=s.alive?ss(1.2,2.6,m.q):ss(.2,.6,s.deadT||0);if(!s.lift&&A.H){const fx=sin(m.yaw),fz=cos(m.yaw),h0=A.H(s.x,s.z);if(low>0){const L=!s.alive&&m.dead===2&&m.q<.6?-1.4:1.5;tilt=-atan2((A.H(s.x+fx*L,s.z+fz*L)-h0)/L,1)*low;tilt=cl(tilt,-.7,.7)}
  if(near&&low<1&&abs(s.y-h0)<.3){let d=0;for(let i=12;i<21;i+=8){const x=p[i]*K,z=p[i+2]*K,h=cl((A.H(s.x+x*fz+z*fx,s.z-x*fx+z*fz)-h0)/K,-.22,.22)*(1-low);p[i+1]+=h;d=min(d,h)}p[1]+=d;}}
 m.tilt=tilt;if(A.REALGUNS){const l=A.REALGUNS.spot(A.REALGUNS.of(s)).l;lhY=l[0];lhZ=l[1]}if(m.cv){fixHands();if(A.REALGUNS){const l=A.REALGUNS.spot(A.REALGUNS.of(s)).l;lhY=l[0];lhZ=l[1]}}
 // the jaw: one block that drops with his words (X.jaw in carvedmen-game.js), 0 shut to 1 open
 solve(p,m.out,m.cv,m.cv?A.CARVED.jaw(s,m,now):0);
 const j=m.j||(m.j=new Float32Array(NB*3+6));for(let b=0;b<NB;b++){j[b*3]=J[b][0];j[b*3+1]=J[b][1];j[b*3+2]=J[b][2]}for(let i=0;i<3;i++){j[NB*3+i]=hR[i];j[NB*3+3+i]=hL[i]}}
// ---------- drawing: called by crowd.js instead of its own three draws ----------
const sets=new Map();let home=null;
function setFor(g,mat){let q=sets.get(g);if(!q){const c=new T.BufferGeometry();for(const k in g.attributes)c.setAttribute(k,g.attributes[k]);c.setIndex(g.index);sets.set(g,q={g:c,mat,n:0,cap:0});grow(q,64)}return q}
function grow(q,cap){const o=q.im,oa=q.row;if(o){home.remove(o);o.dispose()}const c=new T.BufferGeometry();for(const k in q.g.attributes)if(k!=='aRow')c.setAttribute(k,q.g.attributes[k]);c.setIndex(q.g.index);q.g=c;q.row=new T.InstancedBufferAttribute(new Float32Array(cap),1);q.row.setUsage(T.DynamicDrawUsage);c.setAttribute('aRow',q.row);
 const im=q.im=new T.InstancedMesh(c,skinMat(q.mat,'crowd'),cap);im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.frustumCulled=false;im.count=0;home.add(im);if(o){im.instanceMatrix.array.set(o.instanceMatrix.array);q.row.array.set(oa.array)}q.cap=cap}
let able=null;G.ready=rn=>{if(able===null){const c=rn&&rn.capabilities;if(!c)return false;able=!!c.isWebGL2&&c.maxVertexTextures>0;if(able){G.hook();hookSkins()}}return able&&G.on&&!!G.hooked};
// roads, rails and pavements are laid 0.3 m above the ground height: men on them stand on top (looks only)
let RD=null,RM=null;const RN=A.SIZE|0||1240;
function roads(M){RM=M;RD=null;if(!M)return;RD=new Uint8Array(RN*RN);const H=RN/2,line=(r,w,h)=>{const R=w/2+.3;for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1,x0=max(0,floor(min(a[0],b[0])-R+H)),x1=min(RN-1,floor(max(a[0],b[0])+R+H)),z0=max(0,floor(min(a[1],b[1])-R+H)),z1=min(RN-1,floor(max(a[1],b[1])+R+H));
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const X=x+.5-H,Z=z+.5-H,t=cl(((X-a[0])*dx+(Z-a[1])*dz)/L2,0,1);if(hypot(X-a[0]-dx*t,Z-a[1]-dz*t)<R){const k=z*RN+x;if(RD[k]<h)RD[k]=h}}}};
 if(M.real&&M.real.streets)for(const q of M.real.streets){line(q.pts,q.w+(q.town?2.3:0),q.town?32:27)}else for(const r of M.roads||[])line(r,8,32);for(const r of M.rails||[])line(r,5,36);for(const q of M.airstrips||[])line([[q[0],q[1]],[q[2],q[3]]],q[4],22)}
G.road=()=>0; // roads lie on the ground now (world.js drape)
let frame=0;G.draw=function(far,o){if(home!==A.scene){home=A.scene;sets.clear()}tick();const t0=performance.now(),now=A.time||0,{fr,sp,zoomK,cx,cz,plain}=o;frame++;G.posed=0;let men=0;const stp=A.CLAY?A.CLAY.step():0,hld=stp>0&&A.CLAY.holds();if(A.CLAY)A.CLAY.begin();for(const q of sets.values())q.n=0;const all=A.REALGUNS?A.REALGUNS.men():A.inf;need(max(64,all.length));
 for(let i=0;i<all.length;i++){const s=all[i],r=s.mesh;if(!r||!r.isMesh)continue;if(s.legs||!r.visible||r.parent!==home){r.layers.set(0);continue}const pos=r.position,D=hypot(pos.x-cx,pos.z-cz),Z=D*zoomK,cy=A.CLAY&&A.CLAY.on?A.CLAY.shape(r.geometry,Z>A.CLAY.limit(),s,Z):null,g=cy?cy[0]:shape(r.geometry,Z>plain);if(!g){r.layers.set(0);continue}r.layers.mask=0;
  if(D>far)continue;sp.center.set(pos.x,pos.y+.9,pos.z);sp.radius=2.2;const vis=fr.intersectsSphere(sp);sp.radius=1.5;if(!vis)continue;
  const m=s.mv||fresh(s);if(!m.out){m.out=new Float32Array(NT*8);m.t=-9}
  {const cv=!!(cy&&cy[0].userData.cv);if(cv!==!!m.cv){m.cv=cv;m.t=-9;m.done=false}}
  const ev=Z>C.quarter?4:Z>C.half?2:1;const sf=stp?floor(now*stp+m.id):0;let nw=false;if(m.t<-1||now<m.t||now!==m.t&&(stp?sf!==m.sf:(frame+i)%ev===0||now-m.t>.12)&&!(!s.alive&&s.deadT>1&&m.done)){nw=true;m.sf=sf;pose(s,m,now,Z<C.near);m.t=now;m.done=!s.alive&&s.deadT>1;G.posed++}
  const q=setFor(g,r.material);if(q.n>=q.cap)grow(q,q.cap*2);
  // the figure stands on the ground: the hop and the squeeze other files give the old stiff man don't count
  const rd=s.lift?0:G.road(s.x,s.z);m.rd=m.rd===undefined||Z>C.half?rd:m.rd+(rd-m.rd)*.22;const y=(s.alive?0:.05*min(1,(s.deadT||0)*2))+m.rd+(abs(pos.y-s.y)<.3||s.alive&&!s.entry?abs(pos.y-s.y)<.9?s.y:pos.y:pos.y);
  // stop motion: he stays put until his next pose. Men carried by a boat, truck, parachute or gun nest move with it
  m.held=hld&&s.alive&&!(s.entry||s.ride||s.car||s.dd||s.pc||s.gp||s.gh);if(!m.held||nw||m.wx===undefined||hypot(pos.x-m.wx,pos.z-m.wz)>1.5){m.wx=pos.x;m.wz=pos.z;m.y=y;m.ww=m.yaw}
  const e=q.im.instanceMatrix.array,k=q.n*16,c=cos(m.ww)*K,d=sin(m.ww)*K,a=cos(m.tilt||0),b=sin(m.tilt||0);
  e[k]=c;e[k+1]=0;e[k+2]=-d;e[k+3]=0;e[k+4]=d*b;e[k+5]=K*a;e[k+6]=c*b;e[k+7]=0;e[k+8]=d*a;e[k+9]=-K*b;e[k+10]=c*a;e[k+11]=0;e[k+12]=m.wx;e[k+13]=m.y;e[k+14]=m.wz;e[k+15]=1;
  if(s.pc&&A.pcTilt)A.pcTilt(s,e,k);m.out[23]=Z<C.near&&A.CHAT&&s.alive&&!m.cv?A.CHAT.jaw(s):0;bones.set(m.out,men*W*4);q.row.array[q.n]=men;q.n++;if(cy)for(let h=1;h<cy.length;h++){const u=setFor(cy[h],r.material);if(u.n>=u.cap)grow(u,u.cap*2);const w=u.im.instanceMatrix.array,j=u.n*16;for(let a=0;a<16;a++)w[j+a]=e[k+a];u.row.array[u.n++]=men}men++}
 for(const q of sets.values()){q.im.count=q.n;q.im.visible=q.n>0;if(q.n){q.im.instanceMatrix.needsUpdate=true;q.row.needsUpdate=true}}if(men)BT.value.needsUpdate=true;G.ms+=(performance.now()-t0-G.ms)*.05;return men};
// the man where the picture shows him, for the player's own shots (units.js): with stop motion he is up to a step behind
G.seen=s=>{const m=s.mv;if(!m||!m.held||A.time-m.t>.12||!A.CLAY.holds())return s;const o=m.see||(m.see=Object.create(s));o.x=m.wx;o.y=m.y;o.z=m.wz;o.yaw=m.ww;return o};
// ---------- handing over to the jointed bodies (gore.js, ragdoll.js) ----------
const world=(m,x,y,z,o,i)=>{const a=cos(m.tilt||0),b=sin(m.tilt||0),Y=y*a-z*b,Z=y*b+z*a,w=m.held,c=cos(w?m.ww:m.yaw),d=sin(w?m.ww:m.yaw);o[i]=(w?m.wx:m.x)+K*(x*c+Z*d);o[i+1]=(m.y||0)+K*Y;o[i+2]=(w?m.wz:m.z)+K*(-x*d+Z*c)};
// where the muzzle is, for the flash; null when he isn't being drawn
const mz=[0,0,0];G.muzzle=s=>{const m=s.mv;if(!m||!m.out||!s.mesh||!s.mesh.isMesh||A.time-m.t>.3||s.legs)return null;const b=m.out,o=13*8;const z=A.REALGUNS?A.REALGUNS.spot(A.REALGUNS.of(s)).m:[1.12,.89];rot([b[o],b[o+1],b[o+2],b[o+3]],.26,z[0],z[1]+.04,v0);world(m,v0[0]+b[o+4],v0[1]+b[o+5],v0[2]+b[o+6],mz,0);return mz};
// the joints a ragdoll starts from (same order as ragdoll.js; its left is -x)
G.joints=(s,X)=>{const m=s.mv;if(!m||!m.j||A.time-m.t>.3)return false;const j=m.j,b=m.out,w=(k,i)=>world(m,j[k*3],j[k*3+1],j[k*3+2],X,i*3),off=(bn,x,y,z,i)=>{const o=bn*8;rot([b[o],b[o+1],b[o+2],b[o+3]],x,y,z,v0);world(m,v0[0]+b[o+4],v0[1]+b[o+5],v0[2]+b[o+6],X,i*3)};
 off(2,0,1.70,0,0);off(1,-.33,1.38,.02,1);off(1,.33,1.38,.02,2);off(1,0,1.02,0,3);w(7,4);w(10,5);w(4,6);w(6,7);w(14,8);w(15,9);w(8,10);w(11,11);w(9,12);w(12,13);off(1,0,1.2,-.2,14);off(13,.26,1.1,-.12,15);off(13,.26,1.1,.83,16);return true};
// gore.js without ragdolls: a man hit while kneeling or lying falls from there, not from standing
G.fell=q=>{const m=q.mv;if(!m||!q.lie)return;if(m.q>1.6){q.lie.dir=1;q.lie.e0=1}else if(m.q>.5)q.lie.b=[.5,.15,-1.2,-1.35,-1.3,.5]};
// ---------- the jointed bodies (crews, riders, wounded, men being helped) bend their knees and elbows too ----------
const bent=new WeakMap();
A.knees=function(m,hy,aL,aR,lL,lR){if(able===false||!m||m.rag||!m.geo||!m.geo.leg)return;const now=A.time||0,S=m.kn||(m.kn={a:[lL,lR],k:[0,0],e:[0,0],t:now}),dt=cl(now-S.t,0,.1),f=S.n?1-exp(-dt*14):1;S.t=now;S.n=1;
 for(let i=0;i<2;i++){const a=i?lR:lL,da=a-S.a[i];S.a[i]=a;let k=.08;if(hy>=.7){if(da<-.002)k=.35+.95*(1-min(1,abs(a)/.8));else if(abs(a)>.02)k=a>.3?.35:.12}else if(hy<.25)k=.2;else k=a<-.2?cl(-a+.05,0,1.9):a<.6?1.25*(1-hy/.8)+.3:.2;S.k[i]+=(k-S.k[i])*f;bend(m.legs[i],m.geo.leg,S.k[i],-.41);
  const b=i?aR:aL,e=abs(b)<.95&&hy>.7?1.15-.25*b:b<-2.1?.3:.45;S.e[i]+=(e-S.e[i])*f;bend(m.arms[i],m.geo.arm,-S.e[i],-.29)}};
function bend(g,base,a,y){const c=g.children[0];if(!c||!c.isMesh)return;let q=bent.get(c);if(c.geometry===base){if(!q||q.base!==base){const n=new T.BufferGeometry();for(const k in base.attributes)n.setAttribute(k,base.attributes[k]);n.boundingSphere=new T.Sphere(new T.Vector3(0,-.4,0),1);const at=new T.InstancedBufferAttribute(new Float32Array([0,y]),2);at.setUsage(T.DynamicDrawUsage);n.setAttribute('aBend',at);bent.set(c,q={n,at,base})}c.geometry=q.n;if(c.material&&c.material.isMeshLambertMaterial&&!/^gait/.test(c.material.customProgramCacheKey()))c.material=skinMat(c.material,'bend')}
 if(q&&c.geometry===q.n&&abs(q.at.array[0]-a)>.004){q.at.array[0]=a;q.at.needsUpdate=true}}
G.test={KEYS:{READY,AIM,KNEEL,PLANT,PRONE,HUNCH,BACKSWING,THROW,KNEES,FACE,BACK},stride,duty,shape,sets};
})(window.AH);
