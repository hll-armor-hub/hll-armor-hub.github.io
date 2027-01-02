// Clay soldiers (Kevin, 12-29 21:17Z): the men of the Unreal game, light enough for 200 against 200. Shapes and clays come from claymesh.js.
// Close by a man = body + one of six heads (with his hat and hands in his own skin); past CLAY.far he is one simple shape. Only looks: hits, sizes and stances stay with units.js and guns.js.
// Loaded after gait.js. Hooks: retro.js (P.stand, P.pose, the painted sheet), gait.js (shape, drawing), units.js (poseMesh knows the man).
(function(A){'use strict';
const T=window.THREE,D=window.CLAYM;if(!T||!D||!A.gait||!A.ps||!A.ps.kitOf)return;
const X=A.CLAY={on:true,far:48,farLow:26,heads:6,fps:12};
const{abs,min,max,hypot,sqrt,floor}=Math;
// stop motion: steps a second, 0 = off. X.hold: a man stands still between two steps too, instead of gliding (not for a guest in a friend's match: his hits are decided elsewhere)
X.hold=true;X.step=()=>A.sel&&A.sel.stopmo?X.fps:0;X.holds=()=>X.hold&&X.step()>0&&!(A.NET&&A.NET.mode==='guest');
// ---------- sides ----------
const h=(m,o)=>Object.assign({},D.pal[m],o),CL=1,TR=2,WE=3,LE=4,BO=5,SK=7,PA=13,SH=14,CA=18;
const TAN={[CL]:0x86835a,[TR]:0x7f7c56,[SH]:0x77744e,[WE]:0x8f8058,[LE]:0x6b4c2c,[CA]:0xa08e62,[PA]:0x9a8c66,[BO]:0x4a3422};
const cap=c=>({101:c,107:0x55482f,103:0x8d8a70,108:0x5a5138});
const N={
 US:{b:'US',hat:'US',gun:'garand',h:'US'},GER:{b:'GER',hat:'GER',gun:'kar',h:'GER'},UK:{b:'UK',hat:'UK',gun:'lee',h:'UK'},SOV:{b:'SOV',hat:'SOV',gun:'ppsh',h:'SOV'},JPN:{b:'JPN',hat:'JPN',gun:'arisaka',h:'JPN'},
 MAR:{b:'US',hat:'VUS',gun:'garand',h:'US',pal:{[CL]:0x74775a,[TR]:0x6d7054,[SH]:0x666c50,[WE]:0x9a9068,[PA]:0x8a8560,[CA]:0xa39a72,[BO]:0x6b4a2e},hp:{101:0x86835a,107:0x6b6c46},mot:[0x5a6840,0x6e5a3c]},
 GERD:{b:'GER',hat:'JCAP',gun:'kar',h:'GER',pal:TAN,hp:cap(0x827f55)},UKD:{b:'UK',hat:'UK',gun:'lee',h:'UK',pal:{[CL]:0xb59d6c,[TR]:0xab9465,[SH]:0xa08a5e},hp:{101:0x9a8c62}},
 vnUS:{b:'VUS',hat:'VUS',gun:'m16',h:'VUS'},vnAUS:{b:'AUS',hat:'AUS',gun:'slr',h:'AUS'},vnGER:{b:'NVA',hat:'NVA',gun:'ak',h:'NVA',pal:{[CL]:0x8b8558,[TR]:0x857f54,[SH]:0x857f54,[WE]:0x9a8d62},hp:{101:0x8d8a5a,107:0x6f6c44}}};
const ALIAS={USD:'US',SOVD:'SOV',JPND:'JPN',MARD:'MAR',vnNVA:'vnGER'},nat=k=>N[k]?k:ALIAS[k]&&N[ALIAS[k]]?ALIAS[k]:null;
const LIFT=1.10; // the browser's daylight is a little flatter than Unreal's
// ---------- reading the meshes ----------
const M=new Map();function mesh(n){let q=M.get(n);if(q)return q;const d=D.m[n];if(!d)return null;const s=atob(d[2]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const v=d[0],f=d[1],p=new Int16Array(u.buffer,0,v*3),P=new Float32Array(v*3),F=new Uint16Array(u.buffer.slice(v*6,v*6+f*6));for(let i=0;i<v*3;i++)P[i]=p[i]/16000;
 const o=v*6+f*6,head=n.slice(0,5)==='head_';q={v,f,P,F,N:norm(P,F),rgb:head?u.subarray(o,o+v*3):null,sh:head?null:u.subarray(o,o+v),m:head?null:u.subarray(o+v,o+v+f),hat:d[3]};M.set(n,q);return q}
function norm(P,F){const N=new Float32Array(P.length);for(let i=0;i<F.length;i+=3){const a=F[i]*3,b=F[i+1]*3,c=F[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of[a,b,c]){N[k]+=x;N[k+1]+=y;N[k+2]+=z}}for(let i=0;i<N.length;i+=3){const l=hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}
// ---------- putting a figure together. o collects corners; a corner = a point in one clay ----------
const acc=()=>({P:[],N:[],C:[],I:[],K:[],n:0});
const matOf=(n,m,head)=>head?2:/^og_/.test(n)?6:m===SK?1:/^hat/.test(n)?3:m===BO||m===LE?5:4;
// pal: clay number -> colour. o2: {part, mir, only(clay), skin, f(point), fn(normal), mot}
function add(o,n,pal,q2){const q=mesh(n);if(!q)return;const{part=0,mir,only,skin,f,mot,skip}=q2||{},K=new Map(),s=mir?-1:1;
 for(let t=0;t<q.f;t++){const m=q.m?q.m[t]:0;if(only&&!only(m))continue;if(skip&&skip(t))continue;if(o.M)o.M.push(m);let col=q.m?(m===SK&&skin!==undefined?skin:pal[m]):0;if(col===undefined)col=0x808080;
  if(mot&&m===101){const a=q.F[t*3]*3,r=Math.sin(floor(q.P[a]*17)*12.9+floor(q.P[a+1]*17)*7.3+floor(q.P[a+2]*17)*78.2)*43758.5,k=r-floor(r);col=k<.28?mot[0]:k<.46?mot[1]:col}
  const id=[0,0,0];for(let j=0;j<3;j++){const v=q.F[t*3+j],key=v*0x1000000+(q.m?col:0);let i=K.get(key);if(i===undefined){i=o.n++;K.set(key,i);let p=[q.P[v*3]*s,q.P[v*3+1],q.P[v*3+2]],nn=[q.N[v*3]*s,q.N[v*3+1],q.N[v*3+2]];
     if(f){const e=.004,p1=f([p[0]+nn[0]*e,p[1]+nn[1]*e,p[2]+nn[2]*e]);p=f(p);nn=[p1[0]-p[0],p1[1]-p[1],p1[2]-p[2]];const l=hypot(...nn)||1;nn=nn.map(x=>x/l)}
     o.P.push(p[0]+part*10,p[1],p[2]);o.N.push(...nn);o.K.push(matOf(n,m,!!q.rgb),0,0);if(q.rgb)o.C.push(min(255,q.rgb[v*3]*1.24),min(255,q.rgb[v*3+1]*1.13),min(255,q.rgb[v*3+2]*1.03));else{const h_=q.sh[v]/255*1.3*LIFT;o.C.push(min(255,(col>>16&255)*h_),min(255,(col>>8&255)*h_),min(255,(col&255)*h_))}}id[j]=i}
  mir?o.I.push(id[0],id[2],id[1]):o.I.push(...id)}}
const BODY=0,HEAD=1,LEGR=2,LEGL=3,ARMR=4,ARML=5,GUN=6;
// for the graphics card: every point once, with its bones
function indexed(o){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(o.N,3));g.setAttribute('color',new T.BufferAttribute(Uint8Array.from(o.C),3,true));g.setIndex(o.I);g.setAttribute('aK',new T.Float32BufferAttribute(o.K.slice(0,o.n*3).concat(Array(Math.max(0,o.n*3-o.K.length)).fill(0)),3));A.gait.weigh(g);g.setAttribute('aT',g.attributes.position);return g}
// for the jointed bodies: every triangle on its own (ragdoll.js cuts them), aT = the place on the standing man
function loose(o,off){const g=new T.BufferGeometry(),n=o.I.length,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*3);o.I.forEach((i,k)=>{for(let j=0;j<3;j++){U[k*3+j]=o.P[i*3+j];P[k*3+j]=o.P[i*3+j]-off[j];N[k*3+j]=o.N[i*3+j];C[k*3+j]=o.C[i*3+j]/255}});{const a=new Float32Array(n*3);o.I.forEach((i,k)=>{for(let j=0;j<3;j++)a[k*3+j]=o.K[i*3+j]||0});g.setAttribute('aK',new T.BufferAttribute(a,3))}for(const[k,a]of[['position',P],['normal',N],['color',C],['aT',U]])g.setAttribute(k,new T.BufferAttribute(a,3));return g}
const headOf=(c,i)=>`head_${c.h}_${i}`;
// his skin: the lightest usual colour of the face, a little redder on the hands
const skins=new Map();function skin(n){let s=skins.get(n);if(s!==undefined)return s;const q=mesh(n),L=[];for(let i=0;i<Math.min(120,q.v);i++){const r=q.rgb[i*3],g=q.rgb[i*3+1],b=q.rgb[i*3+2];if(r>g*1.12&&g>b)L.push([r+g+b,r,g,b])}L.sort((a,b)=>a[0]-b[0]);const m=L[floor(L.length*.7)]||[0,200,150,120],k=x=>min(255,x*1.12)|0;s=k(m[1])<<16|k(m[2])<<8|k(m[3]);skins.set(n,s);return s}
const lum=c=>(c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11,dark=(c,i)=>lum(skin(headOf(c,i)))<105;
const palOf=c=>h(c.b,c.pal),hatPal=(c,k)=>Object.assign({},D.hat[k],k===c.hat||c.hp&&k!=='BUSH'?c.hp:null);
function hatOn(o,c,i,part,lod){const n=headOf(c,i),own=mesh(n).hat,k=own&&own!==c.h?own:c.hat;add(o,'hat'+k+'_'+lod,hatPal(c,k),{part,mot:c.mot})}
const noSkin=m=>m!==SK,onlySkin=m=>m===SK;
const sets=new Map();
function build(key){let q=sets.get(key);if(q)return q;const c=N[key],p=palOf(c),b=acc();
 const limbs=(o,l,only,sk)=>{for(const s of[-1,1]){add(o,c.b+'_leg_'+l,p,{part:s<0?LEGR:LEGL,mir:s<0,only,skin:sk});add(o,c.b+'_arm_'+l,p,{part:s<0?ARMR:ARML,mir:s<0,only,skin:sk})}};
 limbs(b,0,noSkin);add(b,c.b+'_torso_0',p,{part:BODY,only:m=>m!==9&&m!==10});
 q={body:indexed(b),heads:[],far:[]};
 for(let i=0;i<X.heads;i++){const o=acc(),n=headOf(c,i);add(o,n,null,{part:HEAD});hatOn(o,c,i,HEAD,0);limbs(o,0,onlySkin,skin(n));q.heads.push(indexed(o))}
 const tone=[null,null];for(let i=0;i<X.heads;i++){const d=dark(c,i)?1:0;if(!tone[d]){const o=acc(),sk=skin(headOf(c,i));add(o,c.b+'_torso_1',p,{part:BODY,only:m=>m!==9&&m!==10});limbs(o,1,null,sk);add(o,'farhead_'+c.h+'_0',p,{part:HEAD,skin:sk});add(o,'hat'+c.hat+'_1',hatPal(c,c.hat),{part:HEAD,mot:c.mot});tone[d]=indexed(o)}q.far.push(tone[d])}
 sets.set(key,q);return q}
// ---------- a man keeps his face, alive, wounded and dead ----------
X.id=s=>s?s._cf===undefined?s._cf=floor(Math.random()*X.heads):s._cf:floor(Math.random()*X.heads);
const keyOf=new WeakMap(); // the standing man -> his side
const RG=A.REALGUNS,held=new Map(); // his gun is a drawing of its own (realguns.js): one for all men who carry it
function gunGeo(k,lod){const id=k+lod;let g=held.get(id);if(!g){const o=acc();add(o,'og_'+k+'_'+lod,RG.pal,{part:GUN});held.set(id,g=indexed(o))}return g}
X.shape=(r,plain,s,d)=>{const k=keyOf.get(r);if(!k)return null;const q=build(k),i=X.id(s),g=gunGeo(RG.of(s),plain||d>RG.near?1:0);const V=A.CARVED;return plain?[q.far[i],g]:(near++,V&&V.for(k)?V.shape(k,V.who(s),d,g,s):[q.body,q.heads[i],g])};
// a packed crowd right in front of you: with more than X.most detailed men the simple shape starts nearer, so no crowd costs more than it did
X.most=150;let near=0,pull=1,lim=48;X.begin=()=>{if(A.CARVED)A.CARVED.begin();if(near>X.most)pull=Math.max(.3,pull*.95);else if(near<X.most*.8)pull=Math.min(1,pull*1.02);near=0;lim=A.Q.men*pull};X.limit=()=>lim;
// ---------- the stiff standing man (riders, and devices that can't bend bodies): legs first, both the same length ----------
const HR=[.27,1.085,.05],HL=[.26,1.10,.32],mix=(a,b,k)=>a+(b-a)*k;
const armTo=(s,h,out)=>v=>{const sx=v[0]>0?.33:-.33,k=(1.36-v[1])/.57,d=[h[0]-s[0],h[1]-s[1],h[2]-s[2]],l=hypot(...d);d.forEach((q,i)=>d[i]=q/l);const e=hypot(d[1],d[2]),z=[0,d[2]/e,-d[1]/e],x=[d[1]*z[2]-d[2]*z[1],d[2]*z[0]-d[0]*z[2],d[0]*z[1]-d[1]*z[0]],q=x[0]<0?-1:1,a=(v[0]-sx)*q,b=v[2]-.06,w=Math.sin(Math.PI*max(0,min(1,k)));return[0,1,2].map(i=>mix(s[i],h[i],k)+x[i]*a+z[i]*b+out[i]*w)};
const st0=A.ps.stand,po0=A.ps.pose,stands=new Map(),poses=new Map();
A.ps.stand=function(g,ek){const k=X.on&&nat(ek);if(!k)return st0.apply(this,arguments);let r=stands.get(ek);if(r)return r;const c=N[k],p=palOf(c),o=acc(),n=headOf(c,0),sk=skin(n);
 for(const s of[-1,1])add(o,c.b+'_leg_0',p,{mir:s<0});const leg=o.I.length/2;add(o,c.b+'_torso_0',p);
 add(o,c.b+'_arm_0',p,{mir:true,skin:sk,f:armTo([-.27,1.36,.02],HL,[-.09,-.1,-.02])});add(o,c.b+'_arm_0',p,{skin:sk,f:armTo([.27,1.36,.02],HR,[.07,-.03,-.11])});add(o,n,null);hatOn(o,c,0,0,0);add(o,'og_'+RG.rifle(/GER|NVA|JPN/.test(ek)?'GER':'US')+'_0',RG.pal);
 r=loose(o,[0,0,0]);r.userData.leg=leg;stands.set(ek,r);keyOf.set(r,k);return r};
// ---------- the jointed body (wounded, dead, medics' patients, crews, villagers) ----------
const back=v=>[.15+(v[1]-1.1),1.12+(v[2]-.23)*.98,-.30-(v[0]-.26)]; // the rifle slung on his back
const CREW={US:'UK',UK:'UK',MAR:'UK',GER:'GER',SOV:'GER',JPN:'UK'},hex=q=>Math.round(q[0]*255)<<16|Math.round(q[1]*255)<<8|Math.round(q[2]*255);
function raw(o,g,off,from,to){const K=A.ps.kitOf,L=K.boxes(g,off),t=K.ACC();for(const q of L.slice(from,to))K.kit(t,q);const n0=o.n;for(let i=0;i<t.P.length;i+=3){o.P.push(t.P[i]+off[0],t.P[i+1]+off[1],t.P[i+2]+off[2]);o.N.push(t.N[i],t.N[i+1],t.N[i+2]);o.C.push(t.C[i]*255,t.C[i+1]*255,t.C[i+2]*255);o.I.push(o.n++)}return n0}
A.ps.pose=function(G,ek,kind){const k=X.on&&nat(ek),civ=X.on&&/^civ/.test(kind||'');if(!k&&!civ)return po0.apply(this,arguments);const id=(civ?'CIV':ek)+kind;let q=poses.get(id);if(q)return q;
 const crew=kind==='crew',c=civ?{b:kind==='civ2'?'CIVF':'CIVM',hat:'STRAW',h:'NVA'}:N[k],col=g=>hex(Array.from(g.attributes.color.array.slice(0,3)));let p=palOf(c),body=c.b,legs=c.b;
 if(crew){const a=col(G.tor),b=col(G.leg);body='CIVM';legs=CREW[k]||'VUS';p=h(legs,{[CL]:a,[TR]:b,[SH]:a,[12]:0x1c1a18,[BO]:0x2c241c})}
 const one=(off,f)=>{const o=acc();f(o);return loose(o,off)},T0=[0,.82,0],H0=[0,1.58,0],AR=[.33,1.38,.04],LG=[.12,.82,0];
 const tor=o=>{if(crew){const y=o.n;raw(o,G.tor,T0,1,2)}};
 q={mg:G.mg,faces:[],arms:[],tor:one(T0,o=>{add(o,body+'_torso_0',p);tor(o);if(kind==='civ1'){const g=G.tor,a=g.attributes;for(let i=72;i<a.position.count;i++){for(let j=0;j<3;j++){o.P.push(a.position.array[i*3+j]+T0[j]);o.N.push(a.normal.array[i*3+j]);o.C.push(a.color.array[i*3+j]*255)}o.I.push(o.n++)}}}),
  hole:one(T0,o=>{add(o,body+'_hole_0',p);tor(o)}),leg:one(LG,o=>add(o,legs+'_leg_0',p))};
 for(let i=0;i<X.heads;i++){const n=headOf(c,i);q.faces.push(one(H0,o=>{add(o,n,null);if(crew)raw(o,G.hd,H0,2);else hatOn(o,c,i,0,0)}));q.arms.push(one(AR,o=>add(o,body+'_arm_0',p,{skin:skin(n)})))}
 q.hd=q.faces[0];q.arm=q.arms[0];
 // the same chest with each gun slung on it. gunT: from this triangle on it is the gun (ragdoll.js lets it fall)
 if(!crew&&!civ){const tors=new Map();q.torOf=gk=>{let t=tors.get(gk);if(!t){const o=acc();add(o,body+'_torso_0',p);const n=o.I.length/3;add(o,'og_'+gk+'_0',RG.pal,{f:back});t=loose(o,T0);t.userData.gunT=n;tors.set(gk,t)}return t};q.tor=q.torOf(RG.rifle(/GER|NVA|JPN/.test(ek)?'GER':'US'))}if(!crew&&!civ)q.side=k;poses.set(id,q);return q};
const gunOn=(o,gk)=>add(o,'og_'+gk+'_0',RG.pal,{f:back});
// units.js asks this for every body it hands out: whose is it
X.again=()=>{const L=[];if(A.scene)A.scene.traverse(o=>{if(o.geo0&&o.hips&&!o.rag&&o.tor.geometry===o.geo.tor)L.push(o)});for(const m of L)X.face(m,m.who0)};
X.face=(m,s)=>{const b=m.geo0||m.geo;if(!b||!b.faces)return;m.geo0=b;m.who0=s;const i=X.id(s),V=A.CARVED,c=b.side&&V&&V.for(b.side)?V.pose(b.side,loose,[0,.82,0],[0,1.58,0],[.33,1.38,.04],[.12,.82,0],gunOn,s):null;m.geo=Object.assign({},b,c?{hd:c.faces[V.who(s)],arm:c.arms[V.who(s)],leg:c.leg,tor:c.tor}:{hd:b.faces[i],arm:b.arms[i]});if(b.torOf&&s&&s.team)m.geo.tor=(c||b).torOf(RG.of(s));m.tor.geometry=m.geo.tor;m.head.geometry=m.geo.hd;m.arms.forEach((a,j)=>{a.position.x=(j?1:-1)*(c?.235:.33);a.children[0].geometry=m.geo.arm});for(const a of m.legs)a.children[0].geometry=m.geo.leg};
// ---------- the surface: soft lumps, a few thumbprints. Four fields of one metre by two, 128 dots a metre ----------
X.sheet=()=>{let s=4177;const R=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296},W=512,Hh=256,d=new Uint8Array(W*Hh*4),G=n=>{const g=Array.from({length:n*n},R);return(x,y)=>{const u=x*n,v=y*n,i=floor(u),j=floor(v),e=u-i,f=v-j,a=e*e*(3-2*e),b=f*f*(3-2*f),q=(p,r)=>g[(r%n)*n+p%n];return(q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}},A1=G(9),A2=G(23),A3=G(61);
 const V=new Float32Array(W*Hh);for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const u=(x&127)/128,v=(y&127)/128,k=(x>>7)*.13+(y>>7)*.37,a=A1((u+k)%1,v),b=A2((u+k)%1,v),c=A3(u,v);V[y*W+x]=.51+(a-.5)*.20+(b-.5)*.17+(c-.5)*.07}
 for(let k=0;k<38;k++){const pg=k&3,cx=pg*128+14+R()*100,cy=8+R()*232,t=R()*3.14,rx=5+R()*3,ry=rx*1.45,ct=Math.cos(t),st=Math.sin(t),am=.03+R()*.03;for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++){const X0=floor(cx+x),Y0=floor(cy+y);if(X0>>7!==pg||Y0<0||Y0>=Hh)continue;const u=(x*ct+y*st)/rx,v=(-x*st+y*ct)/ry,r=hypot(u,v);if(r>1.15)continue;const e=1-Math.max(0,(r-.8)/.35);V[Y0*W+X0]+=e*(-.045+am*Math.sin(hypot(u*rx,(v+1.1)*ry*.8)*2.5))+(r>.95?.03:0)}} // pressed in, with ridges
 for(let i=0;i<W*Hh;i++){const v=max(0,min(255,V[i]*255));d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}const t=new T.DataTexture(d,W,Hh,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};
X.kit={N,nat,acc,add,mesh,headOf,hatOn,skin,palOf,armTo,HL,HR,back,loose,indexed,gunGeo:typeof gunGeo==='function'?gunGeo:null}; // for faceitems.js
X.stats=k=>{const q=build(k),n=g=>[g.index.count/3,g.attributes.position.count];return{body:n(q.body),head:q.heads.map(n),far:n(q.far[0]),dark:q.far.filter((g,i)=>dark(N[k],i)).length}};
})(window.AH);
