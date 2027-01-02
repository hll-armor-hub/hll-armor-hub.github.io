// Background battle ambience: bomber and transport formations, naval gunfire off Utah (and off Tobruk), airborne drops,
// desert fighter sweeps and Stuka dives, burning vehicles' black smoke on the North African horizon,
// gliders, distant artillery, flares and smoke columns beyond the map edge. Pure decoration: no damage,
// no collision, nothing the game reads. Far objects keep their direction and angular size but are drawn
// at a fixed radius inside the camera's far plane, with their own haze, so they never get clipped.
// All objects are pooled at init; update() allocates nothing. Own Web Audio voices on SFX.ctx.
window.AH=window.AH||{};
(function(A){
let S=null;const T=()=>window.THREE;
const CAPS={low:{air:6,para:28,ships:3,glide:2,cols:3,puffs:7,add:60,norm:80,rate:1.35},
 med:{air:9,para:60,ships:4,glide:3,cols:6,puffs:10,add:100,norm:130,rate:1},
 high:{air:12,para:90,ships:5,glide:4,cols:8,puffs:12,add:140,norm:180,rate:0.85}};
const rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v;

// ---------- geometry helpers (init only) ----------
function merge(parts){const pos=[],col=[];for(const p of parts){const g=p.g.index?p.g.toNonIndexed():p.g;const a=g.attributes.position.array;for(let i=0;i<a.length;i+=3){pos.push(a[i],a[i+1],a[i+2]);col.push(p.c[0],p.c[1],p.c[2])}p.g.dispose();if(g!==p.g)g.dispose()}
 const g=new (T().BufferGeometry)();g.setAttribute('position',new (T().Float32BufferAttribute)(pos,3));g.setAttribute('color',new (T().Float32BufferAttribute)(col,3));return g}
function box(w,h,d,x,y,z){const g=new (T().BoxGeometry)(w,h,d);g.translate(x||0,y||0,z||0);return g}
function cyl(r1,r2,len,seg,x,y,z){const g=new (T().CylinderGeometry)(r1,r2,len,seg,1);g.rotateX(Math.PI/2);g.translate(x||0,y||0,z||0);return g}
function planeGeo(){const k=[1,1,1],e=[0.8,0.8,0.8];return merge([ // twin-engine transport/bomber, nose toward +z
 {g:cyl(1.3,1.0,17,6,0,0,0),c:k},{g:cyl(0.2,1.3,3,6,0,0,10),c:k},{g:cyl(1.0,0.25,5,6,0,0.3,-11),c:k},
 {g:box(29,0.35,3.6,0,-0.3,1.6),c:k},{g:box(9,0.25,2.2,0,0.4,-12.2),c:k},{g:box(0.3,3.6,2.6,0,2,-12.4),c:k},
 {g:cyl(0.8,0.7,4,6,-5.4,-0.2,2.6),c:e},{g:cyl(0.8,0.7,4,6,5.4,-0.2,2.6),c:e}])}
function gliderGeo(){const k=[1,1,1];return merge([{g:box(1.8,1.9,12,0,0,0),c:k},{g:cyl(0.2,1.0,2,4,0,0,7),c:k},
 {g:box(25,0.3,2.6,0,0.9,1.2),c:k},{g:box(7,0.2,1.8,0,0.6,-6.6),c:k},{g:box(0.25,2.6,1.8,0,1.8,-6.6),c:k}])}
function shipGeo(){const k=[1,1,1],d=[0.78,0.78,0.8];return merge([ // a cruiser silhouette, bow toward +x
 {g:box(150,8,17,0,0,0),c:d},{g:box(14,6,10,82,-1,0),c:d},{g:box(26,7,12,18,7.5,0),c:k},{g:box(14,8,9,20,15,0),c:k},
 {g:box(10,5,8,-22,6.5,0),c:k},{g:new (T().CylinderGeometry)(2.6,2.6,9,6).translate(4,13,0),c:d},{g:new (T().CylinderGeometry)(2.6,2.6,9,6).translate(-6,12,0),c:d},
 {g:box(1,26,1,26,24,0),c:k},{g:box(9,3,7,48,5.5,0),c:k},{g:box(9,3,7,60,6.5,0),c:k},{g:box(9,3,7,-45,5.5,0),c:k},
 {g:box(16,0.8,1,55,6,0),c:k},{g:box(16,0.8,1,68,7,0),c:k},{g:box(16,0.8,1,-54,6,0),c:k}])}
function fighterGeo(){const k=[1,1,1],e=[0.75,0.75,0.75];return merge([ // single-engine fighter (desert air war), nose toward +z
 {g:cyl(0.75,0.55,8,6,0,0,0),c:k},{g:cyl(0.2,0.75,1.6,6,0,0,4.7),c:e},{g:cyl(0.55,0.15,3.4,6,0,0.15,-5.6),c:k},
 {g:box(11.5,0.22,2.1,0,-0.25,1.0),c:k},{g:box(4,0.15,1.2,0,0.15,-6.6),c:k},{g:box(0.18,1.8,1.4,0,0.95,-6.7),c:k},{g:box(0.9,0.55,1.6,0,0.75,0.6),c:e}])}
function stukaGeo(){const k=[1,1,1],e=[0.7,0.7,0.7];const wl=box(5.6,0.22,2.2,-2.6,0,0.8),wr=box(5.6,0.22,2.2,2.6,0,0.8);wl.rotateZ(-0.22);wr.rotateZ(0.22); // inverted gull wing, fixed spatted gear
 const ol=box(3.6,0.2,1.8,-6.4,1.1,0.8),or=box(3.6,0.2,1.8,6.4,1.1,0.8);ol.rotateZ(0.12);or.rotateZ(-0.12);
 return merge([{g:cyl(0.8,0.6,9,6,0,0,0),c:k},{g:cyl(0.25,0.8,1.4,6,0,0,5.1),c:e},{g:cyl(0.6,0.2,3,6,0,0.1,-5.8),c:k},{g:wl,c:k},{g:wr,c:k},{g:ol,c:k},{g:or,c:k},
  {g:box(4.6,0.15,1.3,0,0.2,-6.8),c:k},{g:box(0.18,2,1.5,0,1.1,-6.9),c:k},{g:box(1,0.7,3.4,0,0.85,0.2),c:e},{g:box(0.4,1.6,0.9,-1.7,-1.2,1.8),c:e},{g:box(0.4,1.6,0.9,1.7,-1.2,1.8),c:e}])}
function paraGeo(){const s=new (T().SphereGeometry)(3.6,8,3,0,Math.PI*2,0,Math.PI/2);s.scale(1,0.6,1);
 return merge([{g:s,c:[0.86,0.84,0.74]},{g:box(0.55,1.7,0.4,0,-6.2,0),c:[0.24,0.24,0.18]},{g:box(0.05,5,0.05,-1.6,-3.4,0).rotateZ(-0.25),c:[0.5,0.5,0.45]},{g:box(0.05,5,0.05,1.6,-3.4,0).rotateZ(0.25),c:[0.5,0.5,0.45]}])}

// billboards: one instanced quad per particle, sized in world units, faded by a per-instance alpha
function bbMesh(n,additive){const t=T();const q=new t.PlaneGeometry(1,1);const g=new t.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
 const P=new t.InstancedBufferAttribute(new Float32Array(n*3),3),C=new t.InstancedBufferAttribute(new Float32Array(n*4),4),Z=new t.InstancedBufferAttribute(new Float32Array(n*3),3);
 for(const a of[P,C,Z])a.setUsage(t.DynamicDrawUsage);g.setAttribute('iPos',P);g.setAttribute('iCol',C);g.setAttribute('iSz',Z);g.instanceCount=0;
 const m=new t.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:additive?t.AdditiveBlending:t.NormalBlending,uniforms:{uSoft:{value:additive?0.25:1}},
  vertexShader:'attribute vec3 iPos;attribute vec4 iCol;attribute vec3 iSz;varying vec2 vUv;varying vec4 vC;varying float vS;void main(){vUv=uv;vC=iCol;vS=iSz.z;vec4 mv=viewMatrix*vec4(iPos,1.0);mv.xy+=position.xy*iSz.xy;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float uSoft;varying vec2 vUv;varying vec4 vC;varying float vS;void main(){vec2 p=vUv*2.0-1.0;float r=length(p);float an=atan(p.y,p.x);float n=(sin(an*3.0+vS*5.0)*0.6+sin(an*5.0-vS*3.0)*0.4)*0.22*uSoft*r;float a=exp(-r*r*3.2)*clamp(1.0+n-(r>0.92?(r-0.92)*12.0:0.0),0.0,1.4);a*=vC.a;if(a<0.004)discard;gl_FragColor=vec4(vC.rgb,a);}'});
 const me=new t.Mesh(g,m);me.frustumCulled=false;me.renderOrder=additive?6:5;return {me,P:P.array,C:C.array,Z:Z.array,attrs:[P,C,Z],n,k:0}}
function inst(geo,n,col){const t=T();const m=new t.MeshBasicMaterial({vertexColors:true,fog:false});const me=new t.InstancedMesh(geo,m,n);me.frustumCulled=false;me.count=0;me.instanceMatrix.setUsage(t.DynamicDrawUsage);
 const c=new t.Color(col);for(let i=0;i<n;i++)me.setColorAt(i,c);return me}

// ---------- audio (own small voices, guarded) ----------
const AU={c:null,bus:null,noise:null,booms:0,bed:null};
function au(){const s=window.SFX;let c=null;try{c=s&&s.ctx}catch(e){c=null}if(!c||c.state!=='running')return null;
 if(AU.c!==c){AU.c=c;AU.jg=null;passes=0;AU.booms=0;AU.big=0;AU.bed=null;AU.rat=0;AU.sir=0;try{AU.bus=c.createGain();AU.bus.gain.value=0.58;const dst=SFX.ambOut||c.destination;AU.bus.connect(dst);{const sh=c.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*4.5)}sh.curve=cv;sh.oversample='2x';const pg=c.createGain();pg.gain.value=2.2;const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=170;const pk=c.createBiquadFilter();pk.type='peaking';pk.frequency.value=420;pk.Q.value=0.8;pk.gain.value=5;const og=c.createGain();og.gain.value=0.3;AU.bus.connect(pg);pg.connect(sh);sh.connect(hp);hp.connect(pk);pk.connect(og);og.connect(dst)}const n=c.sampleRate*3|0;AU.noise=c.createBuffer(1,n,c.sampleRate);const d=AU.noise.getChannelData(0);let b=0;for(let i=0;i<n;i++){b=0.992*b+0.09*(Math.random()*2-1);d[i]=b*2.2}}catch(e){AU.c=null;return null}}
 return c}
// where a far point lies across the listener: -1 left .. 1 right
function side(x,z){const c=S.camP,l=Math.hypot(x-c.x,z-c.z)||1;return cl(((x-c.x)*S.right[0]+(z-c.z)*S.right[1])/l,-1,1)*0.75}
function panned(c,p){if(!c.createStereoPanner||p===undefined)return AU.bus;const n=c.createStereoPanner();n.pan.value=p;n.connect(AU.bus);return n}
// far small arms: a machine gun's rattle or a few rifle cracks, dulled by distance
function rattle(p){const c=au();if(!c||AU.rat>3)return;
 if(!S.vn){const n=c.currentTime,big=n>(AU.fgt||0)&&Math.random()<0.25,r=SFX.sample(big?'sma':'smc');if(!r||!big&&Math.random()<0.55)return;if(big)AU.fgt=n+25;AU.rat=(AU.rat||0)+1;const o=recOut(c,p);play(c,r,n+0.05,rnd(0.95,1.05),rnd(0.5,1)*r.gn,rnd(2500,6000),o,()=>{AU.rat--;o!==AU.rec&&o.disconnect()});return}
 if(S.vn&&Math.random()<0.45){const rp=Math.random()<0.15,r=SFX.sample(rp?'rpg':'distant_gunfire');if(r){AU.rat=(AU.rat||0)+1;const o=recOut(c,p);play(c,r,c.currentTime+0.05,rnd(0.92,1.05),(rp?0.6:rnd(0.4,0.9))*r.gn*RATV,rnd(1100,2600),o,()=>{AU.rat--;o.disconnect()});return}}
 if(SFX.sample('mg')){AU.rat=(AU.rat||0)+1;const out=recOut(c,p),mg=Math.random()<0.65,n=mg?5+(Math.random()*14|0):1+(Math.random()*4|0),gap=rnd(0.055,0.11),v=rnd(0.35,1)*RATV,lp=rnd(900,2000);let x=c.currentTime+0.05;for(let i=0;i<n;i++){play(c,SFX.sample(mg?'mg':S.vn&&SFX.sample('ak47')?(i%2?'ak47':'m16'):'rifle')||SFX.sample('mg'),x,rnd(0.92,1),v*rnd(0.8,1),lp,out,i===n-1?()=>{AU.rat--;out.disconnect()}:null);x+=mg?gap:rnd(0.15,0.7)}return}
 try{AU.rat=(AU.rat||0)+1;const t=c.currentTime+0.05,mg=Math.random()<0.65,n=mg?5+(Math.random()*14|0):1+(Math.random()*4|0),gap=mg?rnd(0.055,0.11):0,src=c.createBufferSource();src.buffer=AU.noise;src.loop=true;src.playbackRate.value=2.2;
 const hp=c.createBiquadFilter(),lp=c.createBiquadFilter(),g=c.createGain(),out=panned(c,p),v=rnd(0.05,0.16);hp.type='highpass';hp.frequency.value=180;lp.type='lowpass';lp.frequency.value=rnd(500,1100);g.gain.setValueAtTime(0,t);let x=t;
 for(let i=0;i<n;i++){g.gain.setValueAtTime(v*rnd(0.7,1),x);g.gain.exponentialRampToValueAtTime(v*0.06,x+(mg?gap*0.8:0.12));x+=mg?gap:rnd(0.15,0.7)}g.gain.linearRampToValueAtTime(0.0001,x+0.2);
 src.connect(hp);hp.connect(lp);lp.connect(g);g.connect(out);src.start(t,Math.random());src.stop(x+0.3);src.onended=()=>{AU.rat--;try{g.disconnect();if(out!==AU.bus)out.disconnect()}catch(e){}}}catch(e){}}
