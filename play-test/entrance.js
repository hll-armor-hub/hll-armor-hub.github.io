// How you enter a battle (Kevin, 12-29 16:44Z): the first time in a match it is long and intense ("Get ready!", "30 seconds!"), after every death it is short.
// This file is the director: black bars, place and date, spoken lines, skip, shell splashes, the men beside you. What carries you lives elsewhere:
// boats in dday.js (Omaha) and iwo.js (Iwo Jima), parachutes in chute.js. Loaded after dday.js.
// A map, or any game mode, switches an entrance on with one entry in MAPS or with A.ENT.use(map, team, kind). Everything runs on the ride's own time left, nothing is saved.
(function(A){'use strict';
if(!window.THREE)return;
const R=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,pickOf=L=>L[Math.random()*L.length|0];
const E=A.ENT={on:true,
 MAPS:{omaha:{US:'boat'},iwojima:{US:'amtrac'}}, // team key 'US' = the Allied side, 'GER' = the other one. No entry: the short opening
 boat:{far:368,speed:10,men:12,wing:17}, // metres out, m/s, men on your boat, metres to the boats beside you
 again:22, // metres out when you come back after a death: about 3 seconds
 skipTo:7, // metres left after a skip
 ramp:{hit:3}, // men in front of you who fall when the ramp drops
 use(map,team,kind){(this.MAPS[map]=this.MAPS[map]||{})[team]=kind},
 kind(team){return this.on&&A.M&&!A.range&&(this.MAPS[A.mapKey]||{})[team]||''}};
const back=()=>!!A.resumeWx||A.resumeLay!=null; // a saved match is being put back
const net=()=>!!(A.NET&&A.NET.mode),guest=()=>net()&&A.NET.mode==='guest',TG=()=>net()&&A.TOG||null,$=i=>document.getElementById(i);
let D=null; // the running entrance: {kind,eta(),skip(),beats:[[seconds left,fn]...],i,t}
E.live=()=>D;
// ---------- on screen ----------
let UI=null;
function ui(){if(UI)return UI;const s=document.createElement('style');s.textContent=`#entr{position:fixed;inset:0;z-index:4;pointer-events:none;font-family:VT323,"Courier New",monospace;color:#f2ecd6;opacity:0;transition:opacity .35s}#entr.on{opacity:1}
#entr i{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s cubic-bezier(.3,.7,.2,1)}#entr i.t{top:0}#entr i.b{bottom:0}#entr.bars i{height:10.5vh}
#entr .ti{position:absolute;left:5vw;top:15vh;opacity:0;transition:opacity 1s;text-shadow:0 2px 6px #000,0 0 2px #000}#entr .ti.on{opacity:1}#entr .ti b{display:block;font:700 clamp(28px,5.2vw,62px)/1 "Stardos Stencil","Saira Stencil One",VT323,monospace;letter-spacing:.05em}#entr .ti span{font-size:clamp(17px,2vw,26px)}
#entr .su{position:absolute;left:50%;bottom:calc(10.5vh + 18px);transform:translateX(-50%);max-width:min(760px,86vw);text-align:center;font-size:clamp(20px,2.5vw,32px);line-height:1.1;text-wrap:balance}
#entr .su div{display:inline-block;background:rgba(12,12,8,.66);padding:5px 14px 7px;text-shadow:0 1px 2px #000}#entr .su em{font-style:normal;color:#d8c67c;margin-right:.4em}#entr .su small{display:block;font-size:.72em;color:#cfc8ac}#entr .su .yell{font-size:1.28em;color:#fff}
#entr .big{position:absolute;left:0;right:0;top:27vh;text-align:center;font:700 clamp(40px,8.5vw,104px)/1 "Stardos Stencil",VT323,monospace;letter-spacing:.06em;opacity:0;text-shadow:0 3px 14px #000,0 0 3px #000}#entr .big.on{animation:entrbig 1.9s ease-out}@keyframes entrbig{0%{opacity:0;transform:scale(1.5)}10%{opacity:1;transform:scale(1)}70%{opacity:1}100%{opacity:0}}
#entr button{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:calc((10.5vh - 38px)/2);height:38px;padding:0 14px;pointer-events:auto;background:rgba(30,30,22,.8);color:#efe7c6;border:1px solid #6d6748;font:inherit;font-size:19px;cursor:pointer;display:none}#entr.bars button{display:block}
#entr .wet{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 22% 30%,rgba(225,236,238,.75) 0,transparent 9%),radial-gradient(circle at 71% 22%,rgba(225,236,238,.6) 0,transparent 12%),radial-gradient(circle at 52% 66%,rgba(225,236,238,.5) 0,transparent 16%),radial-gradient(circle at 86% 70%,rgba(225,236,238,.6) 0,transparent 8%),radial-gradient(circle at 12% 76%,rgba(225,236,238,.55) 0,transparent 11%),rgba(206,220,224,.35)}
body.entr #nettoast{left:12px!important;top:5.25vh!important;transform:translateY(-50%) scale(.72)!important;transform-origin:left center;text-align:left!important}#entr .red{position:absolute;inset:0;opacity:0;background-size:cover}
#entr .run{position:absolute;left:0;right:0;top:-70vh;height:70vh;opacity:0;background:repeating-linear-gradient(91deg,rgba(226,238,240,.0) 0 2vw,rgba(226,238,240,.34) 3.2vw,rgba(190,210,216,.12) 4.1vw,rgba(226,238,240,0) 6.7vw),linear-gradient(rgba(206,222,226,0),rgba(206,222,226,.42));-webkit-mask-image:linear-gradient(transparent,#000 35%,#000 72%,transparent);mask-image:linear-gradient(transparent,#000 35%,#000 72%,transparent)}#entr .run.on{animation:entrrun 1.5s cubic-bezier(.35,.05,.6,1)}@keyframes entrrun{0%{top:-70vh;opacity:1}55%{top:20vh;opacity:.95}100%{top:100vh;opacity:.2}}
#entr:not(.bars) .su{bottom:25vh}#entr:not(.bars) .su div{font-size:.86em}
body.entr #hud,body.entr #hudwrap{opacity:0!important;pointer-events:none}`;document.head.appendChild(s);
 const e=document.createElement('div');e.id='entr';e.innerHTML='<div class="red"></div><div class="wet"></div><div class="run"></div><i class="t"></i><i class="b"></i><div class="ti"><b></b><span></span></div><div class="big"></div><div class="su"></div><button type="button"></button>';document.body.appendChild(e);
 const q=c=>e.querySelector(c);UI={e,ti:q('.ti'),big:q('.big'),su:q('.su'),wet:q('.wet'),red:q('.red'),run:q('.run'),rk:0,btn:q('button'),wk:0};UI.btn.addEventListener('click',ev=>{ev.stopPropagation();E.skip()});return UI}
E.title=(a,b,sec)=>{const u=ui();u.ti.querySelector('b').textContent=a;u.ti.querySelector('span').textContent=b;u.ti.classList.add('on');u.tiT=sec||6};
E.shout=t=>{const u=ui();u.big.textContent=t;u.big.classList.remove('on');void u.big.offsetWidth;u.big.classList.add('on')};
E.wet=k=>{const u=ui();u.wk=Math.max(u.wk,k)};
// ragged splashes with drops around them and a few runs, painted once
const splat=()=>{const c=document.createElement('canvas');c.width=960;c.height=540;const g=c.getContext('2d'),dot=(x,y,q)=>{g.beginPath();g.ellipse(x,y,q*R(.7,1.2),q*R(.7,1.2),R(0,3),0,7);g.fill()};
 for(let i=0;i<13;i++){const a=R(0,6.283),d=R(.55,1.05),x=480+Math.cos(a)*470*d,y=270+Math.sin(a)*260*d,q=i<5?R(20,40):R(5,14);g.fillStyle=`rgba(${R(70,112)|0},${R(2,9)|0},4,${R(.7,.92).toFixed(2)})`;for(let k=0;k<16;k++){const e=R(0,6.283),m=q*Math.random()*.8;dot(x+Math.cos(e)*m,y+Math.sin(e)*m,q*R(.25,.55))}for(let k=0;k<18;k++){const e=R(0,6.283),m=q*R(1,3.4);dot(x+Math.cos(e)*m,y+Math.sin(e)*m,R(.8,q*.13+1))}if(i<8){const w=R(1.5,4),h=q*R(1.5,4);g.fillRect(x-w/2,y,w,h);dot(x,y+h,w*.9)}}return c.toDataURL()};
E.red=k=>{if(!A.sel||A.sel.blood===false)return;const u=ui();if(!u.rk)u.red.style.backgroundImage=`url(${splat()})`;u.rk=Math.max(u.rk,k);u.e.classList.add('on')}; // follows the Blood switch
const pour=()=>{const c=ui().run.classList;c.remove('on');void UI.run.offsetWidth;c.add('on')};
// one spoken line. who: '' or a name; en: the English under a line in another language; yell: bigger
function sub(who,text,sec,en,yell){const u=ui(),d=document.createElement('div');if(yell)d.className='yell';if(who){const m=document.createElement('em');m.textContent=who+':';d.appendChild(m)}d.appendChild(document.createTextNode(text));if(en){const s=document.createElement('small');s.textContent=en;d.appendChild(s)}u.su.replaceChildren(d);u.e.classList.add('on');u.suT=sec||2.6}
// a call without words on screen, from where that man stands
E.call=(key,man,vol)=>play('entr',key,(A.voiceVol?A.voiceVol('inf'):1)*(vol||1),man);
// lines nobody has recorded yet look for their recording first: pack 'entr', key = the text. Until then the words show without a voice
const voiceOn=()=>A.sel&&A.sel.voice!==false&&A.vo&&window.SFX;
let stopV=null;const play=(pack,key,vol,man)=>{if(!voiceOn()||!(vol>0))return false;const c=A.vo.clips(pack,[key]);if(!c)return false;if(stopV)stopV();if(man&&SFX.from)SFX.from(man);const st=A.vo.play(c,vol,()=>{if(stopV===st)stopV=null;SFX.duck('inf',null)});if(SFX.from)SFX.from();if(st){stopV=st;SFX.duck('inf',.55)}return !!st};
E.say=(who,text,o)=>{o=o||{};if(!A.clean.ok(text))text=o.clean;if(!text)return;sub(who,text,o.sec,o.en,o.yell);play('entr',text,A.voiceVol?A.voiceVol('inf'):1)};
const PACK=()=>{const p=A.manVoices&&A.manVoices.pack('US');return 'inf_'+(p||'us')};
// a line one of these men really recorded (one man, one voice). L: the choices, best first; those with a curse drop out when cursing is off
E.manSay=(men,L,sec)=>{for(const t of A.clean.list(L)){if(A.fresh.used(t))continue;const s=(men||[]).find(q=>q.alive&&(!A.manHas||A.manHas(q,t)));if(!s)continue;A.fresh.mark(t);let n='';try{n=A.names?A.names.of(s):''}catch(e){}sub(n,t,sec);if(!play(PACK(),t,A.voiceVol?A.voiceVol('inf'):1,s))s.sayTxt=t;return s}return null};
// ---------- sound made here: the engine under your feet, a whistle, ears that ring ----------
let EN=null;
E.engine=(kind,v,rate)=>{E.hull(kind==='boat'?.75:0);const x=window.SFX&&SFX.ctx;if(!v||!x||x.state!=='running'||!SFX.ambOut){if(EN){const q=EN;EN=null;try{q.g.gain.setTargetAtTime(0,q.x.currentTime,.4);for(const s of q.s)s.stop(q.x.currentTime+2)}catch(e){}}return}
 if(EN&&EN.kind!==kind)E.engine(null,0);
 if(kind==='plane'){const b=!EN&&SFX.sample('c47');if(b){const s=x.createBufferSource(),g=x.createGain();s.buffer=b;s.loop=true;s.loopStart=.3;s.loopEnd=.3+10;g.gain.value=0;s.connect(g);g.connect(SFX.ambOut);s.start(0,.3+Math.random()*9);EN={x,g,s:[s],kind}}if(!EN)return;EN.g.gain.setTargetAtTime(v*.85,x.currentTime,.3);EN.s[0].playbackRate.setTargetAtTime(rate||1,x.currentTime,.25);return}
 if(!EN)try{const n=x.sampleRate*3|0,b=x.createBuffer(1,n,x.sampleRate),d=b.getChannelData(0),f=kind==='plane'?38:23;let lp=0,l2=0;for(let i=0;i<n;i++){const t=i/x.sampleRate,w=Math.random()*2-1,beat=kind==='plane'?.6+.25*Math.sin(6.283*f*t)+.15*Math.sin(6.283*(f+1)*t):Math.pow(.5+.5*Math.sin(6.283*f*t),3);lp+=.09*(w-lp);l2+=.012*(w-l2);d[i]=(lp*1.5*beat+l2*2.4+.22*Math.sin(6.283*f*2*t)*beat+.12*Math.sin(6.283*f*3*t))*.8}
  for(let i=0;i<2400;i++){const k=i/2400;d[i]=d[i]*k+d[n-2400+i]*(1-k)}const s=x.createBufferSource(),g=x.createGain();s.buffer=b;s.loop=true;s.loopEnd=(n-2400)/x.sampleRate;g.gain.value=0;s.connect(g);g.connect(SFX.ambOut);s.start();EN={x,g,s:[s],kind}}catch(e){EN=null;return}
 EN.g.gain.setTargetAtTime(v,x.currentTime,.3)};
const tone=(f0,f1,sec,v,type)=>{const x=window.SFX&&SFX.ctx,o=x&&(SFX.footOut||SFX.ownOut||SFX.ambOut);if(!o||x.state!=='running')return;try{const s=x.createOscillator(),g=x.createGain(),t=x.currentTime;s.type=type||'sine';s.frequency.setValueAtTime(f0,t);s.frequency.linearRampToValueAtTime(f1,t+sec);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.setValueAtTime(v,t+sec*.6);g.gain.exponentialRampToValueAtTime(.0001,t+sec);s.connect(g);g.connect(o);s.start(t);s.stop(t+sec+.05)}catch(e){}};
// recorded sounds of the boat (snd/sea.js). pan: -1 left, 1 right
const snd=(k,v,pan,rate)=>{const x=window.SFX&&SFX.ctx,b=x&&x.state==='running'&&SFX.sample(k),o=b&&(SFX.footOut||SFX.ambOut);if(!o)return false;try{const s=x.createBufferSource(),g=x.createGain();s.buffer=b;s.playbackRate.value=rate||1;g.gain.value=v*(b.gn||1);s.connect(g);if(pan&&x.createStereoPanner){const p=x.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(o)}else g.connect(o);s.start();return{s,g,x,b}}catch(e){return false}};E.snd=snd;
// waves along the hull all the way in: pieces that fade into each other
let HU=null;E.hull=v=>{const x=window.SFX&&SFX.ctx;if(!v||!x){if(HU){const h=HU;HU=null;try{h.g.gain.cancelScheduledValues(h.x.currentTime);h.g.gain.setTargetAtTime(0,h.x.currentTime,.3);h.s.stop(h.x.currentTime+1.5)}catch(e){}}return}
 const t=x.currentTime;if(HU&&t<HU.end)return;const h=snd('hull',0);if(!h)return;const d=h.b.duration;h.g.gain.setValueAtTime(0,t);h.g.gain.linearRampToValueAtTime(v,t+.8);h.g.gain.setValueAtTime(v,t+d-1);h.g.gain.linearRampToValueAtTime(0,t+d);h.end=t+d-1;HU=h};
// a wave slaps the side; a big one comes over the edge, onto the men and into your face
E.slap=(r,big)=>{const s=Math.random()<.5?-1:1,c=r.c;snd('slap',big?1.1:R(.45,.8),s*.6,R(.85,1.12));for(let i=0;i<(big?34:12);i++)A.fx('splash',c.x+s*(c.W/2+R(-.1,.3)),c.y+R(1.2,2.1),c.z+R(-4,4),-s*R(big?1:-1,big?4.5:1.2),R(2,big?5.5:4),R(-1.5,.5),R(.6,1),R(.14,.34),.4,9);if(!big)return;snd('wash',1,s*.3,R(.9,1.1));E.wet(1);pour();A.shake=Math.max(A.shake||0,.45);E.duck(r.crew,.9)};
// the officer's whistle: the moment a ramp drops (Kevin, 12-31). p: another boat, heard from where it lies
let whT=-9;E.whistle=p=>{if(p){const t=A.time;if(t-whT<1.2&&t>=whT)return;whT=t;if(window.SFX)SFX.clip('boat_whistle',p,.9,170);return}whT=A.time;if(snd('boat_whistle',.55))return;for(const f of[2350,2480])tone(f,f+60,.9,.05,'triangle')};
E.ring=()=>{if(window.SFX&&SFX.ringing)SFX.ringing(.8)};
// wind under the canopy: a real one, 0 = down
let WI=null;E.wind=v=>{const x=window.SFX&&SFX.ctx;if(!v){if(WI){const w=WI;WI=null;try{w.g.gain.setTargetAtTime(0,w.x.currentTime,.25);w.s.stop(w.x.currentTime+1.5)}catch(e){}}return}if(!x||x.state!=='running')return;
 if(WI&&WI.x!==x)WI=null;if(!WI){const b=SFX.sample('c47_wind');if(!b)return;const s=x.createBufferSource(),g=x.createGain();s.buffer=b;s.loop=true;s.loopStart=.3;s.loopEnd=9.3;g.gain.value=0;s.connect(g);g.connect(SFX.ambOut);s.start(0,.3+Math.random()*8);WI={x,s,g}}WI.g.gain.setTargetAtTime(v,x.currentTime,.35)};
// one more man who shouts, from where he is; nobody is cut off and there are no words on screen. A line only from a man who recorded it
let yellT=-9;E.yell=(men,L,vol)=>{if(!voiceOn()||A.time-yellT<.9&&A.time>=yellT)return null;const M=(men||[]).filter(s=>s.alive);if(!M.length)return null;const o=Math.random()*M.length|0;for(const t of A.clean.list(L))for(let i=0;i<M.length;i++){const s=M[(o+i)%M.length];if(A.manHas&&!A.manHas(s,t))continue;const c=A.vo.clips(PACK(),[t]);if(!c)break;if(SFX.from)SFX.from(s);const st=A.vo.play(c,(A.voiceVol?A.voiceVol('inf'):1)*vol,()=>YL.delete(st));if(SFX.from)SFX.from();if(st)YL.add(st);yellT=A.time;return t}return null};const YL=new Set();E.yellStop=()=>{for(const f of[...YL])f();YL.clear()};
// ---------- running ----------
const paused=()=>['pause','settings','custom','howto'].some(i=>{const e=$(i);return e&&!e.classList.contains('hide')});
E.start=function(o){if(A.HEADLESS)return null;E.stop();D=Object.assign({i:0,t:0,beats:[]},o);D.beats.sort((a,b)=>b[0]-a[0]);D.pl=A.player;{const e=D.eta(),L=D.beats;D.beats=L.filter(b=>b[0]>=90||b[0]<=e+1)}if(!D.free){const u=ui();u.e.classList.add('on','bars');u.btn.textContent=document.body.classList.contains('touch')?'SKIP':'SPACE  SKIP';document.body.classList.add('entr')}return D};
// quiet: the picture goes back to normal but the last line stays until it is read
E.stop=function(quiet){if(!(quiet&&D&&D.kind==='chute'))E.engine(null,0);if(!quiet){E.wind(0);E.yellStop()}if(!D&&!UI)return;D=null;document.body.classList.remove('entr');if(UI){UI.e.classList.remove('bars');UI.ti.classList.remove('on');if(!quiet){UI.e.classList.remove('on');UI.su.replaceChildren();UI.suT=0;UI.wk=UI.rk=0;UI.wet.style.opacity=UI.red.style.opacity=0;UI.run.classList.remove('on');if(stopV)stopV()}}};
E.skip=function(){if(!D||D.free||D.gone)return;if(D.skip)D.skip();if(!D)return;const e=D.eta();while(D.i<D.beats.length&&D.beats[D.i][0]>e)D.i++;D.gone=true;if(UI){UI.su.replaceChildren();UI.ti.classList.remove('on')}if(stopV)stopV()};
addEventListener('keydown',e=>{if(e.code!=='Space'||!D||D.free||D.gone||!A.isRunning||!A.isRunning()||paused())return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)E.skip()},true);
E.step=function(dt){if(A.HEADLESS)return;hookFoot();const u=UI;
 if(u){if(u.tiT>0&&(u.tiT-=dt)<=0)u.ti.classList.remove('on');if(u.suT>0&&(u.suT-=dt)<=0){u.su.replaceChildren();if((!D||D.free)&&!(u.rk>0))u.e.classList.remove('on')}if(u.rk>0){u.rk=Math.max(0,u.rk-dt*.16);u.red.style.opacity=Math.min(1,u.rk).toFixed(2);if(!u.rk&&!D&&!(u.suT>0))u.e.classList.remove('on')}if(u.wk>0){u.wk=Math.max(0,u.wk-dt*.8);u.wet.style.opacity=Math.min(1,u.wk).toFixed(2)}}
 if(!D)return;if(A.ended||A.player!==D.pl||!A.player.alive&&!D.dead||D.done&&D.done()){const f=D.end;E.stop(true);if(f)f();return}
 D.t+=dt;const e=D.eta();while(D&&D.i<D.beats.length&&e<=D.beats[D.i][0])D.beats[D.i++][1]();if(D&&D.tick)D.tick(dt,e)};
// ---------- the player while something carries him: no shooting, the view leans with the deck ----------
function hookFoot(){const S=A.Soldier&&A.Soldier.prototype;if(!S||S.entH)return;S.entH=1;
 const held=p=>!!(p.ride&&!A.range);
 {const f=S.tick;S.tick=function(dt){if(held(this)&&this.inp){this.inp.fire=this.inp.ads=false;this.inp.f=this.inp.s=0;this.sqR=0}return f.call(this,dt)}}
 {const f=S.trigger;S.trigger=function(){if(held(this))return;return f.apply(this,arguments)}}
 {const f=S.cam;S.cam=function(c){f.call(this,c);const r=this.ride,g=r&&r.c&&r.c.g;if(g){c.rotateZ(-g.rotation.z*.8);c.rotateX(-g.rotation.x*.8)}}}}
// ---------- men who ride with you: real soldiers, so they get out and fight ----------
{const f=A.killInf;A.killInf=function(s){if(s&&(s.prop||s.dd&&s.dd.boat))return;return f.apply(this,arguments)}} // nobody dies before the ramp is down
// on a friend's page the men on board are pictures; the real ones come from the host
const sp0=A.spawnInf;E.spawn=()=>{if(!guest())return A.spawnInf('US',0);const s=sp0('US',0);s.prop=1;s.snp=null;return s}; // net.js keeps A.spawnInf shut there
function crew(r,n){const L=[];for(let i=0;i<n;i++){const s=E.spawn(),row=i/3|0,q=i%3-1;s.sq=null;s.grp=null;s.hold=0;s.dd={boat:r,ox:q*.84+(row%2?.07:-.07),oz:3.85-row*.98,k:R(0,6),i};s.gh=1;s.engT=0;s.yaw=0;L.push(s)}r.crew=L;for(const s of L)if(r.dir<0){s.dd.ox*=-1;s.dd.oz*=-1}if(r.c.men)r.c.men.visible=false;for(const s of L)E.man(s,0);return L}
E.man=function(s,dt){const d=s.dd,r=d.boat,c=r.c,g=c.g.rotation,face=r.dir<0?Math.PI:0;if(d.run!==undefined)return run(s,d,r,dt);if(r.st>=3||!A.inf.includes(s)){s.dd=null;s.lift=0;s.gh=0;return false}
 const x=c.x+d.ox,z=c.z+d.oz;if(s.mv){s.mv.x+=x-s.x;s.mv.z+=z-s.z}s.x=x;s.z=z;s.y=c.y+.3-Math.abs(d.oz)*Math.sin(g.x)-d.ox*Math.sin(-g.z);s.lift=s.y-A.H(x,z);
 const low=(d.low||0)>0;if(low)d.low-=dt;s.stance=low?1:0;s.engT=low?.5:0;s.cov=null;s.ft=null;s.burst=0;s.yaw=face+.16*Math.sin(A.time*.5+d.k)*(low?.3:1);
 if(s.mesh){s.mesh.position.set(s.x,s.y,s.z);s.mesh.rotation.set(0,s.yaw,0);s.mesh.scale.setScalar(1.1)}return true};
// off a boat that is not one of dday.js: down the ramp and a few steps on, then the soldier is on his own
E.off=s=>{const d=s.dd;d.run=(d.i/3|0)*.3+R(0,.15);d.v=R(3.3,4.2)};
function run(s,d,r,dt){d.run-=dt;s.gh=0;const f=r.dir||1;if(d.run<0)s.z+=f*d.v*dt;const o=(s.z-r.c.z)*f-r.c.L/2+.7,g=A.H(s.x,s.z);if(o>6){s.dd=null;s.lift=0;s.gh=0;s.goal=[s.x+R(-12,12),s.z+f*30];s.wp=null;s.trail=[];s.y=g;return false}const y=r.c.y+.3;s.y=o<0?y:Math.max(g,y+(g-y)*cl(o/2.6,0,1));s.lift=s.y-g;s.engT=0;s.stance=0;s.yaw=f<0?Math.PI:0;if(s.mesh){s.mesh.position.set(s.x,s.y,s.z);s.mesh.rotation.set(0,s.yaw,0)}return true}
// your own four men wait on the sand in front of the ramp, instead of pushing back into the boat to stand behind you
let WT=null;
function ashore(r,p){if(p.dummy||guest())return;const f=r.dir||1,z=r.c.z+f*(r.c.L||10.9)/2;if(p.sqHold)return;p.sqHold={x:r.x,z:z+f*15,yaw:f<0?Math.PI:0};WT={p,h:p.sqHold,z,f,t:15}}
function wait(dt){if(!WT)return;const w=WT;if((w.t-=dt)<=0||!w.p.alive||w.p!==A.player||w.p.sqHold!==w.h||(w.p.pos.z-w.z)*w.f>2){if(w.p.sqHold===w.h)w.p.sqHold=null;WT=null}}
E.duck=(L,sec)=>{for(const s of L||[])if(s.dd&&s.dd.boat)s.dd.low=Math.max(s.dd.low||0,sec*R(.75,1.25))};
// the ramp is down: they run off row by row. Called by dday.js instead of its own unload
E.out=function(r,z){const g={t:-99,at:null},M=r.crew.filter(s=>s.alive&&A.inf.includes(s));r.crew=null;ashore(r,r.p);for(const s of M){const d=s.dd,row=d.i/3|0,q=d.i%3-1;s.grp=g;s.gi=d.i;s.gh=0;s.stance=0;s.engT=0;s.dd={x:r.x,z,bow:z+10.9/2-.7,y:-.68,w:row*.32+R(0,.16),v:R(3.4,4.3),dx:q*R(.35,.9)}}return M};
// ---------- Omaha: 38 seconds in a landing craft ----------
// dday.js asks how far out the first boats start: 0 = its own short start
E.ddFar=()=>guest()||back()||E.kind('US')!=='boat'||A.playerTeam!=='US'&&(!A.player||A.player.team!=='US')&&!(TG()&&TG().us())?0:E.boat.far;
const wings=[];
E.ddFirst=function(r){const X=A.ddKit,p=r.p,foot=r.foot,B=E.boat,men=foot?crew(r,B.men):[];r.ent=true;wings.length=0;
 // the boats beside you: the left one never gets there
 for(const s of[-1,1]){const c=X.makeCraft(false,9),x=r.x+s*(B.wing+(foot?0:3));wings.push({c,x,side:s,off:s<0?-7:9,hit:0,st:0,back:0})}
 const eta=()=>(r.s>8?(r.s-8)/B.speed:0)+2*Math.min(r.s,8)/B.speed;
 const cox=(t,o)=>E.say('Coxswain',t,o),lt=(t,o)=>E.say(foot?'Lieutenant':'Commander',t,o),B0=[
  [99,()=>{E.title('OMAHA BEACH','6 June 1944 · first wave · Dog Green',6.5)}],
  [34.5,()=>foot?E.manSay(men,["I joined for the free trip to France. Nobody mentioned the walking.","My mom still thinks I'm a cook."],3.4):crewLine("C|Don't think about the beach. Drive.")],
  [30.3,()=>{E.shout('30 SECONDS');cox('Thirty seconds!',{yell:1,sec:2})}],
  [27.8,()=>lt(foot?'Get ready! Clear the ramp fast and spread out!':'Get ready! Gun up, driver, straight off the ramp!',{sec:3})],
  [23.5,()=>near(r,13,1)],
  [22.6,()=>{E.duck(men,3.5);E.manSay(men,['Down! Down! Get down!','Hit the dirt! The dirt hit back!'],2)}],
  [19.6,()=>{wings[0].hit=.01}],
  [18.4,()=>E.manSay(men,['Holy shit, that almost took my head off!','Oh shit, oh shit, oh shit!','That one went right past my ear!'],2.4)],
  [15.4,()=>{D.mg=1;E.duck(men,4);E.manSay(men,["That's a machine gun! That's a goddamn machine gun!",'Machine gun! Stay low and crawl!'],2.6)}],
  [11.6,()=>E.manSay(men,['God, if you\'re listening, now would be fucking great!','Keep your head down, Ohio!'],2.6)],
  [10.0,()=>{E.shout('10 SECONDS');cox('Ten seconds! Stand by the ramp!',{yell:1,sec:2.2})}],
  [7.6,()=>{if(foot)torn(r,men)}],
  [6.4,()=>{near(r,9,-1);E.duck(men,2.2)}],
  [4.4,()=>lt(foot?"Keep moving! Don't stop on the sand!":'Hold on! Here we go!',{sec:2.2})],
  [1.9,()=>{cox("Ramp goin' down! Get your asses on that beach!",{clean:"Ramp goin' down! Get on that beach!",yell:1,sec:2.6})}]];
 const e0=eta();if(e0<19)wings[0].gone=true;
 E.start({kind:'boat',eta,beats:B0,r,mg:e0<15?1:0,nt:1,skip(){if(TG()&&TG().skip(r))return;r.s=Math.min(r.s,E.skipTo);wings.forEach(w=>{if(!w.hit&&w.side<0)w.gone=true})},
  done:()=>r.st>=2||r.out,end(){if(r.st<2)return;off(r,men)},
  tick(dt,e){E.engine('boat',.5*cl(e/3,.25,1));waves(D,r,dt,e);if((D.nt-=dt)<=0){D.nt=R(1.3,2.9)*(e<16?.7:1);near(r,R(11,34),Math.random()<.5?-1:1,Math.random()<.65?R(14,60):0)}
   if((D.tr=(D.tr||0)-dt)<=0){D.tr=e<16?R(.06,.3):R(.3,1.1);tracer(r)}
   if(e<16&&D.mg){D.mt=(D.mt||0)-dt;if(D.mt<=0){D.mt=R(.05,.13);if((D.mb=(D.mb||0)-1)<=0){D.mb=R(6,14)|0;D.mt=R(.35,1);const g={x:r.x+R(-90,90),y:14,z:-265};if(window.SFX)SFX.infMg(g,{team:'GER'},1)}rounds(r)}}
   E.wet(e>1&&Math.random()<dt*.25?.35:0)}});
 return r};
const waves=(D,r,dt,e)=>{if((D.wv=(D.wv??1)-dt)<=0){D.wn=(D.wn||0)+1;D.wv=R(1,2.1);E.slap(r,D.wn%5===2&&e>1.5)}};
const crewLine=k=>{const t=k.slice(2);sub('Commander',t,2.8);if(!voiceOn())return;const c=A.vo.clips('us',[k]);if(c)A.vo.play(c,A.voiceVol?A.voiceVol('crew'):1)};
// a shell in the water beside the boat
function near(r,d,s,ahead){const X=A.ddKit,x=r.x+s*d,z=r.c.z+(ahead||R(-9,12));if(ahead)d=hyp(d,ahead);X.plume(x,z,R(12,20)*(d<14?1.2:1));if(window.SFX)SFX.heBurst({x,y:1,z},d<16?.8:.4);A.shake=Math.max(A.shake||0,cl(1.5-d/22,.15,1.2));if(d<16){E.wet(1-d/22);for(let i=0;i<16;i++)A.fx('splash',r.x+R(-1.6,1.6),3+R(0,2),r.c.z+R(-3,4),-s*R(0,3),R(0,2),R(-1,1),.8,R(.12,.3),.4,9)}if(d<14&&D&&D.r)E.duck(D.r.crew,1.4)}
// tracers from the guns on the bluff, over your head and into the water around you
let TR=null;const shots=[],m4=new THREE.Matrix4(),qt=new THREE.Quaternion(),va=new THREE.Vector3(),vb=new THREE.Vector3(),v1=new THREE.Vector3(1,1,1),fwd=new THREE.Vector3(0,0,1);
function tracer(r){const gx=r.x+pickOf([-150,-78,-10,72,150])+R(-3,3),gz=-266,gy=A.H(gx,gz)+1.2,low=Math.random()<.4,tx=r.x+R(-11,11),tz=r.c.z+R(-6,16),ty=low?-.8:r.c.y+R(2.9,8);for(let i=0;i<4;i++)shots.push({a:[gx,gy,gz],b:[tx+R(-1,1),ty+R(-.4,.4),tz+R(-3,3)],t:-i*.09,low})}
E.shot=(a,b,t)=>shots.push({a,b,t,low:false});
function fly(dt){if(!TR||TR.parent!==A.scene){if(!shots.length)return;TR=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.05,3.2),new THREE.MeshBasicMaterial({color:0xffc46a,fog:false}),60);TR.frustumCulled=false;A.scene.add(TR)}
 let n=0;for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.t+=dt;if(s.t<0)continue;va.set(...s.a);vb.set(...s.b);const L=va.distanceTo(vb),k=s.t*330/L;if(k>(s.low?1:1.25)){shots.splice(i,1);if(s.low)A.fx('splash',vb.x,-.8,vb.z,0,R(2,4.5),0,.5,.2,.4,8);continue}if(n>=60)continue;vb.sub(va);va.addScaledVector(vb,k);vb.normalize();qt.setFromUnitVectors(fwd,vb);TR.setMatrixAt(n++,m4.compose(va,qt,v1))}TR.count=n;TR.instanceMatrix.needsUpdate=true}
