// What a hit and a shot look and sound like, after the playtest of 12-30:
// 1. muzzle flashes only from the side you can see, 2. friendly rifles you can hear, 3. the red-hot ring of a penetration, 4. your own tank being hit (as in Unreal)
(()=>{const A=window.AH,T=window.THREE,X=window.SFX,FB=A.FB={seen:0,hid:0,asked:0,sent:0,rings:0,own:[]};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// ---------- 1. flashes: full when the muzzle points to your side, gone when he fires away from you ----------
A.flashK=(x,z,dx,dz)=>{const c=A.camPos;if(!c)return 1;const ax=c.x-x,az=c.z-z,l=Math.hypot(ax,az)*Math.hypot(dx,dz);if(!(l>1e-6))return 1;return clamp(((ax*dx+az*dz)/l+0.15)/0.5,0,1)};
A.muz=(x,y,z,dx,dz,life,size)=>{const k=A.flashK(x,z,dx,dz);if(k<0.05){FB.hid++;return}FB.seen++;A.fx('flash',x,y,z,0,0,0,life,size*(0.4+0.6*k))};
// tank guns: the caller names the direction, burst('muzzle') in world.js asks for the size
A.mzDir=null;A.gunFlash=(d,f)=>{A.mzDir=d;try{f()}finally{A.mzDir=null}};
// ---------- 2. rifles: both sides have their own share of the sounds, the nearest shots go first ----------
const Q={me:[],foe:[]},tok={me:[3,2],foe:[3,2]},RATE=[11,4],NEAR=90;let qt=0;
A.shotEar=(s,p,mg)=>{if(!X||!A.camPos)return;FB.asked++;const d=Math.hypot(A.camPos.x-p.x,A.camPos.z-p.z);if(d<700)Q[A.player&&s.team===A.player.team?'me':'foe'].push({s,p,d,mg,b:s.burst})};
function ears(){const n=performance.now()/1000,dt=clamp(n-qt,0,0.3);qt=n;for(const k in Q){const L=Q[k],t=tok[k];for(let i=0;i<2;i++)t[i]=Math.min(3,t[i]+RATE[i]*dt);if(!L.length)continue;L.sort((a,b)=>a.d-b.d);
  for(const e of L){const i=e.d<NEAR?0:1;if(t[i]<1)continue;t[i]--;FB.sent++;if(e.mg)X.infMg(e.p,e.s,e.b);else X.rifle(e.p,e.s)}L.length=0}}
// ---------- 3. the ring: Unreal's shell mark. Red hot at first, cools from the outside in, gone after 6 s ----------
let G=null,M=null;const hot=[],_v=T&&new T.Vector3(),MAXR=10,LIFE=6;
function ringMat(){if(!M)M=new T.ShaderMaterial({uniforms:{uH:{value:1},uS:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
 blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
 vertexShader:'varying vec2 vP;uniform float uS;void main(){vP=position.xy;vec4 m=modelViewMatrix*vec4(position,1.0);float l=length(m.xyz);m.xyz*=1.0-min(0.3,0.04+uS*0.25)/max(l,1.0);gl_Position=projectionMatrix*m;}',
 fragmentShader:'varying vec2 vP;uniform float uH;float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n'+
 'void main(){float r=length(vP);if(r>1.0)discard;float b=n2(vP*6.0+3.0)*0.6+n2(vP*14.0)*0.4;float hole=0.155;float in1=step(r,hole*0.9);float ring=exp(-pow(max(0.0,r-hole)/(0.05+0.13*uH),2.0));float t=clamp(uH*mix(ring,0.45,in1)*(0.75+0.5*b),0.0,1.0);float t2=t*t;\n'+
 'vec3 c=vec3(1.0,mix(0.02,0.17,t2),mix(0.001,0.03,t2*t))*min(1.0,t2*4.0);gl_FragColor=vec4(min(c,vec3(1.0)),clamp(t2*3.0,0.0,0.9));}'});return M.clone()}
A.hotRing=(m,vel)=>{if(A.HEADLESS||!T||!m)return;const sh=A.shells&&A.shells.find(q=>q.v===vel),cal=sh&&sh.cal,mine=!!(sh&&sh.owner&&sh.owner===A.player);if(!G)G=new T.PlaneGeometry(2,2);if(hot.length>=MAXR)cool(hot.shift());
 const mat=ringMat(),o=new T.Mesh(G,mat);o.userData.mark='hot';o.raycast=()=>{};o.renderOrder=5;o.position.z=0.05;const base=0.45*Math.sqrt(Math.max(20,cal||75)/75);
 const h={o,mat,t:A.time,base,mine};
 // your own hits keep a smallest size on the screen while they glow, so you see them from where you fired
 m.add(o);hot.push(h);FB.rings++;heat(h)};
function cool(h){if(h.o.parent)h.o.parent.remove(h.o);h.mat.dispose()}
function heat(h){const a=A.time-h.t;if(a<0||a>LIFE||!h.o.parent){cool(h);return false}if(h.o.material!==h.mat)h.o.material=h.mat; // a killed tank is painted black, its ring still glows
 const H=Math.min(1,Math.exp(-(a-0.8)));h.mat.uniforms.uH.value=H;let s=h.base;
 const cam=A._cam;if(h.mine&&cam&&cam.isPerspectiveCamera){h.o.getWorldPosition(_v);const d=_v.distanceTo(cam.position),px=2*d*Math.tan(cam.fov*Math.PI/360)/cam.zoom/Math.max(1,innerHeight);s=Math.max(s,Math.min(1.7,px*24*H))}
 const p=h.o.parent.scale.x||1;h.o.scale.setScalar(s/p);h.mat.uniforms.uS.value=s;return true}
function rings(){for(let i=hot.length-1;i>=0;i--)if(!heat(hot[i]))hot.splice(i,1)}
// ---------- 4. your own tank is hit: a bell for a shell that comes through, a rattle for the track; a bounce keeps its ping ----------
if(X){const mineAt=p=>{const t=A.player;return t&&t.v&&!t.foot&&t.pos&&p&&Math.hypot(p.x-t.pos.x,p.z-t.pos.z)<7};let claim=false; // on a friend's page the bell comes with the host's report
 for(const n of['pen','trackHit']){const f=X[n];X[n]=function(p){if(!mineAt(p))return f.apply(this,arguments);if(A.NET&&A.NET.mode==='guest')return;queueMicrotask(()=>{if(!claim)f.call(X,p)})}}
 const rp=A.report;A.report=function(r){if(r.target&&r.target===A.player&&!r.target.foot&&r.pen){claim=true;setTimeout(()=>{claim=false},0)}return rp.apply(this,arguments)};
 let q0=-9;const on=A.onReport;A.onReport=function(r){const t=r.target;if(t&&t===A.player&&!t.foot&&(r.pen||r.dmg>0)){const k=r.kind==='track hit'?'track':'bell';FB.own.push(k);if(FB.own.length>50)FB.own.shift();const n=performance.now()/1000;X.hullHit(k,n-q0>0.15);q0=n}return on.apply(this,arguments)};
 // the crew speaks up once the ring has passed
 const C=A.callouts;if(C&&C.event){const ev=C.event;C.event=function(...a){const w=q0+0.35-performance.now()/1000;if(w>0&&w<=0.35){setTimeout(()=>ev.apply(C,a),w*1000);return}return ev.apply(C,a)}}
 let who=null,dead=false;const es=X.engineSet;X.engineSet=function(){const t=A.player;if(t&&t.v&&!t.foot&&t.hp){const d=t.alive&&t.hp.engine<=0;if(t!==who||!t.alive){who=t;if(dead||!t.alive)X.engineDead(false,true);dead=t.alive&&d;if(dead)X.engineDead(true,true)}else if(d!==dead){dead=d;X.engineDead(d)}}else if(dead){dead=false;who=null;X.engineDead(false,true)}return es.apply(this,arguments)}}
// every picture, for friends too (net.js loads later and stops A.updateInf there): the page tells the sound where the ears are
if(X){const sl=X.setListener;X.setListener=function(){const r=sl.apply(this,arguments);ears();if(hot.length)rings();return r}}
})();
