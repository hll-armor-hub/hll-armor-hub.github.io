// The guns themselves. Every outline was read off a side photograph: s = metres a pixel (from the real length), x0 = the pixel of the trigger, y0 = the pixel of the bore.
(function(A){
const F=A.FPK,{Part,H,HT}=F,FP=A.FP,GUN=F.GUN={};
const px=(s,x0,y0)=>({z:x=>-(x-x0)*s,y:y=>(y0-y)*s,st:a=>a.map(([x,t,b,w,q,c])=>[-(x-x0)*s,(y0-t)*s,(y0-b)*s,w/1000,q||2.6,(c||0)/1000]),o:a=>a.map(([x,y])=>[-(x-x0)*s,(y0-y)*s])});
// Sights. face: a plate square to the line of sight, outline and holes in [x,y], from z-d to z+d. Rear plates have a real hole or notch: nothing may stand behind it.
const face=(b,o,z,d,holes=[])=>{const T=window.THREE,v=q=>new T.Vector2(q[0],q[1]),sh=new T.Shape(o.map(v));for(const h of holes)sh.holes.push(new T.Path(h.map(v)));const e=.0004,g=new T.ExtrudeGeometry(sh,{depth:2*d-2*e,bevelEnabled:true,bevelThickness:e,bevelSize:e,bevelOffset:-e,bevelSegments:1,steps:1}),p=g.attributes.position,Q=[],I=[];for(let i=0;i<p.count;i++){Q.push([p.getX(i),p.getY(i),p.getZ(i)-d+e+z]);I.push(i)}g.dispose();return b.add(Q,I)},
 circ=(x,y,r,n=20)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*6.2832)*r,y+Math.sin(i/n*6.2832)*r]),
 box=(x,w,y0,y1,c=.0012)=>[[x-w+c,y0],[x+w-c,y0],[x+w,y0+c],[x+w,y1-c],[x+w-c,y1],[x-w+c,y1],[x-w,y1-c],[x-w,y0+c]],
 dome=(x,w,y0,y1)=>[[x-w,y0],[x+w,y0],...Array.from({length:9},(_,i)=>[x+Math.cos(i/8*3.1416)*w,y1-w+Math.sin(i/8*3.1416)*w])], // round at the top
 // open rear sights: k = 'V', 'U' or '[' (square), nw = half the width of the notch at the top, nd = its depth
 notch=(x,w,y0,y,k,nw,nd)=>[[x-w,y0],[x+w,y0],[x+w,y-.0008],[x+w-.0008,y],[x+nw,y],...(k==='V'?[[x,y-nd]]:k==='['?[[x+nw,y-nd],[x-nw,y-nd]]:Array.from({length:7},(_,i)=>[x+Math.cos(i/6*3.1416)*nw,y-nd+nw-Math.sin(i/6*3.1416)*nw])),[x-nw,y],[x-w+.0008,y],[x-w,y-.0008]],
 vee=(b,x,y0,y,z,w=.0032)=>face(b,[[x-w,y0],[x+w,y0],[x+.0008,y],[x-.0008,y]],z,.003), // front sight like an upside-down V
 cup=(b,x,y,z,r)=>b.wire(Array.from({length:11},(_,i)=>{const a=(140+i*26)*Math.PI/180;return [x+Math.cos(a)*r,y+Math.sin(a)*r,z]}),.0017,6); // round guard, open at the top
// M1 Garand: 1100 mm long, 8 rounds in a clip that goes in whole and flies out with a ping after the last shot
GUN.garand={hip:[.100,-.118,-.285],lean:[.02,.078,-.05],sight:[0,.0245,.012,.165],muz:[0,0,-.785],eject:[.012,.03,-.10],flash:.34,holds:1,val:['bolt','clip','lift','side'],poses:['grip','hold','pinch','thumb','knob'],
 make(){const P=px(.0006064,615,104),z=P.z,y=P.y,b=new Part(),r=new Part(),c=new Part();
  // stock
  b.use('walnut',0).loft(P.st([[66,166,363,21,2.6],[110,163,358,22.5,2.5],[200,160,328,22,2.4],[300,158,297,21,2.3],[380,157,276,19.5,2.2],[430,161,274,19,2.2],[458,164,277,18.5,2.2],[482,158,258,18,2.2],[510,144,238,18.5,2.3],[545,127,221,20.5,2.6],[600,122,208,24,3.2],[720,122,206,25.5,3.4],[830,122,210,25,3.2],[900,119,204,24,2.9],[1000,116,195,23.5,2.6],[1100,115,187,23,2.5],[1200,114,181,22.5,2.4],[1283,113,177,22,2.4]]),22);
  b.use('black',1).loft(P.st([[52,167,362,20.5,2.6],[66,165,364,21.5,2.6]]),22,.003);
  // hand guards
  b.use('red',0).loft(P.st([[908,81,122,17,2.2],[1000,80,122,18,2.1],[1150,82,122,18.5,2.1],[1288,84,122,18,2.1]]),18);b.loft(P.st([[1310,84,152,20,2.1],[1450,85,150,19.5,2.1],[1602,86,149,18.5,2.1]]),20);
  b.use('blue',1).loft(P.st([[1286,83,178,22.6,2.3],[1308,83,170,21.6,2.2]]),20,.0012);b.loft(P.st([[1600,84,151,19.4,2.1],[1616,86,150,18.8,2.1]]),20,.0012);b.loft(P.st([[968,79,110,19,2.1],[984,79,110,19,2.1]]),18,.0008);
  // barrel, gas cylinder, front sight between its ears
  b.use('blue',1).rod(0,0,[[z(1600),.0098],[z(1770),.0092],[z(1775),.0118],[z(1836),.0118],[z(1838),.0084],[z(1866),.0082]]);b.use('black',5).rod(0,0,[[z(1864),.0042],[z(1867.5),.0042]],10);b.use('blue',1).rod(0,y(133),[[z(1604),.0102],[z(1836),.0104],[z(1842),.0082]]);b.bar(z(1776),z(1836),y(132),y(104),.0055);
  b.bar(z(1780),z(1818),y(98),y(84),.0062,0,4);b.use('black',5).bar(z(1792),z(1800),y(88),.0245,.0021,0,8,.0004);for(const s of[-1,1])b.loft([[z(1784),y(60),y(86),.0015,5,s*.0088],[z(1798),y(55),y(86),.0015,5,s*.0100],[z(1812),y(62),y(86),.0015,5,s*.0088]],10,.0005);b.use('blue',1);
  b.wire([[0,y(150),z(1612)],[.004,y(166),z(1606)],[0,y(174),z(1598)],[-.004,y(166),z(1606)]],.0014,6,1);b.wire([[0,y(178),z(1284)],[.005,y(190),z(1270)],[0,y(194),z(1258)],[-.005,y(186),z(1268)]],.0016,6,1);
  // receiver: heel, two rails with the clip well open between them, front ring, sight ears
  r.use('park',1).loft(P.st([[552,122,128,9,2.6],[566,103,128,14,2.8],[640,96,128,16.5,3.4],[668,97,126,17,3.6]]),18);for(const s of[-1,1])r.bar(z(662),z(850),y(126),y(s<0?96:104),.0036,s*.0148,5);r.loft(P.st([[838,82,126,17,2.6],[880,77,126,17.5,2.4],[908,80,124,17,2.3]]),18);r.bar(z(660),z(845),y(132),y(118),.0145,0,6);
  r.use('black',1).bar(z(700),z(836),y(119),y(117),.0098,0,8,.0004);
  r.use('park',1).loft(P.st([[628,86,98,14,3.4],[668,86,98,14,3.4],[716,84,98,12,3.6]]),16);for(const s of[-1,1])r.loft(P.st([[630,70,96,2.6,3,s*11.6],[645,60,96,3,2.6,s*11.6],[664,72,96,2.6,3,s*11.6]]),12);r.use('blue',1).pin(.0142,y(74),z(645),.0088,.0085);r.pin(-.0142,y(74),z(645),.0088,.0085);r.bar(z(650),z(636),y(80),y(74),.0035,0,4);face(r,dome(0,.0088,y(84),.0335),.012,.0022,[circ(0,.0245,.0052)]);r.bar(.0142,.0098,y(82),.0172,.0032,0,5,.0006);
  // trigger guard, floor plate
  b.use('blue',1).bar(z(690),z(832),y(216),y(196),.0135,0,6);b.wire([[0,y(206),z(560)],[0,y(224),z(578)],[0,y(242),z(608)],[0,y(240),z(636)],[0,y(222),z(652)],[0,y(208),z(660)]],.0026,8);b.bar(z(556),z(692),y(212),y(203),.0065,0,5);b.trg=[0,y(222),z(607)];b.wire([[0,y(206),z(610)],[0,y(220),z(606)],[0,y(233),z(612)]],.0026,6);
  // bolt and operating rod: they run back together
  c.use('bright',1).loft(P.st([[676,97,117,9.5,2.2],[760,95,117,10,2.2],[835,95,117,10,2.2]]),14);c.use('blue',1).bar(z(760),z(836),y(108),y(97),.0045,.0118,4);c.loft(P.st([[826,82,112,4,3.5,19],[850,86,112,4,3.5,20.5],[900,95,112,2.8,3.5,21],[1100,97,111,2.6,3.5,21.5],[1118,104,111,2.4,3.5,20]]),12,.001);c.loft(P.st([[826,84,100,3.4,3,23],[838,82,102,4.6,3,26],[850,86,100,3.4,3,23]]),12);
  const e=GUN.garand.clipPart();return {body:b,rec:r,bolt:c,clip:e}},
 // the clip: eight rounds in two rows in a sheet steel holder
 clipPart(empty){const e=new Part();if(!empty)for(let i=0;i<8;i++)e.round((i%2?1:-1)*.0050,.0058-Math.floor(i/2)*.0098-(i%2?.0049:0),.0,.0635,.0056,.021);e.use('grey',1);for(const s of[-1,1])e.bar(.0015,-.026,-.031,.004,.0006,s*.0116,8,.0004);e.bar(.0022,.0008,-.031,.006,.0118,0,5,.0004);e.bar(.0015,-.026,-.0325,-.0312,.0116,0,6,.0004);return e},
 fly(full){return this.clipPart(!full)},
 pose(n,v){const o=v.bolt;n.pt.bolt.position.z=.088*o;const c=n.pt.clip;c.visible=v.clip>0||v.lift>0||v.mag>0&&!v.rl&&o>.3;c.position.set(v.side||0,-.014+v.lift,-.060);c.rotation.x=0},
 R:null,L:null,
 reload(n){const g=[[0,0,0,0,0,0,0],[.10,-.030,.020,-.02,.10,.10,-.20],[.34,-.050,.030,-.05,.14,.16,-.26],[.56,-.050,.014,-.05,.10,.16,-.24],[.62,-.050,-.004,-.05,.04,.15,-.22],[.70,-.050,.030,-.05,.13,.16,-.26],[.79,-.03,.012,-.02,.06,.10,-.18],[.88,-.012,-.008,.00,-.03,.03,-.05],[1,0,0,0,0,0,0]];
  const F0=[-.72,-.42,-.55],B0=[.42,.80,-.42],F1=[-.70,-.30,-.64],B1=[.50,.84,-.18],TP=(z,x)=>H('flat',[.052+x,.010,-.078+z],[-.30,.90,-.30],[.22,.22,.95]),C=(y,x,z)=>H('pinch',[.016+(x||0),.046+y,-.050+(z||0)],F0,B0),D=(y,x,z)=>H('thumb',[.030+(x||0),.046+y,-.040+(z||0)],F1,B1);
  return {g,bolt:[[0,1],[.745,1],[.775,0,1]],clip:[[0,0],[.279,0],[.28,1,1],[1,1]],lift:[[0,.0],[.28,-.10],[.46,.062],[.56,.050],[.64,0],[1,0]],side:[[0,.17],[.28,.17],[.44,.02],[.50,0],[1,0]],
   R:[[0,null],[.06,H('grip',[.06,-.05,.06],[-.05,-.35,-1],[1,.25,.1])],[.16,H('pinch',[.17,-.24,.0],[-.4,.1,-.9],[.8,.6,0])],[.28,C(-.10,.17,0)],[.44,C(.066,.02,0)],[.50,C(.062)],[.56,C(.050)],[.59,D(.024)],[.64,D(-.022)],[.685,D(.030,.03,.01)],[.755,H('grip',[.095,-.010,.050],[-.30,-.30,-.90],[.80,.60,0])],[.90,null],[1,null]],
   ev:[[.05,'rattle:1.2:.35'],[.49,'clipin:1:1.5'],[.615,'clipin:.85:1.9'],[.68,'slam:1:.42']]}},
 partial(n){const r=GUN.garand.reload(n),s=t=>.30+t*.70,sh=a=>a.map(k=>[s(k[0]),...k.slice(1)]),LT=x=>HT('thumb',[-.0245+x,.004,-.012],[.30,.50,-.81],[-.86,-.38,-.34],1);
  return {g:[[0,0,0,0,0,0,0],[.07,-.03,.02,.02,.10,.10,-.26],[.14,-.03,.018,.035,.08,.10,-.24],...sh(r.g).slice(1)],bolt:[[0,0],[.07,0],[.13,1],[s(.745),1],[s(.775),0,1]],clip:[[0,1],[.195,1],[.196,0,1],...sh(r.clip).slice(1)],lift:[[0,0],[.165,0],[.195,.05],[.205,0,1],...sh(r.lift).slice(1)],side:[[0,0],[.299,0],[.30,.17,1],...sh(r.side).slice(1)],eject:.195,
   R:[[0,null],[.065,H('knob',[.044,.016,-.115],[-.65,-.15,-.70],[.62,.62,.1])],[.13,H('knob',[.044,.016,-.030],[-.65,-.15,-.70],[.62,.62,.1])],[.225,H('knob',[.044,.016,-.030],[-.65,-.15,-.70],[.62,.62,.1])],[.27,H('knob',[.07,-.02,-.02],[-.5,-.3,-.7],[.7,.6,.1])],...sh(r.R).slice(2)],
   // the left thumb pushes the clip latch, low on the left side of the receiver, while the right hand holds the bolt back
   L:[[0,null],[.06,null],[.125,LT(0)],[.165,LT(0)],[.19,LT(.003)],[.225,LT(.003)],[.33,null],[1,null]],ev:[[.075,'rodback'],[.19,'click:1.3:.8'],...sh(r.ev).slice(1)]}}};
