// AC-130E "Pave Aegis" (1972) as an earned call-in on the Vietnam maps, US side. You are the gunner: the plane flies a left-hand
// pylon turn and the 20 mm, 40 mm and 105 mm fire out of its left side at whatever the sight is on. Four views, all carried in
// Vietnam: the pilot's window sight, the starlight scope in the forward door, low light television and the early infrared set. Between calls
// the gunship works in the distance (see "in the distance" below). Sounds and crew lines are in snd/ac130.js, fetched only when the gunship is called.
(function(A){
const T=THREE,$=id=>document.getElementById(id),clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);
const gauss=()=>(Math.random()+Math.random()+Math.random()+Math.random()-2)*1.22;
const COST=3,STAY=90,COOL=240,DOWN=300,ALT=1980,RAD=1900,SPD=84;
// ft: seconds from gun to ground at about 2.7 km; gap: seconds between impacts (the 20 mm fires 2,500 a minute, shown as 10 bursts of 4)
const GUNS=[{n:'20 MM',s:'M61 VULCAN',cal:20,ammo:1480,use:4,gap:0.096,ft:4,sd:3},{n:'40 MM',s:'BOFORS',cal:40,ammo:96,use:1,gap:0.6,ft:3.8,sd:1.5},{n:'105 MM',s:'HOWITZER',cal:105,ammo:14,use:1,gap:6,ft:6.8,sd:1.8}];
const SENS=[{n:'WINDOW',s:'PILOT\'S SIGHT',w:[720,380],rt:[960,720],m:0,v:'s0'},{n:'STARLIGHT',s:'NIGHT SCOPE',w:[360,150],rt:[800,600],m:3,v:'ss'},{n:'LOW LIGHT TV',s:'AMPLIFIED LIGHT',w:[330,125],rt:[640,480],m:1,v:'s1'},{n:'INFRARED',s:'EARLY HEAT SET',w:[290,120],rt:[320,240],m:2,v:'s2'}];
const ACT={fire:'fire',g0:'ap',g1:'he',g2:'wp',view:'sight',field:'zoom',next:'map',leave:'gunship'};
let S=null,coolAt=0,sites=[],pack=null,hk=null,asked=false,R=null,callMatch=null;
const now=()=>A.time||0,q=a=>hk&&hk.bound(a[0],a[1]);

// ---------- sounds and voices ----------
A.ac130Pack=d=>{pack=d;pack.buf={}};if(A.ac130Raw)A.ac130Pack(A.ac130Raw); // the one-file download carries the sounds with it
function loadPack(){if(pack||asked||window.__HEADLESS)return;asked=true;const s=document.createElement('script');s.src='snd/ac130.js';s.async=true;s.onerror=()=>{asked=false};document.head.appendChild(s)}
function decode(){const c=window.SFX&&SFX.ctx;if(!pack||!c)return;if(pack.ctx!==c){pack.ctx=c;pack.buf={};for(const k in pack.snd){const b=atob(pack.snd[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);c.decodeAudioData(u.buffer,x=>{pack.buf[k]=x},()=>{})}}}
const mixOf=k=>{const v=A.sel&&A.sel.vol;return v&&Number.isFinite(v[k])?v[k]:0.8};
function play(k,vol,o){const c=window.SFX&&SFX.ctx,b=pack&&pack.buf[k];if(!c||!b||!SFX.preOut)return null;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=vol*mixOf('guns');s.playbackRate.value=o&&o.rate||rnd(0.97,1.03);
 if(o&&o.loop){s.loop=true;s.loopStart=0.08;s.loopEnd=b.duration-0.08}let out=g,lp=null,pn=null;
 if(o&&o.lp){lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.lp;out.connect(lp);out=lp;if(c.createStereoPanner){pn=c.createStereoPanner();pn.pan.value=o.pan||0;out.connect(pn);out=pn}}
 const at=c.currentTime+(o&&o.delay||0);s.connect(g);out.connect(o&&o.own?SFX.ownOut:SFX.preOut);s.start(at,o&&o.loop?0.08:0);if(o&&o.dur)s.stop(at+o.dur);s.onended=()=>out.disconnect();
 return {g,lp,pn,stop(t){try{g.gain.setTargetAtTime(0,c.currentTime,t||0.05);s.stop(c.currentTime+(t||0.05)*6)}catch(e){}}}}
const said={};let vq=[],speaking=null,sayT=0;
function say(keys,pr,gap){if(!S)return;const K=Array.isArray(keys)?keys:[keys],L=pack?K.filter(k=>!pack.vo[k]||A.clean.ok(pack.vo[k][1])):K,k=L[Math.random()*L.length|0],id=K[0],t=S.t;if(!k)return;if(gap&&said[id]!==undefined&&t-said[id]<gap)return;said[id]=t;if(pr>=3){vq=[];if(speaking&&speaking.pr<3){const s=speaking;speaking=null;if(s.stop)s.stop()}}else if(vq.length>1&&pr<2)return;vq.push({k,pr:pr||0,t});vq.sort((a,b)=>b.pr-a.pr)}
const WHO={P:'PILOT',F:'FIRE CONTROL',S:'SENSORS',I:'SCANNER'};
function talk(dt){sayT-=dt;if(speaking||!vq.length||sayT>0)return;const v=vq.shift();if(S.t-v.t>5)return;const L=pack&&pack.vo[v.k];if(!L||!A.clean.ok(L[1]))return;const me=speaking={pr:v.pr};const done=()=>{if(speaking===me){speaking=null;sayT=0.25}};
 S.cap=[WHO[L[0]],L[1]];S.capT=Math.max(2.4,L[1].length*0.075);if(A.voiceOn&&!A.voiceOn()){speaking=null;sayT=1.6;return}
 me.stop=window.SFX&&SFX.voice(L[2],A.voiceVol?A.voiceVol('crew'):0.9,done);if(!me.stop){speaking=null;sayT=1.6}}

// ---------- the call ----------
function why(){const p=A.player;if(!p||A.range)return 'no';if(A.era!=='vn'||p.team!=='US')return 'The AC-130 only flies for the American side in Vietnam';if(!p.alive)return 'dead';if(p.fly)return 'Land first: the AC-130 is called from a tank';if(p.foot)return 'Climb into a tank first: the AC-130 is called over its radio';if(A.timeLeft<20)return 'Too late for the AC-130, the match is almost over';const w=coolAt-now();if(callMatch===A.M&&w>0)return (lost===A.M?'AC-130 lost. The next one is here in ':'AC-130 back on station in ')+Math.ceil(w)+' s';
 if(A.myPoints<COST)return 'AC-130 costs '+COST+' tank points, you have '+A.myPoints;return ''}
const canCall=()=>!S&&!!hk&&!why();
function call(){if(S||!hk)return false;const w=why();if(w){if(w!=='no'&&w!=='dead')hk.flash(w,'bad');return false}if(api.ask&&api.ask())return true;A.myPoints-=COST;callMatch=A.M;start();return true} // api.ask: a friend asks the host first, who takes the points

function start(){loadPack();boomGPU();hk.prep();if(A.nv){A.nv.off();A.nv.restore()}lost=null;aboard();const p=A.player,sc=A.scene;
 S={t:0,left:STAY,intro:3.2,gun:1,sen:nightK()>0.5?1:0,fld:0,ammo:GUNS.map(g=>g.ammo),cd:[0,0,0],rel:[0,0,0],aim:new T.Vector3(p.pos.x,0,p.pos.z),eye:new T.Vector3(p.pos.x,0,p.pos.z),a:rnd(0,6.28),C:{x:p.pos.x*0.6,z:p.pos.z*0.6},
  pos:new T.Vector3(),fwd:new T.Vector3(),rounds:[],aa:[],fl:[],hits:0,brk:0,brkCd:0,jam:0,snow:0,aaT:rnd(9,13),aaIn:0,cap:null,capT:0,fireK:false,k:{},trk:null,end:0,sync:0,static:0.0,kills:0,men:0,recoil:0,seen:[],smoked:false,mixT:0};
 for(const k in said)delete said[k];vq=[];speaking=null;
 {const e=GUNS.map(()=>0);S.cd=e}
 // open the sight on the nearest enemy armour rather than on your own tank
 let b=null,bd=1e9;for(const t of A.tanks)if(t.alive&&t.team!==p.team&&!A.inSpawn(t)){const d=t.pos.distanceTo(p.pos);if(d<bd){bd=d;b=t}}
 if(b){S.aim.x=(p.pos.x*0.35+b.pos.x*0.65);S.aim.z=(p.pos.z*0.35+b.pos.z*0.65)}S.eye.copy(S.aim);
 p.bot={};S.p=p;if(A.radio){S.re=A.radio.event;A.radio.event=()=>true}if(A.callouts){A.callouts.reset();S.ce=A.callouts.event;S.cu=A.callouts.update;A.callouts.event=A.callouts.update=()=>{}}S.oc=A.onChatter;A.onChatter=()=>{};
 S.far=sc.children.find(o=>o.isMesh&&o.geometry.parameters&&o.geometry.parameters.width===6000);S.lights=[];sc.traverse(o=>{if(o.isLight)S.lights.push(o)});S.root=new T.Group();S.root.name='ac130';sc.add(S.root);
 S.dots=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff,fog:false,toneMapped:false}),640);S.dots.frustumCulled=false;S.dots.count=0;S.dots.setColorAt(0,new T.Color(1,1,1));S.root.add(S.dots);
 S.plane=planeMesh();S.root.add(S.plane);S.cam=new T.PerspectiveCamera(6,4/3,1,9000);S.near=new T.PerspectiveCamera(60,4/3,0.3,1500);
 S.shadow=hk.renderer().shadowMap.autoUpdate;hk.renderer().shadowMap.autoUpdate=false;placeSites();fly(0);gpu();ui();document.body.classList.add('ac130');
 SFX.engineSet(0,0,0);if(SFX.turret)SFX.turret(0);SFX.otherEngine(null,0,33);api.on=true;hk.grab()}

function stop(silent){if(!S)return;const s=S;S=null;api.on=false;for(const k of['hum','gat'])if(s[k])s[k].stop(0.1);if(speaking&&speaking.stop)speaking.stop();speaking=null;vq=[];
 if(s.re)A.radio.event=s.re;if(s.ce){A.callouts.event=s.ce;A.callouts.update=s.cu}A.onChatter=s.oc;if(s.p)s.p.bot=null;if(A.player&&A.player!==s.p&&A.player.isPlayer)A.player.bot=null;
 if(s.root.parent)s.root.parent.remove(s.root);s.dots.geometry.dispose();s.dots.material.dispose();s.dots.dispose();for(const o of s.sync2||[])o.layers.disable(6);
 const r=hk.renderer();r.setRenderTarget(null);r.shadowMap.autoUpdate=s.shadow;r.autoClear=true;r.setClearColor(0,1);document.body.classList.remove('ac130');hk.resize();if(el)el.classList.add('hide');A.shake=0;if(A.sel)SFX.setMix(A.sel.vol);
 if(A.nv){A.nv.on=false;A.nv.restore()}const down=!silent&&s.hits>=3;coolAt=now()+COOL;if(!silent)hk.back();ashore(down,silent)}

// ---------- NVA 37 mm guns ----------
function placeSites(){for(const s of sites)if(s.m&&s.M!==A.M&&s.m.parent)s.m.parent.remove(s.m);sites=sites.filter(s=>s.M===A.M);const hq=A.M.hq.GER,us=A.M.hq.US,want=2;
 for(let i=0;i<want;i++){let s=sites[i];if(s&&s.hp>0)continue;if(s&&s.m&&s.m.parent)s.m.parent.remove(s.m);let P=null;
  for(let k=0;k<90;k++){const a=Math.atan2(us[1]-hq[1],us[0]-hq[0])+(i?1:-1)*rnd(0.3,1.5),d=rnd(95,330),x=hq[0]+Math.cos(a)*d,z=hq[1]+Math.sin(a)*d;if(Math.abs(x)>565||Math.abs(z)>565||A.isWater(x,z)||A.indoors(x,z,4))continue;
   let open=true;if(k<70&&A.tb)for(const j of A.vegNear(A.tb,x,z)){const t=A.trees[j];if(!t.down&&Math.hypot(t.x-x,t.z-z)<9){open=false;break}}if(!open||A.M.points.some(p=>Math.hypot(p.x-x,p.z-z)<50)||sites.some(o=>o.hp>0&&Math.hypot(o.x-x,o.z-z)<90))continue;P=[x,z];break}
  if(!P)continue;s={M:A.M,x:P[0],z:P[1],y:A.H(P[0],P[1]),hp:100,m:null};s.m=aaMesh();s.m.position.set(s.x,s.y,s.z);s.m.rotation.y=rnd(0,6);A.scene.add(s.m);sites[i]=s}
 sites=sites.filter(Boolean)}
function aaMesh(){const b=new A.GB(),G=0x4a5136,D=0x33372a,B=0x8c7d5a;for(let i=0;i<14;i++){if(i===3)continue;const a=i/14*6.283;b.box(1.35,0.8,0.7,i%2?B:0x7f7150,Math.sin(a)*3.4,0.35,Math.cos(a)*3.4,0,a,0)}
 b.cyl(3.3,0.06,14,0x6e5a3c,0,0.05,0);b.box(0.5,0.35,3.4,G,0,0.45,0);b.cyl(0.45,0.7,10,G,0,0.9,0);b.box(1.5,0.7,1.1,G,0,1.35,-0.2);b.cyl(0.07,3.4,8,D,0,2.6,1.1,0.75,0,0);b.cyl(0.13,0.35,8,D,0,3.75,2.15,0.75,0,0);b.box(1.7,0.9,0.06,G,0,1.75,0.45,-0.2,0,0);
 for(const x of[-0.75,0.75])b.cyl(0.45,0.16,12,0x23241c,x,0.45,-1.5,0,0,Math.PI/2);return b.mesh()}
