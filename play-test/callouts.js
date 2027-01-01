// Crew callouts: the player's own crew (commander, gunner, loader, driver) calls out what is happening.
// Lines are info first, flavour second, with two moods: calm, and scared while the player is being engaged.
// Output: one subtitle line (DOM, classes prefixed co-) and optional browser speech. Harmless when window.__HEADLESS.
//
// API (window.AH.callouts):
//   reset()                         at match start: clears queue, cooldowns, subtitle, speech
//   event(kind, data)               see KINDS below
//   update(dt, {player, underFire}) every frame; player.team 'US'|'GER' picks the crew's voice (with A.era==='vn': Vietnam-era US crew, or the NVA crew in Vietnamese); player.alive===false silences them
//   busy()                          true while a crew line is showing (other speech can hold off)
//   clockWord(n) / clockFromAngle(rel)   helpers: 2 -> "two o'clock"; clockDe(c) -> 'zwei Uhr' (German crews), clockVi (NVA); rel = radians from hull front, + = to the right
//   cfg, log, mute                  tuning, recent lines [{t,kind,role,text,mood,prio}], mute=true silences speech only
//
// KINDS and data:
//   spotted {veh, clock, range?}    veh: vehicle name from data.js, or 'infantry' | 'at_gun'; clock: string or 1..12; range in metres
//   hit_taken {zone?}               zone: 'hull'|'turret'|'engine'|'track'|'gun'
//   pen_given, ricochet_given, ricochet_taken, near_miss (a shell landed close to us)
//   miss {dir?}                     our shot missed; dir: 'short'|'over'|'left'|'right'
//   kill {veh?}, friendly_lost {veh?}
//   track_out, engine_out, on_fire, fire_out, low_health, repaired {what?:'track'|'engine'}
//   talk.js adds: start, newtank, cap, cap_lost, friend_kill, last_one, big_cat, inf_kill, ammo_low, restocked, repairing, turret_out, panic, fight
//   any event: delay (s before it may be said), ttl (s it stays fresh)
//   reloaded {ammo?}                ammo: 'AP'|'HE'|'WP': said after every reload, see loaderUp()
// Any event may pass {scared:true|false} to force the mood.
window.AH=window.AH||{};
(function(A){
'use strict';
const HEADLESS=()=>!!(window.__HEADLESS||A.HEADLESS);
// priority: 4 critical damage, 3 info, 2 results, 1 flavour
const PRIO={track_out:4,engine_out:4,on_fire:4,low_health:4,spotted:3,hit_taken:3,kill:2,pen_given:2,friendly_lost:2,repaired:2,fire_out:2,spam:3,bestjob:3,civilians:4,ambush:3,trap:3,shaken:1,ricochet_given:1,ricochet_taken:1,reloaded:1,miss:1,near_miss:1,
 turret_out:4,tk:3,cap:2,cap_lost:2,last_one:2,big_cat:2,ammo_low:2,repairing:2,start:1,newtank:1,friend_kill:1,inf_kill:1,restocked:1,panic:1,fight:1,talk:0};
const TTL={4:4,3:3,2:2.5,1:1.2,0:1};         // seconds a queued line stays fresh; an event can bring its own (data.ttl), and wait first (data.delay)
const COOL={civilians:9,ambush:20,trap:15,shaken:25,spam:3.5,spotted:4,hit_taken:5,ricochet_given:7,ricochet_taken:7,reloaded:16,miss:9,near_miss:11,low_health:20,friendly_lost:20,pen_given:7,
 cap:10,cap_lost:15,last_one:90,big_cat:45,ammo_low:60,repairing:15,friend_kill:30,inf_kill:25,restocked:30,panic:9,fight:12}; // min seconds between two lines of a kind
const CHANCE={reloaded:[0.4,0.35],ricochet_given:[0.7,0.8],ricochet_taken:[0.6,0.7],miss:[0.5,0.6],near_miss:[0.6,0.95],pen_given:[0.8,0.9],friend_kill:[0.4,0.25],inf_kill:[0.5,0.5],friendly_lost:[0.75,0.75]}; // [calm,scared] odds a flavour line is said at all
// kinds that may come again in a round when every line for them was heard, and the shortest time before the same one returns (s); all others are then left unsaid
const AGAIN={track_out:0,engine_out:0,on_fire:0,turret_out:0,low_health:0,civilians:0,ambush:0,trap:0,reloaded:0,repaired:0,fire_out:0,spotted:20,tk:20,hit_taken:60,ammo_low:60};
const cfg={pause:{3:0.25,2:0.5,1:1.4,0:0.35},talkEvery:[24,44],tenseEvery:[13,24],sameKind:0.6,gap:2.5,critGap:1.0,interruptGap:1.6,show:3.2,scaredHold:4,spotRepeat:10,gerVoicePref:['de-DE','de'],usVoicePref:['en-US','en'],ukVoicePref:['en-GB','en'],sovVoicePref:['ru-RU','ru'],nvaVoicePref:['vi']};
const ROLE={C:'COMMANDER',G:'GUNNER',L:'LOADER',D:'DRIVER'};
const ROLE_DE={C:'KOMMANDANT',G:'RICHTSCHÜTZE',L:'LADESCHÜTZE',D:'FAHRER'};
const ROLE_RU={C:'КОМАНДИР',G:'НАВОДЧИК',L:'ЗАРЯЖАЮЩИЙ',D:'МЕХВОД'};
const ROLE_VI={C:'CHỈ HUY',G:'PHÁO THỦ',L:'NẠP ĐẠN',D:'LÁI XE'};
const ROLEVOICE={C:{p:0.92,i:0},G:{p:0.96,i:1},L:{p:1.0,i:2},D:{p:0.86,i:3}}; // fallback voice never above pitch 1.0

// ---- lines: 'R|text', R = C/G/L/D. {veh} {clock} {range} {ammo} are filled in; a line whose field is missing is skipped.
const L={US:{
 spotted:{calm:['C|{veh}, {clock}.','C|Tank, {clock}. It\'s a {veh}.','G|I see a {veh}, {clock}.','C|Contact. {veh} at {clock}.','C|{veh} at {clock}, {range} yards.','D|{veh} out at {clock}.','C|Eyes {clock}. There\'s a {veh}.','G|Got a {veh} at {clock}, {range} yards.'],
  scared:['C|{veh}! {clock}! {clock}!','C|Christ, {veh} at {clock}!','G|{veh}, {clock}, he\'s right there!','C|Traverse {clock}! It\'s a {veh}!','C|{veh}, {clock}, {range} yards, move it!','D|{veh} at {clock}, he\'s on us!','C|{clock}! {veh}! Get on him!']},
 spotted_inf:{calm:['C|Infantry, {clock}.','G|Foot soldiers at {clock}.','C|Troops moving at {clock}. Hose \'em.','D|Men in the grass, {clock}.','C|Infantry at {clock}, {range} yards.'],
  scared:['C|Infantry {clock}, close!','G|They\'re right on us, {clock}!','C|Rocket team, {clock}! Get \'em!','D|Men running at us, {clock}!']},
 spotted_gun:{calm:['C|AT gun, {clock}.','G|Antitank gun at {clock}. I see the shield.','C|Gun position, {clock}. Careful.'],
  scared:['C|AT gun {clock}, he\'s laying on us!','G|Gun! {clock}! Hit it now!','C|Antitank gun {clock}! Back up, back up!']},
 hit_taken:{calm:['C|We\'re hit. Everybody okay?','D|Took one. Still running.','C|Hit on us. Keep going.','L|Something hit us. I\'m fine.'],
  scared:['C|We\'re hit! We\'re hit!','D|Jesus, that one rang the whole tank!','L|Is everybody alive? Sound off!','C|Direct hit! Keep it together!']},
 'hit_taken:hull':{calm:['D|Hit on the hull. Armor held.','C|Hull hit. We\'re okay.','D|Front plate took that one.'],scared:['D|Hull hit! Hull hit!','C|They\'re hammering the hull!','D|That one shook my teeth loose!']},
 'hit_taken:turret':{calm:['G|Turret took one. Sight\'s still good.','C|Turret hit. Traverse still works.'],scared:['G|Turret\'s hit, my ears are ringing!','L|Spall in the turret! I\'m okay, I\'m okay!']},
 'hit_taken:engine':{calm:['D|Hit in the engine deck. She\'s coughing.','D|Engine took a round. Losing some power.'],scared:['D|Engine hit! She\'s smoking!','D|They got the engine, she\'s dying on me!']},
 'hit_taken:track':{calm:['D|Hit on the running gear.','D|Track took one. Still holding.'],scared:['D|Track hit! She\'s pulling left!','D|Running gear\'s hit, hang on!']},
 'hit_taken:gun':{calm:['G|Gun\'s hit. Checking the breech.'],scared:['G|Something hit the barrel!','G|The gun\'s hit, I don\'t know if she\'ll fire!']},
 track_out:{calm:['D|Track\'s off. We\'re not going anywhere.','D|Thrown track. We\'re stuck.','C|Track\'s gone. Turret only, keep shooting.','D|Lost the track. Gonna need a minute.'],
  scared:['D|Track\'s hit! We\'re stuck!','D|Track\'s busted, we\'re a sitting duck!','C|We\'re immobilized! Keep that gun working!','D|Can\'t move! Track\'s gone!']},
 engine_out:{calm:['D|Engine\'s quit on me.','D|Engine\'s out. We\'re stopped.','C|No power. Gunner, you\'re all we\'ve got.'],
  scared:['D|Engine\'s dead! Engine\'s dead!','D|She won\'t turn over, we\'re stuck here!','C|Engine\'s knocked out, we\'re a target!']},
 repaired:{calm:['D|All patched up. Ready to roll.','D|Fixed. We can move.'],scared:['D|Fixed, let\'s get out of here!','D|She\'s good, go, go!']},
 'repaired:track':{calm:['D|Track\'s back on. Ready to roll.','D|Track\'s fixed.'],scared:['D|Track\'s on, let\'s get out of here!']},
 'repaired:engine':{calm:['D|Engine\'s running again.','D|Got her started. We\'re moving.'],scared:['D|She\'s running, go, go!']},
 on_fire:{calm:['D|Fire in the engine bay. Pulling the extinguisher.','C|We\'ve got a fire. Handle it.'],
  scared:['D|Fire! We\'re burning!','C|Fire in the back! Put it out!','L|I smell gas, we\'re on fire!']},
 fire_out:{calm:['D|Fire\'s out.','C|Fire\'s out. Good work.'],scared:['D|Fire\'s out, thank God!','D|It\'s out, it\'s out!']},
 low_health:{calm:['C|She can\'t take much more.','D|We\'re in rough shape.'],scared:['C|One more hit and we\'re done!','D|She\'s falling apart, pull back!','C|We need to get out of here, now!']},
 pen_given:{calm:['G|Penetration.','C|Good hit. You got inside him.','G|That went in.','C|Hit. Again, same spot.'],scared:['G|Got him! Went right in!','C|Pen! Hit him again, quick!','G|That one went through!']},
 ricochet_given:{calm:['G|Bounced off him.','C|Glanced off. Aim lower.','G|No good, it skipped off.','C|Didn\'t go in. Find a weak spot.'],scared:['G|It bounced! It bounced!','C|Nothing! He\'s too thick!','G|Won\'t go in, what do I do?']},
 ricochet_taken:{calm:['D|That one skipped off us.','C|Glancing hit. We\'re fine.','L|Ricochet. Lucky.'],scared:['D|That one bounced, God, that was close!','C|Bounced! Keep moving!','L|Lord, that one nearly had us!']},
 kill:{calm:['C|Target\'s burning. Nice shooting.','G|He\'s done.','C|That\'s a kill. Next one.','L|Scratch one {veh}.','C|{veh} is knocked out.'],
  scared:['G|Got him! Got the son of a gun!','C|He\'s burning! Who\'s next?','G|{veh} down! He\'s down!','C|Got him! Don\'t stop now!']},
 reloaded:{calm:['L|Up.','L|Loaded.','L|{ammo} up.','L|Gun\'s ready.'],scared:['L|Up! Up!','L|Loaded, fire, fire!','L|Ready! Shoot him!','L|{ammo} up! Go!']},
 miss:{calm:['C|Miss. Adjust and fire again.','C|No hit. Take your time.'],scared:['C|Missed! Hit him, hit him!','G|Missed, reloading, come on!']},
 'miss:short':{calm:['C|Short. Come up a hair.','C|Short. Add a little.'],scared:['C|Short! Raise it!']},
 'miss:over':{calm:['C|Over. Drop it down.','C|Over him. Come down.'],scared:['C|Over! Too high!']},
 'miss:left':{calm:['C|Left of him. Bring it right.'],scared:['C|Left! Come right!']},
 'miss:right':{calm:['C|Right of him. Come left.'],scared:['C|Right! Come left!']},
 near_miss:{calm:['C|That was close.','D|Rounds landing near us.','L|Felt that one.'],scared:['C|Christ, they\'ve got us bracketed!','D|That one nearly took the hatch off!','L|They\'re zeroing in on us!','C|Move, move, they\'ve got our range!']},
 friendly_lost:{calm:['C|We lost a {veh}.','C|One of ours is burning.'],scared:['C|They got one of ours!','D|{veh} just brewed up next to us!']}
},GER:{
 spotted:{calm:['C|Achtung, {veh}, {clock}.','C|Panzer, {clock}. Ein {veh}.','G|{veh} im Visier, {clock}.','C|Feindlicher {veh}, {clock}, {range} Meter.','C|Feindberührung. {veh}, {clock}.','D|Ich sehe einen {veh}, {clock}.','G|{veh} auf {clock}, {range} Meter.'],
  scared:['C|Achtung! {veh}, {clock}!','C|Mein Gott, {veh} auf {clock}!','G|{veh}! {clock}! Der zielt auf uns!','C|Turm auf {clock}, schnell! {veh}!','C|{veh}, {clock}, {range} Meter, los, los!','D|{veh} auf {clock}, der ist direkt an uns dran!']},
 spotted_inf:{calm:['C|Infanterie, {clock}.','G|Soldaten auf {clock}. MG bereit.','C|Feindliche Truppen, {clock}.','C|Infanterie auf {clock}, {range} Meter.'],
  scared:['C|Infanterie, {clock}, ganz nah!','G|Panzerabwehrtrupp auf {clock}! Schnell!','C|Die kriechen an uns ran, {clock}!']},
 spotted_gun:{calm:['C|Pak, {clock}.','G|Geschützstellung auf {clock}.'],scared:['C|Achtung, Pak, {clock}!','G|Geschütz auf {clock}, der hat uns!']},
 hit_taken:{calm:['C|Treffer. Wir sind getroffen, aber alles in Ordnung.','D|Treffer kassiert. Fahre weiter.','C|Wir haben einen abgekriegt. Meldung!','L|Irgendwas hat uns getroffen. Alles gut.'],
  scared:['C|Treffer! Wir sind getroffen!','D|Mein Gott, das hat alles durchgeschüttelt!','C|Wieder getroffen! Haltet durch, Kameraden!','L|Lebt noch jeder? Meldung!']},
 'hit_taken:hull':{calm:['D|Treffer an der Wanne. Die Panzerung hat gehalten.','C|Treffer auf die Bugplatte. Kein Schaden.'],scared:['D|Wannentreffer! Die haben sich eingeschossen!','C|Die hämmern dauernd auf die Wanne!']},
 'hit_taken:turret':{calm:['G|Turmtreffer. Optik ist klar.','C|Der Turm hat einen abgekriegt. Dreht noch.'],scared:['L|Turmtreffer! Splitter überall!','G|Der Turm ist getroffen, mein Kopf!']},
 'hit_taken:engine':{calm:['D|Motor getroffen. Wir verlieren Leistung.','D|Treffer im Motorraum. Er läuft noch.'],scared:['D|Motortreffer! Rauch, Rauch!','D|Der Motor ist getroffen, er stirbt!']},
 'hit_taken:track':{calm:['D|Kette getroffen. Sie hält noch.','D|Laufwerk getroffen. Wir fahren noch.'],scared:['D|Kettentreffer! Er zieht zur Seite!','D|Die Kette ist getroffen, festhalten!']},
 'hit_taken:gun':{calm:['G|Kanone getroffen. Ich prüfe das Rohr.'],scared:['G|Die Kanone ist getroffen!']},
 track_out:{calm:['D|Kette gerissen. Wir sitzen fest.','D|Die Kette ist runter. Kann nicht fahren.','C|Bewegungsunfähig. Richtschütze, weiter feuern.'],
  scared:['D|Die Kette ist weg! Wir sitzen fest!','D|Kette gerissen! Wir kommen nicht weg!','C|Wir stecken im Freien fest! Feuer, Feuer!']},
 engine_out:{calm:['D|Der Motor ist aus.','D|Motor ist tot. Wir stehen.','C|Kein Motor. Wir kämpfen von hier aus.'],
  scared:['D|Motor ist tot! Er springt nicht an!','C|Motor ausgefallen! Wir sind eine Zielscheibe!','D|Nichts! Der Motor ist hin!']},
 repaired:{calm:['D|Instandsetzung fertig. Wir können fahren.','D|Repariert. Bereit.'],scared:['D|Repariert! Los, bring uns raus!','D|Fertig! Los, los!']},
 'repaired:track':{calm:['D|Kette ist repariert. Bereit.','D|Die Kette ist wieder drauf.'],scared:['D|Kette ist drauf! Los, los!']},
 'repaired:engine':{calm:['D|Motor läuft wieder.','D|Der Motor läuft.'],scared:['D|Er läuft! Los, los!']},
 on_fire:{calm:['D|Feuer im Motorraum. Feuerlöscher!','C|Feuer an Bord. Löschen!'],scared:['D|Feuer! Wir brennen!','L|Feuer! Feuer hinten!','C|Löschen, schnell, schnell!']},
 fire_out:{calm:['D|Feuer ist aus.','C|Feuer ist aus. Gut.'],scared:['D|Es ist aus! Gott sei Dank!','D|Feuer ist aus, Feuer ist aus!']},
 low_health:{calm:['C|Viel hält er nicht mehr aus.','D|Der Panzer ist schwer beschädigt.'],scared:['C|Noch ein Treffer und wir sind erledigt!','D|Zurück, er fällt auseinander!','C|Wir müssen hier raus, sofort!']},
 pen_given:{calm:['G|Durchschlag.','C|Treffer. Du bist durchgekommen.','G|Ging durch. Gut.','C|Guter Treffer. Nochmal.'],scared:['G|Treffer! Glatt durch!','C|Ja! Nochmal drauf, schnell!','G|Der ging rein!']},
 ricochet_given:{calm:['G|Abgeprallt.','G|Abpraller. Seine Panzerung ist dick.','C|Kein Durchschlag. Tiefer zielen.'],scared:['G|Abgeprallt! Nichts!','C|Nein, nein, der geht nicht rein!','G|Seine Panzerung ist zu dick!']},
 ricochet_taken:{calm:['D|Bei uns abgeprallt.','C|Streifschuss. Alles gut.','L|Abpraller. Glück gehabt.'],scared:['D|Abgeprallt, mein Gott, war das knapp!','C|Abgeprallt! Weiterfahren!','L|Der hätte uns fast erwischt!']},
 kill:{calm:['C|Er brennt. Gut gemacht.','G|Ziel vernichtet.','C|{veh} vernichtet. Nächster.','L|Ein {veh} weniger.'],
  scared:['G|Erwischt! Er brennt!','C|Ja! Der ist erledigt! Nächster!','G|{veh} ist hin!','C|Erwischt! Weiter, weiter!']},
 reloaded:{calm:['L|Geladen.','L|Fertig.','L|{ammo} geladen.','L|Bereit.'],scared:['L|Geladen! Feuer!','L|Bereit, schießen, schießen!','L|Geladen! Schnell!','L|{ammo} geladen! Feuer!']},
 miss:{calm:['C|Daneben. Korrigieren und feuern.','C|Kein Treffer. Ruhig, nochmal.'],scared:['C|Daneben! Nochmal, schnell!','G|Daneben! Laden, laden!']},
 'miss:short':{calm:['C|Zu kurz. Etwas höher.'],scared:['C|Kurz! Höher!']},
 'miss:over':{calm:['C|Zu weit. Tiefer.','C|Zu hoch. Runter damit.'],scared:['C|Zu hoch! Tiefer!']},
 'miss:left':{calm:['C|Links vorbei. Nach rechts korrigieren.'],scared:['C|Links! Rechts korrigieren!']},
 'miss:right':{calm:['C|Rechts vorbei. Nach links korrigieren.'],scared:['C|Rechts! Links korrigieren!']},
 near_miss:{calm:['C|Das war knapp.','D|Einschläge neben uns.','L|Das war nah.'],scared:['C|Die haben uns eingegabelt! Fahren!','D|Das hätte uns fast getroffen! Mein Gott!','L|Die schießen sich auf uns ein!']},
 friendly_lost:{calm:['C|Wir haben einen {veh} verloren.','C|Ein eigener Panzer brennt.'],scared:['C|Die haben einen von uns erwischt!','D|Unser {veh} brennt! Mein Gott!']}
}};

// ---- Vietnam (A.era==='vn'): US crews in Vietnam-era phrasing (metres, "on the way", "up"); NVA crews in Vietnamese only, like the German crews' own language
// British crew (Allied side on maps with allies:'UK', see A.allies). Stiff upper lip, understatement, tea; ranges in yards.
// A line may carry a spoken form after '~' (shown text ~ spoken text); see ukSay() for the default phonetic touches.
const UK={
 spotted:{calm:["C|I say, chaps. Rather a large {veh}. {clock}.","C|{veh}, {clock}.","C|Hello, hello. {veh}, {clock}.","C|Ah. {veh}. {clock}. How very tiresome.","C|Right then, chaps. {veh}, {clock}. Steady on.","C|I do believe that is a {veh}. {clock}.",
   "C|Visitor, I'm afraid. {veh}, {clock}.","C|Tally-ho. {veh}, {clock}.","C|Traverse right, there's a good chap. {clock}. Looks rather like a {veh}.","C|Contact. {veh}, {clock}, {range} yards.",
   "G|Oi oi! {veh}, {clock}.","G|Having a butcher's, guv. {veh}, {clock}.","G|Cor, look at the size of 'im. {veh}, {clock}.~Cor, look at the size of him. {veh}, {clock}.","D|Ey up. {veh}, {clock}.~Eh up. {veh}, {clock}.","D|{veh}, {clock}. Big lad, an' all.~{veh}, {clock}. Big lad, and all."],
  scared:["C|{veh}! {clock}! Quick as you like!","C|Good Lord! {veh}! {clock}!","C|{clock}! {clock}! {veh}, damn it!","C|Traverse, traverse! {clock}! {veh}!","C|I say, that is rather close! {veh}! {clock}!","C|Crikey! {clock}! {veh}!","C|Hurry up, man! {veh}! {clock}!","C|Bloody hell! {veh}! {clock}!",
   "G|Strewth! {veh}! {clock}!","G|Gordon Bennett! {veh}! {clock}!","G|Blimey! {veh}! {clock}! He's right on us!","D|Flippin' 'eck! {veh}! {clock}!~Flipping heck! {veh}! {clock}!","D|By 'eck! {veh}! {clock}! He's seen us!~By heck! {veh}! {clock}! He's seen us!"]},
 spotted_inf:{calm:["C|Infantry. {clock}.","C|Gentlemen on foot. {clock}. Do discourage them.","C|Bit of infantry. {clock}. Hose them down, would you?","C|Troops in the open. {clock}. Give them the Besa.","C|Infantry, {clock}, {range} yards.",
   "G|Squaddies in the hedge, guv. {clock}.","D|Lads in t'long grass. {clock}.~Lads in the long grass. {clock}.","D|Summat moving in them trees. {clock}."],
  scared:["C|Infantry! {clock}! Close!","C|Panzerschreck! {clock}! Get them!","C|Good Lord, they're in the ditch! {clock}!","G|They're right on us! {clock}!","G|Blimey, they're climbing on! {clock}!","D|Men running at us! {clock}! Shift 'em!~Men running at us! {clock}! Shift them!","D|Panzerfaust! {clock}! Mind thissen!~Panzerfaust! {clock}! Mind yourself!"]},
 spotted_gun:{calm:["C|Anti-tank gun. {clock}.","C|Eighty-eight, possibly. {clock}. Careful now.","C|Hidden gun. {clock}. Sneaky blighters.","C|Pak gun. {clock}. Let's not be hasty.","G|Gun position, guv. {clock}. I can see his shield.","D|Gun in them bushes. {clock}. I don't like it."],
  scared:["C|Anti-tank gun! {clock}! He's laying on us!","C|Eighty-eight! {clock}! Reverse, reverse!","G|Gun! {clock}! Knock it out!","G|Bleedin' eighty-eight! {clock}!~Bleeding eighty-eight! {clock}!","D|Gun! {clock}! I'm backing up, sir!"]},
 hit_taken:{calm:["C|We've been hit. Everyone all right?","C|Bit of a knock. Carry on.","C|Hit. Nothing to write home about.","C|How very rude. Carry on, chaps.","C|I say, someone appears to be shooting at us.","C|Mild inconvenience. Press on.",
   "G|Oi! That was out of order, that was.","G|Cheeky so-and-so tagged us one.","D|Took one. She's still going, mind.","D|She felt that. She's not happy, I'll tell thee that.","D|Ey up, summat's knocking on t'door.~Eh up, summat's knocking on the door.","L|Something hit us! I'm fine. I think. Is the tea all right?","L|Oh lor. Was that us?"],
  scared:["C|We're hit! Keep calm, keep calm!","C|Direct hit! Stiff upper lip, chaps!","C|Good Lord, that one hurt!","G|Bloody hell, that rang the whole tank!","G|Gordon Bennett! Me ears!~Gordon Bennett! My ears!","G|Strewth! They've got our number!",
   "D|By 'eck, that were a big 'un!~By heck, that was a big one!","D|She's taking a right hammering!","L|Is everyone alive? Sound off, please!","L|Oh crikey, oh crikey, I want my mum!","L|The tea! Never mind the tea, are we alive?"]},
 'hit_taken:hull':{calm:["D|Hull hit. Armour held. Good lass.","D|Front plate took that one. Proper British steel, that.","D|Right on t'nose. She'll live.~Right on the nose. She'll live.","C|Hull took it. We're quite all right."],
  scared:["D|Hull hit! Hull hit!","C|They're hammering the hull!","D|That one rattled me teeth!~That one rattled my teeth!","D|Flippin' 'eck, front plate's ringing!~Flipping heck, the front plate's ringing!"]},
 'hit_taken:turret':{calm:["G|Turret took one. Sight's still good, guv.","C|Turret hit. Traverse still works, thank heavens.","G|Bounced off me lid. Charming.~Bounced off my lid. Charming.","L|Was that the turret? Only I'd just made the tea."],
  scared:["G|Turret's hit! Me ears are ringing!~Turret's hit! My ears are ringing!","L|Spall! Spall in the turret! I'm all right, I'm all right!","C|Turret hit! Is the gunner alive?","G|Blimey, I can't see a flippin' thing!~Blimey, I can't see a flipping thing!"]},
 'hit_taken:engine':{calm:["D|Engine deck took one. She's coughing a bit.","D|Engine's hit. She's not happy, I'll tell thee that.","D|Losing power. She sounds like me nan's Hoover.~Losing power. She sounds like my nan's Hoover."],
  scared:["D|Engine hit! She's smoking!","D|They've got t'engine! Come on, lass!~They've got the engine! Come on, lass!","C|Engine hit! Keep her going, driver!"]},
 'hit_taken:track':{calm:["D|Hit on t'running gear.~Hit on the running gear.","D|Track took one. Still holding. Just.","D|Bogie wheel's took a knock. She'll pull a bit."],
  scared:["D|Track hit! She's pulling left!","D|Running gear's hit! Hold on to your hats!","D|Track's going! Hang on, lads!"]},
 'hit_taken:gun':{calm:["G|Gun's been hit. Checking the breech.","G|They've dinged me barrel, guv. Rude.~They've dinged my barrel, guv. Rude."],
  scared:["G|Something hit the barrel!","G|Gun's hit! Dunno if she'll fire, guv!~Gun's hit! Don't know if she'll fire, guv!","L|Is the gun broken? Do I still load it?"]},
 track_out:{calm:["D|Track's off. We're going nowhere, I'll tell thee that.","D|Thrown a track. That's us stuck.","D|Lost the track. Give us a minute, sir.","D|Track's come off. Bloody typical.","D|Well, that's torn it. Track's gone.",
   "C|Track's gone. Turret only, chaps. Keep shooting.","C|Immobilised. How frightfully inconvenient.","G|Sitting duck, then. Lovely.","L|Does this mean we've got time for tea?"],
  scared:["D|Track's gone! We're stuck!","D|We're a sitting duck out here!","D|Can't move! Bloody track's gone!","D|She won't budge! Nowt I can do!","C|We're immobilised! Keep that gun going!","C|Stuck fast! Shoot everything, chaps!","G|We're stuck! Right, nobody move. Not that we can.","L|We're stuck? We're stuck! Oh no, oh no!"]},
 engine_out:{calm:["D|Engine's packed up.","D|Engine's conked out. We're stopped.","D|She's died on me. Not a peep.","D|Engine's knackered, sir.","C|No power. Gunner, it's all on you now.","C|Engine out. We'll make our stand here, then.","G|Engine's gone? Brilliant. Absolutely brilliant.","L|Has the engine stopped? It's ever so quiet."],
  scared:["D|Engine's dead! Engine's dead!","D|She won't start! Come on, you daft lump!","D|Nowt! She's dead!","C|Engine's knocked out! We're a target!","C|Engine out! Shoot back, for heaven's sake!","L|Why aren't we moving? Why aren't we moving?"]},
 repaired:{calm:["D|All patched up. Ready to go.","D|Fixed. Good as new. Nearly.","D|Sorted. She's grand now.","D|That's her fixed. Champion.","G|Bob's your uncle. She's fixed."],scared:["D|Fixed! Let's get out of here!","D|She's good! Go, go!","D|Done! Hold on to summat!~Done! Hold on to something!"]},
 'repaired:track':{calm:["D|Track's back on. Ready to roll.","D|Track's fixed. Bit of string and hope.","D|Track's on. Don't ask how."],scared:["D|Track's on! Let's get out of here!","D|Track's back! Shift!"]},
 'repaired:engine':{calm:["D|Engine's running again.","D|Got her started. Off we go.","D|She's purring again. Lovely."],scared:["D|She's running! Go, go!","D|She's alive! Hang on!"]},
 on_fire:{calm:["D|Fire in the engine bay. Pulling the extinguisher.","D|She's smoking. Not the good kind.","C|We seem to be on fire. Deal with it, would you?","C|I say, is something burning? Ah. It's us.","G|Smells like Sunday roast in here. That's bad, innit?","L|Is that the kettle? Oh. Oh no, it's not the kettle."],
  scared:["D|Fire! We're burning!","D|We're brewing up! Out with it!","C|Fire in the back! Put it out!","C|Fire! Extinguisher, quick sharp!","L|I smell petrol! We're on fire!","G|We're cooking, guv! We're cooking!","L|Fire! Fire! I don't want to be toast!"]},
 fire_out:{calm:["D|Fire's out.","D|Fire's out. Bit singed, mind.","C|Fire's out. Well done, that man.","L|Fire's out. Can I put the kettle on now?"],scared:["D|Fire's out, thank God!","D|It's out! It's out!","L|It's out! Oh, thank heavens!"]},
 low_health:{calm:["C|She can't take much more.","C|Not looking terribly good, chaps.","C|We are, as they say, in a spot of bother.","D|We're in a right state.","D|She's held together with spit and string.","G|More holes than a tea strainer, this."],
  scared:["C|One more and we're done for!","C|Pull back! That's an order!","D|She's falling apart! Pull back!","L|I don't want to die before tea!","G|We need to scarper! Now!"]},
 pen_given:{calm:["G|Penetration.","G|Right up the jacksie, guv.","G|In like Flynn.","G|That went in lovely.","C|Good hit. You got inside him.","C|Jolly good. He felt that.","C|Again, same spot, please.","D|Ey up, that's gone in.~Eh up, that's gone in.","L|Did it go in? It went in! Brilliant!"],
  scared:["G|Got 'im! Right up the jacksie!~Got him! Right up the jacksie!","G|That one went through!","G|Have some of that!","C|Pen! Hit him again, quick!","C|Again! Again! Before he turns!","D|Go on, son! Again!","L|It went in! I'm loading, I'm loading!"]},
 ricochet_given:{calm:["G|Bounced off him.","G|Skipped off, guv. Like a pebble on the pond.","G|Rotten luck. Didn't go in.","C|Glanced off. Aim lower, would you?","C|Didn't take. Try somewhere softer.","C|I say, his armour is rather thick.","D|That bounced. You'll want summat bigger.","L|Did it bounce? It bounced, didn't it?"],
  scared:["G|It bounced! It bloody bounced!","G|Leave it out! Bounced again!","C|No pen! Hit him somewhere softer!","C|Bounced! Lower, man, lower!","L|Bounced? Oh no, now he's angry!"]},
 ricochet_taken:{calm:["D|That one skipped off us.","D|Bounced off. Good lass.","C|Glancing blow. We're quite fine.","C|Ricochet. How very sporting of him.","L|Ricochet. Lucky us. Phew.","G|Ha! Missed us, you mug!"],
  scared:["D|That were close!~That was close!","L|Bounced! Thank heavens!","G|Cor! Bounced right off!","C|Bounced! Keep moving, keep moving!"]},
 kill:{calm:["C|He's brewed up. Nice shooting.","C|That's a kill. Next one, please.","C|Splendid. {veh}, knocked out.","C|Splendid. Absolutely splendid.","C|Well done, gunner. Tea's on me.","C|Lovely shot. Right, who's next?",
   "G|Got 'im, guv. Bob's your uncle.~Got him, guv. Bob's your uncle.","G|He's done. Proper job.","G|Lovely jubbly.","L|Scratch one {veh}.","D|He's brewing up. Champion."],
  scared:["G|Got 'im! Got the blighter!~Got him! Got the blighter!","G|Got 'im! {veh}! Brewed up!~Got him! {veh}! Brewed up!","C|He's burning! Who's next?","C|Tally-ho! He's finished!","C|Got him! Don't stop now!","D|Get in! He's done!"]},
 reloaded:{calm:["L|Loaded.","L|Up.","L|{ammo} up.","L|Gun's ready, sir.","L|Loaded, sir. Sorry it took so long.","L|Ready when you are.","L|Up! Is it nearly tea time?","L|Loaded. Mind your fingers, sir.","L|Loaded. Have we any biscuits left?","L|Up. I think. Yes. Up.","L|Loaded! Ooh, that's a heavy one."],
  scared:["L|Loaded! Loaded!","L|Up! Fire, fire!","L|Ready! Give it to him!","L|{ammo} up! Go on!","L|Up! Oh God, up!","L|Loaded! Please hit him this time!","L|It's in! It's in! Shoot!","L|Loaded! Sorry, sorry, loaded!"]},
 miss:{calm:["C|Miss. Adjust and fire again.","C|No hit. Take your time.","C|Missed. Never mind, have another go.","C|Not quite, old boy. Again.","C|A miss. Do try to hit him this time.","G|Bloomin' 'eck. Missed.~Blooming heck. Missed.","G|Missed, guv. Sight's off. Honest.","D|You missed, lad. Again.","L|Did we miss? Sorry. Loading."],
  scared:["C|Missed! Hit him, hit him!","C|Missed, damn it! Again!","G|Missed! Reloading, come on!","G|Blast! Missed!","L|Missed? Oh no, oh no, loading!"]},
 'miss:short':{calm:["C|Short. Up a touch.","C|Short. Add a little, old boy.","C|Dropped short. Up fifty."],scared:["C|Short! Up! Up!","C|Short! Raise it, man!"]},
 'miss:over':{calm:["C|Over. Drop a touch.","C|Over him. Come down.","C|Sailed over, I'm afraid. Down a bit."],scared:["C|Over! Too high!","C|Over! Come down, come down!"]},
 'miss:left':{calm:["C|Left of him. Bring it right.","C|Wide left. A touch right, please."],scared:["C|Left! Come right!","C|Left, man! Right a bit!"]},
 'miss:right':{calm:["C|Right of him. Come left.","C|Wide right. Touch left, please."],scared:["C|Right! Come left!","C|Right, man! Left a bit!"]},
 near_miss:{calm:["C|That was close.","C|Steady on. That was a touch close.","C|I say, that was rather near.","D|Rounds landing near us.","D|That were close, sir.~That was close, sir.","L|Felt that one. Is my hair still on?","G|Cheeky. Just missed us.","G|Close shave, that."],
  scared:["C|Good God, they've got us bracketed!","C|Move, move, they've got our range!","D|That one nearly took the hatch off!","D|I'm moving, I'm moving!","L|They're zeroing in on us!","L|Make them stop, sir!","G|Blimey, that parted me hair!~Blimey, that parted my hair!"]},
 friendly_lost:{calm:["C|Poor show. We've lost a fine {veh}.","C|One of ours is burning. Poor devils.","C|Lost one. Poor sods.","D|Our lads are brewing up over there."],scared:["C|They've got one of ours!","D|Just brewed up next to us! {veh}!","G|They've done one of ours, the dirty rotters!","L|They got one! Oh God, they got one!"]},
 spam:{calm:["L|Steady on, I'm loading!","L|It isn't loaded yet, for heaven's sake!","L|Stop clicking the bloody trigger!","L|I've only got two hands, sir!","L|Would you care to load it yourself?","L|Clicking harder won't make me faster!","G|It's empty, guv. It goes bang when it's loaded.","L|Hold your horses!","C|Let the boy load, for goodness' sake!","L|Patience, sir! I'm only little!","L|I'm a loader, not a bloody magician!","D|Give over, lad. He's loading.","L|I'd load faster if someone made me a cuppa!"],
  scared:["L|Bloody hell, I'm trying!","L|Going as fast as I can!","L|Dropped it! Hang on, hang on!","L|Stop shouting, my hands are shaking!","L|One bloody second!","C|Load it! Load the gun!","L|Come on, get in there, you blighter!","L|Mum said I'd be a cook! A cook!","G|Leave it out, he's going as fast as he can!"]},
 bestjob:{calm:["G|Best job I ever had.","D|Best job I ever had. Honest.","L|Best job I ever had. Apart from the shelling.","C|Best job I ever had. Pass the tea."],scared:["G|Best job I ever had!","D|Best bloody job I ever had!","L|Best job I ever had!"]}
};
L.UK=UK;
// Soviet crew (Allied side on maps with allies:'SOV', see A.allies). Russian only; 'Russian^English' shows the English under it.
// Ranges in metres, clock as 'на три часа'. No pre-rendered pack (no male Russian Piper voice): the phone's ru-RU voice reads them.
const SOV={
 spotted:{calm:["C|{veh}, {clock}.^{veh}, {clock}.","C|Танк, {clock}. Это {veh}.^Tank at {clock}. It's a {veh}.","G|Вижу {veh}, {clock}.^I see a {veh}, {clock}.","C|Внимание. {veh}, {clock}, {range} метров.^Attention. {veh}, {clock}, {range} metres.","C|Противник. {veh}, {clock}.^Enemy. {veh}, {clock}.","D|{veh} {clock}, у опушки.^{veh} at {clock}, by the treeline.","G|{veh} в прицеле, {clock}.^{veh} in my sight, {clock}.","C|Немец на {clock}. {veh}.^German at {clock}. A {veh}."],
  scared:["C|{veh}! {clock}! Быстро!^{veh}! {clock}! Quick!","C|Мать честная, {veh}, {clock}!^Holy mother, {veh}, {clock}!","G|{veh}, {clock}, он прямо на нас!^{veh}, {clock}, he's right on us!","C|Башню {clock}! {veh}!^Turret {clock}! {veh}!","C|{veh}, {clock}, {range} метров, огонь, огонь!^{veh}, {clock}, {range} metres, fire, fire!","D|{veh} {clock}, он нас видит!^{veh} at {clock}, he sees us!"]},
 spotted_inf:{calm:["C|Пехота, {clock}.^Infantry, {clock}.","G|Немцы {clock}. Пулемёт готов.^Germans at {clock}. MG ready.","C|Пехота {clock}, {range} метров. Дай очередь.^Infantry {clock}, {range} metres. Give them a burst.","D|Солдаты в траве, {clock}.^Soldiers in the grass, {clock}."],
  scared:["C|Пехота {clock}, близко!^Infantry {clock}, close!","G|Фаустники {clock}! Бей их!^Panzerfaust men, {clock}! Get them!","D|Лезут на броню, {clock}!^They're climbing on the armour, {clock}!"]},
 spotted_gun:{calm:["C|Противотанковая пушка, {clock}.^Anti-tank gun, {clock}.","G|Орудие {clock}. Вижу щит.^Gun at {clock}. I see the shield."],
  scared:["C|Пушка {clock}! Он нас ловит!^Gun {clock}! He's laying on us!","G|Пушка {clock}! Дави её!^Gun {clock}! Crush it!","C|Восемь-восемь, {clock}! Назад!^Eighty-eight, {clock}! Back up!"]},
 hit_taken:{calm:["C|Попадание. Все целы?^We're hit. Everyone in one piece?","D|Получили. Идём дальше.^Took one. Moving on.","C|Попали в нас. Держимся.^They hit us. Holding.","L|Что-то ударило. Я в порядке.^Something hit us. I'm fine."],
  scared:["C|Попадание! Нас подбили!^We're hit! They got us!","D|Мать честная, всё звенит!^Holy mother, everything's ringing!","L|Живы? Отзовись!^Alive? Sound off!","C|Ещё попадание! Держитесь, братцы!^Hit again! Hold on, brothers!"]},
 'hit_taken:hull':{calm:["D|Попадание в корпус. Броня выдержала.^Hull hit. The armour held.","C|В лоб. Ничего, держит.^Right on the front. It's fine, it holds."],scared:["D|В корпус! В корпус!^Hull! Hull!","C|Лупят по корпусу!^They're pounding the hull!"]},
 'hit_taken:turret':{calm:["G|В башню. Прицел цел.^Turret hit. The sight's fine.","C|Башню задело. Поворачивается.^Turret's been hit. It still turns."],scared:["G|В башню! В ушах звенит!^Turret! My ears are ringing!","L|Окалина! Я цел, я цел!^Spall! I'm fine, I'm fine!"]},
 'hit_taken:engine':{calm:["D|Попали в моторное. Тянет хуже.^Hit in the engine bay. Less pull.","D|Мотор задело. Пока работает.^Engine's been hit. Still running for now."],scared:["D|Мотор! Дымит!^The engine! It's smoking!","D|Мотор подбили, глохнет!^They got the engine, it's dying!"]},
 'hit_taken:track':{calm:["D|Попали в ходовую. Держится.^Running gear hit. Holding.","D|Гусеницу задело. Едем.^Track's been hit. We're moving."],scared:["D|Гусеница! Тянет влево!^The track! She's pulling left!","D|Ходовую бьют, держитесь!^They're hitting the running gear, hold on!"]},
 'hit_taken:gun':{calm:["G|Попали в пушку. Проверяю.^The gun's been hit. Checking it."],scared:["G|Пушку задело! Не знаю, выстрелит ли!^The gun's hit! I don't know if she'll fire!"]},
 track_out:{calm:["D|Гусеница слетела. Стоим.^Track's off. We're stuck.","D|Разбили гусеницу. Не поеду.^They broke the track. I can't drive.","C|Стоим. Наводчик, бей дальше.^We're stopped. Gunner, keep firing."],
  scared:["D|Гусеницу сорвало! Стоим!^The track's torn off! We're stuck!","D|Мы как на ладони!^We're sitting in the open!","C|Обездвижены! Огонь, огонь!^Immobilised! Fire, fire!"]},
 engine_out:{calm:["D|Мотор заглох.^The engine stalled.","D|Двигатель встал. Стоим.^Engine's quit. We're stopped.","C|Мотора нет. Наводчик, вся надежда на тебя.^No engine. Gunner, it's all on you."],
  scared:["D|Мотор умер! Не заводится!^The engine's dead! It won't start!","C|Мотор подбит! Мы мишень!^Engine's knocked out! We're a target!","D|Ну давай же, родная!^Come on, my dear, come on!"]},
 repaired:{calm:["D|Починил. Можем ехать.^Fixed. We can go.","D|Готово. Едем.^Done. Let's go."],scared:["D|Готово! Уходим!^Done! Let's get out!","D|Починил! Вперёд, вперёд!^Fixed! Go, go!"]},
 'repaired:track':{calm:["D|Гусеницу натянул. Готов.^Track's back on. Ready.","D|Гусеница на месте.^The track's back on."],scared:["D|Гусеница на месте! Пошли!^Track's on! Go!"]},
 'repaired:engine':{calm:["D|Мотор снова работает.^The engine's running again.","D|Завёлся.^She started."],scared:["D|Завёлся! Пошли, пошли!^She's running! Go, go!"]},
 on_fire:{calm:["D|Пожар в моторном. Тушу.^Fire in the engine bay. Putting it out.","C|Горим. Огнетушитель!^We're burning. Extinguisher!"],scared:["D|Горим! Горим!^We're on fire! On fire!","L|Огонь сзади! Тушите!^Fire in the back! Put it out!","C|Огнетушитель, быстро!^Extinguisher, quick!"]},
 fire_out:{calm:["D|Потушил.^Fire's out.","C|Огонь потушен. Хорошо.^The fire's out. Good."],scared:["D|Потушил, слава богу!^It's out, thank God!","D|Всё, потух, потух!^That's it, it's out, it's out!"]},
 low_health:{calm:["C|Долго она не выдержит.^She won't hold out long.","D|Машина еле живая.^The tank is barely alive."],scared:["C|Ещё одно попадание, и нам конец!^One more hit and we're finished!","D|Назад! Разваливается!^Back! She's falling apart!","C|Уходим отсюда, сейчас же!^We're getting out of here, now!"]},
 pen_given:{calm:["G|Пробил.^Penetrated.","C|Хорошо. Попал внутрь.^Good. You got inside him.","G|Вошёл.^It went in.","C|Ещё раз, туда же.^Again, same spot."],scared:["G|Есть! Насквозь!^Yes! Straight through!","C|Пробил! Добивай, быстро!^Pen! Finish him, quick!","G|Вошёл, вошёл!^It went in, it went in!"]},
 ricochet_given:{calm:["G|Рикошет.^Ricochet.","C|Не пробил. Целься ниже.^No pen. Aim lower.","G|Отскочил. Толстый, гад.^It bounced off. He's thick, the bastard."],scared:["G|Рикошет! Не берёт!^Ricochet! It won't go in!","C|Не пробил! Бей в борт!^No pen! Hit him in the side!"]},
 ricochet_taken:{calm:["D|Рикошет от нас.^That one bounced off us.","C|Вскользь. Мы целы.^A glancing hit. We're fine.","L|Рикошет. Повезло.^Ricochet. Lucky."],scared:["D|Рикошет, мать честная, рядом!^Ricochet, holy mother, that was close!","C|Отскочил! Двигай, двигай!^It bounced! Move, move!"]},
 kill:{calm:["C|Горит. Хорошо стреляешь.^He's burning. Good shooting.","G|Готов.^He's done.","C|{veh} уничтожен. Следующий.^{veh} destroyed. Next.","L|Минус один {veh}.^One {veh} fewer."],
  scared:["G|Есть! Горит, гад!^Got him! He's burning, the bastard!","C|Готов! Следующего!^He's done! Next one!","G|{veh} горит!^The {veh} is burning!","C|За Родину! Горит!^For the Motherland! He's burning!"]},
 reloaded:{calm:["L|Готово.^Ready.","L|Заряжено.^Loaded.","L|{ammo} готов.^{ammo} ready.","L|Орудие готово.^Gun ready."],scared:["L|Готово! Огонь!^Ready! Fire!","L|Заряжено, бей, бей!^Loaded, hit him, hit him!","L|{ammo}! Огонь!^{ammo}! Fire!"]},
 miss:{calm:["C|Мимо. Поправь и бей.^Miss. Correct and fire.","C|Промах. Спокойно, ещё раз.^A miss. Easy, once more."],scared:["C|Мимо! Бей ещё!^Missed! Hit him again!","G|Мимо! Заряжай, заряжай!^Missed! Load, load!"]},
 'miss:short':{calm:["C|Недолёт. Чуть выше.^Short. A little higher."],scared:["C|Недолёт! Выше!^Short! Higher!"]},
 'miss:over':{calm:["C|Перелёт. Ниже.^Over. Lower."],scared:["C|Перелёт! Ниже!^Over! Lower!"]},
 'miss:left':{calm:["C|Левее прошёл. Бери правее.^Went left. Bring it right."],scared:["C|Левее! Правее бери!^Left! Bring it right!"]},
 'miss:right':{calm:["C|Правее прошёл. Бери левее.^Went right. Bring it left."],scared:["C|Правее! Левее бери!^Right! Bring it left!"]},
 near_miss:{calm:["C|Близко легло.^That landed close.","D|Рвётся рядом.^Shells bursting near us.","L|Почувствовал.^Felt that one."],scared:["C|Нас взяли в вилку! Двигай!^They've bracketed us! Move!","D|Чуть люк не снесло!^Nearly took the hatch off!","L|Пристреливаются по нам!^They're ranging in on us!"]},
 friendly_lost:{calm:["C|Потеряли {veh}.^We lost a {veh}.","C|Наш горит.^One of ours is burning."],scared:["C|Наших подбили!^They got one of ours!","D|{veh} горит рядом с нами!^The {veh} next to us is burning!"]},
 spam:{calm:["L|Да заряжаю я, заряжаю!^I'm loading, I'm loading!","L|Не дёргай спуск, командир!^Stop yanking the trigger, commander!","L|У меня две руки!^I've only got two hands!"],scared:["L|Сейчас, сейчас!^One second, one second!","L|Руки трясутся, не ори!^My hands are shaking, don't shout!"]},
 bestjob:{calm:["G|Лучшая работа в моей жизни.^Best job I ever had.","D|Лучшая работа, честное слово.^Best job ever, honest."],scared:["G|Лучшая работа в моей жизни!^Best job I ever had!"]}
};
L.SOV=SOV;
L.VUS={
 spotted:{calm:['C|Contact, {veh}, {clock}.','G|Identified, {veh} at {clock}.','C|Tank, {clock}. Looks like a {veh}.','C|{veh} at {clock}, {range} meters.','D|Got a {veh} out at {clock}.','G|I have a {veh}, {clock}, {range} meters.','C|Eyes {clock}, {veh} in the treeline.'],
  scared:['C|{veh}! {clock}! {clock}!','C|Contact {clock}! {veh}, fire, fire!','G|{veh} {clock}, he\'s laying on us!','C|Traverse {clock}! {veh}!','C|{veh}, {clock}, {range} meters, get on him!','D|{veh} at {clock}, he\'s right on top of us!']},
 spotted_inf:{calm:['C|Movement, {clock}. Troops in the open.','G|Dismounts at {clock}.','C|Infantry in the treeline, {clock}. Hose \'em down.','D|Guys in the elephant grass, {clock}.','C|Troops at {clock}, {range} meters.'],
  scared:['C|RPG team, {clock}!','G|They\'re in the wire, {clock}!','C|Sappers {clock}, close! Coax, coax!','D|B-40 at {clock}, get him!']},
 spotted_gun:{calm:['C|Recoilless at {clock}.','G|Gun position, {clock}. I see the muzzle flash.','C|AT gun dug in at {clock}. Careful.'],
  scared:['C|Recoilless {clock}, he\'s got us!','G|Gun! {clock}! Put a round on it!','C|AT gun {clock}! Back up, back up!']},
 hit_taken:{calm:['C|We\'re hit. Everybody okay?','D|Took one. Still running.','C|Hit on us. Keep rolling.','L|Something hit us. I\'m okay.'],
  scared:['C|We\'re hit! We\'re hit!','D|RPG! We took an RPG!','L|Sound off! Everybody alive?','C|Direct hit! Hold it together!']},
 'hit_taken:hull':{calm:['D|Hull hit. Armor held.','C|Took one on the glacis. We\'re okay.'],scared:['D|Hull hit! Hull hit!','D|That one rang my bell!']},
 'hit_taken:turret':{calm:['G|Turret took one. Sight\'s still good.','C|Turret hit. Traverse is okay.'],scared:['G|Turret\'s hit, I can\'t hear a thing!','L|Spall in here! I\'m okay, I\'m okay!']},
 'hit_taken:engine':{calm:['D|Engine deck took a round. Losing power.','D|Hit in the back. She\'s running rough.'],scared:['D|Engine\'s hit! She\'s smoking!','D|They got the engine, she\'s dying!']},
 'hit_taken:track':{calm:['D|Hit on the running gear.','D|Track took one. Still holding.'],scared:['D|Track\'s hit! She\'s pulling!','D|Road wheels are hit, hang on!']},
 'hit_taken:gun':{calm:['G|Main gun took a hit. Checking the breech.'],scared:['G|They hit the tube!','G|Gun\'s hit, I don\'t know if she\'ll fire!']},
 track_out:{calm:['D|Track\'s thrown. We\'re not going anywhere.','C|We\'re a pillbox now. Keep shooting.','D|Lost the track. Gonna need a minute.'],
  scared:['D|Track\'s gone! We\'re stuck!','C|We\'re immobilized! Keep that gun working!','D|Can\'t move! We\'re a sitting duck!']},
 engine_out:{calm:['D|Engine\'s dead.','D|No power. We\'re stopped.','C|Engine\'s out. Gunner, it\'s on you.'],
  scared:['D|Engine\'s dead! She won\'t turn over!','C|We\'re dead in the water!','D|Nothing! Engine\'s gone!']},
 repaired:{calm:['D|All fixed. Ready to roll.','D|Good to go.'],scared:['D|Fixed, let\'s get out of here!','D|She\'s good, move, move!']},
 'repaired:track':{calm:['D|Track\'s back on.','D|Track\'s fixed. Ready to roll.'],scared:['D|Track\'s on, let\'s go!']},
 'repaired:engine':{calm:['D|Engine\'s back.','D|Got her running again.'],scared:['D|She\'s running, go, go!']},
 on_fire:{calm:['D|Fire in the engine compartment. Pulling the handles.','C|We\'ve got a fire. Handle it.'],scared:['D|Fire! Fire! We\'re burning!','C|Fire in the back! Pull the extinguisher!']},
 fire_out:{calm:['D|Fire\'s out.','C|Fire\'s out. Good job.'],scared:['D|It\'s out, it\'s out!','D|Fire\'s out, thank God!']},
 low_health:{calm:['C|She can\'t take much more.','D|We\'re in bad shape.'],scared:['C|One more and we\'re done!','D|Pull back, she\'s coming apart!','C|We need a dust-off out of here!']},
 pen_given:{calm:['G|Target. That went in.','C|Good hit. Same spot.','G|Penetration.'],scared:['G|Got him! Went right in!','C|Hit him again, hit him again!']},
 ricochet_given:{calm:['G|Glanced off.','C|No good. Find a weak spot.','G|It skipped off him.'],scared:['G|It bounced!','C|Nothing! He\'s too thick there!']},
 ricochet_taken:{calm:['D|That one skipped off us.','C|Glancing hit. We\'re fine.'],scared:['D|That was close!','L|Lord, that one bounced!']},
 kill:{calm:['C|Target. Cease fire.','G|He\'s burning.','C|Scratch one {veh}.','C|{veh} is down. Next target.'],scared:['G|Got him! He\'s burning!','C|Target! Find the next one!','G|{veh} down!']},
 friendly_lost:{calm:['C|We lost a track.','C|Friendly tank\'s down.'],scared:['C|They got one of ours!','D|Our guys just brewed up!']},
 reloaded:{calm:['L|Up!','L|Gun\'s up.','L|Loaded, up!'],scared:['L|Up! Up!','L|Up, fire!']},
 miss:{calm:['C|Miss. Adjust.','G|Missed. Re-laying.'],scared:['C|Missed! Fire again!']},
 'miss:short':{calm:['C|Short. Add.'],scared:['C|Short! Bring it up!']},'miss:over':{calm:['C|Over. Drop.'],scared:['C|Over! Drop it!']},
 'miss:left':{calm:['C|Left. Come right.'],scared:['C|Left! Right a hair!']},'miss:right':{calm:['C|Right. Come left.'],scared:['C|Right! Left a hair!']},
 near_miss:{calm:['D|That one landed close.','C|Incoming, close.'],scared:['D|Incoming! That was right on us!','C|They\'ve got our range!']},
 // Vietnam: the player's gun or tracks killed villagers. The crew is horrified, never approving
 civilians:{calm:['C|Cease fire! Cease fire! Those are civilians!','L|What the hell did you just do?!','D|Those were farmers, man! Farmers!','C|Check fire, God damn it, check your fire!','L|Oh Jesus. There\'s kids out there.','G|I didn\'t... I didn\'t see them. I swear I didn\'t see them.','D|Stop the gun! Stop it!','C|That\'s on us. That\'s on all of us now.'],
  scared:['C|Cease fire! Cease fire! Those are civilians!','L|What the hell did you just do?!','D|Those were farmers, man! Farmers!','C|Check fire, God damn it, check your fire!','L|Oh Jesus. Oh Jesus Christ.','G|I didn\'t see them! I swear to God I didn\'t see them!','D|Stop the gun! Stop it!']},
 shaken:{calm:['L|I keep seeing that lady\'s face.','D|Nobody talks about it. Ever. Got it?','G|My hands won\'t stop shaking.','C|Eyes on your sector. Just... eyes on your sector.','L|What are we even doing out here?','D|I can still smell it.'],
  scared:['L|Not again. Please, not again.','G|Check your targets. Check every one.','D|My hands won\'t stop shaking!','C|Just watch your fire. Watch it!']},
 ambush:{calm:['C|Movement at {clock}! They\'re coming out of the ground!','G|Tunnel! {clock}! Spider hole!','D|Charlie popped up behind the paddy wall, {clock}!'],scared:['C|Tunnel rats, {clock}! Coax, coax!','G|They\'re climbing out of the ground! {clock}!','D|Where the hell did they come from?!']},
 trap:{calm:['C|Booby trap. One of the grunts is down.','L|Christ. They found a punji pit.','D|Somebody tripped a wire out there.'],scared:['C|Booby trap! Our guys are hit!','L|Oh God, he stepped right in it!','D|Mine! Somebody hit a mine!']}
};
L.NVA={
 spotted:{calm:['C|Phát hiện {veh}, {clock}.','G|Thấy {veh} rồi, {clock}.','C|Xe tăng địch, {clock}.','C|{veh}, {clock}, cự ly {range} mét.','D|Có {veh} ở {clock}.','G|{veh} {clock}, cự ly {range} mét.'],
  scared:['C|{veh}! {clock}! Nhanh lên!','C|Quay pháo {clock}! {veh}!','G|{veh} {clock}, nó đang ngắm ta!','C|{veh}, {range} mét, bắn ngay!','D|{veh} {clock}, sát lắm rồi!']},
 spotted_inf:{calm:['C|Bộ binh địch, {clock}.','G|Lính Mỹ ở {clock}.','C|Bộ binh {clock}, cự ly {range} mét. Đại liên bắn.','D|Có người trong cỏ, {clock}.'],
  scared:['C|Bộ binh {clock}, rất gần!','G|Chúng áp sát {clock}!','C|Súng chống tăng {clock}! Diệt nó!']},
 spotted_gun:{calm:['C|Pháo chống tăng, {clock}.','G|Trận địa pháo {clock}. Thấy chớp lửa.'],scared:['C|Pháo chống tăng {clock}, nó đang ngắm ta!','G|Pháo! {clock}! Bắn nó ngay!']},
 hit_taken:{calm:['C|Trúng đạn. Mọi người ổn không?','D|Dính đạn rồi. Xe vẫn chạy.','L|Có cái gì trúng xe. Tôi không sao.'],
  scared:['C|Trúng rồi! Trúng rồi!','L|Mọi người còn sống không? Báo cáo!','C|Trúng ngay mặt trước! Bình tĩnh!']},
 'hit_taken:hull':{calm:['D|Trúng thân xe. Giáp vẫn chịu được.'],scared:['D|Thân xe trúng đạn!','D|Rung hết cả xe!']},
 'hit_taken:turret':{calm:['G|Tháp pháo trúng đạn. Kính ngắm vẫn tốt.'],scared:['G|Trúng tháp pháo! Ù hết cả tai rồi!']},
 'hit_taken:engine':{calm:['D|Trúng khoang máy. Máy yếu đi rồi.'],scared:['D|Động cơ trúng đạn! Đang bốc khói!']},
 'hit_taken:track':{calm:['D|Xích trúng đạn. Vẫn giữ được.'],scared:['D|Trúng xích rồi! Xe bị lệch!']},
 'hit_taken:gun':{calm:['G|Nòng pháo trúng đạn. Đang kiểm tra.'],scared:['G|Nòng pháo bị trúng!']},
 track_out:{calm:['D|Đứt xích rồi. Xe không đi được.','C|Đứt xích rồi. Pháo vẫn bắn được, bắn tiếp.'],scared:['D|Đứt xích! Kẹt rồi!','C|Xe không chạy được! Pháo thủ, bắn tiếp!']},
 engine_out:{calm:['D|Động cơ tắt rồi.','C|Động cơ chết rồi. Pháo thủ, trông cả vào đồng chí.'],scared:['D|Chết máy! Chết máy!','D|Không nổ được máy!']},
 repaired:{calm:['D|Sửa xong. Sẵn sàng tiến.'],scared:['D|Xong rồi, đi thôi!']},
 'repaired:track':{calm:['D|Lắp xích xong.'],scared:['D|Xích xong rồi, đi!']},
 'repaired:engine':{calm:['D|Máy nổ lại rồi.'],scared:['D|Máy chạy rồi, đi, đi!']},
 on_fire:{calm:['D|Cháy khoang máy. Tôi đang dập đây.','C|Xe cháy rồi. Dập lửa đi.'],scared:['D|Cháy! Xe cháy rồi!','C|Cháy phía sau! Dập lửa nhanh!']},
 fire_out:{calm:['D|Lửa tắt rồi.'],scared:['D|Tắt rồi, tắt rồi!']},
 low_health:{calm:['C|Xe không chịu được bao lâu nữa.'],scared:['C|Thêm phát nữa là đi đời!','D|Lùi lại! Xe sắp hỏng rồi!']},
 pen_given:{calm:['G|Xuyên giáp.','C|Trúng đẹp. Bắn tiếp chỗ đó.'],scared:['G|Xuyên rồi! Bắn nữa đi!']},
 ricochet_given:{calm:['G|Nảy ra rồi.','C|Không xuyên. Tìm chỗ yếu.'],scared:['G|Nảy rồi! Không xuyên!']},
 ricochet_taken:{calm:['D|Đạn nảy khỏi giáp.','C|Đạn trượt qua giáp. Ta không sao.'],scared:['D|Suýt nữa thì chết!']},
 kill:{calm:['C|Mục tiêu bốc cháy. Bắn giỏi lắm.','G|Hạ rồi.','C|{veh} bị hạ. Mục tiêu tiếp theo.'],scared:['G|Trúng rồi! Nó cháy rồi!','C|Hạ được nó rồi! Tìm mục tiêu khác!']},
 friendly_lost:{calm:['C|Ta mất một xe.'],scared:['C|Xe bạn bị hạ rồi!']},
 reloaded:{calm:['L|Nạp đạn xong!','L|Sẵn sàng!'],scared:['L|Nạp xong! Bắn đi!']},
 miss:{calm:['C|Trượt. Chỉnh lại.'],scared:['C|Trượt rồi! Bắn lại!']},
 'miss:short':{calm:['C|Gần quá. Tăng tầm.'],scared:['C|Gần quá! Nâng lên!']},'miss:over':{calm:['C|Xa quá. Giảm tầm.'],scared:['C|Xa quá! Hạ xuống!']},
 'miss:left':{calm:['C|Lệch trái. Sang phải.'],scared:['C|Lệch trái!']},'miss:right':{calm:['C|Lệch phải. Sang trái.'],scared:['C|Lệch phải!']},
 near_miss:{calm:['D|Đạn rơi sát xe.'],scared:['D|Sát quá! Nó bắt được tầm rồi!']},
 civilians:{calm:['C|Ngừng bắn! Đó là dân thường!','L|Đồng chí làm cái gì thế?!','D|Bà con mình đấy! Trời ơi!'],scared:['C|Ngừng bắn! Ngừng bắn! Dân đấy!','L|Trời ơi, đồng chí làm gì thế?!','G|Tôi không thấy... tôi thề là không thấy!']},
 shaken:{calm:['L|Tôi không quên được mặt họ.','D|Đừng ai nhắc lại chuyện đó.'],scared:['G|Tay tôi cứ run mãi.','C|Nhìn kỹ mục tiêu! Nhìn kỹ vào!']}
};

// short callout names (subtitle / spoken) per side
const VEH={
 'M4A3 Sherman':{JPN:['M4戦車','エムよん戦車'],US:['Sherman']},'M4A3 Flame Sherman':{JPN:['火炎戦車'],US:['flame tank']},'Shinhoto Chi-Ha':{JPN:['新砲塔チハ'],US:['Shinhoto','Shinhoto'],GER:['Chi-Ha']},'Type 97 Chi-Ha':{JPN:['チハ車'],US:['Chi-Ha','Chee-Ha']},'Type 95 Ha-Go':{JPN:['ハ号','ハごう'],US:['Ha-Go','Hah-Go']},
 'PT-76':{AUS:['PT-76','PT seventy-six'],US:['PT-76']},'BTR-50':{AUS:['BTR-50','BTR fifty'],US:['BTR-50']},'BTR-60':{AUS:['BTR-60','BTR sixty'],US:['BTR-60']},
 'M4 Sherman':['Sherman'],'Sherman Calliope':['Sherman'],'Sherman 75 Jumbo':['Jumbo'],'Sherman 76 Jumbo':['Jumbo'],'Sherman M4A3 105':['Sherman'],'M5A1 Stuart':['Stuart'],'M26 Pershing':['Pershing'],'Greyhound':{US:['Greyhound'],GER:['Spähwagen']},
 'Cromwell':['Cromwell'],'Sherman Firefly':{UK:['Firefly'],US:['Firefly'],GER:['Firefly','Sherman Firefly']},'Churchill Mk.VII':{UK:['Churchill'],US:['Churchill'],GER:['Churchill']},'Daimler':{UK:['Daimler'],US:['Daimler'],GER:['Spähwagen']},
 'King Tiger':{SOV:['Королевский тигр','Тигр'],US:['King Tiger','Tiger'],GER:['Königstiger','Tiger'],UK:['King Tiger','Tiger']},
 'Panther':{SOV:['Пантера'],US:['Panther'],GER:['Panther'],UK:['Panther']},'Tiger I':{SOV:['Тигр'],US:['Tiger'],GER:['Tiger'],UK:['Tiger']},'Puma':{SOV:['Пума','броневик'],US:['Puma'],GER:['Puma'],UK:['Puma']},'Luchs':{SOV:['Рысь','Лухс'],US:['Luchs'],GER:['Luchs'],UK:['Luchs']},
 'Panzer IV':{SOV:['четвёрка','Т-4'],UK:['Mark IV','Mark four'],US:['Panzer 4','Panzer four'],GER:['Panzer IV','Panzer vier']},
 'Panzer III Ausf.N':{SOV:['тройка','Т-3'],UK:['Mark III','Mark three'],US:['Panzer 3','Panzer three'],GER:['Panzer III','Panzer drei']},
 'Sturmpanzer IV Brummbar':{SOV:['штурмовое орудие','Брумбер'],US:['assault gun'],GER:['Brummbär','Brummbar']},
 'M48 Patton':{VUS:['Patton','M forty-eight'],NVA:['xe M48','xe tăng M48'],US:['Patton']},'M48A3 Patton':{VUS:['Patton','M forty-eight'],NVA:['xe M48','xe tăng M48'],US:['Patton']},
 'T-34':{SOV:['тридцатьчетвёрка','Т-34'],GER:['T-34','T vierunddreißig'],US:['T-34']},'IS-1':{SOV:['ИС','ИС-1'],GER:['IS-1','Josef Stalin'],US:['IS-1']},'T-70':{SOV:['Т-70','семидесятка'],GER:['T-70','T siebzig'],US:['T-70']},
 'BA-10':{SOV:['броневик','БА-10'],GER:['Panzerspähwagen','BA-10'],US:['BA-10']},'KV-2':{SOV:['КВ-2','Климент Ворошилов'],GER:['KV-2','Dicker Max'],US:['KV-2']},
 'T-54':{VUS:['T-54','T fifty-four'],NVA:['T-54','xe T-54'],US:['T-54','T fifty-four']},'T-54A':{VUS:['T-54','T fifty-four'],NVA:['T-54','xe T-54'],US:['T-54']}
};
function vehName(v,side){if(!v)return null;const e=VEH[v]||VEH[String(v).replace(/^M48A\d.*/,'M48 Patton').replace(/^T-54.*/,'T-54')];if(!e){const s=String(v);return side==='GER'?[s,s.replace(/\bIV\b/g,'vier').replace(/\bIII\b/g,'drei')]:[s,s.replace(/\bIV\b/g,'four').replace(/\bIII\b/g,'three')]}const a=Array.isArray(e)?e:(e[side]||e.US);return[a[0],a[1]||a[0]]}
const HOURS=['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
function clockWord(n){n=Math.round(+n);if(!isFinite(n))return null;n=((n%12)+12)%12;return HOURS[n===0?12:n]+" o'clock"}
function clockFromAngle(rel){return clockWord(Math.round(rel/(Math.PI/6)))}
// NVA crews: 'hướng 3 giờ' (three o'clock direction) from a number or from the English clock string ui.js sends
function clockVi(c){let n=typeof c==='number'?c:NaN;if(typeof c==='string'){const w=c.toLowerCase().split(/[\s']/)[0];const i=HOURS.indexOf(w);n=i>=0?i:parseInt(c,10)}if(!isFinite(n))return null;n=((Math.round(n)%12)+12)%12;return 'hướng '+(n===0?12:n)+' giờ'}
// German crews: 'drei Uhr' from a number or from the English clock string ui.js sends
const HOURS_DE=['zwölf','ein','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'];
function clockDe(c){let n=typeof c==='number'?c:NaN;if(typeof c==='string'){const w=c.toLowerCase().split(/[\s']/)[0];const i=HOURS.indexOf(w);n=i>=0?i:parseInt(c,10)}if(!isFinite(n))return null;n=((Math.round(n)%12)+12)%12;return HOURS_DE[n===0?12:n]+' Uhr'}
// Soviet crews: 'на три часа' from a number or from the English clock string
const HOURS_RU=['двенадцать','час','два','три','четыре','пять','шесть','семь','восемь','девять','десять','одиннадцать','двенадцать'];
function clockRu(c){let n=typeof c==='number'?c:NaN;if(typeof c==='string'){const w=c.toLowerCase().split(/[\s']/)[0];const i=HOURS.indexOf(w);n=i>=0?i:parseInt(c,10)}if(!isFinite(n))return null;n=((Math.round(n)%12)+12)%12;if(n===0)n=12;return 'на '+HOURS_RU[n]+(n===1?'':n<5?' часа':' часов')}
const AMMO_RU={AP:'Бронебойный',APCR:'Подкалиберный',APCBC:'Бронебойный',HE:'Осколочный',HEAT:'Кумулятивный',smoke:'Дымовой',SMOKE:'Дымовой'};
const AMMO_DE={AP:'Panzergranate',APCR:'Hartkern',APCBC:'Panzergranate',HE:'Sprenggranate',HEAT:'Hohlladung',smoke:'Nebel',SMOKE:'Nebel'};
function rangeWord(m,side){m=+m;if(!(m>0))return null;const u=side==='US'||side==='UK'?m*1.0936:m;// WWII US crews in yards; Vietnam-era crews and the Germans/NVA in metres
return String(Math.max(50,Math.round(u/50)*50))}

// ---- state
let conv=null,talkAt=0,tenseAt=0,started=false,recent=[],told={},lastKind='';// bags, told and recent live on from match to match, so a new match does not start the same lines over
let t=0,side='US',queue=[],cur=null,lastStart=-1e9,lastText='',scaredUntil=-1,bags={},kindAt={},spotAt={},el=null,txtEl=null,roleEl=null,enEl=null;
const api={get upStats(){return upStats},hush,vehName,cfg,log:[],mute:false,reset,event,update,busy,clockWord,clockFromAngle,_rng:Math.random,
 lines:L,clockDe,clockVi,rangeWord,voChunks,side:()=>side,_fill:(s,d)=>fill(s,d),_state:()=>({t,side,queue:queue.slice(),cur,scared:isScared(false)})};

function isScared(underFire){return !!underFire||t<scaredUntil}
let lastUnderFire=false;
function reset(){t=0;queue=[];cur=null;upCall=null;hold=false;Object.assign(upStats,{due:0,said:0,late:0,wait:0});lastStart=-1e9;lastText='';scaredUntil=-1;conv=null;started=false;lastKind='';talkAt=rnd(cfg.talkEvery)*0.7;tenseAt=8;kindAt={};spotAt={};lastUnderFire=false;api.log.length=0;hide();
 if(!HEADLESS()){try{if(window.speechSynthesis&&spokeOurs)window.speechSynthesis.cancel()}catch(e){}if(stopTake)stopTake()}spokeOurs=false}
const rnd=a=>a[0]+Math.random()*(a[1]-a[0]);
const radioOn=()=>{try{return !!(A.radio&&A.radio._state().cur)}catch(e){return false}};
function busy(){return !!(cur&&t<cur.until)}

// The loader calls every reload, short and with the shell's name (loader.js). It has its own place next to the queue: no odds, no cooldown. He waits for a line that is being
// said and for an urgent report on the net (a tank lost, a warning to you), small stuff doesn't start just before he is due, and nobody cuts him off. Fired again before he got a word in: too late, he drops it
let upCall=null;const upStats={due:0,said:0,late:0,wait:0},holdFor=pl=>{const r=pl&&pl.reloadT;return r>0&&pl.v&&!(pl.v.flame)&&r<Math.min(2.4,pl.v.reload*0.45)};let hold=false;
function loaderUp(pl){if(!upCall)return;if(pl&&pl.reloadT>0.05){upCall=null;upStats.late++;return}if(t-upCall.t>4){upCall=null;upStats.late++;return}
 if(cur&&t<cur.end)return;let R=null;try{R=A.radio&&A.radio._state().cur}catch(e){}if(R&&/^(warn|down|leaddown)$/.test(R.kind))return;
 const d=upCall.data,sc=isScared(lastUnderFire),at=t-upCall.t;let line=null;for(const m of sc?['scared','calm']:['calm']){const a=d.ammo&&pick('reloaded:'+d.ammo,m,d);line=a&&!a.mute?a:pick('reloaded',m,d)||a;if(line&&!line.mute)break}
 if(!line)for(const m of sc?['scared','calm']:['calm']){line=(d.ammo&&pick('reloaded:'+d.ammo,m,d,0))||pick('reloaded',m,d,0);if(line)break}
 upCall=null;if(!line)return;upStats.said++;upStats.wait+=at;put('reloaded',3,line,sc,d)}
function event(kind,data){data=data||{};const p=PRIO[kind];if(!p)return false;if(kind==='reloaded'){upCall={data,t};upStats.due++;return true}
 if(kind==='civilians')scaredUntil=Math.max(scaredUntil,t+75); // the crew stays rattled long after
 if(kind==='hit_taken'||kind==='track_out'||kind==='engine_out'||kind==='on_fire'||kind==='near_miss')scaredUntil=Math.max(scaredUntil,t+cfg.scaredHold);
 const scared=data.scared!=null?!!data.scared:isScared(lastUnderFire);
 const ch=CHANCE[kind];if(ch&&api._rng()>ch[scared?1:0])return false;
 if(COOL[kind]&&kindAt[kind]!=null&&t-kindAt[kind]<COOL[kind])return false;
 if(kind==='spotted'){const k=(data.veh||'')+'|'+data.clock;if(spotAt[k]!=null&&t-spotAt[k]<cfg.spotRepeat)return false}
 if(p<=2&&kind===lastKind&&kind!=='kill'&&t-lastStart<15&&api._rng()<cfg.sameKind)return false; // rarely the same event twice in a row
 if(cur&&cur.kind===kind&&t<cur.until&&p<4&&kind!=='kill'&&kind!=='spotted')return false; // the same kind is being said right now
 const i=queue.findIndex(q=>q.kind===kind);const item={kind,data,prio:p,t:t+(data.delay||0),scared:data.scared};
 if(i>=0)queue[i]=item;else queue.push(item); // newest of a kind wins
 if(queue.length>4){queue.sort((a,b)=>b.prio-a.prio||b.t-a.t);queue.length=4}
 return true} // said on the next update(), so events from the same frame compete by priority

function update(dt,ctx){dt=Math.min(Math.max(+dt||0,0),0.5);t+=dt;ctx=ctx||{};const pl=ctx.player;
 if(pl&&pl.team){const vn=A.era==='vn';side=pl.team==='GER'?(vn?'NVA':A.axis==='JPN'&&L.JPN?'JPN':'GER'):(vn?(A.allies==='AUS'?'AUS':'VUS'):A.allies==='UK'?'UK':A.allies==='SOV'?'SOV':'US')} // UK / SOV: the British or Soviet crew (map allies)
 lastUnderFire=!!ctx.underFire;if(lastUnderFire)scaredUntil=Math.max(scaredUntil,t+cfg.scaredHold*0.5);
 if(pl&&pl.alive===false){queue.length=0;upCall=null;if(cur&&t>=cur.until){cur=null;hide()}return}
 if(cur&&t>=cur.until){cur=null;hide()}
 if(!started&&t>3.5){started=true;if(!A.range&&L[side].start)event('start',{ttl:5})}
 hold=holdFor(pl);pump();loaderUp(pl);if(!hold&&!upCall)chatter(ctx)}
// fills the quiet: short talks between the crew (talk.js) while nothing happens, nerves and orders while under fire
function chatter(ctx){const free=!queue.length&&(!cur||t>=cur.end+cfg.pause[0]);
 if(conv){if(queue.some(q=>q.t<=t)||isScared(false)){conv=null;return}if(!free||radioOn())return;
  const line=fill(conv.lines[conv.i],{});if(line)put('talk',0,withTake(line,conv.lines[conv.i]),false);if(++conv.i>=conv.lines.length){conv=null;talkAt=t+rnd(cfg.talkEvery)}return}
 if(!free||radioOn())return;
 if(isScared(false)){talkAt=Math.max(talkAt,t+9);if(t>=tenseAt&&t-lastStart>4.5){const k=ctx.bad?'panic':'fight',/* a side with few of these says them less often */n=((L[side][k]||{}).scared||[]).length||1;
  tenseAt=t+rnd(cfg.tenseEvery)*Math.max(1,12/n);event(k,{scared:true})}return}
 if(t<talkAt||t-lastStart<6)return;let T=(A.crewTalk||{})[side];if(T&&A.pacTalk)T=A.pacTalk(side,T);if(!T){talkAt=1e9;return}
 const pool=k=>(T[k]||[]).filter(usable),keys=['any'].concat(ctx.moving?['move']:[],T[(A.mapKey||'').replace('_night','')]?[A.mapKey.replace('_night','')]:[]);let all=keys.map(pool).flat();if(!all.length){talkAt=t+30;return}
 all=all.filter(c=>!c.some(A.fresh.used));if(!all.length){talkAt=t+30;return}let left=all.filter(c=>!told[side+c[0]]);if(!left.length){for(const c of all)delete told[side+c[0]];left=all}
 const here=left.filter(c=>(T[(A.mapKey||'').replace('_night','')]||[]).includes(c)),set=here.length&&Math.random()<0.4?here:left,c=set[Math.floor(Math.random()*set.length)];told[side+c[0]]=1;c.forEach(A.fresh.mark);conv={lines:c,i:0}}
// once a crew's voice pack is there, only lines it can say are used, so nobody changes voice in the middle of a fight
// One voice in each seat. K = Kevin's own recordings, M = the first set of computer clips, T = the set made with talk.js (other voices, except the WW2 driver's).
// To give a seat to another voice, change its letter: {C:'K',G:'K',...}. Lines the seat's voice doesn't have are left out; if a moment has none at all, only its subtitle shows
const CAST=A.crewCast=A.crewCast||{US:{C:'T',G:'T',L:'T',D:'MT'},VUS:{C:'M',G:'M',L:'T',D:'M'}},newSet={};
function isNew(key){let n=newSet[side];if(!n){n=newSet[side]=new Set();const N=(A.crewNew||{})[side]||{},W=(A.crewTalk||{})[side]||{};for(const k in N)for(const m of['calm','scared'])for(const x of N[k][m]||[])n.add(x);for(const k in W)for(const c of W[k])for(const x of c)n.add(x)}return n.has(key)}
// playback speed for the older sets' panicked clips. They were made about 7% lower than the same man's calm voice, so he sounded like someone else (measured with a speaker model);
// this puts them about 5% above it, like the newer clips. The British ones had no difference at all
const HOTR=A.crewHot=A.crewHot||{US:{D:1.12},VUS:{C:1.12,G:1.12,D:1.12},UK:{C:1.05,G:1.05,D:1.05,L:1.05}};
const hotRate=(line,clips,kind)=>kind!=='reloaded'&&!line.nw&&clips.every(c=>c.k[1]==='!')&&(HOTR[side]||{})[line.role]||1;
const kev=key=>!!(side==='US'&&A.takes&&A.takes[key]&&CAST.US[key[0]].includes('K'));
function voiced(line,scared,key){if(!A.vo||!A.vo.packs[side.toLowerCase()])return true;if(kev(key))return true;const c=CAST[side];if(c&&key&&!c[line.role].includes(isNew(key)?'T':'M'))return false;return !!clipsFor(line,scared)}
const unread=(key,x)=>{const n=((A.crewNew||{}).GER||{})[key];return !!n&&(n.calm.includes(x)||n.scared.includes(x))}; // new German lines wait for their recording
const usable=c=>A.clean.list(c).length===c.length&&c.every(s=>{const l=fill(s,{});return l&&voiced(l,false,s)});
function clipsFor(line,scared){if(!line.vo||!A.vo)return null;const p=side.toLowerCase(),a=line.role+'|',b=line.role+'!|',get=k=>A.vo.clips(p,line.vo.map(x=>k+x));return get(scared?b:a)||get(scared?a:b)}

function pump(){if(!queue.length)return;
 queue=queue.filter(q=>t-q.t<=(q.data.ttl||TTL[q.prio]));if(cur&&cur.kind==='reloaded'&&t<cur.end)return;const radio=radioOn(),due=queue.filter(q=>q.t<=t&&!((hold||upCall)&&q.prio<2)&&!(upCall&&q.prio<(t-upCall.t>0.8?4:3))&&!(radio&&(q.prio<2||q.data.ttl)));if(!due.length)return; // small stuff waits for the radio to finish
 due.sort((a,b)=>b.prio-a.prio||b.t-a.t);const q=due[0];const since=t-lastStart;
 const showing=cur&&t<cur.until;
 let need=cfg.gap;if(q.prio>=4&&!(showing&&cur.prio>=4))need=cfg.critGap;else if(showing&&q.prio>cur.prio)need=cfg.interruptGap;
 if(since<need)return;
 if(cur&&q.prio<4&&!(q.prio===3&&cur.prio<2)&&t<cur.end+cfg.pause[q.prio])return; // let the last line finish, then a breath
 queue.splice(queue.indexOf(q),1);say(q)}

function pick(key,mood,data,again){let set=(L[side][key]||{})[mood];if(set&&A.pacLines)set=A.pacLines(side,key,set);set=A.clean.list(set);if(!set||!set.length)return null;
 let mute=false,ok=set.map((s,i)=>i).filter(i=>fill(set[i],data)!==null);{const v=ok.filter(i=>voiced(fill(set[i],data),mood==='scared',set[i]));const tk=/^tk\d/.test(key);mute=!v.length&&(!!CAST[side]||A.clean.on());ok=tk?ok:v.length?v:ok.filter(i=>side!=='GER'||!unread(key,set[i]))}if(!ok.length)return null;
 if(key==='bestjob'&&side==='US'&&A.takes){const r=ok.filter(i=>kev(set[i]));if(r.length)ok=r} // Kevin picked the gunner for this one
 // a line is said once in a round (fresh.js)
 const got=A.fresh.choose(ok.map(i=>set[i]),again);if(got===null)return null;const idx=set.indexOf(got);const out=withTake(fill(set[idx],data),set[idx]);if(/^tk\d/.test(key)?!voiced(out,mood==='scared',set[idx]):mute)out.mute=true;out.nw=isNew(set[idx]);return out}
// adds a recorded take where there is one, not the same take twice running; the subtitle shows what was really said
const lastTake={};
function withTake(line,key){const T=kev(key)&&A.takes[key].filter(x=>A.clean.ok(x[1]));if(!T||!T.length)return line;let i=Math.floor(Math.random()*T.length);if(T.length>1&&i===lastTake[key])i=(i+1)%T.length;lastTake[key]=i;line.take=T[i][0];if(T[i][1])line.sub=T[i][1];return line}

// English text shown under the German crew's spoken lines (the line itself is always spoken in German)
const DE_EN={"Panzer, {clock}. Ein {veh}.": "Panzer at {clock}. It's a {veh}.", "{veh} im Visier, {clock}.": "{veh} in sight, {clock}.", "Feindlicher {veh}, {clock}, {range} Meter.": "Enemy {veh}, {clock}, {range} meters.", "Feindberührung. {veh}, {clock}.": "Contact. {veh}, {clock}.", "Ich sehe einen {veh}, {clock}.": "I see a {veh}, {clock}.", "{veh} auf {clock}, {range} Meter.": "{veh} at {clock}, {range} meters.", "{veh}, {clock}. Erschießt den Schweinehund.": "{veh}, {clock}. Shoot the Schweinehund.", "Ach, Scheiße. {veh} auf {clock}.": "Ach, Scheiße. {veh} at {clock}.", "Mein Gott, {veh} auf {clock}!": "Mein Gott, {veh} at {clock}!", "{veh}! {clock}! Der zielt auf uns!": "{veh}! {clock}! He's aiming at us!", "Turm auf {clock}, schnell! {veh}!": "Turret to {clock}, schnell! {veh}!", "{veh}, {clock}, {range} Meter, los, los!": "{veh}, {clock}, {range} meters, los, los!", "{veh} auf {clock}, der ist direkt an uns dran!": "{veh} at {clock}, he's on us!", "Verfluchte Scheiße, {veh}, {clock}!": "Fuck, {veh}, {clock}!", "Infanterie, {clock}.": "Infantry, {clock}.", "Soldaten auf {clock}. MG bereit.": "Soldiers at {clock}. Machine gun ready.", "Feindliche Truppen, {clock}.": "Enemy troops, {clock}.", "Infanterie auf {clock}, {range} Meter.": "Infantry at {clock}, {range} meters.", "Infanterie, {clock}. Diese Nervensägen.": "Infantry, {clock}. Pain in the ass.", "Infanterie, {clock}, ganz nah!": "Infantry, {clock}, they're close!", "Panzerabwehrtrupp auf {clock}! Schnell!": "Bazooka team at {clock}! Schnell!", "Die kriechen an uns ran, {clock}!": "They're crawling up on us, {clock}!", "Scheiße, Infanterie, {clock}, direkt an uns dran!": "Scheiße, infantry, {clock}, right on us!", "Pak, {clock}.": "Antitank gun, {clock}.", "Geschützstellung auf {clock}.": "Gun position at {clock}.", "Achtung, Pak, {clock}!": "Achtung, AT gun, {clock}!", "Geschütz auf {clock}, der hat uns!": "Gun at {clock}, he has us!", "Treffer. Wir sind getroffen, aber alles in Ordnung.": "Treffer. We're hit, but fine.", "Treffer kassiert. Fahre weiter.": "Hit taken. Still driving.", "Wir haben einen abgekriegt. Meldung!": "We took one. Report.", "Irgendwas hat uns getroffen. Alles gut.": "Something hit us. All good.", "Welches Arschloch schießt auf uns?": "Which Arschloch is shooting at us?", "Verdammt, wir sind getroffen. Fahre weiter.": "Verdammt, we are hit. Still driving.", "Treffer! Wir sind getroffen!": "Treffer! We're hit!", "Mein Gott, das hat alles durchgeschüttelt!": "Mein Gott, that shook everything!", "Wieder getroffen! Haltet durch, Kameraden!": "Hit again! Hold together, Kameraden!", "Lebt noch jeder? Meldung!": "Is everyone alive? Report!", "Scheiße! Wir sind getroffen!": "Scheiße! We're hit!", "Scheiße, Scheiße, Scheiße, die schießen auf uns!": "Fuck, fuck, fuck, they are shooting at us!", "Verdammte Scheiße, wo ist er?!": "Verdammte Scheiße, where is he?!", "Ich verrecke nicht in dieser Scheißkiste!": "I will not die in this fucking box!", "Treffer an der Wanne. Die Panzerung hat gehalten.": "Hull hit. The armor held.", "Treffer auf die Bugplatte. Kein Schaden.": "Hit on the front plate. No damage.", "Wannentreffer. Verdammt.": "Hull hit. Verdammt.", "Wannentreffer! Die haben sich eingeschossen!": "Hull hit! They have our range!", "Die hämmern dauernd auf die Wanne!": "They keep hitting the hull!", "Scheiße, die Wanne! Bring uns hier raus!": "Scheiße, the hull! Get us out!", "Zurück! Verdammt noch mal, zurück!": "Back up! Back the fuck up!", "Turmtreffer. Optik ist klar.": "Turret hit. Sight is clear.", "Der Turm hat einen abgekriegt. Dreht noch.": "Turret took one. Still turning.", "Turmtreffer. Arschloch.": "Turret hit. Asshole.", "Turmtreffer! Splitter überall!": "Turret hit! Splinters everywhere!", "Der Turm ist getroffen, mein Kopf!": "The turret is hit, my head!", "Scheiße, meine Ohren!": "Scheiße, my ears!", "Splitter! Verfluchte Scheiße! Überall!": "Splinters! Fuck! Everywhere!", "Motor getroffen. Wir verlieren Leistung.": "Engine took a hit. Losing power.", "Treffer im Motorraum. Er läuft noch.": "Hit in the engine room. She still runs.", "Der Mistkerl hat meinen Motor getroffen.": "He hit my engine, the bastard.", "Motortreffer! Rauch, Rauch!": "Engine hit! Smoke, smoke!", "Der Motor ist getroffen, er stirbt!": "The engine is hit, she's dying!", "Scheiße, der Motor! Stirb nicht, stirb nicht!": "Scheiße, the Motor! Don't die, don't die!", "Kette getroffen. Sie hält noch.": "Kette hit. The track is holding.", "Laufwerk getroffen. Wir fahren noch.": "Running gear hit. Still moving.", "Kettentreffer! Er zieht zur Seite!": "Track hit! She pulls to the side!", "Die Kette ist getroffen, festhalten!": "Kette is hit, hold on!", "Kanone getroffen. Ich prüfe das Rohr.": "Gun hit. Checking the barrel.", "Die Kanone ist getroffen!": "The gun is hit!", "Kette gerissen. Wir sitzen fest.": "Kette is broken. We are stuck.", "Die Kette ist runter. Kann nicht fahren.": "Track is off. Cannot move.", "Bewegungsunfähig. Richtschütze, weiter feuern.": "Immobilized. Gunner, keep firing.", "Die Kette ist weg! Wir sitzen fest!": "Track is gone! We're stuck!", "Kette gerissen! Wir kommen nicht weg!": "Kette broken! We can't move!", "Wir stecken im Freien fest! Feuer, Feuer!": "We're stuck in the open! Feuer, Feuer!", "Scheiße! Die Kette ist weg! Wir sind am Arsch!": "Scheiße! The Kette is gone! We're fucked!", "Wir sitzen fest! Verdammt! Weiter feuern!": "We're stuck! Verdammt! Keep firing!", "Der Motor ist aus.": "Engine has stopped.", "Motor ist tot. Wir stehen.": "Motor is dead. We are standing.", "Kein Motor. Wir kämpfen von hier aus.": "No engine. We fight from here.", "Der Motor ist komplett im Arsch.": "The Motor is completely im Arsch.", "Motor ist tot! Er springt nicht an!": "Motor is dead! She won't start!", "Motor ausgefallen! Wir sind eine Zielscheibe!": "Engine knocked out! We're a target!", "Nichts! Der Motor ist hin!": "Nothing! The engine is finished!", "Spring an, du Scheißding, spring an!": "Start, du Scheißding, start!", "Instandsetzung fertig. Wir können fahren.": "Repairs done. We can move.", "Repariert. Bereit.": "Fixed. Ready.", "Repariert! Los, bring uns raus!": "Fixed! Los, get us out!", "Fertig! Los, los!": "Done! Go, go!", "Kette ist repariert. Bereit.": "Track is fixed. Ready.", "Die Kette ist wieder drauf.": "Kette is back on.", "Kette ist drauf! Los, los!": "Kette is on! Los, los!", "Motor läuft wieder.": "Engine running again.", "Der Motor läuft.": "Motor is running.", "Er läuft! Los, los!": "She runs! Go, go!", "Feuer im Motorraum. Feuerlöscher!": "Fire in the engine room. Extinguisher.", "Feuer an Bord. Löschen!": "Fire on board. Put it out.", "Scheiße, Feuer. Feuerlöscher.": "Scheiße, fire. Extinguisher.", "Feuer! Wir brennen!": "Feuer! We are burning!", "Feuer! Feuer hinten!": "Fire! Fire in the back!", "Löschen, schnell, schnell!": "Put it out, schnell, schnell!", "Feuer! Verfluchte Scheiße, wir brennen!": "Feuer! Fuck, we're burning!", "Mach es aus! Mach das verdammte Feuer aus!": "Put it out! Put the fucking fire out!", "Feuer ist aus.": "Fire is out.", "Feuer ist aus. Gut.": "Fire is out. Gut.", "Es ist aus! Gott sei Dank!": "It's out! Gott sei Dank!", "Feuer ist aus, Feuer ist aus!": "Fire is out, fire is out!", "Viel hält er nicht mehr aus.": "She can't take much more.", "Der Panzer ist schwer beschädigt.": "The Panzer is badly damaged.", "Die Kiste besteht nur noch aus Löchern. Scheiße.": "This Panzer is mostly holes now. Scheiße.", "Noch ein Treffer und wir sind erledigt!": "One more hit and we're finished!", "Zurück, er fällt auseinander!": "Pull back, she's falling apart!", "Wir müssen hier raus, sofort!": "We must get out of here, now!", "Noch einer und wir sind verdammt noch mal tot!": "One more and we are fucking dead!", "Scheiße, wir werden alle sterben!": "Scheiße, we're all going to die!", "Durchschlag.": "Penetration.", "Treffer. Du bist durchgekommen.": "Treffer. You got inside him.", "Ging durch. Gut.": "Went through. Gut.", "Guter Treffer. Nochmal.": "Good hit. Again.", "Mitten in den Arsch.": "Right in the Arsch.", "Treffer! Glatt durch!": "Treffer! Right through him!", "Ja! Nochmal drauf, schnell!": "Ja! Hit him again, schnell!", "Der ging rein!": "That went in!", "Nimm das, du Schwein!": "Take that, du Schwein!", "Ja! Mach ihn fertig! Nochmal!": "Ja! Fuck him up! Again!", "Abgeprallt.": "Bounced off.", "Abpraller. Seine Panzerung ist dick.": "Bounced. His armor is thick.", "Kein Durchschlag. Tiefer zielen.": "No penetration. Aim lower.", "Abgeprallt. So ein Scheiß.": "Bounced. So ein Scheiß.", "Abgeprallt! Nichts!": "It bounced! Nothing!", "Nein, nein, der geht nicht rein!": "Nein, nein, it won't go in!", "Seine Panzerung ist zu dick!": "His armor is too thick!", "Abgeprallt! Verdammte Scheiße!": "It bounced! Verdammte Scheiße!", "Nochmal! Triff den Mistkerl nochmal!": "Again! Hit the bastard again!", "Bei uns abgeprallt.": "Bounced off us.", "Streifschuss. Alles gut.": "Glancing hit. We're fine.", "Abpraller. Glück gehabt.": "Ricochet. Lucky.", "Ha! Abgeprallt, du Arsch!": "Ha! Bounced, du Arsch!", "Abgeprallt, mein Gott, war das knapp!": "That bounced, Mein Gott, close!", "Abgeprallt! Weiterfahren!": "It glanced off! Keep moving!", "Der hätte uns fast erwischt!": "That one almost had us!", "Heilige Scheiße, abgeprallt!": "Heilige Scheiße, it bounced!", "Er brennt. Gut gemacht.": "He's burning. Gut gemacht.", "Ziel vernichtet.": "Target destroyed.", "{veh} vernichtet. Nächster.": "{veh} destroyed. Next.", "Ein {veh} weniger.": "One less {veh}.", "Ein Arschloch weniger.": "One less Arschloch.", "Verdammt, ja. Nächster.": "Fuck yes. Next one.", "Erwischt! Er brennt!": "Got him! He's burning!", "Ja! Der ist erledigt! Nächster!": "Ja! He's finished! Next one!", "{veh} ist hin!": "{veh} is down!", "Erwischt! Weiter, weiter!": "Got him! Keep going, keep going!", "Hab den Mistkerl! Ja!": "Got the bastard! Ja!", "Der ist tot! Heilige Scheiße!": "He's dead! Heilige Scheiße!", "Geladen.": "Geladen. Loaded.", "Fertig.": "Loaded.", "{ammo} geladen.": "{ammo} loaded.", "Bereit.": "Ready.", "Geladen. Blas ihm den Arsch weg.": "Loaded. Blow his ass off.", "Geladen! Feuer!": "Loaded! Feuer!", "Bereit, schießen, schießen!": "Ready, shoot, shoot!", "{ammo} geladen! Feuer!": "{ammo} loaded! Feuer!", "Geladen! Knall den Mistkerl ab!": "Loaded! Shoot the bastard!", "Daneben. Korrigieren und feuern.": "Miss. Correct and fire.", "Kein Treffer. Ruhig, nochmal.": "No hit. Calm, again.", "Daneben! Nochmal, schnell!": "Missed! Again, schnell!", "Daneben! Laden, laden!": "Missed! Load, load!", "Zu kurz. Etwas höher.": "Short. Raise it a little.", "Kurz! Höher!": "Short! Higher!", "Zu weit. Tiefer.": "Over. Lower.", "Zu hoch. Runter damit.": "Too high. Come down.", "Zu hoch! Tiefer!": "Too high! Lower!", "Links vorbei. Nach rechts korrigieren.": "Left of him. Correct right.", "Links! Rechts korrigieren!": "Left! Correct right!", "Rechts vorbei. Nach links korrigieren.": "Right of him. Correct left.", "Rechts! Links korrigieren!": "Right! Correct left!", "Das war knapp.": "Close one.", "Einschläge neben uns.": "Shells landing near us.", "Das war nah.": "That was near.", "Verdammt, das war knapp.": "Verdammt, that was close.", "Die haben uns eingegabelt! Fahren!": "They have us bracketed! Move!", "Das hätte uns fast getroffen! Mein Gott!": "That nearly hit us! Mein Gott!", "Die schießen sich auf uns ein!": "They're finding our range!", "Scheiße, die schießen auf uns!": "Scheiße, they're shooting at us!", "Verflucht! Das ging direkt an uns vorbei!": "Fuck! That went right past us!", "Beweg deinen Arsch, Fahrer! Los!": "Move your ass, driver! Los!", "Wir haben einen {veh} verloren.": "We lost a {veh}.", "Ein eigener Panzer brennt.": "A friendly Panzer is burning.", "Die haben einen von uns erwischt!": "They got one of ours!", "Unser {veh} brennt! Mein Gott!": "Our {veh} is burning! Mein Gott!", "Reg dich ab, verdammt, ich lade!": "Calm the fuck down, I am loading!", "Verdammt, es ist noch nicht geladen!": "Verdammt, it is not loaded yet!", "Hör auf zu klicken, du Arschloch!": "Stop clicking, du Arschloch!", "Willst du die Scheiße selber laden?": "Do you want to load the Scheiße yourself?", "Sie ist leer! Leer! Verstanden?": "It is empty! Leer! Understand?", "Ich hab nur zwei Hände, Himmelherrgott!": "I have only two hands, Himmelherrgott!", "Lass ihn laden, verdammt noch mal!": "Let him load, verdammt noch mal!", "Vom Klicken wird die Granate nicht leichter, du Idiot!": "Clicking does not make the shell lighter, Idiot!", "Geduld! Das ist eine Kanone, keine Schreibmaschine!": "Patience! This is a cannon, not a typewriter!", "Noch einmal klicken und du läufst nach Hause!": "Click once more and you walk home!", "Scheiße, Scheiße, Scheiße, ich versuch's ja!": "Scheiße, Scheiße, Scheiße, I'm trying!", "Ich mach so schnell ich verdammt noch mal kann!": "I'm going as fast as I fucking can!", "Verdammte Scheiße, eine Sekunde!": "Verdammte Scheiße, one second!", "Meine Hände zittern, halt's Maul, halt's Maul!": "My hands are shaking, shut up, shut up!", "Wo ist meine verdammte Granate?!": "Where is my fucking shell?!", "Laden! Lad die verdammte Kanone!": "Load! Load the verdammte gun!", "Rein mit dir, du Miststück!": "Get in there, du Miststück!", "Du hilfst nicht! Halt die Klappe!": "You are not helping! Halt die Klappe!", "Bester Job, den ich je hatte.": "Best job I ever had.", "Bester Job, den ich je hatte. Ja, wirklich.": "Best job I ever had. Ja, really.", "Bester Job, den ich je hatte!": "Best job I ever had!", "Bester verdammter Job, den ich je hatte!": "Best verdammte job I ever had!"};
// ---- generated voice clips (vo/*.js via vopack.js): a line is cut into short pieces at its punctuation, so a filled-in line is put
// together from pre-rendered clips. A vehicle name is a piece of its own (with the article before it, when there is one); the other
// fields keep the words around them. Returns the piece texts, or null when a field is missing.
const VO_ART=/(^|\s)(a|an|the|ein|einen|eine|der|die|das|den|xe|chiếc)\s*$/i;
function voChunks(tpl,vals){tpl=String(tpl).trim();if(tpl.indexOf('{')<0)return[tpl];const out=[];let bad=false;
 const sub=x=>x.replace(/\{(\w+)\}/g,(m,k)=>{const v=vals[k];if(v==null||v===''){bad=true;return''}return v});
 for(const p of tpl.split(/(?<=[,.!?;:])\s+/)){const tk=p.split(/(\{\w+\})/).filter(x=>x!=='');let cur='',f=false;const flush=()=>{const s=cur.trim();if(s)out.push(sub(s));cur='';f=false};
  for(let i=0;i<tk.length;i++){const k=tk[i];if(!/^\{\w+\}$/.test(k)){cur+=k;continue}
   if(k==='{veh}'){if(f)flush();const m=VO_ART.exec(cur);if(m){if(cur.trim().split(/\s+/).length>3){const art=cur.slice(m.index+m[1].length);cur=cur.slice(0,m.index+m[1].length);flush();cur=art}}else flush();
    cur+=k;const nx=tk[i+1];if(nx&&/^[,.!?;:]+$/.test(nx.trim())){cur+=nx.trim();i++}flush();continue}
   if(f)flush();cur+=k;f=true}
  flush()}
 return bad?null:out}
function fill(s,data){const role=s[0];let raw=s.slice(2),spk=null,enT=null;{const j=raw.indexOf('^');if(j>=0){enT=raw.slice(j+1);raw=raw.slice(0,j)}}{const i=raw.indexOf('~');if(i>=0){spk=raw.slice(i+1);raw=raw.slice(0,i)}}let miss=false;
 const vals={veh:vehName(data.veh,side),clock:data.clock==null?null:side==='NVA'?clockVi(data.clock):side==='JPN'?A.clockJa(data.clock,HOURS):side==='GER'?clockDe(data.clock):side==='SOV'?clockRu(data.clock):(typeof data.clock==='number'?clockWord(data.clock):String(data.clock)),range:rangeWord(data.range,side),ammo:data.ammo?(side==='JPN'?(/^A/.test(data.ammo)?'徹甲弾':'榴弾'):side==='GER'?AMMO_DE[String(data.ammo)]||String(data.ammo):side==='SOV'?AMMO_RU[String(data.ammo)]||String(data.ammo):String(data.ammo)):null};
 const r=(sp)=>raw.replace(/\{(\w+)\}/g,(m,k)=>{const v=vals[k];if(v==null||v===''){miss=true;return''}return Array.isArray(v)?(sp?v[1]:v[0]):v});
 const a=r(false);let b=r(true);if(spk){const raw0=raw;raw=spk;b=r(true);raw=raw0}if(miss)return null;const cap=x=>x.charAt(0).toUpperCase()+x.slice(1);
 let en=null;if((side==='SOV'||side==='JPN')&&enT){const ev={veh:vehName(data.veh,'US'),clock:data.clock==null?null:(typeof data.clock==='number'?clockWord(data.clock):String(data.clock)),range:vals.range,ammo:data.ammo?String(data.ammo):null};
  en=cap(enT.replace(/\{(\w+)\}/g,(m,k)=>{const v=ev[k];return v==null?'':Array.isArray(v)?v[0]:v}))}
 else if(side==='GER'&&enT)en=enT;
 else if(side==='GER'&&DE_EN[raw]){const ev={veh:vals.veh,clock:data.clock==null?null:(typeof data.clock==='number'?clockWord(data.clock):String(data.clock)),range:vals.range,ammo:data.ammo?String(data.ammo):null};
  en=cap(DE_EN[raw].replace(/\{(\w+)\}/g,(m,k)=>{const v=ev[k];return v==null?'':Array.isArray(v)?v[0]:v}))}
 const sy=side==='NVA'||side==='GER'||side==='SOV'?cap(b):cap(b).replace(/\bAT gun\b/g,'A.T. gun').replace(/\bHE\b/g,'H.E.').replace(/\bAP\b/g,'A.P.');
 const vv={};for(const k in vals){const v=vals[k];vv[k]=v==null?null:Array.isArray(v)?v[1]:v}const vo=side==='SOV'||side==='JPN'?null:voChunks(spk||raw,vv); // no Soviet pack (no male Russian Piper voice)
 return side==='UK'?{role,sub:cap(a),en,say:sy,sayUS:ukSay(sy),vo}:{role,sub:cap(a),en,say:sy,vo}}
// British lines read by a voice that isn't en-GB: a few phonetic spellings so it sounds less American (screen text stays normal)
const UK_SAY=[[/\blieutenant\b/gi,'leftenant'],[/\bcan't\b/gi,'cahn\'t'],[/\brather\b/gi,'rahther'],[/\bafter\b/gi,'ahfter'],[/\bhalf\b/gi,'hahf'],[/\blast\b/gi,'lahst'],[/\bfast\b/gi,'fahst'],[/\bglass\b/gi,'glahss'],[/\bpatch(ed)?\b/gi,'pahtch$1'],[/\bdance\b/gi,'dahnce'],[/\bchance\b/gi,'chahnce'],[/\bbloody\b/gi,'bluddy'],[/\bnot\b/gi,'nott'],[/\bgot\b/gi,'gott'],[/\bhot\b/gi,'hott'],[/\bpetrol\b/gi,'petrel']];
function ukSay(x){for(const [re,w] of UK_SAY)x=x.replace(re,w);return x}

function say(q){const scared=q.scared!=null?!!q.scared:isScared(lastUnderFire);const mood=scared?'scared':'calm';
 let key=q.kind;const d=q.data;
 if(key==='spotted'&&d.veh==='infantry')key='spotted_inf';else if(key==='spotted'&&(d.veh==='at_gun'||d.veh==='AT gun'))key='spotted_gun';
 const sub=key==='hit_taken'&&d.zone?'hit_taken:'+d.zone:key==='miss'&&d.dir?'miss:'+d.dir:key==='repaired'&&d.what?'repaired:'+d.what:null;if(key==='tk')key='tk'+(d.level||1);
 if(AGAIN[q.kind]===undefined){const all=((L[side][key]||{})[mood]||[]).concat(sub?(L[side][sub]||{})[mood]||[]:[]);if(!A.fresh.pace('crew '+q.kind,all))return;A.fresh.said('crew '+q.kind)} // spread what is left
 let line=null;if(sub&&L[side][sub]&&api._rng()<(q.kind==='miss'?0.75:0.55))line=pick(sub,mood,d);if(!line)line=pick(key,mood,d)||(sub&&pick(sub,mood,d));if(!line&&scared&&A.clean.on())line=(sub&&pick(sub,'calm',d))||pick(key,'calm',d);
 const ag=AGAIN[q.kind];if(!line&&ag!==undefined){const two=sub&&L[side][sub]?Math.random()<0.5?[sub,key]:[key,sub]:[key];for(const k of two)if(!line)line=pick(k,mood,d,ag);if(!line&&scared&&A.clean.on())line=pick(key,'calm',d,ag)}
 if(!line)return;
 put(q.kind,q.prio,line,scared,d)}
function put(kind,prio,line,scared,d){if(!A.clean.ok(line.sub)||!A.clean.ok(line.say)||!A.clean.ok(line.en))return;d=d||{};const q={kind,prio},mood=scared?'scared':'calm';
 const interrupt=!!(cur&&t<cur.until),dur=0.5+line.sub.length/(scared?17:14); // about how long it takes to say; a clip that ends sooner corrects it
 const up=kind==='reloaded';cur={kind,prio,start:t,end:t+dur,until:t+(up?Math.max(1.5,dur+0.4):Math.max(cfg.show,dur+0.5)),text:line.sub,scared};if(!up){lastStart=t;lastText=line.sub;lastKind=kind;kindAt[kind]=t;recent.push(line.sub);if(recent.length>14)recent.shift()}
 if(q.kind==='spotted')spotAt[(d.veh||'')+'|'+d.clock]=t;
 api.log.push({t:+t.toFixed(3),kind:q.kind,role:line.role,text:line.sub,mood,prio:q.prio,interrupt});if(api.log.length>200)api.log.shift();
 if(HEADLESS())return;show(A.crewLine&&!up?A.crewLine(line):line,scared);speak(line,scared,interrupt,cur)}

// ---- subtitle
function ensureEl(){if(el||typeof document==='undefined'||!document.body)return el;
 if(!document.getElementById('co-style')){const st=document.createElement('style');st.id='co-style';st.textContent=
  '.co-wrap{position:fixed;left:50%;bottom:var(--co-bottom,max(118px,21vh));transform:translateX(-50%);z-index:40;pointer-events:none;max-width:min(86vw,620px);opacity:0;transition:opacity .45s ease;'+
  'font:700 18px/1.3 "Courier New",Courier,monospace;letter-spacing:.02em;color:#fbf5df;background:rgba(22,21,15,.9);border-left:3px solid #7d7a4a;padding:6px 12px 7px;border-radius:2px;text-shadow:0 1px 2px #000;text-align:left}'+
  '.co-en{font:600 13px/1.25 system-ui,sans-serif;color:#c9c3a6;opacity:.85;margin-top:2px;letter-spacing:0}.co-wrap.co-show{opacity:1;transition:opacity .12s ease}.co-role{color:#a9a27c;font-size:12px;letter-spacing:.12em;margin-right:6px}'+
  '.co-wrap.co-scared{color:#ffd9a8;border-left-color:#c8452c;background:rgba(48,16,10,.92)}.co-wrap.co-scared .co-role{color:#e88a62}'+
  'body.sight .co-wrap,body.binos .co-wrap{bottom:3vh;max-width:min(52vw,620px)}body.touch.sight .co-wrap,body.touch.binos .co-wrap{bottom:62px;max-width:44vw}'+ // centred at the very bottom of the lens, clear of the reticle
  '@media (max-width:600px){.co-wrap{font-size:15px;padding:5px 9px}.co-role{font-size:11px}}';(document.head||document.body).appendChild(st)}
 el=document.createElement('div');el.className='co-wrap';el.setAttribute('aria-live','polite');roleEl=document.createElement('span');roleEl.className='co-role';txtEl=document.createElement('span');txtEl.className='co-text';
 el.appendChild(roleEl);el.appendChild(txtEl);document.body.appendChild(el);return el}
function show(line,scared){try{if(!ensureEl())return;roleEl.textContent=(side==='NVA'?ROLE_VI:side==='GER'?ROLE_DE:side==='SOV'?ROLE_RU:side==='JPN'?A.ROLE_JA:ROLE)[line.role]+(A.crewWho?A.crewWho(line.role):'')+':';txtEl.textContent=line.sub;if(!enEl){enEl=document.createElement('div');enEl.className='co-en';el.appendChild(enEl)}enEl.textContent=line.en||'';enEl.style.display=line.en?'block':'none';el.classList.toggle('co-scared',!!scared);el.classList.add('co-show')}catch(e){}}
// the switch was turned off in the middle of a curse
function hush(){conv=null;if(stopTake)stopTake();try{if(window.speechSynthesis)window.speechSynthesis.cancel()}catch(e){}cur=null;hide()}
function hide(){try{if(el)el.classList.remove('co-show')}catch(e){}}

// ---- speech
let spokeOurs=false,stopTake=null;
function pickVoice(role){const ss=window.speechSynthesis;let vs=[];try{vs=ss.getVoices()||[]}catch(e){}if(!vs.length)return null;
 const prefs=side==='NVA'?cfg.nvaVoicePref:side==='GER'?cfg.gerVoicePref:side==='UK'?cfg.ukVoicePref:side==='SOV'?cfg.sovVoicePref:side==='JPN'?['ja-JP','ja']:side==='AUS'?['en-AU','en-GB','en']:cfg.usVoicePref;
 for(const p of prefs){const c=vs.filter(v=>v.lang&&v.lang.replace('_','-').toLowerCase().startsWith(p.toLowerCase()));if(c.length)return c[ROLEVOICE[role].i%c.length]}return null}
function speak(line,scared,interrupt,me){const over=()=>{if(me&&me===cur)me.end=Math.min(me.end,t)};if(me)me.end=Math.max(me.end,t);if(A.voiceOn===false||(typeof A.voiceOn==='function'&&!A.voiceOn())||api.mute||line.mute)return;
 try{const ss=window.speechSynthesis;if(stopTake)stopTake();
  // the crew talk over the intercom, with a faint hiss (the Radio slider); a commander out of the hatch is heard plainly
  const onNet=!(line.role==='C'&&A.hatchHead);let hiss=null;const quiet=()=>{if(hiss){hiss();hiss=null}},tune=v=>{hiss=onNet&&SFX.radio?SFX.radio(6,'crew',v):null;return hiss||onNet};
  if(line.take&&window.SFX&&SFX.voice){const v=A.voiceVol?A.voiceVol('crew'):1;if(!(v>0))return;if(ss)ss.cancel();
   const stop=SFX.voice(line.take,v,()=>{if(stopTake===stop)stopTake=null;quiet();SFX.duck('crew',null);over()},tune(v));if(stop){stopTake=stop;SFX.duck('crew',0.4);if(me)me.end=t+8;return}quiet()}
  // a generated clip for this line (vopack.js), in this crew member's voice; else the phone's own voice below
  if(line.vo&&A.vo&&window.SFX&&SFX.voice){const clips=clipsFor(line,scared);
   if(clips){const v=A.voiceVol?A.voiceVol('crew'):1;if(!(v>0))return;if(ss)ss.cancel();const up=!!me&&me.kind==='reloaded',stop=A.vo.play(clips,v,()=>{if(stopTake===stop)stopTake=null;quiet();if(up)SFX.netDip(false);SFX.duck('crew',null);over()},tune(v),hotRate(line,clips,me&&me.kind));if(stop){stopTake=stop;if(up)SFX.netDip(true);SFX.duck('crew',0.4);if(me)me.end=t+(up?3:8);return}quiet()}}
  if(!ss||typeof window.SpeechSynthesisUtterance!=='function')return;
  if(interrupt||ss.pending)ss.cancel(); // otherwise let the line being spoken finish
  const v=pickVoice(line.role);if(!v&&(side==='NVA'||side==='JPN'))return;// no Vietnamese voice on this device: subtitle only
  let nv=0;try{nv=(ss.getVoices()||[]).length}catch(e){}// no German voice listed: still spoken, with the language set to German so the phone's speech engine uses its German voice
  const gb=v&&/gb/i.test(v.lang||''),txt=line.sayUS&&!gb?line.sayUS:line.say; // British crew: phonetic spellings unless a British voice reads it
  const u=new window.SpeechSynthesisUtterance(txt);if(v){u.voice=v;u.lang=v.lang}else u.lang=side==='GER'?'de-DE':side==='UK'?'en-GB':side==='SOV'?'ru-RU':'en-US';
  const rv=ROLEVOICE[line.role];u.rate=scared?1.3:1.0;u.pitch=Math.min(1,rv.p);u.volume=A.voiceVol?A.voiceVol('crew'):1;if(A.voiceDuck)A.voiceDuck(u,'crew',0.4);{const a=u.onstart,b=u.onend;u.onstart=e=>{tune(u.volume);a&&a(e)};u.onend=u.onerror=e=>{quiet();over();b&&b(e)}} // the device's voice can't be filtered, but it gets the click and hiss. Full voice; the rest of the mix dips a little while they talk
  ss.speak(u);spokeOurs=true}catch(e){}}

A.callouts=api;
})(window.AH);
