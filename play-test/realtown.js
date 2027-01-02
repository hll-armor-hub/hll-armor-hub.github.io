// Towns laid out after the real place (maps with a `real` block, first Carentan). The map file holds streets, house fronts, water and
// landmarks as plain numbers; the Unreal version reads the same layout (carentan-layout.json). Houses never change place between matches.
(function(A){
const T=THREE,W=A._w,V=T.Vector3,H2=()=>A.HALF;let QUAD=null,TRI=null;
const RENDER=[0xb9ae98,0xc6bca4,0xa89e8b,0xcbbd9d,0xb0a48c,0xa7a294,0xbfae90,0xd0c5ad],STONE=[0xa79c86,0x9b917e,0xb2a68e],BRICK=[0x8a5a48,0x94634e],ROOF=[0x47484c,0x505156,0x3f4146,0x565350,0x6e4436],SHUT=[0x5d6b70,0x6a4a3c,0x4c5a45,0x8a8478,0x54616e,0x7b6a50],SHOP=[0x5a2f2a,0x2f4436,0x2d3b52,0x5b4a30,0x3d3a38],AWN=[0x8c3a30,0x3e5a48,0xa8966a,0x4a5a72];
const hash=(x,z,k)=>{const v=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-Math.floor(v)},pick=(a,h)=>a[Math.floor(h*a.length)%a.length];
const ST=['house','shop','arcade','townhall','market','station','hospital','barn','izba','shed','school','shell'];
// colours by region: walls, bare stone, brick, share of brick, roofs, how many houses show bare stone
const KH={town:1,plain:1,R:[0xc0b59c,0xb0a794,0xcabd9a,0xaaa59c,0xbda688],S:[0x7a4336,0x864b3b,0x6d3b30],B:[0x7a4336,0x864b3b,0x6d3b30,0x94604c],b:.42,F:[0x4b4a48,0x55504b,0x5b4038,0x474d48],s:.12},LOOKS={khar:{...KH,R:[0x9e9580,0x91897a,0x9e9377,0x8c8880,0x827a61],b:.1},smol:{...KH,R:[0xc2b9a4,0xb5a98f,0xc9bd9c,0xaaa498],b:.3},stal:{...KH,R:[0xb8ae98,0xa59c8a,0xc4b9a2,0xb0a282,0x9c9488],B:[0x7c5042,0x734a3d,0x84584a],S:[0x7c5042,0x734a3d],b:.24},rus:{plain:1,fence:1,R:[0xd8d2c2,0xcfc4a6,0xc9ccc0,0xbfae8c],S:[0x6b5238,0x5c4630,0x7a5f42,0x68503a],B:[0x8a4f3c,0x7d4636],b:.07,F:[0x9a8658,0x8a774c,0x6f6a62,0x7a4a38,0xa08d60],s:.52},fr:{R:RENDER,S:STONE,B:BRICK,b:.1,F:ROOF,s:.3},ard:{R:[0xb4ac9c,0xa9a192,0xbdb5a4,0x9f988b],S:[0x86806f,0x7a7467,0x918a79,0x6f6a5f],B:BRICK,b:.02,F:[0x44464b,0x4c4e53,0x3c3e43],s:.62},nl:{R:[0xc9c1ae,0xbdb39c,0xd2cbba],S:[0xa36e57,0x94614c,0xae7a61],B:[0xa36e57,0x94614c,0xae7a61,0x87584a],T:[0x36312b,0x2f2b27,0x3d372f],b:.5,F:[0x8f5844,0x9a6049,0x55565a,0x7d5141],s:.12},sov:{plain:1,R:[0x8f8a80,0x7f7a72,0x9a9486,0x87796a],S:[0x7a4336,0x864b3b,0x6d3b30],B:[0x7a4336,0x864b3b,0x6d3b30,0x94604c],b:.55,F:[0x3e3c3a,0x4a4643,0x353433],s:.35}};
LOOKS.hue={R:[0xd0b274,0xc9ab6c,0xd8d0bc,0xcfc6ae,0xbfb49a],S:[0xd8d0bc,0xcfc6ae],B:[0x9a5f4a,0x8f5844],b:0,F:[0x8f5844,0x9a6049,0x7d4c38],s:.2};let LK=LOOKS.fr;
// flat panel on the front (s=1) or back (s=-1) wall: six corners instead of the thirty-six of a box
function panel(b,c,x,y,w,h,z,s){b.add(QUAD,c,x,y,s*z,0,s>0?0:Math.PI,0,w,h,1)}
function front(b,w,h,d,q){const {fl,st,far,h1,h2,h3}=q,fh=h/fl,z=d/2,y0=-h/2,n=Math.max(2,Math.round(w/(st==='market'?4.2:3.1))),sh=pick(SHUT,h2),DK=0x25272a,FR=st==='townhall'||st==='hospital'?0xcfc6b2:0xbfb6a2;
 if(st!=='barn')for(let f=0;f<fl;f++){const y=fl<2?y0+1.8:y0+fh*(f+.52);
  if(!far)panel(b,FR,0,y0+fh*(f+1)-.12,w,.2,z+.04,1);
  if(q.open&&f<2){if(f===0&&st==='shop'){const m=w>9?2:1,sw=w/m;for(let k=0;k<m;k++){const x=-w/2+sw*(k+.5);panel(b,0xc9bd98,x,y0+2.82,sw*.7,.34,z+.13,1);if(!LK.plain&&hash(h1*90,k,5)<.45)b.add(QUAD,pick(AWN,h3),x,y0+2.75,z+.62,-1.05,0,0,sw*.84,1.4,1)}}else{const door=f===0?Math.floor(h1*n):-1;for(let k=0;k<n;k++){const x=-w/2+w*(k+.5)/n,ww=fl<2?1:Math.min(1.15,w/n*.42),wh=fl<2?1.4:fh*.52;if(!LK.plain&&k!==door&&hash(h2*40,k+f*7,1)<.8)for(const s of[-1,1])panel(b,sh,x+s*(ww*.78+.14),y,ww*.5,wh+.1,z+.1,1)}}continue}
  if(f===0&&st==='shop'){const m=w>9?2:1,sw=w/m;for(let k=0;k<m;k++){const x=-w/2+sw*(k+.5),c=pick(SHOP,hash(h1*50,k,3));panel(b,c,x,y0+1.55,sw*.88,3.1,z+.07,1);panel(b,DK,x-sw*.14,y0+1.45,sw*.5,1.9,z+.13,1);panel(b,DK,x+sw*.27,y0+1.2,sw*.17,2.3,z+.13,1);panel(b,0xc9bd98,x,y0+2.82,sw*.7,.34,z+.13,1);
    if(!LK.plain&&hash(h1*90,k,5)<.45)b.add(QUAD,pick(AWN,h3),x,y0+2.75,z+.62,-1.05,0,0,sw*.84,1.4,1)}continue}
  if(f===0&&st==='arcade'){const m=q.arches||2,aw=w/m;panel(b,LK===LOOKS.hue?0xc9bfae:0x9b917e,0,y0+fh/2,w,fh,z+.04,1);for(let k=0;k<m;k++){const x=-w/2+aw*(k+.5),r=aw*.36;panel(b,0x1d1b19,x,y0+1.15,r*2,2.3,z+.1,1);b.add(TRI,0x1d1b19,x,y0+2.3,z+.1,0,0,0,r,Math.min(r*1.25,fh-2.5),1);b.add(W.bgeo(),LK===LOOKS.hue?0xcfc6b2:0xb0a58d,x-aw/2,y0+1.6,z+.14,0,0,0,.62,3.2,.4)}b.add(W.bgeo(),LK===LOOKS.hue?0xcfc6b2:0xb0a58d,w/2,y0+1.6,z+.14,0,0,0,.62,3.2,.4);continue}
  if(f===0&&st==='market'){for(let k=0;k<n;k++){const x=-w/2+w*(k+.5)/n;panel(b,0x2a2623,x,y0+1.7,w/n*.68,3.4,z+.07,1);b.add(TRI,0x2a2623,x,y0+3.4,z+.07,0,0,0,w/n*.34,.8,1)}continue}
  const door=f===0?Math.floor(h1*n):-1;
  for(let k=0;k<n;k++){const x=-w/2+w*(k+.5)/n,ww=fl<2?1:Math.min(1.15,w/n*.42),wh=fl<2?1.4:fh*(f===fl-1&&fl>2?.42:.52);
   if(k===door){panel(b,pick(SHOP,h3),x,y0+1.15,1.2,2.3,z+.1,1);continue}
   if(far){panel(b,DK,x,y,ww,wh,z+.07,1);continue}
   panel(b,FR,x,y,ww+.3,wh+.3,z+.04,1);panel(b,DK,x,y,ww,wh,z+.1,1);
   if(!LK.plain&&st!=='townhall'&&st!=='hospital'&&hash(h2*40,k+f*7,1)<.8)for(const s of[-1,1])panel(b,sh,x+s*(ww*.78+.08),y,ww*.5,wh+.1,z+.1,1)}}
 if(st==='barn'){panel(b,0x3b2e22,0,y0+1.7,Math.min(3.6,w*.4),3.4,z+.13,1);panel(b,0x3b2e22,w*.3,y0+h*.72,1.1,1.3,z+.13,1);return}
 const bn=Math.max(1,n-1);for(let f=q.open?2:0;f<fl;f++)for(let k=0;k<bn;k++)if(hash(h3*60,k+f*5,2)<.75)panel(b,DK,-w/2+w*(k+.5)/bn,y0+fh*(f+.5),.95,fh*.42,z+.04,-1)}
// Farmsteads of the Kursk country (styles 8 and 9): one low storey of bare logs or logs under clay and limewash, a steep thatched roof hipped at both ends, small framed windows,
// an earth bank round the foot, the door on the yard side; behind it a wattle or plank shed. 10: the railway school, brick with tall windows.
function izbaAt(u,x,z,h1,h2,h3){const [mx,mz,yaw,w,d]=u,shed=u[6]===9,tn=LK.town,kind=!shed&&tn?(h2<.86?'log':'lime'):shed?(h1<.5?'wattle':'log'):h2<.5?'log':h2<.92?'lime':'brick',h=shed?2.3+h1*.3:2.85+h1*.35,LOG=tn?[0x6f604c,0x7a6a54,0x665a4a,0x76705f,0x6d6a4e]:[0x8f7857,0x857252,0x9a8766,0x8a7f6c],TH=[0xb9a572,0xa99768,0x9f9270,0xc2ae7a,0x968b72];
 const col=kind==='log'?pick(LOG,h3):kind==='wattle'?0x7d6847:kind==='brick'?0x854a39:pick([0xd6d0c0,0xcdc6b2,0xc9ccc4,0xd3c6a6],h3),iron=!shed&&(tn||hash(mx,mz,6)<.13),roof=iron?pick(tn?[0x5b4a42,0x565a52,0x5a5856,0x6a4a3e]:[0x7a4a3c,0x66705f,0x6b6964],h1):pick(TH,h1),TR=pick([0xd9d5c6,0x7f97a0,0x8a9a84,0xcfc8b4],h1),DK=0x1e1d1b,W2=W.bgeo();
 const o=W.addChunk(A.scene,x,z,yaw,w,h,d,col,'house',shed?420:760,roof,{ridgeX:1,noWin:1,plain:1,rise:shed?1.9:iron?1.9:d*.44,hip:iron||shed&&h2<.5?0:shed?1.4:d*.34,extra:(b,w,h,d)=>{const y0=-h/2+.3,B=(c,x,y,z,ww,hh,dd,ry)=>b.add(W2,c,x,y,z,0,ry||0,0,ww,hh,dd);
   if(kind==='log'){for(let k=1;k<7;k++){const y=y0+(h-.3)*k/7;for(const s of[-1,1]){b.add(QUAD,0x4d3e2d,0,y,s*(d/2+.02),0,s>0?0:Math.PI,0,w,.07,1);b.add(QUAD,0x4d3e2d,s*(w/2+.02),y,0,0,s*Math.PI/2,0,d,.07,1)}}for(const s of[-1,1])for(const e of[-1,1])B(0x4c3a29,s*w/2,0,e*d/2,.42,h,.42)}
   if(kind==='wattle')for(const s of[-1,1])for(let k=0;k<5;k++)B(0x55442f,-w/2+w*k/4,0,s*(d/2+.03),.16,h,.12);
   if(shed){B(0x2c231a,0,y0+.95,d/2+.03,1.7,1.9,.08);B(0x4c3a29,0,y0+1.95,d/2+.06,2.1,.16,.1);return}
   B(kind==='lime'?0x8d8370:0x6a5b44,0,y0+.16,0,w+.7,.5,d+.7);                                         // the earth bank (zavalinka)
   const win=(x,z,ry)=>{const s=Math.sin(ry),c=Math.cos(ry),P=(cl,o,ww,hh,dy)=>b.add(QUAD,cl,x+s*o,y0+1.5+(dy||0),z+c*o,0,ry,0,ww,hh,1);P(TR,.05,.98,1.24);P(TR,.08,1.16,.16,.66);P(DK,.1,.68,.92);P(TR,.14,.07,.92);P(TR,.14,.68,.06,.12)};
   const n=w>9.4?3:2;for(let k=0;k<n;k++)win(-w/2+w*(k+.5)/n,d/2,0);for(const s of[-1,1])for(const e of[-.24,.24])if(!(s>0&&h3<.5))win(s*w/2,e*d,s*Math.PI/2);win(-w*.28,-d/2,Math.PI);
   B(0x3c2e21,w*.22,y0+.98,-d/2-.04,1.02,1.95,.1);B(0x6b5a44,w*.22,y0+.12,-d/2-.6,1.8,.24,1.1);
   B(h2<.7?0xc3bba8:0x7d4f3f,-w*.14,h/2+(iron?1.9:d*.44)*.92,d*.03,.62,1.5,.62);if(iron)for(const s of[-1,1])b.add(TRI,col,s*(w/2),h/2,0,0,s*Math.PI/2,0,d/2,1.8,1)}});
 o.iz={log:kind==='log',hip:iron||shed&&h2<.5?0:shed?1.4:d*.34,rise:shed?1.9:iron?1.9:d*.44};o.door=[shed?[0,d/2,1.5,1.9,0x2c231a]:[w*.22,-d/2,1,1.95,0x3c2e21]];return o}
// 11: a burnt-out town house: brick walls with or without plaster, empty windows, soot above them, no roof and no floors, the wall tops broken down to the piers between the windows
function shellAt(u,x,z,h1,h2,h3){const [mx,mz,yaw,w,d,fl]=u,h=fl*3.25-.5+h1*.5,brick=h2<LK.b,col=brick?pick(LK.B,h3):pick(LK.R,h1),SOOT=0x35302c,DK=0x1b1a19,W2=W.bgeo(),far=Math.hypot(x-A.M.centre[0],z-A.M.centre[1])>330;
 const o=W.addChunk(A.scene,x,z,yaw,w,h,d,col,'house',900,undefined,{noWin:1,plain:1,extra:(b,w,h,d)=>{const y0=-h/2+.3;let q=1;const R=()=>hash(mx+q*1.7,mz-q*.9,20+(q++%7));
  b.add(W2,A.winter?0xb9bcbd:0x5c544b,0,h/2+.02,0,0,0,0,w-1,.06,d-1);for(let k=0;k<3;k++)b.add(W2,k%2?SOOT:0x6b5a4c,(R()-.5)*w*.7,h/2+.2,(R()-.5)*d*.6,R()*.5,R()*3,.2,1.2+R()*1.6,.5+R()*.6,1+R());
  const side=(L,off,ry,main)=>{const n=Math.max(2,Math.round(L/3.1)),s=Math.sin(ry),c=Math.cos(ry),P=(cl,t,y,ww,hh,o)=>b.add(QUAD,cl,t*c+(off+o)*s,y,-t*s+(off+o)*c,0,ry,0,ww,hh,1),B=(cl,t,y,ww,hh,dd)=>b.add(W2,cl,t*c+(off-.25)*s,y,-t*s+(off-.25)*c,0,ry,0,ww,hh,dd);
   for(let k=0;k<n;k++){const t=-L/2+L*(k+.5)/n;for(let f=0;f<fl;f++){const y=y0+3.25*(f+.52);if(y+.8>h/2)break;if(!main&&k%2&&!far)continue;P(DK,t,y,1.15,1.75,.11);if(!far&&R()<.6)P(0x35302d,t+(R()-.5)*.3,y+1.25,1.3+R()*.4,.9,.08)}
    const e=u.v?0:R(),top=e<.24?0:e<.5?.9+R():2+R()*.8;if(top>0)B(col,t-L/n*.5+.45,h/2+top/2-.05,.95,top,.5);if(top>1.9&&R()<.65){B(col,t+.25,h/2+top-.2,L/n*.9,.45,.5);if(!far)B(SOOT,t+.2,h/2+.18,L/n*.8,.36,.52)}}
   if(!u.v)B(col,L/2-.4,h/2+.6+R(),.85,1.6+R()*2,.52);if(brick||far)return;for(let k=0;k<2;k++)P(pick(LK.B,R()),(R()-.5)*L*.8,y0+R()*h*.8,1.2+R()*2,.8+R()*1.4,.05)};
  side(w,d/2,0,1);side(w,d/2,Math.PI,1);side(d,w/2,Math.PI/2,0);side(d,w/2,-Math.PI/2,0);if(u.v)u.v(b,w,h,d);
  if(LK===LOOKS.smol)for(let k=0;k<2;k++)b.add(W2,0x7a5648,(k?.3:-.24)*w*(h2<.5?-1:1),h/2+1.9+h1*.5,(k?-.18:.15)*d,0,0,0,.95,4+h1,.7);else if(h1<.45)b.add(W2,0x7a5648,(h2<.5?-1:1)*w*.2,h/2+1.5,0,0,0,0,1.1,3.2,.8);
  b.add(QUAD,0x2a2420,0,y0+1.15,d/2+.05,0,0,0,1.4,2.3,1)}});o.door=[[0,d/2,1.4,2.3,0x2a2420]];o.hs=fl;return o}
// what fire leaves of a wooden house: the brick stove and its chimney over the ashes
function stoveAt(u,x,z,h1){W.addChunk(A.scene,x+Math.sin(u[2])*.4,z+Math.cos(u[2])*.4,u[2],1.5,5,1.3,0x8a5a48,'wall',200,undefined,{bare:1,extra:(b,w,h,d)=>{const W2=W.bgeo(),y=-h/2;b.add(W2,0xa89c88,0,y+1.3,0,0,0,0,1.5,2.6,1.3);b.add(W2,0x26211d,0,y+1.5,.66,0,0,0,.6,.5,.05);b.add(W2,0x84523f,-.2,y+3.8+h1*.5,0,0,0,0,.65,3+h1,.65);b.add(W2,0x3a322c,-.2,y+5.2+h1,0,0,0,0,.75,.3,.75)}})}
// woven fence of a farmyard, one piece up to 9 m long; tanks and shells go straight through
function wattle(q){const L=Math.hypot(q[2]-q[0],q[3]-q[1]),n=Math.max(1,Math.ceil(L/9)),yaw=-Math.atan2(q[3]-q[1],q[2]-q[0]);for(let i=0;i<n;i++){const k=(i+.5)/n,x=q[0]+(q[2]-q[0])*k-H2(),z=q[1]+(q[3]-q[1])*k-H2();if(A.isWater(x,z))continue;
 W.addChunk(A.scene,x,z,yaw,L/n,1.15,.14,hash(x,z,3)<.5?0x9a8159:0x887250,'wall',60,undefined,{plain:1,extra:(b,w,h)=>{const m=Math.round(w/1.3);for(let k=0;k<=m;k++)b.add(W.bgeo(),0x6a553a,-w/2+w*k/m,.1,0,0,0,0,.09,h*1.12,.2)}})}}
// farmyard things: a well with its sweep, a haystack
function yard(y){const x=y[1]-H2(),z=y[2]-H2(),W2=W.bgeo();if(y[0]==='hay')return W.addChunk(A.scene,x,z,y[3],3,2.4,3,0xb09a5c,'wall',60,undefined,{bare:1,extra:(b,w,h)=>{b.cyl(1.75,1.7,9,0xa8935a,0,-h/2+.85,0);b.add(new T.ConeGeometry(1.85,2.1,9),0xb7a264,0,-h/2+2.7,0);b.cyl(.06,1,5,0x5a4630,0,-h/2+4,0)}});
 W.addChunk(A.scene,x,z,y[3],1.3,.95,1.3,0x7d6847,'wall',90,undefined,{plain:1,extra:(b,w,h)=>{const y0=-h/2;b.add(W2,0x1e1c19,0,h/2+.01,0,0,0,0,.95,.03,.95);b.add(W2,0x5a4833,2.6,y0+1.9,0,0,0,0,.22,3.8,.22);b.add(W2,0x6b573e,1.35,y0+3.75,0,0,0,.2,6.4,.13,.13);b.add(W2,0x5a4833,-1.75,y0+2.1,0,0,0,0,.05,2.1,.05);b.add(W2,0x4a3b2a,4.3,y0+4.25,0,0,0,.2,.7,.4,.4)}})}
// the edge of Stalingrad: one-storey houses of pale yellow boards with a low four-sided board roof and a small porch, or only the brick stacks that a fire left
function edgeAt(u){const [mx,mz,yaw,w,d,fl,si,dmg]=u,n=Math.max(1,Math.round(w/14)),cs=Math.cos(yaw),sn=Math.sin(yaw);for(let i=0;i<n;i++){const t=w*((i+.5)/n-.5),x=mx+t*cs,z=mz-t*sn,h1=hash(x,z,1),h2=hash(x,z,2),h3=hash(x,z,3);if(dmg===2||h3<.35){for(const e of[-2.6,2.6]){const X=x-H2()+e*cs,Z=z-H2()-e*sn;if(!A.isWater(X,Z))stackAt(X,Z,yaw,hash(X,Z,4))}continue}
  const [px,pz]=A.offRoad(x-H2(),z-H2(),yaw,4.6,4,9),col=pick([0xa7976a,0xaea077,0x9d8f66,0xaba388],h1),TR=pick([0xd8cfb4,0xcdc3a2,0x8f9f98],h2),W2=W.bgeo(),ww=8.4+h1*1.6,dd=7+h2;
  W.addChunk(A.scene,px,pz,yaw,ww,3.5,dd,col,'house',420,0x75694f,{ridgeX:1,noWin:1,plain:1,rise:1.9,hip:dd*.46,extra:(b,w,h,d)=>{const y0=-h/2+.3,B=(c,x,y,z,a,hh,q,rz)=>b.add(W2,c,x,y,z,0,0,rz||0,a,hh,q);B(0x8d8878,0,y0+.2,0,w+.12,.6,d+.12);
   for(const s of[-1,1])for(let k=0;k<5;k++){const r=hash(x+k*3.1,z+s*5,31+k),r2=hash(z+k,x-s,41+k);b.add(QUAD,k%2?0x1e1d1b:0x4a3a28,(r-.5)*w*.86,y0+.75+r2*2.2,s*(d/2+.02),0,s>0?0:Math.PI,0,.6+r2*1.3,.17,1);if(k<3)b.add(QUAD,k%2?0x1e1d1b:0x4a3a28,s*(w/2+.02),y0+.75+r*2.2,(r2-.5)*d*.8,0,s*Math.PI/2,0,.5+r,.17,1)}
   for(const s of[-1,1])for(const e of[-1,1])B(TR,s*w/2,.2,e*d/2,.24,h-.4,.24);
   const win=(x,z,ry)=>{const s=Math.sin(ry),c=Math.cos(ry),P=(cl,o,e,dy,a,hh)=>b.add(QUAD,cl,x+s*o+c*e,y0+1.85+dy,z+c*o-s*e,0,ry,0,a,hh,1);P(TR,.04,0,0,1.06,1.4);P(0x1e1d1b,.06,0,0,.8,1.14);const g=hash(x+ry,z,51);[0x8f8159,0x766a4a,0x5d533a,0x4a4132,0x3a3129].forEach((c,i)=>P(c,.036+i*.006,0,.93+(4-i)*.035,.86+g*.3+(4-i)*.11,.52+(4-i)*.07));if(g<.7){P(TR,.08,0,0,.06,1.14);P(TR,.08,0,.18,.8,.06)}else P(0x6a553a,.09,0,-.1,1.15,.2);if(g>.35&&g<.7)P(0x8fa0a6,.07,.2,.36,.34,.3);for(const k of[-1,1])P(pick([0xb9a878,0x8a9a84,0xa89a76],h3),.07,k*.82,0,.5,1.3)};
   for(const e of[-.32,.32])win(e*w,d/2,0);for(const s of[-1,1])for(const e of[-.22,.22])win(s*w/2,e*d,s*Math.PI/2);win(-w*.25,-d/2,Math.PI);win(w*.25,-d/2,Math.PI);
   B(0x3c2e21,0,y0+1.55,d/2+.04,1,2.1,.1);B(0x8a8276,0,y0+.25,d/2+.55,1.7,.5,1.1);for(const s of[-1,1])B(TR,s*.72,y0+1.65,d/2+.98,.15,2.3,.15);for(const s of[-1,1])B(0x8a8276,s*.5,y0+3.0,d/2+.55,1.12,.09,1.2,-s*.5);
   B(0x7c5042,-w*.1,h/2+1.7,0,.6,1.3,.6)}})}}
function stackAt(x,z,yaw,h1){const H=4.2+h1*1.8;W.addChunk(A.scene,x,z,yaw,1.5,H,1.3,0x7c5042,'wall',240,undefined,{bare:1,extra:(b,w,h,d)=>{const W2=W.bgeo(),y=-h/2;b.add(W2,0x7c5042,0,y+1.1,0,0,0,0,1.5,2.2,1.3);b.add(W2,0x1e1a17,0,y+1.2,.66,0,0,0,.6,.6,.05);b.add(W2,0x734a3d,0,y+h*.5+.9,0,0,0,0,.8,h-1.8,.8);b.add(W2,0x5f4036,0,h/2+.02,0,0,0,0,1,.3,1)}})}
// a flat-roofed block of the 1930s (Smolensk)
function blockAt(u){const [mx,mz,yaw,w,d]=u,[x,z]=A.offRoad(mx-H2(),mz-H2(),yaw,w/2,d/2,9),h1=hash(mx,mz,1),h3=hash(mx,mz,3),fl=3,h=fl*3.3+.9,col=h3<.4?pick(LK.B,h1):pick(LK.R,h1);
 const o=W.addChunk(A.scene,x,z,yaw,w,h,d,col,'house',1100,undefined,{noWin:1,plain:1,extra:(b,w,h,d)=>{b.add(W.bgeo(),0x5c5750,0,h/2+.02,0,0,0,0,w-.7,.05,d-.7);for(const s of[-1,1]){b.add(W.bgeo(),col,0,h/2+.25,s*(d/2-.15),0,0,0,w,.5,.3);b.add(W.bgeo(),col,s*(w/2-.15),h/2+.25,0,0,0,0,.3,.5,d)}
  for(const s of[-1,1]){for(let f=0;f<fl;f++)panel(b,0x25272a,s*1.4,-h/2+.6+3*(f+.55),w-3.4,1.8,d/2+.03,s);panel(b,0x25272a,-s*(w/2-1.5),-h/2+1.35,1.24,2.1,d/2+.05,s)}}});o.hq={w,h,d,fl,st:'block',out:1,h1,h2:hash(mx,mz,2),h3,col,roof:0};return o}
function houseAt(u){let [mx,mz,yaw,w,d,fl,si,dmg,arches]=u;if(A.mapKey==='hurtgen'&&!dmg)dmg=1;if((A.mapKey==='sme'||A.mapKey==='smdm')&&fl>2&&si<2&&hash(mx,mz,8)>.18)fl=2; // one and two storeys along the road (air photo of 1944)
 // nothing in the village was whole
 const SM=LK===LOOKS.smol,BK=SM&&si===0&&fl===3,FB=SM&&si===0&&fl===2&&w>=14&&!dmg&&!A.M.points.some(p=>Array.isArray(p)?Math.hypot(p[1]-mx,p[2]-mz)<238:Math.hypot(p.x+H2()-mx,p.z+H2()-mz)<238);if(BK)fl=4;if(FB)return blockAt(u);const [x,z]=A.offRoad(mx-H2(),mz-H2(),yaw,w/2,d/2,9),st=ST[si],h1=hash(mx,mz,1),h2=hash(mx,mz,2),h3=hash(mx,mz,3),far=!!A.M.centre&&Math.hypot(x-A.M.centre[0],z-A.M.centre[1])>260;if(si===8||si===9||si===11){const o=(si===11?shellAt:izbaAt)(SM&&si===11&&fl===3&&hash(mx,mz,2)<LK.b?[mx,mz,yaw,w,d,4,si,dmg]:u,x,z,h1,h2,h3);if(dmg!==2)o.style=si===8?'izba':si===9?'shed':'shell';if(dmg===1)o.tear=1;else if(dmg===2){A.crumble.flat(o);if(si===8&&LK.town&&h2<.7)stoveAt(u,x,z,h1)}return o}
 const h=st==='market'?6.5:st==='station'?6.8:st==='barn'?4.6+h1:st==='hospital'||st==='townhall'?fl*3.4+.6:fl*(fl>2?3.05:3.2)+.5+h1*.8,brick=!(LK===LOOKS.hue||LK===LOOKS.ard||LK===LOOKS.fr&&A.mapKey!=='carentan'&&hash(mx,mz,9)>.06)&&(BK||(st==='townhall'?h1<.5:st==='station'||st==='school'||h2<LK.b)); // brick was rare in the Cotentin villages and at Foy
 const col=st==='hospital'?0xb9ad94:brick?pick(LK.B,h3):st==='arcade'&&LK!==LOOKS.hue?pick(STONE,h3):h1<LK.s||st==='barn'?pick(st==='barn'&&LK.T||LK.S,h3):pick(LK.R,h2*.99),roof=st==='townhall'||st==='hospital'?0x43454a:LK.fence&&st==='station'?0x5c3b31:LK.fence&&st!=='house'?0x56544f:pick(LK.F,h3);
 const o=W.addChunk(A.scene,x,z,yaw,w,h,d,col,'house',900,roof,{ridgeX:1,hip:LK===LOOKS.hue?d*.48:undefined,rise:LK===LOOKS.hue?d*.24:LK.town?Math.min(d*.3,3.4):undefined,noWin:1,plain:1,extra:(b,w,h,d,open)=>{front(b,w,h,d,{fl,st,far:open?false:far,h1,h2,h3,arches,open});
   const rh=LK.town?Math.min(d*.3,3.4)*.8:h*.45*Math.min(1,d/9);if(h1<.8&&LK!==LOOKS.hue)b.add(W.bgeo(),0x7a5648,(h2<.5?-1:1)*(w/2-.45),h/2+rh*.95,0,0,0,0,.6,2.1,1.1);
   if(fl>2&&!far&&!LK.town&&st!=='arcade')for(let k=-1;k<=1;k+=2){b.add(W.bgeo(),col,k*w*.24,h/2+1,d/2-1.1,0,0,0,1.3,1.5,1.4);panel(b,0x25272a,k*w*.24,h/2+1.05,.85,1,d/2-.38,1)}}});
 {const n=Math.max(2,Math.round(w/3.1)),k=Math.floor(h1*n),z=d/2; // the doors front() paints
  if(st==='barn')o.door=[[0,z,1.5,2.4,0x3b2e22]];else if(st==='shop'){const m=w>9?2:1,sw=w/m;o.door=[];for(let i=0;i<m;i++)o.door.push([-w/2+sw*(i+.5)+sw*.27,z,Math.max(1,sw*.17),2.3,pick(SHOP,hash(h1*50,i,3))])}
  else if(st==='arcade'){const m=arches||2;o.door=[[-w/2+w/m*.5,z,1.2,2.3,0]]}else if(st==='market')o.door=[[-w/2+w*.5/Math.max(2,Math.round(w/4.2)),z,1.4,2.4,0]];else o.door=[[-w/2+w*(k+.5)/n,z,1.2,2.3,pick(SHOP,h3)]]}
 if((st==='house'||st==='shop')&&fl<2){if(dmg!==2)o.style='cottage'}else if(st==='house'||st==='shop')o.hb={w,h,d,fl,st,h1,h2,h3,col,roof,frame:LK===LOOKS.hue?0xd6cdb6:SM||LK===LOOKS.khar?[16,8,0].reduce((a,i)=>a|Math.min(255,(col>>i&255)*(brick?.86:1.07)|0)<<i,0):0xbfb6a2,shop:st==='shop'?pick(SHOP,hash(h1*50,0,3)):0,extra:o.hbx};delete o.hbx; // for rooms.js
 if(!o.hb)o.hq={w,h,d,fl,st,h1,h2,h3,col,roof,arches}; // for dress.js
 if(dmg!==2&&(st==='barn'||st==='school'||st==='station'))o.style=st;if(dmg===1)o.tear=1;else if(dmg===2)A.crumble.flat(o);return o} // tear: torn open once its rooms are in (halls.js)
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
// Hue, the south bank: two and three storeys of plaster with a tiled roof, and rooms inside (build/references/vietnam.md)
A.townHouse=(x,z,yaw,w,d,fl,shop)=>{QUAD=QUAD||new T.PlaneGeometry(1,1);if(!TRI)TRI=QUAD;LK=LOOKS.hue;return houseAt([x+H2(),z+H2(),yaw,w,d,fl,shop===2?2:shop?1:0,0,shop===2?3:0])};
// the gutted brick villas behind the shingle at Omaha (build/references/photos/omaha-p5.jpg)
function villaAt(mx,mz,yaw){const x=mx-H2(),z=mz-H2();if(!W.free(x,z,8))return;const SL=0x4b525b,PC=0xcdc4ae,w=10.5,d=8.5;const u=[mx,mz,yaw,w,d,2,11,0];u.v=(b,w,h,d)=>{const W2=W.bgeo(),y0=-h/2;
  for(const i of[-1,1])for(const j of[-1,1])for(let k=0;k<Math.floor(h/.6);k++)b.add(W2,PC,i*w/2-i*(k&1?.2:.3),y0+.6+k*.6,j*d/2-j*(k&1?.3:.2),0,0,0,k&1?.56:.76,.42,k&1?.76:.56);
  b.add(W2,PC,0,y0+3.55,0,0,0,0,w+.14,.18,d+.14);b.add(W2,PC,0,h/2,0,0,0,0,w+.3,.24,d+.3);b.add(W2,PC,0,h/2,0,0,0,0,w-1,.26,d-1);
  // what is left of the mansard roof: steep slate with empty dormer windows, one corner gone
  const S=(L,off,ry,n,skip)=>{const s=Math.sin(ry),c=Math.cos(ry);for(let k=0;k<n;k++){if(k===skip)continue;const t=-L/2+L*(k+.5)/n,g=L/n,H=k===skip+1?1.5:2.5;for(const e of[-1,1])b.add(W2,SL,(t+e*g*.36)*c+(off-.42)*s,h/2+.1+H/2,-(t+e*g*.36)*s+(off-.42)*c,0,ry,0,g*.3,H,.5);if(H>2)b.add(W2,SL,t*c+(off-.42)*s,h/2+2.3,-t*s+(off-.42)*c,0,ry,0,g,.6,.5);b.add(W2,SL,t*c+(off-.42)*s,h/2+.45,-t*s+(off-.42)*c,0,ry,0,g,.7,.5)}};
  S(w-.6,d/2,0,4,3);S(w-.6,d/2,Math.PI,4,0);S(d-.6,w/2,Math.PI/2,3,0);S(d-.6,w/2,-Math.PI/2,3,9);b.add(W2,0x7a4336,-w*.3,h/2+2,0,0,0,0,1,4,.7)};const o=shellAt(u,x,z,.9,0,hash(mx,mz,3));o.style='shell';return o}
// the wooden windmill beside the road (build/references/photos/kursk-4.jpg)
function millAt(x,z,yaw){const WD=0x5d4f30,DK=0x47372a,W2=W.bgeo();W.addChunk(A.scene,x,z,yaw,4.4,7.2,4.4,WD,'house',500,undefined,{bare:1,noWin:1,extra:(b,w,h,d)=>{const y0=-h/2;
  b.add(W2,WD,0,y0+4.3,0,0,0,0,3.9,5,4.1);b.add(W2,DK,0,y0+1,0,0,0,0,.6,2.2,.6);for(const s of[-1,1]){b.add(W2,DK,s*1.1,y0+1,0,0,0,s*.75,.26,2.6,.26);b.add(W2,DK,0,y0+1,s*1.1,-s*.75,0,0,.26,2.6,.26);b.add(W2,DK,s*1.15,h/2+.55,0,0,0,-s*.72,3.1,.14,4.6);for(const e of[-1,1])b.add(W2,0x6e5f38,s*1.95,y0+4.3,e*2.05,0,0,0,.2,5,.2)}for(let k=0;k<3;k++)b.add(W2,WD,0,h/2-.15+k*.55,0,0,0,0,3.2-k*1.1,.6,4);b.add(W2,DK,.9,y0+1.2,-d/2-1.5,.62,0,0,.9,.1,4);b.add(W2,DK,-.5,y0+1.5,-d/2-1.9,.35,0,0,.16,.16,4.6);
  b.add(W2,DK,.9,y0+3.0,-2.08,0,0,0,.9,1.8,.1);b.add(W2,0x1e1d1b,0,y0+4.9,2.06,0,0,0,.6,.7,.1);const cy=h/2-.6,z=d/2+.5;b.add(W2,DK,0,cy,d/2-.1,0,0,0,.3,.3,1.6);
  for(let k=0;k<4;k++){const a=.5+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);b.add(W2,DK,c*2.3,cy+s*2.3,z,0,0,a,4.6,.14,.12);for(let j=0;j<4;j++)b.add(W2,j%2?0x6e5f38:0x7d6a44,c*(1.5+j*.85)-s*.5,cy+s*(1.5+j*.85)+c*.5,z+.06,0,0,a,.78,1.05,.05)}}})}
A.realTown=function(scene,M){QUAD=QUAD||new T.PlaneGeometry(1,1);if(!TRI){const s=new T.Shape();s.moveTo(-1,0);s.lineTo(1,0);s.lineTo(.72,.6);s.lineTo(0,1);s.lineTo(-.72,.6);s.closePath();TRI=new T.ShapeGeometry(s)}
 const R=M.real;LK=LOOKS[R.look]||LOOKS.fr;{const f=()=>{if(!(A.realLandmarks&&A.realLandmarks(R)))church(R.church)};A.halls?A.halls.group(R.church?A.halls.kinds[R.church.type||'carentan']:0,f):f()}if(R.memorial)memorial(R.memorial);
 for(const u of R.houses)if(LK===LOOKS.stal&&u[6]===11&&u[5]===2&&M.points.every(p=>(Array.isArray(p)?Math.hypot(p[1]-u[0],p[2]-u[1]):Math.hypot(p.x+H2()-u[0],p.z+H2()-u[1]))>300))edgeAt(u);else houseAt(u);
 for(const w of R.walls){const H=H2();if(LK.fence){wattle(w);continue}W.wallLine(scene,w[0]-H,w[1]-H,w[2]-H,w[3]-H,'wall')}
 if(A.mapKey==='kursk')for(const v of[[905,1032],[930,1036],[955,1042],[800,1020]]){const x=v[0]-H2(),z=v[1]-H2();if(W.free(x,z,7)){millAt(x,z,2.6);break}}
 if(A.mapKey==='omaha')for(const v of[[352,352,.06],[628,348,-.05],[872,346,.1]])villaAt(...v);
 // goods wagons left on the line by the station
 for(const g of R.wagons||[])W.addChunk(scene,g[0]-H2(),g[1]-H2(),g[2],10,3.4,3,[0x6b3d2c,0x5a4a3a,0x6e5a3e][Math.round(g[0])%3],'house',800,undefined,{noWin:1,extra:(b,w,h,d)=>{b.box(w*1.02,.2,d*1.05,0x3e3a34,0,h/2,0);b.box(w*.3,h*.8,.06,0x3a2c20,0,-h*.05,d/2+.02)}});
 for(const y of R.yards||[])yard(y);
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
A.realStreets=function(scene,M){const V=[],C=[],I=[],CA=A.mapKey==='carentan';for(const s of M.real.streets){const w=s.w,K=s.kind;if(!CA){W.roadInto(V,C,I,s.pts,w,.26,A.winter?(K==='lane'?0x9b9a97:0x84827f):K==='lane'?0x6f6a5e:K==='main'?0x62605b:0x6a675f,s.town?undefined:A.winter?0x77746f:0x534d42);if(s.town)kerbs(V,C,I,s,M);if(s===M.real.streets[0])for(const p of M.real.paths||[])W.roadInto(V,C,I,p.pts.map(q=>[q[0]-A.HALF,q[1]-A.HALF]),p.w,.16,p.c||0x8d8b87);continue}W.stripInto(V,C,I,s.pts,w,0,.26,A.winter?(K==='lane'?0x9b9a97:0x84827f):K==='lane'?0x6f6a5e:K==='main'?0x62605b:0x6a675f,7);
   if(s.town)kerbs(V,C,I,s,M);else for(const e of[-1,1])W.stripInto(V,C,I,s.pts,.8,e*1.6,.32,0x4f493e,8)}
 const m=W.mergedStrips(V,C,I,-3);if(m)scene.add(m);
 for(const r of M.rails)for(const e of[-2.2,2.2]){const p=r.map((q,i)=>{const a=r[Math.max(0,i-1)],b=r[Math.min(r.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return[q[0]-(b[1]-a[1])/L*e,q[1]+(b[0]-a[0])/L*e]});scene.add(W.ribbon(p,4.6,(x,z)=>A.H(x,z)+.32,A.mat(0x5c5348)));scene.add(W.ribbon(p,1.8,(x,z)=>A.H(x,z)+.42,A.mat(0x34302b)))}
 for(const P of M.pools){const v=[],ix=[],S=8;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}x0=Math.max(x0,-A.HALF);z0=Math.max(z0,-A.HALF);x1=Math.min(x1,A.HALF);z1=Math.min(z1,A.HALF);
  const y=(x,z)=>Math.min(A.baseH(x,z,M)-1.1,A.H(x,z)+.9);for(let x=x0-4;x<x1;x+=S)for(let z=z0-4;z<z1;z+=S){let h=false;for(const i of[0,.5,1])for(const j of[0,.5,1])if(A.inPoly(x+i*S,z+j*S,P))h=true;if(!h)continue;const k=v.length/3;for(const [i,j] of[[0,0],[S,0],[0,S],[S,S]])v.push(x+i,y(x+i,z+j),z+j);ix.push(k,k+2,k+1,k+1,k+2,k+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();scene.add(new T.Mesh(g,A.mat(0x4b5a5a,{water:1})))}};
// the real street plan on the deployment sheet
A.realSheet=function(c,M,k){c.fillStyle='rgba(111,143,155,1)';for(const P of M.pools||[]){c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0]*k,p[1]*k):c.moveTo(p[0]*k,p[1]*k));c.fill()}
 c.fillStyle='rgba(70,58,44,.72)';for(const u of M.real.houses){c.save();c.translate(u[0]*k,u[1]*k);c.rotate(-u[2]);c.fillRect(-u[3]/2*k,-u[4]/2*k,Math.max(1.4,u[3]*k),Math.max(1.4,u[4]*k));c.restore()}
 const q=M.real.church;c.fillStyle='#2f2822';c.save();c.translate(q.x*k,q.y*k);c.rotate(-(q.yaw||0));c.fillRect(-q.length/2*k,-q.width/2*k,q.length*k,q.width*k);c.restore()};
})(window.AH);
