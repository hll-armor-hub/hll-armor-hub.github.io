// Buildings that break: every house, garden wall and fence on every map. A house has three looks: whole, broken open, crumpled.
// Every hit bites a hole and throws pieces; two or three tank HE shells bring it down. What is left still stops tanks (not on the
// Vietnam maps: bamboo huts leave nothing a tank would notice), so streets never change. The looks are made from the house's own mesh and
// from its place on the map, never from a die, so every player in a shared match sees the same ruin: only hits travel, as before.
(function(A){
const T=THREE,W=A._w,DARK=0x2b2723,CORE=0x4a463f,BEAM=[0x4a3826,0x5a4630,0x3a2d20],V3=T.Vector3;
A.CRUMBLE={he:2150,heMin:0.08,heMax:0.55,ap:620,apMax:0.24,open:0.72,sink:1.25,anims:4};const C=A.CRUMBLE;
const rnd=o=>{let s=(Math.round(o.x*13.7)*73856093^Math.round(o.z*11.3)*19349663)>>>0||7;return(a,b)=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return a+s/4294967296*(b-a)}};
// how much of a house one hit takes, 0 to 1
function bite(o,dmg,he){if(dmg>1e6)return 1;if(A.tropical)return dmg/o.max;if(he)return A.clamp(dmg/C.he,C.heMin,C.heMax);return dmg>=800?1:A.clamp(dmg/C.ap,0.04,C.apMax)}
const local=(o,x,y,z)=>{const rx=x-o.x,rz=z-o.z;return[rx*o.c-rz*o.s,y-(o.m4?o.m4.elements[13]:o.y),rx*o.s+rz*o.c]};
const box=(b,w,h,d,c,x,y,z,rx,ry,rz)=>b.add(W.bgeo(),c,x,y,z,rx,ry,rz,w,h,d); 
const stone=(b,w,h,d,c,...r)=>A.rockGeo&&!A.debrisOff?b.add(A.rockGeo(),c,...r,w*1.15,h*1.3,d*1.15):box(b,w,h,d,c,...r); // plain box: a third of the corners of the tanks' rounded one
function wallCol(o){if(o.wc!==undefined)return o.wc;const c=o.geo&&o.geo.attributes.color;o.wc=c?new T.Color(c.getX(0),c.getY(0),c.getZ(0)).getHex():0xa59c88;return o.wc}
// ---- a shell hole: a dark gap with broken stone round it, sunk into the house's own mesh (no extra draw call)
function hole(o,x,y,z,s){if(!o.geo||A.HEADLESS||(o.holes=(o.holes||0)+1)>6)return;const h0=o.h0||o.hy,p=local(o,x,y,z);if(A.holeVerts&&!A.debrisOff){if(p[1]>h0+.4||o.stage&&o.tops&&p[1]>o.tops[A.clamp(Math.floor((p[0]/(o.hx*2)+.5)*o.tops.length),0,o.tops.length-1)]-.5)return;const H=A.holeVerts(o,x,y,z,s,wallCol(o),!o.room);if(H){o.geo=W.vertsGeo(W.geoVerts(o.geo).concat(H));o.wv=null;W.dirty(o)}return}const dx=o.hx-Math.abs(p[0]),dz=o.hz-Math.abs(p[2]),r=rnd({x:x*3,z:z*5}),b=new A.GB(),side=dx<dz;
 const py=A.clamp(p[1],-h0+0.8,h0*0.9);if(p[1]>h0+0.4){return}
 const at=(u,v,out,w,h,d,c,a)=>side?box(b,d,h,w,c,Math.sign(p[0])*(o.hx+out),py+v,p[2]+u,a||0,0,0):box(b,w,h,d,c,p[0]+u,py+v,Math.sign(p[2])*(o.hz+out),0,0,a||0);
 const solid=!o.room; // a dark patch would look like a way through where there is wall, or cover a window
 if(solid)at(0,0,0.02,1.5*s,1.35*s,0.1,DARK,r(-0.5,0.5));if(solid)at(r(-.3,.3)*s,r(-.3,.3)*s,0.03,1.9*s,0.7*s,0.1,DARK,r(-0.9,0.9));
 for(let i=0;i<5;i++){const a=i*1.256+r(-.3,.3),q=0.95*s;at(Math.cos(a)*q,Math.sin(a)*q*0.85,0.06,r(.3,.7)*s,r(.25,.5)*s,0.16,i%2?CORE:wallCol(o),r(-1,1))}
 o.geo=W.vertsGeo(W.geoVerts(o.geo).concat(W.geoVerts(b.mesh().geometry)));o.wv=null;W.dirty(o)}
// ---- broken open: the house's own mesh cut down in uneven steps, lowest where it was hit, with floors, rafters and torn wall tops showing
function openUp(o,hx){if(o.room){A.rooms.tear(o,hx);return}o.stage=1;const h0=o.h0=o.h0||o.hy;const r=rnd(o);o.roof=null; // size stays: net.js compares it when a friend joins late
 {const n=o.hx*2>8?4:3,k0=A.clamp(Math.floor((hx/(o.hx*2)+0.5)*n),0,n-1),q=rnd({x:o.x+7,z:o.z});o.tops=[];for(let i=0;i<n;i++){const far=Math.abs(i-k0);o.tops.push(far<2||h0<2?-h0+2*h0*(far===0?q(0.42,0.55):far===1?q(0.66,0.8):q(0.82,1)):h0)}}
 if(!o.geo||A.HEADLESS)return;
 const V=W.geoVerts(o.geo),n=o.hx*2>8?4:3,w=o.hx*2,b=new A.GB(),wc=wallCol(o),k0=A.clamp(Math.floor((hx/w+0.5)*n),0,n-1);let out=[];
 for(let i=0;i<n;i++){const x0=-o.hx+w*i/n,x1=x0+w/n,far=Math.abs(i-k0),top=o.tops[i];
  let v=W.cutVerts(W.cutVerts(V,0,i?x0:-Infinity,1),0,i<n-1?x1:Infinity,-1);if(far<2||h0<2)v=W.cutVerts(v,1,top,-1);else{ // far end keeps part of its roof
   v=W.cutVerts(v,1,h0*2.2,-1)}out=out.concat(v);if(!(far<2||h0<2)){box(b,0.2,h0*0.9,o.hz*1.6,CORE,i<k0?x1-0.05:x0+0.05,h0*0.75,0);continue}
  const cx=(x0+x1)/2,cw=w/n;box(b,cw,0.16,o.hz*1.94,DARK,cx,top-0.55,0);
  for(const s of[-1,1])for(let j=0;j<2;j++){const l=r(0.3,1.5);box(b,cw/2+0.02,l,0.42,wc,cx+(j-0.5)*cw/2,top+l/2-0.25,s*(o.hz-0.21))}
  for(let j=0;j<2;j++)box(b,0.17,r(1.6,3.2),0.17,BEAM[(i+j)%3],cx+r(-1,1),top+0.2,r(-.7,.7)*o.hz,r(-1,1),0,r(-1,1));
  stone(b,r(.8,1.7),r(.4,.8),r(.8,1.6),j2(i),cx+r(-.5,.5),top-0.2,r(-.5,.5)*o.hz,r(-.4,.4),r(0,3),0);
  if(i&&Math.abs(i-1-k0)!==far)box(b,0.4,h0*0.4,o.hz*1.9,wc,x0,top-0.1,0)}
 for(const s of[1,-1])for(let j=0;j<3;j++)stone(b,r(.5,1.4),r(.3,.8),r(.5,1.2),j%2?wc:CORE,A.clamp(hx,-o.hx,o.hx)+r(-2,2),-h0+0.35,s*(o.hz+r(.2,.9)),r(-.4,.4),r(0,3),r(-.3,.3));
 o.geo=W.vertsGeo(out.concat(W.geoVerts(b.mesh().geometry)));o.wv=null;W.dirty(o)}
const j2=i=>i%2?0x6b5a4c:CORE;
// ---- crumpled: a heap of masonry, a few corners still standing, beams and roof scraps
function heap(o,h0){const r=rnd({x:o.x+3,z:o.z}),b=new A.GB(),wc=wallCol(o),hx=o.hx,hz=o.hz,small=hx*hz<9||h0<1.6,H=small?0.8:A.clamp(h0*0.42,1,1.7),y0=-h0,nx=5,nz=4,g=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx*2-1,v=j/nz*2-1,e=Math.max(Math.abs(u),Math.abs(v));g.push([u*hx*(e>.99?1.1:1)+r(-.4,.4),y0+(e>.99?0:H*(1-e*0.45)+r(-.3,.35)),v*hz*(e>.99?1.13:1)+r(-.4,.4)])}
 const p=[],ix=(i,j)=>g[j*(nx+1)+i];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)p.push(...ix(i,j),...ix(i,j+1),...ix(i+1,j),...ix(i+1,j),...ix(i,j+1),...ix(i+1,j+1));
 const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.computeVertexNormals();b.add(q,A.winter?0x8f8d88:0x7a7265);
 for(let i=0;i<(small?6:13);i++){const s=r(.5,1.5);stone(b,s,r(.3,.8),s*r(.6,1),i%3===0?wc:i%3===1?CORE:0x8d8576,r(-.95,.95)*hx,y0+H*r(.5,1),r(-.95,.95)*hz,r(-.5,.5),r(0,3),r(-.5,.5))}
 if(!small){for(const sx of[-1,1])for(const sz of[-1,1]){if(r(0,1)<.3)continue;const l=r(1.4,3);box(b,r(1,2.4),l,.42,wc,sx*(hx-.8),y0+l/2,sz*(hz-.2));box(b,.42,l*r(.5,.9),r(1,2),wc,sx*(hx-.2),y0+l*.35,sz*(hz-.9))}
  for(let i=0;i<5;i++)box(b,.18,.18,r(2.5,5),BEAM[i%3],r(-.6,.6)*hx,y0+H+r(0,.4),r(-.5,.5)*hz,r(-.6,.6),r(0,3),0)}
 return b.mesh().geometry}
