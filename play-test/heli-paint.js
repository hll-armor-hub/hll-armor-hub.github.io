// The helicopters you can fly: the gunship Huey (UH-1C) and the Cobra (AH-1G). Models, paint skins and the paint shop.
// Own models from simple shapes at real sizes in metres; own artwork drawn in code. fly.js makes them fly.
// A.HELI.build(type,look) gives a model for anyone: you, a parked one, or another player later. look = {skin,name}.
(function(A){'use strict';
const T=window.THREE,PI=Math.PI,HEAD=typeof document==='undefined'||!!A.HEADLESS;
const KEY='ahheli',W=2048;
// z runs nose (+) to tail (-), x left, y up. The origin sits under the rotor, 1.85 m above the bottom of the skids.
const TYPES={
 huey:{name:'Huey gunship',sub:'UH-1C · 14 rockets, 2 miniguns',z0:-9.1,z1:3.9,skid:1.85,rotorY:2.02,tailR:[0.34,1.62,-8.62],eye:[-0.52,0.0,1.95],gear:'UNITED STATES ARMY',serial:'0-14162',
  hull:[[3.66,-.74,.08,.18],[3.5,-.72,.32,.6],[3.15,-.69,.5,.92],[2.7,-.62,.68,1.12],[2.2,-.45,.9,1.23],[1.7,-.37,1.02,1.28],[.6,-.35,1.03,1.3],[-.7,-.34,1.02,1.3],[-1.25,-.27,.92,1.2],[-1.8,-.1,.7,.9],[-2.4,.05,.5,.6],[-3.1,.12,.4,.45],[-5.5,.27,.31,.33],[-7.8,.44,.22,.2],[-8.5,.55,.14,.1]],
  top:[[1.75,.66,.04,.3],[1.35,.76,.22,.5],[.6,.86,.36,.6],[-.6,.86,.38,.62],[-1.7,.8,.36,.55],[-2.5,.7,.26,.4],[-2.75,.68,.2,.3]]},
 cobra:{name:'Cobra',sub:'AH-1G · 52 rockets, nose turret',z0:-9.0,z1:4.5,skid:1.85,rotorY:2.02,tailR:[0.3,1.62,-8.5],eye:[0,.78,1.15],gear:'UNITED STATES ARMY',serial:'0-15042',
  hull:[[4.42,-.6,.06,.1],[4.25,-.59,.2,.26],[3.85,-.53,.36,.39],[3.2,-.45,.5,.46],[2.3,-.42,.6,.49],[.4,-.4,.64,.5],[-1.0,-.32,.62,.5],[-1.9,-.12,.52,.46],[-2.9,.06,.4,.36],[-5.5,.26,.3,.26],[-7.8,.44,.2,.16],[-8.4,.54,.13,.09]],
  can:[[3.3,-.02,.04,.2],[2.95,.1,.2,.33],[2.45,.18,.4,.41],[1.9,.24,.6,.44],[1.2,.3,.76,.45],[.5,.32,.8,.45],[-.1,.32,.74,.44]],
  top:[[.25,.5,.5,.4],[-.1,.62,.46,.5],[-1.2,.66,.42,.53],[-2.2,.62,.34,.44],[-2.9,.56,.24,.3]]}};
const X1=1.33,Y0=-1.4,Y1=2.3; // half width of the top strip, height range of the side strips
const plan=t=>{const S=W/(t.z1-t.z0),hs=(Y1-Y0)*S,ht=2*X1*S;return {S,hs,ht,yl:0,yr:hs,yt:2*hs,yb:2*hs+ht}};
// ---------- geometry ----------
const _a=new T.Vector3(),_b=new T.Vector3(),_n=new T.Vector3();
function uvFor(t,L,x,y,z,k){const z0=t.z0,S=L.S;y=Math.min(Y1,Math.max(Y0,y));x=Math.min(X1,Math.max(-X1,x));
 if(k===0)return [(t.z1-z)*S/W,1-(L.yl+(Y1-y)*S)/W];if(k===1)return [(z-z0)*S/W,1-(L.yr+(Y1-y)*S)/W];return [(z-z0)*S/W,1-((k===2?L.yt:L.yb)+(X1-x)*S)/W]}
function shell(t){const L=plan(t),P=[],N=[],U=[],R=28;
 const face=(a,b,c,na,nb,nc)=>{_a.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);_b.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);_n.crossVectors(_a,_b);if(_n.lengthSq()<1e-10)return;_n.normalize();const k=Math.abs(_n.x)>0.42?(_n.x>0?0:1):_n.y>0?2:3;
  for(const [p,n] of[[a,na||_n.toArray()],[b,nb||_n.toArray()],[c,nc||_n.toArray()]]){P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);U.push(...uvFor(t,L,p[0],p[1],p[2],k))}};
 const loft=(S,pw)=>{const ring=S.map(s=>{const o=[];for(let i=0;i<R;i++){const a=i/R*2*PI,c=Math.cos(a),q=Math.sin(a);o.push([Math.sign(c)*Math.pow(Math.abs(c),pw)*s[3],s[1]+Math.sign(q)*Math.pow(Math.abs(q),pw)*s[2],s[0]])}return o});
  const nor=ring.map((r,i)=>r.map((p,j)=>{const u=r[(j+1)%R],v=r[(j+R-1)%R],f=ring[Math.max(0,i-1)][j],b=ring[Math.min(ring.length-1,i+1)][j];_a.set(u[0]-v[0],u[1]-v[1],u[2]-v[2]);_b.set(f[0]-b[0],f[1]-b[1],f[2]-b[2]);_n.crossVectors(_a,_b).normalize();return _n.toArray()}));
  for(let i=0;i<ring.length-1;i++)for(let j=0;j<R;j++){const k=(j+1)%R,a=ring[i][j],b=ring[i][k],c=ring[i+1][k],d=ring[i+1][j];face(a,c,b,nor[i][j],nor[i+1][k],nor[i][k]);face(a,d,c,nor[i][j],nor[i+1][j],nor[i+1][k])}
  for(const [i,s] of[[0,1],[ring.length-1,-1]])for(let j=1;j<R-1;j++){const a=ring[i][0],b=ring[i][j],c=ring[i][j+1];s>0?face(a,b,c):face(a,c,b)}};
 loft(t.hull,0.62);loft(t.top,0.66);if(t.can)loft(t.can,0.8);
 // flat plates: fin, elevators, stub wings. pts outline in the plate's plane, thick along the other axis
 const plate=(pts,th,flat,off)=>{const m=pts.length,v=(p,s)=>flat?[p[0],off+s*th,p[1]]:[off+s*th,p[0],p[1]];let A2=0;for(let i=0;i<m;i++){const p=pts[i],q=pts[(i+1)%m];A2+=p[0]*q[1]-q[0]*p[1]}const w=(A2>0)!==flat;
  for(let i=1;i<m-1;i++){const [a,b,c]=[pts[0],pts[i],pts[i+1]];w?(face(v(a,1),v(b,1),v(c,1)),face(v(a,-1),v(c,-1),v(b,-1))):(face(v(a,1),v(c,1),v(b,1)),face(v(a,-1),v(b,-1),v(c,-1)))}
  for(let i=0;i<m;i++){const a=pts[i],b=pts[(i+1)%m];w?(face(v(a,1),v(a,-1),v(b,-1)),face(v(a,1),v(b,-1),v(b,1))):(face(v(a,1),v(b,-1),v(a,-1)),face(v(a,1),v(b,1),v(b,-1)))}};
 plate([[.35,-7.1],[.95,-8.0],[2.15,-8.75],[2.25,-9.02],[1.9,-9.0],[.6,-8.7],[.3,-8.3]],.045,false,0); // fin (y,z)
 const e=t===TYPES.huey?1.33:1.05;plate([[-e,-5.55],[e,-5.55],[e,-6.15],[-e,-6.15]],.035,true,.28);
 if(t===TYPES.cobra)plate([[-1.33,.42],[1.33,.42],[1.33,-.42],[-1.33,-.52]],.06,true,-.42);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g}
