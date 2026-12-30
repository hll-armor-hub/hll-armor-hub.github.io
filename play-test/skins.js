// Skins for the guns you hold and for your own soldier. Data and code only, no pictures. Loads after heli-paint.js; SKINS.hook() runs when footmatch.js loads.
// A gun skin changes the clay shader's colours (no extra draw calls); a soldier skin recolours the box man before retro.js rounds him.
(function(A){
const T=window.THREE,V3=T.Vector3,HEAD=!!window.__HEADLESS;let F=null,U=null;
const KEY='ahskins';let store=null;const ls=()=>{try{return window.localStorage||null}catch(e){return null}};
function load(){if(!store){store={};try{store=JSON.parse(ls().getItem(KEY)||'{}')||{}}catch(e){}if(typeof store!=='object'||Array.isArray(store))store={};for(const k of['g','m'])if(!store[k]||typeof store[k]!=='object')store[k]={}}return store}
const persist=()=>{try{ls().setItem(KEY,JSON.stringify(store))}catch(e){}};
const L=h=>{const c=new T.Color(h),l=c.r*.3+c.g*.6+c.b*.1;for(const k of['r','g','b'])c[k]+=(l-c[k])*.38;const f=v=>Math.pow(v,1.9)*1.15;return[f(c.r),f(c.g),f(c.b)]}; // a screen colour, as the clay shader wants it (same curve as the sleeves)
// ---------- gun skins. wood / steel: [colour, strength]; p: 1 brushed patches, 2 stripes, 3 worn wash, 4 one plain paint; c: up to three paints; wrap: cloth round the fore-end
// side: who may pick it (none = everyone); era; when: 'snow' or 'sand' = only on such maps
const G=A.GUNSKINS={
 std:{name:'Factory',sub:'As it left the works',sw:[0x6b4023,0x3a3c40]},
 dark:{name:'Dark oiled',sub:'Years of linseed oil',sw:[0x4a2c1c,0x2b2d30],wood:[0x4a2c1c,.8],steel:[0x2b2d30,.5]},
 worn:{name:'Battle-worn',sub:'Scratched and rubbed bare',sw:[0x61432c,0x5d5c58],wood:[0x5c3d28,.8],steel:[0x595852,.5],wear:1},
 wrap:{name:'Burlap wrap',sub:'Sacking round the front',sw:[0x8d7a55,0x6b4023],wrap:0x8d7a55},
 od:{name:'Olive drab paint',sub:'One coat, everywhere',side:'US MAR UK VUS AUS',p:4,c:[0x565c37]},
 brush:{name:'Brushed green and brown',sub:'Painted in the field',side:'US UK SOV',era:'ww2',p:1,ps:2.7,c:[0x565b38,0x40372a,0x746a4a]},
 beach:{name:'Beach sand and brown',sub:'Pacific',side:'MAR JPN',p:1,ps:2.7,c:[0x857852,0x564632,0x585f3a]},
 ambush:{name:'Sand, green, red-brown',sub:'The three tank colors',side:'GER',p:1,ps:2.7,c:[0x9c8658,0x525c3a,0x64402f]},
 grey:{name:'Dark gray paint',sub:'Early-war gray',side:'GER',p:4,c:[0x3f4346]},
 prot:{name:'Protective green',sub:'Soviet army green',side:'SOV NVA',p:4,c:[0x4f5a36]},
 jgreen:{name:'Khaki green paint',sub:'Hand-brushed',side:'JPN',p:4,c:[0x646544]},
 tiger:{name:'Tiger stripe',sub:'Jungle',side:'VUS AUS',p:2,ps:3,c:[0x59633b,0x25271e,0x6f6240]},
 leaf:{name:'Jungle leaf',sub:'Green, black and tan',side:'VUS AUS NVA',p:1,ps:3.2,c:[0x4c5a34,0x2e2f23,0x6f6743]},
 mud:{name:'Red mud',sub:'Highlands dirt',side:'VUS AUS NVA',p:3,c:[0x5f4836]},
 snow:{name:'Winter whitewash',sub:'Snow maps only',side:'US UK GER SOV',era:'ww2',when:'snow',p:3,c:[0xdedfd8],ink:'#23221f'},
 sand:{name:'Desert sand',sub:'Desert maps only',side:'UK GER US',era:'ww2',when:'sand',p:3,c:[0xb79f6c],ink:'#23221f'}};
const nat=team=>A.era==='vn'?(team==='GER'?'NVA':A.allies==='AUS'?'AUS':'VUS'):team==='GER'?(A.axis==='JPN'?'JPN':'GER'):A.axis==='JPN'?'MAR':A.allies==='UK'?'UK':A.allies==='SOV'?'SOV':'US';
const seas=()=>A.winter||(A.M&&A.M.winter)?'snow':A.isDesertMap&&A.isDesertMap()?'sand':'';
const VN=n=>n==='VUS'||n==='AUS'||n==='NVA',may=(s,n)=>!!s&&(!s.side||s.side.split(' ').includes(n))&&(!s.era||(s.era==='vn')===VN(n)),fits=(s,n)=>may(s,n)&&(!s.when||s.when===seas());
// ---------- the shader: the clay of fpguns.js with paint on top ----------
const DECL=`uniform vec4 uWd,uSt,uWrp;uniform vec3 uP1,uP2,uP3;uniform vec2 uWz;uniform float uPm,uPs,uWe,uDo;uniform sampler2D uDc;uniform vec4 uDr;`;
const BODY=`
 float lu=dot(vC,vec3(.3,.6,.1));bool body=k<.5||((k<1.5||k>4.5)&&lu<.17);
 if(k<.5)alb=mix(alb,uWd.rgb*(.75+.25*lu/.14),uWd.a);else if(k<1.5&&lu<.17)alb=mix(alb,uSt.rgb,uSt.a);
 if(uWe>.5&&body){float sc=texture2D(uN,vec2(vP.z*1.1,(vP.y+vP.x*.6)*11.)).b;alb=mix(alb,k<.5?vec3(.50,.33,.17):vec3(.34,.33,.31),smoothstep(.66,.74,sc)*.55+clamp(cv,0.,1.)*.5);}
 if(uWz.y>uWz.x&&body&&vP.z>uWz.x&&vP.z<uWz.y){float a=atan(vP.y+.03,vP.x)/6.2832,s=fract(vP.z*34.+a+N*.12);alb=uWrp.rgb*(.72+.4*smoothstep(0.,.18,s)*smoothstep(1.,.86,s))*(.8+.4*b.b);h+=.0011*smoothstep(0.,.16,s)*smoothstep(1.,.9,s);k=3.;}
 else if(uPm>.5&&(uPm>4.5||body)){vec4 q=tri(vP*uPs+vec3(.31,.17,.53),o);float m=q.r,w=q.b;vec3 pc=uP1;float cover=1.;
  if(uPm<1.5||uPm>5.5&&uPm<6.5){pc=mix(pc,uP2,smoothstep(.53,.555,m));pc=mix(pc,uP3,smoothstep(.56,.585,w)*(1.-smoothstep(.5,.53,m)));}
  else if(uPm<2.5||uPm>6.5){float s=sin(vP.z*uPs*26.+m*9.+(vP.y+vP.x)*uPs*9.);pc=mix(pc,uP3,smoothstep(.35,.5,-s)*step(.45,w));pc=mix(pc,uP2,smoothstep(.42,.54,s));}
  else if(uPm<3.5)cover=smoothstep(.70,.60,m*.6+N*.4+cv*.5);
  if(uPm<4.5){cover*=1.-smoothstep(.45,.75,cv*(.45+N))*.85;alb=mix(alb,pc*(.88+.24*N),cover);if(cover>.5){k=6.;}}else alb=pc;}
 if(uDo>.5&&o.x<-.35){vec2 u=(vec2(vP.z,vP.y)-uDr.xy)*uDr.zw;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 d=texture2D(uDc,u);alb=mix(alb,d.rgb*(.85+.3*N),d.a*(1.-.55*smoothstep(.56,.70,a.b)));}}`;
const v4=()=>({value:new T.Vector4()}),v3=()=>({value:new V3()});
function matOf(own){const m=F.clay(),u=Object.assign({},U,own,{uWd:v4(),uSt:v4(),uWrp:v4(),uP1:v3(),uP2:v3(),uP3:v3(),uWz:{value:new T.Vector2()},uPm:{value:0},uPs:{value:4},uWe:{value:0},uDo:{value:0},uDc:{value:null},uDr:v4()});
 const at='float cv=clamp(',i=m.fragmentShader.indexOf('if(k<.5){float g=');if(i<0||!m.fragmentShader.includes(at))throw Error('skins: clay shader changed');
 const fs=(m.fragmentShader.slice(0,i)+BODY.trim()+'\n '+m.fragmentShader.slice(i)).replace('uniform float uFl,',DECL+'uniform float uFl,');
 return new T.ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:fs,uniforms:u,extensions:m.extensions})}
