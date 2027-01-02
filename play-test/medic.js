// Downed men and rescues. A man who is shot may go down instead of dying: he lies there, calls for help and bleeds for a while. A friend, you or a computer
// soldier, grabs him by the webbing, drags him into cover and patches him up. He costs his side a ticket only if he really dies.
// Needs ragdoll.js. Small hooks in other files (patch-medics.py): units.js skips a man who is busy here, tickets.js waits while you are down.
(function(A){'use strict';
const T=window.THREE;if(!T||!A.dollStart)return;
// All tuning in one place (Claude's choice, times in seconds, distances in metres)
const M=A.MEDIC={on:true,life:200,chance:.38,time:26,mine:20,cap:3,far:120,arm:.25,gag:.6,patch:4,myPatch:3,reach:2.4,seek:45,drag:1.35,myDrag:1.7,again:15,hp:55,
 last:.17,lastFar:12, // final words: how often a computer soldier you patch doesn't make it, and how far off they can be read
 callNear:60,heal:2.6,callAgain:12,boost:30,boostT:2}; // calling a medic while you are up: how far he comes from, how long he works on you, wait before the next call, and for how long health then comes back after 2 s without a hit instead of 4.5
const HD=0,SL=1,SR=2,W=3,PL=4,PR=5,EL=6,ER=7,AL=8,AR=9,KL=10,KR=11,FL=12,FR=13,PK=14,K=1.1,hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a);
const LINES={"us":{"call":[["Medic. Over here. I've sprung a leak.","Little help? I can't feel my legs."],["Medic! Medic! Oh God, Medic!","I'm hit! Somebody! I'm hit!"]],"drag":[["I got you. You weigh more than my Buick.","Easy. It's only a couple of yards. First down."],["I got you! Move your legs! Push!","Pull! Come on, pull him! Pull!"]],"hold":[["Hold still. I've dressed worse hot dogs.","Look at me. Think about pie."],["Hold still, damn it! Hold still!","Stay with me! Eyes open! Eyes open!"]],"arm":[["That arm won't go back on.","Maybe it goes the other way round. No."],["It won't go back on! It won't go back on!","Why won't it stay on?! It was on a minute ago!"]],"up":[["There. Good as new. Don't do any push-ups."],["You're good! Get up! Go! Go!"]],"come":[["Keep your shirt on. I'm coming."],["Coming! Coming! Stay down!"]],"done":[["You'll play the violin again."],["That'll hold! Go!"]]},"vus":{"call":[["Medic. Hey. Over here, man."],["Medic! Medic! I'm hit bad!"]],"drag":[["I got you, man. Quit steering."],["Come on! Come on! I got you, move!"]],"hold":[["Hold still. Think about a cold beer."],["Hold still, man! Let me see it!"]],"arm":[["That arm won't go back on, man.","Try it the other way. Nope. That's a hand."],["It won't stay on! Oh man, it won't stay on!","Somebody tell me how this goes on!"]],"up":[["You're good. That's a ticket home, almost."],["You're okay! Up! Get up!"]],"come":[["Be right there. Don't go anywhere."],["Coming, man! Stay low!"]],"done":[["You're good. Walk it off."],["You're good! Move, move!"]]},"uk":{"call":[["I say, could I trouble someone for a medic?"],["Medic! For God's sake, medic!"]],"drag":[["Come along. You're heavier than Mum's pudding."],["Got you! Got you! Kick, man, kick!"]],"hold":[["Hold still. Then there's tea."],["Hold still! Hold still, damn you!"]],"arm":[["That arm won't go back on, I'm afraid.","Other way round, perhaps. Ah. No."],["It won't go on! It simply won't go on!","I've got it backwards! I've got it backwards!"]],"up":[["There we are. Up you get. Mind the arm."],["You'll do! On your feet! Run!"]],"come":[["Coming. Do try to keep it all in."],["Hold on! I'm coming!"]],"done":[["Right as rain. Which here means wet."],["That'll do! Off you go!"]]},"aus":{"call":[["Medic. No rush, mate. I'm just leaking."],["Medic! Get over here! I'm hit!"]],"drag":[["Come on, mate. You've had too many pies."],["Got you, mate! Hang on! Hang on!"]],"hold":[["Hold still. It's not even a shark."],["Hold still! Mate, hold bloody still!"]],"arm":[["That arm won't go back on, mate.","Try her upside down. Nah."],["It won't go back on! It won't bloody go on!","Which end's the top?! Which end's the top?!"]],"up":[["She'll be right. Up you get."],["You're right! Up! Go, go!"]],"come":[["Yeah, yeah, I'm coming, mate."],["Hang on, mate! Coming!"]],"done":[["No worries. It's only blood."],["You're right, mate! Go!"]]},"ger":{"call":[["Sanitäter. Hier drüben. Ich tropfe."],["Sanitäter! Sanitäter! Hilfe!"]],"drag":[["Ich hab dich. Zu viel Schnitzel, mein Freund."],["Ich hab dich! Los, schieb mit!"]],"hold":[["Halt still. Ich mache das ordentlich."],["Halt still! Verdammt, halt still!"]],"arm":[["Der Arm geht nicht mehr dran.","Andersrum vielleicht. Nein. Da fehlt die Anleitung."],["Er hält nicht! Der Arm hält nicht!","Wie rum gehört der?! Wie rum?!"]],"up":[["So. Fast wie neu. Aufstehen."],["Hoch mit dir! Lauf!"]],"come":[["Ich komme ja schon. Immer der Reihe nach."],["Ich komme! Unten bleiben!"]],"done":[["Fertig. Ordentlich gewickelt."],["Das hält! Weiter!"]]},"sov":{"call":[["Санитар. Сюда. Я немного протекаю."],["Санитар! Санитар! Помогите!"]],"drag":[["Держу тебя. Тяжёлый, как корова."],["Держу! Толкайся ногами! Давай!"]],"hold":[["Лежи тихо. Потом будет чай."],["Не дёргайся! Лежи! Лежи!"]],"arm":[["Нет, эта рука не прирастёт.","Может, другой стороной? Нет."],["Не держится! Рука не держится!","Какой стороной её?! Какой?!"]],"up":[["Готово. Вставай, пахать ещё можно."],["Живой! Вставай! Бегом!"]],"come":[["Иду, иду. Не остывай там."],["Бегу! Держись!"]],"done":[["Крепче трактора."],["Держится! Вперёд!"]]},"jpn":{"call":[["衛生兵。こっちです。少し漏れています。"],["衛生兵！衛生兵！助けて！"]],"drag":[["つかんだぞ。米俵より重いな。"],["つかんだ！足で押せ！押せ！"]],"hold":[["動くな。すぐ終わる。"],["動くな！頼むから動くな！"]],"arm":[["この腕はもう付かない。","逆かな。いや、違う。"],["付かない！腕が付かない！","どっち向きだ！どっちだ！"]],"up":[["よし。立て。味噌汁が待ってる。"],["立て！走れ！走れ！"]],"come":[["今行く。慌てるな。"],["今行く！頭を下げろ！"]],"done":[["これでよし。風呂は明日だ。"],["よし！行け！"]]},"nva":{"call":[["Cứu thương. Ở đây. Tôi bị rò rồi."],["Cứu thương! Cứu thương! Cứu tôi với!"]],"drag":[["Tôi giữ anh rồi. Nặng hơn con trâu."],["Giữ được rồi! Đạp chân đi! Đạp đi!"]],"hold":[["Nằm yên. Xong rồi uống trà."],["Nằm yên! Đừng giãy! Nằm yên!"]],"arm":[["Cái tay này không gắn lại được đâu.","Hay là quay ngược lại? Không phải."],["Không dính! Cái tay không dính!","Đầu nào vào trước?! Đầu nào?!"]],"up":[["Xong rồi. Dậy đi, đường còn dài."],["Sống rồi! Dậy! Chạy mau!"]],"come":[["Tới đây. Đừng chảy hết đấy."],["Tới ngay! Cúi xuống!"]],"done":[["Xong. Chắc hơn dép lốp."],["Được rồi! Đi đi!"]]}};//END
const DOWN=[],WORK=[],LOOSE=[];A.downed=DOWN;
const guest=()=>!!(A.NET&&A.NET.mode==='guest'); // in a friend's match: the host decides, this page only shows it (the part WITH FRIENDS below)
const live=()=>M.on&&!A.HEADLESS&&!A.range&&!A.ended&&!guest();
const others=()=>A.medOthers?A.medOthers():[],tell=(...e)=>{if(A.medTell)A.medTell(e)}; // set by net.js on the host: friends' soldiers, and a message to everyone
const seen=(x,z)=>{let b=cam(x,z);for(const p of others())b=Math.min(b,hyp(x-p.pos.x,z-p.pos.z));return b};
const cam=(x,z)=>A.camPos?hyp(x-A.camPos.x,z-A.camPos.z):1e9;
// ---------- voices: text for now, a clip as soon as one is recorded under the same words ----------
let sayT=0,last='';
function say(s,kind,force){if(!A.onChatter||!A.camPos||!force&&A.time<sayT&&sayT-A.time<9)return;const d=cam(s.x,s.z);if(d>55)return;const p=s.team==='GER'?(A.era==='vn'?'nva':A.axis==='JPN'?'jpn':'ger'):A.era==='vn'?(A.allies==='AUS'?'aus':'vus'):A.allies==='UK'?'uk':A.allies==='SOV'?'sov':'us',L=(LINES[p]||LINES.us)[kind];if(!L)return;
 const hot=A.underFire&&A.underFire({x:s.x,z:s.z})||enemies(s,60)>0;let l=L[hot?1:0].filter(x=>x!==last);l=A.clean?A.clean.list(l):l;if(!l.length)l=A.clean?A.clean.list(L[0]):L[0];if(!l.length)return;const t=A.fresh.choose(l,kind==='call'&&force?0:undefined);if(!t)return;last=t;sayT=A.time+rnd(3,4.5);
 const v=A.manVoices,had=v&&v.map[v.pack(s.team)]&&A.manHas(s,t);s.sayTxt=null;s.vMute=!had;s.sayT=3.2;const m=s.mesh,vis=m&&m.visible;A.onChatter(s,t,d);return vis}
const enemies=(o,r)=>{let n=0;for(const s of A.inf)if(s.alive&&s.team!==o.team&&hyp(s.x-o.x,s.z-o.z)<r)n++;return n};
// ---------- going down ----------
const whole=m=>m.visible&&m.head.visible&&m.legs[0].visible&&m.legs[1].visible&&(m.arms[0].visible||m.arms[1].visible);
const RISK={MG:1,rifle:1,HE:.8,shell:.5};
function goDown(s,by,how){if(!live()||!RISK[how]||s.hs||A.inHouse&&A.inHouse(s.x,s.y+.5,s.z)||s.ride||s.car||s.vm||s.climb||!s.mesh||seen(s.x,s.z)>M.far||s.savedT&&A.time-s.savedT<M.again||A.inSpawn&&s.foot||Math.random()>M.chance*RISK[how])return false;let n=0;for(const q of DOWN)if(q.team===s.team&&!q.me)n++;if(n>=M.cap)return false;
 const walk=s.mesh;s.alive=false;s.deadT=0;const d=A.dollFor(s,true);if(!d){s.alive=true;return false}s.walk=walk.hips?null:walk;d.keep=1;s.down={t:M.time*rnd(.85,1.15),age:0,tw:1,call:rnd(.8,2),h:null};DOWN.push(s);if(by&&by.isPlayer&&A.onInfKill)A.onInfKill(s,how);return true}
function off(s){const i=DOWN.indexOf(s);if(i>=0)DOWN.splice(i,1);if(s.doll)s.doll.X.look=null;const h=s.down&&s.down.h;s.down=null;if(s.doll){s.doll.pin=null;s.doll.keep=0}if(h){if(h.foot)h.medJ=null;else if(h.med)done(h)}}
// he really dies: the ticket, the portrait and the rest of the game hear of it now
function finish(s){if(!s.down)return;const me=s.me;off(s);if(me){lost(me);return}s.alive=true;s.fin=true;try{A.killInf(s,null,'fell')}finally{s.fin=false}s.alive=false;s.deadT=2.3;s.net=0}
{const k0=A.killInf;A.killInf=function(s,by,how){if(s&&s.alive&&!s.fin){if(s.med&&(how==='MG'||how==='rifle'||how==='HE')&&(s.hurt||0)+100<M.life){s.hurt=(s.hurt||0)+100;s.medHit=A.time;return} // the first hit does not stop him
  if(s.med){const J=s.med;if(J.heal){J.v.say('Your medic is hit','bad');J.v.medWait=A.time+3}done(s)}if(goDown(s,by,how))return}return k0.apply(this,arguments)}}
{const w0=A.wound;A.wound=function(q,kind,p,d){if(q&&q.alive&&q.med&&q.medHit===A.time){if(p&&A.fx)for(let i=0;i<3;i++)A.fx('blood',p.x,p.y,p.z,rnd(-1,1),rnd(.2,1.4),rnd(-1,1),.5,.07,0,7);return}const r=w0.apply(this,arguments),D=q&&q.down;if(!D||q.me)return r;const m=q.mesh;
  if(q.gone||!m||!m.hips||!whole(m)||D.age>.3||kind==='crush'||p&&kind!=='HE'&&p.y-q.y>1.42){finish(q);return r} // head, legs, blown apart, or hit again on the ground
  if(!D.lost&&A.sel.gore!==false&&m.arms[0].visible&&m.arms[1].visible&&Math.random()<M.arm&&A.goreLimbs){const g=m.tor.geometry,w=m.tor.userData.whole;A.goreLimbs(q,[Math.random()<.5?'armL':'armR'],d&&d.x!==undefined?{x:d.x,z:d.z}:{x:rnd(-1,1),z:rnd(-1,1)},3);m.tor.geometry=g;m.tor.userData.whole=w}D.lost=1;return r}}
{const b0=A.bodyBlast;A.bodyBlast=function(p,R){const r=b0&&b0.apply(this,arguments);for(const s of DOWN.slice())if(s.down.age>.3&&hyp(s.x-p.x,s.z-p.z)<R*.9)finish(s);return r}}
const lostArm=m=>!m.arms[0].visible?0:!m.arms[1].visible?1:-1;
// ---------- a man built from joints: where pelvis, hands and feet go, the rest follows ----------
const _a=[0,0,0];
function ik(X,a,b,c,l1,l2,px,py,pz){const A0=a*3,B=b*3,Q=c*3;let dx=X[Q]-X[A0],dy=X[Q+1]-X[A0+1],dz=X[Q+2]-X[A0+2],l=hyp(dx,dy,dz)||1e-3;const mx=(l1+l2)*.995;dx/=l;dy/=l;dz/=l;if(l>mx){l=mx;X[Q]=X[A0]+dx*l;X[Q+1]=X[A0+1]+dy*l;X[Q+2]=X[A0+2]+dz*l}
 const k=(l1*l1-l2*l2+l*l)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-k*k)),q=px*dx+py*dy+pz*dz;px-=q*dx;py-=q*dy;pz-=q*dz;const n=hyp(px,py,pz)||1;X[B]=X[A0]+dx*k+px/n*h;X[B+1]=X[A0+1]+dy*k+py/n*h;X[B+2]=X[A0+2]+dz*k+pz/n*h}
