// Vietnam maps only: UH-1 hot drops for the US side. Every 1.5-3 minutes one or two UH-1s come in low from the US end,
// flare, put down near the front, the door gunners work the tree lines with M60s (real MG rounds through the shell system),
// six men jump off the skids and join the fight (A.spawnInf), and the ship lifts out. They can be hit: NVA tank shells,
// the player's guns (friendly fire exists for infantry too) and NVA small arms while low. Smoking, then the tail rotor shot
// off (spins in) or a direct kill (falls burning); the wreck burns where it lands. Positional rotor slap and door guns,
// and the music the crew blasts (music/heli/tracks.js, or a synthesized placeholder) from the lead ship.
// At most 2 ships in the air and 2 wrecks. Runs inside A.step (wrapped below). Test hooks: A.helis.force(), .shoot(i,mode), .state.
window.AH=window.AH||{};
(function(A){
'use strict';
const rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const CRUISE=48,AGL=42,LAND=1.85,FAR=950,REV=5.4; // m/s, m above ground, skid height, spawn distance, rotor turns a second
const LINES={
 gun:['Get some! Get some!','Get some, you sons of bitches!','Ha! Come on, get some!','Tree line, left side! Hosing it down!','Light up that tree line!','Keep coming, I got a whole belt for you!','Eat it! Get some!','Muzzle flash, two o\'clock! Get some!','Belt! Gimme another belt!','Woo! Get some, baby!','Rake that ditch! Rake it!','That\'s right, run! Get some!'],
 hot:['Hot LZ! Hot LZ!','Taking fire on the approach!','Keep their heads down, we\'re going in!','Flare, flare! Put her down!'],
 drop:['Go, go, go! Off the skids!','Out! Everybody out!','Move it, move it! Clear the ship!','Unass this bird, now!'],
 lift:['Everybody\'s off! Pull pitch!','Out of here! Go, go!','We\'re clear, lifting!'],
 hit:['We\'re taking hits!','Rounds through the floor!','We\'re hit! Still flying!'],
 tail:['Lost the tail rotor! Hang on!','She\'s spinning! Brace, brace!'],
 down:['Going down! Going down!','Mayday, mayday! We\'re on fire!']};
const MUSV=2.1; // how loud the songs are with the ship right here
let H=null,RB=null,GEO=null;const MU={};
function on(){return A.era==='vn'&&!A.range&&A.M&&A.M.hq&&A.M.points&&A.M.points.length&&!A.ended}
function musicOn(){try{return localStorage.getItem('ahHeliMus')!=='0'}catch(e){return true}}
function gh(x,z){const L=(A.HALF||620)-1;return A.H(cl(x,-L,L),cl(z,-L,L))}
function toW(h,lx,lz){const c=Math.cos(h.yaw),s=Math.sin(h.yaw);return [h.x+lx*c+lz*s,h.z-lx*s+lz*c]}
function camD(x,y,z){const c=A.camPos;return c?Math.hypot(x-c.x,y-c.y,z-c.z):1e9}
function ctx(){const s=window.SFX;let c=null;try{c=s&&s.ctx}catch(e){}return c&&c.state==='running'?c:null}
function reset(){if(H)dispose();H={M:A.M,scene:A.scene,list:[],next:rnd(45,80),cd:0,quiet:false,last:0,st:{waves:0,ships:0,troops:0,shots:0,hits:0,downs:0,crashes:0,lines:0,tail:0}}}
// ---------- looks: the ambience UH-1 body plus doors, gunners and their M60s, a two-blade rotor with a faint blur disc, the tail rotor ----------
function cbox(P,w,h,d,x,y,z,c){const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++){P.p.push(p[i]);P.n.push(n[i])}const k=p.length/3;for(let i=0;i<k;i++)P.c.push(c[0],c[1],c[2]);g.dispose()}
function geos(){if(GEO)return GEO;const T=THREE,G=A.ambience&&A.ambience.geo;const P={p:[],n:[],c:[]},dk=[0.09,0.1,0.11],gl=[0.12,0.15,0.17],sk=[0.24,0.27,0.19],hl=[0.3,0.33,0.24],gun=[0.08,0.08,0.08];
 cbox(P,2.36,0.85,1.05,0,0.3,3.5,gl); // windscreen
 for(const s of[-1,1]){cbox(P,0.05,1.55,2.3,s*1.27,-0.1,0.7,dk); // open cabin door
  cbox(P,0.44,0.6,0.38,s*0.95,-0.28,-0.75,sk);cbox(P,0.3,0.27,0.32,s*0.95,0.15,-0.75,hl); // door gunner, helmet
  cbox(P,1.05,0.09,0.1,s*1.6,-0.12,-0.55,gun);cbox(P,0.22,0.16,0.1,s*1.25,-0.2,-0.55,gun)} // M60 on its mount
 const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(P.p,3));dg.setAttribute('normal',new T.Float32BufferAttribute(P.n,3));dg.setAttribute('color',new T.Float32BufferAttribute(P.c,3));
 const disc=new T.CircleGeometry(7.3,22);disc.rotateX(-Math.PI/2);disc.translate(0,2.72,0);
 const tail=new T.BoxGeometry(0.06,2.3,0.24);
 GEO={body:G?G.huey():new T.BoxGeometry(2.5,2.3,12),rotor:G?G.rotor():new T.BoxGeometry(14.6,0.07,0.55).translate(0,2.7,0),det:dg,disc,tail};
 for(const k of['body','rotor'])if(!GEO[k].attributes.normal)GEO[k].computeVertexNormals(); // the ambience shapes carry no normals (they're drawn unlit)
 return GEO}
function mesh(h){if(A.HEADLESS||!window.THREE||!A.scene)return;const T=THREE,G=geos();const g=new T.Group();g.rotation.order='YXZ';
 h.mat=new T.MeshLambertMaterial({vertexColors:true,color:0x56603f});h.body=new T.Mesh(G.body,h.mat);g.add(h.body);
 h.det=new T.Mesh(G.det,new T.MeshLambertMaterial({vertexColors:true}));g.add(h.det);
 h.rot=new T.Mesh(G.rotor,new T.MeshLambertMaterial({color:0x2e2e2b}));g.add(h.rot);
 h.disc=new T.Mesh(G.disc,new T.MeshBasicMaterial({color:0x1c1c1a,transparent:true,opacity:0.13,depthWrite:false,side:T.DoubleSide}));g.add(h.disc);
 h.tr=new T.Group();h.tr.position.set(0.24,1.45,-9.4);h.tr.add(new T.Mesh(G.tail,h.rot.material));g.add(h.tr);
 for(const m of g.children)m.castShadow=false;A.scene.add(g);h.g=g}
