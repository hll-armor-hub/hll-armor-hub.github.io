// Carved puppets (Kevin, 2027-01-02 00:12Z and 00:49Z; on every map since 01:42Z): each army as carved wooden men, in the puppet look only.
// Shapes and pictures: carved/u-<uniform>.js and carved/h-<faces>.js, made by export.js; only those of the map being played are loaded.
// Close by: body, head and hands with a loose jaw and glass eyes (the nearest X.most men). Further out a lighter cut, past CLAY.limit the same simple man as before.
// Only looks: hits, sizes and stances stay with units.js and guns.js. A side without a carved man keeps the old one.
// Loaded after clay.js. gait.js draws them: bones 14 and 15 are the wrists, 16 the jaw. looks.js paints them: aK = 20 + picture, place in the picture.
(function(A){'use strict';
const T=window.THREE,C=A.CLAY;if(!T||!C)return;const D=window.CARVED=window.CARVED||{};
const X=A.CARVED={on:true,most:8,near:11,far:24,farLow:15,tex:A.LOOK?A.LOOK.CV:{value:null},ready:false,piv:[0,1.58,-.018]},{max,min,hypot}=Math,FACES=8;
// who fights where: [Allied uniform, faces], [Axis or NVA uniform, faces]; null = no carved man yet. A third name = a second uniform on that side: every other squad, and everybody who comes down by parachute
const MEN=X.men={"carentan": [["para", "US"], ["fj", "GER"]], "phl": [["para", "US"], ["fj", "GER"]], "smdm": [["para", "US"], ["fj", "GER"]], "sme": [["sme", "US"], ["heer", "GER"]], "utah": [["utah", "US"], ["heer", "GER"]], "omaha": [["omaha", "US"], ["heer", "GER"]], "foy": [["foy", "US", "foycoat", 2], ["mantelw", "GER"]], "hurtgen": [["huertgen", "US", "huertgencoat", 2], ["heerhue", "GER"]], "iwojima": [["marine", "US"], ["jpn", "JPN"]], "driel": [["wessex", "UK", "pol"], ["heer", "GER"]], "elalamein": [["alamein", "UK"], ["dakpale", "GER"]], "tobruk": [["tobruk", "UK"], ["dak", "GER"]], "kursk": [["sov", "SOV"], ["heerost", "GER"]], "smolensk": [["sov", "SOV"], ["heerost", "GER"]], "stalingrad": [["sovw", "SOV"], ["mantel", "GER"]], "kharkov": [["sovw", "SOV"], ["tarn", "GER"]], "khesanh": [["marinevn", "US"], ["nva", "VIET", "nvakhaki", 3]], "hue": [["marinevn", "US"], ["nva", "VIET", "nvakhaki", 3]], "dakto": [["dakto", "US"], ["nva", "VIET", "nvakhaki", 3]], "thanhhoa": [["armyvn", "US"], ["nva", "VIET"]], "longtan": [["anzac", "UK"], ["nvakhaki", "VIET", "vc"]]};
const slot=k=>/^(GER|JPN|NVA|vnGER|vnNVA)/.test(k)?1:0,here=()=>MEN[String(A.mapKey||'').replace('_night','')]||[null,null],low=()=>A.sel&&A.sel.q==='low';
// squad pictures taken from the same men (portraits.js): uniform -> faces/<name>.js
X.sheets={para:'CUS',fj:'CGER',omaha:'COMAHA',marine:'CMARINE',wessex:'CUK',sov:'CSOV',jpn:'CJPN',pol:'CPOL'};for(const k of'heer heerost heerhue mantel mantelw tarn dak dakpale tobruk alamein anzac sovw utah huertgen sme foy marinevn dakto armyvn nva nvakhaki vc foycoat huertgencoat'.split(' '))X.sheets[k]='C'+k.toUpperCase();
// the squad picture follows the man: a Pole's for a Pole. No man given: tank crews wear the first uniform, men on foot the second where there is one
X.sheetsOf=sd=>{const q=here()[slot(sd)];return q?[X.sheets[q[0]],X.sheets[q[2]]].filter(Boolean):[]};
X.sheet=(sd,s,foot)=>{const q=here()[slot(sd)];return q&&(q[2]&&(s&&!s.v?second(s):foot&&!q[3])&&X.sheets[q[2]]||X.sheets[q[0]])||''};
const files=new Map(),file=n=>{let p=files.get(n);if(!p){p=D[n]?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='carved/'+n+'.js';e.async=true;e.onload=ok;e.onerror=()=>{e.remove();files.delete(n);no(Error('carved/'+n+'.js'))};document.head.appendChild(e)});files.set(n,p)}return p};
const need=q=>q.filter(Boolean).flatMap(([u,h,v])=>['u-'+u,'h-'+h].concat(v?['u-'+v]:[]));X.fetch=key=>Promise.all(need(MEN[key]||[]).map(file));
// fetched together with the map, so the men are there when the match starts
if(A.loadMap){const l=A.loadMap;A.loadMap=function(key){if(X.on&&A.LOOK&&(A.LOOK.mode===2||A.sel&&A.sel.look==='puppet'))X.fetch(String(key).replace('_night','')).catch(()=>{});return l.apply(this,arguments)}}
// ---------- the pictures in one stack: each uniform, two sheets of heads each, and one shared sheet with the lighter uniforms, hands and eyes. Half size on the low setting ----------
let key=null,wait=0,S2=[null,null];const sets=new Map(),parts=new Map(),raws=new Map();
X.load=()=>{const k=A.mapKey+A.Q.carvedPic;if(k===key)return;if(performance.now()<wait)return;key=k;X.ready=false;S2=[null,null];for(const q of sets.values())for(const g of[...q.body,...(q.two||[]),...q.head.flat()])g.dispose();sets.clear();parts.clear();raws.clear();const q=here();if(!q.some(Boolean))return;
 Promise.all(need(q).map(file)).then(async()=>{const N=A.Q.carvedPic,pic=s=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src='data:image/webp;base64,'+s}),L=[],sm=[],sm2=[];const S=[null,null];
  q.forEach((p,i)=>{if(!p)return;const u=D['u-'+p[0]],h=D['h-'+p[1]],b=L.length;L.push([u.pic[0]],[h.pic[0]],[h.pic[1]]);sm.push([u.pic[1],i*.5,0],[h.pic[2],i*.5,.5]);S[i]={u,h,b,x:i*.5};if(p[2]){const w=D['u-'+p[2]];S[i].v=w;S[i].vb=L.length;L.push([w.pic[0]]);sm2.push([w.pic[1],i*.5,0])}});const sh=L.length;L.push(null);if(sm2.length)L.push(0);
  const d=new Uint8Array(N*N*4*L.length),c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});
  const im=await Promise.all(L.map(l=>l?pic(l[0]):Promise.all((l===0?sm2:sm).map(async q=>[await pic(q[0]),q[1],q[2]]))));if(key!==k)return;
  im.forEach((m,i)=>{g.clearRect(0,0,N,N);if(Array.isArray(m))for(const[a,x,y]of m)g.drawImage(a,x*N,y*N,N/2,N/2);else g.drawImage(m,0,0,N,N);d.set(g.getImageData(0,0,N,N).data,i*N*N*4)});
  for(const s of S)if(s)s.sh=sh;const t=new T.DataArrayTexture(d,N,N,L.length);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=A.sel&&A.sel.q==='high'?4:1;t.needsUpdate=true;if(X.tex.value)X.tex.value.dispose();X.tex.value=t;S2=S;X.ready=true;if(C.again)C.again()}).catch(e=>{console.warn('carved men',e&&e.message);if(key===k){key=null;wait=performance.now()+8000}})};
