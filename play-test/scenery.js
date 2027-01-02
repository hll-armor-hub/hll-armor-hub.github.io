// Ground and scenery of the puppet look (Kevin, 2027-01-02: every map at Carentan's level). Test only, puppet look only.
// Nothing in this file is solid, hides a man who is not hidden today, or uses up the game's dice: everything hangs on a hash of its place.
// Ground colours: the art director's targets on screen (see NOTES.md). Loaded after dress.js, before ui.js.
(function(A){'use strict';
const T=window.THREE,L=A.LOOK;if(!T||!L||A.HEADLESS)return;const{floor,sin,cos,max,min,hypot,abs,round,sqrt,PI}=Math;
const S=A.SCN={};const C3=(r,g,b)=>new T.Vector3(r,g,b),c01=v=>v<0?0:v>1?1:v,ss=(a,b,x)=>{x=c01((x-a)/(b-a));return x*x*(3-2*x)};
const h1=S.h1=(x,z,k)=>{const s=sin(x*12.9898+z*78.233+(k||0)*37.719)*43758.5453;return s-floor(s)};
const lo=()=>A.sel&&A.sel.q==='low',hi=()=>A.sel&&A.sel.q==='high';
// ---------- what the ground of each map is made of ----------
// a,a2: the open ground and its patches; b,b2: bare earth; v: how much of the map's own field colours stays; f: forest floor; road kinds: see RK
const GRASS={a:[.297,.303,.128],a2:[.348,.322,.165],b:[.300,.245,.180],b2:[.343,.283,.213],f:[.215,.190,.115],v:.75},SNOW={a:[.740,.712,.715],a2:[.645,.628,.640],b:[.330,.262,.190],b2:[.420,.385,.345],f:[.50,.48,.465],v:.25};
const BASE={grass:GRASS,snow:SNOW,sand:{a:[.366,.338,.290],a2:[.340,.312,.268],b:[.325,.297,.255],b2:[.345,.318,.277],f:[.3,.28,.2],v:.5},ash:{a:[.262,.238,.210],a2:[.284,.256,.224],b:[.240,.218,.192],b2:[.278,.250,.216],f:[.22,.24,.13],v:.8},red:{a:[.272,.296,.135],a2:[.335,.335,.145],b:[.345,.236,.173],b2:[.375,.272,.210],f:[.200,.210,.100],v:.6}};
// 1 setts 2 rolled stone 3 dirt 4 red earth 5 sand 6 steel planks 7 kerb 8 ballast 9 as painted 10 worn track 11 field rows 12 brick paving 13 asphalt 14 snowed over
const RC=[[0,0,0],[.335,.310,.285],[.345,.308,.252],[.325,.264,.196],[.345,.228,.162],[.335,.306,.262],[.285,.272,.240],[.350,.328,.295],[.265,.252,.236],[0,0,0],[.27,.215,.145],[0,0,0],[.335,.245,.208],[.255,.250,.243],[.42,.39,.35],[0,0,0]];
const RK={def:{main:2,street:2,lane:3,town:{main:1,street:1,lane:2}},kursk:{main:3,street:3,lane:3},hurtgen:{main:4,street:4,lane:4},utah:{main:2,street:2,lane:3},sme:{main:2,street:2,lane:3},smdm:{main:2,street:2,lane:3},omaha:{main:2,street:2,lane:3},driel:{main:12,street:12,lane:2},smolensk:{main:1,street:1,lane:3},foy:14,kharkov:14,stalingrad:14,phl:{main:2,street:2,lane:3}};
const key=()=>(A.mapKey||'').replace('_night','');
S.base=()=>A.iwo?'ash':A.tropical?'red':A.desert?'sand':A.winter?'snow':'grass';
const roadKind=s=>{const q=RK[key()]||RK.def;if(typeof q==='number')return q;const t=s.town&&q.town||q;return t[s.kind]||q[s.kind]||3};
// ---------- the surface ----------
const U={uGa:{value:C3()},uGa2:{value:C3()},uGb:{value:C3()},uGb2:{value:C3()},uGf:{value:C3()},uRc:{value:RC.map(c=>C3(...c))},uGi:{value:new T.Vector4()}}; // uGi: wet, base number, how much own colour, dust
S.U=U;
const GP=`uniform vec3 uGa,uGa2,uGb,uGb2,uGf,uRc[16];uniform vec4 uGi;
`;
const ground=`
 vec4 e=cT(bu*0.2,8.0),e2=cT(bu*0.021+0.37,8.0),e3=cT(bu*0.072+0.2,8.0);float big=e2.b,mid=e3.b,det=0.84+0.32*e.b,kd=floor(vCk.x+0.5),wet=uGi.x,pud=0.0,padw=0.0;vec3 a=vec3(0.0);if(kd>14.5)discard;
 if(kd<0.5){float n=(mid-0.5)*0.9+(big-0.5)*0.5+(e.b-0.5)*0.35;
  vec3 own=clamp(cc/max(vec3(cl),vec3(0.02))*(cl/0.45),vec3(0.45),vec3(1.7));
  a=mix(uGa,uGa2,smoothstep(0.38,0.66,big*0.6+mid*0.4))*(uGi.y<0.5||uGi.y>3.5?mix(vec3(1.0),vec3(0.70+0.66*cl)*mix(vec3(1.0),own/max(dot(own,vec3(0.333)),0.1)*vec3(0.94,0.88,1.42),0.6),uGi.z):vec3(1.0));
  float fl=smoothstep(0.25,0.75,clamp(-vCk.x*2.0,0.0,1.0)+n*0.5);a=mix(a,uGf*(0.8+0.4*mid),fl);
  float br=smoothstep(0.15,0.85,vCk.y+n*0.55);vec3 b=mix(uGb,uGb2,smoothstep(0.35,0.65,mid));
  if(uGi.y>0.5&&uGi.y<1.5){br=smoothstep(0.30,0.90,vCk.y*0.95+n*0.5-0.05);a*=1.0-0.10*fl;det=mix(0.95+0.10*e.b,det,br);}
  else if(uGi.y<0.5||uGi.y>3.5){vec4 g=cT(bu*0.83,8.0);det*=mix(0.80+0.40*g.b,1.0,br)*1.0;sl+=g.rg*0.45*(1.0-br)*nearK;}
  else if(uGi.y<2.5){vec2 w=bu+vec2(mid,big)*1.6;float s=sin(w.x*5.2+w.y*2.1+mid*5.0);sl.x+=s*0.16*(1.0-br)*nearK;float st=smoothstep(0.80,0.90,texture(uSh,vec3(bu*0.43,8.0)).b);a=mix(a,uGb*0.9,st*0.5*(0.4+br));}
  a=mix(a,b,br);sl+=e.rg*mix(0.55,0.95,br)*(uGi.y>0.5&&uGi.y<1.5?0.55:1.0);pud=br*smoothstep(0.58,0.66,e2.a*0.4+e3.a*0.6)*step(0.3,wet)*(1.0-step(1.5,uGi.y)*step(uGi.y,2.5));
  if(vCk.z<-0.02&&uGi.y>3.5){ // rice fields in strips between low earth banks
   vec2 q=vec2(bu.x*0.92+bu.y*0.39,bu.y*0.92-bu.x*0.39);q.y+=sin(q.x*0.021)*5.0;vec2 sz=vec2(46.0,13.0);q.x+=23.0*mod(floor(q.y/sz.y),2.0);vec2 id=floor(q/sz),f=abs(fract(q/sz)-0.5)*sz;float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453),bk=min(sz.x*0.5-f.x,sz.y*0.5-f.y)+(e.a-0.5)*0.35;
   float aw=max(fwidth(q.y),0.02),di=(1.0-smoothstep(0.42,0.60+aw,bk)),m=smoothstep(0.35,0.65,-vCk.z+n*0.3),fa=smoothstep(0.13,0.05,fwidth(q.y)),rw=mix(1.0,0.93+0.14*smoothstep(0.2,0.8,abs(fract(q.y*4.5+e.a*0.6)-0.5)*2.0),fa);
   vec3 ri=h<0.45?vec3(0.215,0.330,0.090):h<0.72?vec3(0.300,0.340,0.110):vec3(0.235,0.240,0.175);float wa=step(0.72,h);ri*=(0.86+0.28*mid)*mix(rw,1.0,wa*0.6);
   ri=mix(ri,mix(uGb,uGa,smoothstep(0.35,0.6,mid))*0.95,di);a=mix(a,ri,m);br*=1.0-m;padw=m*(1.0-di)*mix(0.12,0.9,wa);sl*=1.0-0.7*padw;}
  if(vCk.z>0.02){float pv=smoothstep(0.35,0.65,vCk.z+n*0.5);if(pv>0.0){vec4 c=cT(bu*0.3125,7.0);vec3 p=uRc[1]*(0.55+1.0*c.b);p=mix(p,b*det,smoothstep(0.50,0.72,e3.a*0.6+e2.a*0.4)*0.55);if(uGi.y>0.5&&uGi.y<1.5)p=mix(p,a,0.55);a=mix(a,p,pv);det=mix(det,1.0,pv);sl=mix(sl,c.rg*1.1,pv);}}}
 else{float s=vCk.y,hw=abs(vCk.z),as=abs(s),ed=hw-as+(e.a-0.5)*0.9+(e3.a-0.5)*1.1;vec3 rc=uRc[int(kd)];
  float rt=smoothstep(0.62,0.22,abs(as-1.5+(e3.b-0.5)*0.5))*step(1.7,hw),cr=smoothstep(0.85,0.35,as+(e.a-0.5)*0.9);
  if(vCk.z>0.0&&kd<6.5&&ed<0.28)discard;
  if(kd<1.5||kd>11.5&&kd<12.5){vec4 c=kd<1.5?cT(bu*0.3125,7.0):cT(bu.yx*0.62,3.0);a=rc*(0.50+1.05*c.b);sl=c.rg*1.0;float du=smoothstep(0.40,0.74,e3.a*0.55+e2.a*0.45+(as/max(hw,1.0)-0.6)*0.14);a=mix(a,uGb2*det,du*0.5);det=1.0;pud=smoothstep(0.56,0.62,e3.a*0.5+e2.b*0.5+(c.a-0.5)*0.06)*step(0.3,wet);}
  else if(kd<2.5||kd>12.5&&kd<13.5){vec4 g=cT(bu*0.62,8.0);a=rc*(0.80+0.40*g.b);sl=g.rg*0.45+e.rg*0.3;a*=1.0-0.14*rt;a=mix(a,uGb*det,smoothstep(0.42,0.80,e3.a*0.6+(1.0-min(ed,2.0)*0.5)*0.35)*0.6);pud=rt*smoothstep(0.52,0.60,e3.a*0.5+e2.b*0.5)*step(0.3,wet);}
  else if(kd<5.5){a=mix(rc,rc*1.18,mid);a*=1.0-0.24*rt;sl=e.rg*0.9;sl.x+=0.0;if(kd<3.5)a=mix(a,mix(uGa,uGa2,mid)*0.92,cr*smoothstep(0.35,0.55,e3.b)*0.75);else if(kd>4.5)a=mix(a,uGa,cr*0.45);float mu=step(0.75,wet);pud=max(rt,mu*0.5*cr)*smoothstep(0.50-0.12*mu,0.58-0.08*mu,e3.a*0.5+e2.b*0.5)*step(0.3,wet)*step(kd,4.5);a*=1.0+0.10*mu*(1.0-rt);}
  else if(kd<6.5){vec2 q=bu/vec2(0.40,3.05);q.y+=0.5*mod(floor(q.x),2.0);vec2 f=fract(q),w=fwidth(q);float jt=max(1.0-smoothstep(0.03,0.03+w.x*1.5,min(f.x,1.0-f.x)),1.0-smoothstep(0.005,0.005+w.y*1.5,min(f.y,1.0-f.y)));vec2 h=vec2(fract(q.x*3.0)-0.5,(fract(bu.y/0.13)-0.5));float ho=(1.0-smoothstep(0.26,0.34,length(h)))*smoothstep(0.06,0.02,px);a=rc*(1.0-0.45*jt*smoothstep(0.5,0.1,w.x))*(1.0-0.62*ho)*(0.85+0.3*mid);a=mix(a,uGb2,smoothstep(0.48,0.72,e3.a*0.55+e2.a*0.45)*0.7);cGloss=0.10;}
  else if(kd<7.5){vec2 q=vec2(bu.x+bu.y,bu.x-bu.y)*0.62,f=abs(fract(q)-0.5);vec4 g=cT(bu*0.5,2.0);a=rc*(0.80+0.34*g.b);a*=1.0-0.28*smoothstep(0.455,0.49,max(f.x,f.y))*nearK;sl=e.rg*0.3;if(uGi.y>0.5&&uGi.y<1.5)a=mix(a,uGa*0.95,smoothstep(0.30,0.62,0.25+mid*0.6));}
  else if(kd<8.5){vec4 g=cT(bu*0.9,7.0);a=rc*(0.45+1.1*g.b);sl=g.rg*1.5;if(vCk.z!=0.0){if(2.1-as+(e.a-0.5)*1.0<0.0)discard;
   float al=abs(vCk.z),w=fwidth(al)+0.001,f=abs(fract(al/0.68)-0.5)*0.68,ti=(1.0-smoothstep(0.12,0.12+w,f))*(1.0-smoothstep(1.28,1.30,as))*smoothstep(0.6,0.15,w),ra=abs(as-0.75),rl=1.0-smoothstep(0.045,0.045+max(w,0.02),ra);
   if(vCk.z<0.0){vec4 c=cT(bu*0.3125,7.0);a=uRc[1]*(0.50+1.05*c.b);a=mix(a,uGb2,smoothstep(0.40,0.74,e3.a*0.55+e2.a*0.45)*0.5);sl=c.rg;ti=0.0;}
   vec4 wd=cT(vec2(s*0.9,al*0.3),5.0);a=mix(a,vec3(0.15,0.115,0.085)*(0.5+wd.b),ti);a=mix(a,mix(vec3(0.20,0.13,0.09),vec3(0.42,0.41,0.40),smoothstep(0.035,0.02,ra)),rl);sl*=1.0-max(ti*0.6,rl);}}
  else if(kd<9.5){a=cc*0.72+0.05;sl=e.rg*0.8;}
  else if(kd<10.5){if(e.a*0.35+e3.a*0.65<0.44)discard;a=mix(mix(uGa,uGa2,big),mix(uGb,uGb2,mid),0.55*smoothstep(0.44,0.66,e.a*0.35+e3.a*0.65));sl=e.rg*0.9;}
  else if(kd<11.5){float k=smoothstep(0.42,0.5,cc.b/max(cc.r,0.01));a=mix(uGa2*0.92,uGb*0.78,k);sl=e.rg;if(e.a*0.6+e3.a*0.4<0.40)discard;}
  else{float sn=smoothstep(0.20,0.80,0.56+(mid-0.5)*0.9+(e.b-0.5)*0.5-rt*0.34+cr*0.14);a=mix(uGb*1.1,uGa*0.92,sn*0.80);sl=e.rg*mix(0.8,0.3,sn);pud=rt*(1.0-sn)*smoothstep(0.50,0.60,e3.a)*0.6;}
 }
 a*=det;{float dk=1.0-0.30*wet*(uGi.y>0.5&&uGi.y<1.5?0.2:1.0);a*=dk;vec3 VV=normalize(vViewPosition);float nv=max(dot(normal,VV),0.0),fz=pow(1.0-nv,4.0);pud*=step(0.3,wet);sl*=1.0-0.9*pud;a=mix(a,a*0.66,pud);float am=dot(ambientLightColor,vec3(0.3333));pud=max(pud,padw);cEm=vec3(0.50,0.54,0.58)*am*(pud*(0.14+0.50*fz)+wet*0.05*fz);cGloss=max(cGloss,0.03+0.14*wet);cPow=24.0;}
 if(uGi.w>0.5){a=uGa;sl=vec2(0.0);cEm=vec3(0.0);cGloss=0.0;}cc=a;`;
const c0=A.craft;A.craft=function(m,opt){const fresh=!opt.basic&&!m.userData.craft,r=c0(m,opt);if(!fresh||!(opt.gnd||opt.road))return r;m.userData.sc=1;const b=m.onBeforeCompile,k=m.customProgramCacheKey;
 m.onBeforeCompile=function(sh,rn){b.call(m,sh,rn);Object.assign(sh.uniforms,U);if(L.mode!==2)return; /* three.js keeps the uniforms of the look compiled last: every look gets them */const f=sh.fragmentShader,i=f.indexOf('bu=vCp.xz;{float sat='),j=(k=>k<0?f.indexOf('diffuseColor.rgb=clamp(cc,0.0,1.0);'):k)(f.indexOf('normal=cBump(normal,-vViewPosition,bu,sl,'));if(i<0||j<0){console.warn('scenery: ground shader changed');return}
  sh.fragmentShader=GP+f.slice(0,i)+'bu=vCp.xz;{'+ground+'}\n '+f.slice(j)};
 m.customProgramCacheKey=()=>k.call(m)+(L.mode===2?'|sc1':'');return r};
// ---------- which triangle is what ----------
const GS=A.SIZE/310;let SG=null;
function segs(M){const g=new Map(),add=(a,b,o)=>{const q={a,b,o},R=o.w/2+3;for(let i=floor((min(a[0],b[0])-R)/16);i<=floor((max(a[0],b[0])+R)/16);i++)for(let j=floor((min(a[1],b[1])-R)/16);j<=floor((max(a[1],b[1])+R)/16);j++){const k=i*4096+j;let l=g.get(k);if(!l)g.set(k,l=[]);l.push(q)}};
 const line=(P,o)=>{for(let i=0;i<P.length-1;i++)add(P[i],P[i+1],o)};
 if(M.real)for(const s of M.real.streets)line(s.pts,{w:s.w,k:roadKind(s),town:!!s.town});else for(const r of M.roads)line(r,{w:A.desert?7.5:8,k:key()==='tobruk'||key()==='elalamein'&&r===M.roads[0]?13:key()==='hue'?13:A.tropical?4:A.desert?5:3});
 if(M.real)for(const p of M.real.paths||[])line(p.pts.map(q=>[q[0]-A.HALF,q[1]-A.HALF]),{w:p.w,k:A.winter?14:3,path:1});
 return g}
function near(x,z){const l=SG.get(floor(x/16)*4096+floor(z/16));if(!l)return null;let b=null,bd=1e9;for(const q of l){const dx=q.b[0]-q.a[0],dz=q.b[1]-q.a[1],n=dx*dx+dz*dz||1,t=c01(((x-q.a[0])*dx+(z-q.a[1])*dz)/n),d=hypot(q.a[0]+dx*t-x,q.a[1]+dz*t-z)-q.o.w*.001;if(d<bd){bd=d;b=q}}return b?[b,bd]:null}
S.near=(x,z)=>SG&&near(x,z);
// how far from the middle of the nearest road's edge; big when there is none within about 16 m
S.road=(x,z)=>{const q=SG&&near(x,z);return q?q[1]-q[0].o.w/2-(q[0].o.town&&q[1]>q[0].o.w/2?1.5:0):99};
const LIN=h=>{const c=new T.Color(h),s=c.r+c.g+c.b;return[c.r/s,c.g/s,c.b/s]},same=(r,g,b,q)=>{const s=r+g+b||1;return abs(r/s-q[0])+abs(g/s-q[1])+abs(b/s-q[2])<.012};
const RUT=[0x5a2c19,0x6f6a34,0x8c7656,0xc8b38d,0xa48d6a,0x4a3f30,0x3a3029,0x8e8478,0xbfc4c8,0x4f493e,0x55524a].map(LIN),TRK=[0x5e3320,0x7a4a2c,0x9c8564,0xc6b08a,0x8f969c,0xaeb4b9].map(LIN),ROW=[0x3a2f22,0x8f8452].map(LIN),KERB=LIN(0x8d877a),ROCK=[0x5c5348,0x8b8172].map(LIN),PSP=LIN(0x6f6a5a);
function tag(m){const g=m.geometry,ix=g.index,P=g.attributes.position.array,C=g.attributes.color&&g.attributes.color.array,n=P.length/3,K=new Float32Array(n*3),col=m.material.color;if(!ix)return;const I=ix.array;
 for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,x=(P[a]+P[b]+P[c])/3,z=(P[a+2]+P[b+2]+P[c+2])/3,r=C?C[a]:col.r,gg=C?C[a+1]:col.g,bb=C?C[a+2]:col.b,is=q=>same(r,gg,bb,q);let k=9,h=0,q=null;
  const N=near(x,z),on=N&&N[1]<N[0].o.w/2+.9;
      if(!C&&on&&!ROCK.some(is)&&!RAIL(r,gg,bb)){k=N[0].o.k;q=N[0];h=N[0].o.w/2;if(N[0].o.town&&(k===1||k===12||k===13))h=-h}else if(C&&!(m.userData.streets)&&RUT.some(is)&&(on||is(PSPSEAM)))k=15;else if(C&&on&&(m.userData.streets&&!N[0].o.town&&!TRK.some(is)||N[0].o.k===13)){k=N[0].o.k;q=N[0];h=N[0].o.w/2}else if(C&&N&&N[0].o.town&&N[1]>N[0].o.w/2-.2&&is(KERB))k=7;else if(ROCK.some(is)&&(!on||rail(x,z))||RAIL(r,gg,bb)){k=8;const q=rail(x,z);if(q){if(RAIL(r,gg,bb))k=15;else for(const v of[a,b,c]){const t=(P[v]-q.a[0])*q.ux+(P[v+2]-q.a[1])*q.uz;K[v]=8;K[v+1]=(P[v]-q.a[0])*-q.uz+(P[v+2]-q.a[1])*q.ux;K[v+2]=(q.l+t+1)*(TRAM[key()]?-1:1)}if(k===8)continue}else if(RAIL(r,gg,bb))k=9}else if(A.tropical&&is(PSP)||A.iwo&&is(PSP))k=6;else if(TRK.some(is))k=10;else if(ROW.some(is))k=11;else if(on&&(!C||m.userData.streets)){k=N[0].o.k;q=N[0];h=N[0].o.w/2;if(N[0].o.town&&(k===1||k===12||k===13))h=-h}
  for(const v of[a,b,c]){K[v]=k;if(q){const dx=q.b[0]-q.a[0],dz=q.b[1]-q.a[1],l=hypot(dx,dz)||1;K[v+1]=((P[v]-q.a[0])*-dz+(P[v+2]-q.a[1])*dx)/l;K[v+2]=h}}}
 g.setAttribute('aK',new T.BufferAttribute(K,3));meshes.push(m)}
const RL=LIN(0x34302b),RAIL=(r,g,b)=>r+g+b<.12&&same(r,g,b,RL),TRAM={smolensk:1};let RS=[];
function rails(M){RS=[];for(const r of M.rails||[]){let l=0;for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1],d=hypot(b[0]-a[0],b[1]-a[1])||1;RS.push({a,l,d,ux:(b[0]-a[0])/d,uz:(b[1]-a[1])/d});l+=d}}}
function rail(x,z){let b=null,bd=5;for(const q of RS){const t=(x-q.a[0])*q.ux+(z-q.a[1])*q.uz;if(t<-4||t>q.d+4)continue;const d=abs((x-q.a[0])*-q.uz+(z-q.a[1])*q.ux);if(d<bd){bd=d;b=q}}return b}
const PSPSEAM=LIN(0x55524a);
const WN=311;let WD=null;
function walls(){WD=new Uint8Array(WN*WN).fill(255);for(const o of A.solids||[]){if(!(o.hx>1.6&&o.hz>1.6&&o.hy>1))continue;const R=hypot(o.hx,o.hz)+7;for(let i=max(0,floor((o.x-R+A.HALF)/4));i<=min(WN-1,(o.x+R+A.HALF)/4);i++)for(let j=max(0,floor((o.z-R+A.HALF)/4));j<=min(WN-1,(o.z+R+A.HALF)/4);j++){const dx=i*4-A.HALF-o.x,dz=j*4-A.HALF-o.z,u=max(0,abs(dx*o.c-dz*o.s)-o.hx),v=max(0,abs(dx*o.s+dz*o.c)-o.hz),d=min(25,hypot(u,v));if(d*10<WD[j*WN+i])WD[j*WN+i]=d*10}}}
S.rail=(x,z)=>RS.length?!!rail(x,z):false;
// metres to the nearest house wall, 25 = far
S.wall=(x,z)=>{const u=(x+A.HALF)/4,v=(z+A.HALF)/4,i=floor(u),j=floor(v);if(!WD||i<0||j<0||i>=WN-1||j>=WN-1)return 25;const f=u-i,g=v-j,q=(a,b)=>WD[b*WN+a]/10;return(q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g};
const YARD={grass:.55,snow:-.3,sand:.35,ash:.2,red:.5};
function terrain(M){const g=A.terrain.geometry,C=g.attributes.color.array,P=g.attributes.position.array,n=P.length/3,K=new Float32Array(n*3),B=S.base(),sq=M.real&&M.real.sq||[],K0=key(),PAD=(OWN[K0]||{}).pad,slope=(x,z)=>max(abs(A.H(x+4,z)-A.H(x-4,z)),abs(A.H(x,z+4)-A.H(x,z-4)))/8;
 for(let i=0;i<n;i++){const j=i*3,r=C[j],q=C[j+1],b=C[j+2],l=r*.3+q*.59+b*.11,x=P[j],z=P[j+2];let y=0,w=0,f=0;
  if(B==='grass')y=c01((r-q)/.045)*c01((b/max(r,.01)-.52)/.07);else if(B==='snow')y=c01((.66-l)/.30);else if(B==='sand')y=c01((.70-r)/.17);else if(B==='ash')y=c01((r-q+.005)/.03);else y=c01((r-q-.01)/.13);
  y=c01(y+(MUD[key()]||0));const dw=S.wall(x,z);if(dw<7)y=c01(y+YARD[B]*(1-dw/7));if(!A.desert&&!A.iwo)for(const t of M.woods){const d=hypot(x-t[0],z-t[1]);if(d<t[2]+6)f=max(f,c01((t[2]+6-d)/14))}
  if(f>.05&&A.onPlain)f=0;for(const p of sq)if(A.inPoly(x,z,p)){w=K0==='stalingrad'&&hypot(x-30,z+30)>150?0:1;break}
  if(A.beachOn&&M.real&&A.beachOn(M.real,x,z)){y=.0;f=0;w=-1}
  if(!S.keepTrees&&(K0==='thanhhoa'||K0==='omaha'&&z<-95))f=0;if(PAD&&f<.05&&dw>22&&S.road(x,z)>7&&!S.rail(x,z)&&!A.isWater(x,z)&&slope(x,z)<.09){w=-1;y=0}K[j]=-f*.49;K[j+1]=y;K[j+2]=w}
 g.setAttribute('aK',new T.BufferAttribute(K,3))}
const MUD={kursk:-.55,carentan:-.6,sme:-.7,smdm:-.7,phl:-.6,utah:-.5,omaha:-.7,driel:-.9,khesanh:.35,dakto:.35,stalingrad:.38,hurtgen:.42,kharkov:.1,smolensk:.25};S.k=(x,z)=>{const g=A.terrain.geometry.attributes.aK.array,i=round((x+A.HALF)/GS),j=round((z+A.HALF)/GS);if(i<0||j<0||i>310||j>310)return[0,0,0];const o=(j*311+i)*3;return[-g[o]/.49,g[o+1],g[o+2]]};
let meshes=[];
const b0=A.buildMap;A.buildMap=function(k,scene){const M=b0.call(A,k,scene);try{S.build(scene,M)}catch(e){console.warn('scenery: '+e.message+' '+(e.stack||'').split('\n')[1])}return M};
const WET={rain:1,monsoon:1,storm:.35,overcast:.25,fog:.35,snow:.3,humid:.15,vmist:.5,smoke:.1,dusk:.2};
S.look=function(){const B=S.base(),q=Object.assign({},BASE[B],S.own&&S.own()||{});U.uGa.value.set(...q.a);U.uGa2.value.set(...q.a2);U.uGb.value.set(...q.b);U.uGb2.value.set(...q.b2);U.uGf.value.set(...q.f);const w=A.weather&&A.weather.name||'';let k=A.shadows?{hot:1.16,clear:1.14,humid:1.08,dusk:1.1,monsoon:1.5,vmist:1.1,rain:1.18,sstorm:1.22}[w]||1:{monsoon:1.5,rain:1.18,sstorm:1.22}[w]||1;if(B==='snow')k*={winter:.92,storm:.98,wclear:.74,frost:.74,smoke:1.1,ember:1.05}[w]||1;if(w==='clear'||w==='vclear')k*=.82;if(w==='shot'&&key()==='kursk')k*=.86;if(B==='sand'&&w==='haze')k*=1.15;for(const n of['uGa','uGa2','uGb','uGb2','uGf'])U[n].value.multiplyScalar(k);for(let i=0;i<16;i++)U.uRc.value[i].set(...(q.rc&&q.rc[i]||RC[i])).multiplyScalar(k);U.uGi.value.set(max(q.wet||0,WET[w]||0),{grass:0,snow:1,sand:2,ash:3,red:4}[B],q.v,0)};
const PAST={a:[.262,.312,.120],a2:[.312,.335,.150],v:.45};
const OWN={
 carentan:PAST,sme:Object.assign({},PAST,{rc:{1:[.375,.360,.335],2:[.425,.405,.360],3:[.385,.345,.275]}}),smdm:PAST,phl:PAST,utah:PAST,omaha:{a:[.285,.308,.140],a2:[.345,.340,.180],v:.4},driel:{a:[.240,.308,.112],a2:[.285,.325,.135],v:.3,wet:.45},
 khesanh:{b:[.365,.215,.150],b2:[.405,.255,.185],f:[.275,.190,.125]},
 kursk:{a:[.345,.350,.165],a2:[.390,.384,.215]},
 stalingrad:{b:[.45,.375,.29],b2:[.50,.435,.355]},
 hurtgen:{a:[.262,.255,.142],a2:[.305,.270,.170],f:[.235,.185,.125],v:.4,b:[.300,.240,.170],b2:[.37,.315,.235],rc:{4:[.365,.322,.262]},wet:.8},
 smolensk:{b2:[.36,.315,.25]},
 hue:{a:[.262,.285,.135],a2:[.305,.305,.160],b:[.285,.262,.215],b2:[.325,.300,.255],f:[.20,.21,.12],v:.3,pad:1},
 longtan:{f:[.265,.195,.125]},dakto:{b:[.325,.208,.150],b2:[.360,.245,.182],f:[.250,.180,.125],rc:{4:[.33,.235,.170]}},kharkov:{rc:{14:[.33,.30,.27]},b:[.235,.205,.175],b2:[.32,.29,.26],wet:.6},elalamein:{rc:{13:[.235,.225,.205]}},tobruk:{rc:{13:[.300,.285,.255]}},
 thanhhoa:{pad:1,rc:{4:[.335,.285,.215]},b:[.315,.25,.185],b2:[.345,.285,.22]}};
S.own=()=>OWN[key()];S.key=key;
S.parts=[];
S.build=function(scene,M){meshes=[];SG=segs(M);S.M=M;rails(M);walls();terrain(M);for(const m of scene.children)if(m.isMesh&&m!==A.terrain&&m.material.userData&&m.material.userData.sc&&!m.geometry.attributes.aK){m.userData.streets=!!M.real;tag(m)}S.look();for(const f of S.parts)f(scene,M)};
const d0=L.dressUp;L.dressUp=function(){if(d0)d0();if(S.M){S.look();if(S.show)S.show()}};
// ---------- trees, hedges: fuller shapes on the same sheets and sizes ----------
// A hedge here is what the 1944 photos show: an earth bank with growth on it. Nothing solid, same height and width as before.
const LQ=()=>lo(),CE={crown:0,top:1,bush:2,pine:3,twig:4,frond:5,grass:6,scrub:7};
function cards(){const o={P:[],N:[],C:[],L:[]},K=new T.Color();
 o.card=(c,u,v,cell,col,mid)=>{K.set(col===undefined?0xffffff:col);const Q=[[-1,-1],[1,-1],[1,1],[-1,1]];mid=mid||c;
  for(const I of[[0,1,2,0,2,3],[0,2,1,0,3,2]])for(const i of I){const q=[0,1,2].map(j=>c[j]+u[j]*Q[i][0]+v[j]*Q[i][1]),n=[(q[0]-mid[0]),(q[1]-mid[1])*.7,(q[2]-mid[2])],l=hypot(...n)||1;n[0]=n[0]/l*.55;n[1]=n[1]/l*.45+.75;n[2]=n[2]/l*.55;const w=hypot(...n);o.P.push(...q);o.N.push(n[0]/w,n[1]/w,n[2]/w);o.C.push(K.r,K.g,K.b);o.L.push((Q[i][0]+1)/2,(Q[i][1]+1)/2,cell)}return o};
 o.star=(x,y,z,r,h,cell,col,n,a0,mid)=>{for(let k=0;k<n;k++){const a=(a0||0)+k*PI/n;o.card([x,y,z],[cos(a)*r,0,sin(a)*r],[0,h,0],cell,col,mid)}return o};
 o.lid=(x,y,z,r,cell,col,t)=>o.card([x,y,z],[r,(t||0)*r,0],[0,(t||0)*r*.6,-r],cell,col,[x,y-r,z]);
 o.tri=(a,b,c,col)=>{K.set(col);const u=b.map((q,i)=>q-a[i]),v=c.map((q,i)=>q-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1;for(const p of[a,b,c]){o.P.push(...p);o.N.push(n[0]/l,n[1]/l,n[2]/l);o.C.push(K.r,K.g,K.b);o.L.push(0,0,-1)}return o};
 o.stick=(a,b,r,col)=>{const S=[0,2.09,4.19].map(t=>[cos(t)*r,sin(t)*r]),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d)||1,up=abs(d[1])/l>.8?[1,0,0]:[0,1,0];let s=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],m=hypot(...s)||1;s=s.map(q=>q/m);const t=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]].map(q=>q/l),p=(e,k,w)=>[0,1,2].map(i=>e[i]+(s[i]*S[k][0]+t[i]*S[k][1])*w);
  for(let k=0;k<3;k++){const j=(k+1)%3;o.tri(p(a,k,1),p(a,j,1),p(b,j,.7),col);o.tri(p(a,k,1),p(b,j,.7),p(b,k,.7),col)}return o};
 o.geo=()=>{const g=new T.BufferGeometry();for(const[k,a]of[['position',o.P],['normal',o.N],['color',o.C],['aL',o.L]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));return g};return o}
