// Every tank in metal, from our own Unreal models: a light shape, its rivets, welds and wear in the surface pictures. One file per tank in tankhd/, loaded when a tank is first needed.
// Made by build/sherman-hd/ (gen.py, paint.py, meta.py, table.py). Load after tankmeta.js, looks.js, units.js and calliope.js, before custom.js. API: A.SH2.
(function(A){'use strict';
const T=window.THREE,V=window.VEH,M=window.TANKHD,L=A.LOOK;if(M&&window.HDREADY)for(const k in M)if(!HDREADY.includes(M[k].f))delete M[k];/* only tanks whose files came along */if(!T||!M||!V)return;
const S=A.SH2={on:true,far:true,get farPx(){return A.Q&&A.Q.tankFar||46},ms:0,size:0,keys:Object.keys(M),old:{}};
// the boxes, the turning points and the muzzle follow what is drawn. The old numbers stay in S.old for the comparison page
for(const k in M){const v=V[k],m=M[k];if(!v)continue;S.old[k]={dim:v.dim,tur:v.tur,gunL:v.gunL,hatch:A.HATCH[k]};const l=2*(m.gp[2]-m.tu[2]),roof=(m.roof||m.tu[1]+.5)-m.tu[1];
 v.dim=Object.assign({},v.dim,{L:+(m.x[1]-m.x[0]+.25).toFixed(2),W:+(2*m.ty+m.tw).toFixed(2),H:+(m.tu[1]+.2).toFixed(2)});
 v.tur=Object.assign({},v.tur,{z:m.tu[2],x:m.tu[0],w:+(2*(m.half||v.tur.w/2)).toFixed(2),l:+l.toFixed(2),h:+roof.toFixed(2),back:+(m.tu[2]-(m.rear===undefined?m.tu[2]-l/2:m.rear)-l/2).toFixed(2),gy:+(m.gp[1]-m.tu[1]).toFixed(3),gx:+(m.gp[0]-m.tu[0]).toFixed(3)});
 v.gunL=+(m.mz-m.gp[2]-.2).toFixed(2);if(m.hatch)A.HATCH[k]=[+(m.hatch[0]-m.tu[0]).toFixed(2),+(m.hatch[2]-m.tu[2]).toFixed(2),+(m.hatch[1]-m.roof).toFixed(2)]}
// these two roof guns sit lower: inside the M48's cupola, and on the short mount of the T-54
for(const[k,y]of[['m48',2.94],['t54',2.72]])if(M[k]&&A.HATCH[k])A.HATCH[k][2]=+(y-.5-M[k].roof).toFixed(2);
if(A.HATCH.t54){A.HATCH.t54[0]=-.44;A.HATCH.t54[1]=-.26} // its heavy machine gun belongs to the loader's hatch, on the right
if(S.old.m4a3){S.old.calliope=S.old.m4a3;A.HATCH.calliope=A.HATCH.m4a3}
// ---------- shapes ----------
const part=(bin,Z,h)=>{const n=h.n;let o=h.o;const p=new Int16Array(bin.slice(o,o+=n*6)),u=new Uint16Array(bin.slice(o,o+=n*4)),q=new Int8Array(bin.slice(o,o+=n*3)),t=new Int8Array(bin.slice(o,o+=n*4));if(o%2)o++;return{Z,n,p,u,q,t,i:new Uint16Array(bin.slice(o,o+h.i*2))}};
// put pieces [part, x, y, z, turn, side, ao offset] together. side -1: 'turn' sets the wheel on the other side of the tank by half a turn, 'flip' mirrors it
function build(list,ao){let nv=0,ni=0;for(const l of list){nv+=l[0].n;ni+=l[0].i.length}const P=new Float32Array(nv*3),N=new Int8Array(nv*4),G=new Int8Array(nv*4),U=new Uint16Array(nv*2),I=new Uint16Array(ni);let v=0,k=0;
 for(const[m,x,y,z,a,how,ao0]of list){const c=Math.cos(a),s=Math.sin(a),half=how==='half',flip=how==='flip',R=(b,o,d,e,w)=>{let X=b[o],Y=b[o+1],Z=b[o+2];const y1=Y*c+Z*s,z1=Z*c-Y*s;if(half){X=-X;Z=-z1;Y=y1}else{Y=y1;Z=z1;if(flip)X=-X}d[e]=X*w;d[e+1]=Y*w;d[e+2]=Z*w};
  for(let i=0;i<m.n;i++){R(m.p,i*3,P,(v+i)*3,1/m.Z);P[(v+i)*3]+=x;P[(v+i)*3+1]+=y;P[(v+i)*3+2]+=z;R(m.q,i*3,N,(v+i)*4,1);R(m.t,i*4,G,(v+i)*4,1);const sk=ao0>=0?Math.max(.06,ao[ao0+i]/255):1;G[(v+i)*4+3]=Math.round((m.t[i*4+3]<0?-1:1)*(flip?-1:1)*sk*127);U[(v+i)*2]=m.u[i*2];U[(v+i)*2+1]=m.u[i*2+1]}
  for(let i=0;i<m.i.length;i+=3){I[k++]=v+m.i[i];I[k++]=v+m.i[i+(flip?2:1)];I[k++]=v+m.i[i+(flip?1:2)]}v+=m.n}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('aT',new T.BufferAttribute(G,4,true));g.setAttribute('uv',new T.BufferAttribute(U,2,true));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();return g}
// the same shape without the triangles that touch a corner 'cut' picks (skirts of the Panzer 4: not in the desert, they came in spring 1943)
function bare(g,cut){const p=g.attributes.position.array,I=g.index.array,o=[];for(let i=0;i<I.length;i+=3)if(![0,1,2].some(j=>{const v=I[i+j]*3;return cut([p[v],p[v+1],p[v+2]])}))o.push(I[i],I[i+1],I[i+2]);const b=new T.BufferGeometry();for(const n in g.attributes)b.setAttribute(n,g.attributes[n]);b.setIndex(new T.BufferAttribute(new Uint16Array(o),1));b.boundingSphere=g.boundingSphere;return b}
const SAND=/^(ukstone|caunter|ukslate|ukpink|ukgreen|dak)/;
const one=m=>m?build([[m,0,0,0,0,'',-1]]):NONE(),NONE=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(12),4,true));g.setAttribute('aT',new T.BufferAttribute(new Int8Array(12),4,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(6),2,true));g.setIndex(new T.BufferAttribute(new Uint16Array([0,1,2]),1));g.computeBoundingSphere();return g},EMPTY=NONE();
// ---------- one file per tank ----------
const K={};S.kinds=K;
function load(key){let k=K[key];if(k)return k;k=K[key]={key,m:M[key],ok:false,PL:null};const f=M[key].f;
 const gear=S.loadGear?S.loadGear(f):null;k.p=(window.SH2D&&SH2D[f]?Promise.resolve():new Promise((r,x)=>{const s=document.createElement('script');s.src=(S.path||'tankhd/')+f+'.1024.js';s.onload=()=>{s.remove();r()};s.onerror=x;document.head.appendChild(s)})).then(()=>{const D=SH2D[f];delete SH2D[f];const bin=Uint8Array.from(atob(D.bin),c=>c.charCodeAt(0)).buffer,P=k.P={},F=k.F={};for(const q in D.parts)P[q]=part(bin,D.z,D.parts[q]);for(const q in D.far)F[q]=part(bin,D.z,D.far[q]);
  const ao=new Uint8Array(bin,D.ao[0],D.ao[1]),hull=[[P.Hull,0,0,0,0,'',-1]];k.gear=D.gear;let o=0;const put=(m,x,y,z,a,far)=>{hull.push([m,x,y,z,a,'',o],[m,-x,y,z,a,far,o]);o+=m.n};if(P.Suspension)put(P.Suspension,0,0,0,0,'flip');for(const[q,x,y,z,a]of D.gear)put(P[q],x,y,z,a,q==='TrackLink'?'':'half');
  k.GEO={hull:build(hull,ao),tur:one(P.Turret),gun:one(P.Gun)};k.FAR={hull:one(F.Hull),tur:one(F.Turret),gun:one(F.Gun)};if(f==='panzer4'){k.GEO.bare=bare(k.GEO.tur,m=>Math.abs(m[0])>1||m[2]>.5&&Math.abs(m[0])>.9||m[2]<-1.79||m[2]<-1.6&&Math.abs(m[0])>.6);k.FAR.bare=bare(k.FAR.tur,m=>Math.abs(m[0])>1||m[2]<-1.79)}k.tris=D.tris;const w=[];k.NT=D.pic.map(s=>pic(s,w));k.FT=D.farpic.map(s=>pic(s,w));return Promise.all([gear,...w])}).then(()=>{k.ok=true;for(const r of LIST)if(r.key===key)fill(r,k)}).catch(e=>{console.warn('tank model',key,e&&e.message||e);k.bad=true; // the file didn't come: today's model stands in
  for(const r of LIST)if(r.key===key&&!r.k){const q=b0(key,V[key]),pick=o=>o.children.filter(c=>c.isMesh);for(const[a,b]of[[q.g,r.root],[q.tu,r.tu],[q.gp,r.gp]])for(const c of pick(a))b.add(c)}});return k}
