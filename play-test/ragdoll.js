// Ragdolls: a jointed body with weight for every man who falls (soldiers, bailed-out crew, villagers). No library, no other file changed for it:
// it takes over A.lieDown, A.updateCrew's fallen men and A.bodyBlast. 14 joints held together by distances (position based dynamics, 120 steps a second),
// limits on spine, hips, knees, neck, spheres against the ground, walls, rubble and tank hulls, real friction. The rifle on his back comes loose.
// Bodies that lie still go to sleep and are baked into ONE mesh, so a field of dead costs less to draw than before.
// Loaded after gore.js, commander.js, press.js and portraits.js; medic.js builds on it.
(function(A){'use strict';
const T=window.THREE;if(!T)return;
// All tuning in one place
const R=A.RAG={on:true,far:130,max:()=>A.sel&&A.sel.q==='low'?5:14,grav:9.8,mu:0.6,iters:6,sleep:0.09,awake:7,vmax:14,bodies:true};
const H=1/120,K=1.1; // time step, size of a soldier's mesh
const HD=0,SL=1,SR=2,W=3,PL=4,PR=5,EL=6,ER=7,AL=8,AR=9,KL=10,KR=11,FL=12,FR=13,PK=14,G0=15,G1=16,N=17;
// where the joints of a standing man are (mesh units), how thick he is there, how easily each part is pushed about
const REST=[[0,1.70,0],[-.33,1.38,.02],[.33,1.38,.02],[0,1.02,0],[-.12,.82,0],[.12,.82,0],[-.33,1.08,.03],[.33,1.08,.03],[-.33,.78,.04],[.33,.78,.04],[-.12,.41,0],[.12,.41,0],[-.12,.06,0],[.12,.06,0],[0,1.2,-.2],[.14,.65,-.24],[.14,1.6,-.24]];
const RAD=[.21,.115,.115,.17,.14,.14,.11,.11,.13,.13,.09,.09,.15,.15,.08,.03,.03];
const SLIP=[1,1,1,1,1,1,1,1,1,1,.45,.45,.3,.3,1,1,1]; // boots and knees slide out from under him
const INV=[1,.7,.7,.5,.6,.6,1.4,1.4,2,2,1,1,1.4,1.4,.9,2,1.4];
const dist=(a,b)=>K*Math.hypot(REST[a][0]-REST[b][0],REST[a][1]-REST[b][1],REST[a][2]-REST[b][2]);
// a, b, shortest, longest (parts of the standing distance); one number = rigid
const C=[];const L=(a,b,lo,hi)=>{const d=dist(a,b);C.push([a,b,d*(lo===undefined?1:lo),d*(hi===undefined?(lo===undefined?1:9):hi)])},M=(a,b,m)=>C.push([a,b,m,9]);
L(SL,SR);L(SL,W);L(SR,W);L(PK,SL);L(PK,SR);L(PK,W);L(W,PL);L(W,PR);L(PL,PR);
L(HD,SL,.86,1.1);L(HD,SR,.86,1.1);L(HD,W,.82,1.02);L(HD,PK,.8,1.3);
L(SL,PL,.7,1.06);L(SR,PR,.7,1.06);L(SL,PR,.74,1.06);L(SR,PL,.74,1.06);L(PK,PL,.78,1.5);L(PK,PR,.78,1.5);
L(SL,EL);L(EL,AL);L(SR,ER);L(ER,AR);L(PL,KL);L(KL,FL);L(PR,KR);L(KR,FR);
L(SL,AL,.3,1);L(SR,AR,.3,1);L(PL,FL,.5,1);L(PR,FR,.5,1);
M(EL,SR,.42);M(ER,SL,.42);M(EL,W,.24);M(ER,W,.24);M(AL,W,.2);M(AR,W,.2);M(AL,HD,.2);M(AR,HD,.2);M(AL,PL,.15);M(AR,PR,.15);
M(KL,KR,.17);M(FL,FR,.15);M(KL,FR,.14);M(KR,FL,.14);C.push([KL,KR,.17,.86]);M(KL,SL,.36);M(KR,SR,.36);M(FL,W,.45);M(FR,W,.45);M(EL,PK,.2);M(ER,PK,.2);
L(G0,G1); // the rifle: a loose stick
const MID=[[SL,W],[SR,W],[PL,KL],[KL,FL],[PR,KR],[KR,FR],[SL,EL],[EL,AL],[SR,ER],[ER,AR]];
const LIVE=[];A.dolls=LIVE;
const v3=()=>new T.Vector3(),near=[],_n=v3();
// ---------- cutting a part in two, with the cut closed ----------
const KS=['position','normal','color','aT','aK'],cache=new WeakMap();
const q=(x,y,z)=>Math.round(x*2000)+'_'+Math.round(y*2000)+'_'+Math.round(z*2000);
function build(o,ks){const g=new T.BufferGeometry();for(const k of ks)g.setAttribute(k,new T.Float32BufferAttribute(o[k],3));return g}
// one side of the plane y = c (up: above it), moved by dy
function cut(g,c,up,dy){const ks=KS.filter(k=>g.attributes[k]),A3=ks.map(k=>g.attributes[k].array),o={};ks.forEach(k=>o[k]=[]);const n=g.attributes.position.count,seg=[];const s=up?1:-1;
 const vert=i=>A3.map(a=>[a[i*3],a[i*3+1],a[i*3+2]]),mix=(a,b,k)=>a.map((u,i)=>u.map((x,j)=>x+(b[i][j]-x)*k)),push=v=>ks.forEach((k,i)=>o[k].push(v[i][0],v[i][1]+(i?0:dy),v[i][2]));
 for(let t=0;t<n;t+=3){const V=[vert(t),vert(t+1),vert(t+2)],d=V.map(v=>(v[0][1]-c)*s);if(d.every(x=>x<=0))continue;if(d.every(x=>x>=0)){V.forEach(push);continue}
  const P=[],X=[];for(let i=0;i<3;i++){const j=(i+1)%3;if(d[i]>=0)P.push(V[i]);if(d[i]*d[j]<0){const x=mix(V[i],V[j],d[i]/(d[i]-d[j]));P.push(x);X.push(x)}}
  for(let i=1;i<P.length-1;i++){push(P[0]);push(P[i]);push(P[i+1])}if(X.length===2)seg.push(X)}
 // every closed ring of the cut gets a lid
 const par=new Map(),find=k=>{while(par.get(k)!==k)k=par.get(k);return k},key=v=>q(v[0][0],0,v[0][2]);for(const [a,b] of seg){const x=key(a),y=key(b);if(!par.has(x))par.set(x,x);if(!par.has(y))par.set(y,y);par.set(find(x),find(y))}
 const rings=new Map();for(const e of seg){const k=find(key(e[0]));(rings.get(k)||rings.set(k,[]).get(k)).push(e)}
 for(const r of rings.values()){const m=mix(r[0][0],r[0][0],0);m[0]=[0,c,0];for(const e of r){m[0][0]+=(e[0][0][0]+e[1][0][0])/2/r.length;m[0][2]+=(e[0][0][2]+e[1][0][2])/2/r.length}m[1]=[0,-s,0];
  for(const [a,b] of r){const f=(a[0][0]-m[0][0])*(b[0][2]-m[0][2])-(a[0][2]-m[0][2])*(b[0][0]-m[0][0]),A1=a.map(x=>x.slice()),B1=b.map(x=>x.slice());A1[1]=B1[1]=[0,-s,0];push(m);if(f*s>0){push(A1);push(B1)}else{push(B1);push(A1)}}}
 return build(o,ks)}
// the rifle on his back is one long piece of the torso: take it out
function loose(g){const ks=KS.filter(k=>g.attributes[k]),p=g.attributes.position.array,n=p.length/9,par=new Int32Array(n),seen=new Map(),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i};for(let t=0;t<n;t++)par[t]=t;
 for(let t=0;t<n;t++)for(let j=0;j<3;j++){const i=t*9+j*3,k=q(p[i],p[i+1],p[i+2]);if(seen.has(k))par[find(t)]=find(seen.get(k));else seen.set(k,t)}
 const lo={},hi={};for(let t=0;t<n;t++){const r=find(t);for(let j=0;j<3;j++){const y=p[t*9+j*3+1];lo[r]=Math.min(lo[r]??9,y);hi[r]=Math.max(hi[r]??-9,y)}}
 const gT=g.userData.gunT,long=t=>{if(gT!==undefined)return t>=gT;const r=find(t);return hi[r]-lo[r]>.9},a={},b={};let any=false;ks.forEach(k=>{a[k]=[];b[k]=[]});for(let t=0;t<n;t++){const L=long(t);any=any||L;for(const k of ks){const s=g.attributes[k].array;for(let j=0;j<9;j++)(L?b:a)[k].push(s[t*9+j])}}
 if(!any)return {body:g,gun:null};const gg=build(b,ks);gg.computeBoundingBox();const c=gg.boundingBox.getCenter(v3());gg.translate(-c.x,-c.y,-c.z);return {body:build(a,ks),gun:gg}}
const once=(g,k,f)=>{let c=cache.get(g);if(!c)cache.set(g,c={});return c[k]||(c[k]=f())};
const chestOf=g=>once(g,'chest',()=>cut(once(g,'loose',()=>loose(g)).body,.16,true,0)),pelOf=g=>once(g,'pel',()=>cut(once(g,'loose',()=>loose(g)).body,.24,false,0));
const upOf=(g,y)=>once(g,'up',()=>cut(g,-y-.02,true,0)),lowOf=(g,y)=>once(g,'low',()=>cut(g,-y+.05,false,y));
A.dollWarm=m=>{chestOf(m.geo.tor);pelOf(m.geo.tor);upOf(m.geo.arm,.3);lowOf(m.geo.arm,.3);upOf(m.geo.leg,.41);lowOf(m.geo.leg,.41)};
// ---------- the jointed body of units.js gets elbows, knees and a waist ----------
function rig(m){if(m.rag)return m.rag;const g=m.geo,mat=m.head.material,r=m.rag={},mk=(geo,par)=>{const x=new T.Mesh(geo,mat);x.castShadow=m.head.castShadow;par.add(x);return x};
 r.pel=mk(pelOf(g.tor),m);const gn=once(g.tor,'loose',()=>loose(g.tor)).gun;r.gun=gn?mk(gn,m):null;m.tor.userData.whole=g.tor;m.tor.geometry=chestOf(g.tor);r.low=[];
 m.arms.forEach((a,i)=>{const c=a.children[0];c.userData.whole=g.arm;c.geometry=upOf(g.arm,.3);const l=mk(lowOf(g.arm,.3),a);l.position.y=-.3;r.low[i]=l});
 m.legs.forEach((a,i)=>{const c=a.children[0];c.userData.whole=g.leg;c.geometry=upOf(g.leg,.41);const l=mk(lowOf(g.leg,.41),a);l.position.y=-.41;r.low[2+i]=l});return r}
function unbake(m){const r=m.rag;if(!r||!r.bake)return;m.remove(r.bake);r.bake.geometry.dispose();r.bake=null;for(const x of parts(m))if(x!==m.head)x.visible=true;m.head.geometry=m.geo.hd}
const parts=m=>[m.tor,m.head,m.rag.pel,m.arms[0].children[0],m.arms[1].children[0],m.legs[0].children[0],m.legs[1].children[0],...m.rag.low,m.rag.gun].filter(Boolean);
function unrig(m){const r=m.rag;if(!r)return;unbake(m);for(const c of r.pel.children.slice())m.add(c);m.remove(r.pel);if(r.gun)m.remove(r.gun);m.arms.forEach((a,i)=>{a.remove(r.low[i]);a.children[0].geometry=m.geo.arm;a.rotation.set(0,0,0)});m.legs.forEach((a,i)=>{a.remove(r.low[2+i]);a.children[0].geometry=m.geo.leg;a.rotation.set(0,0,0);a.position.set(i?.12:-.12,.82,0)});
 m.tor.geometry=m.geo.tor;m.tor.userData.whole=null;m.hips.rotation.set(0,0,0);m.hips.position.set(0,.82,0);m.head.rotation.set(0,0,0);m.rag=null}
A.dollRig=rig;A.dollUnrig=unrig;
{const m0=A.mendBody;A.mendBody=function(m){if(m.rag)unrig(m);return m0.apply(this,arguments)}}
// all parts that show, in one mesh
const EMPTY=new T.BufferGeometry();EMPTY.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3));
function bake(d){const m=d.m;if(m.rag.bake||!m.visible)return;m.updateMatrixWorld(true);const inv=new T.Matrix4().copy(m.matrixWorld).invert(),L=parts(m).filter(x=>{for(let p=x;p&&p!==m;p=p.parent)if(!p.visible)return false;return true});if(!L.length)return;
 const ks=KS.filter(k=>L.every(x=>x.geometry.attributes[k]));let n=0;for(const x of L)n+=x.geometry.attributes.position.count;const g=new T.BufferGeometry();for(const k of ks)g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*3),3));
 let o=0;const mt=new T.Matrix4();for(const x of L){mt.multiplyMatrices(inv,x.matrixWorld);const e=mt.elements,c=x.geometry.attributes.position.count;for(const k of ks){const s=x.geometry.attributes[k].array,t=g.attributes[k].array;
   if(k==='color'||k==='aT'||k==='aK')t.set(s.subarray?s.subarray(0,c*3):s,o*3);else{const w=k==='position'?1:0;for(let i=0;i<c;i++){const a=s[i*3],b=s[i*3+1],z=s[i*3+2],j=(o+i)*3;t[j]=e[0]*a+e[4]*b+e[8]*z+w*e[12];t[j+1]=e[1]*a+e[5]*b+e[9]*z+w*e[13];t[j+2]=e[2]*a+e[6]*b+e[10]*z+w*e[14]}}}o+=c}
 const b=m.rag.bake=new T.Mesh(g,m.head.material);b.castShadow=m.head.castShadow;m.add(b);/* the head's own mesh is emptied, not hidden: gore.js reads head.visible as 'still has a head' */for(const x of parts(m))if(x!==m.head)x.visible=false;m.head.geometry=EMPTY} // gore.js reads head.visible as "still has a head"
