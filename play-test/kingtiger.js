// King Tiger (Panzerkampfwagen VI Ausf. B) with the production turret, late 1944. Own model in metres, measured from a four-view scale plan and
// checked against the published sizes (10.29 m with gun, 7.38 m hull, 3.755 m wide, 3.09 m high); sources in build/king-tiger/NOTES.md.
// The tank's left side is +x. Load after models.js (A.TK) and units.js (A.botRoster).
(function(A){
const T=THREE,H=Math.PI/2,V=window.VEH,KEY='kingtiger';
// Not on the Armor Hub: health, damage and reload are our own choice, a step above the Tiger I. Real: sizes, gun, shell speed, 50 degree front plate, gun travel.
// tur.back: how much further the turret reaches behind its ring than in front (units.js zonesFor, custom.js net)
V[KEY]={era:'ww2',name:'King Tiger',team:'GER',cls:'Heavy',tp:5,gun:'88mm KwK 43',speed:21,reload:9,ap:930,apShells:45,heShells:35,hp:{hull:1350,turret:1180,engine:640,track:980},
 res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:1000,cal:88,brake:2,
 dim:{L:6.9,W:3.755,H:2.1,tw:0.8},tur:{w:2.3,l:3.0,h:0.8,z:-0.12,back:0.7},gunL:4.78,col:0xb39b5d,camo:1,trav:7,elev:[-8,15,4.5],sight:'TZF'};
const R=window.ROSTERS_BY_ERA.ww2.GER;if(R.indexOf(KEY)<0)R.splice(R.indexOf('tiger')+1,0,KEY);
// Computer crews get it only where and when it fought: Holland in September 1944, the Rhineland that autumn, the Ardennes that winter
const LATE=['driel','hurtgen','foy'],br=A.botRoster;
A.botRoster=()=>{const r=br(),k=String(A.mapKey||'').replace('_night','');if(A.era==='vn'||A.axis==='JPN'||!r.GER||LATE.indexOf(k)<0||r.GER.indexOf(KEY)>=0||(A.M&&A.M.bots&&A.M.bots.GER))return r;return Object.assign({},r,{GER:r.GER.concat(KEY)})};
const K=A.TK;if(!K)return;const {MK,GB,shade,scope,shovel,C}=K,{STEEL,TRK,DK2,GLASS,LENS}=C,CROSS=0x1a1a18,WHITE=0xe6e2d6,WOOD=0x4e4434;
const lerp=(a,b,t)=>a+(b-a)*t,at=(P,z)=>{if(z<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(z<=P[i][0]){const a=P[i-1],b=P[i];return lerp(a[1],b[1],(z-a[0])/(b[0]-a[0]))}return P[P.length-1][1]};
// ---------- helpers ----------
const cylX=(b,r,w,n,col,x,y,z,s,r2)=>b.add(K.cylG(n,r2?r2/r:1),col,x,y,z,0,0,-H*s,r,w,r);              // lies across the tank; r2: radius of its outer end
const cylZ=(b,r,l,n,col,x,y,z,r2)=>b.add(K.cylG(n,r2?r2/r:1),col,x,y,z,H,0,0,r,l,r);                    // points forward; r2: radius of its front end
const cylY=(b,r,h,n,col,x,y,z,r2)=>b.add(K.cylG(n,r2?r2/r:1),col,x,y,z,0,0,0,r,h,r);
const lathe=(b,P,n,col,x,y)=>b.loft(P.map(([z,r])=>{const o=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o.push([(x||0)+Math.cos(a)*r,(y||0)+Math.sin(a)*r,z])}return o}),col);
const DISC={},disc=(b,s,r,n,col,x,y,z)=>b.add(DISC[n]||(DISC[n]=new T.CircleGeometry(1,n)),col,x,y,z,0,s*H,0,r,r,1);
const strip=(b,P,x0,x1,th,col)=>b.loft(P.map(([z,y])=>[[x0,y,z],[x1,y,z],[x1,y-th,z],[x0,y-th,z]]),col,true); // a bent plate along [z,y] points
const rope=(b,P,r,col)=>{for(let i=1;i<P.length;i++){const a=new T.Vector3(...P[i-1]),d=new T.Vector3(...P[i]).sub(a),l=d.length(),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));a.addScaledVector(d,.5);b.add(K.cylG(5,1),col,a.x,a.y,a.z,e.x,e.y,e.z,r,l+.01,r)}};
// ---------- running gear: every wheel where the plan has it ----------
const TX=1.42,SH=.1,OUT=[2.147,1.117,.10,-.91,-1.92],INN=[1.632,.615,-.40,-1.405],SPR=[2.80,.866],IDL=[-2.67,.625];
const PATH=(function(){const p=[],c=(z,y,r)=>{for(let i=0;i<24;i++){const a=(i+.5)/24*Math.PI*2;p.push([z+Math.cos(a)*r,y+Math.sin(a)*r])}};c(SPR[0],SPR[1],.5);c(IDL[0],IDL[1],.42);p.push([2.15,0],[-1.95,0]);c(OUT[0],.5,.5);c(OUT[4],.5,.5);
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const s=[];for(const v of q){while(s.length>1&&x(s[s.length-2],s[s.length-1],v)<=1e-5)s.pop();s.push(v)}s.pop();return s};return h(p).concat(h(p.slice().reverse()))})();
function track(b,s,tw){const n=PATH.length,P=[],hw=tw/2,x=s*TX,q=(a,c,d,e)=>P.push(...a,...c,...d,...a,...d,...e),O=PATH,I=O.map((p,i)=>{const a=O[(i+n-1)%n],c=O[(i+1)%n],dz=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dz,dy);return [p[0]-dy/l*SH,p[1]+dz/l*SH]});
 for(let i=0;i<n;i++){const j=(i+1)%n,v=(p,k)=>[x+k*hw,p[1],p[0]];q(v(O[i],-1),v(O[i],1),v(O[j],1),v(O[j],-1));q(v(I[i],1),v(I[i],-1),v(I[j],-1),v(I[j],1));q(v(O[i],1),v(I[i],1),v(I[j],1),v(O[j],1));q(v(I[i],-1),v(O[i],-1),v(O[j],-1),v(I[j],-1))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));b.add(g,TRK);
 // 46 wide links, each with its cross bar, and the narrow link between two of them
 let L=0;const seg=O.map((p,i)=>{const c=O[(i+1)%n],l=Math.hypot(c[0]-p[0],c[1]-p[1]);L+=l;return l}),m=46,st=L/m;let i=0,d=0;
 for(let k=0;k<m;k++){const w=k*st;while(d+seg[i]<w){d+=seg[i];i++}const f=(w-d)/seg[i],a=O[i],c=O[(i+1)%n],z=lerp(a[0],c[0],f),y=lerp(a[1],c[1],f),an=Math.atan2(c[1]-a[1],c[0]-a[0]),oz=Math.sin(an),oy=-Math.cos(an);
  if(y>.98&&z<2.45)continue;                                                                          // under the fender nobody sees them
  b.box(tw*.98,.05,.07,DK2,x,y+oy*.004,z+oz*.004,-an,0,0);b.quad(.07,.1,STEEL,x+s*(hw+.004),y-oy*.05,z-oz*.05,-an,0,-s*H)}}
