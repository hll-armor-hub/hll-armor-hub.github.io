// Blood and body damage on soldiers and bailed-out crew. Everything comes from fixed pools: loose parts, stains, wounds.
// Two switches in Settings: A.sel.gore (wounds, lost limbs, bodies coming apart) and A.sel.blood (spray, pools, splatter on walls).
(function(A){
const T=window.THREE,r=(a,b)=>A.rand(a,b),gore=()=>A.sel&&A.sel.gore!==false,blood=()=>A.sel&&A.sel.blood!==false;
const RED=0x4a0b07,MEAT=0x471410;let S=null;
const Z=new T.Vector3(0,0,1),v1=new T.Vector3(),v2=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),m1=new T.Matrix4(),near=[];
// a ragged splash, flat, facing +z, with a few loose drops
function splashGeo(){const p=[],n=20,R=[];for(let i=0;i<n;i++)R.push(i%5===0?r(0.9,1.08):r(0.66,0.86));
 const fan=(x,y,k,rad,c)=>{for(let i=0;i<c;i++){const a=i/c*6.283,b=(i+1)/c*6.283;p.push(x,y,0,x+Math.cos(a)*rad(i)*k,y+Math.sin(a)*rad(i)*k,0,x+Math.cos(b)*rad((i+1)%c)*k,y+Math.sin(b)*rad((i+1)%c)*k,0)}};
 fan(0,0,1,i=>R[i],n);for(let i=0;i<5;i++){const a=r(0,6.283),d=r(1.15,1.6);fan(Math.cos(a)*d,Math.sin(a)*d,r(0.07,0.17),()=>1,5)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}
const init0=A.initFX;A.initFX=function(scene){init0(scene);if(A.HEADLESS){S=null;return}
 const lo=A.sel&&A.sel.q==='low',N=lo?45:100,mat=A.mat(RED,{side:1});mat.polygonOffset=true;mat.polygonOffsetFactor=-4;mat.polygonOffsetUnits=-4;
 const im=new T.InstancedMesh(splashGeo(),mat,N);im.frustumCulled=false;im.count=0;scene.add(im);
 S={scene,im,N,st:[],head:0,gibs:[],max:lo?16:36,free:[],wounds:[],maxW:lo?30:70}};
// ---- stains: ground and walls, oldest reused first ----
function stain(x,y,z,n,size,life){if(!S||!blood())return;const o={x,y,z,n:n.clone(),size,t:0,life:life||r(35,45),a:r(0,6.283),grow:0};
 if(S.st.length<S.N){o.i=S.st.length;S.st.push(o);S.im.count=S.st.length}else{o.i=S.head;S.st[S.head]=o;S.head=(S.head+1)%S.N}put(o,1);return o}
function put(o,k){q1.setFromUnitVectors(Z,o.n);q2.setFromAxisAngle(Z,o.a);q1.multiply(q2);const s=o.size*k;m1.compose(v1.set(o.x+o.n.x*0.03,o.y+o.n.y*0.03,o.z+o.n.z*0.03),q1,v2.set(s,s,s));S.im.setMatrixAt(o.i,m1);S.im.instanceMatrix.needsUpdate=true}
A.stainsOff=(x,z,r)=>{if(!S)return;for(const o of S.st)if(Math.hypot(o.x-x,o.z-z)<r){o.x=0;o.y=-90;o.z=0;put(o,1)}};
function pool(x,z,size){if(A.isWater(x,z))return null;const o=stain(x,A.H(x,z)+0.03,z,A.normalAt(x,z),size);if(o)o.grow=1;return o}
// blood carried on past the body: whatever wall stands behind it within a few metres gets it
const nn=new T.Vector3();function wallSplash(p,d,n,reach){if(!S||!blood())return;const l=Math.hypot(d.x,d.y,d.z)||1;for(let i=0;i<n;i++){const dx=d.x/l+r(-0.22,0.22),dy=d.y/l+r(-0.2,0.25),dz=d.z/l+r(-0.22,0.22),q=Math.hypot(dx,dy,dz);let b=reach||5,hit=false;
  A.solidsNear(p.x,p.z,b,near);for(const o of near){const t=A.rayBox(p.x,p.y,p.z,dx/q,dy/q,dz/q,o,b,nn);if(t>0.02&&t<b){b=t;hit=true;v2.copy(nn)}}
  if(hit&&Math.abs(v2.y)<0.7){const nrm=v2.clone();stain(p.x+dx/q*b,p.y+dy/q*b,p.z+dz/q*b,nrm,r(0.18,0.5)*(1.25-b/((reach||5)*1.6)))}}}
function spray(p,d,n,k){if(!blood()||A.HEADLESS)return;for(let i=0;i<n;i++)A.fx('blood',p.x,p.y,p.z,d.x*r(1,6)*k+r(-1.4,1.4),d.y*r(1,4)*k+r(0.3,2.6),d.z*r(1,6)*k+r(-1.4,1.4),r(0.45,0.9),r(0.06,0.15),0,11)}
// ---- wounds: small dark holes fixed to a body part ----
const HOLE=(()=>{const g=new T.IcosahedronGeometry(.62,0),P=g.attributes.position,h=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q)};for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=.78+.4*h(Math.round(x*40)+Math.round(y*40)*3,Math.round(z*40));P.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g})();
function wound(part,x,y,z,s,face){if(!S)return;let w;if(S.wounds.length>=S.maxW){w=S.wounds.shift();if(w.parent)w.parent.remove(w)}else w=new T.Mesh(HOLE,A.mat(0xffffff,{}));w.material=A.mat(blood()?0x3a0806:0x1c1714,{});
 if(face)w.scale.set(s,s,0.025);else w.scale.set(0.025,s,s);w.position.set(x,y,z);w.rotation.z=face?r(0,1.5):0;part.add(w);S.wounds.push(w)}
