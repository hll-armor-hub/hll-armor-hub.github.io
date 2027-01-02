// War correspondent: in every match a press photographer travels with the player's side (WWII: uniform with a correspondent
// patch, Speed Graphic or Leica; Vietnam: fatigues or a civilian shirt, PRESS on the helmet, Nikon F or Leica). He follows friendly
// infantry near the player, ducks when shells land close, talks (bubble + voice, through A.onChatter like the infantry) and photographs
// what really happens in the round: kills, cook-offs and turret tosses, plane crashes, napalm, WP bursts, fires, the player's tank firing,
// traps, civilians killed, and candid moments (men goofing off, a man sick after a trap). A photo is the real scene rendered from his
// position into a small render target, then styled: WWII grainy black and white print, Vietnam Tri-X or faded Kodachrome on a film strip.
// At most 12 per match, one per few seconds. The debrief shows the photos (tap to view, Save downloads) and a newspaper front page.
// API: A.press = { on, photos, reset(), update(dt), ev(kind,x,y,z,o), snap(kind,x,y,z,o), debrief(e), force }.
// Self-installing: wraps A.startMatch, A.step, A.kill, A.cookoff, A.killInf, A.civKill, A.say, A.burst and Tank.fireMain; polls
// A.ambience.state (napalm, crashes), A.wp._W.clouds and A.fires. units.js calls A.press.ev for traps and vomiting. Load after wp.js.
window.AH=window.AH||{};
(function(A){'use strict';const T=window.THREE;
const PW0=640,PH0=420,PW=PW0,PH=PH0,MAXP=12,GAP=3.5;
const R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const P={on:false,force:false,ph:null,photos:[],q:[],last:-99,kinds:{},stats:{kills:0,lost:0,inf:0,civP:0,civPSeen:0,civS:0,civSSeen:0,wp:0,nap:0,crash:0},
 map:'',mapKey:'',era:'ww2',side:'US',film:0,lineT:8,duckLineT:0,seenW:new WeakSet(),infK:[],fireK:[],nFires:0,lastNap:-99};
let rt=null,pcam=null;
// ---------- lines (WWII Allied, WWII German PK, Vietnam US, NVA) ----------
const LINES={
 jpn:{start:['報道班員だ。気にせず続けてくれ。','内地の新聞に載せる写真だ。頼むぞ。'],shot:['そのまま！いい写真だ！','よし、撮れた！','動くな……よし、撮った。'],duck:['伏せろ！近いぞ！','俺は写真屋だ、兵隊じゃない！'],idle:['火を貸してくれ。マッチが湿ってる。','フィルムはあと十二枚。'],grim:['なんてことだ……乗員は。','撮るしかない。誰かが残さないと。']},
 ww2:{start:["Mind if I tag along? My editor wants pictures, not excuses.","Press. Don't mind me, I'm just here for the pictures.","Twelve exposures and a prayer. Let's go."],
  shot:["Hold it right there, that's the cover shot!","Got it! That one's going on the front page.","Beautiful. Horrible, but beautiful.","One more... one more... got it!","Don't move! Perfect. Okay, now move!"],
  duck:["Christ, that was close!","I'm a photographer, not a hero!","Keep your head down, kid, and so will I.","My editor never said anything about this!"],
  idle:["Anybody got a light? Mine's soaked.","If your pictures aren't good enough, you're not close enough. Somebody told me that.","Smile, fellas, your mothers are gonna see this.","How many exposures left? Not enough. Never enough."],
  grim:["Lord... the crew. Did anybody get out?","I'll take it. Somebody has to.","I hope nobody back home recognises him."]},
 uk:{start:["Press, chaps. Carry on as if I'm not here.","Mind if I hop along? The paper wants something for Monday."],
  shot:["Hold still, old boy, that's the cover!","Got it! Bloody marvellous. Well, bloody, anyway.","Splendid. Now nobody blink.","One more for the Illustrated, please!"],
  duck:["Good God, that was close!","Down! Down, down, down!","I'm a photographer, I'm not paid for this!"],
  idle:["Anyone got a spot of tea going?","The light's lovely today. Shame about everything else.","Twelve exposures left. Don't make me waste them, lads."],
  grim:["Poor devils. Did anyone get out?","I'll take it. They should see what it's really like."]},
 sov:{start:["Фронтовой фотокорреспондент. Не обращайте на меня внимания, товарищи.","Редакция ждёт снимков. Поехали, ребята.","Плёнки на тридцать кадров. Хватит до Берлина?"],
  shot:["Стой! Вот так, это на первую полосу!","Есть кадр! Это пойдёт в газету.","Не двигайся! Отлично. Теперь двигайся!","Ещё один... ещё... есть!","Страшно, но красиво. Снято."],
  duck:["Мать честная, близко!","Я фотограф, а не герой!","Голову ниже, браток, и я тоже пригнусь!","В редакции про такое не говорили!"],
  idle:["Огонька не найдётся? Спички промокли.","Подойди ближе, если кадр плохой. Так меня учили.","Улыбнитесь, ребята, вас мамы увидят.","Свет сегодня хороший. Жаль, что всё остальное нет."],
  grim:["Господи... экипаж. Кто-нибудь выбрался?","Я сниму. Кто-то должен.","Пусть дома увидят, какая она, война."]},
 ger:{start:["Propagandakompanie. Tut einfach, als wäre ich nicht da.","Die Wochenschau will Bilder. Also los."],
  shot:["Halt! Genau so, das wird das Titelbild!","Hab ich! Das geht nach Berlin.","Nicht bewegen! Wunderbar.","Noch eins... noch eins... hab's!"],
  duck:["Verdammt, das war knapp!","Ich bin Fotograf, kein Held!","Kopf runter, Junge!"],
  idle:["Hat jemand Feuer? Meins ist nass.","Noch zwölf Bilder auf dem Film. Macht was daraus.","Lächeln, Jungs, eure Mütter sehen das."],
  grim:["Mein Gott... die Besatzung.","Ich mache das Bild. Einer muss es ja."]},
 vn:{start:["Press. Just pretend I'm not here.","Saigon bureau sent me. Lucky you, lucky me.","Two bodies, five rolls of film. Let's go see the war."],
  shot:["Keep rolling, the folks back home need to see this.","That's the one. That's going on the wire tonight.","Don't look at me, look at the war.","Got it. God help me, I got it.","Hold it, hold it... got it!"],
  duck:["Jesus! Incoming!","I'm a civilian, I'm a civilian!","Down, down, down!","Not in the brochure, man. Not in the brochure."],
  idle:["The bureau wants color this week. Color. Out here.","Anybody seen my other lens cap?","Last roll of Tri-X. Make it count, guys.","If the picture isn't good enough, you weren't close enough."],
  grim:["I'm getting this. Somebody has to.","Oh man. Oh man, don't make me look at that.","His mother is gonna see this in a magazine."],
  civ:["Oh my God. Those were villagers. Those were just villagers.","Those were civilians! Did anybody see that? I saw that.","I'm getting all of it. All of it. People need to know."]},
 nva:{start:["Phóng viên mặt trận. Cứ tiếp tục đi."],shot:["Giữ nguyên! Ảnh này cho cả nước xem.","Được rồi! Chụp được rồi!"],duck:["Cúi xuống! Cúi xuống!"],idle:["Còn một cuộn phim thôi."],grim:["Trời ơi..."]}};
function lines(){if(P.era==='vn')return P.side==='GER'?LINES.nva:LINES.vn;if(P.side==='GER')return A.axis==='JPN'?LINES.jpn:LINES.ger;return A.allies==='UK'?LINES.uk:A.allies==='SOV'?LINES.sov:LINES.ww2} // sov: a Red Army frontline photographer with a FED
// ---------- captions ----------
const CAP={
 kill:["The {veh} scores: a {enemy} burns near {map}.","One shot, one {enemy}. The crew of the {veh} did not stop to look.","A {enemy} knocked out by the {veh}. {map}, {date}."],
 kill2:["A {enemy} burns in the distance.","Another {enemy} is out of the fight near {map}."],
 loss:["The {veh} after the hit. Crews call it 'brewing up'.","The {veh} is knocked out near {map}. Nobody knew yet if the crew got out."],
 cookoff:["Ammunition cooks off inside a knocked-out {enemy}.","A {enemy} brews up. The crew never had a chance."],
 toss:["Some assembly required.","The {enemy}'s turret, last seen heading for orbit.","Cook-off: the hatch opened from the inside, in every direction at once."],
 crash:["An aircraft trails fire into the fields beyond the line.","A plane comes down beyond the line. Nobody saw a chute."],
 crashvn:["A plane comes down beyond the perimeter. Nobody saw a chute.","An aircraft goes in, trailing fire, past the treeline."],
 napalm:["Napalm rolls through the treeline. The heat reached the men three hundred yards away.","An air strike lays napalm on the treeline. Then the treeline was gone."],
 wp:["Willie Pete: a white phosphorus shell bursts in its trademark octopus of burning trails.","White phosphorus over enemy positions. Anything it touches burns."],
 firemar:['Fires burn on the black sand near {map}.','Fuel and ammunition burn after the shelling.'],
 fire:["Hedgerows burn after the shelling near {map}.","Fields and trees burn after the shelling."],
 firevn:["The treeline burns. Nobody wants to go near it.","Thatch and jungle burn after the shelling."],
 tank:["The {veh} fires on the move near {map}.","The {veh} at work. Every round is felt in the chest at this range.","Gun smoke and dust: the {veh} engages."],
 road:["A {own} near {map}, between two fights.","The crew of a {own} waits for orders near {map}."],
 infkill:["Enemy infantry caught in the open near {map}.","After the firefight. Nobody counted out loud."],
 trap:["A booby trap on the trail. The squad would not speak of it afterward.","The trail bit back. The men walked very carefully after this."],
 vomit:["Some things you never get used to. He hasn't, either.","The trail took his breakfast. It nearly took more."],
 civ:["Villagers lie where the tank's fire found them. The Army had no comment.","Civilians killed in the tank action near {map}. The photographer kept shooting."],
 civS:["The squad turned their rifles on the villagers. No one gave the order out loud.","Villagers shot during the sweep near {map}."],
 candid:{jpn:['A soldier writes a letter home between shellings.','Water is rationed. Nobody spills a drop.'],mar:['A Marine empties half the island out of his boots.','Coffee, black as the sand and with some of the sand in it.','Two Marines argue about whose hole this is.'],ww2:["A rifleman demonstrates the regulation method of being bored.","'Is this the way to Paris?' Nobody knew.","K-ration review: one star, would not liberate again.","Two riflemen debate whether the local cows are on our side."],
  uk:["Tea up. The war resumes in five minutes.","A Tommy explains cricket to anyone who stands still long enough.","Regulation British Army method of waiting: complain, then wait."],
  sov:["Tea from a samovar that has followed the battalion since Moscow.","A tankist plays the accordion on the engine deck. The engine is louder.","Two riflemen share the last of the makhorka and argue about football."],
  ger:["A Landser inspects his rations and finds them wanting.","Two grenadiers argue about whose turn it is to dig."],
  vn:["Ham and lima beans again. Morale holds, barely.","A grunt models the latest in helmet graffiti.","A rifleman reads a three-week-old letter for the ninth time.","Short-timer's calendar: 41 days and a wake-up."],
  nva:["A soldier rests before the next march south.","Rice, tea, and five minutes of quiet."]}};
const PRIO={civ:100,civS:90,loss:70,cookoff:60,toss:62,crash:55,napalm:52,kill:48,wp:45,trap:40,infkill:32,tank:30,fire:28,kill2:26,road:16,vomit:22,candid:18};
const KMAX={road:2,tank:2,fire:2,candid:2,vomit:2,kill2:2,wp:2,napalm:2,crash:2,trap:2,civ:2,civS:2};
const DATE={iwojima:'FEBRUARY 1945',carentan:'JUNE 1944',sme:'JUNE 1944',smdm:'JUNE 1944',utah:'JUNE 1944',omaha:'JUNE 1944',foy:'JANUARY 1945',hurtgen:'NOVEMBER 1944',phl:'JUNE 1944',driel:'SEPTEMBER 1944',elalamein:'OCTOBER 1942',tobruk:'JUNE 1942',kursk:'JULY 1943',stalingrad:'NOVEMBER 1942',kharkov:'MARCH 1943',smolensk:'SEPTEMBER 1943',khesanh:'FEBRUARY 1968'};
function fill(s,o){const p=o&&o.veh?{v:{name:o.veh}}:A.player;return s.replace(/\{(veh|enemy|own)\}/g,'\u0001$&').replace(/\{veh\}/g,(p&&p.v&&p.v.name)||'tank').replace(/\{own\}/g,(o&&o.own)||'tank').replace(/\{enemy\}/g,(o&&o.enemy)||'enemy tank').replace(/\{map\}/g,P.map||'the front').replace(/\{date\}/g,dateStr().toLowerCase().replace(/^\w/,c=>c.toUpperCase())).replace(/\b([Aa]) \u0001(?=[AEIOU]|[FHLMNRSX][\d\-A-Z ])/g,'$1n ').replace(/\u0001/g,'')}
function dateStr(){return DATE[P.mapKey]||(P.era==='vn'?'1968':'1944')}
function caption(kind,o){const vn=P.era==='vn';let L;
 if(kind==='candid')L=CAP.candid[vn?(P.side==='GER'?'nva':'vn'):P.side==='GER'?(A.axis==='JPN'?'jpn':'ger'):A.axis==='JPN'?'mar':A.allies==='UK'?'uk':A.allies==='SOV'?'sov':'ww2'];
 else L=CAP[vn&&CAP[kind+'vn']?kind+'vn':A.axis==='JPN'&&!vn&&CAP[kind+'mar']?kind+'mar':kind]||CAP.kill2;return fill(pick(L),o)}
// ---------- the photographer ----------
function ground(x,z){try{return A.H(x,z)}catch(e){return 0}}
function prop(g,w,h,d,x,y,z,c){const m=new T.Mesh(new T.BoxGeometry(w,h,d),A.mat?A.mat(c):new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);g.add(m);return m}
const HLOW=[.54,0],HUP=[.54,0]; // how far the forearms turn in
function dress(ph){const m=ph.mesh;if(!m||!T)return;const ex=ph.extra=[];ph.geo=m.geo;const cv=ph.cv=!!(A.CARVED&&A.CARVED.for(ph.team));const cam=new T.Group();
 if(ph.kit==='speed'){prop(cam,0.2,0.17,0.13,0,0,0,0x1c1c1c);prop(cam,0.11,0.11,0.12,0,0,0.12,0x2a2a2a);prop(cam,0.07,0.07,0.04,0,0,0.19,0x0c0c0c);const fl=prop(cam,0.05,0.2,0.05,0.13,0.05,0.02,0x8a8a88);prop(cam,0.16,0.16,0.03,0.13,0.18,0.05,0xd8d8d0);void fl} // body, bellows, lens, flash gun and reflector
 else if(ph.kit==='leica'||ph.kit==='fed'){prop(cam,0.14,0.07,0.05,0,0,0,ph.kit==='fed'?0x262420:0x202020);prop(cam,0.14,0.012,0.052,0,0.036,0,0xa8a8a4);prop(cam,0.05,0.05,0.05,0,0,0.05,0x111111)}
 else{prop(cam,0.15,0.09,0.07,0,0,0,0x1e1e1e);prop(cam,0.15,0.015,0.072,0,0.05,0,0xb0b0ac);prop(cam,0.06,0.05,0.06,0,0.075,0,0x262626);prop(cam,0.065,0.065,0.08,0,-0.005,0.07,0x111111)} // Nikon F: chrome top, prism, lens
 m.hips.add(cam);ph.cam=cam;ex.push(cam);
 if(P.era==='vn'&&ph.kit!=='leica'){const c2=new T.Group();prop(c2,0.13,0.08,0.06,0,0,0,0x1e1e1e);prop(c2,0.05,0.05,0.06,0,0,0.06,0x111111);c2.position.set(0.18,0.28,0.17);m.hips.add(c2);ex.push(c2)} // a second body on the hip
 if(ph.shirt&&!cv){const sh=prop(m.hips,0.53,0.5,0.33,0,0.37,0,ph.shirt);ex.push(sh)}
 if(m.head&&cv){if(ph.team==='US'&&A.allies!=='SOV'){const g=m.geo.hd,v=new T.Vector3(),at=g.attributes.position;let x0=0,z0=9,z1=-9;const y=.170;for(let i=0;i<at.count;i++){v.fromBufferAttribute(at,i);if(Math.abs(v.y-y)<.030){x0=Math.max(x0,Math.abs(v.x));z0=Math.min(z0,v.z);z1=Math.max(z1,v.z)}}if(z1>z0){const w=new T.CylinderGeometry(1,1,.024,14,1,true),b=new T.Mesh(w,A.mat?A.mat(0xd9d5c6):new T.MeshLambertMaterial({color:0xd9d5c6}));b.scale.set(x0+.011,1,(z1-z0)/2+.011);b.position.set(0,y,(z0+z1)/2);m.head.add(b);ex.push(b)}}}
 else if(m.head){const band=prop(m.head,P.era==='vn'?0.37:0.35,0.035,P.era==='vn'?0.39:0.37,0,P.era==='vn'?0.12:0.13,0,0xe8e6dc);ex.push(band)} // white band: PRESS on the helmet (Vietnam), a correspondent's marking (WWII)
 if(m.arms&&m.arms[0]){const pt=prop(m.arms[0],0.03,0.09,0.11,cv?-0.056:-0.075,-0.1,0,P.era==='vn'?0xe8e6dc:0x3f6a3a);ex.push(pt)} // shoulder patch / armband
 ph.hand=null;if(cv&&m.arms[0]){const at=m.arms[0].children[0].geometry.attributes.position,h=new T.Vector3();let zm=-9,n=0;for(let i=0;i<at.count;i++)zm=Math.max(zm,at.getZ(i));for(let i=0;i<at.count;i++)if(at.getZ(i)>zm-.10){h.x+=at.getX(i);h.y+=at.getY(i);h.z+=at.getZ(i);n++}ph.hand=h.multiplyScalar(1/n)}
 camPos(ph,false)}
function camPos(ph,up){if(ph.cam&&ph.hand){const q=up?HUP:HLOW,A2=ph.mesh.arms;A2.forEach((a,j)=>{a.rotation.y=(j?-1:1)*q[0];a.rotation.z=(j?-1:1)*q[1];a.updateMatrix()});const h=ph.hand.clone().applyMatrix4(A2[0].matrix),k=ph.hand.clone();k.applyMatrix4(A2[1].matrix);ph.cam.position.set((h.x+k.x)/2,(h.y+k.y)/2+.165,(h.z+k.z)/2+.015);return}if(ph.cam)ph.cam.position.set(0,up?0.74:0.4,up?0.26:0.2)}
function undress(ph){if(!ph||!ph.extra)return;if(ph.mesh&&ph.mesh.arms)for(const a of ph.mesh.arms)a.rotation.y=a.rotation.z=0;for(const o of ph.extra){if(o.parent)o.parent.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose()})}ph.extra=null;ph.cam=null}
const wet=(x,z)=>!!(A.isWater&&A.isWater(x,z))&&!(A.onBridge&&A.onBridge(x,z));
const seen=(x,z)=>{const c=A._cam;if(!c)return false;const e=c.matrixWorld.elements,dx=x-e[12],dz=z-e[14],d=Math.hypot(dx,dz)||1;return d<260&&-(dx*e[8]+dz*e[10])/d>0.35};
function spot(){const pl=A.player,y=pl.yaw||0;for(let i=0;i<10;i++){const a=y+Math.PI+(i%2?1:-1)*(0.4+(i>>1)*0.42),r=14+i,x=pl.pos.x+Math.sin(a)*r,z=pl.pos.z+Math.cos(a)*r;if(Math.abs(x)<(A.HALF||600)-8&&Math.abs(z)<(A.HALF||600)-8&&!wet(x,z)&&!(P.ph&&seen(x,z)))return {x,z}}return null}
function away(ph,on){ph.off=on;if(ph.mesh)ph.mesh.visible=!on}
function spawnPh(){const pl=A.player;if(!pl)return null;const side=pl.team,vn=P.era==='vn';
 const kit=vn?(Math.random()<0.7?'nikon':'leica'):(side==='US'&&A.allies==='SOV'?'fed':side==='US'&&A.allies!=='UK'&&Math.random()<0.6?'speed':'leica'); // fed: the Soviet FED, a Leica II copy from Kharkov
 const shirt=vn&&side==='US'&&Math.random()<0.45?pick([0xc9bf9e,0xa9b6bc,0xd8d2c0]):0;
 const f=pl.forward?pl.forward():{x:Math.sin(pl.yaw||0),z:Math.cos(pl.yaw||0)};const x=pl.pos.x-f.x*14+f.z*6,z=pl.pos.z-f.z*14-f.x*6;
 const ph={x,z,y:ground(x,z),yaw:pl.yaw||0,team:side,alive:true,press:true,kit,shirt,sayT:0,sayTxt:null,duck:0,up:0,bob:0,lift:0,frame:1+(Math.random()*6|0),mesh:null};
 if(!A.HEADLESS&&A.poseMesh&&A.scene){try{ph.mesh=A.poseMesh(side,'body');A.scene.add(ph.mesh);dress(ph)}catch(e){ph.mesh=null}}return ph}
