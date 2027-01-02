// Iwo Jima: the ground, the landing craft you ride in on, the coast guns in Mount Suribachi and the fleet they fire at.
// Everything solid uses A.rand / A.sr, so friends in one match get the same island. Shells between the mountain and the ships are for show: they hurt nobody.
(function(A){'use strict';
const T=THREE,cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,PI=Math.PI,R=(a,b)=>a+Math.random()*(b-a);
const ss=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const on=()=>!!A.iwo;
// ---------- ground (world metres: x east, z south; the sea is z > shore) ----------
const SU={x:-425,z:252,R:262,H:128},QU={x:505,z:225},shore=x=>372+6*Math.sin(x*0.012+1)+3*Math.sin(x*0.031);
A.iwoShore=shore;
const EXITS=[-95,-20,105,245,390]; // where bulldozers cut ramps through the ash terraces
const GUNA=[-8,14,34,52,72,94],GUNR=[163,189,131,162,107,146]; // the coast guns: bearing on the mountain (0 = east, 90 = south) and distance from its middle
let holes=[],pads=[];
const noise=(x,z)=>Math.sin(x*0.09+z*0.05)*Math.sin(z*0.083-x*0.031)*0.5+Math.sin(x*0.023-z*0.037+1.7)*0.5;
// Mount Suribachi from real elevation data (NASA SRTM, 1 arc second, public domain): 30 x 35 heights, 28 m apart east-west and 30.9 m north-south,
// brought up to the 169 m it had, cleaned at the cliffs, and shrunk to 0.735 in all three directions. The game's inland direction is the real northwest,
// so from the beach you see the outline the Marines saw: rim highest on the right, the bite of the crater behind it, cliffs on the far side.
const DEM='((((+0357989:;;<=>>>?@@@@>>>=<(((*,/479;;;<;<=>>>>?@@@?>=<;:(((++/48:<<<<<<=>>>>>@@@??=<:7(((+,179:<==<<<===>>>?@@?>=;85(((*-37:<====<=====>>?@@>=<973(((*/48<=>>==<=>>==?@@@@><:963(((*/69<>>>>>>?@@?>?@A@@?<:742(((+27;>?@???@AAA@@AAA@@?=:740(().48;>?AA?ACDDCCBBAAA@?=;62/((*/48;=ADDDGIHGEDCCBA@@??;50.((*048=BGJKKQSPOJEEDBA@@@?;4/-((,159@ISUTV[][ZSMIGECA@@@<50-(*.16;ANV[]^_a`_[QLJIEC@@?:733(*.16=FPX_dfhihfaWPOLHC@?>:733(+-05<EPY_flpqpmja]WPJDB@>;712+-/3:BPPZ^fmpsuupkc[RKFC@=:5/-*,04:DPWUYbjnrttsng_SLFB?=92.*),/4:DPVY[afkostsmh^PIEA><82,((*.3:FSSU]]`fjotqlf]IEB?=:50+)()-2:GSWVZ[]chlroidWIB?<:83.+*((+08ERXZ]Y[ajnqpg]NB@=:74/+*)(().6CQY[]XYalpsjdUG?=952.,*)((()-5CS```^`eorjaZJ><:4/,+*)()(((,4DXddffhhmg`ZRC=83.*)((())(((+3F`ddhjgee_ZRG=62-*(((()))(((*1C^eeeeb_]XSE92/-**((.))))((().:PR][[YWTOH80,,**((/)))))((((,6FFOONNLIF>2+*)((0/))))))((((*0;;BDBC@=;4.+)((/.)))))))(((((,33:::9631-+)(.-,,)))))))((((((.23233/-(((((((((((((((((((((),.//0/(((((((((((((((((((((((*--,-((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((';
const DK3=0.735,DC=30,DR=35,dem=(c,r)=>c<0||r<0||c>=DC||r>=DR?0:(DEM.charCodeAt(r*DC+c)-40)*2.2,cr=(a,b,c,d,t)=>b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
function demAt(dx,dz){const c=14.6+(dx+dz)*0.7071/DK3/28.03,r=18.4-(dx-dz)*0.7071/DK3/30.87,i=Math.floor(c),j=Math.floor(r),u=c-i,v=r-j,q=[];for(let k=-1;k<3;k++)q.push(cr(dem(i-1,j+k),dem(i,j+k),dem(i+1,j+k),dem(i+2,j+k),u));return Math.max(0,cr(q[0],q[1],q[2],q[3],v))}
function mountain(x,z){const dx=x-SU.x,dz=z-SU.z,r=hyp(dx,dz);if(r>SU.R+30)return 0;const a=Math.atan2(dz,dx);
 let h=(demAt(dx,dz)-46*ss(125,235,r))*DK3;if(h<=0)return 0;const w=ss(6,40,h)*(1-ss(92,116,h));
 return h+w*(-Math.abs(Math.sin(a*13+Math.sin(r*0.05)*0.7))*5.5+2.4+Math.sin(a*29-r*0.06)*1.3+Math.sin(r*0.13+a*5)*0.9)} // gullies washed into the ash
function ground(x,z){const d=shore(x)-z;let h;
 if(d<0)h=Math.max(-1.35,d*0.024-0.03);
 else{const j=Math.sin(x*0.027)*4+Math.sin(x*0.071)*1.5;
  h=1.25*Math.min(1,d/34)+4.3*ss(38+j,50+j,d)+3.7*ss(82+j,94+j,d)+3.3*ss(130+j,143+j,d);
  let k=0;for(const e of EXITS)k=Math.max(k,1-ss(8,17,Math.abs(x-e-Math.sin(d*0.03)*3)));if(k>0)h+=(12.55*cl(d/158,0,1)-h)*k;
  h+=7.4*ss(143,330,d)+noise(x,z)*0.55*ss(4,60,d)+(z<20?noise(x*1.3+40,z*1.2)*1.1*ss(20,-160,z):0);
  // Airfield No. 1: a flat plateau
  const f=1-ss(105,165,hyp((x-15)*0.52,(z+58)*1.05));h+=(20.4-h)*f;
  // Hill 382 and the broken ridges around it
  const q=hyp(x-185,(z+322)*1.15);h+=19*Math.pow(Math.max(0,1-q/150),1.3)*(1+0.1*Math.sin(x*0.1)*Math.cos(z*0.12));
  h+=11*Math.exp(-((x+140)*(x+140)+(z+290)*(z+290))/4200)+9*Math.exp(-((x-390)*(x-390)+(z+370)*(z+370))/5200)+8*Math.exp(-((x+330)*(x+330)+(z+150)*(z+150))/9000)}
 // the Quarry: cliffs over the right end of the beach
 const cx=ss(410,436,x+Math.sin(z*0.07)*7),cz=ss(338,318,z+Math.sin(x*0.06)*6);if(d>0)h=Math.max(h,h+(27+noise(x*2,z*2)*1.6-h)*cx*cz*(1-ss(130,-20,z)*0));
 const m=mountain(x,z);return m>0?Math.max(h,m)+Math.min(h>0?h:0,m)*0.15:h}
function height(x,z){let h=ground(x,z);for(const p of pads){const r=hyp(x-p.x,z-p.z);if(r<p.r+9)h+=(p.y-h)*(1-ss(p.r,p.r+9,r))}
 if(h>0.4)for(const o of holes){const dx=x-o[0],dz=z-o[1];if(dx>9||dx<-9||dz>9||dz<-9)continue;const r=hyp(dx,dz)/o[2];if(r<1.5)h+=r<1?-o[3]*(1-r*r):o[3]*0.28*(1-Math.abs(r-1.2)/0.3)}
 return h}
const gunPos=k=>{const a=GUNA[k]*PI/180;return {x:SU.x+Math.cos(a)*GUNR[k],z:SU.z+Math.sin(a)*GUNR[k],yaw:Math.atan2(Math.cos(a),Math.sin(a))}};
A.iwoBegin=function(M){pads=[];holes=[];for(let k=0;k<GUNA.length;k++){const g=gunPos(k);pads.push({x:g.x,z:g.z,y:ground(g.x,g.z)+0.5,r:11})}
 for(const p of M.points)pads.push({x:p.x,z:p.z,y:ground(p.x,p.z),r:15});pads.push({x:M.hq.GER[0],z:M.hq.GER[1],y:ground(...M.hq.GER),r:34});
 for(let i=0;i<150;i++){const x=(A.sr()-0.5)*1200,z=-600+A.sr()*940;if(z>shore(x)-14)continue;holes.push([x,z,2.6+A.sr()*3.2,0.35+A.sr()*0.65])}};
A.iwoH=height;A.iwoWet=(x,z,h)=>h<-0.12&&z>300;
A.iwoCol=function(c,x,z,M){const h=A.H(x,z),d=shore(x)-z,n=noise(x*1.7,z*1.7),m=hyp(x-SU.x,z-SU.z);const e=2,sl=hyp(A.H(x+e,z)-A.H(x-e,z),A.H(x,z+e)-A.H(x,z-e))/(2*e);
 let r=0.245,g=0.232,b=0.222; // volcanic ash: charcoal grey
 if(d<16){const k=ss(16,0,d);r-=0.085*k;g-=0.078*k;b-=0.066*k} // wet sand
 const up=ss(120,260,d);r+=(0.36-r)*up*0.75;g+=(0.325-g)*up*0.75;b+=(0.255-b)*up*0.75; // inland: brown ash and dust
 const gr=ss(0.1,0.7,Math.sin(x*0.017+2)*Math.cos(z*0.021)+n*0.5)*ss(210,330,d);r+=(0.30-r)*gr*0.55;g+=(0.335-g)*gr*0.55;b+=(0.20-b)*gr*0.55; // scorched scrub
 if(m<SU.R+8){const k=ss(SU.R+8,SU.R-25,m);r+=(0.335-r)*k;g+=(0.29-g)*k;b+=(0.245-b)*k;const v=ss(0.2,0.9,Math.sin(x*0.05)*Math.sin(z*0.06)+n*0.5)*k*0.3;r+=(0.27-r)*v;g+=(0.30-g)*v;b+=(0.19-b)*v}
 const ro=ss(0.55,1.05,sl)*(m<SU.R||x>400||z<-180?1:0);r+=(0.40-r)*ro*0.6;g+=(0.35-g)*ro*0.6;b+=(0.29-b)*ro*0.6; // bare rock
 let rd=1e9;for(const q of M.roads){const v=A.polyDist(x,z,q);if(v<rd)rd=v}const k=cl(1-(rd-3)/6,0,1)*0.5*ss(20,60,d);r+=(0.41-r)*k;g+=(0.365-g)*k;b+=(0.29-b)*k;
 for(const o of holes){const q=hyp(x-o[0],z-o[1])/o[2];if(q<1.5){const s=(1.5-q)*0.28;r*=1-s;g*=1-s;b*=1-s}}
 const w=1+n*0.12;c.setRGB(r*w,g*w,b*w)};
// ---------- sea: one shader for the shallows and the open water, foam where it runs up the sand ----------
let sea=null,F=null;
const seaM=()=>new T.ShaderMaterial({uniforms:{t:{value:0},fogC:{value:new T.Color()},fn:{value:100},ff:{value:1000},deep:{value:new T.Color(0x2c4650)},shal:{value:new T.Color(0x4d6466)},sun:{value:1}},
 vertexShader:'attribute float dp;varying float vD;varying vec3 vP;varying float vZ;uniform float t;void main(){vD=dp;vec3 p=position;float k=smoothstep(0.1,1.3,dp);p.y+=k*(sin(p.x*0.045+t*0.9)*0.16+sin(p.z*0.09-t*1.3)*0.17);vP=p;vec4 m=viewMatrix*vec4(p,1.0);vZ=-m.z;gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform float t,fn,ff,sun;uniform vec3 fogC,deep,shal;varying float vD;varying vec3 vP;varying float vZ;float h(vec2 p){p=fract(p*vec2(0.1031,0.1137));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
 'void main(){vec2 q=vP.xz;float far=smoothstep(60.0,420.0,vZ);float a=n(q*vec2(0.10,0.28)+vec2(t*0.10,t*0.5)),b=n(q*vec2(0.33,0.8)+vec2(-t*0.25,t*0.9));float w=mix(a*0.6+b*0.4,0.5,far*0.75);vec3 c=mix(shal,deep,smoothstep(0.15,1.3,vD));c*=0.72+0.56*w;'+
 'float br=n(q*vec2(0.035,0.02)+vec2(t*0.05,0.0));float cap=smoothstep(0.80,0.93,b*0.6+a*0.4)*(1.0-far)*0.4;float run=sin(vP.z*0.17+n(vec2(q.x*0.03,2.0))*5.0-t*0.75);float surf=smoothstep(0.86,1.0,run)*smoothstep(1.25,0.35,vD)*smoothstep(0.25,0.6,n(q*0.35+t*0.2));'+
 'float edge=smoothstep(0.24+0.12*sin(t*0.75+q.x*0.03),0.0,vD)*(0.55+0.45*n(q*0.9-t*0.3));float f=clamp(cap+surf*0.85+edge*0.9,0.0,0.95);c=mix(c,vec3(0.83,0.86,0.85),f)*sun;c=mix(c,fogC,smoothstep(fn,ff,vZ));gl_FragColor=vec4(c,1.0);}'});
A.iwoRing=function(scene){const H=A.HALF,K=62,ring=[],v=[],ix=[];for(let s=0;s<4;s++)for(let k=0;k<K;k++){const t=-H+k*A.SIZE/K;ring.push(s===0?[t,-H]:s===1?[H,t]:s===2?[-t,H]:[-H,-t])}
 const n=ring.length,land=p=>p[1]<shore(0)-60&&(p[0]>H-1&&p[1]<250||p[1]<-H+1),lv=[[1,p=>A.H(p[0],p[1])],[1.12,p=>land(p)?A.H(p[0],p[1])*0.86:-4],[1.9,p=>land(p)?5+4*Math.sin(p[0]*0.02+p[1]*0.013):-4],[2.6,()=>-4]];
 for(const [k,f] of lv)for(const p of ring)v.push(p[0]*k,f(p),p[1]*k);
 for(let r=0;r<lv.length-1;r++)for(let k=0;k<n;k++){const a=r*n+k,b=r*n+(k+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,A.mat(0x544d42,{nosnap:1}));m.material.side=T.DoubleSide;scene.add(m);
 // the sea: a fine strip over the shallows, big quads outside it
 const P=[],D=[],I=[],quad=(x0,z0,x1,z1,nx,nz,dep)=>{const o=P.length/3;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;P.push(x,0,z);D.push(dep?Math.max(0,-A.H(x,z)):1.4)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=o+j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}};
 quad(-H,350,H,H,124,54,1);quad(-H,H,H,1900,60,60);quad(-2600,-2600,-H,1900,8,40);quad(H,-2600,2600,1900,8,40);quad(-H,-2600,H,-H,4,4);
 const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(P,3));s.setAttribute('dp',new T.Float32BufferAttribute(D,1));s.setIndex(I);sea=new T.Mesh(s,seaM());sea.frustumCulled=false;scene.add(sea)};
// ---------- what stands on the island ----------
const CON=0x77736a,ASH=0x3c3935,DK=0x121210,RUST=0x5c4232,OD=0x4a4c34,NAVY=0x5a6670,BAGS=0x7d7050;
function pillbox(W,x,z,yaw,big){if(!W.free(x,z,big?8:5))return null;const w=big?10:6.4,h=big?3.6:2.3,d=big?8.5:5.6;
 return W.tchunk(x,z,yaw,w,h,d,'bunker',big?4600:3200,(b,w,h,d,y0)=>{b.box(w,h*0.92,d,CON,0,y0+h*0.46,0);b.box(w*1.08,0.42,d*1.08,0x858177,0,y0+h*0.95,0);
  b.box(w*0.62,0.42,0.12,DK,0,y0+h*0.66,d/2+0.03);b.box(w*0.7,0.16,0.4,0x6a665d,0,y0+h*0.66+0.34,d/2+0.12);
  for(const s of[-1,1]){b.wedge&&b.box(1.6,h*0.62,d*0.95,ASH,s*(w/2+0.5),y0+h*0.28,-0.2,0,0,s*0.5)}b.box(w*0.9,h*0.7,1.6,ASH,0,y0+h*0.3,-d/2-0.4,0.45,0,0); // ash heaped against the walls
  for(let i=0;i<5;i++)b.box(0.9+A.sr()*0.6,0.34,0.7,BAGS,-w*0.4+i*w*0.2,y0+h*0.26,d/2+0.5,0,A.sr()*0.4,0);if(big){b.cyl(0.09,2.4,8,0x25241f,0,y0+h*0.64,d/2+1.1,PI/2,0,0);b.box(1.2,0.7,1.2,0x6a665d,-w*0.2,y0+h+0.3,-1)}
  for(let i=0;i<7;i++)b.box(0.5+A.sr(),0.12,0.4+A.sr(),0x4b4a2f,(A.sr()-0.5)*w,y0+h+0.06,(A.sr()-0.5)*d,0,A.sr()*3,0)})}
function rock(W,x,z,s){if(!W.free(x,z,3.5))return;const w=s*(0.8+A.rand(0,0.5)),h=s*(0.5+A.rand(0,0.4)),d=s*(0.7+A.rand(0,0.5));W.tchunk(x,z,A.rand(0,3),w,h,d,'bunker',5000,(b,ww,hh,dd,y0)=>{const g=new T.IcosahedronGeometry(1,0);b.add(g,0x5e554a,0,y0+hh*0.4,0,0.3,0.5,0.1,ww*0.62,hh*0.72,dd*0.62);b.add(g,0x4d463d,ww*0.22,y0+hh*0.25,dd*0.18,0.8,0.2,0.4,ww*0.4,hh*0.5,dd*0.4)},true)}
function lvt(b,w,h,d,y0,burnt){const C=burnt?0x3f342b:0x55605f,C2=burnt?RUST:0x47514f;b.box(w-1,1.3,d*0.9,C,0,y0+1.25,-0.1);b.box(w,0.5,d*0.86,C2,0,y0+1.85,-0.1);b.box(w-1,0.16,1.9,C,0,y0+1.35,d*0.45,0.85,0,0);
 for(const s of[-1,1]){b.box(0.7,1.3,d*0.94,0x26241f,s*(w/2-0.35),y0+0.75,0);for(let i=0;i<14;i++)b.box(0.72,0.12,0.12,0x3a372f,s*(w/2-0.35),y0+1.42,-d*0.44+i*d*0.066)}
 b.box(w-1.5,0.7,d*0.42,DK,0,y0+2.0,-d*0.18);b.box(w-1.1,0.7,1.3,C,0,y0+2.3,d*0.22);b.box(w-1.5,0.28,0.1,DK,0,y0+2.4,d*0.22+0.67)}
function wreck(W,x,z,yaw,k){if(!W.free(x,z,6))return;if(k===0)return W.tchunk(x,z,yaw,3.3,2.6,7.4,'wall',2600,(b,w,h,d,y0)=>lvt(b,w,h,d,y0,1),true); // a burnt amtrac
 if(k===1)return W.tchunk(x,z,yaw,3.3,2.1,10.6,'wall',1400,(b,w,h,d,y0)=>{const g=craftGeo(false,0,true);b.parts.push(...g.parts);for(const p of g.parts)p.translate(0,y0-0.25,0)},true); // a holed LCVP
 return W.tchunk(x,z,yaw,2.7,2.7,5.6,'wall',3400,(b,w,h,d,y0)=>{b.box(1.8,1.2,d*0.92,0x413c30,0,y0+1.15,0);b.box(w,0.5,d*0.88,0x4a4436,0,y0+1.6,0);for(const s of[-1,1])b.box(0.45,0.95,d,0x23211c,s*(w/2-0.22),y0+0.55,0);b.box(1.8,0.2,1.5,0x413c30,0,y0+1.45,d*0.42,0.9,0,0);b.cyl(1.0,0.85,12,0x3d382c,0.15,y0+2.2,0.1,0.06,0,0.1);b.cyl(0.07,3,8,0x25231d,0.3,y0+2.0,1.9,PI/2+0.16,0.1,0)},true)} // a mined Sherman
function plane(W,x,z,yaw){if(!W.free(x,z,8))return;W.tchunk(x,z,yaw,3.2,2.4,8.6,'wall',500,(b,w,h,d,y0)=>{const G=0x59614a,L=0x8a8c80;b.cyl(0.62,6.4,10,G,0,y0+1.1,-0.4,PI/2,0,0,0.28);b.cyl(0.66,1.1,10,0x2b2c2a,0,y0+1.1,3.1,PI/2,0,0);b.box(10.4,0.14,1.9,G,0.4,y0+0.72,0.9,0,0,0.1);b.box(3.6,0.1,0.9,G,0,y0+1.35,-3.4);b.box(0.1,1.3,1.1,G,0,y0+1.9,-3.4);
  b.box(0.7,0.5,1.7,0x20262a,0,y0+1.75,0.3);b.cyl(0.55,0.03,14,0xa8322c,-3.6,y0+0.42,0.9,0,0,0.1);b.cyl(0.55,0.03,14,0xa8322c,4.2,y0+1.18,0.9,0,0,0.1);for(let i=0;i<3;i++)b.box(0.16,2.2,0.05,0x3a3a36,0,y0+1.1,3.75,0,0,i*2.09)},true)}
function revet(W,scene,x,z,yaw){for(const s of[-1,1])for(let i=0;i<3;i++){const o=-5+i*4.6;A.addWall(scene,x+Math.cos(yaw)*8*s+Math.sin(yaw)*o,z-Math.sin(yaw)*8*s+Math.cos(yaw)*o,yaw+PI/2,'sand')}}
let guns=[];
A.iwoBuild=function(scene,M){const W=A._w;guns=[];
 // the coast guns: concrete casemates in the mountain's flank
 for(let k=0;k<GUNA.length;k++){const g=gunPos(k),o=W.tchunk(g.x,g.z,g.yaw,15,7.6,12,'bunker',5200,(b,w,h,d,y0)=>{b.box(w,h*0.86,d*0.8,CON,0,y0+h*0.43,-d*0.1);b.box(w*1.1,0.95,d*1.05,0x858177,0,y0+h*0.92,0.2);b.box(w*0.56,h*0.5,0.3,DK,0,y0+h*0.44,d*0.3+0.05);
   for(const s of[-1,1]){b.box(1.9,h*0.8,3.0,0x6f6b61,s*(w*0.42),y0+h*0.4,d*0.36,0,s*0.35,0);b.add(new T.IcosahedronGeometry(1,0),0x574e43,s*(w/2+1.8),y0+0.6,-1.4,0.4,k,0.2,3.2,3,6)}
   b.box(w*1.2,3.2,8,0x4f473d,0,y0+h*0.95,-d*0.56,0.42,0,0);for(let i=0;i<9;i++)b.box(0.7+A.sr()*1.2,0.14,0.6+A.sr(),0x4a4c30,(A.sr()-0.5)*w,y0+h*0.92+0.53,(A.sr()-0.5)*d*0.8,0,A.sr()*3,0);b.box(w*0.62,0.5,0.7,BAGS,0,y0+0.55,d*0.42)});
  o.coastGun=true;guns.push({o,x:g.x,z:g.z,y:A.H(g.x,g.z)+3.5,yaw:g.yaw,t:4+k*2.6,rec:0,tur:0,el:0.1,k})}
 // pillboxes: rows on the terraces, round every point, in the airfield's rim and on Hill 382
 const rows=[[-120,248],[-88,150],[20,232],[70,176],[160,226],[205,150],[320,214],[345,140],[-140,95],[-20,95],[130,60]];
 for(const [x,z] of rows)pillbox(W,x+A.rand(-14,14),z+A.rand(-9,9),A.rand(-0.35,0.35)+(x<-60?-0.1:0.1),A.rand(0,1)<0.35);
 M.points.forEach((p,n)=>{const e=[[-26,14],[27,8],[4,-29]];for(let i=0;i<3;i++)pillbox(W,p.x+e[i][0]+A.rand(-4,4),p.z+e[i][1]+A.rand(-4,4),n===2?A.rand(-0.6,0.6):A.rand(-0.4,0.4),i===2);
  for(let i=0;i<6;i++){const a=i/6*PI*2+A.rand(0,0.5),r=A.rand(13,19);if(W.free(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,2))A.addWall(scene,p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,-a+PI/2,'sand')}});
 // broken ground: boulders on the ridges and under the Quarry
 for(let i=0;i<46;i++){const a=A.rand(0,6.283),r=A.rand(34,150);rock(W,185+Math.cos(a)*r,-322+Math.sin(a)*r*0.8,A.rand(3,6.5))}
 for(let i=0;i<16;i++)rock(W,A.rand(395,425),A.rand(180,330),A.rand(2.5,5));for(let i=0;i<14;i++){const a=A.rand(-0.5,1.3),r=A.rand(196,226);rock(W,SU.x+Math.cos(a)*r,SU.z+Math.sin(a)*r,A.rand(2.5,5))}
 for(let i=0;i<12;i++)rock(W,A.rand(-420,-60),A.rand(-420,-180),A.rand(2.5,5));
 // the landing's wrecks, clear of the lanes the craft come in on
 const beach=[[-172,372],[-140,342],[-118,362],[-92,318],[135,364],[168,322],[196,358],[236,340],[285,365],[330,336],[372,356],[-150,366]];beach.forEach(([x,z],i)=>wreck(W,x+A.rand(-8,8),z+A.rand(-6,6),A.rand(-0.5,0.5)+(i%3===1?0:PI),i%3));
 wreck(W,-30+A.rand(-8,8),120+A.rand(-8,8),A.rand(0,6),2);wreck(W,150+A.rand(-10,10),90+A.rand(-10,10),A.rand(0,6),2);
 for(const x of[-150,-120,118,176,262,318]){const n=2+Math.floor(A.rand(0,3));for(let i=0;i<n;i++){const px=x+A.rand(-9,9),pz=344+A.rand(-14,10);if(W.free(px,pz,1.6))W.tchunk(px,pz,A.rand(0,3),2.2,1.1,1.5,'wall',90,(b,w,h,d,y0)=>{b.box(w*0.5,h*0.6,d*0.9,0x5b5a3c,-w*0.24,y0+h*0.3,0);b.box(w*0.44,h*0.9,d*0.7,0x6a6040,w*0.24,y0+h*0.45,0.1,0,0.2,0);b.box(w*0.4,h*0.34,d*0.6,0x51533a,-w*0.2,y0+h*0.78,0,0,0.3,0)})}}
 // the airfield: revetments, wrecked planes, a burnt-out hangar frame
 for(const [x,z,y] of[[-150,-20,0.5],[-85,-112,0.5],[110,-118,0.5],[178,-40,0.5]]){plane(W,x+A.rand(-6,6),z+A.rand(-6,6),y+A.rand(-0.8,0.8));revet(W,scene,x,z,y)}
 const hx=70+A.rand(-8,8),hz=-140;if(W.free(hx,hz,10)){const c4=Math.cos(.4),s4=Math.sin(.4),at=(a,b)=>[hx+a*c4+b*s4,hz-a*s4+b*c4],CC=[0x5f5b54,0x54504a,0x666159];
  W.tchunk(hx,hz,.4,15,.5,10,'wall',99999,(b,w,h,d,y0)=>{b.box(w,h,d,0x54504a,0,y0+h/2,0);const X=i=>-w/2+.4+i*(w-.8)/4;for(let i=0;i<5;i++){b.box(.2,i===3?2.6:5.6,.2,RUST,X(i),y0+(i===3?1.3:2.8),d/2-.3,0,0,i===3?.12:0);b.box(.2,i===1?3.4:5.6,.2,RUST,X(i),y0+(i===1?1.7:2.8),-d/2+.3,i===1?.1:0,0,0);if(i!==3&&i!==1)b.box(.16,.18,d-.6,RUST,X(i),y0+5.6,0)}
   b.box(w*.52,.16,.18,RUST,-w*.22,y0+5.6,-d/2+.3);b.box(w*.5,.16,.18,RUST,-w*.2,y0+5.6,d/2-.3);
   b.box(.18,.18,6.4,RUST,X(3)-.6,y0+1.5,.6,.32,.5,0);b.box(.18,.18,5,RUST,X(1)+1.2,y0+.75,-.8,.12,-.9,0);b.box(4.6,.16,.16,RUST,1.4,y0+.62,2.2,0,.4,.05);
   for(const[x,z,a,c,y,t]of[[-4.6,-1.2,.3,0x86664a,.62,.1],[2.6,-2.6,1.2,0x6e6d68,.7,.22],[5.2,1.6,-.5,0x7a5a40,.6,.14],[-1.2,3.2,.8,0x86664a,.6,-.12]])b.box(1.9,.05,1.1,c,x,y0+y,z,t,a,.12);b.box(1.5,1.7,.05,0x86664a,X(0)+.9,y0+4.7,d/2-.3,0,0,.2)});
  const stump=(a,b,ry,L,hs)=>{const p=at(a,b),H=Math.max(...hs),o=W.tchunk(p[0],p[1],.4+ry,L,H,.85,'bunker',5200,(g,w,h,d,y0)=>{const n=hs.length;for(let i=0;i<n;i++){const t=hs[i],x=-w/2+w*(i+.5)/n;g.box(w/n+.02,t,d,CC[i%3],x,y0+t/2,0);g.box(w/n*.7,.34,d*.8,CC[(i+1)%3],x+.1,y0+t+.05,0,.1,.2*i,i%2?.2:-.18);if(i%2)g.box(.035,.9,.035,0x3a2d24,x,y0+t+.4,.1,.5,0,.3)}})};
  stump(-9.5,-3,Math.PI/2,6,[1.5,1.1,.7,1.3]);stump(-4,-8,0,8,[.9,1.4,1.0,.6,1.5]);stump(7.5,-7,.1,4,[1.3,.8,.5]);stump(10.5,4,Math.PI/2-.1,4.5,[.6,1.2,2.6]);
  {const p=at(13.5,-3.5);W.tchunk(p[0],p[1],0,4.4,3,4.4,'bunker',6000,(b,w,h,d,y0)=>{b.cyl(2.2,2.7,14,0x5f5b54,0,y0+1.35,0);b.cyl(1.85,.1,14,0x1c1a18,0,y0+2.72,0);for(const y of[.7,1.9])b.cyl(2.27,.16,14,0x4a4640,0,y0+y,0);for(let i=0;i<5;i++)b.box(.9,.5,.5,CC[i%3],Math.cos(i*.8)*2.1,y0+2.8,Math.sin(i*.8)*2.1,.2,i,.2)})}
  {const p=at(4,8.6);W.tchunk(p[0],p[1],.9,4.2,.9,2.8,'wall',500,(b,w,h,d,y0)=>{for(let i=0;i<26;i++){const u=Math.sin(i*2.4)*Math.sqrt(i/26),v=Math.cos(i*2.4)*Math.sqrt(i/26);b.box(.62,.3,.4,[0x7c5042,0x734a3d,0x84584a][i%3],u*w*.48,y0+.15+(1-i/26)*.75,v*d*.48,.3*Math.sin(i),i,.3*Math.cos(i*3))}})}}
 // Motoyama village: a few ruined walls; the radar post on Hill 382; the Japanese start line's cover
 for(let i=0;i<7;i++){const x=340+A.rand(-46,46),z=-60+A.rand(-40,40);if(W.free(x,z,6))W.tchunk(x,z,A.rand(0,1.5),7.5,1.4,6,'house',1400,(b,w,h,d,y0)=>{for(let k=0;k<5;k++){const t=[1.5,1.1,.55,.8,1.25][(k+i)%5];b.box(w/5+.02,t,.7,k%2?0x54504a:0x666159,-w/2+w*(k+.5)/5,y0+t/2,-d/2+.35);if(k<4){const q=[1.3,.5,.9,1.45][(k+i)%4];b.box(.7,q,d/4+.02,k%2?0x5f5b54:0x666159,-w/2+.35,y0+q/2,-d/2+d*(k+.5)/4)}}b.box(w*.3,.7,.7,0x54504a,w*.28,y0+.35,d/2-.35);b.box(w*.7,.14,d*.5,0x4a4136,.4,y0+.25,0,.1,.3,.05);b.box(.18,.18,d*1.05,0x3b2f24,w*.2,y0+.8,0,.2,.2,0);b.box(1.5,.05,1,0x86664a,-.8,y0+.5,1,.15,.6,.1);for(const q of[-1,1])b.box(.2,.9,.2,0x3b2f24,q*w*.3,y0+.45,.6,.1*q,0,.1)})}
 {const x=205,z=-352;if(W.free(x,z,5))W.tchunk(x,z,0.4,5,6.5,5,'house',900,(b,w,h,d,y0)=>{b.box(w,2.4,d,CON,0,y0+1.2,0);b.cyl(0.18,3.4,8,0x3a3c38,0,y0+4,0);b.box(3.4,2.2,0.14,0x44473f,0,y0+5.3,0.4,-0.3,0,0);for(let i=0;i<5;i++)b.box(3.4,0.05,0.2,0x2c2e29,0,y0+4.4+i*0.45,0.55-i*0.1)})}
 const h=M.hq.GER;for(const [f,l] of[[56,-26],[56,0],[56,26],[74,-13],[74,13]])W.tchunk(h[0]+l,h[1]+f,0,12,5.4,7,'bunker',99999,(b,w,h,d,y0)=>{const g=new T.IcosahedronGeometry(1,0);b.add(g,0x51493f,0,y0+h*0.35,0,0.2,l,0.1,w*0.62,h*0.72,d*0.66);b.add(g,0x453e35,w*0.25,y0+h*0.3,0.6,0.5,1,0.3,w*0.36,h*0.7,d*0.6);b.box(3,2.2,0.4,DK,0,y0+1.1,d*0.55)},true);
 for(const s of[-1,1])pillbox(W,h[0]+s*42,h[1]+44,s*0.2,true)};
A.iwoRibbons=function(scene,M){const W=A._w,flat=(pts,w,c,y)=>scene.add(W.ribbon(pts,w,(x,z)=>A.H(x,z)+y,A.mat(c)));
 flat([[-190,5],[210,-125]],26,0x5d564a,0.16);flat([[-60,-150],[120,40]],20,0x5a5347,0.14); // the two runways: rolled ash
 const V=[],C=[],I=[];for(const r of M.roads){W.stripInto(V,C,I,r,1.0,1.5,0.17,0x2e2b27,8);W.stripInto(V,C,I,r,1.0,-1.5,0.17,0x2e2b27,8)}
 for(let k=0;k<18;k++){const x=-200+k*32+A.sr()*16,z=shore(x)-4;W.stripInto(V,C,I,[[x,z],[x+A.sr()*8-4,z-28],[x+A.sr()*24-12,z-60]],0.55,1.1,0.07,0x23211e,6);W.stripInto(V,C,I,[[x,z],[x,z-28]],0.55,-1.1,0.07,0x23211e,6)} // amtrac tracks up the beach
 const m=W.mergedStrips(V,C,I,-4);if(m)scene.add(m)};
A.iwoVeg=function(M,T0,B0){for(let i=0;i<520;i++){const x=(A.sr()-0.5)*1200,z=-600+A.sr()*760,d=shore(x)-z;if(d<190||A.H(x,z)<4)continue;if(hyp((x-15)*0.52,(z+58)*1.05)<112||Math.sin(x*0.017+2)*Math.cos(z*0.021)<-0.05)continue;let ok=true;for(const r of M.roads)if(A.polyDist(x,z,r)<6)ok=false;for(const p of M.points)if(hyp(x-p.x,z-p.z)<20)ok=false;if(ok&&A._w.free(x,z,1.5))B0.push([x,z,0.45+A.sr()*0.6])}};
// ---------- landing craft: LCM for a tank, LCVP for a rifle squad. Bow along +z ----------
function marine(b,x,y,z,ry,st){const g=0x5e6248,g2=0x4c5139;b.box(0.42,0.62,0.28,g,x,y+0.98,z,0.18,ry,0);b.box(0.46,0.5,0.2,0x6d6a4a,x-Math.sin(ry)*0.2,y+1.05,z-Math.cos(ry)*0.22,0.1,ry,0);b.cyl(0.17,0.2,10,0x6a6546,x,y+1.52,z,0.1,0,0,0.1);b.box(0.2,0.2,0.2,0xa98566,x+Math.sin(ry)*0.03,y+1.38,z+Math.cos(ry)*0.05,0,ry,0);
 for(const s of[-0.11,0.11])b.box(0.17,0.72,0.2,g2,x+Math.cos(ry)*s,y+0.36,z-Math.sin(ry)*s,st||0,ry,0);b.box(0.06,1.05,0.09,0x4a3524,x+Math.cos(ry)*0.24,y+1.15,z-Math.sin(ry)*0.24+0.12,0.12,ry,0.12);for(const s of[-1,1])b.box(0.13,0.5,0.15,g,x+Math.cos(ry)*s*0.27,y+1.02,z-Math.sin(ry)*s*0.27+0.08,-0.5,ry,0)}
function craftGeo(lcm,men,hulk){const b=new A.GB(),L=lcm?15.2:10.9,Wd=lcm?4.4:3.25,h=lcm?2.0:1.75,C=NAVY,C2=0x4b565f,IN=0x6c6f6a,t=lcm?0.3:0.18;
 b.box(Wd,0.5,L-1,C2,0,-0.05,-0.4);b.box(Wd-t*2,0.1,L-1.2,0x59564c,0,0.27,-0.2);for(let i=0;i<9;i++)b.box(Wd-t*2-0.1,0.03,0.07,0x474439,0,0.34,-L*0.36+i*L*0.09);
 for(const s of[-1,1]){b.box(t,h,L-0.7,C,s*(Wd/2-t/2),0.2+h/2,-0.35);b.box(t+0.16,0.14,L-0.6,C2,s*(Wd/2-t/2),0.25+h,-0.35);for(let i=0;i<(lcm?10:7);i++)b.box(0.1,h*0.9,0.12,C2,s*(Wd/2+0.02),0.2+h/2,-L*0.42+i*L*(lcm?0.09:0.125));for(let i=0;i<(lcm?7:4);i++)b.box(0.06,h*0.85,0.1,IN,s*(Wd/2-t-0.02),0.3+h/2,-L*0.2+i*L*(lcm?0.09:0.13));b.box(0.12,0.34,L*0.5,0x2f3336,s*(Wd/2+0.05),0.02,0)}
 b.box(Wd,h+0.2,0.24,C,0,0.2+h/2,-L/2+0.25);const e=lcm?3.1:2.5;b.box(Wd-t,h*0.86,e,C2,0,0.2+h*0.43,-L/2+e/2+0.2); // engine box and stern deck
 if(lcm){b.box(1.5,0.8,0.14,C,0,h+0.5,-L/2+1.95);for(const s of[-1,1])b.box(0.14,0.8,1.4,C,s*0.75,h+0.5,-L/2+1.3);for(const s of[-1,1]){b.cyl(0.42,0.6,12,C2,s*1.45,h+0.4,-L/2+1.5);b.cyl(0.035,1.5,6,0x1f1f1d,s*1.45,h+0.95,-L/2+2.2,PI/2-0.1,0,0)}}
 else{b.box(0.6,0.7,0.5,C,-0.8,h+0.35,-L/2+2.2);b.cyl(0.25,0.05,12,0x2a2a28,-0.8,h+0.75,-L/2+2.05,PI/2-0.5,0,0);for(const s of[-1,1]){b.cyl(0.4,0.5,12,C2,s*0.95,h+0.3,-L/2+0.8);b.cyl(0.03,1.1,6,0x1f1f1d,s*0.95,h+0.75,-L/2+1.3,PI/2-0.1,0,0)}}
 b.box(0.5,0.3,0.04,0xd8d9d2,Wd/2+0.02+0.0,h*0.75,L*0.3,0,PI/2,0);b.box(0.5,0.3,0.04,0xd8d9d2,-Wd/2-0.02,h*0.75,L*0.3,0,PI/2,0);
 if(hulk){b.box(Wd*0.9,0.14,2.2,C,0.1,0.15,L/2+0.7,0.12,0,0.05);return b}
 marine(b,lcm?0:-0.8,h-0.2,-L/2+(lcm?0.4:1.55),0);if(lcm)for(const s of[-1,1])marine(b,s*1.45,h-0.35,-L/2+1.0,0);
 return b}
function menGeo(n){const b=new A.GB();for(let i=0;i<n;i++){const c=i%3,r=(i/3)|0;marine(b,(c-1)*0.82+(r%2?0.08:-0.08),0.3,3.9-r*1.02,(c-1)*-0.12+((i*7)%5-2)*0.06,0.12)}return b}
function rampGeo(lcm){const b=new A.GB(),Wd=lcm?4.2:3.0,h=lcm?3.2:2.5;b.box(Wd,h,0.16,NAVY,0,h/2,0);b.box(Wd-0.3,h-0.3,0.06,0x57605f,0,h/2,-0.1);for(let i=0;i<7;i++)b.box(Wd-0.4,0.06,0.08,0x3d4342,0,0.3+i*h*0.13,-0.14);b.box(Wd*0.62,0.26,0.05,DK,0,h*0.82,0.07);return b}
const CR=[];let G=null;
function makeCraft(lcm,men){if(!G)G={};const k=(lcm?'m':'p'),q=G[k]||(G[k]={h:craftGeo(lcm).mesh().geometry,r:rampGeo(lcm).mesh().geometry});const mt=A.mat(0xffffff,{vc:1,steel:1}),g=new T.Group(),h=new T.Mesh(q.h,mt),r=new T.Mesh(q.r,mt);g.add(h);r.position.set(0,0.15,(lcm?15.2:10.9)/2-0.75);r.rotation.x=0.1;g.add(r);
 if(A.shadows){h.castShadow=h.receiveShadow=true}let m=null;if(men){m=new T.Mesh(G.men||(G.men=menGeo(12).mesh().geometry),mt);m.scale.y=0.8;m.position.y=0.05;g.add(m)}g.rotation.order='YXZ';A.scene.add(g);if(A.propAdd)A.propAdd(g);const c={g,r,men:m,lcm,L:lcm?15.2:10.9,W:lcm?4.4:3.25,x:0,z:0,y:0,ph:Math.random()*6};CR.push(c);return c}
function placeCraft(c,x,z,yaw,wave,ground){const t=A.time+c.ph;c.x=x;c.z=z;c.yaw=yaw;c.y=(ground?0.02:0)+Math.sin(t*1.25)*0.13*wave;c.g.position.set(x,c.y-0.05,z);c.g.rotation.set(Math.sin(t*1.1)*0.028*wave-0.02*wave,yaw,Math.sin(t*0.83+1)*0.035*wave)}
// ---- the ride: the tank or the rifleman stands on the deck until the ramp falls
const LANE=[0,-34,34,-68,68],SPEED=9.2;let rides=[];
const ZEND=x=>shore(x)+4.6; // where the craft's middle stops: bow on the sand
const guest=()=>!!(A.NET&&A.NET.mode==='guest'),WADE=14; // the last 14 m to the sand slow down
const eta=s=>(s>WADE?(s-WADE)/SPEED:0)+2*Math.min(s,WADE)/SPEED;
function board(p,far,lane,at){if(A.HEADLESS)return;const foot=!!p.foot,hq=A.M.hq.US,x=at==null?hq[0]+(lane||0):at,c=makeCraft(!foot,foot);const r={p,c,x,z1:ZEND(x)+(foot?-1.6:0),s:far,at:A.time,st:0,foot,said:0};p.ride=r;rides.push(r);
 p.yaw=p.tur=PI;if(foot){p.yaw=PI;p.pitch=0}else{p.tur=0;p.speed=0;p.aimYaw=PI}carry(r,0);if(p.isPlayer){A.iwoRide=r;if(p.sync)p.sync()}if(foot){if(p.entry&&A.ENTRY)A.ENTRY.stopPlayer(p);p.from=null}return r}
A.iwoBoard=board;
function deckZ(r){return r.foot?-1.9:0.6}
function drop(r){const p=r.p;if(p.ride===r)p.ride=null;if(A.iwoRide===r)A.iwoRide=null;r.st=3;r.ot=0;r.out=true}
// r.see: a friend's screen in multiplayer. The host moves the tank, here only the craft is drawn around it
function carry(r,dt){const p=r.p,c=r.c;
 if(!r.foot&&r.st<2){if(!p.alive||A.tanks.indexOf(p)<0&&r.lz!=null)drop(r);
  else if(p.net&&!r.clk&&r.st===0&&r.s>62&&r.at>5)r.s=62; // a friend who lost a tank is back sooner
  if(r.st<2&&r.lz!=null&&!guest()&&hyp(p.pos.x-r.x,p.pos.z-r.lz)>8){const z1=ZEND(p.pos.x);if(p.pos.z-z1>18){r.x=p.pos.x;r.z1=z1;r.s=p.pos.z-z1+deckZ(r)}else drop(r)}} // someone set the tank down elsewhere
 if(r.st===0){if(r.clk)r.s=r.clk();else if(r.see)r.s=Math.max(0,p.pos.z+deckZ(r)-r.z1);else{r.s-=dt*(r.s>WADE?SPEED:Math.max(0.5,SPEED*Math.sqrt(Math.max(0,r.s)/WADE)));if(r.s<0.05)r.s=0}}
 const z=r.z1+r.s,land=r.st>0||r.s<(r.see?0.4:0.01);if(r.st<3)placeCraft(c,r.x,z,PI,ss(1,22,r.s),land);
 if(r.st<2&&r.see){p.pos.y=c.y+0.32;p.pitchH=c.g.rotation.x*-1;p.rollH=-c.g.rotation.z;p.sync()}
 else if(r.st<2){p.pos.x=r.x-(r.foot&&r.sx||0);r.lz=p.pos.z=z-deckZ(r)-(r.foot&&r.sz||0);p.pos.y=c.y+0.32;p.speed=0;if(r.foot){p.vel.set(0,0,0);p.ground=true;p.floor=p.pos.y}else{p.yaw=PI;p.pitchH=c.g.rotation.x*-1;p.rollH=-c.g.rotation.z;p.sync()}}
 const me=p.isPlayer;
 if(me&&r.st===0){c.sp=(c.sp||0)-dt;if(c.sp<=0){c.sp=0.045;for(const s of[-1,1])A.fx('splash',r.x+s*R(1.4,2.5),0.3,z-c.L/2+R(0,1.5),s*R(1,3.2),R(1.2,3.6),R(0,3),0.6,R(0.12,0.3),0.4,8)}
  r.near=(r.near==null?2.2:r.near)-dt;if(r.near<=0){r.near=R(1.6,3.4);const s=Math.random()<0.5?-1:1,x=r.x+s*R(13,34),zz=z+R(-34,18);r.inc={t:.9,x,z:zz};if(window.SFX)SFX.shellIn({x,y:1,z:zz},.9)}
  if(r.inc&&(r.inc.t-=dt)<=0){const q=r.inc;r.inc=null;plume(q.x,q.z,R(9,15));if(window.SFX)SFX.shellHit({x:q.x,y:1,z:q.z},.45);A.shake=Math.max(A.shake||0,.5)}
  r.age=(r.age||0)+dt;if(!r.said&&r.age>0.6){r.said=1;A.flash&&A.flash('Landing craft: '+Math.max(1,Math.round(eta(r.s)))+' seconds to the beach','good')}
  if(r.said===1&&r.s<20){r.said=2;A.flash&&A.flash(A.clean.on()?'Coxswain: "Ramp goin\' down! Get on that beach!"':'Coxswain: "Ramp goin\' down! Get your asses on that beach!"','good')}}
 if(land&&r.st===0){r.st=1;r.rt=0;if(me&&A.ENT)A.ENT.whistle();if(me&&window.SFX)SFX.heBurst({x:r.x,y:1,z:z-8},0.3)}
 if(r.st===1){r.rt+=dt;const a=cl(r.rt/0.9,0,1);c.r.rotation.x=0.1+a*a*1.42;if(a>=1){r.st=2;r.ot=0;if(p.ride===r)p.ride=null;if(me)A.iwoRide=null;if(r.foot&&me&&!guest())landSquad(r)}}
 else if(r.st===2){r.ot+=dt;const front=z-c.L/2+0.75,d=p.pos.z-front;const inside=p.alive&&Math.abs(p.pos.x-r.x)<c.W/2+1&&d>-(r.foot?0.4:2.8)&&d<c.L;
  if(inside&&!r.out&&r.see){const y=c.y+0.3*cl(1+d/3,0,1);if(p.pos.y<y)p.pos.y=y;p.sync()}
  else if(inside&&!r.out){const w=c.W/2-(c.lcm?0.3:0.2)-(r.foot?0.35:p.v.dim.W/2);p.pos.x=cl(p.pos.x,r.x-Math.max(0.05,w),r.x+Math.max(0.05,w));p.pos.z=Math.min(p.pos.z,z+c.L/2-(r.foot?2.9:3.2)-(r.foot?0:p.v.dim.L/2)+0.3);
   const y=c.y+0.3*cl(1+d/3,0,1);if(p.pos.y<y)p.pos.y=y;if(r.foot){p.floor=Math.max(p.floor,y);p.ground=true}else{p.yaw=PI+cl(Math.atan2(Math.sin(p.yaw-PI),Math.cos(p.yaw-PI)),-0.1,0.1);p.sync()}}
  else r.out=true;
  if(!me&&!r.see&&!p.net&&!r.foot&&p.alive&&r.ot<9&&p.pos.z>r.z1-26&&!A.tanks.some(t=>t!==p&&t.alive&&Math.abs(t.pos.x-p.pos.x)<5&&t.pos.z<p.pos.z&&p.pos.z-t.pos.z<11)){p.pos.z-=Math.max(0,5.5-Math.abs(p.speed||0))*dt;p.sync()} // a crew gets off the ramp before it looks for a fight
  if(r.ot>14&&(r.out||!p.alive)||r.ot>60){r.st=3;r.ot=0}}
 else if(r.st===3){r.ot+=dt;c.r.rotation.x=Math.max(0.1,c.r.rotation.x-dt*0.9);const q=r.ot;r.back=(r.back||0)+Math.min(6,q*1.2)*dt;placeCraft(c,r.x+Math.sin(r.back*0.01)*20,z+r.back,PI,1);if(r.back>420){A.scene.remove(c.g);CR.splice(CR.indexOf(c),1);r.st=4}}}
function landSquad(r){const c=r.c,p=r.p;if(c.men)c.men.visible=false;let k=0;for(const s of A.inf){if(k>=12)break;if(!s.alive||s.team!=='US'||s.car||s.ride)continue;const x=r.x+R(-5.5,5.5),z=r.z1-c.L/2-R(1.5,9);s.x=x;s.z=z;s.y=A.H(x,z);s.yaw=PI+R(-0.3,0.3);s.wp=null;s.trail=[];s.hold=k<4?0:R(0,1.5);s.goal=[x+R(-6,6),z-30];s.sq=null;if(s.mesh)s.mesh.position.set(x,s.y,z);k++}
 if(A.squadForm&&p.foot){A.squadForm(p,null);p.sqOn=true}}
{const f=A.inSpawn;A.inSpawn=t=>!!t.ride||f(t)}
// ---------- the fleet ----------
function battleship(){const b=new A.GB(),H=0x5d666d,D=0x4c545b,L=0x6b747a,WD=0x5b574e,K=0x1d1f20;const hull=[[-88,3],[-80,9],[-55,13],[0,14.5],[45,13.5],[70,9],[88,1.2]];
 for(let i=0;i<hull.length-1;i++){const a=hull[i],c=hull[i+1],len=c[0]-a[0],sh=(a[0]+c[0])/2>40?1.6:0;b.loft([[[-a[1],-2,a[0]],[a[1],-2,a[0]],[a[1]+0.6,8+(a[0]>40?1.8:0),a[0]],[-a[1]-0.6,8+(a[0]>40?1.8:0),a[0]]],[[-c[1],-2,c[0]],[c[1],-2,c[0]],[c[1]+0.6,8+(c[0]>40?1.8:0),c[0]],[-c[1]-0.6,8+(c[0]>40?1.8:0),c[0]]]],H,true)}
 b.box(27,0.5,118,WD,0,8.2,-14);b.box(29.6,1.2,120,D,0,0.6,-6);
 const tur=(z,y,s)=>{b.cyl(6.6,y-7,16,D,0,(y+8)/2-0.5,z);b.box(11.5,3.4,12.5,L,0,y+1.7,z-1*s);b.box(10.5,0.4,10,D,0,y+3.6,z-1*s);for(const x of[-3,0,3]){b.cyl(0.62,15,10,D,x,y+3.2,z+s*12,s*(PI/2-0.17),0,0,0.42)}};
 tur(52,9.4,1);tur(37,13.6,1);tur(-44,13.4,-1);tur(-60,9,-1);
 b.box(20,4,46,H,0,10.4,-5);b.box(15,4,34,L,0,14.4,-3);b.box(11,6,14,H,0,19.4,16);b.box(9,3,9,L,0,24,17);b.box(9.2,0.9,9.2,K,0,24.5,17);b.box(6.5,9,6.5,H,0,30,15);b.box(8,2.2,8,L,0,35.6,15);b.cyl(1.7,4,12,D,0,38.6,15);b.box(9,0.8,1.6,D,0,40.8,15);
 b.cyl(4.4,17,16,H,0,24,-2,0.06,0,0,3.8);b.cyl(4.0,1.2,16,K,0,32.7,-2.5,0.06);b.box(8,5,10,H,0,18.5,-20);b.box(5.5,8,5.5,L,0,25,-21);b.box(8,1.6,7,D,0,30,-21);b.cyl(1.4,3.4,12,D,0,32.4,-21);
 for(const [z,h] of[[8,16],[-25,13]]){b.cyl(0.45,h,8,D,0,40+(z<0?-4:0)+h/2,z);b.box(9,0.3,0.3,D,0,43+(z<0?-3:0),z);b.box(6,0.25,0.25,D,0,47+(z<0?-3:0),z)}
 b.box(3.4,2.6,0.3,L,0,46,9.4,0.2,0,0);for(const s of[-1,1]){for(let i=0;i<4;i++){const z=14-i*11;b.box(4.2,3,5,L,s*11.6,11.4,z);b.cyl(0.2,5,8,D,s*15.2,12.4,z+0.7,0,0,s*(PI/2-0.25));b.cyl(0.2,5,8,D,s*15.2,12.4,z-0.7,0,0,s*(PI/2-0.25))}for(let i=0;i<6;i++){b.cyl(1.8,1.1,10,D,s*(8.6-(i%2)),16.8,18-i*9);for(const q of[-0.4,0.4])b.cyl(0.09,3,6,K,s*(9.6-(i%2)),18.2,18-i*9+q,0,0,s*(PI/2-0.6))}b.box(2.2,1.5,8,0x7a7d78,s*9.5,13.5,-24);b.box(0.12,1,150,L,s*13.4,9,-6)}
 for(let i=0;i<4;i++)b.box(1,0.9,0.5,D,0,9,-78+i*2);b.cyl(0.12,7,6,D,0,12,-85);b.box(0.1,1.9,3.2,0x9a4a46,0,14.4,-87);b.cyl(0.12,8,6,D,0,14,84);
 return b}
function cruiser(){const b=new A.GB(),H=0x5f686f,D=0x4e565d,L=0x6d767c,K=0x1d1f20;const h=[[-62,2],[-50,6.5],[0,7.6],[38,6.2],[62,0.8]];for(let i=0;i<4;i++){const a=h[i],c=h[i+1],y=q=>6.4+(q[0]>20?1.5:0);b.loft([[[-a[1],-2,a[0]],[a[1],-2,a[0]],[a[1]+0.4,y(a),a[0]],[-a[1]-0.4,y(a),a[0]]],[[-c[1],-2,c[0]],[c[1],-2,c[0]],[c[1]+0.4,y(c),c[0]],[-c[1]-0.4,y(c),c[0]]]],H,true)}
 for(const [z,y,s] of[[36,7.6,1],[26,10,1],[-40,7.2,-1]]){b.box(6.4,2.4,7,L,0,y+1.2,z);for(const x of[-1.6,0,1.6])b.cyl(0.3,8,8,D,x,y+2.2,z+s*7,s*(PI/2-0.2),0,0,0.2)}
 b.box(10,3.6,50,H,0,8.2,-6);b.box(7,6,9,L,0,13,15);b.box(7.2,0.7,9.2,K,0,14.6,15);b.box(4,7,4,H,0,19,13);b.cyl(1,2.6,10,D,0,24,13);for(const z of[0,-13]){b.cyl(2.3,10,14,H,0,14.6,z,0.08,0,0,2);b.cyl(2.1,0.8,14,K,0,19.8,z-0.4,0.08)}b.box(5,4,6,L,0,12,-25);b.cyl(0.3,14,8,D,0,27,10);b.cyl(0.3,12,8,D,0,20,-20);b.box(5,0.25,0.25,D,0,29,10);
 for(const s of[-1,1])for(let i=0;i<5;i++){b.box(1.8,1.6,2.4,L,s*5.6,10.6,12-i*8.5);b.cyl(0.1,3,6,D,s*7.2,11.2,12-i*8.5,0,0,s*(PI/2-0.4))}b.box(0.1,1.5,2.4,0x9a4a46,0,12.4,-60);b.cyl(0.1,6,6,D,0,10,-59);return b}
function lst(){const b=new A.GB(),H=0x636c70,D=0x4c5559,L=0x737b7e,K=0x1d1f20;const h=[[-50,5.5],[-44,7.6],[34,7.6],[46,4.6],[50,1.4]];for(let i=0;i<4;i++){const a=h[i],c=h[i+1];b.loft([[[-a[1],-1,a[0]],[a[1],-1,a[0]],[a[1],7,a[0]],[-a[1],7,a[0]]],[[-c[1],-1,c[0]],[c[1],-1,c[0]],[c[1],7.6,c[0]],[-c[1],7.6,c[0]]]],H,true)}
 b.box(14,0.3,70,D,0,7.2,2);b.box(12,3.4,16,L,0,8.8,-36);b.box(9,3,10,H,0,12,-36);b.box(6,2.4,5,L,0,14.8,-34);b.box(6.1,0.6,5.1,K,0,15.2,-34);b.cyl(0.18,9,8,D,0,19.6,-37);b.cyl(1.1,3,10,D,0,14.6,-41);for(let i=0;i<7;i++)b.box(2.4,2.2,5,i%2?0x55573c:0x5d5f45,(i%2?1:-1)*3,8.4,22-i*7);for(const s of[-1,1]){for(const z of[40,30,-44]){b.cyl(1.2,1,10,D,s*4.6,8,z);b.cyl(0.08,2.6,6,K,s*4.6,9.4,z+1,PI/2-0.6)}b.box(0.6,2.6,9,L,s*8,8,-14)}return b}
let ships=[],smoke=[],fire=[],shots=[],imS=null,imF=null,imT=null,flag=null,waves=[],mats=null;
const M4=new T.Matrix4(),QT=new T.Quaternion(),V3=T.Vector3,_a=new V3(),_b=new V3(),_c=new T.Color(),UP=new V3(0,0,1);
function puff(x,y,z,vx,vy,vz,life,s0,s1,col){if(smoke.length<S.cap)smoke.push({x,y,z,vx,vy,vz,t:0,life,s0,s1,col,sp:Math.random()*6})}
function flash(x,y,z,s,l){if(fire.length<40)fire.push({x,y,z,s,t:0,life:l||0.16})}
function plume(x,z,h){const n=h>20?16:9;for(let i=0;i<n;i++){const k=i/n,v=Math.sqrt(2*13*h)*(0.35+0.65*k);if(smoke.length<S.cap)smoke.push({x:x+R(-1,1)*h*0.05,y:0.3,z:z+R(-1,1)*h*0.05,vx:R(-1,1)*h*0.05*(1.3-k),vy:v,vz:R(-1,1)*h*0.05*(1.3-k),t:0,life:v/13*1.75,s0:h*0.03,s1:h*(0.13-0.05*k),col:0xe9efef,sp:Math.random()*6,g:13})}}
// soft, ragged clouds: one draw call each for smoke and for fire
function cloud(n,add){const g=new T.BufferGeometry();for(const [k,w] of[['position',3],['tint',4],['size',1]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*w),w));g.setDrawRange(0,0);
 return new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{px:{value:600},fogC:{value:new T.Color()},ff:{value:2000}},
  vertexShader:'attribute vec4 tint;attribute float size;uniform float px,ff;varying vec4 vT;varying float vF;varying vec2 vS;void main(){vec4 m=viewMatrix*vec4(position,1.0);vT=tint;vF='+(add?'0.0':'smoothstep(ff*0.3,ff*1.6,-m.z)*0.7')+';vS=fract(vec2(size*7.31,size*3.17)+tint.a*0.0);gl_Position=projectionMatrix*m;gl_PointSize=min(900.0,size*px/max(0.1,-m.z));}',
  fragmentShader:'uniform vec3 fogC;varying vec4 vT;varying float vF;varying vec2 vS;float h(vec2 p){p=fract(p*vec2(0.1031,0.1137));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=gl_PointCoord*2.0-1.0;float w=n(gl_PointCoord*3.0+7.0)*0.6+n(gl_PointCoord*7.0+3.0)*0.4;float a=smoothstep(1.0,0.15,length(q)+(w-0.5)*0.9)*vT.a;if(a<0.01)discard;'+(add?'gl_FragColor=vec4(mix(vT.rgb,vec3(1.0,0.95,0.8),a*a),1.0)*a;':'vec3 c=vT.rgb*(0.72+0.5*w-q.y*0.16);gl_FragColor=vec4(mix(c,fogC,vF),a);')+'}'}))}
