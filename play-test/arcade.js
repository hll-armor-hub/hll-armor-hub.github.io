// Arcade damage (Kevin, 12-30: "the arcade should move the numbers around so we're not copying HLL", "make sure its proportional to the respective tanks").
// Our own system, on whenever Realistic (A.REAL.on) is off. Nothing here comes from another game or from the Armor Hub's tables.
//   health  = from the tank's real weight            damage = from the weight of the real shell
//   punch   = what the real gun gets through (mm)    armor  = the real plates, front slope counted in (armordata.js), rounded to 5 mm
// A hit compares punch at that distance with the armor and the angle: under 60 % bounces, 60 to 90 % is a light hit, above that full damage. Sides and rear hurt more.
// Kevin, 12-30 18:33Z: "fine so long as its like weak spots", "whats important is you can ric shots": a plate of 95 mm or more has no light hits, it bounces anything under 90 %;
// the way in is a small weak spot (S below). Every degree of angle makes a plate thicker, from 60 degrees everything bounces.
// The rows below hold only what the real data can't give: pace. Switching mode swaps the numbers in window.VEH / PH.vn / SPA_TABLE and puts the old ones back for Realistic.
(function(A){'use strict';
const V=window.VEH,D=window.ARMOR,R=A.REAL,r5=x=>Math.round(x/5)*5,r10=x=>Math.round(x/10)*10,clamp=A.clamp,D2=Math.PI/180;
const C=A.ARC={low:.6,base:.35,gain:1.6,top:1.1,over:2.5,overK:1.2,weak:.8,side:1.15,rear:1.35,trk:.8,trkOut:.5,free:0,skip:60,thick:95,bite:.9,spot:.8,spotMM:.6,heK:.9,heCar:1.1,heChip:.16,hePen:.3,rkThin:.35,rkChip:.2,cheek:.85,ai:.78};
// ---------- pace and toughness, second set of numbers (Kevin, 01-01 23:43Z: "creating new stats and stuff for the arcade mode") ----------
// One rule for everybody, fed with the real tank. Turn these dials, not single tanks:
const G=C.G={hp:[170,7.2],      // health = 170 + 7.2 x tons
 speed:[8,.5,.6,54],            // km/h = 8 + half the real road speed + 0.6 x horsepower per ton, never above 54
 turn:[9,.6],                   // turret degrees/s = 9 + 0.6 x the real ones
 load:[2,.28,1.2],             // reload = 2 s + 0.28 s for every kg of the round, x 1.2 where the commander loads himself
 dmg:[78,.36],                  // damage = 78 x (shell weight in kg) ^ 0.36
 house:4.5};                    // what a shell does to buildings = 4.5 x its damage
// key: [tons, real road km/h, horsepower, real turret degrees/s, kg of one round, 1 = the turret has its own loader, AP shells, HE shells, exceptions]
// exceptions x: p = punch, d = damage, a = armor [hull front, side, rear, turret front, side, rear], hp = health, sp = speed, rl = reload
const T={
 m4:[30.3,39,375,24,9,1,42,42],m4n:[30.3,39,375,24,9,1,42,42],m4a3:[31.6,42,475,24,9,1,42,42],calliope:[32.4,40,475,24,9,1,40,40],m4fl:[32.4,40,475,24,9,1,0,600,{d:4,rl:5}],
 j75:[38.1,35,475,24,9,1,32,55],j76:[38.5,35,475,24,11.2,1,50,25],m105:[31.7,42,475,10,19,1,20,42,{d:220,rl:8.5}],m5:[15.2,58,220,24,1.6,0,60,45],grey:[7.9,89,110,10,1.6,0,40,32],m26:[41.9,48,450,24,19,1,42,22],
 pz4:[25,38,300,16,11.5,1,44,32,{rl:4.8}],panther:[44.8,46,700,19,14.3,1,44,26,{hp:430}],tiger:[57,45,700,19,16,1,52,30],kingtiger:[69.8,41,700,19,23,1,44,28],luchs:[11.8,60,180,10,.3,0,260,30,{p:42,d:24,rl:5}],puma:[11.7,85,220,10,4,0,36,24],
 brumm:[28.2,40,300,5,38,1,10,40,{d:270,p:140}],pz3n:[23,40,300,8,7,1,30,42],
 cromwell:[28,52,600,24,9,1,40,38],firefly:[35,40,430,24,17,1,42,20],churchill7:[40.6,21,350,15,9,1,38,50],churchill3:[39.6,26,350,15,6.3,1,48,36],daimler:[7.6,80,95,10,2.1,0,34,30],honey:[12.9,58,250,12,1.6,0,56,44],
 tetrarch:[7.6,64,165,10,2.1,0,36,28],crusader:[20,43,340,24,6.3,0,46,30],avre:[39.6,26,350,15,18,1,18,30,{p:150,d:340,rl:12}],bishop:[17.5,24,131,4,11.5,0,18,40,{p:85,rl:7.5}],
 t34:[30.9,53,500,25,9.1,0,44,42,{hp:410,rl:4.8}],is1:[44.2,37,513,14,16,1,40,36],t70:[9.2,45,140,10,2.5,0,50,42,{d:95}],ba10:[5.1,53,50,10,2.5,0,32,30],kv2:[52,34,600,3,40,1,14,28,{d:330}],
 // Iwo Jima: by the real numbers a Chi-Ha can't hurt a Sherman from the front and loses every match, so Arcade gives Japan's tanks more health and punch than they had
 shinhoto:[15,38,170,10,3,0,56,48,{hp:380,p:105,d:125}],chiha:[14.5,38,170,10,3.1,0,46,72,{hp:370,p:100,d:135}],hago:[7.4,45,120,10,1.2,0,60,52,{hp:280,p:75,d:90}],
 // Vietnam. The Centurion mirrors the M48 (Kevin, 12-28). The hull fronts are set so that a front hit gets in: by the real plates none of the three could
 m48:[48.5,48,750,24,19,1,38,38,{a:[190,75,50,180,75,50]}],centurion:[48.5,48,750,24,19,1,38,38,{a:[190,75,50,180,75,50],p:182,decay:12000,d:190}],t54:[36,50,520,17,30,1,34,36,{a:[185,80,45,175,100,60],hp:490,rl:8.8}],
 pt76:[14.6,44,240,12,11.9,0,36,36,{p:120,rl:5}],fsv:[11.9,61,212,18,7.4,0,26,38,{p:120,d:155,rl:5}]};
// men with rockets: punch and damage by the real warhead. The two Vietnam ones are counted lower than they were, or no tank could face a man on foot
const KIT={bazooka:[102,125],psch:[165,165],piat:[100,130],law:[185,105],rpg2:[180,115]};
// Weak spots on the front, at the place the model has them: [name, x, y, z, half width, half height] in the hull's frame, metres. A shot that passes through one is through.
// Tiger: ball mount, vision ports and the slit under the turret are the aiming points of the US Army's Tactical and Technical Trends 40 and 47 (1943-44). The others are the same openings on that tank.
const MG='machine gun mount',VI="driver's visor",RI='turret ring',ring=(y,z,w)=>[RI,0,y,z,w,.07],she=z=>[[MG,.55,1.31,1.97,.17,.17],["driver's hood",-.52,1.55,1.5,.26,.2],["driver's hood",.52,1.55,1.5,.26,.2]],jum=[[MG,.55,1.34,2.07,.17,.17],ring(1.74,1.3,.75)],chu=[[MG,.45,1.19,3.1,.2,.12],ring(1.78,1.5,.8)];
const S={tiger:[[VI,.54,1.63,2.19,.24,.1],[MG,-.53,1.61,2.2,.17,.17],ring(1.79,1.25,.95)],panther:[[MG,-.51,1.64,2.26,.17,.17]],kingtiger:[[MG,-.667,1.68,2.7,.24,.22],ring(1.91,1.4,.9)],brumm:[[MG,-.85,2.11,2.4,.16,.16],[VI,-.6,1.4,2.3,.22,.12]],
 j75:jum,j76:jum,m26:[[MG,-.62,1.38,2.65,.19,.19],ring(1.72,1.4,.8)],m4:[[MG,-.53,1.46,1.9,.14,.14],["driver's hood",-.5,1.74,1.6,.18,.14],["driver's hood",.5,1.74,1.6,.18,.14]],m4n:[[MG,-.53,1.46,1.9,.14,.14],["driver's hood",-.5,1.74,1.6,.18,.14],["driver's hood",.5,1.74,1.6,.18,.14]],m4a3:she(),m105:she(),calliope:she(),m4fl:she(),churchill7:chu,churchill3:chu,avre:chu,
 t34:[["driver's hatch",-.42,1.22,2.4,.3,.2],[MG,.55,1.2,2.4,.17,.17]],is1:[[VI,-.45,1.62,2.65,.35,.12],ring(1.74,1.35,.8)],kv2:[[VI,-.4,1.64,2.85,.25,.12],[MG,.6,1.5,3.05,.16,.16],ring(1.79,1.35,.9)]};
// the detailed tanks (tankhd.js) stand where the real openings are: measured on the models, 1-2-27
if(window.TANKHD){const M=window.TANKHD,put=(k,...L)=>{if(M[k]&&S[k])S[k]=L},r=(k,z,w)=>M[k]&&ring(M[k].tu[1]+.02,M[k].tu[2]+z,w),J=k=>put(k,[MG,-.56,1.67,1.87,.15,.15],r(k,1,.75)),H=k=>put(k,["driver's visor",-.36,1.4,2.27,.18,.13],[MG,.36,1.38,2.3,.17,.17],r(k,1.05,.8));
 put('tiger',[VI,.54,1.63,2.19,.24,.1],[MG,-.53,1.61,2.2,.17,.17],r('tiger',1.1,.95));J('j75');J('j76');put('m105',[MG,-.56,1.65,1.85,.15,.15]);put('brumm',[MG,.78,2.18,1.8,.15,.15],[VI,.74,1.63,1.82,.2,.12]);H('churchill3');H('churchill7');H('avre');
 put('t34',["driver's hatch",.36,1.27,2.1,.3,.19],[MG,-.42,1.28,2.1,.19,.17]);put('is1',[VI,0,1.5,2.24,.2,.11],r('is1',1.0,.8));put('kv2',[VI,0,1.5,2.35,.18,.1],[MG,.52,1.49,2.43,.16,.14],r('kv2',1.1,.9))}
C.S=S;
const slope=(a,k)=>a[0]/Math.pow(Math.cos(Math.min(a[1],62)*D2),k),plate=(a,k)=>a?Math.max(5,r5(slope(a,k))):20;
const dmgOf=kg=>r5(G.dmg[0]*Math.pow(kg,G.dmg[1])),r1=x=>Math.round(x*10)/10,FIELDS=['ap','hp','speed','reload','trav','apShells','heShells','res','fireK','arc'];
const old={},now={};C.rows=T;
for(const k in T){const v=V[k],W=D.vehicles[k];if(!v)continue;const[t,road,hk,rt,kg,ld,ap,he,x={}]=T[k],sp=x.sp||Math.round(Math.min(G.speed[3],G.speed[0]+road*G.speed[1]+hk/t*G.speed[2])),tr=Math.round(G.turn[0]+rt*G.turn[1]),rl=x.rl||r1((G.load[0]+kg*G.load[1])*(ld?1:G.load[2])),S=W&&W.ap&&D.shells[W.ap]||{p0:80,decay_m:4000,kg:6},P=W&&W.armor||{},h=x.hp||r10(G.hp[0]+G.hp[1]*t);
 // plates: hull front / side / rear, turret front / side / rear. A front plate counts with its slope, a side only a little
 const mm=x.a||[plate(P.uf,1.35),plate(P.us,.8),plate(P.ur,.8),plate(P.tf,1),plate(P.ts,.8),plate(P.tr,.8)],full=v.pct?100:h,part=q=>v.pct?100:r5(h*q);
 now[k]={ap:v.pct||x.d<9?v.ap:Math.round((x.d||dmgOf(S.kg))*G.house),hp:{hull:full,turret:part(.7),engine:part(.45),track:part(.55)},speed:sp,reload:rl,trav:tr,apShells:ap,heShells:he,fireK:v.take?v.fireK:Math.round((v.pct?100:h)/860*1000)/1000,
  res:v.pct&&!v.take?[45,15,15,0]:v.res,arc:{mm,hull:h,punch:Math.round(x.p||S.p0),decay:x.decay||S.decay_m||0,dmg:x.d||dmgOf(S.kg),he:Math.max(10,Math.round(v.cal*C.hePen))}}}
for(const k in now){const o=old[k]={};for(const f of FIELDS)o[f]=V[k][f]}
// percent sums that helicopter rockets still use on the Vietnam tanks, and the range table of the self-propelled guns
const VN={turretDmg:60,turretSpill:1,turretDeadSpill:.8,engineDmg:55,trackDmg:60,trackSpill:.6,trackDeadHull:30},SPA={};
for(const n in window.SPA_TABLE){const s=window.SPA_TABLE[n];SPA[n]={min:s.min,max:s.max,m0:80,k:n==='GER'?.7:.5}}
// the match itself: back in the fight sooner, quicker repairs, a second fire extinguisher, heavies for fewer points
const RULES={respawn:8,repairTime:7,repairCd:25,repairHullCap:.7,extinguishers:2,cost:{Heavy:2,SPA:1,Medium:0,Light:0,Recon:0}},rules0={};for(const k in RULES)rules0[k]=window.PH[k];
// what a lost tank costs its side in tickets: one for every 6.5 tons, 2 at least (Vietnam keeps the flat price). Iwo Jima: a Chi-Ha costs 2, a Sherman 5
C.price=k=>Math.max(2,Math.round((T[k]?T[k][0]:32)/6.5));
// on foot: three rifle hits or four machine gun hits put you down, and you get your breath back sooner. Three rockets a man
const FT={regenAfter:3,regen:45,rifle:42,mg:28,tankMg:24,aim:.6},FK={carry:3};
// a bullet hurts by its real muzzle energy in joules: body = 2 x root, head 2.5 times that, legs half. Automatic rifles and machine guns count less a round, because they fire so many
const E={garand:3600,carbine:1200,bar:3600,thompson:640,mp40:515,kar98:3700,enfield:3300,mosin:3600,m16:1760,ak:2000,m1919:3600,mg42:3700,bren:3300,dp:3600,m60:3300,rpd:2000,arisaka:3100,type99:3100,slr:3300,f1:500};
const SMG={thompson:1,mp40:1,f1:1},LOAD=.88,AMMO=1.5;
const gunDmg=(k,g)=>{const b=2*Math.sqrt(E[k])*(g.mg?k==='rpd'?.75:k==='mg42'?.48:.6:SMG[k]?1.125:g.auto?.66:1);return [Math.round(b*2.5),Math.round(b),Math.round(b/2)]};
const vn0={...window.PH.vn},spa0=JSON.parse(JSON.stringify(window.SPA_TABLE));
window.ARC_SIG=JSON.stringify([V,window.PH,now,KIT,C,VN,S,RULES,FT,FK,E,LOAD,AMMO]); // both sides of a match with friends must have the same numbers, whichever mode each of them has on (net.js, rules)
let cur=null,foot=null;
// guns and men load later than this file, and only when somebody plays on foot: swapped as soon as they are there
C.foot=function(on){const Q=A.GUNS,F=A.FOOT;if(!Q||!F)return;if(A.CLS&&A.CLS.kit&&!A.CLS.arcOn){A.CLS.arcOn=1;const k1=A.CLS.kit;A.CLS.kit=function(){const r=k1.apply(this,arguments),b=r&&window.KITS[r.key];if(b)r.carry=b.carry;return r}} // the classes keep copies of the launchers
 if(!foot){foot={F:{...F},Q:{},K:{}};for(const k in Q)foot.Q[k]={dmg:Q[k].dmg,reload:Q[k].reload,res:Q[k].res};for(const k in window.KITS)foot.K[k]={carry:window.KITS[k].carry}}
 Object.assign(F,foot.F,on?FT:{});for(const k in window.KITS)Object.assign(window.KITS[k],foot.K[k],on?FK:{});
 for(const k in foot.Q){const o=foot.Q[k];Object.assign(Q[k],o,on&&Q[k].dmg&&Q[k].dmg[0]?{reload:Math.round(o.reload*LOAD*100)/100,res:Math.round(o.res*AMMO/Q[k].mag)*Q[k].mag,...(E[k]?{dmg:gunDmg(k,Q[k])}:{})}:{})}};
if(A.loadFoot){const l0=A.loadFoot;A.loadFoot=function(){const r=l0.apply(this,arguments),f=()=>C.foot(cur===true);return r&&r.then?r.then(v=>{f();return v}):(f(),r)}}
{let key=null;const k0=A.kill,t0=A.tankTicket;if(k0&&!A.tankPrice){A.kill=function(t){const o=key;key=t&&t.key;try{return k0.apply(this,arguments)}finally{key=o}};
 A.tankTicket=function(){const n=t0?t0.apply(this,arguments):1;return C.on()&&key&&A.era!=='vn'?n*C.price(key)/window.PH.tickets.cost.tank:n}}}
C.on=()=>cur===true;
C.sync=function(){const on=!R.on;if(on===cur)return;cur=on;for(const k in now)Object.assign(V[k],on?now[k]:old[k]);
 Object.assign(window.PH.vn,vn0,on?VN:{});Object.assign(window.PH,on?RULES:rules0);C.foot(on);for(const n in SPA)Object.assign(window.SPA_TABLE[n],on?SPA[n]:spa0[n]);
 for(const t of A.tanks||[]){const n=t.v&&now[t.key];if(!n||t.fly||t.foot)continue;const a=(on?old:now)[t.key],b=(on?now:old)[t.key];for(const z in b.hp)t.hp[z]=t.hp[z]/a.hp[z]*b.hp[z];t.maxV*=b.speed/a.speed;t.apLeft=Math.round(t.apLeft/(a.apShells||1)*b.apShells);t.heLeft=Math.round(t.heLeft/(a.heShells||1)*b.heShells)}};
{let on=R.on;Object.defineProperty(R,'on',{configurable:true,enumerable:true,get:()=>on,set:x=>{on=!!x;C.sync()}})}
C.sync();
// ---------- one hit, as a pure sum: the host and a friend's page come to the same result ----------
const factor=(r,lo)=>r<lo?0:r>=C.over?C.overK:Math.min(C.top,C.base+(r-C.low)*C.gain);
const low=(t,mm)=>!t.v.pct&&mm>=C.thick?C.bite:C.low;
// the weak spot this shot goes through, if any: where its line crosses the spot's own plane, so neither the boxes nor the frame rate matter
const spotAt=(t,hit)=>{const L=S[t.key],d=hit.ld,p=hit.lp;if(!L||hit.zone==='track'||d.z>-.5*d.length())return null;for(const q of L){const k=(q[3]-p.z)/d.z,x=(p.x+d.x*k-q[1])/q[4],y=(p.y+d.y*k-q[2])/q[5];if(x*x+y*y<=1)return q}return null};C.spotAt=spotAt;
const armor=(t,zone,face)=>t.v.arc.mm[(zone==='turret'?3:0)+(face===0?0:face===3?2:1)];
const punchAt=(a,d)=>a.punch*(a.decay?Math.exp(-d/a.decay):1);
const scale=t=>t.v.pct?100/t.v.arc.hull:1; // Vietnam tanks show percent
function sum(t,hit,face,punch,dmg,o){let zone=hit.zone;if(zone==='hull'&&hit.lp.z<t.Z.engZ)zone='engine';const K=scale(t),out={zone,mm:0,ob:0,f:0,dmg:0,punch:Math.round(punch)};
 if(zone==='track'){if(t.hp.track<=0){out.zone='hull';out.f=C.trkOut}else out.f=C.trk;if(o&&o.he)out.f*=.75;out.dmg=Math.round(dmg*out.f*K);return out}
 const mm=out.mm=armor(t,zone,face);out.ob=Math.round(Math.acos(clamp(-hit.ld.clone().normalize().dot(hit.n),-1,1))/D2);
 if(o&&o.he){const car=t.v.cls==='Recon',thin=car||punch>=mm;out.f=o.rk?thin?C.rkThin:C.rkChip:car?C.heCar:thin?C.heK:C.heChip;out.dmg=Math.max(1,Math.round(dmg*out.f*K));out.chip=!thin;return out}
 const steep=out.ob>=C.skip&&hit.n.y<=.5,q=punch/(mm/Math.cos(Math.max(0,Math.min(out.ob,C.skip)-C.free)*D2));out.f=steep?0:factor(q,low(t,mm));
 const sp=!steep&&spotAt(t,hit);if(sp){const f=o&&o.med?C.spot:factor(q/C.spotMM,C.low);if(f>out.f){out.f=Math.min(f,1);out.spot=sp[0];if(face)face=0}}
 A.penFor(t,hit,face);if(hit.cheek&&!steep&&o&&o.med)out.f=Math.max(out.f,C.cheek); // Kevin, 12-27: medium guns get through the Panther's turret cheeks
 if(!out.f){out.flat=steep&&punch/mm>=C.low||punch/mm>=low(t,mm);return out}
 out.weak=!out.spot&&out.f<C.weak;out.dmg=Math.max(1,Math.round(dmg*out.f*(face===3?zone==='turret'?C.side:C.rear:face===0?1:C.side)*K));return out}
C.sum=function(s,t,hit,face,own){const a=own&&own.v&&own.v.arc;
 if(s.rkt)return sum(t,hit,face,46,130,{he:1,rk:1});
 if(s.type==='HE')return a&&!s.flame?sum(t,hit,face,a.he,a.dmg,{he:1}):null;
 if(!a)return sum(t,hit,face,60,60);
 return sum(t,hit,face,punchAt(a,own.pos.distanceTo(t.pos))*(s.rico?.6:1),a.dmg,{med:own.classLetter()!=='L'&&own.classLetter()!=='R'})};
C.rocket=(k,t,hit,face)=>{const q=KIT[k.key]||[100,120];return sum(t,hit,face,q[0],q[1],{med:1})};
C.kit=k=>KIT[k.key]||[100,120];
// takes the damage off and says what each part lost
C.give=function(t,zone,dmg,by){const H=t.hp,h0={...H},im=t.immobile,s=A.dmg.applyDamage(t,zone,dmg,by)||0;
 if(t.v.pct&&!im&&H.engine>0)t.immobile=false; // Vietnam: broken tracks still crawl
 const q=t.lastVN={turret:h0.turret-H.turret,track:h0.track-H.track,hull:h0.hull-H.hull,hullDealt:h0.hull-H.hull};return {spill:s,split:q}};
// may this crew expect to hurt that side of him? for the computer's crews
C.can=(t,o,face)=>{const a=t.v.arc,b=o.v.arc;if(!a||!b||o.v.take)return !b||!!o.v.take||o.v.pen[face].indexOf(t.classLetter())>=0;const mm=b.mm[face===0?0:face===3?2:1];return punchAt(a,t.pos.distanceTo(o.pos))/mm>=(low(o,mm)===C.bite?C.bite:C.ai)};
// too thick from the front: half of the computer gunners break a track first, the others go for a weak spot straight away. (Before, "the tracks" was the middle of the nose, which only bounced.) Gives the place to aim at, from the tank's centre
C.aimSpot=(t,o,face,d)=>{if(face!==0||!C.on()||!o.Z)return null;const L=S[o.key],i=t.id||0,trk=o.hp.track>0&&i%2||!L||d>300||'LR'.indexOf(t.classLetter())>=0,q=trk?[0,o.Z.trR.x*(i%4>1?1:-1),.5,o.Z.trR.hz]:L[(i>>1)%L.length],c=Math.cos(o.yaw),n=Math.sin(o.yaw);return {x:q[1]*c+q[3]*n,y:q[2],z:-q[1]*n+q[3]*c}};
// armor as the screen says it: millimetres, or percent for the light Vietnam vehicles
C.res=r=>{const t=r.target;return C.on()&&t&&t.v&&t.v.arc&&!t.v.take?r.res?r.res+' mm':'':r.res+'%'};
C.aim=function(t,h,p){const f=A.faceOf(h),a=p.v.arc,m=Math.round(t.pos.distanceTo(p.pos));if(!t.v.arc||t.v.take)return null;const q=p.foot?C.rocket(p.kit,t,h,f):a?sum(t,h,f,punchAt(a,m),a.dmg,{med:'LR'.indexOf(p.classLetter())<0}):null;if(!q)return null;
 const z=q.spot?q.spot:h.cheek?'turret cheek':q.zone==='track'?'tracks':q.zone,F=['front','left side','right side','rear'][f];
 return `${t.v.name} · ${m} m<br><b class="${q.f?'ok':'no'}">${z.toUpperCase()} · ${F}${q.mm&&!q.spot?' '+q.mm+' mm':''} · ${!q.f?q.flat?'will bounce, angle too flat':S[t.key]&&f===0?'will bounce, find a weak spot':'too thick for your gun':q.spot?'weak spot':q.weak?'light hit':'full hit'}</b>`};
C.card=v=>v.arc&&C.on()?`Damage ${v.arc.dmg} · punch ${v.arc.punch} mm · reload ${v.reload}s · health ${v.arc.hull}`:null;
})(window.AH);
