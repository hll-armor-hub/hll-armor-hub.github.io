// Retro look, in the mood of the first PlayStation war shooters. Everything here is made in code: no texture, model or sound of a real game.
// Rule (Kevin, 12-28 23:55Z): it looks the same the whole time, near, far, in the gun sight, binoculars and inside. Tanks and men must stay recognizable far off.
//  - the picture is made of the same k x k blocks everywhere, in 15 bit colours with a 4x4 dither
//  - textures get coarser with distance, so they never smooth out; corners snap to the block grid (the wobble)
//  - the ground never bends or wobbles, or walking makes you seasick
// The game never reads the picture: aiming, shells and hits use the real positions in every look.
window.AH=window.AH||{};
(function(A){
const T=window.THREE;if(!T)return;
const M={light:{n:'Light',lines:540,near:[30,60],tex:0.6,warp:0,sky:0.5},ps1:{n:'PS1',lines:350,near:[45,95],tex:0.6,warp:0.6,sky:0.5,dots:[63,0.8]},coarse:{n:'PS1 coarse',lines:350,near:[45,95],tex:0.9,warp:0.6,sky:0.8},raw:{n:'Raw PS1',lines:250,near:[60,130],tex:1,warp:1,sky:1}};
const P=A.ps={modes:M,m:M.light};
const X={px:A.psx,page:A.psTex,man:A.psMan0,near:A.psNear};
// ---------- texture pages: 16 greys that shade the game's own colours ----------
function pages(){if(X.page.value)return;let s=77;const R=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296},N=64;
 const noise=n=>{const g=Array.from({length:n*n},R);return(x,y)=>{const u=((x%N+N)%N)/N*n,v=((y%N+N)%N)/N*n,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,q=(p,r)=>g[(r%n)*n+p%n];return(q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}};
 const n4=noise(4),n8=noise(8),n16=noise(16),n32=noise(32),br=Array.from({length:64},R),c01=v=>v<0?0:v>1?1:v;
 const tex=(w,h,f)=>{const d=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=Math.round(c01(f(x,y))*15)*17;d[i+3]=255}const t=new T.DataTexture(d,w,h,T.RGBAFormat);t.magFilter=t.minFilter=T.NearestFilter;t.needsUpdate=true;return t};
 const F=[(x,y)=>.5+(n8(x,y)-.5)*.5+(n32(x,y)-.5)*.5+(R()-.5)*.2, // ground
  (x,y)=>{const r=y>>3,o=r&1?8:0,c=((x+o)&63)>>4;return(y&7)===0||((x+o)&15)===0?.28+R()*.08:.52+(br[r*4+c]-.5)*.3+(n16(x,y)-.5)*.25+(R()-.5)*.1}, // stone wall
  (x,y)=>.5+(n16(x,y)-.5)*.8+(n32(x,y)-.5)*.6, // leaves
  (x,y)=>{const r=y>>3,o=(r%2)*4;return(y&7)===7?.24:((x+o)&7)===0?.32:.64-(y&7)*.025+(br[(r*7+(((x+o)&63)>>3))&63]-.5)*.28}, // roof
  (x,y)=>.52+(n4(x,y)-.5)*.3+(n16(x,y>>2)-.5)*.3+(R()>.985?-.22:0)+(R()-.5)*.07, // steel: streaks and pits
  (x,y)=>.5+(n8(x,y)-.5)*.35+(n32(x,y>>2)-.5)*.4, // cloth, bark, wood
  (x,y)=>.5+(n4(x,y)-.5)*.6+(n8(x,y)-.5)*.5+(n16(x,y)-.5)*.25, // clouds
  ()=>.5];
 X.page.value=tex(256,128,(x,y)=>F[(y>>6)*4+(x>>6)](x&63,y&63));
 // the soldier's sheet, 64 texels a metre: front, back and side of a standing man, with folds, pockets, a face and the shadows painted in
 const near=(a,b,w)=>c01(1-Math.abs(a-b)/w);
 const body=(u,y,k)=>{ // k 0 front, 1 back, 2 side; u metres sideways, y metres up
  const a=Math.abs(u),px=Math.round(u*64),py=Math.round(y*64);let v=.55+(n8(px+k*20+64,py)-.5)*.3+(n32(px+64,py)-.5)*.16;
  if(y<.16)return .3+(n16(px+64,py)-.5)*.2+(py%3===0?-.06:0);
  if(y<.82){v-=(k<2?near(a,0,.05)*.3:0)+near(y,.18,.05)*.16;v+=near(a,k<2?.12:0,.05)*.12;v-=near((y*9+u*5)%1,.5,.22)*.14*(y<.56?1:.4);v-=near(y,.8,.07)*.22;return v}
  if(y<1.44){if(k<2&&a>.25){v-=near(a,.26,.03)*.28;v-=near((y*8-a*7)%1,.5,.25)*.16;if(y<.88)v-=.22;return v}
   v-=near(a,.24,.07)*.22+near(y,.92,.06)*.26;v+=near(y,1.4,.07)*.14;v-=near((y*6+a*4)%1,.5,.2)*.12;
   if(k===0){if(px===0)v-=.24;const ux=Math.round((a-.14)*64),uy=Math.round((y-1.25)*64);if(Math.abs(ux)<=4&&uy<=4&&uy>=-4&&(Math.abs(ux)===4||uy===-4||uy===3||uy===1))v-=.2;if(a<.06-(1.43-y)*.5)v-=.2}
   if(k===1)v-=near(a,.0,.03)*.1;return v}
  if(y<1.655){let f=.56+(n32(px+64,py)-.5)*.07;f-=near(y,1.655,.05)*.4; // skin under the shadow of the helmet
   if(k===0){f-=near(a,.11,.045)*.24;const x=Math.round(a*64),t=Math.round(y*64);if(t===101&&(x===3||x===2))f=.12;if(t===101&&x===4)f=.78;if(t===103&&x>=2&&x<=4)f=.2;if(x===0&&t>=98&&t<=101)f+=.14;if(x<=1&&t===97)f-=.24;if(t===95&&x<=2)f=.24;if(t===94&&x<=1)f+=.08;if(t<=93)f-=.16}
   else if(k===1)f=y>1.5?.24:.42;else{f-=near(u,.12,.04)*.1;if(u<-.035)f=.26;if(Math.abs(u+.005)<.02&&Math.abs(y-1.56)<.03)f=.4;if(y<1.47)f-=.18}return f}
  return .46+c01((y-1.66)/.16)*.2+(n16(px+64,py)-.5)*.18-near(y,1.675,.02)*.2};
 X.man.value=A.CLAY&&A.CLAY.on?A.CLAY.sheet():tex(256,128,(x,y)=>x>=192?.5:body(((x&63)+.5)/64-.5,(y+.5)/64,x>>6))}
// ---------- soldiers: every man is turned on a lathe, not built of boxes ----------
// Works on the finished box men, so each nation keeps its own helmet and kit: every box becomes a round part of the same size. Used in both looks.
// aT = where a point sits on the painted sheet
const done=new Map(),BV=36,LQ=()=>A.sel&&A.sel.q==='low';
const PR={ // outline along the part, bottom to top: [place -1..1, width, depth]
 leg:[[-1,.77,.70],[-.62,.89,.87],[-.3,1.12,1.17],[-.02,1.05,1.05],[.3,1.19,1.19],[.72,1.36,1.33],[.98,1.24,1.23],[1.06,.70,.70]],
 arm:[[-1,.71,.69],[-.75,.85,.85],[-.3,1.13,1.10],[0,1.08,1.08],[.45,1.31,1.29],[.8,1.38,1.38],[.97,.99,1.03],[1.05,.46,.46]],
 torso:[[-1,.96,1.05],[-.55,.93,1.02],[-.1,1.03,1.11],[.35,1.13,1.18],[.68,1.12,1.07],[.88,.96,.88],[1.04,.49,.60]],
 head:[[-1.02,.42,.53],[-.86,.69,.82],[-.5,.90,1.03],[-.05,1.05,1.11],[.45,1.10,1.16],[1,.95,1.01]],
 dome:[[-1.2,1.04,1.04],[-.5,1.06,1.06],[.3,.99,.99],[1,.81,.81],[1.55,.51,.51],[1.85,.16,.16]],
 disc:[[-1,.97,.97],[0,1.03,1.03],[1,.93,.93]],bag:[[-1,.82,.8],[-.72,1,1],[.6,1,1],[.92,.84,.8],[1.02,.4,.4]],
 rod:[[-1,.8,.8],[-.9,1,1],[.9,1,1],[1,.8,.8]],boot:[[-1,.62,.7],[-.72,.95,1],[.1,.98,.95],[.62,1.02,.78],[.92,.8,.6],[1.04,.4,.34]],ball:[[-1,.4,.4],[-.6,.85,.85],[0,1.08,1.08],[.6,.85,.85],[1,.4,.4]]};
const ACC=()=>({P:[],N:[],C:[],T:[]});
// box: c centre, h half sizes. ax: the axis it is turned round. n sides, sq: 1 round, lower = squarer
function turn(o,c,h,ax,n,prof,sq,col,shape,off,m){const u=ax===2?0:ax===1?0:1,v=ax===2?1:2,R=[],I=[],p=prof.length;
 for(const [k,a,b] of prof)for(let i=0;i<n;i++){const t=(i+.5)/n*6.2832,s=Math.sin(t),q=Math.cos(t),f=x=>Math.sign(x)*Math.pow(Math.abs(x),sq),r=[0,0,0];r[ax]=c[ax]+h[ax]*k;r[u]=c[u]+h[u]*a*f(s);r[v]=c[v]+h[v]*b*f(q);R.push(r)}
 for(const e of[0,p-1]){const r=[0,0,0];for(let i=0;i<n;i++)for(let j=0;j<3;j++)r[j]+=R[e*n+i][j]/n;R.push(r)}
 const flip=ax===1?0:1,tri=(a,b,d)=>flip?I.push(a,d,b):I.push(a,b,d);
 for(let k=0;k<p-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j;tri(a,b,b+n);tri(a,b+n,a+n)}
 for(let i=0;i<n;i++){const j=(i+1)%n;tri(p*n,j,i);tri(p*n+1,(p-1)*n+i,(p-1)*n+j)}
 put(o,R,I,col,shape,off,m)}
function put(o,R,I,col,shape,off){const S=R.map(v=>shape?shape(v):v),N=R.map(()=>[0,0,0]);
 for(let i=0;i<I.length;i+=3){const [a,b,c]=[S[I[i]],S[I[i+1]],S[I[i+2]]],e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];for(let j=0;j<3;j++)for(let k=0;k<3;k++)N[I[i+j]][k]+=n[k]}
 for(const i of I){const s=S[i],n=N[i],l=Math.hypot(...n)||1;o.P.push(s[0]-off[0],s[1]-off[1],s[2]-off[2]);o.N.push(n[0]/l,n[1]/l,n[2]/l);o.T.push(...R[i]);o.C.push(...col)}}