function wheel(b,s,z,x,c){cylX(b,.4,.1,18,STEEL,x,.5,z,s);cylX(b,.355,.03,16,c,x+s*.055,.5,z,s,.33);cylX(b,.2,.05,12,shade(c,.9),x+s*.09,.5,z,s,.16);cylX(b,.085,.08,8,c,x+s*.14,.5,z,s,.07)} // steel tyre, disc, hub
function gear(h,c,tw){const w=shade(c,.86);
 for(const s of[-1,1]){track(h,s,tw);const x=s*TX;
  for(const z of OUT){wheel(h,s,z,x+s*.24,w)}
  for(const z of INN){wheel(h,s,z,x+s*.1,shade(c,.7))}
  for(const k of[-.24,.24]){cylX(h,.42,.05,20,STEEL,x+k*s,SPR[1],SPR[0],s);if(k>0)for(let i=0;i<18;i++){const a=i/18*Math.PI*2;h.box(.045,.08,.05,STEEL,x+k*s,SPR[1]+Math.sin(a)*.44,SPR[0]+Math.cos(a)*.44,-a+H,0,0)}}
  cylX(h,.3,.56,14,w,x,SPR[1],SPR[0],s);cylX(h,.2,.1,12,w,x+s*.31,SPR[1],SPR[0],s,.14);for(let i=0;i<9;i++){const a=i/9*Math.PI*2;disc(h,s,.035,6,DK2,x+s*.283,SPR[1]+Math.sin(a)*.25,SPR[0]+Math.cos(a)*.25)}
  for(const k of[-.2,.2])cylX(h,.32,.06,18,w,x+k*s,IDL[1],IDL[0],s);cylX(h,.1,.56,10,w,x,IDL[1],IDL[0],s);disc(h,s,.2,12,shade(c,.55),x+s*.232,IDL[1],IDL[0])}}