function boom(d,big,pan,gun){const c=au();if(!c||AU.booms>=18)return;const vg=gun&&S.vn&&Math.random()<0.7&&SFX.sample(big?'artillery':Math.random()<0.5?'howitzer':'mortar'),inc=!gun&&SFX.sample('inc_far'),rec=vg||inc||SFX.sample('far');
 if(rec){AU.booms++;const out=recOut(c,pan),k=(big===2?0.95:big?0.75:0.5)*Math.max(0.42,Math.min(1,1700/(d+400)))*rnd(0.75,1);play(c,rec,c.currentTime+Math.min(d/343,2.6)+0.02,rnd(0.85,1.1)*(big===2?0.7:big?0.85:1),k*(inc&&rec===inc?INCF:FARV)*(rec.gn||1),Math.max(500,5000/(1+d/900)),out,()=>{AU.booms--;out.disconnect()});return}
 try{AU.booms++;const t=c.currentTime+Math.min(d/343,2.6)+0.02,huge=big===2,dur=(huge?4.6:big?3.2:2.2)+d/(huge?2200:3000);
 const pk=(huge?0.95:big?0.75:0.5)*Math.max(0.42,Math.min(1,1700/(d+400)))*rnd(0.75,1);
 const src=c.createBufferSource();src.buffer=AU.noise;src.playbackRate.value=rnd(0.5,0.85);const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.max(55,(huge?520:700)/(1+d/900));
 const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+0.03+d/40000);g.gain.exponentialRampToValueAtTime(pk*0.25,t+0.5);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
 const o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(huge?rnd(36,44):rnd(48,60),t);o.frequency.exponentialRampToValueAtTime(huge?22:28,t+(huge?1.6:0.9));const og=c.createGain();og.gain.setValueAtTime(0.0001,t);og.gain.exponentialRampToValueAtTime(pk*0.9,t+0.03);og.gain.exponentialRampToValueAtTime(0.0001,t+(huge?2.2:1.2));
 const out=panned(c,pan);src.connect(lp);lp.connect(g);g.connect(out);o.connect(og);og.connect(out);{const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=rnd(240,420)/(1+d/9000);bp.Q.value=0.9;const mg=c.createGain();mg.gain.setValueAtTime(0.0001,t);mg.gain.exponentialRampToValueAtTime(pk*1.1,t+0.02);mg.gain.exponentialRampToValueAtTime(pk*0.18,t+0.35);mg.gain.exponentialRampToValueAtTime(0.0001,t+dur*0.7);src.connect(bp);bp.connect(mg);mg.connect(out);setTimeout(()=>{try{bp.disconnect();mg.disconnect()}catch(e){}},(dur+3)*1000)}src.start(t,Math.random()*1.5);src.stop(t+dur+0.1);o.start(t);o.stop(t+(huge?2.3:1.3));
 src.onended=()=>{AU.booms--;try{src.disconnect();lp.disconnect();g.disconnect();o.disconnect();og.disconnect();if(out!==AU.bus)out.disconnect()}catch(e){}}}catch(e){}}
// recorded sounds take a clean path of their own: the bus above adds overtones for the synthesized ones, which would distort them
const INCF=3.4,JUNV=0.7,DROV=1.6,FARV=2.6,BEDV=4,RATV=1,WHV=1.6,STUV=0.9;
function recOut(c,p){if(AU.rc!==c){AU.rc=c;AU.rec=c.createGain();AU.rec.connect(SFX.ambOut||c.destination)}if(!c.createStereoPanner||p===undefined)return AU.rec;const n=c.createStereoPanner();n.pan.value=p;n.connect(AU.rec);return n}
function play(c,b,t,rate,vol,lpf,out,done){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;f.type='lowpass';f.frequency.value=lpf;g.gain.value=vol;s.connect(f);f.connect(g);g.connect(out);s.start(t);s.onended=()=>{g.disconnect();done&&done()}}
// a bomb falling beyond the map edge: only audible when it comes down near
function falling(d){const c=au(),b=c&&SFX.sample('inc_rush'),k=Math.pow(cl(1-d/500,0,1),1.5);if(b&&k>0.03)play(c,b,c.currentTime+d/343+3.4-b.duration,1,k*0.5,4000,recOut(c))}
function siren(d,pan,dur){const c=au();if(!c||AU.sir)return;const rec=SFX.sample('stuka');if(rec){AU.sir=1;const out=recOut(c,pan);play(c,rec,c.currentTime+0.05,Math.min(1.3,Math.max(1,rec.duration/(dur+3))),STUV*Math.max(0.45,Math.min(1,1400/(d+500))),6000,out,()=>{AU.sir=0;out.disconnect()});return}try{AU.sir=1;const t=c.currentTime+0.05,v=0.5*Math.max(0.45,Math.min(1,1400/(d+500))),out=panned(c,pan),ns=[];
 const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v*0.3,t+1.2);g.gain.exponentialRampToValueAtTime(v,t+dur*0.8);g.gain.setValueAtTime(v,t+dur);g.gain.exponentialRampToValueAtTime(0.0001,t+dur+1.8);
 const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=0.7;bp.connect(g);g.connect(out);
 const vib=c.createOscillator();vib.frequency.value=7;const vg=c.createGain();vg.gain.value=14;vib.connect(vg);vib.start(t);vib.stop(t+dur+2);ns.push(vib,vg);
 for(const [f,ty,k] of [[330,'sawtooth',0.5],[333.5,'sawtooth',0.4],[495,'square',0.18]]){const o=c.createOscillator();o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*2.9,t+dur*0.9);o.frequency.setValueAtTime(f*2.9,t+dur);o.frequency.exponentialRampToValueAtTime(f*2.3,t+dur+1.8);vg.connect(o.frequency);const og=c.createGain();og.gain.value=k;o.connect(og);og.connect(bp);o.start(t);o.stop(t+dur+2);ns.push(o,og)}
 ns[2].onended=()=>{AU.sir=0;try{for(const n of ns)n.disconnect();bp.disconnect();g.disconnect();if(out!==AU.bus)out.disconnect()}catch(e){}}}catch(e){AU.sir=0}}
// a single Stuka you can see: level approach high up, rolls into a long near-vertical dive with the siren
// wailing the whole way, lets go of its bomb low, pulls out and climbs away; the bomb lands a moment later
function stukaRun(){if(S.dive||!S.dvm||(S.form&&S.form.stuka))return;const a=S.front+rnd(-0.9,0.9)+(Math.random()<0.3?Math.PI:0),r=rnd(500,1100),T=farPoint(a,r),gy=A.H(cl(T[0],-S.H,S.H),cl(T[1],-S.H,S.H));
 const hd=Math.atan2(T[0]-S.camP.x,T[1]-S.camP.z)+(Math.random()<0.5?1:-1)*rnd(0.9,1.6),dx=Math.sin(hd),dz=Math.cos(hd);
 S.dive={t:0,tx:T[0],tz:T[1],gy,dx,dz,yaw:hd,Td:rnd(6.5,8.5),sir:false,bomb:false}}
function stepDive(dt,R){const D=S.dive;if(!D){S.dvm.count=0;return}D.t+=dt;const L=3.5,Td=D.Td,P=3,C=6;let h,alt,pitch,roll=0;
 // horizontal position along the track, measured from the target (negative = before it)
 if(D.t<L){h=-420-(L-D.t)*95;alt=1000;pitch=0;roll=Math.sin(D.t*0.8)*0.05}
 else if(D.t<L+Td){const u=(D.t-L)/Td;h=-420+u*360;alt=1000-u*740;pitch=1.15*Math.min(1,u*5);if(u<0.15)roll=Math.PI*u/0.15*0.9;else roll=0;
  if(!D.sir){D.sir=true;siren(camDist(D.tx-D.dx*420,D.gy+1000,D.tz-D.dz*420),side(D.tx,D.tz),Td+0.6)}}
 else if(D.t<L+Td+P){const u=(D.t-L-Td)/P;h=-60+u*190;alt=260-Math.sin(u*Math.PI*0.5)*40+u*u*160;pitch=1.15*(1-u)-0.35*u;
  if(!D.bomb){D.bomb=true;later(2.3,2,D.tx,D.gy,D.tz,1);later(2.5,1,D.tx+D.dx*12,D.gy,D.tz+D.dz*12,1)}}
 else if(D.t<L+Td+P+C){const u=(D.t-L-Td-P)/C;h=130+u*600;alt=380+u*520;pitch=-0.35}
 else{S.dive=null;S.dvm.count=0;return}
 setInst(S.dvm,0,D.tx+D.dx*h,D.gy+alt,D.tz+D.dz*h,D.yaw,pitch,roll,2,R,0x6e6a52);S.dvm.count=1;S.dvm.instanceMatrix.needsUpdate=true;if(S.dvm.instanceColor)S.dvm.instanceColor.needsUpdate=true}
function bedStart(){const c=au();if(!c||AU.bed)return;try{const rec=SFX.sample('barrage'),src=c.createBufferSource();src.buffer=rec||AU.noise;src.loop=true;src.playbackRate.value=0.45;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=180;const g=c.createGain();g.gain.value=0.0001;g.gain.setTargetAtTime(0.16,c.currentTime,1.5);
 if(rec){src.playbackRate.value=1;lp.frequency.value=6000}AU.bedK=rec?BEDV:1;AU.bedRec=!!rec;g.gain.setTargetAtTime(0.16*AU.bedK,c.currentTime,1.5);
 src.connect(lp);lp.connect(g);g.connect(rec?recOut(c):AU.bus);src.start(0,rec?Math.random()*rec.duration:0);AU.bed={src,lp,g}}catch(e){}}
// the jungle itself on Vietnam maps, under the guns: birds and insects by day, the night forest at dusk and after dark
function jungle(){const c=au();if(!c||!S.vn||AU.jg&&AU.jg.c===c)return;const wn=(A.weather&&A.weather.name)||'',r=SFX.sample(/night|dusk/i.test(wn)?'jungle_night':'jungle_day');if(!r)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=r;s.loop=true;g.gain.value=0.0001;g.gain.setTargetAtTime(JUNV,c.currentTime,2);s.connect(g);g.connect(recOut(c));s.start(0,Math.random()*r.duration);AU.jg={c,s,g}}
function jungleStop(){const j=AU.jg;AU.jg=null;if(!j||!AU.c)return;try{j.g.gain.setTargetAtTime(0.0001,j.c.currentTime,0.2);j.s.stop(j.c.currentTime+1)}catch(e){}}
function bedStop(){const b=AU.bed;AU.bed=null;if(!b||!AU.c)return;try{b.g.gain.setTargetAtTime(0.0001,AU.c.currentTime,0.2);b.src.stop(AU.c.currentTime+1)}catch(e){}}
function droneStart(){const c=au();if(!c)return null;const rec=SFX.sample('drone');if(rec){const g=c.createGain(),s=c.createBufferSource();g.gain.value=0.0001;s.buffer=rec;s.loop=true;s.connect(g);g.connect(recOut(c));s.start(0,Math.random()*rec.duration);return {g,os:[s],rec:s}}
 try{const g=c.createGain();g.gain.value=0.0001;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;const os=[];
 for(const [f,ty] of [[88,'sawtooth'],[91.7,'sawtooth'],[44.5,'square'],[133,'sawtooth']]){const o=c.createOscillator();o.type=ty;o.frequency.value=f;const og=c.createGain();og.gain.value=ty==='square'?0.35:0.25;o.connect(og);og.connect(lp);o.start();os.push(o)}
 const lfo=c.createOscillator();lfo.frequency.value=5.5;const lg=c.createGain();lg.gain.value=0.25;lfo.connect(lg);const am=c.createGain();am.gain.value=0.75;lg.connect(am.gain);lfo.start();os.push(lfo);
 lp.connect(am);am.connect(g);g.connect(AU.bus);return {g,os,base:[88,91.7,44.5,133]}}catch(e){return null}}
function droneSet(dr,vol,ratio){if(!dr||!AU.c)return;try{const t=AU.c.currentTime;dr.g.gain.setTargetAtTime(Math.max(0.0001,vol*(dr.rec?DROV:1)),t,0.4);if(dr.rec){dr.rec.playbackRate.setTargetAtTime(ratio,t,0.4);return}for(let i=0;i<4;i++)dr.os[i].frequency.setTargetAtTime(dr.base[i]*ratio,t,0.4)}catch(e){}}
function droneStop(dr){if(!dr||!AU.c)return;try{const t=AU.c.currentTime;dr.g.gain.setTargetAtTime(0.0001,t,0.3);for(const o of dr.os)o.stop(t+1.5)}catch(e){}}

// ---------- init ----------
function init(scene,mapKey,quality){dispose();if(window.__HEADLESS||A.HEADLESS||!window.THREE||!scene)return;
 try{build(scene,mapKey,CAPS[quality]?quality:'med')}catch(e){console.warn('ambience init failed',e);try{dispose()}catch(_){};S=null}}