S.cards=cards;
const PS=A.ps;if(PS&&PS.veg){const v0=Object.assign({},PS.veg),t0=PS.trop,on=()=>L.mode===2;
 PS.veg.crown=()=>{if(!on())return v0.crown();const o=cards(),m=[0,5.2,0],n=LQ()?2:3;o.star(0,5.8,0,2.7,3.3,CE.crown,0xe8e8e0,n,.2,m);
  if(!LQ())for(const[x,y,z,r,h,c]of[[1.7,4.9,.7,1.75,1.5,0xd8dcc8],[-1.5,5.3,1.1,1.7,1.6,0xf4f2e0],[-.5,4.6,-1.8,1.8,1.45,0xc8ccb8],[1.0,7.3,-.7,1.6,1.5,0xfffdec]])o.star(x,y,z,r,h,CE.crown,c,2,x,m);
  o.lid(0,4.9,0,2.7,CE.top,0x9a9a90);o.lid(.2,6.9,-.1,2.5,CE.top,0xffffff,.14);for(const[x,z,y]of[[1.5,.5,5.2],[-1.3,1,5.4],[-.3,-1.5,5]])o.stick([0,3.3,0],[x,y,z],.07,0xa89078);
  const c0=o.C;for(let i=0;i<c0.length;i+=3){const k=o.L[i+2]<0?3:1+.85*c01((5.6-o.P[i+1])/2.2);for(let j=0;j<3;j++)c0[i+j]*=k}return o.geo()};
 PS.veg.pine=()=>{if(!on())return v0.pine();const o=cards(),k=A.M&&A.M.firs?1:0;if(k){ // spruce of the Hürtgen: bare trunk below, dead twigs, narrow top
   o.star(0,6.0,0,2.5,3.7,CE.pine,0x46604a,LQ()?2:3,.2);if(!LQ())o.lid(0,4.0,0,1.9,CE.top,0x33463a).lid(0,5.9,0,1.3,CE.top,0x486050);o.star(0,2.5,0,1.15,.75,CE.twig,0x6a5a4a,2,.6);return o.geo()}
  return v0.pine()};
 const BANK={carentan:1,sme:1,smdm:1,utah:1,omaha:1,phl:1};
 PS.veg.bush=()=>{if(!on())return v0.bush();const o=cards();o.star(0,.98,0,1.7,1.08,CE.bush,0xe4e6d6,LQ()?2:3,.3);
  if(!LQ()){o.star(.8,.75,.5,1.1,.8,CE.bush,0xfff8dc,2,1.1,[0,.5,0]);o.star(-.8,.7,-.5,1.1,.75,CE.bush,0xc6ccb4,2,.5,[0,.5,0]);o.lid(0,1.15,0,1.35,CE.top,undefined,.08)}
  if(BANK[key()]){const n=7,R=1.7,H=1.05,G=0xa2a860,E=0x9a7c5a,rim=i=>{const a=i/n*2*PI;return[cos(a)*R,-.18,sin(a)*R]},mid=i=>{const a=(i+.5)/n*2*PI;return[cos(a)*1.0,H*.78,sin(a)*1.0]};for(let i=0;i<n;i++){o.tri(rim(i+1),mid(i),rim(i),i%3?E:G);o.tri(mid(i+1),mid(i),rim(i+1),G);o.tri(mid(i+1),[0,H,0],mid(i),G)}}
  return o.geo()};
 PS.trop=()=>{const r=t0();if(!on())return r;const o=cards();const F=(x,z,r,h,a0,n,c)=>{const K=new T.Color(c);for(let k=0;k<n;k++){const a=a0+k*PI/n,X=cos(a),Z=sin(a),P=[[-.55,-.1],[.55,-.1],[1,h],[-1,h]];for(const I of[[0,1,2,0,2,3],[0,2,1,0,3,2]])for(const i of I){const q=P[i],d=i<2?.5:1.1;o.P.push(x+X*q[0]*r,q[1],z+Z*q[0]*r);o.N.push(X*q[0]*.4,.9,Z*q[0]*.4);o.C.push(K.r*d,K.g*d,K.b*d);o.L.push(i===0||i===3?.04:.96,i<2?.02:.98,CE.grass)}}};
  F(0,0,.55,2.6,.3,LQ()?2:3,0x4c5029);F(.5,-.3,.45,2.2,.8,2,0x484e28);if(!LQ()){F(.6,.4,.42,2.1,1,2,0x58582e);F(-.55,-.4,.42,1.9,.1,2,0x424a26);F(-.4,.6,.4,1.6,.7,2,0x50542e);F(-.9,.1,.36,1.5,.4,1,0x565a30);F(.1,-.9,.36,1.7,1.3,1,0x4a5028)}r.bush.dispose();if(key()==='hue'){const b=cards();b.star(0,.95,0,1.15,1.0,CE.bush,0x5a6636,LQ()?2:3,.3);if(!LQ())b.star(.45,.7,.3,.8,.7,CE.bush,0x667040,2,1.1,[0,.5,0]).star(-.45,.7,-.3,.8,.7,CE.bush,0x4c582e,2,.5,[0,.5,0]).lid(0,1.25,0,1.0,CE.top,0x5e6a3a,.08);r.bush=b.geo();return r}
  if(key()==='khesanh'||key()==='dakto')for(let i=0;i<o.C.length;i++)o.C[i]*=.78;
  if(key()==='thanhhoa')for(let i=0;i<o.C.length;i+=3){o.C[i]*=.72;o.C[i+1]*=1.12;o.C[i+2]*=.9}r.bush=o.geo(); // bamboo and reeds on the banks
  if(key()==='dakto')for(const g of r.tree){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(hypot(x,z)<.75&&p.getY(i)<8.6)p.setXYZ(i,x*.7,p.getY(i),z*.7)}}return r};
}