function siteHit(s,d){if(s.hp<=0)return;s.hp-=d;if(s.hp>0)return;const y=A.H(s.x,s.z);A.burst('kill',s.x,y+1,s.z);SFX.heBurst({x:s.x,y,z:s.z},1.8);if(s.m)s.m.traverse(o=>{if(o.isMesh)o.material=A.mat(0x2a2724)});S.fl.push({p:new T.Vector3(s.x,y+2,s.z),t:0.5,m:0.5,s:12});say('aak',2)}
function flak(dt){const live=sites.filter(s=>s.hp>0);if(S.intro<=0&&S.end<=0&&live.length&&(S.aaT-=dt)<=0&&!S.vol){const s=live[Math.random()*live.length|0];S.vol={s,n:9,t:0,eta:4.3,hit:Math.random()<0.62};S.aaT=rnd(9,15);say(['aa1','aa2'],3)}
 const v=S.vol;if(v){v.eta-=dt;v.t-=dt;if(v.n>0&&v.t<=0&&v.s.hp>0){v.t=0.17;v.n--;const off=new T.Vector3(rnd(-38,38),rnd(-30,30),rnd(-38,38));S.aa.push({s:v.s,a:new T.Vector3(v.s.x,v.s.y+3.5,v.s.z),off,t:0,T:3.3});A.fx('flash',v.s.x,v.s.y+3.6,v.s.z,0,0,0,0.09,1.8);SFX.cannon({x:v.s.x,y:v.s.y+3,z:v.s.z},37,860,false)}
  if(v.s.hp<=0&&v.n===9)S.vol=null;else if(v.eta<=0){S.vol=null;if(v.dodged||!v.hit||v.n>5){play('flak',0.5);S.snow=Math.max(S.snow,0.25);say(['cl2','cl1'],2)}
   else{S.hits++;play('flak',1.5);S.shake=1.6;S.snow=1.2;if(S.hits>=3){S.end=3.2;say('abort',3)}else{say(['hit1','hit2'],3);if(S.hits===1){S.jam=6;S.jg=S.gun}else S.snow=4.5}}}}
 for(let i=S.aa.length-1;i>=0;i--){const r=S.aa[i];r.t+=dt;if(r.t>r.T)S.aa.splice(i,1)}
 S.brk=Math.max(0,S.brk-dt);S.brkCd=Math.max(0,S.brkCd-dt);if(S.wasBrk&&S.brk<=0){S.wasBrk=false;if(S.end<=0)say('back',1)}}
function breakOff(){if(!S||S.intro>0||S.end>0||S.brk>0||S.brkCd>0)return;S.brk=3.4;S.brkCd=8;S.wasBrk=true;S.bs=Math.random()<0.5?-1:1;if(S.vol&&S.vol.eta>0.25)S.vol.dodged=true;SFX.ui(1);say(['brk1','brk2'],3)}

// ---------- plane, sight, guns ----------
function fly(dt){const w=SPD/RAD;S.a+=w*dt;const dx=S.aim.x-S.C.x,dz=S.aim.z-S.C.z,d=Math.hypot(dx,dz),k=d>1?Math.min(1,14*dt/d):0;S.C.x+=dx*k;S.C.z+=dz*k;const b=S.brk>0?Math.sin(Math.min(1,(3.4-S.brk)/3.4)*Math.PI):0;S.bk=b;
 S.pos.set(S.C.x+(RAD+b*160)*Math.cos(S.a),ALT-b*70,S.C.z-(RAD+b*160)*Math.sin(S.a));S.fwd.set(-Math.sin(S.a),0,-Math.cos(S.a));
 S.plane.position.copy(S.pos);S.plane.rotation.set(0,Math.atan2(S.fwd.x,S.fwd.z),-(0.37-b*0.8*(S.bs||1)),'YXZ');for(const p of S.plane.userData.props)p.rotation.y+=dt*40}
const field=()=>SENS[S.sen].w[S.fld];
function moveAim(dx,dy){if(!S||S.intro>0)return;const h=S.view?S.view.h:innerHeight,m=field()*0.75/h*(A.sel&&A.sel.sens||1),e=S.pos,ax=S.aim.x-e.x,az=S.aim.z-e.z,l=Math.hypot(ax,az)||1,fx=ax/l,fz=az/l,sl=1/Math.sin(Math.atan2(e.y-S.aim.y,l)); // up the screen covers more ground, seen at a slant
 S.trk=null;S.aim.x=clamp(S.aim.x-fz*dx*m-fx*dy*m*sl,-592,592);S.aim.z=clamp(S.aim.z+fx*dx*m-fz*dy*m*sl,-592,592)}
function next(){if(!S||S.intro>0||S.end>0)return;const L=[],me='US',ok=(x,z)=>!S.seen.some(s=>S.t-s.t<14&&Math.hypot(s.x-x,s.z-z)<30)&&Math.hypot(x-S.aim.x,z-S.aim.z)>18;
 for(const s of sites)if(s.hp>0&&ok(s.x,s.z))L.push({x:s.x,z:s.z,k:'spa',w:0.55});for(const t of A.tanks)if(t.alive&&t.team!==me&&!A.inSpawn(t)&&ok(t.pos.x,t.pos.z))L.push({x:t.pos.x,z:t.pos.z,k:'spt',w:0.7,o:t});
 for(const s of A.inf)if(s.alive&&s.team!==me&&Math.abs(s.x)<590&&Math.abs(s.z)<590&&ok(s.x,s.z))L.push({x:s.x,z:s.z,k:'spi',w:1,o:s});if(!L.length){S.seen=[];say('none',1,5);return}
 for(const c of L)c.d=Math.hypot(c.x-S.aim.x,c.z-S.aim.z)*c.w;L.sort((a,b)=>a.d-b.d);const c=L[0];S.seen.push({x:c.x,z:c.z,t:S.t});const a=rnd(0,6.28),r=rnd(0,3);S.trk={o:c.o,p:c.o&&c.o.pos||c.o||c,ox:Math.cos(a)*r,oz:Math.sin(a)*r};SFX.ui(0);say(c.k,1,6)}
function setGun(i){if(!S||i===S.gun||!GUNS[i])return;S.gun=i;SFX.ui(1);say('g'+i,1)}
function setSen(i){if(!S||i===S.sen||!SENS[i])return;S.sen=i;S.fld=0;S.snow=Math.max(S.snow,0.35);S.fresh=true;SFX.ui(1);say(SENS[i].v,1)}
// tips of the barrels on the left side, in the model's own metres (planeMesh): the two 20 mm, the 40 mm, the 105 mm
const TIPS=[[3.62,-0.44,3.7],[4.47,-0.63,0.5],[4.45,-0.62,-2.2],[3.62,-0.44,2.6]];
const barrel=(k,at,rot,big,out)=>out.set(TIPS[k][0],TIPS[k][1],TIPS[k][2]).multiplyScalar(big).applyEuler(rot).add(at);
const LAG=0.4,LAGN=0.12,lag=(t,u,k)=>-SPD*k*t*(1-u); // metres behind the plane, nothing at the barrel and at the target
const muzzle=(i,out)=>barrel(i,S.pos,S.plane.rotation,1,out||new T.Vector3());
function guns(dt){for(let i=0;i<3;i++){const c=S.cd[i];if(c>-1){S.cd[i]=c-dt;if(i===2&&c>0&&S.cd[i]<=0&&S.ammo[2]>0)say('rdy',0,4)}}S.jam=Math.max(0,S.jam-dt);
 const g=GUNS[S.gun],i=S.gun,can=S.intro<=0&&S.end<=0&&S.brk<=0&&!(S.jam>0&&S.jg===i);let on=false;
 if(S.k.fire&&can){if(S.ammo[i]<=0){if(!S.dryT){S.dryT=1;SFX.ui(0);say('dry'+i,2,6)}}else{on=true;let n=0;while(S.cd[i]<=0&&S.ammo[i]>0&&n++<4){S.cd[i]=(S.cd[i]<-0.2?0:S.cd[i])+g.gap;shoot(i,g)}}}if(!S.k.fire)S.dryT=0;
 const spin=on&&i===0;if(spin&&!S.gat)S.gat=play('vulcan',3.8,{loop:true,rate:1,own:1});if(!spin&&S.gat){S.gat.stop(0.06);S.gat=null}}
function shoot(i,g){S.ammo[i]=Math.max(0,S.ammo[i]-g.use);const sd=g.sd*(S.shake>0.3?2:1),o=S.trk&&S.trk.o,ld=o&&o.pos&&Math.hypot(S.trk.p.x-S.eye.x,S.trk.p.z-S.eye.z)<8?(o.speed||0)*g.ft*0.9:0, // on a tracked tank the fire control computer leads it
 x=S.eye.x+gauss()*sd+(ld?Math.sin(o.yaw)*ld:0),z=S.eye.z+gauss()*sd+(ld?Math.cos(o.yaw)*ld:0),to=new T.Vector3(x,A.H(x,z),z),d=S.pos.distanceTo(to);S.rounds.push({i,a:muzzle(i),to,t:0,T:g.ft*d/2745*rnd(0.985,1.015)});if(S.ammo[i]<=0)say('dry'+i,1,6);
 if(i===0)SFX.punch(0.5,0.6,0.15,0.12);if(i===1){play('bof',2.9,{own:1});SFX.punch(0.4,0.5,0.2,0.2);S.kick=Math.max(S.kick||0,0.35)}if(i===2){play('how',2.1,{own:1});play('how',1.7,{own:1,rate:0.55});SFX.punch(0.22,0.32,0.8,0.5);S.kick=1.6;S.thump=1;S.flash=1;S.snow=Math.max(S.snow,0.2)}
 for(const t of A.tanks)if(t.alive&&t.team==='US'&&Math.hypot(t.pos.x-S.eye.x,t.pos.z-S.eye.z)<(i===2?38:18)){say('near',1,14);break}}
function rounds(dt){for(let i=S.rounds.length-1;i>=0;i--){const r=S.rounds[i];r.t+=dt;muzzle(r.i,r.a);if(r.t<r.T)continue;S.rounds.splice(i,1);impact(r)}}
const _d=new T.Vector3();
function impact(r){const p=S.p,P=r.to,i=r.i,cal=GUNS[i].cal;if(i===2&&A.dig)A.dig(P.x,P.z,2.8);_d.copy(P).sub(r.a).normalize();S.fl.push({p:P.clone().add(new T.Vector3(0,1,0)),t:i===2?0.28:0.12,m:i===2?0.28:0.12,s:i===2?6:i?3.4:1.3});if(i===2){boom({x:P.x,y:P.y+0.3,z:P.z},1,false,_d.x,_d.z);S.thump=Math.max(S.thump||0,0.75);S.kick=Math.max(S.kick||0,0.9);play('flak',2.3,{rate:0.45,own:1});play('how',2.1,{rate:0.45,own:1,delay:0.03});play('flak',1.2,{rate:0.28,own:1,delay:0.3});SFX.punch(0.2,0.32,1,0.7)}
 for(const s of sites){const d=Math.hypot(s.x-P.x,s.z-P.z);if(i===2?d<9:i===1?d<4.5:d<3.5)siteHit(s,i===2?100:i===1?36:4)}
 if(api.remote){api.remote(i,P.x,P.z,_d.x,_d.y,_d.z);show(p,P,i,_d);S.chk={t:0.6,n0:S.chk?S.chk.n0:count('GER'),ff0:S.chk?S.chk.ff0:count('US'),ffTank:false};return}
 let men=0;const n0=A.inf.reduce((n,s)=>n+(s.alive&&s.team==='GER'?1:0),0),ff0=A.inf.reduce((n,s)=>n+(s.alive&&s.team==='US'?1:0),0);let ffTank=false;
 ffTank=strike(p,P,i,_d);if(api.hostTell)api.hostTell(p,P,i,_d);
 S.chk={t:0.12,n0,ff0,ffTank,any:S.chk?S.chk.any:false}}
const count=tm=>A.inf.reduce((n,s)=>n+(s.alive&&s.team===tm?1:0),0);
// what everyone sees of an impact
function show(p,P,i,_d){if(i===0){const y=P.y;A.burst('puff',P.x,y,P.z);if(Math.random()<0.5)A.fx('flash',P.x,y+0.4,P.z,0,0,0,0.07,1.1);if(Math.random()<0.55)SFX.divot(P)}
 else{const s=(api.spawn||A.spawnShell)(p,P.clone().addScaledVector(_d,-9).add(new T.Vector3(0,0.3,0)),_d.clone().multiplyScalar(420),'HE',GUNS[i].cal);s._w=1;s.flew=true;s.ac=1}}
