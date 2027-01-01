// Tank radio: the other tanks on your side have call signs and talk to each other and to you. Text log at the bottom left, spoken
// aloud with static and a squelch click around it (SFX.radio). Lines are spoken after the sender's call sign.
window.AH=window.AH||{};
(function(A){
'use strict';
const SIGN={US:['Eagle Six','Eagle One','Eagle Two','Eagle Three','Eagle Four'],GER:['Adler Sechs','Adler Eins','Adler Zwei','Adler Drei','Adler Vier'],UK:['Sunray','Baker One','Baker Two','Baker Three','Baker Four'],SOV:['Сокол-шесть','Сокол-один','Сокол-два','Сокол-три','Сокол-четыре']}; // by slot; 0 is the player. UK: British side (team 'US', A.allies==='UK')
// about: {x} is the tank talked about. The rest are said by the tank they happen to
const L={US:{
 down:['{x} is down!','We lost {x}! Goddamn it!','{x} is burning!'],
 xhit:['{x} is hit!'],
 leaddown:['Eagle Six is down! Six is down!','Shit, they got Six!'],
 hit:["We're hit! Still in it!","Fuck, we're taking hits over here!","Son of a bitch, that one hurt!","We're hit! Where the hell is he?!"],
 track:["Track's blown off! We're stuck!","We're not moving, track's gone! Cover us!"],
 fire:["We're on fire! We're on fire!","Fire! Oh shit, we got a fire!"],
 low:["One more and we're done for!","We can't take much more of this shit!"],
 kill:['Got one! Scratch that bastard.','Target down. Moving on.','That fucker is cooked.','One less asshole in the world.'],
 contact:['Contact.','Eyes on enemy armor.'],
 back:['Back in the fight.','Fresh tank, same old shit. Rolling up.'],
 cap:["Point's ours.","We got the point. Somebody plant a goddamn flag."],
 lost:['They took the point back!','We just lost a point. Wake up, people!'],
 nice:['Nice shooting, Six.','Goddamn, Six, save some for us.','Hell of a shot, Six.'],
 warn:['Six, get the hell out of there!',"Six, you're smoking! Pull back!"],
 alone:["Where the hell is everybody? I'm on my own out here!"],
 chat:[['Anybody got a cigarette?',"You're sitting on two hundred gallons of gas, dumbass."],["How's it look over there?",'Like hedges. Lots of goddamn hedges.'],['Who the hell is snoring on the radio?',"That's my engine, asshole."],['Keep your spacing, people.',"I'd love to. There's a cow in my spacing."],
  ['Radio check.','Loud and ugly.'],['My gunner says he can hit a chicken at a thousand yards.','Your gunner missed a church.'],['Anybody else smell that?','My loader had the beans.'],['When this is over, beers are on me.',"You said that in Sicily, you cheap bastard."],['I think we took a wrong turn.',"You're the lead tank, you idiot."],['Stay sharp. I got a bad feeling.','You always got a bad feeling.']]
},UK:{ // British tank net (A.allies==='UK'): stiff upper lip, mild swearing, tea
 down:['{x} has brewed up!','{x} is gone. Bloody hell.','We have lost {x}. Poor sods.','{x} is burning! Damn and blast!','Good Lord, {x} just went up!','Blimey, {x} has had it! Crew bailing out!'],
 xhit:['{x} has been hit!','{x} is taking a pasting!','{x} is hit! Hang on, old boy!','{x} has taken one! Still moving, just!'],
 leaddown:['Sunray is down! Sunray is down!','Good God, they have got Sunray!','Sunray has brewed up! Who has command?','Bloody hell, Sunray is gone!'],
 hit:["We're hit! Still running, just about.","Taking a frightful hammering over here!","Bloody hell, that one rang the bell!","Hit! Where the devil is he?","Blast! We have been hit! Carrying on.","Crikey, that one went straight through the tool box!","We have been hit! The kettle has had it!","Strewth, they've got our range over here!"],
 track:["Track's off! We're stuck fast!","Can't move, track's gone! Cover us, there's good chaps!","Thrown a track! We will be a while, I'm afraid!","Track gone, sitting duck here! Bit of help, chaps!"],
 fire:["We're on fire! Out, out, out!","Fire! Fetch the extinguisher, quick sharp!","We are brewing up! Bailing out if it spreads!","Fire on the engine deck! Bloody hell!"],
 low:["One more of those and we're done for!","She can't take much more, I'm afraid!","We are in rather a bad way over here!","Held together with string and prayer, this one!"],
 kill:['Got him! Jolly good.','Target destroyed. Splendid.','He has brewed up. Next one, please.','That one is well and truly cooked.','Knocked him for six!','Bob is your uncle. He is done.','He will not be needing his tea.'],
 contact:['Contact.','Enemy armour spotted.','Eyes front, enemy tank.','Visitors, chaps.'],
 back:['Back in the fight, fresh tin can.','New tank, same old war. Coming up.','Right then, back again. Did I miss anything?','Back in the fray. Kettle is already on.','Rejoining. They tell me to try not to lose this one.'],
 cap:["Objective taken. Rather good, that.","Point is ours. Somebody put the kettle on.","Point taken. Jolly good show, all.","Objective secured. Tea and medals all round.","Flag is up. Well, figuratively speaking."],
 lost:['We have lost a point. Wake up, chaps!','Point lost! Get back in there, chaps!'],
 nice:['Good shooting, Sunray.','I say, Sunray, leave some for the rest of us.','Cracking shot, Sunray.','Smashing shot, Sunray!','Well shot, sir. Quite the marksman.','Blimey, Sunray, you are on form today.'],
 warn:['Sunray, get out of there!',"Sunray, you're smoking! Pull back, old boy!",'Sunray, you are taking a beating! Back off!','Sunray, pull back, for heaven\'s sake!'],
 alone:["Hello? Anyone? I seem to be the only one left out here.","Just me, then, is it? Righto. Stiff upper lip.","Hello? Hello? Is anyone there? Oh, bother."],
 chat:[['Anyone for a brew?','The Benghazi burner is going, ten minutes.'],['Radio check.','Strength five. Sadly.'],['How is it looking your side?','Apples. Endless bloody apples.'],
  ['Who is humming on the net?','That is my engine, you clot.'],['Keep your spacing, chaps.','Easier said than done, there is a cow in the way.'],['Lovely day for it.','If you like rain, mud and Germans.'],
  ['My gunner reckons he can hit a teacup at a thousand yards.','Your gunner missed a windmill.'],['Anyone got a spare biscuit?','Only the hard tack. It is mostly gravel.'],
  ['Is this the right way to Arnhem?','Couldn\'t say, old chap. The map is mostly fog.'],['Fancy a game of cards after?','Only if you pay me the ten bob you owe me.'],
  ['Steady on, Baker Two, you nearly ran me over.','Terribly sorry. Thought you were a hedge.'],['When this is over, the pints are on me.','You said that in Normandy, you tight old sod.'],
  ['Has anyone seen my loader\'s teapot?','He is sitting on it. He says it is warmer.'],['Pip pip, Baker One.','Pip pip. Cheerio. Tally-ho. Do stop it.'],
  ['My driver is from Yorkshire. I understand one word in four.','Lucky you. Mine is from Glasgow.'],['What is for supper tonight?','Bully beef. It is always bully beef.'],
  ['Crikey, is that rain again?','Of course it is. We are British. It follows us.'],['Any news from home?','Mother says the hens are laying. Splendid.'],
  ['Who left the hatch open?','Whoever it was, my tea is now soup.'],
  ['Keep an eye on that church tower.','Righto. If it waves at us, I shall wave back.'],['Fuel check, chaps.','Half a tank. And half a biscuit.']]

},SOV:{ // Soviet tank net (A.allies==='SOV'), Russian only
 down:['{x} подбит!','{x} горит! Твою мать!','Потеряли {x}!'],
 xhit:['{x} получил попадание!','{x} под огнём!','{x} подбит, но идёт!'],
 leaddown:['Сокол-шесть подбит! Сокол-шесть подбит!','Командира подбили!','Сокол-шесть горит! Кто принимает командование?'],
 hit:['Попадание! Пока идём.','По нам лупят!','Твою мать, всё звенит!','Получили! Где он, гад?'],
 track:['Гусеницу сорвало! Стоим!','Разбили ходовую! Не можем двигаться!'],
 fire:['Горим! Горим!','Пожар в моторном! Тушим!'],
 low:['Ещё одно попадание, и нам конец!','Машина еле держится!'],
 kill:['Цель уничтожена. Следующая.','Готов, гад! Горит!','Фашист подбит.'],
 contact:['Противник.','Вижу противника.','Внимание, танки.'],
 back:['Снова в бою.','Новая машина. Иду к вам.'],
 cap:['Точка наша.','Взяли точку. Закрепляемся.'],
 lost:['Чёрт, потеряли точку!','Точку отдали! Назад её!'],
 nice:['Хороший выстрел, Шестой.','Молодец, Шестой!'],
 warn:['Шестой, назад! Быстро!','Шестой, ты на открытом месте!'],
 alone:['Есть кто живой? Приём!','Отзовитесь! Кто-нибудь!'],
 chat:[['Проверка связи.','Слышу хорошо. К сожалению.'],['У кого махорка осталась?','Последнюю на прошлой неделе выкурили.'],['Мотор опять стучит.','Это дизель. Он всегда стучит.'],
  ['Кухня сегодня приедет?','Если немцы её не съели.'],['Письмо из дома пришло?','Мать пишет, корова отелилась.'],['Не дави мне на корму, Второй.','Извини. Думал, ты сарай.'],
  ['Сто граммов дадут после боя?','Если доживёшь.'],['Держи дистанцию.','Держу. Тут грязь по башню.'],['Как у вас там?','Грязь. Опять грязь.'],['До Берлина далеко?','Далеко. Заводи.']]
},GER:{
 down:['{x} ist ausgefallen!','{x} brennt! Scheiße!'],xhit:['{x} ist getroffen!'],leaddown:['Adler Sechs ist ausgefallen!','Scheiße, die haben Sechs erwischt!'],
 hit:['Treffer! Wir sind getroffen!','Scheiße, die treffen uns!'],track:['Kette ist weg! Wir sitzen fest!'],fire:['Feuer! Wir brennen!'],low:['Noch ein Treffer und wir sind kaputt!'],
 kill:['Feind vernichtet. Nächster.','Erwischt! Der ist kaputt.'],contact:['Feindberührung.'],back:['Wieder im Gefecht.'],cap:['Der Punkt gehört uns.'],lost:['Verdammt, wir haben einen Punkt verloren!'],
 nice:['Guter Schuss, Sechs.'],warn:['Sechs, zurück! Los!'],alone:['Ist da draußen noch jemand? Hallo?'],
 chat:[['Funkprobe.','Laut und klar, leider.'],['Wer hat in meiner Hecke geparkt?','Das ist meine Hecke, du Idiot.'],['Noch Kaffee übrig?','Das war nie Kaffee.'],['Mein Motor macht ein Geräusch.','Es ist ein Panther. Das ist normal.'],['Wie sieht es bei euch aus?','Hecken. Verdammt viele Hecken.'],['Abstand halten, Männer.','Gerne. Da steht eine Kuh in meinem Abstand.']]
}};
// More for the four busiest reports. Lines without a clip stay silent as long as the side's voice pack is loaded; clips: radio-lines-new.md
const MORE={"US":{"xhit":["{x}! You're hit! Talk to me!","{x}! That one went right into you! You still with us?","{x}! They're chewing you up! Get behind something!","{x}! You're taking hits! Back up, back up!","{x}! Saw that one hit you! You good?","{x}! They got your range! Move your ass!"],"hit":["Taking fire! Anybody see him?!","That one rang our bell! Still rolling!","Jesus! That came right through the front!","Hit again! Somebody get this bastard off us!","We're hit! Everybody's breathing, keep going!","He's got us zeroed! Backing up!","Took one in the side! We're still in it!","Holy shit, that one hurt! Keep her moving!"],"contact":["Tank! Tank out front.","Enemy armor, moving.","Got one in my sights.","Heads up, we got company.","I see him. Enemy tank.","Trouble up ahead."],"down":["{x}! Get out! Get out of there!","{x}! Answer me! Ah, shit, they're gone!","One of ours just blew! Oh, Jesus!","There goes one of ours! Anybody see hatches open?","That was one of ours! Goddamn it!","We just lost a tank! Watch that angle!"]},"GER":{"xhit":["{x}! Du hast einen abgekriegt! Lebt ihr noch?","{x}! Die schießen sich auf dich ein! Weg da!","{x}! Treffer bei dir! Melde dich!","{x}! Zurück, zurück! Die haben dich!","{x}! Das war ein Volltreffer! Alles klar bei euch?","{x}! Fahr in Deckung, verdammt!"],"hit":["Das ging voll in die Front! Wir fahren noch!","Schon wieder einer! Wo steht der Hund?!","Treffer! Alle leben noch, weiter!","Verdammt, der hat uns im Visier!","Mir klingeln die Ohren! Der saß!","Das hat gesessen! Weiterfahren, weiterfahren!","Treffer in die Seite! Wir gehen zurück!","Wir kassieren hier ordentlich! Wer sieht ihn?!"],"contact":["Panzer voraus.","Feindpanzer in Sicht.","Achtung, da kommt einer.","Ich habe einen im Visier.","Wir kriegen Besuch.","Da vorne bewegt sich was."],"down":["{x}! Raus da! Raus aus dem Kasten!","{x}! Antworte! Verdammt, die sind weg!","Einer von uns ist hochgegangen! Mein Gott!","Wir haben einen verloren! Verdammt!","Einer von uns steht und qualmt! Sieht jemand die Besatzung?","Die haben einen von uns abgeschossen! Passt auf die Flanke auf!"]}};
for(const sd in MORE)for(const k in MORE[sd])L[sd][k].push(...MORE[sd][k]);
const POINTS=['Near point A.','Near point B.','Near point C.'],POINTS_DE=['Bei Punkt A.','Bei Punkt B.','Bei Punkt C.'],POINTS_RU=['У точки А.','У точки Б.','У точки В.'];
const SHOUT={tkhit:1,tk1:1,tk2:1,down:1,xhit:1,leaddown:1,hit:1,track:1,fire:1,low:1,warn:1,alone:1,lost:1};
const PRIO={tkhit:2,tk1:2,tk2:2,down:3,leaddown:3,fire:2,track:2,hit:2,low:2,warn:2,xhit:2,contact:1,alone:1},GAP={tkhit:8,tk1:9,tk2:9,hit:14,xhit:14,contact:14,kill:10,down:6,cap:8,back:12,nice:12,warn:25,low:20,alone:60,track:12,fire:10};
// The same report again and again (Kevin's player feedback: lines "recycle pretty quickly"): the pause before a kind of report comes back grows with how often it was said in the last
// 90 s, and one line never returns within AGAIN seconds. When every line this tank could say was just heard, the net stays silent. A hit on you or on a mate counts as one kind
// reports that may come again in a round once every line for them was heard; all others are then left unsaid
const MUST={warn:1,contact:1,tkhit:1,tk1:1,tk2:1,alone:1};
const AGAIN={tkhit:25,tk1:25,tk2:25,hit:90,xhit:90,contact:75,kill:75,back:90,down:50,track:75,fire:60,low:60,nice:75,warn:45,cap:45,lost:45,leaddown:40,alone:60},KIND=k=>k==='xhit'?'hit':k;
let heard={},times={};
let q=[],cur=null,t=0,last={},bag={},seen=[],chatT=25,scanT=0,side='US',box=null,reply=null;
const lk=()=>side==='US'&&A.era==='vn'&&A.allies==='AUS'&&L.AUS?'AUS':side==='US'&&A.era!=='vn'&&(A.allies==='UK'||A.allies==='SOV')?A.allies:side; // line set: 'UK' / 'SOV' for the British or Soviet side
// has the generated voice of tank o a clip of this text? null when this side has no pack loaded
const rpack=()=>A.vo&&A.vo.packs&&A.vo.packs[lk().toLowerCase()+'_radio']||null;
// two recorded voices on the net. Each tank keeps its own; the crew that takes a lost tank's place has the other one
const rvOf=new WeakMap(),rvAt={},rv=o=>{let v=rvOf.get(o);if(v===undefined){const k=(o.team||'')+(o.slot||0);v=rvAt[k]=k in rvAt?1-rvAt[k]:(o.slot||0)%2;rvOf.set(o,v)}return v};
// "Eagle Two! You're smoking!" may also be two clips, the name and the rest, so one recording serves every tank
const parts=(o,x)=>{const p=rpack(),k='R'+rv(o)+'|';if(!p)return null;if(p[k+x])return [x];const n=/^((?:Eagle|Adler) \S+!) (.+)$/.exec(x);return n&&p[k+n[1]]&&p[k+n[2]]?[n[1],n[2]]:null};
const clipOf=(o,x)=>rpack()?!!parts(o,x):null;
// ok(line): only lines this speaker has a clip for, as long as there is one
const pick=(k,a,ok)=>{if(A.pacLines)a=A.pacLines(side,k,a);a=A.clean.list(a);if(ok)a=a.filter(ok);return A.fresh.choose(a,MUST[k]?0:undefined)};
const mates=()=>A.tanks.filter(o=>o.team===side&&!o.isPlayer&&o.alive);
const rs=o=>{const n=o.slot||0;return n>4?1+(n-1)%4:n};
const sign=o=>SIGN[lk()][rs(o)]||SIGN[lk()][0];
function push(o,kind,text,vo,hot){if(q.length>4){q.sort((a,b)=>b.p-a.p);q.pop()}q.push({slot:rs(o),rv:rv(o),kind,text,vo,p:PRIO[kind]||0,at:t,shout:!!SHOUT[kind],hot:!!hot,sc:!!(A.underFire&&A.underFire(o))});q.sort((a,b)=>b.p-a.p||a.at-b.at)}
// kind, the tank it is about, and extras
function event(kind,o,d){side=A.playerTeam||'US';if((A.era==='vn'||A.axis==='JPN')&&side==='GER')return false;// NVA tanks: no radio chatter yet (no Vietnamese radio lines)
 const S=L[lk()],m=mates(),g=KIND(kind),tm=times[g]=(times[g]||[]).filter(x=>t-x<90);if(tm.length&&t-tm[tm.length-1]<(GAP[kind]||0)*Math.max(1,tm.length))return kind==='contact'&&tm.length>1?null:false; // null: heard enough of these, let it go
 // who can say it: the tank itself, or for news about another tank (or you) any mate, nearest first
 let who=[o];if(kind==='down'||kind==='xhit'||!o||o.isPlayer||!o.alive){const p=(o||A.player).pos;who=m.filter(x=>x!==o).sort((a,b)=>a.pos.distanceTo(p)-b.pos.distanceTo(p));if(!who.length)return false}
 // under fire: small reports go to a tank that is not being shot at, or wait; a contact or a kill is said faster and higher
 let hot=!SHOUT[kind]&&!!(A.underFire&&A.underFire(who[0]));if(hot&&(kind==='nice'||kind==='cap'||kind==='back')){who=m.filter(x=>!A.underFire(x));if(!who.length||kind==='back')return false;hot=false}
 const nm=o?sign(o):'',full=x=>{x=x.replace('{x}',nm);return d&&d.veh?x.replace(/\.$/,','):x},id=x=>lk()+g+x,all=A.clean.list(A.pacLines?A.pacLines(side,kind,S[kind]):S[kind]),voiced=!!rpack()&&all.some(x=>m.some(w=>clipOf(w,full(x))));
 const by=x=>voiced?who.find(w=>clipOf(w,full(x))):who[0],fresh=x=>!!by(x)&&(!A.fresh.used(x)||!!MUST[kind]&&t-(heard[id(x)]??-999)>=(AGAIN[kind]||0));if(!all.some(fresh))return null;
 if(!MUST[kind]&&!A.fresh.pace('net '+g,all))return null;A.fresh.said('net '+g);
 let s=pick(kind,S[kind],fresh);if(!s)return null;heard[id(s)]=t;tm.push(t);last[kind]=t;who=by(s);s=s.replace('{x}',nm);
 let vo=null;if(d&&d.veh){const pt=d.point!=null?(side==='GER'?POINTS_DE:lk()==='SOV'?POINTS_RU:POINTS)[d.point]:'';vo=[s.replace(/\.$/,',').trim(),d.veh+'.'].concat(pt?[pt]:[]);s=s.replace(/\.$/,', ')+d.veh+'. '+pt}else if(voiced)vo=parts(who,s);push(who,kind,s.trim(),vo,hot);return true} // vo: the pieces of a generated clip (vopack.js)
function say(m){if(!A.clean.ok(m.text))return;cur=m;const name=SIGN[lk()][m.slot],voice=Math.random()<0.65&&!/^(Eagle|Brumby|Adler|Sunray|Baker|Сокол)/.test(m.text);m.dur=Math.max(1.6,m.text.split(' ').length/2.6+(voice?0.9:0.3));m.end=t+m.dur;show(name,m);
 const stop=window.SFX&&SFX.radio?SFX.radio(m.dur,'net',A.voiceVol?A.voiceVol('radio'):undefined):null;let spoke=false;
 // a generated clip in this tank's voice (two voices on the net, by slot); else the phone's own voice below
 try{if(A.vo&&A.voiceOn&&A.voiceOn()&&SFX.voice){const k='R'+(m.rv===undefined?(m.slot||0)%2:m.rv)+'|',rp=lk().toLowerCase()+'_radio',kp=k.replace('|','!|'),tx=(m.vo||[m.text]).map(x=>m.sc&&A.vo.has(rp,kp+x)?kp+x:k+x),c=(voice?A.vo.clips(rp,[k+name+(m.shout?'!':',')].concat(tx)):null)||A.vo.clips(rp,tx)||(m.vo&&A.vo.has(rp,tx[0])?A.vo.clips(rp,tx.filter(x=>A.vo.has(rp,x))):null); // a vehicle without a clip is left out of the spoken line
  const vol=A.voiceVol('radio');if(c&&vol>0){SFX.duck('radio',0.32);const st=A.vo.play(c,vol,()=>{SFX.duck('radio',null);if(cur===m)m.end=Math.min(m.end,t+0.05);if(stop)stop()},stop||true,m.hot&&!tx.some(x=>x[2]==='!')?1.12:1);if(st){m.end=t+m.dur*1.8;spoke=true}else SFX.duck('radio',null)}}}catch(e){}
 if(!spoke&&!(/^tk/.test(m.kind)&&rpack()))try{const ss=window.speechSynthesis;if(ss&&A.voiceOn&&A.voiceOn()&&!ss.speaking&&!ss.pending&&typeof SpeechSynthesisUtterance==='function'){const u=new SpeechSynthesisUtterance((voice?name+(m.shout?'! ':', '):'')+m.text),all=ss.getVoices()||[],ger=side==='GER',ru=lk()==='SOV',v=all.filter(x=>(ger?/^de/i:ru?/^ru/i:/^en/i).test(x.lang)),uk=lk()==='UK',pref=v.filter(x=>ger?/DE/i.test(x.lang):ru?/RU/i.test(x.lang):uk?/GB/i.test(x.lang):/US/i.test(x.lang)),V=pref.length?pref:v;
  if(!V.length&&(ger||ru)&&all.length)throw 0; // never German or Russian in an English voice
  if(V.length){u.voice=V[(m.slot+1)%V.length];u.lang=u.voice.lang}else u.lang=ger?'de-DE':ru?'ru-RU':uk?'en-GB':'en-US';u.pitch=[0.95,0.75,1.0,0.85,0.9][m.slot];u.rate=m.shout?1.3:1.1;u.volume=A.voiceVol('radio');
  let off=0;const duck=on=>{clearTimeout(off);SFX.duck('radio',on&&u.volume>0?0.32:null);if(on)off=setTimeout(()=>duck(false),9000)};u.onstart=()=>duck(true);
  u.onend=u.onerror=()=>{duck(false);if(cur===m)m.end=Math.min(m.end,t+0.05);if(stop)stop()};m.end=t+m.dur*1.8;ss.speak(u);spoke=true}}catch(e){}
 if(!spoke&&stop)setTimeout(stop,m.dur*1000)}
function show(name,m){box=box||document.getElementById('radio');if(!box)return;const d=document.createElement('div'),b=document.createElement('b');if(m.shout)d.className='hot';b.textContent=name+':';d.append(b,' '+m.text);d._t=t;box.append(d);while(box.children.length>4)box.firstChild.remove();
 const p=document.getElementById('panel'),touch=document.body.classList.contains('touch');box.style.bottom=touch||!p?'10px':Math.round(innerHeight-p.getBoundingClientRect().top+8)+'px'}
function update(dt){t+=dt;side=A.playerTeam||'US';if((A.era==='vn'||A.axis==='JPN')&&side==='GER')return;
 if(box)for(const d of[...box.children])if(t-d._t>9)d.remove();else d.style.opacity=t-d._t>8?9-(t-d._t):1;
 if(cur&&t>=cur.end){cur=null;last.any=t}
 q=q.filter(m=>t-m.at<(m.p>1?9:6));
 if(!cur&&q.length&&t-(last.any||-9)>0.7){const m=q[0],talk=A.callouts&&A.callouts.busy();if(!talk||(m.p>1&&t-m.at>2.5)){q.shift();say(m)}}
 if((scanT-=dt)>0)return;scanT=0.5;
 A.tanks.forEach((o,i)=>{if(o.team!==side||o.isPlayer)return;const s=seen[i];if(s&&s.o!==o&&o.alive)event('back',o);
  if(!s||s.o!==o){seen[i]={o,tr:o.hp.track>0,low:false,fi:false};return}if(!o.alive)return;
  const tr=o.hp.track>0,low=o.hp.hull<o.v.hp.hull*0.3,fi=!!o.engineFire;if(s.tr&&!tr)event('track',o);if(!s.fi&&fi)event('fire',o);if(!s.low&&low)event('low',o);s.tr=tr;s.low=low;s.fi=fi;
  const g=o.bot&&o.bot.target;if(g&&g.alive&&!g._called&&t>6){const P=A.M.points;let bi=null,bd=90;P.forEach((p,k)=>{const d=Math.hypot(p.x-g.pos.x,p.z-g.pos.z);if(d<bd&&k<3){bd=d;bi=k}});
   if(event('contact',o,{veh:A.callouts&&A.callouts.vehName?A.callouts.vehName(g.v.name,lk()==='SOV'?'SOV':side)[0]:g.v.name,point:bi})!==false)g._called=true}});
 const m=mates();if(m.length===1&&A.player.alive===false)event('alone',m[0]);
 if((chatT-=0.5)<=0){chatT=22+Math.random()*25;const calm=m.filter(o=>!(o.bot&&o.bot.target)&&!(A.underFire&&A.underFire(o)));if(!q.length&&!cur&&calm.length>1){calm.sort(()=>Math.random()-0.5);const C=L[lk()].chat,two=(x,y)=>c=>clipOf(x,c[0])&&clipOf(y,c[1]);let y=calm[1];if(rpack()&&!C.some(two(calm[0],y)))y=calm.find(o=>o!==calm[0]&&C.some(two(calm[0],o))); // asker and answer in two different voices
  if(y){const ok2=two(calm[0],y),c=A.clean.list(C).filter(x=>(!rpack()||ok2(x))&&!x.some(A.fresh.used)).sort(()=>Math.random()-0.5)[0];if(!c)return;c.forEach(A.fresh.mark);push(calm[0],'chat',c[0]);q[q.length-1].at=t+0;reply={at:t+4.5,o:y,s:c[1]}}}}
 if(reply&&t>reply.at&&!cur){if(reply.o.alive&&!q.some(x=>x.p>1)&&!(A.underFire&&A.underFire(reply.o)))push(reply.o,'chat',reply.s);reply=null}}
function reset(){q=[];cur=null;reply=null;last={};heard={};times={};seen=[];t=0;chatT=18+Math.random()*10;box=document.getElementById('radio');if(box)box.textContent=''}
// the switch was turned off: curses leave the log and the queue
function hush(){q=q.filter(m=>A.clean.ok(m.text));if(reply&&!A.clean.ok(reply.s))reply=null;if(box)for(const d of[...box.children])if(!A.clean.ok(d.textContent))d.remove()}
A.radio={hush,event,update,reset,lines:L,signs:SIGN,points:POINTS,pointsDe:POINTS_DE,_state:()=>({q,cur,t})};
})(window.AH);
