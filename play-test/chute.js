// Parachute drops (Kevin, 12-29 16:44Z). First time in a match: 30 seconds in the C-47, the jumpmaster's calls, flak, the jump, the canopy, the landing.
// After a death: over the drop zone at once, on the ground about 6 seconds later. Computer paratroopers come down the same way all through the match.
// Maps are switched on in entrance.js (A.ENT.MAPS, kind 'chute'). Loaded after entrance.js.
(function(A){'use strict';
const T=window.THREE,E=A.ENT;if(!T||!E)return;
const R=(a,b)=>a+Math.random()*(b-a),hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,ez=k=>k*k*(3-2*k),PI=Math.PI;
const C=A.CHUTE={on:true,
 high:112,speed:48, // the plane: metres up, m/s
 ride:29,wait:7,skipTo:1.2, // seconds before you jump; what a skip leaves
 fall:1.15,down:8.6,steer:4.2, // seconds until the canopy opens, metres a second down, metres a second you can steer
 again:{high:46,ride:1.5,down:10.5}, // the short one after a death
 stick:12,you:6, // men in your plane, and how many jump before you
 every:[55,80],drop:8, // computer paratroopers: seconds between planes, most men from one
 lie:22, // seconds a canopy stays on the ground
 info:{sme:['SAINTE-MÈRE-ÉGLISE','6 June 1944 · 505th Parachute Infantry','us'],smdm:['SAINTE-MARIE-DU-MONT','6 June 1944 · 506th Parachute Infantry','us'],driel:['DRIEL','21 September 1944 · 1st Polish Parachute Brigade','uk']}};
for(const m in C.info)E.use(m,'US','chute');
const on=()=>C.on&&A.M&&!A.range&&!A.HEADLESS&&E.kind('US')==='chute',guest=()=>!!(A.NET&&A.NET.mode==='guest'),hosts=()=>!!(A.NET&&A.NET.mode==='host'&&A.TOG);
// the same dice on every page
const dice=(n,i,k)=>{const v=Math.sin(n*12.9898+i*78.233+k*37.719)*43758.5453;return v-Math.floor(v)};
// ---------- what is said: the drop's own lines (voice/script-writer/jump.json), one voice at a time ----------
// Kevin, 01-02: "the Para trooper drop needs it's own lines it's just way too many stacking and cussing". A command cuts off chatter, nothing cuts off a command, and the
// battle on the ground has no voices until you are down. A line without a recording stays silent: pack 'jump' (vo/jump.js), key = side|text, A.JUMPV[key] = the man's voice 0-2 (left out: any man).
const JL={"US":{"jm_ready":["Red light! This is it, boys!"],"jm_up":["Stand up!"],"jm_hook":["Hook up!"],"jm_check":["Check equipment!"],"jm_sound":["Sound off!"],"count":["Twelve, okay!","Eleven, okay!","Ten, okay!","Nine, okay!","Eight, okay!","Seven, okay!","Six, okay!","Five, okay!","Four, okay!","Three, okay!","Two, okay!","One, okay!"],"jm_hold":["Eyes on me! Keep counting!","You can't help them! Watch the light!"],"jm_door":["Stand to the door!"],"jm_go":["Go!","Go! Go!","Ready! Go!"],"nerves":["I've been up in a plane nine times. I never landed in one.","They pay us fifty bucks a month extra for this.","I volunteered. Nobody made me. I volunteered.","Somebody lost his supper. It's on my boots.","My girl thinks I'm a clerk.","Who packed this chute? Did he look happy?","Hey. I never asked your first name.","You're praying too loud. Save me some.","I've got a hundred pounds of gear, and I can't find my gum.","See you on the ground. Any ground."],"hooked":["Check mine. Then check it again.","Stay right on my back."],"plane_hit":["They're hit! The wing's on fire!","Jump! Why don't they jump?!","That's Third Platoon! That's Third Platoon!"],"flak":["Hold it level! Hold it level!","It's coming up through the floor!","Turn on the light! Turn on the goddamn light!"],"door":["Go, before I think about it!","Geronimo!","Mama, don't look!"],"canopy":["It opened! Oh, thank you, it opened!","They can see us! They can all see us!",["That's the town! We're coming down on the town!","","sme"],"Water! Not the water! Not the water!"],"land":["I'm down. I'm down. Where is everybody?","Wrong field. Right country, I think.","The leg bag's gone. I've got a knife and a chocolate bar."],"challenge":["Flash!","Thunder!","Welcome!"]},"POL":{"jm_ready":[["Przygotować się!","Get ready!"]],"jm_up":[["Wstać!","Stand up!"]],"jm_hook":[["Zaczepić liny!","Hook up!"]],"jm_check":[["Sprawdzić oporządzenie!","Check equipment!"]],"jm_sound":[["Odlicz!","Count off!"]],"count":[["Dwunasty, gotów!","Twelve, ready!"],["Jedenasty, gotów!","Eleven, ready!"],["Dziesiąty, gotów!","Ten, ready!"],["Dziewiąty, gotów!","Nine, ready!"],["Ósmy, gotów!","Eight, ready!"],["Siódmy, gotów!","Seven, ready!"],["Szósty, gotów!","Six, ready!"],["Piąty, gotów!","Five, ready!"],["Czwarty, gotów!","Four, ready!"],["Trzeci, gotów!","Three, ready!"],["Drugi, gotów!","Two, ready!"],["Pierwszy, gotów!","One, ready!"]],"jm_hold":[["Patrzeć na mnie! Liczyć dalej!","Eyes on me! Keep counting!"],["Spokój! Patrzeć na światło!","Steady! Watch the light!"]],"jm_door":[["Do drzwi!","To the door!"]],"jm_go":[["Skok!","Jump!"],["Skok! Skok!","Jump! Jump!"],["Poszedł!","Out you go!"]],"nerves":[["Pięć lat na to czekałem.","I've waited five years for this."],["Mieliśmy skakać do Warszawy.","We were supposed to jump into Warsaw."],["Trzeci dzień wsiadamy. Dziś chyba naprawdę.","Third day we've boarded. Today might be real."],["Mama myśli, że jestem w Szkocji i pasę owce.","Mama thinks I'm in Scotland minding sheep."],["Do domu wrócę schodami.","When I go home, I'm taking the stairs."],["Nie patrz w dół. Ja już patrzyłem.","Don't look down. I already did."]],"hooked":[["Zaczepiony? Sprawdź jeszcze raz.","Hooked up? Check again."],["Trzymaj się tuż za mną.","Stay right behind me."]],"plane_hit":[["Dostali! Skrzydło się pali!","They're hit! The wing's on fire!"],["Skaczcie, chłopaki! Skaczcie!","Jump, boys! Jump!"]],"flak":[["Niech on leci prosto!","Make him fly straight!"],["Przez podłogę strzelają!","They're shooting through the floor!"]],"door":[["Za Warszawę!","For Warsaw!"],["No, to do zobaczenia!","Well, see you down there!"]],"canopy":[["Otworzył się! Jest! Jest!","It opened! It's there! It's there!"],["Strzelają do nas! Już strzelają!","They're shooting at us! Already!"],["Byle nie do rzeki!","Just not the river!"]],"land":[["Ziemia. Kochana ziemia.","Ground. Lovely ground."],["Jestem cały. Chyba.","I'm in one piece. I think."],["Do mnie! Zbiórka przy grobli!","On me! Rally at the dike!"]]}};
// until they are recorded: the jumpmaster's old calls (pack 'entr') and one clean line the soldiers have
const OLD={jm_ready:'Get ready!',jm_up:'Stand up!',jm_hook:'Hook up!',jm_check:'Check equipment!',jm_door:'Stand in the door!'},OLDUS={flak:['That one went right past my ear!']};
const sideNow=()=>A.mapKey==='driel'?'POL':'US',T3=x=>typeof x==='string'?[x,'','']:x;
const talk={cmd:0,rest:0,hold:0};C.talk=talk;
const rec=(s,t)=>!!(A.vo&&A.vo.has('jump',s+'|'+t)),volI=()=>A.voiceVol?A.voiceVol('inf'):1;
const crewIn=r=>r.men.filter(m=>m.alive&&m.pc&&!m.pc.st&&!m.pc.jm),crewOut=r=>r.men.filter(m=>m.alive&&m.pc&&m.pc.st),mix=L=>L.slice().sort(()=>Math.random()-.5);
// an order: cuts off whoever is talking
function order(k,o){const s=sideNow(),c=mix(JL[s][k]||[]).map(T3).find(x=>rec(s,x[0]));talk.cmd=A.time+1.1;talk.rest=A.time+1.4;
 if(c){E.say('Jumpmaster',c[0],Object.assign({yell:1,sec:2,en:c[1],pack:'jump',key:s+'|'+c[0]},o));return true}if(OLD[k]){E.say('Jumpmaster',OLD[k],Object.assign({yell:1,sec:2},o));return true}return false}
// one man says one line of this moment, if nobody else is talking. i: his place in the stick, for the count
function man(k,men,i,tight,now){const s=sideNow();if(E.busy()||A.time<(tight?0:now?talk.cmd:Math.max(talk.rest,E.free()+.9))||!men.length)return false;
 const L=(JL[s][k]||[]).map(T3),P=i===undefined?mix(L):[L[i]].filter(Boolean);
 for(const x of P){const key=s+'|'+x[0];if(!rec(s,x[0])||x[2]&&x[2]!==A.mapKey||!A.clean.ok(x[0])||x[1]&&!A.clean.ok(x[1])||A.fresh.used(key))continue;
  const v=(A.JUMPV||{})[key],M=mix(men),m=M.find(q=>talk.last!==q&&(v===undefined||!A.manVoice||A.manVoice(q)===v))||M.find(q=>talk.last!==q)||M[0];A.fresh.mark(key);talk.last=m;let n='';try{n=A.names?A.names.of(m):''}catch(e){}
  E.say(tight?'':n,x[0],{sec:tight?.7:2.4,en:x[1],pack:'jump',key,man:m,mute:tight});return true}
 if(s==='US'&&OLDUS[k]&&E.manSay(mix(men),OLDUS[k],2))return true;return false}
// "Twelve, okay! Eleven, okay!" from the back of the stick, until the plane beside you is hit
const count=(r,i)=>{const M=crewIn(r).sort((a,b)=>b.pc.i-a.pc.i);if(M.length)man('count',[M[i%M.length]],i,true)};
// nobody else talks while you are in the air: the soldiers below are far away
C.lines=JL;
C.quiet=()=>!!me()||A.time<talk.hold;
// everybody has a place on the benches: man i of the stick, the first two nearest the door
const seatOf=i=>[i%2?.98:-.98,-2.0+(i>>1)*.95];
const seatMe=r=>{if(r.quick||r.st||!r.p||r.p.dummy)return;const s=seatOf(r.i===undefined?C.you:r.i);if(r.up){r.lx=-.05;return}r.lx=s[0]*.94;r.lz=s[1];r.p.yaw=r.yaw-PI/2*Math.sign(s[0])+.3*Math.sign(-s[0]);r.p.pitch=.02};
const me=()=>{const p=A.player;return p&&p.ride&&p.ride.ch?p.ride:null};
let planes=[],down=[],nextT=0,scene=null; // down: canopies lying on the ground
// ---------- a place to land: dry, open, on the map ----------
// not into a tree or a hedge
function clearOf(x,z){if(!A.vegNear)return true;if(A.tb)for(const i of A.vegNear(A.tb,x,z)){const t=A.trees[i];if(!t.down&&hyp(t.x-x,t.z-z)<4.2)return false}if(A.bb)for(const i of A.vegNear(A.bb,x,z)){const b=A.bushes[i];if(!b.flat&&hyp(b.x-x,b.z-z)<2.4)return false}return true}
const good=(x,z,r)=>Math.abs(x)<A.HALF-25&&Math.abs(z)<A.HALF-25&&!A.isWater(x,z)&&!A.indoors(x,z,r||1.6)&&(r<1||clearOf(x,z));
function spot(x,z,r){const L=A.HALF-30;x=cl(x,-L,L);z=cl(z,-L,L);for(let i=0;i<70;i++){const a=R(0,6.283),d=(i?R(0,1):0)*(r+i*.6),X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;if(good(X,Z))return [X,Z]}return null}
// ---------- shapes: plain boxes and tubes with a colour per corner, no shading needed inside ----------
class B{constructor(){this.p=[];this.c=[]}
 q(a,b,c,d,col,k){const h=new T.Color(col).multiplyScalar(k===undefined?1:k);for(const v of[a,b,c,a,c,d]){this.p.push(...v);this.c.push(h.r,h.g,h.b)}}
 box(w,h,l,col,x,y,z){const X=[x-w/2,x+w/2],Y=[y-h/2,y+h/2],Z=[z-l/2,z+l/2],v=(i,j,k)=>[X[i],Y[j],Z[k]];this.q(v(0,1,1),v(1,1,1),v(1,1,0),v(0,1,0),col,1.12);this.q(v(0,0,0),v(1,0,0),v(1,0,1),v(0,0,1),col,.55);this.q(v(1,0,1),v(1,0,0),v(1,1,0),v(1,1,1),col,.9);this.q(v(0,0,0),v(0,0,1),v(0,1,1),v(0,1,0),col,.8);this.q(v(0,0,1),v(1,0,1),v(1,1,1),v(0,1,1),col,.95);this.q(v(1,0,0),v(0,0,0),v(0,1,0),v(1,1,0),col,.75)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g}}
const FL=-.98,RAD=1.5,CAB=[-.36,1.2],SIG=[1.02,.62,-4.66]; // floor and radius of the cabin; forward is +z, the door is on the left (+x) near the tail
const DOOR=[-4.5,-3.1];
function tube(b,r,inside){const n=24,st=[];for(let z=-6.2;z<=5.0;z+=.35)st.push(z);const at=(i,z)=>{const a=i/n*2*PI;return [Math.cos(a)*r,Math.sin(a)*r,z]};
 for(let s=0;s<st.length-1;s++)for(let i=0;i<n;i++){const z0=st[s],z1=st[s+1],a=(i+.5)/n*2*PI,x=Math.cos(a),y=Math.sin(a),zm=(z0+z1)/2;if(x>.55&&y>-.62&&y<.72&&zm>DOOR[0]&&zm<DOOR[1])continue;const win=Math.abs(y)<.2&&y>-.02&&Math.abs(zm%1.4+(zm<0?1.4:0)-.7)<.18&&zm>-2.6;if(win)continue;
  const rib=s%4===0,col=inside?rib?0x59604a:0x3d4335:0x4d5138,k=inside?.62+.3*(y*.5+.5)+(x>0&&zm<-2.4?.25:0):.7+.45*(y*.5+.5);
  const stripe=!inside&&zm>-3&&zm<.2?(Math.floor((zm+3)/.64)%2?0x22241f:0xd6d4c6):col;
  if(inside)b.q(at(i,z0),at(i,z1),at(i+1,z1),at(i+1,z0),col,k);else b.q(at(i,z1),at(i,z0),at(i+1,z0),at(i+1,z1),stripe,k)}}
let GO=null,GI=null,MO=null,GC=null,MC=null;
function outer(){if(GO)return GO;const b=new B(),O=0x4d5138,W=0xd6d4c6,K=0x22241f;tube(b,RAD+.06,false);
 const ring=(z0,r0,y0,z1,r1,y1,col)=>{const n=16;for(let i=0;i<n;i++){const p=(j,z,r,y)=>[Math.cos(j/n*2*PI)*r,Math.sin(j/n*2*PI)*r+y,z];b.q(p(i,z1,r1,y1),p(i,z0,r0,y0),p(i+1,z0,r0,y0),p(i+1,z1,r1,y1),col,.7+.45*(Math.sin((i+.5)/n*2*PI)*.5+.5))}};
 ring(4.7,1.55,0,6.6,1.25,-.1,O);ring(6.6,1.25,-.1,8.2,.55,-.3,O);ring(8.2,.55,-.3,8.6,.05,-.3,O);ring(-12,.18,.5,-6.1,1.56,0,O);b.box(1.7,.42,.7,0x1a1f22,0,.82,6.7);
 for(const s of[-1,1]){b.box(4.2,.42,4.2,O,s*3.4,-.95,1.6);b.box(8.6,.26,3.0,O,s*9.4,-.62,1.5);b.box(2.2,.16,1.9,O,s*14.6,-.4,1.4);for(let i=0;i<5;i++)b.box(.62,.3,3.06,i%2?K:W,s*(6.6+i*.62),-.62,1.5);
  b.box(4,.12,1.5,O,s*2.1,.75,-10.7)}
 // engines: two short tubes, moved out to the wings
 const eng=s=>{const n=12,rr=(z0,r0,z1,r1,c)=>{for(let i=0;i<n;i++){const p=(j,z,r)=>[s*2.9+Math.cos(j/n*2*PI)*r,-.8+Math.sin(j/n*2*PI)*r,z];b.q(p(i,z1,r1),p(i,z0,r0),p(i+1,z0,r0),p(i+1,z1,r1),c,.7+.45*(Math.sin((i+.5)/n*2*PI)*.5+.5))}};rr(0,.3,2.4,.74,O);rr(2.4,.74,4.9,.72,O);rr(4.9,.72,5,.1,K)};eng(1);eng(-1);
 b.box(.14,2.9,1.9,O,0,2.1,-10.9);b.box(.13,1.2,1.4,O,0,.95,-9.6);return GO=b.geo()}
function inner(){if(GI)return GI;const b=new B();tube(b,RAD,true);
 b.box(2.24,.08,11.1,0x4a4a3c,0,FL-.04,-.6);for(let z=-5.8;z<4.8;z+=.7)b.box(2.3,.012,.05,0x33342b,0,FL+.006,z); // floor
 for(const s of[-1,1])b.box(.42,.06,s>0?6.6:9.8,0x6d6a50,s*1.06,FL+.45,s>0?1.4:-.4);
 b.box(.02,.02,10.8,0xb8b6a4,CAB[0],CAB[1],-.4);for(const z of[-5.75,-2,1.6,4.8])b.box(.05,.3,.05,0x787a60,CAB[0],CAB[1]+.13,z); // the cable
 const cap=(z,f)=>{const n=20;for(let i=0;i<n;i++){const p=j=>[Math.cos(j/n*2*PI)*RAD,Math.sin(j/n*2*PI)*RAD,z],o=[0,0,z];f?b.q(o,p(i+1),p(i),o,0x34392d,.8):b.q(o,p(i),p(i+1),o,0x34392d,.9)}};cap(-6.15,false);cap(4.9,true);
 // the frame of the door
 for(const z of DOOR)b.box(.1,1.95,.09,0x787a60,1.22,.02,z);b.box(.1,.09,1.45,0x787a60,1.0,1.02,-3.8);b.box(.17,.36,.07,0x22231e,SIG[0],SIG[1],SIG[2]);return GI=b.geo()}
const mat=()=>MO||(MO=new T.MeshBasicMaterial({vertexColors:true}));
// the cabin takes the colour of the signal light: worked out in the plane's own space, no extra lamp in the scene
function glow(){const u={uSig:{value:new T.Color(0,0,0)},uDay:{value:1}},m=new T.MeshBasicMaterial({vertexColors:true,side:2});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 vCab;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCab=position;');
  s.fragmentShader='varying vec3 vCab;uniform vec3 uSig;uniform float uDay;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 b=diffuseColor.rgb;float l=dot(b,vec3(.3,.5,.2)),d=distance(vCab,vec3(.8,.62,-4.4));diffuseColor.rgb=b*uDay+mix(b,vec3(l),.85)*uSig*(.55+1.9/(1.0+.2*d*d));}')};m.customProgramCacheKey=()=>'c47cabin';return {m,u}}
