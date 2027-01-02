// Menu music and menu button sounds. The piece is original, played with free orchestra recordings (VSCO 2 Community Edition, CC0); its score is kept outside the game,
// and tune.js holds the finished recording, so it is ready to play at once.
(function(A){
let buffer=null,rendering=false,want=true,src=null,gain=null;
const RUN=1,LOOP=64,FROM=0,LEVEL=0.1011; // one second of run-in, the loop, and where to come in: from the very start (Kevin 01-01). LEVEL: how loud the menu music is at a given slider setting (-20 dB: two cuts of 10 dB, Kevin 12-28); the helicopters' songs have their own slider and bus
function render(){if(buffer||rendering||!window.TUNE)return;rendering=true;const C=window.OfflineAudioContext||window.webkitOfflineAudioContext;let X=null;for(const r of[32000,44100])if(!X)try{X=new C(2,r,r)}catch(e){}if(!X)return;
 const b=atob(window.TUNE),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);window.TUNE=null;X.decodeAudioData(u.buffer,o=>{buffer=o;play()},()=>{})}
function play(){const c=SFX.ctx;if(src&&c&&gain.context!==c)src=gain=null; // the sound was restarted
 if(!want||src||!buffer||!c||c.state!=='running')return;const g=document.hidden?0:LEVEL;gain=c.createGain();gain.gain.setValueAtTime(0,c.currentTime);gain.gain.linearRampToValueAtTime(g,c.currentTime+0.05);gain.connect(SFX.menuOut);
 src=c.createBufferSource();src.buffer=buffer;src.loop=true;src.loopStart=RUN;src.loopEnd=RUN+LOOP;src.connect(gain);src.start(0,RUN+FROM)}
function stop(){const c=SFX.ctx;if(!src||!c)return;const s=src,g=gain,t=c.currentTime;src=gain=null;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,0.7);s.stop(t+5);s.onended=()=>g.disconnect()}
A.menuMusic=on=>{want=on;if(on){render();play()}else stop()};
A.menuMusic.late=()=>{if(want)render()};A.menuMusic.wake=()=>wake();A.menuMusic.state=()=>({buffer,playing:!!src,gain});
// browsers allow sound only after a click, tap or key press
const wake=()=>{if(!want||src&&gain.context===SFX.ctx)return;SFX.resume();const c=SFX.ctx;if(!c)return;if(c.state==='running')play();else c.resume().then(play).catch(()=>{})};
for(const e of['pointerdown','pointerup','click','keydown'])document.addEventListener(e,wake,true);
document.addEventListener('visibilitychange',()=>{const c=SFX.ctx;if(gain&&c){gain.gain.cancelScheduledValues(c.currentTime);gain.gain.setTargetAtTime(document.hidden?0:LEVEL,c.currentTime,0.4)}});
render();
// some browsers let a page you visit often play at once: try on load, otherwise the first click or key starts it
addEventListener('load',()=>{if(want&&!src){SFX.resume();const c=SFX.ctx;if(c){c.addEventListener('statechange',()=>play());play()}}});
// ---------- button sounds: a light tick on moving to a button, a firmer switch on pressing it ----------
const SCOPE='.screen,#menu,#end',ITEM='button,select,input,.card,[role=button]';
const item=e=>{const b=e.target&&e.target.closest&&e.target.closest(ITEM);return b&&!b.disabled&&b.closest(SCOPE)?b:null};
let over=null,lastT=0;
const tick=()=>{const n=performance.now();if(n-lastT>35){lastT=n;SFX.ui(0)}};
document.addEventListener('pointerover',e=>{const b=item(e);if(b===over)return;over=b;if(b&&e.pointerType!=='touch')tick()},true);
let keyT=-1e9;document.addEventListener('keydown',()=>{keyT=performance.now()},true);
document.addEventListener('focusin',e=>{if(performance.now()-keyT<120&&item(e))tick()});
document.addEventListener('click',e=>{if(item(e)&&e.target.type!=='range')SFX.ui(1)},true);
// arrow keys walk the buttons of the open menu, Enter presses
document.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowUp:-1}[e.code];if(!d||e.defaultPrevented||/^(INPUT|SELECT)$/.test(e.target.tagName))return;
 const s=['dead','title','custom','howto','settings','menu','end'].map(i=>document.getElementById(i)).find(x=>x&&x.offsetParent!==undefined&&x.getClientRects().length);if(!s)return;
 const L=[...s.querySelectorAll('button')].filter(b=>!b.disabled&&b.getClientRects().length);if(!L.length)return;e.preventDefault();const i=L.indexOf(document.activeElement);L[i<0?(d>0?0:L.length-1):(i+d+L.length)%L.length].focus()});
})(window.AH=window.AH||{});
