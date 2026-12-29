// Towns laid out after the real place (maps with a `real` block, first Carentan). The map file holds streets, house fronts, water and
// landmarks as plain numbers; the Unreal version reads the same layout (carentan-layout.json). Houses never change place between matches.
(function(A){
const T=THREE,W=A._w,V=T.Vector3,H2=()=>A.HALF;let QUAD=null,TRI=null;
const RENDER=[0xb9ae98,0xc6bca4,0xa89e8b,0xcbbd9d,0xb0a48c,0xa7a294,0xbfae90,0xd0c5ad],STONE=[0xa79c86,0x9b917e,0xb2a68e],BRICK=[0x8a5a48,0x94634e],ROOF=[0x47484c,0x505156,0x3f4146,0x565350,0x6e4436],SHUT=[0x5d6b70,0x6a4a3c,0x4c5a45,0x8a8478,0x54616e,0x7b6a50],SHOP=[0x5a2f2a,0x2f4436,0x2d3b52,0x5b4a30,0x3d3a38],AWN=[0x8c3a30,0x3e5a48,0xa8966a,0x4a5a72];
const hash=(x,z,k)=>{const v=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-Math.floor(v)},pick=(a,h)=>a[Math.floor(h*a.length)%a.length];
const ST=['house','shop','arcade','townhall','market','station','hospital','barn'];
// colours by region: walls, bare stone, brick, share of brick, roofs, how many houses show bare stone
const LOOKS={rus:{R:[0xd8d2c2,0xcfc4a6,0xc9ccc0,0xbfae8c],S:[0x6b5238,0x5c4630,0x7a5f42,0x68503a],B:[0x8a4f3c,0x7d4636],b:.07,F:[0x9a8658,0x8a774c,0x6f6a62,0x7a4a38,0xa08d60],s:.52},fr:{R:RENDER,S:STONE,B:BRICK,b:.1,F:ROOF,s:.3},ard:{R:[0xb4ac9c,0xa9a192,0xbdb5a4,0x9f988b],S:[0x86806f,0x7a7467,0x918a79,0x6f6a5f],B:BRICK,b:.08,F:[0x44464b,0x4c4e53,0x3c3e43],s:.62},nl:{R:[0xc9c1ae,0xbdb39c,0xd2cbba],S:[0xa36e57,0x94614c,0xae7a61],B:[0xa36e57,0x94614c,0xae7a61,0x87584a],b:.78,F:[0x8f5844,0x9a6049,0x55565a,0x7d5141],s:.5},sov:{R:[0x8f8a80,0x7f7a72,0x9a9486,0x87796a],S:[0x7a4336,0x864b3b,0x6d3b30],B:[0x7a4336,0x864b3b,0x6d3b30,0x94604c],b:.55,F:[0x3e3c3a,0x4a4643,0x353433],s:.35}};
let LK=LOOKS.fr;
// flat panel on the front (s=1) or back (s=-1) wall: six corners instead of the thirty-six of a box
function panel(b,c,x,y,w,h,z,s){b.add(QUAD,c,x,y,s*z,0,s>0?0:Math.PI,0,w,h,1)}
function front(b,w,h,d,q){const {fl,st,far,h1,h2,h3}=q,fh=h/fl,z=d/2,y0=-h/2,n=Math.max(2,Math.round(w/(st==='market'?4.2:3.1))),sh=pick(SHUT,h2),DK=0x25272a,FR=st==='townhall'||st==='hospital'?0xcfc6b2:0xbfb6a2;
 if(st!=='barn')for(let f=0;f<fl;f++){const y=y0+fh*(f+.52);
  if(!far)panel(b,FR,0,y0+fh*(f+1)-.12,w,.2,z+.03,1);
  if(q.open&&f<2){if(f===0&&st==='shop'){const m=w>9?2:1,sw=w/m;for(let k=0;k<m;k++){const x=-w/2+sw*(k+.5);panel(b,0xc9bd98,x,y0+2.82,sw*.7,.34,z+.06,1);if(hash(h1*90,k,5)<.45)b.add(QUAD,pick(AWN,h3),x,y0+2.75,z+.62,-1.05,0,0,sw*.84,1.4,1)}}else{const door=f===0?Math.floor(h1*n):-1;for(let k=0;k<n;k++){const x=-w/2+w*(k+.5)/n,ww=Math.min(1.15,w/n*.42),wh=fh*.52;if(k!==door&&hash(h2*40,k+f*7,1)<.8)for(const s of[-1,1])panel(b,sh,x+s*(ww*.78+.14),y,ww*.5,wh+.1,z+.05,1)}}continue}
  if(f===0&&st==='shop'){const m=w>9?2:1,sw=w/m;for(let k=0;k<m;k++){const x=-w/2+sw*(k+.5),c=pick(SHOP,hash(h1*50,k,3));panel(b,c,x,y0+1.55,sw*.88,3.1,z+.04,1);panel(b,DK,x-sw*.14,y0+1.45,sw*.5,1.9,z+.06,1);panel(b,DK,x+sw*.27,y0+1.2,sw*.17,2.3,z+.06,1);panel(b,0xc9bd98,x,y0+2.82,sw*.7,.34,z+.06,1);
    if(hash(h1*90,k,5)<.45)b.add(QUAD,pick(AWN,h3),x,y0+2.75,z+.62,-1.05,0,0,sw*.84,1.4,1)}continue}
  if(f===0&&st==='arcade'){const m=q.arches||2,aw=w/m;panel(b,0x9b917e,0,y0+fh/2,w,fh,z+.03,1);for(let k=0;k<m;k++){const x=-w/2+aw*(k+.5),r=aw*.36;panel(b,0x1d1b19,x,y0+1.15,r*2,2.3,z+.05,1);b.add(TRI,0x1d1b19,x,y0+2.3,z+.05,0,0,0,r,r*1.25,1);b.add(W.bgeo(),0xb0a58d,x-aw/2,y0+1.6,z+.14,0,0,0,.62,3.2,.4)}b.add(W.bgeo(),0xb0a58d,w/2,y0+1.6,z+.14,0,0,0,.62,3.2,.4);continue}
  if(f===0&&st==='market'){for(let k=0;k<n;k++){const x=-w/2+w*(k+.5)/n;panel(b,0x2a2623,x,y0+1.7,w/n*.68,3.4,z+.04,1);b.add(TRI,0x2a2623,x,y0+3.4,z+.04,0,0,0,w/n*.34,.8,1)}continue}
  const door=f===0?Math.floor(h1*n):-1;
  for(let k=0;k<n;k++){const x=-w/2+w*(k+.5)/n,ww=Math.min(1.15,w/n*.42),wh=fh*(f===fl-1&&fl>2?.42:.52);
   if(k===door){panel(b,pick(SHOP,h3),x,y0+1.15,1.2,2.3,z+.05,1);continue}
   if(far){panel(b,DK,x,y,ww,wh,z+.04,1);continue}
   panel(b,FR,x,y,ww+.3,wh+.3,z+.03,1);panel(b,DK,x,y,ww,wh,z+.05,1);
   if(st!=='townhall'&&st!=='hospital'&&hash(h2*40,k+f*7,1)<.8)for(const s of[-1,1])panel(b,sh,x+s*(ww*.78+.08),y,ww*.5,wh+.1,z+.05,1)}}
 if(st==='barn'){panel(b,0x3b2e22,0,y0+1.7,Math.min(3.6,w*.4),3.4,z+.06,1);panel(b,0x3b2e22,w*.3,y0+h*.72,1.1,1.3,z+.06,1);return}
 const bn=Math.max(1,n-1);for(let f=q.open?2:0;f<fl;f++)for(let k=0;k<bn;k++)if(hash(h3*60,k+f*5,2)<.75)panel(b,DK,-w/2+w*(k+.5)/bn,y0+fh*(f+.5),.95,fh*.42,z+.03,-1)}
function houseAt(u){const [mx,mz,yaw,w,d,fl,si,dmg,arches]=u,x=mx-H2(),z=mz-H2(),st=ST[si],h1=hash(mx,mz,1),h2=hash(mx,mz,2),h3=hash(mx,mz,3),far=Math.hypot(x-A.M.centre[0],z-A.M.centre[1])>260;
 const h=st==='market'?6.5:st==='station'?6.8:st==='barn'?4.6+h1:st==='hospital'||st==='townhall'?fl*3.4+.6:fl*(fl>2?3.05:3.2)+.5+h1*.8,brick=st==='townhall'?h1<.5:st==='station'||h2<LK.b;
 const col=st==='hospital'?0xb9ad94:brick?pick(LK.B,h3):st==='arcade'?pick(STONE,h3):h1<LK.s||st==='barn'?pick(LK.S,h3):pick(LK.R,h2*.99),roof=st==='townhall'||st==='hospital'?0x43454a:pick(LK.F,h3);
 const o=W.addChunk(A.scene,x,z,yaw,w,h,d,col,'house',900,roof,{ridgeX:1,noWin:1,plain:1,extra:(b,w,h,d,open)=>{front(b,w,h,d,{fl,st,far:open?false:far,h1,h2,h3,arches,open});
   const rh=h*.45*Math.min(1,d/9);if(h1<.8)b.add(W.bgeo(),0x7a5648,(h2<.5?-1:1)*(w/2-.45),h/2+rh*.95,0,0,0,0,.6,2.1,1.1);
   if(fl>2&&!far&&st!=='arcade')for(let k=-1;k<=1;k+=2){b.add(W.bgeo(),col,k*w*.24,h/2+1,d/2-1.1,0,0,0,1.3,1.5,1.4);panel(b,0x25272a,k*w*.24,h/2+1.05,.85,1,d/2-.38,1)}}});
 {const n=Math.max(2,Math.round(w/3.1)),k=Math.floor(h1*n),z=d/2; // the doors front() paints
  if(st==='barn')o.door=[[0,z,1.5,2.4,0x3b2e22]];else if(st==='shop'){const m=w>9?2:1,sw=w/m;o.door=[];for(let i=0;i<m;i++)o.door.push([-w/2+sw*(i+.5)+sw*.27,z,Math.max(1,sw*.17),2.3,pick(SHOP,hash(h1*50,i,3))])}
  else if(st==='arcade'){const m=arches||2;o.door=[[-w/2+w/m*.5,z,1.2,2.3,0]]}else if(st==='market')o.door=[[-w/2+w*.5/Math.max(2,Math.round(w/4.2)),z,1.4,2.4,0]];else o.door=[[-w/2+w*(k+.5)/n,z,1.2,2.3,pick(SHOP,h3)]]}
 if(st==='house'||st==='shop')o.hb={w,h,d,fl,st,h1,h2,h3,col,roof,frame:0xbfb6a2,shop:st==='shop'?pick(SHOP,hash(h1*50,0,3)):0,extra:o.hbx};delete o.hbx; // for rooms.js
 if(dmg===1)A.crumble.open(o);else if(dmg===2)A.crumble.flat(o);return o}
// Notre-Dame de Carentan: an aisled nave as high as the choir, a short transept and, over the crossing, the Gothic tower with its railing and stone spire
function church(c){const x=c.x-H2(),z=c.y-H2(),yaw=.045,S=0xada28c,R=0x4a4c50,at=(e,s)=>[x+e*Math.cos(yaw)+s*Math.sin(yaw),z-e*Math.sin(yaw)+s*Math.cos(yaw)];
 const L=(e,s,w,h,d,ridgeX,extra)=>{const p=at(e,s),o=W.addChunk(A.scene,p[0],p[1],yaw,w,h,d,S,'landmark',99999,R,{ridgeX,plain:1,extra});o.chip=true;return o};
 const gothic=(b,w,h,d,n)=>{for(const s of[1,-1])for(let k=0;k<n;k++){const u=-w/2+w*(k+.5)/n;panel(b,0x23252a,u,.2,1.7,h*.5,d/2+.04,s);b.add(TRI,0x23252a,u,.2+h*.25,s*(d/2+.04),0,s>0?0:Math.PI,0,.85,1.5,1);b.add(W.bgeo(),0x9b917d,u-w/n/2,-h*.12,s*(d/2+.5),0,0,0,.8,h*.76,1.3)}};
 L(-22,0,26,13,24,1,(b,w,h,d)=>{gothic(b,w,h,d,5);b.add(QUAD,0x1f1c1a,-w/2-.05,-h/2+2.2,0,0,-Math.PI/2,0,3.2,4.4,1);b.add(TRI,0x1f1c1a,-w/2-.05,-h/2+4.4,0,0,-Math.PI/2,0,1.6,1.6,1);b.add(QUAD,0x23252a,-w/2-.05,1.4,0,0,-Math.PI/2,0,3,5,1)});
 L(-2,0,15,14,31,0,(b,w,h,d)=>{for(const s of[1,-1]){panel(b,0x23252a,0,.5,4,7,d/2+.04,s);b.add(TRI,0x23252a,0,4,s*(d/2+.04),0,s>0?0:Math.PI,0,2,2.6,1);for(const k of[-1,1])b.add(W.bgeo(),0x9b917d,k*(w/2-.5),-h*.05,s*(d/2+.4),0,0,0,1.2,h*.9,1.4)}});
 L(17,0,24,14,24,1,(b,w,h,d)=>gothic(b,w,h,d,5));
 L(31,0,9,11,16,1,(b,w,h,d)=>{b.add(QUAD,0x23252a,w/2+.05,0,0,0,Math.PI/2,0,2,6,1);gothic(b,w,h,d,2)});
 const p=at(-2,0),tw=W.addChunk(A.scene,p[0],p[1],yaw,8.6,31,8.6,0xb0a58f,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{
  for(let k=0;k<4;k++){const a=k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);for(const e of[-1.6,1.6]){const f=d/2+.05;b.add(QUAD,0x1f2124,s*f+c*e,h*.3,c*f-s*e,0,a,0,1.5,7,1);b.add(TRI,0x1f2124,s*f+c*e,h*.3+3.5,c*f-s*e,0,a,0,.75,1.3,1)}
   b.add(W.bgeo(),0xc0b59e,s*(d/2-.1),h/2+.75,c*(d/2-.1),0,a,0,w,.25,.25);for(let e=-3;e<=3;e++)b.add(W.bgeo(),0xc0b59e,s*(d/2-.1)+c*e*1.3,h/2+.3,c*(d/2-.1)-s*e*1.3,0,a,0,.22,.9,.22)}
  for(const i of[-1,1])for(const j of[-1,1]){b.add(W.bgeo(),0xb0a58f,i*(w/2-.4),h/2+1.2,j*(d/2-.4),0,0,0,1.1,2.4,1.1);b.add(new T.ConeGeometry(.8,3.2,4),0xa3987f,i*(w/2-.4),h/2+4,j*(d/2-.4),0,Math.PI/4,0)}
  b.add(new T.ConeGeometry(3.5,21,8),0x9d937f,0,h/2+10.5,0);for(let k=0;k<4;k++){const a=k*Math.PI/2;b.add(W.bgeo(),0xb0a58f,Math.sin(a)*2.7,h/2+3,Math.cos(a)*2.7,0,a,0,1.1,2.6,1)}}});
 W.fallable(tw,{stump:21,cuts:[31],bell:1,axis:'z',kick:3.2})}