// static lines, their hooks and your own arm: one small mesh, redrawn while you are on board
const SEG=6,LN=14*SEG*12;
function rig(g,m){const o=new T.BufferGeometry(),P=new Float32Array(LN*3),K=new Float32Array(LN*3);o.setAttribute('position',new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));o.setAttribute('color',new T.BufferAttribute(K,3));g.ln=new T.Mesh(o,m);g.ln.geometry.setDrawRange(0,0);g.add(g.ln);const ca=new T.Color(0xc2b588),cb=new T.Color(0x9a9c94);for(let i=0;i<LN;i++)(i%(SEG*12)<12?cb:ca).toArray(K,i*3);
 const b=new B(),n=9,ring=(z0,r0,z1,r1,col)=>{for(let i=0;i<n;i++){const p=(j,z,r)=>[Math.cos(j/n*2*PI)*r,Math.sin(j/n*2*PI)*r,z],k=.75+.35*Math.sin((i+.5)/n*2*PI);b.q(p(i,z1,r1),p(i,z0,r0),p(i+1,z0,r0),p(i+1,z1,r1),col,k)}};
 ring(-1.3,.1,-.2,.062,0x5d6345);ring(-.2,.062,-.045,.048,0x5d6345);ring(-.045,.05,-.03,.03,0x4f5539);ring(-.035,.03,.02,.034,0xb58763);ring(.02,.034,.05,.044,0xb58763);ring(.05,.044,.1,.04,0xb58763);ring(.1,.04,.115,.004,0xb58763);
 for(let i=0;i<4;i++)b.box(.02,.022,.05,0xaa7d5a,-.036+i*.0235,-.046,.075+(i===1||i===2?.006:0));b.box(.02,.05,.022,0xb58763,.05,-.012,.055);
 g.arm=new T.Mesh(b.geo(),m);g.arm.visible=false;g.add(g.arm)}