function say(kind){const ph=P.ph;if(!ph||ph.off||!A.onChatter||!A.camPos)return;const L=A.clean.list(lines()[kind]);if(!L||!L.length)return;const d=Math.hypot(ph.x-A.camPos.x,ph.z-A.camPos.z);if(d>80)return;
 if(kind==='duck'){if(A.time<P.duckLineT)return;P.duckLineT=A.time+R(9,14)}P.lineT=R(22,40);const line=A.fresh.choose(L);if(!line)return;ph.sayT=3.4;ph.sayTxt=null;try{A.onChatter(ph,line,d)}catch(e){}}
function enemyNear(ph,r){for(const s of A.inf||[])if(s.alive&&s.team!==ph.team&&Math.abs(s.x-ph.x)<r&&Math.hypot(s.x-ph.x,s.z-ph.z)<r)return true;
 for(const t of A.tanks||[])if(t.alive&&t.team!==ph.team&&Math.hypot(t.pos.x-ph.x,t.pos.z-ph.z)<r*1.8)return true;return false}
function move(dt){const ph=P.ph,pl=A.player;if(!ph||!pl)return;ph.sayT-=dt;
 const pd=Math.hypot(pl.pos.x-ph.x,pl.pos.z-ph.z);
 if((ph.off||pd>85&&!pl.fly||!isFinite(ph.x))&&(ph.tryT=(ph.tryT||0)-dt)<=0){ph.tryT=1;if(ph.off||!seen(ph.x,ph.z)){const s=spot();if(s){ph.x=s.x;ph.z=s.z;ph.y=ground(s.x,s.z);away(ph,false)}}} // caught a ride back to the tank
 if(!ph.off&&wet(ph.x,ph.z))away(ph,true);if(ph.off)return; // still on the landing craft
 let gx,gz,best=null,bd=1e9;for(const s of A.inf||[]){if(!s.alive||s.ride||s.team!==ph.team)continue;const d=Math.hypot(s.x-pl.pos.x,s.z-pl.pos.z);if(d<bd&&d<70){bd=d;best=s}}
 if(best){const a=Math.atan2(ph.x-best.x,ph.z-best.z);gx=best.x+Math.sin(a)*3.5;gz=best.z+Math.cos(a)*3.5}
 else{const y=pl.yaw||0,a=y+Math.PI*0.8;gx=pl.pos.x+Math.sin(a)*15;gz=pl.pos.z+Math.cos(a)*15}
 for(const t of A.tanks||[]){if(!t.alive)continue;const dx=ph.x-t.pos.x,dz=ph.z-t.pos.z,d=Math.hypot(dx,dz);if(d<7){gx=ph.x+dx/(d||1)*6;gz=ph.z+dz/(d||1)*6}} // never stand where a tank is driving
 const close=enemyNear(ph,26);if(close&&A.time>ph.duck-0.5)ph.duck=Math.max(ph.duck,A.time+1.5);
 const dx=gx-ph.x,dz=gz-ph.z,d=Math.hypot(dx,dz),duck=ph.duck>A.time,shoot=ph.up>A.time;let sp=0;
 if(d>2&&!shoot)sp=duck?2:d>25?5.4:3.4;
 if(sp>0){const nx=ph.x+dx/d*sp*dt,nz=ph.z+dz/d*sp*dt;if(!(A.isWater&&A.isWater(nx,nz))||(A.onBridge&&A.onBridge(nx,nz))){if(A.walk)A.walk(ph,nx,nz);else{ph.x=nx;ph.z=nz}}if(!shoot)ph.yaw=Math.atan2(dx,dz);ph.bob+=dt*sp*2.2}
 ph.y=ground(ph.x,ph.z)+(ph.lift||0);const m=ph.mesh;if(!m)return;if(ph.geo!==m.geo){undress(ph);dress(ph)}m.position.set(ph.x,ph.y,ph.z);m.rotation.set(0,ph.yaw,0);
 if(shoot){A.setPose(m,duck?0.6:0.82,duck?0.3:0.04,-1.5,-1.42,duck?-1.2:0,duck?0.5:0);camPos(ph,true)}
 else{const s=sp>0?Math.sin(ph.bob):0,w=ph.cv?.25:1;if(duck)A.setPose(m,0.55,0.6,-0.5+s*0.2*w,-0.6-s*0.2*w,-1.15+s*0.3,0.45-s*0.3);else A.setPose(m,0.82,0.08,-0.55+s*0.25*w,-0.6-s*0.25*w,-s*0.5,s*0.5);camPos(ph,false)}} // arms keep the camera at the chest
