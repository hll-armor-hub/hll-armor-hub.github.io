// Houses you can walk into (Kevin, 12-29: "do it yeah"): real doors, windows to shoot from, stairs and an upstairs. First on Carentan.
// A house keeps its place, size, colours and front from realtown.js; this file swaps its solid block for walls, floors, stairs and furniture.
// ONE list of boxes per house is used for everything: what you see, what stops a shot, a blast and a look (A.rayBox), and what stops a man (A.walk).
// Everything comes from the house's own place on the map, never from a die, so every player in a shared match has the same rooms. All numbers in C.
// For other files: A.inHouse(x,y,z) = null or {o,up,open}; A.floorAt(x,z,y) = ground, or the room floor under somebody at height y;
// s.hs = a soldier who holds or clears a house (others leave him alone). Loaded after realtown.js; the soldiers' part is houses-ai.js.
(function(A){'use strict';
const T=THREE,W=A._w,{abs,min,max,hypot,floor,sin,cos,round,sign}=Math,cl=A.clamp;
const C=A.ROOMS={maps:{carentan:{near:105,max:56},other:{near:170,max:44}},wall:.3,slab:.24,step:.55,tall:1.3,man:.38,you:.45,stairW:1.25,run:3.9,sill:.92,sat:1.25};
const hash=(x,z,k)=>{const v=sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-floor(v)};
const X=A.rooms={list:[],C};
// ---------- the plan of one house, in its own frame: x along the front, z out of the front door, y up from the middle of its block ----------
// a box: [x0,x1,y0,y1,z0,z1,look]. look: w outer wall, p inner wall, f floor, t top storey, s stairs, r rail, o furniture, c chimney, j torn edge
function wallRun(L,ax,at,th,u0,u1,y0,y1,holes,look){ // a wall along x (ax 0) or z (ax 2) with openings [ua,ub,ya,yb]
 const put=(a,b,c,d)=>{if(b-a>.02&&d-c>.02)L.push(ax===0?[a,b,c,d,at-th/2,at+th/2,look]:[at-th/2,at+th/2,c,d,a,b,look])};
 const H=holes.filter(h=>h[1]>u0&&h[0]<u1&&h[3]>y0&&h[2]<y1).sort((a,b)=>a[0]-b[0]);let u=u0;for(const h of H){put(u,h[0],y0,y1);put(h[0],h[1],y0,max(y0,h[2]));put(h[0],h[1],min(y1,h[3]),y1);u=h[1]}put(u,u1,y0,y1)}
function plan(o){const q=o.hb,{w,h,d,fl,st,h1,h2}=q,fh=h/fl,hx=w/2,hz=d/2,y0=-h/2,t=C.wall,R=o.room={o,win:[],door:[],post:[],tables:[]},L=R.box=[],k0=Math.max(2,round(w/3.1));
 let hi=-1e9,lo=1e9;for(const i of[-1,-.5,0,.5,1])for(const j of[-1,-.5,0,.5,1]){const g=A.H(...world(o,i*hx,j*hz));hi=max(hi,g);lo=min(lo,g)}
 const F0=R.F0=hi+.06-o.y,F1=R.F1=y0+fh+.08,top=R.top=fl>2?y0+2*fh:h/2;R.lo=lo-o.y;if(F0>y0+.85||F1-F0<2.5)return null;
 const sd=R.sd=h2<.5?-1:1,ix=hx-t,iz=hz-t,xa=sd>0?ix-C.stairW:-ix,xb=sd>0?ix:-ix+C.stairW; // the stairs run along one side wall and climb to the back
 const zt=-iz+1.15,zb=zt+C.run;R.st={xa,xb,zt,zb};if(zb>iz-1.15)return null;
 const xs=(xa+xb)/2,FW=[[],[]],BW=[[],[]],win=(f,s,x,ww,ya,yb)=>{(s>0?FW:BW)[f].push([x-ww/2,x+ww/2,ya,yb]);R.win.push({f,s,x,w:ww,ya,yb})},door=(s,x,ww)=>{(s>0?FW:BW)[0].push([x-ww/2,x+ww/2,F0,max(F0+2.05,y0+2.35)]);R.door.push({s,x,w:ww,h:max(F0+2.05,y0+2.35)})};
 // front: the same openings front() used to paint
 if(st==='shop'){const m=w>9?2:1,sw=w/m;for(let k=0;k<m;k++){const x=-w/2+sw*(k+.5);win(0,1,x-sw*.14,sw*.5,max(y0+.55,F0+.72),y0+2.42);if(k===0||m<2)door(1,x+sw*.27,1.15);else win(0,1,x+sw*.27,sw*.17,F0+C.sill,y0+2.35)}}
 else{const kd=floor(h1*k0);for(let k=0;k<k0;k++){const x=-w/2+w*(k+.5)/k0;if(k===kd)door(1,x,1.2);else win(0,1,x,min(1.15,w/k0*.42),max(y0+fh*.26,F0+C.sill),y0+fh*.78)}}
 for(let k=0;k<k0;k++)win(1,1,-w/2+w*(k+.5)/k0,min(1.15,w/k0*.42),max(y0+fh*1.26,F1+C.sill),y0+fh*1.78);
 // back: a door into the yard, away from the stairs, and windows
 const bn=max(1,k0-1),bx=k=>-w/2+w*(k+.5)/bn,xp=R.xp=w>9.6?-w/2+w*round(k0/2)/k0-sd*.0:null;let kb=0,bd=1e9;for(let k=0;k<bn;k++){if(abs(bx(k)-xs)<C.stairW/2+.65)continue;const e=abs(bx(k)+sd*w*.12);if(e<bd){bd=e;kb=k}}if(bd>1e8){R.noBack=1}else door(-1,bx(kb),1.15);
 for(let f=0;f<2;f++)for(let k=0;k<bn;k++){const x=bx(k),b=f?F1:F0;if(!f&&(k===kb||abs(x-xs)<C.stairW/2+.5)||hash(q.h3*60,k+f*5,2)>=.75||f&&xp!==null&&abs(x-xp)<.75)continue;win(f,-1,x,.95,max(y0+fh*(f+.29),b+C.sill),y0+fh*(f+.71))}
 for(const s of[1,-1]){const O=s>0?FW:BW;wallRun(L,0,s*(hz-t/2),t,-hx,hx,-h/2,y0+fh,O[0],'w');wallRun(L,0,s*(hz-t/2),t,-hx,hx,y0+fh,top,O[1],'w')}
 for(const s of[1,-1])L.push([s>0?hx-t:-hx,s>0?hx:-hx+t,-h/2,top,-iz,iz,'w']);
 // floors: ground floor, then upstairs with a hole over the stairs, then the ceiling or the closed top storey
 const S=C.slab;L.push([-ix,ix,-h/2-.6,F0,-iz,iz,'f']);
 if(sd>0)L.push([-ix,xa,F1-S,F1,-iz,iz,'f']);else L.push([xb,ix,F1-S,F1,-iz,iz,'f']);L.push([xa,xb,F1-S,F1,-iz,zt,'f'],[xa,xb,F1-S,F1,zb,iz,'f']);
 if(fl>2)L.push([-hx,hx,top,h/2,-hz,hz,'t']);else L.push([-ix,ix,top-.16,top,-iz,iz,'t']);
 const n=10;for(let i=0;i<n;i++)L.push([xa,xb,F0,F0+(F1-F0)*(i+1)/n,zb-C.run*(i+1)/n,zb-C.run*i/n,'s']);
 const xr=sd>0?xa:xb;L.push([xr-.05,xr+.05,F1,F1+.85,zt,zb,'r'],[xa,xb,F1,F1+.85,zb,zb+.1,'r']);
 // inner walls: a back room behind the foot of the stairs in deep houses, two rooms upstairs in wide ones
 if(iz-(zb+1.5)>2.6){const z=R.zp=zb+1.35;wallRun(L,0,z,.16,-ix,ix,F0,F1-S,[[sd>0?ix-1.35:-ix,sd>0?ix:-ix+1.35,F0,F0+2.1]],'p')}
 if(xp!==null&&abs(xp-xs)>C.stairW/2+1.2){const z=cl((zt+zb)/2+.6,-iz+1.6,iz-1.6);wallRun(L,2,xp,.16,-iz,iz,F1,top-(fl>2?0:.16),[[z-.62,z+.62,F1,F1+2.1]],'p')}else R.xp=null;
 // chimney stands on the roof
 {const rh=o.roof?o.roof.h:0;if(h1<.8)L.push([(h2<.5?-1:1)*(hx-.45)-.3,(h2<.5?-1:1)*(hx-.45)+.3,h/2+rh*.95-1.05,h/2+rh*.95+1.05,-.55,.55,'c'])}
 // furniture, along the wall across from the stairs
 const so=-sd,fx=so*ix,add=(x0,x1,ya,yb,z0,z1,c)=>{const b=[min(x0,x1),max(x0,x1),ya,yb,z0,z1,'o',c];L.push(b);R.tables.push(b)},zf=R.zp===undefined?0:(R.zp+iz)/2,h3=q.h3;
 if(st==='shop')add(fx,fx-so*min(2.2,w*.3),F0,F0+1.02,zf-.3,zf+.3,0x5b4128);else add(fx,fx-so*.95,F0+.68,F0+.76,zf-.75,zf+.75,0x6a4c30);
 if(st!=='shop')for(const i of[-1,1])add(fx-so*.12,fx-so*.83,F0,F0+.68,zf+i*.6-.05,zf+i*.6+.05,0x553c26);
 if(iz>4)add(fx,fx-so*.5,F0,F0+1.9,-iz+1.2,-iz+2.4,h3<.5?0x4c3826:0x5e4a34);
 add(fx,fx-so*1.0,F1,F1+.52,h1<.5?-.9:-.2,h1<.5?1.1:1.8,0x8f8a7c);
 add(fx-so*.05,fx-so*.28,F1+.52,F1+.66,(h1<.5?1.1:1.8)-.5,(h1<.5?1.1:1.8)-.05,0xc9c2ae);add(fx,fx-so*1.0,F1,F1+.95,h1<.5?1.1:1.8,h1<.5?1.18:1.88,0x4c3826); // pillow and head of the bed
 if(st==='shop')add(fx,fx-so*.35,F0,F0+1.85,zf-1.9,zf-.6,0x4c3826);
 for(let f=0;f<2;f++){const y=f?top-(fl>2?0:.16):F1-S,m=max(2,round(d/2.6));for(let i=1;i<m;i++){const z=-iz+2*iz*i/m;if(f||z<zt-.1||z>zb+.1)add(-ix,ix,y-.16,y,z-.08,z+.08,0x4a3826)}} // beams
 R.sill=C.sill;return R}
const world=(o,x,z)=>[o.x+x*o.c+z*o.s,o.z-x*o.s+z*o.c],local=(o,x,z)=>{const a=x-o.x,b=z-o.z;return[a*o.c-b*o.s,a*o.s+b*o.c]};
X.world=world;X.local=local;
// ---------- the picture: only faces somebody can see, inside ones dark, because the sun does not know about roofs ----------
const PAPER=[0x9a8f78,0x7f8a78,0x9a7f6c,0x8a8a92,0xa39a80],WOODS=[0x6b5238,0x5f4830,0x74593c],_c=new T.Color();
function build(o){const q=o.hb,R=o.room,b=new A.GB();q.extra(b,q.w,q.h,q.d,true);
 const V=[],hx=o.hx,hz=o.hz,h=q.h,y0=-h/2,fh=h/q.fl,paper=PAPER[floor(q.h3*5)%5],wood=WOODS[floor(q.h1*3)%3],shopC=q.shop;
 const quad=(a,b1,c,d,n,col,k)=>{_c.setHex(col);const r=_c.r*k,g=_c.g*k,l=_c.b*k;if(k>=C.sat*.94&&col!==wood){const D=R.dim=R.dim||new Set();for(let i=0;i<8;i++)D.add(Math.floor(r*255+(i&1))<<16|Math.floor(g*255+(i>>1&1))<<8|Math.floor(l*255+(i>>2)))}for(const p of[a,b1,c,a,c,d])V.push([p[0],p[1],p[2],n[0],n[1],n[2],r,g,l])};
 const face=(B,ax,s,col,k)=>{const [x0,x1,ya,yb,z0,z1]=B;if(ax===0){const x=s>0?x1:x0;s>0?quad([x,ya,z1],[x,ya,z0],[x,yb,z0],[x,yb,z1],[1,0,0],col,k):quad([x,ya,z0],[x,ya,z1],[x,yb,z1],[x,yb,z0],[-1,0,0],col,k)}
  else if(ax===1){const y=s>0?yb:ya;s>0?quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],col,k):quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,-1,0],col,k)}
  else{const z=s>0?z1:z0;s>0?quad([x0,ya,z],[x1,ya,z],[x1,yb,z],[x0,yb,z],[0,0,1],col,k):quad([x1,ya,z],[x0,ya,z],[x0,yb,z],[x1,yb,z],[0,0,-1],col,k)}};
 const IN=C.sat;
 for(const B of R.box){const l=B[6];if(l==='c')continue;for(let ax=0;ax<3;ax++)for(const s of[-1,1]){const e=B[ax*2+(s>0?1:0)],lim=ax===0?hx:hz;let col,k=1;
   if(l==='w'){const outer=ax!==1&&abs(e)>lim-.02&&sign(e)===s;if(outer){col=q.col;if(ax===2&&s>0&&shopC&&B[3]<=y0+fh+.01&&B[2]<y0+fh-.05){col=shopC}}
     else if(ax!==1&&abs(e)>lim-C.wall-.02&&abs(e)<lim){col=paper;k=IN}else{col=0xbfb6a2;k=.62} // the edges of doors and windows
     if(ax===0&&abs(e)>hx-.02&&abs(B[1]-B[0])>.4&&!outer)continue}
   else if(l==='p'){col=paper;k=IN*(ax===1?.8:1.05)}
   else if(l==='f'){if(ax!==1){if(B[2]<R.F0-1||ax===0&&abs(e)>hx-.35||ax===2&&abs(e)>hz-.35)continue;col=wood;k=IN*1.4}else if(s>0){col=wood;k=.75}else{if(B[2]<y0-.3)continue;col=0xa79f8c;k=IN*.95}}
   else if(l==='t'){if(ax===1){if(s>0&&!o.stage)continue;col=s>0?0x2b2723:0xa79f8c;k=s>0?1:IN*.95}else{if(abs(e)<lim-.02)continue;col=q.col}}
   else if(l==='s'){if(ax===1&&s<0||ax===2&&s<0&&B[3]<R.F1-.05)continue;col=ax===1?wood:0x4a3826;k=ax===1?.8:.6}
   else if(l==='r'){col=0x4a3826;k=.75}else if(l==='j'){col=ax===1?0x4a463f:q.col;k=ax===1?1:.85}
   else{col=B[7]||0x5b4632;k=ax===1?.95:.75}
   if(l==='w'&&ax===2&&s<0===(B[5]>0)&&k===IN){ // a dark band along the foot of the papered wall
    const f=B[2]>=y0+fh-.02?R.F1:R.F0;if(B[3]>f+.35&&B[2]<f+.3){const m=min(B[3],f+.8);face([B[0],B[1],B[2],m,B[4],B[5]],ax,s,0x5a4a38,IN);if(B[3]>m)face([B[0],B[1],m,B[3],B[4],B[5]],ax,s,col,k);continue}}
   face(B,ax,s,col,k)}}
 if(!o.stage)for(const w of R.win){const m=.13,z=w.s*(hz+.02),F=q.frame;for(const [x,y,a,c] of[[w.x-w.w/2-m/2,(w.ya+w.yb)/2,m,w.yb-w.ya+2*m],[w.x+w.w/2+m/2,(w.ya+w.yb)/2,m,w.yb-w.ya+2*m],[w.x,w.yb+m/2,w.w,m],[w.x,w.ya-m/2,w.w+.3,m]])b.add(W.bgeo(),F,x,y,z,0,0,0,a,c,.07)}
 let v=W.geoVerts(b.mesh().geometry);if(!o.stage)v=v.concat(R.rv||(R.rv=A.halls.roofPart(o)));return {deco:v,rooms:V}}