GUN.garand.R=H('grip',[.017,-.056,.076],[-.06,-.42,-.90],[.93,.36,-.05]);GUN.garand.L=H('hold',[-.004,-.064,-.295],[.80,.16,-.58],[-.10,-.98,-.10]);
GUN.garand.pk=1.32;GUN.garand.R.stock=1;
// ---------- shared moves ----------
const REST_R=(y,z)=>Object.assign(H('grip',[.017,y,z],[-.06,-.42,-.90],[.93,.36,-.05]),{stock:1}),PIST=(y,z)=>H('grip',[.020,y,z],[-.10,-.12,-1],[.97,.22,0]),REST_L=(y,z,w)=>H('hold',[-.004-(w||0),y,z],[.80,.16,-.58],[-.10,-.98,-.10]);
const POUCH=H('pinch',[.17,-.26,.02],[-.4,.1,-.9],[.8,.6,0]),LOWL=H('mag',[-.12,-.34,-.10],[.4,.3,-.85],[-.6,-.7,-.2]);
const guard=(b,z0,z1,y0,y1,zt)=>{b.trg=[0,(y0+y1)/2-.001,zt];const m=(z0+z1)/2;b.use('blue',1).wire([[0,y0,z0],[0,(y0+y1)/2-.002,z0-(z0-m)*.12],[0,y1,z0-(z0-m)*.6],[0,y1,z1+(m-z1)*.6],[0,(y0+y1)/2,z1+(m-z1)*.12],[0,y0,z1]],.0025,8);b.wire([[0,y0+.002,zt],[0,(y0+y1)/2,zt+.003],[0,y1+.004,zt-.002]],.0024,6)};
// Bolt action. k = the knob with the bolt shut [x,y,z], tr = travel, gz = where the clip stands
F.boltGun=function(o){const [kx,ky,kz]=o.k,tr=o.tr,kn=(l,b)=>{const a=l*(o.turn||1.5),c=Math.cos(a),s=Math.sin(a);return [kx*c-ky*s,kx*s+ky*c,kz+tr*b]},hk=(l,b,x)=>HT('knob',kn(l,b).map((v,i)=>v+(x?x[i]:0)),[-.50,-.12,-.86],l>.5?[.38,.92,.02]:[.72,.68,.05]),gz=o.gz,cl=o.len||.058;
 const P=(y,x)=>HT('pinch',[(x||0)+.004,y-.002,gz-.024],[-.70,-.42,-.58],[.42,.82,-.38]),D=(y,x)=>HT('thumb',[(x||0),y+.004,gz-.024],[-.70,-.34,-.62],[.48,.86,-.18]);
 const shut=(a,b)=>({bolt:[[0,1],[a,1],[a+(b-a)*.42,0],[1,0]],turn:[[0,1],[a+(b-a)*.44,1],[a+(b-a)*.66,0],[1,0]]});
 return {turn:o.turn||1.5,
 cycle(n,p){const e=p.gMag<=0,g=[[0,0,0,0,0,0,0],[.20,-.022,.022,-.055,.03,.06,.12],[.42,-.030,.030,-.080,.07,.08,.20],[.62,-.026,.026,-.080,.02,.07,.15],[.80,-.012,.010,-.030,.0,.03,.05],[1,0,0,0,0,0,0]];
  if(e)return {g:g.slice(0,3),bolt:[[0,0],[.24,0],[.40,1]],turn:[[0,0],[.12,0],[.24,1]],R:[[0,null],[.12,hk(0,0)],[.24,hk(1,0)],[.40,hk(1,1)],[.60,hk(1,1)],[1,hk(1,1,[.05,-.06,.02])]],eject:.38,ev:[[.13,'boltopen:1.25']]};
  return {g,bolt:[[0,0],[.24,0],[.40,1],[.50,1],[.66,0],[1,0]],turn:[[0,0],[.12,0],[.24,1],[.67,1],[.80,0],[1,0]],R:[[0,null],[.12,hk(0,0)],[.24,hk(1,0)],[.40,hk(1,1)],[.50,hk(1,1)],[.66,hk(1,0)],[.80,hk(0,0)],[.96,null],[1,null]],eject:.38,ev:[[.13,'boltopen:1.25'],[.50,'boltshut:1.25']]}},
 // empty: five rounds from a strip, pressed down with the thumb
 reload(n,p){const g=[[0,-.030,.030,-.080,.07,.08,.20],[.10,-.040,.014,-.02,.12,.12,-.12],[.36,-.050,.022,-.05,.16,.16,-.24],[.54,-.050,.006,-.05,.10,.15,-.20],[.62,-.045,.014,-.04,.12,.12,-.10],[.76,-.018,-.004,.0,.03,.05,.10],[.88,-.004,-.004,0,0,.01,.03],[1,0,0,0,0,0,0]],sh=shut(.655,.90),ejs=[],N=p.gun.clip&&p.gun.mag-p.gMag>p.gun.clip?2:1,rest=p.gMag>0;
  if(rest)g[0]=[0,0,0,0,0,0,0];const seen=[[0,0]],lift=[[0,-.10]],side=[[0,.17]],R=rest?[[0,null],[.04,hk(1,0)],[.08,hk(1,1)]]:[[0,hk(1,1,[.05,-.06,.02])]],ev=[[.05,'rattle:1.2:.3']];if(rest)ev.push([.03,'boltopen:1.2']);
  for(let i=0;i<N;i++){const w=N>1?.265:.47,q=u=>.105+i*w+u*w;if(!i)R.push([q(0),POUCH]);seen.push([q(.24),0],[q(.245),1,1]);if(o.byHand){seen.push([q(1.02),1],[q(1.025),0,1]);ejs.push(q(1.025))};lift.push([q(.20),-.10,1],[q(.25),-.10],[q(.54),.075],[q(.63),.058],[q(.69),.058],[q(.94),0],[q(.98),0]);side.push([q(.20),.17,1],[q(.25),.17],[q(.50),.02],[q(.58),0],[q(.98),0]);
   R.push([q(.25),P(-.10,.17)],[q(.50),P(.078,.02)],[q(.63),P(.058)],[q(.71),D(.062)],[q(.94),D(.004)],[q(1.02),D(.03,.02)]);ev.push([q(.61),'clipin:1:.7'],[q(.73),'clipin:.8:.7'],[q(.88),'clipin:.9:.9'])}
  if(!o.byHand){seen.push([.70,1],[.701,0,1]);ejs.push(.70)}seen.push([1,0]);lift.push([1,0]);side.push([1,0]);R.push([.655,hk(1,1)],[.755,hk(1,0)],[.82,hk(0,0)],[.92,null],[1,null]);ev.push([.655,'boltshut']);if(rest){sh.bolt=[[0,0],[.04,0],[.08,1],...sh.bolt.slice(1)];sh.turn=[[0,0],[.04,1],...sh.turn.slice(1)]}
  return {g,...sh,seen,lift,side,R,ejs,what:'clip',fling:o.byHand?[1.3,.7,.1]:[.75,1.0,.1],ev}},
 // rounds left: open, push in single rounds, shut
 partial(n,p){if(!p.gOne)return this.reload(n,p);const T=p.gRlM,O=FP.one,N=p.gOne,q=t=>t/T,a=O[0],e=a+N*O[1],sh=shut(q(e+.08),q(e+O[2]));const mt=n.v.bolt>.5,R=mt?[[0,hk(1,1,[.05,-.06,.02])],[q(.30),POUCH]]:[[0,null],[q(.10),hk(0,0)],[q(.20),hk(1,0)],[q(.36),hk(1,1)]],lift=[[0,-.1]],side=[[0,.17]],ev=mt?[]:[[q(.10),'boltopen:1.2']],seen=[[0,0]];
  for(let i=0;i<N;i++){const t=a+i*O[1];R.push([q(t+.12),P(-.05,.12)],[q(t+.28),P(.030,.01)],[q(t+.38),D(.0)],[q(t+.44),D(.025,.03)]);lift.push([q(t),-.06,1],[q(t+.12),-.06],[q(t+.28),.028],[q(t+.38),0],[q(t+.43),0]);side.push([q(t),.12,1],[q(t+.12),.12],[q(t+.28),.004],[q(t+.38),0],[q(t+.43),0]);seen.push([q(t+.06),2,1],[q(t+.40),2],[q(t+.401),0,1]);ev.push([q(t+.33),'clipin:'+(1+.08*i)+':.9'])}
  R.push([q(e+.08),hk(1,1)],[q(e+.27),hk(1,0)],[q(e+.38),hk(0,0)],[q(e+.52),null]);ev.push([q(e+.09),'boltshut:1.1']);const m=q(a+.1),z=q(e);
  return {g:[[0,0,0,0,0,0,0],[q(.2),-.02,.0,.01,.07,.06,.12],[m,-.045,.016,-.04,.13,.14,-.16],[z,-.045,.014,-.04,.12,.13,-.14],[q(e+.3),-.014,-.004,0,.02,.04,.10],[1,0,0,0,0,0,0]],bolt:(mt?[[0,1]]:[[0,0],[q(.20),0],[q(.36),1]]).concat(sh.bolt.slice(1)),turn:(mt?[[0,1]]:[[0,0],[q(.10),0],[q(.20),1]]).concat(sh.turn.slice(1)),R,lift,side,seen,ev}},
 pose(n,v){n.pt.bolt.position.z=tr*v.bolt;n.pt.bolt.rotation.z=this.turn*v.turn;const r=n.pt.rounds,s=n.pt.strip,o=n.pt.one,open=v.bolt>.5,ld=v.seen===1;r.visible=ld||open&&v.mag>0;r.position.set(ld?v.side:0,ld?v.lift:0,gz);s.visible=ld;s.position.set(v.side,Math.max(v.lift,v.side>.001?-1:.058),gz);if(o){o.visible=v.seen===2;o.position.set(v.side,v.lift,gz)}},
 rounds(l,r,b){const p=new Part();for(let i=0;i<5;i++)p.round((i%2?1:-1)*.0014,-.010-i*r*2.02,0,l,r,b);return p},one(l,r,b){return new Part().round(0,-.010,0,l,r,b)},strip(r){return new Part().use('bright',1).bar(.0025,-.002,-.010-r*9.6,-.002,r*1.05,0,6,.0006)}}};
// a handle pulled: at time t0, for a time w, n times. push = the handle is pushed forward again by hand (it does not run with the bolt), else it springs home
const pull=(hc,t0,w,n,push)=>{const c=[],h=[],ev=[],d=w/n;for(let i=0;i<n;i++){const a=t0+i*d,q=u=>a+u*d;c.push([q(.14),0],[q(.50),1],[q(.60),1]);h.push([q(0),hc(0)],[q(.14),hc(0)],[q(.50),hc(1)]);ev.push([q(.16),'cock1:.9']);if(push){c.push([q(.90),0]);h.push([q(.60),hc(1)],[q(.90),hc(0)]);ev.push([q(.80),'cock2:.95'])}else{c.push([q(.66),0,1]);h.push([q(.62),hc(1)],[q(.80),hc(1,[.012,0,.012])]);ev.push([q(.60),'cock2:.9'])}}return {c,h,ev}};
const warp=(a,k,o)=>a.map(x=>[Math.min(1,o+x[0]*k),...x.slice(1)]);
// Magazines. o.at = where the hand holds it, o.out = the way out, o.rock = tips out first, o.ch = the handle that is pulled: {h:'R'|'L', at, tr, f, b, p, push}
// o.ins 'R' = the right hand puts the new one in (M1 carbine manual); o.both 'R' = the right hand does it all (BAR manual); o.first = the bolt is drawn before the change (Bren, Type 99, DP, BAR)
F.magGun=function(o){const at=o.at,O=o.out||[-.10,-.24,.03],O2=[-O[0]*1.1,O[1],O[2]+.06],f=o.f||[.55,.25,-.80],b=o.b||[-.75,-.62,-.15],c=o.ch,mh=k=>HT('mag',at.map((v,i)=>v+O[i]*k),f,b,1),rh=k=>HT('mag',[-at[0]+O2[0]*k,at[1]+O2[1]*k,at[2]+O2[2]*k],[-f[0],f[1],f[2]],[-b[0],b[1],b[2]]),hc=(k,x)=>HT(c.p||'knob',c.at.map((v,i)=>v+(i===2?c.tr*k:0)+(x?x[i]:0)),c.f||[-.55,-.1,-.83],c.b||[.55,.83,.05],c.h==='L'),T=o.top?-1:1;
 const u=o.up||[-.03,.075,-.09],g0=[[0,0,0,0,0,0,0],[.09,u[0]*.7,u[1]*.7,u[2]*.7,.10,.10,-.26*T],[.20,u[0],u[1],u[2],.16,.14,-.42*T],[.44,u[0],u[1],u[2],.15,.14,-.42*T],[.475,u[0],u[1]+.016,u[2],.19,.14,-.38*T],[.53,u[0]*.8,u[1]*.6,u[2]*.8,.10,.11,-.22*T]];
 const swap=()=>{const s={g:g0,L:[[0,null]],R:[[0,null]],mago:[[0,0],[.10,0],[.21,1],[.215,1],[.30,1],[.45,.10],[.475,0],[1,0]],ev:[[.085,'mag1'],[.46,'mag2']]};
  if(!o.ins&&!o.both)s.L=[[0,null],[.095,mh(0)],[.21,mh(1)],[.30,mh(1)],[.45,mh(.10)],[.475,mh(0)],[.52,mh(o.top?.05:.03)]];
  else{s.mago=[[0,0],[.10,0],[.21,o.both?-1:1],[.215,o.both?-1:1],[.22,-1,1],[.30,-1],[.45,-.10],[.475,0],[1,0]];s.R=(o.both?[[0,null],[.095,rh(0)],[.21,rh(1)]]:[[0,null],[.20,null]]).concat([[.30,rh(1)],[.45,rh(.10)],[.475,rh(0)],[.505,rh(.22)],[.53,rh(0)]]);if(o.ins)s.L=[[0,null],[.095,mh(0)],[.21,mh(1)],[.28,null]];s.ev.push([.53,'tap:1:.7'])}return s};
 const key=c&&(c.v||'bolt'),chT=(q,C)=>{q[key]=C;if(c.v)q.bolt=C};
 const M={pk:o.pk||.78,
 reload(n,p){const s=swap();if(!c){s.L.push([.625,o.slap],[.665,o.slap2],[.80,null],[1,null]);s.ev.push([.665,'cock2:1.1']);s.g=g0.concat([[.63,-.014,.010,0,.05,.06,-.06],[.70,-.010,.006,.022,.06,.05,-.03],[.745,-.008,0,-.008,-.01,.03,.02],[.90,0,0,0,0,0,0],[1,0,0,0,0,0,0]]);s.bolt=[[0,o.holds?1:0],[.66,o.holds?1:0],[.68,0,1],[1,0]];return s}
  if(o.first){const q=pull(hc,.07,.22,1,c.push),k=1.22,w=.27,h=c.h;for(const t of['g','L','R','mago','ev'])s[t]=warp(s[t],k,w);s.g=[[0,0,0,0,0,0,0],[.09,-.018,.010,-.06,.05,.03,.06],[.18,-.018,.008,-.035,.07,.03,.08],[.27,-.014,.008,-.05,.04,.03,.02]].concat(s.g.slice(1),[[1,0,0,0,0,0,0]]);s[h]=[[0,null]].concat(q.h,s[h].filter(x=>x[0]>.36),[[1,null]]);const e=h==='L'?'R':'L';s[e]=s[e].concat([[1,null]]);chT(s,[[0,0]].concat(q.c,[[1,0]]));s.ev=q.ev.concat(s.ev);return s}
  const q=pull(hc,.62,.22,1,c.push),h=c.h;s.g=g0.concat([[.63,-.014,.010,0,.05,.06,-.06],[.73,-.010,.006,.022,.06,.05,-.03],[.77,-.008,0,-.008,-.01,.03,.02],[.92,0,0,0,0,0,0],[1,0,0,0,0,0,0]]);const e=h==='L'?'R':'L';s[e].push([.68,null],[1,null]);if(h==='R'&&s.R.length<2)s.R.push([.50,null]);s[h]=s[h].concat(q.h,[[.93,null],[1,null]]);chT(s,[[0,0]].concat(q.c,[[1,0]]));s.ev=s.ev.concat(q.ev);return s},
 partial(){const k=1.62,s=swap();for(const t of['g','L','R','mago','ev'])s[t]=warp(s[t].filter(x=>x[0]<.6),k,0);s.g.push([1,0,0,0,0,0,0]);s.L.push([1,null]);s.R.push([1,null]);s.mago.push([1,0]);return s},
 pose(n,v){const m=n.pt.mag,a=v.mago,k=Math.abs(a),W=a<0?O2:O;m.position.set(W[0]*k,W[1]*k,W[2]*k);m.rotation.x=(o.rock||0)*Math.min(1,k*4);n.pt.bolt.position.z=(o.tr||.05)*v.bolt;if(n.pt.ch)n.pt.ch.position.z=c.tr*v.ch;if(o.more)o.more(n,v)}};return M};
// Karabiner 98k: 1110 mm, turned-down bolt, five rounds from a strip
GUN.kar98={hip:[.096,-.112,-.27],lean:[.02,.075,-.05],sight:[0,.0268,-.245,.44],muz:[0,0,-.80],eject:[.012,.022,-.09],brass:[.057,.006],kick:[.060,.16],back:11,...F.boltGun({k:[.030,-.034,.020],tr:.098,gz:-.052}),
 make(){const P=px(.000777,475,93),z=P.z,y=P.y,b=new Part(),c=new Part();
  b.use('blond',0).loft(P.st([[26,160,292,20,2.6],[45,155,311,21,2.5],[100,149,297,21.5,2.4],[200,140,258,21,2.3],[290,131,224,19,2.2],[325,139,222,17.5,2.2],[350,140,214,17,2.2],[400,119,182,18,2.4],[440,106,168,21,2.8],[500,101,166,23,3],[600,101,160,23,3],[700,101,153,22.5,2.7],[900,100,143,21,2.4],[1100,102,133,19,2.3],[1216,105,130,17.5,2.3]]),22);b.use('blue',1).loft(P.st([[18,162,290,19.5,2.6],[28,159,295,20.5,2.6]]),20,.002);
  b.use('blond',0).loft(P.st([[896,77,112,17.5,2.1],[1000,77,112,17.5,2.1],[1100,80,112,16.5,2.1]]),18);b.loft(P.st([[1124,83,112,15.5,2.1],[1222,86,112,15,2.1]]),18);
  b.use('blue',1).loft(P.st([[1100,78,135,20,2.2],[1123,79,134,19.4,2.2]]),20,.0012);b.loft(P.st([[1221,83,131,18.4,2.2],[1281,85,130,17.6,2.2]]),20,.0014);b.bar(z(1281),z(1330),y(127),y(108),.0055);b.use('grey',1).rod(0,y(118),[[z(1300),.0028],[z(1416),.0028]],8);
  b.use('blue',1).rod(0,0,[[z(706),.0128],[z(745),.0112],[z(890),.0102],[z(1000),.0086],[z(1440),.0078],[z(1447),.0066]]);b.use('black',5).rod(0,0,[[z(1446),.0040],[z(1448.5),.0040]],10);
  b.use('blue',1).loft(P.st([[651,76,112,13.6,2.2],[709,76,110,13.4,2.1]]),18);b.loft(P.st([[500,88,112,12,2.6],[512,81,112,13,2.4],[551,80,112,13,2.4]]),18);for(const s of[-1,1]){b.bar(z(545),z(656),y(112),y(s<0?92:99),.0030,s*.0118,4);b.bar(z(556),z(548),y(82),y(72),.0022,s*.0085,5,.0005)}b.bar(z(548),z(655),y(118),y(108),.012,0,6);b.use('black',1).bar(z(560),z(650),y(108),y(106),.0085,0,8,.0004);
  b.use('blue',1).bar(z(775),z(890),y(84),y(76),.0095,0,4);b.loft(P.st([[794,69,80,6,5],[830,70,80,6,5],[884,73,82,6,5]]),12);b.bar(z(808),z(796),y(77),y(69),.0088,0,4);b.use('black',5);face(b,notch(0,.0098,y(76),.0268,'V',.0044,.0058),z(791),.0022);
  b.use('blue',1).bar(z(1398),z(1442),y(87),y(78),.006,0,4);b.use('black',5);vee(b,0,.010,.0268,z(1420));for(const s of[-1,1])b.use('blue',1).wire([[s*.0078,.010,z(1420)],[s*.0105,.0225,z(1420)],[s*.0072,.0325,z(1420)],[0,.0360,z(1420)]],.0014,6);
  guard(b,z(438),z(512),y(166),y(207),z(478));b.bar(z(436),z(560),y(171),y(162),.0085,0,5);
  c.use('bright',1).rod(0,0,[[z(455),.0092],[z(560),.0086],[z(646),.0086]]);c.use('blue',1).rod(0,0,[[z(384),.0060],[z(404),.0080],[z(408),.0112],[z(450),.0112],[z(456),.0098]]);c.bar(z(430),z(415),.012,.0195,.0035,0,3);
  c.use('grey',1).wire([[.004,-.002,.021],[.018,-.013,.021],[.026,-.026,.021],[.0295,-.033,.021]],.0044,8);c.ball(.031,-.036,.021,.0080);
  const o=GUN.kar98;return {body:b,bolt:c,rounds:o.rounds(.057,.006,.024),strip:o.strip(.006),one:o.one(.057,.006,.024)}},fly(){return this.strip(.006)}};
