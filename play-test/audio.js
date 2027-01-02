// Synthesized sound, made from scratch with Web Audio (no recordings are shipped or loaded).
// Tuned to documented acoustics of WWII armour: 4-stroke firing rates per engine type, track link rate = speed / link pitch,
// Friedlander muzzle blast and N-wave crack, inharmonic steel plate modes, high-frequency loss and rolling echo with distance.
window.SFX=(function(){
 let ctx=null,mine=[],footOut=null,footClean=null,master=null,comp=null,loops=null,noiseBuf=null,live=[],curB=null,listener={x:0,y:0,z:0},enabled=true;
 const MAXV=28,LOOPV=0.9,SRCSOFT=220,SRCHARD=400; // past SRCSOFT playing sources only near sounds get in, past SRCHARD none
 let nsrc=0,tap=null,engArgs=null;const talking=new Set();
 function init(){
  if(ctx)return;
  try{ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){ctx=null;return}
  // count what is playing, so a pile-up of sounds can't swamp the audio thread (see bus)
  nsrc=0;{const mine=ctx;for(const k of['createBufferSource','createOscillator']){const mk=ctx[k].bind(ctx);ctx[k]=()=>{const s=mk(),st=s.start.bind(s);s.start=(...a)=>{st(...a);nsrc++;s.addEventListener('ended',()=>{if(ctx===mine)nsrc--})};return s}}}
  comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=6;
  master=ctx.createGain();master.gain.value=0.9;master.connect(comp);
  // engines and tracks have their own path, so gunfire working the compressor no longer ducks them; the sum goes through a
  // fixed soft clipper (straight up to 0.75, then rounded), which can't pump the way a limiter does
  loops=ctx.createGain();loops.gain.value=LOOPV;const pre=ctx.createGain();pre.gain.value=0.25;const clip=ctx.createWaveShaper(),cc=new Float32Array(4097);
  for(let i=0;i<4097;i++){const x=(i/2048-1)*4,a=Math.abs(x);cc[i]=Math.sign(x)*(a<0.75?a:0.75+0.25*Math.tanh((a-0.75)/0.25))}clip.curve=cc;
  SFXpre=pre;ambOut=ctx.createGain();rest=ctx.createGain();rest.connect(clip);restV=ctx.createGain();restV.connect(clip);ownOut=ctx.createGain();ownOut.connect(clip);
  // guns in the player's own hands: rounded off softly at 0.85, so they can be loud and dense without crackling when the battle is added on top
  footClean=ctx.createGain();{const f=ctx.createWaveShaper(),fc=new Float32Array(4097);for(let i=0;i<4097;i++){const x=(i/2048-1)*4,a=Math.abs(x);fc[i]=Math.sign(x)*(a<0.7?a:0.7+0.25*Math.tanh((a-0.7)/0.25))/4}f.curve=fc;f.oversample='2x';footClean.connect(f);f.connect(clip)}
  footOut=ctx.createGain();{const f=ctx.createWaveShaper(),fc=new Float32Array(4097);for(let i=0;i<4097;i++){const x=(i/2048-1)*4,a=Math.abs(x);fc[i]=Math.sign(x)*(a<0.4?a:0.4+0.45*Math.tanh((a-0.4)/0.45))/4}f.curve=fc;f.oversample='2x';footOut.connect(f);f.connect(clip)}
  ambOut.connect(rest);musOut=ctx.createGain();musOut.connect(pre);menuOut=ctx.createGain();menuOut.connect(pre);voiceOut=ctx.createGain();voiceOut.gain.value=0.25*1.25;voiceOut.connect(restV);comp.connect(pre);loops.connect(pre);pre.connect(rest);gate=ctx.createGain();gate.gain.value=GATE[hk];clip.connect(gate);gate.connect(ctx.destination);tap=ctx.createAnalyser();tap.fftSize=1024;clip.connect(tap);
  loadSmp();usePack(null);addPack();ctx.onstatechange=()=>{if(!stopped()&&ctx.state!=='running'&&ctx.state!=='closed'&&!document.hidden)ctx.resume().catch(()=>{})};
  const n=ctx.sampleRate*2,xf=ctx.sampleRate>>3;noiseBuf=ctx.createBuffer(1,n,ctx.sampleRate);const d=noiseBuf.getChannelData(0),raw=new Float32Array(n+xf);
  let b=0;for(let i=0;i<n+xf;i++){const w=Math.random()*2-1;b=0.985*b+0.15*w;raw[i]=w*0.6+b*0.9}
  for(let i=0;i<n;i++){if(i<xf){const k=i/xf*Math.PI/2;d[i]=raw[i]*Math.sin(k)+raw[n+i]*Math.cos(k)}else d[i]=raw[i]} // the end runs into the start, so loops don't bump
  // echo: recorded in real places (snd/echo.js), see setEnv; fed by a send on every shot and blast (bus)
  revIn=ctx.createGain();loadEchoes();
  // muzzle blast: a Friedlander pressure pulse (instant rise, positive phase, negative phase), a ground bounce and a short gas roar.
  // Played faster for small calibres (positive phase scales with charge^(1/3), ~calibre); one buffer serves every gun.
  {const sr=ctx.sampleRate,L=Math.floor(sr*0.3),tp=0.005;blastBuf=ctx.createBuffer(1,L,sr);const x=blastBuf.getChannelData(0);let lp=0,pk=0;
   const fr=t=>t<0?0:(1-t/tp)*Math.exp(-1.6*t/tp);
   for(let i=0;i<L;i++){const t=i/sr;lp=lp*0.9+(Math.random()*2-1)*0.1;x[i]=fr(t)+0.55*fr(t-0.0016)+lp*2.2*Math.exp(-t/0.045)*(t>0.001?1:t/0.001);pk=Math.max(pk,Math.abs(x[i]))}
   for(let i=0;i<L;i++)x[i]/=pk;
   // ballistic shock: an N-wave (sharp rise, linear fall through zero, sharp return), 1.2 ms at playback rate 1
   const M=Math.floor(sr*0.004);nBuf=ctx.createBuffer(1,M,sr);const y=nBuf.getChannelData(0),nd=0.0012*sr;for(let i=0;i<M;i++)y[i]=i<nd?1-2*i/nd:0}
  sat=ctx.createWaveShaper();const cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*2.6)/Math.tanh(2.6)}sat.curve=cv;sat.oversample='2x';satG=ctx.createGain();satG.gain.value=0.8;sat.connect(satG);satG.connect(master);applyMix();
 }
 // mixer: 0..1 per channel; 0.8 is the normal level
 // the player's own weapons come first (Kevin, Dec 28): they go straight to the output (ownOut), past the compressor and the ducking for voices, and each
 // shot pushes everything else down for a moment (punch): rest = all other sounds, restV = the voices, a little less
 let ownOut=null,rest=null,restV=null,pEnd=0,pK=1;
 const FOOT={r:[0.18,0.28,0.3,0.3],m:[0.18,0.28,0.28,0.3],l:[0.15,0.25,0.7,0.4]}; // on foot everything else goes further down, and stays down between the rounds of a burst
 function punch(k,kv,hold,rel){if(!rest)return;const t=ctx.currentTime;if(t<pEnd&&k>pK)return;if(t<pEnd&&k===pK)hold=Math.max(hold,pEnd-t);pK=k;pEnd=t+hold;for(const [n,v] of [[rest,k],[restV,kv]]){const g=n.gain;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,0.006);g.setTargetAtTime(1,t+hold,rel)}}
 let SFXpre=null,ambOut=null,musOut=null,menuOut=null,voiceOut=null,ducks={};const mix={master:1,guns:0.8,engine:0.8,amb:0.8,mus:0.7,hmus:0.7,radio:0.8};
 function applyMix(){if(!ctx)return;const t=ctx.currentTime;master.gain.setTargetAtTime(0.9*mix.guns*1.1,t,0.03);loops.gain.setTargetAtTime(LOOPV*mix.engine*1.1,t,0.03);ambOut.gain.setTargetAtTime(mix.amb*1.25*0.25*mix.master*(0.6+0.4*duckLevel()),t,0.15);musOut.gain.setTargetAtTime(mix.hmus,t,0.03);menuOut.gain.setTargetAtTime(mix.mus,t,0.03);
  ownOut.gain.setTargetAtTime(0.25*mix.master,t,0.03);footOut.gain.setTargetAtTime(0.25*mix.master,t,0.03);footClean.gain.setTargetAtTime(0.25*mix.master,t,0.03);SFXpre.gain.setTargetAtTime(0.25*mix.master*duckLevel(),t,duckLevel()<1?0.06:0.3)}
 const duckLevel=()=>Math.min(1,...Object.values(ducks));
 function setMix(m){for(const k in m)if(Number.isFinite(+m[k]))mix[k]=+m[k];applyMix()}
 // everything but the voices drops to `level` while a speaker (crew, radio, inf) is talking; null ends it
 function crewDip(k){if(ctx&&voiceOut)voiceOut.gain.setTargetAtTime(0.25*1.25*k,ctx.currentTime,k<1?0.04:0.12)} // crew and radio step back while a friend talks (voice.js)
 function duck(who,level){if(!Number.isFinite(level))delete ducks[who];else ducks[who]=level;applyMix()}
 // recorded battle sounds (sounds.js), decoded once at the start; until then, or if one fails, the synthesized sound plays
 const smp={};
 function loadSmp(){const L=window.AH&&AH.snd;if(!L||smp.cannon)return;for(const k in L){smp[k]=[];for(const s0 of L[k]){const s=atob(s0),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  ctx.decodeAudioData(u.buffer,b=>smp[k].push(k==='barrage'||k==='drone'||k.startsWith('engine')?seamless(b):b),()=>{})}}}
 // era packs (sndpack.js): decoded when a match of that era starts, dropped when the other era is played
 let packWant=null,packOn=null,packRaw={};const LAZY={jungle_day:1,jungle_night:1},LOOPS={huey_loop:1,jungle_day:1,jungle_night:1,m60_loop:1,net_bed:1,tracks:1,turret_electric:1,turret_heavy:1};
 function usePack(era){if(era&&era!==packWant){for(const k in packRaw)delete smp[k];packRaw={};packOn=null;packWant=era}
  const D=packWant&&window.AH&&AH.sndPacks&&AH.sndPacks[packWant];if(!ctx||!D||packOn===packWant)return;packOn=packWant;packRaw={...D};for(const k in D)if(!LAZY[k])unpack(k)}
 // extra sounds that stay whatever the era (snd/inf.js)
 const extra={};function addPack(D){Object.assign(extra,D);if(ctx)for(const k in D||extra){if(D&&smp[k]&&!(window.AH&&AH.snd&&AH.snd[k]))delete smp[k];unpack(k,extra[k])}}
 function late(){if(ctx)loadSmp()} // sounds.js has arrived (late.js)
 function unpack(k,L){L=L||packRaw[k];if(!L||smp[k])return;const to=smp[k]=[];for(const [gn,s0] of L){const s=atob(s0),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  ctx.decodeAudioData(u.buffer,b=>{if(LOOPS[k])b=seamless(b);b.gn=gn;to.push(b)},()=>{})}}
 // one recorded sound at a place; false when it isn't there, so the caller can play the older one
 // sounds of your own hands on the gun: straight to the ear, no echo
 let dry=false;function hand(k,p,vol,rate){dry=true;try{return clip(k,p,vol,30,rate)}finally{dry=false}}
 // a sound from snd/picks.js at a place; never the same take twice in a row, not more often than every gap seconds
 const pkL={},pkT={};function pickOf(k){const n=smp[k]&&smp[k].length;if(!n)return null;let i=Math.random()*n|0;if(n>1&&i===pkL[k])i=(i+1)%n;pkL[k]=i;return smp[k][i]}
 function at(k,p,vol,maxD,gap,wait){const r=pickOf(k),n=ctx.currentTime;if(!r)return false;if(gap&&n<(pkT[k]||0))return true;const b=bus(p,vol,maxD);if(!b)return true;if(gap)pkT[k]=n+gap;buf(b.g,b.t+(wait||0),r,0.97+Math.random()*0.06,r.gn||1);return true}
 // the same, straight to your own ear
 function ear(k,vol,gap,out,wait){const r=pickOf(k),n=ctx.currentTime;if(!r)return false;if(gap&&n<(pkT[k]||0))return true;if(gap)pkT[k]=n+gap;const g=ctx.createGain();g.gain.value=vol*(out?1:mix.guns);g.connect(out||ownOut);buf(g,n+0.005+(wait||0),r,0.97+Math.random()*0.06,r.gn||1);setTimeout(()=>g.disconnect(),(r.duration+(wait||0)+1)*1000);return true}
 function trap(p){if(!ctx||ctx.state!=='running'||!enabled)return;at('baa',p,1.3,220);at('bla',p,1.3,220,0,0.12)}
 function clip(k,p,vol,maxD,rate,own){if(k.startsWith('nade_')&&!nearGun){nearGun=true;try{return clip(k,p,vol,maxD,rate,own)}finally{nearGun=false}}if(k==='inf_step'&&ctx){const q=window.AH&&AH.groundK&&p?AH.groundK(p.x,p.y,p.z):'std',r=pickOf(q);if(r&&ctx.state==='running'&&enabled){const b=bus(p,vol,maxD);if(b)buf(b.g,b.t,r,0.95+Math.random()*0.1,r.gn||1);return true}}if(!ctx||ctx.state!=='running'||!enabled)return false;const r=sample(k);if(!r)return false;const b=bus(p,vol,maxD,own&&OWN[own],own==='lau');if(own==='lau')punch(...FOOT.l);else if(own)punch(0.3,0.4,0.35,0.25);if(b)buf(b.g,b.t,r,(rate||1)*(0.96+Math.random()*0.08),r.gn||1);return true}
 function seamless(b){const x=ctx.sampleRate,n=b.length-x,o=ctx.createBuffer(b.numberOfChannels,n,ctx.sampleRate);for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),d=o.getChannelData(c);d.set(s.subarray(0,n));for(let i=0;i<x;i++){const k=i/x*Math.PI/2;d[i]=s[i]*Math.sin(k)+s[n+i]*Math.cos(k)}}return o}
 function sample(k){if(LAZY[k]&&!smp[k]&&packRaw[k])unpack(k);const a=smp[k];return a&&a.length?a[Math.random()*a.length|0]:null}
 // a real recording for this gun (snd/guns.js), the far one when it is far; null: the older sound
 const real=(k,d)=>d>90&&sample('g_'+k+'_far')||sample('g_'+k);const OWNREAL={enf:0.95,mos:0.95,ari:0.95,garand:1.9,kar98:1.3,m16:1.7,ak47:1.7,bar:4.6,m30:3.2,mg42:4.4,thompson:1.7,mp40:1.7};
 // a recorded line (mp3 in base64), decoded once and kept; it skips the ducking, so it stays on top. Returns a stop function
 const takes=new Map();
 // every recorded or generated line is brought to the same speech loudness when it is first decoded (ITU BS.1770 weighting, pauses left out),
 // so Kevin's takes, the generated crews, the radio and the infantry of every nation match, whatever level the files came in at
 const VOICE_LUFS=-17,vgain=new WeakMap();
 function evenGain(b){let g=vgain.get(b);if(g!==undefined)return g;g=1;try{const x=b.getChannelData(0),fs=b.sampleRate,sec=(f,Q,sh)=>{const K=Math.tan(Math.PI*f/fs),a0=1+K/Q+K*K,a1=2*(K*K-1)/a0,a2=(1-K/Q+K*K)/a0;if(!sh)return [1,-2,1,a1,a2];
   const V=Math.pow(10,3.999843853973347/20),W=Math.pow(V,0.4996667741545416);return [(V+W*K/Q+K*K)/a0,2*(K*K-V)/a0,(V-W*K/Q+K*K)/a0,a1,a2]};
  const p=sec(1681.974450955533,0.7071752369554196,1),q=sec(38.13547087602444,0.5003270373238773),n=Math.round(fs*0.05),E=[];let u1=0,u2=0,v1=0,v2=0,s=0,k=0,pk=0;
  for(let i=0;i<x.length;i++){const y=x[i];if(y>pk)pk=y;else if(-y>pk)pk=-y;const v=p[0]*y+u1;u1=p[1]*y-p[3]*v+u2;u2=p[2]*y-p[4]*v;const z=q[0]*v+v1;v1=q[1]*v-q[3]*z+v2;v2=q[2]*v-q[4]*z;s+=z*z;if(++k===n){E.push(s/n);s=0;k=0}}
  const avg=l=>l.reduce((a,c)=>a+c,0)/l.length;let L=E.filter(e=>e>1e-7);if(L.length){const m=avg(L)*0.1;L=L.filter(e=>e>m);const db=VOICE_LUFS-(-0.691+10*Math.log10(avg(L)));g=Math.pow(10,Math.max(-14,Math.min(9,db))/20);if(pk*g>1.8)g=1.8/pk}}catch(e){}
  if(!Number.isFinite(g))g=1;vgain.set(b,g);return g}
 // ---- the tank radio (Kevin, Dec 29: "an actual radio sound and proper radio filter"). Real recordings in snd/net.js: the static of a tube-era receiver, a talk button and a
 // squelch. Every line on the net goes through a link made by radio(): click, voice squeezed flat like an old set does it, static that sinks under the voice and swells up
 // in the pauses, squelch at the end. The intercom inside the tank is the same, much lighter. SFX.netSet(0 light, 1 medium, 2 strong); netFx below is the older, plain filter
 // hp/lp: the band; mid: lift where the consonants sit; push: how hard the squeeze works; grit: overdrive; bed: static; sink: how far the voice pushes it down; fade: signal fading
 const NETS=[ // out: brings a line back to its clean loudness (measured, radio/test/levels.js)
  {net:{hp:300,lp:3600,mid:4,push:-26,grit:1.4,bed:0.013,sink:0.6,click:0.18,tail:0.16,fade:0,out:0.58},crew:{hp:220,lp:4600,mid:2,push:-14,grit:1,bed:0.003,sink:0.5,click:0.05,tail:0,fade:0,out:0.53}},
  {net:{hp:420,lp:3000,mid:6,push:-32,grit:2.6,bed:0.026,sink:0.6,click:0.3,tail:0.28,fade:0.12,out:0.41},crew:{hp:300,lp:3900,mid:4,push:-18,grit:1.2,bed:0.006,sink:0.6,click:0.09,tail:0,fade:0,out:0.53}},
  {net:{hp:520,lp:2600,mid:8,push:-38,grit:4.5,bed:0.05,sink:0.6,click:0.42,tail:0.4,fade:0.3,out:0.26},crew:{hp:380,lp:3300,mid:5,push:-22,grit:1.8,bed:0.011,sink:0.6,click:0.14,tail:0.05,fade:0,out:0.45}}];
 let netLv=2;const links=new Set(),netCv={};
 function gritCurve(k){if(netCv[k])return netCv[k];const c=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1,y=x>0?x:x*0.82;c[i]=Math.tanh(y*k)/Math.tanh(k)}return netCv[k]=c} // uneven, like a carbon microphone
 // max: about how long the line lasts; kind 'net' or 'crew'; vol: the voice's volume. Returns the function that ends it, with .input for the voice and .t0 for when it may start
 function radio(max,kind,vol){if(!ctx||ctx.state!=='running'||!enabled||kind!=='crew'&&!(mix.radio>0))return null;kind=kind==='crew'?'crew':'net';const P=NETS[netLv][kind],C=ctx,v=vol===undefined?mix.radio*mix.master:vol,nz=kind==='crew'?mix.radio:1,t=C.currentTime+0.005;
  const G=x=>{const g=C.createGain();g.gain.value=x;return g},F=(type,hz,q,db)=>{const n=C.createBiquadFilter();n.type=type;n.frequency.value=hz;n.Q.value=q;if(db)n.gain.value=db;return n},chain=(...a)=>a.reduce((x,n)=>(x.connect(n),n));
  const out=G(v),input=G(1),cp=C.createDynamicsCompressor(),w=C.createWaveShaper(),sig=G(P.out),all=[out,input,sig];cp.threshold.value=P.push;cp.knee.value=8;cp.ratio.value=10;cp.attack.value=0.003;cp.release.value=0.09;w.curve=gritCurve(P.grit);w.oversample='2x';
  chain(input,F('highpass',P.hp,0.8),F('highpass',P.hp*0.85,0.7),F('peaking',1900,0.9,P.mid),cp,w,F('lowpass',P.lp,0.9),F('lowpass',P.lp*1.1,0.7),sig,out);out.connect(voiceOut);
  // static
  const s=C.createBufferSource(),bed=sample('net_bed'),bg=G(P.bed*nz*(bed?10:2.2)),b2=G(0),end=t+Math.max(4,max*2)+3;s.buffer=bed||noiseBuf;s.loop=true;chain(s,F('highpass',Math.min(400,P.hp),0.7),F('lowpass',P.lp,0.7),bg,b2,out);all.push(b2);b2.gain.setValueAtTime(0,t);b2.gain.linearRampToValueAtTime(1,t+(kind==='net'?0.05:0.12));
  const rect=C.createWaveShaper(),lo=F('lowpass',7,0.5),k=G(-P.sink*P.bed*nz*(bed?10:2.2)*5);{const c=new Float32Array(1025);for(let i=0;i<1025;i++)c[i]=Math.min(0.2,Math.abs(i/512-1));rect.curve=c}chain(w,rect,lo,k);k.connect(bg.gain); // rectified voice, 0 to 0.2, sinks the static
  if(P.fade){const l=C.createBufferSource(),d=G(P.fade);l.buffer=noiseBuf;l.loop=true;l.playbackRate.value=0.02;chain(l,F('lowpass',5,0.5),d);d.connect(sig.gain);l.start(t,Math.random());l.stop(end)} // the signal wavers
  s.start(t,Math.random()*(s.buffer.duration-0.1));s.stop(end);
  const one=(n,x,at)=>{const b=x>0&&sample(n);if(!b)return 0;const q=C.createBufferSource();q.buffer=b;q.playbackRate.value=0.95+Math.random()*0.1;chain(q,F('highpass',Math.min(400,P.hp),0.7),F('lowpass',P.lp*1.15,0.7),G(x*nz),out);q.start(at);return b.duration};
  one('net_click',P.click,t);let done=false;const L={v,out};links.add(L);
  const fin=()=>{if(done)return;done=true;links.delete(L);if(ctx!==C)return;const n=C.currentTime;b2.gain.cancelScheduledValues(n);const d=one(kind==='net'||P.tail?'net_tail':'net_click',kind==='net'||P.tail?P.tail:P.click*0.7,n+0.03);b2.gain.setValueAtTime(1,n);b2.gain.setTargetAtTime(0,n+0.02,0.012);try{s.stop(n+0.3)}catch(e){}setTimeout(()=>{for(const x of all)try{x.disconnect()}catch(e){}},(d||0.1)*1000+500)};
  s.onended=()=>{if(!done)fin()};fin.input=input;fin.t0=t+(kind==='net'?0.13:0.03);return fin}
 // the net steps back while the loader calls, so neither covers the other
 function netDip(on){if(ctx)for(const L of links)L.out.gain.setTargetAtTime(L.v*(on?0.4:1),ctx.currentTime,0.05)}
 // the sound of a tank's radio and intercom: a narrow band, a lift where the consonants sit and a little grit from the headset. It is done
 // live, so the recordings stay clean. NETGAIN brings a line back to its clean loudness. NETFX=0 turns the effect off
 const NETFX=1,NETGAIN=0.2;let netCurve=null;
 function netFx(src){const f=(type,hz,q,db)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=hz;n.Q.value=q;if(db)n.gain.value=db;return n};
  if(!netCurve){netCurve=new Float32Array(2049);for(let i=0;i<2049;i++)netCurve[i]=Math.tanh((i/1024-1)*3)}
  const w=ctx.createWaveShaper(),o=ctx.createGain();w.curve=netCurve;o.gain.value=NETGAIN;
  return [f('highpass',400,0.8),f('highpass',320,0.7),f('peaking',1900,0.9,6),w,f('lowpass',3300,0.9),f('lowpass',3700,0.7),o].reduce((a,n)=>(a.connect(n),n),src)}
 // the no-cursing switch: whoever is talking stops now
 function hushVoices(){for(const f of [...cutters])try{f()}catch(e){}}
 const cutters=new Set();
 function voice(b64,vol,done,onNet,rate,at){if(!ctx||ctx.state!=='running'||!enabled)return null;let src=null,dead=false;const cut=()=>{if(src&&!dead)try{src.stop()}catch(e){}end()},end=()=>{if(!dead){dead=true;talking.delete(end);cutters.delete(cut);done&&done()}};talking.add(end);cutters.add(cut);
  const play=b=>{if(dead)return;src=ctx.createBufferSource();src.buffer=b;src.playbackRate.value=(0.985+Math.random()*0.03)*(rate||1);const g=ctx.createGain();if(onNet&&onNet.input&&NETFX){g.gain.value=evenGain(b);src.connect(g);g.connect(onNet.input);src.onended=()=>{g.disconnect();end()};src.start(Math.max(ctx.currentTime,onNet.t0));return}if(onNet&&NETFX){const e=ctx.createGain();e.gain.value=evenGain(b);src.connect(e);g.gain.value=vol;netFx(e).connect(g)}else{g.gain.value=vol*evenGain(b);src.connect(g)}let sv=null;if(at&&!onNet){const cv=cover(at),vf=ctx.createBiquadFilter();vf.type='lowpass';vf.Q.value=0.5;vf.frequency.value=Math.max(1800,Math.max(4000,16000/(1+dist(at)/50))*(1-0.75*cv));g.gain.value*=MONO*(1-0.3*cv);sv=placed(at,voiceOut);g.connect(vf);vf.connect(sv.in);spots.add(sv)}else g.connect(voiceOut);src.onended=()=>{g.disconnect();if(sv){sv.out.disconnect();spots.delete(sv)}end()};src.start();if(at&&at.man&&window.AH&&AH.CARVED)AH.CARVED.hear(at.man,b,src.playbackRate.value)};
  if(typeof b64!=="string")play(b64);else if(takes.has(b64))play(takes.get(b64));else{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);ctx.decodeAudioData(u.buffer,b=>{takes.set(b64,b);play(b)},end)}
  return cut}
 // ---------- shells in flight (Kevin's picks, snd/shell.js): what you hear is worked out from the shell you see ----------
 const FLYV=1.8,CLOSEV=1.5,RICV=1.2,OWNRIC=0.5,movers=new Set(),lastOf={};
 // a random take, never the same one twice in a row
 function vary(k){const a=smp[k];if(!a||!a.length)return null;let i=Math.random()*a.length|0;if(a.length>1&&i===lastOf[k])i=(i+1+(Math.random()*(a.length-1)|0))%a.length;lastOf[k]=i;return a[i]}
 // left/right of a point as the camera sees it; right beside your ear it swings through the middle instead of jumping
 function panOf(p){const c=listener.cam;if(!c||!c.matrixWorld)return 0;const e=c.matrixWorld.elements,dx=p.x-listener.x,dy=p.y-listener.y,dz=p.z-listener.z;return Math.max(-0.85,Math.min(0.85,0.85*(dx*e[0]+dy*e[1]+dz*e[2])/(Math.hypot(dx,dy,dz)+2)))}
 function voiceAt(r,t,own){const s=ctx.createBufferSource(),g=ctx.createGain(),cut=ctx.createGain(),pn=ctx.createStereoPanner?ctx.createStereoPanner():null,lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=15000;
  s.buffer=r;s.connect(g);g.connect(cut);cut.connect(lp);if(pn){lp.connect(pn);pn.connect(own?SFXpre:master)}else lp.connect(own?SFXpre:master);let sg=null;if(revIn&&!own){sg=ctx.createGain();sg.gain.value=0.25;lp.connect(sg);sg.connect(revIn)}
  s.onended=()=>{(pn||lp).disconnect();if(sg)sg.disconnect()};return {s,g:g.gain,cut:cut.gain,pan:pn&&pn.pan,lp:lp.frequency,t}}
 // a shell that will pass within 35 m, tc seconds before it does. s: the shell, m: how close, p: the closest point. The whistle swells as it closes, drops in pitch
 // and dies away over the time its speed and distance really give (behind it the sound has to run back to you, so that part is longer); under 11 m its shock wave cracks too
 function flyby(s,tc,m,p){if(!ctx||ctx.state!=='running'||!enabled||nsrc>SRCSOFT)return null;const k=Math.pow(Math.max(0,1-m/35),1.6),r=k>0.03&&vary('sh_fly');if(!r)return null;
  const v=Math.hypot(s.v.x,s.v.y,s.v.z)||1,L=Math.min(0.4,tc),t=ctx.currentTime+0.005+Math.max(0,tc-L)+m/343,t0=t+L,A1=1.05,N=256,dur=L+A1,close=m<11&&vary('sh_close');
  const w1=Math.max(0.02,m/v),w2=w1*(1+v/343),D=Math.max(0.13,Math.min(0.3,0.24*Math.pow(v/750,0.7))),cal=s.cal||75,b=(0.97+Math.random()*0.06)*Math.max(0.8,Math.min(1.15,Math.pow(75/cal,0.3))),vol=FLYV*k*(r.gn||1)*(cal<=25?0.45:1);
  const R=new Float32Array(N),G=new Float32Array(N),P=new Float32Array(N),q={};
  for(let i=0;i<N;i++){const x=i/(N-1)*dur-L,h=x<0?x/w1:x/w2,y=x<0?x:x/(1+v/343);R[i]=b*(1-D*h/Math.sqrt(h*h+1));
   G[i]=vol*Math.pow(1+h*h,x<0?-0.4:-0.35)*(x<0?Math.min(1,(x+L)/0.03):Math.exp(-x*1.7)*Math.min(1,(A1-x)/0.2)*(close?Math.max(0.12,1-x/0.05):1));q.x=p.x+s.v.x*y;q.y=p.y+s.v.y*y;q.z=p.z+s.v.z*y;P[i]=panOf(q)}
  const n=voiceAt(r,t);n.s.playbackRate.setValueCurveAtTime(R,t,dur);n.g.setValueAtTime(0,ctx.currentTime);n.g.setValueCurveAtTime(G,t,dur);if(n.pan)n.pan.setValueCurveAtTime(P,t,dur);n.s.start(t);n.s.stop(t+dur+0.02);
  let c=null;if(close&&cal>25){c=voiceAt(close,t0);c.g.value=CLOSEV*(1-m/14)*(close.gn||1);c.s.playbackRate.value=(0.97+Math.random()*0.06)*Math.max(0.85,Math.min(1.15,Math.pow(v/750,0.3)));if(c.pan){q.x=p.x+s.v.x*0.05;q.y=p.y+s.v.y*0.05;q.z=p.z+s.v.z*0.05;c.pan.value=panOf(q)}c.s.start(t0)}
  // the shell hit something: before it got to you the whistle stops dead, after that it fades
  return s.snd={t0,v,m,w1,w2,D,shot:s,end(d){const now=ctx.currentTime;if(now<t0){n.cut.setTargetAtTime(0,now,0.012);if(c)c.cut.setValueAtTime(0,now)}else n.cut.setTargetAtTime(0,now+d/343,0.12)}}}
 // a bounced shell's whistle: placed on the shell every frame, so it swings, fades and drops off with the one you see. own: the player's own bounce, clear at any range
 function whistleOff(s,p,own){const d=dist(p);if(!own&&(d>500||nsrc>SRCSOFT))return false;const r=vary(s&&s.cal>=85?'sh_big':'sh_ric');if(!r)return false;
  const vol=(own?OWNRIC*mix.guns*1.25:RICV/(1+d/45))*(r.gn||1);if(!own){if(vol<0.05)return true;if(movers.size>=6)return true}
  const t=ctx.currentTime+0.005+(own?0:d/343),n=voiceAt(r,t,own),rt=0.96+Math.random()*0.08;n.g.setValueAtTime(vol,ctx.currentTime);n.s.playbackRate.setValueAtTime(rt,ctx.currentTime);n.s.start(t);
  const M={n,s,vol,rt,own,d0:d,last:t};if(n.pan)n.pan.setValueAtTime(panOf(p),ctx.currentTime);if(s){movers.add(M);const e=n.s.onended;n.s.onended=()=>{movers.delete(M);e()}}return true}
 function moveShells(){if(!ctx||!movers.size)return;const now=ctx.currentTime;for(const M of movers){const s=M.s,p=s.p,dx=p.x-listener.x,dy=p.y-listener.y,dz=p.z-listener.z,d=Math.hypot(dx,dy,dz)||1,n=M.n,t=M.last=Math.max(M.last,now+(M.own?0:Math.min(d,700)/343));
  if(!s.alive){n.cut.setTargetAtTime(0,t,M.own?0.45:0.16);movers.delete(M);continue}
  const v=Math.hypot(s.v.x,s.v.y,s.v.z)||1,away=(dx*s.v.x+dy*s.v.y+dz*s.v.z)/(d*v),f=(1+M.d0/120)/(1+d/120); // away: 1 = straight away from you, -1 = coming at you
  n.g.setTargetAtTime(M.vol*Math.min(2.5,M.own?Math.max(0.5,f):f),t,0.03);n.s.playbackRate.setTargetAtTime(M.rt*(1+Math.min(1,v/400)*0.18*(1-away)),t,0.04);n.lp.setTargetAtTime(Math.max(2500,15000/(1+d/250)),t,0.05);if(n.pan)n.pan.setTargetAtTime(panOf(p),t,0.03)}}
 let revIn=null,sat=null,satG=null,town=0,blastBuf=null,nBuf=null;
 // The echo of the place you are in: field, woods, street, room, or air (high up: none). t: 0..1, how built-up it is here. Only one place runs at a time; the one
 // you leave gets nothing new and rings out, then it is unplugged and costs nothing. PLACE: how loud, and how hard your own shots drive it (Kevin's listening test).
 const PLACE={field:[0.5,0.57],woods:[1,0.7],street:[1.35,0.57],room:[0.42,1.8],air:[0,0]};let place='field',echoes={};
 function loadEchoes(){const E=echoes={},c=ctx,R=window.AH&&AH.echoIR;if(R)for(const k in R){const s=atob(R[k]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  c.decodeAudioData(u.buffer,b=>{let e=0;const n=b.numberOfChannels;for(let q=0;q<n;q++){const x=b.getChannelData(q);for(let i=0;i<x.length;i++)e+=x[i]*x[i]}e=Math.sqrt(e/n)||1;for(let q=0;q<n;q++){const x=b.getChannelData(q);for(let i=0;i<x.length;i++)x[i]/=e} // every place equally strong
   const v=c.createConvolver(),g=c.createGain();v.normalize=false;v.buffer=b;g.gain.value=0;g.connect(v);E[k]={g,v,on:false,off:0};if(c===ctx&&k===place)goPlace()},()=>{})}}
 const placeLv=()=>PLACE[place][0]*(place==='street'?0.7+0.3*town:1);
 function goPlace(){const t=ctx.currentTime;for(const k in echoes){const e=echoes[k];if(k===place){clearTimeout(e.off);if(!e.on){e.on=true;revIn.connect(e.g);e.v.connect(master)}e.g.gain.setTargetAtTime(placeLv(),t,0.06)}
  else if(e.on){e.g.gain.setTargetAtTime(0,t,0.06);clearTimeout(e.off);e.off=setTimeout(()=>{e.on=false;try{revIn.disconnect(e.g);e.v.disconnect()}catch(x){}},3300)}}}
 function setEnv(t,k){if(!Number.isFinite(t))return;k=PLACE[k]?k:t>=0.5?'street':'field';if(k===place&&Math.abs(t-town)<0.05)return;town=t;place=k;if(ctx)goPlace()}
 function resume(){init();if(ctx&&ctx.state!=='running'&&!stopped())ctx.resume().catch(()=>{})}
 // behind a menu: 1 quieter (with friends the battle goes on), 2 the sound stands still like the match and goes on where it was. ui.js calls it every frame
 const GATE=[1,0.25,0];let hk=0,peekT=0,gate=null,uc=null;const stopped=()=>hk===2&&!peekT;
 function fade(v,s){if(!gate)return;const t=ctx.currentTime,g=gate.gain;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,s)}
 function freeze(){const c=ctx;fade(0,0.02);setTimeout(()=>{if(c&&c===ctx&&stopped()&&c.state==='running')c.suspend().catch(()=>{})},110)}
 function hold(k){if(k===hk)return;const was=hk;hk=k;clearTimeout(peekT);peekT=0;if(k===2)try{speechSynthesis.cancel()}catch(e){}if(!ctx)return;if(k===2){freeze();return}
  const up=()=>{fade(GATE[hk],0.05);const m=window.AH&&AH.menuMusic;if(m&&m.wake)m.wake()};if(was===2&&ctx.state!=='running')ctx.resume().then(up,()=>{});else up()}
 function peek(){if(hk!==2||!ctx)return;clearTimeout(peekT);peekT=setTimeout(()=>{peekT=0;if(hk===2)freeze()},2600);ctx.resume().then(()=>{if(hk===2&&peekT)fade(1,0.02)},()=>{})}
 // the menu's own ticks while everything else stands still
 function tick2(k){try{uc=uc||new (window.AudioContext||window.webkitAudioContext)();if(uc.state!=='running')uc.resume().catch(()=>{});const t=uc.currentTime+0.005,o=uc.createOscillator(),g=uc.createGain(),d=k?0.09:0.03;o.frequency.setValueAtTime(k?230:1250,t);o.frequency.exponentialRampToValueAtTime(k?120:950,t+d);
  g.gain.setValueAtTime((k?0.12:0.03)*mix.master,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(uc.destination);o.start(t);o.stop(t+d)}catch(e){}}
 // menu buttons: 0 a light tick, 1 a firmer switch. Only the master slider changes them
 function ui(k){if(stopped()&&enabled){tick2(k);return}if(!ctx||ctx.state!=='running'||!enabled)return;if(ear('meb',k?1:0.6,0,SFXpre))return;const t=ctx.currentTime+0.005,g=ctx.createGain();g.gain.value=k?0.5:0.3;g.connect(SFXpre);const v=0.94+Math.random()*0.12;
  noise(g,t,k?0.05:0.022,k?2600:3600,k?900:2400,1.4,k?0.7:0.6,'bandpass');tone(g,t,k?0.09:0.03,(k?230:1250)*v,(k?120:950)*v,k?0.6:0.25,'sine');if(k)noise(g,t+0.045,0.03,3200,1600,1.6,0.35,'bandpass');setTimeout(()=>g.disconnect(),400)}
 // a man on fire. Stand-in for recorded screams (pass one as b64): a strained, wavering voice through three vowel bands. Returns {stop,len}
 // recorded screams (snd/scream.js), kind 'burn' or 'shot'; keys scream_<kind>_<voice>. A man keeps his voice while it has a take not heard
 // in the last 25 s; otherwise the take unheard for longest plays, so nothing repeats quickly. No kind: the older made-up voice (civilians)
 const heard=new Map();function recScream(kind,voice){if(!kind)return null;const n=ctx.currentTime,all=[];for(const k in smp)if(k.startsWith('scream_'+kind))for(const b of smp[k])all.push({k,b,t:heard.has(b)?heard.get(b):-1e3+Math.random()*10});
  if(!all.length)return null;const old=q=>q.sort((a,b)=>a.t-b.t)[0],own=voice?all.filter(e=>e.k===voice&&n-e.t>25):[],e=own.length?old(own):old(all);heard.set(e.b,n);return e}
 function scream(p,pit,vol,b64,kind,voice){if(!ctx||ctx.state!=='running'||!enabled||!(vol>0))return null;
  // at most 3 screams at once; a running one is never cut by a new one
  const now0=ctx.currentTime;let ns0=0;for(const L of live)if(L.keep&&L.end>now0)ns0++;if(ns0>=3)return null;
  const b=bus(p,1.7*vol,170,0,false,true);if(!b)return null;b.keep=true;const t=b.t,o=ctx.createGain();o.connect(b.g);let len=2.5+Math.random()*1.5;const nodes=[];
  const stop=()=>{const n=ctx.currentTime;b.keep=false;b.end=Math.min(b.end||1e9,n+1.2);o.gain.cancelScheduledValues(n);o.gain.setTargetAtTime(0,n,0.25);for(const x of nodes)try{x.stop(n+1.2)}catch(e){}};
  if(b64){const go=B=>{const s=ctx.createBufferSource();s.buffer=B;s.playbackRate.value=pit;s.connect(o);s.start();nodes.push(s)};if(takes.has(b64)){const B=takes.get(b64);go(B);len=B.duration/pit}else{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);ctx.decodeAudioData(u.buffer,B=>{takes.set(b64,B);go(B)},()=>{});len=3}until(t+len+0.4);return {stop,len}}
  const rec=recScream(kind,voice);if(rec){const s=ctx.createBufferSource(),k=1+(pit-1)*0.4;s.buffer=rec.b;s.playbackRate.value=k;o.gain.value=rec.b.gn||1;s.connect(o);s.start(t);nodes.push(s);if(kind!=='burn')b.keep=false;len=rec.b.duration/k;until(t+len+0.4);return {stop,len,voice:rec.k}}
  until(t+len+0.4);
  const f=430*pit*(0.92+Math.random()*0.2),v=ctx.createOscillator(),w=ctx.createOscillator(),wg=ctx.createGain(),ns=ctx.createBufferSource(),ng=ctx.createGain(),sh=ctx.createWaveShaper();sh.curve=sat.curve;v.type='sawtooth';
  // contour: a sharp rise, a held wavering cry, a catch for breath, a second cry, then a falling, breaking tail
  const a1=len*0.42,a2=a1+0.12+Math.random()*0.1;
  v.frequency.setValueAtTime(f*0.75,t);v.frequency.linearRampToValueAtTime(f*1.35,t+0.12);v.frequency.linearRampToValueAtTime(f*1.18,t+a1);v.frequency.linearRampToValueAtTime(f*0.85,t+a2);
  v.frequency.linearRampToValueAtTime(f*1.3,t+a2+0.15);v.frequency.linearRampToValueAtTime(f*1.12,t+len*0.72);v.frequency.exponentialRampToValueAtTime(f*0.6,t+len);
  w.frequency.setValueAtTime(6+Math.random()*4,t);w.frequency.linearRampToValueAtTime(9+Math.random()*4,t+len);wg.gain.setValueAtTime(f*0.045,t);wg.gain.linearRampToValueAtTime(f*0.09,t+len);w.connect(wg);wg.connect(v.frequency);
  ns.buffer=noiseBuf;ns.loop=true;ng.gain.setValueAtTime(0.35,t);ng.gain.linearRampToValueAtTime(0.6,t+len);ns.connect(ng);ng.connect(sh);const vg=ctx.createGain();vg.gain.value=0.5;v.connect(vg);vg.connect(sh);for(const [q,a,k] of [[880,1,5],[1350,0.75,6],[2900,0.4,7]]){const z=ctx.createBiquadFilter(),y=ctx.createGain();z.type='bandpass';z.frequency.value=q*(0.94+pit*0.06);z.Q.value=k;y.gain.value=a*1.6;sh.connect(z);z.connect(y);y.connect(o)}
  const G=o.gain;G.setValueAtTime(0,t);G.linearRampToValueAtTime(1,t+0.05);G.setValueAtTime(1,t+a1-0.05);G.linearRampToValueAtTime(0.25,t+a1+0.05);G.setValueAtTime(0.25,t+a2-0.04);G.linearRampToValueAtTime(0.95,t+a2+0.06);
  G.setValueAtTime(0.9,t+len*0.65);G.linearRampToValueAtTime(0.45,t+len*0.85);G.exponentialRampToValueAtTime(0.001,t+len+0.3);for(const x of[v,w,ns]){x.start(t);x.stop(t+len+0.35);nodes.push(x)}
  setTimeout(()=>{try{o.disconnect()}catch(e){}},(len+1.5)*1000+(t-now0)*1000);return {stop,len}}
 // a man retching (Vietnam traps): two or three gagging heaves, a wet splash, a ragged breath. Returns its length
 function retch(p,vol){if(!ctx||ctx.state!=='running'||!enabled||!(vol>0))return 0;if(at('rea',p,1.2*vol,90))return 1.5;const b=bus(p,1.2*vol,90);if(!b)return 0;const g=b.g;let t=b.t;const n=2+(Math.random()*2|0),pit=0.85+Math.random()*0.3;
  for(let i=0;i<n;i++){const d=0.32+Math.random()*0.25;tone(g,t,d,140*pit,85*pit,0.32,'sawtooth');noise(g,t,d,700*pit,260,4,0.5,'bandpass');noise(g,t+d*0.5,d*0.6,1800,500,2,0.18,'bandpass');t+=d+0.18+Math.random()*0.25}
  noise(g,t,0.55,900,180,0.8,0.55,'lowpass');noise(g,t+0.05,0.35,2400,600,1.2,0.25,'bandpass');t+=0.7;for(let i=0;i<2;i++){noise(g,t,0.45,1100,700,1.5,0.12,'bandpass');t+=0.6}return t-b.t}
 // a body dropping onto stakes or a spring snapping: a dull thud with a wet crack
 function thud(p,vol){if(!ctx||ctx.state!=='running'||!enabled)return;if(at('thb',p,1.4*(vol||1),220))return;const b=bus(p,1.4*(vol||1),220);if(!b)return;const t=b.t;tone(b.g,t,0.22,95,40,0.7,'sine');noise(b.g,t,0.18,1600,300,1,0.6,'lowpass');noise(b.g,t+0.02,0.09,3200,1800,2,0.35,'bandpass')}
 function setListener(p,cam){listener={x:p.x,y:p.y,z:p.z,cam:cam||null};earTick()}
 // ---------- where a sound is (12-29) ----------
 // Left and right: the two ears. Behind you: the top end drops, as your own ears shade it; it comes back as you turn, on headphones and on speakers.
 // Above you: a little brighter. A house or a big wall in between: darker and quieter, less so if the sound can come over the roof.
 // Not for the player's own guns, crew or menu sounds. SFX.spatial=false gives the old sound back (for comparing).
 // Inside a house: uses A.inHouse(x,y,z) of rooms.js if it is there ({o: the house, open: torn open}, or null). Same house = clear, other side of its walls = muffled, a torn-open house = outside.
 const MONO=Math.SQRT2;let spatial=true,earT=0,earH=0,earHT=0,vfrom=null;const spots=new Set(),covers=new Map(),cSt={rays:0,hits:0,skipped:0};let cT=0,cN=0;
 function whereIs(p){const c=listener.cam;if(!p||!c||!c.matrixWorld)return {pan:0,back:0,up:0};const e=c.matrixWorld.elements,dx=p.x-listener.x,dy=p.y-listener.y,dz=p.z-listener.z,L=Math.hypot(dx,dy,dz)+2;
  const b=(dx*e[8]+dy*e[9]+dz*e[10])/L;return {pan:Math.max(-0.85,Math.min(0.85,0.85*(dx*e[0]+dy*e[1]+dz*e[2])/L)),back:b<=-0.15?0:Math.min(1,(b+0.15)/0.95),up:dy/L}}
 const shade=w=>-10*w.back+(w.up>0.2?Math.min(4,(w.up-0.2)*8):w.up<-0.2?Math.max(-3,(w.up+0.2)*6):0);
 function houseOf(x,y,z){const f=window.AH&&AH.inHouse,h=f?f(x,y,z):null;return h&&!h.open?h.o:0}
 // 0 = clear, 1 = solid buildings in the way. Looked up at 2.6 m or higher, so fences and sandbags don't count. Answers are kept for half a second per 5 m, at most 12 new looks per 0.1 s
 function cover(p){const G=window.AH;if(!spatial||!G||!G.wallHit||!listener.cam)return 0;const l=listener,d=Math.hypot(p.x-l.x,p.z-l.z);if(d<4||d>900)return 0;const now=performance.now(),k=Math.round(p.x/5)*8192+Math.round(p.z/5),o=covers.get(k);
  if(o&&now-o.t<500&&Math.abs(o.x-l.x)+Math.abs(o.z-l.z)<3){cSt.hits++;return o.v}
  if(now-cT>100){cT=now;cN=0}if(++cN>12){cSt.skipped++;return o?o.v:0}cSt.rays++;
  const H=G.H||(()=>-1e4),ly=Math.max(l.y,H(l.x,l.z)+2.6),py=Math.max(p.y,H(p.x,p.z)+2.6),near=d-3.5; // something within 3.5 m of the sound is what made it, not what hides it
  const on=(a,b)=>{const g=G.bigOnly;G.bigOnly=true;const t=G.wallHit(l.x,a,l.z,p.x,b,p.z);G.bigOnly=g;return t>=0&&t<near};
  let v=on(ly,py)?(on(ly+7,py+7)?1:0.6):0;const hp=houseOf(p.x,p.y,p.z);if(earH||hp)v=earH===hp?0:Math.max(v,earH&&hp?0.9:0.7);
  if(covers.size>600)covers.clear();covers.set(k,{t:now,x:l.x,z:l.z,v});return v}
 // nodes that place a sound: in -> shade -> left/right -> to. The panner is 3 dB quieter in the middle than a plain connection; every user multiplies by MONO for that
 function placed(p,to,cut){const w=whereIs(p),s=ctx.createBiquadFilter(),n=ctx.createStereoPanner();s.type='highshelf';s.frequency.value=cut||2500;s.gain.value=shade(w);s.channelCount=1;s.channelCountMode='explicit';n.pan.value=w.pan;s.connect(n);n.connect(to);
  return {in:s,out:n,p:{x:p.x,y:p.y,z:p.z},set(q){const v=whereIs(q||this.p),t=ctx.currentTime;n.pan.setTargetAtTime(v.pan,t,0.04);s.gain.setTargetAtTime(shade(v),t,0.05)}}}
 // sounds that are still going follow your head
 function earTick(){if(!ctx||!spatial)return;const now=performance.now();if(now-earHT>250){earHT=now;earH=houseOf(listener.x,listener.y,listener.z)}if(now-earT<60)return;earT=now;const t=ctx.currentTime+0.1;for(const b of live)if(b.spot&&b.end>t)b.spot.set();for(const s of spots)s.set();
  if(oth&&oth.spot&&oth.at){oth.spot.set(oth.at);if(now-(oth.cT||0)>300){oth.cT=now;oth.cov=cover(oth.at)}}}
 // who says the next line: from(man) just before it, from() to take it
 function from(p){if(p){vfrom=spatial&&ctx&&ctx.createStereoPanner&&listener.cam&&Number.isFinite(p.x)&&Number.isFinite(p.z)?{man:p,get x(){return p.x},get y(){return(Number.isFinite(p.y)?p.y:listener.y)+1.6},get z(){return p.z}}:null;return null}const v=vfrom;vfrom=null;return v}
 function dist(p){if(!p)return 0;const dx=p.x-listener.x,dy=p.y-listener.y,dz=p.z-listener.z;return Math.sqrt(dx*dx+dy*dy+dz*dz)}
 // a spatial bus: gain by distance, lowpass with distance, arrival delayed at 343 m/s for far sounds
 // own = a level from OWN: the player's own shot, always at full strength from the middle, wherever the camera is
 // rifles and machine guns of both sides: a friend's is clearly there but below an enemy's; the Garand and the Vietnam rifles are quieter recordings than the Mauser, so they are lifted to match
 let nearGun=false;const EVEN={garand:1.5,m16:1.4,ak47:1.4},FRIEND=0.9,FOE=1.25;
 const side=(man,gk)=>{const q=window.AH&&window.AH.player;return !man||man.own?1:(EVEN[gk]||1)*(q&&man.team===q.team?FRIEND:FOE)};
 const gunBus=(p,vol,own,foot)=>{nearGun=true;try{return bus(p,vol,900,own,foot)}finally{nearGun=false}};
 // inside a plane: sounds from further away than d metres come through at k of their level
 let airK=1,airD=0;function air(k,d){airK=k;airD=d||0}
 function atMe(p){const P=window.AH&&AH.player,q=P&&P.pos;if(!q||!p)return !p;const x=p.x-q.x,y=p.y-q.y,z=p.z-q.z;return x*x+y*y+z*z<64}
 function bus(p,vol,maxD,own,foot,man){
  const d=own?0:dist(p);if(own)vol*=own*mix.guns*1.25;else if(airK<1&&d>airD)vol*=airK;if(!(d<=(maxD||1600)))return null; // also drops a sound with a broken position
  const now=ctx.currentTime,sp=spatial&&!own&&p&&!!listener.cam&&!!ctx.createStereoPanner,R=!sp||man?45:maxD?Math.max(10,Math.min(45,maxD/9)):60,cv=sp?cover(p):0,loud=vol/(1+d/R)*(sp&&maxD?Math.min(1,(maxD-d)/(0.3*maxD)):1)*(1-(man?0.3:0.45)*cv);if(!Number.isFinite(loud)||!own&&(nsrc>SRCHARD||nsrc>SRCSOFT&&loud<(nearGun&&d<90?0.05:0.5)))return null;
  // a voice is busy only while it sounds; when all are busy the quietest one gives way, so near guns are never the ones dropped
  for(const L of[live,mine])for(let i=L.length-1;i>=0;i--)if(L[i].end<now){L[i].out.disconnect();L[i].send&&L[i].send.disconnect();L.splice(i,1)}
  // the player's own sounds have a list of their own: never dropped, and they never push the battle out. Past 24 the oldest tail fades
  if(own){if(mine.length>=24){const v=mine.shift(),n=v.g.gain;n.cancelScheduledValues(now);n.setTargetAtTime(0,now,0.03);setTimeout(()=>{v.out.disconnect();v.send&&v.send.disconnect()},250)}}
  else if(live.length>=MAXV){let q=-1;for(let i=0;i<live.length;i++)if(!live[i].keep&&(q<0||live[i].loud<live[q].loud))q=i;if(q<0)return null;const v=live[q];if(v.loud>=loud)return null;
   live.splice(q,1);v.g.gain.setTargetAtTime(0,now,0.012);setTimeout(()=>{v.out.disconnect();v.send&&v.send.disconnect()},120)}
  const g=ctx.createGain();g.gain.value=loud*(sp?MONO:1);const dark=1-0.8*cv;
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.max(500,16000/(1+d/70));
  const lp2=ctx.createBiquadFilter();lp2.type='lowpass';const f2=Math.max(380,20000/(1+d/55)*dark);lp2.frequency.value=man?Math.max(1800,Math.min(f2,cv?5500-3700*cv:f2)):cv?Math.min(f2,3800-2600*cv):f2;
  let spot=null;g.connect(lp);lp.connect(lp2);if(sp){spot=placed(p,master,Math.min(2500,Math.max(500,f2*0.4)));lp2.connect(spot.in)}else lp2.connect(foot==='clean'?footClean:foot?footOut:own?ownOut:master);
  // the echo is for shots and blasts: nothing that carries 220 m or less (reloads, steps, brass), no voices. Behind a wall it is muffled like the sound itself. A tank gun gets less, it is loud enough; so does the crowd in a street. Indoors your own shot is a bit duller too
  const inside=place==='room';if(own&&foot&&inside)lp.frequency.value=4500;
  let send=null;if(revIn&&!dry&&!man&&place!=='air'&&(own||!maxD||maxD>220)){const sg=send=ctx.createGain();sg.gain.value=(own?PLACE[place][1]*(foot?1:0.6):Math.min(1.2,0.18+d/500)*(place==='street'?0.75:1))/(sp?MONO:1);(cv>0.3?lp2:lp).connect(sg);sg.connect(revIn)}
  const delay=own||d<=60&&atMe(p)?0:d/343; // the speed of sound, from the first meter on; only what happens at the player himself is instant
  curB={g,t:now+delay+0.005,d,out:spot?spot.out:lp2,spot,send,loud,keep:!!own,end:now+delay+0.1};(own?mine:live).push(curB);return curB;
 }
 function until(t){if(curB&&t>curB.end)curB.end=t}
 function noise(dst,t,dur,f0,f1,q,vol,type){until(t+dur+0.1);
  const s=ctx.createBufferSource();s.buffer=noiseBuf;s.playbackRate.value=0.6+Math.random()*0.8;
  const f=ctx.createBiquadFilter();f.type=type||'lowpass';f.Q.value=q||0.7;
  f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.004);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(dst);s.start(t,Math.random()*1.2);s.stop(t+dur+0.05);
 }
 function tone(dst,t,dur,f0,f1,vol,type){until(t+dur+0.1);
  const o=ctx.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  const g=ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.003);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(dst);o.start(t);o.stop(t+dur+0.05);
 }
 function buf(dst,t,b,rate,vol){until(t+b.duration/rate+0.05);const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate;const g=ctx.createGain();g.gain.value=vol;s.connect(g);g.connect(dst);s.start(t)}
 function blast(dst,t,rate,vol){buf(dst,t,blastBuf,rate,vol)}
 // inharmonic ring of a struck steel plate (free-plate mode ratios), each mode with its own decay
 function plate(dst,t,f,dur,vol,ratios){for(const [m,v,dd] of (ratios||[[1,1,1],[1.47,0.6,0.7],[2.61,0.35,0.45]]))tone(dst,t,dur*dd,f*m,f*m*0.992,vol*v,'sine')}
 const ENGDIE=1.5,GUNV=0.6,MGV=0.55,HEV=1.3,ENGV=1.9,RIFV=1,GARV=0.45,KARV=0.75,PINGV=0.5,TURV=1.5,TRKV=1.9; // levels of the recorded sounds
 const OWN={can:1.15,mg:4,rif:5.5,kar:3,gar:3,m16:3,ak:2.7,hmg:3.6,rkt:0.95,tick:1,fmg:8.5,fm42:6,fm60:5.5,lau:1.1,fl:1.1}; // how far the player's own weapons sit above the level above
 // Gun voice: calibre sets weight, muzzle velocity sets the supersonic crack.
 function cannon(p,cal,mv,first){
  if(!ctx||!enabled)return;const TG=smp.tg_s75_b&&cal>25,OL=cal<60?.8:cal<=78?(mv>=720?1.05:.95):cal<=95?1.2:1.35;const b=bus(p,first?1.6:1.3,0,first&&(TG?OL:OWN.can),first&&TG?'clean':undefined);if(!b)return;if(first)punch(0.3,0.4,0.28,0.22);const t=b.t,g=b.g;
  const w=Math.min(1,cal/120), hv=Math.min(1,Math.max(0,(mv-500)/450)), rate=Math.min(2.4,Math.max(0.6,75/Math.max(30,cal)));
  if(cal<=25){ // 20mm autocannon: short dry bang
   const q=pickOf('a20');if(q){buf(g,t,q,0.97+Math.random()*0.06,q.gn||1);return}
   blast(g,t,3.2,0.9);noise(g,t,0.08,5000,800,1,0.6,'lowpass');noise(g,t,0.05,700,200,1,0.4,'lowpass');return}
  {const F=cal<60?'small':cal<=78?(mv>=720?'l75':'s75'):cal<=95?'g88':'big',nr=sample('tg_'+F+'_b');if(nr){
   // near, middle and far recording, blended by distance (equal power), no hard step
   const d=b.d,st=(x,lo,hi)=>{const k=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return k},k1=first?0:st(d,60,260),k2=first?0:st(d,380,800),lv={small:.6,s75:.78,l75:.9,g88:1,big:1.2}[F]*1.25,rr=0.985+Math.random()*0.03;
   const nv=Math.cos(k1*Math.PI/2),fv=Math.sin(k2*Math.PI/2),m=Math.sin(k1*Math.PI/2)*Math.cos(k2*Math.PI/2);
   const ec=F==='g88'&&(first||nv>.25)&&pickOf('tg_echo');if(ec)buf(g,t+0.05,ec,0.97+Math.random()*0.06,first?ec.gn:ec.gn*lv*nv); // 88: a long echo rolls away after a close shot
   if(first){buf(g,t,nr,rr,1);noise(g,t+0.35,0.12,2200,1200,8,0.12,'bandpass')}
   else{if(nv>.02)buf(g,t,nr,rr,lv*nv);if(m>.02)buf(g,t,sample('tg_'+F+'_m'),rr,lv*1.05*m);if(fv>.02)buf(g,t,sample('tg_'+F+'_f'),rr,lv*1.5*fv)}
   return}}
  const rec=sample(b.d>450?'far':'cannon');
  if(rec){buf(g,t,rec,Math.min(1.35,Math.max(0.78,1.25-w*0.5))*(0.97+Math.random()*0.06),GUNV);
   if(b.d<=450&&hv>0.05){buf(g,t,nBuf,1.3-hv*0.5,0.2+hv*0.3);noise(g,t,0.05,9000,3500,2,0.15+hv*0.3,'highpass')}
   if(first){noise(g,t+0.35,0.12,2200,1200,8,0.25,'bandpass');plate(g,t+0.36,410,0.3,0.1,[[1,1,1],[2.32,0.5,0.6]])}return}
  blast(g,t,rate*(0.96+Math.random()*0.08),1.15);              // the pressure pulse itself: instant front, 5-13 ms positive phase
  tone(g,t,0.35+w*0.45,58-w*16,32,0.4+w*0.25,'sine');          // chest weight, barely gliding (a big sweep sounds like a synth)
  noise(g,t,0.16+w*0.16,4200-w*1800,320,0.8,0.8,'lowpass');    // bright gas burst, gone in ~40-80 ms (-20 dB)
  noise(g,t+0.006,0.8+w*0.9,700-w*250,55,0.7,0.42,'lowpass');  // dark body that the echo carries
  if(b.d<120&&sat){const pg=ctx.createGain();pg.gain.value=0.5+w*0.4;pg.connect(sat);blast(pg,t,rate*1.4,1.0);noise(pg,t,0.06,6000,400,0.7,0.7,'lowpass')} // close-up punch
  if(hv>0.05){buf(g,t,nBuf,1.3-hv*0.5,0.35+hv*0.45);noise(g,t,0.05,9000,3500,2,0.32+hv*0.55,'highpass');noise(g,t,0.012,12000,7000,1,0.25+hv*0.4,'highpass');tone(g,t,0.014,1700,900,0.1*hv,'square')} // HV crack: N-wave edge plus the same snap
  if(b.d>150)noise(g,t+0.05,1.6+w,700,60,0.5,0.25,'lowpass');    // rolling echo
  if(b.d>400){for(let i=0;i<3;i++)noise(g,t+0.22+i*(0.3+Math.random()*0.35),1.0+Math.random()*0.8,380-i*80,45,0.6,0.32*Math.pow(0.65,i),'lowpass')} // distant guns: a low boom, then terrain echoes rolling away
  if(first){noise(g,t+0.02,0.25,500,200,3,0.4,'bandpass');noise(g,t+0.35,0.12,2200,1200,8,0.25,'bandpass');plate(g,t+0.36,410,0.3,0.1,[[1,1,1],[2.32,0.5,0.6]])} // breech clank and the spent case ringing
 }
 // MG shot: a small Friedlander pulse (~2 ms positive phase), gas jet, receiver body and bolt clack, each shot a little different
 function mg(p,first,own,k,lv){if(!ctx||!enabled)return;const hv=k==='hmg',gk=k==='bar'?'bar':k==='mmg'||k==='m1919'?'m30':null,gr=gk&&real(gk,p?dist(p):0),b=bus(p,(first?0.5:0.6)*(hv?1.4:1)*(lv||1),hv?1400:900,own&&(own==='foot'?gr?OWNREAL[gk]:gk==='m30'?4.2:OWN.fmg:OWN.mg),own==='foot'&&(gr?'clean':true));if(!b)return;
  {const s=gr||(!gr&&gk==="m30"?null:sample(hv?'hmgb':k==='mg34'?'mg34':'mmg'));if(s){if(own==='foot')punch(...FOOT.m);else if(own)punch(0.33,0.42,hv?0.18:0.14,0.12);buf(b.g,b.t,s,0.96+Math.random()*0.08,MGV*(0.8+Math.random()*0.35)*(s.gn||1));if(hv)tone(b.g,b.t,0.16,95,42,0.12,'sine');return}}
  if(own==='foot')punch(...FOOT.m);else if(own)punch(0.33,0.42,0.14,0.12);const t=b.t,g=b.g,v=0.8+Math.random()*0.35,rec=sample('mg');if(rec){buf(g,t,rec,0.96+Math.random()*0.08,MGV*v*(gk==='m30'&&own!=='foot'?own?0.5:b.d>120?0.8:1.3:1));return}
  blast(g,t,3.8+Math.random()*0.8,0.6*v);noise(g,t,0.035,6000,900,0.8,0.5*v,'lowpass');noise(g,t+0.003,0.07,1300,280,1.4,0.3*v,'bandpass');
  if(b.d<40)noise(g,t+0.028+Math.random()*0.012,0.02,3400,2600,5,0.16,'bandpass')}
 // the rifle a man carries: M1 Garand for WWII Americans (the clip pings out after 8 shots), Mauser 98k for Germans, the general one for everyone else
 function rifle(p,man){const A=window.AH,ww2=man&&A.era!=='vn',vn=man&&A.era==='vn'&&!(man.team!=='GER'&&A.allies==='AUS')&&sample(man.team==='GER'?'ak47':'m16'),k=ww2&&man.team==='GER'&&A.axis!=='JPN'?'kar98':ww2&&man.team==='US'&&A.allies!=='UK'&&A.allies!=='SOV'?'garand':'rifle',last=k==='garand'&&!man.gk&&!man.np&&!man.snp&&!man._sn&&(man.clip=(man.clip||0)+1)%8===0,gk=man&&man.gk||(vn?(man.team==='GER'?'ak47':'m16'):k==='rifle'&&man?(A.era==='vn'?'enf':man.team==='GER'?'ari':A.allies==='SOV'?'mos':'enf'):k),gr=ctx&&enabled&&(man&&man.own&&gk==='ak47'&&pickOf('g_akown')||real(gk,p?dist(p):0));
  if(!ctx||!enabled)return;const me=man&&man.own,b=gunBus(p,me?0.62:0.35*side(man,gk),me&&(gr?OWNREAL[gk]:vn?man.team==='GER'?OWN.ak:OWN.m16:k==='garand'?OWN.gar:k==='kar98'?OWN.kar:OWN.rif),me&&(gr?'clean':true));if(!b)return;if(me)punch(...FOOT.r);if(b.d<14&&!(man&&man.own)&&Math.random()<0.4){casing(p);curB=b}if(gr){curB=b;buf(b.g,b.t,gr,0.97+Math.random()*0.06,gr.gn);if(last&&b.d<90){const g=sample('garand_ping');if(g)buf(b.g,b.t+0.12,g,1,PINGV)}return}if(vn){const r=man.team!=='GER'&&!man.own&&Math.random()<0.12&&sample('m16_burst')||vn;curB=b;buf(b.g,b.t,r,0.96+Math.random()*0.08,r.gn);return}const rec=sample(k)||sample('rifle');if(rec){buf(b.g,b.t,rec,(k==='rifle'?0.95:0.97)+Math.random()*0.06,k==='garand'?GARV:k==='kar98'?KARV:RIFV);if(last&&b.d<90){const g=sample('garand_ping');if(g)buf(b.g,b.t+0.12,g,1,PINGV)}return}blast(b.g,b.t,5+Math.random(),0.5);noise(b.g,b.t,0.1,3500,300,1,0.55,'lowpass')}
 // the machine gun a man fires, n shots left in his burst: MG 42 for WWII Germans, M60 for Vietnam Americans, as one sound per burst.
 // Everyone else and every tank gun use the shot-by-shot sounds above
 function infMg(p,man,n){const vn=window.AH.era==='vn',a=!ctx||!enabled||!man?null:!vn&&man.team==='GER'&&window.AH.axis!=='JPN'?real('mg42')||sample('mg42'):vn&&man.team==='US'?sample('m60_loop'):null;if(!a)return mg(p,n<=0,false,!vn&&man&&man.team==='US'&&!/^(UK|SOV)$/.test(window.AH.allies)?man.gunKind==='bar'&&sample('g_bar')?'bar':'m1919':undefined,side(man));
  const now=ctx.currentTime;if(man.mgEnd>now)return;const dur=Math.max(0.3,(n+1)*0.1);man.mgEnd=now+dur+0.04;const b=gunBus(p,0.6*side(man));if(!b)return;const g=b.g,t=b.t;
  if(!vn){buf(g,t,a,0.97+Math.random()*0.06,MGV*a.gn);if(dur>0.75){const r=real('mg42')||a;buf(g,t+0.52,r,0.97+Math.random()*0.06,MGV*r.gn)}return}
  until(t+dur+1.9);const s=ctx.createBufferSource(),e=ctx.createGain();s.buffer=a;s.loop=true;e.gain.setValueAtTime(MGV*a.gn,t);e.gain.setValueAtTime(MGV*a.gn,t+dur-0.03);e.gain.linearRampToValueAtTime(0,t+dur+0.05);s.connect(e);e.connect(g);s.start(t,Math.random()*a.duration*0.9);s.stop(t+dur+0.1);
  const r=sample('m60_burst');if(r){const q=ctx.createBufferSource(),h=ctx.createGain();q.buffer=r;h.gain.value=MGV*r.gn;q.connect(h);h.connect(g);q.start(t+dur-0.02,2.55)}} // the echo after the last shot
 // a machine gun in the player's own hands: the recorded burst runs as long as rounds go out, and stops with the last one
 // the MG 42 recording is a half-second burst with a long echo. Find a stretch of whole rounds in it (quiet moment to quiet moment, 20 rounds a second),
 // so a long burst keeps firing instead of going silent after ten rounds
 function burstLoop(b){if(b.lp)return b.lp;const sr=b.sampleRate,x=b.getChannelData(0),h=Math.round(sr*0.0025),n=Math.min(280,Math.floor(x.length/h)),e=[];for(let i=0;i<n;i++){let m=0;for(let j=i*h;j<(i+1)*h;j++)m+=Math.abs(x[j]);e.push(m/h)}
  const E=e.map((v,i)=>((e[i-1]||v)+v+(e[i+1]||v))/3),top=Math.max(...E);let end=n-1;while(end>0&&E[end]<top*0.3)end--;let q=1e9,A0=0,Z0=end;
  for(let a=16;a<96;a++)for(let k=4;k<=9;k++)for(let o=-2;o<=2;o++){const z=a+k*20+o;if(z>=end)continue;const v=E[a]+E[z]+Math.abs(o)*top*0.01-k*top*0.012;if(v<q){q=v;A0=a;Z0=z}}
  const c=b.numberOfChannels,out=ctx.createBuffer(c,Z0*h,sr),f=Math.round(sr*0.004);for(let k=0;k<c;k++){const s=b.getChannelData(k),d=out.getChannelData(k);d.set(s.subarray(0,Z0*h));for(let i=0;i<f;i++){const u=i/f;d[Z0*h-f+i]=s[Z0*h-f+i]*(1-u)+s[A0*h-f+i]*u}}
  return b.lp={b:out,a:A0*h/sr,z:Z0*h/sr}}
 // a flamethrower: one steady roar per tank, for as long as it is called (every step). Fades out by itself when nobody calls any more (released, empty, paused)
 let flB=null;const flames=new Map();
 function flameBuf(){if(flB&&flB.c===ctx)return flB.b;const a=smp.cook_jet;if(!a||!a.length)return null;const sr=ctx.sampleRate,x=Math.floor(sr*0.35),n=Math.floor(sr*1.7),o=Math.floor(sr*0.25),st=n-x,out=ctx.createBuffer(1,st*a.length,sr),d=out.getChannelData(0); // the steady middles of the recorded jets, joined into a ring
  a.forEach((b,k)=>{const s=b.getChannelData(0);let e=0;for(let i=0;i<n;i++)e+=(s[o+i]||0)**2;const g=0.18/(Math.sqrt(e/n)||1);for(let i=0;i<n;i++){const u=i<x?Math.sin(i/x*Math.PI/2):i>=st?Math.cos((i-st)/x*Math.PI/2):1;d[(k*st+i)%d.length]+=(s[o+i]||0)*u*g}});flB={b:out,c:ctx};return out}
 function flame(id,p,own){if(!ctx||ctx.state!=='running'||!enabled)return;const now=ctx.currentTime;let f=flames.get(id);
  if(!f||f.c!==ctx||f.end<now||f.own!==!!own){const r=flameBuf();if(!r)return;for(const[k,q]of flames)if(q.end<now||q.c!==ctx)flames.delete(k);dry=true;const b=bus(p,1.5,420,own&&OWN.fl);dry=false;if(!b)return;
   const s=ctx.createBufferSource(),e=ctx.createGain();s.buffer=r;s.loop=true;s.playbackRate.value=0.97+Math.random()*0.06;e.gain.setValueAtTime(0,now);e.gain.linearRampToValueAtTime(1,now+0.12);s.connect(e);e.connect(b.g);s.start(now,Math.random()*r.duration);f={s,e,b,own:!!own,c:ctx,t0:now,at:0,end:now+0.5};flames.set(id,f)}
  if(own)punch(0.4,0.5,0.15,0.25);if(now-f.at<0.05)return;f.at=now;const g=f.e.gain,h=now+0.22;if(now-f.t0>0.15){g.cancelScheduledValues(now);g.setValueAtTime(1,now);g.setValueAtTime(1,h);g.linearRampToValueAtTime(0,h+0.28)}
  f.end=h+0.28;f.b.end=f.end+0.1;f.b.keep=true;if(!own){const q=dist(p);f.b.loud=1.5/(1+q/45);f.b.g.gain.setTargetAtTime(f.b.loud,now,0.08)}try{f.s.stop(f.end+0.05)}catch(e){}}
 const M42=[.112,.16,.206,.249,.297,.353,.399,.445,.491,.541,.591,.639,.686,.732,.778,.83,.878,.924,.97];let m42T=null,m42I=0;
 function shot42(p,r){const b=bus(p,0.62,900,OWNREAL.mg42,'clean');if(!b)return;punch(...FOOT.m);const t=b.t,lv=MGV*(r.gn||1),seg=(at,off,len,v,fade)=>{const s=ctx.createBufferSource(),e=ctx.createGain(),q=e.gain;s.buffer=r;s.playbackRate.value=0.985+Math.random()*0.03;q.setValueAtTime(0,at);q.linearRampToValueAtTime(v,at+0.002);q.setValueAtTime(v,at+len-fade);q.linearRampToValueAtTime(0,at+len);s.connect(e);e.connect(b.g);s.start(at,off);s.stop(at+len+0.02);return {s,e,at}};
  if(m42T&&m42T.c===ctx){const g=m42T.e.gain;try{if(m42T.at>t)m42T.s.stop(t);else{g.cancelScheduledValues(t);g.setTargetAtTime(0,t,0.008);m42T.s.stop(t+0.05)}}catch(e){}}
  let i=Math.random()*M42.length|0;if(i===m42I)i=(i+1)%M42.length;m42I=i;seg(t,M42[i]-0.004,0.066,lv*(0.94+Math.random()*0.12),0.016);m42T=seg(t+0.05,1.36,0.9,lv*0.55,0.85);m42T.c=ctx;b.end=t+1.1}
 let hg=null;function handMg(p,k){if(k==='mg42'&&ctx&&enabled){const r=real(k);if(r)return shot42(p,r)}const gr=k==='mg42'&&real(k),r=gr||sample(k);if(!ctx||!enabled||!r)return mg(p,true,'foot');punch(...FOOT.m);const now=ctx.currentTime,hold=k==='mg42'?0.075:0.125;
  if(!hg||hg.c!==ctx||hg.k!==k||hg.end<now){const b=bus(p,0.62,900,gr?OWNREAL.mg42:k==='mg42'?OWN.fm42:OWN.fm60,gr?'clean':true);if(!b)return;const s=ctx.createBufferSource(),e=ctx.createGain();s.loop=true;if(k==='mg42'){const L=burstLoop(r);s.buffer=L.b;s.loopStart=L.a;s.loopEnd=L.z}else s.buffer=r;const lv=MGV*(r.gn||1);e.gain.setValueAtTime(0,now);e.gain.linearRampToValueAtTime(lv,now+0.002);s.connect(e);e.connect(b.g);s.start(now);hg={s,e,k,b,lv,c:ctx,t0:now,end:0}}
  const g=hg.e.gain;if(hg.t0<now){g.cancelScheduledValues(now);g.setValueAtTime(hg.lv,now)}g.setValueAtTime(hg.lv,now+hold);g.linearRampToValueAtTime(0,now+hold+0.06);hg.end=now+hold+0.06;hg.b.end=hg.end+0.1;try{hg.s.stop(hg.end+0.05)}catch(e){}} // stopped by the audio clock: a timer could cut a burst when the page stutters
 // small dry ticks for the shooter: 1 hit, 2 kill, 3 head
 // 12-30: two sounds only, Kevin's picks: a hit on cloth (one for close, one past HITFAR metres) and a bullet on steel for the head. A kill has no sound of its own.
 // Each one is a real recording; speed (3% either way) and volume (1 dB either way) change a little every time. The ticks below only play if the recordings are missing
 const HITFAR=60,HITV={hitNear:0.72,hitFar:0.72,steel:0.5};
 function hitTick(n,d){if(!ctx||!enabled)return;dry=true;const b=bus(null,1,900,OWN.tick);dry=false;if(!b)return;const g=b.g,t=b.t;
  const hk=n===3?'steel':d>HITFAR?'hitFar':'hitNear',hr=sample(hk);if(hr){buf(g,t,hr,0.97+Math.random()*0.06,HITV[hk]*Math.pow(10,(Math.random()*2-1)/20));return}
  tone(g,t,0.045,n===3?2600:1900,n===3?2200:1300,0.5,'triangle');noise(g,t,0.02,5200,3200,2,0.4,'bandpass');if(n>1){tone(g,t+0.055,0.07,n===3?2100:1250,n===3?1500:800,0.55,'triangle');noise(g,t+0.055,0.03,3000,1600,2,0.35,'bandpass')}}
 let casT=0;function casing(p){if(!ctx||ctx.currentTime<casT)return;casT=ctx.currentTime+0.25;clip('casing',p,1.2,40)}
 // the player's turret motor: f = how fast it turns, 0 to 1. Goes quiet by itself when nobody calls (pause menu)
 let tm=null,tmT=0;function turret(f,heavy){if(!ctx||ctx.state!=='running'||!enabled)return;const t=ctx.currentTime;if(t<tmT&&t>tmT-1)return;tmT=t+0.08;const k=heavy?'turret_heavy':'turret_electric';if(tm&&(tm.c!==ctx||tm.k!==k||!smp[k])){try{tm.s.stop()}catch(e){}tm.g.disconnect();tm=null}
  const on=f>0.12;if(!tm){const r=on&&sample(k);if(!r)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=r;s.loop=true;g.gain.value=0;s.connect(g);g.connect(loops);s.start(0,Math.random()*r.duration);tm={s,g,k,c:ctx,t0:0,off:t}}
  if(on){if(!tm.t0)tm.t0=t;tm.off=t}else if(tm.t0&&t-tm.off>0.12){if(tm.off-tm.t0>0.9){const r=sample('turret_stop');if(r){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=r;g.gain.value=TURV*0.6;s.connect(g);g.connect(loops);s.onended=()=>g.disconnect();s.start()}}tm.t0=0}
  const G=tm.g.gain;G.cancelScheduledValues(t);G.setTargetAtTime(on?TURV*(0.45+0.55*Math.min(1,f)):0,t,on?0.07:0.05);G.setTargetAtTime(0,t+0.3,0.08);tm.s.playbackRate.setTargetAtTime(0.82+0.2*Math.min(1,f),t,0.1)}
 // penetration: one heavy bang through the hull, the plate ringing low, then the spall rush; small variations each time
 function whiz(p,m,v){if(!ctx||!enabled)return;const ck=m<4&&!(v<343)&&smp.crack&&smp.crack.length,k=Math.max(0,1-m/14)*(ck?0.25:1),rec=k>0&&sample('whiz'),b=rec&&bus(p,1.7*k,60);if(b)buf(b.g,b.t,rec,0.9+Math.random()*0.2,1);if(ck){const c=pickOf('crack'),q=c&&bus(p,1.8,60);if(q)buf(q.g,q.t,c,0.95+Math.random()*0.1,c.gn||1)}}
 // ringing ears after a blast right beside you on foot (Settings, "Ringing ears"; saved as sel.ring). k: 0 to 1
 let rngT=0;function ringing(k){if(!ctx||ctx.state!=='running'||!enabled||!(k>0)||window.AH&&AH.sel&&AH.sel.ring===false)return;const t=ctx.currentTime;if(t<rngT)return;rngT=t+2.5;const L=2.5+3*k,g=ctx.createGain(),q=g.gain;q.setValueAtTime(0,t);q.linearRampToValueAtTime(0.2*k+0.06,t+0.08);q.setTargetAtTime(0,t+0.5,L/3.5);g.connect(ownOut);
  for(const [f,v] of[[5280,1],[7130,0.35],[5296,0.5]]){const o=ctx.createOscillator(),e=ctx.createGain();o.frequency.value=f;e.gain.value=v;o.connect(e);e.connect(g);o.start(t);o.stop(t+L+1)}setTimeout(()=>g.disconnect(),(L+1.5)*1000);punch(0.3,0.4,0.5+0.8*k,1.1)}
 let splatT=0;function splat(p){if(!ctx||!enabled||ctx.currentTime<splatT)return;const rec=pickOf('bla')||sample('splat'),b=rec&&bus(p,1,160);if(b){splatT=ctx.currentTime+0.12;buf(b.g,b.t,rec,0.9+Math.random()*0.2,1)}}
 // the player's own shells: a cue for what they hit, the same strength at any range and at the moment of impact.
 // Close by, the real impact is loud anyway, so the cue steps back
 function own(kind,p){if(!ctx||ctx.state!=='running'||!enabled)return;const t=ctx.currentTime+0.005,g=ctx.createGain(),d=p&&kind!=='fly'?dist(p):0;curB=null;
  g.gain.value=(kind==='fly'?0.35:0.35+0.65*Math.min(1,d/150))*mix.guns*1.25;g.connect(ownOut);setTimeout(()=>g.disconnect(),2600);
  if(kind==='pen'&&!(ctx.currentTime-hitAt<0.02&&hitK==='track')){const r=bell();if(r){if(ctx.currentTime-hitAt<0.02&&hitB)hitB.g.gain.value=0;hitB=null;punch(0.45,0.55,0.3,0.2);buf(g,t,r,0.98+Math.random()*0.04,0.9*(r.gn||1));return}}
  if(kind==='pen'&&hitK==='track'&&ctx.currentTime-hitAt<0.02){const r=pickOf('trd');if(r){if(hitB)hitB.g.gain.value=0;hitB=null;punch(0.45,0.55,0.3,0.2);buf(g,t,r,0.98+Math.random()*0.04,r.gn||1);return}}
  if(kind==='pen'){steelRing(g,t,0.9);blast(g,t,1.1,0.8);noise(g,t,0.5,2600,140,0.7,0.9,'lowpass');tone(g,t,0.35,95,42,0.9,'sine');plate(g,t+0.01,210,0.6,0.3)}
  else if(kind==='ric'){noise(g,t,0.05,9000,3500,2,0.8,'highpass');tone(g,t,0.2,2000,1500,0.4,'triangle');plate(g,t,700+Math.random()*200,0.6,0.3);
   if(!smp.sh_ric||!smp.sh_ric.length){const f=2600+Math.random()*700;tone(g,t+0.06,1,f,f*0.28,0.28,'sine')}} // its whistle: whistleOff
  else if(kind==='he'){blast(g,t,0.7,0.7);noise(g,t,0.8,1100,70,0.7,0.9,'lowpass');tone(g,t,0.4,70,34,0.7,'sine')}
  else if(kind==='miss'){noise(g,t,0.32,750,90,0.7,0.9,'lowpass');tone(g,t,0.14,85,45,0.5,'sine')}
  else{noise(g,t+0.12,0.9,2600,500,1.4,0.5,'bandpass');const r=vary('sh_fly');if(r){const s=ctx.createBufferSource(),e=ctx.createGain(),q=Math.pow(Math.max(200,p||750)/750,0.15)*(0.97+Math.random()*0.06);s.buffer=r;s.playbackRate.setValueAtTime(q,t+0.1);s.playbackRate.setTargetAtTime(q*0.74,t+0.12,0.09);
   e.gain.setValueAtTime(0,t);e.gain.setValueAtTime(0,t+0.1);e.gain.linearRampToValueAtTime(0.16*(r.gn||1),t+0.15);e.gain.setTargetAtTime(0,t+0.17,0.28);s.connect(e);e.connect(g);s.start(t+0.1);s.stop(t+1.5)}else tone(g,t+0.12,0.9,1900,620,0.1,'sine')}} // the shell going out; p = its speed
 function steelRing(g,t,v){const r=sample('ping');if(r)buf(g,t,r,0.45,v);blast(g,t,1.5,0.6*v)}
 // the player's own tank is hit (Unreal's sounds, levels and times): k bell or track. The last ring gives way, everything else steps back for a third of a second
 let bellB=null,bellI=-1;function hullHit(k,duckIt){if(!ctx||!enabled)return;let r=null;if(k==='track')r=pickOf('trd')||sample('hit_track_0');else{let i=Math.random()*3|0;if(i===bellI)i=(i+1)%3;bellI=i;r=sample('hit_bell_'+i)}if(!r)return;
  if(bellB){const n=bellB.g.gain;n.cancelScheduledValues(ctx.currentTime);n.setTargetAtTime(0,ctx.currentTime,0.033)}dry=true;let b;try{b=bus(null,1,0,1.1)}finally{dry=false}if(!b)return;bellB=b;if(duckIt!==false)punch(0.35,0.35,0.35,0.18);buf(b.g,b.t,r,0.98+Math.random()*0.04,r.gn||1)}
 // the engine is knocked out: its loop sinks between 0.2 and 1.6 s while the recorded motor dies; repaired, it comes back within a second
 let engOff=null,engT=0,dyS=null;function engineDead(on,now){if(!ctx)return;const t=ctx.currentTime;engOff=on?1:0;engT=now?-9:t;if(dyS){const s=dyS;dyS=null;s.g.gain.setTargetAtTime(0,t,0.08);try{s.s.stop(t+0.4)}catch(e){}}
  const r=on&&!now&&sample('engine_dies');if(r){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=r;g.gain.value=ENGDIE*(r.gn||1);s.connect(g);g.connect(loops);s.start(t+0.6);s.onended=()=>g.disconnect();dyS={s,g}}}
 const engVol=()=>{if(engOff===null)return 1;const a=ctx.currentTime-engT;return engOff?1-Math.max(0,Math.min(1,(a-0.2)/1.4)):Math.min(1,Math.max(0,a))};
 let hitAt=-1,hitB=null,hitK='';function bell(){let i=Math.random()*3|0;if(i===bellI)i=(i+1)%3;bellI=i;return sample('hit_bell_'+i)}
 function pen(p){if(!ctx||!enabled)return;{const r=bell(),q=r&&bus(p,1.7);hitAt=ctx.currentTime;hitK='pen';hitB=q||null;if(q)buf(q.g,q.t,r,0.98+Math.random()*0.04,r.gn||1);if(r)return}const b=bus(p,1.7);if(!b)return;const v=Math.random()*0.15;
  blast(b.g,b.t,0.9+v,1.0);noise(b.g,b.t,0.9,3000,120,0.7,0.9,'lowpass');tone(b.g,b.t,0.3,60+v*20,38,0.6,'sine');
  steelRing(b.g,b.t,1);plate(b.g,b.t,190+v*120,0.5,0.32);noise(b.g,b.t,0.18,1800+v*900,900,6,0.5,'bandpass')}
 // Ricochet: metal clang, then the tumbling-shell whine that falls in pitch as it flies off (wobble = the shell tumbling).
 function ricochet(p,big,shell,own){if(!ctx||!enabled)return;const flew=ctx.state==='running'&&whistleOff(shell,p,own),b=bus(p,1.5,1800);if(!b)return;const t=b.t,g=b.g;
  {const rec=sample('ping');if(rec)buf(g,t,rec,0.45,1.1)}
  blast(g,t,5,0.3);noise(g,t,0.05,9000,3500,2,0.9,'highpass');tone(g,t,0.18,1900+Math.random()*400,1500,0.35,'triangle'); // clang
  plate(g,t,620+Math.random()*260,0.55,0.22); // armour plate ringing (free-plate mode ratios)
  if(flew)return;
  const near=2.2*Math.pow(1+b.d/14,-1.6);if(near<0.06)return; // the whine belongs to rounds that skip past you; from afar only the clang carries
  const dur=1.1+Math.random()*0.7;until(t+dur+0.1);const f0=(big?2300:3200)+Math.random()*900,f1=f0*(0.22+Math.random()*0.1);
  const out=ctx.createGain();out.gain.setValueAtTime(0.0001,t);out.gain.exponentialRampToValueAtTime(0.55*near,t+0.03);
  out.gain.setValueAtTime(0.55*near,t+dur*0.35);out.gain.exponentialRampToValueAtTime(0.0001,t+dur);out.connect(g);
  const lfo=ctx.createOscillator();lfo.frequency.setValueAtTime(18+Math.random()*14,t);lfo.frequency.linearRampToValueAtTime(9,t+dur);
  const lg=ctx.createGain();lg.gain.setValueAtTime(f0*0.035,t);lg.gain.linearRampToValueAtTime(f1*0.05,t+dur);lfo.connect(lg);
  for(const [det,vol,type] of [[1,0.55,'sine'],[1.007,0.35,'sine'],[2.01,0.12,'triangle']]){
   const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f0*det,t);o.frequency.exponentialRampToValueAtTime(f1*det,t+dur);lg.connect(o.frequency);
   const og=ctx.createGain();og.gain.value=vol;o.connect(og);og.connect(out);o.start(t);o.stop(t+dur+0.05)}
  // airy rush that follows the whine down
  const s=ctx.createBufferSource();s.buffer=noiseBuf;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=6;bp.frequency.setValueAtTime(f0,t);bp.frequency.exponentialRampToValueAtTime(f1,t+dur);
  const sg=ctx.createGain();sg.gain.value=0.35;s.connect(bp);bp.connect(sg);sg.connect(out);s.start(t,Math.random());s.stop(t+dur+0.05);
  lfo.start(t);lfo.stop(t+dur+0.05)}
 // small-arms hit on armour: a tick and a short inharmonic ring
 // It is one real recording, so it is left as it is: only volume (4 dB), timing (25 ms) and speed (2%) vary, and bus() adds distance and echo.
 // Hits that land almost together count as one, unless the new one is nearer
 let steelT=0,steelD=0;
 function ping(p){if(!ctx||!enabled)return;const st=sample('steel');if(st){const d=dist(p),n=ctx.currentTime;if(n-steelT<0.045&&d>=steelD-5)return;const b=bus(p,0.5,500);if(!b)return;steelT=n;steelD=d;buf(b.g,b.t+Math.random()*0.025,st,0.98+Math.random()*0.04,st.gn*Math.pow(10,(Math.random()*4-3)/20));return}
  const b=bus(p,0.5,500);if(!b)return;const rec=sample('ping');if(rec){buf(b.g,b.t,rec,0.95+Math.random()*0.15,0.8);return}const f=2400+Math.random()*2200;
  noise(b.g,b.t,0.012,9000,4000,1,0.25,'highpass');plate(b.g,b.t,f,0.12,0.2,[[1,1,1],[1.47,0.4,0.6]])}
 // ---- artillery and mortar shells from far off (snd/incoming.js) ----
 // the rush before one lands. lead: seconds until it hits p. Loud only when it lands close, silent past 130 m, and cut off by the hit. Two at most, and never two together: the nearer one is kept
 let rush=[];function shellIn(p,lead,kind){if(!ctx||ctx.state!=='running'||!enabled||nsrc>SRCHARD)return false;const r=sample(kind==='mor'?'inc_mrush':'inc_rush'),d=dist(p),k=Math.pow(Math.max(0,1-d/130),1.5);if(!r||!(k>0.03))return false;
  const n=ctx.currentTime,hit=n+Math.max(0,lead)+d/343;rush=rush.filter(q=>q.hit>n);const c=rush.find(q=>Math.abs(q.hit-hit)<0.5)||(rush.length>1&&rush.reduce((a,b)=>a.d>b.d?a:b));if(c){if(c.d<=d)return false;c.v.cut.setTargetAtTime(0,n,0.03);rush.splice(rush.indexOf(c),1)}
  const rate=0.96+Math.random()*0.08,L=r.duration/rate,t=Math.max(n+0.005,hit-L),v=voiceAt(r,t);v.s.playbackRate.value=rate;const V=INCV.rush*k*(kind==='mor'?0.45:1);v.g.setValueAtTime(0,n);v.g.setValueAtTime(0,t);v.g.linearRampToValueAtTime(V,t+0.04);if(v.pan)v.pan.value=panOf(p);v.s.start(t,Math.max(0,(t-(hit-L))*rate));rush.push({hit,d,v});return true}
 // the hit: a near recording blended into a far one with distance. Shells that reach you within 0.12 s count as one, and only four tails ring on, so a barrage stays clear. far: the real distance, when p has been pulled closer
 let hits=[];function shellHit(p,size,kind,far){if(!ctx||!enabled)return;if(!sample('inc_hit')){heBurst(p,size);return}const d=dist(p),D=far||d,n=ctx.currentTime;{const P=window.AH&&AH.player;if(P&&P.foot&&P.alive&&size>=0.7&&D<9+size*4)ringing(1-D/(9+size*4)*0.7)}
  const at=n+d/343;hits=hits.filter(h=>h.end>n);if(hits.some(h=>Math.abs(h.at-at)<0.12&&h.D<=D+5))return;const b=bus(p,1.3+size*0.6);if(!b)return;
  while(hits.length>3){const o=hits.shift();o.g.gain.setTargetAtTime(0,Math.max(n,at-0.05),0.12)}
  const g=ctx.createGain();g.connect(b.g);curB=b;const near=Math.sqrt(Math.max(0,Math.min(1,(260-D)/200))),mid=Math.sqrt(Math.max(0,Math.min(1,(D-40)/160)))*Math.sqrt(Math.max(0,Math.min(1,(700-D)/350))),away=Math.sqrt(Math.max(0,Math.min(1,(D-350)/350))),rt=0.95+Math.random()*0.1;
  for(const [k,v] of[[kind==='mor'?'inc_mor':'inc_hit',near*INCV.near],['inc_mid',mid*INCV.mid],['inc_far',away*INCV.far]]){const r=v>0.02&&sample(k);if(r)buf(g,b.t,r,rt,v)}
  hits.push({at,D,g,end:at+5})}
 const INCV={rush:0.85,near:1.35,mid:1.35,far:1.5};
 function heBurst(p,size,nade){if(!ctx||!enabled)return;{const P=window.AH&&AH.player,d=P&&P.foot&&P.alive&&(nade||size>=0.7)?dist(p):99,R=nade?(nade<20000?0:7):9+size*4;if(d<R)ringing(1-d/R*0.7)}const b=bus(p,(1.3+size*0.6)*(nade?0.5:1));if(!b)return;if(nade&&nade<20000){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=nade;f.connect(b.g);b.g=f} // blast pulse, dull whump, earth thrown up
  const rec=sample(b.d>450?'far':'blast');if(rec){buf(b.g,b.t,rec,Math.max(0.75,1.3-size*0.22)*(0.95+Math.random()*0.1),HEV);const dr=b.d<160&&sample('dirt');if(dr)buf(b.g,b.t+0.5,dr,1,1.2);if(size>1.2)noise(b.g,b.t+0.08,2.2,400,40,0.5,0.6,'lowpass');return}
  blast(b.g,b.t,Math.max(0.5,1.1-size*0.25),1.1);noise(b.g,b.t,0.5+size*0.5,200,40,1.1,0.8,'lowpass');noise(b.g,b.t,0.7+size*1.3,1100-size*400,60,0.6,0.9,'lowpass');
  if(size>1.2)noise(b.g,b.t+0.08,2.2,400,40,0.5,0.6,'lowpass')}
 function trackHit(p){if(!ctx||!enabled)return;hitAt=ctx.currentTime;hitK='track';hitB=null;const b=bus(p,1.2);if(!b)return;{const r=pickOf('trd');if(r){hitB=b;buf(b.g,b.t,r,0.98+Math.random()*0.04,r.gn||1);return}}
  blast(b.g,b.t,2.2,0.6);noise(b.g,b.t,0.35,2200,300,4,0.8,'bandpass');plate(b.g,b.t,330,0.35,0.3);noise(b.g,b.t+0.12,0.25,1500,400,5,0.5,'bandpass')}
 function divot(p){if(!ctx||!enabled)return;const b=bus(p,0.8,700);if(!b)return;const rec=sample('dirt');if(rec)buf(b.g,b.t,rec,1.1,1);noise(b.g,b.t,0.4,900,80,0.6,0.8,'lowpass')}
 function crumble(p){if(!ctx||!enabled)return;if(at('hod',p,1.6))return;const b=bus(p,1.6);if(!b)return;
  noise(b.g,b.t,2.4,900,50,0.5,1.0,'lowpass');for(let i=0;i<6;i++)noise(b.g,b.t+0.2+i*0.25*Math.random()*2,0.3,1200,200,3,0.5,'bandpass');
  noise(b.g,b.t,1.2,160,35,1.2,0.9,'lowpass')}
 // a falling landmark: 0 stone cracking under load, 1 it breaks away, 2 a piece lands, 3 the bell lands
 // mat: 'steel' groans and clangs, 'wood' cracks like timber
 function tower(p,k,mat){if(!ctx||!enabled)return;
  if(mat==='steel'){if(k<2?at('sta',p,1.3,1500,4):at('trf',p,2,1500,0.5))return}
  else if(mat==='wood'){if(k===0?at('ckc',p,1.3,1500,4):k===1?at('wda',p,1.6,1500,4):at('cka',p,1.2,1500,0.6))return}
  else if(k<2?at('ckc',p,1.3,1500,4):at('cka',p,2,1500,0.4)){if(k===3)at('bel',p,2,1500,1,0.12);return}
  const b=bus(p,k?2:1.3,1500);if(!b)return;const g=b.g,t=b.t;
  if(mat==='steel'){if(k<2){for(let i=0;i<4;i++){const f=90+Math.random()*120;tone(g,t+i*0.35+Math.random()*0.2,0.9,f,f*(0.7+Math.random()*0.7),0.3,'sawtooth')}for(let i=0;i<3;i++)plate(g,t+Math.random()*1.2,200+Math.random()*200,0.25,0.5)}
   else for(let i=0;i<6;i++)plate(g,t+i*0.14*(1+Math.random()),130+Math.random()*260,0.5/(1+i*0.3),0.9)}
  else if(mat==='wood')for(let i=0;i<(k<2?6:12);i++)noise(g,t+Math.random()*(k<2?1.3:0.9),0.09,2600,800,4,0.7,'bandpass');
  if(k<2){for(let i=0;i<7;i++)noise(g,t+Math.random()*1.4,0.12,2200,500,3,0.6,'bandpass');noise(g,t,1.8,140,50,1,0.9,'lowpass');if(k)noise(g,t,3.2,700,60,0.6,0.9,'lowpass');return}
  tone(g,t,0.9,62,26,1.0,'sine');noise(g,t,3,1100,50,0.5,1.1,'lowpass');for(let i=0;i<8;i++)noise(g,t+0.1+Math.random()*1.6,0.25,1500,250,3,0.5,'bandpass');
  if(k===3)for(const [w,m] of[[0,1],[0.55,0.5],[0.9,0.3]])for(const [f,v,d] of[[196,0.5,3],[392,0.35,2.4],[466,0.3,1.8],[587,0.2,1.3],[784,0.15,0.9]])tone(g,t+w,d,f,f*0.995,v*m,'sine')}
 function tree(p){if(!ctx||!enabled)return;if(at('tec',p,0.7,400,0.35))return;dry=true;const b=bus(p,0.7,400);dry=false;if(!b)return;
  for(let i=0;i<4;i++)noise(b.g,b.t+i*0.06,0.08,3000,900,4,0.6,'bandpass');noise(b.g,b.t+0.5,0.6,600,80,0.5,0.7,'lowpass')}
 function wall(p){if(!ctx||!enabled)return;const b=bus(p,1.0,600);if(!b)return;noise(b.g,b.t,0.9,1400,90,0.7,1.0,'lowpass');noise(b.g,b.t,0.2,2500,600,3,0.6,'bandpass')}
 // Main-gun reload heard from inside your own tank, timed to the reload: breech opens and the spent case rings on the floor,
 // the loader pulls a round from the rack and rams it, the breech block slams shut, then the ready click. Bigger gun = heavier, lower.
 // Returns a stop function (death, new match). mag: a clip-fed autocannon (Luchs 20 mm): magazine out, new one in, bolt charged.
 function loadSeq(sec,cal,mag){if(!ctx||!enabled||!(sec>0.8))return null;curB=null;const g=ctx.createGain();g.gain.value=1.7*mix.guns;g.connect(ownOut);
  const t=ctx.currentTime,T=sec,w=Math.min(1,Math.max(0,((cal||75)-37)/68)),lo=1-w*0.35; // w: 0 for 37 mm, 1 for 105 mm
  const at=x=>t+x;
  if(mag||cal<=25){
   noise(g,at(0.35),0.05,2600,1800,6,0.5,'bandpass');plate(g,at(0.36),900,0.12,0.12,[[1,1,1],[2.1,0.5,0.6]]); // magazine catch, empty mag out
   noise(g,at(Math.max(0.9,T*0.55)),0.14,900,500,4,0.35,'bandpass'); // the full one slides in
   noise(g,at(Math.max(1.0,T*0.6)),0.04,3000,2000,6,0.55,'bandpass');tone(g,at(Math.max(1.0,T*0.6)),0.06,240,150,0.18,'triangle'); // seated
   noise(g,at(T-0.35),0.12,1600,700,5,0.45,'bandpass');noise(g,at(T-0.18),0.04,3800,2500,6,0.55,'bandpass'); // bolt charged back and slams forward
  }else{
   // breech opens after the recoil: latch, the block drops, the case kicks out and rings across the floor
   noise(g,at(0.3),0.04,3200*lo,2200*lo,6,0.5,'bandpass');
   noise(g,at(0.34),0.16,900*lo,380*lo,4,0.45,'bandpass');tone(g,at(0.34),0.12,170*lo,95*lo,0.25,'triangle');
   const cf=(560-w*190),sc=sample('shell_case'),ld=sample('el_load'),sl=ld||sample('shell_load');if(sc)buf(g,at(0.42),sc,1.12-w*0.2,0.5*sc.gn);else{plate(g,at(0.5),cf,0.5,0.22,[[1,1,1],[2.32,0.55,0.6],[3.7,0.3,0.4]]);
   plate(g,at(0.74),cf*1.03,0.32,0.12,[[1,1,1],[2.32,0.5,0.5]]);plate(g,at(0.9),cf*0.98,0.2,0.06,[[1,1,1]]);noise(g,at(0.95),0.4,1800,900,3,0.08,'bandpass')} // bounces, then it rolls
   // the round comes out of the rack: a metal scrape and a grunt of effort carried in the body noise
   const pull=Math.max(1.3,T*0.38);noise(g,at(pull),0.32,1400*lo,700*lo,3,0.28,'bandpass');noise(g,at(pull+0.05),0.25,320,180,1.5,0.18,'lowpass');
   plate(g,at(pull+0.3),720*lo,0.12,0.05,[[1,1,1],[1.9,0.5,0.6]]);
   // ram: the round slides home and the case rim seats
   const ram=Math.max(pull+0.8,T*0.72);if(ld){const lr=1.08-w*0.16;buf(g,at(Math.max(0.5,T-0.3-1.31/lr)),ld,lr,0.85*ld.gn)}else if(sl)buf(g,at(Math.max(pull+0.6,T-0.55)),sl,1.08-w*0.16,0.85*sl.gn);else{noise(g,at(ram),0.22,700*lo,300*lo,2.5,0.32,'bandpass');
   noise(g,at(ram+0.22),0.08,420*lo,160,1.2,0.45,'lowpass');tone(g,at(ram+0.22),0.14,110*lo,62*lo,0.4,'sine')}
   // breech block slams shut, then the ready click
   const shut=Math.max(ram+0.45,T-0.32);if(!sl){noise(g,at(shut),0.05,2600*lo,1600*lo,5,0.55,'bandpass');tone(g,at(shut),0.16,150*lo,78*lo,0.5,'sine');
   plate(g,at(shut+0.005),480*lo,0.28,0.16,[[1,1,1],[1.47,0.6,0.7],[2.61,0.35,0.45]])}
   noise(g,at(Math.max(shut+0.2,T-0.06)),0.025,4200,3200,7,0.35,'bandpass');
  }
  let done=false;const stop=()=>{if(done)return;done=true;try{g.gain.cancelScheduledValues(ctx.currentTime);g.gain.setValueAtTime(g.gain.value,ctx.currentTime);g.gain.linearRampToValueAtTime(0,ctx.currentTime+0.05);setTimeout(()=>{try{g.disconnect()}catch(e){}},120)}catch(e){}};
  setTimeout(()=>{if(!done){done=true;try{g.disconnect()}catch(e){}}},(T+1.5)*1000);return stop}
 function reload(k){if(!ctx||!enabled)return;if(k==='fix'?ear('rata',1,3.1):ear('box_b',1,0.4))return;curB=null;const t=ctx.currentTime;noise(master,t,0.12,1500,500,5,0.35,'bandpass');noise(master,t+0.25,0.15,900,300,6,0.4,'bandpass')}
 function click(){if(!ctx)return;if(ctx.state==='running'&&enabled&&ear('clb',1,0.05))return;curB=null;tone(master,ctx.currentTime,0.03,1800,1500,0.15,'square')}
 // press camera: kind 'speed' (Speed Graphic: the big focal-plane curtain thunks, then the dark slide scrapes), 'leica' (soft cloth-shutter tick, knob wind),
 // 'nikon' (Nikon F: mirror slap and shutter, then the lever's ratchet as the film advances)
 const CAMV={me:1,other:1.1};let camG=null;const CAMSND={speed:'cam_press',leica:'cam_small',fed:'cam_small',nikon:'cam_viet'};
 function shutter(p,kind){if(!ctx||ctx.state!=='running'||!enabled)return;{const r=sample(CAMSND[kind]||'cam_viet');if(r){const me=dist(p)<1.5,was=nearGun;nearGun=true;let b;try{b=me?bus(p,CAMV.me,90,1):bus(p,CAMV.other,45)}finally{nearGun=was}if(!b)return; // real cameras, snd/camera.js
  const n=ctx.currentTime,g=ctx.createGain();g.connect(b.g);if(me){if(camG)camG.gain.setTargetAtTime(0,n,0.01);camG=g}curB=b;buf(g,b.t,r,0.98+Math.random()*0.04,r.gn);return}} // the next picture cuts off the film still winding from the last
  const b=bus(p,1.0,90);if(!b)return;const g=b.g;let t=b.t;
  if(kind==='speed'){noise(g,t,0.05,2600,700,1.2,0.75,'bandpass');tone(g,t,0.06,180,90,0.5,'triangle');noise(g,t+0.07,0.04,3800,1400,1.5,0.45,'bandpass');
   for(let i=0;i<5;i++)noise(g,t+0.45+i*0.07,0.05,1800+i*120,900,2,0.22,'bandpass')}
  else if(kind==='leica'){noise(g,t,0.025,5200,2600,2.5,0.5,'bandpass');noise(g,t+0.035,0.02,4200,2000,2.5,0.35,'bandpass');
   for(let i=0;i<7;i++)noise(g,t+0.4+i*0.055,0.018,6000,3500,4,0.18,'bandpass')}
  else{noise(g,t,0.03,3400,900,1.4,0.7,'bandpass');tone(g,t,0.04,260,120,0.35,'square');noise(g,t+0.045,0.03,4600,1800,2,0.5,'bandpass');
   for(let i=0;i<9;i++)noise(g,t+0.32+i*0.034,0.014,7000,4200,5,0.2,'bandpass')}}
 // Engine loop. One oscillator plays a whole 4-stroke cycle (two crank turns) as a custom wave: one exhaust pulse per
 // cylinder at its firing slot, with the engine's own bank unevenness, so firing rate = rpm/60*cyl/2 and the lope come out
 // as real harmonics. Slow noise wobbles pitch and level (cycle-to-cycle variation); combustion/fan noise is pulsed by the
 // same wave; gearbox mesh follows rpm, final-drive whine and track link clatter follow road speed.
 const ENG={ // cylinders, idle/governed rpm, exhaust resonance (Hz), bank unevenness, pitch jitter, knock
  v12:{cyl:12,idle:650,max:3000,res:150,un:0.05,jit:9,kn:0,lv:1.8},      // Maybach HL120/HL230 class: smooth, near-tonal
  v8:{cyl:8,idle:600,max:2600,res:95,un:0.22,jit:14,kn:0,lv:2.3},        // Ford GAA cross-plane V8: uneven banks, burble
  radial:{cyl:9,idle:800,max:2400,res:170,un:0.07,jit:10,kn:0,lv:1.9},   // Continental R975 9-cylinder radial: even, buzzy
  i6:{cyl:6,idle:600,max:3000,res:120,un:0.04,jit:12,kn:0,lv:2.3},       // inline six (light vehicles)
  diesel:{cyl:12,idle:550,max:2000,res:110,un:0.06,jit:18,kn:1,lv:1.8}}; // V-2 V12 diesel: knock on every firing
 const waves={},GEAR=[0.17,0.34,0.55,0.78,1.0];
 function engType(base){return base<=29?'v12':base<=31?'radial':base<=37?'v8':base<=44?'v8':'i6'}
 function cycleWave(type){if(waves[type])return waves[type];const E=ENG[type],N=2048,H=220,x=new Float32Array(N);let sd=11+E.cyl;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const V8B=[0,1,0,0,1,0,1,1],w=0.005;
  for(let c=0;c<E.cyl;c++){const bank=type==='v8'?V8B[c]:c%2,ph=(c+(bank?E.un*0.3:0)+(rnd()-0.5)*0.04)/E.cyl,a=1-(bank?E.un:0)+(rnd()-0.5)*0.14;
   for(let i=0;i<N;i++){let u=i/N-ph;u-=Math.floor(u);if(u<w*12){const q=u/w;x[i]+=a*q*Math.exp(1-q)-0.3*a*Math.exp(-((q-4)*(q-4))/4)}}}
  const re=new Float32Array(H),im=new Float32Array(H);for(let k=1;k<H;k++){let r=0,m=0;const wk=2*Math.PI*k/N;for(let i=0;i<N;i++){r+=x[i]*Math.cos(wk*i);m+=x[i]*Math.sin(wk*i)}re[k]=r/N;im[k]=m/N}
  return waves[type]=ctx.createPeriodicWave(re,im)}
 let clankW=null;function clankWave(){if(clankW)return clankW;const H=48,re=new Float32Array(H),im=new Float32Array(H);
  for(let k=1;k<H;k++){const a=1/0.1,wk=2*Math.PI*k;const den=a*a+wk*wk;re[k]=a/den;im[k]=wk/den} // one link strike per period, 10% decay
  return clankW=ctx.createPeriodicWave(re,im)}
 let eng=null,oth=null;
 function makeEngine(base,out,type,ger){const jp=type==='jeep'&&Math.random()<0.6&&sample('jeep_go'),ji=jp&&sample('jeep_idle');type=ENG[type]?type:engType(base);const E=ENG[type];
  const g=ctx.createGain();g.gain.value=0;
  const o=ctx.createOscillator();o.setPeriodicWave(cycleWave(type));o.frequency.value=E.idle/120;
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=400;lp.Q.value=0.5;
  const pk=ctx.createBiquadFilter();pk.type='peaking';pk.frequency.value=E.res;pk.Q.value=0.9;pk.gain.value=4;
  const og=ctx.createGain();og.gain.value=1;o.connect(og);og.connect(lp);lp.connect(pk);pk.connect(g);g.connect(out);
  // cycle-to-cycle variation: very slow noise into detune and level
  const js=ctx.createBufferSource();js.buffer=noiseBuf;js.loop=true;js.playbackRate.value=0.5;const jl=ctx.createBiquadFilter();jl.type='lowpass';jl.frequency.value=7;
  const jd=ctx.createGain();jd.gain.value=E.jit*6.5;const ja=ctx.createGain();ja.gain.value=0.55;js.connect(jl);jl.connect(jd);jd.connect(o.detune);jl.connect(ja);ja.connect(og.gain);
  // one looping noise source feeds combustion/fan, track and squeal bands
  const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;
  const cf=ctx.createBiquadFilter();cf.type='bandpass';cf.Q.value=0.5;cf.frequency.value=500;const cg=ctx.createGain();cg.gain.value=0.05;
  const cm=ctx.createGain();cm.gain.value=0.05;o.connect(cm);cm.connect(cg.gain);s.connect(cf);cf.connect(cg);cg.connect(g);
  const wh=ctx.createOscillator();wh.type='triangle';const whg=ctx.createGain();whg.gain.value=0;wh.connect(whg);whg.connect(out);   // final-drive whine (road speed)
  const gb=ctx.createOscillator();gb.type='sine';const gbg=ctx.createGain();gbg.gain.value=0;gb.connect(gbg);gbg.connect(out);        // gearbox mesh (engine rpm)
  const tf=ctx.createBiquadFilter();tf.type='bandpass';tf.frequency.value=1500;tf.Q.value=3;const tf2=ctx.createBiquadFilter();tf2.type='bandpass';tf2.frequency.value=420;tf2.Q.value=1.4;
  const tg=ctx.createGain();tg.gain.value=0;s.connect(tf);s.connect(tf2);tf.connect(tg);tf2.connect(tg);tg.connect(out);
  const c1=ctx.createOscillator(),c2=ctx.createOscillator();c1.setPeriodicWave(clankWave());c2.setPeriodicWave(clankWave());c1.frequency.value=c2.frequency.value=1; // left and right track
  const lg=ctx.createGain();lg.gain.value=0;c1.connect(lg);c2.connect(lg);lg.connect(tg.gain);
  const sf=ctx.createBiquadFilter();sf.type='bandpass';sf.frequency.value=2900;sf.Q.value=9;const sqg=ctx.createGain();sqg.gain.value=0;s.connect(sf);sf.connect(sqg);sqg.connect(out); // squeal
  const nodes=[o,js,s,wh,gb,c1,c2];
  // recorded engine: the loop is the motor itself, the synthesized tracks, squeal and whine stay on top
  const rb=jp||sample(ger?'engine_ger':'engine_us');let rs=null,rg=null,is=null,ig=null;if(ji){is=ctx.createBufferSource();is.buffer=ji;is.loop=true;ig=ctx.createGain();ig.gain.value=0;is.connect(ig);ig.connect(out);nodes.push(is)}if(rb){rs=ctx.createBufferSource();rs.buffer=rb;rs.loop=true;rs.playbackRate.value=0.72;rg=ctx.createGain();rg.gain.value=0;rs.connect(rg);rg.connect(out);nodes.push(rs)}
  nodes.forEach(n=>n.start());
  return {is,ig,jp:!!jp,rs,rg,g,o,lp,cf,cg,cm,wh,whg,gb,gbg,tg,lg,c1,c2,sqg,sf,E,type,base,vmax:base*0.32,gear:0,shift:-9,rpm:E.idle,nodes,out}}
 function setEngine(e,speedFrac,throttle,steer,vol){const t=ctx.currentTime,E=e.E,s=Math.max(0,Math.min(1,speedFrac)),th=Math.min(1,throttle||0);
  // gearbox: rpm climbs through each gear, drops on the upshift (with a short throttle lift)
  let gi=e.gear;if(gi<4&&s>GEAR[gi]*0.94){gi++;e.shift=t}else if(gi>0&&s<GEAR[gi-1]*0.6){gi--;e.shift=t}e.gear=gi;
  const inGear=Math.min(1.03,s/GEAR[gi]),lift=t-e.shift<0.22?0.25:1,load=th*lift;
  const rf=Math.min(1,Math.max(th*0.32*(gi===0?1:0.4),inGear*0.93)),rpm=E.idle+(E.max-E.idle)*rf;e.rpm=rpm;
  e.o.frequency.setTargetAtTime(rpm/120,t,0.07);
  e.lp.frequency.setTargetAtTime(260+rf*700+load*800,t,0.1);
  if(e.jp){const w=Math.min(1,rf*0.75+load*0.25),m=Math.max(0,Math.min(1,s*6+load*0.7));e.rs.playbackRate.setTargetAtTime(0.8+0.4*w,t,0.12);e.rg.gain.setTargetAtTime(m*(0.16+0.19*w)*ENGV*vol,t,0.15);if(e.is){e.is.playbackRate.setTargetAtTime(1+0.5*rf,t,0.12);e.ig.gain.setTargetAtTime((1-0.85*m)*0.3*ENGV*vol,t,0.15)}e.g.gain.value=0}
  else if(e.rs){const w=Math.min(1,rf*0.75+load*0.25);e.rs.playbackRate.setTargetAtTime(0.72+0.62*w,t,0.12);e.rg.gain.setTargetAtTime((0.35+0.4*w)*ENGV*vol,t,0.1);e.g.gain.value=0}
  else e.g.gain.setTargetAtTime((0.2+load*0.16+rf*0.06)*E.lv*vol,t,0.08);
  e.cf.frequency.setTargetAtTime(380+rf*900+E.kn*1600,t,0.15);e.cg.gain.setTargetAtTime(0.07+rf*0.05,t,0.15);e.cm.gain.setTargetAtTime(0.09+load*0.18+E.kn*0.1,t,0.1);
  const v=s*e.vmax;e.wh.frequency.setTargetAtTime(30+v*38,t,0.2);e.whg.gain.setTargetAtTime(Math.min(1,s*2.5)*0.014*vol,t,0.3);
  e.gb.frequency.setTargetAtTime(rpm/60*19,t,0.07);e.gbg.gain.setTargetAtTime((0.002+load*0.005)*(gi>0?1:0.5)*vol,t,0.15);
  // track: each link strikes the sprocket/road wheels at speed / link pitch (0.15 m), two tracks slightly out of step
  const lr=Math.max(0.5,v/0.15);e.c1.frequency.setTargetAtTime(lr,t,0.15);e.c2.frequency.setTargetAtTime(lr*1.017,t,0.15);
  const tr=!e.whl&&sample('tracks');if(tr&&!e.rt&&s>0.02){const r=ctx.createBufferSource(),f=ctx.createBiquadFilter(),h=ctx.createGain();r.buffer=tr;r.loop=true;f.type='highpass';f.frequency.value=600;h.gain.value=0;r.connect(f);f.connect(h);h.connect(e.out);r.start(0,Math.random()*tr.duration);e.nodes.push(r);e.rt=r;e.rtg=h}
  else if(e.rt&&!tr){try{e.rt.stop()}catch(x){}e.rtg.disconnect();e.nodes=e.nodes.filter(n=>n!==e.rt);e.rt=null}
  if(e.rt){e.rtg.gain.setTargetAtTime(Math.min(1,s*1.6)*TRKV*vol,t,0.2);e.rt.playbackRate.setTargetAtTime(0.72+s*0.5,t,0.2)}
  const tk=Math.min(1,s*1.6)*vol*(e.rt?0.6:1);e.lg.gain.setTargetAtTime(tk*0.075,t,0.2);e.tg.gain.setTargetAtTime(tk*0.075*0.14+s*0.012*vol,t,0.2);
  const turn=Math.min(1,Math.abs(steer||0))*Math.min(1,s*3+0.25);e.sqg.gain.setTargetAtTime(turn*0.035*vol*(0.88+0.12*Math.sin(t*7)),t,0.15);e.sf.frequency.setTargetAtTime(2600+Math.sin(t*1.7)*500,t,0.3)}
 function engineStart(base,type,ger,wh){engArgs=[base,type,ger,wh];if(!ctx||eng)return;eng=makeEngine(base,loops,type,ger);eng.whl=!!wh}
 function engineSet(speedFrac,throttle,steer){if(!eng)return;setEngine(eng,speedFrac,throttle,steer,engVol())}
 function engineStop(){engArgs=null;if(oth&&ctx)oth.out.gain.setTargetAtTime(0,ctx.currentTime,0.2);if(!eng)return;try{eng.nodes.forEach(n=>n.stop())}catch(e){}eng.g.disconnect();if(eng.rtg)eng.rtg.disconnect();if(eng.rg)eng.rg.disconnect();eng=null}
 // the nearest other moving tank, heard through distance (you hear it before you see it)
 function otherEngine(p,speedFrac,base,type,ger,wh){if(!ctx)return;if(!p){if(oth)oth.out.gain.setTargetAtTime(0,ctx.currentTime,0.4);return}
  const want=ENG[type]?type:engType(base||33);
  if(oth&&(oth.type!==want||oth.ger!==!!ger)){const o=oth;oth=null;o.out.gain.setTargetAtTime(0,ctx.currentTime,0.25);try{o.nodes.forEach(n=>n.stop(ctx.currentTime+1.6))}catch(e){}setTimeout(()=>{o.out.disconnect();o.flp.disconnect();if(o.spot)o.spot.out.disconnect()},1800)} // fade across, no hard cut
  if(!oth){const out=ctx.createGain();out.gain.value=0;const lp=ctx.createBiquadFilter();lp.type='lowpass';out.connect(lp);const sp=ctx.createStereoPanner&&placed(p,loops);lp.connect(sp?sp.in:loops);oth=makeEngine(base||33,out,want,ger);oth.spot=sp;oth.ger=!!ger;oth.flp=lp}
  oth.whl=!!wh;oth.vmax=(base||33)*0.32;const d=dist(p);oth.at=p;const cv=oth.cov||0;oth.out.gain.setTargetAtTime(1.1*(oth.spot?MONO:1)*(1-0.4*cv)/(1+d/25),ctx.currentTime,0.3);oth.flp.frequency.setTargetAtTime(Math.max(300,9000/(1+d/30)*(1-0.7*cv)),ctx.currentTime,0.3);setEngine(oth,speedFrac,0.6,0,1)}
 // ---- watchdog: if the browser's audio engine stops (suspended for good, frozen clock, broken or dead output), build a new one and carry on
 let wdT=-1,wdBad=0,wdNext=0,wdWait=5000,rebuilds=0;const wdBuf=new Float32Array(1024);
 function rebuild(why){const old=ctx,en=engArgs;rebuilds++;console.warn('[audio] restarted: '+why);
  ctx=null;live=[];mine=[];spots.clear();curB=null;pEnd=0;eng=oth=null;splatT=0;ducks={};nsrc=0;clankW=null;for(const k in waves)delete waves[k];
  for(const end of [...talking])try{end()}catch(e){}
  try{old.onstatechange=null;old.close().catch(()=>{})}catch(e){}
  resume();if(!ctx)return;setEnv(town,place);if(en)engineStart(...en)}
 function watch(){if(!ctx||document.hidden||hk===2){wdBad=0;wdT=-1;return}
  if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return; // sound isn't allowed before the first click
  let why='';if(ctx.state!=='running'){why='state '+ctx.state;if(ctx.state!=='closed')ctx.resume().catch(()=>{})}
  else if(ctx.currentTime===wdT)why='clock stopped';
  else if(tap){tap.getFloatTimeDomainData(wdBuf);let m=0;for(const x of wdBuf){if(!Number.isFinite(x)){m=NaN;break}const v=Math.abs(x);if(v>m)m=v}
   if(m!==m)why='bad output';else if(m<1e-7&&eng&&mix.master>0&&mix.engine>0)why='dead output'}
  wdT=ctx.currentTime;if(!why){wdBad=0;return}
  const now=performance.now();if(++wdBad>=4&&now>=wdNext){wdBad=0;wdNext=now+wdWait;wdWait=Math.min(60000,wdWait*2);rebuild(why)}}
 setInterval(()=>{try{watch()}catch(e){}},700);
 // one sound that fails is skipped; it never stops the game step or the sounds after it
 const safe=(n,f)=>(...a)=>{try{return f(...a)}catch(e){if(!safe[n]){safe[n]=1;console.warn('[audio] '+n,e)}return null}};
 const api={late,air,shellIn,shellHit,ringing,trap,hullHit,engineDead,hushVoices,from,cover,usePack,addPack,clip,hand,infMg,handMg,flame,hitTick,casing,turret,scream,sample,whiz,splat,retch,thud,init,resume,hold,peek,held:()=>hk,setMix,duck,crewDip,voice,own,flyby,moveShells,setListener,setEnv,otherEngine,cannon,mg,rifle,pen,ricochet,ping,heBurst,trackHit,divot,crumble,tower,tree,wall,reload,loadSeq,click,shutter,engineStart,engineSet,engineStop};for(const k in api)api[k]=safe(k,api[k]);
 return Object.defineProperties(api,Object.getOwnPropertyDescriptors({get spatial(){return spatial},set spatial(v){spatial=!!v},coverStats:cSt,get ctx(){return ctx},get ambOut(){return ambOut},get musOut(){return musOut},get menuOut(){return menuOut},get preOut(){return SFXpre},get ownOut(){return ownOut},get footOut(){return footOut},punch:safe('punch',punch),ui:safe('ui',ui),radio:safe('radio',radio),netDip:safe('netDip',netDip),netSet(n){if(NETS[n])netLv=n;return netLv},netLevels:NETS,evenGain,get health(){return {nsrc,live:live.length,own:mine.length,rebuilds,state:ctx&&ctx.state}},set enabled(v){enabled=v}}));
})();