X.cutTops=cutTops;function paint(o){if(A.HEADLESS||!o.geo)return;if(o.room.hall){A.halls.paint(o);return}const g=build(o);let V=g.deco;const R=o.room;if(o.stage===1)V=cutTops(o,V);V=V.concat(g.rooms);o.geo=W.vertsGeo(V);o.wv=null;W.dirty(o)}
function cutTops(o,V){const n=o.tops.length,w=o.hx*2;let out=[];for(let i=0;i<n;i++){const v=W.cutVerts(W.cutVerts(V,0,i?-o.hx+w*i/n:-Infinity,1),0,i<n-1?-o.hx+w*(i+1)/n:Infinity,-1);out=out.concat(W.cutVerts(v,1,o.tops[i],-1))}return out}
// ---------- which houses: whole ones close to the points, with dry and free ground at a door and nothing standing in their rooms ----------
const tmp=[];
const freeAt=(o,x,z,r)=>{const g=A.H(x,z);A.solidsNear(x,z,r+1,tmp);for(const k of tmp)if(k!==o&&k.y+k.hy>g+.6&&A.circleBox(x,z,r,g,k))return false;return !A.isWater(x,z)};
X.make=function(o){if(!o.hb||o.stage||!o.alive||o.room)return false;const R=plan(o);if(!R){o.room=null;return false}
 for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5)if(!freeAt(o,...world(o,i*(o.hx-.8),j*(o.hz-.8)),.25)){o.room=null;return false}
 for(const D of R.door){[D.ox,D.oz]=world(o,D.x,D.s*(o.hz+1.25));[D.ix,D.iz]=world(o,D.x,D.s*(o.hz-.95));const g=A.H(D.ox,D.oz);const n=world(o,D.x,D.s*(o.hz+.42)),e=A.H(n[0],n[1])-(o.y+R.F0);D.ok=freeAt(o,D.ox,D.oz,.5)&&freeAt(o,n[0],n[1],.5)&&abs(g-(o.y+R.F0))<.75&&e>-C.step+.04&&e<.75}
 if(!R.door.some(D=>D.ok)){o.room=null;return false}
 // nothing stands in the way right behind a door
 R.box=R.box.filter(B=>B[6]!=='o'||!R.door.some(D=>{const z=D.s*(o.hz-1),cx=cl(D.x,B[0],B[1]),cz=cl(z,B[4],B[5]);return B[2]<R.F1-1&&hypot(cx-D.x,cz-z)<1.05}));
 X.graph(o);{const L=R.door.filter(D=>D.ok).map(D=>[D.x,D.s*o.hz,D.w,2.1,null,max(0,o.y+R.F0-A.H(...world(o,D.x,D.s*(o.hz+.1))))]);o.door=L.length?L:null}paint(o);X.list.push(o);R.i=X.list.length-1;return true};
{const t0=A.realTown;A.realTown=function(scene,M){X.list=[];const r=t0.apply(this,arguments),m=C.maps[(A.mapKey||'').replace('_night','')]||C.maps.other;if(!m||X.off)return r;const P=M.points.map(p=>Array.isArray(p)?[p[1]-A.HALF,p[2]-A.HALF]:[p.x,p.z]),L=[];
  for(const o of A.solids)if(o.hb&&!o.stage&&o.alive&&(o.hb.st==='house'||o.hb.st==='shop')){let d=1e9;for(const p of P)d=min(d,hypot(p[0]-o.x,p[1]-o.z));if(d<m.near)L.push([d,o])}
  L.sort((a,b)=>a[0]-b[0]||a[1].x-b[1].x);for(const q of L){if(X.list.length>=m.max)break;X.make(q[1])}return r}}