// ---------- from joints to the picture. X: 3 numbers a joint ----------
const r1=v3(),u1=v3(),f1=v3(),r2=v3(),u2=v3(),f2=v3(),a1=v3(),b1=v3(),c1=v3(),x1=v3(),y1=v3(),z1=v3(),mt=new T.Matrix4(),qc=new T.Quaternion(),qp=new T.Quaternion(),qi=new T.Quaternion(),qa=new T.Quaternion(),qb=new T.Quaternion();
const at=(X,i,o)=>o.set(X[i*3],X[i*3+1],X[i*3+2]);
function basis(r,u,f,Q){f.crossVectors(r,u);if(f.lengthSq()<1e-8)return false;f.normalize();u.crossVectors(f,r).normalize();mt.makeBasis(r,u,f);Q.setFromRotationMatrix(mt);return true}
function limb(d,z,Q){y1.copy(d).negate();z1.copy(z).addScaledVector(y1,-z.dot(y1));if(z1.lengthSq()<1e-6)z1.set(y1.y,-y1.x,0.01);z1.normalize();x1.crossVectors(y1,z1);mt.makeBasis(x1,y1,z1);return Q.setFromRotationMatrix(mt)}
// the head turns toward X.look, as far as a neck goes (about 75 degrees). h: head, u: up, f: where it looks now
const gz=v3(),gr=v3(),gu=v3(),gq=new T.Quaternion();
function gaze(X,h,u,f,Q){gz.set(X.look[0],X.look[1],X.look[2]).sub(h).normalize();const a=Math.acos(Math.max(-1,Math.min(1,gz.dot(f))));if(a>1.3){gr.copy(f);const k=1.3/a,s=Math.sin(a);if(s<1e-3)return;gz.multiplyScalar(Math.sin(k*a)/s).addScaledVector(gr,Math.sin((1-k)*a)/s).normalize()}
 gu.copy(u).addScaledVector(gz,-u.dot(gz));if(gu.lengthSq()<1e-4)return;gu.normalize();gr.crossVectors(gu,gz);mt.makeBasis(gr,gu,gz);Q.slerp(gq.setFromRotationMatrix(mt),Math.min(1,X.lookK))}
