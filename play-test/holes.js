// Real shell holes that fill back in (Kevin, 12-29: "the terrain deformation like i think is just temp maybe"). Loaded right after hitshape.js.
// Only big rounds dig (105 mm and up, satchels, the Petard, the AC-130's 105, naval shells); small shells keep the flat marks of A.crater.
// The hole is part of the ground: A.H knows it, so men, bodies, shells, bullets and sight all agree. Vehicles use A.HV, which rides over it (tracks bridge a hole).
// With friends the host decides ('ho' in net.js), every page then has the same holes. All numbers in C.
(function(A){'use strict';
const T=window.THREE,hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v;
const C=A.HOLES={on:true,full:75,fill:45, // seconds a hole stays open, seconds it then takes to fill in
 cap:[14,14,14], // holes at once on low, medium, high graphics (with friends: the host's)
 depth:0.36,max:1.35,rim:0.26,out:1.45, // depth as a share of the radius, deepest, rim height as a share of the depth, how far out the rim runs (in radii)
 veh:0.3,tick:0.4,min:2}; // how much of a hole a vehicle feels, seconds between two steps of filling, smallest hole
const S=A.holeStats={dug:0,refused:{},ms:0,tris:0};
let L=[],F=null,uid=0,acc=0,wait=[],D=[];const FN=128,HALF=A.HALF,FS=2*HALF/FN; // F: which 10 m squares a hole touches
A.holes=()=>L;A.drape=(m,k)=>{if(m&&!A.HEADLESS)D.push({m,k})}; // world.js names everything that lies flat on the ground
const h0=A.H;
function flag(){if(!L.length){F=null;return}F=F||new Uint8Array(FN*FN);F.fill(0);for(const h of L){const R=h.R,a=i=>cl(Math.floor((i+HALF)/FS),0,FN-1);for(let j=a(h.z-R);j<=a(h.z+R);j++)for(let i=a(h.x-R);i<=a(h.x+R);i++)F[j*FN+i]=1}}
// how much lower (or, on the rim, higher) the ground is here
function off(x,z){let lo=0,hi=0;for(let i=0;i<L.length;i++){const h=L[i],dx=x-h.x,dz=z-h.z,d2=dx*dx+dz*dz;if(d2>=h.R*h.R)continue;
  const u=Math.sqrt(d2)/(h.r*(1+0.07*Math.sin(dx*h.w+h.p)*Math.cos(dz*h.w-h.p))); // not a perfect circle
  if(u<1){const v=(-1+(1+C.rim)*u*u)*h.d*h.k;if(v<lo)lo=v;else if(v>hi)hi=v}else{const t=1-(u-1)/(C.out-1.1);if(t>0){const v=C.rim*h.d*h.k*t*t;if(v>hi)hi=v}}}
 return lo<0?lo:hi}
const at=(x,z)=>{const i=Math.floor((x+HALF)/FS),j=Math.floor((z+HALF)/FS);return i>=0&&j>=0&&i<FN&&j<FN&&F[j*FN+i]===1};
A.H=function(x,z){return F!==null&&at(x,z)?h0(x,z)+off(x,z):h0(x,z)};
A.HV=function(x,z){return F!==null&&at(x,z)?h0(x,z)+off(x,z)*C.veh:h0(x,z)};
A.nearHole=(x,z)=>F!==null&&at(x,z);
A.holeAt=(x,z)=>F!==null&&at(x,z)?off(x,z):0;
// ---------- shots and sight: the ground samples of the callers are metres apart and would step over a rim ----------
// how far along the line the earth of a hole stops it, or -1
function ray(ax,ay,az,ux,uy,uz,len){const f=hyp(ux,uz);let best=-1;for(const h of L){const ex=h.x-ax,ez=h.z-az;let a,b;if(f<1e-4){if(ex*ex+ez*ez>h.R*h.R)continue;a=0;b=len}else{const m=(ex*ux+ez*uz)/f,q=ex*ex+ez*ez-m*m,w=h.R*h.R-q;if(w<=0)continue;const s=Math.sqrt(w);a=(m-s)/f;b=(m+s)/f}
  a=Math.max(a,0.7);b=Math.min(b,best<0?len:best);if(b<=a||ay+uy*(uy>0?a:b)>h.y+2)continue;const n=Math.ceil((b-a)/0.3),st=(b-a)/n;for(let i=0;i<=n;i++){const t=a+st*i;if(ay+uy*t<A.H(ax+ux*t,az+uz*t)){best=t;break}}}
 return best}
A.holeRay=(ax,ay,az,ux,uy,uz,len)=>F===null?-1:ray(ax,ay,az,ux,uy,uz,len);
{const w0=A.wallHit;A.wallHit=function(ax,ay,az,bx,by,bz){const w=w0(ax,ay,az,bx,by,bz);if(F===null)return w;const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.sqrt(dx*dx+dy*dy+dz*dz);if(l<1.2)return w;const t=ray(ax,ay,az,dx/l,dy/l,dz/l,(w<0?l:w)-0.4);return t>=0?t:w}}
// a burst outside the hole goes over the head of a man down in it
{const b0=A.blastOpen;A.blastOpen=function(hp,x,y,z){if(F!==null&&at(x,z)&&off(x,z)<-0.5)for(const h of L)if(h.k>0.5&&hyp(x-h.x,z-h.z)<h.r*0.75&&hyp(hp.x-h.x,hp.z-h.z)>h.r*1.05&&hp.y<y+3)return A.wallHit(hp.x,hp.y+0.5,hp.z,x,y+0.4,z)<0;return b0.apply(this,arguments)}}
// ---------- where nothing may be dug ----------
const near=[];
function why(x,z,r){const M=A.M;if(!M)return 'map';if(Math.abs(x)>HALF-20||Math.abs(z)>HALF-20)return 'edge';
 for(const k in M.hq){const h=M.hq[k];if(hyp(x-h[0],z-h[1])<28)return 'spawn'}for(const p of M.points)if(hyp(x-p.x,z-p.z)<5+r)return 'point';
 for(const b of A.bridges)if(hyp(x-b[0],z-b[1])<16+r)return 'bridge';for(const P of M.trenches||[])if(A.polyDist(x,z,P)<r+2.5)return 'trench';
 const R=r*C.out,g=h0(x,z);for(let i=0;i<17;i++){const a=i*0.785,q=i?i<9?R:R+3:0,X=x+Math.sin(a)*q,Z=z+Math.cos(a)*q;if(A.isWater(X,Z)||A.isMarsh(X,Z)||A.isIce(X,Z))return 'water';if(A.paddyAt&&A.paddyAt(X,Z))return 'water';if(i<9&&Math.abs(h0(X,Z)-g)>r*0.75)return 'steep'}
 if((A.iwo||A.dday)&&g-1.4<((A.DDAY&&A.dday&&A.DDAY.sea)||0)+0.4)return 'water';
 A.solidsNear(x,z,R+2,near);for(const o of near){if(o.r+R<hyp(x-o.x,z-o.z)-1)continue;if(o.kind==='house'||o.fwd||o.link||o.room||o.bkL||o.tower){if(A.circleBox(x,z,R+1,o.y,o))return 'house'}else if(A.circleBox(x,z,r+0.3,o.y,o))return 'wall'}
 for(const o of A.solids)if(!o.alive&&(o.kind==='house'||o.rubble)&&hyp(o.x-x,o.z-z)<o.r+r&&A.circleBox(x,z,r,o.y,o))return 'ruin';
 if(A.vegNear&&A.tb)for(const [i,j]of[[0,0],[r,r],[r,-r],[-r,r],[-r,-r]])for(const t of A.vegNear(A.tb,x+i,z+j)){const q=A.trees[t];if(hyp(q.x-x,q.z-z)<r+0.2)return 'tree'}
 for(const t of A.tanks){const d=hyp(t.pos.x-x,t.pos.z-z);if(d<t.r*0.6||!t.alive&&d<r+t.r*0.7)return 'tank'}
 if(A.ENTRY)for(const e of A.ENTRY.live||[])if(hyp(e.x-x,e.z-z)<r+2.5)return 'door';
 for(const t of((A.vnLife||{}).tun)||[])if(hyp(t.x-x,t.z-z)<r+2)return 'tunnel';for(const h of A.flyers||[])if(h.pad&&hyp(h.pad.x-x,h.pad.z-z)<r+9)return 'pad';
 return null}
const cap=()=>C.cap[A.craterCap<=30?0:A.craterCap<=45?1:2],guest=()=>!!(A.NET&&A.NET.mode==='guest');
// ask for a hole of about radius r; it opens at the next step, after the blast has done its work. big things near by make it smaller, or it stays a mark
A.dig=function(x,z,r){if(!C.on||guest()||!A.M||wait.length>6)return;wait.push([x,z,r])};
function tryDig(x,z,r){let w=null;if(L.length>=cap()*1.6){S.refused.full=(S.refused.full||0)+1;return null} // the oldest are still filling in
 for(const k of[1,0.8,0.64]){const R=Math.max(C.min,r*k);w=why(x,z,R);if(!w){
   for(const h of L)if(hyp(h.x-x,h.z-z)<h.r*0.55&&h.r>=R*0.8){h.t=Math.min(h.t,0.3);h.k=1;S.dug++;tell(h);return h} // same spot again: it is only dug fresh
   const h=add(++uid,x,z,R,0);S.dug++;tell(h);return h}if(R===C.min)break}
 S.refused[w]=(S.refused[w]||0)+1;return null}
const r2=v=>Math.round(v*100)/100,row=h=>[h.id,r2(h.x),r2(h.z),r2(h.r),r2(h.t)],tell=h=>{if(A.onHole)A.onHole(row(h))};
A.holeRows=()=>L.map(row);
function add(id,x,z,r,t){x=r2(x);z=r2(z);r=r2(r);const h={id,x,z,r,t,R:r*C.out,d:Math.min(C.max,r*C.depth),k:1,p:(x*1.7+z*2.3)%6.283,w:2.4/r,y:h0(x,z)};h.k=kOf(t);L.push(h);
 const over=L.filter(q=>q.t<C.full);if(!guest()&&over.length>cap()){const o=over.reduce((a,b)=>b.t>a.t?b:a);o.t=C.full;tell(o)} // too many: the oldest starts to fill in
 opened(h);return h}
// from the host
A.holeIn=function(q){if(!Array.isArray(q)||q.length!==5||!q.every(Number.isFinite)||Math.abs(q[1])>HALF||Math.abs(q[2])>HALF||q[3]<1||q[3]>6||q[4]<0||q[4]>C.full+C.fill)return;const h=L.find(h=>h.id===q[0]);if(h){h.t=q[4];h.k=kOf(h.t);after([h]);draw([],[],[h]);return}if(L.length<40){const n=add(q[0],q[1],q[2],q[3],q[4]);after([n]);draw([n],[],[])}};
const kOf=t=>t<C.full?1:Math.max(0,1-(t-C.full)/C.fill);
function opened(h){flag();
 for(let i=A.craters.length-1;i>=0;i--){const c=A.craters[i];if(hyp(c.x-h.x,c.z-h.z)<h.R+c.r*0.5){if(c.m&&c.m.parent)c.m.parent.remove(c.m);A.craters.splice(i,1)}} // flat marks, ruts and grass that would hang in the air
 if(A.bushes&&A.bb&&A.vegNear)for(const i of new Set([[0,0],[h.r,h.r],[h.r,-h.r],[-h.r,h.r],[-h.r,-h.r]].flatMap(([a,b])=>A.vegNear(A.bb,h.x+a,h.z+b)))){const b=A.bushes[i];if(!b.sunk&&hyp(b.x-h.x,b.z-h.z)<h.r*1.1){b.sunk=1;b.y-=8;b.flat=false;A.flattenBush(i)}}
 if(A.tracksOff)A.tracksOff(h.x,h.z,h.R);if(A.stainsOff)A.stainsOff(h.x,h.z,h.R);if(A.grassAgain)A.grassAgain()}
// everybody who stands or lies there goes down or up with the ground
function after(H){for(const l of[A.inf,A.crew,A.civ])for(const s of l||[]){if(s.ride||s.car||s.pc||s.dd||s.doll||s.entry||s.gh)continue;for(const h of H)if(hyp(s.x-h.x,s.z-h.z)<h.R){const y=A.H(s.x,s.z)+(s.lift||0);if(s.alive&&s.mesh&&s.mesh.position)s.mesh.position.y+=y-s.y;s.y=y;break}}}
// ---------- each step ----------
{const u0=A.updateCraters;A.updateCraters=function(dt){u0(dt);if(wait.length){const W=wait;wait=[];for(const q of W){const u=uid,h=tryDig(...q);if(h){after([h]);draw(uid>u?[h]:[],[],[h])}}}
 if(!L.length)return;for(const h of L)h.t+=dt;if((acc+=dt)<C.tick)return;acc=0;const ch=[],end=[];for(let i=L.length-1;i>=0;i--){const h=L[i],k=kOf(h.t);if(k!==h.k){h.k=k;ch.push(h);if(k<=0){L.splice(i,1);end.push(h)}}}
 if(end.length)flag();if(ch.length){after(ch);draw([],end,ch)}}}
{const c0=A.crater;A.crater=function(x,z,r){for(const h of L)if(h.k>0.15&&hyp(h.x-x,h.z-z)<h.R+r*0.4)return;return c0.apply(this,arguments)}}
{const b0=A.buildMap;A.buildMap=function(){clear();const r=b0.apply(this,arguments);if(!A.HEADLESS)for(const d of D)source(d);return r}}
function clear(){L=[];F=null;wait=[];acc=0;D=[]}
A.holesClear=()=>{const o=L;L=[];F=null;wait=[];if(o.length)draw([],o,[])};
// ---------- cover for the computer's men (tactics.js): the near slope of a hole, where he can just look over the rim ----------
A.holeCover=function(x,z,fx,fz,far,out){if(F===null)return;for(const h of L){if(h.k<0.7||h.d<0.7)continue;const ex=fx-h.x,ez=fz-h.z,l=hyp(ex,ez)||1;if(l<h.R+6)continue;for(const w of[0,0.75,-0.75]){const a=Math.atan2(ex,ez)+w,cx=h.x+Math.sin(a)*h.r*0.5,cz=h.z+Math.cos(a)*h.r*0.5,d=hyp(cx-x,cz-z);if(d<far)out.push([d-1,cx,cz,0])}}};
// ---------- the picture: the triangles a hole touches are taken out of the ground and everything drawn flat on it, and put back finely cut ----------
const dirt=()=>A.winter?[0.27,0.23,0.19]:A.iwo?[0.15,0.14,0.13]:A.desert?[0.50,0.41,0.27]:A.tropical?[0.36,0.20,0.12]:[0.25,0.19,0.13];
function touched(s,H,set){const g=s.g,I=s.I,P=s.P;if(s.k==='ground'){const N=s.N,q=A.SIZE/N;for(const h of H){const a=v=>cl(Math.floor((v+HALF)/q),0,N-1);for(let j=a(h.z-h.R);j<=a(h.z+h.R);j++)for(let i=a(h.x-h.R);i<=a(h.x+h.R);i++){const X=cl(h.x,-HALF+i*q,-HALF+(i+1)*q)-h.x,Z=cl(h.z,-HALF+j*q,-HALF+(j+1)*q)-h.z;if(X*X+Z*Z<h.R*h.R){const k=(j*N+i)*2;set.add(k);set.add(k+1)}}}return}
 for(let k=0;k<s.n;k++){const a=I[k*3]*3,b=I[k*3+1]*3,c=I[k*3+2]*3,x0=P[a],z0=P[a+2],x1=P[b],z1=P[b+2],x2=P[c],z2=P[c+2];for(const h of H){const R=h.R;if(x0<h.x-R&&x1<h.x-R&&x2<h.x-R||x0>h.x+R&&x1>h.x+R&&x2>h.x+R||z0<h.z-R&&z1<h.z-R&&z2<h.z-R||z0>h.z+R&&z1>h.z+R&&z2>h.z+R)continue;set.add(k);break}}}
function source(d){const g=d.m.geometry,s=d.s={m:d.m,k:d.k,g,P:g.attributes.position.array,C:g.attributes.color&&g.attributes.color.array,I:g.index.array.slice(),cut:new Set(),ch:new Map()};s.n=s.I.length/3;if(d.k==='ground'){s.N=Math.round(Math.sqrt(s.n/2));A.terrain.userData.full=s.I}
 const m=d.m.material;s.mat=m;if(!s.C){s.col=m.color.clone();s.mat=A.mat(m.color.getHex(),{vc:1,gnd:1})}else s.col=null;if(m.polygonOffset&&s.mat!==m){s.mat.polygonOffset=true;s.mat.polygonOffsetFactor=m.polygonOffsetFactor-1;s.mat.polygonOffsetUnits=m.polygonOffsetUnits-1}return s}
function cutTri(s,k){const I=s.I,P=s.P,a=I[k*3]*3,b=I[k*3+1]*3,c=I[k*3+2]*3,e=Math.max(hyp(P[a]-P[b],P[a+2]-P[b+2]),hyp(P[b]-P[c],P[b+2]-P[c+2]),hyp(P[c]-P[a],P[c+2]-P[a+2]));
 const n=cl(Math.ceil(e/(A.craterCap<=30?1.2:0.85)),1,20),v=[],q=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const w=i/n,u=j/n,t=1-w-u;v.push(P[a]*t+P[b]*u+P[c]*w,P[a+1]*t+P[b+1]*u+P[c+1]*w,P[a+2]*t+P[b+2]*u+P[c+2]*w);if(s.C)q.push(s.C[a]*t+s.C[b]*u+s.C[c]*w,s.C[a+1]*t+s.C[b+1]*u+s.C[c+1]*w,s.C[a+2]*t+s.C[b+2]*u+s.C[c+2]*w);else q.push(1,1,1)}
 const id=(i,j)=>i*(n+1)-i*(i-1)/2+j;for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){ix.push(id(i,j),id(i,j+1),id(i+1,j));if(j<n-i-1)ix.push(id(i,j+1),id(i+1,j+1),id(i+1,j))}return{v,q,ix}}