function build(scene,mapKey,q){const t=T(),cp=CAPS[q],H=A.HALF||620;
 const fog=new t.Color(scene.fog?scene.fog.color:0xa9b1ab);
 S={scene,map:mapKey,q,cp,H,fog,time:0,root:new t.Group(),dummy:new t.Object3D(),col:new t.Color(),v:new t.Vector3(),camP:new t.Vector3(),audT:0};
 S.root.name='ambience';scene.add(S.root);
 const hq=(A.M&&A.M.hq)||{US:[H,0],GER:[-H,0]};
 // sea side (Utah): the axis side where the US HQ lies; front/enemy side: from US HQ toward GER HQ
 const u=hq.US,g=hq.GER;S.seaX=Math.abs(u[0])>=Math.abs(u[1])?[Math.sign(u[0])||1,0]:[0,Math.sign(u[1])||1];
 S.front=Math.atan2(g[0]-u[0],g[1]-u[1]); // heading (sin,cos) from US toward GER
 S.wind=[Math.cos(mapKey.length*1.7)*3,Math.sin(mapKey.length*1.7)*3];
 S.desert=!!A.desert||!!(A.M&&A.M.biome==='desert');S.east=!!(A.M&&A.M.east)||A.allies==='SOV'; // Eastern Front: Il-2s, Stukas, Katyusha salvos
 S.air=inst(planeGeo(),cp.air,0x4a4c3e);if(!A.tropical){S.dvm=inst(stukaGeo(),1,0x6e6a52);S.root.add(S.dvm)}S.glid=inst(gliderGeo(),cp.glide,0x55564a);S.para=inst(paraGeo(),cp.para,0xffffff);
 for(const m of[S.air,S.glid,S.para])S.root.add(m);
 if(S.desert||S.east){S.ftr=inst(fighterGeo(),cp.air,S.east?0x4c5a3c:0x6a5c46);S.stk=inst(stukaGeo(),cp.air,0x6e6a52);S.root.add(S.ftr);S.root.add(S.stk)}
 S.add=bbMesh(cp.add,true);S.norm=bbMesh(cp.norm,false);S.root.add(S.norm.me);S.root.add(S.add.me);
 S.planes=[];for(let i=0;i<cp.air;i++)S.planes.push({ox:0,oz:0,oy:0,ph:Math.random()*6});
 S.form=null; // one formation at a time
 S.paras=[];for(let i=0;i<cp.para;i++)S.paras.push({on:false,x:0,y:0,z:0,sw:0,gy:0,yaw:0});
 S.gliders=[];for(let i=0;i<cp.glide;i++)S.gliders.push({on:false,x:0,y:0,z:0,dx:0,dz:0,vy:0,gy:0,yaw:0});
 S.pa=[];for(let i=0;i<cp.add;i++)S.pa.push(part());S.pn=[];for(let i=0;i<cp.norm;i++)S.pn.push(part());
 S.pend=[];for(let i=0;i<220;i++)S.pend.push({on:false,t:0,k:0,x:0,y:0,z:0,a:0}); // delayed events (shell arrivals, ripples)
 // ships off Utah
 const seaR=S.desert&&A.M&&(A.M.rivers||[]).find(r=>r.sea); // Tobruk: the Mediterranean along one edge, ships offshore
 if(seaR){let mx=0,mz=0;for(const p of seaR.pts){mx+=p[0];mz+=p[1]}S.seaX=Math.abs(mx)>=Math.abs(mz)?[Math.sign(mx)||1,0]:[0,Math.sign(mz)||1]}
 S.ships=[];if(mapKey==='utah'||seaR){S.sea=new t.Mesh(new t.PlaneGeometry(1,1).rotateX(-Math.PI/2),new t.MeshBasicMaterial({color:new t.Color(seaR?0x46707a:0x5b6668).lerp(fog,0.25)}));S.root.add(S.sea);S.shipMesh=inst(shipGeo(),cp.ships,0x5d6164);S.root.add(S.shipMesh);const sx=S.seaX[0],sz=S.seaX[1];S.seaY=seaR?A.H(sx*H,sz*H)+0.1:Math.min(A.H(sx*H,sz*H),A.H(sx*H*0.95,sz*H*0.95))-2;
  for(let i=0;i<cp.ships;i++){const along=(i/(cp.ships-1||1)-0.5)*5200+rnd(-300,300),off=H+rnd(1500,2600);S.ships.push({x:sx?sx*off:along,z:sz?sz*off:along,yaw:(sx?Math.PI/2:0)+(Math.random()<0.5?0:Math.PI),s:rnd(1.4,1.8)})}}
 // smoke columns beyond the edge, mostly on the enemy side
 // desert: more of them, black and oily from burning tanks and lorries, each with a fire glow at its foot
 S.cols=[];const sky=!!(A.M&&A.M.skyline),nc=cp.cols+(S.desert?2:0)+(sky?Math.ceil(cp.cols*0.7):0);for(let i=0;i<nc;i++){let a=sky&&i%2?rnd(0,6.283):S.front+rnd(-1.4,1.4)+(i===0&&mapKey==='utah'?Math.PI:0);const r=H*1.25+rnd(300,1700);if(seaR&&Math.cos(a)*S.seaX[1]+Math.sin(a)*S.seaX[0]>0.3)a+=Math.PI;const x=Math.sin(a)*r,z=Math.cos(a)*r;
  S.cols.push(S.desert||sky||(S.east&&i%3===0)?{x,z,y:A.H(x,z),h:rnd(200,380),per:rnd(14,22),w:rnd(0.7,1.1),dark:rnd(0.07,0.15),fire:1}:{x,z,y:A.H(x,z),h:rnd(170,330),per:rnd(16,24),w:rnd(0.8,1.3),dark:rnd(0.18,0.3)})}
 // event timers (seconds); scaled by quality rate
 const R=cp.rate;S.right=[1,0];S.bed=0.16;S.tm={stk:rnd(60,140),form:rnd(3,7),art:rnd(1,3)*R,storm:rnd(8,16)*R,thump:1,guns:rnd(1,3),bed:3,flare:rnd(12,25)*R,glide:rnd(30,60)*R,naval:mapKey==='utah'||seaR?rnd(2,5):1e9};
 if(A.iwo)S.tm.stk=1e9;S.isAirborne=mapKey==='sme'||mapKey==='smdm'||mapKey==='carentan';S.zero=0;S.fwd=[0,1];buildExtra(scene,q)}
function part(){return {on:false,add:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:1,s0:1,s1:1,sx:1,sy:1,r:1,g:1,b:1,a:1,fade:0,sd:0,flk:0}}

// ---------- spawners ----------
function emit(pool,add,x,y,z,o){for(const p of pool){if(p.on)continue;p.on=true;p.add=add;p.x=x;p.y=y;p.z=z;p.vx=o.vx||0;p.vy=o.vy||0;p.vz=o.vz||0;p.age=0;p.life=o.life;p.s0=o.s0;p.s1=o.s1;p.sx=o.sx||1;p.sy=o.sy||1;
 p.r=o.r;p.g=o.g;p.b=o.b;p.a=o.a;p.fade=o.fade||0;p.sd=Math.random()*10;p.flk=o.flk||0;return p}return null}
const OF={};function opt(life,s0,s1,r,g,b,a,vy,fade,sx,sy,flk){OF.life=life;OF.s0=s0;OF.s1=s1;OF.r=r;OF.g=g;OF.b=b;OF.a=a;OF.vx=S.wind[0]*0.6;OF.vz=S.wind[1]*0.6;OF.vy=vy||0;OF.fade=fade||0;OF.sx=sx||1;OF.sy=sy||1;OF.flk=flk||0;return OF}
function gunFlash(x,y,z,big){emit(S.pa,true,x,y,z,opt(0.18,big?40:26,big?70:40,1,0.78,0.45,1));emit(S.pa,true,x,y+10,z,opt(0.7,120,220,0.9,0.5,0.25,0.35));emit(S.pn,false,x,y+6,z,opt(9,30,110,0.46,0.43,0.38,0.5,3,0.15))}
function burst(x,y,z,big){emit(S.pa,true,x,y+6,z,opt(0.26,big?70:48,big?130:90,1,0.78,0.42,1));emit(S.pa,true,x,y+20,z,opt(0.9,180,320,1,0.48,0.2,0.5));
 emit(S.pn,false,x,y+25,z,opt(2.6,30,55,0.22,0.19,0.15,0.75,22,0,0.55,2.2));emit(S.pn,false,x,y+18,z,opt(14,40,150,0.3,0.28,0.25,0.6,4,0.2))}
function later(dt,k,x,y,z,a){for(const e of S.pend)if(!e.on){e.on=true;e.t=dt;e.k=k;e.x=x;e.y=y;e.z=z;e.a=a||0;return}}
// far explosions: the sound leaves at the flash and arrives at the speed of sound. The players below schedule only the last seconds (2.6, a carpet of bombs 9),
// the time before that waits in S.pend, so direction and distance are right when it arrives, and a pause or the end of the match holds it too
function lateBoom(x,y,z,big,gun){const w=camDist(x,y,z)/343-2.6;if(w>0)later(w,gun?12:9,x,y,z,big);else boom(camDist(x,y,z),big,side(x,z),gun)}
function lateKat(x,y,z,n){const w=camDist(x,y,z)/343-2.6;if(w>0)later(w,13,x,y,z,n);else katSnd(camDist(x,y,z),n,side(x,z))}
function lateNapalm(x,y,z){const w=camDist(x,y,z)/343-2.6;if(w>0)later(w,10,x,y,z);else napalmSnd(camDist(x,y,z),side(x,z))}
function lateCarpet(x,z,gaps){const w=camDist(x,0,z)/343-9;if(w>0)later(w,11,x,0,z,gaps);else carpetSnd(camDist(x,0,z),gaps,side(x,z))}
function camDist(x,y,z){const c=S.camP;const dx=x-c.x,dy=y-c.y,dz=z-c.z;return Math.sqrt(dx*dx+dy*dy+dz*dz)}
function farPoint(a,r){const x=S.camP.x*0.3+Math.sin(a)*r,z=S.camP.z*0.3+Math.cos(a)*r;return [x,z]}
function artillery(){const n=1+(Math.random()*4|0),a=S.front+rnd(-0.9,0.9)+(Math.random()<0.35?Math.PI:0),r=rnd(2200,4200);
 for(let i=0;i<n;i++){const p=farPoint(a+rnd(-0.08,0.08),r+rnd(-150,150));later(i*rnd(0.25,0.7),1,p[0],A.H(p[0],p[1]),p[1])}
 if(Math.random()<0.6){const m=1+(Math.random()*3|0);for(let i=0;i<m;i++){const aa=S.front+rnd(-0.7,0.7),p=farPoint(aa,S.H*1.2+rnd(150,900));later(rnd(5,9)+i*rnd(0.4,1.2),2,p[0],A.H(p[0],p[1]),p[1])}}}
// a barrage rolling along the horizon: many guns, one after another
function storm(){const a=S.front+rnd(-1,1)+(Math.random()<0.3?Math.PI:0),dir=Math.random()<0.5?-1:1,n=8+(Math.random()*9|0),r=rnd(2000,3800);let t=0;for(let i=0;i<n;i++){t+=rnd(0.12,0.55);const p=farPoint(a+dir*i*0.05+rnd(-0.03,0.03),r+rnd(-300,300));later(t,Math.random()<0.3?2:1,p[0],A.H(p[0],p[1]),p[1],Math.random()<0.4?1:0)}}
function naval(){if(!S.ships.length)return;const sh=S.ships[Math.random()*S.ships.length|0];const n=1+(Math.random()*3|0);
 for(let i=0;i<n;i++)later(i*rnd(0.15,0.5),3,sh.x+rnd(-50,50),S.seaY+12,sh.z+rnd(-8,8));
 const H=S.H,sx=S.seaX[0],sz=S.seaX[1];for(let i=0;i<n;i++){let x,z;if(Math.random()<0.7){const inl=H+rnd(200,1300),l=rnd(-1400,1400);if(sx){x=-sx*inl;z=l}else{z=-sz*inl;x=l}}
  else{const e=(Math.random()<0.5?-1:1)*(H+rnd(150,600)),l=rnd(-H*0.6,H*1.3);if(sx){x=sx*l;z=e}else{z=sz*l;x=e}}later(rnd(6,10)+i*0.4,2,x,A.H(x,z),z,1)}}
function flare(){const n=1+(Math.random()<0.4?1:0);for(let i=0;i<n;i++){const a=S.front+rnd(-1.2,1.2),p=farPoint(a,rnd(500,1100));const k=Math.random(),r=k<0.4?1:k<0.7?0.55:1,g=k<0.4?0.35:k<0.7?1:0.95,b=k<0.4?0.25:k<0.7?0.45:0.7;
 const f=emit(S.pa,true,p[0],A.H(p[0],p[1])+5,p[1],opt(14,16,12,r,g,b,1,46,0.25,1,1,1));if(f){f.vx=rnd(-4,4);f.vz=rnd(-4,4)}}}
// airborne drops and gliders stay off the battlefield: a flight line that passes the whole map at a distance, on one side of it
const DROPGAP=450; // metres between the map's corners and the line
function passBy(dx,dz){const o=(S.H*1.42+DROPGAP+rnd(0,250))*(Math.random()<0.5?-1:1);return [dz*o,-dx*o]}
const offMap=(x,z,m)=>Math.max(Math.abs(x),Math.abs(z))>S.H+m;
function formation(){if(S.desert)return desertFlight();if(S.east&&Math.random()<0.8)return eastFlight();const c=S.camP,H=S.H,utah=S.map==='utah';const drop=A.iwo?false:S.isAirborne?Math.random()<0.85:!utah&&Math.random()<0.4;
 // heading: from the US side toward the enemy, with some spread
 const hd=S.front+rnd(-0.6,0.6);const dx=Math.sin(hd),dz=Math.cos(hd);
 const lat=drop?(Math.random()<0.5?-1:1)*rnd(260,650):rnd(-450,450);
 const n=drop?Math.min(S.cp.air,Math.max(3,S.cp.air-3)):S.cp.air,alt=drop?rnd(170,240):rnd(300,420);
 const o=drop&&passBy(dx,dz),sx=o?o[0]-dx*2600:c.x-dx*2600+dz*lat,sz=o?o[1]-dz*2600:c.z-dz*2600-dx*lat;
 for(let i=0;i<n;i++){const pl=S.planes[i],grp=i/3|0,wing=i%3;const gx=(grp%2?1:-1)*Math.ceil(grp/2)*70,gz=-Math.ceil(grp/2)*80; // vics of three in a big V
  pl.ox=gx+(wing===0?0:wing===1?-22:22);pl.oz=gz+(wing===0?0:-18);pl.oy=rnd(-6,6)+grp*6;pl.drp=rnd(0,2.5)}
 S.form={n,x:sx,z:sz,dx,dz,y:alt,v:drop?62:78,s:0,len:5200,drop,dropS:2600+(Math.random()-0.5)*600,dropped:0,dr:null,col:drop?0x4d4f40:0x4a4c3f}}