function plane(cabin){const g=new T.Group();g.add(new T.Mesh(outer(),mat()));if(cabin){const L=g.lit=glow(),m=new T.Mesh(inner(),L.m);g.add(m);g.lamps=[0x3a1512,0x12331a].map((q,i)=>{const l=new T.Mesh(new T.SphereGeometry(.055,10,8),new T.MeshBasicMaterial({color:q,fog:false}));l.position.set(SIG[0],SIG[1]+(i?-.085:.085),SIG[2]+.045);g.add(l);return l});rig(g,L.m)}
 g.pr=[];for(const s of[-1,1]){const m=new T.Mesh(new T.CircleGeometry(1.75,20),new T.MeshBasicMaterial({color:0x2a2c28,transparent:true,opacity:.22,side:2,depthWrite:false}));m.position.set(s*2.9,-.8,5.1);g.add(m)}
 g.traverse(o=>o.frustumCulled=false);A.scene.add(g);return g}
// ---------- canopies: one picture of a parachute, drawn many times ----------
let IM=null;const m4=new T.Matrix4(),qt=new T.Quaternion(),eu=new T.Euler(),vp=new T.Vector3(),vs=new T.Vector3();
function canopyGeo(){if(GC)return GC;const b=new B(),n=16,r=3.9,rows=5,pt=(i,j)=>{const a=i/n*2*PI,u=.12+(j/rows)*(PI/2-.12),k=1+(i%2?0:.045)*(j/rows);return [Math.cos(a)*Math.sin(u)*r*k,Math.cos(u)*r*.72+6.6,Math.sin(a)*Math.sin(u)*r*k]},P=[0x687046,0x59613c,0x747a50,0x4e5636];
 for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const c=P[(i*7+j*5+(i*j)%3)%4],s=.78+.3*(1-j/rows)+(i%2?.06:0);b.q(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),c,s)}
 for(let i=0;i<n;i+=2){const p=pt(i,rows),s=i<n/4||i>=n*3/4?1:-1,e=[s*.22,1.75,0],w=.018;b.q(p,[p[0]+w,p[1],p[2]+w],[e[0]+w,e[1],e[2]+w],e,0xc9c6b0,.8)}return GC=b.geo()}
function draw(){const L=[];for(const s of A.inf)if(s.pc&&s.pc.st>=2)L.push(s.pc);const r=me();if(r&&r.st===2)L.push(r);if(C.more)L.push(...C.more);for(const c of down)L.push(c);
 if(!IM||IM.parent!==A.scene){if(!L.length)return;MC=MC||new T.MeshBasicMaterial({vertexColors:true,side:2});IM=new T.InstancedMesh(canopyGeo(),MC,70);IM.frustumCulled=false;A.scene.add(IM)}
 let n=0;for(const c of L){if(n>=70)break;const k=c.open===undefined?1:cl(c.open,0,1);if(c.lie!==undefined){const u=cl(c.lie/1.6,0,1),q=C.lie-c.lie;vp.set(c.x+c.dx*u*3.4,c.y-6.2*.13*u-(q<3?(3-q)*.3:0),c.z+c.dz*u*3.4);eu.set(c.dz*u*.25,c.yaw,-c.dx*u*.25);vs.set(1.05,1-.87*ez(u),1.05)}
  else{vp.set(c.x,c.y,c.z);eu.set(c.sx||0,c.yaw||0,c.sz||0);vs.set(.16+.84*k,.55+.45*k,.16+.84*k)}
  IM.setMatrixAt(n++,m4.compose(vp,qt.setFromEuler(eu),vs))}IM.count=n;IM.instanceMatrix.needsUpdate=true}
