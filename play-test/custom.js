// Tank customization: historical camo schemes (vertex-colour repaint), markings, stowage/decorations, saved per vehicle.
// Cosmetic only: hit zones, dims and gameplay are untouched. API: AH.custom.apply/menu/get/set/schemes.
(function(){
const A=window.AH=window.AH||{};const T=window.THREE;
if(!T){A.custom={apply(){},menu(){},get(){return{}},set(){},schemes:{}};return}
const HEAD=!!window.__HEADLESS;
// ---------------- helpers ----------------
const C=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const MUD=C(0x3b3226),EARTH=C(0x6a5a40),DUST=C(0x8a7d62);
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v;
const sst=(e0,e1,x)=>{const t=cl((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)};
function mix3(a,b,t){return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
// value noise (seeded)
function hsh(x,y,z,s){let h=(x*374761393+y*668265263+z*1274126177+s*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
function vn(x,y,z,s){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let fx=x-ix,fy=y-iy,fz=z-iz;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
 const a=lerp(lerp(hsh(ix,iy,iz,s),hsh(ix+1,iy,iz,s),fx),lerp(hsh(ix,iy+1,iz,s),hsh(ix+1,iy+1,iz,s),fx),fy),b=lerp(lerp(hsh(ix,iy,iz+1,s),hsh(ix+1,iy,iz+1,s),fx),lerp(hsh(ix,iy+1,iz+1,s),hsh(ix+1,iy+1,iz+1,s),fx),fy);return lerp(a,b,fz)}
function fbm(x,y,z,s){return vn(x,y,z,s)*0.62+vn(x*2.1+5.3,y*2.1,z*2.1,s+7)*0.28+vn(x*4.3,y*4.3+1.7,z*4.3,s+13)*0.1}
function rng(s){s=(s>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
// ---------------- palettes (approximate period paints, original values) ----------------
const P={od:C(0x565c37),odDark:C(0x4a4f30),black:C(0x232320),white:C(0xd8d7cc),whiteW:C(0xc9c8bc),
 dg:C(0xb09a60),gr:C(0x4c5634),br:C(0x5f3d29),ger_gray:C(0x4d5052),
 scc15:C(0x4f5236),scc2:C(0x5a4b36),dak:C(0xc0a66b),dakG:C(0x7a7d63),stone:C(0xbfae80),silver:C(0x9c9d90),slate:C(0x55605f),
 bo4:C(0x4a5233),bo4d:C(0x3f4630),k6:C(0x5e4a33),
 odF:C(0x6c6f49),pink:C(0xbd9f80),dkol:C(0x454a34),blk:C(0x2a2b27),dak42:C(0xa38a58),dakGr:C(0x77725f),k7:C(0x9a8a5e),
 vnod:C(0x4a4e30),vnodF:C(0x676a48),usmc:C(0x3c4a34),usmcF:C(0x586350),lat:C(0x7f4a2e),latD:C(0x9a6a48),nva:C(0x56603c),nvaF:C(0x737a52),nvaD:C(0x414b2e),clay:C(0x7a6748),
 aus:C(0x4d5134),ausF:C(0x696b4b),iwoS:C(0xa08f68),iwoB:C(0x6a4130),jk:C(0x8a7c4e),jg:C(0x47542f),jb:C(0x5a3a26),jyl:C(0xb59a45)}; // Soviet 4BO protective green (1943 shade), a darker 4BO, 6K brown
// ---------------- schemes ----------------
// fn(p,n,ctx) -> rgb paint colour at tank-local point p (with normal n). ctx: {cov,wear,seed,rnd,face}
function tri(p,ctx,soft,sc){const s=ctx.seed,k=ctx.hd?0.66:sc||0.62,c=ctx.cov;
 const g=fbm(p[0]*k+11,p[1]*k*1.25,p[2]*k,s),b=fbm(p[0]*k-7,p[1]*k*1.25+3,p[2]*k+19,s+101);
 const tg=0.6-c*0.14,tb=0.6-c*0.14,w=ctx.hd?0.03:soft?0.04:0.006;
 return{g:sst(tg-w,tg+w,g),b:sst(tb-w,tb+w,b)}}
// two paints in soft or hard patches; mud or dust thrown up from the tracks over a base coat
const patch=(a,b,k,off,t0,w)=>(p,n,x)=>{const f=fbm(p[0]*k+off,p[1]*k*1.5,p[2]*k,x.seed+off),t=t0-x.cov*0.16;return mix3(a,b,sst(t-w,t+w,f))};
const mudOn=(base,m1,m2)=>(p,n,x)=>{const m=fbm(p[0]*0.6+3,p[1]*1.8,p[2]*0.6,x.seed),h=sst(1.9,0.3,p[1]);return mix3(base,m>0.6?m2:m1,cl((h*1.1+(m-0.4)*2.2*x.cov)*(0.55+x.cov*0.5),0,0.9))};
const hasty=(base)=>(p,n,x)=>{const f=fbm(p[0]*0.7+9,p[1]*0.9,p[2]*0.7,x.seed),up=n[1]>0.5,t=up?0.5-x.cov*0.3:0.66-x.cov*0.2;return mix3(base,up?P.white:P.whiteW,sst(t-0.03,t+0.03,f))};
const SCH={
 od:{name:'Olive Drab',sub:'Factory OD No.9',team:'US',sw:[P.od,P.od,P.odDark],flat:1,fn:(p,n,x)=>P.od},
 odmud:{name:'OD, mud wash',sub:'Field-applied mud and dust',team:'US',sw:[P.od,EARTH,DUST],fn:(p,n,x)=>{
  const m=fbm(p[0]*0.6+3,p[1]*1.8,p[2]*0.6,x.seed);const h=sst(1.9,0.3,p[1]);const t=cl(h*1.1+(m-0.4)*2.2*x.cov,0,1)*(0.55+x.cov*0.5);
  return mix3(P.od,m>0.6?DUST:EARTH,cl(t,0,0.9))}},
 us44:{name:'Normandy disruptive',sub:'1944 black over OD',team:'US',sw:[P.od,P.black,P.od],fn:(p,n,x)=>{
  const k=0.5,f=fbm(p[0]*k+2,p[1]*k*1.4,p[2]*k*0.8,x.seed);const t=0.62-x.cov*0.14;return mix3(P.od,P.black,sst(t-0.02,t+0.02,f))}},
 uswin:{name:'Winter whitewash',sub:'Lime wash, worn',team:'US',sw:[P.white,P.white,P.od],winter:1,fn:(p,n,x)=>wash(p,n,x,P.od)},
 ussnow:{name:'Hasty snow',sub:'Patchy white over OD',team:'US',sw:[P.od,P.white,P.od],winter:1,fn:(p,n,x)=>{
  const f=fbm(p[0]*0.7+9,p[1]*0.9,p[2]*0.7,x.seed),up=n[1];const t=up>0.5?0.5-x.cov*0.3:0.66-x.cov*0.2;
  return mix3(P.od,up>0.5?P.white:P.whiteW,sst(t-0.03,t+0.03,f))}},
 odfade:{name:'OD, sun-faded',sub:'Weathered olive drab',team:'US',sw:[P.odF,P.odF,P.od],flat:1,fn:()=>P.odF},
 oddark:{name:'OD, fresh and dark',sub:'New paint, slightly darker batch',team:'US',sw:[P.odDark,P.odDark,P.od],flat:1,fn:()=>P.odDark},
 usiwo:{name:'Marines, Iwo Jima',sub:'Sand and red-brown over OD',team:'US',sw:[P.od,P.iwoS,P.iwoB],fn:(p,n,x)=>{const t=tri(p,x,0,0.55);return mix3(mix3(P.od,P.iwoS,t.b),P.iwoB,t.g)}},
 // ---- Vietnam: US Army and Marines ----
 vnod:{name:'Olive drab',sub:'US Army, Vietnam',team:'VUS',sw:[P.vnod,P.vnod,P.vnod],flat:1,fn:()=>P.vnod},
 vnfade:{name:'Olive drab, sun-bleached',sub:'A year in the sun',team:'VUS',sw:[P.vnodF,P.vnodF,P.vnod],flat:1,fn:()=>P.vnodF},
 vnred:{name:'Olive drab, red earth',sub:'Highlands mud and dust',team:'VUS',sw:[P.vnod,P.lat,P.latD],fn:mudOn(P.vnod,P.lat,P.latD)},
 usmc:{name:'Marine green',sub:'US Marine Corps, Vietnam',team:'VUS',sw:[P.usmc,P.usmc,P.usmc],flat:1,fn:()=>P.usmc},
 usmcfade:{name:'Marine green, faded',sub:'Bleached and dusty',team:'VUS',sw:[P.usmcF,P.usmcF,P.usmc],flat:1,fn:()=>P.usmcF},
 // ---- Vietnam: North Vietnam, Australia ----
 nva:{name:'Protective green',sub:'As delivered from the Soviet Union',team:'NVA',sw:[P.nva,P.nva,P.nva],flat:1,fn:()=>P.nva},
 nvafade:{name:'Protective green, faded',sub:'Sun-bleached',team:'NVA',sw:[P.nvaF,P.nvaF,P.nva],flat:1,fn:()=>P.nvaF},
 nvadark:{name:'Dark green',sub:'Local repaint',team:'NVA',sw:[P.nvaD,P.nvaD,P.nva],flat:1,fn:()=>P.nvaD},
 nvamud:{name:'Green, smeared with clay',sub:'Field camouflage with mud',team:'NVA',sw:[P.nva,P.clay,P.nva],fn:patch(P.nva,P.clay,0.6,17,0.62,0.06)},
 ausod:{name:'Olive drab',sub:'Australian Army',team:'AUS',sw:[P.aus,P.aus,P.aus],flat:1,fn:()=>P.aus},
 ausfade:{name:'Olive drab, sun-faded',sub:'Weathered',team:'AUS',sw:[P.ausF,P.ausF,P.aus],flat:1,fn:()=>P.ausF},
 ausred:{name:'Olive drab, red mud',sub:'Phuoc Tuy mud and dust',team:'AUS',sw:[P.aus,P.lat,P.latD],fn:mudOn(P.aus,P.lat,P.latD)},
 // ---- Japan (Iwo Jima) ----
 jpn3:{name:'Three-tone',sub:'Khaki, green, brown',team:'JPN',sw:[P.jk,P.jg,P.jb],fn:(p,n,x)=>{const t=tri(p,x,0,0.6);return mix3(mix3(P.jk,P.jb,t.b),P.jg,t.g)}},

  jpn2:{name:'Khaki and green',sub:'Two-tone',team:'JPN',sw:[P.jk,P.jg,P.jk],fn:patch(P.jk,P.jg,0.55,23,0.56,0.02)},
 dg:{name:'Dunkelgelb',sub:'Factory dark yellow',team:'GER',sw:[P.dg,P.dg,P.dg],flat:1,fn:(p,n,x)=>P.dg},
 tri_soft:{name:'Three-tone, sprayed',sub:'Dunkelgelb, olivgrün, rotbraun',team:'GER',sw:[P.dg,P.gr,P.br],fn:(p,n,x)=>{
  const t=tri(p,x,1);return mix3(mix3(P.dg,P.br,t.b),P.gr,t.g)}},
 tri_hard:{name:'Ambush, hard-edged',sub:'Three-tone with light dots',team:'GER',sw:[P.gr,P.br,P.dg],fn:(p,n,x)=>{
  const t=tri(p,x,0,0.7);const c=mix3(mix3(P.dg,P.br,t.b),P.gr,t.g);return (t.g>0.5||t.b>0.5)&&x.dot<0.16?mix3(c,P.dg,0.85):c}},
 disc:{name:'Disc pattern',sub:'Green and brown spots',team:'GER',sw:[P.dg,P.gr,P.br],fn:(p,n,x)=>{
  const cs=0.95-x.cov*0.25;let best=9,col=0;const gx=Math.floor(p[0]/cs),gy=Math.floor(p[1]/cs),gz=Math.floor(p[2]/cs);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const X=gx+a,Y=gy+b,Z=gz+c;const qx=(X+hsh(X,Y,Z,x.seed))*cs,qy=(Y+hsh(X,Y,Z,x.seed+1))*cs,qz=(Z+hsh(X,Y,Z,x.seed+2))*cs;
   const d=Math.hypot(p[0]-qx,p[1]-qy,p[2]-qz);if(d<best){best=d;col=hsh(X,Y,Z,x.seed+3)}}
  const r=cs*0.44;return mix3(P.dg,col<0.5?P.gr:P.br,sst(r+0.03,r-0.03,best))}},
 dggr:{name:'Dunkelgelb, green',sub:'Sprayed olivgrün',team:'GER',sw:[P.dg,P.gr,P.dg],fn:patch(P.dg,P.gr,0.62,31,0.6,0.05)},
 dgbr:{name:'Dunkelgelb, brown',sub:'Sprayed rotbraun',team:'GER',sw:[P.dg,P.br,P.dg],fn:patch(P.dg,P.br,0.62,37,0.6,0.05)},
 ger45:{name:'Green base, 1945',sub:'Dark green, yellow and brown bands',team:'GER',sw:[P.gr,P.dg,P.br],fn:(p,n,x)=>{const t=tri(p,x,0,0.55);return mix3(mix3(P.gr,P.dg,t.b),P.br,t.g)}}, // ordered 20 December 1944
 gergrey:{name:'Panzer grey',sub:'Dark grey, until early 1943',team:'GER',sw:[P.ger_gray,P.ger_gray,P.ger_gray],flat:1,fn:()=>P.ger_gray},
 gerwing:{name:'Whitewash over grey',sub:'Winter 1942-43, worn',team:'GER',sw:[P.white,P.white,P.ger_gray],winter:1,fn:(p,n,x)=>wash(p,n,x,P.ger_gray)},
 gerpatch:{name:'Hasty snow over grey',sub:'Patchy white, winter 1942-43',team:'GER',sw:[P.ger_gray,P.white,P.ger_gray],winter:1,fn:hasty(P.ger_gray)},
 gerwin:{name:'Winter whitewash',sub:'Over dunkelgelb, worn',team:'GER',sw:[P.white,P.white,P.dg],winter:1,fn:(p,n,x)=>wash(p,n,x,P.dg)},
 gerwin3:{name:'Whitewash over camo',sub:'Worn white over three-tone',team:'GER',sw:[P.white,P.gr,P.br],winter:1,fn:(p,n,x)=>{
  const t=tri(p,x,1);return wash(p,n,x,mix3(mix3(P.dg,P.br,t.b),P.gr,t.g))}},
 // ---- desert (maps with biome:'desert'): Afrika Korps sand, British light stone / Caunter ----
 dak:{name:'Afrika sand',sub:'Sand-yellow (Gelbbraun)',team:'GER',sw:[P.dak,P.dak,P.dak],flat:1,desert:1,fn:(p,n,x)=>P.dak},
 dak2:{name:'Afrika sand, mottled',sub:'Sand with grey-green spots',team:'GER',sw:[P.dak,P.dakG,P.dak],desert:1,fn:(p,n,x)=>{
  const f=fbm(p[0]*0.9+3,p[1]*1.1,p[2]*0.9,x.seed+3),t=0.66-x.cov*0.16;return mix3(P.dak,P.dakG,sst(t-0.03,t+0.03,f))}},
 dakgrey:{name:'Sand over grey',sub:'1941, sand wash on panzer grey',team:'GER',sw:[P.ger_gray,P.dak,P.dak],desert:1,fn:patch(P.ger_gray,P.dak,0.7,43,0.42,0.08)},
 dak42:{name:'Afrika brown',sub:'1942 brown (RAL 8020)',team:'GER',sw:[P.dak42,P.dak42,P.dak42],flat:1,desert:1,fn:()=>P.dak42},
 dak42b:{name:'Afrika brown and grey',sub:'1942 brown with grey (RAL 7027)',team:'GER',sw:[P.dak42,P.dakGr,P.dak42],desert:1,fn:patch(P.dak42,P.dakGr,0.6,47,0.6,0.05)},
 // ---- British ----
 scc2:{name:'SCC 2 brown',sub:'British 1941 to 1944, older paint',team:'UK',sw:[P.scc2,P.scc2,P.scc2],flat:1,fn:()=>P.scc2},
 scc2b:{name:'SCC 2 brown, black',sub:'With black disruptive',team:'UK',sw:[P.scc2,P.blk,P.scc2],fn:patch(P.scc2,P.blk,0.5,53,0.62,0.015)},
 ukmud:{name:'SCC 15, mud wash',sub:'Field-applied mud and dust',team:'UK',sw:[P.scc15,EARTH,DUST],fn:mudOn(P.scc15,EARTH,DUST)},
 ukslate:{name:'Light stone and slate',sub:'Two-colour, 1941',team:'UK',sw:[P.stone,P.slate,P.stone],desert:1,fn:patch(P.stone,P.slate,0.45,59,0.6,0.012)},
 ukpink:{name:'Desert pink',sub:'Late 1942',team:'UK',sw:[P.pink,P.pink,P.pink],flat:1,desert:1,fn:()=>P.pink},
 ukpinkg:{name:'Desert pink, dark olive',sub:'Disruptive, October 1942',team:'UK',sw:[P.pink,P.dkol,P.pink],desert:1,fn:patch(P.pink,P.dkol,0.42,61,0.6,0.012)},
 ukgreen:{name:'Light stone, dark green',sub:'Disruptive, 1942',team:'UK',sw:[P.stone,P.dkol,P.stone],desert:1,fn:patch(P.stone,P.dkol,0.42,67,0.6,0.012)},
 scc15:{name:'SCC 15 olive drab',sub:'British 1944 standard',team:'UK',sw:[P.scc15,P.scc15,P.scc15],flat:1,fn:(p,n,x)=>P.scc15},
 scc15b:{name:'SCC 15, brown disruptive',sub:'SCC 15 with SCC 1A brown',team:'UK',sw:[P.scc15,P.scc2,P.scc15],fn:(p,n,x)=>{
  const f=fbm(p[0]*0.55+1,p[1]*1.2,p[2]*0.55,x.seed+21),t=0.64-x.cov*0.14;return mix3(P.scc15,P.scc2,sst(t-0.015,t+0.015,f))}},
 ukstone:{name:'Light stone',sub:'Desert, 1942',team:'UK',sw:[P.stone,P.stone,P.stone],flat:1,desert:1,fn:(p,n,x)=>P.stone},
 caunter:{name:'Caunter',sub:'Stone, silver-grey, slate bands',team:'UK',sw:[P.stone,P.silver,P.slate],desert:1,fn:(p,n,x)=>{
  // straight bands slanting across hull and turret (the scheme was painted the same way on every tank)
  const u=p[2]*0.86-p[1]*0.5+(x.seed%7)*0.37,w=2.6+(1-x.cov)*0.8,f=u/w-Math.floor(u/w),e=0.012;
  return f<0.42?P.stone:mix3(P.silver,P.slate,sst(0.68-e,0.68+e,f))}},
 ukwin:{name:'Winter whitewash',sub:'Over SCC 15, worn',team:'UK',sw:[P.white,P.white,P.scc15],winter:1,fn:(p,n,x)=>wash(p,n,x,P.scc15)},
 sov4bo:{name:'4BO green',sub:'Soviet factory protective green',team:'SOV',sw:[P.bo4,P.bo4,P.bo4d],flat:1,fn:(p,n,x)=>P.bo4},
 sov43:{name:'4BO with 6K brown',sub:'Summer 1943 disruptive',team:'SOV',sw:[P.bo4,P.k6,P.bo4],fn:(p,n,x)=>{
  const f=fbm(p[0]*0.6+5,p[1]*1.1,p[2]*0.6,x.seed+41),t=0.63-x.cov*0.14;return mix3(P.bo4,P.k6,sst(t-0.02,t+0.02,f))}},
 sov43s:{name:'4BO with brown and sand',sub:'Three-colour, 1943',team:'SOV',sw:[P.bo4,P.k6,P.k7],fn:(p,n,x)=>{const t=tri(p,x,0,0.5);return mix3(mix3(P.bo4,P.k7,t.b),P.k6,t.g)}},
 sovmud:{name:'4BO, mud wash',sub:'Field-applied mud and dust',team:'SOV',sw:[P.bo4,EARTH,DUST],fn:mudOn(P.bo4,EARTH,DUST)},
 sovpatch:{name:'Hasty snow',sub:'Patchy white over 4BO',team:'SOV',sw:[P.bo4,P.white,P.bo4],winter:1,fn:hasty(P.bo4)},
 sovwin:{name:'Winter whitewash',sub:'Lime wash over 4BO, worn',team:'SOV',sw:[P.white,P.white,P.bo4],winter:1,fn:(p,n,x)=>wash(p,n,x,P.bo4)},
};
// worn whitewash: brushed lime with streaks; base shows through at worn spots, edges and low on the hull
function wash(p,n,x,base){const s=x.seed;const st=fbm(p[0]*1.6+4,p[1]*0.35,p[2]*1.6,s+31),pt=fbm(p[0]*0.55,p[1]*0.7+2,p[2]*0.55,s+57);
 const lowWear=sst(1.2,0.25,p[1])*0.3+(n[1]>0.7?-0.05:0.04);const worn=pt*0.75+st*0.45+lowWear-0.2;const t=0.40+x.cov*0.2-x.wear*0.12;
 const w=mix3(P.white,P.whiteW,st);return mix3(base,w,sst(t+0.05,t-0.05,worn))}
A.custom={schemes:SCH};
// ---------------- storage ----------------
const KEY='ahcustom';let store=null;
function ls(){try{return window.localStorage||null}catch(e){return null}}
function load(){if(store)return store;store={};const l=ls();if(l){try{store=JSON.parse(l.getItem(KEY)||'{}')||{}}catch(e){store={}}}return store}
function persist(){const l=ls();if(!l)return;try{l.setItem(KEY,JSON.stringify(store))}catch(e){}}
const DECOS=[['net','Camo netting'],['foliage','Foliage branches'],['sandbags','Sandbags on glacis'],['logs','Logs on the sides'],['links','Spare track links'],['cans','Jerry cans'],['stow','Crates and bedrolls'],['tarp','Tarp on rear deck']];
const VEHS=()=>window.VEH||{};
function team(k){const v=VEHS()[k]||{},n=v.nat;return n==='JPN'||n==='UK'||n==='SOV'||n==='AUS'?n:v.era==='vn'?(v.team==='GER'?'NVA':'VUS'):v.team==='GER'?'GER':'US'} // paint side: US, UK, SOV, GER, JPN; Vietnam: VUS (United States), AUS, NVA
A.custom.side=team;
const SIDENAME={US:'US',UK:'UK',SOV:'SOV',GER:'GER',JPN:'JPN',VUS:'US Vietnam',AUS:'Australia',NVA:'NVA'};
// desert maps (biome:'desert'): world.js sets AH.desert; the map's biome is the fallback
function winter(){const M=window.MAPS,k=A.mapKey;return !!(A.winter||(A.M&&A.M.winter)||(M&&k&&M[k]&&M[k].winter))} // winter maps (Kharkov): Soviet tanks default to whitewash
function desert(){return !!(A.desert||(A.M&&A.M.biome==='desert'))}
const CAUNTER={honey:1,tetrarch:1,crusader:1}; // early desert tanks default to Caunter, the rest to light stone
function autoScheme(k){const t=team(k),d=desert();if(A.camoDefault){const s=A.camoDefault(k,t);if(SCH[s]&&SCH[s].team===t)return s} // camos.js: the map's own paint
 return t==='GER'?(d?'dak':'dg'):t==='UK'?(d?(CAUNTER[k]?'caunter':'ukstone'):'scc15'):t==='SOV'?(winter()?'sovwin':'sov4bo'):(d?'odmud':'od')}
// auto:1 = the player never picked a scheme, so it follows the map (desert or not); cs: the Firefly's countershaded barrel
function defaults(k){const t=team(k),g=t==='GER';const v=VEHS()[k]||{};return{scheme:autoScheme(k),auto:1,cs:v.cshade?1:0,cov:0.5,wear:0.3,seed:1,mark:g?'cross':t==='US'||t==='VUS'?'star':'none',num:'',numCol:g?'white':'white',deco:{}}}
function sanitize(k,s){if(s&&s.fit&&A.camoFit)s=Object.assign(A.camoFit(k,s.fit=Math.max(1,Math.min(60,s.fit|0))),{fit:s.fit,cs:s.cs});const d=defaults(k),o=Object.assign({},d,s||{});if(s&&!('auto' in s))o.auto=0; // saved before auto existed: the player's own pick
 if(!SCH[o.scheme]){o.scheme=d.scheme;o.auto=1}
 o.auto=o.auto?1:0;if(o.auto)o.scheme=d.scheme;o.cs=(VEHS()[k]||{}).cshade?(o.cs===0?0:1):0;
 o.cov=cl(+o.cov||0,0,1);o.wear=cl(+o.wear||0,0,1);o.seed=Math.max(1,Math.min(9999,o.seed|0||1));
 if(['none','star','starb','circle','cross','both','flash'].indexOf(o.mark)<0||o.mark==='cross'&&d.mark!=='cross')o.mark=d.mark;o.sign=['tri','sq','cir'].indexOf(o.sign)<0?'':o.sign;o.signCol=['red','yellow','blue','white'].indexOf(o.signCol)<0?'white':o.signCol;o.num=String(o.num||'').replace(/[^0-9]/g,'').slice(0,3);
 if(['white','black','red','yellow'].indexOf(o.numCol)<0)o.numCol='white';const dc={};for(const [id] of DECOS)if(o.deco&&o.deco[id])dc[id]=1;o.deco=dc;return o}
A.custom.get=k=>sanitize(k,load()[k]||(A.camoFit?{fit:1}:null)); // never picked: what tanks wore in this battle
A.custom.look=sanitize;
A.custom.set=(k,s)=>{load()[k]=sanitize(k,s);persist();return load()[k]};
A.custom.decos=DECOS;
// ---------------- colour classification ----------------
const MARKC=[C(0xe8e4d4),C(0x1a1a18),C(0xe6e2d6)];
function fit(x,c){ // x ≈ a*c + b*MUD ; returns [k,f,res]
 const cc=c[0]*c[0]+c[1]*c[1]+c[2]*c[2],cm=c[0]*MUD[0]+c[1]*MUD[1]+c[2]*MUD[2],mm=MUD[0]*MUD[0]+MUD[1]*MUD[1]+MUD[2]*MUD[2],cx=c[0]*x[0]+c[1]*x[1]+c[2]*x[2],mx=MUD[0]*x[0]+MUD[1]*x[1]+MUD[2]*x[2];
 const det=cc*mm-cm*cm;let a=(cx*mm-mx*cm)/det,b=(mx*cc-cx*cm)/det;b=cl(b,0,0.7);a=(cx-b*cm)/cc;
 const r0=a*c[0]+b*MUD[0]-x[0],r1=a*c[1]+b*MUD[1]-x[1],r2=a*c[2]+b*MUD[2]-x[2];return[a/(1-b),b,Math.sqrt((r0*r0+r1*r1+r2*r2)/3)]}
// cls: 0 keep, 1 paint, 2 marking (painted over, replaced by decals)
const KEEPC=[0x2c2b27,0x1f1e1b,0x34322d,0x23211d,0x17181a,0x8c8a7e,0x4e4434,0x1e1d1a].map(C);
function classify(col,i,base,extra){const x=[col[i],col[i+1],col[i+2]];let r=fit(x,base);
 let kr=9,mr=9,mb=0;for(const e of KEEPC){const q=fit(x,e);if(q[2]<r[2]+0.002&&q[0]>0.8&&q[0]<1.2)kr=Math.min(kr,q[2]+Math.abs(q[0]-1)*0.05+q[1]*0.05)}
 for(const m of MARKC){const q=fit(x,m);if(q[2]<0.003&&q[0]>0.95&&q[0]<1.05&&q[1]<0.08){const w=q[2]+Math.abs(q[0]-1)*0.05+q[1]*0.05;if(w<mr){mr=w;mb=q[1]}}}
 if(mr<=kr&&mr<9)return[2,1,mb];if(kr<9)return[0,1,0];
 if(r[2]<0.012&&r[0]>0.56&&r[0]<1.08)return[1,r[0],r[1]];
 for(const e of extra){const q=fit(x,e);if(q[2]<0.01&&q[0]>0.85&&q[0]<1.1)return[1,0.92,q[1]]}
 return[0,1,0]}
const PATCH=[C(0x56603a),C(0x6e4d33)];
// ---------------- geometry prep (cached per mesh geometry) ----------------
const MAXE=0.5,MINH=0.2,MAXD=6;
const PREPC={};
function prep(mesh,base,dv,ck){const ud=mesh.userData,K=dv?'czPrepS':'czPrepF';const g0=ud.czG0||(ud.czG0=mesh.geometry);if(ud[K])return ud[K];
 const cKey=ck&&ck+'|'+dv+'|'+g0.attributes.position.count;if(cKey&&PREPC[cKey])return ud[K]=PREPC[cKey];
 const P0=g0.attributes.position.array,C0=g0.attributes.color.array,nt=P0.length/9;const N0=g0.attributes.normal&&g0.attributes.normal.array;const pos=[],col=[],nor=[],kind=[];
 const tk=new Uint8Array(nt),mk=[];
 for(let t=0;t<nt;t++){const i=t*9;const k=[0,3,6].map(o=>classify(C0,i+o,base,PATCH)[0]);tk[t]=k[0]===1&&k[1]===1&&k[2]===1?1:k[0]===2&&k[1]===2&&k[2]===2?2:0;
  if(tk[t]===2)mk.push({t,v:[0,3,6].map(o=>[P0[i+o],P0[i+o+1],P0[i+o+2]])})}
 const cs=clusters(mk.map(m=>m.v)).filter(k=>k.size>0.3&&k.size<0.75);
 // marking triangles that belong to an accepted cluster are painted over; the rest stay as they were
 const okT=new Set();for(const m of mk){const c=[(m.v[0][0]+m.v[1][0]+m.v[2][0])/3,(m.v[0][1]+m.v[1][1]+m.v[2][1])/3,(m.v[0][2]+m.v[1][2]+m.v[2][2])/3];if(cs.some(k=>dist(k.c0,c)<0.62))okT.add(m.t)}
 const pushV=(p,c,kd)=>{pos.push(p[0],p[1],p[2]);col.push(c[0],c[1],c[2]);nor.push(c[3],c[4],c[5]);kind.push(kd)};
 function sub(a,b,c,ca,cb,cc,d){const ab=dist(a,b),bc=dist(b,c),ca2=dist(c,a);const m=Math.max(ab,bc,ca2);
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const ar=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
  if(m<=MAXE||ar/m<MINH||d>=MAXD){pushV(a,ca,1);pushV(b,cb,1);pushV(c,cc,1);return}
  if(m===ab){const p=mid(a,b),q=mid(ca,cb);sub(a,p,c,ca,q,cc,d+1);sub(p,b,c,q,cb,cc,d+1)}
  else if(m===bc){const p=mid(b,c),q=mid(cb,cc);sub(a,b,p,ca,cb,q,d+1);sub(a,p,c,ca,q,cc,d+1)}
  else{const p=mid(c,a),q=mid(cc,ca);sub(a,b,p,ca,cb,q,d+1);sub(p,b,c,q,cb,cc,d+1)}}
 for(let t=0;t<nt;t++){const i=t*9;const v=[0,3,6].map(o=>[P0[i+o],P0[i+o+1],P0[i+o+2]]),c=[0,3,6].map(o=>[C0[i+o],C0[i+o+1],C0[i+o+2]].concat(N0?[N0[i+o],N0[i+o+1],N0[i+o+2]]:[0,1,0]));
  if(tk[t]===1&&dv)sub(v[0],v[1],v[2],c[0],c[1],c[2],0);else{const kd=tk[t]===1?1:tk[t]===2&&okT.has(t)?2:0;for(let j=0;j<3;j++)pushV(v[j],c[j],kd)}}
 const n=pos.length/3,cls=new Uint8Array(n),kk=new Float32Array(n),ff=new Float32Array(n);
 for(let i=0;i<n;i++){if(!kind[i])continue;if(kind[i]===2){cls[i]=1;kk[i]=0.97;ff[i]=0;continue}const r=classify(col,i*3,base,PATCH);if(r[0]===1){cls[i]=1;kk[i]=r[1];ff[i]=r[2]}}
 const nrm=new Float32Array(n*3);for(let i=0;i<n;i+=3){const a=i*3;const ux=pos[a+3]-pos[a],uy=pos[a+4]-pos[a+1],uz=pos[a+5]-pos[a+2],vx=pos[a+6]-pos[a],vy=pos[a+7]-pos[a+1],vz=pos[a+8]-pos[a+2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;for(let j=0;j<3;j++){nrm[a+j*3]=nx;nrm[a+j*3+1]=ny;nrm[a+j*3+2]=nz}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(col),3));if(N0)g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));else g.computeVertexNormals();
 const r={g0,g,orig:new Float32Array(col),cls,kk,ff,nrm,marks:cs};if(cKey)PREPC[cKey]=r;return ud[K]=r}
function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])}
function mid(a,b){return a.map((q,i)=>(q+b[i])/2)}
// group marking triangles into clusters: centre + outward normal + size
function clusters(tris){const cs=[];for(const t of tris){const c=[(t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3,(t[0][2]+t[1][2]+t[2][2])/3];
  let k=cs.find(q=>dist(q.c0,c)<0.62);if(!k){k={c0:c,min:[9,9,9],max:[-9,-9,-9],best:0,n:null};cs.push(k)}
  for(const v of t)for(let j=0;j<3;j++){k.min[j]=Math.min(k.min[j],v[j]);k.max[j]=Math.max(k.max[j],v[j])}
  const u=[t[1][0]-t[0][0],t[1][1]-t[0][1],t[1][2]-t[0][2]],w=[t[2][0]-t[0][0],t[2][1]-t[0][1],t[2][2]-t[0][2]];const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const ar=Math.hypot(n[0],n[1],n[2]);
  if(ar>k.best*1.01){k.best=ar;k.n=n.map(q=>q/ar)}}
 for(const k of cs){k.c=[(k.min[0]+k.max[0])/2,(k.min[1]+k.max[1])/2,(k.min[2]+k.max[2])/2];const out=[k.c[0],k.c[1]-0.9,k.c[2]];const d=k.n[0]*out[0]+k.n[1]*out[1]+k.n[2]*out[2];if(d<0)k.n=k.n.map(q=>-q);
  k.size=Math.max(k.max[0]-k.min[0],k.max[1]-k.min[1],k.max[2]-k.min[2]);
  if(Math.abs(k.n[0])>0.7&&Math.abs(k.n[0])<0.995);else if(Math.abs(k.n[0])>0.7)k.c[0]=(k.n[0]>0?k.max[0]:k.min[0]);else if(Math.abs(k.n[1])>0.7)k.c[1]=k.max[1];else k.c[2]=(k.n[2]>0?k.max[2]:k.min[2])}
 return cs}
// ---------------- paint ----------------
const PAINTC={},PAINTK=[];
function painted(pp,sch,s,off,vkey,part){const h=vkey+'|'+part+'|'+pp.cls.length+'|'+[s.scheme,s.cov,s.wear,s.seed,s.cs].join(',');let g=PAINTC[h];if(g)return g;
 g=new T.BufferGeometry();g.setAttribute('position',pp.g.attributes.position);g.setAttribute('normal',pp.g.attributes.normal);g.setAttribute('color',new T.BufferAttribute(new Float32Array(pp.orig.length),3));
 paint(pp,g,sch,s,off,vkey);PAINTC[h]=g;PAINTK.push(h);if(PAINTK.length>150){const o=PAINTK.shift();delete PAINTC[o]}return g}
const CSPALE=C(0xd0cdbd).map(q=>q*1.3); // the pale underside of the Firefly's 17-pounder (models.js bakes it; kept through every scheme)
function csMask(pp){if(pp.csm)return pp.csm;const n=pp.cls.length,m=new Uint8Array(n),o=pp.orig;for(let i=0;i<n;i++){const a=i*3;
  if(!pp.cls[i]){if(Math.abs(o[a]-CSPALE[0])<0.02&&Math.abs(o[a+1]-CSPALE[1])<0.02&&Math.abs(o[a+2]-CSPALE[2])<0.02)m[i]=1}else if(pp.kk[i]<0.52)m[i]=2}return pp.csm=m}
function paint(pp,g,sch,s,off,vkey){const ca=g.attributes.color.array,pa=g.attributes.position.array,n=pp.cls.length;
 const csOff=(VEHS()[vkey]||{}).cshade&&s.cs===0,csm=csOff?csMask(pp):null;
 const x={cov:s.cov,wear:s.wear,seed:s.seed*7919+(vkey.length*13),rnd:null};const p=[0,0,0],nn=[0,0,0];
 for(let i=0;i<n;i+=3){const fr=rng(hsh(Math.round(pa[i*3]*97),Math.round(pa[i*3+1]*97),Math.round(pa[i*3+2]*97),s.seed)*4294967296+i);x.rnd=fr;
  x.dot=fr();let fc=null;if(sch.hard){p[0]=(pa[i*3]+pa[i*3+3]+pa[i*3+6])/3+off[0];p[1]=(pa[i*3+1]+pa[i*3+4]+pa[i*3+7])/3+off[1];p[2]=(pa[i*3+2]+pa[i*3+5]+pa[i*3+8])/3+off[2];nn[0]=pp.nrm[i*3];nn[1]=pp.nrm[i*3+1];nn[2]=pp.nrm[i*3+2];fc=sch.fn(p,nn,x)}
  const jit=1+(fr()-0.5)*0.05+(sch.flat?0:0);
  for(let j=i;j<i+3;j++){const a=j*3;const cm=csm?csm[j]:0;if(!pp.cls[j]&&cm!==1){ca[a]=pp.orig[a];ca[a+1]=pp.orig[a+1];ca[a+2]=pp.orig[a+2];continue}
   p[0]=pa[a]+off[0];p[1]=pa[a+1]+off[1];p[2]=pa[a+2]+off[2];nn[0]=pp.nrm[a];nn[1]=pp.nrm[a+1];nn[2]=pp.nrm[a+2];
   const c=fc||sch.fn(p,nn,x);let k=(cm?0.85:pp.kk[j])*jit,f=cm===1?0:pp.ff[j];
   // wear: mud low on the hull, dust on top, darker scuffs
   const w=s.wear,mn=vn(p[0]*1.3,p[1]*2.2,p[2]*1.3,x.seed+5);f=cl(f+w*sst(1.25,0.35,p[1])*(0.25+0.6*mn),0,0.85);
   let r=c[0]*k,gg=c[1]*k,b=c[2]*k;const dst=w*0.25*(nn[1]>0.6?1:0.35)*vn(p[0]*0.9+4,p[1],p[2]*0.9,x.seed+9);
   r=lerp(r,DUST[0],dst);gg=lerp(gg,DUST[1],dst);b=lerp(b,DUST[2],dst);
   ca[a]=lerp(r,MUD[0],f);ca[a+1]=lerp(gg,MUD[1],f);ca[a+2]=lerp(b,MUD[2],f)}}
 g.attributes.color.needsUpdate=true}
// ---------------- deco geometry builder ----------------
function DB(){this.p=[];this.c=[]}
DB.prototype.tri=function(a,b,c,col){this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);for(let i=0;i<3;i++)this.c.push(col[0],col[1],col[2])};
DB.prototype.quad=function(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)};
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3();
const BOXG=new T.BoxGeometry(1,1,1).toNonIndexed(),CYLC={};
DB.prototype.geo=function(geo,col,pos,rot,scl,quat,vary){_e.set(rot?rot[0]:0,rot?rot[1]:0,rot?rot[2]:0);if(quat)_q.copy(quat);else _q.setFromEuler(_e);_v.set(pos[0],pos[1],pos[2]);_s.set(scl[0],scl[1],scl[2]);_m.compose(_v,_q,_s);
 const a=geo.attributes.position;for(let i=0;i<a.count;i++){_v.fromBufferAttribute(a,i).applyMatrix4(_m);this.p.push(_v.x,_v.y,_v.z);const k=vary?1+((i/3|0)%3-1)*vary:1;this.c.push(col[0]*k,col[1]*k,col[2]*k)}};
DB.prototype.box=function(w,h,d,col,pos,rot,quat){this.geo(BOXG,col,pos,rot,[w,h,d],quat,0.06)};
DB.prototype.cyl=function(r,len,n,col,pos,rot,quat){const g=CYLC[n]||(CYLC[n]=new T.CylinderGeometry(1,1,1,n,1).toNonIndexed());this.geo(g,col,pos,rot,[r,len,r],quat,0.05)};
DB.prototype.count=function(){return this.p.length/9};
DB.prototype.mesh=function(){if(!this.p.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g};
// ray helper in a mesh's local space
const RC=new T.Raycaster();
function ray(geos,o,d){let best=null;for(const g of geos){if(!g)continue;const m=g.__czm||(g.__czm=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide})));m.updateMatrixWorld();RC.set(new T.Vector3(o[0],o[1],o[2]),new T.Vector3(d[0],d[1],d[2]).normalize());RC.far=50;
  const h=RC.intersectObject(m,false)[0];if(h&&(!best||h.distance<best.distance))best=h}
 if(!best)return null;const n=best.face.normal.clone();if(n.dot(new T.Vector3(d[0],d[1],d[2]))>0)n.negate();return{p:[best.point.x,best.point.y,best.point.z],n:[n.x,n.y,n.z]}}