// bark: grey brown instead of orange
S.parts.push(()=>{if(L.mode!==2||A.winter||A.M&&A.M.firs||A.tropical||A.desert||A.east||!A.vegTiles)return;for(const v of A.vegTiles.values())if(v.trunk){v.trunk.material.color.setRGB(.84,.88,.90);break}});
// ---------- what grows and lies around you: small things near the eye only ----------
// Each kind is one instanced draw over a grid that wraps round the camera; walking a cell on re-places one row. Low enough to hide nobody.
const KINDS=[];const near0=new T.Matrix4(),_m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3(),_c=new T.Color();
// name: {geo, mat, n: cells a side, c: metres a cell, put(x,z,h)->null or {s, y, tilt, col:[r,g,b]}}
S.kind=(n,o)=>KINDS.push(Object.assign({id:n},o));
const leafM=()=>A.mat(0xfffeee,{vc:1,leaf:1}),hardM=()=>A.mat(0xfffeef,{vc:1});
const tuft=(h,r,col)=>{const o=cards(),K=new T.Color(col);for(let k=0;k<2;k++){const a=.4+k*1.57,X=cos(a),Z=sin(a),P=[[-.38,-.02,0],[.38,-.02,0],[1,2*h,1],[-1,2*h,1]];for(const I of[[0,1,2,0,2,3],[0,2,1,0,3,2]])for(const i of I){const q=P[i],x=X*q[0]*r,z=Z*q[0]*r;o.P.push(x,q[1],z);o.N.push(x*.5,.95,z*.5);const d=i<2?.62:1.08;o.C.push(K.r*d,K.g*d,K.b*d);o.L.push(i===0||i===3?.04:.96,i<2?.02:.98,CE.grass)}}return o};
// a winter tuft: dry blades with snow on the lower third and a small drift round the foot (values over 1 make up for the dark blade colour)
const snowy=(h,r)=>{const o=cards(),W=[2.35,2.50,3.55],B=[1.15,1.2,1.55],rows=[[-.38,-.02,.02],[-.55,.62*h,.33],[-1,2*h,.98]];for(let k=0;k<2;k++){const a=.4+k*1.57,X=cos(a),Z=sin(a);for(let s=0;s<2;s++){const[p,y,v]=rows[s],[q,z,w]=rows[s+1],P=[[p,y,v],[-p,y,v],[-q,z,w],[q,z,w]];for(const I of[[0,1,2,0,2,3],[0,2,1,0,3,2]])for(const i of I){const e=P[i],x=X*e[0]*r,d=Z*e[0]*r,c=s?B:(i<2?W:[2,2.1,2.8]);o.P.push(x,e[1],d);o.N.push(x*.5,.95,d*.5);o.C.push(...c);o.L.push(i===0||i===3?.04:.96,e[2],CE.grass)}}}
 const n=6,c=o.C.length;for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,R=r*.62;o.tri([cos(b)*R,-.02,sin(b)*R],[0,.075,0],[cos(a)*R,-.02,sin(a)*R],0xffffff)}for(let i=c;i<o.C.length;i+=3){o.C[i]=W[0];o.C[i+1]=W[1];o.C[i+2]=W[2]}return o.geo()};
