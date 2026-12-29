// Team killing. The more of your own side you kill, the angrier your crew, the tank net and the soldiers near you get (Kevin, Dec 29).
// Anger: a man counts 1, a tank 3, and it cools by 1 every 45 s without another. Four levels: 1 shocked, 2 angry, 3 furious, 4 done with you. One incident never climbs more than one level,
// so a single bad shell into a crowd is not the end of the world. Men killed within half a second of each other are one incident.
// Lines are text for now. A line that has a recording plays it, the others only show (callouts.js and radio.js mute them); a new clip under the same text in vo/*.js is used by itself.
// Hooks: wraps A.kill, A.killInf, A.onReport, A.startMatch, A.updateChatter, and holds back the lines that would be wrong ("They got one of ours!" when it was you).
// Load after names.js. API: A.tk = {score, level, kills, lines, stats, cfg}. Test: build/team-kill/test.
window.AH=window.AH||{};
(function(A){'use strict';
const cfg={man:1,tank:3,at:[1,4,9,18],cool:45,join:0.5,gap:5,near:60,tankNear:0.6};
// crew: 'R|text', and ^English for the subtitle. One list per level
const CREW={
US:[["C|That was one of ours. Goddamn it.","L|Jesus. That's a mess.","G|Oh no. That was our guy.","D|Stop! He was with us!"],
 ["C|That's another one of ours! Look before you shoot!","L|What the hell are you doing? They're on our side!","D|They wear the same uniform as us! Open your eyes!","G|Wrong side! We're killing the wrong side!"],
 ["C|Stop killing our own men! That's an order!","L|I'm loading these for the enemy, asshole! The enemy!","D|Are you out of your fucking mind?!","G|Whose side are you on?!"],
 ["C|I'm writing all of this down. Every last one.","L|Load it yourself, you murdering son of a bitch.","D|Next stop's the stockade, you bastard.","G|The enemy ought to pin a medal on you."]],
VUS:[["L|Man, what the fuck was that?","C|Check fire! That was ours!","G|Oh man. Oh man, that was our guy.","D|That was a friendly, man."],
 ["C|That's another one of ours! Look before you shoot!","L|What the hell, man? They're on our side!","D|Wrong way! The enemy's the other way!","G|That's not Charlie! That's us!"],
 ["C|Cease fire on our own people! That's an order!","L|Quit killing our guys, you crazy bastard!","D|You're doing their job for them, man!","G|What the fuck is wrong with you?!"],
 ["C|This is going in my report. All of it.","L|I ain't loading one more round for you.","D|I'm sleeping outside the tank tonight.","G|Somebody get this asshole off the gun."]],
UK:[["C|Good Lord. That was one of ours.","G|Oh no. That was one of our lads.","L|Bloody hell, that was ours!","D|Steady on! He was with us!"],
 ["C|That's another of ours! Do look before you fire!","L|Wrong lot! That's the wrong bloody lot!","D|They've got the same hats as us, for heaven's sake!","G|That's our own side again!"],
 ["C|Stop killing our own men! That is an order!","L|What the bloody hell is wrong with you?!","D|Whose side are you on?!","G|They'll lock up the lot of us for this, you mad sod!"],
 ["C|There will be a court martial. I shall bring biscuits.","L|No more shells. And no more tea. Not for you.","D|I've driven for some bastards. You're the worst.","G|I'd ask for a transfer, if there was anyone left to ask."]],
AUS:[["C|Check your fire. Check your bloody fire.","L|What the fuck did you just do?","D|Mate. That was one of ours.","G|Oh no. That was our bloke."],
 ["C|That's another of ours! Open your eyes!","L|Wrong blokes, mate! Wrong blokes!","D|Stop shooting! For God's sake, stop!","G|They're ours, you bloody galah!"],
 ["C|Stop killing our own blokes! That's an order!","L|What the fuck is wrong with you?!","D|Whose side are you on, mate?!","G|You've got more of ours than they have, you mad bastard!"],
 ["C|That's it. You're on report till you're ninety.","L|Load your own bloody gun.","D|You can walk home, mate.","G|Nobody's ever buying you a beer again."]],
GER:[["C|Das war einer von uns!^That was one of ours!","G|Oh nein. Das war unser Mann.^Oh no. That was our man.","L|Scheiße, das war einer von uns!^Shit, that was one of ours!","D|Halt! Der gehörte zu uns!^Stop! He was with us!"],
 ["C|Schon wieder einer von uns! Erst hinsehen, dann schießen!^Another one of ours! Look first, then shoot!","L|Falsche Seite! Das sind unsere Leute!^Wrong side! Those are our people!","D|Verdammt, die tragen unsere Uniform!^Damn it, they're wearing our uniform!","G|Das sind Kameraden, du Idiot!^Those are our comrades, you idiot!"],
 ["C|Hör auf, unsere Leute umzubringen! Das ist ein Befehl!^Stop killing our men! That's an order!","L|Bist du völlig verrückt geworden?!^Have you gone completely crazy?!","D|Auf welcher Seite stehst du eigentlich?!^Whose side are you on, anyway?!","G|Das ist die falsche Seite, du Arschloch!^That's the wrong side, you asshole!"],
 ["C|Das kommt in den Bericht. Jeder einzelne.^This goes in the report. Every single one.","L|Lade dein verdammtes Geschütz selbst.^Load your damn gun yourself.","D|Ab morgen gehst du zu Fuß.^From tomorrow, you walk.","G|Der Feind schickt dir bestimmt einen Orden.^I'm sure the enemy will send you a medal."]],
SOV:[["C|Это был свой!^That was one of ours!","G|Ох, нет. Это же наш.^Oh no. That's one of ours.","L|Чёрт, по своим попали!^Damn, we hit our own!","D|Стой! Он же с нами!^Stop! He's with us!"],
 ["C|Опять свой! Смотри, куда стреляешь!^One of ours again! Look where you're shooting!","L|Не туда! Там наши!^Not there! Those are ours!","D|Форма же наша, глаза разуй!^That's our uniform, open your eyes!","G|Ты по своим бьёшь, сволочь!^You're hitting our own, you bastard!"],
 ["C|Прекратить огонь по своим! Это приказ!^Cease fire on our own men! That's an order!","L|Ты что, совсем с ума сошёл?!^Have you gone completely mad?!","D|Ты вообще за кого воюешь?!^Whose side are you fighting on?!","G|Хватит наших убивать, гад!^Stop killing our men, you bastard!"],
 ["C|Всё пойдёт в рапорт. До последнего.^It all goes in the report. Down to the last one.","L|Сам заряжай. Я тебе больше не помощник.^Load it yourself. I'm done helping you.","D|Дальше пойдёшь пешком.^You're walking from here.","G|Тебе враг медаль должен, мать твою.^The enemy owes you a medal, damn you."]],
NVA:[["C|Bắn nhầm quân ta rồi!","G|Thôi rồi, người của mình mà!","L|Trời ơi, quân mình đấy!","D|Dừng lại! Họ là phe ta!"],
 ["C|Lại trúng quân ta! Nhìn kỹ rồi hãy bắn!","L|Sai hướng rồi! Đó là đồng đội!","D|Họ mặc quân phục của ta mà!","G|Mẹ kiếp, lại bắn đồng đội!"],
 ["C|Ngừng bắn vào quân ta! Đây là mệnh lệnh!","L|Cậu điên rồi à?!","D|Cậu đánh cho bên nào vậy?!","G|Đừng giết anh em nữa, đồ khốn!"],
 ["C|Tôi sẽ báo cáo hết. Không sót một ai.","L|Tự nạp đạn đi. Tôi không giúp nữa.","D|Từ mai cậu đi bộ.","G|Địch phải tặng huân chương cho cậu đấy."]],
JPN:[["C|今のは味方だ！^That was one of ours!","G|しまった、味方に当たった。^Oh no, we hit our own.","L|くそ、味方だぞ！^Damn it, that's our side!","D|待て！あれは味方だ！^Wait! That's our side!"],
 ["C|また味方だ！よく見て撃て！^One of ours again! Look before you shoot!","L|そっちじゃない！味方だ！^Not that way! They're ours!","D|同じ軍服が見えないのか！^Can't you see it's the same uniform?!","G|また味方を撃ったのか、くそ！^You shot our own again, damn it!"],
 ["C|味方を殺すな！これは命令だ！^Stop killing our own men! That's an order!","L|気でも狂ったのか！^Have you gone mad?!","D|お前はどっちの味方だ！^Whose side are you on?!","G|いい加減にしろ、この野郎！^Enough already, you bastard!"],
 ["C|全部報告する。一人残らずだ。^I'm reporting all of it. Every last man.","L|弾は自分で込めろ。^Load your own shells.","D|明日からは歩け。^From tomorrow, you walk.","G|敵から勲章が来るぞ。^The enemy will send you a medal."]]};
// the tank net: you hit a mate and he is still alive (he says it himself); a mate or a man is dead; it goes on and on
const NET={
US:[["Six! Check your fire! That's us!","Goddamn it, Six, that was you!","Six, we're on your side!"],["Six, that was one of ours!","Eagle Six, check your targets!","What the hell, Six? Those are our people!"],["Six, cease fire! You're killing our own men!","Everybody stay out of Six's way!","Eagle Six has lost his fucking mind!"]],
UK:[["Sunray! Check your fire! That's us!","Bloody hell, Sunray, that was you!","Sunray, we are on your side, old boy!"],["Sunray, that was one of ours!","Sunray, do check your targets!","I say, Sunray, wrong bloody side!"],["Sunray, cease fire! Those are our own men!","All stations, keep well clear of Sunray!","Sunray has gone stark raving mad!"]],
AUS:[["Six! Check your fire! That's us!","Bloody hell, Six, that was you!","Six, we're on your side, mate!"],["Six, that was one of ours!","Brumby Six, check your targets!","Wrong bloody side, Six!"],["Six, cease fire! You're killing our own blokes!","Everyone keep clear of Six!","Six has gone fucking troppo!"]],
GER:[["Sechs! Nicht schießen! Das sind wir!","Verdammt, Sechs, das warst du!","Sechs, wir sind auf deiner Seite!"],["Sechs, das war einer von uns!","Adler Sechs, auf die Ziele achten!","Scheiße, Sechs, das sind unsere Leute!"],["Sechs, Feuer einstellen! Das sind unsere Männer!","Alle weg von Sechs!","Sechs hat den Verstand verloren, verdammt!"]],
SOV:[["Шестой! Не стреляй! Это мы!","Чёрт, Шестой, это же ты стрелял!","Шестой, мы свои!"],["Шестой, это был свой!","Сокол-шесть, смотри, куда бьёшь!","Шестой, там наши, твою мать!"],["Шестой, прекратить огонь! Это наши люди!","Всем держаться подальше от Шестого!","Шестой совсем рехнулся, чёрт!"]]};
// soldiers near you, levels 1, 2, and 3 with 4
const MEN={
US:[["Hey! That was our guy!","Watch your fire! Friendlies!","Jesus! You just killed one of ours!"],["We're on your side, asshole!","Quit shooting at us!","That's another one! Open your eyes!"],["Stay away from that one! We're getting killed!","The enemy's over there, you fucking maniac!","Somebody take that gun away!"]],
VUS:[["Hey, man! That was our guy!","Check your fire! Friendlies!","What the hell, man? He was with us!"],["We're on the same side, man!","Quit shooting at us!","You did it again, asshole!"],["Stay away from that one! We're getting killed!","Charlie's over there, you fucking maniac!","Somebody take that gun away!"]],
UK:[["Oi! That was one of ours!","Watch your fire! Friendly troops!","Bloody hell, he was with us!"],["We're on your side, you daft sod!","Do stop shooting at us!","That's another of our lads! Open your eyes!"],["Keep clear of that one, lads!","The enemy's over there, you bloody lunatic!","Somebody take that gun away, please!"]],
AUS:[["What the fuck did you do?","Oi! That was one of ours!","Watch your fire! Friendlies!"],["We're on your side, you drongo!","Quit shooting at us, mate!","That's another of our blokes, you bastard!"],["Keep clear of that one, fellas!","They're over there, you mad bastard!","Somebody take that gun away!"]],
GER:[["He! Das war einer von uns!","Nicht schießen! Eigene Leute!","Scheiße, der gehörte zu uns!"],["Wir sind auf deiner Seite, du Idiot!","Hör auf, auf uns zu schießen!","Schon wieder einer, verdammt!"],["Weg da, der bringt uns alle um!","Der Feind ist da drüben, du Arschloch!","Nehmt ihm die Waffe weg!"]],
SOV:[["Эй! Это же свой!","Не стреляй! Свои!","Чёрт, это был наш!"],["Мы свои, дурак!","Хватит по нам стрелять!","Опять нашего, сволочь!"],["Подальше от него! Он по своим бьёт!","Враг вон там, гад слепой!","Отберите у него оружие!"]],
NVA:[["Này! Quân ta đấy!","Đừng bắn! Người mình!","Trời ơi, trúng anh em rồi!"],["Cùng phe mà, đồ ngốc!","Đừng bắn vào chúng tôi nữa!","Lại một người nữa, mẹ kiếp!"],["Tránh xa ra! Nó bắn cả quân ta!","Địch ở đằng kia, đồ khốn!","Tước súng của nó đi!"]],
JPN:[["おい！味方だぞ！","撃つな！味方だ！","くそ、仲間を撃ちやがった！"],["味方だと言ってるだろう！","こっちを撃つな！","またやったのか、この野郎！"],["あいつから離れろ！味方を撃ってるぞ！","敵はあっちだ、くそったれ！","誰かあいつの銃を取り上げろ！"]]};
const CL=A.callouts&&A.callouts.lines,RL=A.radio&&A.radio.lines;
if(CL)for(const s in CREW)if(CL[s])CREW[s].forEach((l,i)=>{CL[s]['tk'+(i+1)]={calm:l,scared:l}});
if(RL)for(const s in NET)if(RL[s])NET[s].forEach((l,i)=>{RL[s][['tkhit','tk1','tk2'][i]]=l});
const side=team=>{const vn=A.era==='vn';return team==='GER'?(vn?'NVA':A.axis==='JPN'?'JPN':'GER'):vn?(A.allies==='AUS'?'AUS':'VUS'):A.allies==='UK'?'UK':A.allies==='SOV'?'SOV':'US'};
const safe=f=>{try{return f()}catch(e){if(window.console)console.warn('tk',e)}};
let score=0,level=0,last=-1e9,said=-1e9,manAt=-1e9,pend=null,cry=null,mineNow=0,decks={};const stats={kills:0,men:0,tanks:0,crew:0,net:0,shout:0,hits:0,held:0};
function reset(){score=level=0;last=said=manAt=-1e9;pend=cry=null;mineNow=0;decks={};for(const k in stats)stats[k]=0}
const live=()=>!!(A.player&&!A.range&&!A.HEADLESS),own=(v,by)=>!!(by&&by.isPlayer&&v&&v!==by&&!v.isPlayer&&v.team===by.team&&live());
function add(tank,x,z){const T=A.time;stats.kills++;stats[tank?'tanks':'men']++;score+=tank?cfg.tank:cfg.man;last=T;if(!pend)pend={t:T+cfg.join,x,z,tank:null};if(tank)pend.tank=tank}
function draw(k,i,s){const l=A.clean.list(MEN[k][i]);if(!l.length)return null;const key=k+i+A.clean.tag();let d=decks[key];if(!d||!d.length)d=decks[key]=l.slice().sort(()=>Math.random()-0.5);return d.pop()}
// the nearest man of yours yells. A stand-in object: names.js must not put another man's name in front, and only a line this man's voice recorded is heard
function shout(x,z){const P=A.camPos,p=A.player;if(!P||!A.onChatter||A.time-manAt<cfg.gap)return;let s=null,bd=cfg.near;for(const o of A.inf){if(!o.alive||o.team!==p.team||!o.mesh||Math.hypot(o.x-P.x,o.z-P.z)>75)continue;const d=Math.min(Math.hypot(o.x-x,o.z-z),Math.hypot(o.x-p.pos.x,o.z-p.pos.z));if(d<bd){bd=d;s=o}}
 if(!s)return;const t=draw(side(p.team),Math.min(level,3)-1);if(!t)return;manAt=A.time;const o=Object.create(s);s.sayT=3.6;o.sayTxt=null;o.vMute=true;
 // recorded by another man's voice: only the text shows
 const real=A.ausSpeak;if(real&&!(A.manHas&&A.manHas(s,t)))A.ausSpeak=()=>true;try{A.onChatter(o,t,Math.hypot(s.x-P.x,s.z-P.z))}finally{if(real)A.ausSpeak=real}stats.shout++}
function react(e){const p=A.player;let n=0;for(const a of cfg.at)if(score>=a)n++;if(n>level)level++;else level=Math.max(1,n);if(score>cfg.at[3]+6)score=cfg.at[3]+6; // it has to be possible to be forgiven
 if(A.time-said<cfg.gap)return;said=A.time;
 if(!p.foot&&p.alive!==false&&A.callouts){A.callouts.event('tk',{level,scared:level>1,ttl:5});stats.crew++}
 if(!p.foot&&A.radio&&(e.tank||level>1)&&A.radio.event(level>2?'tk2':'tk1',null))stats.net++;
 if(p.foot||Math.random()<cfg.tankNear)cry={t:A.time+(p.foot?0.2:1.4),x:e.x,z:e.z}}
function tick(dt){if(!live())return;const T=A.time;if(pend&&T>=pend.t){const e=pend;pend=null;safe(()=>react(e))}if(cry&&T>=cry.t){const c=cry;cry=null;safe(()=>shout(c.x,c.z))}
 if(score>0&&T-last>cfg.cool){score--;last=T;if(!score)level=0;else{let n=0;for(const a of cfg.at)if(score>=a)n++;level=Math.min(level,n)}}}
{const k0=A.killInf;A.killInf=function(s,by,how){const was=s&&s.alive,r=k0.apply(this,arguments);if(was&&!s.alive&&own(s,by))safe(()=>add(null,s.x,s.z));return r}}
{const k0=A.kill;A.kill=function(t,by){const was=t&&t.alive,mine=was&&own(t,by);if(mine)mineNow++;try{return k0.apply(this,arguments)}finally{if(mine){mineNow--;if(!t.alive)safe(()=>add(t,t.pos.x,t.pos.z))}}}}
{const r0=A.onReport;A.onReport=function(r){const mine=r&&r.dmg>0&&own(r.target,r.shooter);if(mine)mineNow++;try{return r0&&r0.apply(this,arguments)}finally{if(mine){mineNow--;safe(()=>{const g=r.target;if(!g.alive)return;stats.hits++;
 if(A.radio&&A.radio.event('tkhit',g))stats.net++;if(!A.player.foot&&A.callouts&&A.time-said>=cfg.gap){said=A.time;A.callouts.event('tk',{level:Math.max(1,level),scared:level>1,ttl:4});stats.crew++}})}}}}
// lines that blame the enemy stay out of it when the shot was yours
{const f=A.radio&&A.radio.event;if(f)A.radio.event=function(k){if(mineNow&&/^(down|hit|xhit)$/.test(k)){stats.held++;return false}return f.apply(this,arguments)}}
{const f=A.callouts&&A.callouts.event;if(f)A.callouts.event=function(k){if(mineNow&&k==='friendly_lost'){stats.held++;return false}return f.apply(this,arguments)}}
{const f=A.startMatch;A.startMatch=function(){reset();return f.apply(this,arguments)}}
{const f=A.updateChatter;A.updateChatter=function(dt){const r=f&&f.apply(this,arguments);tick(dt);return r}}
A.tk={man:(x,z)=>safe(()=>{if(live())add(null,x,z)}),get score(){return score},get level(){return level},stats,cfg,lines:{crew:CREW,net:NET,men:MEN},reset,_state:()=>({pend,cry,mineNow})};
})(window.AH);