// ---------- the shapes: places once, corners by number, bones as runs of corners ----------
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
// f: 'u' uniform, 'v' second uniform or 'h' head file of side s
function raw(s,f,k){const id=s+f+k;let q=raws.get(id);if(q)return q;const E=S2[s],[n,pb,cb,runs]=E[f].m[k],p=new Int16Array(bytes(pb)),c=new Uint16Array(bytes(cb)),P=new Float32Array(n*3),N=new Float32Array(n*3),K=new Float32Array(n*3),B=new Float32Array(n*3);
 for(let i=0;i<n;i++){const o=c[i*3]*3;for(let j=0;j<3;j++)P[i*3+j]=p[o+j]/16000}
 for(let r=0,i=0;r<runs.length;r+=5){const e=i+runs[r],l=runs[r+4],small=f==='h'?l===2:l===1,L=small?f==='v'?E.sh+1:E.sh:f==='u'?E.b:f==='v'?E.vb:E.b+1+l;for(;i<e;i++){const u=c[i*3+1]/65535,v=c[i*3+2]/65535;K[i*3]=20+L;K[i*3+1]=small?E.x+u*.5:u;K[i*3+2]=small?(f==='h'?.5:0)+v*.5:v;B[i*3]=runs[r+1];B[i*3+1]=runs[r+2];B[i*3+2]=runs[r+3]/255}}
 for(let i=0;i<n*3;i+=9){const ux=P[i+3]-P[i],uy=P[i+4]-P[i+1],uz=P[i+5]-P[i+2],vx=P[i+6]-P[i],vy=P[i+7]-P[i+1],vz=P[i+8]-P[i+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=hypot(x,y,z)||1;for(let j=0;j<9;j+=3){N[i+j]=x/l;N[i+j+1]=y/l;N[i+j+2]=z/l}}
 // one plain colour a face, read from the picture: the other looks and a body seen after a switch use that
 const H=new Uint8Array(n*3),I=X.tex.value.image,S=I.width,q0=I.data;for(let t=0;t<n*3;t+=9){const u=(K[t+1]+K[t+4]+K[t+7])/3,w=(K[t+2]+K[t+5]+K[t+8])/3,o=((K[t]-20)*S*S+min(S-1,w*S|0)*S+min(S-1,u*S|0))*4;for(let j=0;j<9;j++)H[t+j]=q0[o+j%3]}
 raws.set(id,q={n,P,N,K,B,H});return q}
const join=(L,f)=>{let n=0;for(const k of L)n+=raw(...k).n;const o={P:new Float32Array(n*3),N:new Float32Array(n*3),K:new Float32Array(n*3),B:new Float32Array(n*3),H:new Uint8Array(n*3)};let c=0;for(const k of L){const q=raw(...k);for(const a of'PNKBH')o[a].set(q[a],c*3);c+=q.n}return o};
// the third cut, for men past X.far: points of one bone that lie close together become one, flat triangles go. Made here from the second cut, so nothing more to load
const thin=(o,z)=>{const n=o.P.length/3,M=new Map(),k=new Array(n);for(let i=0;i<n;i++){const a=i*3,q=k[i]=o.B[a]+'_'+Math.round(o.P[a]/z)+'_'+Math.round(o.P[a+1]/z)+'_'+Math.round(o.P[a+2]/z);let m=M.get(q);if(!m)M.set(q,m=[0,0,0,0]);m[0]+=o.P[a];m[1]+=o.P[a+1];m[2]+=o.P[a+2];m[3]++}
 const R={P:[],N:[],K:[],B:[],H:[]},seen=new Set();for(let t=0;t<n;t+=3){if(k[t]===k[t+1]||k[t+1]===k[t+2]||k[t]===k[t+2])continue;const id=[k[t],k[t+1],k[t+2]].sort().join(),v=[0,1,2].map(j=>{const m=M.get(k[t+j]);return[m[0]/m[3],m[1]/m[3],m[2]/m[3]]}),u=[0,1,2].map(j=>v[1][j]-v[0][j]),w=[0,1,2].map(j=>v[2][j]-v[0][j]),x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],c=u[0]*w[1]-u[1]*w[0],l=hypot(x,y,c);if(l<1e-5)continue;const side=id+(x*.37+y*.61+c*.7>0?'+':'-');if(seen.has(side))continue;seen.add(side);
  for(let j=0;j<3;j++){const a=(t+j)*3;R.P.push(...v[j]);R.N.push(x/l,y/l,c/l);for(const q of'KBH')R[q].push(o[q][a],o[q][a+1],o[q][a+2])}}
 return{P:new Float32Array(R.P),N:new Float32Array(R.N),K:new Float32Array(R.K),B:new Float32Array(R.B),H:new Uint8Array(R.H)}};