GUN.kar98.R=REST_R(-.060,.090);GUN.kar98.L=REST_L(-.054,-.30);
// M1 carbine: 904 mm, light, 15-round magazine; the slide is pulled by hand after the last round
GUN.carbine={hip:[.096,-.112,-.27],lean:[.02,.078,-.05],sight:[0,.0255,.014,.165],muz:[0,0,-.60],eject:[.012,.022,-.06],brass:[.033,.0045,.95],kick:[.030,.075],back:18,flash:.26,...F.magGun({ins:'R',at:[-.004,-.075,-.080],tr:.052,ch:{h:'R',at:[.032,.006,-.082],tr:.052}}),
 make(){const P=px(.00064,575,122),z=P.z,y=P.y,b=new Part(),c=new Part(),m=new Part();
  b.use('walnut',0).loft(P.st([[52,181,333,19,2.6],[100,176,328,20,2.5],[200,166,301,20,2.4],[300,156,273,19,2.3],[350,151,262,18,2.2],[385,156,257,17.5,2.2],[418,156,257,17,2.2],[440,144,228,17,2.2],[480,125,205,18,2.3],[520,117,190,19.5,2.7],[560,115,181,20.5,3],[640,118,175,21,3.2],[740,120,172,21,3],[900,122,172,20,2.6],[1050,124,168,18.5,2.4],[1120,125,163,17,2.3],[1160,128,151,14,2.2]]),22);b.use('blue',1).loft(P.st([[42,183,332,18.5,2.6],[53,181,334,19.4,2.6]]),20,.002);
  b.use('walnut',0).loft(P.st([[780,92,126,15,2.1],[900,92,126,15.5,2.1],[1092,96,126,15,2.1]]),18);b.use('blue',1).loft(P.st([[1100,106,158,16.5,2.4],[1131,107,156,15.8,2.4]]),18,.0012);b.pin(.008,y(166),z(1118),.0055,.007);b.pin(-.008,y(166),z(1118),.0055,-.007);
  b.use('blue',1).rod(0,0,[[z(740),.0095],[z(1130),.0080],[z(1300),.0072],[z(1455),.0068]]);b.use('black',5).rod(0,0,[[z(1454),.0038],[z(1456),.0038]],10);b.use('blue',1).rod(0,0,[[z(1405),.0098],[z(1440),.0098]]);b.bar(z(1410),z(1436),.008,.012,.007,0,4);b.use('black',5).bar(z(1419),z(1427),.011,.0255,.0020,0,8,.0004);for(const s of[-1,1])b.loft([[z(1409),.0235,.009,.0014,5,s*.0084],[z(1424),.0300,.009,.0014,5,s*.0096],[z(1439),.0225,.009,.0014,5,s*.0084]],10,.0005);
  b.use('park',1).loft(P.st([[519,116,126,9,2.6],[540,105,126,13,2.8],[600,102,126,14.5,3.4]]),18);for(const s of[-1,1])b.bar(z(596),z(742),y(126),y(s<0?103:112),.0030,s*.0125,4);b.loft(P.st([[734,92,126,14.5,2.4],[779,90,126,14.8,2.3]]),18);b.bar(z(600),z(738),y(130),y(121),.0125,0,6);
  b.bar(z(546),z(594),y(106),y(97),.0125,0,4);for(const s of[-1,1])b.loft(P.st([[552,80,100,2.2,3,s*9.8],[566,74,100,2.6,2.6,s*9.8],[580,82,100,2.2,3,s*9.8]]),12);b.pin(.011,y(86),z(566),.007,.007);b.use('black',5);face(b,dome(0,.0080,y(100),.0335),.014,.0020,[circ(0,.0255,.0050)]);b.bar(.016,.012,y(100),.0150,.003,0,5,.0006);
  guard(b,z(550),z(655),y(180),y(224),z(588));b.bar(z(545),z(740),y(184),y(174),.0105,0,6);
  c.use('bright',1).loft(P.st([[604,104,121,8,2.2],[726,104,121,8.4,2.2]]),14);c.use('blue',1).loft(P.st([[738,107,123,3,4,16.5],[900,109,122,2.8,4,17],[912,114,122,2.4,4,16.5]]),12,.001);c.loft(P.st([[698,106,120,3.2,3,16],[708,105,121,4.4,3,18.5],[742,107,122,3.2,3.4,16.5]]),12);c.loft(P.st([[699,104,117,3,2.6,24],[707,103,118,5,2.4,26],[715,104,117,3,2.6,24]]),12);
  m.use('blue',1).loft([[z(664),y(172),y(276),.0088,5],[z(734),y(172),y(276),.0088,5]],16,.0014);for(const s of[-1,1])for(const x of[680,718])m.bar(z(x-3),z(x+3),y(268),y(182),.0008,s*.0092,3,.0004);m.bar(z(662),z(736),y(279),y(273),.0096,0,5,.0008);m.round(0,y(170)-.001,z(668),.033,.0045,.011);
  return {body:b,bolt:c,mag:m}}};
GUN.carbine.R=REST_R(-.052,.072);GUN.carbine.L=REST_L(-.052,-.235);
// ---------- machine guns ----------
const put=(a,b,f)=>{const n=a.p.length/3;for(let i=0;i<b.p.length;i+=3){a.p.push(...f(b.p[i],b.p[i+1],b.p[i+2]));const o=f(0,0,0),q=f(b.n[i],b.n[i+1],b.n[i+2]);a.n.push(q[0]-o[0],q[1]-o[1],q[2]-o[2])}a.c.push(...b.c);a.k.push(...b.k);for(const i of b.i)a.i.push(i+n);return a};
const holes=(b,z0,z1,n,y0,x,r)=>{b.use('black',5);for(let i=0;i<n;i++)b.pin(x,y0,z0+(z1-z0)*(i+.5)/n,r,Math.sign(x)*.0009)};
const slots=(b,z0,z1,n,y,x,h)=>{b.use('black',5);for(let i=0;i<n;i++){const a=z0+(z1-z0)*(i+.14)/n,c=z0+(z1-z0)*(i+.86)/n;b.bar(a,c,y-h,y+h,.0010,x,2.6,.0004)}};
// one solid grip, leaning along its own line, let into the receiver above and a little fuller where the palm lies
const pgrip=(b,z0,y0,z1,y1,w,hd,hb)=>{const g=new Part();g.col=b.col;g.kd=b.kd;const L=y0-y1,k=(z1-z0)/L,hf=hd,hr=hb||hd,S=[[-.014,.92],[0,.96],[L*.22,1.0],[L*.5,1.07],[L*.78,1.02],[L,1.06]];g.loft(S.map(([t,q])=>[t,hr*q,-hf*q,w*(.94+.10*q*(t>0?1:.7)),2.6]),20,.003);return put(b,g,(x,u,t)=>[x,y0-t,z0+t*k+u])};
// a long hole with round ends in sheet metal on the side x: pressed rim, dark inside, a strip of the barrel behind it
const pill=(b,z0,z1,y,h,x,rim,bar)=>{const s=Math.sign(x),o=q=>{const P=[],a=Math.min(z0,z1)+h,c=Math.max(z0,z1)-h;for(let i=0;i<=6;i++){const t=-Math.PI/2+i/6*Math.PI;P.push([c+Math.cos(t)*(h+q),y+Math.sin(t)*(h+q)])}for(let i=0;i<=6;i++){const t=Math.PI/2+i/6*Math.PI;P.push([a+Math.cos(t)*(h+q),y+Math.sin(t)*(h+q)])}return P};if(rim)b.use(rim,1).plate(o(.0016),x,.0009,.0004);b.use('black',5).plate(o(0),x+s*.0005,.0009,.0003);if(bar)b.use('grey',1).bar(Math.min(z0,z1)+h*.7,Math.max(z0,z1)-h*.7,y-h*.42,y+h*.42,.0008,x+s*.0009,3,.0005)};
const bipod=(b,z0,z1,y,w)=>{const l=z1-z0,x=w*.4;b.legs={at:[0,y,z0],w,p:[-1,1].map(s=>new Part().use('blue',1).wire([[0,0,0],[s*x,-.008,l*.1],[s*x,-.010,l]],.0050,8).bar(l-.012,l+.022,-.022,-.004,.0075,s*x,3))};b.use('blue',1);b.bar(z0-.012,z0+.014,y,y+.022,w*.75,0,4)};
// rounds side by side along a curve, the one in the feed first: o {l,r,b} the cartridge, p the distance, link 'metal' or 'cloth'
const chain=(pts,n,o)=>{const q=new Part(),c=new window.THREE.CatmullRomCurve3(pts.map(v=>new window.THREE.Vector3(...v)),false,'centripetal'),L=c.getLength();for(let i=0;i<n;i++){const t=Math.min(1,i*o.p/L),v=c.getPointAt(t),d=c.getTangentAt(t);q.round(v.x,v.y,v.z,o.l,o.r,o.b);if(o.link==='cloth'){q.use('white',3);const h=o.p*.52,e=[-d.y,d.x];for(const s of[-1,1]){const P=[],I=[];for(const u of[-1,1])for(const z of[-.014,-.046])P.push([v.x+d.x*h*u+e[0]*s*o.r*(1.15),v.y+d.y*h*u+e[1]*s*o.r*1.15,v.z+z]);I.push(0,1,2,2,1,3,0,2,1,1,2,3);q.add(P,I,P.map(()=>[e[0]*s,e[1]*s,0]))}}else{q.use('grey',1);q.rod(v.x,v.y,[[v.z-.016,o.r*1.2],[v.z-.030,o.r*1.2]],8);q.bar(v.z-.018,v.z-.026,v.y+d.y*o.p*.5-.002,v.y+d.y*o.p*.5+.002,o.p*.35,v.x+d.x*o.p*.5,3,.0005)}if(!i)q.per=q.i.length}return q};
// Belt guns: cover up, old box away, new box on, belt in, cover shut, handle pulled. o.hinge [y,z], o.latch [x,y,z], o.feed [x,y,z], o.box = where the hand holds the box
F.beltGun=function(o){const ang=o.ang||-1.12,[hy,hz]=o.hinge,up=(p,k)=>{const a=ang*k,c=Math.cos(a),s=Math.sin(a),y=p[1]-hy,z=p[2]-hz;return [p[0],hy+y*c-z*s,hz+y*s+z*c]},lh=k=>HT('pinch',up(o.latch,k),[.66,-.40,-.64],[.42,.88,-.20],1),O=o.out||[-.16,-.24,.06],
  bx=k=>HT('mag',o.box.map((v,i)=>v+O[i]*k),[.62,.20,-.76],[-.62,-.76,-.10],1),fd=(x,y)=>HT('belt',[o.feed[0]-.030+x,o.feed[1]+.004+y,o.feed[2]-.03],[.80,-.22,-.56],[.18,.96,-.10],1),c=o.ch,hc=(k,x)=>HT(c.p||'knob',c.at.map((v,i)=>v+(i===2?c.tr*k:0)+(x?x[i]:0)),c.f||[-.50,.10,-.86],c.b||[.86,.50,.05]);
 const u=o.up||[-.040,.012,-.19],elL=new window.THREE.Vector3(-.62,-.42,-.36),g=[[0,0,0,0,0,0,0],[.08,u[0]*.7,u[1]*.7,u[2]*.7,.10,-.04,.04],[.18,u[0],u[1],u[2],.16,-.10,.10],[.50,u[0],u[1],u[2],.15,-.10,.10],[.655,u[0],u[1]+.008,u[2],.17,-.10,.10],[.69,u[0],u[1]-.022,u[2],.10,-.09,.08],[.74,u[0]*.8,u[1]*.7,u[2]*.8,.10,-.04,.05]];
 const L=[[0,null],[.09,lh(0)],[.17,lh(1)],[.245,bx(0)],[.30,bx(1)],[.36,bx(1)],[.445,bx(0)],[.50,fd(-.035,.030)],[.565,fd(0,0)],[.64,lh(1.02)],[.685,lh(0)],[.72,lh(.02)]];
 // the belt itself, squeezed into the time from a to b
 const feed=(a,b)=>{const k=(b-a)/.745,q=t=>warp(t,k,a);return {elL,g:q(g),L:q(L),cover:q([[0,0],[.095,0],[.17,1],[.645,1],[.685,0,1],[.74,0]]),mago:q([[0,0],[.25,0],[.30,1],[.36,1],[.445,0],[.74,0]]),belt:q([[0,1],[.32,1],[.33,0,1],[.49,0],[.565,1],[.74,1]]),seen:q([[0,0],[.33,0],[.331,1,1],[.74,1]]),ev:q([[.10,'cover1'],[.27,'mag1:.85'],[.44,'mag2:.8'],[.50,'belt'],[.565,'click:.9'],[.67,'cover2']])}};
 const end=r=>{for(const k of['cover','mago','belt','seen'])r[k].push([1,k==='belt'||k==='seen'?1:0]);r.g.push([1,0,0,0,0,0,0]);r.L.push([1,null]);return r};
 // the handle after the belt: n pulls from a on
 const last=(r,a,b,n)=>{const q=pull(hc,a+.02,b-a-.05,n,o.ch.push);r.g.push([a+.03,-.030,.012,-.07,.05,.02,.04],[(a+b)/2,-.026,.010,-.045,.07,.02,.06],[b-.04,-.016,.002,-.05,0,.02,0]);r.L.push([a+.08,null]);r.R=[[0,null],[a-.06,null]].concat(q.h,[[Math.min(.99,b+.05),null],[1,null]]);r.ch=[[0,0]].concat(q.c,[[1,0]]);r.ev=r.ev.concat(q.ev);return end(r)};
 const M={
 reload(n,p){if(o.first){const r=feed(.21,.95),q=pull(hc,.045,.17,1,o.ch.push);r.g=[[0,0,0,0,0,0,0],[.06,-.030,.012,-.10,.05,.02,.04],[.13,-.026,.010,-.07,.08,.02,.07],[.21,-.028,.010,-.11,.05,.0,.04]].concat(r.g.slice(1));r.R=[[0,null]].concat(q.h,[[.29,null],[1,null]]);r.ch=[[0,0]].concat(q.c,[[1,0]]);r.ev=q.ev.concat(r.ev);return end(r)}
  return last(feed(0,o.pulls>1?.66:.72),o.pulls>1?.66:.72,.95,o.pulls||1)},
 // rounds left in the belt: an open-bolt gun is still cocked; the .30 cal needs one pull to take hold of the new belt
 partial(){return o.pulls>1?last(feed(0,.78),.78,.96,1):end(feed(0,.94))},
 pose(n,v,p){const a=ang*v.cover,c=Math.cos(a),s=Math.sin(a),pt=n.pt;pt.cover.rotation.x=a;pt.cover.position.set(0,hy-hy*c+hz*s,hz-hy*s-hz*c);const k=v.mago;if(pt.mag)pt.mag.position.set(O[0]*k,O[1]*k,O[2]*k);
  const w=v.rl?v.belt:1,full=v.rl&&v.seen,m=pt.belt,q=full?99:v.mag;m.visible=q>0;m.geometry.setDrawRange(0,Math.min(o.n||12,q)*n.def._m.belt.per);m.position.set(O[0]*k*.9-.035*(1-w)+(v.rl?0:(p.gN%2)*.006),O[1]*k*.9+.030*(1-w),O[2]*k*.9);if(v.rl&&(k>.6||!full&&v.mag<=0))m.visible=false;
  if(pt.ch)pt.ch.position.z=c?o.ch.tr*v.ch:0;if(pt.ch)pt.ch.position.z=o.ch.tr*v.ch;if(pt.bolt)pt.bolt.position.z=(o.tr||.05)*(v.rl?0:v.bolt);if(o.more)o.more(n,v,p)}};
 M.pk=o.pulls>1?.92:.80;return M};