const geo=(o,leg)=>{const r=new T.BufferGeometry();for(const [k,a] of[['position',o.P],['normal',o.N],['color',o.C],['aT',o.T]])r.setAttribute(k,new T.Float32BufferAttribute(a,3));if(leg)r.userData.leg=leg;return r};
// the boxes of a finished man, back on the painted sheet's coordinates
function boxes(g,off){const p=g.attributes.position.array,c=g.attributes.color.array,L=[];for(let b=0;b*BV<p.length/3;b++){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<BV;i++)for(let j=0;j<3;j++){const v=p[(b*BV+i)*3+j]+off[j];lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)}
  L.push({b,c:lo.map((v,j)=>(v+hi[j])/2),h:lo.map((v,j)=>(hi[j]-v)/2),col:[c[b*BV*3],c[b*BV*3+1],c[b*BV*3+2]],raw:b*BV,g,off})}return L}
function flat(o,q){const p=q.g.attributes.position.array,R=[],I=[];for(let i=0;i<BV;i++){const k=(q.raw+i)*3;R.push([p[k]+q.off[0],p[k+1]+q.off[1],p[k+2]+q.off[2]]);I.push(i)}put(o,R,I,q.col,null,q.off)}
// helmets, packs, pouches, belts, weapons
function kit(o,q){const {c,h,col,off}=q,n=LQ()?8:12,s=[...h].sort((a,b)=>a-b),go=(ax,k,pr,sq)=>turn(o,c,h,ax,k,pr,sq,col,null,off);
 if(c[1]>1.59&&c[1]<1.64&&Math.abs(c[0])>.2&&h[2]>.15)return; // the flaps of the box helmet: the round one has its own rim
 if(c[1]>1.6&&h[0]>.09&&h[2]>.09&&Math.abs(c[0])<.12)return h[1]>.018&&h[1]<.032?turn(o,c,[h[0]*.93,h[1],h[2]*.95],1,n,PR.disc,1,col,null,off):go(1,n,h[1]<.032?PR.disc:PR.dome,1);
 if(c[1]>1.7&&h[1]<.008)return; // helmet net strips
 if(h[0]>.22&&h[2]>.13)return h[1]<.1?turn(o,c,[h[0]*.87,h[1]*.7,h[2]*.98],1,body(),PR.disc,.78,col,null,off):go(1,body(),PR.torso,.78); // belt, flak vest
 if(s[2]>.14&&s[1]<.05)return go(h.indexOf(s[2]),6,PR.rod,.8); // barrels and stocks
 if(s[0]<.026)return flat(o,q); // straps, badges
 if(c[1]<.5)return go(1,LQ()?6:8,PR.bag,.9);
 return go(1,LQ()?6:8,PR.bag,.55)}
