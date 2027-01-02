// Buildings with one big room you can walk into: churches, log houses, barns, schools, burnt-out ruins, mills, desert houses and huts (Kevin, 12-30:
// "let people in the churches and spread these buildings that are enterable to other maps"). Two-storey houses with stairs stay in rooms.js; this file uses
// its walking, shots, ways and tearing. The outside keeps its look: every painted dark window or door that is close enough to the ground becomes a real hole at
// the same place. Everything comes from the place on the map, never from a die, so friends have the same rooms. Loaded after realmarks.js. Numbers in C.
(function(A){'use strict';
const T=THREE,W=A._w,X=A.rooms,{abs,min,max,hypot,floor,sin,cos,round,sign,ceil}=Math,cl=A.clamp;
const C=A.HALLS={near:235,max:26,desertMax:36,hutMax:30,sill:1.1,low:.95,step:.3,tread:.5,drop:2.3,on:true};
const Z=A.halls={list:[],churches:[],C};
const hash=(x,z,k)=>{const v=sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-floor(v)};
const lum=c=>((c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11)/255;
// ---------- what the outside is made of: the building's own drawing, listed piece by piece ----------
function pieces(o){const L=[],k=o.sk;if(!k||!k.ex)return L;const b={parts:[],add(g,c,x,y,z,rx,ry,rz,sx,sy,sz){L.push({g,c,p:[x||0,y||0,z||0],r:[rx||0,ry||0,rz||0],s:[sx||1,sy||1,sz||1],box:g.type==='BoxGeometry'&&!!sx,flat:g.type==='PlaneGeometry'});return b},
  box(w,h,d,c,x,y,z,rx,ry,rz){L.push({m:'box',c,p:[x||0,y||0,z||0],r:[rx||0,ry||0,rz||0],s:[w,h,d],box:true});return b},cyl(...a){L.push({m:'cyl',a});return b},wedge(...a){L.push({m:'wedge',a});return b},quad(...a){L.push({m:'quad',a});return b},ell(...a){L.push({m:'ell',a});return b},dome(...a){L.push({m:'dome',a});return b}};
 k.ex(b);const u=o.y-(o.m4?o.m4.elements[13]:o.y);for(const q of L)where(o,q,u);return L}
// a flat piece on one of the four walls: ax 0 = the x walls, 2 = the z walls; a0..a1 along the wall, y0..y1 up (from the middle of the solid)
function where(o,q,u){if(!q.p||!(q.box||q.flat)||abs(q.r[0])>.02||abs(q.r[2])>.02)return;const t=Math.PI/2,n=round(q.r[1]/t);if(abs(q.r[1]-n*t)>.02)return;const odd=n&1,sx=odd?q.s[2]:q.s[0],sz=odd?q.s[0]:q.s[2],[x,y,z]=q.p;let ax=-1,s=0;
 if(q.flat){const m=((n%4)+4)%4;ax=odd?0:2;s=m<2?1:-1;const at=ax?z:x,e=ax?o.hz:o.hx;if(at*s<e-.06||at*s>e+.62)return}
 else for(const [a,at,th,e]of[[2,z,sz,o.hz],[0,x,sx,o.hx]])if(th<.2&&abs(at)>e-.25&&abs(at)<e+.35){ax=a;s=sign(at);break}
 if(ax<0)return;const w=q.flat?q.s[0]:ax?sx:sz,m=ax?x:z;q.on={ax,s,a0:m-w/2,a1:m+w/2,y0:y-q.s[1]/2-u,y1:y+q.s[1]/2-u,at:ax?z:x}}
// boxes [x0,x1,y0,y1,z0,z1,look,colour]
function cut(L,H,looks){const out=[];for(const B of L){if(looks&&looks.indexOf(B[6])<0||H[0]>=B[1]-.005||H[1]<=B[0]+.005||H[2]>=B[3]-.005||H[3]<=B[2]+.005||H[4]>=B[5]-.005||H[5]<=B[4]+.005){out.push(B);continue}
  const R=B.slice(2),put=(a,b,c,d,e,f)=>{if(b-a>.015&&d-c>.015&&f-e>.015)out.push([a,b,c,d,e,f,B[6],B[7]])},x0=max(B[0],H[0]),x1=min(B[1],H[1]),y0=max(B[2],H[2]),y1=min(B[3],H[3]);
  if(B[1]-B[0]>=B[5]-B[4]){put(B[0],H[0],B[2],B[3],B[4],B[5]);put(H[1],B[1],B[2],B[3],B[4],B[5]);put(x0,x1,B[2],H[2],B[4],B[5]);put(x0,x1,H[3],B[3],B[4],B[5]);put(x0,x1,y0,y1,B[4],H[4]);put(x0,x1,y0,y1,H[5],B[5])}
  else{const z0=max(B[4],H[4]),z1=min(B[5],H[5]);put(B[0],B[1],B[2],B[3],B[4],H[4]);put(B[0],B[1],B[2],B[3],H[5],B[5]);put(B[0],B[1],B[2],H[2],z0,z1);put(B[0],B[1],H[3],B[3],z0,z1);put(B[0],H[0],y0,y1,z0,z1);put(H[1],B[1],y0,y1,z0,z1)}}return out}
const ground=(o,F)=>{let hi=-1e9;for(let i=-1;i<=1;i+=.25)for(let j=-1;j<=1;j+=.25)hi=max(hi,A.H(...X.world(o,i*o.hx,j*o.hz)));return hi+.06};
// one shell: walls with the painted openings cut through, a floor and a ceiling. q: F (floor, world height), ceil (from the middle), t wall, solid (what is above the ceiling is one block), open (no ceiling), sill, top
function shell(o,q){const hx=o.hx,hz=o.hz,t=q.t,F=q.F-o.y,y0=-o.hy-.5,top=q.top===undefined?(q.solid?q.ceil:o.hy):q.top,ix=hx-t,iz=hz-t,R=o.room={o,win:[],door:[],post:[],tables:[],noStair:1,F0:F,F1:1e3,top:q.ceil,hall:1,q,sd:1,st:{xa:9e3,xb:9e3+1,zt:9e3,zb:9e3+1},pad:0,lo:-o.hy,tint:q.tint||{}};
 let L=[];for(const s of[1,-1]){L.push([-hx,hx,y0,top,s>0?iz:-hz,s>0?hz:-iz,'w']);L.push([s>0?ix:-hx,s>0?hx:-ix,y0,top,-iz,iz,'w'])}
 L.push([-ix,ix,y0,F,-iz,iz,'f']);if(q.solid)L.push([-hx,hx,q.ceil,o.hy,-hz,hz,'w']);else if(!q.open)L.push([-ix,ix,q.ceil,q.ceil+.16,-iz,iz,'t']);
 R.pc=pieces(o);R.holes=[];if(q.join)for(const p of R.pc)if(p.on&&p.on.ax===0&&p.on.s===-o.half)p.off=1;const D=o.door||[],C1=[];
 for(const p of R.pc){const w=p.on;if(!w||p.off||lum(p.c)>(q.dark||.27))continue;const a=w.a1-w.a0,h=w.y1-w.y0;if(a<.45||a>4.6||h<.55||h>9||q.skip&&q.skip(p,w))continue;const low=w.y0<F+.8&&w.y1>F+1.5&&a>=.8&&h>=1.6&&(q.doorTest?q.doorTest(p,w):h/a>.95);
  if(!low&&(w.y1<F+1.5||w.y0>F+(q.high||2.2)||w.y0>q.ceil-.8))continue;C1.push([p,w,low])}
 if(q.maxDoors){const D1=C1.filter(c=>c[2]).sort((a,b)=>hash(o.x+a[1].a0,o.z,a[1].s*2+a[1].ax)-hash(o.x+b[1].a0,o.z,b[1].s*2+b[1].ax)||a[1].a0-b[1].a0),used={};let n=0;for(const c of D1){const k=c[1].ax*2+c[1].s;if(n<q.maxDoors&&!used[k]){used[k]=1;n++}else c[2]=false}} // ground-floor openings that are drawn down to the floor: one way in on a side, the others are windows
 for(const [p,w,low]of C1)if(hole(R,w.ax,w.s,w.a0,w.a1,low?w.y0:max(w.y0,F+(q.maxDoors&&w.y0<F+.8?1:0)),min(w.y1,q.ceil-.25),low,q))p.gone=1;
 if(!q.noOwnDoor)for(const d of D){const s=sign(d[1])||1;if(!R.holes.some(h=>h.door&&h.ax===2&&h.s===s&&h.a0<d[0]&&h.a1>d[0]))hole(R,2,s,d[0]-max(.95,d[2])/2,d[0]+max(.95,d[2])/2,F,F+d[3],true,q)}
 for(const e of q.more||[])hole(R,...e,q);
 // a dark half-disc over an opening (the mosque's arches): the opening goes up into it, with stepped shoulders
 const sh=[];for(const p of R.pc){if(p.m||p.on||!p.s||lum(p.c)>.27||abs(p.s[1]-.08)>.02||p.s[0]<.4||abs(p.p[2])<hz-.3)continue;const s=sign(p.p[2]),y=p.p[1]-(o.y-(o.m4?o.m4.elements[13]:o.y)),h=R.holes.find(h=>h.ax===2&&h.s===s&&abs((h.a0+h.a1)/2-p.p[0])<.3);if(!h)continue;p.off=1;const y1=y+p.s[2],w=(h.a1-h.a0)/2,m=(h.a0+h.a1)/2;h.y1=h.box[3]=y1;for(const e of[-1,1])for(const [r,k]of[[.5,.22],[.28,.45]])sh.push([min(m+e*w,m+e*(w-r*w)),max(m+e*w,m+e*(w-r*w)),y1-k*p.s[2]*1.6,y1,h.box[4],h.box[5],'w'])}
 for(const h of R.holes)L=cut(L,h.box,['w']);R.box=L.concat(sh);return R}
function hole(R,ax,s,a0,a1,y0,y1,door,q){const o=R.o,F=R.F0,e=ax?o.hz:o.hx,t=q.t,other=(ax?o.hx:o.hz)-t-.05;if(door){const m=(a0+a1)/2,w=max(1.15,a1-a0)/2;a0=m-w;a1=m+w;y0=F;y1=cl(y1,F+2.1,R.q.ceil-.12)}else{y0=max(F+.8,min(y0,F+(q.sill||C.sill)));y1=max(y1,F+1.95);y1=min(y1,R.q.ceil-.12)}
 a0=max(a0,-other);a1=min(a1,other);if(a1-a0<.4||y1-y0<.4)return null;
 for(const h of R.holes)if(h.ax===ax&&h.s===s&&h.a0<a1&&h.a1>a0&&h.y0<y1&&h.y1>y0){if(door&&!h.door||h.door===door&&(a1-a0)*(y1-y0)>(h.a1-h.a0)*(h.y1-h.y0)){R.holes.splice(R.holes.indexOf(h),1);break}return null}
 const d=q.deep||t,u0=s>0?e-d-.02:-e-.02,u1=s>0?e+.02:-e+d+.02,h={ax,s,a0,a1,y0,y1,door,box:ax?[a0,a1,y0,y1,u0,u1]:[u0,u1,y0,y1,a0,a1]};R.holes.push(h);return h}
// a window that reaches down to the floor instead: a second way in. Returns the hole or null
function widen(R,want){let b=null,bv=-1e9;for(const h of R.holes){if(h.door||h.a1-h.a0<.6)continue;const v=want(h);if(v>bv){bv=v;b=h}}if(!b)return null;R.holes.splice(R.holes.indexOf(b),1);const n=hole(R,b.ax,b.s,b.a0,b.a1,R.F0,max(b.y1,R.F0+2.1),true,R.q);if(!n)return null;R.box=cut(R.box,n.box,['w']);return n}
// doors and windows in the form rooms.js and houses-ai.js use; at = the frame (the solid itself, or the whole church)
function ways(R,K,off){const o=R.o,t=R.q.t;off=off||[0,0,0];
 for(const h of R.holes){const m=(h.a0+h.a1)/2,e=h.ax?o.hz:o.hx,P=d=>h.ax?[m+off[0],h.s*d+off[2]]:[h.s*d+off[0],m+off[2]],n=h.ax?[0,h.s]:[h.s,0];
  if(h.door)K.door.push({x:P(e)[0],s:h.s,w:h.a1-h.a0,h:h.y1,out:P,e,t,n,h0:h,R});
  else if(h.y0<R.F0+1.35)K.win.push({f:0,s:h.s,x:P(e)[0],w:h.a1-h.a0,ya:h.y0,yb:h.y1,in:P(e-t-.62),n})}}
const tmp=[];
function clear(own,x,z,r){const g=A.H(x,z);A.solidsNear(x,z,r+1,tmp);for(const k of tmp)if(own.indexOf(k)<0&&k.y+k.hy>g+.6&&!k.soft&&A.circleBox(x,z,r,g,k))return false;return !A.isWater(x,z)}
// can it be used, and steps down to the ground where the floor is higher. o = the frame, own = its solids
function doorOk(o,D,own){const F=o.y+o.room.F0,at=d=>X.world(o,...D.out(d));let n=0;const g0=A.H(...at(D.e+.5));if(F-g0>.45){for(n=1;n<9;n++){const g=A.H(...at(D.e+C.tread*n+.3));if(F-n*C.step-g<.4)break}if(n>=9||F-g0>C.drop+.4)return false}
 const L=n*C.tread;[D.ox,D.oz]=at(D.e+L+1.25);[D.ix,D.iz]=at(D.e-D.t-.75);D.li=D.out(D.e-D.t-.65);const g=A.H(D.ox,D.oz),near=A.H(...at(D.e+.42));if(near-F>.55||!clear(own,D.ox,D.oz,.45)||!clear(own,...at(D.e+L*.5+.42),.45))return false;
 if(n){const p=D.R,b=p.o,u=D.out(0),hw=D.w/2+.35;for(let i=1;i<=n;i++){const y1=p.F0-i*C.step,d0=D.e+(i-1)*C.tread,d1=D.e+i*C.tread,m=(D.h0.a0+D.h0.a1)/2,s=D.s;p.box.push(D.h0.ax?[m-hw,m+hw,-b.hy-2.6,y1,min(s*d0,s*d1),max(s*d0,s*d1),'q']:[min(s*d0,s*d1),max(s*d0,s*d1),-b.hy-2.6,y1,m-hw,m+hw,'q'])}p.pad=max(p.pad,L+.4);A.reach(b,b.r+L+.6)}
 return D.ok=true}
// ---------- the picture ----------
const IN=1.25,_c=new T.Color();
function faces(R,V,dy,mates){R.dim=new Set();const o=R.o,hx=o.hx,hz=o.hz,Q=R.tint,all=R.box.concat(mates||[]),wall=Q.out;
 const inside=(p,q,B)=>p[0]>=B[0]-.004&&q[0]<=B[1]+.004&&p[1]>=B[2]-.004&&q[1]<=B[3]+.004&&p[2]>=B[4]-.004&&q[2]<=B[5]+.004;
 for(const B of R.box){const l=B[6];if(l==='x')continue;for(let ax=0;ax<3;ax++)for(const s of[-1,1]){if(ax===1&&s<0&&(l==='f'||l==='q'))continue;const e=B[ax*2+(s>0?1:0)],lo=[B[0],B[2],B[4]],hi=[B[1],B[3],B[5]];
   if(l==='f'&&ax!==1)continue;if(l==='t'&&(ax!==1||s>0)&&!o.stage)continue;lo[ax]=hi[ax]=e+s*.012;let hid=false;for(const q of all)if(q!==B&&q[6]!=='x'&&inside(lo,hi,q)){hid=true;break}if(hid)continue;
   let col,k=1;const lim=ax?hz:hx,outer=ax!==1&&abs(e)>lim-.02&&sign(e)===s;
   if(l==='w'||l==='j'){if(outer)col=wall;else if(ax===1){col=l==='j'?0x4a463f:Q.edge||0xbfb6a2;k=s>0?.75:.62}else if(abs(e)>lim-R.q.t-.03&&abs(e)<lim-R.q.t+.03||l==='w'&&R.q.solid){col=Q.in;k=R.q.open?.95:IN}else{col=Q.edge||0xbfb6a2;k=.62}}
   else if(l==='p'){col=B[7]||Q.pillar||Q.in;k=ax===1?.8:IN*1.02}
   else if(l==='f'){col=Q.floor;k=R.q.open?1:.8}else if(l==='t'){col=s>0?0x2b2723:Q.ceil||0xa79f8c;k=IN*.92}
   else if(l==='q'){col=Q.step||0x8d877a;k=ax===1?1:.8}else if(l==='g'){col=(ax?e*s>0&&s===sign(e):s===sign(e))?0x2c343a:B[7]||0xaab6b8;k=1.15}
   else{col=B[7]||0x5b4632;k=ax===1?.98:.8}
   if(!outer&&!R.q.open&&(l==='w'||l==='p'||l==='t')&&ax!==1&&k>1||l==='t'&&s<0){_c.setHex(col);for(let i=0;i<8;i++)R.dim.add(Math.floor(_c.r*k*255+(i&1))<<16|Math.floor(_c.g*k*255+(i>>1&1))<<8|Math.floor(_c.b*k*255+(i>>2)))}
   face(V,B,ax,s,col,k,dy)}}}
function face(V,B,ax,s,col,k,dy){_c.setHex(col);const r=_c.r*k,g=_c.g*k,b=_c.b*k,[x0,x1,Y0,Y1,z0,z1]=B,ya=Y0+dy,yb=Y1+dy;let P,n;
 if(ax===0){const x=s>0?x1:x0;n=[s,0,0];P=s>0?[[x,ya,z1],[x,ya,z0],[x,yb,z0],[x,yb,z1]]:[[x,ya,z0],[x,ya,z1],[x,yb,z1],[x,yb,z0]]}
 else if(ax===1){const y=s>0?yb:ya;n=[0,s,0];P=s>0?[[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]]:[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]]}
 else{const z=s>0?z1:z0;n=[0,0,s];P=s>0?[[x0,ya,z],[x1,ya,z],[x1,yb,z],[x0,yb,z]]:[[x1,ya,z],[x0,ya,z],[x0,yb,z],[x1,yb,z]]}
 for(const i of[0,1,2,0,2,3])V.push([...P[i],...n,r,g,b])}
// the outside pieces again, with the holes cut out of the flat ones
let QD=null;
function skin(R){const o=R.o,b=new A.GB(),u=o.y-o.m4.elements[13];QD=QD||new T.PlaneGeometry(1,1);
 for(const q of R.pc){if(q.off)continue;if(!q.p){b[q.m](...q.a);continue}const w=q.on;
  if(w){let L=[[w.a0,w.a1,w.y0,w.y1]];for(const h of R.holes)if(h.ax===w.ax&&h.s===w.s){const n=[];for(const f of L){const a0=max(f[0],h.a0),a1=min(f[1],h.a1),y0=max(f[2],h.y0),y1=min(f[3],h.y1);if(a1-a0<.01||y1-y0<.01){n.push(f);continue}for(const g of[[f[0],a0,f[2],f[3]],[a1,f[1],f[2],f[3]],[a0,a1,f[2],y0],[a0,a1,y1,f[3]]])if(g[1]-g[0]>.03&&g[3]-g[2]>.03)n.push(g)}L=n}
   if(lum(q.c)<.27&&(L.length!==1||L[0][0]!==w.a0||L[0][1]!==w.a1||L[0][2]!==w.y0||L[0][3]!==w.y1))L=q.gone?[]:L.filter(f=>min(f[1]-f[0],f[3]-f[2])>.36);
   if(R.holes.length&&!(L.length===1&&L[0][0]===w.a0&&L[0][1]===w.a1&&L[0][2]===w.y0&&L[0][3]===w.y1)){const th=q.flat?0:w.ax?(round(q.r[1]/1.5708)&1?q.s[0]:q.s[2]):(round(q.r[1]/1.5708)&1?q.s[2]:q.s[0]);for(const f of L){const m=(f[0]+f[1])/2,y=(f[2]+f[3])/2+u,W1=f[1]-f[0],H=f[3]-f[2];
     if(q.flat)b.add(QD,q.c,w.ax?m:w.at,y,w.ax?w.at:m,0,w.ax?(w.s>0?0:Math.PI):w.s*Math.PI/2,0,W1,H,1);else b.add(W.bgeo(),q.c,w.ax?m:w.at,y,w.ax?w.at:m,0,0,0,w.ax?W1:th,H,w.ax?th:W1)}continue}}
  // a slab right through the building (log courses, plinths): only its rim is seen; a room's worth of plank or soot inside a ruin goes
  if(q.box&&abs(q.p[0])<.6&&abs(q.p[2])<.6&&abs(q.r[1])<.02&&abs(q.r[0])<.02&&q.s[0]>o.hx*1.7&&q.s[2]>o.hz*1.6){const y=q.p[1]-u;if(R.q.open&&q.s[1]<.4)continue;if(y<(R.q.wall||R.q.ceil)-.05&&y>-o.hy-.4&&!R.q.solid){if(q.s[1]>1&&q.s[0]<o.hx*2.04)continue;const sx=q.s[0]/2,sz=q.s[2]/2,h=q.s[1],e=max(.06,min(sx-o.hx,sz-o.hz));for(const s of[-1,1])for(const ax of[0,2]){if(!ax&&R.q.join&&s===-o.half)continue;let L=[[-(ax?sx:sz),ax?sx:sz]];for(const f of R.holes)if(f.ax===ax&&f.s===s&&f.y0<y+h/2&&f.y1>y-h/2){const n=[];for(const g of L){if(f.a0>g[0])n.push([g[0],min(g[1],f.a0)]);if(f.a1<g[1])n.push([max(g[0],f.a1),g[1]])}L=n}
     for(const g of L)if(g[1]-g[0]>.03){const m=(g[0]+g[1])/2,l=g[1]-g[0];b.add(W.bgeo(),q.c,ax?m:s*(sx-e/2),q.p[1],ax?s*(sz-e/2):m,0,0,0,ax?l:e,h,ax?e:l)}}continue}}
  if(R.q.open&&abs(q.p[0])<o.hx-1&&abs(q.p[2])<o.hz-1)continue;
  if(R.q.drop&&R.q.drop(q))continue;
  if(q.m)b.box(q.s[0],q.s[1],q.s[2],q.c,...q.p,...q.r);else b.add(q.g,q.c,...q.p,...q.r,...q.s)}
 return b.parts.length?W.geoVerts(b.mesh().geometry):[]}
// roof, eaves: what lies between the wall block and the extra pieces in the first drawing
function roofPart(o){const k=o.sk,V=W.geoVerts(o.geo);let n=0;if(k.ex){const b=new A.GB();k.ex(b);for(const g of b.parts)n+=g.attributes.position.count}return V.slice(k.n0,V.length-n)}
Z.roofPart=roofPart;
function draw(R,mates){const o=R.o;if(A.HEADLESS||!o.geo)return;if(!R.roofV){R.roofV=o.sk.n0===undefined?[]:roofPart(o);R.skinV=skin(R)}const V=[];faces(R,V,o.y-o.m4.elements[13],mates);let S=R.skinV;if(!o.stage)S=S.concat(R.roofV);else if(o.stage===1)S=X.cutTops(o,S);o.geo=W.vertsGeo(S.concat(V));o.wv=null;W.dirty(o)}
Z.paint=o=>draw(o.room);
const put=(R,x0,x1,y0,y1,z0,z1,c,l)=>{const b=[min(x0,x1),max(x0,x1),y0,y1,min(z0,z1),max(z0,z1),l||'o',c];R.box.push(b);if(!l||l==='o')R.tables.push(b);return b};
// nothing in front of a door or a window
function tidy(R,K,off){off=off||[0,0,0];K=K||R;const D=(B,p,r)=>hypot(cl(p[0]-off[0],B[0],B[1])-(p[0]-off[0]),cl(p[1]-off[2],B[4],B[5])-(p[1]-off[2]))<r,gone=R.box.filter(B=>(B[6]==='o'||B[6]==='p')&&B[2]<=R.F0+1.9&&(K.door.some(d=>D(B,d.out(d.e-d.t-.6),1)||D(B,d.out(d.e-d.t),.8))||K.win.some(w=>D(B,w.in,.55))));
 for(let i=0;i<gone.length;i++){const g=gone[i];for(const B of R.box)if(gone.indexOf(B)<0&&(B[6]==='o'||B[6]==='p')&&(g[8]&&g[8]===B[8]||abs(B[2]-g[3])<.03&&B[0]<g[1]&&B[1]>g[0]&&B[4]<g[5]&&B[5]>g[4]))gone.push(B)} // what stood on it goes too
 if(gone.length)R.box=R.box.filter(B=>gone.indexOf(B)<0)}
let wallN=0;const wall=(R,L)=>{wallN++;for(const B of L)B[8]=wallN;R.box.push(...L)}; // an inner wall stays or goes as one
// ---------- one house ----------
function kindOf(o){return o.style||''}
function single(o){const st=kindOf(o),q=plan(o,st);if(!q)return false;q.F=ground(o);if(q.F-(o.y-o.hy)>2.4||o.y+q.ceil-q.F<2.15)return false;if(!q.landmark)for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5)if(!clear([o,o.link],...X.world(o,i*(o.hx-.6),j*(o.hz-.6)),.2))return false;
 const R=shell(o,q);if(q.join)for(const J of q.join)R.box=cut(R.box,J,['w']);let n=R.holes.filter(h=>h.door).length;if(q.doors)while(n<q.doors&&widen(R,q.want||(h=>hash(o.x,o.z,h.a0*7+h.s*3+h.ax))))n++;
 ways(R,R);R.door=R.door.filter(D=>doorOk(o,D,[o,o.link]));if(!R.door.length&&!q.side){o.room=null;return false}if(q.fill)q.fill(R,o);tidy(R);R.door.sort((a,b)=>a.w-b.w);
 if(!q.side)X.graph(o);if(!q.side&&R.g&&!R.g.ok[0].some(v=>v)){o.room=null;return false}
 o.door=R.door.map(D=>{const l=D.out(D.e);return D.n[1]?[l[0],l[1],D.w,2.1,null,R.F0-(A.H(...X.world(o,l[0],l[1]))-o.y)]:null}).filter(Boolean);if(!o.door.length)o.door=null;draw(R);if(!q.side){X.list.push(o);R.i=X.list.length-1}Z.list.push(o);return true}
const WOOD=0x6b5238,DW=0x4a3826;
function plan(o,st){const k=o.sk||{},h1=hash(o.x,o.z,1),h2=hash(o.x,o.z,2),col=k.col,H=o.hy;
 if(st==='izba'||st==='shed'){const shed=st==='shed';return {t:.26,ceil:H-.02,low:1,sill:C.low,doors:1,tint:{out:col,in:shed?0x6f5c42:h2<.5?0xc9c3b2:0x8c7352,floor:0x5e4c36,ceil:0x6b5640,edge:0x6a553a},fill(R){const F=R.F0,ix=o.hx-.26,iz=o.hz-.26;if(shed){put(R,-ix,-ix+1.5,F,F+.9,-iz,iz*.2,0x9a8654);put(R,ix-.9,ix,F,F+.7,-iz,-iz+1.2,0x7d6847);return}
   const D=R.door[0],s=D&&D.x>0?1:-1; // the big stove stands beside the door, the table in the corner across from it under the icon
   put(R,-s*.1,-s*1.75,F,F+1.55,-iz+.05,-iz+1.9,0xcfc8b8);put(R,-s*.45,-s*1.3,F+1.55,H-.05,-iz+.1,-iz+.8,0xcfc8b8);put(R,-s*.5,-s*1.3,F+.5,F+1.05,-iz+1.9,-iz+1.93,0x1d1814);
   put(R,-s*(ix-.35),-s*(ix-1.15),F+.68,F+.76,iz-1.9,iz-.5,WOOD);for(const i of[0,1])put(R,-s*(ix-.45),-s*(ix-1.05),F,F+.68,iz-1.8+i*1.2,iz-1.7+i*1.2,DW);
   put(R,-s*ix,-s*(ix-.06),F+1.75,F+2.15,iz-.5,iz-.1,0xa8843a);put(R,s*ix,s*(ix-1.9),F,F+.5,iz-1,iz,0x8f8a7c);put(R,s*ix,s*(ix-.6),F,F+.6,-iz,-iz+1.1,DW)}}}
 if(st==='barn'){const ez=o.hz*.35,ex=o.hx*.45,b=o.hy;return {t:.4,ceil:min(H-.05,4.2-H+.3),doors:1,sill:1,tint:{out:col,in:0x8a8068,floor:0x6d5d42,ceil:0x5d4a34,edge:0x5a4a36},
   more:[[2,-1,-.8,.8,-H,-H+2.6,true],[2,-1,ex,ex+.8,-H+1.3,-H+2.3,false],[2,-1,-ex-.8,-ex,-H+1.3,-H+2.3,false],[0,1,-ez,-ez+.8,-H+1.3,-H+2.3,false],[0,-1,-ez,-ez+.8,-H+1.3,-H+2.3,false],[2,1,-ex-.8,-ex,-H+1.3,-H+2.3,false]],
   fill(R){const F=R.F0,ix=o.hx-.4,iz=o.hz-.4;for(const s of[-1,1]){put(R,s*ix*.5-.1,s*ix*.5+.1,F,R.q.ceil,-.1,.1,DW,'p');put(R,-ix,ix,R.q.ceil-.2,R.q.ceil,s*iz*.5-.1,s*iz*.5+.1,DW)}
    const s=h2<.5?-1:1;put(R,s*ix*.55,s*(ix-1.4),F,F+1.5,-iz*.55,iz*.35,0xa89250);put(R,s*ix*.62,s*(ix-1.6),F+1.5,F+2.2,-iz*.4,iz*.2,0xb39d5a);put(R,-s*(ix-1.4),-s*(ix-2.4),F,F+.5,-.5,.7,0x9a8448);put(R,-s*ix,-s*(ix-1.3),F,F+.75,-iz,-iz+1.1,WOOD)}}}
 if(st==='cottage')return {t:.35,ceil:min(H-.05,F2(o,2.9)),doors:2,maxDoors:2,sill:1,tint:{out:col,in:[0x9a8f78,0x7f8a78,0x9a7f6c,0x8a8a92,0xa39a80][floor(h2*5)%5],floor:0x6b5238,ceil:0x8a7f6c,edge:0xb5ab96},fill(R){const F=R.F0,ix=o.hx-.35,iz=o.hz-.35,c=R.q.ceil,s=h1<.5?-1:1,x=s*ix*.25; // a wall with a doorway parts kitchen and bedroom
   if(ix>3&&iz>2.3){let L=[[x-.08,x+.08,F,c,-iz,iz,'p',0x9a907b]];L=cut(L,[x-1,x+1,F,F+2.1,-.6,.6]);wall(R,L)}
   for(let i=1;i<3;i++)put(R,-ix,ix,c-.16,c,-iz+2*iz*i/3-.08,-iz+2*iz*i/3+.08,DW);
   put(R,-s*ix,-s*(ix-.6),F,F+1.2,-.8,.8,0x7d7362);put(R,-s*ix,-s*(ix-.5),F+1.2,c,-.4,.4,0x7d7362);put(R,-s*(ix-1.7),-s*(ix-2.5),F+.68,F+.76,-.7,.7,WOOD);for(const i of[-.55,.55])put(R,-s*(ix-1.8),-s*(ix-2.4),F,F+.68,i-.05,i+.05,DW);
   put(R,s*ix,s*(ix-1),F,F+.52,-iz,-iz+1.95,0x8f8a7c);put(R,s*ix,s*(ix-.55),F,F+1.8,iz-1.2,iz,DW)}};
 if(st==='shell')return {t:.5,ceil:H,open:1,doors:2,maxDoors:3,dark:.125,sill:C.sill,skip:(p,w)=>p.c!==0x1b1a19&&p.c!==0x2a2420,tint:{out:col,in:0x5e544a,floor:0x6b6258,edge:0x584e45,pillar:0x7a4336},fill(R){const F=R.F0,ix=o.hx-.5,iz=o.hz-.5;R.q.open=1;
   for(let k=0;k<7;k++){const a=(hash(o.x,o.z,10+k)*2-1)*(ix-.9),b=(hash(o.x,o.z,20+k)*2-1)*(iz-.9),w=.6+hash(o.x,o.z,30+k)*1.3,d=.5+hash(o.x,o.z,40+k)*1,h=k%3===0?.95+.4*hash(o.x,o.z,50+k):.2+.28*hash(o.x,o.z,50+k);put(R,a-w,a+w,F,F+h,b-d,b+d,[0x74695d,0x7a4a3a,0x5c534a][k%3]);if(h>.8)put(R,a-w-.5,a+w+.5,F,F+.42,b-d-.5,b+d+.5,0x665b50)}
   if(o.hx>5.5){const x=(h1<.5?-1:1)*ix*.3;let L=[[x-.2,x+.2,F,F+2.2+h2*2,-iz,iz,'p',0x6b5a4c]];L=cut(L,[x-1,x+1,F,F+9,-.9,1.1]);wall(R,L)}}}; // what is left of an inner wall
 if(st==='school'||st==='station'){return {t:.4,ceil:min(H-.05,F2(o,4.1)),doors:2,maxDoors:2,sill:C.sill,more:[[2,-1,-.65,.65,-H,-H+2.7,true]],tint:{out:col,in:0xb9b7a4,floor:0x6b5238,ceil:0xb5ae9b,edge:0xbfb6a2},fill(R){const F=R.F0,ix=o.hx-.4,iz=o.hz-.4,X0=st==='school'?.32:.4;
   for(const s of[-1,1]){let L=[[s*ix*X0-.1,s*ix*X0+.1,F,R.q.ceil,-iz,iz,'p',0xa9a793]];L=cut(L,[s*ix*X0-1,s*ix*X0+1,F,F+2.2,-.8,.8]);wall(R,L);
    if(st==='school'){for(let r=0;r<3;r++)for(const i of[-1,1])put(R,s*(ix*X0+1.6+r*1.5),s*(ix*X0+2.1+r*1.5),F,F+.74,i*iz*.45-.65,i*iz*.45+.65,0x3f4a3c);put(R,s*(ix*X0+.12),s*(ix*X0+.16),F+1,F+2.1,iz*.35,iz*.35+1.8,0x23282a)}
    else for(const i of[-1,1])put(R,s*(ix*X0+1.2),s*(ix*X0+3.2),F,F+.5,i*(iz-1.8)-.25,i*(iz-1.8)+.25,WOOD)}}}}
 if(st==='desert'||st==='tin'||st==='hooch'){const j=o.link&&o.half,des=st==='desert',wall=des?undefined:st==='tin'?-H+2.7-.02:-H+2.6;
  return {t:des?.4:.16,ceil:des?min(H-.05,F2(o,2.95)):wall-.06,top:des?undefined:wall,wall,sill:C.low,side:o.half===1,noOwnDoor:0,doors:o.half===1?0:1,more:st==='hooch'?[-1,1].map(s=>[2,s,-o.hx+.4,o.hx-.4,-H+1.25,-H+2.1,false]):null,join:j?[[o.half<0?o.hx-1:-o.hx-1,o.half<0?o.hx+1:-o.hx+1,-H+.1,(des?min(H-.05,F2(o,2.95)):wall)-.35,-o.hz+.7,o.hz-.7]]:null,
   tint:des?{out:col,in:0xcfc6b2,floor:0x9c8a68,ceil:0x8a7452,edge:0xb8ab90}:{out:st==='tin'?0xa99a7c:0x9a8964,in:st==='tin'?0x9c8f74:0x857552,floor:st==='tin'?0x7d6a50:0x6e5b42,ceil:0x5c5346,edge:0x5a4a38},
   fill(R){const F=R.F0,ix=o.hx-.4,iz=o.hz-.4,s=o.half===1?1:-1;if(st==='hooch'){for(const z of[-1,1])put(R,s*ix,s*(ix-1.9),F,F+.45,z*(iz-.1),z*(iz-.9),0x5f6448);return}put(R,s*ix,s*(ix-.85),F,F+(des?.42:.5),-iz,-iz+1.9,des?0x8a5a42:0x8c7748);put(R,s*ix,s*(ix-.7),F,F+.75,iz-1.2,iz-.3,WOOD)}}}
 return null}
const F2=(o,h)=>h-o.hy+.3; // h metres above the ground at the middle, in the building's own height
// ---------- a church, or another landmark made of several blocks: every block a room of its own, joined where they touch ----------
// ps = its solids; kind: cath, prot, orth, italian, mosque, farm, mill, works
function complex(ps,kind){ps=ps.filter(o=>o.sk&&o.geo||A.HEADLESS&&o.sk);if(!ps.length)return null;const a=ps.slice().sort((p,q)=>q.hx*q.hz*(q.tower?.2:1)-p.hx*p.hz*(p.tower?.2:1))[0],inn=/farm|mill|works/.test(kind);
 {const near=(p,g)=>{const l=X.local(p,g.x,g.z);return abs(l[0])<p.hx+g.hx+.4&&abs(l[1])<p.hz+g.hz+.4},S=[a];for(let i=0;i<S.length;i++)for(const g of ps)if(S.indexOf(g)<0&&near(S[i],g))S.push(g);ps=S} // a bell tower on its own stays shut
 let F=-1e9;for(const o of ps)F=max(F,ground(o));let lo=1e9;for(const o of ps)lo=min(lo,A.H(o.x,o.z));if(F-lo>2.6)return null;
 const K={x:a.x,z:a.z,y:a.y,c:a.c,s:a.s,yaw:a.yaw,hx:0,hz:0,hy:a.hy,r:0,alive:true,whole:1,parts:ps,kind:'church',link:null},R=K.room={o:K,whole:K,win:[],door:[],post:[],tables:[],box:[],noStair:1,hall:1,F0:F-a.y,F1:1e3,top:0,sd:1,st:{xa:9e3,xb:9e3+1,zt:9e3,zb:9e3+1},pad:0,tint:{}};
 const I=ps.map(o=>{const l=X.local(K,o.x,o.z),T0=!!o.tower||kind==='mosque'&&o.hx<3,m=min(o.hx,o.hz),thin=m<1.3,t=thin?m-.05:T0?cl(m*.27,.55,1.1):kind==='orth'?1:inn?.45:.55,st=o.tower&&o.tower.stump||9,ce=T0?min(st-2,7)-o.hy:kind==='farm'?F2(o,3):kind==='mill'?F2(o,3.4):kind==='works'?F2(o,3.5):o.hy-.22;return {o,l,T:T0,t,thin,ce,cw:ce+o.y}});
 const col=a.sk.col,tint=kind==='orth'?{in:0xc9c2ae,floor:0x8d8674,ceil:0xb9b29c,pillar:0xcdbf98}:kind==='mosque'?{in:0xddd6c6,floor:0x7a4a3a,ceil:0xd2cab8,pillar:0xe2dccd}:kind==='italian'?{in:0xd8cfb9,floor:0x9a8f7c,ceil:0x8a7452,pillar:0xd2c8b0}:kind==='works'?{in:0x6a4a3c,floor:0x6b6258,ceil:0x5a534b,pillar:0x7d4032}:inn?{in:0xa99f88,floor:0x6f665a,ceil:0x6b5640,pillar:0x8c8372}:{in:0xb9b09a,floor:0x837d70,ceil:0xa9a08b,pillar:0xa79c86};
 const seen=[];for(const p of I){const o=p.o,q={F,ceil:p.ce,t:p.t,solid:p.T||inn&&kind!=='farm'||0,sill:C.sill,high:3.5,deep:p.thin?m2(o):0,tint:Object.assign({out:o.sk.col,edge:0x9d947f},tint),noOwnDoor:1,doorTest:inn?(d,w)=>w.y0<F-o.y+.35:null};if(p.T||kind==='mill'||kind==='works')q.solid=1;p.q=q;shell(o,q);const r=o.room;r.whole=K;r.lx=p.l;r.lys=o.y-K.y;
  if(p.thin)r.box=r.box.filter(B=>B[6]!=='f');}
 // where two blocks meet
 for(const p of I)for(const g of I){if(p===g)continue;const ph=[p.o.hx,p.o.hz],gh=[g.o.hx,g.o.hz];for(let ax=0;ax<2;ax++)for(const s of[-1,1]){const w=p.l[ax]+s*(ph[ax]-p.t/2),glo=g.l[ax]-gh[ax]+g.t,ghi=g.l[ax]+gh[ax]-g.t;if(w<glo-.95||w>ghi+.95)continue;const b=1-ax,l0=max(p.l[b]-ph[b]+p.t,g.l[b]-gh[b]+g.t),l1=min(p.l[b]+ph[b]-p.t,g.l[b]+gh[b]-g.t),L=l1-l0-.7;if(L<.85)continue;
   const y1=min(p.cw,g.cw)-.45-p.o.y,y0=p.o.room.F0,nA=ax===1&&L>6&&!p.T&&!g.T?max(2,round(L/3.9)):1;let e0=l0+.35;const pw=.75,w1=(L-(nA-1)*pw)/nA;
   for(let i=0;i<nA;i++){const c=(e0+i*(w1+pw))-p.l[b],d=c+w1,u=w-p.l[ax],H=ax===0?[u-p.t/2-.03,u+p.t/2+.03,y0,y1,c,d]:[c,d,y0,y1,u-p.t/2-.03,u+p.t/2+.03];const R1=p.o.room;R1.box=cut(R1.box,H,['w']);R1.holes=R1.holes.filter(h=>!(h.ax===(ax?2:0)&&h.s===s&&h.a0<d&&h.a1>c));
    if(w1>1.6&&y1-y0>2.4)for(const e of[0,1])for(const [r,k]of[[.5,.3],[.24,.75]]){const a0=e?d-r:c,B=ax===0?[H[0],H[1],y1-k,y1,a0,a0+r]:[a0,a0+r,y1-k,y1,H[4],H[5]];R1.box.push([...B,'p'])}}}} // stepped shoulders, so the openings read as arches
 // painted openings that now lie inside another block are gone
 for(const p of I)p.o.room.holes=p.o.room.holes.filter(h=>{const o=p.o,e=(h.ax?o.hz:o.hx)*h.s,m=(h.a0+h.a1)/2,c=h.ax?[p.l[0]+m,p.l[1]+e+h.s*.5]:[p.l[0]+e+h.s*.5,p.l[1]+m];return !I.some(g=>g!==p&&abs(c[0]-g.l[0])<g.o.hx-.05&&abs(c[1]-g.l[1])<g.o.hz-.05)});
 for(const p of I){const r=p.o.room,rects=seen.map(g=>[g.l[0]-p.l[0]-g.o.hx+g.t,g.l[0]-p.l[0]+g.o.hx-g.t,-99,r.F0+.5,g.l[1]-p.l[1]-g.o.hz+g.t,g.l[1]-p.l[1]+g.o.hz-g.t]);for(const q of rects)r.box=cut(r.box,q,['f']);seen.push(p)}
 // at least two ways in
 const count=()=>I.reduce((n,p)=>n+p.o.room.holes.filter(h=>h.door).length,0);for(let k=0;k<8&&count()<(inn?3:2);k++){const L=I.filter(p=>!p.T).sort((x,y)=>y.o.room.holes.length-x.o.room.holes.length);let ok=false;for(const p of L)if(widen(p.o.room,h=>(h.ax?10:0)+h.s*(k%2?-3:3)-abs(h.a0+p.l[0]+3)*.1)){ok=true;break}if(!ok)break}
 for(const p of I)ways(p.o.room,R,[p.l[0],0,p.l[1]]);
 for(const p of I){K.hx=max(K.hx,abs(p.l[0])+p.o.hx);K.hz=max(K.hz,abs(p.l[1])+p.o.hz);R.top=max(R.top,p.cw-K.y)}K.r=hypot(K.hx,K.hz);
 R.door=R.door.filter(D=>doorOk(K,D,ps));if(!R.door.length){for(const o of ps)o.room=null;return null}
 furnish(I,K,kind);for(const p of I)tidy(p.o.room,R,[p.l[0],0,p.l[1]]);
 R.zone=(x,z)=>I.some(p=>abs(x-p.l[0])<p.o.hx&&abs(z-p.l[1])<p.o.hz);
 const gather=()=>{R.box=[];for(const p of I){if(!p.o.alive)continue;const dy=p.o.y-K.y;for(const B of p.o.room.box)R.box.push([B[0]+p.l[0],B[1]+p.l[0],B[2]+dy,B[3]+dy,B[4]+p.l[1],B[5]+p.l[1],B[6],B[7]])}};gather();R.gather=gather;
 R.door.sort((a,b)=>(a.R.o===a?0:1)-(b.R.o===a?0:1));X.graph(K);
 for(const p of I)if(!A.HEADLESS){const r=p.o.room;r.mates=()=>I.filter(g=>g!==p).flatMap(g=>g.o.room.box.filter(B=>B[6]==='w'||B[6]==='p').map(B=>{const dx=g.l[0]-p.l[0],dz=g.l[1]-p.l[1],dy=g.o.y-p.o.y;return[B[0]+dx,B[1]+dx,B[2]+dy,B[3]+dy,B[4]+dz,B[5]+dz,B[6]]}));glass(r,kind);draw(r,r.mates())}
 X.list.push(K);R.i=X.list.length-1;Z.churches.push(K);for(const D of R.door){const o=D.R.o,h=D.h0;if(h.ax===2&&!o.tower)(o.door=o.door||[]).push([(h.a0+h.a1)/2,h.s*o.hz,h.a1-h.a0,2.1,null,max(0,o.y+D.R.F0-A.H(...X.world(o,(h.a0+h.a1)/2,h.s*o.hz)))])}return K}
const m2=o=>min(o.hx,o.hz)*2;
// what the bombs left of the leaded glass, in the upper part of some windows
function glass(r,kind){if(/farm|mill|works|mosque/.test(kind))return;const o=r.o;for(const h of r.holes){if(h.door||h.y1-h.y0<2.2||hash(o.x+h.a0*3,o.z+h.y0,h.s+h.ax)<.35)continue;const e=(h.ax?o.hz:o.hx)*h.s-h.s*.3,y0=r.F0+2.35+hash(o.x,o.z,h.a0)*.8;if(h.y1-y0<.5)continue;const c=[0xa9b8bb,0xb3a98a,0x93a7ab,0xa88f86][floor(hash(o.x,o.z+h.a0,h.a1)*4)%4];r.box.push(h.ax?[h.a0,h.a1,y0,h.y1,e-.03,e+.03,'g',c]:[e-.03,e+.03,y0,h.y1,h.a0,h.a1,'g',c])}}
function furnish(I,K,kind){const big=I.filter(p=>!p.T&&!p.thin).sort((a,b)=>b.o.hx*b.o.hz-a.o.hx*a.o.hz)[0];if(!big)return;const R=big.o.room,F=R.F0,o=big.o,ix=o.hx-big.t,iz=o.hz-big.t,top=big.ce,pil=(x,z,w)=>{put(R,x-w,x+w,F,top,z-w,z+w,0,'p');put(R,x-w-.12,x+w+.12,F,F+.4,z-w-.12,z+w+.12,0,'p');put(R,x-w-.15,x+w+.15,top-.5,top,z-w-.15,z+w+.15,0,'p')};
 if(kind==='farm'){for(const x of[-ix*.36,ix*.36]){let L=[[x-.12,x+.12,F,top,-iz,iz,'p',0x9a907b]];L=cut(L,[x-1,x+1,F,F+2.1,-.9,.9]);wall(R,L)}put(R,-ix,-ix+.7,F,F+1.3,-1.1,1.1,0x7d7362);put(R,-ix+2.2,-ix+3.4,F+.7,F+.78,-1,1,WOOD);put(R,-ix+2.6,-ix+3,F,F+.7,-.7,.7,DW);put(R,ix-2,ix,F,F+.55,-iz,-iz+1.1,0x8f8a7c);put(R,ix-.6,ix,F,F+1.9,.6,2,DW);return}
 if(kind==='mill'||kind==='works'){for(const p of I){if(p.T||p.thin)continue;const r=p.o.room,jx=p.o.hx-p.t,jz=p.o.hz-p.t,n=max(1,round(jx/3.4));for(let i=1;i<n*2;i+=1)if(jz>3)for(const z of jz>6?[-jz*.36,jz*.36]:[0]){const x=-jx+jx*2*i/(n*2);put(r,x-.22,x+.22,r.F0,p.ce,z-.22,z+.22,0,'p')}for(let k=0;k<5;k++){const x=(hash(p.o.x,p.o.z,k)*2-1)*(jx-1.6),z=(hash(p.o.z,p.o.x,k)*2-1)*(jz-1.4),h=kind==='mill'?.85:k%2?.45:1.1;put(r,x-.8,x+.8,r.F0,r.F0+h,z-.5,z+.5,kind==='mill'?0xa39a80:[0x7a4a3a,0x6b6258][k%2])}}return}
 const along=ix>=iz?0:1,L0=along?iz:ix,S0=along?ix:iz,P=(u0,u1,y0,y1,v0,v1,c,l)=>along?put(R,v0,v1,y0,y1,u0,u1,c,l):put(R,u0,u1,y0,y1,v0,v1,c,l);
 if(kind==='mosque'){for(const x of[-2.5,2.5])for(const z of[-2.5,2.5])pil(x,z,.28);put(R,-.8,.8,F,F+2.4,-iz,-iz+.12,0x3e6a5a);put(R,1.5,2.4,F,F+1.3,-iz,-iz+1.6,WOOD);return}
 // big churches carry their vault on two rows of pillars
 if(S0>7.5){const n=max(2,round(L0*2/6)),v=kind==='orth'?S0*.42:S0*.46;for(let i=0;i<n;i++)for(const s of[-1,1]){const u=-L0+L0*2*(i+.5)/n;along?pil(s*v,u,kind==='orth'?.95:.45):pil(u,s*v,kind==='orth'?.95:.45)}}
 // the altar end: away from the tower door, where the choir is
 const e=kind==='italian'?-1:1,ch=kind==='italian'?big:I.filter(p=>!p.T&&!p.thin&&p.o.hx>1.7&&p.o.hz>2.4).sort((a,b)=>(b.l[0]+b.o.hx*.2)-(a.l[0]+a.o.hx*.2))[0]||big,rc=ch.o.room,cx=(along?ch.o.hz:ch.o.hx)-ch.t,cz=(along?ch.o.hx:ch.o.hz)-ch.t,Fc=rc.F0,Q=(u0,u1,y0,y1,v0,v1,c)=>along?put(rc,v0,v1,y0,y1,e*u0,e*u1,c):put(rc,e*u0,e*u1,y0,y1,v0,v1,c);
 if(kind==='orth'){const h=min(7,top-F-1);for(const s of[-1,1]){P(L0*.62,L0*.62+.25,F,F+h,s*1,s*S0*.98,0x8a6a34);for(let k=0;k<4;k++)for(let r=0;r<2;r++){const v=s*(2.2+k*(S0-3)/4);P(L0*.62-.05,L0*.62,F+.9+r*2.6,F+2.9+r*2.6,v-.55,v+.55,[0x6d3a2c,0x3f5560,0x7a6a3a][(k+r)%3])}}P(L0*.62,L0*.62+.25,F+3,F+h,-1.1,1.1,0x8a6a34);}
 else{const w=min(1.7,cz-.7);Q(cx-2.9,cx,Fc,Fc+.18,-cz+.02,cz-.02,0x8f887a);Q(cx-1.5,cx-.5,Fc+.18,Fc+1.15,-w*.65,w*.65,kind==='prot'?WOOD:0xb7ae9a);if(kind!=='prot'){Q(cx-1.53,cx-.47,Fc+1.15,Fc+1.2,-w*.7,w*.7,0xe0dccd);for(const s of[-1,1])Q(cx-1,cx-.92,Fc+1.2,Fc+1.65,s*w*.5-.04,s*w*.5+.04,0xb08a3c);const y=min(rc.q.ceil-.4,Fc+3.6);Q(cx-.14,cx-.06,y-1.7,y,-.07,.07,0x3f2f22);Q(cx-.14,cx-.06,y-.6,y-.46,-.5,.5,0x3f2f22)}
  if(kind!=='prot'&&cz>2.6)for(const s of[-1,1])Q(cx-3.2,cx-3.1,Fc,Fc+.85,s*.9,s*(cz-.9),0x5a4632)} // the communion rail
 // pews in two blocks with a way down the middle and along the walls; some have been thrown about or burnt for warmth
 if(kind!=='orth'){const v1=min(S0-(S0<4?1.28:1.35),S0>7.5?S0*.46-.8:9),same=ch===big,u0=-L0+(L0>5?2.6:1.7),u1=L0-(same?4.6:2.2);if(v1>1.3)for(let u=u0,k=0;u<u1;u+=1.15,k++)for(const s of[-1,1]){if(hash(o.x+k,o.z,s+4)<.2)continue;const f=e;P(f*u-.22,f*u+.22,F,F+.45,s*.85,s*v1,0x5f4630);P(f*(u-.26)-.04,f*(u-.26)+.04,F,F+.92,s*.85,s*v1,0x553e2a)}
  const pu=e*(L0-(same?4:1.4));P(pu-.5,pu+.5,F,F+1.9,S0-1.15,S0-.15,0x4c3826);P(-e*(L0-1.2)-.35,-e*(L0-1.2)+.35,F,F+.95,-S0+.5,-S0+1.2,0x9b917d)}} // pulpit and font
// a tower that was shot off: what is left keeps its room
Z.broke=function(o,y0){const R=o.room;if(!R)return;const d=y0-o.y;for(const B of R.box){B[2]+=d;B[3]+=d}R.F0+=d;R.top+=d;R.q.ceil+=d;for(const h of R.holes){h.y0+=d;h.y1+=d}R.box=R.box.filter(B=>B[2]<o.hy-.1);for(const B of R.box)B[3]=min(B[3],o.hy);if(R.whole)R.whole.room.gather()};
// ---------- which buildings ----------
const real=M=>M.real&&A.realTown;
Z.group=function(kind,f){const n=A.solids.length,r=f();Z.pend.push([kind,A.solids.slice(n).filter(o=>o.kind==='landmark')]);return r};Z.pend=[];
const CHK={carentan:'cath',sme:'cath',foy:'cath',driel:'cath',smdm:'cath',madeleine:'cath',vierville:'cath',ingouf:'farm',mestrenger:'mill',gerhardt:'works',uspensky:'orth'};Z.kinds=CHK;
Z.begin=()=>{Z.pend=[];Z.list=[];Z.churches=[];X.list=[]};
{const k=A.realFeats.kerkje;A.realFeats.kerkje=function(){return Z.group('prot',()=>k.apply(this,arguments))}}
{const c=A.tobruk.church;A.tobruk.church=function(){return Z.group('italian',()=>c.apply(this,arguments))}}
Z.convert=function(M){if(!C.on||X.off)return;Z.list=[];Z.churches=[];X.quiet=1;for(const [k,ps]of Z.pend)if(k)complex(ps,k);Z.pend=[];
 const P=M.points.map(p=>Array.isArray(p)?[p[1]-A.HALF,p[2]-A.HALF]:[p.x,p.z]),L=[];for(const o of A.solids){if(!o.style||o.room||!o.alive||o.half===1||o.kind!=='house')continue;let d=1e9;for(const p of P)d=min(d,hypot(p[0]-o.x,p[1]-o.z));if(d<C.near)L.push([d,o])}
 L.sort((a,b)=>a[0]-b[0]||a[1].x-b[1].x);const mx=A.tropical?C.hutMax:A.desert?C.desertMax:C.max;let n=0;for(const [,o]of L){if(n>=mx)break;if(o.style==='shed'&&n%4!==3&&L.length>mx)continue;if(single(o)){n++;if(o.link&&o.half===-1)single(o.link)}}
 for(const o of A.solids)if(o.tear){delete o.tear;if(o.alive&&!o.stage)A.crumble.open(o)}X.quiet=0};
})(window.AH);