function memorial(p){const o=W.addChunk(A.scene,p[0]-H2(),p[1]-H2(),.25,3.4,5.6,3.4,0xa59b86,'landmark',99999,undefined,{bare:1,extra:(b,w,h)=>{const y=-h/2,B=(w,h,d,c,x,yy,z,ry)=>b.add(W.bgeo(),c,x,y+yy,z,0,ry||0,0,w,h,d);
  B(5,.4,5,0x8f8672,0,.35,0);B(4,.4,4,0x9a907b,0,.7,0);B(1.9,3.2,1.9,0xb0a690,0,2.4,0);B(2.3,.3,2.3,0x9a907b,0,4.1,0);B(1.1,.5,.05,0x4b4638,0,2.7,.98);
  const M=0x4d5a4e;B(.55,.9,.4,M,0,4.75,0);B(.7,.75,.45,M,0,5.5,0);B(.3,.35,.3,M,0,6.05,0);B(.46,.12,.5,M,0,6.25,0);B(.08,1.7,.08,M,.45,5.1,.2)}});o.chip=true;
 for(let k=0;k<8;k++){const a=k*Math.PI/4+.4;W.addChunk(A.scene,p[0]-H2()+Math.cos(a)*4.4,p[1]-H2()+Math.sin(a)*4.4,a,.35,1,.35,0x8f8672,'wall',60,undefined,{bare:1})}}