// Eastern Front: Il-2 Shturmoviks come in low from the Soviet side in twos and fours, ripple rockets and bombs into the German rear past the map edge
// and go home; or a Stuka flight from the German side tips over into its dive on the Soviet rear
function eastFlight(){const c=S.camP,stk=Math.random()<0.42,hd=S.front+(stk?Math.PI:0)+rnd(-0.6,0.6),dx=Math.sin(hd),dz=Math.cos(hd);
 const lat=(Math.random()<0.5?-1:1)*(stk?rnd(900,1400):rnd(250,650)),n=Math.min(S.cp.air,stk?3+(Math.random()*3|0):2+(Math.random()*3|0)),alt=stk?rnd(260,340):rnd(60,105),v=stk?80:98;
 const sx=c.x-dx*2600+dz*lat,sz=c.z-dz*2600-dx*lat;
 for(let i=0;i<n;i++){const pl=S.planes[i],wing=i%2,grp=i/2|0;pl.ox=(wing?24:0)+grp*50;pl.oz=-(wing?16:0)-grp*40;pl.oy=rnd(-3,3);pl.drp=i*0.7+rnd(0,0.4);pl.bomb=false}
 S.form={n,x:sx,z:sz,dx,dz,y:alt,v,s:0,len:5200,drop:false,dropS:2600,dropped:0,dr:null,col:stk?0x6e6a52:0x4c5a3c,mesh:stk?S.stk:S.ftr,stuka:stk};
 if(!stk){const s0=rnd(3300,3900);for(let i=0;i<n;i++){const k=6+(Math.random()*5|0);for(let j=0;j<k;j++){const ss=s0+j*rnd(14,26)+i*30,x=sx+dx*ss+dz*(S.planes[i].ox+rnd(-25,25)),z=sz+dz*ss-dx*(S.planes[i].ox+rnd(-25,25));
   later(ss/v+j*0.05,j%3?2:1,x,A.H(cl(x,-S.H,S.H),cl(z,-S.H,S.H)),z,j%4===0?1:0)}}}}
// Katyusha: a BM-13 battery behind the Soviet lines lets go its salvo, sixteen rockets a launcher in a few seconds, with that rising howl;
// the fiery streaks climb out over the map, and the ripple of impacts walks across the German rear on the far horizon
function katyusha(){const lau=1+(Math.random()<0.45?1:0),a=S.front+Math.PI+rnd(-0.7,0.7),p=farPoint(a,rnd(1400,2400)),y=A.H(cl(p[0],-S.H,S.H),cl(p[1],-S.H,S.H));
 const ta=S.front+rnd(-0.6,0.6),tp=farPoint(ta,rnd(1800,3200)),ty=A.H(cl(tp[0],-S.H,S.H),cl(tp[1],-S.H,S.H));const dx=tp[0]-p[0],dz=tp[1]-p[1],L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L;
 const n=Math.min(lau*16,S.cp.add>100?32:S.cp.add>60?24:14),d=camDist(p[0],y,p[1]),pan=side(p[0],p[1]);
 for(let i=0;i<n;i++){const t=i*rnd(0.09,0.16)+(i>=16?0.8:0),ox=(i>=16?40:0)+rnd(-6,6);later(t,7,p[0]+uz*ox,y+3,p[1]-ux*ox,0);later(t+0.02,8,ux,0,uz,0)}
 lateKat(p[0],y,p[1],n);
 const fl=L/320+2.5,lx=-uz,lz=ux;for(let i=0;i<n;i++){const o=(i/(n-1||1)-0.5)*rnd(220,380),f=rnd(-120,120),x=tp[0]+lx*o+ux*f,z=tp[1]+lz*o+uz*f;later(fl+i*rnd(0.07,0.14),i%3?2:1,x,ty,z,i%5===0?1:0)}}
function katSnd(d,n,pan){const c=au();if(!c||(AU.big|0)>=5)return;
 if(SFX.sample('calliope')&&SFX.sample('kac')){AU.big=(AU.big|0)+1;const t=c.currentTime+Math.min(d/343,2.6)+0.02,v=Math.min(n,12),k=Math.max(0.45,Math.min(1,1800/(d+600))),o=recOut(c,pan),K=SFX.sample('kac');play(c,K,t,1,k*K.gn,7000,o);for(let i=0;i<v;i++){const r=SFX.sample('calliope');play(c,r,t+i*rnd(0.2,0.26),rnd(0.92,1.08),k*0.55*r.gn,rnd(4000,8000),o,i===v-1?()=>{AU.big--;o!==AU.rec&&o.disconnect()}:null)}return}try{AU.big=(AU.big|0)+1;const t0=c.currentTime+Math.min(d/343,2.6)+0.02,pk=0.6*Math.max(0.45,Math.min(1,1800/(d+600))),out=panned(c,pan),nodes=[],v=Math.min(n,10),span=n*0.12;
 for(let i=0;i<v;i++){const t=t0+i*span/v+Math.random()*0.05; // each voice: a burst of rocket roar that sweeps up into a shriek and tails away
  const s=c.createBufferSource();s.buffer=AU.noise;s.loop=true;s.playbackRate.value=rnd(0.9,1.2);const bp=c.createBiquadFilter();bp.type='bandpass';bp.Q.value=rnd(3,6);bp.frequency.setValueAtTime(rnd(260,360),t);bp.frequency.exponentialRampToValueAtTime(rnd(1300,1900),t+rnd(0.9,1.4));bp.frequency.exponentialRampToValueAtTime(rnd(600,800),t+2.8);
  const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(pk*0.7,t+0.08);g.gain.setValueAtTime(pk*0.7,t+0.9);g.gain.exponentialRampToValueAtTime(0.0001,t+3);
  const o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(rnd(150,210),t);o.frequency.exponentialRampToValueAtTime(rnd(620,820),t+1.2);const og=c.createGain();og.gain.setValueAtTime(0.0001,t);og.gain.exponentialRampToValueAtTime(pk*0.06,t+0.3);og.gain.exponentialRampToValueAtTime(0.0001,t+2.4);
  s.connect(bp);bp.connect(g);g.connect(out);o.connect(og);og.connect(out);s.start(t,Math.random());s.stop(t+3.1);o.start(t);o.stop(t+2.5);nodes.push(s,bp,g,o,og)}
 const th=c.createBufferSource();th.buffer=AU.noise;th.loop=true;th.playbackRate.value=0.35;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=220;const tg=c.createGain();tg.gain.setValueAtTime(0.0001,t0);tg.gain.exponentialRampToValueAtTime(pk*0.8,t0+0.2);tg.gain.setValueAtTime(pk*0.8,t0+span);tg.gain.exponentialRampToValueAtTime(0.0001,t0+span+2.5); // the launch rumble under it
 th.connect(lp);lp.connect(tg);tg.connect(out);th.start(t0,Math.random());th.stop(t0+span+2.6);nodes.push(th,lp,tg);
 th.onended=()=>{AU.big--;try{for(const q of nodes)q.disconnect();if(out!==AU.bus)out.disconnect()}catch(e){}}}catch(e){}}
// desert: small flights instead of bomber streams. RAF fighters sweep across; Stukas fly out to a point well off the map, dive, bomb and climb away
function desertFlight(){const c=S.camP,stk=Math.random()<0.5,hd=S.front+(stk?Math.PI:0)+rnd(-0.7,0.7),dx=Math.sin(hd),dz=Math.cos(hd);
 const lat=(Math.random()<0.5?-1:1)*(stk?rnd(900,1400):rnd(200,600)),n=Math.min(S.cp.air,stk?3+(Math.random()*3|0):2+(Math.random()*3|0)),alt=stk?rnd(260,340):rnd(160,280);
 const sx=c.x-dx*2600+dz*lat,sz=c.z-dz*2600-dx*lat;
 for(let i=0;i<n;i++){const pl=S.planes[i],wing=i%3,grp=i/3|0;pl.ox=(wing===0?0:wing===1?-18:18)+(grp?40:0);pl.oz=(wing===0?0:-14)-grp*50;pl.oy=rnd(-5,5);pl.drp=i*0.7+rnd(0,0.4);pl.bomb=false}
 S.form={n,x:sx,z:sz,dx,dz,y:alt,v:stk?80:105,s:0,len:5200,drop:false,dropS:2600,dropped:0,dr:null,col:stk?0x6e6a52:0x6a5c46,mesh:stk?S.stk:S.ftr,stuka:stk}}
function gliders(){const n=Math.min(S.cp.glide,2+(Math.random()*2|0)),hd=Math.random()*6.283,dx=Math.sin(hd),dz=Math.cos(hd),p=passBy(dx,dz),s0=rnd(700,1100);
 for(let i=0;i<n;i++){const gl=S.gliders[i];gl.on=true;gl.x=p[0]-dx*s0+rnd(-60,60)*i;gl.z=p[1]-dz*s0+i*45;gl.gy=A.H(cl(p[0],-S.H,S.H),cl(p[1],-S.H,S.H));gl.y=gl.gy+rnd(230,300);gl.dx=dx*34;gl.dz=dz*34;gl.vy=-rnd(4,6);gl.yaw=hd}}
function paraDrop(x,y,z){if(!offMap(x,z,300))return;for(const p of S.paras){if(p.on)continue;p.on=true;p.x=x+rnd(-6,6);p.y=y-8;p.z=z+rnd(-6,6);p.sw=Math.random()*6;p.gy=A.H(cl(x,-S.H,S.H),cl(z,-S.H,S.H));p.yaw=Math.random()*6;p.t=-rnd(0.5,1.1);return}}

// ---------- per-frame ----------
function proj(x,y,z,R){const c=S.camP,v=S.v;const dx=x-c.x,dy=y-c.y,dz=z-c.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);const f=d>R?R/d:1;v.set(c.x+dx*f,c.y+dy*f,c.z+dz*f);S.zero=d;return f}
const haze=d=>0.74*(1-Math.exp(-d/1500));
function setInst(me,i,x,y,z,yaw,pitch,roll,sc,R,base,hk){const f=proj(x,y,z,R),d=S.zero;const du=S.dummy;du.position.copy(S.v);du.rotation.set(pitch,yaw,roll,'YXZ');du.scale.setScalar(sc*f);du.updateMatrix();me.setMatrixAt(i,du.matrix);
 S.col.setHex(base).lerp(S.fog,haze(d)*(hk||1));me.setColorAt(i,S.col);return d}