A.mendBody=m=>{if(!m.hips)return;m.head.visible=true;for(const a of m.arms)a.visible=true;for(const l of m.legs)l.visible=true;m.tor.geometry=m.geo.tor;m.traverse(o=>{if(o.userData.cap)o.visible=false});if(S)for(let i=S.wounds.length-1;i>=0;i--){let p=S.wounds[i].parent;while(p&&p!==m)p=p.parent;if(p===m){S.wounds[i].parent.remove(S.wounds[i]);S.wounds.splice(i,1)}}};
// raw stump left where a part came off
function cap(par,x,y,z,s){let c=par.children.find(o=>o.userData.cap&&!o.visible);if(!c){c=new T.Mesh(HOLE,A.mat(MEAT,{}));c.userData.cap=1;par.add(c)}c.material=A.mat(blood()?MEAT:0x2b2320,{});c.visible=true;c.position.set(x,y,z);c.scale.set(s,s*0.6,s)}
// ---- loose parts ----
function gib(mesh,vel,spin){if(!S)return;mesh.updateWorldMatrix(true,false);let g=S.free.pop();if(!g){if(S.gibs.length>=S.max){g=S.gibs.shift().m;S.scene.remove(g)}else{g=new T.Mesh(mesh.geometry,mesh.material);const c=new T.Mesh(HOLE,A.mat(MEAT,{}));c.scale.set(0.12,0.05,0.13);g.add(c);if(A.shadows)g.castShadow=true}}
 g.geometry=mesh.userData.whole||mesh.geometry;g.material=mesh.material;mesh.matrixWorld.decompose(g.position,g.quaternion,g.scale);g.children[0].material=A.mat(blood()?MEAT:0x2b2320,{});S.scene.add(g);
 S.gibs.push({m:g,v:vel,w:new T.Vector3(r(-1,1),r(-1,1),r(-1,1)).normalize(),s:spin||r(5,14),t:0,hit:0,sc:g.scale.x})}