const G={
 snowtuft:()=>snowy(.15,.34),
 grass:()=>tuft(.15,.34,0xffffff).geo(),
 tall:()=>{const o=tuft(.27,.36,0xffffff);return o.geo()},
 flower:()=>{const o=tuft(.20,.34,0xffffff),F=[0xf4efd8,0xe8c23a,0xf4efd8,0xf0ead0,0xe2b832];for(let i=0;i<5;i++){const a=i*1.257+.3,r=.1+.07*(i%3),x=cos(a)*r*1.6,z=sin(a)*r*1.6,y=.30+.05*(i%3),w=.026;o.card([x,y,z],[w*cos(a),0,w*sin(a)],[0,w*.8,0],-1,F[i])}for(let i=0;i<o.L.length/3;i++)if(o.L[i*3+2]<0)for(let j=0;j<3;j++)o.C[i*3+j]*=3.2;return o.geo()},
 fern:()=>{const o=cards();for(let k=0;k<5;k++){const a=k*1.257,dx=cos(a),dz=sin(a);o.card([dx*.26,.20,dz*.26],[dx*.28,.10,dz*.28],[-dz*.14,0,dx*.14],CE.frond,0xffffff,[0,-.3,0])}return o.geo()},
 bramble:()=>{const o=cards();o.star(0,.22,0,.55,.26,CE.scrub,0xffffff,2,.2);return o.geo()},
 scrub:()=>{const o=cards();o.star(0,.17,0,.36,.20,CE.scrub,0xffffff,2,.2);return o.geo()},
 stone:()=>{const o=cards(),R=[[.11,0,.02],[.03,0,.12],[-.10,0,.06],[-.08,0,-.08],[.04,0,-.11]];for(let i=0;i<5;i++){const a=R[i],b=R[(i+1)%5];const u=[a[0]*.6+.01,.075,a[2]*.6],v=[b[0]*.6+.01,.075,b[2]*.6];a[1]=b[1]=-.03;o.tri(a,b,u,0xffffff);o.tri(b,v,u,0xffffff);o.tri(u,v,[.01,.1,0],0xffffff)}return o.geo()},
 sticks:()=>{const o=cards();o.stick([-.7,.05,-.1],[.75,.09,.12],.035,0xffffff);o.stick([-.1,.07,.0],[.35,.16,.5],.02,0xe0e0e0);o.stick([.2,.07,.05],[.6,.12,-.35],.018,0xd0d0d0);return o.geo()},
 brick:()=>{const g=new A.GB();g.box(.24,.08,.12,0x8a5040,0,.04,0,0,.3,0);g.box(.24,.08,.12,0x744638,.3,.04,.14,0,1.2,.1);g.box(.12,.08,.12,0x946050,-.22,.04,.2,0,.8,0);g.box(1.1,.035,.14,0x7c6a52,.1,.05,-.35,0,.5,.03);g.box(.10,.07,.11,0xcfc4b0,.42,.03,-.1,.2,.4,0);const q=g.mesh().geometry;return q.index?q.toNonIndexed():q}
};
// a torn roof sheet with a plank: what shells throw out of a house (Stalingrad, Smolensk photos)
G.litter=()=>{const o=cards(),C=[0xa87848,0x8c5c38,0xb89058,0x74502f];for(let i=0;i<7;i++){const a=i*2.4,r=.12+i*.085,x=cos(a)*r,z=sin(a)*r,b=i*1.7,w=.085,c=cos(b)*w,d=sin(b)*w;o.tri([x-c,.02,z-d],[x-d*.5,.05,z+c*.5],[x+c,.025,z+d],C[i%4]);o.tri([x-c,.02,z-d],[x+c,.025,z+d],[x+d*.5,.035,z-c*.5],C[i%4])}return o.geo()};
G.sheet=()=>{const o=cards(),q=[[-.7,.03,-.4],[-.15,.16,-.45],[.35,.05,-.38],[.8,.2,-.3]],C=0x8a8680;for(let i=0;i<3;i++){const a=q[i],b=q[i+1],c=[b[0]+.08,b[1]*.6,b[2]+.8],d=[a[0]+.05,a[1]*.7,a[2]+.8];o.tri(a,d,c,C);o.tri(a,c,b,C);o.tri(a,c,d,0x5c5652);o.tri(a,b,c,0x5c5652)}o.stick([-.9,.06,.5],[.7,.1,.75],.05,0x8a7458);return o.geo()};S.G=G;
const LA=()=>[U.uGa.value,U.uGa2.value];
const ONE=[1,1,1],tone=(x,z,k,a,b)=>{const t=h1(x,z,7),v=.82+.36*h1(x,z,9);k*=.8;const w=key()==='kursk'?(h1(x,z,12)<.34?[.80,.92,.62]:[.98,.88,.82]):ONE;return[(a[0]*(1-t)+b[0]*t)*v*k*.82*w[0],(a[1]*(1-t)+b[1]*t)*v*k*w[1],(a[2]*(1-t)+b[2]*t)*v*k*.9*w[2]]};
const pave=(x,z)=>{if(key()!=='hue')return false;const r=S.road(x,z);return r<2.7&&S.M.towns.some(t=>hypot(x-t[0],z-t[1])<t[2])};
const free=(x,z)=>!A.isWater(x,z)&&!(A.indoors&&A.indoors(x,z,.35));
// clumps: soft patches a few metres wide, so nothing looks sown by machine
const clump=(x,z,s,k)=>{const i=floor(x/s),j=floor(z/s),f=x/s-i,g=z/s-j,u=f*f*(3-2*f),v=g*g*(3-2*g),q=(a,b)=>h1(a*3.1,b*3.1,k);return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};S.clump=clump;
let LIVE=[];
S.scatter=function(scene){for(const k of LIVE){scene.remove(k.im);k.im.geometry.dispose()}LIVE=[];const q=A.Q&&A.Q.grass||(lo()?.55:hi()?1.25:1),on=S.list?S.list():[];
 for(const o of on){const n=max(6,round(o.n*q)),g=G[o.g](),im=new T.InstancedMesh(g,o.hard?hardM():leafM(),n*n);im.name='scenery '+o.g;im.frustumCulled=false;im.castShadow=false;im.receiveShadow=true;im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.setColorAt(0,_c.setRGB(1,1,1));im.instanceColor.setUsage(T.DynamicDrawUsage);im.renderOrder=3;scene.add(im);LIVE.push(Object.assign({im,ci:null,cj:null},o,{n}))}};