// ---------- hull ----------
const TP=1.9,FOLD=[[-3.35,1.10],[2.70,1.41]],INX=[[-3.35,1.326],[2.70,1.62]],SBOT=[[-3.35,1.06],[-3.2,.96],[-3.08,.927],[2.01,.927],[2.2,.985],[2.39,1.154],[2.55,1.27],[2.70,1.37]];
const sideX=y=>lerp(1.64,1.315,(y-1.2)/.7);                                                            // the 25 degree upper side
const glZ=y=>lerp(3.345,2.32,(y-1.04)/.86);                                                             // the 50 degree glacis
const cr=(b,x,y,z,ry,rz,k)=>{b.box(.02,.46*k,.14*k,CROSS,x,y,z,0,ry,rz);b.box(.02,.14*k,.46*k,CROSS,x,y,z,0,ry,rz);b.box(.016,.5*k,.06*k,WHITE,x,y,z,0,ry,rz)};
function hull(h,c,tw){const dk=shade(c,.75),lt=shade(c,.92);gear(h,c,tw);
 K.prism(h,[[2.32,TP],[3.345,1.04],[2.69,.495],[-2.645,.495],[-3.455,TP]],.89,c);
 for(const s of[-1,1]){const q=(x,y,z)=>[s*x,y,z];
  // upper hull over the tracks: lower behind, stepped up over the sprocket
  h.loft([[q(.86,1.2,-3.05),q(1.64,1.2,-3.05),q(1.315,TP,-3.455),q(.86,TP,-3.455)],[q(.86,1.2,2.15),q(1.64,1.2,2.15),q(1.315,TP,2.15),q(.86,TP,2.15)]],c,true);
  h.loft([[q(.86,1.4,2.149),q(1.548,1.4,2.149),q(1.315,TP,2.149),q(.86,TP,2.149)],[q(.86,1.4,2.916),q(1.548,1.4,2.916),q(1.315,TP,2.32),q(.86,TP,2.32)]],c,true);
  h.loft([[q(.8,1.22,-3.02),q(1.60,1.22,-3.02),q(1.28,TP-.02,-3.42),q(.8,TP-.02,-3.42)],[q(.8,1.42,2.87),q(1.51,1.42,2.87),q(1.28,TP-.02,2.29),q(.8,TP-.02,2.29)]],0x4a4634,true);
  // five fender and skirt sections, with the seams between them
  const cut=[-3.35,-2.27,-1.05,.17,1.39,2.62];
  for(let i=0;i<5;i++){const a=cut[i]+(i?.012:0),b=cut[i+1]-(i<4?.012:0),Z=[a].concat(SBOT.map(p=>p[0]).filter(z=>z>a+.02&&z<b-.02),[b]);
   h.loft(Z.map(z=>{const f=at(FOLD,z),y=at(INX,z),x=sideX(y)-.01,e=Math.min(at(SBOT,z),f-.03);return [q(x,y,z),q(1.8775,f,z),q(1.8775,e,z),q(1.855,e,z),q(1.855,f-.02,z),q(x,y-.03,z)]}),c,true);
   for(const k of[.18,.82]){const z=lerp(a,b,k);h.box(.012,.05,.05,STEEL,s*1.882,at(FOLD,z)-.06,z)}}
  strip(h,[[2.66,1.45],[2.86,1.49],[3.07,1.43],[3.2,1.33],[3.30,1.21],[3.38,1.085]],Math.min(s*.94,s*1.8775),Math.max(s*.94,s*1.8775),.025,c); // front mudguard
  strip(h,[[-3.62,.93],[-3.58,1.08],[-3.48,1.18],[-3.3,1.21]],Math.min(s*.92,s*1.86),Math.max(s*.92,s*1.86),.025,c);                               // rear mudguard
  // tow lugs and shackles
  h.box(.07,.26,.34,c,s*.92,1.06,3.27);h.box(.07,.24,.3,c,s*.92,.86,-2.98);for(const [z,y] of[[3.42,1.03],[-3.12,.82]]){h.box(.15,.035,.05,STEEL,s*.92,y,z);for(const k of[-.07,.07])h.box(.03,.13,.05,STEEL,s*.92+k,y-.05,z)}
  // hatches of the driver (left) and radio operator, with their lifting arms and swivelling periscopes
  h.add(K.cylG(18,1),lt,s*.577,TP+.02,1.84,0,0,0,.27,.05,.32);h.box(.2,.03,.05,STEEL,s*.577,TP+.055,1.72);cylY(h,.07,.07,10,dk,s*.86,TP+.03,1.62);h.box(.32,.09,.16,dk,s*.577,TP+.045,2.2);h.quad(.2,.05,GLASS,s*.577,TP+.05,2.285,H,0,0);
  // engine deck: round fans, long grilles in front and behind
  cylY(h,.36,.04,20,lt,s*.907,TP+.01,-2.37);cylY(h,.30,.03,18,DK2,s*.907,TP+.035,-2.37);for(let i=0;i<4;i++)h.box(.6,.018,.025,STEEL,s*.907,TP+.062,-2.37,0,i*Math.PI/4,0);cylY(h,.07,.05,10,STEEL,s*.907,TP+.055,-2.37);
  for(const z of[-3.12,-1.63]){h.box(.75,.03,.47,lt,s*.9,TP+.012,z);h.box(.67,.02,.39,DK2,s*.9,TP+.033,z);for(let i=0;i<5;i++)h.box(.68,.02,.022,STEEL,s*.9,TP+.055,z-.15+i*.075)}
  // along the hull side: tow cable, cleaning rods
  const rod=(y,z0,z1,r,col,o)=>cylZ(h,r,z1-z0,6,col,s*(sideX(y)+o),y,(z0+z1)/2);
  rod(1.70,-3.2,.95,.022,STEEL,.04);rod(1.63,-3.2,.8,.022,STEEL,.045);for(const z of[-3.24,.99])cylX(h,.06,.03,10,STEEL,s*(sideX(1.68)+.04),1.68,z,s);
  if(s>0){rod(1.80,-2.4,.4,.017,WOOD,.03);rod(1.84,-2.2,.2,.017,WOOD,.025)}else{rod(1.80,-1.1,.2,.02,WOOD,.03);h.box(.03,.2,.24,STEEL,s*(sideX(1.8)+.03),1.8,.32,0,0,s*.43)}
  for(const z of[-2.6,-1.3,.1])h.box(.03,.24,.05,STEEL,s*(sideX(1.72)+.045),1.72,z,0,0,s*.435);}
 // engine deck, middle: big hatch with its filler and air caps, rear plate of the deck
 h.box(.94,.035,1.5,lt,0,TP+.014,-2.42);for(const z of[-3.0,-2.45,-1.85])for(const x of[-.42,.42])h.box(.09,.05,.14,STEEL,x,TP+.03,z);cylY(h,.12,.06,14,dk,0,TP+.045,-2.05);cylY(h,.1,.05,12,dk,-.2,TP+.04,-2.75);cylY(h,.1,.05,12,dk,.2,TP+.04,-2.75);cylY(h,.13,.05,14,dk,0,TP+.02,-1.52);
 // glacis: ball machine gun on the right, one Bosch headlamp in the middle, interlocking joint of nose and glacis
 const on=(y,o)=>[y+Math.sin(.873)*0+o*.643,glZ(y)+o*.766],S1=on(1.63,.0);h.ell(c,-.667,S1[0],S1[1],.24,.22,.17);h.ell(dk,-.667,S1[0]+.05,S1[1]+.1,.12,.12,.11);cylZ(h,.03,.34,7,STEEL,-.667,S1[0]+.07,S1[1]+.32);
 {const [y,z]=on(1.68,.02);cylY(h,.03,.14,6,STEEL,0,y+.04,z);h.ell(dk,0,y+.16,z,.09,.09,.1);cylZ(h,.088,.03,14,STEEL,0,y+.16,z+.08);h.quad(.13,.1,LENS,0,y+.16,z+.098,H,0,0);h.box(.15,.02,.07,STEEL,0,y+.25,z+.08)}
 cylX(h,.03,1.72,6,lt,0,1.045,3.335,1);
 // tail: exhausts in armoured sleeves, starter cover, track jack brackets, convoy light
 const rz=y=>-2.645-(y-.495)*.5765;
 for(const s of[-1,1]){h.box(.53,.45,.26,c,s*.385,1.24,rz(1.24)-.11,.52,0,0);h.box(.4,.06,.24,dk,s*.385,1.47,rz(1.47)-.13);
  rope(h,[[s*.385,1.42,rz(1.42)-.16],[s*.385,1.66,rz(1.66)-.17],[s*.385,1.82,rz(1.82)-.2],[s*.385,1.9,-3.72],[s*.385,1.91,-3.9]],.058,STEEL);cylZ(h,.045,.02,10,GLASS,s*.385,1.91,-3.9);
  h.box(.09,.5,.05,STEEL,s*.77,1.35,rz(1.35)-.03,.52,0,0)}
 h.add(K.cylG(16,1),c,0,.89,rz(.89)-.03,H+.52,0,0,.19,.07,.19);cylZ(h,.05,.1,8,STEEL,0,.89,rz(.89)-.08);
 for(const x of[-.22,.22])h.add(K.cylG(10,1),dk,x,.68,rz(.68)-.015,H+.52,0,0,.08,.04,.08);
 cylX(h,.075,.62,8,WOOD,.0,1.62,rz(1.62)-.1,1);cylY(h,.05,.12,8,STEEL,1.12,TP+.05,-3.3);cylY(h,.011,2,4,STEEL,1.12,TP+1.05,-3.3); // jack block, antenna
 shovel(h,-1.12,TP+.03,.6,.9)}