function setMat(m,s){const u=m.uniforms,c=s.c||[];u.uWd.value.set(...(s.wood?L(s.wood[0]):[0,0,0]),s.wood?s.wood[1]:0);u.uSt.value.set(...(s.steel?L(s.steel[0]):[0,0,0]),s.steel?s.steel[1]:0);
 u.uP1.value.set(...L(c[0]||0));u.uP2.value.set(...L(c[1]||c[0]||0));u.uP3.value.set(...L(c[2]||c[0]||0));u.uPm.value=s.p||0;u.uPs.value=s.ps||4;u.uWe.value=s.wear?1:0;if(s.wrap)u.uWrp.value.set(...L(s.wrap),1)}
// ---------- kill marks: painted on the flattest spot of the gun's left side, right behind the front hand ----------
function spot(def,n){if(def.mark)return def.mark;const zs=.006,ys=.003,z0=n.dL.at.z+.045,NZ=52,NY=56,y0=-.13,X=new Float32Array(NZ*NY).fill(9),K=new Float32Array(NZ*NY);
 for(const k in n.pt){if(k!=='body'&&Object.keys(n.pt)[0]!==k)continue;const g=n.pt[k].geometry,p=g.attributes.position.array,ix=g.index.array,kd=g.attributes.aK.array;
  for(let t=0;t<ix.length;t+=3){const [a,b,c]=[ix[t]*3,ix[t+1]*3,ix[t+2]*3],A2=(p[b+2]-p[a+2])*(p[c+1]-p[a+1])-(p[c+2]-p[a+2])*(p[b+1]-p[a+1]);if(Math.abs(A2)<1e-9)continue;
   const i0=Math.max(0,Math.ceil((Math.min(p[a+2],p[b+2],p[c+2])-z0)/zs)),i1=Math.min(NZ-1,Math.floor((Math.max(p[a+2],p[b+2],p[c+2])-z0)/zs)),j0=Math.max(0,Math.ceil((Math.min(p[a+1],p[b+1],p[c+1])-y0)/ys)),j1=Math.min(NY-1,Math.floor((Math.max(p[a+1],p[b+1],p[c+1])-y0)/ys));
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const z=z0+i*zs,y=y0+j*ys,v=((z-p[a+2])*(p[c+1]-p[a+1])-(p[c+2]-p[a+2])*(y-p[a+1]))/A2,w=((p[b+2]-p[a+2])*(y-p[a+1])-(z-p[a+2])*(p[b+1]-p[a+1]))/A2;if(v<0||w<0||v+w>1)continue;const x=p[a]+(p[b]-p[a])*v+(p[c]-p[a])*w,q=i*NY+j;if(x<X[q]){X[q]=x;K[q]=kd[ix[t]*2]}}}}
 let best=[-1e9,0,0,.14,.026];for(const [w,h]of[[.17,.030],[.14,.025],[.11,.020],[.085,.016]]){const a=Math.round(w/zs),b=Math.round(h/ys);for(let i=0;i+a<NZ;i+=2)for(let j=0;j+b<NY;j++){let lo=9,hi=-9,ok=1,kk=0;for(let u=0;u<=a&&ok;u+=2)for(let v=0;v<=b;v+=2){const x=X[(i+u)*NY+j+v];if(x>8){ok=0;break}lo=Math.min(lo,x);hi=Math.max(hi,x);kk+=K[(i+u)*NY+j+v]<.5?0:0}
   if(!ok)continue;const sc=w*6-(hi-lo)*70-i*.006+j*.004;if(sc>best[0])best=[sc,z0+i*zs,y0+j*ys,w,h]}}
 return def.mark=best[0]>-1e8?best.slice(1):null}