function unmesh(h){if(!h.g)return;if(h.g.parent)h.g.parent.remove(h.g);for(const m of[h.mat,h.det&&h.det.material,h.rot&&h.rot.material,h.disc&&h.disc.material])if(m)m.dispose();h.g=null}
// ---------- a wave: pick the landing zone near the front on the US side ----------
function pickLZ(o){const M=A.M,hq=M.hq.US,P=M.points.slice().sort((a,b)=>Math.hypot(a.x-hq[0],a.z-hq[1])-Math.hypot(b.x-hq[0],b.z-hq[1]));
 let tgt=null;if(o&&o.near&&A.camPos){const p=A.player,f=p&&p.forward?p.forward():{x:0,z:1};return [A.camPos.x+f.x*(o.dist||70),A.camPos.z+f.z*(o.dist||70),f.x,f.z]}
 let fi=-1;for(let i=0;i<P.length;i++)if(P[i].owner==='US')fi=i;
 if(fi<0)tgt=P[0];else if(fi+1<P.length&&P[fi+1].owner!=='GER')tgt=P[fi+1];else tgt=P[fi];
 let ux=hq[0]-tgt.x,uz=hq[1]-tgt.z;const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
 const back=fi<0&&tgt.owner==='GER'?Math.min(ul*0.5,160):rnd(30,55);let bx=tgt.x+ux*back,bz=tgt.z+uz*back;
 for(let k=0;k<10;k++){const x=bx+uz*rnd(-30,30)+ux*rnd(-8,8)*k,z=bz-ux*rnd(-30,30)+uz*rnd(-8,8)*k;if(!A.isWater(x,z)&&!A.indoors(x,z,7)&&!A.indoors(x+uz*28,z-ux*28,7)){bx=x;bz=z;break}}
 return [bx,bz,-ux,-uz]}
function wave(o){o=o||{};const n=o.n||(Math.random()<0.55?2:1),lz=pickLZ(o),fx=lz[2],fz=lz[3],px=fz,pz=-fx;H.st.waves++;
 const usAlive=A.inf.filter(s=>s.alive&&s.team==='US').length,troops=usAlive>(A.infCap||16)*1.2?3:6;
 for(let i=0;i<n;i++){if(H.list.filter(h=>h.st!=='wreck').length>=2)break;
  const lx=lz[0]+px*(i?28:0)-fx*(i?14:0),lzz=lz[1]+pz*(i?28:0)-fz*(i?14:0),ox=lx-fx*FAR+px*(i?30:0),oz=lzz-fz*FAR+pz*(i?30:0);
  const h={i:H.st.ships++,st:'wait',wait:i*2.6,t:0,x:ox,z:oz,y:gh(ox,oz)+AGL+8,yaw:Math.atan2(fx,fz),pitch:0.1,roll:0,v:CRUISE,vx:0,vy:0,vz:0,lz:[lx,lzz],org:[ox,oz],
   hp:100,troops,dropped:0,rs:34,ra:0,ta:0,smk:0,lead:i===0,guns:[{s:-1,b:0,bt:0,cd:rnd(0,1),tg:null},{s:1,b:0,bt:0,cd:rnd(0,1),tg:null}],nf:rnd(0.2,0.5),fxT:0,hot:false};
  h.own={team:'US',isPlayer:false,heli:h,alive:true,v:{cls:'Heli',ap:0,name:'UH-1'},pos:window.THREE?new THREE.Vector3():{x:0,y:0,z:0}};
  h.spk={team:'US',alive:true,x:0,y:0,z:0,mesh:true,sayT:0,sayTxt:null};mesh(h);if(h.g)h.g.visible=false;H.list.push(h)}}
// ---------- lines through the infantry bubble and voice path ----------
function speak(h,k,force){if(!A.onChatter||(!force&&H.cd>0))return;const d=camD(h.x,h.y,h.z);if(d>320)return;const L=A.clean.list(LINES[k]);if(!L.length)return;const l=A.fresh.choose(L,/^(hot|down|tail)$/.test(k)?0:undefined);if(!l)return;
 const s=h.spk;s.x=h.x;s.y=h.y-1.2;s.z=h.z;s.sayT=3.4;s.mesh=h.g||true;H.cd=rnd(5,8);H.st.lines++;try{A.onChatter(s,l,d)}catch(e){}}
// ---------- door guns: M60 bursts as real MG rounds (shells.js path), tracers come with them ----------
const _p=window.THREE?new THREE.Vector3():null,_v=window.THREE?new THREE.Vector3():null;
function guns(h,dt,live){for(const g of h.guns){g.cd-=dt;
 if(g.b>0){g.bt-=dt;if(g.bt<=0){g.b--;g.bt=0.105;fire(h,g)}continue}
 if(g.cd>0||!live)continue;g.cd=rnd(0.5,1.4);g.tg=null;let bd=280;const c=Math.cos(h.yaw),s=Math.sin(h.yaw);
 for(const q of A.inf){if(!q.alive||q.team==='US'||q.ride)continue;const dx=q.x-h.x,dz=q.z-h.z,d=Math.hypot(dx,dz);if(d>=bd||d<6)continue;if((dx*c-dz*s)*g.s<d*0.25)continue;if(!A.seesFoe({x:h.x,y:h.y,z:h.z},q))continue;bd=d;g.tg=q}
 if(!g.tg)for(const t of A.tanks){if(!t.alive||t.team==='US')continue;const dx=t.pos.x-h.x,dz=t.pos.z-h.z,d=Math.hypot(dx,dz);if(d>=220||(dx*c-dz*s)*g.s<d*0.25)continue;g.tg={x:t.pos.x,z:t.pos.z,y:t.pos.y,alive:true,soft:1};break}
 if(!g.tg&&Math.random()<(h.st==='land'?0.35:0.55)){const r=rnd(60,160),w=toW(h,g.s*r,rnd(-60,60));g.tg={x:w[0],z:w[1],y:gh(w[0],w[1])+rnd(0,3),alive:true,soft:2}}
 if(g.tg){g.b=g.tg.soft===2?rnd(5,10)|0:rnd(7,15)|0;g.bt=0;g.first=true;if(!g.tg.soft&&Math.random()<0.5)speak(h,'gun')}}}
function fire(h,g){const q=g.tg;if(!q||!q.alive||!window.THREE){g.b=0;return}const w=toW(h,g.s*2.1,-0.55),my=h.y-0.15;
 const ty=(q.soft?q.y+(q.soft===1?1.4:0):q.y+(q.stance===2&&q.engT>0?0.25:0.95)),dx=q.x-w[0],dy=ty-my,dz=q.z-w[1],d=Math.hypot(dx,dy,dz)||1,sp=0.012+(h.st==='land'?0:0.01);
 _v.set(dx/d+rnd(-sp,sp),dy/d+rnd(-sp,sp),dz/d+rnd(-sp,sp)).normalize().multiplyScalar(850);_v.x+=h.vx;_v.y+=h.vy;_v.z+=h.vz;_p.set(w[0],my,w[1]);
 A.spawnShell(h.own,_p,_v,'MG',8);H.st.shots++;if(window.SFX&&SFX.mg)SFX.mg({x:w[0],y:my,z:w[1]},g.first);g.first=false;
 if(!A.HEADLESS&&A.fx)A.muz(w[0]+_v.x*0.002,my,w[1]+_v.z*0.002,dx,dz,0.05,0.55)}
