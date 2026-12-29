// Weather and time of day, picked at random each match: Overcast, Rain, Morning fog, Dusk with flares
// (Normandy), Overcast winter, Light snow, Snowstorm (Foy), Hot overcast, Monsoon rain, Morning mist, Dusk (Vietnam), and Clear hot sun with
// heat haze, Dust storm, Morning haze, Dusk (North Africa, maps with biome 'desert'). Adjusts the scene objects ui.js made
// (fog, background, hemisphere + sun lights, the #gl CSS grade) and adds one cheap particle layer in a
// box around the camera. Particle wrapping is done in the vertex shader, so update() only sets a few
// uniforms and allocates nothing. Weather sounds are built here on SFX.ctx at low volume.
// API: A.weather.init(scene,mapKey,quality,forceName?) -> {name,label}; A.weather.update(dt,camera);
//      A.weather.dispose(); A.weather.visibility (metres, current fog far); A.weather.show(bool).
window.AH=window.AH||{};
(function(A){
const T=()=>window.THREE;
const BASEFAR={low:850,med:1050,high:1350};
const rnd=(a,b)=>a+Math.random()*(b-a);
// far: absolute metres per quality, or farK x the quality's normal fog far. hemiK/sunK scale the lights ui.js made.
const P={
 overcast:{label:'Overcast',fog:0xa9b1ab,farK:1,nearK:0.5,sky:0xd0d8d4,gnd:0x55574a,hemiK:1,sunC:0xe6e8e0,sunK:1,sun:[-130,120,70]},
 rain:{label:'Rain',fog:0x878f8c,farK:0.6,nearK:0.12,sky:0xb4bcbb,gnd:0x868a80,hemiK:1.08,sunC:0xc8ccd0,sunK:0.38,sun:[-90,150,60],
  filter:'saturate(.48) contrast(1.04) brightness(.93) sepia(.12) hue-rotate(22deg)',fx:'rain',snd:'rain'},
 fog:{label:'Morning fog',fog:0xc3c7c1,far:{low:180,med:200,high:220},nearK:0,sky:0xe6e8e2,gnd:0x6a6c62,hemiK:0.98,sunC:0xf2ecdc,sunK:0.45,sun:[160,70,-40],
  filter:'saturate(.5) contrast(1.06) brightness(1) sepia(.14) hue-rotate(22deg)'},
 dusk:{label:'Dusk',fog:0x857870,farK:0.78,nearK:0.32,sky:0xc2a892,gnd:0x5a5144,hemiK:0.92,sunC:0xffb27c,sunK:0.95,sun:[-210,58,55],
  filter:'saturate(.56) contrast(1.08) brightness(.86) sepia(.2) hue-rotate(18deg)',fx:'flares'},
 winter:{label:'Overcast winter',fog:0xb8bdc1,farK:0.85,nearK:0.4,sky:0xdfe4ea,gnd:0x8a8d90,hemiK:0.95,sunC:0xe8ecf0,sunK:0.6,sun:[-120,130,80],snd:'breeze'},
 snow:{label:'Light snow',fog:0xc2c6ca,farK:0.55,nearK:0.1,sky:0xe2e6ea,gnd:0x8c8f93,hemiK:0.92,sunC:0xe8ecf0,sunK:0.4,sun:[-100,150,70],
  filter:'saturate(.46) contrast(1.03) brightness(.98) sepia(.1) hue-rotate(22deg)',fx:'snow',snd:'breeze'},
 storm:{label:'Snowstorm',fog:0xced1d4,far:{low:150,med:165,high:180},nearK:0,sky:0xeceef0,gnd:0x9a9da0,hemiK:1.02,sunC:0xe8ecf0,sunK:0.18,sun:[-90,160,60],
  filter:'saturate(.4) contrast(1.04) brightness(1) sepia(.08) hue-rotate(22deg)',fx:'storm',snd:'storm'},
 // Clear daylight on every map (only when picked on the deploy screen; the random pools below never roll these)
 clear:{label:'Clear day',fog:0xb9c8d2,farK:1.25,nearK:0.6,sky:0xb8d0e6,gnd:0x5a5c48,hemiK:1.12,sunC:0xfff4e2,sunK:1.25,sun:[-120,190,80],
  filter:'saturate(.82) contrast(1.06) brightness(1.02) sepia(.06) hue-rotate(6deg)'},
 wclear:{label:'Clear day',fog:0xc8d4de,farK:1.2,nearK:0.6,sky:0xc4d8ea,gnd:0x9a9ea2,hemiK:1.08,sunC:0xfff6ea,sunK:1.15,sun:[-120,140,80],
  filter:'saturate(.74) contrast(1.06) brightness(1.02) sepia(.04) hue-rotate(8deg)',snd:'breeze'},
 vclear:{label:'Clear day',fog:0xbccab8,farK:1.15,nearK:0.55,sky:0xb6cfe0,gnd:0x4f5a34,hemiK:1.12,sunC:0xfff2d8,sunK:1.25,sun:[-70,200,90],
  filter:'saturate(.84) contrast(1.06) brightness(1.02) sepia(.08) hue-rotate(4deg)',snd:'cicada'},
 // Vietnam (Khe Sanh and any map whose era is 'vn'): hot overcast haze, monsoon downpour, valley mist at dawn, dusk with illumination flares
 humid:{label:'Hot overcast',fog:0xb4b29a,farK:0.72,nearK:0.22,sky:0xd8d6c2,gnd:0x4f5338,hemiK:1.04,sunC:0xf2e6c4,sunK:0.72,sun:[-60,160,90],
  filter:'saturate(.6) contrast(1.08) brightness(.98) sepia(.2) hue-rotate(12deg)',snd:'cicada'},
 monsoon:{label:'Monsoon rain',fog:0x6f7870,far:{low:240,med:270,high:300},nearK:0.05,sky:0x9aa39c,gnd:0x2c3328,hemiK:0.66,sunC:0xb8c0c0,sunK:0.22,sun:[-80,160,40],
  filter:'saturate(.5) contrast(1.16) brightness(.8) sepia(.08) hue-rotate(28deg)',fx:'monsoon',snd:'monsoon',thunder:[8,22]},
 vmist:{label:'Morning mist',fog:0xc9cbbd,far:{low:230,med:260,high:290},nearK:0,sky:0xeae6d2,gnd:0x5e6447,hemiK:1,sunC:0xffe8c0,sunK:0.55,sun:[180,55,-60],
  filter:'saturate(.52) contrast(1.04) brightness(1.02) sepia(.18) hue-rotate(14deg)',mist:1},
 vdusk:{label:'Dusk',fog:0x7f6f5e,farK:0.7,nearK:0.28,sky:0xc79a72,gnd:0x524e34,hemiK:0.88,sunC:0xffa868,sunK:0.95,sun:[-220,50,40],
  filter:'saturate(.62) contrast(1.08) brightness(.85) sepia(.22) hue-rotate(10deg)',fx:'flares',snd:'cicada'},
 vnight:{label:'Night',fog:0x18212b,farK:0.6,nearK:0.12,sky:0x8ea6c4,gnd:0x1a2018,hemiK:0.4,sunC:0x9db4d8,sunK:0.5,sun:[-120,140,60],
  filter:'saturate(.7) contrast(1.06) brightness(1) sepia(.04)',snd:'cicada'},
 // North Africa (maps whose biome is 'desert'): hard sun with heat shimmer on the horizon, a brown dust storm, morning haze, dusk with flares
 hot:{label:'Clear, hot sun',fog:0xd6cbb0,farK:0.92,nearK:0.4,sky:0xe4dbc6,gnd:0x8c7a5a,hemiK:0.92,sunC:0xfff0d6,sunK:1.15,sun:[-70,200,55],
  filter:'saturate(.78) contrast(1.14) brightness(.97) sepia(.12) hue-rotate(4deg)',heat:1,snd:'breeze'},
 dust:{label:'Dust storm',fog:0xa8865a,far:{low:140,med:160,high:180},nearK:0,sky:0xb99467,gnd:0x7a6040,hemiK:0.92,sunC:0xe2b27e,sunK:0.3,sun:[-90,150,60],
  filter:'saturate(.62) contrast(1.02) brightness(.93) sepia(.34) hue-rotate(-6deg)',fx:'dust',snd:'storm'},
 haze:{label:'Morning haze',fog:0xdcd3bf,far:{low:290,med:330,high:370},nearK:0.04,sky:0xefe7d3,gnd:0x8a7c60,hemiK:1,sunC:0xffe6c0,sunK:0.62,sun:[170,60,-50],
  filter:'saturate(.56) contrast(1.04) brightness(1.03) sepia(.2) hue-rotate(6deg)',mist:0xeee6d2},
 // Eastern Front (maps with wx:'steppe' | 'stal' | 'eastw'): summer haze and storms on the Kursk steppe, battle smoke and a burning dusk over
 // Stalingrad, a hard bright frost at Kharkov
 shot:{label:'Summer haze',fog:0xcfc6a8,farK:1,nearK:0.4,sky:0xdcd8c4,gnd:0x7a6c44,hemiK:1.05,sunC:0xfff0d0,sunK:1.15,sun:[-90,190,70],
  filter:'saturate(.72) contrast(1.1) brightness(1) sepia(.12) hue-rotate(6deg)',heat:1,snd:'breeze'},
 sstorm:{label:'Summer storm',fog:0x7f8580,farK:0.6,nearK:0.12,sky:0xa8aeaa,gnd:0x6a6448,hemiK:0.98,sunC:0xc8ccd0,sunK:0.34,sun:[-90,150,60],
  filter:'saturate(.5) contrast(1.08) brightness(.9) sepia(.12) hue-rotate(20deg)',fx:'rain',snd:'rain',thunder:[10,26]},
 smoke:{label:'Battle smoke',fog:0x8a7f72,farK:0.62,nearK:0.18,sky:0x9c8f80,gnd:0x4a4238,hemiK:0.82,sunC:0xffc89a,sunK:0.55,sun:[-140,110,60],
  filter:'saturate(.5) contrast(1.12) brightness(.9) sepia(.22) hue-rotate(10deg)'},
 ember:{label:'Burning dusk',fog:0x6e5446,farK:0.75,nearK:0.3,sky:0xb07a5a,gnd:0x2e2620,hemiK:0.5,sunC:0xff9a5a,sunK:0.9,sun:[-210,50,50],
  filter:'saturate(.62) contrast(1.18) brightness(.82) sepia(.24) hue-rotate(4deg)',fx:'flares'},
 frost:{label:'Hard frost',fog:0xd6dee6,farK:1.15,nearK:0.55,sky:0xcfe0ee,gnd:0xa4aab0,hemiK:1.1,sunC:0xfff0e0,sunK:1.05,sun:[-160,70,60],
  filter:'saturate(.6) contrast(1.08) brightness(1.04) sepia(.02) hue-rotate(14deg)',snd:'breeze'},
 ddusk:{label:'Dusk',fog:0x9c7b5c,farK:0.8,nearK:0.3,sky:0xd69c6a,gnd:0x4a3a2a,hemiK:0.55,sunC:0xffa062,sunK:1.0,sun:[-220,45,40],
  filter:'saturate(.66) contrast(1.15) brightness(.84) sepia(.25) hue-rotate(2deg)',fx:'flares',snd:'breeze'}
};
const W={normandy:{overcast:44,rain:20,fog:18,dusk:18},utah:{overcast:42,rain:16,fog:24,dusk:18},foy:{winter:35,snow:40,storm:25},vn:{humid:46,monsoon:22,vmist:18,vdusk:14,vnight:0},desert:{hot:46,dust:16,haze:22,ddusk:16},
 steppe:{shot:40,overcast:18,sstorm:18,smoke:24},stal:{smoke:28,winter:22,snow:30,ember:20},eastw:{winter:28,snow:34,storm:20,frost:18},iwo:{clear:44,overcast:26,shot:14,ddusk:16}};
// Eastern Front pool of a map: its MAP_LIST entry's (or map file's) wx
function wxOf(mapKey){const L=window.MAP_LIST,m=Array.isArray(L)&&L.find(x=>x.key===mapKey),M=window.MAPS&&window.MAPS[mapKey];const k=(m&&m.wx)||(M&&M.wx)||(A.M&&A.mapKey===mapKey&&A.M.wx);return k&&W[k]?k:null}
// particle counts per quality (rain on low is a light shower, as the owner asked for a Low setting)
const N={rain:{low:700,med:2200,high:3400},monsoon:{low:1500,med:4200,high:6200},snow:{low:800,med:2000,high:3000},storm:{low:1600,med:3600,high:5400},dust:{low:1400,med:3000,high:4400}};
// box (x,y,z), fall speed, streak length, point size, opacity, colour
const FX={rain:{box:[56,30,56],yOff:6,fall:21,len:0.95,col:0xc8d0d6,op:0.46},
 monsoon:{box:[48,28,48],yOff:5,fall:26,len:1.3,col:0xc0c9ce,op:0.52,rain:1},
 snow:{box:[60,32,60],yOff:7,fall:1.3,size:0.16,col:0xf4f6f8,op:0.85,sway:0.6},
 storm:{box:[40,24,40],yOff:4,fall:2.4,size:0.15,col:0xf6f7f9,op:0.9,sway:1.2},
 dust:{box:[42,18,42],yOff:2,fall:0.5,size:0.09,col:0xc9a578,op:0.5,sway:0.7}};

let S=null;
const api={visibility:1050,name:'overcast',label:'Overcast',init,update,dispose,show,presets:Object.keys(P),forMap};
A.weather=api;

function isVN(mapKey){if(mapKey==='khesanh'||A.era==='vn'||(A.M&&A.M.era==='vn'))return true;const L=window.MAP_LIST,m=Array.isArray(L)&&L.find(x=>x.key===mapKey);if(m&&m.era==='vn')return true;const M=window.MAPS&&window.MAPS[mapKey];return !!(M&&M.era==='vn')}
function isDesert(mapKey){if(A.desert||(A.M&&A.M.biome==='desert'))return true;const L=window.MAP_LIST,m=Array.isArray(L)&&L.find(x=>x.key===mapKey);if(m&&m.biome==='desert')return true;const M=window.MAPS&&window.MAPS[mapKey];return !!(M&&M.biome==='desert')}
// The deploy screen's weather choice: [[key,label],...] for one map, the map's random pool plus its clear day (desert's clear is 'hot').
function forMap(mapKey){let w,c;const ex=wxOf(mapKey);if(ex){w=W[ex];c=ex==='steppe'?'clear':ex==='iwo'?null:'wclear'}else if(isDesert(mapKey)){w=W.desert;c=null}else if(isVN(mapKey)){w=W.vn;c='vclear'}else{const L=window.MAP_LIST,m=Array.isArray(L)&&L.find(x=>x.key===mapKey);
 const winter=mapKey==='foy'||!!(m&&m.winter)||!!(window.MAPS&&window.MAPS[mapKey]&&window.MAPS[mapKey].winter);w=winter?W.foy:mapKey==='utah'?W.utah:W.normandy;c=winter?'wclear':'clear'}
 const out=Object.keys(w).map(k=>[k,P[k].label]);if(c)out.unshift([c,P[c].label]);else out.sort((a,b)=>a[0]==='hot'?-1:b[0]==='hot'?1:0);return out}
const stormy=n=>n==='storm'||n==='dust';
function pick(mapKey){{const L=window.MAP_LIST,m=Array.isArray(L)&&L.find(x=>x.key===mapKey),M=window.MAPS&&window.MAPS[mapKey],d=(m&&m.wxDefault)||(M&&M.wxDefault);if(d&&P[d])return d} // wxDefault: a map's fixed weather when none is chosen (Long Tan: monsoon rain)
 const ex=wxOf(mapKey);if(ex){const w=W[ex];let tot=0;for(const k in w)tot+=w[k];let r=Math.random()*tot;for(const k in w){r-=w[k];if(r<=0)return k}return Object.keys(w)[0]}if(isDesert(mapKey)){const w=W.desert;let tot=0;for(const k in w)tot+=w[k];let r=Math.random()*tot;for(const k in w){r-=w[k];if(r<=0)return k}return 'hot'}if(isVN(mapKey)){const w=W.vn;let tot=0;for(const k in w)tot+=w[k];let r=Math.random()*tot;for(const k in w){r-=w[k];if(r<=0)return k}return 'humid'}const winter=mapKey==='foy'||!!A.winter||!!(A.M&&A.M.winter);const w=winter?W.foy:mapKey==='utah'?W.utah:W.normandy;
 let tot=0;for(const k in w)tot+=w[k];let r=Math.random()*tot;for(const k in w){r-=w[k];if(r<=0)return k}return winter?'winter':'overcast'}

function init(scene,mapKey,quality,forceName){dispose();
 const name=forceName&&P[forceName]?forceName:pick(mapKey);const pr=P[name];
 api.name=name;api.label=pr.label;quality=BASEFAR[quality]?quality:'med';const base=BASEFAR[quality];
 const far=pr.far?pr.far[quality]:base*pr.farK,near=Math.max(4,far*pr.nearK);api.visibility=far;
 if(window.__HEADLESS||A.HEADLESS||!window.THREE||!scene)return {name,label:pr.label};
 const t=T();
 S={scene,pr,name,quality,far,near,hemi:null,sun:null,hemiI:0,sunI:0,fx:null,mat:null,off:new t.Vector3(),wind:new t.Vector3(),
  gust:0,gustT:rnd(3,8),gustTo:0,time:0,flash:0,flashT:pr.thunder?rnd(4,10):pr.snd==='rain'&&Math.random()<0.65?rnd(14,30):1e9,thunderQ:-1,flares:null,flareT:rnd(2,6),
  audio:null,audioTried:false,vis:true,sunOff:pr.sun,mist:null,mistK:1};
 // fog + sky
 if(!scene.fog)scene.fog=new t.Fog(pr.fog,near,far);
 scene.fog.color.setHex(pr.fog);scene.fog.near=near;scene.fog.far=far;
 if(scene.background&&scene.background.isColor)scene.background.setHex(pr.fog);else scene.background=new t.Color(pr.fog);
 api.visibility=far;
 // lights: keep ui.js's base intensities (they differ between Realistic and Retro) in userData so re-init doesn't compound
 for(const o of scene.children){
  if(o.isHemisphereLight&&!S.hemi){S.hemi=o;if(o.userData.wxI==null)o.userData.wxI=o.intensity;S.hemiI=o.userData.wxI*pr.hemiK;o.intensity=S.hemiI;o.color.setHex(pr.sky);o.groundColor.setHex(pr.gnd)}
  else if(o.isDirectionalLight&&!S.sun){S.sun=o;if(o.userData.wxI==null)o.userData.wxI=o.intensity;S.sunI=o.userData.wxI*pr.sunK;o.intensity=S.sunI;o.color.setHex(pr.sunC);
   if(!o.castShadow){const s=pr.sun,l=Math.hypot(s[0],s[1],s[2]);o.position.set(s[0]/l,s[1]/l,s[2]/l)}}}
 api.relight=(h,s)=>{if(!S)return;const p=S.pr;if(S.hemi){S.hemi.userData.wxI=h;S.hemiI=h*p.hemiK;S.hemi.intensity=S.hemiI}const o=S.sun;if(o){o.userData.wxI=s;S.sunI=s*p.sunK;o.intensity=S.sunI;if(!o.castShadow){const v=p.sun,l=Math.hypot(v[0],v[1],v[2]);o.position.set(v[0]/l,v[1]/l,v[2]/l)}}}; // the look was switched during a match
 S.skyC=new t.Color(pr.sky);S.fogC=new t.Color(pr.fog);S.tmpC=new t.Color();S.dirV=new t.Vector3();S.flashC=new t.Color(0xdfe6f4);S.flareTint=new t.Color(0xffd9a0);
 // CSS grade on the game canvas: the Band of Brothers look stays; only a slight shift per preset
 const gl=document.getElementById('gl');if(gl)gl.style.filter=pr.filter||'';
 // Eastern Front: its own grade, a cold Soviet-film look (steel-blue grey in winter and in the ruined city,
 // dusty ochre with crushed contrast on the summer steppe), plus a light film grain layer
 {const et=document.getElementById('eastTint'),e=!!A.east;if(et)et.style.display=e?'block':'none';
  if(e&&gl){const cold=A.winter||A.mapKey==='stalingrad'||/stalingrad/.test(String(A.mapName||''));
   gl.style.filter=cold?'saturate(.34) contrast(1.22) brightness(.93) sepia(.05) hue-rotate(4deg)':'saturate(.5) contrast(1.22) brightness(.97) sepia(.32) hue-rotate(-10deg)';
   if(et)et.firstElementChild.style.background=cold?'rgba(80,108,140,.24)':'rgba(160,120,70,.16)'}}
 // particles
 if(pr.fx==='rain'||pr.fx==='monsoon'||pr.fx==='snow'||pr.fx==='storm'||pr.fx==='dust')buildParticles(pr.fx,quality);
 if(pr.mist)buildMist(quality,typeof pr.mist==='number'?pr.mist:0xe6e5d8);
 if(pr.heat)buildHeat(quality);
 if(pr.fx==='flares')buildFlares();
 if(name==='storm'){const a=Math.random()*6.283;S.wind.set(Math.cos(a)*11,0,Math.sin(a)*11)}
 else if(name==='dust'){const a=Math.random()*6.283;S.wind.set(Math.cos(a)*14,0,Math.sin(a)*14)}
 else if(name==='hot'||name==='haze'){const a=Math.random()*6.283;S.wind.set(Math.cos(a)*1.2,0,Math.sin(a)*1.2)}
 else if(name==='snow'){const a=Math.random()*6.283;S.wind.set(Math.cos(a)*1.6,0,Math.sin(a)*1.6)}
 else if(name==='rain'){const a=Math.random()*6.283;S.wind.set(Math.cos(a)*2.2,0,Math.sin(a)*2.2)}
 else if(name==='monsoon'){const a=Math.random()*6.283;S.wind.set(Math.cos(a)*4.5,0,Math.sin(a)*4.5)}
 S.wind0=S.wind.clone();
 startAudio();
 return {name,label:pr.label}}

// ---------- particles: positions wrap inside a box that follows the camera, all in the vertex shader ----------
function buildParticles(kind,quality){const t=T(),f=FX[kind],n=N[kind][quality];const rain=kind==='rain'||!!f.rain;
 const g=new t.BufferGeometry();const vpp=rain?2:1;const seed=new Float32Array(n*vpp*3),endA=new Float32Array(n*vpp),pos=new Float32Array(n*vpp*3);
 for(let i=0;i<n;i++){const a=Math.random(),b=Math.random(),c=Math.random();for(let k=0;k<vpp;k++){const j=i*vpp+k;seed[j*3]=a;seed[j*3+1]=b;seed[j*3+2]=c;endA[j]=k}}
 g.setAttribute('position',new t.BufferAttribute(pos,3));g.setAttribute('seed',new t.BufferAttribute(seed,3));g.setAttribute('e',new t.BufferAttribute(endA,1));
 const uni={uBox:{value:new t.Vector3(f.box[0],f.box[1],f.box[2])},uOff:{value:new t.Vector3()},uCam:{value:new t.Vector3()},uDir:{value:new t.Vector3(0,-1,0)},
  uLen:{value:f.len||0},uSize:{value:f.size||0},uCol:{value:new t.Color(f.col)},uOp:{value:f.op},uTime:{value:0},uSway:{value:f.sway||0},uH:{value:300},uR:{value:f.box[0]*0.5}};
 const vs=`attribute vec3 seed;attribute float e;uniform vec3 uBox,uOff,uCam,uDir;uniform float uLen,uSize,uTime,uSway,uR,uH;varying float vA;
void main(){vec3 h=uBox*0.5;vec3 p=mod(seed*uBox+uOff-uCam+h,uBox)+uCam-h;
 ${rain?'p-=uDir*(e*uLen);':'p.x+=sin(uTime*1.3+seed.y*40.0)*uSway;p.z+=cos(uTime*1.1+seed.x*37.0)*uSway;'}
 vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;float d=length(p-uCam);
 vA=(1.0-smoothstep(uR*0.55,uR,d))*smoothstep(${rain?'1.2,3.5':'0.4,1.5'},d);
 ${rain?'':'gl_PointSize=clamp(uSize*projectionMatrix[1][1]*uH/max(0.5,-mv.z),1.0,uH*0.04);'}}`;
 const fs=`uniform vec3 uCol;uniform float uOp;varying float vA;void main(){${rain?'':'vec2 c=gl_PointCoord-0.5;float r=dot(c,c);if(r>0.25)discard;'}
 gl_FragColor=vec4(uCol,uOp*vA${rain?'':'*(1.0-r*3.0)'});}`;
 const m=new t.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,fog:false});
 const o=rain?new t.LineSegments(g,m):new t.Points(g,m);o.frustumCulled=false;o.renderOrder=5;o.matrixAutoUpdate=false;S.scene.add(o);S.fx=o;S.mat=m;S.kind=kind;S.fxDef=f}