function update(dt,camera){if(!S||!camera)return;try{step(Math.min(dt,0.1),camera)}catch(e){console.warn('ambience',e);dispose()}}
function step(dt,cam){S.time+=dt;S.camP.copy(cam.position);const R=(cam.far||1000)*0.8,tm=S.tm,cp=S.cp;
 // schedule
 if((tm.form-=dt)<=0){if(!S.form){formation();tm.form=rnd(18,40)*cp.rate}else tm.form=5}
 if((tm.art-=dt)<=0){artillery();tm.art=rnd(1.8,5)*cp.rate}
 if((tm.storm-=dt)<=0){storm();tm.storm=rnd(12,26)*cp.rate}
 if((S.desert||S.east)&&(tm.stk-=dt)<=0){stukaRun();tm.stk=rnd(170,320)*cp.rate}
 if(S.dvm)stepDive(dt,R);
 {const e=cam.matrixWorld.elements,l=Math.hypot(e[0],e[2])||1;S.right[0]=e[0]/l;S.right[1]=e[2]/l;const m=Math.hypot(e[8],e[10])||1;S.fwd[0]=-e[8]/m;S.fwd[1]=-e[10]/m}
 // never silent: far thumps with no flash, small arms over the hills, and a rumble that swells and sinks
 if((tm.thump-=dt)<=0){const a=rnd(0,6.283);boom(rnd(2200,5200),Math.random()<0.3,Math.sin(a)*0.75);tm.thump=Math.random()<0.35?rnd(0.3,0.8):rnd(1,3.5)}
 if((tm.guns-=dt)<=0){rattle(rnd(-0.8,0.8));tm.guns=Math.random()<0.4?rnd(0.4,1.2):rnd(2,6)}
 if((tm.bed-=dt)<=0){tm.bed=rnd(3,8);if(AU.bed)AU.bed.g.gain.setTargetAtTime(rnd(0.12,0.24)*AU.bedK,AU.c.currentTime,1.6)}
 if((tm.naval-=dt)<=0){naval();tm.naval=rnd(8,20)*cp.rate}
 if((tm.flare-=dt)<=0){flare();tm.flare=rnd(20,45)*cp.rate}
 if((tm.glide-=dt)<=0){if(S.isAirborne&&!S.gliders.some(g=>g.on))gliders();tm.glide=rnd(70,140)*cp.rate}
 for(const e of S.pend){if(!e.on)continue;if(e.k===2&&e.t>3.4&&e.t-dt<=3.4)falling(camDist(e.x,e.y,e.z));if((e.t-=dt)>0)continue;e.on=false;
  if(e.k===1){emit(S.pa,true,e.x,e.y+4,e.z,opt(0.2,90,150,1,0.8,0.45,1));emit(S.pa,true,e.x,e.y+40,e.z,opt(0.75,380,560,1,0.5,0.2,0.5));if(Math.random()<0.5)emit(S.pa,true,e.x,e.y+120,e.z,opt(0.45,800,1100,0.9,0.55,0.28,0.26));lateBoom(e.x,e.y,e.z,!!e.a,true)}
  else if(e.k===2){burst(e.x,e.y,e.z,e.a);lateBoom(e.x,e.y,e.z,!!e.a)}
  else if(e.k===9)boom(camDist(e.x,e.y,e.z),e.a,side(e.x,e.z));else if(e.k===12)boom(camDist(e.x,e.y,e.z),e.a,side(e.x,e.z),true);else if(e.k===13)katSnd(camDist(e.x,e.y,e.z),e.a,side(e.x,e.z));else if(e.k===10)napalmSnd(camDist(e.x,e.y,e.z),side(e.x,e.z));else if(e.k===11)carpetSnd(camDist(e.x,e.y,e.z),e.a,side(e.x,e.z))
  else if(e.k===3){gunFlash(e.x,e.y,e.z,true);lateBoom(e.x,e.y,e.z,true)}
  else if(e.k===4){if(A.onBlaze)A.onBlaze(e.x,e.y,e.z);emit(S.pa,true,e.x,e.y+18,e.z,opt(rnd(2.4,3.4),45,rnd(150,200),1,rnd(0.5,0.62),0.14,0.95,rnd(14,22),0,1.35,1));emit(S.pa,true,e.x,e.y+8,e.z,opt(0.45,90,220,1,0.82,0.48,0.85));
   emit(S.pn,false,e.x,e.y+60,e.z,opt(rnd(16,22),70,rnd(260,340),0.05,0.045,0.04,0.85,rnd(12,18),0.07));if(e.a)lateNapalm(e.x,e.y,e.z)}
  else if(e.k===5){const dk=S.dark?1:0.4;emit(S.pa,true,e.x,e.y+6,e.z,opt(0.22,80,150,1,0.8,0.5,dk));if(e.a)emit(S.pn,false,e.x,e.y+30,e.z,opt(10,50,170,0.38,0.33,0.27,0.5,6,0.2))}
  else if(e.k===7){emit(S.pa,true,e.x,e.y,e.z,opt(0.25,30,60,1,0.75,0.4,1));emit(S.pn,false,e.x,e.y+4,e.z,opt(rnd(7,11),14,rnd(60,90),0.62,0.6,0.56,0.55,2,0.1));S.kx=e.x;S.ky=e.y;S.kz=e.z}
  else if(e.k===8){const o=opt(rnd(2.2,3),9,5,1,0.7,0.3,1,90);o.vx=e.x*110;o.vz=e.z*110;emit(S.pa,true,S.kx,S.ky+4,S.kz,o)}
  else if(e.k===6){emit(S.pa,true,e.x,e.y+20,e.z,opt(0.35,260,480,1,0.62,0.35,S.dark?0.7:0.3))}}
 // audio bed + drone (cheap: every 0.2 s)
 if((S.audT-=dt)<=0){S.audT=0.2;if(AU.bed&&!AU.bedRec&&SFX.sample('barrage'))bedStop();bedStart();jungle();const F=S.form;if(F){if(!F.dr)F.dr=droneStart();if(F.dr){const c=S.camP;let best=1e9,vr=0;const lx=F.x+F.dx*F.s,lz=F.z+F.dz*F.s;const ddx=lx-c.x,ddz=lz-c.z,ddy=F.y+A.H(lx,lz)-c.y,dd=Math.sqrt(ddx*ddx+ddy*ddy+ddz*ddz);best=dd;vr=(ddx*F.dx+ddz*F.dz)/(dd||1)*F.v;
   const dv=F.stuka?Math.max(0,Math.sin(Math.PI*cl((F.s-F.dropS+300)/600,0,1))):0; // a Stuka's engine rises to a scream in the dive
   droneSet(F.dr,0.16*Math.pow(Math.min(1,380/(best+80)),1.2)*Math.min(1,F.s/300,(F.len-F.s)/300)*(1+dv*1.5),343/(343+vr*0.6)*(1+dv*0.6));if(F.stuka&&!F.sir&&F.s>F.dropS-320){F.sir=1;siren(best,side(lx,lz),6.5)}}}}
 // formation
 const F=S.form,am=F&&F.mesh?F.mesh:S.air;let na=0;if(S.ftr)for(const m of[S.air,S.ftr,S.stk])if(m!==am){m.count=0}
 if(F){F.s+=F.v*dt;const fx=F.x+F.dx*F.s,fz=F.z+F.dz*F.s,yaw=Math.atan2(F.dx,F.dz);
  for(let i=0;i<F.n;i++){const p=S.planes[i];const x=fx+F.dz*p.ox+F.dx*p.oz,z=fz-F.dx*p.ox+F.dz*p.oz;let y=F.y+p.oy+Math.sin(S.time*0.7+p.ph)*1.5+A.H(cl(x,-S.H,S.H),cl(z,-S.H,S.H)),pitch=0;
   if(F.stuka){const u=(F.s-F.dropS+300-p.drp*60)/600;if(u>0&&u<1){const k=Math.sin(Math.PI*u);y-=k*k*(F.y-60);pitch=Math.cos(Math.PI*u)*0.9; // the dive, then the pull-out
     if(u>0.5&&!p.bomb){p.bomb=true;later(rnd(0.8,1.6),2,x+F.dx*120,A.H(cl(x,-S.H,S.H),cl(z,-S.H,S.H)),z+F.dz*120,1)}}}
   setInst(am,na++,x,y,z,yaw,pitch,Math.sin(S.time*0.5+p.ph)*0.03,F.mesh?1.1:1.25,R,F.col);
   if(F.drop&&F.s>F.dropS+p.drp*60&&F.s<F.dropS+700&&Math.random()<dt*1.6)paraDrop(x,y,z)}
  if(F.s>F.len){droneStop(F.dr);S.form=null}}
 am.count=na;am.instanceMatrix.needsUpdate=true;if(am.instanceColor)am.instanceColor.needsUpdate=true;
 // paratroopers
 let np=0;for(const p of S.paras){if(!p.on)continue;p.t+=dt;p.y-=(p.t<0?26:p.t<1?26-20*p.t:6)*dt;p.x+=S.wind[0]*dt;p.z+=S.wind[1]*dt;p.sw+=dt*1.3;if(p.y<p.gy||!offMap(p.x,p.z,150)){p.on=false;continue}
  setInst(S.para,np,p.x,p.y,p.z,p.yaw,0,Math.sin(p.sw)*0.12*cl(p.t,0,1),1.7,R,0xffffff,0.6);
  if(p.t<1.2){const o=cl((p.t+0.1)/1.2,0.08,1),d=S.dummy;d.scale.x*=o;d.scale.z*=o;d.updateMatrix();S.para.setMatrixAt(np,d.matrix)}np++} // the canopy streams, then fills
 S.para.count=np;S.para.instanceMatrix.needsUpdate=true;if(S.para.instanceColor)S.para.instanceColor.needsUpdate=true;
 // gliders
 let ng=0;for(const g of S.gliders){if(!g.on)continue;g.x+=g.dx*dt;g.z+=g.dz*dt;g.y+=g.vy*dt;if(g.y<g.gy+2){g.on=false;emit(S.pn,false,g.x,g.gy+8,g.z,opt(6,20,70,0.5,0.47,0.4,0.5,2,0.2));continue}
  setInst(S.glid,ng++,g.x,g.y,g.z,g.yaw,0.08,0,1.5,R,0x45463b)}
 S.glid.count=ng;S.glid.instanceMatrix.needsUpdate=true;if(S.glid.instanceColor)S.glid.instanceColor.needsUpdate=true;
 // sea strip beyond the Utah shore: from the map edge out to the far plane, fogged like the terrain
 if(S.sea){const sx=S.seaX[0],sz=S.seaX[1],c=S.camP,F=cam.far||1000,e=S.H-3,far=Math.max(e+10,(sx?sx*c.x:sz*c.z)+F),dep=far-e,mid=e+dep/2,wid=F*2.2;
  S.sea.position.set(sx?sx*mid:c.x,S.seaY+1.2,sz?sz*mid:c.z);S.sea.scale.set(sx?dep:wid,1,sx?wid:dep)}
 // ships
 if(S.shipMesh){let i=0;for(const s of S.ships)setInst(S.shipMesh,i++,s.x,S.seaY,s.z,s.yaw,0,0,s.s,R,0x3f4447,0.75);S.shipMesh.count=i;S.shipMesh.instanceMatrix.needsUpdate=true;S.shipMesh.instanceColor.needsUpdate=true}
 stepExtra(dt,R);
 // billboards
 packAdd(dt,R);packNorm(dt,R);packFire(dt,R)}
function wr(B,x,y,z,sx,sy,r,g,b,a,seed,R){if(B.k>=B.n)return;const f=proj(x,y,z,R),i=B.k++;B.P[i*3]=S.v.x;B.P[i*3+1]=S.v.y;B.P[i*3+2]=S.v.z;B.Z[i*3]=sx*f;B.Z[i*3+1]=sy*f;B.Z[i*3+2]=seed;B.C[i*4]=r;B.C[i*4+1]=g;B.C[i*4+2]=b;B.C[i*4+3]=a}
function flush(B){B.me.geometry.instanceCount=B.k;if(B.k)for(const a of B.attrs){a.needsUpdate=true}}
function packAdd(dt,R){const B=S.add;B.k=0;for(const p of S.pa){if(!p.on)continue;p.age+=dt;if(p.age>=p.life){p.on=false;continue}const u=p.age/p.life;
  if(p.flk){p.vy=p.age<2.6?p.vy*(1-dt*0.9):-2.5}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
  let a=p.a*(p.flk?(u<0.85?1:(1-u)/0.15)*(0.8+0.2*Math.sin(S.time*31+p.sd)):1-u);const s=p.s0+(p.s1-p.s0)*u;const d=camDist(p.x,p.y,p.z),k=1-haze(d)*0.6;
  wr(B,p.x,p.y,p.z,s*p.sx,s*p.sy,p.r*k,p.g*k,p.b*k,a,p.sd,R);if(p.flk&&p.age>0.4)wr(B,p.x,p.y,p.z,s*9,s*9,p.r*0.6*k,p.g*0.6*k,p.b*0.6*k,a*0.3,p.sd,R)}
 for(const c of S.cols){if(!c.fire)continue;const d=camDist(c.x,c.y,c.z),k=1-haze(d)*0.7,fl=0.75+0.25*Math.sin(S.time*9+c.per)*Math.sin(S.time*3.7+c.h);wr(B,c.x,c.y+8,c.z,40*c.w,26*c.w,1*k,0.5*k,0.2*k,0.55*fl,c.per,R)}flush(B)}
function packNorm(dt,R){const B=S.norm;B.k=0;const fc=S.fog;
 for(const c of S.cols){const n=S.cp.puffs;for(let i=0;i<n;i++){const u=((S.time/c.per)+i/n)%1;const y=c.y+u*c.h,x=c.x+S.wind[0]*u*c.h*0.35,z=c.z+S.wind[1]*u*c.h*0.35;const s=(48+u*150)*c.w;
  const a=Math.min(1,u/0.12)*Math.pow(1-u,0.9)*0.7;const d=camDist(x,y,z),hz=haze(d)*0.8,sh=c.dark+u*0.25;
  wr(B,x,y,z,s,s*1.15,sh+(fc.r-sh)*hz,sh*0.96+(fc.g-sh*0.96)*hz,sh*0.9+(fc.b-sh*0.9)*hz,a,i+c.per,R)}}
 for(const p of S.pn){if(!p.on)continue;p.age+=dt;if(p.age>=p.life){p.on=false;continue}const u=p.age/p.life;p.vy*=1-dt*p.fade;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
  const s=p.s0+(p.s1-p.s0)*Math.sqrt(u),a=p.a*Math.min(1,u*8)*(1-u);const d=camDist(p.x,p.y,p.z),hz=haze(d)*0.8;
  wr(B,p.x,p.y,p.z,s*p.sx,s*p.sy,p.r+(fc.r-p.r)*hz,p.g+(fc.g-p.g)*hz,p.b+(fc.b-p.b)*hz,a,p.sd,R)}flush(B)}

// ---------- the big battle: burning wrecks, planes shot down, napalm, jets, helicopters, carpet bombing ----------
// Everything here is scenery: nothing collides or does damage. Napalm, hulks and the far fires stay beyond the map edge;
// shot-down planes come down on the battlefield (away from the player and both HQs) and burn out as wrecks.
const XC={low:{fires:6,hulks:2,wrecks:2,fpuff:2,colP:5,nap:6,light:0},med:{fires:12,hulks:4,wrecks:3,fpuff:3,colP:7,nap:10,light:0},high:{fires:18,hulks:6,wrecks:4,fpuff:4,colP:9,nap:12,light:1}};
function rb(w,h,d,x,y,z,ry,rx,rz){const g=new (T().BoxGeometry)(w,h,d);if(rz)g.rotateZ(rz);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x||0,y||0,z||0);return g}
function skyraiderGeo(){const k=[1,1,1],e=[0.55,0.55,0.55]; // A-1 style: big radial cowling, straight wing, tall fin
 return merge([{g:cyl(0.85,0.5,10,6,0,0,0),c:k},{g:cyl(1.0,1.0,1.8,8,0,0,5.4),c:e},{g:cyl(1.9,1.9,0.06,10,0,0,6.4),c:[0.45,0.45,0.42]},{g:box(0.9,0.65,2.4,0,0.85,1.2),c:e},
  {g:box(15.4,0.3,2.7,0,-0.45,0.9),c:k},{g:box(5.2,0.18,1.4,0,0.25,-4.6),c:k},{g:box(0.22,2.6,1.9,0,1.3,-4.7),c:k}])}
function hueyGeo(){const k=[1,1,1],e=[0.6,0.62,0.58]; // UH-1 style: deep cabin, engine hump, thin tail boom, skids (main rotor is its own mesh)
 return merge([{g:box(2.5,2.3,4.4,0,0,0.4),c:k},{g:box(2.3,1.9,1.5,0,-0.15,3.2),c:e},{g:box(1.5,0.95,3,0,1.6,-0.5),c:k},{g:cyl(0.6,0.28,7.6,6,0,0.6,-5.8),c:k},
  {g:box(0.16,2,1.1,0,1.4,-9.4),c:k},{g:box(2.3,0.1,0.6,0,0.6,-8),c:k},{g:box(0.16,0.16,4.8,-1.15,-1.7,0.6),c:e},{g:box(0.16,0.16,4.8,1.15,-1.7,0.6),c:e},
  {g:box(0.12,0.6,0.12,-1.15,-1.35,1.8),c:e},{g:box(0.12,0.6,0.12,1.15,-1.35,1.8),c:e},{g:box(0.12,0.6,0.12,-1.15,-1.35,-0.8),c:e},{g:box(0.12,0.6,0.12,1.15,-1.35,-0.8),c:e},{g:box(0.22,0.7,0.22,0,2.3,0),c:e}])}
function rotorGeo(){return merge([{g:box(14.6,0.07,0.55,0,2.7,0),c:[0.35,0.35,0.33]}])}
function hulkGeo(){const k=[1,1,1],r=[1.35,0.95,0.75],b=[0.6,0.6,0.6]; // a burnt-out tank: hull, tracks, turret knocked askew, gun drooping
 return merge([{g:box(3.1,1.4,6.4,0,1.0,0),c:k},{g:box(2.7,0.8,6.0,0,0.4,0),c:b},{g:box(0.7,1.1,6.7,-1.75,0.55,0),c:b},{g:box(0.7,1.1,6.7,1.75,0.55,0),c:r},
  {g:rb(2.4,1.0,3.0,0.2,2.15,-0.3,0.55,0,0.12),c:r},{g:rb(0.26,0.26,4.4,1.0,1.9,2.2,0.55,0.32),c:k},{g:box(1.3,0.35,1.4,-1.0,1.7,-2.4),c:r}])}