// o: x,z,yaw, y ground, h pelvis height, l1,l2,l3 lean of belly, chest, neck, feet [[right,up,fwd],..], knees (or null: worked out), hands [[x,y,z],..] in the world, side: tilt of the head
function man(o,X){const sy=Math.sin(o.yaw),cy=Math.cos(o.yaw),r=[cy,0,-sy],set=(i,R,U,F)=>{X[i*3]=o.x+r[0]*R+sy*F;X[i*3+1]=o.y+U;X[i*3+2]=o.z+r[2]*R+cy*F};const b=o.b||0;
 set(PL,-.132,o.h,b);set(PR,.132,o.h,b);let u=o.h+.22*Math.cos(o.l1),f=b+.22*Math.sin(o.l1);set(W,0,u,f);const pu=u+.2*Math.cos(o.l2),pf=f+.2*Math.sin(o.l2);set(PK,0,pu+.22*Math.sin(o.l2),pf-.22*Math.cos(o.l2));u+=.396*Math.cos(o.l2);f+=.396*Math.sin(o.l2);set(SL,-.363,u,f);set(SR,.363,u,f);
 const s=o.side||0;set(HD,Math.sin(s)*.34,u+.34*Math.cos(o.l3)*Math.cos(s),f+.34*Math.sin(o.l3));
 for(let i=0;i<2;i++){const q=o.feet[i];set(FL+i,q[0],q[1],q[2]);if(o.knees){const k=o.knees[i];set(KL+i,k[0],k[1],k[2])}else ik(X,PL+i,KL+i,FL+i,.451,.385,sy,.15,cy);
  const h=o.hands&&o.hands[i];if(h){X[(AL+i)*3]=h[0];X[(AL+i)*3+1]=h[1];X[(AL+i)*3+2]=h[2]}else set(AL+i,i?.4:-.4,u-.6,f+.12);const w=i?1:-1;ik(X,SL+i,EL+i,AL+i,.33,.33,r[0]*w*.8-sy*.3,-.6,r[2]*w*.8-cy*.3)}return X}
const stand=(s,x,z,yaw)=>({x,z,y:A.H(x,z),yaw,h:.9,l1:.05,l2:.05,l3:.05,feet:[[-.13,.07,.02],[.13,.07,.02]]});
const KNEEL={feet:[[-.15,.09,-.42],[.15,.09,-.42]],knees:[[-.17,.1,-.04],[.17,.1,-.04]]};
const pt=(d,i)=>[d.X[i*3],d.X[i*3+1],d.X[i*3+2]];
// ---------- where to take him ----------
function threat(v){let b=null,bd=130;for(const s of A.inf)if(s.alive&&s.team!==v.team){const d=hyp(s.x-v.x,s.z-v.z);if(d<bd){bd=d;b={x:s.x,y:s.y+1.5,z:s.z,d}}}for(const t of A.tanks)if(t.alive&&t.team!==v.team&&!t.foot){const d=hyp(t.pos.x-v.x,t.pos.z-v.z)*.8;if(d<bd){bd=d;b={x:t.pos.x,y:t.pos.y+2.2,z:t.pos.z,d}}}return b}
const covered=(t,x,z)=>{const y=A.H(x,z)+.6;return A.wallHit(t.x,t.y,t.z,x,y,z)>=0};
const okay=(x,z)=>!A.indoors(x,z,.7)&&!A.isWater(x,z)&&!A.tanks.some(t=>!t.foot&&hyp(t.pos.x-x,t.pos.z-z)<(t.r||3)+1);
function shelter(v){const t=threat(v);if(!t||covered(t,v.x,v.z))return null;let b=null,bd=99;const y=A.H(v.x,v.z)+.7;for(const r of[2.5,4,6,8,10,12])for(let k=0;k<12;k++){const a=k*.5236+r,x=v.x+Math.sin(a)*r,z=v.z+Math.cos(a)*r;if(r>=bd||!okay(x,z)||!covered(t,x,z)||A.wallHit(v.x,y,v.z,x,A.H(x,z)+.7,z)>=0)continue;b=[x,z];bd=r}
 if(b)return b;const L=hyp(v.x-t.x,v.z-t.z)||1;for(const w of[0,.6,-.6]){const a=Math.atan2(v.x-t.x,v.z-t.z)+w,x=v.x+Math.sin(a)*4.5,z=v.z+Math.cos(a)*4.5;if(okay(x,z)&&A.wallHit(v.x,y,v.z,x,A.H(x,z)+.7,z)<0)return [x,z]}return null}
// too hot to run out there?
function deadly(v){let n=0;for(const s of A.inf)if(s.alive&&s.team!==v.team){const d=hyp(s.x-v.x,s.z-v.z);if(d<22)return true;if(d<90&&A.wallHit(s.x,s.y+1.4,s.z,v.x,v.y+.9,v.z)<0)n++}for(const t of A.tanks)if(t.alive&&!t.foot&&t.team!==v.team&&hyp(t.pos.x-v.x,t.pos.z-v.z)<70)n+=2;return n>=4}
// ---------- a computer soldier helps ----------
const fit=(s,v)=>s.alive&&!s.pc&&s.team===v.team&&!s.ride&&!s.car&&!s.med&&!s.vm&&!s.maimed&&!s.amb&&s.mesh&&s.mesh.isMesh;
let lookT=0;
function dispatch(dt){if((lookT-=dt)>0)return;lookT=.5;for(const v of DOWN){const D=v.down;if(D.h||D.fin||D.age<1)continue;let b=null,bd=v.me?75:M.seek;for(const s of A.inf){if(!fit(s,v))continue;let d=hyp(s.x-v.x,s.z-v.z);if(v.me&&s.sq===v.me)d*=.5;if(A.tac&&A.tac.busy&&A.tac.busy(s))d+=25;if(d<bd){bd=d;b=s}}
  if(!b||!v.me&&Math.random()>.4||deadly(v)&&Math.random()>(v.me?.35:.04))continue;D.h=b;enlist(b,{v,st:'run',t:0,ph:0})}}