// ---------- valley mist: soft horizontal sheets a few metres above the ground, following the camera, thinner up the slopes ----------
function mistTex(){const t=T(),s=64,d=new Uint8Array(s*s*4);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const dx=(x+0.5)/s*2-1,dy=(y+0.5)/s*2-1,r=Math.sqrt(dx*dx+dy*dy);
  const n=0.75+0.25*Math.sin(x*0.7+y*0.3)*Math.sin(y*0.55-x*0.2);const v=Math.max(0,1-r)*n,i=(y*s+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(Math.min(1,v*v*1.6)*255)}
 const tx=new t.DataTexture(d,s,s,t.RGBAFormat);tx.needsUpdate=true;tx.magFilter=t.LinearFilter;tx.minFilter=t.LinearFilter;return tx}
function buildMist(quality,col){const t=T(),n=quality==='low'?7:quality==='high'?16:11;const tx=mistTex();S.mistTex=tx;S.mist=[];
 for(let i=0;i<n;i++){const m=new t.SpriteMaterial({map:tx,color:col===undefined?0xe6e5d8:col,transparent:true,depthWrite:false,opacity:0.5,fog:true});const o=new t.Sprite(m);o.renderOrder=4;
  const a=Math.random()*6.283,r=rnd(40,150);o.scale.set(rnd(70,130),rnd(12,20),1);S.scene.add(o);
  S.mist.push({o,m,dx:Math.cos(a)*r,dz:Math.sin(a)*r,h:rnd(1.5,4),ph:Math.random()*9,op:rnd(0.35,0.6)})}}
