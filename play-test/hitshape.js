// What you see is what stops a shot. Every asset is asked with its own mesh, triangle by triangle: walls, fences with gaps, torn houses, bunkers, rocks, wrecks,
// sandbags. New assets get theirs by themselves, from o.geo, the first time a shot comes near. Also here: trees (trunks stop bullets, leaves don't) and
// everything that is only drawn and has no solid of its own (landing craft, tents, poles, signs): A.softHit.
// Shots, blasts and sight ask A.rayBox, A.wallHit and A.softHit. Walking and driving keep the plain boxes.
(function(A){
const T=THREE,abs=Math.abs,min=Math.min,max=Math.max,hyp=Math.hypot,sqrt=Math.sqrt,box0=A.rayBox;
const THIN=.052,LEAF=6; // metres: wire, string and the edges of boards stop nothing; triangles per leaf of the tree. Torn houses are cut into slivers, there every piece counts
// ---------- one mesh: triangles in a tree of boxes ----------
const cache=new WeakMap();
function shape(geo,thin){let S=cache.get(geo);if(S!==undefined)return S;S=make(geo,thin||THIN);cache.set(geo,S);return S}
function make(geo,thin){const P=geo.attributes.position,I=geo.index,n=I?I.count:P.count,a=P.array,st=P.isInterleavedBufferAttribute?0:P.itemSize;if(!st)return null;const V=new Float32Array(n*3);let k=0;
 for(let i=0;i+2<n;i+=3){const p=(I?I.getX(i):i)*st,q=(I?I.getX(i+1):i+1)*st,r=(I?I.getX(i+2):i+2)*st,ax=a[p],ay=a[p+1],az=a[p+2],bx=a[q]-ax,by=a[q+1]-ay,bz=a[q+2]-az,cx=a[r]-ax,cy=a[r+1]-ay,cz=a[r+2]-az;
  const nx=by*cz-bz*cy,ny=bz*cx-bx*cz,nz=bx*cy-by*cx,e=max(hyp(bx,by,bz),hyp(cx,cy,cz),hyp(cx-bx,cy-by,cz-bz));if(!(e>0)||hyp(nx,ny,nz)/e<thin)continue; // its height over its longest side
  V[k++]=ax;V[k++]=ay;V[k++]=az;V[k++]=bx;V[k++]=by;V[k++]=bz;V[k++]=cx;V[k++]=cy;V[k++]=cz}
 const m=k/9;if(!m)return null;const id=new Uint32Array(m),C=new Float32Array(m*3),L=new Float32Array(m*6);
 for(let i=0;i<m;i++){id[i]=i;const o=i*9;for(let d=0;d<3;d++){const v=V[o+d],b=v+V[o+3+d],c=v+V[o+6+d];L[i*6+d]=min(v,b,c);L[i*6+3+d]=max(v,b,c);C[i*3+d]=(L[i*6+d]+L[i*6+3+d])/2}}
 const B=[],N=[]; // B: six numbers per node; N: first,count (leaf) or right child,-1
 const node=(s,e)=>{const me=N.length/2;N.push(0,0);const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9],c=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=s;i<e;i++){const t=id[i];for(let d=0;d<3;d++){const l=L[t*6+d],h=L[t*6+3+d],q=C[t*3+d];if(l<b[d])b[d]=l;if(h>b[3+d])b[3+d]=h;if(q<c[d])c[d]=q;if(q>c[3+d])c[3+d]=q}}
  B.push(...b);let ax=0;for(let d=1;d<3;d++)if(c[3+d]-c[d]>c[3+ax]-c[ax])ax=d;if(e-s<=LEAF||c[3+ax]-c[ax]<1e-4){N[me*2]=s;N[me*2+1]=e-s;return}
  const mid=(c[ax]+c[3+ax])/2;let i=s,j=e-1;while(i<=j){if(C[id[i]*3+ax]<mid)i++;else{const t=id[i];id[i]=id[j];id[j]=t;j--}}if(i===s||i===e)i=(s+e)>>1;
  node(s,i);N[me*2]=N.length/2;N[me*2+1]=-1;node(i,e)};
 node(0,m);const W=new Float32Array(k);for(let i=0;i<m;i++)W.set(V.subarray(id[i]*9,id[i]*9+9),i*9);
 return {V:W,B:new Float32Array(B),N:new Int32Array(N),r:hyp(max(abs(B[0]),abs(B[3])),max(abs(B[2]),abs(B[5]))),b:B.slice(0,6)}}
