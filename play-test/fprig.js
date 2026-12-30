// First-person rig: puts the clay guns and hands (fpguns.js, fpmodels.js) in the player's hands and moves them: kick, bolt, reloads, muzzle flash, brass.
(function(A){
const T=window.THREE,D2R=Math.PI/180,clamp=A.clamp,S=A.Soldier.prototype,F=A.FPK,FP=A.FP,{V3,U,ease,mix}=F;
const Q=T.Quaternion,_a=new V3(),_b=new V3(),_c=new V3(),_m=new T.Matrix4(),_q=new Q(),_p=new V3();
const SKIN=FP.skin={def:'.47,.265,.175',JPN:'.45,.27,.165',VN:'.43,.25,.15'};
const skinOf=p=>A.era==='vn'&&p.team==='GER'?SKIN.VN:p.team==='GER'&&A.axis==='JPN'?SKIN.JPN:p.tone&&p.team!=='GER'?TONE[p.tone]:SKIN.def;
// a hand's place: palm point, where the fingers point, where the back of the hand faces
const PALM=new V3(0,-.016,-.058),basis=(f,b)=>{const z=_a.set(-f[0],-f[1],-f[2]).normalize().clone(),y=_b.set(...b).addScaledVector(z,-_b.dot(z)).normalize().clone(),x=new V3().crossVectors(y,z);return new Q().setFromRotationMatrix(_m.makeBasis(x,y,z))};
const H=F.H=(pose,at,f,b)=>({pose,at:new V3(...at),q:basis(f,b)});
// the same, but told where the finger tips meet (on a knob, a clip, a magazine) instead of where the palm is
const TIP={knob:[-.022,-.024,-.036],pinch:[-.028,-.060,-.052],thumb:[-.056,-.046,-.048],belt:[-.028,-.060,-.052],mag:[-.012,-.030,-.026],flat:[0,-.004,-.050]};
F.HT=(pose,at,f,b,left)=>{const h=H(pose,at,f,b),t=TIP[pose];h.at.sub(new V3(t[0]*(left?-1:1),t[1],t[2]).multiplyScalar(FP.hand).applyQuaternion(h.q));return h};
// The hands were closed on every gun beforehand until the skin touched wood or steel (tool: t/fit.py). fpfit.js holds, per gun, hand and pose: a small shift and turn of the hand, the bend of each finger, and the thumb
const fk=(d,s,n)=>(d.fit||'')+'.'+s+n,_r=new V3();
const fitH=F.fitHand=(H,d,s)=>{if(!H||F.NOFIT||H.fit)return H;const k=fk(d,s,H.pose),t=F.FIT&&F.FIT[k];if(!t)return H;if(!F.POSE[k])F.POSE[k]={f:[0,1,2,3].map(i=>t[2].slice(i*3,i*3+3)),t:[0,1,2].map(i=>t[3].slice(i*3,i*3+3))};_r.set(...t[1]);const a=_r.length();return {fit:1,pose:k,at:new V3(...t[0]).applyQuaternion(H.q).add(H.at),q:H.q.clone().multiply(new Q().setFromAxisAngle(_r.multiplyScalar(1/(a||1)),a))}};
const fitT=(tl,d)=>{for(const s of['R','L'])if(tl[s])tl[s]=tl[s].map(k=>k[1]?[k[0],fitH(k[1],d,s),...k.slice(2)]:k);return tl};
// hands still to be made, a few milliseconds of work at a time
const todo=[];let busy=0;const work=()=>{const t=performance.now();while(todo.length&&performance.now()-t<3)if(todo[0].next().done)todo.shift();if(todo.length)setTimeout(work,16);else busy=0},want=(n,left,skin,now)=>{const q=F.handSteps(n,left,skin);now?todo.unshift(q):todo.push(q);if(!busy){busy=1;setTimeout(work,60)}};
const NONE=new T.BufferGeometry();
// the wrist: rings along the arm [length from the palm, half width, half height]; ring WS is where the cuff opens
const WN=18,WS=9,WR=[[0,.0290,.0175],[.010,.0312,.0205],[.020,.0308,.0212],[.028,.0296,.0207],[.036,.0282,.0200],[.044,.0271,.0195],[.052,.0265,.0193],[.060,.0262,.0194],[.068,.0262,.0197],[.076,.0263,.0201],[.092,.0266,.0208],[.112,.0270,.0215]],_t=new Q();FP.flex=1.2;FP.side=.5;
const soft=(a,m)=>m*Math.tanh(a/m);
const wristGeo=()=>{const g=new T.BufferGeometry(),n=WR.length*WN,k=new Float32Array(n*2),I=[];for(let i=0;i<n;i++){k[i*2]=2;k[i*2+1]=1-.45*clamp((WR[i/WN|0][0]-.064)/.012,0,1)}for(let r=0;r<WR.length-1;r++)for(let i=0;i<WN;i++){const j=(i+1)%WN,a=r*WN+i,b=r*WN+j;I.push(a,b,a+WN,b,b+WN,a+WN)}
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aC',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aK',new T.BufferAttribute(k,2));g.setIndex(I);const rp=[],rn=[];for(const [L,rx,ry]of WR)for(let i=0;i<WN;i++){const t=i/WN*6.28319;rp.push(Math.cos(t)*rx,Math.sin(t)*ry-.002,L-.012);rn.push(Math.cos(t),Math.sin(t),0)}F.rest(g,rp,rn);return g};
function arm(g,left,skin,sleeve,lite){const o=new T.Group(),m=new T.Mesh(NONE,F.clay()),s=new T.Mesh(F.sleeveGeo(sleeve),F.clay());w=new T.Mesh(wristGeo(),F.clay());m.frustumCulled=s.frustumCulled=w.frustumCulled=false;m.scale.setScalar(FP.hand);w.scale.setScalar(FP.hand);o.add(m,s,w);g.add(o);o.h=m;o.w=w;o.s=s;o.left=left;o.skin=skin;return o}
function putArm(o,h,elbow,inv){if(o.pose!==h.pose){o.pose=h.pose;o.h.geometry=F.handPart(h.pose,o.left,o.skin)}
 o.h.quaternion.copy(h.q);_p.copy(PALM);if(o.left)_p.x*=-1;o.h.position.copy(h.at).sub(_p.multiplyScalar(FP.hand).applyQuaternion(h.q));
 o.w.quaternion.copy(h.q);o.w.position.copy(o.h.position);
 // the wrist: a piece of skin that bends in an arc from the heel of the hand into the sleeve, never further than a real wrist goes
 const W=o.w.geometry,P=W.attributes.position;if(o.wS!==o.skin){o.wS=o.skin;const c=o.skin.split(',').map(Number),C=W.attributes.aC;for(let i=0;i<C.count;i++)C.setXYZ(i,c[0],c[1],c[2]);C.needsUpdate=true}
 _c.set(0,0,.05).applyQuaternion(h.q).add(o.h.position);_a.copy(elbow).applyMatrix4(inv).sub(_c).normalize().applyQuaternion(_q.copy(h.q).invert()); // where the elbow is, seen from the hand
 const xy=Math.hypot(_a.x,_a.y)||1e-6,cx=_a.x/xy,cy=_a.y/xy,th=soft(Math.acos(clamp(_a.z,-1,1)),1/Math.hypot(cx/FP.side,cy/FP.flex));
 o.eD=(o.eD||new V3()).copy(_a);_a.set(cx*Math.sin(th),cy*Math.sin(th),Math.cos(th));_q.setFromUnitVectors(_b.set(0,0,1),_a);o.off=o.eD.angleTo(_a);
 _c.set(0,-.002,-.012);let z=0;for(let k=0;k<WR.length;k++){const [L,rx,ry]=WR[k],b=ease(clamp((L-.018)/.050,0,1)),bm=ease(clamp(((L+z)/2-.018)/.050,0,1));_t.identity().slerp(_q,bm);_c.add(_b.set(0,0,L-z).applyQuaternion(_t));z=L;_t.identity().slerp(_q,b);
  if(k===WS)o.s.position.copy(_c).multiplyScalar(FP.hand).applyQuaternion(h.q).add(o.h.position);
  for(let i=0;i<WN;i++){const t=i/WN*6.28319;_b.set(Math.cos(t)*rx,Math.sin(t)*ry,0).applyQuaternion(_t).add(_c);P.setXYZ(k*WN+i,_b.x,_b.y,_b.z)}}
 P.needsUpdate=true;W.computeVertexNormals();
 _a.multiplyScalar(1).applyQuaternion(h.q);o.s.position.addScaledVector(_a,-.012);o.s.quaternion.copy(h.q).multiply(_q)}
F.arm=arm;F.putArm=putArm;
// ---------- key frames. A track: [[time 0..1, value...], ...] ----------
const num=(tr,t)=>{if(!tr)return 0;let i=0;while(i<tr.length-1&&tr[i+1][0]<=t)i++;const a=tr[i],b=tr[i+1];if(t<=a[0]||!b)return a[1];return mix(a[1],b[1],(b[2]?x=>x:ease)((t-a[0])/(b[0]-a[0])))};
const vec=(tr,t,out)=>{let i=0;if(!tr){out.fill(0);return out}while(i<tr.length-1&&tr[i+1][0]<=t)i++;const a=tr[i],b=tr[i+1],k=!b||t<=a[0]?0:ease((t-a[0])/(b[0]-a[0]));for(let j=0;j<6;j++)out[j]=mix(a[j+1]||0,b?b[j+1]||0:0,k)||0;if(!b)for(let j=0;j<6;j++)out[j]=a[j+1]||0;return out};
const hnd=(tr,t,rest,out)=>{if(!tr){out.pose=rest.pose;out.at.copy(rest.at);out.q.copy(rest.q);return out}let i=0;while(i<tr.length-1&&tr[i+1][0]<=t)i++;const a=tr[i][1]||rest,B=tr[i+1],b=B?B[1]||rest:a,k=!B||t<=tr[i][0]?0:ease((t-tr[i][0])/(B[0]-tr[i][0]));out.pose=k>.6?b.pose:a.pose;out.at.lerpVectors(a.at,b.at,k);out.q.slerpQuaternions(a.q,b.q,k);return out};
// ---------- flash ----------
const FV='varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',FF=`precision highp float;varying vec2 u;uniform float s,k;uniform sampler2D uN;uniform mat3 uGr;
void main(){float r=length(u),a=atan(u.y,u.x);float n=texture2D(uN,vec2(a*.32+s,r*.18+s*1.7)).r,e=.42+.30*pow(abs(cos(a*2.5+s*9.)),5.)+.34*(n-.4);e*=k;float d=r/e;if(d>1.)discard;vec3 c=mix(vec3(1.,.97,.80),vec3(1.,.70,.16),smoothstep(.30,.62,d));c=mix(c,vec3(.93,.27,.03),smoothstep(.66,.95,d));gl_FragColor=vec4(clamp(uGr*c,0.,1.),1.);}`;
let FM=null;const flashMat=()=>{F.clay();return FM=FM||new T.ShaderMaterial({vertexShader:FV,fragmentShader:FF,uniforms:{s:{value:0},k:{value:1},uN:U.uN,uGr:U.uGr},side:T.DoubleSide})};
// ---------- put together ----------
const ready={};
const prep=(n,def,G,skin)=>{const rk=skin+G.key;if(ready[rk])return;ready[rk]=1;for(const k in F.FIT||{}){const [a,b]=k.split('.');if(a===def.fit&&b[1]!=='g'&&b[1]!=='h'){fitH({pose:b.slice(1),at:n.r.at,q:n.r.q},def,b[0]);want(k,b[0]==='L',skin)}}};
A.gunBuild=function(p){tone(p);const h=p.hands,N=new T.Group(),G=p.gun,o0=h.gun;if(o0&&o0.sh)for(const q of[...o0.sh,o0.clip,o0.clipf])if(q)h.scene.remove(q.m); // a clip still in the air stayed hanging there after a change of gun
 const def=(F.GUN[G.key]||F.GUN[G.shape]||F.GUN.garand),n=h.gun={def,fp:1},skin=skinOf(p);h.N=N;h.g.add(N);
 const M=def._m||(def._m=def.make());n.pt={};for(const k in M){if(!(M[k]instanceof F.Part))continue;const m=n.pt[k]=M[k].mesh();N.add(m)}
 n.R=arm(N,false,skin,p.sleeve);n.Lh=arm(N,true,skin,p.sleeve);n.r={pose:'',at:new V3(),q:new Q()};n.l={pose:'',at:new V3(),q:new Q()};n.v={};n.g=[0,0,0,0,0,0];
 if(!def.fit)for(const k in F.GUN)if(F.GUN[k]===def)def.fit=k;n.dR=fitH(def.R,def,'R');n.dL=fitH(def.L,def,'L');
 const s=def.sight;h.sightAt=[-(s[0]||0),-s[1],-(s[3]||.13)-s[2]];G.hip=def.hip||[.105,-.125,-.30];n.lean=def.lean||[.03,.085,-.06];
 const f=n.flash=new T.Group(),q=new T.PlaneGeometry(1,1),a=new T.Mesh(q,flashMat()),b=new T.Mesh(q,flashMat());a.scale.setScalar(def.flash||.34);b.scale.set((def.flash||.34)*.55,(def.flash||.34)*1.25,1);b.rotation.set(-Math.PI/2,0,0);b.position.z=-(def.flash||.34)*.42;f.add(a,b);f.position.set(...def.muz);f.visible=false;N.add(f);
 // brass in the air: a few shells used again and again
 n.sh=[];const cl=def.brass||[.063,.0058],bm=def.shell||(def.shell=new F.Part().use('brass',4).rod(0,0,[[.0,1],[-.05,1],[-.055,.85],[-.09,.98],[-.73,.93],[-.84,cl[2]||.69],[-1,cl[2]||.69]].map(([z,r])=>[z*cl[0],r*cl[1]]),10));for(let i=0;i<5;i++){const m=bm.mesh();m.visible=false;h.scene.add(m);n.sh.push({m,t:9,v:new V3(),w:new V3()})}
 if(def.fly)for(const [k,full]of[['clip',0],['clipf',1]]){const m=def.fly(full).mesh();m.visible=false;h.scene.add(m);n[k]={m,t:9,v:new V3(),w:new V3()}}
 prep(n,def,G,skin); // the hands for this gun's reload are ready before the first one
 F.launch(p);A.footKit.showWeapon(p)};
S.brass=function(q,at,v,big){const h=this.hands,n=h.gun;q.t=0;q.m.visible=true;q.m.position.set(...at).applyMatrix4(h.g.matrix);q.m.quaternion.setFromRotationMatrix(h.g.matrix);q.v.set(...v);q.w.set(A.rand(-14,14),A.rand(-9,9),A.rand(-14,14));if(big)q.w.set(9,2,7)};
// ---------- rocket launchers and satchels: the old shapes in the same clay, with the new hands ----------
let two=null;const kindOf=c=>c.r>c.g*1.25&&c.r>c.b*1.6?0:Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b)>.06?1:c.r<.2?5:1;
const clayify=(root,cloth)=>root.traverse(o=>{if(!o.isMesh||!o.material||!o.material.color||o.material.isMeshBasicMaterial)return;const c=o.material.color,g=o.geometry,n=g.attributes.position.count,a=new Float32Array(n*3),k=new Float32Array(n*2),kd=cloth?3:kindOf(c);for(let i=0;i<n;i++){a[i*3]=c.r*.44;a[i*3+1]=c.g*.44;a[i*3+2]=c.b*.44;k[i*2]=kd;k[i*2+1]=1}g.setAttribute('aC',new T.BufferAttribute(a,3));g.setAttribute('aK',new T.BufferAttribute(k,2));F.rest(g);o.frustumCulled=false;if(o.material.side===T.DoubleSide){const m=F.clay();two=two||new T.ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,uniforms:m.uniforms,extensions:m.extensions,side:T.DoubleSide});o.material=two}else o.material=F.clay()});
F.launch=function(p){const h=p.hands;if(h.clay||!h.left)return;h.clay=1;const L=h.L,S=h.S,l=h.left.position.clone(),i=L.children.indexOf(h.left),R=L.children[i-1],r=R.position.clone();L.remove(h.left,R);S.remove(...S.children.slice(1));clayify(L);clayify(S,1);
 const sk=skinOf(p),put=(root,left,hd,el)=>{const w=new T.Group(),o=arm(w,left,sk,p.sleeve);root.add(w);putArm(o,hd,new V3(...el),_m.identity());return w},law=p.kit.shape==='law';
 put(L,false,law?H('hold',[r.x-.01,r.y-.045,r.z],[-.75,.20,-.62],[.10,-.98,-.10]):H('grip',[r.x+.018,r.y+.012,r.z+.030],[-.10,-.12,-1],[.97,.22,0]),[.24,-.46,.46]);
 h.left=put(L,true,H('hold',[l.x,l.y-.022,l.z],[.80,.16,-.58],[-.10,-.98,-.10]),[-.24,-.46,.16]);h.ly=h.lz=0;
 put(S,false,H('hold',[.172,-.03,.02],[-.18,.30,-.93],[.97,.05,-.20]),[.26,-.42,.44]);put(S,true,H('hold',[-.172,-.03,.02],[.18,.30,-.93],[-.97,.05,-.20]),[-.30,-.40,.42])};