function wreckGeo(){const k=[1,1,1],r=[1.3,0.95,0.78]; // a plane that came down: fuselage nosed in, a wing torn off, the tail snapped up
 return merge([{g:rb(1.6,1.5,8,0,0.3,0,0,0.3),c:k},{g:rb(5.5,0.25,2.2,3.6,0.15,0.6,0.15,0,0.28),c:r},{g:rb(3.2,0.25,1.9,-5.2,0.1,-2.6,0.8),c:k},
  {g:rb(0.22,1.8,1.4,0.2,1.9,-4.4,0,0,0.5),c:r},{g:rb(3,0.18,1.2,0.4,1.4,-4.6,0.2,0,0.25),c:k},{g:box(1.2,0.5,1.1,2.4,0.1,-5.5),c:r},{g:box(0.8,0.4,1.4,-2.2,0.1,4.4),c:k}])}
function instL(geo,n,col){const t=T();const me=new t.InstancedMesh(geo,new t.MeshLambertMaterial({vertexColors:true}),n);me.frustumCulled=false;me.count=0;const c=new t.Color(col);for(let i=0;i<n;i++)me.setColorAt(i,c);return me}
// a point on the ray from (cx,cz) along (dx,dz) where it leaves the square of half-size H*o
function rayEdge(cx,cz,dx,dz,o){const L=S.H*o;let t=1e9;if(Math.abs(dx)>1e-4){const a=((dx>0?L:-L)-cx)/dx;if(a>0&&a<t)t=a}if(Math.abs(dz)>1e-4){const b=((dz>0?L:-L)-cz)/dz;if(b>0&&b<t)t=b}if(t>=1e9)t=L;return [cx+dx*t,cz+dz*t]}
function clearSpot(x,z,dp,dh,dpt){const M=A.M;if(M&&M.hq)for(const k in M.hq){const h=M.hq[k];if(Math.hypot(x-h[0],z-h[1])<dh)return false}
 if(dpt&&M&&M.points)for(const p of M.points)if(Math.hypot(x-p.x,z-p.z)<dpt)return false;
 if(dp){const p=A.player&&A.player.pos;if(p&&Math.hypot(x-p.x,z-p.z)<dp)return false;if(Math.hypot(x-S.camP.x,z-S.camP.z)<dp)return false}return true}
function fireSlot(){for(const f of S.fires)if(!f.on&&f.dyn==='w')return f;let o=null;for(const f of S.fires)if(f.dyn==='w'&&(!o||f.age-f.life>o.age-o.life))o=f;return o}
function setFire(f,x,z,s,h,np,dark,life,fade,far){f.on=true;f.x=x;f.z=z;f.y=A.H(cl(x,-S.H,S.H),cl(z,-S.H,S.H));f.s=s;f.h=h;f.np=Math.min(np,f.cap);f.dark=dark;f.per=rnd(7,12)*(h>60?1.5:1);f.w=h>60?1:0.8;f.life=life;f.fadeT=fade;f.age=0;f.far=far;f.sd=Math.random()*10;return f}
function buildExtra(scene,q){const t=T(),xc=Object.assign({},XC.med,{light:XC[q].light}),H=S.H;S.xc=xc;
 S.vn=A.era==='vn';const wn=(A.weather&&A.weather.name)||'';S.dark=/dusk/.test(wn)||(S.fog.r+S.fog.g+S.fog.b)<0.9;
 S.fires=[];const mk=(dyn,cap)=>{const f={on:false,dyn,cap,x:0,y:0,z:0,s:1,h:1,np:0,dark:0.2,per:8,w:1,life:1e9,fadeT:1,age:0,far:false,sd:0};S.fires.push(f);return f};
 // small fires on the fields and along the edges
 for(let i=0;i<xc.fires;i++){let x=0,z=0,ok=false;const field=i<xc.fires*0.35;for(let k=0;k<14&&!ok;k++){if(field){x=rnd(-0.82,0.82)*H;z=rnd(-0.82,0.82)*H}else{const a=rnd(0,6.283),p=rayEdge(0,0,Math.sin(a),Math.cos(a),rnd(0.94,1.18));x=p[0];z=p[1]}ok=clearSpot(x,z,0,field?150:90,field?45:0)}
  if(ok)setFire(mk(false,xc.fpuff),x,z,rnd(3,5.5),rnd(16,34),xc.fpuff,rnd(0.12,0.24),1e9,1,false)}
 // burning vehicle hulks just past the edge, each with a black column
 S.hulk=instL(hulkGeo(),Math.max(1,xc.hulks),0x34302b);S.root.add(S.hulk);let nh=0;
 for(let i=0;i<xc.hulks;i++){const a=(Math.random()<0.65?S.front+rnd(-1.5,1.5):rnd(0,6.283)),p=rayEdge(0,0,Math.sin(a),Math.cos(a),rnd(1.03,1.22));const y=A.H(cl(p[0],-H,H),cl(p[1],-H,H));
  const du=S.dummy;du.position.set(p[0],y-0.3,p[1]);du.rotation.set(rnd(-0.06,0.06),rnd(0,6.283),rnd(-0.08,0.08));du.scale.setScalar(rnd(0.95,1.15));du.updateMatrix();S.hulk.setMatrixAt(nh,du.matrix);S.hulk.setColorAt(nh,S.col.setHex(0x34302b).multiplyScalar(rnd(0.8,1.1)));nh++;
  setFire(mk(false,xc.colP),p[0]+rnd(-1,1),p[1]+rnd(-1,1),rnd(3.5,6),rnd(70,140),xc.colP,rnd(0.06,0.12),1e9,1,false)}
 S.hulk.count=nh;S.hulk.visible=nh>0;S.hulk.instanceMatrix.needsUpdate=true;if(S.hulk.instanceColor)S.hulk.instanceColor.needsUpdate=true;
 // Eastern Front: the knocked-out tanks out on the field (world.js wrecks) still burning, black smoke climbing off them
 if(S.east&&A.M&&A.M.wrecks)for(const w of A.M.wrecks.slice(0,xc.hulks+1))setFire(mk(false,xc.colP),w[0]+rnd(-1,1),w[1]+rnd(-1,1),rnd(2.5,4),rnd(45,95),xc.colP,rnd(0.05,0.1),1e9,1,false);
 // shot-down plane wrecks (dynamic) and napalm fire lines (dynamic, far)
 S.wreck=instL(wreckGeo(),xc.wrecks,0x2e2c28);S.root.add(S.wreck);S.wreck.visible=false;S.wk=0;S.nwk=0;
 for(let i=0;i<xc.wrecks;i++)mk('w',xc.colP);for(let i=0;i<xc.nap;i++)mk('n',xc.fpuff+1);
 let na=0,ns=0;for(const f of S.fires){na+=4;ns+=f.cap}S.fa=bbMesh(na,true);S.fs=bbMesh(ns,false);S.root.add(S.fs.me);S.root.add(S.fa.me);
 if(xc.light){S.light=new t.PointLight(0xff7a30,0,55,2);S.root.add(S.light)}
 // aircraft for this era: fliers (VN) and planes that get shot down
 S.mk={};S.mc={};const add=(k,geo,n,col)=>{const m=inst(geo,n,col);m.visible=false;S.root.add(m);S.mk[k]=m;S.mc[k]=0};
 if(S.vn){add('ph',A.phantomGeo(),5,0xffffff);add('phs',A.phantomSmoke(),5,0x2b2a28);{const m=S.mk.phs.material;m.transparent=true;m.depthWrite=false;m.side=t.DoubleSide;S.mk.phs.renderOrder=2} // camo is in the model; two smoke trails per jet
  add('sky',skyraiderGeo(),3,0x58604a);add('huey',hueyGeo(),4,0x4a5136);add('rot',rotorGeo(),4,0x3a3a36)}
 else{add('ftr',fighterGeo(),1,0x55593f);add('stk',stukaGeo(),1,0x5e6250);add('bmb',planeGeo(),1,0x4a4c3e)}
 S.fl=[];for(let i=0;i<6;i++)S.fl.push({on:false});S.crash=null;S.trT=0;
 const R=S.cp.rate;S.tm2={kat:S.east?rnd(10,25):1e9,crash:rnd(35,70),nap:S.vn?rnd(6,14)*R:1e9,jets:S.vn?rnd(20,45)*R:1e9,heli:S.vn?rnd(12,30)*R:1e9,carpet:rnd(6,16)*R,big:rnd(4,10),hdr:rnd(2,5)};S.front2=null}
// ---- audio: one voice per jet, helicopter or falling plane, steered every frame (doppler, distance, pan) ----
function vStart(kind){const c=au();if(!c)return null;try{const V={kind,fq:[],hi:[],src:[]};const out=V.out=c.createGain();out.gain.value=0.0001;
 if(c.createStereoPanner){V.pan=c.createStereoPanner();out.connect(V.pan);V.pan.connect(AU.bus)}else out.connect(AU.bus);
 const N=r=>{const s=c.createBufferSource();s.buffer=AU.noise;s.loop=true;s.playbackRate.value=r;V.src.push(s);return s},F=(ty,f,q)=>{const b=c.createBiquadFilter();b.type=ty;b.frequency.value=f;if(q)b.Q.value=q;return b},
  G=v=>{const g=c.createGain();g.gain.value=v;return g},O=(ty,f)=>{const o=c.createOscillator();o.type=ty;o.frequency.value=f;V.src.push(o);return o},ch=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1])};
 if(kind==='jet'){ // turbine roar, the tearing hiss up close, a thin compressor whine, and the low rumble that hangs on after the pass
  const n=N(1.7),bp=F('bandpass',650,0.55),gr=G(1.0),hp=F('highpass',2300),gh=G(0.85),lp=F('lowpass',150),gl=G(1.6),w=O('sawtooth',3000),wb=F('bandpass',3000,7),gw=G(0.05);
  ch(n,bp,gr,out);ch(n,hp,gh,out);ch(n,lp,gl,out);ch(w,wb,gw,out);V.fq.push([bp.frequency,650],[w.frequency,3000],[wb.frequency,3000]);V.hi.push([gh.gain,0.85],[gw.gain,0.05])}
 else if(kind==='prop'){ // big radial: two detuned saws at firing rate, an octave below, and prop wash
  const a=O('sawtooth',98),b=O('sawtooth',101.5),s=O('square',49),lp=F('lowpass',900),g=G(0.3),n=N(1.1),bp=F('bandpass',520,0.6),gn=G(0.55);
  a.connect(lp);b.connect(lp);s.connect(lp);ch(lp,g,out);ch(n,bp,gn,out);V.fq.push([a.frequency,98],[b.frequency,101.5],[s.frequency,49],[lp.frequency,900]);V.hi.push([gn.gain,0.55])}
 else if(kind==='heli'){ // blade slap: dark noise and a low thump, each struck twice a rotor turn (~11 Hz) and dying away; turbine whine on top
  const n=N(0.8),lp=F('lowpass',760),gate=G(0.32),lfo=O('sawtooth',10.8),lg=G(-0.32),th=O('sine',64),tg=G(0.4),lg2=G(-0.4),wh=O('sine',1700),wg=G(0.016);
  ch(n,lp,gate,out);lfo.connect(lg);lg.connect(gate.gain);ch(th,tg,out);lfo.connect(lg2);lg2.connect(tg.gain);ch(wh,wg,out);
  V.fq.push([lfo.frequency,10.8],[wh.frequency,1700],[lp.frequency,760],[th.frequency,64]);V.hi.push([wg.gain,0.016])}
 else{ // 'fall': a stricken engine screaming down in pitch, misfiring, over the air roar
  const a=O('sawtooth',640),b=O('sawtooth',652),bp=F('bandpass',900,2.2),go=G(0.32),lfo=O('sine',7),lg=G(16),n=N(1.3),nb=F('bandpass',1300,0.7),gn=G(0.75),lp=F('lowpass',170),gl=G(0.9);
  a.connect(bp);b.connect(bp);ch(bp,go,out);ch(lfo,lg);lg.connect(a.frequency);lg.connect(b.frequency);ch(n,nb,gn,out);ch(n,lp,gl,out);
  V.fq.push([a.frequency,640],[b.frequency,652],[bp.frequency,900],[nb.frequency,1300]);V.hi.push([gn.gain,0.75],[go.gain,0.32])}
 for(const s of V.src){if(s.buffer)s.start(0,Math.random()*2);else s.start()}return V}catch(e){return null}}
function vSet(V,vol,ratio,br,pan){if(!V||!AU.c)return;if(V.k)vol=(V.fix||vol)*V.k;try{const t=AU.c.currentTime;V.out.gain.setTargetAtTime(Math.max(0.0001,vol),t,0.05);for(const [p,b] of V.fq)p.setTargetAtTime(b*ratio,t,0.05);for(const [p,b] of V.hi)p.setTargetAtTime(b*br,t,0.08);if(V.pan)V.pan.pan.setTargetAtTime(pan,t,0.05)}catch(e){}}
function vStop(V,fast){if(!V||!AU.c)return;try{const t=AU.c.currentTime;V.out.gain.cancelScheduledValues(t);V.out.gain.setTargetAtTime(0.0001,t,fast?0.03:0.5);for(const s of V.src)s.stop(t+(fast?0.3:2.6));
 V.src[0].onended=()=>{try{V.out.disconnect();if(V.pan)V.pan.disconnect()}catch(e){}}}catch(e){}}