S.load=key=>M[key]?load(key).p:Promise.resolve();
// ---------- pictures ----------
const pics=[];
function pic(src,ready){const t=new T.Texture();t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;t.minFilter=T.LinearMipmapLinearFilter;const im=new Image();ready.push(new Promise(r=>{im.onload=()=>{pics.push({t,im});fit(t,im);r()};im.onerror=r}));im.src=src;return{value:t}}
// full size on a PC, half on phones and on low graphics
function fit(t,im){if(im.width<=256||!S.half)t.image=im;else{const c=document.createElement('canvas');c.width=c.height=im.width/2;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);t.image=c}t.dispose();t.needsUpdate=true}
S.setHalf=n=>{if(n===S.half)return;S.half=n;for(const p of pics)fit(p.t,p.im)};
S.half=!!(A.CTRL&&A.CTRL.phone)||!!(A.sel&&A.sel.q==='low');
S.memory=()=>{let n=0;for(const p of pics)n+=p.t.image.width**2*4*1.333;return n/1048576};
// ---------- paint: custom.js's own camouflage recipes, worked out once for every spot of the picture ----------
function places(list,n){const X=new Float32Array(n*n*6),on=new Uint8Array(n*n);for(const[m,ox,oy,oz]of list)for(let i=0;i<m.i.length;i+=3){const a=m.i[i],b=m.i[i+1],c=m.i[i+2],e=[a,b,c].map(q=>[m.u[q*2]/65535*n-.5,m.u[q*2+1]/65535*n-.5]),d=(e[1][0]-e[0][0])*(e[2][1]-e[0][1])-(e[2][0]-e[0][0])*(e[1][1]-e[0][1]);if(Math.abs(d)<1e-9)continue;
  const x0=Math.max(0,Math.floor(Math.min(e[0][0],e[1][0],e[2][0])-1)),x1=Math.min(n-1,Math.ceil(Math.max(e[0][0],e[1][0],e[2][0])+1)),y0=Math.max(0,Math.floor(Math.min(e[0][1],e[1][1],e[2][1])-1)),y1=Math.min(n-1,Math.ceil(Math.max(e[0][1],e[1][1],e[2][1])+1)),ea=1.2*Math.hypot(e[2][0]-e[1][0],e[2][1]-e[1][1])/Math.abs(d),eb=1.2*Math.hypot(e[2][0]-e[0][0],e[2][1]-e[0][1])/Math.abs(d),ec=1.2*Math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1])/Math.abs(d);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const w1=((x-e[0][0])*(e[2][1]-e[0][1])-(e[2][0]-e[0][0])*(y-e[0][1]))/d,w2=((e[1][0]-e[0][0])*(y-e[0][1])-(x-e[0][0])*(e[1][1]-e[0][1]))/d,w0=1-w1-w2;if(w0<-ea||w1<-eb||w2<-ec)continue;const o=y*n+x,inn=w0>=0&&w1>=0&&w2>=0;if(on[o]>1||on[o]&&!inn)continue;on[o]=inn?2:1;
   for(let j=0;j<3;j++){X[o*6+j]=(m.p[a*3+j]*w0+m.p[b*3+j]*w1+m.p[c*3+j]*w2)/m.Z+(j===0?ox:j===1?oy:oz);X[o*6+3+j]=(m.q[a*3+j]*w0+m.q[b*3+j]*w1+m.q[c*3+j]*w2)/127}}}
 return{n,X,on}}
