// M26 Pershing (T26E3), the American heavy tank of 1945. Own model, measured from the photographs, cutaway and data tables of the US Army's own manual
// TM 9-735 "Heavy Tank T26E3", January 1945 (public domain); sizes in metres, sources in build/pershing/NOTES.md. The tank's right side is -x. Load after models.js (A.TK) and units.js (A.botRoster).
(function(A){
const T=THREE,H=Math.PI/2,V=window.VEH;
// Not on the Armor Hub: health, damage and reload are our own choice, between the Jumbo 76 and the Tiger. Real: sizes, gun, shell speed, 70 rounds, 46 degree front, gun travel +20/-10.
// tur.back: how much further the turret reaches behind its ring than in front (units.js zonesFor, custom.js net)
V.m26={era:'ww2',name:'M26 Pershing',team:'US',cls:'Heavy',tp:5,gun:'90mm M3',speed:24,reload:8,ap:850,apShells:45,heShells:25,hp:{hull:1230,turret:1070,engine:620,track:940},
 res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:853,cal:90,brake:2,
 dim:{L:6.33,W:3.51,H:1.9,tw:0.61},tur:{w:2.1,l:1.84,h:0.74,z:0.55,cast:1,back:0.6},gunL:3.81,col:0x565c37,trav:14,elev:[-10,20,5],sight:'M71'};
const R=window.ROSTERS_BY_ERA.ww2.US;if(R.indexOf('m26')<0)R.splice(R.indexOf('j76')+1,0,'m26');
// computer crews only on the two latest American maps (it first fought in February 1945); the same way as LATE in kingtiger.js. Players can take it anywhere the Jumbo is offered
const LATE=['hurtgen','foy'],br=A.botRoster;
A.botRoster=()=>{const r=br(),k=String(A.mapKey||'').replace('_night','');if(A.era==='vn'||A.axis==='JPN'||(A.allies&&A.allies!=='US')||!r.US||LATE.indexOf(k)<0||r.US.indexOf('m26')>=0||(A.M&&A.M.bots&&A.M.bots.US))return r;return Object.assign({},r,{US:r.US.concat('m26')})};
const K=A.TK;if(!K)return;const {MK,GB,shade,star,scope,lamp,fq,vports,shovel,C}=K,{STEEL,RUB,TRK,DK2,GLASS,LENS}=C,CANVAS=0x6d6a4c;
const lerp=(a,b,t)=>a+(b-a)*t,at=(P,z)=>{for(let i=1;i<P.length;i++)if(z<=P[i][0]){const a=P[i-1],b=P[i];return lerp(a[1],b[1],(z-a[0])/(b[0]-a[0]))}return P[P.length-1][1]};
// ---------- running gear: every wheel where it really is ----------
const WH=[-1.87,-1.15,-.41,.33,1.09,2.02],RET=[-1.59,-.84,-.1,.645,1.385],TX=1.395,SH=.09,IDL=[2.55,.93],SPR=[-2.57,.61]; // SH: thickness of the track
// the track's path: the tight loop round the wheels, idler and sprocket
const PATH=(function(){const p=[],c=(z,y,r)=>{for(let i=0;i<28;i++){const a=i/28*Math.PI*2;p.push([z+Math.cos(a)*r,y+Math.sin(a)*r])}};c(WH[0],.42,.42);c(WH[5],.42,.42);c(IDL[0],IDL[1],.42);c(SPR[0],SPR[1],.39);for(const z of RET)c(z,1.03,.2);
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const s=[];for(const v of q){while(s.length>1&&x(s[s.length-2],s[s.length-1],v)<=1e-5)s.pop();s.push(v)}s.pop();return s};return h(p).concat(h(p.slice().reverse()))})();
function track(b,s,tw){const n=PATH.length,P=[],hw=tw/2,x=s*TX,q=(a,c,d,e)=>P.push(...a,...c,...d,...a,...d,...e),O=PATH,I=O.map((p,i)=>{const a=O[(i+n-1)%n],c=O[(i+1)%n],dz=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dz,dy);return [p[0]-dy/l*SH,p[1]+dz/l*SH]});
 for(let i=0;i<n;i++){const j=(i+1)%n,v=(p,k)=>[x+k*hw,p[1],p[0]];q(v(O[i],-1),v(O[i],1),v(O[j],1),v(O[j],-1));q(v(I[i],1),v(I[i],-1),v(I[j],-1),v(I[j],1));q(v(O[i],1),v(I[i],1),v(I[j],1),v(O[j],1));q(v(I[i],-1),v(O[i],-1),v(O[j],-1),v(I[j],-1))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));b.add(g,TRK);
 // shoes: a grouser bar across every second shoe, end connectors on the outside
 let L=0;const seg=O.map((p,i)=>{const c=O[(i+1)%n],l=Math.hypot(c[0]-p[0],c[1]-p[1]);L+=l;return l}),m=41,st=L/m;let i=0,d=0;
 for(let k=0;k<m;k++){const w=k*st;while(d+seg[i]<w){d+=seg[i];i++}const f=(w-d)/seg[i],a=O[i],c=O[(i+1)%n],z=lerp(a[0],c[0],f),y=lerp(a[1],c[1],f),an=Math.atan2(c[1]-a[1],c[0]-a[0]),oz=Math.sin(an),oy=-Math.cos(an);
  if(y>1.12&&z<1.9&&z>-1.7)continue; // under the fender nobody sees them
  b.box(tw*.98,.035,.085,DK2,x,y+oy*.012,z+oz*.012,-an,0,0);b.quad(.06,.1,STEEL,x+s*(hw+.004),y-oy*.045,z-oz*.045,-an,0,-s*H)}}