// bullets: on the ramp, over your head, in the water
function rounds(r){const k=Math.random(),f=r.c.z+r.c.L/2-.6;if(k<.55){const x=r.x+R(-1.4,1.4),y=r.c.y+R(1.6,2.7);for(let i=0;i<3;i++)A.fx('spark',x,y,f+.1,R(-2,2),R(.5,3),R(-3,1),.3,.08,0,7);if(window.SFX&&Math.random()<.6)SFX.ping({x,y,z:f})}
 else if(k<.85)A.fx('splash',r.x+R(-7,7),-.8,f+R(-9,9),0,R(2,4.5),0,.5,.2,.4,8);else if(window.SFX)SFX.whiz({x:r.x+R(-2,2),y:r.c.y+2.6,z:r.c.z-1.9+R(-1,1)},R(.6,3))}
// a burst comes over the ramp and the man in front of you comes apart. Follows the gore and blood switches; without gore the burst only passes
function torn(r,men){for(let i=0;i<7;i++)late.push([i*.05,()=>rounds(r)]);if(window.SFX)SFX.infMg({x:r.x+20,y:14,z:-265},{team:'GER'},1);const s=men[1];if(!s||!s.mesh||!s.alive||!s.dd||!A.wound||A.sel&&A.sel.gore===false)return;
 const p={x:s.x,y:s.y+1.2,z:s.z};if(guest())s.gore=1;else{s.dd=null;s.gh=0;s.fin=true;A.killInf(s,null,'MG')}A.wound(s,'HE',p,new THREE.Vector3(0,.25,-1),0);if(s.mesh)s.mesh.visible=false;if(window.SFX&&SFX.splat)SFX.splat(p);E.red(1);A.shake=Math.max(A.shake||0,.7);E.duck(men,2.4)}