function skin(m,X){const r=rig(m);if(r.bake)unbake(m);at(X,W,a1);m.position.copy(a1);m.rotation.set(0,0,0);m.scale.setScalar(K);
 if(m.tor.geometry===m.geo.hole){m.tor.userData.whole=m.geo.hole;m.tor.geometry=chestOf(m.geo.hole)}
 for(const c of m.children)if(c.userData.cap&&c.visible){const x=c.position.x;r.pel.add(c);c.position.set(x,-.04,0);break}
 at(X,SL,b1);at(X,SR,c1);r1.copy(c1).sub(b1).normalize();u1.copy(b1).add(c1).multiplyScalar(.5);const nx=u1.x,ny=u1.y,nz=u1.z;u1.sub(a1);basis(r1,u1,f1,qc);
 m.hips.quaternion.copy(qc);m.hips.position.set(0,-.2,0).applyQuaternion(qc);qi.copy(qc).invert();
 // head: follows the neck, looks where the chest does
 at(X,HD,b1);u2.set(b1.x-nx,b1.y-ny,b1.z-nz).normalize();r2.copy(r1).addScaledVector(u2,-r1.dot(u2)).normalize();if(basis(r2,u2,f2,qa)){if(X.look&&X.lookK>0)gaze(X,b1,u2,f2,qa);m.head.quaternion.copy(qi).multiply(qa)}
 for(let i=0;i<2;i++){at(X,SL+i,b1);at(X,EL+i,c1);x1.copy(c1).sub(b1).normalize();r2.copy(x1);at(X,AL+i,b1);u2.copy(b1).sub(c1).normalize(); // r2 upper, u2 lower
  f2.crossVectors(r2,r1).multiplyScalar(.25).addScaledVector(f1,.12).add(u2).addScaledVector(r2,-u2.dot(r2));limb(r2,f2,qa);m.arms[i].quaternion.copy(qi).multiply(qa);limb(u2,f2.lengthSq()>1e-4?f2:f1,qb);r.low[i].quaternion.copy(qa.invert()).multiply(qb)}
 at(X,PL,b1);at(X,PR,c1);r1.copy(c1).sub(b1).normalize();u1.copy(a1).sub(b1.add(c1).multiplyScalar(.5));const px=b1.x,py=b1.y,pz=b1.z;basis(r1,u1,f1,qp);r.pel.quaternion.copy(qp);r.pel.position.set((px-a1.x)/K,(py-a1.y)/K,(pz-a1.z)/K);
 for(let i=0;i<2;i++){const l=m.legs[i];l.position.set(i?.12:-.12,0,0).applyQuaternion(qp).add(r.pel.position);at(X,PL+i,b1);at(X,KL+i,c1);r2.copy(c1).sub(b1).normalize();at(X,FL+i,b1);u2.copy(b1).sub(c1).normalize();
  f2.crossVectors(r2,r1).multiplyScalar(.3).addScaledVector(f1,.05).sub(u2).addScaledVector(r2,u2.dot(r2));limb(r2,f2,qa);l.quaternion.copy(qa);limb(u2,f2,qb);r.low[2+i].quaternion.copy(qa.invert()).multiply(qb)}
 if(r.gun){if(X.length<N*3||X.hideGun)r.gun.visible=false;else{r.gun.visible=true;at(X,G0,b1);at(X,G1,c1);u1.copy(c1).sub(b1).normalize();r.gun.quaternion.setFromUnitVectors(y1.set(0,1,0),u1);r.gun.position.copy(b1.add(c1).multiplyScalar(.5).sub(a1)).multiplyScalar(1/K)}}}