const plans=k=>{if(k.PL)return k.PL;const{P,F,m}=k,a=m.tu,g=m.gp,L=[[P.Hull,0,0,0]],f=[[F.Hull,0,0,0]],seen={};for(const[q,x,y,z]of k.gear)if(!seen[q]){seen[q]=1;L.push([P[q],x,y,z])}if(P.Suspension)L.push([P.Suspension,0,0,0]);for(const[R,U]of[[L,P],[f,F]]){if(U.Turret)R.push([U.Turret,...a]);if(U.Gun)R.push([U.Gun,...g])}return k.PL=[places(L,S.half?256:512),places(f,128)]};
const hs=(a,b,c)=>{const q=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return q-Math.floor(q)};
// the light dots of the ambush camouflage: round dabs, one in about every second 17 cm cell
const dot=p=>{const c=.17,X=Math.floor(p[0]/c),Y=Math.floor(p[1]/c),Z=Math.floor(p[2]/c),j=i=>.3+.4*hs(X+i*7,Y-i*3,Z+i*5);return hs(X,Y,Z)<.5&&Math.hypot(p[0]/c-X-j(1),p[1]/c-Y-j(2),p[2]/c-Z-j(3))<.23?0:1};
const PC=new Map();
function paintTex(k,sch,s){const id=[sch.flat?'':k.key,s.scheme,sch.flat?0:s.cov,sch.flat?0:s.seed].join('|');let r=PC.get(id);if(r){PC.delete(id);PC.set(id,r);return r}const t0=performance.now();
 const x={cov:s.cov,wear:s.wear,seed:s.seed*7919+26,rnd:Math.random,dot:.5,hd:/^tri_/.test(s.scheme)};let one=null;if(sch.flat)one=sch.fn([0,1,0],[0,1,0],x);
 r=(one?[{n:4},{n:4}]:plans(k)).map(pl=>{const n=pl.n,a=new Uint8Array(n*n*4),p=[0,0,0],q=[0,0,0];for(let i=0;i<n*n;i++){let c=one;if(!c){if(!pl.on[i])continue;const o=i*6;p[0]=pl.X[o];p[1]=pl.X[o+1];p[2]=pl.X[o+2];q[0]=pl.X[o+3];q[1]=pl.X[o+4];q[2]=pl.X[o+5];if(x.hd)x.dot=dot(p);else x.dot=hs(Math.floor(p[0]*11),Math.floor(p[1]*11),Math.floor(p[2]*11));c=sch.fn(p,q,x)}a[i*4]=Math.min(255,c[0]*255);a[i*4+1]=Math.min(255,c[1]*255);a[i*4+2]=Math.min(255,c[2]*255);a[i*4+3]=255}
  const t=new T.DataTexture(a,n,n,T.RGBAFormat);t.minFilter=n>4?T.LinearMipmapLinearFilter:T.LinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=n>4;t.needsUpdate=true;return t});
 S.ms=performance.now()-t0;PC.set(id,r);if(PC.size>40){const k=PC.keys().next().value;for(const t of PC.get(k))t.dispose();PC.delete(k)}return r}
