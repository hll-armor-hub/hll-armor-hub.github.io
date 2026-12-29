// What you see is what stops a shot. Boxes and plain roofs are exact already; this adds what a box can't say: torn walls, corners and heaps of ruined houses, eaves,
// chimneys, wings, and the air under things on legs. The shape is read from the asset's own mesh the first time a shot comes near it, so new assets get theirs by themselves.
// Shots, blasts and sight all ask A.rayBox, so all of them use it. Walking and driving keep the plain boxes.
(function(A){
const T=THREE,floor=Math.floor,BEAM=new Set([0x4a3826,0x5a4630,0x3a2d20]),col=new T.Color(),box0=A.rayBox;
// columns of the mesh: for every cell the filled heights [y0,y1,...]. top: a ruin, filled from the ground up to what stands there
function columns(geo,cell,top,o){const P=geo.attributes.position,C=geo.attributes.color,I=geo.index,n=I?I.count:P.count;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,b0=1e9,b1=-1e9;
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;if(y<b0)b0=y;if(y>b1)b1=y}
 cell=Math.max(cell,Math.max(x1-x0,z1-z0)/110);const nx=Math.max(1,Math.ceil((x1-x0)/cell)),nz=Math.max(1,Math.ceil((z1-z0)/cell)),L=new Array(nx*nz);
 for(let i=0;i<n;i+=3){const a=I?I.getX(i):i,b=I?I.getX(i+1):i+1,c=I?I.getX(i+2):i+2;if(top&&C&&BEAM.has(col.setRGB(C.getX(a),C.getY(a),C.getZ(a)).getHex()))continue;
  const ax=P.getX(a),az=P.getZ(a),ay=P.getY(a),bx=P.getX(b)-ax,bz=P.getZ(b)-az,by=P.getY(b)-ay,cx=P.getX(c)-ax,cz=P.getZ(c)-az,cy=P.getY(c)-ay,D=bx*cz-bz*cx;if(Math.abs(D)<1e-7)continue; // upright: no column crosses it
  const i0=Math.max(0,floor((ax+Math.min(0,bx,cx)-x0)/cell)),i1=Math.min(nx-1,floor((ax+Math.max(0,bx,cx)-x0)/cell)),j0=Math.max(0,floor((az+Math.min(0,bz,cz)-z0)/cell)),j1=Math.min(nz-1,floor((az+Math.max(0,bz,cz)-z0)/cell));
  for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){const px=x0+(k+.5)*cell-ax,pz=z0+(j+.4983)*cell-az,u=(px*cz-pz*cx)/D,v=(bx*pz-bz*px)/D;if(u<0||v<0||u+v>1)continue;const q=j*nx+k,y=ay+u*by+v*cy;
   if(top){if(L[q]===undefined)L[q]=[y-.05,y];else if(y>L[q][1])L[q][1]=y;else if(y<L[q][0])L[q][0]=y-.05}else(L[q]=L[q]||[]).push(y,D<0?1:-1)}} // D<0: this face looks up
 if(top)for(let q=0;q<L.length;q++){const s=L[q];if(s&&(s[0]<b0+1.2||Math.abs(x0+(q%nx+.5)*cell)<o.hx&&Math.abs(z0+(floor(q/nx)+.5)*cell)<o.hz))s[0]=o.gap?Math.min(s[1],o.gap-o.hy):b0-.3} // awnings of a broken shop stay open underneath
 else for(let q=0;q<L.length;q++){const s=L[q];if(!s)continue;const e=[];for(let i=0;i<s.length;i+=2)e.push([s[i],s[i+1]]);e.sort((a,b)=>b[0]-a[0]);const out=[],open=[]; // from the sky down: a pair of faces is a body; a sheet with no other side stops nothing
  for(const [y,d] of e){if(open.length&&open[open.length-1][1]!==d){const t=open.pop();if(t[0]-y>.04)out.push([y,t[0]])}else open.push([y,d])}
  out.sort((a,b)=>a[0]-b[0]);const m=[];for(const r of out){if(m.length&&r[0]<=m[m.length-1]+.08)m[m.length-1]=Math.max(m[m.length-1],r[1]);else m.push(r[0],r[1])}L[q]=m.length?m:undefined}
 return {x0,z0,cell,nx,nz,L,b0,b1}}
// is this point of the asset (its own frame) inside its plain box or roof?
function inBox(o,x,y,z){if(Math.abs(x)<=o.hx+.02&&Math.abs(z)<=o.hz+.02&&y>=-o.hy+(o.gap||0)-.4&&y<=o.hy+.02)return true;const R=o.roof;if(!R)return false;const u=R.x?z:x,w=R.x?x:z,t=y-o.hy;return t>=0&&Math.abs(w)<=R.b&&t<=R.h-Math.abs(u)*R.h/R.a+.03}
function build(o,g,top,dy){const V=columns(g,.3,top,o);V.dy=dy;V.own=!!o.src||top&&!!o.gap;if(top)return V;
 let hole=0,tot=0;for(let j=0;j<V.nz;j++)for(let i=0;i<V.nx;i++){const x=V.x0+(i+.5)*V.cell,z=V.z0+(j+.5)*V.cell;if(Math.abs(x)>o.hx||Math.abs(z)>o.hz)continue;const s=V.L[j*V.nx+i];for(let y=-o.hy+.6;y<o.hy-.2;y+=.5){tot++;let f=false;if(s)for(let k=0;k<s.length;k+=2)if(y+(-dy)>=s[k]-.05&&y-dy<=s[k+1]+.05)f=true;if(!f)hole++}}
 if(tot&&hole/tot>.22&&o.kind!=='wall'&&o.kind!=='bunker'){V.own=true;return V} // mostly air inside its box (stilts, a wreck's wings): the mesh alone counts
 // else keep only what sticks out of the box
 let any=0;for(let j=0;j<V.nz;j++)for(let i=0;i<V.nx;i++){const q=j*V.nx+i,s=V.L[q];if(!s)continue;const x=V.x0+(i+.5)*V.cell,z=V.z0+(j+.5)*V.cell,m=[];for(let k=0;k<s.length;k+=2){let a=s[k],b=s[k+1];while(b-a>.05&&inBox(o,x,a+dy+.03,z))a+=.1;while(b-a>.05&&inBox(o,x,b+dy-.03,z))b-=.1;if(b-a>.12){m.push(a,b);any++}}V.L[q]=m.length?m:undefined}
 return any?V:null}