const st=new Int32Array(64);let hitT=0; // hitT: which triangle was struck
function ray(S,px,py,pz,dx,dy,dz,maxT){const V=S.V,B=S.B,N=S.N,ix=1/(abs(dx)<1e-9?1e-9:dx),iy=1/(abs(dy)<1e-9?1e-9:dy),iz=1/(abs(dz)<1e-9?1e-9:dz);let best=maxT,got=false,sp=0,n=0;
 for(;;){const b=n*6;let u=(B[b]-px)*ix,w=(B[b+3]-px)*ix,t0=u<w?u:w,t1=u<w?w:u;u=(B[b+1]-py)*iy;w=(B[b+4]-py)*iy;if(u>w){const q=u;u=w;w=q}if(u>t0)t0=u;if(w<t1)t1=w;u=(B[b+2]-pz)*iz;w=(B[b+5]-pz)*iz;if(u>w){const q=u;u=w;w=q}if(u>t0)t0=u;if(w<t1)t1=w;
  if(t0<=t1+1e-5&&t1>=0&&t0<=best){const c=N[n*2+1];if(c<0){st[sp++]=N[n*2];n++;continue}
   for(let i=N[n*2],e=i+c;i<e;i++){const o=i*9,ex=V[o+3],ey=V[o+4],ez=V[o+5],fx=V[o+6],fy=V[o+7],fz=V[o+8],qx=dy*fz-dz*fy,qy=dz*fx-dx*fz,qz=dx*fy-dy*fx,det=ex*qx+ey*qy+ez*qz;if(det<1e-9&&det>-1e-9)continue;const iv=1/det,sx=px-V[o],sy=py-V[o+1],sz=pz-V[o+2],a=(sx*qx+sy*qy+sz*qz)*iv;if(a<-1e-5||a>1.00001)continue;
    const rx=sy*ez-sz*ey,ry=sz*ex-sx*ez,rz=sx*ey-sy*ex,g=(dx*rx+dy*ry+dz*rz)*iv;if(g<-1e-5||a+g>1.00001)continue;const t=(fx*rx+fy*ry+fz*rz)*iv;if(t>=0&&t<=best){best=t;hitT=o;got=true}}}
  if(!sp)return got?best:-1;n=st[--sp]}}
function normal(S,dx,dy,dz,out){const V=S.V,o=hitT,x=V[o+4]*V[o+8]-V[o+5]*V[o+7],y=V[o+5]*V[o+6]-V[o+3]*V[o+8],z=V[o+3]*V[o+7]-V[o+4]*V[o+6],k=(x*dx+y*dy+z*dz>0?-1:1)/(hyp(x,y,z)||1);return out.set(x*k,y*k,z*k)}
let back=false; // the last piece struck was seen from behind, from inside
const behind=(S,dx,dy,dz)=>{const V=S.V,o=hitT;return dx*(V[o+4]*V[o+8]-V[o+5]*V[o+7])+dy*(V[o+5]*V[o+6]-V[o+3]*V[o+8])+dz*(V[o+3]*V[o+7]-V[o+4]*V[o+6])>0};
// ---------- the assets in the grid ----------
// the mesh that stands for o now, or null: then its box counts (no picture, rooms you can enter, a tower while it falls)
function of(o){const s=o.src||o;if(o._hg===s.geo&&o._hk!==undefined)return o._hk;o._hg=s.geo;const S=s.geo&&s.m4?shape(s.geo,s.stage||s.rubble?.008:0):null;o._hk=S;if(S&&A.reach){const e=s.m4.elements;A.reach(o,S.r+hyp(e[12]-o.x,e[14]-o.z))}return S}
A.rayBox=function(px,py,pz,dx,dy,dz,o,maxT,nOut){const s=o.src||o;if(!s.geo||!s.m4)return o.fwd&&o.fwd.geo&&!o.room&&!(o.fwd.tower&&o.fwd.tower.t!==undefined)?-1:box0(px,py,pz,dx,dy,dz,o,maxT,nOut); // a wall of a bunker, or one side of a bridge: the whole mesh hangs on o.fwd
 if(o.tower&&o.tower.t!==undefined||o.collapsing&&!o.src)return box0(px,py,pz,dx,dy,dz,o,maxT,nOut);
 const S=of(o);if(!S)return -1;const e=s.m4.elements,rx=px-e[12],rz=pz-e[14],ex=dx*o.c-dz*o.s,ez=dx*o.s+dz*o.c,t=ray(S,rx*o.c-rz*o.s,py-e[13],rx*o.s+rz*o.c,ex,dy,ez,maxT);back=t>=0&&behind(S,ex,dy,ez);if(t>=0&&nOut)normal(S,ex,dy,ez,nOut);return t};