// ---------- damage ----------
// ---------- hit shapes: a helicopter is a few straight-sided parts that follow what you see; a shot between them passes through ----------
// Parts live in the body's own axes (x left, y up, z to the nose). Each runs from z0 to z1, with sides n=[nx,ny,reach at z0,reach at z1].
const DIR8=[[1,0],[-1,0],[0,1],[0,-1],[.7071,.7071],[-.7071,.7071],[.7071,-.7071],[-.7071,-.7071]];
const reach=(nx,ny,hx,hy,pw)=>{nx=Math.abs(nx);ny=Math.abs(ny);if(!pw)return nx*hx+ny*hy;let m=0;for(let i=0;i<=16;i++){const a=i/32*Math.PI;m=Math.max(m,nx*hx*Math.pow(Math.max(0,Math.cos(a)),pw)+ny*hy*Math.pow(Math.sin(a),pw))}return m};
const HS=A.hitShape={
 // cross-sections [z, middle height, half height, half width]; pw 0 = box, 1 = round
 loft(kind,rows,pw,cx){const o=[],R=rows.slice().sort((a,b)=>a[0]-b[0]);cx=cx||0;for(let i=1;i<R.length;i++){const a=R[i-1],b=R[i];o.push({kind,z0:a[0],z1:b[0],n:DIR8.map(([x,y])=>[x,y,reach(x,y,a[3],a[2],pw)+x*cx+y*a[1],reach(x,y,b[3],b[2],pw)+x*cx+y*b[1]])})}return o},
 box(kind,w,h,d,x,y,z){return HS.loft(kind,[[z-d/2,y,h/2,w/2],[z+d/2,y,h/2,w/2]],0,x)},
 // a round bar across the body from (x0,y0) to (x1,y1)
 bar(kind,x0,y0,x1,y1,z,r){const l=Math.hypot(x1-x0,y1-y0),u=(x1-x0)/l,v=(y1-y0)/l,s=(nx,ny,d)=>[nx,ny,d,d],p=-v*x0+u*y0;return [{kind,z0:z-r,z1:z+r,n:[s(u,v,u*x1+v*y1),s(-u,-v,-u*x0-v*y0),s(-v,u,p+r),s(v,-u,r-p)]}]},
 // a spinning tail rotor seen from the side: a thin round plate
 disc(kind,x,y,z,r,th){return HS.loft(kind,[-1,-.92,-.7,-.38,0,.38,.7,.92,1].map(k=>[z+k*r,y,Math.sqrt(1-k*k)*r,th/2]),0,x)},
 // the first part a straight shot from a to b (body axes) goes into: {t: 0..1 along the shot, kind}
 seg(S,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];let best=null;
  for(const p of S){let t0=0,t1=best?best.t:1;const w=1/(p.z1-p.z0),cut=(f,g)=>{if(g>1e-12)t1=Math.min(t1,-f/g);else if(g<-1e-12)t0=Math.max(t0,-f/g);else if(f>0)t1=-1}; // f+g*t<=0 is inside
   cut(p.z0-a[2],-dz);cut(a[2]-p.z1,dz);
   for(const n of p.n){if(t0>t1)break;const k=(n[3]-n[2])*w;cut(n[0]*a[0]+n[1]*a[1]-n[2]-k*(a[2]-p.z0),n[0]*dx+n[1]*dy-k*dz)}
   if(t0<=t1&&(!best||t0<best.t))best={t:t0,kind:p.kind}}
  return best}};
// the landing Huey: the same measures as ambience.js hueyGeo and the doors, gunners and tail rotor above
const HUEY=[...HS.box('cabin',2.5,2.3,4.4,0,0,.4),...HS.box('cabin',2.36,1.9,1.5,0,-.15,3.24),...HS.box('engine',1.5,.95,3,0,1.6,-.5),...HS.box('mast',.22,.7,.22,0,2.3,0),
 ...HS.loft('boom',[[-9.6,.6,.28,.28],[-2,.6,.6,.6]],.9),...HS.box('boom',2.3,.1,.6,0,.6,-8),...HS.box('tail',.16,2,1.1,0,1.4,-9.4),...HS.disc('tail',.24,1.45,-9.4,1.15,.1)];
for(const s of[-1,1]){HUEY.push(...HS.box('skid',.16,.16,4.8,s*1.15,-1.7,.6),...HS.box('gun',1.05,.12,.12,s*1.6,-.12,-.55));for(const z of[1.8,-.8])HUEY.push(...HS.box('skid',.12,.6,.12,s*1.15,-1.35,z))}
const TAILK={tail:1,boom:.4}; // how likely a hit there takes the tail rotor
// world point -> body axes, for a ship standing at q=[x,y,z,yaw,pitch,roll] (the order the mesh is drawn with)
function toBody(q,x,y,z){x-=q[0];y-=q[1];z-=q[2];let c=Math.cos(q[3]),s=Math.sin(q[3]),u=x*c-z*s,w=x*s+z*c;c=Math.cos(q[4]);s=Math.sin(q[4]);const v=y*c+w*s;w=w*c-y*s;c=Math.cos(q[5]);s=Math.sin(q[5]);return [u*c+v*s,v*c-u*s,w]}
const poseOf=h=>[h.x,h.y,h.z,h.yaw,h.pitch||0,h.roll||0];
// the shot from (ax..) to (bx..) during this frame, seen from the moving ship: h.pq = where the ship stood a frame ago
function segHit(h,ax,ay,az,bx,by,bz){const q=poseOf(h),r=HS.seg(HUEY,toBody(h.pq||q,ax,ay,az),toBody(q,bx,by,bz));if(!r)return null;const t=r.t;return {t,kind:r.kind,tail:TAILK[r.kind]||0,x:ax+(bx-ax)*t,y:ay+(by-ay)*t,z:az+(bz-az)*t}}
function shells(dt){for(const s of A.shells){if(s._hd)continue;const o=s.owner;if(!s.alive)s._hd=1;
 const px=s._px!==undefined?s._px:s.p.x-s.v.x*dt,py=s._px!==undefined?s._py:s.p.y-s.v.y*dt,pz=s._px!==undefined?s._pz:s.p.z-s.v.z*dt;s._px=s.p.x;s._py=s.p.y;s._pz=s.p.z;
 if(o&&(o.heli||o.team==='US'&&(!o.isPlayer||s.rider)))continue;
 for(const h of H.list){if(h.st!=='in'&&h.st!=='land'&&h.st!=='out'&&h.st!=='fall')continue;if(Math.abs(h.x-s.p.x)>60&&Math.abs(h.x-px)>60)continue;const r=segHit(h,px,py,pz,s.p.x,s.p.y,s.p.z);if(!r)continue;
  s.alive=false;s._hd=1;H.st.hits++;const by=o&&o.isPlayer?'player':'nva';
  if(s.type==='MG'){A.burst('ping',r.x,r.y,r.z);if(window.SFX&&SFX.ping)SFX.ping({x:r.x,y:r.y,z:r.z});hurt(h,2.5,r.tail>0.5&&Math.random()<0.05,by)}
  else{const he=s.type==='HE'||s.demo;A.burst(he?'he':'pen',r.x,r.y,r.z,he?0.9:1);if(window.SFX&&SFX.heBurst&&he)SFX.heBurst({x:r.x,y:r.y,z:r.z},1);if(window.SFX&&SFX.own&&o&&o.isPlayer)SFX.own('pen',{x:r.x,y:r.y,z:r.z});
   const thin=!he&&(r.kind==='skid'||r.kind==='gun'); // solid shot through a skid or a gun barrel does little
   hurt(h,he?120:thin?rnd(8,16):rnd(55,90),Math.random()<r.tail,by,he||!thin&&Math.random()<0.45)}break}}
 for(const h of H.list)h.pq=poseOf(h)}
