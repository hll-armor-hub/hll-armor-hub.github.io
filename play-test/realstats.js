// Realistic mode: the real driving, loading and shell numbers of every vehicle. Arcade never sees them (arcade.js keeps its own).
// Loaded right after arcade.js. Turning Realistic on puts these values into VEH / SPA_TABLE, turning it off puts the old ones back first.
// Where each number comes from: build/real-stats/NOTES.md and real-stats.json (the same table with sources, also for other projects).
(function(A){'use strict';
const V=window.VEH,R=A.REAL,D=window.ARMOR;if(!V||!R||!D)return;
const S=A.RSTATS={};
// key: [tons, hp, road km/h, cross-country km/h, reverse km/h, turret deg/s, gun down, gun up, gun deg/s, reload s, AP (with the second armor round in it), HE, WP, HE m/s, estimates]
// estimates: letters of the values that are our estimate. r road, c cross-country, b reverse, t turret, e elevation speed, l loading, h HE speed. How the rounds are split is always our choice, only the total is from sources
const T=S.T={
 m4:[30.3,375,39,27,5,24,-10,25,6,5,35,46,9,463,'be'],
 m4a3:[31.6,475,42,27,5,24,-10,25,6,5,40,54,10,463,'be'],
 calliope:[32.4,475,40,26,5,24,-10,25,6,5,40,64,0,463,'rcbe'],
 m4fl:[32.4,475,40,26,5,24,-10,25,6,0,0,0,0,0,'rcbe'],
 m105:[31.7,475,42,27,5,10,-10,35,4,8,13,45,8,472,'btel'],
 j75:[38.1,475,35,22,5,24,-10,25,6,5,40,54,10,463,'cbe'],
 j76:[38.5,475,35,22,5,24,-10,25,6,6,45,26,0,823,'cbelh'],
 m5:[15.2,220,58,39,15,24,-10,20,8,3.5,80,67,0,792,'bel'],
 honey:[12.9,250,58,32,10,12,-10,20,8,3.5,60,43,0,792,'cbtel'],
 grey:[7.9,110,89,48,20,10,-10,20,8,4,45,35,0,792,'btel'],
 m26:[41.9,450,48,24,16,24,-10,20,6,7.5,35,35,0,823,'cbeh'],
 pz4:[25,300,38,20,6,16,-10,20,6,6,47,40,0,548,'be'],
 pz3n:[23,300,40,20,6,8,-10,20,5,5,16,48,0,420,'bte'],
 panther:[44.8,700,46,24,4,19,-8,18,6,7.5,44,38,0,700,'beh'],
 tiger:[57,700,45,20,8,19,-8,15,5,7.5,50,42,0,810,'beh'],
 kingtiger:[69.8,700,41,17,8,19,-8,15,5,9.5,46,38,0,750,'be'],
 luchs:[11.8,180,60,26,10,10,-9,18,8,4,200,130,0,899,'btel'],
 puma:[11.7,220,85,40,60,10,-10,20,8,4,30,25,0,550,'bte'],
 brumm:[28.2,300,40,16,6,5,-8,30,4,30,8,30,0,240,'bte'],
 cromwell:[28,600,52,35,4,24,-12,20,8,5,25,34,5,463,'btel'],
 firefly:[35,430,40,21,5,24,-5,25,6,7.5,45,32,0,550,'be'],
 churchill7:[40.6,350,21,13,4,15,-12,20,6,5.5,34,44,6,463,'btel'],
 churchill3:[39.6,350,26,13,4,15,-12,20,6,4.5,50,34,0,820,'btelh'],
 avre:[39.6,350,26,13,4,15,-5,20,6,24,6,20,0,50,'bteh'],
 crusader:[20,340,43,24,10,24,-12,20,8,6,43,30,0,820,'btelh'],
 tetrarch:[7.6,165,64,45,12,10,-10,25,8,4,30,20,0,792,'btel'],
 daimler:[7.6,95,80,40,70,10,-5.5,20,8,4,32,20,0,792,'btel'],
 bishop:[17.5,131,24,13,5,4,-5,15,4,7.5,8,24,0,532,'bte'],
 t34:[30.9,500,53,40,8,25,-5,29,6,10,37,40,0,680,'bteh'],
 is1:[44.2,513,37,19,8,14,-4,22,5,9,23,36,0,793,'bte'],
 kv2:[52,600,34,12,6,3,-5,20,3,30,10,26,0,432,'cbeh'],
 t70:[9.2,140,45,22,8,10,-6,20,6,6,50,40,0,343,'bte'],
 ba10:[5.1,50,53,20,15,10,-5,20,6,5,29,20,0,343,'cbte'],
 chiha:[14.5,170,38,21,8,10,-9,21,8,6,40,80,0,420,'btelh'],
 shinhoto:[15,170,38,21,8,10,-15,20,8,5,52,52,0,830,'btelh'],
 hago:[7.4,120,45,21,8,10,-15,20,8,5,65,65,0,675,'btelh'],
 m48:[48.5,750,48,28,16,24,-9,19,4,7.5,30,24,8,823,'cbh'],
 t54:[36,520,50,35,7,17,-5,18,5,10,16,18,0,900,'beh'],
 pt76:[14.6,240,44,35,8,12,-4,30,5,8.5,16,24,0,680,'cbteh'],
 centurion:[51,650,35,24,11,15,-10,18,5,7.5,34,28,0,600,'cbtelh'],
 fsv:[11.9,212,61,38,12,18,-10,20,6,7,14,28,0,514,'cbtelh'],
 m113:[10.4,215,64,40,12,0,0,0,0,0,0,0,0,0,'cb'],
 acav:[11.5,212,61,38,12,0,0,0,0,0,0,0,0,0,'cb'],
 btr50:[14.2,240,44,35,8,0,0,0,0,0,0,0,0,0,'cb'],
 btr60:[10.3,180,80,40,12,0,0,0,0,0,0,0,0,0,'cb']};
// self-propelled guns in MILS mode: the real shell speed of the charge a crew would use this close; the range then follows from the angle. lo = lowest angle you can set
const SPA={US:{v:198,lo:20},UK:{v:198,lo:20},GER:{v:240,lo:15},SOV:{v:250,lo:15}}; // US 105 mm and 25-pounder charge 1; the Brummbar has one charge; SOV is an estimate
const PZ3={v:420,lo:5},G=9.81,M2R=2*Math.PI/6400; // the Panzer 3's short 75 has one charge as well: a flat shot
S.charge=t=>S.on()&&t.v.spaTable?t.key==='pz3n'?PZ3:SPA[t.v.spaTable]:null;
const reach=(c,m)=>c.v*c.v*Math.sin(2*m*M2R)/G,angle=(c,r)=>Math.asin(Math.min(1,r*G/(c.v*c.v)))/2/M2R;
S.range=(t,m)=>{const c=S.charge(t);return c?reach(c,m):window.milsToRange(t.v.spaTable,m)};
S.mils=(t,r)=>{const c=S.charge(t);return c?angle(c,r):window.rangeToMils(t.v.spaTable,r)};
S.span=t=>{const c=S.charge(t),s=window.SPA_TABLE[t.v.spaTable];return c?[reach(c,c.lo),1400]:[s.min,s.max]};
S.clampMils=(t,m)=>{const c=S.charge(t);return A.clamp(m,c?c.lo:40,c?400:800)}; // above 400 mils every one of them leaves the map
// ---------- put in, take out ----------
const old={},now={};
for(const k in T){const v=V[k];if(!v)continue;const q=T[k],W=D.vehicles[k],sh=W&&W.ap&&D.shells[W.ap],apc=!q[7],gun=!v.flame&&!apc;
 const n=now[k]={speed:q[3],road:q[2],rev:q[4],pull:q[1]*745.7/(q[0]*1000)};
 if(!apc){n.trav=q[5];n.elev=[q[6],q[7],q[8]]}
 if(gun){n.reload=q[9];n.apShells=q[10];n.heShells=q[11];n.heMv=q[13];if(sh)n.mv=sh.mv;if(v.wp)n.wp={...v.wp,shells:q[12]}}
 if(k==='luchs')n.rof=4.67; // 280 rounds a minute
 if(k==='bishop')n.swing=4; // the whole mounting turns only 8 degrees
 const o=old[k]={};for(const f in n)o[f]=V[k][f]}
// turret rows that armor-data.json gives for the second round, where the real load is smaller
const ALT={t54:6},alt0={};for(const k in ALT)if(D.vehicles[k])alt0[k]=D.vehicles[k].alt_n;
window.ARC_SIG=JSON.stringify([window.ARC_SIG||[V,window.PH],T,SPA,PZ3]); // friends need the same table (net.js, rules)
let cur=false;S.on=()=>cur;
S.sync=function(on){on=!!on;if(on===cur)return;cur=on;const to=on?now:old,from=on?old:now;
 for(const k in now)for(const f in now[k])if(to[k][f]===undefined)delete V[k][f];else V[k][f]=to[k][f];
 for(const k in alt0)D.vehicles[k].alt_n=on?ALT[k]:alt0[k];
 for(const t of A.tanks||[]){const a=t.v&&!t.fly&&!t.foot&&from[t.key],b=a&&to[t.key];if(!b)continue;const s=b.speed/a.speed;t.maxV*=s;if(t.rd&&t.rd.v0)t.rd.v0*=s;
  if(a.apShells!==undefined){const was=t.apLeft;t.apLeft=Math.round(t.apLeft/(a.apShells||1)*b.apShells);t.heLeft=Math.round(t.heLeft/(a.heShells||1)*b.heShells);if(t.altN!==undefined)t.altN=was?Math.round(t.altN*t.apLeft/was):0}
  if(a.wp&&t.wpLeft!==undefined)t.wpLeft=Math.round(t.wpLeft/(a.wp.shells||1)*b.wp.shells);
  if(t.v.spaTable)t.mils=S.start(t)}
 if(A.onRealStats)A.onRealStats()};
S.start=t=>{const c=S.charge(t);return c?Math.round(angle(c,300)):150}; // a new SPA starts set for 300 m
{const p=Object.getOwnPropertyDescriptor(R,'on');let on=R.on;const give=x=>{if(p&&p.set)p.set.call(R,x)};
 Object.defineProperty(R,'on',{configurable:true,enumerable:true,get:()=>on,set:x=>{x=!!x;if(!x)S.sync(false);on=x;give(x);if(x)S.sync(true)}});S.sync(on)}
// ---------- what the rest of the game asks ----------
// speed at which the round in the barrel leaves
S.mv=(t,ammo)=>{const v=t.v;if(ammo==='HE'||ammo==='WP')return v.heMv||v.mv*window.PH.heVel;
 if(cur&&ammo==='AP'&&!t.foot&&R.useAlt(t)){const s=D.shells[R.alt(t).alt];if(s)return s.mv}return v.mv};
// on a road? looked up five times a second per tank
const seg=(x,z,a,b)=>{const X=b[0]-a[0],Z=b[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*X+(z-a[1])*Z)/(X*X+Z*Z||1)));return Math.hypot(x-a[0]-X*k,z-a[1]-Z*k)};
S.onRoad=(x,z)=>{const M=A.M;if(!M)return false;const L=M.real?M.real.streets:M.roads||[];for(const r of L){const p=r.pts||r,w=(r.w||8)/2+.4;for(let i=1;i<p.length;i++)if(seg(x,z,p[i-1],p[i])<w)return true}return false};
const BOT=45/3.6; // computer drivers don't race faster than this on a road
S.top=(t,m)=>{const v=t.v;if(!v.road)return m;if(!(A.time<t.rdAt&&A.time>t.rdAt-.5)){t.rdAt=A.time+.2;t.rdOn=S.onRoad(t.pos.x,t.pos.z)}
 if(!t.rdOn)return m;const q=m*v.road/v.speed;return t.bot&&!t.net?Math.max(m,Math.min(q,BOT)):q};
S.back=t=>{const v=t.v;return v.rev?Math.min(1,v.rev/v.speed):.4};
// pull in m/s2 from the engine: 60% of the power gets to the ground, soft ground holds back 0.4, a road 0.2; never above 1.9 (grip and gears) nor under 0.3
S.acc=(t,a)=>{const v=t.v;return v.pull?Math.max(.3,Math.min(1.9,.6*v.pull/Math.max(1.5,Math.abs(t.speed))-(t.rdOn?.2:.4))):a};
S.card=v=>cur&&v.road?(v.reload&&!v.apc&&!v.flame?`reload ${v.reload} s · `:'')+`road ${v.road} km/h, field ${v.speed}`+(v.apc||v.flame?'':` · ${v.apShells+v.heShells+(v.wp?v.wp.shells:0)} rounds`):null;
})(window.AH);