// ---------- shots, blasts and looks ----------
const box0=A.rayBox;
function rayRoom(px,py,pz,dx,dy,dz,o,maxT,nOut){const R=o.room,rx=px-o.x,rz=pz-o.z,x=rx*o.c-rz*o.s,z=rx*o.s+rz*o.c,y=py-o.y,ex=dx*o.c-dz*o.s,ez=dx*o.s+dz*o.c,L=R.box,ix=1/(abs(ex)<1e-9?1e-9:ex),iy=1/(abs(dy)<1e-9?1e-9:dy),iz=1/(abs(ez)<1e-9?1e-9:ez);
 {const e=.05+(R.pad||0);let a=(-o.hx-e-x)*ix,b=(o.hx+e-x)*ix,t0=min(a,b),t1=max(a,b);a=(-o.hz-e-z)*iz;b=(o.hz+e-z)*iz;t0=max(t0,min(a,b));t1=min(t1,max(a,b));if(t0>t1||t1<0||t0>maxT)return roof(px,py,pz,dx,dy,dz,o,maxT,nOut,-1)}
 let N=L.length;if(R.nLow&&max(y,y+dy*maxT)<R.cutY)N=R.nLow;let best=-1,ba=0,lim=maxT;for(let i=0;i<N;i++){const B=L[i];let a=(B[0]-x)*ix,b=(B[1]-x)*ix,t0,t1,ax=0;if(a<b){t0=a;t1=b}else{t0=b;t1=a}if(t0>lim||t1<0)continue;
  a=(B[4]-z)*iz;b=(B[5]-z)*iz;if(a>b){const q=a;a=b;b=q}if(a>t0){t0=a;ax=2}if(b<t1)t1=b;if(t0>t1)continue;a=(B[2]-y)*iy;b=(B[3]-y)*iy;if(a>b){const q=a;a=b;b=q}if(a>t0){t0=a;ax=1}if(b<t1)t1=b;if(t0>t1||t0<0||t0>lim)continue;lim=best=t0;ba=ax}
 if(best>=0&&nOut)nOut.set(ba===0?-sign(ex):0,ba===1?-sign(dy):0,ba===2?-sign(ez):0);return roof(px,py,pz,dx,dy,dz,o,maxT,nOut,best)}