function hurt(h,n,tail,by,kill){if(h.st==='fall'||h.st==='wreck')return;h.hp-=n;h.by=by;
 if(kill&&(h.hp<=0||n>=50)&&!tail)return down(h,'kill');
 if(tail&&(n>=20||h.hp<40))return down(h,'tail');
 if(h.hp<=0)return down(h,Math.random()<0.55?'tail':'kill');
 if(n>=10||Math.random()<0.15)speak(h,'hit')}
function down(h,mode){h.st='fall';h.mode=mode;h.t=0;h.fall=0;H.st.downs++;if(mode==='tail'){H.st.tail++;if(h.tr)h.tr.visible=false;A.burst('spark',...tailPos(h));A.burst('pen',...tailPos(h),0.6)}
 else{A.burst('kill',h.x,h.y,h.z);if(window.SFX&&SFX.heBurst)SFX.heBurst({x:h.x,y:h.y,z:h.z},1.6)}
 speak(h,mode==='tail'?'tail':'down',true);if(MU.h===h)musicStop(0.4);if(A.player&&h.by==='player'&&A.onHeliDown)A.onHeliDown(h)}
function tailPos(h){const w=toW(h,0.2,-9.4);return [w[0],h.y+1.4,w[1]]}
function crash(h){const g=gh(h.x,h.z),x=h.x,z=h.z;h.y=g+1.1;h.st='wreck';h.t=0;h.life=rnd(45,70);H.st.crashes++;
 A.burst('kill',x,g,z);A.burst('he',x,g,z,1.8);if(window.SFX&&SFX.heBurst)SFX.heBurst({x,y:g,z},1.8);A.heliCrashSnd(x,g,z);if(A.crater)A.crater(x,z,3.4);if(A.burnAt)try{A.burnAt(x,z,10,1)}catch(e){}
 const d=camD(x,g,z);if(d<220)A.shake=Math.max(A.shake||0,0.6*(1-d/220));
 const hp=window.THREE?new THREE.Vector3(x,g,z):{x,y:g,z};for(const q of A.inf)if(q.alive&&!q.ride){const e=Math.hypot(q.x-x,q.z-z);if(e<10&&A.blastOpen(hp,q.x,q.y,q.z)){A.killInf(q,null,'HE');if(A.wound)A.wound(q,'HE',hp,null,e/10)}}
 h.pitch=rnd(-0.12,0.12);h.roll=(Math.random()<0.5?-1:1)*rnd(0.35,0.6);vStop(h);
 if(h.g){h.mat.color.setHex(0x34312b);h.det.visible=false;h.disc.visible=false;if(h.tr)h.tr.visible=false;h.rot.rotation.set(rnd(-0.25,0.25),rnd(0,3),0.3)}
 const W=H.list.filter(o=>o.st==='wreck');if(W.length>2){const o=W[0];o.st='off'}}
// ---------- flight ----------
function turn(h,want,rate,dt){let e=want-h.yaw;while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI;const s=cl(e,-rate*dt,rate*dt);h.yaw+=s;return s/(dt||1)}
function stepHeli(h,dt){h.t+=dt;const x0=h.x,y0=h.y,z0=h.z;let yr=0,pt=0.04,live=false;
 if(h.st==='wait'){h.wait-=dt;if(h.wait<=0){h.st='in';h.t=0;if(h.g)h.g.visible=true;vStart(h);if(h.lead)musicStart(h)}return}
 if(h.st==='in'){const dx=h.lz[0]-h.x,dz=h.lz[1]-h.z,d=Math.hypot(dx,dz)||1e-3;yr=turn(h,Math.atan2(dx,dz),0.7,dt);
  const vt=Math.min(CRUISE,2.2+d*0.2);h.v+=(vt-h.v)*Math.min(1,dt*1.3);const st=Math.min(d,h.v*dt);h.x+=dx/d*st;h.z+=dz/d*st;
  const g=Math.max(gh(h.x,h.z),d>120?gh(h.x+dx/d*40,h.z+dz/d*40):-1e9),aT=LAND+(AGL-LAND)*ss(10,300,d);h.y+=(g+aT-h.y)*Math.min(1,dt*(d<40?2.5:1.4));
  pt=d>210?0.1*h.v/CRUISE:d>14?-0.3*Math.sin(Math.PI*cl((210-d)/196,0,1)):0.03;live=d<480;
  if(!h.hot&&d<330){h.hot=true;speak(h,'hot')}
  if(d<1.2&&h.y-g<LAND+0.5){h.st='land';h.t=0;h.hold=rnd(7.5,9.5);speak(h,'drop',true)}}
 else if(h.st==='land'){const g=gh(h.x,h.z);h.y+=(g+LAND+Math.sin(h.t*2.3)*0.06-h.y)*Math.min(1,dt*3);pt=0.02;live=true;h.v*=0.9;
  if(h.dropped<h.troops&&h.t>0.9+h.dropped*0.42)drop(h);
  if(h.t>h.hold&&h.dropped>=h.troops){h.st='out';h.t=0;h.v=0;h.ex=Math.atan2(h.org[0]-h.lz[0],h.org[1]-h.lz[1]);speak(h,'lift')}}
 else if(h.st==='out'){if(h.t>1.6)yr=turn(h,h.ex,0.55,dt);h.v=Math.min(CRUISE*1.05,h.v+dt*(h.t<2?2:7));
  h.x+=Math.sin(h.yaw)*h.v*dt;h.z+=Math.cos(h.yaw)*h.v*dt;const g=Math.max(gh(h.x,h.z),gh(h.x+Math.sin(h.yaw)*40,h.z+Math.cos(h.yaw)*40));h.y=Math.max(h.y,Math.min(g+AGL+10,h.y+dt*(h.t<3?5:9)));
  pt=h.t<1.5?0.05:0.2;live=h.t<9;if(Math.hypot(h.x-h.lz[0],h.z-h.lz[1])>FAR+120||h.t>70){h.st='off';return}}
 else if(h.st==='fall'){h.fall+=dt;const g=gh(h.x,h.z);
  if(h.mode==='tail'){h.ta=Math.min(7,h.ta+dt*3.2);h.yaw+=h.ta*dt;h.vy=Math.max(-15,(h.vy||0)-dt*(h.y-g>25?7:4.5));h.vx*=Math.exp(-dt*0.5);h.vz*=Math.exp(-dt*0.5);pt=0.12+Math.sin(h.fall*3)*0.08;h.roll=Math.sin(h.fall*2.2)*0.22;h.rs=Math.max(20,h.rs-dt*3)}
  else{h.vy-=9.8*dt;pt=Math.min(0.75,h.pitch+dt*0.5);h.roll+=dt*1.3;h.rs=Math.max(3,h.rs-dt*12)}
  h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;h.fxT-=dt;if(h.fxT<=0){h.fxT=0.07;if(!A.HEADLESS){A.fx('dark',h.x,h.y+0.8,h.z,rnd(-1,1),rnd(0,1.5),rnd(-1,1),4,1.4,1.6);if(h.mode==='kill')A.fx('fire',h.x,h.y+0.4,h.z,rnd(-1,1),rnd(-1,1),rnd(-1,1),0.5,1.6,1.4)}}
  if(h.y<=g+1.2||h.fall>25){crash(h);place(h,0);return}}
 else if(h.st==='wreck'){h.fxT-=dt;const k=1-h.t/h.life;if(h.fxT<=0&&k>0){h.fxT=0.13/Math.max(0.3,k);if(!A.HEADLESS){A.fx('fire',h.x+rnd(-2,2),h.y+0.4,h.z+rnd(-2.5,2.5),rnd(-0.4,0.4),rnd(1.5,3),rnd(-0.4,0.4),0.8,1.5*k+0.4,1.2);if(Math.random()<0.6)A.fx('dark',h.x+rnd(-1,1),h.y+2,h.z+rnd(-1,1),rnd(-0.5,0.5),rnd(2,4),rnd(-0.5,0.5),7,1.8,1.5)}}
  if(h.t>h.life){h.y-=dt*0.5;if(h.t>h.life+5)h.st='off'}place(h,0);return}
 if(h.st!=='fall'){h.vx=(h.x-x0)/(dt||1);h.vy=(h.y-y0)/(dt||1);h.vz=(h.z-z0)/(dt||1);h.pitch+=(pt-h.pitch)*Math.min(1,dt*1.6);h.roll+=(cl(-yr*0.55,-0.45,0.45)-h.roll)*Math.min(1,dt*2)}
 else h.pitch+=(pt-h.pitch)*Math.min(1,dt*2);
 if(h.hp<60&&h.st!=='fall'){h.smk-=dt;if(h.smk<=0&&!A.HEADLESS){h.smk=h.hp<30?0.08:0.18;const w=toW(h,0,-1.2);A.fx('dark',w[0],h.y+1.6,w[1],h.vx*0.3,1,h.vz*0.3,3,0.9,1.3)}}
 guns(h,dt,live&&h.st!=='fall');nvaFire(h,dt);place(h,dt);hearRotor(h)}