function enlist(b,J){b.med=J;b.engT=0;b.stance=0;b.cov=null;b.inCov=false;b.burst=0;b.wp=null;b.trail=[];WORK.push(b)}
function done(s){const J=s.med;if(!J)return;s.med=null;if(s.hurt)s.hurt=Math.max(0,s.hurt-(M.life-100));const i=WORK.indexOf(s);if(i>=0)WORK.splice(i,1);if(J.m)A.freeMesh(J.m);if(J.arm)drop(J,true);if(s.mesh)s.mesh.visible=true;if(J.pup)return;if(J.sent)tell(1,s,J.v,0);if(J.v.medCome===s)J.v.medCome=null;const D=J.v.down;if(D&&D.h===s){D.h=null;if(J.v.doll)J.v.doll.pin=null}s.goal=null;s.hold=0;s.engT=0;s.stance=0;s.shootT=rnd(.4,1.2);s.wp=null;s.trail=[];s.ck=null}
function body(s,J){J.m=A.poseMesh(s.team,'body',s);J.X=new Float64Array(45);J.Y=new Float64Array(45);A.scene.add(J.m);man(stand(s,s.x,s.z,s.yaw),J.X);s.mesh.visible=false}
function show(J,o,dt,k){man(o,J.Y);const q=1-Math.exp(-(k||11)*dt);for(let i=0;i<45;i++)J.X[i]+=(J.Y[i]-J.X[i])*q;A.dollSkin(J.m,J.X)}
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
// hold him by both shoulders at p, facing away from f
function hold(d,x,y,z,r0,r2,k){d.sleep=false;d.pin=[{i:SL,x:x+r0*.3,y,z:z+r2*.3,k},{i:SR,x:x-r0*.3,y,z:z-r2*.3,k}]}
// one step of the way to x,z
function runTo(s,x,z,dt,v){let to=s.wp||(A.nav?A.nav.toward(s,[x,z]):[x,z]),ex=to[0]-s.x,ez=to[1]-s.z,e=hyp(ex,ez)||1;if(s.wp&&e<.8){s.wp=null;return}const sp=(A.wading&&A.wading(s.x,s.z)?2.6:v)*dt,o=A.walk(s,s.x+ex/e*Math.min(sp,e),s.z+ez/e*Math.min(sp,e));s.wpT=(s.wpT||0)-dt;if(o&&s.wpT<=0){s.wpT=.5;s.wp=A.detour(s,[x,z],o)}
  s.y=A.H(s.x,s.z)+(s.lift||0);s.yaw=turn(s.yaw,Math.atan2(ex,ez),Math.min(1,dt*12));s.bob+=dt*11;s.mesh.position.set(s.x,s.y+Math.abs(Math.sin(s.bob))*.08,s.z);s.mesh.rotation.set(0,s.yaw,0);s.mesh.scale.setScalar(1.1)}
// ---------- you call him over while you are still up ----------
function callMedic(p){const no=x=>{p.say(x,'low');return false};if(!live()||!p.alive||p.rng||p.car||p.fly||p.climb||p.inTank||p.down)return false;if(p.medCome)return no('He is on his way');if(p.hp.hull>=99.5)return no('You are not hurt');if(A.time<(p.medWait||0))return no(`Your medic needs ${Math.ceil(p.medWait-A.time)} s`);
 let b=null,bd=M.callNear;for(const s of A.inf){if(!fit(s,p))continue;let d=hyp(s.x-p.pos.x,s.z-p.pos.z);if(s.sq===p)d*=.5;else if(s.sq)d+=15;if(A.tac&&A.tac.busy&&A.tac.busy(s))d+=25;if(d<bd){bd=d;b=s}}
 say({x:p.pos.x,y:p.pos.y,z:p.pos.z,team:p.team,mesh:null},'call',true);if(!b)return no('Nobody is close enough to help');p.medCome=b;enlist(b,{v:p,st:'come',t:0,ph:0,heal:1});return true}
// the man who comes: s, you: v. Bandaging looks the same standing and crouched, only lower
function tend(s,J,dt){const v=J.v,P=v.pos,pup=J.pup;if(!pup&&(!v.alive||v.car||v.fly||v.climb||v.inTank||v.medCome!==s)){done(s);return}J.t+=dt;s.net=0;const dx=P.x-s.x,dz=P.z-s.z,l=hyp(dx,dz);
 if(J.st==='come'){if(pup)return;if(J.t>20){v.say('Your medic cannot get to you','low');v.medWait=A.time+4;done(s);return}
  // he comes round to where you can see him
  if(l<1.25&&Math.abs(P.y-s.y)<1.6){J.st='tend';J.t=0;J.hp=v.hp.hull;say(s,'come',true);return}runTo(s,P.x,P.z,dt,5.6);return}
 if(!pup&&l>2.3){J.st='come';J.t=8;if(J.m){A.freeMesh(J.m);J.m=null}s.mesh.visible=true;s.engT=0;s.stance=0;return}
 if(!J.m)body(s,J);s.engT=.5;s.stance=v.crouched?1:0;s.y=A.H(s.x,s.z);
 if(!pup){ // beside you, not in front of your sights
  if(J.a===undefined){const a=Math.atan2(-dx,-dz)-v.yaw,b=Math.atan2(Math.sin(a),Math.cos(a));J.a=v.yaw+(b<0?-1:1)*Math.max(.95,Math.min(1.9,Math.abs(b)))}const tx=P.x+Math.sin(J.a)*.95-s.x,tz=P.z+Math.cos(J.a)*.95-s.z,e=hyp(tx,tz);if(e>.08){const q=Math.min(1,dt*2.4/e);A.walk(s,s.x+tx*q,s.z+tz*q)}}
 s.yaw=turn(s.yaw,Math.atan2(dx,dz),Math.min(1,dt*9));const q=Math.sin(J.t*7),c=v.crouched?.72:1.12,g=.14,ux=dx/(l||1),uz=dz/(l||1),h=(i,k)=>[P.x-ux*g+(i?.1:-.1)*uz,P.y+c+k,P.z-uz*g-(i?.1:-.1)*ux];
 show(J,{x:s.x,z:s.z,y:s.y,yaw:s.yaw,...(v.crouched?{h:.52,...KNEEL,l1:.2,l2:.5,l3:.55}:{h:.86,l1:.12,l2:.3,l3:.42,feet:[[-.17,.07,.12],[.17,.07,-.12]]}),hands:[h(0,q*.06),h(1,-q*.06)]},dt,10);
 if(pup)return;v.hp.hull=Math.max(v.hp.hull,Math.min(100,v.hp.hull+100/M.heal*dt));
 if(J.t>M.heal){v.hp.hull=100;v.medWait=A.time+M.callAgain;v.medFast=A.time+M.boost;v.say('Patched up. You recover faster for a while','good');say(s,'done',true);done(s)}}
function work(s,dt){const J=s.med;if(J.heal){tend(s,J,dt);return}const v=J.v,D=v.down,d=v.doll,pup=J.pup;if(!d||!pup&&(!D||D.h!==s)){if(!pup)done(s);return}J.t+=dt;s.net=0;if(!pup)s.y=A.H(s.x,s.z);else if(J.st==='run')return;else if(!J.m)body(s,J);
 if(J.st==='run'){const dx=v.x-s.x,dz=v.z-s.z,l=hyp(dx,dz);if(J.t>(v.me?16:13)){done(s);return}if(!J.said&&l<16){J.said=1}
  if(l<1.05){body(s,J);J.st='grab';J.t=0;J.to=shelter(v);say(s,J.to?'drag':'hold');return}
  runTo(s,v.x,v.z,dt,5);return}
 s.engT=.5;s.stance=1; // bullets find a man on his knees
 const mx=(d.X[SL*3]+d.X[SR*3])/2,mz=(d.X[SL*3+2]+d.X[SR*3+2])/2,my=(d.X[SL*3+1]+d.X[SR*3+1])/2;if(J.pl)s.yaw=Math.atan2(mx-s.x,mz-s.z);
 if(J.st==='grab'){const a=Math.atan2(mx-s.x,mz-s.z);s.yaw=turn(s.yaw,a,Math.min(1,dt*9));show(J,{x:s.x,z:s.z,y:s.y,yaw:s.yaw,h:.6,l1:.5,l2:1.15,l3:.7,feet:[[-.2,.07,.05],[.2,.07,-.25]],hands:[pt(d,SR),pt(d,SL)]},dt);if(!pup&&J.t>.55){J.st=J.to?'drag':'near';J.t=0;J.x0=s.x;J.z0=s.z}return}
 if(J.st==='drag'){if(!pup){const dx=J.to[0]-s.x,dz=J.to[1]-s.z,l=hyp(dx,dz);if(l<.4||J.t>11){J.st='near';J.t=0;d.pin=null;return}
  const px=s.x,pz=s.z,pull=.75+.45*Math.max(0,Math.sin(J.ph*2)),o=A.walk(s,s.x+dx/l*M.drag*pull*dt,s.z+dz/l*M.drag*pull*dt);if(o&&hyp(s.x-px,s.z-pz)<M.drag*dt*.2&&(J.stuck=(J.stuck||0)+dt)>.8){J.st='near';J.t=0;d.pin=null;return}
  s.y=A.H(s.x,s.z);s.yaw=turn(s.yaw,Math.atan2(-dx,-dz),Math.min(1,dt*5))}J.ph+=dt*(J.pl&&!(J.v2>.3)?0:4.2);const sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),st=Math.sin(J.ph);hold(d,s.x+sy*.72,A.H(s.x+sy*.72,s.z+cy*.72)+.46,s.z+cy*.72,cy,-sy,.16);
  show(J,{x:s.x,z:s.z,y:s.y,yaw:s.yaw,h:.62+Math.abs(st)*.03,b:-.12,l1:.45,l2:1.1,l3:.35,feet:[[-.17,.07+Math.max(0,Math.cos(J.ph))*.1,-.08+st*.24],[.17,.07+Math.max(0,-Math.cos(J.ph))*.1,-.08-st*.24]],hands:[pt(d,SR),pt(d,SL)]},dt,16);
  if(Math.random()<dt*9){const f=FL+(Math.random()*2|0);A.fx('dust',d.X[f*3],d.X[f*3+1],d.X[f*3+2],rnd(-.3,.3),.35,rnd(-.3,.3),.7,.18,.6)}if(!J.s2&&J.t>3){J.s2=1;say(s,'drag')}scrape(J,s,dt);return}
 // beside his chest, on the side of the missing arm if there is one
 if(J.st==='near'){d.pin=null;if(pup){show(J,{x:s.x,z:s.z,y:s.y,yaw:s.yaw,h:.68,l1:.3,l2:.6,l3:.6,feet:[[-.15,.08,Math.sin(J.t*11)*.12],[.15,.08,-Math.sin(J.t*11)*.12]]},dt);return}const L=lostArm(d.m);if(!J.k){const ax=d.X[SR*3]-d.X[SL*3],az=d.X[SR*3+2]-d.X[SL*3+2],q=hyp(ax,az)||1;let w=L===0?-1:L===1?1:((s.x-mx)*ax+(s.z-mz)*az<0?-1:1);if(q<.2)w=1;J.k=[mx+ax/q*w*.85,mz+az/q*w*.85];if(!okay(J.k[0],J.k[1]))J.k=[s.x,s.z];J.L=L;J.gag=L>=0&&A.sel.gore!==false&&A.sel.blood!==false&&!v.me&&(A.MEDIC.force||Math.random()<M.gag&&enemies(v,30)===0)}
  const dx=J.k[0]-s.x,dz=J.k[1]-s.z,l=hyp(dx,dz);if(l>.12&&J.t<1.6){const q=Math.min(l,2*dt);s.x+=dx/l*q;s.z+=dz/l*q}s.yaw=turn(s.yaw,Math.atan2(mx-s.x,mz-s.z),Math.min(1,dt*8));const st=Math.sin(J.t*11)*.12*(l>.12?1:0);show(J,{x:s.x,z:s.z,y:s.y,yaw:s.yaw,h:.68,l1:.3,l2:.6,l3:.6,feet:[[-.15,.08,st],[.15,.08,-st]]},dt);
  if(l<=.12&&J.t>.35||J.t>1.7){J.st=J.gag?'gag':'patch';J.t=0;J.g=0;if(!J.gag&&Math.random()<.7)say(s,'hold')}return}
 s.yaw=turn(s.yaw,Math.atan2(mx-s.x,mz-s.z),Math.min(1,dt*8));if(pup&&!(D&&D.fin))d.pin=null;
 if(J.st==='gag'&&pup&&J.L===undefined){J.L=lostArm(d.m);J.g=0}
 if(J.st==='gag'&&J.L>=0&&!(pup&&(J.g>7||A.sel.gore===false||A.sel.blood===false))){gag(s,J,d,dt);return}
 if(J.st==='patch'||J.st==='gag'||J.st==='last'){const a=Math.sin(J.t*7),q=J.t%1.9<1.2?1:0,w=pt(d,W),h=(i,k)=>[mx*.6+w[0]*.4+(i?.08:-.08)*Math.cos(s.yaw),my*.6+w[1]*.4+.17+k,mz*.6+w[2]*.4-(i?.08:-.08)*Math.sin(s.yaw)];
  show(J,{x:s.x,z:s.z,y:s.y,yaw:s.yaw,h:.5,...KNEEL,b:-.08,l1:.45,l2:.95+a*.04,l3:.9,hands:[h(0,q?a*.05:.12+a*.08),h(1,q?a*.05:.1-a*.08)]},dt);if(J.st!=='last'&&J.t>M.patch*.55&&!J.b){J.b=1;bandage(d.m)}
  if(!pup&&J.t>M.patch){J.st='rise';J.t=0;say(s,'up',true);if(v.me){back(v.me);done(s)}else rise(v,s)}return}
 if(J.st==='rise'){show(J,{x:s.x,z:s.z,y:s.y,yaw:s.yaw,h:.7,l1:.2,l2:.4,l3:.3,feet:[[-.15,.07,.15],[.15,.07,-.2]]},dt,7)}}