// the roof itself: world.js knows it, asked with the walls taken away
const RO={hx:-1,hz:-1,hy:0};function roof(px,py,pz,dx,dy,dz,o,maxT,nOut,t){if(!o.roof)return t;RO.x=o.x;RO.z=o.z;RO.c=o.c;RO.s=o.s;RO.y=o.y+o.hy;RO.hy=0;RO.roof=o.roof;const r=box0(px,py,pz,dx,dy,dz,RO,t>=0?t:maxT,null);if(r<0||t>=0&&t<=r)return t;const K=o.room&&o.room.bite;if(K){const X1=px+dx*r-o.x,Z1=pz+dz*r-o.z,a=X1*o.c-Z1*o.s,b=X1*o.s+Z1*o.c,h=py+dy*r-o.y;for(const q of K)if(a>q[0]&&a<q[1]&&b>q[4]&&b<q[5]&&h>q[2])return t}if(nOut)nOut.set(0,1,0);return r} // no roof where the church tower stands
A.rayBox=function(px,py,pz,dx,dy,dz,o,maxT,nOut){if(!o.room)return box0(px,py,pz,dx,dy,dz,o,maxT,nOut);const t=rayRoom(px,py,pz,dx,dy,dz,o,maxT,nOut),m=A.meshRay?A.meshRay(px,py,pz,dx,dy,dz,o,t<0?maxT:t,nOut):-1;return m>=0?m:t};
// ---------- walking ----------
const ramp=(R,z)=>R.F0+(R.F1-R.F0)*cl((R.st.zb-z)/C.run,0,1),inRamp=(R,x,z)=>x>=R.st.xa&&x<=R.st.xb&&z>=R.st.zt&&z<=R.st.zb;
// the floor under a man at local x,z whose feet are at y (all relative to the middle of the block); -1e9 = nothing of the house there
function under(o,x,z,y){const R=o.room;let b=-1e9;const u=y+C.step+.03;for(const B of R.box){if(x<B[0]||x>B[1]||z<B[4]||z>B[5]||B[6]==='s')continue;if(B[3]<=u&&B[3]>b)b=B[3]}if(!R.noStair&&inRamp(R,x,z)){const r=ramp(R,z);if(r<=u&&r>b)b=r}return b}
X.under=under;
let walking=null;const circ0=A.circleBox;
A.circleBox=function(x,z,r,y,o){if(walking&&o.room){const l=local(o,x,z);const e=.6+(o.room.pad||0);if(abs(l[0])<o.hx+e&&abs(l[1])<o.hz+e&&walking.indexOf(o)<0)walking.push(o);return null}return circ0(x,z,r,y,o)};
const push=(R,p,y,r)=>{let hit=false;for(let k=0;k<3;k++){let any=false;for(const B of R.box){const l=B[6];let y1=B[3];if(l==='s'||l==='c')continue;if(y1<=y+C.step||B[2]>=y+C.tall)continue;any=one(p,r,B[0],B[1],B[4],B[5])||any}
  if(!R.noStair){const q=R.st,rz=cl(p[1],q.zt,q.zb);if(ramp(R,rz)>y+C.step&&y<R.F1-.6)any=one(p,r,q.xa,q.xb,q.zt,rz===p[1]&&p[0]>=q.xa&&p[0]<=q.xb?rz:q.zt+C.run*cl((ramp(R,q.zt)-y-C.step)/(R.F1-R.F0),0,1))||any}
  if(!any)break;hit=true}return hit};