const cyl=(b,r,w,n,col,x,y,z,r2)=>b.add(K.cylG(n,r2?r2/r:1),col,x,y,z,0,0,-H*Math.sign(x),r,w,r); // lies across the tank; r2: radius of its outer end
const DISC={};const disc=(b,s,r,n,col,x,y,z)=>b.add(DISC[n]||(DISC[n]=new T.CircleGeometry(1,n)),col,x,y,z,0,s*H,0,r,r,1); // a flat round facing outwards
function wheel(b,s,z,y,r,tw,c){const x=s*TX;cyl(b,r,.17,10,RUB,x-s*.15,y,z);cyl(b,r,.17,16,RUB,x+s*.15,y,z);
 disc(b,s,r*.82,16,c,x+s*.24,y,z);disc(b,s,r*.68,14,shade(c,.6),x+s*.246,y,z);cyl(b,r*.5,.035,12,c,x+s*.252,y,z,r*.42);cyl(b,.075,.08,6,shade(c,.85),x+s*.29,y,z,.05)} // two rubber tyres, dished disc, hub cap
function strip(b,Z,top,bot,x0,x1,col){const m=(x0+x1)/2;b.loft(Z.map(z=>x1-x0<.1?[[x0,top(z),z],[x1,top(z),z],[x1,bot(z),z],[x0,bot(z),z]]:[[x0,top(z),z],[m,top(z),z],[x1,top(z),z],[x1,bot(z),z],[m,bot(z),z],[x0,bot(z),z]]),col,true)}
// ---------- hull ----------
const FT=[[-3.16,.72],[-3.08,.94],[-2.9,1.14],[-2.62,1.3],[-2.2,1.4],[1.6,1.42],[2.35,1.47],[2.62,1.46],[2.84,1.38],[3.03,1.24],[3.16,1.07]],FB=[[-3.16,.70],[-1.67,1.11],[1.49,1.13],[2.75,1.03],[3.16,1.05]];
const sec=(z,w,yt,yb,rc)=>{const r=[[-w,yb,z]];for(let i=0;i<=4;i++){const a=Math.PI-i*H/4;r.push([-w+rc+Math.cos(a)*rc,yt-rc+Math.sin(a)*rc,z])}for(const k of[-.6,-.3,0,.3,.6])r.push([k*w,yt+.015*(1-k*k),z]);for(let i=0;i<=4;i++){const a=H-i*H/4;r.push([w-rc+Math.cos(a)*rc,yt-rc+Math.sin(a)*rc,z])}r.push([w,yb,z],[w*.6,yb,z],[w*.2,yb,z],[-w*.2,yb,z],[-w*.6,yb,z]);return r};
const HW=1.07,TP=1.7;
function hull(h,c,tw){const dk=shade(c,.75),Z=FT.map(p=>p[0]).concat([-1.67,1.49]).sort((a,b)=>a-b),ft=z=>at(FT,z),fb=z=>Math.min(at(FB,z),ft(z)-.01);
 for(const s of[-1,1]){track(h,s,tw);for(const z of WH)wheel(h,s,z,.42,.33,tw,shade(c,.86));wheel(h,s,IDL[0],IDL[1],.33,tw,shade(c,.86));
  for(const z of RET){cyl(h,.17,.12,12,RUB,s*(TX+.14),1.03,z);cyl(h,.11,.14,8,shade(c,.8),s*(TX+.14),1.03,z);h.box(.3,.08,.1,dk,s*1.2,1.0,z)}
  for(const k of[-1,1])cyl(h,.3,.045,16,STEEL,s*TX+k*.17,SPR[1],SPR[0]);for(let i=0;i<13;i++){const a=i/13*Math.PI*2;h.box(.05,.09,.07,STEEL,s*(TX+.17),SPR[1]+Math.sin(a)*.31,SPR[0]+Math.cos(a)*.31,-a+H,0,0)}h.cyl(.13,.46,10,shade(c,.8),s*TX,SPR[1],SPR[0],0,0,H); // 13 teeth
  for(let i=0;i<6;i++){const z=WH[i];h.box(.1,.13,.42,STEEL,s*1.12,.5,z+.17,.35,0,0)}                         // torsion bar arms
  for(const [z,r] of[[1.72,.5],[.86,.4],[-.9,-.4],[-1.6,-.5]])h.cyl(.05,.5,7,STEEL,s*1.13,.82,z,r,0,0);          // shock absorbers on the first and last two wheels
  // fender with its rolled ends and the sand shield along the side, stowage boxes on top
  const a=Math.min(s*HW,s*1.75),e=Math.max(s*HW,s*1.75);strip(h,Z,ft,z=>ft(z)-.03,a,e,c);const p=Math.min(s*1.725,s*1.755),q=Math.max(s*1.725,s*1.755);strip(h,Z,ft,fb,p,q,c);
  for(const [z0,z1] of[[-2.16,-1.0],[-.97,.87],[.9,2.06]]){h.box(.58,.27,z1-z0,c,s*1.375,1.535,(z0+z1)/2);h.box(.6,.025,z1-z0-.02,shade(c,.9),s*1.375,1.68,(z0+z1)/2);
   for(const f of[.2,.8])h.box(.02,.09,.07,STEEL,s*1.672,1.62,lerp(z0,z1,f))}}
 // welded hull: tub, engine room, tail
 K.prism(h,[[1.45,TP],[1.45,.44],[-2.1,.44],[-2.78,.85],[-2.68,1.41],[-2.12,1.66],[-1.95,TP]],HW,c);
 // the cast front: nose, 46 degree upper plate, rounded shoulders
 h.loft([sec(2.96,HW-.12,1.06,.95,.05),sec(2.93,HW-.05,1.11,.9,.07),sec(2.62,HW,1.41,.68,.12),sec(2.36,HW,1.645,.52,.13),sec(2.25,HW,1.69,.47,.12),sec(2.1,HW,TP,.44,.09),sec(1.4,HW,TP,.44,.07)],c);
 // the bulge of the ventilator between the two drivers
 {const m=(z,w,y0,y1)=>{const r=[];for(let i=0;i<=8;i++){const a=Math.PI*(1-i/8);r.push([Math.cos(a)*w,y0+Math.sin(a)*(y1-y0),z])}r.push([w,y0-.15,z],[-w,y0-.15,z]);return r};h.loft([m(2.66,.12,1.33,1.38),m(2.5,.24,1.48,1.56),m(2.36,.3,1.6,1.72),m(2.2,.33,1.67,1.8),m(1.95,.34,TP-.02,1.81),m(1.8,.3,TP-.03,1.74)],c)}
 h.cyl(.13,.05,12,dk,0,1.82,2.05);
 for(const s of[-1,1]){h.add(K.cylG(16,1),shade(c,.88),s*.66,TP+.025,1.98,0,0,0,.34,.05,.24);h.box(.2,.04,.06,STEEL,s*.98,TP+.03,1.98);scope(h,dk,s*.66,TP+.09,2.1);scope(h,dk,s*.36,TP+.06,2.2); // the crew's hatches, their periscopes
  lamp(h,s*.86,1.72,2.36,0);for(const k of[-1,1])for(const [z,l] of[[2.33,.2],[2.47,.26]])h.box(.018,l,.018,STEEL,s*.86+k*.13,1.82-l/2,z);for(const k of[-1,1])h.box(.018,.018,.16,STEEL,s*.86+k*.13,1.82,2.4);h.box(.27,.018,.018,STEEL,s*.86,1.82,2.47); // headlight in its guard
  h.box(.1,.2,.13,STEEL,s*.3,1.19,2.88,-.75,0,0);h.box(.13,.16,.14,STEEL,s*.82,.74,2.72)}        // tow hooks, shackle lugs
 h.ell(dk,-.62,1.36,2.62,.19,.19,.15);h.cyl(.035,.42,7,STEEL,-.62,1.4,2.86,H-.1,0,0);h.cyl(.05,.16,7,STEEL,-.62,1.385,2.72,H-.1,0,0); // bow machine gun, right side
 // engine deck: intake grilles behind the turret, exhaust louvres on the sloping tail
 for(const s of[-1,1]){h.box(.84,.03,.82,dk,s*.5,TP+.012,-1.22);for(let i=0;i<9;i++)h.box(.78,.02,.035,DK2,s*.5,TP+.032,-1.56+i*.085);for(const k of[-.3,.3])h.box(.12,.05,.06,STEEL,s*.5+k,TP+.03,-1.66)
  for(let r=0;r<2;r++){const z=-2.0-.32*r-.12,y=at([[-2.68,1.41],[-2.12,1.66],[-1.95,TP]],z);h.box(.94,.03,.28,dk,s*.52,y+.012,z,r?-.42:-.36,0,0);for(let i=0;i<4;i++)h.box(.88,.02,.03,DK2,s*.52,y+.03+(i-1.5)*.026,z+(i-1.5)*.065,r?-.42:-.36,0,0)}}
 h.box(2.0,.02,.3,shade(c,.92),0,TP+.008,-1.86);h.cyl(.13,.05,12,dk,0,TP+.02,-1.86);
 // tail: twin exhaust, travel lock hanging down, tow cable in a loop, lights, pintle
 h.box(.42,.2,.22,dk,0,1.42,-2.72);for(const s of[-1,1]){h.cyl(.085,.24,10,STEEL,s*.1,1.44,-2.82,H,0,0);h.cyl(.062,.02,10,GLASS,s*.1,1.44,-2.942,H,0,0);h.box(.04,.42,.05,STEEL,s*.24,1.05,-2.83,.1,0,0);
  h.cyl(.06,.1,8,STEEL,s*.88,1.27,-2.76,H,0,0);h.cyl(.045,.02,8,0x7a2520,s*.88,1.27,-2.82,H,0,0);h.box(.24,.02,.14,STEEL,s*.88,1.36,-2.78);h.box(.12,.2,.16,STEEL,s*.62,.83,-2.82)}
 h.cyl(.09,.4,10,STEEL,0,.86,-2.86,0,0,H);h.box(.2,.14,.24,STEEL,0,.78,-2.9);h.box(.1,.1,.12,DK2,0,.78,-3.05);
 for(let i=0;i<18;i++){const a0=i/18*Math.PI*1.7-.35*Math.PI,a1=(i+1)/18*Math.PI*1.7-.35*Math.PI,p=a=>[Math.cos(a)*.66,1.1+Math.sin(a)*.25],[x0,y0]=p(a0),[x1,y1]=p(a1),my=(y0+y1)/2;h.cyl(.02,Math.hypot(x1-x0,y1-y0)+.01,5,STEEL,(x0+x1)/2,my,-2.755-.03+(my-1.1)*.17,0,0,Math.atan2(y1-y0,x1-x0)-H)}
 shovel(h,.98,TP+.03,-.5,.8);h.cyl(.02,2.2,5,STEEL,-1.0,TP+.05,-1.0,H,0,0)} // tools, second cable