// ---------- in a tank: gun, hands and shaders get ready in small steps, so climbing out does not stop the picture ----------
F.warmed='';F.warm=function(team,kind){const G=A.gunFor(team,kind,A.era,A.allies),def=F.GUN[G.key]||F.GUN[G.shape]||F.GUN.garand,p={team},K=window.KITS;tone(p);const skin=skinOf(p),key=[G.key||G.name,skin,A.era,team].join();if(F.warmed===key||!K)return;F.warmed=key;
 if(!def.fit)for(const k in F.GUN)if(F.GUN[k]===def)def.fit=k;const kit=A.era==='vn'?K[team==='US'?'law':'rpg2']:Object.values(K).find(k=>k.team===team&&!k.none)||Object.values(K)[0];
 todo.push(function*(){for(const [q,l]of[[fitH(def.R,def,'R').pose,false],[fitH(def.L,def,'L').pose,true],[kit.shape==='law'?'hold':'grip',false],['hold',false],['hold',true]])yield*F.handSteps(q,l,skin);
  if(!def._m){def._m=def.make();yield}
  const me=A.player;if(!me||me.foot||!A.renderer)return;let s=null;try{s=new A.Soldier(kit,me.pos.x,me.pos.z,0,30,G);yield;const rn=A.renderer,was=rn.getRenderTarget(),small=new T.WebGLRenderTarget(16,16);try{rn.setRenderTarget(small);s.render(rn)}finally{rn.setRenderTarget(was);small.dispose()}}catch(e){console.log('[guns] warm-up',e.message)}}());
 if(!busy){busy=1;setTimeout(work,60)}};
