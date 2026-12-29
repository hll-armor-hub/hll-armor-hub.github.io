// Low-poly tank models, built from simple parts and merged into a few vertex-coloured meshes per tank (fewer draw calls on phones).
// Shapes follow the real vehicles and the variants on the Armor Hub's 360 views; no game's models are copied.
(function(A){
const T=THREE,D=Math.PI/180;
// ---------- merge builder ----------
function GB(){this.parts=[]}
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3();
GB.prototype.add=function(geo,col,x,y,z,rx,ry,rz,sx,sy,sz){const g=geo.index?geo.toNonIndexed():geo.clone();
 _e.set(rx||0,ry||0,rz||0);_q.setFromEuler(_e);_v.set(x||0,y||0,z||0);_s.set(sx||1,sy||1,sz||1);_m.compose(_v,_q,_s);g.applyMatrix4(_m);
 const c=new T.Color(col),n=g.attributes.position.count,ca=new Float32Array(n*3);for(let i=0;i<n;i++){ca[i*3]=c.r;ca[i*3+1]=c.g;ca[i*3+2]=c.b}
 g.setAttribute('color',new T.BufferAttribute(ca,3));if(g.attributes.uv)g.deleteAttribute('uv');if(!g.attributes.normal)g.computeVertexNormals();this.parts.push(g);return this};
GB.prototype.box=function(w,h,d,col,x,y,z,rx,ry,rz){const s=[w,h,d].sort((a,b)=>a-b);if(s[0]>=0.1&&s[1]>=0.24)return this.add(softBox(w,h,d,Math.min(0.05,s[0]*0.28)),col,x,y,z,rx,ry,rz);return this.add(BOX,col,x,y,z,rx,ry,rz,w,h,d)};
GB.prototype.cyl=function(r,h,n,col,x,y,z,rx,ry,rz,r2){if(n>=6&&r>=0.1)n=Math.max(n,r>0.45?20:r>0.24?12:10);return this.add(cylG(n,r2!==undefined?r2/r:1),col,x,y,z,rx,ry,rz,r,h,r)};
GB.prototype.wedge=function(w,h,d,col,x,y,z,rx,ry,rz){return this.add(WEDGE,col,x,y,z,rx,ry,rz,w,h,d)};
GB.prototype.mesh=function(){let n=0;for(const g of this.parts)n+=g.attributes.position.count;const pos=new Float32Array(n*3),col=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
 for(const g of this.parts){pos.set(g.attributes.position.array,o*3);col.set(g.attributes.color.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(pos,3));r.setAttribute('color',new T.BufferAttribute(col,3));r.setAttribute('normal',new T.BufferAttribute(nor,3));
 return new T.Mesh(r,A.mat(0xffffff,{vc:1,tank:1}))};
A.GB=GB;
const BOX=new T.BoxGeometry(1,1,1);const cylCache={};function cylG(n,k){const key=n+'_'+k.toFixed(2);return cylCache[key]||(cylCache[key]=new T.CylinderGeometry(k,1,1,n))}
// wedge: full depth at bottom, top edge set back (a sloped plate); unit box -0.5..0.5, slope on +z face
const WEDGE=(function(){const v=[-.5,-.5,-.5,.5,-.5,-.5,.5,-.5,.5,-.5,-.5,.5,-.5,.5,-.5,.5,.5,-.5];
 const f=[[0,2,1],[0,3,2],[0,1,5],[0,5,4],[3,4,5],[3,5,2],[0,4,3],[1,2,5]];const p=[];for(const t of f){ // every face must wind outward, or it is culled and the plate goes missing
  const [a,b,c]=t.map(i=>[v[i*3],v[i*3+1]+0.17,v[i*3+2]+0.17]),n=[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];
  for(const i of n[0]*(a[0]+b[0]+c[0])+n[1]*(a[1]+b[1]+c[1])+n[2]*(a[2]+b[2]+c[2])<0?[t[0],t[2],t[1]]:t)p.push(v[i*3],v[i*3+1],v[i*3+2])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g})();
// a box with rolled edges: flat faces, narrow strips between them whose normals blend, so edges catch light (and wear, in the shader)
const SB={};function softBox(w,h,d,c){const key=[w,h,d,c].map(q=>q.toFixed(3)).join();if(SB[key])return SB[key];const P=[],N=[],D3=[w/2,h/2,d/2];
 const V=(s,a)=>({p:[0,1,2].map(i=>s[i]*(D3[i]-(i===a?0:c))),n:[0,1,2].map(i=>i===a?s[i]:0)});
 const tri=(a,b,e)=>{const u=[0,1,2].map(i=>b.p[i]-a.p[i]),v=[0,1,2].map(i=>e.p[i]-a.p[i]),m=[0,1,2].map(i=>a.p[i]+b.p[i]+e.p[i]);
  const k=(u[1]*v[2]-u[2]*v[1])*m[0]+(u[2]*v[0]-u[0]*v[2])*m[1]+(u[0]*v[1]-u[1]*v[0])*m[2];for(const q of k<0?[a,e,b]:[a,b,e]){P.push(...q.p);N.push(...q.n)}};
 const quad=(a,b,e,f)=>{tri(a,b,e);tri(a,e,f)},S=[-1,1];
 for(let a=0;a<3;a++){const b=(a+1)%3,e=(a+2)%3,mk=(x,y,z)=>{const s=[0,0,0];s[a]=x;s[b]=y;s[e]=z;return s};
  for(const x of S){quad(V(mk(x,-1,-1),a),V(mk(x,1,-1),a),V(mk(x,1,1),a),V(mk(x,-1,1),a));for(const y of S)quad(V(mk(-1,x,y),b),V(mk(1,x,y),b),V(mk(1,x,y),e),V(mk(-1,x,y),e))}}
 for(const x of S)for(const y of S)for(const z of S){const s=[x,y,z];tri(V(s,0),V(s,1),V(s,2))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));return SB[key]=g}
// skin over a stack of rings (each the same number of points); closed rings and end caps unless told otherwise; smooth unless flat
GB.prototype.loft=function(R,col,flat){const n=R[0].length,p=[],ix=[];for(const r of R)for(const q of r)p.push(...q);
 for(let k=0;k<R.length-1;k++)for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n;ix.push(a,b,b+n,a,b+n,a+n)}
 for(const e of[0,R.length-1]){const m=p.length/3,c=[0,0,0];for(const q of R[e])for(let j=0;j<3;j++)c[j]+=q[j]/n;p.push(...c);for(let i=0;i<n;i++)e?ix.push(m,e*n+i,e*n+(i+1)%n):ix.push(m,(i+1)%n,i)}
 let vol=0;for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;vol+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c])}
 if(vol<0)for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);if(flat)g=g.toNonIndexed();g.computeVertexNormals();return this.add(g,col)};
// superellipse ring: half sizes a,b (b differs front/back when b2 given), squareness e
function sring(n,a,b,e,f,b2){const r=[],pw=(v)=>Math.sign(v)*Math.pow(Math.abs(v),2/e);for(let i=0;i<n;i++){const t=i/n*Math.PI*2,u=pw(Math.cos(t)),w=pw(Math.sin(t));r.push(f(u*a,w*(w<0&&b2!==undefined?b2:b)))}return r}
// one track as a closed belt: flat on the ground, ramping up to a raised sprocket and idler, level return run
function belt(b,x,tw,L,y0,r){const top=y0+r*2+0.18,bot=y0-0.03,Rs=(top-bot)*0.4,yc=top-Rs,zc=L*0.485-Rs,O=[],I=[],k=0.09;
 const arc=(z,a0,a1)=>{for(let i=0;i<=6;i++){const a=a0+(a1-a0)*i/6;O.push([z+Math.cos(a)*Rs,yc+Math.sin(a)*Rs]);I.push([z+Math.cos(a)*(Rs-k),yc+Math.sin(a)*(Rs-k)])}};
 O.push([-L*0.36,bot]);I.push([-L*0.36,bot+k]);O.push([L*0.36,bot]);I.push([L*0.36,bot+k]);arc(zc,-1.15,H0);arc(-zc,H0,Math.PI+1.15);
 const P=[],n=O.length,h=tw/2,q=(a,c,d,e)=>P.push(...a,...c,...d,...a,...d,...e);
 for(let i=0;i<n;i++){const j=(i+1)%n,V=(p,s)=>[x+s*h,p[1],p[0]];q(V(O[i],-1),V(O[j],-1),V(O[j],1),V(O[i],1));q(V(I[i],1),V(I[j],1),V(I[j],-1),V(I[i],-1));q(V(O[i],1),V(O[j],1),V(I[j],1),V(I[i],1));q(V(I[i],-1),V(I[j],-1),V(O[j],-1),V(O[i],-1))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));b.add(g,TRK);return {R:Rs-k,yc,zc}}
const H0=Math.PI/2;let CUR=0x555555; // paint of the tank being built
function shade(c,k){const o=new T.Color(c);o.multiplyScalar(k);return o.getHex()}
const STEEL=0x2c2b27,RUB=0x1f1e1b,TRK=0x34322d,STAR=0xe8e4d4,CROSS=0x1a1a18,WHITE=0xe6e2d6;
// ---------- running gear ----------
function tracks(b,L,W,tw,y0,n,r,opt){opt=opt||{};const xs=[-(W/2-tw/2),(W/2-tw/2)];
 for(const x of xs){const E=belt(b,x,tw,L,y0,r),wc=shade(CUR,0.8);
  for(const s of[1,-1]){b.cyl(E.R-0.015,tw*0.7,10,STEEL,x,E.yc,s*E.zc,0,0,H0);b.cyl(E.R*0.62,tw+0.03,8,wc,x,E.yc,s*E.zc,0,0,H0)} // sprocket, idler
  for(let i=0;i<n;i++){const z=-L*0.36+i*(L*0.72/(n-1));const off=opt.interleave?(i%2?0.06:-0.06):0;b.cyl(r,tw*0.82,8,opt.wheelCol||RUB,x+(x>0?off:-off),y0+r,z,0,0,Math.PI/2);b.cyl(r*0.72,tw*0.82+0.04,8,wc,x+(x>0?off:-off),y0+r,z,0,0,H0)} // rubber tyre, painted disc
  if(opt.vvss){for(let k=0;k<3;k++){const z=-L*0.3+k*L*0.3;b.box(tw*0.5,0.5,0.9,STEEL,x,y0+r+0.15,z);b.cyl(0.13,tw*0.6,6,STEEL,x,y0+r*2+0.3,z,0,0,Math.PI/2)}}
  if(opt.returns){for(let k=0;k<opt.returns;k++)b.cyl(0.11,tw*0.6,6,STEEL,x,y0+r*2+0.02,-L*0.3+k*(L*0.6/(opt.returns-1)),0,0,Math.PI/2)}}teeth(b,L,W,tw,y0,r)}
function wheels(b,L,W,n,r,y0){for(const x of[-(W/2-0.2),(W/2-0.2)])for(let i=0;i<n;i++){const z=-L*0.35+i*(L*0.7/(n-1));b.cyl(r,0.34,10,RUB,x,y0+r,z,0,0,Math.PI/2);b.cyl(r*0.45,0.36,6,STEEL,x,y0+r,z,0,0,Math.PI/2)}}
// a real five-pointed star on a thin plate. It used to be a plain square that only custom.js turned into a star, so every tank custom.js did not touch showed white squares
const STARG=(function(){const p=[],P=[];for(let i=0;i<10;i++){const a=H0+i*Math.PI/5,r=i%2?0.2:0.52;P.push([Math.sin(a)*r,Math.cos(a)*r])}
 const t=(a,b,c)=>p.push(...a,...b,...c);for(let i=0;i<10;i++){const[y0,z0]=P[i],[y1,z1]=P[(i+1)%10],f=(x,y,z)=>[x,y,z];t(f(.5,0,0),f(.5,y1,z1),f(.5,y0,z0));t(f(-.5,0,0),f(-.5,y0,z0),f(-.5,y1,z1));t(f(.5,y0,z0),f(.5,y1,z1),f(-.5,y1,z1));t(f(.5,y0,z0),f(-.5,y1,z1),f(-.5,y0,z0))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g})();
function star(b,x,y,z,ry,size,flat){const s=size||0.5;b.add(STARG,STAR,x,y,z,0,ry||0,flat?H0:0,flat?0.02:0.03,s,s)}
function cross(b,x,y,z,ry){b.box(0.03,0.46,0.14,CROSS,x,y,z,0,ry||0,0);b.box(0.03,0.14,0.46,CROSS,x,y,z,0,ry||0,0);b.box(0.025,0.5,0.06,WHITE,x,y,z,0,ry||0,0)}
function camo(b,col,w,l,y,n){return; // the paint schemes do this now
 for(let i=0;i<n;i++){b.box(A.rand(0.4,1.1),0.03,A.rand(0.6,1.5),i%2?0x56603a:0x6e4d33,A.rand(-w/2.4,w/2.4),y,A.rand(-l/2.4,l/2.4),0,A.rand(0,3),0)}}
// ---------- detail helpers (cheap: quads are 2 triangles) ----------
const QUAD=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
GB.prototype.quad=function(w,d,col,x,y,z,rx,ry,rz){return this.add(QUAD,col,x,y,z,rx,ry,rz,w,1,d)};
const DK2=0x23211d,WOOD=0x4e4434,GLASS=0x17181a,LENS=0x8c8a7e,MUD=0x3b3226,H=Math.PI/2;
// track links / rubber blocks: dark bars on top of the upper run and on the outer face of the lower run
function teeth(b,L,W,tw,y0,r){const sp=0.34;for(const x of[-(W/2-tw/2),(W/2-tw/2)]){const s=x>0?1:-1;
 const nu=Math.floor(L*0.76/sp);for(let i=0;i<nu;i++)b.quad(tw*0.96,0.13,DK2,x,y0+r*2+0.187,-L*0.38+sp/2+i*sp);
 const nl=Math.floor(L*0.7/sp);for(let i=0;i<nl;i++)b.quad(0.085,0.12,DK2,s*(W/2+0.006),y0+0.015,-L*0.35+sp/2+i*sp,0,0,-s*H)}}
function fq(b,w,h,col,x,y,z){b.quad(w,h,col,x,y,z,H,0,0)}                 // flat panel facing forward (+z)
function sq(b,s,h,d,col,x,y,z){b.quad(h,d,col,x,y,z,0,0,-s*H)}            // flat panel facing sideways (s=+1 → +x)
function vports(b,n,r,x,y,z){const ap=r+0.006;for(let k=0;k<n;k++){const t=Math.PI/n*(2*k+1);b.quad(0.07,0.12,GLASS,x+Math.sin(t)*ap,y,z+Math.cos(t)*ap,0,t-H,-H)}}
function scope(b,col,x,y,z){b.box(0.14,0.1,0.18,col,x,y,z);fq(b,0.1,0.045,GLASS,x,y+0.01,z+0.091)}
function lamp(b,x,y,z,guard){b.cyl(0.085,0.14,6,STEEL,x,y,z,H,0,0);fq(b,0.11,0.11,LENS,x,y,z+0.071);if(guard)b.box(0.26,0.03,0.22,STEEL,x,y+0.13,z+0.02)}
function shovel(b,x,y,z,len,ry){const c=Math.cos(ry||0),sn=Math.sin(ry||0);b.box(0.05,0.04,len,WOOD,x,y,z,0,ry||0,0);b.box(0.2,0.03,0.26,STEEL,x+sn*(len/2+0.12),y,z+c*(len/2+0.12),0,ry||0,0)}
function sideShovel(b,s,x,y,z,len){b.box(0.04,0.05,len,WOOD,x,y,z);b.box(0.03,0.2,0.26,STEEL,x,y,z+len/2+0.12)}
function cable(b,s,x,y,z,len){b.box(0.05,0.05,len,STEEL,x,y,z);b.box(0.05,0.05,len*0.9,STEEL,x,y-0.09,z)}
function links(b,n,s,x,y,z,sp){for(let i=0;i<n;i++)b.box(0.05,0.3,0.13,TRK,x,y,z+i*sp)}
// dirt: darken toward a muddy brown low on the hull and running gear, with a little per-vertex variation
function dirt(b,top){const m=new T.Color(MUD),c=new T.Color();for(const g of b.parts){const p=g.attributes.position.array,ca=g.attributes.color.array;
 for(let i=0;i<p.length;i+=3){const y=p[i+1];if(y>=top)continue;const n=Math.sin(p[i]*12.9898+p[i+2]*78.233)*43758.5453,h=n-Math.floor(n);
  const f=Math.pow(1-Math.max(y,0)/top,0.85)*(0.28+0.22*h);c.setRGB(ca[i],ca[i+1],ca[i+2]).lerp(m,f);ca[i]=c.r;ca[i+1]=c.g;ca[i+2]=c.b}}}
// ---------- per-vehicle builders: return {hull:GB,tur:GB,gun:GB,turY,turZ,gunY,gunZ,gunL} ----------
const MK={};
function shermanHull(b,v,c,jumbo,cast,uk){ // uk: British Firefly (no co-driver's MG, no stars)
const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.55;
 tracks(b,L,W,v.dim.tw,0,6,0.3,{vvss:1});
 b.box(W-2*v.dim.tw+0.2,hh*0.8,L*0.6,c,0,y+hh*0.4,-L*0.14); // hull box
 if(cast){ // M4A1: one casting, rolled shoulders, glacis flowing into the nose
  const hw=W/2,tp=y+hh,sec=(z,w,yt,yb,rc)=>{const r=[[-w,yb,z]];for(let i=0;i<=4;i++){const a=Math.PI-i*H0/4;r.push([-w+rc+Math.cos(a)*rc,yt-rc+Math.sin(a)*rc,z])}r.push([0,yt+0.025,z]);for(let i=0;i<=4;i++){const a=H0-i*H0/4;r.push([w-rc+Math.cos(a)*rc,yt-rc+Math.sin(a)*rc,z])}r.push([w,yb,z],[w*0.5,yb,z],[-w*0.5,yb,z]);return r};
  const yb=y+hh*0.38;b.loft([sec(-L*0.475,hw-0.16,tp-0.3,yb+0.12,0.1),sec(-L*0.455,hw-0.06,tp-0.1,yb+0.02,0.16),sec(-L*0.41,hw,tp-0.02,yb,0.17),sec(-L*0.12,hw,tp,yb,0.17),sec(L*0.12,hw,tp,yb,0.19),sec(L*0.17,hw-0.01,tp-0.05,yb,0.22),sec(L*0.25,hw-0.05,tp-0.27,yb-0.04,0.24),sec(L*0.34,hw-0.12,tp-0.56,yb-0.12,0.22),sec(L*0.4,hw-0.24,tp-0.78,yb-0.2,0.1)],c)}
 else{b.box(W-0.05,hh*0.55,L*0.66,c,0,y+hh*0.72,-L*0.1);b.wedge(W-0.1,hh*0.85,L*0.3,c,0,y+hh*0.55,L*0.31,0,0,0)} // welded: sponsons, glacis plate
 b.cyl(0.46,W-2*v.dim.tw+0.1,20,c,0,y+0.18,L*0.42,0,0,Math.PI/2); // rounded 3-piece nose
 b.box(W-0.5,0.12,L*0.25,dk,0,y+hh+0.02,-L*0.31);for(let i=0;i<4;i++)b.box(1.2,0.04,0.1,STEEL,0,y+hh+0.13,-L*0.22-i*0.22); // engine deck, grilles
 b.box(0.6,0.25,0.15,dk,0,y+hh*0.5,-L*0.47); // exhaust deflector
 for(const s of[-1,1]){b.box(0.56,0.5,0.62,c,s*0.52,y+hh-0.13,L*0.2);b.box(0.42,0.1,0.4,dk,s*0.52,y+hh+0.14,L*0.185)} // driver hoods and hatches
 if(uk)b.box(0.36,0.3,0.08,c,0.55,y+hh*0.6,L*0.32,0.75,0,0);else{b.cyl(0.14,0.2,10,dk,0.55,y+hh*0.58,L*0.33,H0*0.8,0,0);b.cyl(0.035,0.45,5,STEEL,0.55,y+hh*0.6,L*0.37,H0,0,0)} // bow MG in its ball
 for(let i=0;i<5;i++)b.box(0.05,0.1,0.28,TRK,W/2-0.02,y+hh*0.75,-L*0.05+i*0.3); // spare track links
 if(!uk){star(b,-(W/2+0.01),y+hh*0.72,0,0);star(b,(W/2+0.01),y+hh*0.72,0,0);star(b,0,y+hh+0.11,-L*0.05,0,0.5,1)}
 if(jumbo){const a=Math.atan2(hh*0.85,L*0.3),n=0.03;b.box(W-0.34,0.1,Math.hypot(hh*0.85,L*0.3)*0.86,c,0,y+hh*0.55+Math.cos(a)*n,L*0.31+Math.sin(a)*n,a,0,0)}}
function shermanTur(t,v,c,jumbo,uk){const w=v.tur.w,h=v.tur.h,l=v.tur.l,dk=shade(c,0.75);
 // cast turret: tucked in at the ring, fullest at mid height, domed roof, bustle at the back
 t.loft([[0,0.84,0.86],[0.1,0.93,0.94],[0.28,0.99,1],[0.5,1,1],[0.68,0.95,0.96],[0.82,0.85,0.88],[0.92,0.69,0.74],[0.98,0.46,0.52]].map(([f,a,b])=>sring(24,w/2*a,(l/2-0.06)*b,jumbo?2.9:2.45,(x,z)=>[x,h*f,z],(l/2+0.16)*(f<0.2?b*0.9:b))),c)
 t.cyl(0.36,0.4,8,dk,-0.35,h+0.045,-0.2);t.cyl(0.3,0.2,12,dk,0.36,h-0.02,-0.1); // cupola, loader hatch
 if(!uk){t.cyl(0.03,0.3,5,STEEL,-0.35,h+0.36,0.02);t.box(0.1,0.15,0.5,STEEL,-0.35,h+0.55,0.0);t.cyl(0.026,0.85,6,STEEL,-0.35,h+0.57,0.65,H0,0,0);t.box(0.12,0.17,0.26,dk,-0.2,h+0.53,0.05)} // .50 cal, ammo box (US only)
 t.cyl(0.05,0.12,6,STEEL,0.42,h-0.02,-0.7);t.cyl(0.012,1.5,4,STEEL,0.42,h+0.75,-0.7); // antenna base
 if(!uk)for(const s of[-1,1])star(t,s*(w/2+0.002),h*0.5,0,0,0.4)}
function gunParts(g,v,c,len,cal,brake,mant){const r=Math.max(0.045,cal/1000*0.98),dk=shade(c,0.7);
 if(mant[3]){const mw=mant[0]/2,mh=mant[1]/2,md=mant[2];g.loft([[-0.12,1,1],[0.02,1,1],[md*0.4,0.93,0.94],[md*0.68,0.72,0.8],[md*0.86,0.42,0.6],[md,0.24,0.4]].map(([z,a,e])=>sring(20,mw*a,mh*e,a>0.6?3.4:2.4,(x,yy)=>[x,yy,z])),c)} // curved cast shield
 else g.box(mant[0],mant[1],mant[2],c,0,0,mant[2]/2-0.05);
 g.cyl(r*1.5,0.42,12,c,0,0,mant[2]+0.1,H0,0,0,r*1.25);g.cyl(r,len,7,dk,0,0,len/2+mant[2]*0.6,Math.PI/2,0,0,r*1.15);
 if(!mant[3]){const fz=mant[2]-0.045;for(const bx of[-1,1])for(const by of[-1,1])fq(g,0.06,0.06,STEEL,bx*mant[0]*0.36,by*mant[1]*0.33,fz)} // mantlet bolts
 if(brake===1)g.cyl(r*1.9,0.32,6,STEEL,0,0,len+mant[2]*0.6-0.1,Math.PI/2,0,0);
 if(brake===2){const e=len+mant[2]*0.6;g.cyl(r*1.9,0.12,12,STEEL,0,0,e-0.04,H0,0,0);g.cyl(r*1.9,0.14,12,STEEL,0,0,e-0.3,H0,0,0,r*1.6)}
 g.cyl(r*0.62,0.02,8,GLASS,0,0,len+mant[2]*0.6+(brake===1?0.065:brake===2?0.025:0.005),H0,0,0);}
MK.m4=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();shermanHull(h,v,c,0,1);shermanTur(t,v,c,0);gunParts(g,v,c,v.gunL,75,0,[1.16,0.62,0.42,1]);return {h,t,g}};
MK.j75=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();shermanHull(h,v,c,1);shermanTur(t,v,c,1);gunParts(g,v,c,v.gunL,75,0,[0.9,0.6,0.45]);return {h,t,g}};
MK.j76=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();shermanHull(h,v,c,1);shermanTur(t,v,c,1);gunParts(g,v,c,v.gunL,76,1,[0.9,0.6,0.45]);return {h,t,g}};
MK.m105=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();shermanHull(h,v,c,0);shermanTur(t,v,c,0);gunParts(g,v,c,v.gunL,105,0,[1.16,0.66,0.45,1]);return {h,t,g}};
MK.m5=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,dk=shade(c,0.75),y=0.5;
 tracks(h,L,W,v.dim.tw,0,4,0.28,{returns:3});
 h.box(W-2*v.dim.tw+0.15,hh,L*0.55,c,0,y+hh/2,-L*0.18);h.wedge(W-2*v.dim.tw+0.15,hh,L*0.38,c,0,y+hh/2,L*0.28);
 h.box(W-0.05,hh*0.5,L*0.7,c,0,y+hh*0.72,-L*0.06,0,0,0);h.box(W-0.4,0.1,L*0.25,dk,0,y+hh+0.05,-L*0.35);
 h.box(0.3,0.2,0.3,dk,-0.4,y+hh+0.1,L*0.12);h.box(0.3,0.2,0.3,dk,0.4,y+hh+0.1,L*0.12);star(h,-(W/2+0.01),y+hh*0.7,0);star(h,(W/2+0.01),y+hh*0.7,0);
 const tw=v.tur.w,th=v.tur.h,tl=v.tur.l;t.box(tw,th,tl,c,0,th/2,0);t.box(tw*0.8,th*0.85,0.5,c,0,th*0.45,-tl/2-0.2);t.box(0.45,0.08,0.45,dk,0.25,th+0.04,-0.1);
 t.cyl(0.04,0.8,5,STEEL,-0.3,th+0.4,-0.3,Math.PI/2,0,0);t.cyl(0.03,0.42,5,STEEL,-0.3,th+0.2,-0.4);star(t,tw/2+0.01,th*0.5,0);star(t,-tw/2-0.01,th*0.5,0);
 gunParts(g,v,c,v.gunL,37,0,[0.6,0.4,0.3]);return {h,t,g}};