const KINDS=['head','armL','armR','legL','legR'];
function partOf(m,k){return k==='head'?m.head:k==='armL'?m.arms[0]:k==='armR'?m.arms[1]:k==='legL'?m.legs[0]:m.legs[1]}
function lose(m,k,vel){const p=partOf(m,k);if(!p.visible)return false;gib(k==='head'?p:p.children[0],vel);p.visible=false;
 if(k==='head')cap(m.hips,0,0.64,0,0.17);else if(k[0]==='a')cap(m.hips,p.position.x*0.86,0.5,0.03,0.13);else cap(m,p.position.x,p.position.y-0.05,0,0.16);return true}
const kick=(d,f,up)=>new T.Vector3(d.x*f*r(0.5,1.2)+r(-1.6,1.6),(up||3)*r(0.6,1.4),d.z*f*r(0.5,1.2)+r(-1.6,1.6));
function apart(q,m,d,f){for(const k of KINDS){const p=partOf(m,k);if(p.visible)gib(k==='head'?p:p.children[0],kick(d,f,5+f*0.4))}gib(m.tor,kick(d,f*0.7,4+f*0.3),r(2,6));m.visible=false;q.gone=true;
 const c={x:q.x,y:q.y+1,z:q.z};spray(c,{x:d.x*0.6,y:0.8,z:d.z*0.6},22,1.4);pool(q.x,q.z,r(1.1,1.5));for(let i=0;i<4;i++)pool(q.x+r(-2,2),q.z+r(-2,2),r(0.2,0.5));for(let i=0;i<4;i++){const a=r(0,6.283);wallSplash(c,{x:d.x+Math.sin(a),y:0.1,z:d.z+Math.cos(a)},2,5)}}