function put(s,k,on){const J=s.g.index.array,a=k*3;for(let i=0;i<3;i++)J[a+i]=on?s.I[a+i]:s.I[a];s.lo=Math.min(s.lo,a);s.hi=Math.max(s.hi,a+3);if(s.k==='ground'&&A.lensCut)A.lensCut(k,on?null:s.I[a])}
// every hole has its own small piece of each layer; only the pieces near a change are worked out again
function chunk(s,h){let c=s.ch.get(h.id);if(!c)s.ch.set(h.id,c={h,ks:new Map(),mesh:null,re:true});return c}
function drop(c){if(c.mesh){if(c.mesh.parent)c.mesh.parent.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=null}}
function draw(add,gone,moved){if(A.HEADLESS||!A.scene)return;const t0=performance.now(),DC=dirt(),all=[...add,...gone,...moved];S.tris=0;
 for(const d of D){const s=d.s||(add.length?source(d):null);if(!s)continue;s.lo=1e9;s.hi=-1;
  for(const h of gone){const c=s.ch.get(h.id);if(!c)continue;s.ch.delete(h.id);drop(c);const by=L.filter(o=>hyp(o.x-h.x,o.z-h.z)<o.R+h.R+16).map(o=>{const q=new Set();touched(s,[o],q);return[o,q]});
   for(const[k,t]of c.ks){const o=by.find(b=>b[1].has(k));if(o){const n=chunk(s,o[0]);n.ks.set(k,t);n.re=true}else{s.cut.delete(k);put(s,k,true)}}}
  for(const h of add){const q=new Set();touched(s,[h],q);for(const k of q)if(!s.cut.has(k)){s.cut.add(k);const c=chunk(s,h);c.ks.set(k,cutTri(s,k));c.re=true;put(s,k,false)}}
  if(s.hi>=0){const a=s.g.index,u=a.updateRange,e=u.count>0?Math.max(u.offset+u.count,s.hi):s.hi;u.offset=u.count>0?Math.min(u.offset,s.lo):s.lo;u.count=e-u.offset;a.needsUpdate=true} // two changes before one picture: both are sent
  for(const c of s.ch.values())if(c.re||all.some(h=>hyp(h.x-c.h.x,h.z-c.h.z)<h.R+c.h.R+16))paint(s,c,DC)}
 S.ms=performance.now()-t0;S.max=Math.max(S.max||0,S.ms)}