function dot(m,n,x,y,z,c,a,s){const g=m.geometry.attributes,p=g.position.array,t=g.tint.array;p[n*3]=x;p[n*3+1]=y;p[n*3+2]=z;t[n*4]=c.r;t[n*4+1]=c.g;t[n*4+2]=c.b;t[n*4+3]=a;g.size.array[n]=s}
function sent(m,n){const g=m.geometry;g.setDrawRange(0,n);for(const k of['position','tint','size'])g.attributes[k].needsUpdate=true}
const S={cap:150,time:0};
// a far bang is heard late and from its own side, close enough to carry
function heard(x,y,z,f){const c=A.camPos;if(!c||!window.SFX)return;const d=hyp(x-c.x,z-c.z),k=Math.min(1,190/Math.max(1,d));S.q.push({t:(d-Math.min(d,190))/343,p:{x:c.x+(x-c.x)*k,y:c.y+(y-c.y)*k,z:c.z+(z-c.z)*k},f})}
A.iwoInit=function(scene,cam,quality){rides=[];CR.length=0;G=null;ships=[];smoke=[];fire=[];shots=[];waves=[];flag=null;S.q=[];S.done=false;S.time=0;S.cap=130;if(A.HEADLESS)return;A.fxAsh();
 cam.far=Math.max(cam.far,2100);cam.updateProjectionMatrix();const mt=A.mat(0xffffff,{vc:1});
 // ships: painted through the haze a little, so they stay readable at their range
 const sm=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false}),add=(g,x,z,yaw,k,kind)=>{const m=new T.Mesh(g,sm);m.position.set(x,-0.4,z);m.rotation.y=yaw;m.scale.setScalar(k);scene.add(m);ships.push({m,x,z,yaw,k,kind,t:R(2,12),ph:R(0,6)})};
 const fc=scene.fog?scene.fog.color:new T.Color(0xb9c8d2),tone=(b,k)=>{const g=b.mesh().geometry,c=g.attributes.color.array;for(let i=0;i<c.length;i+=3){c[i]+=(fc.r-c[i])*k;c[i+1]+=(fc.g-c[i+1])*k;c[i+2]+=(fc.b-c[i+2])*k}return g};
 const bb=tone(battleship(),0.2),ca=tone(cruiser(),0.24),ls=tone(lst(),0.16);
 add(bb,-330,1010,PI/2-0.12,1,'bb');add(bb,190,1130,-PI/2+0.08,1,'bb');add(ca,-90,900,PI/2+0.1,1,'ca');add(ca,520,980,-PI/2-0.1,1,'ca');add(ca,-700,860,PI/2-0.3,1,'ca');
 for(const [x,z,y] of[[330,760,PI+0.1],[430,820,PI-0.1],[250,830,PI]])add(ls,x,z,y,1,'ls');
 S.shipMat=sm;
 // gun barrels, kept apart from the casemates so they turn and recoil
 {const b=new A.GB();b.cyl(0.42,8.4,14,0x34362f,0,0,3.2,PI/2,0,0,0.26);b.cyl(0.62,2.8,14,0x3b3d35,0,0,0.6,PI/2,0,0,0.5);b.box(2.8,2.4,0.28,0x43463b,0,0.1,-0.2);const g=b.mesh().geometry;for(const q of guns){q.m=new T.Mesh(g,mt);q.m.rotation.order='YXZ';scene.add(q.m);if(A.propAdd)A.propAdd(q.m)}}
 imS=cloud(S.cap,false);imF=cloud(40,true);
 imT=new T.InstancedMesh(new T.OctahedronGeometry(1,0).scale(.48,.48,8.5),new T.MeshBasicMaterial({color:0xff7a22,fog:false}),24);
 imT.count=0;for(const m of[imS,imF,imT]){m.frustumCulled=false;scene.add(m)}
 // more craft going in and coming back, on the outer beaches
 for(let i=0;i<9;i++){const lcm=i%3===2,c=makeCraft(lcm,!lcm);waves.push({c,x:[-160,-135,150,205,260,310,360,-110,120][i],t:-i*7,dly:R(0,6)})}
 // first landing: you, and the tanks of your side that start with you
 if(A.playerTeam==='US'&&!A.resumeLay){}
 let k=1;if(!guest())for(const t of A.tanks)if(t.team==='US'&&!t.v.apc){if(t===A.player)board(t,172,0);else board(t,172+k*13,LANE[k++%5]||34)}
 if(A.player&&A.player.foot&&A.player.team==='US'){for(const r of rides)if(r.x===A.M.hq.US[0]){r.x+=102;r.z1=ZEND(r.x)}board(A.player,150,0)}};
{const f=A.respawn;A.respawn=function(t){const n=f.apply(this,arguments);if(on()&&n.team==='US'&&!n.v.apc){if(!n.isPlayer){const L=[...LANE,102,-102,136,-136].find(l=>l&&!rides.some(r=>r.st<3&&Math.abs(r.x-A.M.hq.US[0]-l)<9)); // friendly crews always come ashore in their own landing craft
  if(L!==undefined)board(n,62,L)}else if(!A.M.points.some(p=>p.owner==='US'))board(n,62,0)}return n}}
