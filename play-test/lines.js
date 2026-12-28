// Extra voice lines: soldiers' language. Added to the crew callouts (R|text, see callouts.js) and the infantry chatter (units.js).
(function(A){
'use strict';
const CREW={US:{
 spam:{calm:['L|Calm the fuck down, I\'m loading!','L|It\'s not loaded yet, for fuck\'s sake!','L|Quit clicking the goddamn trigger!','L|I got two hands, asshole! Two!','L|You wanna come load this son of a bitch yourself?','L|Clicking it harder won\'t make me faster!','G|It\'s empty! It goes boom when it\'s loaded!','L|Hold your goddamn horses!','L|The shell weighs more than your brain, give me a second!','C|Let the man load, Jesus Christ!','L|Keep clicking, see if I load the next one!','G|Click, click, click. Real fucking helpful.','L|I\'m a loader, not a goddamn magician!','L|Ease off the trigger, hotshot!'],
  scared:['L|Fuck fuck fuck, I\'m trying here!','L|I\'m going as fast as I fucking can!','L|Shit! Dropped it! Hang on, hang on!','L|Stop yelling at me, my hands are shaking!','L|I\'m loading, I\'m loading, get off my ass!','L|Goddamn it, one fucking second!','G|Where\'s my fucking shell?!','L|Almost there, shit, almost there!','C|Load it! Load the fucking gun!','L|Come on, get in there, you son of a bitch!','L|You\'re not helping! You are not fucking helping!','L|Fuck! Pinched my goddamn fingers!']},
 bestjob:{calm:['G|Best job I ever had.','D|Best job I ever had.','L|Best job I ever had.','C|Best job I ever had.'],scared:['G|Best job I ever had!','D|Best goddamn job I ever had!','L|Best job I ever had!']},
 spotted:{calm:['C|{veh}, {clock}. Let\'s fuck him up.','G|I see the bastard. {veh}, {clock}.','D|Aw hell, {veh} at {clock}.'],scared:['C|Shit! {veh}, {clock}!','G|Oh fuck, {veh}, {clock}!','D|{veh}, {clock}! Fuck, fuck, fuck!','C|{clock}! {veh}! Kill that son of a bitch!']},
 spotted_inf:{calm:['C|Bastards on foot, {clock}.'],scared:['C|Shit, infantry {clock}, right on top of us!']},
 spotted_gun:{calm:['C|AT gun, {clock}. Sneaky bastards.'],scared:['C|Oh shit, AT gun, {clock}!']},
 hit_taken:{calm:['D|Son of a bitch, we\'re hit. Still rolling.','L|What the hell was that?','C|Who the fuck is shooting at us?'],scared:['D|Fuck! Fuck! We\'re hit!','L|Holy shit, holy shit, holy shit!','C|Goddamn it, where\'s that coming from?!','G|Fuck fuck fuck, they\'re shooting at us!','L|I don\'t wanna die in this fucking can!','D|Jesus fucking Christ!']},
 'hit_taken:hull':{calm:['D|Hull hit. Pissed me off, that\'s all.'],scared:['D|Shit, the hull! They\'re tearing us up!','C|Get us the fuck out of here, driver!','D|Fuck, that one came through my goddamn feet!']},
 'hit_taken:turret':{calm:['G|Turret hit. That was my fucking coffee.'],scared:['G|Shit, my ears! I can\'t hear shit!','L|Fuck! Spall everywhere!','G|Turret\'s getting fucked up here!']},
 'hit_taken:engine':{calm:['D|Bastard hit the engine.'],scared:['D|Fuck, the engine! Come on, baby, don\'t quit!','D|Shit shit shit, engine\'s hit!']},
 'hit_taken:track':{calm:['D|Asshole\'s shooting my tracks.'],scared:['D|Shit, they\'re going for the tracks!']},
 track_out:{calm:['D|Track\'s fucked. We\'re stuck.','D|Well, shit. Track\'s off.'],scared:['D|Fuck! Track\'s gone! We\'re sitting ducks!','D|We\'re not going any-fucking-where!','C|Shit! We\'re stuck! Keep shooting!']},
 engine_out:{calm:['D|Engine\'s shot to shit.'],scared:['D|Come on, start, you piece of shit!','D|Engine\'s dead! We\'re fucked!']},
 on_fire:{calm:['D|Shit, we\'re on fire. Grab the extinguisher.'],scared:['L|Fire! Holy fuck, fire!','D|We\'re burning! Put it the fuck out!','G|Oh God, oh shit, not like this!']},
 fire_out:{calm:['D|Fire\'s out. Damn, that was warm.'],scared:['D|It\'s out! Holy shit, it\'s out!']},
 low_health:{calm:['D|She\'s held together with spit and bullshit.'],scared:['C|One more and we\'re fucking dead!','L|We\'re gonna die! We\'re gonna fucking die!','D|She\'s coming apart, get us the fuck out!']},
 repaired:{calm:['D|Fixed the bitch. Let\'s roll.'],scared:['D|She\'s fixed! Go, go, fucking go!']},
 pen_given:{calm:['G|Right up his ass.','C|Hell yes. Again.'],scared:['G|Fuck you! Eat that!','C|Hit him again! Fuck him up!','G|Yeah! Right through the bastard!']},
 ricochet_given:{calm:['G|Bounced. You\'re shitting me.','C|Goddamn it. Find a soft spot.'],scared:['G|It fucking bounced!','C|Are you shitting me?! Again!','G|What is that thing made of?! Fuck!']},
 ricochet_taken:{calm:['D|Ha! Bounced, you son of a bitch.','L|Bounced. I need clean pants.'],scared:['D|Holy shit, that bounced!','L|Fuck me, that was close!']},
 near_miss:{calm:['C|Damn, that was close.','D|Whoa, shit. Somebody doesn\'t like us.'],scared:['G|Fuck fuck fuck, they\'re shooting at us!','D|Shit! That went right past my head!','C|Move! Move your ass, driver!','L|Oh fuck, oh fuck, oh fuck!','D|I\'m driving, I\'m fucking driving!']},
 kill:{calm:['G|Scratch one asshole.','C|Fuck yeah. Next.','L|Burn, you bastard.'],scared:['G|Got the motherfucker!','C|He\'s dead! Holy shit, he\'s dead!','L|Fuck yes! Fuck yes!']},
 reloaded:{calm:['L|Up. Go ruin his day.','L|Loaded. Give \'em hell.'],scared:['L|Up! Shoot the bastard!','L|Up! Fucking shoot!']}
},GER:{
 spam:{calm:['L|Reg dich ab, verdammt, ich lade!','L|Verdammt, es ist noch nicht geladen!','L|Hör auf zu klicken, du Arschloch!','L|Willst du die Scheiße selber laden?','G|Sie ist leer! Leer! Verstanden?','L|Ich hab nur zwei Hände, Himmelherrgott!','C|Lass ihn laden, verdammt noch mal!','L|Vom Klicken wird die Granate nicht leichter, du Idiot!','L|Geduld! Das ist eine Kanone, keine Schreibmaschine!','L|Noch einmal klicken und du läufst nach Hause!'],
  scared:['L|Scheiße, Scheiße, Scheiße, ich versuch\'s ja!','L|Ich mach so schnell ich verdammt noch mal kann!','L|Verdammte Scheiße, eine Sekunde!','L|Meine Hände zittern, halt\'s Maul, halt\'s Maul!','G|Wo ist meine verdammte Granate?!','C|Laden! Lad die verdammte Kanone!','L|Rein mit dir, du Miststück!','L|Du hilfst nicht! Halt die Klappe!']},
 bestjob:{calm:['G|Bester Job, den ich je hatte.','D|Bester Job, den ich je hatte. Ja, wirklich.','L|Bester Job, den ich je hatte.'],scared:['G|Bester Job, den ich je hatte!','L|Bester verdammter Job, den ich je hatte!']},
 spotted:{calm:['C|{veh}, {clock}. Erschießt den Schweinehund.','D|Ach, Scheiße. {veh} auf {clock}.'],scared:['C|Scheiße! {veh}, {clock}!','G|Verfluchte Scheiße, {veh}, {clock}!','D|{veh}, {clock}! Scheiße, Scheiße!']},
 spotted_inf:{calm:['C|Infanterie, {clock}. Diese Nervensägen.'],scared:['C|Scheiße, Infanterie, {clock}, direkt an uns dran!']},
 hit_taken:{calm:['C|Welches Arschloch schießt auf uns?','D|Verdammt, wir sind getroffen. Fahre weiter.'],scared:['D|Scheiße! Wir sind getroffen!','L|Scheiße, Scheiße, Scheiße, die schießen auf uns!','C|Verdammte Scheiße, wo ist er?!','L|Ich verrecke nicht in dieser Scheißkiste!','G|Himmel, Arsch und Zwirn!']},
 'hit_taken:hull':{calm:['D|Wannentreffer. Verdammt.'],scared:['D|Scheiße, die Wanne! Bring uns hier raus!','C|Zurück! Verdammt noch mal, zurück!']},
 'hit_taken:turret':{calm:['G|Turmtreffer. Arschloch.'],scared:['G|Scheiße, meine Ohren!','L|Splitter! Verfluchte Scheiße! Überall!']},
 'hit_taken:engine':{calm:['D|Der Mistkerl hat meinen Motor getroffen.'],scared:['D|Scheiße, der Motor! Stirb nicht, stirb nicht!']},
 track_out:{calm:['D|Kette kaputt. Scheiße.'],scared:['D|Scheiße! Die Kette ist weg! Wir sind am Arsch!','C|Wir sitzen fest! Verdammt! Weiter feuern!']},
 engine_out:{calm:['D|Der Motor ist komplett im Arsch.'],scared:['D|Spring an, du Scheißding, spring an!']},
 on_fire:{calm:['D|Scheiße, Feuer. Feuerlöscher.'],scared:['L|Feuer! Verfluchte Scheiße, wir brennen!','D|Mach es aus! Mach das verdammte Feuer aus!']},
 low_health:{calm:['D|Die Kiste besteht nur noch aus Löchern. Scheiße.'],scared:['C|Noch einer und wir sind verdammt noch mal tot!','L|Scheiße, wir werden alle sterben!']},
 pen_given:{calm:['G|Mitten in den Arsch.'],scared:['G|Nimm das, du Schwein!','C|Ja! Mach ihn fertig! Nochmal!']},
 ricochet_given:{calm:['G|Abgeprallt. So ein Scheiß.'],scared:['G|Abgeprallt! Verdammte Scheiße!','C|Nochmal! Triff den Mistkerl nochmal!']},
 ricochet_taken:{calm:['D|Ha! Abgeprallt, du Arsch!'],scared:['D|Heilige Scheiße, abgeprallt!']},
 near_miss:{calm:['C|Verdammt, das war knapp.'],scared:['G|Scheiße, die schießen auf uns!','D|Verflucht! Das ging direkt an uns vorbei!','C|Beweg deinen Arsch, Fahrer! Los!','L|Oh Scheiße, oh Scheiße!']},
 kill:{calm:['G|Ein Arschloch weniger.','C|Verdammt, ja. Nächster.'],scared:['G|Hab den Mistkerl! Ja!','L|Der ist tot! Heilige Scheiße!']},
 reloaded:{calm:['L|Geladen. Blas ihm den Arsch weg.'],scared:['L|Geladen! Knall den Mistkerl ab!']}
},SOV:{ // Soviet crew: Russian soldiers' swearing, 'Russian^English'
 spam:{calm:["L|Да не дёргай ты, заряжаю я, мать твою!^Stop yanking it, I'm loading, damn you!","L|Хрен тебе, а не выстрел, ещё не заряжено!^Not a chance, it isn't loaded yet!"],scared:["L|Чёрт, чёрт, чёрт, стараюсь я!^Damn, damn, damn, I'm trying!","L|Руки трясутся, не ори на меня!^My hands are shaking, don't yell at me!"]},
 spotted:{calm:["C|{veh}, {clock}. Сейчас мы его, гада.^{veh}, {clock}. We'll get the bastard."],scared:["C|Твою мать! {veh}, {clock}!^Damn it! {veh}, {clock}!","G|Ох ё... {veh}, {clock}!^Oh hell... {veh}, {clock}!"]},
 hit_taken:{calm:["D|Зараза, попали. Едем.^The pest got us. Still moving."],scared:["L|Мать честная, мать честная!^Holy mother, holy mother!","C|Откуда бьёт, чёрт возьми?!^Where's it coming from, damn it?!"]},
 track_out:{scared:["D|Гусеницу к чертям сорвало!^The track's torn off to hell!"]},
 engine_out:{scared:["D|Заводись, железяка проклятая!^Start, you damned lump of iron!"]},
 kill:{calm:["G|Получи, фашист, гранату. Ну, снаряд.^Take that, fascist. Well, a shell."],scared:["G|Горит, сволочь! Горит!^He's burning, the swine! Burning!"]},
 low_health:{scared:["L|Сгорим же к чёртовой матери!^We'll burn to bloody hell!"]}
}};
const INF={US:{
 panic:["Fuck fuck fuck, they're shooting at us!","Oh shit, oh shit, oh shit!","Where the fuck is that coming from?!","Get down! Get the fuck down!","Holy shit, that almost took my head off!","Fuck this! Fuck this! Fuck this!","I'm hit! No, wait. Holy shit, I'm not hit!","Shoot back, goddamn it!","Jesus Christ, they're everywhere!","Move your ass! Move your ass!",
  "I wanna go home! I wanna go the fuck home!","Shit! My goddamn rifle's jammed!","We're gonna fucking die in a hedge!","Keep your fucking head down, Ohio!","Somebody kill that son of a bitch!","That's a machine gun! That's a goddamn machine gun!","Fuck! Fuck! Which hedge?!","Medic! Oh shit, medic!","Stay down, you dumb bastard!","I just pissed myself and I don't even care!",
  "Who the hell said this was a quiet sector?!","Run! No, not that way! Fuck!","God, if you're listening, now would be fucking great!","Covering fire! Cover my ass!"],
 fire:["They're shooting at us! What assholes!","Light that bastard up!","Contact front! Shit, contact left too!","Return fire! Give 'em hell!","That one parted my goddamn hair!","Suppress that fucking window!"],
 enemyTank:["Tank! Oh fuck, tank!","Holy shit, that's a Panzer!","Fuck fuck fuck, it's looking right at us!","Where's the goddamn bazooka?!","Nope! Nope! Fuck that! Run!","Its gun's bigger than my fucking house!"],
 boom:["Holy shit! Did you see that turret go?!","Fuck yeah! Burn, you bastard!","Goddamn! That was beautiful!","Holy fucking fireworks!"],
 idle:["My feet are fucking killing me.","This war's bullshit, but the cows are nice.","If I see one more goddamn hedgerow...","Who ate my fucking chocolate?","It's raining again. Of course it's fucking raining.","These rations taste like ass.","The sarge is a son of a bitch, but he's our son of a bitch.","France smells like shit. Oh wait, I'm standing in it.","I've got mud in places I didn't know I had.","Goddamn boots. Goddamn mud. Goddamn France."],
 friendTank:["Hell yes, armor's here!","Go fuck 'em up, tankers!","About goddamn time, tank!","Watch my fucking foot, you maniac!"],
 cap:["Fuck yeah, it's ours!","We took the damn thing! Now what?","Ours! Tell 'em to come and fucking try!"],
 hop:["Shit! Everybody off!","Off, off, get the fuck off!"],mount:["Move your ass over, I'm getting on.","Hell yes, no more walking!"]},
GER:{
 panic:["Scheiße, Scheiße, Scheiße! Die schießen auf uns!","Verdammte Scheiße, runter!","Oh Scheiße, oh Scheiße!","Wo kommt das her, verflucht noch mal?!","Kopf runter, du Vollidiot!","Ich will nach Hause! Scheiß auf alles, ich will nach Hause!","Himmel, Arsch und Zwirn, war das knapp!","Schieß doch, verdammt! Schieß!","Scheiße! Ladehemmung! Ausgerechnet jetzt!","Wir verrecken hier in dieser Scheißhecke!",
  "Beweg deinen Arsch! Los, los!","Ein MG! Ein verdammtes MG!","Lauf! Nein, nicht da lang! Scheiße!","Sanitäter! Verdammt, Sanitäter!","Mach das Arschloch fertig!","Die sind überall! Verfluchte Scheiße!","Ich hab mir in die Hose gemacht, und es ist mir scheißegal!","Leck mich am Arsch, war das nah!","Lieber Gott, jetzt wäre verdammt gut!","Gib mir Deckung, verdammt noch mal!"],
 fire:["Die Schweine schießen auf uns!","Verdammt, Deckung!","Knallt den Mistkerl ab!","Scheiße, das ging direkt am Ohr vorbei!"],
 enemyTank:["Scheiße, ein Panzer!","Heilige Scheiße, der zielt auf uns!","Wo ist die verdammte Panzerfaust?!","Nein! Nein! Scheiß drauf, lauft!","Verdammt, ein Sherman! Weg hier!"],
 boom:["Heilige Scheiße! Hast du den Turm gesehen?!","Brenn, du Mistding!","Verdammt, war das schön!"],
 idle:["Meine Füße bringen mich um, verdammt.","Dieser Scheißregen hört nie auf.","Wer hat meine verdammte Wurst gefressen?","Das Essen schmeckt wie Arsch.","Scheißkrieg. Scheißmatsch. Scheißstiefel.","Der Feldwebel ist ein Arschloch, aber unser Arschloch.","Verdammt, schon wieder eine Hecke."],
 friendTank:["Na endlich, verdammt noch mal!","Macht die Schweine fertig!","Pass auf meinen Fuß auf, du Irrer!"],
 cap:["Verdammt ja, das gehört uns!","Sollen sie doch kommen, die Mistkerle!"],
 hop:["Scheiße! Alle runter!","Runter, verdammt, runter!"],mount:["Rück deinen Arsch rüber, ich steig auf."]},
SOV:{
 panic:["Твою мать, бьют по нам!","Ложись, дурак, ложись!","Откуда, чёрт возьми, откуда?!","Санитар! Где санитар, мать его?!","Пулемёт, зараза! Не высовывайся!"],
 fire:["Бей гадов!","Дай им прикурить!","Чуть ухо не отстрелили, сволочи!"],
 enemyTank:["Танк! Немецкий танк!","Тигр, мать его! Тигр!","Где пэтээр, чёрт побери?!","Связку гранат сюда!"],
 boom:["Во даёт! Башня улетела!","Гори, гад!","Красота! Страшная, но красота!"],
 idle:["Ноги отваливаются, чёрт.","Опять каша без мяса.","Дождь, грязь, война. Тьфу.","Кто махорку стащил, признавайтесь?"],
 friendTank:["Наконец-то, броня пришла!","Дави их, танкисты!","Ноги мне не отдави, черт!"],
 cap:["Наша, чёрт возьми! Наша!","Пусть сунутся, гады!"],
 hop:["С брони, живо!"],mount:["Подвинься, браток, я сяду."]}};
// Vietnam: the NVA tank crew and infantry, Vietnamese only
CREW.NVA={
 spam:{"calm":["L|Từ từ, tôi đang nạp đây!","L|Chưa nạp xong, bóp cò cái đéo gì!","L|Tôi có hai tay thôi, mẹ kiếp!","G|Pháo rỗng mà, bóp cò làm gì!"],"scared":["L|Đang nạp đây, đừng có gào lên!","L|Rơi mẹ nó viên đạn rồi! Chờ tí!","L|Nhanh hết cỡ rồi, mẹ kiếp!","G|Đạn của tôi đâu?!"]},
 bestjob:{"calm":["G|Đời lính tăng, sướng nhất trên đời."],"scared":["G|Đời lính tăng, sướng nhất trên đời!"]},
 spotted:{"calm":["C|{veh}, {clock}. Cho nó một phát, mẹ nó."],"scared":["C|Bỏ mẹ rồi! {veh}! {clock}!","G|Mẹ kiếp! {veh} {clock}, nó đang ngắm ta!"]},
 spotted_inf:{"scared":["C|Khốn kiếp! Bộ binh {clock}, rất gần!"]},
 hit_taken:{"calm":["G|Thằng chó nào bắn ta thế?","D|Mẹ kiếp, lại dính đạn."],"scared":["D|Mẹ kiếp! Nó bắn trúng ta rồi!","G|Địt mẹ, đau cả đầu!","L|Trời ơi, tôi không muốn chết ở đây!"]},
 track_out:{"calm":["D|Đứt mẹ nó xích rồi."],"scared":["D|Mẹ nó, đứt xích rồi! Nằm chết dí ở đây à!"]},
 engine_out:{"scared":["D|Nổ máy đi, đồ chó chết, nổ đi!"]},
 on_fire:{"scared":["L|Cháy rồi! Nóng quá! Mẹ ơi!","D|Bình chữa cháy đâu, mẹ kiếp?!"]},
 low_health:{"calm":["D|Xe nát mẹ nó rồi."],"scared":["C|Rút! Rút ngay, không thì chết cả lũ!"]},
 pen_given:{"calm":["G|Xuyên rồi, cho mày chết."],"scared":["C|Trúng rồi! Bồi thêm phát nữa, mẹ nó!"]},
 ricochet_given:{"scared":["G|Lại nảy! Giáp cái đéo gì dày thế!"]},
 ricochet_taken:{"scared":["L|Hú vía! Tưởng chết rồi!"]},
 kill:{"calm":["G|Cháy đi, đồ chó chết."],"scared":["G|Chết mẹ mày đi! Nó nổ rồi!","L|Nổ tung rồi! Sướng quá!"]},
 miss:{"calm":["G|Trượt mẹ nó rồi."],"scared":["G|Khốn kiếp, trượt rồi!"]},
 near_miss:{"scared":["C|Mẹ kiếp, sát sạt!"]}};
const INF_NVA={
 panic:["Mẹ kiếp! Nó bắn mình kìa!","Bỏ mẹ rồi! Bỏ mẹ rồi!","Nằm xuống, thằng ngu này!","Súng tôi hóc rồi, khốn kiếp!","Cứu thương! Cứu thương đâu?!","Tôi muốn về nhà! Mẹ ơi, tôi muốn về nhà!","Địt mẹ, sát quá!","Yểm trợ cho tôi, mẹ kiếp!","Chạy đi! Không phải lối đó!","Bắn chết mẹ nó đi!"],
 fire:["Bọn chó nó bắn mình!","Khốn kiếp, tìm chỗ nấp đi!"],
 enemyTank:["Bỏ mẹ, xe tăng!","B40 đâu, mẹ kiếp?! Bắn nó đi!","Nó ngắm mình đấy! Chạy, chạy!"],
 boom:["Cháy đi, đồ chó chết!","Mẹ ơi, nổ đẹp thế!"],
 idle:["Mưa cái đéo gì mưa mãi.","Chân tôi rộp hết cả rồi, mẹ kiếp.","Cơm nhạt như nước ốc."],
 cap:["Của ta rồi, mẹ nó, của ta rồi!"],
 hop:["Xuống ngay, mẹ kiếp, xuống ngay!"]};
const C=A.callouts&&A.callouts.lines;if(C)for(const s in CREW)if(C[s])for(const k in CREW[s]){const d=C[s][k]||(C[s][k]={calm:[],scared:[]});for(const m of['calm','scared'])d[m].push(...(CREW[s][k][m]||[]))}
const I=A.chatLines;if(I)for(const t in INF)if(I[t])for(const k in INF[t])I[t][k]=(I[t][k]||[]).concat(INF[t][k]);
const V=A.chatLinesByEra&&A.chatLinesByEra.vn;if(V&&V.GER)for(const k in INF_NVA)V.GER[k]=(V.GER[k]||[]).concat(INF_NVA[k]);
})(window.AH);