MK.grey=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,dk=shade(c,0.75),y=0.7;
 wheels(h,L,W,3,0.48,0);h.box(W-0.5,hh,L*0.6,c,0,y+hh/2,-L*0.12);h.wedge(W-0.5,hh,L*0.3,c,0,y+hh/2,L*0.33);
 h.box(W,0.08,L*0.95,dk,0,y+0.05,0);for(const x of[-1,1])h.box(0.12,0.5,L*0.75,dk,x*(W/2-0.06),y+0.35,-0.05); // fenders, side bins
 h.box(0.7,0.12,0.3,dk,0,y+hh,L*0.28);star(h,-(W/2-0.2),y+hh*0.55,0);star(h,(W/2-0.2),y+hh*0.55,0);
 const tw=v.tur.w,th=v.tur.h;t.cyl(tw/2,th,8,c,0,th/2,0);t.cyl(tw/2-0.08,0.05,8,0x1e1d1a,0,th+0.01,0); // open top
 t.cyl(0.04,0.9,5,STEEL,0.35,th+0.3,-0.2,Math.PI/2,0,0);t.cyl(0.03,0.32,5,STEEL,0.35,th+0.15,-0.3);star(t,tw/2+0.01,th*0.5,0);
 gunParts(g,v,c,v.gunL,37,0,[0.55,0.35,0.3]);return {h,t,g}};
function pz4Hull(h,v,c,skirts){const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.72,dk=shade(c,0.75),y=0.55;
 tracks(h,L,W,v.dim.tw,0,8,0.24,{returns:4});
 h.box(W-2*v.dim.tw+0.12,hh*0.66,L*0.9,c,0,y+hh*0.31,-L*0.02);h.box(W-0.02,0.05,L*0.97,dk,0,y+hh*0.6,0); // lower hull, fenders
 h.box(W-0.3,hh*0.42,L*0.66,c,0,y+hh*0.79,L*0.05);h.box(W-0.56,hh*0.38,L*0.2,c,0,y+hh*0.76,-L*0.37); // superstructure over the tracks, engine bay
 h.wedge(W-2*v.dim.tw+0.12,hh*0.2,L*0.09,c,0,y+hh*0.7,L*0.42);for(const x of[-1,1])for(let i=0;i<3;i++)h.box(0.03,0.16,0.34,dk,x*(W/2-0.27),y+hh*0.78,-L*0.31-i*0.3); // step in front of the driver plate, side louvres
 h.box(W-2*v.dim.tw+0.2,hh*0.35,0.4,c,0,y+hh*0.35,L*0.46,-0.9,0,0); // lower nose plate
 h.box(W-0.4,0.1,L*0.3,dk,0,y+hh+0.05,-L*0.3);h.cyl(0.17,1.3,12,dk,0,y+hh*0.45,-L*0.485,0,0,H0); // engine deck, muffler
 h.box(0.4,0.2,0.12,dk,-0.6,y+hh*0.84,L*0.385);fq(h,0.26,0.035,GLASS,-0.6,y+hh*0.84,L*0.385+0.062);h.cyl(0.15,0.16,10,dk,0.6,y+hh*0.8,L*0.385,H0,0,0);h.cyl(0.03,0.35,5,STEEL,0.6,y+hh*0.8,L*0.42,H0,0,0); // visor, ball MG
 for(let i=0;i<6;i++)h.box(0.21,0.3,0.06,TRK,-0.6+i*0.24,y+hh*0.3,L*0.435); // spare track on the nose
 cross(h,-(W/2-0.14),y+hh*0.79,-0.3);cross(h,(W/2-0.14),y+hh*0.79,-0.3);
 if(skirts)for(const x of[-1,1])h.box(0.05,0.85,L*0.8,dk,x*(W/2+0.15),y+0.25,-0.1);
 if(v.camo)camo(h,c,W,L,y+hh+0.11,5)}
MK.pz4=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();pz4Hull(h,v,c,0);const tw=v.tur.w,th=v.tur.h,tl=v.tur.l,dk=shade(c,0.75);
 {const pl=(f,y)=>[[0.33,tl/2+0.38],[0.46,0.12*tl],[0.46,-0.2*tl],[0.36,-tl/2]].flatMap(([x,z])=>[[x*tw*f,z]]).concat([[0.36,-tl/2],[0.46,-0.2*tl],[0.46,0.12*tl],[0.33,tl/2+0.38]].map(([x,z])=>[-x*tw*f,z])).map(([x,z])=>[x,y,z*(z>0?1-(1-f)*0.9:f)]);
  t.loft([pl(1,0),pl(0.86,th*0.94),pl(0.82,th)],c,1)} // six-sided turret, plates leaning in
 t.cyl(0.33,0.3,8,dk,0,th+0.15,-tl/2+0.35);
 t.box(tw*0.7,th*0.7,0.5,dk,0,th*0.4,-tl/2-0.25); // stowage bin
 for(const x of[-1,1]){t.box(0.04,th*0.95,tl*0.85,dk,x*(tw/2+0.22),th*0.45,0.05);const x0=tw/2+0.22,z0=0.05-tl*0.425,x1=tw*0.3,z1=-tl/2-0.62;
  t.box(0.04,th*0.95,Math.hypot(x0-x1,z0-z1),dk,x*(x0+x1)/2,th*0.45,(z0+z1)/2,0,x*Math.atan2(x0-x1,z0-z1),0)}t.box(tw*0.6,th*0.95,0.04,dk,0,th*0.45,-tl/2-0.62); // skirts wrap round the back
 cross(t,tw/2+0.25,th*0.5,0);cross(t,-tw/2-0.25,th*0.5,0);if(v.camo)camo(t,c,tw,tl,th+0.02,3);
 gunParts(g,v,c,v.gunL,75,2,[0.7,0.45,0.35]);return {h,t,g}};
MK.brumm=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();pz4Hull(h,v,c,1);const tw=v.tur.w,th=v.tur.h,tl=v.tur.l,dk=shade(c,0.75);
 t.box(tw,th,tl,c,0,th/2,0);t.wedge(tw,th,0.9,c,0,th/2,tl/2+0.4);t.wedge(tw*0.9,0.4,0.6,c,0,th+0.2,-0.2,0,Math.PI,0); // sloped casemate
 t.box(0.4,0.15,0.4,dk,0.5,th+0.07,-0.6);t.box(0.4,0.15,0.4,dk,-0.5,th+0.07,-0.6);cross(t,tw/2+0.01,th*0.5,0);cross(t,-tw/2-0.01,th*0.5,0);
 gunParts(g,v,c,v.gunL,150,0,[0.8,0.7,0.5]);return {h,t,g}};
// a slab cut from a side profile of [z,y] points, x from -w to +w
function prism(b,prof,w,col){b.loft([-w,w].map(x=>prof.map(q=>[x,q[1],q[0]])),col,true)}
// a plate box between two outlines of [x,z] points at heights y0 and y1
function frustum(b,o0,y0,o1,y1,col){b.loft([o0.map(q=>[q[0],y0,q[1]]),o1.map(q=>[q[0],y1,q[1]])],col,true)}
const both=o=>o.concat(o.slice().reverse().map(q=>[-q[0],q[1]])); // mirror a half outline
MK.panther=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,dk=shade(c,0.75),tp=1.79;
 tracks(h,L,W,v.dim.tw,0,8,0.4,{interleave:1});
 prism(h,[[3.06,1.06],[3.2,0.95],[2.56,0.5],[-2.75,0.5],[-3.1,1.06]],W/2-v.dim.tw,c);            // tub and undercut nose
 frustum(h,both([[1.62,3.06],[1.62,-3.1]]),1.05,both([[1.18,2.0],[1.18,-3.3]]),tp,c);              // 55 degree glacis, sloped sides
 for(const x of[-1,1]){h.box(0.03,0.3,5.3,shade(c,0.9),x*1.61,0.92,-0.1);                       // side skirts
  h.cyl(0.09,0.75,8,STEEL,x*0.3,1.5,-3.36);h.cyl(0.14,0.3,8,dk,x*0.3,1.2,-3.32);                 // exhausts
  h.box(0.55,0.5,0.32,dk,x*0.95,1.42,-3.38);cross(h,x*1.42,1.43,-0.7)}                           // rear bins
 const tw=v.tur.w,th=v.tur.h;
 frustum(t,both([[0.95,1.2],[1.08,-0.2],[0.8,-1.35]]),0,both([[0.74,1.0],[0.7,-0.2],[0.58,-1.08]]),th,c);
 t.cyl(0.29,0.26,12,dk,0.32,th+0.12,-0.6);
 cross(t,0.9,th*0.47,-0.3);cross(t,-0.9,th*0.47,-0.3);
 gunParts(g,v,c,v.gunL,75,2,[0.52,0.5,0.5,1]);g.cyl(0.4,1.22,16,c,0,-0.03,-0.03,0,0,H);
 for(const s of[-1,1])t.loft([1.2,1.245].map((z,k)=>[[0.64,0.05],[0.945,0.05],[0.68,0.8]].map(([x,y])=>[s*(x+(k?0.01:0)),y,z-0.2*y/th])),shade(c,1.12),1); // the cheeks: bare plate either side of the mantlet, its weak spot
 return {h,t,g}}; // wide rounded mantlet
MK.tiger=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,dk=shade(c,0.75),tp=1.78;
 tracks(h,L,W,v.dim.tw,0,8,0.42,{interleave:1});
 prism(h,[[-2.98,1.45],[-2.88,0.46],[2.5,0.46],[3.04,0.82],[2.88,1.2],[2.0,1.32],[2.0,1.45]],W/2-v.dim.tw,c); // tub, steep nose, near-flat glacis
 h.box(3.2,tp-1.08,5.0,c,0,(tp+1.08)/2,-0.49);                                                  // slab-sided superstructure, upright front plate
 for(const x of[-1,1]){h.box(0.2,0.04,5.0,dk,x*1.68,1.1,-0.49);h.box(v.dim.tw,0.04,0.95,dk,x*(W/2-v.dim.tw/2),1.1,2.46,0.08,0,0); // mudguards
  h.cyl(0.1,0.95,8,STEEL,x*0.55,1.5,-3.12);h.cyl(0.19,0.6,10,dk,x*0.55,1.38,-3.12);              // shrouded exhausts
  h.cyl(0.27,0.05,12,dk,x*0.8,tp+0.02,1.68);                                                     // front crew hatches
  h.quad(0.75,1.0,STEEL,x*1.05,tp+0.012,-2.2);cross(h,x*1.61,1.45,-0.5)}                         // engine grilles
 h.box(1.1,0.06,1.1,dk,0,tp+0.03,-2.2);
 h.box(0.52,0.2,0.12,dk,0.62,1.56,2.05);fq(h,0.36,0.04,GLASS,0.62,1.56,2.115);                   // driver's visor
 h.cyl(0.2,0.14,12,dk,-0.62,1.55,2.05,H,0,0);h.cyl(0.035,0.4,6,STEEL,-0.62,1.55,2.3,H,0,0);        // hull machine gun
 const th=0.92,o=[],R=1.1;for(let i=0;i<=20;i++){const a=i/20*Math.PI;o.push([Math.cos(a)*R,-0.15-Math.sin(a)*R])}o.push([-0.95,1.15],[0.95,1.15]);
 const ins=k=>o.map(q=>[q[0]*k,-0.05+(q[1]+0.05)*k]);frustum(t,o,0,o,th-0.05,c);frustum(t,o,th-0.05,ins(0.95),th,c); // horseshoe turret
 t.box(1.35,0.5,0.42,dk,0,0.45,-1.38);                                                           // rear stowage bin
 t.cyl(0.36,0.3,12,dk,0.45,th+0.14,-0.55);t.box(0.5,0.06,0.5,dk,-0.45,th+0.03,0.1);
 for(const x of[-1,1])for(let i=0;i<3;i++)t.cyl(0.05,0.24,6,STEEL,x*1.13,0.72,0.55+i*0.13,0.5,0,-x*0.5); // smoke launchers
 cross(t,1.11,0.47,-0.25);cross(t,-1.11,0.47,-0.25);
 gunParts(g,v,c,v.gunL,88,2,[0.62,0.56,0.55,1]);g.box(1.75,0.74,0.24,c,0,0,-0.02);return {h,t,g}}; // slab mantlet with a cast boss
MK.luchs=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,dk=shade(c,0.75),y=0.55;
 tracks(h,L,W,v.dim.tw,0,5,0.36,{interleave:1});h.box(W-0.1,hh,L*0.9,c,0,y+hh/2,-0.05);h.box(W-0.6,hh*0.6,0.4,c,0,y+hh*0.45,L*0.45,-0.7,0,0);
 h.box(W-0.5,0.08,L*0.3,dk,0,y+hh+0.04,-L*0.3);cross(h,-(W/2+0.01),y+hh*0.55,-0.4);cross(h,(W/2+0.01),y+hh*0.55,-0.4);
 const tw=v.tur.w,th=v.tur.h,tl=v.tur.l;t.box(tw,th,tl,c,0,th/2,0);t.box(0.5,0.1,0.5,dk,0,th+0.05,-0.3);cross(t,tw/2+0.01,th*0.5,0);
 gunParts(g,v,c,v.gunL,20,0,[0.45,0.35,0.3]);g.cyl(0.03,0.6,5,STEEL,0.18,0,0.5,Math.PI/2,0,0);return {h,t,g}};
