// Iwo Jima (maps with axis:'JPN'): what the Japanese crews and riflemen say, which US lines fit the Pacific, and the flamethrower Sherman.
// The Japanese side speaks Japanese only: 'R|日本語^English' shows the English underneath, as with the Soviet crew. There are no recordings yet
// (the proposal is in build/iwo-jima/VOICES.md), so the lines are subtitles, read out only where the device has a Japanese voice.
(function(A){
'use strict';
const S=(calm,scared)=>({calm:calm,scared:scared||calm});
const CREW={
 start:S(['C|各員、配置につけ。行くぞ。^Everyone to your stations. Here we go.','D|エンジン快調です。^Engine is running fine.','L|初弾、装填済みです。^First round is loaded.','G|照準器よし。砂だらけですが。^Sight is good. Full of sand, though.']),
 newtank:S(['C|新しい車だ。大事に使え。^A new tank. Treat it well.','D|前の連中の匂いがする。^It still smells of the last crew.']),
 spotted:S(['C|{clock}、{veh}。^{veh}, {clock}.','G|{veh}発見、{clock}。^{veh} sighted, {clock}.','C|敵戦車、{clock}。{veh}だ。^Enemy tank, {clock}. It is a {veh}.','C|{clock}、{veh}、距離{range}。^{clock}, {veh}, range {range}.','G|{veh}が見えます、{clock}。^I can see a {veh}, {clock}.'],
  ['C|{veh}だ！{clock}！^{veh}! {clock}!','C|くそっ、{veh}、{clock}！撃て！^Damn it, {veh}, {clock}! Fire!','G|{clock}に{veh}！こっちを狙ってる！^{veh} at {clock}! He is aiming at us!','D|{veh}、{clock}！近いぞ！^{veh}, {clock}! He is close!']),
 spotted_inf:S(['C|敵歩兵、{clock}。^Enemy infantry, {clock}.','G|{clock}に歩兵。機銃、用意よし。^Infantry at {clock}. Machine gun ready.'],['C|歩兵だ、{clock}！機銃で撃て！^Infantry, {clock}! Use the machine gun!','G|バズーカだ！{clock}！^Bazooka! {clock}!']),
 spotted_gun:S(['C|対戦車砲、{clock}。^Anti-tank gun, {clock}.'],['C|対戦車砲！{clock}！先にやれ！^Anti-tank gun! {clock}! Get him first!']),
 hit_taken:S(['C|被弾。全員無事か。^We are hit. Is everyone all right?','D|食らいました。まだ走れます。^Took one. Still running.','L|何か当たったぞ。^Something hit us.'],['C|やられた！どこからだ！^They got us! Where is it coming from?!','L|畜生、耳が聞こえん！^Damn it, I can\'t hear!','D|くそっ、また当たった！^Shit, hit again!','G|敵はどこだ、この野郎！^Where is he, that bastard?!']),
 'hit_taken:hull':S(['D|車体に命中。装甲は持ちました。^Hull hit. The armour held.'],['D|車体をやられた！^They hit the hull!','C|この薄い装甲じゃ持たんぞ！^This thin armour won\'t hold!']),
 'hit_taken:turret':S(['G|砲塔に命中。照準器は無事です。^Turret hit. The sight is fine.'],['G|砲塔だ！破片が飛んだ！^The turret! Splinters everywhere!']),
 'hit_taken:engine':S(['D|機関部に被弾。力が落ちてます。^Hit in the engine. Losing power.'],['D|エンジンをやられた！煙だ！^They got the engine! Smoke!']),
 'hit_taken:track':S(['D|足回りに被弾。まだ持ちます。^Running gear hit. Still holding.'],['D|履帯をやられた！^They hit the track!']),
 'hit_taken:gun':S(['G|砲に当たりました。調べます。^The gun was hit. Checking it.'],['G|砲をやられた！撃てるか分からん！^The gun is hit! I don\'t know if it will fire!']),
 track_out:S(['D|履帯が切れました。動けません。^The track is broken. We can\'t move.','C|動けんか。砲はまだ撃てる。続けろ。^Can\'t move? The gun still works. Keep firing.'],['D|履帯が切れた！くそっ！^The track\'s gone! Shit!','C|動けん！撃ち続けろ！^We\'re stuck! Keep firing!']),
 engine_out:S(['D|エンジン停止。かかりません。^Engine stopped. It won\'t start.'],['D|かかれ、この野郎、かかれ！^Start, you bastard, start!','C|的になるぞ！早くしろ！^We\'re a target! Hurry!']),
 turret_out:S(['G|砲塔が回りません。^The turret won\'t turn.'],['G|砲塔が動かん！畜生！^The turret won\'t move! Damn it!']),
 repairing:S(['D|修理します。援護を頼みます。^I\'ll fix it. Cover me.','C|急げ。ここは丸見えだ。^Hurry. We are in plain sight.'],['C|早くしろ、早く！^Hurry up, hurry!','D|やってます、怒鳴らんでください！^I\'m working on it, don\'t yell!']),
 repaired:S(['D|修理完了。動けます。^Repairs done. We can move.'],['D|直った！出るぞ！^Fixed! Going!']),
 'repaired:track':S(['D|履帯、つなぎました。^Track is back on.'],['D|履帯よし！行くぞ！^Track\'s on! Let\'s go!']),
 'repaired:engine':S(['D|エンジン、かかりました。^Engine is running again.'],['D|かかった！かかったぞ！^It started! It started!']),
 on_fire:S(['D|機関室に火災。消火します。^Fire in the engine. Putting it out.','C|火が出た。消火器だ。^Fire. Get the extinguisher.'],['L|火だ！燃えてるぞ！^Fire! We\'re burning!','C|消せ！早く消せ！^Put it out! Quickly!','L|畜生、熱い！出してくれ！^Damn it, it\'s hot! Let me out!']),
 fire_out:S(['D|消火しました。^The fire is out.'],['D|消えた！助かった！^It\'s out! We\'re saved!']),
 low_health:S(['C|この車はもう長くないな。^This tank won\'t last much longer.'],['C|次に食らったら終わりだ！^One more hit and we\'re finished!','D|下がります！バラバラになる！^Backing up! She\'s falling apart!']),
 pen_given:S(['G|貫通。^Penetrated.','C|いいぞ。同じ所をもう一発。^Good. Same place again.','G|入りました。^It went in.'],['G|貫通！ざまあみろ！^Penetrated! Serves you right!','C|効いてるぞ！とどめを刺せ！^It\'s working! Finish him!']),
 ricochet_given:S(['G|弾かれました。^It bounced.','C|正面は硬い。横を狙え。^The front is hard. Aim for the side.'],['G|弾かれた！くそったれ！^Bounced! God damn it!','C|駄目だ、横へ回れ！^No good, get round the side!']),
 ricochet_taken:S(['D|弾きました。運がいい。^It bounced off. Lucky.'],['D|弾いた！危なかった！^It bounced! That was close!']),
 near_miss:S(['C|近いな。動け。^That was close. Move.','L|今のは近かった。^That one was close.'],['C|狙われてるぞ！動け！^They\'re aiming at us! Move!','D|うわっ、すぐ横だ！^Whoa, right beside us!']),
 kill:S(['C|{veh}撃破。次だ。^{veh} destroyed. Next.','G|命中。燃えてます。^Hit. He\'s burning.','L|一両やった。^That\'s one.'],['G|やった！燃えろ、この野郎！^Got him! Burn, you bastard!','C|撃破！次はどこだ！^Destroyed! Where\'s the next one?!','L|よっしゃあ！やったぞ！^Yes! We did it!']),
 friend_kill:S(['C|味方が一両やった。見事だ。^One of ours got a kill. Well done.']),
 friendly_lost:S(['C|味方が一両やられた。^We lost one of ours.','D|あの操縦手とは同郷だった。^That driver was from my home town.'],['C|味方がやられた！気をつけろ！^They got one of ours! Watch out!']),
 last_one:S(['C|残ったのは我々だけだ。^We are the only ones left.'],['L|俺たちだけか！畜生！^Is it just us?! Damn it!']),
 inf_kill:S(['G|歩兵、排除。^Infantry cleared.'],['G|近寄るな、この野郎！^Stay away, you bastards!']),
 ammo_low:S(['L|残弾わずかです。^Almost out of rounds.'],['L|弾がない！もうほとんどないぞ！^No shells! There\'s hardly anything left!']),
 restocked:S(['L|弾薬、補給完了。^Ammunition restocked.']),
 cap:S(['C|陣地を確保した。守り抜くぞ。^Position secured. We hold it.','G|取り返したぞ。^We took it back.'],['C|確保した！一歩も下がるな！^Secured! Not one step back!']),
 cap_lost:S(['C|陣地を取られた。取り返すぞ。^We lost the position. We\'ll take it back.'],['C|くそっ、取られた！戻れ！^Shit, they took it! Turn back!']),
 fight:S(['C|止まるな。止まればやられる。^Don\'t stop. If we stop, we\'re dead.'],['C|岩の陰に入れ！^Get behind the rocks!','G|揺らすな！狙えん！^Stop shaking it! I can\'t aim!','L|撃て、撃て！どんどん込める！^Fire, fire! I\'ll keep loading!','C|落ち着け！よく狙え！^Calm down! Aim carefully!']),
 panic:S(['C|落ち着け。息をしろ。^Calm down. Breathe.'],['L|もう駄目だ、もう駄目だ！^It\'s over, it\'s over!','D|畜生、ここから出してくれ！^Damn it, let me out of here!','L|母さん……！^Mother...!','G|くそっ、手の震えが止まらん！^Shit, my hands won\'t stop shaking!']),
 spam:S(['L|今込めてます、待ってください！^I\'m loading, wait!','L|手は二本しかないんだ！^I only have two hands!','G|まだ空です！^It\'s still empty!'],['L|急かすな、この野郎！^Don\'t rush me, damn you!','L|今やってる！くそっ！^I\'m doing it! Shit!']),
 bestjob:S(['G|これ以上の仕事はないな。^Best job I ever had.'],['G|これ以上の仕事はない！^Best job I ever had!']),
 reloaded:S(['L|装填よし。^Loaded.','L|{ammo}、装填よし。^{ammo} loaded.','L|よし、撃てます。^Ready to fire.'],['L|装填よし！撃て！^Loaded! Fire!','L|込めたぞ！やっちまえ！^It\'s in! Get him!']),
 miss:S(['C|外れた。修正しろ。^Missed. Correct it.','G|外しました。もう一発。^I missed. Once more.'],['C|外れだ！もう一発！^Missed! Again!','G|くそっ、外した！^Shit, I missed!']),
 'miss:short':S(['C|近い。上げろ。^Short. Up.'],['C|近いぞ！上げろ！^Too short! Up!']),'miss:over':S(['C|遠い。下げろ。^Over. Down.'],['C|遠いぞ！下げろ！^Over! Down!']),
 'miss:left':S(['C|左だ。右へ修正。^Left. Correct right.'],['C|左にそれた！右だ！^Went left! Right!']),'miss:right':S(['C|右だ。左へ修正。^Right. Correct left.'],['C|右にそれた！左だ！^Went right! Left!'])
};
// riflemen: speech bubbles, Japanese only
const INF={
 idle:['水が飲みたい。それだけだ。','地下は熱い。硫黄の匂いで息が詰まる。','この砂、掘っても掘っても崩れやがる。','内地はもう梅の季節だな。','手紙、届いたかな。','飯はまだか。……まだか。','靴の中まで砂だらけだ。','壕の中は風呂より熱いぞ。','船が多すぎる。海が見えん。','今夜も艦砲射撃か。眠れやしない。','お前、いびきがうるさいんだよ。','煙草、一本を三人で回すぞ。','雨が降ったら桶を出せ。水だ。','妹が嫁に行くそうだ。会いたかったな。','静かだな。静かなのは嫌いだ。','くそ暑い。くそ臭い。くそったれな島だ。'],
 friendTank:['戦車だ！味方の戦車だ！','チハが来たぞ！','やっと来たか、遅いぞ！','戦車の後ろにつけ！','頼むぞ、戦車隊！'],
 enemyTank:['敵戦車だ！','M4だ！爆薬を持ってこい！','火炎戦車に気をつけろ！','でかいのが来るぞ、伏せろ！','畜生、戦車だ！壕に入れ！'],
 boom:['やったぞ！吹っ飛んだ！','見たか、あの火柱を！','ざまあみろ！','すげえ音だ！'],
 fire:['撃て！撃て！','伏せろ！','どこから撃ってる！','弾をくれ！','顔を出すな！','あの岩の陰だ！撃て！','手榴弾！'],
 panic:['くそっ、くそっ、くそっ！','衛生兵！衛生兵！','畜生、当たるところだった！','もう嫌だ、帰りたい！','母さん！','弾が出ない！くそったれ！','逃げるな、伏せてろ、馬鹿野郎！','囲まれたぞ！'],
 cap:['陣地を取ったぞ！','ここは渡さん！','万歳！','すぐ掘れ、また来るぞ！'],
 mount:['乗せてくれ！','つかまれ、落ちるなよ！','歩くよりましだ。'],
 hop:['降りろ！降りろ！','着いたぞ、散れ！','飛び降りろ！']
};
const TALK={any:[
 ['L|水、残ってますか。^Is there any water left?','C|一口だけだ。^One sip.','L|……砂の味がします。^...It tastes of sand.'],
 ['D|故郷では魚屋だったんですよ。^Back home I sold fish.','G|道理で運転が生臭い。^That explains the driving.'],
 ['G|船、何隻いるか数えました。^I counted the ships.','C|何隻だ。^How many?','G|途中でやめました。^I gave up.'],
 ['L|暑いな、この車は。^It\'s hot in this tank.','D|外も暑い。地面から湯気が出てる。^It\'s hot outside too. There\'s steam coming out of the ground.'],
 ['D|帰ったら何をします。^What will you do when you get home?','G|寝る。それから白い飯を腹いっぱい食う。^Sleep. Then eat white rice until I burst.']]};
if(A.callouts&&A.callouts.lines)A.callouts.lines.JPN=CREW;
if(A.chatLinesByEra&&A.chatLinesByEra.ww2)A.chatLinesByEra.ww2.JPN=INF;
(A.crewTalk=A.crewTalk||{}).JPN=TALK;
A.ROLE_JA={C:'車長',G:'砲手',L:'装填手',D:'操縦手'};
// '3時の方向' from a number or from the English clock text ui.js sends
A.clockJa=function(c,H){let n=typeof c==='number'?c:NaN;if(typeof c==='string'){const w=c.toLowerCase().split(/[\s']/)[0],i=H.indexOf(w);n=i>=0?i:parseInt(c,10)}if(!isFinite(n))return null;n=((Math.round(n)%12)+12)%12;return (n||12)+'時の方向'};

// ---------- which US lines fit the Pacific ----------
// The Marines use the same recordings as the US side in Europe, without the lines about Germans, France, hedgerows, cows and mud.
const NOT=/kraut|fritz|german|jerry|jerries|panzer|\btigers?\b|panther|hitler|berlin|normandy|\bfrance\b|french|sicily|hedge|\bcows?\b|munich|orchard|eighty.eight|\b88\b|mark (iv|four)|nazi|\bparis\b|church|rhine|\bhans\b|europe|heinie|adolf|faust|schreck|\bbarn\b|village|\bfields?\b|\bmud|muddy|\brain|snow|grass|\btrees?\b|treeline|\bfarm|\bwine\b|cheese|omaha|utah|carentan|caen|boche|\bhouses?\b|window|street|\btown\b|cellar|england|sector|croissant|big cat|\broads?\b|\bjoe\b|freez|\bcold as/i;
const on=()=>A.axis==='JPN'&&A.era!=='vn',memo=new Map();
A.pacLines=function(side,kind,L){if(side!=='US'||!on()||!Array.isArray(L))return L;let r=memo.get(L);if(!r){r=L.filter(x=>!NOT.test(x));if(!r.length)r=L;memo.set(L,r)}return r};
const tmemo={};A.pacTalk=function(side,T){if(side!=='US'||!on())return T;return tmemo.t||(tmemo.t=Object.assign({},T,{any:(T.any||[]).filter(c=>!c.some(x=>NOT.test(x))),move:(T.move||[]).filter(c=>!c.some(x=>NOT.test(x)))}))};

// ---------- the flamethrower Sherman (VEH.m4fl) ----------
// Each burst is flown by the shell code (so walls, tanks and slopes stop it, and friends in multiplayer get it) but falls short after FL.life
// seconds and burns where it lands. Numbers are our own choice.
const FL=A.FLAME={life:1.75,reach:3.4,tank:10,fire:0.03,solid:1};
const R=(a,b)=>a+Math.random()*(b-a);
A.flameFire=function(t){const v=t.v,m=t.muzzleWorld(),d=m.d.clone();d.x+=R(-.012,.012);d.y+=R(-.006,.012);d.z+=R(-.012,.012);d.normalize();
 A.spawnShell(t,m.p,d.multiplyScalar(v.mv*R(0.96,1.04)),'HE',v.cal);t.heLeft--;t.mag--;if(t.mag<=0){t.mag=v.mag;t.reloadT=v.reload}else t.reloadT=Math.max(0,1/v.rof-(t.flOver||0)); // the time a frame ran over counts, so a tank of fuel lasts equally long at any frame rate
 const fresh=!(A.time-t.flShot<0.4);t.flShot=A.time;if(t.isPlayer&&fresh){A.engage(t);if(A.onPlayerFire)A.onPlayerFire()}return true};
const sp0=A.spawnShell;A.spawnShell=function(owner,p,v,type,cal){const s=sp0.apply(this,arguments);if(s&&type!=='MG'&&owner&&owner.v&&owner.v.flame){s.flame=1;s.dim=1;s.near=1;s.gap=1/owner.v.rof;owner.flT=A.time}return s};
const patches=[]; // fuel burning on the ground
A.flameHit=function(s,hp,tank){const own=s.owner,g=A.H(hp.x,hp.z),FK=A.ARC&&A.ARC.on()&&tank&&tank.v&&tank.v.fireK||1;
 if(tank&&tank.alive&&tank.team!==own.team&&!A.inSpawn(tank)){tank.lastHitBy=own;A.shotAt(tank);if(tank.bot)tank.bot.shotT=A.time;const h=tank.hp;h.hull=Math.max(0,h.hull-FK*FL.tank*(tank.v.cls==='Medium'||tank.v.cls==='Heavy'?1:1.3));
  h.engine=Math.max(0,h.engine-FK*FL.tank*0.4);if(own.isPlayer)tank.barT=3;if(h.hull<=0)A.kill(tank,own);else if(!tank.engineFire&&Math.random()<FL.fire)tank.startFire(own)}
 if(A.wp&&A.wp.scorch)A.wp.scorch(hp.x,hp.z,FL.reach,own,0.85,false);if(A.burnAt)A.burnAt(hp.x,hp.z,2.2,0.25);
 const near=patches.find(q=>(q.x-hp.x)**2+(q.z-hp.z)**2<5);if(near){near.life=Math.min(9,near.life+0.7);near.own=own}else if(!A.isWater(hp.x,hp.z)){if(patches.length>28)patches.shift();patches.push({x:hp.x,y:Math.max(g,Math.min(hp.y,g+3)),z:hp.z,life:R(4,6.5),t:0,ht:0.5,own})}};
A.flameStep=function(dt){const F=A.fireFx,cam=A.camPos;
 if(window.SFX&&SFX.flame)for(const t of A.tanks)if(t.v.flame&&t.alive&&A.time-t.flT<0.2)SFX.flame(t,t.muzzleWorld().p,t===A.player); // one roar for as long as fuel comes out
 for(const s of A.shells){if(!s.flame||!s.alive)continue;if(s.t>FL.life){s.alive=false;A.flameHit(s,s.p);continue}
  if(F&&(!cam||Math.hypot(s.p.x-cam.x,s.p.z-cam.z)<520)){const k=Math.min(1,s.t/FL.life),z=0.35+k*2.6;for(let n=dt*70;n>0;n--){if(n<1&&Math.random()>n)break;const q=Math.random()*Math.min(s.gap||0,s.t);F.fire(s.p.x-s.v.x*q+R(-z,z)*0.25,s.p.y-s.v.y*q+R(-z,z)*0.2,s.p.z-s.v.z*q+R(-z,z)*0.25,s.v.x*0.32,s.v.y*0.3+R(0.2,1.6),s.v.z*0.32,R(0.25,0.5),z*0.6,z*1.25,0.85)} // spread over the gap to the next one: one unbroken stream
   if(k>0.35&&Math.random()<0.35)F.smoke(s.p.x,s.p.y+z*0.6,s.p.z,s.v.x*0.15,R(1.5,3),s.v.z*0.15,R(1.2,2.2),z*0.7,z*2.2,0.5,0.09)}}
 for(let i=patches.length-1;i>=0;i--){const q=patches[i];q.t+=dt;if(q.t>q.life){patches.splice(i,1);continue}if((q.ht-=dt)<=0){q.ht=0.5;if(A.wp&&A.wp.scorch)A.wp.scorch(q.x,q.z,2,q.own,0.6,false)}
  if(F&&(!cam||Math.hypot(q.x-cam.x,q.z-cam.z)<380)){const k=Math.min(1,(q.life-q.t)/1.5);if(Math.random()<dt*14)F.fire(q.x+R(-1.4,1.4),q.y+R(0.1,0.5),q.z+R(-1.4,1.4),R(-.3,.3),R(1.4,3),R(-.3,.3),R(0.4,0.8),1.0*k,1.7*k,0.8*k);if(Math.random()<dt*2.5)F.smoke(q.x,q.y+1.6,q.z,R(.4,1.2),R(1.6,2.8),R(-.3,.3),R(2.5,4),1.1,3.6,0.4*k,0.1)}}};
const st0=A.step;A.step=function(dt){const r=st0.apply(this,arguments);if(patches.length||A.shells&&A.shells.some(s=>s.flame)||A.tanks.some(t=>t.v.flame&&A.time-t.flT<0.2))A.flameStep(dt);return r};
const sm0=A.startMatch;A.startMatch=function(){patches.length=0;return sm0.apply(this,arguments)};
})(window.AH);