// ---------- seeing and shooting ----------
function sees(x,y,z,maxD){const ph=P.ph;if(!ph)return false;const d=Math.hypot(x-ph.x,z-ph.z);if(d>maxD)return false;const ey=ph.y+1.6;
 for(let i=1;i<12;i++){const k=i/12,px=ph.x+(x-ph.x)*k,pz=ph.z+(z-ph.z)*k,ly=ey+(y-ey)*k;if(ground(px,pz)>ly+0.25)return false}return true}
function ev(kind,x,y,z,o){if(P.on&&A.CAM&&A.CAM.on()){A.CAM.note(kind,x,y,z,o);return}if(!P.on||!P.ph||P.photos.length>=MAXP)return;o=o||{};if((P.kinds[kind]||0)>=(KMAX[kind]||3))return;
 if(P.q.length>6)P.q.sort((a,b)=>b.p-a.p).length=6;P.q.push({kind,x,y,z,o,t:A.time+(o.delay||0),end:A.time+(o.delay||0)+(o.keep||2.5),p:PRIO[kind]||10,far:o.far||170})}
function step(){if(!P.on||!P.ph||P.ph.off||!P.q.length)return;let best=-1;
 P.q=P.q.filter(e=>A.time<=e.end);for(let i=0;i<P.q.length;i++){const e=P.q[i];if(A.time<e.t)continue;if(best<0||e.p>P.q[best].p)best=i}
 if(best<0||A.time-P.last<GAP&&P.q[best].p<90)return;const e=P.q[best];
 const tp=e.o.at?e.o.at():null,x=tp?tp.x:e.x,y=tp?tp.y:e.y,z=tp?tp.z:e.z;
 if(!e.o.sky&&!sees(x,y,z,e.far)){if(A.time>e.t+1.2)P.q.splice(best,1);return}P.q.splice(best,1);snap(e.kind,x,y,z,e.o)}