// ---------- things that are only drawn ----------
let P=[],mk=0;const M=new T.Matrix4();
const PROP=A.PROP={kind:'prop',alive:false,fwd:null},TREE={kind:'tree',alive:false,fwd:null,i:-1};A.isSoft=o=>o===PROP||o===TREE;
function solidLook(m){const t=Array.isArray(m.material)?m.material[0]:m.material,g=m.geometry;if(!m.isMesh||m.isInstancedMesh||!t||t.transparent||t.opacity<1||t.polygonOffset||t.alphaTest||!g.attributes.position||g.isInstancedBufferGeometry)return false;
 if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,x=b.max.x-b.min.x,y=b.max.y-b.min.y,z=b.max.z-b.min.z;return y>.25&&(max(x,z)<90||!!g.attributes.color)&&!(!g.attributes.color&&(min(x,z)<.12&&y>.5&&max(x,z)>1))} // not the ground, water, roads, the far country or a flag's cloth
A.propsScan=function(skip){P=[];if(A.HEADLESS||!A.scene)return;const known=new Set([A.terrain,...(A.edgeMeshes||[])]);for(const l of[A.tanks,A.jeeps,A.inf,A.crew,A.civ,A.flyers])for(const q of l||[])if(q.mesh)known.add(q.mesh);if(skip)for(const m of skip)known.add(m);
 for(const c of A.scene.children)if(!known.has(c)&&c.name!=='ambience'&&!A.isTile(c))put(c);fresh()};
function put(c){c.traverse(m=>{if(!solidLook(m))return;const s=new T.Box3().copy(m.geometry.boundingBox).getBoundingSphere(new T.Sphere());P.push({m,c:s.center,r:s.radius,S:undefined,x:0,y:0,z:0,k:1,f:-1,q:new T.Matrix4(),on:false})})}
A.propAdd=c=>{if(!A.HEADLESS&&c&&!P.some(p=>p.m===c||p.m.parent===c))put(c)}; // anything put into the scene later: boats, guns, a turret that was blown off
function fresh(){mk++;const up=new Set();for(let i=P.length-1;i>=0;i--){const p=P[i];let r=p.m;while(r.parent&&r.parent!==A.scene)r=r.parent;p.on=r.parent===A.scene;if(!p.on){P.splice(i,1);continue}if(!up.has(r)){up.add(r);r.updateMatrixWorld()}for(let q=p.m;q;q=q.parent)if(q.visible===false&&q!==r)p.on=false;
  const e=p.m.matrixWorld.elements,c=p.c;p.x=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12];p.y=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13];p.z=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14];p.k=hyp(e[0],e[1],e[2]);p.f=-1}}
A.props=()=>P;
function propRay(px,py,pz,dx,dy,dz,maxT,nOut){let best=-1;for(let i=0;i<P.length;i++){const p=P[i];if(!p.on)continue;const cx=p.x-px,cy=p.y-py,cz=p.z-pz,a=cx*dx+cy*dy+cz*dz,r=p.r*p.k*1.01;if(a<-r||a>(best<0?maxT:best)+r||cx*cx+cy*cy+cz*cz-a*a>r*r)continue;
  if(p.S===undefined)p.S=shape(p.m.geometry);if(!p.S)continue;if(p.f!==mk){p.f=mk;p.q.copy(p.m.matrixWorld).invert()}
  const e=p.q.elements,lx=e[0]*dx+e[4]*dy+e[8]*dz,ly=e[1]*dx+e[5]*dy+e[9]*dz,lz=e[2]*dx+e[6]*dy+e[10]*dz,l=hyp(lx,ly,lz),t=ray(p.S,e[0]*px+e[4]*py+e[8]*pz+e[12],e[1]*px+e[5]*py+e[9]*pz+e[13],e[2]*px+e[6]*py+e[10]*pz+e[14],lx/l,ly/l,lz/l,(best<0?maxT:best)*l);
  if(t>=0){best=t/l;if(nOut){normal(p.S,lx/l,ly/l,lz/l,nOut);const w=p.m.matrixWorld.elements,x=nOut.x,y=nOut.y,z=nOut.z;nOut.set(w[0]*x+w[4]*y+w[8]*z,w[1]*x+w[5]*y+w[9]*z,w[2]*x+w[6]*y+w[10]*z).normalize()}}}
 return best}