function marks(m,def,n,k){const u=m.uniforms,t=k.tally?Math.min(k.kills||0,25):0;if(!t){u.uDo.value=0;return}const r=spot(def,n);if(!r){u.uDo.value=0;return}
 let tx=u.uDc.value;if(!tx){const c=document.createElement('canvas');c.width=512;c.height=96;tx=u.uDc.value=new T.CanvasTexture(c);tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.anisotropy=4}
 const c=tx.image,x=c.getContext('2d'),col=k.ink||'#d9d2bd';x.clearRect(0,0,512,96);x.fillStyle=col;x.globalAlpha=.004;x.fillRect(0,0,512,96);x.globalAlpha=1;x.fillStyle=x.strokeStyle=col;x.lineCap='round';
 {const H=64,Y=16,st=15;x.lineWidth=7;let X=10;for(let i=0;i<t;i++){if(i%5===4){x.beginPath();x.moveTo(X-st*4.5,Y+H*.82);x.lineTo(X-st*.2,Y+H*.16);x.stroke();X+=st*.9}else{x.beginPath();x.moveTo(X+Math.sin(i*7)*1.5,Y+Math.sin(i*3)*2);x.lineTo(X+Math.sin(i*5)*2,Y+H);x.stroke();X+=st}}}
 tx.needsUpdate=true;u.uDr.value.set(r[0],r[1],1/r[2],1/r[3]);u.uDo.value=1}
const SK=A.SKINS={nat,fits,may,spot,gunMat:null,armMat:null};
const low=m=>{if(!m)return;const lo=!!(A.sel&&A.sel.q==='low');if(!!m.defines.LOW!==lo){if(lo)m.defines.LOW=1;else delete m.defines.LOW;m.needsUpdate=true}};
const wear=(m,s,def,n,k)=>{low(m);setMat(m,s);if(s.wrap){const z=n.dL.at.z;m.uniforms.uWz.value.set(z-.10,z+.085)}else m.uniforms.uWz.value.set(0,0);marks(m,def,n,s.ink?Object.assign({},k,{ink:s.ink}):k)};
SK.gun=function(p,k){const n=p.hands&&p.hands.gun;if(!n||!n.pt)return;const s=fits(G[k.skin],nat(p.team))?G[k.skin]:G.std,plain=s===G.std&&!(k.tally&&k.kills);if(plain&&!n.sk1)return;n.sk1=1;if(plain){for(const q in n.pt)if(n.pt[q].material===SK.gunMat)n.pt[q].material=F.clay();return}
 const m=SK.gunMat||(SK.gunMat=matOf());wear(m,s,n.def,n,k);for(const q in n.pt)if(n.pt[q].material===F.clay())n.pt[q].material=m};
const sleeves=(p,f)=>{const g=p.hands&&p.hands.g;if(!g)return;const h=f?f.c[0]:p.sleeve,geo=F.sleeveGeo(h),m=f&&f.p?SK.armMat||(SK.armMat=matOf()):F.clay();if(f&&f.p){low(m);setMat(m,{p:f.p===2?7:6,c:f.c,ps:f.ps||2.6})}const old=p._slv||F.sleeveGeo(p.sleeve);g.traverse(o=>{if(o.isMesh&&(o.geometry===old||o.geometry===F.sleeveGeo(p.sleeve))){o.geometry=geo;o.material=m}});p._slv=geo};
SK.pat=(f,x,y,z)=>pat(f,x,y,z);SK.gearGeo=(part,k)=>{const B=[];gear(B,part,[0,0,0],k);return B.length?wr(B):null}; // for faceitems.js
SK.arms=(p,look)=>sleeves(p,CLOTH[look&&look.uni]);
// ---------- your soldier ----------
// uni: [shirt/trousers patterns]. p 0 plain, 1 patches, 2 stripes, 3 angular splinter
const WHITE=[0xd6d7d0,0xcbccc4];
const CLOTH=A.CLOTHS={
 hbt:{name:'Camouflage twill',sub:'Normandy, 1944',side:'US',p:1,c:[0x707248,0x4a4630,0x9a8a5c]},
 olive:{name:'Olive field jacket',sub:'M1943',side:'US',p:0,c:[0x5c6040,0x545838]},
 wool:{name:'Brown wool',sub:'Shirt and trousers',side:'US',p:0,c:[0x6f6045,0x65573f]},
 frog:{name:'Spotted beach camo',sub:'Marines, Pacific',side:'MAR',p:1,c:[0x8d8259,0x5d4c34,0x5f6b42]},
 khaki:{name:'Light khaki',sub:'Tropical cotton',side:'MAR',p:0,c:[0x9a8d66,0x91845e]},
 smock:{name:'Brushed smock',sub:'Airborne',side:'UK',p:1,c:[0x857a52,0x4f5a38,0x5a4233]},
 drab:{name:'Dark battledress',sub:'Unfaded wool',side:'UK',p:0,c:[0x5b5138,0x534a33]},
 amoeba:{name:'Scout camo suit',sub:'Big dark blots',side:'SOV',p:1,c:[0x757a4b,0x3f3a2a,0x757a4b]},
 padded:{name:'Padded jacket',sub:'Quilted, winter issue',side:'SOV',p:0,c:[0x6a6147,0x6a6846]},
 splinter:{name:'Splinter smock',sub:'Army pattern',side:'GER',p:3,c:[0x8c8a66,0x4a5a3c,0x5e4632]},
 reed:{name:'Summer green',sub:'Light cotton',side:'GER',p:0,c:[0x66704f,0x5d6748]},
 field:{name:'Faded gray',sub:'Washed out wool',side:'GER',p:0,c:[0x7c8178,0x60645e]},
 tgreen:{name:'Tropical green',sub:'Late war',side:'JPN',p:0,c:[0x5f6844,0x58613f]},
 tigers:{name:'Tiger stripe',sub:'Jungle',side:'VUS AUS',p:2,c:[0x5f6a3e,0x24261c,0x7d7048]},
 erdl:{name:'Leaf camo',sub:'Green, brown and black',side:'VUS',p:1,c:[0x5b6b3c,0x37301f,0x7d7a4b]},
 faded:{name:'Sun-bleached',sub:'A year in the sun',side:'VUS AUS',p:0,c:[0x7d7f5c,0x767856]},
 dgreen:{name:'Dark green',sub:'Regular army',side:'NVA',p:0,c:[0x4a563a,0x445035]},
 tan:{name:'Khaki tan',sub:'Regular army',side:'NVA',p:0,c:[0x90855a,0x877c53]},
 black:{name:'Black cotton',sub:'Village fighter',side:'NVA',p:0,c:[0x2a2a2d,0x262629]},
 white:{name:'Snow suit',sub:'Snow maps only',side:'US UK GER SOV',when:'snow',p:0,c:WHITE,hat:0xc9cac3}};