setInterval(()=>{const p=A.player;if(!p||p.foot||!p.alive||A.range||A.NET&&A.NET.mode||!A.Soldier||!A.toFoot||!A.isRunning||!A.isRunning())return;const g=A.sel&&A.sel.footGun;F.warm(p.team,g==='mg'||g==='carbine'||g==='bar'||g==='sniper'||g==='smg'?g:'rifle')},2000);
// ---------- every frame ----------
const old=S.gunPose,VAL=['bolt','turn','clip','lift','side','mago','ch','cover','belt','seen'];
S.gunPose=function(h,rl){const G=this.gun,n=h.gun;if(!n.fp)return old.call(this,h,rl);const d=n.def,now=this.swayT,dt=clamp(now-(n.at||now),0,.1);n.at=now;
 // the reload: empty or with rounds left; after the last frame the gun settles while you can already fire
 if(rl>=0&&!n.rl){n.tl=fitT(((this.gMag>0||this.gOne)&&d.partial||d.reload).call(d,n,this),d);n.ev=0}else if(rl<0&&n.rl){n.tail=n.rl>.9?.24:.12;n.tt=n.tail;n.g0=n.g.slice();n.r0={at:n.r.at.clone(),q:n.r.q.clone()};n.l0={at:n.l.at.clone(),q:n.l.q.clone()}}n.rl=rl>=0?Math.max(rl,1e-4):0;
 const stp=x=>FP.fps?Math.floor(x*FP.fps+1e-6)/FP.fps:x;let tl=null,t=0,dur=1;
 if(rl>=0){tl=n.tl;dur=this.gRlM;t=stp(rl*dur)/dur;if(window.SFX&&tl.ev)while(n.ev<tl.ev.length&&tl.ev[n.ev][0]<=rl){F.snd(tl.ev[n.ev][1],this);n.ev++}}
 else if(this.gBolt>0&&d.cycle){if(n.cN!==this.gN||!n.cT){n.cN=this.gN;n.cE=0;n.cT=fitT(d.cycle(n,this),d)}tl=n.cT;dur=G.gap*.8;t=stp((1-this.gBolt/dur)*dur)/dur;if(tl.ev)while(n.cE<tl.ev.length&&tl.ev[n.cE][0]<=1-this.gBolt/dur){F.snd(tl.ev[n.cE][1],this);n.cE++}}
 const v=n.v;for(const k of d.val||VAL)v[k]=tl&&tl[k]?num(tl[k],t):0;v.mag=this.gMag;v.res=this.gRes;v.t=t;v.rl=rl>=0;v.ads=this.ads;
 vec(tl&&tl.g,t,n.g);hnd(tl&&tl.R,t,n.dR,n.r);hnd(tl&&tl.L,t,n.dL,n.l);
 if(rl<0&&n.tt>0){n.tt-=dt;const k=1-ease(clamp(stp(n.tt)/n.tail,0,1));for(let i=0;i<6;i++)n.g[i]=mix(n.g0[i],n.g[i],k);n.r.at.lerpVectors(n.r0.at,n.r.at,k);n.r.q.slerpQuaternions(n.r0.q,n.r.q,k);n.l.at.lerpVectors(n.l0.at,n.l.at,k);n.l.q.slerpQuaternions(n.l0.q,n.l.q,k)}
 // the shot: the first frame is the full kick, no build-up
 if(n.shN!==this.gN){const first=n.shN===undefined;n.shN=this.gN;if(!first&&this.gN){n.fT=FP.flash;n.k=1;n.kr=A.rand(-1,1);n.bT=G.bolt?0:Math.min(.07,G.gap*.55);n.flash.rotation.z=Math.random()*6.283;FM.uniforms.s.value=Math.random();
   if(!G.bolt&&!d.noShell){const q=n.sh[this.gN%n.sh.length],e=d.eject||[.02,.02,-.02];const w=d.ejv||[1.65,1.3,-.15];this.brass(q,e,[w[0]+A.rand(-.35,.35),w[1]+A.rand(-.3,.3),w[2]+A.rand(-.35,.35)])}
   if(n.clip&&this.gMag===0&&G.ping){this.brass(n.clip,d.eject,[.32,1.75,.12],1)}}}
 if(rl<0)n.eI=0;else if(tl&&tl.ejs)while((n.eI||0)<tl.ejs.length&&t>=tl.ejs[n.eI||0]){n.eI=(n.eI||0)+1;const c=n[tl.what];if(c)this.brass(c,d.eject,tl.fling,1)}
 if(tl&&tl.eject!==undefined&&t>=tl.eject&&n.ejN!==this.gN+(rl>=0?.5:0)){n.ejN=this.gN+(rl>=0?.5:0);if(rl>=0){const q=n[tl.what||'clipf'];if(q)this.brass(q,d.eject,tl.fling||[.30,1.15,.15],1)}else this.brass(n.sh[this.gN%n.sh.length],d.eject,[1.0,.75,.35])}
 n.fT=Math.max(0,(n.fT||0)-dt);n.bT=Math.max(0,(n.bT||0)-dt);n.flash.visible=n.fT>0;if(n.fT>0)FM.uniforms.k.value=n.fT>FP.flash*.45?1:.55;U.uFl.value=n.fT>0?(n.fT>FP.flash*.45?1:.4):0;
 if(!tl){if(!G.bolt)v.bolt=n.bT>0?1:this.gMag<=0&&d.holds?1:0;else if(this.gMag<=0)v.bolt=v.turn=1}else if(rl<0&&this.ads>0){const q=1-.55*ease(this.ads);for(let i=0;i<6;i++)n.g[i]*=q}
 d.pose(n,v,this);if(d.R&&d.R.stock&&this.ads>0&&rl<0){const q=ease(this.ads)*(tl&&tl.R?ease(clamp(1-Math.min(t,1-t)/.13,0,1)):1);n.r.at.y-=.17*q;n.r.at.z+=.07*q} // cheek on the stock: the hand round it is below your eye, out of the picture
 
 for(const q of n.all||(n.all=n.sh.concat(n.clip||[],n.clipf||[]))){if(q.t>1){if(q.m.visible)q.m.visible=false;continue}q.t+=dt;q.v.y-=9.8*dt;q.m.position.addScaledVector(q.v,dt);q.m.rotateX(q.w.x*dt);q.m.rotateZ(q.w.z*dt);if(q.m.position.y<-.75)q.t=9}
 // the gun jumps back in one frame and is steady again in an eighth of a second
 const a=ease(this.ads),w=n.lean,sp=ease(this.spr),g=n.g,i=1-a,K=d.kick||[.045,.11],k=n.k||0,kr=(n.kr||0)*k;n.k=k*Math.exp(-(d.back||15)*dt);if(n.k<.004)n.k=0;
 return [g[0]+kr*.003*i,g[1]+k*.006*i,g[2]+K[0]*k*(1-.35*a),g[3]+w[0]*i*(1-sp)+K[1]*k*(1-.86*a),g[4]+w[1]*i*(1-sp)+kr*.02*i,g[5]+w[2]*i*(1-sp)+kr*.05*(1-.6*a)]};