function drop(h){const sd=h.dropped%2?1:-1,w=toW(h,sd*rnd(2.6,3.4),rnd(-1.5,1.8));h.dropped++;if(!A.spawnInf)return;
 const s=A.spawnInf('US');if(!s)return;s.x=w[0];s.z=w[1];s.y=A.H(s.x,s.z);s.goal=null;s.heli=1;s.shootT=rnd(0.6,1.8);if(s.mesh)s.mesh.position.set(s.x,s.y,s.z);H.st.troops++}
function nvaFire(h,dt){if(h.st==='fall')return;h.nf-=dt;if(h.nf>0)return;h.nf=0.4;if(h.y-gh(h.x,h.z)>50)return;let n=0;for(const q of A.inf)if(q.alive&&q.team==='GER'&&!q.ride&&Math.abs(q.x-h.x)<200&&Math.abs(q.z-h.z)<200)n++;if(!n)return;
 if(Math.random()<Math.min(0.22,0.025*n)){const w=toW(h,rnd(-1.2,1.2),rnd(-6,3));A.burst('ping',w[0],h.y+rnd(-0.8,0.8),w[1]);if(window.SFX&&SFX.ping&&Math.random()<0.5)SFX.ping({x:w[0],y:h.y,z:w[1]});h.by='nva';hurt(h,rnd(1,3),false,'nva')}
 if(Math.random()<0.0035*Math.min(n,6)){const w=toW(h,0,rnd(-9,1));A.burst('he',w[0],h.y,w[1],0.7);if(window.SFX&&SFX.heBurst)SFX.heBurst({x:w[0],y:h.y,z:w[1]},0.8);h.by='nva';hurt(h,rnd(30,60),Math.random()<0.4,'nva',false)}}
function place(h,dt){h.spk.x=h.x;h.spk.y=h.y-1.2;h.spk.z=h.z;if(h.spk.sayT>0)h.spk.sayT-=dt;if(h.own.pos.set)h.own.pos.set(h.x,h.y,h.z);if(!h.g)return;
 h.g.position.set(h.x,h.y,h.z);h.g.rotation.set(h.pitch,h.yaw,h.roll);if(h.st!=='wreck'){h.ra+=h.rs*dt;h.rot.rotation.y=h.ra;if(h.tr&&h.tr.visible)h.tr.rotation.x+=dt*h.rs*5.3;h.disc.material.opacity=0.13*cl(h.rs/34,0,1)}}
// ---------- real blades: snd/rotor.js, loops cut from UH-1 recordings. near = close by, with the engine; whop = the blows alone, one clock with near;
// down = engine whining down with the blades out of rhythm. Loaded with the first helicopter; until then the built-in slap below plays ----------
let RS=null,rsBusy=0;
A.rotorSnd=function(c){if(RS&&RS.c===c)return RS.near&&RS.whop&&RS.down?RS:null;if(A.HEADLESS||!c)return null;const S=window.ROTOR_SND;
 if(!S){if(!rsBusy){rsBusy=1;const s=document.createElement('script');s.src='snd/rotor.js';s.async=true;s.onerror=()=>{setTimeout(()=>{rsBusy=0},15000)};(document.head||document.body).appendChild(s)}return null}
 const R=RS={c};for(const k of['near','whop','down','crash']){const t=atob(S[k]),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);
  c.decodeAudioData(u.buffer,b=>{const n=S[k+'N'];if(!n){R[k]=b;return}const r=b.sampleRate,a=Math.round(S.pad*S.beat*r),N=Math.round(n*S.beat*r),o=c.createBuffer(1,N,r);o.getChannelData(0).set(b.getChannelData(0).subarray(a,a+N));R[k]=o},()=>{})}
 return null};
// the ship hits the ground: blades, airframe, fuel, scrap
A.heliCrashSnd=function(x,y,z){const c=ctx();if(!c||!SFX.ambOut||!A.rotorSnd(c)||!RS.crash)return;try{const d=camD(x,y,z),s=c.createBufferSource(),g=c.createGain(),lp=c.createBiquadFilter();s.buffer=RS.crash;g.gain.value=2.2*Math.min(1,45/(d+20));lp.type='lowpass';lp.frequency.value=Math.max(500,15000*Math.exp(-d/220));s.connect(lp);lp.connect(g);g.connect(SFX.ambOut);s.start(c.currentTime+d/343)}catch(e){}};
// ---------- rotor (stand-in): a looped buffer of blade slaps, two a turn (the first harder), with a low thump; doppler, distance lowpass, pan ----------
function rotorBuf(c){if(RB&&RB.c===c)return RB.b;const sr=22050,n=16,per=1/REV,N=Math.round(sr*per*n),b=c.createBuffer(1,N,sr),d=b.getChannelData(0);let lp=0,lp2=0;
 for(let i=0;i<N;i++){const nz=Math.random()*2-1;lp+=(nz-lp)*0.08;d[i]=lp*0.25} // turbine and wash
 for(let k=0;k<n*2;k++){const t0=Math.round(k*per/2*sr),amp=(k%2?0.62:1)*rnd(0.88,1.1),L=Math.round(0.11*sr);for(let j=0;j<L;j++){const t=j/sr,nz=Math.random()*2-1;lp2+=(nz-lp2)*0.32;
  d[(t0+j)%N]+=amp*(lp2*1.5*Math.exp(-t/0.013)+Math.sin(2*Math.PI*(62+40*Math.exp(-t/0.02))*t)*0.95*Math.exp(-t/0.045))}}
 let m=0;for(let i=0;i<N;i++)m=Math.max(m,Math.abs(d[i]));if(m>0)for(let i=0;i<N;i++)d[i]*=0.9/m;RB={c,b};return b}
