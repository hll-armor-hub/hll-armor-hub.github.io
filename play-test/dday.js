// Omaha Beach, 6 June 1944: a sea that moves, landing craft that never stop coming, soldiers who really run off their ramps, your own start off a ramp,
// machine gun nests on the bluff that are manned again, beach obstacles and the fleet. Loaded after crowd.js. Kevin, 12-29 14:50Z.
// The boats run on the match clock alone, so every player in one match sees the same boats. All numbers in C.
(function(A){'use strict';
const T=THREE,cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,PI=Math.PI,R=(a,b)=>a+Math.random()*(b-a),ss=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const h1=(a,b,c)=>{const v=Math.sin(a*12.9898+b*78.233+(c||0)*37.719)*43758.5453;return v-Math.floor(v)}; // own dice: never touches the map's
const C=A.DDAY={sea:-1, // height of the water
 boats:{low:6,med:10,high:13},touch:5,far:{low:0,med:3,high:5}, // boats on the beach you fight on; far: boats on the beaches next door, only to look at
 run:300,speed:11,stay:9,back:20,rest:3, // metres out, m/s, seconds on the sand, seconds backing off, pause
 load:[5,8,12], // soldiers a boat, by how many soldiers the match has
 us:2.2,usMax:210, // Americans on the field for each soldier a side on the slider
 ticket:0.55, // what a fallen American costs in tickets on this map, against a German
 hit:0.09, // share of the boats that is hit on the way in and never lands
 first:30,again:12, // metres to the sand: your first landing, and every one after
 ride:12,brake:8, // your boat's speed and where it slows down
 nests:10,man:7}; // machine gun nests, seconds until a new gunner takes over
const on=()=>!!A.dday,guest=()=>!!(A.NET&&A.NET.mode==='guest'),host=()=>!guest();
const shore=x=>-512+5*Math.sin(x*0.011+1)+2.5*Math.sin(x*0.037);
A.ddShore=shore;
// ---------- ground: a long flat beach that runs into the water ----------
A.ddH=function(x,z,h){const d=z-shore(x);if(d>120)return h;const p=d<0?C.sea+Math.max(-1.9,d*0.034):C.sea+d*0.0115+0.05*Math.sin(d*0.16+Math.sin(x*0.02)*2)*ss(4,16,d);return p+(h-p)*ss(25,120,d)};
A.ddWet=(x,z,h)=>z-shore(x)<20&&h<C.sea-0.1;
// ---------- what stands on the beach ----------
const LANE=[0,-34,34,-68,68],SX=[-31,152,-112,71,-182,222,-146,105,186,-218,262,-254,302,-292,344,-332];
const steel=[0x54453b,0x4a3d35,0x5d4c40],wood=[0x4c3d2d,0x574633,0x43362a];let nests=[],smokers=[];
const clearLane=(x,w)=>{for(const l of LANE)if(Math.abs(x-20-l)<w)return false;return true};
A.ddBuild=function(scene,M){const W=A._w;nests=[];smokers=[];const fl=A.fleet;
 const hog=(x,z,y)=>W.free(x,z,1.4)&&W.tchunk(x,z,y,1.5,1.5,1.5,'wall',260,(b,w,h,d,y0)=>{b.box(.16,2.4,.16,steel[0],0,y0+.52,0,0,.85,.6);b.box(.16,2.4,.16,steel[1],0,y0+.52,0,0,-.5,.95);b.box(.16,2.4,.16,steel[2],0,y0+.52,0,.95,-.5,0)});
 const stake=(x,z,y)=>W.tchunk(x,z,y,.5,2.4,1.6,'wall',90,(b,w,h,d,y0)=>{b.cyl(.15,3.4,7,wood[0],0,y0+1.15,0,-.62,0,0);b.cyl(.2,.13,10,0x34372f,0,y0+2.5,-1,-.62,0,0)}); // a log leaning out to sea with a mine on it
 const ramp=(x,z,y)=>W.free(x,z,2.5)&&W.tchunk(x,z,y,3,2,5,'wall',140,(b,w,h,d,y0)=>{for(const s of[-1,1]){b.cyl(.16,6,7,wood[1],s*.9,y0+1.05,0,PI/2-.34,0,0);b.cyl(.15,2.2,7,wood[2],s*.9,y0+1,2.1)}b.cyl(.13,2.4,7,wood[0],0,y0+1.7,1.9,0,0,PI/2);b.cyl(.13,2.2,7,wood[2],0,y0+.6,-1.2,0,0,PI/2)});
 const gate=(x,z,y)=>W.free(x,z,2.5)&&W.tchunk(x,z,y,3,2.5,1.6,'wall',320,(b,w,h,d,y0)=>{for(let i=0;i<6;i++)b.box(.13,2.6,.13,steel[i%3],-1.4+i*.56,y0+1.3,-.3);for(const y of[.35,2.3])b.box(3,.14,.14,steel[1],0,y0+y,-.3);for(const s of[-1,1]){b.box(.12,3,.12,steel[0],s*1.1,y0+1.1,.5,.6,0,0);b.box(.14,.14,2.4,steel[2],s*1.1,y0+.1,.5)}});
 for(let i=0,x=-470;x<470;x+=13.5,i++){const X=x+h1(i,1)*7;if(!clearLane(X,6.5))continue;const s=shore(X);if(i%3!==1)hog(X,s+16+h1(i,2)*13,h1(i,3)*3);if(i%4===0)ramp(X+5,s+40+h1(i,4)*9,h1(i,5)*.4-.2);if(i%2)hog(X+6,s+52+h1(i,6)*16,h1(i,7)*3);if(i%5===2)gate(X,s+4+h1(i,8)*5,h1(i,9)*.3);if(i%3===0)stake(X+3,s+30+h1(i,10)*6,h1(i,11)*.5-.25)}
 // what earlier waves left behind
 for(const[x,d,y,k] of[[-190,3,2.7,0],[-60,14,3.5,0],[108,2,3.4,0],[228,10,2.8,0],[-318,6,3.6,0],[330,4,3,0],[-112,34,.5,1],[146,48,-.4,1],[-272,56,.2,1]]){const z=shore(x)+d;if(!W.free(x,z,4))continue;
  if(k&&W.wreckTank)W.wreckTank(x,z,y);else W.tchunk(x,z,y,3.3,2.1,10.6,'wall',1500,(b,w,h,d,y0)=>{const g=fl.craftGeo(false,0,true);b.parts.push(...g.parts);for(const p of g.parts)p.translate(0,y0-.25,0)},true);
  if(k||h1(x,d)<.5)smokers.push([x,C.sea+1.6,z,R(0,1)])}
 // machine gun nests: sandbags in a half ring on the face of the bluff, looking down the beach
 const NX=[-372,-300,-232,-150,-78,-10,72,150,235,330,410,-430];for(const x0 of NX){if(nests.length>=C.nests)break;let at=null;for(let k=0;k<14&&!at;k++){const x=x0+(k%2?1:-1)*Math.ceil(k/2)*4,z=-268+Math.floor(k/5)*7;if(W.free(x,z,3.2)&&!M.roads.some(r=>A.polyDist(x,z,r)<8))at=[x,z]}if(!at)continue;const[x,z]=at;
  for(const[ox,oz,yw,w] of[[0,-1.5,0,3.6],[-2.1,-.3,1.15,2.3],[2.1,-.3,-1.15,2.3]])W.tchunk(x+ox,z+oz,yw,w,.85,.75,'bunker',700,(b,w,h,d,y0)=>{const n=Math.round(w/.62);for(let r=0;r<4;r++)for(let i=0;i<n;i++)b.box(w/n*.97,.23,.62-r*.05,[0x8f7c55,0x84724e,0x978560][(i+r)%3],-w/2+(i+.5+(r%2?.2:-.1))*w/n,y0+.1+r*.23,(h1(i,r,w)-.5)*.1);b.box(w,1.2,.7,0x6a5a40,0,y0-.6,0)});
  if(!A.HEADLESS&&!A.BUNK){const b=new A.GB(),D=0x22231f;b.cyl(.045,1.05,8,D,0,.98,-1.75,PI/2,0,0);b.box(.11,.14,.55,D,0,.98,-1.05);b.box(.05,.2,.22,0x3a2c20,0,.93,-.72);for(const s of[-1,1])b.box(.05,.9,.05,D,s*.22,.55,-1.2,.3,0,s*.35);const m=b.mesh();m.position.set(x,A.H(x,z),z);scene.add(m)}
  nests.push({x,z,man:null,t:0})}};
// the landing craft that stood on the sand in front of the start line look like the real thing
A.ddHulk=function(b,w,h,d){const g=A.fleet.craftGeo(true,0,true);b.parts.push(...g.parts);for(const p of g.parts){p.scale(w/4.4,h/2.6,d/15.2);p.translate(0,-h/2+.2,0)}};
// ---------- the sea ----------
let sea=null;
const seaM=()=>new T.ShaderMaterial({uniforms:{t:{value:0},fogC:{value:new T.Color()},fn:{value:100},ff:{value:1000},deep:{value:new T.Color(0x3a5054)},shal:{value:new T.Color(0x66777a)},sun:{value:1},bt:{value:Array.from({length:8},()=>new T.Vector4(0,0,-1,-1))}}, // bt: the nearest boats, no water inside their hulls
 // long swell from the north; close to the sand it stands up into breakers, and the edge of the water runs up and down the beach
 vertexShader:'attribute float dp;varying float vD;varying vec3 vP;varying float vZ;varying float vB;uniform float t;void main(){vec3 p=position;float w=sin(p.x*0.013)*1.7+sin(p.x*0.041+2.0)*0.8;float ph=p.z*0.21-t*1.05+w;float s=0.5+0.5*sin(ph);float c=s*s*s;float near=smoothstep(2.0,0.25,dp),off=smoothstep(0.05,0.45,dp);'+
 'float far=1.0-smoothstep(-640.0,-1300.0,p.z);float y=(sin(p.z*0.075-t*0.8+w*0.7)*0.22+sin(p.x*0.05+p.z*0.03+t*0.5)*0.10)*smoothstep(0.4,1.6,dp)*far+c*0.62*off*near;float run=0.5+0.5*sin(t*0.62+p.x*0.021+sin(p.x*0.05)*0.8);y+=(1.0-off)*(run*0.13-0.03);p.y+=y;vD=dp+y*(1.0-off);vB=c*off*near;vP=p;vec4 m=viewMatrix*vec4(p,1.0);vZ=-m.z;gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform float t,fn,ff,sun;uniform vec4 bt[8];uniform vec3 fogC,deep,shal;varying float vD;varying vec3 vP;varying float vZ;varying float vB;float h(vec2 p){p=fract(p*vec2(0.1031,0.1137));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
 'void main(){vec2 q=vP.xz;for(int i=0;i<8;i++){vec2 e=abs(q-bt[i].xy);if(e.x<bt[i].z&&e.y<bt[i].w)discard;}float far=smoothstep(60.0,420.0,vZ);float a=n(q*vec2(0.10,0.28)+vec2(t*0.10,-t*0.5)),b=n(q*vec2(0.33,0.8)+vec2(-t*0.25,-t*0.9)),k=n(q*vec2(1.3,2.1)+vec2(t*0.3,-t*1.1));float w=mix(a*0.5+b*0.35+k*0.15,0.5,far*0.75);vec3 c=mix(shal,deep,smoothstep(0.1,1.4,vD));c*=0.70+0.60*w;'+
 'float cap=smoothstep(0.76,0.92,b*0.55+a*0.45)*(1.0-far)*0.5;float m=n(q*vec2(2.6,3.4)+vec2(-t*0.2,-t*0.8))*(1.0-far)+0.5*far;float br=smoothstep(0.34,0.80,vB+(b-0.5)*0.3+(m-0.5)*0.35)*(0.6+0.4*m);'+
 'float lv=n(q*vec2(0.9,1.3)+vec2(m*0.8,-t*0.35)),lw=abs(lv-0.5);float lace=(smoothstep(0.10,0.015,lw)*0.55+smoothstep(0.66,0.85,k*0.5+m*0.5)*0.4)*smoothstep(0.95,0.15,vD)*(1.0-far*0.6);float edge=smoothstep(0.13,0.02,vD)*(0.6+0.4*k);float f=clamp(cap+br*0.95+lace+edge*0.8,0.0,0.96);'+
 'c=mix(c,vec3(0.84,0.87,0.86),f)*sun;c=mix(c,fogC,smoothstep(fn,ff,vZ)*0.96);gl_FragColor=vec4(c,1.0);}'});
function buildSea(scene,q){const H=A.HALF,P=[],D=[],I=[],quad=(x0,x1,z0,z1,nx,nz,dep)=>{const o=P.length/3;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=typeof z1==='function'?z0+(z1(x)-z0)*j/nz:z0+(z1-z0)*j/nz;P.push(x,C.sea,z);D.push(dep?Math.max(-.3,C.sea-A.H(cl(x,-H,H),z)):2.2)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=o+j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}};
 const lo=q==='low'?.6:1,up=x=>shore(x)+16;quad(-H,H,-H,up,Math.round(140*lo),Math.round(50*lo),1);quad(-H,H,-1000,-H,50,Math.round(70*lo));quad(-H,H,-2500,-1000,6,16);
 for(const s of[-1,1]){quad(s<0?-H-420:H,s<0?-H:H+420,-H,up,40,Math.round(34*lo),1);quad(s<0?-H-420:H,s<0?-H:H+420,-1000,-H,16,30);quad(s<0?-2600:H+420,s<0?-H-420:2600,-2500,-505,8,30);quad(s<0?-H-420:H,s<0?-H:H+420,-2500,-1000,4,12)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('dp',new T.Float32BufferAttribute(D,1));g.setIndex(I);sea=new T.Mesh(g,seaM());sea.frustumCulled=false;scene.add(sea)}
// ---------- boats ----------
let CG=null,S=null;
function geo(k,f){if(!CG)CG={};return CG[k]||(CG[k]=f().mesh().geometry)}
function makeCraft(lcm,men){const F=A.fleet,L=lcm?15.2:10.9,mt=A.mat(0xffffff,{vc:1,steel:1}),g=new T.Group(),h=new T.Mesh(geo(lcm?'hm':'hp',()=>F.craftGeo(lcm)),mt),r=new T.Mesh(geo(lcm?'rm':'rp',()=>F.rampGeo(lcm)),mt);g.add(h);r.position.set(0,.15,L/2-.75);r.rotation.x=.1;g.add(r);if(A.shadows)h.castShadow=h.receiveShadow=true;
 let m=null;if(men){m=new T.Mesh(geo('men'+men,()=>F.menGeo(men)),mt);m.scale.y=.8;m.position.y=.05;g.add(m)}g.rotation.order='YXZ';A.scene.add(g);if(A.propAdd)A.propAdd(g);return{g,h,r,men:m,lcm,L,W:lcm?4.4:3.25,ph:Math.random()*6}}
function placeCraft(c,x,z,wave,land,sink){const t=S.time+c.ph;c.x=x;c.z=z;c.y=C.sea+(land?.06:0)+Math.sin(t*1.25)*.16*wave-(sink||0)*2.6;c.g.position.set(x,c.y-.05,z);c.g.rotation.set(Math.sin(t*1.1)*.035*wave-.025*wave+(sink||0)*.22,0,Math.sin(t*.83+1)*.04*wave+(sink||0)*.35)}
const landZ=(x,L,wade)=>shore(x)-wade-L/2+.7; // the middle of a boat whose bow rests in shin-deep water
const clock=()=>(A.matchLen||window.PH.matchMin)*60-A.timeLeft; // the host sends the time left, so this is the same for everybody
const T1=C.run/C.speed,CYC=T1+C.stay+C.back+C.rest;
// where boat i is at time t. Nothing is stored, so it is right after a reload and on a friend's screen
function boatAt(i,n,t){const u0=t+T1-1.2-i*CYC/n,k=Math.floor(u0/CYC),u=u0-k*CYC,x=SX[i]+(h1(i,k,1)-.5)*(Math.abs(SX[i]-20)<100?3:16),z1=landZ(x,10.9,6),hit=k>=0&&h1(i,k,7)<C.hit,hu=T1*(.62+.26*h1(i,k,8));let s=0,st='sail',ramp=.1;
 if(hit&&u>hu){const e=u-hu;return{k,u,x,s:C.run*(1-hu/T1)-Math.min(8,e*C.speed*.35),z1,st:'hit',e,ramp:.1}}
 if(u<T1)s=C.run*(1-u/T1);else if(u<T1+C.stay){st='land';ramp=.1+cl((u-T1)/.8,0,1)**2*1.42}else if(u<T1+C.stay+C.back){const b=u-T1-C.stay;st='back';s=b*b*.75;ramp=Math.max(.1,1.5-b)}else{st='gone';s=C.run}
 return{k,u,x,s,z1,st,ramp}}
// ---------- soldiers off the ramp ----------
const alive=t=>{let n=0;for(const s of A.inf)if(s.alive&&s.team===t&&!s.sq)n++;return n};
const usCap=()=>{let n=Math.min(C.usMax,Math.round(A.infCap/2*C.us));if(A.NET&&A.NET.mode)n=Math.min(n,Math.max(200-Math.round(A.infCap/2)-C.nests,Math.round(A.infCap/2)));return n};
A.ddCap=()=>on()&&S?usCap():A.infCap/2; // crowd.js thins the crowd down to this on a slow computer
function unload(c,x,z,n,first){const g={t:-99,at:null},M=[];for(let i=0;i<n;i++){const s=A.spawnInf('US',0),r=(i/3|0),q=i%3-1;s.grp=g;s.gi=i;s.sq=null;s.x=x+q*.82;s.z=z+3.9-r*1.02;s.y=c?c.y+.3:C.sea+.3;s.yaw=0;s.hold=0;s.dd={x,z,bow:z+10.9/2-.7,y:C.sea+.32,w:r*.3+R(0,.16)+(first||0),v:R(3.3,4.1),dx:q*R(.35,.9)};if(s.mesh){s.mesh.position.set(s.x,s.y,s.z);s.mesh.rotation.set(0,0,0)}M.push(s)}return M}
// true while the man is still on the boat, on the ramp or in the first shallow water; units.js leaves him alone meanwhile
A.ddMan=function(s,dt){const d=s.dd;if(!s.alive)return false;if(d.boat)return A.ENT.man(s,dt);if(d.w>0)d.w-=dt;else{const out=s.z-d.bow;s.z+=d.v*(out>2.5?.75:1)*dt;if(out>1)s.x+=d.dx*dt;if(out>7){s.dd=null;s.lift=0;s.goal=[s.x+d.dx*18+R(-5,5),shore(s.x)+R(95,150)];s.wp=null;s.trail=[];s.y=A.H(s.x,s.z);return false}if(out>2&&!A.HEADLESS&&Math.random()<dt*6)A.fx('splash',s.x,C.sea+.1,s.z,R(-.7,.7),R(.6,1.7),R(-.4,.8),.5,.2,.6,6)}
 const o=s.z-d.bow,g=A.H(s.x,s.z);s.y=o<0?d.y:Math.max(g,d.y+(g-d.y)*cl(o/2.6,0,1));s.lift=s.y-g;s.bob+=dt*10;s.engT=0;s.cov=null;if(s.mesh){s.mesh.position.set(s.x,s.y+(d.w>0?0:Math.abs(Math.sin(s.bob))*.08),s.z);s.mesh.rotation.set(0,Math.atan2(d.w>0?0:o>1?d.dx:0,d.v),0);s.mesh.scale.setScalar(1.1)}return true};
// ---------- your own landing: tank or on foot ----------
let rides=[];
const eta=s=>(s>C.brake?(s-C.brake)/C.ride:0)+2*Math.min(s,C.brake)/C.ride,deck=r=>r.foot?-1.9:.6;
function board(p,far,lane,at){if(A.HEADLESS||!S)return null;const foot=!!p.foot,x=at==null?A.M.hq.US[0]+(lane||0):at,c=makeCraft(!foot,foot?9:0);const r={p,c,x,z1:landZ(x,c.L,foot?3.5:1),s:far,st:0,foot,said:0};p.ride=r;rides.push(r);p.yaw=0;p.tur=0;if(foot)p.pitch=0;else{p.speed=0;p.aimYaw=0}carry(r,0);if(p.isPlayer||p===A.player){A.ddRide=r;if(p.sync)p.sync()}offDoor(p);return r}
const offDoor=p=>{if(!p.foot)return;if(p.entry&&A.ENTRY)A.ENTRY.stopPlayer(p);p.from=null};
function drop(r){if(r.p.ride===r)r.p.ride=null;if(A.ddRide===r)A.ddRide=null;r.st=3;r.ot=0;r.out=true}
// r.see: a friend's screen. The host moves the tank, here only the boat is drawn around it
function carry(r,dt){const p=r.p,c=r.c,me=p===A.player;
 if(r.st<2){if(!p.alive||!r.foot&&r.lz!=null&&A.tanks.indexOf(p)<0||r.foot&&!me&&!p.dummy)drop(r);else if(r.lz!=null&&!r.see&&hyp(p.pos.x-r.x,p.pos.z-r.lz)>8)drop(r)} // someone set the tank down elsewhere
 if(r.st===0){if(r.clk)r.s=r.clk();else if(r.see)r.s=Math.max(0,r.z1+deck(r)-p.pos.z);else{r.s-=dt*(r.s>C.brake?r.ent?A.ENT.boat.speed:C.ride:Math.max(.6,C.ride*Math.sqrt(Math.max(0,r.s)/C.brake)));if(r.s<.05)r.s=0}}
 const z=r.z1-r.s,land=r.st>0||r.s<(r.see?.4:.01);if(r.st<3)placeCraft(c,r.x,z,ss(1,18,r.s),land);
 if(r.st<2){if(!r.see){p.pos.x=r.x+(r.foot&&r.sx||0);r.lz=p.pos.z=z+deck(r)+(r.foot&&r.sz||0);p.speed=0}p.pos.y=c.y+.32;if(r.foot){p.vel.set(0,0,0);p.ground=true;p.floor=p.pos.y}else{if(!r.see)p.yaw=0;p.pitchH=-c.g.rotation.x;p.rollH=-c.g.rotation.z;p.sync()}}
 if(me&&r.st===0){c.sp=(c.sp||0)-dt;if(c.sp<=0){c.sp=.045;for(const s of[-1,1])A.fx('splash',r.x+s*R(1.4,2.5),C.sea+.3,z+c.L/2-R(0,1.5),s*R(1,3.2),R(1.2,3.6),-R(0,3),.6,R(.12,.3),.4,8)}
  if(!r.said&&!r.ent){r.said=1;if(A.flash)A.flash(A.clean&&A.clean.on()?'Coxswain: "Ramp goin\' down! Get on that beach!"':'Coxswain: "Ramp goin\' down! Get your asses on that beach!"','good')}}
 if(land&&r.st===0){r.st=1;r.rt=0;if(A.ENT)A.ENT.whistle(me?null:{x:r.x,y:1,z:z+4});if(me&&window.SFX)SFX.heBurst({x:r.x,y:1,z:z+8},.25)}
 if(r.st===1){r.rt+=dt;const a=cl(r.rt/.6,0,1);c.r.rotation.x=.1+a*a*1.42;if(a>=1){r.st=2;r.ot=0;if(p.ride===r)p.ride=null;if(!me&&r.grp&&r.crew&&host()){if(c.men)c.men.visible=false;A.ENT.out(r,z)}if(me){A.ddRide=null;if(r.foot){if(c.men)c.men.visible=false;if(host()){const M=r.crew?A.ENT.out(r,z):unload(c,r.x,z,9);if(A.ENT)A.ENT.ddRampAgain(r,M);if(A.squadForm&&!A.inf.some(s=>s.alive&&s.sq)){A.squadForm(p,null);p.sqOn=true}}}}}}
 else if(r.st===2){r.ot+=dt;const front=z+c.L/2-.75,d=front-p.pos.z,inside=p.alive&&Math.abs(p.pos.x-r.x)<c.W/2+1&&d>-(r.foot?.4:2.8)&&d<c.L,y=c.y+.3*cl(1+d/3,0,1);
  if(inside&&!r.out){if(!r.see){const w=c.W/2-(c.lcm?.3:.2)-(r.foot?.35:p.v.dim.W/2);p.pos.x=cl(p.pos.x,r.x-Math.max(.05,w),r.x+Math.max(.05,w));p.pos.z=Math.max(p.pos.z,z-c.L/2+(r.foot?2.9:2.9+p.v.dim.L/2));if(!r.foot)p.yaw=cl(Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),-.1,.1)}
   if(p.pos.y<y)p.pos.y=y;if(r.foot){p.floor=Math.max(p.floor,y);p.ground=true}else p.sync()}
  else r.out=true;
  if(!me&&!r.see&&!p.net&&!r.foot&&p.alive&&r.ot<9&&p.pos.z<r.z1+30&&!A.tanks.some(t=>t!==p&&t.alive&&Math.abs(t.pos.x-p.pos.x)<5&&t.pos.z>p.pos.z&&t.pos.z-p.pos.z<11)){p.pos.z+=Math.max(0,6-Math.abs(p.speed||0))*dt;p.sync()} // a crew gets off the ramp before it looks for a fight
  if(r.ot>12&&(r.out||!p.alive)||r.ot>60){r.st=3;r.ot=0}}
 else if(r.st===3){r.ot+=dt;c.r.rotation.x=Math.max(.1,c.r.rotation.x-dt*.9);r.back=(r.back||0)+Math.min(9,r.ot*1.6)*dt;placeCraft(c,r.x,z-r.back,1);if(r.back>320){A.scene.remove(c.g);r.st=4}}}
{const f=A.inSpawn;A.inSpawn=t=>!!(t.ride&&t.ride.c)||f(t)}
const freeLane=()=>[...LANE.slice(1),102,-102].find(l=>!rides.some(r=>r.st<3&&Math.abs(r.x-A.M.hq.US[0]-l)<9));
{const f=A.respawn;A.respawn=function(t){const n=f.apply(this,arguments);if(on()&&S&&n.team==='US'&&!n.v.apc&&!A.range){if(n.isPlayer)board(n,C.again,0);else{const l=freeLane();if(l!==undefined)board(n,n.net?C.again:45,l)}}return n}}
// the foot files load later than this one, so these two are wrapped once they are there
function hookFoot(){if(!A.toFoot||!A.toTank||A.toFoot.dd)return;
{const f=A.toTank;A.toTank=function(){const d=A.player.alive===false,n=f.apply(this,arguments);if(on()&&S&&d&&n&&n.team==='US')board(n,C.again,0);return n}}
// on foot: off a boat as long as the fight is still on the beach or the bluff
const atBeach=()=>{const f=A.footFrontPoint('US');return f===A.M.points[0]||f===A.M.points[1]};A.ddBeach=atBeach;
{const f=A.toFoot;A.toFoot=function(g,i){const o=A.player,d=o.alive===false&&!o.fly&&!o.net,n=f.apply(this,arguments);if(on()&&S&&d&&n&&n!==o&&n.foot&&!n.fly&&n.team==='US'&&!(i>=0)&&atBeach()){const r=board(n,A.ENT?A.ENT.again:C.again,9);if(r&&A.ENT)A.ENT.ddAgain(r)}return n};A.toFoot.dd=1}}
{const f=A.iwoSkipRide;A.iwoSkipRide=function(){f.apply(this,arguments);for(const r of rides)if(r.st<2){r.p.ride=null;r.st=3;if(S)S.back=true;r.ot=0;r.out=true}A.ddRide=null}}
// ---------- crowd: Americans come by boat only, and the bluff keeps its gunners ----------
{const X=A.crowd,o0=X.open,r0=X.refill;
 X.open=function(team){o0.apply(this,arguments);if(!on()||guest())return;const cap=usCap();let n=alive('US'),k=0;while(n<cap*.7&&n<cap){A.spawnInf('US',.05);n++}
  for(const s of A.inf)if(s.team==='US'&&!s.sq&&!s.ride){const x=k%2?-90+(k*37.3)%230:-400+(k*61.8)%720,d=3+h1(k,3)*105;k++;s.x=x+R(-6,6);s.z=shore(s.x)+d;for(let j=0;j<8&&A.indoors(s.x,s.z,.6);j++){s.x+=R(-6,6);s.z+=R(0,5)}s.y=A.H(s.x,s.z);s.yaw=0;s.goal=null;s.grp=null;s.hold=R(0,1.5);if(s.mesh)s.mesh.position.set(s.x,s.y,s.z)}};
 // once the bluff is taken, half of them come up at the points you hold, as before
 X.refill=function(cnt,par,dt){if(!on())return r0.apply(this,arguments);const P=A.M.points,in1=P[1].owner==='US'||P[2].owner==='US';r0.call(this,{US:in1?cnt.US:1e9,GER:cnt.GER},{US:in1?par.US*.6:0,GER:par.GER},dt)}}
{const f=A.ticketLoss;A.ticketLoss=function(team,kind,k){return f.call(this,team,kind,on()&&team==='US'&&kind==='man'?(k||1)*C.ticket:k)}}
{const f=A.killInf;A.killInf=function(s){const w=s&&s.alive,r=f.apply(this,arguments);if(w&&!s.alive&&on()){if(s.dd)s.lift=0;if(s.team==='US'&&s.z<-300)s.keep=Math.max(s.keep||0,26);s.dd=null}return r}} // the fallen stay on the sand a little longer
function man(dt){for(const n of nests){const s=n.man;if(s&&s.alive&&A.inf.includes(s)){s.goal=[n.x,n.z];s.wp=null;s.cov=null;s.advT=0;s.hold=Math.max(s.hold||0,.5);if(!n.in){const d=hyp(n.x-s.x,n.z-s.z);if(d<.35)n.in=true;else{const v=Math.min(1,4*dt/d);s.x+=(n.x-s.x)*v;s.z+=(n.z-s.z)*v;s.y=A.H(s.x,s.z);s.yaw=PI;s.engT=0;continue}}
   s.x=n.x;s.z=n.z;s.stance=1;s.engT=Math.max(s.engT,.6);if(!s.ft||!s.ft.alive)s.yaw+=Math.sin(S.time*.4+n.x)*.2*dt;continue}
  if(s){n.man=null;n.t=C.man*R(.7,1.5)}if((n.t-=dt)>0)continue;if(A.M.points[1].owner==='US'||A.inf.some(o=>o.alive&&o.team==='US'&&hyp(o.x-n.x,o.z-n.z)<40)){n.t=4;continue} // overrun: nobody comes back
  const g=A.spawnInf('GER',0);g.x=n.x+R(-1,1);g.z=n.z+(S.time<1?0:9);g.y=A.H(g.x,g.z);g.mg=true;g.nest=1;g.yaw=PI;g.grp=null;g.rideT=1e9;n.in=S.time<1;n.man=g;if(g.mesh)g.mesh.position.set(g.x,g.y,g.z)}}
// ---------- smoke, water columns, the fleet ----------
function puff(x,y,z,vx,vy,vz,life,s0,s1,col){if(S.smoke.length<S.cap)S.smoke.push({x,y,z,vx,vy,vz,t:0,life,s0,s1,col})}
function flash(x,y,z,s,l){if(S.fire.length<40)S.fire.push({x,y,z,s,t:0,life:l||.16})}
function plume(x,z,h){const n=h>14?14:9;for(let i=0;i<n;i++){const k=i/n,v=Math.sqrt(2*13*h)*(.35+.65*k);if(S.smoke.length<S.cap)S.smoke.push({x:x+R(-1,1)*h*.05,y:C.sea+.2,z:z+R(-1,1)*h*.05,vx:R(-1,1)*h*.05*(1.3-k),vy:v,vz:R(-1,1)*h*.05*(1.3-k),t:0,life:v/13*1.75,s0:h*.03,s1:h*(.13-.05*k),col:0xe9efef,g:13})}}
function heard(x,y,z,f){const c=A.camPos;if(!c||!window.SFX||S.q.length>30)return;const d=hyp(x-c.x,z-c.z),k=Math.min(1,190/Math.max(1,d));S.q.push({t:(d-Math.min(d,190))/343,p:{x:c.x+(x-c.x)*k,y:c.y+(y-c.y)*k,z:c.z+(z-c.z)*k},f})}
const M4=new T.Matrix4(),QT=new T.Quaternion(),V3=T.Vector3,_a=new V3(),_b=new V3(),_s=new V3(),_c=new T.Color(),UP=new V3(0,0,1);
A.ddInit=function(scene,cam,quality){rides=[];CG=null;S=null;A.ddRide=null;if(A.HEADLESS||A.range)return;const F=A.fleet,touch=A.CTRL.phone;
 S={time:0,cap:150,smoke:[],fire:[],shots:[],q:[],boats:[],far:[],ships:[],near:1,back:false};cam.far=Math.max(cam.far,2100);cam.updateProjectionMatrix();buildSea(scene,quality);
 const a=A.infCap/2,load=C.load[a<16?0:a<34?1:2],nb=touch?C.touch:C.boats.med||10;for(let i=0;i<nb;i++)S.boats.push({c:makeCraft(false,load),i,k:null});S.load=load;S.nb=nb;
 for(let i=0;i<(touch?0:C.far[quality]||0);i++)S.far.push({c:makeCraft(i%3===2,12),i,x:[690,-700,770,-790,860][i]});
 // ships: painted through the haze a little, so they stay readable at their range
 const sm=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false}),fc=scene.fog?scene.fog.color:new T.Color(0xb9c8d2),tone=(b,k)=>{const g=b.mesh().geometry,c=g.attributes.color.array;for(let i=0;i<c.length;i+=3){c[i]+=(fc.r-c[i])*k;c[i+1]+=(fc.g-c[i+1])*k;c[i+2]+=(fc.b-c[i+2])*k}return g},add=(g,x,z,yaw,kind)=>{const m=new T.Mesh(g,sm);m.position.set(x,C.sea-.4,z);m.rotation.y=yaw;scene.add(m);S.ships.push({m,x,z,yaw,kind,t:R(2,11),ph:R(0,6)})};
 const bb=tone(F.battleship(),.34),ca=tone(F.cruiser(),.36),ls=tone(F.lst(),.24);add(bb,360,-1240,PI/2+.1,'bb');add(bb,-420,-1330,-PI/2+.12,'bb');add(ca,-60,-1090,PI/2-.08,'ca');add(ca,720,-1020,PI/2+.2,'ca');add(ca,-820,-1060,-PI/2-.2,'ca');for(const[x,z,y]of[[-210,-960,.1],[190,-930,-.1],[60,-1010,0],[-520,-930,.15],[560,-900,-.1]])add(ls,x,z,y,'ls');
 S.imS=F.cloud(S.cap,false);S.imF=F.cloud(40,true);S.imT=new T.InstancedMesh(new T.OctahedronGeometry(1,0).scale(.42,.42,8),new T.MeshBasicMaterial({color:0xff8a3a,fog:false}),16);S.imT.count=0;for(const m of[S.imS,S.imF,S.imT]){m.frustumCulled=false;scene.add(m)}
 A.ddKit={board,makeCraft,placeCraft,plume,puff,flash,heard,landZ,unload};const F0=A.ENT?A.ENT.ddFar():0,me1=r=>{if(F0&&r)A.ENT.ddFirst(r)};
 if(host()&&!A.resuming){let k=1;for(const t of A.tanks)if(t.team==='US'&&!t.v.apc){const r=board(t,F0?F0+(t===A.player?0:k*4-6):t===A.player||t.net?C.first:C.first-6+k*5,t===A.player?0:LANE[k++%5]||102);if(F0&&r)r.ent=true;if(t===A.player)me1(r)}const p=A.player;if(p&&p.foot&&!p.fly&&p.team==='US')me1(board(p,F0||C.first,9))}};