// a block with rounded edges for the guns and hands you hold: never bigger than the box it replaces, and small parts (sights) stay exact
P.block=function(w,h,l){const H=[w/2,h/2,l/2],s=[w,h,l].sort((a,b)=>a-b);if(s[0]<.014||s[2]<.05)return new T.BoxGeometry(w,h,l);const ax=[w,h,l].indexOf(s[2]),e=1-Math.min(.3,s[0]*.3/s[2]),o=ACC();
 turn(o,[0,0,0],H,ax,LQ()?8:12,[[-1,.86,.86],[-e,1,1],[e,1,1],[1,.86,.86]],.5,[1,1,1],null,[0,0,0]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(o.N,3));return g};
const mix=(a,b,k)=>a+(b-a)*k,BOOT=[0.115,0.09,0.066];
// the arm bent from the shoulder over the elbow to the hand on the rifle
const armTo=(s,h,out)=>v=>{const sx=v[0]>0?.33:-.33,k=(1.39-v[1])/.58,d=[h[0]-s[0],h[1]-s[1],h[2]-s[2]],l=Math.hypot(...d);d.forEach((q,i)=>d[i]=q/l);
 const e=Math.hypot(d[1],d[2]),z=[0,d[2]/e,-d[1]/e],x=[d[1]*z[2]-d[2]*z[1],d[2]*z[0]-d[0]*z[2],d[0]*z[1]-d[1]*z[0]],q=x[0]<0?-1:1,a=(v[0]-sx)*q,b=v[2]-.06,w=Math.sin(Math.PI*Math.max(0,Math.min(1,k)));return[0,1,2].map(i=>mix(s[i],h[i],k)+x[i]*a+z[i]*b+out[i]*w)};
const HR=[0.29,1.09,0.1],HL=[0.215,1.1,0.47];
const limb=()=>LQ()?6:8,body=()=>LQ()?8:12;
const boot=(o,x,off)=>turn(o,[x,.07,.045],[.078,.07,.155],2,limb(),PR.boot,.75,BOOT,v=>[v[0],Math.max(.004,v[1]),v[2]],off);
const face=(o,q,off)=>{turn(o,q.c,q.h,1,body(),PR.head,.9,q.col,null,off);turn(o,[0,1.545,.128],[.017,.03,.022],1,5,PR.bag,1,q.col,null,off)};
P.stand=function(g){let r=done.get(g);if(r)return r;const L=boxes(g,[0,0,0]),Z=[0,0,0],o=ACC();
 for(const s of[-1,1]){const q=L[s<0?0:1];turn(o,q.c,q.h,1,limb(),PR.leg,.95,q.col,null,Z);boot(o,.12*s,Z);for(const k of L.slice(7))if(k.c[1]<.5&&k.c[0]*s>0)kit(o,k)} // gaiters go with their leg
 const leg=o.P.length/6;turn(o,L[2].c,L[2].h,1,body(),PR.torso,.78,L[2].col,null,Z);
 turn(o,L[4].c,L[4].h,1,limb(),PR.arm,1,L[4].col,armTo([-.29,1.35,0],HL,[-.09,-.1,-.02]),Z);turn(o,L[5].c,L[5].h,1,limb(),PR.arm,1,L[5].col,armTo([.29,1.35,0],HR,[.07,-.03,-.11]),Z);
 const sk=L[6].col;face(o,L[6],Z);turn(o,[0,1.44,-.005],[.062,.06,.066],1,limb(),PR.rod,1,sk,null,Z);
 turn(o,[HL[0],HL[1]-.01,HL[2]+.02],[.045,.05,.055],2,6,PR.ball,1,sk,null,Z);turn(o,[HR[0]-.01,HR[1]-.01,HR[2]+.03],[.045,.05,.05],2,6,PR.ball,1,sk,null,Z);
 kit(o,L[3]);for(const k of L.slice(7))if(k.c[1]>=.5||Math.abs(k.c[0])<.01)kit(o,k);r=geo(o,leg);done.set(g,r);return r};