function vStart(h){const c=ctx();if(!c||h.V||!SFX.ambOut)return;try{const R=A.rotorSnd(c),s=c.createBufferSource();s.buffer=R?R.whop:rotorBuf(c);s.loop=true;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=800;
 const g=c.createGain();g.gain.value=0.0001;const w=c.createOscillator();w.type='sine';w.frequency.value=1650;const wg=c.createGain();wg.gain.value=0.01;w.connect(wg);wg.connect(lp);
 const sg=c.createGain(),x=[];s.connect(sg);sg.connect(lp);let ng=null;if(R){const n=c.createBufferSource();n.buffer=R.near;n.loop=true;ng=c.createGain();ng.gain.value=0;n.connect(ng);ng.connect(lp);n.start();x.push(n)}
 const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=25;lp.connect(hp);hp.connect(g);let out=g;if(c.createStereoPanner){const p=c.createStereoPanner();g.connect(p);out=p;h.pan=p}out.connect(SFX.ambOut);s.start(0,Math.random()*2);w.start();h.V={s,w,lp,hp,g,out,sg,ng,x,real:!!R}}catch(e){h.V=null}}
function vStop(h){const V=h.V;h.V=null;const c=ctx();if(!V||!c)return;try{const t=c.currentTime;V.g.gain.cancelScheduledValues(t);V.g.gain.setTargetAtTime(0.0001,t,0.15);V.s.stop(t+1);V.w.stop(t+1);for(const q of V.x||[])try{q.stop(t+1)}catch(e){}V.s.onended=()=>{try{V.out.disconnect();V.g.disconnect()}catch(e){}}}catch(e){}}
function panOf(x,z){const cam=A._cam,c=A.camPos;if(!cam||!c)return 0;const e=cam.matrixWorld.elements,rl=Math.hypot(e[0],e[2])||1,dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz)||1;return cl((dx*e[0]+dz*e[2])/rl/d,-1,1)*0.85}
function hearRotor(h){const V=h.V,c=ctx();if(!V||!c||!A.camPos)return;const P=A.camPos,dx=h.x-P.x,dy=h.y-P.y,dz=h.z-P.z,d=Math.hypot(dx,dy,dz)||1,t=c.currentTime,q=H.quiet?0:1;
 if(!V.real&&A.rotorSnd(c)){vStop(h);vStart(h);return} // the recording has arrived
 const vr=-(h.vx*dx+h.vy*dy+h.vz*dz)/d,k=Math.min(1,50/(d+12));try{if(V.real){V.ng.gain.setTargetAtTime(h.st==='fall'?0.15:1.2*Math.exp(-d/130),t,0.15);V.hp.frequency.setTargetAtTime(25+110*cl((d-120)/400,0,1),t,0.2); // far away only the thin beat of the blades carries
  V.sg.gain.setTargetAtTime(h.st==='fall'?0.2:1.3+0.8*cl(Math.abs(h.roll||0)*2+Math.max(0,-(h.vy||0))*0.08,0,1),t,0.15);
  if(h.st==='fall'&&!V.dn){V.dn=c.createBufferSource();V.dn.buffer=RS.down;V.dg=c.createGain();V.dg.gain.value=2.2;V.dn.connect(V.dg);V.dg.connect(V.lp);V.dn.start();V.x.push(V.dn)}}
  V.g.gain.setTargetAtTime(Math.max(0.0001,2.6*Math.pow(k,1.2)*q*(V.dn?1:h.rs/34)),t,0.08);V.lp.frequency.setTargetAtTime(260+9000*Math.exp(-d/160),t,0.1);
 V.s.playbackRate.setTargetAtTime(cl(343/(343-cl(vr,-200,200)),0.7,1.5)*(0.7+0.3*h.rs/34),t,0.08);if(h.pan)h.pan.pan.setTargetAtTime(panOf(h.x,h.z),t,0.08)}catch(e){}}
// ---------- music from the lead ship: the songs in music/heli/tracks.js (or a synthesized placeholder if that list is empty) ----------
// A song is {name, pack, at}: pack = snd/<pack>.js (mp3 in base64, loaded only for a Vietnam match, one song ahead), at = second to start from,
// set so the loudest stretch plays while the ship lands. A plain file name in music/heli/ works too. Every song plays once before any repeats.
const songs=()=>(window.HELI_TRACKS||[]).filter(Boolean),sid=f=>f.pack||String(f);let nextSong=null;const songBusy={};
function pickSong(){const L=songs();if(!L.length)return null;let done=[];try{done=JSON.parse(localStorage.getItem('ahHeliBag'))||[]}catch(e){}if(!Array.isArray(done))done=[];const last=done[done.length-1];
 let left=L.filter(f=>!done.includes(sid(f)));if(!left.length){done=[];left=L.filter(f=>sid(f)!==last);if(!left.length)left=L}
 return {f:left[Math.random()*left.length|0],done}}
