// Match keeper: a new version of the page reloads every open copy of it, also in the middle of a match. So the running match is saved in this
// browser about once a second, and after a reload the title screen offers to pick it up again. The shooting range is not saved.
// Hooks in ui.js: A.isRunning(), A.getStats()/A.setStats(), A.resumeWx (the saved weather), A.resumeLay (which of the map's eight arrangements, world.js), A.applyResume() (called at the end of buildMatch).
// Kept: clock, points, tickets, scores, tank points, an AC-130 flight or the wait for the next, every tank (place, damage, shells) and where the infantry stand. Not kept: wrecks, craters and
// broken buildings; a tank that was knocked out comes back at its own base.
(function(A){
const KEY='ahmatch',MAXAGE=3*3600e3,$=id=>document.getElementById(id);let pend=null,fly=null; // fly: the saved AC-130 flight, until it is back in the air
const TANK=['speed','tur','pitch','aimYaw','aimPitch','immobile','turretOut','reloadT','ammo','apLeft','altOn','altN','heLeft','wpLeft','rkLeft','mag','repairT','repairCd','fixWait','smokeLeft','engineFire','fireT','fireSpread','extCharges','extCd','cdrDead','sl','slDead','mils','milsMode','held','rgN','rgB'];
const INF=['x','z','yaw','mg','prone','vc'];const r2=v=>typeof v==='number'?Math.round(v*1000)/1000:v;
const pick=(o,ks)=>{const q={};for(const k of ks)if(o[k]!==undefined&&(typeof o[k]!=='number'||isFinite(o[k])))q[k]=r2(o[k]);return q};
// the player on foot: place, health and what is left to shoot
function footSnap(p){if(p.snap)return p.snap();return {gun:p.gunKind,alive:p.alive,x:r2(p.pos.x),z:r2(p.pos.z),yaw:r2(p.yaw),pitch:r2(p.pitch),hp:r2(p.hp.hull),rk:p.rk,sat:p.satchels+p.charges.length,mag:p.gMag,res:p.gRes,zi:p.zi,fm:p.fm}}
function snap(){return {v:1,at:Date.now(),map:A.sel.map,team:A.sel.team,veh:A.sel.veh,era:A.era,wx:A.weather&&A.weather.name,lay:A.layout,camo:A.camoSeed?A.camoSeed():null,left:r2(A.timeLeft),hold:A.hold,tk:A.ticketSave(),ac:fly||(A.ac130&&A.ac130.save?A.ac130.save():null),score:A.score,bank:A.bank,my:A.myPoints,stats:A.getStats(),
 pts:A.M.points.map(p=>[p.owner,r2(p.prog)]),
 tanks:A.tanks.map(t=>({key:t.key,team:t.team,me:t.isPlayer?1:0,slot:t.slot,alive:t.alive,x:r2(t.pos.x),z:r2(t.pos.z),yaw:r2(t.yaw),hp:t.hp,s:pick(t,TANK)})),
 foot:A.player.foot?footSnap(A.player):null,
 ruins:A.ruins&&A.ruins(),
 inf:A.inf.filter(s=>s.alive&&!s.ride&&!s.gp).map(s=>({team:s.team,s:pick(s,INF)}))}}
A.saveMatch=()=>{if(A.NET&&(A.NET.mode==='guest'||A.NET.joined===A.M)||!A.isRunning||!A.isRunning()||A.range||A.ended||!A.M||!A.player||!(A.timeLeft>0))return false;try{localStorage.setItem(KEY,JSON.stringify(snap()));return true}catch(e){return false}};
A.dropMatch=()=>{try{localStorage.removeItem(KEY)}catch(e){}};
function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&d.v===1&&d.left>5&&Date.now()-d.at<MAXAGE&&window.VEH[d.veh]&&(window.MAP_LIST||[]).some(m=>m.key===d.map)&&Array.isArray(d.tanks)&&(d.foot||d.tanks.some(t=>t.me))&&d.tanks.every(t=>window.VEH[t.key]))return d}catch(e){}return null}
// runs once the fresh match has been built: puts the saved one in its place
A.applyResume=function(){const d=pend;pend=null;A.resumeWx=null;A.resumeLay=null;A.resumeCamo=null;if(!d||A.range)return;if(A.ruinsBack)A.ruinsBack(d.ruins);
 A.timeLeft=d.left;A.hold=d.hold||null;A.ticketLoad(d.tk);Object.assign(A.score,d.score);Object.assign(A.bank,d.bank);A.myPoints=d.my||0;if(d.stats)A.setStats(d.stats);
 A.M.points.forEach((p,i)=>{if(d.pts[i]){p.owner=d.pts[i][0];p.prog=d.pts[i][1]}});
 for(const t of A.tanks)if(t.mesh)A.scene.remove(t.mesh);A.tanks.length=0;
 for(const q of d.tanks){const t=A.spawnTank(q.key,q.team,!!q.me,q.slot);if(q.me)A.player=t;
  if(q.alive){t.pos.set(q.x,A.H(q.x,q.z),q.z);t.yaw=q.yaw;for(const z in t.hp)if(q.hp&&isFinite(q.hp[z]))t.hp[z]=Math.min(t.hp[z],q.hp[z]);Object.assign(t,q.s);if(t.sync)t.sync()}}
 if(A.iwoSkipRide)A.iwoSkipRide();
 const f=d.foot,p=A.player;if(f&&p.restore&&f.alive)p.restore(f);else if(f&&p.foot&&!p.fly&&f.alive){p.entry=null;if(A.ENTRY)A.ENTRY.stopPlayer(p);p.pos.set(f.x,A.H(f.x,f.z),f.z);p.yaw=f.yaw;p.pitch=f.pitch||0;p.hp.hull=f.hp;p.rk=f.rk;p.satchels=f.sat;p.gMag=f.mag;p.gRes=f.res;if(f.zi!==undefined)p.zi=f.zi;if(f.fm&&p.setFire){p.setFire(f.fm|0);A.FIREMODE.last[p.gun.key]=p.fm}p.loaded=f.rk>0}
 const men={US:[],GER:[]};for(const m of d.inf||[])if(men[m.team])men[m.team].push(m.s);
 for(const s of A.inf){const m=men[s.team].pop();if(!m)continue;Object.assign(s,m);s.y=A.H(s.x,s.z);s.goal=null;if(s.mesh){s.mesh.position.set(s.x,s.y,s.z);s.mesh.rotation.y=s.yaw||0}}};