function basis(n){const N=new T.Vector3(n[0],n[1],n[2]).normalize();let U;if(Math.abs(N.y)>0.9)U=new T.Vector3(-Math.sign(N.y),0,0).multiplyScalar(1);else U=new T.Vector3(0,1,0).cross(N).normalize();const V=N.clone().cross(U).normalize();return[U,V,N]}
function onPlane(b,c,off,u,v){return[c[0]+b[0].x*u+b[1].x*v+b[2].x*off,c[1]+b[0].y*u+b[1].y*v+b[2].y*off,c[2]+b[0].z*u+b[1].z*v+b[2].z*off]}
function qFromN(n){return new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(n[0],n[1],n[2]).normalize())}
// ---------------- markings ----------------
const STARW=C(0xe4e0d0),CRB=C(0x18181a),CRW=C(0xe2ded2),NUMC={white:C(0xe4e0d4),black:C(0x1a1a1a),red:C(0x8a2a22),yellow:C(0xc8a640),blue:C(0x3c5a86)};
function starDecal(db,c,n,R,ring,STARW){STARW=STARW||NUMC.white;const b=basis(n),o=0.022;const pts=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?R*0.382:R;pts.push(onPlane(b,c,o,Math.cos(a)*r,Math.sin(a)*r))}
 const cc=onPlane(b,c,o,0,0);for(let i=0;i<10;i++)db.tri(cc,pts[i],pts[(i+1)%10],STARW);
 if(ring){const N=16,r1=R*1.12,r2=R*1.26;for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;db.quad(onPlane(b,c,o,Math.cos(a0)*r1,Math.sin(a0)*r1),onPlane(b,c,o,Math.cos(a0)*r2,Math.sin(a0)*r2),onPlane(b,c,o,Math.cos(a1)*r2,Math.sin(a1)*r2),onPlane(b,c,o,Math.cos(a1)*r1,Math.sin(a1)*r1),STARW)}}}