MK.puma=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,dk=shade(c,0.75),y=0.75;
 wheels(h,L,W,4,0.46,0);h.box(W-0.4,hh,L*0.56,c,0,y+hh/2,0);h.wedge(W-0.4,hh,L*0.24,c,0,y+hh/2,L*0.4);h.wedge(W-0.4,hh,L*0.22,c,0,y+hh/2,-L*0.39,0,Math.PI,0);
 for(const x of[-1,1])h.box(0.1,0.4,L*0.8,dk,x*(W/2-0.05),y+0.3,0);h.box(0.5,0.25,0.25,dk,0,y+hh*0.8,-L*0.48);
 cross(h,-(W/2-0.18),y+hh*0.5,0.8);cross(h,(W/2-0.18),y+hh*0.5,0.8);if(v.camo)camo(h,c,W,L,y+hh+0.02,4);
 const tw=v.tur.w,th=v.tur.h;t.loft([1,0.8].map((f,k)=>[0,1,2,3,4,5].map(i=>{const a=Math.PI/6+i*Math.PI/3;return[Math.sin(a)*tw/2*f,k*th,Math.cos(a)*tw/2*f]})),c,1);gunParts(g,v,c,v.gunL,50,1,[0.45,0.4,0.35]);return {h,t,g}};
MK.pz3n=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.72,dk=shade(c,0.75),y=0.55;
 tracks(h,L,W,v.dim.tw,0,6,0.3,{returns:3});h.box(W-2*v.dim.tw+0.2,hh,L*0.9,c,0,y+hh/2,-0.05);h.box(W-0.05,0.1,L*0.92,dk,0,y+hh*0.6,0);
 h.box(W-2*v.dim.tw+0.2,hh*0.4,0.4,c,0,y+hh*0.3,L*0.45,-0.8,0,0);h.box(W-0.4,0.1,L*0.3,dk,0,y+hh+0.05,-L*0.3);h.box(0.35,0.28,0.2,dk,-0.5,y+hh*0.75,L*0.44);
 cross(h,-(W/2+0.01),y+hh*0.7,-0.3);cross(h,(W/2+0.01),y+hh*0.7,-0.3);
 const tw=v.tur.w,th=v.tur.h,tl=v.tur.l;t.box(tw*0.9,th,tl,c,0,th/2,0);t.wedge(tw*0.9,th,0.4,c,0,th/2,tl/2+0.15);t.cyl(0.32,0.3,8,dk,0,th+0.15,-tl/2+0.35);
 cross(t,tw/2-0.05,th*0.5,0);cross(t,-tw/2+0.05,th*0.5,0);gunParts(g,v,c,v.gunL,75,0,[0.65,0.5,0.35]);return {h,t,g}};
// ---------- added detail per vehicle (hull/turret/gun positions untouched; hit zones come from data.js) ----------
const DT={};
function shermanDet(p,v,jumbo){const h=p.h,t=p.t,g=p.g,c=v.col,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.75,y=0.55,tp=y+hh;
 for(const s of[-1,1])scope(h,dk,s*0.52,tp+0.2,L*0.22+0.02);                 // driver/co-driver periscopes
 for(const s of[-1,1])lamp(h,s*(W/2-0.32),tp-0.36,L*0.3,1);                 // headlights with brush guards
 for(const s of[-1,1])h.box(0.1,0.16,0.16,STEEL,s*0.6,y+0.02,L*0.43+0.5);   // tow shackles
 for(const s of[-1,1])h.box(0.18,0.34,0.3,dk,s*0.72,y+hh*0.55,-L*0.47-0.05); // rear stowage / cans
 shovel(h,-(W/2-0.3),tp+0.14,-L*0.33,0.9);shovel(h,(W/2-0.3),tp+0.14,-L*0.36,0.8,Math.PI); // pioneer tools on the engine deck
 if(!jumbo)h.box(0.04,0.42,0.62,c,-(W/2+0.02),y+hh*0.75,0.72);             // welded applique plate
 const th=v.tur.h,w=v.tur.w;vports(t,8,0.36,-0.35,th+0.15,-0.2);scope(t,dk,0.4,th+0.12,0.22);
 t.cyl(0.13,0.1,6,dk,0.15,th+0.05,-0.6);t.box(0.04,0.16,0.18,dk,-(w/2-0.02),th*0.55,-0.35); // vent dome, pistol port
 if(jumbo)g.box(1.0,0.66,0.1,c,0,0,-0.02);else for(const s of[-1,1])g.cyl(0.035,0.12,6,GLASS,s*0.36,0.03,0.33,H0,0,0)} // rotor shield behind the gun shield
DT.m4=p=>shermanDet(p,VEH.m4,0);DT.m4a3=p=>shermanDet(p,VEH.m4a3,0);DT.m4fl=p=>shermanDet(p,VEH.m4fl,0);DT.m105=p=>shermanDet(p,VEH.m105,0);DT.j75=p=>shermanDet(p,VEH.j75,1);DT.j76=p=>shermanDet(p,VEH.j76,1);
DT.m5=p=>{const v=VEH.m5,h=p.h,t=p.t,c=v.col,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,y=0.5,tp=y+hh;
 h.cyl(0.06,0.45,5,STEEL,0.42,1.0,1.3,H*1.1,0,0);                   // bow .30 cal
 for(const s of[-1,1])scope(h,dk,s*0.4,tp+0.25,L*0.12+0.16);
 for(const s of[-1,1])lamp(h,s*(W/2-0.38),0.78,L*0.4,1);
 sideShovel(h,1,W/2+0.01,y+hh*0.82,-L*0.2,0.9);for(const s of[-1,1])h.box(0.18,0.2,0.3,dk,s*0.55,y+hh*0.5,-L*0.47);
 const th=v.tur.h;scope(t,dk,0.3,th+0.1,0.25);t.box(0.04,0.14,0.16,dk,-(v.tur.w/2+0.02),th*0.55,0)};
DT.grey=p=>{const v=VEH.grey,h=p.h,t=p.t,c=v.col,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,y=0.7,tp=y+hh;
 for(const s of[-1,1]){lamp(h,s*(W/2-0.45),0.86,2.25,1);h.box(0.1,0.14,0.14,STEEL,s*0.55,0.7,2.36)}
 for(const s of[-1,1]){h.box(0.4,0.06,0.3,dk,s*0.45,tp-0.03,L*0.2);h.quad(0.28,0.05,GLASS,s*0.45,1.3,1.62,0.46,0,0)} // driver hatches + vision slits
 h.box(0.9,0.3,0.25,dk,0,y+hh*0.55,-L*0.49);sideShovel(h,-1,-(W/2+0.02),y+hh*0.75,-0.4,0.85);t.box(0.45,0.2,0.25,dk,0,v.tur.h*0.5,-v.tur.w/2-0.08)};
function pzDet(p,v,brumm){const h=p.h,c=v.col,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.72,y=0.55,tp=y+hh,fy=y+hh*0.62+0.07,fx=W/2-0.17;
 if(!brumm)for(const s of[-1,1])h.box(0.45,0.06,0.5,dk,s*0.55,tp+0.03,L*0.34);          // driver / radio operator hatches
 lamp(h,-fx,fy+0.12,L*0.4,0);h.box(0.1,0.08,0.12,dk,fx,fy+0.06,L*0.42);                  // Bosch light, Notek
 shovel(h,fx,fy+0.03,L*0.05,0.9);h.cyl(0.08,0.55,6,dk,fx,fy+0.08,-L*0.22,H,0,0);         // shovel, jack on the right fender
 cable(h,-1,-fx,fy+0.1,-L*0.12,L*0.5);                                                  // tow cable on the left fender
 h.cyl(0.06,0.35,5,STEEL,0.45,y+hh*0.4,-L*0.5-0.05,H,0,0);fq(h,0.55,0.4,shade(c,0.62),-0.35,tp+0.105,-L*0.3) // exhaust pipe, deck hatch
}
DT.pz4=p=>{const v=VEH.pz4,t=p.t,th=v.tur.h,tl=v.tur.l;pzDet(p,v,0);vports(t,8,0.33,0,th+0.15,-tl/2+0.35);t.cyl(0.29,0.05,8,shade(v.col,0.7),0,th+0.32,-tl/2+0.35);
 for(const s of[-1,1])fq(t,0.07,0.05,GLASS,s*0.48,th*0.3,tl/2+0.36)};
DT.brumm=p=>{const v=VEH.brumm,t=p.t,g=p.g,c=v.col,dk=shade(c,0.75),th=v.tur.h,tl=v.tur.l;pzDet(p,v,1);
 t.cyl(0.14,0.2,6,dk,-0.85,th*0.55,tl/2+0.38,H,0,0);g.cyl(0.42,0.5,8,c,0,0,0.12,H,0,0); // hull-front MG ball, ball mantlet
 for(const s of[-1,1])scope(t,dk,s*0.75,th+0.1,0.1)};
DT.panther=p=>{const v=VEH.panther,h=p.h,t=p.t,g=p.g,c=v.col,dk=shade(c,0.75),tp=1.79,th=v.tur.h;
 for(const s of[-1,1]){scope(h,dk,s*0.6,tp+0.04,1.85);h.cyl(0.24,0.04,12,dk,s*0.72,tp+0.02,1.6);h.quad(0.6,0.8,STEEL,s*0.75,tp+0.012,-2.6);h.cyl(0.36,0.04,14,dk,s*0.72,tp+0.02,-1.75)} // hatches, grilles, fans
 h.box(0.9,0.06,1.2,dk,0,tp+0.03,-2.3);
 h.cyl(0.17,0.2,12,dk,-0.6,1.5,2.42,0.96,0,0);h.cyl(0.035,0.4,6,STEEL,-0.6,1.53,2.66,H,0,0);       // ball machine gun in the glacis
 lamp(h,1.05,1.3,2.82,0);h.cyl(0.08,0.6,6,dk,0,1.0,-3.2,0,0,H);cable(h,-1,-1.1,tp+0.08,-0.6,3);shovel(h,1.05,tp+0.05,-0.7,1);
 vports(t,8,0.29,0.32,th+0.14,-0.6);t.cyl(0.23,0.05,10,dk,0.32,th+0.27,-0.6);t.cyl(0.24,0.06,12,dk,0,0.5,-1.23,H+0.28,0,0); // cupola, rear hatch
 fq(g,0.07,0.06,GLASS,0.42,0.02,0.375)};                                                         // gunsight port
DT.tiger=p=>{const v=VEH.tiger,h=p.h,t=p.t,g=p.g,c=v.col,dk=shade(c,0.75),tp=1.78,th=0.92;
 for(const s of[-1,1]){lamp(h,s*1.35,tp+0.1,1.85,0);cable(h,s,s*1.45,tp+0.07,-0.5,3.6)}
 shovel(h,1.2,tp+0.05,0.6,1);h.cyl(0.09,0.6,6,dk,0,0.95,-3.02,0,0,H);
 for(let i=0;i<7;i++)h.box(0.17,0.3,0.06,TRK,-0.6+i*0.2,1.02,3.0,-0.42,0,0);                       // spare links on the nose
 for(const s of[-1,1])for(let i=0;i<4;i++)t.box(0.05,0.3,0.14,TRK,s*(1.1-i*0.018),0.42,0.02+i*0.17,0,s*0.11,0); // and the turret sides
 vports(t,8,0.36,0.45,th+0.15,-0.55);t.cyl(0.3,0.05,12,dk,0.45,th+0.31,-0.55);
 fq(g,0.07,0.06,GLASS,0.42,0.08,0.105);fq(g,0.07,0.06,GLASS,0.54,0.08,0.105)};                     // binocular sight ports
DT.luchs=p=>{const v=VEH.luchs,h=p.h,t=p.t,g=p.g,c=v.col,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,y=0.55,tp=y+hh,th=v.tur.h,tl=v.tur.l;
 h.box(0.35,0.12,0.06,dk,-0.45,y+hh*0.8,-0.05+L*0.45+0.02);fq(h,0.25,0.03,GLASS,-0.45,y+hh*0.8,L*0.4+0.07); // driver visor
 lamp(h,-(W/2-0.3),tp-0.05,L*0.38,0);shovel(h,W/2-0.35,tp+0.07,-L*0.28,0.8);cable(h,-1,-(W/2-0.02),tp-0.15,-0.4,L*0.5);
 t.box(tl*0.5,th*0.45,0.3,dk,0,th*0.45,-tl/2-0.15);for(const s of[-1,1]){scope(t,dk,s*0.4,th+0.08,0.35);sq(t,s,0.05,0.14,GLASS,s*(v.tur.w/2+0.006),th*0.6,0.3)}
 g.cyl(0.075,0.16,6,STEEL,0,0,v.gunL+0.3*0.6-0.05,H,0,0)};                              // flash hider
DT.puma=p=>{const v=VEH.puma,h=p.h,t=p.t,c=v.col,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,y=0.75,tp=y+hh,th=v.tur.h,R=v.tur.w/2;
 for(const s of[-1,1])lamp(h,s*(W/2-0.45),1.05,2.7,0);
 h.quad(0.3,0.06,GLASS,-0.35,1.305,2.085,0.48,0,0);h.box(0.5,0.06,0.4,dk,0.4,tp+0.02,-L*0.32);  // driver slit, engine hatch
 h.cyl(0.02,1.6,4,STEEL,-(W/2-0.35),tp+0.8,-L*0.38);for(const a of[0,H])h.box(0.4,0.02,0.02,STEEL,-(W/2-0.35),tp+1.55,-L*0.38,0,a+0.78,0); // star antenna
 sideShovel(h,1,W/2+0.02,y+hh*0.7,-0.2,0.85);
 for(const s of[-1,1])for(let i=0;i<2;i++)t.cyl(0.055,0.24,5,STEEL,s*(R*0.85),th*0.55,0.05+i*0.2,-0.6,0,0); // smoke dischargers
 t.box(0.4,0.05,0.35,dk,0.25,th+0.02,-0.3)};
DT.pz3n=p=>{const v=VEH.pz3n,h=p.h,t=p.t,c=v.col,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.72,y=0.55,tp=y+hh,th=v.tur.h,tl=v.tur.l,fy=y+hh*0.6+0.06,fx=W/2-0.15;
 h.cyl(0.12,0.2,6,dk,0.5,y+hh*0.72,L*0.44+0.02,H,0,0);                                  // ball MG
 for(let i=0;i<6;i++)h.box(0.19,0.06,0.13,TRK,-0.6+i*0.24,tp+0.02,L*0.38);            // spare track on the nose
 lamp(h,-fx,fy+0.12,L*0.4,0);shovel(h,fx,fy+0.03,L*0.08,0.85);h.cyl(0.08,0.5,6,dk,fx,fy+0.08,-L*0.25,H,0,0);cable(h,-1,-fx,fy+0.1,-L*0.15,L*0.45);
 vports(t,8,0.32,0,th+0.15,-tl/2+0.35);t.box(tl*0.55,th*0.6,0.38,dk,0,th*0.42,-tl/2-0.19); // cupola ports, turret stowage bin
 for(const s of[-1,1])sq(t,s,th*0.6,0.4,shade(c,0.62),s*(v.tur.w*0.45+0.006),th*0.48,0.1)}; // turret side hatches