function one(p,r,x0,x1,z0,z1){const cx=cl(p[0],x0,x1),cz=cl(p[1],z0,z1);let dx=p[0]-cx,dz=p[1]-cz;const d=hypot(dx,dz);if(d>=r)return false;if(d<1e-5){const a=p[0]-x0,b=x1-p[0],c=p[1]-z0,e=z1-p[1],m=min(a,b,c,e);if(m===a)p[0]=x0-r;else if(m===b)p[0]=x1+r;else if(m===c)p[1]=z0-r;else p[1]=z1+r}else{p[0]=cx+dx/d*r;p[1]=cz+dz/d*r}return true}
const walk0=A.walk,list=[];
A.walk=function(s,nx,nz){const y=s.y,x0=s.x,z0=s.z;list.length=0;walking=list;let hit;try{hit=walk0.call(this,s,nx,nz)}finally{walking=null}if(!list.length)return hit;
 for(let i=0;i<list.length;i++){const o=list[i],R=o.room,p=local(o,s.x,s.z),g=A.H(s.x,s.z),fy=(y===undefined?g:y)-o.y,r=s.you?C.you:C.man;push(R,p,fy,r);[s.x,s.z]=world(o,p[0],p[1]);const f=under(o,p[0],p[1],fy);if(f>-1e8)s.lift=max(s.lift||0,f+o.y-A.H(s.x,s.z))}
 s.rm=list[0];return hit};