A.ddEnd=function(){S=null;sea=null;surf(0)};
// surf: soft breaking waves, louder near the water. Noise shaped by slow swells, on the ambience slider
let SU=null;
function surf(v){const x=window.SFX&&SFX.ctx;if(!x||x.state!=='running'||!SFX.ambOut){if(!v)SU=null;return}
 if(!SU||SU.x!==x){if(!v)return;try{const n=x.sampleRate*9|0,b=x.createBuffer(2,n,x.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0,l2=0;for(let i=0;i<n;i++){const u=i/n,w=Math.random()*2-1;const e=k=>{const q=(u*3+k)%1;return q<.22?(q/.22)**2:Math.exp(-(q-.22)*4.2)};const s=e(ch*.12);lp+=(.06+.32*s)*(w-lp);l2+=.02*(w-l2);d[i]=lp*(.12+.8*s)+l2*.9}}const g=x.createGain();g.gain.value=0;const s=x.createBufferSource();s.buffer=b;s.loop=true;s.connect(g);g.connect(SFX.ambOut);s.start();SU={x,g,s}}catch(e){SU=null;return}}
 SU.g.gain.setTargetAtTime(v,x.currentTime,.5);if(!v){try{SU.s.stop(x.currentTime+2)}catch(e){}SU=null}}
