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
const C=A.ARC={low:.6,base:.35,gain:1.6,top:1.1,over:2.5,overK:1.2,weak:.8,side:1.15,rear:1.35,trk:.8,trkOut:.5,free:0,skip:60,thick:95,bite:.9,spot:.8,spotMM:.6,heK:.9,heCar:1.1,heChip:.12,hePen:.3,rkThin:.35,rkChip:.2,cheek:.85,ai:.78};
// key: [tons, km/h, reload s, turret degrees/s, AP shells, HE shells, exceptions]. x: p = punch, d = damage, a = armor [hull front, side, rear, turret front, side, rear], hp = hull health
const T={
 m4:[30,32,5,18,40,40],m4a3:[31,33,5,18,40,40],calliope:[33,31,5,16,40,40],m4fl:[32,31,5,18,0,600,{d:4}],
 j75:[38,26,5.2,16,30,55],j76:[38,26,6,14,50,25],m105:[31,27,8,10,24,42,{d:235}],m5:[15,43,2.8,18,60,45],grey:[8,48,2.8,20,36,30],m26:[42,30,7.2,15,42,22],
 pz4:[25,31,5.4,12,44,32],panther:[45,34,6.4,12,44,26,{hp:390}],tiger:[57,27,6.8,9,52,30],kingtiger:[70,24,8.2,9,44,28],luchs:[12,44,5,24,260,30,{p:42,d:22}],puma:[11,48,3.4,14,32,22],
 brumm:[28,25,10,8,16,38,{d:310}],pz3n:[23,30,5.4,11,28,42],
 cromwell:[28,40,5,18,38,36],firefly:[33,29,6.2,13,42,20],churchill7:[41,19,5.2,11,34,48],churchill3:[39,22,4.2,13,46,34],daimler:[7.5,46,3,20,30,28],honey:[13,42,2.8,16,56,44],
 tetrarch:[7.6,46,3,13,34,26],crusader:[20,38,4.2,20,44,28],avre:[39,20,13,8,18,30,{p:150,d:330}],bishop:[17.5,22,8,5,18,40,{p:85}],
 t34:[31,39,5,17,42,40],is1:[44,28,7,10,38,34],t70:[9.8,37,3.2,14,48,40],ba10:[5.1,42,3.2,16,30,28],kv2:[52,24,11,7,14,28,{d:320}],
 shinhoto:[15.8,33,3.8,17,56,48,{hp:250}],chiha:[15,33,4.4,16,44,70,{hp:240,p:50}],hago:[7.4,40,2.8,18,60,52],
 // Vietnam. The Centurion mirrors the M48 (Kevin, 12-28). The hull fronts are set so that a front hit gets in: by the real plates none of the three could
 m48:[49,31,6.6,24,36,36,{a:[190,75,50,180,75,50]}],centurion:[49,31,6.6,24,36,36,{a:[190,75,50,180,75,50],p:182,decay:12000,d:175}],t54:[45,33,7,18,32,34,{a:[185,80,45,175,100,60]}],
 pt76:[14,38,5,20,34,34,{p:120}],fsv:[11,38,5,20,24,36,{p:120,d:150}]};