// ---------- turret (its own frame: ring centre, hull roof). Cross sections: base z, half base, roof z, half roof, roof height ----------
const SEC=[[1.58,.687,1.41,.47,.74],[.86,1.11,.65,.77,.88],[.42,1.30,.32,.91,.945],[-.60,1.30,-.65,.905,.95],[-1.2,1.07,-1.2,.71,.86],[-2.10,.735,-1.88,.51,.75]];
const wall=(y,z)=>{const P=SEC.map(q=>{const t=(y-.02)/(q[4]-.02);return [lerp(q[0],q[2],t),lerp(q[1],q[3],t)]}).reverse();return at(P,z)};
const yaw=(y,z)=>-Math.atan2(wall(y,z+.08)-wall(y,z-.08),.16),lean=(y,z)=>Math.atan2(wall(y-.1,z)-wall(y+.1,z),.2),top=z=>at(SEC.map(q=>[q[2],q[4]]).reverse(),z);
function turret(t,c){const dk=shade(c,.75),lt=shade(c,.92);
 t.loft(SEC.map(([z0,b,z1,r,y])=>[[-b,.02,z0],[-r,y,z1],[r,y,z1],[b,.02,z0]]),c,true);cylY(t,1.1,.06,30,DK2,0,.0,0);
 t.loft(SEC.map(([z0,b,z1,r,y])=>[[-b+.03,.02,z0*.985],[-r+.03,y-.025,z1*.985],[r-.03,y-.025,z1*.985],[b-.03,.02,z0*.985]]),0x4a4634,true); // dark lining: the retro look shakes the corners, and without it the sky shows through the seams of the paint
 // commander's cupola, left: seven periscopes in their hoods, ring for the machine gun
 const cx=.447,cz=-.16;cylY(t,.43,.2,24,c,cx,1.0,cz,.4);cylY(t,.4,.05,24,lt,cx,1.12,cz,.36);cylY(t,.27,.05,18,dk,cx,1.165,cz,.25);
 for(let i=0;i<7;i++){const a=i/7*Math.PI*2;t.box(.17,.075,.12,lt,cx+Math.sin(a)*.35,1.13,cz+Math.cos(a)*.35,0,a,0);t.quad(.13,.045,GLASS,cx+Math.sin(a)*.414,1.13,cz+Math.cos(a)*.414,H,0,-a)}
 // loader's hatch, ventilator, round shell port, close-defence weapon
 const TO=.95;t.box(.42,.05,.55,lt,-.56,TO+.02,-.41,0,0,0);t.box(.05,.05,.14,STEEL,-.33,TO+.05,-.41);scope(t,dk,-.56,TO+.05,.02);cylY(t,.17,.07,16,lt,-.2,TO+.02,.0);cylY(t,.1,.09,12,dk,-.2,TO+.03,.0);cylY(t,.13,.05,14,dk,-.67,top(.19)+.0,.22);cylY(t,.16,.05,16,lt,0,top(-.82)+.02,-.82);cylY(t,.055,.07,10,GLASS,0,top(-.82)+.025,-.82);
 for(const [x,z] of[[-.55,.62],[.55,.62],[0,-1.5]])t.box(.04,.1,.12,STEEL,x,top(z)+.02,z);                 // lifting eyes
 // back plate: round-cornered escape hatch with hinges below and its pistol port
 {const z=y=>lerp(-2.10,-1.88,(y-.02)/.73)-.03,a=.293;t.box(.71,.6,.05,lt,0,.385,z(.385),a,0,0);for(const x of[-.24,.24])t.box(.12,.09,.1,STEEL,x,.1,z(.1)-.02,a,0,0);t.add(K.cylG(12,1),dk,0,.42,z(.42)-.03,H+a,0,0,.07,.05,.07);for(const x of[-.27,.27])t.box(.05,.14,.05,STEEL,x,.62,z(.62)-.03,a,0,0)}
 for(const s of[-1,1]){
  // hooks with spare links, as the crews hung them
  for(const [z,k] of[[.92,2],[.62,2],[-.98,1],[-1.28,2],[-1.58,2]]){for(let j=0;j<k;j++){const y=.26+j*.3;t.box(.06,.27,.2,TRK,s*(wall(y,z)+.05),y,z,0,s*yaw(y,z),s*lean(y,z));t.box(.075,.05,.17,STEEL,s*(wall(y,z)+.065),y+.03,z,0,s*yaw(y,z),s*lean(y,z))}const y=.26+k*.3-.12;t.box(.09,.04,.05,STEEL,s*(wall(y,z)+.03),y,z,0,s*yaw(y,z),0)}
  const y=.5,z=-.12;cr(t,s*(wall(y,z)+.012),y,z,s*yaw(y,z),s*lean(y,z),.9)}}