const lay=(c,dir)=>{const a=dir===undefined?R(0,6.283):dir;down.push({x:c.x,y:c.y,z:c.z,yaw:c.yaw||0,dx:Math.sin(a),dz:Math.cos(a),lie:0})};
// ---------- the way down, the same for everybody: q has x,y,z, vx,vz, T (where to land), st 1 falling, 2 canopy ----------
function drift(q,dt,v){const g=A.H(q.x,q.z);q.t+=dt;q.ph=(q.ph||0)+dt;
 if(q.st===1){q.vy-=9.8*dt;q.vx*=1-dt*.9;q.vz*=1-dt*.9;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;if(q.t>q.fall||q.y-g<20){q.st=2;q.open=0;q.t=0;return 'open'}return ''}
 q.open=Math.min(1,q.open+dt*2.4);q.vy+=(-v-q.vy)*(1-Math.exp(-3.2*dt));q.y+=q.vy*dt;const h=q.y-g,left=Math.max(.35,(h-9)/v),k=1-Math.exp(-1.6*dt);let wx=(q.T[0]-q.x)/left,wz=(q.T[1]-q.z)/left;const w=hyp(wx,wz),m=Math.max(11,h<9?14:0);if(w>m){wx*=m/w;wz*=m/w}q.vx+=(wx-q.vx)*k;q.vz+=(wz-q.vz)*k;if(h<6){q.vx+=(wx-q.vx)*k;q.vz+=(wz-q.vz)*k}q.x+=q.vx*dt;q.z+=q.vz*dt;
 const a=.13*Math.exp(-q.t*.16);q.sx=a*Math.sin(q.ph*2.1)+q.vz*.012;q.sz=a*Math.cos(q.ph*1.7)-q.vx*.012;return q.y<=g+.05?'down':''}
// ---------- computer paratroopers: ordinary soldiers of the match who come back into it from the air ----------
A.pcMan=function(s,dt){const q=s.pc;if(!A.inf.includes(s)){s.pc=null;return false}
 if(q.st===0){const r=q.pl;if(r.gone){free(s);return false}q.yaw=r.yaw+PI;if(q.pos)q.pos(s,q,dt);const w=r.at(q.lx,FL,q.lz);q.x=w[0];q.y=w[1];q.z=w[2]}
 else{const e=drift(q,dt,C.down*(q.k||1));if(e==='open'&&window.SFX&&A.camPos&&hyp(q.x-A.camPos.x,q.z-A.camPos.z)<90)SFX.clip('c47_open',new T.Vector3(q.x,q.y,q.z),.8,130);
  if(e==='down'){const y=A.H(q.x,q.z);lay({x:q.x,y,z:q.z,yaw:q.yaw});s.x=q.x;s.z=q.z;const d=q.dead;if(s.prop)s.pc=null;else free(s);if(d&&!s.prop)kill0.apply(null,d);for(let i=0;i<5;i++)A.fx('dust',q.x,y+.1,q.z,R(-1.5,1.5),R(.3,1),R(-1.5,1.5),1,.3,1);return false}}
 if(s.mv){s.mv.x+=q.x-s.x;s.mv.z+=q.z-s.z}s.x=q.x;s.z=q.z;s.y=q.y;s.lift=q.y-A.H(q.x,q.z);s.yaw=q.st?q.yaw+(q.dead?.3*Math.sin(q.ph):0):q.face===undefined?q.yaw:q.face;s.stance=q.low?1:0;s.engT=q.low?.5:0;s.cov=s.ft=null;s.burst=0;s.shootT=1;s.gh=1;if(s.mesh){s.mesh.position.set(s.x,s.y,s.z);s.mesh.rotation.set(0,s.yaw,0);s.mesh.scale.setScalar(1.1)}return true};
function free(s){s.pc=null;s.lift=0;s.gh=0;s.stance=0;s.engT=0;s.y=A.H(s.x,s.z);s.goal=s.wp=null;s.trail=[];s.hold=R(.2,1);if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}
// hit under the canopy: he hangs in it and comes down dead. Inside a plane nobody can be hit
const kill0=A.killInf;A.killInf=function(s){if(s&&s.pc&&s.alive){if(!s.pc.st||s.pc.dead)return;s.pc.dead=Array.from(arguments);if(window.SFX)SFX.splat({x:s.x,y:s.y+1.1,z:s.z});return}return kill0.apply(this,arguments)};
function jump(s,r,T0,n){go(r,s.pc.i);const q=s.pc,R=n===undefined?(a,b)=>a+Math.random()*(b-a):((k)=>(a,b)=>a+dice(n,q.i,++k)*(b-a))(0),d=[Math.sin(r.yaw),Math.cos(r.yaw)];q.st=1;q.t=0;q.fall=R(.8,1.3);q.vx=d[0]*r.v*.8;q.vz=d[1]*r.v*.8;q.vy=-1;q.T=T0;q.yaw=R(0,6.283);q.low=false;q.k=R(.92,1.1);const w=r.at(2.1,FL-.4,-3.8);q.x=w[0];q.y=w[1];q.z=w[2]}
// ---------- inside your plane: signal light, static lines, hooks, "Go!" ----------
const HOOK=2.6,hookAt=i=>HOOK+.25+i*.13; // seconds after "Stand up" when the hooks go on: the call comes 2.6 s after it
const SIGC=[null,[2.3,0,.05],[.03,.85,.12]];
// the men on board take the same light in their own shader (gait.js); 7 m around the middle of the cabin
const U=A.CABLIT={uCabP:{value:new T.Vector4(0,0,0,0)},uCabC:{value:new T.Color(0,0,0)}};
function lightMen(){const r=me();if(!r||r.st||!r.g.sig){U.uCabP.value.w=0;return}const w=r.at(0,0,-1),k=r.g.gl||0,c=SIGC[r.g.sig];U.uCabP.value.set(w[0],w[1],w[2],k);U.uCabC.value.setRGB(c[0],c[1],c[2])}
const _q=new T.Quaternion(),_a=new T.Vector3(),_b=new T.Vector3(),_z=new T.Vector3(0,0,1);
function cabin(r,dt){const g=r.g;if(r.up)r.ht=(r.ht||0)+dt;if(g.sig){g.gl=Math.min(1,(g.gl||0)+dt*5);const c=SIGC[g.sig],u=g.lit.u;u.uSig.value.setRGB(c[0]*g.gl,c[1]*g.gl,c[2]*g.gl);u.uDay.value=1-.78*g.gl}
 const P=g.ln.geometry.attributes.position,a=P.array;let n=0;const put=(x,y,z)=>{a[n++]=x;a[n++]=y;a[n++]=z},bit=(p,q,w)=>{for(const[dx,dy]of[[w,0],[0,w]]){put(p[0]-dx,p[1]-dy,p[2]);put(q[0]-dx,q[1]-dy,q[2]);put(q[0]+dx,q[1]+dy,q[2]);put(p[0]-dx,p[1]-dy,p[2]);put(q[0]+dx,q[1]+dy,q[2]);put(p[0]+dx,p[1]+dy,p[2])}};
 // the line hangs from the cable to a man's back; once he is out it stays on the cable and trails through the door
 const line=(o,i,out,x,z,fx,fz)=>{if(n>=LN*3)return;const h=o.hz=out?(o.hz===undefined?z:o.hz)+cl(-4.0-i*.045-(o.hz===undefined?z:o.hz),-6*dt,6*dt):z,T0=[CAB[0],CAB[1]-.01,h],E1=[CAB[0],CAB[1]-.13,h];bit(T0,E1,.014);const w=Math.sin(A.time*17+i*2.1)*.09;let p=E1;
  for(let k=1;k<SEG;k++){const u=k/(SEG-1);let q;if(out)q=u<.5?[CAB[0]+(1.32-CAB[0])*u*2,E1[1]-1.0*u*2,h+(-4.38-h)*u*2]:[1.32+(u-.5)*1.5,E1[1]-1.0-(u-.5)*.9+w*(u-.4),-4.38-(u-.5)*(7+i*.25)];else{const ex=x-fx*.27-(o.ld?.3:0),ey=FL+(o.y||1.42),ez=z-(o.ld||0)-fz*.27;q=[E1[0]+(ex-E1[0])*u,E1[1]+(ey-E1[1])*u-.22*Math.sin(u*PI),E1[2]+(ez-E1[2])*u]}bit(p,q,.011);p=q}};
 const ht=r.ht||0,call=i=>{if(r===me()&&r.st===0&&!r.quick&&ht-dt<hookAt(i)&&ht>=hookAt(i)&&E.snd)E.snd('c47_hook',i===C.you?.7:.3,cl(((r.i||C.you)-i)*.12,-.6,.6),R(.92,1.08))};
 for(const m of r.pals?r.men.concat(r.pals):r.men){let q=m.pc;if(q&&q.pl===r)m.pq=q;q=m.pq;if(!q)continue;call(q.i);if(ht<hookAt(q.i))continue;const out=!!q.st||!m.pc,f=(q.face||0)-r.yaw;line(q,q.i,out,q.lx,q.lz+.02,Math.sin(f),Math.cos(f))}
 const arm=g.arm;arm.visible=false;if(!r.p||r.p.dummy||r.p.ride!==r&&r.st===0){}else{const i=r.i||C.you,o=r.own||(r.own={y:1.25}),t=ht-hookAt(i),lead=.56;call(i);o.ld=-lead;if(t>=0||r.quick)line(o,i,r.st>0,r.lx,r.lz-lead,0,-1);
  if(r.st===0&&!r.quick&&t>-.8&&t<2.2&&r.left>1.1){const k=ez(cl((t+.8)/.75,0,1))*(1-ez(cl((t-1.4)/.7,0,1))),ey=FL+(r.eyeH||1.62);arm.visible=true;_a.set(r.lx-.30,ey-.62,r.lz-.12);_b.set(CAB[0]+.03,ey-.75+(CAB[1]-.2-ey+.75)*k,r.lz-lead+.03);arm.position.copy(_b);arm.quaternion.setFromUnitVectors(_z,_b.clone().sub(_a).normalize())}}
 g.ln.geometry.setDrawRange(0,n/3);P.needsUpdate=true}