const K=0x1a1b1a,ST=0x34362f,OD=0x3c4229,GM=0x2b2d2a;
function pod(b,x,y,z,r,l,n){b.cyl(r,l,12,OD,x,y,z,PI/2);b.cyl(r*1.02,.05,12,ST,x,y,z+l/2,PI/2);const rr=n>7?[[0,1],[r*.42,6],[r*.8,12]]:[[0,1],[r*.62,6]];for(const [q,m] of rr)for(let i=0;i<m;i++){const a=i/m*2*PI;b.cyl(.035,.03,6,0x060606,x+Math.cos(a)*q,y+Math.sin(a)*q,z+l/2+.02,PI/2)}b.cyl(r*.6,.12,10,ST,x,y,z-l/2-.05,PI/2)}
function minigun(b,x,y,z){b.cyl(.075,.34,8,GM,x,y,z-.1,PI/2);for(let i=0;i<6;i++){const a=i/6*2*PI;b.cyl(.014,.62,4,0x202120,x+Math.cos(a)*.045,y+Math.sin(a)*.045,z+.36,PI/2)}b.cyl(.062,.03,8,GM,x,y,z+.62,PI/2);b.cyl(.062,.03,8,GM,x,y,z+.3,PI/2)}
const geoC={};
function geos(type){if(geoC[type])return geoC[type];const t=TYPES[type],h=type==='huey',b=new A.GB(),w=h?1.16:.98;
 // skids and cross tubes
 for(const s of[-1,1]){b.cyl(.045,h?3.5:3.3,8,OD,s*w,-1.8,.35,PI/2);b.cyl(.045,.5,8,OD,s*w,-1.72,(h?2.1:2.0)+.2,PI/2-.5);for(const z of[1.35,-.65]){const x0=h?.75:.35,y0=h?-1.25:-.95,dx=w-x0,dy=1.8+y0,l=Math.hypot(dx,dy);b.cyl(.045,l,8,OD,s*(w+x0)/2,(-1.8+y0)/2,z,0,0,s*Math.atan2(dx,dy))}}
 // mast, swash plate, exhaust, antennas
 b.cyl(.09,1.05,10,ST,0,1.5,0);b.cyl(.2,.1,12,GM,0,1.42,0);b.cyl(.13,.22,10,GM,0,1.98,0);b.cyl(.26,.62,14,ST,0,h?.72:.62,h?-2.85:-3.05,PI/2);b.cyl(.21,.64,14,0x080808,0,h?.72:.62,h?-2.87:-3.07,PI/2);
 b.cyl(.012,.7,4,K,0,h?.95:1.35,h?1.2:-.2,-.4);b.cyl(.05,.5,8,ST,.13,1.62,h?-8.62:-8.5,0,0,PI/2);
 if(h){ // M21 system: a minigun and a seven-tube rocket pod on each side, gun outboard and forward; an armed door gunner's mount
  for(const s of[-1,1]){b.box(.5,.09,.14,ST,s*1.45,-.98,.55);b.box(.1,.3,.12,ST,s*1.68,-.9,.55);pod(b,s*1.62,-1.1,.55,.13,1.45,7);minigun(b,s*1.95,-.78,.75);b.box(.3,.07,.1,ST,s*1.8,-.82,.6);
   b.cyl(.02,.55,6,K,s*1.42,-.18,-.35,PI/2-.15,s*.9);b.box(.07,.12,.3,K,s*1.3,-.2,-.5)}
  b.cyl(.013,1.3,4,K,.45,-.6,3.95,PI/2) // pitot
  }
 else{for(const s of[-1,1]){pod(b,s*.92,-.74,.1,.2,1.55,19);pod(b,s*1.36,-.68,.1,.13,1.45,7);b.box(.08,.2,.4,ST,s*.92,-.52,.05);b.box(.08,.16,.4,ST,s*1.36,-.5,.05)}b.cyl(.24,.2,14,ST,0,-1.02,3.35)}
 // glass is painted; the frames of the Huey's roof windows and the wire of the hoist hook are left out on purpose
 const parts=b.mesh().geometry;let tur=null;if(!h){const q=new A.GB();q.add(new T.SphereGeometry(.31,14,10),OD,0,-.06,0);minigun(q,.13,-.12,.38);q.cyl(.055,.5,10,GM,-.13,-.12,.42,PI/2);q.cyl(.07,.1,10,ST,-.13,-.12,.66,PI/2);tur=q.mesh().geometry}
 const r=new A.GB(),ch=h?.6:.69;for(const s of[-1,1]){r.box(ch,.045,5.7,0x22231f,-.04,0,s*3.8);r.box(ch,.047,.28,0xb8a23a,-.04,0,s*6.55);r.box(.22,.09,1.0,GM,0,0,s*.55)}r.box(1.9,.05,.07,GM,0,.12,0);for(const s of[-1,1])r.box(.18,.09,.09,GM,s*.95,.12,0);
 const q=new A.GB();for(const s of[-1,1]){q.box(.03,1.05,.21,0x22231f,0,s*.72,0);q.box(.032,.12,.212,0xb8a23a,0,s*1.2,0)}q.cyl(.07,.16,8,GM,0,0,0,0,0,PI/2);
 const c=new A.GB(),bk=0x141513,D=0x3b3e36; // what you see from the pilot's seat
 // dials: a pale rim, a black face and a needle, on a panel that leans towards the pilot
 const dial=(x,y,z,r,a,tl)=>{const cs=Math.cos(tl),sn=Math.sin(tl);c.cyl(r*1.14,.012,14,0x8d8a78,x,y,z,-PI/2+tl);c.cyl(r,.016,14,0x0b0c0b,x,y+sn*.004,z-cs*.004,-PI/2+tl);c.box(r*.12,r*.8,.004,0xf0ead0,x+Math.sin(a)*r*.35,y+Math.cos(a)*r*.35*cs+sn*.013,z-.013*cs,tl,0,-a)};
 if(h){const pz=2.86;c.box(1.5,.36,.1,0x34372f,-.25,-.62,pz,.2);c.box(1.62,.035,.34,D,-.25,-.43,pz+.1,.06);for(let i=0;i<6;i++)for(let j=0;j<2;j++)dial(-.84+i*.215,-.55-j*.155,pz-.055+j*-.03,.062,i*1.3+j*2-2,.2);
  c.box(.38,.42,.8,0x3a3d33,0,-.86,2.2);for(let i=0;i<6;i++)c.box(.3,.02,.05,i%2?0x6d6a55:0x1c1d1a,0,-.645,1.9+i*.11);c.box(.045,.06,1.25,D,0,.12,2.72,.66);for(const s of[-1,1]){c.box(.05,.06,1.2,D,s*1.14,.1,2.62,.66);c.box(.05,.05,1.1,D,s*1.2,-.42,1.85);c.box(.05,.95,.05,D,s*1.2,.05,1.36);c.box(.05,.05,1.0,D,s*1.16,.5,1.8)}c.box(2.3,.05,.08,D,0,.48,2.26);c.box(2.3,.04,.7,0x2f3229,0,.6,1.6);c.box(.3,.08,.6,0x34372f,0,.53,1.85)
  c.cyl(.022,.5,8,0x22241f,-.52,-.72,2.3,.2);c.box(.06,.13,.07,0x15160f,-.52,-.46,2.35,.2)}
 else{c.box(.7,.26,.08,0x34372f,0,.24,2.0,.2);c.box(.74,.03,.26,D,0,.38,2.08,.08);for(let i=0;i<5;i++)dial(-.26+i*.13,.29,1.945,.05,i*1.4-2,.2);for(let i=0;i<4;i++)dial(-.2+i*.13,.17,1.925,.048,i*2+1,.2);for(const s of[-1,1]){c.box(.05,.05,3.2,D,s*.44,.36,1.6);c.box(.035,.9,.04,D,s*.41,.72,1.8,.42);c.box(.03,.62,.03,D,s*.37,.5,2.85,.7)}c.box(.72,.035,.04,D,0,1.1,1.6);c.box(.03,.03,1.5,D,0,1.15,.8);c.add(new T.SphereGeometry(.13,12,10),0x3c4229,0,.4,2.62);c.box(.16,.14,.2,0x2c2f26,0,.26,2.62)}
 const o={hull:shell(t),parts,tur,rotor:r.mesh().geometry,tail:q.mesh().geometry,cock:c.mesh().geometry,disc:new T.CircleGeometry(6.7,40).rotateX(-PI/2),tdisc:new T.CircleGeometry(1.28,20).rotateY(PI/2)};return geoC[type]=o}