// ---- the one entry point: q (soldier or crewman) was struck. kind MG, AP, HE, rifle, crush; p where; d which way; k how near an HE burst (0 on top of him, 1 at its edge)
A.wound=function(q,kind,p,d,k){if(!S)return;if(gore()&&window.SFX&&SFX.splat)SFX.splat(p);if(!d){const x=q.x-p.x,z=q.z-p.z,l=Math.hypot(x,z)||1;d={x:x/l,y:0.2,z:z/l}}else{const l=Math.hypot(d.x,d.y,d.z)||1;d={x:d.x/l,y:d.y/l,z:d.z/l}}
 const c={x:q.x,y:kind==='HE'||kind==='crush'?q.y+1:A.clamp(p.y,q.y+0.2,q.y+1.8),z:q.z},first=!q.hurt;q.hurt=(q.hurt||0)+1;
 spray(c,d,kind==='MG'?14:kind==='rifle'?10:kind==='crush'?16:24,kind==='AP'?1.6:1);if(kind!=='crush')wallSplash(c,d,kind==='MG'||kind==='rifle'?3:6,kind==='AP'?7:4.5);
 if(first){pool(q.x+d.x*0.4,q.z+d.z*0.4,kind==='rifle'?r(0.6,0.85):r(0.85,1.25));if(kind!=='rifle')pool(q.x+d.x*1.2+r(-0.4,0.4),q.z+d.z*1.2+r(-0.4,0.4),r(0.25,0.45))}else if(Math.random()<0.6)pool(q.x+r(-0.7,0.7),q.z+r(-0.7,0.7),r(0.2,0.4));
 if(!gore()||!q.mesh||q.gone)return;let m=q.mesh;
 if(!m.hips){ // the walking soldier is one solid mesh: swap in the jointed one
  const n=A.poseMesh(q.team,'body',q);if(!n)return;n.position.copy(m.position);n.rotation.set(0,q.yaw||0,0);A.scene.remove(m);A.scene.add(n);q.mesh=m=n;
  const fw=Math.sin(q.yaw||0)*d.x+Math.cos(q.yaw||0)*d.z;q.lie={dir:fw<-0.1?-1:1,p:[r(-0.1,0.15),r(-3,0.4),r(-3,0.4),r(-0.4,0.3),r(-0.3,0.4)],y:0,vy:0,vx:0,vz:0};if(A.gait)A.gait.fell(q)}
 const low=c.y-q.y<0.8,high=c.y-q.y>1.42,L=q.lie,yaw=m.rotation.y,face=Math.sin(yaw)*d.x+Math.cos(yaw)*d.z<0?1:-1,down=!first&&(q.deadT>0.4||q.st==='down');
 const holes=n=>{for(let i=0;i<n;i++){const z=down&&L?-L.dir*0.158:face*0.158,s=r(0.05,0.085);if(Math.random()<0.75){const x=r(-0.2,0.2),y=r(0.14,0.58);wound(m.hips,x,y,z,s,1);if(!down)wound(m.hips,x+r(-0.05,0.05),y+r(-0.05,0.05),-z,s*1.6,1)}else{const l=partOf(m,KINDS[1+Math.floor(Math.random()*4)]);if(l.visible)wound(l,0,r(-0.45,-0.1),z*0.62,s,1)}}};
 if(kind==='MG'||kind==='rifle'){holes(kind==='MG'?4:2);const u=Math.random(),mg=kind==='MG';if(A.hsHold===2);else if(!A.hsHold&&(high&&u<(mg?0.6:0.3)||u<(mg?0.15:0.05)))lose(m,'head',kick(d,3,3.4));else if(low?u<(mg?0.55:0.2):u<(mg?0.35:0.1))lose(m,low?(Math.random()<0.5?'legL':'legR'):(Math.random()<0.5?'armL':'armR'),kick(d,3,2.6));
  if(L&&first){const f=mg?r(1.5,3.2):r(0.8,1.8);L.vx=d.x*f;L.vz=d.z*f;L.vy=r(0.6,1.6)}}
 else if(kind==='crush'){holes(2);if(Math.random()<0.5){apart(q,m,d,3);return}lose(m,'legL',kick(d,2,1.5));if(Math.random()<0.7)lose(m,'legR',kick(d,2,1.5));m.tor.geometry=m.geo.hole;if(Math.random()<0.5)lose(m,Math.random()<0.5?'armL':'armR',kick(d,2,2));pool(q.x+r(-1,1),q.z+r(-1,1),r(0.6,1))}
 else if(kind==='AP'){if(Math.random()<0.55)apart(q,m,d,8);else{if(high)lose(m,'head',kick(d,8,4));else if(low){lose(m,'legL',kick(d,7,3));if(Math.random()<0.5)lose(m,'legR',kick(d,6,3))}else{m.tor.geometry=m.geo.hole;if(Math.random()<0.75)lose(m,Math.random()<0.5?'armL':'armR',kick(d,8,3))}if(L){L.vx=d.x*4;L.vz=d.z*4;L.vy=1.5}}}
 else if(kind==='HE'){if(k<0.7||k<0.95&&Math.random()<0.6){apart(q,m,d,9*(1.3-k));return}holes(4);if(Math.random()<0.9)lose(m,KINDS[Math.floor(Math.random()*5)],kick(d,6,5));if(Math.random()<0.6)lose(m,KINDS[1+Math.floor(Math.random()*4)],kick(d,6,5));
  if(L){const f=7*(1.7-k);L.vx=d.x*f;L.vz=d.z*f;L.vy=r(4,7)*(1.6-k)}else if(q.st&&q.st!=='down'){q.drop=[q.x,q.y+0.4,q.z];q.gx=q.x+d.x*3;q.gz=q.z+d.z*3}}
 if(q.st&&q.st!=='down'&&kind==='AP'){q.drop=[q.x,q.y+0.2,q.z];q.gx=q.x+d.x*2;q.gz=q.z+d.z*2}};
