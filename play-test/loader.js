// The loader calls every reload, short and with the shell type (Kevin, Dec 29). callouts.js picks from 'reloaded:AP', 'reloaded:HE' or 'reloaded:WP';
// a side without them (its loader has no recording with the shell's name yet) uses its older 'reloaded' lines. Load after talk.js.
// American and British lines have clips in vo/us_loader.js, vus_loader.js and uk_loader.js (radio/src/loaderpack.py, the same free computer voices as the loader's other lines).
// Soviet and Japanese crews have no clips at all; the device's own voice reads them, as before.
(function(A){
'use strict';
const both=(calm,scared)=>({calm,scared});
const full={AP:'Armor piercing',HE:'High explosive'};
const US=t=>both([full[t]+', up.',full[t]+', loaded.',full[t]+', ready.',full[t]+', all set.',"Round's in, "+t+'.','Breech closed, '+t+'.',t+' ready to go.',t+', all set.',"That's "+t+' loaded.','Loaded '+t+', go ahead.',t+' up.',t+' loaded.',t+"'s in.",t+' in the pipe.','Got '+t+' in.','One '+t+', up.',t+', clear.','Up. '+t+'.',t+". You're up.",t+', ready.','Loaded, '+t+'.',t+' up. Go ruin his day.',t+". That one's from my mother.",t+' up. Say please.'],
 [t+' up! Go!',t+' in! Shoot!',t+' up! '+t+' up!',t+'! Fire, fire!','Up, up! '+t+'!',t+"'s in! Hit him!",t+' loaded! Now!','Up! '+t+'! Send it!',t+' up! Shoot the bastard!',full[t]+'! Fire!',full[t]+' loaded! Fire!',t+' loaded! Fire!',t+' ready! Hit him!','Loaded! '+t+'! Now!',t+' loaded! Kill the bastard!',t+' in! Fucking shoot!']);
const VUS=t=>both([full[t]+', up.',t+' up, man.',t+' up.',t+"'s in.",'Loaded. '+t+'.',t+', good to go.','Got '+t+' in.','Up on '+t+'.',t+', ready.',"She's got "+t+'.',t+". Don't miss.",t+' up. Light him up.'],
 [t+' up! Go!',t+' up, man! Shoot!',t+' in! Get some!','Up! '+t+'! Up!',t+'! Fire it!',t+"'s in! Go, go!",t+' loaded! Shoot, man!',t+' up! Waste him!']);
const UK=t=>both([t+' up, sir.',t+' loaded.',t+"'s in.",'Loaded, '+t+'.',t+', ready, sir.','One '+t+', loaded.',t+' in the breech.',t+', when you like.','Right, '+t+' in.',t+'. Mind your fingers.',t+' up. Tea after?'],
 [t+' up! Fire!',t+' in! Shoot!',t+' loaded! Go on!','Up! '+t+'! Up!',t+'! Fire, fire!',t+"'s in! Give it to him!",t+' up, sir! Now!','Loaded! '+t+'!']);
const WP=both(['Willie Pete up.','WP loaded.','Willie Pete, ready.','WP in.','Got Willie Pete in.','Willie Pete loaded.','Willie Pete, all set.'],['Willie Pete up! Go!','WP in! Shoot!','Willie Pete! Burn them!','WP up! WP up!','Willie Pete loaded! Fire!','Willie Pete ready! Now!']);
const role=o=>({calm:o.calm.map(x=>'L|'+x),scared:o.scared.map(x=>'L|'+x)});
const RU=(m,i,en)=>both([m+' готов.^'+en+' ready.',i+' заряжено.^'+en+' loaded.',m+' в стволе.^'+en+' in the barrel.','Есть, '+m.toLowerCase()+'.^'+en+', done.'],[m+'! Огонь!^'+en+'! Fire!',m+' готов! Бей!^'+en+' ready! Hit him!',i+' заряжено! Давай!^'+en+' loaded! Go!']);
const JA=(s,en)=>both([s+'、装填よし。^'+en+' loaded.',s+'よし。^'+en+' ready.',s+'、入りました。^'+en+' is in.'],[s+'よし！撃て！^'+en+' up! Fire!',s+'装填！撃て、撃て！^'+en+' loaded! Fire, fire!']);
const N={US:{AP:US('AP'),HE:US('HE'),WP},VUS:{AP:VUS('AP'),HE:VUS('HE'),WP},UK:{AP:UK('AP'),HE:UK('HE'),WP:both(['Smoke loaded, sir.','Smoke up.','Smoke, ready.'],['Smoke up! Fire!','Smoke loaded! Go on!'])},
 SOV:{AP:RU('Бронебойный','Бронебойным','AP'),HE:RU('Осколочный','Осколочным','HE')},JPN:{AP:JA('徹甲弾','AP'),HE:JA('榴弾','HE')}};
const L=A.callouts&&A.callouts.lines,C=A.crewNew=A.crewNew||{};A.loaderNew=N;
for(const s in N)for(const a in N[s]){const o=role(N[s][a]);if(L&&L[s])L[s]['reloaded:'+a]=o;if(s==='US'||s==='VUS')(C[s]=C[s]||{})['reloaded:'+a]=o} // crewNew: these belong to the same voice as talk.js (CAST in callouts.js)
})(window.AH=window.AH||{});