// what it does, on the computer that decides
function strike(p,P,i,_d){let ffTank=false;const mine=S&&S.p===p;
 for(const t of A.tanks){if(!t.alive||A.inSpawn(t)||t===p&&i<2)continue;const d=Math.hypot(t.pos.x-P.x,t.pos.z-P.z);if(d>(i===2?8.5:3))continue;if(t.team==='US')ffTank=true;const near=d<3.2,V=t.v.hp,H=t.hp;t.lastHitBy=p;t.barT=3;if(i===2||i===1&&near)A.shotAt(t);
  if(i===2){if(near){H.hull=Math.max(0,H.hull-V.hull*0.52);H.turret=Math.max(0,H.turret-V.turret*0.6);H.track=Math.max(0,H.track-V.track*0.6);H.engine=Math.max(0,H.engine-V.engine*0.45);A.burst('pen',t.pos.x,t.pos.y+2,t.pos.z);if(mine)SFX.own('pen',t.pos);if(Math.random()<0.35&&t.startFire&&!t.engineFire)t.startFire(p)}else{H.track=Math.max(0,H.track-V.track*0.45);H.hull=Math.max(0,H.hull-V.hull*0.1)}}
  else if(i===1&&near){H.hull=Math.max(0,H.hull-V.hull*0.045);H.track=Math.max(0,H.track-V.track*0.08);H.engine=Math.max(0,H.engine-V.engine*0.05);A.burst('spark',t.pos.x,t.pos.y+2,t.pos.z)}else if(i===0){if(Math.random()<0.4)A.burst('ping',t.pos.x+rnd(-1,1),t.pos.y+2.2,t.pos.z+rnd(-1,1));if(Math.random()<0.2)SFX.ping(t.pos)}
  if(H.engine<=0)t.immobile=true;if(H.turret<=0)t.turretOut=true;if(H.hull<=0){A.kill(t,p);if(mine&&t.team!=='US'){S.kills++;say(['tank1','tank2'],2)}}}
 show(p,P,i,_d);if(i===0){for(const s of A.inf)if(s.alive&&Math.hypot(s.x-P.x,s.z-P.z)<2.3){A.killInf(s,p,'HE');if(A.wound)A.wound(s,'MG',P,_d,0)}
  for(const c of A.civ)if(c.alive&&Math.hypot(c.x-P.x,c.z-P.z)<2.3)A.civKill(c,'MG',P,_d,p);for(const c of A.crew)if(c.alive&&Math.hypot(c.x-P.x,c.z-P.z)<2.3){A.killCrew(c);if(A.wound)A.wound(c,'MG',P,_d,0)}}
 return ffTank}
{const r0=A.report;if(r0)A.report=function(r){if(r&&r.shell===undefined&&S&&r.shooter===S.p&&/^HE/.test(r.kind||''))return;return r0.apply(this,arguments)}}
function results(dt){const c=S.chk;if(!c||(c.t-=dt)>0)return;S.chk=null;const n=A.inf.reduce((n,s)=>n+(s.alive&&s.team==='GER'?1:0),0),f=A.inf.reduce((n,s)=>n+(s.alive&&s.team==='US'?1:0),0);if(c.ffTank||f<c.ff0)say('ff',3,7);else if(n<c.n0){S.men+=c.n0-n;say(['inf1','inf2'],1,7)}}

// your tank holds where it stands: the crew keeps shooting, pops smoke under fire, repairs and puts out fires
function tank(dt){const p=A.player;S.p=p;if(!p.alive)return;if(api.remote){p.throttle=p.steer=0;p.mg=false;return}if(!p.bot)p.bot={};try{A.updateBot(p,dt)}catch(e){}p.throttle=0;p.steer=0;const h=p.hp.hull/p.v.hp.hull;if(S.h0===undefined)S.h0=h;if(p.engineFire)p.extinguish();if(h<S.h0-0.04){S.h0=h;p.fireSmoke()}if(p.damaged&&p.damaged()&&!(p.repairT>0))p.startRepair()}

// ---------- the aircraft, for the few seconds you see it from outside ----------
let PM=null;function planeMesh(){if(PM){return PM}const b=new A.GB(),K=0x1b1c1c,G=0x3d4a30,N=0x6a5a3e,F=0x2e3828,H=Math.PI/2;
 b.cyl(2.15,19,20,G,0,0,1.5,H,0,0);b.cyl(2.12,18.8,20,K,0,-0.12,1.5,H,0,0);b.cyl(2.15,3.4,20,G,0,-0.18,12.7,H,0,0,1.35);b.cyl(1.35,1.3,16,K,0,-0.35,15,H,0,0,0.55);b.cyl(0.9,10.5,16,G,0,0.95,-13.1,H+0.1,0,0,2.1);b.box(2.6,0.7,1.5,0x18262c,0,1.35,12.3,0.5,0,0);
 b.box(3.2,1.3,7,N,0,1.75,3.6);b.box(40.2,0.5,3.7,G,0,2.35,3.4);b.box(40.2,0.12,3.5,K,0,2.08,3.4);b.box(13,0.52,3.75,N,-9,2.36,3.4);b.box(8,0.53,3.76,F,12,2.36,3.4);
 for(const x of[-10.2,-5,5,10.2]){b.cyl(0.62,5,12,G,x,1.75,5.2,H,0,0);b.cyl(0.62,0.7,12,K,x,1.75,8,H,0,0,0.15);b.box(0.8,0.7,2.4,K,x,1.2,4.2)}
 for(const x of[-15.6,15.6])b.cyl(0.7,8,12,F,x,1.2,3.4,H,0,0,0.4);b.box(16,0.35,2.9,G,0,2.3,-16.6);b.box(0.45,8,4.2,G,0,5.6,-15.6,-0.32,0,0);b.box(0.46,3.4,3.2,N,0,4.4,-15.2,-0.32,0,0);
 for(const x of[-2.2,2.2])b.box(1.1,1.7,8.4,K,x,-1.35,0.4);
 // the left side, front to back: twin 20 mm, the sensor turret, the Bofors, the howitzer
 for(const z of[3.7,2.6])b.cyl(0.14,1.9,10,0x0c0c0c,2.7,-0.2,z,0,0,-H-0.25);b.box(0.3,1.1,2.3,0x0d0d0d,2.02,0.1,3.15);b.cyl(0.55,0.7,14,0x101416,2.25,-0.2,10.4,0,0,-H);b.box(0.3,1.3,1.8,0x0d0d0d,2.02,0.1,0.5);b.cyl(0.1,2.6,10,0x0c0c0c,3.2,-0.35,0.5,0,0,-H-0.22);b.box(0.3,1.6,2.2,0x0d0d0d,1.98,0.1,-2.2);b.cyl(0.17,2.5,12,0x0c0c0c,3,-0.3,-2.2,0,0,-H-0.22);b.cyl(0.24,0.5,12,0x0c0c0c,4.2,-0.57,-2.2,0,0,-H-0.22);
 const m=b.mesh();m.frustumCulled=false;const g=new T.CircleGeometry(2.05,20);g.rotateX(H);const pm=new T.MeshBasicMaterial({color:0x4a4a46,transparent:true,opacity:0.28,side:T.DoubleSide,depthWrite:false});m.userData.props=[];
 for(const x of[-10.2,-5,5,10.2]){const h=new T.Group(),p=new T.Mesh(g,pm);h.position.set(x,1.75,8.1);h.rotation.x=H;h.add(p);for(let i=0;i<4;i++){const bl=new T.Mesh(new T.BoxGeometry(0.22,0.04,2),new T.MeshBasicMaterial({color:0x1d1d1b}));bl.rotation.y=i*H;bl.position.set(Math.sin(i*H),0,Math.cos(i*H));p.add(bl)}m.add(h);m.userData.props.push(p)}
 return PM=m}

// ---------- pictures ----------
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
function gpu(){if(R)return;const h=T.HalfFloatType,o=d=>({type:h,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:d,stencilBuffer:false});
 R={s:SENS.map(s=>null),a:null,b:null,o,sc:new T.Scene(),cam:new T.OrthographicCamera(-1,1,1,-1,0,1),hot:new T.MeshBasicMaterial({color:0x620062,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})};
 // tube: what the camera tube or detector makes of the scene. Low light TV smears bright moving things and blooms, infrared is coarse
 R.m1=new T.ShaderMaterial({uniforms:{s:{value:null},p:{value:null},px:{value:new T.Vector2()},ir:{value:0},night:{value:0},lag:{value:0}},depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:`varying vec2 u;uniform sampler2D s,p;uniform vec2 px;uniform float ir,night,lag;
 float L(vec2 q){vec3 c=min(texture2D(s,q).rgb,vec3(3.));float g=dot(c,vec3(.32,.5,.18));if(ir>.5){float h=max(0.,min(c.r,c.b)-c.g);float f=smoothstep(.85,1.7,c.r);return mix(.38,.31,night)+(g-h*.4-.34)*mix(.34,.3,night)+h*.62+f*.55;}return g;}
 void main(){float c=L(u),b=0.;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 d=vec2(cos(a),sin(a))*px;b+=max(0.,L(u+d*2.5)-.72)+max(0.,L(u+d*6.)-.72)*.7+max(0.,L(u+d*13.)-.72)*.45;}
 if(ir<.5){float r=length((u-.5)*vec2(1.33,1.));c=pow(max(c,0.),.9)*1.25-.06;c*=mix(1.,.62+.75*exp(-r*r*7.),night);}
 c+=b*(ir>.5?.05:mix(.09,.2,night));float o=texture2D(p,u).r;gl_FragColor=vec4(vec3(max(c,o*lag)*(1.-lag*.25)+o*lag*.25),1.);}`});
 R.m2=new T.ShaderMaterial({uniforms:{s:{value:null},mode:{value:0},t:{value:0},snow:{value:0},night:{value:0},res:{value:new T.Vector2()},g:{value:0}},depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:`varying vec2 u;uniform sampler2D s;uniform float mode,t,snow,night,g;uniform vec2 res;
 float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float ln(float d,float w){return 1.-smoothstep(w*.5,w*.5+1.,abs(d));}
 void main(){vec2 q=u,c=(u-.5)*res;float k=mode>2.5?600.:mode>1.5?210.:480.;float row=floor(q.y*k);float tear=snow*(h(vec2(row*.13,floor(t*24.)))-.5);if(mode>.5)q.x+=tear*.09+(mode>2.5?0.:(h(vec2(row,floor(t*60.)))-.5)*(mode>1.5?.006:.0008));else q+=vec2(0.);
 vec3 o=texture2D(s,q).rgb;if(mode>2.5)o*=1.-clamp(snow,0.,1.)*.6;else if(mode<.5){float r=length((u-.5)*vec2(1.33,1.));o*=1.-smoothstep(.42,.78,r)*.75;float y=dot(o,vec3(.33,.5,.17));o=mix(vec3(y),o,.56)*vec3(.97,1.,.93);o*=mix(1.,.9,night);o=mix(o,o*vec3(.86,.95,1.1),night);}
 else{float v=o.r;float n=h(floor(u*vec2(k*1.333,k))+floor(t*30.)*7.31)-.5;v+=n*(mode>1.5?.17:mix(.05,.17,night));if(mode>1.5)v+=(h(vec2(row,3.))-.5)*.09+(h(vec2(row,floor(t*6.)))-.5)*.06+(u.x-.5)*.09;
  v*=.87+.13*cos(u.y*k*6.2832);v*=1.+.025*sin(u.y*9.-t*3.);v=mix(v,h(floor(u*vec2(320.,240.))+floor(t*30.)*3.7),clamp(snow*.75,0.,.92));float e=length((u-.5)*vec2(1.2,1.05));v*=1.-smoothstep(.5,.82,e)*.7;o=vec3(clamp(v,0.,1.))*(mode>1.5?vec3(1.,1.,.97):vec3(.95,1.,1.));}
 // sight: a lit ring and pipper in the window, crosshairs with a gap on the screens
 if(mode<-.5){gl_FragColor=vec4(o,1.);return;}float R0=res.y*.5,m=0.;vec2 a=abs(c);if(mode<.5){float d=length(c);m=max(ln(d-R0*.3,1.4),1.-smoothstep(1.5,2.6,d));for(int i=1;i<4;i++){float y=R0*.1*float(i);m=max(m,ln(c.y+y,1.2)*step(a.x,R0*.018*float(4-i)+2.));}
  m=max(m,ln(c.x,1.4)*step(R0*.3,a.y)*step(a.y,R0*.36));m=max(m,ln(c.y,1.4)*step(R0*.3,a.x)*step(a.x,R0*.36));o=mix(o,vec3(1.,.62,.22),m*.85);}
 else{m=max(ln(c.x,1.4)*step(R0*.07,a.y)*step(a.y,R0*.62),ln(c.y,1.4)*step(R0*.07,a.x)*step(a.x,R0*.86));for(int i=1;i<5;i++){float d=R0*.14*float(i);m=max(m,ln(a.x-d,1.2)*step(a.y,R0*.018));if(i<4)m=max(m,ln(a.y-d,1.2)*step(a.x,R0*.018));}
  o=mix(o,mode>2.5?vec3(.02,.05,.02):vec3(1.),m*.85);}
 o+=(mode>2.5?vec3(.3,.8,.35):mode>.5?vec3(.7):vec3(1.,.62,.28))*g*(.16+.7*smoothstep(.15,.75,length(u-vec2(.5))));gl_FragColor=vec4(o,1.);}`});
 R.q=new T.Mesh(new T.PlaneGeometry(2,2),R.m1);R.q.frustumCulled=false;R.sc.add(R.q)}