A.iwoSkipRide=function(){for(const r of rides)if(r.st<2){r.p.ride=null;r.st=3;r.ot=0}A.iwoRide=null};
function aim(g,s){const dx=s.x-g.x,dz=s.z-g.z;let a=Math.atan2(dx,dz)-g.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));return a}
function land(x,y,z,s){const c=A.camPos,d=c?hyp(x-c.x,z-c.z):200;heard(x,y,z,p=>SFX.shellHit(p,s,'art',d))}
function impact(q){const [x,y,z]=[q.b.x,q.b.y,q.b.z];if(q.water){plume(x,z,q.big?R(30,48):R(16,26));land(x,y,z,.5);return}if(q.big&&A.dig&&!(A.NET&&A.NET.mode))A.dig(x,z,3.4);
 flash(x,y+2,z,q.big?9:6,0.2);for(let i=0;i<(q.big?6:4);i++)puff(x+R(-4,4),y+R(1,4),z+R(-4,4),R(-1.5,1.5),R(3,9),R(-1.5,1.5),R(7,13),R(3,6),R(14,24),i<2?0x4a4038:0x6d6458);
 land(x,y,z,q.big?.9:.6);const c=A.camPos;if(c&&hyp(x-c.x,z-c.z)<120)A.shake=Math.max(A.shake||0,0.7);if(q.ship)for(let i=0;i<3;i++)puff(x,y,z,R(-1,1),R(3,6),R(-1,1),9,3,14,0x2a2826)}