// one "Go!" for every man, by the jumpmaster at the door
let goT=-9;const go=(r,i)=>{if(r!==me()||!E.call||A.time-goT<.3)return;goT=A.time;const n=i-C.you,j=r.men.find(m=>m.pc&&m.pc.jm&&!m.pc.st);if(j)j.pc.wave=A.time;const s=sideNow(),L=(JL[s].jm_go||[]).map(T3).filter(x=>rec(s,x[0])),x=L.length&&L[Math.min(L.length-1,i===0?2:n===0?1:0)],vol=n>0?Math.max(.12,.55-n*.12):1;if(n>0&&E.busy())return;talk.cmd=talk.rest=A.time+.4;if(x)E.call(s+'|'+x[0],n>0?null:j,vol,'jump');else E.call('jm go'+(n===0?4:1+i%3),n>0?null:j,vol)};
// how they sit and stand: rifle upright between the knees; on the feet the left hand is on the static line
const SIT=[0,.51,-.03, -.06,0,0, .10,0,0, .08,0,0, -.15,.09,.40,0,-.12,-.05,1,.7, .15,.09,.40,0,.12,.05,1,.7, .02,.02,.36, -1.42,0,0, 1,.2,.9,.4, -.7,-1,0, .7,-1,0, 1,-.2,.9,.3];
const HELD=[-.27,.12,.10,-1.36,0,0];
A.pcPose=function(p,s,m){const q=s.pc,r=q.pl;if(q.st||!r||!r.g.lit)return;const k=cl(m.q,0,1);if(k<1){const w=(1-k)*cl((q.up-.4)*3,0,1);for(let i=0;i<6;i++)p[28+i]+=(HELD[i]-p[28+i])*(1-k);p[38]=-.7;p[39]=-1;p[40]=-.5;p[7]*=k;p[4]*=k;
  const t=(r.ht||0)-hookAt(q.i)+.7,h=ez(cl(t/.6,0,1))*w;const a=s.mv.yaw-r.yaw,c=Math.cos(a),n=Math.sin(a),X=CAB[0]-q.lx,Z=.02;p[34]=1-h;p[35]=(X*c-Z*n)/1.1;p[36]=(CAB[1]-.2-FL)/1.1;p[37]=(X*n+Z*c)/1.1+.03;p[41]=1;p[42]=-.5;p[43]=.3;
  if(q.jm&&h>.5&&q.wave!==undefined){const u=cl((A.time-q.wave)/.4,0,1),b=Math.sin(u*PI);p[44]=1-b;p[45]=-.25;p[46]=1.25;p[47]=.58;p[6]+=.18*b}}
 if(k>0)for(let i=0;i<48;i++)p[i]+=(SIT[i]-p[i])*k};
// they lean with the plane, so nobody's head leaves the cabin when it rolls
const _m=new T.Matrix4(),_m2=new T.Matrix4(),_e=new T.Euler(0,0,0,'YXZ');
A.pcTilt=function(s,e,k){const q=s.pc,r=q.pl;if(q.st||!r||r.gone||!s.mv)return;_m.makeRotationFromEuler(_e.set(r.pitch,r.yaw,r.bank,'YXZ')).multiply(_m2.makeRotationY(s.mv.yaw-r.yaw));const a=_m.elements;for(let i=0;i<3;i++)for(let j=0;j<3;j++)e[k+i*4+j]=a[i*4+j]*1.1};
// ---------- a plane on its way ----------
function fly(o){const r=Object.assign({t:0,bank:0,pitch:0,v:C.speed},o);r.g=plane(o.cabin);const e=new T.Euler(0,0,0,'YXZ'),v=new T.Vector3();
 r.at=(x,y,z)=>{v.set(x,y,z).applyEuler(e.set(r.pitch,r.yaw,r.bank,'YXZ'));return [r.x+v.x,r.y+v.y,r.z+v.z]};
 r.move=dt=>{r.t+=dt;r.x+=Math.sin(r.yaw)*r.v*dt;r.z+=Math.cos(r.yaw)*r.v*dt;r.g.position.set(r.x,r.y,r.z);r.g.rotation.set(r.pitch,r.yaw,r.bank,'YXZ');if(r.g.lit&&r.men)cabin(r,dt)};r.move(0);planes.push(r);return r}
const drop=r=>{A.scene.remove(r.g);r.gone=true};
// idle men of the airborne side, far from you and out of your sight
function idle(n){const p=A.player,L=[];if(!p)return L;for(const s of A.inf)if(s.alive&&s.team==='US'&&!s.sq&&!s.ride&&!s.car&&!s.pc&&!s.dd&&!s.snp&&!s.nest&&!s.gh&&!s.entry&&!s.med&&!s.tun&&!(s.engT>0)&&hyp(s.x-p.pos.x,s.z-p.pos.z)>170)L.push(s);L.sort(()=>Math.random()-.5);return L.slice(0,n)}
function pass(){const men=idle(C.drop);if(men.length<4)return false;const f=A.footFrontPoint?A.footFrontPoint('US'):A.M.points[1],h=A.M.hq.US,dx=h[0]-f.x,dz=h[1]-f.z,L=hyp(dx,dz)||1,k=Math.min(L,R(120,190))/L,c=spot(f.x+dx*k,f.z+dz*k,40);if(!c)return false;
 const yaw=Math.atan2(-dx,-dz)+R(-.7,.7),s=Math.sin(yaw),z=Math.cos(yaw),far=C.speed*17,y=Math.max(A.H(c[0],c[1]),0)+C.high+R(-6,14);
 const r=fly({x:c[0]-s*far,z:c[1]-z*far,y,yaw,ai:1,c,men});men.forEach((m,i)=>{m.pc={st:0,pl:r,lx:0,lz:-2+i*.6,i};m.sq=null;m.grp=null;m.lift=0});
 if(hosts()){r.seed=r0();r.L=men.map((m,i)=>row(r,i,men.length));A.NET.ev.push(['ep',r.seed,r.x,r.z,r.y,r.yaw,men.length,...r.L.flat()].map(v=>typeof v==='number'?Math.round(v*1000)/1000:v))}return true}
const r0=()=>1+Math.floor(Math.random()*9999),row=(r,i,n)=>{const a=(i-n/2)*13;return spot(r.c[0]+Math.sin(r.yaw)*a+R(-9,9),r.c[1]+Math.cos(r.yaw)*a+R(-9,9),10)||r.c};
// a friend's page: the same plane from the host's note, with pictures of the men; the real ones appear where these come down
C.event=function(e){const[k,x,z,y,yaw,n,...L]=e.slice(1);if(!on()||!guest()||![k,x,z,y,yaw,n,...L].every(Number.isFinite)||!Number.isInteger(n)||n<1||n>12||L.length!==n*2||hyp(x,z)>2500||y>400)return;
 const r=fly({x,z,y,yaw,ai:1,men:[],seed:k,L:[]});for(let i=0;i<n;i++){const m=E.spawn();m.sq='other';m.grp=null;m.pc={st:0,pl:r,lx:0,lz:-2+i*.6,i};r.men.push(m);r.L.push([L[i*2],L[i*2+1]])}};