const rt=(k,w,h,d)=>{const x=R[k];if(x&&x.width===w&&x.height===h)return x;if(x)x.dispose();const q=R.o(d);if(A.ps&&A.ps.on)q.minFilter=q.magFilter=T.NearestFilter;return R[k]=new T.WebGLRenderTarget(w,h,q)};
// 0 by day, 1 at night: how little light the map itself has
function nightK(){if(A.night&&A.night())return 1;let h=0;A.scene.traverse(o=>{if(o.isHemisphereLight||o.isDirectionalLight){const c=o.color;h+=o.intensity*(c.r*0.33+c.g*0.5+c.b*0.17)*(o.isHemisphereLight?1:0.8)}});return 1-clamp((h-0.28)/0.4,0,1)}
const _m=new T.Matrix4(),_q=new T.Quaternion(),_s=new T.Vector3(),_c=new T.Color(),_p=new T.Vector3(),_e=new T.Euler();
function dots(ir,pxH){const D=S.dots,cam=S.cam,mpp=d=>2*d*Math.tan(cam.fov*Math.PI/360)/pxH;let n=0;const put=(p,w,h,l,yaw,r,g,b)=>{if(n>=640)return;_e.set(0,yaw,0);_m.compose(p,_q.setFromEuler(_e),_s.set(w,h,l));D.setMatrixAt(n,_m);D.setColorAt(n++,_c.setRGB(r,g,b))};
 const base=mpp(S.pos.distanceTo(S.eye));S.mpp=base;const far=field()*1.3,hot=(p,w,h,l,yaw,k)=>put(p,w,h,l,yaw,k,0,k);
 for(const r of S.rounds){const u=clamp(r.t/r.T,0,1),f=u*(1.3-0.3*u);_p.lerpVectors(r.a,r.to,f);_p.y+=Math.sin(f*Math.PI)*(r.i===2?26:9);_p.addScaledVector(S.fwd,lag(r.t,u,LAGN));const d=Math.max(20,cam.position.distanceTo(_p)),z=mpp(d)*(r.i===2?4:r.i?3:2.1);if(ir)hot(_p,z,z,z,0,1.6);else put(_p,z,z,z,0,2.4,r.i===2?1.7:0.95,r.i===2?0.9:0.5)}
 for(const r of S.aa){const u=clamp(r.t/r.T,0,1);if(u<=0)continue;_p.copy(S.pos).addScaledVector(S.fwd,-SPD*(r.T-r.t)*0+30).add(r.off).sub(r.a).multiplyScalar(u).add(r.a);const z=mpp(Math.max(30,cam.position.distanceTo(_p)))*4.2;if(ir)hot(_p,z,z,z,0,1.6);else put(_p,z,z,z,0,0.7,2.6,0.8)}
 for(const f of S.fl){const k=f.t/f.m,z=f.s*(1.3-0.6*k);if(ir)hot(f.p,z,z*0.8,z,0,1.8*k);else put(f.p,z,z*0.8,z,0.6,3*k,2.6*k,1.9*k)}
 const bl=(S.t*1.4)%1;
 for(const t of A.tanks){if(!t.mesh)continue;const x=t.pos.x,z=t.pos.z;if(Math.hypot(x-S.eye.x,z-S.eye.z)>far)continue;const L=t.v.dim.L,W=t.v.dim.W||3;
  if(ir){const by=t.yaw;_p.set(x-Math.sin(by)*L*0.36,t.pos.y+t.v.dim.H+0.25,z-Math.cos(by)*L*0.36);hot(_p,W*0.6,0.3,L*0.2,by,t.alive?1.25:0.9)}
  if(t.alive&&t.team==='US'&&bl<0.22){_p.set(x,t.pos.y+t.v.dim.H+2.2,z);const k=base*3.4;if(ir)hot(_p,k,k,k,0,1.7);else put(_p,k,k,k,0,2,2,2)}}
 for(let i=0;i<A.inf.length;i++){const s=A.inf[i];if(!s.alive||s.ride||Math.hypot(s.x-S.eye.x,s.z-S.eye.z)>far)continue;_p.set(s.x,s.y+0.95,s.z);if(ir){const w=Math.max(0.6,base*1.5);hot(_p,w,Math.max(1.6,base*2.2),w,0,1.15)}
  if(s.team==='US'&&(S.t*1.4+i*0.37)%1<0.16){_p.y+=1.6;const k=base*1.9;if(ir)hot(_p,k,k,k,0,1.6);else put(_p,k,k,k,0,1.8,1.8,1.8)}}
 if(ir){for(const s of A.civ)if(s.alive&&Math.hypot(s.x-S.eye.x,s.z-S.eye.z)<far){const w=Math.max(0.6,base*1.5);_p.set(s.x,s.y+0.9,s.z);hot(_p,w,Math.max(1.5,base*2.2),w,0,1.1)}
  for(const s of sites)if(Math.hypot(s.x-S.eye.x,s.z-S.eye.z)<far){_p.set(s.x,s.y+1.7,s.z);hot(_p,1,0.8,1.6,s.m?s.m.rotation.y:0,s.hp>0?1.1:0.8)}}
 D.count=n;D.instanceMatrix.needsUpdate=true;if(D.instanceColor)D.instanceColor.needsUpdate=true}
const HIDE=o=>o.name==='ambience'||o.isPoints||o.isLineSegments||(o.isSprite&&o.material.blending!==T.AdditiveBlending);
function draw(dt){const r=hk.renderer(),sc=A.scene,ext=S.intro>0,sen=ext?0:S.sen,mode=SENS[sen].m,ir=mode===2,star=mode===3,W=r.domElement.width,H=r.domElement.height,V=layout(W,H,ext);
 const def=SENS[sen],hq=A.sel&&A.sel.q,ps=A.ps&&A.ps.on?A.ps.m.lines:1e9,k=Math.min(sen===0&&hq==='low'?0.66:1,ext?1:ps/def.rt[1]),rw=ext?Math.round(Math.min(W,1600,ps*W/H)):Math.round(def.rt[0]*k),rh=ext?Math.round(rw*H/W):Math.round(def.rt[1]*k),tgt=rt('s'+(ext?3:sen),rw,rh,true),cam=S.cam,night=S.night;
 if(ext){const u=1-S.intro/3.2,l=_p.set(S.fwd.z,0,-S.fwd.x);cam.position.copy(S.pos).addScaledVector(l,44-u*10).addScaledVector(S.fwd,30-u*34);cam.position.y+=-3+u*9;cam.near=1;cam.far=9000;cam.fov=46;cam.aspect=W/H;cam.lookAt(S.pos.x,S.pos.y+1,S.pos.z)}
 else{cam.near=S.sen?600:400;cam.far=7500;cam.aspect=4/3;cam.position.copy(S.pos);const sh=S.shake||0,b=S.bk||0,e=S.eye;cam.fov=2*Math.atan(field()*0.375/S.pos.distanceTo(e))*180/Math.PI;const m=field();
  _p.set(e.x+Math.sin(S.t*31)*sh*m*0.02+b*m*0.5*(S.bs||1)+(S.kick||0)*rnd(-1,1)*m*0.006+Math.sin(S.t*2.1)*m*0.0015,e.y+(S.kick||0)*rnd(-1,1)*m*0.006+(S.thump||0)**2*Math.sin(S.t*38)*m*0.018,e.z+Math.cos(S.t*27)*sh*m*0.02+b*m*0.35+Math.cos(S.t*1.7)*m*0.0015);cam.lookAt(_p)}
 cam.updateProjectionMatrix();cam.updateMatrixWorld();S.plane.visible=ext;S.dots.visible=!ext;if(!ext)dots(ir,rh);if(A.cullVeg)A.cullVeg(cam,5000);
 // what this camera must not see, and its own light and haze; all put back afterwards
 const hid=[];for(const o of sc.children){if(o===S.root||!o.visible)continue;if(HIDE(o)||(ir&&o.isInstancedMesh&&o.material.transparent&&o.material.blending===T.NormalBlending)){o.visible=false;hid.push(o)}}
 for(const t of A.tanks)if(t.marker&&t.marker.visible){t.marker.visible=false;hid.push(t.marker)}
 const f=sc.fog,fo=f?[f.near,f.far]:null;if(f){f.near=sen?6000:2300;f.far=sen?16000:7800}const keep=S.lights.map(l=>[l,l.intensity,l.color.getHex(),l.groundColor?l.groundColor.getHex():0]);
 if(star){for(const l of S.lights)if(l.isHemisphereLight)l.intensity+=0.2}else if(sen)for(const l of S.lights){if(l.isHemisphereLight){l.intensity=ir?0.85:0.62+0.25*(1-night);l.color.setHex(0xffffff);l.groundColor.setHex(0x777777)}else if(l.isDirectionalLight){l.intensity=ir?0:0.75;l.color.setHex(0xffffff)}else if(ir)l.intensity=0}
 const fc=S.far&&S.far.material.color,f0=fc&&fc.getHex();if(fc)fc.multiplyScalar(1.28); // the ground past the map edge, seen from the air, matches the map's own
 r.setRenderTarget(tgt);r.autoClear=true;if(star){const n=A.nv,k=n.kind;n.kind='star';n.t=Math.max(n.t,S.fresh?0.5:0);n.render(r,sc,cam,{w:rw,h:rh,dt,sight:true,rad:0.57,dark:night>0.5});n.kind=k}else r.render(sc,cam);if(fc)fc.setHex(f0);
 if(ir){S.sync-=dt;if(S.sync<=0){S.sync=0.6;for(const o of S.sync2||[])o.layers.disable(6);S.sync2=[];for(const t of A.tanks)if(t.mesh)t.mesh.traverse(o=>{if(o.isMesh&&o!==t.marker){o.layers.enable(6);S.sync2.push(o)}})}
  const bg=sc.background;sc.background=null;sc.overrideMaterial=R.hot;r.autoClear=false;cam.layers.set(6);r.render(sc,cam);cam.layers.set(0);sc.overrideMaterial=null;sc.background=bg;r.autoClear=true}
 for(const o of hid)o.visible=true;if(f){f.near=fo[0];f.far=fo[1]}for(const [l,i,c,g] of keep){l.intensity=i;l.color.setHex(c);if(l.groundColor)l.groundColor.setHex(g)}
 let src=tgt.texture;if(star)S.fresh=false;else if(sen){const a=rt('a',rw,rh,false),b=rt('b',rw,rh,false),u=R.m1.uniforms;u.s.value=tgt.texture;u.p.value=b.texture;u.px.value.set(1/rw,1/rh);u.ir.value=ir?1:0;u.night.value=night;u.lag.value=S.fresh?0:Math.pow(ir?0.0005:night>0.5?0.02:0.002,Math.max(dt,0.001)/0.12);S.fresh=false;R.q.material=R.m1;r.setRenderTarget(a);r.render(R.sc,R.cam);src=a.texture;R.a=b;R.b=a}
 r.setRenderTarget(null);r.setClearColor(0x000000,1);r.setViewport(0,0,W,H);r.setScissorTest(false);r.clear();const u=R.m2.uniforms;u.s.value=src;u.mode.value=ext?-1:mode;u.t.value=S.t%100;u.snow.value=ext?0:clamp(S.snow,0,1.2);u.g.value=ext?0:S.flash||0;u.night.value=night;u.res.value.set(V.w,ext?1e6:V.h);R.q.material=R.m2;
 r.setViewport(V.x,V.y,V.w,V.h);r.autoClear=false;r.render(R.sc,R.cam);r.autoClear=true;r.setViewport(0,0,W,H)}
// 4:3 picture in the middle, console either side; r is where it sits in CSS pixels
function layout(W,H,full){const iw=innerWidth,ih=innerHeight,side=Math.max(132,Math.min(230,iw*0.17));let h=ih,w=h*4/3;if(w>iw-side*2){w=iw-side*2;h=w*0.75}S.view={w,h,x:(iw-w)/2,y:(ih-h)/2};
 if(full)return {x:0,y:0,w:W,h:H};const kx=W/iw,ky=H/ih;return {x:Math.round(S.view.x*kx),y:Math.round(S.view.y*ky),w:Math.round(w*kx),h:Math.round(h*ky)}}