function updMist(dt,cam){const H=A.H||(()=>0);const cx=cam.position.x,cz=cam.position.z;const g0=H(cx,cz);
 for(const q of S.mist){q.dx+=(S.wind.x*0.4+0.5)*dt;q.dz+=S.wind.z*0.4*dt;const d=Math.hypot(q.dx,q.dz);if(d>170||d<30){const a=Math.random()*6.283;q.dx=Math.cos(a)*rnd(60,150);q.dz=Math.sin(a)*rnd(60,150)}
  const x=cx+q.dx,z=cz+q.dz,gy=H(x,z);q.o.position.set(x,gy+q.h+q.o.scale.y*0.25,z);
  // valleys keep the mist, ridges lose it: a bank fades where the ground under it sits well above the camera's ground; close banks thin out so you can still aim through them
  const up=Math.max(0,gy-g0-5),near=Math.min(1,(Math.hypot(q.dx,q.dz)-30)/40);q.m.opacity=q.op*Math.max(0,1-up/14)*near*(0.85+0.15*Math.sin(S.time*0.3+q.ph))*S.mistK;q.o.visible=S.vis&&q.m.opacity>0.01}
 S.mistK=Math.max(0.35,S.mistK-dt*0.002)}// the sun slowly burns it off over the match
// ---------- heat haze: thin, bright, shimmering bands low over the ground at middle distance (a mirage line), cheap sprites ----------
function buildHeat(quality){const t=T(),n=quality==='low'?6:quality==='high'?14:10;const tx=mistTex();S.heatTex=tx;S.heat=[];
 for(let i=0;i<n;i++){const m=new t.SpriteMaterial({map:tx,color:0xfff4dc,transparent:true,depthWrite:false,opacity:0,fog:false});const o=new t.Sprite(m);o.renderOrder=4;
  const a=Math.random()*6.283,r=rnd(140,330);o.scale.set(rnd(150,260),rnd(4,7),1);S.scene.add(o);S.heat.push({o,m,a,r,ph:Math.random()*9,op:rnd(0.1,0.2)})}}