// ---------- HLL Vietnam: M48 Patton (US) and T-54 (NVA). Original low-poly work from public references of the real tanks. ----------
const SPH=new T.SphereGeometry(1,12,8),HEMI=new T.SphereGeometry(1,12,5,0,Math.PI*2,0,Math.PI/2);
GB.prototype.ell=function(col,x,y,z,sx,sy,sz,rx,ry,rz){return this.add(SPH,col,x,y,z,rx,ry,rz,sx,sy,sz)};   // ellipsoid
GB.prototype.dome=function(col,x,y,z,sx,sy,sz,rx,ry,rz){return this.add(HEMI,col,x,y,z,rx,ry,rz,sx,sy,sz)}; // half ellipsoid, flat side down
const OD_DK=0x3b3e28,CANVAS=0x6d6a4c,ROPE=0x6a5d42,RED=0xb02a22,AMMO=0x4b4d30;
// M48A3 Patton: rounded cast "boat" hull, full-length fenders with stowage boxes, six road wheels + three return rollers (as on the real tank),
// turtle-shell cast turret with rangefinder blisters, bustle rack, M1 commander's cupola with its .50 cal, xenon searchlight over the 90 mm.
MK.m48=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,y=0.55,tp=y+hh,dk=shade(c,0.75),hw=W-2*tw+0.25;
 tracks(h,L,W,tw,0,6,0.33,{returns:3});
 // shock-absorber arms ahead of the first and behind the last wheel, track tension idler arm
 for(const s of[-1,1]){const x=s*(W/2-tw/2);for(const z of[L*0.36,-L*0.36])h.box(0.12,0.38,0.12,STEEL,x+s*(tw/2+0.02),0.62,z,0.5*Math.sign(z),0,0)}
 h.box(hw-0.15,0.5,L*0.8,c,0,0.7,-L*0.04);                                   // lower hull between the tracks
 h.box(W-0.3,hh*0.62,L*0.58,c,0,tp-hh*0.31,-L*0.17);                         // upper hull over the tracks
 h.ell(c,0,y+hh*0.5,L*0.16,(W-0.3)/2,hh*0.52,L*0.3);                          // rounded cast bow (no flat glacis on the real hull)
 h.box(W-0.32,0.08,L*0.58,dk,0,tp+0.0,-L*0.17);                               // deck edge
 // fenders: full length, front and rear sections angled down, fender stowage boxes
 for(const s of[-1,1]){h.box(tw+0.12,0.04,L*0.82,dk,s*(W/2-tw/2),0.98,-L*0.04);
  h.box(tw+0.12,0.04,0.6,dk,s*(W/2-tw/2),0.9,L*0.45,0.28,0,0);h.box(tw+0.12,0.04,0.45,dk,s*(W/2-tw/2),0.93,-L*0.48,-0.22,0,0);
  for(let i=0;i<3;i++)h.box(tw*0.78,0.32,0.62,i===1?c:dk,s*(W/2-tw/2),1.16,-L*0.02-i*0.78)}           // stowage boxes on the fenders
 // engine deck: raised grille doors and louvres, rear plate with tail-light guards and the infantry phone box
 h.box(W-0.7,0.1,L*0.33,dk,0,tp+0.05,-L*0.31);for(let i=0;i<6;i++)h.box(W-0.9,0.03,0.07,STEEL,0,tp+0.11,-L*0.19-i*0.22);
 for(const s of[-1,1])h.box(0.7,0.08,L*0.3,c,s*(W/2-0.55),tp+0.04,-L*0.31);
 h.box(W-0.5,hh*0.72,0.1,dk,0,y+hh*0.55,-L*0.47);for(let i=0;i<4;i++)h.box(W-0.8,0.04,0.03,STEEL,0,y+hh*0.3+i*0.14,-L*0.475-0.04);
 for(const s of[-1,1]){h.box(0.22,0.16,0.08,RED,s*(W/2-0.5),y+hh*0.8,-L*0.48-0.05);h.box(0.3,0.04,0.2,STEEL,s*(W/2-0.5),y+hh*0.8+0.12,-L*0.48-0.1)}
 h.box(0.26,0.3,0.14,OD_DK,W/2-0.85,y+hh*0.55,-L*0.48-0.08);
 // bow: headlight clusters with guards on the fender fronts, tow eyes, driver's hatch and periscopes (centre front)
 for(const s of[-1,1]){lamp(h,s*(W/2-0.4),1.08,L*0.46,1);h.box(0.12,0.16,0.18,STEEL,s*0.75,0.6,L*0.45)}
 h.cyl(0.34,0.06,8,dk,0,tp+0.02,L*0.25);for(const s of[-1,0,1])scope(h,dk,s*0.26,tp+0.09,L*0.25+0.3);
 // pioneer tools and tow cable on the deck sides, spare track blocks on the bow
 shovel(h,-(W/2-0.45),tp+0.07,-L*0.05,1.0);cable(h,1,W/2-0.4,tp+0.07,-L*0.02,L*0.3);
 for(let i=0;i<4;i++)h.box(0.42,0.06,0.14,TRK,-0.66+i*0.44,y+hh*0.82,L*0.36,0.45,0,0);
 star(h,-(W/2-0.14),y+hh*0.75,L*0.1);star(h,(W/2-0.14),y+hh*0.75,L*0.1);
 // turret (turret frame: y up from the hull top, z forward from the ring centre)
 const w=v.tur.w,th=v.tur.h,l=v.tur.l;
 t.ell(c,0,0.22,-0.05,w/2,th-0.22,l/2);                                        // turtle-shell cast turret
 t.ell(c,0,0.3,-l/2+0.35,w*0.34,0.3,0.55);                                     // rounded bustle
 for(const s of[-1,1]){t.ell(dk,s*(w/2-0.02),0.5,0.55,0.12,0.13,0.13);fq(t,0.07,0.07,GLASS,s*(w/2+0.03),0.5,0.68)} // rangefinder blisters and windows
 // bustle rack: open frame loaded with ammo cans, bedrolls and a water can (typical in-country stowage)
 const bz=-l/2-0.3;t.box(w*0.78,0.04,0.62,STEEL,0,0.3,bz);for(const s of[-1,1])t.box(0.04,0.38,0.62,STEEL,s*w*0.39,0.48,bz);t.box(w*0.78,0.04,0.04,STEEL,0,0.66,bz-0.31);
 for(let i=0;i<4;i++)t.box(0.24,0.2,0.36,AMMO,-0.66+i*0.36,0.42,bz+0.06);t.cyl(0.13,w*0.7,7,CANVAS,0,0.6,bz-0.12,0,0,H);t.box(0.18,0.3,0.12,OD_DK,w*0.3,0.47,bz-0.22);
 // M1 commander's cupola (right rear) with vision blocks, its .50 cal poking out the front, loader's hatch on the left
 const cx=0.55,cz=-0.45;t.cyl(0.43,0.42,10,c,cx,0.95,cz);t.cyl(0.4,0.06,10,dk,cx,1.19,cz);vports(t,8,0.43,cx,0.95,cz);
 t.box(0.2,0.2,0.24,dk,cx,1.0,cz+0.43);t.cyl(0.035,0.95,5,STEEL,cx,1.0,cz+0.9,H,0,0);t.cyl(0.055,0.16,6,STEEL,cx,1.0,cz+1.38,H,0,0);
 t.box(0.12,0.12,0.5,STEEL,cx,1.25,cz,0,0,0); // external MG ammo chute cover
 t.box(0.55,0.06,0.55,dk,-0.6,0.84,-0.35);t.box(0.08,0.1,0.1,STEEL,-0.35,0.9,-0.35);
 scope(t,dk,-0.25,0.86,0.55);t.cyl(0.02,2.2,4,STEEL,-0.75,1.85,-0.95);t.cyl(0.02,1.8,4,STEEL,0.9,1.65,-1.1); // gunner's periscope, antennas
 for(const s of[-1,1])t.box(0.04,0.04,1.2,STEEL,s*(w/2-0.22),0.8,-0.25); // hand rails
 // 90 mm M41 gun: wide mantlet with canvas blast cover, bore evacuator, T-shaped blast deflector; xenon searchlight above the gun
 gunParts(g,v,c,v.gunL,90,0,[1.05,0.55,0.42]);const r=0.108,mz=v.gunL+0.42*0.6;
 g.box(1.1,0.62,0.18,CANVAS,0,0,-0.08);
 g.cyl(r*1.5,0.5,7,dk,0,0,mz-1.1,H,0,0);
 g.box(0.42,0.13,0.2,STEEL,0,0,mz-0.06);g.cyl(r*1.25,0.22,6,STEEL,0,0,mz-0.12,H,0,0);
 if(!v.noLight){const y=0.76;g.box(0.86,0.7,0.42,c,0,y,0.27);g.box(0.74,0.58,0.16,dk,0,y,0.02);   // searchlight box, rear cooling housing
  for(const s of[-1,1]){g.box(0.92,0.06,0.1,dk,0,y+s*0.34,0.5);g.box(0.06,0.62,0.1,dk,s*0.43,y,0.5);g.box(0.06,0.34,0.08,STEEL,s*0.3,0.3,0.15)} // front frame, brackets to the mantlet
  fq(g,0.8,0.62,LENS,0,y,0.49);fq(g,0.66,0.5,GLASS,0,y,0.5);g.box(0.3,0.05,0.05,STEEL,0,y+0.39,0.25);g.cyl(0.02,0.5,5,RUB,0.3,0.42,-0.05,0.5,0,0)} // glass, dark reflector, lifting handle, cable
 return {h,t,g}};
// T-54 (T-54B as supplied to North Vietnam): low hull, 60-degree upper glacis with splash board, five big road wheels with the gap
// between the first and second, no return rollers, fender fuel tanks and two rear drums, dome turret, DShK on the loader's hatch.
MK.t54=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,y=0.55,tp=y+hh,dk=shade(c,0.75),hw=W-2*tw+0.25,r=0.41;
 const WZ=[2.0,0.9,0.0,-0.9,-1.8];
 for(const s of[-1,1]){const x=s*(W/2-tw/2);
  h.box(tw,0.18,L*0.92,TRK,x,0.05,0);h.box(tw,0.16,L*0.8,TRK,x,r*2+0.1,-0.05);                      // lower run, upper run lying on the wheel tops
  h.box(tw,0.16,0.9,TRK,x,0.5,L*0.43,-0.9,0,0);h.box(tw,0.16,0.75,TRK,x,0.5,-L*0.43,0.9,0,0);         // front and rear track bends
  h.cyl(0.33,tw+0.04,8,STEEL,x,0.55,-L*0.44,0,0,H);for(let k=0;k<9;k++){const a=k/9*Math.PI*2;h.box(tw+0.06,0.06,0.06,DK2,x,0.55+Math.sin(a)*0.34,-L*0.44+Math.cos(a)*0.34)} // rear sprocket and teeth
  h.cyl(0.3,tw+0.02,8,STEEL,x,0.5,L*0.45,0,0,H);                                                   // front idler
  for(const z of WZ){h.cyl(r,tw*0.86,10,RUB,x,r,z,0,0,H);h.cyl(r*0.86,tw*0.9,10,c,x,r,z,0,0,H);h.cyl(r*0.3,tw*0.95,6,STEEL,x,r,z,0,0,H); // "starfish" wheels: rubber tyre, painted disc, hub
   for(let k=0;k<5;k++){const a=k/5*Math.PI*2;h.box(0.03,0.07,0.3,shade(c,0.82),x+s*tw*0.46,r+Math.sin(a)*0.2,z+Math.cos(a)*0.2,a,0,0)}}}
 teeth(h,L*0.9,W,tw,0,r);
 h.box(hw-0.1,0.55,L*0.82,c,0,0.78,-0.05);                                                          // lower hull
 h.box(W-0.08,0.36,L*0.62,c,0,tp-0.18,-L*0.16);                                                     // upper hull over the tracks
 h.wedge(W-0.12,0.52,0.92,c,0,tp-0.26,L*0.47-0.46);                                                 // upper glacis (~60 deg)
 h.wedge(hw,0.36,0.42,c,0,y+0.12,L*0.47-0.21,0,0,Math.PI);                                         // lower glacis
 h.box(W-0.08,0.36,L*0.47-0.92-(-L*0.16+L*0.31),c,0,tp-0.18,(L*0.47-0.92+(-L*0.16+L*0.31))/2);   // fill between deck and glacis
 h.box(1.6,0.12,0.05,dk,0,tp-0.16,L*0.36,-0.5,0,0);                                                 // splash board across the glacis
 for(const s of[-1,1])h.box(tw+0.1,0.04,L*0.94,dk,s*(W/2-tw/2+0.01),1.0,0);                        // fenders
 // right fender: three external fuel tanks; left fender: stowage boxes, spare track; exhaust on the left rear fender
 for(let i=0;i<3;i++){h.box(tw*0.8,0.36,0.78,c,(W/2-tw/2),1.2,-0.2-i*0.86);h.box(0.12,0.05,0.12,STEEL,(W/2-tw/2),1.4,-0.2-i*0.86)}
 for(let i=0;i<2;i++)h.box(tw*0.78,0.34,0.66,dk,-(W/2-tw/2),1.19,0.55-i*0.8);
 for(let i=0;i<4;i++)h.box(tw*0.8,0.05,0.18,TRK,-(W/2-tw/2),1.05,1.45+i*0.2);
 h.box(0.35,0.22,0.6,DK2,-(W/2-tw/2),1.13,-L*0.42);
 // rear plate: two 200 L fuel drums on their brackets, tow hooks
 h.box(hw,0.55,0.08,dk,0,0.95,-L*0.47);
 for(const s of[-1,1]){h.cyl(0.29,0.86,10,shade(c,0.9),s*0.62,1.32,-L*0.5-0.26,0,0,H);h.cyl(0.3,0.04,10,DK2,s*0.62+s*0.42,1.32,-L*0.5-0.26,0,0,H);
  h.box(0.06,0.5,0.4,STEEL,s*0.62,1.12,-L*0.5-0.12);h.box(0.14,0.14,0.14,STEEL,s*0.9,0.62,-L*0.5)}
 // engine deck louvres, driver's hatch (left front) with periscopes, headlight pair on the left front, tow cables
 h.box(W-0.9,0.06,L*0.32,dk,0,tp+0.03,-L*0.3);for(let i=0;i<7;i++)h.box(W-1.1,0.03,0.07,STEEL,0,tp+0.07,-L*0.17-i*0.2);
 h.cyl(0.3,0.06,8,dk,-0.6,tp+0.02,L*0.3);scope(h,dk,-0.6,tp+0.08,L*0.3+0.28);scope(h,dk,-0.4,tp+0.08,L*0.3+0.26);
 lamp(h,-(W/2-0.45),tp+0.02,L*0.36,0);lamp(h,-(W/2-0.7),tp+0.02,L*0.355,0);
 for(const s of[-1,1])cable(h,s,s*(W/2-0.55),tp+0.05,-L*0.05,L*0.28);
 // dome turret (turret frame), commander's cupola (left), loader's hatch with the DShK (right), IR light, snorkel tube on the rear
 const w=v.tur.w,th=v.tur.h,l=v.tur.l;
 t.dome(c,0,0,-0.05,w/2,th,l/2);t.cyl(w/2+0.02,0.08,12,dk,0,0.03,-0.05);
 for(const s of[-1,1])t.box(0.04,0.04,0.9,STEEL,s*(w/2-0.12),0.42,-0.35,0,s*0.12,0);                 // grab rails
 t.cyl(0.33,0.2,9,dk,-0.45,th-0.02,-0.25);vports(t,6,0.33,-0.45,th,-0.25);t.cyl(0.31,0.05,9,dk,-0.45,th+0.1,-0.25);
 t.box(0.1,0.12,0.14,STEEL,-0.45,th+0.17,-0.02);t.cyl(0.07,0.14,6,LENS,-0.45,th+0.17,0.07,H,0,0);   // commander's IR spot
 t.cyl(0.3,0.05,9,dk,0.5,th-0.08,-0.3);                                                              // loader's hatch
 const dx=0.5,dz=-0.3,dy=th+0.1;t.cyl(0.36,0.04,10,STEEL,dx,dy,dz);t.box(0.06,0.32,0.06,STEEL,dx,dy+0.16,dz+0.1);
 t.box(0.12,0.15,0.72,STEEL,dx,dy+0.36,dz+0.1);t.box(0.08,0.2,0.1,STEEL,dx,dy+0.32,dz-0.32);           // DShK receiver, spade grips
 t.cyl(0.04,1.0,6,STEEL,dx,dy+0.38,dz+0.92,H,0,0);for(let k=0;k<4;k++)t.cyl(0.055,0.05,6,STEEL,dx,dy+0.38,dz+0.55+k*0.08,H,0,0); // finned barrel
 t.box(0.09,0.09,0.12,STEEL,dx,dy+0.38,dz+1.45);t.box(0.16,0.18,0.24,AMMO,dx-0.15,dy+0.3,dz+0.1);    // muzzle brake, ammo can
 t.cyl(0.1,1.6,7,dk,0,0.32,-l/2+0.05,0,0,H);for(const s of[-1,1])t.box(0.05,0.18,0.05,STEEL,s*0.6,0.28,-l/2+0.12); // snorkel tube on the turret rear
 t.box(0.36,0.06,0.14,STEEL,0.62,0.6,-0.65);t.cyl(0.02,1.9,4,STEEL,-0.75,th+0.9,-0.65);           // ventilator dome, antenna
 // 100 mm D-10T: narrow mantlet with canvas cover, bore evacuator near the muzzle (T-54B); L-2 IR searchlight on the right
 gunParts(g,v,c,v.gunL,100,0,[0.6,0.42,0.3]);const gr=0.12,mz=v.gunL+0.3*0.6;g.box(0.72,0.5,0.14,CANVAS,0,0,-0.03);
 g.cyl(gr*1.55,0.55,8,dk,0,0,mz-0.95,H,0,0);g.cyl(gr*1.1,0.12,6,STEEL,0,0,mz-0.05,H,0,0);
 g.cyl(0.17,0.3,8,OD_DK,0.48,0.24,0.1,H,0,0);fq(g,0.2,0.2,LENS,0.48,0.24,0.26);g.box(0.06,0.24,0.06,STEEL,0.42,0.12,0.05);
 return {h,t,g}};
// ---------- British (Driel) ----------
// Cromwell: straight-sided hull, flat front plate, five big road wheels on Christie suspension, boxy flat-sided turret with a bolted look
MK.cromwell=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.55,tp=y+hh,hw=W-2*tw+0.2;
 tracks(h,L,W,tw,0,5,0.4,{});
 h.box(hw,hh,L*0.86,c,0,y+hh/2,-L*0.04);h.box(hw,hh*0.55,0.5,c,0,y+hh*0.3,L*0.41,0.5,0,0); // hull, lower nose
 h.box(hw,hh*0.62,0.12,c,0,y+hh*0.68,L*0.39); // flat front plate (vertical, Cromwell style)
 for(const s of[-1,1]){h.box(tw+0.12,0.06,L*0.92,dk,s*(W/2-tw/2),y+hh*0.95,-L*0.02);h.box(0.06,hh*0.5,L*0.86,c,s*(W/2+0.02),y+hh*0.62,-L*0.04)} // track guards, side skirts over the upper run
 h.box(hw-0.3,0.08,L*0.36,dk,0,tp+0.04,-L*0.28);for(let i=0;i<6;i++)h.box(hw-0.5,0.03,0.07,STEEL,0,tp+0.09,-L*0.14-i*0.24); // engine deck, louvres
 h.box(0.5,0.12,0.45,dk,-0.5,tp+0.06,L*0.3);scope(h,dk,-0.5,tp+0.16,L*0.36);h.box(0.36,0.16,0.3,STEEL,0.5,y+hh*0.75,L*0.39+0.12); // driver's hatch, Besa ball mount
 for(const s of[-1,1]){h.box(0.4,0.3,0.5,dk,s*(W/2-0.25),tp+0.15,-L*0.46);lamp(h,s*(W/2-0.35),tp+0.02,L*0.37,1)}
 const tw2=v.tur.w,th=v.tur.h,tl=v.tur.l;t.box(tw2,th,tl,c,0,th/2,0);t.box(tw2*0.92,0.08,tl*0.95,dk,0,th+0.04,0); // slab-sided turret
 for(const s of[-1,1]){t.box(0.06,th*0.8,tl*0.9,shade(c,0.9),s*(tw2/2+0.03),th*0.45,0);for(const zz of[-0.6,0,0.6])fq(t,0.07,0.07,STEEL,s*(tw2/2+0.07),th*0.75,zz)} // bolted outer plates
 t.box(tw2*0.8,th*0.7,0.42,c,0,th*0.42,-tl/2-0.18);t.box(tw2*0.85,0.32,0.4,dk,0,th*0.3,-tl/2-0.55); // rear overhang, stowage bin
 t.cyl(0.32,0.18,9,dk,-0.4,th+0.12,-0.25);vports(t,6,0.32,-0.4,th+0.13,-0.25);t.box(0.5,0.06,0.45,dk,0.4,th+0.1,-0.1); // cupola, loader's hatch
 t.cyl(0.012,1.6,4,STEEL,0.55,th+0.8,-0.7);
 gunParts(g,v,c,v.gunL,75,0,[0.95,0.6,0.32]);return {h,t,g}};
// Sherman Firefly (British): Sherman hull and turret without the US .50 cal and stars, the co-driver's MG plated over (his seat became
// ammo stowage), the armoured radio box on the turret rear, a loader's hatch cut in the roof, British stowage, and the long 17-pounder
// with its countershading: the forward half of the barrel pale underneath and dark on top, so at a distance the gun reads as a short 75
const CSPALE=0xd0cdbd; // custom.js knows this colour: it keeps it through every camo scheme
const CSLIT=1.3; // the belly gets hardly any light, so the white paint is baked brighter than white (custom.js uses the same number)
// a tube whose top (hull paint) and belly (white) meet in a smooth wavy line; hi(z) = height of that line, -1 bottom to 1 top; under -1 = no white
function csTube(g,rb,rm,z0,z1,M,hi,top,pale){const P=[],Cc=[],Nn=[],ct=new T.Color(top),cp=new T.Color(pale).multiplyScalar(CSLIT),K=6;
 const ring=z=>{const r=rb+(rm-rb)*(z-z0)/(z1-z0),e=Math.acos(Math.max(-1,Math.min(1,hi(z)))),A=[];for(let i=0;i<=K;i++)A.push(-e+2*e*i/K);for(let i=1;i<=K;i++)A.push(e+(2*Math.PI-2*e)*i/K);return A.map(a=>[Math.sin(a),Math.cos(a),r,z])};
 let a=ring(z0);for(let k=0;k<M;k++){const b=ring(z0+(z1-z0)*(k+1)/M);for(let i=0;i<2*K;i++){const q=[a[i],a[i+1],b[i+1],b[i]],col=i<K?ct:cp;for(const j of[0,2,1,0,3,2]){const v=q[j];P.push(v[0]*v[2],v[1]*v[2],v[3]);Nn.push(v[0],v[1],0);Cc.push(col.r,col.g,col.b)}}a=b}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));geo.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.parts.push(geo)}