function offer(d){if(d.map==='khesanh_night'){d.map='khesanh';d.wx='vnight'}const M=(window.MAP_LIST||[]).find(m=>m.key===d.map),s=Math.floor(d.left),el=document.createElement('div');el.id='resume';el.setAttribute('role','dialog');el.setAttribute('aria-labelledby','rsH');
 el.innerHTML='<div class="rsbox"><h2 id="rsH" class="stencil">Your match is still on</h2><p id="rsT"></p><div class="rsb"><button id="rsGo">RESUME MATCH</button><button id="rsNo">MAIN MENU</button></div></div>';
 document.body.appendChild(el);$('rsT').textContent=`The game reloaded while you were playing${M?' '+M.name:''}. The clock stopped at ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}.`;
 const shut=()=>el.remove();$('rsNo').addEventListener('click',()=>{A.dropMatch();shut()});
 $('rsGo').addEventListener('click',()=>{shut();Object.assign(A.sel,{map:d.map,team:d.team,veh:d.veh,era:d.era,foot:d.foot?d.foot.gun:null});pend=d;fly=d.ac||null;A.resumeWx=d.wx||null;A.resumeLay=d.lay;A.resumeCamo=d.camo;if(window.SFX&&SFX.resume)SFX.resume();
  A.deploy().then(ok=>{if(!ok){pend=fly=null;A.resumeWx=null;A.resumeLay=null;return}
   // the gunship takes over the draw loop, so it starts once the loading screen has lifted
   const M=A.M,w=setInterval(()=>{if(A.M===M&&A.isRunning()&&!$('loading').classList.contains('hide'))return;clearInterval(w);const f=fly;fly=null;if(f&&A.M===M&&A.isRunning()&&A.ac130&&A.ac130.load)A.ac130.load(f)},50)})});
 $('rsGo').focus()}
setInterval(A.saveMatch,1000);addEventListener('pagehide',A.saveMatch);document.addEventListener('visibilitychange',()=>{if(document.hidden)A.saveMatch()});
{const e0=A.onEnd;A.onEnd=function(e){A.dropMatch();return e0.apply(this,arguments)}}
const d=load();if(d)offer(d);
})(window.AH);