function updHeat(dt,cam){const H=A.H||(()=>0);const cx=cam.position.x,cz=cam.position.z;
 for(const q of S.heat){q.a+=dt*0.004;const x=cx+Math.cos(q.a)*q.r,z=cz+Math.sin(q.a)*q.r;q.o.position.set(x,H(x,z)+1.2+Math.sin(S.time*0.9+q.ph)*0.3,z);
  q.m.opacity=q.op*(0.7+0.3*Math.sin(S.time*7.3+q.ph)*Math.sin(S.time*3.1+q.ph*2));q.o.visible=S.vis}}
// ---------- dusk flares: pooled glowing sprites that drift down and light the sky a little ----------
function glowTex(){const t=T(),s=64,d=new Uint8Array(s*s*4);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const dx=(x+0.5)/s*2-1,dy=(y+0.5)/s*2-1,r=Math.sqrt(dx*dx+dy*dy);
  const core=Math.max(0,1-r*4.5),halo=Math.pow(Math.max(0,1-r),2.0);const v=Math.min(1,core*1.5+halo*0.8),i=(y*s+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(v*255)}
 const tx=new t.DataTexture(d,s,s,t.RGBAFormat);tx.needsUpdate=true;tx.magFilter=t.LinearFilter;tx.minFilter=t.LinearFilter;return tx}