// the jointed body (wounded, fallen, bailed-out crews): the same shapes, part by part. Offsets put each part back on the painted sheet
P.pose=function(G){let q=done.get(G);if(q)return q;const one=(g,off,f)=>{const o=ACC();boxes(g,off).forEach((b,i)=>f(o,b,i,off));return geo(o)};
 q={mg:G.mg,hole:one(G.hole,[0,.82,0],(o,b)=>flat(o,b)),tor:one(G.tor,[0,.82,0],(o,b,i,f)=>i===0?turn(o,b.c,b.h,1,body(),PR.torso,.78,b.col,null,f):kit(o,b)),
  hd:one(G.hd,[0,1.58,0],(o,b,i,f)=>{if(i===0){face(o,b,f);turn(o,[0,1.44,-.005],[.062,.06,.066],1,limb(),PR.rod,1,b.col,null,f)}else if(!(b.h[2]<.03&&b.c[2]<-.08))kit(o,b)}), // the back of the head is painted, no hair box
  arm:one(G.arm,[.33,1.38,.04],(o,b,i,f)=>i===0?turn(o,b.c,b.h,1,limb(),PR.arm,1,b.col,null,f):turn(o,b.c,[b.h[0]*.85,b.h[1]*1.3,b.h[2]*.85],1,6,PR.ball,1,b.col,null,f)),
  leg:one(G.leg,[.12,.82,0],(o,b,i,f)=>i===0?turn(o,b.c,b.h,1,limb(),PR.leg,.95,b.col,null,f):i===1?boot(o,.12,f):kit(o,b))};done.set(G,q);return q};
P.kitOf={boxes,turn,kit,face,boot,PR,ACC,geo,limb,body}; // for gait.js
// ---------- trees, hedges and grass: painted leaves on crossed cards, the way games of that time did it ----------
// One sheet of 4 x 2 cells: r light and shade, g snow, b the plain outline used far away (no flicker), a the ragged edge up close
P.leafTex=A.psLeaf;const CELL={crown:0,top:1,bush:2,pine:3,twig:4,frond:5,grass:6,scrub:7};
function leafSheet(n){let s=4711;const R=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296},W=n*4,H=n*2,d=new Uint8Array(W*H*4);
 const px=(c,x,y,v,g,a,b)=>{x=Math.floor(x*n);y=Math.floor(y*n);if(x<1||y<1||x>=n-1||y>=n-1)return;const i=((c>>2)*n+y)*W*4+((c&3)*n+x)*4;if(v!==null)d[i]=Math.max(0,Math.min(255,v*255));if(g!==null)d[i+1]=g*255;if(a)d[i+3]=255;if(b)d[i+2]=255};
 const disc=(c,x,y,rx,ry,v,g,a,b)=>{const st=.5/n;for(let u=-rx;u<=rx;u+=st)for(let w=-ry;w<=ry;w+=st)if(u*u/(rx*rx)+w*w/(ry*ry)<=1)px(c,x+u,y+w,v,g,a,b)};
 const line=(c,x0,y0,x1,y1,w,v,g,b)=>{const l=Math.hypot(x1-x0,y1-y0),k=Math.ceil(l*n*1.5);for(let i=0;i<=k;i++){const t=i/k;disc(c,x0+(x1-x0)*t,y0+(y1-y0)*t,w*(1-t*.6),w*(1-t*.6),v+(R()-.5)*.08,g,1,b)}};
 // lobes of leaves: dark inside, clumps lighter towards the light, loose leaves along the edge
 const leaves=(c,L,k,sz,fill)=>{for(const [x,y,r] of L){disc(c,x,y,r*.94,r*.94,null,null,0,1);if(fill)disc(c,x,y,r*fill,r*fill,.16,0,1,0)}
  const N=[];for(const [x,y,r] of L)for(let i=0;i<k*r*r;i++){const a=R()*6.283,q=Math.sqrt(R())*r*1.04;N.push([x+Math.cos(a)*q,y+Math.sin(a)*q,(Math.sin(a)*.75-Math.cos(a)*.45)*q/r,y])}
  N.sort((a,b)=>a[2]+R()*.5-b[2]-R()*.5);for(const [x,y,l,yy] of N){const v=.36+l*.24+(yy-.5)*.2+(R()-.5)*.2;disc(c,x,y,sz*(.6+R()*.8),sz*(.45+R()*.5),v,0,1,0)}};
 leaves(0,[[.5,.52,.3],[.3,.4,.2],[.7,.42,.21],[.36,.66,.2],[.64,.7,.2],[.5,.8,.15],[.2,.55,.12],[.81,.58,.12],[.5,.26,.16]],3600,.016,.74);
 leaves(1,[[.5,.5,.32],[.26,.4,.18],[.74,.44,.18],[.4,.75,.19],[.63,.74,.17],[.46,.24,.17],[.72,.27,.12]],3600,.016,.74);
 leaves(2,[[.5,.3,.27],[.25,.27,.22],[.75,.26,.22],[.36,.5,.22],[.64,.54,.23],[.13,.2,.12],[.88,.18,.11],[.5,.7,.13],[.5,.1,.12],[.25,.08,.11],[.75,.08,.11]],3800,.017,.78);
 // fir: tiers of hanging branches, snow lying on top of them
 line(3,.5,.02,.5,.95,.022,.18,0,1);for(let t=0;t<13;t++){const y=.08+t*.068,w=.45*Math.pow(1-t/13.6,.85);for(let k=0;k<n*.9;k++){const q=(R()*2-1),x=.5+q*w,yy=y+.05*(1-Math.abs(q))-.035*Math.abs(q)+(R()-.5)*.03,sn=R()<.42;for(let j=0;j<.07;j+=.5/n)px(3,x,yy-j,sn&&j<.022?.8:.3+.2*(1-j/.07)+(R()-.5)*.16,sn&&j<.022?1:0,1,0)}for(let x=-w*.93;x<w*.93;x+=.5/n)for(let j=0;j<.075;j+=.5/n)px(3,.5+x,y+.04-.06*Math.abs(x)/w-j,null,null,0,1)}
 // bare crown
 const br=(x,y,a,l,w)=>{const x1=x+Math.cos(a)*l,y1=y+Math.sin(a)*l;line(4,x,y,x1,y1,w,.42,0,0);if(l>.045)for(let i=0;i<3;i++)br(x+(x1-x)*(.45+i*.27),y+(y1-y)*(.45+i*.27),a+(R()-.5)*1.5,l*(.58+R()*.16),w*.62)};br(.5,.02,1.57,.3,.016);br(.5,.2,1.0,.25,.012);br(.5,.2,2.15,.25,.012);disc(4,.5,.55,.3,.38,null,null,0,1);
 // palm leaf: x along the rib
 line(5,.02,.5,.98,.5,.02,.55,0,1);for(let i=0;i<46;i++){const x=.04+i*.0205,l=.44*Math.sin(Math.min(1,.18+x*1.1)*Math.PI*.86);for(const q of[-1,1])line(5,x,.5,x+.1,.5+q*l,.011,.44+R()*.2,0,0)}for(let x=.03;x<.95;x+=.5/n){const l=.3*Math.sin(Math.min(1,.18+x*1.1)*Math.PI*.86);for(let v=-l;v<l;v+=.5/n)px(5,x,.5+v,null,null,0,1)}
 for(let i=0;i<70;i++){const x=.08+R()*.84,h=.45+R()*.5;line(6,x,.0,x+(R()-.5)*.3,h,.012,.3+R()*.35,0,0)}for(let x=.1;x<.9;x+=.5/n)for(let y=0;y<.55;y+=.5/n)px(6,x,y,null,null,0,1);
 for(let i=0;i<26;i++){const a=.25+R()*2.6,l=.35+R()*.45;line(7,.5+(R()-.5)*.3,.02,.5+Math.cos(a)*l*.62,.02+Math.sin(a)*l,.009,.35+R()*.2,0,0)}leaves(7,[[.5,.35,.22],[.28,.28,.17],[.73,.3,.18],[.5,.58,.15]],1500,.014,0);
 const t=new T.DataTexture(d,W,H,T.RGBAFormat);t.needsUpdate=true;return t}