// ---------- turret (its own frame: ring centre, hull roof) ----------
// levels: height, half width, reach forward, reach back
const LV=[[0,.93,.9,.86],[.07,.97,.92,.9],[.13,1.0,.915,1.18],[.2,1.03,.9,1.42],[.3,1.05,.87,1.5],[.52,1.045,.8,1.5],[.66,1.01,.74,1.47],[.76,.93,.69,1.4],[.82,.8,.64,1.24],[.855,.55,.52,.95]];
const PN=32,EF=3.3,EB=5,pw=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),2/e); // squarer behind: the broad bustle with its rounded corners
const tp=z=>z<-.4?1-.3*Math.min(1,(-.4-z)/1.1):1;
const outline=(y,w,f,b)=>{const r=[];for(let i=0;i<PN;i++){const a=i/PN*Math.PI*2,e=Math.sin(a)<0?EB:EF,u=pw(Math.cos(a),e),v=pw(Math.sin(a),e),z=v>0?v*f:v*b;r.push([u*w*tp(z)*(u<0&&z<.3?1.03:1),y,z])}return r};
// where the turret wall is at height y and place z, and which way it faces: for everything that hangs on it
const lv=y=>{let i=1;while(i<LV.length-1&&LV[i][0]<y)i++;const a=LV[i-1],b=LV[i],t=(y-a[0])/(b[0]-a[0]);return [1,2,3].map(k=>lerp(a[k],b[k],t))};
const wall=(y,z,s)=>{const [w,f,b]=lv(y),v=Math.min(.999,Math.abs(z)/(z>0?f:b));const e=z>0?EF:EB;return Math.pow(1-Math.pow(v,e),1/e)*w*tp(z)*(s<0&&z<.3?1.03:1)};
const face=(y,z,s)=>s*Math.atan2(wall(y,z+.05,s)-wall(y,z-.05,s),.1);
function turret(t,c,h){const dk=shade(c,.75);t.loft(LV.map(l=>outline(...l)),c);
 t.loft([[.6,.46],[.88,.46],[.915,.43]].map(([y,r])=>{const o=[];for(let i=0;i<20;i++){const a=i/20*Math.PI*2;o.push([-.52+Math.cos(a)*r,y,-.43+Math.sin(a)*r])}return o}),c); // the swelling under the cupola
 t.cyl(.42,.15,20,c,-.52,.965,-.43,0,0,0,.35);t.cyl(.29,.05,18,dk,-.52,1.055,-.43,0,0,0,.24);for(let i=0;i<6;i++){const a=i*Math.PI/3+.5;t.box(.17,.055,.05,GLASS,-.52+Math.sin(a)*.375,.985,-.43+Math.cos(a)*.375,-.42,a,0)}scope(t,dk,-.52,1.09,-.3); // cupola with six glass blocks
 t.add(K.cylG(16,1),shade(c,.88),.38,.86,-.5,0,0,0,.3,.05,.26);for(const k of[-.09,.09])t.box(.03,.04,.3,STEEL,.38+k,.89,-.5);t.cyl(.12,.07,12,dk,.62,.835,-.06);scope(t,dk,.62,.88,-.06); // loader's hatch and periscope
 t.box(.2,.07,.26,dk,-.6,.86,.3);scope(t,dk,-.6,.9,.32);t.cyl(.09,.12,8,dk,-.1,.88,.4);          // gunner's periscope, spotlight socket
 t.cyl(.12,.05,12,dk,.02,.855,-.95);t.cyl(.055,.2,8,STEEL,.02,.94,-1.12);                       // ventilator, foot of the machine gun post
 for(const [x,z,l] of[[-.3,-1.24,1.9],[.42,-1.0,1.9]]){t.cyl(.06,.14,8,STEEL,x,.86,z);t.cyl(.011,l,4,STEEL,x,.9+l/2,z)} // two radios
 for(const [x,z] of[[-.72,.5],[.72,.5],[0,-1.32]]){t.box(.03,.11,.1,STEEL,x,.8,z)}               // lifting eyes
 // bolted upper gun shield across the front
 t.box(1.62,.05,.24,shade(c,.93),0,.79,.62,.35,0,0);for(let i=0;i<8;i++)t.cyl(.022,.03,6,STEEL,-.7+i*.2,.8,.68,.35,0,0);for(const s of[-1,1]){t.box(.05,.5,.13,c,s*.85,.4,.84,-.12,0,0);t.cyl(.16,.05,14,c,s*.835,.38,.93,0,0,H);t.cyl(.075,.07,8,dk,s*.84,.38,.93,0,0,H)}
 // left side: spare shoes in their racks; right side: the hood basket
 for(const z of[.44,.13,-.09])for(let k=0;k<(z>.3?2:3);k++){const y=.22+k*.2,a=face(y,z,1);t.box(.07,.15,.2,TRK,wall(y,z,1)+.05,y,z,0,a,0);t.box(.09,.04,.05,STEEL,wall(y,z,1)+.07,y,z,0,a,0)}
 {const y=.4;t.box(.24,.03,.98,dk,-(wall(y,.1,-1)+.12),.25,.1);t.box(.025,.2,.98,dk,-(wall(y,.1,-1)+.23),.35,.1);for(const z of[-.38,.58])t.box(.24,.2,.02,dk,-(wall(y,.1,-1)+.12),.35,z);for(const z of[-.14,.34]){t.ell(CANVAS,-(wall(y,z,-1)+.1),.46,z,.12,.19,.21);t.box(.03,.03,.36,STEEL,-(wall(y,z,-1)+.225),.42,z)}}
 // back: clips for the .50 cal and its barrel, pistol port
 t.box(.9,.05,.06,STEEL,0,.62,-1.53);for(const x of[-.35,0,.35])t.box(.05,.16,.14,STEEL,x,.6,-1.55);
 for(const s of[-1,1]){const y=.47,z=-.92;star(t,s*(wall(y,z,s)+.012),y,z,face(y,z,s),.44)}}