// ---------- tanks: the model itself, hull, turret and gun as they stand now; which part it was tells units.js the armour zone ----------
const _a=new T.Matrix4(),_b=new T.Matrix4(),_c=new T.Matrix4(),ONE=new T.Vector3(1,1,1),EU=new T.Euler(0,0,0,'YXZ'),QU=new T.Quaternion();
function gather(t){const men=[t.marker,t.cdr&&t.cdr.mesh,t._rgM],L=[];const go=(o,part)=>{if(men.includes(o)||o.userData.mark||o.userData.pool||o.hips)return;if(o===t.gp)part='gun';else if(o===t.tu)part='tur';
  if(o.isMesh&&!o.isInstancedMesh&&!([].concat(o.material)[0]||{}).transparent){const S=shape(o.geometry);if(S){let q=o,n=0;while(q&&q!==t.mesh&&q!==t.tu&&q!==t.gp){q=q.parent;n++}L.push({o,S,part,top:q,n,g:o.geometry,m:new T.Matrix4()})}}for(const c of o.children)go(c,part)};go(t.mesh,'hull');return L}
const chain=(o,top,m)=>{o.updateMatrix();m.copy(o.matrix);for(let q=o.parent;q&&q!==top;q=q.parent){q.updateMatrix();m.premultiply(q.matrix)}return m};
// {t,part,n} of the first piece of the model along the line, null when it passes, undefined without a model. barrel: ask only for the gun barrel, in front of the turret
A.tankMesh=function(t,px,py,pz,dx,dy,dz,maxT,barrel){if(!t.mesh||!t.tu)return undefined;let H=t._hs;if(!H||H.of!==t.mesh){H=t._hs={of:t.mesh,L:null,k:[],inv:[new T.Matrix4(),new T.Matrix4(),new T.Matrix4()],at:-9};}
 if(!H.L||H.at!==mk&&H.L.some(p=>p.o.geometry!==p.g)){H.L=gather(t);H.k.length=0}H.at=mk;
 const k=H.k,p=t.pos;if(k[0]!==p.x||k[1]!==p.y||k[2]!==p.z||k[3]!==t.yaw||k[4]!==t.tur||k[5]!==t.pitch||k[6]!==t.pitchH||k[7]!==t.rollH){k[0]=p.x;k[1]=p.y;k[2]=p.z;k[3]=t.yaw;k[4]=t.tur;k[5]=t.pitch;k[6]=t.pitchH;k[7]=t.rollH;
  EU.set(-t.pitchH,t.yaw,t.rollH);_a.compose(p,QU.setFromEuler(EU),ONE);H.inv[0].copy(_a).invert();EU.set(0,t.tur,0);_b.compose(t.tu.position,QU.setFromEuler(EU),t.tu.scale).premultiply(_a);H.inv[1].copy(_b).invert();
  if(t.gp){EU.set(-t.pitch,0,0);_c.compose(t.gp.position,QU.setFromEuler(EU),t.gp.scale).premultiply(_b);H.inv[2].copy(_c).invert()}
  for(const q of H.L)q.i=chain(q.o,q.top,q.m).clone().invert().multiply(H.inv[q.part==='hull'?0:q.part==='tur'?1:2]).elements}
 const off=t.tu.parent!==t.mesh,front=t.Z.tur.z+t.Z.tur.hz+.3-(t.gp?t.gp.position.z:0);let best=-1,part='';
 for(const q of H.L){if(q.part!=='hull'&&off||barrel&&q.part!=='gun')continue;const e=q.i,lx=e[0]*dx+e[4]*dy+e[8]*dz,ly=e[1]*dx+e[5]*dy+e[9]*dz,lz=e[2]*dx+e[6]*dy+e[10]*dz,l=hyp(lx,ly,lz),r=ray(q.S,e[0]*px+e[4]*py+e[8]*pz+e[12],e[1]*px+e[5]*py+e[9]*pz+e[13],e[2]*px+e[6]*py+e[10]*pz+e[14],lx/l,ly/l,lz/l,(best<0?maxT:best)*l);if(r<0)continue;
  if(q.part==='gun'){const g=H.inv[2].elements,u=r/l,z=g[2]*(px+dx*u)+g[6]*(py+dy*u)+g[10]*(pz+dz*u)+g[14];if(z>front!==!!barrel)continue}best=r/l;part=q.part}
 return best<0?null:{t:best,part}};
