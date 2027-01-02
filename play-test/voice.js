// Voice chat in matches with friends (Kevin, 2027-01-02: "Can get be voice chat in game is that even possible for multiplayer or no").
// The voice travels over the direct line that the match already has between each friend and the host (WebRTC). The host's browser mixes, for every player, everybody else's voice.
// Nothing ever goes through the invite service: a player who has no direct line has no voice chat and is told so.
// The microphone: off until the player presses the button, silent until the talk key is held, and given back to the system when the player turns it off or leaves the match.
// Loaded after chat.js, so a key pressed while a message is being written never gets here. net.js calls ask (host), tell (friend), box and tag (lobby, U panel).
(function(A){'use strict';
if(typeof document==='undefined'||window.__HEADLESS||A.HEADLESS)return;
const V=A.VOICE={RATE:32000,DIP:.75,CREW:.6,HOLD:.4,LOUD:.012,TAIL:.18,GATE:.35,MAXSDP:12000};
const net=()=>A.NET&&A.NET.mode&&A.NET.phase?A.NET:null,host=()=>!!(A.NET&&A.NET.mode==='host'),sec=()=>performance.now()/1000;
const myId=()=>host()?0:A.NET.phase==='lobby'?A.NET.myId:A.NET.id;
let C=null,out=null,mic=null,micSrc=null,asking=false,why='',talk=false,tailT=0,sentAt=0,wantTalk=false,mute=new Set(),on=new Set(),list=new Map(),mixAn=null,mixEl=null,lines=new Map(),gs=null,myGate=null,myAn=null,heard=-9,dipped=false,last='',hint='',hintT=0;
// ---------- sound: an output of its own, so menus and restarts of the game's sound don't cut a friend off ----------
function ctx(){if(C)return C;try{C=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}
 const hp=C.createBiquadFilter(),g=C.createGain(),l=C.createDynamicsCompressor();hp.type='highpass';hp.frequency.value=100;g.gain.value=vol();l.threshold.value=-9;l.knee.value=4;l.ratio.value=16;l.attack.value=.003;l.release.value=.12;hp.connect(g);g.connect(l);l.connect(C.destination);out={in:hp,g};
 if(C.state!=='running')C.resume().catch(()=>{});return C}
const vol=()=>A.voiceVol?A.voiceVol('vc'):1;
const buf=new Float32Array(512);function rms(an){if(!an)return 0;const t=sec();if(t-(an._t||-9)<.03)return an._v;an._t=t;an.getFloatTimeDomainData(buf);let s=0;for(let i=0;i<buf.length;i++)s+=buf[i]*buf[i];return an._v=Math.sqrt(s/buf.length)}
const analyser=()=>{const a=C.createAnalyser();a.fftSize=512;return a};
// a stream from the line into the mixer. Chrome only delivers it while an audio element holds it too (muted)
function tap(track){const s=new MediaStream([track]),el=new Audio();el.muted=true;el.srcObject=s;el.play().catch(()=>{});return{el,src:C.createMediaStreamSource(s)}}
function click(up){if(!C||C.state!=='running')return;const t=C.currentTime+.005,o=C.createOscillator(),g=C.createGain();o.frequency.value=up?880:560;g.gain.setValueAtTime(.05*(A.voiceVol?A.voiceVol('master')||0:1)||.02,t);g.gain.exponentialRampToValueAtTime(.0001,t+.05);o.connect(g);g.connect(C.destination);o.start(t);o.stop(t+.06)} // only for whoever presses the key
// Opus for speech: 32 kbit/s, next to nothing while nobody talks
const speech=s=>String(s).replace(/^(a=fmtp:(\d+) .*useinbandfec=1.*?)\r?$/gm,(m,a)=>/usedtx/.test(a)?m:a+';usedtx=1;maxaveragebitrate='+V.RATE+'\r');
const limit=tx=>{try{const p=tx.getParameters();if(p.encodings&&p.encodings[0]){p.encodings[0].maxBitrate=V.RATE;tx.setParameters(p).catch(()=>{})}}catch(e){}};
// ---------- the microphone ----------
const WHY={NotAllowedError:'Your browser did not allow the microphone. Click the sign left of the web address, allow the microphone, then try again.',NotFoundError:'No microphone found. Plug one in, then try again.',NotReadableError:'Another program is holding the microphone. Close it, then try again.'};
V.micOn=async()=>{if(mic||asking||!net()||noLine())return !!mic;asking=true;why='';ctx();draw();let s=null;
 try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw{name:'none'};s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false})}
 catch(e){why=WHY[e&&e.name]||'This browser gives the game no microphone.'}
 asking=false;if(!s){draw();return false}if(!net()||noLine()||!ctx()){for(const t of s.getTracks())t.stop();draw();return false}
 mic=s.getAudioTracks()[0];mic.enabled=false;mic.onended=()=>{V.micOff();why='The microphone was unplugged or taken away.';draw()};
 if(host()){micSrc=C.createMediaStreamSource(s);myGate=C.createGain();myGate.gain.value=0;myAn=analyser();micSrc.connect(myGate);myGate.connect(myAn);for(const l of lines.values())join(l)}
 else{if(gs){gs.tx.sender.replaceTrack(mic).then(()=>limit(gs.tx.sender)).catch(()=>{})}A.NET.vsend(null,{t:'vc',on:1})}
 roster();draw();return true};
