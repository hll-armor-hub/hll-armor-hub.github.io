// Rifles and machine guns in first person: numbers, models with real iron sights, recoil, reloads and where each bullet lands on a man.
// Adds to A.Soldier (infantry.js) and loads right after it. The gun is always slot 1; what it does to the player's enemies is A.bulletMan.
(function(A){
const T=window.THREE,D2R=Math.PI/180,clamp=A.clamp,V3=T.Vector3,{tube,box,arm,mat}=A.footKit,S=A.Soldier.prototype;
const ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
// Damage against a man with 100 health: head, body, legs. Rates, magazines and reload types are the real guns'; damage and recoil are tuning.
const RIFLE=[300,120,60],AUTO=[220,55,36],HEAVY=[250,72,45];
// rise: degrees the aim climbs per shot; hip: spread from the hip in degrees; cone: spread while aiming; mob: speed with it in hand
const base={rise:0.9,hipS:1.5,cone:0.01,fov:44,adsIn:0.17,aimV:2.9,mob:1,sway:0.2,kick:2.4,back:7,res:80,hipAt:[0.13,-0.155,-0.3]};
const mgun={auto:1,mg:1,dmg:HEAVY,rise:0.36,hipS:2.6,cone:0.08,fov:48,adsIn:0.24,aimV:1.9,mob:0.88,sway:0.3,kick:1.5,back:6,trace:3,hipAt:[0.15,-0.175,-0.3]};
const GUNS=A.GUNS={
 garand:{name:'M1 Garand',mag:8,gap:0.135,reload:2.1,dmg:RIFLE,ping:1,shape:'garand'},
 carbine:{name:'M1 Carbine',mag:15,gap:0.115,reload:2.2,dmg:[210,78,42],rise:0.6,kick:1.6,cone:0.015,res:120,adsIn:0.14,mob:1.04,shape:'garand'},
 bar:{...mgun,name:'BAR',sk:'bar',mag:20,gap:0.11,reload:2.6,rise:0.5,cone:0.05,mob:0.92,res:200,shape:'garand'},
 // submachine guns (kind 'smg'): pistol rounds, so weaker hits than a rifle, but fast and handy
 thompson:{name:'Thompson M1A1',mag:30,gap:0.086,auto:1,reload:2.3,dmg:[200,54,36],rise:0.46,hipS:1.3,cone:0.07,kick:1.3,res:180,adsIn:0.15,mob:1.02,trace:0,snd1:'thompson',shape:'m16'},
 mp40:{name:'MP 40',mag:32,gap:0.12,auto:1,reload:2.9,dmg:[185,50,33],rise:0.34,hipS:1.2,cone:0.06,kick:1.0,res:192,adsIn:0.15,mob:1.04,trace:0,snd1:'mp40',shape:'m16'},
 kar98:{name:'Karabiner 98k',mag:5,gap:1.05,bolt:1,reload:2.9,dmg:RIFLE,rise:1.5,kick:3,res:60,shape:'kar98'},
 enfield:{name:'Lee-Enfield',mag:10,gap:0.82,bolt:1,clip:5,reload:3.1,dmg:RIFLE,rise:1.4,kick:2.9,res:60,shape:'enfield'},
 mosin:{name:'Mosin-Nagant',mag:5,gap:1.05,bolt:1,reload:2.9,dmg:RIFLE,rise:1.5,kick:3,res:60,shape:'mosin'},
 m16:{name:'M16A1',mag:20,gap:0.08,auto:1,reload:2.1,dmg:AUTO,rise:0.42,cone:0.035,kick:1.3,res:180,trace:0,shape:'m16'},
 ak:{name:'Type 56',mag:30,gap:0.1,auto:1,reload:2.4,dmg:AUTO,rise:0.55,cone:0.05,kick:1.7,res:180,trace:0,shape:'ak'},
 m1919:{...mgun,name:'M1919A6',sk:'m1919',mag:100,gap:0.12,reload:4.6,res:300,shape:'m1919'},
 mg42:{...mgun,name:'MG 42',mag:50,gap:0.05,reload:3.8,rise:0.27,cone:0.15,dmg:[220,55,36],res:300,snd:'mg42',shape:'mg42'},
 bren:{...mgun,name:'Bren',mag:30,gap:0.12,reload:3,cone:0.05,res:240,shape:'bren'},
 dp:{...mgun,name:'DP-27',mag:47,gap:0.11,reload:3.6,res:235,shape:'dp'},
 m60:{...mgun,name:'M60',mag:100,gap:0.109,reload:4.6,res:300,snd:'m60_loop',shape:'m60'},
 rpd:{...mgun,name:'RPD',mag:100,gap:0.092,reload:4.4,res:300,shape:'rpd'},
 arisaka:{name:'Arisaka Type 99',mag:5,gap:1.05,bolt:1,reload:2.9,dmg:RIFLE,rise:1.4,kick:2.8,res:60,shape:'kar98'}, // Iwo Jima; the first-person models are the closest ones we have
 type99:{...mgun,name:'Type 99 LMG',mag:30,gap:0.08,reload:3,cone:0.06,res:240,shape:'bren'},
 // Australian (allies:'AUS', anzac.js). Shapes reuse existing first-person models until real ones are made: PLACEHOLDER looks.
 slr:{name:'L1A1 SLR',mag:20,gap:0.16,reload:2.5,dmg:RIFLE,rise:1.1,kick:2.8,res:100,ping:0,shape:'garand'}, // semi-auto 7.62 mm; gap/res PLACEHOLDER
 f1:{name:'F1 SMG',mag:34,gap:0.1,auto:1,reload:2.2,dmg:[180,45,30],rise:0.4,cone:0.06,kick:1.1,res:170,trace:0,shape:'m16'}}; // 9 mm, ~600 rpm; dmg PLACEHOLDER
for(const k in GUNS)GUNS[k]=Object.assign({},base,GUNS[k],{key:k});
// what this side carries: kind is 'rifle' or 'mg'
A.gunFor=function(team,kind,era,allies){if(kind==='smg'&&era!=='vn'){if(team==='GER'?A.axis!=='JPN':allies!=='UK'&&allies!=='SOV')return GUNS[team==='GER'?'mp40':'thompson']}const mg=kind==='mg'||kind==='bar';if(era!=='vn'&&team!=='GER'&&allies!=='UK'&&allies!=='SOV'&&(kind==='carbine'||kind==='bar'))return GUNS[kind];if(era==='vn'&&team==='US'&&allies==='AUS')return GUNS[mg?'m60':kind==='smg'?'f1':'slr']; // Australians: SLR, F1 for 'smg', the M60 as section gun
 if(era==='vn')return GUNS[team==='US'?(mg?'m60':'m16'):(mg?'rpd':'ak')];if(team==='GER')return A.axis==='JPN'?GUNS[mg?'type99':'arisaka']:GUNS[mg?'mg42':'kar98'];
 return GUNS[allies==='UK'?(mg?'bren':'enfield'):allies==='SOV'?(mg?'dp':'mosin'):(mg?'m1919':'garand')]};

// ---------- firing ----------
S.gunInit=function(){const G=this.gun;this.gMag=G.mag;this.gRes=G.res;this.gT=0;this.gQ=0;this.gRl=0;this.gRlM=G.reload;this.gHeat=0;this.gN=0;this.gBolt=0;this.rcT=0;this.rcS=0;this.fl=0;this.man={team:this.team,own:1,clip:0,gk:G.snd1,np:!G.ping};(A.gunBuild||buildGun)(this)};
S.gunTrigger=function(){if(this.gMag<=0){if(this.gRl<=0){if(window.SFX)SFX.click();if(this.gRes>0)this.gunReload();else this.say('No ammunition left: restock on a point your side holds','bad')}return}
 if(this.gRl>0&&this.gMag>0&&this.gRl<this.gRlM*0.75)this.gRl=0; // a press breaks off a reload while rounds are left
 this.gQ=this.gun.bolt?0.45:0.2};
S.gunReload=function(){const G=this.gun;if(!this.alive||this.gRl>0||this.gMag>=G.mag||(this.gRes<=0&&!this.rng)||this.swT>0||this.cur!=='gun')return;this.gRl=this.gRlM=G.reload*(this.gMag>0||G.bolt?0.9:1);this.gQ=0;if(window.SFX&&!A.gunBuild)SFX.clip('inf_reload',this.eyePos(),0.9,30,clamp(3.6/G.reload,0.85,1.5))};
S.gunSpread=function(){const G=this.gun,a=ease(this.ads),mv=clamp(this.speed/4.6,0,1.4),h=G.hipS*(this.crouched&&this.ground?0.62:1)*(1+mv*0.55)*(this.ground?1:1.9)+this.gHeat*(G.mg?1.1:1.5);return (h*(1-a)+(G.cone*(this.crouched?0.55:1)*(1+mv)+this.gHeat*(G.mg?0.12:0.05))*a)*D2R};
S.gunTick=function(dt){const G=this.gun;this.gT-=dt;this.gQ-=dt;if(this.gT<-0.05)this.gT=-0.05;this.gBolt=Math.max(0,this.gBolt-dt);this.fl=Math.max(0,this.fl-dt);
 this.gHeat=Math.max(0,this.gHeat-dt*(this.gT>-0.04?0.8:3.2));
 // recoil: the aim climbs at once and settles back by itself; pulling the mouse down takes it out for good
 if(this.gT<=(G.auto&&!this.fmOne?-0.04:(this.fmGap||G.gap)-0.07))this.rcT*=Math.exp(-G.back*dt);this.rcP+=(this.rcT-this.rcP)*(1-Math.exp(-34*dt));this.rcS*=Math.exp(-9*dt);this.rcY+=(this.rcS-this.rcY)*(1-Math.exp(-34*dt));
 if(this.cur!=='gun')return;
 if(this.gRl>0){this.gRl-=dt;if(this.gRl<=0){this.gRl=0;const n=this.rng?G.mag-this.gMag:Math.min(G.mag-this.gMag,this.gRes);this.gMag+=n;if(!this.rng)this.gRes-=n;this.fresh=0.2;if(window.SFX&&!A.gunBuild)SFX.click()}return}
 if(this.swT>0||this.plant)return;const want=G.auto&&!this.fmOne&&this.inp.fire||this.gQ>0;
 if(this.gMag<=0){if(this.gT<-0.04&&(this.gRes>0||this.rng)&&(this.gE=(this.gE||0)+dt)>0.28){this.gE=0;this.gunReload()}return}
 if(!want||this.spr>0.3)return;for(let n=0;n<3&&this.gT<=0&&this.gMag>0;n++){this.gT+=this.fmGap||G.gap;this.shoot();if(!G.auto||this.fmOne){this.gQ=0;break}}};
const _r=new V3(),_u=new V3();
S.shoot=function(){const G=this.gun,d=this.dir(new V3()),sp=this.gunSpread();this.gMag--;this.gN++;this.gE=0;
 if(sp>0){const K=this.gMag+this.gRes*7,h=q=>{const v=Math.sin(q)*43758.5453;return v-Math.floor(v)},a=h(K*12.9898+78.233)*6.283,r=Math.sqrt(h(K*39.346+11.135))*Math.tan(sp);_r.set(-Math.cos(this.yaw),0,Math.sin(this.yaw));_u.crossVectors(_r,d).normalize();d.addScaledVector(_r,Math.cos(a)*r).addScaledVector(_u,Math.sin(a)*r).normalize()}
 const e=this.eyePos(new V3()),s=A.spawnShell(this,e.clone().addScaledVector(d,0.05),d.clone().multiplyScalar(820),'MG',8);s.bul=G;if(!(G.trace&&this.gN%G.trace===0))s.dim=1;
 // a tracer starts at the muzzle, not between the eyes
 const mz=e.clone().addScaledVector(d,1).addScaledVector(_r.set(-Math.cos(this.yaw),0,Math.sin(this.yaw)),0.14*(1-this.ads));mz.y-=0.09;s.org=mz.clone();
 const k=(this.crouched?0.68:1)*(1-0.22*ease(this.ads)),cap=(G.mg?3.4:4.5)*D2R;this.rcT=Math.min(cap,this.rcT+G.rise*D2R*k*A.rand(0.85,1.15));this.rcS=clamp(this.rcS+A.rand(-1,1)*G.rise*D2R*0.42*k,-1.2*D2R,1.2*D2R);
 this.kickV+=G.kick*(G.auto?0.8:1);this.punch+=G.rise*D2R*0.16;this.gHeat=Math.min(1,this.gHeat+(G.mg?0.1:G.auto?0.12:0.35));this.fl=0.035;if(G.bolt)this.gBolt=G.gap*0.8;A.shake=Math.max(A.shake||0,G.bolt?0.07:0.045);
 A.engageFoot&&A.engageFoot(this);if(A.onMuzzle)A.onMuzzle(mz,G.mg?16:13);if(this.gN%(G.auto?4:1)===0)A.fx('smoke',mz.x+d.x*0.4,mz.y,mz.z+d.z*0.4,d.x*2,0.5,d.z*2,0.5,0.06,0.5);
 if(window.SFX){if(G.snd)SFX.handMg(e,G.snd);else if(G.mg)SFX.mg(e,true,'foot',G.sk);else{if(G.ping)this.man.clip=this.gMag===0?7:0;SFX.rifle(e,this.man)}if(!G.bolt)SFX.casing(e)}
 if(A.onPlayerFire)A.onPlayerFire()};
// ---------- where a bullet meets a man ----------
// q stands, kneels or lies; returns {t,z}: distance along the segment and 0 head, 1 body, 2 legs. Slightly generous, so what looks like a hit is one
const cap=(p0,d,len,ax,ay,az,bx,by,bz,r)=>{ // the segment p0 + d*len against a capsule a-b: distance along d of the closest approach within r, or -1
 const ux=bx-ax,uy=by-ay,uz=bz-az,wx=p0.x-ax,wy=p0.y-ay,wz=p0.z-az,b=d.x*ux+d.y*uy+d.z*uz,c=ux*ux+uy*uy+uz*uz,e=d.x*wx+d.y*wy+d.z*wz,f=ux*wx+uy*wy+uz*wz,D=c-b*b;
 let s=D>1e-6?clamp((f-b*e)/D,0,1):0;let t=clamp(s*b-e,0,len);s=c>0?clamp((f+b*t)/c,0,1):0;const x=wx+d.x*t-ux*s,y=wy+d.y*t-uy*s,z=wz+d.z*t-uz*s;return x*x+y*y+z*z<r*r?t:-1};
A.manHit=function(q,p0,d,len){const dx=q.x-p0.x,dz=q.z-p0.z,a=dx*d.x+dz*d.z;if(a<-3||a>len+3)return null;let best=null,chin=q.foot?q.pos.y+q.eye-0.1:1e9;const put=(t,z)=>{if(t>=0&&(!best||t<best.t-(best.face?0.3:0)))best={t,z,face:z===0&&p0.y+d.y*t>chin}};
 if(q.foot){const h=q.eye,y=q.pos.y;put(cap(p0,d,len,q.x,y+h+0.02,q.z,q.x,y+h+0.05,q.z,0.17),0);put(cap(p0,d,len,q.x,y+h*0.52,q.z,q.x,y+h-0.32,q.z,0.27),1);put(cap(p0,d,len,q.x,y+0.1,q.z,q.x,y+h*0.5,q.z,0.2),2);return best}
 if(q.ride){put(cap(p0,d,len,q.x,q.y+0.5,q.z,q.x,q.y+1.5,q.z,0.32),1);return best}
 const st=A.gait?A.gait.st(q):q.engT>0&&!q.cov?q.stance:0,fx=Math.sin(q.yaw),fz=Math.cos(q.yaw),y=q.y;
 if(st===2){const at=l=>[q.x+fx*l,y+0.24+l*0.07,q.z+fz*l];put(cap(p0,d,len,...at(1.68),...at(1.8),0.22),0);put(cap(p0,d,len,...at(0.95),...at(1.5),0.3),1);put(cap(p0,d,len,...at(0.1),...at(0.9),0.2),2);return best}
 const k=st===1?0.76:1.1;chin=y+1.5*k;put(cap(p0,d,len,q.x,y+1.58*k,q.z,q.x,y+1.72*k,q.z,0.19),0);put(cap(p0,d,len,q.x,y+0.95*k,q.z,q.x,y+1.36*k,q.z,0.31),1);put(cap(p0,d,len,q.x,y+0.1,q.z,q.x,y+0.85*k,q.z,0.22),2);return best};
// the player's bullet in a soldier. One of your own: a plain hit mark, no kill sound and no mark on the gun
A.bulletMan=function(s,q,z,hp,d){const me=s.owner,G=s.bul,k=clamp(1.15-s.p.distanceTo(s.org0||s.org)/900,0.6,1);q.hurt=(q.hurt||0)+G.dmg[z]*k;const kind=G.mg?'MG':'rifle';
 if(q.hurt>=(q.med?A.MEDIC.life:100)){A.killInf(q,me,kind);A.hsGun={gun:G,z};if(A.wound)A.wound(q,kind,hp,d,0);A.hsGun=null;const own=q.team===me.team;me.mark(own?1:z===0?3:2);if(window.SFX)SFX.hitTick(own?1:z===0?3:2,s.p.distanceTo(s.org0||s.org))}
 else{me.mark(1);if(window.SFX)SFX.hitTick(z===0?3:1,s.p.distanceTo(s.org0||s.org));for(let i=0;i<3;i++)A.fx('blood',hp.x,hp.y,hp.z,d.x*2+A.rand(-1,1),A.rand(0.2,1.4),d.z*2+A.rand(-1,1),0.5,0.07,0,7);if(A.footSeen&&q.team!==me.team)A.footSeen(q,true)}};

// ---------- the crosshair ----------
S.gunCross=function(c,x,y,line,px){if(this.ads>=0.55||this.spr>=0.6||this.gRl>0)return;const u=Math.max(1,innerHeight/800),g=px(this.gunSpread())+2,l=(this.gun.mg?14:11)*u,o=1-this.ads/0.55;c.globalAlpha=o;const col=this.onFriend&&!this.gun.scope?'#7dff8a':'#fff';line(x-g-l,y,x-g,y,2.5*u,col);line(x+g,y,x+g+l,y,2.5*u,col);line(x,y+g,x,y+g+l,2.5*u,col);if(this.gun.mg)line(x,y-g-l,x,y-g,2.5*u,col);c.globalAlpha=1};
// ---------- the hands: reload, bolt and flash ----------
S.gunPose=function(h,rl){const G=this.gun,n=h.gun;let x=0,y=0,z=0,rx=0,ry=0,rz=0;
 if(n.flash){n.flash.visible=this.fl>0;if(this.fl>0&&n.fN!==this.gN){n.fN=this.gN;n.flash.rotation.z=Math.random()*6.283;n.flash.scale.setScalar(A.rand(0.7,1.25)*(G.mg?1.2:1))}}
 let lx=0,ly=0,lz=0,bolt=0,lift=0;
 if(rl>=0){const e=ease(rl/0.16)*(1-ease((rl-0.84)/0.16)),m=ease((rl-0.18)/0.2),q=ease((rl-0.48)/0.22);y-=0.055*e;x-=0.035*e;rx+=0.3*e;rz+=0.42*e;ry+=0.12*e;
  if(n.mag){const o=m*(1-q);n.mag.position.y=n.my-0.34*o;n.mag.visible=!(o>0.97);n.mag.rotation.x=-0.5*o}lx=0.03*e;ly=(-0.05-0.2*m*(1-q))*e;lz=(n.lm||0.12)*e;
  if(rl>0.7&&rl<0.86){const b=Math.sin(Math.PI*(rl-0.7)/0.16);bolt=b;rz-=0.1*b}if(!n.mag&&rl>0.2&&rl<0.7){bolt=1;y-=0.012*Math.abs(Math.sin((rl-0.2)*25))}}
 else{if(n.mag){n.mag.position.y=n.my;n.mag.visible=true;n.mag.rotation.x=0}
  if(this.gBolt>0){const k=1-this.gBolt/(G.gap*0.8),b=k<0.18?0:Math.sin(Math.PI*clamp((k-0.18)/0.82,0,1));bolt=Math.min(1,b*1.25);lift=b;const f=1-0.45*this.ads;y-=0.03*b*f;rz+=0.17*b*f;rx+=0.07*b*f;x-=0.008*b*f}else if(!G.bolt&&this.fl>0)bolt=0.8}
 if(n.bolt){n.bolt.position.z=n.bz+0.085*bolt;if(G.bolt)n.bolt.rotation.z=1.1*Math.min(1,lift*2.5)}
 if(n.R){n.R.position.x=n.rx+(G.bolt?0.03*lift:0);n.R.position.y=n.ry+(G.bolt?0.055*lift:0);n.R.position.z=n.rz+(G.bolt?0.05*lift:0)}
 if(n.Lh){n.Lh.position.x=n.lx+lx;n.Lh.position.y=n.ly+ly;n.Lh.position.z=n.lz+lz}
 return [x,y,z,rx,ry,rz]};
// ---------- models: x right, y up, -z forward; the trigger hand sits at the origin ----------
const WOOD=0x6d4a2c,DARKW=0x553620,STEEL=0x35383a,BLACK=0x222426,PARK=0x3c4038;
function ring(g,r,t,x,y,z,c){const m=new T.Mesh(new T.TorusGeometry(r,t,6,22),mat(c));m.position.set(x,y,z);g.add(m);return m}
// iron sights: sy is the height of the sight line. Rear: 'ap' ring or 'v' notch. Front: a post, with ears or in a hood
function sights(g,sy,rz,rear,fz,front,yb){
 if(rear==='ap'){ring(g,0.0102,0.0014,0,sy,rz,BLACK);box(g,0.011,sy-0.0105-yb,0.008,0,(sy-0.0105+yb)/2,rz,BLACK);for(const s of[-1,1])box(g,0.003,0.016,0.01,s*0.0145,sy-0.017,rz,BLACK)}
 else{for(const s of[-1,1])box(g,0.006,0.0085,0.005,s*0.0078,sy-0.0045,rz,BLACK);box(g,0.02,Math.max(0.004,sy-0.008-yb),0.006,0,(sy-0.008+yb)/2,rz,BLACK)}
 box(g,front==='wide'?0.0042:0.0034,sy-yb,0.004,0,(sy+yb)/2,fz,BLACK);box(g,0.011,0.008,0.02,0,yb,fz,BLACK);
 if(front==='ears')for(const s of[-1,1])box(g,0.0025,0.024,0.012,s*0.0115,sy-0.004,fz,BLACK,0,0,-s*0.22);if(front==='hood')ring(g,0.0125,0.0016,0,sy-0.001,fz,BLACK)}
const bbl=(g,r,z0,z1,y,c)=>tube(g,r,r*0.94,z0-z1,0,y,(z0+z1)/2,c===undefined?STEEL:c);
function stock(g,c,w){box(g,w||0.04,0.06,0.13,0,-0.028,0.1,c,-0.16);box(g,w||0.042,0.1,0.2,0,-0.056,0.25,c,-0.1);box(g,0.044,0.115,0.012,0,-0.066,0.356,BLACK,-0.1)}
function guard(g,z){box(g,0.01,0.004,0.07,0,-0.052,z,STEEL);box(g,0.01,0.03,0.004,0,-0.038,z-0.035,STEEL);box(g,0.006,0.026,0.006,0,-0.034,z,BLACK,0.25)}
function curved(m,n,w,h,l,k,c){for(let i=0;i<n;i++)box(m,w,h/n*1.18,l,0,-h/n*(i+0.5),-k*i*i/n/n*h,c,k*i/n*1.5)}
const B={
 garand(g,n){stock(g,WOOD);box(g,0.044,0.05,0.24,0,-0.012,-0.06,WOOD);box(g,0.036,0.022,0.2,0,0.014,-0.03,PARK);box(g,0.042,0.045,0.24,0,-0.012,-0.28,WOOD);box(g,0.036,0.018,0.2,0,0.013,-0.27,WOOD);bbl(g,0.0088,-0.36,-0.62,0.004);tube(g,0.0095,0.0095,0.17,0,-0.014,-0.46,PARK);tube(g,0.012,0.012,0.03,0,-0.004,-0.4,PARK);guard(g,-0.03);sights(g,0.047,0.055,'ap',-0.585,'ears',0.012);n.bolt=box(g,0.03,0.008,0.018,0.026,0.018,-0.05,STEEL);n.sy=0.047;n.rz=0.055;n.muz=[0,0.004,-0.66]},
 kar98(g,n){stock(g,DARKW);box(g,0.04,0.045,0.26,0,-0.014,-0.08,DARKW);tube(g,0.0145,0.0145,0.2,0,0.01,-0.04,STEEL);box(g,0.038,0.038,0.34,0,-0.012,-0.35,DARKW);tube(g,0.016,0.014,0.24,0,0.006,-0.32,DARKW);box(g,0.041,0.042,0.014,0,-0.008,-0.42,STEEL);box(g,0.041,0.042,0.018,0,-0.008,-0.51,STEEL);bbl(g,0.0082,-0.5,-0.67,0.006);box(g,0.018,0.012,0.07,0,0.022,-0.17,STEEL,0.05);guard(g,-0.03);sights(g,0.05,-0.15,'v',-0.65,'hood',0.014);
  const b=n.bolt=new T.Group();b.position.set(0,0.01,0.03);tube(b,0.0095,0.0095,0.1,0,0,0,0x8b8f92);box(b,0.05,0.007,0.007,0.03,-0.012,0,0x8b8f92,0,0,-0.5);const k=new T.Mesh(new T.SphereGeometry(0.0095,8,6),mat(0x8b8f92));k.position.set(0.054,-0.026,0);b.add(k);g.add(b);n.sy=0.05;n.rz=-0.15;n.muz=[0,0.006,-0.71];n.eye=0.3},
 enfield(g,n){B.kar98(g,n);box(g,0.03,0.05,0.085,0,-0.055,-0.1,BLACK,0.08);box(g,0.042,0.04,0.16,0,-0.01,-0.54,DARKW);tube(g,0.018,0.018,0.012,0,0.004,-0.63,STEEL);n.muz=[0,0.006,-0.68]},
 mosin(g,n){B.kar98(g,n);box(g,0.022,0.045,0.05,0,-0.05,-0.1,BLACK,0.3);box(g,0.036,0.036,0.1,0,-0.012,-0.56,DARKW);n.muz=[0,0.006,-0.74]},
 m16(g,n){box(g,0.034,0.05,0.2,0,-0.004,-0.03,BLACK);box(g,0.036,0.05,0.05,0,-0.03,-0.1,BLACK);box(g,0.03,0.08,0.035,0,-0.075,0.045,BLACK,-0.3);tube(g,0.018,0.018,0.1,0,0.004,0.12,BLACK);box(g,0.034,0.085,0.17,0,-0.022,0.25,BLACK,-0.04);tube(g,0.024,0.03,0.29,0,0.006,-0.28,BLACK);for(let i=0;i<7;i++)tube(g,0.0305,0.0305,0.006,0,0.006,-0.17-i*0.036,0x191a1b);bbl(g,0.008,-0.42,-0.6,0.006);tube(g,0.0105,0.0105,0.045,0,0.006,-0.61,BLACK);
  box(g,0.013,0.01,0.17,0,0.062,-0.02,BLACK);box(g,0.013,0.04,0.02,0,0.038,-0.1,BLACK,0.35);box(g,0.013,0.036,0.03,0,0.04,0.055,BLACK);for(const s of[-1,1])box(g,0.006,0.05,0.007,s*0.011,0.034,-0.44,BLACK,0,0,s*0.26);guard(g,-0.02);sights(g,0.082,0.055,'ap',-0.44,'ears',0.052);
  const m=n.mag=new T.Group();m.position.set(0,-0.045,-0.1);curved(m,3,0.023,0.11,0.062,0.12,0x3a3c3e);g.add(m);n.bolt=box(g,0.03,0.008,0.012,0,0.028,0.085,STEEL);n.sy=0.082;n.rz=0.055;n.muz=[0,0.006,-0.68]},
 ak(g,n){stock(g,WOOD);box(g,0.036,0.05,0.25,0,-0.008,-0.05,BLACK);tube(g,0.018,0.018,0.22,0,0.016,-0.04,BLACK).scale.y=0.8;box(g,0.026,0.085,0.036,0,-0.075,0.04,DARKW,-0.32);box(g,0.04,0.04,0.17,0,-0.012,-0.26,WOOD);tube(g,0.017,0.015,0.14,0,0.022,-0.27,WOOD);bbl(g,0.0082,-0.34,-0.58,0);tube(g,0.007,0.007,0.12,0,0.024,-0.39,BLACK);box(g,0.018,0.04,0.02,0,0.014,-0.55,BLACK);guard(g,-0.02);sights(g,0.054,-0.155,'v',-0.55,'ears',0.03);
  const m=n.mag=new T.Group();m.position.set(0,-0.03,-0.115);curved(m,5,0.025,0.19,0.06,0.42,0x2c2e30);g.add(m);n.bolt=box(g,0.03,0.007,0.014,0.026,0.012,-0.02,STEEL);n.sy=0.054;n.rz=-0.155;n.muz=[0,0,-0.66];n.eye=0.3},
 m1919(g,n){stock(g,BLACK,0.034);box(g,0.052,0.11,0.24,0,-0.02,-0.06,PARK);box(g,0.028,0.08,0.035,0,-0.085,0.07,BLACK,-0.25);tube(g,0.026,0.026,0.42,0,-0.002,-0.4,PARK);for(let i=0;i<6;i++)for(const s of[-1,1])box(g,0.054,0.012,0.022,0,-0.002+s*0.012,-0.24-i*0.06,0x15171a);bbl(g,0.011,-0.6,-0.76,-0.002);box(g,0.05,0.006,0.012,0,0.074,0.02,BLACK).visible=false;guard(g,0.035);sights(g,0.074,-0.02,'ap',-0.6,'wide',0.035);
  for(const s of[-1,1])tube(g,0.006,0.006,0.24,s*0.02,-0.035,-0.62,STEEL).rotation.x=-1.35;belt(g,n,-0.07);n.bolt=box(g,0.03,0.01,0.014,0.036,-0.005,-0.02,STEEL);n.sy=0.074;n.rz=-0.02;n.muz=[0,-0.002,-0.82]},
 mg42(g,n){stock(g,DARKW,0.036);box(g,0.05,0.06,0.3,0,0,-0.06,STEEL);box(g,0.056,0.02,0.2,0,0.035,-0.08,BLACK);box(g,0.028,0.085,0.036,0,-0.075,0.055,BLACK,-0.3);box(g,0.048,0.05,0.44,0,0.004,-0.42,STEEL);for(let i=0;i<6;i++)box(g,0.05,0.016,0.038,0,0.004,-0.27-i*0.066,0x141618);bbl(g,0.011,-0.6,-0.7,0.002);tube(g,0.014,0.024,0.07,0,0.002,-0.71,BLACK);guard(g,0.02);sights(g,0.082,-0.24,'v',-0.62,'wide',0.03);
  for(const s of[-1,1])tube(g,0.006,0.006,0.24,s*0.02,-0.02,-0.6,BLACK).rotation.x=-1.4;belt(g,n,-0.08);n.bolt=box(g,0.03,0.01,0.016,0.036,-0.005,-0.02,STEEL);n.sy=0.082;n.rz=-0.24;n.muz=[0,0.002,-0.8];n.eye=0.36},
 bren(g,n){stock(g,WOOD);box(g,0.044,0.062,0.3,0,-0.006,-0.08,BLACK);box(g,0.028,0.085,0.036,0,-0.075,0.045,WOOD,-0.3);bbl(g,0.0115,-0.23,-0.64,0.012);tube(g,0.008,0.008,0.36,0,-0.012,-0.42,BLACK);tube(g,0.011,0.021,0.07,0,0.012,-0.67,BLACK);for(const s of[-1,1])tube(g,0.006,0.006,0.24,s*0.03,-0.02,-0.52,STEEL).rotation.x=-1.4;box(g,0.05,0.012,0.012,0.02,0.045,-0.33,WOOD);guard(g,-0.02);
  // the sights stand off to the left of the magazine on top
  const s=new T.Group();s.position.x=-0.033;sights(s,0.062,0.02,'ap',-0.6,'ears',0.02);box(s,0.02,0.01,0.012,0.012,0.02,-0.6,BLACK);g.add(s);n.sx=-0.033;
  const m=n.mag=new T.Group();m.position.set(0.006,0.03,-0.12);const c=new T.Group();curved(c,5,0.026,0.17,0.07,0.34,0x2c2e30);c.rotation.z=Math.PI;c.rotation.y=Math.PI;m.add(c);g.add(m);n.up=1;n.bolt=box(g,0.03,0.008,0.014,0.03,0.0,-0.02,STEEL);n.sy=0.062;n.rz=0.02;n.muz=[0,0.012,-0.76]},
 dp(g,n){stock(g,WOOD);box(g,0.044,0.05,0.26,0,-0.008,-0.06,BLACK);bbl(g,0.011,-0.2,-0.66,0.006);tube(g,0.023,0.023,0.24,0,0.002,-0.36,BLACK);tube(g,0.012,0.022,0.06,0,0.006,-0.68,BLACK);const m=n.mag=new T.Group();m.position.set(0,0.026,-0.13);const d=new T.Mesh(new T.CylinderGeometry(0.12,0.125,0.018,26),mat(0x2c2e30));m.add(d);const e=new T.Mesh(new T.CylinderGeometry(0.045,0.05,0.012,18),mat(BLACK));e.position.y=0.013;m.add(e);g.add(m);n.up=1;
  guard(g,-0.02);for(const s of[-1,1])tube(g,0.006,0.006,0.24,s*0.03,-0.02,-0.5,STEEL).rotation.x=-1.4;sights(g,0.068,0.03,'v',-0.62,'ears',0.012);n.bolt=box(g,0.03,0.008,0.014,0.03,-0.005,-0.02,STEEL);n.sy=0.068;n.rz=0.03;n.muz=[0,0.006,-0.77]},
 m60(g,n){box(g,0.042,0.1,0.28,0,-0.03,0.22,BLACK,-0.06);box(g,0.052,0.075,0.28,0,-0.006,-0.05,BLACK);box(g,0.028,0.085,0.036,0,-0.08,0.05,BLACK,-0.3);box(g,0.056,0.05,0.24,0,-0.018,-0.31,0x2c2f2d);bbl(g,0.012,-0.2,-0.68,0.016);tube(g,0.012,0.012,0.24,0,-0.012,-0.5,BLACK);tube(g,0.015,0.015,0.05,0,0.016,-0.7,BLACK);guard(g,0.015);sights(g,0.086,-0.1,'v',-0.63,'wide',0.03);
  for(const s of[-1,1])tube(g,0.006,0.006,0.24,s*0.02,-0.02,-0.58,STEEL).rotation.x=-1.4;belt(g,n,-0.07);n.bolt=box(g,0.03,0.01,0.014,0.036,-0.005,0,STEEL);n.sy=0.086;n.rz=-0.1;n.muz=[0,0.016,-0.79]},
 rpd(g,n){stock(g,WOOD);box(g,0.044,0.055,0.26,0,-0.005,-0.05,BLACK);box(g,0.028,0.085,0.036,0,-0.075,0.045,WOOD,-0.3);box(g,0.042,0.042,0.17,0,-0.01,-0.28,WOOD);bbl(g,0.01,-0.2,-0.66,0.012);tube(g,0.008,0.008,0.2,0,-0.012,-0.45,BLACK);guard(g,-0.015);sights(g,0.062,-0.12,'v',-0.62,'ears',0.024);for(const s of[-1,1])tube(g,0.006,0.006,0.24,s*0.02,-0.02,-0.55,STEEL).rotation.x=-1.4;
  const m=n.mag=new T.Group();m.position.set(0,-0.03,-0.1);const d=new T.Mesh(new T.CylinderGeometry(0.075,0.075,0.055,22),mat(0x3b4132));d.rotation.z=Math.PI/2;d.position.y=-0.075;m.add(d);g.add(m);n.bolt=box(g,0.03,0.008,0.014,0.03,0,-0.02,STEEL);n.sy=0.062;n.rz=-0.12;n.muz=[0,0.012,-0.72];n.eye=0.3}};
function belt(g,n,z){const m=n.mag=new T.Group();m.position.set(-0.03,-0.01,z);box(m,0.075,0.09,0.12,-0.06,-0.1,0,0x4a5134);for(let i=0;i<7;i++){const a=i/6,x=-0.012-0.06*Math.sin(a*2.2),y=0.012-0.075*a;const r=tube(m,0.0052,0.0045,0.062,x,y,0,0xb08d3e);tube(m,0.0045,0.001,0.018,x,y,-0.04,0x9a5b33)}g.add(m);n.lm=0.18}
function buildGun(p){const h=p.hands,N=new T.Group(),n=h.gun={},sl=p.sleeve;h.N=N;h.g.add(N);B[p.gun.shape](N,n);
 // eye distance behind the rear sight, so the sight picture is the same whichever gun it is
 h.sightAt=[-(n.sx||0),-n.sy,-(n.eye||0.155)-n.rz];p.gun.hip=p.gun.hipAt;if(n.mag)n.my=n.mag.position.y;if(n.bolt)n.bz=n.bolt.position.z;
 n.R=arm(N,0.006,-0.066,0.05,0.15,-0.42,0.46,sl);n.Lh=arm(N,-0.004,-0.062,-0.28,-0.3,-0.42,0.3,sl);for(const [k,o]of[['r',n.R],['l',n.Lh]]){n[k+'x']=o.position.x;n[k+'y']=o.position.y;n[k+'z']=o.position.z}
 const f=n.flash=new T.Group(),fm=new T.MeshBasicMaterial({color:0xffd58a,transparent:true,opacity:0.9,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),pts=[];for(let i=0;i<7;i++){const a=i/7*6.283,b=a+0.32,c=a-0.32,l=0.05+(i%2)*0.045;pts.push(0,0,0,Math.cos(c)*0.017,Math.sin(c)*0.017,0,Math.cos(a)*l,Math.sin(a)*l,-0.02,0,0,0,Math.cos(a)*l,Math.sin(a)*l,-0.02,Math.cos(b)*0.017,Math.sin(b)*0.017,0)}
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pts,3));f.add(new T.Mesh(q,fm));const cone=new T.Mesh(new T.ConeGeometry(0.018,0.13,8,1,true),fm);cone.rotation.x=-Math.PI/2;cone.position.z=-0.06;f.add(cone);f.position.set(...n.muz);f.visible=false;N.add(f);A.footKit.showWeapon(p)}
})(window.AH);