function scrape(J,s,dt){J.sc=(J.sc||0)-dt;if(J.sc<=0&&window.SFX&&SFX.clip){J.sc=1.15;try{SFX.clip('inf_slide',{x:s.x,y:s.y+.3,z:s.z},.22,30,.7)}catch(e){}}}
// white bandage round the chest, and over the stump
const BAND=new T.CylinderGeometry(.5,.5,1,12);function strip(par,x,y,z,a,b,c){const m=new T.Mesh(BAND,A.mat(0xd8d0ba,{}));m.userData.band=1;m.position.set(x,y,z);m.scale.set(a,b,c);par.add(m)}
function bandage(m){strip(m.hips,0,.36,0,.5,.1,.36);const L=lostArm(m);if(L>=0)strip(m.hips,L?.26:-.26,.5,.01,.17,.16,.19)}
{const m0=A.mendBody;A.mendBody=function(m){if(m.hips)for(const c of m.hips.children.slice())if(c.userData.band)m.hips.remove(c);return m0.apply(this,arguments)}}
// ---------- the arm that won't go back on ----------
const y0=new T.Vector3(0,-1,0),_d=new T.Vector3(),_q=new T.Quaternion();
function limbAt(J,x,y,z,dx,dy,dz,roll){const m=J.arm;if(!m)return;m.position.set(x,y,z);_d.set(dx,dy,dz).normalize();m.quaternion.setFromUnitVectors(y0,_d);if(roll)m.quaternion.multiply(_q.setFromAxisAngle(y0,roll))}
const along=(J,l)=>{if(!J.arm)return [0,.3,.3];_d.set(0,-l*K,0).applyQuaternion(J.arm.quaternion).add(J.arm.position);return [_d.x,_d.y,_d.z]};
function drop(J,now){const m=J.arm;J.arm=null;if(!m)return;const s=J.s;LOOSE.push({m,t:0,v:now||!s?[0,1,0]:[-Math.sin(s.yaw)*2.4+rnd(-.4,.4),4.2,-Math.cos(s.yaw)*2.4+rnd(-.4,.4)],s:now?2:11})}
function gag(s,J,d,dt){const t=J.g+=dt,i=J.L,S=pt(d,SL+i),O=pt(d,i?SL:SR),sy=Math.sin(s.yaw),cy=Math.cos(s.yaw);J.s=s;
 if(!J.arm&&t>.75&&t<6.5){const g=d.m.geo.arm;J.arm=new T.Mesh(g,d.m.head.material);J.arm.scale.setScalar(K);const c=new T.Mesh(BAND,A.mat(0x471410,{}));c.scale.set(.12,.05,.13);J.arm.add(c);A.scene.add(J.arm);if(A.goreTake)A.goreTake(g,s.x,s.z)}
 const ox=S[0]-O[0],oz=S[2]-O[2],ol=hyp(ox,oz)||1,ax=ox/ol*.55+cy*.55,az=oz/ol*.55-sy*.55,face=[s.x+sy*.42,s.y+1.0,s.z+cy*.42];let o={x:s.x,z:s.z,y:s.y,yaw:s.yaw,h:.5,...KNEEL,b:-.08,l1:.3,l2:.6,l3:.75},k=8;
 const push=u=>.05+.06*Math.max(0,Math.sin(u*9));
 if(t<.75){o.hands=[null,[s.x+cy*.55+sy*.1,s.y+.12,s.z-sy*.55+cy*.1]];o.l2=.9;o.side=.3} // picks it up beside him
 else if(t<2.3){const p=push(t);limbAt(J,S[0]+ax*p,S[1]+.1+p*.4,S[2]+az*p,ax,.35,az)} // on it goes
 else if(t<2.75){const u=(t-2.3)/.45;limbAt(J,S[0]+ax*.12,S[1]+.14-u*u*.12,S[2]+az*.12,ax,.35-u*1.1,az);o.hands=[[S[0]+ax*.35-cy*.2,S[1]+.45,S[2]+az*.35+sy*.2],[S[0]+ax*.35+cy*.2,S[1]+.45,S[2]+az*.35-sy*.2]]} // off it comes
 else if(t<4.1){const u=t-2.75;limbAt(J,face[0]-cy*.3,face[1]-.08+Math.sin(u*5)*.02,face[2]+sy*.3,cy,.12+Math.sin(u*3)*.25,-sy,u*2.2);o.l2=.25;o.l3=.35;o.side=Math.sin(u*2.6)*.42;if(!J.a1){J.a1=1;say(s,'arm',true)}} // looks at it
 else if(t<5.6){const p=push(t),L=.62*K;limbAt(J,S[0]+ax*(p+L),S[1]+.1+.35*L*.8+p*.4,S[2]+az*(p+L),-ax,-.3,-az)} // the other way round
 else if(t<6.5){const u=t-5.6;limbAt(J,s.x+cy*.62+sy*.3,s.y+1.02,s.z-sy*.62+cy*.3,cy*.3,.95,-sy*.3);o.hands=[[s.x-cy*.72+sy*.3,s.y+.98+Math.sin(u*7)*.03,s.z+sy*.72+cy*.3],along(J,.12)];o.l2=.1;o.l3=.05;o.side=.35;if(!J.a2){J.a2=1;say(s,'arm',true)}} // shrugs
 else{if(J.arm)drop(J);o.hands=[null,[s.x+cy*.35-sy*.15,s.y+1.5,s.z-sy*.35-cy*.15]];o.l2=.2;if(t>7.1&&!J.pup){J.st='patch';J.t=0;say(s,'hold')}}
 if(!o.hands&&J.arm){const back=t>4.1;o.hands=[along(J,back?.5:.14),along(J,back?.2:.44)];k=14}show(J,o,dt,k)}