A.realTown=function(scene,M){QUAD=QUAD||new T.PlaneGeometry(1,1);if(!TRI){const s=new T.Shape();s.moveTo(-1,0);s.lineTo(1,0);s.lineTo(.72,.6);s.lineTo(0,1);s.lineTo(-.72,.6);s.closePath();TRI=new T.ShapeGeometry(s)}
 const R=M.real;LK=LOOKS[R.look]||LOOKS.fr;if(!(A.realLandmarks&&A.realLandmarks(R)))church(R.church);if(R.memorial)memorial(R.memorial);
 for(const u of R.houses)houseAt(u);
 for(const w of R.walls){const H=H2();W.wallLine(scene,w[0]-H,w[1]-H,w[2]-H,w[3]-H,'wall')}
 // goods wagons left on the line by the station
 for(const g of R.wagons||[])W.addChunk(scene,g[0]-H2(),g[1]-H2(),g[2],10,3.4,3,[0x6b3d2c,0x5a4a3a,0x6e5a3e][Math.round(g[0])%3],'house',800,undefined,{noWin:1,extra:(b,w,h,d)=>{b.box(w*1.02,.2,d*1.05,0x3e3a34,0,h/2,0);b.box(w*.3,h*.8,.06,0x3a2c20,0,-h*.05,d/2+.02)}});
 if(A.realExtras)A.realExtras(R);
 W.buildSpawnCover(scene,M);
 for(const s of R.sandbags||[]){const x=s[0]-H2(),z=s[1]-H2(),c=Math.cos(s[2]),n=Math.sin(s[2]);W.wallLine(scene,x-c*s[3],z+n*s[3],x+c*s[3],z-n*s[3],'sand')}};
