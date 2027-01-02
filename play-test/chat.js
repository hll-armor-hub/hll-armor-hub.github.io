// Text chat in matches with friends (Kevin, 2027-01-02: "a little text chat ... maybe it even does a text to speech using the robotic voices ... your character should visibly move his mouth").
// T or / opens the line, Enter sends, Esc or an empty Enter closes. In the lobby and on a phone there is a CHAT button. net.js carries the messages: the host checks them and says who wrote them.
// The voice: the robot of speak.js when it is there (made in the game, from the writer's place, drives his mouth). Else the one built into the player's browser, and only voices that run on the device itself, so no message goes to a speech service.
// Loaded right after clean.js and fresh.js, before every file that listens to keys: while you type, no key may reach the game.
(function(A){'use strict';
if(typeof document==='undefined'||window.__HEADLESS||A.HEADLESS)return;
const C=A.CHAT={MAX:120,SHOW:14,LINES:5,LEVEL:1,DUCK:.6,LONG:8,WAIT:10};
const net=()=>A.NET&&A.NET.mode&&A.NET.phase?A.NET:null,play=()=>!!(net()&&A.NET.phase==='play'&&A.isRunning&&A.isRunning()),sec=()=>performance.now()/1000;
// what may be written: one line, no control or direction characters, no broken letters
C.tidy=s=>typeof s!=='string'?'':Array.from(s.slice(0,600)).filter(c=>!/[\ud800-\udfff]/.test(c)||c.length===2).join('').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff0-\uffff]/g,' ').replace(/\p{M}{4,}/gu,'').replace(/\s+/g,' ').trim().slice(0,C.MAX).replace(/[\ud800-\udbff]$/,'').trim();
// slurs never show and are never read out (Kevin, 12-28: no slurs in any voice line or text). Ordinary cursing follows each player's own Cursing switch
const SLUR=/n[i1!]gg(?:[e3]r|a|uh)|f[a@]gg?[o0]t|\bfags?\b|\bk[i1]kes?\b|\bsp[i1]cs?\b|\bch[i1]nks?\b|\bgooks?\b|\btrann(?:y|ies)\b|\bwetbacks?\b|\bcoons?\b|\bjaps?\b/iu;
C.mask=t=>{const bad=w=>SLUR.test(w)||!!(A.clean&&!A.clean.ok(w));if(!bad(t))return t;const r=t.split(' ').map(w=>bad(w)?'***':w).join(' ');return bad(r)?'***':r};
// ---------- on the screen ----------
const css=`#chat{position:fixed;left:10px;top:132px;z-index:26;width:min(360px,34vw);pointer-events:none;font:20px/1.12 VT323,"Courier New",monospace;color:#f1ead2}
#chatlog div{width:max-content;max-width:100%;box-sizing:border-box;margin:0 0 3px;padding:2px 8px 3px;background:rgba(18,18,12,.62);text-shadow:0 0 2px #000,0 1px 2px #000;overflow-wrap:anywhere;transition:opacity .5s}#chatlog div.old{opacity:0;display:none}#chat.open #chatlog div.old{opacity:1;display:block}
#chatlog b{font-weight:400;color:#8fe08a}#chatlog b.foe{color:#f08a78}
#chatrow{display:none;pointer-events:auto;align-items:center;background:rgba(18,18,12,.88);border:1px solid #6b6547}#chat.open #chatrow{display:flex}
#chatin{flex:1;min-width:0;font:20px VT323,"Courier New",monospace;color:#fff;background:none;border:0;outline:0;padding:5px 8px}#chatrow:focus-within{border-color:#c9b36a}#chatrow button{font:18px VT323,monospace;color:#1a190f;background:#c9b36a;border:0;padding:6px 12px;min-height:36px}
#bChat{display:none;position:fixed;z-index:26;font:16px VT323,monospace;color:#f1ead2;background:rgba(30,30,20,.7);border:1px solid #6b6547;border-radius:8px;cursor:pointer}
body.chatlobby #chat{left:auto;right:14px;top:auto;bottom:58px;width:min(340px,86vw)}body.chatlobby #bChat{display:block;right:14px;bottom:12px;height:40px;padding:0 16px;background:#3a3828}
body.touch.chatplay #bChat{display:block;left:10px;top:64px;width:56px;height:36px;padding:0}body.touch.chatplay #chat{top:104px;font-size:17px;width:min(300px,36vw)}body.touch #chatlog div{font-size:17px}
body.touch #chat.open{top:6px;bottom:auto;left:50%;right:auto;transform:translateX(-50%);width:min(560px,92vw);z-index:60}body.touch #chat.open #chatlog{display:none}body.touch #chatin{font-size:18px}`;
let box,log,row,inp,btn,open=false,mode='';
function make(){if(box)return;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);const e=(t,p,id)=>{const x=document.createElement(t);if(id)x.id=id;p.appendChild(x);return x};
 box=e('div',document.body,'chat');log=e('div',box,'chatlog');log.setAttribute('role','log');row=e('div',box,'chatrow');inp=e('input',row,'chatin');inp.type='text';inp.maxLength=C.MAX;inp.placeholder='Message to everyone';inp.setAttribute('aria-label','Message to everyone in the match');inp.autocomplete='off';inp.enterKeyHint='send';
 const go=e('button',row);go.textContent='SEND';go.addEventListener('pointerdown',x=>x.preventDefault());go.addEventListener('click',()=>send());btn=e('button',document.body,'bChat');btn.textContent='CHAT';btn.addEventListener('click',()=>open?shut():show());
 inp.addEventListener('blur',()=>setTimeout(()=>{if(open&&document.activeElement!==inp){if(document.pointerLockElement)inp.focus();else if(document.hasFocus())shut()}},120))}