let LT=null;P.leaves=function(on){if(!LT)LT={r:leafSheet(64),s:leafSheet(128)};for(const k of['r','s'])LT[k].magFilter=LT[k].minFilter=k==='r'?T.NearestFilter:T.LinearFilter;A.psLeaf.value=on?LT.r:LT.s;A.psCell.value=on?64:128};
// a card: centre, half width (vector), half height (vector), cell. Both sides are drawn; light falls on it as on a round crown
function veg(base){const o={P:[],N:[],C:[],L:[]};if(base){const g=base.index?base.toNonIndexed():base,p=g.attributes.position.array,m=g.attributes.normal.array,c=g.attributes.color&&g.attributes.color.array;for(let i=0;i<p.length;i++){o.P.push(p[i]);o.N.push(m[i]);o.C.push(c?c[i]:1)}for(let i=0;i<p.length/3;i++)o.L.push(0,0,-1)}
 o.card=(c,u,v,cell,col,mid)=>{const K=new T.Color(col===undefined?0xffffff:col),Q=[[-1,-1],[1,-1],[1,1],[-1,1]],pt=q=>[0,1,2].map(i=>c[i]+u[i]*q[0]+v[i]*q[1]);mid=mid||c;
  for(const I of[[0,1,2,0,2,3],[0,2,1,0,3,2]])for(const i of I){const q=pt(Q[i]),n=[q[0]-mid[0],(q[1]-mid[1])*.7,q[2]-mid[2]],l=Math.hypot(...n)||1;n[0]=n[0]/l*.55;n[1]=n[1]/l*.45+.75;n[2]=n[2]/l*.55;const w=Math.hypot(...n);o.P.push(...q);o.N.push(n[0]/w,n[1]/w,n[2]/w);o.C.push(K.r,K.g,K.b);o.L.push((Q[i][0]+1)/2,(Q[i][1]+1)/2,cell)}return o};
 // n upright cards crossed in the middle
 o.star=(x,y,z,r,h,cell,col,n,a0)=>{if(LQ())n=2;for(let k=0;k<n;k++){const a=(a0||0)+k*Math.PI/n;o.card([x,y,z],[Math.cos(a)*r,0,Math.sin(a)*r],[0,h,0],cell,col)}return o};
 o.lid=(x,y,z,r,cell,col,t)=>LQ()&&!t?o:o.card([x,y,z],[r,(t||0)*r,0],[0,(t||0)*r*.6,-r],cell,col,[x,y-r,z]);
 o.geo=()=>{const g=new T.BufferGeometry();for(const [k,a] of[['position',o.P],['normal',o.N],['color',o.C],['aL',o.L]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));return g};return o}
P.veg={
 crown:()=>veg().star(0,5.6,0,3.3,3.7,CELL.crown,undefined,3,.2).lid(0,5.0,0,3.0,CELL.top,0xb8b8b8).lid(0,6.7,0,2.7,CELL.top,undefined,.12).geo(),
 birch:()=>veg().star(0,7.4,0,2.0,3.3,CELL.crown,undefined,3,.2).lid(0,7.2,0,1.7,CELL.top,0xc8c8c8).lid(0,8.6,0,1.4,CELL.top,undefined,.1).geo(),
 bare:()=>veg().star(0,7.2,0,2.3,3.4,CELL.twig,undefined,3,.2).geo(),
 pine:()=>veg().star(0,5.2,0,3.0,4.1,CELL.pine,0x3f5540,3,.2).lid(0,2.8,0,2.2,CELL.top,0x36493a).lid(0,5.0,0,1.5,CELL.top,0x4a5e4c).geo(),
 bush:()=>{const o=veg().star(0,.95,0,1.7,1.1,CELL.bush,undefined,3,.3);return(LQ()?o:o.lid(0,1.0,0,1.35,CELL.top,undefined,.08)).geo()}};