// ground under the town: paving in the square, trodden gravel along the streets
A.beachOn=(R,x,z)=>!!(R&&R.beach)&&A.inPoly(x+H2(),z+H2(),R.beach);
A.realGround=function(c,x,z,M){const R=M.real;if(A.beachOn(R,x,z)){const n=Math.sin(x*.21+z*.13)*Math.sin(z*.17-x*.09)*.5+Math.sin(x*.043+z*.021)*.5;let w=0;for(const r of M.rivers)w=Math.max(w,A.clamp(1-(A.polyDist(x,z,r.pts)-r.w/2)/38,0,1));c.setRGB(.60+n*.03-w*.17,.54+n*.03-w*.14,.40+n*.02-w*.09);return}
 if(M.firs){let w=0;for(const q of M.woods){const d=Math.hypot(x-q[0],z-q[1]);if(d<q[2]+14)w=Math.max(w,A.clamp((q[2]+14-d)/12,0,1))}if(w){w*=.8;c.r+=(.235-c.r)*w;c.g+=(.235-c.g)*w;c.b+=(.15-c.b)*w}} // forest floor: needles and shade
 let k=0,r=.40,g=.385,b=.35;if(R.sq.some(P=>A.inPoly(x,z,P)))k=.95;
 else{for(const s of R.streets){if(!s.bb){const X=s.pts.map(p=>p[0]),Z=s.pts.map(p=>p[1]);s.bb=[Math.min(...X)-14,Math.max(...X)+14,Math.min(...Z)-14,Math.max(...Z)+14]}const q=s.bb;if(x<q[0]||x>q[1]||z<q[2]||z>q[3])continue;
   const d=A.polyDist(x,z,s.pts);if(d<s.w/2+5){k=Math.max(k,.9*A.clamp(1-(d-s.w/2-1)/4,0,1));if(k>.85)break}}
  const q=.82*A.clamp(((R.yardR||285)-Math.hypot((x-M.centre[0])*.92,z-M.centre[1]))/70,0,1);if(k<q){k=q;const n=Math.sin(x*.21+z*.13)*Math.sin(z*.17-x*.09);r=.315+n*.035;g=.30+n*.015;b=.215+n*.03}} // yards and gardens inside the town: worn earth and grass
 if(A.winter){k*=.62;r=.55;g=.56;b=.58}
 if(k>0){c.r+=(r-c.r)*k;c.g+=(g-c.g)*k;c.b+=(b-c.b)*k}};