// cut in half: the legs go one way, the rest of him the other
const half=s=>{if(!A.goreLimbs||s.cut||A.sel&&A.sel.gore===false)return;s.cut=1;A.goreLimbs(s,['legL','legR'],{x:R(-.4,.4),y:.3,z:-1},4)};
// off the ramp: the first men run into the guns, a shell lands close and your ears ring
const late=[];const after=(t,f)=>late.push([t,f]);
function off(r,men){const p=r.p;p.bornT=A.time;E.shout('GO! GO! GO!');E.say(r.foot?'Lieutenant':'Commander','Hit the beach! Go, go, go!',{yell:1,sec:2.2});if(!r.foot)return;
 const row=guest()?[]:men.filter(s=>s.alive&&s.gi<6).sort(()=>Math.random()-.5).slice(0,E.ramp.hit);row.forEach((s,i)=>after(.45+i*.33,()=>{if(!s.alive)return;const hp={x:s.x,y:s.y+1.2,z:s.z};if(i<2)s.fin=true;A.killInf(s,null,'MG');if(A.wound)A.wound(s,'MG',new THREE.Vector3(hp.x,hp.y,hp.z),new THREE.Vector3(0,-.1,-1),0);if(window.SFX)SFX.splat(hp);if(i<2){half(s);if(i<1)E.red(.6)}}));
 // on a friend's page the same men fall on the host's word
 if(guest()){let n=0;for(let i=1;i<18;i++)after(i*.2,()=>{for(const s of A.inf)if(n<2&&!s.alive&&!s.cut&&s.team==='US'&&!s.prop&&s.deadT<.6&&hyp(s.x-r.x,s.z-r.c.z-7)<9){n++;half(s);if(n<2)E.red(.6)}})}
 for(let i=0;i<16;i++)after(.2+i*.11,()=>{if(r.st<3)rounds(r)});after(.3,()=>SFX.infMg({x:r.x+40,y:14,z:-265},{team:'GER'},1));
 after(2.1,()=>{const x=r.x-13,z=(A.ddShore?A.ddShore(r.x):r.z1)+9,y=A.H(x,z);A.burst('he',x,y+.4,z,1.5);if(window.SFX)SFX.heBurst({x,y,z},1.4);A.shake=1.1;E.ring()});
 after(3.1,()=>E.manSay(men,['Move your ass! Move your ass!','Covering fire! Cover my ass!',"They're shooting at us! Rude!"],2))}
