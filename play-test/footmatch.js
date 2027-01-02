// On foot in a real match: where you spawn, how the enemy sees, hunts and hurts you, health that comes back, restocking, and the extra things on screen.
// Loaded after infantry.js and guns.js, only when someone plays on foot. Hooks: units.js asks A.footMe, A.footTarget, A.footShot, A.footThreat,
// A.footGoal and A.footFront; ui.js calls A.footStart, A.toFoot and A.toTank. The shooting range uses none of it.
(function(A){
const T=window.THREE,D2R=Math.PI/180,clamp=A.clamp,V3=T.Vector3,S=A.Soldier.prototype;
// All tuning in one place. Health is 100 and comes back by itself after a few seconds without a hit: these are guesses, tuned for feel
const F=A.FOOT={regenAfter:4.5,regen:32,rifle:60,mg:40,tankMg:30,aim:0.7,near:140,shooters:5,grace:3.5};
A.footMe=()=>{const p=A.player;return p&&p.foot&&p.alive&&!A.range?p:null};
const other=t=>t==='US'?'GER':'US',hyp=Math.hypot;
// what may stand between two points: ground, buildings, low walls and smoke. Unlike A.los it goes all the way, so cover right in front of you counts
const near=[],_n=new V3();
function clear(ax,ay,az,bx,by,bz){const dx=bx-ax,dy=by-ay,dz=bz-az,L=hyp(dx,dy,dz);if(L<0.5)return true;if(A.smokes.length&&A.smokeBlocks({x:ax,y:ay,z:az},{x:bx,y:by,z:bz}))return false;const n=Math.min(40,Math.ceil(L/5));
 for(let i=1;i<n;i++){const k=i/n;if(A.H(ax+dx*k,az+dz*k)>ay+dy*k)return false}
 const w=A.wallHit(ax,ay,az,bx,by,bz);return w<0||w>L-0.25}
A.footClear=clear;

// ---------- spawning ----------
const kitFor=team=>{if(A.era==='vn')return window.KITS[team==='US'?'law':'rpg2'];if(team==='GER'&&A.axis==='JPN')return A._jpnKit||(A._jpnKit=Object.assign({},window.KITS.rpg2,{key:'none',none:1,name:'Rifleman',team:'GER',sleeve:0x857c50})); // Japanese: no rocket launcher, a second satchel
 if(team==='GER')return window.KITS.psch;if(A.allies==='UK')return window.KITS.piat;
 // no Soviet launcher could be confirmed for the game, so they carry a second satchel instead
 if(A.allies==='SOV')return A._sovKit||(A._sovKit=Object.assign({},window.KITS.rpg2,{key:'none',none:1,name:'Rifleman',team:'US',sleeve:0x7f7b52}));return window.KITS.bazooka};
const enemiesNear=(team,x,z,r)=>{let n=0;for(const s of A.inf)if(s.alive&&s.team!==team&&hyp(s.x-x,s.z-z)<r)n++;for(const t of A.tanks)if(t.alive&&t.team!==team&&hyp(t.pos.x-x,t.pos.z-z)<r)n++;return n};
A.footHold=(team,i)=>{const p=A.M.points[i];return p.owner===team&&!enemiesNear(team,p.x,p.z,45)};
// dry, open ground close to x, z
function open(x,z,r0,r1,to){for(let k=0;k<60;k++){const a=Math.random()*6.283,r=r0+(r1-r0)*Math.random()+k*0.25,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(A.isWater(X,Z)||A.indoors(X,Z,0.8)||Math.abs(X)>A.HALF-20||Math.abs(Z)>A.HALF-20||A.tanks.some(t=>hyp(t.pos.x-X,t.pos.z-Z)<t.r+2))continue;if(to&&k<45){const L=hyp(to.x-X,to.z-Z)||1,x2=X+(to.x-X)/L*16,z2=Z+(to.z-Z)/L*16;if(!clear(X,A.H(X,Z)+1.5,Z,x2,A.H(x2,z2)+1.5,z2))continue}return [X,Z]}return [x,z]}
const order=team=>A.homeIdx[team]===0?[0,1,2]:[2,1,0];
// the point your side fights for next
function front(team){const P=A.M.points,o=order(team);for(const i of o)if(P[i].owner!==team)return P[i];let b=P[o[2]],n=0;for(const i of o){const e=enemiesNear(team,P[i].x,P[i].z,90);if(e>n){n=e;b=P[i]}}return b}
A.footFrontPoint=front;
// behind the lines: 140 m short of the fight on your own side, further back while the enemy stands there
function rally(team){const p=front(team),h=A.M.hq[team],dx=h[0]-p.x,dz=h[1]-p.z,L=hyp(dx,dz)||1;let d=Math.min(140,L);while(d<L-30&&enemiesNear(team,p.x+dx/L*d,p.z+dz/L*d,110))d+=35;const e=A.ENTRY.forPlayer(team,p.x+dx/L*d,p.z+dz/L*d,p,175,80,100);if(e)return Object.assign([e.x,e.z],{e});return open(p.x+dx/L*d,p.z+dz/L*d,0,14,p)}
// i: 0-2 a point you hold, anything else behind the lines
function place(team,i){if(i>=0&&i<3&&A.footHold(team,i)){const p=A.M.points[i],f=front(team),h=A.M.hq[other(team)],to=f===p?{x:h[0],z:h[1]}:f,a=Math.atan2(p.x-to.x,p.z-to.z),e=A.ENTRY.forPlayer(team,p.x+Math.sin(a)*14,p.z+Math.cos(a)*14,to,70,45);if(e)return {x:e.x,z:e.z,yaw:0,e};const at=open(p.x+Math.sin(a)*14,p.z+Math.cos(a)*14,0,12,to);return {x:at[0],z:at[1],yaw:Math.atan2(to.x-at[0],to.z-at[1])}}
 const at=rally(team),f=front(team);if(!at.e)at.e=A.ENTRY.onTruck(team,{x:at[0],z:at[1]});return {e:at.e,x:at[0],z:at[1],yaw:Math.atan2(f.x-at[0],f.z-at[1])}}
function soldier(team,gun,at){const old=A.player&&A.player.foot?A.player:null,p=new A.Soldier(A.CAM.kit(kitFor(team),gun),at.x,at.z,at.yaw,30,A.gunFor(team,gun,A.era,A.allies));p.gunKind=gun;A.CAM.dress(p);p.slot='foot';p.bornT=A.time;p.hitT=-99;p.firedT=-99;p.arcs=[];
 if(old){p.charges=old.charges;p.rockets=old.rockets;old.charges=[];old.rockets=[];old.dispose();if(p.charges.length&&!p.kit.none)p.satchels=0}A.player=p;overlay(0);if(at.e)A.ENTRY.playerIn(p,at.e);return p}
{const m0=S.move;S.move=function(dt){if(this.entry&&!this.car)return A.ENTRY.playerMove(this,dt);return m0.call(this,dt)}}
// at the start of a match: an AI crew takes your place in the tank line
A.footStartWith=gun=>team=>{A.spawnTank(A.pickBot(team),team,false,0);return soldier(team,gun,place(team,-1))};
A.toFoot=function(gun,i){const o=A.player,team=o.team;if(!o.foot){const k=A.tanks.indexOf(o);o.isPlayer=false;if(k>=0){A.respawn(o)}}return soldier(team,gun,place(team,i))};
A.toTank=function(key){const o=A.player,team=o.team,k=A.tanks.findIndex(t=>t.team===team&&t.slot===0);o.dispose();overlay(0);const b=A.tanks[k];if(b){if(b.mesh)A.scene.remove(b.mesh);if(b.flyTur){A.scene.remove(b.flyTur);A.flying=A.flying.filter(f=>f.o!==b.flyTur)}if(b.rider)A.knockRider(b.rider,null,0.3);for(const s of(b.pass||[]).slice())A.knockRider(s,null,0,true)}
 const n=A.spawnTank(key,team,true,0);if(k>=0){A.tanks.splice(A.tanks.indexOf(n),1);A.tanks[k]=n}A.player=n;return n};

// ---------- how the enemy deals with you ----------
A.engageFoot=p=>{p.firedT=A.time};
A.footSeen=(q,hit)=>{q.shootT=hit?Math.max(q.shootT,0.8):Math.min(q.shootT,0.6);if(!q.ft||!q.ft.foot){q.footT=A.time}};
const eyeOf=s=>s.y+(s.engT>0&&!s.cov?(s.stance===2?0.35:1.1):1.55);
const dark=()=>A.night&&A.night()?0.62:1;
const sight=me=>A.time-me.firedT<3?230:(me.crouched&&me.speed<1?62:me.speed>5?150:112)*dark();
// may soldier s pick you instead of the target he has at distance bd?
A.footTarget=function(s,bd){const me=A.footMe();if(!me||me.gunKind==='cam'||s.team===me.team||A.time-me.bornT<F.grace||A.inSpawn(me))return null;const d=hyp(me.pos.x-s.x,me.pos.z-s.z),mine=s.ft===me;if(d>sight(me)||d*(mine?0.65:0.85)>bd)return null;
 if(!mine&&d>30){let n=0;for(const q of A.inf)if(q.alive&&q.ft===me&&q.engT>0)n++;if(n>=F.shooters)return null}
 if(!clear(s.x,eyeOf(s),s.z,me.pos.x,me.pos.y+me.eye,me.pos.z)||!A.seesMan(s,me))return null;if(!mine)s.footT=A.time;return {o:me,d}};
// one round at you: true when it hits. Aim settles over two seconds; running, crouching and cover all spoil it
A.footShot=function(s,me,d){const h=eyeOf(s),x=me.pos.x,y=me.pos.y,z=me.pos.z,head=clear(s.x,h,s.z,x,y+me.eye,z),body=clear(s.x,h,s.z,x,y+me.eye*0.6,z);if(!head&&!body)return false;let n=0;for(const q of A.inf)if(q.alive&&q.ft===me&&q.burst>0)n++;
 const p=F.aim*(s.mg?0.1:0.17)*clamp(1.25-d/190,0.15,1.1)*(me.speed>6?0.42:me.speed>2?0.68:1)*(me.crouched?0.75:1)*Math.min(1,0.12+(A.time-(s.footT||0))/2.2)*Math.min(1,3/Math.max(1,n))*(body?1:head?0.4:0);
 if(Math.random()<p&&A.time-me.bornT>F.grace){me.hurt(s.mg?F.mg:F.rifle,s,'a '+who(s.team)+(s.mg?' machine gun':' rifleman'));return true}
 if(window.SFX&&Math.random()<0.85){const a=Math.random()*6.283;SFX.whiz({x:x+Math.sin(a)*2,y:y+me.eye,z:z+Math.cos(a)*2},A.rand(0.6,5))}return false};
const who=t=>A.era==='vn'?(t==='US'?(A.allies==='AUS'?'Australian':'US'):'North Vietnamese'):t==='GER'?(A.axis==='JPN'?'Japanese':'German'):A.allies==='UK'?'British':A.allies==='SOV'?'Soviet':'American';
A.footHurt=function(me,s,zone,hp,d){const o=s.owner,n=o&&o.v&&o.v.name||'tank';if(s.type==='MG')me.hurt(F.tankMg*(zone===0?1.6:1),o&&o.pos||hp,`the machine gun of a ${n}`,o);else me.hurt(400,o&&o.pos||hp,`a shell from a ${n}`,o)};
// a burst nearby: deadly close up, a wall or a fold in the ground takes most of it
A.footBlast=function(hp,R,own,vx,vz){const me=A.footMe();if(!me||own===me||own&&own.team===me.team||!A.blastOpen(hp,me.pos.x,me.pos.y,me.pos.z,vx,vz))return;const r=R*1.7,d=hyp(me.pos.x-hp.x,me.pos.y+0.8-hp.y,me.pos.z-hp.z);if(d>r)return;const k=1-d/r,open=clear(hp.x,hp.y+0.7,hp.z,me.pos.x,me.pos.y+me.eye*0.7,me.pos.z);
 me.hurt(190*k*(me.crouched?0.75:1)*(open?1:0.3),hp,own&&own.v?`a shell from a ${own.v.name}`:'an explosion',own);A.shake=Math.max(A.shake||0,0.9*k)};
S.hurt=function(n,from,what,by){if(!this.alive||A.inSpawn(this)||A.range)return;this.hp.hull-=n;this.hitT=A.time;this.punch+=A.rand(0.004,0.012);if(from){this.arcs.push({x:from.x,z:from.z,t:1.3});if(this.arcs.length>5)this.arcs.shift()}if(window.SFX)SFX.thud(this.eyePos(),0.45);if(this.hp.hull<=0)this.die(what,by)};
// which soldier should tank t shoot at when it has no tank to fight, or when you just hit it with a rocket
A.footThreat=function(t,best){const me=A.footMe();if(!me||me.gunKind==='cam'||me.team===t.team||A.inSpawn(me)||A.time-me.bornT<F.grace)return null;const d=t.pos.distanceTo(me.pos),hot=A.time-(t.rockT===undefined?-99:t.rockT)<8&&d<170;if(best&&!hot)return null;
 if(!hot){if(d>Math.min(170,sight(me)))return null;for(const s of A.inf)if(s.alive&&s.team!==t.team&&!s.ride&&hyp(s.x-t.pos.x,s.z-t.pos.z)<d*0.7)return null}
 return A.seesFoe({x:t.pos.x,y:t.pos.y+2.4,z:t.pos.z},me)?me:null};
// its machine gun comes in bursts and needs a moment first; no high explosive in your face at once either
A.footMg=function(t){const b=t.bot;if(!(A.time-b.fLast<1.5))b.fT=A.time;b.fLast=A.time;return A.time-b.fT>1.1&&(A.time+t.id*0.7)%2.2<1.15};
A.footHe=t=>A.time-t.bot.fT>2.5;
// both sides send most men where you fight, and new ones come up close enough to matter
A.footGoal=()=>{const me=A.footMe();if(!me)return null;const P=A.M.points;let b=front(me.team);for(const p of P)if(hyp(p.x-me.pos.x,p.z-me.pos.z)<70&&(p.owner!==me.team||enemiesNear(me.team,p.x,p.z,120)))b=p;return b};
A.footFront=team=>{const p=A.player,me=p&&p.foot&&!A.range?p:null;if(!me||Math.random()<0.2)return null;const g=A.footGoal()||front(me.team),h=A.M.hq[team],dx=h[0]-g.x,dz=h[1]-g.z,L=hyp(dx,dz)||1;
 for(const d of[A.rand(110,160),190,240]){const k=Math.min(d,L)/L,x=g.x+dx*k,z=g.z+dz*k;if(team!==me.team&&hyp(x-me.pos.x,z-me.pos.z)<110)continue;return [x,z]}return null};

// ---------- health, restocking, tanks rolling over you ----------
let ov=null,ovK=0;function overlay(k){if(A.HEADLESS)return;if(!ov){ov=document.createElement('div');ov.id='hurt';ov.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;background:radial-gradient(ellipse at center,rgba(120,0,0,0) 42%,rgba(130,8,4,.55) 78%,rgba(70,0,0,.9) 100%)';document.body.appendChild(ov)}k=Math.round(k*50)/50;if(k!==ovK){ovK=k;ov.style.opacity=k}}
A.footOverlay=overlay;
S.vitals=function(dt){if(this.rng)return;for(const a of this.arcs)a.t-=dt;while(this.arcs.length&&this.arcs[0].t<=0)this.arcs.shift();
 if(A.time-this.hitT>F.regenAfter&&this.hp.hull<100)this.hp.hull=Math.min(100,this.hp.hull+F.regen*dt);overlay(Math.pow(clamp(1-this.hp.hull/100,0,1),0.8));
 for(const t of A.tanks){if(!t.alive||t.team===this.team||Math.abs(t.speed)<3)continue;const c=Math.cos(t.yaw),s=Math.sin(t.yaw),dx=this.pos.x-t.pos.x,dz=this.pos.z-t.pos.z,lx=dx*c-dz*s,lz=(dx*s+dz*c)*Math.sign(t.speed),v=t.v.dim;if(Math.abs(lx)<v.W/2+0.1&&lz>v.L/2-0.6&&lz<v.L/2+0.75&&this.pos.y<t.pos.y+1.2){this.hurt(400,t.pos,`the tracks of a ${t.v.name}`,t);return}}
 // restock on a point your side holds without an enemy on it, or at the start line
 if((this.rsT=(this.rsT||0)-dt)<=0){this.rsT=0.4;const G=this.gun,k=this.kit,sat=(k.none?2:1)-this.charges.length,need=this.gunKind!=='cam'&&(this.rk<(k.none?0:k.carry)||this.satchels<sat||this.gRes<G.res*0.85);let at=false;if(need){const h=A.M.hq[this.team];at=hyp(this.pos.x-h[0],this.pos.z-h[1])<62;for(let i=0;i<3&&!at;i++){const p=A.M.points[i];at=hyp(this.pos.x-p.x,this.pos.z-p.z)<45&&A.footHold(this.team,i)}}
  this.rsK=at?(this.rsK||0)+0.4:0;this.rsOn=at;if(this.rsK>=2.4){this.rsK=0;this.rsOn=false;this.rk=k.none?0:k.carry;this.satchels=Math.max(this.satchels,sat);this.gRes=G.res;this.say('Rockets, satchel and ammunition restocked','good');if(window.SFX)SFX.reload()}}};
A.onFootDead=function(p,by){overlay(0.75);A.feed.unshift({t:A.time,txt:(by&&by.v?by.v.name:by&&by.pname||'The enemy')+' killed you',team:by&&by.team===p.team?p.team:other(p.team)});if(A.feed.length>5)A.feed.pop();if(A.footDeadUI)A.footDeadUI()};

// ---------- on screen ----------
const _p=new V3();let frT=0;
S.drawMore=function(c,W,H,cam){if(this.rng)return;const x=W/2,y=H/2;
 // where the fire comes from
 for(const a of this.arcs){const an=-(Math.atan2(a.x-this.pos.x,a.z-this.pos.z)-this.yaw)-Math.PI/2,R=Math.min(W,H)*0.17;c.globalAlpha=Math.min(1,a.t*1.4);c.strokeStyle='#e23a28';c.lineWidth=7;c.beginPath();c.arc(x,y,R,an-0.3,an+0.3);c.stroke()}
 // friends carry a small blue mark, so nobody has to guess
 c.globalAlpha=1;this.onFriend=false;const d=this.dir(_p).clone(),e=this.eyePos(new V3());for(const s of A.inf){if(!s.alive||s.team!==this.team||s.ride)continue;const D=hyp(s.x-this.pos.x,s.z-this.pos.z);if(D>110)continue;const st=s.engT>0&&!s.cov?s.stance:0,h=st===2?0.8:st===1?1.75:2.25;
  if(this.cur==='gun'&&A.manHit(s,e,d,120))this.onFriend=true;if(!s.sq&&A.infCap>60&&D>55)continue;_p.set(s.x,s.y+h,s.z).project(cam);if(_p.z>1||Math.abs(_p.x)>1||Math.abs(_p.y)>1)continue;const X=(_p.x+1)/2*W,Y=(1-_p.y)/2*H;if(this.ads>0.5&&hyp(X-x,Y-y)<60)continue;const k=clamp(5.5-D/32,2.6,5.5);c.globalAlpha=clamp(1.15-D/130,0.3,0.95);c.beginPath();c.moveTo(X-k,Y-k*1.1);c.lineTo(X+k,Y-k*1.1);c.lineTo(X,Y);c.closePath();c.fillStyle=s.sq?'#a5f07a':'#8fc0ff';c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=2;c.stroke();c.fill()}
 c.globalAlpha=1};
// extra lines under the top edge
{const h0=S.hint;S.hint=function(key){const L=h0.call(this,key);if(!this.alive||this.rng)return L;if(this.rsOn)L.push(['ok','RESTOCKING…']);else if(this.cur==='gun'&&this.gMag+this.gRes<this.gun.mag)L.push(['low','LOW ON AMMUNITION: restock on a point your side holds']);return L}}

// ---------- soldiers close to you get legs that walk; from a tank nobody could tell ----------
const cut=new Map();
function split(g){let q=cut.get(g);if(q)return q;const n=g.attributes.position.count,lv=g.userData.leg||36,KS=g.attributes.aT?['position','normal','color','aT'].concat(g.attributes.aK?['aK']:[]):['position','normal','color'],body=new T.BufferGeometry();for(const k of KS)body.setAttribute(k,g.attributes[k]);body.setDrawRange(lv*2,n-lv*2);
 const leg=i=>{const b=new T.BufferGeometry();for(const k of KS)b.setAttribute(k,new T.BufferAttribute(g.attributes[k].array.slice(i*lv*3,(i+1)*lv*3),3));b.translate(i?-0.12:0.12,-0.82,0);return b};
 q={body,l:leg(0),r:leg(1)};cut.set(g,q);return q}
function legsOn(s){const g=s.mesh.geometry,q=split(g);s.legG=g;s.mesh.geometry=q.body;s.legs=[0,1].map(i=>{const m=new T.Mesh(i?q.r:q.l,s.mesh.material);m.position.set(i?0.12:-0.12,0.82,0);s.mesh.add(m);return m});s.lx=s.x;s.lz=s.z;s.lph=Math.random()*6}
function legsOff(s){if(!s.legs)return;for(const m of s.legs)s.mesh.remove(m);s.mesh.geometry=s.legG;s.legs=null}
// in a jeep: only the upper body shows
A.footSeat=(s,on)=>{if(!s.mesh||!s.mesh.isMesh)return;if(on&&!s.legs)legsOn(s);if(s.legs)for(const m of s.legs)m.visible=!on};A.footTorso=m=>{if(m.isMesh)m.geometry=split(m.geometry).body};
{const k0=A.killInf;A.killInf=function(s){if(s.alive)legsOff(s);return k0.apply(this,arguments)}}
{const u0=A.updateInf;let lateT=0;A.updateInf=function(dt){u0(dt);if(A.HEADLESS)return;const me=A.player&&A.player.foot&&!A.range?A.player:null;
 // men left far behind the fight, and out of your sight, join it again as fresh reinforcements
 if(me&&(lateT-=dt)<=0){lateT=Math.min(0.6,16/A.infCap);const g=A.footGoal()||front(me.team);for(const s of A.inf){if(!s.alive||s.ride||s.sq||s.entry||s.tun||s.pc||s.nest||s.hs||s.dd||s.gh||s.snp||s.engT>0||hyp(s.x-g.x,s.z-g.z)<240||hyp(s.x-me.pos.x,s.z-me.pos.z)<240||s.sent>A.time)continue;{const j=s.tac&&s.tac.job;if(j&&j.p!==g&&hyp(s.x-j.p.x,s.z-j.p.z)<240)continue}const at=A.footFront(s.team);if(!at||A.ENTRY.seen(s.x,s.z))continue;const en=A.ENTRY.pick(s.team,at[0],at[1]);if(en){A.ENTRY.send(en,s.team,null,s);s.goal=[s.x,s.z];s.hold=3;break}const q=open(at[0],at[1],0,22);if(hyp(q[0]-me.pos.x,q[1]-me.pos.z)<(s.team===me.team?35:105)||A.ENTRY.seen(q[0],q[1]))continue;s.x=q[0];s.z=q[1];s.y=A.H(s.x,s.z);s.goal=s.wp=s.cov=s.ck=s.ft=null;s.trail=[];s.burst=0;s.shootT=A.rand(1,3);break}}
 for(const s of A.inf){if(!s.alive||!s.mesh||!s.mesh.isMesh||s.car)continue;const ep=me?me.pos:A.ps&&A.ps.on&&A.camPos,near=!A.crowd&&ep&&!s.ride&&hyp(s.x-ep.x,s.z-ep.z)<(s.legs?95:85);if(!near){legsOff(s);continue}if(!s.legs)legsOn(s);
  const v=dt>0?Math.min(6,hyp(s.x-s.lx,s.z-s.lz)/dt):0;s.lx=s.x;s.lz=s.z;s.lv=(s.lv||0)+(v-(s.lv||0))*Math.min(1,dt*10);s.lph+=s.lv*dt*2;const st=s.engT>0&&!s.cov?s.stance:0,a=Math.sin(s.lph)*0.75*Math.min(1,s.lv/3.5);
  if(st===1){s.mesh.scale.setScalar(1.1);s.mesh.position.y=s.y-0.44;s.legs[0].rotation.x=-1.35;s.legs[1].rotation.x=1.15}else if(st===2){s.legs[0].rotation.x=s.legs[1].rotation.x=0}else{s.legs[0].rotation.x=a;s.legs[1].rotation.x=-a}}}}
if(A.SKINS)A.SKINS.hook(); // skins.js: the guns are here now
})(window.AH);