MK.firefly=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();shermanHull(h,v,c,0,0,1);shermanTur(t,v,c,0,1);const th=v.tur.h,tl=v.tur.l,dk=shade(c,0.75),L=v.dim.L,W=v.dim.W,tp=0.55+v.dim.H-0.75;
 t.box(1.12,0.54,0.66,c,0,th*0.48,-tl/2-0.33);t.box(1.16,0.06,0.7,dk,0,th*0.48+0.29,-tl/2-0.33);for(const s of[-1,1])fq(t,0.06,0.06,STEEL,s*0.42,th*0.62,-tl/2-0.665); // radio bustle box, lid, bolts
 t.box(0.48,0.06,0.44,dk,-0.3,th+0.0,0.3); // loader's roof hatch
 t.cyl(0.04,0.1,6,STEEL,0.0,th*0.48+0.36,-tl/2-0.45);t.cyl(0.012,1.4,4,STEEL,0.0,th*0.48+1.05,-tl/2-0.45); // second aerial on the radio box (No.19 set)
 for(const s of[-1,1])t.cyl(0.12,0.75,7,0x6f6a4c,s*(v.tur.w/2+0.06),th*0.55,-0.25,H0,0,0); // bedrolls strapped to the turret sides
 {const hh=v.dim.H-0.75,gh=hh*0.85,zb=L*0.46,k=gh/(L*0.3),z=L*0.33,yy=0.55+hh*0.55-gh/2+(zb-z)*k+0.04;for(let i=0;i<4;i++)h.box(0.3,0.06,0.22,TRK,-0.5+i*0.33,yy,z,Math.atan(k),0,0)} // spare track lying on the glacis
 h.box(1.6,0.4,0.42,WOOD,0,tp-0.32,-L*0.5-0.2);h.box(1.64,0.05,0.46,dk,0,tp-0.1,-L*0.5-0.2); // British stowage bin on the rear plate
 for(const s of[-1,1]){for(let k=0;k<2;k++)h.box(0.16,0.38,0.3,0x5b5d48,s*(W/2+0.1),tp-0.3,-L*0.32+k*0.34);h.box(0.7,0.28,0.42,0x6d6747,s*(W/2-0.45),tp+0.15,-L*0.42)} // jerry cans on the hull sides, kit on the deck
 // 17-pounder: big cast mantlet, collar, countershaded barrel, double-baffle brake
 const md=0.42,r=0.076,len=v.gunL,e=len+md*0.6;g.loft([[-0.12,1,1],[0.02,1,1],[md*0.4,0.93,0.94],[md*0.68,0.72,0.8],[md*0.86,0.42,0.6],[md,0.24,0.4]].map(([z,a,b])=>sring(20,0.47*a,0.28*b,a>0.6?3.4:2.4,(x,yy)=>[x,yy,z])),c);
 g.box(0.62,0.42,0.3,c,0,0,md+0.05);g.cyl(r*1.7,0.7,10,c,0,0,md+0.42,H0,0,0,r*1.4); // the 17-pounder's mantlet extension and collar
 // hull paint back to front, white underneath from just past where a 75 would end, right over the brake: from afar only the short half shows
 {const z0=md+0.75,z1=e-0.36,zf=z0+(z1-z0)*0.36,p=shade(c,0.85),hi=z=>z<zf?-1:Math.min(1,(z-zf)/0.3)*(1.1+0.5*Math.sin((z-zf)*5.2-0.9))-1+Math.min(0.5,(z-zf)*0.32);
 csTube(g,r*1.25,r*1.1,z0,zf,1,()=>-1,p,CSPALE);csTube(g,r*1.1,r*0.95,zf,z1,22,hi,p,CSPALE);
 for(const [z,l,q,w]of[[e-0.3,0.14,r*1.6,r*1.9],[e-0.17,0.2,r*1.05,r*1.05],[e-0.04,0.12,r*1.9,r*1.9]]){g.cyl(q*0.93,l,12,p,0,0,z,H0,0,0,w*0.93);csTube(g,q,w,z-l/2,z+l/2,1,()=>0.35,p,CSPALE)}}
 g.cyl(r*0.62,0.02,8,GLASS,0,0,e+0.025,H0,0,0);
 g.cyl(0.03,0.4,5,STEEL,0.24,0.0,md+0.2,H0,0,0); // coax
 return {h,t,g}};
// Churchill VII: long low hull with the tracks running up and over the top along the sides, panniers between, many small road wheels,
// square cast turret, side escape doors
function churchillHull(h,v,c,mk3){const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.45,tp=y+hh+0.1,hw=W-2*tw-0.05;
 for(const s of[-1,1]){const x=s*(W/2-tw/2);
  const gt=tp-0.12;h.box(tw+0.06,gt-0.3,L*0.9,c,x,0.3+(gt-0.3)/2,0); // track frame (side girder), tracks run right round it
  h.box(tw+0.12,0.1,L*0.94,TRK,x,gt+0.05,0);h.box(tw*0.9,0.1,L*0.88,TRK,x,0.06,0); // upper run over the top, lower run
  for(const e of[1,-1]){h.cyl(gt*0.5,tw*0.98,12,TRK,x,gt*0.5+0.02,e*L*0.45,0,0,H0);h.cyl(gt*0.32,tw+0.02,10,STEEL,x,gt*0.5+0.02,e*L*0.45,0,0,H0)} // curved track ends with sprocket/idler hubs
  for(let i=0;i<11;i++)h.cyl(0.2,tw*0.6,8,RUB,x+s*(tw/2+0.02),0.3,-L*0.4+i*(L*0.8/10),0,0,H0); // eleven small bogie wheels
  h.box(0.05,0.62,0.6,dk,s*(W/2+0.03),y+hh*0.55,-0.1);fq(h,0.05,0.05,STEEL,s*(W/2+0.06),y+hh*0.55,0.1); // escape door with handle
  for(let k=0;k<5;k++)h.box(0.04,0.5,0.06,dk,s*(W/2+0.03),y+0.35,-L*0.38+k*L*0.19)} // mud chute slots
 h.box(hw,hh,L*0.82,c,0,y+hh/2+0.1,-L*0.02); // hull between the tracks (panniers)
 h.box(hw,hh*0.75,0.14,c,0,y+hh*0.55,L*0.4);h.box(0.36,0.16,0.3,STEEL,0.45,y+hh*0.6,L*0.4+0.12);scope(h,dk,-0.45,tp+0.06,L*0.36); // flat nose plate, hull Besa, driver's vision
 h.box(hw-0.2,0.08,L*0.34,dk,0,tp+0.04,-L*0.27);for(let i=0;i<5;i++)h.box(hw-0.4,0.03,0.08,STEEL,0,tp+0.09,-L*0.15-i*0.26); // engine deck louvres
 for(const s of[-1,1])h.box(0.7,0.16,0.4,dk,s*0.6,tp+0.08,-L*0.44);
 if(mk3)for(const s of[-1,1]){const x=s*(W/2-tw*0.55);h.box(0.36,0.4,1.1,c,x,tp+0.1,-L*0.22);for(let k=0;k<6;k++)h.box(0.02,0.28,0.06,dk,x+s*0.19,tp+0.1,-L*0.22-0.45+k*0.18)} // side air intakes ('ears') added in the desert
 return {L,W,tw,hh,dk,y,tp,hw}}
MK.churchill7=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const {L,W,tw,hh,dk,y,tp,hw}=churchillHull(h,v,c,0);
 const tw2=v.tur.w,th=v.tur.h,tl=v.tur.l;t.box(tw2,th,tl,c,0,th/2,0);t.box(tw2*0.94,0.1,tl*0.94,dk,0,th+0.05,0); // square turret
 t.box(tw2*0.9,th*0.6,0.3,c,0,th*0.38,-tl/2-0.13);t.cyl(0.34,0.2,9,dk,-0.45,th+0.12,-0.3);vports(t,6,0.34,-0.45,th+0.14,-0.3);t.box(0.5,0.06,0.5,dk,0.45,th+0.11,-0.15);
 t.cyl(0.012,1.6,4,STEEL,0.6,th+0.8,-0.75);for(const s of[-1,1])t.box(0.18,0.16,0.18,dk,s*(tw2/2-0.15),th+0.1,0.55); // smoke dischargers
 gunParts(g,v,c,v.gunL,75,0,[1.0,0.62,0.35]);return {h,t,g}};
// Daimler armoured car: small, four big wheels, sloped hull, tiny two-man turret with the 2-pounder
MK.daimler=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.7,dk=shade(c,0.75),y=0.68;
 for(const x of[-(W/2-0.22),(W/2-0.22)])for(const z of[-L*0.3,L*0.3]){h.cyl(0.5,0.36,12,RUB,x,0.5,z,0,0,H0);h.cyl(0.24,0.38,8,shade(c,0.8),x,0.5,z,0,0,H0)}
 h.box(W-0.6,hh,L*0.62,c,0,y+hh/2,-L*0.05);h.wedge(W-0.6,hh,L*0.24,c,0,y+hh/2,L*0.37);h.wedge(W-0.6,hh,L*0.2,c,0,y+hh/2,-L*0.44,0,Math.PI,0); // hull, sloped front and rear
 for(const s of[-1,1]){h.box(0.36,0.08,L*0.3,dk,s*(W/2-0.2),1.05,L*0.3);h.box(0.36,0.08,L*0.3,dk,s*(W/2-0.2),1.05,-L*0.3);h.box(0.16,0.4,L*0.34,dk,s*(W/2-0.36),y+0.3,0)} // mudguards, side bins
 scope(h,dk,0,y+hh+0.02,L*0.36);lamp(h,-0.55,y+hh*0.6,L*0.48,1);lamp(h,0.55,y+hh*0.6,L*0.48,1);
 const tw2=v.tur.w,th=v.tur.h;t.loft([1,0.86].map((f,k)=>[[-0.5,-0.55],[0.5,-0.55],[0.55,0.45],[0.3,0.6],[-0.3,0.6],[-0.55,0.45]].map(q=>[q[0]*tw2*f,k*th,q[1]*v.tur.l*f])),c,1); // small faceted turret
 t.box(tw2*0.7,0.05,v.tur.l*0.6,dk,0,th+0.02,-0.05);t.cyl(0.012,1.4,4,STEEL,-0.4,th+0.7,-0.45);
 gunParts(g,v,c,v.gunL,40,0,[0.5,0.36,0.26]);return {h,t,g}};
// ---------- British, the rest of the line-up (Dec 28) ----------
// M3 Stuart 'Honey': tall riveted hull and superstructure, sponson MGs at the front corners, two vertical-volute bogies a side (four wheels),
// three return rollers, the raised rear idler, small faceted riveted turret with the early cupola
MK.honey=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.5,tp=0.55+hh,hw=W-2*tw+0.12;
 tracks(h,L,W,tw,0,4,0.27,{returns:3});
 for(const s of[-1,1]){const x=s*(W/2-tw/2);for(const zc of[-L*0.24,L*0.24]){h.box(0.2,0.3,0.78,STEEL,x,0.44,zc);h.cyl(0.08,0.3,6,STEEL,x-s*0.02,0.62,zc,0,0,0);h.box(0.16,0.12,0.2,STEEL,x,0.72,zc)}} // bogie frames, volute springs, brackets
 h.box(hw,0.72,L*0.84,c,0,0.82,-L*0.03); // lower hull
 h.box(W-0.04,0.64,L*0.62,c,0,tp-0.32,-L*0.12); // superstructure over the tracks
 h.wedge(W-0.1,0.64,L*0.22,c,0,tp-0.32,L*0.3); // glacis
 h.box(hw,0.46,0.3,c,0,0.74,L*0.43,-0.35,0,0); // bolted nose (final drive housing)
 for(const s of[-1,1]){const x=s*(W/2-0.2);h.cyl(0.08,0.12,8,dk,x,tp-0.3,L*0.3+0.08,H0,0,0);h.cyl(0.025,0.3,5,STEEL,x,tp-0.3,L*0.3+0.24,H0,0,0)} // sponson .30 cals
 h.cyl(0.09,0.14,8,dk,0.32,tp-0.18,L*0.36,H0*0.8,0,0);h.cyl(0.025,0.32,5,STEEL,0.32,tp-0.16,L*0.39,H0,0,0); // bow MG
 h.box(0.5,0.24,0.42,c,-0.35,tp+0.1,L*0.18);h.box(0.38,0.05,0.32,dk,-0.35,tp+0.23,L*0.18);fq(h,0.26,0.04,GLASS,-0.35,tp+0.12,L*0.18+0.215); // driver's hood, hatch, slit
 for(const s of[-1,1]){for(let i=0;i<9;i++){const z=-L*0.42+i*(L*0.6/8);for(const yy of[tp-0.06,tp-0.58])sq(h,s,0.045,0.045,dk,s*(W/2-0.014),yy,z)} // rivet rows
  lamp(h,s*(W/2-0.32),tp-0.12,L*0.36,1);h.cyl(0.13,0.5,8,dk,s*0.5,0.95,-L*0.45-0.12)} // headlamps, rear air cleaners
 for(let i=0;i<7;i++)fq(h,0.045,0.045,dk,-0.9+i*0.3,tp-0.1,L*0.3+0.06);
 h.box(W-0.4,0.06,L*0.3,dk,0,tp+0.03,-L*0.3);for(let i=0;i<4;i++)h.box(W-0.7,0.03,0.07,STEEL,0,tp+0.07,-L*0.2-i*0.2); // engine deck, grilles
 h.box(0.85,0.3,0.4,WOOD,0.3,tp+0.15,-L*0.4);h.cyl(0.12,0.8,6,0x6f6a4c,-0.45,tp+0.13,-L*0.4,0,0,H0);sideShovel(h,-1,-(W/2+0.01),tp-0.2,-L*0.15,0.9); // British kit on the deck
 const tw2=v.tur.w,th=v.tur.h,tl=v.tur.l,poly=[[-0.5,-0.45],[0.5,-0.45],[0.56,0.1],[0.42,0.5],[-0.42,0.5],[-0.56,0.1]];
 t.loft([1,0.88].map((f,k)=>poly.map(q=>[q[0]*tw2*f,k*th,q[1]*tl*f-(k?0.03:0)])),c,1); // faceted riveted turret
 for(const s of[-1,1])for(let i=0;i<4;i++)sq(t,s,0.04,0.04,dk,s*(tw2*0.53+0.004),th*0.5,-0.45+i*0.28);
 t.box(tw2*0.7,0.06,tl*0.55,dk,0,th+0.02,-0.08);t.cyl(0.22,0.24,8,c,-0.22,th+0.1,-0.12);vports(t,6,0.22,-0.22,th+0.14,-0.12);t.box(0.36,0.05,0.32,dk,-0.22,th+0.24,-0.12); // early cupola
 t.box(0.04,0.14,0.16,dk,tw2*0.53,th*0.55,0.1);t.cyl(0.012,1.5,4,STEEL,0.3,th+0.75,-0.55);t.box(0.75,0.3,0.28,dk,0,th*0.5,-tl/2-0.12); // pistol port, aerial, wireless box
 gunParts(g,v,c,v.gunL,37,0,[0.55,0.38,0.3]);g.cyl(0.025,0.5,5,STEEL,0.17,0,0.5,H0,0,0);return {h,t,g}};
// Tetrarch: a tiny airborne light tank: four big road wheels a side (the end ones drive and steer), no return rollers, faceted nose,
// mudguards over the wheels, low sloped turret with the 2-pounder and Besa
MK.tetrarch=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),tp=0.55+hh,hw=W-2*tw-0.08,wc=shade(c,0.8);
 for(const s of[-1,1]){const x=s*(W/2-tw/2);belt(h,x,tw,L,0,0.38);
  for(const z of[-1.5,-0.5,0.5,1.5]){h.cyl(0.44,tw*0.82,14,RUB,x,0.47,z*L/4.11,0,0,H0);h.cyl(0.36,tw*0.82+0.04,12,wc,x,0.47,z*L/4.11,0,0,H0);h.cyl(0.1,tw+0.06,8,STEEL,x,0.47,z*L/4.11,0,0,H0)} // big road wheels
  h.box(tw+0.1,0.04,L*0.86,dk,x,1.0,0);h.box(0.04,0.16,L*0.86,dk,s*(W/2+0.05),0.93,0)} // mudguards with a lip
 teeth(h,L,W,tw,0,0.38);
 h.box(hw,0.75,L*0.72,c,0,tp-0.375,-L*0.06); // hull
 h.wedge(hw,0.38,0.6,c,0,tp-0.19,L*0.3+0.3);h.wedge(hw,0.38,0.6,c,0,tp-0.56,L*0.3+0.3,Math.PI,Math.PI,0); // faceted nose, upper and lower glacis
 h.box(0.56,0.2,0.32,c,0,tp+0.08,L*0.28);fq(h,0.3,0.04,GLASS,0,tp+0.1,L*0.28+0.165); // driver's visor
 h.box(hw-0.2,0.06,L*0.32,dk,0,tp+0.03,-L*0.28);for(let i=0;i<5;i++)h.box(hw-0.45,0.03,0.07,STEEL,0,tp+0.07,-L*0.17-i*0.18); // engine deck
 for(const s of[-1,1]){lamp(h,s*(hw/2-0.15),tp-0.05,L*0.36,0);h.box(0.14,0.34,0.26,0x5b5d48,s*(hw/2-0.2),tp-0.3,-L*0.42-0.13)} // headlamps, cans on the tail
 const tw2=v.tur.w,th=v.tur.h,tl=v.tur.l,poly=[[-0.5,-0.45],[0.5,-0.45],[0.52,0.3],[0.32,0.5],[-0.32,0.5],[-0.52,0.3]];
 t.loft([1,0.76].map((f,k)=>poly.map(q=>[q[0]*tw2*f,k*th,q[1]*tl*f-(k?0.06:0)])),c,1); // low turret, sides sloped in
 t.box(tw2*0.6,0.05,tl*0.45,dk,0,th+0.02,-0.12);scope(t,dk,0.3,th+0.08,0.15);scope(t,dk,-0.3,th+0.08,0.15);t.cyl(0.012,1.3,4,STEEL,-0.35,th+0.65,-0.5);
 gunParts(g,v,c,v.gunL,40,0,[0.5,0.34,0.26]);g.cyl(0.035,0.2,6,dk,0.17,0,0.38,H0,0,0);g.cyl(0.022,0.4,5,STEEL,0.17,0,0.65,H0,0,0);return {h,t,g}}; // coax Besa
// Crusader Mk.III: long low hull, five big Christie road wheels, double side plates, driver's hood on the right of the front plate,
// long engine deck, angular six-sided turret with the wide flat 6-pounder mantlet
MK.crusader=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.55,tp=y+hh,hw=W-2*tw+0.2;
 tracks(h,L,W,tw,0,5,0.42,{});
 h.box(hw,hh,L*0.86,c,0,y+hh/2,-L*0.05);h.box(hw,hh*0.55,0.55,c,0,y+hh*0.28,L*0.39,0.6,0,0);h.box(hw,hh*0.55,0.12,c,0,y+hh*0.72,L*0.385); // hull, sloped lower nose, upper front plate
 for(const s of[-1,1]){h.box(0.06,hh*0.62,L*0.88,c,s*(W/2+0.02),y+hh*0.6,-L*0.05);h.box(tw+0.14,0.05,L*0.95,dk,s*(W/2-tw/2+0.02),tp-0.05,-L*0.02); // outer side plates, track guards / sand shields
  for(let i=0;i<5;i++)sq(h,s,0.34,0.5,dk,s*(W/2+0.055),y+hh*0.52,-L*0.36+i*L*0.18)} // the side plates' lightening cut-outs
 h.box(0.62,0.3,0.5,c,0.48,tp+0.08,L*0.33);fq(h,0.3,0.05,GLASS,0.48,tp+0.12,L*0.33+0.255);h.box(0.48,0.05,0.4,dk,0.48,tp+0.24,L*0.31); // driver's hood
 h.box(0.7,0.12,0.5,c,-0.45,tp+0.05,L*0.34); // plated-over MG turret position
 h.box(hw-0.25,0.08,L*0.42,dk,0,tp+0.04,-L*0.26);for(let i=0;i<8;i++)h.box(hw-0.5,0.03,0.07,STEEL,0,tp+0.09,-L*0.1-i*0.2); // long engine deck, louvres
 h.box(1.0,0.3,0.22,dk,0,y+hh*0.55,-L*0.5-0.08);for(const s of[-1,1]){lamp(h,s*(hw/2-0.2),tp-0.02,L*0.38,1);for(let k=0;k<3;k++)h.box(0.14,0.36,0.28,0x5b5d48,s*(hw/2-0.25)-s*k*0.17,tp+0.18,-L*0.45)} // exhaust, lamps, cans on the tail
 const tw2=v.tur.w,th=v.tur.h,tl=v.tur.l,poly=[[-0.5,-0.5],[0.5,-0.5],[0.56,-0.05],[0.5,0.46],[-0.5,0.46],[-0.56,-0.05]];
 t.loft([[1,0,0],[1.02,0.42,0],[0.84,1,-0.05]].map(([f,yy,dz])=>poly.map(q=>[q[0]*tw2*f,yy*th,q[1]*tl*f+dz])),c,1); // angular turret: sides kick out then slope in
 t.box(tw2*0.95,th*0.95,0.1,c,0,th*0.48,tl*0.46); // flat front plate
 t.box(0.55,0.06,0.5,dk,-0.3,th+0.03,-0.2);t.box(0.45,0.06,0.4,dk,0.32,th+0.03,-0.25);scope(t,dk,-0.3,th+0.09,0.1);t.cyl(0.012,1.6,4,STEEL,0.4,th+0.8,-0.6); // hatches, periscope, aerial
 t.box(tw2*0.75,th*0.6,0.35,dk,0,th*0.4,-tl/2-0.15);t.box(0.14,0.14,0.14,dk,-tw2*0.4,th+0.05,0.4); // rear bin, smoke bomb thrower
 gunParts(g,v,c,v.gunL,57,0,[1.0,0.5,0.28]);g.cyl(0.03,0.45,5,STEEL,0.3,0.02,0.45,H0,0,0);return {h,t,g}};