// the two boats beside you
function wing(dt){const X=A.ddKit;if(!X||!wings.length)return;const r=D&&D.r;for(let i=wings.length-1;i>=0;i--){const w=wings[i],c=w.c;if(r&&r.s!==undefined)w.s=r.s;const z1=X.landZ(w.x,10.9,6);
  if(w.gone||w.back>300){A.scene.remove(c.g);wings.splice(i,1);continue}
  if(w.hit){if(w.hit<.02){w.hx=w.x;w.hz=c.z;for(let k=0;k<3;k++)X.flash(w.x+R(-1,1),1.5+k,c.z+R(-2,2),9-k*2,.3);X.plume(w.x+1,c.z,22);for(let k=0;k<26;k++)A.fx(k%3?'dirt':'fire',w.x,1,c.z,R(-8,8),R(5,16),R(-8,8),2,R(.3,1),0,13);if(window.SFX)SFX.heBurst({x:w.x,y:1,z:c.z},1.5);A.shake=1.2;E.wet(.5);if(c.men)c.men.visible=false;if(D&&D.r)E.duck(D.r.crew,2)}
   w.hit+=dt;X.placeCraft(c,w.x,w.hz+Math.min(5,w.hit*3),1,false,cl((w.hit-1)/14,0,1));if(Math.random()<dt*9)X.puff(w.x+R(-1,1),.6,c.z+R(-3,3),R(-.4,.4),R(2,5),R(-.4,.4),R(6,10),1.6,9,0x24211f);if(w.hit<13&&Math.random()<dt*20)A.fx('fire',w.x+R(-1,1),.4,c.z+R(-3,3),0,R(1.4,3.4),0,.6,R(.6,1.3),1);if(w.hit>20)w.gone=true;continue}
  if(w.st===0){w.s=Math.max(0,(w.s||0)-(r?0:dt*7));const s=w.s+(w.s>0?w.off*Math.min(1,w.s/40):0),q=Math.max(0,s);X.placeCraft(c,w.x,z1-q,Math.min(1,q/14),q<.1);if(Math.random()<dt*24)A.fx('splash',w.x+R(-1.6,1.6),-.5,c.z+5,R(-2.4,2.4),R(1,3.4),R(-1,1),.6,.24,.5,8);if(w.s<.05){w.st=1;w.t=0;E.whistle({x:w.x,y:1,z:c.z+4})}}
  else if(w.st===1){w.t+=dt;c.r.rotation.x=.1+cl(w.t/.7,0,1)**2*1.42;if(w.t>.7){w.st=2;w.t=0;if(c.men)c.men.visible=false;if(!A.ended&&!guest())X.unload(c,w.x,c.z,8)}}
  else if((w.t+=dt)>7){c.r.rotation.x=Math.max(.1,c.r.rotation.x-dt);w.back+=Math.min(9,(w.t-7)*1.5)*dt;X.placeCraft(c,w.x,z1-w.back,1)}}}
