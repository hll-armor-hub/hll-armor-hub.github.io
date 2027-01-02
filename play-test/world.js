// World: terrain, map features, buildings, walls, trees, bushes, effects, craters.
window.AH=window.AH||{};
(function(A){
const T=THREE;
A.HEADLESS=!!window.__HEADLESS;
A.rand=(a,b)=>a+Math.random()*(b-a);
A.clamp=(v,a,b)=>v<a?a:v>b?b:v;
let seed=1;A.srand=s=>{seed=s>>>0||1};A.sr=()=>{seed^=seed<<13;seed>>>=0;seed^=seed>>17;seed^=seed<<5;seed>>>=0;return seed/4294967296};
A.SIZE=1240;const HALF=620;A.HALF=HALF;
// ---------- PS1 look: vertex snapping + 15-bit ordered dither on Lambert materials ----------
A.snap={value:new T.Vector2(160,90)};A.retro={value:1};A.real={value:0};A.shadows=false;
// Retro (retro.js fills these in). psx: x texture strength, y texture warp. psNear: corners snap to whole blocks out to x metres, to half blocks out to y, beyond that to 1/z block, or thin far men would collapse to nothing. Tanks and men go fine six times sooner, so gun barrels and legs stay
A.psx={value:new T.Vector2(0,0)};A.psTex={value:null};A.psMan0={value:null};A.psLeaf={value:null};A.psCell={value:64};A.psStill={value:1};A.psSoft={value:0};A.psNear={value:new T.Vector3(0,0,1)};
const PSV='uniform float uStill;\nuniform vec3 uNear;\nvarying vec4 vAf;\nvarying vec3 vOb;\n',PSF='uniform vec2 uPs;\nuniform sampler2D uPage;\nvarying vec4 vAf;\nvarying vec3 vOb;\n';
// Textures: planar on the object itself, picked by which way a face looks and its colour. The warp is the real one (no division by depth), but never more than 0.6 m.
// Where a texel gets smaller than a pixel the next one, twice as big, takes over: the picture is as coarse far away and through a sight as it is close by
// The ground (gnd) neither bends nor wobbles, and walls only from a few metres off: right in front of your feet that made players seasick (Kevin, 12-28)
// leaves: the ragged card up close, its plain outline where a leaf gets smaller than a pixel
const LEAF='float lc=floor(vL.z+0.5);if(lc>-0.5){vec2 lu=clamp(vL.xy,0.02,0.98),lf=fwidth(vL.xy)*uCell;vec4 ls=texture2D(uLeaf,(vec2(mod(lc,4.0),floor(lc/4.0))+lu)/vec2(4.0,2.0));float lk=uRetro>0.5?smoothstep(2.0,5.0,min(lf.x,lf.y)):smoothstep(0.9,2.2,min(lf.x,lf.y));float lv=mix(ls.a,ls.b,lk);if(uSoft>0.5){lk=smoothstep(1.0,2.6,min(lf.x,lf.y));vec4 la=vec4(0.0);vec2 ax=dFdx(vL.xy)*0.3,ay=dFdy(vL.xy)*0.3,lp=vec2(mod(lc,4.0),floor(lc/4.0));lv=0.0;for(int i=0;i<4;i++){vec4 l4=texture2D(uLeaf,(lp+clamp(vL.xy+(i<2?ax:-ax)*(i==1||i==2?0.5:1.0)+(i==1||i==3?ay:-ay)*(i==0||i==3?0.5:1.0),0.02,0.98))/vec2(4.0,2.0));float on=step(0.5,mix(l4.a,l4.b,lk));lv+=on*0.25;la+=vec4(l4.r,l4.g*step(0.5,l4.a),1.0,0.0)*max(on,0.001);}ls.r=la.r/la.b;ls.g=la.g/la.b;ls.a=1.0;if(lv<0.1)discard;lfA=lv;}else if(lv<0.5)discard;diffuseColor.rgb=mix(diffuseColor.rgb*(0.45+1.15*mix(ls.r,0.42+0.2*vL.y,lk)),vec3(0.80,0.84,0.87),mix(ls.g*step(0.5,ls.a),0.3*step(2.5,lc)*step(lc,3.5),lk));}\n';
const PSTEX=k=>k==='leaf'?'':`if(${k==='man'?'(uPs.x>0.0||uReal>0.5&&gl_FragCoord.w>0.0085)':'uPs.x>0.0'}){vec3 fn=cross(dFdx(vOb),dFdy(vOb));fn/=max(length(fn),1e-9);${k===''?'if(dot(vNn,vNn)>0.5)fn=normalize(vNn);':''}vec3 an=abs(fn);${k===''?'an.z*=1.002;':''}vec3 wd=vAf.xyz/max(vAf.w,1e-4)-vOb;wd*=uPs.y*min(1.0,${k==='man'||k==='hand'?'0.02':k==='tank'?'0.12':'0.6'}/max(length(wd),1e-4));${k===''||k==='steel'?'wd*=smoothstep(3.0,14.0,1.0/gl_FragCoord.w);':k==='gnd'?'wd*=0.0;':''}vec3 pp=vOb+wd;
${k==='man'?` bool sd=an.x>max(an.y,an.z);vec2 tc=sd?vec2(pp.z,pp.y):vec2(pp.x,pp.y);float pg=sd?2.0:fn.z>=0.0?0.0:1.0;vec2 fw=fwidth(vOb.xy+vOb.zz)*64.0;fw*=uMz;float sh=uReal>0.5?1.0-smoothstep(1.2,3.2,max(fw.x,fw.y)):1.0-smoothstep(3.0,8.0,max(fw.x,fw.y));
 if(sh>0.0){vec2 qt=vec2(clamp(tc.x+0.5,0.01,0.98),clamp(tc.y,0.01,1.98))*64.0*uMz;if(uReal<0.5)qt=floor(qt)+0.5;vec2 q=(qt+vec2(pg*64.0*uMz,0.0))/(vec2(256.0,128.0)*uMz);gl_FragColor.rgb*=1.0+(texture2D(uPage,q).r*2.0-1.0)*max(uPs.x*0.95,uReal*0.75)*sh;}}
`:` vec3 dc=diffuseColor.rgb;bool gr=dc.g>dc.r*1.03&&dc.g>dc.b*1.08;vec2 tc=an.y>0.6?pp.xz:an.x>an.z?vec2(pp.z,-pp.y):vec2(pp.x,-pp.y);float tl,sc,am=1.0;
${k==='tank'||k==='steel'?' tl=4.0;sc=0.42;am=0.8;':k==='hand'?' tl=dc.r>dc.b*1.25?5.0:4.0;sc=2.2;am=0.6;':`#ifdef USE_INSTANCING
 tl=gr?2.0:5.0;sc=gr?0.4:0.8;am=gr?1.0:0.7;
#else
 tl=an.y>${k==='gnd'?'0.7':'0.86'}?0.0:gr?2.0:an.y>0.3?3.0:1.0;sc=tl<0.5?0.2:0.3;am=tl<0.5?0.4:0.85;
#endif`}
 vec2 fw=fwidth(tc)*sc*64.0;float ft=sqrt(max(fw.x,1e-6)*max(fw.y,1e-6)),lv=clamp(log2(max(mix(max(fw.x,fw.y),ft,0.6),1e-6)),0.0,9.0),l0=floor(lv),sh=1.0;{vec2 pg=vec2(mod(tl,4.0),floor(tl/4.0)),s0=tc*sc*exp2(-l0);float g0=texture2D(uPage,(floor(fract(s0)*64.0)+0.5+64.0*pg)/vec2(256.0,128.0)).r,g1=texture2D(uPage,(floor(fract(s0*0.5)*64.0)+0.5+64.0*pg)/vec2(256.0,128.0)).r;
  gl_FragColor.rgb*=1.0+(mix(g0,g1,lv-l0)*2.0-1.0)*uPs.x*am*mix(1.0,0.5,smoothstep(0.0,4.0,lv));
${k==='tank'?'  gl_FragColor.rgb*=mix(1.0,mix(0.6,1.06,smoothstep(0.0,1.5,vOb.y)),0.8*sh*uPs.x);':''}}}
`}`;
A.psHand=sh=>{sh.uniforms.uPs=A.psx;sh.uniforms.uPage=A.psTex;sh.vertexShader='varying vec4 vAf;\nvarying vec3 vOb;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vOb=position;vAf=vec4(vOb,1.0)*gl_Position.w;');sh.fragmentShader=PSF+sh.fragmentShader.replace('#include <fog_fragment>',PSTEX('hand')+'#include <fog_fragment>')};
// tanks keep their own colours in rain, snow and fog: only a trace of haze, a little more far beyond the fog line
const HAZE='#ifdef USE_FOG\n float hz=smoothstep(fogNear,fogFar,vFogDepth)*0.18+smoothstep(fogFar,fogFar*2.5,vFogDepth)*0.27;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,hz);\n#endif';
// a corner that snaps sideways slides along its own wall, not off it. Otherwise wall and window tilt differently and the window sinks into the wall and out again
const FLAT='\n#ifndef USE_INSTANCING\n if(abs(nd.x)<4.0&&abs(nd.y)<4.0){vec3 pn=normalMatrix*normal;vec2 nq=gl_Position.xy/gl_Position.w;float pd=dot(pn,vec3((nq.x+projectionMatrix[2][0])/projectionMatrix[0][0],(nq.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.0)),pt=abs(pd)>1e-5?dot(pn,mvPosition.xyz)/pd:0.0;if(pt>gl_Position.w*0.5&&pt<gl_Position.w*2.0)gl_Position=vec4(nq*pt,projectionMatrix[3][2]-projectionMatrix[2][2]*pt,pt);}\n#endif\n';
const mats={};A.allMats=()=>Object.values(mats);
A.mat=function(col,opt){opt=opt||{};const wg=A.winter&&col===0xffffff&&opt.vc&&opt.side&&!opt.basic&&!opt.clear;const key=col+'|'+(opt.basic?1:0)+'|'+(opt.vc?1:0)+'|'+(opt.add?1:0)+'|'+(opt.op||1)+'|'+(opt.side||0)+'|'+(opt.nosnap?1:0)+(opt.tank?'|t':'')+(opt.veh?'|v':'')+(opt.clear?'|c':'')+(opt.man?'|m':'')+(opt.steel?'|s':'')+(opt.leaf?'|l':'')+(opt.gnd?'|g':'')+(opt.road?'|r':'')+(wg?'|w':'')+(opt.water?'|a':'');
 if(mats[key])return mats[key];
 if(wg){const m=A.mat(0xe0d0ac,{vc:1,side:1,nosnap:opt.nosnap});m.emissive.setHex(0x2e2c28);mats[key]=m;return m}
 let m;
 if(opt.basic){m=new T.MeshBasicMaterial({color:col,vertexColors:!!opt.vc,fog:!opt.add});
  if(opt.add){m.blending=T.AdditiveBlending;m.transparent=true;m.depthWrite=false}
  if(opt.op&&opt.op<1){m.transparent=true;m.opacity=opt.op;m.depthWrite=false}}
 else m=new T.MeshLambertMaterial({color:col,vertexColors:!!opt.vc,flatShading:!opt.tank&&!opt.man&&!opt.leaf});
 if(opt.side)m.side=T.DoubleSide;if(opt.leaf)m.alphaToCoverage=true;
 if(!opt.nosnap)m.onBeforeCompile=sh=>{sh.uniforms.uSnap=A.snap;
  sh.uniforms.uRetro=A.retro;sh.uniforms.uReal=A.real;sh.uniforms.uPs=A.psx;sh.uniforms.uPage=opt.man?A.psMan0:A.psTex;sh.uniforms.uNear=A.psNear;sh.uniforms.uStill=A.psStill;const nk=!opt.man&&!opt.tank&&!opt.steel&&!opt.leaf&&!opt.gnd&&!opt.basic;sh.vertexShader=PSV+(nk?'varying vec3 vNn;\n':'')+(opt.man?'attribute vec3 aT;\n':'')+'uniform vec2 uSnap;\nuniform float uRetro;\nvarying vec3 vWp;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n '+(nk?'vNn=normal;':'')+'{vec4 wq=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vWp=(modelMatrix*wq).xyz;'+(opt.man?'vOb=aT;':'vec3 os=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));\n#ifdef USE_INSTANCING\n os*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\n vOb=transformed*os;')+'vAf=vec4(vOb,1.0)*gl_Position.w;}\n if('+(opt.gnd||opt.road?'false':'uRetro>0.5')+'&&gl_Position.w>3.0&&uSnap.x>0.0&&uStill<0.5){float sw=gl_Position.w'+(opt.man||opt.tank?'*6.0':'')+';vec2 sn=uSnap*(sw<uNear.x?1.0:sw<uNear.y?2.0:uNear.z);vec2 nd=gl_Position.xy/gl_Position.w;if(abs(nd.x)<4.0&&abs(nd.y)<4.0)gl_Position.xy=floor(nd*sn+0.5)/sn*gl_Position.w;'+(opt.man||opt.tank||opt.leaf||opt.basic?'':FLAT)+'}');
  sh.fragmentShader=PSF+(nk?'varying vec3 vNn;\n':'')+(opt.man?'const float uMz='+(A.CLAY&&A.CLAY.on?'2.0':'1.0')+';\n':'')+'uniform float uRetro;\nuniform float uReal;\nvarying vec3 vWp;\nfloat h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+sh.fragmentShader.replace('#include <fog_fragment>',(opt.basic?'':PSTEX(opt.man?'man':opt.tank?'tank':opt.steel?'steel':opt.leaf?'leaf':opt.gnd?'gnd':''))+'if(uReal>0.5){vec3 p=mod(vWp,512.0);float n=vn(p*2.7)*0.5+(gl_FragCoord.w>0.016?vn(p*7.3):0.5)*0.3+vn(p*0.35)*0.6;float g=0.72+0.42*n;float wear=smoothstep(0.55,0.95,vn(p*1.1+7.0));gl_FragColor.rgb*=g;gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(0.78,0.72,0.62),wear*0.35);}\n'+(opt.tank||opt.clear?HAZE:'#include <fog_fragment>')+(opt.tank||opt.man||opt.steel?'\nif(uRetro>0.5)gl_FragColor.a=0.0;':opt.leaf?'\nif(uSoft>0.5)gl_FragColor.a=lfA;':''));};
 if(opt.clear)m.customProgramCacheKey=()=>'clear';if(opt.gnd)m.customProgramCacheKey=()=>'gnd';if(opt.road)m.customProgramCacheKey=()=>'road';if(opt.man){const b1=m.onBeforeCompile;m.onBeforeCompile=sh=>{b1(sh);sh.fragmentShader=sh.fragmentShader.replace('if(uReal>0.5){vec3 p','if(false){vec3 p')};m.customProgramCacheKey=()=>'man'}if(opt.steel)m.customProgramCacheKey=()=>'steel';if(opt.leaf){const b0=m.onBeforeCompile;m.onBeforeCompile=sh=>{b0(sh);sh.uniforms.uLeaf=A.psLeaf;sh.uniforms.uCell=A.psCell;sh.uniforms.uSoft=A.psSoft;sh.vertexShader='attribute vec3 aL;\nvarying vec3 vL;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vL=aL;');sh.fragmentShader='uniform sampler2D uLeaf;\nuniform float uSoft;\nfloat lfA=1.0;\nuniform float uCell;\nvarying vec3 vL;\n'+sh.fragmentShader.replace('#include <color_fragment>',LEAF+'#include <color_fragment>').replace('if(uReal>0.5){vec3 p','if(false){vec3 p')};m.customProgramCacheKey=()=>'leaf'}
 // tanks: patterns stick to the vehicle, and wear follows the shape. Rolled edges (tight curvature) lose paint, streaks run down the sides, dust settles on top
 if(opt.tank){const base=m.onBeforeCompile;m.onBeforeCompile=sh=>{base(sh);sh.vertexShader=sh.vertexShader.replace('varying vec3 vWp;','varying vec3 vWp;\nvarying vec3 vOp;\nvarying vec3 vOn;').replace('#include <project_vertex>','#include <project_vertex>\n vOp=position;vOn=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('varying vec3 vWp;','varying vec3 vWp;\nvarying vec3 vOp;\nvarying vec3 vOn;').replace('vec3 p=mod(vWp,512.0);','vec3 p=vOp+40.0;').replace('float g=0.72+0.42*n;','float g=0.86+0.3*n;')
   .replace('wear*0.35);}','wear*0.35);float px=length(fwidth(vOp));float cv=length(fwidth(vOn))/max(px,1e-5);float nr=1.0-smoothstep(0.02,0.07,px);float a=vn(p*9.0),b2=vn(p*31.0);\n float chip=smoothstep(12.0,20.0,cv)*smoothstep(0.38,0.58,a*0.6+b2*0.4)*nr;float spot=smoothstep(0.76,0.84,a*0.5+b2*0.5)*nr;\n float up=smoothstep(0.5,0.95,vOn.y);float st=smoothstep(0.55,0.85,vn(vec3(p.x*7.0,p.y*0.7,p.z*7.0)))*(1.0-abs(vOn.y));vec3 lum=vec3(dot(gl_FragColor.rgb,vec3(0.33)));\n gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(0.62,0.54,0.46),st*0.45);gl_FragColor.rgb=mix(gl_FragColor.rgb,lum*vec3(1.2,1.12,0.95),up*0.3*n);\n gl_FragColor.rgb=mix(gl_FragColor.rgb,lum*1.55+0.03,chip*0.7);gl_FragColor.rgb*=1.0-0.32*spot;}')};
  m.customProgramCacheKey=()=>'tank'}
 if(A.craft)A.craft(m,opt);mats[key]=m;return m};
// ---------- heightmap ----------
const GN=311,GS=A.SIZE/(GN-1);let HG=null,WG=null,MG=null,IG=null; // height, water, marsh, ice grids
A.toW=(mx,my)=>[mx-HALF,my-HALF];
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;let t=l?((px-ax)*dx+(pz-az)*dz)/l:0;t=t<0?0:t>1?1:t;const x=ax+t*dx-px,z=az+t*dz-pz;return Math.sqrt(x*x+z*z)}
function polyDist(px,pz,pts){let d=1e9;for(let i=0;i<pts.length-1;i++){const v=segDist(px,pz,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]);if(v<d)d=v}return d}
A.polyDist=polyDist;
function inPoly(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))c=!c}return c}
A.inPoly=inPoly;
// real ground heights: M.dem={n,s,v}, n x n points s metres apart round the map centre, in decimetres; smooth curve through 3 x 3 points
function demH(x,z,D){const o=(D.n-1)/2,a=A.clamp(x/D.s+o,1,D.n-2.001),b=A.clamp(z/D.s+o,1,D.n-2.001),i=Math.round(a),j=Math.round(b),u=a-i,w=b-j,X=[(.5-u)*(.5-u)/2,.75-u*u,(.5+u)*(.5+u)/2],Z=[(.5-w)*(.5-w)/2,.75-w*w,(.5+w)*(.5+w)/2];
 let h=0;for(let q=0;q<3;q++)for(let p=0;p<3;p++)h+=D.v[(j+q-1)*D.n+i+p-1]*X[p]*Z[q];return h/10}
function baseH(x,z,M){let h=M.dem?demH(x,z,M.dem):0;for(const b of M.bumps){const dx=x-b[0],dz=z-b[1];h+=b[3]*Math.exp(-(dx*dx+dz*dz)/(b[2]*b[2])*2)}
 h+=Math.sin(x*0.013)*Math.cos(z*0.011)*0.6+Math.sin(x*0.041+z*0.03)*0.25;return h}
A.H=function(x,z){ // world coords
 const gx=(x+HALF)/GS,gz=(z+HALF)/GS;let ix=Math.floor(gx),iz=Math.floor(gz);
 if(ix<0)ix=0;if(iz<0)iz=0;if(ix>GN-2)ix=GN-2;if(iz>GN-2)iz=GN-2;const fx=A.clamp(gx-ix,0,1),fz=A.clamp(gz-iz,0,1);
 const i=iz*GN+ix,b=HG[i+1],c=HG[i+GN]; // the same two triangles the ground is drawn with
 if(fx+fz<=1){const a=HG[i];return a+(b-a)*fx+(c-a)*fz}const e=HG[i+GN+1];return e+(c-e)*(1-fx)+(b-e)*(1-fz)};
function gridAt(G,x,z){const ix=Math.round((x+HALF)/GS),iz=Math.round((z+HALF)/GS);if(ix<0||iz<0||ix>=GN||iz>=GN)return 0;return G[iz*GN+ix]}
A.isWater=(x,z)=>gridAt(WG,x,z)===1;
A.wading=(x,z)=>A.isWater(x,z)&&!A.onBridge(x,z); // rivers and shallows can be driven and walked through
A.isMarsh=(x,z)=>gridAt(MG,x,z)===1;
A.isIce=(x,z)=>!!IG&&gridAt(IG,x,z)===1; // frozen brook: drivable, but nothing is built on it
const wetOrIce=(x,z)=>A.isWater(x,z)||A.isIce(x,z);
A.onBridge=(x,z)=>{for(const b of A.bridges){const dx=x-b[0],dz=z-b[1];if(dx*dx+dz*dz<12*12)return true}return false};
A.normalAt=(x,z)=>{const e=2;const n=new T.Vector3(A.H(x-e,z)-A.H(x+e,z),2*e,A.H(x,z-e)-A.H(x,z+e));return n.normalize()};
// ---------- static obstacles: oriented boxes in a spatial hash ----------
const CELL=24;let grid=new Map();A.solids=[];
function key(ix,iz){return ix*4096+iz}
A.addSolid=function(o){ // o:{x,y,z,hx,hy,hz,yaw,kind,hp,...}
 o.c=Math.cos(o.yaw||0);o.s=Math.sin(o.yaw||0);o.alive=true;o.r=Math.sqrt(o.hx*o.hx+o.hz*o.hz);A.solids.push(o);
 const x0=Math.floor((o.x-o.r+HALF)/CELL),x1=Math.floor((o.x+o.r+HALF)/CELL),z0=Math.floor((o.z-o.r+HALF)/CELL),z1=Math.floor((o.z+o.r+HALF)/CELL);
 for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const k=key(i,j);let a=grid.get(k);if(!a){a=[];grid.set(k,a)}a.push(o)}return o};
// a mesh wider than its box: put it into every square it reaches
A.reach=function(o,r){if(r<=(o.mr||o.r))return;o.mr=r;const f=v=>Math.floor((v+HALF)/CELL);for(let i=f(o.x-r);i<=f(o.x+r);i++)for(let j=f(o.z-r);j<=f(o.z+r);j++){const k=key(i,j);let a=grid.get(k);if(!a){a=[];grid.set(k,a)}if(a.indexOf(o)<0)a.push(o)}};
A.isTile=m=>{for(const t of tiles.values())if(t.mesh===m)return true;return false};
A.solidsNear=function(x,z,r,out){out.length=0;const x0=Math.floor((x-r+HALF)/CELL),x1=Math.floor((x+r+HALF)/CELL),z0=Math.floor((z-r+HALF)/CELL),z1=Math.floor((z+r+HALF)/CELL);
 A._stamp=(A._stamp||0)+1;const st=A._stamp;
 for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const a=grid.get(key(i,j));if(!a)continue;for(const o of a){if(o.alive&&o._st!==st){o._st=st;out.push(o)}}}return out};
// ray (p,d) vs oriented box; returns t entry or -1, writes local normal to nOut
A.rayBox=function(px,py,pz,dx,dy,dz,o,maxT,nOut){const t=rayWalls(px,py,pz,dx,dy,dz,o,maxT,nOut);if(!o.roof)return t;const r=rayRoof(px,py,pz,dx,dy,dz,o,maxT);
 if(r<0||(t>=0&&t<=r))return t;if(nOut)nOut.set(0,1,0);return r};
// the pitched roof: a wedge on top of the walls, half span a, half length b, rise h
function rayRoof(px,py,pz,dx,dy,dz,o,maxT){const R=o.roof,rx=px-o.x,rz=pz-o.z;let u=rx*o.c-rz*o.s,w=rx*o.s+rz*o.c,du=dx*o.c-dz*o.s,dw=dx*o.s+dz*o.c;if(R.x){let q=u;u=w;w=q;q=du;du=dw;dw=q}
 const y=py-o.y-o.hy,k=R.h/R.a,j=(R.hip||0)/R.h;let t0=-1e9,t1=1e9;
 for(const [d,v] of [[-y,-dy],[w+y*j-R.b,dw+dy*j],[-w+y*j-R.b,-dw+dy*j],[y+u*k-R.h,dy+du*k],[y-u*k-R.h,dy-du*k]]){if(Math.abs(v)<1e-9){if(d>0)return -1;continue}const t=-d/v;if(v<0){if(t>t0)t0=t}else if(t<t1)t1=t;if(t0>t1)return -1}
 return t0<0||t0>maxT?-1:t0}
function rayWalls(px,py,pz,dx,dy,dz,o,maxT,nOut){const rx=px-o.x,rz=pz-o.z,lx=rx*o.c-rz*o.s,lz=rx*o.s+rz*o.c,ly=py-o.y,ex=dx*o.c-dz*o.s,ez=dx*o.s+dz*o.c,T=o.tops;
 if(!T)return slab(lx,ly,lz,ex,dy,ez,-o.hx,o.hx,-o.hy+(o.gap||0),o.hy,o.hz,maxT,nOut);
 let b=-1;const n=T.length,w=o.hx*2/n;for(let i=0;i<n;i++){const t=slab(lx,ly,lz,ex,dy,ez,-o.hx+i*w,-o.hx+(i+1)*w,-o.hy,T[i],o.hz,b<0?maxT:b,nOut);if(t>=0)b=t}return b}
function slab(px,py,pz,dx,dy,dz,x0,x1,y0,y1,hz,maxT,nOut){let t0=-1e9,t1=1e9,ax=-1,sg=0,a,b,s;
 if(Math.abs(dx)<1e-9){if(px<x0||px>x1)return -1}else{a=(x0-px)/dx;b=(x1-px)/dx;s=-1;if(a>b){const t=a;a=b;b=t;s=1}if(a>t0){t0=a;ax=0;sg=s}if(b<t1)t1=b}
 if(Math.abs(dy)<1e-9){if(py<y0||py>y1)return -1}else{a=(y0-py)/dy;b=(y1-py)/dy;s=-1;if(a>b){const t=a;a=b;b=t;s=1}if(a>t0){t0=a;ax=1;sg=s}if(b<t1)t1=b}
 if(Math.abs(dz)<1e-9){if(pz<-hz||pz>hz)return -1}else{a=(-hz-pz)/dz;b=(hz-pz)/dz;s=-1;if(a>b){const t=a;a=b;b=t;s=1}if(a>t0){t0=a;ax=2;sg=s}if(b<t1)t1=b}
 if(t0>t1||t0<0||t0>maxT)return -1;
 if(nOut){nOut.set(0,0,0);if(ax===0)nOut.x=sg;else if(ax===1)nOut.y=sg;else nOut.z=sg}return t0}
// How far along a-b (metres) the first thing that stops a bullet stands: house, wall, fence, bunker, rubble, rock, wreck on the map. -1 = nothing.
// Bushes, hedges, trees and wire don't count. A shot that starts inside a solid gets out of it. Use this for every "can he see / hit him" question.
let _wq=0;
A.wallHit=function(ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.sqrt(dx*dx+dy*dy+dz*dz);if(L<1e-6)return -1;const ux=dx/L,uy=dy/L,uz=dz/L;_wq++;
 let i=Math.floor((ax+HALF)/CELL),j=Math.floor((az+HALF)/CELL);const i1=Math.floor((bx+HALF)/CELL),j1=Math.floor((bz+HALF)/CELL),si=ux>0?1:-1,sj=uz>0?1:-1;
 const tx=Math.abs(ux)>1e-9?CELL/Math.abs(ux):1e9,tz=Math.abs(uz)>1e-9?CELL/Math.abs(uz):1e9;
 let nx=Math.abs(ux)>1e-9?((i+(si>0?1:0))*CELL-HALF-ax)/ux:1e9,nz=Math.abs(uz)>1e-9?((j+(sj>0?1:0))*CELL-HALF-az)/uz:1e9,best=-1;
 for(let n=Math.abs(i1-i)+Math.abs(j1-j)+1;n>0;n--){const a=grid.get(key(i,j));
  if(a)for(let k=0;k<a.length;k++){const o=a[k];if(!o.alive||o._wq===_wq)continue;o._wq=_wq;const ex=o.x-ax,ez=o.z-az,cr=ex*uz-ez*ux,rr=(o.mr||o.r)+3;if(cr>rr||cr<-rr)continue;const t=A.rayBox(ax,ay,az,ux,uy,uz,o,best<0?L:best,null);if(t>=0)best=t}
  if(best>=0&&best<=Math.min(nx,nz))return best;
  if(nx<nz){nx+=tx;i+=si}else{nz+=tz;j+=sj}}
 return best};
// does a burst at hp reach a man at x,z whose feet are at y? Walls take it, whole or broken; dx,dz = the way the round flew, so a burst on a wall counts on the side it hit
A.blastOpen=function(hp,x,y,z,dx,dz){const l=Math.hypot(dx||0,dz||0),bx=hp.x-(l?dx/l*0.35:0),bz=hp.z-(l?dz/l*0.35:0),by=hp.y+0.5;if(Math.hypot(x-bx,z-bz)<0.6)return true;return A.wallHit(bx,by,bz,x,y+1.5,z)<0||A.wallHit(bx,by,bz,x,y+0.5,z)<0};
// circle (x,z,r) push-out from box in XZ; returns push vector or null
A.circleBox=function(x,z,r,y,o){
 if(y>o.y+o.hy||y+2<o.y-o.hy)return null;
 const rx=x-o.x,rz=z-o.z;const lx=rx*o.c-rz*o.s,lz=rx*o.s+rz*o.c;
 const cx=A.clamp(lx,-o.hx,o.hx),cz=A.clamp(lz,-o.hz,o.hz);let dx=lx-cx,dz=lz-cz;const d2=dx*dx+dz*dz;
 if(d2>r*r)return null;let d=Math.sqrt(d2);
 if(d<1e-4){ // centre inside: push along smallest axis
  const px=o.hx-Math.abs(lx),pz=o.hz-Math.abs(lz);if(px<pz){dx=Math.sign(lx)||1;dz=0;d=-px}else{dz=Math.sign(lz)||1;dx=0;d=-pz}}
 else{dx/=d;dz/=d}
 const pen=r-d;const wx=dx*o.c+dz*o.s,wz=-dx*o.s+dz*o.c;return [wx*pen,wz*pen]};
// ---------- people on foot: buildings stop them (they go round), low walls and rubble are climbed over ----------
const wT=[];const blocks=(o,g)=>o.y+o.hy-g>1.5;
A.walk=function(s,nx,nz){let hit=null;s.lift=0;for(let k=0;k<2;k++){A.solidsNear(nx,nz,1,wT);let h=null;const g=A.H(nx,nz);
  for(const o of wT){const q=A.circleBox(nx,nz,0.45,g,o);if(!q)continue;if(!blocks(o,g)){s.lift=Math.max(s.lift,o.y+o.hy-g);continue}nx+=q[0];nz+=q[1];h=o}if(!h)break;hit=h}
 s.x=nx;s.z=nz;return hit};
A.indoors=function(x,z,r){A.solidsNear(x,z,1,wT);const g=A.H(x,z);for(const o of wT)if(blocks(o,g)&&A.circleBox(x,z,r||0.5,g,o))return true;return false};
// the best corner to walk to when building o stands between s and goal g
A.detour=function(s,g,o){const grp=o.link&&o.link.alive?[o,o.link]:[o];let best=null,bd=1e9;const y=A.H(s.x,s.z)+0.8;s.trail=s.trail||[];
 for(const b of grp)for(const i of[-1,1])for(const j of[-1,1]){const lx=i*(b.hx+1),lz=j*(b.hz+1),x=b.x+lx*b.c+lz*b.s,z=b.z-lx*b.s+lz*b.c;
  if(s.trail.some(t=>Math.hypot(t[0]-x,t[1]-z)<0.8)||A.isWater(x,z)||A.indoors(x,z))continue;const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz)||0.01;
  let c=d+Math.hypot(g[0]-x,g[1]-z);for(const q of grp)if(A.rayBox(s.x,y,s.z,dx/d,0,dz/d,q,d,null)>=0)c+=60;if(c<bd){bd=c;best=[x,z]}}
 if(best){s.trail.push(best);if(s.trail.length>3)s.trail.shift()}return best};
// ---------- effects: pooled chunky particles ----------
const FX=[];let fxMesh={};
const FXTYPES={smoke:[0x9a9a92,{basic:1,op:0.45}],dark:[0x3b3a36,{basic:1,op:0.55}],fire:[0xff8a2a,{basic:1,add:1}],spark:[0xffe27a,{basic:1,add:1}],dirt:[0x5d4a33,{}],stone:[0x8d877a,{}],blood:[0x6b0f0a,{}],dust:[0xb0a68e,{basic:1,op:0.4}],flash:[0xfff0b0,{basic:1,add:1}],splash:[0xaebbb8,{basic:1,op:0.5}]};
// smoke and dust are the soft puffs of cookoff.js, not cubes: colour, how thick
const SOFT={smoke:[.66,.65,.61,.5],dark:[.13,.12,.11,.62],dust:[.70,.65,.55,.42]},DUST=SOFT.dust,ASH=[.36,.34,.31,.45];
A.fxCap=260;
A.initFX=function(scene){
 SOFT.dust=DUST;if(A.HEADLESS)return;const g=new T.BoxGeometry(1,1,1);
 for(const k in FXTYPES){const im=new T.InstancedMesh(g,A.mat(FXTYPES[k][0],FXTYPES[k][1]),A.fxCap);im.count=0;im.frustumCulled=false;scene.add(im);fxMesh[k]=im}};
A.fxAsh=()=>{SOFT.dust=ASH;if(fxMesh.dust){fxMesh.dust.material=A.mat(0x57524c,FXTYPES.dust[1]);fxMesh.dirt.material=A.mat(0x35312d,FXTYPES.dirt[1])}}; // black volcanic sand
A.fx=function(type,x,y,z,vx,vy,vz,life,size,grow,grav){const q=SOFT[type];if(q&&A.fireFx&&A.fireFx.puff(x,y,z,vx,vy,vz,life,size*1.5,(size+(grow||0)*life)*1.6,q[3],q[0],q[1],q[2]))return;
 if(FX.length>=A.fxCap)FX.shift();FX.push({type,x,y,z,vx,vy,vz,life,max:life,size,grow:grow||0,grav:grav||0})};
A._lastFX=()=>FX[FX.length-1];A.fxCount=()=>FX.length;
const _m=new T.Matrix4(),_q=new T.Quaternion(),_s=new T.Vector3(),_p=new T.Vector3(),_e=new T.Euler();
A.updateFX=function(dt){
 for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.life-=dt;if(f.life<=0){FX.splice(i,1);continue}
  f.vy-=f.grav*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.size+=f.grow*dt;
  if(f.grav){const h=A.H(f.x,f.z);if(f.y<h){f.y=h;f.vy*=-0.25;f.vx*=0.5;f.vz*=0.5}}else{f.vx*=1-dt*0.8;f.vz*=1-dt*0.8;f.vy*=1-dt*0.5}}
 if(A.HEADLESS)return;
 const counts={};for(const k in fxMesh)counts[k]=0;
 for(const f of FX){const im=fxMesh[f.type];const n=counts[f.type]++;const k=f.life/f.max;const s=f.size*(f.type==='smoke'||f.type==='dark'||f.type==='dust'?Math.min(1,k*3):k);
  _p.set(f.x,f.y,f.z);_e.set(f.x*0.3,f.z*0.7,0);_q.setFromEuler(_e);
  _s.set(s,s,s);
  if(f.dir)_q.copy(f.dir);_m.compose(_p,_q,_s);im.setMatrixAt(n,_m)}
 for(const k in fxMesh){fxMesh[k].count=counts[k];fxMesh[k].instanceMatrix.needsUpdate=true}};
A.burst=function(kind,x,y,z,size){size=size||1;
 if(kind==='pen'){for(let i=0;i<10;i++)A.fx('spark',x,y,z,A.rand(-8,8),A.rand(-2,8),A.rand(-8,8),0.35,0.25,0,9);A.fx('flash',x,y,z,0,0,0,0.12,2.2*size);
  for(let i=0;i<4;i++)A.fx('fire',x,y,z,A.rand(-1,1),A.rand(1,3),A.rand(-1,1),0.5,0.9,1.5);for(let i=0;i<3;i++)A.fx('dark',x,y+0.5,z,A.rand(-.5,.5),A.rand(1,2.5),A.rand(-.5,.5),2.5,0.8,0.9)}
 else if(kind==='spark'){for(let i=0;i<14;i++)A.fx('spark',x,y,z,A.rand(-12,12),A.rand(-3,10),A.rand(-12,12),0.3,0.18,0,12)}
 else if(kind==='ping'){for(let i=0;i<3;i++)A.fx('spark',x,y,z,A.rand(-5,5),A.rand(0,5),A.rand(-5,5),0.15,0.08,0,8)}
 else if(kind==='he'){A.fx('flash',x,y+0.5,z,0,0,0,0.15,4*size);
  for(let i=0;i<10*size;i++)A.fx('dirt',x,y,z,A.rand(-6,6)*size,A.rand(6,16)*size,A.rand(-6,6)*size,1.6,0.5*size,0,16);
  for(let i=0;i<5*size;i++)A.fx('smoke',x+A.rand(-1,1)*size,y+1,z+A.rand(-1,1)*size,A.rand(-1,1),A.rand(1,4),A.rand(-1,1),3+size,1.1*size,1.1*size);
  for(let i=0;i<4;i++)A.fx('fire',x,y+0.5,z,A.rand(-3,3),A.rand(1,5),A.rand(-3,3),0.35,1.2*size,2)}
 else if(kind==='divot'){for(let i=0;i<6;i++)A.fx('dirt',x,y,z,A.rand(-3,3),A.rand(3,8),A.rand(-3,3),1,0.3,0,16);A.fx('dust',x,y+0.4,z,0,1,0,1.5,1,1.5)}
 else if(kind==='puff'){A.fx('dust',x,y,z,0,0.6,0,0.7,0.35,0.8)}
 else if(kind==='kill'){A.fx('flash',x,y+1,z,0,0,0,0.25,7);for(let i=0;i<14;i++)A.fx('fire',x,y+1,z,A.rand(-5,5),A.rand(3,12),A.rand(-5,5),0.9,1.5,1.2,4);
  for(let i=0;i<10;i++)A.fx('stone',x,y+1,z,A.rand(-8,8),A.rand(6,16),A.rand(-8,8),2.5,0.35,0,16);for(let i=0;i<8;i++)A.fx('dark',x,y+1.5,z,A.rand(-1,1),A.rand(2,5),A.rand(-1,1),5,1.3,1.0)}
 else if(kind==='collapse'){for(let i=0;i<30;i++)A.fx('stone',x+A.rand(-4,4),y+A.rand(0,5),z+A.rand(-4,4),A.rand(-5,5),A.rand(0,8),A.rand(-5,5),3,A.rand(0.4,1.1),0,16);
  for(let i=0;i<14;i++)A.fx('dust',x+A.rand(-5,5),y+A.rand(0,4),z+A.rand(-5,5),A.rand(-2,2),A.rand(0.5,2.5),A.rand(-2,2),6,1.6,1.1)}
 else if(kind==='chip'){for(let i=0;i<6;i++)A.fx('stone',x,y,z,A.rand(-4,4),A.rand(1,6),A.rand(-4,4),2,0.3,0,16);A.fx('dust',x,y,z,0,0.8,0,2,1,0.9)}
 else if(kind==='muzzle'){if(A.mzDir)A.muz(x,y,z,A.mzDir.x,A.mzDir.z,0.08,1.2*size);else A.fx('flash',x,y,z,0,0,0,0.08,1.2*size);for(let i=0;i<3;i++)A.fx('smoke',x,y,z,A.rand(-1,1),A.rand(0,1),A.rand(-1,1),1.5,0.6*size,1.5)}};
// ---------- craters: pooled decals that fade over time (cap by quality) ----------
A.craters=[];A.craterCap=45;let craterGeo=null;const craterMats={};
// one shape for all: dark pit, fresh lip, a skirt that fades into the ground, 16 loose clods
function craterShape(){const n=20,P=[],C=[],h=(i,j)=>{const q=Math.sin(i*127.1+j*311.7)*43758.5453;return q-Math.floor(q)},v=(q,k,a)=>{P.push(q[0],q[1],q[2]);C.push(k,k*.97,k*.92,a)},
 t=(a,b,c)=>{for(const q of[a,c,b])v(q.p,q.k,q.a)},RR=[[.34,.1,-.01,.46,1],[.66,.14,.1,1.0,1],[.9,.14,.02,1.0,.8],[1.16,.26,-.03,.95,0]],
 at=(m,i)=>{i%=n;const R=RR[m],a=(i+.5*h(i,m+9))/n*6.2832,r=R[0]+R[1]*h(i,m);return{p:[Math.cos(a)*r,R[2],Math.sin(a)*r],k:R[3]*(.86+.28*h(i,m+5)),a:R[4]}},o={p:[0,-.02,0],k:.4,a:1};
 for(let i=0;i<n;i++){t(o,at(0,i),at(0,i+1));for(let m=0;m<3;m++){t(at(m,i),at(m+1,i),at(m+1,i+1));t(at(m,i),at(m+1,i+1),at(m,i+1))}}
 for(let i=0;i<16;i++){const a=(i+h(i,31))/16*6.2832,r=.85+.75*h(i,32),s=.045+.07*h(i,33),x=Math.cos(a)*r,z=Math.sin(a)*r,y=.03,c=(e,R,k,w)=>{e%=5;const q=(e+.6*h(i,w+e))/5*6.2832,l=s*R*(.75+.5*h(i,w+e+5));return{p:[x+Math.cos(q)*l,y+k*s*(.8+.4*h(i,w+e+10)),z+Math.sin(q)*l],k:(k>0?1.1:.62)*(.85+.3*h(i,w+e+15)),a:1}};for(let e=0;e<5;e++){const a0=c(e,1,-.3,40),a1=c(e+1,1,-.3,40),b0=c(e,.62,.62,60),b1=c(e+1,.62,.62,60);t(a0,b0,b1);t(a0,b1,a1);t({p:[x,y+.8*s,z],k:1.15,a:1},b1,b0)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,4));const N=[];for(let i=0;i<P.length/3;i++)N.push(0,1,0);g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.computeBoundingSphere();return g}
function craterMat(){const c=A.iwo?0x322e2a:A.desert?0x8f7853:A.tropical?0x603c26:0x4a3c29;if(!craterMats[c]){const cf=A.craft;A.craft=null;const b=A.mat(c,{vc:1}),m=b.clone();A.craft=cf;m.onBeforeCompile=b.onBeforeCompile;const k=b.customProgramCacheKey;m.customProgramCacheKey=()=>'crater'+k.call(b);m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-2;craterMats[c]=m}return craterMats[c]}
A.crater=function(x,z,r){if(A.craters.length>=A.craterCap){const o=A.craters.shift();if(o.m)o.m.parent.remove(o.m)}
 const c={x,z,r,t:0,life:100};
 if(!A.HEADLESS){if(!craterGeo)craterGeo=craterShape();
  const m=new T.Mesh(craterGeo,craterMat());m.position.set(x,A.H(x,z)+0.07,z);m.scale.set(r,1,r);const n=A.normalAt(x,z);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);A.scene.add(m);c.m=m}
 A.craters.push(c)};
A.updateCraters=function(dt){for(let i=A.craters.length-1;i>=0;i--){const c=A.craters[i];c.t+=dt;if(c.t>c.life){if(c.m)c.m.parent.remove(c.m);A.craters.splice(i,1);continue}
 if(c.m&&c.t>c.life-12){const k=(c.life-c.t)/12;c.m.scale.set(c.r*k,1,c.r*k)}}};
// ---------- tropical biome (Vietnam): rice paddy terraces and a flattened airstrip; other maps never call these ----------
const PX=24,PZ=18;let PADDY=null; // paddy cells: one flat, flooded terrace each, banked by low earth dykes
function paddyCells(M){const map=new Map(),list=[];
 for(const P of M.flood){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
  for(let ci=Math.floor((x0+HALF)/PX);ci<=Math.floor((x1+HALF)/PX);ci++)for(let cj=Math.floor((z0+HALF)/PZ);cj<=Math.floor((z1+HALF)/PZ);cj++){
   const cx=-HALF+(ci+0.5)*PX,cz=-HALF+(cj+0.5)*PZ,k=ci*1000+cj;if(map.has(k)||!inPoly(cx,cz,P))continue;let ok=true;
   for(const r of M.roads)if(polyDist(cx,cz,r)<16)ok=false;for(const r of M.rivers)if(polyDist(cx,cz,r.pts)<r.w/2+16)ok=false;if(!ok)continue;
   const c={ci,cj,cx,cz,lv:Math.round(baseH(cx,cz,M)*2.5)/2.5-0.3};map.set(k,c);list.push(c)}}
 return {map,list}}
function paddyAt(x,z){if(!PADDY)return null;return PADDY.map.get(Math.floor((x+HALF)/PX)*1000+Math.floor((z+HALF)/PZ))||null}
function paddyLevel(x,z){const c=paddyAt(x,z);return c?c.lv:null}
function stripFlat(x,z,h,M){for(const s of M.airstrips){const ax=s[0],az=s[1],bx=s[2],bz=s[3],w=s[4];const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);const ux=dx/L,uz=dz/L;
  const t=(x-ax)*ux+(z-az)*uz,d=Math.abs(-(x-ax)*uz+(z-az)*ux);const e=Math.max(0,-t,t-L);if(d>w/2+16||e>16)continue;
  const tc=A.clamp(t,0,L);const tg=baseH(ax+ux*tc,az+uz*tc,M);const k=A.clamp(1-(d-w/2-3)/13,0,1)*A.clamp(1-(e-3)/13,0,1);h+=(tg-h)*k}return h}
A.paddyAt=paddyAt;
// Roads lie smoothly on the ground (Kevin, 12-29: "phl the main road is a bit weirdly bumpy"): each road gets an even profile along its length, level from side to side, and the ground beside it
// slopes back to where it was. Heights still come from HG alone, so tanks, men, shells and friends all get the same ground. Carentan and the Vietnam maps are left as they were.
const ROADS=M=>M.real?M.real.streets:M.roads.map(p=>({pts:p,w:8}));
let RD=null; // grid cells a road keeps dry
function gradeRoads(M){RD=null;if(A.tropical||A.mapKey==='carentan')return;const H0=HG.slice(),W0=WG.slice(),ST=4,L=[];
 const add=(pts,w,sg,rail)=>{const P=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/ST));for(let k=i?1:0;k<=n;k++)P.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}if(P.length>2)L.push({P,w,sg,rail,sk:P.map(p=>{
   if(Math.abs(p[0])>HALF||Math.abs(p[1])>HALF)return 0;const wet=gridAt(W0,p[0],p[1])===1;let br=1e9;for(const b of A.bridges)br=Math.min(br,Math.hypot(b[0]-p[0],b[1]-p[1]));
   return br<(wet?34:15)?2:A.beachOn&&A.beachOn(M.real,p[0],p[1])?3:wet?1:0})})}; // 2: carried over the water by a bridge, 1: a ford (even banks, stays wet), 3: beach, left alone
 for(const s of ROADS(M))add(s.pts,s.w,s.w>6?3.2:2.4,0);if(!A.iwo)for(const r of M.rails)add(r,M.real?9:5,4,1);
 for(let pass=0;pass<3;pass++){
  for(const r of L){const n=r.P.length,h=r.P.map(p=>A.H(p[0],p[1]));
   // the banks just before and after a bridge carry the deck: straight line between them
   for(let i=0;i<n;i++)if(r.sk[i]===2){let j=i;while(j<n&&r.sk[j]===2)j++;const a=i?h[i-1]:j<n?h[j]:h[i],b=j<n?h[j]:a;for(let k=i;k<j;k++)h[k]=a+(b-a)*(k-i+1)/(j-i+1);i=j}
   const s=pass?1.6:r.sg,R=Math.ceil(s*2.6);r.h=h.map((_,i)=>{let v=0,q=0;for(let k=-R;k<=R;k++){let j=i+k,x;if(j<0)x=2*h[0]-h[Math.min(n-1,-j)];else if(j>=n)x=2*h[n-1]-h[Math.max(0,2*n-2-j)];else x=h[j];const g=Math.exp(-k*k/(2*s*s));v+=x*g;q+=g}return v/q})}
  const S=new Float64Array(GN*GN),Q=new Float64Array(GN*GN),K=new Float32Array(GN*GN),K2=new Float32Array(GN*GN),D=new Uint8Array(GN*GN);
  for(const r of L){const flat=r.w/2+3.2,ease=9,far=flat+15,P=r.P;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1;if(r.sk[i]===3&&r.sk[i+1]===3)continue;const fd=r.sk[i]===1||r.sk[i+1]===1;
    const x0=Math.max(0,Math.ceil((Math.min(a[0],b[0])-far+HALF)/GS)),x1=Math.min(GN-1,Math.floor((Math.max(a[0],b[0])+far+HALF)/GS)),z0=Math.max(0,Math.ceil((Math.min(a[1],b[1])-far+HALF)/GS)),z1=Math.min(GN-1,Math.floor((Math.max(a[1],b[1])+far+HALF)/GS));
    for(let j=z0;j<=z1;j++)for(let q=x0;q<=x1;q++){const x=-HALF+q*GS-a[0],z=-HALF+j*GS-a[1];let t=(x*dx+z*dz)/l2;t=t<0?0:t>1?1:t;const d=Math.hypot(x-dx*t,z-dz*t);if(d>=far)continue;const k=j*GN+q;
     if(W0[k]===1&&d>=flat)continue;let e=d<=flat?1:Math.max(0,1-(d-flat)/ease),e2=d<=flat?1:1-(d-flat)/15;e=e*e*(3-2*e);e2=e2*e2*(3-2*e2);if(e2>K2[k])K2[k]=e2;const g=1/(.4+d*d*d*d/90)*(r.rail?.5:1);S[k]+=(r.h[i]+(r.h[i+1]-r.h[i])*t)*g;Q[k]+=g;if(e>K[k])K[k]=e;if(d<flat&&!fd)D[k]=1}}}
  RD=new Uint8Array(GN*GN);for(let k=0;k<GN*GN;k++)if(Q[k]>0){const df=S[k]/Q[k]-H0[k],hi=A.clamp((Math.abs(df)-1.5)/1.5,0,1);HG[k]=H0[k]+df*(K[k]+(K2[k]-K[k])*hi); // a high bank gets a longer slope
  if(D[k]){RD[k]=1;WG[k]=0;if(K[k]>.999)MG[k]=0}}}}
// one strip per road, five lanes across (edge, rut, crown, rut, edge) with rounded, mitred bends: no loose tiles, nothing flickering through
function roadInto(V,C,I,pts,w,y0,col,rut){const c=new T.Color(col),c2=new T.Color(rut===undefined?col:rut),P=[];
 for(let i=0;i<pts.length;i++){const p=pts[i],a=pts[i-1],b=pts[i+1];if(!a||!b){P.push(p);continue}const la=Math.hypot(p[0]-a[0],p[1]-a[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),k=Math.min(5,la*.45,lb*.45);if(la<.5||lb<.5)continue;
  const s=[p[0]+(a[0]-p[0])/la*k,p[1]+(a[1]-p[1])/la*k],e=[p[0]+(b[0]-p[0])/lb*k,p[1]+(b[1]-p[1])/lb*k];for(const t of[0,.33,.67,1])P.push([(1-t)*(1-t)*s[0]+2*t*(1-t)*p[0]+t*t*e[0],(1-t)*(1-t)*s[1]+2*t*(1-t)*p[1]+t*t*e[1]])}
 const X=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const n=Math.max(1,Math.ceil(l/4));for(let k=0;k<n;k++)X.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}X.push(P[P.length-1]);if(X.length<2)return;
 const O=rut===undefined?[-.5*w,0,.5*w].map(o=>[o,0]):[[-.5*w,0],[-2.2,0],[-2,1],[-1.3,1],[-1.1,0],[1.1,0],[1.3,1],[2,1],[2.2,0],[.5*w,0]],m=O.length,b0=V.length/3;let s1=1;
 for(let i=0;i<X.length;i++){const a=X[Math.max(0,i-1)],b=X[Math.min(X.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;s1+=((.9+.2*(Math.sin(X[i][0]*.7+X[i][1]*.31)*.5+.5))-s1)*.5;
  for(const [o,r] of O){const x=X[i][0]+nx*o,z=X[i][1]+nz*o,q=r?c2:c;V.push(x,A.H(x,z)+y0,z);C.push(q.r*s1,q.g*s1,q.b*s1)}
  if(i)for(let k=0;k<m-1;k++){const e=b0+(i-1)*m+k,f=e+m;I.push(e,e+1,f,e+1,f+1,f)}}}
// ---------- map build ----------
A.buildMap=function(key,scene){
 const M=JSON.parse(JSON.stringify(window.MAPS[key]));for(const k of['rivers','flood','rails','roads','bridges','towns','landmarks','pois','bumps','compounds','woods'])M[k]=M[k]||[];A.mapKey=key;A.M=M;A.scene=scene;A.srand(key.length*977+13);
 const W=p=>[p[0]-HALF,p[1]-HALF];
 M.rivers.forEach(r=>r.pts=r.pts.map(W));M.flood=M.flood.map(P=>P.map(W));M.rails=M.rails.map(P=>P.map(W));M.roads=M.roads.map(P=>P.map(W));
 M.bumps=M.bumps.map(b=>[b[0]-HALF,b[1]-HALF,b[2],b[3]]);A.bridges=M.bridges.map(b=>[b[0]-HALF,b[1]-HALF,b[2]]);
 M.towns=M.towns.map(t=>[t[0]-HALF,t[1]-HALF,t[2]]);M.landmarks=M.landmarks.map(l=>[l[0]-HALF,l[1]-HALF,l[2]]);M.pois=M.pois.map(l=>[l[0]-HALF,l[1]-HALF,l[2]]);
 M.points=M.points.map(p=>({name:p[0],x:p[1]-HALF,z:p[2]-HALF}));A.winter=!!M.winter;A.biome=M.biome||(M.winter?'winter':'temperate');A.tropical=M.biome==='tropical';A.desert=M.biome==='desert';A.east=!!M.east;A.steppe=!!M.steppe;A.iwo=M.biome==='volcanic';A.dday=key==='omaha'&&!!A.ddH;
 for(const k of['airstrips','trenches','clearings','grass','palms','plantations','orchards','ditches'])M[k]=M[k]||[];
 M.orchards=M.orchards.map(o=>[o[0]-HALF,o[1]-HALF,o[2],o[3],o[4]||0]);M.ditches=M.ditches.map(P=>P.map(W)); // Driel: orchard blocks [x,z,w,d,yaw], polder drainage ditches (shallow dips, not water)
 M.airstrips=M.airstrips.map(s=>[s[0]-HALF,s[1]-HALF,s[2]-HALF,s[3]-HALF,s[4]||24]);M.trenches=M.trenches.map(P=>P.map(W));M.clearings=M.clearings.map(c=>[c[0]-HALF,c[1]-HALF,c[2]]);
 M.grass=M.grass.map(c=>[c[0]-HALF,c[1]-HALF,c[2]]);M.palms=M.palms.map(c=>[c[0]-HALF,c[1]-HALF,c[2],c[3]||12]);M.plantations=M.plantations.map(c=>[c[0]-HALF,c[1]-HALF,c[2],c[3],c[4]||0]);if(M.rubber)M.rubber=M.rubber.map(c=>[c[0]-HALF,c[1]-HALF,c[2],c[3],c[4]||0]);/* rubber: [x,z,w,d,yaw] rubber plantation blocks (maps/longtan.js) */M.hq={US:W(M.hq_us),GER:W(M.hq_ger)};M.pools=(M.pools||[]).map(P=>P.map(W));if(M.real){M.centre=W(M.real.centre);M.real.sq=M.real.squares.map(P=>P.map(W));M.real.streets.forEach(s=>s.pts=s.pts.map(W));M.roads=M.real.streets.map(s=>s.pts)}M.compounds=(M.compounds||[]).map(W);M.woods=(M.woods||[]).map(w=>[w[0]-HALF,w[1]-HALF,w[2]]);
 if(A.iwo)A.iwoBegin(M);if(A.desert||A.east)desertFields(M,W); // Eastern Front maps borrow the wadi (balka gully), anti-tank ditch and wreck lists
 A.towerDown=[];A.solids=[];grid=new Map();tiles=new Map();A.trees=[];A.bushes=[];A.craters=[];A.fires=[];A.fireStats={lit:0,burnt:0};
 PADDY=A.tropical?paddyCells(M):null;
 HG=new Float32Array(GN*GN);WG=new Uint8Array(GN*GN);MG=new Uint8Array(GN*GN);IG=M.rivers.some(r=>r.frozen)?new Uint8Array(GN*GN):null;
 for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=-HALF+i*GS,z=-HALF+j*GS;let h=baseH(x,z,M);let wet=0,dig=0;
  for(const r of M.rivers){const d=polyDist(x,z,r.pts),hw=r.w/2;if(d<hw+6){const k=A.clamp(1-(d-hw)/6,0,1);if(r.frozen){dig=Math.max(dig,0.9*(d<hw?1:k));if(d<hw)IG[j*GN+i]=1}else{dig=Math.max(dig,1.9*(d<hw?1:k));if(d<hw)wet=1}}}
  for(const P of M.pools)if(inPoly(x,z,P)){dig=1.9;wet=1}
  h-=dig; // where two rivers meet the bed is no deeper than either
  if(A.tropical){const lv=paddyLevel(x,z);if(lv!==null&&!wet){MG[j*GN+i]=1;h=lv}h=stripFlat(x,z,h,M)}
  else for(const P of M.flood)if(inPoly(x,z,P)){MG[j*GN+i]=1;h-=0.4}
  for(const P of M.ditches){const d=polyDist(x,z,P);if(d<3)h-=0.7*(1-d/3)}
  if(A.desert||A.east)h=desertH(x,z,h,M);
  if(A.iwo){h=A.iwoH(x,z);wet=A.iwoWet(x,z,h)?1:0}
  if(A.dday){h=A.ddH(x,z,wet?h+dig:h);wet=A.ddWet(x,z,h)?1:0}
  HG[j*GN+i]=h;WG[j*GN+i]=wet}
 // bridges: keep a dry deck height over water
 for(const b of A.bridges){for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=-HALF+i*GS,z=-HALF+j*GS;const d=Math.hypot(x-b[0],z-b[1]);if(d<13){HG[j*GN+i]=Math.max(HG[j*GN+i],baseH(x,z,M)-0.3);WG[j*GN+i]=0}}}
 gradeRoads(M);
 if(!A.HEADLESS)buildTerrainMesh(scene,M);
 if(A.halls)A.halls.begin();if(A.iwo){A.iwoBuild(scene,M);if(A.coverUp)A.coverUp(scene,M);buildVegetation(scene,M);A.buildTiles();if(!A.HEADLESS)A.iwoRibbons(scene,M);return M}
 buildTowns(scene,M);if(A.halls)A.halls.convert(M);buildCompounds(scene,M);if(A.coverUp)A.coverUp(scene,M);buildVegetation(scene,M);buildProps(scene,M);buildPoles(scene,M);if(A.dday)A.ddBuild(scene,M);A.buildTiles();
 if(!A.HEADLESS)buildRibbons(scene,M);
 return M};
// field types: pasture greens, hay, ploughed earth, wheat stubble (muted, overcast Normandy)
// winter (Ardennes): snow fields, white-grey with a blue shade; slush by the roads, trampled snow in the villages, darker under the pines and along field edges
const SNOW_PAL=[[0.80,0.83,0.87],[0.84,0.86,0.89],[0.77,0.80,0.85],[0.82,0.84,0.86],[0.79,0.82,0.88],[0.85,0.86,0.88]];
function snowCol(c,x,z,r,v,fx,fz,M){
 if(A.isIce(x,z)){c.setRGB(0.62,0.70,0.76);return}
 const pal=SNOW_PAL[r%SNOW_PAL.length];c.setRGB(pal[0],pal[1],pal[2]);
 const ex=Math.min((x+HALF)-fx*68,(fx+1)*68-(x+HALF)),ez=Math.min((z+HALF)-fz*58,(fz+1)*58-(z+HALF));const e=A.clamp(1-Math.min(ex,ez)/7,0,1);
 if(e>0){const k=e*e*0.32;c.r+=(0.50-c.r)*k;c.g+=(0.50-c.g)*k;c.b+=(0.48-c.b)*k} // fence and hedge lines: dark, wind-scoured edges
 let wd=0;for(const w of M.woods){const dd=Math.hypot(x-w[0],z-w[1]);if(dd<w[2]+10)wd=Math.max(wd,A.clamp(1-(dd-w[2]*0.6)/(w[2]*0.4+10),0,1))}
 if(wd>0){const k=wd*0.28;c.r+=(0.58-c.r)*k;c.g+=(0.61-c.g)*k;c.b+=(0.62-c.b)*k} // forest floor: shaded snow, needles
 let rd=1e9;for(const q of M.roads){const dd=polyDist(x,z,q);if(dd<rd)rd=dd}
 const sl=A.clamp(1-(rd-4)/8,0,1);let tw=0;for(const t of M.towns){const dd=Math.hypot(x-t[0],z-t[1]);if(dd<t[2])tw=Math.max(tw,(1-dd/t[2])*0.45)}
 for(const p of M.points){const dd=Math.hypot(x-p.x,z-p.z);if(dd<40)tw=Math.max(tw,(1-dd/40)*0.35)}
 const k=Math.max(sl*0.7,tw);c.r+=(0.50-c.r)*k;c.g+=(0.47-c.g)*k;c.b+=(0.43-c.b)*k} // trampled, muddy grey-brown slush
// tropical (Khe Sanh): lush and yellow-green grass country, dark jungle floor, bright red-brown laterite on roads, the base, hilltops and spoil
function tropCol(c,x,z,M){
 if(A.isWater(x,z)){c.setRGB(0.31,0.28,0.19);return}
 if(A.isMarsh(x,z)){c.setRGB(0.27,0.34,0.18);return} // paddy floor under the water sheet: young rice and silt
 const n1=Math.sin(x*0.0105+1.3)*Math.cos(z*0.0093-0.4)*0.5+Math.sin(x*0.027-z*0.021+2.1)*0.3+0.5;const m=A.clamp((n1-0.35)*1.6,0,1);
 c.setRGB(0.27+m*0.19,0.40+m*0.09,0.16+m*0.06);
 let wd=0;for(const w of M.woods){const dd=Math.hypot(x-w[0],z-w[1]);if(dd<w[2]+14)wd=Math.max(wd,A.clamp(1-(dd-w[2]*0.55)/(w[2]*0.45+14),0,1))}
 if(wd>0){const k=wd*0.65;c.r+=(0.17-c.r)*k;c.g+=(0.28-c.g)*k;c.b+=(0.11-c.b)*k}
 let gr=0;for(const g of M.grass){const dd=Math.hypot(x-g[0],z-g[1]);if(dd<g[2]+8)gr=Math.max(gr,A.clamp(1-(dd-g[2]*0.7)/(g[2]*0.3+8),0,1))}
 if(gr>0){const k=gr*0.6;c.r+=(0.52-c.r)*k;c.g+=(0.51-c.g)*k;c.b+=(0.24-c.b)*k}
 const nn=Math.sin(x*0.19+z*0.11)*Math.sin(z*0.23-x*0.07);let k=0;
 for(const q of M.clearings){const dd=Math.hypot(x-q[0],z-q[1]);if(dd<q[2])k=Math.max(k,A.clamp((1-dd/q[2])*1.7+nn*0.25,0,0.9))}
 let rd=1e9;for(const q of M.roads){const dd=polyDist(x,z,q);if(dd<rd)rd=dd}k=Math.max(k,A.clamp(1-(rd-4)/9,0,1)*0.85);
 for(const p of M.points){const dd=Math.hypot(x-p.x,z-p.z);if(dd<45)k=Math.max(k,(1-dd/45)*0.8)}
 for(const t of M.trenches){const dd=polyDist(x,z,t);if(dd<6)k=Math.max(k,(1-dd/6)*0.9)}
 for(const sp of M.airstrips){const dd=segDist(x,z,sp[0],sp[1],sp[2],sp[3]);if(dd<sp[4]/2+10)k=Math.max(k,A.clamp(1-(dd-sp[4]/2)/10,0,1)*0.9)}
 for(const r of M.rivers){const dd=polyDist(x,z,r.pts);if(dd<r.w/2+7)k=Math.max(k,(1-(dd-r.w/2)/7)*0.6)}
 if(M.rubber)for(const p of M.rubber){const dx=x-p[0],dz=z-p[1],cs=Math.cos(p[4]),sn=Math.sin(p[4]),u=dx*cs-dz*sn,v=dx*sn+dz*cs;if(Math.abs(u)<p[2]/2+6&&Math.abs(v)<p[3]/2+6)k=Math.max(k,0.62+nn*0.18)} // red mud floor of the rubber (Long Tan)
 if(k>0){const dk=0.5+nn*0.5;const er=0.50+dk*0.09,eg=0.27+dk*0.05,eb=0.16+dk*0.03;c.r+=(er-c.r)*k;c.g+=(eg-c.g)*k;c.b+=(eb-c.b)*k}}
const STEPPE_PAL=[[0.66,0.58,0.30],[0.58,0.55,0.30],[0.72,0.62,0.33],[0.47,0.40,0.29],[0.52,0.53,0.28],[0.70,0.60,0.30],[0.44,0.47,0.27],[0.62,0.52,0.30]]; // Kursk: ripe wheat, rye stubble, black-earth plough, steppe grass
const FIELD_PAL=[[0.42,0.47,0.25],[0.53,0.55,0.31],[0.36,0.42,0.22],[0.47,0.40,0.29],[0.47,0.51,0.28],[0.57,0.51,0.32],[0.40,0.46,0.30],[0.42,0.36,0.26]];
function buildTerrainMesh(scene,M){
 const N=GN-1,geo=new T.PlaneGeometry(A.SIZE,A.SIZE,N,N);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position,col=new Float32Array(pos.count*3),c=new T.Color();
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);const h=A.H(x,z);pos.setY(i,h);
  const fx=Math.floor((x+HALF)/68),fz=Math.floor((z+HALF)/58);const r=((fx*73856093)^(fz*19349663))>>>0;const v=(r%7)/7;
  const nz=Math.sin(x*0.21+z*0.13)*Math.sin(z*0.17-x*0.07)*0.5+Math.sin(x*0.051-z*0.043)*0.5; // cheap tonal noise
  if(A.iwo)A.iwoCol(c,x,z,M);
  else if(A.desert)desertCol(c,x,z,M);
  else if(A.tropical)tropCol(c,x,z,M);
  else if(A.winter){snowCol(c,x,z,r,v,fx,fz,M)}
  else if(A.isWater(x,z))c.setRGB(0.27,0.30,0.25);
  else if(A.isMarsh(x,z))c.setRGB(0.33+v*0.04,0.35,0.24);
  else{const pal=(A.steppe?STEPPE_PAL:FIELD_PAL)[r%FIELD_PAL.length];c.setRGB(pal[0],pal[1],pal[2]);
   // field edges by the hedgerows: darker, greener, trodden
   const ex=Math.min((x+HALF)-fx*68,(fx+1)*68-(x+HALF)),ez=Math.min((z+HALF)-fz*58,(fz+1)*58-(z+HALF));const e=A.clamp(1-Math.min(ex,ez)/9,0,1);
   c.r=c.r*(1-e*0.22);c.g=c.g*(1-e*0.12);c.b=c.b*(1-e*0.18);
   // muddy verges along roads and churned ground around towns
   let rd=1e9;for(const q of M.roads){const dd=polyDist(x,z,q);if(dd<rd)rd=dd}
   const mud=A.clamp(1-(rd-4)/7,0,1)*0.75;let tw=0;for(const t of M.towns){const dd=Math.hypot(x-t[0],z-t[1]);if(dd<t[2])tw=Math.max(tw,(1-dd/t[2])*0.35)}
   const mk=Math.max(mud,tw);c.r+= (0.36-c.r)*mk;c.g+=(0.32-c.g)*mk;c.b+=(0.22-c.b)*mk}
  if(M.real)A.realGround(c,x,z,M);
  {const k=1+nz*(A.winter?0.05:0.07);c.r*=k;c.g*=k;c.b*=k;const l=c.r*0.3+c.g*0.59+c.b*0.11;c.r+=(l-c.r)*0.14;c.g+=(l-c.g)*0.14;c.b+=(l-c.b)*0.14}
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 geo.setAttribute('color',new T.BufferAttribute(col,3));geo.computeVertexNormals();
 const m=new T.Mesh(geo,A.mat(0xffffff,{vc:1,gnd:1}));m.receiveShadow=A.shadows;scene.add(m);A.terrain=m;if(A.drape)A.drape(m,'ground');
 // water surfaces
 if(!A.dday)for(const r of M.rivers){if(r.frozen)scene.add(ribbon(r.pts,r.w-1,(x,z)=>A.H(x,z)+0.05,A.mat(0xa9bcc7)));else scene.add(ribbon(r.pts,r.w+1,(x,z)=>RD&&gridAt(RD,x,z)?A.H(x,z)-0.5:Math.min(baseH(x,z,M)-1.1,Math.abs(x)<HALF&&Math.abs(z)<HALF?A.H(x,z)+0.9:1e9),A.mat(A.desert?0x3d6a70:A.tropical?0x5a5338:0x4b5a5a,{water:1}),8))}
 // flooded fields: a sheet that follows the ground cell by cell and dips under the dry edge, so it never hangs over a dip a tank can drive into
 if(!A.tropical&&M.flood.length){const v=[],ix=[],at=new Map(),inF=(i,j)=>{const x=-HALF+i*GS,z=-HALF+j*GS;return MG[j*GN+i]===1&&!WG[j*GN+i]&&!A.onBridge(x,z)};
  const vert=(i,j)=>{const k=j*GN+i;let n=at.get(k);if(n===undefined){n=v.length/3;at.set(k,n);v.push(-HALF+i*GS,HG[k]+(inF(i,j)?0.15:-0.25),-HALF+j*GS)}return n};
  for(let j=0;j<GN-1;j++)for(let i=0;i<GN-1;i++)if(inF(i,j)||inF(i+1,j)||inF(i,j+1)||inF(i+1,j+1)){const a=vert(i,j),b=vert(i+1,j),c=vert(i,j+1),d=vert(i+1,j+1);ix.push(a,c,b,c,d,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);scene.add(new T.Mesh(g,A.mat(M.real?0x74858a:0x56604a,{basic:1,op:M.real?0.62:0.55})))}
 // land beyond the map: a frame around it, never under it. One big plane at -3 m used to cover every valley deeper than that, and tanks drove below it
 if(A.iwo)A.iwoRing(scene);else if(A.edgeLand)A.edgeLand(scene,M);else{const K=62,ring=[],v=[],ix=[];for(let s=0;s<4;s++)for(let k=0;k<K;k++){const t=-HALF+k*A.SIZE/K;ring.push(s===0?[t,-HALF]:s===1?[HALF,t]:s===2?[-t,HALF]:[-HALF,-t])}
  let low=-3;for(const p of ring)low=Math.min(low,A.H(p[0],p[1])-0.2);const n=ring.length;
  for(const p of ring)v.push(p[0],A.H(p[0],p[1]),p[1]);for(const p of ring)v.push(p[0]*1.13,low,p[1]*1.13);for(const p of ring)v.push(p[0]*4.9,low,p[1]*4.9);
  for(let r=0;r<2;r++)for(let k=0;k<n;k++){const a=r*n+k,b=r*n+(k+1)%n,c=a+n,d=b+n;ix.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
  const m=new T.Mesh(g,A.mat(A.winter?0xaab0b6:A.tropical?0x3b5124:A.desert?0xb39d78:A.steppe?0x8a7d4a:0x4c5130,{nosnap:1}));m.material.side=T.DoubleSide;scene.add(m)}
}
// Roads, kerbs, furrows and tracks lie flat on the ground and on each other. They are painted after everything solid, lowest first, and never fight over a dot
function layer(m,V){m.material.depthWrite=false;m.renderOrder=20+(V.length?A.clamp(V[1]-A.H(V[0],V[2]),0,2):0);return m}
function byHeight(V,I){const T3=[];for(let i=0;i<I.length;i+=3){let h=1e9;for(let j=0;j<3;j++){const k=I[i+j]*3;h=Math.min(h,V[k+1]-A.H(V[k],V[k+2]))}T3.push([Math.round(h*50),I[i],I[i+1],I[i+2]])}T3.sort((a,b)=>a[0]-b[0]);const o=[];for(const t of T3)o.push(t[1],t[2],t[3]);return o}
const LIFT=h=>0.012+0.035*A.clamp(h,0,0.6); // metres above the ground now, from the old height: keeps the order of the layers
// cuts flat triangles along the ground's squares and diagonals, so they follow it exactly. V x,y,z; C colours or null; I triangles. Order is kept
function drape(V,C,I){const oV=[],oC=C?[]:null,oI=[];let p=[],q=[];
 const cut=(poly,d,out)=>{out.length=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b);if(da>=0)out.push(a);if(da>0&&db<0||da<0&&db>0){const t=da/(da-db),r=[];for(let k=0;k<a.length;k++)r.push(a[k]+(b[k]-a[k])*t);out.push(r)}}return out};
 const slice=(L,f)=>{const R=[];for(const P of L){let lo=1e9,hi=-1e9;for(const v of P){const s=f(v);if(s<lo)lo=s;if(s>hi)hi=s}const a=Math.floor(lo+1e-6),b=Math.ceil(hi-1e-6);if(b-a<=1){R.push(P);continue}for(let k=a;k<b;k++){const u=cut(cut(P,v=>f(v)-k,[]),v=>k+1-f(v),[]);if(u.length>2)R.push(u)}}return R};
 const FS=[v=>v[0],v=>v[1],v=>v[0]+v[1]],off=(u,w)=>Math.abs(u[3]+w-A.H(u[0]*GS-HALF,u[1]*GS-HALF));
 // is the ground under this piece as flat as the piece? looked at along its edges and in the middle
 const flat=u=>{let mx=0,mz=0,mh=0;const n=u.length;for(let i=0;i<n;i++){const a=u[i],b=u[(i+1)%n],m=Math.max(1,Math.ceil(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))*2));mx+=a[0]/n;mz+=a[1]/n;mh+=a[3]/n;for(let k=0;k<m;k++){const t=k/m;if(off([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,0,a[3]+(b[3]-a[3])*t],0)>0.012)return false}}return off([mx,mz,0,mh],0)<0.012};
 for(let i=0;i<I.length;i+=3){const P=[];for(let j=0;j<3;j++){const k=I[i+j]*3,x=V[k],z=V[k+2],h=A.H(x,z),v=[(x+HALF)/GS,(z+HALF)/GS,V[k+1]-h,h];if(C)v.push(C[k],C[k+1],C[k+2]);P.push(v)}
  // pieces that lie flat anyway stay whole: a sixth of the triangles
  let L=[P];const done=[];for(const f of FS){const next=L;L=[];for(const u of next){if(flat(u))done.push(u);else L.push(...slice([u],f))}}L.push(...done);
  for(const u of L){const b=oV.length/3;for(const v of u){const x=v[0]*GS-HALF,z=v[1]*GS-HALF;oV.push(x,A.H(x,z)+LIFT(v[2]),z);if(C)oC.push(v[4],v[5],v[6])}for(let k=1;k<u.length-1;k++)oI.push(b,b+k,b+k+1)}}
 return{V:oV,C:oC,I:oI}}
function ribbon(pts,w,hf,mat,across,raw){
 if(across){const v=[],ix=[],e=w*0.25,nq=Math.max(1,Math.ceil(w/across)); // water: each leg is a fine grid that runs on a little past its ends, so bends have no gaps
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<0.01)continue;const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,n=Math.max(1,Math.ceil((l+2*e)/across)),k0=v.length/3;
   for(let k=0;k<=n;k++)for(let c=0;c<=nq;c++){const t=-e+(l+2*e)*k/n,s=(0.5-c/nq)*w,x=a[0]+dx*t-dz*s,z=a[1]+dz*t+dx*s;v.push(x,hf(x,z),z);if(k<n&&c<nq){const o=k0+k*(nq+1)+c,p=o+nq+1;ix.push(o,p,o+1,o+1,p,p+1)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,mat);m.material.polygonOffset=true;m.material.polygonOffsetFactor=-2;return m}
 const P=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const n=Math.max(1,Math.ceil(L/8));for(let k=0;k<n;k++){const t=k/n;P.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
 P.push(pts[pts.length-1]);const v=[],idx=[];
 for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz);if(l<0.01)continue;dx/=l;dz/=l;const nx=-dz*w/2,nz=dx*w/2;
  const ex=dx*w*0.25,ez=dz*w*0.25; // overlap a little so joints have no gaps
  const q=[[a[0]+nx-ex,a[1]+nz-ez],[a[0]-nx-ex,a[1]-nz-ez],[b[0]+nx+ex,b[1]+nz+ez],[b[0]-nx+ex,b[1]-nz+ez]];const k=v.length/3;
  for(const p of q)v.push(p[0],hf(p[0],p[1]),p[1]);idx.push(k,k+2,k+1,k+1,k+2,k+3)}
 const D=raw?{V:v,I:idx}:drape(v,null,idx);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(D.V,3));g.setIndex(D.I);g.computeVertexNormals();
 if(!raw)mat=A.mat(mat.color.getHex(),{road:1});const m=new T.Mesh(g,mat);m.material.polygonOffset=true;m.material.polygonOffsetFactor=-2;m.material.polygonOffsetUnits=-4;layer(m,v);if(A.drape)A.drape(m,'flat');return m}
// strip of quads along a polyline, offset sideways by off, pushed into shared arrays (merged later: one draw call)
function stripInto(V,C,I,pts,w,off,y0,col,segL){const c=new T.Color(col);
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];let dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz);if(L<0.01)continue;dx/=L;dz/=L;const nx=-dz,nz=dx;const n=Math.max(1,Math.ceil(L/segL));
  for(let k=0;k<n;k++){const t0=k/n*L-(k?0.3:0),t1=(k+1)/n*L+0.3;const q=[];for(const t of[t0,t1])for(const sd of[1,-1]){const x=a[0]+dx*t+nx*(off+sd*w/2),z=a[1]+dz*t+nz*(off+sd*w/2);q.push(x,A.H(x,z)+y0,z)}
const base=V.length/3;V.push(...q);const sh=0.85+A.sr()*0.3;for(let j=0;j<4;j++)C.push(c.r*sh,c.g*sh,c.b*sh);I.push(base,base+2,base+1,base+1,base+2,base+3)}}}
function mergedStrips(V,C,I,factor,raw){if(!V.length)return null;const g=new T.BufferGeometry();I=byHeight(V,I);const D=raw?{V,C,I}:drape(V,C,I);g.setAttribute('position',new T.Float32BufferAttribute(D.V,3));g.setAttribute('color',new T.Float32BufferAttribute(D.C,3));g.setIndex(D.I);g.computeVertexNormals();
 const m=new T.Mesh(g,A.mat(factor<-3?0xfffffd:0xfffffe,{vc:1,gnd:1}));m.material.polygonOffset=true;m.material.polygonOffsetFactor=factor;m.material.polygonOffsetUnits=factor;m.receiveShadow=A.shadows;layer(m,V);if(A.drape)A.drape(m,'flat');return m}
function farFromBusy(x,z,M,road){if(wetOrIce(x,z))return false;for(const r of M.roads)if(polyDist(x,z,r)<road)return false;for(const r of M.rails)if(polyDist(x,z,r)<road)return false;
 for(const t of M.towns)if(Math.hypot(x-t[0],z-t[1])<t[2]*0.85)return false;for(const p of M.points)if(Math.hypot(x-p.x,z-p.z)<26)return false;for(const k in M.hq){const h=M.hq[k];if(Math.hypot(x-h[0],z-h[1])<70)return false}return true}
function buildSnowTracks(scene,M){ // winter: churned tank tracks and trampled paths across the open snow, HQs to points and between points
 const V=[],C=[],I=[];const P=M.points,hq=M.hq;const legs=[[hq.US,P[0]],[hq.GER,P[2]],[P[0],P[1]],[P[1],P[2]],[hq.US,P[1]],[hq.GER,P[1]],[P[0],P[2]]];
 const xy=o=>Array.isArray(o)?o:[o.x,o.z];
 legs.forEach(([a0,b0],li)=>{const a=xy(a0),b=xy(b0);for(let n=0;n<2;n++){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;const ph=A.sr()*6.28,amp=A.rand(12,30),lat=(n?1:-1)*A.rand(6,22);
  let run=[];const flush=()=>{if(run.length>1){stripInto(V,C,I,run,0.75,1.45,0.17,0x8f969c,6);stripInto(V,C,I,run,0.75,-1.45,0.17,0x8f969c,6);stripInto(V,C,I,run,2.0,0,0.15,0xaeb4b9,6)}run=[]};
  for(let s2=20;s2<L-20;s2+=6){const t=s2/L,w=Math.sin(t*Math.PI*2.2+ph)*amp*Math.sin(t*Math.PI)+lat;const x=a[0]+dx*s2-dz*w,z=a[1]+dz*s2+dx*w;
   if(Math.abs(x)>HALF-3||Math.abs(z)>HALF-3||!farFromBusy(x,z,M,6)){flush();continue}run.push([x,z])}flush()}});
 const m=mergedStrips(V,C,I,-2);if(m)scene.add(m)}
// tropical: red laterite roads with dark ruts, the PSP-matted airstrip, trench lines with spoil, paddy water, dykes and rice rows, worn trails
function buildTropRibbons(scene,M){
 for(const r of M.roads)scene.add(ribbon(r,8,(x,z)=>A.H(x,z)+0.3,A.mat(0x8a4a2b)));
 {const V=[],C=[],I=[];for(const r of M.roads){stripInto(V,C,I,r,0.9,1.75,0.38,0x5a2c19,8);stripInto(V,C,I,r,0.9,-1.75,0.38,0x5a2c19,8);stripInto(V,C,I,r,0.7,0,0.37,0x6f6a34,8)}
  for(const t of M.trenches){stripInto(V,C,I,t,2.0,0,0.1,0x24190f,6);stripInto(V,C,I,t,1.3,1.9,0.34,0x7c4527,6);stripInto(V,C,I,t,1.3,-1.9,0.3,0x6e3d22,6)}
  const m=mergedStrips(V,C,I,-4);if(m)scene.add(m)}
 for(const r of M.rails){scene.add(ribbon(r,5,(x,z)=>A.H(x,z)+0.32,A.mat(0x5c5348)));scene.add(ribbon(r,2.2,(x,z)=>A.H(x,z)+0.4,A.mat(0x34302b)))}
 for(const sp of M.airstrips){const a=[sp[0],sp[1]],b=[sp[2],sp[3]],w=sp[4];scene.add(ribbon([a,b],w,(x,z)=>A.H(x,z)+0.22,A.mat(0x6f6a5a)));
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,nx=-uz,nz=ux;const V=[],C=[],I=[];
  for(let t=1.5;t<L-1;t+=3.05){const px=a[0]+ux*t,pz=a[1]+uz*t;stripInto(V,C,I,[[px-nx*w*0.47,pz-nz*w*0.47],[px+nx*w*0.47,pz+nz*w*0.47]],0.5,0,0.26,0x55524a,w)} // PSP plank seams
  for(const sd of[-1,1])stripInto(V,C,I,[a,b],1.2,sd*(w/2-0.9),0.27,0x7a4a2e,12); // red dust blown onto the edges
  for(let k=0;k<26;k++){const t=A.sr()*L,o=(A.sr()-0.5)*w*0.8,px=a[0]+ux*t+nx*o,pz=a[1]+uz*t+nz*o,l=A.rand(4,14);stripInto(V,C,I,[[px-ux*l,pz-uz*l],[px+ux*l,pz+uz*l]],A.rand(1.5,4),0,0.27,A.sr()<0.5?0x7d5236:0x5d5a50,30)}
  const m=mergedStrips(V,C,I,-5);if(m)scene.add(m)}
 if(PADDY&&PADDY.list.length){const v=[],idx=[];const V=[],C=[],I=[];
  for(const c of PADDY.list){const x0=-HALF+c.ci*PX,z0=-HALF+c.cj*PZ,x1=x0+PX,z1=z0+PZ,y=c.lv+0.14,k=v.length/3;v.push(x0,y,z0,x1,y,z0,x0,y,z1,x1,y,z1);idx.push(k,k+2,k+1,k+1,k+2,k+3);
   stripInto(V,C,I,[[x0,z0],[x1,z0]],1.2,0,0.42,0x5d5a2e,PX);stripInto(V,C,I,[[x0,z0],[x0,z1]],1.2,0,0.42,0x5d5a2e,PZ);
   if(!paddyAt(x1+1,z0+1))stripInto(V,C,I,[[x1,z0],[x1,z1]],1.2,0,0.42,0x5d5a2e,PZ);if(!paddyAt(x0+1,z1+1))stripInto(V,C,I,[[x0,z1],[x1,z1]],1.2,0,0.42,0x5d5a2e,PX);
   if((c.ci*7+c.cj*3)%4!==0){const col=(c.ci+c.cj)%3===0?0x8fae4a:0x6f9a3c;for(let zz=z0+1.6;zz<z1-1;zz+=1.5)stripInto(V,C,I,[[x0+1.2,zz],[x1-1.2,zz]],0.45,0,0.24,col,PX)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  const wm=new T.Mesh(g,A.mat(0x66765e,{basic:1,op:0.72}));wm.material.polygonOffset=true;wm.material.polygonOffsetFactor=-1;scene.add(wm);
  const m=mergedStrips(V,C,I,-2,1);if(m)scene.add(m)}
 buildTrails(scene,M);
 for(const b of A.bridges){const m=new T.Mesh(new T.BoxGeometry(9,0.8,24),A.mat(0x5e4e3a));m.position.set(b[0],A.H(b[0],b[1])-0.14,b[1]);m.rotation.y=b[2]||0;scene.add(m)}}
function busyTrop(x,z,M){if(A.isMarsh(x,z))return true;for(const sp of M.airstrips)if(segDist(x,z,sp[0],sp[1],sp[2],sp[3])<sp[4]/2+6)return true;for(const t of M.trenches)if(polyDist(x,z,t)<4)return true;return false}
function buildTrails(scene,M){ // worn red-earth tracks through the grass, HQs to points and between points (like the winter snow tracks)
 const V=[],C=[],I=[];const P=M.points,hq=M.hq;const legs=[[hq.US,P[0]],[hq.GER,P[2]],[P[0],P[1]],[P[1],P[2]],[hq.US,P[1]],[hq.GER,P[1]]];const xy=o=>Array.isArray(o)?o:[o.x,o.z];
 legs.forEach(([a0,b0])=>{const a=xy(a0),b=xy(b0);const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;const ph=A.sr()*6.28,amp=A.rand(14,34),lat=A.rand(-24,24);
  let run=[];const flush=()=>{if(run.length>1){stripInto(V,C,I,run,0.8,1.5,0.17,0x5e3320,6);stripInto(V,C,I,run,0.8,-1.5,0.17,0x5e3320,6);stripInto(V,C,I,run,2.2,0,0.15,0x7a4a2c,6)}run=[]};
  for(let s2=20;s2<L-20;s2+=6){const t=s2/L,w=Math.sin(t*Math.PI*2.2+ph)*amp*Math.sin(t*Math.PI)+lat;const x=a[0]+dx*s2-dz*w,z=a[1]+dz*s2+dx*w;
   if(Math.abs(x)>HALF-3||Math.abs(z)>HALF-3||!farFromBusy(x,z,M,6)||busyTrop(x,z,M)){flush();continue}run.push([x,z])}flush()});
 const m=mergedStrips(V,C,I,-2);if(m)scene.add(m)}
function buildFieldStripes(scene,M){ // ploughed furrows and crop rows on some fields: dark/light strips draped on the terrain
 if(A.winter)return buildSnowTracks(scene,M);
 const V=[],C=[],I=[];let fields=0;
 for(let fx=0;fx*68<A.SIZE;fx++)for(let fz=0;fz*58<A.SIZE;fz++){const r=((fx*73856093)^(fz*19349663))>>>0,t=r%FIELD_PAL.length;const plough=t===3||t===7,crop=t===5||t===1;if(!plough&&!crop)continue;if(fields>=26)continue;
  const x0=fx*68-HALF+5,z0=fz*58-HALF+5,x1=x0+58,z1=z0+48;if(!farFromBusy(x0+29,z0+24,M,14))continue;fields++;
  const alongX=(r>>5)&1,col=plough?0x3a2f22:0x8f8452,gap=plough?3.0:4.0,w=plough?1.2:1.1;
  const n=Math.floor((alongX?48:58)/gap);for(let k=0;k<n;k++){const o=k*gap+gap/2;
   const pts=alongX?[[x0,z0+o],[x1,z0+o]]:[[x0+o,z0],[x0+o,z1]];
   // cut the row where a road, track or water crosses it
   const seg=[];let run=[];const L=alongX?58:48;for(let s2=0;s2<=L;s2+=8){const x=alongX?x0+s2:x0+o,z=alongX?z0+o:z0+s2;if(farFromBusy(x,z,M,7)&&!A.isWater(x,z))run.push([x,z]);else{if(run.length>1)seg.push(run);run=[]}}
   if(run.length>1)seg.push(run);for(const sgm of seg)stripInto(V,C,I,sgm,w,0,0.16,col,24)}}
 const m=mergedStrips(V,C,I,-2);if(m)scene.add(m)}
function buildRibbons(scene,M){const wi=A.winter;if(M.real){buildFieldStripes(scene,M);return A.realStreets(scene,M)}if(A.tropical)return buildTropRibbons(scene,M);if(A.desert)return buildDesertRibbons(scene,M);
 for(const r of M.roads)scene.add(ribbon(r,8,(x,z)=>A.H(x,z)+0.3,A.mat(wi?0x6a5b4a:0x7e735c)));
 // wheel ruts and a grass/mud crown down every road, all in one mesh (winter: wet black ruts, a slush crown and ploughed snow banks)
 {const V=[],C=[],I=[];for(const r of M.roads){stripInto(V,C,I,r,0.9,1.75,0.38,wi?0x3a3029:0x4a3f30,8);stripInto(V,C,I,r,0.9,-1.75,0.38,wi?0x3a3029:0x4a3f30,8);
   if(wi){stripInto(V,C,I,r,0.8,0,0.37,0x8e8478,8);stripInto(V,C,I,r,1.5,4.3,0.42,0xbfc4c8,8);stripInto(V,C,I,r,1.5,-4.3,0.42,0xbfc4c8,8)}}
  const m=mergedStrips(V,C,I,-4);if(m)scene.add(m)}
 buildFieldStripes(scene,M);
 for(const P of M.ditches)scene.add(ribbon(P,1.6,(x,z)=>A.H(x,z)+0.12,A.mat(0x4e5a4c))); // dark wet bottom of the drainage ditches
 if(A.east&&M.atditch.length){const V=[],C=[],I=[];for(const P of M.atditch){let run=[];const flush=()=>{if(run.length>1){stripInto(V,C,I,run,3.2,0,0.12,wi?0x7c7f80:0x3a3024,4);stripInto(V,C,I,run,2.4,-5.6,0.2,wi?0xd4d8da:0x5e4e36,4)}run=[]}; // Kursk: the anti-tank ditch's black-earth floor and spoil bank
   for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s2=0;s2<L;s2+=4){const x=a[0]+(b[0]-a[0])*s2/L,z=a[1]+(b[1]-a[1])*s2/L;if(ditchOpen(x,z,M))flush();else run.push([x,z])}}flush()}
  const m=mergedStrips(V,C,I,-4);if(m)scene.add(m)}
 for(const r of M.rails){scene.add(ribbon(r,5,(x,z)=>A.H(x,z)+0.32,A.mat(0x5c5348)));scene.add(ribbon(r,2.2,(x,z)=>A.H(x,z)+0.4,A.mat(0x34302b)))}
 for(const b of A.bridges){const m=new T.Mesh(new T.BoxGeometry(9,0.8,24),A.mat(0x7c766a));m.position.set(b[0],A.H(b[0],b[1])-0.14,b[1]);m.rotation.y=b[2]||0;scene.add(m)}}

// ---------- static buildings batched into one mesh per 155 m tile; a tile is rebuilt when something in it breaks ----------
const TILE=155;let tiles=new Map();
function tileKey(x,z){return Math.floor((x+HALF)/TILE)*64+Math.floor((z+HALF)/TILE)}
function tileAdd(o){const k=tileKey(o.x,o.z);o.tile=k;let t=tiles.get(k);if(!t){t={list:[],mesh:null,dirty:true};tiles.set(k,t)}t.list.push(o)}
const _tm=new T.Matrix4(),_tc=new T.Color();
function bake(o){const g=o.geo,P=g.attributes.position,C=g.attributes.color,N=g.attributes.normal,n=P.count,squash=o.rubble&&o.kind!=='house'&&o.kind!=='wall',k=squash?0.55:o.cracked&&!o.stage?0.8:1,p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3),v=new T.Vector3(),nm=new T.Matrix3();
 _tm.copy(o.m4);if(squash)_tm.multiply(new T.Matrix4().makeTranslation(0,-o.hy*0.9,0)).multiply(new T.Matrix4().makeScale(1.15,0.1,1.15));nm.getNormalMatrix(_tm);
 for(let i=0,j=0;i<n;i++,j+=3){v.fromBufferAttribute(P,i).applyMatrix4(_tm);p[j]=v.x;p[j+1]=v.y;p[j+2]=v.z;v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();q[j]=v.x;q[j+1]=v.y;q[j+2]=v.z;c[j]=C.getX(i)*k;c[j+1]=C.getY(i)*k;c[j+2]=C.getZ(i)*k}
 const a=new Float32Array(n*3);if(A.LOOK){const Y0=o.y-o.hy+.3,Y1=o.y+o.hy;let lc=-1,lk=0;for(let i=0,j=0;i<n;i++,j+=3){const h=Math.round(C.getX(i)*255)<<16|Math.round(C.getY(i)*255)<<8|Math.round(C.getZ(i)*255);if(h!==lc){lc=h;lk=A.LOOK.kind(h);if(A.LOOK.kindOf)lk=A.LOOK.kindOf(o,lk,h)}a[j]=lk;a[j+1]=Math.max(0,p[j+1]-Y0);a[j+2]=o.kind==='house'&&o.roof&&o.roof.x&&Math.abs(q[j]*o.c-q[j+2]*o.s)>.9?2:Math.max(0,Y1-p[j+1])}}
 return o.wv={g,k,p,q,c,a}}
function rebuildTile(t){if(A.HEADLESS||!A.scene)return;if(t.mesh){A.scene.remove(t.mesh);t.mesh.geometry.dispose();t.mesh=null}
 const L=[];let n=0;for(const o of t.list){if(!o.geo||!(o.alive||o.rubble)||o.mesh)continue;const k=o.rubble&&o.kind!=='house'&&o.kind!=='wall'?0.55:o.cracked&&!o.stage?0.8:1,w=o.wv&&o.wv.g===o.geo&&o.wv.k===k?o.wv:bake(o);L.push(w);n+=w.p.length}if(!n){t.dirty=false;return}
 const pos=new Float32Array(n),col=new Float32Array(n),nor=new Float32Array(n),knd=new Float32Array(n);let off=0;for(const w of L){knd.set(w.a,off);pos.set(w.p,off);nor.set(w.q,off);col.set(w.c,off);off+=w.p.length}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('aK',new T.BufferAttribute(knd,3));
 t.mesh=new T.Mesh(g,A.mat(0xffffff,{vc:1}));t.mesh.castShadow=t.mesh.receiveShadow=A.shadows;if(A.LOOK&&A.LOOK.mode===2)t.mesh.renderOrder=-1;A.scene.add(t.mesh);t.dirty=false;if(A.LOOK&&A.LOOK.tile)A.LOOK.tile(t)}
A.buildTiles=function(){for(const t of tiles.values())rebuildTile(t)};
function dirty(o){const t=tiles.get(o.tile);if(t)t.dirty=true}
A.flushTiles=function(){for(const t of tiles.values())if(t.dirty)rebuildTile(t)};
A.tileCount=()=>tiles.size;
const chips=[];
function chipDecal(x,y,z,o){if(A.HEADLESS)return;if(o&&A.holeVerts&&!A.debrisOff){const H=A.holeVerts(o,x,y,z,A.rand(.6,.95),A.holeCol(o),true);if(!H)return;const q=new T.Mesh(tagK(o,vertsGeo(H),-o.hy,o.hy,2),A.mat(0xffffff,{vc:1}));q.matrixAutoUpdate=false;if(o.m4)q.matrix.copy(o.m4);else q.matrix.makeRotationY(o.yaw||0).setPosition(o.x,o.y,o.z);q.position.set(x,y,z);A.scene.add(q);chips.push(q);if(chips.length>60){const c=chips.shift();A.scene.remove(c);if(!c.matrixAutoUpdate)c.geometry.dispose()}return}const q=new T.Mesh(bgeo(),A.mat(0x3a3733));q.scale.set(A.rand(0.8,1.8),A.rand(0.8,1.6),A.rand(0.8,1.6));q.position.set(x,y,z);A.scene.add(q);chips.push(q);if(chips.length>60)A.scene.remove(chips.shift())}
// ---------- buildings: 2 destructible halves each; church is a landmark that only chips ----------
let boxGeo=null;function bgeo(){return boxGeo||(boxGeo=new T.BoxGeometry(1,1,1))}
function roofGeo(){ // gable prism: ridge along z, unit size, base at y=0, apex at y=1
 const v=[-0.5,0,-0.5, 0.5,0,-0.5, 0,1,-0.5,  0.5,0,0.5, -0.5,0,0.5, 0,1,0.5];
 const idx=[0,1,2, 3,4,5, 0,2,5, 0,5,4, 1,3,5, 1,5,2, 0,4,3, 0,3,1];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);const n=g.toNonIndexed();n.computeVertexNormals();return n}
let rg=null,rgw=null;A.baseH=baseH;
function roofGeoW(){ // same prism with outward winding, so the slopes facing you are drawn and catch the light
 const g=roofGeo(),P=g.attributes.position;for(let i=0;i<P.count;i+=3){const x=P.getX(i+1),y=P.getY(i+1),z=P.getZ(i+1);P.setXYZ(i+1,P.getX(i+2),P.getY(i+2),P.getZ(i+2));P.setXYZ(i+2,x,y,z)}g.computeVertexNormals();return g}
const hipG={};function hipGeo(e){const k=Math.round(e*50);if(hipG[k])return hipG[k];e=k/50;const v=[-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,0,1,-.5+e,0,1,.5-e],g=new T.BufferGeometry(); // the same roof with sloping ends; the ridge is shorter by e at each end
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex([0,4,1, 2,5,3, 1,4,5, 1,5,2, 3,5,4, 3,4,0]);const n=g.toNonIndexed();n.computeVertexNormals();return hipG[k]=n}
// one merged, vertex-coloured mesh per chunk: walls, roof, windows, door, chimney (cheap on phones)
function addChunk(scene,x,z,yaw,w,h,d,col,kind,hp,roof,opt){opt=opt||{};
 const y=A.H(x,z);const o=A.addSolid({x,y:y+h/2-0.3,z,hx:w/2,hy:h/2,hz:d/2,yaw,kind,hp,max:hp});
 if(roof!==undefined)o.roof={x:!!opt.ridgeX,a:(opt.ridgeX?d:w)*0.54,b:(opt.ridgeX?w:d)*0.53,h:opt.rise||h*(opt.flat?0.15:0.45)};if(opt.hip)o.roof.hip=opt.hip;
 if(!A.HEADLESS){const b=new A.GB();if(opt.plain)b.add(bgeo(),col,0,0,0,0,0,0,w,h,d);else if(!opt.bare)b.box(w,h,d,col,0,0,0);else b.add(bgeo(),col,0,0,0,0,0,0,w*.5,h*.9,d*.5);const n0=b.parts[0].attributes.position.count,m0=b.parts.length;
  if(roof!==undefined&&A.winter){const rw=(opt.ridgeX?d:w)*1.08,rd=(opt.ridgeX?w:d)*1.06;b.box((opt.ridgeX?rd:rw)+0.1,0.22,(opt.ridgeX?rw:rd)+0.1,0x3f3b38,0,h/2+0.06,0);roof=SNOWROOF[(Math.abs(Math.round(x*7+z*3)))%SNOWROOF.length]}
  o.rc=roof;if(roof!==undefined){rgw=rgw||roofGeoW();b.add(opt.hip?hipGeo(opt.hip/((opt.ridgeX?w:d)*1.06)):rgw,roof,0,h/2,0,0,opt.ridgeX?Math.PI/2:0,0,(opt.ridgeX?d:w)*1.08,opt.rise||h*(opt.flat?0.15:0.45),(opt.ridgeX?w:d)*1.06);if(opt.chimney)b.box(0.7,1.6,0.7,0x6e6660,w*0.25,h/2+h*0.3,d*0.2)}
  const ex=b=>{if(kind==='house'&&!opt.noWin){const wc=0x2a2826;const fl=h>5.5?2:1;
   for(let f=0;f<fl;f++)for(let k=-1;k<=1;k+=2){b.box(w*0.2,h*0.15,0.06,wc,k*w*0.22,-h/2+h*(fl===2?0.3+f*0.4:0.45),d/2+0.02);b.box(w*0.2,h*0.15,0.06,wc,k*w*0.22,-h/2+h*(fl===2?0.3+f*0.4:0.45),-d/2-0.02)}
   if(opt.door)b.box(w*0.18,h*0.32,0.07,0x4a3a2a,0,-h/2+h*0.16,d/2+0.03)}
  if(opt.extra)opt.extra(b,w,h,d)};ex(b);if(!opt.bare&&(kind==='house'||kind==='landmark'))o.sk={col,n0,ex}; // halls.js: what is wall, roof and extra in this drawing
  o.geo=b.mesh().geometry;o.m4=new T.Matrix4().compose(new T.Vector3(x,y+h/2-0.3,z),new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0)),new T.Vector3(1,1,1));tileAdd(o)}
 if(opt.plain&&kind==='house')o.hbx=opt.extra;if(kind==='house'&&!opt.noWin)o.dw=1;
 if(opt.door&&kind==='house')o.door=[[0,d/2,Math.max(1,Math.min(1.5,w*0.18)),Math.max(2,Math.min(2.4,h*0.32)),0x4a3a2a]]; // spawns.js: men come out here
 return o}
const SNOWROOF=[0xdfe3e6,0xd6dbdf,0xe6e8ea,0xd0d6da];
const WALLC=0x9a9282,SANDBAG=0x9c8a62,CONC=0x8c8a84,WOOD=0x6b5236;
function addWall(scene,x,z,yaw,kind){if(wetOrIce(x,z))return;if(A.tropical)return tropWall(scene,x,z,yaw,kind);if(A.desert)return desertWall(scene,x,z,yaw,kind);
 if(kind==='sand')return addChunk(scene,x,z,yaw,3,1.1,1.0,SANDBAG,'wall',420,undefined,{extra:(b,w,h,d)=>{for(let i=0;i<5;i++)b.box(w*.19,.2+.07*((i*7)%3),d*(.62+.1*((i*5)%3)),SANDBAG,-w*.4+w*.2*i,h/2+.02,(i%2?.07:-.06),0,(i%3-1)*.12,(i%2?.05:-.05))}});
 if(kind==='fence')return addChunk(scene,x,z,yaw,4,1.0,0.15,WOOD,'wall',80,undefined,{extra:(b,w,h,d)=>{b.box(0.15,h*1.2,0.2,0x4f3d29,-w/2,0,0);b.box(0.15,h*1.2,0.2,0x4f3d29,w/2,0,0)}});
 if(kind==='foxhole')return addChunk(scene,x,z,yaw,2.6,0.75,1.1,0x4f4337,'wall',300,undefined,{extra:(b,w,h,d)=>{b.box(w*1.04,0.14,d*0.9,A.winter?0xd3d8dc:0x6a5a42,0,h/2,-0.05);b.cyl(0.16,w*0.9,5,0x5a4632,0,h*0.2,d*0.5,0,0,Math.PI/2)}});
 if(kind==='sand'&&A.winter)return addChunk(scene,x,z,yaw,3,1.1,1.0,SANDBAG,'wall',420,undefined,{extra:(b,w,h,d)=>{for(let i=0;i<3;i++)b.box(w*1.02,0.04,d*1.02,0x857553,0,-h/2+h*(i+1)/3.3,0);b.box(w*0.96,0.1,d*0.9,0xd5dade,0,h/2,0)}});
 if(A.mapKey==='driel')return addChunk(scene,x,z,yaw,4,1.15,0.34,0x94614c,'wall',260,undefined,{extra:(b,w,h,d)=>{b.box(w*1.01,.1,d*1.3,0x87584a,0,h/2,0);b.box(.5,h*1.12,d*1.5,0x94614c,-w/2+.25,.03,0)}});
 return addChunk(scene,x,z,yaw,4,1.4,0.6,A.winter?0x8a8478:WALLC,'wall',320,undefined,{extra:(b,w,h,d)=>b.box(w*1.03,0.12,d*1.15,A.winter?0xd5dadd:0x857d6e,0,h/2,0)})}
A.addWall=addWall;
function wallLine(scene,x0,z0,x1,z1,kind,gapEvery){const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/(kind==='sand'?3:4))),yaw=Math.atan2(x1-x0,z1-z0)+Math.PI/2;
 for(let i=0;i<n;i++){if(gapEvery&&i%gapEvery===gapEvery-1)continue;const k=(i+0.5)/n,X=x0+(x1-x0)*k,Z=z0+(z1-z0)*k;if(kind!=='sand'&&!A.tropical&&A.mapKey!=='carentan'&&A.M&&roadGap(X,Z)<.4)continue;addWall(scene,X,Z,yaw,kind)}}
function free(x,z,r){const tmp=[];A.solidsNear(x,z,r+8,tmp);for(const o of tmp){if(Math.hypot(o.x-x,o.z-z)<r+o.r*0.8)return false}return !wetOrIce(x,z)}
const stoneCols=[0x8e877a,0x7f786c,0x9a9282,0x857f75,0xa09685,0x77716a,0x8b8273],stoneBarn=[0x847c70,0x766f65,0x8e8679];
const houseCols=[0xb8ad96,0xa89f8c,0xc4b9a0,0x9d9585,0xb3a58a,0xc2b28f,0x9f9a8e],roofCols=[0x4e4a48,0x6b4236,0x5a5550,0x73493a,0x8a4a36,0x403e3c];
// a house of 2 linked halves; style: 'town' (2 storeys), 'cottage', 'barn'
function house(scene,x,z,yaw,style,ci){if(A.east)return eastHouse(scene,x,z,yaw,style,ci);if(A.tropical)return hut(scene,x,z,yaw,style,ci);if(A.desert)return dhouse(scene,x,z,yaw,style,ci);return houseEU(scene,x,z,yaw,style,ci)}
function houseEU(scene,x,z,yaw,style,ci){const st=style||'town';const w=st==='barn'?A.rand(12,16):A.rand(7.5,11),d=st==='barn'?A.rand(8,10):A.rand(6.5,8.5),h=st==='town'?A.rand(6.2,8):st==='barn'?A.rand(5,6):A.rand(4,5);
 const col=A.winter?(st==='barn'?stoneBarn[ci%3]:stoneCols[ci%stoneCols.length]):st==='barn'?[0x8f7e66,0x7c6d58,0x9a8a70][ci%3]:houseCols[ci%houseCols.length],roof=st==='barn'?[0x5a5550,0x6b4236][ci%2]:roofCols[ci%roofCols.length];
 if(!free(x,z,Math.max(w,d)*0.55))return null;const ox=Math.cos(yaw)*w/4,oz=-Math.sin(yaw)*w/4;const op={door:1,chimney:st!=='barn'&&A.sr()<0.6,noWin:st==='barn'};
 const a=addChunk(scene,x-ox,z-oz,yaw,w/2,h,d,col,'house',st==='barn'?700:900,roof,op),b=addChunk(scene,x+ox,z+oz,yaw,w/2,h,d,col,'house',st==='barn'?700:900,roof,{door:0,noWin:st==='barn'});a.link=b;b.link=a;a.eu=b.eu={w,st};b.eub=1;return [a,b,w,d]}
function nearestRoad(x,z,roads){let best=1e9,yaw=0;for(const r of roads)for(let i=0;i<r.length-1;i++){const d=segDist(x,z,r[i][0],r[i][1],r[i+1][0],r[i+1][1]);if(d<best){best=d;yaw=Math.atan2(r[i+1][0]-r[i][0],r[i+1][1]-r[i][1])}}return [best,yaw]}
function buildTowns(scene,M){
 if(M.real)return A.realTown(scene,M);
 const roads=M.roads;let ci=0;
 // landmarks first so houses keep clear
 for(const l of M.landmarks){const [x,z,name]=l;const yaw=0.12;
  if(A.desert){desertLandmark(scene,x,z,name);continue}
  if(A.east){if(/church|cathedral|monastery|chapel|sobor/i.test(name))onionChurch(scene,x,z,yaw,ci++);else if(/elevator/i.test(name))elevator(scene,x,z,yaw);else ruin(scene,x,z,yaw,ci++,true);continue}
  if(/chapel/i.test(name)){const n=addChunk(scene,x,z,yaw,8,7,14,0xbdb4a0,'landmark',99999,0x4b4846);n.chip=true;
   const t=addChunk(scene,x,z+9,yaw,4,12,4,0xb4ab97,'landmark',99999,undefined,{extra:(b,w,h,d)=>b.add(new T.ConeGeometry(0.75,1,4),0x4b4846,0,h/2+2,0,0,Math.PI/4,0,4,4,4)});t.chip=true;
   wallLine(scene,x-14,z-12,x+14,z-12,'wall',4);wallLine(scene,x-14,z+20,x+14,z+20,'wall',4)}
  else{const nave=addChunk(scene,x,z,yaw,12,11,24,0xb7ae9a,'landmark',99999,0x4b4846,{extra:(b,w,h,d)=>{for(let i=-2;i<=2;i++){b.box(0.08,h*0.4,1.2,0x2a2826,w/2+0.02,0,i*4);b.box(0.08,h*0.4,1.2,0x2a2826,-w/2-0.02,0,i*4)}}});nave.chip=true;
   const tw=addChunk(scene,x+Math.sin(yaw)*15,z+Math.cos(yaw)*15,yaw,7,24,7,0xaea591,'landmark',99999,undefined,{extra:(b,w,h,d)=>{if(A.mapKey==='smdm'){b.cyl(3.3,4.6,8,0xb7ae9a,0,h/2+2.3,0);for(let k=0;k<8;k++){const a=k*0.785;b.box(0.9,2.8,0.12,0x2a2826,Math.sin(a)*3.25,h/2+2.4,Math.cos(a)*3.25,0,a,0)}b.cyl(3.6,0.4,8,0x8d8576,0,h/2+4.7,0);b.add(new T.SphereGeometry(1,12,5,0,6.283,0,1.571),0x5a5852,0,h/2+4.8,0,0,0,0,3.1,2.9,3.1);b.cyl(0.8,1.6,8,0xb7ae9a,0,h/2+8.3,0);b.cyl(0.95,1.3,8,0x4b4846,0,h/2+9.7,0,0,0,0,0.05)} // Sainte-Marie-du-Mont's domed octagon
    else b.add(new T.ConeGeometry(0.65,1,4),0x4b4846,0,h/2+4.5,0,0,Math.PI/4,0,7,9,7);b.box(1.6,2.2,0.1,0x2a2826,0,h*0.3,d/2+0.02)}});
   if(A.mapKey==='sme'&&!A.HEADLESS){const b=new A.GB(),P=0xe6e3d6,q=new T.SphereGeometry(1,10,4,0,6.283,0,1.25);b.add(q,P,0,-2.6,0,0.5,0,0.25,2.5,3.6,1.3);b.add(q,0xcfcab8,0.9,-3.4,0.2,0.8,0.5,-0.3,1.7,2.8,1);for(let i=0;i<5;i++)b.box(0.04,5,0.04,0xb9b4a2,-1.4+i*0.7,-4.6,0.5,0.05,0,(i-2)*0.09); // a paratrooper's canopy still caught on the belfry
    const m=b.mesh();m.material=A.mat(0xffffff,{vc:1});m.position.set(tw.x+tw.c*2.2+tw.s*4,tw.y+13.6,tw.z-tw.s*2.2+tw.c*4);m.rotation.y=yaw;A.scene.add(m);tw.rig={mesh:m,at:[2.2,13.6,4]}}
   fallable(tw,{cuts:[16,24],bell:1,avoid:[-tw.s,-tw.c],rig:tw.rig});
   // churchyard walls
   for(const sgn of[-1,1])wallLine(scene,x+sgn*14,z-16,x+sgn*14,z+12,'wall',5)}}
 if(M.fixed){let n=0;for(const q of M.fixed)house(scene,q[0]-HALF,q[1]-HALF,q[2],q[3],n++)} // real street plan: houses at fixed places
 for(const t of M.fixed?[]:M.towns){const [cx,cz,R]=t;let placed=0;const cap=Math.round(R*0.32);
  // rows of houses along each road through town, both sides, facing the street
  for(const r of roads)for(let i=0;i<r.length-1;i++){const ax=r[i][0],az=r[i][1],bx=r[i+1][0],bz=r[i+1][1];const L=Math.hypot(bx-ax,bz-az);if(L<1)continue;
   const dx=(bx-ax)/L,dz=(bz-az)/L,yaw=Math.atan2(dx,dz);
   for(let s2=4;s2<L-4;s2+=A.rand(11,15)){const px=ax+dx*s2,pz=az+dz*s2;const dc=Math.hypot(px-cx,pz-cz);if(dc>R*0.95||placed>=cap)continue;
    for(const side of[-1,1]){if(A.sr()<0.18)continue;const off=A.rand(10.5,12.5);const hx=px-dz*off*side,hz=pz+dx*off*side;
     if(nearestRoad(hx,hz,roads)[0]<8.5)continue;let ok=true;for(const p of M.points)if(Math.hypot(hx-p.x,hz-p.z)<20)ok=false;if(!ok)continue;
     const st=dc<R*0.55||A.mapKey==='khesanh'?'town':'cottage';const hh=house(scene,hx,hz,yaw+(side>0?Math.PI:0),st,ci++);if(hh){placed++;
      if(A.sr()<0.35){const bx2=hx-dz*side*(hh[3]/2+3),bz2=hz+dx*side*(hh[3]/2+3);wallLine(scene,bx2-dx*5,bz2-dz*5,bx2+dx*5,bz2+dz*5,st==='town'||A.mapKey==='hue'?'wall':'fence')}}}}}
  // fill the rest of the town area
  for(let tries=0;tries<500&&placed<cap;tries++){const ang=A.sr()*Math.PI*2,rr=Math.sqrt(A.sr())*R*0.9;const x=cx+Math.cos(ang)*rr,z=cz+Math.sin(ang)*rr;
   const [best,yaw]=nearestRoad(x,z,roads);if(best<9||best>45)continue;let ok=true;for(const p of M.points)if(Math.hypot(x-p.x,z-p.z)<20)ok=false;if(!ok)continue;
   if(house(scene,x,z,yaw,rr<R*0.5||A.mapKey==='khesanh'?'town':'cottage',ci++))placed++}}
 if(A.mapKey==='longtan'&&A.crumble)for(const o of A.solids.slice())if(o.kind==='house'&&o.alive&&!o.rubble){A.crumble.flat(o);delete o.gap;if(o.geo)o.geo=razed(o)}
 if(A.mapKey==='longtan')for(const q of[[26,34],[-34,30],[40,-36],[-40,-34]])if(hut(scene,M.points[1].x+q[0],M.points[1].z+q[1],.4,'cottage',3))break; // the rubber tapper's hut
 buildSpawnCover(scene,M);buildFeatures(scene,M);buildLandmark(scene,M)}
// spawn cover: a row of solid farm buildings and a wall in front of each HQ, so the far side can't see into the spawn
// metres from a point to the nearest road edge; below 0 is on the road
function roadGap(x,z){let g=99;for(const s of ROADS(A.M))g=Math.min(g,A.polyDist(x,z,s.pts)-s.w/2);return g}
// the nearest free place for a box that would stand on a road: first sideways, then forwards or back; the old place if there is none
A.groundK=(x,y,z)=>{try{if(A.inHouse&&A.inHouse(x,y,z))return'std';if(A.isMarsh(x,z))return'stm';const wet=/rain|monsoon/.test(A.weather&&A.weather.name||'');if(A.M&&roadGap(x,z)<.2)return A.tropical?(wet?'stm':'std'):'stv';if(wet)return'stm';return A.winter||A.desert||A.iwo||A.dday||A.beachOn&&A.M.real&&A.beachOn(A.M.real,x,z)?'std':'stg'}catch(e){return'std'}};
const _nr=[];A.offRoad=(x,z,yaw,hx,hz,max)=>{if(A.tropical||A.mapKey==='carentan'||!A.M)return[x,z];const R=Math.hypot(hx,hz),c=Math.cos(yaw),s=Math.sin(yaw),P=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)P.push([i*hx/2,j*hz/2]);
 const on=(X,Z)=>roadGap(X,Z)<R+1&&P.some(p=>roadGap(X+p[0]*c+p[1]*s,Z-p[0]*s+p[1]*c)<.3);if(max<0)return on(x,z);if(!on(x,z))return[x,z];
 const free=(X,Z)=>{if(Math.abs(X)>A.HALF-34||Math.abs(Z)>A.HALF-34||wetOrIce(X,Z)||on(X,Z))return false;A.solidsNear(X,Z,R+1,_nr);for(const o of _nr)if(o.kind!=='wall'&&P.some(p=>A.circleBox(X+p[0]*c+p[1]*s,Z-p[0]*s+p[1]*c,.6,A.H(X,Z),o)))return false;return true};
 for(let d=1;d<=max;d+=.5)for(const q of [[d,0],[-d,0],[0,-d],[0,d],[d*.7,-d*.7],[-d*.7,-d*.7]]){const X=x+q[0]*c+q[1]*s,Z=z-q[0]*s+q[1]*c;if(free(X,Z))return[X,Z]}return[x,z]};
A.onRoad=(x,z,yaw,hx,hz)=>!A.tropical&&A.mapKey!=='carentan'&&A.offRoad(x,z,yaw,hx,hz,-1)===true;
// a start has to stay hidden, so where a road runs straight into it a barricade of logs, earth and sandbags closes the view; tanks pass on both sides
function roadblock(scene,x,z,yaw){const S=A.desert?0xb59a6a:0x8f7f58,E=A.desert?0xa88d60:0x5b4c38,L=0x5a4531,c=addChunk(scene,x,z,yaw,12,3.7,4,E,'landmark',99999,undefined,{bare:1,extra:(b,w,h,d)=>{const g=bgeo(),y=-h/2,q=(k,m)=>((k*37+m*17)%10)/10-.5;
  b.add(g,E,0,y+1.1,0,0,0,0,w,2.2,d);b.add(g,E,0,y+2.5,0,0,0,0,w*.94,.9,d*.62);
  for(const s of[-1,1]){for(let k=0;k<5;k++)b.add(g,k%2?L:0x6a5239,q(k,1)*.5,y+.3+k*.46,s*(d/2+.02),0,0,q(k,2)*.02,w+.5+q(k,3),.4,.34);for(let k=0;k<6;k++)b.add(g,0x4a3827,-w/2+.5+k*(w-1)/5,y+1.35,s*(d/2+.25),s*.05,0,0,.3,2.9,.3)}
  for(let r=0;r<3;r++)for(let k=0;k<11;k++)b.add(g,(k+r)%3?S:0x7f7050,-w*.45+(k+(r%2)*.5)*w*.086,y+2.95+r*.27,q(k,r)*.3,0,q(k,r+4)*.2,0,.95,.26,1.5-r*.25)}});if(c)c.chip=true;return c}
function buildSpawnCover(scene,M){for(const k of['US','GER']){const h=M.hq[k],e=M.hq[k==='US'?'GER':'US'];const a=Math.atan2(e[0]-h[0],e[1]-h[1]);const fx=Math.sin(a),fz=Math.cos(a),rx=Math.cos(a),rz=-Math.sin(a);
  // two staggered rows with 13 m lanes: tanks drive out between them, but nothing far away can see straight in
  const spots=[[58,-26],[58,0],[58,26],[76,-13],[76,13]];spots.forEach(([dist,lat],n)=>{const x0=h[0]+fx*dist+rx*lat,z0=h[1]+fz*dist+rz*lat,[x,z]=A.offRoad(x0,z0,a,6,4,4.5);if(A.isWater(x,z))return;
   if(A.onRoad&&A.onRoad(x,z,a,6,4)&&!(A.beachOn&&A.beachOn(M.real,x,z))){roadblock(scene,x,z,a);return}if(A.beachOn&&A.beachOn(M.real,x,z)){A.realFeats.craft(x,z,a+Math.PI/2+(n%2?.12:-.08),1);return}
   if(A.desert){const c=addChunk(scene,x,z,a,12,n<3?6:5.5,8,DSPAWN[n%3],'landmark',99999,undefined,{extra:(b,w,h,d)=>flatTop(b,w,h,d,0xd8c8a6)});c.chip=true;return}
   const c=addChunk(scene,x,z,a,12,n<3?6:5.5,8,(A.tropical?[0x7d6a4a,0x6a6646,0x86724f]:[0x8f7e66,0x7c6d58,0x9a8a70])[n%3],'landmark',99999,(A.tropical?[0x7c7b74,0x6f5843]:[0x5a5550,0x6b4236])[n%2],{door:0,noWin:1});c.chip=true})}}
// ---------- tropical buildings (Khe Sanh): stilt houses, tin-roof huts, base hooches, sandbag and log bunkers, the control tower, a wrecked transport ----------
function tchunk(x,z,yaw,w,h,d,kind,hp,build,chip){const y=A.H(x,z);const o=A.addSolid({x,y:y+h/2,z,hx:w/2,hy:h/2,hz:d/2,yaw,kind,hp,max:hp});if(chip)o.chip=true;
 if(!A.HEADLESS){if(kind==='house'||kind==='landmark')o.sk={ex:b=>build(b,w,h,d,-h/2)};const b=new A.GB();build(b,w,h,d,-h/2);o.geo=b.mesh().geometry;o.m4=new T.Matrix4().compose(new T.Vector3(x,y+h/2-0.3,z),new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0)),new T.Vector3(1,1,1));tileAdd(o)}return o}
const BAMBOO=[0x9a8455,0x8c7748,0xa38d5e,0x7d6a44],THATCH=[0x8d7746,0x9b844f,0x7f6c40],TIN=[0x7f7e78,0x86664a,0x6e6d68,0x7a5a40],PLASTER=[0xb7a786,0xa99a7c,0xc2b391,0x76603f];
const BAGS=[0x8f7c55,0x6a6847,0x857150];let _ico=null,_oct=null;const ico=()=>_ico||(_ico=new T.IcosahedronGeometry(1,0)),oct=()=>_oct||(_oct=new T.OctahedronGeometry(1,0));
function stiltHalf(b,w,h,d,y0,door,wc,rc){const P=1.7;rg=rgw=rgw||roofGeoW();
 for(const sx of[-1,1])for(const sz of[-1,0,1])b.box(0.2,P,0.2,0x47372a,sx*(w/2-0.15),y0+P/2,sz*(d/2-0.15));
 b.box(w,0.18,d*1.1,0x5a4630,0,y0+P,0);b.box(w*0.98,2.2,d*0.88,wc,0,y0+P+1.2,0);
 b.box(w*0.99,0.08,d*0.89,0x5e4c30,0,y0+P+0.45,0);
 for(const sd of[-1,1])b.box(w*0.32,0.6,0.06,0x2a2016,-w*0.15,y0+P+1.3,sd*(d*0.44+0.03));
 if(door){b.box(0.9,1.7,0.06,0x2a2016,w*0.2,y0+P+1.0,d*0.44+0.04);for(const sx of[-0.35,0.35])b.box(0.08,P+0.3,0.08,0x5a4630,w*0.2+sx,y0+P/2,d*0.55+0.6,-0.4,0,0)}
 b.add(rg,rc,0,y0+P+2.3,0,0,Math.PI/2,0,d*1.45,2.4,w*1.04)}
function tinHalf(b,w,h,d,y0,door,wc,rc){rg=rgw=rgw||roofGeoW();b.box(w,2.7,d,wc,0,y0+1.35,0);b.box(w*1.01,0.35,d*1.01,0x6a5a48,0,y0+0.17,0);
 for(const sd of[-1,1])b.box(w*0.28,0.8,0.06,0x24201a,-w*0.18,y0+1.6,sd*(d/2+0.02));if(door)b.box(1.0,2.0,0.06,0x3a2c1e,w*0.18,y0+1.0,d/2+0.03);
 b.add(rg,rc,0,y0+2.7,0,0,Math.PI/2,0,d*1.25,1.1,w*1.05);for(const sx of[-1,1])b.box(0.14,2.5,0.14,0x4a3a28,sx*w*0.4,y0+1.25,d/2+1.1);b.box(w*1.02,0.08,1.5,rc,0,y0+2.55,d/2+0.75,0.18,0,0)}
function hoochHalf(b,w,h,d,y0,door,wc,rc){rg=rgw=rgw||roofGeoW();b.box(w,2.6,d,0x9a8964,0,y0+1.3,0);b.box(w*1.0+0.12,0.5,d*1.01+0.04,0x34352e,0,y0+1.85,0);
 b.box(w*1.05,1.2,d*1.1,BAGS[0],0,y0+0.6,0);b.box(w*1.06,0.06,d*1.11,0x6e5f40,0,y0+0.62,0);if(door)b.box(1.0,2.0,0.06,0x3a3226,w*0.25,y0+1.0,d*0.55+0.03);
 b.add(rg,rc,0,y0+2.6,0,0,Math.PI/2,0,d*1.18,0.9,w*1.04)}
function hut(scene,x,z,yaw,style,ci){if(A.isMarsh(x,z))return null;const st=style||'cottage',HU=A.mapKey==='hue',KS=A.mapKey==='khesanh';
 if(HU&&st==='town'&&ci%5<3&&A.townHouse){const w=A.rand(8.5,11.5),d=A.rand(7,8.5);if(!free(x,z,w*0.6))return null;const o=A.townHouse(x,z,yaw,w,d,ci%10===1?3:2,ci%10===6?2:ci%4===1);return [o,o,w,d]}
 const TH=A.mapKey==='thanhhoa',v=(HU||TH)&&st!=='hooch'||(KS||A.mapKey==='dakto')&&st==='town'?'tin':KS&&st==='cottage'?'stilt':st==='hooch'?'hooch':st==='town'?(ci%3===0?'stilt':'tin'):st==='barn'?'tin':(ci%4===3?'tin':'stilt');
 const w=v==='hooch'?A.rand(10,12):v==='tin'?A.rand(8,10.5):A.rand(7,9),d=v==='hooch'?A.rand(5,5.8):A.rand(5.2,6.6),h=v==='stilt'?6.4:v==='tin'?3.8:3.5;
 if(!free(x,z,Math.max(w,d)*0.55)||KS&&v==='tin'&&z<120)return null;const ox=Math.cos(yaw)*w/4,oz=-Math.sin(yaw)*w/4;
 const wc=v==='stilt'?BAMBOO[ci%4]:PLASTER[ci%4],rc=TH&&v==='tin'&&ci%2?THATCH[ci%3]:(HU||TH)&&v==='tin'&&ci%3?[0x8f5946,0x9a614b,0x7d4d3a][ci%3]:v==='stilt'?(ci%3===2&&!KS?TIN[ci%4]:THATCH[ci%3]):v==='hooch'?TIN[ci%2?2:0]:TIN[ci%4];const fn=v==='stilt'?stiltHalf:v==='tin'?tinHalf:hoochHalf;
 const a=tchunk(x-ox,z-oz,yaw,w/2,h,d,'house',v==='hooch'?800:600,(b,ww,hh,dd,y0)=>fn(b,ww,hh,dd,y0,true,wc,rc)),bb=tchunk(x+ox,z+oz,yaw,w/2,h,d,'house',v==='hooch'?800:600,(b,ww,hh,dd,y0)=>fn(b,ww,hh,dd,y0,false,wc,rc));
 a.link=bb;bb.link=a;if(v!=='stilt'){a.style=bb.style=v;a.half=-1;bb.half=1}if(v==='stilt')a.gap=bb.gap=1.7;a.door=[v==='stilt'?[w*0.1,d*0.44,0.9,1.7,0x5a4630,1.7]:v==='tin'?[w*0.09,d/2,1,2,0x3a2c1e]:[w*0.125,d*0.55,1,2,0x3a3226]];return [a,bb,w,d]}
function razed(o){const h0=o.h0||o.hy,y=-h0+.3,hx=o.hx,hz=o.hz,b=new A.GB();let k=0;const r=(a,c)=>{const v=Math.sin(o.x*12.99+o.z*78.2+(++k)*37.7)*43758.5;return a+(c-a)*(v-Math.floor(v))};
 const n=6,m=5,g=[],p=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/m*2-1,e=Math.max(Math.abs(u),Math.abs(v));g.push([u*hx*(e>.99?1.25:1.02)+r(-.3,.3),y+(e>.99?-.25:(1-e*e)*.55+r(0,.3)),v*hz*(e>.99?1.2:1.02)+r(-.3,.3)])}
 const q=(i,j)=>g[j*(n+1)+i];for(let j=0;j<m;j++)for(let i=0;i<n;i++)p.push(...q(i,j),...q(i,j+1),...q(i+1,j),...q(i+1,j),...q(i,j+1),...q(i+1,j+1));const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.computeVertexNormals();b.add(G,0x5e3a22,0,0,0);
 const B=(c,x,yy,z,rx,ry,rz,w,h,d)=>b.add(bgeo(),c,x,y+yy,z,rx,ry,rz,w,h,d);
 for(const s of[-1,1])for(const t of[-1,1])if(r(0,1)<.8){const h=r(.5,2.3);B(0x14110d,s*hx*.86,h/2,t*hz*.84,r(-.12,.12),0,r(-.12,.12),.17,h,.17)} // charred posts
 B(0x5e3a22,r(-.3,.3)*hx,.35,-hz*.86,0,r(-.05,.05),0,hx*r(.7,1.2),r(.7,1.1),.3);B(0x76603f,hx*.86,.3,r(-.2,.3)*hz,0,0,0,.28,r(.6,1),hz*r(.5,.9)); // stumps of mud and plaster wall, still in line
 B(0x14110d,r(-.3,.3)*hx,.72,r(-.3,.3)*hz,r(-.15,.15),r(0,3),r(-.2,.2),.16,.16,r(2.4,3.8));B(0x14110d,r(-.4,.4)*hx,.6,r(-.4,.4)*hz,r(-.2,.2),r(0,3),r(-.2,.2),.13,.13,r(1.6,3));
 for(let i=0;i<2;i++)B(i?0x7a5a40:0x6e6d68,r(-.7,.7)*hx,.55,r(-.7,.7)*hz,r(-.3,.3),r(0,3),r(-.3,.3),r(1,1.7),.04,r(.7,1));for(let i=0;i<7;i++)B(0x8f5946,r(-.9,.9)*hx,r(.35,.6),r(-.9,.9)*hz,r(-.5,.5),r(0,3),r(-.5,.5),r(.25,.5),.06,r(.2,.4));
 const BL=new T.BufferGeometry();BL.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,-.1,0,0,-.62,1,0,-.2,0,0,.2,0,0,.05,1.15,0,.1,0,0,.5,0,0,.7,.85,0],3));BL.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3));for(let i=0;i<16;i++){const a=r(0,3.1),x=r(-1.15,1.15)*hx,z=r(-1.15,1.15)*hz,h=r(.3,.7),c=i%3?0x66733a:0x76803f;for(const e of[0,1.3])for(const s of[0,Math.PI])b.add(BL,c,x,y+.22,z,0,a+e+s,0,r(.35,.6),h,1)}
 return b.mesh().geometry}
function tropWall(scene,x,z,yaw,kind){
 if(A.mapKey==='hue'&&(kind==='wall'||kind==='fence'))return addChunk(scene,x,z,yaw,4,1.95,.36,0xb9b6ac,'wall',260,undefined,{extra:(b,w,h,d)=>{b.box(w*1.01,.16,d*1.5,0x8c8a84,0,h/2,0);b.box(w*1.01,.42,d*1.25,0x77736a,0,-h/2+.3,0);b.box(.42,h*1.06,d*1.5,0xa99a7c,-w/2+.2,.05,0)}}); // old plastered garden walls, higher than a man (hue-6)
 if(kind==='wall'){for(const t of A.M.towns)if(Math.hypot(x-t[0],z-t[1])<t[2])kind='fence'}
 if(kind==='fence')return addChunk(scene,x,z,yaw,4,1.1,0.15,0x8a7a4a,'wall',60,undefined,{extra:(b,w,h,d)=>{for(const k of[-0.5,0,0.5])b.box(0.12,h*1.25,0.18,0x5d4f30,k*w,0,0);b.box(w,0.08,0.2,0x6e5f38,0,h*0.3,0)}});
 if(kind==='foxhole'||kind==='pit')return addChunk(scene,x,z,yaw,2.6,0.6,1.2,0x5e3a22,'wall',300,undefined,{extra:(b,w,h,d)=>{b.box(w*1.06,0.16,d*0.9,0x7a4628,0,h/2,-0.05);b.box(w*0.6,0.2,0.5,0x3f5626,0.3,h/2+0.12,-0.2)}});
 const c=BAGS[Math.abs(Math.round(x*3+z*7))%3];return addChunk(scene,x,z,yaw,3,1.1,1.0,c,'wall',420,undefined,{extra:(b,w,h,d)=>b.box(w*1.02,0.05,d*1.02,0x5e5238,0,0.05,0)})}
function berm(x,z,yaw){if(wetOrIce(x,z)||!free(x,z,3.5))return;return addChunk(null,x,z,yaw,6,0.95,1.5,BAGS[Math.abs(Math.round(x+z))%3],'wall',520,undefined,{extra:(b,w,h,d)=>{b.box(w*1.02,0.05,d*1.02,0x5e5238,0,0,0);b.box(w*0.9,0.3,d*0.7,0x7a4628,0,h/2+0.1,0)}})}
function usBunker(x,z,yaw){if(!free(x,z,5))return;return tchunk(x,z,yaw,7,2.6,6,'bunker',3600,(b,w,h,d,y0)=>{b.box(w,h*0.9,d,0x6b5a3e,0,y0+h*0.45,0);
 for(let i=0;i<4;i++){const k=1-i*0.035;b.box(w*1.02*k,0.36,d*1.03*k,i%2?BAGS[0]:BAGS[1],0,y0+0.25+i*0.52,0)}
 b.box(w*1.05,0.3,d*1.05,0x5d4a32,0,y0+h-0.15,0);b.box(w*0.95,0.38,d*0.95,BAGS[2],0,y0+h+0.15,0);b.box(w*0.7,0.3,d*0.6,BAGS[1],0,y0+h+0.45,0);
 b.box(w*0.6,0.28,0.08,0x14110d,0,y0+h*0.62,d/2+0.05);b.box(1.0,1.6,0.08,0x14110d,w*0.3,y0+0.8,-d/2-0.05)})}
function nvaBunker(x,z,yaw){if(!free(x,z,4.5))return;return tchunk(x,z,yaw,6,1.7,5,'bunker',3000,(b,w,h,d,y0)=>{b.box(w,h,d,0x5f3c24,0,y0+h/2,0);
 for(let k=-2;k<=2;k++)b.cyl(0.2,w*1.1,5,0x4c3a26,0,y0+h-0.05,k*0.85,0,0,Math.PI/2);b.box(w*0.9,0.25,d*0.8,0x3f5626,0,y0+h+0.2,0);
 b.add(ico(),0x3a5224,-w*0.3,y0+h+0.4,0.6,0,0,0,1.2,0.5,1.1);b.add(ico(),0x4a6230,w*0.25,y0+h+0.35,-0.5,0,0.6,0,1.0,0.45,1.0);b.box(w*0.55,0.25,0.08,0x0f0c09,0,y0+h*0.55,d/2+0.05)})}
function tower(x,z,yaw){if(!free(x,z,4))return;return tchunk(x,z,yaw,4.5,11,4.5,'house',1100,(b,w,h,d,y0)=>{
 for(const sx of[-1,1])for(const sz of[-1,1]){b.box(0.3,8.2,0.3,0x5a4630,sx*1.9,y0+4.1,sz*1.9);b.box(0.12,0.12,5.4,0x5a4630,sx*1.9,y0+4,0,0.95,0,0);b.box(5.4,0.12,0.12,0x5a4630,0,y0+4,sz*1.9,0,0,0.95)}
 b.box(4.4,2.4,4.4,0x8d7d5e,0,y0+9.3,0);b.box(4.46,0.9,4.46,0x23231e,0,y0+9.7,0);b.box(5.3,0.22,5.3,TIN[0],0,y0+10.6,0);b.box(4.9,1.1,4.9,BAGS[0],0,y0+0.55,0);
 b.cyl(0.05,3,4,0x30302c,1.6,y0+12.1,1.6)})}
function wreck(x,z,yaw){return tchunk(x,z,yaw,5,4.5,28,'landmark',99999,(b,w,h,d,y0)=>{const G=0x7d807a,B=0x2e2d2a;
 b.cyl(2.2,22,8,G,0,y0+2.3,-2,Math.PI/2,0,0);b.cyl(2.25,7,8,B,0,y0+2.3,2.5,Math.PI/2,0,0);b.cyl(2.2,4,8,0x6f726c,0,y0+2.3,11,Math.PI/2,0,0,1.0);
 b.box(0.3,5,4,G,0,y0+5.6,-11.5);b.box(11,0.25,3,G,0,y0+3.9,-12,0,0,0.05);b.box(16,0.5,4.4,0x6c6f69,-9.5,y0+3.0,1.5,0,0,0.16);b.box(4,0.5,4.4,B,4.4,y0+4.1,1.5);
 for(const ex of[-6,-12])b.cyl(0.8,3.5,6,0x3a3a36,ex,y0+3.4+ex*0.16,3.6,Math.PI/2,0,0);b.box(3.2,1.2,0.2,0x1a1a18,1.4,y0+2.6,-6.5,0,0.2,0)},true)}
function revet(x,z,yaw){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 wallLine(null,x-ex*8-fx*7,z-ez*8-fz*7,x+ex*8-fx*7,z+ez*8-fz*7,'sand');for(const s2 of[-1,1])wallLine(null,x+ex*s2*8-fx*7,z+ez*s2*8-fz*7,x+ex*s2*8+fx*5,z+ez*s2*8+fz*5,'sand')}
function rock(x,z){if(!free(x,z,3))return;const w=A.rand(2.5,5),h=A.rand(1.6,3.2),d=A.rand(2.5,4.5);tchunk(x,z,A.rand(0,3),w,h,d,'bunker',4000,(b,ww,hh,dd,y0)=>{b.add(ico(),0x86685a,0,y0+hh*0.45,0,0.3,0.5,0,ww*0.6,hh*0.6,dd*0.6);b.add(oct(),0x7a5c4c,ww*0.2,y0+hh*0.7,0,0,0.4,0.2,ww*0.35,hh*0.4,dd*0.35)})}
function ring(cx,cz,r,n,a0,fn){for(let k=0;k<n;k++){const a=a0+k/n*Math.PI*2;fn(cx+Math.cos(a)*r,cz+Math.sin(a)*r,a)}}
function visMesh(scene,x,y,z,yaw,build){if(A.HEADLESS||!scene)return;const b=new A.GB();build(b);const m=b.mesh();m.position.set(x,y,z);m.rotation.y=yaw;scene.add(m)}
// later Vietnam maps (Hue Outskirts, Dak To, Thanh Hoa Bridge): pagoda, imperial tomb, citadel wall, cathedral, steel truss bridge, rail yard, AA pits
function tropMore(scene,n,x,z,M,ci,yaw){
 if(/pagoda/.test(n)){tchunk(x,z,0.3,7,22,7,'landmark',99999,(b,w,h,d,y0)=>{for(let k=0;k<7;k++){const s2=6.4-k*0.62,yy=y0+k*3.05;b.box(s2,2.6,s2,k%2?0xd8cfb4:0xcdbf9e,0,yy+1.3,0);b.box(s2+1.6,0.35,s2+1.6,0x6a4a34,0,yy+2.75,0)}b.cyl(0.25,2,6,0xb89a50,0,y0+22,0)});
  for(const s2 of[-1,1])hut(scene,x+s2*20,z+14,0.3,'cottage',ci+s2);ring(x,z,14,6,0.3,(px,pz,a)=>addWall(scene,px,pz,a+Math.PI/2,'wall'));return true}
 if(/tomb/.test(n)){const H=13;for(const [ax,az,bx,bz] of[[-H,-H,H,-H],[H,-H,H,H],[H,H,-H,H]])wallLine(scene,x+ax,z+az,x+bx,z+bz,'wall');
  wallLine(scene,x-H,z+H,x-H,z-4,'wall');tchunk(x,z,0,8,5.5,6,'landmark',99999,(b,w,h,d,y0)=>{b.box(w,1,d,0x8d8878,0,y0+0.5,0);for(const sx of[-1,1])for(const sz of[-1,1])b.box(0.5,3.6,0.5,0x7a2a20,sx*3.4,y0+2.8,sz*2.4);
   b.box(w+1.4,0.5,d+1.4,0x5a5248,0,y0+4.8,0);b.box(w*0.7,0.6,d*0.6,0x4a4440,0,y0+5.3,0)});for(let k=-1;k<=1;k+=2)tchunk(x+k*5,z-H-8,0,1.2,2.2,1.2,'bunker',4000,(b,w,h,d,y0)=>b.box(w,h,d,0x9a9484,0,y0+h/2,0));return true}
 if(/citadel/.test(n)){// thick brick-faced wall along x with a gate gap where the road goes through
  for(let k=-6;k<=6;k++){if(Math.abs(k)<1)continue;const px=x+k*18;tchunk(px,z,0,18,6,6,'landmark',99999,(b,w,h,d,y0)=>{b.box(w,h,d,0x6e5a46,0,y0+h/2,0);b.box(w,0.8,d*0.4,0x584636,0,y0+h+0.4,-d*0.3);for(let i=-2;i<=2;i++)b.box(1.6,0.9,0.9,0x584636,i*3.6,y0+h+0.45,d*0.3)})}
  return true}
 if(/cathedral|church/.test(n)){const n0=A.solids.length;addChunk(scene,x,z,0.05,14,11,26,0xc9bfae,'landmark',99999,0x6e3a2a,{door:1,extra:(b,w,h,d)=>{const C=new T.CircleGeometry(.5,12,0,Math.PI);for(const s of[-1,1]){for(let k=0;k<5;k++){const q=-d/2+d*(k+.5)/5,x=s*(w/2+.04);b.box(.08,4,2.1,0xe3dccb,x,1.3,q);b.add(C,0xe3dccb,x+s*.05,3.3,q,0,s*Math.PI/2,0,2.1,2.1,1);b.box(.1,3.9,1.5,0x5f7f78,x+s*.03,1.25,q);b.add(C,0x5f7f78,x+s*.09,3.2,q,0,s*Math.PI/2,0,1.5,1.5,1);for(let i=0;i<7;i++)b.box(.12,.07,1.5,0x3d4f4a,x+s*.04,-.45+i*.52,q);b.box(.5,h*.94,.6,0xe3dccb,s*(w/2+.1),-.2,q-d/10)}b.box(.3,.35,d*1.02,0xe3dccb,s*(w/2+.1),h/2-.5,0)}}});fallable(tchunk(x,z-17,0.05,7,26,7,'landmark',99999,(b,w,h,d,y0)=>{b.box(w,h,d,0xc6bba8,0,y0+h/2,0);b.add(new T.ConeGeometry(0.68,1,4),0x6e3a2a,0,y0+h+3.4,0,0,Math.PI/4,0,7,7,7);for(const y of[8.5,17,25.6])b.box(w*1.06,0.45,d*1.06,0xaea38f,0,y0+y,0);for(const s of[-1,1]){b.box(1.8,4,0.1,0x2a2622,0,y0+21,s*(d/2+0.03));b.box(0.1,4,1.8,0x2a2622,s*(w/2+0.03),y0+21,0);b.box(1.3,3,0.1,0x2a2622,0,y0+12.5,s*(d/2+0.03))}b.box(0.16,2.4,0.16,0xd8cfb8,0,y0+h+8,0);b.box(1.2,0.16,0.16,0xd8cfb8,0,y0+h+8.3,0)}),{stump:9,cuts:[17,26],bell:1,col:0xc6bba8,avoid:[Math.sin(0.05),Math.cos(0.05)]});if(A.halls)A.halls.pend.push(['cath',A.solids.slice(n0)]);return true}
 if(/dragon|truss/.test(n)){let bb=null,bd=1e9;for(const b of A.bridges){const dd=Math.hypot(b[0]-x,b[1]-z);if(dd<bd){bd=dd;bb=b}}if(!bb)return true;
  const by=A.H(bb[0],bb[1])+0.7,br=bb[2]||0,G=0x4e524c;visMesh(scene,bb[0],by,bb[1],br,b=>{for(const sx of[-1,1])b.box(0.5,0.6,30,G,sx*5.2,0.3,0);for(const sz of[-1,1])b.box(12,9,3,0x6a665c,0,-4,sz*15.5)}); // piers and deck beams stay; the truss above them comes down
  {const mk=sx=>A.addSolid({x:bb[0]+Math.cos(br)*sx*5.2,y:by+6.6,z:bb[1]-Math.sin(br)*sx*5.2,hx:0.35,hy:3.7,hz:15,yaw:br,kind:'landmark',hp:99999,max:99999}),L=mk(-1),R=mk(1); // hung clear of the deck, so tanks still cross under it
   if(!A.HEADLESS){const b=new A.GB(),hh=z=>10.4-Math.abs(z)*0.16;for(const sx of[-1,1]){const X=sx*5.2;for(let k=-3;k<=3;k++){const z=k*4.8,h=hh(z);b.box(0.45,h,0.45,G,X,h/2+0.5,z);if(k<3){const h1=hh(z+4.8),a=k%2?0.5:h+0.4,c=k%2?h1+0.4:0.5;b.box(0.32,Math.hypot(c-a,4.8),0.32,G,X,(a+c)/2,z+2.4,Math.atan2(4.8,c-a),0,0);b.box(0.5,0.5,Math.hypot(h1-h,4.8)+0.1,G,X,(h+h1)/2+0.4,z+2.4,-Math.atan2(h1-h,4.8),0,0)}}}
    for(let k=-3;k<=3;k++){const h=hh(k*4.8);b.box(10.6,0.4,0.4,G,0,h+0.4,k*4.8);if(k<3)for(const s of[-1,1])b.box(0.2,0.2,11.4,G,0,hh(k*4.8+2.4)+0.4,k*4.8+2.4,0,s*1.14,0)}
    L.geo=b.mesh().geometry;L.m4=new T.Matrix4().compose(new T.Vector3(bb[0],by,bb[1]),new T.Quaternion().setFromEuler(new T.Euler(0,br,0)),new T.Vector3(1,1,1));tileAdd(L)}
   fallable(L,{x:bb[0],z:bb[1],h:0,base:by,stump:0,cuts:[],zs:[-4.8,4.8],mat:'steel',hp:10000,ex:5.2,ez:15,axis:'x',also:R,kick:3})}
  for(const s2 of[-1,1]){const a=(bb[2]||0),fx=Math.sin(a),fz=Math.cos(a);ring(bb[0]+fx*s2*40+fz*22,bb[1]+fz*s2*40-fx*22,7,6,0,(px,pz,q)=>{if(free(px,pz,1.6))addWall(scene,px,pz,q+Math.PI/2,'pit')})}return true}
 if(/yard|station|depot/.test(n)){let best=null;for(const r of M.rails)for(let k=0;k<r.length-1;k++){const d=segDist(x,z,r[k][0],r[k][1],r[k+1][0],r[k+1][1]);if(!best||d<best.d)best={d,a:r[k],b:r[k+1]}}
  if(best){const L=Math.hypot(best.b[0]-best.a[0],best.b[1]-best.a[1]),ux=(best.b[0]-best.a[0])/L,uz=(best.b[1]-best.a[1])/L,ay=Math.atan2(ux,uz);let t=A.clamp((x-best.a[0])*ux+(z-best.a[1])*uz,0,L);
   for(let k=-2;k<=2;k++){const px=best.a[0]+ux*(t+k*15)-uz*9,pz=best.a[1]+uz*(t+k*15)+ux*9;if(free(px,pz,4))tchunk(px,pz,ay,3,3.6,12,'bunker',3000,(b,w,h,d,y0)=>{b.box(w,h*0.78,d,[0x5a3a2a,0x4d4a3e,0x6a4a30][Math.abs(k)%3],0,y0+h*0.6,0);for(const sz of[-1,1])b.box(w*0.9,0.7,1.6,0x222220,0,y0+0.35,sz*d*0.32)})}
   hut(scene,x-uz*-22,z+ux*-22,ay,'barn',ci)}return true}
 if(/aa |anti-air|flak/.test(n)){ring(x,z,16,3,yaw,(px,pz,a)=>{ring(px,pz,4.5,7,a,(qx,qz,q)=>{if(free(qx,qz,1.6))addWall(scene,qx,qz,q+Math.PI/2,'pit')});visMesh(scene,px,A.H(px,pz)+0.2,pz,a,b=>{b.box(1.6,0.8,1.6,0x3e4434,0,0.4,0);b.cyl(0.12,4,6,0x2a2c26,0,1.8,1.2,Math.PI/2-0.8,0,0);b.cyl(0.12,4,6,0x2a2c26,0.4,1.8,1.2,Math.PI/2-0.8,0,0)})});return true}
 if(/crash|wrecked|c-130/.test(n)){wreck(x,z,yaw);for(let k=0;k<5;k++)rock(x+A.rand(-24,24),z+A.rand(-24,24));return true}
 return false}
function tropFeature(scene,name,x,z,M,ci){const n=name.toLowerCase();const yaw=A.sr()*Math.PI;
 if(tropMore(scene,n,x,z,M,ci,yaw))return;
 if(/airstrip/.test(n)){const sp=M.airstrips[0];if(!sp)return;const ay=Math.atan2(sp[2]-sp[0],sp[3]-sp[1]);const ux=Math.sin(ay),uz=Math.cos(ay);
  for(const o of[-170,-60,60,170])revet(x+ux*o,z+uz*o,ay+Math.PI/2);wreck(x-ux*115+uz*6,z-uz*115-ux*6,ay+0.3);return}
 if(/ammo/.test(n)){for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){const px=x+i*20,pz=z-j*18;if(free(px,pz,3))crates(scene,px,pz,0);revet(px,pz,0)}return}
 if(/tower/.test(n)){if(/^khesanh/.test(A.mapKey))lmControl(x,z,0.1);else tower(x,z,0.1);hut(scene,x+16,z+2,0.1,'hooch',1);hut(scene,x-16,z-4,0.1,'hooch',2);ring(x,z,9,5,0.4,(px,pz,a)=>addWall(scene,px,pz,a+Math.PI/2,'sand'));return}
 if(/plantation/.test(n)){let w=150;for(const p of M.plantations)if(Math.hypot(p[0]-x,p[1]-z)<20)w=p[2];const vx=x-w/2-18,vz=z+6;
  houseEU(scene,vx,vz,Math.PI/2,'town',4);hut(scene,vx-4,vz+22,0,'barn',7);wallLine(scene,vx-14,vz-16,vx+14,vz-16,'fence',3);return}
 if(/bru|hamlet/.test(n)){ring(x,z,24,6,yaw,(px,pz,a)=>hut(scene,px,pz,a+Math.PI/2,'cottage',ci+Math.round(a*3)));return}
 if(/hill 9|hill 8/.test(n)){ring(x,z,24,4,yaw,(px,pz,a)=>nvaBunker(px,pz,a+Math.PI/2));ring(x,z,36,9,yaw+0.3,(px,pz,a)=>{if(free(px,pz,1.6))addWall(scene,px,pz,a+Math.PI/2,'pit')});return}
 if(/quarry/.test(n)){for(let k=0;k<9;k++)rock(x+A.rand(-26,26),z+A.rand(-26,26));usBunker(x+18,z+22,0.5);return}
 if(/hill/.test(n)){ring(x,z,22,3,yaw,(px,pz,a)=>usBunker(px,pz,a+Math.PI/2));hut(scene,x+4,z-6,yaw,'hooch',3);return}
 if(/lang vei|road/.test(n)){hut(scene,x,z-22,0.1,'barn',ci);hut(scene,x+18,z+24,0.2,'cottage',ci+1);for(const s2 of[-1,1])wallLine(scene,x+s2*8-6,z+4,x+s2*8+6,z+4,'sand');return}}
function tropFeatures(scene,M){let ci=10;
 for(const p of M.pois)tropFeature(scene,p[2],p[0],p[1],M,ci+=3);
 // trench lines: a sandbag berm on the outside every other 6 m, and a bunker on the inside every ~75 m (US near the base, log bunkers on the NVA hills)
 for(const t of M.trenches){let cen=null,bd=1e9;for(const q of M.clearings){let dd=0;for(const p of t)dd+=Math.hypot(p[0]-q[0],p[1]-q[1]);if(dd<bd){bd=dd;cen=q}}
  const us=Math.hypot(t[0][0]-M.hq.US[0],t[0][1]-M.hq.US[1])<Math.hypot(t[0][0]-M.hq.GER[0],t[0][1]-M.hq.GER[1]);let acc=6,bk=30;
  for(let i=0;i<t.length-1;i++){const a=t[i],b=t[i+1];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,yaw=Math.atan2(dx,dz)+Math.PI/2;
   for(;acc<L;acc+=12){const x=a[0]+dx*acc,z=a[1]+dz*acc;let nx=-dz,nz=dx;if(cen&&((cen[0]-x)*nx+(cen[1]-z)*nz)>0){nx=-nx;nz=-nz}
    if(nearestRoad(x+nx*3.4,z+nz*3.4,M.roads)[0]>8)berm(x+nx*3.4,z+nz*3.4,yaw);
    bk-=12;if(bk<=0&&nearestRoad(x-nx*9,z-nz*9,M.roads)[0]>10){bk=75;(us?usBunker:nvaBunker)(x-nx*9,z-nz*9,yaw)}}
   acc-=L}}
 {const us=M.hq.US,ge=M.hq.GER;let placed=0;for(let tries=0;tries<400&&placed<34;tries++){const q=M.clearings[Math.floor(A.sr()*3)];if(!q)break;const a=A.sr()*6.283,r=Math.sqrt(A.sr())*q[2]*0.85;const x=q[0]+Math.cos(a)*r,z=q[1]+Math.sin(a)*r;
   if(Math.hypot(x-us[0],z-us[1])<95||busyTrop(x,z,M)||nearestRoad(x,z,M.roads)[0]<12)continue;let ok=true;for(const p of M.points)if(Math.hypot(x-p.x,z-p.z)<34)ok=false;for(const sp of M.airstrips)if(segDist(x,z,sp[0],sp[1],sp[2],sp[3])<sp[4]/2+14)ok=false;for(const t of M.trenches)if(polyDist(x,z,t)<14)ok=false;if(!ok)continue;
   const k=A.sr(),yaw=Math.round(A.sr()*2)*Math.PI/2+A.rand(-0.08,0.08);if(k<0.5){if(hut(scene,x,z,yaw,'hooch',placed))placed++}else if(k<0.72){if(usBunker(x,z,yaw))placed++}else if(free(x,z,6)){crates(scene,x,z,yaw);revet(x,z,yaw);placed++}}}
 M.points.forEach((p,i)=>{const n=p.name.toLowerCase();
  if(/combat base|airfield|firebase/.test(n)){hut(scene,p.x-38,p.z-30,0.1,'hooch',1);hut(scene,p.x+40,p.z-28,0.05,'hooch',2);usBunker(p.x+30,p.z+30,0.2);usBunker(p.x-34,p.z+26,-0.1);tower(p.x+62,p.z+8,0)}
  else if(/bridge/.test(n)){let bb=null,bd=1e9;for(const b of A.bridges){const dd=Math.hypot(b[0]-p.x,b[1]-p.z);if(dd<bd){bd=dd;bb=b}}
   if(bb){const a=Math.atan2(bb[0]-p.x,bb[1]-p.z);usBunker(p.x+Math.sin(a)*34+Math.cos(a)*14,p.z+Math.cos(a)*34-Math.sin(a)*14,a)}hut(scene,p.x+26,p.z-34,0.4,'barn',5)}
  else if(/hill/.test(n)){ring(p.x,p.z,32,3,0.5,(px,pz,a)=>nvaBunker(px,pz,a+Math.PI/2));ring(p.x,p.z,42,8,0.2,(px,pz,a)=>{if(free(px,pz,1.6))addWall(scene,px,pz,a+Math.PI/2,'pit')})}
  for(let k=0;k<3;k++){const a=k*2.1+i;const r=30;const sx=p.x+Math.cos(a)*r,sz=p.z+Math.sin(a)*r;if(free(sx,sz,3))wallLine(scene,sx-Math.sin(a)*4,sz+Math.cos(a)*4,sx+Math.sin(a)*4,sz-Math.cos(a)*4,'sand')}})}
// ---------- named places: each gets cover that reads like the spot on the HLL map (our own take) ----------
function ardFarm(scene,x,z,yaw,ci){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 // long stone farmhouse with the byre under the same roof (Ardennes style): 2 linked halves, continuous ridge
 if(free(x,z,12)){const L=A.rand(22,27),D=A.rand(8.5,10),H=A.rand(5.5,6.5),c1=stoneCols[ci%stoneCols.length],c2=stoneBarn[ci%3];
  const a=addChunk(scene,x-ex*L/4,z-ez*L/4,yaw,L/2,H,D,c1,'house',900,0x403e3c,{door:1,chimney:1,ridgeX:1}),
   b=addChunk(scene,x+ex*L/4,z+ez*L/4,yaw,L/2,H,D,c2,'house',800,0x403e3c,{noWin:1,ridgeX:1,extra:(g,w,h,d)=>g.box(w*0.42,h*0.55,0.08,0x4a3a2a,0,-h*0.2,d/2+0.03)});a.link=b;b.link=a}
 house(scene,x-ex*6+fx*17,z-ez*6+fz*17,yaw+Math.PI/2,'barn',ci+1);
 wallLine(scene,x-ex*20-fx*12,z-ez*20-fz*12,x+ex*22-fx*12,z+ez*22-fz*12,'wall',4);wallLine(scene,x+ex*22-fx*12,z+ez*22-fz*12,x+ex*22+fx*20,z+ez*22+fz*20,'fence',4);
 for(let i=0;i<4;i++){const hx=x+ex*12+fx*A.rand(4,14)+ex*A.rand(-4,4),hz=z+ez*12+fz*A.rand(4,14)+ez*A.rand(-4,4);if(free(hx,hz,1.5))addChunk(scene,hx,hz,A.rand(0,3),1.6,1.4,1.6,0xa08a55,'wall',60,undefined,{extra:(b,w,h,d)=>b.box(w*1.04,0.3,d*1.04,0xdadfe2,0,h/2,0)})}
 if(free(x-ex*16+fx*8,z-ez*16+fz*8,2))crates(scene,x-ex*16+fx*8,z-ez*16+fz*8,yaw)}
function farm(scene,x,z,yaw,ci){if(A.winter&&!A.east)return ardFarm(scene,x,z,yaw,ci);house(scene,x,z,yaw,'cottage',ci);const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 house(scene,x+ex*16+fx*6,z+ez*16+fz*6,yaw+Math.PI/2,'barn',ci+1);
 wallLine(scene,x-ex*14-fx*12,z-ez*14-fz*12,x+ex*24-fx*12,z+ez*24-fz*12,'wall',4);wallLine(scene,x-ex*14+fx*16,z-ez*14+fz*16,x+ex*24+fx*16,z+ez*24+fz*16,'fence',5);
 for(let i=0;i<4;i++){const hx=x-ex*8+fx*A.rand(-8,8)+ex*A.rand(-4,4),hz=z-ez*8+fz*A.rand(-8,8)+ez*A.rand(-4,4);if(free(hx,hz,1.5))addChunk(scene,hx,hz,A.rand(0,3),1.6,1.4,1.6,0xc2a65c,'wall',60,undefined,{extra:(b,w,h,d)=>b.box(w*1.02,0.05,d*1.02,0xa88f4c,0,0,0)})}}
function gunPit(scene,x,z,yaw,big){const R=big?5:4;for(let i=0;i<8;i++){if(i===0)continue;const a=yaw+i/8*Math.PI*2;addWall(scene,x+Math.sin(a)*R,z+Math.cos(a)*R,a+Math.PI/2,'sand')}
 if(!A.HEADLESS){const b=new A.GB();const c=0x53573d;b.box(1.6,0.5,2.4,c,0,0.4,0);b.cyl(big?0.12:0.07,big?4.5:2.8,6,0x3a3c2c,0,1.1,1.6,Math.PI/2-(big?0.4:0.9),0,0);b.box(1.8,1.0,0.12,c,0,1.0,0.6);
  if(!big){b.cyl(0.07,2.8,6,0x3a3c2c,0.3,1.1,1.6,Math.PI/2-0.9,0,0)}const m=b.mesh();m.material=A.mat(0xffffff,{vc:1});m.position.set(x,A.H(x,z),z);m.rotation.y=yaw;A.scene.add(m)}}
function bunker(scene,x,z,yaw){const o=addChunk(scene,x,z,yaw,8,3.2,7,CONC,'bunker',4200,undefined,{extra:(b,w,h,d)=>{b.box(w*0.6,0.5,0.1,0x1c1b19,0,h*0.1,d/2+0.02);b.box(w*1.1,0.4,d*1.1,0x7f7d77,0,h/2,0)}});
 const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 wallLine(scene,x-ex*16+fx*6,z-ez*16+fz*6,x-ex*6+fx*6,z-ez*6+fz*6,'sand');wallLine(scene,x+ex*6+fx*6,z+ez*6+fz*6,x+ex*16+fx*6,z+ez*16+fz*6,'sand');return o}
function cemetery(scene,x,z,yaw){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);const hw=22,hd=16;
 wallLine(scene,x-ex*hw-fx*hd,z-ez*hw-fz*hd,x+ex*hw-fx*hd,z+ez*hw-fz*hd,'wall',5);wallLine(scene,x-ex*hw+fx*hd,z-ez*hw+fz*hd,x+ex*hw+fx*hd,z+ez*hw+fz*hd,'wall',5);
 wallLine(scene,x-ex*hw-fx*hd,z-ez*hw-fz*hd,x-ex*hw+fx*hd,z-ez*hw+fz*hd,'wall',4);wallLine(scene,x+ex*hw-fx*hd,z+ez*hw-fz*hd,x+ex*hw+fx*hd,z+ez*hw+fz*hd,'wall',4);
 if(!A.HEADLESS){const b=new A.GB();for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){if(A.sr()<0.25)continue;const px=i*4.2+A.rand(-.4,.4),pz=j*4+A.rand(-.4,.4);const cr=A.sr()<0.4;
   b.box(0.7,cr?1.1:0.8,0.2,0x9e9a92,px,A.H(x+ex*px+fx*pz,z+ez*px+fz*pz)-A.H(x,z)+0.4,pz);if(cr)b.box(0.7,0.16,0.2,0x9e9a92,px,A.H(x+ex*px+fx*pz,z+ez*px+fz*pz)-A.H(x,z)+0.7,pz)}
  const m=b.mesh();m.material=A.mat(0xffffff,{vc:1});m.position.set(x,A.H(x,z),z);m.rotation.y=yaw;A.scene.add(m)}
 house(scene,x+ex*30,z+ez*30,yaw,'cottage',3)}
function station(scene,x,z,yaw,M){const st=A.desert?addChunk(scene,x,z,yaw,22,6,9,0xe0d6c0,'house',1400,undefined,{door:1,extra:(b,w,h,d)=>{flatTop(b,w,h,d,0xeee6d4);for(let i=-3;i<=3;i+=2){b.box(1.3,2,0.06,0x2a2622,i*2.8,0.2,d/2+0.02);b.box(1.3,2,0.06,0x2a2622,i*2.8,0.2,-d/2-0.02)}b.box(w*1.08,0.18,3.6,0x8a7a62,0,0.9,-d/2-1.7);for(const q of[-1,0,1])b.box(0.2,2.4,0.2,0x5a4a38,q*w*0.45,-0.5,-d/2-3.3)}}):addChunk(scene,x,z,yaw,22,7,9,0xb49b7a,'house',1400,0x4e4a48,{door:1,chimney:1});
 // freight wagons on the nearest rail line
 let best=null;for(const r of M.rails)for(let i=0;i<r.length-1;i++){const d=segDist(x,z,r[i][0],r[i][1],r[i+1][0],r[i+1][1]);if(!best||d<best.d)best={d,a:r[i],b:r[i+1]}}
 if(best){const L=Math.hypot(best.b[0]-best.a[0],best.b[1]-best.a[1]),dx=(best.b[0]-best.a[0])/L,dz=(best.b[1]-best.a[1])/L;const t0=((x-best.a[0])*dx+(z-best.a[1])*dz);
  for(let k=0;k<4;k++){const s=A.clamp(t0-20+k*11,2,L-2);const wx=best.a[0]+dx*s,wz=best.a[1]+dz*s;if(!free(wx,wz,4))continue;
   addChunk(scene,wx,wz,Math.atan2(dx,dz)+Math.PI/2,10,3.4,3,[0x6b3d2c,0x5a4a3a,0x6e5a3e][k%3],'house',800,undefined,{noWin:1,extra:(b,w,h,d)=>{b.box(w*1.02,0.2,d*1.05,0x3e3a34,0,h/2,0);b.box(w*0.3,h*0.8,0.06,0x3a2c20,0,-h*0.05,d/2+0.02);for(const q of[-1,1])b.cyl(0.4,0.15,8,0x222,q*w*0.35,-h/2,d/2,0,0,Math.PI/2)}})}}}
function checkpoint(scene,x,z,yaw){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 for(const s of[-1,1])wallLine(scene,x+ex*s*6-fx*4,z+ez*s*6-fz*4,x+ex*s*14-fx*4,z+ez*s*14-fz*4,'sand');
 addChunk(scene,x+ex*9+fx*6,z+ez*9+fz*6,yaw,4,2.6,4,0x8b8170,'house',500,0x5a5550,{noWin:1});
 addChunk(scene,x,z,yaw+Math.PI/2,0.3,1.1,7,0xd8d2c0,'wall',60,undefined,{extra:(b,w,h,d)=>{for(let i=-3;i<=3;i+=2)b.box(w*1.05,h*0.9,0.8,0xb03a2a,0,0,i)}})}
function hospice(scene,x,z,yaw){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 addChunk(scene,x,z,yaw,26,9,10,0xc9bea4,'house',1800,0x4e4a48,{door:1,chimney:1});addChunk(scene,x+ex*17+fx*9,z+ez*17+fz*9,yaw+Math.PI/2,18,7,9,0xc0b59b,'house',1300,0x4e4a48,{door:1});
 wallLine(scene,x-ex*22+fx*16,z-ez*22+fz*16,x+ex*26+fx*16,z+ez*26+fz*16,'wall',5)}
// Driel: Dutch tower windmill (brick tower that only chips, cap and four sails), the big railway bridge over the Rhine (scenery:
// brick approach piers, three steel bowstring spans), and the Driel ferry (landing stage, pontoon, bollards)
function windmill(scene,x,z,yaw){const t=addChunk(scene,x,z,yaw,6,13,6,0x8a4a36,'landmark',99999,undefined,{noWin:1,extra:(b,w,h,d)=>{b.add(new T.ConeGeometry(0.62,1,8),0x3d3a36,0,h/2+1.4,0,0,0,0,6,2.8,6);b.box(8.5,0.25,8.5,0x5a4632,0,-h/2+4.2,0)}});fallable(t,{stump:5,cuts:[9],col:0x8a4a36});
 if(A.HEADLESS)return;const g=new A.GB(),y=A.H(x,z)+12.6,fx=Math.sin(yaw),fz=Math.cos(yaw);
 g.cyl(0.35,1.6,8,0x3a3026,0,0,0.8,Math.PI/2,0,0);for(let k=0;k<4;k++){const a=k*Math.PI/2+0.35;g.box(0.35,9.5,0.18,0x4a3c2c,Math.cos(a)*4.9,Math.sin(a)*4.9,1.7,0,0,a+Math.PI/2);g.box(1.5,7.2,0.06,0xd9d2bf,Math.cos(a)*5.3+Math.cos(a+1.57)*0.75,Math.sin(a)*5.3+Math.sin(a+1.57)*0.75,1.75,0,0,a+Math.PI/2)}
 const m=g.mesh();m.position.set(x+fx*3.1,y,z+fz*3.1);m.rotation.y=yaw;scene.add(m);t.tower.rig={mesh:m,at:[0,6.4,3.1]}}
function railBridge(scene,x,z,M){if(A.HEADLESS)return;const g=new A.GB(),y0=A.H(x,z),S=0x3f4447,BR=0x7a4434;let r=null,rd=1e9;for(const rv of M.rivers){const d=polyDist(x,z,rv.pts);if(d<rd){rd=d;r=rv}}
 const half=r?r.w/2+14:46,span=(2*half)/3,top=9.5;
 for(const s of[-1,1])g.box(9,top+3,12,BR,0,(top+3)/2-2.6,s*(half+4)); // brick abutments
 for(let i=0;i<3;i++){const zc=-half+span*(i+0.5),a=span*0.5;if(i>0)g.box(6,top+2.4,4,BR,0,(top+2.4)/2-2.6,-half+span*i); // river piers
  g.box(7.6,0.5,span,0x2f3134,0,top,zc); // deck
  for(const sx of[-3.6,3.6]){g.box(0.4,0.4,span,S,sx,top+0.4,zc);const n=10;for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n,h0=Math.sin(u0*Math.PI)*7,h1=Math.sin(u1*Math.PI)*7,za=zc-a+u0*span,zb=zc-a+u1*span;
    const L=Math.hypot(zb-za,h1-h0);g.box(0.5,0.5,L,S,sx,top+0.5+(h0+h1)/2,(za+zb)/2,-Math.atan2(h1-h0,zb-za),0,0);if(k>0)g.box(0.22,h0,0.22,S,sx,top+0.5+h0/2,za)}} // bowstring arch, hangers
  for(let k=1;k<6;k++){const zz=zc-a+k*span/6,hh=Math.sin(k/6*Math.PI)*7;g.box(7.2,0.25,0.25,S,0,top+0.5+hh,zz)}} // top bracing
 const m=g.mesh();m.position.set(x,y0,z);scene.add(m)}
function ferry(scene,x,z,M){for(const s of[-1,1])addChunk(scene,x+s*5,z+10,0,1.2,1.2,1.2,0x55504a,'wall',600,undefined,{}); // bollards on the landing
 addChunk(scene,x,z+16,0,7,1,10,0x6a5a44,'wall',1200,undefined,{});wallLine(scene,x-12,z+24,x+12,z+24,'fence');
 if(A.HEADLESS)return;const g=new A.GB();g.box(9,1.1,16,0x3d3b36,0,0,0);g.box(9.4,0.25,16.4,0x5e4e3a,0,0.65,0);for(const s of[-1,1])g.box(0.15,1,16,0x2c2b27,s*4.4,1.2,0);g.box(4,2,3,0x6b6458,0,1.8,-5);
 const m=g.mesh();m.position.set(x,A.H(x,z)-0.6,z-4);scene.add(m);
 const c=new A.GB();c.cyl(0.05,180,4,0x222222,0,0,0,Math.PI/2,0,0);const cm=c.mesh();cm.position.set(x+5,A.H(x,z)+1.5,z-60);scene.add(cm)} // the ferry's guide cable across the river
function ruinBridge(scene,x,z,yaw){for(let i=-1;i<=1;i+=2)addChunk(scene,x+Math.sin(yaw)*i*9,z+Math.cos(yaw)*i*9,yaw,6,1.2,7,0x7a746a,'wall',600,undefined,{})}
function foxholes(scene,x,z,yaw,rows){ // staggered lines of two-man holes along a wood edge, with a log-covered dugout
 const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 for(let r=0;r<rows;r++)for(let i=-4;i<=4;i++){if(A.sr()<0.15)continue;const lx=i*9+(r%2)*4.5+A.rand(-1.5,1.5),lz=r*14+A.rand(-1.5,1.5);const hx=x+ex*lx+fx*lz,hz=z+ez*lx+fz*lz;
  if(free(hx,hz,1.6))addWall(scene,hx,hz,yaw+Math.PI/2+A.rand(-0.3,0.3),'foxhole')}
 const dx=x+fx*(rows*14+4),dz=z+fz*(rows*14+4);if(free(dx,dz,3))addChunk(scene,dx,dz,yaw,4.5,1.2,3.5,0x4a3f33,'bunker',2200,undefined,{extra:(b,w,h,d)=>{for(let k=-2;k<=2;k++)b.cyl(0.2,w*1.1,5,0x5c4834,0,h/2+0.1,k*0.7,0,0,Math.PI/2);b.box(w*1.05,0.2,d*1.02,0xd6dbdf,0,h/2+0.32,0);b.box(w*0.5,0.4,0.08,0x161412,0,0,-d/2-0.02)}})}
function factory(scene,x,z,yaw){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 addChunk(scene,x,z,yaw,30,9,12,0x8a7f72,'house',2200,0x4e4a48,{door:1,ridgeX:0,extra:(b,w,h,d)=>{for(let i=-3;i<=3;i++){b.box(2.2,2.6,0.08,0x2a2826,i*4,h*0.1,d/2+0.02);b.box(2.2,2.6,0.08,0x2a2826,i*4,h*0.1,-d/2-0.02)}}});
 if(A.mapKey==='hurtgen')lmChimney(x+ex*22+fx*4,z+ez*22+fz*4);else{const c=addChunk(scene,x+ex*19+fx*4,z+ez*19+fz*4,yaw,2.6,22,2.6,0x7a4d3c,'landmark',99999,undefined,{extra:(b,w,h,d)=>b.box(w*1.15,0.6,d*1.15,0x5e3a2d,0,h/2-0.3,0)});c.chip=true}
 addChunk(scene,x-ex*6+fx*15,z-ez*6+fz*15,yaw+Math.PI/2,10,6,8,0x857a6d,'house',900,0x4e4a48,{door:1});
 wallLine(scene,x-ex*24-fx*22,z-ez*24-fz*22,x+ex*26-fx*22,z+ez*26-fz*22,'wall',4);
 for(let k=0;k<3;k++)crates(scene,x+ex*(k*5-12)-fx*15,z+ez*(k*5-12)-fz*15,yaw)}
function dugoutBarn(scene,x,z,yaw,ci){ardFarm(scene,x,z,yaw,ci);const fx=Math.sin(yaw),fz=Math.cos(yaw);for(let k=0;k<3;k++)gunPit(scene,x-fx*(28+k*3)+Math.cos(yaw)*(k-1)*16,z-fz*(28+k*3)-Math.sin(yaw)*(k-1)*16,yaw+Math.PI,false)}
// ---------- Eastern Front (maps with east:true): log izbas, onion-dome churches, ruined brick and concrete blocks (ruinK: the share of town
// buildings that are shells), the grain elevator, a ruined factory, kolkhoz barns, dug-in positions. All plain chunks, batched into the tiles ----------
const IZBA=[0x5e4430,0x6b4c33,0x56402e,0x725238],IZROOF=[0x7d7258,0x8a7f60,0x5f6a5a,0x6e6a62],IZTRIM=[0xd9d4c4,0x5d82a6,0x6f9a7a,0xc9b98a];
const RUINC=[0x8a5a44,0x9a6a50,0xa39a88,0x8d8a82,0x7e5240,0xb0a690,0x96907f];
function eastHouse(scene,x,z,yaw,style,ci){const k=A.M.ruinK||0;if(A.sr()<(style==='town'?k:k*0.7))return ruin(scene,x,z,yaw,ci,style==='town'&&A.sr()<0.4);
 if(style==='town'&&k>0.2)return houseEU(scene,x,z,yaw,'town',ci); // brick town houses in Kharkov's streets
 return izba(scene,x,z,yaw,style,ci)}
function izba(scene,x,z,yaw,style,ci){const barn=style==='barn';const w=barn?A.rand(11,14):A.rand(6.5,8.5),d=barn?A.rand(7,9):A.rand(5.5,7),h=barn?A.rand(4.2,5):A.rand(3.2,3.8);
 if(!free(x,z,Math.max(w,d)*0.55))return null;const col=IZBA[ci%4],roof=IZROOF[ci%4],trim=IZTRIM[(ci>>1)%4];
 const o=addChunk(scene,x,z,yaw,w,h,d,col,'house',barn?700:800,roof,{noWin:1,chimney:!barn,extra:(b,ww,hh,dd)=>{
  for(let k=1;k<6;k++)b.box(ww*1.01,0.07,dd*1.01,0x3a2a1e,0,-hh/2+hh*k/6,0); // log courses
  for(const s of[-1,1])for(const e of[-1,1])b.box(0.36,hh,0.36,0x4a3624,s*ww/2,0,e*dd/2); // saddle-notched corner log ends
  if(!barn){for(const k of[-1,0,1]){b.box(ww*0.2,hh*0.36,0.04,trim,k*ww*0.3,hh*0.05,dd/2+0.01);b.box(ww*0.13,hh*0.25,0.06,0x22201c,k*ww*0.3,hh*0.05,dd/2+0.03)} // carved window surrounds (nalichniki)
   b.box(ww*0.16,hh*0.55,0.07,0x3a2a1e,ww*0.36,-hh*0.22,-dd/2-0.03);b.box(ww*0.5,0.12,dd*0.25,0x4a3624,0,-hh/2+0.06,-dd/2-dd*0.12)}
  else b.box(ww*0.32,hh*0.62,0.07,0x2e2219,0,-hh*0.19,dd/2+0.03)}});
 o.door=[barn?[0,d/2,1.4,2.3,0x2e2219]:[w*0.36,-d/2,1,2,0x3a2a1e]];
 return [o,o,w,d]}
function ruin(scene,x,z,yaw,ci,big){const fl=big?3+(A.sr()*3|0):2+(A.sr()*2|0),w=big?A.rand(15,22):A.rand(10,14),d=big?A.rand(11,14):A.rand(8,10.5),h=fl*3.4+0.6;
 if(!free(x,z,Math.max(w,d)*0.55))return null;const col=RUINC[ci%RUINC.length],W=0x1c1a18,R=0x6e665c;
 const o=addChunk(scene,x,z,yaw,w,h,d,col,'house',big?2600:1500,undefined,{noWin:1,extra:(b,ww,hh,dd)=>{
  const nc=Math.max(2,Math.round(ww/3.2));for(let f=0;f<fl;f++){const wy=-hh/2+0.6+f*3.4+1.7;for(let c=0;c<nc;c++){if(A.sr()<0.1)continue;const u=((c+0.5)/nc-0.5)*ww;
    b.box(ww/nc*0.5,1.7,0.08,W,u,wy,dd/2+0.03);b.box(ww/nc*0.5,1.7,0.08,W,u,wy,-dd/2-0.03)}for(const s of[-1,1])b.box(0.08,1.7,dd*0.3,W,s*(ww/2+0.03),wy,0)} // gutted window holes
  for(let f=1;f<fl;f++)b.box(ww*1.015,0.22,dd*1.015,0x5a554e,0,-hh/2+0.6+f*3.4,0); // floor slabs at each storey
  b.box(ww*0.97,0.1,dd*0.97,0x24211e,0,hh/2+0.02,0); // burnt-out top floor, open to the sky
  const n=4+(A.sr()*4|0);for(let k=0;k<n;k++){if(A.sr()<0.25)continue;const u=((k+0.5)/n-0.5)*ww,sh=A.rand(0.4,3.4);b.box(ww/n*A.rand(0.6,1),sh,0.5,col,u,hh/2+sh/2,dd/2-0.25); // shattered wall tops
   if(A.sr()<0.6){const s2=A.rand(0.3,2.6);b.box(ww/n*A.rand(0.5,1),s2,0.5,col,u,hh/2+s2/2,-dd/2+0.25)}}
  for(let k=0;k<2;k++)b.box(A.rand(1.6,3.2),A.rand(1.5,2.8),0.12,W,A.rand(-0.32,0.32)*ww,A.rand(-0.15,0.32)*hh,(k?-1:1)*(dd/2+0.05)); // shell holes punched through
  b.box(ww*0.25,hh*0.12,0.1,0x2a2622,A.rand(-0.3,0.3)*ww,hh*0.42,dd/2+0.06); // soot over a window
  for(let k=0;k<6;k++){const s=k%2?1:-1;b.add(ico(),k%3?R:col,A.rand(-0.45,0.45)*ww,-hh/2+0.35,s*(dd/2+A.rand(0.6,2.0)),A.rand(0,3),A.rand(0,3),0,A.rand(1.2,2.8),A.rand(0.5,1.2),A.rand(1,2))} // rubble skirt
 }});o.chip=true;return [o,o,w,d]}
function onionChurch(scene,x,z,yaw,ci){const wall=0xe2dbcb,dome=[0x3f6a52,0x2f5a8a,0xb8902e][ci%3],G=0xc9a640;
 const sph=new T.SphereGeometry(1,8,6),cy=new T.CylinderGeometry(1,1,1,8),cone=new T.ConeGeometry(1,1,8);
 const onion=(b,px,py,pz,r)=>{b.add(cy,wall,px,py,pz,0,0,0,r*0.8,r*1.6,r*0.8);b.add(sph,dome,px,py+r*1.6,pz,0,0,0,r,r*0.95,r);b.add(cone,dome,px,py+r*2.75,pz,0,0,0,r*0.5,r*1.1,r*0.5);b.box(0.1,r*0.9,0.1,G,px,py+r*3.6,pz);b.box(r*0.4,0.08,0.08,G,px,py+r*3.7,pz)};
 const nave=addChunk(scene,x,z,yaw,12,9,20,wall,'landmark',99999,0x4f5a52,{noWin:1,extra:(b,w,h,d)=>{for(let i=-2;i<=2;i++)for(const s of[-1,1])b.box(0.08,h*0.38,1.0,0x2a2826,s*(w/2+0.02),h*0.08,i*3.6);
  b.box(w*0.7,h*0.2,0.1,0x2a2826,0,-h*0.2,d/2+0.03);onion(b,0,h/2+0.8,-1,2.6);for(const sx of[-1,1])for(const sz of[-1,1])onion(b,sx*w*0.33,h/2+0.4,sz*d*0.3-1,1.1)}});nave.chip=true;
 const fx=Math.sin(yaw),fz=Math.cos(yaw);const big=A.mapKey==='smolensk',tw=addChunk(scene,x+fx*13.5,z+fz*13.5,yaw,big?6.4:5,big?25:16,big?6.4:5,wall,'landmark',99999,undefined,{noWin:1,extra:(b,w,h,d)=>{for(const s of[-1,1]){b.box(2,2.6,0.1,0x2a2826,0,h*0.34,s*(d/2+0.02));if(big){b.box(0.1,2.6,2,0x2a2826,s*(w/2+0.02),h*0.34,0);b.box(1,1.8,0.1,0x2a2826,0,-h*0.05,s*(d/2+0.02))}}if(big)for(const y of[-0.2,0.18,0.49])b.box(w*1.08,0.5,d*1.08,0xcfc6b2,0,h*y,0);onion(b,0,h/2,0,big?2.5:1.5)}});tw.chip=true;if(big)fallable(tw,{stump:8.5,cuts:[17,25],bell:1,col:wall,avoid:[-fx,-fz]});
 for(const s of[-1,1])wallLine(scene,x+s*13*Math.cos(yaw)-fx*14,z-s*13*Math.sin(yaw)-fz*14,x+s*13*Math.cos(yaw)+fx*18,z-s*13*Math.sin(yaw)+fz*18,'fence',5)}
function elevator(scene,x,z,yaw){const C=0xa8a296;const e=addChunk(scene,x,z,yaw,24,30,12,C,'landmark',99999,undefined,{noWin:1,extra:(b,w,h,d)=>{const cy=new T.CylinderGeometry(1,1,1,10);
  for(let i=0;i<5;i++)b.add(cy,0x9c968a,-w/2+2.6+i*4.7,-h*0.06,d/2+1.3,0,0,0,2.3,h*0.88,2.3);b.box(8,9,9,0x958f84,w*0.28,h/2+4.5,0);b.box(w*1.01,2.6,d*1.01,0x3c3833,0,h/2-1.3,0);
  for(let k=0;k<9;k++)b.box(A.rand(1.2,3),A.rand(1.2,3),0.14,0x1c1a18,A.rand(-0.45,0.45)*w,A.rand(-0.3,0.45)*h,-d/2-0.06); // shell holes on the city side
  for(let k=0;k<5;k++)b.add(ico(),0x8a857a,A.rand(-0.45,0.45)*w,-h/2+0.4,-d/2-A.rand(1,3),A.rand(0,3),A.rand(0,3),0,A.rand(1.5,3),A.rand(0.6,1.3),A.rand(1.2,2.4))}});fallable(e,{hp:12000,stump:9,cuts:[19,30],xs:[0],col:C,axis:'z'})}
function eastFactory(scene,x,z,yaw,ci){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 for(const k of[-1,1])ruin(scene,x+ex*k*17,z+ez*k*17,yaw,ci+k+3,true);
 for(const k of[-1,1]){const ch=addChunk(scene,x-fx*18+ex*k*8,z-fz*18+ez*k*8,0,2.6,26,2.6,0x7a4a38,'landmark',99999,undefined,{noWin:1,extra:(b,w,h,d)=>{b.box(w*1.12,0.8,d*1.12,0x2a2622,0,h/2-0.4,0);b.box(w*1.05,3,d*1.05,0x3a2e28,0,h/2-2.5,0)}});ch.chip=true}}
function kolkhoz(scene,x,z,yaw,ci){const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 for(let k=0;k<3;k++)izba(scene,x+ex*(k-1)*18,z+ez*(k-1)*18,yaw,'barn',ci+k);izba(scene,x+fx*20,z+fz*20,yaw+Math.PI/2,'cottage',ci+4);
 for(let i=0;i<5;i++){const hx=x-fx*18+ex*A.rand(-20,20),hz=z-fz*18+ez*A.rand(-20,20);if(free(hx,hz,2))addChunk(scene,hx,hz,0,3,2.6,3,A.winter?0xb9a77a:0xb39a56,'wall',60,undefined,{extra:(b,w,h,d)=>b.add(new T.ConeGeometry(1,1,6),A.winter?0xdfe3e6:0xa88f4c,0,h/2+0.8,0,0,0,0,1.7,1.6,1.7)})} // haystacks
 wallLine(scene,x-ex*30-fx*30,z-ez*30-fz*30,x+ex*30-fx*30,z+ez*30-fz*30,'fence',5)}
function dugIn(scene,x,z,yaw){for(let k=0;k<4;k++)gunPit(scene,x+Math.cos(k*1.57+yaw)*20,z+Math.sin(k*1.57+yaw)*20,yaw+k,k%2===0);foxholes(scene,x,z,yaw,2)}
function eastFeature(scene,n,x,z,M,ci,yaw){
 if(/elevator/.test(n)){elevator(scene,x,z,0.05);return true}
 if(/church|cathedral|monastery|sobor|st\.? /.test(n+' ')){onionChurch(scene,x,z,0.1,ci);return true}
 if(/tractor|factory|works|plant|distillery|nail/.test(n)){eastFactory(scene,x,z,0.08,ci);return true}
 if(/pavlov|l-shaped|workers|house|commissar|univermag|store|barracks|grudinin|ruin/.test(n)){ruin(scene,x,z,0.05,ci,true);if(/pavlov|l-shaped/.test(n))ruin(scene,x+26,z+4,0.05,ci+1,true);return true}
 if(/kolkhoz|collective|sovkhoz|hay/.test(n)){kolkhoz(scene,x,z,yaw,ci);return true}
 if(/dug-in|position|defence|defense|redoubt|trench|overlook|vantage/.test(n)){dugIn(scene,x,z,yaw);return true}
 if(/water mill|mill/.test(n)&&!/windmill/.test(n)){ruin(scene,x,z,yaw,ci,false);return true}
 if(/village|khutor|hamlet|izba/.test(n)){ring(x,z,24,4,yaw,(px,pz,a)=>izba(scene,px,pz,a+Math.PI/2,'cottage',ci+Math.round(a*3)));return true}
 return false}
function eastPoint(scene,p,n,M,ci){const e=M.hq.GER;const a=Math.atan2(e[0]-p.x,e[1]-p.z);
 if(/station/.test(n))return station(scene,p.x+30,p.z-22,0.05,M);
 if(/windmill/.test(n)){windmill(scene,p.x+30,p.z+24,0.3);return windmill(scene,p.x-34,p.z-18,1.1)}
 if((M.ruinK||0)>0.6||/pavlov|house|mill|works|factory|distillery/.test(n)){ruin(scene,p.x+32,p.z+22,0.05,ci,true);return ruin(scene,p.x-30,p.z-26,0.05,ci+1,false)}
 if(/end|ditch|position|line/.test(n))return dugIn(scene,p.x+Math.sin(a)*26,p.z+Math.cos(a)*26,a+Math.PI);
 farm(scene,p.x+34,p.z+26,A.sr()*3,ci)}
function featureFor(scene,name,x,z,M,ci){if(A.tropical)return tropFeature(scene,name,x,z,M,ci);const yaw=A.sr()*Math.PI;const n=name.toLowerCase();
 if(A.east&&eastFeature(scene,n,x,z,M,ci,yaw))return;
 if(/windmill/.test(n))return windmill(scene,x,z,yaw);
 if(/railway bridge/.test(n))return railBridge(scene,x,z,M);
 if(/ferry/.test(n))return ferry(scene,x,z,M);
 if(/factory|brickworks/.test(n))return factory(scene,x,z,yaw);
 if(/dugout barn/.test(n))return dugoutBarn(scene,x,z,yaw,ci);
 if(/outskirts|foxhole/.test(n))return foxholes(scene,x,z,yaw,2);
 if(/bend|edge|ourthe|road to/.test(n))return farm(scene,x,z,yaw,ci);
 if(/station/.test(n))return station(scene,x,z,0.3,M);
 if(/canal/.test(n)){wallLine(scene,x-25,z-10,x+25,z-10,'wall');wallLine(scene,x-25,z+12,x+25,z+12,'wall',3);return}
 if(/battery|flak|aa /.test(n+' ')){for(let k=0;k<4;k++)gunPit(scene,x+Math.cos(k*1.57+yaw)*18,z+Math.sin(k*1.57+yaw)*18,yaw+k,/battery/.test(n));return}
 if(/aa network/.test(n)){for(let k=0;k<4;k++)gunPit(scene,x+Math.cos(k*1.57+0.4)*26,z+Math.sin(k*1.57+0.4)*26,k,false);return}
 if(/^wn/.test(n)){const wy=A.dday?(x<20?Math.PI-0.4:Math.PI):yaw;bunker(scene,x,z,wy);bunker(scene,x+30,z+12,wy+0.4);return}
 if(/cemetery/.test(n))return cemetery(scene,x+30,z+20,0.2);
 if(/checkpoint/.test(n))return checkpoint(scene,x,z,yaw);
 if(/hospice/.test(n))return hospice(scene,x,z,yaw);
 if(/sunken bridge/.test(n))return ruinBridge(scene,x,z,yaw);
 if(/farm|shed|hamlet|maison|house|crique|vaulaville|approach|landing/.test(n)){farm(scene,x,z,yaw,ci);if(/hamlet|vaulaville|crique/.test(n))farm(scene,x+40,z-30,yaw+1,ci+2);return}
 if(/hill/.test(n)){for(let k=0;k<6;k++)addChunk(scene,x+A.rand(-25,25),z+A.rand(-25,25),A.rand(0,3),A.rand(2,4),A.rand(1.2,2.5),A.rand(2,4),0x8a8478,'bunker',3000);return}}
function buildFeatures(scene,M){if(A.tropical)return tropFeatures(scene,M);if(A.desert)return desertFeatures(scene,M);let ci=10;
 for(const p of M.pois){featureFor(scene,p[2],p[0],p[1],M,ci+=3)}
 if(A.east)for(const w of M.wrecks)wreckTank(w[0],w[1],w[2]); // knocked-out tanks on the field (ambience.js sets them burning)
 // capture points: cover on each, so the fight centres on a key spot
 M.points.forEach((p,i)=>{const n=p.name.toLowerCase();
  if(/battery/.test(n)){for(let k=0;k<4;k++)gunPit(scene,p.x+Math.cos(k*1.57+0.3)*22,p.z+Math.sin(k*1.57+0.3)*22,k,true);bunker(scene,p.x-8,p.z+30,0.2)}
  else if(/aa network/.test(n)){}
  else if(/cemetery/.test(n))cemetery(scene,p.x,p.z+34,0.15);
  else if(/chapel|church|town center|sainte|eglise|^foy$/.test(n)){}
  else if(/bois jacques/.test(n)){const e=M.hq.GER;const a=Math.atan2(e[0]-p.x,e[1]-p.z);foxholes(scene,p.x+Math.sin(a)*22,p.z+Math.cos(a)*22,a+Math.PI,2);foxholes(scene,p.x-Math.cos(a)*40,p.z+Math.sin(a)*40,a+Math.PI+0.5,1)}
  else if(/causeway/.test(n)){bunker(scene,p.x+30,p.z-10,1.2)}
  else if(A.east)eastPoint(scene,p,n,M,ci+=3)
  else farm(scene,p.x+34,p.z+26,A.sr()*3,ci+=3);
  // sandbag positions around every point
  for(let k=0;k<3;k++){const a=k*2.1+i;const r=30;const sx=p.x+Math.cos(a)*r,sz=p.z+Math.sin(a)*r;if(free(sx,sz,3))wallLine(scene,sx-Math.sin(a)*4,sz+Math.cos(a)*4,sx+Math.sin(a)*4,sz-Math.cos(a)*4,'sand')}})}
function buildCompounds(scene,M){
 for(const c of M.compounds){const [x,z]=c;const yaw=A.sr()*0.6;const hw=22,hd=16;
  for(let i=-hw;i<=hw;i+=4){const ex=Math.cos(yaw),ez=-Math.sin(yaw),nx=Math.sin(yaw),nz=Math.cos(yaw);
   if(Math.abs(i)>5){addWall(scene,x+ex*i+nx*hd,z+ez*i+nz*hd,yaw);addWall(scene,x+ex*i-nx*hd,z+ez*i-nz*hd,yaw)}}
  for(let j=-hd+2;j<=hd-2;j+=4){const ex=Math.cos(yaw),ez=-Math.sin(yaw),nx=Math.sin(yaw),nz=Math.cos(yaw);
   addWall(scene,x+ex*hw+nx*j,z+ez*hw+nz*j,yaw+Math.PI/2);if(Math.abs(j)>5)addWall(scene,x-ex*hw+nx*j,z-ez*hw+nz*j,yaw+Math.PI/2)}
  house(scene,x+Math.cos(yaw)*9,z-Math.sin(yaw)*9,yaw,'barn',2);house(scene,x-Math.cos(yaw)*10,z+Math.sin(yaw)*10,yaw+Math.PI/2,'cottage',4)}}
// ---------- small props near towns and points: carts, crate stacks, fence runs (breakable 'wall' kind, batched into the tiles) ----------
function propOk(x,z,M){for(const k in M.hq){const h=M.hq[k];if(Math.hypot(x-h[0],z-h[1])<110)return false} // clear of HQ and the spawn cover lanes
 const rd=nearestRoad(x,z,M.roads)[0];if(rd<6.5)return false;for(const r of M.rails)if(polyDist(x,z,r)<6)return false;for(const p of M.points)if(Math.hypot(x-p.x,z-p.z)<12)return false;return free(x,z,2.5)}
function cart(scene,x,z,yaw){const tip=A.sr()<0.3,hay=A.sr()<0.5;return addChunk(scene,x,z,yaw,1.7,0.9,3.2,0x5e4a33,'wall',70,undefined,{extra:(b,w,h,d)=>{
  b.box(w*1.05,0.12,d*1.02,0x4a3a28,0,h/2,0);for(const sx of[-1,1])b.cyl(0.6,0.12,8,0x3b2e20,sx*(w/2+0.1),-h/2+0.15,-d*0.08,0,0,Math.PI/2);
  for(const sx of[-1,1])b.box(0.09,0.09,2.4,0x4a3a28,sx*0.4,-h/2+0.35,d/2+1.1,tip?0.25:0,0,0);if(hay)b.box(w*0.8,0.5,d*0.6,0xb59a58,0,h/2+0.3,-0.2)}})}
function crates(scene,x,z,yaw){const n=2+Math.floor(A.sr()*3);return addChunk(scene,x,z,yaw,2.4,1.0,1.4,0x6f5b3c,'wall',60,undefined,{extra:(b,w,h,d)=>{
  b.box(w*1.01,0.06,d*1.01,0x564630,0,0,0);if(n>2)b.box(1.1,0.9,1.1,0x75623f,-0.4,h/2+0.45,0,0,0.3,0);if(n>3)b.box(0.8,0.6,0.8,0x4f5a3a,0.6,h/2+0.3,0.1,0,-0.2,0)}})}
function buildProps(scene,M){const spots=[];
 for(const t of M.towns){for(let i=0;i<5;i++){const a=A.sr()*6.283,rr=t[2]*(0.4+A.sr()*0.6);spots.push([t[0]+Math.cos(a)*rr,t[1]+Math.sin(a)*rr,1])}}
 for(const p of M.points){for(let i=0;i<2;i++){const a=A.sr()*6.283,rr=16+A.sr()*14;spots.push([p.x+Math.cos(a)*rr,p.z+Math.sin(a)*rr,0])}}
 let n=0;for(const [x0,z0,town] of spots){if(n>40)break;let x=x0,z=z0;const [rd,ryaw]=nearestRoad(x,z,M.roads);
  // pull roadside props to sit on the verge, parallel to the road (never on it)
  if(rd>8&&rd<20){const pull=rd-A.rand(7.5,9.5);const gx=nearestRoad(x+1,z,M.roads)[0]-rd,gz=nearestRoad(x,z+1,M.roads)[0]-rd,gl=Math.hypot(gx,gz)||1;x-=gx/gl*pull;z-=gz/gl*pull}
  if(!propOk(x,z,M))continue;const k=A.sr();
  if(A.desert){if(k<0.45)drums(x,z,ryaw+A.rand(-0.5,0.5));else if(k<0.75)jerrycans(x,z,ryaw+A.rand(-0.6,0.6));else crates(scene,x,z,ryaw+A.rand(-0.6,0.6))}
  else if(k<0.4)cart(scene,x,z,ryaw+A.rand(-0.3,0.3));else if(k<0.75)crates(scene,x,z,ryaw+A.rand(-0.6,0.6));
  else if(town){const y=ryaw+Math.PI/2*(A.sr()<0.5?1:0);const ex=Math.sin(y),ez=Math.cos(y);if(propOk(x+ex*6,z+ez*6,M)&&propOk(x-ex*6,z-ez*6,M))wallLine(scene,x-ex*6,z-ez*6,x+ex*6,z+ez*6,'fence',3)}
  n++}}
function buildPoles(scene,M){ // telegraph poles along the country roads: thin breakable 'wall' chunks (tanks snap them), batched into the tiles
 if(A.desert)return desertPoles(scene,M);let n=0;
 for(const r of M.roads){let acc=A.sr()*30;for(let i=0;i<r.length-1;i++){const a=r[i],c=r[i+1];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<1)continue;const dx=(c[0]-a[0])/L,dz=(c[1]-a[1])/L,yaw=Math.atan2(dx,dz);
  for(;acc<L;acc+=38){const x=a[0]+dx*acc-dz*6.2,z=a[1]+dz*acc+dx*6.2;if(n>160||!farFromBusy(x,z,M,5.5)||!free(x,z,1))continue;
   addChunk(scene,x,z,yaw,0.3,7.5,0.3,0x4b3c2c,'wall',40,undefined,{extra:(b,w,h,d)=>{b.box(0.12,0.12,1.7,0x3f3326,0,h/2-0.5,0);b.box(0.1,0.18,0.1,0x9a958a,0,h/2-0.38,0.65);b.box(0.1,0.18,0.1,0x9a958a,0,h/2-0.38,-0.65)}});n++}
  acc-=L}}}
// ---------- vegetation: instanced trees and bushes; tanks knock trees down and flatten bushes ----------
function okVeg(x,z,M){if(M.real&&(A.beachOn&&A.beachOn(M.real,x,z)||A.indoors(x,z,3)||M.real.sq.some(P=>inPoly(x,z,P))))return false;if(M.lane&&Math.abs(x)<M.lane)return false;if(wetOrIce(x,z))return false;if(A.tropical&&!okTrop(x,z,M))return false;for(const r of M.roads)if(polyDist(x,z,r)<7)return false;for(const r of M.rails)if(polyDist(x,z,r)<5)return false;
 for(const t of M.towns)if(Math.hypot(x-t[0],z-t[1])<t[2]*0.8)return false;for(const p of M.points)if(Math.hypot(x-p.x,z-p.z)<18)return false;
 if(Math.abs(x)>HALF-4||Math.abs(z)>HALF-4)return false;for(const k in M.hq){const h=M.hq[k];if(Math.hypot(x-h[0],z-h[1])<55)return false}return true}
function okTrop(x,z,M){if(busyTrop(x,z,M))return false;for(const q of M.clearings)if(Math.hypot(x-q[0],z-q[1])<q[2]*0.8)return false;return true}
function tropVeg(M,T0,B0){ // jungle: broad-leaf canopy trees with some palms and undergrowth; elephant grass; palm groves; coffee rows with shade trees
 for(const w of M.woods){for(let i=0;i<w[2]*1.35;i++){const a=A.sr()*6.283,r=Math.sqrt(A.sr())*w[2];const x=w[0]+Math.cos(a)*r,z=w[1]+Math.sin(a)*r;if(okVeg(x,z,M))T0.push([x,z,A.rand(0.8,1.35),A.sr()<0.12?1:0])}
  for(let i=0;i<w[2]*0.6;i++){const a=A.sr()*6.283,r=Math.sqrt(A.sr())*w[2]*1.08;const x=w[0]+Math.cos(a)*r,z=w[1]+Math.sin(a)*r;if(okVeg(x,z,M))B0.push([x,z,A.rand(0.9,1.3)])}}
 for(const g of M.grass){const n=Math.min(380,Math.round(g[2]*g[2]*Math.PI/19));for(let i=0;i<n;i++){const a=A.sr()*6.283,r=Math.sqrt(A.sr())*g[2];const x=g[0]+Math.cos(a)*r,z=g[1]+Math.sin(a)*r;if(okVeg(x,z,M))B0.push([x,z,A.rand(0.85,1.3)])}}
 for(const p of M.palms){for(let i=0;i<p[3]*3&&i<400;i++){if(p.done>=p[3])break;const a=A.sr()*6.283,r=Math.sqrt(A.sr())*p[2];const x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r;
   if(wetOrIce(x,z)||!okTrop(x,z,M)&&!inTown(x,z,M)||nearestRoad(x,z,M.roads)[0]<6||!free(x,z,3)||Math.abs(x)>HALF-4||Math.abs(z)>HALF-4)continue;let ok=true;for(const q of M.points)if(Math.hypot(x-q.x,z-q.z)<18)ok=false;for(const k in M.hq)if(Math.hypot(x-M.hq[k][0],z-M.hq[k][1])<55)ok=false;if(A.isMarsh(x,z))ok=false;
   if(ok){T0.push([x,z,A.rand(0.85,1.2),1]);p.done=(p.done||0)+1}}}
 for(const p of M.plantations){const [cx,cz,w,d,yaw]=p;const ex=Math.cos(yaw),ez=-Math.sin(yaw),fx=Math.sin(yaw),fz=Math.cos(yaw);
  for(let r=-d/2;r<=d/2;r+=4.6)for(let c=-w/2;c<=w/2;c+=3.8){const x=cx+ex*c+fx*r+A.rand(-0.3,0.3),z=cz+ez*c+fz*r+A.rand(-0.3,0.3);if(!okVeg(x,z,M))continue;
   if(A.sr()<0.035)T0.push([x,z,A.rand(0.8,1.0),0]);else if(A.sr()<0.93)T0.push([x,z,A.rand(0.85,1.15),2])}}
 if(M.rubber){let n=0;const cap=2200; // rubber plantation (M.rubber): straight rows (trees 3.2 m apart, rows 7 m apart), every 6th row left out as a wide lane for tanks
  let est=0;for(const p of M.rubber)est+=(p[2]/7)*(5/6)*(p[3]/3.2);const f=Math.max(1,Math.sqrt(est/cap)),sr=3.2*f,sc=7*f; // over the cap: the same grid, spaced out evenly (phones)
  for(const p of M.rubber){const [cx,cz,w,d,yaw]=p;const ex=Math.cos(yaw),ez=-Math.sin(yaw),fx=Math.sin(yaw),fz=Math.cos(yaw);let row=0;
   for(let c=-w/2;c<=w/2;c+=sc,row++){if(row%6===5)continue;for(let r=-d/2;r<=d/2;r+=sr){if(n>=cap)break;const x=cx+ex*c+fx*r+A.rand(-0.15,0.15),z=cz+ez*c+fz*r+A.rand(-0.15,0.15);if(!okVeg(x,z,M))continue;
    let ok=true;for(const q of M.points)if(Math.hypot(x-q.x,z-q.z)<16)ok=false;for(const k in M.hq)if(Math.hypot(x-M.hq[k][0],z-M.hq[k][1])<45)ok=false;if(ok&&A.sr()<0.95){T0.push([x,z,A.rand(0.9,1.1),3]);n++}}}}}
 for(let i=0;i<110;i++){const x=A.rand(-HALF,HALF),z=A.rand(-HALF,HALF);if(okVeg(x,z,M))T0.push([x,z,A.rand(0.8,1.2),A.sr()<0.3?1:0])}
 for(let i=0;i<260;i++){const x=A.rand(-HALF,HALF),z=A.rand(-HALF,HALF);if(okVeg(x,z,M))B0.push([x,z,A.rand(0.8,1.15)])}}
function inTown(x,z,M){for(const t of M.towns)if(Math.hypot(x-t[0],z-t[1])<t[2])return true;return false}
function tropGeos(){ // per-type vertex-coloured geometry (trunk merged in), so each type is one instanced draw per tile
 const ico1=new T.IcosahedronGeometry(1,0),oct1=new T.OctahedronGeometry(1,0);
 const g0=new A.GB();g0.add(new T.CylinderGeometry(0.22,0.4,8.5,4,1,true),0x5b4c3a,0,4.25,0);g0.add(ico1,0x2f4f29,0,9.0,0,0,0.3,0,4.6,3.4,4.4);g0.add(oct1,0x3c5c2c,2.4,7.0,1.2,0,0.6,0,3.0,2.4,2.8);
 const fr=new T.BufferGeometry();fr.setAttribute('position',new T.Float32BufferAttribute([-0.12,0,0, 0.12,0,0, 0.6,0.45,1.7, -0.12,0,0, 0.6,0.45,1.7, -0.6,0.45,1.7, -0.6,0.45,1.7, 0.6,0.45,1.7, 0,-0.75,3.4],3));
 const g1=new A.GB();g1.add(new T.CylinderGeometry(0.13,0.24,7.6,4,1,true),0x6e604a,0.3,3.8,0,0,0,-0.08);
 for(let k=0;k<7;k++){const a=k/7*Math.PI*2+0.2;g1.add(fr,k===5?0x7d6c3c:k%2?0x4d6a2a:0x5b7631,0.6,7.5,0,-0.05+(k%3)*0.12,a,0,1.5,1.4,1.5)}
 const g2=new A.GB();g2.add(oct1,0x2d4a20,0,1.2,0,0,0.4,0,1.3,1.25,1.25);g2.add(oct1,0x37562a,0.3,1.8,0.2,0,0,0,0.85,0.75,0.85);
 const gb=new A.GB();const bl=new T.BufferGeometry();bl.setAttribute('position',new T.Float32BufferAttribute([0.17,-0.5,0, 0,0.5,0, -0.085,-0.5,0.15,  -0.085,-0.5,0.15, 0,0.5,0, -0.085,-0.5,-0.15,  -0.085,-0.5,-0.15, 0,0.5,0, 0.17,-0.5,0],3)); /* 3-sided blade, 3 tris */const bc=[0x7d8a3c,0x8f9448,0x6a7a33,0xa09a55,0x76863a,0x8a8c42];
 for(let k=0;k<5;k++){const a=k/5*Math.PI*2+0.3,r=0.3+(k%2)*0.25;gb.add(bl,bc[k],Math.cos(a)*r,1.2,Math.sin(a)*r,Math.sin(a)*0.28,0,-Math.cos(a)*0.28,1.1,2.6*(0.85+(k%3)*0.15),1.1)}
 const g3=new A.GB();g3.add(new T.CylinderGeometry(0.15,0.22,7.2,4,1,true),0x77705e,0,3.6,0);g3.box(0.3,0.5,0.06,0xcbc3a2,0,1.3,0.2);g3.add(ico1,0x34542a,0,8.1,0,0,0.5,0,2.3,1.5,2.3);g3.add(oct1,0x2c4a24,0.8,7.0,-0.5,0,0.2,0,1.6,1.1,1.6); // rubber tree: slim grey trunk, tapping scar, small high crown (M.rubber)
 return {tree:[g0,g1,g2,g3].map(b=>b.mesh().geometry),bush:gb.mesh().geometry}}
function buildVegetation(scene,M){
 const T0=[],B0=[];if(A.iwo){A.iwoVeg(M,T0,B0);return buildVegFrom(scene,M,T0,B0)}if(A.tropical)return buildVegFrom(scene,M,T0,B0,tropVeg(M,T0,B0));if(A.desert){desertVeg(M,T0,B0);return buildVegFrom(scene,M,T0,B0)}
 const wi=A.winter,dens=wi?1.7:1.4; // Ardennes pine plantations are dense
 for(const w of M.woods){for(let i=0;i<w[2]*dens;i++){const a=A.sr()*6.283,r=Math.sqrt(A.sr())*w[2];const x=w[0]+Math.cos(a)*r,z=w[1]+Math.sin(a)*r;if(okVeg(x,z,M))T0.push([x,z,A.rand(0.8,1.25)])}}
 // hedgerows on field edges, with trees in them (bocage feel: thick, near-continuous rows you can push through, with a gateway gap)
 const hedge=(x0,z0,dx,dz,L)=>{const gate=A.sr()<0.7?A.rand(8,L-12):-99;for(let k=2.2;k<L;k+=4.4){if(k>gate&&k<gate+8)continue;const x=x0+dx*k,z=z0+dz*k;if(okVeg(x,z,M)){B0.push([x+dz*A.rand(-0.5,0.5),z+dx*A.rand(-0.5,0.5),A.rand(0.95,1.25)]);if(A.sr()<0.1)T0.push([x,z,A.rand(0.9,1.35)])}}};
 const hp=M.hedgeK!=null?M.hedgeK:wi?0.2:0.5; // open snowfields in the Ardennes (and Dutch polders): far fewer hedgerows
 for(const o of M.orchards){const [ox,oz,ow,od,oy]=o,c=Math.cos(oy),sn=Math.sin(oy);for(let a=-ow/2;a<=ow/2;a+=7)for(let b=-od/2;b<=od/2;b+=6.5){const x=ox+a*c+b*sn,z=oz-a*sn+b*c;if(okVeg(x,z,M))T0.push([x+A.rand(-0.6,0.6),z+A.rand(-0.6,0.6),A.rand(0.5,0.66)])}} // orchards: rows of small fruit trees
 for(let fx=-HALF;fx<HALF;fx+=68)for(let fz=-HALF;fz<HALF;fz+=58){
  if(A.sr()<hp)hedge(fx,fz,0,1,58);
  if(A.sr()<hp)hedge(fx,fz,1,0,68)}
 for(let i=0;i<90;i++){const x=A.rand(-HALF,HALF),z=A.rand(-HALF,HALF);if(okVeg(x,z,M))T0.push([x,z,A.rand(0.8,1.2)])}
 if(M.real&&A.realHedges)A.realHedges(M.real,(x,z)=>okVeg(x,z,M),T0,B0);
 if(M.real)for(const t of M.real.trees||[])T0.push([t[0]-HALF,t[1]-HALF,t[2]]);
 return buildVegFrom(scene,M,T0,B0)}
function buildVegFrom(scene,M,T0,B0){const wi=A.winter,tr=A.tropical;
 A.trees=T0.map(t=>({x:t[0],z:t[1],s:t[2],y:A.H(t[0],t[1]),fall:0,dir:0,down:false,ty:t[3]||0}));
 A.bushes=B0.map(b=>({x:b[0],z:b[1],y:A.H(b[0],b[1]),s:b[2]||1,flat:false}));
 A.lb=new Map();FALL.length=0;POOL={};if(A.HEADLESS)return;
 let trunkG=new T.CylinderGeometry(0.25,0.35,4,5);trunkG.translate(0,2,0);
 let canG=new T.IcosahedronGeometry(2.6,0);canG.scale(1,1.25,1);canG.translate(0,5.6,0);
 let bushG=new T.IcosahedronGeometry(1.25,0);bushG.scale(1,0.8,1);bushG.translate(0,0.8,0);
 // near-white materials of their own: the colour comes from cols alone (a green material on top of it turned them black)
 let cols=[new T.Color(0x42592e),new T.Color(0x4d6336),new T.Color(0x3b502a),new T.Color(0x56623b)];let canM=A.mat(0xfffff1),bushM=A.mat(0xfffff0),trunkM=A.mat(0x4a3c2c);
 if(wi||M.firs){ // pines/firs: three dark-green tiers, each capped with snow; one vertex-coloured geometry so it stays one instanced draw per tile
  const b=new A.GB(),G=0x27382a,G2=0x2f4231,S=wi?0xdfe4e8:0x3a5038;const tiers=[[2.6,4.4,3.7,G],[1.75,3.8,6.6,G2]];
  for(const [r,h,y,c] of tiers){const cg=new T.ConeGeometry(1,1,6,1,true);b.add(cg,c,0,y,0,0,0,0,r,h,r);b.add(cg,S,0,y+h*0.26,0,0,0.45,0,r*0.62,h*0.5,r*0.62)}
  canG.dispose();canG=b.mesh().geometry;canM=A.mat(0xffffff,{vc:1});trunkM=A.mat(0x3b2f24);trunkG.dispose();trunkG=new T.CylinderGeometry(0.22,0.32,4,4,1,true);trunkG.translate(0,2,0);
  cols=[new T.Color(0xffffff),new T.Color(0xe8ece9),new T.Color(0xd8ddd9),new T.Color(0xf2f2f0)];
  bushG.dispose();bushG=new T.IcosahedronGeometry(1.25,0);bushG.scale(1,0.75,1);bushG.translate(0,0.7,0);if(wi)bushM=A.mat(0xffffff)}
 if(A.east){ // birches: tall thin white trunks with black flecks, a narrow light-green crown (bare purple-brown twigs in winter, with a little snow)
  trunkG.dispose();{const b=new A.GB();b.add(new T.CylinderGeometry(0.13,0.21,7.4,5,1,true),0xe0dcd2,0,3.7,0);for(let k=0;k<4;k++)b.box(0.3,0.12,0.3,0x2a2622,0,1.2+k*1.5,0,0,k*0.8,0);trunkG=b.mesh().geometry}trunkM=A.mat(0xfffffc,{vc:1});
  canG.dispose();canG=new T.IcosahedronGeometry(1.8,0);canG.scale(0.85,1.6,0.85);canG.translate(0,7.6,0);
  if(wi){canM=A.mat(0xfffffd);cols=[new T.Color(0x6e5c56),new T.Color(0x7c6a62),new T.Color(0x9a9290),new T.Color(0x62544e)]}
  else{canM=A.mat(0xfffffd);cols=[new T.Color(0x6f8a3e),new T.Color(0x7d9446),new T.Color(0x5f7a36),new T.Color(0x8a9a4c)]}}
 if(A.ps){for(const g of[canG,bushG])g.dispose();canG=A.ps.veg[A.east?wi?'bare':'birch':wi||M.firs?'pine':'crown']();bushG=A.ps.veg.bush();canM=A.mat(A.east?0xfffffd:wi||M.firs?0xffffff:0xfffff1,{vc:1,leaf:1});bushM=A.mat(0xfffff0,{vc:1,leaf:1})}
 const bcols=wi?[new T.Color(0xc9ced2),new T.Color(0x56604c),new T.Color(0xb3bab9),new T.Color(0x6b7360)]:M.firs?[new T.Color(0x42592e),new T.Color(0x4d6336),new T.Color(0x5b5a38),new T.Color(0x56623b)]:cols;
 if(tr)return tropInstances(scene,trunkG,canG,bushG);if(A.desert)return desertInstances(scene,trunkG,canG,bushG);
 if(!A.east){const b=new A.GB();b.add(trunkG,trunkM.color.getHex(),0,0,0);trunkG.dispose();trunkG=b.mesh().geometry;trunkM=A.mat(0xffffef,{vc:1})}cutPool(scene,0,trunkG,trunkM,false);
 // one instanced set per 155 m tile, culled by hand (instanced meshes don't cull per instance)
 A.vegTiles=new Map();const tileOf=(x,z)=>{const k=tileKey(x,z);let t=A.vegTiles.get(k);if(!t){t={k,trees:[],bushes:[],cx:0,cz:0};A.vegTiles.set(k,t)}return t};
 A.trees.forEach((t,i)=>{const vt=tileOf(t.x,t.z);t.vt=vt;t.li=vt.trees.length;vt.trees.push(i)});A.bushes.forEach((b,i)=>{const vt=tileOf(b.x,b.z);b.vt=vt;b.li=vt.bushes.length;vt.bushes.push(i)});
 for(const vt of A.vegTiles.values()){const ix=Math.floor(vt.k/64),iz=vt.k%64;vt.cx=-HALF+(ix+0.5)*TILE;vt.cz=-HALF+(iz+0.5)*TILE;vt.sphere=new T.Sphere(new T.Vector3(vt.cx,A.H(vt.cx,vt.cz)+4,vt.cz),TILE*0.75);vt.ims=[];
  if(vt.trees.length){vt.trunk=new T.InstancedMesh(trunkG,trunkM,vt.trees.length);vt.can=new T.InstancedMesh(canG,canM,vt.trees.length);vt.ims.push(vt.trunk,vt.can);vt.trunk.castShadow=vt.can.castShadow=A.shadows;if(A.ps)A.ps.shade(vt.can);
   vt.trees.forEach((i,li)=>{treeMatrix(i);vt.can.setColorAt(li,cols[i%4])})}
  if(vt.bushes.length){vt.bush=new T.InstancedMesh(bushG,bushM,vt.bushes.length);vt.ims.push(vt.bush);vt.bushes.forEach((i,li)=>{bushMatrix(i);vt.bush.setColorAt(li,bcols[(i+1)%4])})}
  for(const m of vt.ims){m.frustumCulled=false;m.instanceMatrix.needsUpdate=true;scene.add(m)}}}
function tropInstances(scene,g0,g1,g2){g0.dispose();g1.dispose();g2.dispose();const G=A.ps?A.ps.trop():tropGeos(),lf=A.ps?1:0;
 const tm=[A.mat(0xfffffb,{vc:1,leaf:lf}),A.mat(0xfffffa,{vc:1,side:lf?0:1,leaf:lf}),A.mat(0xfffffb,{vc:1,leaf:lf}),A.mat(0xfffff8,{vc:1,leaf:lf})],bm=A.mat(0xfffff9,{vc:1,side:lf?0:1,leaf:lf}); // own materials: instance colours must not leak into other vc meshes
 G.tree.forEach((g,ty)=>cutPool(scene,ty,g,tm[ty],true));
 const tc=[new T.Color(1,1,1),new T.Color(0.86,0.95,0.8),new T.Color(1.07,1.04,0.9),new T.Color(0.8,0.9,0.76)],bc=[new T.Color(1,1,1),new T.Color(0.9,0.96,0.82),new T.Color(1.08,1.02,0.86),new T.Color(0.82,0.9,0.74)];
 A.vegTiles=new Map();const tileOf=(x,z)=>{const k=tileKey(x,z);let t=A.vegTiles.get(k);if(!t){t={k,trees:[],bushes:[],cx:0,cz:0,byType:[[],[],[],[]]};A.vegTiles.set(k,t)}return t};
 A.trees.forEach((t,i)=>{const vt=tileOf(t.x,t.z);t.vt=vt;const L=vt.byType[t.ty];t.li=L.length;L.push(i);vt.trees.push(i)});A.bushes.forEach((b,i)=>{const vt=tileOf(b.x,b.z);b.vt=vt;b.li=vt.bushes.length;vt.bushes.push(i)});
 for(const vt of A.vegTiles.values()){const ix=Math.floor(vt.k/64),iz=vt.k%64;vt.cx=-HALF+(ix+0.5)*TILE;vt.cz=-HALF+(iz+0.5)*TILE;vt.sphere=new T.Sphere(new T.Vector3(vt.cx,A.H(vt.cx,vt.cz)+5,vt.cz),TILE*0.75);vt.ims=[];vt.sets=[];
  vt.byType.forEach((L,ty)=>{if(!L.length)return;const im=new T.InstancedMesh(G.tree[ty],tm[ty],L.length);im.castShadow=A.shadows;if(lf)A.ps.shade(im);vt.sets[ty]={can:im};vt.ims.push(im);L.forEach((i,li)=>{treeMatrix(i);im.setColorAt(li,tc[(i*7+ty)%4])})});
  if(vt.bushes.length){vt.bush=new T.InstancedMesh(G.bush,bm,vt.bushes.length);vt.ims.push(vt.bush);vt.bushes.forEach((i,li)=>{bushMatrix(i);vt.bush.setColorAt(li,bc[(i*5+1)%4])})}
  for(const m of vt.ims){m.frustumCulled=false;m.instanceMatrix.needsUpdate=true;scene.add(m)}}}
const _fr=new T.Frustum(),_pm=new T.Matrix4();
A.cullVeg=function(cam,far){if(!A.vegTiles)return;_pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);
 for(const vt of A.vegTiles.values()){const d=Math.hypot(vt.cx-cam.position.x,vt.cz-cam.position.z);const vis=d<far+TILE&&_fr.intersectsSphere(vt.sphere);for(const m of vt.ims){m.visible=vis;m.renderOrder=1+d} // nearest first, after the ground and houses: what they hide costs nothing\n
  if(vt.bush)vt.bush.visible=vis&&d<far*0.7+TILE*0.5}}
// ---------- a tree breaks at the trunk: the base stays, everything above falls ----------
// Standing trees are drawn as before. When one breaks its own picture is hidden and two pieces of the same shape, cut at the break line, take its place in
// instanced meshes shared by the whole map: nothing extra is drawn before the first tree falls, two or three draws per kind of tree after that.
// t.cut: height of the stump (0: a shrub without a trunk, falls whole). t.lo 0 to 1: how far a tank has pressed the stump down. t.fe: the angle it comes to rest at.
const CUT=1.05,LOW=0.3; // metres at size 1; metres left where a tank drove over
// middle of the crown and how far it holds the trunk off the ground, at size 1
const CROWN={leaf:[[5.6,1.3]],fir:[[5.2,.9]],birch:[[7.4,.8]],desert:[[5.2,.7],[8.3,.7]],jungle:[[9,1.9],[7.5,.7],[0,0],[7.9,1.1]]};
const FALL=[];let POOL={};const _z0=new T.Matrix4().makeScale(0,0,0),_tax=new T.Vector3(),_c1=new T.Color();
const trunkOf=t=>{const K=A.TRUNK&&A.TRUNK[A.treeKind()];return K?K[t.ty]||K[K.length-1]:null};
A.treeKind=()=>A.tropical?'jungle':A.desert?'desert':A.east?'birch':A.winter||A.M&&A.M.firs?'fir':'leaf';
// the shape above and below the line; leaves stay whole and go with the upper piece. Rough pale wood on both ends
function cutShape(geo,k){const g=geo.index?geo.toNonIndexed():geo,at=['position','normal','color'].concat(g.attributes.aL?['aL']:[]),src=at.map(n=>g.attributes[n].array),O=[0,1].map(()=>at.map(()=>[])),n=src[0].length/9;
 const put=(o,v)=>v.forEach((q,j)=>o[j].push(q[0],q[1],q[2])),mix=(p,q,t)=>p.map((u,j)=>u.map((x,d)=>x+(q[j][d]-x)*t));
 for(let i=0;i<n;i++){const V=[0,1,2].map(c=>src.map(a=>[a[i*9+c*3],a[i*9+c*3+1],a[i*9+c*3+2]]));if(src[3]&&V[0][3][2]>-.5||!src[3]&&Math.min(...V.map(v=>v[0][1]))>CUT){V.forEach(v=>put(O[1],v));continue}
  for(let s=0;s<2;s++){const q=[],inn=v=>s?v[0][1]>=CUT:v[0][1]<=CUT;for(let c=0;c<3;c++){const u=V[c],w=V[(c+1)%3];if(inn(u))q.push(u);if(inn(u)!==inn(w))q.push(mix(u,w,(CUT-u[0][1])/(w[0][1]-u[0][1])))}
   for(let c=1;c+1<q.length;c++){put(O[s],q[0]);put(O[s],q[c]);put(O[s],q[c+1])}}}
 const r=(k[0]+(k[1]-k[0])*CUT/k[2])*.98,cx=k[3]*CUT,cz=k[4]*CUT,W=[.52,.39,.23],D=[.36,.26,.15]; // linear colours: fresh wood, and its darker splinters
 const tri=(o,a,b,c,K)=>{const u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]),m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...m)||1;for(const p of[a,b,c])put(o,[p,m.map(x=>x/l),K,[0,0,-1]].slice(0,at.length))};
 const S=[];for(let i=0,p=O[0][0];i<p.length;i+=3){if(Math.abs(p[i+1]-CUT)>1e-4)continue;const x=p[i]-cx,z=p[i+2]-cz,l=Math.hypot(x,z)/r;if(l<.95||l>1.16)continue;const a=Math.atan2(z,x);if(!S.some(q=>Math.abs(q.a-a)<.05||Math.abs(q.a-a)>6.23))S.push({a,x,z})} // the corners of the trunk where it is cut
 S.sort((p,q)=>p.a-q.a);const n5=S.length;for(let i=0;i<n5;i++){const u=S[i],v=S[(i+1)%n5],A0=y=>[cx+u.x,CUT+y,cz+u.z],B0=y=>[cx+v.x,CUT+y,cz+v.z],M0=y=>[cx+(u.x+v.x)*.38,CUT+y,cz+(u.z+v.z)*.38],C0=y=>[cx,CUT+y,cz],h=[.2,.07,.27,.05,.15][i%5],d=[.06,.22,.04,.16,.09][i%5];
  tri(O[0],B0(0),A0(0),M0(h),D);tri(O[0],A0(0),C0(-.03),M0(h),W);tri(O[0],C0(-.03),B0(0),M0(h),W); // the stump
  tri(O[1],A0(0),B0(0),M0(-d),D);tri(O[1],C0(.03),A0(0),M0(-d),W);tri(O[1],B0(0),C0(.03),M0(-d),W)}
 return O.map(o=>{const q=new T.BufferGeometry();at.forEach((nm,j)=>q.setAttribute(nm,new T.Float32BufferAttribute(o[j],3)));return q})}
function cutPool(scene,ty,geo,mat,tinted){const K=A.TRUNK[A.treeKind()],k=K[ty]||K[K.length-1];if(k[2]>0)POOL[ty]={scene,geo,k,mat,tinted,n:0,cap:0,im:null}}
function poolAdd(t){const p=POOL[t.ty];if(!p)return;if(!p.g)p.g=cutShape(p.geo,p.k);
 if(p.n>=p.cap){const old=p.im;p.cap=p.cap?p.cap*2:32;p.im=p.g.map((g,j)=>{const m=new T.InstancedMesh(g,p.mat,p.cap);m.count=p.n;m.frustumCulled=false;m.renderOrder=1;m.castShadow=A.shadows;if(A.ps&&g.attributes.aL)A.ps.shade(m);
   if(p.tinted)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(p.cap*3).fill(1),3);if(old){m.instanceMatrix.array.set(old[j].instanceMatrix.array);if(p.tinted)m.instanceColor.array.set(old[j].instanceColor.array);p.scene.remove(old[j]);old[j].dispose()}p.scene.add(m);return m})}
 t.pi=p.n++;for(const m of p.im)m.count=p.n;
 const own=t.vt.sets?t.vt.sets[t.ty].can:t.vt.trunk;if(p.tinted){own.getColorAt(t.li,_c1);for(const m of p.im){m.setColorAt(t.pi,_c1);m.instanceColor.needsUpdate=true}}
 own.setMatrixAt(t.li,_z0);own.instanceMatrix.needsUpdate=true}
// where the upper piece is now: turned by t.fall round the edge of the stump
function poseTree(t,q,p){const c=t.cut||0,k=c?trunkOf(t):null,r=c?(k[0]+(k[1]-k[0])*c/k[2])*t.s:0,h=c*t.s,bx=(c?k[3]*h:0)+t.dx*r,bz=(c?k[4]*h:0)+t.dz*r;
 q.setFromAxisAngle(_tax.set(t.dz,0,-t.dx),t.fall);p.set(-bx,-h,-bz).applyQuaternion(q);p.x+=t.x+bx;p.y+=t.y+h-(t.lo||0)*Math.max(0,h-LOW);p.z+=t.z+bz}
function treeMatrix(i){const t=A.trees[i];_s.set(t.s,t.s,t.s);if(t.down)poseTree(t,_q,_p);else{_p.set(t.x,t.y,t.z);_q.identity()}_m.compose(_p,_q,_s);const V=t.vt;
 if(t.pi===undefined){if(V.sets){const m=V.sets[t.ty].can;m.setMatrixAt(t.li,_m);m.instanceMatrix.needsUpdate=true;return}V.trunk.setMatrixAt(t.li,_m);V.trunk.instanceMatrix.needsUpdate=true}
 if(!V.sets){V.can.setMatrixAt(t.li,_m);V.can.instanceMatrix.needsUpdate=true}if(t.pi===undefined)return;
 const P=POOL[t.ty].im,h=t.cut*t.s;P[1].setMatrixAt(t.pi,_m);_p.set(t.x,t.y,t.z);_q.identity();_s.y*=1-(t.lo||0)*Math.max(0,1-LOW/h);_m.compose(_p,_q,_s);P[0].setMatrixAt(t.pi,_m);P[0].instanceMatrix.needsUpdate=P[1].instanceMatrix.needsUpdate=true}
// the trunk of a felled tree, for hitshape.js: foot, end and both radii, as it lies (or falls) now
const _lq=new T.Quaternion(),_lp=new T.Vector3(),_la=new T.Vector3();
A.treeLog=function(t){let L=t.log;if(L&&L.f===t.fall&&L.lo===t.lo)return L;if(!L)L=t.log={a:[0,0,0],b:[0,0,0]};const k=trunkOf(t),s=t.s;poseTree(t,_lq,_lp);L.f=t.fall;L.lo=t.lo;
 for(const[o,y]of[[L.a,t.cut],[L.b,k[2]]]){_la.set(k[3]*y*s,y*s,k[4]*y*s).applyQuaternion(_lq).add(_lp);o[0]=_la.x;o[1]=_la.y;o[2]=_la.z}L.r0=(k[0]+(k[1]-k[0])*t.cut/k[2])*s;L.r1=k[1]*s;return L};
A.stumpH=t=>{const h=t.cut*t.s;return h-(t.lo||0)*Math.max(0,h-LOW)};
// it comes to rest with the crown (or, on a bank, the trunk) on the ground there, not flat through it
function restAngle(t){if(!t.cut)return 1.45;const K=CROWN[A.treeKind()],q=K[t.ty]||K[K.length-1],k=trunkOf(t),s=t.s,y=t.y+(t.low?Math.min(LOW,t.cut*s):t.cut*s)+k[1]*s*.7;let a=2.1;
 for(const[d,r]of[[(q[0]-t.cut)*s,q[1]*s],[(k[2]-t.cut)*s*.55,k[1]*s*.6]])a=Math.min(a,Math.PI/2+Math.asin(A.clamp((y-A.H(t.x+t.dx*d,t.z+t.dz*d)-r)/d,-.7,.5)));return a}
function startFall(t,i){t.fe=restAngle(t);if(!t.falling){t.falling=true;FALL.push(i)}
 if(!t.cut)return;const f=t.fall;t.fall=t.fe;const L=A.treeLog(t);for(const u of[0,.5,1])for(const ox of[-.5,.5])for(const oz of[-.5,.5]){const k=key(Math.floor((L.a[0]+(L.b[0]-L.a[0])*u+ox+HALF)/CELL),Math.floor((L.a[2]+(L.b[2]-L.a[2])*u+oz+HALF)/CELL));let c=A.lb.get(k);if(!c)A.lb.set(k,c=[]);if(!c.includes(i))c.push(i)}t.fall=f}
function bushMatrix(i){const b=A.bushes[i];_p.set(b.x,b.y,b.z);_e.set(0,(b.x*1.7+b.z*0.9)%6.283,0);_q.setFromEuler(_e);const bs=b.s||1;_s.set(bs*(b.flat?1.4:1.3),bs*(b.flat?0.22:1.0),bs*(b.flat?1.4:1.3));_m.compose(_p,_q,_s);b.vt.bush.setMatrixAt(b.li,_m)}
// low: a vehicle pushed it over, the stump is pressed down so it doesn't stick up through the hull
A.knockTree=function(i,dirX,dirZ,low){const t=A.trees[i];if(t.down)return;const l=Math.hypot(dirX,dirZ);t.dx=l>1e-6?dirX/l:1;t.dz=l>1e-6?dirZ/l:0;t.down=true;const k=trunkOf(t);t.cut=k&&k[2]>0?CUT:0;t.lo=0;t.low=!!low;if(!A.HEADLESS&&t.vt&&t.cut)poolAdd(t);startFall(t,i);if(!A.HEADLESS&&t.vt)treeMatrix(i);if(window.SFX)SFX.tree({x:t.x,y:t.y,z:t.z})};
A.crushStump=function(i){const t=A.trees[i];if(t.down&&t.cut&&!t.low){t.low=true;startFall(t,i)}};
A.flattenBush=function(i){const b=A.bushes[i];if(b.flat)return;b.flat=true;if(!A.HEADLESS&&b.vt){bushMatrix(i);b.vt.bush.instanceMatrix.needsUpdate=true}};
A.updateVeg=function(dt){if(A.fires.length)A.updateFires(dt);for(let n=FALL.length-1;n>=0;n--){const i=FALL[n],t=A.trees[i],v=dt*(0.4+t.fall*2.2);
  t.fall=t.fall<t.fe?Math.min(t.fe,t.fall+v):Math.max(t.fe,t.fall-dt);if(t.low&&t.lo<1)t.lo=Math.min(1,t.lo+dt*3);if(t.fall===t.fe&&(!t.low||t.lo>=1)){t.falling=false;FALL.splice(n,1)}
  if(!A.HEADLESS&&t.vt)treeMatrix(i)}};
// vegetation spatial lookup (simple buckets)
A.vegIndex=function(){A.tb=new Map();A.bb=new Map();const add=(m,x,z,i)=>{const k=key(Math.floor((x+HALF)/CELL),Math.floor((z+HALF)/CELL));let a=m.get(k);if(!a){a=[];m.set(k,a)}a.push(i)};
 A.trees.forEach((t,i)=>add(A.tb,t.x,t.z,i));A.bushes.forEach((b,i)=>add(A.bb,b.x,b.z,i))};
A.vegKey=key;A.vegNear=function(m,x,z){return m.get(key(Math.floor((x+HALF)/CELL),Math.floor((z+HALF)/CELL)))||[]};
// ---------- fires in trees, bushes/grass and huts (white phosphorus): A.burnAt(x,z,r,p) lights what is within r (chance p each). Fires spread
// slowly to neighbours (less in rain and snow), scorch then char what burns, drop some burnt trees and flatten burnt grass. State only:
// wp.js draws the flames and smoke from A.fires. Cap: A.fireCap (wp.js sets it per quality).
A.fires=[];A.fireCap=40;A.fireStats={lit:0,burnt:0};
const _fc=new T.Color(),CHAR=new T.Color(0.07,0.065,0.06),SCORCH=new T.Color(0.42,0.27,0.12),_ft=[];
function vegIm(k,o){if(!o.vt)return null;return k==='tree'?(o.vt.sets?(o.vt.sets[o.ty]&&o.vt.sets[o.ty].can):o.vt.can):o.vt.bush}
function tint(k,o,f){if(A.HEADLESS)return;const im=vegIm(k,o);if(!im||!im.instanceColor)return;if(!o.c0){im.getColorAt(o.li,_fc);o.c0=_fc.clone()} // f: 0 own colour, 0.5 scorched, 1 charred
 _fc.copy(o.c0).lerp(SCORCH,Math.min(1,f*2)*0.75);if(f>0.5)_fc.lerp(CHAR,(f-0.5)*2);im.setColorAt(o.li,_fc);im.instanceColor.needsUpdate=true;if(o.pi!==undefined&&POOL[o.ty].tinted)for(const m of POOL[o.ty].im){m.setColorAt(o.pi,_fc);m.instanceColor.needsUpdate=true}}
function light(k,o,i,gen){if(o.burn||A.fires.length>=A.fireCap)return false;if(k==='hut'&&!o.alive)return false;
 const f={k,o,i,gen:gen||0,t:0,sp:A.rand(2,4.5),tt:0,x:o.x,z:o.z};
 if(k==='tree'){f.y=o.y;if(o.down&&o.cut){const L=A.treeLog(o);f.x=(L.a[0]+L.b[0])/2;f.z=(L.a[2]+L.b[2])/2;f.y=Math.min(L.a[1],L.b[1])-.5}f.h=(o.down?1.6:6.5)*o.s;f.r=(o.down?3:2.2)*o.s;f.life=A.rand(24,42)}
 else if(k==='bush'){const s=o.s||1;f.y=o.y;f.h=1.4*s;f.r=1.3*s;f.life=A.rand(7,14)}
 else{const hy=o.hy||2;f.y=o.y-hy;f.h=hy*2+1.2;f.r=Math.max(o.hx||3,o.hz||3)*0.75;f.life=A.tropical?A.rand(32,52):A.rand(12,20);f.dmgT=A.rand(3,5)}
 o.burn=1;A.fires.push(f);A.fireStats.lit++;return true}
A.burnAt=function(x,z,r,p,gen,max){p=p==null?1:p;max=max||99;let n=0;if(!A.tb)return 0;
 const x0=Math.floor((x-r+HALF)/CELL),x1=Math.floor((x+r+HALF)/CELL),z0=Math.floor((z-r+HALF)/CELL),z1=Math.floor((z+r+HALF)/CELL);
 for(let ix=x0;ix<=x1;ix++)for(let iz=z0;iz<=z1;iz++){const k=key(ix,iz);
  for(const i of A.tb.get(k)||[]){const t=A.trees[i];if(t.burn||n>=max)continue;const d=Math.hypot(t.x-x,t.z-z);if(d<r&&Math.random()<p*(d<r*0.5?1:0.7)&&light('tree',t,i,gen))n++}
  for(const i of A.bb.get(k)||[]){const b=A.bushes[i];if(b.burn||n>=max)continue;if(Math.hypot(b.x-x,b.z-z)<r&&Math.random()<p&&light('bush',b,i,gen))n++}}
 if(!A.desert){A.solidsNear(x,z,r,_ft);for(const o of _ft){if(o.kind!=='house'||!o.alive||o.burn||n>=max)continue; // thatch and bamboo go up; a European house only burns at its roof and windows for a while
  if(Math.hypot(o.x-x,o.z-z)<r+o.r*0.5&&Math.random()<p*(A.tropical?0.9:0.35)&&light('hut',o,-1,gen))n++}}
 return n};
A.updateFires=function(dt){if(!A.fires.length)return;const wx=A.weather&&A.weather.name||'',wet=(/rain|monsoon|storm|snow/.test(wx)?0.45:1)*(A.winter?0.45:1);
 for(let i=A.fires.length-1;i>=0;i--){const f=A.fires[i],o=f.o;f.t+=dt;const k=f.t/f.life;
  if((f.tt-=dt)<=0){f.tt=0.5;if(f.k!=='hut')tint(f.k,o,Math.min(1,k*1.15))}
  if(f.k==='hut'){if(!o.alive)f.t=f.life;else{if(A.tropical&&(f.dmgT-=dt)<=0){f.dmgT=A.rand(3.5,5);A.damageSolid(o,o.max*0.15,o.x,o.y,o.z,false)}
   if(o.link&&o.link.alive&&!o.link.burn&&f.t>A.rand(3,6))light('hut',o.link,-1,f.gen)}}
  if((f.sp-=dt)<=0){f.sp=A.rand(3,6);if(f.gen<5&&k>0.12&&k<0.85&&Math.random()<0.65*wet)A.burnAt(f.x,f.z,f.k==='tree'?9:f.k==='hut'?10:5,0.4*wet,f.gen+1,2)}
  if(f.t>=f.life){o.burn=2;A.fireStats.burnt++;A.fires.splice(i,1);
   if(f.k==='tree'){tint('tree',o,1);if(!o.down&&Math.random()<0.3)A.knockTree(f.i,A.rand(-1,1),A.rand(-1,1))}
   else if(f.k==='bush'){tint('bush',o,1);A.flattenBush(f.i)}}}};
// ---------- desert biome (North Africa: El Alamein, Tobruk): sand and pale stone, gravel, wadis, the anti-tank ditch, flat-roofed houses,
// sangars, wire and minefield signs, oil drums, telegraph poles, camel thorn and a few palms. Only maps with biome:'desert' call these. ----------
const DW={lines:[],signs:[]}; // cosmetic wire and minefield signs, gathered while building and drawn as one mesh
function desertFields(M,W){M.wadis=(M.wadis||[]).map(w=>({pts:w.pts.map(W),w:w.w||24,d:w.d||2.5}));
 for(const k of['atditch','minefields','wire'])M[k]=(M[k]||[]).map(P=>P.map(W));M.ditchGaps=(M.ditchGaps||[]).map(W);M.sangars=(M.sangars||[]).map(W);
 for(const k of['outcrops','gravel','scrub'])M[k]=(M[k]||[]).map(c=>[c[0]-HALF,c[1]-HALF,c[2]]);M.wrecks=(M.wrecks||[]).map(c=>[c[0]-HALF,c[1]-HALF,c[2]||0]);DW.lines=[];DW.signs=[]}
function ditchOpen(x,z,M){for(const g of M.ditchGaps)if(Math.hypot(x-g[0],z-g[1])<14)return true;for(const r of M.roads)if(polyDist(x,z,r)<13)return true;return false}
function desertH(x,z,h,M){ // dry wadis: a flat sandy bed with soft banks; the anti-tank ditch: a 2 m cut, filled in where roads and breaches cross
 for(const w of M.wadis){const d=polyDist(x,z,w.pts),hw=w.w/2;if(d<hw+10){const t=A.clamp((d-hw*0.5)/(hw*0.5+10),0,1);h-=w.d*(0.5+0.5*Math.cos(Math.PI*t))}}
 for(const P of M.atditch){const d=polyDist(x,z,P);if(d<5&&!ditchOpen(x,z,M))h-=1.9*(0.5+0.5*Math.cos(Math.PI*d/5))}
 return h}
function desertCol(c,x,z,M){
 if(A.isWater(x,z)){c.setRGB(0.27,0.40,0.42);return}
 const n1=Math.sin(x*0.0097+0.7)*Math.cos(z*0.0113-1.1)*0.5+Math.sin(x*0.031-z*0.024+1.9)*0.3+0.5;const m=A.clamp((n1-0.3)*1.5,0,1);
 c.setRGB(0.76-m*0.08,0.66-m*0.03,0.49+m*0.06); // pale sand <-> pale limestone
 const n2=Math.sin(x*0.047+z*0.029+0.3)*Math.sin(z*0.053-x*0.021+2.2);let gv=A.clamp((n2-0.42)*2.2,0,1)*0.45;
 for(const g of M.gravel){const dd=Math.hypot(x-g[0],z-g[1]);if(dd<g[2]+10)gv=Math.max(gv,A.clamp(1-(dd-g[2]*0.6)/(g[2]*0.4+10),0,1)*(0.5+0.25*(n2*0.5+0.5)))}
 if(gv>0){c.r+=(0.53-c.r)*gv;c.g+=(0.47-c.g)*gv;c.b+=(0.38-c.b)*gv} // darker serir gravel
 let ro=0;for(const o of M.outcrops){const dd=Math.hypot(x-o[0],z-o[1]);if(dd<o[2]+12)ro=Math.max(ro,A.clamp(1-(dd-o[2]*0.5)/(o[2]*0.5+12),0,1))}
 if(ro>0){const k=ro*0.65;c.r+=(0.62-c.r)*k;c.g+=(0.57-c.g)*k;c.b+=(0.49-c.b)*k}
 if(M.dem){const gx=baseH(x+7,z,M)-baseH(x-7,z,M),gz=baseH(x,z+7,M)-baseH(x,z-7,M),sl=Math.hypot(gx,gz)/14,k=A.clamp((sl-.035)*11,0,.72)*(.8+.2*n2),d=1+A.clamp((gx-gz)*.05,-.13,.1); // bare rock on real slopes, a little light and shade
  c.r+=(.50-c.r)*k;c.g+=(.43-c.g)*k;c.b+=(.34-c.b)*k;c.r*=d;c.g*=d;c.b*=d}
 for(const w of M.wadis){const dd=polyDist(x,z,w.pts),hw=w.w/2;if(dd<hw+9){const k=A.clamp(1-(dd-hw*0.5)/(hw*0.5+9),0,1)*0.55;c.r+=(0.74-c.r)*k;c.g+=(0.62-c.g)*k;c.b+=(0.46-c.b)*k}} // silty wadi beds
 let ch=0;for(const p of M.points){const dd=Math.hypot(x-p.x,z-p.z);if(dd<55)ch=Math.max(ch,(1-dd/55)*0.4)}
 for(const k in M.hq){const h=M.hq[k],dd=Math.hypot(x-h[0],z-h[1]);if(dd<70)ch=Math.max(ch,(1-dd/70)*0.3)}
 if(ch>0){c.r+=(0.62-c.r)*ch;c.g+=(0.53-c.g)*ch;c.b+=(0.41-c.b)*ch} // churned by tracks round the points and HQs
 let tw=0;for(const t of M.towns){const dd=Math.hypot(x-t[0],z-t[1]);if(dd<t[2])tw=Math.max(tw,(1-dd/t[2])*0.4)}
 if(tw>0){c.r+=(0.82-c.r)*tw;c.g+=(0.76-c.g)*tw;c.b+=(0.64-c.b)*tw} // pale, packed dust in the streets
 for(const P of M.atditch){const dd=polyDist(x,z,P);if(dd<6&&!ditchOpen(x,z,M)){const k=(1-dd/6)*0.55;c.r+=(0.50-c.r)*k;c.g+=(0.43-c.g)*k;c.b+=(0.33-c.b)*k}}
 for(const r of M.rivers){const dd=polyDist(x,z,r.pts);if(dd<r.w/2+9){const k=A.clamp(1-(dd-r.w/2)/9,0,1)*0.5;c.r+=(0.60-c.r)*k;c.g+=(0.54-c.g)*k;c.b+=(0.43-c.b)*k}}} // damp sand at the waterline
function buildDesertRibbons(scene,M){if(M.pools.length&&A.tobruk)A.tobruk.sea(scene,M);
 for(const r of M.roads)scene.add(ribbon(r,7.5,(x,z)=>A.H(x,z)+0.3,A.mat(0xb59f7b)));
 {const V=[],C=[],I=[];for(const r of M.roads){stripInto(V,C,I,r,0.9,1.75,0.38,0x8c7656,8);stripInto(V,C,I,r,0.9,-1.75,0.38,0x8c7656,8);stripInto(V,C,I,r,1.0,0,0.37,0xc8b38d,8);
   stripInto(V,C,I,r,1.3,3.9,0.34,0xa48d6a,8);stripInto(V,C,I,r,1.3,-3.9,0.34,0xa48d6a,8)} // tyre ruts, a pale crown, sand drifted onto the edges
  for(const P of M.atditch){let run=[];const flush=()=>{if(run.length>1){stripInto(V,C,I,run,3.2,0,0.12,0x5f5141,4);stripInto(V,C,I,run,2.2,-5.6,0.2,0xc2ad86,4)}run=[]}; // dark ditch floor, pale spoil bank on the defenders' side
   for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s2=0;s2<L;s2+=4){const x=a[0]+(b[0]-a[0])*s2/L,z=a[1]+(b[1]-a[1])*s2/L;if(ditchOpen(x,z,M))flush();else run.push([x,z])}}flush()}
  const m=mergedStrips(V,C,I,-4);if(m)scene.add(m)}
 desertTrails(scene,M);
 {const V=[],C=[],I=[];for(const r of M.rails){stripInto(V,C,I,r,4.4,0,0.3,0x8b8172,10); // ballast, sleepers, the two rails
   for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;for(let t=0.8;t<L;t+=1.7){const px=a[0]+ux*t,pz=a[1]+uz*t;stripInto(V,C,I,[[px+uz*1.3,pz-ux*1.3],[px-uz*1.3,pz+ux*1.3]],0.28,0,0.4,0x5a4a38,4)}}
   for(const sd of[-0.72,0.72])stripInto(V,C,I,r,0.13,sd,0.46,0x3d3934,10)}
  const m=mergedStrips(V,C,I,-5);if(m)scene.add(m)}
 for(const b of A.bridges){const m=new T.Mesh(new T.BoxGeometry(9,0.8,24),A.mat(0x9a8c74));m.position.set(b[0],A.H(b[0],b[1])-0.14,b[1]);m.rotation.y=b[2]||0;scene.add(m)}}
function desertTrails(scene,M){ // pale tyre and track marks across the open desert, HQs to points and between points
 const V=[],C=[],I=[];const P=M.points,hq=M.hq;const legs=[[hq.US,P[0]],[hq.GER,P[2]],[P[0],P[1]],[P[1],P[2]],[hq.US,P[1]],[hq.GER,P[1]],[P[0],P[2]]];const xy=o=>Array.isArray(o)?o:[o.x,o.z];
 legs.forEach(([a0,b0])=>{const a=xy(a0),b=xy(b0);for(let n=0;n<2;n++){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;const ph=A.sr()*6.28,amp=A.rand(10,30),lat=(n?1:-1)*A.rand(6,26);
  let run=[];const flush=()=>{if(run.length>1){stripInto(V,C,I,run,0.7,1.5,0.17,0x9c8564,6);stripInto(V,C,I,run,0.7,-1.5,0.17,0x9c8564,6);stripInto(V,C,I,run,2.2,0,0.15,0xc6b08a,6)}run=[]};
  for(let s2=20;s2<L-20;s2+=6){const t=s2/L,w=Math.sin(t*Math.PI*2.2+ph)*amp*Math.sin(t*Math.PI)+lat;const x=a[0]+dx*s2-dz*w,z=a[1]+dz*s2+dx*w;
   if(Math.abs(x)>HALF-3||Math.abs(z)>HALF-3||!farFromBusy(x,z,M,6)){flush();continue}run.push([x,z])}flush()}});
 const m=mergedStrips(V,C,I,-2);if(m)scene.add(m)}
// buildings: flat roofs behind a low parapet; whitewashed in Tobruk, mud brick and pale stone on the El Alamein plain
const WHITE=[0xe8e2d4,0xdfd8c6,0xece7da,0xd9d0bd,0xe3dccb],MUD=[0xb49874,0xa68c69,0xbfa27b,0x9d8462,0xc2ab86],DOORS=[0x5a7a86,0x4a3a2a,0x6e8a5a,0x3e5a74,0x7a4a2e];
const DSPAWN=[0xc9b48e,0xb8a27c,0xd2bf9a],STONE=[0xa69780,0x9a8c74,0xb3a487],DRUM=[0x4f5a3c,0x6b5838,0x3f4b55,0x7a3c2a];
function flatTop(b,w,h,d,pc){const t=0.32,ph=0.6;b.box(w*1.005,0.14,d*1.005,pc,0,h/2+0.02,0);for(const s of[-1,1]){b.box(w*1.02,ph,t,pc,0,h/2+ph/2,s*(d/2-t/2+0.01));b.box(t,ph,d*1.02,pc,s*(w/2-t/2+0.01),h/2+ph/2,0)}}
function stoneRuin(scene,x,z,yaw,w,d,pl){let k=0;const R=(a,c)=>{const v=Math.sin(x*12.99+z*78.2+(++k)*37.7)*43758.5;return a+(c-a)*(v-Math.floor(v))},c=Math.cos(yaw),s=Math.sin(yaw),ST=[0xa69780,0x9a8c74,0xb3a487,0x9d907a],TK=.62;let first=null;
 // one piece of wall, its broken top in steps that bullets follow too
 const wall=(lx,lz,ry,L,hs)=>{const H=Math.max(...hs),n=hs.length,o=addChunk(scene,x+lx*c+lz*s,z-lx*s+lz*c,yaw+ry,L,H,TK,ST[0],'wall',700,undefined,{bare:1,extra:(b,w,h,d)=>{const y0=-h/2,g=w/n,B=(cl,x,y,z,a,hh,q,rz,ry)=>b.add(bgeo(),cl,x,y,z,0,ry||0,rz||0,a,hh,q);
   for(let i=0;i<n;i++){const X=-w/2+g*(i+.5),t=hs[i];B(ST[(i+k)%4],X,y0+t/2,0,g+.01,t,d);
    for(let j=0;j<3;j++)B(ST[j],X+(j-1)*g*.32,y0+t+R(-.06,.14),R(-.08,.08),g*R(.26,.4),R(.18,.42),d*R(.6,.98),R(-.15,.15),R(-.3,.3)); // loose stones along the break
    for(const e of[-1,1])if(R(0,1)<.72){const a=g*R(.7,1),hh=t*R(.45,.88);B(pl,X+(g-a)*R(-.5,.5),y0+.05+hh/2+R(0,.1)*t,e*(d/2+.02),a,hh,.05,R(-.03,.03))}} // what is left of the plaster
   }});if(!o)return;o.tops=hs.map(t=>-H/2+t);first=first||o;return o};
 const h=3.5;wall(0,-d/2,0,w,[h,h*.94,h*.62,h*.5,h*.8,h*.97].map(v=>v*R(.9,1)));wall(-w/2,0,Math.PI/2,d,[h*.98,h*.7,h*.42,h*.33].map(v=>v*R(.88,1)));wall(w/2,-d*.12,Math.PI/2,d*.7,[h*.3,h*.52,h*.85].map(v=>v*R(.88,1)));
 wall(-w*.32,d/2,0,w*.34,[h*.9,h*.66].map(v=>v*R(.88,1)));wall(w*.3,d/2,0,w*.36,[h*.44,h*.72,h*.3].map(v=>v*R(.88,1)));
 // the roof: two slabs, one leaning on the back wall, bent rods at their edges, stones round them
 const o=addChunk(scene,x-d*.08*s,z-d*.08*c,yaw,w*.66,.9,d*.5,ST[2],'rubble',9999,undefined,{bare:1,extra:(b,w,h,d)=>{const B=(cl,x,y,z,rx,ry,rz,a,hh,q)=>b.add(bgeo(),cl,x,y,z,rx,ry,rz,a,hh,q);B(0xb9b6ac,-w*.22,.5,-d*.25,-.62,.12,.08,w*.5,.2,d*.95);B(0xa89e8b,w*.26,.02,d*.1,.16,-.3,-.14,w*.46,.2,d*.7);
   for(let i=0;i<6;i++)B(0x3a2d24,-w*.42+i*w*.085,.78+R(-.1,.15),d*.16+R(0,.2),R(.2,1.1),R(-.4,.4),R(-.5,.5),.035,.035,R(.6,1.2));
   for(let i=0;i<14;i++){const g=R(.3,.8);B(ST[i%4],R(-.62,.62)*w,-h/2+.2+R(0,.35),R(-.6,.75)*d,R(-.4,.4),R(0,3),R(-.4,.4),g,g*.6,g*.8)}B(0x5a4a38,w*.1,.35,0,.3,.7,.2,.14,.14,3)}});if(o)o.rubble=true;return first||o}
function dhouse(scene,x,z,yaw,style,ci){const st=style||'town';for(const r of A.M.rails)if(polyDist(x,z,r)<10)return null;
 const tall=st==='town'&&(ci%5<2)&&(ci%5===0||A.mapKey!=='tobruk'),w=st==='barn'?A.rand(10,13):A.rand(7,10),d=st==='barn'?A.rand(7,9):A.rand(6,8),h=tall?A.rand(6.2,7.0):st==='town'?A.rand(3.8,4.5):A.rand(3.2,3.8);
 if(A.mapKey==='elalamein'||!free(x,z,Math.max(w,d)*0.55))return null;const wh=A.M.whitewash?(ci%7)!==3:(ci%4)===1;
 const col=wh?WHITE[ci%WHITE.length]:MUD[ci%MUD.length],pc=wh?0xf1ece0:0xa88e6a,dc=DOORS[ci%DOORS.length],tank=(ci%6)===2;
 const ox=Math.cos(yaw)*w/4,oz=-Math.sin(yaw)*w/4;
 const ex=door=>(b,ww,hh,dd)=>{flatTop(b,ww,hh,dd,pc);const fl=hh>5.5?2:1;for(let f=0;f<fl;f++){const y=-hh/2+hh*(fl===2?0.3+f*0.42:0.55);
   for(const s of[-1,1]){b.box(ww*0.2,hh*(fl===2?0.12:0.16),0.06,0x2a2622,s*ww*0.2,y,dd/2+0.02);b.box(ww*0.2,hh*(fl===2?0.12:0.16),0.06,0x2a2622,s*ww*0.2,y,-dd/2-0.02)}}
  if(door){b.box(1.0,2.0,0.07,dc,ww*0.1,-hh/2+1.0,dd/2+0.03);if(tank)b.cyl(0.55,1.1,8,0x6a6a62,ww*0.25,hh/2+0.75,-dd*0.2)}}; // water tank on some roofs
 if(A.mapKey==='tobruk'&&(A._ruins||ci%9===4)){const o=stoneRuin(scene,x,z,yaw,w,d,wh?col:0xd9d0bd);return [o,o,w,d]}
 const a=addChunk(scene,x-ox,z-oz,yaw,w/2,h,d,col,'house',st==='barn'?700:850,undefined,{extra:ex(true)}),b2=addChunk(scene,x+ox,z+oz,yaw,w/2,h,d,col,'house',st==='barn'?700:850,undefined,{extra:ex(false)});
 a.link=b2;b2.link=a;a.style=b2.style='desert';a.half=-1;b2.half=1;a.door=[[w*0.05,d/2,1,2,dc]];return [a,b2,w,d]}
function desertWall(scene,x,z,yaw,kind){
 if(kind==='sand')return addChunk(scene,x,z,yaw,3,1.1,1.0,0xd2bd92,'wall',420,undefined,{extra:(b,w,h,d)=>{for(let i=0;i<5;i++)b.box(w*.19,.2+.07*((i*7)%3),d*(.62+.1*((i*5)%3)),0xd2bd92,-w*.4+w*.2*i,h/2+.02,(i%2?.07:-.06),0,(i%3-1)*.12,(i%2?.05:-.05));for(let i=0;i<4;i++){const s=i%2?1:-1;b.add(ico(),0xc8b184,(i<2?-.25:.27)*w,-h/2+.12,s*d*.5,0,i*.7,0,1.15,.38+.08*i,.55);b.add(ico(),i%3?0xa69780:0xb3a487,(i-1.5)*.24*w,-h/2+.3,-s*(d*.5+.2),i,i*2,0,.24,.18,.2)}}});
 if(kind==='fence')return addChunk(scene,x,z,yaw,4,0.8,0.7,0x9d907a,'wall',220,undefined,{extra:(b,w,h,d)=>{b.box(w*0.5,0.3,d*0.9,0x8a7e6a,-w*0.2,h/2+0.1,0,0,0.1,0);b.box(w*0.4,0.26,d*0.8,0xb0a28a,w*0.25,h/2+0.08,0)}}); // dry-stone field wall
 if(kind==='foxhole'||kind==='pit')return addChunk(scene,x,z,yaw,2.6,0.7,1.1,0xa39478,'wall',300,undefined,{extra:(b,w,h,d)=>{b.add(ico(),0x938670,-w*0.25,h/2,0,0.3,0.2,0,0.7,0.45,0.6);b.add(ico(),0xae9f84,w*0.2,h/2,0.1,0,0.6,0,0.6,0.4,0.55)}});
 const wh=A.M.whitewash;return addChunk(scene,x,z,yaw,4,1.7,0.6,wh?0xddd5c3:0xb09572,'wall',320,undefined,{extra:(b,w,h,d)=>b.box(w*1.03,0.14,d*1.15,wh?0xeee8da:0x9e8564,0,h/2,0)})}
let _dome=null;const dome=()=>_dome||(_dome=new T.SphereGeometry(1,10,5,0,Math.PI*2,0,Math.PI/2));
function desertLandmark(scene,x,z,name){const yaw=0.08,n0=A.solids.length;if(A.tobruk&&/church/i.test(name))return A.tobruk.church(scene,x,z);if(!/mosque/i.test(name)){dhouse(scene,x,z,yaw,'town',2);return}
 const C=0xebe5d7,P=0xf3efe5;const hall=addChunk(scene,x,z,yaw,15,7,15,C,'landmark',99999,undefined,{extra:(b,w,h,d)=>{flatTop(b,w,h,d,P);b.add(dome(),0xe4ddcc,0,h/2+0.15,0,0,0,0,4.8,4.4,4.8);b.cyl(0.06,1.2,4,0x8a7a50,0,h/2+5,0);
   for(let i=-1;i<=1;i++)for(const s of[-1,1]){b.box(1.5,3.2,0.08,0x3a342c,i*4.4,-h/2+2.6,s*(d/2+0.02));b.add(dome(),0x3a342c,i*4.4,-h/2+4.2,s*(d/2+0.02),Math.PI/2*s,0,0,0.75,0.08,0.75)}
   b.box(2.2,3.8,0.1,0x2e5a4a,0,-h/2+1.9,d/2+0.04)}});hall.chip=true;
 const ex=Math.cos(yaw),ez=-Math.sin(yaw),fx=Math.sin(yaw),fz=Math.cos(yaw);
 const mn=addChunk(scene,x+ex*10.6+fx*6,z+ez*10.6+fz*6,yaw,4.2,24,4.2,C,'landmark',99999,undefined,{extra:(b,w,h,d)=>{b.box(5.6,0.45,5.6,P,0,h*0.25,0);b.box(5,0.8,5,0xd8cfbb,0,h*0.25+0.6,0);
   for(const s of[-1,1])b.box(0.5,1.4,0.06,0x2a2622,0,h*0.05+s*3,d/2+0.02);b.cyl(1.5,2.6,8,C,0,h/2+1.3,0);b.add(dome(),0xdcd2bd,0,h/2+2.6,0,0,0,0,1.7,1.9,1.7);b.cyl(0.05,1.4,4,0x8a7a50,0,h/2+4.6,0)}});fallable(mn,{stump:6,cuts:[12,19],col:C,avoid:[(x-mn.x)/Math.hypot(x-mn.x,z-mn.z),(z-mn.z)/Math.hypot(x-mn.x,z-mn.z)]});
 for(const s of[-1,1])wallLine(scene,x-ex*12*s-fx*10,z-ez*12*s-fz*10,x-ex*12*s+fx*12,z-ez*12*s+fz*12,'wall',3);if(A.halls)A.halls.pend.push(['mosque',A.solids.slice(n0).filter(o=>o===hall)])} // courtyard walls
function sangar(x,z,yaw){if(!free(x,z,4.5)||nearestRoad(x,z,A.M.roads)[0]<8||wetOrIce(x,z))return false;const R=3.4; // dry-stone ring, open at the back (yaw)
 for(let i=1;i<7;i++){const a=yaw+i/7*Math.PI*2,px=x+Math.sin(a)*R,pz=z+Math.cos(a)*R;
  addChunk(null,px,pz,a+Math.PI/2,3.1,0.95,1.1,STONE[(i+Math.abs(Math.round(x)))%3],'wall',380,undefined,{extra:(b,w,h,d)=>{b.add(ico(),0x9a8c74,-w*0.28,h*0.45,0,0.2,0.5,0,0.62,0.4,0.55);b.add(ico(),0xb3a487,w*0.22,h*0.4,0.05,0.4,0.1,0,0.7,0.36,0.6);b.add(oct(),0x8c806b,0,h*0.5,-0.1,0,0.8,0,0.5,0.3,0.5)}})}return true}
function scrape(x,z,yaw){if(!free(x,z,6)||nearestRoad(x,z,A.M.roads)[0]<9)return; // a hull-down tank scrape: spoil berm and sandbags in front, low banks at the sides
 const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);
 addChunk(null,x+fx*4,z+fz*4,yaw,7,1.25,1.8,0xbca784,'wall',600,undefined,{extra:(b,w,h,d)=>{b.box(w*0.8,0.35,d*0.6,0xb9a47a,0,h/2+0.15,0.2);b.add(ico(),0xa89474,w*0.45,0,0,0,0.3,0,0.9,0.6,0.9)}});
 for(const s of[-1,1])addChunk(null,x+ex*s*3.8-fx*0.6,z+ez*s*3.8-fz*0.6,yaw+Math.PI/2,5,0.9,1.4,0xc0ab88,'wall',450,undefined,{})}
function dpost(x,z,yaw){if(!free(x,z,6))return; // a Tobruk perimeter post: concrete, sunk to the roof, sandbagged, wired round
 addChunk(null,x,z,yaw,8,1.7,7,0xa8a196,'bunker',5000,undefined,{extra:(b,w,h,d)=>{b.box(w*0.55,0.32,0.1,0x1c1a17,0,h*0.12,d/2+0.02);b.box(w*1.18,0.3,d*1.18,0xc2b28e,0,h/2+0.08,0);b.box(w*1.35,0.6,d*1.35,0xbfae88,0,-h/2+0.25,0);b.box(1.2,0.7,1.2,0x8f887c,w*0.3,h/2+0.4,-d*0.2)}});
 const fx=Math.sin(yaw),fz=Math.cos(yaw),ex=Math.cos(yaw),ez=-Math.sin(yaw);wallLine(null,x-ex*14+fx*7,z-ez*14+fz*7,x-ex*6+fx*7,z-ez*6+fz*7,'sand');wallLine(null,x+ex*6+fx*7,z+ez*6+fz*7,x+ex*14+fx*7,z+ez*14+fz*7,'sand');
 wireRing(x,z,22,yaw+Math.PI)}
function wireRing(x,z,r,gap){const P=[];for(let k=0;k<=20;k++){const a=gap+0.5+k/20*(Math.PI*2-1);P.push([x+Math.sin(a)*r,z+Math.cos(a)*r])}DW.lines.push(P)}
function wreckTank(x,z,yaw){if(!free(x,z,5)||nearestRoad(x,z,A.M.roads)[0]<7||wetOrIce(x,z))return; // burnt out: rust-brown and soot, the turret knocked askew
 return tchunk(x,z,yaw,3.1,2.3,6,'bunker',99999,(b,w,h,d,y0)=>{const R=0x5a4636,K=0x2a2520,S=0x6e5843;b.box(w*0.86,1.05,d,R,0,y0+0.95,0);b.box(w*0.16,0.85,d*1.02,K,-w*0.43,y0+0.45,0);b.box(w*0.16,0.85,d*1.02,K,w*0.43,y0+0.45,0);
  b.box(w*0.7,0.75,d*0.42,S,0.15,y0+1.85,-0.2,0.05,0.45,0.1);b.cyl(0.07,2.8,6,K,0.9,y0+1.9,1.1,Math.PI/2-0.12,0.45,0);b.box(w*0.5,0.12,1.2,0x1e1a16,-0.2,y0+1.5,d*0.38)},true)}
function wreckTruck(x,z,yaw,burnt){if(!free(x,z,4)||nearestRoad(x,z,A.M.roads)[0]<5.5||wetOrIce(x,z))return;const B=burnt?0x342c25:0xa38c63,C2=burnt?0x423629:0x917b55;
 return tchunk(x,z,yaw,2.3,2.5,6.2,'wall',burnt?99999:500,(b,w,h,d,y0)=>{b.box(w,0.45,d,0x2a2622,0,y0+0.75,0);b.box(w*0.95,1.4,1.8,B,0,y0+1.7,d*0.3);b.box(w*0.9,0.8,1.2,C2,0,y0+1.35,d*0.42+0.85);b.box(w,1.0,d*0.55,C2,0,y0+1.5,-d*0.18);
  if(!burnt)b.box(w*1.02,0.9,d*0.55,0xb8a074,0,y0+2.35,-d*0.18);for(const sx of[-1,1])for(const sz of[-0.3,0.3])b.cyl(0.45,0.3,8,0x1e1c1a,sx*w*0.45,y0+0.45,sz*d,0,0,Math.PI/2)},burnt)}
function drums(x,z,yaw){if(!free(x,z,2)||wetOrIce(x,z))return null;const s=Math.abs(Math.round(x*3+z*7)); // oil and fuel drums
 return tchunk(x,z,yaw,2.0,0.95,1.4,'wall',50,(b,w,h,d,y0)=>{let k=s;for(const i of[-0.62,0,0.62])for(const j of[-0.35,0.35]){if((k++)%5===4)continue;b.cyl(0.29,0.9,8,DRUM[k%4],i,y0+0.45,j);b.cyl(0.3,0.05,8,0x2a2622,i,y0+0.92,j)}
  if(s%3===0)b.cyl(0.29,0.9,8,DRUM[s%4],0.3,y0+0.3,d*0.5+0.4,0,0,Math.PI/2)})}
function jerrycans(x,z,yaw){if(!free(x,z,2)||wetOrIce(x,z))return null;const s=Math.abs(Math.round(x*5+z*3));
 return tchunk(x,z,yaw,1.6,0.5,1.0,'wall',40,(b,w,h,d,y0)=>{let k=s;for(let i=0;i<4;i++)for(let j=0;j<2;j++){const c=(k++)%3;b.box(0.16,0.47,0.34,c===0?0x5d6440:c===1?0xb3a072:0x6e5e3c,-0.54+i*0.36,y0+0.235,-0.22+j*0.44)}
  if(s%2)for(let i=0;i<3;i++)b.box(0.16,0.47,0.34,0x5d6440,-0.36+i*0.36,y0+0.705,0)})}
function drock(x,z){if(!free(x,z,3)||wetOrIce(x,z))return;const w=A.rand(2.5,5),h=A.rand(1.2,2.6),d=A.rand(2.5,4.5),c=STONE[Math.abs(Math.round(x+z))%3];
 tchunk(x,z,A.rand(0,3),w,h,d,'bunker',4000,(b,ww,hh,dd,y0)=>{b.add(ico(),c,0,y0+hh*0.4,0,0.3,0.5,0,ww*0.6,hh*0.6,dd*0.6);b.add(oct(),0x8f826c,ww*0.2,y0+hh*0.65,0,0,0.4,0.2,ww*0.35,hh*0.4,dd*0.35)})}
function fort(scene,x,z,yaw){const S=40,ex=Math.cos(yaw),ez=-Math.sin(yaw),fx=Math.sin(yaw),fz=Math.cos(yaw); // an old Italian fort: a square of stone walls, blockhouses at the corners
 const seg=(lx,lz,wy)=>{const px=x+ex*lx+fx*lz,pz=z+ez*lx+fz*lz;if(wetOrIce(px,pz)||nearestRoad(px,pz,A.M.roads)[0]<6||!free(px,pz,1.5))return;
  addChunk(null,px,pz,yaw+wy,4,2.8,1.2,0xc9bb9c,'wall',900,undefined,{extra:(b,w,h,d)=>{b.box(w*1.02,0.2,d*1.1,0xb5a686,0,h/2,0);for(const q of[-1,1])b.box(0.8,0.5,d*1.1,0xd6caae,q*w*0.3,h/2+0.35,0)}})};
 for(let i=-S/2+2;i<=S/2-2;i+=4){if(Math.abs(i)>5){seg(i,-S/2,0);seg(i,S/2,0)}seg(-S/2,i,Math.PI/2);if(Math.abs(i)>5)seg(S/2,i,Math.PI/2)}
 for(const a of[-1,1])for(const c of[-1,1]){const px=x+ex*a*(S/2+1)+fx*c*(S/2+1),pz=z+ez*a*(S/2+1)+fz*c*(S/2+1);if(free(px,pz,3.5))addChunk(null,px,pz,yaw,6,3.6,6,0xbfb193,'bunker',3200,undefined,{extra:(b,w,h,d)=>{flatTop(b,w,h,d,0xd2c5a8);b.box(w*0.5,0.3,0.08,0x1c1a17,0,h*0.15,d/2+0.02);b.box(0.08,0.3,d*0.5,0x1c1a17,w/2+0.02,h*0.15,0)}})}
 dhouse(scene,x-ex*8,z-ez*8,yaw,'barn',3);drums(x+ex*10,z+ez*10,yaw)}
function harbour(scene,x,z,M){ // the quay along the shore, bollards and cargo, a crane, and ships sunk in the harbour
 const pts=[];for(let dx=-180;dx<=180;dx+=5){const px=x+dx;let zs=null;for(let k=-90;k<=40;k+=1.5){const pz=z+k;if(A.isWater(px,pz)&&!A.isWater(px,pz+1.5))zs=pz+1.5}if(zs!==null)pts.push([px,zs])}
 for(let i=0;i<pts.length;i++){const [px,pz]=pts[i],q=pts[Math.min(i+1,pts.length-1)],p0=pts[Math.max(i-1,0)];const yaw=Math.atan2(q[1]-p0[1],q[0]-p0[0]);const qx=px-Math.sin(yaw)*0,qz=pz+1.6;
  if(nearestRoad(qx,qz,M.roads)[0]<5.5||!free(qx,qz,2))continue;addChunk(null,qx,qz,-yaw,5.1,1.4,2.6,0x9c968a,'wall',2500,undefined,{extra:(b,w,h,d)=>{b.box(w*1.01,0.15,0.4,0xb3ad9f,0,h/2,-d/2+0.2);if(i%3===0)b.cyl(0.22,0.6,8,0x2a2826,0,h/2+0.3,0.3)}});
  if(i%5===2){const cx=px,cz=pz+9;if(nearestRoad(cx,cz,M.roads)[0]>5.5)(i%2?drums:jerrycans)(cx,cz,-yaw);else if(nearestRoad(cx,cz+5,M.roads)[0]>5.5)crates(scene,cx,cz+5,-yaw)}}
 if(pts.length>8){const [cx,cz]=pts[Math.floor(pts.length*0.6)];if(free(cx,cz+5,3))tchunk(cx,cz+5,0.2,3.6,13,3.6,'landmark',99999,(b,w,h,d,y0)=>{const K=0x4a4640; // dockside crane
  for(const sx of[-1,1])for(const sz of[-1,1])b.box(0.28,11,0.28,K,sx*1.5,y0+5.5,sz*1.5);for(let k=1;k<4;k++)b.box(3.2,0.15,3.2,K,0,y0+k*2.8,0);b.box(3.4,2,3,0x6a5e4c,0,y0+12,0);b.box(0.5,0.5,15,K,0,y0+12.4,-6,-0.25,0,0);b.cyl(0.03,6,4,0x222,0,y0+9.5,-12.5)},true)}
 if(A.HEADLESS)return;for(const [ox,oz,yy,rz] of[[-95,-48,0.3,0.18],[75,-58,-0.5,-0.24]]){const px=x+ox,pz=z+oz;if(!A.isWater(px,pz))continue;const g=new A.GB(),R=0x4b4640,K=0x2e2b28; // half-sunk freighters
  g.box(32,6,7,R,0,0,0);g.box(9,4,6,0x6a645a,2,4.6,0);g.cyl(1.1,4,8,K,-3,7.5,0);g.box(0.35,12,0.35,K,10,6,0);g.box(0.3,10,0.3,K,-11,5,0);g.box(6,0.3,6.6,0x3a3631,-10,3.1,0);
  const m=g.mesh();m.material=A.mat(0xffffff,{vc:1});m.position.set(px,baseH(px,pz,M)-2.6,pz);m.rotation.set(0.05,yy,rz);scene.add(m)}}
function dcheckpoint(scene,x,z){const [,ry]=nearestRoad(x,z,A.M.roads);const ux=Math.sin(ry),uz=Math.cos(ry),nx=uz,nz=-ux;
 for(const s of[-1,1])wallLine(null,x+nx*s*6,z+nz*s*6,x+nx*s*13,z+nz*s*13,'sand');dhouse(scene,x+nx*16+ux*8,z+nz*16+uz*8,ry,'cottage',5);
 addChunk(null,x+ux*3,z+uz*3,Math.atan2(nx,nz),0.25,0.25,7,0xd8d2c0,'wall',40,undefined,{extra:(b,w,h,d)=>{for(let i=-3;i<=3;i+=2)b.box(w*1.05,h*1.05,0.8,0xb03a2a,0,0,i)}});sangar(x-nx*16-ux*6,z-nz*16-uz*6,ry)}
function desertFeature(scene,name,x,z,M,ci){const n=name.toLowerCase();const yaw=A.sr()*Math.PI;
 if(/fuel/.test(n)){for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){const px=x+i*22,pz=z+j*20-10;if(nearestRoad(px,pz,M.roads)[0]<12)continue;revet(px,pz,0);drums(px-2,pz-3,0.1);drums(px+2.5,pz-2,0.3);jerrycans(px,pz+1.5,0)}return}
 if(/trench/.test(n)){const P=[[-40,0],[-25,8],[-10,0],[5,8],[20,0],[35,8]];for(let i=0;i<P.length-1;i++)wallLine(null,x+P[i][0],z+P[i][1],x+P[i+1][0],z+P[i+1][1],'sand',4);
  sangar(x-30,z+22,0);sangar(x+28,z+24,0.5);sangar(x,z-22,Math.PI);DW.lines.push([[x-52,z-14],[x-10,z-18],[x+52,z-14]]);return}
 if(/artillery|battery|guns/.test(n)){for(let k=0;k<4;k++)gunPit(scene,x+Math.cos(k*1.57+0.4)*20,z+Math.sin(k*1.57+0.4)*20,yaw+k,true);drums(x,z+4,0.3);jerrycans(x-3,z-3,1);return}
 if(/convoy/.test(n)){const [,ry]=nearestRoad(x,z,M.roads);const ux=Math.sin(ry),uz=Math.cos(ry);for(let k=-2;k<=2;k++){const px=x+ux*k*13,pz=z+uz*k*13;if(k===0)wreckTank(px,pz,ry+0.5);else wreckTruck(px,pz,ry+A.rand(-0.5,0.5),true)}drums(x+uz*8,z-ux*8,ry);return}
 if(/quarry/.test(n)){for(let k=0;k<9;k++)drock(x+A.rand(-28,28),z+A.rand(-28,28));dhouse(scene,x+30,z+24,0.3,'barn',4);crates(scene,x+20,z+36,0.3);return}
 if(/depot/.test(n)){for(let k=0;k<3;k++){const px=x+(k-1)*24,pz=z;revet(px,pz,0.1);wreckTruck(px,pz,0.1,false)}dhouse(scene,x,z+30,0.1,'barn',6);drums(x+30,z+26,0);jerrycans(x-28,z+26,0.4);return}
 if(/hamlet|ruins|village/.test(n)){A._ruins=/ruins/.test(n);ring(x,z,26,5,yaw,(px,pz,a)=>dhouse(scene,px,pz,a+Math.PI/2,'cottage',ci+Math.round(a*3)));A._ruins=false;for(let k=0;k<3;k++){const a=yaw+k*2.1+0.5;wallLine(scene,x+Math.cos(a)*40,z+Math.sin(a)*40,x+Math.cos(a+0.25)*40,z+Math.sin(a+0.25)*40,'fence',3)}return}
 if(/tower/.test(n)){tower(x,z,0.2);sangar(x+12,z+8,0.5);drums(x-8,z+6,0.2);return}
 if(/harbour|quay/.test(n))return M.quay&&A.tobruk?A.tobruk.quay(scene,M):harbour(scene,x,z,M);
 if(/fort/.test(n))return fort(scene,x,z,0.05);
 if(/post|bunker/.test(n)){dpost(x,z,Math.atan2(M.hq.GER[0]-x,M.hq.GER[1]-z));sangar(x+24,z-14,Math.PI);sangar(x-24,z-12,Math.PI);return}
 if(/graveyard/.test(n)){for(let k=0;k<7;k++){const a=A.sr()*6.283,r=A.rand(8,42);if(k%3===2)wreckTruck(x+Math.cos(a)*r,z+Math.sin(a)*r,A.sr()*6,true);else wreckTank(x+Math.cos(a)*r,z+Math.sin(a)*r,A.sr()*6)}return}
 if(/checkpoint/.test(n))return dcheckpoint(scene,x,z);
 if(/dugout|escarpment|line/.test(n)){for(let k=-2;k<=2;k++){if(k%2)scrape(x+k*26,z+6,Math.atan2(M.hq.GER[0]-x,M.hq.GER[1]-z));else sangar(x+k*26,z,Math.PI)}return}
 for(let k=0;k<3;k++)sangar(x+A.rand(-20,20),z+A.rand(-20,20),A.sr()*6)}
function desertFeatures(scene,M){let ci=10;if(A.mapKey==='tobruk')for(const q of[[40,-60],[-50,-70],[70,60],[-80,50],[110,-90]]){const x=M.points[0].x+q[0],z=M.points[0].z+q[1];if(free(x,z,6)){lmTank(x,z,.1);break}} // the tall water tower over the town
 for(const p of M.pois)desertFeature(scene,p[2],p[0],p[1],M,ci+=3);
 M.points.forEach((p,i)=>{const n=p.name.toLowerCase();const e=i===2?M.hq.US:M.hq.GER;const fa=Math.atan2(e[0]-p.x,e[1]-p.z),fx=Math.sin(fa),fz=Math.cos(fa),rx=Math.cos(fa),rz=-Math.sin(fa);
  if(/halt|station/.test(n)){let best=null;for(const r of M.rails)for(let k=0;k<r.length-1;k++){const a=r[k],b=r[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let t=A.clamp((p.x-a[0])*ux+(p.z-a[1])*uz,0,L);const qx=a[0]+ux*t,qz=a[1]+uz*t,d=Math.hypot(p.x-qx,p.z-qz);if(!best||d<best.d)best={d,qx,qz,ux,uz}}
   if(best){const sx=best.qx+best.ux*48,sz=best.qz+best.uz*48;const tx=p.x-best.qx,tz=p.z-best.qz,tl=Math.hypot(tx,tz)||1;const bx=sx+tx/tl*11,bz=sz+tz/tl*11;station(scene,bx,bz,Math.atan2(tx/tl,tz/tl),M);
    lmTank(bx+best.ux*19,bz+best.uz*19,0.1)}} // water tower by the halt
  else if(/ridge/.test(n)){ring(p.x,p.z,36,5,fa+0.6,(px,pz,a)=>sangar(px,pz,fa+Math.PI));for(const s of[-1,1])scrape(p.x+fx*26+rx*s*18,p.z+fz*26+rz*s*18,fa);
   const W=[];for(let k=-6;k<=6;k++)W.push([p.x+fx*50+rx*k*9,p.z+fz*50+rz*k*9]);DW.lines.push(W)}
  else if(/cross/.test(n)){for(const [a,b] of[[1,1],[-1,1],[1,-1],[-1,-1]])if((a+b)%4!==0||a>0)dhouse(scene,p.x+a*24,p.z+b*24,0.05,'cottage',ci+a*3+b);sangar(p.x+fx*30,p.z+fz*30,fa+Math.PI);wireRing(p.x,p.z,44,fa+Math.PI)}
  else if(/post/.test(n)){dpost(p.x+fx*14+rx*16,p.z+fz*14+rz*16,fa);sangar(p.x-rx*24,p.z-rz*24,fa+Math.PI);scrape(p.x+fx*22-rx*8,p.z+fz*22-rz*8,fa)}
  else if(!/town/.test(n)){ring(p.x,p.z,32,3,fa,(px,pz,a)=>sangar(px,pz,fa+Math.PI))}
  for(let k=0;k<3;k++){const a=k*2.1+i;const r=30;const sx=p.x+Math.cos(a)*r,sz=p.z+Math.sin(a)*r;if(free(sx,sz,3))wallLine(scene,sx-Math.sin(a)*4,sz+Math.cos(a)*4,sx+Math.sin(a)*4,sz-Math.cos(a)*4,'sand')}});
 for(const s of M.sangars){const e=Math.hypot(s[0]-M.hq.US[0],s[1]-M.hq.US[1])<Math.hypot(s[0]-M.hq.GER[0],s[1]-M.hq.GER[1])?M.hq.US:M.hq.GER;sangar(s[0],s[1],Math.atan2(e[0]-s[0],e[1]-s[1]))}
 for(const w of M.wrecks)wreckTank(w[0],w[1],w[2]);
 for(const o of M.outcrops){const n=Math.round(o[2]/8)+2;for(let k=0;k<n*3&&k<40;k++){if(k>=n&&A.sr()<0.6)continue;const a=A.sr()*6.283,r=Math.sqrt(A.sr())*o[2]*0.8,x=o[0]+Math.cos(a)*r,z=o[1]+Math.sin(a)*r;
   if(nearestRoad(x,z,M.roads)[0]<10)continue;let ok=true;for(const p of M.points)if(Math.hypot(x-p.x,z-p.z)<28)ok=false;for(const k2 in M.hq)if(Math.hypot(x-M.hq[k2][0],z-M.hq[k2][1])<90)ok=false;if(ok)drock(x,z)}}
 // minefield belts: a wire fence each side with gaps for the tracks, warning signs on the outside
 for(const P of M.minefields)for(const sd of[-1,1]){const O=[];for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;O.push([P[i][0]-(b[1]-a[1])/L*sd*9,P[i][1]+(b[0]-a[0])/L*sd*9])}DW.lines.push(O);
  for(let i=0;i<O.length-1;i++){const a=O[i],b=O[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=18;t<L;t+=40){const x=a[0]+(b[0]-a[0])*t/L,z=a[1]+(b[1]-a[1])*t/L;DW.signs.push([x-(b[1]-a[1])/L*sd*1.2,z+(b[0]-a[0])/L*sd*1.2,Math.atan2(-(b[1]-a[1])*sd,(b[0]-a[0])*sd)])}}}
 for(const P of M.wire)DW.lines.push(P);
 wireMesh(scene,M)}
function wireMesh(scene,M){if(A.HEADLESS)return;const b=new A.GB(); // pickets and strands of wire, and the minefield signs: cosmetic, one mesh, tanks drive through
 const open=(x,z)=>{if(wetOrIce(x,z)||Math.abs(x)>HALF-2||Math.abs(z)>HALF-2)return false;for(const r of M.roads)if(polyDist(x,z,r)<12)return false;return true};
 for(const P of DW.lines)for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.5)continue;const n=Math.max(1,Math.round(L/5)),yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);
  for(let k=0;k<n;k++){const x0=a[0]+(c[0]-a[0])*k/n,z0=a[1]+(c[1]-a[1])*k/n,x1=a[0]+(c[0]-a[0])*(k+1)/n,z1=a[1]+(c[1]-a[1])*(k+1)/n,mx=(x0+x1)/2,mz=(z0+z1)/2;if(!open(mx,mz))continue;
   const y0=A.H(x0,z0),y1=A.H(x1,z1),sl=Math.hypot(L/n,y1-y0);b.box(0.07,1.15,0.07,0x4a3f33,x0,y0+0.5,z0);
   for(const hy of[0.42,0.95])b.box(0.05,0.05,sl,0x4a4540,mx,(y0+y1)/2+hy,mz,0,yaw,0);b.box(0.05,0.05,sl*1.05,0x4a4540,mx,(y0+y1)/2+0.7,mz,0,yaw,0.5)}}
 for(const [x,z,yaw] of DW.signs){if(!open(x,z))continue;const y=A.H(x,z);b.box(0.08,1.3,0.08,0x4a3f33,x,y+0.6,z);b.box(0.7,0.5,0.04,0xc9b24a,x,y+1.2,z,0,yaw,0);b.box(0.3,0.08,0.05,0x8a2a1e,x,y+1.2,z,0,yaw,0)}
 if(!b.parts.length)return;const m=b.mesh();m.material=A.mat(0xffffff,{vc:1});scene.add(m)}
function desertPoles(scene,M){ // telegraph poles along the railway (or the coast road where there is none), with their wires
 let n=0;const lines=M.rails.length?M.rails:M.roads.slice(0,1);const runs=[];
 for(const r of lines){let acc=A.sr()*20,run=[];for(let i=0;i<r.length-1;i++){const a=r[i],c=r[i+1];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<1)continue;const dx=(c[0]-a[0])/L,dz=(c[1]-a[1])/L,yaw=Math.atan2(dx,dz)+Math.PI/2;
  for(;acc<L;acc+=45){const x=a[0]+dx*acc-dz*6.2,z=a[1]+dz*acc+dx*6.2;if(n>120||Math.abs(x)>HALF-3||Math.abs(z)>HALF-3||wetOrIce(x,z)||!free(x,z,1)||nearestRoad(x,z,M.roads)[0]<5.5){if(run.length>1)runs.push(run);run=[];continue}
   addChunk(scene,x,z,yaw,0.3,7.5,0.3,0x5a4a38,'wall',40,undefined,{extra:(b,w,h,d)=>{b.box(0.12,0.12,1.7,0x4a3c2c,0,h/2-0.5,0);b.box(0.1,0.18,0.1,0x9a958a,0,h/2-0.38,0.65);b.box(0.1,0.18,0.1,0x9a958a,0,h/2-0.38,-0.65)}});n++;run.push([x,z,yaw])}
  acc-=L}if(run.length>1)runs.push(run)}
 if(A.HEADLESS)return;const b=new A.GB();for(const R of runs)for(let i=0;i<R.length-1;i++){const [x0,z0,yw]=R[i],[x1,z1]=R[i+1];const L=Math.hypot(x1-x0,z1-z0),ya=Math.atan2(x1-x0,z1-z0),y=(A.H(x0,z0)+A.H(x1,z1))/2+6.85;
  for(const s of[-0.65,0.65])b.box(0.03,0.03,L,0x3a3632,(x0+x1)/2+Math.sin(yw)*s,y,(z0+z1)/2+Math.cos(yw)*s,0,ya,0)}
 if(b.parts.length){const m=b.mesh();m.material=A.mat(0xffffff,{vc:1});scene.add(m)}}
function desertVeg(M,T0,B0){ // camel thorn and dry scrub: sparse everywhere, thicker in the wadis and scrub patches; palms only in the towns and oases
 const rockOk=(x,z)=>{for(const o of M.outcrops)if(Math.hypot(x-o[0],z-o[1])<o[2]*0.5)return false;return true};
 for(let i=0;i<640;i++){const x=A.rand(-HALF,HALF),z=A.rand(-HALF,HALF);if(okVeg(x,z,M)&&rockOk(x,z))B0.push([x,z,A.rand(0.5,0.95)])}
 for(const s of M.scrub){const n=Math.min(170,Math.round(s[2]*s[2]*Math.PI/650));for(let i=0;i<n;i++){const a=A.sr()*6.283,r=Math.sqrt(A.sr())*s[2];const x=s[0]+Math.cos(a)*r,z=s[1]+Math.sin(a)*r;if(okVeg(x,z,M))B0.push([x,z,A.rand(0.65,1.1)])}}
 for(const w of M.wadis)for(let i=0;i<w.pts.length-1;i++){const a=w.pts[i],b=w.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;
  for(let s2=0;s2<L;s2+=5){const t=s2/L,o=(A.sr()-0.5)*w.w*0.9;const x=a[0]+(b[0]-a[0])*t+nx*o,z=a[1]+(b[1]-a[1])*t+nz*o;if(okVeg(x,z,M))B0.push([x,z,A.rand(0.7,1.2)])}}
 for(const p of M.palms){let done=0;for(let i=0;i<p[3]*4&&done<p[3];i++){const a=A.sr()*6.283,r=Math.sqrt(A.sr())*p[2];const x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r;
   if(wetOrIce(x,z)||nearestRoad(x,z,M.roads)[0]<6||!free(x,z,3)||Math.abs(x)>HALF-4||Math.abs(z)>HALF-4)continue;let ok=true;for(const q of M.points)if(Math.hypot(x-q.x,z-q.z)<18)ok=false;for(const k in M.hq)if(Math.hypot(x-M.hq[k][0],z-M.hq[k][1])<55)ok=false;
   if(ok){T0.push([x,z,A.rand(0.8,1.15),1]);done++}}}
 let ac=0;for(let i=0;i<60&&ac<7;i++){const x=A.rand(-HALF,HALF),z=A.rand(-HALF,HALF);if(okVeg(x,z,M)&&nearestRoad(x,z,M.roads)[0]>12&&rockOk(x,z)){T0.push([x,z,A.rand(0.8,1.1),0]);ac++}}} // a few lone acacias
function desertGeos(){const ico1=new T.IcosahedronGeometry(1,0),oct1=new T.OctahedronGeometry(1,0);
 const g0=new A.GB();g0.add(new T.CylinderGeometry(0.14,0.26,4.2,4,1,true),0x5e4c38,0.2,2.1,0,0,0,-0.12);g0.add(new T.CylinderGeometry(0.08,0.14,2.2,4,1,true),0x5e4c38,0.9,4.3,0.2,0,0,-0.7); // acacia: flat umbrella crown
 g0.add(new T.CylinderGeometry(3.4,2.4,0.7,7,1),0x5f6a3a,0.7,5.2,0,0,0.3,0);g0.add(new T.CylinderGeometry(2.0,1.5,0.5,6,1),0x6d7440,1.9,5.6,0.6,0,0.1,0);
 const fr=new T.BufferGeometry();fr.setAttribute('position',new T.Float32BufferAttribute([-0.12,0,0, 0.12,0,0, 0.6,0.45,1.7, -0.12,0,0, 0.6,0.45,1.7, -0.6,0.45,1.7, -0.6,0.45,1.7, 0.6,0.45,1.7, 0,-0.75,3.4],3));
 const g1=new A.GB();g1.add(new T.CylinderGeometry(0.15,0.27,8.4,5,1,true),0x7a6a50,0.3,4.2,0,0,0,-0.07);for(let k=0;k<8;k++){const a=k/8*Math.PI*2+0.2;g1.add(fr,k===5?0x8a7444:k%2?0x56683a:0x627436,0.58,8.3,0,-0.05+(k%3)*0.12,a,0,1.6,1.4,1.6)} // date palm
 const gb=new A.GB();gb.add(oct1,0x8a8458,0,0.32,0,0,0.4,0,0.9,0.42,0.8);gb.add(oct1,0x9c9062,0.42,0.4,0.2,0,1.1,0,0.55,0.38,0.5);gb.add(oct1,0x707048,-0.36,0.38,-0.15,0,0.7,0,0.6,0.34,0.55);gb.add(ico1,0x7d7a50,0.05,0.52,-0.3,0,0,0,0.45,0.33,0.4); // camel thorn
 for(let k=0;k<4;k++){const a=k*1.6+0.3;gb.add(new T.BoxGeometry(0.035,0.7,0.035),0x6a5a40,Math.cos(a)*0.55,0.45,Math.sin(a)*0.55,Math.sin(a)*0.7,0,-Math.cos(a)*0.7)}
 return {tree:[g0,g1].map(b=>b.mesh().geometry),bush:gb.mesh().geometry}}
function desertInstances(scene,g0,g1,g2){g0.dispose();g1.dispose();g2.dispose();const G=A.ps?A.ps.desert():desertGeos(),lf=A.ps?1:0;
 const tm=[A.mat(0xfffff4,{vc:1,leaf:lf}),A.mat(0xfffff3,{vc:1,side:lf?0:1,leaf:lf})],bm=A.mat(0xfffff2,{vc:1,leaf:lf}); // own materials, as in the tropics
 G.tree.forEach((g,ty)=>cutPool(scene,ty,g,tm[ty],true));
 const tc=[new T.Color(1,1,1),new T.Color(0.92,0.92,0.84),new T.Color(1.05,1.02,0.9),new T.Color(0.86,0.88,0.8)],bc=[new T.Color(1,1,1),new T.Color(1.08,1.02,0.9),new T.Color(0.9,0.9,0.82),new T.Color(1.12,1.05,0.92)];
 A.vegTiles=new Map();const tileOf=(x,z)=>{const k=tileKey(x,z);let t=A.vegTiles.get(k);if(!t){t={k,trees:[],bushes:[],cx:0,cz:0,byType:[[],[]]};A.vegTiles.set(k,t)}return t};
 A.trees.forEach((t,i)=>{if(t.ty>1)t.ty=1;const vt=tileOf(t.x,t.z);t.vt=vt;const L=vt.byType[t.ty];t.li=L.length;L.push(i);vt.trees.push(i)});A.bushes.forEach((b,i)=>{const vt=tileOf(b.x,b.z);b.vt=vt;b.li=vt.bushes.length;vt.bushes.push(i)});
 for(const vt of A.vegTiles.values()){const ix=Math.floor(vt.k/64),iz=vt.k%64;vt.cx=-HALF+(ix+0.5)*TILE;vt.cz=-HALF+(iz+0.5)*TILE;vt.sphere=new T.Sphere(new T.Vector3(vt.cx,A.H(vt.cx,vt.cz)+4,vt.cz),TILE*0.75);vt.ims=[];vt.sets=[];
  vt.byType.forEach((L,ty)=>{if(!L.length)return;const im=new T.InstancedMesh(G.tree[ty],tm[ty],L.length);im.castShadow=A.shadows;if(lf)A.ps.shade(im);vt.sets[ty]={can:im};vt.ims.push(im);L.forEach((i,li)=>{treeMatrix(i);im.setColorAt(li,tc[(i*7+ty)%4])})});
  if(vt.bushes.length){vt.bush=new T.InstancedMesh(G.bush,bm,vt.bushes.length);vt.ims.push(vt.bush);vt.bushes.forEach((i,li)=>{bushMatrix(i);vt.bush.setColorAt(li,bc[(i*5+1)%4])})}
  for(const m of vt.ims){m.frustumCulled=false;m.instanceMatrix.needsUpdate=true;scene.add(m)}}}
// ---------- falling landmarks: one per map takes about six tank HE shells, then breaks off and leaves a stump to hide behind ----------
// Any solid with its own mesh can be one: the mesh is cut where it breaks, so each landmark falls in its own shape.
// c: hp; stump: metres left standing; cuts: heights where the rest parts (xs, zs: also across); mat: stone, steel or wood; col: wall colour;
// round; bell; avoid [x,z]: a direction it never falls in; axis x or z: falls only that way; also: a second solid that takes hits for it; rig: a loose mesh on top
function fallable(o,c){const h=o.hy*2;o.chip=true;o.kind='landmark';o.tower=Object.assign({hp:9000,stump:9,cuts:[],mat:'stone',col:o.sk&&o.sk.col!==undefined?o.sk.col:0xaea591,x:o.x,y:o.y,z:o.z,h,base:o.m4?o.m4.elements[13]-h/2:o.y-o.hy,ex:o.hx,ez:o.hz},c);const w=o.tower;w.left=w.max=w.hp;if(w.also)w.also.fwd=o;return o}
const FALLC={stone:[0,0x8d8576,0x4a463f],steel:[0x4e524c,0x3a3d39,0x6a4a38],wood:[0x5a4630,0x6b5236,0x3f3324]};
function towerHit(o,dmg,x,y,z){const w=o.tower;if(w.t!==undefined)return false;w.left-=dmg;const px=w.mat==='stone'?'stone':'dust';
 if(w.left<w.max*0.5&&!w.warn){w.warn=1;o.cracked=true;dirty(o);if(window.SFX)SFX.tower(w,0,w.mat);for(let i=0;i<10;i++)A.fx(px,w.x+A.rand(-w.ex,w.ex),w.base+w.h*A.rand(0.4,0.9),w.z+A.rand(-w.ez,w.ez),A.rand(-2,2),0,A.rand(-2,2),3,0.5,0,16)}
 if(w.left>0)return false;
 // it leans toward the side that was shot out, but never onto the building it belongs to
 let dx=x-w.x,dz=z-w.z;if(w.avoid){const k=dx*w.avoid[0]+dz*w.avoid[1];if(k>0){dx-=w.avoid[0]*k;dz-=w.avoid[1]*k}}
 if(w.axis){const ax=w.axis==='x'?o.c:o.s,az=w.axis==='x'?-o.s:o.c,k=dx*ax+dz*az<0?-1:1;dx=ax*k;dz=az*k}
 let l=Math.hypot(dx,dz);if(l<0.3){dx=o.c;dz=-o.s;l=1}
 w.t=0;w.dx=dx/l;w.dz=dz/l;w.parts=[];w.hinge=0.9*(Math.abs(w.dx*o.c-w.dz*o.s)*w.ex+Math.abs(w.dx*o.s+w.dz*o.c)*w.ez);A.towerDown.push(o);if(window.SFX)SFX.tower(w,0,w.mat);return false}
// meshes as flat vertex lists [x,y,z, normal, colour], so they can be cut with a plane
// what each corner is made of (looks.js), for meshes that leave the map's tiles: falling pieces, houses going down, holes. Without it brick turned into planks and the torn core into window glass
function tagK(o,g,y0,y1,f){if(!A.LOOK||!g||g.attributes.aK)return g;const P=g.attributes.position,C=g.attributes.color;if(!C)return g;const n=P.count,a=new Float32Array(n*3);let lc=-1,lk=0;for(let i=0,j=0;i<n;i++,j+=3){const h=Math.round(C.getX(i)*255)<<16|Math.round(C.getY(i)*255)<<8|Math.round(C.getZ(i)*255);if(h!==lc){lc=h;lk=A.LOOK.kind(h);if(A.LOOK.kindOf)lk=A.LOOK.kindOf(o,lk,h);if(!lk&&f)lk=f}a[j]=lk;a[j+1]=Math.max(0,P.getY(i)-y0);a[j+2]=Math.max(0,y1-P.getY(i))}
 g.setAttribute('aK',new T.BufferAttribute(a,3));return g}
function geoVerts(g){if(g.index)g=g.toNonIndexed();const P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,out=[];for(let i=0;i<P.count;i++)out.push([P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i),C.getX(i),C.getY(i),C.getZ(i)]);return out}
function vertsGeo(v){const n=v.length,p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){p[i*3+k]=v[i][k];q[i*3+k]=v[i][3+k];c[i*3+k]=v[i][6+k]}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setAttribute('color',new T.BufferAttribute(c,3));return g}
function cutVerts(v,ax,at,sg){if(!isFinite(at))return v;const out=[],mix=(a,b)=>{const k=(at-a[ax])/(b[ax]-a[ax]);return a.map((q,i)=>q+(b[i]-q)*k)}; // keeps the side where sg*(x-at)>0
 for(let i=0;i<v.length;i+=3){const P=[];for(let k=0;k<3;k++){const a=v[i+k],b=v[i+(k+1)%3],da=sg*(a[ax]-at),db=sg*(b[ax]-at);if(da>=0)P.push(a);if(da*db<0)P.push(mix(a,b))}for(let k=2;k<P.length;k++)out.push(P[0],P[k-1],P[k])}return out}
function vertBox(v,ax,at){const b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const q of v)if(ax===undefined||Math.abs(q[ax]-at)<0.02)for(let k=0;k<3;k++){b[k*2]=Math.min(b[k*2],q[k]);b[k*2+1]=Math.max(b[k*2+1],q[k])}return b[0]>b[1]?null:b}
const stoneAt=(b,w,h,d,c,x,y,z,rx,ry,rz)=>b.add(A.rockGeo&&!A.debrisOff?A.rockGeo():bgeo(),c,x,y,z,rx||0,ry||0,rz||0,w*1.15,h*1.25,d*1.15);
// cut the solid and its mesh down to the stump, and hang the broken-off pieces above it
function towerBreak(o){const w=o.tower,H=w.h,S=w.stump,solid=w.mat==='stone',M=masonry(o),D=M.core;if(S&&A.rooms&&A.rooms.crush)A.rooms.crush(o,w.base+S-1.7);
 if(S){const y0=o.y;o.hy=S/2;o.y=w.base+S/2;o.roof=null;if(o.room&&A.halls)A.halls.broke(o,y0)}else{o.alive=false;if(w.also)w.also.alive=false}
 for(let i=chips.length-1;i>=0;i--){const q=chips[i];if(q.position.y>w.base+S-0.5&&Math.hypot(q.position.x-w.x,q.position.z-w.z)<Math.hypot(w.ex,w.ez)+2){A.scene.remove(q);chips.splice(i,1)}}
 const q=new T.Quaternion().setFromEuler(new T.Euler(0,o.yaw,0)),V=o.geo?geoVerts(o.geo):null,ys=[S,...w.cuts,Infinity],band=(a,f)=>{const L=[-Infinity,...(a||[]),Infinity];for(let i=0;i<L.length-1;i++)f(L[i],L[i+1])};
 for(let i=0;i<ys.length-1;i++)band(w.xs,(x0,x1)=>band(w.zs,(z0,z1)=>{const last=i===ys.length-2,y0=ys[i]-H/2,y1=ys[i+1]-H/2;let v=null,cx=0,cy=(ys[i]+Math.min(ys[i+1],H))/2-H/2,cz=0,sy=Math.min(ys[i+1],H)-ys[i],r=Math.max(w.ex,w.ez);
  if(V){v=cutVerts(cutVerts(V,1,y0,1),1,y1,-1);v=cutVerts(cutVerts(v,0,x0,1),0,x1,-1);v=cutVerts(cutVerts(v,2,z0,1),2,z1,-1);const B=vertBox(v);if(!B)return;cx=(B[0]+B[1])/2;cy=(B[2]+B[3])/2;cz=(B[4]+B[5])/2;sy=B[3]-B[2];r=Math.max(B[1]-B[0],B[5]-B[4])/2;
   if(solid){const b=new A.GB();let n=0;for(const [at,s] of[[y0,1],[y1,-1]]){const F=isFinite(at)&&vertBox(v,1,at);if(!F)continue;n++;const fw=Math.min(F[1]-F[0],w.ex*2)*0.95,fd=Math.min(F[5]-F[4],w.ez*2)*0.95,fx=A.clamp((F[0]+F[1])/2,-w.ex,w.ex),fz=(F[4]+F[5])/2; // the torn faces: dark core, broken masonry hanging out
      if(w.round)b.cyl(fw/2,0.3,10,D,fx,at+s*0.1,fz);else b.box(fw,0.3,fd,D,fx,at+s*0.1,fz);for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)stoneAt(b,fw*0.34,A.rand(0.8,1.7),fd*0.34,(a+c)%2?D:M.wall,fx+a*fw*0.3,at,fz+c*fd*0.3)}if(n)v=v.concat(geoVerts(b.mesh().geometry))}
   if(last&&w.rig){const m=w.rig.mesh,R=w.rig.at;if(m.parent)m.parent.remove(m);v=v.concat(geoVerts(m.geometry).map(a=>[a[0]+R[0],a[1]+R[1],a[2]+R[2],...a.slice(3)]))}
   v=v.map(a=>[a[0]-cx,a[1]-cy,a[2]-cz,...a.slice(3)])}
  const p={h:sy,r,last,on:true,y:cy,p:new T.Vector3(cx,cy+H/2,cz).applyQuaternion(q).add(_pv.set(w.x,w.base,w.z)),v:new T.Vector3(),q:q.clone(),me:null};
  if(v){p.me=new T.Mesh(tagK(o,vertsGeo(v),-H/2-cy,H/2-cy),A.mat(0xffffff,{vc:1}));p.me.castShadow=A.shadows;A.scene.add(p.me)}w.parts.push(p)}));
 if(!V)return;if(!S){dirty(o);return}
 // the stump: walls end in broken teeth around a dark, rubble-filled shaft; steel and timber legs end torn and bent
 const y1=S-H/2,yc=solid?y1-1.2:y1-0.6,b=new A.GB();let v=cutVerts(V,1,yc,-1);const F=vertBox(v,1,yc);
 if(F){const ex=(F[1]-F[0])/2,ez=(F[5]-F[4])/2,mx=(F[0]+F[1])/2,mz=(F[4]+F[5])/2;
  if(!solid){for(const s of[-1,1])for(const t of[-1,1]){const l=A.rand(0.5,2.2);b.box(0.24,l,0.24,FALLC[w.mat][1],mx+s*(ex-0.15),yc+l/2,mz+t*(ez-0.15),A.rand(-.5,.5),0,A.rand(-.5,.5))}for(let i=0;i<5;i++)b.box(0.14,A.rand(1.5,3.5),0.14,FALLC[w.mat][i%3],mx+A.rand(-ex,ex),yc-0.3,mz+A.rand(-ez,ez),A.rand(-1.4,1.4),0,A.rand(-1.4,1.4))}
  else{if(w.round){b.cyl(ex*0.96,0.2,10,M.dark,mx,yc+0.02,mz);for(let i=0;i<12;i++){const a=i/12*6.283,l=A.rand(0.4,2);b.box(ex*0.5,l,0.6,w.col,mx+Math.sin(a)*(ex*0.93-0.3),yc+l/2,mz+Math.cos(a)*(ez*0.93-0.3),0,a,0)}}
   else{b.add(bgeo(),M.dark,mx,yc+0.02,mz,0,0,0,ex*1.92,0.2,ez*1.92);const side=(L,f)=>{const n=Math.max(2,Math.round(L/1.4));for(let i=0;i<n;i++)f(-L/2+(i+0.5)*L/n,L/n+0.02,A.rand(0.5,2))};
    for(const s of[-1,1]){side(ex*2,(u,l,h)=>b.box(l,h,0.7,w.col,mx+u,yc+h/2,mz+s*(ez-0.35)));side(ez*2,(u,l,h)=>b.box(0.7,h,l,w.col,mx+s*(ex-0.35),yc+h/2,mz+u))}}
   for(let i=0;i<14;i++)stoneAt(b,A.rand(0.6,1.5),A.rand(0.4,0.9),A.rand(0.6,1.5),i%3?D:M.wall,mx+A.rand(-.6,.6)*ex,yc+0.3,mz+A.rand(-.6,.6)*ez,A.rand(-.4,.4),A.rand(0,3),A.rand(-.4,.4))}
  v=v.concat(geoVerts(b.mesh().geometry))}
 o.geo=vertsGeo(v);dirty(o)}
// low rubble where a piece came down: under half a metre, so nothing needs to collide with it
// the tower's own masonry: its wall colour, the broken core behind it, and what that is made of
function masonry(o){const w=o.tower;if(w.m)return w.m;let k=2;if(A.LOOK){k=A.LOOK.kind(w.col);if(A.LOOK.kindOf)k=A.LOOK.kindOf(o,k,w.col)||k;k=Math.floor(k)||2}const c=new T.Color(w.col),b=k===3||(!!A.east||!!A.tropical)&&w.mat==='stone',mix=(h,t)=>new T.Color(w.col).lerp(new T.Color(h),t).getHex();const red=b&&k!==3,name=(h,t)=>{if(A.LOOK&&A.LOOK.KIND&&!A.LOOK.KIND.has(h))A.LOOK.KIND.set(h,t);return h};return w.m={kind:w.mat==='stone'?(k===3?3:2):w.mat==='wood'?8:0,wall:w.col,brick:b,core:name(red?0x83594a:mix(b?0x5a3c30:0x6a6254,.72),b?3:2),dark:name(mix(0x3c3830,.85),b?3:2),pale:mix(0xc9c0ac,.35),bed:name(mix(b?0x6b5347:0x77705f,.8),14)}}
// what a stone or brick tower leaves where a piece came down: big slabs of its own wall, lying flat, blocks, and a bed of broken stone and mortar between them
function heap(x,z,r,o,p){const w=o.tower,M=masonry(o),b=new A.GB(),R=A.rand,g=(a,b)=>A.H(a,b),ok=(a,b,q)=>!A.indoors(a,b,q||.2),put=(px,pz,sx,sy,sz,c,up,t)=>b.add(A.rockGeo&&!A.debrisOff?A.rockGeo():bgeo(),c,px,g(px,pz)+up+.4*Math.max(0,1-Math.hypot(px-x,pz-z)/r),pz,R(-t,t),R(0,6.28),R(-t,t),sx*1.15,sy*1.3,sz*1.15);
 {const n=12,P=[],rim=[],at=(i,j)=>{const u=i/n*2-1,v=j/n*2-1,e=Math.max(Math.abs(u),Math.abs(v)),q=e?e/Math.hypot(u,v):0,an=Math.atan2(v,u),k=r*(.84+.09*Math.sin(an*3+x)+.05*Math.sin(an*7+z)+(e>.99?R(-.1,.12):0)),px=x+u*q*k+R(-.25,.25),pz=z+v*q*k+R(-.25,.25);return[px,g(px,pz)+(e>.99?-.08:e>.8?R(-.02,.1):.5*(1-e*e*.8)+R(-.14,.1)),pz]},G=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)G.push(at(i,j));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=G[j*(n+1)+i],s=G[j*(n+1)+i+1],t=G[(j+1)*(n+1)+i],m=G[(j+1)*(n+1)+i+1];const ed=i<1||j<1||i>n-2||j>n-2;if((!ed||R(0,1)>.3)&&ok((q[0]+m[0])/2,(q[2]+m[2])/2,.5))P.push(...q,...t,...s,...s,...t,...m)}
  if(P.length){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.computeVertexNormals();b.add(q,M.bed);
   // towards the grass the dust gets thinner: earth shows
   const c=b.parts[b.parts.length-1].attributes.color,f0=new T.Color(M.bed),f1=new T.Color(A.winter?0xb9bcbc:A.desert?0x9a8560:0x55533a),f=new T.Color();for(let i=0;i<c.count;i++){const px=P[i*3],pz=P[i*3+2],u=A.clamp((Math.hypot(px-x,pz-z)/r-.55)/.3,0,1);f.copy(f0).lerp(f1,Math.round(u*6)/6);f.setHex(f.getHex());if(A.LOOK&&A.LOOK.KIND&&!A.LOOK.KIND.has(f.getHex()))A.LOOK.KIND.set(f.getHex(),14);c.setXYZ(i,f.r,f.g,f.b)}}
  // small bricks, stones and bits of plaster break up the rim
  for(let i=0;i<(p?110:60);i++){const a=R(0,6.283),d=r*R(.72,1.12),px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(!ok(px,pz))continue;const s=R(.08,.24);M.brick?b.add(bgeo(),i%3?M.core:M.wall,px,g(px,pz)+.03,pz,R(-.4,.4),R(0,3),R(-.4,.4),s*1.4,s*.55,s*.8):b.add(A.rockGeo&&!A.debrisOff?A.rockGeo():bgeo(),i%3?M.wall:M.pale,px,g(px,pz)+.03,pz,R(0,3),R(0,3),0,s*1.3,s*.9,s*1.1)}} // the bed: a low mound
 const big=p?1:.5,slab=Math.round((3+r)*big);for(let i=0;i<slab;i++){const a=R(0,6.28),d=r*R(.15,.8),px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(!ok(px,pz,.8))continue;const hf=i%3===1?.5:1,L=R(1.5,2.9)*hf,W=R(1,1.9)*hf,t=.34,ry=R(0,6.28),rx=R(-.1,.1),rz=R(-.1,.1),y=g(px,pz)+.3+.2*(1-d/r);
  b.add(slabGeo(i),M.wall,px,y,pz,rx,ry,rz,L,t,W);b.add(slabGeo(i),M.core,px,y-.07,pz,rx,ry,rz,L*1.05,t*.8,W*1.06)} // wall face up, the broken core showing round its edge
 for(let i=0;i<Math.round(170*big);i++){const d=r*1.25*Math.pow(R(0,1),.6),a=R(0,6.283),px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(!ok(px,pz))continue;const s=i<30?R(.45,1.1):R(.16,.5);M.brick&&i>=30?b.add(bgeo(),i%3?M.wall:M.core,px,g(px,pz)+.05,pz,R(-.5,.5),R(0,3),R(-.5,.5),.34*R(.7,1.3),.12,.18):put(px,pz,s,s*R(.5,.8),s*R(.6,1),[M.wall,M.core,M.pale,M.wall,M.dark][i%5],s*.14,.5)}
 if(p&&p.last&&w.bell){const a=R(0,6.28),px=x+Math.cos(a)*r*.45,pz=z+Math.sin(a)*r*.45;if(ok(px,pz,.6)){const y=g(px,pz);b.add(bellGeo(),0x6a5a34,px,y+.3,pz,1.35,a,.1,.95,.95,.95);for(let i=0;i<4;i++)b.add(bgeo(),0x4a3826,px+R(-2,2),g(px,pz)+.16,pz+R(-2,2),R(-.08,.08),R(0,3),R(-.08,.08),.2,.2,R(1.6,3.2))}}
 if(!b.parts.length)return;const q=b.mesh().geometry;if(q.attributes.aK)q.deleteAttribute('aK');const y=g(x,z);tagK(o,q,y-3,y+6);const m=new T.Mesh(q,A.mat(0xffffff,{vc:1}));m.receiveShadow=m.castShadow=A.shadows;A.scene.add(m)}
// a piece of wall that broke off: flat, with a ragged outline. Four of them, unit size
const _sl=[];function slabGeo(i){i%=6;if(_sl[i])return _sl[i];const n=i>3?6:9,s=new T.Shape();for(let k=0;k<n;k++){const a=k/n*6.283,h=Math.abs(Math.sin((k+1)*12.9+i*7.3)*43758.5)%1,q=.5*(i>3?.42+.7*h:.68+.36*h)/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))**.6,x=Math.cos(a)*q,y=Math.sin(a)*q;k?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);g.rotateX(-Math.PI/2);g.deleteAttribute('uv');g.clearGroups&&g.clearGroups();return _sl[i]=g}
let _bl=null;function bellGeo(){if(_bl)return _bl;const V=(x,y)=>new T.Vector2(x,y);_bl=new T.LatheGeometry([V(.55,0),V(.47,.12),V(.4,.3),V(.35,.55),V(.32,.8),V(.24,.95),V(0,1)].reverse(),14);_bl.deleteAttribute('uv');return _bl}A.bellGeo=bellGeo;
function rubble(x,z,r,w,o,p){if(A.HEADLESS)return;if(o&&w.mat==='stone'){heap(x,z,r,o,p);return}const b=new A.GB(),L=w.mat!=='stone';for(let i=0;i<26;i++){const a=A.rand(0,6.283),d=r*Math.sqrt(A.rand(0,1)),px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(A.indoors(px,pz,0.2))continue;const s=A.rand(0.4,1.5),c=FALLC[w.mat][i%3]||w.col;
  if(L)b.box(0.22,0.22,s*3,c,px,A.H(px,pz)+0.15,pz,A.rand(-.12,.12),A.rand(0,3),0);else b.box(s,A.rand(0.25,0.6),s*A.rand(0.6,1),c,px,A.H(px,pz)+0.08,pz,A.rand(-.25,.25),A.rand(0,3),A.rand(-.25,.25))}
 if(!b.parts.length)return;const m=new T.Mesh(b.mesh().geometry,A.mat(0xffffff,{vc:1}));m.receiveShadow=A.shadows;A.scene.add(m)}
function dustAt(x,y,z,n,s){for(let i=0;i<n;i++)A.fx('dust',x+A.rand(-s,s),y+A.rand(0,s),z+A.rand(-s,s),A.rand(-3,3),A.rand(0.5,3),A.rand(-3,3),7,A.rand(2,3.4),1.3)}
const near=(p,r)=>{const c=A.camPos;return c?Math.max(0.12,1-Math.hypot(c.x-p.x,c.z-p.z)/r):0};
const _ax=new T.Vector3(),_dq=new T.Quaternion(),_pv=new T.Vector3(),_near=[];
// returns true once the dust has settled
function updateTower(o,dt){const w=o.tower,t0=w.t;w.t+=dt;const t=w.t,LEAN=1.3,FALL=3.1,top=w.base+w.stump,R=Math.max(w.ex,w.ez),fxk=w.mat==='stone'?'stone':'spark';let end=false;
 if(t<LEAN){A.shake=Math.max(A.shake||0,0.25*near(w,160));if(Math.random()<dt*22)A.fx(Math.random()<0.5?fxk:'dust',w.x+A.rand(-R,R),top+A.rand(-1,3),w.z+A.rand(-R,R),A.rand(-2,2),A.rand(-1,1),A.rand(-2,2),3,A.rand(0.4,1.2),0.4,10);return false}
 if(t0<LEAN){towerBreak(o);dustAt(w.x,top,w.z,8,3);if(window.SFX)SFX.tower(w,1,w.mat);A.shake=Math.max(A.shake||0,0.8*near(w,220));w.ang=0}
 _ax.set(w.dz,0,-w.dx); // turning about this axis tips the top toward (dx,dz)
 if(t<FALL){const a=0.5*Math.pow((t-LEAN)/(FALL-LEAN),2.1),da=a-w.ang;w.ang=a;_dq.setFromAxisAngle(_ax,da);_pv.set(w.x+w.dx*w.hinge,top,w.z+w.dz*w.hinge); // hinge on the crushed edge
  for(const p of w.parts){const px=p.p.x,py=p.p.y,pz=p.p.z;p.p.sub(_pv).applyQuaternion(_dq).add(_pv);p.q.premultiply(_dq);if(dt>0)p.v.set((p.p.x-px)/dt,(p.p.y-py)/dt,(p.p.z-pz)/dt)}
  if(Math.random()<dt*25)dustAt(w.x+w.dx*w.hinge,top,w.z+w.dz*w.hinge,1,2);A.shake=Math.max(A.shake||0,0.3*near(w,180))}
 else{if(t0<FALL)w.parts.forEach((p,i)=>{const k=w.kick||(i-0.5)*0.9;p.v.x+=w.dx*k;p.v.z+=w.dz*k;p.v.y*=0.6}); // the pieces part from each other
  let any=false;for(const p of w.parts){if(!p.on)continue;any=true;p.v.y-=9.81*dt;p.p.addScaledVector(p.v,dt);_dq.setFromAxisAngle(_ax,(p.last?1.1:0.7)*dt);p.q.premultiply(_dq);const g=A.H(p.p.x,p.p.z);
   if(p.p.y-g<Math.min(p.h,14)*0.28){p.on=false;if(p.me){A.scene.remove(p.me);p.me.geometry.dispose()}
    dustAt(p.p.x,g,p.p.z,16,4);for(let i=0;i<22;i++)A.fx(i%2?'stone':fxk,p.p.x+A.rand(-3,3),g+A.rand(0.5,4),p.p.z+A.rand(-3,3),A.rand(-7,7),A.rand(2,10),A.rand(-7,7),3,A.rand(0.4,1.2),0,16);
    rubble(p.p.x,p.p.z,A.clamp(p.r+1.5,4,7),w,o,p);if(window.SFX)SFX.tower({x:p.p.x,y:g,z:p.p.z},w.bell&&p.last?3:2,w.mat);A.shake=Math.max(A.shake||0,1.1*near(p.p,260));
    A.solidsNear(p.p.x,p.p.z,4,_near);for(const s of _near.slice())if((s.kind==='house'||s.kind==='wall')&&A.circleBox(p.p.x,p.p.z,3,g,s))A.damageSolid(s,900,p.p.x,g+2,p.p.z); // it crushes what it lands on
    for(const s of A.inf)if(s.alive&&!s.ride&&Math.hypot(s.x-p.p.x,s.z-p.p.z)<Math.max(4.5,p.r)){A.killInf(s,null,'HE');if(A.wound)A.wound(s,'crush',p.p,null,0)}}}
  if(!any&&!w.end){w.end=t;rubble(w.x+w.dx*(w.hinge+2),w.z+w.dz*(w.hinge+2),4,w,o)}
  if(w.end){if(Math.random()<dt*5)A.fx('dust',w.x+A.rand(-6,6),w.base+A.rand(0,w.stump||3),w.z+A.rand(-6,6),A.rand(-1,1),A.rand(0.3,1),A.rand(-1,1),6,2,0.8);end=t>w.end+6}}
 for(const p of w.parts)if(p.on&&p.me){p.me.position.copy(p.p);p.me.quaternion.copy(p.q)}
 return end}
A.updateTower=updateTower;
// a clear, level spot for a landmark as near (x,z) as possible: off roads, rails, water, points and spawns. Fixed for each map
function lmSpot(x,z,rad,d0){const M=A.M;for(let d=d0||0;d<170;d+=7)for(let k=0;k<(d?14:1);k++){const a=k/14*6.283+d,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(Math.abs(px)>HALF-30||Math.abs(pz)>HALF-30||!free(px,pz,rad)||nearestRoad(px,pz,M.roads)[0]<rad+6)continue;
  let ok=!A.tropical||!busyTrop(px,pz,M);for(const r of M.rails)if(polyDist(px,pz,r)<rad+4)ok=false;for(const p of M.points)if(Math.hypot(px-p.x,pz-p.z)<26)ok=false;for(const q in M.hq)if(Math.hypot(px-M.hq[q][0],pz-M.hq[q][1])<110)ok=false;
  const h=A.H(px,pz);for(const [i,j] of[[1,0],[-1,0],[0,1],[0,-1]])if(Math.abs(A.H(px+i*rad,pz+j*rad)-h)>1.3||A.isWater(px+i*(rad+2),pz+j*(rad+2)))ok=false;if(ok)return [px,pz]}return null}
const lmChunk=(x,z,yaw,w,h,d,build)=>tchunk(x,z,yaw,w,h,d,'landmark',99999,build,true);
function lmChimney(x,z){const B=0x7e4a38,K=0x2a2320;lmChunk(x,z,0.1,9,4.6,8,(b,w,h,d,y0)=>{b.box(w,h,d,0x85543f,0,y0+h/2,0);b.box(w*1.06,0.35,d*1.06,0x4c4640,0,y0+h,0);for(const s of[-1,1])for(let i=-1;i<=1;i++)b.box(1.4,1.8,0.08,K,i*2.7,y0+2.4,s*(d/2+0.03))}); // boiler house, then the stack
 return fallable(lmChunk(x,z,0.1,4.2,34,4.2,(b,w,h,d,y0)=>{b.cyl(2.3,h,12,B,0,0,0,0,0,0,1.47);for(const f of[0.3,0.5,0.7,0.88])b.cyl(2.36*(1-0.36*f),0.35,12,0x5c382c,0,y0+h*f,0);b.cyl(1.66,1.1,12,0x5c382c,0,y0+h-0.5,0);b.cyl(1.25,0.1,12,K,0,y0+h+0.08,0)}),{stump:8.5,cuts:[16,23,29],col:B,round:1})}
function lmWaterTower(x,z){const C=0xb9ae98,B=0x8a5a44;return fallable(lmChunk(x,z,0.2,6.4,23,6.4,(b,w,h,d,y0)=>{b.cyl(3.2,15,12,C,0,y0+7.5,0,0,0,0,2.7);for(const y of[4.5,9,13])b.cyl(3.3-y*0.035,0.4,12,B,0,y0+y,0); // masonry shaft under a flared tank
  for(let k=0;k<6;k++){const a=k*1.047;b.box(0.7,1.5,0.12,0x2a2826,Math.sin(a)*3.0,y0+6.8,Math.cos(a)*3.0,0,a,0)}b.box(1.3,2.3,0.14,0x3e3226,0,y0+1.15,3.2);b.cyl(4.3,2,12,C,0,y0+15.6,0,Math.PI,0,0,2.8);b.cyl(4.3,4.4,12,0xc6bca6,0,y0+18.8,0);b.cyl(4.45,0.4,12,B,0,y0+16.8,0);b.cyl(4.6,2.6,12,0x5a4a44,0,y0+22.3,0,0,0,0,0.25)}),{stump:7.5,cuts:[12,15.2],col:C,round:1})}
function lmObsTower(x,z,yaw){const C=0x8f8c84,K=0x171614;return fallable(lmChunk(x,z,yaw,8.4,17,7.4,(b,w,h,d,y0)=>{b.box(w,h,d*0.8,C,0,0,-d*0.1);b.cyl(w/2,h,14,C,0,0,d*0.08); // German concrete fire-control tower: a slit on each floor under a heavy brow
  for(let f=0;f<4;f++){const y=y0+3.6+f*4;for(const a of[-0.9,-0.45,0,0.45,0.9])b.box(1.9,0.55,0.2,K,Math.sin(a)*w*0.5,y,d*0.08+Math.cos(a)*w*0.5,0,a,0);b.cyl(w/2+0.35,0.4,14,0x7d7a73,0,y+0.75,d*0.08)}
  b.box(w*1.05,0.7,d*0.85,0x7d7a73,0,h/2+0.2,-d*0.1);b.cyl(w/2+0.5,0.7,14,0x7d7a73,0,h/2+0.2,d*0.08);b.box(1.2,2.1,0.12,K,1.6,y0+1.05,-d/2-0.03);b.cyl(0.05,4,4,0x30302c,-2,h/2+2.4,-1.5)}),{stump:6.6,cuts:[10.5,14],col:C})}
function legs(b,s0,s1,y,h,n,col,t){for(const i of[-1,1])for(const j of[-1,1]){const L=Math.hypot(h,(s0-s1)*1.41),q=(s0-s1)/h;b.box(t,L,t,col,i*(s0+s1)/2,y+h/2,j*(s0+s1)/2,-j*q,0,i*q)} // four splayed legs with cross bracing
 for(let k=0;k<n;k++){const a=y+h*k/n,c=h/n,s=s0+(s1-s0)*(k+0.5)/n,D=Math.hypot(2*s,c),g=Math.atan2(c,2*s);for(const j of[-1,1])for(const e of[-1,1]){b.box(D,t*0.45,t*0.45,col,0,a+c/2,j*s,0,0,e*g);b.box(t*0.45,t*0.45,D,col,j*s,a+c/2,0,e*g,0,0)}const u=s0+(s1-s0)*(k+1)/n;for(const j of[-1,1]){b.box(2*u,t*0.6,t*0.6,col,0,a+c,j*u);b.box(t*0.6,t*0.6,2*u,col,j*u,a+c,0)}}}
function lmTank(x,z,yaw){const S=0x5b5a52,R=0x74695a;return fallable(lmChunk(x,z,yaw,6.4,18,6.4,(b,w,h,d,y0)=>{b.box(5.4,2.8,5.4,0xb7a888,0,y0+1.4,0);b.box(5.8,0.3,5.8,0x9a8b6e,0,y0+2.85,0);b.box(1.2,2,0.1,0x2a2622,0.8,y0+1,2.73); // stone pump house under a steel tank on legs
  legs(b,2.9,2.3,y0,12,3,S,0.34);b.box(6.6,0.3,6.6,S,0,y0+12.1,0);b.cyl(3.2,5,14,R,0,y0+14.8,0);for(const y of[12.8,14.8,16.8])b.cyl(3.26,0.16,14,0x4a453c,0,y0+y,0);b.cyl(3.4,1.4,14,0x5f5547,0,y0+18,0,0,0,0,0.3);b.cyl(0.18,12,6,S,0.4,y0+6,0.2)}),{stump:4.2,cuts:[11.6],mat:'steel',hp:8000})}
function lmControl(x,z,yaw){const W=0x5a4630;return fallable(lmChunk(x,z,yaw,6,18,6,(b,w,h,d,y0)=>{legs(b,2.6,2.1,y0,12.6,3,W,0.36);b.box(6.2,2.4,6.2,BAGS[0],0,y0+1.2,0);b.box(6.3,0.08,6.3,0x5e5238,0,y0+0.8,0);b.box(6.3,0.08,6.3,0x5e5238,0,y0+1.6,0); // sandbagged foot, glazed cab, tin roof, aerials
  b.box(6.4,0.3,6.4,W,0,y0+12.7,0);b.box(5,1.3,5,0x8d7d5e,0,y0+13.5,0);b.box(5.05,1.5,5.05,0x23282a,0,y0+14.9,0);for(const i of[-1,1])for(const j of[-1,1])b.box(0.25,1.6,0.25,0x8d7d5e,i*2.45,y0+14.9,j*2.45);b.box(6.2,0.3,6.2,TIN[0],0,y0+15.9,0);
  for(const s of[-1,1]){b.box(6.4,0.1,0.1,W,0,y0+13.7,s*3.15);b.box(0.1,0.1,6.4,W,s*3.15,y0+13.7,0)}b.cyl(0.05,4,4,0x30302c,1.6,y0+18,1.6);b.cyl(0.04,3,4,0x30302c,-1.8,y0+17.5,0.6)}),{stump:4.2,cuts:[9,12.4],mat:'wood',hp:8000})}
function lmMast(x,z,yaw){const S=0x7a4038,G=0xb8b4a8;return fallable(lmChunk(x,z,yaw,5,34,5,(b,w,h,d,y0)=>{b.box(5.2,2.6,5.2,BAGS[1],0,y0+1.3,0);b.box(5.3,0.08,5.3,0x5e5238,0,y0+1.3,0); // lattice radio mast painted in bands, relay dishes near the top
  let s=1.9;for(let k=0;k<4;k++){legs(b,s,s-0.36,y0+k*7.5,7.5,3,k%2?G:S,0.24);s-=0.36}b.cyl(0.12,6,5,S,0,y0+33,0);for(const [y,a] of[[23,0.4],[26,2.6],[20,4.4]]){b.cyl(1.3,0.5,12,0xc9c6bc,Math.sin(a)*1.3,y0+y,Math.cos(a)*1.3,Math.PI/2,0,-a,0.5)}}),{stump:4,cuts:[13,22],mat:'steel',hp:8000})}
// which landmark comes down on each map. Churches, minaret, windmills, elevator and truss bridge are marked where they are built
function buildLandmark(scene,M){const k=A.mapKey.replace('_night',''),at=(x,z,r,d,f,...a)=>{const p=lmSpot(x-HALF,z-HALF,r,d);if(p)f(p[0],p[1],...a)};
 if(k==='utah')at(1026.6,580,6,30,lmObsTower,1.3);
 if(k==='phl')at(905,1040,5,0,lmWaterTower);
 if(k==='kharkov')at(620,380,6,34,lmChimney);
 if(k==='dakto')at(1000,690,5,0,lmMast,0.2)}
// ---------- structure damage ----------
A.damageSolid=function(o,dmg,x,y,z,isHE){if(!o.alive)return;if(o.fwd)o=o.fwd;
 if(o.tower&&towerHit(o,dmg,x,y,z))return;
 if(o.chip){A.burst('chip',x,y,z);o.chips=(o.chips||0)+1;if(o.chips<30)chipDecal(x,y,z,o);return}
 o.hp-=dmg;
 if(o.hp<=0){o.alive=false;
  if(o.kind==='wall'){A.burst('chip',o.x,o.y,o.z);for(let i=0;i<6;i++)A.fx('stone',o.x,o.y,o.z,A.rand(-4,4),A.rand(2,6),A.rand(-4,4),3,0.5,0,16);if(window.SFX)SFX.wall(o);dirty(o)}
  else{A.burst('collapse',o.x,o.y-o.hy,o.z);if(window.SFX)SFX.crumble(o);A.shake=Math.max(A.shake||0,0.9);if(A.onCollapse)A.onCollapse(o);
   if(o.geo&&!A.HEADLESS){o.mesh=new T.Mesh(o.geo,A.mat(0xffffff,{vc:1}));o.mesh.matrixAutoUpdate=false;o.mesh.matrix.copy(o.m4);A.scene.add(o.mesh);o.collapsing=1;tagK(o,o.geo,-o.hy,o.hy);dirty(o)}
   // the other half loses its support: it buckles and may go too
   if(o.link&&o.link.alive){const l=o.link;setTimeout(()=>A.damageSolid(l,l.max*0.55,l.x,l.y,l.z),900)}}}
 else if(o.kind==='house'||o.kind==='bunker'){const k=o.hp/o.max;if(k<0.5&&!o.cracked){o.cracked=true;dirty(o)}A.burst('chip',x,y,z)}};
A.updateSolids=function(dt){for(let i=A.towerDown.length-1;i>=0;i--)if(updateTower(A.towerDown[i],dt))A.towerDown.splice(i,1);for(const o of A.solids){if(!o.collapsing||o.cr)continue;o.collapsing+=dt;
 if(o.collapsing<2.2&&Math.random()<dt*10)A.fx('dust',o.x+A.rand(-o.hx,o.hx),o.y-o.hy+A.rand(0,o.hy),o.z+A.rand(-o.hz,o.hz),A.rand(-1,1),A.rand(0.5,2),A.rand(-1,1),4,1.2,0.9);
 if(o.mesh){const k=Math.max(0.1,1-(o.collapsing-1)*0.9);const m=new T.Matrix4().copy(o.m4).multiply(new T.Matrix4().makeTranslation(0,-o.hy*(1-k),0)).multiply(new T.Matrix4().makeRotationZ((o.collapsing-1)*0.06)).multiply(new T.Matrix4().makeScale(1,k,1));
  o.mesh.matrix.copy(m);if(k<=0.1){A.scene.remove(o.mesh);o.mesh=null;o.rubble=true;o.collapsing=0;dirty(o)}}
 else if(o.collapsing>3)o.collapsing=0}
 A.flushTiles()};
// Eight fixed arrangements per map, the same eight as in the Unreal version. A.rand sets house sizes and spacing, so it runs from one of these seeds
// while a map is built; adding or removing an A.rand call in the map building changes every arrangement. A new match never gets the one that map had last;
// a resumed match gets its own back (A.resumeLay, resume.js). The shooting range always uses the first.
A._w={tagK,bellGeo,tchunk,flatTop,dome,drums,jerrycans,dcrates:crates,free,nearestRoad,fallable,featureFor,wreckTank,roofGeoW,eastWire:M=>{DW.lines=[];DW.signs=[]; // wire and minefield signs on Eastern Front maps, same as in the desert
  for(const P of M.minefields)for(const sd of[-1,1]){const O=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/L*sd*9,p[1]+(b[0]-a[0])/L*sd*9]});DW.lines.push(O);
   for(let i=0;i<O.length-1;i++){const a=O[i],b=O[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=18;t<L;t+=40)DW.signs.push([a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L,Math.atan2(-(b[1]-a[1])*sd,(b[0]-a[0])*sd)])}}
  for(const P of M.wire)DW.lines.push(P);wireMesh(A.scene,M)},gunPit,farm,cemetery,foxholes,bunker,windmill,checkpoint,ferry,railBridge,factory,dugoutBarn,addChunk,wallLine,fallable,buildSpawnCover,bgeo,geoVerts,vertsGeo,cutVerts,dirty,free,tchunk,ribbon,stripInto,roadInto,mergedStrips,visMesh}; // for iwo.js
A.LAYOUTS=[2654435761,29,22,53,55,36,32,49];
{const build=A.buildMap,KEY='ahlay';A.buildMap=function(key,scene){const keep=A.rand,N=A.LAYOUTS.length;let last={},i=A.resumeLay;A.resumeLay=null;
 try{last=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
 if(!(Number.isInteger(i)&&i>=0&&i<N)){if(A.range)i=0;else{const l=last[key];i=Number.isInteger(l)?(l+1+Math.floor(Math.random()*(N-1)))%N:Math.floor(Math.random()*N)}}
 A.layout=i;if(!A.range){last[key]=i;try{localStorage.setItem(KEY,JSON.stringify(last))}catch(e){}}
 let s=A.LAYOUTS[i]>>>0;
 A.rand=(a,b)=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return a+((t^t>>>14)>>>0)/4294967296*(b-a)};
 try{return build(key,scene)}finally{A.rand=keep}}}
})(window.AH);
