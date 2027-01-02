// Your squad: four men who keep up with you, fight beside you, hold a spot when told to and come back after you lose them.
(function(A){'use strict';
const sizeOf=p=>p.sqMax??F.size,S=A.Soldier.prototype,hyp=Math.hypot,F=A.SQUAD={size:4,back:14,rejoin:55};
// where each man walks: metres to the right of you and behind you
const SLOT=[[-3.6,2.2],[3.8,2.6],[-6.6,5.8],[6.8,6.4]];
const free=(x,z)=>!A.isWater(x,z)&&!A.indoors(x,z,0.6);
const list=p=>A.inf.filter(s=>s.alive&&s.sq===p);
A.squadOf=list;
// open ground behind you, never in your view
function behind(p,k,d){for(let i=0;i<14;i++){const a=p.yaw+Math.PI+(k%2?1:-1)*(0.25+Math.random()*0.7),r=d+Math.random()*5+i*0.4,x=p.pos.x+Math.sin(a)*r,z=p.pos.z+Math.cos(a)*r;if(free(x,z))return [x,z]}return null}
function put(s,at,p){s.x=at[0];s.z=at[1];s.y=A.H(s.x,s.z);s.yaw=p.yaw;s.goal=[s.x,s.z];s.wp=s.cov=s.ck=s.ft=null;s.trail=[];s.burst=0;s.engT=0;s.hold=0;s.stance=0;s.inCov=false}
function join(s,p,k){s.sq=p;s.slot=k;s.goal=[s.x,s.z];s.wp=null;s.trail=[];s.mg=k===3}
const due=p=>p.sqDue||(p.sqDue=new Set());
// a new man comes out of the nearest door, trench or bunker, or from where nobody looks; at the start of a life the squad follows you out of yours
function recruit(p,k,d,first){if(p.ride)return false;const N=A.ENTRY,e=first&&p.from&&A.time-p.bornT<4?p.from:N.pick(p.team,p.pos.x,p.pos.z,{reach:80,man:35});
 if(e){due(p).add(k);N.send(e,p.team,s=>{due(p).delete(k);if(p.alive&&A.player===p||p.net)join(s,p,k)},null,true);return true}
 const at=behind(p,k,first?d:d+14);if(!at||!first&&N.seen(at[0],at[1]))return false;const s=A.spawnInf(p.team);put(s,at,p);join(s,p,k);return true}
const slotFree=p=>{const u=list(p).map(s=>s.slot).concat([...due(p)]);for(let k=0;k<sizeOf(p);k++)if(!u.includes(k))return k;return -1};
// a new life: whoever is left of the old squad comes along, friends close by join, the rest are fresh
A.squadForm=function(p,old){let k=0;for(const s of A.inf)if(s.sq&&s.sq!==p)if(s.alive&&s.sq===old&&k<sizeOf(p)&&!s.ride){if(p.from&&p.entry)A.ENTRY.send(p.from,p.team,null,s);else{const at=behind(p,k,5);if(at)put(s,at,p)}join(s,p,k++)}else s.sq=null;
 for(const s of A.inf){if(k>=sizeOf(p))break;if(s.alive&&!s.sq&&!s.ride&&!s.nest&&!s.pc&&s.team===p.team&&hyp(s.x-p.pos.x,s.z-p.pos.z)<18)join(s,p,k++)}
 for(;k<sizeOf(p);k++)recruit(p,k,5,true);p.sqHold=null};
A.squadDrop=()=>{for(const s of A.inf)s.sq=null};
S.order=function(){if(!this.alive||this.rng||!list(this).length)return;if(this.sqHold)this.sqHold=null;else this.sqHold={x:this.pos.x,z:this.pos.z,yaw:this.yaw};this.say(this.sqHold?'Squad: hold here':'Squad: on me','good');if(window.SFX)SFX.ui(this.sqHold?0:1);for(const s of list(this))s.sqT=Math.random()*0.35};
{const v0=S.vitals;S.vitals=function(dt){v0.call(this,dt);if(this.rng||!this.alive||A.HEADLESS)return;if(!this.sqOn){this.sqOn=true;A.squadForm(this,A._sqOld);A._sqOld=this}
 const L=list(this);this.sqN=L.length;
 // one new man at a time, on a point you hold or well away from the enemy
 if(L.length<sizeOf(this)){this.sqR=(this.sqR||0)+dt;if(this.sqR>(this.rsNear?4:10)){this.sqR=0;const k=slotFree(this);if(k>=0&&(this.rsNear||!foe(this,70))&&recruit(this,k,F.back))this.say('A man joins your squad','good')}}else this.sqR=0;
 if((this.rsNT=(this.rsNT||0)-dt)<=0){this.rsNT=1;this.rsNear=A.M.points.some((p,i)=>hyp(this.pos.x-p.x,this.pos.z-p.z)<45&&A.footHold(this.team,i))}
 const o=this.sqHold||{x:this.pos.x,z:this.pos.z,yaw:this.yaw};
 // the formation turns with your walk, not with every look around
 const dy=Math.atan2(Math.sin(o.yaw-(this.sqYaw??o.yaw)),Math.cos(o.yaw-(this.sqYaw??o.yaw)));this.sqYaw=(this.sqYaw??o.yaw)+dy*Math.min(1,dt*(this.speed>1.5||this.sqHold?2.5:0.25));const c=Math.cos(this.sqYaw),n=Math.sin(this.sqYaw);
 for(const s of L){if(s.entry||s.tun||s.hs||s.car||this.car&&hyp(s.x-o.x,s.z-o.z)<45)continue;if((s.sqT=(s.sqT??Math.random()*0.3)-dt)>0)continue;s.sqT=0.25+Math.random()*0.1;const q=SLOT[s.slot],D=hyp(s.x-o.x,s.z-o.z);
  let gx=o.x-q[0]*c-q[1]*n,gz=o.z+q[0]*n-q[1]*c;if(!free(gx,gz)){gx=o.x-n*2.5;gz=o.z-c*2.5}
  const d=hyp(s.x-gx,s.z-gz),far=D>(this.speed>3&&!this.sqHold?11:20);
  // left behind: stop shooting and run; hopelessly behind and out of sight: catch up
  if(far&&s.engT>0&&!(this.sqHold&&D<30)){s.engT=0;s.cov=null;s.inCov=false;s.stance=0;s.hold=0;s.burst=0;s.advT=3}
  if(!this.sqHold&&D>F.rejoin&&!s.ride){const f=(s.x-this.pos.x)*Math.sin(this.yaw)+(s.z-this.pos.z)*Math.cos(this.yaw);if(f<D*0.3||D>110){const at=behind(this,s.slot,F.back);if(at){put(s,at,this);continue}}}
  s.sqV=d>12?2.15:d>5?Math.max(1.3,Math.min(2,this.speed/3.6)):Math.max(0.65,Math.min(1.5,this.speed/4.2));
  if(d<2.2){if(!(s.engT>0)){s.hold=0.5;s.yaw=this.sqYaw+(s.slot%2?0.7:-0.7)*(s.slot>1?1.6:1)}}
  else{if(!s.goal||hyp(s.goal[0]-gx,s.goal[1]-gz)>1.2){s.goal=[gx,gz];if(!s.wp)s.trail=[]}if(!(s.engT>0))s.hold=0}}}}
function foe(p,r){for(const s of A.inf)if(s.alive&&s.team!==p.team&&hyp(s.x-p.pos.x,s.z-p.pos.z)<r)return true;return false}
{const t0=A.toTank;A.toTank=function(){A.squadDrop();A._sqOld=null;return t0.apply(this,arguments)}}
})(window.AH);