// ---------- trees: a leaning, tapering trunk; the leaves let everything through ----------
// per kind of tree: radius at the foot and at the top, height, lean per metre in x and z, at size 1. The same numbers as the trunks in world.js and retro.js
A.TRUNK={leaf:[[.33,.23,4,0,0]],fir:[[.29,.2,4,0,0]],birch:[[.2,.13,7.4,0,0]],desert:[[.25,.13,4.2,.12,0],[.26,.145,8.4,.07,0]],jungle:[[.39,.21,8.5,0,0],[.23,.125,7.6,.08,0],[0,0,-9,0,0],[.21,.145,7.2,0,0]]};
const kinds=()=>A.TRUNK[A.treeKind()];
// a felled trunk: a tapering round log with two flat ends
const _lw=new T.Vector3();function logRay(L,px,py,pz,dx,dy,dz,maxT,nOut){const a=L.a,b=L.b;let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];const l=hyp(ux,uy,uz);ux/=l;uy/=l;uz/=l;const wx=px-a[0],wy=py-a[1],wz=pz-a[2],m=wx*ux+wy*uy+wz*uz,n=dx*ux+dy*uy+dz*uz,k=(L.r1-L.r0)/l,q=L.r0+k*m;
 const DD=1-n*n-k*k*n*n,WD=wx*dx+wy*dy+wz*dz-m*n-k*n*q,WW=wx*wx+wy*wy+wz*wz-m*m-q*q;let t=-1,cap=0;const D=WD*WD-DD*WW;
 if(DD>1e-7&&D>=0){const e=(-WD-sqrt(D))/DD,at=m+n*e;if(e>=0&&at>=0&&at<=l)t=e}
 if(abs(n)>1e-6){const up=n>0,e=up?-m/n:(l-m)/n,r=up?L.r0:L.r1;if(e>=0&&(t<0||e<t)){const x=wx+dx*e-(up?0:ux*l),y=wy+dy*e-(up?0:uy*l),z=wz+dz*e-(up?0:uz*l);if(x*x+y*y+z*z<=r*r){t=e;cap=up?-1:1}}}
 if(t<0||t>maxT)return -1;if(nOut){if(cap)nOut.set(ux*cap,uy*cap,uz*cap);else{const at=m+n*t;nOut.set(wx+dx*t-ux*at,wy+dy*t-uy*at,wz+dz*t-uz*at).normalize()}}return t}