const GBcol=(f)=>{const b=new A.GB();f(b);return b.mesh().geometry};
P.trop=()=>{const cy=(a,b,h,n)=>new T.CylinderGeometry(a,b,h,n||7,1,true);
 const g0=veg(GBcol(b=>b.add(cy(.22,.42,8.5),0x5b4c3a,0,4.25,0))).star(0,9.0,0,5.2,3.6,CELL.crown,0x4b7540,3,.3).lid(0,8.0,0,4.8,CELL.top,0x36582f).lid(0,10.2,0,4.2,CELL.top,0x527d46,.08).star(2.6,6.9,1.3,2.9,2.3,CELL.crown,0x5a8444,2,.9).geo();
 const g1=palm(veg(GBcol(b=>b.add(cy(.13,.24,7.6),0x6e604a,.3,3.8,0,0,0,-.08))),[.6,7.5,0],9,4.9,0x6f9440,0x86a34e);
 const g2=veg().star(0,1.35,0,1.45,1.4,CELL.crown,0x467035,3,.2).lid(0,1.6,0,1.2,CELL.top,0x51803c).geo();
 const g3=veg(GBcol(b=>{b.add(cy(.15,.22,7.2),0x77705e,0,3.6,0);b.box(.3,.5,.06,0xcbc3a2,0,1.3,.2)})).star(0,7.9,0,2.7,1.9,CELL.crown,0x4d7a3f,3,.2).lid(0,7.7,0,2.4,CELL.top,0x41683a).geo();
 const bu=veg().star(0,1.25,0,1.0,1.35,CELL.grass,0xbac366,3,.3).geo();return{tree:[g0,g1,g2,g3],bush:bu}};
function palm(o,c,n,l,c1,c2){for(let k=0;k<n;k++){const a=k/n*6.283+.2,up=.12+(k%3)*.16,dx=Math.cos(a),dz=Math.sin(a),w=.78;let p=[c[0],c[1],c[2]];const s=[[.5,up],[.5,-.45-(k%2)*.2]]; // two pieces, so the leaf hangs over
  s.forEach(([f,r],i)=>{const L=l*f,q=[p[0]+dx*L*Math.cos(r),p[1]+L*Math.sin(r),p[2]+dz*L*Math.cos(r)],m=p.map((v,j)=>(v+q[j])/2),n0=o.L.length;o.card(m,[(q[0]-p[0])/2,(q[1]-p[1])/2,(q[2]-p[2])/2],[-dz*w,0,dx*w],CELL.frond,k%2?c1:c2,[c[0],c[1]-2,c[2]]);for(let j=n0;j<o.L.length;j+=3)o.L[j]=o.L[j]*.5+i*.5;p=q})}return o.geo()}
P.desert=()=>{const cy=(a,b,h,n)=>new T.CylinderGeometry(a,b,h,n||7,1,true);
 const g0=veg(GBcol(b=>{b.add(cy(.14,.26,4.2),0x5e4c38,.2,2.1,0,0,0,-.12);b.add(cy(.08,.14,2.2),0x5e4c38,.9,4.3,.2,0,0,-.7)})).lid(.7,5.3,0,3.7,CELL.top,0x8b985a,.04).lid(1.0,4.9,.3,3.0,CELL.top,0x6d7846,-.05).star(.8,5.2,0,3.3,.85,CELL.bush,0x8b985a,3,.3).geo();
 const g1=palm(veg(GBcol(b=>b.add(cy(.15,.27,8.4),0x7a6a50,.3,4.2,0,0,0,-.07))),[.58,8.3,0],10,5.0,0x7d934c,0x93a25a);
 return{tree:[g0,g1],bush:veg().star(0,.55,0,1.0,.62,CELL.scrub,0xc2ba82,3,.3).geo()}};
// shadows with the same ragged edge
let DM=null;P.shade=im=>{if(!A.shadows)return;if(!DM){DM=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});DM.onBeforeCompile=sh=>{sh.uniforms.uLeaf=A.psLeaf;sh.vertexShader='attribute vec3 aL;varying vec3 vL;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vL=aL;');
  sh.fragmentShader='uniform sampler2D uLeaf;varying vec3 vL;\n'+sh.fragmentShader.replace('void main() {','void main() {\n if(vL.z>-0.5&&texture2D(uLeaf,(vec2(mod(floor(vL.z+0.5),4.0),floor(floor(vL.z+0.5)/4.0))+clamp(vL.xy,0.02,0.98))/vec2(4.0,2.0)).a<0.5)discard;')};DM.customProgramCacheKey=()=>'psleafdepth'}im.customDepthMaterial=DM};