// men with rockets: punch and damage by the real warhead. The two Vietnam ones are counted lower than they were, or no tank could face a man on foot
const KIT={bazooka:[102,125],psch:[165,165],piat:[100,130],law:[185,105],rpg2:[180,115]};
// Weak spots on the front, at the place the model has them: [name, x, y, z, half width, half height] in the hull's frame, metres. A shot that passes through one is through.
// Tiger: ball mount, vision ports and the slit under the turret are the aiming points of the US Army's Tactical and Technical Trends 40 and 47 (1943-44). The others are the same openings on that tank.
const MG='machine gun mount',VI="driver's visor",RI='turret ring',ring=(y,z,w)=>[RI,0,y,z,w,.07],she=z=>[[MG,.55,1.31,1.97,.17,.17],["driver's hood",-.52,1.55,1.5,.26,.2],["driver's hood",.52,1.55,1.5,.26,.2]],jum=[[MG,.55,1.34,2.07,.17,.17],ring(1.74,1.3,.75)],chu=[[MG,.45,1.19,3.1,.2,.12],ring(1.78,1.5,.8)];
const S={tiger:[[VI,.62,1.56,2.1,.28,.12],[MG,-.62,1.55,2.1,.2,.2],ring(1.79,1.25,.95)],panther:[[MG,-.6,1.5,2.45,.19,.19]],kingtiger:[[MG,-.667,1.68,2.7,.24,.22],ring(1.91,1.4,.9)],brumm:[[MG,-.85,2.11,2.4,.16,.16],[VI,-.6,1.4,2.3,.22,.12]],
 j75:jum,j76:jum,m26:[[MG,-.62,1.38,2.65,.19,.19],ring(1.72,1.4,.8)],m4:she(),m4a3:she(),m105:she(),calliope:she(),m4fl:she(),churchill7:chu,churchill3:chu,avre:chu,
 t34:[["driver's hatch",-.42,1.22,2.4,.3,.2],[MG,.55,1.2,2.4,.17,.17]],is1:[[VI,-.45,1.62,2.65,.35,.12],ring(1.74,1.35,.8)],kv2:[[VI,-.4,1.64,2.85,.25,.12],[MG,.6,1.5,3.05,.16,.16],ring(1.79,1.35,.9)]};
C.S=S;
const slope=(a,k)=>a[0]/Math.pow(Math.cos(Math.min(a[1],62)*D2),k),plate=(a,k)=>a?Math.max(5,r5(slope(a,k))):20;
const dmgOf=kg=>r5(90*Math.pow(kg,.28)),FIELDS=['hp','speed','reload','trav','apShells','heShells','res','fireK','arc'];
const old={},now={};C.rows=T;
for(const k in T){const v=V[k],W=D.vehicles[k];if(!v)continue;const[t,sp,rl,tr,ap,he,x={}]=T[k],S=W&&W.ap&&D.shells[W.ap]||{p0:80,decay_m:4000,kg:6},P=W&&W.armor||{},h=x.hp||r10(110+6.4*t);
 // plates: hull front / side / rear, turret front / side / rear. A front plate counts with its slope, a side only a little
 const mm=x.a||[plate(P.uf,1.35),plate(P.us,.8),plate(P.ur,.8),plate(P.tf,1),plate(P.ts,.8),plate(P.tr,.8)],full=v.pct?100:h,part=q=>v.pct?100:r5(h*q);
 now[k]={hp:{hull:full,turret:part(.7),engine:part(.45),track:part(.55)},speed:sp,reload:rl,trav:tr,apShells:ap,heShells:he,fireK:v.take?v.fireK:Math.round((v.pct?100:h)/860*1000)/1000,
  res:v.pct&&!v.take?[45,15,15,0]:v.res,arc:{mm,hull:h,punch:Math.round(x.p||S.p0),decay:x.decay||S.decay_m||0,dmg:x.d||dmgOf(S.kg),he:Math.max(10,Math.round(v.cal*C.hePen))}}}
for(const k in now){const o=old[k]={};for(const f of FIELDS)o[f]=V[k][f]}
// percent sums that helicopter rockets still use on the Vietnam tanks, and the range table of the self-propelled guns
const VN={turretDmg:60,turretSpill:1,turretDeadSpill:.8,engineDmg:55,trackDmg:60,trackSpill:.6,trackDeadHull:30},SPA={};
for(const n in window.SPA_TABLE){const s=window.SPA_TABLE[n];SPA[n]={min:s.min,max:s.max,m0:80,k:n==='GER'?.7:.5}}
const vn0={...window.PH.vn},spa0=JSON.parse(JSON.stringify(window.SPA_TABLE));
window.ARC_SIG=JSON.stringify([V,window.PH,now,KIT,C,VN,S]); // both sides of a match with friends must have the same numbers, whichever mode each of them has on (net.js, rules)
let cur=null;
C.on=()=>cur===true;
C.sync=function(){const on=!R.on;if(on===cur)return;cur=on;for(const k in now)Object.assign(V[k],on?now[k]:old[k]);
 Object.assign(window.PH.vn,vn0,on?VN:{});for(const n in SPA)Object.assign(window.SPA_TABLE[n],on?SPA[n]:spa0[n]);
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