function loose(dt){for(let i=LOOSE.length-1;i>=0;i--){const g=LOOSE[i],m=g.m;g.t+=dt;if(g.t>14||!m.parent){if(m.parent)m.parent.remove(m);LOOSE.splice(i,1);continue}if(g.r)continue;g.v[1]-=9.8*dt;m.position.x+=g.v[0]*dt;m.position.y+=g.v[1]*dt;m.position.z+=g.v[2]*dt;m.rotateX(g.s*dt);const h=A.H(m.position.x,m.position.z)+.09;if(m.position.y<h){m.position.y=h;g.v[1]*=-.25;g.v[0]*=.5;g.v[2]*=.5;g.s*=.3;if(Math.abs(g.v[1])<.6){g.r=1;_d.set(rnd(-1,1),0,rnd(-1,1)).normalize();m.quaternion.setFromUnitVectors(y0,_d)}}}}
// ---------- back on his feet ----------
const UP=[];
function rise(v,by){const D=v.down;if(!guest())tell(2,v);D.up=0;D.safe=1;v.doll.pin=null;v.doll.keep=1;v.doll.hold=1;D.X0=new Float64Array(v.doll.X);D.yaw=Math.atan2(v.doll.X[0]-v.doll.X[W*3],v.doll.X[2]-v.doll.X[W*3+2]);D.by=by;UP.push(v)}
const R0=new Float64Array(45),R1=new Float64Array(45);
function rising(v,dt){const D=v.down,d=v.doll;if(!D||!d||d.gone)return true;D.up+=dt;const t=D.up/1.25,x=D.X0[W*3],z=D.X0[W*3+2],y=A.H(x,z),e=k=>k<=0?0:k>=1?1:k*k*(3-2*k);
 man({x,z,y,yaw:D.yaw,h:.5,...KNEEL,l1:.5,l2:1,l3:.6,hands:[[x+Math.sin(D.yaw-.4)*.6,y+.06,z+Math.cos(D.yaw-.4)*.6],[x+Math.sin(D.yaw+.4)*.6,y+.06,z+Math.cos(D.yaw+.4)*.6]]},R0);man(stand(v,x,z,D.yaw),R1);const a=e(t/.5),b=e((t-.45)/.55);
 for(let i=0;i<45;i++){const q=D.X0[i]+(R0[i]-D.X0[i])*a;d.X[i]=q+(R1[i]-q)*b}for(let i=0;i<15;i++){const h=A.H(d.X[i*3],d.X[i*3+2])+.06;if(d.X[i*3+1]<h)d.X[i*3+1]=h}A.dollSkin(d.m,d.X);v.x=x;v.z=z;v.y=y;
 if(t<1)return false;
 // he fights on; without an arm he keeps the jointed body, bandage and all
 const m=d.m,L=lostArm(m),by=D.by,wk=v.walk;v.yaw=D.yaw;off(v);A.dollStop(d);v.doll=null;v.dollNo=0;if(by&&by.med)done(by);v.lie=null;v.hurt=0;v.deadT=0;v.net=0;v.savedT=A.time;v.keep=0;
 if(L>=0||!wk&&!guest()){A.dollUnrig(m);v.maimed=1;m.position.set(x,y,z);m.rotation.set(0,v.yaw,0);v.mesh=m}else{A.freeMesh(m);v.mesh=wk||A.infMesh(v.team,A.SKINS&&A.SKINS.of(v));const w1=v.mesh;w1.visible=true;w1.position.set(x,y,z);w1.rotation.set(0,v.yaw,0);w1.scale.setScalar(K);A.scene.add(w1)}
 v.walk=null;v.alive=true;v.goal=null;v.wp=null;v.trail=[];v.ck=null;v.cov=null;v.inCov=false;v.engT=0;v.stance=0;v.hold=.4;v.burst=0;v.shootT=1.5;v.ft=null;M.stats.saved++;if(!guest()&&v.sq&&A.squadOf&&A.squadOf(v.sq).some(o=>o!==v&&o.slot===v.slot))v.sq=null;return true}
M.stats={down:0,saved:0,died:0};
// a one-armed man walks with the jointed body
function limp(s,dt){const m=s.mesh;if(!m||!m.hips||m.rag)return;const v=dt>0?Math.min(6,hyp(s.x-(s.lx??s.x),s.z-(s.lz??s.z))/dt):0;s.lx=s.x;s.lz=s.z;s.lph=(s.lph||0)+v*dt*2;const a=Math.sin(s.lph)*.75*Math.min(1,v/3.5);if(s.engT>0&&!s.cov&&s.stance===1){A.setPose(m,.82,.05,-1.4,-1.4,-1.35,1.15);return}A.setPose(m,.82,.08,s.engT>0?-1.4:-.7-a*.4,s.engT>0?-1.4:-.7+a*.4,a,-a)}
// ---------- every frame ----------
let match=null;
{const u0=A.updateInf;A.updateInf=function(dt){if(match!==A.M){match=A.M;for(const s of WORK.slice())done(s);DOWN.length=WORK.length=UP.length=0;for(const g of LOOSE)if(g.m.parent)g.m.parent.remove(g.m);LOOSE.length=0}
  u0.apply(this,arguments);if(A.HEADLESS)return;
  for(const s of DOWN.slice()){const D=s.down;if(!D||!s.me&&A.inf.indexOf(s)<0){off(s);continue}D.age+=dt;s.deadT=Math.min(D.age,6);s.net=0;if(D.up!==undefined)continue;if(D.fin){if(!s.doll||fading(s,D,dt))finish(s);continue}if(!D.h&&(D.t-=dt)<=0){finish(s);continue}
   if(!s.doll){finish(s);continue}lying(s,D,dt)}
  dispatch(dt);for(const s of WORK.slice()){if(!s.alive){done(s);continue}work(s,dt)}for(let i=UP.length-1;i>=0;i--)if(rising(UP[i],dt))UP.splice(i,1);
  for(const s of A.inf)if(s.maimed&&s.alive&&!s.med)limp(s,dt);loose(dt);if(A.medMe)A.medMe(dt);
  // tell friends who does what now
  for(const s of WORK){const J=s.med;if(J&&J.sent!==J.st&&J.st!=='rise'){J.sent=J.st;tell(1,s,J.v,J.st)}}}}
// ---------- he doesn't make it: he turns his head to you, says his final words and dies. Runs on every page; only the host (or you alone) ends it ----------
const sideOf=t=>t==='GER'?(A.era==='vn'?'nva':A.axis==='JPN'?'jpn':'ger'):A.era==='vn'?(A.allies==='AUS'?'aus':'vus'):A.allies==='UK'?'uk':A.allies==='SOV'?'sov':'us';
const words=n=>{for(const k in A.LASTWORDS)for(const l of A.LASTWORDS[k])if(l[0]===n)return l;return null};
function pickWords(s){const W1=A.LASTWORDS||{},k=sideOf(s.team),L=(W1[k]||[]).concat(k==='vus'?W1.us||[]:[]);let t=L.map(l=>l[1]);if(A.clean)t=A.clean.list(t);t=t.length?A.fresh.choose(t):null;const l=t&&L.find(l=>l[1]===t);return l?l[0]:0} // none left this round: he dies without a word
// n: number of the line, 0 = none. Each piece gets the time it takes to say it quietly, then a breath
function lastBreath(s,n){const D=s.down;if(!D||D.fin||D.up!==undefined||s.me||!s.doll)return false;const l=words(n),F1=D.fin={t:0,n,l,at:[],end:0,cjk:!!l&&/[\u3040-\u30ff\u4e00-\u9fff]/.test(l[1])};let t=2.1;if(l)for(const p of l[2]){F1.at.push(t);t+=(F1.cjk?.5+p.length*.17:.45+p.split(' ').length*.33)+.35}else t=3.6;F1.end=t;D.reach=null;s.doll.keep=1;tell(3,s,n);return true}
function fading(s,D,dt){const F1=D.fin,d=s.doll,X=d.X,h=D.h;F1.t+=dt;d.sleep=false;
 // his mouth moves while a piece is said (the carved men's jaw follows s.sayT)
 {let on=0;if(F1.t<F1.end)for(let i=0;i<F1.at.length;i++)if(F1.t>=F1.at[i]&&F1.t<(F1.at[i+1]||F1.end)-.35)on=1;s.sayT=on?.2:0;s.sayTxt=null}
 // left alone: he stops at the next cut, never inside a piece
 if(!h&&!guest()&&!F1.cut){F1.cut=1;const n=F1.at.find(t=>t>F1.t);if(n!==undefined)F1.end=n}
 if(h){const P=h.pos;F1.eye=P?[P.x,P.y+(h.eye||1.1),P.z]:[h.x,h.y+1.15,h.z]}
 const ease=k=>k<=0?0:k>=1?1:k*k*(3-2*k),after=F1.t-F1.end,mx=(X[SL*3]+X[SR*3])/2,mz=(X[SL*3+2]+X[SR*3+2])/2;
 X.look=F1.eye||null;X.lookK=after>0?1-ease(after/.7):ease(F1.t/.9);
 if(after>0){d.pin=null;return after>1.3}
 // you turn him on his back, across in front of you, and hold his shoulders a little off the ground
 if(!F1.c){const rx=X[SR*3]-X[SL*3],ry=X[SR*3+1]-X[SL*3+1],rz=X[SR*3+2]-X[SL*3+2];let ax=mx-(X[PL*3]+X[PR*3])/2,az=mz-(X[PL*3+2]+X[PR*3+2])/2;const l=hyp(ax,az)||1;ax/=l;az/=l;F1.a=Math.atan2(ry,rx*-az+rz*ax);F1.y=Math.atan2(ax,az);F1.y1=F1.y;F1.c=F1.c1=[mx,mz];F1.i=AL+(lostArm(d.m)===0?1:0);
  const P=h&&(h.pos||h);if(P){const wx=X[W*3]-P.x,wz=X[W*3+2]-P.z,a=hyp(wx,wz)<.25?F1.y+Math.PI:Math.atan2(wx,wz),c=[P.x+Math.sin(a)*.9,P.z+Math.cos(a)*.9];if(okay(c[0],c[1])){F1.c1=c;const t=q=>Math.atan2(Math.sin(a+q-F1.y),Math.cos(a+q-F1.y)),u=t(1.35),v=t(-1.35);F1.y1=F1.y+(Math.abs(u)<Math.abs(v)?u:v)}}}
 const q=ease(F1.t/2.2),br=ease((F1.t-1.8)/.6)*(after>0?0:1)*Math.sin(F1.t*3.6-.12*F1.t*F1.t*.5)*.03,ya=F1.y+(F1.y1-F1.y)*q,ax=Math.sin(ya),az=Math.cos(ya),cx=F1.c[0]+(F1.c1[0]-F1.c[0])*q,cz=F1.c[1]+(F1.c1[1]-F1.c[1])*q,c=Math.cos(F1.a*(1-q))*.33,u=Math.sin(F1.a*(1-q))*.33,y=A.H(cx,cz)+.30+Math.abs(u)*.35+br,k=.05+.05*ease(F1.t),wx=cx-ax*.42,wz=cz-az*.42;
 d.pin=[{i:SL,x:cx+az*c,y:y-u,z:cz-ax*c,k},{i:SR,x:cx-az*c,y:y+u,z:cz+ax*c,k},{i:W,x:wx,y:A.H(wx,wz)+.2,z:wz,k:.05},{i:HD,x:cx+ax*.27,y:y-.02,z:cz+az*.27,k:.06*ease((F1.t-.15)/.8)}];F1.hd=[F1.c1[0]+Math.sin(F1.y1)*.27,A.H(F1.c1[0],F1.c1[1])+.3,F1.c1[1]+Math.cos(F1.y1)*.27];
 // one hand comes up to you and sinks again before the end
 const e=F1.eye,g=ease((F1.t-1.8)/.9)*(1-ease((F1.t-F1.end+1.1)/.9));if(e&&g>.05){const S=(F1.i===AL?SL:SR)*3,x=e[0]-X[S],z=e[2]-X[S+2],l=hyp(x,z)||1,w=Math.min(l,.42);d.pin.push({i:F1.i,x:X[S]+x/l*w*.6-ax*.3,y:X[S+1]+.24,z:X[S+2]+z/l*w*.6-az*.3,k:.03*g})}
 return false}