// everything else on the man: [key, name, group, sides]
const KIT=[['net','Net','Helmet','US MAR UK GER SOV JPN VUS'],['leaves','Leaves','Helmet'],['bar','White bar','Helmet','US MAR'],['bars','Two bars','Helmet','US MAR VUS'],['goggles','Goggles','Helmet','US MAR GER VUS'],['bando','Bandolier','Gear'],['frags','Grenades','Gear'],['roll','Blanket roll','Gear'],['canteen','Canteen','Gear'],['scarf','Scarf','Gear']];
const kitOk=(k,n)=>{const q=KIT.find(q=>q[0]===k);return !!q&&(!q[3]||q[3].split(' ').includes(n))},UNIS=Object.keys(CLOTH);
// what a man wears on this map: only things his side had, and the snow suit only in snow
SK.wear=(d,n,force)=>{const o={};if(!d||typeof d!=='object')return o;if(d.snow&&(force||seas()==='snow')&&may(CLOTH.white,n))o.uni='white';else if(fits(CLOTH[d.uni],n)&&!CLOTH[d.uni].when)o.uni=d.uni;for(const q of KIT)if(d[q[0]]&&kitOk(q[0],n))o[q[0]]=1;if(o.bars)delete o.bar;return o};
const some=o=>Object.keys(o).length?o:null;
SK.mine=team=>some(SK.wear(load().m[nat(team)],nat(team)));
SK.of=s=>!s?null:s===A.player?SK.mine(s.team):s.look||null;
// for net.js: a look as two small numbers, checked on arrival
SK.row=team=>{const l=SK.mine(team)||{};return[l.uni?UNIS.indexOf(l.uni)+1:0,KIT.reduce((n,q,i)=>n|(l[q[0]]?1<<i:0),0)]};
SK.rowOk=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isInteger)&&v[0]>=0&&v[0]<=UNIS.length&&v[1]>=0&&v[1]<1<<KIT.length;
SK.unrow=(v,team)=>{const d={uni:UNIS[v[0]-1]};if(d.uni==='white')d.snow=1;KIT.forEach((q,i)=>{if(v[1]&1<<i)d[q[0]]=1});return some(SK.wear(d,nat(team)))};
const NET=0x3b3d2a,LEAF=[0x4d6229,0x3f5524,0x5f6e33];
// boxes in, boxes out. off: where the part sits on the painted sheet (retro.js)
const rd=(g,off)=>{const p=g.attributes.position.array,c=g.attributes.color.array,R=[];for(let b=0;b<p.length/108;b++){const P=[...p.slice(b*108,b*108+108)],k=[c[b*108],c[b*108+1],c[b*108+2]];let lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<108;i++){lo[i%3]=Math.min(lo[i%3],P[i]+off[i%3]);hi[i%3]=Math.max(hi[i%3],P[i]+off[i%3])}R.push({P,k,c:lo.map((v,i)=>(v+hi[i])/2),h:lo.map((v,i)=>(hi[i]-v)/2)})}return R};
const wr=B=>{const g=new T.BufferGeometry(),P=[],C=[];for(const b of B){P.push(...b.P);for(let i=0;i<36;i++)C.push(...b.k)}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();return g};
const rgb=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
const bx=(w,h,d,x,y,z,col,off,ry,rx)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed();if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x-off[0],y-off[1],z-off[2]);return{P:[...g.attributes.position.array],k:rgb(col),c:[x,y,z],h:[w/2,h/2,d/2]}};
function gear(B,part,off,k){const add=(...a)=>B.push(bx(...a.slice(0,7),off,a[7],a[8]));
 if(part==='head'||part==='all'){if(k.leaves)for(let i=0;i<20;i++){const a=i*2.4,q=(i%4)/3,r=.185-.10*q*q;add(.085+.02*(i%3),.012,.042,Math.cos(a)*r,1.725+.10*q,Math.sin(a)*r,LEAF[i%3],-a+.9*Math.sin(i*7),(i%2?1:-1)*(.45+.5*((i*7%5)/5)))}
  if(k.bar)add(.026,.085,.02,0,1.745,.207,0xe6e2d4);if(k.bars)for(const x of[-.022,.022])add(.018,.075,.014,x,1.745,.203,0xe6e2d4);
  if(k.goggles){add(.375,.024,.395,0,1.712,0,0x2a2a24);for(const x of[-.056,.056]){add(.10,.07,.03,x,1.722,.20,0x26251f);add(.074,.046,.02,x,1.722,.214,0x8d9a92)}}}
 if(part==='tor'||part==='all'){if(k.bando)for(let i=0;i<6;i++)add(.08,.095,.075,-.19+i*.072,1.36-i*.08,.165+.022*Math.sin(i/5*3.14),0x8a8258,0,0);
  if(k.frags)for(const x of[-.15,.16])add(.075,.10,.075,x,1.17,.21,0x39402a);if(k.roll)add(.46,.13,.13,0,1.385,-.185,0x6e6b48);if(k.canteen)add(.12,.16,.08,-.2,.86,-.15,0x6a6645);if(k.scarf)add(.27,.08,.27,0,1.435,0,0x9a9068)}}
