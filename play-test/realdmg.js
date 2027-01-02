// Realistic damage (Kevin, 12-29: "change the damage values to real ... with full warthunder esq mechanics"). A.REAL.on switches it; off = the Hell Let Loose numbers, untouched.
// Data: armordata.js (window.ARMOR), made from sourced tables by build/real-damage/make_data.py. A hit is worked out once, on the machine that decides hits:
// plate and angle -> penetration at that distance -> bounce, stopped or through -> the shell's path and fragments inside -> crew, ammunition, fuel, engine, gun.
// units.js, ui.js and range.js call in here behind "if(A.REAL&&A.REAL.on)". Tank frame: +z forward, y up, the tank's own right side is -x. The data has right = +x.
(function(A){'use strict';
const T=window.THREE,D=window.ARMOR,R=A.REAL={on:false,seen:0,ms:0},D2R=Math.PI/180,cos=Math.cos,sin=Math.sin,clamp=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>A.rand(a,b),V3=T.Vector3;
R.on=window.REAL_ON!==false; // Realistic is the normal mode (Kevin, 12-30 19:54Z); ah_real is only saved when somebody picks a mode, so a choice of Arcade stays
try{const k=localStorage.getItem('ah_real');if(k)R.on=k==='1'}catch(e){}
// second armor rounds with no proof that these crews had them in Vietnam (T-54: 3BK5M HEAT, Australian Centurion: APDS). One switch: false takes them out
R.UNPROVEN=true;const UNPROVEN={t54:1,centurion:1};
// ---------- matches with friends (net.js): the host decides every hit; a friend's page only draws and sounds them, and gets the result, the X-ray and the state of his own tank ----------
R.guest=()=>!!(A.NET&&A.NET.mode==='guest');let own0=null;
R.follow=on=>{if(own0===null)own0=R.on;R.on=!!on;if(!on&&R.hide)R.hide()};R.unfollow=()=>{if(own0!==null){R.on=own0;own0=null}if(R.hide)R.hide()};
const q2=v=>Math.round(v*100)/100,v3=v=>[q2(v.x),q2(v.y),q2(v.z)],okV=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<30),txt=(s,n)=>String(s==null?'':s).replace(/[^\w .,:'()·°%\/-]/g,'').slice(0,n);
R.text=r=>r.real?[r.real.big,r.real.small,r.real.good?1:0,r.real.ammo||'',r.sum||'']:null;
R.untext=a=>{const sm=txt(a[1],220);return {real:{big:txt(a[0],60),small:sm,good:!!a[2],ammo:txt(a[3],8)},sum:txt(a[4],220)}};
R.pack=(w,t)=>[A.tanks.indexOf(t),q2(w.tur),v3(w.ld),v3(w.lp),w.rays.slice(0,24).map(a=>a.map(q2)),[...w.parts],w.path?w.path.map(v3):0,w.burst?v3(w.burst):0,w.off?v3(w.off):0,w.big,w.small||'',w.sum||'',w.good?1:0,w.dead?1:0,w.how||''];
R.unpack=a=>{const t=A.tanks[a[0]];if(!t||!t.v||!D.vehicles[t.key]||!Number.isFinite(a[1])||!okV(a[2])||!okV(a[3])||!Array.isArray(a[4])||!Array.isArray(a[5]))return null;const V=x=>new V3(x[0],x[1],x[2]),n=geo(t).parts.length;
 const w={key:t.key,v:t.v,tur:a[1],ld:V(a[2]),lp:V(a[3]),t:0,name:t.v.name,rays:a[4].slice(0,44).filter(r=>Array.isArray(r)&&r.length===6&&okV(r.slice(0,3))&&okV(r.slice(3))),parts:new Map(a[5].slice(0,60).filter(p=>Array.isArray(p)&&Number.isInteger(p[0])&&p[0]>=0&&p[0]<n&&Object.prototype.hasOwnProperty.call(PN,p[1]))),big:txt(a[9],60),small:txt(a[10],220),sum:txt(a[11],220),good:!!a[12],dead:!!a[13],how:txt(a[14],8)};
 if(Array.isArray(a[6])&&a[6].length===2&&a[6].every(okV))w.path=a[6].map(V);if(okV(a[7]))w.burst=V(a[7]);if(okV(a[8]))w.off=V(a[8]);return w};
// the state of a friend's own tank: [what changes, for comparing], then the row to send
R.stateKey=t=>{const r=t.rd;return t.gen+'|'+(R.alt(t)?R.altLeft(t):0)+(r?'|'+(r.gun?1:0)+(r.cook>0?1:0)+Object.keys(r.out).join():'|00')};
R.stateRow=t=>{const r=t.rd||{out:{}};return [t.gen,R.alt(t)?R.altLeft(t):0,r.gun?1:0,r.cook>0?1:0,Object.entries(r.out).map(([k,s])=>[k,q2(s)])]};
R.stateTake=(t,a)=>{if(!t||!t.v||t.gen!==a[0]||!Array.isArray(a[4]))return;const r=rd(t);if(R.alt(t)&&Number.isInteger(a[1]))t.altN=clamp(a[1],0,99);r.gun=!!a[2];r.cook=a[3]?1:0;for(const k in r.out)if(!a[4].some(q=>q[0]===k))seatBack(t,r,k);
 for(const[k,s]of a[4])if(CREW[k]&&Number.isFinite(s)){if(!r.out[k])seatOut(t,r,k);r.out[k]=clamp(s,0,60)}if(Object.keys(r.out).length||r.gun||r.cook)live.add(t)};
const seatOut=(t,r,k)=>{r.out[k]=K.back;if(k==='driver'&&!r.v0){r.v0=t.maxV;t.maxV*=K.slow}},seatBack=(t,r,k)=>{delete r.out[k];if(k==='driver'&&r.v0){t.maxV=r.v0;r.v0=0}};
// Kevin, 12-29 22:55Z: no health bars. What still works is said in words: your own tank in its panel, the target only on the shooting range
R.state=t=>{const r=t.rd||{out:{}},H=t.hp,V=t.v.hp,f=z=>H[z]/(V[z]||1),dead=!t.alive,men=[...new Set(Object.keys(r.out).map(k=>PN[k]))],back=Math.ceil(Math.max(0,...Object.values(r.out)));
 const L=[['Crew',dead?'Out':men.length?(men.length>2?men.length+' men':men.join(', ').replace(/^./,c=>c.toUpperCase()))+` hit, ${back} s`:'All well',dead?2:men.length?1:0],
  ['Gun',dead||r.gun&&H.turret<=0?'Broken':'Works',dead||r.gun&&H.turret<=0?2:0],['Turret',dead?'Broken':t.turretOut||H.turret<=0?'Stuck':f('turret')<.75?'Damaged':'Works',dead||t.turretOut||H.turret<=0?2:f('turret')<.75?1:0],
  ['Engine',t.engineFire&&!dead?'On fire':dead||H.engine<=0?'Broken':f('engine')<.95?'Damaged':'Runs',dead||t.engineFire||H.engine<=0?2:f('engine')<.95?1:0],['Tracks',dead||H.track<=0?'Broken':f('track')<.95?'Damaged':'Fine',dead||H.track<=0?2:f('track')<.95?1:0],
  ['Hull',dead?'Destroyed':r.cook>0?'Ammo burning':f('hull')<.4?'Nearly gone':f('hull')<.97?'Holed':'Whole',dead||r.cook>0||f('hull')<.4?2:f('hull')<.97?1:0]];
 return L.map(([n,w,c])=>`<div class="rst c${c}"><span>${n}</span><b>${w}</b></div>`).join('')};
// in a match the crew picture shows it: a man who is hit turns red until he is back
R.seats=p=>{const b=document.getElementById('pfcrew');if(!b)return;const o=R.on&&p.rd&&p.alive?p.rd.out:{},M={D:'driver',G:'gunner',L:'loader',C:'commander'};for(const g of b.querySelectorAll('.s')){const k=g.dataset.s;g.classList.toggle('rout',!!(o[M[k]]||o[M[k]+'2']))}};
if(!A.HEADLESS){const e=document.createElement('style');e.textContent='#pfcrew .s.rout circle.d{fill:#b5301c!important;stroke:#ffb3a3!important}#pfcrew .s.rout{opacity:1}.rst{display:grid;grid-template-columns:58px 1fr;gap:6px;line-height:16px}.rst b{font-weight:400;color:#b9cf8f}.rst.c1 b{color:#ffd25e}.rst.c2 b{color:#ff8d76}';document.head.appendChild(e)}
R.set=on=>{if(R.guest()||A.NET&&A.NET.mode==='host'&&A.NET.phase==='play')return;R.on=!!on;try{localStorage.setItem('ah_real',on?'1':'0')}catch(e){}};
// ---------- tuning: everything that is a choice and not a sourced number. Set so that burned tanks come out near the British count of Normandy (NOTES.md) ----------
const K=R.K={scatter:0.06,crewFrag:0.34,dry:0.62,dryFrag:0.05,wet:0.05,wetFrag:0.003,petrol:0.24,petrolFrag:0.018,diesel:0.10,dieselFrag:0.006,boom:0.3,burn:[2,9],back:8,slow:.5,load:1.6,wear:.3,maxFrag:44,heMm:22};
const MAT={R:1,C:.94,F:1,H:.95,A:.38};
const NAME={uf:'upper front',gl:'front deck plate',lf:'lower front',us:'upper side',ls:'lower side',ur:'rear',lr:'lower rear',top:'roof',floor:'floor',man:'gun mantlet',tf:'turret front',ts:'turret side',tr:'turret rear',tt:'turret roof'};
const PN=R.PN={driver:'driver',bow:'bow gunner',gunner:'gunner',commander:'commander',commander2:'commander',loader:'loader',loader2:'second loader',troops:'passenger',ammo:'ammunition',wet:'ammunition',mgammo:'machine gun ammunition',fuel:'fuel tank',diesel:'fuel tank',aux:'small fuel tank',engine:'engine',engine2:'second engine',trans:'gearbox',breech:'gun',traverse:'turret drive',optics:'gunsight',radio:'radio'};
const CREW={driver:1,bow:1,gunner:1,commander:1,commander2:1,loader:1,loader2:1};
// ---------- how thick a plate counts at an angle (same rule as make_data.py) ----------
function slope(kind,deg,td){const c=cos(Math.min(deg,84)*D2R),u=deg*deg/3600;let n=kind==='APCBC'?1.45+.1*u:kind==='AP'?1.3+.4*u:kind==='APBC'?1.3+.1*u:kind==='APHO'?1.2:kind==='APCR'?1.95:kind==='APDS'?1.7:kind==='HEAT'?1:kind==='HESH'?.6:1.6;
 if(kind!=='HEAT'&&kind!=='HESH')n*=Math.min(1,Math.pow(Math.max(.1,td),.3));return Math.pow(c,-n)}
const penAt=(S,m)=>S.p0*(S.decay_m?Math.exp(-m/S.decay_m):1);R.slope=slope;R.penAt=penAt;
R.shellOf=function(s){const o=s.owner;if(s.type==='ROCKET')return D.shells[D.infantry[o&&o.kit&&o.kit.key]||'baz'];if(s.type==='MG')return D.shells[s.cal>14?'b145':o&&o.team==='US'?'ap50':'b32'];const v=o&&D.vehicles[o.key];return v&&v.ap?D.shells[s.alt?v.alt:v.ap]:null};
// ---------- the second armor round of the Vietnam tanks: HEAT, or the Centurion's APDS. It comes out of the same rack as the AP ----------
R.alt=t=>{const v=R.on&&!t.foot&&D.vehicles[t.key];return v&&v.alt&&(R.UNPROVEN||!UNPROVEN[t.key])?v:null};
R.altLeft=t=>{const v=R.alt(t);if(!v)return 0;if(t.altN===undefined||t.apLeft>=t.v.apShells)t.altN=v.alt_n;return t.altN=Math.min(t.altN,t.apLeft)};
R.useAlt=t=>!!t.altOn&&R.altLeft(t)>0;
R.altName=t=>{const k=D.shells[R.alt(t).alt].kind;return k==='APCR'&&t.team==='US'?'HVAP':k};
// ---------- when a shell glances off (my reading of the kinds, no test table found): from g0 a shell that is stopped starts to skip instead of breaking up, 15 degrees
// later it always does; from r0 even one with power enough may skip, 12 degrees later always. A shell much bigger than the plate is thick bites at sharper angles
const RIC={AP:[42,68],APCBC:[48,70],APBC:[54,74],APHO:[56,75],APCR:[46,66],APDS:[56,72],MG:[45,68],HEAT:[99,64],HESH:[99,80]};
function skips(S,deg,mm,stopped){const luck=R.guest()?.5:rnd(0,1);const q=RIC[S.kind]||RIC.AP,o=S.kind==='HEAT'||S.kind==='HESH'?(S.alt||S.cal===90||S.cal===100?8:0):clamp((S.cal/Math.max(1,mm)-1)*7,0,14),a=stopped?q[0]:q[1]+o,w=stopped?15:12;return luck<(deg-a)/w}
R.skips=skips;
// ---------- the tank as armor: a lower hull, a superstructure over the tracks, on some a nose step, and the turret; each a convex body of plates ----------
const GEO={};
function plane(P,id,nx,ny,nz,x,y,z,deg,ax){const p={id,nx,ny,nz,d:nx*x+ny*y+nz*z,cx:nx,cy:ny,cz:nz};if(deg!==undefined){const c=cos(deg*D2R),s=sin(deg*D2R);p.cx=nx?Math.sign(nx)*c:0;p.cz=nz?Math.sign(nz)*c:0;p.cy=s*ax}P.push(p)}
function geo(t){const g0=GEO[t.key];if(g0)return g0;const Q=D.vehicles[t.key]||D.vehicles.m4,a=Q.armor,Z=t.Z,v=t.v,G={Q,vol:[],parts:[]};
 const y0=.5,y1=Z.turY,W=v.dim.W/2,w=Math.min(W,Z.hull.hx),ys=Math.min(y1-.35,Math.max(.95,y0+(y1-y0)*.45)),zf=v.dim.L*.46,zr=-v.dim.L*.47,ga=x=>Math.min(x,66);
 const front=(P,id,deg,up,y,z)=>{const q=ga(deg)*D2R;plane(P,id,0,up*sin(q),cos(q),0,y,z,deg,up)},rear=(P,id,deg,up,y,z)=>{const q=Math.min(deg,40)*D2R;plane(P,id,0,up*sin(q),-cos(q),0,y,z,deg,up)};
 const sideP=(P,id,deg,x,y)=>{const q=Math.min(deg,45)*D2R;for(const s of[-1,1])plane(P,id,s*cos(q),sin(q),0,s*x,y,0,deg,1)};
 const gl=a.gl&&a.gl[1]>55&&a.gl[1]<86,back=gl?Math.min(.9,v.dim.L*.14):0,ym=gl?y0+(y1-y0)*.6:ys;
 {const P=[];front(P,'lf',a.lf[1],-1,gl?ym-.2:ys,zf);if(gl)front(P,'lf',0,1,ys,zf);sideP(P,'ls',a.ls[1],w,y0);rear(P,'lr',a.lr[1],-1,ys,zr);plane(P,gl?'gl':'top',0,1,0,0,ym,0);if(gl){const q=P[P.length-1],b=Math.atan2(y1-ym,back+.6);q.cy=cos((90-a.gl[1])*D2R);q.cz=sin((90-a.gl[1])*D2R)}plane(P,'floor',0,-1,0,0,y0,0);G.vol.push({z:'hull',P})}
 {const P=[];front(P,'uf',a.uf[1],1,ym,zf-back);sideP(P,'us',a.us[1],W-.04,ys);rear(P,'ur',a.ur[1],1,ys,zr);plane(P,'top',0,1,0,0,y1,0);plane(P,'floor',0,-1,0,0,ys,0);G.vol.push({z:'hull',P})}
 const u=v.tur;{const P=[],h=u.h,l=u.l/2,x=u.w/2;front(P,'tf',Math.min(a.tf[1],40),1,h*.35,l);P[0].cy=sin(a.tf[1]*D2R);P[0].cz=cos(a.tf[1]*D2R);sideP(P,'ts',a.ts[1],x,h*.2);rear(P,'tr',a.tr[1],1,h*.2,-l-(u.back||0));plane(P,'tt',0,1,0,0,h,0);plane(P,'tt',0,-1,0,0,-.02,0);G.tv={z:'turret',P};G.th=h;G.tw=x;G.tl=l}
 G.man=a.man?{w:x=>x}:null;G.manW=G.tw*(Q.casemate?.35:t.key==='tiger'?.85:t.key==='panther'?.8:u.cast?.5:.6);
 // insides
 const put=(q,i)=>{const h=q.f==='hull',H=q.h,c=new V3(),b=new V3(),crew=CREW[q.k]||q.k==='troops';
  if(h){const wide=Math.abs(q.p[0])>.7&&q.p[1]>.55&&!crew;c.set(-q.p[0]*(wide?W*.92:w*.92),y0+q.p[1]*(y1-y0),q.p[2]*(q.p[2]>0?zf:-zr)*.93);if(H)b.set(H[0]*w,H[1]*(y1-y0),H[2]*(zf-zr)/2)}
  else{c.set(-q.p[0]*G.tw*.9,q.p[1]*G.th,q.p[2]*G.tl*.92);if(H)b.set(H[0]*G.tw,H[1]*G.th,H[2]*G.tl)}
  if(crew)b.set(.23,.43,.24);G.parts.push({i,k:q.k,f:q.f,c,b,n:q.n||0,crew:!!CREW[q.k],small:t.key==='luchs'})};Q.parts.forEach(put);
 {const e=G.parts.find(p=>p.k==='engine');G.wall=e?(e.c.z<0?e.c.z+e.b.z+.08:null):null}
 G.men=G.parts.filter(p=>p.crew).length;G.petrol=Q.fuel==='petrol';return GEO[t.key]=G}
R.geo=geo;
function enter(P,ox,oy,oz,dx,dy,dz){let a=-1e9,b=1e9,q=null;for(let i=0;i<P.length;i++){const p=P[i],k=p.nx*dx+p.ny*dy+p.nz*dz,s=p.d-(p.nx*ox+p.ny*oy+p.nz*oz);if(k>-1e-9&&k<1e-9){if(s<0)return null;continue}const t=s/k;if(k<0){if(t>a){a=t;q=p}}else if(t<b)b=t;if(a>b)return null}return q?{t:a,q,out:b}:null}
const flat=(q,n)=>{const ax=Math.abs(q.nx),az=Math.abs(q.nz);if(q.id==='top'||q.id==='tt'||q.id==='floor'||q.id==='gl')return n.set(0,q.ny<0?-1:1,0);return ax>az?n.set(Math.sign(q.nx),0,0):n.set(0,0,Math.sign(q.nz))};
const spin=(v,a)=>{const c=cos(a),s=sin(a),x=v.x*c+v.z*s;v.z=-v.x*s+v.z*c;v.x=x;return v};
// same answer as units.js tankRay, plus what was struck: plate, mm, true normal rn; for a track also beyond = the armor behind it
R.plates=function(t,px,py,pz,dx,dy,dz,maxT,only){const cx=t.pos.x-px,cy=t.pos.y+1-py,cz=t.pos.z-pz,pr=cx*dx+cy*dy+cz*dz,rr=t.v.dim.L*.75+2;if(pr<-rr||pr>maxT+rr)return null;{const a=cx-dx*pr,b=cy-dy*pr,c=cz-dz*pr;if(a*a+b*b+c*c>rr*rr)return null}
 const c=cos(t.yaw),s=sin(t.yaw),Z=t.Z,G=geo(t),x=(px-t.pos.x)*c-(pz-t.pos.z)*s,z=(px-t.pos.x)*s+(pz-t.pos.z)*c,y=py-t.pos.y,lx=dx*c-dz*s,lz=dx*s+dz*c,ly=dy;
 let best=null,zone='hull',yaw=0;if(only!=='tur')for(const v of G.vol){const h=enter(v.P,x,y,z,lx,ly,lz);if(h&&h.t>=0&&(!best||h.t<best.t))best=h}
 const tx=x,ty=y-Z.turY,tz=z-Z.turZ,ca=cos(t.tur),sa=sin(t.tur),ox=tx*ca-tz*sa,oz=tx*sa+tz*ca,ex=lx*ca-lz*sa,ez=lx*sa+lz*ca;
 if(only!=='hull'){const h=enter(G.tv.P,ox,ty,oz,ex,ly,ez);if(h&&h.t>=0&&(!best||h.t<best.t)){best=h;zone='turret';yaw=t.tur}}
 let tr=null;if(only!=='tur')for(const b of[Z.trL,Z.trR]){const n=new V3(),q=A.rayBox(x,y,z,lx,ly,lz,{x:b.x,y:b.y,z:b.z,hx:b.hx,hy:b.hy,hz:b.hz,c:1,s:0},maxT,n);if(q>=0&&(!tr||q<tr.t))tr={t:q,n}}
 const ld=new V3(lx,ly,lz);let H=null;
 if(best){const q=best.q,n=new V3(),rn=new V3(q.cx,q.cy,q.cz);flat(q,n);let id=q.id,a=G.Q.armor[id],extra=0;const T0=best.t;
  if(zone==='turret'){const hx=ox+ex*T0,hy=ty+ly*T0;if(id==='tf'){const k=clamp(hx/G.tw,-1,1),h=hy/G.th;if(G.Q.armor.man&&Math.abs(hx)<G.manW&&h>.08&&h<.95){id='man';a=G.Q.armor.man;const m=a[1]*D2R;rn.set(0,sin(m),cos(m));if(t.key==='panther'){const e=clamp((h-.52)*2.1,-.94,.94);rn.set(0,e,Math.sqrt(1-e*e))}if(G.Q.armor.rot&&Math.abs(hx)<G.manW*.55)extra=G.Q.armor.rot[0]*MAT.C}
     else if(a[2]==='C')spin(rn,Math.sign(k)*45*k*k*D2R)} // a cast turret curves away towards its edges
   else if(id==='ts'&&a[2]==='C'){const f=(oz+ez*T0)/G.tl;spin(rn,(rn.x>0?-1:1)*35*f*Math.abs(f)*D2R)}
   spin(n,yaw);spin(rn,yaw)}
  if(!a||!a[0])a=[4,0,'R'];if(a[2]==='A'&&!a.k)a.k=1;rn.normalize();
  const sk=zone==='turret'?(id==='ts'||id==='tr')&&G.Q.armor.tsk:(id==='us'||id==='ls')&&G.Q.armor.sk;
  H={t:T0,zone,n,rn,lp:new V3(x+lx*T0,y+ly*T0,z+lz*T0),ld,turYaw:yaw,plate:id,arm:a,extra:extra+(sk?sk[0]*.6:0)}}
 if(tr&&(!H||tr.t<H.t)){const h={t:tr.t,zone:'track',n:tr.n,rn:tr.n.clone(),lp:new V3(x+lx*tr.t,y+ly*tr.t,z+lz*tr.t),ld,turYaw:0,plate:'track',arm:[20,0,'R'],extra:0,beyond:H&&H.t<tr.t+1.6?H:null};H=h}
 return H&&H.t<=maxT?H:null};
// what you see is what you hit: the model says whether and where a shot meets the tank, the plates above say which armor that is. Without a model (a server) the plates alone decide
R.ray=function(t,px,py,pz,dx,dy,dz,maxT){const ax=t.pos.x-px,ay=t.pos.y+1-py,az=t.pos.z-pz,k=ax*dx+ay*dy+az*dz,rr=t.v.dim.L*.75+2;if(k<-rr||k>maxT+rr||ax*ax+ay*ay+az*az-k*k>rr*rr)return null;
 const m=A.tankMesh&&t.mesh&&t.mesh.userData.sh2?A.tankMesh(t,px,py,pz,dx,dy,dz,maxT):undefined;if(m===undefined)return R.plates(t,px,py,pz,dx,dy,dz,maxT);if(m===null)return null;
 const B=9,only=m.part==='hull'?'hull':'tur',x=px+dx*m.t,y=py+dy*m.t,z=pz+dz*m.t;let h=null,c0=t.pos,cs=cos(t.yaw),sn=sin(t.yaw),tz=only==='tur'?t.Z.turZ:clamp((x-c0.x)*sn+(z-c0.z)*cs,-t.v.dim.L*.3,t.v.dim.L*.3),cx=c0.x+sn*tz,cz=c0.z+cs*tz,cy=c0.y+(only==='tur'?t.Z.turY+t.Z.tur.hy*.9:.95);
 // edges that the plates don't reach: the nearest plate a little further in
 for(const f of[1,.9,.75,.5,.1]){h=R.plates(t,cx+(x-cx)*f-dx*B,cy+(y-cy)*f-dy*B,cz+(z-cz)*f-dz*B,dx,dy,dz,B*2,only);if(h)break}if(!h)return null;
 const X=x-c0.x,Z=z-c0.z,lp=new V3(X*cs-Z*sn,y-c0.y,X*sn+Z*cs);if(h.beyond){h.beyond.lp.add(lp).sub(h.lp);h.beyond.t+=m.t-h.t}h.lp=lp;h.t=m.t;return h};
// what the shell has to beat here
function need(h,S){const d=Math.acos(clamp(-(h.ld.x*h.rn.x+h.ld.y*h.rn.y+h.ld.z*h.rn.z)/h.ld.length(),0,1))/D2R,mm=h.arm[0]*MAT[h.arm[2]];return {deg:d,mm:h.arm[0],need:mm*slope(S.kind,d,h.arm[0]/S.cal)+(S.kind==='HEAT'?0:h.extra*slope(S.kind,d,1))}}
R.need=need;
// ---------- the crew and what is broken ----------
function rd(t){if(!t.rd){const G=geo(t);t.rd={out:{},hurt:0,men:G.men,gun:false,cook:0,v0:0}}return t.rd}R.rd=rd;
const live=new Set();
// Kevin, 12-29 22:51Z: a man who is hit only slows the tank, never kills it, and is back after several seconds as if nothing happened
function manOut(t,k){if(R.guest())return false;const r=rd(t);if(r.out[k]||!geo(t).parts.some(p=>p.k===k))return false;seatOut(t,r,k);r.hurt++;live.add(t);return true}
R.tick=function(dt){if(!live.size)return;for(const t of live){const r=t.rd;if(!t.alive||A.tanks.indexOf(t)<0&&t!==A.player){live.delete(t);continue}
  if(r.cook>0&&!R.guest()){r.cook-=dt;if(r.cook<=0){t._forceCook=true;t.hp.hull=0;A.kill(t,r.by);live.delete(t);continue}}
  if(r.gun&&t.hp.turret>0)r.gun=false;let n=0;for(const k in r.out){if((r.out[k]-=dt)<=0)seatBack(t,r,k);else n++}
  if(!n&&!r.cook&&!r.gun)live.delete(t)}};
R.canFire=t=>!R.on||!t.rd||!(t.rd.gun&&t.hp.turret<=0);
// ---------- behind the plate ----------
function boxHit(p,x,y,z,dx,dy,dz){let a=0,b=9;const c=p.c,h=p.b;let q=1/dx,u=(c.x-h.x-x)*q,v=(c.x+h.x-x)*q;if(u>v){const m=u;u=v;v=m}if(u>a)a=u;if(v<b)b=v;if(a>b)return -1;q=1/dy;u=(c.y-h.y-y)*q;v=(c.y+h.y-y)*q;if(u>v){const m=u;u=v;v=m}if(u>a)a=u;if(v<b)b=v;if(a>b)return -1;q=1/dz;u=(c.z-h.z-z)*q;v=(c.z+h.z-z)*q;if(u>v){const m=u;u=v;v=m}if(u>a)a=u;if(v<b)b=v;return a>b?-1:a}
const nz=v=>Math.abs(v)<1e-7?1e-7:v,_h=[];
// all parts along a line from o towards d (tank frame), nearest first
function along(t,G,o,d){_h.length=0;const Z=t.Z,ca=cos(t.tur),sa=sin(t.tur),x=o.x,y=o.y-Z.turY,z=o.z-Z.turZ,a=nz(x*ca-z*sa),b=nz(x*sa+z*ca),e=nz(d.x*ca-d.z*sa),f=nz(d.x*sa+d.z*ca),dx=nz(d.x),dy=nz(d.y),dz=nz(d.z);
 for(const p of G.parts){const q=p.f==='hull'?boxHit(p,o.x,o.y,o.z,dx,dy,dz):boxHit(p,a,y,b,e,dy,f);if(q>=0)_h.push([q,p])}if(_h.length>1)_h.sort((m,n)=>m[0]-n[0]);return _h}
function strike(t,G,p,core,st,S){const r=rd(t),H=t.hp,V=t.v.hp,k=p.k;const n=st.n;let did=false;
 if(p.crew){if(!r.out[k]&&(core||rnd(0,1)<K.crewFrag)){did=manOut(t,k)}}
 else if(k==='ammo'||k==='wet'||k==='mgammo'){const w=k==='wet',c=core?(w?K.wet:k==='mgammo'?.08:K.dry):(w?K.wetFrag:k==='mgammo'?.003:K.dryFrag);if(rnd(0,1)<c*(p.small?.3:1)*st.hot){st.ammo=true;did=true}}
 else if(k==='fuel'||k==='diesel'||k==='aux'){const q=k==='diesel'||!G.petrol&&k==='fuel',c=core?(q?K.diesel:K.petrol):(q?K.dieselFrag:K.petrolFrag);if(rnd(0,1)<c*st.hot){st.fire=true;did=true}else if(core)did=true}
 else if(k==='engine'||k==='engine2'){const loss=core?rnd(.55,1.05):.03;st.eng=(st.eng||0)+loss*(k==='engine2'||G.parts.some(q=>q.k==='engine2')?.6:1);if(core&&rnd(0,1)<(G.petrol?.22:.09)*st.hot)st.fire=true;did=core||loss>.02&&rnd(0,1)<.3}
 else if(k==='trans'){if(core||rnd(0,1)<.02){st.eng=1.2;did=true}}
 else if(k==='breech'){if(core||rnd(0,1)<.03){st.gun=true;did=true}}
 else if(k==='traverse'){if(core||rnd(0,1)<.12){st.trav=true;did=true}}
 else if(core||rnd(0,1)<.25)did=true;
 if(did)n.set(p.i,k);return did}
function inside(t,h,S,ratio,o){const G=geo(t),st={n:new Map(),hot:S.kind==='HEAT'?1.15:S.kind==='MG'?.3:S.filler_g>8?1.25:S.kind==='APDS'||S.kind==='APCR'?.7:1},d=h.ld.clone().normalize(),p=h.lp.clone().addScaledVector(d,.02),rays=[],mg=S.kind==='MG',scab=S.kind==='HESH';
 const turn=S.kind==='HEAT'?0:clamp(.35/ratio,0,.3);d.addScaledVector(h.rn,-turn).normalize();
 // the shell itself: goes through men and light things, spends itself on heavy ones
 let e=scab?0:clamp((ratio-1)*1.6+.45,.35,1.9),end=2.6;if(e>0){let hit;hit=along(t,G,p,d).slice();for(const[q,c]of hit){if(e<=0)break;strike(t,G,c,!mg||rnd(0,1)<.5,st,S);end=q;const w=c.k==='engine'||c.k==='engine2'||c.k==='trans'||c.k==='breech'?.9:c.crew||c.k==='troops'?.12:.35;e-=w}if(e>0)end=Math.max(end+.4,2.2)}
 // fragments: more from thick plate and from a shell with room to spare; a shell with a bursting charge goes off about a meter in
 const cal=S.cal/75,burst=S.filler_g>8&&!mg&&S.kind!=='HEAT',N=o&&o.n?o.n:mg?1:Math.round(clamp((5+h.arm[0]/11+(ratio-1)*9+(scab?18:0))*Math.sqrt(cal)+(burst?8+Math.min(10,S.filler_g/12):0),4,K.maxFrag));
 const bp=p.clone().addScaledVector(d,burst?Math.min(end,rnd(.6,1.3)):0),x=new V3(d.z,0,-d.x).normalize(),y=new V3().crossVectors(d,x),wide=S.kind==='HEAT'?.32:S.kind==='APDS'||S.kind==='APCR'?.42:.62,f=new V3();
 for(let i=0;i<N;i++){const b=burst&&i%5>1,a=rnd(0,6.283),r=b?rnd(0,2.2):Math.sqrt(rnd(0,1))*wide,s=sin(r);f.copy(d).multiplyScalar(cos(r)).addScaledVector(x,s*cos(a)).addScaledVector(y,s*sin(a));const from=b?bp:p;let L=along(t,G,from,f),q=L.length?L[0]:null,far=q?q[0]:rnd(1,2.2);
  if(G.wall!==null&&f.z){const w=(G.wall-from.z)/f.z;if(w>0&&w<far&&from.y+f.y*w<t.Z.turY){far=w;q=null}}
  if(q)strike(t,G,q[1],false,st,S);if(rays.length<K.maxFrag)rays.push([from.x,from.y,from.z,from.x+f.x*far,from.y+f.y*far,from.z+f.z*far])}
 st.wear=(mg?.012:K.wear*Math.pow(S.cal/75,S.cal<75?1.3:.7)*rnd(.75,1.25)*clamp(.8+(ratio-1)*.2,.8,1.15));st.rays=rays;st.path=[p.clone(),p.clone().addScaledVector(d,end)];st.burst=burst?bp:null;return st}
// turns what broke into the health pools, flags and fires the rest of the game knows
function settle(t,st,by){if(R.guest())return {dmg:0,L:[]};const r=rd(t),H=t.hp,V=t.v.hp,h0={...H},L=[];r.by=by;t.lastHitBy=by;if(!t.alive)return {dmg:0,L};
 const men=[...st.n.values()].filter(k=>CREW[k]).map(k=>PN[k]);
 if(st.eng){H.engine=Math.max(0,H.engine-V.engine*st.eng);if(H.engine<=0)t.immobile=true}
 if(st.gun||st.trav){if(st.gun)r.gun=true;H.turret=Math.max(0,H.turret-V.turret*(st.gun?1:.7));if(st.trav||H.turret<=0){t.turretOut=true;H.turret=0}live.add(t)}
 if(st.track){H.track=0;t.immobile=true}
 if(st.wear)H.hull=Math.max(0,H.hull-V.hull*st.wear);
 let how='';
 if(st.ammo){if(rnd(0,1)<K.boom){how='ammo';t._forceCook=true;H.hull=0;A.kill(t,by)}else{if(!r.cook)r.cook=rnd(K.burn[0],K.burn[1]);live.add(t);if(!t.engineFire)t.startFire(by);L.push('Ammunition burning')}}
 if(t.alive&&H.hull<=0){how='hull';A.kill(t,by)}
 if(t.alive&&st.fire&&!t.engineFire){t.startFire(by);if(!st.ammo)L.push('Fuel on fire')}
 if(st.gun)L.push('Gun out');if(st.trav&&!st.gun)L.push('Turret stuck');if(st.track)L.push('Track broken');if(st.eng&&H.engine<=0)L.push([...st.n.values()].includes('trans')?'Gearbox smashed':'Engine dead');else if(st.eng>.2)L.push('Engine damaged');
 if(men.length)L.push((men.length>1?men.slice(0,-1).join(', ')+' and '+men[men.length-1]:men[0]).replace(/^./,c=>c.toUpperCase())+` hit, back in ${K.back} s`);
 return {dmg:Math.max(1,Math.round(['hull','turret','engine','track'].reduce((s,z)=>s+Math.max(0,h0[z]-H[z]),0))),L,how}}
const worldN=(t,n)=>spin(n.clone(),t.yaw).normalize(),face=n=>n.y>.5?1:n.z>.5?0:n.z<-.5?3:n.x>0?2:1;
function flatFace(h){const n=h.n.clone();if(h.zone==='turret'&&h.turYaw)spin(n,-h.turYaw);return face(n)}
// ---------- one hit ----------
R.hit=function(s,t,h0,hp){const T0=performance.now();try{return hit(s,t,h0,hp)}finally{R.ms+=performance.now()-T0;R.seen++}};
function hit(s,t,h0,hp){const own=s.owner,rocket=s.type==='ROCKET',mg=s.type==='MG',me=own.isPlayer,he=s.type==='HE',G=geo(t),X=window.SFX,AD=A.dmg;let h=h0,S=R.shellOf(s);if(h.plate===undefined)return; // struck before the switch was flipped
 const dist=s.o0?s.o0.distanceTo(hp):own.pos.distanceTo(hp),dv=D.vehicles[own.key],kg=he||!S?(s.demo?12.7:s.rkt?1.95:dv&&dv.he_kg||Math.pow(s.cal/75,2.6)*.67):0;
 const F=['Front','Left','Right','Rear'][flatFace(h)],rep={shooter:own,target:t,zone:h.zone,face:AD.FACES?AD.FACES[flatFace(h)]:F,res:0,dmg:0,pen:false,kind:'',type:s.type,shell:s,hp0:{...t.hp},at:hp.clone(),dist:Math.round(dist),base:0,ob:0,cls:'',need:''};
 const view={key:t.key,v:t.v,tur:t.tur,ld:h.ld.clone(),lp:h.lp.clone(),rays:[],parts:new Map(),t:0};
 const finish=(big,small,good)=>{rep.real={big,small,good,ammo:s.alt&&S?S.kind==='APCR'&&own.team==='US'?'HVAP':S.kind:''};view.big=big;view.small=small;view.good=good;view.name=t.v.name;if(!mg){A.report(rep);if(!R.guest()){if((me||t.isPlayer)&&R.show)R.show(view,t.isPlayer);if(R.tell)R.tell(view,own,t)}}};
 const drop=(st,o)=>{const q=settle(t,st,own);rep.dmg=q.dmg;rep.pen=true;rep.how=q.how;rep.fire=t.engineFire;view.rays=st.rays||[];view.path=st.path;view.burst=st.burst;view.parts=st.n;view.dead=!t.alive;view.how=q.how;return q};
 // high explosive: breaks tracks and thin plate, scars the rest
 if(kg&&!rocket&&!mg){s.alive=false;const lim=K.heMm*Math.sqrt(kg),pl=h.plate==='track'&&h.beyond?h.beyond:h,mm=pl.arm[0]*MAT[pl.arm[2]],st={n:new Map(),hot:1},track=h.zone==='track'||h.lp.y<.95&&kg>.5&&rnd(0,1)<.5;rep.kind='HE burst, no damage';let big='NO PENETRATION',small='',q=null;
  if(lim>=mm&&pl.plate!=='track'){const S2={kind:'HE',cal:s.cal,filler_g:0},I=inside(t,pl,S2,clamp(lim/mm,1,2.2),{n:Math.round(clamp(8+kg*6,8,K.maxFrag))});if(track)I.track=true;if(kg>4)for(const p of G.parts)if(p.crew&&rnd(0,1)<.5&&manOut(t,p.k))I.n.set(p.i,p.k);q=drop(I);rep.kind='HE hit';big='BLOWN IN'}
  else if(track){st.track=true;q=drop(st);rep.kind='HE hit';rep.zone='track';big='TRACK BROKEN'}
  AD.addMark(t,h,hp,'he',s.v);AD.explode(s,hp);if(X)X.heBurst(hp,.8);
  small=q?q.L.join(' · '):`High explosive opens about ${Math.round(lim)} mm here, the ${NAME[pl.plate]||'track'} has ${Math.round(pl.arm[0])}.`;return finish(t.alive||!q?big:dead(q),small,!!q)}
 if(!S){s.alive=false;return}
 let pen=penAt(S,dist)*(R.guest()?1:1+(rnd(-1,1)+rnd(-1,1))*.5*2*K.scatter);if(s.rico)pen*=s.ricoK||.4;let track=false;
 if(h.zone==='track'){if(!mg){track=true;pen-=S.kind==='HEAT'?30:22}if(!h.beyond||pen<=0||mg){if(mg)return;s.alive=false;const q=drop({n:new Map(),track:true});rep.kind='track hit';if(X){X.trackHit(hp);if(me)X.own('pen',hp)}A.burst('spark',hp.x,hp.y,hp.z);AD.addMark(t,h,hp,'track',s.v);return finish('TRACK BROKEN',q.L.filter(x=>x!=='Track broken').join(' · '),true)}h=h.beyond}
 const w=need(h,S),bad=skips(S,w.deg,h.arm[0],false),through=!bad&&pen>=w.need;
 rep.ob=Math.round(w.deg);rep.zone=h.zone==='hull'&&G.wall!==null&&h.lp.z<G.wall?'engine':h.zone;const pn=NAME[h.plate]||h.plate;let sum=`${pn[0].toUpperCase()+pn.slice(1)}: ${Math.round(h.arm[0])} mm at ${Math.round(w.deg)}° counts as ${Math.round(w.need)}, the ${rocket?'rocket':'shell'} makes ${Math.max(0,Math.round(pen))}.`;if(bad&&pen>=w.need)sum+=S.kind==='HEAT'?' Too flat: the fuze did not catch.':' Too flat an angle, it skipped off.';rep.sum=sum;view.lp=h.lp.clone();view.sum=sum;
 if(through){if(!(mg&&s.bul))s.alive=false;const st=inside(t,h,S,pen/Math.max(1,w.need));if(track)st.track=true;if(rep.zone==='engine'&&!mg)st.eng=(st.eng||0)+.12;const q=drop(st);rep.kind='penetration';
  if(mg){t.barT=3;return}
  A.burst('pen',hp.x,hp.y,hp.z);if(X){X.pen(hp);if(me)X.own('pen',hp)}AD.addMark(t,h,hp,'pen',s.v);if(t.rider&&rnd(0,1)<window.PH.riderPenKill)A.killInf(t.rider,own,'shell');
  return finish(t.alive?`THROUGH · ${pn}`:dead(q),q.L.join(' · ')||(t.alive?'Nothing vital hit':''),true)}
 if(mg)return;let q=null;if(track)q=drop({n:new Map(),track:true});
 if(S.kind==='HEAT'||S.kind==='HESH'){s.alive=false;AD.addMark(t,h,hp,'he',s.v);A.burst('spark',hp.x,hp.y,hp.z);if(S.kind==='HESH')AD.explode(s,hp);if(X){X.ping(hp);if(me)X.own('ric',hp)}rep.kind=q?'track hit':'no pen'}
 else{AD.addMark(t,h,hp,'rico',s.v);const wn=worldN(t,h.rn),glance=bad||skips(S,w.deg,h.arm[0],true);rep.kind=q?'track hit':glance?'ricochet (angle)':'no pen';
  if(glance){const d=s.v.dot(wn);const v0=s.v.length();s.v.addScaledVector(wn,-1.35*d).multiplyScalar(.85);const L=s.v.length();s.ricoK=Math.pow(L/v0,1.43)*.6;s.v.x+=rnd(-1,1)*.12*L;s.v.y+=rnd(-.3,.6)*.12*L;s.v.z+=rnd(-1,1)*.12*L;s.rico=true;s.p.copy(hp).addScaledVector(wn,.12);view.off=h.ld.clone().normalize();view.off.addScaledVector(h.rn,-1.35*view.off.dot(h.rn)).normalize();if(A.sparkFan)A.sparkFan(hp,s.v,26);if(X)X.ricochet(hp,s.cal>=75,s,me)}else{s.alive=false;if(X)X.ping(hp)}
  A.burst('spark',hp.x,hp.y,hp.z);if(X&&me)X.own('ric',hp)}
 finish(q?'TRACK BROKEN':rep.kind==='no pen'?`STOPPED · ${pn}`:`BOUNCED · ${pn}`,sum,!!q)}
const dead=q=>q.how==='ammo'?'AMMUNITION EXPLODED':'DESTROYED';
// ---------- for the aim line and the computer's gunners ----------
R.aim=function(t,h,p){let S=p.foot?(p.cur==='rocket'?D.shells[D.infantry[p.kit.key]]:null):D.vehicles[p.key]&&D.shells[R.useAlt(p)?D.vehicles[p.key].alt:D.vehicles[p.key].ap];if(!S||h.plate===undefined)return '';const m=Math.round(t.pos.distanceTo(p.pos));if(!p.foot&&p.ammo==='HE')return `${t.v.name} · ${m} m<br><b>High explosive</b>`;let pen=penAt(S,m),q=h;if(h.plate==='track'&&h.beyond){q=h.beyond;pen-=22}const w=need(q,S),k=pen/w.need;let tip='';if(!p.foot&&k<.95&&R.altLeft(p)&&!R.useAlt(p)){const S2=D.shells[D.vehicles[p.key].alt],k2=penAt(S2,m)/need(q,S2).need;if(k2>.97)tip=`<br><b class="ok">${R.altName(p)} would get through${A.altKey&&A.altKey()?' · press '+A.altKey()+' to load it':''}</b>`}
 return `${t.v.name} · ${m} m<br><b class="${k>1.06?'ok':'no'}"${k>.94&&k<=1.06?' style="color:#ffc53d"':''}>${(NAME[q.plate]||'tracks').toUpperCase()} · ${Math.round(q.arm[0])} mm at ${Math.round(w.deg)}° counts as ${Math.round(w.need)} · yours ${Math.round(pen)}</b>${tip}`};
R.can=function(t,o,f){const v=D.vehicles[t.key],S0=v&&v.ap&&D.shells[v.ap];if(!S0)return true;const a=geo(o).Q.armor,m=t.pos.distanceTo(o.pos),L=f===0?['uf','lf','tf']:f===3?['ur','lr','tr']:['us','ls','ts'],n=S=>{const pen=penAt(S,m);return L.filter(k=>pen>a[k][0]*MAT[a[k][2]]*slope(S.kind,a[k][1],a[k][0]/S.cal)*1.05).length},x=n(S0);
 if(!R.altLeft(t))return x>0;const y=n(D.shells[v.alt]);if(t.bot)t.altOn=y>x;return x>0||y>0};
// ---------- hooks that need no edit elsewhere ----------
const TP=A.Tank.prototype,cf=TP.canFireMain,fm=TP.fireMain;TP.canFireMain=function(){return cf.call(this)&&R.canFire(this)};
TP.fireMain=function(){const alt=R.on&&this.ammo==='AP'&&R.useAlt(this),n0=A.shells.length,ok=fm.apply(this,arguments);if(ok&&alt){this.altN--;for(let i=Math.max(0,n0-1);i<A.shells.length;i++){const q=A.shells[i];if(q.owner===this&&q.type==='AP'&&q.t===0)q.alt=1}}if(ok&&R.on&&this.rd&&(this.rd.out.loader||this.rd.out.gunner))this.reloadT*=K.load;return ok};
{const st=A.step;A.step=function(dt){const r=st.apply(this,arguments);if(R.on)R.tick(dt);return r}}
if(A.cook){const p=A.cook.pick;A.cook.pick=t=>t._quiet?'':p(t)}
if(A.hits){const x=A.hits.text,n=A.hits.note,m=A.hits.mine;A.hits.text=(r,mine)=>r.real?[(mine?'YOU WERE HIT · ':'')+r.real.big,R.show&&!A.HEADLESS?'':r.real.small,r.real.good?'good':'bad']:x(r,mine);A.hits.note=r=>r.real?undefined:n(r);A.hits.mine=r=>r.real?undefined:m(r)}
R.wrapFoot=function(){if(!A.rocketAt||A.rocketAt.real)return;const f=A.rocketAt;A.rocketAt=function(s,best,hp){const o=s.owner,t=best.tank;if(!R.on||best.kind!=='tank'||!o||o.fly||!t.alive||best.hit.plate===undefined||!A.range&&A.inSpawn(t))return f.apply(this,arguments);
  s.alive=false;s.p.copy(hp);if(o.boomNear)o.boomNear(hp,3.2,'your own rocket');A.fx('flash',hp.x,hp.y,hp.z,0,0,0,.1,1.6);if(window.SFX)SFX.heBurst(hp,.55);t.rockT=A.time;o.firedT=A.time;if(t.cdr)t.cdr.scare=A.time;A.shotAt(t);const h0=t.hp.hull;R.hit(s,t,best.hit,hp);if(o.mark)o.mark(t.alive?t.hp.hull<h0?1:0:2)};A.rocketAt.real=1;R.wrapFoot=()=>{}};R.wrapFoot();
if(A.loadFoot){const l0=A.loadFoot;A.loadFoot=function(){return l0.apply(this,arguments).then(ok=>{R.wrapFoot();return ok})}} // matches too, not only the range
})(window.AH);