V.micOff=()=>{key(false);cut();if(mic){mic.onended=null;mic.stop();mic=null;if(micSrc){micSrc.disconnect();myGate.disconnect();micSrc=myGate=myAn=null}if(net()&&!host()){if(gs)gs.tx.sender.replaceTrack(null).catch(()=>{});A.NET.vsend(null,{t:'vc',on:0})}}roster();draw()};
// hold to talk
function key(d){wantTalk=d;if(d){if(!mic||!net()||noLine())return;clearTimeout(tailT);tailT=0;if(!talk){talk=true;mic.enabled=true;ctx();if(C.state!=='running')C.resume().catch(()=>{});click(true);flag()}}else if(talk&&!tailT)tailT=setTimeout(()=>{cut();click(false)},V.TAIL*1000);draw()}
function cut(){clearTimeout(tailT);tailT=0;if(!talk)return;talk=false;if(mic)mic.enabled=false;flag();draw()} // the last syllable is out: the microphone sends silence again
let flT=0;function flag(){if(host()){gate(myGate,talk);said(0,talk);return}clearTimeout(flT);const w=.12-(sec()-sentAt);if(w>0){flT=setTimeout(flag,w*1000+5);return}if(net()&&flag.v!==talk){flag.v=talk;sentAt=sec();A.NET.vsend(null,{t:'vt',on:talk?1:0})}} // tapping the key fast never floods the host
const gate=(g,o)=>{if(g&&C)g.gain.setTargetAtTime(o?1:0,C.currentTime,o?.004:.03)};
// ---------- host: one line a friend, and for every listener a mix without himself and without those he muted ----------
const noLine=()=>{const n=A.NET;if(!window.RTCPeerConnection)return true;return n.mode==='guest'&&!!(n.via||n.pc&&n.pc.none)};
const direct=p=>p.hi&&!p.dead&&!p.why&&!p.boot&&!p.via&&p.pc&&!p.pc.none&&p.pc.connectionState!=='failed';
const wanted=()=>!!mic||A.NET.peers.some(p=>p.vcOn);
function open(p){const l={p,mute:new Set(),in:null,gate:null,an:null,to:new Map(),busy:true};lines.set(p.id,l);ctx();if(!C)return;l.dest=C.createMediaStreamDestination();
 const t=l.dest.stream.getAudioTracks()[0];l.tx=p.pc.addTransceiver(t,{direction:'sendrecv',streams:[l.dest.stream]});limit(l.tx.sender);
 const r=tap(l.tx.receiver.track);l.el=r.el;l.in=r.src;l.an=analyser();l.gate=C.createGain();l.gate.gain.value=0;l.own=C.createGain();l.own.gain.value=mute.has(p.id)?0:1;l.in.connect(l.gate);l.gate.connect(l.an);l.gate.connect(l.own);l.own.connect(out.in);
 for(const o of lines.values())if(o!==l){join(o);join(l)}join(l);
 (async()=>{try{await p.pc.setLocalDescription(await p.pc.createOffer());l.wait=true;A.NET.vsend(p,{t:'vs',k:'offer',s:p.pc.localDescription.sdp})}catch(e){console.warn('voice offer',e.message)}})()}