// the words at the bottom of the picture, piece by piece, the English under a foreign line
function lastText(p,c,W0,H0){if(A.sel.blood===false)return;for(const v of DOWN){const F1=v.down.fin;if(!F1||!F1.l||hyp(v.x-p.pos.x,v.z-p.pos.z)>M.lastFar)continue;const n=F1.at.filter(t=>F1.t>=t&&!(t>=F1.end)).length;if(!n)continue;const l=F1.l,a=Math.max(0,Math.min(1,1-(F1.t-F1.end-.5)/.7));if(!a)return;
  if(A.clean&&!A.clean.ok(l[1]))return;const fs=Math.round(A.clamp(H0*.042,18,44)),f2=Math.round(fs*.8),wrap=(t,max,sep)=>{const L=[];let cur='';for(const w of sep?t.split(' '):[...t]){const nx=cur?cur+(sep?' ':'')+w:w;if(cur&&c.measureText(nx).width>max){L.push(cur);cur=w}else cur=nx}if(cur)L.push(cur);return L},font=n=>`400 ${n}px VT323,"Courier New",monospace`;
  // the crew's lettering, no box, a soft shadow; between the faces and the ammunition, never as low as your own portrait
  c.save();c.globalAlpha=a;c.textAlign='center';c.textBaseline='middle';const max=Math.max(W0*.36,Math.min(W0*.8,300));c.font=font(fs);const A1=wrap(l[2].slice(0,n).join(F1.cjk?'':' '),max,!F1.cjk),full=wrap(l[1],max,!F1.cjk).length;c.font=font(f2);const B1=l[3]?wrap(l[3],max,true):[];
  let y=Math.min(H0*.64,H0*(W0<1000?.69:.735)-full*fs*1.1-B1.length*f2*1.05)+fs*.5;c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=6*(window.devicePixelRatio||1);const put=t=>{c.fillText(t,W0/2,y);c.fillText(t,W0/2,y)};c.font=font(fs);c.fillStyle='#efe6cf';for(const t of A1){put(t);y+=fs*1.1}y+=(full-A1.length)*fs*1.1;c.font=font(f2);c.fillStyle='#cdbf9c';for(const t of B1){put(t);y+=f2*1.05}c.restore();return}}
// he twitches, reaches out and calls
function lying(s,D,dt){const d=s.doll;if(!D.h&&cam(s.x,s.z)<60){if((D.tw-=dt)<=0){D.tw=rnd(.7,1.9);d.pin=null;const i=[AL,AR,KL,KR,HD][Math.random()*5|0];if(i<=AR&&Math.random()<.6)D.reach={i,t:rnd(.7,1.4)};else A.dollKick(d,rnd(-.6,.6),i===HD?1.1:2,rnd(-.6,.6),{x:d.X[i*3],y:d.X[i*3+1],z:d.X[i*3+2]},.4)}
     const q=D.reach;if(q){q.t-=dt;const S=(q.i===AL?SL:SR)*3;d.sleep=false;d.pin=q.t>0?[{i:q.i,x:d.X[S]+Math.sin(A.time*3)*.1,y:d.X[S+1]+.55,z:d.X[S+2],k:.012}]:null;if(q.t<=0)D.reach=null}
     if((D.call-=dt)<=0){D.call=rnd(4.5,8);say(s,'call')}}}