function noise(x,y,z){const h=(a,b,c)=>{let q=(a*374761393+b*668265263+c*1274126177)|0;q=Math.imul(q^(q>>>13),1274126177);return((q^(q>>>16))>>>0)/4294967296},i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let r=0;const f=[x-i,y-j,z-k].map(t=>t*t*(3-2*t));for(let c=0;c<8;c++)r+=h(i+(c&1),j+(c>>1&1),k+(c>>2))*(c&1?f[0]:1-f[0])*(c&2?f[1]:1-f[1])*(c&4?f[2]:1-f[2]);return r}
const pat=(f,x,y,z)=>{const c=f.c;if(f.p===2){const s=Math.sin(y*46+noise(x*7,y*7,z*7)*9);return s>.35?c[1]:s<-.55?c[2]:c[0]}if(f.p===3){const q=(a,b,t)=>Math.floor(a*x*7+b*y*7+t*z*7+9),v=noise(q(1,.6,.3)+.5,q(-.5,1,.8)*3.1,0);return v>.66?c[1]:v<.3?c[2]:c[0]}const a=noise(x*11+5,y*9,z*11),b=noise(x*13-7,y*11+3,z*13);return a>.58?c[1]:b>.62?c[2]:c[0]};
// triangles split until small, then coloured one by one: hard-edged cloth pattern that keeps the PS1 look
function finish(g,mk,k){const f=CLOTH[k.uni],net=k.net;if(!(f&&f.p)&&!net)return g;const at=['position','normal','color','aT'],src=at.map(a=>g.attributes[a].array),out=at.map(()=>[]);let leg=0;const eq=(i,c)=>Math.abs(src[2][i]-c[0])+Math.abs(src[2][i+1]-c[1])+Math.abs(src[2][i+2]-c[2])<.004;
 const emit=(t,m,d)=>{const p=t.map(v=>v[3]),l=[0,1,2].map(i=>Math.hypot(...p[i].map((q,j)=>q-p[(i+1)%3][j]))),M=Math.max(...l);if(M>(m==='net'?.035:.055)&&d<5){const i=l.indexOf(M),a=t[i],b=t[(i+1)%3],c=t[(i+2)%3],q=a.map((v,n)=>v.map((w,j)=>(w+b[n][j])/2));emit([a,q,c],m,d+1);emit([q,b,c],m,d+1);return}
  const c=[0,1,2].map(j=>(p[0][j]+p[1][j]+p[2][j])/3);let col=t[0][2];if(m==='net'){const an=Math.atan2(c[2],c[0])*5.1,v=c[1]*52;if(Math.min(Math.abs(Math.sin(an*1.57+v*.8)),Math.abs(Math.sin(an*1.57-v*.8)))<.30)col=rgb(NET)}else col=rgb(pat(f,...c));
  for(const v of t){out[0].push(...v[0]);out[1].push(...v[1]);out[2].push(...col);out[3].push(...v[3])}};
 const n=src[0].length/9;for(let t=0;t<n;t++){if(g.userData.leg&&t*3===g.userData.leg*3)leg=out[0].length/3;const v=[0,1,2].map(i=>src.map(s=>[...s.slice((t*3+i)*3,(t*3+i)*3+3)])),m=net&&eq(t*9,mk.hat)&&src[3][t*9+1]>1.6?'net':f&&f.p&&(eq(t*9,mk.top)||eq(t*9,mk.leg))?'cloth':0;if(m)emit(v,m,0);else for(let i=0;i<3;i++)out.forEach((o,q)=>o.push(...v[i][q]))}
 const r=new T.BufferGeometry();at.forEach((a,i)=>r.setAttribute(a,new T.Float32BufferAttribute(out[i],3)));if(g.userData.leg)r.userData.leg=g.userData.leg;return r}
function dye(B,part,off,k){const f=CLOTH[k.uni],hd=part==='head',st=part==='all';const mk=k._mk,H=hd||st?B.find((b,i)=>i>(st?6:1)&&b.c[1]>1.6&&b.h[0]>.09&&b.h[2]>.09&&b.h[1]>.045):0;if(H)mk.hat=f&&f.hat?rgb(f.hat):H.k;B.forEach((b,i)=>{const y=b.c[1];if(f){if(st&&(i===2||i===4||i===5)||part==='tor'&&i===0||part==='arm'&&i===0)b.k=mk.top;if(st&&i<2||part==='leg'&&i===0)b.k=mk.leg}
  if((st&&i>6||hd&&i>1)&&y>1.6&&b.h[0]>.09&&b.h[2]>.09){if(H&&(k.net||f&&f.hat))b.k=mk.hat}});gear(B,part,off,k);return B}