function land(x,y,z,s){const c=A.camPos,d=c?hyp(x-c.x,z-c.z):200;heard(x,y,z,p=>SFX.shellHit(p,s,'art',d))}
function impact(q){const b=q.b;if(q.water){plume(b.x,b.z,R(16,28));land(b.x,0,b.z,.5);return}if(q.big&&A.dig&&!(A.NET&&A.NET.mode))A.dig(b.x,b.z,3.4);flash(b.x,b.y+2,b.z,q.big?11:7,.22);for(let i=0;i<5;i++)puff(b.x+R(-6,6),b.y+R(1,5),b.z+R(-5,5),R(-1.5,1.5),R(4,10),R(-1.5,1.5),R(8,14),R(4,7),R(16,30),i<2?0x4a4038:0x7a7061);land(b.x,b.y,b.z,q.big?.8:.55)}
function boats(dt,c){const T0=clock(),cap=usCap();let n=null;for(const v of S.boats){const q=boatAt(v.i,S.nb,T0),b=v.c;if(v.k!==q.k){v.k=q.k;v.done=v.hit=false;if(b.men)b.men.visible=true}
  const hide=q.st==='gone'||q.st==='hit'&&q.e>24;b.g.visible=!hide;if(hide)continue;const z=q.z1-q.s;b.r.rotation.x=q.ramp;placeCraft(b,q.x,z,q.st==='land'?0:ss(0,14,q.s),q.st==='land',q.st==='hit'?ss(3,20,q.e):0);const near=hyp(q.x-c.x,z-c.z);
  if(q.st==='sail'&&near<170&&Math.random()<dt*22)A.fx('splash',q.x+R(-1.6,1.6),C.sea+.4,z+b.L/2,R(-2.4,2.4),R(1,3.4),R(-1,1),.6,.24,.5,8);
  if(q.st==='hit'){if(!v.hit){v.hit=true;if(q.e<1.5){flash(q.x,C.sea+2,z,8,.25);plume(q.x+2,z,20);for(let i=0;i<12;i++)A.fx(i%3?'dirt':'fire',q.x,C.sea+1.5,z,R(-6,6),R(4,12),R(-6,6),1.6,R(.3,.8),0,14);heard(q.x,1,z,p=>SFX.heBurst(p,.9))}if(b.men)b.men.visible=false}
   if(Math.random()<dt*5)puff(q.x+R(-1,1),C.sea+1.6,z+R(-3,3),R(-.4,.4),R(2,4),R(-.4,.4),R(5,8),1.3,7,0x24211f);if(q.e<17&&near<260&&Math.random()<dt*14)A.fx('fire',q.x+R(-1,1),C.sea+1.3,z+R(-3,3),0,R(1.4,3),0,.55,R(.5,1.1),1)}
  if(q.st!=='land')v.wh=false;else if(!v.wh){v.wh=true;if(near<150&&q.u<T1+.5&&A.ENT)A.ENT.whistle({x:q.x,y:1,z:z+4})}
  if(q.st==='land'&&q.u>T1+.7&&!v.done){v.done=true;if(b.men)b.men.visible=false;if(host()&&q.u<T1+4&&!A.ended){if(n===null)n=alive('US');const m=Math.min(S.load,Math.max(n<cap+18?6:0,cap-n));if(m>0){unload(b,q.x,z,m);n+=m}}}}
 for(const v of S.far){const n=CYC,u0=T0+v.i*17+20,u=u0%n,z1=shore(v.x)-6-v.c.L/2;let s=0,rp=.1;if(u<T1)s=C.run*(1-u/T1);else if(u<T1+C.stay)rp=1.5;else{const b=u-T1-C.stay;s=b*b*.75}v.c.g.visible=s<340;v.c.r.rotation.x=rp;if(v.c.men)v.c.men.visible=u<T1+1.5;placeCraft(v.c,v.x,z1-s,ss(0,14,s),s<.1)}}