function snap(kind,x,y,z,o){const ph=P.ph;if(!ph||P.photos.length>=MAXP)return null;o=o||{};P.last=A.time;P.kinds[kind]=(P.kinds[kind]||0)+1;
 ph.yaw=Math.atan2(x-ph.x,z-ph.z);ph.up=A.time+1.3;if(ph.mesh){ph.mesh.rotation.set(0,ph.yaw,0)}
 const film=P.era==='vn'?(Math.random()<0.35?'kodachrome':'trix'):'bw';
 const ph0={kind,cap:o.cap||caption(kind,o),t:A.time,film,frame:ph.frame++,score:(PRIO[kind]||10)+Math.random()*4,canvas:null,x,z};
 try{ph0.raw=capture(x,y,z,film,o)}catch(e){ph0.raw=null}
 P.photos.push(ph0);if(window.SFX&&SFX.shutter)try{SFX.shutter({x:ph.x,y:ph.y+1.5,z:ph.z},ph.kit)}catch(e){}
 if(kind==='civ'||kind==='civS')say(P.era==='vn'&&lines().civ?'civ':'grim');else if(kind==='loss'||kind==='trap')say('grim');else if(Math.random()<0.45)say('shot');return ph0}
function capture(x,y,z,film,o){const Rr=A.renderer,S=A.scene;if(A.HEADLESS||!Rr||!S||!T||!Rr.setRenderTarget||!Rr.readRenderTargetPixels)return null;
 if(!rt){rt=new T.WebGLRenderTarget(PW,PH);pcam=new T.PerspectiveCamera(48,PW/PH,0.3,1500);}const buf=new Uint8Array(PW*PH*4);
 const ph=P.ph,mc=A._cam;pcam.far=mc&&mc.far||1500;pcam.fov=P.era==='vn'?(Math.random()<0.5?46:58):(ph.kit==='speed'?52:46);pcam.updateProjectionMatrix();
 const ey=ph.y+(ph.duck>A.time?1.15:1.62);pcam.position.set(ph.x,ey,ph.z);
 const d=Math.hypot(x-ph.x,z-ph.z);pcam.lookAt(x,o.sky?y:y+Math.min(1.2,d*0.01),z);pcam.updateMatrixWorld();
 const hid=[];const hide=q=>{if(q&&q.visible){q.visible=false;hid.push(q)}};hide(ph.mesh);for(const t of A.tanks||[])hide(t.marker);
 const pm=A.player&&A.player.mesh,pv=pm?pm.visible:true;if(pm)pm.visible=true;
 const old=Rr.getRenderTarget(),sh=Rr.shadowMap,au=sh&&sh.autoUpdate;try{if(sh)sh.autoUpdate=false;Rr.setRenderTarget(rt);Rr.clear();if(A.crowd)A.crowd.redraw(pcam);Rr.render(S,pcam);Rr.readRenderTargetPixels(rt,0,0,PW,PH,buf)}finally{if(sh)sh.autoUpdate=au;Rr.setRenderTarget(old);if(A.crowd&&A._cam)A.crowd.redraw(A._cam);for(const q of hid)q.visible=true;if(pm)pm.visible=pv}
 return buf}