function flat(o){o.collapsing=0;if(o.cr){o.cr.g.dispose();o.cr=null}if(o.mesh){A.scene.remove(o.mesh);o.mesh=null}if(o.geo&&!A.HEADLESS){o.geo=heap(o,o.h0);o.wv=null}o.rubble=true;W.dirty(o)}
let busy=0;
function crumple(o,quiet){const h0=o.h0=o.h0||o.hy,base=o.y-o.hy;o.stage=2;o.hp=0;o.alive=false;if(o.room)A.rooms.fell(o);
 {const r=A.addSolid({x:o.x,y:base+0.65,z:o.z,hx:o.hx*0.96,hy:0.65,hz:o.hz*0.96,yaw:o.yaw,kind:'rubble',hp:1,max:1});r.rubble=true;if(A.tropical||h0<=1.2||o.hx*o.hz<=3)r.soft=true;r.src=o;o.heap=r} // low enough to shoot and climb over, too high to drive over
 if(quiet||A.HEADLESS||!o.geo){flat(o);return}
 A.burst('collapse',o.x,base,o.z);for(let i=0;i<10;i++)A.fx('dust',o.x+A.rand(-1,1)*o.hx*1.3,base+A.rand(0,2),o.z+A.rand(-1,1)*o.hz*1.3,A.rand(-4,4),A.rand(.5,2.5),A.rand(-4,4),6,2.2,1.6);
 if(window.SFX)SFX.crumble(o);const c=A.camPos;A.shake=Math.max(A.shake||0,c?0.9*Math.max(0.05,1-Math.hypot(c.x-o.x,c.z-o.z)/170):0.3);if(A.onCollapse)A.onCollapse(o);
 if(busy>=C.anims){flat(o);return}busy++;const cr=o.cr=A.debrisOff?null:strips(o,h0);o.mesh=new T.Mesh(W.tagK(o,cr?cr.g:o.geo,-h0,h0),A.mat(0xffffff,{vc:1}));o.mesh.matrixAutoUpdate=false;o.mesh.matrix.copy(o.m4);A.scene.add(o.mesh);o.collapsing=0.001;W.dirty(o);falling.push(o)}