function buildFlares(){const t=T();const tx=glowTex();S.flareTex=tx;S.flares=[];
 for(let i=0;i<3;i++){const m=new t.SpriteMaterial({map:tx,color:0xffe2b0,transparent:true,depthWrite:false,blending:t.AdditiveBlending,fog:false});
  const sp=new t.Sprite(m);sp.visible=false;sp.renderOrder=6;S.scene.add(sp);S.flares.push({sp,m,life:0,max:1,vy:0,ph:Math.random()*9})}}
function spawnFlare(cam,front){const f=S.flares.find(q=>q.life<=0);if(!f)return;let a=Math.random()*6.283;const r=front?rnd(200,300):rnd(180,560);
 if(front){cam.getWorldDirection(S.dirV);a=Math.atan2(S.dirV.z,S.dirV.x)}
 const x=cam.position.x+Math.cos(a)*r,z=cam.position.z+Math.sin(a)*r;const gy=A.H?A.H(x,z):0;
 f.sp.position.set(x,gy+rnd(110,170),z);f.max=f.life=rnd(18,28);f.vy=-rnd(2.5,4.5);
 const k=Math.random();f.m.color.setHex(k<0.72?0xffe6bc:k<0.86?0xd8ffcf:0xffb0a0);f.sp.visible=S.vis}