// ---------- gun (from its trunnions) ----------
function gun(g,c,len){const r=(z,a,b)=>{const o=[];for(let i=0;i<28;i++){const q=i/28*Math.PI*2,f=v=>Math.sign(v)*Math.pow(Math.abs(v),2/3);o.push([f(Math.cos(q))*a,.03+f(Math.sin(q))*b,z])}return o};
 g.loft([r(-.14,.8,.36),r(.06,.81,.375),r(.19,.79,.36),r(.29,.73,.32),r(.36,.6,.26),r(.4,.42,.2),r(.42,.24,.17)],c); // the broad cast shield
 g.cyl(.165,.2,16,c,0,0,.5,H,0,0,.125);const e=len+.2,b0=e-.44,dk=shade(c,.82);
 g.cyl(.092,b0-.55,14,dk,0,0,(b0+.55)/2,H,0,0,.066);g.cyl(.1,.05,14,dk,0,0,b0-.05,H,0,0);           // 90 mm M3: 4.7 m tube, tapering
 // the big two-baffle muzzle brake, open on both sides
 g.cyl(.085,.12,14,dk,0,0,b0+.04,H,0,0,.12);g.cyl(.135,.07,16,dk,0,0,b0+.13,H,0,0);for(const s of[-1,1]){g.box(.13,.045,.2,dk,0,s*.112,b0+.25);g.box(.09,.04,.1,dk,0,s*.115,b0+.38)}g.cyl(.135,.05,16,dk,0,0,b0+.29,H,0,0);g.cyl(.125,.05,16,dk,0,0,b0+.415,H,0,0);g.cyl(.05,.36,10,GLASS,0,0,b0+.26,H,0,0);
 g.cyl(.047,.006,12,GLASS,0,0,e+.002,H,0,0);
 g.cyl(.038,.05,8,GLASS,.36,.08,.352,H,0,0);g.cyl(.022,.12,7,STEEL,.36,.08,.38,H,0,0);g.cyl(.032,.05,8,GLASS,-.42,.12,.34,H,0,0)} // coaxial .30 on the left, telescope on the right
MK.m26=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();hull(h,c,v.dim.tw);turret(t,c);gun(g,c,v.gunL);return {h,t,g}};
})(window.AH);