// a man in the open hatch takes a tank shell: nothing left but red mist drifting off the turret, the odd scrap and a wet streak downrange. False when gore is off
A.redMist=function(q,p,d){if(!S||!gore())return false;if(window.SFX&&SFX.splat)SFX.splat(p);const c={x:q.x,y:q.y+1.35,z:q.z},m=q.mesh;
 if(m&&m.hips){for(const k of['head','armL','armR'])if(Math.random()<0.75){const b=partOf(m,k);if(b.visible)gib(k==='head'?b:b.children[0],kick(d,11,6))}m.visible=false}q.gone=true;
 if(blood()&&!A.HEADLESS){for(let i=0;i<34;i++){const f=Math.random(),k=r(0.5,11)*f,b=r(0.7,1.2);A.puff(c.x+r(-0.25,0.25),c.y+r(-0.55,0.4),c.z+r(-0.25,0.25),d.x*k+r(-1.5,1.5),d.y*k*0.5+r(-0.3,1.9),d.z*k+r(-1.5,1.5),r(1.1,2.9),r(0.22,0.5),r(0.45,1.1),[0.42*b,0.025,0.015],r(0.3,0.6))}
  spray(c,d,34,2.4);wallSplash(c,d,8,10);for(let i=0;i<5;i++){const k=r(2,9);pool(q.x+d.x*k+r(-1.2,1.2),q.z+d.z*k+r(-1.2,1.2),r(0.2,0.6))}}
 return true};
// a head hit by a big bullet: gone in pieces (headshot.js decides when). False when gore is off or there is none
let chunk=null;A.goreHead=function(q,d){if(!S||!gore()||!q.mesh||q.gone)return false;if(!q.mesh.hips)return false;const m=q.mesh;if(!m.head.visible)return false;m.head.updateWorldMatrix(true,false);const p=m.head.getWorldPosition(new T.Vector3());p.y+=0.12;m.head.visible=false;cap(m.hips,0,0.64,0,0.17);
 if(!chunk)chunk=new T.Mesh(HOLE,A.mat(MEAT,{}));chunk.material=A.mat(blood()?MEAT:0x2b2320,{});for(let i=0;i<7;i++){chunk.position.set(p.x+r(-0.09,0.09),p.y+r(-0.08,0.1),p.z+r(-0.09,0.09));chunk.rotation.set(r(0,3),r(0,3),r(0,3));chunk.scale.set(r(0.05,0.1),r(0.03,0.07),r(0.05,0.1));gib(chunk,new T.Vector3(d.x*r(1,6)+r(-1.8,1.8),r(1.2,4.2),d.z*r(1,6)+r(-1.8,1.8)))}
 const c={x:p.x,y:p.y,z:p.z};spray(c,d,26,1.3);spray(c,{x:0,y:0.8,z:0},8,0.8);wallSplash(c,d,6,5);if(blood()&&!A.HEADLESS)for(let i=0;i<7;i++)A.puff(c.x+r(-0.1,0.1),c.y+r(-0.1,0.1),c.z+r(-0.1,0.1),d.x*r(0.5,3),r(0,0.9),d.z*r(0.5,3),r(0.35,0.7),r(0.12,0.24),r(0.3,0.6),[0.4,0.025,0.015],r(0.35,0.6));return true};
// named parts torn off (Vietnam booby traps: a bouncing mine takes the legs). Swaps in the jointed body first if needed
A.goreLimbs=function(q,list,d,f){if(!S||!gore()||!q.mesh||q.gone)return;if(!q.mesh.hips)A.wound(q,'rifle',{x:q.x,y:q.y+0.5,z:q.z},d);const m=q.mesh;if(!m||!m.hips)return;
 for(const k of list)lose(m,k,kick(d,f||3,3));m.tor.geometry=m.geo.hole;spray({x:q.x,y:q.y+0.4,z:q.z},{x:0,y:1,z:0},18,1.2);pool(q.x,q.z,r(1,1.4))};