function songPack(n){if((window.HELI_SONGS||{})[n]||songBusy[n]||A.HEADLESS)return;songBusy[n]=1;const s=document.createElement('script');s.src='snd/'+n+'.js';s.async=true;s.onload=s.onerror=()=>{songBusy[n]=0};(document.head||document.body).appendChild(s)}
function prepSong(){if(!musicOn()||A.HEADLESS)return;if(!nextSong)nextSong=pickSong();if(nextSong&&nextSong.f.pack)songPack(nextSong.f.pack)}
// the music gives way to the player's own gun and to every voice, on top of the general ducking
let ownT=0,ownL=1;const talk={};
function musDuck(){const now=performance.now();let l=1;for(const k in talk)if(now<talk[k])l=0.55;return now<ownT?Math.min(l,ownL):l}
if(window.SFX&&SFX.duck){const d0=SFX.duck;SFX.duck=function(who,level){if(Number.isFinite(level)&&level<1)talk[who]=performance.now()+9000;else delete talk[who];return d0.apply(this,arguments)}}
if(A.spawnShell){const f0=A.spawnShell;A.spawnShell=function(o,p,v,type){if(o&&o.isPlayer&&MU.h&&!(A.FLY&&A.FLY.door)){const mg=type==='MG',now=performance.now(),t=now+(mg?350:1100),l=mg?0.4:0.2;ownL=now<ownT?Math.min(ownL,l):l;ownT=Math.max(ownT,t);duckNow()}return f0.apply(this,arguments)}}
function duckNow(){const c=ctx();if(!c||!MU.dk||MU.c!==c)return;const l=musDuck();if(l===MU.dl)return;MU.dk.gain.setTargetAtTime(l,c.currentTime,l<MU.dl?0.012:0.3);MU.dl=l}
function musicStart(h){if(MU.h||!musicOn())return;const c=ctx();if(!c||!SFX.musOut)return;MU.h=h;MU.c=c;MU.t=0;MU.dl=1;
 try{MU.hp=c.createBiquadFilter();MU.hp.type='highpass';MU.hp.frequency.value=560;MU.lp=c.createBiquadFilter();MU.lp.type='lowpass';MU.lp.frequency.value=2600;
  const horn=c.createBiquadFilter();horn.type='peaking';horn.frequency.value=1700;horn.Q.value=0.8;horn.gain.value=4; // the bark of a loudspeaker
  MU.dk=c.createGain();MU.g=c.createGain();MU.g.gain.value=0.0001;MU.lp.connect(MU.hp);MU.hp.connect(horn);horn.connect(MU.dk);MU.dk.connect(MU.g);let out=MU.g;if(c.createStereoPanner){MU.pan=c.createStereoPanner();MU.g.connect(MU.pan);out=MU.pan}out.connect(SFX.musOut);MU.out=out}catch(e){for(const k of Object.keys(MU))delete MU[k];return}
 prepSong();const n=nextSong;nextSong=null;if(!n){MU.gen=true;genStart(c);return}
 try{localStorage.setItem('ahHeliBag',JSON.stringify(n.done.concat(sid(n.f))))}catch(e){}MU.song=n.f;H.st.song=n.f.name||sid(n.f);
 if(!n.f.pack)try{const el=new Audio();el.loop=true;el.preload='auto';el.src='music/heli/'+String(n.f).split('/').map(encodeURIComponent).join('/');MU.el=el;
   if(location.protocol!=='file:'&&c.createMediaElementSource){MU.src=c.createMediaElementSource(el);MU.src.connect(MU.lp)}else{MU.direct=true;el.volume=0} // file:// pages can't route a track through Web Audio: plain volume then
   const p=el.play();if(p&&p.catch)p.catch(()=>{})}catch(e){musicStop(0)}}
// the song's pack may still be on its way: decode it when it is there, and join in where the song would be by now
function songStep(c){const f=MU.song;if(!f||!f.pack||MU.bs)return;
 if(!MU.dec){const b=(window.HELI_SONGS||{})[f.pack];if(!b)return;const me=MU.dec={},s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);c.decodeAudioData(u.buffer,x=>{me.b=x},()=>{});return}
 if(!MU.dec.b)return;const s=MU.bs=c.createBufferSource();s.buffer=MU.dec.b;s.loop=true;s.connect(MU.lp);s.start(0,((f.at||0)+MU.t)%s.buffer.duration)}
function musicStep(dt){const h=MU.h;if(!h)return;const c=ctx();if(!c)return;if(MU.c!==c){musicStop(0);return}MU.t+=dt;
 if(MU.gen&&!MU.bs){if(genStep()){try{MU.bs=c.createBufferSource();MU.bs.buffer=GEN.b;MU.bs.loop=true;MU.bs.connect(MU.lp);MU.bs.start(0,Math.random()*8)}catch(e){}}}
 try{songStep(c)}catch(e){}
 if(h.st==='off'||h.st==='wreck'||h.st==='fall'){musicStop(0.4);return}
 const P=A.camPos;if(!P)return;const dx=h.x-P.x,dy=h.y-P.y,dz=h.z-P.z,d=Math.hypot(dx,dy,dz)||1;if(h.st==='out'&&d>FAR*0.9){musicStop(1.5);return}
 const near=Math.exp(-d/150),v=MUSV*Math.pow(Math.min(1,80/(d+20)),1.1)*Math.min(1,MU.t/3)*(H.quiet?0:1),t=c.currentTime,vr=-(h.vx*dx+h.vy*dy+h.vz*dz)/d;
 try{duckNow();if(MU.direct&&MU.el)MU.el.volume=cl(v*0.5*musDuck(),0,1);
  else{MU.g.gain.setTargetAtTime(Math.max(0.0001,v),t,0.12);MU.lp.frequency.setTargetAtTime(2400+11000*near,t,0.15);MU.hp.frequency.setTargetAtTime(560-430*near,t,0.15);if(MU.pan)MU.pan.pan.setTargetAtTime(panOf(h.x,h.z),t,0.1);
   const rate=cl(343/(343-cl(vr,-60,60)),0.85,1.2);if(MU.bs)MU.bs.playbackRate.setTargetAtTime(rate,t,0.15)}}catch(e){}
 if(MU.el){if(H.quiet&&!MU.el.paused)MU.el.pause();else if(!H.quiet&&MU.el.paused&&MU.t>0.5){const p=MU.el.play();if(p&&p.catch)p.catch(()=>{})}}}
function musicStop(tau){const c=ctx();const el=MU.el,bs=MU.bs,g=MU.g,out=MU.out,src=MU.src;for(const k of Object.keys(MU))if(k!=='lastF')delete MU[k];
 try{if(c&&g){const t=c.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0.0001,t,Math.max(0.03,tau||0))}}catch(e){}
 setTimeout(()=>{try{if(el){el.pause();el.removeAttribute('src');el.load&&el.load()}if(bs)bs.stop();if(src)src.disconnect();if(out)out.disconnect();if(g)g.disconnect()}catch(e){}},Math.max(50,(tau||0)*4000))}
// placeholder: an original loopable 60s-rock instrumental (fuzz rhythm guitar, bass, organ stabs, drums and tambourine), written into a buffer a slice a frame
const GEN={};
function genStart(c){if(GEN.b&&GEN.c===c)return;if(GEN.c===c&&GEN.ev)return;const sr=22050,bpm=132,bt=60/bpm,bars=12,N=Math.round(sr*bt*4*bars);
 GEN.c=c;GEN.sr=sr;GEN.N=N;GEN.L=new Float32Array(N);GEN.R=new Float32Array(N);GEN.b=null;GEN.i=0;const ev=GEN.ev=[];
 const E2=82.41,prog=[0,0,3,5,0,0,-2,5,-4,-2,0,0],f=(s)=>E2*Math.pow(2,s/12),pent=[0,3,5,7,10,12,15];
 for(let b=0;b<bars;b++){const r=prog[b],t0=b*4*bt;
  for(let e=0;e<8;e++){const t=t0+e*bt/2;ev.push(['bass',t,f(r+(e===7?12:0)),bt*0.45]);ev.push(['tamb',t,0,0.06])}
  for(const [e,len] of[[0,0.9],[1.5,0.45],[2,0.9],[3.5,0.4]])ev.push(['gtr',t0+e*bt,f(r+12),len*bt]);
  ev.push(['kick',t0,0,0.3]);ev.push(['kick',t0+2*bt,0,0.3]);if(b%2)ev.push(['kick',t0+2.5*bt,0,0.3]);ev.push(['snare',t0+bt,0,0.25]);ev.push(['snare',t0+3*bt,0,0.25]);
  if(b%4===3){ev.push(['snare',t0+3.5*bt,0,0.15]);ev.push(['snare',t0+3.75*bt,0,0.15])}
  if(b<4||b>=8){const lick=b%2?[[0,5],[0.5,3],[1,0],[2.5,3]]:[[0,7],[0.75,10],[1.5,12],[2,10],[3,7]];for(const [o,s] of lick)ev.push(['lead',t0+o*bt,f(24+(r>=0?0:0)+s),bt*0.55])}
  else ev.push(['organ',t0,f(r+12),bt*3.6])}
 ev.push(['fx',0,0,0])}