function shapeOf(o){const st=o.stage|0,src=o.src||o;if(o.vk===st&&o.vy===o.hy&&o.vs===src.geo0)return o.vox;o.vk=st;o.vy=o.hy;src.geo0=src.geo0||src.geo;o.vs=src.geo0;o.vox=null;const g=src.geo;
 if(!g||o.tower&&o.tower.t!==undefined||o.collapsing&&!o.src||!src.m4)return null;const dy=src.m4.elements[13]-o.y;
 if(o.kind==='wall'&&Math.min(o.hx,o.hz)<.3)return null;return o.vox=build(o,g,!!o.src||st===1,dy)}
// a ray through the columns, in the asset's own frame
function rayVox(V,px,py,pz,dx,dy,dz,maxT,nOut,deep){const X1=V.x0+V.nx*V.cell,Z1=V.z0+V.nz*V.cell;let t0=0,t1=maxT,ax=1,a,b;
 if(Math.abs(dx)<1e-9){if(px<V.x0||px>X1)return -1}else{a=(V.x0-px)/dx;b=(X1-px)/dx;if(a>b){const t=a;a=b;b=t}if(a>t0){t0=a;ax=0}if(b<t1)t1=b}
 if(Math.abs(dz)<1e-9){if(pz<V.z0||pz>Z1)return -1}else{a=(V.z0-pz)/dz;b=(Z1-pz)/dz;if(a>b){const t=a;a=b;b=t}if(a>t0){t0=a;ax=2}if(b<t1)t1=b}
 if(Math.abs(dy)<1e-9){if(py<V.b0||py>V.b1)return -1}else{a=(V.b0-py)/dy;b=(V.b1-py)/dy;if(a>b){const t=a;a=b;b=t}if(a>t0){t0=a;ax=1}if(b<t1)t1=b}
 if(t0>t1)return -1;const c=V.cell;let i=floor((px+dx*(t0+1e-5)-V.x0)/c),j=floor((pz+dz*(t0+1e-5)-V.z0)/c);if(i<0)i=0;else if(i>=V.nx)i=V.nx-1;if(j<0)j=0;else if(j>=V.nz)j=V.nz-1;
 const si=dx>0?1:-1,sj=dz>0?1:-1,tx=Math.abs(dx)>1e-9?c/Math.abs(dx):1e9,tz=Math.abs(dz)>1e-9?c/Math.abs(dz):1e9;let nx=tx<1e9?(V.x0+(i+(si>0?1:0))*c-px)/dx:1e9,nz=tz<1e9?(V.z0+(j+(sj>0?1:0))*c-pz)/dz:1e9,t=t0,inside=t0<=0;
 for(;;){const e=Math.min(nx,nz,t1),s=V.L[j*V.nx+i];let filled=false;
  if(s){let best=-1;const y=py+dy*t;for(let k=0;k<s.length;k+=2){if(y>=s[k]&&y<=s[k+1]){best=t;break}if(Math.abs(dy)>1e-9){const q=((dy>0?s[k]:s[k+1])-py)/dy;if(q>=t&&q<=e&&(best<0||q<best)){best=q}}}
   if(best>=0){filled=true;if(!inside){if(nOut){nOut.set(0,0,0);if(best>t)nOut.y=dy>0?-1:1;else if(ax===0)nOut.x=-si;else if(ax===2)nOut.z=-sj;else nOut.y=dy>0?-1:1}return best}
    if(e>=deep&&y+dy*(e-t)>=s[0]){if(nOut){if(ax===0)nOut.set(-si,0,0);else nOut.set(0,0,-sj)}return Math.min(deep,maxT)}}} // started in the skin of a wall (cells are 0.3 m): out again is free, through it is not
  if(!filled)inside=false;if(e>=t1)return -1;t=e;if(nx<nz){i+=si;nx+=tx;ax=0;if(i<0||i>=V.nx)return -1}else{j+=sj;nz+=tz;ax=2;if(j<0||j>=V.nz)return -1}}}
A.rayBox=function(px,py,pz,dx,dy,dz,o,maxT,nOut){if(o.room||!o.geo&&!o.src)return box0(px,py,pz,dx,dy,dz,o,maxT,nOut);
 const V=shapeOf(o);if(!V)return box0(px,py,pz,dx,dy,dz,o,maxT,nOut);const t=V.own?-1:box0(px,py,pz,dx,dy,dz,o,maxT,nOut),rx=px-o.x,rz=pz-o.z;
 const r=rayVox(V,rx*o.c-rz*o.s,py-o.y-V.dy,rx*o.s+rz*o.c,dx*o.c-dz*o.s,dy,dx*o.s+dz*o.c,t>=0?t:maxT,nOut,V.own&&!o.soft?.45:1e9);return r>=0?r:t};
// soft: stops shots, never men or tanks (heaps of bamboo huts, boats)
const circ0=A.circleBox;A.circleBox=function(x,z,r,y,o){return o.soft?null:circ0(x,z,r,y,o)};
A.seenShape=shapeOf; // tests
})(window.AH);