// Churchill Mk.III: the Churchill hull with the desert air intakes, the slab-sided welded turret and the 6-pounder
function churchill3Tur(t,v,c,dk){const tw2=v.tur.w,th=v.tur.h,tl=v.tur.l;
 t.box(tw2,th,tl,c,0,th/2,0);t.box(tw2*0.96,0.08,tl*0.96,dk,0,th+0.04,0);t.box(tw2+0.04,th*0.85,0.12,c,0,th*0.48,tl/2-0.02); // welded slabs, roof, thick front plate
 for(const s of[-1,1]){sq(t,s,th*0.9,0.03,dk,s*(tw2/2+0.003),th*0.5,tl/2-0.08);sq(t,s,0.03,tl*0.9,dk,s*(tw2/2+0.003),th*0.9,0)} // weld seams
 t.box(tw2*0.9,th*0.7,0.36,c,0,th*0.42,-tl/2-0.16);t.box(0.5,0.06,0.48,dk,-0.42,th+0.1,-0.3);t.box(0.5,0.06,0.48,dk,0.42,th+0.1,-0.3); // rear overhang, two roof hatches
 scope(t,dk,-0.4,th+0.12,0.25);scope(t,dk,0.4,th+0.12,0.25);t.cyl(0.012,1.6,4,STEEL,0.6,th+0.8,-0.75);for(const s of[-1,1])t.box(0.04,0.16,0.18,dk,s*(tw2/2+0.02),th*0.55,-0.3)} // periscopes, aerial, pistol ports
MK.churchill3=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const {dk}=churchillHull(h,v,c,1);churchill3Tur(t,v,c,dk);
 gunParts(g,v,c,v.gunL,57,0,[0.85,0.52,0.3]);g.cyl(0.03,0.42,5,STEEL,0.27,0,0.42,H0,0,0);return {h,t,g}};
// Churchill AVRE: Churchill III/IV hull and turret, the short fat 290mm Petard spigot mortar in place of the gun, bracket arms on the nose for
// the engineer kit (fascines, small box girder bridge), the demolition bombs' stowage box on the side
MK.avre=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const {L,W,hh,dk,y,tp,hw}=churchillHull(h,v,c,1);churchill3Tur(t,v,c,dk);
 for(const s of[-1,1]){const x=s*(hw/2-0.25);h.box(0.12,0.9,0.14,STEEL,x,tp-0.05,L*0.42+0.12,-0.35,0,0);h.cyl(0.08,0.2,8,STEEL,x,tp+0.38,L*0.42+0.28,0,0,H0)} // nose bracket arms and their eyes
 h.box(0.9,0.4,0.5,dk,-(W/2+0.06),tp-0.15,-L*0.32);for(let k=0;k<3;k++)fq(h,0.22,0.22,shade(c,0.6),-(W/2+0.06)+(k-1)*0.27,tp-0.15,-L*0.32+0.26); // Petard bomb lockers
 g.box(0.78,0.56,0.34,c,0,0,0.12);g.box(0.6,0.42,0.2,dk,0,0,0.36); // mantlet and the mortar's housing
 g.cyl(0.19,0.85,14,dk,0,0,0.85,H0,0,0,0.2);g.cyl(0.235,0.1,14,STEEL,0,0,1.2,H0,0,0);g.cyl(0.15,0.02,12,GLASS,0,0,1.255,H0,0,0); // stubby Petard tube, reinforcing ring, bore
 g.box(0.08,0.08,0.5,STEEL,0,-0.24,0.7);g.cyl(0.03,0.36,5,STEEL,0.3,0.02,0.4,H0,0,0);return {h,t,g}}; // loading arm, coax Besa
// Bishop: Valentine hull (two three-wheel bogies a side, a big wheel at each end, three return rollers) carrying a tall boxy fixed
// superstructure with the 25-pounder poking out of the front plate; doors at the back
MK.bishop=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.5,tp=0.55+hh,hw=W-2*tw+0.1,wc=shade(c,0.8);
 tracks(h,L,W,tw,0,6,0.22,{returns:3});
 for(const s of[-1,1]){const x=s*(W/2-tw/2);for(const z of[-L*0.36,L*0.36]){h.cyl(0.31,tw*0.84,14,RUB,x,0.31,z,0,0,H0);h.cyl(0.24,tw*0.84+0.04,10,wc,x,0.31,z,0,0,H0)} // the big end wheel of each bogie
  for(const z of[-L*0.18,L*0.18])h.box(0.18,0.24,0.9,STEEL,x,0.42,z)} // bogie frames
 h.box(hw,hh,L*0.78,c,0,y+hh/2,-L*0.06); // hull
 h.box(W-0.06,0.36,L*0.62,c,0,tp-0.18,-L*0.1);h.wedge(W-0.12,0.36,0.5,c,0,tp-0.18,L*0.21+0.25); // panniers over the tracks
 h.wedge(hw,hh*0.6,L*0.18,c,0,y+hh*0.7,L*0.39);h.box(hw,hh*0.5,0.36,c,0,y+hh*0.25,L*0.4,-0.6,0,0); // pointed Valentine nose
 for(const s of[-1,1]){h.box(tw+0.1,0.04,L*0.9,dk,s*(W/2-tw/2),0.68,-L*0.02);lamp(h,s*(W/2-0.3),tp-0.05,L*0.33,1)}
 h.box(hw-0.2,0.07,L*0.3,dk,0,tp+0.035,-L*0.32);for(let i=0;i<4;i++)h.box(hw-0.45,0.03,0.07,STEEL,0,tp+0.08,-L*0.22-i*0.2);h.box(1.1,0.26,0.24,dk,0,y+hh*0.5,-L*0.47); // engine deck, exhaust
 h.box(0.9,0.32,0.4,WOOD,0,tp+0.16,-L*0.43);h.cyl(0.12,0.9,6,0x6f6a4c,0,tp+0.12,-L*0.33,0,0,H0); // kit on the deck
 const tw2=v.tur.w,th=v.tur.h,tl=v.tur.l;
 t.box(tw2,th,tl,c,0,th/2,0);t.box(tw2+0.02,0.06,tl+0.02,dk,0,th+0.03,0);t.box(tw2*0.5,0.05,tl*0.4,dk,0,th+0.085,-0.2); // the box, its roof, roof hatch
 t.box(tw2*0.94,th*0.92,0.08,c,0,th*0.5,tl/2+0.02);for(const s of[-1,1])fq(t,0.2,0.05,GLASS,s*0.55,th*0.8,tl/2+0.065); // front plate, vision slits
 for(const s of[-1,1]){sq(t,s,th*0.8,0.04,dk,s*(tw2/2+0.003),th*0.5,0);t.box(0.12,0.45,1.0,0x6d6747,s*(tw2/2+0.07),th*0.35,-0.15)} // side seams, stowage
 for(const s of[-1,1]){t.quad(tw2*0.42,th*0.86,dk,s*tw2*0.23,th*0.47,-tl/2-0.005,-H,0,0);t.quad(0.06,0.06,STEEL,s*0.1,th*0.5,-tl/2-0.01,-H,0,0)} // rear doors, handles
 t.box(tw2*0.9,0.12,0.12,dk,0,th*0.93,-tl/2-0.04);t.cyl(0.012,1.6,4,STEEL,0.7,th+0.8,-0.7);
 gunParts(g,v,c,v.gunL,88,0,[0.62,0.62,0.22]);g.box(0.22,0.2,1.1,dk,0,-0.18,0.65);return {h,t,g}}; // 25-pounder, cradle and recuperator under it
// ---------- Soviet (Kursk, Stalingrad, Kharkov). Original low-poly work from public references of the real vehicles. ----------
// a point on a sloped plate from (z0,y0) to (z1,y1), f = 0..1 up the plate; th = the plate's lean back from vertical (for rx = -th)
function onPlate(z0,y0,z1,y1,f){return {z:z0+(z1-z0)*f,y:y0+(y1-y0)*f,th:Math.atan2(Math.abs(z1-z0),Math.abs(y1-y0))}}
// welded hull with sloped side sponsons: inner hull as a side profile, the sponsons as a frustum narrowing upward
function sovHull(h,prof,hw,W,y0,tp,zf0,zf1,zr0,zr1,c){prism(h,prof,hw/2,c);
 frustum(h,[[-W/2,zr0],[W/2,zr0],[W/2,zf0],[-W/2,zf0]],y0,[[-(W/2-0.3),zr1],[W/2-0.3,zr1],[W/2-0.3,zf1],[-(W/2-0.3),zf1]],tp,c)}
// T-34/76 (1943, hexagonal turret): 60-degree glacis with the driver's hatch and the hull MG ball, sloped side sponsons, five big
// Christie road wheels, no return rollers, the 'Mickey Mouse' twin roof hatches, fuel tanks on the hull sides, exhausts on the rear
MK.t34=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.55,tp=y+hh,hw=W-2*tw+0.2;
 tracks(h,L,W,tw,0,5,0.41,{});
 const nz=L/2,gz=L/2-1.35;sovHull(h,[[nz,0.66],[gz,tp],[-L/2+0.55,tp],[-L/2,0.92],[-L/2+0.16,0.5],[nz-0.3,0.5]],hw,W,0.98,tp,nz-0.55,gz,-L/2+0.2,-L/2+0.55,c);
 const P=f=>onPlate(nz,0.66,gz,tp,f);{const p=P(0.55);h.box(0.6,0.5,0.1,dk,-0.42,p.y,p.z+0.03,-p.th,0,0);scope(h,dk,-0.55,p.y+0.12,p.z+0.1);scope(h,dk,-0.3,p.y+0.12,p.z+0.1)} // driver's hatch, periscopes
 {const p=P(0.5);h.ell(dk,0.55,p.y,p.z+0.05,0.17,0.17,0.12);h.cyl(0.03,0.35,5,STEEL,0.55,p.y,p.z+0.25,H,0,0)} // hull MG ball, DT barrel
 {const p=P(0.12);for(const s of[-1,1])h.box(0.16,0.12,0.12,STEEL,s*0.9,p.y,p.z+0.04)}lamp(h,-0.85,tp-0.25,gz+0.6,0); // tow hooks, headlight
 for(const s of[-1,1]){h.box(tw+0.08,0.04,L*0.9,dk,s*(W/2-tw/2+0.02),0.98,0); // track guards
  for(const z of[-0.55,-1.45])h.cyl(0.2,0.75,10,shade(c,0.9),s*(W/2-0.12),tp-0.12,z,H,0,0); // external fuel tanks on the sponsons
  h.cyl(0.07,0.3,6,DK2,s*0.55,0.95,-L/2-0.05,H,0,0);h.box(0.04,0.04,1.8,STEEL,s*(W/2-0.38),tp+0.03,-0.3)} // exhausts, grab rails
 h.box(hw-0.3,0.07,L*0.34,dk,0,tp+0.035,-L*0.26);for(let i=0;i<5;i++)h.box(hw-0.7,0.03,0.07,STEEL,0,tp+0.08,-L*0.15-i*0.22);h.box(1.2,0.06,0.55,dk,0,tp+0.04,-L*0.44); // engine deck, louvres, transmission hatch
 for(let i=0;i<4;i++){const p=P(0.08+i*0.085);h.box(0.62,0.05,0.2,TRK,0.3,p.y+Math.sin(p.th)*0.03,p.z+Math.cos(p.th)*0.03,H-p.th,0,0)} // spare track links on the glacis
 // hexagonal turret, sides sloped in, slight overhang at the back
 const w=v.tur.w,th=v.tur.h,l=v.tur.l,hx=[[-0.3,0.5],[0.3,0.5],[0.5,0.12],[0.42,-0.5],[-0.42,-0.5],[-0.5,0.12]];
 t.loft([1,0.84].map((f,k)=>hx.map(q=>[q[0]*w*f,k*th,q[1]*l*(k?0.9:1)])),c,1);t.box(w*0.7,0.05,l*0.6,dk,0,th+0.02,-0.05);
 for(const s of[-1,1]){t.cyl(0.27,0.1,10,dk,s*0.36,th+0.05,-0.25);t.cyl(0.25,0.04,10,c,s*0.36,th+0.11,-0.25);t.box(0.1,0.06,0.04,STEEL,s*0.36,th+0.15,-0.08)} // twin round hatches with handles
 scope(t,dk,-0.55,th+0.06,0.3);scope(t,dk,0.55,th+0.06,0.3);for(const s of[-1,1])t.box(0.1,0.1,0.06,STEEL,s*w*0.46,th*0.5,0.1,0,s*0.5,0); // periscopes, pistol ports
 t.box(0.9,0.1,0.08,STEEL,0,th*0.55,-l*0.47);t.cyl(0.012,1.5,4,STEEL,0.6,th+0.75,-0.55); // rear grab rail, antenna
 // 76.2 mm F-34: cast mantlet with the gun's armoured sleeve
 gunParts(g,v,c,v.gunL,76,0,[0.72,0.5,0.32]);g.box(0.85,0.32,0.18,c,0,0.02,-0.02);g.cyl(0.11,0.55,8,c,0,0,0.5,H,0,0,0.12);return {h,t,g}};
// IS-1 (1943): long hull with a stepped cast nose, six small road wheels and three return rollers a side, wide track guards,
// rounded cast turret with the commander's cupola on the left rear, the long 85 mm D-5T in a narrow cast mantlet
MK.is1=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.55,tp=y+hh,hw=W-2*tw+0.2;
 tracks(h,L,W,tw,0,6,0.33,{returns:3});
 const nz=L/2;prism(h,[[nz,0.7],[nz-0.25,1.05],[nz-0.7,tp-0.12],[nz-1.0,tp],[-L/2+0.4,tp],[-L/2,tp-0.35],[-L/2+0.05,0.5],[nz-0.35,0.48]],hw/2,c); // stepped nose: lower plate, cast step, upper plate
 h.box(W-0.06,0.4,L*0.74,c,0,tp-0.2,-L*0.1);h.wedge(W-0.1,0.4,0.6,c,0,tp-0.2,L*0.27+0.3); // hull over the tracks
 h.box(0.7,0.22,0.25,dk,-0.45,tp-0.1,nz-0.82);fq(h,0.24,0.05,GLASS,-0.45,tp-0.08,nz-0.69); // driver's visor block
 for(const s of[-1,1]){h.box(tw+0.12,0.04,L*0.94,dk,s*(W/2-tw/2+0.02),0.95,0);h.box(0.55,0.3,0.4,dk,s*(W/2-0.35),tp+0.15,-L*0.4);h.box(0.04,0.04,2.0,STEEL,s*(W/2-0.25),tp+0.03,-0.5); // guards, rear boxes, rails
  for(const z of[-0.9,-1.8])h.cyl(0.18,0.7,10,shade(c,0.9),s*(W/2-0.12),tp+0.17,z,H,0,0)} // fuel tanks on the guards
 h.box(hw-0.2,0.07,L*0.36,dk,0,tp+0.035,-L*0.27);for(let i=0;i<6;i++)h.box(hw-0.6,0.03,0.07,STEEL,0,tp+0.08,-L*0.14-i*0.22); // engine deck
 for(const s of[-1,1])h.cyl(0.08,0.3,6,DK2,s*0.6,tp-0.2,-L/2-0.05,H,0,0);lamp(h,-0.9,tp+0.02,nz-1.05,1);
 // rounded cast turret: superellipse rings narrowing to a flattish roof, longer at the back
 const w=v.tur.w,th=v.tur.h,l=v.tur.l;t.loft([[0,1,1],[th*0.55,0.97,0.96],[th*0.88,0.86,0.84],[th,0.7,0.66]].map(([yy,a,b])=>sring(18,w/2*a,l/2*0.82*b,2.3,(x,z)=>[x,yy,z],l/2*1.05*b)),c);
 t.cyl(0.32,0.28,10,c,-0.42,th+0.08,-0.45);vports(t,6,0.32,-0.42,th+0.15,-0.45);t.cyl(0.3,0.06,10,dk,-0.42,th+0.25,-0.45); // commander's cupola
 t.cyl(0.26,0.05,9,dk,0.45,th-0.01,-0.3);scope(t,dk,0.45,th+0.05,0.15);t.box(0.36,0.12,0.12,dk,0,th*0.6,-l*0.52);t.cyl(0.012,1.6,4,STEEL,0.6,th+0.8,-0.7); // loader's hatch, periscope, rear MG port, antenna
 gunParts(g,v,c,v.gunL,85,0,[0.7,0.6,0.42,1]);g.cyl(0.12,0.6,8,c,0,0,0.6,H,0,0,0.13);return {h,t,g}};
// T-70 (1942): small light tank, angled faceted hull with a sharp nose, five small road wheels and three return rollers a side,
// welded faceted one-man turret offset to the left (v.tur.x), the 45 mm 20-K
MK.t70=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.5,tp=0.55+hh,hw=W-2*tw+0.1;
 tracks(h,L,W,tw,0,5,0.27,{returns:3});
 const nz=L/2;prism(h,[[nz,0.72],[nz-0.75,tp],[-L/2+0.3,tp],[-L/2,tp-0.3],[-L/2+0.1,0.42],[nz-0.45,0.4]],hw/2,c); // sharp nose: upper and lower glacis
 frustum(h,[[-W/2+0.05,-L/2+0.25],[W/2-0.05,-L/2+0.25],[W/2-0.05,nz-0.85],[-W/2+0.05,nz-0.85]],0.82,[[-(W/2-0.25),-L/2+0.4],[W/2-0.25,-L/2+0.4],[W/2-0.25,nz-0.95],[-(W/2-0.25),nz-0.95]],tp,c); // angled upper sides
 {const p=onPlate(nz,0.72,nz-0.75,tp,0.6);h.box(0.5,0.35,0.08,dk,0.35,p.y,p.z+0.02,-p.th,0,0);fq(h,0.18,0.04,GLASS,0.35,p.y+0.08,p.z+0.07)} // driver's hatch (right)
 for(const s of[-1,1]){h.box(tw+0.1,0.035,L*0.92,dk,s*(W/2-tw/2+0.02),0.72,0);h.cyl(0.06,0.25,6,DK2,s*0.4,tp-0.15,-L/2-0.05,H,0,0)}
 h.box(hw-0.3,0.06,L*0.36,dk,0,tp+0.03,-L*0.26);for(let i=0;i<4;i++)h.box(hw-0.6,0.03,0.06,STEEL,0,tp+0.07,-L*0.16-i*0.18);lamp(h,-0.6,tp+0.02,nz-0.8,1);
 // turret: eight-sided, sloped in, a cast hatch with a periscope on the roof
 const w=v.tur.w,th=v.tur.h,l=v.tur.l,oc=[[-0.28,0.5],[0.28,0.5],[0.5,0.25],[0.5,-0.3],[0.3,-0.5],[-0.3,-0.5],[-0.5,-0.3],[-0.5,0.25]];
 t.loft([1,0.78].map((f,k)=>oc.map(q=>[q[0]*w*f,k*th,q[1]*l*f])),c,1);t.cyl(0.28,0.08,10,dk,0,th+0.03,-0.15);scope(t,dk,0.1,th+0.1,0.05);t.cyl(0.01,1.2,4,STEEL,-0.4,th+0.6,-0.5);
 gunParts(g,v,c,v.gunL,45,0,[0.5,0.38,0.22]);g.cyl(0.025,0.3,5,STEEL,0.2,0.02,0.32,H,0,0);return {h,t,g}}; // coax DT