function genStep(){if(GEN.b)return true;if(!GEN.ev)return false;const sr=GEN.sr,N=GEN.N,Lc=GEN.L,Rc=GEN.R;let done=0;
 while(GEN.i<GEN.ev.length&&done<40){const [k,t0,fq,len]=GEN.ev[GEN.i++];done++;const s0=Math.round(t0*sr),n=Math.round(len*sr);let ph=0,ph2=0,ph3=0,lp=0;
  if(k==='fx'){ // slapback echo, then into a buffer
   const D=Math.round(0.118*sr);for(let i=0;i<N;i++){const j=(i-D+N)%N;Lc[i]+=Rc[j]*0.22;Rc[i]+=Lc[j]*0.18}let m=0;for(let i=0;i<N;i++)m=Math.max(m,Math.abs(Lc[i]),Math.abs(Rc[i]));const g=m>0?0.85/m:1;
   try{const b=GEN.c.createBuffer(2,N,sr);const a=b.getChannelData(0),c2=b.getChannelData(1);for(let i=0;i<N;i++){a[i]=Lc[i]*g;c2[i]=Rc[i]*g}GEN.b=b}catch(e){GEN.b=null;GEN.ev=null}return!!GEN.b}
  for(let j=0;j<n;j++){const i=(s0+j)%N,t=j/sr;let l=0,r=0;
   if(k==='bass'){ph+=fq/sr;const x=(ph%1)*2-1;lp+=(x-lp)*0.12;const v=lp*0.55*Math.min(1,t*200)*Math.exp(-t*3.5);l=v;r=v}
   else if(k==='gtr'){ph+=fq/sr;ph2+=fq*1.4983/sr;ph3+=fq*2.003/sr;const x=((ph%1)+(ph2%1)+(ph3%1))*0.66-1;const y=Math.tanh(x*5)*0.28*Math.min(1,t*300)*Math.exp(-t*(len<0.3?9:2.6));lp+=(y-lp)*0.45;l=lp;r=lp*0.45}
   else if(k==='lead'){const vib=1+0.006*Math.sin(t*34);ph+=fq*vib/sr;const x=(ph%1)<0.5?1:-1;lp+=(x-lp)*0.25;const v=Math.tanh(lp*3)*0.16*Math.min(1,t*120)*Math.exp(-t*2);l=v*0.4;r=v}
   else if(k==='organ'){ph+=fq/sr;ph2+=fq*1.5/sr;ph3+=fq*2/sr;const v=(Math.sin(ph*6.283)+0.6*Math.sin(ph2*6.283)+0.5*Math.sin(ph3*6.283)+0.25*Math.sin(ph*12.566))*0.07*Math.min(1,t*40)*(1-0.3*t/len)*(1+0.15*Math.sin(t*38));l=v*0.7;r=v}
   else if(k==='kick'){const v=Math.sin(2*Math.PI*(50*t+70*(1-Math.exp(-t*30))/30))*0.7*Math.exp(-t*12);l=v;r=v}
   else if(k==='snare'){const nz=Math.random()*2-1;lp+=(nz-lp)*0.6;const v=((nz-lp)*0.45*Math.exp(-t*16)+Math.sin(2*Math.PI*190*t)*0.25*Math.exp(-t*25));l=v;r=v*0.9}
   else if(k==='tamb'){const nz=Math.random()*2-1;lp+=(nz-lp)*0.85;const v=(nz-lp)*0.13*Math.exp(-t*45);l=v*0.6;r=v}
   Lc[i]+=l;Rc[i]+=r}}
 return false}
// ---------- per match ----------
function update(dt){if(!on()){if(H&&H.list.length)dispose();return}if(!H||H.M!==A.M||H.scene!==A.scene)reset();H.last=Date.now();if(H.quiet){H.quiet=false}
 if(H.next<40)A.rotorSnd(ctx());if(H.next<40&&!MU.h)prepSong(); // the next song loads before the next ship
 H.cd-=dt;H.next-=dt;if(H.next<=0){H.next=rnd(90,180);if(!H.list.some(h=>h.st==='wait'||h.st==='in'||h.st==='land'||h.st==='out'||h.st==='fall'))wave()}
 for(const h of H.list)stepHeli(h,dt);if(H.list.length)shells(dt);
 for(let i=H.list.length-1;i>=0;i--){const h=H.list[i];if(h.st==='off'){vStop(h);if(MU.h===h)musicStop(1);unmesh(h);H.list.splice(i,1)}}
 musicStep(dt);if(MU.gen&&!MU.h&&GEN.ev&&!GEN.b)genStep()}
function dispose(){if(!H)return;for(const h of H.list){vStop(h);unmesh(h)}H.list=[];musicStop(0.2)}
// paused (menu open, tab hidden): the game loop stops calling update, so the rotors and the music go quiet until it runs again
setInterval(()=>{if(!H||H.quiet||!H.list.length)return;if(Date.now()-H.last>450){H.quiet=true;for(const h of H.list)hearRotor(h);if(MU.el&&!MU.el.paused)MU.el.pause();const c=ctx();if(c&&MU.g)try{MU.g.gain.setTargetAtTime(0.0001,c.currentTime,0.05)}catch(e){}}},250);
// runs inside the game step, after shells and infantry have moved
if(A.step){const s0=A.step;A.step=function(dt){s0.apply(this,arguments);try{update(dt)}catch(e){console.warn('helis',e);dispose();H=null}}}
if(A.ambience&&A.ambience.dispose){const d0=A.ambience.dispose;A.ambience.dispose=function(){d0.apply(this,arguments);dispose()}}
// force a drop now: {n:1|2, near:true (land ~70 m in front of the player), dist}; shoot(i,'tail'|'kill') knocks ship i down
A.helis={update,dispose,force(o){if(!on())return false;if(!H||H.M!==A.M||H.scene!==A.scene)reset();wave(o||{});for(const h of H.list)if(h.st==='wait'&&o&&o.at){h.x=h.lz[0]-Math.sin(h.yaw)*o.at;h.z=h.lz[1]-Math.cos(h.yaw)*o.at;h.y=gh(h.x,h.z)+AGL}return true},
 shoot(i,mode){const h=H&&H.list.filter(o=>o.st!=='wreck'&&o.st!=='off')[i||0];if(h){if(h.st==='wait'){h.st='in';if(h.g)h.g.visible=true}down(h,mode||'tail')}return!!h},
 get state(){return H},get music(){return MU},get gen(){return GEN},LINES};
// Settings: 'Helicopter music' switch (kept in localStorage, on unless switched off)
function wire(){const b=document.getElementById('heliMus');if(!b)return;const ui=()=>{const o=musicOn();b.textContent='Helicopter music: '+(o?'on':'off');b.classList.toggle('on',o)};
 b.addEventListener('click',()=>{try{localStorage.setItem('ahHeliMus',musicOn()?'0':'1')}catch(e){}ui();if(!musicOn())musicStop(0.3)});ui()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
})(window.AH);
