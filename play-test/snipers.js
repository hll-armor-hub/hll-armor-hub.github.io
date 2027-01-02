// Sniper rifles for every side, with a real picture-in-picture scope: only the lens is enlarged, everything round it stays as it was.
// Loads right after footmatch.js. The computer's snipers are in sniper-ai.js. Tuning: A.SCOPE and the table R below.
(function(A){
const T=window.THREE,V3=T.Vector3,D2R=Math.PI/180,clamp=A.clamp,S=A.Soldier.prototype,F=A.FPK,{Part,H}=F,GUN=F.GUN;
const ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
// ---------- numbers ----------
// mag: how much larger than with the rifle at the eye (iron sights). ret: 0 cross hairs, 1 thick post and side bars, 2 pointed post and wire, 3 cross with marks, 4 Redfield
const base={mag:5,gap:1.3,bolt:1,reload:3.2,dmg:[400,150,75],rise:1.5,kick:2.2,res:50,hipS:3,cone:.004,adsIn:.30,aimV:1.7,mob:.94,sway:.62,single:1,back:9,trace:0,fov:44,hipAt:[.13,-.155,-.3]};
const R={
 a4s:{name:'M1903A4 sniper',shape:'kar98',scope:{mag:2.5,ret:0,name:'M73B1 2.5x'}},
 kar98s:{name:'Karabiner 98k sniper',shape:'kar98',scope:{mag:4,ret:1,name:'ZF 39 4x'}},
 no4t:{name:'No. 4 Mk I (T)',mag:10,gap:1.05,shape:'enfield',scope:{mag:3,ret:2,name:'No. 32 3x'}},
 pus:{name:'Mosin-Nagant PU',shape:'mosin',scope:{mag:3.5,ret:1,gap:.10,name:'PU 3.5x'}},
 t99s:{name:'Type 99 sniper',shape:'arisaka',single:0,scope:{mag:4,ret:3,name:'Type 99 4x'}}, // the scope stands left of the action, so the clip still goes in
 m40:{name:'M40',gap:1.15,shape:'kar98',scope:{mag:3,zoom:[3,4,5,6,7,8,9],ret:4,name:'Redfield 3-9x'}},
 hts:{name:'Lithgow H.T. sniper',mag:10,gap:1.05,shape:'enfield',scope:{mag:3,ret:2,name:'Pattern 1918 3x'}}};
const proto=A.GUNS.kar98;for(const k in R)A.GUNS[k]=Object.assign({},proto,base,R[k],{key:k});
A.sniperFor=(team,era,allies)=>era==='vn'?team==='US'?allies==='AUS'?'hts':'m40':'pus':team==='GER'?A.axis==='JPN'?'t99s':'kar98s':allies==='UK'?'no4t':allies==='SOV'?'pus':'a4s';
{const g0=A.gunFor;A.gunFor=function(team,kind,era,allies){return kind==='sniper'?A.GUNS[A.sniperFor(team,era,allies)]:g0.apply(this,arguments)}}

// ---------- the rifles. Outlines read off side photographs like in fpmodels.js; s metres a pixel, x0 the trigger, bore line through (x1,y1) with slope m ----------
const px=(s,x0,x1,y1,m)=>{const b=x=>y1+(x-x1)*m,z=x=>-(x-x0)*s,y=(x,v)=>(b(x)-v)*s;return {z,y,st:a=>a.map(([x,t,o,w,q,c])=>[z(x),y(x,t),y(x,o),w/1000,q||2.6,(c||0)/1000]),o:a=>a.map(([x,v])=>[z(x),y(x,v)])}};
const REST_R=(y,z)=>H('grip',[.017,y,z],[-.06,-.42,-.90],[.93,.36,-.05]),REST_L=(y,z)=>H('hold',[-.004,y,z],[.80,.16,-.58],[-.10,-.98,-.10]);
const guard=(b,z0,z1,y0,y1,zt)=>{const m=(z0+z1)/2;b.use('blue',1).wire([[0,y0,z0],[0,(y0+y1)/2-.002,z0-(z0-m)*.12],[0,y1,z0-(z0-m)*.6],[0,y1,z1+(m-z1)*.6],[0,(y0+y1)/2,z1+(m-z1)*.12],[0,y0,z1]],.0025,8);b.wire([[0,y0+.002,zt],[0,(y0+y1)/2,zt+.003],[0,y1+.004,zt-.002]],.0024,6)};
const handle=(c,k,r,z0)=>{const z=z0===undefined?k[2]:z0;c.use('grey',1).wire([[.004,-.002,z],[k[0]*.55,k[1]*.30,z+(k[2]-z)*.3],[k[0]*.86,k[1]*.68,z+(k[2]-z)*.7],[k[0]*.97,k[1]*.94,k[2]]],.0045,8);c.ball(k[0],k[1],k[2],r)};
const GLASS=[.035,.050,.085];
// a telescope: outline as [z, radius], eye end first
const tube=(b,x,y,st,o={})=>{b.use(o.col||'black',1).rod(x,y,st,22);b.use(GLASS,4).rod(x,y,[[st[0][0]+.0003,st[0][1]-.003],[st[0][0]-.0005,st[0][1]-.003]],20);const [zo,ro]=st[st.length-1];b.use(GLASS,4).rod(x,y,[[zo-.0002,ro-.0025],[zo-.0008,ro-.0025]],18);
 for(const [z,h,r]of o.top||[]){const a=y+(o.r||.012);b.use(o.col||'black',1).bar(z+r*1.15,z-r*1.15,y,a+.003,r*1.15,x,4);b.loft([[z+r,a+h,a+.001,r,2,x],[z-r,a+h,a+.001,r,2,x]],16,.001)}
 for(const [z,h,r]of o.side||[]){b.use(o.col||'black',1).pin(x+(o.left?-1:1)*(o.r||.012),y,z,r,(o.left?-1:1)*h)}};
const rings=(b,x,y,r,zs,w,c)=>{for(const z of zs)b.use(c||'blue',1).rod(x,y,[[z+w,r+.003],[z-w,r+.003]],20)};
const copy=(from,o)=>({...GUN[from],_m:null,fit:from,pk:undefined,kick:[.026,.075],...o});
// one round at a time under a scope: the fingers come in from the right, below the tube
const under=(d,top)=>{const p0=d.partial;d.partial=function(n,p){if(!p.gOne)return p0.call(this,n,p);const r=p0.call(this,n,p),T=p.gRlM,O=A.FP.one,N=p.gOne;for(const k of r.lift)if(k[1]>top)k[1]=top;
  for(const k of r.R){if(!k[1])continue;const t=k[0]*T-O[0];if(t<.05||t>N*O[1]+.02)continue;const u=t%O[1];if(u>.2&&u<.5){const h=k[1];k[1]={pose:h.pose,q:h.q,at:h.at.clone().add(new V3(.016,u<.33?-(.030-top):-.003,.004))}}}
  for(const g of r.g.slice(1,-1)){g[6]-=.16;g[1]-=.012}return r};return d};

GUN.kar98s=under(copy('kar98',{sight:[0,.048,.030,.069],make(){const m=GUN.kar98.make(),b=new Part(),y=.048;
 tube(b,0,y,[[.029,.0188],[.020,.0195],[-.012,.0195],[-.030,.0133],[-.140,.0133],[-.165,.0195],[-.208,.0202],[-.212,.0195]],{r:.0133,top:[[-.066,.016,.0095]]});rings(b,0,y,.0133,[-.040,-.122],.007);
 // front turret on the receiver ring, rear foot on the bridge
 b.use('blue',1).rod(0,0,[[0,.0004],[-.0004,.0004]],6);b.bar(-.112,-.134,.012,y-.011,.0075,0,3);b.bar(-.106,-.140,.010,.021,.0125,0,4);b.bar(-.032,-.047,.012,y-.011,.0065,0,3.4);b.bar(-.026,-.052,.010,.019,.0125,0,4);b.pin(.0125,.015,-.039,.0055,.006);
 m.scope=b;return m}}),.013);

GUN.pus=under(copy('mosin',{...F.boltGun({k:[.036,-.050,-.056],tr:.098,gz:-.082,turn:1.40,byHand:1}),kick:[.028,.08],sight:[-.002,.054,.042,.064],make(){const m=GUN.mosin.make(),b=new Part(),c=new Part(),x=-.002,y=.054;
 c.use('bright',1).rod(0,0,[[.0088,.0088],[-.070,.0092],[-.151,.0092]]);c.rod(0,0,[[.037,.0095],[.034,.0115],[.016,.0115],[.012,.0092]]);c.rod(0,0,[[-.044,.0112],[-.076,.0112]],14);handle(c,[.036,-.050,-.056],.0088,-.062);m.bolt=c;
 tube(b,x,y,[[.041,.0163],[.002,.0163],[-.001,.0148],[-.052,.0138],[-.094,.0138],[-.096,.0156],[-.127,.0156]],{r:.0138,left:1,top:[[-.044,.010,.0088]],side:[[-.044,.011,.0088]]});
 // the Kochetov mount: a tall plate on the left wall of the receiver, two split rings
 rings(b,x,y,.0140,[-.018,-.074],.006);b.use('blue',1).plate([[-.008,.006],[-.008,.030],[-.012,.042],[-.026,.042],[-.034,.030],[-.058,.030],[-.066,.042],[-.080,.042],[-.084,.030],[-.084,.006]],-.0175,.0026,.0008);for(const z of[-.022,-.070])b.pin(-.020,.014,z,.0048,-.004);
 m.scope=b;return m}}),.016);

GUN.t99s=copy('arisaka',{kick:[.024,.07],sight:[-.021,.036,.108,.066],make(){const m=GUN.arisaka.make(),b=new Part(),x=-.021,y=.036;
 tube(b,x,y,[[.107,.0162],[.090,.0168],[.086,.0142],[.055,.0138],[.052,.0118],[-.012,.0118],[-.016,.0145],[-.080,.0148]],{r:.0118});b.use('blue',1).loft([[-.010,y-.004,-.004,.0062,4,x],[-.074,y-.004,-.004,.0062,4,x]],14);b.plate([[-.004,-.006],[-.004,.012],[-.082,.012],[-.082,-.006]],-.0165,.0022,.0006);b.pin(-.0275,.006,-.020,.0055,-.006);b.wire([[-.030,.006,-.020],[-.033,-.002,-.028],[-.033,-.006,-.036]],.0022,6);
 m.scope=b;return m}});

const cheek=(b,z0,z1,y0,y1,c)=>b.use(c||'dark',0).loft([[z0,y1-.012,y0,.016,2.3],[z0+.030,y1,y0,.0215,2.4],[(z0+z1)/2,y1,y0,.0225,2.4],[z1-.03,y1-.001,y0,.0220,2.4],[z1,y1-.010,y0,.017,2.3]],20);
GUN.hts=under(copy('enfield',{sight:[0,.049,.030,.069],make(){const m=GUN.enfield.make(),b=new Part(),y=.049;
 tube(b,0,y,[[.029,.0180],[-.004,.0184],[-.016,.0125],[-.215,.0125],[-.226,.0165],[-.268,.0170]],{r:.0125,top:[[-.110,.013,.0092]]});rings(b,0,y,.0125,[-.042,-.168],.0065);
 b.use('blue',1).bar(-.034,-.050,.006,y-.010,.0058,-.009,3.4);b.bar(-.026,-.058,.002,.020,.0040,-.0165,4);b.bar(-.160,-.176,.006,y-.010,.0065,0,3.4);b.pin(-.0205,.012,-.042,.006,-.006);cheek(b,.100,.255,-.062,-.028,'walnut');
 m.scope=b;return m}}),.014);

// No. 4 Mk I (T): 1128 mm, bare muzzle behind sight ears, wooden cheek piece, the scope on two pads on the left of the action
GUN.no4t=under({...copy('enfield',{}),...F.boltGun({k:[.034,-.032,.012],tr:.090,gz:-.066,turn:1.1,byHand:1}),muz:[0,0,-.79],sight:[0,.045,.027,.069],
 make(){const P=px(.000614,613,1880,510,.046),z=P.z,y=P.y,b=new Part(),c=new Part(),q=new Part();
  b.use('birch',0).loft(P.st([[52,511,698,19,2.6],[100,503,692,21.5,2.5],[180,500,668,21.5,2.4],[300,499,622,20.5,2.3],[400,498,604,19,2.2],[436,497,601,18,2.2],[452,494,582,17,2.2],[500,487,560,17,2.2],[566,472,542,18.5,2.4]]),22);b.use('brass',4).loft(P.st([[42,513,696,18.5,2.6],[53,511,701,19.4,2.6]]),20,.002);
  cheek(b,z(465),z(180),y(320,522),y(320,471),'dark');
  b.use('blue',1).loft(P.st([[562,459,541,20,3],[611,455,539,21,3.2]]),20);b.use('birch',0).loft(P.st([[608,460,540,21.5,3],[700,461,538,22.5,3],[860,462,537,22,2.8],[1000,470,538,21,2.6],[1345,484,541,19.5,2.4],[1700,500,541,18.5,2.3]]),22);
  b.loft(P.st([[900,429,478,18,2.2],[1340,452,492,17.5,2.2]]),18);b.loft(P.st([[1363,455,494,17.5,2.2],[1700,478,508,16.5,2.2]]),18);
  for(const s of[-1,0,1])b.use([.13,.06,.025],0).bar(z(930),z(1250),y(930,434)-.0008,y(930,430)-.0002,.0012,s*.0075,3,.0004);
  b.use('grey',1).loft(P.st([[1338,451,546,21,2.3],[1364,452,546,20.6,2.3]]),20,.0012);b.loft(P.st([[1715,477,552,20,2.4],[1758,479,552,19.6,2.4]]),20,.0012);b.use('blue',1).loft(P.st([[1698,480,543,18.8,2.4],[1784,484,541,17.5,2.4]]),20,.0014);
  b.rod(0,0,[[z(860),.0140],[z(900),.0118],[z(1400),.0088],[z(1880),.0076]]);b.use('black',5).rod(0,0,[[z(1879),.0040],[z(1882),.0040]],10);
  b.use('blue',1).bar(z(1782),z(1812),.004,.012,.0075,0,4);b.use('black',5).bar(z(1792),z(1800),.010,.0270,.0011,0,6,.0004);for(const s of[-1,1])b.use('blue',1).plate([[z(1778),.006],[z(1778),.024],[z(1786),.033],[z(1806),.033],[z(1814),.024],[z(1814),.006]],s*.0118,.0014,.0005);
  // receiver, magazine, guard
  b.use('blue',1).loft(P.st([[845,430,485,14.6,2.4],[900,434,485,14.2,2.2]]),18);b.loft(P.st([[612,437,486,13,3],[712,432,486,14,3]]),18);for(const s of[-1,1])b.bar(z(700),z(850),y(780,486),y(780,s<0?444:460),.0032,s*.0128,4);b.bar(z(700),z(715),.006,.0165,.0145,0,5);b.bar(z(700),z(845),y(780,492),y(780,480),.012,0,6);
  b.plate(P.o([[682,538],[682,604],[700,606],[822,574],[826,538]]),0,.0112,.0014);for(const s of[-1,1])b.wire([[s*.0114,y(735,545),z(735)],[s*.0114,y(735,590),z(728)]],.0012,6);guard(b,z(586),z(680),y(630,540),y(630,600),z(615));
  c.use('bright',1).rod(0,0,[[z(612),.0088],[z(845),.0086]]);c.use('blue',1).rod(0,0,[[.066,.0098],[.054,.0098],[.052,.0072],[.030,.0072],[.026,.0098],[.004,.0098]]);c.bar(-.010,-.130,.004,.0125,.003,.006,4);handle(c,[.034,-.032,.012],.0092);
  const Y=.045;tube(q,0,Y,[[.026,.0186],[-.018,.0186],[-.045,.0125],[-.146,.0125],[-.150,.0160],[-.190,.0160],[-.194,.0140],[-.262,.0142]],{r:.0140,left:1,top:[[-.170,.013,.0115]],side:[[-.170,.013,.0115]]});rings(q,0,Y,.0125,[-.058,-.136],.007,'black');
  // cast bracket with its two thumb screws
  q.use('black',1).plate([[-.048,Y+.004],[-.048,.012],[-.056,.000],[-.074,.000],[-.080,.018],[-.118,.018],[-.124,.000],[-.142,.000],[-.146,.012],[-.146,Y+.004],[-.128,Y+.004],[-.122,.030],[-.072,.030],[-.066,Y+.004]],-.0185,.0038,.001);for(const w of[-.065,-.133])q.pin(-.0225,.008,w,.0110,-.008);
  const o=GUN.enfield;return {body:b,bolt:c,scope:q,rounds:o.rounds(.056,.0060,.022),strip:o.strip(.0060),one:o.one(.056,.0060,.022)}}},.012);
GUN.no4t.R=REST_R(-.060,.088);GUN.no4t.L=REST_L(-.060,-.32);

// M1903A4: 1097 mm, pistol grip stock, bent bolt, no iron sights at all, the Weaver low in a Redfield mount
GUN.a4s=under({...copy('kar98',{}),...F.boltGun({k:[.034,-.029,-.014],tr:.106,gz:-.066,turn:1.35}),muz:[0,0,-.768],brass:[.063,.006],sight:[0,.042,.010,.064],
 make(){const P=px(.000603,600,570,157,.0115),z=P.z,y=P.y,b=new Part(),c=new Part(),q=new Part();
  b.use('walnut',0).loft(P.st([[62,213,402,19,2.6],[110,207,395,21.5,2.5],[200,204,372,21.5,2.4],[300,203,346,21,2.3],[380,205,322,20,2.2],[435,207,317,19,2.2],[466,212,331,18,2.2],[488,207,303,17.5,2.2],[520,194,265,17.5,2.3],[560,178,250,19,2.5],[600,171,246,21.5,2.8],[660,167,244,23,3],[760,164,240,23,3],[900,166,234,22.5,2.8],[1100,167,228,21,2.5],[1278,166,223,19.5,2.4]]),22);b.use('blue',1).loft(P.st([[50,215,400,18.5,2.6],[63,212,404,19.4,2.6]]),20,.002);
  b.use('walnut',0).loft(P.st([[892,129,170,18.5,2.2],[960,128,170,18.5,2.2],[1278,146,172,17.5,2.2]]),18);b.loft(P.st([[1298,148,219,19,2.3],[1500,150,214,18,2.3],[1676,152,209,17,2.3]]),22);
  b.use('blue',1).loft(P.st([[1276,144,226,20.4,2.3],[1299,146,225,20,2.3]]),20,.0012);b.loft(P.st([[1674,153,211,18,2.4],[1742,155,208,16.8,2.4]]),20,.0014);b.wire([[0,y(1285,225),z(1290)],[.008,y(1285,236),z(1284)],[-.008,y(1285,236),z(1284)],[0,y(1285,225),z(1290)]],.0016,6);
  b.use('park',1).rod(0,0,[[z(885),.0145],[z(925),.0122],[z(1300),.0090],[z(1870),.0078]]);b.use('black',5).rod(0,0,[[z(1869),.0040],[z(1872),.0040]],10);
  b.use('park',1).loft(P.st([[838,132,172,14.6,2.4],[892,132,172,14.4,2.2]]),18);b.loft(P.st([[640,140,172,13,2.8],[716,134,172,14,2.6]]),18);for(const s of[-1,1])b.bar(z(712),z(842),y(780,172),y(780,s<0?151:158),.0030,s*.0125,4);b.bar(z(712),z(842),y(780,180),y(780,168),.012,0,6);
  b.use('blue',1).bar(z(700),z(815),y(760,250),y(760,240),.0105,0,5);guard(b,z(572),z(652),y(610,248),y(610,292),z(602));
  c.use('bright',1).rod(0,0,[[z(612),.0092],[z(838),.0090]]);c.use('blue',1).rod(0,0,[[z(552),.0088],[z(560),.0088],[z(562),.0052],[z(580),.0052],[z(584),.0110],[z(612),.0110]]);c.bar(z(590),z(606),.008,.0195,.0030,0,3);handle(c,[.034,-.029,-.014],.0088);
  const Y=.042;tube(q,0,Y,[[.009,.0168],[-.024,.0168],[-.034,.0095],[-.238,.0095],[-.242,.0145],[-.292,.0147]],{r:.0095,top:[[-.202,.0125,.0085]],side:[[-.202,.012,.0085]]});rings(q,0,Y,.0095,[z(706),z(873)],.0065);
  // Redfield base over the open action
  q.use('blue',1).loft([[z(655),.024,.014,.0095,4],[z(715),.024,.014,.0095,4]],14);q.loft([[z(838),.026,.014,.0095,4],[z(890),.026,.014,.0095,4]],14);q.bar(z(712),z(842),.0165,.0225,.0052,-.0045,4);for(const x of[706,873])q.bar(z(x-9),z(x+9),.020,Y-.007,.0065,0,3.4);for(const s of[-1,1])q.pin(s*.0065,.026,z(706),.005,s*.006);
  const o=GUN.kar98;return {body:b,bolt:c,scope:q,rounds:o.rounds(.063,.006,.021),strip:o.strip(.006),one:o.one(.063,.006,.021)}}},.012);
GUN.a4s.R=REST_R(-.062,.066);GUN.a4s.L=REST_L(-.052,-.31);

// M40: the Marines' Remington 700 with a heavy barrel and the green Redfield, 1105 mm
const GREEN=[.060,.070,.034];
GUN.m40=under({...copy('kar98',{}),...F.boltGun({k:[.040,-.046,.006],tr:.088,gz:-.050,turn:1.15}),muz:[0,0,-.766],brass:[.051,.0059],sight:[0,.037,.062,.080],
 make(){const P=px(.000656,650,650,698,.0186),z=P.z,y=P.y,b=new Part(),c=new Part(),q=new Part();
  b.use('walnut',0).loft(P.st([[142,770,956,19.5,2.6],[190,758,940,21.5,2.5],[260,745,912,22,2.4],[360,744,876,21.5,2.3],[455,745,857,20,2.2],[478,747,874,19,2.2],[500,755,880,18,2.2],[525,756,872,17.5,2.2],[548,750,834,18,2.3],[590,739,806,20,2.6],[640,725,801,22,2.8],[700,718,797,23,3],[850,718,792,23.5,2.9],[1000,719,781,23.5,2.7],[1150,718,769,22,2.5],[1270,718,762,20,2.3],[1304,726,752,15,2.2]]),22);b.use('black',5).loft(P.st([[130,772,962,19,2.6],[143,769,960,20,2.6]]),20,.002);
  b.use('park',1).rod(0,0,[[z(888),.0152],[z(930),.0135],[z(1300),.0122],[z(1814),.0114],[z(1818),.0100]],18);b.use('black',5).rod(0,0,[[z(1817),.0040],[z(1820),.0040]],10);
  b.use('blue',1).rod(0,0,[[z(828),.0165],[z(890),.0165]],20);b.loft(P.st([[655,683,722,14,2.4],[730,680,722,16,2.2]]),18);for(const s of[-1,1])b.bar(z(728),z(832),y(780,722),y(780,s<0?690:703),.0030,s*.0138,4);b.bar(z(728),z(832),y(780,728),y(780,714),.013,0,6);
  b.bar(z(640),z(840),y(740,803),y(740,794),.0100,0,5);guard(b,z(614),z(696),y(655,800),y(655,850),z(656));
  c.use('bright',1).rod(0,0,[[z(664),.0088],[z(826),.0088]]);c.use('blue',1).rod(0,0,[[z(624),.0085],[z(640),.0105],[z(668),.0105]]);handle(c,[.040,-.046,.006],.0100,-.010);
  const Y=.037;tube(q,0,Y,[[.061,.0205],[.050,.0212],[.018,.0205],[.004,.0140],[-.002,.0165],[-.022,.0165],[-.024,.0127],[-.166,.0127],[-.228,.0228],[-.264,.0236]],{col:GREEN,r:.0127,top:[[z(808),.009,.0100]],side:[[z(808),.009,.0100]]});for(const w of[-.004,-.010,-.016])q.use('black',5).rod(0,Y,[[w,.0169],[w-.0022,.0169]],22);
  rings(q,0,Y,.0127,[z(724),z(870)],.0070,'black');q.use('blue',1).loft([[z(702),.0225,.015,.0085,4],[z(890),.0225,.015,.0085,4]],14);for(const x of[724,870])q.bar(z(x-10),z(x+10),.020,Y-.010,.0075,0,3.4);
  const o=GUN.kar98;return {body:b,bolt:c,scope:q,rounds:o.rounds(.051,.0059,.019),strip:o.strip(.0059),one:o.one(.051,.0059,.019)}}},.009);
GUN.m40.R=REST_R(-.066,.075);GUN.m40.L=REST_L(-.056,-.27);

for(const k in R)GUN[k].R.stock=1; // cheek on the stock: the trigger hand is out of the picture while aiming (fprig.js)
// behind the scope the bolt is worked with the cheek on the stock: the rifle hardly moves
for(const k in R){const d=GUN[k],c0=d.cycle;d.cycle=function(n,p){const r=c0.call(this,n,p),q=1-.72*ease(p.ads);for(const g of r.g)for(let i=1;i<7;i++)g[i]*=q;return r}}
// ---------- the scope ----------
// tier 2: the lens is drawn every second frame; 1: every third, coarser; 0: no second picture at all, the whole view is enlarged behind a black mask (the cheap old way)
const SC=A.SCOPE={tier:null,every:[1,3,2],size:[0,230,460],glass:.0165,rate:0,n:0,force:null};
const touch=()=>A.CTRL.phone;
const tier=()=>{if(SC.force!==null)return SC.force;if(SC.tier===null)SC.tier=A.sel&&A.sel.q==='low'||touch()?1:2;if(!A.renderer.capabilities.isWebGL2)return 0;return SC.tier};
const scoped=p=>p&&p.foot&&!p.fly&&p.alive&&p.cur==='gun'&&p.gun&&p.gun.scope&&!A.rangeOpen?p.gun.scope:null;
A.scopeOn=p=>{const s=scoped(p);return s&&p.ads>.5?s:null};
const mag=(p,s)=>s.zoom?s.zoom[p.zoomI||0]:s.mag,IRON=Math.tan(22*D2R);
// Field of view. Around the lens the view stays the normal one; only the cheap scope narrows it all
{const f0=S.fov;S.fov=function(){const s=scoped(this);if(!s)return f0.call(this);const g=this.gun,o=g.fov;if(tier()>0)g.fov=62;const v=f0.call(this);g.fov=o;if(tier()===0&&this.ads>.9)return 2*Math.atan(IRON/mag(this,s))/D2R;return v}}
{const l0=S.look;S.look=function(dx,dy,k){const s=scoped(this);if(s&&tier()>0)k*=1+(1/Math.pow(mag(this,s)*1.55,.85)-1)*ease(this.ads);return l0.call(this,dx,dy,k)}}
{const w0=S.wheel;S.wheel=function(d){const s=scoped(this);if(s&&this.ads>.5){if(s.zoom){const i=clamp((this.zoomI||0)-d,0,s.zoom.length-1);if(i!==this.zoomI&&window.SFX)SFX.ui(0);this.zoomI=i;SC.n=0}return}return w0.call(this,d)}}
// the scope is set to 200 m: closer the shot goes a touch high, farther it drops
{const s0=S.shoot;S.shoot=function(){const s=scoped(this);if(!s||this.ads<.9)return s0.call(this);const d0=this.dir;this.dir=function(o){d0.call(this,o);o.y+=SC.zero;return o.normalize()};try{return s0.call(this)}finally{delete this.dir}}}
SC.zero=.5*9.81*200/(820*820);

let RT=null,cam=null,L=null;const _i=new T.Matrix4(),_e=new V3(),_q=new T.Quaternion(),_sz=new T.Vector2(),lastQ=new T.Quaternion();
const VS='varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS=`precision highp float;varying vec2 u;uniform sampler2D tS;uniform vec2 sh,eye;uniform float mg,er,aa,blk,ret,gp,gr,fr;
float bar(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return 1.-smoothstep(-aa,aa,max(d.x,d.y));}
float bay(vec2 c){c=floor(mod(c,4.));float a=mod(c.x,2.),b=mod(c.y,2.),d=floor(c.x*.5),e=floor(c.y*.5);return (4.*mod(2.*a+3.*b,4.)+mod(2.*d+3.*e,4.)+.5)/16.;}
void main(){float r=length(u);if(r>1.)discard;vec2 q=u*(1.+.035*r*r*r*r);vec2 cl=vec2(0.);if(blk>0.){cl=floor(q/blk);q=(cl+.5)*blk;}
 vec3 c=texture2D(tS,.5+.5*(q+sh)/mg).rgb;
 if(blk>0.){float l=dot(c,vec3(.3,.59,.11));vec3 g=mix(vec3(l),c,.86)*vec3(1.02,.98,.88);g*=mix(1.,.62+.42*smoothstep(.02,.7,l),.8);c=mix(c,g,gr);c=floor(clamp(c,0.,1.)*31.+bay(cl))/31.;}
 c*=vec3(.96,.985,.93);c*=1.-.22*r*r;
 float t=max(aa*1.1,.0060),k=0.;
 if(ret<.5)k=max(bar(u,vec2(0.),vec2(1.,t)),bar(u,vec2(0.),vec2(t,1.)));
 else if(ret<1.5){float w=.030,tip=clamp(-u.y/.07,0.,1.);k=max(u.y<0.?1.-smoothstep(w*tip-aa,w*tip+aa,abs(u.x)):0.,max(bar(u,vec2(-(.5+gp),0.),vec2(.5,w*.85)),bar(u,vec2(.5+gp,0.),vec2(.5,w*.85))));}
 else if(ret<2.5){float tip=clamp(-u.y/.16,0.,1.),w=.028*tip;k=max(u.y<0.?1.-smoothstep(w-aa,w+aa,abs(u.x)):0.,bar(u,vec2(0.),vec2(1.,t)));}
 else if(ret<3.5){k=max(bar(u,vec2(0.),vec2(1.,t)),bar(u,vec2(0.),vec2(t,1.)));for(int i=1;i<5;i++){float a=float(i)*.13;k=max(k,bar(u,vec2(0.,-a),vec2(i==2||i==4?.06:.035,t)));k=max(k,max(bar(u,vec2(a,0.),vec2(t,.03)),bar(u,vec2(-a,0.),vec2(t,.03))));}}
 else{k=max(bar(u,vec2(0.),vec2(1.,t)),bar(u,vec2(0.),vec2(t,1.)));k=max(k,max(bar(u,vec2(0.,.30),vec2(1.,t)),bar(u,vec2(0.,.44),vec2(1.,t))));}
 if(ret>3.5){vec2 g=u-vec2(.42,-.44);float e=g.y>.08?length(vec2(g.x,g.y-.08))-.085:max(abs(g.x)-.085,-.17-g.y),y=(g.y+.13)/.052,i=floor(y+.5);c=mix(c,vec3(.02),.72*(1.-smoothstep(-aa,aa,e)));if(i>=0.&&i<5.)c=mix(c,vec3(.78,.76,.62),(1.-smoothstep(t*.8-aa*.5,t*.8+aa*.5,abs(y-i)*.052))*step(abs(g.x+(mod(i,2.)<.5?.0:.018)),mod(i,2.)<.5?.055:.034));}
 c=mix(c,mix(vec3(.012),vec3(.05,.55,.10),fr),k);
 // black round the picture: the edge of the tube, and the shadow that slides in when the eye is off the middle
 float d=1.-smoothstep(.945,.985,r);d*=1.-smoothstep(er-.20,er,length(u+eye*2.4));d*=1.-smoothstep(er+.05,er+.30,length(eye)*2.4+.75);
 gl_FragColor=vec4(c*d,1.);}`;
function setup(){RT=new T.WebGLRenderTarget(16,16,{depthBuffer:true,stencilBuffer:false});RT.texture.generateMipmaps=false;cam=new T.PerspectiveCamera(8,1,.5,1000);
 const m=new T.Mesh(new T.CircleGeometry(1,48),new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,depthWrite:false,uniforms:{tS:{value:RT.texture},sh:{value:new T.Vector2()},eye:{value:new T.Vector2()},mg:{value:1},er:{value:1.12},aa:{value:.01},blk:{value:0},ret:{value:0},gp:{value:0},gr:{value:1},fr:{value:0}}}));m.frustumCulled=false;m.matrixAutoUpdate=false;const s=new T.Scene();s.add(m);s.matrixWorldAutoUpdate=false;L={s,m,u:m.material.uniforms}}
const PX=['uH','px','h'],MG=1.14; // a little more than the lens shows, so that turning between two pictures has something to show
// The ground is one big mesh, far the largest thing in the lens although hardly any of it shows. For the lens it is cut into tiles that share its corners,
// so craters show too, and only the tiles in sight are drawn. Hidden outside the lens' picture
let GR=null;A.groundTiles=sc=>ground(sc);function ground(sc){if(GR&&GR.sc===sc)return GR;GR={sc,big:null,t:[]};let b=null,bn=6e4;for(const o of sc.children){if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.geometry.groups.length)continue;const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;if(n>bn){bn=n;b=o}}if(!b)return GR;
 const g=b.geometry,P=g.attributes.position,I=g.index&&(b.userData.full||g.index.array),n=bn*3,TI=new Int16Array(bn),PO=new Int32Array(bn);g.computeBoundingBox();const B=g.boundingBox,K=12,w=(B.max.x-B.min.x)/K,d=(B.max.z-B.min.z)/K,L=Array.from({length:K*K},()=>[]);if(!(w>10&&d>10))return GR;
 for(let i=0;i<n;i+=3){const a=I?I[i]:i,q=I?I[i+1]:i+1,c=I?I[i+2]:i+2,u=clamp(Math.floor(((P.getX(a)+P.getX(q)+P.getX(c))/3-B.min.x)/w),0,K-1),v=clamp(Math.floor(((P.getZ(a)+P.getZ(q)+P.getZ(c))/3-B.min.z)/d),0,K-1);TI[i/3]=v*K+u;PO[i/3]=L[v*K+u].length;L[v*K+u].push(a,q,c)}
 const by=[];GR.cut=(k,to)=>{const m=by[TI[k]];if(!m)return;const J=m.geometry.index,p=PO[k];for(let i=0;i<3;i++)J.array[p+i]=to===null?I[k*3+i]:to;J.needsUpdate=true}; // shell holes (holes.js)

 L.forEach((l,i)=>{if(!l.length)return;const t=new T.BufferGeometry();for(const k in g.attributes)t.setAttribute(k,g.attributes[k]);t.setIndex(new T.BufferAttribute(P.count>65535?new Uint32Array(l):new Uint16Array(l),1));const x=B.min.x+(i%K+.5)*w,z=B.min.z+(Math.floor(i/K)+.5)*d;let y0=1e9,y1=-1e9;for(const a of l){const y=P.getY(a);if(y<y0)y0=y;if(y>y1)y1=y}t.boundingSphere=new T.Sphere(new V3(x,(y0+y1)/2,z),Math.hypot(w,d)/2+(y1-y0)/2+8);
  const m=new T.Mesh(t,b.material);m.name='lens ground';m.visible=false;m.receiveShadow=b.receiveShadow;m.renderOrder=b.renderOrder;m.matrixAutoUpdate=false;m.matrix.copy(b.matrixWorld);sc.add(m);GR.t.push(m);by[i]=m});GR.big=b;if(b===A.terrain&&A.lensAll)A.lensAll(GR.cut);return GR}
A.lensCut=(k,to)=>{if(GR&&GR.sc===A.scene&&GR.big===A.terrain&&GR.cut)GR.cut(k,to)};
// the enlarged picture. half: tangent of half the lens' field
function picture(rn,half,want){const c=A._cam,sc=A.scene;if(!c||!sc)return;const N=want;if(RT.width!==N)RT.setSize(N,N);
 cam.position.copy(c.position);cam.quaternion.copy(c.quaternion);cam.fov=2*Math.atan(half*MG)/D2R;cam.near=c.near<.299?c.near:.6;cam.far=c.far;cam.aspect=1;cam.updateProjectionMatrix();cam.updateMatrixWorld();lastQ.copy(c.quaternion);
 A.cullVeg(cam,A.vegFar||c.far);const on=A.ps.on,sn=A.snap.value,sx=sn.x,sy=sn.y,nr=A.psNear&&A.psNear.value,n0=nr&&nr.clone(),m=A.ps.m;sn.set(N/2,N/2);if(on&&nr&&m){const z=.7/Math.tan(cam.fov*Math.PI/360);nr.set(m.near[0]*z,m.near[1]*z,2)}
 rn.getDrawingBufferSize(_sz);const pts=[];for(const o of sc.children)if(o.isPoints&&o.material.uniforms)for(const k of PX){const v=o.material.uniforms[k];if(v){pts.push([v,v.value]);v.value*=N/_sz.y}}
 const g=A.grassIm,gv=g&&g.visible,old=rn.getRenderTarget(),sh=rn.shadowMap.autoUpdate,ac=rn.autoClear;const gd=ground(sc),bv=gd.big&&gd.big.visible;if(bv){gd.big.visible=false;for(const t of gd.t){t.material=gd.big.material;t.visible=true}}if(g)g.visible=false;rn.shadowMap.autoUpdate=false;rn.autoClear=true;
 try{rn.setRenderTarget(RT);rn.render(sc,cam)}finally{rn.setRenderTarget(old);rn.shadowMap.autoUpdate=sh;rn.autoClear=ac;if(bv){gd.big.visible=true;for(const t of gd.t)t.visible=false}if(g)g.visible=gv;for(const[v,a]of pts)v.value=a;sn.set(sx,sy);if(nr)nr.copy(n0)}SC.pics=(SC.pics||0)+1}
// frame times with and without the scope: when the scope is what makes it slow, or it runs under 22 pictures a second anyway, the next cheaper one takes over
const M=SC.ms={off:0,on:0,t:0,last:0};
function watch(on){const n=performance.now(),d=n-M.last;M.last=n;if(!(d>0&&d<400))return;if(!on){M.off+=(d-M.off)*(M.off?.04:1);M.t=0;M.on=0;return}if(!M.t)M.t=n;if(n-M.t<250)return;M.on+=(d-M.on)*(M.on?.06:1);
 if(n-M.t>1500&&SC.force===null&&SC.tier>0&&(M.on>1000/36&&M.on>1.15*(M.off||M.on)||M.on>1000/22)){SC.tier--;M.t=0;M.on=0;SC.n=0;SC.stepped=(SC.stepped||0)+1}}
const h0=A.ps.hands;
A.ps.hands=function(rn,p){const s=scoped(p),k=s?tier():0;if(s&&(!GR||GR.sc!==A.scene)&&A.scene)ground(A.scene);if(s||SC.was)watch(!!s&&p.ads>.9);SC.was=s;if(!s||p.ads<.2){SC.n=0;return h0.call(this,rn,p)}
 if(A.nv&&A.nv.on&&p.ads>.6&&A.nv.off)A.nv.off(); // one eyepiece at a time
 if(k===0){if(p.ads<=.9)h0.call(this,rn,p);else{p.gunPose&&p.hands&&(p.hands.gun.at=p.swayT)}return}
 if(!RT)setup();
 h0.call(this,rn,p);
 const h=p.hands,d=h.gun.def,[x,y,z,D]=d.sight,R=SC.glass*(d.glass||1),g=h.g;g.updateMatrixWorld(true);_i.copy(g.matrixWorld).invert();_e.set(0,0,0).applyMatrix4(_i);
 rn.getDrawingBufferSize(_sz);const dist=Math.max(.03,_e.z-z),half=Math.tan(h.cam.fov*D2R/2),frac=R/(D*half),m=mag(p,s),tl=frac*IRON/m; // half the lens' height on the screen; tangent of half its field
 SC.frac=frac;if(p.ads>.55&&(SC.n<=0||SC.m!==m)){SC.m=m;SC.n=SC.every[k];picture(rn,tl,Math.max(64,Math.min(SC.size[k],Math.ceil(frac*_sz.y*MG*(k===1?.62:1)))))}SC.n--;
 const u=L.u,c=A._cam;if(c){_q.copy(lastQ).invert().multiply(c.quaternion);_e.set(0,0,-1).applyQuaternion(_q);u.sh.value.set(clamp(_e.x/-_e.z/tl,-1.5,1.5),clamp(_e.y/-_e.z/tl,-1.5,1.5));_e.set(0,0,0).applyMatrix4(_i)}
 u.mg.value=MG;u.eye.value.set((_e.x-x)/R,(_e.y-y)/R);u.er.value=1.16-Math.min(.5,Math.abs(dist/D-1)*.55);u.aa.value=1.3/(frac*_sz.y*.5);u.ret.value=s.ret;u.gp.value=s.gap||.16;u.fr.value=0;
 const on=A.ps.on;u.blk.value=on?2/(frac*A.ps.m.lines*1.7):0;u.gr.value=/dusk|night|ember/.test(A.weather&&A.weather.name||'')?.45:1;
 L.m.matrix.makeScale(R,R,1).setPosition(x,y,z+.0006);L.m.matrixWorld.multiplyMatrices(g.matrixWorld,L.m.matrix);L.m.material.depthTest=!on;
 const ac=rn.autoClear;rn.autoClear=false;rn.render(L.s,h.cam);rn.autoClear=ac};
// ---------- holding your breath: only in a scope. ui.js sets inp.hb while the key is down, infantry.js multiplies the sway with what breath() gives back ----------
const B=A.BREATH={hold:5,back:7,min:.25,still:.07,gasp:1.7,gaspT:1.6}; // seconds you can hold it, seconds to get it all back, least air to start, sway left, sway when you ran out and for how long
S.breath=function(dt){const on=!!A.scopeOn(this);if(this.brA===undefined){this.brA=1;this.brK=1;this.brG=0}const want=on&&(this.inp.hb||A.breathBtn&&this===A.player);if(!want)this.brOut=false;
 this.br=!!want&&!this.brOut&&(this.br||this.brA>=B.min);if(this.br){this.brA-=dt/B.hold;if(this.brA<=0){this.brA=0;this.br=false;this.brOut=true;this.brG=B.gaspT}}else this.brA=Math.min(1,this.brA+dt/B.back);
 this.brG=Math.max(0,this.brG-dt);const to=this.br?B.still:this.brG>0?B.gasp:1;this.brK+=(to-this.brK)*(1-Math.exp(-(this.br?9:4)*dt));return on||this.brK>1.01?this.brK:1};
// a phone gets a button for the left thumb, the right one aims and fires; it fills with the air you have left
let bb=null;const bbShow=(p,on)=>{if(!bb){if(!on)return;const st=document.createElement('style');st.textContent='#bBreath{left:26px;bottom:122px;width:76px;height:76px;font-size:13px;line-height:1.1}body:not(.touch) #bBreath,body.cfg #bBreath,#bBreath.hide{display:none}';document.head.appendChild(st);
  bb=document.createElement('button');bb.id='bBreath';bb.className='tb hide';bb.textContent='HOLD BREATH';document.body.appendChild(bb);const f=v=>e=>{e.preventDefault();e.stopPropagation();A.breathBtn=v};bb.addEventListener('touchstart',f(true),{passive:false});for(const k of['touchend','touchcancel'])bb.addEventListener(k,f(false),{passive:false});bb.addEventListener('mousedown',f(true));addEventListener('mouseup',()=>{A.breathBtn=false});addEventListener('blur',()=>{A.breathBtn=false})}
 if(bb.classList.contains('hide')===on){bb.classList.toggle('hide',!on);if(!on)A.breathBtn=false}if(on){const a=Math.round(p.brA*50)*2,s=a+(p.br?'b':'')+(p.brOut?'o':'');if(bb._s!==s){bb._s=s;const c=p.brOut?'rgba(190,60,40,.8)':p.br?'rgba(215,194,123,.8)':'rgba(120,115,80,.65)';bb.style.background=`linear-gradient(to top,${c} ${a}%,rgba(30,30,20,.55) ${a}%)`}}};
{const d0=S.draw;S.draw=function(){const r=d0.apply(this,arguments);if(!A.HEADLESS&&(bb||document.body.classList.contains('touch')))bbShow(this,!!A.scopeOn(this)&&this.brA!==undefined&&document.body.classList.contains('touch'));return r}}
// with a keyboard: the key and a bar of air, under the lens (beside it when the scope fills the screen)
function breathBar(p,c,x,y){const key=A.keyLabel?A.keyLabel('i_breath'):'';if(!key||p.brA===undefined)return;const t=p.brOut?'Out of breath':p.br?'Holding breath':`Hold ${key} to hold your breath`,w=120;c.save();c.font='19px VT323,monospace';c.textAlign='center';c.textBaseline='middle';c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.75)';c.strokeText(t,x,y);c.fillStyle=p.brOut?'#ff8a6a':p.br?'#ffe14a':'#e9e2c8';c.fillText(t,x,y);
 if(p.br||p.brA<.995){c.fillStyle='rgba(0,0,0,.6)';c.fillRect(x-w/2-1,y+12,w+2,7);c.fillStyle=p.brOut||p.brA<B.min?'#e0573c':'#ffe14a';c.fillRect(x-w/2,y+13,w*p.brA,5)}c.restore()}
// ---------- on the screen ----------
{const d0=S.drawMore;S.drawMore=function(c,W,Hh,cm){const s=A.scopeOn(this);if(!s)return d0&&d0.call(this,c,W,Hh,cm);const k=tier(),x=W/2,y=Hh/2,r=k?Hh/2*(SC.frac||.46):Hh*.44;
 c.save();c.beginPath();c.arc(x,y,r-2,0,7);c.clip();c.clearRect(0,0,W,Hh);c.restore(); // no speech bubble or name covers the lens
 if(k===0&&this.ads>.9)mask(c,W,Hh,r,s,this);
 c.save();c.beginPath();c.rect(0,0,W,Hh);c.moveTo(x+r+4,y);c.arc(x,y,r+4,0,-7,true);c.clip();if(d0)d0.call(this,c,W,Hh,cm);c.restore();
 for(const a of this.arcs||[]){const an=-(Math.atan2(a.x-this.pos.x,a.z-this.pos.z)-this.yaw)-Math.PI/2;c.globalAlpha=Math.min(1,a.t*1.4);c.strokeStyle='#e23a28';c.lineWidth=7;c.beginPath();c.arc(x,y,r+18,an-.3,an+.3);c.stroke()}c.globalAlpha=1;
 if(!document.body.classList.contains('touch'))k?breathBar(this,c,x,y+r+(s.zoom?38:20)):breathBar(this,c,Math.max(125,x-r-130),y);
 if(s.zoom){c.font='17px VT323,monospace';c.textAlign='center';c.textBaseline='middle';c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.7)';const t=mag(this,s)+'x';c.strokeText(t,x,y+r+16);c.fillStyle='#e9e2c8';c.fillText(t,x,y+r+16);c.textAlign='left'}}}
function mask(c,W,Hh,r,s,p){const x=W/2,y=Hh/2;c.fillStyle='#050505';c.beginPath();c.rect(0,0,W,Hh);c.moveTo(x+r,y);c.arc(x,y,r,0,-7,true);c.fill();c.lineWidth=r*.05;c.strokeStyle='rgba(0,0,0,.55)';c.beginPath();c.arc(x,y,r*.985,0,7);c.stroke();
 c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();const col=c.fillStyle=c.strokeStyle='#080808',ln=(a,b,d,e,w)=>{c.lineWidth=w;c.beginPath();c.moveTo(x+a*r,y-b*r);c.lineTo(x+d*r,y-e*r);c.stroke()};void col;const post=w=>{c.beginPath();c.moveTo(x,y);c.lineTo(x-r*.03,y+r*w);c.lineTo(x-r*.03,y+r);c.lineTo(x+r*.03,y+r);c.lineTo(x+r*.03,y+r*w);c.fill()};
 if(s.ret===1){post(.07);const g=s.gap||.16;ln(-1,0,-g,0,r*.05);ln(g,0,1,0,r*.05)}else if(s.ret===2){post(.16);ln(-1,0,1,0,1.6)}else{ln(-1,0,1,0,1.6);ln(0,-1,0,1,1.6);if(s.ret===3)for(let i=1;i<5;i++){const a=i*.13;ln(-.05,-a,.05,-a,1.6);ln(a,-.03,a,.03,1.6);ln(-a,-.03,-a,.03,1.6)}if(s.ret===4){ln(-1,.3,1,.3,1.4);ln(-1,.44,1,.44,1.4);c.globalAlpha=.72;c.fillStyle='#050505';c.fillRect(x+.335*r,y+.36*r,.17*r,.25*r);c.globalAlpha=1;c.strokeStyle='#c7c29e';for(let i=0;i<5;i++)ln(.365,-.57+i*.052,i%2?.44:.475,-.57+i*.052,1.4)}}c.restore()}
})(window.AH);