function show(){if(open||!net())return;make();open=true;box.classList.add('open');inp.value='';inp.focus()}
function shut(){if(!open)return;open=false;box.classList.remove('open');inp.value='';inp.blur()}
let credit=4,at=sec();
function send(){const t=C.tidy(inp.value);if(!t)return shut();const n=sec();credit=Math.min(4,credit+(n-at)*.5);at=n;if(credit<1){inp.placeholder='Too fast, wait a moment';setTimeout(()=>{inp.placeholder='Message to everyone'},2000);return}credit--;A.NET.chat(t);shut()}
C.open=show;C.close=shut;C.typing=()=>open;
// while the line is open every key belongs to it. Letting go of a key still reaches the game, so a tank doesn't drive on by itself
addEventListener('keydown',e=>{if(open){e.stopImmediatePropagation();if(e.isComposing)return;if(e.code==='Escape'){e.preventDefault();shut()}else if(e.key==='Enter'){e.preventDefault();if(!e.repeat)send()}else if(e.code==='Tab')e.preventDefault();else if(document.activeElement!==inp)inp.focus();return}
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||!net()||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName||''))return;const c=e.code==='ShiftRight'?'ShiftLeft':e.code;
 if(A.keyBound?A.keyBound('chat',c):c==='KeyT'||c==='Slash'){if(play()&&A.menuOpen&&A.menuOpen())return;e.preventDefault();e.stopImmediatePropagation();show()}},true);