// darkroom: auto exposure, film look, grain, vignette, then the print or film-strip border
function darkroom(){for(const p of P.photos)if(p.raw&&!p.canvas){try{p.canvas=develop(p.raw,p.film,p.frame)}catch(e){}p.raw=null}}
function develop(src,film,no,PW=PW0,PH=PH0,top){const c=document.createElement('canvas'),bw=film!=='kodachrome',vn=P.era==='vn';
 const W=vn?PW+40:PW+48,H=vn?PH+96:PH+48,ox=vn?20:24,oy=vn?48:24;c.width=W;c.height=H;c._crop=[ox,oy,PW,PH];const g=c.getContext('2d');if(!g||!g.createImageData)return null;
 let sum=0,n=0;for(let i=0;i<src.length;i+=4*97){sum+=0.299*src[i]+0.587*src[i+1]+0.114*src[i+2];n++}const gain=Math.max(0.75,Math.min(2.4,(film==='trix'?122:bw?112:120)/Math.max(8,sum/n)));
 const im=g.createImageData(PW,PH),D=im.data,cx=PW/2,cy=PH/2;let sd=(Math.random()*1e9)|1;const rnd=()=>{sd^=sd<<13;sd^=sd>>>17;sd^=sd<<5;return (sd>>>0)/4294967296};
 const con=film==='trix'?1.42:film==='bw'?1.22:1.12,gr=film==='trix'?30:film==='bw'?22:9,vg=film==='bw'?0.8:0.6;
 for(let y=0;y<PH;y++){const sy=(top?y:PH-1-y)*PW*4,dy=(y-cy)/cy;for(let x=0;x<PW;x++){const s=sy+x*4,o=(y*PW+x)*4,dx=(x-cx)/cx;const v=1-vg*(dx*dx*0.55+dy*dy*0.7)*0.62,nz=(rnd()+rnd()-1)*gr;
  let r=src[s]*gain,gg=src[s+1]*gain,b=src[s+2]*gain;
  if(bw){let l=0.3*r+0.59*gg+0.11*b;l=((l-128)*con+128)*v+nz;if(film==='bw'){r=l*1.03+5;gg=l;b=l*0.9}else{r=gg=b=l}}
  else{const l=0.3*r+0.59*gg+0.11*b;r=l+(r-l)*1.18;gg=l+(gg-l)*1.1;b=l+(b-l)*1.05;r=((r-128)*con+138)*v+nz+6;gg=((gg-128)*con+132)*v+nz;b=((b-128)*con+122)*v+nz-4;r=r*0.9+18;gg=gg*0.9+14;b=b*0.88+16} // Kodachrome, a few years in a shoebox: warm, punchy reds, lifted blacks
  D[o]=r<0?0:r>255?255:r;D[o+1]=gg<0?0:gg>255?255:gg;D[o+2]=b<0?0:b>255?255:b;D[o+3]=255}}
 if(vn){g.fillStyle='#0c0b0a';g.fillRect(0,0,W,H);g.fillStyle='#e9e3d4';for(let x=8;x<W-14;x+=26){g.fillRect(x,12,14,20);g.fillRect(x,H-32,14,20)} // sprocket holes
  g.putImageData(im,ox,oy);g.fillStyle=film==='kodachrome'?'#e3a13a':'#d9b25a';g.font='bold 13px monospace';g.textBaseline='middle';const fr=no||1;
  g.fillText(film==='kodachrome'?'KODACHROME   SAFETY FILM':'KODAK  TRI-X  PAN  FILM',24,41);g.fillText('▸'+fr+'    '+fr+'A',W-130,H-41);g.fillText((film==='kodachrome'?'K':'5063')+'  ▸'+(fr+1),W-130,41)}
 else{g.fillStyle='#ece5d2';g.fillRect(0,0,W,H);g.fillStyle='rgba(120,95,55,.14)';for(let i=0;i<5;i++){g.beginPath();g.arc(R(0,W),R(0,H),R(10,40),0,6.3);g.fill()}
  g.putImageData(im,ox,oy);g.strokeStyle='rgba(60,50,35,.55)';g.lineWidth=1;g.strokeRect(ox-0.5,oy-0.5,PW+1,PH+1)} // the print's yellowing and a few stains in the border
 return c}
