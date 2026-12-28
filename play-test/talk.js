// More for the crew to say: small talk on the move, and reactions to the battle, to teammates and to the map. Added to the crew callouts
// (callouts.js: 'R|text', R = C/G/L/D; German lines carry their English subtitle after '^'). A.crewTalk holds short back-and-forths between
// crewmen, played when nothing else is going on: any = everywhere, move = while driving, <map key> = only on that map.
// US and Vietnam-era US lines have clips in vo/us_talk.js and vo/vus_talk.js. The German lines wait for their recordings: a German line without a clip is not used.
(function(A){
'use strict';
const S=(calm,scared)=>({calm:calm||[],scared:scared||calm||[]});
const NEW={US:{
 start:S(["C|All right, ladies, wake up. We're moving.","D|She's running rough, but she's running.","L|First one's in the pipe. Let's get this over with.","G|Sight's clean, gun's clean. I'm the only dirty thing in here.","C|Listen up. Nobody dies today. That's an order.","L|I had a dream we stayed home today. Good dream."]),
 newtank:S(["C|New tank. Try not to break this one.","D|Smells like the last crew. Christ.","L|There's still somebody's lunch in here.","G|Sights are off on this heap. I'll make it work.","D|Another day, another goddamn coffin."]),
 cap:S(["C|Point's ours. Nobody get comfortable.","G|We took it. Can we keep it this time?","L|That's ours! Suck on that!","D|Nice place. Shame we shot it to shit.","C|Good work. Watch the roads, they'll want it back."],["C|It's ours! Now hold the goddamn thing!","L|We got it! Holy shit, we got it!","G|Point's ours! Here they come!"]),
 cap_lost:S(["C|We just lost a point. Turn us around.","G|They took it back? Son of a bitch.","D|All that driving for nothing. Wonderful."],["C|They've got the point! Get us back in there!","L|We're losing this! We're fucking losing this!"]),
 friend_kill:S(["G|Somebody else got one. I'm getting lazy.","C|Good kill over there. That's how it's done.","L|Our boys got one! Drinks are on them.","G|That was my kill, you thieving bastards."],["C|They got one! Keep pushing!","L|Yes! One less asshole shooting at us!"]),
 friendly_lost:S(["C|That was one of ours. Goddamn it.","D|I knew that driver. Shit.","L|Did anybody get out? Did you see anybody get out?","G|I'll find the one who did that."],["D|They're burning! Oh Christ, they're burning!","L|That's gonna be us! That's gonna be us next!","C|Eyes front! Don't look at it! Eyes front!","G|Where'd that come from? Where the fuck did that come from?!"]),
 last_one:S(["C|We're the only ones left. Stay sharp.","L|Where'd everybody go? Fellas?"],["C|It's just us now! Make every round count!","L|We're all alone out here! We're all alone!","D|Everybody's dead! Everybody's fucking dead!"]),
 big_cat:S(["L|Did he say what I think he said?","G|That thing's gonna need more than one.","D|I'm staying the hell away from the front of it.","C|Don't trade shots with him. Get around the side."],["L|We don't have a gun for that! We do not have a gun for that!","D|Oh no. Oh hell no. I'm backing up!","G|I'm gonna need a bigger goddamn gun!","C|Get on his flank! Do not sit in front of that thing!"]),
 inf_kill:S(["G|That's what the thirty's for.","C|Good. Keep their heads down.","G|Should've stayed in your hole, pal.","L|Jesus. That's a mess."],["G|Get off my tank, you bastards!","C|Keep that gun going! Keep it going!","G|Stay down! Stay the fuck down!"]),
 ammo_low:S(["L|We're running light on shells. Make 'em count.","L|I can see the floor back here. That's bad.","L|Few rounds left. Quit shooting at cows."],["L|We're almost out! We're almost fucking out!","L|Last few shells! Don't you dare miss!"]),
 restocked:S(["L|Racks are full. My back's killing me.","L|Full load. Go waste some of it.","L|That's all of 'em. You're welcome, assholes."]),
 repairing:S(["D|Everybody out. Bring the big hammer.","D|Give me a minute, and somebody hold the damn light.","L|Why am I always the one holding the wrench?","C|Quick as you can. I hate standing still."],["D|I'm fixing it, I'm fixing it, stop yelling!","C|Hurry up! We're naked out here!","L|Fix it! Fix the fucking thing!"]),
 turret_out:S(["G|Turret's jammed. Driver, you're aiming now."],["G|Turret's stuck! She won't turn!","G|Come on, turn, you son of a bitch! Turret's dead!"]),
 panic:S(["C|Steady. Breathe. We've been in worse."],["L|I don't wanna burn. Please, I don't wanna burn!","D|Get me out of this fucking coffin!","G|My hands won't stop. My goddamn hands won't stop!","C|Hold it together! Look at me! Hold it together!","L|Our Father, who art in... oh shit, oh shit!","D|I can't see! I can't fucking see anything!","L|There's blood on the shells! Whose blood is that?!","G|Kill him, kill him, kill him, kill him!","C|Shut up and fight! Shut the fuck up and fight!","D|We're gonna die in this ditch! I know it!","L|Mama. Oh God, Mama.","G|He's got us! He's fucking got us!"]),
 fight:S(["C|Keep moving. A parked tank's a dead tank."],["C|Get us behind something! Anything!","D|Hang on, I'm gonna make him work for it!","G|Come on, show me your side, you ugly bastard.","L|Keep shooting! I'll keep loading!","C|Smoke, use the smoke!","G|Hold her still for one goddamn second!","D|You want still or you want alive? Pick one!","L|Is it always this fucking loud?!","C|Don't give him the side! Keep your nose on him!","D|I'm zigging! You want me to zag?!","G|Where'd he go? Where'd that bastard go?","C|Hit them back! Hit them the fuck back!","L|What do you need? AP? Tell me what you fucking need!","D|There's a wall! I'm going for the wall!","G|I had him! I goddamn had him!"]),
 spotted:S(["C|Enemy armor. Gunner, get on him.","G|I see him. I see the bastard."],["C|Tank! Enemy tank! Get on him!","G|There he is! There's the son of a bitch!"]),
 hit_taken:S(["L|Knock, knock. Asshole.","D|There goes the paint.","G|Everybody still got all their parts?","C|He's got our range. Let's not be here."],["C|Where is he? Somebody find that fucker!","L|Light! I can see daylight through the side!","D|She's taking it! Come on, girl, take it!","G|Son of a bitch! Right in the teeth!"]),
 pen_given:S(["G|Knock, knock, motherfucker.","L|That one had my name on it. I wrote it.","C|He felt that. Do it again."],["C|You hurt him! Finish him!","L|Yes! Again! Here's another one!","G|In and out the other goddamn side!"]),
 kill:S(["G|Goodnight, sweetheart.","C|He's cooked. Find me another.","D|Hell of a bonfire.","L|That's one for the wall.","G|And stay dead.","C|Beautiful. Ugly, but beautiful."],["L|Burn! Burn, you son of a bitch!","D|He's done! Move, move, move!","C|That's how you do it! Next!","G|I got him! Tell me you all saw that!"]),
 ricochet_given:S(["G|Like throwing rocks at a goddamn bank vault.","L|I carried that one all morning, and it bounced.","C|Stop scratching his paint. Hit the side."],["L|Are we even hurting him?!","C|Side! Shoot him in the fucking side!"]),
 ricochet_taken:S(["D|Thank you, Detroit.","G|Bounced off. God bless fat armor.","C|He'll have to do better than that."],["G|Bounced! Kiss my ass, Fritz!","C|It bounced! Hit him before he tries again!","D|Ha! Ha! Oh God. Oh, that bounced."]),
 near_miss:S(["G|He's a lousy shot. Let's keep it that way.","L|That one parted my hair, and I'm inside.","C|Close only counts in horseshoes."],["L|That was meant for us! That was for us!","G|He's walking them in! Move this thing!"]),
 reloaded:S(["L|She's loaded. Say please.","L|Round's in. Clear.","L|Up. Don't waste it.","L|Another one in the pipe.","L|Loaded. That one's from my mother."],["L|She's in! Send it!","L|Loaded! Kill the bastard!","L|Go! Go! Fire!"]),
 miss:S(["G|That one's on me. Son of a bitch.","L|You know how heavy those are?","D|You hit a field. Congratulations."],["L|Hit something, for Christ's sake!","G|Goddamn it! Again! Load it again!"]),
 repaired:S(["D|There. Good as new. Don't look too close.","L|It's fixed? What's that part left over?"],["D|It'll hold! I think it'll hold! Go!"]),
 engine_out:S(["D|She's dead. Somebody get out and push."],["L|Why'd we stop? Why the fuck did we stop?!"]),
 low_health:S(["C|One more good hit and we walk home.","L|I can see grass through the floor."],["G|This thing's a goddamn colander!"])
},VUS:{
 start:S(["C|All right, saddle up. We're rolling.","D|Hundred degrees in here and it's not even noon.","L|One in the tube. Let's go make some noise.","G|Sight's fogged up again. I hate this country."]),
 newtank:S(["C|New track. Try to bring this one back.","L|Somebody died in here. I can smell it."]),
 cap:S(["C|That's our real estate now. Hold it.","G|We took it. We'll give it back next week, watch."],["C|It's ours! Dig in, they're coming back!"]),
 cap_lost:S(["C|They took it back. Turn us around.","L|What the hell are we even fighting for that dirt for?"]),
 friend_kill:S(["G|Somebody got one. About damn time.","L|Get some! That's how you do it!"]),
 friendly_lost:S(["D|I had cards with those guys last night.","C|One of ours is gone. Stay on your guns."],["L|They're burning! Oh man, they're burning!","G|Where'd it come from? Treeline! Check the treeline!"]),
 last_one:S(["C|We're the last track running. Heads up."],["L|We're all alone out here, man! We're all alone!"]),
 inf_kill:S(["G|Coax is earning its pay.","C|Keep it on that treeline."],["G|They just keep coming! They just keep fucking coming!"]),
 ammo_low:S(["L|Running low on rounds. Make 'em count."],["L|We're almost dry! We're almost fucking dry!"]),
 repairing:S(["D|Cover me. I'm not dying with a wrench in my hand."],["D|I'm working on it! Keep 'em off me!"]),
 panic:S(["C|Easy. Breathe. Do your job."],["L|I'm short! I'm supposed to go home, man! I'm short!","D|Get me the fuck out of here!","G|They're everywhere! They're in the goddamn trees!","C|Stay with me! Stay on that gun!","L|This is bullshit! This is such bullshit!"]),
 fight:S(["C|Keep it moving, driver. Don't park it."],["C|Put fire on that treeline!","D|Hang on! I'm getting us out of the open!","L|Keep shooting, man, just keep shooting!","G|I can't see shit through this smoke!","C|Don't stop! Do not stop this thing!","L|Tell me when, man, I got one ready!","D|I'm flooring it! This is all she's got!","G|Come on, Charlie, show me your ass!"]),
 kill:S(["G|Lit him up.","L|Get some.","C|Scratch one. Keep scanning."],["G|Burn, motherfucker! Burn!","L|Got him! Fuck yeah, got him!"]),
 pen_given:S(["G|Right through the front door.","C|Good round. Put another one in him."],["G|Eat that, motherfucker!"]),
 near_miss:S(["D|Whoa. That one had our name on it.","L|I hate this place. I fucking hate this place."],["L|Incoming! Oh shit, incoming!"]),
 hit_taken:S(["L|Man, what the fuck was that?","D|She's still rolling. Don't ask me how."],["G|Son of a bitch, my ears!","L|Holy shit, we're hit, man, we're hit!"]),
 reloaded:S(["L|Up. Light him up.","L|Round's in. Don't miss."],["L|Up! Get some!"])
},GER:{
 start:S(["C|Aufwachen, Männer. Es geht los.^Wake up, men. Here we go.","D|Er läuft. Fragt mich nicht, wie lange.^She's running. Don't ask me for how long.","L|Die erste ist drin. Bringen wir's hinter uns.^First one's in. Let's get it over with."]),
 cap:S(["C|Der Punkt gehört uns. Augen auf.^The point is ours. Eyes open.","G|Wir haben ihn. Mal sehen, wie lange.^We've got it. Let's see for how long."],["C|Er gehört uns! Jetzt halten, verdammt!^It's ours! Now hold it, damn it!"]),
 cap_lost:S(["C|Punkt verloren. Wenden.^Point lost. Turn around.","D|Und die ganze Fahrt umsonst. Wunderbar.^And all that driving for nothing. Wonderful."]),
 friend_kill:S(["C|Guter Abschuss da drüben.^Good kill over there.","G|Das war meiner, ihr Diebe.^That was mine, you thieves."]),
 friendly_lost:S(["D|Den Fahrer kannte ich. Scheiße.^I knew that driver. Shit.","L|Ist da jemand rausgekommen?^Did anybody get out of there?"],["L|Die verbrennen! Oh Gott, die verbrennen!^They're burning! Oh God, they're burning!","C|Nicht hinsehen! Augen nach vorn!^Don't look! Eyes front!"]),
 last_one:S(["C|Wir sind die Letzten. Wachsam bleiben.^We're the last ones. Stay alert."],["L|Wir sind ganz allein! Alle sind weg!^We're all alone! They're all gone!"]),
 ammo_low:S(["L|Wenig Granaten. Ziel gefälligst ordentlich.^Not many shells. Aim properly, will you."],["L|Wir haben fast nichts mehr! Scheiße!^We've got almost nothing left! Shit!"]),
 repairing:S(["D|Alle raus. Und bringt den großen Hammer mit.^Everybody out. And bring the big hammer."],["C|Beeilung! Wir stehen hier wie auf dem Präsentierteller!^Hurry! We're sitting here on a silver platter!"]),
 panic:S(["C|Ruhig. Atmen. Wir hatten schon Schlimmeres.^Easy. Breathe. We've had worse."],["L|Ich will nicht verbrennen! Bitte nicht!^I don't want to burn! Please, no!","D|Holt mich aus diesem verdammten Sarg raus!^Get me out of this damned coffin!","C|Reißt euch zusammen, verdammt noch mal!^Pull yourselves together, damn it!","G|Schieß, schieß, schieß! Wo ist er?!^Shoot, shoot, shoot! Where is he?!","L|Mutter. Oh Gott, Mutter.^Mother. Oh God, Mother."]),
 fight:S(["C|In Bewegung bleiben. Wer steht, ist tot.^Keep moving. Whoever stops is dead."],["C|Deckung suchen! Irgendwas!^Find cover! Anything!","G|Halt die Kiste doch mal still!^Hold this crate still, will you!","D|Willst du stillstehen oder leben?!^Do you want to stand still, or live?!"]),
 kill:S(["G|Gute Nacht, Schätzchen.^Goodnight, sweetheart.","D|Schönes Feuerchen.^Nice little fire.","C|Der ist hin. Such mir den Nächsten.^He's done. Find me the next one."],["L|Brenn, du Schwein! Brenn!^Burn, you swine! Burn!"]),
 reloaded:S(["L|Drin. Sag bitte.^It's in. Say please.","L|Rohr ist voll. Los.^Tube's full. Go."],["L|Drin! Mach ihn kalt!^It's in! Finish him!"])
}};
// short exchanges, one line after the other; the first words must work without knowing what was said before
const TALK={US:{any:[
 ["L|Anybody got a smoke?","G|You're sitting on forty high explosive shells, genius.","L|So that's a no?"],
 ["D|What are you gonna do when this is over?","L|Sleep. For a goddamn year."],
 ["G|You ever think about the guy in the other tank?","C|Only until he stops moving."],
 ["L|What's that smell?","D|That's the engine.","G|That's not the fucking engine, Murphy."],
 ["D|Who's been writing on my dashboard?","L|It's art.","D|It's a pair of tits.","L|It's good art."],
 ["L|I got a letter from my girl.","G|She leave you?","L|She named the dog after me."],
 ["C|How are we on fuel?","D|Half a tank. And a whole lot of prayer."],
 ["G|I can't feel my ass.","L|Nobody asked you to."],
 ["L|My mother thinks I'm a cook.","C|You are. I've seen what you do to people."],
 ["D|I used to drive a milk truck.","G|That explains the stops."],
 ["L|Coffee's cold.","C|Coffee's always cold.","L|It's also not coffee."],
 ["G|I'd kill for a steak.","L|You've killed for less."],
 ["D|You hear that noise?","C|What noise?","D|Never mind. It stopped. That's worse."],
 ["L|How thick is our armor again?","D|Thick enough. Don't look it up."],
 ["G|Five bucks says I get the next one.","L|You still owe me from the last one."],
 ["C|Quit singing back there.","L|I wasn't singing.","C|Then quit whatever the hell that was."],
 ["L|You think they've got better food than us?","G|A dead rat's got better food than us."],
 ["D|My wife says I snore.","L|Your wife's a goddamn saint."],
 ["C|Keep your eyes open. It's too quiet.","G|I like quiet.","C|Quiet's when they're aiming."],
 ["L|Hey. Are we winning?","C|We're still here, aren't we?"],
 ["G|Who touched my sight?","L|Nobody touched your fucking sight.","G|It's got jam on it."],
 ["L|If I die, don't let the chaplain talk.","C|If you die, I'm keeping your socks."]
 ],move:[
 ["C|Watch that ditch.","D|What ditch?","L|Jesus Christ, that ditch!"],
 ["G|Could you hit every hole in the road?","D|I missed one. Want me to go back?"],
 ["D|She's pulling to the left again.","C|Then steer to the goddamn right."],
 ["L|Are we lost?","C|We're not lost.","L|We passed that cow twice."],
 ["L|I just hit my head.","D|Did you dent anything?","L|Fuck you."],
 ["C|Slow down before the corner. I want to look first.","D|You look. I'll pray."],
 ["D|Ride's nice today, huh?","G|I bit my fucking tongue."]
 ],carentan:[["D|These streets are too goddamn narrow.","C|Watch the windows. Every one of 'em."],["G|Pretty church.","C|Pretty good spot for a gun, too."]],
 sme:[["L|Is that a parachute on the steeple?","C|Poor bastard hung there for hours."],["D|Nice little village.","G|Was."]],
 smdm:[["L|My map says we've been here already.","C|Every village looks the same with the roofs gone."]],
 utah:[["D|I've got sand in my gears.","L|I've got sand in my ass. We all got problems."],["L|I'm never going to a beach again.","G|Not even with a girl?","L|Maybe with a girl."]],
 omaha:[["L|I still can't get the salt out of my mouth.","C|Don't think about the beach. Drive."],["D|Look at that shingle. Look at all of it.","C|Eyes front, driver."]],
 foy:[["L|I can't feel my fucking fingers.","G|Hold a shell.","L|The shell's colder than I am."],["D|The oil's gone thick as mud in this cold.","C|Keep her running. If she stops, she stays."],["G|You could fry an egg in here in July.","L|Shut up about July."]],
 hurtgen:[["L|I hate these trees.","C|The trees hate you back. Watch for bursts."],["D|I can't see ten yards in here.","C|Neither can they. I hope."]],
 phl:[["D|One road in. Water on both sides. Beautiful.","C|Just keep her on the road."]],
 },VUS:{any:[
 ["L|How many days you got left?","G|Don't ask me that. That's bad luck, man."],
 ["D|It's gonna rain.","L|It's always gonna fucking rain."],
 ["L|Anybody got a cold beer?","C|Anybody got a cold anything?"],
 ["G|What are you gonna do back in the world?","D|Drive something with air conditioning."],
 ["C|Watch the treeline.","G|It's all treeline."],
 ["L|You believe what they say on the radio back home?","C|I believe that treeline over there."],
 ["D|I got a leech on me. I got a leech on me!","L|Don't look at me, I'm not kissing it."]
 ],move:[["C|Watch for wires on this road.","D|I'm watching. I'm watching everything."],["L|I'd rather walk.","G|You would not rather walk."]]
 },GER:{any:[
 ["L|Hat einer eine Zigarette?^Anybody got a cigarette?","G|Du sitzt auf vierzig Granaten, du Idiot.^You're sitting on forty shells, you idiot."],
 ["D|Was machst du nach dem Krieg?^What will you do after the war?","L|Schlafen. Ein ganzes Jahr.^Sleep. For a whole year."],
 ["L|Was stinkt hier so?^What stinks in here?","D|Das ist der Motor.^That's the engine.","G|Das ist nicht der Motor.^That is not the engine."],
 ["C|Wie viel Sprit haben wir noch?^How much fuel do we have left?","D|Genug für hin. Zurück wird schwierig.^Enough to get there. Getting back will be tricky."],
 ["L|Gewinnen wir eigentlich?^Are we actually winning?","C|Frag nicht so dumm. Lade.^Don't ask stupid questions. Load."],
 ["G|Ich würde für ein Schnitzel töten.^I'd kill for a schnitzel.","L|Du hast schon für weniger getötet.^You've killed for less."]
 ],move:[["G|Kannst du noch ein Loch mitnehmen?^Could you hit one more hole?","D|Eins hab ich verpasst. Soll ich zurückfahren?^I missed one. Shall I go back?"],["L|Haben wir uns verfahren?^Are we lost?","C|Wir haben uns nicht verfahren.^We are not lost.","L|Die Kuh kenne ich doch.^I know that cow."]]}
};
const L=A.callouts&&A.callouts.lines;
if(L)for(const s in NEW)if(L[s])for(const k in NEW[s]){const d=L[s][k]||(L[s][k]={calm:[],scared:[]});for(const m of['calm','scared'])d[m]=(d[m]||[]).concat(NEW[s][k][m])}
A.crewTalk=TALK;A.crewNew=NEW;
})(window.AH);