// ---------- the picture ----------
// tC, tD: the scene drawn small, S x S dots for every block. A block shows the average of its dots, pulled towards the one that stands out most:
// (worked out once per block, then enlarged)
// so a far tank or man fills whole blocks instead of melting into the grass, and nothing flickers from frame to frame
const FS=`precision highp float;precision highp sampler2D;uniform sampler2D tC,tD,tP;uniform float K;uniform int S;uniform vec2 cl,size,hf;uniform float sky,gr,t,pk;uniform mat3 rot;uniform vec2 dn;
float bay(vec2 c){ivec2 q=ivec2(mod(c,4.));vec4 r=q.y==0?vec4(-4,0,-3,1):q.y==1?vec4(2,-2,3,-1):q.y==2?vec4(-3,1,-4,0):vec4(3,-1,2,-2);return((q.x==0?r.x:q.x==1?r.y:q.x==2?r.z:r.w)+4.5)/8.;}
void main(){vec2 cell=floor(gl_FragCoord.xy);ivec2 o=ivec2(cell)*S;vec3 c=vec3(0.),e=c,v[16];float mk=0.;float n=float(S*S);
 for(int i=0;i<S*S;i++){vec4 q=texelFetch(tC,o+ivec2(i%S,i/S),0);v[i]=min(q.rgb,1.);mk=max(mk,step(q.a,.7));c+=v[i]/n;}
 float lm=dot(c,vec3(.3,.59,.11)),far=-1.;for(int i=0;i<S*S;i++){float d=abs(dot(v[i],vec3(.3,.59,.11))-lm);if(d>far){far=d;e=v[i];}}
 c=mix(c,e,pk*mix(.25,1.,mk));if(gr<0.){gl_FragColor=vec4(floor(c*dn.x+mix(.5,bay(cell),dn.y))/dn.x,1.);return;} // night vision: its own colours
 float dr=texelFetch(tD,o+S/2,0).r;
 if(dr>.999999&&sky>0.){vec2 n=((cell+.5)*K)/size*2.-1.;vec3 v=normalize(rot*vec3(n*hf,-1.));float h=smoothstep(.05,.3,v.y); // painted cloud cover, clear of the horizon where the targets are
  if(h>0.){vec2 u=v.xz/(v.y+.12)*.55+t*.004;float a=texture2D(tP,(floor(fract(u*.5)*64.)+.5+vec2(128.,64.))/vec2(256.,128.)).r,a2=texture2D(tP,(floor(fract(u*1.7)*64.)+.5+vec2(128.,64.))/vec2(256.,128.)).r;c*=1.-sky*h*(.12+.2*v.y+(.62-a*.75-a2*.25)*.42);}}
 // muted browns and greens with deep shadows
 float l=dot(c,vec3(.3,.59,.11));vec3 g=mix(vec3(l),c,.86)*vec3(1.02,.98,.88);g*=mix(1.,.62+.42*smoothstep(.02,.7,l),.8);c=mix(c,g,gr);
 gl_FragColor=vec4(floor(clamp(c,0.,1.)*dn.x+mix(.5,bay(cell),dn.y))/dn.x,1.);}`;
const BF=`precision highp float;precision highp sampler2D;uniform sampler2D tC;uniform float K;void main(){gl_FragColor=vec4(texelFetch(tC,ivec2(gl_FragCoord.xy/K),0).rgb,1.);}`;
const HF=`precision highp float;precision highp sampler2D;uniform sampler2D tC;uniform float k;uniform vec2 dn;
float bay(vec2 c){ivec2 q=ivec2(mod(c,4.));vec4 r=q.y==0?vec4(-4,0,-3,1):q.y==1?vec4(2,-2,3,-1):q.y==2?vec4(-3,1,-4,0):vec4(3,-1,2,-2);return((q.x==0?r.x:q.x==1?r.y:q.x==2?r.z:r.w)+4.5)/8.;}
void main(){vec2 c=floor(gl_FragCoord.xy/k);vec4 v=texelFetch(tC,min(ivec2(c),textureSize(tC,0)-1),0);if(v.a<.004)discard;float l=dot(v.rgb,vec3(.3,.59,.11));v.rgb=mix(vec3(l),v.rgb,.86)*vec3(.98,.94,.84);v.rgb=floor(clamp(v.rgb,0.,1.)*dn.x+mix(.5,bay(c),dn.y))/dn.x;gl_FragColor=vec4(v.rgb,min(v.a,1.));}`;
let R=null;const DN={value:new T.Vector2(31,1)};const sz=new T.Vector2(),cc=new T.Color(),m4=new T.Matrix4();
function setup(){const VS='void main(){gl_Position=vec4(position.xy,0.,1.);}',tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const O=(d)=>({minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,depthBuffer:d,stencilBuffer:false});const rt=new T.WebGLRenderTarget(8,8,O(true));rt.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType);
 const post=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,depthTest:false,depthWrite:false,uniforms:{dn:DN,tC:{value:rt.texture},tD:{value:rt.depthTexture},tP:X.page,K:{value:1},S:{value:3},pk:{value:0.6},cl:{value:new T.Vector2()},size:{value:new T.Vector2()},hf:{value:new T.Vector2()},sky:{value:0},gr:{value:1},t:{value:0},rot:{value:new T.Matrix3()}}});
 const bl=new T.WebGLRenderTarget(8,8,O(false)),big=new T.ShaderMaterial({vertexShader:VS,fragmentShader:BF,depthTest:false,depthWrite:false,uniforms:{tC:{value:bl.texture},K:{value:1}}});
 const hr=new T.WebGLRenderTarget(8,8,O(true)),hand=new T.ShaderMaterial({vertexShader:VS,fragmentShader:HF,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{dn:DN,tC:{value:hr.texture},k:{value:1}}});
 const mk=m=>{const s=new T.Scene(),q=new T.Mesh(tri,m);q.frustumCulled=false;s.add(q);return s};R={rt,hr,bl,big,post,hand,ps:mk(post),bs:mk(big),hs:mk(hand),cam:new T.Camera()}}