function geo(L,z){const o=z?thin(join(L),z):join(L),g=new T.BufferGeometry(),n=o.P.length;g.setAttribute('position',new T.BufferAttribute(o.P,3));g.setAttribute('normal',new T.BufferAttribute(o.N,3));g.setAttribute('color',new T.BufferAttribute(o.H,3,true));g.setAttribute('aK',new T.BufferAttribute(o.K,3));g.setAttribute('aB',new T.BufferAttribute(o.B,3));g.setAttribute('aT',g.attributes.position);g.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3);g.userData.cv=1;return g}
// hands go with the head, so they have the man's own skin
const hd=(s,i,l)=>[[s,'h','head_'+i+'_'+l],[s,'h','hands_'+l+'_'+S2[s].h.tone[i]]],build=k=>{const s=slot(k);let q=sets.get(s);if(!q)sets.set(s,q={body:[0,1].map(l=>geo([[s,'u','body_'+l]])).concat(geo([[s,'u','body_1']],.068)),two:S2[s].v?[0,1].map(l=>geo([[s,'v','body_'+l]])).concat(geo([[s,'v','body_1']],.068)):null,head:[0,1].map(l=>Array.from({length:FACES},(_,i)=>geo(hd(s,i,l)))).concat([Array.from({length:FACES},(_,i)=>geo(hd(s,i,1),.046))])});return q};
X.for=k=>{if(!X.on||!A.LOOK||A.LOOK.mode!==2)return false;X.load();return X.ready&&!!S2[slot(k)]};
// ---------- the jaw: one block that drops and snaps shut with each syllable, like a ventriloquist's figure (Kevin 2027-01-02: "that should drop just like a puppet") ----------
// drop: metres straight down, turn: radians at the hinge, fall and shut: full ways a second, on and off: loudness that opens and shuts it, dead: how far it hangs, far: a talking man keeps his loose jaw up to here
const JAW=X.JAW={drop:.024,turn:.05,fall:20,shut:25,on:.34,off:.20,least:.5,dead:.65,far:18},ENV=new WeakMap(),real=s=>{const p=Object.getPrototypeOf(s);return p&&p!==Object.prototype?p:s};
// how loud a recording is, 50 times a second, against its own loud parts
const loud=b=>{let e=ENV.get(b);if(e)return e;const d=b.getChannelData(0),w=b.sampleRate/50|0;e=new Float32Array(Math.ceil(d.length/w));for(let i=0;i<e.length;i++){let q=0,c=0;for(let j=i*w;j<Math.min(d.length,i*w+w);j+=4){q+=d[j]*d[j];c++}e[i]=Math.sqrt(q/(c||1))}const t=Array.from(e).sort((x,y)=>x-y)[e.length*.9|0]||1;for(let i=0;i<e.length;i++)e[i]=Math.min(1,e[i]/t);ENV.set(b,e);return e};
X.hear=(s,b,rate)=>{try{real(s)._say={e:loud(b),t:performance.now(),r:rate||1}}catch(e){}};
const chat=s=>A.CHAT&&A.CHAT.talks&&A.CHAT.talks(s),talks=s=>s.sayT>0||chat(s);
const frac=x=>x-Math.floor(x);
function voiceOf(s,m,now){if(chat(s))return Math.min(1,A.CHAT.jaw(s)/.035);const v=s._say;if(v){const t=performance.now()-v.t,i=t*.05*v.r|0;if(i<v.e.length)return v.e[i];if(t<5000||!(s.sayT>0))return 0;s._say=null}
 // nothing to hear (sound off, another man's line first): about five syllables a second, short stops between words, done after two and a half seconds
 if(!(s.sayT>.9))return 0;const k=now*5.2+m.id*7,i=Math.floor(k),h=frac(Math.sin(i*12.9898+m.id*78.2)*43758.5453);return h<.22||frac(k)>.62?0:.45+.55*h}