A.floorAt=function(x,z,y){let g=A.H(x,z);if(!X.list.length)return g;A.solidsNear(x,z,.5,tmp);for(const o of tmp)if(o.room){const p=local(o,x,z);const e=o.room.pad||0;if(abs(p[0])<=o.hx+e&&abs(p[1])<=o.hz+e)g=max(g,under(o,p[0],p[1],y-o.y)+o.y)}return g} // a tower stands in its church: the highest floor of both;
A.inHouse=function(x,y,z){if(!X.list.length)return null;A.solidsNear(x,z,.5,tmp);for(const o of tmp)if(o.room){const p=local(o,x,z);if(abs(p[0])<o.hx-.1&&abs(p[1])<o.hz-.1&&y>o.y+o.room.F0-.6&&y<o.y+o.room.top)return {o:o.room.whole||o,up:y>o.y+o.room.F1-.5?1:0,open:o.stage===1||!!(o.room.q&&o.room.q.open)}}return null};
// walls and floors as plain boxes for falling bodies (ragdoll.js)
X.solids=function(o,x,y,z,r,out){const p=local(o,x,z),ly=y-o.y;for(const B of o.room.box){if(p[0]<B[0]-r||p[0]>B[1]+r||p[1]<B[4]-r||p[1]>B[5]+r||ly<B[2]-r||ly>B[3]+r)continue;const cx=(B[0]+B[1])/2,cz=(B[4]+B[5])/2,w=world(o,cx,cz);out.push({x:w[0],y:o.y+(B[2]+B[3])/2,z:w[1],hx:(B[1]-B[0])/2,hy:(B[3]-B[2])/2,hz:(B[5]-B[4])/2,c:o.c,s:o.s})}};
// ---------- ways through the house: cells of 0.35 m on two floors, joined by the stairs ----------
const CS=.35;
X.graph=function(o){const R=o.room;if(!R.door.length){R.g=null;return}const nx=floor((o.hx*2-.6)/CS),nz=floor((o.hz*2-.6)/CS),x0=-nx*CS/2,z0=-nz*CS/2,G=R.g={nx,nz,x0,z0,ok:[new Uint8Array(nx*nz),new Uint8Array(nx*nz)]};
 for(let f=0;f<(R.hall?1:2);f++){const F=f?R.F1:R.F0;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const p=[x0+(i+.5)*CS,z0+(j+.5)*CS],a=p[0],b=p[1];if(inRamp(R,a,b)||abs(under(o,a,b,F)-F)>.1)continue;push(R,p,F,C.man-.03);G.ok[f][j*nx+i]=hypot(p[0]-a,p[1]-b)<.05?1:0}}
 const s=R.st,xm=(s.xa+s.xb)/2;R.foot=cell(R,0,xm,s.zb+.45);R.head=cell(R,1,xm,s.zt-.5);R.post=[];
 for(const w of R.win){const F=w.f?R.F1:R.F0,p=w.in||[w.x,w.s*(o.hz-C.wall-.62)],c=cell(R,w.f,p[0],p[1],.5);if(c<0)continue;const at=centre(R,c),W2=world(o,at[0],at[1]),n=w.n||[0,w.s],a=Math.atan2(n[0]*o.c+n[1]*o.s,n[1]*o.c-n[0]*o.s);if(route(o,[0,...(R.door[0].li||[R.door[0].x,R.door[0].s*(o.hz-.85)])],[w.f,at[0],at[1]]))R.post.push({f:w.f,lx:at[0],lz:at[1],x:W2[0],z:W2[1],y:o.y+F,yaw:a,w,by:null})}};
