// Computer tank crews that think a little (Kevin, 12-29: "more advance ai"). Loaded right after tactics.js. units.js still picks goals, drives and shoots;
// this file looks at the result each step and takes the wheel for a moment: back into cover to reload or repair, front plate toward the gun that
// threatens it, turret onto whoever just hit it, better choice of target, and keeping pace with the infantry. Only the host's computer runs it.
// Fair play: a crew only knows what it sees (A.los) or what just hit it, and then only roughly from where. All numbers in C.
(function(A){'use strict';
const hyp=Math.hypot,R=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v,wr=a=>Math.atan2(Math.sin(a),Math.cos(a));
const C=A.TANKBRAIN={on:true,
 hide:24,hideHurt:46,hurt:0.55,peek:[0.2,1.1],stay:16,rest:[7,12], // metres to a spot out of sight while reloading / when badly hurt; below this share of hull he stays to repair; seconds
 angle:0.3,show:0.95, // radians the front plate is turned off the enemy's line; more than this of his side showing: turn in first
 hitMem:9,hitErr:0.14, // seconds a crew looks for the gun that hit it; how wrong its guess of the direction is (radians)
 wait:[65,135],waitMax:16,waitMen:4,pace:0.55}; // metres from a defended point where a lone tank waits for infantry, for how long, from so many defenders; throttle with infantry beside it
const X=A.brain={stats:{hide:0,none:0,angle:0,look:0,wait:0}};
const S=X.stats;
const aims=(o,t)=>{const a=Math.atan2(t.pos.x-o.pos.x,t.pos.z-o.pos.z);return Math.abs(wr(a-o.yaw-(o.tur||0)))<0.12};
const face=(o,t)=>{const r=wr(Math.atan2(t.pos.x-o.pos.x,t.pos.z-o.pos.z)-o.yaw);return Math.abs(r)<0.8?0:Math.abs(r)>2.4?3:r>0?2:1};
// ---------- which tank first: called for each enemy in reach (units.js); smaller = sooner ----------
X.weigh=(t,o)=>{if(!C.on||!o.v||!o.v.pen)return 1;let k=(A.ARC&&A.ARC.on()?A.ARC.can(t,o,face(o,t)):o.v.pen[face(o,t)].indexOf(t.classLetter())>=0)?0.9:1.25;if(aims(o,t))k*=0.85;if(o.hp.hull<o.v.hp.hull*0.4)k*=0.9;
 let n=0;for(const f of A.tanks)if(f!==t&&f.alive&&f.team===t.team&&f.bot&&f.bot.target===o)n++;if(n>1)k*=1.15;return Math.max(0.8,k)};
// ---------- being hit tells the crew roughly where from ----------
{const r0=A.report;A.report=function(r){const t=r&&r.target,s=r&&r.shooter;if(t&&t.bot&&s&&s.pos&&s.team!==t.team){const a=Math.atan2(s.pos.x-t.pos.x,s.pos.z-t.pos.z)+R(-C.hitErr,C.hitErr),d=hyp(s.pos.x-t.pos.x,s.pos.z-t.pos.z)*R(0.8,1.2);
  t.bot.hit={x:t.pos.x+Math.sin(a)*d,z:t.pos.z+Math.cos(a)*d,t:A.time}}return r0.apply(this,arguments)}}
// ---------- a place close by that the threat can't see, best straight behind him ----------
const near=[],a0={x:0,y:0,z:0},b0={x:0,y:0,z:0};
function blocked(t,x,z){A.solidsNear(x,z,t.r+4,near);const y=A.H(x,z);for(const o of near)if(o.kind!=='wall'&&o.alive!==false&&A.circleBox(x,z,t.r*0.9,y,o))return true;return A.isWater(x,z)||Math.abs(x)>A.HALF-20||Math.abs(z)>A.HALF-20||A.tanks.some(q=>q!==t&&hyp(q.pos.x-x,q.pos.z-z)<q.r+t.r+1)}
const unseen=(f,x,z)=>{a0.x=f.x;a0.z=f.z;a0.y=A.H(f.x,f.z)+2.4;b0.x=x;b0.z=z;b0.y=A.H(x,z)+1.7;return !A.los(a0,b0)};
function spot(t,f,max){const back=Math.atan2(t.pos.x-f.x,t.pos.z-f.z);let b=null,bs=1e9;
 for(const w of[0,0.5,-0.5,1,-1,1.6,-1.6])for(let d=7;d<=max;d+=d<20?6:9){const a=back+w,x=t.pos.x+Math.sin(a)*d,z=t.pos.z+Math.cos(a)*d;if(blocked(t,x,z))break; // something in the way: no use looking further on
  const s=d+Math.abs(w)*9;if(s>=bs)break;if(unseen(f,x,z)){b=[x,z];bs=s;break}}return b}
// drive to x,z, backwards when it lies behind
function drive(t,x,z,k){const a=wr(Math.atan2(x-t.pos.x,z-t.pos.z)-t.yaw);if(Math.abs(a)>1.75){const e=wr(a+Math.PI);t.throttle=Math.abs(e)>0.9?-0.4:-1;t.steer=(t.speed<-0.3?-1:1)*cl(e*2,-1,1)}else{t.throttle=Math.abs(a)>1?0.2:k||0.9;t.steer=cl(a*2,-1,1)}}
function release(b){b.hd=null;b.hdCd=A.time+R(...C.rest);b.stuck=0;b.atGoal=false}
function after(t,dt){const b=t.bot,v=t.v,now=A.time,o=b.target,hit=b.hit&&now-b.hit.t<C.hitMem?b.hit:null,can=!t.immobile&&t.repairT<=0;
 // hit by a gun nobody on board sees: turn the turret there, never mind the riflemen
 if(hit&&!o&&!v.casemate){const a=Math.atan2(hit.x-t.pos.x,hit.z-t.pos.z);t.aimYaw=a+Math.sin(now*0.9+(t.id||0))*0.12;t.mg=false;if(!hit.seen){hit.seen=1;S.look++}}
 if(b.ride||t.ride)return;
 const f=o?o.pos:hit,hurt=t.hp.hull<v.hp.hull*C.hurt||t.hp.track<=0||t.turretOut;
 // ---------- in cover, or on the way ----------
 if(b.hd){const h=b.hd;if(!can&&t.immobile&&t.repairT<=0||now>h.end){release(b);return}
  const d=hyp(h.x-t.pos.x,h.z-t.pos.z);if(!h.in){if(d<2.5){h.in=now;h.till=now+R(...C.peek)}else if(b.rev>0||(h.st=(h.st||0)+(Math.abs(t.speed)<0.3?dt:-dt/2))>2.5){release(b);return}else if(can){drive(t,h.x,h.z);return}}
  t.throttle=0;t.steer=0;if(o&&o!==h.o||hit&&hit.t>h.in){release(b);b.hdCd=now+2;return} // somebody else found him here
  if(t.damaged()&&t.hp.hull<v.hp.hull*0.8&&!o&&t.repairT<=0)t.startRepair();
  const fixing=t.repairT>0||h.hurt&&now-h.in<12&&t.damaged()&&t.repairCd<=0;if(!fixing&&t.reloadT<0.4&&now>h.till)release(b);
  else if(!hit&&can){const a=wr(Math.atan2(h.fx-t.pos.x,h.fz-t.pos.z)-t.yaw);if(Math.abs(a)>0.3&&Math.abs(a)<2)t.steer=cl(a*1.5,-1,1)}return}
 if(!can)return;
 // under fire with an empty gun, or badly hurt: out of his sight, front plate toward him if it can be done
 if(f&&!(now<b.hdCd)&&!(b.rev>0)&&!v.flame&&(hurt?(o&&aims(o,t)||hit):hit&&now-hit.t<4&&t.reloadT>1.6)){const q=spot(t,f,hurt?C.hideHurt:C.hide);if(q){S.hide++;b.hd={x:q[0],z:q[1],fx:f.x,fz:f.z,o,hurt,end:now+C.stay+(hurt?10:0)};b.flank=false;if(b.retreat){b.retreat=false;b.goal=null;b.goalKey=null}drive(t,q[0],q[1]);return}S.none++;b.hdCd=now+3}
 // ---------- armour toward the gun ----------
 if(o&&!v.casemate&&!v.apc&&!(b.rev>0)&&!b.retreat){const a=wr(Math.atan2(o.pos.x-t.pos.x,o.pos.z-t.pos.z)-t.yaw),stop=t.throttle===0&&Math.abs(t.speed)<0.8;
  if(stop||!b.flank&&Math.abs(a)>C.show&&aims(o,t)&&(b.turnT=(b.turnT||0)+dt)<7){if(b.ang===undefined||b.angO!==o){b.ang=a>=0?-1:1;b.angO=o;S.angle++}const e=wr(a+b.ang*C.angle);t.throttle=0;t.steer=Math.abs(e)>0.09?cl(e*2,-1,1):0;if(Math.abs(a)<C.show)b.turnT=0}}
 // ---------- together with the men on foot ----------
 const p=b.goalObj;if(p&&!o&&!b.retreat&&!b.det&&t.throttle>0&&(b.curRole==='push'||b.curRole==='flank')){const d=hyp(p.x-t.pos.x,p.z-t.pos.z);if((b.mT=(b.mT||0)-dt)<=0){b.mT=0.7;let us=0,foe=0;for(const s of A.inf){if(!s.alive||s.ride)continue;if(s.team===t.team){if(hyp(s.x-t.pos.x,s.z-t.pos.z)<34)us++}else if(d<C.wait[1]&&hyp(s.x-p.x,s.z-p.z)<50)foe++}b.pals=us;b.foes=foe}
  if(d>C.wait[0]&&d<C.wait[1]&&b.pals<2&&b.foes>=C.waitMen&&b.waitP!==p){if(!b.waitT){b.waitT=now;S.wait++}if(now-b.waitT<C.waitMax){t.throttle=0;t.steer=0;return}b.waitP=p}else if(b.waitT&&d>C.wait[1]+30){b.waitT=0;b.waitP=null}
  if(b.pals>=3&&d<260&&d>45&&!v.wheels&&v.cls!=='Light')t.throttle=Math.min(t.throttle,C.pace)}
 else if(b.goalObj!==b.wObj){b.wObj=b.goalObj;b.waitT=0;b.waitP=null}}
{const u0=A.updateBot;A.updateBot=function(t,dt){const r=u0.apply(this,arguments);if(C.on&&t.alive&&t.bot&&!A.range)try{after(t,dt)}catch(e){console.warn('tankbrain',e);C.on=false}return r}} // if it ever fails, the old crews take over
})(window.AH);