function shell(a,b,T0,big,water,ship){if(shots.length<24)shots.push({a:a.clone(),b:b.clone(),t:0,T:T0,h:a.distanceTo(b)*0.11,big,water,ship})}
function raiseFlag(){const b=new A.GB();b.cyl(0.09,9,8,0x8a8880,0,4.5,0);const w=5,h=2.7;for(let i=0;i<13;i++)b.box(w,h/13,0.05,i%2?0xe6e2d8:0xa3262e,w/2+0.1,8.8-h/13*(i+0.5),0);b.box(w*0.42,h*7/13,0.08,0x26315c,w*0.21+0.1,8.8-h*3.5/13,0);for(let r=0;r<6;r++)for(let c=0;c<8;c++)b.box(0.1,0.1,0.1,0xe6e2d8,0.3+c*0.24,8.65-r*0.225,0);const m=b.mesh(),x=SU.x+27,z=SU.z-30;m.position.set(x,A.H(x,z)-9,z);m.scale.setScalar(1.7);A.scene.add(m);flag={m,y:A.H(x,z)-0.3}}
let wx='';
A.iwoStep=function(dt){if(!on()||A.HEADLESS||!sea)return;const c=A.camPos||{x:0,y:0,z:300},fg=A.scene.fog,u=sea.material.uniforms;S.time+=dt;A._camF=A._cam?0.5/Math.tan(A._cam.fov*PI/360):0.7;u.t.value=S.time;if(fg){u.fogC.value.copy(fg.color);u.fn.value=fg.near;u.ff.value=fg.far*1.25}const w=A.weather&&A.weather.name||'';u.sun.value=/dusk|night/.test(w)?0.72:1;
 if(guest()&&A.NET.up)for(const t of A.tanks){if(t.team!=='US'||t.v.apc||!t.alive)continue;if(t.iwT==null)t.iwT=S.time;if(t.iwR||S.time-t.iwT>1.5)continue; // new tanks out at sea come in by craft here too
  const d=t.pos.z-ZEND(t.pos.x);if(d>16){t.iwR=true;const r=board(t,d+deckZ({}),0,t.pos.x);if(r&&t!==A.player){r.see=true;t.ride=null}}}
 for(const r of rides)if(r.st<4)carry(r,dt);if(rides.length>12)rides=rides.filter(r=>r.st<4);
 // the other boats
 for(const v of waves){v.t+=dt;const z1=ZEND(v.x)+1,T1=34,far=300;let z,yaw=PI,wv=1,ramp=0.1;const t=v.t;if(t<0){v.c.g.visible=false;continue}v.c.g.visible=true;if(t<T1){z=z1+far*(1-t/T1)}else if(t<T1+10+v.dly){z=z1;wv=0;ramp=0.1+cl((t-T1)/1.1,0,1)*1.4;if(v.c.men)v.c.men.visible=t<T1+2.2}else{const b=t-T1-10-v.dly;z=z1+b*b*0.35;if(b>26){v.t=-R(1,9);v.c.men&&(v.c.men.visible=true);continue}ramp=Math.max(0.1,1.5-b)}
  v.c.r.rotation.x=ramp;placeCraft(v.c,v.x,z,yaw,wv,!wv);if(wv&&t<T1&&hyp(v.x-c.x,z-c.z)<150&&Math.random()<dt*14)A.fx('splash',v.x+R(-1.6,1.6),0.4,z-v.c.L/2,R(-2,2),R(1,3),R(-1,1),0.6,0.22,0.5,8)}
 // the mountain against the fleet
 let up=0;for(const g of guns){if(!g.o.alive){if(!g.dead){g.dead=true;g.m.rotation.x=0.5;g.m.position.y-=0.8;for(let i=0;i<8;i++)puff(g.x+R(-3,3),g.y+R(0,3),g.z+R(-3,3),R(-1,1),R(2,6),R(-1,1),R(8,13),2,12,0x2a2724);if(A.flash&&A.playerTeam==='US')A.flash('Suribachi gun silenced: '+guns.filter(q=>!q.o.alive).length+' of '+guns.length,'good')}if(Math.random()<dt*1.4)puff(g.x+R(-2,2),g.y+1,g.z+R(-2,2),R(-.5,.5),R(2,4),R(-.5,.5),7,1.6,8,0x2a2724);continue}up++;
  if(!g.s||g.nt){let b=null,bd=9;for(const s of ships){if(s.kind==='ls')continue;const a=Math.abs(aim(g,s))+Math.random()*0.5;if(a<bd){bd=a;b=s}}g.s=b;g.nt=false}
  const want=cl(aim(g,g.s),-0.95,0.95);g.tur+=cl(want-g.tur,-0.25*dt,0.25*dt);g.rec=Math.max(0,g.rec-dt*1.1);const yw=g.yaw+g.tur,fx=Math.sin(yw),fz=Math.cos(yw),ox=Math.sin(g.yaw)*2.6,oz=Math.cos(g.yaw)*2.6;g.m.rotation.set(-0.1,yw,0);g.m.position.set(g.x+ox-fx*g.rec*1.3,g.y,g.z+oz-fz*g.rec*1.3);
  if((g.t-=dt)<=0){g.t=R(7,12);g.rec=1;g.nt=Math.random()<0.4;const mz=_a.set(g.x+ox+fx*7.6,g.y+0.9,g.z+oz+fz*7.6);flash(mz.x,mz.y,mz.z,5.5,0.18);flash(mz.x+fx*4,mz.y,mz.z+fz*4,3.4,0.14);for(let i=0;i<6;i++)puff(mz.x+fx*i*1.4,mz.y+R(-.4,.6),mz.z+fz*i*1.4,fx*R(3,9)+R(-1,1),R(0.6,2),fz*R(3,9)+R(-1,1),R(3.5,6),1.3,R(5,8),0x9a948a);
   const s=g.s,hit=Math.random()<0.16,al=R(-90,90),sx=Math.sin(s.yaw),cz=Math.cos(s.yaw);if(hit)_b.set(s.x+sx*al*0.5,12,s.z+cz*al*0.5);else _b.set(s.x+sx*al+R(-30,30),0,s.z+cz*al-R(12,90));shell(mz,_b,mz.distanceTo(_b)/250,true,!hit,hit);const p=mz.clone();heard(p.x,p.y,p.z,q=>SFX.cannon(q,150,700,false))}}
 if(guns.length&&!up&&!S.done){S.done=true;S.flagT=6}if(S.flagT>0&&(S.flagT-=dt)<=0){raiseFlag();if(A.flash)A.flash('The flag is up on Suribachi!','good')}
 if(flag){flag.m.position.y+=(flag.y-flag.m.position.y)*Math.min(1,dt*0.6);flag.m.rotation.y=2.4+Math.sin(S.time*1.1)*0.08}
 for(const s of ships){s.m.position.y=-0.4+Math.sin(S.time*0.5+s.ph)*0.25;s.m.rotation.z=Math.sin(S.time*0.4+s.ph)*0.008;if(s.kind==='ls')continue;if((s.t-=dt)<=0){s.t=R(8,15);const n=s.kind==='bb'?3:2,big=s.kind==='bb',sx=Math.sin(s.yaw),cz=Math.cos(s.yaw);for(let i=0;i<n;i++){const al=(big?[52,37,-50]:[36,-40])[i],x=s.x+sx*al,z=s.z+cz*al-(big?22:12),y=big?15:10;flash(x,y,z,big?13:8,0.22);for(let j=0;j<3;j++)puff(x+R(-3,3),y+R(-1,3),z-R(0,9),R(-1,1),R(.6,2),-R(4,10),R(6,9),big?5:3,big?20:12,0xa39a8c);
    const live=guns.filter(g=>g.o.alive);let a=R(-0.4,1.9),r=R(60,240);const tx=SU.x+Math.cos(a)*r,tz=SU.z+Math.sin(a)*r;if(hyp(tx-c.x,tz-c.z)<70)continue;_a.set(x,y,z);_b.set(tx,A.H(tx,tz),tz);shell(_a,_b,_a.distanceTo(_b)/260,big,_b.y<0,false)}heard(s.x,10,s.z,q=>SFX.cannon(q,150,700,false))}}
 for(let i=S.q.length-1;i>=0;i--)if((S.q[i].t-=dt)<=0){const e=S.q.splice(i,1)[0];try{e.f(e.p)}catch(_){}}
 // draw: shells, flashes, smoke, water columns
 let n=0;for(let i=shots.length-1;i>=0;i--){const q=shots[i];q.t+=dt;if(!q.inc&&q.T-q.t<1.5){q.inc=1;if(window.SFX)SFX.shellIn(q.b,q.T-q.t)}const k=q.t/q.T;if(k>=1){shots.splice(i,1);impact(q);continue}const y=4*q.h*k*(1-k);_a.lerpVectors(q.a,q.b,k);_a.y+=y;_b.copy(q.b).sub(q.a);_b.y+=4*q.h*(1-2*k);_b.normalize();QT.setFromUnitVectors(UP,_b);const s=q.big?1.25:0.9;M4.compose(_a,QT,_c.isColor&&_v.set(s,s,1));imT.setMatrixAt(n++,M4)}imT.count=n;imT.instanceMatrix.needsUpdate=true;
 const px=A.renderer.domElement.height*A._camF;for(const m of[imS,imF])m.material.uniforms.px.value=px;if(fg){imS.material.uniforms.fogC.value.copy(fg.color);imS.material.uniforms.ff.value=fg.far}
 n=0;for(let i=fire.length-1;i>=0;i--){const q=fire[i];q.t+=dt;if(q.t>q.life){fire.splice(i,1);continue}const k=q.t/q.life;dot(imF,n++,q.x,q.y,q.z,_c.setRGB(1,0.62,0.22),1-k*k*0.6,q.s*(2.4+k*2))}sent(imF,n);
 n=0;for(let i=smoke.length-1;i>=0;i--){const q=smoke[i];q.t+=dt;const k=q.t/q.life;if(k>=1){smoke.splice(i,1);continue}if(q.g)q.vy-=q.g*dt;else{const dr=Math.exp(-dt*0.9);q.vx=q.vx*dr+0.9*dt;q.vz*=dr;q.vy=q.vy*dr+0.25*dt}q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
  if(n<S.cap)dot(imS,n++,q.x,q.y,q.z,_c.setHex(q.col),(q.g?0.85:0.72)*Math.min(1,k*9)*(1-k*k),2.7*(q.s0+(q.s1-q.s0)*Math.sqrt(k)))}sent(imS,n)};