// ---------- the short one: every landing after the first ----------
E.ddAgain=function(r){if(E.kind('US')!=='boat')return;if(TG())TG().quickBoat(r);r.quick=true;const men=crew(r,9);after(.6,()=>E.duck(men,1.2));after(.1,()=>{E.shout('GET READY');E.say('Lieutenant','Get ready!',{sec:1.2});E.slap(r,true)});after(1.1,()=>{near(r,R(14,24),Math.random()<.5?-1:1);rounds(r);rounds(r)})};
E.ddRampAgain=function(r,men){if(!r.quick)return;if(Math.random()<.5)E.say('Lieutenant','Hit the beach! Go, go, go!',{yell:1,sec:2});else E.manSay(men,pickOf([["That's our stop! Go go go!",'Bail off! Spread out!'],['Move your ass! Move your ass!','Dismount! Find cover!'],['Bail off! Spread out!',"That's our stop! Go go go!"]]),2)};
// ---------- Iwo Jima: the ride of iwo.js, with the same calls ----------
function amtrac(){const r=A.iwoRide;if(!r)return;r.said=2;r.dir=-1;const men=r.foot?crew(r,12):[];const eta=()=>(r.s>14?(r.s-14)/9.2:0)+2*Math.min(r.s,14)/9.2,cox=(t,o)=>E.say('Coxswain',t,o);
 E.start({kind:'amtrac',eta,r:null,skip(){if(TG()&&TG().skip(r))return;r.s=Math.min(r.s,14)},done:()=>r.st>=2,end(){for(const s of men)if(s.dd&&s.dd.boat===r)E.off(s);if(r.st>=2){if(r.foot)ashore(r,r.p);A.player.bornT=A.time;E.shout('GO! GO! GO!');E.manSay(men,["That's our stop! Go go go!",'Bail off! Spread out!'],2.2)}},tick(dt,e){E.engine('boat',.5*cl(e/3,.25,1));waves(D,r,dt,e)},
  beats:[[99,()=>{E.title('IWO JIMA','19 February 1945 · first wave · Green Beach',5);E.say('Sergeant','Get ready, Marines!',{sec:2.4})}],[12.5,()=>{E.duck(men,2.5);E.say('Sergeant','Off the craft fast, get up that ash!',{sec:2.6})}],[10,()=>{E.shout('10 SECONDS');cox('Ten seconds! Stand by the ramp!',{yell:1,sec:2.2})}],[2.2,()=>cox("Ramp goin' down! Get your asses on that beach!",{clean:"Ramp goin' down! Get on that beach!",yell:1,sec:2.6})]]})}