// ---------- the surface ----------
const HAZE='#ifdef USE_FOG\n float hz=smoothstep(fogNear,fogFar,vFogDepth)*0.18+smoothstep(fogFar,fogFar*2.5,vFogDepth)*0.27;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,hz);\n#endif\nif(uRetro>0.5)gl_FragColor.a=0.0;';
const HEAD=`precision highp sampler2DArray;uniform sampler2DArray uSh;uniform sampler2D tA,tB,tC,tP;uniform float uWear,uWood,uBurn,uRetro,uSnow;uniform vec4 uStar;uniform float uSide;varying vec2 vU;varying vec3 vOb,vOn,vTg;varying float vTw;
float mAo=1.0,mGl=0.0,mPw=18.0,mMe=0.0;
vec4 cT(vec2 u,float l){vec4 t=texture(uSh,vec3(u,l));t.rg=(t.rg-0.5)*2.0;return t;}
vec3 cBump(vec3 n,vec3 vp,vec2 u,vec2 sl){vec3 a=dFdx(vp),b=dFdy(vp);vec2 s=dFdx(u),t=dFdy(u);vec3 p=cross(b,n),q=cross(n,a),U=p*s.x+q*t.x,W=p*s.y+q*t.y;float m=inversesqrt(max(max(dot(U,U),dot(W,W)),1e-20));return normalize(n+(U*sl.x+W*sl.y)*m);}
float star5(vec2 p,float r){p.x=abs(p.x);const vec2 k1=vec2(0.809017,-0.587785),k2=vec2(-0.809017,-0.587785);p-=2.0*max(dot(k1,p),0.0)*k1;p-=2.0*max(dot(k2,p),0.0)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=0.382*vec2(0.587785,0.809017)-vec2(0.0,1.0);float h=clamp(dot(p,ba)/dot(ba,ba),0.0,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
`;
const BODY=`{vec3 ta=texture2D(tA,vU).rgb,tb=texture2D(tB,vU).rgb,dc=texture2D(tC,vU).rgb,cc=texture2D(tP,vU).rgb;cc*=mix(1.0,0.69,smoothstep(0.34,0.72,dot(cc,vec3(0.3,0.59,0.11))));
 vec3 an=abs(normalize(vOn));vec2 bu=an.y>max(an.x,an.z)?vOb.xz:an.x>an.z?vec2(vOb.z,vOb.y):vOb.xy;float px=length(fwidth(vOb)),nk=1.0-smoothstep(0.02,0.09,px);
 float on=smoothstep(0.28,0.42,tb.r),sd=mix(1.0,(max(tb.r,0.54)-0.2353)*2.667,on);mAo=ta.b*abs(vTw);
 vec3 tg=normalize(vTg-normal*dot(vTg,normal)),bt=cross(normal,tg)*sign(vTw);vec2 nm=(ta.rg-0.50196)*1.992;nm*=mix(1.0,0.75,uWood);normal=normalize(tg*nm.x+bt*nm.y+normal*sqrt(max(1.0-dot(nm,nm),0.05)));
 vec4 p=cT(bu*0.5,1.0),p2=cT(bu*0.17+0.31,1.0),w=cT(an.y>0.6?bu.yx*0.62:bu*0.62,5.0),h=cT(bu*0.9+0.37,1.0);
 // the marking, painted on and flaking with the paint
 if(uStar.w>0.5&&abs(vOb.x)>uSide&&an.x>0.55){vec2 q=vec2((vOb.z-uStar.x)*sign(-vOb.x),vOb.y-uStar.y);float e=max(fwidth(q.y),0.002),d=star5(q,uStar.z);if(uStar.w>1.5&&uStar.w<2.5){float l=length(q);d=min(d,max(uStar.z*1.14-l,l-uStar.z*1.30));}
  if(uStar.w>3.5){vec2 a=abs(q);float R=uStar.z,lo=min(a.x,a.y),hi=max(a.x,a.y),f=(1.0-0.92*smoothstep(0.47,0.55,tb.g*0.55+h.b*0.40))*(0.80+0.14*p2.b)*on;cc=mix(cc,vec3(0.72,0.71,0.66),(1.0-smoothstep(-e,e,lo-R*0.30))*(1.0-smoothstep(-e,e,hi-R))*f);cc=mix(cc,vec3(0.075),(1.0-smoothstep(-e,e,lo-R*0.17))*(1.0-smoothstep(-e,e,hi-R))*f);d=1.0;}
  float m=(1.0-smoothstep(-e,e,d))*(1.0-0.92*smoothstep(0.47,0.55,tb.g*0.55+h.b*0.40))*(0.80+0.14*p2.b);cc=mix(cc,uStar.w>2.5?vec3(0.09):vec3(0.74,0.72,0.645),m*on);}
 float sh=0.035+(0.3-uWear)*0.2,f=tb.g-sh+(h.b-0.5)*0.10;
 float br=smoothstep(0.50,0.60,p2.b*0.55+texture(uSh,vec3(bu*0.43+0.19,1.0)).b*0.45);float chip=smoothstep(0.545,0.60,f)*on*br*0.9,bare=smoothstep(0.70,0.78,f)*on*br,dirt=clamp(tb.b*(0.62+uWear*1.1),0.0,1.0)*on;
 vec3 paint=cc*sd*(0.68+0.50*p.b+0.18*h.b),ot=dc/(1.0-0.7*smoothstep(0.0,0.45,tb.r)*(1.0-on))*(0.72+0.5*p.b);
 // metal: brushed enamel over primer over steel. wood: stain and thin paint, the grain shows
 vec3 prim=vec3(0.29,0.227,0.173),steel=vec3(0.47,0.455,0.43)*(0.80+0.5*h.b),grain=mix(vec3(0.20,0.145,0.10),vec3(0.50,0.37,0.245),w.b);
 vec3 c1=mix(mix(paint,prim,chip),steel,bare),c2=mix(cc*sd*(0.44+0.50*p.b+0.52*w.b),grain,max(chip*0.9,p.a*0.55*on)),o1=ot,o2=mix(ot,grain*dot(ot,vec3(1.3)),0.55)*(0.55+0.9*w.b);
 vec3 col=mix(mix(o1,c1,on),mix(o2,c2,on),uWood);
 float st=smoothstep(0.52,0.72,texture(uSh,vec3(bu*vec2(0.9,0.13),1.0)).b)*(1.0-an.y)*on;col=mix(col,col*vec3(0.72,0.58,0.44),st*0.38);
 col=mix(col,dc*(0.80+0.40*p.b),dirt*mix(0.80,0.62,uWood));col*=mix(0.62,1.0,smoothstep(0.0,0.75,mAo));
 col=mix(col,col*1.10+vec3(0.026,0.022,0.014),smoothstep(0.6,0.95,vOn.y)*0.5);
 if(uSnow>0.5){float q=smoothstep(0.74,0.98,vOn.y+(p2.b-0.5)*0.75+(h.b-0.5)*0.25)*(0.55+0.45*smoothstep(0.1,0.5,mAo));col=mix(col,vec3(0.69,0.695,0.67),q*0.85);}
 vec2 sl=(p.rg*0.85+p2.rg*0.9)*mix(1.0,0.7,uWood)*(0.35+0.65*on)*mix(0.5,1.0,smoothstep(0.05,0.35,length(fwidth(vOn))/max(px,1e-4)))+w.rg*1.5*uWood;normal=cBump(normal,-vViewPosition,bu,sl*(0.35+0.65*nk));
 mMe=(bare+(1.0-on)*0.35)*(1.0-dirt)*(1.0-uWood);mGl=mix(0.15*on+0.10,0.62,mMe)*(1.0-dirt*0.75);mPw=mix(16.0,34.0,mMe);
 if(uBurn>0.5){float a=texture(uSh,vec3(bu*0.3,8.0)).b;col=mix(vec3(0.150,0.138,0.128),vec3(0.36,0.225,0.150),smoothstep(0.50,0.66,a*0.6+h.b*0.4))*(0.6+0.7*p.b);col=mix(col,vec3(0.44,0.42,0.39),smoothstep(0.58,0.72,p2.b)*smoothstep(0.3,0.9,vOn.y)*0.6);mGl=0.03;mMe=0.0;}
 diffuseColor.rgb=clamp(col*0.9,0.0,1.0);}`;