// ---------- a message arrives: id of who wrote it, his name, on my side or not, me ----------
C.add=(id,name,friend,text,me)=>{const t=C.mask(C.tidy(text));if(!t)return;make();const d=document.createElement('div'),b=document.createElement('b');b.textContent=name+': ';if(!friend)b.className='foe';d.append(b,t);d._t=sec();log.appendChild(d);while(log.children.length>C.LINES)log.firstChild.remove();say(id,t)};
C.clear=()=>{shut();if(log)log.textContent='';Q.length=0;hush()};
// ---------- read aloud: one fixed voice a player ----------
const Q=[];let cur=null;const shout=t=>/!\s*$/.test(t)||/\p{Lu}{3}/u.test(t)&&t===t.toUpperCase();
const on=()=>!!A.sel&&A.sel.chatVoice!==false&&(!A.voiceOn||A.voiceOn()),level=()=>(A.voiceVol?A.voiceVol('radio'):1)*C.LEVEL,len=t=>1+t.length/14;
function pick(id){let L=[];try{L=speechSynthesis.getVoices()||[]}catch(e){}L=L.filter(v=>v.localService&&/^en/i.test(v.lang||''));return L.length?L[id%L.length]:null}
function say(id,t){const s=(A.SPEAK?t:t.replace(/\*{3}/g,' ')).replace(/([^*])\1{4,}/gu,'$1$1$1').trim();if(!/[\p{L}\p{N}]/u.test(s))return;const i=Q.findIndex(q=>q.id===id);if(i>=0)Q.splice(i,1);Q.push({id,t:s,at:sec(),n:0});if(Q.length>3)Q.shift();next()} // one waiting a player, three in all: the voice never runs far behind the battle
function done(q){if(cur!==q)return;cur=null;clearTimeout(q.to);if(q.hiss)q.hiss();if(window.SFX&&SFX.duck)SFX.duck('chat',null)}
function hush(){const q=cur;if(!q)return;done(q);if(q.cut)try{q.cut()}catch(e){}try{if(q.u)speechSynthesis.cancel()}catch(e){}}
function start(q,t){q.on=sec();if(!q.mouth)q.mouth=1;clearTimeout(q.to);q.to=setTimeout(()=>{if(cur===q)q.u?hush():done(q)},t*1000)}
let quiet=0;const crew=q=>{if(sec()-q.at>3)return false;let b=false;try{b=speechSynthesis.speaking||speechSynthesis.pending}catch(e){}if(b){quiet=sec();return true}if(document.querySelector('.co-wrap.co-show')){quiet=sec();return true}return sec()-quiet<.5}; // your crew speaks first; behind a crew that never stops a message waits 3 seconds, then it is the next one the browser says
// the robot: each player has a pitch of his own. Near (45 m) it comes out of the writer's mouth, farther away or from a tank over the radio
C.VOICE='robot';C.NEAR=45;const TONE=[1,.82,1.2,.91,1.34,1.09,.75];
const manOf=id=>{const N=net();if(!N||N.phase!=='play')return null;if(N.mode==='host'){const p=N.peers.find(p=>p.id===id);return p&&p.man||null}const g=N.gh&&N.gh.get(id);return g&&g.s||null},mine=id=>{const N=net();return !!N&&id===(N.mode==='host'||N.phase==='lobby'&&N.myId===undefined?0:N.phase==='lobby'?N.myId:N.id)};
function robot(q){const o={pitch:TONE[q.id%TONE.length],shout:shout(q.t)};let v=A.SPEAK.VOICES[C.VOICE]||A.SPEAK.VOICES.robot,j=A.SPEAK.job(q.t.replace(/\*{3}/g,' ~~ '),v,o);if(j&&j.dur>C.LONG)j=A.SPEAK.job(q.t,Object.assign({},v,{rate:v.rate*Math.min(1.35,j.dur/C.LONG)}),o);
 if(!j){start(q,len(q.t));return}q.to=setTimeout(()=>{if(cur===q)done(q)},6000);
 const go=()=>{if(cur!==q)return;if(!j.step(3))return setTimeout(go,8);const X=window.SFX,c=X&&X.ctx;if(!c||c.state!=='running'||!on()||!(level()>0)){start(q,j.dur);q.env=j.env;return}
  const b=c.createBuffer(1,j.pcm.length,j.rate);b.copyToChannel(j.pcm,0);const m=mine(q.id)||!play()?null:manOf(q.id),P=A.player&&A.player.pos,d=m&&P&&m.alive!==false&&!m.car?Math.hypot(m.pos.x-P.x,m.pos.y-P.y,m.pos.z-P.z):Infinity,vol=Math.min(1,level());
  const over=()=>done(q);if(d<C.NEAR){const h=m.pos;q.cut=X.voice(b,vol*Math.max(.45,1/(1+d/22)),over,null,1,{get x(){return h.x},get y(){return h.y+1.6},get z(){return h.z}})}
  else if(!mine(q.id)&&play()&&X.radio){q.hiss=X.radio(j.dur,'net',vol);q.cut=q.hiss&&X.voice(b,vol,over,q.hiss,1)}else q.cut=X.voice(b,vol*(mine(q.id)?.6:.8),over,null,1);
  q.via=d<C.NEAR?'mouth':q.hiss?'radio':'plain';start(q,j.dur+1);q.env=j.env;if(!q.cut){clearTimeout(q.to);q.to=setTimeout(over,j.dur*1000)}else if(X.duck)X.duck('chat',C.DUCK)};go()}