X.jaw=(s,m,now)=>{const dt=max(0,min(.1,now-(m.jt||0)));m.jt=now;if(!s.alive)return m.jw=min(JAW.dead,(m.jw||0)+dt*4);const v=voiceOf(s,m,now);m.jo=v>(m.jo?JAW.off:JAW.on);const to=m.jo?JAW.least+(1-JAW.least)*v:0,j=m.jw||0;m.jw=to>j?min(to,j+dt*JAW.fall):max(to,j-dt*JAW.shut);return max(m.jw,.2*(m.kick||0))};
// the nearest few in full: the edge moves in when more than X.most men stand inside it
let sp=0;let n=0,lim=X.near;X.begin=()=>{const m=A.Q.full;lim=n>m?max(1.5,lim*.93):min(A.Q.fullNear,lim*1.02);n=0};
{const b=X.begin;X.begin=()=>{sp=0;b()}}
// two nations on one side (Driel: 43rd Wessex and Polish paratroopers). Settled once for each man and kept for life, whatever the look: you, your friends on foot,
// the squad that comes with you and everyone who jumps are Poles; of the other groups every second one. A friend's page reads it from the man's number: odd = second nation (net.js)
const NAT={pol:'POL',wessex:'UK'},pair=s=>{const q=s&&here()[slot(s.team)];return q&&q[2]?q:null};let turn=0;
// a number behind the second uniform (men.json) = not by groups but one man in so many, and you yourself wear the first
const second=s=>{if(!s)return 0;if(s._u2!==undefined)return s._u2;const q=pair(s),one=q&&q[3];if(one)return s._u2=s.pos||s.gh?0:A.NET&&A.NET.mode==='guest'&&s.nid?s.nid&1:turn++%one?0:1;if(s.pos||s.gh||s.pc||s.sq&&s.sq.pos)return s._u2=1;if(A.NET&&A.NET.mode==='guest'&&s.nid)return s._u2=s.nid&1;
 const g=s.grp;if(g&&typeof g==='object')return s._u2=g._u2===undefined?g._u2=turn++&1:g._u2;return s._u2=typeof g==='number'&&g?g&1:turn++>>2&1};
