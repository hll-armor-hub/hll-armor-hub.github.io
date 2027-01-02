// The edge of the map. Two things: (1) very simple land beyond it, so nobody ever looks into nothing: the ground runs on in big flat fields, hills,
// woods, villages or sea that fit the map and fade into the haze. One merged mesh per side of the map, no collision, nothing that thinks.
// (2) a line of marker posts 30 m inside the real edge. A player who crosses it gets a warning and a countdown, then a mine. Computer crews stay inside.
(function(A){
const T=THREE,H=A.HALF,LINE=H-30,TIME=15;A.EDGE={line:LINE,time:TIME,on:true};
// what stands out there. hill: height of the far hills, hedge: share of field borders with a hedge, tree: clumps, cone: conifers, vil: villages, spire: with a church, ruin: shell-torn blocks, rock
const KIND={temperate:{hill:26,hedge:.6,tree:330,vil:9,spire:.6},steppe:{hill:16,hedge:.1,tree:90,vil:6,spire:0},winter:{hill:34,hedge:.12,tree:420,cone:1,vil:7,spire:.6},tropical:{hill:26,hedge:.12,tree:620,vil:5,hut:1},desert:{hill:46,hedge:0,tree:0,rock:170,vil:0}};
const MAP={hurtgen:{hill:48,hedge:0,tree:900,cone:1,vil:2},stalingrad:{hill:7,hedge:0,tree:0,ruin:170,vil:0},driel:{hill:4,hedge:.35,vil:10},utah:{hill:12},omaha:{hill:22},khesanh:{hill:150,tree:800,vil:0},dakto:{hill:130,tree:900,vil:0},thanhhoa:{hill:70},longtan:{hill:55},hue:{hill:18,vil:12},phl:{hill:16},tobruk:{hill:40,vil:3,flat:1,rock:110}};
const D=[0,25,60,105,160,225,305,400,520,680,900,1250,2500],K=62,NC=K*4; // rows outward, columns round the map
function kind(M){const b=A.tropical?'tropical':A.desert?'desert':A.winter?'winter':A.steppe?'steppe':'temperate';return Object.assign({b},KIND[b],MAP[A.mapKey]||{})}
const sm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
A.edgeLand=function(scene,M){let s=2166136261;for(const ch of A.mapKey)s=Math.imul(s^ch.charCodeAt(0),16777619);s=s>>>0||1; // its own dice: never touches the map's
 const R=(a,b)=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return a+s/4294967296*(b-a)},Q=kind(M),c=new T.Color(),ph=R(0,6);
 const ring=[];for(let q=0;q<4;q++)for(let k=0;k<K;k++){const t=-H+k*A.SIZE/K;ring.push(q===0?[t,-H]:q===1?[H,t]:q===2?[-t,H]:[-H,-t])}
 // colours of the real ground close to the edge, so the seam disappears
 const col=A.terrain.geometry.attributes.color,GN=Math.round(Math.sqrt(col.count)),at=(x,z)=>{const i=A.clamp(Math.round((x+H)/A.SIZE*(GN-1)),0,GN-1),j=A.clamp(Math.round((z+H)/A.SIZE*(GN-1)),0,GN-1),n=j*GN+i;return[col.getX(n),col.getY(n),col.getZ(n)]};
 const SD=ring.map(p=>!!(A.dday&&!A.isWater(p[0]*.995,p[1]*.995)&&A.beachOn(M.real,p[0]*.995,p[1]*.995))),wet=ring.map((p,i)=>!SD[i]&&(A.isWater(p[0]*.995,p[1]*.995)||!!(A.beachOn&&A.beachOn(M.real,p[0]*.995,p[1]*.995)))),pal=[];for(let i=0;i<400&&pal.length<26;i++){const p=ring[Math.floor(R(0,NC))],k=R(.86,.97),x=p[0]*k,z=p[1]*k;if(A.isWater(x,z)||A.isMarsh(x,z)||M.roads.some(r=>r.some(q=>Math.hypot(q[0]-x,q[1]-z)<25)))continue;pal.push(at(x,z))}if(!pal.length)pal.push([.4,.42,.25]);
 const WATER=A.desert?0x3d6a70:A.tropical?0x5a5338:0x4b5a5a;c.setHex(WATER);const wc=[c.r,c.g,c.b];
 let base=0,bn=0;ring.forEach((p,i)=>{if(!wet[i]){base+=A.H(p[0],p[1]);bn++}});base=bn?base/bn:0;
 // land that has the sea on one side keeps it: long runs of water at the edge stay flat, and the hills rise only away from them
 const dry=ring.map((p,i)=>{let d=30;for(let k=0;k<30;k++)if(wet[(i+k)%NC]||wet[(i-k+NC)%NC]){d=k;break}return d});
 const hill=(x,z,d)=>Q.hill*sm(170,1000,d)*(.45+.38*Math.sin(x*.0043+ph)*Math.cos(z*.0037-ph)+.3*Math.sin(x*.0091-z*.0078+ph*2));
 const Y=[],P=(r,k)=>{const p=ring[k],f=1+D[r]/H;return A.dday&&p[1]<0&&p[1]>-H?[p[0]*f,p[1]]:[p[0]*f,p[1]*f]};
 for(let r=0;r<D.length;r++)for(let k=0;k<NC;k++){const [x,z]=P(r,k),e=A.H(ring[k][0],ring[k][1]);if(r===0){Y.push(e);continue}
  if(wet[k]){Y.push(A.dday?-5:Math.min(base-1.35,M.quay?-.95:e+.85));continue}if(SD[k]){Y.push(e);continue}const a=sm(0,160,D[r]);Y.push(e*(1-a)+(base-.4)*a+Math.max(0,hill(x,z,D[r]))*sm(1,12,dry[k])+(r<11?R(-.5,.5)*a:0))}
 // height of that land at any spot outside
 const G=(x,z)=>{const m=Math.max(Math.abs(x),Math.abs(z)),d=m-H,px=x/m*H,pz=A.dday&&Math.abs(x)>H&&z<0&&z>-H?z:z/m*H;let u=pz<=-H+1e-3?(px+H):px>=H-1e-3?A.SIZE+pz+H:pz>=H-1e-3?2*A.SIZE+H-px:3*A.SIZE+H-pz;u=u/A.SIZE*K;const k=Math.floor(u)%NC,k2=(k+1)%NC,f=u-Math.floor(u);let r=0;while(r<D.length-2&&D[r+1]<d)r++;const g=A.clamp((d-D[r])/(D[r+1]-D[r]),0,1),y=(r,k)=>Y[r*NC+k];
  G.wet=wet[k]||wet[k2]||!!A.dday&&z<-250;return(y(r,k)*(1-f)+y(r,k2)*f)*(1-g)+(y(r+1,k)*(1-f)+y(r+1,k2)*f)*g};
 const JUN=[.21,.33,.13],out=[0,1,2,3].map(()=>({p:[],c:[]})),side=(x,z)=>Math.abs(z)>=Math.abs(x)?(z<0?0:2):(x>0?1:3);let B=out[0],C=[1,1,1];const sea={p:[],c:[]}; // water beyond the map, drawn as water
 const hex=h=>{c.setHex(h);return[c.r,c.g,c.b]},dim=(q,k)=>[q[0]*k,q[1]*k,q[2]*k],tri=(a,b,d)=>{B.p.push(...a,...b,...d);for(let i=0;i<3;i++)B.c.push(C[0],C[1],C[2])},quad=(a,b,d,e)=>{tri(a,b,d);tri(a,d,e)};
 // the ground
 for(let r=0;r<D.length-1;r++)for(let k=0;k<NC;k++){const k2=(k+1)%NC,a=P(r,k),b=P(r,k2),d=P(r+1,k),e=P(r+1,k2),v=(q,r,k)=>[q[0],Y[r*NC+k],q[1]];B=out[k/K|0];
  if((wet[k]||wet[k2])&&(wet[k]&&wet[k2]||Math.abs(Y[(r+1)*NC+k]-Y[(r+1)*NC+k2])<4)){B=sea;C=wc}else if(SD[k]&&SD[k2])C=at(ring[k][0],ring[k][1]);else{const f=pal[(Math.imul((k/3|0)*31+r*17+7,2654435761)>>>8)%pal.length],n=at(ring[k][0],ring[k][1]),t=r===0?.25:1,j=Q.b==='tropical'?sm(100,420,D[r])*.85:A.desert?sm(100,500,D[r])*.6:0,w=Q.b==='tropical'?JUN:pal[0];C=[0,1,2].map(i=>((n[i]*(1-t)+f[i]*t)*(1-j)+w[i]*j)*(1+R(-.03,.03)))}
  tri(v(a,r,k),v(b,r,k2),v(d,r+1,k));tri(v(b,r,k2),v(e,r+1,k2),v(d,r+1,k))}
 // roads run on
 const rc=hex(A.winter?0x8a8883:A.tropical?0x76492f:A.desert?0xa08a64:M.real?0x67665f:0x5f5746),ends=[];
 for(const rd of M.roads)for(const q of[rd,rd.slice().reverse()]){let i=q.findIndex(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))<H-14);if(i<0||i>3)continue;const a=q[i],b=i?q[i-1]:null,e=b||q[0];if(Math.max(Math.abs(e[0]),Math.abs(e[1]))<H-14)continue;let dx=e[0]-a[0],dz=e[1]-a[1],l=Math.hypot(dx,dz);if(l<1)continue;dx/=l;dz/=l;let x=a[0],z=a[1],g=0;while(Math.max(Math.abs(x),Math.abs(z))<H&&g++<900){x+=dx;z+=dz}if(g>=900||ends.some(o=>Math.hypot(o[0]-x,o[1]-z)<12))continue;ends.push([x,z,dx,dz]);
  B=out[side(x,z)];C=rc;let bend=R(-.0012,.0012),L=null;for(let t=0;t<760;t+=t<200?10:20){const nx=-dz*3,nz=dx*3,h=(x,z)=>G(x,z)+.22+t*.0012,w=G(x,z)*0+(G.wet?1:0),p=[[x+nx,h(x+nx,z+nz),z+nz],[x-nx,h(x-nx,z-nz),z-nz]];if(L&&!w)quad(L[0],p[0],p[1],L[1]);L=p;const st=t<200?10:20;x+=dx*st;z+=dz*st;const co=Math.cos(bend*st),si=Math.sin(bend*st);[dx,dz]=[dx*co-dz*si,dx*si+dz*co]}}
 const road=(x,z)=>ends.some(o=>{const t=(x-o[0])*o[2]+(z-o[1])*o[3];return t>-20&&Math.abs((x-o[0])*o[3]-(z-o[1])*o[2])<9+t*.12});
 const spot=(d0,d1)=>{const p=ring[Math.floor(R(0,NC))],f=1+(d0+(d1-d0)*Math.pow(R(0,1),1.25))/H,x=p[0]*f+R(-9,9),z=p[1]*f+R(-9,9);if(Math.max(Math.abs(x),Math.abs(z))<H+8)return null;const y=G(x,z);if(G.wet||road(x,z))return null;B=out[side(x,z)];return[x,y,z]};
 // hedgerows along the field borders
 const green=Q.b==='tropical'?[0x5b8038,0x6a9142,0x4d7030]:A.winter?[0x5f7463,0x748378,0x526657]:Q.b==='steppe'?[0x61703a,0x546233]:[0x5c7644,0x6a834c,0x506a3a];const GR=green.map(hex);
 const hedge=(a,b,h)=>{const n=Math.max(Math.abs(a[0]),Math.abs(a[1]))>H+200?1:Math.max(2,Math.min(4,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/11)));let q=a,h0=h*R(.75,1.2);for(let i=1;i<=n;i++){const e=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],h1=h*R(.65,1.3);hedge1(q,e,h0,h1);q=e;h0=h1}};
 const hedge1=(a,b,h,h2)=>{const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(road(mx,mz))return;const ya=G(a[0],a[1]);if(G.wet)return;const yb=G(b[0],b[1]);if(G.wet)return;B=out[side(mx,mz)];const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*1.6,nz=(b[0]-a[0])/l*1.6,g=GR[Math.floor(R(0,GR.length))];
  const p=(q,y,s,u)=>[q[0]+nx*s,y+u,q[1]+nz*s];C=g;quad(p(a,ya,1,-1),p(b,yb,1,-1),p(b,yb,.6,h2),p(a,ya,.6,h));quad(p(b,yb,-1,-1),p(a,ya,-1,-1),p(a,ya,-.6,h),p(b,yb,-.6,h2));C=dim(g,1.18);quad(p(a,ya,.6,h),p(b,yb,.6,h2),p(b,yb,-.6,h2),p(a,ya,-.6,h))};
 if(Q.hedge)for(let r=1;r<9;r++)for(let k=0;k<NC;k+=3){if(R(0,1)<Q.hedge)for(let i=0;i<3;i++)if(R(0,1)<.88)hedge(P(r,(k+i)%NC),P(r,(k+i+1)%NC),Q.b==='steppe'?R(4,7):R(2,4.4));if(R(0,1)<Q.hedge){const a=P(r,k),b=P(r+1,k),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];hedge(a,m,R(2,4.4));hedge(m,b,R(2,4.4))}}
 // trees: a cone or a rough lump, five sides
 const lump=(x,y,z,r,h,g,cone)=>{const n=5,o=R(0,6),v=[];for(let i=0;i<n;i++){const a=o+i/n*6.283;v.push([Math.cos(a),Math.sin(a)])}for(let i=0;i<n;i++){const a=v[i],b=v[(i+1)%n],k=.8+.25*a[0];
   if(cone){C=dim(g,k);tri([x+b[0]*r,y+h*.12,z+b[1]*r],[x+a[0]*r,y+h*.12,z+a[1]*r],[x,y+h,z])}
   else{C=dim(g,k*.82);quad([x+b[0]*r*.7,y-.5,z+b[1]*r*.7],[x+a[0]*r*.7,y-.5,z+a[1]*r*.7],[x+a[0]*r,y+h*.55,z+a[1]*r],[x+b[0]*r,y+h*.55,z+b[1]*r]);const t=.62,u=y+h*.88;C=dim(g,k*1.08);quad([x+b[0]*r,y+h*.55,z+b[1]*r],[x+a[0]*r,y+h*.55,z+a[1]*r],[x+a[0]*r*t,u,z+a[1]*r*t],[x+b[0]*r*t,u,z+b[1]*r*t]);C=dim(g,k*1.2);tri([x+b[0]*r*t,u,z+b[1]*r*t],[x+a[0]*r*t,u,z+a[1]*r*t],[x,y+h,z])}}};
 for(let i=0;i<(Q.tree||0);i++){const p=spot(6,760);if(!p)continue;const far=Math.max(Math.abs(p[0]),Math.abs(p[2]))-H,n=far<140?3:1;for(let j=0;j<n;j++){const x=p[0]+R(-7,7)*j,z=p[2]+R(-7,7)*j,w=far>300?R(6,13):R(1.9,3.9);lump(x,G(x,z),z,w*(Q.cone?.62:1),Q.cone?R(9,17):Q.b==='tropical'?R(6,12):R(6,10),GR[(i+j)%GR.length],Q.cone)}}
 for(let i=0;i<(Q.rock||0);i++){const p=spot(5,700);if(!p)continue;const r=R(1.2,5);lump(p[0],p[1],p[2],r,r*R(.35,.7),dim(pal[i%pal.length],R(.72,.95)))}
 // buildings: four walls and a roof
 const WALL=(Q.hut?[0x8a7a55,0x75683f,0xa09a86]:A.desert?[0xc9b991,0xb9a77c]:[0xa59c88,0x978c76,0x8d6f56,0xb1a992]).map(hex),ROOF=(Q.hut?[0x6f6238,0x5d5434]:A.winter?[0xc4c9cf,0xb4bac2]:[0x4a4a4e,0x5b3f30,0x54504c]).map(hex);
 const house=(x,z,w,d,h,a,flat,wl,rf)=>{const y=G(x,z);if(G.wet)return;const co=Math.cos(a),si=Math.sin(a),p=(u,v,t)=>[x+u*co+v*si,y+t,z-u*si+v*co],W=wl||WALL[Math.floor(R(0,WALL.length))],V=[[-w,-d],[w,-d],[w,d],[-w,d]];for(let i=0;i<4;i++){const e=V[i],f=V[(i+1)%4];C=dim(W,[.8,.95,1.06,.9][i]);quad(p(f[0],f[1],-2),p(e[0],e[1],-2),p(e[0],e[1],h),p(f[0],f[1],h))}
  const r=rf||ROOF[Math.floor(R(0,ROOF.length))];if(flat){C=dim(W,.75);quad(p(-w,d,h),p(w,d,h),p(w,-d,h),p(-w,-d,h));return}const t=h+d*.95;C=r;quad(p(-w,d+.4,h-.2),p(w,d+.4,h-.2),p(w,0,t),p(-w,0,t));C=dim(r,.85);quad(p(w,-d-.4,h-.2),p(-w,-d-.4,h-.2),p(-w,0,t),p(w,0,t));C=dim(W,.95);tri(p(w,d,h),p(w,-d,h),p(w,0,t));tri(p(-w,-d,h),p(-w,d,h),p(-w,0,t))};
 for(let i=0;i<(Q.vil||0);i++){const p=spot(60,520);if(!p)continue;const a=R(0,3),n=Math.floor(R(6,12));for(let j=0;j<n;j++){const u=(j-n/2)*R(11,15),v=(j%2?1:-1)*R(7,13),x=p[0]+u*Math.cos(a)+v*Math.sin(a),z=p[2]-u*Math.sin(a)+v*Math.cos(a);if(Math.max(Math.abs(x),Math.abs(z))<H+12||road(x,z))continue;B=out[side(x,z)];house(x,z,R(4,7),R(3,4.5),Q.hut?2.6:R(3.5,6.5),a+(j%5===0?1.57:0),Q.flat)}
  if(R(0,1)<(Q.spire||0)&&Math.max(Math.abs(p[0]),Math.abs(p[2]))>H+20){B=out[side(p[0],p[2])];const x=p[0]+4,z=p[2]+3,y=G(x,z);house(x,z,11,5,8,a);const t=R(17,24);house(x+Math.cos(a)*12,z-Math.sin(a)*12,2.7,2.7,t,a,1);lump(x+Math.cos(a)*12,y+t-1.6,z-Math.sin(a)*12,3.4,t*.55,ROOF[0],1)}}
 for(let i=0;i<(Q.ruin||0);i++){const p=spot(14,640);if(!p)continue;const g=hex([0x9a948c,0x8a8076,0xa08474,0x827f7c][i%4]),w=R(7,17),d=R(5,8),h=R(4,19),a=Math.round(R(0,2))*1.571+R(-.05,.05);house(p[0],p[2],w,d,h,a,1,g);house(p[0]+Math.cos(a)*w*.6,p[2]-Math.sin(a)*w*.6,w*.35,d*.98,h+R(2,7),a,1,g);if(i%14===0)house(p[0]+20,p[2]+9,1.3,1.3,R(26,38),0,1,hex(0x6a4c40))}
 // the marker posts: a stake with a red and white board
 const RED=hex(0xb23224),WHT=hex(0xd8d2c0),WD=hex(0x5a4a36);for(let q=0;q<4;q++)for(let t=-LINE;t<LINE;t+=9){const x=q===0?t:q===1?LINE:q===2?-t:-LINE,z=q===0?-LINE:q===1?t:q===2?LINE:-t;if(A.isWater(x,z)||A.isIce(x,z)||A.indoors(x,z,1))continue;const y=A.H(x,z),ux=q%2?0:1,uz=q%2?1:0;B=out[q];const b=(w,y0,y1,c1)=>{C=c1;const a=[x-ux*w,y+y0,z-uz*w],e=[x+ux*w,y+y0,z+uz*w],f=[x+ux*w,y+y1,z+uz*w],g=[x-ux*w,y+y1,z-uz*w];quad(a,e,f,g);quad(e,a,g,f)};b(.06,-.2,1.25,WD);b(.38,.86,1.06,RED);b(.38,1.06,1.26,WHT)}
 let n=0;A.edgeMeshes=out.map(o=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('color',new T.Float32BufferAttribute(o.c,3));g.computeVertexNormals();n+=o.p.length/9;const m=new T.Mesh(g,A.mat(0xffffff,{vc:1}));m.matrixAutoUpdate=false;scene.add(m);return m});if(sea.p.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(sea.p,3));g.computeVertexNormals();n+=sea.p.length/9;const m=new T.Mesh(g,A.mat(WATER,{water:1}));m.matrixAutoUpdate=false;scene.add(m);A.edgeMeshes.push(m)}A.edgeTris=n;A.edgeH=G};