function next(){if(cur||!Q.length)return;while(Q.length&&sec()-Q[0].at>C.WAIT)Q.shift();const q=Q[0];if(!q)return;
 if(A.SPEAK&&window.SAYD){if(on()&&level()>0&&crew(q))return;Q.shift();cur=q;robot(q);return}
 const v=on()&&level()>0&&window.speechSynthesis&&typeof SpeechSynthesisUtterance==='function'?pick(q.id):null;
 if(!v){Q.shift();cur=q;start(q,len(q.t));return} // nothing to hear on this device: his mouth still moves
 if(crew(q))return;Q.shift();cur=q;
 const u=q.u=new SpeechSynthesisUtterance(q.t);u.voice=v;u.lang=v.lang;u.pitch=[.8,1,.6,1.2][q.id%4];u.rate=1.05;u.volume=Math.min(1,level());
 u.onstart=()=>{if(cur!==q)return;start(q,C.LONG);if(window.SFX&&SFX.duck)SFX.duck('chat',C.DUCK);if(window.SFX&&SFX.radio)q.hiss=SFX.radio(C.LONG,'net',u.volume)};
 u.onend=()=>done(q);u.onerror=e=>{const was=cur===q;done(q);if(was&&/interrupted|canceled/.test(e.error||'')&&q.n++<1&&net()){q.u=q.hiss=null;q.mouth=0;q.on=0;Q.unshift(q)}}; // a crew line cut it off: once more
 q.to=setTimeout(()=>{if(cur===q)hush()},6000);try{speechSynthesis.speak(u)}catch(e){done(q)}}
// ---------- his mouth (gait.js asks for every man drawn close by). Opens about 2 cm, 3.5 cm when he shouts, and shuts between the words ----------
const who=s=>s.gh&&s.of?s.of.gid!==undefined?s.of.gid:s.of.net?s.of.net.id:-1:-1;
C.talks=s=>!!(cur&&cur.on&&who(s)===cur.id);
C.jaw=s=>{const q=s.grin||s.of&&s.of.grin?null:cur;if(!q||!q.on||who(s)!==q.id)return 0;
 if(q.env){const e=q.env[Math.floor((sec()-q.on)*50+1)]||0;return e<.12?0:Math.min(1,e)*(shout(q.t)?.035:.023)}
 const t=sec()-q.on,a=Math.abs(Math.sin(t*9.5))*(.8+.2*Math.sin(t*4.3)),gap=Math.sin(t*2.9)>.86?0:1;return Math.max(0,a)*gap*(shout(q.t)?.035:.023)};
C.level=s=>{const q=s.grin||s.of&&s.of.grin?null:cur;if(!q||!q.on||!q.env||who(s)!==q.id)return null;return(q.env[Math.floor((sec()-q.on)*50+1)]||0)*(shout(q.t)?1.5:1)}; // for the carved men's jaw (jaw.js): every picture, no steps
C.state=()=>({open,cur:cur&&{id:cur.id,t:cur.t,on:!!cur.on,voice:cur.u?cur.u.voice.name:cur.via||null},q:Q.length});
setInterval(()=>{const n=net(),m=!n?'':play()?'chatplay':A.NET.phase==='lobby'?'chatlobby':'';if(m!==mode){if(m)make();for(const k of['chatplay','chatlobby'])document.body.classList.toggle(k,k===m);mode=m;if(!m&&open)shut()}if(!n){if(log&&log.firstChild||cur)C.clear();return}
 if(log)for(const d of log.children)d.classList.toggle('old',sec()-d._t>(m==='chatlobby'?120:C.SHOW));next()},250);
// Settings: read aloud or not
addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('chatVoice');if(!b)return;const ui=()=>{const o=A.sel&&A.sel.chatVoice!==false;b.textContent='Read aloud: '+(o?'on':'off');b.classList.toggle('on',o)};ui();b.addEventListener('click',()=>{A.sel.chatVoice=A.sel.chatVoice===false;if(A.sel.chatVoice===false)hush();if(A.saveSel)A.saveSel();ui()})});
})(window.AH=window.AH||{});