let wasOn=false;
A.ddStep=function(dt){if(!on()||!S||!sea||A.HEADLESS)return;const c=A.camPos||{x:20,y:0,z:-470},fg=A.scene.fog,u=sea.material.uniforms;hookFoot();S.time+=dt;if(S.back){S.back=false;for(const p of[A.player,...A.tanks])if(p&&p.team==='US'&&!p.ride&&p.pos.z<shore(p.pos.x)-6){p.pos.z=shore(p.pos.x)+4;p.pos.y=A.H(p.pos.x,p.pos.z);if(p.sync)p.sync()}} // saved while still on the boat: stands on the sand after a reload
 const cam=A._cam,F=A.fleet;u.t.value=S.time;if(fg){u.fogC.value.copy(fg.color);u.fn.value=fg.near;u.ff.value=fg.far*1.35}u.sun.value=/dusk|night/.test(A.weather&&A.weather.name||'')?.68:1;
 if(guest()&&A.NET.up)for(const t of A.tanks){if(t.team!=='US'||t.v.apc||!t.alive)continue;if(t.ddT==null)t.ddT=S.time;if(t.ddR||S.time-t.ddT>1.5)continue;const z1=landZ(t.pos.x,15.2,1);if(z1+deck({})-t.pos.z>4){t.ddR=true;const r=board(t,z1+deck({})-t.pos.z,0,t.pos.x);if(r){r.see=true;if(t!==A.player)t.ride=null}}}
 for(const r of rides)if(r.st<4)carry(r,dt);if(rides.length>14)rides=rides.filter(r=>r.st<4);
 if(!A.ended||S.time<2)boats(dt,c);if(host()&&!A.ended&&!A.BUNK)man(dt);
 // shells into the water and onto the sand around the boats. For show: they hurt nobody
 {const T0=clock(),H=S.hits=S.hits||new Map(),W=127,P=4.05,h=(a,b,k)=>{const s=Math.sin(a*127.1+b*311.7+k*74.7)*43758.5453;return s-Math.floor(s)},j0=Math.round(cl(c.x,-460,460)/W)-1;if(H.size>90)H.clear();
  for(let j=j0;j<j0+3;j++)for(let m=Math.floor(T0/P),e=m+2;m<e;m++){const l=(m+h(m,j,1))*P-T0,k=j+'_'+m,st=H.get(k)||0;if(l>1.5||l<-.3||st>1)continue;const x=(j-.5+h(m,j,2))*W,z=shore(x)-14-106*h(m,j,3),p={x,y:1,z};if(!st){H.set(k,1);if(l>0&&window.SFX)SFX.shellIn(p,l)}
   if(l<=0){H.set(k,2);if(hyp(x-c.x,z-c.z)>12){plume(x,z,R(9,17));if(window.SFX)SFX.shellHit(p,.35)}}}}
 for(const s of smokers){if((s[3]-=dt)<=0){s[3]=R(.35,.7);puff(s[0]+R(-1,1),s[1],s[2]+R(-1,1),R(-.3,.6),R(1.6,3),R(-.3,.3),R(7,11),1.1,R(6,10),0x2b2826)}}
 {const L=[];for(const v of S.boats)if(v.c.g.visible&&v.c.x!==undefined)L.push(v.c);for(const v of rides)if(v.st<4)L.push(v.c);for(const b of L)b.dd=hyp(b.x-c.x,b.z-c.z);L.sort((a,b)=>a.dd-b.dd);u.bt.value.forEach((v,i)=>{const b=L[i];b&&b.dd<130?v.set(b.x,b.z,b.W/2-.12,b.L/2-.5):v.set(0,0,-1,-1)})}
 surf(.55*ss(330,20,Math.abs(c.z-shore(c.x)))+.04);
 for(const s of S.ships){s.m.position.y=C.sea-.4+Math.sin(S.time*.5+s.ph)*.25;s.m.rotation.z=Math.sin(S.time*.4+s.ph)*.008;if(s.kind==='ls'||(s.t-=dt)>0)continue;s.t=R(7,14);const big=s.kind==='bb',sx=Math.sin(s.yaw),cz=Math.cos(s.yaw);for(let i=0;i<(big?3:2);i++){const al=(big?[52,37,-50]:[36,-40])[i],x=s.x+sx*al,z=s.z+cz*al+(big?22:12),y=big?15:10;flash(x,y,z,big?13:8,.22);for(let j=0;j<3;j++)puff(x+R(-3,3),y+R(-1,3),z+R(0,9),R(-1,1),R(.6,2),R(4,10),R(6,9),big?5:3,big?20:12,0xa39a8c);
   if(S.shots.length<16){const tx=R(-520,520),tz=R(680,980);_a.set(x,y,z);_b.set(tx,14,tz);S.shots.push({a:_a.clone(),b:_b.clone(),t:-i*.25,T:_a.distanceTo(_b)/330,h:_a.distanceTo(_b)*.10,big})}}heard(s.x,10,s.z,q=>SFX.cannon(q,150,700,false))} // over your head, deep inland
 for(let i=S.q.length-1;i>=0;i--)if((S.q[i].t-=dt)<=0){const e=S.q.splice(i,1)[0];try{e.f(e.p)}catch(_){}}
 let n=0;for(let i=S.shots.length-1;i>=0;i--){const q=S.shots[i];q.t+=dt;if(q.t<0)continue;if(!q.inc&&q.T-q.t<1.5){q.inc=1;if(window.SFX)SFX.shellIn(q.b,q.T-q.t)}const k=q.t/q.T;if(k>=1){S.shots.splice(i,1);impact(q);continue}_a.lerpVectors(q.a,q.b,k);_a.y+=4*q.h*k*(1-k);_b.copy(q.b).sub(q.a);_b.y+=4*q.h*(1-2*k);_b.normalize();QT.setFromUnitVectors(UP,_b);const s=q.big?1.25:.9;M4.compose(_a,QT,_s.set(s,s,1));S.imT.setMatrixAt(n++,M4)}S.imT.count=n;S.imT.instanceMatrix.needsUpdate=true;
 const px=A.renderer.domElement.height*(cam?.5/Math.tan(cam.fov*PI/360):.7);for(const m of[S.imS,S.imF])m.material.uniforms.px.value=px;if(fg){S.imS.material.uniforms.fogC.value.copy(fg.color);S.imS.material.uniforms.ff.value=fg.far}
 n=0;for(let i=S.fire.length-1;i>=0;i--){const q=S.fire[i];q.t+=dt;if(q.t>q.life){S.fire.splice(i,1);continue}const k=q.t/q.life;F.dot(S.imF,n++,q.x,q.y,q.z,_c.setRGB(1,.62,.22),1-k*k*.6,q.s*(2.4+k*2))}F.sent(S.imF,n);
 n=0;for(let i=S.smoke.length-1;i>=0;i--){const q=S.smoke[i];q.t+=dt;const k=q.t/q.life;if(k>=1){S.smoke.splice(i,1);continue}if(q.g)q.vy-=q.g*dt;else{const dr=Math.exp(-dt*.9);q.vx=q.vx*dr+.9*dt;q.vz*=dr;q.vy=q.vy*dr+.25*dt}q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(n<S.cap)F.dot(S.imS,n++,q.x,q.y,q.z,_c.setHex(q.col),(q.g?.85:.7)*Math.min(1,k*9)*(1-k*k),2.7*(q.s0+(q.s1-q.s0)*Math.sqrt(k)))}F.sent(S.imS,n)};