const MG={kick:[.030,.030],back:22,flash:.40,brass:[.057,.006],ejv:[.35,-1.3,-.2]};
// MG 42: 1220 mm, pressed steel, 50-round belt in a drum on the left side
GUN.mg42={hip:[.125,-.150,-.30],lean:[.02,.075,-.04],sight:[0,.0560,-.225,.40],muz:[0,0,-.80],eject:[.0,-.06,-.06],...MG,...F.beltGun({hinge:[.022,-.172],latch:[-.006,.036,-.006],feed:[-.030,.004,-.080],box:[-.075,-.085,-.115],n:9,ch:{at:[.034,-.022,-.105],tr:.085,push:1}}),
 make(){const P=px(.00098,575,547),z=P.z,y=P.y,b=new Part(),c=new Part(),m=new Part(),h=new Part();
  // butt: dark brown, a fish tail with a hook for the hand under it
  b.use('brown',0).loft(P.st([[134,522,678,17,2.8],[150,526,684,19,2.8],[172,533,672,20,2.8],[186,538,640,20,2.7],[200,543,636,20,2.6],[214,546,646,20,2.6],[232,549,630,20.5,2.6],[258,551,612,21,2.7],[300,551,606,21.5,3]]),22,.004);b.use('bright',1).loft(P.st([[299,548,608,22.6,3],[309,548,608,22.6,3]]),16,.0008);
  // receiver: folded sheet steel with flat sides, a rib along it and round rivets
  b.use('steel',1).loft(P.st([[309,549,606,22.5,3.6],[430,545,610,24,4.4],[520,532,612,25,5],[600,528,612,25.5,5.5],[745,528,612,25.5,5.5]]),24);for(const s of[-1,1]){b.use('steel',1).bar(z(330),z(560),y(600),y(592),.0016,s*(.0236),4,.0008);for(const x of[395,475,555])b.pin(s*.0245,y(574),z(x),.0042,s*.0026)}
  b.bar(z(738),z(758),y(615),y(524),.0275,0,5);
  // barrel jacket: square with cut corners, one round hole and six long ones, the barrel behind them; the right side is open for the barrel change
  b.loft(P.st([[752,526,592,25,3.6],[850,527,590,24.6,3.6],[1250,531,584,23.4,3.6],[1272,536,578,20,3],[1292,540,563,16,2.4]]),24);
  for(let i=0;i<6;i++){const q=874+i*58;pill(b,z(q),z(q+44),y(556),.0098,-.0243+i*.0002,'steel',1)}pill(b,z(1222),z(1242),y(556),.0098,-.0232,'steel',0);pill(b,z(842),z(1180),y(556),.0098,.0240,'steel',1);for(const q of[1194,1222])pill(b,z(q),z(q+20),y(556),.0090,.0232,'steel',0);
  // recoil booster: ribbed ring, then the cone
  b.use('steel',1).rod(0,0,[[z(1284),.0165],[z(1300),.0190],[z(1312),.0215],[z(1318),.0215],[z(1320),.0185],[z(1326),.0185],[z(1328),.0215],[z(1334),.0215],[z(1336),.0180],[z(1342),.0180],[z(1344),.0205],[z(1350),.0205],[z(1354),.0150],[z(1364),.0155],[z(1391),.0225]],18);b.use('black',5).rod(0,0,[[z(1390),.0165],[z(1392.2),.0165]],14);
  // sights
  b.use('blue',1).bar(z(782),z(872),y(530),y(516),.0085,0,4);b.loft(P.st([[790,508,518,6,5],[868,512,518,6,5]]),10);b.bar(z(812),z(800),y(518),y(500),.0095,0,4);b.use('black',5);face(b,notch(0,.0098,y(512),.0560,'V',.0044,.0058),z(805),.0022);
  b.use('blue',1).bar(z(1200),z(1222),y(530),y(516),.007,0,4);b.bar(z(1207),z(1215),y(520),.0440,.0034,0,5,.0006);b.use('black',5);vee(b,0,.0430,.0560,z(1211));
  b.bar(z(620),z(742),y(570),y(548),.031,0,4.5);b.use('black',5).bar(z(632),z(735),y(561),y(551),.0316,0,5,.0006);
  // grip and trigger
  b.use('blue',1).loft(P.st([[440,606,626,12,4],[612,606,624,12,4]]),12);b.use('red',5);pgrip(b,z(529),y(614),z(490),y(722),.0145,.0185,.0190);for(const s of[-1,1])b.use('grey',1).pin(s*.0152,y(690),z(500),.0040,s*.0014);guard(b,z(548),z(612),y(622),y(660),z(585));
  bipod(b,z(1215),z(800),y(602),.013);
  // feed cover: wide and flat over the belt, sloping down to its catch at the back, two pressed ribs along it
  c.use('steel',1).loft(P.st([[540,535,556,18,4],[556,528,556,21,4.6],[600,516,556,25.5,5],[640,512,556,27,5.5],[752,513,556,27,5.5]]),24,.003);for(const s of[-1,1]){c.loft(P.st([[606,513.5,518,4,3,s*13],[640,508.5,516,4.5,3,s*13],[742,509.5,516,4.5,3,s*13]]),12,.0012);for(const x of[655,700,738])c.pin(s*.0268,y(530),z(x),.0036,s*.0018)}
  c.use('black',5).bar(z(536),z(554),y(541),y(529),.0125,0,4);c.use('steel',1).bar(z(660),z(745),y(547),y(540),.012,-.030,4,.0012);
  // the drum with the belt
  m.use('od',1).rod(-.075,-.075,[[-.052,.0500],[-.055,.0530],[-.062,.0530],[-.064,.0505],[-.118,.0505],[-.120,.0530],[-.127,.0530],[-.130,.0500]],22);m.use('grey',1).rod(-.075,-.075,[[-.046,.014],[-.053,.014]],12);m.bar(-.075,-.107,-.040,-.014,.010,-.052,4);m.use('blue',1).wire([[-.075,-.128,-.075],[-.075,-.141,-.080],[-.075,-.141,-.102],[-.075,-.128,-.107]],.0024,6);
  h.use('blue',1).bar(z(668),z(690),y(576),y(562),.004,.030,4);h.use('black',5).ball(.038,-.022,-.105,.0085,.0095,.0075);
  return {body:b,cover:c,mag:m,ch:h,belt:chain([[.004,.004,-.066],[-.030,.004,-.066],[-.052,-.004,-.066],[-.062,-.024,-.066],[-.066,-.060,-.066]],7,{l:.057,r:.006,b:.024,p:.0142})}}};
GUN.mg42.R=PIST(-.088,.062);GUN.mg42.L=REST_L(-.066,-.345,.004);
// M1919A6: 1346 mm, .30 cal, cloth belt of 100 from a steel box, shoulder stock and a grip at the back
GUN.m1919={hip:[.130,-.158,-.32],lean:[.02,.075,-.04],sight:[-.014,.0720,-.020,.305],muz:[0,0,-.99],eject:[0,-.07,-.20],...MG,brass:[.063,.0058],back:19,kick:[.034,.034],...F.beltGun({hinge:[.040,-.335],latch:[0,.050,-.040],feed:[-.032,.012,-.215],box:[-.095,-.120,-.245],n:12,ang:-1.0,pulls:2,ch:{at:[.046,-.004,-.150],tr:.10}}),
 make(){const b=new Part(),c=new Part(),m=new Part(),h=new Part(),q=new Part();
  b.use('park',1).loft([[-.012,.036,-.066,.0265,7],[-.350,.036,-.066,.0265,7]],20,.0014);b.loft([[-.345,.030,-.034,.0245,3.4],[-.372,.026,-.027,.0235,2.4]],18);for(const s of[-1,1]){for(const [zz,yy]of[[-.03,.022],[-.03,-.052],[-.11,-.054],[-.19,-.054],[-.27,-.054],[-.33,.02],[-.33,-.052]])b.pin(s*.0262,yy,zz,.0038,s*.0016);b.bar(-.02,-.345,-.047,-.041,.0010,s*.0268,3,.0004)}
  b.use('black',5).bar(-.085,-.190,-.009,.001,.0010,.0266,3,.0004);b.bar(-.198,-.250,.000,.026,.0010,-.0266,5,.0004);b.bar(-.198,-.250,.000,.026,.0010,.0266,5,.0004);b.use('park',1).bar(-.196,-.252,-.008,-.001,.011,-.034,4);
  b.rod(0,0,[[-.368,.0225],[-.380,.0190],[-.900,.0190],[-.905,.0205],[-.945,.0205]],18);for(const [y,x]of[[0,.0186],[0,-.0186]])holes(b,-.40,-.885,14,y,x,.0052);for(const s of[-1,1]){for(let i=0;i<14;i++){const z=-.417-i*.0346;b.use('black',5);const a=.92;put(b,new Part().use('black',5).pin(.0186,0,z,.0052,.0009),(x,y,zz)=>[(x*Math.cos(a))*s-y*Math.sin(a)*s,x*Math.sin(a)+y*Math.cos(a),zz])}}
  b.use('blue',1).rod(0,0,[[-.940,.0120],[-.955,.0110],[-.985,.0185],[-.990,.0185]],14);b.use('black',5).rod(0,0,[[-.989,.0130],[-.991,.0130]],12);
  // sights: leaf at the back, blade at the front of the box
  b.use('park',1).bar(-.013,-.027,.034,.050,.009,-.014,4);face(b,box(-.014,.0100,.044,.106),-.0215,.0015,[box(-.014,.0066,.0640,.1005,.0008)]);b.use('black',5);face(b,box(-.014,.0112,.0625,.0815),-.0185,.0018,[circ(-.014,.0720,.0056)]);b.use('park',1).pin(-.023,.054,-.020,.0065,-.007);
  b.bar(-.335,-.352,.034,.056,.006,-.014,4);b.use('black',5).bar(-.340,-.347,.054,.0720,.0018,-.014,8,.0004);
  // stock and grip
  b.use('park',1).bar(-.006,-.020,-.060,.030,.024,0,6);b.use('black',5).loft([[.055,-.030,-.052,.0125,2.8,0],[.047,-.052,-.076,.0135,2.8,0]],10);pgrip(b,.030,-.036,.052,-.134,.0140,.0170);guard(b,.022,-.035,-.062,-.094,-.008);b.use('park',1).bar(.075,-.012,-.034,-.018,.013,0,4);
  b.wire([[0,-.022,.070],[0,-.018,.16],[0,-.014,.235]],.0095,10);b.wire([[0,-.030,.070],[0,-.060,.16],[0,-.105,.235]],.0080,10);b.bar(.228,.246,-.128,.012,.018,0,4);
  bipod(b,-.90,-.47,-.034,.013);b.use('park',1).wire([[0,.020,-.40],[.0,.044,-.405],[0,.050,-.43],[0,.050,-.50],[0,.044,-.52],[0,.020,-.525]],.0035,8);
  c.use('park',1).loft([[-.082,.047,.034,.0255,7],[-.338,.047,.034,.0255,7]],18,.0016);c.bar(-.030,-.084,.035,.041,.024,0,7);c.bar(-.030,-.044,.038,.050,.012,0,4);c.bar(-.150,-.290,.046,.050,.011,0,5);for(const s of[-1,1])c.pin(s*.025,.040,-.330,.005,s*.004);
  m.use('od',1).bar(-.145,-.335,-.185,-.040,.040,-.095,8,.0025);m.bar(-.142,-.338,-.052,-.042,.042,-.095,8,.0015);m.bar(-.142,-.338,-.176,-.170,.0412,-.095,8,.001);m.use('park',1).bar(-.144,-.140,-.110,-.050,.012,-.095,4);m.bar(-.20,-.26,-.055,-.040,.030,-.045,5);
  h.use('park',1).bar(-.143,-.157,-.012,.004,.004,.030,4);h.rod(0,0,[[0,.0062],[.03,.0066],[.034,.0085],[.042,.0085]],12);const hh=new Part();hh.use('park',1).bar(-.143,-.157,-.012,.004,.004,.030,4);put(hh,new Part().use('park',1).rod(0,0,[[0,.0062],[.022,.0062],[.026,.0088],[.034,.0080]],12),(x,y,z)=>[.028+z,-.004+y,-.150-x]);
  return {body:b,cover:c,mag:m,ch:hh,belt:chain([[.004,.012,-.196],[-.040,.012,-.196],[-.068,.004,-.196],[-.084,-.018,-.196],[-.092,-.060,-.196]],9,{l:.063,r:.0058,b:.021,p:.0150,link:'cloth'})}}};
GUN.m1919.R=PIST(-.078,.040);GUN.m1919.L=REST_L(-.058,-.44,.0);
// M60: 1105 mm, black plastic, metal belt of 100 out of a bag on the left
GUN.m60={hip:[.125,-.152,-.30],lean:[.02,.075,-.04],sight:[0,.0860,-.105,.38],muz:[0,0,-.785],eject:[.036,-.004,-.06],...MG,brass:[.051,.0059],ejv:[1.7,.5,-.1],...F.beltGun({hinge:[.030,-.092],latch:[.004,.050,.118],feed:[-.034,.012,-.020],box:[-.085,-.110,-.045],n:10,ang:-1.15,first:1,ch:{at:[.040,-.016,-.020],tr:.085,push:1}}),
 make(){const P=px(.0009,475,202),z=P.z,y=P.y,b=new Part(),c=new Part(),m=new Part(),h=new Part();
  b.use('black',5).loft(P.st([[108,156,320,17,3],[140,158,332,20,3],[175,164,312,21,2.8],[215,168,276,21.5,2.8],[258,170,268,22,3]]),20);for(let i=0;i<5;i++)for(const s of[-1,1])b.bar(z(128),z(212-i*5),y(196+i*17),y(190+i*17),.0010,s*.0212,3,.0004);b.use('blue',1).loft(P.st([[104,150,325,18,3],[112,150,328,18,3]]),16);
  b.use('park',1).loft(P.st([[256,180,268,23,5],[560,180,266,24,5]]),20);b.bar(z(438),z(542),y(318),y(200),.027,0,7);b.bar(z(462),z(520),y(262),y(206),.004,.0265,6);b.use('blue',1).bar(z(545),z(562),y(270),y(170),.0265,0,5);
  b.use('black',5).loft(P.st([[560,196,278,25,2.7],[600,192,280,26.5,2.6],[860,192,278,25.5,2.6],[892,198,270,23,2.6]]),20);for(let i=0;i<15;i++)for(const s of[-1,1])b.bar(z(588+i*17),z(596+i*17),y(262),y(214),.0014,s*.0262,3,.0005);
  b.use('blue',1).loft(P.st([[566,172,200,14,3.4],[892,176,200,13,3.4]]),14);b.use('black',5);for(let i=0;i<11;i++)b.bar(z(690+i*17),z(699+i*17),y(177),y(171.5),.0055,0,3,.0004);
  b.use('blue',1).rod(0,0,[[z(885),.0125],[z(1010),.0115],[z(1015),.0140],[z(1030),.0140],[z(1034),.0110],[z(1185),.0100],[z(1190),.0135],[z(1240),.0135],[z(1244),.0100],[z(1335),.0100],[z(1342),.0088]]);b.use('black',5).rod(0,0,[[z(1341),.0045],[z(1343),.0045]],10);
  b.use('blue',1).rod(0,y(244),[[z(885),.0140],[z(1075),.0140],[z(1080),.0100],[z(1165),.0095]]);bipod(b,z(1215),z(905),y(262),.015);b.bar(z(1010),z(1030),y(244),y(202),.006);
  // sights
  b.bar(z(566),z(606),y(178),y(160),.012,0,4);face(b,box(0,.0098,y(168),.1190,.002),z(586),.0020,[box(0,.0066,.0785,.1130,.0010)]);b.use('black',5);face(b,notch(0,.0135,.0700,.0860,'[',.0042,.0066),z(582),.0025);b.pin(.0125,y(140),z(586),.006,.006);
  b.use('blue',1).loft(P.st([[1185,150,192,3,3],[1200,150,192,3,3],[1240,186,192,3,3]]),10);b.use('black',5).loft([[z(1190),.0860,.040,.0026,8],[z(1204),.0840,.040,.0030,8]],16,.0004);
  b.use('black',5);pgrip(b,z(452),y(276),z(430),y(385),.0145,.0165,.0180);b.use('blue',1).bar(z(410),z(540),y(278),y(262),.013,0,4);guard(b,z(458),z(532),y(276),y(330),z(490));
  c.use('blue',1).loft(P.st([[342,170,184,21,4.6],[380,156,184,23,4.8],[410,150,184,24,4.8],[545,150,184,24.5,4.8],[572,158,184,22,4.6]]),18);c.bar(z(420),z(536),y(152),y(147),.014,0,5);c.bar(z(345),z(362),y(168),y(158),.010,.016,4);for(const s of[-1,1])c.pin(s*.0225,.030,z(568),.005,s*.004);
  b.use('park',1).bar(z(440),z(530),y(196),y(184),.014,-.032,5);
  m.use('od',3).bar(.030,-.105,-.165,-.045,.036,-.082,4.4,.006);m.use('leather',3).bar(.032,-.107,-.080,-.050,.0375,-.082,4.4,.004);m.use('grey',1).pin(-.120,-.078,-.037,.005,-.003);
  put(h,new Part().use('blue',1).rod(0,0,[[0,.0058],[.020,.0058],[.024,.0075],[.034,.0070]],12),(x,yy,zz)=>[.022+zz,-.016+yy,-.020-x]);h.bar(-.006,-.034,-.024,-.008,.003,.0255,4);
  return {body:b,cover:c,mag:m,ch:h,belt:chain([[.004,.014,.008],[-.040,.014,.008],[-.064,.008,.008],[-.078,-.012,.008],[-.082,-.055,.008]],8,{l:.051,r:.0059,b:.020,p:.0148})}}};
