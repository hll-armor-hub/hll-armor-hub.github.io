// Names painted on American tanks, WWII and Vietnam (Kevin, 12-29; one of them must be exactly "RazBora"). Never on British, Soviet, Australian or enemy vehicles.
// The name comes from the match seed, map and place in the team (like camos.js), never from A.rand or Math.random, so everyone in a match reads the same name on the same tank.
// A tank that comes back keeps its crew's name. Load after camos.js and before range.js. Rules for the lists: capitals only (except RazBora), at most 15 letters, no slurs, nothing crude.
(function(){
const A=window.AH=window.AH||{},T=window.THREE;
const L=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
const NAMES={
 ww2:L(`COBRA KING,THUNDERBOLT,IN THE MOOD,HURRICANE,CANNONBALL,FURY,BLOCKBUSTER,BATTLIN' BETTY,BROOKLYN BOY,BUCKEYE,BLACK JACK,BULLDOG,BOOMERANG,BOUND FOR HOME,BIG MIKE,
 ALABAMA,AVENGER,ACE HIGH,ANNIE OAKLEY,ARKANSAS KID,APPLE PIE,CALAMITY JANE,CAROLINA MOON,CHATTANOOGA,COMANCHE,CYCLONE,CORN FED,CHICAGO,DAISY MAE,DELTA QUEEN,DEVIL DOG,DYNAMITE,DREADNOUGHT,DUST BOWL,
 EAGLE EYE,EL PASO,EIGHT BALL,EARLY BIRD,FLYING HOME,FULL HOUSE,FIREBALL,FIVE ACES,GERONIMO,GOLDEN GATE,GRIZZLY,GEORGIA PEACH,GOOD ENOUGH,GLORY BOUND,HARD LUCK,HELLCAT,HOMESICK,HAYMAKER,HIGH NOON,
 IRON HORSE,IRON MULE,INVADER,INDIANA,JERSEY BOUNCE,JACKPOT,JUGGERNAUT,JITTERBUG,KENTUCKY,KNOCKOUT,KANSAS CITY,LADY LUCK,LONE STAR,LITTLE JOE,LAST CALL,LIBERTY BELL,LOUISIANA,MAD HATTER,MONTANA,MISS MOLLY,MUSTANG,
 NO SALE,NEVADA GAL,NIGHT OWL,OLD GLORY,OLD FAITHFUL,OKLAHOMA,PEARL HARBOR,PAPER DOLL,PAYDAY,PISTOL PETE,QUEEN BEE,RAMBLIN' WRECK,ROUGHNECK,RED RIVER,ROSIE,SHOWBOAT,SEVENTH INNING,STARDUST,SOUTHPAW,SWEET SUE,SLUGGER,
 TEXAS ROSE,TENNESSEE,TOMAHAWK,TROUBLE,THE KID,UNCLE SAM,VICTORY,VAGABOND,WILDCAT,WAR EAGLE,WYOMING,YANKEE CLIPPER,YELLOW ROSE,ZEPHYR`),
 vn:L(`PAINT IT BLACK,BAD MOON,HOUND DOG,PURPLE HAZE,WAR PIG,FOXY LADY,FORTUNATE SON,BORN TO BE WILD,RING OF FIRE,HARD RAIN,HOTEL ALPHA,HEARTBREAKER,
 WIDOW MAKER,PEACE MAKER,THE UNDERTAKER,JUDGE AND JURY,DEALER'S CHOICE,ACE OF SPADES,DEAD MAN'S HAND,SNAKE EYES,HIGH ROLLER,LUCKY STRIKE,BAD NEWS,HARD TIMES,HARD CORE,SHORT TIMER,SHORT FUSE,
 IRON COFFIN,IRON MAIDEN,IRON PIG,STEEL TIGER,WAR WAGON,BATTLE WAGON,MUD PUPPY,SWAMP FOX,SWAMP RAT,RIVER RAT,RED CLAY,DUST DEVIL,MONSOON,MUD SLINGER,BUSH HOG,BUSHMASTER,ROAD RUNNER,JUNGLE CAT,NIGHT TRAIN,MIDNIGHT RIDER,
 BLACK CAT,BLACK WIDOW,BAD ATTITUDE,THE ENFORCER,THE EXECUTIVE,THE INTRUDER,THE PROPHET,OUTLAW,RENEGADE,DESPERADO,GUNSLINGER,HELL RAISER,HELLBOUND,HELL ON WHEELS,CRAZY HORSE,EASY RIDER,RESTLESS,
 GRIM REAPER,PALE RIDER,JUDGMENT DAY,DOOMSDAY,BRIMSTONE,HAMMER DOWN,HOMEWARD BOUND,HOME BY XMAS,THE LAST RESORT,WORLD TOUR,NO REFUNDS,PAID IN FULL,POOR BOY,COOL HAND,DETROIT IRON,MOTOR CITY,GTO,SUPER SPORT,BOSS MAN,
 DIAMONDBACK,COPPERHEAD,COTTONMOUTH,RATTLER,WOLVERINE,MAD DOG,TOP CAT,BIG BERTHA,MISS BEHAVIN',MOTHER'S WORRY,GEORGIA BOY,BAMA BOUND,TEXAS TEA,SUDDEN DEATH,THUNDER ROAD,PROUD MARY`)};
const MY='RazBora',ODDS=1/3; // in one match out of three, one American tank is RazBora
// where it goes, in the tank's own metres. hull = both hull sides, behind the star: [height, centre, longest, letter height, distance from the middle]; gun = both sides of the barrel: [from, to, radius, letter height].
// The 37 mm guns are too thin to letter
const S75=[.95,2.8,.086,.15],SPOT={m26:{gun:[1.1,3.1,.086,.16]},m4:{hull:[1.24,-1.38,1.75,.34,1.315],gun:S75},m4n:{hull:[1.40,-1.45,1.75,.24,1.318],gun:[1.3,2.0,.066,.13]},m105:{hull:[1.24,-1.38,1.7,.34,1.29],gun:[1,2.5,.119,.2]},j75:{hull:[1.28,-1.45,1.9,.36,1.455],gun:S75},j76:{hull:[1.28,-1.45,1.9,.36,1.455],gun:[1,3.6,.087,.16]},
 calliope:{hull:[1.3,-1.2,1.5,.32,1.315],gun:S75},m4a3:{hull:[1.3,-1.2,1.5,.32,1.395],gun:S75},m4fl:{hull:[1.3,-1.2,1.5,.32,1.395],gun:[1,1.85,.119,.2]},m5:{hull:[1.12,-1.2,1.3,.28,1.185]},grey:{hull:[1.06,-1,1.7,.28,1.275]},
 m48:{hull:[1.53,-1.75,2.4,.24,1.675],gun:[1,3.25,.104,.2]},m113:{hull:[1.45,-1.3,1.7,.42,1.325]},acav:{hull:[1.45,-1.3,1.7,.42,1.325]}};
// the detailed tanks (tankhd.js) have real barrels: shorter, and thinner towards the muzzle
{const B={m4:[.80,1.88,.079,.118,.061],m105:[.75,1.70,.117,.17,.082],j75:[.97,1.84,.085,.125,.061],j76:[1.57,3.02,.078,.122,.067],m48:[1.08,2.07,.121,.18,.087]},H=A.SH2&&window.TANKHD||{};B.m4a3=B.calliope=B.m4fl=B.m4;
 for(const k in B)if(SPOT[k]&&H[k]&&!H[k].bad)SPOT[k]=Object.assign({},SPOT[k],{gun:B[k]});
 if(H.m4&&!H.m4.bad)SPOT.m4.hull=[1.24,-1.82,1.12,.27,1.318];for(const k of['m105','m4a3','m4fl','calliope'])if(H[k])SPOT[k].hull=[1.3,-1.2,1.5,.32,1.318];for(const[k,d]of[['j75',1.358],['j76',1.358],['m5',1.171],['grey',1.26],['m113',1.3],['acav',1.3]])if(H[k]&&SPOT[k].hull){SPOT[k].hull=SPOT[k].hull.slice();SPOT[k].hull[4]=d}if(H.m48)SPOT.m48.hull=null} // clear of the added plate on the side
const OK=t=>{const v=t.v;return t.team==='US'&&(v.nat||'US')==='US'&&!(A.allies&&A.allies!=='US')&&!!SPOT[t.key]};
function rng(str){let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);let s=h>>>0;return()=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let deckK='',deck=null;
function deal(){const vn=A.era==='vn',seed=A.camoSeed?A.camoSeed():0,k=seed+'|'+A.camoMap+'|'+vn;if(k===deckK)return deck;const r=rng('name|'+k),d=NAMES[vn?'vn':'ww2'].slice();
 for(let i=d.length-1;i>0;i--){const j=r()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}if(r()<ODDS)d[r()*5|0]=MY;deckK=k;return deck=d}
// carriers start as slot 10 and up and are renamed 1 + slot % 4 (units.js): both give the same name, as in camos.js
const place=t=>{const s=t.slot|0;return s>=10?6+s%4:s+(t.v.apc?5:0)};
function nameOf(t){const d=deal(),i=place(t);let n=d[i%d.length];for(let k=1;k<4&&(A.tanks||[]).some(o=>o!==t&&o.alive&&o.tname===n&&place(o)!==i);k++)n=d[(i+k*20)%d.length];return n}
// ---------- letters: strokes on a 4 by 6 grid, cut into triangles, so they take the light, haze and Retro look of the rest of the tank ----------
const F={A:[4,'0 0 2 6 4 0|.8 2 3.2 2'],B:[4,'0 0 0 6 3 6 4 5 4 4 3 3.1 0 3.1|3 3.1 4 2.2 4 1 3 0 0 0'],C:[4,'4 5 3 6 1 6 0 5 0 1 1 0 3 0 4 1'],D:[4,'0 0 0 6 2.8 6 4 4.8 4 1.2 2.8 0 0 0'],E:[3.6,'3.6 6 0 6 0 0 3.6 0|0 3.1 2.8 3.1'],F:[3.6,'3.6 6 0 6 0 0|0 3.1 2.8 3.1'],
 G:[4,'4 5 3 6 1 6 0 5 0 1 1 0 3 0 4 1 4 2.8 2.4 2.8'],H:[4,'0 0 0 6|4 0 4 6|0 3 4 3'],I:[.2,'.1 0 .1 6'],J:[3.4,'3.4 6 3.4 1 2.4 0 1 0 0 1 0 1.6'],K:[4,'0 0 0 6|4 6 .4 2.6|1.4 3.5 4 0'],L:[3.4,'0 6 0 0 3.4 0'],M:[5,'0 0 0 6 2.5 2.2 5 6 5 0'],N:[4.2,'0 0 0 6 4.2 0 4.2 6'],
 O:[4,'1 0 0 1 0 5 1 6 3 6 4 5 4 1 3 0 1 0'],P:[4,'0 0 0 6 3 6 4 5 4 3.7 3 2.7 0 2.7'],Q:[4,'1 0 0 1 0 5 1 6 3 6 4 5 4 1 3 0 1 0|2.4 1.8 4.3 -.4'],R:[4,'0 0 0 6 3 6 4 5 4 3.9 3 2.9 0 2.9|2 2.9 4 0'],S:[4,'4 5 3 6 1 6 0 5 0 4 1 3.1 3 2.9 4 2 4 1 3 0 1 0 0 1'],T:[4,'0 6 4 6|2 6 2 0'],
 U:[4,'0 6 0 1 1 0 3 0 4 1 4 6'],V:[4.2,'0 6 2.1 0 4.2 6'],W:[5.4,'0 6 1.2 0 2.7 4 4.2 0 5.4 6'],X:[4,'0 0 4 6|0 6 4 0'],Y:[4,'0 6 2 3 4 6|2 3 2 0'],Z:[4,'0 6 4 6 0 0 4 0'],"'":[.4,'.2 6.2 .2 4.8'],
 a:[3.2,'.2 4 2.4 4 3.2 3.2 3.2 0 .9 0 0 .7 0 1.6 .8 2.3 3.2 2.3'],z:[3.2,'0 4 3.2 4 0 0 3.2 0'],o:[3.2,'.8 0 0 .8 0 3.2 .8 4 2.4 4 3.2 3.2 3.2 .8 2.4 0 .8 0'],r:[2.4,'0 0 0 4|0 2.8 1.2 4 2.4 4']};
const GAP=1.75,SPACE=2.4,TH=.55; // TH = half the width of a brush stroke
for(const k in F)F[k][1]=F[k][1].split('|').map(s=>{const n=s.split(' ').map(Number),p=[];for(let i=0;i<n.length;i+=2)p.push([n[i],n[i+1]]);return p});
const width=s=>{let w=0;for(const c of s)w+=c===' '?SPACE:F[c][0]+GAP;return w-GAP};
// calls quad(4 corners in [u,v], shade) for every bit of stroke; u,v centred, in metres. cut = longest piece, so that letters bend round a barrel
function write(s,h,cut,quad){const k=h/(6+2*TH),W=width(s),r=rng(s);let x=-W/2;for(const c of s){if(c===' '){x+=SPACE;continue}
  for(const p of F[c][1])for(let i=0;i<p.length-1;i++){let[ax,ay]=p[i],[bx,by]=p[i+1];const l=Math.hypot(bx-ax,by-ay),dx=(bx-ax)/l,dy=(by-ay)/l,e=TH*.8;ax-=dx*e;ay-=dy*e;bx+=dx*e;by+=dy*e;const n=Math.max(1,Math.ceil((l+2*e)*k/cut)),sh=.86+r()*.16;
   for(let j=0;j<n;j++){const q=(f,z)=>[(x+ax+(bx-ax)*f-dy*TH*z)*k,(ay+(by-ay)*f+dx*TH*z-3)*k];quad([q(j/n,-1),q((j+1)/n,-1),q((j+1)/n,1),q(j/n,1)],sh)}}
  x+=F[c][0]+GAP}}
const lin=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},WHITE=lin(0xe4e0d4),YEL=lin(0xe8c452),OD=lin(0x3f442b);
const GEO={},GK=[];
// where:'h' hull, 'g' gun. snow: the whitewash was painted round the name, so it stands on a patch of the old green
function geo(key,where,name,col,snow){const id=[key,where,name,col===YEL,snow].join('|');if(GEO[id])return GEO[id];const S=SPOT[key][where==='h'?'hull':'gun'],P=[],C=[];
 const full=width(name)/(6+2*TH);let h=S[3],len;const tap=where==='g'&&S[4]; // tap = the barrel gets thinner: [from, to, radius at from, letter height, radius at to]
 if(where==='h')h=Math.min(h,S[2]/full);else h=Math.min(h,(S[1]-S[0])/full);len=full*h;const mid=tap?Math.min((S[0]+S[1])/2,S[0]+len/2):(S[0]+S[1])/2;
 for(const sx of[-1,1]){const at=where==='h'?(u,v,o)=>[sx*(S[4]+o),S[0]+v,S[1]-sx*u]:(u,v,o)=>{const z=mid-sx*u,r=tap?S[2]+(tap-S[2])*(z-S[0])/(S[1]-S[0]):S[2],a=v/r,R=r+(tap?o*.6:o);return[sx*Math.cos(a)*R,Math.sin(a)*R,z]};
  const put=(q,c,sh,o)=>{const w=q.map(p=>at(p[0],p[1],o));for(const i of[0,1,2,0,2,3]){P.push(...w[i]);C.push(c[0]*sh,c[1]*sh,c[2]*sh)}};
  if(snow){const n=6,a=len/2+h*.25,b=h*.7;for(let i=0;i<n;i++)put([[-a+(i%2)*h*.12,-b+2*b*i/n],[a-(i%3)*h*.1,-b+2*b*i/n],[a-(i%3)*h*.1,-b+2*b*(i+1)/n],[-a+(i%2)*h*.12,-b+2*b*(i+1)/n]],OD,1,.006)}
  write(name,h,where==='h'?9:.035,(q,sh)=>put(q,col,sh,.014))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();GEO[id]=g;GK.push(id);if(GK.length>40)delete GEO[GK.shift()];return g}
// matches with friends: the host sends the name as its number, so late friends read the same (places change when people climb in and out)
A.nameId=t=>t.tname===MY?999:NAMES[A.era==='vn'?'vn':'ww2'].indexOf(t.tname);A.nameById=i=>i===999?MY:NAMES[A.era==='vn'?'vn':'ww2'][i];
A.nameTank=function(t,forced){if(!t||!t.v||!OK(t))return;t.tname=forced||nameOf(t);if(A.HEADLESS||!t.mesh)return;const S=SPOT[t.key];
 for(const o of[t.mesh,t.gp])if(o)for(const c of o.children.slice())if(c.userData.tankName)o.remove(c);
 const col=rng('col|'+t.tname)()<(A.era==='vn'?.35:.15)?YEL:WHITE,snow=!!(A.M&&A.M.winter);
 const lk=t.isPlayer?A.custom&&A.custom.get(t.key):t.look,logs=S.gun&&lk&&lk.deco&&lk.deco.logs; // logs on the side hide the hull, the barrel still says it
 for(const[w,o]of[['h',!logs&&S.hull&&t.mesh],['g',S.gun&&t.gp]])if(o){const m=new T.Mesh(geo(t.key,w,t.tname,col,snow),A.mat(0xffffff,{vc:1,side:1,clear:1}));m.userData.tankName=1;m.receiveShadow=true;Object.defineProperty(m,'castShadow',{get:()=>false,set(){}});o.add(m)}}; // flat paint never needs a shadow of its own
{const s0=A.spawnTank;if(s0)A.spawnTank=function(){const t=s0.apply(this,arguments);try{A.nameTank(t)}catch(e){console.warn('tanknames',e)}return t}}
A.tankNames={spot:SPOT,list:NAMES,width,F,nameOf};
})();