// connects everybody else's voice to this listener
function join(l){if(!l.dest)return;const src=[[0,myGate],...[...lines.values()].filter(o=>o!==l).map(o=>[o.p.id,o.gate])];for(const[id,g]of src){const c=l.to.get(id);if(!g||c&&c.from===g)continue;if(c)c.g.disconnect();const n=C.createGain();n.gain.value=l.mute.has(id)?0:1;g.connect(n);n.connect(l.dest);l.to.set(id,{g:n,from:g})}}
function shutLine(id){const l=lines.get(id);if(!l)return;lines.delete(id);for(const c of l.to.values())c.g.disconnect();for(const o of lines.values()){const c=o.to.get(id);if(c){c.g.disconnect();o.to.delete(id)}}if(l.in){l.in.disconnect();l.gate.disconnect();l.own.disconnect();l.el.srcObject=null}said(id,false)}
function said(id,o){const was=on.has(id);if(o===was)return;if(o)on.add(id);else on.delete(id);for(const p of A.NET.peers)if(direct(p))A.NET.vsend(p,{t:'vt',w:id,on:o?1:0});draw()}
// what a friend asks. Returns false for nonsense, which net.js counts against him
V.ask=(p,m)=>{const l=lines.get(p.id);
 if(m.t==='vc'){if(m.on!==0&&m.on!==1)return false;p.vcOn=!!m.on&&direct(p);if(!p.vcOn&&l){clearTimeout(l.off);gate(l.gate,false);said(p.id,false)}roster();return true}
 if(m.t==='vt'){if(m.on!==0&&m.on!==1)return false;if(!l||!p.vcOn)return true;clearTimeout(l.off);if(m.on){gate(l.gate,true);said(p.id,true)}else l.off=setTimeout(()=>{gate(l.gate,false);said(p.id,false)},V.GATE*1000);return true} // the sound runs a little behind the message
 if(m.t==='vm'){if(!Array.isArray(m.m)||m.m.length>8||!m.m.every(x=>Number.isInteger(x)&&x>=0&&x<=200))return false;if(l){l.mute=new Set(m.m);for(const[id,c]of l.to)c.g.gain.value=l.mute.has(id)?0:1}return true}
 if(m.t==='vs'){if(!l||!l.wait||m.k!=='answer'||typeof m.s!=='string')return false;l.wait=false;p.pc.setRemoteDescription({type:'answer',sdp:speech(m.s)}).then(()=>{l.up=true;limit(l.tx.sender)}).catch(e=>console.warn('voice answer',e.message));return true}
 return false};
V.wants=p=>{const l=lines.get(p.id);return !!(l&&l.wait)}; // only then may a friend send a long message
// ---------- friend ----------
let offers=0;V.tell=m=>{
 if(m.t==='vs'){if(m.k!=='offer'||typeof m.s!=='string'||m.s.length>V.MAXSDP||++offers>4)return;offer(m.s);return}
 if(m.t==='vt'){if(Number.isInteger(m.w)&&m.w>=0&&m.w<=200&&m.w!==myId()){if(m.on===1&&on.size<8)on.add(m.w);else on.delete(m.w);draw()}return}
 if(m.t==='vl'&&Array.isArray(m.L)){list=new Map(m.L.slice(0,8).filter(q=>Array.isArray(q)&&Number.isInteger(q[0])&&[0,1,2].includes(q[1])).map(q=>[q[0],q[1]]));draw()}};