GUN.m60.R=PIST(-.096,.050);GUN.m60.L=REST_L(-.095,-.235,.004);
// RPD: 1037 mm, the belt of 100 rides in a drum under the gun
GUN.rpd={hip:[.120,-.142,-.29],lean:[.02,.075,-.045],sight:[0,.0560,-.115,.36],muz:[0,0,-.75],eject:[0,-.05,-.09],...MG,brass:[.039,.0056],...F.beltGun({hinge:[.034,-.190],latch:[0,.044,.042],feed:[-.030,.006,-.110],box:[-.050,-.140,-.135],out:[-.14,-.18,.04],n:4,ang:-1.1,first:1,ch:{at:[.034,-.018,-.050],tr:.085,push:1}}),
 make(){const P=px(.000745,445,163),z=P.z,y=P.y,b=new Part(),c=new Part(),m=new Part(),h=new Part();
  b.use('walnut',0).loft(P.st([[56,250,312,16,2.8],[80,158,318,19,2.8],[130,157,318,20,2.7],[190,157,310,20,2.6],[215,157,270,20,2.5],[250,157,232,20,2.5],[292,158,212,19,2.6]]),20);b.use('blue',1).loft(P.st([[290,157,212,20,3],[340,148,206,20,3.4],[368,114,204,21,4]]),18);
  b.loft(P.st([[366,128,204,21.5,5],[560,128,204,22,5],[716,120,202,22,5]]),20);b.bar(z(560),z(700),y(204),y(112),.0225,0,6);for(const [xx,yy]of[[400,190],[480,190],[550,138],[690,185]])for(const s of[-1,1])b.pin(s*.0218,y(yy),z(xx),.0036,s*.0014);
  b.use('walnut',0).loft(P.st([[716,122,222,22,2.6],[735,110,230,25,2.5],[765,118,222,24.5,2.4],[800,132,214,23.5,2.4],[840,128,216,23.5,2.4],[872,110,228,25,2.5],[894,120,226,23,2.6]]),20);b.use('blue',1).bar(z(890),z(908),y(275),y(140),.014,0,3.4);
  b.rod(0,0,[[z(890),.0128],[z(1130),.0112],[z(1140),.0095],[z(1350),.0090],[z(1354),.0125],[z(1430),.0125],[z(1434),.0095],[z(1447),.0090]]);b.use('black',5).rod(0,0,[[z(1446),.0042],[z(1448.5),.0042]],10);b.use('blue',1).rod(0,y(212),[[z(895),.0145],[z(1150),.0140],[z(1330),.0125],[z(1335),.0155],[z(1395),.0155]]);b.bar(z(1355),z(1385),y(205),y(165),.007);bipod(b,z(1340),z(950),y(238),.014);
  b.bar(z(1010),z(1030),y(152),y(140),.007);b.bar(z(1390),z(1425),y(152),y(128),.0075,0,4);b.use('black',5).loft([[z(1402),.0560,.030,.0020,5],[z(1412),.0560,.030,.0020,5]],10,.0004);b.use('blue',1);cup(b,0,.0545,z(1407),.0110);
  b.bar(z(575),z(690),y(116),y(103),.0125,0,4);b.loft(P.st([[590,96,106,8,5],[682,101,106,8,5]]),10);b.bar(z(596),z(586),y(102),.0500,.0105,0,4);b.use('black',5);face(b,notch(0,.0105,.0400,.0560,'[',.0036,.0052),z(597),.0025);
  b.use('walnut',0);pgrip(b,z(404),y(198),z(356),y(322),.0135,.0175);guard(b,z(425),z(518),y(202),y(240),z(450));
  c.use('blue',1).loft(P.st([[372,112,130,19,4.4],[560,111,130,20.5,4.6],[706,110,126,20.5,4.6]]),18);c.bar(z(385),z(540),y(113),y(108),.009,0,5);c.bar(z(372),z(384),y(118),y(106),.013,0,4);
  m.use('blue',1).rod(.004,-.140,[[-.094,.0790],[-.098,.0850],[-.108,.0850],[-.111,.0825],[-.158,.0825],[-.161,.0850],[-.171,.0850],[-.175,.0790]],26);m.rod(.004,-.140,[[-.089,.018],[-.096,.018]],14);m.rod(.004,-.140,[[-.0925,.052],[-.096,.052]],20);m.bar(-.110,-.160,-.066,-.036,.017,-.004,5);
  put(h,new Part().use('blue',1).rod(0,0,[[0,.0055],[.018,.0055],[.022,.0072],[.032,.0068]],12),(x,yy,zz)=>[.018+zz,-.018+yy,-.050-x]);
  return {body:b,cover:c,mag:m,ch:h,belt:chain([[.004,.010,-.092],[-.030,.008,-.092],[-.036,-.014,-.092],[-.030,-.045,-.092]],4,{l:.039,r:.0056,b:.015,p:.0142})}}};
GUN.rpd.R=PIST(-.078,.050);GUN.rpd.L=REST_L(-.075,-.262,.006);
// Magazine on top. Bren: 1156 mm, sights on the left side
// a curved magazine standing on the gun: one smooth sheet-metal body with ribs, leaning forward toward the top
const curveMag=(m,z0,lean,y0,h,w)=>{const mid=t=>[z0+lean*t*t,y0+h*t],ed=(t,s,k)=>{const [z,y]=mid(t),a=Math.atan2(2*lean*t,h),r=.043*s*(k||1);return [z+Math.cos(a)*r,y-Math.sin(a)*r]},T=[0,.12,.25,.38,.5,.62,.75,.88,1];m.use('blue',1).plate(T.map(t=>ed(t,-1)).concat(T.slice().reverse().map(t=>ed(t,1))),0,w,.0025);
 for(const s of[-1,1])for(const k of[-.45,.45])m.wire(T.map(t=>{const [z,y]=ed(t*.94+.03,k);return [s*(w-.0002),y,z]}),.0016,6);const c=ed(1,-1.06),d=ed(1,1.06),e=ed(1.05,1.06),f=ed(1.05,-1.06);m.plate([c,d,e,f],0,w+.0012,.0015)};
GUN.bren={hip:[.120,-.158,-.30],lean:[.02,.075,-.04],sight:[-.034,.0400,.110,.20],muz:[0,0,-.83],eject:[0,-.07,-.09],...MG,brass:[.056,.0058],...F.magGun({top:1,at:[-.018,.095,-.080],out:[-.13,.05,.14],rock:.35,f:[.62,-.10,-.78],b:[-.74,.55,-.30],up:[-.05,-.02,-.10],tr:.05,first:1,ch:{push:1,h:'R',at:[.036,-.036,-.070],tr:.10,v:'ch',f:[-.50,.10,-.86],b:[.86,.50,.05]}}),
 make(){const P=px(.00087,470,460),z=P.z,y=P.y,b=new Part(),m=new Part(),h=new Part();
  b.use('dark',0).loft(P.st([[106,484,606,18,2.8],[140,486,598,20,2.7],[190,488,578,20,2.6],[225,496,560,19.5,2.6],[270,492,550,19.5,2.8],[322,488,548,20,3]]),20);b.use('blue',1).loft(P.st([[95,480,612,18.5,2.8],[107,480,612,19.5,2.8]]),18);b.bar(z(200),z(330),y(520),y(500),.0215,0,4);
  b.loft(P.st([[318,450,546,19,5],[420,440,546,20.5,5],[640,438,544,21,5],[700,446,542,20,5]]),20);b.bar(z(480),z(615),y(448),y(424),.0225,0,6);b.loft(P.st([[620,428,450,14,3],[745,440,452,12,3]]),12);for(const [xx,yy]of[[350,470],[440,470],[600,470],[450,535],[660,520]])for(const s of[-1,1])b.pin(s*.0205,y(yy),z(xx),.004,s*.0014);b.use('black',5).bar(z(500),z(640),y(516),y(508),.0010,.0208,3,.0004);
  b.use('blue',1).loft(P.st([[700,492,542,17,4.4],[880,494,542,16,4.4],[985,498,540,15,4]]),16);
  b.rod(0,0,[[z(690),.0165],[z(780),.0160],[z(786),.0195],[z(845),.0195],[z(850),.0125],[z(1048),.0118]]);b.use('bright',1).rod(0,0,[[z(1046),.0150],[z(1110),.0150],[z(1116),.0125],[z(1300),.0125],[z(1360),.0145],[z(1425),.0200]],16);b.use('black',5).rod(0,0,[[z(1424),.0130],[z(1426.5),.0130]],12);b.use('blue',1).rod(0,y(508),[[z(980),.0125],[z(1090),.0125],[z(1095),.0095]]);b.bar(z(1050),z(1075),y(505),y(462),.007);bipod(b,z(1050),z(760),y(556),.015);
  b.wire([[0,.012,z(815)],[.014,.044,z(800)],[.024,.066,z(785)]],.0050,8);put(b,new Part().use('dark',0).rod(0,0,[[0,.0110],[-.012,.0150],[-.045,.0130],[-.085,.0150],[-.100,.0110]],14),(x,yy,zz)=>[.026+x+zz*.0,.070+yy-zz*.32,z(785)-zz*.95]);
  // sights stand to the left of the magazine
  b.use('blue',1).bar(z(332),z(352),y(452),.030,.006,-.027,4);face(b,dome(-.034,.0088,.0240,.0510),z(338),.0025,[circ(-.034,.0400,.0042)]);
  b.wire([[-.010,.006,z(1265)],[-.026,.018,z(1265)],[-.034,.026,z(1265)]],.0040,8);b.use('black',5).loft([[z(1260),.0400,.024,.0021,6,-.034],[z(1274),.0385,.024,.0021,6,-.034]],10,.0004);for(const s of[-1,1])b.use('blue',1).bar(z(1260),z(1276),.026,.047,.0013,-.034+s*.0095,5,.0004);
  b.use('dark',0);pgrip(b,z(447),y(548),z(430),y(666),.0145,.0175,.0190);b.use('blue',1).bar(z(405),z(520),y(556),y(540),.0125,0,4);guard(b,z(450),z(512),y(552),y(592),z(478));
  curveMag(m,-.068,-.082,.028,.185,.0118);m.round(0,.026,-.040,.056,.0058,.020);
  put(h,new Part().use('blue',1).rod(0,0,[[0,.0060],[.022,.0060],[.026,.0085],[.036,.0078]],12),(x,yy,zz)=>[.018+zz,-.036+yy,-.070-x]);
  return {body:b,mag:m,ch:h,bolt:new Part()}}};
GUN.bren.R=PIST(-.114,.040);GUN.bren.L=REST_L(-.092,-.300,.0);
// Type 99 light machine gun: 1181 mm, ribbed barrel
GUN.type99={hip:[.120,-.155,-.30],lean:[.02,.075,-.04],sight:[-.034,.0480,-.075,.38],muz:[0,0,-.82],eject:[.030,.0,-.10],...MG,brass:[.058,.006],ejv:[1.5,.4,0],...F.magGun({top:1,at:[-.018,.105,-.115],out:[-.13,.05,.14],rock:.35,f:[.62,-.10,-.78],b:[-.74,.55,-.30],up:[-.05,-.02,-.10],tr:.05,first:1,ch:{push:1,h:'R',at:[.036,-.006,-.060],tr:.10,v:'ch',f:[-.50,.10,-.86],b:[.86,.50,.05]}}),
 make(){const P=px(.000825,495,215),z=P.z,y=P.y,b=new Part(),m=new Part(),h=new Part();
  b.use('walnut',0).loft(P.st([[58,232,300,16,2.6],[72,234,372,19,2.7],[110,244,388,20,2.7],[170,250,380,20,2.6],[250,252,346,20,2.6],[346,254,316,19,2.7]]),20);b.use('blue',1).loft(P.st([[344,254,314,18,3],[440,250,300,18,3.4]]),16);b.rod(0,y(208),[[z(368),.0165],[z(405),.0165]],16);
  b.loft(P.st([[402,172,256,19,5],[450,168,262,21,5],[600,166,264,22,5],[692,168,268,22,5]]),20);b.loft(P.st([[690,180,270,21,4.6],[828,190,268,19,4.4]]),18);b.bar(z(594),z(724),y(176),y(150),.0225,0,6);for(const [xx,yy]of[[430,230],[520,240],[640,240],[730,215],[790,215]])for(const s of[-1,1])b.pin(s*.0205,y(yy),z(xx),.004,s*.0014);b.use('black',5).bar(z(500),z(630),y(226),y(218),.0010,.0222,3,.0004);
  b.use('blue',1);const st=[];for(let i=0;i<34;i++){const x=835+i*11.5;st.push([z(x),.0112],[z(x+3),.0165],[z(x+7),.0165],[z(x+9),.0112])}b.rod(0,0,st,14);b.rod(0,0,[[z(1224),.0150],[z(1262),.0150],[z(1266),.0112],[z(1405),.0108],[z(1408),.0140],[z(1482),.0145]],14);b.use('black',5).rod(0,0,[[z(1481),.0080],[z(1484),.0080]],12);
  b.use('blue',1).rod(0,y(247),[[z(825),.0105],[z(1320),.0100]],12);b.bar(z(1180),z(1255),y(280),y(215),.009,0,4);bipod(b,z(1230),z(900),y(272),.014);
  b.wire([[0,.034,z(840)],[.010,.052,z(812)],[.022,.070,z(800)]],.0045,8);put(b,new Part().use('dark',0).rod(0,0,[[0,.0100],[-.010,.0140],[-.030,.0115],[-.060,.0115],[-.095,.0125],[-.110,.0165],[-.116,.0120]],14),(x,yy,zz)=>[.026+x,.078+yy-zz*.06,z(795)+zz]);
  b.use('blue',1).bar(z(576),z(596),y(172),.038,.006,-.027,4);face(b,dome(-.034,.0105,.0340,.0610),z(582),.0025,[circ(-.034,.0480,.0058)]);
  b.wire([[-.008,.010,z(1242)],[-.026,.026,z(1242)],[-.034,.034,z(1242)]],.0040,8);b.use('black',5);vee(b,-.034,.032,.0480,z(1243));for(const s of[-1,1])b.use('blue',1).bar(z(1236),z(1252),.034,.055,.0013,-.034+s*.0095,5,.0004);
  b.use('walnut',0);pgrip(b,z(455),y(256),z(422),y(417),.0140,.0175);guard(b,z(478),z(560),y(262),y(312),z(502));
  curveMag(m,-.133,-.066,.046,.170,.0120);m.round(0,.044,-.105,.058,.006,.021);
  put(h,new Part().use('blue',1).rod(0,0,[[0,.0060],[.022,.0060],[.026,.0085],[.036,.0078]],12),(x,yy,zz)=>[.018+zz,-.006+yy,-.060-x]);
  return {body:b,mag:m,ch:h,bolt:new Part()}}};
GUN.type99.R=PIST(-.100,.050);GUN.type99.L=REST_L(-.068,-.235,.004);
// DP-27: 1270 mm, the flat pan of 47 rounds lies on top and is lifted off
GUN.dp={hip:[.125,-.182,-.33],lean:[.045,.085,-.02],sight:[0,.0720,-.010,.33],muz:[0,0,-.935],eject:[0,-.06,-.16],...MG,brass:[.053,.0062],...F.magGun({top:1,at:[-.128,.028,-.235],out:[-.20,.11,.08],spin:0,f:[.70,.05,-.70],b:[-.55,-.80,-.20],up:[-.05,-.03,-.08],tr:.05,first:1,ch:{push:0,h:'R',at:[.036,-.026,-.110],tr:.09,v:'ch',f:[-.50,.10,-.86],b:[.86,.50,.05]}}),
 make(){const P=px(.00091,432,313),z=P.z,y=P.y,b=new Part(),m=new Part(),h=new Part();
  b.use('dark',0).loft(P.st([[62,290,400,18,2.6],[90,286,412,20.5,2.6],[150,288,424,21.5,2.6],[200,292,412,21,2.5],[240,297,380,20,2.4],[290,304,364,18,2.4],[352,304,362,18.5,2.6]]),20);b.use('steel',1).loft(P.st([[348,300,362,18.5,4],[366,288,356,19.8,5],[384,277,350,20.5,5.5],[560,277,344,21.5,5.5],[600,286,346,21.5,5.5]]),24);for(const s of[-1,1])b.bar(z(400),z(590),y(326),y(319),.0012,s*.0208,4,.0006);for(const [xx,yy]of[[375,335],[480,300],[540,330]])for(const s of[-1,1])b.pin(s*.0205,y(yy),z(xx),.004,s*.0014);
  b.loft(P.st([[595,288,346,21,4.4],[735,289,340,20.5,4],[752,291,331,18.6,2.2]]),24);
  // barrel jacket: a round tube with rows of long holes
  b.rod(0,y(310),[[z(745),.0186],[z(1092),.0182],[z(1100),.0205],[z(1142),.0205],[z(1152),.0150]],20);for(let i=0;i<5;i++){const a=z(768+i*64),c=z(818+i*64);for(const s of[-1,1])pill(b,a,c,y(310),.0052,s*.0180,'steel',1);const t=new Part();pill(t,a,c,0,.0052,.0180,'steel',1);put(b,t,(x,yy,zz)=>[-yy,y(310)+x,zz])}
  b.use('steel',1).ring(0,y(290)+.010,z(975),.0065,.0020,.005);
  b.use('steel',1).rod(0,y(342),[[z(600),.0120],[z(840),.0115],[z(1145),.0105],[z(1160),.0085]],12);b.bar(z(1085),z(1150),y(352),y(290),.0165,0,4);b.rod(0,0,[[z(1140),.0105],[z(1296),.0092],[z(1300),.0130],[z(1326),.0125],[z(1334),.0112],[z(1390),.0155],[z(1457),.0225]],18);b.use('black',5).rod(0,0,[[z(1456),.0165],[z(1458.5),.0165]],14);bipod(b,z(1120),z(770),y(366),.014);
  b.use('blue',1).bar(z(436),z(556),y(280),y(258),.0125,0,4);b.loft([[z(462),.0600,.045,.0085,5],[z(545),.0560,.045,.0085,5]],12);b.bar(z(452),z(444),.044,.0660,.0110,0,4);b.use('black',5);face(b,notch(0,.0110,.0500,.0720,'U',.0034,.0056),z(442),.0025);
  b.use('blue',1).bar(z(1118),z(1142),y(292),.052,.006,0,4);b.use('black',5).loft([[z(1124),.0720,.048,.0021,5],[z(1136),.0720,.048,.0021,5]],10,.0004);for(const s of[-1,1])b.use('blue',1).wire([[s*.004,.048,z(1130)],[s*.0105,.058,z(1130)],[s*.0095,.080,z(1130)]],.0015,6);
  guard(b,z(400),z(462),y(346),y(388),z(432));b.bar(z(596),z(606),y(372),y(345),.006,0,3);
  // pan, 47 rounds, after photos of one from above: plain black steel with a turned-up rim, a row of small notches by the rim, a row of tabs at two thirds, a wire ring round the hub and a wire loop to carry it
  const pan=new Part().use('pan',5).rod(0,0,[[0,.088],[.0015,.119],[.006,.1325],[.010,.1345],[.0265,.1345],[.0285,.1335],[.0282,.1315],[.0262,.1295],[.0262,.0600],[.0268,.0540],[.0268,.0150],[.0290,.0135],[.0300,.0060]],56),
   sp=(a,q)=>put(pan,q,(x,yy,zz)=>[x*Math.cos(a)-yy*Math.sin(a),x*Math.sin(a)+yy*Math.cos(a),zz]);
  for(let i=0;i<47;i++){const a=i/47*6.2832;sp(a,new Part().use([.016,.017,.019],5).loft([[.0258,.0036,-.0036,.0027,2.2,.1225],[.0266,.0036,-.0036,.0027,2.2,.1225]],6,.0003));sp(a+.06,new Part().use([.085,.09,.097],5).loft([[.0258,.0032,-.0032,.0022,2.4,.0890],[.0270,.0032,-.0032,.0022,2.4,.0890]],6,.0004))}
  {const c=[];for(let i=0;i<20;i++){const a=i/20*6.2832;c.push([Math.cos(a)*.054,Math.sin(a)*.054,.0275])}pan.use([.075,.079,.086],1).wire(c,.0019,6,1);pan.use('grey',1).pin(0,0,0,.001,.0001);sp(1.9,new Part().use('steel',1).bar(.0262,.0282,-.0085,.0085,.0095,.100,4,.0006).wire([[.092,-.011,.0290],[.092,.011,.0290],[.069,0,.0285]],.0016,6,1))}
  put(m,pan,(x,yy,zz)=>[x,.026+zz,-.245-yy]);
  put(h,new Part().use('blue',1).rod(0,0,[[0,.0060],[.022,.0060],[.026,.0082],[.034,.0075]],12),(x,yy,zz)=>[.018+zz,-.026+yy,-.110-x]);
  return {body:b,mag:m,ch:h,bolt:new Part()}}};