const GR=12;
function strips(o,h0){const g0=o.geo.index?o.geo.toNonIndexed():o.geo,a=g0.attributes,src=[a.position.array,a.normal.array,a.color.array],P=src[0],cs=a.color.itemSize,N=P.length/3,n=A.clamp(Math.round(o.hx/.9),3,7),w=o.hx*2/n,r=rnd({x:o.x+11,z:o.z}),hit=A.clamp(o.hitX||0,-o.hx,o.hx),S=[],out=[[],[],[]],id=[];let top=-1e9,last=0;
 for(let i=0;i<n;i++){const t=Math.abs(-o.hx+(i+.5)*w-hit)/(o.hx*2)*.38+r(0,.13);S.push([t,r(-.02,.02),r(-.07,.07)]);last=Math.max(last,t)}
 const vert=(v,i)=>{for(let k=0;k<9;k++)out[k/3|0].push(v[k]);id.push(i)},get=v=>{const q=[];for(let k=0;k<3;k++){const m=k===2?cs:3;for(let e=0;e<3;e++)q.push(src[k][v*m+e])}return q};
 for(let v=0;v<N;v+=3){const x=P[v*3],y=P[v*3+3],z=P[v*3+6],lo=Math.min(x,y,z),hi=Math.max(x,y,z);top=Math.max(top,P[v*3+1],P[v*3+4],P[v*3+7]);const V=[get(v),get(v+1),get(v+2)],m=A.clamp(Math.floor(((lo+hi)/2+o.hx)/w),0,n-1);
  if(hi-lo<w*.5){for(const q of V)vert(q,m);continue} // small pieces (sills, slates, beams) stay whole and go with their strip
  for(let i=0;i<n;i++){const x0=i?-o.hx+i*w-.2:-Infinity,x1=i<n-1?-o.hx+(i+1)*w+.2:Infinity;if(hi<=x0||lo>=x1)continue;let c=V;if(lo<x0)c=W.cutVerts(c,0,x0,1);if(hi>x1)c=W.cutVerts(c,0,x1,-1);for(const q of c)vert(q,i)}}
 const g=new T.BufferGeometry(),p=new Float32Array(out[0]);g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(out[1]),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(out[2]),3));
 return{g,p0:p.slice(),id:Uint8Array.from(id),S,f:-h0+.4,end:last+Math.sqrt(2*Math.max(1,top+h0-1.4)/GR)}}