// ---------- you ----------
let ready=false;function lost(){}function back(){}
function install(){if(ready||!A.Soldier||!A.CLIMB)return;ready=true;const S=A.Soldier.prototype,o={};for(const k of['use','reload','trigger','jump','move','tick','render','cam','look','die','hint','draw','dispose','swap'])o[k]=S[k];const touch=()=>A.CTRL.touch;
 // a computer soldier on his way, or still pulling, makes room for you; only bandaging is left alone. pl: a real player
 const ai=v=>{const h=v.down.h;return h&&h.med&&!h.med.pl?h:null},taken=v=>!!v.down.h&&!(ai(v)&&/^(run|grab|drag|near)$/.test(ai(v).med.st));
 const nearest=p=>{let b=null,bd=M.reach;for(const v of DOWN){if(v.me===p||v.team!==p.team||v.down.up!==undefined||v.down.fin||taken(v))continue;const d=hyp(v.x-p.pos.x,v.z-p.pos.z)-(v.me?.6:0);if(d<bd){bd=d;b=v}}return b};
 const free=p=>p.alive&&!p.rng&&!p.car&&!p.fly&&!p.climb&&!p.inTank&&!p.plant;
 const let_=p=>{const J=p.medJ;p.medJ=null;if(J){J.cut=1;if(J.sent)tell(1,p,J.v,0);if(J.v.down){J.v.down.h=null;if(J.v.doll)J.v.doll.pin=null}}if(p.medArms){A.freeMesh(p.medArms);p.medArms=null}};
 function act(p){if(p.down){give(p);return true}const J=p.medJ;if(J){if(J.st==='last')return true;if(J.st==='drag'){J.st='patch';J.t=0;J.v.doll.pin=null;if(window.SFX)SFX.ui(1)}else{J.st='drag'}return true}if(!free(p))return false;const v=nearest(p);if(!v)return false;if(v.down.h&&!guest())done(v.down.h);p.medJ={v,st:'drag',t:0,p0:p.pitch};v.down.h=p;p.reloadT=0;if(p.gRl>0)p.gRl=0;p.crouched=true;p.slideT=0;if(window.SFX)SFX.ui(0);say({x:p.pos.x,y:p.pos.y,z:p.pos.z,team:p.team,mesh:v.mesh},'drag');return true}
 S.medUse=function(){return act(this)};
 S.use=function(){if(!act(this))return o.use.apply(this,arguments)};
 S.reload=function(){if(touch()&&(this.medJ||this.down||nearest(this))&&act(this))return;if(this.medJ)return;return o.reload.apply(this,arguments)};
 S.medLab=function(){return this.down?'RESPAWN':this.medJ?(this.medJ.st==='last'?'':this.medJ.st==='drag'?'PATCH UP':'STOP'):free(this)&&nearest(this)?'GRAB HIM':''};
 S.trigger=function(){if(this.medJ){if(this.medJ.st==='drag')let_(this);return}return o.trigger.apply(this,arguments)}; // firing lets go of him
 {const y0=S.say;S.say=function(t,c){if(this===A.player&&this.medJ&&this.medJ.st==='last'&&c!=='bad'){this.hush=[t,c];return}return y0.apply(this,arguments)}}
 S.swap=function(){if(this.medJ)return;return o.swap.apply(this,arguments)};
 S.jump=function(){if(this.down){give(this);return}if(this.medJ){let_(this);return}return o.jump.apply(this,arguments)};
 S.move=function(dt){if(this.medJ){const l=hyp(this.vel.x,this.vel.z),m=M.myDrag;if(l>m){this.vel.x*=m/l;this.vel.z*=m/l}}return o.move.apply(this,arguments)};
 S.callMedic=function(){if(this.roof)return false;if(guest()){if(this.alive&&!this.car&&!this.climb&&A.medAsk)A.medAsk('call');return}callMedic(this)};
 S.tick=function(dt){const J=this.medJ;if(this.medFast>A.time&&this.alive&&this.hp.hull<100&&!guest()){const q=A.time-this.hitT;if(q>M.boostT&&q<=A.FOOT.regenAfter)this.hp.hull=Math.min(100,this.hp.hull+A.FOOT.regen*dt)}if(J){this.inp.sprint=false;this.inp.fire=false;this.inp.ads=false;this.crouched=true;if(!this.alive||!J.v.down)let_(this)}return o.tick.apply(this,arguments)};
 S.render=function(rn){if(this.medJ)return;return o.render.apply(this,arguments)};
 A.medMe=function(dt){for(const p of others())if(p.foot&&p!==A.player)hold1(p,dt,false);if(A.player&&A.player.foot)hold1(A.player,dt,true)};
 const hold1=(p,dt,own)=>{const J=p.medJ;if(J&&J.v.down&&J.v.doll){const v=J.v,d=v.doll;J.t+=dt;if(J.sent!==J.st&&!guest()){J.sent=J.st;tell(1,p,v,J.st)}if(own&&J.t<.5&&J.st==='drag'&&p.pitch>-.62)p.pitch+=(-.66-p.pitch)*Math.min(1,dt*7); // look down at him once, then the view is yours
   
   const mx=(d.X[SL*3]+d.X[SR*3])/2,mz=(d.X[SL*3+2]+d.X[SR*3+2])/2;let dx=mx-p.pos.x,dz=mz-p.pos.z,l=hyp(dx,dz)||1;if(l>3.2&&!guest()){let_(p)}
   else if(J.st==='drag'){const k=Math.min(l,.72)/l,x=p.pos.x+dx*k,z=p.pos.z+dz*k;hold(d,x,A.H(x,z)+.46,z,dz/l,-dx/l,Math.min(.16,J.t*.3));if(p.speed>.4){scrape(J,{x,y:p.pos.y,z},dt)}}
   else if(J.st==='last'){if(own&&J.t<2.6&&v.down.fin&&v.down.fin.hd){const E=v.down.fin.hd,q=Math.min(1,J.t/1.6),X=[0,1,2].map(i=>d.X[i]+(E[i]-d.X[i])*q*q*(3-2*q)),x=X[0]-p.pos.x,z=X[2]-p.pos.z,k=Math.min(1,dt*2.5);let a=Math.atan2(x,z)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));p.yaw+=a*k;p.pitch+=(Math.min(-.6,Math.atan2(X[1]-p.pos.y-(p.eye||1.1),hyp(x,z)||1))-p.pitch)*k}} // your eyes go to his face once, then the view is yours
   else if(guest()){if(own&&J.t<.5&&p.pitch>-.85)p.pitch+=(-.9-p.pitch)*Math.min(1,dt*7)}
   else if(p.speed>.7&&J.t>.3){J.st='drag'}
   else if(!v.me&&v.down.fate===undefined&&J.t>(J.turn=J.turn||rnd(.8,2))){v.down.fate=A.sel.blood!==false&&Math.random()<M.last?1:0;if(v.down.fate&&lastBreath(v,pickWords(v))){J.st='last';J.t=0}}
   else if(own&&J.t<.5&&p.pitch>-.85)p.pitch+=(-.9-p.pitch)*Math.min(1,dt*7);
   else if(J.t<=M.myPatch){}
   else if(J.t>M.myPatch){bandage(d.m);p.medJ=null;v.down.h=null;tell(1,p,v,0);if(v.me)back(v.me);else rise(v,null);p.say('He is back in the fight','good');say(v,'up');if(window.SFX)SFX.ui(1)}
   if(own&&p.medJ)hands(p,d,J)}
  if(!p.medJ&&p.medArms){A.freeMesh(p.medArms);p.medArms=null}
  const b=p.body;if(b&&b.doll){b.deadT+=dt;b.team=p.team;A.dollTick(b.doll,dt)}if(own){const h=p.down&&p.down.h;if(h&&h.med&&h.med.st!=='run'&&b&&b.doll){const X=b.doll.X,x=h.x-X[0],z=h.z-X[2],y=h.y+1.05-X[1],l=hyp(x,z)||1,k=Math.min(1,dt*2.2);let a=Math.atan2(x,z)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));p.yaw+=a*k;p.pitch+=(Math.min(1,Math.atan2(y,l))-p.pitch)*k}} // you look up at the man who came for you
  if(own&&p.down&&A.footOverlay)A.footOverlay(.62+.2*Math.sin(A.time*3))};
 // your own arms, reaching for him
 const X=new Float64Array(45);function hands(p,d,J){if(!p.medArms){const m=p.medArms=A.poseMesh(p.team,'body',p);A.scene.add(m);A.dollRig(m);m.frustumCulled=false}const m=p.medArms,e=p.eyePos(),sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),r=[cy,-sy],S0=pt(d,SL),S1=pt(d,SR),w=pt(d,W);
  const side=(S0[0]-e.x)*-cy+(S0[2]-e.z)*sy>(S1[0]-e.x)*-cy+(S1[2]-e.z)*sy;let a=side?S0:S1,b=side?S1:S0; // a: the one further to your left
  if(J.st==='patch'||J.st==='last'){const q=J.st==='last'?0:Math.sin(J.t*8),n=J.st==='last'?.06:1/3,c=[(S0[0]+S1[0])*n+w[0]*(1-2*n),(S0[1]+S1[1])*n+w[1]*(1-2*n)+.16,(S0[2]+S1[2])*n+w[2]*(1-2*n)];if(J.st==='last'){c[0]+=(e.x-c[0])*.28;c[2]+=(e.z-c[2])*.28}a=[c[0]-cy*.09,c[1]+q*.05,c[2]+sy*.09];b=[c[0]+cy*.09,c[1]-q*.05,c[2]-sy*.09];const hd=J.v.down&&J.v.down.fin&&J.v.down.fin.hd;if(J.st==='last'&&hd){const k=Math.min(1,J.t/1.2),g=(hd[0]-e.x)*cy-(hd[2]-e.z)*sy<0?-1:1,L=[e.x+g*cy*.28+sy*.12,e.y-.8,e.z-g*sy*.28+cy*.12],dn=h=>h.map((v,i)=>v+(L[i]-v)*k*k*(3-2*k));if(g<0)a=dn(a);else b=dn(b)}}
  const o={x:e.x-sy*.02,z:e.z-cy*.02,y:e.y-1.35,yaw:p.yaw,h:.5,l1:.05,l2:.25,l3:0,b:-.05,feet:[[-.1,0,0],[.1,0,0]],hands:[b,a]};man({...o,hands:[a,b]},X);
  // view-side shoulders: just under and beside the eye
  for(const[i,s,h]of[[SL,-1,a],[SR,1,b]]){const k=i*3;X[k]=e.x+cy*s*.3+sy*.1;X[k+1]=e.y-(J.st==='last'?.62:.42);X[k+2]=e.z-sy*s*.3+cy*.1;const q=(AL+i-SL)*3;X[q]=h[0];X[q+1]=h[1];X[q+2]=h[2];ik(X,i,EL+i-SL,AL+i-SL,.36,.36,cy*s*.7,-.6,-sy*s*.7)}
  A.dollSkin(m,X);for(const c of[m.tor,m.head,m.rag.pel,m.legs[0],m.legs[1],m.rag.gun])if(c)c.visible=false}
 // ---- you go down
 A.medLay=p=>lay(p,true);A.medFall=(p,b,t)=>fall(p,b,t);
 function lay(p,force){if(p.body||p.fly||p.car||p.inTank||p.climb)return null;const b={team:p.team,yaw:p.yaw,x:p.pos.x,y:p.pos.y,z:p.pos.z,mesh:null,me:p,alive:false,deadT:0,hold:1,stance:p.crouched?1:0,engT:p.crouched?1:0,lie:{dir:1,p:[0,0,0,0,0],y:0,vy:0,vx:0,vz:0}};if(!A.dollPose(b)||!A.dollStart(b,p.vel.x,p.vel.z,true)){if(b.mesh)A.freeMesh(b.mesh);return null}if(p===A.player)b.mesh.head.visible=false;b.doll.keep=1;p.body=b;return b}
 const clear_=p=>{const b=p.body;if(!b)return;p.body=null;off(b);if(b.doll)A.dollStop(b.doll);if(b.mesh){b.mesh.head.visible=true;A.freeMesh(b.mesh)}};
 A.medClear=p=>{if(p&&p.body){p.down=null;clear_(p)}};
 S.die=function(what,by){if(!this.alive||this.rng||!this.noDown&&A.inSpawn(this))return o.die.apply(this,arguments);let_(this);if(this.medCome)done(this.medCome);
  if(live()&&!this.noDown&&!this.fly&&!this.car&&!this.inTank&&!this.climb&&this.hp.hull>-110&&!/your own|tracks|crash/.test(what)&&!(this.savedT&&A.time-this.savedT<8)){const p=this;if(A.inf.some(s=>fit(s,p)&&hyp(s.x-p.pos.x,s.z-p.pos.z)<70)||[A.player,...others()].some(q=>q&&q!==p&&q.alive&&q.team===p.team&&hyp(q.pos.x-p.pos.x,q.pos.z-p.pos.z)<70)){const v0=[p.vel.x,p.vel.z],b=lay(p,true);if(b){fall(p,b,M.mine);p.downWhy=[what,by];p.say('YOU ARE DOWN','bad');tell(0,p,M.mine);return}}}
  const r=o.die.apply(this,arguments);if(!this.alive)lay(this,true);return r};
 const fall=(p,b,t)=>{p.alive=false;p.deadT=0;p.hp.hull=0;p.queued=p.plant=0;b.down=p.down={t,age:0,tw:9,call:1.5,h:null};DOWN.push(b);if(window.SFX&&SFX.thud)SFX.thud(p.pos)};
 lost=function(p){p.down=null;p.alive=true;const w=p.downWhy||['the enemy'];p.noDown=1;try{p.die(w[0],w[1])}finally{p.noDown=0}}; // through p.die, so that friends hear of it
 const give=p=>{p.skipDead=true;if(guest()){if(A.medAsk)A.medAsk('skip');return}if(p.body)finish(p.body)};
 back=function(p){const b=p.body;if(!b)return;const X=b.doll.X,w={x:X[W*3],z:X[W*3+2],lift:0};A.walk(w,w.x,w.z);clear_(p);p.down=null;p.alive=true;p.deadT=0;p.pos.set(w.x,A.H(w.x,w.z),w.z);p.vel.set(0,0,0);p.hp.hull=M.hp;p.hitT=A.time;p.savedT=A.time;p.bornT=A.time-1.5;p.eye=.45;p.crouched=true;p.ground=true;p.roll=.5;M.stats.saved++;tell(2,p,p.pos.x,p.pos.z);p.say('Patched up. Get moving','good')};
 S.dispose=function(){let_(this);clear_(this);return o.dispose.apply(this,arguments)};
 S.look=function(){if(this.down){this.alive=true;try{o.look.apply(this,arguments)}finally{this.alive=false}return}return o.look.apply(this,arguments)};
 const _h=new T.Vector3();S.cam=function(c){const b=!this.alive&&this.body;if(!b||!b.doll)return o.cam.apply(this,arguments);const D=b.doll.X,y=Math.max(D[1]+.07,A.H(D[0],D[2])+.2),d=this.dir(_h);this.hx=this.hx===undefined?D[0]:this.hx+(D[0]-this.hx)*.35;this.hy=this.hy===undefined?y:this.hy+(y-this.hy)*.35;this.hz=this.hz===undefined?D[2]:this.hz+(D[2]-this.hz)*.35;
  let r=Math.atan2((D[1]-D[W*3+1]),hyp(D[0]-D[W*3],D[2]-D[W*3+2]));r=(1.2-Math.max(0,Math.min(1.2,r)))*.35;c.position.set(this.hx+d.x*.12,this.hy,this.hz+d.z*.12);c.lookAt(this.hx+d.x*2,this.hy+d.y*2,this.hz+d.z*2);c.rotateZ(-r)};
 S.hint=function(key){if(this.down){const D=this.down,h=D.h,L=[['fire',`YOU ARE DOWN · ${Math.ceil(D.t)} s`]];L.push(h&&h.med?['ok',h.med.st==='run'?`A man is coming for you, ${Math.round(hyp(h.x-this.pos.x,h.z-this.pos.z))} m`:h.med.st==='patch'?'He is patching you up':'He has got you']:['low','Calling for help']);L.push(['low',`${key('i_use')} to respawn now`]);return L}
  const J=this.medJ;if(J)return J.st==='last'?[]:J.st==='drag'?[['ok',`${key('i_use')} to patch him up`],['low',`${key('i_jump')} to let go`]]:[['ok','PATCHING HIM UP · stand still']];
  const L=o.hint.apply(this,arguments);if(free(this)){const v=nearest(this),h=this.medCome;if(v)L.unshift(['ok',`${key('i_use')} to ${ai(v)?'take over from the medic':v.me?'grab your friend':'grab the wounded man'}`]);if(h&&h.med)L.unshift(h.med.st==='come'?['ok',`Medic coming, ${Math.round(hyp(h.x-this.pos.x,h.z-this.pos.z))} m`]:['ok','Patching you up · stay close']);
   else if(!touch()&&M.on&&!A.range&&this.hp.hull<65&&A.time>=(this.medWait||0))L.push(['low',`${key('i_medic')} to call a medic`])}return L};
 const _p=new T.Vector3();S.draw=function(c,W0,H0,cm){const qt=this.medJ&&this.medJ.st==='last';if(!qt){o.draw.apply(this,arguments);const q=this.hush;if(q){this.hush=null;if(this.alive)this.say(q[0],q[1])}}if(this.rng||!this.alive)return;lastText(this,c,W0,H0);
  for(const v of DOWN){if(v.me===this||v.down.fin||v.team!==this.team||v.down.up!==undefined)continue;const D=hyp(v.x-this.pos.x,v.z-this.pos.z);if(D>70)continue;_p.set(v.x,v.y+.95,v.z).project(cm);if(_p.z>1||Math.abs(_p.x)>1||Math.abs(_p.y)>1)continue;const x=(_p.x+1)/2*W0,y=(1-_p.y)/2*H0,r=Math.max(7,12-D/12)*(v.me?1.4:1);if(this.ads>.5&&hyp(x-W0/2,y-H0/2)<60)continue;
   c.globalAlpha=.9;c.fillStyle='rgba(20,18,14,.7)';c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle=v.down.h?'#a5f07a':'#ffb04a';c.lineWidth=2.5;c.beginPath();c.arc(x,y,r,-1.571,-1.571+6.283*Math.max(0,Math.min(1,v.down.t/(v.me?M.mine:M.time))));c.stroke();c.fillStyle='#fff';c.fillRect(x-r*.5,y-1.5,r,3);c.fillRect(x-1.5,y-r*.5,3,r);c.globalAlpha=1}
  {const h=this.medCome;if(h&&h.med&&h.med.st==='come'){_p.set(h.x,h.y+2.35,h.z).project(cm);if(_p.z<1&&Math.abs(_p.x)<1&&Math.abs(_p.y)<1){const x=(_p.x+1)/2*W0,y=(1-_p.y)/2*H0;c.fillStyle='rgba(20,18,14,.7)';c.beginPath();c.arc(x,y,10,0,7);c.fill();c.fillStyle='#a5f07a';c.fillRect(x-6,y-2,12,4);c.fillRect(x-2,y-6,4,12)}}}
  const J=this.medJ;if(J&&J.st==='patch'){c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=7;c.beginPath();c.arc(W0/2,H0/2,24,0,7);c.stroke();c.strokeStyle='#a5f07a';c.lineWidth=5;c.beginPath();c.arc(W0/2,H0/2,24,-1.571,-1.571+6.283*Math.min(1,J.t/M.myPatch));c.stroke()}}}