// ---------- console ----------
let el=null;const CSS=`#ac{position:fixed;inset:0;z-index:8;font:600 13px/1.2 'Archivo Narrow',sans-serif;color:#d9d6c6;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none}#ac.hide{display:none}body.ac130 #hudwrap{display:none}body.ac130 canvas#hud,body.ac130 .co-wrap{display:none!important}body.ac130 canvas#gl{filter:none!important;image-rendering:auto}
#ac .pn{position:absolute;top:0;bottom:0;background:#23271f;display:flex;flex-direction:column;gap:7px;padding:10px 9px;box-sizing:border-box;pointer-events:auto;overflow:hidden}#ac .l{left:0;border-right:2px solid #0b0c09}#ac .r{right:0;border-left:2px solid #0b0c09}
#ac h4{margin:0;font:700 12px/1.1 'Archivo Narrow';color:#a9a892;text-transform:uppercase;letter-spacing:.04em}
#ac button{font:700 15px/1.05 'Archivo Narrow';text-align:left;color:#d9d6c6;background:#15180f;border:1px solid #3d4335;border-radius:3px;padding:6px 8px;min-height:38px;cursor:pointer;display:grid;grid-template-columns:1fr auto;gap:1px 6px;align-items:center}
#ac button small{font:500 11px/1.1 'Archivo Narrow';color:#96957f;grid-column:1}#ac button em{font:400 21px/1 VT323,monospace;color:#ffb648;grid-row:1/3;grid-column:2}#ac button kbd{font:400 16px/1 VT323,monospace;color:#a9a892;grid-column:2}
#ac button.on{border-color:#ffb648;background:#33290f;color:#ffe2ae}#ac button.no em{color:#e2553d}
#ac .cnt{font:400 34px/0.9 VT323,monospace;color:#ffb648;background:#0c0d09;border:1px solid #3d4335;border-radius:3px;padding:5px 8px 3px}#ac .lamp{font:700 15px/1.15 'Archivo Narrow';text-align:center;padding:7px 4px;border-radius:3px;background:#2c1712;color:#71473d;border:1px solid #47231b}#ac .lamp.on{background:#d8301c;color:#fff}
#ac .af{display:flex;gap:4px}#ac .af i{flex:1;height:9px;background:#6f9a4a}#ac .af i.x{background:#5a1d13}#ac .nav{font:400 17px/1.05 VT323,monospace;color:#c9c7b0}#ac .sp{flex:1}
#ac .cap{position:absolute;bottom:2.5%;left:50%;transform:translateX(-50%);max-width:46vw;text-align:center;font:600 17px/1.25 'Archivo Narrow';color:#fff;background:rgba(0,0,0,.72);padding:4px 10px;border-radius:3px}#ac .cap b{color:#ffb648;font-weight:700;margin-right:7px}#ac .cap:empty{display:none}
#ac .big{position:absolute;top:7%;left:50%;transform:translateX(-50%);white-space:nowrap;font:700 22px/1.1 'Archivo Narrow';background:#d8301c;color:#fff;padding:6px 14px;border-radius:3px}#ac .big:empty{display:none}#ac .big.q{background:rgba(0,0,0,.72)}
#ac .f{display:none!important}body.touch #ac .f{display:grid!important;min-height:64px;font-size:20px;text-align:center;background:#5a1d13;border-color:#b2452f}body.touch #ac kbd{display:none}#ac.in .pn{display:none}#acBtn{right:16px;top:44%;width:74px;height:74px;font-size:14px}#acBtn.hide{display:none}
@media (max-height:480px){#ac .pn{gap:4px;padding:5px 6px}#ac button{min-height:32px;padding:3px 6px;font-size:13px}#ac button small,#ac h4,#ac .nav{display:none}#ac .cnt{font-size:24px;padding:3px 6px 1px}#ac .lamp{font-size:13px;padding:4px 2px}body.touch #ac .f{min-height:48px}}`;
const kl=a=>A.keyLabel?A.keyLabel(a):'';
function ui(){if(!el){const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);el=document.createElement('div');el.id='ac';document.body.appendChild(el);
  const dn=e=>{const b=e.target.closest('button');if(!b||!S)return;e.preventDefault();e.stopPropagation();const c=b.dataset.c;b.classList.add('dn');if(c==='fire')S.k.fire=true;else doCmd(c)};
  el.addEventListener('pointerdown',dn);const up=()=>{if(S)S.k.fire=S.k.mf||false};addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')up()});addEventListener('pointercancel',up);
  // touch: drag anywhere on the picture to move the sight
  let id=null,x=0,y=0;const tz=document;tz.addEventListener('touchstart',e=>{if(!S)return;if(e.target.closest&&e.target.closest('#ac button,#settings'))return;const t=e.changedTouches[0];if(S.intro>0)S.intro=0.01;if(id===null){id=t.identifier;x=t.clientX;y=t.clientY}e.stopPropagation();e.preventDefault()},{capture:true,passive:false});
  tz.addEventListener('touchmove',e=>{if(!S)return;for(const t of e.changedTouches)if(t.identifier===id){moveAim((t.clientX-x)*1.2,(t.clientY-y)*1.2);x=t.clientX;y=t.clientY;e.stopPropagation();e.preventDefault()}},{capture:true,passive:false});
  const te=e=>{for(const t of e.changedTouches)if(t.identifier===id)id=null};tz.addEventListener('touchend',te,true);tz.addEventListener('touchcancel',te,true)}
 const b=(c,n,s,k,em)=>`<button data-c="${c}" id="ac_${c}"><span>${n}</span>${em?`<em></em>`:`<kbd>${k||''}</kbd>`}${s?`<small>${s}</small>`:''}</button>`,num=a=>kl(a)?kl(a)+' · ':'';
 el.innerHTML=`<div class="pn l"><h4>Time on station</h4><div class="cnt" id="ac_t"></div><div class="lamp" id="ac_aa">AAA</div>${b('brk','BREAK','Dodge the guns',kl('left')+' / '+kl('right'))}<h4>Airframe</h4><div class="af"><i></i><i></i><i></i></div><h4>Sight on</h4><div class="nav" id="ac_nav"></div><div class="sp"></div>${b('next','NEXT CONTACT','',kl(ACT.next))}${b('leave','LEAVE','Back to your tank',kl(ACT.leave))}</div>
 <div class="pn r"><h4>Guns</h4>${GUNS.map((g,i)=>b('g'+i,g.n,num(ACT['g'+i])+g.s,'',1)).join('')}<h4>Sensor${kl(ACT.view)?' · '+kl(ACT.view):''}</h4>${SENS.map((s,i)=>b('s'+i,s.n,s.s)).join('')}${b('field','WIDE VIEW','',kl(ACT.field))}<div class="sp"></div><button class="f" data-c="fire">FIRE</button></div><div class="big" id="ac_big"></div><div class="cap" id="ac_cap"></div>`;
 el.classList.remove('hide');hudT=0;last={}}
function doCmd(c){if(!S)return;if(c[0]==='g'&&c.length===2)setGun(+c[1]);else if(c[0]==='s'&&c.length===2)setSen(+c[1]);else if(c==='brk')breakOff();else if(c==='next')next();else if(c==='view')setSen((S.sen+1)%SENS.length);else if(c==='field'){S.fld^=1;S.fresh=true;SFX.ui(0)}else if(c==='leave'){if(S.end<=0){S.end=S.intro>0?0.05:0.9;if(S.intro<=0)SFX.ui(1)}}}
let hudT=0,last={};const put=(id,v,h)=>{if(last[id]===v)return;last[id]=v;const e=$(id);if(e)if(h)e.innerHTML=v;else e.textContent=v};
function nav(){let b=null,d=1e9,i=0;A.M.points.forEach((p,j)=>{const k=Math.hypot(p.x-S.aim.x,p.z-S.aim.z);if(k<d){d=k;b=p;i=j}});const me=Math.hypot(S.p.pos.x-S.aim.x,S.p.pos.z-S.aim.z);return (d<45?'ON '+'ABC'[i]:Math.round(d/10)*10+' m from '+'ABC'[i])+(S.p.alive?'<br>'+Math.round(me/10)*10+' m from your tank':'<br>Your tank is lost')}
function hud(dt){hudT-=dt;if(hudT>0)return;hudT=0.1;el.classList.toggle('in',S.intro>0);const s=Math.max(0,Math.ceil(S.left));put('ac_t',(s/60|0)+':'+String(s%60).padStart(2,'0'));const aa=!!S.vol||S.brk>0;$('ac_aa').classList.toggle('on',!!S.vol&&(S.t*5|0)%2===0);
 const sd=(innerWidth-S.view.w)/2+'px';if(last.sd!==sd){last.sd=sd;for(const p of el.querySelectorAll('.pn'))p.style.width=sd}
 GUNS.forEach((g,i)=>{const e=$('ac_g'+i);if(!e)return;e.classList.toggle('on',S.gun===i);const j=S.jam>0&&S.jg===i,no=S.ammo[i]<=0||j;e.classList.toggle('no',no);const t=j?'JAM':S.ammo[i]<=0?'DRY':i===2&&S.cd[2]>0?'LOAD':String(S.ammo[i]);if(last['g'+i]!==t){last['g'+i]=t;e.querySelector('em').textContent=t}});
 SENS.forEach((x,i)=>$('ac_s'+i).classList.toggle('on',S.sen===i));if(last.fd!==S.fld){last.fd=S.fld;$('ac_field').firstElementChild.textContent=S.fld?'NARROW VIEW':'WIDE VIEW'}if(last.h!==S.hits){last.h=S.hits;[...el.querySelectorAll('.af i')].forEach((e,i)=>e.classList.toggle('x',i>=3-S.hits))}
 put('ac_nav',nav(),1);const kb=kl('left')?`press ${kl('left')} or ${kl('right')}`:'tap BREAK';const big=S.intro>0?'AC-130E SPECTRE · ON STATION':S.end>0?(S.hits>=3?'GOING DOWN':'LEAVING STATION'):S.vol&&!S.vol.dodged&&S.brk<=0?(S.brkCd>0?'INCOMING FIRE':'INCOMING FIRE: '+kb):S.brk>0?'BREAKING · GUNS OFF':S.jam>0?'GUN JAMMED: use another':'';put('ac_big',big);$('ac_big').classList.toggle('q',!S.vol);
 put('ac_cap',S.capT>0&&S.cap?`<b>${S.cap[0]}</b>${S.cap[1]}`:'',1)}

// ---------- every frame while aboard (ui.js hands its loop over) ----------
function frame(dt){if(!S)return;if(pack&&!pack.ctx)decode();S.t+=dt;tank(dt);const listen=S.near;listen.position.set(S.eye.x,S.eye.y+90,S.eye.z);A.camPos=listen.position;SFX.setListener(listen.position);A.step(dt);hk.tick(dt);if(!S)return;if(A.ended||!A.scene){stop(true);return}A.shake=0;
 if(S.intro>0){S.intro-=dt;if(S.intro<=0){S.snow=0.8;S.fresh=true}if(!S.hi&&S.intro<2.4){S.hi=1;say(['on1','on2'],2)}}else if(S.end<=0){S.left-=dt;if(S.left<=0){S.end=3.4;S.k.fire=false;say('off',3)}}
 if(S.end>0){S.end-=dt;if(S.end<=0){stop();return}}
 // the sensor operator slews to a contact and keeps the sight on it until you take over with the mouse or it dies
 if(S.trk){const q=S.trk,k=1-Math.exp(-dt/0.28);if(q.o&&!q.o.alive)S.trk=null;else{S.aim.x=clamp(S.aim.x+(q.p.x+q.ox-S.aim.x)*k,-592,592);S.aim.z=clamp(S.aim.z+(q.p.z+q.oz-S.aim.z)*k,-592,592)}}
 S.aim.y=A.H(S.aim.x,S.aim.z);{const k=1-Math.exp(-dt/0.07);S.eye.x+=(S.aim.x-S.eye.x)*k;S.eye.z+=(S.aim.z-S.eye.z)*k;S.eye.y+=(S.aim.y-S.eye.y)*(1-Math.exp(-dt/0.25))}
 fly(dt);guns(dt);rounds(dt);booms(dt);results(dt);flak(dt);talk(dt);S.capT-=dt;S.snow=Math.max(0,S.snow-dt*(S.snow>1.2?1:1.1));S.shake=Math.max(0,(S.shake||0)-dt*1.4);S.kick=Math.max(0,(S.kick||0)-dt*5);S.thump=Math.max(0,(S.thump||0)-dt*1.5);S.flash=Math.max(0,(S.flash||0)-dt*6);for(let i=S.fl.length-1;i>=0;i--)if((S.fl[i].t-=dt)<=0)S.fl.splice(i,1);
 S.mixT-=dt;if(S.mixT<=0){S.mixT=0.7;S.night=nightK();const v=A.sel&&A.sel.vol||{};SFX.setMix({engine:0,amb:(v.amb===undefined?0.8:v.amb)*0.2});if(!S.hum)S.hum=play('hum',0.36,{loop:true,rate:1});else if(S.hum)S.hum.g.gain.value=0.36*mixOf('engine')}
 if(A.weather)try{A.weather.update(dt,listen)}catch(e){}
 if(A.nv)A.nv.on=S.intro<=0&&SENS[S.sen].m===3;if(A.nightTick)try{listen.updateMatrixWorld();A.nightTick(dt,listen);if(S.night>0.5)for(const o of A.scene.children)if(o.isSprite&&o.visible&&o.material.blending===T.AdditiveBlending)o.scale.multiplyScalar(0.3);if(A.lampTick)A.lampTick(dt,listen,null)}catch(e){}if(!S)return;draw(dt);hud(dt)}

// ---------- keys and mouse, ahead of the tank's own ----------
const codeOf=e=>e.code==='ShiftRight'?'ShiftLeft':e.code,busy=()=>!S||document.body.classList.contains('cfg');
function press(c,rep){if(S.intro>0&&!rep&&hk.bound('fire',c)){S.intro=0.01;return true}if(hk.bound('fire',c)){S.k.fire=S.k.mf=true;return true}if(rep)return true;for(const k of['g0','g1','g2','view','field','next','leave'])if(hk.bound(ACT[k],c)){doCmd(k);return true}for(const k of['left','right','fwd','back'])if(hk.bound(k,c)){breakOff();return true}return true}
addEventListener('keydown',e=>{if(busy())return;const c=codeOf(e);if(hk.bound('cfg',c)||c==='Escape'||/^F\d+$/.test(c)||e.metaKey||e.ctrlKey&&c!=='ControlLeft'){S.k.fire=S.k.mf=false;return}e.preventDefault();e.stopImmediatePropagation();SFX.resume();press(c,e.repeat)},true);
addEventListener('keyup',e=>{if(!S)return;if(hk.bound('fire',codeOf(e)))S.k.fire=S.k.mf=false},true);
addEventListener('mousedown',e=>{if(busy()||e.target.closest&&e.target.closest('#ac button,#settings'))return;if(document.body.classList.contains('touch'))return;e.preventDefault();e.stopImmediatePropagation();SFX.resume();if(!document.pointerLockElement){hk.grab();if(!S.free){S.free=1;return}}press('Mouse'+e.button,false)},true);
addEventListener('mouseup',e=>{if(S&&hk.bound('fire','Mouse'+e.button))S.k.fire=S.k.mf=false},true);
addEventListener('mousemove',e=>{if(busy()||document.body.classList.contains('touch'))return;e.stopImmediatePropagation();moveAim(e.movementX,e.movementY)},true);
addEventListener('wheel',e=>{if(busy())return;e.stopImmediatePropagation();const f=e.deltaY<0?1:0;if(f!==S.fld)doCmd('field')},{capture:true,passive:true});
addEventListener('blur',()=>{if(S)S.k.fire=S.k.mf=false});