// ---------- skins ----------
const SKINS={
 green:{name:'Army green',sub:'plain olive drab, 1967',c:'#454a2e',ink:'#1b1d14',sw:['#454a2e','#3a3f27','#1b1d14']},
 marine:{name:'Marine green',sub:'white letters, white fin number',c:'#3d4a38',ink:'#e6e6dc',gear:'MARINES',sw:['#3d4a38','#e6e6dc','#2f3a2c']},
 jungle:{name:'Jungle camo',sub:'tan and two greens, pale belly',c:'#6f6240',camo:['#6f6240','#4b5531','#2d3a24'],belly:'#9a9c8c',ink:'#14150f',sw:['#6f6240','#4b5531','#2d3a24']},
 tiger:{name:'Tiger stripe',sub:'black brush strokes on green',c:'#59603a',tiger:1,ink:'#d8cfa8',sw:['#59603a','#11130d','#7a6c45']},
 shark:{name:'Shark mouth',sub:'teeth first',c:'#434a30',ink:'#1b1d14',art:'shark',sw:['#c22a1e','#f2eee0','#434a30']},
 cav:{name:'Cavalry',sub:'yellow band, crossed sabres',c:'#434a2e',ink:'#e8c33a',art:'cav',sw:['#e8c33a','#434a2e','#111']},
 aces:{name:'Ace of spades',sub:'the death card on both doors',c:'#3a402b',ink:'#e8e4d4',art:'aces',sw:['#efeadb','#111','#3a402b']},
 night:{name:'Midnight',sub:'all black, red letters',c:'#17191b',ink:'#a02a22',sw:['#17191b','#a02a22','#2a2d30']},
 flames:{name:'Hot rod flames',sub:'fire from the nose back',c:'#15161a',ink:'#ff9a1f',art:'flames',sw:['#ffd23a','#ef5a12','#15161a']},
 glory:{name:'Old Glory',sub:'stars up front, stripes behind',c:'#1f2d57',ink:'#f2efe6',gi:'#1b2750',art:'glory',sw:['#b32a30','#f2efe6','#1f2d57']},
 snake:{name:'Viper',sub:'scales, fangs and a cold eye',c:'#51662f',ink:'#e9d56a',art:'snake',sw:['#51662f','#25331a','#e9d56a']},
 dirt:{name:'Red dirt',sub:'a year of laterite dust',c:'#585238',ink:'#26241a',dust:1,sw:['#585238','#8c5a38','#26241a']}};