function aiPlanes(dt){for(let i=planes.length-1;i>=0;i--){const r=planes[i];if(r.gone){planes.splice(i,1);continue}if(r.mine)continue;r.move(dt);
  if(r.burn){r.burn+=dt;r.pitch+=dt*.035;r.bank+=dt*.12*r.burn*.3;r.y-=dt*r.burn*4.5;if(Math.random()<dt*45){const w=r.at(2.9,-.6,0);A.fx('fire',w[0],w[1],w[2],R(-2,2),R(-1,1),R(-2,2),R(.4,.9),R(.9,1.8),1);A.fx('dark',w[0],w[1],w[2],R(-1,1),R(0,2),R(-1,1),R(2,3.5),1.2,2.4)}if(r.y<A.H(cl(r.x,-A.HALF,A.HALF),cl(r.z,-A.HALF,A.HALF))+4||r.burn>14){if(r.y<40){A.burst('he',r.x,Math.max(0,r.y),r.z,4);if(window.SFX)SFX.heBurst({x:r.x,y:r.y,z:r.z},2)}drop(r)}continue}
  if(r.ai){const run=(r.t-15.6)/.42;for(const m of r.men){const q=m.pc;if(q&&q.pl===r&&!q.st&&run>q.i){jump(m,r,r.L?r.L[q.i]:row(r,q.i,r.men.length),r.seed)}}
   const p=A.camPos;if(r.t>4&&r.t<28&&p&&hyp(r.x-p.x,r.z-p.z)<650){if(Math.random()<dt*3.2)burst(r,R(16,60),.5);if(Math.random()<dt*4)trace(r)}}
  if(r.t>(r.life||38))drop(r)}}
let hum=0,hummed=false,humR=1;
// the loudest plane near you, a little lower in pitch once it flies away
function roar(){const p=A.camPos;hum=0;humR=1;if(!p)return;for(const r of planes){if(r.gone)continue;const dx=r.x-p.x,dy=r.y-p.y,dz=r.z-p.z,d=hyp(dx,dy,dz),v=.62*Math.pow(cl(1-(d-25)/560,0,1),1.6);if(v>hum){hum=v;humR=1-.07*(dx*Math.sin(r.yaw)+dz*Math.cos(r.yaw))/(d+1)}}}
// a burst of flak near plane r
function burst(r,d,v){const a=R(0,6.283),w=r.at(Math.cos(a)*d,Math.sin(a)*d*.55,R(-6,30));A.fx('flash',w[0],w[1],w[2],0,0,0,.09,2.6);for(let i=0;i<5;i++)A.fx('dark',w[0]+R(-1.4,1.4),w[1]+R(-1.4,1.4),w[2]+R(-1.4,1.4),R(-1,1),R(-.6,.6),R(-1,1),R(3,5),R(1.4,2.6),.5);if(window.SFX)SFX.heBurst({x:w[0],y:w[1],z:w[2]},v)}
const pop=(x,y,z,v)=>{A.fx('flash',x,y,z,0,0,0,.09,2.6);for(let i=0;i<4;i++)A.fx('dark',x+R(-1.4,1.4),y+R(-1.4,1.4),z+R(-1.4,1.4),R(-1,1),R(-.6,.6),R(-1,1),R(3,5),R(1.4,2.6),.5);if(window.SFX)SFX.heBurst({x,y,z},v)};
const trace=r=>{if(!E.shot)return;const s=R(-1,1),b=r.at(R(6,40)*(Math.random()<.8?1:-1),R(-9,16),R(-16,20)),x=cl(b[0]+R(-160,160),-590,590),z=cl(b[2]+R(-160,160),-590,590),y=A.H(x,z)+2;const n=r.mine?7:5;for(let i=0;i<n;i++)E.shot([x,y,z],[b[0]+s*i,b[1],b[2]+i],-i*.1);return [x,y,z]};
// ---------- you ----------
// quick: the short one. T0: where you would have stood
function board(p,quick){if(p.entry&&A.ENTRY)A.ENTRY.stopPlayer(p);p.from=null;const o=arguments[2],hum=o?o.men:hosts()?A.TOG.humans():1;const T0=[p.pos.x,p.pos.z],yaw=p.yaw,H0=Math.max(A.H(T0[0],T0[1]),0),hi=quick?C.again.high:C.high,sec=quick?C.again.ride:C.ride+(hum>1?C.wait:0),back=quick?30:58,s=Math.sin(yaw),c=Math.cos(yaw);
 const far=C.speed*sec+back;const r=fly({x:T0[0]-s*far,z:T0[1]-c*far,y:H0+hi,yaw,cabin:true,mine:true});
 Object.assign(r,{sec,ch:1,ent:true,foot:true,p,st:0,quick,left:sec,T:T0,face:yaw,open:0,eye:.8,lx:-.05,lz:quick?-3.6:2.3,ang:0,men:[],wing:[]});
 p.ride=r;p.crouched=false;p.vel.set(0,0,0);p.yaw=quick?yaw+PI/2:yaw+PI+.12;p.pitch=quick?-.12:0;p.sqOn=true; // the squad forms up once you are down
 if(!quick){const n=C.stick;for(let i=0;i<n;i++){if(i>=C.you&&i<C.you+hum)continue;const m=E.spawn();m.sq=m.grp=null;m.snp=null;const [sx,z]=seatOf(i);const jm=i===n-1;m.pc={st:0,pl:r,i,jm,lx:jm?-.98:sx,lz:jm?-4.9:z,seat:jm?[-.98,-4.9]:[sx,z],low:true,up:0,pos:manAt};r.men.push(m)}
  r.wing.push(fly({x:r.x+c*46-s*14,z:r.z-s*46-c*14,y:r.y+3,yaw,life:C.ride+9}),fly({x:r.x-c*44-s*22,z:r.z+s*44-c*22,y:r.y+7,yaw,life:C.ride+9}));for(const w of r.wing)w.sisters=1}
 seatMe(r);sit(p,r);return r}
// where a man of your stick is: on the bench, standing in line, shuffling to the door
function manAt(s,q,dt){const r=q.pl;if(r.up)q.up=Math.min(1,q.up+dt*1.3);const u=ez(cl(q.up/.75,0,1));if(q.jm){q.low=q.up<.5;q.lx=q.seat[0]+(.42-q.seat[0])*u;q.lz=q.seat[1]-.32*u;q.face=q.up<.4?r.yaw+PI/2:r.yaw+.35;return}q.low=q.up<.55;const line=Math.max(0,q.i-(r.out||0)),x=-.08,z=-3.55+line*.72+(q.i>C.you?.5:0);q.zz=q.zz===undefined?-3.55+q.i*.66:q.zz+cl(z-q.zz,-3*dt,3*dt);q.lx=q.seat[0]+(x+(line<1&&r.go?.75:0)-q.seat[0])*u;q.lz=q.seat[1]+(q.zz-q.seat[1])*u;q.face=q.up<.4?r.yaw-PI/2*Math.sign(q.seat[0]):r.yaw+PI-(line<1?PI/2:0)+.1*Math.sin(A.time*1.3+q.i)}
const _w=new T.Vector3();
function sit(p,r){const w=r.at(r.lx,FL,r.lz);p.pos.set(w[0],w[1],w[2]);p.eye=r.eyeH||1.62;p.ground=true;p.vel.set(0,0,0);p.speed=0;p.ads=0;p.spr=0;p.bob=0}
function start(p,o){const r=board(p,false,o),I=C.info[A.mapKey]||['','',''],men=r.men;talk.cmd=talk.rest=talk.hold=0;talk.last=talk.ch=null;r.eyeH=1.12;
 E.start({kind:'chute',eta:()=>r.left,skip(){if(A.NET&&A.NET.mode&&A.TOG.skip(r))return;r.left=Math.min(r.left,C.skipTo);r.up=1;r.ht=9;r.out=C.you;r.go=1;for(const m of men)if(m.pc&&!m.pc.st){m.pc.up=1;if(m.pc.i<C.you)jump(m,r,near(r,m.pc.i))}r.x=r.T[0]-Math.sin(r.yaw)*(58+C.speed*r.left);r.z=r.T[1]-Math.cos(r.yaw)*(58+C.speed*r.left);for(const w of r.wing)drop(w);r.lz=-3.6;r.lx=-.05;lamp(r,1)},
  done:()=>r.st>=2||p.ride!==r,dead:false,tick(dt,e){flakTick(r,dt,e);if(r.cnt&&e>12.1&&!E.busy()&&A.time>=talk.cmd)count(r,r.cnt++-1);if(!r.up&&e>24.4&&e<r.sec-1&&(r.nv||0)<2&&man('nerves',crewIn(r)))r.nv=(r.nv||0)+1},
  beats:[[99,()=>E.title(I[0],I[1],5.5)],
   [22.4,()=>{lamp(r,0);E.shout('GET READY!');order('jm_ready')}],[19.8,()=>{r.up=1;order('jm_up')}],[17.2,()=>order('jm_hook')],
   [15,()=>{burst(r,16,1.1);shake(r,1)}],[18.4,()=>man('hooked',crewIn(r))],[15.8,()=>order('jm_check')],[14.5,()=>{r.cnt=order('jm_sound')?1:0}],[12.2,()=>{const w=r.wing[0];if(w){w.burn=.01;const a=w.at(2.9,-.6,0);A.burst('he',a[0],a[1],a[2],2);if(window.SFX)SFX.heBurst({x:a[0],y:a[1],z:a[2]},1.3)}shake(r,.8)}],
   [11.7,()=>{r.cnt=0;E.cutOff();if(Math.random()<.35)order('jm_hold');else man('plane_hit',crewIn(r),undefined,false,true)}],[9.6,()=>{E.shout('10 SECONDS');order('jm_door')}],[7,()=>{burst(r,13,1.2);shake(r,1.3);man('flak',crewIn(r),undefined,false,true)}],
   [C.you*.55+.5,()=>{lamp(r,1);r.go=1;E.shout('GO! GO! GO!')}]]});return r}