// ---------- events (wraps) ----------
function near(x,z,r){const ph=P.ph;return ph&&Math.hypot(x-ph.x,z-ph.z)<r}
function pollAmb(){const S=A.ambience&&A.ambience.state;if(!S)return;const C=S.crash;
 if(C&&!C._ph&&C.D&&C.t/C.D>0.8){C._ph=1;P.stats.crash++;ev('crash',C.px,C.py,C.pz,{sky:true,far:1e9,keep:1.5})}
 if(S.fires&&A.time-P.lastNap>8)for(const f of S.fires){if(f.on&&f.dyn==='n'&&f.age>0.6&&f.age<2.5&&!P.seenW.has(f)){P.seenW.add(f);P.lastNap=A.time;P.stats.nap++;ev('napalm',f.x,(f.y||0)+18,f.z,{sky:true,far:1e9,keep:3});break}}}
function pollWP(){const W=A.wp&&A.wp._W;if(W)for(const c of W.clouds){if(P.seenW.has(c))continue;P.seenW.add(c);if(c.t>1)continue;P.stats.wp++;if(near(c.x,c.z,190))ev('wp',c.x,ground(c.x,c.z)+4,c.z,{delay:0.25,keep:1.6,far:190})}
 const F=A.fires||[];if(F.length>P.nFires){for(let i=P.nFires;i<F.length;i++){const f=F[i];if(f&&!P.seenW.has(f)){P.seenW.add(f);if(near(f.x,f.z,150))P.fireK.push({t:A.time,x:f.x,z:f.z,y:f.y||ground(f.x,f.z)})}}}P.nFires=F.length;
 P.fireK=P.fireK.filter(f=>A.time-f.t<5);if(P.fireK.length>=3){const f=P.fireK[P.fireK.length-1];P.fireK.length=0;ev('fire',f.x,f.y+2,f.z,{delay:2.5,keep:4,far:150})}}
function tick(dt){if(P.on)try{update(dt)}catch(e){console.warn('press',e);P.on=false}}
function install(){if(P.inst||!A.startMatch||!A.step||!A.kill)return;P.inst=true;
 const sm0=A.startMatch;A.startMatch=function(m){const r=sm0.apply(this,arguments);try{P.mapKey=m;const e=(window.MAP_LIST||[]).find(q=>q.key===m);P.map=(e&&e.name)||(A.M&&A.M.name)||m;reset()}catch(e){console.warn('press reset',e)}return r};
 const st0=A.step;A.step=function(dt){const r=st0.apply(this,arguments);tick(dt);return r};
 const k0=A.kill;A.kill=function(t,by){const was=t&&t.alive,r=k0.apply(this,arguments);
  if(was&&P.on&&P.ph){const en=t.v&&t.v.name,o={enemy:en,at:()=>t.pos.clone?{x:t.pos.x,y:t.pos.y+1.2,z:t.pos.z}:null};if(by&&by.isPlayer){P.stats.kills++;ev('kill',t.pos.x,t.pos.y+1.2,t.pos.z,Object.assign(o,{delay:0.35,far:230}))}
   else if(t.isPlayer){P.stats.lost++;ev('loss',t.pos.x,t.pos.y+1.2,t.pos.z,Object.assign(o,{delay:0.8,far:200}))}else if(near(t.pos.x,t.pos.z,170))ev('kill2',t.pos.x,t.pos.y+1.2,t.pos.z,Object.assign(o,{delay:0.5}))}return r};
 if(A.cookoff){const c0=A.cookoff;A.cookoff=function(t){const r=c0.apply(this,arguments);try{if(P.on&&P.ph&&t){const tu=t.flyTur,en=t.v&&t.v.name;
  if(tu&&Math.random()<0.6)ev('toss',t.pos.x,t.pos.y+6,t.pos.z,{enemy:en,delay:0.75,keep:1,far:220,at:()=>{const p=tu.position;return {x:p.x,y:p.y,z:p.z}}});
  else ev('cookoff',t.pos.x,t.pos.y+1.5,t.pos.z,{enemy:en,delay:0.3,keep:2,far:220})}}catch(e){}return r}}
 if(A.killInf){const ki0=A.killInf;A.killInf=function(s,by,how){const was=s&&s.alive,r=ki0.apply(this,arguments);
  if(was&&P.on&&P.ph&&by&&by.team===P.side&&s.team!==P.side){if(by.isPlayer)P.stats.inf++;P.infK.push({t:A.time,x:s.x,z:s.z,y:s.y});P.infK=P.infK.filter(k=>A.time-k.t<3);
   if(P.infK.length>=3){const k=P.infK[P.infK.length-1];P.infK.length=0;ev('infkill',k.x,k.y+0.6,k.z,{delay:0.6,far:150})}}return r}}
 if(A.civKill){const cv0=A.civKill;A.civKill=function(c,how,hp,dir,by){const was=c&&c.alive,r=cv0.apply(this,arguments);
  if(was&&P.on&&P.ph){const seen=sees(c.x,(c.y||ground(c.x,c.z))+0.8,c.z,150);if(by&&by.isPlayer){P.stats.civP++;if(seen)P.stats.civPSeen++;ev('civ',c.x,(c.y||0)+0.4,c.z,{delay:1.4,keep:4,far:150})}
   else if(by&&by.team===P.side){P.stats.civS++;if(seen)P.stats.civSSeen++;ev('civS',c.x,(c.y||0)+0.4,c.z,{delay:1.4,keep:4,far:150})}}return r}}
 if(A.say){const sy0=A.say;A.say=function(s,kind){const r=sy0.apply(this,arguments);if(r&&P.on&&P.ph&&kind==='idle'&&s&&s.team===P.side&&near(s.x,s.z,30)&&!enemyNear(P.ph,60)&&Math.random()<0.55)ev('candid',s.x,s.y+1.1,s.z,{delay:0.6,keep:2,far:30,at:()=>({x:s.x,y:s.y+1.1,z:s.z})});return r}}
 if(A.burst){const b0=A.burst;A.burst=function(k,x,y,z){if(P.on&&P.ph&&(k==='he'||k==='kill')&&near(x,z,28)){P.ph.duck=Math.max(P.ph.duck,A.time+R(2,3.5));if(near(x,z,18))say('duck')}return b0.apply(this,arguments)}}
 if(A.Tank&&A.Tank.prototype.fireMain){const TP=A.Tank.prototype,f0=TP.fireMain;TP.fireMain=function(){const r=f0.apply(this,arguments);
  if(r&&this.isPlayer&&P.on&&P.ph){const p=this.pos,d=Math.hypot(p.x-P.ph.x,p.z-P.ph.z);if(d>9&&d<70&&Math.random()<0.5){const t=this;ev('tank',p.x,p.y+1.6,p.z,{delay:0.04,keep:0.4,far:80,at:()=>({x:t.pos.x,y:t.pos.y+1.6,z:t.pos.z})})}}return r}}}