// British squadron sign (hollow triangle, square or circle) and the white-red-white recognition flash of 1941-42
function signDecal(db,c,n,kind,R,col){const b=basis(n),N=kind==='tri'?3:kind==='sq'?4:20,a0=kind==='sq'?Math.PI/4:Math.PI/2,k=kind==='tri'?0.6:kind==='sq'?0.76:0.8,q=(i,r)=>{const a=a0+i/N*Math.PI*2;return onPlane(b,c,0.024,Math.cos(a)*r,Math.sin(a)*r)};
 for(let i=0;i<N;i++)db.quad(q(i,R*k),q(i,R),q(i+1,R),q(i+1,R*k),col)}
function flashDecal(db,c,n){const b=basis(n);[-1,0,1].forEach(i=>rect(db,b,c,0.024,i*0.15-0.075,-0.16,i*0.15+0.075,0.16,i?NUMC.white:NUMC.red))}
function rect(db,b,c,o,u0,v0,u1,v1,col){db.quad(onPlane(b,c,o,u0,v0),onPlane(b,c,o,u1,v0),onPlane(b,c,o,u1,v1),onPlane(b,c,o,u0,v1),col)}
function crossDecal(db,c,n,R){const b=basis(n);const a=R,w1=R*0.36,w2=R*0.2;
 rect(db,b,c,0.02,-a,-w1/2,a,w1/2,CRW);rect(db,b,c,0.02,-w1/2,-a,-w1/2+0,-w1/2,CRW);rect(db,b,c,0.02,-w1/2,-a,w1/2,-w1/2,CRW);rect(db,b,c,0.02,-w1/2,w1/2,w1/2,a,CRW);
 const a2=a*0.86;rect(db,b,c,0.03,-a2,-w2/2,a2,w2/2,CRB);rect(db,b,c,0.03,-w2/2,-a2,w2/2,-w2/2,CRB);rect(db,b,c,0.03,-w2/2,w2/2,w2/2,a2,CRB)}