// a touch button beside the tank's own, shown while the gunship can be called
let btn=null,shown=null;function button(on){if(!btn){const w=$('tbtn');if(!w)return;btn=document.createElement('button');btn.className='tb hide';btn.id='acBtn';btn.textContent='AC-130';w.appendChild(btn);const st=document.createElement('style');st.textContent='#acBtn{right:16px;top:44%;width:74px;height:74px;font-size:14px}#acBtn.hide{display:none}';document.head.appendChild(st);btn.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();call()},{passive:false});btn.addEventListener('mousedown',e=>{e.stopPropagation();call()})}
 if(shown!==on){shown=on;btn.classList.toggle('hide',!on);if(on)loadPack()}}
// for resume.js: the flight in progress and the wait for the next one, kept across a page reload
const save=()=>callMatch!==A.M?null:{cool:Math.max(0,coolAt-now()),lost:lost===A.M,fly:S&&S.end<=0?{left:S.left,ammo:S.ammo.slice(),gun:S.gun,sen:S.sen,fld:S.fld,hits:S.hits,kills:S.kills,men:S.men,x:S.aim.x,z:S.aim.z}:null};
function load(d){if(!d||S||!hk||A.range)return;callMatch=A.M;coolAt=now()+(d.cool||0);if(d.lost)lost=A.M;const f=d.fly;if(!f||!(f.left>3)||!A.player)return;start();S.intro=1.5;
 for(const k of['left','gun','sen','fld','hits','kills','men'])if(Number.isFinite(f[k]))S[k]=f[k];S.ammo=f.ammo.slice();S.aim.x=S.eye.x=f.x;S.aim.z=S.eye.z=f.z;S.fresh=true}
// ---------- in the distance ----------
// Between calls the gunship comes and goes beyond the edge of the map: it circles, fires its 20 mm, 40 mm and 105 mm at the hills, dodges flak and
// throws flares, white hot, at heat seeking SA-7 missiles (or to be safe). None of it hurts anybody. It can be brought down, by a missile now and then
// or by a tank's gun, and then no gunship can be called for DOWN seconds. Sound arrives late, at 340 m/s. Cost: two draw calls while it is there.
// real: SUU-42 flare pods under the wing, and the SA-7 that brought down an AC-130A on 18 June 1972 (engine 3 hit, right wing gone)
const FR=330,FALT=270,FC=790,NP=1500,BIG=1.8;let L=null,lost=null;
const DEPTH=`float dd=gl_Position.w,ff=projectionMatrix[3][2]/(projectionMatrix[2][2]+1.),li=.9*ff;if(dd>li)gl_Position.z=dd-(li-(projectionMatrix[3][2]-projectionMatrix[2][2]*li));`; // past the far plane, still behind the hills
function farInit(){const M=A.M,hq=M.hq.GER,us=M.hq.US,g=new T.BufferGeometry(),at=(n,k)=>{const b=new T.BufferAttribute(new Float32Array(NP*k),k);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b};
 L={M,sc:A.scene,ph:'away',t:rnd(12,25),a:0,ax:Math.atan2(hq[1]-us[1],hq[0]-us[0]),side:Math.random()<0.5?-1:1,C:{x:0,z:0},gy:0,pos:new T.Vector3(0,-999,0),fwd:new T.Vector3(1,0,0),v:new T.Vector3(),roll:0,pit:0,hp:100,P:[],rd:[],fires:[],shots:[],job:null,jt:4,flT:rnd(20,35),sal:0,salT:0,aaT:rnd(8,16),sam:null,samT:0,brk:0,cl:0,g:new T.Group(),n:0};
 place();L.ap=at('position',3);L.ac=at('col',4);L.as=at('size',1);
 L.m=new T.ShaderMaterial({uniforms:{h:{value:700},dim:{value:1}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
  vertexShader:`attribute vec4 col;attribute float size;uniform float h;varying vec4 c;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);float p=size*projectionMatrix[1][1]*h*.5/max(gl_Position.w,1.);c=col*min(1.,p/2.4);gl_PointSize=clamp(p,2.4,420.);${DEPTH}}`,
  fragmentShader:`uniform float dim;varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float s=1.-r,g=c.a>0.?s*s*(3.-2.*s):s*s*s*.75+smoothstep(.72,.9,s)*.9;gl_FragColor=vec4(c.rgb*g*dim,c.a*g*dim);}`});
 L.pts=new T.Points(g,L.m);L.pts.frustumCulled=false;L.pts.renderOrder=4;L.g.add(L.pts);L.g.name='ac130far';L.g.visible=false;
 L.mat=new T.MeshBasicMaterial({vertexColors:true,fog:false});L.mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{'+DEPTH+'}')};L.sc.add(L.g)}
// beside the battle, so both sides see it at much the same distance; the other side next time
function place(){L.side*=-1;const a=L.ax+L.side*rnd(1.1,1.75);L.C.x=Math.cos(a)*FC;L.C.z=Math.sin(a)*FC;L.gy=A.H(clamp(L.C.x,-590,590),clamp(L.C.z,-590,590))}
function clearFar(){if(!L)return;const l=L;L=null;if(l.hum)l.hum.stop(0.2);dress(false,l);if(l.g.parent)l.g.parent.remove(l.g);l.pts.geometry.dispose();l.m.dispose();l.mat.dispose()}
// the one aircraft model, in its far or its near paint
function dress(on,l){const p=planeMesh();if(!p.userData.near)p.userData.near=p.material;p.material=on?l.mat:p.userData.near;p.castShadow=false;p.visible=true;for(const c of p.children)c.visible=!on;p.scale.setScalar(on?BIG:1);if(on){if(p.parent!==l.g)l.g.add(p)}else if(p.parent===l.g)l.g.remove(p)}
const aboard=()=>{if(!L)return;if(L.hum){L.hum.stop(0.2);L.hum=null}dress(false,L);L.g.visible=false};
function ashore(down,silent){if(silent||A.ended){return}if(!L||L.M!==A.M){clearFar();farInit()}arrive(true);if(down){L.a=rnd(0,6.28);circle(0);bring('FLAK')}}
function arrive(now){place();L.hp=100;L.P=[];L.rd=[];L.job=null;L.sam=null;L.brk=L.sal=0;L.jt=rnd(2,5);L.flT=rnd(14,28);L.aaT=rnd(8,16);L.samT=Math.random()<0.45?rnd(30,75):1e9;L.a=rnd(0,6.28);L.ph=now?'orbit':'in';L.t=now?rnd(80,130):26;dress(true,L);L.g.visible=true;boomGPU()}
function circle(dt){L.a+=SPD/FR*dt;L.pos.set(L.C.x+FR*Math.cos(L.a),L.gy+FALT,L.C.z-FR*Math.sin(L.a));L.fwd.set(-Math.sin(L.a),0,-Math.cos(L.a))}
const pt=(x,y,z,r,g,b,a,s)=>{const n=L.n;if(n>=NP||s<=0)return;L.ap.setXYZ(n,x,y,z);L.ac.setXYZW(n,r,g,b,a);L.as.setX(n,s);L.n++};
// k: 0 smoke, 1 flare, 2 fire, 3 flash
const _fr=new T.Euler(),_fm=new T.Vector3(),farRot=()=>_fr.set(L.pit,Math.atan2(L.fwd.x,L.fwd.z),-L.roll,'YXZ');
const puff=(p,k,m,s,v,o)=>{if(L.P.length<NP-260)L.P.push(Object.assign({k,x:p.x,y:p.y,z:p.z,vx:v?v.x:0,vy:v?v.y:0,vz:v?v.z:0,t:0,m,s},o))};
function far1(k,vol,p,o){const c=A.camPos;if(!c)return;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,p.y-c.y,dz),e=L.cam&&L.cam.matrixWorld.elements,pan=e?clamp((dx*e[0]+dz*e[2])/(d||1),-1,1)*0.7:0;return play(k,vol*clamp(700/(d+100),0.15,1.4),Object.assign({lp:clamp(2.6e6/(d+200),900,6000),pan,delay:d/340},o))}
// something brings it down: it burns, rolls over and goes in beyond the edge of the map
function bring(how,mine){if(!L||L.ph==='down')return;L.ph='down';L.t=0;L.job=null;L.sam=null;L.v.copy(L.fwd).multiplyScalar(SPD);L.spin=Math.random()<0.5?-1:1;callMatch=A.M;lost=A.M;coolAt=Math.max(now()+DOWN,callMatch===A.M?coolAt:0);far1('flak',1.6,L.pos);
 for(let i=0;i<14;i++)puff(L.pos,2,rnd(0.6,1.4),rnd(8,20),{x:rnd(-14,14),y:rnd(-8,14),z:rnd(-14,14)});puff(L.pos,3,0.35,120);
 const us=A.player&&A.player.team==='US';if(hk)hk.flash(mine?(us?'YOU SHOT DOWN YOUR OWN AC-130':'YOU SHOT DOWN THE AC-130'):how==='SA-7'?'AC-130 HIT BY A MISSILE. IT IS GOING DOWN':'AC-130 IS GOING DOWN',us?'bad':'good');if(A.feed)A.feed.push({t:A.time,team:us&&mine?'US':'GER',txt:'AC-130 shot down'})}
function crash(){const p={x:L.pos.x,y:L.gy+3,z:L.pos.z};L.ph='away';L.t=1e9;dress(false,L);if(L.hum){L.hum.stop(0.15);L.hum=null}puff(p,3,0.9,600);for(let i=0;i<40;i++)puff(p,2,rnd(1.6,4.4),rnd(28,70),{x:rnd(-26,26),y:rnd(6,44),z:rnd(-26,26)});for(let i=0;i<20;i++)puff(p,0,rnd(8,15),rnd(26,50),{x:rnd(-9,9),y:rnd(8,22),z:rnd(-9,9)});
 L.fires.push({x:p.x,y:p.y,z:p.z,t:80,s:44,n:0});far1('how',3,p,{rate:0.5});far1('flak',2.4,p,{rate:0.45});if(A.nightFlash)A.nightFlash(clamp(p.x,-600,600),p.y+40,clamp(p.z,-600,600),3.4,2)}
function hitTest(p){const dx=p.x-L.pos.x,dy=p.y-L.pos.y,dz=p.z-L.pos.z;if(dx*dx+dy*dy+dz*dz>520*BIG*BIG)return false;const f=(dx*L.fwd.x+dz*L.fwd.z)/BIG,s=(dx*L.fwd.z-dz*L.fwd.x)/BIG;return Math.abs(dy)<4*BIG&&(Math.abs(s)<3.4&&Math.abs(f)<16||Math.abs(s)<20&&f>0.5&&f<6)}
// tank shells reach it. The game drops shells 800 m out, so those going that way are carried on here
function shells(dt){const fly=L.ph!=='away'&&L.ph!=='down';if(!fly){L.shots.length=0;return}const hit=(cal,mine)=>{L.hp-=cal>=60?100:cal>=30?25:1.6;puff(L.pos,2,0.5,5);if(L.hp<=0)bring('GUN',mine)};const q=_p;
 const run=(p,v,h)=>{const n=Math.max(1,Math.ceil(v.length()*h/5));for(let i=0;i<=n;i++){q.copy(p).addScaledVector(v,-h*i/n);if(hitTest(q))return true}return false};
 for(const s of A.shells){if(!s.alive||s.p.y<L.gy+90||s.ac)continue;if(run(s.p,s.v,dt)){s.alive=false;hit(s.cal,s.owner&&s.owner.isPlayer);if(L.ph==='down')return}else if((Math.abs(s.p.x)>770||Math.abs(s.p.z)>770)&&!s.far&&L.shots.length<24){s.far=1;L.shots.push({p:s.p.clone(),v:s.v.clone(),t:0,cal:s.cal,m:s.owner&&s.owner.isPlayer})}}
 for(let i=L.shots.length-1;i>=0;i--){const s=L.shots[i];s.t+=dt;s.v.y-=9.81*dt;s.p.addScaledVector(s.v,dt);if(run(s.p,s.v,dt)){L.shots.splice(i,1);hit(s.cal,s.m);if(L.ph==='down')return}else if(s.t>4||s.p.y<L.gy)L.shots.splice(i,1)}}
function salvo(n){L.sal=Math.max(L.sal,n);L.salT=0}
// what it is doing over there
function work(dt){
 if((L.jt-=dt)<=0&&!L.job&&L.brk<=0){const a=rnd(0,6.28),r=rnd(0,130),k=Math.random();L.job={k:k<0.5?0:k<0.82?1:2,x:L.C.x+Math.cos(a)*r,z:L.C.z+Math.sin(a)*r,t:0,n:k<0.5?rnd(1.1,2.6):k<0.82?4+Math.random()*7|0:1+(Math.random()*2|0),w:0.3};if(L.job.k===0)far1('vulcan',1,L.pos,{dur:L.job.n,loop:true,rate:1})}
 const j=L.job;if(j){j.t+=dt;j.w-=dt;const gun=(s,sp,sd)=>{const n=s===0&&(L.tw=!L.tw)?3:s,a=barrel(n,L.pos,farRot(),BIG,new T.Vector3()),b={x:j.x+gauss()*sd,y:L.gy,z:j.z+gauss()*sd};L.rd.push({k:s,n,a,b,t:0,T:Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)/sp});L.mf={n,k:s,t:0,m:[0.07,0.12,0.26][s]};if(s)for(let q=0;q<(s===2?7:2);q++)puff(a,0,rnd(2.5,4.5),s===2?7:2.6,{x:L.fwd.x*SPD*rnd(0.4,0.75)+(b.x-a.x)*0.06*rnd(0.4,1.6),y:-rnd(2,s===2?16:7),z:L.fwd.z*SPD*rnd(0.4,0.75)+(b.z-a.z)*0.06*rnd(0.4,1.6)});if(s===2&&A.nightFlash&&A.night&&A.night())A.nightFlash(clamp(a.x,-600,600),a.y,clamp(a.z,-600,600),1.6,0.2)};
  if(j.k===0){let n=0;while(j.w<=0&&j.t<j.n+0.3&&n++<4){j.w+=0.03;gun(0,520,2.2)}if(j.t>=j.n+0.3)L.job=null}
  else if(j.w<=0){j.n--;j.w=j.k===1?0.55:6;gun(j.k,j.k===1?480:430,j.k===1?2.5:4);far1(j.k===1?'bof':'how',j.k===1?1.1:2.6,L.pos);if(j.k===2)far1('how',2,L.pos,{rate:0.55});if(j.n<=0)L.job=null}
  if(!L.job)L.jt=rnd(2.5,8)}
 // flares, every so often just to be safe
 if((L.flT-=dt)<=0){L.flT=rnd(32,55);salvo(13)}
 // flak: green tracers from the ground, dark bursts around it
 if((L.aaT-=dt)<=0){L.aaT=rnd(14,28);const a=rnd(0,6.28),r=rnd(150,420);L.gunS={x:L.C.x+Math.cos(a)*r,z:L.C.z+Math.sin(a)*r,n:10,w:0}}
 const u=L.gunS;if(u&&(u.w-=dt)<=0){u.w=0.17;const T1=1.5;L.rd.push({k:3,a:{x:u.x,y:L.gy+3,z:u.z},b:{x:L.pos.x+L.fwd.x*SPD*T1+rnd(-60,60),y:L.pos.y+rnd(-50,45),z:L.pos.z+L.fwd.z*SPD*T1+rnd(-60,60)},t:0,T:T1});if(--u.n<=0)L.gunS=null}
 // now and then a heat seeking missile. Most of them go for the flares
 if((L.samT-=dt)<=0){L.samT=1e9;const a=rnd(0,6.28);L.sam={p:new T.Vector3(L.C.x+Math.cos(a)*260,L.gy+2,L.C.z+Math.sin(a)*260),v:new T.Vector3(0,90,0),t:0,hit:Math.random()<0.24};puff(L.sam.p,3,0.3,40);L.brk=4}
 const m=L.sam;if(m){m.t+=dt;if(m.t>0.55&&!m.fl){m.fl=1;salvo(m.hit?6:14)}
  let tx=L.pos;if(!m.hit&&m.t>1.1){let b=null,bd=1e9;for(const f of L.P)if(f.k===1){const d=(f.x-m.p.x)**2+(f.y-m.p.y)**2+(f.z-m.p.z)**2;if(d<bd){bd=d;b=f}}if(b)m.g=b;if(m.g)tx=m.g}
  const w=_p.set(tx.x-m.p.x,tx.y-m.p.y,tx.z-m.p.z),d=w.length(),sp=Math.min(330,90+m.t*240);w.multiplyScalar(sp/(d||1));m.v.lerp(w,1-Math.exp(-dt*5));m.p.addScaledVector(m.v,dt);
  if((m.s=(m.s||0)-dt)<=0){m.s=0.035;puff(m.p,0,rnd(4,6),4,{x:rnd(-1,1),y:0,z:rnd(-1,1)})}
  if(d<14||m.t>6){puff(m.p,3,0.3,60);for(let i=0;i<5;i++)puff(m.p,2,rnd(0.3,0.7),rnd(4,8),{x:rnd(-12,12),y:rnd(-12,12),z:rnd(-12,12)});far1('flak',0.9,m.p);L.sam=null;if(m.hit&&d<14)bring('SA-7')}}}