A.ddState=()=>({S,rides,nests,cap:usCap,alive});
{const f=A.step;A.step=function(dt){f.call(this,dt);if(on())A.ddStep(dt);else if(SU)surf(0)}}
{const f=A.updateFX;A.updateFX=function(dt){if(on()&&guest())A.ddStep(dt);return f.apply(this,arguments)}} // a friend's game has its own step
// ---------- the Sherman of 6 June: tall wading stacks over the air intake and the exhaust, at the back of the engine deck ----------
const DM={omaha:1,utah:1};
A.ddStacks=function(h,key,v){if(!DM[A.mapKey]||!/^(m4|m105|j75|j76)$/.test(key)||A.range)return;const c=v.col,dk=new T.Color(c).multiplyScalar(.72).getHex(),L=v.dim.L,W=v.dim.W,tp=.55+v.dim.H-.75,in0=0x17170f;
 // each one: a tall flat sheet-metal box whose top curls over to the back (rear one) or forward over the deck (front one), open end dark inside, with ribs and seams
 const stack=(z,y0,y1,w,d,out)=>{const n=7,r=.5,P=(k,o)=>{const a=k/n*PI*.5,cx=out*r;return[y1-r+Math.sin(a)*(r+o),z-out*0+cx-Math.cos(a)*out*(r+o)]};
  b(w,y1-r-y0,.05,c,0,(y0+y1-r)/2,z);b(w,y1-r-y0,.05,dk,0,(y0+y1-r)/2,z+out*d);for(const s of[-1,1]){b(.05,y1-r-y0,d,c,s*w/2,(y0+y1-r)/2,z+out*d/2)}
  for(let k=0;k<n;k++){const p=P(k,0),q=P(k+1,0),ym=(p[0]+q[0])/2,zm=(p[1]+q[1])/2,l=hyp(q[0]-p[0],q[1]-p[1])+.02,a=Math.atan2(q[0]-p[0],(q[1]-p[1]));b(w,.05,l,c,0,ym,zm,-a,0,0);for(const s of[-1,1]){const ht=ym-(y1-r);if(ht>.02)b(.05,ht+.04,Math.abs(q[1]-p[1])+.01,c,s*w/2,y1-r+ht/2,zm)}}
  b(w-.08,r*.86,.04,in0,0,y1-r*.52,z+out*(r-.06)); // the dark mouth
  for(const y of[.2,.5,.8])b(w+.08,.05,.07,dk,0,y0+(y1-r-y0)*y,z-out*.03);for(const s of[-1,1])for(const y of[.2,.5,.8])b(.07,.05,d+.04,dk,s*(w/2+.02),y0+(y1-r-y0)*y,z+out*d/2);
  for(const s of[-1,1])b(.05,y1-r-y0,.06,dk,s*w*.25,(y0+y1-r)/2,z-out*.03)};
 const b=(w,hh,d,col,x,y,z,rx,ry,rz)=>h.box(w,hh,d,col,x,y,z,rx||0,ry||0,rz||0);
 const top=tp+v.tur.h+.12;stack(-L*.485-.5,tp-.75,top,W*.62,.46,1);stack(-L*.33-.32,tp+.03,top-.06,W*.6,.4,1);
 b(W*.62,.5,.5,dk,0,tp-.95,-L*.485-.32,.35,0,0);for(const s of[-1,1])b(.05,.05,L*.155+.18,dk,s*W*.27,tp+.62,-L*.408-.41)};
})(window.AH);