// for the voices: 'POL' or 'UK' where two nations share a side, null everywhere else (then the side has one language, as before)
X.nation=s=>{const q=pair(s);return q?NAT[q[second(s)?2:0]]||null:null};
X.badId=(s,n)=>!!pair(s)&&(n&1)!==second(s);
X.shape=(k,i,d,gun,s)=>{const q=build(k),l=d<lim?(n++,0):d<JAW.far&&s&&s.alive&&talks(s)&&sp<(low()?1:2)?(sp++,0):d>(low()?X.farLow:X.far)?2:1;return[(q.two&&second(s)?q.two:q.body)[l],q.head[l][i%FACES],gun]};
// ---------- the same man in loose parts, for the jointed bodies (wounded and dead). Hand: as it holds the rifle, hung at the end of a straight arm ----------
X.pose=(k,loose,T0,H0,AR,LG,gunOn,man)=>{const s=slot(k),two=S2[s].v&&second(man)?'v':'u',id=s+two;let q=parts.get(id);if(q)return q;const all=join([[s,two,'body_0']]);
 const pick=(o,ok,f,src)=>{const a=src||all,N3=a.P.length/3;for(let t=0;t<N3;t+=3){const b=a.B[t*3]===a.B[t*3+1]?a.B[t*3]:0;if(!ok(b))continue;for(let j=0;j<3;j++){const i=(t+j)*3;let p=[a.P[i],a.P[i+1],a.P[i+2]],m=[a.N[i],a.N[i+1],a.N[i+2]];if(f){p=f(p,1);m=f(m,0)}o.P.push(...p);o.N.push(...m);o.C.push(a.H[i],a.H[i+1],a.H[i+2]);o.K.push(a.K[i],a.K[i+1],a.K[i+2]);o.I.push(o.n++)}}};
 const one=(off,f)=>{const o=C.kit.acc();f(o);return loose(o,off)},body=b=>b===0||b===1;
 q={tor:one(T0,o=>pick(o,body)),leg:one(LG,o=>pick(o,b=>b>=10&&b<=12)),faces:[],arms:[]};const tn=new Map();
 for(let i=0;i<FACES;i++){const h=join([hd(s,i,0)[0]]),t=S2[s].h.tone[i];q.faces.push(one(H0,o=>{pick(o,()=>true,null,h);pick(o,b=>b===2)}));if(!tn.has(t)){const w=join([hd(s,i,0)[1]]);tn.set(t,one(AR,o=>{pick(o,b=>b===5||b===6);pick(o,b=>b===15,A.gait.hang,w)}))}q.arms.push(tn.get(t))}
 const tors=new Map();q.torOf=gk=>{let t=tors.get(gk);if(!t){const o=C.kit.acc();pick(o,body);const c=o.I.length/3;gunOn(o,gk);t=loose(o,T0);t.userData.gunT=c;tors.set(gk,t)}return t};parts.set(id,q);return q};
// which of the eight faces: the one in his squad picture, else his own for as long as he lives
X.who=s=>{if(!s)return 0;const n=A.portraits&&A.portraits.faceOf?A.portraits.faceOf(s):null;if(n!=null)return n%FACES;return s._cv===undefined?s._cv=Math.floor(Math.random()*FACES):s._cv};
X.stats=()=>{const c=g=>g.attributes.position.count/3,o={};for(const k of['US','GER'])if(S2[slot(k)]){const q=build(k);o[here()[slot(k)][0]]=[0,1,2].map(l=>c(q.body[l])+c(q.head[l][0]))}return o};
})(window.AH);