function cell(k,i,j){const n=k.n,c=k.c,x0=(i+.5)*c,z0=(j+.5)*c,x=x0+(h1(i,j,1)-.5)*c*.95,z=z0+(h1(i,j,2)-.5)*c*.95,id=((j%n+n)%n)*n+((i%n+n)%n);let r=null;if(abs(x)<A.HALF-3&&abs(z)<A.HALF-3)r=k.put(x,z,h1(i,j,3));
 if(!r||!free(x,z)||pave(x,z)){near0.makeScale(0,0,0);k.im.setMatrixAt(id,near0);return}
 const s=r.s||1;_e.set(0,h1(i,j,4)*6.283,0);_q.setFromEuler(_e);_p.set(x,A.H(x,z)-.01+(r.y||0),z);_s.set(s,s*(r.h||1),s);_m.compose(_p,_q,_s);k.im.setMatrixAt(id,_m);_c.setRGB(r.col[0],r.col[1],r.col[2]);k.im.setColorAt(id,_c)}
S.cull=function(cam,full){if(!LIVE.length)return;const vis=L.mode===2,hy=cam.position.y-A.H(cam.position.x,cam.position.z);for(const k of LIVE){k.im.visible=vis&&hy<45&&cam.fov>8;if(!k.im.visible)continue;
  // through a gun sight the same things lie further off: the grid slides forward along the view
  const far=k.n*k.c*.5,e=cam.matrixWorld.elements,sh=far*.62,l=hypot(e[8],e[10])||1,ci=floor((cam.position.x-e[8]/l*sh)/k.c),cj=floor((cam.position.z-e[10]/l*sh)/k.c),h=k.n>>1;
  if(k.ci===ci&&k.cj===cj)continue;const all=k.ci===null||abs(ci-k.ci)>=k.n||abs(cj-k.cj)>=k.n;let w=0;const i0=ci-h,j0=cj-h;
  for(let j=j0;j<j0+k.n;j++)for(let i=i0;i<i0+k.n;i++){if(!all&&i>=k.ci-h&&i<k.ci-h+k.n&&j>=k.cj-h&&j<k.cj-h+k.n)continue;cell(k,i,j);w++}
  k.ci=ci;k.cj=cj;if(w){k.im.instanceMatrix.needsUpdate=true;k.im.instanceColor.needsUpdate=true}}};