async function offer(sdp){const pc=A.NET.pc;if(noLine()||!ctx())return;try{await pc.setRemoteDescription({type:'offer',sdp:speech(sdp)});const tx=pc.getTransceivers().find(t=>t.receiver.track&&t.receiver.track.kind==='audio');if(!tx)return;tx.direction='sendrecv';if(mic)await tx.sender.replaceTrack(mic);
  await pc.setLocalDescription(await pc.createAnswer());if(A.NET.pc!==pc)return;A.NET.vsend(null,{t:'vs',k:'answer',s:pc.localDescription.sdp});gs={tx};if(mic&&tx.sender.track!==mic)await tx.sender.replaceTrack(mic);limit(tx.sender);
  const r=tap(tx.receiver.track);mixEl=r.el;mixAn=analyser();r.src.connect(mixAn);r.src.connect(out.in);if(mute.size)A.NET.vsend(null,{t:'vm',m:[...mute]})}catch(e){console.warn('voice line',e.message)}}
// ---------- who has a microphone on: 0 no, 1 yes, 2 no direct line ----------
let told='';function roster(){if(!net()||!host())return;const L=[[0,mic?1:0],...A.NET.peers.filter(p=>p.hi&&!p.why).map(p=>[p.id,direct(p)?p.vcOn?1:0:2])];list=new Map(L);const k=JSON.stringify(L);for(const p of A.NET.peers)if(p.hi&&!p.why&&p.vlTold!==k){p.vlTold=k;A.NET.vsend(p,{t:'vl',L})}if(k!==told){told=k;draw()}}
V.mute=(id,o)=>{if(o)mute.add(id);else mute.delete(id);if(host()){const l=lines.get(id);if(l&&l.own)l.own.gain.value=o?0:1}else if(gs)A.NET.vsend(null,{t:'vm',m:[...mute].slice(0,8)});draw()};
// ---------- level: dips the battle and quiets the crew only while there is real speech ----------
const level=id=>{if(host()){const l=lines.get(id);return l?rms(l.an):0}return rms(mixAn)},talkers=()=>[...on].filter(id=>!mute.has(id)&&id!==(net()?myId():-1));
function dip(){const t=sec(),T=talkers();if(T.length&&vol()>0&&T.some(id=>level(id)>V.LOUD))heard=t;const d=t-heard<V.HOLD,S=window.SFX;if(!S)return;if(d){S.duck('vc',V.DIP);if(S.crewDip)S.crewDip(V.CREW)}else if(dipped){S.duck('vc',null);if(S.crewDip)S.crewDip(1)}dipped=d}
// ---------- his mouth follows the loudness of his voice (gait.js asks chat.js, this answers first) ----------
const who=s=>s.gh&&s.of?s.of.gid!==undefined?s.of.gid:s.of.net?s.of.net.id:-1:-1;
const speaks=s=>{const id=on.size?who(s):-1;return id>=0&&on.has(id)&&!mute.has(id)&&!(s.grin||s.of&&s.of.grin)?id:-1};
if(A.CHAT&&A.CHAT.jaw){const j0=A.CHAT.jaw,t0=A.CHAT.talks;A.CHAT.jaw=s=>{const id=speaks(s);if(id<0){s.vcJ=0;return j0(s)}s.vcJ=(s.vcJ||0)+(Math.min(1,level(id)*7)*.035-(s.vcJ||0))*.5;return s.vcJ<.002?0:s.vcJ};if(t0)A.CHAT.talks=s=>speaks(s)>=0||t0(s)} // talks: the carved men's own jaw asks it
// ---------- on the screen ----------
const css=`#vcbox{position:fixed;left:50%;top:126px;transform:translateX(-50%);z-index:12;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:4px;font:19px/1.1 VT323,"Courier New",monospace;color:#f1ead2;text-shadow:0 0 2px #000,0 1px 2px #000}
body.chatlobby #vcbox{top:14px;z-index:27}#vcbox.up{top:8px;z-index:60}body.touch #vcbox:not(.up){top:104px}body.touch #vcbox{font-size:16px}body.touch #vcbox .live{font-size:16px}#vcbox div{background:rgba(18,18,12,.66);padding:3px 10px 4px}#vcbox .live{font-size:18px;white-space:nowrap}#vcbox .live b{font-weight:400;color:rgb(210,70,55)}#vcbox .who b{font-weight:400;color:#8fe08a}#vcbox .who b.foe{color:#f08a78}
body.chatlobby #vcmic,body.touch #vcmic{display:none!important}#vcmic{position:fixed;left:10px;top:106px;z-index:26;pointer-events:none;font:16px/1 VT323,monospace;color:#d8cfae;background:rgba(18,18,12,.55);padding:3px 7px}.vck,#vcmic kbd{display:inline-block;font:inherit;line-height:1;color:#f2c94c;border:1px solid #a99b62;border-radius:3px;padding:1px 6px;margin:0 2px}
#vcTalk{display:none;position:fixed;z-index:26;left:72px;top:64px;width:60px;height:36px;padding:0;font:16px VT323,monospace;color:#f1ead2;background:rgba(30,30,20,.7);border:1px solid #6b6547;border-radius:8px;touch-action:none;user-select:none;-webkit-user-select:none}#vcTalk.on,.vcp .on{background:#a81f16!important;color:#fff!important}body.touch.chatplay #vcTalk.has{display:block}
.vcp{margin:10px 0;padding:9px 11px;border:1px solid #6b6545;font:15px/1.35 sans-serif;color:#e8e2cc}.vcp button,.vct button{cursor:pointer;background:#3a3828;color:#e8e2cc;border:1px solid #6b6545;font:600 14px sans-serif}.vcp button{padding:8px 12px;margin:0 8px 4px 0;touch-action:none}.vct button{margin-left:8px;font-size:12px;padding:2px 7px}.vct{font-size:13px;color:#b5ad8f}.vcp .s{font-weight:700}`;
let hud=null,small=null,tb=null;const boxes=[],tags=[];
const e=(t,x,p,c)=>{const n=document.createElement(t);if(x)n.textContent=x;if(c)n.className=c;if(p)p.appendChild(n);return n};
function make(){if(hud)return;e('style',css,document.head);hud=e('div','',document.body);hud.id='vcbox';hud.setAttribute('role','status');small=e('div','',document.body);small.id='vcmic';tb=e('button','TALK',document.body);tb.id='vcTalk';holdBtn(tb);tb.addEventListener('pointerdown',()=>{if(!mic)say('Your microphone is off. Turn it on '+(A.NET.phase==='lobby'?'in the lobby':'in the menu'))})}
function holdBtn(b){b.addEventListener('pointerdown',x=>{x.preventDefault();x.stopPropagation();try{b.setPointerCapture(x.pointerId)}catch(q){}key(true)});for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,()=>key(false));b.addEventListener('contextmenu',x=>x.preventDefault())}
const keyN=()=>(A.voiceKey?A.voiceKey():'')||'the talk key',touch=()=>document.body.classList.contains('touch');
const nameOf=id=>{const n=A.NET;if(id===0&&!host()){const q=n.who&&n.who.get(0)||{},s=(n.seats||[]).find(q=>q[0]===0);const x=q.name||s&&s[1]||'Host';return x==='Player'?'Host':x}if(host()){const p=n.peers.find(p=>p.id===id);return p?p.name:'Player'}const q=n.who&&n.who.get(id),s=(n.seats||[]).find(q=>q[0]===id);return q&&q.name||s&&s[1]||'Player'};
const foe=id=>{const n=A.NET;if(host()){const p=n.peers.find(p=>p.id===id);return !!p&&(n.phase==='play'&&p.team||p.side)!==(n.phase==='play'?A.playerTeam:A.sel.team)}if(n.phase==='lobby'){const s=(n.seats||[]).find(q=>q[0]===id);return !!s&&s[3]!==n.side}const q=(n.players?n.players():[]).find(q=>q[0]===nameOf(id));return !!q&&!q[2]};
const NOLINE='Voice chat is not available for you: your connection to the host goes through the invite service, and voice only travels over a direct line. Text chat works.';
// the button and what it means, in the lobby and under U
V.box=p=>{const d=e('div','',p,'vcp');boxes.push(d);d._k='';fillBox(d);return d};
function fillBox(d){if(!net()){d.style.display='none';return}d.style.display='';const nl=noLine(),none=host()&&A.NET.peers.filter(p=>p.hi&&!p.why).length>0&&!A.NET.peers.some(direct),k=JSON.stringify([!!mic,asking,why,nl,none,keyN(),touch()]);if(k===d._k){if(d._t)d._t.classList.toggle('on',talk);return}d._k=k;d._t=null;d.textContent='';
 e('div','Voice chat',d,'s');if(nl){e('div',NOLINE,d);return}
 if(mic){const t=d._t=e('button','Hold this to talk',d);t.classList.toggle('on',talk);holdBtn(t);const b=e('button','Turn my microphone off',d);b.addEventListener('click',()=>V.micOff());const q=e('div','Nobody hears you until you hold ',d);if(touch())q.append('TALK.');else{e('kbd',keyN().replace(' (left of 1)',''),q,'vck');q.append(/left of 1/.test(keyN())?' (left of 1 on the keyboard).':'.')}}
 else{const b=e('button',asking?'Your browser is asking...':'Turn my microphone on',d);b.disabled=asking;b.addEventListener('click',()=>V.micOn());e('div','Your microphone is off. You can hear friends without one. Once it is on, you talk only while you hold '+(touch()?'TALK':keyN())+', and everyone in the match hears it, both sides. Headphones stop echo.',d)}
 if(why)e('div',why,d).style.color='#e8c860';if(none)e('div','Your friends have no direct line to you, so they can\'t hear you.',d).style.color='#e8c860'}