// ---------- painting: four strips on one square picture: left side, right side, top, belly ----------
const h2=(x,y)=>{let n=(x*374761393+y*668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return (h2(i,j)*(1-f)+h2(i+1,j)*f)*(1-g)+(h2(i,j+1)*(1-f)+h2(i+1,j+1)*f)*g};
const rgb=c=>{c=c.replace('#','');if(c.length===3)c=c.replace(/./g,'$&$&');const n=parseInt(c,16);return [n>>16,n>>8&255,n&255]};
const FONT='"Saira Stencil One","Stardos Stencil",Impact,"Arial Narrow",sans-serif';
function paint(type,look,size){const t=TYPES[type],k=SKINS[look.skin]||SKINS.green,L=plan(t),huey=type==='huey',cv=document.createElement('canvas');cv.width=cv.height=size;const c=cv.getContext('2d'),q=size/W;
 // 1. base coat and pattern, worked out per pixel at quarter size: s runs over the roof and down each side, so the pattern meets at the edges
 const n=512,im=new ImageData(n,n),d=im.data,f=W/n,base=rgb(k.c),cam=(k.camo||[]).map(rgb),bel=k.belly&&rgb(k.belly),dust=[139,88,54];
 for(let j=0;j<n;j++){const py=(j+.5)*f,st=py<L.yr?0:py<L.yt?1:py<L.yb?2:3;for(let i=0;i<n;i++){const px=(i+.5)*f,z=st===0?t.z1-px/L.S:t.z0+px/L.S;let y=0,s;
   if(st<2){y=Y1-(py-(st?L.yr:L.yl))/L.S;s=(st?-1:1)*(1.1+(0.7-y))}else s=X1-(py-(st===2?L.yt:L.yb))/L.S;if(st===3)s+=9;
   let C=base,m=1;const S=s+40,Z=z+40;
   if(k.camo){const a=vn(Z*.55,S*.7)*.7+vn(Z*1.7,S*1.9)*.3,b=vn(Z*.5+31,S*.62+17)*.7+vn(Z*1.6+9,S*1.7)*.3;C=a>.56?cam[2]:b>.5?cam[1]:cam[0];if(bel&&(st===3||st<2&&y<-1.02+vn(Z*1.3,3)*.25))C=bel}
   if(k.tiger){const w=Z*.35+vn(Z*.5,S*1.1)*1.5,a=Math.abs(((S*2.1+w*1.2)%1+1)%1-.5)*2,b=vn(Z*.8,S*2.6);C=a>.62&&b>.36?[20,22,15]:b<.3?[122,108,69]:base}
   if(k.art==='snake'){const u=Z*4.4,v=S*4.4,r=Math.floor(v),o=(r&1)*.5,fx=(u+o)%1-.5,fy=v-r-.5,e=Math.abs(fx)+Math.abs(fy)*.8;m=e>.46?.55:1.12-e*.5;if(vn(Z*.9,S*1.4)>.6)C=[37,51,26];if(st===3||st<2&&y<-.95)C=[186,176,120]}
   m*=.93+vn(Z*6,S*6)*.09+vn(Z*24,S*24)*.05; // sun-bleached unevenness
   let dk=(k.dust?.85:.3)*Math.max(0,Math.min(1,(st===3?.8:st<2?(-.35-y)*.95:0)+(vn(Z*1.4,S*3)-.55)*(k.dust?1.3:.5)));if(k.dust&&st===2)dk=Math.max(dk,.35*vn(Z*2,S*2));
   const o=(j*n+i)*4;for(let e=0;e<3;e++)d[o+e]=(C[e]*m)*(1-dk)+dust[e]*dk;d[o+3]=255}}
 const sm=document.createElement('canvas');sm.width=sm.height=n;sm.getContext('2d').putImageData(im,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(sm,0,0,size,size);
 // 2. each strip in metres: x = distance from the left edge of the strip, y = down
 const strip=(y0,h,fn)=>{c.save();c.beginPath();c.rect(0,y0*q,size,h*q);c.clip();c.setTransform(L.S*q,0,0,L.S*q,0,y0*q);fn();c.restore()};
 const len=t.z1-t.z0,poly=(P,cl)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(cl!==false)c.closePath()};
 const glass=(P,sx,sy,ex,ey)=>{poly(P);const g=c.createLinearGradient(sx,sy,ex,ey);g.addColorStop(0,'#8fa3a8');g.addColorStop(.35,'#3c4a4e');g.addColorStop(1,'#12181a');c.fillStyle=g;c.fill();c.strokeStyle='#14160f';c.lineWidth=.045;c.lineJoin='round';c.stroke();c.save();c.clip();c.fillStyle='rgba(235,245,245,.2)';const w=(ex-sx||1);c.beginPath();c.moveTo(sx+w*.2,-2);c.lineTo(sx+w*.42,-2);c.lineTo(sx+w*.1,4);c.lineTo(sx-w*.12,4);c.fill();c.restore()};
 const text=(s,x,y,h,col,al,maxW)=>{c.save();c.translate(x,y);c.scale(.01,.01);c.font=`${h*100}px ${FONT}`;c.textAlign=al||'center';c.textBaseline='middle';c.fillStyle=col;const w=c.measureText(s).width;if(maxW&&w>maxW*100)c.scale(maxW*100/w,1);c.fillText(s,0,0);c.restore()};
 const sect=(S,z)=>{for(let i=0;i<S.length-1;i++)if(z<=S[i][0]&&z>=S[i+1][0]){const u=(S[i][0]-z)/(S[i][0]-S[i+1][0]);return S[i].map((v,e)=>v+(S[i+1][e]-v)*u)}return S[S.length-1]};
 const side=r=>{ // r: right side, where the nose is on the right
  const X=z=>r?z-t.z0:t.z1-z,Y=y=>Y1-y,sg=r?-1:1,pt=(z,y)=>[X(z),Y(y)];
  // artwork below the panel lines, so it looks painted on
  if(k.art==='glory'){for(let i=0;i<13;i++){c.fillStyle=i%2?'#ece8dc':'#a5282d';const y=1.1-i*.2;c.fillRect(Math.min(X(.2),X(-9.1)),Y(y),9.3,.2)}c.fillStyle='#f2efe6';for(let i=0;i<9;i++)for(let j=0;j<5;j++)star(X(3.5-i*.4-(j%2)*.2),Y(.35-j*.36),.1)}
  if(k.art==='flames')flames(X,Y,sg);
  if(k.art==='cav'){c.fillStyle='#e2bb33';poly([pt(-6.25,1.5),pt(-6.95,1.5),pt(-7.05,-1),pt(-6.35,-1)]);c.fill();c.fillRect(Math.min(X(9),X(3.05)),0,Math.abs(X(9)-X(3.05)),4)}
  if(k.art==='shark')shark(X,Y);
  // panel lines and rivets
  c.strokeStyle='rgba(0,0,0,.33)';c.lineWidth=.018;for(const z of huey?[2.75,1.55,-1.3,-2.2,-3.2,-4.4,-5.7,-6.9,-7.8]:[3.6,2.6,.2,-1.1,-2.2,-3.3,-4.5,-5.8,-7]){const s=sect(t.hull,z);c.beginPath();c.moveTo(X(z),Y(s[1]+s[2]));c.lineTo(X(z),Y(s[1]-s[2]));c.stroke()}
  c.beginPath();c.moveTo(...pt(3.2,-.95));c.lineTo(...pt(-1.4,-.95));c.stroke();c.strokeRect(Math.min(X(.9),X(-.3)),Y(huey?1.12:.98),1.2,.38);c.strokeRect(Math.min(X(-.5),X(-1.8)),Y(huey?1.1:.95),1.3,.42);
  c.fillStyle='rgba(0,0,0,.45)';for(let i=0;i<6;i++)c.fillRect(X(-.6-i*.18)-.05,Y(huey?1.02:.88),.1,.26); // engine louvres
  c.fillStyle='rgba(0,0,0,.28)';for(let z=-1.6;z>-8;z-=.16){const s=sect(t.hull,z);c.fillRect(X(z),Y(s[1]+s[2]*.45),.022,.022);c.fillRect(X(z),Y(s[1]-s[2]*.45),.022,.022)}
  if(huey){glass([pt(3.0,-.12),pt(2.36,.42),pt(2.28,-.12)],X(3),Y(.5),X(2.2),Y(-.3)); // windscreen seen from the side
   c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=.03;c.strokeRect(Math.min(X(2.2),X(1.32)),Y(.5),.88,1.72);glass([pt(2.14,.44),pt(1.4,.46),pt(1.4,-.2),pt(2.14,-.2)],X(2.1),Y(.45),X(1.4),Y(-.25)); // cockpit door
   poly([pt(1.18,.48),pt(-1.0,.48),pt(-1.0,-1.1),pt(1.18,-1.1)]);c.fillStyle='#0b0d0c';c.fill();c.strokeStyle='#1c1e16';c.lineWidth=.05;c.stroke(); // open cabin door: dark inside, seats and a gunner's place
   c.fillStyle='#3a3629';c.fillRect(Math.min(X(-.35),X(-.95)),Y(-.35),.6,.7);c.fillStyle='#24261f';c.fillRect(Math.min(X(1.1),X(.55)),Y(.1),.55,1.1);c.fillStyle='#4b4d38';c.fillRect(Math.min(X(1.12),X(-.96)),Y(-1.0),2.08,.09);
   if(k.art!=='shark'&&k.art!=='snake')glass([pt(3.2,-.72),pt(2.75,-.62),pt(2.78,-1.0),pt(3.1,-1.02)],X(3.2),Y(-.6),X(2.8),Y(-1.0))}
  else{glass([pt(3.12,.14),pt(2.45,.56),pt(1.86,.8),pt(1.86,.14)],X(3.1),Y(.8),X(1.8),Y(0));glass([pt(1.78,.84),pt(1.2,1.03),pt(.5,1.08),pt(.12,1.0),pt(.12,.16),pt(1.78,.14)],X(1.7),Y(1.1),X(.2),Y(0))}
  // letters
  const gz=huey?-4.02:-4.05,gy=.13;text(k.gear||t.gear,X(gz),Y(gy),.25,k.gi||k.ink,'center',2.55);text(t.serial,X(-8.28),Y(1.02),.17,k.art==='glory'?'#f2efe6':k.ink,'center',.62);
  if(look.name)text(look.name,X(huey?1.77:1.0),Y(huey?-1.06:-.3),huey?.2:.26,k.art==='flames'?'#fff3c4':k.ink,'center',huey?.8:1.7);
  c.fillStyle='#d9b32c';c.save();c.translate(X(-7.35),Y(.44));c.rotate(-.1*sg);c.fillRect(-.09,-.2,.18,.4);c.restore();text('DANGER',X(-6.75),Y(.4),.11,'#b3261c');
  if(k.art==='cav')sabres(X(huey?1.77:-.9),Y(huey?-.65:-.3),huey?.42:.4);
  if(k.art==='aces')card(X(huey?1.77:-.75),Y(huey?-.72:-.38),huey?.46:.5);
  if(k.art==='snake')snake(X,Y);
  // weathering: exhaust soot, streaks, scuffs
  const g=c.createLinearGradient(X(-2.6),0,X(-6.6),0);g.addColorStop(0,'rgba(8,8,8,.5)');g.addColorStop(1,'rgba(8,8,8,0)');c.fillStyle=g;c.beginPath();c.ellipse(X(-4.3),Y(.72),2.3,.3,0,0,7);c.fill();
  for(let i=0;i<70;i++){const z=3-h2(i,5)*9,s=sect(t.hull,z),y=s[1]+s[2]*(h2(i,8)*1.5-.6),l=.08+h2(i,11)*.4;c.fillStyle=`rgba(${i%3?'20,16,10':'150,120,90'},${.08+h2(i,2)*.14})`;c.fillRect(X(z),Y(y),.012+h2(i,3)*.02,l)}
  for(let i=0;i<60;i++){c.fillStyle=`rgba(150,152,140,${.2+h2(i,21)*.35})`;const z=3.4-h2(i,22)*5;c.fillRect(X(z),Y(-.5-h2(i,23)*.8),.012+h2(i,24)*.05,.01+h2(i,25)*.02)}};
 const star=(x,y,r)=>{c.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,R=i%2?r*.4:r;c.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}c.closePath();c.fill()};
 const lip=huey?{z:3.62,y:-.78,l:1.75,h:.42}:{z:4.38,y:-.72,l:2.0,h:.36}; // the jaw line both faces use
 function shark(X,Y){const {z,y,l,h}=lip,B=(a,u)=>[X(z-l*u),Y(y+a)],up=u=>.18*Math.sin(u*PI)*1+.16*u,lo=u=>up(u)-h*1.35*Math.sin(Math.min(1,u*1.05+.12)*PI*.93)-.04;
  const jaw=g=>{c.beginPath();c.moveTo(X(z+.3),Y(y+up(0)+g));for(let u=0;u<=1.001;u+=.05)c.lineTo(...B(up(u)+g*(1-u*.6),u));for(let u=1;u>=0;u-=.05)c.lineTo(...B(lo(u)-g*(1-u*.6),u));c.lineTo(X(z+.3),Y(y+lo(0)-g));c.closePath()};
  jaw(.075);c.fillStyle='#0e0f0c';c.fill();jaw(.035);c.fillStyle='#c4271b';c.fill();jaw(-.03);c.fillStyle='#4a0d0a';c.fill();c.save();jaw(.0);c.clip();c.fillStyle='#f4f0e2';const N=11;for(let i=-1;i<N;i++){const a=i/N,b=(i+1)/N,m=(a+b)/2;poly([B(up(Math.max(0,a))+.02,a),B(up(Math.max(0,b))+.02,b),B(up(Math.max(0,m))-.2*(1-m*.45),m)]);c.fill();poly([B(lo(Math.max(0,a))-.02,a),B(lo(Math.max(0,b))-.02,b),B(lo(Math.max(0,m))+.16*(1-m*.45),m)]);c.fill()}c.restore();
  eye(X,Y,huey?2.98:3.55,huey?-.36:-.2,'#f4f0e2','#c4271b')}
 function eye(X,Y,z,y,w,p,slit){const e=huey?1:.85,s=X(z)-X(z-1)>0?-1:1;c.save();c.translate(X(z),Y(y));c.scale(s*e,e);c.beginPath();c.moveTo(-.2,.03);c.quadraticCurveTo(.02,-.2,.24,-.1);c.quadraticCurveTo(.16,.12,-.2,.03);c.fillStyle=w;c.fill();c.lineWidth=.045;c.strokeStyle='#0e0f0c';c.stroke();c.beginPath();c.arc(.06,-.05,.07,0,7);c.fillStyle=p;c.fill();c.beginPath();slit?c.ellipse(.06,-.05,.018,.07,0,0,7):c.arc(.06,-.05,.032,0,7);c.fillStyle='#000';c.fill();c.beginPath();c.moveTo(-.24,-.08);c.lineTo(.26,-.24);c.lineWidth=.06;c.stroke();c.restore()}
 function snake(X,Y){const {z,y,l}=lip,B=(a,u)=>[X(z-l*u),Y(y+a)];c.beginPath();c.moveTo(X(z+.2),Y(y));c.quadraticCurveTo(...B(-.12,.45),...B(.2,1.05));c.quadraticCurveTo(...B(-.42,.5),X(z+.2),Y(y-.2));c.closePath();c.fillStyle='#3a0d10';c.fill();c.strokeStyle='#10130b';c.lineWidth=.05;c.stroke();c.fillStyle='#f4f0e2';for(const [u,q2] of[[.12,.34],[.3,.27],[.55,.12],[.68,.1]]){poly([B(-.03,u),B(-.03,u+.09),B(-.03-q2,u+.07)]);c.fill()}
  eye(X,Y,huey?2.95:3.5,huey?-.34:-.22,'#e9d56a','#d8a516',1);c.strokeStyle='#e9d56a';c.lineWidth=.07;c.beginPath();c.moveTo(...B(.5,1.0));c.bezierCurveTo(...B(.1,1.5),...B(1.0,2.2),...B(.6,3.2));c.stroke()}
 function flames(X,Y,sg){const nose=t.z1;for(const [g,a,b] of[[1,'#c8260e','#f0500f'],[.8,'#f0500f','#ff9a1f'],[.55,'#ffb52a','#ffe25a']]){const G=c.createLinearGradient(X(nose),0,X(nose-6.5),0);G.addColorStop(0,b);G.addColorStop(1,a);c.fillStyle=G;c.beginPath();c.moveTo(X(nose+1),Y(-1.6));c.lineTo(X(nose+1),Y(.9));const n=6,top=huey?.62:.75,bot=-1.35;let y=top;c.lineTo(X(nose-1.2*g),Y(y));for(let i=0;i<n;i++){const y1=top+(bot-top)*(i+1)/n,m=(y+y1)/2,l=(2.6+h2(i,77)*3.6)*g+.4,r=(1.0+h2(i,78)*.5)*g;c.bezierCurveTo(X(nose-l*.45),Y(y+.1),X(nose-l*.7),Y(m-.16),X(nose-l),Y(m+.12));c.bezierCurveTo(X(nose-l*.62),Y(m-.22),X(nose-l*.4),Y(y1),X(nose-r),Y(y1));y=y1}c.lineTo(X(nose-1),Y(-1.6));c.closePath();c.fill()}c.lineWidth=.03}
 function sabres(x,y,r){for(const s of[-1,1]){c.save();c.translate(x,y);c.scale(s,1);c.rotate(-.72);c.strokeStyle='#15170f';c.lineWidth=.12;for(let i=0;i<2;i++){c.beginPath();c.moveTo(-r,.0);c.quadraticCurveTo(0,.16,r,-.06);c.stroke();c.strokeStyle='#e8c33a';c.lineWidth=.06}c.lineWidth=.035;c.beginPath();c.arc(-r*.82,.07,.08,0,7);c.stroke();c.restore()}}
 const spade=(x,y,r)=>{c.beginPath();c.moveTo(x,y-r);c.bezierCurveTo(x+r*.3,y-r*.5,x+r*.95,y-r*.15,x+r*.8,y+r*.35);c.bezierCurveTo(x+r*.65,y+r*.72,x+r*.2,y+r*.6,x+r*.08,y+r*.35);c.lineTo(x+r*.3,y+r);c.lineTo(x-r*.3,y+r);c.lineTo(x-r*.08,y+r*.35);c.bezierCurveTo(x-r*.2,y+r*.6,x-r*.65,y+r*.72,x-r*.8,y+r*.35);c.bezierCurveTo(x-r*.95,y-r*.15,x-r*.3,y-r*.5,x,y-r);c.fill()};
 function card(x,y,h){c.save();c.translate(x,y);c.rotate(-.09);const w=h*.7;c.fillStyle='rgba(0,0,0,.5)';c.fillRect(-w/2+.02,-h/2+.02,w,h);c.fillStyle='#ece7d6';c.fillRect(-w/2,-h/2,w,h);c.fillStyle='#101010';spade(0,.01,h*.27);text('A',-w*.36,-h*.38,h*.2,'#101010');c.rotate(PI);text('A',-w*.36,-h*.38,h*.2,'#101010');c.restore()}
 strip(L.yl,L.hs,()=>side(false));strip(L.yr,L.hs,()=>side(true));
 strip(L.yt,L.ht,()=>{const X=z=>z-t.z0,Y=x=>X1-x;
  if(k.art==='glory'){for(let i=0;i<13;i++){c.fillStyle=i%2?'#ece8dc':'#a5282d';c.fillRect(0,i*.205,X(.2),.205)}c.fillStyle='#f2efe6';for(let i=0;i<9;i++)for(let j=0;j<6;j++)star(X(3.5-i*.4-(j%2)*.2),.3+j*.42,.1)}
  if(k.art==='flames'){for(const [g,a] of[[1,'#d8380e'],[.78,'#f98a1a'],[.5,'#ffd94a']]){c.fillStyle=a;c.beginPath();c.moveTo(len+1,-1);for(let i=0;i<7;i++){const y=i*.4-.1,l=(2.2+h2(i,55)*2.4)*g;c.lineTo(X(t.z1-.9*g),y);c.quadraticCurveTo(X(t.z1-l*.6),y+.02,X(t.z1-l),y+.2);c.quadraticCurveTo(X(t.z1-l*.6),y+.2,X(t.z1-.9*g),y+.4)}c.lineTo(len+1,4);c.fill()}}
  if(k.art==='cav'){c.fillStyle='#e2bb33';c.fillRect(X(3.05),0,3,3);c.fillRect(X(-7.0),0,.7,3)}
  if(k.art==='shark'||k.art==='aces'){c.fillStyle='rgba(18,19,16,.9)';poly([[X(t.z1),Y(.55)],[X(huey?3.0:3.35),Y(huey?.8:.35)],[X(huey?3.0:3.35),Y(huey?-.8:-.35)],[X(t.z1),Y(-.55)]]);c.fill()} // anti-glare panel
  if(huey){for(const s of[-1,1])glass([[X(3.08),Y(s*.05)],[X(3.0),Y(s*.86)],[X(2.32),Y(s*1.0)],[X(2.28),Y(s*.05)]],X(3.1),Y(s),X(2.2),Y(0));for(const s of[-1,1]){poly([[X(2.05),Y(s*.22)],[X(2.05),Y(s*.92)],[X(1.45),Y(s*.92)],[X(1.45),Y(s*.22)]]);c.fillStyle='#2f5a45';c.fill();c.strokeStyle='#15170f';c.lineWidth=.04;c.stroke()}}
  else{glass([[X(3.2),Y(.17)],[X(2.5),Y(.4)],[X(1.86),Y(.42)],[X(1.86),Y(-.42)],[X(2.5),Y(-.4)],[X(3.2),Y(-.17)]],X(3.2),Y(.4),X(1.9),Y(-.4));glass([[X(1.78),Y(.42)],[X(.1),Y(.42)],[X(.1),Y(-.42)],[X(1.78),Y(-.42)]],X(1.8),Y(.4),X(.1),Y(-.4))}
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.02;for(const z of[.9,-.3,-1.3,-2.4]){c.beginPath();c.moveTo(X(z),Y(.8));c.lineTo(X(z),Y(-.8));c.stroke()}
  c.fillStyle='#0c0d0b';c.fillRect(X(.95),Y(.42),.22,.84);const g=c.createLinearGradient(X(-2.6),0,X(-7),0);g.addColorStop(0,'rgba(6,6,6,.75)');g.addColorStop(1,'rgba(6,6,6,0)');c.fillStyle=g;c.fillRect(X(-7),Y(.5),4.4,1);
  c.fillStyle='rgba(12,13,11,.5)';for(const s of[-1,1])c.fillRect(X(1.2),Y(s*.95)-.17,.0,.34)});
 strip(L.yb,L.ht,()=>{const X=z=>z-t.z0,Y=x=>X1-x;if(k.art==='cav'){c.fillStyle='#e2bb33';c.fillRect(X(3.05),0,3,3)}if(k.art==='flames'){c.fillStyle='#ef5a12';c.fillRect(X(t.z1-1.6),0,3,3)}if(k.art==='shark'){c.fillStyle='#7d1a13';c.fillRect(X(lip.z-lip.l*.55),Y(.5),3,1);c.fillStyle='#434a30';c.fillRect(X(lip.z-lip.l*.4),Y(.4),2,.8)}
  c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.02;for(let z=3;z>-8;z-=1.1){c.beginPath();c.moveTo(X(z),0);c.lineTo(X(z),3);c.stroke()}c.fillStyle='rgba(10,9,7,.3)';for(let i=0;i<26;i++)c.fillRect(X(2-h2(i,41)*6),Y(h2(i,42)*2-1),.3+h2(i,43)*1.6,.02+h2(i,44)*.05)});
 return cv}