// Japanese tanks (Iwo Jima). Type 95 Ha-Go: riveted, four road wheels in two bogies, bulged hull sides, a small round turret left of the middle
const slab=(b,L,r,n)=>{for(const s of[-1,1])for(let i=0;i<n;i++)b.quad(0.035,0.035,STEEL,s*r[0],r[1],-L/2+(i+0.5)*L/n,0,0,-s*H)}; // a row of rivets along the side
function jbell(h,W,tw,L,y,k){for(const s of[-1,1]){h.cyl(0.07,L*0.34,6,STEEL,s*(W/2-0.05),y+0.36,0,H,0,0);for(const z of k)h.box(0.09,0.1,0.62,shade(CUR,0.8),s*(W/2-0.02),y+0.16,z)}} // bell-crank arms and the long spring tube on the hull side
MK.hago=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.5,tp=0.55+hh,hw=W-2*tw+0.06,nz=L/2;
 tracks(h,L,W,tw,0,4,0.28,{returns:2});jbell(h,W,tw,L,0.12,[-0.85,0.85]);
 prism(h,[[nz-0.12,0.78],[nz-0.7,1.0],[nz-1.15,1.02],[nz-1.35,tp],[-0.55,tp],[-L/2+0.35,tp-0.22],[-L/2+0.1,0.85],[-L/2+0.2,0.42],[nz-0.45,0.4]],hw/2,c);
 frustum(h,[[-W/2+0.06,-0.95],[W/2-0.06,-0.95],[W/2-0.06,0.55],[-W/2+0.06,0.55]],0.84,[[-hw/2+0.06,-0.85],[hw/2-0.06,-0.85],[hw/2-0.06,0.5],[-hw/2+0.06,0.5]],tp-0.02,c); // the bulged fighting compartment over the tracks
 for(const s of[-1,1]){h.box(tw+0.12,0.03,L*0.94,dk,s*(W/2-tw/2),0.78,0);h.box(0.1,0.13,0.62,DK2,s*(W/2-0.1),0.95,-L*0.36)} // guards, exhaust
 h.box(0.62,0.32,0.16,c,-0.36,1.18,nz-1.2);fq(h,0.3,0.04,GLASS,-0.36,1.22,nz-1.115);h.cyl(0.09,0.1,8,dk,0.38,1.16,nz-1.2,H,0,0);h.cyl(0.026,0.42,5,DK2,0.38,1.16,nz-0.98,H,0,0); // driver's hood, hull MG
 lamp(h,0,1.05,nz-0.55,1);slab(h,2.6,[hw/2+0.01,tp-0.06],11);h.box(hw-0.3,0.05,0.9,dk,0,tp-0.1,-L*0.32,0.18,0,0);
 const w=v.tur.w,th=v.tur.h;t.cyl(w/2,th,12,c,0,th/2,0,0,0,0,w/2*0.84);t.cyl(0.29,0.16,10,dk,-0.12,th+0.07,-0.16);t.box(0.3,0.03,0.34,dk,-0.12,th+0.17,-0.16);t.cyl(0.025,0.42,5,DK2,-0.38,0.3,-0.62,H,0.6,0); // cupola, the MG in the turret's rear
 gunParts(g,v,c,v.gunL,37,0,[0.36,0.32,0.18]);return {h,t,g}};
// Type 97 Chi-Ha and its later 47 mm version: six road wheels, sloped riveted hull; early turret with the horseshoe aerial, later one long and flat-sided
function chihaHull(h,v,c){const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),tp=0.55+hh,hw=W-2*tw+0.06,nz=L/2;
 tracks(h,L,W,tw,0,6,0.26,{returns:3});jbell(h,W,tw,L,0.1,[-1.15,0,1.15]);
 prism(h,[[nz-0.1,0.76],[nz-0.95,1.02],[nz-1.4,1.05],[nz-1.62,tp],[-0.75,tp],[-L/2+0.55,tp-0.16],[-L/2+0.1,0.95],[-L/2+0.2,0.42],[nz-0.5,0.4]],hw/2,c);
 frustum(h,[[-W/2+0.08,-1.15],[W/2-0.08,-1.15],[W/2-0.08,0.95],[-W/2+0.08,0.95]],0.86,[[-hw/2+0.02,-1.05],[hw/2-0.02,-1.05],[hw/2-0.02,0.9],[-hw/2+0.02,0.9]],tp-0.03,c);
 for(const s of[-1,1]){h.box(tw+0.12,0.03,L*0.95,dk,s*(W/2-tw/2),0.8,0);h.cyl(0.09,0.85,8,DK2,s*(W/2-0.16),0.98,-L*0.33,H,0,0);h.box(0.2,0.2,0.55,dk,s*(W/2-0.2),0.93,L*0.24)} // guards, silencers, boxes
 h.box(0.6,0.34,0.14,c,0.4,1.24,nz-1.5);fq(h,0.3,0.045,GLASS,0.4,1.28,nz-1.425);h.cyl(0.13,0.12,10,dk,-0.42,1.22,nz-1.5,H,0,0);h.cyl(0.028,0.46,5,DK2,-0.42,1.22,nz-1.26,H,0,0); // driver's visor, hull MG
 lamp(h,0,1.08,nz-0.85,1);slab(h,3.4,[hw/2+0.01,tp-0.07],14);for(let i=0;i<4;i++)h.box(hw-0.5,0.03,0.07,STEEL,0,tp+0.0-i*0.03,-L*0.2-i*0.2);h.box(hw-0.25,0.04,1.1,dk,0,tp-0.08,-L*0.29,0.1,0,0)}
MK.chiha=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();chihaHull(h,v,c);const w=v.tur.w,th=v.tur.h,dk=shade(c,0.75);
 t.cyl(w/2,th,14,c,0,th/2,0,0,0,0,w/2*0.86);t.box(w*0.6,th*0.72,0.36,c,0,th*0.42,-w/2+0.02);t.cyl(0.31,0.2,10,dk,0.2,th+0.09,-0.2);t.box(0.36,0.03,0.36,dk,0.2,th+0.2,-0.2);scope(t,dk,-0.3,th+0.05,0.28);
 const RA=w/2+0.02;for(let i=0;i<13;i++){const a=-2.45+i*4.9/12;t.box(0.045,0.045,RA*0.43,STEEL,Math.sin(a)*RA,th+0.2,Math.cos(a)*RA,0,a+H,0);if(i%3===0)t.box(0.035,0.28,0.035,STEEL,Math.sin(a)*RA,th+0.08,Math.cos(a)*RA)} // the horseshoe aerial round the turret
 t.cyl(0.026,0.44,5,DK2,0.18,0.32,-w/2-0.3,H,0,0);gunParts(g,v,c,v.gunL,57,0,[0.46,0.4,0.24]);return {h,t,g}};
MK.shinhoto=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();chihaHull(h,v,c);const w=v.tur.w,th=v.tur.h,l=v.tur.l,dk=shade(c,0.75);
 const oc=[[-0.27,0.4],[0.27,0.4],[0.46,0.16],[0.5,-0.16],[0.4,-0.6],[-0.4,-0.6],[-0.5,-0.16],[-0.46,0.16]];t.loft([1,0.88].map((f,k)=>oc.map(q=>[q[0]*w*f,k*th,q[1]*l*(k?0.96:1)])),c,1);
 t.cyl(0.32,0.17,10,dk,0.32,th+0.07,-0.25);t.box(0.36,0.03,0.38,dk,0.32,th+0.17,-0.25);t.box(0.44,0.04,0.5,dk,-0.34,th+0.02,-0.3);scope(t,dk,-0.32,th+0.05,0.32);t.cyl(0.01,1.5,4,STEEL,-0.5,th+0.75,-1.0);
 for(const s of[-1,1])for(let i=0;i<6;i++)t.quad(0.04,0.04,STEEL,s*(w*0.475),th*0.5,-0.2-i*0.16,0,0,-s*H);t.cyl(0.026,0.42,5,DK2,-0.3,0.34,-l*0.6-0.12,H,0,0); // rivets, rear MG
 gunParts(g,v,c,v.gunL,47,0,[0.52,0.4,0.24]);return {h,t,g}};
// The Marines' M4A3: welded hull, and the flamethrower version with a thick tube in place of the 75
MK.m4a3=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();shermanHull(h,v,c,0,0);shermanTur(t,v,c,0);gunParts(g,v,c,v.gunL,75,0,[1.16,0.62,0.42,1]);pacKit(h,t,v,c);return {h,t,g}};
MK.m4fl=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();shermanHull(h,v,c,0,0);shermanTur(t,v,c,0);gunParts(g,v,c,v.gunL,105,0,[1.16,0.62,0.42,1]);g.cyl(0.13,0.12,10,DK2,0,0,v.gunL+0.2,H,0,0);pacKit(h,t,v,c);return {h,t,g}};
// what the Marine tank battalions added: planks on the hull sides against magnetic charges, and the tall wading stacks at the back
function pacKit(h,t,v,c){const L=v.dim.L,W=v.dim.W,tp=0.55+v.dim.H-0.75,WD=0x6b5a3e;for(const s of[-1,1]){for(let i=0;i<3;i++)h.box(0.05,0.2,L*0.62,i%2?WD:0x5f5038,s*(W/2+0.035),tp-0.62+i*0.21,-0.1);h.box(0.07,0.66,0.07,0x4c4030,s*(W/2+0.05),tp-0.4,L*0.12);h.box(0.07,0.66,0.07,0x4c4030,s*(W/2+0.05),tp-0.4,-L*0.24)}
 h.box(W*0.52,0.75,0.5,c,0,tp+0.32,-L/2+0.42);h.box(W*0.46,0.06,0.44,DK2,0,tp+0.7,-L/2+0.42)}
// BA-10 (1938): six-wheel (6x4) armoured car on a truck chassis: armoured bonnet over the front engine, sloped visor plates, the crew
// box at the back with a small cylindrical turret and bustle (45 mm 20-K), spare wheels on the hull sides, mudguards over every wheel
MK.ba10=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.75,dk=shade(c,0.75),tp=0.55+hh,wc=shade(c,0.8);
 const WZ=[L*0.3,-L*0.16,-L*0.36];for(const s of[-1,1])for(const z of WZ){const x=s*(W/2-0.18);h.cyl(0.47,0.3,14,RUB,x,0.47,z,0,0,H0);h.cyl(0.25,0.32,8,wc,x,0.47,z,0,0,H0);h.cyl(0.08,0.34,6,STEEL,x,0.47,z,0,0,H0)}
 const nz=L/2;prism(h,[[nz,0.85],[nz,1.2],[nz-0.25,1.32],[nz-1.35,1.38],[nz-1.85,tp],[-L/2+0.25,tp],[-L/2,tp-0.3],[-L/2,0.8],[nz-0.05,0.72]],(W-0.55)/2,c); // bonnet, visor slope, crew box
 for(let i=0;i<5;i++)fq(h,0.08,0.3,DK2,-0.36+i*0.18,1.02,nz+0.005); // radiator louvres
 {const p=onPlate(nz-1.35,1.38,nz-1.85,tp,0.5);for(const s of[-1,1]){h.box(0.5,0.3,0.06,dk,s*0.38,p.y,p.z+0.02,-p.th,0,0);fq(h,0.2,0.04,GLASS,s*0.38,p.y+0.04,p.z+0.06)}} // driver's and gunner's visors
 for(const s of[-1,1]){for(const z of WZ)h.box(0.42,0.05,1.05,dk,s*(W/2-0.18),1.0,z,z>0?0:0,0,0); // mudguards
  h.cyl(0.42,0.24,12,RUB,s*(W/2+0.05),0.85,-L*0.02,0,0,H0);h.cyl(0.2,0.26,8,wc,s*(W/2+0.05),0.85,-L*0.02,0,0,H0); // spare wheel on the side
  lamp(h,s*0.55,1.3,nz-0.1,1);h.box(0.05,0.5,0.9,dk,s*((W-0.55)/2+0.03),tp-0.35,-L*0.2)} // headlights, side door
 h.box(0.24,0.14,0.28,dk,0,tp+0.07,-L*0.44);
 const w=v.tur.w,th=v.tur.h,l=v.tur.l;t.cyl(w/2,th,12,c,0,th/2,0.05,0,0,0,w/2*0.95);t.box(w*0.62,th*0.78,0.5,c,0,th*0.42,-l/2+0.05); // round turret, rear bustle
 t.cyl(0.26,0.05,9,dk,-0.18,th+0.02,-0.05);scope(t,dk,0.3,th+0.04,0.25);t.cyl(0.01,1.4,4,STEEL,0.45,th+0.7,-0.5);
 gunParts(g,v,c,v.gunL,45,0,[0.46,0.36,0.2]);g.cyl(0.025,0.28,5,STEEL,0.2,0.02,0.3,H,0,0);return {h,t,g}};
// KV-2 (1940): KV-1 hull (flat plates, six small road wheels and three return rollers a side, wide guards), the huge slab-sided
// turret with its sloped front plate, rear door and roof hatch, and the stubby 152 mm M-10T howitzer with its big recoil housing
MK.kv2=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,dk=shade(c,0.75),y=0.55,tp=y+hh,hw=W-2*tw+0.2;
 tracks(h,L,W,tw,0,6,0.31,{returns:3});
 const nz=L/2;prism(h,[[nz,0.75],[nz-0.6,tp],[-L/2+0.35,tp],[-L/2,tp-0.35],[-L/2+0.05,0.5],[nz-0.3,0.5]],hw/2,c);
 h.box(W-0.06,0.42,L*0.78,c,0,tp-0.21,-L*0.08);h.wedge(W-0.1,0.42,0.5,c,0,tp-0.21,L*0.31+0.25); // hull over the tracks
 for(const s of[-1,1]){h.box(tw+0.14,0.04,L*0.95,dk,s*(W/2-tw/2+0.03),0.98,0);h.box(0.5,0.32,0.55,dk,s*(W/2-0.33),tp+0.16,-L*0.25);h.cyl(0.08,0.3,6,DK2,s*0.6,tp-0.25,-L/2-0.05,H,0,0)} // guards, boxes, exhausts
 h.ell(dk,0.6,tp-0.25,nz-0.35,0.15,0.15,0.1);h.box(0.5,0.2,0.18,dk,-0.4,tp-0.12,nz-0.6);fq(h,0.22,0.04,GLASS,-0.4,tp-0.1,nz-0.5); // MG ball, driver's visor
 h.box(hw-0.2,0.07,L*0.34,dk,0,tp+0.035,-L*0.28);for(let i=0;i<6;i++)h.box(hw-0.6,0.03,0.07,STEEL,0,tp+0.08,-L*0.15-i*0.22);lamp(h,-0.95,tp+0.02,nz-0.7,1);
 // the giant box: vertical sides, front plate leaning back a little, rear door, roof hatch and periscopes, bolt lines
 const w=v.tur.w,th=v.tur.h,l=v.tur.l;t.box(w,th,l*0.92,c,0,th/2,-l*0.04);t.wedge(w,th,0.35,c,0,th/2,l*0.42+0.05);t.box(w+0.02,0.07,l*0.95,dk,0,th+0.035,-0.05);
 for(const s of[-1,1]){sq(t,s,th*0.9,0.04,dk,s*(w/2+0.003),th*0.5,0.25);for(const yy of[0.25,0.75])for(const zz of[-0.9,-0.3,0.3,0.9])fq(t,0.05,0.05,STEEL,s*(w/2+0.01),th*yy,zz)} // seams, bolts
 t.quad(0.75,1.0,dk,0,th*0.48,-l/2-0.005,-H,0,0);t.quad(0.06,0.06,STEEL,0.25,th*0.5,-l/2-0.01,-H,0,0);t.box(0.3,0.2,0.1,dk,0,th*0.85,-l/2-0.05); // rear door, handle, rear MG port
 t.cyl(0.34,0.07,10,dk,0.3,th+0.06,-0.35);scope(t,dk,-0.5,th+0.1,0.4);scope(t,dk,0.6,th+0.1,0.5);t.cyl(0.012,1.6,4,STEEL,-0.8,th+0.8,-0.9);
 gunParts(g,v,c,v.gunL,152,0,[0.95,0.85,0.4]);g.box(0.6,0.5,0.9,c,0,-0.05,0.5);g.cyl(0.2,0.9,10,dk,0,0.32,0.75,H,0,0); // mantlet, recoil housing, recuperator over the barrel
 return {h,t,g}};
DT.firefly=p=>shermanDet(p,VEH.firefly,0);
// ---------- HLL Vietnam light armour (Dec 28): PT-76, M113 / M113 ACAV, BTR-50, BTR-60. Original low-poly work from public references. ----------
// PT-76 (NVA): flat boat hull with a sharp prow, six road wheels and no return rollers, water-jet outlets on the rear plate,
// low truncated-cone turret set well forward, long 76 mm D-56T with the slotted muzzle brake and bore evacuator.
MK.pt76=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,y=0.55,tp=y+hh,dk=shade(c,0.75);
 tracks(h,L,W,tw,0,6,0.33,{});
 h.box(W-0.06,hh*0.7,L*0.72,c,0,tp-hh*0.35,-L*0.1);                               // flat-sided hull over the tracks
 h.box(W-2*tw+0.2,0.5,L*0.8,c,0,0.72,-L*0.04);                                    // lower hull
 h.wedge(W-0.06,hh*0.7,L*0.2,c,0,tp-hh*0.35,L*0.36);                               // long sloped upper glacis
 h.wedge(W-0.4,hh*0.55,L*0.12,dk,0,y+hh*0.12,L*0.44,0,0,Math.PI);                  // undercut lower bow (boat prow)
 h.box(0.9,0.06,0.5,dk,0,tp-hh*0.12,L*0.36,0.7,0,0);                               // trim vane folded on the glacis
 h.box(W-0.2,hh*0.7,0.08,dk,0,tp-hh*0.35,-L*0.46);for(const s of[-1,1])h.cyl(0.2,0.1,10,STEEL,s*0.6,y+hh*0.35,-L*0.465,H,0,0); // rear plate, water-jet outlets
 h.box(W-0.5,0.06,L*0.3,dk,0,tp+0.03,-L*0.28);for(let i=0;i<5;i++)h.box(W-0.8,0.03,0.06,STEEL,0,tp+0.07,-L*0.17-i*0.2); // engine deck louvres
 h.cyl(0.26,0.05,8,dk,-0.45,tp+0.02,L*0.28);scope(h,dk,-0.45,tp+0.07,L*0.31);lamp(h,0.9,tp-0.05,L*0.3,0);
 for(const s of[-1,1]){h.box(0.06,0.06,L*0.6,STEEL,s*(W/2-0.05),tp-0.06,-L*0.1);h.cyl(0.13,0.8,7,dk,s*(W/2-0.3),tp+0.1,-L*0.42,H,0,0)} // grab rails, rear drums
 const w=v.tur.w,th=v.tur.h,l=v.tur.l;t.add(cylG(16,0.78),c,0,th/2,0,0,0,0,w/2,th,l/2);t.cyl(0.36,0.05,10,dk,0,th+0.02,0);
 t.cyl(0.3,0.14,10,c,0.35,th+0.07,-0.3);t.cyl(0.28,0.04,10,dk,0.35,th+0.15,-0.3);vports(t,6,0.3,0.35,th+0.07,-0.3);scope(t,dk,-0.35,th+0.04,0.35);
 t.box(0.3,0.22,0.2,OD_DK,-0.5,th+0.1,0.45);fq(t,0.22,0.16,LENS,-0.5,th+0.1,0.555);t.cyl(0.02,1.8,4,STEEL,-0.6,th+0.9,-0.6);
 gunParts(g,v,c,v.gunL,76,2,[0.6,0.45,0.32]);g.cyl(0.11,0.45,8,dk,0,0,v.gunL*0.55,H,0,0);return {h,t,g}};