// behind a player's name: has he a microphone, and a button to mute him
V.tag=(p,id)=>{if(!net()||!Number.isInteger(id)||id<0||id===myId())return;const s=e('span','',p,'vct');s._id=id;s._k='';tags.push(s);fillTag(s)};
function fillTag(s){if(!net())return;const id=s._id,st=list.get(id)||0,k=st+'|'+mute.has(id)+'|'+on.has(id);if(k===s._k)return;s._k=k;s.textContent='';if(st===2&&!noLine()){e('span',' · no voice chat (no direct line)',s);return}if(noLine())return;if(st===1)e('span',mute.has(id)?' · muted':on.has(id)?' · talking':' · microphone on',s);if(st===1||mute.has(id)){const b=e('button',mute.has(id)?'unmute':'mute',s);b.addEventListener('click',()=>V.mute(id,!mute.has(id)))}}
const paused=()=>{const q=document.getElementById('pause');return !!q&&!q.classList.contains('hide')};
function draw(){const n=net();if(!n){if(hud){hud.textContent='';small.style.display='none';tb.classList.remove('has')}return}make();hud.classList.toggle('up',paused());
 const pz=paused(),T=talkers(),k=JSON.stringify([pz,talk,!!tailT,T.map(i=>[nameOf(i),foe(i)]),!!mic,hint,keyN(),touch()]);
 if(k!==last){last=k;hud.textContent='';if(talk){const d=e('div','',hud,'live');e('b','● MIC ON',d);d.append(', everyone hears you')}for(const id of pz?[]:T.slice(0,4)){const d=e('div','',hud,'who'),b=e('b',nameOf(id),d,foe(id)?'foe':'');d.append(' is talking')}if(hint)e('div',hint,hud);small.style.display=mic&&!talk?'':'none';small.textContent='';small.append('Mic silent · hold ');e('kbd',keyN().replace(' (left of 1)',''),small);small.append(/left of 1/.test(keyN())?' (left of 1) to talk':' to talk');tb.classList.toggle('has',!noLine()&&!pz);tb.classList.toggle('on',talk)}
 for(const L of[boxes,tags])for(let i=L.length-1;i>=0;i--)if(!L[i].isConnected)L.splice(i,1);boxes.forEach(fillBox);tags.forEach(fillTag)}