// numbers as crews painted them with a brush and a stencil: strokes with cut corners. Each digit: lines through points, 0 to 1 across and up
const DIG=['.28,0 .72,0 1,.2 1,.8 .72,1 .28,1 0,.8 0,.2 .28,0','.2,.76 .55,1 .55,0','0,.78 .28,1 .72,1 1,.8 1,.62 0,0 1,0','0,.82 .28,1 .72,1 1,.84 1,.68 .74,.53 .4,.53|.74,.53 1,.37 1,.18 .72,0 .28,0 0,.18','.76,0 .76,1 0,.3 1,.3','.95,1 .1,1 .04,.55 .68,.6 1,.44 1,.18 .7,0 .28,0 0,.16',
 '1,.84 .74,1 .28,1 0,.8 0,.2 .28,0 .72,0 1,.2 1,.4 .72,.58 .28,.58 0,.42','0,1 1,1 .38,0','.3,.53 .05,.69 .05,.85 .3,1 .7,1 .95,.85 .95,.69 .7,.53 .3,.53 0,.36 0,.17 .28,0 .72,0 1,.17 1,.36 .7,.53','0,.16 .26,0 .72,0 1,.2 1,.8 .72,1 .28,1 0,.8 0,.6 .28,.42 .72,.42 1,.58'].map(d=>d.split('|').map(l=>l.split(' ').map(q=>q.split(',').map(Number))));