A.dollSkin=skin;
// ---------- the joints of a body as it stands right now ----------
function joints(m,X){m.updateWorldMatrix(true,true);const p=(o,x,y,z,i)=>{a1.set(x,y,z).applyMatrix4(o.matrixWorld);X[i*3]=a1.x;X[i*3+1]=a1.y;X[i*3+2]=a1.z};
 p(m.hips,0,.88,0,HD);p(m.hips,-.33,.56,.02,SL);p(m.hips,.33,.56,.02,SR);p(m.hips,0,.2,0,W);p(m.hips,-.12,0,0,PL);p(m.hips,.12,0,0,PR);p(m.hips,0,.38,-.2,PK);p(m.hips,.14,-.17,-.24,G0);p(m.hips,.14,.78,-.24,G1);
 for(let i=0;i<2;i++){p(m.arms[i],0,-.3,0,EL+i);p(m.arms[i],0,-.6,0,AL+i);p(m.legs[i],0,-.41,0,KL+i);p(m.legs[i],0,-.76,0,FL+i)}return X}
A.dollJoints=joints;
// ---------- one body ----------
function solve(d){const X=d.X;for(let k=0;k<C.length;k++){const c=C[k],i=c[0]*3,j=c[1]*3,dx=X[j]-X[i],dy=X[j+1]-X[i+1],dz=X[j+2]-X[i+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6;let e;if(l<c[2])e=c[2]-l;else if(l>c[3])e=c[3]-l;else continue;
  const wa=INV[c[0]],wb=INV[c[1]],s=e/l/(wa+wb),a=s*wa,b=s*wb;X[i]-=dx*a;X[i+1]-=dy*a;X[i+2]-=dz*a;X[j]+=dx*b;X[j+1]+=dy*b;X[j+2]+=dz*b}
 // knees bend one way only, thighs don't fold far back
 const rx=X[PR*3]-X[PL*3],ry=X[PR*3+1]-X[PL*3+1],rz=X[PR*3+2]-X[PL*3+2],rl=Math.hypot(rx,ry,rz)||1,ux=X[W*3]-(X[PL*3]+X[PR*3])/2,uy=X[W*3+1]-(X[PL*3+1]+X[PR*3+1])/2,uz=X[W*3+2]-(X[PL*3+2]+X[PR*3+2])/2;
 let fx=ry*uz-rz*uy,fy=rz*ux-rx*uz,fz=rx*uy-ry*ux;const fl=Math.hypot(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
 for(let s=0;s<2;s++){const h=(PL+s)*3,k=(KL+s)*3,f=(FL+s)*3,tx=X[k]-X[h],ty=X[k+1]-X[h+1],tz=X[k+2]-X[h+2];let bx=ty*rz-tz*ry,by=tz*rx-tx*rz,bz=tx*ry-ty*rx;const bl=Math.hypot(bx,by,bz);
  if(bl>.02){bx/=bl;by/=bl;bz/=bl;const g=(X[f]-X[k])*bx+(X[f+1]-X[k+1])*by+(X[f+2]-X[k+2])*bz;if(g>.01){const e=(g-.01)*.4;X[f]-=bx*e;X[f+1]-=by*e;X[f+2]-=bz*e;X[k]+=bx*e*.6;X[k+1]+=by*e*.6;X[k+2]+=bz*e*.6}}
  const g=tx*fx+ty*fy+tz*fz;if(g<-.16){const e=(-.16-g)*.4;X[k]+=fx*e;X[k+1]+=fy*e;X[k+2]+=fz*e;X[h]-=fx*e*.4;X[h+1]-=fy*e*.4;X[h+2]-=fz*e*.4}}}
// push point (x,y,z) out by e along n; friction takes its sideways way
function touch(d,i,nx,ny,nz,e){const X=d.X,P=d.P,o=i*3;X[o]+=nx*e;X[o+1]+=ny*e;X[o+2]+=nz*e;let vx=X[o]-P[o],vy=X[o+1]-P[o+1],vz=X[o+2]-P[o+2];const vn=vx*nx+vy*ny+vz*nz;if(vn>0){P[o]+=nx*vn;P[o+1]+=ny*vn;P[o+2]+=nz*vn;vx-=nx*vn;vy-=ny*vn;vz-=nz*vn}else{vx-=nx*vn;vy-=ny*vn;vz-=nz*vn}
 const l=Math.hypot(vx,vy,vz);if(l>1e-9){const k=Math.min(1,(R.mu*SLIP[i]*e+l*.012)/l);X[o]-=vx*k;X[o+1]-=vy*k;X[o+2]-=vz*k}d.c++}
const out=[0,0,0,0];
// how a ball at x,y,z sits in box o: normal and depth in out, or false. px.. = where it was, so a fast limb leaves on the side it came from
function ball(o,x,y,z,r,px,py,pz){const dx=x-o.x,dz=z-o.z,lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c,ly=y-o.y;if(lx>o.hx+r||lx<-o.hx-r||lz>o.hz+r||lz<-o.hz-r)return false;let hy=o.hy;
 if(o.tops){const n=o.tops.length;hy=o.tops[Math.max(0,Math.min(n-1,Math.floor((lx+o.hx)/(o.hx*2)*n)))]}const lo=-o.hy+(o.gap||0);if(ly>hy+r||ly<lo-r)return false;
 const cx=Math.max(-o.hx,Math.min(o.hx,lx)),cy=Math.max(lo,Math.min(hy,ly)),cz=Math.max(-o.hz,Math.min(o.hz,lz));let ax=lx-cx,ay=ly-cy,az=lz-cz,l=Math.hypot(ax,ay,az),e;if(l>r)return false;
 if(l>1e-5){ax/=l;ay/=l;az/=l;e=r-l}
 else{const qx=px-o.x,qz=pz-o.z,wx=qx*o.c-qz*o.s,wz=qx*o.s+qz*o.c,wy=py-o.y,tp=hy-ly,sx=o.hx-Math.abs(lx),sz=o.hz-Math.abs(lz);ax=ay=az=0;
  if(wy>=hy-.02||tp<Math.min(sx,sz)*1.2&&tp<.5){ay=1;e=tp+r}else if(Math.abs(wx)>o.hx-.01||sx<sz&&!(Math.abs(wz)>o.hz-.01)){ax=Math.sign(lx)||1;e=sx+r}else{az=Math.sign(lz)||1;e=sz+r}}
 out[0]=ax*o.c+az*o.s;out[1]=ay;out[2]=-ax*o.s+az*o.c;out[3]=e;return true}
function hull(t){const v=t.v.dim,h=v.H*.62;return {x:t.pos.x,y:t.pos.y+(h+.5)/2,z:t.pos.z,hx:v.W/2,hz:v.L/2,hy:(h-.5)/2,c:Math.cos(t.yaw),s:Math.sin(t.yaw)}}
function around(d){const x=d.X[W*3],z=d.X[W*3+2];A.solidsNear(x,z,2.4,near);const S=d.S;S.length=0;for(const o of near){const e=Math.hypot(o.x-x,o.z-z);if(e<o.r+2.4){if(o.room)A.rooms.solids(o,x,d.X[W*3+1],z,2,S);else S.push(o)}}for(const t of A.tanks)if(t.v&&t.v.dim&&!t.foot&&!t.fly&&Math.hypot(t.pos.x-x,t.pos.z-z)<t.v.dim.L/2+3)S.push(hull(t));d.sT=10}
function hit(d,solids){const X=d.X,P=d.P;for(let i=0;i<N;i++){const o=i*3,r=RAD[i],g=A.H(X[o],X[o+2]);if(X[o+1]<g+r){const nx=d.nx,ny=d.ny,nz=d.nz;touch(d,i,nx,ny,nz,(g+r-X[o+1])*ny)}}
 if(!solids||!d.S.length)return;for(const s of d.S){for(let i=0;i<N;i++){const o=i*3;if(ball(s,X[o],X[o+1],X[o+2],RAD[i],P[o],P[o+1],P[o+2]))touch(d,i,out[0],out[1],out[2],out[3])}
  for(const [a,b] of MID){const i=a*3,j=b*3;if(ball(s,(X[i]+X[j])/2,(X[i+1]+X[j+1])/2,(X[i+2]+X[j+2])/2,.06,(P[i]+P[j])/2,(P[i+1]+P[j+1])/2,(P[i+2]+P[j+2])/2)){const e=out[3],x=out[0],y=out[1],z=out[2];touch(d,a,x,y,z,e*.8);touch(d,b,x,y,z,e*.8)}}}}
function step(d){const X=d.X,P=d.P,g=R.grav*H*H,vm=R.vmax*H,dm=d.c>3?.990:.9985;for(let o=0;o<N*3;o+=3){let x=(X[o]-P[o])*dm,y=(X[o+1]-P[o+1])*dm-g,z=(X[o+2]-P[o+2])*dm;const l=Math.hypot(x,y,z);if(l>vm){x*=vm/l;y*=vm/l;z*=vm/l}P[o]=X[o];P[o+1]=X[o+1];P[o+2]=X[o+2];X[o]+=x;X[o+1]+=y;X[o+2]+=z}
 // nobody stays sitting up: a limp back tips over the way it leans
 if(d.c>2&&!d.pin){const hx=X[HD*3]-X[W*3],hy=X[HD*3+1]-X[W*3+1],hz=X[HD*3+2]-X[W*3+2];if(hy>.3){const l=Math.hypot(hx,hz)||1,f=6*H*H*Math.min(1,hy/.5);for(const i of[HD,SL,SR,PK]){X[i*3]+=(hx/l+d.tx)*f;X[i*3+2]+=(hz/l+d.tz)*f}}}
 d.c=0;for(let k=0;k<R.iters;k++){solve(d);if(d.pin)for(const p of d.pin){const o=p.i*3;X[o]+=(p.x-X[o])*p.k;X[o+1]+=(p.y-X[o+1])*p.k;X[o+2]+=(p.z-X[o+2])*p.k}if(k===2)hit(d,true)}hit(d,true);
 let mx=0;for(let o=0;o<G0*3;o+=3){const v=Math.abs(X[o]-P[o])+Math.abs(X[o+1]-P[o+1])+Math.abs(X[o+2]-P[o+2]);if(v>mx)mx=v}d.v=mx/H;
 if(d.v<R.sleep*3&&d.c>4){d.still+=H;if(!d.pin&&!d.keep)for(let o=0;o<N*3;o++)P[o]+=(X[o]-P[o])*.25}else d.still=0} // almost at rest: the last trembling is taken out
// bodies on top of each other
function pile(d){for(const e of LIVE){if(e===d||e.gone)continue;for(const i of[W,HD,SL,SR])for(const j of[W,HD,SL,SR]){const a=i*3,b=j*3,dx=d.X[a]-e.X[b],dy=d.X[a+1]-e.X[b+1],dz=d.X[a+2]-e.X[b+2],r=RAD[i]+RAD[j],l2=dx*dx+dy*dy+dz*dz;if(l2<r*r&&l2>1e-6){const l=Math.sqrt(l2),k=(r-l)*.5;touch(d,i,dx/l,dy/l,dz/l,k)}}}}
// does anything still carry him: ground, something solid, or another body
const REST5=[HD,SL,SR,W,PL,PR];
function held(d){const X=d.X;for(const i of REST5){const o=i*3;if(X[o+1]<A.H(X[o],X[o+2])+RAD[i]+.12)return true}around(d);
 for(const s of d.S)for(const i of REST5){const o=i*3;if(ball(s,X[o],X[o+1],X[o+2],RAD[i]+.12,X[o],X[o+1],X[o+2]))return true}
 for(const e of LIVE)if(e!==d&&!e.gone&&e.m.visible)for(const i of REST5)for(let j=0;j<FL;j++){const a=i*3,b=j*3,r=RAD[i]+RAD[j]+.12,x=X[a]-e.X[b],y=X[a+1]-e.X[b+1],z=X[a+2]-e.X[b+2];if(y>0&&x*x+y*y+z*z<r*r)return true}
 return false}
function drop(d){d.P.set(d.X);wake(d);d.c=0}
const count=()=>{let n=0;for(const d of LIVE)if(!d.sleep)n++;return n};
// start: q = whoever falls (x, y, z, mesh with joints). v = speed he had
A.dollStart=function(q,vx,vz,force){if(A.HEADLESS||!R.on||!q.mesh||!q.mesh.hips)return null;if(!force&&count()>=R.max())return null;
 const m=q.mesh,d={q,m,X:new Float64Array(N*3),P:new Float64Array(N*3),S:[],sT:0,acc:0,t:0,still:0,c:0,v:9,sleep:false,nx:0,ny:1,nz:0};{const a=Math.random()*6.283;d.tx=Math.sin(a)*.5;d.tz=Math.cos(a)*.5}joints(m,d.X);if(A.gait&&!q.ride&&!q.car&&!q.knelt)A.gait.joints(q,d.X);if(!isFinite(d.X[0]+d.X[1]+d.X[40]))return null;
 if(m.parent!==A.scene){if(m.parent)m.parent.remove(m);A.scene.add(m)}
 for(let i=0;i<N;i++){d.P[i*3]=d.X[i*3]-((vx||0)+(Math.random()-.5)*.25)*H;d.P[i*3+1]=d.X[i*3+1];d.P[i*3+2]=d.X[i*3+2]-((vz||0)+(Math.random()-.5)*.25)*H}
 for(const i of[HD,SL,SR]){d.P[i*3]-=(d.tx*1.6+(vx||0)*.35)*H;d.P[i*3+2]-=(d.tz*1.6+(vz||0)*.35)*H}
 d.P[G1*3]-=(Math.random()-.5)*2*H;d.P[G1*3+2]-=(Math.random()-.5)*2*H;rig(m);d.mesh0=m;LIVE.push(d);q.doll=d;skin(m,d.X);return d};
const wake=d=>{d.sleep=false;d.still=0;d.t=Math.min(d.t,R.awake-3)};A.dollWake=wake;
// speed added, most near point p (0 anywhere far from it): a hit turns him, a blast throws all of him
A.dollKick=function(d,vx,vy,vz,p,r){if(!d||d.gone)return;wake(d);for(let i=0;i<N;i++){const o=i*3;let k=1;if(p){const l=Math.hypot(d.X[o]-p.x,d.X[o+1]-p.y,d.X[o+2]-p.z);k=Math.max(0,1-l/(r||.8))}const j=k*(p?1:.8+Math.random()*.4);d.P[o]-=vx*j*H;d.P[o+1]-=vy*j*H;d.P[o+2]-=vz*j*H}};
A.dollStop=d=>{const i=LIVE.indexOf(d);if(i>=0)LIVE.splice(i,1);d.gone=true;if(d.q.doll===d)d.q.doll=null};
let baked=0;
A.dollTick=function(d,dt){const q=d.q,m=d.m,L=q.lie;if(q.gone||q.mesh!==m||!m.parent){A.dollStop(d);return}
 if(L&&(L.vx||L.vz||L.vy>0)){const v=Math.hypot(L.vx,L.vz),k=v>7?7/v:1;A.dollKick(d,L.vx*k,Math.min(6.5,L.vy),L.vz*k);if(v>1){const o=(Math.random()<.5?SL:HD);A.dollKick(d,L.vx*k*.8,0,L.vz*k*.8,{x:d.X[o*3],y:d.X[o*3+1],z:d.X[o*3+2]},.7)}L.vx=L.vz=L.vy=0;L.y=0}
 if(!d.sleep){d.t+=dt;d.acc=Math.min(d.acc+dt,H*6);let n=0;if(--d.sT<=0)around(d);const w=W*3,nn=A.normalAt(d.X[w],d.X[w+2]);d.nx=nn.x;d.ny=nn.y;d.nz=nn.z;
  if(d.act){d.act(dt);d.acc=0}else while(d.acc>=H){d.acc-=H;step(d);n++} // act: headshot.js moves himif(n&&R.bodies)pile(d);
  if(!isFinite(d.X[0]+d.X[W*3+1])){A.dollStop(d);m.visible=false;return}
  if(!d.pin&&!d.keep&&(d.still>.35||d.t>R.awake&&d.v<1.2||d.t>R.awake*2)){d.sleep=true;d.on=held(d);d.chk=A.time+.4+Math.random()*.4}
  const sp=A.CLAY&&A.CLAY.step?A.CLAY.step():0,f=sp?Math.floor(A.time*sp+d.tx):0;if(!sp||d.sleep||d.pin||d.keep||f!==d.sf||m.tor.geometry===m.geo.hole){d.sf=f;skin(m,d.X)}} // stop motion: a falling man moves in the same steps
 else if(d.on&&A.time>d.chk&&(d.chk=A.time+.6,!held(d)))drop(d);
 else if(!m.rag||m.tor.geometry===m.geo.hole)skin(m,d.X);
 else if(!m.rag.bake&&baked!==A.time&&!d.keep){baked=A.time;bake(d)}
 q.x=d.X[W*3];q.z=d.X[W*3+2];q.y=A.floorAt?A.floorAt(q.x,q.z,d.X[W*3+1]):A.H(q.x,q.z);if(L){L.y=Math.max(0,d.X[W*3+1]-q.y-.3);L.dir=0}};
// ---------- hooks ----------
// the jointed body in the pose the walking man had, so that nothing jumps
const posed=(s)=>{const o=s.mesh,n=A.poseMesh(s.team,'body',s);if(!n)return null;const st=s.engT>0&&!s.cov?s.stance:0,a=s.lph!==undefined?Math.sin(s.lph)*.6:(Math.random()-.5);n.position.set(s.x,(o?o.position.y:s.y),s.z);n.rotation.set(st===2?1.5:0,s.yaw||0,0);
 if(st===1){n.position.y=s.y-.06;A.setPose(n,.5,.15,-1.2,-1.35,-1.3,.5)}else if(st===2)A.setPose(n,.82,0,-2.6,-2.4,0,.1);else A.setPose(n,.82,.1,-.9,-1.1,a,-a);if(o)A.scene.remove(o);A.scene.add(n);s.mesh=n;return n};
A.dollPose=posed;
const close=q=>A.camPos&&Math.hypot(q.x-A.camPos.x,q.z-A.camPos.z)<R.far;
A.dollFor=function(s,force){if(A.HEADLESS||!R.on||s.ride||s.car||!s.mesh||s.doll||!force&&(!close(s)||count()>=R.max()))return s.doll||null;const run=!(s.hold>0)&&!(s.engT>0&&!s.cov)&&!(s.stance>0)?3.2:0;if(!s.mesh.hips&&!posed(s))return null;
 s.lie=s.lie||{dir:1,p:[0,0,0,0,0],y:0,vy:0,vx:0,vz:0};return A.dollStart(s,Math.sin(s.yaw||0)*run,Math.cos(s.yaw||0)*run,force)};
{const k0=A.killInf;A.killInf=function(s,by,how){const was=s&&s.alive,r=k0.apply(this,arguments);if(was&&!s.alive&&!s.doll)A.dollFor(s);return r}}
// a hit turns the part it strikes
{const w0=A.wound;A.wound=function(q,kind,p,d){const D=q&&q.doll;if(D&&q.lie)q.lie.dir=1;if(q&&q.mesh&&q.mesh.rag)unbake(q.mesh);const v=q&&q.hurt,r=w0.apply(this,arguments);if(D&&!D.gone&&!q.gone&&q.mesh===D.m){if(q.lie&&v){q.lie.vx=q.lie.vz=q.lie.vy=0}
   if(p&&d&&(kind==='MG'||kind==='rifle')){const l=Math.hypot(d.x,d.y,d.z)||1,f=(kind==='MG'?3.4:2.6)/l;A.dollKick(D,d.x*f,d.y*f+.3,d.z*f,p,.75)}else if(kind==='HE'&&v&&p){const x=q.x-p.x,z=q.z-p.z,l=Math.hypot(x,z)||1;A.dollKick(D,x/l*3,3,z/l*3)}else wake(D)}return r}}
{const l0=A.lieDown;A.lieDown=function(s,dt){if(s.doll){const d=s.doll;A.dollTick(d,dt);if(!d.gone){bleed(s,dt);return}if(!s.gone&&s.mesh)s.mesh.visible=true;return}
  if(!s.dollNo&&s.mesh&&s.mesh.hips&&!s.gone&&close(s)&&s.deadT<.1){s.dollNo=1;const v=s.lie;if(A.dollStart(s,0,0)){A.lieDown(s,dt);return}}return l0.call(this,s,dt)}}
// blood from what is torn off, for the first seconds
function bleed(s,dt){const m=s.mesh,sel=A.sel;if(!(s.deadT<2.2)||sel&&sel.blood===false||m.head.visible&&m.arms[0].visible&&m.arms[1].visible&&m.legs[0].visible&&m.legs[1].visible||Math.random()>dt*22)return;const X=s.doll.X,i=!m.head.visible?HD:!m.arms[0].visible?SL:!m.arms[1].visible?SR:!m.legs[0].visible?PL:PR,r=A.rand,o=j=>i===HD?X[j]*.3+(X[SL*3+j]+X[SR*3+j])*.35:X[i*3+j];if(s.doll.act)return;A.fx('blood',o(0),o(1),o(2),r(-1,1),r(.8,2.4),r(-1,1),.6,.09,0,10)}
// men who tumbled off a tank and bailed-out crew: the ragdoll takes over where the old fall begins
{const u0=A.updateInf;A.updateInf=function(dt){u0.apply(this,arguments);if(A.HEADLESS||!R.on)return;for(const s of A.inf)if(!s.alive&&!s.ride&&!s.doll&&!s.dollNo&&!s.gone&&!s.pit&&s.mesh&&s.mesh.hips&&!s.lie){s.dollNo=1;if(close(s)){s.lie={dir:1,p:[0,0,0,0,0],y:0,vy:0,vx:0,vz:0};if(!A.dollStart(s,0,0))s.lie=null}}
  for(let i=LIVE.length-1;i>=0;i--){const d=LIVE[i];if(d.gone||!d.m.parent||d.q.mesh!==d.m)A.dollStop(d)}}}
{const u0=A.updateCrew;if(u0)A.updateCrew=function(dt){u0.apply(this,arguments);if(A.HEADLESS||!R.on)return;for(const c of A.crew){if(c.st!=='fall'&&c.st!=='down'||!c.mesh||c.gone)continue;
   if(!c.doll){if(c.dollNo)continue;c.dollNo=1;if(!close(c))continue;let vx=0,vz=0;if(c.drop){vx=(c.gx-c.drop[0])/.6;vz=(c.gz-c.drop[2])/.6}else if(c.k<.1){vx=Math.sin(c.yaw)*2;vz=Math.cos(c.yaw)*2}if(!A.dollStart(c,vx,vz))continue}
   const x=c.x,z=c.z;A.dollTick(c.doll,dt);if(c.doll&&c.st==='fall'){c.x=x;c.z=z}}}}
// a burst throws whoever lies about
{const b0=A.bodyBlast;A.bodyBlast=function(p,R1){const old=LIVE.slice();const r=b0&&b0.apply(this,arguments);const far=Math.min(9,R1*1.7);for(const d of old){if(d.gone||d.t<.05)continue;const x=d.X[W*3]-p.x,y=d.X[W*3+1]-p.y,z=d.X[W*3+2]-p.z,l=Math.hypot(x,y,z);if(l>far)continue;const k=(1-l/far),f=8*k/(Math.hypot(x,z)||1);A.dollKick(d,x*f,2+5*k,z*f)}return r}}
A.dollState=()=>({n:LIVE.length,awake:count(),baked:LIVE.filter(d=>d.m.rag&&d.m.rag.bake).length});
})(window.AH);