const texC=new Map(); // the last few painted pictures: a fresh coat takes a moment
function tex(type,look){const size=A.sel&&A.sel.q==='low'?1024:2048,id=[type,look.skin,look.name||'',size].join('|');let x=texC.get(id);if(x){texC.delete(id);texC.set(id,x);return x}
 x=new T.CanvasTexture(paint(type,look,size));x.anisotropy=4;texC.set(id,x);if(texC.size>5){const [o,y]=texC.entries().next().value;if(!y.uses){texC.delete(o);y.dispose()}}return x}
const discMat=()=>H._dm||(H._dm=new T.MeshBasicMaterial({color:0x2a2b26,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false}));
const okName=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9 '!\-&.]/g,'').slice(0,14);
const clean=l=>({skin:l&&SKINS[l.skin]?l.skin:'green',name:okName(l&&l.name)});
const DEF={huey:{skin:'shark',name:''},cobra:{skin:'jungle',name:''}};
let saved=null;const all=()=>{if(saved)return saved;saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}return saved};
const H=A.HELI={TYPES,SKINS,paint,clean,
 get:t=>clean(all()[t]||DEF[t]),set(t,l){all()[t]=clean(l);try{localStorage.setItem(KEY,JSON.stringify(saved))}catch(e){}if(H.onSet)H.onSet(t)},
 // g: put it anywhere. rotor, tail: spin them. tur: the Cobra's nose turret. inside(true) shows the cockpit and hides the hull
 build(type,look,opt){const t=TYPES[type],G=geos(type),g=new T.Group(),vc=opt&&opt.plain?new T.MeshLambertMaterial({color:0xffffff,vertexColors:true}):A.mat(0xffffff,{vc:1,tank:1});let x=tex(type,clean(look));x.uses=(x.uses||0)+1;
  const glow=A.night&&A.night()?.06:.34,m=new T.MeshLambertMaterial({map:x,emissive:0xffffff,emissiveMap:x,emissiveIntensity:glow}),cm=new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,emissive:0x1d1f1a,emissiveIntensity:glow*3}),hull=new T.Mesh(G.hull,m),parts=new T.Mesh(G.parts,vc),cock=new T.Mesh(G.cock,cm),rotor=new T.Group(),tail=new T.Group();const out=[hull,parts];
  rotor.position.y=t.rotorY;tail.position.set(...t.tailR);const bl=new T.Mesh(G.rotor,vc),tb=new T.Mesh(G.tail,vc),dm=opt&&opt.plain?discMat():discMat(),disc=new T.Mesh(G.disc,dm),td=new T.Mesh(G.tdisc,dm);rotor.add(bl,disc);tail.add(tb,td);disc.visible=td.visible=false;cock.visible=false;
  g.add(hull,parts,cock,rotor,tail);let tur=null;if(G.tur){tur=new T.Mesh(G.tur,vc);tur.rotation.order='YXZ';tur.position.set(0,-1.1,3.35);g.add(tur);out.push(tur)}for(const o of[hull,parts,bl])o.castShadow=true;
  const h={type,g,hull,parts,rotor,tail,tur,disc,td,blades:bl,tblades:tb,cock,skid:t.skid,
   inside(on){for(const o of out)o.visible=!on;cock.visible=on;tail.visible=!on},
   spin(a,rpm){rotor.rotation.y=a;tail.rotation.x=a*4.9;const f=rpm>.55;disc.visible=td.visible=f;tb.visible=!f;bl.visible=true},
   paint(l){x.uses--;x=tex(type,clean(l));x.uses=(x.uses||0)+1;m.map=m.emissiveMap=x;m.needsUpdate=true},
   dispose(){if(g.parent)g.parent.remove(g);x.uses--;m.dispose();cm.dispose()}};return h}};