install();setTimeout(install,0);
function reset(){if(P.ph){undress(P.ph);if(P.ph.mesh&&A.freeMesh)A.freeMesh(P.ph.mesh)}P.ph=null;P.photos=[];P.q=[];P.kinds={};P.last=-99;P.infK=[];P.fireK=[];P.nFires=(A.fires||[]).length;P.lastNap=-99;P.qT=0;P.seenW=new WeakSet();
 for(const k in P.stats)P.stats[k]=0;P.era=A.era==='vn'?'vn':'ww2';P.side=A.player?A.player.team:'US';P.on=!A.range;
 if(viewer)viewer.classList.add('hide');if(P.on){P.ph=spawnPh();if(!P.ph)P.on=false}P.lineT=R(5,9);const el=typeof document!=='undefined'&&document.getElementById('press');if(el){el.innerHTML='';el.classList.add('hide')}}
function quiet(){const ph=P.ph;if(ph.off||A.time-Math.max(P.last,0)<40||A.time<(P.qT||0))return;P.qT=A.time+5;
 for(const s of A.inf||[])if(s.alive&&!s.ride&&s.team===P.side&&near(s.x,s.z,22)&&!near(s.x,s.z,2)&&!enemyNear(ph,50)&&(P.kinds.candid||0)<KMAX.candid){ev('candid',s.x,s.y+1.1,s.z,{keep:3,far:30,at:()=>({x:s.x,y:s.y+1.1,z:s.z})});return}
 for(const t of A.tanks||[])if(t.alive&&!t.foot&&t.team===P.side&&near(t.pos.x,t.pos.z,70)&&!near(t.pos.x,t.pos.z,8)){ev('road',t.pos.x,t.pos.y+1.5,t.pos.z,{own:t.v&&t.v.name,keep:3,far:80,at:()=>({x:t.pos.x,y:t.pos.y+1.5,z:t.pos.z})});return}}
function update(dt){if(!P.ph)return;if(A.CAM&&A.CAM.on()){const p=A.player;if(!P.ph.off)away(P.ph,true);P.ph.x=p.pos.x;P.ph.z=p.pos.z;P.ph.y=ground(p.pos.x,p.pos.z);P.q.length=0;pollAmb();pollWP();return}move(dt);pollAmb();pollWP();quiet();step();P.lineT-=dt;
 if(P.lineT<=0){const first=!P.saidStart;P.saidStart=true;P.lineT=R(26,45);say(first?'start':P.ph.duck>A.time?'duck':'idle')}}
A.press={get on(){return P.on},get photos(){return P.photos},get ph(){return P.ph},stats:P.stats,force:false,reset,update,tick,warm(){const p=A.player;if(P.on&&P.ph&&p&&p.pos)try{capture(p.pos.x,p.pos.y+1.6,p.pos.z,'bw',{})}catch(e){}},ev,snap,debrief,newspaper:()=>paper(),lab:{fill,caption,develop:(s,f,n,w,h)=>develop(s,f,n,w,h,true),view,print,paper,get map(){return P.map}}};
// ---------- debrief: photos, viewer, front page ----------
function wrap(g,text,x,y,w,lh,max){const words=text.split(' ');let line='',n=0;for(const wd of words){const t=line?line+' '+wd:wd;if(g.measureText(t).width>w&&line){g.fillText(line,x,y+n*lh);n++;line=wd;if(max&&n>=max)return n}else line=t}if(line){g.fillText(line,x,y+n*lh);n++}return n}
function headline(e){const vn=P.era==='vn',M=(P.map||'THE FRONT').toUpperCase(),S=P.stats,win=e&&e.win,mine=A.player&&win===A.player.team;
 if(vn&&S.civPSeen>0)return ['CIVILIANS KILLED IN TANK ACTION NEAR '+M,'Correspondent\'s photographs show villagers among the dead; Army spokesman promises an inquiry'];
 if(vn&&S.civSSeen>0)return ['VILLAGERS SHOT AS PATROL SWEEPS '+M,'Witnesses describe troops firing on civilians; command declines comment'];
 if(win==='draw')return ['DEADLOCK AT '+M,'Both sides dig in after a day of armored fighting'];
 if(mine)return [vn?'ARMOR HOLDS THE LINE AT '+M:'ARMOR SMASHES THROUGH AT '+M,S.kills>0?S.kills+' enemy tank'+(S.kills>1?'s':'')+' knocked out by a single crew, front-line correspondent reports':'Tanks and infantry press the attack, front-line correspondent reports'];
 return [vn?'TANKS PULL BACK NEAR '+M+' AFTER HEAVY FIGHTING':'ARMOR TURNED BACK AT '+M,'Heavy losses as the enemy holds; '+(S.lost?'crews knocked out under fire':'the line wavers')]}