S.parts.push((scene,M)=>S.scatter(scene));
const cv0=A.cullVeg;A.cullVeg=function(c,far){const r=cv0.apply(this,arguments);if(!S.hold)S.cull(c);return r};
// ---------- which map has what ----------
const open=(x,z,m)=>{const r=S.road(x,z);if(r<m||S.rail(x,z))return null;const k=S.k(x,z);return k[2]!==0?null:k};
const grassy=(g,n,c,dens,o)=>Object.assign({g,n,c,put:(x,z,h)=>{const k=open(x,z,.35);if(!k)return null;const d=clump(x,z,7,3)*.75+.25,w=k[1]*.95+k[0]*.45;if(h>dens*d*(1.15-w))return null;const[a,b]=LA();return{s:.75+h1(x,z,5)*.6,h:.8+h1(x,z,6)*.5,col:tone(x,z,o&&o.k||1,a.toArray(),b.toArray())}}},o||{});
const edge=(g,n,c,o)=>Object.assign({g,n,c,put:(x,z,h)=>{const r=S.road(x,z);if(r<.1||S.rail(x,z))return null;const k=S.k(x,z);if(k[2]!==0)return null;const w=S.wall(x,z),v=max(r<2.2?.75:0,w<1.6?.7:0,(clump(x,z,11,5)-.62)*1.6);if(h>v*(1-k[0]*.5))return null;const[a,b]=LA();return{s:.7+h1(x,z,5)*.6,col:tone(x,z,1,a.toArray(),b.toArray())}}},o||{});
const bits=(g,n,c,where,col,o)=>Object.assign({g,n,c,hard:1,put:(x,z,h)=>{const d=where(x,z);if(h>d)return null;const v=.75+.5*h1(x,z,8);return{s:(o&&o.s||1)*(.6+h1(x,z,5)*.9),col:col.map(q=>q*v)}}},o||{});
const wild=(g,n,c,where,col,o)=>Object.assign(bits(g,n,c,where,col,o),{hard:0});
const wood=(x,z)=>S.road(x,z)<.4?0:S.k(x,z)[0],byWall=(d,p)=>(x,z)=>{const w=S.wall(x,z);return w>.25&&w<d?p*(1-w/d*.7):0};
S.list=()=>{const B=S.base(),K=key(),W=M=>S.M&&S.M.woods&&S.M.woods.length;
 const ST=(p,c)=>bits('stone',18,2.6,(x,z)=>{const r=S.road(x,z);return r<-.9?0:r<.8?p*1.6:p*(.3+S.k(x,z)[1])},c);
 if(K==='kursk')return[grassy('tall',42,1.15,.9),grassy('flower',26,1.9,.75,{k:1.05}),edge('tall',22,1.3),bits('sticks',16,2.8,byWall(7,.4),[.33,.29,.24]),ST(.12,[.33,.29,.24])];
 if(K==='hurtgen')return[grassy('grass',34,1.3,.28),wild('fern',18,2.3,(x,z)=>wood(x,z)*.15,[.25,.29,.12]),wild('sticks',26,2.1,(x,z)=>S.road(x,z)<.2?0:.2+wood(x,z)*.6,[.25,.21,.17],{hard:1}),ST(.2,[.3,.28,.26])];
 if(K==='stalingrad'||K==='kharkov'||K==='foy')return[wild('snowtuft',32,1.5,(x,z)=>S.road(x,z)<.3||S.k(x,z)[2]?0:.06+.22*(clump(x,z,9,4)>.55),[.30,.275,.19]),bits('sticks',16,3.2,(x,z)=>S.road(x,z)<.2?0:wood(x,z)*.35,[.25,.21,.18]),K==='foy'?ST(.06,[.34,.33,.32]):bits('brick',20,2.2,(x,z)=>byWall(6,K==='stalingrad'?.55:.3)(x,z)+.03,[1,1,1]),bits('sheet',12,4.2,byWall(9,K==='foy'?0:.35),[1,1,1])];
 if(K==='smolensk')return[grassy('grass',38,1.2,.55),edge('tall',22,1.3),bits('brick',20,2.2,byWall(5,.4),[1,1,1]),bits('sheet',12,4.2,byWall(8,.3),[1,1,1])];
 if(B==='grass')return[grassy('grass',44,1.1,.85),edge('tall',26,1.2),wild('fern',18,2,(x,z)=>wood(x,z)*.3,[.27,.31,.13]),K==='omaha'||K==='utah'?wild('tall',26,1.3,(x,z)=>{const k=S.k(x,z);return k[2]<0?.0:k[1]>.35?.4:0},[.235,.235,.125]):ST(.1,[.36,.33,.29])];
 if(B==='sand')return[bits('stone',30,1.7,(x,z)=>{const r=S.road(x,z);return r<-.6?0:.10+.5*max(0,clump(x,z,13,4)-.5)},[.40,.365,.30]),wild('scrub',22,2.6,(x,z)=>S.road(x,z)<.5?0:.05+.5*max(0,clump(x,z,17,6)-.55),[.22,.20,.12])];
 if(B==='ash')return[bits('stone',28,1.7,(x,z)=>S.road(x,z)<-.5?0:.06+.55*max(0,clump(x,z,15,4)-.45)*(S.k(x,z)[2]<0?.2:1),[.27,.25,.225],{s:1.3}),bits('sticks',16,3.4,(x,z)=>S.k(x,z)[2]<0?0:.12,[.27,.24,.21])];
 if(K==='longtan'){const r=(x,z)=>{for(const p of S.M.rubber||[]){const c=cos(p[4]),s=sin(p[4]),a=x-p[0],b=z-p[1];if(abs(a*c-b*s)<p[2]/2&&abs(a*s+b*c)<p[3]/2)return 1}return 0},g=grassy('tall',40,1.15,.75),p0=g.put;g.put=(x,z,h)=>r(x,z)&&h1(x,z,11)<.85?null:p0(x,z,h);
  return[g,bits('litter',34,1.35,(x,z)=>S.road(x,z)<-1?0:r(x,z)*.8+wood(x,z)*.4,[.62,.62,.62]),bits('sticks',18,2.6,(x,z)=>S.road(x,z)<.2?0:r(x,z)*.3,[.25,.2,.16]),edge('tall',20,1.3)]}
 if(K==='hue')return[grassy('grass',40,1.2,.6),edge('grass',20,1.3),bits('brick',18,2.4,byWall(5,.3),[1,1,1])];
 if(K==='thanhhoa')return[grassy('grass',40,1.2,.6),edge('tall',20,1.3),ST(.07,[.33,.25,.19])];
 if(K==='dakto')return[grassy('tall',36,1.3,.55),wild('fern',20,2,(x,z)=>S.road(x,z)<.4?0:wood(x,z)*.35,[.24,.30,.12]),bits('sticks',24,2.5,(x,z)=>S.road(x,z)<.2?0:.06+wood(x,z)*.5,[.27,.19,.14],{s:1.7}),ST(.07,[.33,.25,.19])];
 return[grassy('tall',42,1.15,.8),wild('fern',22,1.8,(x,z)=>S.road(x,z)<.4?0:.06+wood(x,z)*.45,[.24,.30,.12]),edge('tall',20,1.3),ST(.07,[.33,.25,.19])]};