// arms last, once the gun stands where it stands
const EL=[new V3(.24,-.46,.16),new V3(-.20,-.50,-.02)],inv=new T.Matrix4(),e1=new V3();
F.arms=function(p){const h=p.hands,n=h.gun;if(!n||!n.fp||p.cur!=='gun')return;const g=h.g;g.updateMatrix();inv.copy(g.matrix).invert();const q=n.rl&&n.tl&&n.tl.elL||!n.rl&&n.elB;n.eq=(n.eq||0)+((q?1:0)-(n.eq||0))*.3;if(q)n.eV=q;const e=n.eq>.01&&n.eV?[n.eR?EL[0].clone().lerp(n.eR,n.eq):EL[0],EL[1].clone().lerp(n.eV,n.eq)]:EL;for(let i=0;i<2;i++){e1.copy(e[i]);e1.x+=g.position.x*.5;e1.y+=(g.position.y+.12)*.6;e1.z+=(g.position.z+.3)*.6;if(i===0)putArm(n.R,n.r,e1,inv);else putArm(n.Lh,n.l,e1,inv)}};
// ---------- reloads in the rules of the match: how long, and single rounds that count one by one ----------
const R0=S.gunReload,T0=S.gunTick,TR=S.gunTrigger;
S.gunReload=function(){const was=this.gRl,G=this.gun,d=F.GUN[G.key]||F.GUN[G.shape];R0.call(this);if(was>0||!(this.gRl>0))return;const part=this.gMag>0;let t=G.reload;this.gOne=0;
 if(G.bolt&&(G.single||part&&!(G.clip&&G.mag-this.gMag>=G.clip))){const n=this.gOne=Math.min(G.mag-this.gMag,this.rng?99:this.gRes);t=FP.one[0]+FP.one[1]*n+FP.one[2]}else if(part&&G.bolt)t=G.reload*(G.mag-this.gMag>G.clip?1:.82);else if(part)t=G.reload*(d&&d.pk||.9);this.gRl=this.gRlM=t;this.gGot=0};