let airOn=false,winded=false;
const lamp=(r,g)=>{const L=r.g.lamps;if(L){r.g.sig=g?2:1;L[0].material.color.setHex(g?0x3a1512:0xff3a22);L[1].material.color.setHex(g?0x4dff70:0x12331a)}if(r===me()&&E.snd&&r.rang!==g){r.rang=g;if(g)E.snd('c47_bell',r.quick?.45:.8);else E.snd('clb',.5)}};
const shake=(r,k)=>{A.shake=Math.max(A.shake||0,k);r.kick=(r.kick||0)+k*.11*(Math.random()<.5?-1:1)};
const near=(r,i)=>{const a=(i-C.you)*11+R(-3,3),b=R(8,20)*(Math.random()<.5?-1:1),s=Math.sin(r.yaw),c=Math.cos(r.yaw);return spot(r.T[0]+s*a+c*b,r.T[1]+c*a-s*b,8)||r.T};
function flakTick(r,dt,e){if(r.st)return;const k=e>25?.3:e>21?.6:1;
 if((r.ft=(r.ft===undefined?1.5:r.ft)-dt)<=0){r.ft=R(.13,.6)/k;const w=Math.random()<.3&&r.wing.find(w=>!w.gone&&!w.burn);burst(w||r,R(w?10:16,72),R(.3,.7));if(!w&&Math.random()<.25)shake(r,R(.2,.55))}
 if((r.tt=(r.tt===undefined?2:r.tt)-dt)<=0){r.tt=R(.07,.32)/k;const g=trace(r);if(g&&!(r.gq>0)&&!((r.gr=(r.gr||0))>0)&&Math.random()<.6){r.gr=R(1.1,2.4);r.gq=R(4,8)|0;r.gp={x:r.x+cl(g[0]-r.x,-75,75),y:g[1],z:r.z+cl(g[2]-r.z,-75,75)};r.gt=0}}
 // the 20 mm guns down there, about seven rounds a second
 if(r.gr>0)r.gr-=dt;if(r.gq>0&&(r.gt-=dt)<=0){r.gt=.14;r.gq--;if(window.SFX)SFX.cannon(r.gp,20,800,false)}
 // splinters on the skin of the plane
 if(e<21&&(r.pt=(r.pt===undefined?1:r.pt)-dt)<=0){r.pt=R(.5,2.6);const s=Math.random()<.5?-1:1,z=R(-3,4),n=R(1,4)|0;for(let i=0;i<n;i++){const w=r.at(s*1.42,R(-.3,.7),z+i*.35);if(window.SFX)SFX.ping({x:w[0],y:w[1],z:w[2]});for(let j=0;j<4;j++)A.fx('spark',w[0],w[1],w[2],Math.sin(r.yaw)*r.v-s*Math.cos(r.yaw)*R(.5,2.5),R(-1,1.5),Math.cos(r.yaw)*r.v+s*Math.sin(r.yaw)*R(.5,2.5),.25,.05,0,7)}}
}
// every step while something carries you
function step(p,r,dt){r.move(dt);if(r.st===0){r.left-=dt;r.kick=(r.kick||0)*Math.exp(-1.1*dt);r.kv=(r.kv||0)+(-r.bank*7-(r.kv||0)*1.6)*dt+r.kick*dt*9;r.bank+=r.kv*dt+Math.sin(r.t*.9)*.0006;r.pitch=.02*Math.sin(r.t*.7);
   if(r.up){r.u=Math.min(1,(r.u||0)+dt*1.1);r.eyeH=1.12+.5*ez(r.u);if(!r.quick&&(r.tu=(r.tu||0)+dt)<1.3){const w=r.yaw+PI+.12;p.yaw+=Math.atan2(Math.sin(w-p.yaw),Math.cos(w-p.yaw))*Math.min(1,dt*4)}}
   if(r.go&&!r.quick&&!r.sh)for(const m of r.men){const q=m.pc;if(q&&!q.st&&q.pl===r&&q.i<C.you&&r.left<(C.you-q.i)*.55+.2){jump(m,r,near(r,q.i));r.out=q.i+1}}
   if(!r.quick&&r.up){const k=Math.max(0,(r.i||C.you)-(r.out||0)),z=-3.55+k*.72+(k?.45:0);r.lz+=cl(z-r.lz,-3*dt,3*dt);r.lx+=((k?.04:-.05)-r.lx)*dt*2;const t=(r.ht||0)-hookAt(r.i||C.you);if(t>-.9&&t<2)p.pitch+=((t<1.1?.4:.02)-p.pitch)*Math.min(1,dt*4)}
   if(r.left<.55){r.lx+=(1.05-r.lx)*dt*7;const w=r.yaw+PI/2,d=Math.atan2(Math.sin(w-p.yaw),Math.cos(w-p.yaw));p.yaw+=d*Math.min(1,dt*7);p.pitch+=(-.25-p.pitch)*dt*5}
   sit(p,r);
   if(r.left<=0){if(!r.quick)go(r,C.you);r.st=1;r.t0=0;const w=r.at(2.1,FL-.3,-3.8),s=Math.sin(r.yaw),c=Math.cos(r.yaw),q=r.me={st:1,t:0,fall:r.quick?.45:C.fall,x:w[0],y:w[1],z:w[2],vx:s*r.v*.8,vz:c*r.v*.8,vy:-1.5,T:r.T,ph:0};r.go=1;if(E.snd)E.snd('c47_fall',r.quick?.5:.9);
    // the rest of the stick follows you out
    for(const m of r.men){const q=m.pc;if(q&&!q.st)q.wait=(q.i-C.you)*.55}
    r.look=p.yaw}
   return}
 if(!r.sh)for(const m of r.men){const q=m.pc;if(q&&!q.st&&(q.wait-=dt)<=0){jump(m,r,near(r,q.i))}}
 const q=r.me,I=p.inp0||{};
 if(q.st===2){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),f=I.f||0,d=I.s||0,h=q.y-A.H(q.x,q.z);if(h>9&&(f||d)){const l=Math.max(1,hyp(f,d)),k=C.steer*dt*1.5/l,x=r.T[0]+(s*f-c*d)*k,z=r.T[1]+(c*f+s*d)*k,L=A.HALF-30;if(Math.abs(x)<L&&Math.abs(z)<L)r.T=q.T=[x,z]}
  if(h<(r.ok?14:45)&&(r.ok||0)<2){r.ok=h<14?2:1;if(!good(r.T[0],r.T[1]))r.T=q.T=spot(r.T[0],r.T[1],7)||r.T}}
 const e=drift(q,dt,r.quick?C.again.down:C.down);p.pos.set(q.x,q.y,q.z);p.eye=1.62;p.ground=false;p.vel.set(0,0,0);r.x0=q.x;
 if(e==='open'){r.st=2;A.shake=Math.max(A.shake||0,1.1);r.jolt=1;if(window.SFX){if(!(E.snd&&E.snd('c47_open',1.1)))SFX.thud(p.eyePos(new T.Vector3()),1.4);E.wind(.8);winded=true}r.cy=[1.6,5.2];const w=r.face,d=Math.atan2(Math.sin(w-p.yaw),Math.cos(w-p.yaw));r.turn=d}
 // the canopy opens and turns you towards the fight
 if(r.st===2&&r.turn){const k=Math.min(1,dt*1.8),d=r.turn*k;r.turn-=d;if(Math.abs(r.turn)<.01)r.turn=0;p.yaw+=d;p.pitch+=(-.3-p.pitch)*dt*1.2}
 if(r.st===2&&!r.quick&&r.cy&&r.cy.length&&q.t>r.cy[0]){r.cy.shift();man('canopy',crewOut(r))}
 if(r.st===2&&!r.quick){if((r.tt=(r.tt||0)-dt)<=0){r.tt=R(.08,.36);if(Math.random()<.22){const a=R(0,6.283),d=R(35,95);pop(q.x+Math.sin(a)*d,q.y+R(0,45),q.z+Math.cos(a)*d,R(.3,.6))}const x=q.x+R(-90,90),z=q.z+R(-90,90);if(E.shot)for(let i=0;i<4;i++)E.shot([x,A.H(cl(x,-590,590),cl(z,-590,590))+1.5,z],[q.x+R(-9,9),q.y+R(-3,12),q.z+R(-9,9)],-i*.09);if(window.SFX&&Math.random()<.25)SFX.whiz({x:q.x+R(-3,3),y:q.y+1.6,z:q.z+R(-3,3)},R(1,4))}}
 if(e==='down'){const y=A.H(q.x,q.z);const bk=p.yaw+PI;lay({x:q.x+Math.sin(bk)*3,y,z:q.z+Math.cos(bk)*3,yaw:q.yaw||0},bk);p.ride=null;if(!r.quick&&man('land',crewOut(r))){talk.hold=A.time+(A.night()?7.7:3.2);talk.ch=sideNow()==='US'&&A.night()?0:null;talk.t0=A.time}p.pos.set(q.x,y,q.z);p.floor=y;p.ground=true;p.vel.set(0,0,0);p.land=.16;p.eye=.75;p.punch=.05;p.bornT=A.time;for(const s of A.inf)if(s.sq===p)s.sq=null;p.sqOn=false;A.shake=Math.max(A.shake||0,.7);if(window.SFX){SFX.thud(p.eyePos(new T.Vector3()),1);E.wind(0)}for(let i=0;i<9;i++)A.fx('dust',q.x,y+.1,q.z,R(-2,2),R(.3,1.2),R(-2,2),1.1,.4,1.2);if(!r.sh){r.mine=false;r.life=r.t+6}}}