function treeRay(px,py,pz,dx,dy,dz,maxT,nOut){if(!A.tb||!A.trees.length)return -1;const K=kinds();let best=-1;TREE.i=-1;
 // walk the 24 m squares the shot crosses
 const C=24,H=A.HALF;let i=Math.floor((px+H)/C),j=Math.floor((pz+H)/C);const si=dx>0?1:-1,sj=dz>0?1:-1,tx=abs(dx)>1e-9?C/abs(dx):1e9,tz=abs(dz)>1e-9?C/abs(dz):1e9;let nx=tx<1e9?((i+(si>0?1:0))*C-H-px)/dx:1e9,nz=tz<1e9?((j+(sj>0?1:0))*C-H-pz)/dz:1e9;
 for(let g=0;g<80;g++){const L=A.tb.get(i*4096+j);if(L)for(let q=0;q<L.length;q++){const t=A.trees[L[q]];if(t.down&&!t.cut)continue;const top=t.down?A.stumpH(t)/t.s:1e9,k=K[t.ty]||K[K.length-1],s=t.s,R=k[0]*s,ux=t.x-px,uz=t.z-pz,f=dx*dx+dz*dz;if(f<1e-9)continue;const m=(ux*dx+uz*dz)/f;if(m<-1||m>(best<0?maxT:best)+1)continue;
   const h=(py+dy*m-t.y)/s;if(!t.down&&(h<-.3||h>k[2]+.3))continue;const hh=min(max(h,0),k[2]),r=(k[0]+(k[1]-k[0])*hh/k[2])*s,X=ux+k[3]*hh*s,Z=uz+k[4]*hh*s,n=(X*dx+Z*dz)/f,d2=X*X+Z*Z-n*n*f;if(d2>=r*r||h<0&&!t.down||h>k[2])continue;const g=sqrt((r*r-d2)/f);let e=n-g,up=0;
   if(t.down){const hy=(py+dy*e-t.y)/s;if(e<0||hy>top){if(dy>=0)continue;const c=(t.y+top*s-py)/dy;if(c<n-g||c>n+g)continue;e=c;up=1}else if(hy<-.3)continue} // a stump: its side, or its top from above
   if(e<0||e>(best<0?maxT:best))continue;best=e;TREE.i=L[q];if(nOut)up?nOut.set(0,1,0):nOut.set(px+dx*e-t.x,0,pz+dz*e-t.z).normalize()}
  const F=A.lb&&A.lb.size&&A.lb.get(i*4096+j);if(F)for(const q of F){const e=logRay(A.treeLog(A.trees[q]),px,py,pz,dx,dy,dz,best<0?maxT:best,nOut);if(e>=0){best=e;TREE.i=q}}
  const lim=best>=0?min(best,maxT):maxT;if(min(nx,nz)>lim)break;if(nx<nz){nx+=tx;i+=si}else{nz+=tz;j+=sj}}
 return best}
// along a line of length len: {t,o} of the first tree trunk or drawn thing, or null. big: only what is wide enough to stop a blast or a tank's view
const R={t:0,o:null},_n=new T.Vector3();
A.softHit=function(px,py,pz,dx,dy,dz,len,nOut,big){let t=propRay(px,py,pz,dx,dy,dz,len,nOut);R.o=null;if(t>=0){R.t=t;R.o=PROP}if(!big){const q=treeRay(px,py,pz,dx,dy,dz,t<0?len:t,_n);if(q>=0){R.t=q;R.o=TREE;if(nOut)nOut.copy(_n)}}return R.o?R:null};
{const w0=A.wallHit;A.wallHit=function(ax,ay,az,bx,by,bz){const w=w0(ax,ay,az,bx,by,bz),dx=bx-ax,dy=by-ay,dz=bz-az,l=sqrt(dx*dx+dy*dy+dz*dz);if(l<1e-6)return w;const q=A.softHit(ax,ay,az,dx/l,dy/l,dz/l,w<0?l:w,null,A.bigOnly);return q?q.t:w}}
const big=f=>function(){const b=A.bigOnly;A.bigOnly=true;try{return f.apply(this,arguments)}finally{A.bigOnly=b}};A.big=big;A.blastOpen=big(A.blastOpen);
{const b0=A.buildMap;A.buildMap=function(){P=[];const r=b0.apply(this,arguments);if(!A.HEADLESS){A.propsScan();for(const o of A.solids){const s=o.src||o;if(!s.geo||!s.m4||o.room)continue;const g=s.geo;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,e=s.m4.elements;A.reach(o,hyp(max(-b.min.x,b.max.x),max(-b.min.z,b.max.z))+hyp(e[12]-o.x,e[14]-o.z))}}return r}}
{const v0=A.updateVeg;A.updateVeg=function(){if(P.length)fresh();return v0.apply(this,arguments)}} // once a step: boats move
// soft: stops shots, never men or tanks (heaps of bamboo huts)
const circ0=A.circleBox;A.circleBox=function(x,z,r,y,o){return o.soft?null:circ0(x,z,r,y,o)};
// for rooms.js: its boxes are the walls; frames, signs and shutters come from the picture
A.meshRay=function(px,py,pz,dx,dy,dz,o,maxT,nOut){const S=o.geo&&o.m4?of(o):null;if(!S)return -1;const e=o.m4.elements,rx=px-e[12],rz=pz-e[14],ex=dx*o.c-dz*o.s,ez=dx*o.s+dz*o.c,t=ray(S,rx*o.c-rz*o.s,py-e[13],rx*o.s+rz*o.c,ex,dy,ez,maxT);if(t>=0&&nOut)normal(S,ex,dy,ez,nOut);return t};
A.seenShape=of; // tests
// ---------- the player's own eye: it stays out of what is drawn ----------
// nearest point of a drawn mesh to x,y,z in its own frame, within Q.d. Q.f: on the side you see (the back of a triangle is not drawn)
const Q={d:0,x:0,y:0,z:0,f:true};
function triNear(px,py,pz,ax,ay,az,ex,ey,ez,fx,fy,fz){const wx=px-ax,wy=py-ay,wz=pz-az,d1=ex*wx+ey*wy+ez*wz,d2=fx*wx+fy*wy+fz*wz,ee=ex*ex+ey*ey+ez*ez,ef=ex*fx+ey*fy+ez*fz,ff=fx*fx+fy*fy+fz*fz,D=ee*ff-ef*ef;let u,v;
 const c01=(a)=>a<0?0:a>1?1:a;if(D>1e-12){u=(ff*d1-ef*d2)/D;v=(ee*d2-ef*d1)/D}else{u=-1;v=-1}
 if(u<0||v<0||u+v>1){let b=1e18,bu=0,bv=0;const t=(U,V)=>{const x=ex*U+fx*V-wx,y=ey*U+fy*V-wy,z=ez*U+fz*V-wz,d=x*x+y*y+z*z;if(d<b){b=d;bu=U;bv=V}};t(c01(d1/(ee||1)),0);t(0,c01(d2/(ff||1)));const k=c01((d2-d1+ee-ef)/((ee-2*ef+ff)||1));t(1-k,k);u=bu;v=bv}
 const x=ax+ex*u+fx*v,y=ay+ey*u+fy*v,z=az+ez*u+fz*v,d=hyp(px-x,py-y,pz-z);if(d>=Q.d)return false;Q.d=d;Q.x=x;Q.y=y;Q.z=z;Q.f=(px-x)*(ey*fz-ez*fy)+(py-y)*(ez*fx-ex*fz)+(pz-z)*(ex*fy-ey*fx)>=0;return true}