function updFlares(dt,cam){let glow=0;
 if((S.flareT-=dt)<=0){spawnFlare(cam);S.flareT=rnd(7,18)}
 for(const f of S.flares){if(f.life<=0)continue;f.life-=dt;if(f.life<=0){f.sp.visible=false;continue}
  f.sp.position.y+=f.vy*dt;f.sp.position.x+=S.wind.x*0.3*dt;const age=1-f.life/f.max;
  const fl=0.82+0.18*Math.sin(S.time*23+f.ph)*Math.sin(S.time*7.1+f.ph*2);const fade=Math.min(1,age*12)*Math.min(1,f.life/2.5);
  const dx=f.sp.position.x-cam.position.x,dz=f.sp.position.z-cam.position.z,d=Math.sqrt(dx*dx+dz*dz);
  const sc=(38+d*0.09)*fl;f.sp.scale.set(sc,sc,1);f.m.opacity=fade*fl;glow+=fade*fl*Math.max(0,1-d/700)}
 return Math.min(1,glow)}

// ---------- audio (own nodes on SFX.ctx, low volume, all guarded) ----------
function startAudio(){if(!S||S.audio||!S.pr.snd)return;const ctx=window.SFX&&SFX.ctx;if(!ctx)return;S.audioTried=true;
 try{const sr=ctx.sampleRate,n=Math.floor(sr*2.5),buf=ctx.createBuffer(1,n,sr),d=buf.getChannelData(0);let b=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;b=b*0.6+w*0.4;d[i]=S.pr.snd==='rain'?w:b}
  for(let i=0;i<400;i++){const k=i/400;d[i]*=k;d[n-1-i]*=k}// soften the loop seam
  const out=ctx.createGain();out.gain.value=0;out.connect(SFX.ambOut||ctx.destination);const nodes=[];
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;nodes.push(src);
  const au={ctx,out,src,nodes,buf,band:null,howl:null,howlG:null,base:0};
  if(S.pr.snd==='monsoon'){const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=600;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=7500;
   src.connect(hp);hp.connect(lp);lp.connect(out);const lo=ctx.createBiquadFilter();lo.type='lowpass';lo.frequency.value=260;const lg=ctx.createGain();lg.gain.value=0.9;src.connect(lo);lo.connect(lg);lg.connect(out);au.base=0.1}
  else if(S.pr.snd==='cicada'){const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=4300;bp.Q.value=9;const am=ctx.createGain();am.gain.value=0.5;const lfo=ctx.createOscillator();lfo.frequency.value=7.5;const lg=ctx.createGain();lg.gain.value=0.5;lfo.connect(lg);lg.connect(am.gain);lfo.start();nodes.push(lfo);
   src.connect(bp);bp.connect(am);am.connect(out);au.base=0.018;au.band=null}
  else if(S.pr.snd==='rain'){const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=900;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=6500;
   src.connect(hp);hp.connect(lp);lp.connect(out);au.base=0.05}
  else{const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=420;bp.Q.value=0.7;src.connect(bp);bp.connect(out);au.band=bp;
   au.base=S.pr.snd==='storm'?0.11:0.035;
   if(S.pr.snd==='storm'){const h=ctx.createBiquadFilter();h.type='bandpass';h.frequency.value=700;h.Q.value=7;const hg=ctx.createGain();hg.gain.value=0.5;src.connect(h);h.connect(hg);hg.connect(out);au.howl=h;au.howlG=hg}}
  src.start();out.gain.setTargetAtTime(au.base,ctx.currentTime,1.2);S.audio=au}catch(e){S.audio=null}}