FP.one=[.42,.52,.55]; // open the bolt, each round, close the bolt (seconds)
S.gunTick=function(dt){if(this.gRl>0&&this.gOne){const n=Math.min(this.gOne,Math.floor((this.gRlM-this.gRl-FP.one[0])/FP.one[1]+.25));while(this.gGot<n&&this.gMag<this.gun.mag&&(this.rng||this.gRes>0)){this.gGot++;this.gMag++;if(!this.rng)this.gRes--}}T0.call(this,dt)};
S.gunTrigger=function(){const was=this.gRl;TR.call(this);if(was>0&&this.gRl===0&&this.gun.bolt){this.gBolt=this.gun.gap*.8*.45;this.gT=this.gun.gap*.8*.45}}; // the bolt still has to go home
// ---------- the lamp's shadows ----------
let SR=null;const lc=new T.OrthographicCamera(-.62,.62,.5,-.5,.05,2.6),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),dm=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
F.light=function(rn,h){F.grade(rn.domElement);const n=h.gun;U.uFlP.value.set(0,0,-1);if(n&&n.def)U.uFlP.value.set(...n.def.muz).applyMatrix4(h.g.matrix);const lo=A.sel&&A.sel.q==='low';for(const m of[F.clay(),two])if(m&&!!m.defines.LOW!==lo){if(lo)m.defines.LOW=1;else delete m.defines.LOW;m.needsUpdate=true}U.uShOn.value=0;if(lo||!rn.capabilities.isWebGL2)return;
 if(!SR){const s=innerWidth*innerHeight>9e5?1024:640;SR=new T.WebGLRenderTarget(s,s,{depthTexture:new T.DepthTexture(s,s,T.UnsignedIntType)});SR.texture.generateMipmaps=false;U.uTx.value=1/s;U.uSh.value=SR.depthTexture;lc.up.set(0,0,-1)}
 const c=e1.set(.02,-.16,-.5);lc.position.copy(c).addScaledVector(F.L,1.2);lc.lookAt(c);lc.updateMatrixWorld();lc.updateProjectionMatrix();U.uShM.value.copy(bias).multiply(lc.projectionMatrix).multiply(lc.matrixWorldInverse);
 const rt=rn.getRenderTarget(),f=n&&n.flash,fv=f&&f.visible,s=h.scene,ac=rn.autoClear,sm=rn.shadowMap.autoUpdate;if(f)f.visible=false;rn.shadowMap.autoUpdate=false;s.overrideMaterial=dm;U.uSh.value=null;rn.setRenderTarget(SR);rn.autoClear=true;rn.clear();rn.render(s,lc);rn.setRenderTarget(rt);rn.autoClear=ac;rn.shadowMap.autoUpdate=sm;s.overrideMaterial=null;U.uSh.value=SR.depthTexture;U.uShOn.value=1;if(f)f.visible=fv};