// ---------- every other start: place, date and one call. You can move at once ----------
const CALL={US:['Sergeant','Get ready! Here we go!'],UK:['Sergeant','Stand by, lads! Here we go!'],SOV:['Сержант','Приготовиться! Вперёд!','Get ready! Forward!'],AUS:['Sergeant','Get ready, you blokes! Here we go!'],GER:['Feldwebel','Fertigmachen! Es geht los!','Get ready! Here we go!'],JPN:['軍曹','用意！前へ！','Get ready! Forward!'],NVA:['Tiểu đội trưởng','Chuẩn bị! Tiến lên!','Get ready! Forward!']};
E.side=team=>team==='GER'?A.era==='vn'?'NVA':A.axis==='JPN'?'JPN':'GER':A.era==='vn'?A.allies==='AUS'?'AUS':'US':A.allies==='UK'||A.allies==='SOV'?A.allies:'US';
function opening(){const c=CALL[E.side(A.player.team)];let t=5;E.start({kind:'open',free:true,eta:()=>t,tick(dt){t-=dt},done:()=>t<=0,beats:[[3.8,()=>E.say(c[0],c[1],{en:c[2],sec:2.6})]]})}
E.crew=crew;E.amtrac=amtrac;E.opening=opening;
// ---------- start, step, reload ----------
let fresh=false;
const need=f=>{if(typeof document==='undefined'||A.HEADLESS||need[f])return;need[f]=1;const s=document.createElement('script');s.src=f;s.async=true;s.onerror=()=>{need[f]=0};document.head.appendChild(s)}; // sounds and voices of this file; already there in the one-file game
E.begin=function(){if(A.vo&&!A.vo.clips('entr',['Get ready!']))need('vo/entr.js');if(!A.seaIn&&/boat|amtrac/.test(E.kind('US')))need('snd/sea.js');if(!A.c47In&&E.kind('US')==='chute')need('snd/c47.js');hookResume();late.length=shots.length=0;TR=null;wings.length=0;if(D)E.stop();fresh=!back()&&!A.range&&!A.HEADLESS&&!guest()&&E.on};
E.frame=function(dt){if(A.HEADLESS||A.range)return;if(fresh){fresh=false;if(!D){const k=E.kind(A.player.team);if(k==='amtrac'&&A.iwoRide)amtrac();else if(E.other&&E.other(k));else opening()}}
 E.step(dt);wait(dt);wing(dt);fly(dt);for(let i=late.length-1;i>=0;i--)if((late[i][0]-=dt)<=0){const f=late.splice(i,1)[0][1];try{f()}catch(e){if(!E.err){E.err=1;console.warn('entrance',e)}}}};
{const f=A.step;A.step=function(dt){f.apply(this,arguments);E.frame(dt)}} // chute.js wraps E.frame, E.begin and E.other
function hookResume(){if(!A.applyResume||A.applyResume.ent)return;const f=A.applyResume;A.applyResume=function(){const was=back(),r=f.apply(this,arguments);if(was){fresh=false;late.length=0;wings.length=0;E.stop();if(E.afterResume)E.afterResume();
  // saved out at sea: those men stand on the sand now
  if(A.dday&&A.ddShore)for(const s of A.inf){const z=A.ddShore(s.x);if(s.z<z-4){s.z=z+R(3,45);s.y=A.H(s.x,s.z);s.lift=0;s.dd=null;if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}}}return r};A.applyResume.ent=1}
})(window.AH);