// phones have no U key: in a match the same box and the mute buttons sit in the menu
let mb=null,mbK='';function menuBox(){const q=document.querySelector('#pause .pbox');if(!q)return;const o=!!net()&&A.NET.phase==='play'&&touch(),k=o?JSON.stringify([...list.keys()].map(i=>[i,nameOf(i)])):'';if(k===mbK)return;mbK=k;if(!mb){mb=e('div','',q);mb.id='vcmenu'}mb.textContent='';if(!o)return;const b=V.box(mb);b.after(...[...list.keys()].filter(i=>i!==myId()).map(i=>{const d=e('div',nameOf(i));d.style.margin='6px 0';V.tag(d,i);return d}))}
function say(t){hint=t;clearTimeout(hintT);hintT=setTimeout(()=>{hint='';draw()},4000);draw()}
// ---------- the talk key ----------
const code=x=>x.code==='ShiftRight'?'ShiftLeft':x.code,mine=c=>A.keyBound?A.keyBound('vc',c):c==='Backquote',typing=x=>/^(INPUT|TEXTAREA|SELECT)$/.test((x.target||{}).tagName||'')&&(x.target||{}).type!=='range';
function down(c,x){if(!net()||!mine(c)||A.capturing&&A.capturing())return;if(x.repeat){x.preventDefault();return}x.preventDefault();if(mic)key(true);else if(noLine())say('No voice chat for you: no direct line to the host');else say('Your microphone is off. Turn it on '+(A.NET.phase==='lobby'?'in the lobby':touch()?'in the menu':'with U'))}
addEventListener('keydown',x=>{if(x.ctrlKey||x.metaKey||typing(x))return;down(code(x),x)},true);
addEventListener('keyup',x=>{if(wantTalk&&mine(code(x)))key(false)},true);
addEventListener('mousedown',x=>{if(!(x.target&&x.target.closest&&x.target.closest('button,input')))down('Mouse'+x.button,x)},true);addEventListener('mouseup',x=>{if(wantTalk&&mine('Mouse'+x.button))key(false)},true);
addEventListener('blur',()=>key(false));document.addEventListener('visibilitychange',()=>{if(document.hidden)key(false)});addEventListener('pagehide',()=>{if(mic)mic.stop()}); // never left open by a window that lost the key
// ---------- the clock ----------
let room=null;function reset(){clearTimeout(tailT);clearTimeout(flT);tailT=0;talk=wantTalk=asking=false;flag.v=false;if(mic){mic.onended=null;mic.stop();mic=null}for(const l of lines.values()){clearTimeout(l.off);if(l.el)l.el.srcObject=null}lines=new Map();if(mixEl)mixEl.srcObject=null;mixEl=mixAn=gs=micSrc=myGate=myAn=null;on=new Set();list=new Map();mute=new Set();offers=0;told=why=hint=last='';if(C){C.close().catch(()=>{});C=out=null}heard=-9;dip();draw()}
V.tick=()=>{const n=net(),r=!n?null:host()?'host':n.pc;if(r!==room){reset();room=r}if(!n){if(mic)reset();menuBox();return}
 if(C){if(C.state!=='running'&&C.state!=='closed')C.resume().catch(()=>{});const g=vol();if(out.v!==g){out.v=g;out.g.gain.setTargetAtTime(g,C.currentTime,.03)}}
 if(host()){for(const id of[...lines.keys()])if(!n.peers.some(p=>p.id===id&&direct(p)))shutLine(id);for(const p of n.peers)if(!direct(p))p.vcOn=false;if(wanted())for(const p of n.peers)if(direct(p)&&!lines.has(p.id)&&p.pc.signalingState==='stable')open(p);roster()}
 else if(noLine()&&mic)V.micOff();menuBox();draw()};
setInterval(V.tick,250);setInterval(()=>{if(C||dipped)dip()},50);
V.state=()=>({mic:!!mic,live:!!(mic&&mic.enabled),talk,on:[...on],list:[...list],mute:[...mute],lines:[...lines].map(([i,l])=>[i,!!l.up]),ctx:C&&C.state,heard:sec()-heard<V.HOLD,lv:host()?[...lines].map(([i,l])=>[i,+rms(l.an).toFixed(4)]):+rms(mixAn).toFixed(4)});V._=()=>({C,out,lines,mixAn,mic});
})(window.AH=window.AH||{});