// ---- out of bounds
const outside=p=>Math.abs(p.x)>LINE||Math.abs(p.z)>LINE;A.outside=outside;let el=null;
function show(t){if(typeof document==='undefined'||A.HEADLESS)return;if(!el){if(t===null)return;el=document.createElement('div');el.id='oob';el.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:3;box-shadow:inset 0 0 90px 18px rgba(150,25,15,.75);display:none';el.innerHTML='<div style="position:absolute;top:128px;left:50%;transform:translateX(-50%);text-align:center;white-space:nowrap;color:#fff;background:rgba(120,24,16,.9);border-radius:3px;padding:6px 16px;font-weight:700"><div style="font-size:18px;letter-spacing:.06em">OUT OF BOUNDS: MINEFIELD</div><div style="font-size:15px">Turn back <b></b></div></div>';document.body.appendChild(el)}
 el.style.display=t===null?'none':'block';if(t!==null)el.querySelector('b').textContent=Math.max(1,Math.ceil(t))+' s'}
function tick(u,dt,mine){if(!u||!u.pos)return null;if(!u.alive||u.fly){u.oobT=0;return null}
 if(!outside(u.pos)){u.oobIn=true;u.oobT=Math.max(0,(u.oobT||0)-dt*2);return null}
 if(!u.oobIn)return null; // brought in from outside (boat, truck): the line counts once he has been inside
 if(!(u.immobile||u.repairT>0))u.oobT=(u.oobT||0)+dt; // a thrown track does not cost him the time
 if(u.oobT>=TIME&&mine){u.oobT=0;A.burst('collapse',u.pos.x,u.pos.y,u.pos.z);for(let i=0;i<14;i++)A.fx(i%3?'dirt':'fire',u.pos.x+A.rand(-1,1),u.pos.y+.4,u.pos.z+A.rand(-1,1),A.rand(-5,5),A.rand(3,11),A.rand(-5,5),2,A.rand(.4,1.1),1,i%3?14:0);if(window.SFX&&SFX.heBurst)SFX.heBurst(u.pos,1.6);if(u.foot)u.die('a mine');else A.kill(u,null)}
 return TIME-u.oobT}
A.oobStep=function(dt){if(!A.EDGE.on||A.range||!A.M||A.ended){show(null);return}const N=A.NET,g=N&&N.mode==='guest',me=A.player;show(tick(me,dt,!g));if(N&&N.mode==='host'&&N.players)for(const q of N.players())if(q[1]!==me)tick(q[1],dt,true)};
const fx0=A.updateFX;A.updateFX=function(dt){if(A.NET&&A.NET.mode==='guest')A.oobStep(dt);return fx0.apply(this,arguments)}; // a friend's game has its own step (net.js); the host decides when the mine goes off
A.oobHide=()=>show(null);
A.inside=(x,z,m)=>{const L=LINE-(m||0);return[A.clamp(x,-L,L),A.clamp(z,-L,L)]};
})(window.AH);