// ---------- logs along the mud roads of the Huertgen forest (photos p447 and p456): ankle high, drawn with the tile they lie in ----------
S.parts.push((scene,M)=>{if(key()!=='hurtgen'||!M.real||L.mode!==2)return;const B=new Map();
 for(const s of M.real.streets){if(s.town||s.kind!=='lane')continue;for(let i=0;i<s.pts.length-1;i++){const a=s.pts[i],b=s.pts[i+1],d=hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
  for(let t=3;t<d-3;t+=6.2)for(const e of[-1,1]){const x=a[0]+ux*t-uz*e*(s.w/2+.25),z=a[1]+uz*t+ux*e*(s.w/2+.25);if(h1(x,z,2)<.35||abs(x)>A.HALF-5||abs(z)>A.HALF-5||!free(x,z)||S.road(x,z)<0)continue;
   const k=floor((x+A.HALF)/155)*64+floor((z+A.HALF)/155);let o=B.get(k);if(!o)B.set(k,o=cards());const l=2+h1(x,z,3)*.8,w=(h1(x,z,4)-.5)*.25,p=q=>{const X=x+ux*q-uz*w*q*.3,Z=z+uz*q+ux*w*q*.3;return[X,A.H(X,Z)+.1,Z]};o.stick(p(-l),p(l),.15,[0x40352a,0x352c24,0x4a3e32][floor(h1(x,z,6)*3)])}}}
 for(const o of B.values()){const m=new T.Mesh(o.geo(),hardM());m.name='scenery logs';m.receiveShadow=A.shadows;scene.add(m)}});