// a button for phones, only while you are hurt
{let b=null,shown=false;setInterval(()=>{const p=A.player,on=!!(A.CTRL.touch&&p&&p.foot&&p.alive&&p.callMedic&&M.on&&!A.range&&!p.car&&!p.fly&&!p.medCome&&p.hp.hull<80&&A.time>=(p.medWait||0));if(on===shown)return;shown=on;if(!b){const box=document.getElementById('tbtn');if(!box)return;b=document.createElement('button');b.className='tb';b.id='bMedic';b.textContent='MEDIC';b.style.cssText='right:256px;bottom:104px;width:54px;height:54px;font-size:12px;background:rgba(120,30,25,.65)';b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();const q=A.player;if(q&&q.callMedic)q.callMedic()},{passive:false});box.appendChild(b)}b.style.display=on?'block':'none'},250)}
// ================= WITH FRIENDS =================
// The host runs everything above for all soldiers, friends' own too. It sends: where every man is (as before) with "down" and "arm gone" in his flags, and four short messages:
//  0 a player is down, for t seconds   1 helper h does st with v ('' = lets go)   2 a man or a player is back up.   net.js turns men and players into numbers.
// A friend's page builds its own ragdolls and shows the helpers with the same poses (J.pup: a puppet; it never decides anything).
const JOBS=new Map();
const shift=(d,x,y,z)=>{d.sleep=false;for(let i=0;i<d.X.length;i+=3){d.X[i]+=x;d.X[i+1]+=y;d.X[i+2]+=z;d.P[i]+=x;d.P[i+1]+=y;d.P[i+2]+=z}};
const rest=s=>{const J=s&&s.med;if(!J||!J.pup)return;s.med=null;if(J.m)A.freeMesh(J.m);if(J.arm){J.s=s;drop(J,true)}if(s.mesh)s.mesh.visible=true};
// follow the place the host gives, unless somebody here is pulling him
function follow(d,x,z,dt,held){const ex=x-d.X[W*3],ez=z-d.X[W*3+2],l=hyp(ex,ez);if(l>5)shift(d,ex,A.H(x,z)-A.H(d.X[W*3],d.X[W*3+2]),ez);else if(l>(held?.9:.35)){const k=Math.min(1,dt*2.5);shift(d,ex*k,A.H(d.X[W*3]+ex*k,d.X[W*3+2]+ez*k)-A.H(d.X[W*3],d.X[W*3+2]),ez*k)}}
A.medNet={
 // a man who is not on his feet, each frame. f: his flags. true = he is drawn here
 fallen(s,f,dt){if(A.HEADLESS||!M.on)return false;const x=s.x,z=s.z,dn=!!(f&64);if(dn&&!s.down){s.down={t:M.time,age:0,tw:1,call:rnd(.8,2),h:null};DOWN.push(s)}else if(!dn&&s.down&&s.down.up===undefined)off(s);
  const D=s.down;if(D&&D.up!==undefined)return true;if(!s.doll&&!s.dollNo){if(cam(x,z)<110&&(dn||s.deadT<.4)){A.dollFor(s,dn);if(!s.doll&&!dn)s.dollNo=1;else if(s.doll&&dn)s.doll.keep=1}else if(!dn)s.dollNo=1}
  const d=s.doll;if(!d)return !!s.dollWas;s.dollWas=1;const m=s.mesh;if(dn&&f&24&&!D.lost&&m.arms){D.lost=1;if(A.sel.gore!==false&&A.goreLimbs&&whole(m)){const g=m.tor.geometry,w=m.tor.userData.whole;A.goreLimbs(s,[f&8?'armL':'armR'],{x:rnd(-1,1),z:rnd(-1,1)},3);m.tor.geometry=g;m.tor.userData.whole=w}}
  if(dn)follow(d,x,z,dt,!!D.h);A.lieDown(s,dt);return true},
 last(s,n){lastBreath(s,n)},
 // he stands again
 up(s){const D=s.down;if(D&&D.up!==undefined)return;if(D)off(s);const m=s.mesh;if(s.doll)A.dollStop(s.doll);s.doll=null;if(m&&m.hips){A.freeMesh(m);s.mesh=A.infMesh(s.team,A.SKINS&&A.SKINS.of(s));A.scene.add(s.mesh)}s.alive=true;s.deadT=0;s.lie=null;s.dollNo=0;s.dollWas=0;s.flat=false},
 // he leaves this page's list
 gone(s){rest(s);const i=UP.indexOf(s);if(i>=0)UP.splice(i,1);if(s.down)off(s);const m=s.mesh;if(s.doll)A.dollStop(s.doll);if(m&&m.hips){A.freeMesh(m);s.mesh=null}},
 // flags the host puts on a man who is down
 flags:s=>s.down?64|(s.mesh&&s.mesh.arms?(!s.mesh.arms[0].visible?8:0)|(!s.mesh.arms[1].visible?16:0):0):0,
 // from the host. h, v: numbers; get: number to man, player's soldier or null
 job(h,v,st){if(st)JOBS.set(h,{h,v,st,n:0});else{const q=JOBS.get(h);if(q)q.end=1}},
 down(p,t){if(!p||!p.foot||p.down)return;const b=p.body||A.medLay&&A.medLay(p);if(!b||!b.doll)return;A.medFall(p,b,t);if(p===A.player){let_1(p);p.say('YOU ARE DOWN','bad')}},
 dead(p){if(!p||!p.down)return;const b=p.body;p.down=null;if(b)off(b);p.alive=true},
 back(p,x,z){if(!p||!p.down)return;back(p);p.pos.set(x,A.H(x,z),z)},
 rise(s){if(s&&s.down&&s.doll&&s.down.up===undefined)rise(s,null)},
 // each frame on a friend's page, after everybody has moved. get(n, 1): the figure on screen for a player instead of his soldier
 frame(dt,get){if(match!==A.M)this.clear();const p=A.player;
  for(const s of DOWN){const D=s.down;if(!D||D.up!==undefined)continue;D.age+=dt;D.t=Math.max(0,D.t-(D.h?0:dt));if(s.doll){if(D.fin)fading(s,D,dt);else lying(s,D,dt)}}
  for(const q of[...JOBS.values()]){const v=get(q.v),h=get(q.h,1),heal=q.st==='come'||q.st==='tend',b=heal?v:v&&v.foot?v.body:v,mine=!!p&&h===p;q.n+=dt;
   if(q.end||q.n>40||h&&h.alive===false){JOBS.delete(q.h);if(mine){const J=p.medJ;p.medJ=null;if(p.medArms){A.freeMesh(p.medArms);p.medArms=null}if(J&&J.v.doll)J.v.doll.pin=null}else rest(h);if(b&&b.down&&b.down.h===h){b.down.h=null;if(b.doll)b.doll.pin=null}if(v&&v.medCome===h)v.medCome=null;continue}
   if(!h||!b||!heal&&(!b.down||b.down.up!==undefined))continue;if(heal){if(v.foot)v.medCome=h}else b.down.h=h;
   if(mine){let J=p.medJ;if(!J||J.v!==b){if(q.cut)continue;J=p.medJ={v:b,st:q.st,t:0};q.cut=1;p.crouched=true}if(J.st!==q.st&&q.at!==q.st){J.st=q.st;J.t=0}q.at=q.st;continue}
   let J=h.med;if(!J||J.v!==b){rest(h);J=h.med={v:b,st:'',t:0,ph:0,pup:1,heal,pl:!!h.gh}}if(J.st!==q.st){J.st=q.st;J.t=0;J.g=0;if(q.st==='come'&&J.m){A.freeMesh(J.m);J.m=null;if(h.mesh)h.mesh.visible=true}if(q.st==='tend')say(h,'come',true)}
   if(cam(h.x,h.z)<130){J.v2=dt>0?hyp(h.x-(J.lx??h.x),h.z-(J.lz??h.z))/dt:0;J.lx=h.x;J.lz=h.z;work(h,dt);if(J.m&&h.mesh)h.mesh.visible=false}}
  for(let i=UP.length-1;i>=0;i--)if(rising(UP[i],dt))UP.splice(i,1);for(const s of A.inf)if(s.maimed&&s.alive&&!s.med)limp(s,dt);loose(dt);if(A.medMe)A.medMe(dt)},
 // on the host's screen: a friend who drags or patches somebody. g: his figure
 figure(p,g,dt){const J=p.medJ;if(!J||!J.v.doll||!p.alive){rest(g);return}let K1=g.med;if(!K1||K1.v!==J.v){rest(g);K1=g.med={v:J.v,st:'',t:0,ph:0,pup:1,pl:1,quiet:1}}if(K1.st!==J.st){K1.st=J.st;K1.t=0}K1.v2=p.speed||0;g.y=A.H(g.x,g.z);const pin=J.v.doll.pin;work(g,dt);if(J.st==='drag')J.v.doll.pin=pin;if(K1.m&&g.mesh)g.mesh.visible=false},
 clear(){match=A.M;JOBS.clear();for(const s of WORK.slice())done(s);DOWN.length=WORK.length=UP.length=0;for(const g of LOOSE)if(g.m.parent)g.m.parent.remove(g.m);LOOSE.length=0}};
const let_1=p=>{p.medJ=null;if(p.medArms){A.freeMesh(p.medArms);p.medArms=null}};
if(A.CLIMB)install();else if(A.loadFoot){const l0=A.loadFoot;A.loadFoot=function(){const r=l0.apply(this,arguments);return r&&r.then?r.then(x=>{install();return x}):r}}
A.medicTest={last:(s,n)=>lastBreath(s,n===undefined?pickWords(s):n),words:pickWords,call:callMedic,goDown,finish,rise,done,down:DOWN,work:WORK,say};
})(window.AH);