// recorded jets and Hueys. A fly-past carries its own swell, so it is timed to be loudest when the aircraft is nearest;
// the Huey loop is steered like the made-up voices. null = no recording, use those; false = enough in the air already
let passes=0;function vRec(kind,f){const c=au(),heli=kind==='heli';if(!c||kind==='prop')return null;let key=heli?(Math.random()<0.5?'huey_pass':'huey_loop'):'jet_pass',r=SFX.sample(key);if(!r)return null;
 const q=S.camP,at=((q.x-f.x0)*f.dx+(q.z-f.z0)*f.dz-f.oz)/f.v,px=f.x0+f.dx*(f.v*at+f.oz)+f.dz*f.ox,pz=f.z0+f.dz*(f.v*at+f.oz)-f.dx*f.ox,dm=Math.hypot(px-q.x,pz-q.z,f.y0-q.y);if(heli&&key==='huey_pass'&&at<2){key='huey_loop';r=SFX.sample(key);if(!r)return null}
 const loop=key==='huey_loop';if(!loop&&passes>=2)return false;try{const out=c.createGain(),lp=c.createBiquadFilter(),s=c.createBufferSource(),pan=c.createStereoPanner?c.createStereoPanner():null;out.gain.value=0.0001;s.buffer=r;lp.type='lowpass';lp.frequency.value=loop?7000:Math.max(1800,14000/(1+dm/400));s.connect(lp);lp.connect(out);if(pan){out.connect(pan);pan.connect(recOut(c))}else out.connect(recOut(c));
  const V={kind,fq:[],hi:[],src:[s],out,pan,k:(heli?4:2.6)*r.gn,ps:!loop};if(loop){s.loop=true;V.fq.push([s.playbackRate,1]);s.start(0,Math.random()*r.duration)}
  else{const rt=!heli&&passes?0.93:1;s.playbackRate.value=rt;passes++;s.addEventListener('ended',()=>{passes--});V.fix=f.K*Math.pow(Math.min(1,f.ref/(dm+f.ref*0.25)),1.15);const w=at+dm/343-(heli?9.5:5.4/rt);s.start(c.currentTime+Math.max(0,w),Math.max(0,-w))}return V}catch(e){return null}}
// heard where it was when the sound left it (d/343 ago), with doppler from its speed toward the listener
function hear(V,x,y,z,vx,vy,vz,K,ref,br,pm){if(!V)return;const c=S.camP;let dx=x-c.x,dy=y-c.y,dz=z-c.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;const lag=Math.min(d/343,8);dx-=vx*lag;dy-=vy*lag;dz-=vz*lag;d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;
 const vr=-(vx*dx+vy*dy+vz*dz)/d;vSet(V,K*Math.pow(Math.min(1,ref/(d+ref*0.25)),1.15),cl(343/(343-cl(vr,-280,250)),0.62,1.9)*(pm||1),Math.exp(-d/br),cl((dx*S.right[0]+dz*S.right[1])/d,-1,1)*0.8)}
// napalm arriving: a deep whoosh as the fuel catches, then a long rolling roar and a thump, late by distance
function napalmSnd(d,pan){const c=au();if(!c||(AU.big|0)>=5)return;const rec=SFX.sample('napalm');if(rec){AU.big=(AU.big|0)+1;const o=recOut(c,pan);play(c,rec,c.currentTime+Math.min(d/343,2.6)+0.02,rnd(0.9,1.05),1.7*rec.gn*Math.max(0.45,Math.min(1,1500/(d+500))),Math.max(1500,9000/(1+d/900)),o,()=>{AU.big--;o.disconnect()});return}try{AU.big=(AU.big|0)+1;const t=c.currentTime+Math.min(d/343,2.6)+0.02,pk=0.7*Math.max(0.45,Math.min(1,1500/(d+500))),out=panned(c,pan);
 const s1=c.createBufferSource();s1.buffer=AU.noise;s1.loop=true;s1.playbackRate.value=0.8;const bp=c.createBiquadFilter();bp.type='bandpass';bp.Q.value=0.8;bp.frequency.setValueAtTime(170,t);bp.frequency.exponentialRampToValueAtTime(950,t+0.7);bp.frequency.exponentialRampToValueAtTime(300,t+2);
 const g1=c.createGain();g1.gain.setValueAtTime(0.0001,t);g1.gain.exponentialRampToValueAtTime(pk*0.9,t+0.18);g1.gain.exponentialRampToValueAtTime(0.0001,t+2.2);
 const s2=c.createBufferSource();s2.buffer=AU.noise;s2.loop=true;s2.playbackRate.value=0.42;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(240,t);lp.frequency.exponentialRampToValueAtTime(560,t+1);lp.frequency.exponentialRampToValueAtTime(150,t+6);
 const g2=c.createGain();g2.gain.setValueAtTime(0.0001,t);g2.gain.exponentialRampToValueAtTime(pk,t+0.4);g2.gain.setValueAtTime(pk,t+1.4);g2.gain.exponentialRampToValueAtTime(0.0001,t+6.5);
 const o=c.createOscillator();o.frequency.setValueAtTime(44,t);o.frequency.exponentialRampToValueAtTime(26,t+1.5);const og=c.createGain();og.gain.setValueAtTime(0.0001,t);og.gain.exponentialRampToValueAtTime(pk*0.9,t+0.06);og.gain.exponentialRampToValueAtTime(0.0001,t+1.8);
 s1.connect(bp);bp.connect(g1);g1.connect(out);s2.connect(lp);lp.connect(g2);g2.connect(out);o.connect(og);og.connect(out);s1.start(t,Math.random());s1.stop(t+2.3);s2.start(t,Math.random()*2);s2.stop(t+6.6);o.start(t);o.stop(t+1.9);
 s2.onended=()=>{AU.big--;try{for(const n of[s1,bp,g1,s2,lp,g2,o,og])n.disconnect();if(out!==AU.bus)out.disconnect()}catch(e){}}}catch(e){}}
// a stick of bombs walking across the far country: one voice, its level struck again for every bomb, a long roll at the end
function carpetSnd(d,gaps,pan){const c=au();if(!c||(AU.big|0)>=5)return;try{AU.big=(AU.big|0)+1;const t0=c.currentTime+Math.min(d/343,9)+0.02,pk=0.55*Math.min(1,2600/(d+900)),out=panned(c,pan);
 const s=c.createBufferSource();s.buffer=AU.noise;s.loop=true;s.playbackRate.value=0.55;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.max(70,520/(1+d/1600));const g=c.createGain();g.gain.value=0;
 const o=c.createOscillator();o.frequency.value=rnd(38,48);const og=c.createGain();og.gain.value=0;let t=t0;
 for(const gp of gaps){t+=gp;const v=pk*rnd(0.6,1);g.gain.setTargetAtTime(v,t,0.01);g.gain.setTargetAtTime(v*0.32,t+0.05,0.22);og.gain.setTargetAtTime(v*0.85,t,0.01);og.gain.setTargetAtTime(0.0001,t+0.06,0.25)}
 g.gain.setTargetAtTime(0.0001,t+0.4,1.3);og.gain.setTargetAtTime(0.0001,t+0.4,0.4);s.connect(lp);lp.connect(g);g.connect(out);o.connect(og);og.connect(out);s.start(t0,Math.random()*2);s.stop(t+6.5);o.start(t0);o.stop(t+6.5);
 s.onended=()=>{AU.big--;try{s.disconnect();lp.disconnect();g.disconnect();o.disconnect();og.disconnect();if(out!==AU.bus)out.disconnect()}catch(e){}}}catch(e){}}
// ---- events ----
function carpet(){const a=S.front+rnd(-1.3,1.3)+(Math.random()<0.3?Math.PI:0),r=rnd(2800,5600),p=farPoint(a,r),la=rnd(0,6.283),lx=Math.sin(la),lz=Math.cos(la),n=10+(Math.random()*16|0),sp=rnd(25,45),gaps=[];let t=0;
 for(let i=0;i<n;i++){const gp=i?rnd(0.07,0.26):0;gaps.push(gp);t+=gp;const x=p[0]+lx*(i-n/2)*sp+rnd(-15,15),z=p[1]+lz*(i-n/2)*sp+rnd(-15,15);later(t,5,x,A.H(cl(x,-S.H,S.H),cl(z,-S.H,S.H)),z,i%3===0?1:0)}
 lateCarpet(p[0],p[1],gaps)}
function bigBoom(){const a=rnd(0,6.283),p=farPoint(a,rnd(2400,6000)),y=A.H(cl(p[0],-S.H,S.H),cl(p[1],-S.H,S.H));if(S.dark||Math.random()<0.4)later(0,6,p[0],y,p[1]);lateBoom(p[0],y,p[1],2)}
function flier(kind,mesh,x0,z0,dx,dz,y0,v,len,ox,oz,voice){const f=S.fl.find(q=>!q.on);if(!f)return null;Object.assign(f,{on:true,kind,mesh,x0,z0,dx,dz,y0,v,len,ox,oz,s:0,drop:-1,dropped:false,climb:0,V:null,K:voice==='jet'?0.85:voice==='heli'?0.5:0.6,ref:voice==='heli'?140:180,br:voice==='heli'?500:700,hx:0,hz:0,fire:null});if(voice){const r=vRec(voice,f);f.V=r===null?vStart(voice):r||null}return f}
// napalm: a jet comes in low along the edge of the map, its canisters tumble ahead and the jungle beyond goes up in a rolling wall of fire
function napalm(){const c=S.camP;let a,p;if(S.front2){const e=S.front2;a=Math.atan2(e[0],e[1]);p=rayEdge(c.x,c.z,e[0],e[1],rnd(1.12,1.22))}else{a=Math.random()<0.7?S.front+rnd(-1.3,1.3):rnd(0,6.283);p=rayEdge(0,0,Math.sin(a),Math.cos(a),rnd(1.08,1.3))}
 const tx=p[0],tz=p[1],sg=Math.random()<0.5?-1:1;let dx=0,dz=0;if(Math.abs(tx)>=Math.abs(tz))dz=sg;else dx=sg;const ty=A.H(cl(tx,-S.H,S.H),cl(tz,-S.H,S.H));
 const ph=Math.random()<0.7,v=ph?rnd(165,190):rnd(100,115),s0=2400,n=Math.random()<0.6?(Math.random()<0.35&&S.cp.rate<1.2?3:2):1;
 for(let i=0;i<n;i++){const f=flier('nap',ph?'ph':'sky',tx-dx*s0,tz-dz*s0,dx,dz,ty+rnd(50,75),v,4800,i?rnd(-25,25):0,i?-rnd(450,600):0,ph?'jet':'prop');if(!f)break;f.drop=s0-150-f.oz+i*rnd(150,260);f.ty=ty;if(S.fAt)f.s=Math.max(0,f.drop-f.v*S.fAt)}S.fAt=0}
function ignite(f,x,z){const L=rnd(280,480),m=10+(Math.random()*5|0),y=A.H(cl(x,-S.H,S.H),cl(z,-S.H,S.H));
 for(let j=0;j<m;j++){const u=j/(m-1),px=x+f.dx*(u*L-20)+rnd(-10,10)+f.dz*rnd(-12,12),pz=z+f.dz*(u*L-20)+rnd(-10,10)+f.dx*rnd(-12,12);later(1.0+j*rnd(0.05,0.08),4,px,y,pz,j===0?1:0)}
 const nf=Math.min(5,S.xc.nap>>1);for(let j=0;j<nf;j++){const u=(j+0.5)/nf,sl=S.fires.find(q=>q.dyn==='n'&&!q.on)||S.fires.filter(q=>q.dyn==='n').sort((a,b)=>(b.age/b.life)-(a.age/a.life))[0];if(!sl)break;
  setFire(sl,x+f.dx*(u*L-20),z+f.dz*(u*L-20),rnd(22,34),rnd(170,260),S.xc.fpuff+1,0.04,rnd(22,36),22,true).age=-(1.4+j*0.25)}}
function jets(){const a=rnd(0,6.283),dx=Math.sin(a),dz=Math.cos(a),lat=rnd(-0.6,0.6)*S.H,len=2*S.H+4200,y=rnd(200,300)+A.H(0,0),v=rnd(195,225),n=1+(Math.random()<0.65?1:0);
 for(let i=0;i<n;i++)flier('jet','ph',-dx*len/2+dz*lat,-dz*len/2-dx*lat,dx,dz,y+i*rnd(-10,15),v,len,i?rnd(30,45)*(Math.random()<0.5?-1:1):0,i?-rnd(35,60):0,'jet')}
function helis(){const a=rnd(0,6.283),dx=Math.sin(a),dz=Math.cos(a),sd=Math.random()<0.5?-1:1,lat=sd*S.H*rnd(0.95,1.4),len=2*S.H*1.6+2600,y=rnd(70,140)+A.H(0,0),n=1+(Math.random()*3|0);
 for(let i=0;i<n;i++)flier('heli','huey',-dx*len/2+dz*lat,-dz*len/2-dx*lat,dx,dz,y+rnd(-8,8),rnd(44,52),len,i?(i%2?-1:1)*rnd(30,50):0,-i*rnd(40,60),i===0?'heli':null)}
// a plane is hit and comes down: trailing fire and smoke it dives or spirals onto the battlefield, blows up and burns
function crashStart(){const c=S.camP,H=S.H;let tx=0,tz=0,ok=false,hd=rnd(0,6.283);
 if(S.front2){const e=S.front2;const d=rnd(230,330),l=rnd(-60,60);tx=c.x+e[0]*d+e[1]*l;tz=c.z+e[1]*d-e[0]*l;ok=Math.abs(tx)<H*0.95&&Math.abs(tz)<H*0.95;hd=Math.atan2(e[0],e[1])+(Math.random()<0.5?1:-1)*Math.PI/2}
 for(let k=0;k<30&&!ok;k++){tx=rnd(-0.82,0.82)*H;tz=rnd(-0.82,0.82)*H;ok=clearSpot(tx,tz,170,170,0)}if(!ok)return false;
 let key,big=false,heli=false;if(S.vn){const r=Math.random();key=r<0.5?'ph':r<0.65?'sky':'huey';heli=key==='huey'}else{const r=Math.random();key=r<0.45||A.iwo&&r<0.7?'ftr':r<0.7?'stk':'bmb';big=key==='bmb'}
 const ty=A.H(tx,tz),L=heli?rnd(120,240):big?rnd(700,1000):rnd(550,900),h0=heli?rnd(150,220):big?rnd(380,480):rnd(300,420),D=heli?rnd(7,10):big?rnd(13,17):rnd(10,14);
 const col=S.vn?(heli?0x4a5136:key==='ph'?0xffffff:0x58604a):S.desert?(key==='bmb'?0x7a6e54:Math.random()<0.5?0x8a7a5a:0x6e6a52):key==='stk'?0x5e6250:key==='bmb'?0x4a4c3e:(Math.random()<0.5?0x55593f:0x676b63);
 S.crash={key,tx,tz,ty,hd,dx:Math.sin(hd),dz:Math.cos(hd),L,h0,D,t:0,R:!heli&&!big&&Math.random()<0.45?rnd(60,120):0,w:rnd(0.6,1.0)*(Math.random()<0.5?-1:1),roll:0,rr:heli?0:big?rnd(0.3,0.6):rnd(1.5,3.4)*(Math.random()<0.5?-1:1),
  heli,big,col,px:0,py:0,pz:0,vx:0,vy:0,vz:0,first:true,V:vStart(heli?'heli':'fall'),sc:big?1.3:heli?1.1:1.15};if(S.fAt){S.crash.t=Math.min(S.fAt,D-0.3);S.fAt=0}return true}