const CG=new Map();
SK.dress=function(g,kind,look){const key=JSON.stringify(look),c=CG.get(g)||CG.set(g,{}).get(g);if(c[key])return c[key];const f=CLOTH[look.uni],k=Object.assign({},look,{_mk:{top:rgb(f?f.c[0]:0),leg:rgb(f?(f.p?f.c[0]:f.c[1]):1),hat:[9,9,9]}}),P=A.ps,Z=[0,0,0];
 if(kind==='stand')return c[key]=finish(P.stand(wr(dye(rd(g,Z),'all',Z,k))),k._mk,k);
 const O={tor:[0,.82,0],hd:[0,1.58,0],arm:[.33,1.38,.04],leg:[.12,.82,0]},q=Object.assign({},g);for(const a in O)q[a]=wr(dye(rd(g[a],O[a]),a==='hd'?'head':a,O[a],k));const r=P.pose(q);for(const a in O)r[a]=finish(r[a],k._mk,k);return c[key]=r};
// ---------- worn in the match ----------
// kill marks: the men you shot with this gun in this match
let tm=null,T0={};const tally=k=>{if(tm!==A.M){tm=A.M;T0={}}return T0[k]||0},gk=G=>G.key||G.shape||'garand';
const mineGun=p=>{const g=load().g[gk(p.gun)]||{},w=seas(),n=nat(p.team),s=w&&g[w]&&fits(G[w],n)?w:g.skin;return{skin:s,tally:g.tally,kills:tally(gk(p.gun))}};
SK.apply=function(p,all){if(!F||!p||!p.foot||!p.hands||p!==A.player&&!all)return;try{if(p.gun&&p.hands.gun)SK.gun(p,mineGun(p));SK.arms(p,SK.mine(p.team)||{})}catch(e){console.log('[skins]',e.message)}};
SK.hook=function(){if(F||HEAD||!A.FPK||!A.gunBuild)return;F=A.FPK;U=F.U;const S=A.Soldier.prototype,b0=A.gunBuild,m0=S.mark;
 A.gunBuild=function(p){b0.apply(this,arguments);if(p.rng||!p.net&&!p.gid)SK.apply(p,1)}; // friends' own copies are never drawn from the inside
 S.mark=function(k){if(this===A.player&&k>=2&&this.cur==='gun'&&this.gun&&!this.fly){const q=gk(this.gun);tally(q);T0[q]=(T0[q]||0)+1;if((load().g[q]||{}).tally)SK.apply(this)}return m0.apply(this,arguments)}};
SK._test=(gun,skin,uni,kit)=>{const d=load(),n=nat(A.player.team);d.g[gun]={skin,snow:1,sand:1,tally:1};d.m[n]=Object.assign({uni,snow:1},kit)}; // for the test pages, saves nothing
Object.defineProperty(SK._test,'data',{get:load});
// ---------- the shop: Uniform, Helmet and gear, Guns. Same look and buttons as the tank paint shop ----------
const SIDES=[['US','US'],['MAR','US Marines'],['UK','UK'],['SOV','SOV'],['GER','GER'],['JPN','JPN'],['VUS','US Vietnam'],['AUS','Australia'],['NVA','NVA']],
 CTX={US:['ww2','US'],MAR:['ww2','US',0,'JPN'],UK:['ww2','US','UK'],SOV:['ww2','US','SOV'],GER:['ww2','GER'],JPN:['ww2','GER',0,'JPN'],VUS:['vn','US'],AUS:['vn','US','AUS'],NVA:['vn','GER']};