function thunder(dist){const au=S.audio;if(!au)return;try{const ctx=au.ctx,t0=ctx.currentTime+dist/340;const src=ctx.createBufferSource();src.buffer=au.buf;src.playbackRate.value=0.55;
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=dist<900?420:220;const g=ctx.createGain();const pk=0.22*Math.max(0.35,1-dist/2500);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(pk,t0+0.08);g.gain.setTargetAtTime(pk*0.6,t0+0.1,0.3);g.gain.setTargetAtTime(0,t0+0.9,1.1);
  src.connect(lp);lp.connect(g);g.connect(SFX.ambOut||ctx.destination);src.start(t0,Math.random()*1.2);src.stop(t0+5.5);src.onended=()=>{try{g.disconnect();lp.disconnect()}catch(e){}}}catch(e){}}

// ---------- per frame ----------
function update(dt,cam){if(!S||!cam)return;if(dt>0.1)dt=0.1;S.time+=dt;
 if(S.audio&&window.SFX&&SFX.ctx&&S.audio.ctx!==SFX.ctx)S.audio=null; // the sound was restarted
 if(!S.audio&&S.pr.snd&&window.SFX&&SFX.ctx)startAudio();
 // gusts: wind strength drifts toward a random target every few seconds
 if((S.gustT-=dt)<=0){S.gustTo=Math.random()<0.3?rnd(0.6,1):rnd(-0.2,0.35);S.gustT=rnd(2.5,7)}
 S.gust+=(S.gustTo-S.gust)*Math.min(1,dt*0.8);const gk=1+S.gust*(stormy(S.name)?0.9:0.6);
 S.wind.x=S.wind0.x*gk;S.wind.z=S.wind0.z*gk;
 // fog breathes with gusts in snow (white-out) and lightly in rain
 let far=S.far;if(stormy(S.name))far=S.far*(1-0.28*Math.max(0,S.gust));else if(S.name==='snow')far=S.far*(1-0.1*Math.max(0,S.gust));
 const fog=S.scene.fog;if(fog){fog.far=far;fog.near=Math.min(S.near,far*0.5)}api.visibility=far;
 // particles
 if(S.fx){const u=S.mat.uniforms,f=S.fxDef,b=u.uBox.value;u.uCam.value.set(cam.position.x,cam.position.y+f.yOff,cam.position.z);u.uTime.value=S.time;if(A.renderer&&A.renderer.domElement)u.uH.value=A.renderer.domElement.height*0.5;
  const vx=S.wind.x,vy=-f.fall,vz=S.wind.z;const o=S.off;o.x=(o.x+vx*dt)%b.x;o.y=(o.y+vy*dt)%b.y;o.z=(o.z+vz*dt)%b.z;u.uOff.value.copy(o);
  if(S.kind==='rain'||S.kind==='monsoon'){const l=Math.sqrt(vx*vx+vy*vy+vz*vz);u.uDir.value.set(vx/l,vy/l,vz/l)}}
 // lightning + thunder (rain only, some matches)
 let add=0;S.tmpC.copy(S.fogC);
 if((S.flashT-=dt)<=0){S.flash=1;S.flashN=Math.random()<0.5?2:1;S.flashT=S.pr.thunder?rnd(S.pr.thunder[0],S.pr.thunder[1]):rnd(22,55);thunder(rnd(S.pr.thunder?300:500,2600))}
 if(S.flash>0){S.flash-=dt*5;if(S.flash<=0&&S.flashN>1){S.flashN--;S.flash=0.7}const k=Math.max(0,S.flash);add=k*0.9;S.tmpC.lerp(S.flashC,k*0.35)}
 // flares light the sky a little
 if(S.mist)updMist(dt,cam);
 if(S.heat)updHeat(dt,cam);
 if(S.flares){const g=updFlares(dt,cam);add+=g*0.14;S.tmpC.lerp(S.flareTint,g*0.12)}
 if(S.hemi)S.hemi.intensity=S.hemiI+add;
 if(fog)fog.color.copy(S.tmpC);if(S.scene.background&&S.scene.background.isColor)S.scene.background.copy(S.tmpC);
 // sun direction: ui.js re-aims a shadow-casting sun every frame; call update after that line so this preset's sun wins
 if(S.sun&&S.sun.castShadow){const tp=S.sun.target.position,s=S.sunOff;S.sun.position.set(tp.x+s[0],tp.y+s[1],tp.z+s[2])}
 // audio follows gusts
 const au=S.audio;if(au){const t0=au.ctx.currentTime;try{au.out.gain.setTargetAtTime(au.base*(S.name==='rain'||S.name==='monsoon'?1+S.gust*0.25:S.pr.snd==='cicada'?1:0.7+Math.max(0,S.gust)*0.9),t0,0.4);
  if(au.band)au.band.frequency.setTargetAtTime(380+Math.max(0,S.gust)*520,t0,0.6);if(au.howl)au.howl.frequency.setTargetAtTime(620+Math.max(0,S.gust)*480+Math.sin(S.time*0.7)*60,t0,0.5)}catch(e){}}}