function ambient(dt,cam){if(!S)booms(dt);if(A.era!=='vn'||A.range||!A.M||A.HEADLESS||!A.scene){if(L)clearFar();return}if(S)return;if(!L||L.M!==A.M||L.sc!==A.scene){clearFar();farInit()}L.cam=cam;
 if(pack&&!pack.ctx)decode();const w=L.ph;L.t-=w==='down'?0:dt;
 if(w==='away'){if(L.t>1e8){if(now()>=coolAt)L.t=rnd(5,20)}else if(L.t<8)loadPack();if(L.t<=0&&!A.ended&&(lost!==A.M||now()>=coolAt))arrive()}
 else if(w==='down'){L.t+=dt;const t=L.t,out=Math.atan2(L.pos.z,L.pos.x),k=clamp(t/5,0,1),sp=Math.hypot(L.pos.x,L.pos.z)<800?SPD+t*7:30;L.v.x+=(Math.cos(out)*sp-L.v.x)*dt*0.5;L.v.z+=(Math.sin(out)*sp-L.v.z)*dt*0.5;L.v.y=t<1.6?-3:Math.max(-95,L.v.y-13*dt);const near=Math.max(Math.abs(L.pos.x),Math.abs(L.pos.z))<680;if(near&&L.pos.y<L.gy+70)L.v.y=Math.max(L.v.y,-4);
  L.pos.addScaledVector(L.v,dt);L.fwd.set(L.v.x,0,L.v.z).normalize();L.roll+=L.spin*dt*(0.25+k*1.5);L.pit=clamp(-L.v.y/110,0,0.9);if((L.tr=(L.tr||0)-dt)<=0){L.tr=0.045;const e={x:L.pos.x+rnd(-4,4),y:L.pos.y+rnd(-2,2),z:L.pos.z+rnd(-4,4)};puff(e,2,rnd(0.7,1.5),rnd(9,17),{x:L.v.x*0.35,y:4,z:L.v.z*0.35});puff(e,0,rnd(7,11),13,{x:2,y:2,z:1});if(Math.random()<0.12)puff(e,1,rnd(1.5,3),3,{x:L.v.x*0.6+rnd(-12,12),y:rnd(-10,6),z:L.v.z*0.6+rnd(-12,12)})}
  if(L.pos.y<=L.gy+5)crash()}
 else{const v=SPD;if(w==='in'){L.pos.set(L.C.x+FR*Math.cos(L.a),L.gy+FALT,L.C.z-FR*Math.sin(L.a));L.fwd.set(-Math.sin(L.a),0,-Math.cos(L.a));L.pos.addScaledVector(L.fwd,-v*Math.max(0,L.t));if(L.t<=0){L.ph='orbit';L.t=rnd(110,170)}}
  else if(w==='orbit'){circle(dt);if(L.t<=0&&!L.sam&&!L.job){L.ph='out';L.t=26}}else{L.pos.addScaledVector(L.fwd,v*dt);if(L.t<=0){L.ph='away';L.t=rnd(45,90);dress(false,L);if(L.hum){L.hum.stop(1);L.hum=null}}}
  L.brk=Math.max(0,L.brk-dt);const r=w==='orbit'&&L.ph==='orbit'?(L.brk>0?0.95:0.38):0;L.roll+=(r-L.roll)*(1-Math.exp(-dt*1.6));L.pit*=1-Math.min(1,dt*2);if(L.ph==='orbit')work(dt);if(L.sc)shells(dt)}
 if(L.sal>0&&L.ph!=='away'&&(L.salT-=dt)<=0){L.salT=0.19;L.sal--;const f=L.fwd;for(const s of[-1,1]){const o=rnd(26,40)*s;puff({x:L.pos.x-f.x*6+f.z*s*4,y:L.pos.y-2,z:L.pos.z-f.z*6-f.x*s*4},1,rnd(4,5.4),5,{x:f.x*SPD*0.72+f.z*o,y:rnd(1,7),z:f.z*SPD*0.72-f.x*o})}}
 sound(dt);const busy=L.ph!=='away'||L.P.length||L.fires.length||L.rd.length;L.g.visible=!!busy;if(busy)paint(dt)}