// a dead soldier with a jointed body: thrown, falling, lying
A.lieDown=function(s,dt){const m=s.mesh,L=s.lie;if(s.gone)return;const g=A.floorAt?A.floorAt(s.x,s.z,s.y):A.H(s.x,s.z);if(L.y>0||L.vy>0){L.vy-=11*dt;L.y=Math.max(0,L.y+L.vy*dt);const x=s.x+L.vx*dt,z=s.z+L.vz*dt;if(!A.indoors(x,z,0.3)){s.x=x;s.z=z}else L.vx=L.vz=0;if(L.y===0&&L.vy<-2){L.vy=0;pool(s.x,s.z,r(0.5,0.9))}}
 const k=Math.min(1,s.deadT/0.42),e=L.e0||k*k,b=L.b||[0.82,0,0,0,0,0],go=(x,y)=>x+(y-x)*e;m.position.set(s.x,g+L.y+0.2*e,s.z);m.rotation.x=e*Math.PI/2*L.dir;const p=L.p;A.setPose(m,go(b[0],0.82),go(b[1],p[0]),go(b[2],p[1]),go(b[3],p[2]),go(b[4],p[3]),go(b[5],p[4]));
 if(blood()&&s.deadT<2.2&&!A.HEADLESS&&(!m.head.visible||!m.arms[0].visible||!m.arms[1].visible||!m.legs[0].visible||!m.legs[1].visible)&&Math.random()<dt*22)A.fx('blood',s.x+Math.sin(m.rotation.y)*1.3*e*L.dir,g+1.5*(1-e)+0.25,s.z+Math.cos(m.rotation.y)*1.3*e*L.dir,r(-1,1),r(1,2.6),r(-1,1),0.6,0.09,0,10)};
// rounds also strike the fallen. Returns the nearest body along a shell's step
A.bodyHit=function(p,d,len){if(!S||!gore())return null;let best=null;const t=(q,x,y,z,R)=>{const cx=x-p.x,cy=y-p.y,cz=z-p.z,pr=cx*d.x+cy*d.y+cz*d.z;if(pr<0||pr>len)return;const ex=cx-d.x*pr,ey=cy-d.y*pr,ez=cz-d.z*pr;if(ex*ex+ey*ey+ez*ez<R*R&&(!best||pr<best.t))best={t:pr,q}};
 for(const s of A.inf)if(!s.alive&&s.lie&&!s.gone&&s.mesh){const e=Math.min(1,s.deadT/0.42),y=s.mesh.rotation.y,f=0.85*e*s.lie.dir;t(s,s.x+Math.sin(y)*f,s.y+0.95-0.65*e+s.lie.y,s.z+Math.cos(y)*f,0.6)}
 for(const c of A.crew)if(!c.alive&&c.mesh&&!c.gone&&(c.st==='fall'||c.st==='down')){t(c,c.x+Math.sin(c.yaw)*0.7,c.y+0.35,c.z+Math.cos(c.yaw)*0.7,0.6)}return best};
A.bodyBlast=function(p,R){if(!S||!gore())return;for(const L of[A.inf,A.crew])for(const q of L)if(!q.alive&&!q.gone&&q.mesh&&q.mesh.hips&&(q.deadT>0.05||q.st==='down')){const d=Math.hypot(q.x-p.x,q.z-p.z)/(R*1.6);if(d<0.9)A.wound(q,'HE',p,null,d*0.8)}};
A.updateGore=function(dt){if(!S)return;
 for(const o of S.st){if(o.dead)continue;const t0=o.t;o.t+=dt;if(o.t>o.life){put(o,0.0001);o.dead=true}else if(o.t>o.life-3)put(o,(o.life-o.t)/3);else if(o.grow&&t0<3)put(o,0.35+0.65*Math.min(1,o.t/3))}
 for(let i=S.gibs.length-1;i>=0;i--){const g=S.gibs[i],m=g.m;g.t+=dt;if(g.t>13){S.gibs.splice(i,1);S.scene.remove(m);S.free.push(m);continue}if(g.t>12)m.scale.setScalar(g.sc*(13-g.t));if(g.rest)continue;
  g.v.y-=11*dt;const x=m.position.x+g.v.x*dt,z=m.position.z+g.v.z*dt,y=m.position.y+g.v.y*dt,h=A.H(x,z)+0.1;
  let w=null;if((g.wall||0)<3){A.solidsNear(x,z,1,near);for(const o of near)if((w=A.circleBox(x,z,0.12,y,o)))break}
  if(w){if(!g.wall)wallSplash({x:m.position.x-g.v.x*0.02,y,z:m.position.z-g.v.z*0.02},g.v,2,1.5);g.wall=(g.wall||0)+1;const l=Math.hypot(w[0],w[1])||1,a=w[0]/l,b=w[1]/l,vn=g.v.x*a+g.v.z*b;if(vn<0){g.v.x-=1.3*vn*a;g.v.z-=1.3*vn*b}continue}
  m.position.set(x,Math.max(y,h),z);q1.setFromAxisAngle(g.w,g.s*dt);m.quaternion.premultiply(q1);
  if(blood()&&g.t<1.4&&Math.random()<dt*16)A.fx('blood',x,m.position.y,z,g.v.x*0.3,0.4,g.v.z*0.3,0.5,0.07,0,9);
  if(y<=h){if(!g.hit)pool(x,z,r(0.2,0.42));g.hit++;g.v.y=Math.abs(g.v.y)*0.28;g.v.x*=0.5;g.v.z*=0.5;g.s*=0.4;if(g.hit>4||g.v.length()<0.7)g.rest=1}}};