const LITE=`
{vec3 ld=vec3(0.0,1.0,0.0),lc=vec3(0.0);
 #if NUM_DIR_LIGHTS>0
  ld=directionalLights[0].direction;lc=directionalLights[0].color;
 #endif
 vec3 VV=normalize(vViewPosition),Hh=normalize(ld+VV);float fc=max(dot(normal,ld),0.0),nv=max(dot(normal,VV),0.0),fz=pow(1.0-nv,4.0);
 reflectedLight.directDiffuse*=mix(0.45,1.0,smoothstep(0.1,0.8,mAo));reflectedLight.indirectDiffuse*=mAo;
 reflectedLight.directDiffuse+=lc*mGl*pow(max(dot(normal,Hh),0.0),mPw)*step(0.001,fc)*0.36*mAo;
 vec3 rw=inverseTransformDirection(reflect(-VV,normal),viewMatrix);float am=dot(ambientLightColor,vec3(0.3333));
 reflectedLight.indirectDiffuse+=mix(vec3(0.10,0.09,0.07),vec3(0.44,0.49,0.54),smoothstep(-0.15,0.55,rw.y))*am*mAo*(mMe*0.42+mGl*0.10+fz*0.16*(1.0-uBurn*0.7));}
`;
const MATS=new Map(),SNOWY={foy:1,stalingrad:1,kharkov:1},snowy=sch=>!!(sch&&sch.winter&&!A.range&&SNOWY[A.isRunning&&A.isRunning()?A.camoMap||A.mapKey:A.sel&&A.sel.map||A.mapKey]); // lying snow, only on the three snow maps
const tm=(m,s)=>m.f==='panzer4'&&s&&SAND.test(s.scheme)?[-.01,2.015,.22,.8]:m.tm; // without the skirt the marking is on the turret itself
// which marking goes on which part: the hull side, or the turret where the hull has no room. p: 0 hull, 1 turret, 2 gun
function mark(k,p,s){if(!s||p>1)return[0,0,0,0,9];const m=k.m,h=m.hm,q=p?tm(m,s):h,kind={star:1,circle:2,starb:3,cross:4}[s.mark]||0;if(!kind||!q||p&&h||p&&s.num)return[0,0,0,0,9];const r=q[2]*(kind===2?.72:kind===4?.88:.92);return[q[0]-(p?m.tu[2]:0),q[1]-(p?m.tu[1]:0)-(kind===4?0:r*.05),Math.min(r,.30),kind,q[3]-.12-(p?Math.abs(m.tu[0]):0)]}
S.marksAt=mark;
// custom.js puts numbers and squadron signs on the turret here; the stars and crosses are painted below
S.spots=(key,p,s)=>{const m=M[key],q=p===1?tm(m,s):p?null:m.hm;return q?[1,-1].map(s=>({size:0,n:[s,0,0],c:[s*q[3],q[1]-(p?m.tu[1]:0),q[0]-(p?m.tu[2]:0)]})):[]};
function mat(k,p,far,sch,s,burn){const M5=mark(k,p,s),id=[k.key,far?1:0,snowy(sch)?1:0,burn?'burn':[s.scheme,s.cov,s.wear,s.seed].join('|'),M5[3]?p+':'+M5[3]:''].join('/');let m=MATS.get(id);if(m){MATS.delete(id);MATS.set(id,m);if(!burn)m.userData.u.tP.value=paintTex(k,sch,s)[far?1:0];return m}
 const tx=far?k.FT:k.NT,u={uSh:{get value(){return L.tex()}},tA:tx[0],tB:tx[1],tC:tx[2],tP:{value:burn?null:paintTex(k,sch,s)[far?1:0]},uWear:{value:s?s.wear:.5},uWood:{value:0},uSnow:{value:burn||!snowy(sch)?0:1},uBurn:{value:burn?1:0},uRetro:A.retro,uStar:{value:new T.Vector4(...M5.slice(0,4))},uSide:{value:M5[4]}};
 m=new T.MeshLambertMaterial({color:0xffffff});m.userData.u=u;m.userData.craft=1;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader='attribute vec4 aT;varying vec2 vU;varying vec3 vOb,vOn,vTg;varying float vTw;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vU=uv;vOb=position;vOn=normal;vTg=normalMatrix*aT.xyz;vTw=aT.w;').replace('void main() {','#ifndef USE_UV\n#define SHUV\n#endif\nvoid main() {');
  sh.fragmentShader=HEAD+sh.fragmentShader.replace('#include <normal_fragment_maps>',BODY).replace('#include <lights_fragment_end>','#include <lights_fragment_end>'+LITE).replace('#include <fog_fragment>',HAZE)};
 m.customProgramCacheKey=()=>'sh2';MATS.set(id,m);if(MATS.size>160){const k=MATS.keys().next().value;MATS.get(k).dispose();MATS.delete(k)}return m}