function sound(dt){L.st=(L.st||0)-dt;if(L.st>0)return;L.st=0.2;const c=A.camPos;if(!c||L.ph==='away')return;const d=L.pos.distanceTo(c),v=0.5*clamp(420/d,0,1)**1.3*mixOf('engine'),e=L.cam.matrixWorld.elements;if(!L.hum)L.hum=play('hum',0.001,{loop:true,rate:0.97,lp:1200});const h=L.hum;if(h){const n=SFX.ctx.currentTime;h.g.gain.setTargetAtTime(v,n,0.25);if(h.lp)h.lp.frequency.setTargetAtTime(clamp(9e5/d,500,3500),n,0.25);if(h.pn)h.pn.pan.setTargetAtTime(clamp(((L.pos.x-c.x)*e[0]+(L.pos.z-c.z)*e[2])/(d||1),-1,1)*0.6,n,0.2)}}
function paint(dt){L.n=0;if((L.nk=(L.nk||0)-dt)<=0){L.nk=1.5;L.night=A.nightMap&&A.night?nightK():nightK();const r=hk&&hk.renderer();if(r)L.m.uniforms.h.value=r.domElement.height;const vis=A.weather&&A.weather.visibility;L.dimT=vis&&Number.isFinite(vis)?clamp(vis/650,0.12,1):1}
 const N=L.night,fg=L.sc.fog&&L.sc.fog.color,day=1-N;L.m.uniforms.dim.value=L.dimT;let glow=0;
 for(let i=L.P.length-1;i>=0;i--){const p=L.P[i];p.t+=dt;const u=p.t/p.m;if(u>=1||p.y<L.gy){L.P.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
  if(p.k===0){const a=0.34*(1-u)*Math.min(1,p.t*6),b=0.75*day+0.17*N+0.5*Math.max(0,1-p.t*1.4)*N;p.vx*=1-dt*0.6;p.vz*=1-dt*0.6;p.vy*=1-dt*0.5;pt(p.x,p.y,p.z,b*a,b*a,b*a*0.97,a,p.s*(1+u*3))}
  else if(p.k===1){const d=Math.exp(-dt*0.75);p.vx*=d;p.vz*=d;p.vy=(p.vy-9.8*dt)*Math.exp(-dt*0.22);const f=Math.min(1,p.t*8)*Math.min(1,(1-u)*4)*rnd(0.82,1.05);glow+=f;pt(p.x,p.y,p.z,3.2*f,2.7*f,1.9*f,0,p.s*(N*2.1+3.4));if((p.w=(p.w||0)-dt)<=0){p.w=0.13;puff(p,0,rnd(3.5,5),2.4,{x:p.vx*0.12,y:0.5,z:p.vz*0.12})}}
  else if(p.k===2){const f=(1-u)*rnd(0.8,1.1);p.vy+=(3-p.vy)*dt*0.5;pt(p.x,p.y,p.z,2.6*f,1.05*f,0.28*f,0,p.s*(1+u))}
  else{const f=1-u;pt(p.x,p.y,p.z,3*f,2.3*f,1.4*f,0,p.s)}}
 for(let i=L.rd.length-1;i>=0;i--){const r=L.rd[i];r.t+=dt;if(r.n!==undefined&&L.ph==='orbit')barrel(r.n,L.pos,farRot(),BIG,r.a);const u=r.t/r.T;if(u>=1){L.rd.splice(i,1);if(r.k===3){if(Math.random()<0.5){const b=r.b;puff(b,3,0.1,12);puff(b,0,rnd(4,7),9)}}else{const b={x:r.b.x,y:L.gy+2,z:r.b.z};if(r.k===0){if(Math.random()<0.4)puff(b,3,0.09,rnd(9,16))}else if(r.k===1){puff(b,3,0.16,40);puff(b,0,rnd(4,7),9,{x:0,y:4,z:0});far1('bof',0.35,b,{rate:0.6})}
     else{puff(b,3,0.5,260);boom(b,2.1,true,r.b.x-r.a.x,r.b.z-r.a.z);far1('flak',2.6,b,{rate:0.42});far1('how',2.4,b,{rate:0.42});if(Math.random()<0.55)L.fires.push({x:b.x,y:b.y,z:b.z,t:rnd(18,34),s:15,n:0})}}continue}
  const tail=r.k===0?4:r.k===2?1:3,st=(r.k===0?4:r.k===3?9:5)/(r.T*500);for(let q=0;q<tail;q++){const w=u-q*st;if(w<0)break;const lg=r.k===3?0:lag(w*r.T,w,LAG),f=(1-q/tail)*(r.k===0?0.9:1.2),x=r.a.x+(r.b.x-r.a.x)*w+L.fwd.x*lg,y=r.a.y+(r.b.y-r.a.y)*w+(r.k===3?0:Math.sin(w*Math.PI)*(r.k===2?6:3)),z=r.a.z+(r.b.z-r.a.z)*w+L.fwd.z*lg;if(r.k===3)pt(x,y,z,0.5*f,2.2*f,0.7*f,0,9);else pt(x,y,z,3*f,(r.k===1?1.1:0.7)*f,0.3*f,0,(r.k===0?6:11)*(0.7+0.3*N))}}
 {const f=L.mf;if(f&&(f.t+=dt)<f.m&&L.ph==='orbit'){const q=barrel(f.n,L.pos,farRot(),BIG,_fm),k=(1-f.t/f.m)*rnd(0.8,1.1);pt(q.x,q.y,q.z,3*k,2.1*k,1.1*k,0,[13,22,95][f.k]);const o=_p.set(1,-0.25,0).applyEuler(farRot()).multiplyScalar([4,5,12][f.k]);pt(q.x+o.x,q.y+o.y,q.z+o.z,3*k,1.5*k,0.5*k,0,[9,15,40][f.k])}} // muzzle flash, on the barrel
 for(let i=L.fires.length-1;i>=0;i--){const f=L.fires[i];f.t-=dt;if(f.t<=0){L.fires.splice(i,1);continue}const k=Math.min(1,f.t/8)*rnd(0.75,1);pt(f.x,f.y+f.s*0.25,f.z,2*k,0.8*k,0.2*k,0,f.s*(1.6+N*1.8));if((f.n-=dt)<=0){f.n=0.45;puff({x:f.x+rnd(-4,4),y:f.y+4,z:f.z+rnd(-4,4)},0,rnd(9,14),f.s*0.7,{x:2.5,y:rnd(7,11),z:1.5});puff({x:f.x+rnd(-5,5),y:f.y+2,z:f.z+rnd(-5,5)},2,rnd(0.6,1.2),f.s*0.5,{x:0,y:9,z:0})}}
 if(glow>1&&N>0.3&&L.ph!=='away')pt(L.pos.x-L.fwd.x*60,L.pos.y-25,L.pos.z-L.fwd.z*60,0.02*Math.min(glow,12)*N,0.017*Math.min(glow,12)*N,0.012*Math.min(glow,12)*N,0,420); // the sky around a salvo lights up
 const m=L.sam;if(m)pt(m.p.x,m.p.y,m.p.z,3,2.4,1.5,0,20);
 if(L.ph!=='away'){const p=planeMesh();p.position.copy(L.pos);p.rotation.copy(farRot());const d=L.cam?L.pos.distanceTo(L.cam.position):900,hz=Math.max(clamp(d/2600,0,0.75),0.85*(1-L.dimT)),lit=Math.min(1.6,glow*0.12)*N;L.mat.color.setRGB(...['r','g','b'].map(c=>(0.5*day+0.12*N+lit)*(1-hz)));if(fg&&day>0.3)L.mat.color.lerp(fg,hz*0.5);
  if(N>0.4&&L.ph!=='down')for(const x of[-10.2,-5,5,10.2]){const f=L.fwd,c=Math.cos(L.roll);pt(L.pos.x+f.z*x*c*BIG+f.x*1.4,L.pos.y+1.2-Math.sin(L.roll)*x*BIG,L.pos.z-f.x*x*c*BIG+f.z*1.4,0.5,0.2,0.07,0,2.6)}}
 for(const a of[L.ap,L.ac,L.as]){a.updateRange.count=L.n*a.itemSize;a.needsUpdate=true}L.pts.geometry.setDrawRange(0,L.n)}
// ---------- the 105 mm shell ----------
// Built from what US Air Force range footage shows: one white flash, dust jumping in a wide fan where the splinters land, a pale wall of dust rolling
// out along the ground and a near black column climbing out of the middle. One draw call for all of it, on the map and in the distance.
// kinds: 0 smoke and dust, 1 fire, 2 flash, 3 shockwave on the ground, 4 clods of earth, 5 the glow that stays a moment and lights the smoke
const NB=700;let B=null;
function boomGPU(){if(B&&B.sc===A.scene)return;boomEnd();const g=new T.InstancedBufferGeometry(),at=(n,k)=>{const b=new T.InstancedBufferAttribute(new Float32Array(NB*k),k);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b};
 g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;B={sc:A.scene,P:[],g,ip:at('ip',4),ic:at('ic',4),ik:at('ik',3)};
 B.m=new T.ShaderMaterial({uniforms:{amb:{value:1},fc:{value:new T.Color()},fr:{value:new T.Vector2(1e5,2e5)}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
  vertexShader:`attribute vec4 ip,ic;attribute vec3 ik;uniform vec2 fr;varying vec4 c;varying vec3 k;varying vec2 q;varying float f;
  void main(){q=position.xy;c=ic;k=ik;vec4 v;if(ik.x>2.5&&ik.x<3.5)v=viewMatrix*vec4(ip.xyz+vec3(q.x,0.,-q.y)*ip.w,1.);else v=viewMatrix*vec4(ip.xyz,1.)+vec4(q*ip.w,0.,0.);
  gl_Position=projectionMatrix*v;f=ik.z>.5?0.:smoothstep(fr.x,fr.y,-v.z);vec4 n=projectionMatrix*(v+vec4(0.,0.,min(ip.w*.9,-v.z*.5),0.));gl_Position.z=n.z/n.w*gl_Position.w;${DEPTH}}`,
  fragmentShader:`uniform float amb;uniform vec3 fc;varying vec4 c;varying vec3 k;varying vec2 q;varying float f;
  float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
  void main(){float r=length(q);if(r>1.)discard;
   if(k.x<.5){vec2 p=q*2.1+k.y*37.;float w=n(p)*.6+n(p*2.3)*.4,a=c.a*(1.-smoothstep(.25,.95,r+(w-.5)*.75));if(a<.01)discard;float l=.8+.28*q.y+(w-.5)*.75;gl_FragColor=vec4(mix(c.rgb*l*amb,fc,f)*a,a);}
   else if(k.x<1.5||k.x>4.5){float w=n(q*2.+k.y*37.),s=max(0.,1.-r-(w-.5)*.8);gl_FragColor=vec4(c.rgb*s*s*c.a*(1.-f),0.);}
   else if(k.x<2.5){float s=1.-r;gl_FragColor=vec4(c.rgb*(s*s*.6+smoothstep(.55,.8,s)*1.6)*c.a*(1.-f*.6),0.);}
   else if(k.x<3.5){float s=smoothstep(.72,.93,r)*(1.-smoothstep(.93,1.,r));gl_FragColor=vec4(c.rgb*s*c.a*amb,s*c.a*.35);}
   else{if(max(abs(q.x),abs(q.y))>.62)discard;gl_FragColor=vec4(mix(c.rgb*amb,fc,f)*c.a,c.a);}}`});
 B.mesh=new T.Mesh(g,B.m);B.mesh.name='ac130boom';B.mesh.frustumCulled=false;B.mesh.renderOrder=3;B.mesh.onBeforeRender=()=>{const f=B&&B.sc.fog,u=B&&B.m.uniforms;if(!u)return;if(f){u.fc.value.copy(f.color);u.fr.value.set(f.near===undefined?1e5:f.near,f.far===undefined?2e5:f.far)}B.m.uniformsNeedUpdate=true};B.sc.add(B.mesh)}
function boomEnd(){if(!B)return;const b=B;B=null;if(b.mesh.parent)b.mesh.parent.remove(b.mesh);b.g.dispose();b.m.dispose()}
// p: where it lands, z: size (1 on the map), far: beyond the edge of the map; (dx,dz): the way the shell was going, the dust fans out to either side of it
function boom(p,z,far,dx,dz){z*=2;boomGPU();const ex=far?1:0,add=(k,x,y,zz,vx,vy,vz,m,s,s1,r,g,b,a,t,dr,gr)=>{if(B.P.length>=NB)B.P.shift();B.P.push({k,x:p.x+x*z,y:p.y+y*z,z:p.z+zz*z,vx:vx*z,vy:vy*z,vz:vz*z,m,s:s*z,s1:s1*z,r,g,b,a,t:-(t||0),dr:dr||0,gr:(gr||0)*z,q:Math.random(),ex,fy:p.y})},base=Math.atan2(dz,dx);
 add(3,0,0.8,0,0,0,0,0.3,6,58,1,0.97,0.9,0.34);
 for(let i=0;i<26;i++){const a=rnd(0,6.28),d=rnd(12,44);add(0,Math.cos(a)*d,0.5,Math.sin(a)*d,0,rnd(1.5,4),0,rnd(0.9,1.9),rnd(0.8,1.4),rnd(2.4,4),0.74,0.67,0.54,0.6,d/420,1.5)}
 for(let i=0;i<46;i++){const a=i/46*6.283+rnd(-0.08,0.08),sd=Math.abs(Math.sin(a-base)),v=rnd(48,66)*(0.55+0.55*sd);add(0,Math.cos(a)*3,1.6,Math.sin(a)*3,Math.cos(a)*v,rnd(1,3.4),Math.sin(a)*v,rnd(5.5,9),rnd(2,3),rnd(7,10.5),0.76,0.68,0.55,0.92,0,2.4)}
 for(let i=0;i<18;i++){const u=i/18;add(0,rnd(-2,2),1+u*5,rnd(-2,2),rnd(-5,5),(16+u*42)*rnd(0.85,1.1),rnd(-5,5),rnd(8,13),rnd(2.6,3.8),rnd(8,12)*(0.75+u*0.4),0.13+u*0.04,0.12+u*0.04,0.108+u*0.04,0.93,0,1.35)}
 for(let i=0;i<34;i++){const a=rnd(0,6.28),v=rnd(5,24);add(4,0,1,0,Math.cos(a)*v,rnd(16,44),Math.sin(a)*v,rnd(2,4.2),rnd(0.2,0.5),0,0.2,0.16,0.115,1,0,0.15,16)}
 for(let i=0;i<9;i++)add(1,rnd(-2,2),rnd(1,5),rnd(-2,2),rnd(-15,15),rnd(6,26),rnd(-15,15),rnd(0.3,0.75),rnd(4,6),rnd(8,12),3,1.25,0.35,1,0,2);
 add(5,0,2,0,0,2.5,0,2.6,9,13,1.5,0.5,0.13,1);add(2,0,4,0,0,0,0,0.3,40,52,3,2.6,1.9,1);add(2,0,3,0,0,0,0,0.11,17,19,4,4,3.6,1);
 if(A.nightFlash&&A.night&&A.night())A.nightFlash(clamp(p.x,-600,600),p.y+(far?40:14),clamp(p.z,-600,600),far?3:5,0.55)}
function booms(dt){if(!B)return;if(B.sc!==A.scene){boomEnd();return}const P=B.P;let n=0;if((B.at=(B.at||0)-dt)<=0){B.at=0.25;const N=S?S.night:nightK();B.amb=S&&S.sen?0.8:1-N*(0.62-0.25*(A.flareLight?A.flareLight():0))}
 let hot=0;for(let i=P.length-1;i>=0;i--){const f=P[i];f.t+=dt;if(f.t>=f.m){P.splice(i,1);continue}if(f.t<=0)continue;const d=Math.exp(-f.dr*dt);f.vx=f.vx*d+(f.k===0?1.2*dt:0);f.vy=f.vy*d-f.gr*dt;f.vz*=d;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;if(f.k===4&&f.y<f.fy){f.y=f.fy;f.vx=f.vz=f.vy=0}if(f.k===5)hot=Math.max(hot,(1-f.t/f.m)**2)}
 for(const f of P){if(f.t<=0)continue;const u=f.t/f.m,k=f.k,a=f.a*(k===0?Math.min(1,f.t*14)*Math.min(1,(1-u)*1.7):k===3?1-u:k===4?Math.min(1,(1-u)*4):(1-u)*(1-u)*(k===1||k===5?rnd(0.8,1.1):1)),s=k===4?f.s:f.s+(f.s1-f.s)*(k===3?Math.sqrt(u):k===0?1-Math.exp(-f.t*1.5):u);
  B.ip.setXYZW(n,f.x,f.y,f.z,s);B.ic.setXYZW(n,f.r,f.g,f.b,a);B.ik.setXYZ(n,k,f.q,f.ex);n++}
 B.m.uniforms.amb.value=(B.amb===undefined?1:B.amb)+hot*0.9;B.g.instanceCount=n;if(n||B.n)for(const a of[B.ip,B.ic,B.ik]){a.updateRange.count=n*a.itemSize;a.needsUpdate=true}B.n=n}
const api=A.ac130={ask:null,remote:null,spawn:null,hostTell:null,strike,show,boom2:(P,d)=>boom({x:P.x,y:P.y+0.3,z:P.z},1,false,d.x,d.z),begin(){if(S||!hk||!A.player)return false;callMatch=A.M;start();return true},credit(){if(S){S.kills++;say(['tank1','tank2'],2)}},get booms(){return B},boom,on:false,ambient,get far(){return L},save,load,hook:h=>{hk=h},frame,call,canCall:()=>{const c=canCall();button(c);return c},reset:()=>{stop(true);clearFar();boomEnd()},label:'AC-130',cost:COST,get state(){return S},get sites(){return sites},cmd:doCmd,aim:moveAim,say};
})(window.AH);