const boxOff=(B,b,x,y,z)=>hyp(max(B[b]-x,0,x-B[b+3]),max(B[b+1]-y,0,y-B[b+4]),max(B[b+2]-z,0,z-B[b+5]));
function near(S,x,y,z){const V=S.V,B=S.B,N=S.N;let sp=0,n=0,got=false;for(;;){if(boxOff(B,n*6,x,y,z)<Q.d){const c=N[n*2+1];if(c<0){st[sp++]=N[n*2];n++;continue}for(let i=N[n*2],e=i+c;i<e;i++){const o=i*9;if(triNear(x,y,z,V[o],V[o+1],V[o+2],V[o+3],V[o+4],V[o+5],V[o+6],V[o+7],V[o+8]))got=true}}if(!sp)return got;n=st[--sp]}}
const eL=[],W=A.NEAR={d:0,x:0,y:0,z:0,f:true};
// buildings, walls and rubble within R of x,y,z: the distance to the nearest drawn surface (R when there is none); its point is in A.NEAR
A.wallNear=function(x,y,z,R,all){W.d=R;W.f=true;A.solidsNear(x,z,R+.1,eL);
 for(const o of eL){const s=o.src||o,set=()=>{W.d=Q.d;W.f=Q.f;W.x=o.x+Q.x*o.c+Q.z*o.s;W.z=o.z-Q.x*o.s+Q.z*o.c;W.y=Q.y};Q.d=W.d;const S=s.geo&&s.m4&&!(o.tower&&o.tower.t!==undefined)?of(o):null;
  if(S){const e=s.m4.elements,rx=x-e[12],rz=z-e[14];if(near(S,rx*o.c-rz*o.s,y-e[13],rx*o.s+rz*o.c)){W.d=Q.d;W.f=Q.f;W.x=e[12]+Q.x*o.c+Q.z*o.s;W.y=e[13]+Q.y;W.z=e[14]-Q.x*o.s+Q.z*o.c}}
  else if(!s.geo&&!o.fwd&&!o.room){const rx=x-o.x,rz=z-o.z,a=rx*o.c-rz*o.s,b=rx*o.s+rz*o.c;Q.x=min(max(a,-o.hx),o.hx);Q.y=min(max(y,o.y-o.hy),o.y+o.hy);Q.z=min(max(b,-o.hz),o.hz);const d=hyp(a-Q.x,y-Q.y,b-Q.z);if(d<W.d){Q.d=d;Q.f=d>0;set()}}
  const q=A.dressOf?A.dressOf(o):null;if(q){Q.d=W.d;if(boxOff(q.B,0,x,y,z)<Q.d){let got=false;const V=q.V;for(let i=0,e=q.n*9;i<e;i+=9)if(triNear(x,y,z,V[i],V[i+1],V[i+2],V[i+3],V[i+4],V[i+5],V[i+6],V[i+7],V[i+8]))got=true;if(got){W.d=Q.d;W.f=Q.f;W.x=Q.x;W.y=Q.y;W.z=Q.z}}}}
 if(all)for(const p of P){if(!p.on||hyp(p.x-x,p.y-y,p.z-z)>p.r*p.k*1.01+W.d)continue;if(p.S===undefined)p.S=shape(p.m.geometry);if(!p.S||!(p.k>0))continue;if(p.f!==mk){p.f=mk;p.q.copy(p.m.matrixWorld).invert()}const e=p.q.elements;Q.d=W.d/p.k;if(near(p.S,e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14])){W.d=Q.d*p.k;W.f=true}}
 return W.d};