A.goreTake=(g,x,z)=>{if(!S)return false;for(let i=S.gibs.length-1;i>=0;i--){const q=S.gibs[i];if(q.m.geometry===g&&Math.hypot(q.m.position.x-x,q.m.position.z-z)<14){S.gibs.splice(i,1);S.scene.remove(q.m);S.free.push(q.m);return true}}return false};
A.goreState=()=>S&&{stains:S.st.length,gibs:S.gibs.length,wounds:S.wounds.length};
// ---- crew on fire: screams from where they are, cut off when they die ----
A.burnScream=function(c,dt){if(!window.SFX||!SFX.scream)return;if(!c.alive||c.st!=='burn'){if(c.scr){c.scr();c.scr=null}return} // dead: the scream breaks off
 c.scT=(c.scT||0)-dt;if(c.scT<=0){c.pit=c.pit||r(0.85,1.18);const L=A.takes&&A.takes['X|scream'],vol=A.sel&&A.sel.vol?A.sel.vol.inf:1;let own=null;if(L&&L.length&&Math.random()<0.5){let i=Math.floor(Math.random()*L.length);if(i===A.lastScr)i=(i+1)%L.length;A.lastScr=i;own=L[i][0]} // Kevin's own takes, half the time
  const o=SFX.scream({x:c.x,y:c.y+1.5,z:c.z},c.pit,vol,own,'burn',c.scV);if(o){c.scV=o.voice||c.scV;c.scr=o.stop;c.scT=o.len+r(0.08,0.3)}else c.scT=1}};
// ---- men hit by bullets: some scream as they go down (gore on, near the camera, not all at once) ----
let shotT=-9;const shotScream=(c,sure)=>{if(!window.SFX||!SFX.scream||!A.sel||A.sel.gore===false||!A.camPos||A.time<shotT&&shotT-A.time<3||Math.hypot(c.x-A.camPos.x,c.z-A.camPos.z)>120||Math.random()>(sure?0.7:0.35))return;
 if(SFX.scream({x:c.x,y:c.y+1.2,z:c.z},r(0.88,1.14),A.sel.vol?A.sel.vol.inf:1,null,'shot'))shotT=A.time+r(1.2,2.4)},LOUD={fire:1,HE:1,shell:1,'run over':1,fell:1,trap:1};
const kI=A.killInf;A.killInf=function(s,by,how){const a=s.alive,q=kI.apply(this,arguments);if(a&&!s.alive&&!LOUD[how])shotScream({x:s.x!==undefined?s.x:s.pos.x,y:s.y!==undefined?s.y:s.pos.y,z:s.z!==undefined?s.z:s.pos.z},by&&by.isPlayer);return q};
const wd=A.wound;A.wound=function(c,k){if(k==='MG'&&c&&!c.burn&&!c.scS&&A.crew.includes(c)){c.scS=1;shotScream(c,true)}return wd.apply(this,arguments)};
})(window.AH);