GUN.dp.R=REST_R(-.064,.080);GUN.dp.L=REST_L(-.066,-.300,.0);
// BAR: 1214 mm, 20 rounds from below
GUN.bar={hip:[.110,-.135,-.29],lean:[.02,.075,-.045],sight:[0,.0380,.035,.18],muz:[0,0,-.825],eject:[.028,.012,-.12],...MG,brass:[.063,.0058],ejv:[1.6,1.0,0],kick:[.036,.045],...F.magGun({both:'R',first:1,at:[-.006,-.095,-.130],tr:.05,ch:{push:1,h:'L',at:[-.030,-.004,-.110],tr:.09,v:'ch',f:[.45,.05,-.89],b:[-.80,.58,.1]}}),
 make(){const P=px(.000908,505,262),z=P.z,y=P.y,b=new Part(),m=new Part(),h=new Part();
  b.use('dark',0).loft(P.st([[82,296,434,18,2.6],[130,293,424,20.5,2.5],[200,291,405,20.5,2.4],[290,284,372,20,2.3],[350,278,352,18.5,2.3],[396,274,338,18,2.5]]),20);b.use('blue',1).loft(P.st([[66,275,424,18,2.6],[84,275,436,19,2.6]]),18);
  b.use('park',1).loft(P.st([[392,274,340,18,3],[440,250,328,20,4],[480,242,326,20.5,5],[740,242,326,21,5]]),20);b.loft(P.st([[545,232,246,15,3],[620,230,246,16,3],[720,240,248,14,3]]),14);b.use('black',5).bar(z(625),z(716),y(270),y(254),.0010,.0206,5,.0004);for(const [xx,yy]of[[430,310],[470,270],[585,300],[715,310]])for(const s of[-1,1])b.pin(s*.020,y(yy),z(xx),.004,s*.0014);
  b.use('walnut',0).loft(P.st([[738,284,340,22,2.8],[840,284,340,23.5,2.6],[948,282,336,22,2.6]]),20);b.use('blue',1).rod(0,0,[[z(735),.0145],[z(840),.0120],[z(1160),.0105],[z(1166),.0130],[z(1186),.0130],[z(1190),.0098],[z(1345),.0092],[z(1350),.0115],[z(1405),.0115]],14);b.use('black',5).rod(0,0,[[z(1404),.0060],[z(1407),.0060]],10);b.use('blue',1).rod(0,y(296),[[z(945),.0098],[z(1198),.0098]],12);b.bar(z(1165),z(1188),y(296),y(262),.006);bipod(b,z(1320),z(1000),y(312),.013);
  b.bar(z(452),z(532),y(250),y(236),.0125,0,4);face(b,box(0,.0092,y(240),.0730,.002),z(464),.0018,[box(0,.0060,.0310,.0675,.0010)]);b.use('black',5);face(b,box(0,.0112,.0300,.0460),z(460),.0020,[circ(0,.0380,.0042)]);b.use('blue',1).pin(.012,y(242),z(475),.007,.007);for(const s of[-1,1])b.bar(z(456),z(526),y(245),y(222),.0016,s*.0125,4,.0005);
  b.bar(z(1290),z(1322),y(252),y(240),.007,0,4);b.use('black',5).bar(z(1300),z(1312),y(242),.0380,.0021,0,8,.0004);b.use('blue',1).ring(0,.0350,z(1306),.0095,.0020,.016);guard(b,z(486),z(552),y(325),y(362),z(508));
  m.use('blue',1).loft([[z(596),y(322),y(438),.0118,5],[z(698),y(322),y(424),.0118,5]],16,.0014);for(const s of[-1,1])for(const x of[624,668])m.bar(z(x-4),z(x+4),y(425),y(332),.0008,s*.0122,3,.0004);m.round(0,y(320),z(605),.063,.0058,.021);
  h.use('blue',1).bar(-.096,-.124,-.010,.002,.004,-.023,4);h.bar(-.103,-.117,-.012,.006,.007,-.031,4);
  return {body:b,mag:m,ch:h,bolt:new Part()}}};
GUN.bar.R=REST_R(-.062,.075);GUN.bar.L=REST_L(-.092,-.310,.0);
// ---------- the other rifles ----------
// Mosin-Nagant 91/30: 1232 mm, straight bolt handle
GUN.mosin={hip:[.096,-.112,-.27],lean:[.02,.075,-.05],sight:[0,.0250,-.250,.44],muz:[0,0,-.88],eject:[.012,.022,-.11],brass:[.054,.0062],kick:[.062,.17],back:11,flash:.42,...F.boltGun({k:[.054,-.006,-.064],tr:.098,gz:-.082,turn:1.45,byHand:1}),
 make(){const P=px(.00088,480,117),z=P.z,y=P.y,b=new Part(),c=new Part();
  b.use('red',0).loft(P.st([[74,190,307,19,2.6],[110,185,300,21,2.5],[200,176,272,21,2.4],[290,170,238,19.5,2.3],[335,174,220,18,2.2],[375,168,207,17,2.2],[415,150,199,18,2.4],[455,134,192,20.5,2.8],[540,124,189,22,3],[660,124,184,22,3],[760,120,170,21,2.7],[870,118,156,19,2.4],[1100,116,150,17.5,2.3],[1352,116,143,16.5,2.3]]),22);b.use('blue',1).loft(P.st([[66,191,306,18.5,2.6],[75,190,308,19.4,2.6]]),20,.002);
  b.use('red',0).loft(P.st([[842,100,122,16.5,2.1],[1100,102,122,16,2.1],[1350,103,122,15.5,2.1]]),18);for(const x of[884,1268])b.use('blue',1).loft(P.st([[x-7,98+(x-884)*.01,158-(x-884)*.032,19.2-(x-884)*.005,2.2],[x+7,98+(x-884)*.01,157-(x-884)*.032,19-(x-884)*.005,2.2]]),20,.0012);b.loft(P.st([[1348,101,143,17,2.2],[1362,103,141,16.4,2.2]]),18);b.use('grey',1).rod(0,y(137),[[z(1360),.0026],[z(1466),.0026],[z(1468),.0034],[z(1476),.0034]],8);
  b.use('blue',1).rod(0,0,[[z(735),.0150],[z(760),.0125],[z(1000),.0092],[z(1360),.0082],[z(1480),.0080]]);b.use('black',5).rod(0,0,[[z(1479),.0040],[z(1481.5),.0040]],10);
  b.use('blue',1).loft(P.st([[655,101,130,14.4,2.6],[737,101,130,14.4,2.4]]),18);b.loft(P.st([[455,106,132,12.5,2.8],[545,103,132,13.4,2.6]]),18);for(const s of[-1,1])b.bar(z(540),z(660),y(130),y(s<0?110:119),.0030,s*.0125,4);for(const s of[-1,1])b.bar(z(556),z(548),y(106),y(94),.0022,s*.0085,5,.0005);b.bar(z(545),z(656),y(140),y(130),.012,0,6);
  b.bar(z(742),z(836),y(108),y(96),.0095,0,4);b.loft([[z(764),.0185,.012,.0065,5],[z(828),.0175,.012,.0065,5]],12);b.bar(z(776),z(764),y(100),.0188,.0095,0,4);b.use('black',5);face(b,notch(0,.0098,y(98),.0250,'U',.0034,.0050),z(761),.0022);
  b.use('blue',1).bar(z(1420),z(1450),y(112),y(104),.006,0,4);b.use('black',5).rod(0,0,[[0,.0005],[-.0005,.0005]],6);b.loft([[z(1428),.0250,.010,.0019,5],[z(1440),.0250,.010,.0019,5]],10,.0004);b.use('blue',1).ring(0,.0225,z(1434),.0085,.0018,.014);
  b.use('blue',1).plate([[z(505),y(190)],[z(505),y(226)],[z(520),y(226)],[z(600),y(208)],[z(662),y(188)]],0,.0095,.0014);guard(b,z(448),z(512),y(190),y(224),z(484));b.bar(z(446),z(670),y(192),y(185),.0095,0,5);
  c.use('bright',1).rod(0,0,[[z(470),.0088],[z(560),.0092],[z(652),.0092]]);c.rod(0,0,[[z(438),.0095],[z(441),.0115],[z(462),.0115],[z(466),.0092]]);c.rod(.0,0,[[z(530),.0112],[z(566),.0112]],14);put(c,new Part().use('bright',1).rod(0,0,[[0,.0056],[.036,.0044],[.040,.0078],[.048,.0088],[.056,.0060]].map(([a,q])=>[a,q]),12),(x,yy,zz)=>[.004+zz,-.001+yy-zz*.09,-.064-x]);
  const o=GUN.mosin;return {body:b,bolt:c,rounds:o.rounds(.054,.0062,.023),strip:o.strip(.0062),one:o.one(.054,.0062,.023)}},fly(){return this.strip(.0062)}};
GUN.mosin.R=REST_R(-.060,.092);GUN.mosin.L=REST_L(-.058,-.33);
// Lee-Enfield: 1130 mm, snub nose, ten rounds from two clips, short bolt throw
GUN.enfield={hip:[.096,-.114,-.27],lean:[.02,.075,-.05],sight:[0,.0290,-.245,.42],muz:[0,0,-.765],eject:[.012,.022,-.10],brass:[.056,.0060],kick:[.056,.15],back:12,...F.boltGun({k:[.033,-.030,.014],tr:.088,gz:-.068,turn:1.1,byHand:1}),
 make(){const P=px(.000813,520,122),z=P.z,y=P.y,b=new Part(),c=new Part();
  b.use('walnut',0).loft(P.st([[84,199,338,19,2.6],[130,192,325,21.5,2.5],[200,188,301,21.5,2.4],[300,178,262,19,2.3],[372,174,244,18,2.2],[392,166,226,17,2.2],[440,152,208,17.5,2.3],[470,140,197,19,2.5]]),22);b.use('bright',1).loft(P.st([[75,200,340,18.5,2.6],[85,199,341,19.4,2.6]]),20,.002);
  b.use('blue',1).loft(P.st([[466,128,196,20.5,3],[500,122,190,21,3.2]]),20);b.use('walnut',0).loft(P.st([[498,130,186,21.5,3],[600,130,184,22,3],[700,118,178,21.5,2.7],[850,118,170,20.5,2.5],[1080,118,160,19.5,2.4],[1398,116,150,18.5,2.4]]),22);b.loft(P.st([[700,106,126,17.5,2.2],[1000,101,124,17.5,2.2],[1398,103,124,17,2.2]]),18);
  b.use('blue',1).loft(P.st([[1076,98,161,21,2.4],[1092,98,160,21,2.4]]),20,.0012);b.loft(P.st([[1392,97,152,20.5,2.8],[1452,98,150,19.5,2.8]]),20);b.rod(0,0,[[z(1450),.0092],[z(1461),.0092]]);b.rod(0,y(143),[[z(1450),.0068],[z(1468),.0062]],10);b.use('black',5).rod(0,0,[[z(1460),.0040],[z(1462),.0040]],10);
  for(const s of[-1,1])b.use('blue',1).plate([[z(1400),y(100)],[z(1408),y(82)],[z(1420),y(75)],[z(1436),y(78)],[z(1446),y(92)],[z(1450),y(104)]],s*.0125,.0014,.0005);b.use('black',5).loft([[z(1416),.0290,.014,.0019,6],[z(1428),.0280,.014,.0019,6]],10,.0004);
  b.use('blue',1).bar(z(800),z(952),y(104),y(95),.0105,0,4);b.loft(P.st([[818,94,97.5,6.5,5],[945,94.5,97.5,6.5,5]]),12);for(const s of[-1,1])b.plate([[z(798),y(100)],[z(800),y(88)],[z(815),y(84)],[z(832),y(90)],[z(836),y(100)]],s*.0118,.0014,.0005);b.bar(z(828),z(818),y(97),.0225,.0095,0,4);b.use('black',5);face(b,notch(0,.0098,y(96),.0290,'U',.0034,.0050),z(816),.0022);
  b.use('blue',1).loft(P.st([[688,104,130,14.5,2.4],[745,104,130,14,2.2]]),18);b.loft(P.st([[496,110,134,13,3],[560,112,134,13.5,3]]),18);for(const s of[-1,1])b.bar(z(500),z(700),y(134),y(s<0?113:122),.0030,s*.0125,4);for(const s of[-1,1])b.bar(z(588),z(622),y(124),y(100),.0032,s*.0112,5);b.bar(z(588),z(596),y(107),y(101),.0040,.0095,4,.0008);b.bar(z(588),z(596),y(107),y(101),.0040,-.0095,4,.0008);b.bar(z(570),z(690),y(140),y(130),.012,0,6);
  b.use('blue',1).plate([[z(550),y(182)],[z(550),y(236)],[z(566),y(238)],[z(636),y(220)],[z(655),y(182)]],0,.0110,.0014);for(const s of[-1,1])b.wire([[s*.0112,y(190),z(596)],[s*.0112,y(226),z(590)]],.0012,6);guard(b,z(480),z(550),y(184),y(236),z(518));
  c.use('bright',1).rod(0,0,[[z(440),.0086],[z(560),.0086],[z(684),.0086]]);c.use('blue',1).rod(0,0,[[z(386),.0100],[z(398),.0100],[z(400),.0072],[z(436),.0072],[z(440),.0100],[z(470),.0100]]);c.bar(z(500),z(684),.004,.0125,.003,.006,4);c.use('grey',1).wire([[.004,-.002,.014],[.017,-.010,.014],[.027,-.021,.014],[.031,-.027,.014]],.0046,8);c.ball(.034,-.032,.014,.0088);
  const o=GUN.enfield;return {body:b,bolt:c,rounds:o.rounds(.056,.0060,.022),strip:o.strip(.0060),one:o.one(.056,.0060,.022)}},fly(){return this.strip(.0060)}};