function numDecal(db,c,n,str,h,col){const b=basis(n),w=h*.5,t=h*.13,sp=w+h*.26,x0=-(str.length*sp-h*.26)/2;
 for(let i=0;i<str.length;i++)for(const l of DIG[str[i]]||[]){const P=l.map(q=>[x0+i*sp+t/2+q[0]*(w-t),-h/2+t/2+q[1]*(h-t)]),N=P.length,loop=P[0][0]===P[N-1][0]&&P[0][1]===P[N-1][1],D=P.map((p,j)=>{if(j===N-1)return null;const q=P[j+1],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return[(q[0]-p[0])/l,(q[1]-p[1])/l]});D[N-1]=D[N-2];
  const E=P.map((p,j)=>{const a=j?D[j-1]:loop?D[N-2]:D[0],e=j<N-1?D[j]:loop?D[0]:D[N-2],mx=-(a[1]+e[1]),my=a[0]+e[0],m=Math.hypot(mx,my)||1,k=t/2/Math.max(.55,(mx*-e[1]+my*e[0])/m),en=loop?0:j?j===N-1?t/2:0:-t/2;return[[p[0]+mx/m*k+e[0]*en,p[1]+my/m*k+e[1]*en],[p[0]-mx/m*k+e[0]*en,p[1]-my/m*k+e[1]*en]]});
  for(let j=0;j<N-1;j++)db.quad(onPlane(b,c,.025,...E[j][1]),onPlane(b,c,.025,...E[j+1][1]),onPlane(b,c,.025,...E[j+1][0]),onPlane(b,c,.025,...E[j][0]),col)}}
// ---------------- decorations ----------------
const NETC=[C(0x3e4426),C(0x4b5230),C(0x5a5136),C(0x353a22)],LEAF=[C(0x555f37),C(0x4a5430),C(0x616b40),C(0x474f2e)],SNOWLEAF=[C(0x3b4a26),C(0x45532b),C(0x8f957f),C(0x313f20)],
 BAG=C(0x8a7b58),LOG=C(0x5a4a36),LOGEND=C(0x9a8762),TRKC=C(0x34322d),CANG=C(0x4b5230),CANGER=C(0x5a5a50),WOODC=C(0x6c5a3e),ROLL=C(0x6f6a4c),TARP=C(0x6d6747),TARPG=C(0x7f7559);
function sheet(db,geos,x0,x1,z0,z1,nx,nz,top,lift,cols,r,holes,skip){const H=[];for(let i=0;i<=nx;i++){H[i]=[];for(let j=0;j<=nz;j++){const x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz);
   if(skip&&skip(x,z)){H[i][j]=null;continue}const h=ray(geos,[x,top,z],[0,-1,0]);let y=h?h.p[1]+lift+(r()-0.3)*lift:null;H[i][j]=y===null?null:[x+(r()-0.5)*0.06,y,z+(r()-0.5)*0.06]}}
 // edges with no hit droop down from their neighbour
 for(let pass=0;pass<2;pass++)for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)if(H[i][j]===null&&!(skip&&skip(lerp(x0,x1,i/nx),lerp(z0,z1,j/nz)))){const nb=[[i-1,j],[i+1,j],[i,j-1],[i,j+1]].map(q=>H[q[0]]&&H[q[0]][q[1]]).find(q=>q&&!q.d);
   if(nb){const x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz);H[i][j]=[x,nb[1]-0.35-r()*0.2,z];H[i][j].d=1}}
 let n=0;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=H[i][j],b=H[i+1][j],c=H[i+1][j+1],d=H[i][j+1];if(!a||!b||!c||!d)continue;if(a.d&&b.d&&c.d&&d.d)continue;if(r()<holes)continue;db.quad(a,b,c,d,cols[(r()*cols.length)|0]);n++}return n}