// ---------- the tank ----------
const LIST=[],OD={flat:1,fn:()=>[.318,.325,.212]},base={scheme:'od',cov:.5,wear:.3,seed:1,mark:'none'};S.list=LIST;
const WAIT=new T.MeshBasicMaterial({visible:false});
function fill(r,k){const N=['hull','tur','gun'];r.near.forEach((m,i)=>m.geometry=k.GEO[N[i]]);r.far.forEach((m,i)=>m.geometry=k.FAR[N[i]]);r.k=k;if(r.burnt)S.burn(r.root);else if(r.look){if(r.again)r.again();else S.paint(r.root,r.look[0],r.look[1])}else S.paint(r.root,OD,base)}
function make(key,v){const k=load(key),m=k.m,root=new T.Group(),tu=new T.Group(),gp=new T.Group(),mz=new T.Object3D();tu.position.set(...m.tu);gp.position.set(m.gp[0]-m.tu[0],m.gp[1]-m.tu[1],m.gp[2]-m.tu[2]);root.add(tu);tu.add(gp);mz.position.z=v.gunL+.2;
 const near=[],far=[];for(const o of[root,tu,gp]){const a=new T.Mesh(EMPTY,WAIT),f=new T.Mesh(EMPTY,WAIT);a.userData.hd=1;f.userData.hd=2;f.userData.mark='far';f.visible=false;o.add(a,f);near.push(a);far.push(f)}
 gp.add(mz);if(A.RG)A.RG.build(key,v,tu,A.GB);const r={key,root,tu,gp,near,far,on:true};root.userData.sh2=r;LIST.push(r);if(k.ok)fill(r,k);return{g:root,tu,gp,muzzle:mz}}