GUN.enfield.R=REST_R(-.060,.088);GUN.enfield.L=REST_L(-.066,-.31);
// Arisaka Type 99: 1118 mm
GUN.arisaka={hip:[.096,-.112,-.27],lean:[.02,.075,-.05],sight:[0,.0270,-.235,.43],muz:[0,0,-.785],eject:[.012,.022,-.09],brass:[.058,.006],kick:[.056,.15],back:12,...F.boltGun({k:[.036,-.026,.002],tr:.096,gz:-.052,turn:1.3}),
 make(){const P=px(.000806,490,106),z=P.z,y=P.y,b=new Part(),c=new Part();
  b.use('birch',0).loft(P.st([[84,164,296,19.5,2.6],[130,159,284,21,2.5],[200,155,265,21,2.4],[290,155,231,19.5,2.3],[340,151,222,18.5,2.2],[375,145,219,18,2.2],[400,140,208,17.5,2.3],[450,133,183,19,2.6],[560,124,175,22,3],[700,116,167,22,2.9],[900,112,153,20,2.5],[1312,110,141,17.5,2.3]]),22);b.use('blue',1).loft(P.st([[70,166,296,18.5,2.6],[85,163,299,20,2.6]]),20,.002);
  b.use('birch',0).loft(P.st([[848,88,114,17.5,2.1],[1000,88,114,17.5,2.1],[1312,88,114,16.5,2.1]]),18);b.use('blue',1).loft(P.st([[945,86,152,20.5,2.3],[972,86,151,20.3,2.3]]),20,.0012);b.loft(P.st([[1308,86,144,19,2.3],[1352,90,140,17.5,2.3]]),20,.0014);b.use('grey',1).rod(0,y(128),[[z(1350),.0028],[z(1425),.0028]],8);
  b.use('blue',1).rod(0,0,[[z(735),.0135],[z(760),.0120],[z(1000),.0090],[z(1460),.0080]]);b.use('black',5).rod(0,0,[[z(1459),.0040],[z(1461.5),.0040]],10);
  b.loft(P.st([[640,91,124,14.4,2.3],[738,91,124,14.2,2.2]]),18);b.use('blue',1).loft(P.st([[470,92,126,14,2.6],[545,92,126,14,2.5]]),18);for(const s of[-1,1])b.bar(z(540),z(645),y(125),y(s<0?100:110),.0030,s*.0125,4);for(const s of[-1,1])b.bar(z(556),z(548),y(94),y(82),.0022,s*.0085,5,.0005);b.bar(z(545),z(645),y(132),y(122),.012,0,6);
  b.bar(z(748),z(848),y(95),y(86),.0095,0,4);b.loft([[z(780),.0195,.014,.0065,5],[z(840),.0185,.014,.0065,5]],12);b.bar(z(790),z(780),y(92),.0200,.0095,0,4);b.use('black',5);face(b,dome(0,.0100,.0130,.0382),z(778),.0022,[circ(0,.0270,.0056)]);
  b.use('blue',1).bar(z(1405),z(1438),y(100),y(92),.007,0,4);b.use('black',5).loft([[z(1414),.0270,.010,.0021,4],[z(1428),.0270,.010,.0021,4]],10,.0004);for(const s of[-1,1])b.use('blue',1).bar(z(1412),z(1430),.010,.032,.0013,s*.0095,5,.0004);
  guard(b,z(455),z(528),y(174),y(212),z(492));b.bar(z(450),z(640),y(177),y(168),.0090,0,5);
  c.use('bright',1).rod(0,0,[[z(470),.0092],[z(560),.0090],[z(638),.0090]]);c.use('blue',1).rod(0,0,[[z(434),.0110],[z(438),.0145],[z(462),.0145],[z(466),.0120],[z(474),.0100]],16);c.use('grey',1).wire([[.004,-.002,.002],[.018,-.010,.002],[.027,-.019,.002],[.032,-.024,.002]],.0044,8);c.ball(.037,-.028,.002,.0078,.0078,.0100);
  const o=GUN.arisaka;return {body:b,bolt:c,rounds:o.rounds(.058,.006,.022),strip:o.strip(.006),one:o.one(.058,.006,.022)}},fly(){return this.strip(.006)}};
GUN.arisaka.R=REST_R(-.060,.090);GUN.arisaka.L=REST_L(-.056,-.31);
// M16A1: 990 mm, triangular fore-end, carrying handle, 20 rounds; the bolt stays open and a slap on the catch shuts it
const slap=(x)=>HT('flat',[-.024-x,-.012,-.040],[.45,.35,-.82],[-.85,.10,-.50],1);
GUN.m16={hip:[.112,-.140,-.28],lean:[.02,.078,-.045],sight:[0,.0560,.015,.145],muz:[0,0,-.645],eject:[.026,.002,-.055],brass:[.045,.0048],ejv:[1.7,.9,.2],kick:[.024,.026],back:24,flash:.30,holds:1,...F.magGun({at:[-.004,-.115,-.072],tr:.06,slap:slap(.04),slap2:slap(0)}),
 make(){const P=px(.000685,535,137),z=P.z,y=P.y,b=new Part(),c=new Part(),m=new Part();
  b.use('black',5).loft(P.st([[42,134,308,15.5,3],[80,133,302,18,3],[250,130,252,18,2.9],[415,128,206,17,2.8]]),20);b.bar(z(28),z(44),y(309),y(134),.0165,0,3.4);
  b.use('grey',1).loft(P.st([[416,122,176,14,3],[460,116,184,15,4],[706,116,184,15,4]]),20);b.loft(P.st([[416,168,206,12.5,3.4],[470,172,212,13,5],[590,176,214,13.5,5]]),18);b.loft(P.st([[584,178,252,14.6,5],[692,178,246,14.6,5]]),16);b.rod(0,y(152),[[z(416),.0140],[z(436),.0150]],16);
  b.bar(z(568),z(690),y(163),y(130),.0011,.0148,5,.0005);b.use('black',5).bar(z(575),z(684),y(158),y(134),.0010,.0156,5,.0004);b.use('grey',1).pin(.0145,y(150),z(520),.0052,.012);for(const [xx,yy]of[[460,196],[655,190],[500,200],[560,204]])for(const s of[-1,1])b.pin(s*.0132,y(yy),z(xx),.0032,s*.0022);b.bar(z(588),z(604),y(178),y(150),.0022,-.0165,4);
  // carrying handle
  b.wire([[0,y(118),z(480)],[0,y(92),z(486)],[0,y(84),z(510)]],.0085,8);b.bar(z(500),z(690),y(86),y(73),.0068,0,4);b.wire([[0,y(82),z(684)],[0,y(88),z(700)],[0,y(118),z(706)]],.0070,8);for(const s of[-1,1])b.bar(z(478),z(530),y(80),y(46),.0016,s*.0105,4,.0006);b.bar(z(478),z(530),y(84),y(72),.0110,0,4);b.pin(.0118,y(66),z(505),.0075,.005);b.use('black',5);face(b,dome(0,.0084,y(80),.0640),z(512),.0016,[circ(0,.0560,.0044)]);
  b.use('blue',1).bar(z(410),z(428),y(124),y(114),.0165,0,4);
  // three-sided fore-end
  const hg=(x,t,bt,w)=>[z(x),y(t),y(bt),w,2.3];b.use('black',5);b.loft([hg(735,98,190,.0275),hg(760,97,190,.0278),hg(1140,110,176,.0215),hg(1156,111,175,.0212)],24);for(let i=0;i<13;i++)b.loft([[z(770+i*28),y(99+i*.95),y(188-i*1.0),.0286-i*.00048,2.3],[z(778+i*28),y(99+i*.95),y(188-i*1.0),.0286-i*.00048,2.3]],24,.0008);b.use('blue',1).rod(0,0,[[z(704),.0170],[z(712),.0220],[z(736),.0220]],18);b.rod(0,0,[[z(1154),.0190],[z(1162),.0160]],16);
  b.rod(0,0,[[z(1160),.0085],[z(1405),.0080],[z(1408),.0108],[z(1465),.0108],[z(1474),.0090]]);b.use('black',5);for(let i=0;i<3;i++){const a=i*2.094+.5;b.bar(z(1418),z(1460),Math.sin(a)*.0106-.0012,Math.sin(a)*.0106+.0012,.0012,Math.cos(a)*.0106,3,.0004)}b.rod(0,0,[[z(1473),.0050],[z(1475),.0050]],10);
  b.use('blue',1).wire([[0,y(128),z(1170)],[0,y(80),z(1200)],[0,.050,z(1214)]],.0050,8);b.wire([[0,y(128),z(1236)],[0,y(80),z(1230)],[0,.050,z(1222)]],.0050,8);b.bar(z(1165),z(1240),y(150),y(124),.0095,0,4);b.bar(z(1206),z(1234),.040,.0475,.0085,0,4);b.use('black',5).rod(0,0,[[0,.0004],[-.0004,.0004]],6);b.bar(z(1217),z(1222),.045,.0560,.0018,0,3,.0004);for(const s of[-1,1])b.use('blue',1).bar(z(1208),z(1232),.044,.0610,.0013,s*.0082,5,.0004);b.wire([[0,y(150),z(1200)],[0,y(168),z(1205)],[0,y(168),z(1228)],[0,y(150),z(1232)]],.0022,6);
  b.use('black',5);pgrip(b,z(470),y(222),z(424),y(342),.0125,.0170);guard(b,z(500),z(588),y(212),y(252),z(540));
  c.use('bright',1).bar(z(580),z(680),y(156),y(136),.0010,.0150,4,.0004);
  m.use('grey',1).loft([[z(596),y(215),y(356),.0108,5],[z(688),y(215),y(346),.0108,5]],16,.0012);for(const s of[-1,1])for(const x of[620,642,664])m.bar(z(x-3),z(x+3),y(345),y(262),.0007,s*.0110,3,.0004);m.bar(z(592),z(692),y(357),y(350),.0116,0,5,.0006);m.round(0,y(210),z(600),.045,.0048,.015);
  return {body:b,mag:m,bolt:c}}};
GUN.m16.R=PIST(-.092,.058);GUN.m16.L=REST_L(-.060,-.265,.002);
// Type 56: 874 mm, 30 rounds in the curved magazine, which rocks in front edge first
GUN.ak={hip:[.110,-.132,-.28],lean:[.02,.078,-.045],sight:[0,.0535,-.150,.36],muz:[0,0,-.55],eject:[.026,.010,-.08],brass:[.039,.0056],ejv:[2.0,1.2,-.4],kick:[.032,.036],back:20,flash:.32,...F.magGun({at:[-.004,-.092,-.108],rock:-.7,tr:.075,ch:{h:"R",at:[.040,.012,-.108],tr:.075}}),
 make(){const P=px(.000658,572,167),z=P.z,y=P.y,b=new Part(),c=new Part(),m=new Part();
  b.use('red',0).loft(P.st([[96,180,318,17,2.8],[130,172,314,19.5,2.7],[220,161,284,20,2.6],[295,153,256,19,2.6],[335,163,242,18,2.6],[380,160,226,17.5,2.7],[432,150,211,17,3]]),20);b.use('blue',1).loft(P.st([[80,180,316,17,2.8],[97,178,320,18,2.8]]),18);
  b.loft(P.st([[430,142,212,17,4.5],[640,142,210,17.5,5],[838,140,206,17.5,5]]),20);b.loft(P.st([[438,140,152,13,3],[462,116,152,15.5,2.8],[484,104,152,16.2,2.7],[660,103,152,16.2,2.7],[800,104,152,16.2,2.8]]),20);for(let i=0;i<4;i++)b.loft(P.st([[520+i*66,101.5,140,16.7,2.7],[528+i*66,101.5,140,16.7,2.7]]),20,.0006);
  b.use('black',5).bar(z(676),z(802),y(147),y(124),.0011,.0163,5,.0004);b.use('blue',1).wire([[.0185,y(168),z(520)],[.0195,y(162),z(580)],[.0195,y(150),z(665)]],.0026,6);b.pin(.0172,y(168),z(520),.007,.004);for(const [xx,yy]of[[560,198],[618,190],[662,186],[690,195],[815,160]])for(const s of[-1,1])b.pin(s*.0172,y(yy),z(xx),.0032,s*.0014);
  b.use('red',0).loft(P.st([[840,144,210,19.5,2.7],[870,144,210,21,2.6],[940,144,200,20.5,2.5],[1064,145,195,19,2.5]]),20);b.loft(P.st([[908,99,141,14.5,2.2],[1066,103,140,14,2.2]]),18);b.use('blue',1).bar(z(1064),z(1076),y(196),y(142),.0195,0,3.4);b.bar(z(898),z(908),y(142),y(97),.0145,0,3);
  b.rod(0,y(124),[[z(1070),.0092],[z(1160),.0092],[z(1165),.0105],[z(1200),.0105]],14);b.loft(P.st([[1185,114,180,9,3],[1205,118,182,9.5,3],[1240,154,180,9.5,3]]),14);b.rod(0,0,[[z(1070),.0088],[z(1290),.0080],[z(1294),.0115],[z(1385),.0110],[z(1388),.0088],[z(1407),.0088]]);b.use('black',5).rod(0,0,[[z(1406),.0042],[z(1408),.0042]],10);
  // folded spike bayonet
  b.use('bright',1).rod(0,y(202),[[z(870),.0016],[z(960),.0046],[z(1190),.0052]],8);b.use('blue',1).bar(z(1190),z(1310),y(210),y(192),.0072,0,4);b.pin(.0072,y(200),z(1300),.0060,.003);b.pin(-.0072,y(200),z(1300),.0060,-.003);
  b.bar(z(802),z(900),y(142),y(112),.0145,0,4);b.loft([[z(808),.0480,.036,.0070,5],[z(890),.0430,.036,.0070,5]],12);b.bar(z(812),z(803),.042,.0480,.0100,0,4);b.use('black',5);face(b,notch(0,.0100,.0400,.0535,'U',.0034,.0050),z(800),.0024);
  b.use('blue',1).loft(P.st([[1325,150,160,6,3],[1348,118,160,6.5,3],[1384,112,160,6.5,3]]),12);b.bar(z(1350),z(1384),y(122),.043,.0085,0,3);b.use('black',5).bar(z(1364),z(1372),.040,.0535,.0019,0,3,.0004);b.use('blue',1).ring(0,.0520,z(1368),.0092,.0022,.018);
  b.use('red',0);pgrip(b,z(498),y(226),z(455),y(352),.0135,.0180);guard(b,z(540),z(640),y(210),y(260),z(572));b.bar(z(622),z(648),y(248),y(208),.004,0,4);
  c.use('bright',1).bar(z(678),z(800),y(146),y(126),.0010,.0170,4,.0004);put(c,new Part().use('bright',1).rod(0,0,[[0,.0045],[.020,.0045],[.024,.0056],[.030,.0050]],10),(x,yy,zz)=>[.016+zz,.012+yy+zz*.1,-.108-x]);
  const T=[0,.14,.28,.42,.56,.7,.85,1],ed=(t,k)=>{const cz=z(700)-.092*t*t-.010*t,cy=y(200)-.156*t,a=Math.atan2(.184*t+.010,.156),r=.0300*k;return [cz+Math.cos(a)*r,cy-Math.sin(a)*r]};m.use('blue',1).plate(T.map(t=>ed(t,1)).concat(T.slice().reverse().map(t=>ed(t,-1))),0,.0125,.0022);for(const s of[-1,1])for(const k of[-.6,-.1,.45])m.wire(T.map(t=>{const [zz,yy]=ed(.08+t*.86,k);return [s*.0124,yy,zz]}),.0018,6);m.plate([ed(.985,1.08),ed(.985,-1.08),ed(1.035,-1.08),ed(1.035,1.08)],0,.0140,.0012);m.round(0,y(196),z(668),.039,.0056,.015);
  return {body:b,mag:m,bolt:c}}};
GUN.ak.R=PIST(-.090,.048);GUN.ak.L=REST_L(-.052,-.255,.0);
// L1A1 SLR: 1143 mm, 20 rounds, cocking handle on the left
GUN.slr={hip:[.112,-.140,-.29],lean:[.02,.078,-.045],sight:[0,.0590,.090,.12],muz:[0,0,-.765],eject:[.030,.008,-.10],brass:[.051,.0059],ejv:[1.9,1.1,.1],kick:[.048,.090],back:17,flash:.34,...F.magGun({at:[-.004,-.115,-.100],rock:-.5,tr:.07,ch:{h:'L',at:[-.036,.020,-.125],tr:.080,v:'ch',f:[.45,.05,-.89],b:[-.80,.58,.1]}}),
 make(){const P=px(.0008,527,175),z=P.z,y=P.y,b=new Part(),m=new Part(),h=new Part(),c=new Part();
  b.use('black',5).loft(P.st([[60,176,318,17,2.8],[90,176,320,19.5,2.7],[200,184,276,19.5,2.6],[300,176,240,18,2.7],[372,158,224,17,3]]),20);b.use('blue',1).bar(z(50),z(62),y(320),y(174),.0185,0,3);
  b.use('blue',1).loft(P.st([[370,142,222,16,4.4],[420,134,220,17,5],[755,132,200,17,5]]),20);b.loft(P.st([[420,132,170,17.6,3.4],[708,132,170,17.6,3.4]]),18);b.bar(z(440),z(600),y(232),y(205),.0150,0,5);b.use('black',5).bar(z(590),z(690),y(165),y(145),.0011,.0176,5,.0004);b.use('blue',1);for(const [xx,yy]of[[470,222],[560,200],[720,185],[392,200]])for(const s of[-1,1])b.pin(s*.0165,y(yy),z(xx),.0042,s*.0014);b.bar(z(560),z(700),y(158),y(152),.0011,-.0178,3,.0004);
  b.use('black',5).loft(P.st([[756,130,200,21,3],[800,130,200,22,2.9],[1000,131,199,21.5,2.9],[1050,132,196,20.5,2.9]]),20);b.use('bright',5);for(const s of[-1,1])for(const x of[912,972]){b.use([.012,.012,.013],5);b.bar(z(x),z(x+36),y(158),y(149),.0010,s*.0218,2.8,.0004)}
  b.use('blue',1).rod(0,0,[[z(1048),.0110],[z(1112),.0110],[z(1116),.0082],[z(1306),.0080],[z(1310),.0102],[z(1465),.0102],[z(1480),.0080]]);b.bar(z(1055),z(1108),y(185),y(134),.0100,0,4);b.rod(0,y(142),[[z(1048),.0085],[z(1122),.0085]],12);b.use('black',5);for(let i=0;i<4;i++){const a=i*1.571+.785;b.bar(z(1390),z(1450),Math.sin(a)*.0100-.0012,Math.sin(a)*.0100+.0012,.0012,Math.cos(a)*.0100,3,.0004)}b.rod(0,0,[[z(1479),.0050],[z(1481),.0050]],10);
  b.use('blue',1).bar(z(376),z(420),y(140),y(122),.0110,0,4);b.use('black',5);face(b,dome(0,.0088,y(134),.0675),z(394),.0022,[circ(0,.0590,.0037)]);
  b.use('blue',1).bar(z(1074),z(1102),y(134),.045,.0060,0,4);b.use('black',5).bar(z(1086),z(1092),.040,.0590,.0018,0,4,.0004);for(const s of[-1,1])b.use('blue',1).bar(z(1076),z(1102),.040,.0660,.0015,s*.0095,3.4,.0005);
  // carrying handle folded down on the right
  b.wire([[.018,y(170),z(716)],[.026,y(182),z(712)]],.0032,6);b.use('black',5).rod(.027,y(186),[[z(600),.0080],[z(612),.0098],[z(700),.0098],[z(712),.0075]],12);
  pgrip(b,z(484),y(238),z(420),y(334),.0135,.0190);b.use('blue',1);guard(b,z(505),z(568),y(230),y(272),z(530));
  m.use('blue',1).loft([[z(604),y(200),y(370),.0125,5],[z(702),y(200),y(356),.0125,5]],16,.0014);for(const s of[-1,1])for(const x of[630,676])m.bar(z(x-4),z(x+4),y(350),y(225),.0008,s*.0128,3,.0004);m.round(0,y(196),z(610),.051,.0059,.020);
  h.use('blue',1).bar(-.112,-.134,.014,.026,.004,-.020,4);h.rod(-.034,.020,[[-.116,.0062],[-.130,.0062]],10);h.bar(-.119,-.127,.016,.024,.007,-.027,4);
  return {body:b,mag:m,ch:h,bolt:c}}};