// a bundle of cut twigs lying flat on the tank, leaves about 11 cm long
function branch(db,p,n,r,len,cols){const N=new T.Vector3(n[0],n[1],n[2]).normalize(),A0=Math.abs(N.y)>.7?new T.Vector3(r()<.5?-1:1,0,(r()-.5)*1.4):new T.Vector3(0,-.35+r()*.5,r()<.5?-1:1),D=A0.addScaledVector(N,-A0.dot(N)).normalize(),S=N.clone().cross(D),O=new T.Vector3(p[0],p[1],p[2]),v=(q,a,s,u)=>[q.x+D.x*a+S.x*s+N.x*u,q.y+D.y*a+S.y*s+N.y*u,q.z+D.z*a+S.z*s+N.z*u];
 for(let k=0;k<4;k++){const an=(k-1.5)*.34+(r()-.5)*.3,ca=Math.cos(an),sa=Math.sin(an),L=len*(.8+r()*.35),at=(t,s,u)=>v(O,(t-.45)*L*ca-s*sa,(t-.45)*L*sa+s*ca,.03+Math.sin(t*2.6)*.07+u);
  db.quad(at(0,-.009,0),at(0,.009,0),at(1,.005,0),at(1,-.005,0),C(0x4a3c2a));
  for(let i=0;i<8;i++){const t=.16+i*.115,sd=i%2?1:-1,l=.115+r()*.04,w=l*.3,dt=l*.7/L,u=(r()-.35)*.07,col=cols[(r()*cols.length)|0];
   db.quad(at(t,0,0),at(t+dt*.35,sd*(l*.35+w),u*.6),at(t+dt,sd*l*.85,u),at(t+dt*.75,sd*(l*.45-w*.4),u*.6),col)}}}
function buildDeco(key,v,hullG,turG,s,tu,winter){const hd=new DB(),td=new DB(),r=rng(s.seed*131+7);const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.75,tp=0.55+hh,tr=Math.max(v.tur.w,v.tur.l)/2+0.15,tz=v.tur.z,ty=tu[1];
 const dc=s.deco,G=[hullG],TG=[turG],inTur=(x,z)=>Math.hypot(x,z-tz)<tr;const tw=v.dim.tw,inner=W/2-tw*0.6;
 // crates, bedrolls (rear deck)
 const stowG=[];if(dc.stow){const db=new DB();const zs=[-L*0.42,-L*0.3];let n=0;for(const z of zs)for(const x of[-inner*0.55,inner*0.55]){if(inTur(x,z))continue;const h=ray(G,[x,5,z],[0,-1,0]);if(!h)continue;n++;
   if(n%2){db.box(0.7,0.32,0.45,WOODC,[h.p[0],h.p[1]+0.16,h.p[2]],[0,(r()-0.5)*0.3,0])}else{db.cyl(0.13,0.9,6,ROLL,[h.p[0],h.p[1]+0.13,h.p[2]],[0,0,Math.PI/2]);db.cyl(0.12,0.85,6,TARPG,[h.p[0],h.p[1]+0.36,h.p[2]+0.05],[0,0.1,Math.PI/2])}}
  const hr=ray(G,[0,tp+0.4,-L],[0,0,1]);if(hr)db.box(1.1,0.35,0.35,WOODC,[0,hr.p[1]+0.05,hr.p[2]-0.2]);
  hd.p.push(...db.p);hd.c.push(...db.c);stowG.push(db.mesh())}
 // tarp over rear deck (drapes over the stowage if fitted)
 if(dc.tarp){sheet(hd,G.concat(stowG),-W*0.42,W*0.42,-L*0.49,-L*0.2,5,4,tp+2,0.06,[TARP,TARPG],r,0,inTur)}
 // camo net on hull (behind the turret, drapes down the sides) and over the turret
 if(dc.net){sheet(hd,G.concat(stowG),-W/2-0.05,W/2+0.05,-L/2-0.05,L*0.48,7,11,tp+2,0.14,NETC,r,0.3,(x,z)=>Math.hypot(x,z-tz)<tr+0.05||z>L*0.34&&Math.abs(x)<W*0.32);
  sheet(td,TG,-v.tur.w/2-0.25,v.tur.w/2+0.25,-v.tur.l/2-0.35-(v.tur.back||0),v.tur.l/2-0.05,6,6,4,0.12,NETC,r,0.3,null)}
 // sandbags on the glacis / nose
 if(dc.sandbags){let n=0;for(let row=0;row<3;row++)for(let i=0;i<5;i++){const x=-inner*0.85+i*(inner*1.7/4)+(row%2)*0.18,z=L*0.41-row*0.11*L;if(Math.abs(x)>inner)continue;
  const h=ray(G,[x,tp+3,z],[0,-1,0]);if(!h||h.p[1]<0.6)continue;const q=qFromN(h.n);const e=new T.Euler().setFromQuaternion(q);hd.box(0.5,0.17,0.3,BAG,[h.p[0]+h.n[0]*0.08,h.p[1]+h.n[1]*0.08,h.p[2]+h.n[2]*0.08],null,q.multiply(new T.Quaternion().setFromEuler(new T.Euler(0,(r()-0.5)*0.3,0))));n++}}
 // logs on the hull sides
 if(dc.logs){for(const sx of[-1,1]){const h=ray(G,[sx*(W+2),tp-0.38,-L*0.2],[-sx,0,0]);if(!h)continue;const rr=0.12;hd.cyl(rr,L*0.5,6,LOG,[h.p[0]+sx*(rr+0.02),h.p[1]-0.02,h.p[2]],[Math.PI/2,0,0]);
   for(const z of[L*0.2,-L*0.2])hd.box(0.28,0.04,0.05,C(0x2a2925),[h.p[0]+sx*0.1,h.p[1]-0.02,h.p[2]+z])}}
 // spare track links on the front plate
 if(dc.links){const h=ray(G,[0,tp-0.15,L+2],[0,0,-1]);if(h){const q=qFromN(h.n).multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)));
   const b=basis(h.n);for(let i=0;i<7;i++){const u=-0.9+i*0.3;const c=onPlane(b,h.p,0.04,u,-0.05);hd.box(0.26,0.06,0.42,TRKC,c,null,qFromN(h.n))}}
  if(!s.num)for(const sx of[-1,1]){const h2=ray(TG,[sx*4,v.tur.h*0.45,-v.tur.l*0.25],[-sx,0,0]);if(h2)for(let i=0;i<3;i++)td.box(0.05,0.32,0.14,TRKC,[h2.p[0]+sx*0.03,h2.p[1],h2.p[2]-i*0.18])}}
 // jerry cans on the rear plate
 if(dc.cans){const cc=team(key)==='GER'?CANGER:CANG;for(const x of[-W*0.36,-W*0.22,W*0.22,W*0.36]){const h=ray(G,[x,tp-0.25,-L-2],[0,0,1]);if(!h)continue;hd.box(0.16,0.4,0.3,cc,[h.p[0],h.p[1],h.p[2]-0.16]);hd.box(0.08,0.05,0.06,cc,[h.p[0],h.p[1]+0.22,h.p[2]-0.12])}}
 // foliage: sprigs along the hull edges and on the turret
 if(dc.foliage){const lc=winter?SNOWLEAF:LEAF;for(let i=0;i<14;i++){const sx=i%2?1:-1,z=lerp(-L*0.45,L*0.42,(i>>1)/6)+(r()-0.5)*0.3;const h=ray(G,[sx*(W/2-0.05),tp+3,z],[0,-1,0]);if(h&&!inTur(h.p[0],h.p[2]))branch(hd,h.p,[sx*0.8,1,0],r,0.85+r()*0.35,lc)}
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2+0.3;const x=Math.sin(a)*v.tur.w*0.42,z=Math.cos(a)*v.tur.l*0.42-0.1;if(z>v.tur.l*0.3&&Math.abs(x)<0.5)continue;const h=ray(TG,[x,4,z],[0,-1,0]);if(h)branch(td,h.p,[x,1,z],r,0.7+r()*0.3,lc)}}
 return{h:hd,t:td}}