if(A.tankMesh){const q=A.tankMesh;A.tankMesh=function(t){const r=t.mesh&&t.mesh.userData.sh2;return r&&!r.k?undefined:q.apply(this,arguments)}} // still loading: the boxes decide
const b0=A.buildTank;S.b0=b0;A.buildTank=function(key,v){return S.on&&M[key]&&!A.HEADLESS&&!v.old&&!(K[key]&&K[key].bad)?make(key,v):b0.apply(this,arguments)};
S.isNew=root=>!!root.userData.sh2;
S.paint=(root,sch,s,again)=>{const r=root.userData.sh2;if(!r)return;r.look=[sch,s];if(again)r.again=again;if(!r.k)return false;if(r.k.GEO.bare){const d=SAND.test(s.scheme);r.near[1].geometry=d?r.k.GEO.bare:r.k.GEO.tur;r.far[1].geometry=d?r.k.FAR.bare:r.k.FAR.tur}r.near.forEach((m,i)=>m.material=mat(r.k,i,0,sch,s));r.far.forEach((m,i)=>m.material=mat(r.k,i,1,sch,s));return true};
S.warm=(key,sch,s)=>{const k=load(key);if(k.ok)paintTex(k,sch,s)};
S.burn=root=>{const r=root.userData.sh2;r.burnt=true;root.traverse(o=>{if(o.userData.czDeco&&o.material&&o.material.color){o.material=S.soot||(S.soot=A.mat?A.mat(0x35302b,{vc:1,side:1,clear:1}):o.material.clone());o.visible=true}});if(r.k){r.near.forEach((m,i)=>m.material=mat(r.k,i,0,null,null,1));r.far.forEach((m,i)=>m.material=mat(r.k,i,1,null,null,1))}};
const k0=A.kill;A.kill=function(t){const r=k0.apply(this,arguments),q=t&&t.mesh&&t.mesh.userData.sh2;if(q&&!t.alive)S.burn(t.mesh);return r};
// far away the 400-triangle one is drawn. Shots always ask the full one (hitshape.js skips userData.mark)
const wp=new T.Vector3();let n=0;
S.tick=(cam,h)=>{if(++n%300===0)for(let i=LIST.length;i--;)if(!LIST[i].root.parent)LIST.splice(i,1);const k=h/(2*Math.tan(cam.fov*Math.PI/360)/(cam.zoom||1));cam.getWorldPosition(wp);
 for(const r of LIST){if(!r.root.parent)continue;const px=2.6*k/Math.max(1,wp.distanceTo(r.root.getWorldPosition(_v))),near=S.force?S.force==='near':!S.far||px>S.farPx*(r.on?.92:1.08);if(near===r.on)continue;r.on=near;for(const m of r.near)m.visible=near;for(const m of r.far)m.visible=!near}};
const _v=new T.Vector3(),d0=L.draw;L.draw=function(rn,sc,cam){S.tick(cam,rn.domElement.height||innerHeight);return d0.apply(this,arguments)};
})(window.AH);