const lowQ=()=>A.sel&&A.sel.q==='low',block=h=>Math.max(1,Math.round(h/P.m.lines)); // dots per block: 2 x 2 on Low graphics (and no clouds), 3 x 3 on Medium, 4 x 4 on High
P.set=function(key,on){P.m=M[key]||M.light;P.on=on;A.psStill.value=key==='raw'||key==='coarse'?0:1;DN.value.fromArray(P.m.dots||[31,1]);pages();P.leaves(on);const f=on?T.NearestFilter:T.LinearFilter,t=X.man.value;if(t.magFilter!==f){t.magFilter=t.minFilter=f;t.needsUpdate=true}X.px.value.set(on?P.m.tex:0,on?P.m.warp:0)};
// The whole picture is drawn small, a few dots per block, whatever the distance and the zoom: open view, gun sight, binoculars and inside look the same.
// The small picture covers whole blocks, a little more than the screen, so the camera is widened by just that much and every thing stays exactly where it was.
function small(rn,cam,fn){rn.getDrawingBufferSize(sz);const w=sz.x,h=sz.y,k=P.k=block(h),S=Math.min(k,lowQ()?2:A.sel&&A.sel.q==='high'?4:3),bw=Math.ceil(w/k),bh=Math.ceil(h/k);if(R.rt.width!==bw*S||R.rt.height!==bh*S)R.rt.setSize(bw*S,bh*S);R.bw=bw;R.bh=bh;
 cam.updateMatrixWorld();const pm=cam.projectionMatrix,e=pm.elements,ax=w/(k*bw),ay=h/(k*bh);m4.copy(pm);for(let i=0;i<16;i+=4){e[i]=e[i]*ax+(ax-1)*e[i+3];e[i+1]=e[i+1]*ay+(ay-1)*e[i+3]}
 const zoom=0.7/Math.tan(cam.fov*Math.PI/360)*(cam.zoom||1);A.snap.value.set(bw/2,bh/2);X.near.value.set(P.m.near[0]*zoom,P.m.near[1]*zoom,Math.max(2,S));
 const sm=lowQ()?0:4;if(R.rt.samples!==sm){R.rt.dispose();R.rt.samples=sm} // smooth edges, so a thin far window fades instead of blinking
 const old=rn.getRenderTarget(),u=R.post.uniforms;rn.setRenderTarget(R.rt);A.psSoft.value=sm?1:0;try{fn(bw*S,bh*S,S/k)}finally{A.psSoft.value=0;rn.setRenderTarget(old);pm.copy(m4)}
 u.K.value=k;u.S.value=S;u.size.value.set(w,h);u.cl.value.set(cam.near,cam.far)}
function show(rn){const sh=rn.shadowMap.autoUpdate,old=rn.getRenderTarget(),w=R.bw,h=R.bh;if(R.bl.width!==w||R.bl.height!==h)R.bl.setSize(w,h);rn.shadowMap.autoUpdate=false;rn.setRenderTarget(R.bl);rn.render(R.ps,R.cam);rn.setRenderTarget(old);R.big.uniforms.K.value=P.k;rn.render(R.bs,R.cam);rn.shadowMap.autoUpdate=sh}
const PX=['uH','px','h']; // snow, smoke and far lights are sized in screen pixels
// False if this device can't do it (then the plain picture is drawn)
P.draw=function(rn,scene,cam){if(!rn.capabilities.isWebGL2)return false;if(!R)setup();const pts=[];
 for(const o of scene.children){const q=o.isPoints?o:o.name==='ac130far'?o.children.find(c=>c.isPoints):null;if(q&&q.material.uniforms)for(const n of PX){const v=q.material.uniforms[n];if(v)pts.push([v,v.value])}}
 try{small(rn,cam,(w,h,f)=>{for(const [v,a] of pts)v.value=a*f;rn.render(scene,cam)})}finally{for(const [v,a] of pts)v.value=a}
 const u=R.post.uniforms,th=Math.tan(cam.fov*Math.PI/360)/(cam.zoom||1);u.hf.value.set(th*cam.aspect,th);u.sky.value=lowQ()?0:P.m.sky*(A.night&&A.night()?0.4:1);u.gr.value=/dusk|night|ember/.test(A.weather&&A.weather.name||'')?0.45:1;u.t.value=(A.time||0)%1000;u.rot.value.setFromMatrix4(cam.matrixWorld);show(rn);
 return true};
// night vision, in the same blocks
P.tube=function(rn,scene,cam,o){if(!rn.capabilities.isWebGL2)return false;if(!R)setup();small(rn,cam,(w,h)=>A.nv.render(rn,scene,cam,Object.assign({w,h},o)));R.post.uniforms.gr.value=-1;show(rn);return true};
// the gun in your hands: flat faces, grain, and the same blocks as the ground. Its sights are drawn in the same blocks when it is raised to the eye
const skin=m=>{if(!m.isMeshLambertMaterial||m.userData.ps)return;m.userData.ps=1;m.onBeforeCompile=A.psHand;m.customProgramCacheKey=()=>'pshand';m.needsUpdate=true};
const bare=m=>{if(!m.userData.ps)return;m.userData.ps=0;m.onBeforeCompile=T.Material.prototype.onBeforeCompile;delete m.customProgramCacheKey;m.needsUpdate=true};
P.hands=function(rn,p){const h=p.hands,on=P.on&&rn.capabilities.isWebGL2;if(h&&h.scene&&h.ps!==on&&(on||h.ps)){h.ps=on;h.scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(on?skin:bare)})}
 if(!on||p.fly){p.render(rn);return}if(!R)setup();rn.getDrawingBufferSize(sz);const k=block(sz.y),w=Math.ceil(sz.x/k),hh=Math.ceil(sz.y/k),hc=h&&h.cam;if(R.hr.width!==w||R.hr.height!==hh)R.hr.setSize(w,hh);if(hc)hc.setViewOffset(sz.x,sz.y,0,sz.y-k*hh,k*w,k*hh); // whole blocks, sights exactly where they were
 const old=rn.getRenderTarget(),ac=rn.autoClear,al=rn.getClearAlpha();rn.getClearColor(cc);rn.setRenderTarget(R.hr);rn.setClearColor(0,0);rn.clear();p.render(rn);if(hc)hc.clearViewOffset();rn.setRenderTarget(old);rn.setClearColor(cc,al);R.hand.uniforms.k.value=k;rn.autoClear=false;rn.render(R.hs,R.cam);rn.autoClear=ac};
})(window.AH);