// the game's own builders, asked for another side than the one in the match
const as=(n,f)=>{const o=[A.era,A.allies,A.axis,A.scene,A.desert],[e,t,l,x]=CTX[n],vn=n===nat(t)&&A.M;A.era=e;A.allies=l||'US';A.axis=x||null;A.scene=new T.Scene();if(!vn)A.desert=false;try{return f(t)}finally{[A.era,A.allies,A.axis,A.scene,A.desert]=o}};
const el=(t,c,x,p)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.appendChild(e);return e},hx=h=>'#'+('00000'+h.toString(16)).slice(-6);
SK.menu=function(root,opt){opt=opt||{};A.custom.css();root.innerHTML='';const R=el('div','cz-root',null,root),L=JSON.parse(JSON.stringify(load())),top=el('div','cz-top',null,R);let closed=false,tab=opt.tab||'uni',side=opt.side||'US',gun='',need=true,ready=!!F,again=0,show=seas();
 el('div','cz-title','Soldier and guns',top);const bar=el('div','cz-vehs',null,top),bS={};for(const [k,n]of SIDES){bS[k]=el('button','cz-btn cz-side',n,bar);bS[k].onclick=()=>{side=k;gun='';refresh()}}
 const bT=opt.tank?el('button','cz-btn','Tank',top):null,bB=el('button','cz-btn','Back',top),bD=el('button','cz-btn cz-pri','Save',top),body=el('div','cz-body',null,R),prev=el('div','cz-prev',null,body),nm=el('div','cz-vname','',prev);el('div','cz-hint','drag to turn',prev);
 const panel=el('div','cz-panel',null,body),tabs=el('div','cz-tabs',null,panel),pane=el('div','cz-pane',null,panel),tB={};for(const [k,n]of[['uni','Uniform'],...(SK.ITEMS?[['face','Face']]:[]),['kit','Gear'],['gun','Guns']]){tB[k]=el('button','cz-btn',n,tabs);tB[k].onclick=()=>{tab=k;hand=0;ang=k==='gun'?.15:k==='face'?.35:.5;t0=0;refresh()}}
 const man=()=>L.m[side]||(L.m[side]={}),card=(p,sw,n,sub,on,f)=>{const b=el('button','cz-btn cz-sch'+(on?' cz-on':''),null,p),w=el('span','cz-sw',null,b);for(const c of sw)el('i',null,null,w).style.background=hx(c);const t=el('span',null,null,b);el('span','cz-sn',n,t);el('span','cz-ss',sub,t);b.onclick=()=>{f();refresh()}};
 const guns=()=>as(side,t=>{const o=[];for(const k of['rifle','carbine','smg','bar','mg','sniper']){if((k==='carbine'||k==='bar')&&side!=='US'&&side!=='MAR'||k==='sniper'&&!A.sniperFor)continue;const g=A.gunFor(t,k,A.era,A.allies);if(g&&!o.includes(g))o.push(g)}return o});
 function refresh(){for(const k in bS)bS[k].classList.toggle('cz-on',k===side);for(const k in tB)tB[k].classList.toggle('cz-on',k===tab);need=true;const y=pane.scrollTop;pane.innerHTML='';const m=man(),l=el('div','cz-list',null,pane);
  nm.textContent=SIDES.find(q=>q[0]===side)[1];
  if(tab==='uni'){card(l,[0x8a8a6a,0x6a6a50],'Standard issue','What the others wear',!m.uni,()=>{delete m.uni;show=''});for(const k in CLOTH){const c=CLOTH[k];if(!may(c,side))continue;card(l,c.c,c.name,c.sub,c.when?m.snow:m.uni===k,()=>{if(c.when){m.snow=m.snow?0:1;show=m.snow?c.when:''}else{m.uni=k;show=''}})}
   el('div','cz-note','You see your own sleeves. Friends see the whole man.'+(may(CLOTH.white,side)?' The snow suit goes on by itself on snow maps, over the uniform you pick.':''),pane)}
  else if(tab==='face'){l.remove();const lab=(t,p)=>{el('div','cz-lab',t,p).style.margin='8px 0 4px';return el('div','cz-grid',null,p)},one=(g,n,c,on,f)=>{const b=el('button','cz-btn cz-sch'+(on?' cz-on':''),null,g);if(c!==null){const w=el('span','cz-sw',null,b);w.style.width='16px';el('i',null,null,w).style.background=hx(c)}el('span','cz-sn',n,b);b.onclick=()=>{f();refresh()}};
   const r=el('div','cz-row',null,pane),nf=A.CLAY.heads,rnd=n=>Math.floor(Math.random()*n);el('button','cz-btn','Surprise me',r).onclick=()=>{for(const s of SK.SLOTS){const q=SK.ITEMS[s][1];if(Math.random()<.62)m[s]=q[rnd(q.length)][0];else delete m[s]}m.face=rnd(nf);refresh()};
   el('button','cz-btn','Take everything off',r).onclick=()=>{for(const s of SK.SLOTS)delete m[s];refresh()};const w=el('button','cz-btn','Same on every side',r);w.onclick=()=>{for(const [n]of SIDES){if(n===side)continue;const d=L.m[n]||(L.m[n]={});for(const s of SK.SLOTS)if(m[s])d[s]=m[s];else delete d[s]}w.textContent='Done'};
   const g=lab('Man',pane);g.style.gridTemplateColumns='repeat(auto-fill,minmax(64px,1fr))';one(g,'Any',null,m.face===undefined,()=>{delete m.face});for(let i=0;i<nf;i++)one(g,''+(i+1),null,m.face===i,()=>{m.face=i});
   for(const s of SK.SLOTS){const[t,Q]=SK.ITEMS[s],g=lab(t,pane);one(g,'Nothing',null,!m[s],()=>{delete m[s]});for(const[k,n,c]of Q)one(g,n,c,m[s]===k,()=>{if(m[s]===k)delete m[s];else m[s]=k})}
   el('div','cz-note','One thing from each group, in any mix. Friends see it on you. Only looks.',pane)}
  else if(tab==='kit'){for(const h of['Helmet','Gear']){el('div','cz-lab',h,pane).style.margin='8px 0 4px';const g=el('div','cz-grid',null,pane);for(const [k,n,q]of KIT){if(q!==h||!kitOk(k,side))continue;const b=el('button','cz-btn cz-chk'+(m[k]?' cz-on':''),null,g);el('b',null,null,b);el('span',null,h==='Helmet'&&k==='net'?'Helmet net':n,b);b.onclick=()=>{if(m[k])delete m[k];else{m[k]=1;if(k==='bar')delete m.bars;if(k==='bars')delete m.bar}refresh()}}}
   el('div','cz-note','Only looks: gear does not change ammunition, speed or protection.',pane)}
  else if(!ready){el('div','cz-note','Loading the guns...',pane);if(!again){again=1;Promise.resolve(A.loadFoot&&A.loadFoot()).then(ok=>{ready=!!F;if(!closed){if(ready)refresh();else pane.textContent='The guns did not load. Close this and try again.'}})}}
  else{const Q=guns(),r=el('div','cz-row',null,null);pane.insertBefore(r,l);if(!Q.some(g=>gk(g)===gun))gun=gk(Q[0]);for(const g of Q){const b=el('button','cz-btn'+(gk(g)===gun?' cz-on':''),g.name,r);b.onclick=()=>{gun=gk(g);refresh()}}nm.textContent=Q.find(g=>gk(g)===gun).name;
   const d=L.g[gun]||(L.g[gun]={}),cur=may(G[d.skin],side)?d.skin:'std';for(const k in G){const c=G[k];if(!may(c,side))continue;card(l,c.sw||c.c,c.name,c.sub,c.when?d[c.when]:cur===k,()=>{if(c.when){d[c.when]=d[c.when]?0:1;show=d[c.when]?c.when:''}else{d.skin=k;show=''}})}
   const g=el('div','cz-grid',null,pane);g.style.marginTop='8px';const b=el('button','cz-btn cz-chk'+(d.tally?' cz-on':''),null,g);el('b',null,null,b);el('span',null,'Kill marks',b);b.onclick=()=>{d.tally=d.tally?0:1;refresh()};
   const w=el('button','cz-btn','This skin on all my guns',g);w.onclick=()=>{for(const [n]of SIDES){const s=side;side=n;for(const q of guns()){const e=L.g[gk(q)]||(L.g[gk(q)]={});if(may(G[d.skin||'std'],n))e.skin=d.skin||'std';e.tally=d.tally}side=s}w.textContent='Done'};
   el('div','cz-note','Kill marks: one line for every man you shoot with this gun, from zero each match.',pane)}
  pane.scrollTop=y}
 // preview: the real soldier, or the real gun from its left side
 const cv=el('canvas',null,null,prev);let rn=null,sc,cam,obj=null,ang=.5,t0=0,drag=null,raf=0,last=0,mat=null,gd,hand=0;
 if(!HEAD)try{rn=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rn.setPixelRatio(Math.min(devicePixelRatio||1,2));sc=new T.Scene();sc.add(new T.HemisphereLight(0xd8dee2,0x5b5a48,.95));const d=new T.DirectionalLight(0xf2f0e8,.5);d.position.set(-.4,1,.5);sc.add(d);gd=new T.Mesh(new T.CircleGeometry(1,28).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x4a4a36}));sc.add(gd);cam=new T.PerspectiveCamera(30,1,.05,30)}catch(e){rn=null}
 // the painted faces and folds are made when a match starts: make them now if there was none yet
 if(rn&&A.ps&&A.ps.set&&!A.M&&A.sel)try{A.ps.set(A.sel.ps||'light',A.sel.look!=='real'&&A.sel.look!=='realistic')}catch(e){}
 function rebuild(){need=false;if(!rn)return;if(obj)sc.remove(obj);obj=null;const g=tab==='gun'&&ready;gd.visible=!g;
  if(!g){const m=man(),d=Object.assign({},m);if(show!=='snow')d.snow=0;const look=SK.wear(d,side,1);obj=as(side,t=>A.infMesh(t,SK.clay&&look.face===undefined?Object.assign(look,{face:0}):some(look)));if(obj){obj.position.set(0,0,0);sc.add(obj)}if(tab==='face'){cam.position.set(0,1.85,1.80);cam.lookAt(0,1.83,0)}else{cam.position.set(0,1.35,4.6);cam.lookAt(0,1.0,0)}return}
  const Q=guns().find(q=>gk(q)===gun),def=F.GUN[Q.key]||F.GUN[Q.shape];if(!def)return;const M=def._m||(def._m=def.make()),n={pt:{},dL:{at:def.L&&def.L.at||new V3(0,0,-.3)}};mat=mat||matOf({uSh:{value:null},uShOn:{value:0},uAmb:{value:new T.Color(1,1,1)},uKey:{value:new T.Color(1.7,1.47,1.14)},uFl:{value:0},uGr:{value:new T.Matrix3()}});obj=new T.Group();const box=new T.Box3(),q=new T.Group();
  for(const k in M)if(M[k]instanceof F.Part){const w=M[k].mesh();n.pt[k]=w;if(k==='body'||!/clip|round|belt/i.test(k)){w.material=mat;q.add(w)}}
  const d=L.g[gun]||{},s=show&&d[show]&&may(G[show],side)?G[show]:may(G[d.skin],side)?G[d.skin]:G.std;wear(mat,s,def,n,{tally:d.tally,kills:8});box.setFromObject(q);const c=box.getCenter(new V3());q.position.copy(c).multiplyScalar(-1);obj.add(q);sc.add(obj);const z=box.max.z-box.min.z;cam.position.set(-z*1.85,z*.5,0);cam.lookAt(0,0,0)}
 function loop(t){if(closed||!rn)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,last?(t-last)/1000:0);last=t;if(need)try{rebuild()}catch(e){console.log('[skins] preview',e.message)}const w=prev.clientWidth||300,h=prev.clientHeight||200,pr=rn.getPixelRatio();if(cv.width!==Math.floor(w*pr)||cv.height!==Math.floor(h*pr)){rn.setSize(w,h,false);cam.aspect=w/h}
  const g=tab==='gun'&&ready;cam.fov=2*Math.atan(Math.tan(Math.PI/12)*Math.max(1,(g?1.25:.62)/cam.aspect))*180/Math.PI;cam.updateProjectionMatrix();if(tab==='face'){if(!drag&&!t0)t0=t-1;if(!drag&&!hand)ang=.62*Math.sin((t-t0)/1900+.5)}else if(!drag&&!g)ang+=dt*.45;if(obj)obj.rotation.y=ang;rn.render(sc,cam)}
 cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:ang};hand=1;try{cv.setPointerCapture(e.pointerId)}catch(_){}});cv.addEventListener('pointermove',e=>{if(drag)ang=drag.a+(e.clientX-drag.x)*.012});for(const k of['pointerup','pointercancel'])cv.addEventListener(k,()=>{drag=null});
 function close(next){if(closed)return;closed=true;cancelAnimationFrame(raf);if(rn){try{rn.dispose();rn.forceContextLoss&&rn.forceContextLoss()}catch(e){}rn=null}root.innerHTML='';if(typeof next==='function')next();else if(opt.onClose)opt.onClose()}
 const save=()=>{store=L;persist();SK.apply(A.player)};bB.onclick=()=>close();bD.onclick=()=>{save();close()};if(bT)bT.onclick=()=>{save();close(opt.tank)};
 refresh();if(rn)raf=requestAnimationFrame(loop);return{close:()=>close(),save:()=>bD.onclick(),_state:()=>({side,tab,gun,L})}};
// a way in from the tank paint shop, and straight to it when you play on foot
if(A.custom&&A.custom.menu&&!HEAD){const m0=A.custom.menu;A.custom.menu=function(root,opt){opt=opt||{};const here=()=>nat((A.player&&A.isRunning&&A.isRunning()?A.player.team:A.sel&&A.sel.team)||'US'),tank=()=>{opt.foot=0;A.custom.menu(root,opt)};if(opt.foot)return SK.menu(root,{side:here(),onClose:opt.onClose,tank:opt.noTank?null:tank});
 const r=m0.call(this,root,opt),t=root.querySelector('.cz-top');if(t&&!opt.live){const b=el('button','cz-btn','Soldier and guns');t.insertBefore(b,t.querySelector('.cz-keep'));b.onclick=()=>{const c=opt.onClose;opt.onClose=null;r.save?r.close():0;opt.onClose=c;root.innerHTML='';SK.menu(root,{side:here(),onClose:c,tank})}}return r}}
})(window.AH);