// ---------- shell holes: bare earth in the crater, and the road or grass around it stays what it was ----------
// holes.js redraws small pieces of ground; each new piece gets the same facts per corner as the ground it came from, one old piece a frame is refreshed while holes fill in.
let hq=[],hi0=0;
function holeKind(m){const g=m.geometry,P=g.attributes.position.array,n=P.length/3,ground=!m.material.polygonOffset,N=A.holes().filter(h=>hypot(h.x-g.boundingSphere.center.x,h.z-g.boundingSphere.center.z)<h.R+g.boundingSphere.radius),fresh=!g.attributes.aK;if(!fresh&&!ground)return;
 const at=g.attributes.aK||new T.BufferAttribute(new Float32Array(n*3),3),K=at.array;
 for(let i=0;i<n;i++){const j=i*3,x=P[j],z=P[j+2];if(ground){let w=0;for(const h of N)w=max(w,c01((1.75-hypot(x-h.x,z-h.z)/h.r)/.7)*min(1,h.k*1.5));const k=groundAt(x,z);K[j]=-k[0]*.49*(1-w);K[j+1]=max(k[1],w);K[j+2]=k[2]*(1-w)}
  else{const r=rail(x,z),q=near(x,z);if(r){const t=(x-r.a[0])*r.ux+(z-r.a[1])*r.uz;K[j]=8;K[j+1]=(x-r.a[0])*-r.uz+(z-r.a[1])*r.ux;K[j+2]=(r.l+t+1)*(TRAM[key()]?-1:1)}else if(q&&q[1]<q[0].o.w/2+1.6){const s=q[0],dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=hypot(dx,dz)||1,k=s.o.k;K[j]=k;K[j+1]=((x-s.a[0])*-dz+(z-s.a[1])*dx)/l;K[j+2]=s.o.w/2*(s.o.town&&(k===1||k===12||k===13)?-1:1)}else{K[j]=10;K[j+1]=K[j+2]=0}}}
 // one kind per triangle, or the numbers in between would name other materials
 if(!ground){const I=g.index.array;for(let t=0;t<I.length;t+=3){const a=I[t]*3;if(I[t]===I[t+1])continue;for(const v of[I[t+1]*3,I[t+2]*3])if(K[v]!==K[a]){K[v]=K[a];K[v+1]=K[a+1];K[v+2]=K[a+2]}}}
 if(fresh)g.setAttribute('aK',at);else at.needsUpdate=true}
function groundAt(x,z){const g=A.terrain.geometry.attributes.aK.array,u=(x+A.HALF)/GS,v=(z+A.HALF)/GS,i=max(0,min(309,floor(u))),j=max(0,min(309,floor(v))),f=c01(u-i),e=c01(v-j),o=[0,0,0];for(let c=0;c<3;c++){const q=(a,b)=>g[((j+b)*311+i+a)*3+c];o[c]=(q(0,0)*(1-f)+q(1,0)*f)*(1-e)+(q(0,1)*(1-f)+q(1,1)*f)*e}o[0]=-o[0]/.49;return o}
const cu0=S.cull;S.cull=function(cam){cu0(cam);if(L.mode!==2||!A.holes||!A.holes().length||!S.M)return;hq.length=0;for(const m of A.scene.children)if(m.name==='shell hole'){if(!m.geometry.attributes.aK)holeKind(m);else hq.push(m)}if(hq.length)holeKind(hq[hi0++%hq.length])};
// ---------- what the historian's check changed (2027-01-02): trees that were never there, shot-off trees, thinner trunks ----------
// Trees no photo shows. They are marked as lying from the start, so nothing hides behind a tree that cannot be seen, in every look and for everybody in a match.
// Kevin's call, because it takes cover away: S.keepTrees=true leaves them all standing.
S.goneTree=t=>{if(S.keepTrees)return false;const K=key();return K==='tobruk'||K==='elalamein'||K==='omaha'&&t.z<-95||K==='thanhhoa'&&S.M.woods.some(w=>hypot(t.x-w[0],t.z-w[1])<w[2]+4)&&h1(t.x,t.z,21)>.12};
const ZERO=new T.Matrix4().makeScale(0,0,0);
S.parts.unshift(()=>{let n=0;S.goneN=0;A.trees.forEach(t=>{if(t.down||!S.goneTree(t))return;t.down=t.low=t.gone=true;t.cut=0;t.fall=t.fe=1.45;n++;const V=t.vt;if(!V)return;const L=V.sets?[V.sets[t.ty].can]:[V.trunk,V.can];for(const m of L){m.setMatrixAt(t.li,ZERO);m.instanceMatrix.needsUpdate=true}});S.goneN=n});
// Huertgen: many tops shot off. The trunk stays what it was for bullets and tanks; only the crown is not drawn, and the bare pole stands a little higher.
S.bare=t=>key()==='hurtgen'&&h1(t.x,t.z,22)<(S.road(t.x,t.z)<12||S.wall(t.x,t.z)<24?.75:clump(t.x,t.z,60,8)>.5?.55:.12);
S.parts.push(()=>{if(key()!=='hurtgen'||L.mode!==2||!A.vegTiles)return;const m0=new T.Matrix4(),sc=new T.Matrix4();
 for(const V of A.vegTiles.values()){if(!V.can)continue;const B=V.trees.map(i=>S.bare(A.trees[i])?1+h1(i,3,23)*.9:0);if(!B.some(b=>b))continue;const s0=T.InstancedMesh.prototype.setMatrixAt;
  V.can.setMatrixAt=function(k,m){s0.call(this,k,B[k]?ZERO:m)};V.trunk.setMatrixAt=function(k,m){if(!B[k]||A.trees[V.trees[k]].down)return s0.call(this,k,m);s0.call(this,k,m0.multiplyMatrices(m,sc.makeScale(.85,B[k],.85)))};
  for(let k=0;k<B.length;k++)if(B[k]){V.can.setMatrixAt(k,ZERO);V.trunk.getMatrixAt(k,_m);V.trunk.setMatrixAt(k,_m.clone())}V.can.instanceMatrix.needsUpdate=V.trunk.instanceMatrix.needsUpdate=true}});
// ---------- Hue: curbs and a pavement along the sealed streets in town (photo hue-3); a hand high, nothing solid ----------
S.parts.push((scene,M)=>{if(key()!=='hue'||L.mode!==2)return;const B=new Map(),W=4,C=0x77746c,P=0x5c5a55,town=(x,z)=>M.towns.some(t=>hypot(x-t[0],z-t[1])<t[2]);
 for(const r of M.roads)for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1],d=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(d/4)),ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
  for(const e of[-1,1])for(let k=0;k<n;k++){const at=(t,o)=>{const x=a[0]+ux*d*t-uz*e*o,z=a[1]+uz*d*t+ux*e*o;return[x,A.H(x,z),z]},m=at((k+.5)/n,W+1.3);if(!town(m[0],m[2])||!free(m[0],m[2])||S.wall(m[0],m[2])<1.4||S.road(m[0],m[2])<1||S.road(...[0,2].map(j=>at(k/n,W+.4)[j]))<.1||S.road(...[0,2].map(j=>at((k+1)/n,W+.4)[j]))<.1)continue;
   const up=(q,h)=>[q[0],q[1]+h,q[2]],t0=k/n,t1=(k+1)/n,A0=at(t0,W+.1),A1=at(t1,W+.1),B0=at(t0,W+.4),B1=at(t1,W+.4),D0=at(t0,W+2.4),D1=at(t1,W+2.4),K=floor((m[0]+A.HALF)/155)*64+floor((m[2]+A.HALF)/155);let o=B.get(K);if(!o)B.set(K,o=cards());
   const quad=(p,q,s,t,c)=>{if(e>0){o.tri(p,q,s,c);o.tri(p,s,t,c)}else{o.tri(p,s,q,c);o.tri(p,t,s,c)}},h=.16,sh=h1(m[0],m[2],4)>.5?P:0x55534e;
   quad(up(A0,-.1),up(B0,h),up(B1,h),up(A1,-.1),C);quad(up(B0,h),up(D0,h-.03),up(D1,h-.03),up(B1,h),sh);quad(up(D0,h-.03),up(D0,-.15),up(D1,-.15),up(D1,h-.03),0x45423c)}}
 for(const o of B.values()){const m=new T.Mesh(o.geo(),hardM());m.name='scenery curb';m.receiveShadow=A.shadows;scene.add(m)}});
// Huertgen: brooks brown from the mud, not blue
S.parts.push(scene=>{if(key()!=='hurtgen')return;for(const m of scene.children)if(m.isMesh&&!Array.isArray(m.material)&&m.material.color&&m.material.color.getHex()===0x4b5a5a){m.userData.brook=m.material;m.material=A.mat(0x5e5440,{water:1})}});
})(window.AH);