// pavements: only along the street itself, not across a junction or the square
function kerbs(V,C,I,s,M){for(let i=0;i<s.pts.length-1;i++){const a=s.pts[i],b=s.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/5));for(const e of[-1,1]){let run=null;const end=()=>{if(run)W.stripInto(V,C,I,run,1.3,e*(s.w/2+.5),.33,0x8d877a,9);run=null};
  for(let k=0;k<n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],x=(p[0]+q[0])/2-(b[1]-a[1])/L*e*(s.w/2+.5),z=(p[1]+q[1])/2+(b[0]-a[0])/L*e*(s.w/2+.5);
   if(M.real.sq.some(P=>A.inPoly(x,z,P))||M.real.streets.some(o=>o!==s&&A.polyDist(x,z,o.pts)<o.w/2+2.2)){end();continue}if(run)run[1]=q;else run=[p,q]}end()}}}
A.realStreets=function(scene,M){const V=[],C=[],I=[];for(const s of M.real.streets){const w=s.w,K=s.kind;W.stripInto(V,C,I,s.pts,w,0,.26,A.winter?(K==='lane'?0x9b9a97:0x84827f):K==='lane'?0x6f6a5e:K==='main'?0x62605b:0x6a675f,7);
   if(s.town)kerbs(V,C,I,s,M);else for(const e of[-1,1])W.stripInto(V,C,I,s.pts,.8,e*1.6,.32,0x4f493e,8)}
 const m=W.mergedStrips(V,C,I,-3);if(m)scene.add(m);
 for(const r of M.rails)for(const e of[-2.2,2.2]){const p=r.map((q,i)=>{const a=r[Math.max(0,i-1)],b=r[Math.min(r.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return[q[0]-(b[1]-a[1])/L*e,q[1]+(b[0]-a[0])/L*e]});scene.add(W.ribbon(p,4.6,(x,z)=>A.H(x,z)+.32,A.mat(0x5c5348)));scene.add(W.ribbon(p,1.8,(x,z)=>A.H(x,z)+.42,A.mat(0x34302b)))}
 for(const P of M.pools){const v=[],ix=[],S=8;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}x0=Math.max(x0,-A.HALF);z0=Math.max(z0,-A.HALF);x1=Math.min(x1,A.HALF);z1=Math.min(z1,A.HALF);
  const y=(x,z)=>Math.min(A.baseH(x,z,M)-1.1,A.H(x,z)+.9);for(let x=x0-4;x<x1;x+=S)for(let z=z0-4;z<z1;z+=S){let h=false;for(const i of[0,.5,1])for(const j of[0,.5,1])if(A.inPoly(x+i*S,z+j*S,P))h=true;if(!h)continue;const k=v.length/3;for(const [i,j] of[[0,0],[S,0],[0,S],[S,S]])v.push(x+i,y(x+i,z+j),z+j);ix.push(k,k+2,k+1,k+1,k+2,k+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();scene.add(new T.Mesh(g,A.mat(0x4b5a5a)))}};
// the real street plan on the deployment sheet
A.realSheet=function(c,M,k){c.fillStyle='rgba(111,143,155,1)';for(const P of M.pools||[]){c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0]*k,p[1]*k):c.moveTo(p[0]*k,p[1]*k));c.fill()}
 c.fillStyle='rgba(70,58,44,.72)';for(const u of M.real.houses){c.save();c.translate(u[0]*k,u[1]*k);c.rotate(-u[2]);c.fillRect(-u[3]/2*k,-u[4]/2*k,Math.max(1.4,u[3]*k),Math.max(1.4,u[4]*k));c.restore()}
 const q=M.real.church;c.fillStyle='#2f2822';c.save();c.translate(q.x*k,q.y*k);c.rotate(-(q.yaw||0));c.fillRect(-q.length/2*k,-q.width/2*k,q.length*k,q.width*k);c.restore()};
})(window.AH);