function drop(o,t){const C=o.cr,P=C.g.attributes.position,p=P.array,q=C.p0;for(let v=0,j=0;v<C.id.length;v++,j+=3){const s=C.S[C.id[v]],u=Math.max(0,t-s[0]),d=GR/2*u*u,y=q[j+1],b=Math.min(y,C.f+(v%5)*.16),y1=Math.max(b,y-d),l=(y1-b)*Math.min(1,d*.25);p[j]=q[j]+l*s[1];p[j+1]=y1;p[j+2]=q[j+2]+l*s[2]}P.needsUpdate=true;return Math.min(1,t/C.end)}
const falling=[],_m=new T.Matrix4(),_t=new T.Matrix4();
function sync(o){ // the look follows the health, also when a friend joins late and only the health arrives
 if(o.hp<=0){if(o.stage!==2)crumple(o)}else if(o.hp<=o.max*C.open&&!o.stage)openUp(o,o.hitX||0)}
// a wall or fence that goes leaves a low broken line
function wallGone(o){const h=o.hy;if(o.hx*2<1.5||!o.geo||A.HEADLESS)return;const r=rnd(o),b=new A.GB(),wood=h>0.3&&o.hz<0.12,c=wallCol(o);
 for(let i=0;i<4;i++){const x=(i/3-0.5)*o.hx*1.7;if(wood)box(b,r(.8,2),.05,.13,c,x,-h+.1,r(-.5,.5),0,r(-.7,.7),r(-.1,.1));else box(b,r(.5,1.1),r(.25,.6),o.hz*2*r(.8,1.4),i%2?CORE:c,x,-h+.2,r(-.3,.3),0,r(-.5,.5),r(-.2,.2))}
 o.geo=b.mesh().geometry;o.wv=null;o.rubble=true}