// ---------------- apply ----------------
const DMAT=()=>A.mat?A.mat(0xffffff,{vc:1,side:1,clear:1}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
const decoCache={};
function partsOf(root,parts){const tu=(parts&&parts.tu)||root.children.find(c=>c.isGroup&&!c.userData.czDeco);const gp=(parts&&parts.gp)||(tu&&tu.children.find(c=>c.isGroup&&!c.userData.czDeco));
 const pm=o=>o&&o.children.find(c=>c.isMesh&&!c.userData.czDeco);return{hull:pm(root),tu,tur:pm(tu),gp,gun:pm(gp)}}
A.custom.apply=function(root,vehKey,teamIn,parts){return applyS(root,vehKey,null,parts)};
A.custom.applyDefault=function(root,vehKey,parts){return applyS(root,vehKey,defaults(vehKey),parts)}; // bots: the map's default paint, never the player's choice
A.custom.applyLook=function(root,vehKey,look,parts){return applyS(root,vehKey,look,parts)}; // camos.js: a computer tank's look
// one piece (0 hull, 1 turret, 2 gun) painted ahead into the store, so a tank that comes back mid-match costs a few ms in each of four frames instead of all at once
A.custom.warm=function(root,vehKey,look,parts,i){try{const v=VEHS()[vehKey],s=sanitize(vehKey,look),sch=SCH[s.scheme],pr=partsOf(root,parts),m=[pr.hull,pr.tur,pr.gun][i];if(!m)return;if(m.userData.hd){if(!i)A.SH2.warm(vehKey,sch,s);return}const a=pr.tu.position,b=pr.gp.position,off=i===0?[0,0,0]:i===1?[a.x,a.y,a.z]:[a.x+b.x,a.y+b.y,a.z+b.z];
 painted(prep(m,C(v.col),!sch.flat,vehKey+i),sch,s,off,vehKey,i)}catch(e){}};
A.custom.autoScheme=autoScheme;
function applyS(root,vehKey,sIn,parts){if(HEAD||!root)return root;try{
 const v=root.userData.oldV||VEHS()[vehKey];if(!v)return root;const s=sIn?sanitize(vehKey,sIn):A.custom.get(vehKey);const sch=SCH[s.scheme];const pr=partsOf(root,parts);if(!pr.hull)return root;
 const base=C(v.col);for(const o of root.children.slice())if(o.userData.czDeco)root.remove(o);if(pr.tu)for(const o of pr.tu.children.slice())if(o.userData.czDeco)pr.tu.remove(o);
 const tuP=pr.tu?[pr.tu.position.x,pr.tu.position.y,pr.tu.position.z]:[0,0,0],gpP=pr.gp?[tuP[0]+pr.gp.position.x,tuP[1]+pr.gp.position.y,tuP[2]+pr.gp.position.z]:tuP;
 const list=[[pr.hull,[0,0,0]],[pr.tur,tuP],[pr.gun,gpP]];const LP=pr.tu?pr.tu.children.filter(c=>c.userData.czPart):[];for(const c of LP)list.push([c.children[0],[tuP[0]+c.position.x,tuP[1]+c.position.y,tuP[2]+c.position.z]]);/* the rocket launcher */const preps=[];let wait=0;
 list.forEach(([m,off],pi)=>{if(!m){preps.push(null);return}if(m.userData.hd){if(!pi&&A.SH2.paint(root,sch,s,()=>applyS(root,vehKey,sIn,parts))===false)wait=1;preps.push({g0:m.geometry,g:m.geometry,marks:A.SH2.spots(vehKey,pi,s)});return}/* sherman2.js paints itself */const pp=prep(m,base,!sch.flat,vehKey+pi);preps.push(pp);m.geometry=painted(pp,sch,s,off,vehKey,pi)});
 if(wait)return root; // the model is still loading: tankhd.js calls again
 // decals + decorations
 const ck=vehKey+'|'+JSON.stringify([s.deco,s.seed,s.mark,s.num,s.numCol,s.sign,s.signCol,!!sch.winter,preps[0]&&preps[0].g.attributes.position.count]);let dk=decoCache[ck];
 if(!dk){const d=preps[0]&&pr.hull.userData.hd&&A.SH2.gear&&A.SH2.gear(vehKey,s,sch.winter,{DB,branch,rng,NETC,LEAF,SNOWLEAF,TRKC})||buildDeco(vehKey,v,preps[0]&&preps[0].g0,preps[1]&&preps[1].g0,s,tuP,sch.winter);
  const ger=team(vehKey)==='GER';const tm=preps[1]?preps[1].marks:[];
  const doMark=(db,ks)=>{for(const k of ks){if(k.size<0.2)continue;const R=Math.min(0.32,k.size*0.5+0.02);
   if(ger){if(s.mark!=='none')crossDecal(db,k.c,k.n,R)}else{if(s.mark==='star'||s.mark==='starb')starDecal(db,k.c,k.n,R,0,s.mark==='starb'?CRB:null);else if(s.mark==='circle')starDecal(db,k.c,k.n,R*0.88,1)}}};
  doMark(d.h,preps[0]?preps[0].marks:[]);
  // turret number: Germans put it where the turret cross was; US further back on the turret side
  const useT=s.num&&preps[1];if(useT){for(const sx of[-1,1]){const z=ger?(tm.find(k=>k.n[0]*sx>0.5)||{c:[0,0,0]}).c[2]:-v.tur.l*0.28;const h=ray([preps[1].g0],[sx*5,v.tur.h*(ger?0.5:0.52),z],[-sx,0,0]);if(h)numDecal(d.t,h.p,h.n,s.num,ger?0.36:0.26,NUMC[s.numCol])}}
  doMark(d.t,useT?[]:tm); // a number takes the mark's place on the turret, as on the detailed tanks
  // vehicles whose model carries no mark of its own: star or squadron sign on the turret sides, recognition flash on the hull sides
  const at=(gs,o,dir)=>ray(gs,o,dir),T0=preps[1]&&[preps[1].g0],H0g=[preps[0].g0],own=tm.length||preps[0].marks.length;
  for(const sx of[-1,1]){if(T0&&(s.sign||!own&&/^(star|starb|circle)$/.test(s.mark))){const h=at(T0,[sx*5,v.tur.h*0.52,v.tur.l*0.06],[-sx,0,0]);if(h){if(s.sign)signDecal(d.t,h.p,h.n,s.sign,0.23,NUMC[s.signCol]);else starDecal(d.t,h.p,h.n,0.2,s.mark==='circle',s.mark==='starb'?CRB:null)}}
   if(s.mark==='flash'){const h=at(H0g,[sx*6,0.55+(v.dim.H-0.75)*0.72,v.dim.L*0.2],[-sx,0,0]);if(h&&Math.abs(h.n[0])>0.6)flashDecal(d.h,h.p,h.n)}}
  dk=decoCache[ck]={l:LP.length&&A.launcherKit?A.launcherKit(LP[0],s,{DB,sheet,branch,rng,NETC,LEAF,SNOWLEAF,TARP,TARPG},sch.winter):null,h:d.h.mesh(),t:d.t.mesh(),g:d.g?d.g.mesh():null,tris:d.h.count()+d.t.count()}}
 for(const c of LP)for(const o of c.children.slice())if(o.userData.czDeco)c.remove(o);if(dk.l){const m=new T.Mesh(dk.l,DMAT());m.userData.czDeco=1;LP[0].add(m)}
 if(dk.h){const m=new T.Mesh(dk.h,DMAT());m.userData.czDeco=1;root.add(m)}if(dk.t&&pr.tu){const m=new T.Mesh(dk.t,DMAT());m.userData.czDeco=1;pr.tu.add(m)}if(pr.gp){for(const c of pr.gp.children.slice())if(c.userData.czDeco)pr.gp.remove(c);if(dk.g){const m=new T.Mesh(dk.g,DMAT());m.userData.czDeco=1;pr.gp.add(m)}}
 root.userData.czTris=dk.tris;
}catch(e){if(window.console)console.warn('custom.apply',e)}return root}
A.custom._dbg={prep,classify,SCH};
// ---------------- menu ----------------
const CSS=`.cz-root{position:absolute;inset:0;display:flex;flex-direction:column;background:radial-gradient(circle at 30% 30%,#3c3f2a 0,#1f2117 65%,#141510 100%);color:#e8dfc3;font:14px/1.25 'Archivo Narrow','Arial Narrow',sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
.cz-top{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid #4a4a34;background:rgba(15,15,10,.45);flex:0 0 auto}
.cz-title{font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#d8c58e;margin-right:4px;white-space:nowrap}
.cz-vehs{display:flex;gap:4px;overflow-x:auto;flex:1;scrollbar-width:none}.cz-vehs::-webkit-scrollbar{display:none}
.cz-btn{background:#2c2d20;color:#e8dfc3;border:1px solid #5a573c;border-radius:3px;padding:5px 9px;font:inherit;cursor:pointer;white-space:nowrap;min-height:30px}
.cz-btn:hover{border-color:#a8955e}.cz-btn.cz-on{background:#5b5432;border-color:#cdb878;color:#fff6d8}
.cz-btn.cz-pri{background:#6b5d2e;border-color:#d8c27e;font-weight:700}.cz-side{font-weight:700}
.cz-body{flex:1;display:flex;min-height:0}
.cz-prev{flex:0 0 44%;position:relative;min-width:0;border-right:1px solid #3e3e2c}
.cz-prev canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
.cz-vname{position:absolute;left:8px;bottom:6px;font-size:15px;font-weight:700;color:#efe4c0;text-shadow:0 1px 2px #000;pointer-events:none}
.cz-hint{position:absolute;right:8px;bottom:6px;font-size:11px;color:#a59c7e;pointer-events:none}
.cz-panel{flex:1;display:flex;flex-direction:column;min-width:0}
.cz-tabs{display:flex;gap:4px;padding:6px 8px 0}.cz-tabs .cz-btn{flex:1}
.cz-pane{flex:1;overflow-y:auto;padding:6px 8px 10px;-webkit-overflow-scrolling:touch}
.cz-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:5px}
.cz-sch{display:flex;align-items:center;gap:7px;text-align:left;padding:4px 6px}
.cz-sw{display:flex;flex:0 0 auto;width:30px;height:22px;border:1px solid #111;border-radius:2px;overflow:hidden}.cz-sw i{flex:1}
.cz-sn{display:block;font-weight:700;font-size:13px}.cz-ss{display:block;font-size:11px;color:#b3aa8b}
.cz-row{display:flex;align-items:center;gap:8px;margin:7px 0;flex-wrap:wrap}.cz-lab{min-width:74px;color:#cbbf98;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
.cz-row input[type=range]{flex:1;min-width:110px;accent-color:#b9a15e}
.cz-num{width:64px;background:#191a12;color:#f1e6c6;border:1px solid #5a573c;border-radius:3px;padding:5px;font:inherit;text-align:center}
.cz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:5px}
.cz-chk{display:flex;align-items:center;gap:6px;text-align:left}.cz-chk b{width:14px;height:14px;border:1px solid #8c805a;border-radius:2px;flex:0 0 auto}.cz-chk.cz-on b{background:#d2bd7e}
.cz-note{font-size:11px;color:#9d9476;margin-top:6px}
.cz-sch>span:last-child{min-width:0;flex:1}.cz-sch .cz-sn,.cz-sch .cz-ss{white-space:normal;overflow-wrap:anywhere}
.cz-root.cz-live{left:auto;right:0;width:min(46vw,520px);min-width:300px;border-left:2px solid #6b6547;background:rgba(24,25,17,.95)}
.cz-live .cz-prev,.cz-live .cz-top .cz-btn:not(.cz-keep){display:none}.cz-live .cz-title{flex:1;overflow:hidden;text-overflow:ellipsis}.cz-live .cz-vehs{display:none}.cz-vehs .cz-btn{flex:0 0 auto}`;
function el(tag,cls,txt,par){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(par)par.appendChild(e);return e}
const hex=c=>'#'+c.map(x=>('0'+Math.round(cl(x,0,1)*255).toString(16)).slice(-2)).join('');
A.custom.css=()=>{if(!document.getElementById('cz-css')){const st=document.createElement('style');st.id='cz-css';st.textContent=CSS;document.head.appendChild(st)}};
A.custom.menu=function(rootEl,opt){opt=opt||{};if(!rootEl||typeof document==='undefined')return{close(){}};
 A.custom.css();
 rootEl.innerHTML='';const R=el('div','cz-root',null,rootEl);const V=VEHS();const keys=Object.keys(V).filter(k=>MKOK(k)&&(!opt.live||k===opt.veh));let ready=false,tabWas='';if(opt.live)R.classList.add('cz-live');
 const drafts={};let side=SIDENAME[opt.team]?opt.team:(opt.veh&&team(opt.veh))||'US';let cur=opt.veh&&V[opt.veh]?opt.veh:keys.find(k=>team(k)===side);side=team(cur);let tab='camo',closed=false;
 const W=k=>drafts[k]||(drafts[k]=A.custom.get(k));
 // top bar
 const top=el('div','cz-top',null,R);el('div','cz-title',opt.live?V[opt.veh].name:'Paint shop',top);
 const sideB={};for(const sd of Object.keys(SIDENAME)){if(!keys.some(k=>team(k)===sd))continue;sideB[sd]=el('button','cz-btn cz-side',SIDENAME[sd],top);sideB[sd].onclick=()=>{side=sd;cur=keys.find(k=>team(k)===sd);refresh(1)}}
 const vehBar=el('div','cz-vehs',null,top);const bBack=el('button','cz-btn cz-keep',opt.live?'Undo':'Back',top),bSave=el('button','cz-btn cz-pri cz-keep',opt.live?'Done':'Save',top);
 // body
 const body=el('div','cz-body',null,R),prev=el('div','cz-prev',null,body),vname=el('div','cz-vname','',prev);el('div','cz-hint','drag to turn',prev);
 const panel=el('div','cz-panel',null,body),tabs=el('div','cz-tabs',null,panel),pane=el('div','cz-pane',null,panel);const tabB={};
 for(const [id,lab] of [['camo','Camo'],['mark','Markings'],['kit','Kit']]){tabB[id]=el('button','cz-btn',lab,tabs);tabB[id].onclick=()=>{tab=id;refresh(0)}}
 function vehBtns(){vehBar.innerHTML='';for(const k of keys.filter(k=>team(k)===side)){const b=el('button','cz-btn'+(k===cur?' cz-on':''),V[k].name,vehBar);b.onclick=()=>{cur=k;refresh(1)}}}
 function slider(par,lab,val,fn){const r=el('div','cz-row',null,par);el('span','cz-lab',lab,r);const i=el('input',null,null,r);i.type='range';i.min=0;i.max=1;i.step=0.01;i.value=val;i.oninput=()=>{fn(+i.value);dirty()};return i}
 function paneCamo(){const s=W(cur);const list=el('div','cz-list',null,pane);
  for(const id in SCH){const sc=SCH[id];if(sc.team!==side)continue;const b=el('button','cz-btn cz-sch'+(s.scheme===id?' cz-on':''),null,list);const sw=el('span','cz-sw',null,b);for(const c of sc.sw)el('i',null,null,sw).style.background=hex(c);
   const t=el('span',null,null,b);el('span','cz-sn',sc.name,t);el('span','cz-ss',sc.sub+(sc.winter?' · winter':sc.desert?' · desert':''),t);b.onclick=()=>{s.scheme=id;s.auto=0;dirty();refresh(0)}}
  if(V[cur].cshade){const r=el('div','cz-row',null,pane);el('span','cz-lab','17-pdr shading',r);for(const [on,lab] of [[1,'Countershaded'],[0,'Plain']]){const b=el('button','cz-btn'+(s.cs===on?' cz-on':''),lab,r);b.onclick=()=>{s.cs=on;dirty();refresh(0)}}
   el('div','cz-note','Fireflies had the underside of the long barrel painted pale and the top dark, so from a distance the gun looked as short as a 75mm.',pane)}
  if(s.auto)el('div','cz-note','Default paint: follows the map (snow, desert, jungle) until you pick one.',pane)
  if(!SCH[s.scheme].flat)slider(pane,SCH[s.scheme].winter?'Coverage':'Pattern',s.cov,v=>s.cov=v);
  slider(pane,'Wear / dirt',s.wear,v=>s.wear=v);
  if(!SCH[s.scheme].flat){const r=el('div','cz-row',null,pane);el('span','cz-lab','Pattern seed',r);const n=el('span','cz-ss','#'+s.seed,r);const b=el('button','cz-btn','Shuffle',r);b.onclick=()=>{s.seed=1+((Math.random()*9998)|0);n.textContent='#'+s.seed;dirty()}}}
 function paneMark(){const s=W(cur);const r=el('div','cz-row',null,pane);el('span','cz-lab','National',r);
  const opts=side==='GER'?[['none','None'],['cross','Balkenkreuz']]:side==='US'||side==='VUS'?[['none','None'],['star','White star'],['circle','Star in circle']].concat(side==='VUS'?[['starb','Black star']]:[]):[['none','None']];
  for(const [id,lab] of opts){const b=el('button','cz-btn'+(s.mark===id?' cz-on':''),lab,r);b.onclick=()=>{s.mark=id;dirty();refresh(0)}}
  const r2=el('div','cz-row',null,pane);el('span','cz-lab','Turret no.',r2);const i=el('input','cz-num',null,r2);i.inputMode='numeric';i.maxLength=3;i.placeholder='none';i.value=s.num;i.oninput=()=>{i.value=i.value.replace(/[^0-9]/g,'').slice(0,3);s.num=i.value;dirty()};
  const r3=el('div','cz-row',null,pane);el('span','cz-lab','Number colour',r3);for(const c of['white','black','red','yellow']){const b=el('button','cz-btn'+(s.numCol===c?' cz-on':''),c[0].toUpperCase()+c.slice(1),r3);b.onclick=()=>{s.numCol=c;dirty();refresh(0)}}
  el('div','cz-note',side==='SOV'?'Soviet crews painted big white tactical numbers (and now and then a slogan) on the turret sides; set a number below.':side==='GER'?'German crews painted the company/platoon/tank number on the turret sides.':side==='NVA'?'North Vietnamese crews painted white three-digit numbers on the turret.':side==='AUS'||side==='JPN'?'No national mark on the turret here; set a number below if you like.':side==='UK'?'British tanks went without national marks here: unit signs and the turret number did the job.':'US tanks carried the Allied star; the circled star doubled as an air recognition mark.',pane)}
 function paneKit(){const s=W(cur);const g=el('div','cz-grid',null,pane);for(const [id,lab] of DECOS){const b=el('button','cz-btn cz-chk'+(s.deco[id]?' cz-on':''),null,g);el('b',null,null,b);el('span',null,lab,b);b.onclick=()=>{if(s.deco[id])delete s.deco[id];else s.deco[id]=1;b.classList.toggle('cz-on',!!s.deco[id]);dirty()}}
  el('div','cz-note','Cosmetic only: stowage does not change armour or hit areas.',pane)}
 function refresh(newVeh){for(const sd in sideB)sideB[sd].classList.toggle('cz-on',sd===side);for(const t in tabB)tabB[t].classList.toggle('cz-on',t===tab);vehBtns();const at=!newVeh&&tabWas===tab?pane.scrollTop:0;tabWas=tab;pane.innerHTML='';
  ({camo:paneCamo,mark:paneMark,kit:paneKit})[tab]();pane.scrollTop=at;vname.textContent=V[cur].name;if(newVeh)dirty()}
 // preview
 let rend=null,scene,cam,tank=null,raf=0,ang=0.7,drag=null,need=true,last=0;const cv=el('canvas',null,null,prev);
 if(!HEAD&&!opt.live){try{rend=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rend.setPixelRatio(Math.min(window.devicePixelRatio||1,2));scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xd8dee2,0x5b5a48,0.95));const dl=new T.DirectionalLight(0xf2f0e8,0.5);dl.position.set(-0.4,1,0.5);scene.add(dl);
  const gd=new T.Mesh(new T.CircleGeometry(6,24).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x4a4a36}));scene.add(gd);cam=new T.PerspectiveCamera(30,1,0.3,100)}catch(e){rend=null}}
 function rebuild(){need=false;if(!rend)return;if(tank)scene.remove(tank.g);const v=V[cur];tank=A.buildTank(cur,v);applyS(tank.g,cur,W(cur),{tu:tank.tu,gp:tank.gp});tank.g.position.z=-0.2;scene.add(tank.g);
  const L=Math.max(v.dim.L+(v.gunL||0)*0.6,v.dim.W*1.6);cam.position.set(0,L*0.62,L*1.55);cam.lookAt(0,v.dim.H*0.45,0)}
 function dirty(){need=true;if(opt.live&&ready)opt.live(cur,W(cur))}
 const RAF=f=>window.requestAnimationFrame?window.requestAnimationFrame(f):0,CAF=id=>{if(window.cancelAnimationFrame)window.cancelAnimationFrame(id)};
 function loop(t){if(closed||!rend)return;raf=RAF(loop);const dt=Math.min(0.05,last?(t-last)/1000:0);last=t;if(need)rebuild();
  const w=prev.clientWidth||300,h=prev.clientHeight||200;if(cv.width!==Math.round(w*rend.getPixelRatio())||cv.height!==Math.round(h*rend.getPixelRatio())){rend.setSize(w,h,false);cam.aspect=w/h;cam.fov=2*Math.atan(Math.tan(Math.PI/12)*Math.max(1,1.35/cam.aspect))*180/Math.PI;cam.updateProjectionMatrix()}
  if(!drag)ang+=dt*0.35;if(tank)tank.g.rotation.y=ang;rend.render(scene,cam)}
 cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:ang};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
 cv.addEventListener('pointermove',e=>{if(drag)ang=drag.a+(e.clientX-drag.x)*0.012});const up=()=>{drag=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 function close(){if(closed)return;closed=true;CAF(raf);if(rend){try{scene.traverse(o=>{if(o.isMesh&&o.parent===scene)o.geometry.dispose()});rend.dispose();rend.forceContextLoss&&rend.forceContextLoss()}catch(e){}}rend=null;rootEl.innerHTML='';if(opt.onClose)opt.onClose()}
 bBack.onclick=close;bSave.onclick=()=>{for(const k in drafts)A.custom.set(k,drafts[k]);bSave.textContent='Saved';setTimeout(close,250)};
 if(opt.live){const was=JSON.stringify(W(cur));bBack.onclick=()=>{drafts[cur]=JSON.parse(was);refresh(0);dirty()};bSave.onclick=close} // live: each change is on the tank already, Undo goes back to how it was
 refresh(1);ready=true;if(rend)raf=RAF(loop);
 return{close,save:()=>bSave.onclick(),_state:()=>({cur,side,tab,draft:W(cur)}),_rebuild:rebuild}};
function MKOK(k){return !!(VEHS()[k]&&VEHS()[k].dim)}
})();
