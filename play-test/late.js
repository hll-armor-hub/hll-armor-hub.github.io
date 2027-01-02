// Opening the page (Kevin, 2027-01-02: "the loading just needs to be as fast as possible"): the big sound and voice files come after the menu is up, in the order they used to have.
// Must stay the LAST script of the page. A match waits for the two fireball pictures, and at most A.LOAD.wait ms for the sounds (loadfast.js); what is missing then plays the older made-up sound until it arrives.
(function(A){'use strict';
const L=A.LATE={files:["snd/fxball_0.js", "snd/fxball_1.js", "tune.js", "sounds.js", "snd/picks.js", "snd/tankguns.js", "snd/guns.js", "snd/aipicks.js", "snd/shell.js", "snd/hull.js", "voices.js", "snd/scream.js", "snd/cook.js", "snd/calliope.js"],done:0,bad:[]};let ok1;const first=new Promise(r=>ok1=r);
if(typeof document==='undefined'||window.__HEADLESS)return;
L.part=()=>L.files.length?(L.done+L.bad.length)/L.files.length:1;
L.first=()=>Promise.race([first,new Promise(r=>setTimeout(r,8000))]);
const after=f=>{try{if(f==='tune.js'&&A.menuMusic&&A.menuMusic.late)A.menuMusic.late();if(f==='sounds.js'&&window.SFX&&SFX.late)SFX.late();if(f==='snd/fxball_1.js'){ok1();if(A.fireballLate)A.fireballLate()}}catch(e){console.warn('late',f,e&&e.message)}};
const get=(f,again)=>{const s=document.createElement('script');s.src=f;s.async=false;try{s.fetchPriority='low'}catch(e){}s.onload=()=>{L.done++;after(f)};s.onerror=()=>{s.remove();if(again){L.bad.push(f);if(/fxball/.test(f))ok1()}else setTimeout(()=>get(f,1),3000)};document.head.appendChild(s)};
const go=()=>setTimeout(()=>L.files.forEach(f=>get(f)),0);if(document.readyState==='complete')go();else addEventListener('load',go);
})(window.AH=window.AH||{});