// metres from a to b before a drawn surface is in the way, -1 if none. Only its front counts: whoever is inside gets out. tall: leave out what you climb over
A.eyeStop=function(ax,ay,az,bx,by,bz,tall){const dx=bx-ax,dy=by-ay,dz=bz-az,l=hyp(dx,dy,dz);if(l<1e-4)return -1;let b=-1;const g=A.H(bx,bz);A.solidsNear(bx,bz,l+.1,eL);
 for(const o of eL){if(tall&&o.y+o.hy-g<=1.5)continue;back=false;const t=A.rayBox(ax,ay,az,dx/l,dy/l,dz/l,o,b<0?l:b,null);if(t>=0&&!back)b=t}return b};
// the near edge of the picture: small enough that no corner of it reaches into a wall, never smaller than needed, because far things flicker then
A.eyeNear=function(c,own,far){const p=c.position,th=Math.tan(c.fov*Math.PI/360)/(c.zoom||1),k=sqrt(1+th*th*(1+c.aspect*c.aspect)),M=.3;let d=A.wallNear(p.x,p.y,p.z,M*k*1.1,true);
 d=min(d,max(.05,(p.y-A.H(p.x,p.z))*.8));for(let i=0;i<8;i++){const a=i*.785,h=p.y-A.H(p.x+Math.sin(a)*.4,p.z+Math.cos(a)*.4);d=min(d,h<=0?.2:hyp(.4,h))}
 for(const t of A.tanks||[]){if(t===own||t.foot||t.fly||!t.v||abs(t.pos.x-p.x)>9||abs(t.pos.z-p.z)>9)continue;const s=Math.sin(t.yaw),q=Math.cos(t.yaw),x=p.x-t.pos.x,z=p.z-t.pos.z,v=t.v.dim;d=min(d,max(.1,hyp(max(0,abs(x*q-z*s)-v.W/2-.2),max(0,p.y-t.pos.y-v.H-1),max(0,abs(x*s+z*q)-v.L/2-.2))))}
 let n=max(.03,min(M,d*.92/k));if(far>n&&n>=M-.001){n=far;for(let i=0;i<5;i++){const u=i?(i&1?1:-1)*c.aspect*th:0,w=i?(i&2?1:-1)*th:0;_lw.set(u,w,-1).applyQuaternion(c.quaternion).multiplyScalar(far);const b=A.bigOnly;A.bigOnly=true;const t=A.wallHit(p.x,p.y,p.z,p.x+_lw.x,p.y+_lw.y,p.z+_lw.z);A.bigOnly=b;if(t>=0)n=min(n,max(M,t/hyp(1,u,w)*.9))}}
 return n};
})(window.AH);