const _v=new V3();
let tac=null; // the ground as a shaded map sheet, for the maps and the loading screen
A.iwoTac=function(c,s){if(!tac){const n=310;tac=document.createElement('canvas');tac.width=tac.height=n;const q=tac.getContext('2d'),im=q.createImageData(n,n),P=[],p0=pads,h0=holes;pads=[];holes=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(ground(-620+i*4,-620+j*4));pads=p0;holes=h0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const h=P[j*(n+1)+i],l=cl((h-P[j*(n+1)+i+1]+P[(j+1)*(n+1)+i]-h)*16,-46,46),o=(j*n+i)*4,ct=h>1&&Math.floor(h/8)!==Math.floor(P[j*(n+1)+i+1]/8)||h>1&&Math.floor(h/8)!==Math.floor(P[(j+1)*(n+1)+i]/8);let r=205,g=194,b=160;if(h<-0.05){r=133;g=160;b=166;if(h>-0.5){r=158;g=179;b=178}}else{const k=ss(9,17,h);r=172+k*32;g=164+k*28;b=146+k*12;r+=l;g+=l;b+=l;if(ct){r-=42;g-=48;b-=50}}im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}q.putImageData(im,0,0)}
 c.drawImage(tac,0,0,s,s)};
A.iwoGrass=(x,z)=>{const d=shore(x)-z;return d<205||hyp(x-SU.x,z-SU.z)<SU.R-20||hyp((x-15)*0.52,(z+58)*1.05)<108||Math.sin(x*0.017+2)*Math.cos(z*0.021)<-0.1};
A.iwoState=()=>({rides,guns,ships,waves,shots,CR});
A.iwoGuns=()=>guns;
A.fleet={craftGeo,menGeo,rampGeo,battleship,cruiser,lst,cloud,dot,sent}; // dday.js uses the same boats and ships
A.iwoEnd=function(){sea=null};
{const f=A.step;A.step=function(dt){f.call(this,dt);if(on()&&!A.ended)A.iwoStep(dt)}}
})(window.AH);