const dmg0=A.damageSolid;
A.damageSolid=function(o,dmg,x,y,z,he){if(!o.alive)return;
 if(o.kind==='rubble'){if(dmg>30){A.burst('chip',x,y,z)}return}
 if(o.kind==='wall'){const r=dmg0.apply(this,arguments);if(!o.alive)wallGone(o);return r}
 if(o.kind!=='house'||o.fwd||o.tower||o.chip)return dmg0.apply(this,arguments);
 const f=bite(o,dmg,he);if(f<=0)return;o.hp-=f*o.max;o.hitX=local(o,x,y,z)[0];
 if(!A.HEADLESS&&f>0.03&&(f<1||o.hp>0)){const big=f>0.2,s=big?1:0.6,ox=x-o.x,oz=z-o.z,l=Math.hypot(ox,oz)||1; // pieces come out toward the shooter
  for(let i=0;i<(big?9:4);i++)A.fx('stone',x,y,z,ox/l*A.rand(1,6)+A.rand(-2.5,2.5),A.rand(1,6),oz/l*A.rand(1,6)+A.rand(-2.5,2.5),2.6,A.rand(.25,.8)*s,0,14);A.fx('dust',x,y,z,ox/l,0.6,oz/l,3,1.4*s,1.3);if(o.hp>0)hole(o,x,y,z,s)}
 const was=o.stage|0;sync(o);
 if(o.stage===1&&!was&&!A.HEADLESS){for(let i=0;i<12;i++)A.fx(i%3?'stone':'dust',o.x+A.rand(-1,1)*o.hx,o.y+o.hy,o.z+A.rand(-1,1)*o.hz,A.rand(-3,3),A.rand(0,4),A.rand(-3,3),i%3?3:5,i%3?A.rand(.4,1):1.8,i%3?0:1.2,i%3?14:0);if(window.SFX)SFX.wall(o)}
 if(o.stage===2&&was!==2&&o.link&&o.link.alive){const q=o.link;setTimeout(()=>{if(q.alive&&(q.stage|0)<1)A.damageSolid(q,A.tropical?q.max*0.55:C.he*(1-C.open+0.01),q.x,q.y,q.z,true)},700)}}; // the other half is torn open with it
const upd0=A.updateSolids;
A.updateSolids=function(dt){for(let i=falling.length-1;i>=0;i--){const o=falling[i];if(!o.mesh||o.mesh.parent!==A.scene){falling.splice(i,1);busy=falling.length;o.mesh=null;continue}
  const t=o.fallT=(o.fallT||0)+dt,k=o.cr?drop(o,t):Math.min(1,t/C.sink),d=k*k,h=o.h0*2,s=((o.x*7+o.z*3)|0)%2?1:-1; // the walls buckle and it drops into itself
  if(!o.cr)_m.copy(o.m4).multiply(_t.makeTranslation(0,-h*0.88*d,0)).multiply(_t.makeRotationZ(s*0.16*d)).multiply(_t.makeRotationX(-s*0.09*d)),o.mesh.matrix.copy(_m);
  if(Math.random()<dt*26)A.fx(Math.random()<.6?'dust':'stone',o.x+A.rand(-1,1)*o.hx*1.2,o.y-o.hy+A.rand(0,h*(1-d)),o.z+A.rand(-1,1)*o.hz*1.2,A.rand(-2.5,2.5),A.rand(.2,2),A.rand(-2.5,2.5),4,A.rand(.5,1.7),1);
  if(k>=1){falling.splice(i,1);busy=falling.length;flat(o);for(let j=0;j<8;j++)A.fx('dust',o.x+A.rand(-1,1)*o.hx*1.4,o.y-o.hy+.6,o.z+A.rand(-1,1)*o.hz*1.4,A.rand(-4,4),A.rand(.3,1.2),A.rand(-4,4),5,2.2,1.4)}}
 const S=A.solids,n=S.length;for(let i=0,k=Math.min(n,40);i<k;i++){cur=(cur+1)%n;const o=S[cur];if(o.kind==='house'&&o.alive&&!o.fwd&&!o.tower&&!o.chip&&o.hp<o.max)sync(o)}
 return upd0.apply(this,arguments)};let cur=0;
A.crumble={open:o=>{o.hp=o.max*C.open*0.98;openUp(o,0)},flat:o=>crumple(o,true),count:()=>{const c=[0,0,0];for(const o of A.solids)if(o.kind==='house')c[o.stage|0]++;return c}};
// a match picked up after a reload keeps its ruins (resume.js): place in the list of solids and how much is left of each
let first=[];const b0=A.buildMap;A.buildMap=function(){const M=b0.apply(this,arguments);first=A.solids.filter(o=>o.kind==='house'&&!o.fwd&&!o.tower&&!o.chip);first.forEach(o=>o.hpB=o.hp);return M};
A.ruins=()=>first.map((o,i)=>o.hp!==o.hpB||!o.alive?[i,o.alive?Math.max(1,Math.round(o.hp)):0]:0).filter(Boolean);
A.ruinsBack=L=>{if(Array.isArray(L))for(const q of L){const o=first[q[0]];if(!o||!o.alive||!isFinite(q[1]))continue;if(q[1]>0){o.hp=q[1];sync(o)}else crumple(o,true)}};
})(window.AH);