// ---------- the paint shop ----------
const CSS=`.hp-root{position:absolute;inset:0;display:flex;flex-direction:column;background:#23241a;color:#e6dcbf;font:14px/1.3 "Trebuchet MS",Arial,sans-serif;touch-action:manipulation}
.hp-top{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 8px;border-bottom:1px solid #3e3e2c;background:#1b1c14}.hp-top h2{font-size:15px;margin:0 6px 0 0;text-transform:uppercase;letter-spacing:.06em;color:#d8c795}
.hp-b{background:#39392a;color:#e6dcbf;border:1px solid #57543b;border-radius:3px;padding:8px 12px;font:inherit;cursor:pointer;min-height:38px}.hp-b.on{border-color:#d8c27e;background:#4d482c}.hp-b.pri{background:#6b5d2e;border-color:#d8c27e;font-weight:700}.hp-b:focus-visible{outline:2px solid #f3dc92;outline-offset:1px}
.hp-sp{flex:1}.hp-body{flex:1;display:flex;min-height:0}.hp-pre{flex:1 1 60%;position:relative;min-width:0;background:linear-gradient(#5d6a6b,#2c2f27)}.hp-pre canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
.hp-cap{position:absolute;left:10px;bottom:8px;font-weight:700;font-size:16px;text-shadow:0 1px 2px #000;pointer-events:none}.hp-pan{flex:0 0 min(360px,42%);overflow-y:auto;padding:8px;border-left:1px solid #3e3e2c}
.hp-l{display:grid;gap:5px}.hp-l .hp-b{display:flex;gap:9px;align-items:center;text-align:left;padding:5px 8px}.hp-sw{display:flex;flex:0 0 34px;height:24px;border:1px solid #111}.hp-sw i{flex:1}.hp-l small{display:block;color:#bdb393;font-size:12px}
.hp-n{display:block;margin:10px 0 4px;font-size:13px;color:#cbbf98}.hp-n input{display:block;box-sizing:border-box;width:100%;margin-top:4px;background:#191a12;color:#f1e6c6;border:1px solid #5a573c;border-radius:3px;padding:9px;font:inherit;text-transform:uppercase}
@media(max-width:640px) and (orientation:portrait){.hp-body{flex-direction:column}.hp-pre{flex:0 0 42%}.hp-pan{flex:1;border-left:0}}`;
H.menu=function(root,opt){opt=opt||{};const el=(t,c,x,p)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.appendChild(e);return e};if(!document.getElementById('hp-css')){const s=el('style',null,CSS,document.head);s.id='hp-css'}
 root.innerHTML='';const R=el('div','hp-root',null,root),top=el('div','hp-top',null,R);el('h2',null,'Helicopter paint',top);let cur=TYPES[opt.type]?opt.type:'huey',closed=false;const draft={huey:H.get('huey'),cobra:H.get('cobra')},tb={};
 for(const k in TYPES){tb[k]=el('button','hp-b',TYPES[k].name,top);tb[k].onclick=()=>{cur=k;show(1)}}el('span','hp-sp',null,top);const back=el('button','hp-b','Back',top),save=el('button','hp-b pri','Save',top);
 const body=el('div','hp-body',null,R),pre=el('div','hp-pre',null,body),cv=el('canvas',null,null,pre),cap=el('div','hp-cap','',pre),pan=el('div','hp-pan',null,body),list=el('div','hp-l',null,pan),sb={};
 for(const k in SKINS){const s=SKINS[k],b=sb[k]=el('button','hp-b',null,list),w=el('span','hp-sw',null,b);for(const c of s.sw)el('i',null,null,w).style.background=c;const q=el('span',null,null,b);el('b',null,s.name,q);el('small',null,s.sub,q);b.onclick=()=>{draft[cur].skin=k;show(2)}}
 const lab=el('label','hp-n','Name on the nose (up to 14 letters)',pan),inp=el('input',null,null,lab);inp.maxLength=14;inp.placeholder='none';let nt=0;inp.oninput=()=>{draft[cur].name=okName(inp.value);clearTimeout(nt);nt=setTimeout(()=>{if(!closed)show(3)},350)};inp.onkeydown=e=>e.stopPropagation();
 let rn=null,sc,cam,m=null,ang=2.35,tilt=.16,raf=0,last=0,drag=null;try{rn=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rn.setPixelRatio(Math.min(devicePixelRatio||1,2));sc=new T.Scene();sc.add(new T.HemisphereLight(0xe4ebee,0x6a6450,.85));const d=new T.DirectionalLight(0xfff4dd,.75);d.position.set(-.5,1,.65);sc.add(d);
  const f=new T.Mesh(new T.CircleGeometry(9,40).rotateX(-PI/2),new T.MeshLambertMaterial({color:0x4d4a38}));f.position.y=-1.87;sc.add(f);cam=new T.PerspectiveCamera(30,1,.3,100)}catch(e){rn=null}
 function show(w){for(const k in tb)tb[k].classList.toggle('on',k===cur);for(const k in sb){sb[k].classList.toggle('on',draft[cur].skin===k);sb[k].setAttribute('aria-pressed',draft[cur].skin===k)}if(w===1)inp.value=draft[cur].name;cap.textContent=TYPES[cur].name+' · '+SKINS[draft[cur].skin].name;if(!rn)return;if(w===1||!m){if(m)m.dispose();m=H.build(cur,draft[cur],{plain:1});sc.add(m.g)}else m.paint(draft[cur])}
 function loop(ts){if(closed||!rn)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,last?(ts-last)/1000:0);last=ts;frame(dt)}
 function frame(dt){const w=pre.clientWidth||300,h=pre.clientHeight||200;if(cv._w!==w||cv._h!==h){cv._w=w;cv._h=h;rn.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}if(!drag)ang+=dt*.25;const D=Math.max(19,27/Math.min(1.5,w/h));cam.position.set(Math.sin(ang)*Math.cos(tilt)*D,Math.sin(tilt)*D+.4,Math.cos(ang)*Math.cos(tilt)*D-2.4);cam.lookAt(0,.1,-2.4);if(m)m.spin(ts0+=dt*2,0);rn.render(sc,cam)}let ts0=.6;
 cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,a:ang,t:tilt};try{cv.setPointerCapture(e.pointerId)}catch(_){}});cv.addEventListener('pointermove',e=>{if(drag){ang=drag.a-(e.clientX-drag.x)*.01;tilt=Math.max(-.05,Math.min(1.3,drag.t+(e.clientY-drag.y)*.006))}});const up=()=>{drag=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 function close(){if(closed)return;closed=true;clearTimeout(nt);cancelAnimationFrame(raf);if(m)m.dispose();if(rn){for(const x of texC.values())if(!x.uses)x.dispose();rn.dispose();if(rn.forceContextLoss)rn.forceContextLoss()}root.innerHTML='';if(opt.onClose)opt.onClose()}
 back.onclick=close;save.onclick=()=>{for(const k in draft)H.set(k,draft[k]);close()};show(1);if(rn&&!opt.still)raf=requestAnimationFrame(loop);return {close,save:()=>save.onclick(),_frame:(a,t)=>{if(a!=null)ang=a;if(t!=null)tilt=t;frame(0)},_pick:(k,s,n)=>{cur=k;draft[k].skin=s;if(n!=null)draft[k].name=okName(n);show(1)}}};
// a door from the tank paint shop to this one
if(A.custom&&A.custom.menu&&!HEAD){const m0=A.custom.menu;A.custom.menu=function(root,opt){const r=m0.call(this,root,opt),t=root.querySelector('.cz-top');if(t){const b=document.createElement('button');b.className='cz-btn';b.textContent='Helicopters';b.style.borderColor='#d8c27e';t.insertBefore(b,t.children[1]||null);b.onclick=()=>{r.close&&r.save&&0;const on=opt&&opt.onClose;const o2=opt;if(o2)o2.onClose=null;r.close();if(o2)o2.onClose=on;H.menu(root,{onClose:on})}}return r}}
})(window.AH);