const centre=(R,c)=>[R.g.x0+(c%R.g.nx+.5)*CS,R.g.z0+(floor(c/R.g.nx)+.5)*CS];
function cell(R,f,x,z,far){const g=R.g;let b=-1,bd=(far||1.2)**2;for(let j=0;j<g.nz;j++)for(let i=0;i<g.nx;i++)if(g.ok[f][j*g.nx+i]){const a=g.x0+(i+.5)*CS-x,c=g.z0+(j+.5)*CS-z,d=a*a+c*c;if(d<bd){bd=d;b=j*g.nx+i}}return b}
// from [floor,x,z] to [floor,x,z]: a list of [x,z] in the house's frame, or null
function route(o,a,b){const R=o.room,g=R.g,n=g.nx*g.nz,ca=cell(R,a[0],a[1],a[2]),cb=cell(R,b[0],b[1],b[2]);if(ca<0||cb<0)return null;const A0=ca+a[0]*n,B0=cb+b[0]*n,from=new Int32Array(n*2).fill(-2),Q=[A0];from[A0]=-1;
 const F=R.noStair?-9:R.foot,H=R.noStair?-9:R.head+n;for(let h=0;h<Q.length&&from[B0]===-2;h++){const c=Q[h],f=c>=n?1:0,k=c-f*n,i=k%g.nx,j=(k-i)/g.nx,go=e=>{if(from[e]===-2){from[e]=c;Q.push(e)}};if(i>0&&g.ok[f][k-1])go(c-1);if(i<g.nx-1&&g.ok[f][k+1])go(c+1);if(j>0&&g.ok[f][k-g.nx])go(c-g.nx);if(j<g.nz-1&&g.ok[f][k+g.nx])go(c+g.nx);if(c===F&&R.head>=0)go(H);if(c===H&&R.foot>=0)go(F)}
 if(from[B0]===-2)return null;const P=[];for(let c=B0;c>=0;c=from[c])P.push(c);P.reverse();
 const out=[];let i=0;while(i<P.length){const f=P[i]>=n?1:0;let k=i+1;if(k<P.length&&(P[k]>=n?1:0)===f)for(let m=min(P.length-1,i+30);m>k;m--){let same=true;for(let q=i;q<=m;q++)if((P[q]>=n?1:0)!==f){same=false;break}if(same&&line(R,f,P[i]-f*n,P[m]-f*n)){k=m;break}}out.push([...centre(R,P[i]-f*n),f]);i=k}
 out[out.length-1]=[...centre(R,P[P.length-1]%n),P[P.length-1]>=n?1:0];return out}