function crashPos(C,u,o){const al=-C.L*(1-u),y=C.ty+C.h0*(1-Math.pow(u,C.heli?1.3:1.6)),r=C.R*(1-u),an=C.w*C.t,px=r*Math.sin(an),pz=r*(Math.cos(an)-1);
 o[0]=C.tx+C.dx*(al+pz)+C.dz*px;o[1]=y;o[2]=C.tz+C.dz*(al+pz)-C.dx*px}
const TMP=[0,0,0];
function impact(C){const x=C.tx,z=C.tz,y=C.ty,b=C.big?1.4:C.heli?0.9:1;
 emit(S.pa,true,x,y+6,z,opt(0.3,40*b,120*b,1,0.86,0.55,1));emit(S.pa,true,x,y+14,z,opt(0.8,90*b,170*b,1,0.5,0.2,0.45));
 for(let i=0;i<4;i++)emit(S.pa,true,x+rnd(-8,8)*b,y+rnd(4,12),z+rnd(-8,8)*b,opt(rnd(1.2,1.9),14*b,rnd(40,60)*b,1,rnd(0.42,0.58),0.13,0.95,rnd(6,12)));
 for(let i=0;i<4;i++)emit(S.pn,false,x+rnd(-10,10),y+rnd(10,25),z+rnd(-10,10),opt(rnd(8,13),18*b,rnd(80,120)*b,0.07,0.065,0.06,0.75,rnd(5,9),0.22));
 emit(S.pn,false,x,y+4,z,opt(3.5,22*b,70*b,0.46,0.41,0.33,0.6,3,0.5,1.7,0.6));
 const d=camDist(x,y,z);lateBoom(x,y,z,2);try{if(window.SFX&&SFX.heBurst)SFX.heBurst({x,y,z},C.big?2.8:2.3)}catch(e){}if(d<450)A.shake=Math.max(A.shake||0,0.45*(1-d/450));
 const du=S.dummy,i=S.wk;du.position.set(x,y-0.2,z);du.rotation.set(0,C.hd+rnd(-0.4,0.4),0);du.scale.setScalar(C.big?1.6:C.heli?1.05:1.1);du.updateMatrix();S.wreck.setMatrixAt(i,du.matrix);S.wreck.setColorAt(i,S.col.setHex(0x2e2c28).multiplyScalar(rnd(0.85,1.1)));
 S.wk=(i+1)%S.xc.wrecks;S.nwk=Math.min(S.xc.wrecks,S.nwk+1);S.wreck.count=S.nwk;S.wreck.visible=true;S.wreck.instanceMatrix.needsUpdate=true;if(S.wreck.instanceColor)S.wreck.instanceColor.needsUpdate=true;
 const f=fireSlot();if(f)setFire(f,x+rnd(-1.5,1.5),z+rnd(-1.5,1.5),rnd(4.5,6.5)*(C.big?1.3:1),rnd(80,130),S.xc.colP,rnd(0.05,0.1),rnd(80,140),40,false)}
function put(k,x,y,z,yaw,pitch,roll,sc,R,col){const m=S.mk[k];if(!m||S.mc[k]>=m.instanceMatrix.count)return;setInst(m,S.mc[k]++,x,y,z,yaw,pitch,roll,sc,R,col)}
function stepExtra(dt,R){const tm=S.tm2,cp=S.cp;
 const vk=S.vn?1:0; // Vietnam: the air war never lets up (more napalm, more bombing, more planes coming down); the caps still scale with the phone tier
 if((tm.kat-=dt)<=0){katyusha();tm.kat=rnd(30,60)*cp.rate}
 if((tm.crash-=dt)<=0){tm.crash=(!S.crash&&crashStart())?(vk?rnd(55,140):rnd(90,240)):8;S.front2=null}
 if((tm.nap-=dt)<=0){napalm();S.front2=null;tm.nap=(vk?rnd(13,32):rnd(28,65))*cp.rate}
 if((tm.jets-=dt)<=0){jets();tm.jets=rnd(35,80)*cp.rate}
 if((tm.heli-=dt)<=0){helis();tm.heli=rnd(40,95)*cp.rate}
 if((tm.carpet-=dt)<=0){carpet();tm.carpet=(vk?rnd(11,28):rnd(20,48))*cp.rate}
 if((tm.big-=dt)<=0){bigBoom();if(vk&&Math.random()<0.35)bigBoom();tm.big=Math.random()<(vk?0.45:0.3)?rnd(1.2,3.5):(vk?rnd(3.5,9):rnd(6,15))}
 if((tm.hdr-=dt)<=0){tm.hdr=rnd(7,16);if(!S.vn&&AU.c){if(!S.hdr)S.hdr=droneStart();if(S.hdr)try{const t=AU.c.currentTime,v=Math.random()<0.3?0.0001:rnd(0.035,0.08),k=rnd(0.72,0.84);S.hdr.g.gain.setTargetAtTime(v,t,3);if(S.hdr.rec)S.hdr.rec.playbackRate.setTargetAtTime(k,t,4);else for(let i=0;i<4;i++)S.hdr.os[i].frequency.setTargetAtTime(S.hdr.base[i]*k,t,4)}catch(e){}}}
 for(const k in S.mc)S.mc[k]=0;
 // fliers
 for(const f of S.fl){if(!f.on)continue;f.s+=f.v*dt;const s=f.s+f.oz,x=f.x0+f.dx*s+f.dz*f.ox,z=f.z0+f.dz*s-f.dx*f.ox,yaw=Math.atan2(f.dx,f.dz);
  if(f.drop>0&&!f.dropped&&f.s>=f.drop){f.dropped=true;ignite(f,x+f.dx*150,z+f.dz*150)}
  let vy=0,pitch=f.kind==='heli'?0.07:0;if(f.dropped&&f.climb<260){vy=f.v*0.28;f.climb+=vy*dt;pitch=-0.26}if(f.mesh==='ph'){f.pit=(f.s<f.v*dt*1.5?0:f.pit||0);f.pit+=(pitch-f.pit)*Math.min(1,dt*2.2);pitch=f.pit}const y=f.y0+f.climb+(f.kind==='heli'?Math.sin(S.time*0.8+f.ox)*1.5:0);
  const roll=f.kind==='heli'?Math.sin(S.time*0.6+f.oz)*0.04:f.dropped&&f.climb<260?0.25*Math.sign(f.dx+f.dz):0;
  put(f.mesh,x,y,z,yaw,pitch,roll,f.mesh==='huey'?1.15:1.2,R,f.mesh==='ph'?0xffffff:f.mesh==='sky'?0x58604a:0x4a5136);if(f.mesh==='ph')put('phs',x,y,z,yaw,pitch,0,1.2,R,0x2b2a28);if(f.mesh==='huey')put('rot',x,y,z,yaw+S.time*34+f.ox,pitch,roll,1.15,R,0x3a3a36);
  if(f.V){const fd=Math.min(1,f.s/500,(f.len-f.s)/500);hear(f.V,x,y,z,f.dx*f.v,vy,f.dz*f.v,f.K*Math.max(0,fd),f.ref,f.br)}
  if(f.s>f.len){vStop(f.V);f.V=null;f.on=false}}
 // the falling plane
 const C=S.crash;if(C){C.t+=dt;const u=Math.min(1,C.t/C.D);crashPos(C,u,TMP);const x=TMP[0],y=TMP[1],z=TMP[2];
  if(C.first){C.first=false;C.vx=C.dx*C.L/C.D;C.vz=C.dz*C.L/C.D;C.vy=0}else if(dt>0){C.vx=(x-C.px)/dt;C.vy=(y-C.py)/dt;C.vz=(z-C.pz)/dt}C.px=x;C.py=y;C.pz=z;
  C.roll+=C.rr*dt*(0.4+u);const hz=Math.hypot(C.vx,C.vz),yaw=C.heli?C.hd+C.t*(1.5+u*3):Math.atan2(C.vx,C.vz),pitch=C.heli?0.15+u*0.2:Math.atan2(-C.vy,hz||1);
  put(C.key,x,y,z,yaw,pitch,C.heli?Math.sin(C.t*2)*0.25:C.roll,C.sc,R,C.col);if(C.heli)put('rot',x,y,z,yaw+S.time*25,pitch,0.2,1.1,R,0x3a3a36);
  if((S.trT-=dt)<=0){S.trT=0.045;const b=C.big?1.4:1;emit(S.pa,true,x+rnd(-1,1),y,z+rnd(-1,1),opt(0.55,4*b,10*b,1,rnd(0.45,0.6),0.14,0.95,0,0,1,1));
   emit(S.pn,false,x-C.vx*0.03,y,z-C.vz*0.03,opt(rnd(3.5,5),5*b,rnd(26,36)*b,0.06,0.055,0.05,0.75,1.5,0.2))}
  if(C.V)hear(C.V,x,y,z,C.vx,C.vy,C.vz,(C.heli?0.55:0.75)*Math.min(1,C.t/0.8),150,C.heli?500:650,C.heli?1:1.3-0.55*u);
  if(u>=1){impact(C);vStop(C.V,true);S.crash=null}}
 for(const k in S.mk){const m=S.mk[k];m.count=S.mc[k];m.visible=S.mc[k]>0;if(S.mc[k]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}}
function packFire(dt,R){const A1=S.fa,B1=S.fs;A1.k=0;B1.k=0;const fc=S.fog,tt=S.time;let best=1e9,bf=null,bfl=1;
 for(const f of S.fires){if(!f.on)continue;f.age+=dt;if(f.age<0)continue;if(f.age>f.life+f.fadeT){f.on=false;continue}
  const live=f.age<f.life?Math.min(1,f.age/1.2):Math.max(0,1-(f.age-f.life)/6),smk=f.age<f.life?Math.min(1,f.age/2):1-(f.age-f.life)/f.fadeT,d=camDist(f.x,f.y,f.z),k=1-haze(d)*0.6,s=f.s;
  if(live>0.01){const fl=0.74+0.26*Math.sin(tt*11+f.sd)*Math.sin(tt*6.3+f.sd*2),u=(tt*1.5+f.sd)%1;
   wr(A1,f.x,f.y+s*0.4,f.z,s*1.15,s*1.35,1*k,0.6*k,0.18*k,0.9*fl*live,f.sd,R);
   wr(A1,f.x,f.y+s*0.18,f.z,s*0.65,s*0.6,1*k,0.86*k,0.5*k,0.85*fl*live,f.sd+1,R);
   wr(A1,f.x+S.wind[0]*u*2,f.y+s*(0.7+u*1.3),f.z+S.wind[1]*u*2,s*0.75*(1-u*0.5),s*0.95,1*k,0.45*k,0.1*k,0.75*(1-u)*fl*live,f.sd+2,R);
   wr(A1,f.x,f.y+s*0.6,f.z,s*3.4,s*2.3,1*k,0.42*k,0.1*k,0.2*fl*live,f.sd+3,R);
   if(!f.far&&d<best){best=d;bf=f;bfl=fl*live}}
  if(smk>0.01)for(let i=0;i<f.np;i++){const u=((tt/f.per)+i/f.np)%1,h=u*f.h,y=f.y+s*0.7+h,x=f.x+S.wind[0]*h*0.35,z=f.z+S.wind[1]*h*0.35,sz=(s*1.3+h*0.42)*f.w;
   const a=Math.min(1,u/0.1)*Math.pow(1-u,1.1)*0.78*smk,dd=camDist(x,y,z),hz=haze(dd)*0.8,sh=f.dark+u*0.24;
   wr(B1,x,y,z,sz,sz*1.15,sh+(fc.r-sh)*hz,sh*0.96+(fc.g-sh*0.96)*hz,sh*0.9+(fc.b-sh*0.9)*hz,a,i+f.sd,R)}}
 flush(A1);flush(B1);
 if(S.light){if(bf&&best<170){S.light.position.set(bf.x,bf.y+3+bf.s*0.3,bf.z);S.light.distance=30+bf.s*8;S.light.intensity=(0.9+bf.s*0.12)*bfl}else S.light.intensity=0}}

// ---------- dispose ----------
function dispose(){jungleStop();if(S){droneStop(S.form&&S.form.dr);bedStop();droneStop(S.hdr);if(S.fl)for(const f of S.fl)if(f.on)vStop(f.V,true);if(S.crash)vStop(S.crash.V,true);const sc=S.scene;if(sc&&S.root)sc.remove(S.root);
 if(S.root)S.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();if(o.dispose&&o.isInstancedMesh)o.dispose()})}else bedStop();S=null}
// test hook: force the next events soon
// force(): every event soon. force(kind,{front:true}): one of 'napalm','planecrash','jets','heli','carpet','boom', aimed where the camera looks
function force(kind,o){if(!S)return;const K={napalm:'nap',planecrash:'crash',crash:'crash',jets:'jets',heli:'heli',carpet:'carpet',boom:'big'};
 if(!kind){for(const k in S.tm)if(S.tm[k]<1e8)S.tm[k]=Math.min(S.tm[k],0.05);for(const k in S.tm2)if(S.tm2[k]<1e8)S.tm2[k]=Math.min(S.tm2[k],0.05);return}
 const k=K[kind];if(!k)return;if(k==='crash'&&S.crash){vStop(S.crash.V,true);S.crash=null}S.tm2[k]=0;S.front2=o&&o.front&&(k==='crash'||k==='nap')?[S.fwd[0],S.fwd[1]]:null;S.fAt=o&&o.at||0} // at: skip ahead (s) into a crash or a napalm run
A.ambience={init,update,dispose,force,get state(){return S},geo:{huey:hueyGeo,rotor:rotorGeo}}; // geo: helis.js builds its UH-1s from these
})(window.AH);