// ---------- gun (from its trunnions): bell-shaped mantlet, two-part barrel, muzzle brake ----------
function gun(g,c,len){const dk=shade(c,.8),e=len+.2;
 lathe(g,[[-.12,.364],[.115,.364],[.15,.35],[.18,.33],[.29,.27],[.39,.215],[.49,.187],[.62,.18],[.84,.175]],22,c);cylZ(g,.182,.06,18,c,0,0,.86);
 lathe(g,[[.85,.094],[1.7,.086],[1.705,.105],[1.785,.105],[1.79,.076],[e-.46,.064]],16,dk);
 // muzzle brake: two chambers, open at the sides
 const b0=e-.47;lathe(g,[[b0-.02,.07],[b0+.06,.105],[b0+.13,.122],[b0+.16,.122]],16,dk);cylZ(g,.125,.05,18,dk,0,0,b0+.29);cylZ(g,.122,.055,18,dk,0,0,e-.0275);
 for(const [z,l] of[[b0+.215,.12],[b0+.365,.12]])for(const s of[-1,1])g.box(.15,.045,l,dk,0,s*.095,z);cylZ(g,.055,.3,10,GLASS,0,0,b0+.29);cylZ(g,.05,.006,14,GLASS,0,0,e+.001);
 // gunner's sight port left, coaxial machine gun right
 cylZ(g,.04,.03,10,GLASS,.455,.06,.13);cylZ(g,.022,.14,8,STEEL,-.44,.03,.16);cylZ(g,.045,.04,10,dk,-.44,.03,.12)}
MK[KEY]=(v,c)=>{const h=new GB(),t=new GB(),g=new GB();hull(h,c,v.dim.tw);turret(t,c);gun(g,c,v.gunL);return {h,t,g}};
})(window.AH);