function paint(s,c,DC){const flat=s.k!=='ground',h0=c.h,N=L.filter(h=>hyp(h.x-h0.x,h.z-h0.z)<h.R+h0.R+16);
 if(c.re){c.re=false;let nv=0,ni=0;for(const t of c.ks.values()){nv+=t.v.length;ni+=t.ix.length}const g=new T.BufferGeometry();for(const n of['position','color','normal']){const b=new T.BufferAttribute(new Float32Array(nv),3);if(n!=='normal')b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b)}
  const w=g.attributes.normal.array;for(let i=1;i<nv;i+=3)w[i]=1;g.setIndex(new T.BufferAttribute(new Uint32Array(ni),1));g.boundingSphere=new T.Sphere(new T.Vector3(h0.x,h0.y,h0.z),h0.R+15);
  if(c.mesh){c.mesh.geometry.dispose();c.mesh.geometry=g}else{const m=c.mesh=new T.Mesh(g,s.mat);m.name='shell hole';m.receiveShadow=s.m.receiveShadow;m.renderOrder=s.m.renderOrder;(s.m.parent||A.scene).add(m)}}
 const g=c.mesh.geometry,p=g.attributes.position.array,q=g.attributes.color.array,ix=g.index.array,tint=!(flat&&s.col);let o=0,e=0;if(s.C)c.mesh.material=s.m.material;
 for(const t of c.ks.values()){const v=t.v,n=v.length/3,cut=flat?new Uint8Array(n):null;for(let i=0;i<n;i++){const x=v[i*3],z=v[i*3+2],a=(o+i)*3;let m=0,dk=1,y=0;
    if(at(x,z)){y=off(x,z);for(const h of N){const dx=x-h.x,dz=z-h.z,d2=dx*dx+dz*dz;if(d2>=h.R*h.R)continue;const u=Math.sqrt(d2)/h.r,j=0.5+0.5*Math.sin(x*3.1+z*1.7)*Math.cos(z*2.9-x*1.3),w=(u<0.95?1:cl((C.out-u)/(C.out-0.95),0,1)*(0.55+0.45*j))*Math.min(1,h.k*1.6);
      if(w>m){m=w;dk=u<1?0.62+0.38*u*u+0.12*j:1+0.12*j;dk+=(1-dk)*(1-h.k)}if(flat&&u<1.02+0.22*j&&h.k>0.06)cut[i]=1}}
    p[a]=x;p[a+1]=v[i*3+1]+y;p[a+2]=z;for(let f=0;f<3;f++){const b=t.q[i*3+f];q[a+f]=tint?b+(DC[f]*dk-b)*m:b}}
  const I=t.ix;for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],d=I[i+2];if(flat&&(cut[a]||cut[b]||cut[d]))continue;ix[e++]=o+a;ix[e++]=o+b;ix[e++]=o+d}o+=n}
 g.setDrawRange(0,e);S.tris+=e/3;g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=g.index.needsUpdate=true}
A.lensAll=f=>{for(const d of D)if(d.k==='ground'&&d.s)for(const k of d.s.cut)f(k,d.s.I[k*3])}; // the sniper scope's own copy of the ground
})(window.AH);