// M113: flat-sided aluminium box with a sloped bow plate, five road wheels and no return rollers, big rear ramp with a door, driver's hatch
// front left, louvred engine grille front right, cargo hatch on the roof, commander's cupola with the .50 cal M2 (turret pivot = cupola).
function m113(v,c,acav){const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,y=0.55,tp=y+hh,dk=shade(c,0.75),lt=shade(c,1.12);
 tracks(h,L,W,tw,0,5,0.3,{});
 h.box(W-0.06,hh*0.62,L*0.74,c,0,tp-hh*0.31,-L*0.12);                             // box hull over the tracks
 h.box(W-2*tw+0.2,0.5,L*0.86,c,0,0.72,-L*0.04);                                    // lower hull between the tracks
 h.wedge(W-0.06,hh*0.62,L*0.16,c,0,tp-hh*0.31,L*0.33);                              // sloped upper bow plate
 h.box(W-0.2,hh*0.42,0.14,c,0,y+hh*0.2,L*0.44,-0.5,0,0);                            // lower bow plate
 h.box(W-0.12,0.05,L*0.74,lt,0,tp+0.01,-L*0.12);                                   // roof
 h.box(W-0.4,hh*0.9,0.1,dk,0,y+hh*0.48,-L*0.5);h.box(1.0,hh*0.6,0.04,shade(c,0.62),0.3,y+hh*0.45,-L*0.5-0.06); // rear ramp, troop door
 for(const s of[-1,1]){h.box(0.2,0.14,0.06,RED,s*(W/2-0.35),tp-0.3,-L*0.5-0.05);h.box(0.12,0.08,0.06,STEEL,s*0.9,y+0.15,-L*0.5-0.05)} // tail lights, tow eyes
 h.box(0.9,0.04,0.9,dk,-0.2,tp+0.05,-L*0.26);                                         // cargo hatch
 h.box(0.9,0.05,0.7,STEEL,0.6,tp-0.05,L*0.33,0.55,0,0);for(let i=0;i<4;i++)h.box(0.8,0.02,0.04,DK2,0.6,tp-0.02-i*0.09,L*0.31+i*0.13,0.55,0,0); // engine grille on the bow
 h.cyl(0.3,0.08,8,dk,-0.65,tp+0.04,L*0.22);for(const s of[-1,0,1])scope(h,dk,-0.65+s*0.18,tp+0.1,L*0.22+0.26); // driver's hatch and periscopes
 for(const s of[-1,1])lamp(h,s*(W/2-0.35),tp-0.15,L*0.42,1);if(A.allies!=='AUS'&&v.nat!=='AUS'){star(h,-(W/2-0.02),tp-hh*0.3,0,0);star(h,(W/2-0.02),tp-hh*0.3,0,0)} // no US star on Australian M113s
 h.box(0.06,0.06,L*0.6,STEEL,-(W/2-0.06),tp-0.08,-L*0.12);cable(h,1,W/2-0.08,tp-0.1,-L*0.12,L*0.5);t.cyl(0.02,2.0,4,STEEL,-0.4,1.0,-0.35);
 for(let i=0;i<3;i++)h.box(0.4,0.3,0.3,i===1?CANVAS:AMMO,-0.55+i*0.42,tp+0.18,-L*0.44);                      // ammo cans and packs on the roof rear
 if(acav)for(const s of[-1,1]){const x=s*(W/2-0.3),z=-L*0.18;                    // ACAV: two M60s on pintles with gun shields over the rear sides
  h.cyl(0.04,0.6,5,STEEL,x,tp+0.3,z);h.box(0.06,0.55,0.75,dk,x+s*0.2,tp+0.55,z,0,0,0);h.box(0.06,0.3,0.4,dk,x+s*0.17,tp+0.66,z+0.5,0,s*0.6,0); // pintle, shield, wing
  h.box(0.1,0.12,0.5,STEEL,x,tp+0.62,z,0,s*H*0.9,0);h.cyl(0.025,0.7,5,STEEL,x+s*0.6,tp+0.63,z,0,0,H);h.box(0.12,0.12,0.16,AMMO,x-s*0.12,tp+0.52,z)}
 t.cyl(0.38,0.3,10,c,0,0.15,0);t.cyl(0.36,0.05,10,dk,0,0.32,0);vports(t,6,0.38,0,0.15,0);                  // cupola
 t.box(0.08,0.35,0.08,STEEL,0,0.45,0.2);                                                                 // M2 pedestal
 if(acav){t.box(0.95,0.55,0.05,dk,0,0.75,0.3);for(const s of[-1,1])t.box(0.05,0.5,0.4,dk,s*0.48,0.72,0.12,0,s*0.5,0)} // ACAV shield on the .50
 g.box(0.16,0.18,0.55,STEEL,0,0,0.05);g.box(0.12,0.2,0.18,AMMO,-0.16,-0.05,0.02);g.cyl(0.045,v.gunL*0.35,6,DK2,0,0,0.42,H,0,0);g.cyl(0.024,v.gunL,5,STEEL,0,0,v.gunL*0.55+0.1,H,0,0);
 g.box(0.05,0.12,0.05,STEEL,0,-0.12,-0.2);return {h,t,g}}
MK.m113=(v,c)=>m113(v,c,0);MK.acav=(v,c)=>m113(v,c,1);
// BTR-50P: PT-76 chassis and running gear (six road wheels), boat bow, raised open-topped troop bay over the front half, low engine deck
// behind it, pintle DShK on the front of the bay (turret pivot = the pintle).
MK.btr50=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,y=0.55,tp=y+hh,dk=shade(c,0.75),bay=0x2b2c22;
 tracks(h,L,W,tw,0,6,0.33,{});const ld=tp-0.4;                                                        // engine deck height
 h.box(W-0.06,ld-y-0.15,L*0.8,c,0,(ld+y+0.15)/2,-L*0.06);h.box(W-2*tw+0.2,0.5,L*0.86,c,0,0.72,-L*0.03); // hull over the tracks, lower hull
 h.wedge(W-0.06,ld-y-0.15,L*0.12,c,0,(ld+y+0.15)/2,L*0.4);h.wedge(W-0.4,0.5,L*0.1,dk,0,0.7,L*0.46,0,0,Math.PI); // boat bow, undercut prow
 const bz0=-L*0.08,bz1=L*0.33,bl=bz1-bz0,bc=(bz0+bz1)/2,wt=0.08;                                         // open troop bay walls
 for(const s of[-1,1])h.box(wt,0.42,bl,c,s*(W/2-0.1),ld+0.2,bc);h.box(W-0.2,0.42,wt,c,0,ld+0.2,bz0);h.box(W-0.2,0.5,wt,c,0,ld+0.22,bz1,0.35,0,0);
 h.box(W-0.4,0.04,bl-0.2,bay,0,ld-0.15,bc);for(const s of[-1,1])h.box(0.4,0.3,bl-0.4,bay,s*(W/2-0.45),ld,bc); // dark floor and bench backs
 for(let i=0;i<3;i++)h.box(0.04,0.04,W-0.2,STEEL,0,ld+0.48,bz0+0.4+i*bl*0.32,0,H,0);                        // canvas bows
 h.box(W-0.5,0.06,L*0.34,dk,0,ld+0.03,-L*0.3);for(let i=0;i<5;i++)h.box(W-0.8,0.03,0.06,STEEL,0,ld+0.07,-L*0.2-i*0.2); // engine deck louvres
 h.box(W-0.2,ld-y,0.08,dk,0,(ld+y)/2,-L*0.46);for(const s of[-1,1])h.cyl(0.2,0.1,10,STEEL,s*0.6,y+0.3,-L*0.465,H,0,0); // rear plate, water jets
 for(const s of[-1,1]){lamp(h,s*(W/2-0.3),ld,L*0.44,1);h.box(0.06,0.06,L*0.5,STEEL,s*(W/2-0.04),ld-0.1,-L*0.2)}scope(h,dk,0,ld+0.42,bz1+0.12);
 t.cyl(0.05,0.4,5,STEEL,0,0.2,0);t.box(0.3,0.08,0.2,STEEL,0,0.42,0);                                     // pintle and cradle
 g.box(0.14,0.16,0.45,STEEL,0,0,0.05);g.cyl(0.035,v.gunL,6,STEEL,0,0,v.gunL/2+0.25,H,0,0);g.cyl(0.06,0.12,6,DK2,0,0,v.gunL+0.22,H,0,0); // DShK, muzzle brake
 g.box(0.12,0.16,0.14,AMMO,0.14,-0.04,0.05);g.box(0.03,0.2,0.03,STEEL,0,0.14,-0.15);return {h,t,g}};
// BTR-60PB: long eight-wheeled boat hull (two axle pairs with a gap between them), sloped sides and a sharp prow, small conical BPU-1 turret
// with the 14.5 mm KPVT and the coaxial PKT, side hatches, water-jet housing at the rear.
MK.btr60=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,hh=v.dim.H-0.75,y=0.55,tp=y+hh,dk=shade(c,0.75);
 for(const s of[-1,1])for(const z of[2.35,1.0,-0.85,-2.2]){const x=s*(W/2-0.25);h.cyl(0.55,0.38,12,RUB,x,0.55,z,0,0,H);h.cyl(0.3,0.4,8,dk,x,0.55,z,0,0,H);h.cyl(0.1,0.42,6,STEEL,x,0.55,z,0,0,H)}
 h.box(W-0.7,0.5,L*0.78,c,0,0.75,-L*0.03);                                                              // belly between the wheels
 const X=[[-0.5,0.72,tp-0.35,W-0.9,W-1.05],[-0.4,0.55,tp,W-0.3,W-0.8],[0.27,0.55,tp,W-0.3,W-0.8],[0.42,0.62,tp-0.55,W-0.45,W-0.95],[0.5,0.88,1.08,W-1.3,W-1.4]]; // boat hull cross-sections: z/L, bottom, top, widths
 h.loft(X.map(([z,y0,y1,bw,w1])=>[[-bw/2,y0,z*L],[bw/2,y0,z*L],[w1/2,y1,z*L],[-w1/2,y1,z*L]]),c,1);
 h.box(W-0.85,0.05,L*0.6,shade(c,1.1),0,tp+0.02,-L*0.08);h.box(0.7,0.4,0.2,dk,0,0.85,-L*0.5);              // roof, water-jet housing
 h.box(1.1,0.3,0.06,GLASS,0,tp-0.2,L*0.32,-0.75,0,0);for(const s of[-1,1]){h.box(0.06,0.45,0.6,dk,s*(W/2-0.27),y+0.75,0.1,0,0,s*0.2);lamp(h,s*0.75,0.95,L*0.44,1)} // driver's ports, side hatches
 for(const s of[-1,1])h.box(0.5,0.04,0.5,dk,s*0.5,tp+0.05,-L*0.22);h.cyl(0.02,1.8,4,STEEL,-0.9,tp+0.9,-L*0.35);
 const w=v.tur.w,th=v.tur.h;t.add(cylG(10,0.62),c,0,th/2,0,0,0,0,w/2,th,v.tur.l/2);t.cyl(0.3,0.04,8,dk,0,th+0.01,-0.1);scope(t,dk,-0.25,th+0.02,0.3);
 gunParts(g,v,c,v.gunL,14.5,0,[0.4,0.3,0.2]);g.cyl(0.05,0.45,6,DK2,0,0,0.55,H,0,0);g.cyl(0.018,0.7,5,STEEL,0.17,-0.04,0.5,H,0,0);return {h,t,g}};
// ---------- Australian (ANZAC) armour, Vietnam era (anzac.js / data.js). Original low-poly work, Australian olive drab. ----------
// Centurion Mk 5/1 (Aust): narrow hull between the tracks with a sloped glacis plus the extra '/1' plate, full-length bazooka skirts and
// fender bins, three Horstmann bogies a side (six wheels in pairs) with return rollers, the big flat-sided turret wrapped in stowage
// bins, cupola right rear, smoke dischargers, 20-pounder with its mid-barrel fume extractor, and the Australian jettisonable fuel drum.
MK.centurion=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();const L=v.dim.L,W=v.dim.W,tw=v.dim.tw,hh=v.dim.H-0.75,y=0.55,tp=y+hh,dk=shade(c,0.75),hw=W-2*tw+0.1;
 tracks(h,L,W,tw,0,6,0.33,{returns:3});
 h.box(hw+0.1,0.5,L*0.8,c,0,0.72,-L*0.04);                                        // lower hull
 h.box(hw,hh*0.7,L*0.66,c,0,tp-hh*0.35,-L*0.13);                                   // upper hull
 h.wedge(hw,hh*0.7,L*0.2,c,0,tp-hh*0.35,L*0.3);                                    // sloped glacis
 h.wedge(hw+0.04,hh*0.7+0.05,L*0.2+0.05,dk,0,tp-hh*0.35+0.01,L*0.3+0.01);         // Mk 5/1 extra glacis plate over it
 for(const s of[-1,1]){const x=s*(W/2-tw/2);
  h.box(0.05,0.62,L*0.84,c,s*(W/2+0.03),0.86,-L*0.04);for(let i=0;i<4;i++)h.box(0.02,0.58,0.03,dk,s*(W/2+0.06),0.86,L*0.36-i*L*0.27); // bazooka skirt plates and seams
  h.box(tw+0.1,0.04,L*0.9,dk,x,1.19,-L*0.04);                                       // fender
  for(let i=0;i<3;i++)h.box(tw*0.85,0.32,0.75,i===1?c:dk,x,1.37,L*0.12-i*0.85)}     // fender stowage bins
 h.box(hw-0.2,0.08,L*0.32,dk,0,tp+0.04,-L*0.3);for(let i=0;i<6;i++)h.box(hw-0.4,0.03,0.07,STEEL,0,tp+0.1,-L*0.17-i*0.2); // engine deck louvres
 h.box(hw,hh*0.75,0.1,dk,0,y+hh*0.55,-L*0.46);h.cyl(0.32,hw-0.3,10,OD_DK,0,y+hh*0.55,-L*0.46-0.36,0,0,H); // rear plate, Australian fuel drum
 for(const s of[-1,1]){h.box(0.06,0.4,0.06,STEEL,s*(hw/2-0.4),y+hh*0.4,-L*0.46-0.2);h.box(0.2,0.14,0.06,RED,s*(hw/2-0.15),y+hh*0.9,-L*0.465-0.05)} // drum brackets, tail lights
 h.cyl(0.3,0.06,8,dk,0.55,tp+0.02,L*0.2);scope(h,dk,0.55,tp+0.08,L*0.2+0.28);for(const s of[-1,1])lamp(h,s*(hw/2-0.25),tp-0.05,L*0.33,1); // driver (right front), headlights
 shovel(h,-(hw/2-0.25),tp+0.06,-L*0.1,0.9);cable(h,1,hw/2-0.2,tp+0.06,-L*0.05,L*0.28);
 const w=v.tur.w,th=v.tur.h,l=v.tur.l;
 t.box(w,th,l*0.85,c,0,th/2,-l*0.05);t.wedge(w*0.92,th,l*0.22,c,0,th/2,l*0.45);    // flat-sided turret, sloped front
 for(const s of[-1,1]){t.box(0.34,th*0.78,l*0.72,dk,s*(w/2+0.17),th*0.45,-l*0.12);   // side stowage bins
  for(let i=0;i<3;i++)t.cyl(0.05,0.24,5,dk,s*(w/2-0.05),th*0.75+i*0.07,l*0.36,-0.5,0,0)} // smoke dischargers
 t.box(w*0.95,th*0.72,0.5,dk,0,th*0.44,-l*0.48-0.25);t.box(w*0.85,0.04,0.5,STEEL,0,th*0.82,-l*0.48-0.25); // rear bin with its lid
 const cx=0.55,cz=-0.4;t.cyl(0.38,0.3,10,c,cx,th+0.15,cz);t.cyl(0.36,0.05,10,dk,cx,th+0.31,cz);vports(t,7,0.38,cx,th+0.15,cz); // commander's cupola
 t.box(0.55,0.05,0.5,dk,-0.55,th+0.03,-0.35);scope(t,dk,-0.2,th+0.05,0.45);t.cyl(0.02,2.2,4,STEEL,-0.8,th+1.1,-0.9);t.cyl(0.02,1.8,4,STEEL,0.95,th+0.9,-1.0); // loader's hatch, sight, antennas
 gunParts(g,v,c,v.gunL,84,0,[0.95,0.55,0.4]);g.box(1.0,0.58,0.16,CANVAS,0,0,-0.08);g.cyl(0.14,0.6,8,dk,0,0,v.gunL*0.55,H,0,0); // mantlet cover, fume extractor
 return {h,t,g}};
// M113A1 FSV (Aust): the M113 hull with the Saladin's low faceted turret, short 76 mm L5A1, coaxial MG, smoke dischargers and a rear basket.
MK.fsv=(v,c)=>{const p=m113(v,c,0);const t=new GB(),g=new GB(),dk=shade(c,0.75),w=v.tur.w,th=v.tur.h,l=v.tur.l;
 t.add(cylG(8,0.8),c,0,th/2,0,0,Math.PI/8,0,w/2,th,l/2);t.cyl(0.62,0.04,8,dk,0,th+0.01,0,0,Math.PI/8,0);           // faceted turret, roof edge
 t.cyl(0.3,0.06,8,dk,0.3,th+0.04,-0.25);t.box(0.5,0.05,0.45,dk,-0.33,th+0.03,-0.25);scope(t,dk,-0.3,th+0.05,0.35); // hatches, sight
 for(const s of[-1,1])for(let i=0;i<3;i++)t.cyl(0.045,0.2,5,dk,s*(w/2-0.08),th*0.6+i*0.06,0.45,-0.6,0,0);        // smoke dischargers
 t.box(w*0.7,0.28,0.35,CANVAS,0,th*0.45,-l/2-0.15);t.cyl(0.02,2.0,4,STEEL,-0.5,th+1.0,-0.5);                    // rear basket, antenna
 gunParts(g,v,c,v.gunL,76,0,[0.55,0.42,0.3]);g.cyl(0.02,0.5,5,STEEL,0.2,0,0.4,H,0,0);return {h:p.h,t,g}};
// assemble: hull mesh, turret group (pivot at turret ring), gun pivot
A.buildTank=function(key,v){CUR=v.col;const mk=MK[key];const parts=mk(v,v.col);if(DT[key])DT[key](parts);if(A.ddStacks)A.ddStacks(parts.h,key,v);dirt(parts.h,0.55+(v.dim.H-0.75)*0.5+(v.cls==='Recon'?0.15:0));const root=new T.Group();root.add(parts.h.mesh());
 const hh=v.dim.H-0.75;const tu=new T.Group();tu.position.set(v.tur.x||0,0.55+hh,v.tur.z);root.add(tu);tu.add(parts.t.mesh());
 const gp=new T.Group();gp.position.set(0,v.tur.h*0.5,v.casemate?v.tur.l/2+0.1:v.tur.l/2);tu.add(gp);gp.add(parts.g.mesh());
 const muzzle=new T.Object3D();muzzle.position.z=v.gunL+0.2;gp.add(muzzle);return {g:root,tu,gp,muzzle}};
})(window.AH);