// ---------- hooks on the player ----------
function hook(){const S=A.Soldier&&A.Soldier.prototype;if(!S||S.chH)return;S.chH=1;
 for(const k of['bulletMan','wound','killInf'])if(A[k]){const f=A[k],n=k==='bulletMan'?1:0;A[k]=function(){const s=arguments[n];if(s&&s.pc&&!s.pc.st)return;return f.apply(this,arguments)}} /* inside a plane nobody can be hit */ const ch=s=>s.ride&&s.ride.ch?s.ride:null,held=s=>ch(s)||s.ride&&s.ride.en;
 {const f=S.tick;S.tick=function(dt){const r=ch(this);if(!r||!this.alive)return f.call(this,dt);this.inp0={f:this.inp.f,s:this.inp.s};this.inp.fire=this.inp.ads=false;step(this,r,dt);this.tur=this.yaw}}
 for(const k of['jump','crouch','swap','reload','trigger','use','order'])if(S[k]){const f=S[k];S[k]=function(){if(held(this))return;return f.apply(this,arguments)}}
 {const f=S.render;S.render=function(){if(ch(this))return;return f.apply(this,arguments)}}
 {const f=S.draw;S.draw=function(){if(ch(this))return;return f.apply(this,arguments)}}
 {const f=S.cam;S.cam=function(c){f.call(this,c);const r=ch(this);if(!r)return;if(r.st===0){const a=this.yaw-r.yaw;c.rotateZ(r.bank*Math.cos(a));c.rotateX(r.bank*Math.sin(a))}else{const q=r.me;if(q.st===1){const k=q.t/q.fall;c.rotateZ(1.1*Math.sin(k*2.6));c.rotateX(-.5*Math.sin(k*PI))}else{const a=this.yaw,sx=q.sx||0,sz=q.sz||0;c.rotateZ((sz*Math.cos(a)+sx*Math.sin(a))*.9+.7*Math.max(0,1-q.t*1.6)*Math.sin(q.t*7));c.rotateX((sx*Math.cos(a)-sz*Math.sin(a))*.7)}}}}
 {const f=A.toFoot;if(f)A.toFoot=function(g,i){const o=A.player,d=o.alive===false&&!o.fly,n=f.apply(this,arguments);if(on()&&d&&n&&n!==o&&!o.net&&n.foot&&!n.fly&&n.team==='US'&&!(i>=0)){if(hosts())A.TOG.plane(n,true);else board(n,true);E.shout('GO!');if((C.info[A.mapKey]||[])[2]==='us')E.manSay(A.inf.filter(s=>s.alive&&s.team==='US').slice(0,12),["Jump! Don't land on your rifle!"],2);lamp(n.ride,1);if(n.ride)E.engine('plane',.5)}return n}}}
// ---------- start, step, reload ----------
Object.assign(C,{seatOf,seatMe,board,start,pass,spot,near,jump,lay,lamp,manAt,FL});
C.reset=()=>{C.more=null;planes=[];down=[];IM=null;hum=0;nextT=R(5,9);scene=A.scene};
{const f=E.begin;E.begin=function(){C.reset();return f.apply(this,arguments)}}
{const f=E.other;E.other=function(k){if(k!=='chute')return f?f(k):false;hook();const p=A.player;if(!on())return false;if(!p.foot){nextT=4;return false}start(p);return true}}
{const f=E.frame;E.frame=function(dt){hook();f.apply(this,arguments);if(!on())return;if(scene!==A.scene)C.reset();aiPlanes(dt);const r=me(),inside=!!(r&&!r.st);if(inside){hum=r.quick?.5:.6;humR=1}else roar();if(window.SFX&&SFX.air){if(inside)SFX.air(.12,175);else if(airOn)SFX.air(1);airOn=inside}if(!r&&winded){winded=false;E.wind(0)}if(!r){for(const q of planes)if(q.mine&&!q.sh)q.mine=false}
 if(talk.ch!=null&&A.time>=talk.t0+4+talk.ch*1.2){const M=A.inf.filter(s=>s.alive&&s.team==='US'&&A.camPos&&hyp(s.x-A.camPos.x,s.z-A.camPos.z)<45);if(M.length)man('challenge',M,talk.ch,true);if(++talk.ch>2)talk.ch=null}
 lightMen();if(guest())for(const s of A.inf.slice())if(s.prop&&s.pc&&!A.pcMan(s,dt)){if(s.mesh)A.scene.remove(s.mesh);const i=A.inf.indexOf(s);if(i>=0)A.inf.splice(i,1)}
 if(hum>.02){E.engine('plane',hum,humR);hummed=true}else if(hummed&&!inside){E.engine(null,0);hummed=false}
 for(let i=down.length-1;i>=0;i--)if((down[i].lie+=dt)>C.lie)down.splice(i,1);
 if(!A.ended&&!guest()&&!(r&&!r.quick)&&(nextT-=dt)<=0)nextT=pass()?R(C.every[0],C.every[1]):8;draw()}}
// the plane comes from beyond the edge of the map: no minefield warning on the way in
{const f=A.oobStep;if(f)A.oobStep=function(){const o=me();if(!o)return f.apply(this,arguments);const w=A.EDGE.on;A.EDGE.on=false;try{return f.apply(this,arguments)}finally{A.EDGE.on=w}}}
// a saved match: nobody hangs in the air, everybody stands somewhere dry
E.afterResume=()=>{if(E.kind('US')!=='chute')return;for(const r of planes)drop(r);planes=[];const h=A.M.hq.US,fix=(x,z)=>good(x,z,.3)?null:spot(Math.abs(x)<A.HALF-25&&Math.abs(z)<A.HALF-25?x:h[0],Math.abs(x)<A.HALF-25&&Math.abs(z)<A.HALF-25?z:h[1],14);
 for(const s of A.inf){const was=s.pc;if(was)free(s);if(s.team!=='US'||!was&&Math.abs(s.x)<A.HALF-6&&Math.abs(s.z)<A.HALF-6)continue;const q=fix(s.x,s.z);if(q){s.x=q[0];s.z=q[1];s.y=A.H(s.x,s.z);if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}}
 const p=A.player;if(p&&p.foot&&!p.fly){p.ride=null;const q=fix(p.pos.x,p.pos.z);if(q)p.pos.set(q[0],A.H(q[0],q[1]),q[1])}};
})(window.AH);