function line(R,f,a,b){const g=R.g,p=centre(R,a),q=centre(R,b),n=Math.ceil(hypot(q[0]-p[0],q[1]-p[1])/.12);for(let i=1;i<n;i++){const x=p[0]+(q[0]-p[0])*i/n,z=p[1]+(q[1]-p[1])*i/n,c=floor((z-g.z0)/CS)*g.nx+floor((x-g.x0)/CS);if(!g.ok[f][c])return false}return true}
X.route=route;
// no grass on the floors (ui.js)
X.near=(x,z,r)=>X.list.filter(o=>o.alive&&abs(o.x-x)<r+o.r&&abs(o.z-z)<r+o.r);X.on=(L,x,z)=>{for(const o of L){const p=local(o,x,z);if(o.room.zone){if(o.room.zone(p[0],p[1]))return true;continue}if(abs(p[0])<o.hx+.1&&abs(p[1])<o.hz+.1)return true}return false};
// ---------- shelled: torn open like every other house (crumble.js), with what is left of the rooms; then a heap ----------
const guest=()=>!!(A.NET&&A.NET.mode==='guest'),rnd=o=>{let s=(round(o.x*13.7)*73856093^round(o.z*11.3)*19349663)>>>0||7;return(a,b)=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return a+s/4294967296*(b-a)}};
X.tear=function(o,hx){o.stage=1;o.h0=o.h0||o.hy;const h0=o.h0,R=o.room,n=o.hx*2>8?4:3,w=o.hx*2,k0=cl(floor((hx/w+.5)*n),0,n-1),q=rnd({x:o.x+7,z:o.z}),r=rnd(o);o.roof=null;o.tops=[];
 for(let i=0;i<n;i++){const far=abs(i-k0);o.tops.push(far<2?-h0+2*h0*(far===0?q(.42,.55):q(.66,.8)):h0)}
 const L=[];for(const B of R.box){if(B[6]==='c')continue;if(B[6]==='q'){L.push(B);continue}const same=[];for(let i=0;i<n;i++){const x0=-o.hx+w*i/n,x1=x0+w/n,a=max(B[0],x0),b=min(B[1],x1),t=min(B[3],B[6]==='w'?o.tops[i]:o.tops[i]-.05);if(b-a<.01||t-B[2]<.04||B[6]==='t'&&t<B[3]-.02&&R.top>h0-.3)continue;const m=same[same.length-1];if(m&&abs(m[1]-a)<.01&&abs(m[3]-t)<.01)m[1]=b;else same.push([a,b,B[2],t,B[4],B[5],B[6],B[7]])}L.push(...same)}
 // torn edges on the walls: seen and solid
 for(let i=0;i<n;i++){if(o.tops[i]>=h0)continue;const x0=-o.hx+w*i/n,cw=w/n;for(const s of[-1,1])for(let j=0;j<3;j++){const l=r(.12,.75),z=s*(o.hz-.15);L.push([x0+cw*j/3,x0+cw*(j+1)/3,o.tops[i],o.tops[i]+l,z-.15,z+.15,'j'])}}
 R.box=L;const y=R.F1,xm=(R.st.xa+R.st.xb)/2,ci=cl(floor((xm/w+.5)*n),0,n-1);if(o.tops[ci]<R.F1-.05)R.noStair=1;R.g=null;X.graph(o);paint(o);
 if(!guest()&&!X.quiet)people(o,p=>{const l=local(o,p.x,p.z),i=cl(floor((l[0]/w+.5)*n),0,n-1);return p.y-o.y>y-.5&&o.tops[i]<y+.3?1:i===k0?.4:0})};
// k(man): how hard it hits him, 0 to 1
function people(o,k,why){for(const s of A.inf){if(!s.alive||s.ride||s.gh||hypot(s.x-o.x,s.z-o.z)>o.r)continue;const l=local(o,s.x,s.z);if(abs(l[0])>o.hx||abs(l[1])>o.hz)continue;const q=k(s);if(q>=1&&(why||Math.random()<.6)||q>0&&q<1&&Math.random()<q*.5){A.killInf(s,null,'HE');continue}if(s.hs)s.hs.torn=1}
 const you=[A.player,...((A.NET&&A.NET.peers)||[]).map(p=>p.man)];for(const p of you){if(!p||!p.foot||!p.alive||p.fly||A.range&&!A.ROOMS.test)continue;const l=local(o,p.pos.x,p.pos.z);if(abs(l[0])>o.hx||abs(l[1])>o.hz)continue;const q=k({x:p.pos.x,y:p.pos.y,z:p.pos.z});if(why&&q<=0)continue;if(why&&p.hurt)p.hurt(400,null,why);else{if(q>0&&p.hurt)p.hurt(20+q*35,null,'falling masonry');if(p.say)p.say('The house is coming down. Get out','bad')}}}
X.crush=(o,y)=>{if(!guest()&&!X.quiet)people(o,p=>p.y>y?1:0,'a church tower coming down')};X.fell=function(o){if(!guest()&&!X.quiet)people(o,()=>1,'a house coming down on you');for(const p of o.room.post)p.by=null};
// a friend's picture of a soldier: the host sends no height, so it follows from where he was a moment ago (up = the host says he is upstairs)
X.ghost=function(s,up){if(!X.list.length)return;A.solidsNear(s.x,s.z,.5,tmp);for(const o of tmp)if(o.room){const p=local(o,s.x,s.z);if(abs(p[0])>o.hx||abs(p[1])>o.hz)continue;const y=up?o.room.F1+.1:s.rmO===o&&s.rmY!==undefined?min(s.rmY,o.room.F1-.7):o.room.F0,f=under(o,p[0],p[1],y);if(f>-1e8){const g=s.y;s.y=max(g,f+o.y);s.lift=s.y-g;s.rmY=f;s.rmO=o}return}s.rmO=null};
X.up=s=>{const h=s.lift>2?A.inHouse(s.x,s.y+.3,s.z):null;return !!(h&&h.up)};
})(window.AH);