function paper(e,own){const best=own||P.photos.filter(p=>p.canvas&&(p.kind!=='civ'||P.stats.civPSeen>0)).sort((a,b)=>b.score-a.score)[0];const c=document.createElement('canvas');c.width=760;c.height=1000;const g=c.getContext('2d');if(!g||!g.fillRect)return null;
 const vn=P.era==='vn',H=headline(e);g.fillStyle=vn?'#efeadf':'#e9e1cc';g.fillRect(0,0,760,1000);g.fillStyle='#161410';g.textAlign='center';g.textBaseline='alphabetic';
 g.font=vn?'bold 58px Georgia, "Times New Roman", serif':'bold 62px "Old English Text MT", Georgia, "Times New Roman", serif';g.fillText(vn?(P.side==='GER'?'Voice of the Front':'The Saigon Dispatch'):(P.side==='GER'?(A.axis==='JPN'?'戦線新聞':'Die Frontzeitung'):A.allies==='SOV'?'Фронтовая газета':'The Frontline Gazette'),380,82);
 g.fillRect(30,98,700,3);g.fillRect(30,128,700,1);g.font='13px Georgia, serif';g.fillText(dateStr()+'   ·   LATE CITY EDITION   ·   '+(vn?'TEN CENTS':'FIVE CENTS'),380,119);
 let hs=46;g.font='bold 46px "Archivo Narrow", "Arial Narrow", Impact, sans-serif';if(g.measureText(H[0]).width>1380){hs=38;g.font='bold 38px "Archivo Narrow", "Arial Narrow", Impact, sans-serif'}const n=wrap(g,H[0],380,176,690,hs+2,3);g.font='italic 19px Georgia, serif';const y2=176+n*(hs+2);wrap(g,H[1],380,y2,640,23,2);
 let y=y2+44;if(best){const cr=best.canvas._crop||[0,0,best.canvas.width,best.canvas.height];let ih=Math.round(700*cr[3]/cr[2]),iw=700;if(ih>1000-y-190){ih=1000-y-190;iw=Math.round(ih*cr[2]/cr[3])}const ix=380-iw/2;
  try{g.filter='grayscale(1) contrast(1.1)'}catch(x){}g.drawImage(best.canvas,cr[0],cr[1],cr[2],cr[3],ix,y,iw,ih);try{g.filter='none'}catch(x){}g.strokeStyle='#161410';g.lineWidth=1;g.strokeRect(ix+0.5,y+0.5,iw-1,ih-1);y+=ih+22;g.font='italic 15px Georgia, serif';g.textAlign='left';y+=wrap(g,best.cap,30,y,700,19,2)*19+6}
 g.textAlign='left';g.font='14px Georgia, serif';g.fillStyle='#2a261e';const S=P.stats,body=[(P.map||'The front')+', '+dateStr().toLowerCase().replace(/^\w/,c=>c.toUpperCase())+'. —',
  'Armored units went into action today'+(S.kills?' and destroyed '+S.kills+' enemy tanks':'')+'.',S.lost?'Our own tank losses were described as "not light."':'',
  S.wp?'White phosphorus shells were fired on enemy positions.':'',S.nap?'Air strikes dropped napalm along the treeline.':'',S.crash?'At least one aircraft was seen to go down.':'',
  vn&&S.civPSeen?'This correspondent saw villagers killed by fire from an American tank; the dead included women and old men.':'',vn&&S.civSSeen?'Soldiers were seen firing on civilians during the sweep.':'',
  'The men this reporter walked with were tired, filthy, and very young.'].filter(Boolean).join(' ');
 const cw=335,top=y+8;let k=0;const words=body.split(' ');let line='',col=0,yy=top;for(const wd of words){const t=line?line+' '+wd:wd;if(g.measureText(t).width>cw&&line){g.fillText(line,30+col*365,yy);yy+=18;line=wd;if(yy>985){if(col)break;col=1;yy=top}}else line=t;k++}if(line&&yy<=985)g.fillText(line,30+col*365,yy);
 return c}
function saveCanvas(c,name,cap){try{const out=print(c,cap);
  const go=u=>{const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();if(u.startsWith('blob:'))URL.revokeObjectURL(u)},2000)};
  if(out.toBlob)out.toBlob(b=>{if(b)go(URL.createObjectURL(b))},'image/jpeg',0.92);else go(out.toDataURL('image/jpeg',0.92));return out}catch(e){return null}}
// the picture with its caption underneath, as it is saved
function print(c,cap){let out=c;if(cap){out=document.createElement('canvas');out.width=c.width;out.height=c.height+64;const g=out.getContext('2d');const vn=P.era==='vn';g.fillStyle=vn?'#0c0b0a':'#ece5d2';g.fillRect(0,0,out.width,out.height);g.drawImage(c,0,0);
  g.fillStyle=vn?'#e9e3d4':'#2a2418';g.font='italic 17px Georgia, serif';g.textBaseline='top';wrap(g,cap,24,c.height+10,out.width-48,21,2)}return out}
let viewer=null;
function view(c,cap,name){if(!viewer){viewer=document.createElement('div');viewer.id='pview';viewer.className='hide';viewer.innerHTML='<div class="pvbox"><img alt=""><p></p><div class="pvb"><button data-pv="save">SAVE</button><button data-pv="close">CLOSE</button></div></div>';document.body.appendChild(viewer);
  viewer.addEventListener('click',ev2=>{const b=ev2.target.dataset&&ev2.target.dataset.pv;if(b==='close'||ev2.target===viewer)viewer.classList.add('hide');else if(b==='save'&&viewer._c)saveCanvas(viewer._c,viewer._n,viewer._cap)})}
 viewer._c=c;viewer._n=name;viewer._cap=cap;viewer.querySelector('img').src=c.toDataURL('image/jpeg',0.9);viewer.querySelector('p').textContent=cap||'';viewer.classList.remove('hide')}
function debrief(e){const el=document.getElementById('press');if(!el)return;el.innerHTML='';el.classList.add('hide');
 if(A.CAM&&A.CAM.debrief(e,el)){el.classList.remove('hide');const d=el.closest('.debrief');if(d)d.classList.add('haspress');if(!P.photos.length)return}if(!P.on||!P.ph)return;const mine=!!el.firstChild;
 const T1=(A.tanks||[]).filter(t=>t.team===P.side&&!t.foot&&t.alive).sort((a,b)=>Math.hypot(a.pos.x-P.ph.x,a.pos.z-P.ph.z)-Math.hypot(b.pos.x-P.ph.x,b.pos.z-P.ph.z))[0];if(!P.photos.length&&T1&&!P.ph.off)snap('road',T1.pos.x,T1.pos.y+1.5,T1.pos.z,{own:T1.v&&T1.v.name}); // never home without a picture
 darkroom();
 const vn=P.era==='vn',ph=P.photos.filter(p=>p.canvas);el.classList.remove('hide');
 const who=vn?(P.side==='GER'?'Front correspondent':'Combat photographer'):P.side==='GER'?(A.axis==='JPN'?'Army press corps':'PK photographer'):'War correspondent';
 const sec=document.createElement('div');el.appendChild(sec);sec.innerHTML='<div class="dtag">PRESS · '+who.toUpperCase()+' · '+P.photos.length+' EXPOSURE'+(P.photos.length===1?'':'S')+'</div><div class="pthumbs"></div>';const box=sec.querySelector('.pthumbs');
 let np=null;if(!mine)try{np=paper(e)}catch(x){np=null}
 const add=(c,cap,name,cls)=>{const b=document.createElement('button');b.className='pth'+(cls?' '+cls:'');let src='';try{src=c.toDataURL('image/jpeg',0.7)}catch(x){}b.innerHTML='<img alt="">';b.querySelector('img').src=src;b.title=cap||'';b.addEventListener('click',()=>view(c,cap,name));box.appendChild(b)};
 if(np)add(np,headline(e)[0],'front-page.jpg','paper');ph.forEach((p,i)=>add(p.canvas,p.cap,'photo-'+(i+1)+'.jpg'));
 if(!ph.length){const s=document.createElement('p');s.className='pnone';s.textContent=P.photos.length?'The film did not survive the trip back.':'He never got a clear shot this time.';el.appendChild(s)}
 const dbf=el.closest('.debrief');if(dbf)dbf.classList.add('haspress')}
})(window.AH);