// world light on the hands: night, night vision, dusk
let lNv=0,lN=0,lum=1;const lit=()=>{if(lNv){U.uKey.value.setRGB(.35,1.25,.45);U.uAmb.value.setRGB(.25,1,.35)}else if(lN){U.uKey.value.setRGB(.42,.50,.68);U.uAmb.value.setRGB(.42,.50,.66)}else{U.uKey.value.setRGB(1.7,1.47,1.14).multiplyScalar(lum);U.uAmb.value.setRGB(.8,.8,.8).multiplyScalar(lum)}};
F.world=function(nv,n){lNv=nv;lN=n;lit()};
// how bright the day is: rain and dusk darken the hands with the land around them
const LQ={};const day=()=>{const s=A.scene;if(!s)return;if(LQ.s!==s||!LQ.h||!LQ.h.parent){LQ.s=s;LQ.h=LQ.d=null;for(const o of s.children){if(o.isHemisphereLight)LQ.h=LQ.h||o;else if(o.isDirectionalLight)LQ.d=LQ.d||o}}if(!LQ.h)return;const q=l=>l?l.intensity*(l.color.r*.3+l.color.g*.6+l.color.b*.1):0,k=clamp(.28+.70*(q(LQ.h)+.6*q(LQ.d)),.5,1.05);if(Math.abs(k-lum)>.02){lum=k;lit()}};
// your hands have the skin of the man on your portrait
const TONE=[SKIN.def,'.25,.125,.075','.135,.068,.042'];let who='';
const tone=p=>{const P=A.portraits;if(!P||!P.people||!P.picture||p.team==='GER')return;try{const q=P.people().find(q=>q.me);if(!q)return;const k=q.sd+q.man;if(k===who&&p.tone!==undefined)return;const c=P.picture(q.sd,true,q.man,0,0);if(!c)return;const w=c.width,h=c.height,d=c.getContext('2d').getImageData(Math.round(w*.36),Math.round(h*.46),Math.round(w*.28),Math.round(h*.16)).data,L=[];for(let i=0;i<d.length;i+=4)if(d[i+3]>200)L.push(d[i]*.3+d[i+1]*.6+d[i+2]*.1);if(!L.length)return;L.sort((a,b)=>a-b);const m=F.toneL=L[L.length*.6|0];who=k;p.tone=m>135?0:m>110?1:2}catch(e){who='x';p.tone=p.tone||0}};
const reskin=p=>{tone(p);const n=p.hands&&p.hands.gun;if(!n||!n.R)return;const s=skinOf(p);if(n.R.skin===s)return;if(n.sk!==s){n.sk=s;want(n.dR.pose,false,s,1);want(n.dL.pose,true,s,1);prep(n,n.def,p.gun,s)}if(F.hasHand(n.dR.pose,false,s)&&F.hasHand(n.dL.pose,true,s))for(const o of[n.R,n.Lh]){o.skin=s;o.pose=''}};
// The page lays a color filter over the whole picture (weather.js), which turns skin and walnut gray-green. The portraits have none, so the hands get most of it taken out again
const LUM=[.2126,.7152,.0722];let gs='',gt=0;FP.color=.9;
const sat=s=>[0,1,2].flatMap(i=>LUM.map((l,j)=>l*(1-s)+(i===j?s:0))),mul=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]));
F.grade=function(el){if(performance.now()<gt)return;gt=performance.now()+700;day();if(A.player)reskin(A.player);const f=getComputedStyle(el).filter||'';if(f===gs)return;gs=f;let m=[1,0,0,0,1,0,0,0,1];for(const [,k,v]of f.matchAll(/([a-z-]+)\(([-\d.]+)/g)){const x=+v;let q=null;if(k==='saturate')q=sat(x);else if(k==='brightness')q=[x,0,0,0,x,0,0,0,x];else if(k==='sepia'){const a=1-x;q=[.393+.607*a,.769-.769*a,.189-.189*a,.349-.349*a,.686+.314*a,.168-.168*a,.272-.272*a,.534-.534*a,.131+.869*a]}
  else if(k==='hue-rotate'){const c=Math.cos(x*D2R),s=Math.sin(x*D2R);q=[.213+c*.787-s*.213,.715-c*.715-s*.715,.072-c*.072+s*.928,.213-c*.213+s*.143,.715+c*.285+s*.140,.072-c*.072-s*.283,.213-c*.213-s*.787,.715-c*.715+s*.715,.072+c*.928+s*.072]}if(q)m=mul(q,m)}
 const k=FP.color,I=[1,0,0,0,1,0,0,0,1],b=m.map((v,i)=>mix(I[i],v,k));U.uGr.value.set(...b).invert()};
// ---------- sounds of the hands: 'name:speed:loudness', names in fpg.js ----------
F.snd=function(k,p){if(!window.SFX)return;const [n,r,g]=k.split(':');if(!SFX.hand('fp_'+n,p.eyePos(new V3()),1.5*(+g||1),+r||1)&&SFX.click)SFX.click()};
})(window.AH);