// test hook: put a dusk flare in front of the camera now
api.flareNow=cam=>{if(S&&S.flares&&cam){spawnFlare(cam,true);const f=S.flares.find(q=>q.life>0&&q.life===q.max);if(f)f.life=f.max-1}};
function show(v){if(!S)return;S.vis=!!v;if(S.fx)S.fx.visible=S.vis;if(S.heat)for(const q of S.heat)q.o.visible=S.vis;if(S.mist)for(const q of S.mist)q.o.visible=S.vis;if(S.flares)for(const f of S.flares)f.sp.visible=S.vis&&f.life>0}

function dispose(){if(!S)return;const s=S;S=null;
 if(s.fx){s.scene.remove(s.fx);s.fx.geometry.dispose();s.mat.dispose()}
 if(s.flares){for(const f of s.flares){s.scene.remove(f.sp);f.m.dispose()}if(s.flareTex)s.flareTex.dispose()}
 if(s.mist){for(const q of s.mist){s.scene.remove(q.o);q.m.dispose()}if(s.mistTex)s.mistTex.dispose()}
 if(s.heat){for(const q of s.heat){s.scene.remove(q.o);q.m.dispose()}if(s.heatTex)s.heatTex.dispose()}
 if(s.audio){const au=s.audio;try{const t0=au.ctx.currentTime;au.out.gain.cancelScheduledValues(t0);au.out.gain.setTargetAtTime(0,t0,0.15);au.src.stop(t0+0.8);for(const nd of au.nodes)if(nd!==au.src&&nd.stop)try{nd.stop(t0+0.8)}catch(e){}setTimeout(()=>{try{au.out.disconnect()}catch(e){}},1000)}catch(e){}}
 try{const gl=document.getElementById('gl');if(gl)gl.style.filter=''}catch(e){}}
})(window.AH);