GUN.slr.R=PIST(-.096,.056);GUN.slr.L=REST_L(-.044,-.31,.0);
// F1 submachine gun: 714 mm, 34 rounds from above, the stock in line with the barrel. Measured from written dimensions and one photo from the front
GUN.f1={hip:[.110,-.140,-.26],lean:[.02,.078,-.045],sight:[.026,.0400,.060,.20],muz:[0,0,-.352],eject:[0,-.04,-.10],brass:[.019,.0049,.97],ejv:[.3,-1.2,-.1],kick:[.020,.020],back:26,flash:.26,...F.magGun({top:1,at:[-.014,.085,-.115],out:[-.13,.05,.14],rock:.3,f:[.62,-.10,-.78],b:[-.74,.55,-.30],up:[-.05,-.02,-.08],tr:.05,ch:{h:'L',at:[-.040,.006,-.140],tr:.075,v:'ch',f:[.45,.05,-.89],b:[-.80,.58,.1]}}),
 make(){const b=new Part(),m=new Part(),h=new Part();
  b.use('walnut',0).loft([[.352,.012,-.098,.0175,2.7],[.320,.014,-.096,.0195,2.6],[.240,.014,-.066,.0195,2.6],[.165,.012,-.040,.0185,2.6],[.125,.010,-.030,.0180,2.6]],20);b.use('blue',1).bar(.362,.352,-.100,.014,.0185,0,3);
  b.rod(0,0,[[.130,.0175],[.122,.0195],[-.215,.0195],[-.220,.0205],[-.232,.0205],[-.236,.0185],[-.325,.0185],[-.330,.0165],[-.336,.0165]],20);b.rod(0,0,[[-.334,.0090],[-.352,.0088]],12);b.use('black',5).rod(0,0,[[-.351,.0050],[-.3535,.0050]],10);
  for(let k=0;k<5;k++)for(const a of[.35,1.25,2.0,2.8,-.5,3.6]){put(b,new Part().use('black',5).pin(.0182,0,-.248-k*.0165,.0046,.0009),(x,y,z)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z])}
  b.use('blue',1).bar(.060,-.070,-.040,-.012,.0140,0,5);b.bar(-.078,-.148,.012,.052,.0165,0,5);b.bar(-.076,-.150,.044,.054,.0185,0,5);b.use('black',5).bar(-.165,-.215,.004,.016,.0010,-.0182,4,.0004);
  b.use('blue',1).bar(.030,.022,.012,.030,.0035,.020,4);b.use('black',5);face(b,[[.0165,.0240],[.0365,.0240],[.0365,.0400],[.0335,.0475],[.0285,.0505],[.0235,.0495],[.0185,.0420]],.027,.0018,[circ(.026,.0400,.0042)]);b.use('blue',1).bar(-.136,-.148,.0200,.0290,.0060,.0220,4);b.use('black',5).bar(-.139,-.146,.0270,.0400,.0014,.026,6,.0004);
  b.use('black',5);pgrip(b,.034,-.046,.054,-.128,.0135,.0170);b.use('blue',1);guard(b,.018,-.042,-.040,-.072,-.004);b.wire([[0,-.016,-.236],[0,-.040,-.240],[0,-.044,-.250]],.0035,6);
  curveMag(m,-.113,-.040,.048,.185,.0098);m.round(0,.048,-.104,.019,.0049,.010);
  put(h,new Part().use('blue',1).rod(0,0,[[0,.0052],[.018,.0052],[.022,.0072],[.030,.0066]],12),(x,y,z)=>[-.018-z,.006+y,-.140+x]);
  return {body:b,mag:m,ch:h,bolt:new Part()}}};
GUN.f1.R=PIST(-.080,.044);GUN.f1.L=REST_L(-.046,-.265,.0);
// ---------- submachine guns ----------
// Both fire from an open bolt: at rest the bolt stands at the back, a shot throws it forward, so the travel is negative.
// Thompson M1A1: 811 mm, 30 rounds, 700 a minute. Frame, grips, stock and magazine well read off TM 9-1215 fig. 1 (M1928A1, same parts); M1A1: smooth barrel, no compensator, handle on the right, fixed peep.
// The empty magazine holds the bolt open (TM 9-1215 par. 11), so a reload is only the magazine.
{const M=F.magGun({at:[-.004,-.150,-.055],out:[-.10,-.26,.03],tr:-.090});
GUN.thompson={hip:[.106,-.122,-.315],lean:[.02,.078,-.045],sight:[0,.0290,.194,.165],muz:[0,0,-.395],eject:[.020,.004,-.050],brass:[.023,.0060,.97],ejv:[1.5,1.2,-.1],kick:[.022,.026],back:25,flash:.27,...M,pk:1,reload(){return M.partial()},
 make(){const P=px(.001177,415,261),z=P.z,y=P.y,b=new Part(),c=new Part(),m=new Part();
  // stock, butt plate
  b.use('walnut',0).loft(P.st([[60,329,431,20,2.6],[80,324,424,21,2.5],[120,313,406,21.5,2.4],[165,302,381,21,2.3],[196,294,364,19.5,2.2],[208,298,358,18,2.2],[222,293,350,18.5,2.3],[245,289,338,18.5,2.5],[275,288,327,18,2.8],[298,288,319,17.5,3],[312,288,305,16.5,3]]),22,.004);
  b.use('blue',1).loft(P.st([[53,331,424,19.4,2.6],[61,328,433,20.6,2.6]]),20,.002);b.bar(z(236),z(312),y(291),y(284),.0110,0,4);b.pin(.0165,y(303),z(252),.0045,.0022);
  // receiver: flat sided, round on top, with the slot of the handle and the port on the right
  b.use('park',1).loft(P.st([[240,254,287,15.2,3.6],[262,253,288,16,4],[470,253,288,16,4],[482,254,286,15.6,4],[492,255,283,14.4,3.6],[527,256,282,13.4,3]]),24);
  b.use('black',5).bar(z(325),z(432),y(268),y(260),.0008,.0158,3,.0003);b.bar(z(440),z(478),y(270),y(257),.0010,.0158,3,.0003);
  // frame, trigger guard, magazine well, levers on the left
  b.use('blue',1).loft(P.st([[312,285,294,13,4],[340,284,298,14,4],[368,284,304,14.5,4],[402,284,303,14.5,4],[440,284,302,14.5,4.4],[446,284,304,15.6,5],[484,284,303,15.6,5]]),20);
  b.wire([[0,y(300),z(396)],[0,y(318),z(397)],[0,y(331),z(406)],[0,y(332),z(436)],[0,y(331),z(445)],[0,y(302),z(446)]],.0030,8);b.trg=[0,y(316),z(415)];b.wire([[0,y(300),z(414)],[0,y(316),z(411)],[0,y(327),z(417)]],.0028,6);
  for(const [x,yy,l]of[[372,293,.017],[397,293,.014]]){b.pin(-.0142,y(yy),z(x),.0055,-.0040);b.bar(z(x)+.003,z(x)-l,y(yy)-.0028,y(yy)+.0028,.0015,-.0178,4,.0006)}b.pin(-.0150,y(300),z(436),.0060,-.0035);
  for(const x of[350,456])b.pin(.0142,y(294),z(x),.0030,.0018);
  // grips and fore-end
  b.use('walnut',0);pgrip(b,z(378),y(298),z(346),y(388),.0160,.0225,.0215);b.pin(.0155,y(345),z(362),.0038,.0012);for(const [x,yy]of[[392,322],[386,340],[380,358]])b.ball(0,y(yy),z(x)+.002,.0135,.0055,.0060);
  b.loft(P.st([[527,264,295,20.5,2.6],[545,263,295.5,21.5,2.5],[620,263,294,21,2.4],[690,264,291,19.5,2.4],[702,266,288,17.5,2.4]]),22,.003);b.use([.13,.06,.025],0);for(const s of[-1,1])b.bar(z(556),z(686),y(281),y(274),.0010,s*.0204,3,.0004);
  // barrel and front sight
  b.use('blue',1).rod(0,0,[[z(520),.0125],[z(545),.0118],[z(640),.0100],[z(722),.0092],[z(723),.0122],[z(738),.0122],[z(739),.0092],[z(750),.0090]],18);b.use('black',5).rod(0,0,[[z(749.6),.0058],[z(751),.0058]],12);
  b.use('blue',1).bar(z(724),z(737),.010,.017,.0050,0,4);b.use('black',5).bar(z(726),z(735),.015,.0290,.0016,0,6,.0004);
  // rear sight: a bent plate with one hole, ears beside it
  b.use('blue',1).bar(z(268),z(246),y(255),y(251),.0110,0,4);b.use('black',5);face(b,dome(0,.0088,.0095,.0385),z(250.2),.0013,[circ(0,.0290,.0044)]);for(const s of[-1,1])b.use('blue',1).plate([[z(262),.010],[z(262),.017],[z(253),.040],[z(248),.040],[z(246),.030],[z(246),.010]],s*.0115,.0012,.0005);
  // bolt with its handle, at the back
  c.use('bright',1).bar(.060,.012,.000,.0065,.0008,.0160,3,.0003);c.use('blue',1);put(c,new Part().use('blue',1).rod(0,0,[[0,.0050],[.012,.0050],[.014,.0072],[.029,.0068]],12),(x,u,t)=>[.012-(-t),y(264)+u,z(338)-x]);
  // 30 round magazine
  m.use('blue',1).loft([[z(446),y(285),y(452),.0108,5],[z(480),y(285),y(452),.0108,5]],18,.0016);m.bar(z(444.5),z(481.5),y(455),y(450),.0118,0,5,.0008);m.use('grey',1).bar(z(446.5),z(443.5),y(450),y(306),.0045,0,4,.0005);m.use('black',5);for(let i=0;i<6;i++)m.pin(.0104,y(325+i*20),z(466),.0022,.0009);m.round(0,y(283),z(450),.023,.0058,.009);
  return {body:b,mag:m,bolt:c}}};
GUN.thompson.R=PIST(-.094,.056);GUN.thompson.L=REST_L(-.058,-.235);}
// MP 40: 833 mm with the stock out, 32 rounds, 500 a minute. Read off figs. 8 and 10 of Special Series 14 (Lone Sentry), straightened and scaled to the known length.
// Nothing holds the bolt after the last shot: the left hand draws the handle back first, then changes the magazine (same source, "To load and fire").
{const H0=[-.036,.020,-.165],M=F.magGun({at:[-.004,-.150,-.237],out:[-.10,-.26,.04],tr:-.120,first:1,ch:{h:'L',at:H0,tr:.120,f:[.45,-.10,-.89],b:[-.78,.60,.15]}});
GUN.mp40={hip:[.108,-.138,-.29],lean:[.02,.078,-.045],sight:[0,.0290,-.100,.36],muz:[0,0,-.490],eject:[.020,.010,-.215],brass:[.019,.0049,.97],ejv:[1.6,1.1,-.1],kick:[.016,.018],back:26,flash:.25,holds:1,...M,
 reload(n,p){const s=M.reload(n,p);s.bolt=[[0,1],[.10,1],[.18,0],[1,0]];return s},
 make(){const b=new Part(),c=new Part(),m=new Part();
  // barrel, hooded front sight, bar under the barrel
  b.use('blue',1).rod(0,0,[[-.300,.0135],[-.345,.0122],[-.420,.0092],[-.421,.0112],[-.468,.0112],[-.469,.0086],[-.474,.0086],[-.475,.0098],[-.489,.0096]],18);b.use('black',5).rod(0,0,[[-.4885,.0046],[-.4905,.0046]],12);
  b.use('blue',1).bar(-.446,-.466,.009,.018,.0045,0,4);b.use('black',5);vee(b,0,.012,.0290,-.457,.0046);b.use('blue',1).ring(0,.0275,-.457,.0118,.0016,.014);
  b.use('black',5).bar(-.325,-.424,-.0205,-.0105,.0045,0,4);b.use('blue',1).wire([[0,-.010,-.430],[0,-.024,-.428],[0,-.030,-.422],[0,-.026,-.416]],.0036,8);
  // barrel nut, magazine housing
  b.rod(0,0,[[-.268,.0205],[-.286,.0205],[-.288,.0182],[-.302,.0182],[-.304,.0165],[-.322,.0158]],20);for(let i=0;i<6;i++){const a=i*1.0472;b.bar(-.290,-.301,Math.sin(a)*.0185-.002,Math.sin(a)*.0185+.002,.002,Math.cos(a)*.0185,3,.0006)}
  b.rod(0,0,[[-.194,.0218],[-.200,.0218],[-.202,.0205],[-.270,.0205]],22);
  b.loft([[-.212,.004,-.071,.0145,4.6],[-.262,.004,-.071,.0145,4.6]],20,.002);b.loft([[-.210,-.064,-.073,.0162,4.6],[-.264,-.064,-.073,.0162,4.6]],18,.0012);b.pin(-.0150,-.022,-.218,.0065,-.0040);b.wire([[0,-.030,-.206],[0,-.042,-.200],[0,-.052,-.206]],.0050,8);
  b.use('black',5).bar(-.206,-.262,.0040,.0165,.0010,.0192,4,.0004);
  // receiver tube with the long slot of the handle, end cap
  b.use('blue',1).rod(0,0,[[.024,.0195],[-.196,.0195]],24);b.rod(0,-.001,[[.094,.0120],[.086,.0185],[.072,.0215],[.050,.0225],[.018,.0225],[.016,.0205]],24);
  b.use('black',5);put(b,new Part().use('black',5).bar(.010,-.182,-.0034,.0034,.0009,.0195,3,.0004),(x,u,t)=>{const a=2.50,q=Math.cos(a),s=Math.sin(a);return [x*q-u*s,x*s+u*q,t]});
  // lower half: bakelite sides, metal belly and locking pin
  b.use([.050,.027,.019],5).loft([[.078,-.004,-.046,.0150,3.2],[.050,-.004,-.052,.0178,3.6],[-.040,-.004,-.055,.0180,3.6],[-.150,-.004,-.058,.0178,3.6],[-.178,-.004,-.056,.0165,3.2],[-.190,-.004,-.036,.0140,2.6]],22,.003);
  b.use('blue',1).bar(.040,-.165,-.063,-.052,.0085,0,3.4);b.rod(0,-.064,[[-.150,.0070],[-.166,.0070]],12);for(const s of[-1,1]){b.bar(.040,-.176,-.0215,-.0185,.0012,s*.0184,4,.0005);b.pin(s*.0172,-.030,.028,.0040,s*.0018)}
  // grip, trigger
  b.use([.050,.027,.019],5);pgrip(b,.052,-.050,.098,-.150,.0148,.0185,.0200);b.use('blue',1);guard(b,.030,-.030,-.054,-.092,.004);
  // skeleton stock, folded out
  for(const s of[-1,1]){b.pin(s*.0165,-.030,.070,.0140,s*.0055);b.bar(.066,.356,-.0385,-.0245,.0028,s*.0185,4,.0008)}b.rod(0,-.0315,[[.350,.0060],[.362,.0060]],10);
  b.loft([[.352,.004,-.118,.0170,3],[.361,.006,-.121,.0190,3]],20,.003);
  // rear sight: a block and two plates with a V notch, 100 m standing
  b.use('blue',1).bar(-.074,-.114,.0165,.0225,.0080,0,4);b.bar(-.103,-.110,.0215,.0250,.0070,0,4);b.use('black',5);face(b,notch(0,.0100,.0200,.0290,'V',.0052,.0062),-.100,.0014);
  // the handle turns up and out at the left
  put(c,new Part().use('blue',1).rod(0,0,[[.012,.0052],[-.004,.0052],[-.008,.0068],[-.026,.0060]],12),(x,u,t)=>{const a=2.50,r=.024-t*.85;return [Math.cos(a)*r,Math.sin(a)*r+u,-.045+x]});
  // 32 round magazine
  m.use('blue',1).loft([[-.2185,-.030,-.243,.0112,5],[-.2555,-.030,-.243,.0112,5]],18,.0016);for(const s of[-1,1])m.bar(-.226,-.248,-.236,-.082,.0010,s*.0112,3,.0005);m.bar(-.2165,-.2575,-.246,-.240,.0124,0,5,.0008);m.round(0,-.026,-.222,.019,.0049,.010);
  return {body:b,mag:m,bolt:c}}};
GUN.mp40.R=PIST(-.092,.060);GUN.mp40.L=REST_L(-.082,-.160);}
})(window.AH);
