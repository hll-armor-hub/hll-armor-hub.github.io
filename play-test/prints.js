// Your pictures as prints in your hands (Kevin, 01-02: "look and hold out the photos to your friends, like you can hold it, look at them and flip them over and show them").
// Loaded after photog.js, before ui.js. Only the cameraman has prints. Key i_pics takes them out and puts them away, the wheel leafs, the trigger turns the print round, aiming holds it closer.
// With friends: a small copy (at most MAXB bytes) goes to the host and from there to the others, once per picture and only when somebody is in the match with you. net.js carries it: message 'pic'.
(function(A){'use strict';
const T=window.THREE,X=A.CAM,clamp=A.clamp;if(!X||!T)return;
const C={bw:768,bh:512,w:384,h:256,q:.66,MAXB:14000,part:2600,gap:170,keep:24,pw:.235,ph:.165,ow:.44,oh:.31}; // your own print; the small copy for the others: size, quality, bytes at most; characters a message (the invite service passes on 4096 bytes at most); ms between two messages; pictures kept per player; size in your hands; size in the hands of others, larger than life so that it reads in the old console look
const PR=A.PRINTS={C,up:false,at:0,back:false,near:false};
const net=()=>A.NET&&A.NET.mode?A.NET:null,me=()=>A.player,L=()=>X.album,ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// ---------- the small copy, made when the picture is taken ----------
X.onTake=(p,cv)=>{p.raw=cv;setTimeout(()=>{const W=C.bw,H=C.bh,c=canvas(W,H),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(cv,0,0,W,H);const im=g.getImageData(0,0,W,H),d=im.data,bw=p.film!=='kodachrome';
 const V=curve(d);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){const u=x/W-.5,v=y/H-.5,k=1-.3*(u*u+v*v),n=(Math.random()-.5)*9;if(bw){const l=(V[(d[i]*77+d[i+1]*151+d[i+2]*28)>>8]-16)*k+16+n;d[i]=l*1.02+1;d[i+1]=l;d[i+2]=l*.94-1}else{const l=(d[i]*77+d[i+1]*151+d[i+2]*28)>>8,q=(V[l]-16)*k+16;d[i]=q+(d[i]-l)*1.5+n+5;d[i+1]=q+(d[i+1]-l)*1.4+n;d[i+2]=q+(d[i+2]-l)*1.35+n-5}}
 g.putImageData(im,0,0);p.raw=c;if(PR.up)drawn=null,draw();c.toBlob(b=>{p.sb=b;p.raw=null},'image/jpeg',.86)},0)};
// printed for its own light, like in a darkroom (art direction, 01-02): darkest 1% near 18, brightest 1% near 225, the middle near 115; a flat or night picture is stretched only so far
function curve(d){const h=new Uint32Array(256);let n=0;for(let i=0;i<d.length;i+=16){h[(d[i]*77+d[i+1]*151+d[i+2]*28)>>8]++;n++}const at=f=>{let s=0;for(let v=0;v<256;v++)if((s+=h[v])>=n*f)return v;return 255};
 let lo=at(.01),hi=at(.99);if(hi-lo<45){const m=(lo+hi)/2;lo=Math.max(0,m-22);hi=lo+45}const mid=clamp((at(.5)-lo)/(hi-lo),.04,.96),g=clamp(Math.log((115-18)/(225-18))/Math.log(mid),.5,1.5),V=new Float32Array(256);for(let v=0;v<256;v++){const x=(v-lo)/(hi-lo);V[v]=x<=0?18+x*12:x<1?18+207*Math.pow(x,g):Math.min(240,225+(x-1)*60)}return V}
const load=async p=>p.raw||(p.sb?createImageBitmap(p.sb):null);
// the copy for the others, made once somebody can see it: a small JPEG as text
const blob=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
async function small(p){if(p.txt)return p.txt;const i=await load(p);if(!i)return '';const c=canvas(C.w,C.h);c.getContext('2d').drawImage(i,0,0,C.w,C.h);if(i.close)i.close();let b=null;for(const q of[C.q,.5,.36,.22,.1]){b=await blob(c,q);if(b&&b.size<=C.MAXB)break}if(!b||b.size>C.MAXB)return '';
 return p.txt=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]||'');f.readAsDataURL(b)})}
// ---------- front and back of a print ----------
function front(c,img){const g=c.getContext('2d'),W=c.width,H=c.height,b=Math.round(H*.045);g.fillStyle='#ebe4d0';g.fillRect(0,0,W,H);if(img)g.drawImage(img,b,b,W-2*b,H-2*b);else{g.fillStyle='#8d877a';g.fillRect(b,b,W-2*b,H-2*b)}}
function rear(c,p,of){const g=c.getContext('2d'),W=c.width,H=c.height;g.fillStyle='#d9cfb6';g.fillRect(0,0,W,H);{const q=g.createRadialGradient(W*.45,H*.5,H*.3,W*.5,H*.5,W*.62);q.addColorStop(0,'rgba(120,92,50,0)');q.addColorStop(1,'rgba(120,92,50,.28)');g.fillStyle=q;g.fillRect(0,0,W,H)}
 // the stamp: typewriter letters, the ink uneven
 {const t=canvas(330,120),q=t.getContext('2d');q.translate(165,60);q.scale(1.5,1.5);q.strokeStyle=q.fillStyle='rgb(120,30,26)';q.lineWidth=3;q.strokeRect(-92,-27,184,54);q.textAlign='center';q.font='bold 21px "Courier New",Courier,"Liberation Mono",monospace';q.fillText('PRESS PHOTO',0,-3);q.font='bold 15px "Courier New",Courier,"Liberation Mono",monospace';q.fillText(`No. ${p.no}  ${p.mm} mm`,0,17);
  let sd=p.no*7919+13;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;q.globalCompositeOperation='destination-out';for(let i=0;i<260;i++){q.globalAlpha=.25+R()*.6;q.beginPath();q.arc(R()*200-100,R()*64-32,.4+R()*1.3,0,7);q.fill()}for(let i=0;i<5;i++){q.globalAlpha=.3;const x=R()*180-90,y=R()*50-25,z=q.createRadialGradient(x,y,2,x,y,22);z.addColorStop(0,'#000');z.addColorStop(1,'transparent');q.fillStyle=z;q.fillRect(x-22,y-22,44,44)}
  g.save();g.translate(W*.66,H*.22);g.rotate(-.09);g.globalAlpha=.75;g.drawImage(t,-165,-60);g.restore()}
 g.fillStyle='#2b2a3a';g.font='italic 42px Georgia,serif';g.textAlign='left';const ws=(p.cap||'').split(' ');let l='',y=H*.47;for(const w of ws){if(g.measureText(l+w).width>W-120){g.fillText(l,60,y);l='';y+=52}l+=w+' '}g.fillText(l,60,y);g.font='24px monospace';g.fillStyle='rgba(43,42,58,.6)';g.fillText(of,60,H-34)}
const tex=c=>{const t=new T.CanvasTexture(c);t.minFilter=T.LinearFilter;t.generateMipmaps=false;return t};
// ---------- in your hands ----------
let K=0,turn=0,leaf=0,cf=null,cb=null,tf=null,tb=null,drawn=null,T0=0; // K: how far the prints are up, 0..1
function draw(){const p=L()[PR.at];if(!p||drawn===p)return;drawn=p;if(!cf){cf=canvas(768,538);cb=canvas(768,538);tf=tex(cf);tb=tex(cb)}rear(cb,p,`${PR.at+1} of ${L().length}`);tb.needsUpdate=true;load(p).then(i=>{if(drawn!==p)return;front(cf,i);tf.needsUpdate=true;if(i&&i.close)i.close();PR.shown=p.no},()=>{})}
let tipT=0,flips=0;const tip=()=>{tipT=performance.now();document.body.classList.toggle('prints',PR.up)}; // the key hint stays 4 s, then the print is free
PR.toggle=on=>{const p=me();on=on===undefined?!PR.up:on;if(on===PR.up)return;if(on){if(!X.on()||!p.alive||p.car||p.climb||p.gRl>0)return;if(!L().length){p.say('No pictures yet. Take one first.','bad');return}PR.at=L().length-1;PR.back=false;turn=0;drawn=null;draw()}PR.up=on;tip();if(A.uiGuide)A.uiGuide();if(window.SFX)SFX.ui(0);push()};
PR.leaf=d=>{const n=L().length;if(!PR.up||n<2)return;PR.at=(PR.at+d+n)%n;leaf=d;draw();if(window.SFX)SFX.ui(0);push()};
PR.flip=()=>{if(!PR.up)return;PR.back=!PR.back;if(flips++<2)tip();if(window.SFX)SFX.ui(0);push()};
// ui.js, every frame, before the soldier moves: the prints take the trigger and the aim; running puts them away
PR.input=I=>{if(PR.up&&(!X.on()||!me().alive||me().car||me().climb||I.sprint&&(I.f||I.s)))PR.toggle(false);PR.near=PR.up&&I.ads;if(PR.up)I.ads=I.fire=false};
if(A.startMatch){const s0=A.startMatch;A.startMatch=function(){clear();return s0.apply(this,arguments)}}
const noKey=X.noKey;X.noKey=a=>a==='i_pics'?!X.on():PR.up&&X.on()?a[0]==='i'&&a[1]==='_'&&!/^i_(fire|aim|sprint|crouch)$/.test(a):noKey(a);
const k0=X.key;X.key=a=>a==='i_pics'?PR.up?'Put them away':'Look at your pictures':PR.up&&X.on()&&{i_fire:'Turn it round, show it',i_aim:'Hold it closer',i_sprint:'Run (puts them away)'}[a]||k0(a);
A.footKeys=(A.footKeys||[]).concat([['i_pics','Cameraman: your pictures, take out / put away',['KeyQ','']]]);
{const f0=A.footAct;A.footAct=function(c,e,bound,p){if(X.on()&&!p.fly){const go=f=>{if(!(e&&e.repeat))f();return true};if(bound('i_pics',c))return go(()=>PR.toggle());if(PR.up){if(bound('i_fire',c))return go(PR.flip);if(bound('i_reload',c)||bound('i_gun',c))return go(()=>PR.toggle(false))}}return f0?f0.apply(this,arguments):false}}
{const l0=X.labels;X.labels=$=>{l0($);lab='' }}let lab='';
const hud0=X.hud;X.hud=p=>PR.up?`<b class="on">Picture ${PR.at+1} of ${L().length}</b><br>${PR.back?'showing it to the others':'facing you'}`:hud0(p);
// hand places, measured on the print's edge: thumbs in front, fingers behind
let HR=null,HL=null,HP=null;const _v=new T.Vector3();
function hands(F){if(HR)return;const H=F.H;HR=H('hold',[C.pw/2+.012,-.045,.004],[-.42,.30,-.86],[.90,-.30,-.02]);HL=H('hold',[-C.pw/2-.012,-.045,.004],[.42,.30,-.86],[-.90,-.30,-.02])}
function install(){const S=A.Soldier&&A.Soldier.prototype,F=A.FPK;if(!S||S.printsOn||!S.camOn||!F||!F.H)return;S.printsOn=true;hands(F);
 const wrap=(k,f)=>{const o=S[k];if(o)S[k]=f(o)},mine=p=>p===me()&&X.is(p);
 wrap('wheel',o=>function(d){if(PR.up&&mine(this))return PR.leaf(d);return o.apply(this,arguments)});
 wrap('gunCross',o=>function(){if(PR.up&&mine(this)){if(!document.body.classList.contains('camrole'))document.body.classList.add('camrole');return}return o.apply(this,arguments)});
 for(const k of['draw','drawMore'])wrap(k,o=>function(){if(!(PR.up&&mine(this)))return o.apply(this,arguments)}); // no marks over the picture
 wrap('hint',o=>function(k){if(!(PR.up&&mine(this))){const r=o.apply(this,arguments);if(mine(this)&&this.alive&&L().length&&!PR.seen&&!touch())r.push(['ok',`${k('i_pics')} to look at your pictures`]);return r}if(touch())return [];PR.seen=true;if(performance.now()-tipT>4300)return [];return [['ok',`${k('i_fire')} to turn it ${PR.back?'back to you':'round and show it'}${L().length>1?', wheel for the next':''}`]]});
 wrap('gunPose',o=>function(h,rl){const q=o.apply(this,arguments),n=h.gun;if(!mine(this)||!n.fp)return q;const now=performance.now(),dt=Math.min(.1,(now-T0)/1000);T0=now;K=clamp(K+(PR.up?dt:-dt)/.34,0,1);const st=K>.5;
  if(st!==!!n.pr){n.pr=st;for(const k in n.pt)n.pt[k].visible=!st;if(st&&!n.pm)paper(h,n);if(n.pm)n.pm.visible=st}if(!st){if(K>0){q[1]-=.5*ease(K*2);q[3]-=.5*ease(K*2)}return q}
  if(!PR.up&&!L().length)return q;
  // the camera goes down, the prints come up
  const up=ease(K*2-1),G=this.gun.hip,near=n.nr=(n.nr||0)+((PR.near?1:0)-(n.nr||0))*Math.min(1,dt*9),step=x=>Math.round(x*9)/9; // turned in steps, like the rest of the clay
  turn+=clamp((PR.back?1:0)-turn,-dt*3.2,dt*3.2);leaf*=Math.exp(-dt*11);const t=step(turn),s=Math.sin(Math.PI*t);n.pm.rotation.y=Math.PI*t;n.pm.position.set(leaf*.05,Math.abs(leaf)*.02,.004-.03*s);n.pm.rotation.z=-leaf*.22;
  n.r.pose=HR.pose;n.r.q.copy(HR.q);n.r.at.copy(HR.at);n.l.pose=HL.pose;n.l.q.copy(HL.q);n.l.at.copy(HL.at);n.r.at.x+=.014*s;n.l.at.x-=.014*s;
  const out=PR.back?t:0,lk=h.lk||1;for(const m of n.pm.mats)m.color.setScalar(.35+.6*lk);
  return [0-G[0],-.045+.02*near-.5*(1-up)+.03*out-G[1],-.40+.11*near-.07*out-G[2],-.02-.16*(1-out)-.6*(1-up),-.07,0]});
 const d0=S.dispose;S.dispose=function(){if(this===me())K=0;return d0.apply(this,arguments)}}
function paper(h,n){const g=n.pm=new T.Group(),w=C.pw,x=C.ph,geo=new T.PlaneGeometry(w,x),a=new T.MeshBasicMaterial({map:tf}),b=new T.MeshBasicMaterial({map:tb}),f=new T.Mesh(geo,a),r=new T.Mesh(geo,b);f.position.z=.0008;r.position.z=-.0008;r.rotation.y=Math.PI;g.add(f,r);f.frustumCulled=r.frustumCulled=false;g.mats=[a,b];g.visible=false;h.N.add(g)}
// ---------- phones: the same buttons, other words ----------
const touch=()=>document.body.classList.contains('touch');
function button(){const bar=document.getElementById('tbtn');if(!bar||document.getElementById('bPics'))return;const b=document.createElement('button');b.className='tb';b.id='bPics';b.textContent='PHOTOS';bar.appendChild(b);const st=document.createElement('style');st.textContent='body.prints #pfme{visibility:hidden}body.prints #prompt>div{animation:prtip 4.3s forwards}@keyframes prtip{0%,86%{opacity:1}to{opacity:0}}#bPics{display:none}body.touch.foot.camrole #bPics{display:block;width:60px;height:60px;font-size:13px;line-height:1.05;padding:0;right:116px;bottom:14px;background:rgba(74,84,48,.72)}body.camrole.camview #bPics{opacity:.4}';document.head.appendChild(st);
 document.addEventListener('touchstart',e=>{const t=e.target&&e.target.closest&&e.target.closest('button');if(!t||!X.on())return;const f=t.id==='bPics'?()=>PR.toggle():PR.up&&({bFire:PR.flip,bAmmo:()=>PR.leaf(1),bSight:()=>PR.leaf(-1),bRepair:()=>PR.toggle(false)})[t.id];if(!f)return;e.preventDefault();e.stopImmediatePropagation();f()},{capture:true,passive:false});
 setInterval(()=>{if(!X.on()||!touch())return;const k=PR.up?PR.back?'b':'u':'d';if(k===lab)return;lab=k;const s=(i,t)=>{const q=document.getElementById(i);if(q)q.textContent=t};if(PR.up){s('bFire',PR.back?'TO ME':'SHOW');s('bAmmo','NEXT');s('bSight','BACK');s('bPics','PUT AWAY')}else{X.labels(i=>document.getElementById(i));lab=k;s('bPics','PHOTOS')}},120)}
// ---------- what the others hold ----------
// who: player id (0 the host) -> {h: 0 nothing, 1 looking, 2 showing; n: picture number; C: Map number -> {img, d: text, k}; part: one on its way}
const who=new Map(),has=new Map();const W=id=>{let w=who.get(id);if(!w)who.set(id,w={h:0,n:0,C:new Map(),part:null,m:null});return w};
const putIn=(w,n,o)=>{w.C.delete(n);w.C.set(n,o);while(w.C.size>C.keep){const k=w.C.keys().next().value;const q=w.C.get(k);if(q.img&&q.img.close)q.img.close();w.C.delete(k)}};
function gone(w){if(w.m){if(w.m.parent)w.m.parent.remove(w.m);w.m.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}});w.m=null}}
function clear(){for(const w of who.values()){gone(w);if(w.s)pics(w,w.s,0)}who.clear();has.clear();out.length=0;lastH='';sent.length=0;PR.up=PR.back=false;flips=0;if(typeof document!=='undefined'&&document.body)document.body.classList.remove('prints');K=0;drawn=null}
// one message of a picture; true when the message is fine. done(n, text) when the last part is in
function part(w,m,done){if(!Number.isInteger(m.n)||m.n<1||m.n>999||!Number.isInteger(m.i)||!Number.isInteger(m.k)||m.k<1||m.k>9||m.i<0||m.i>=m.k||typeof m.d!=='string'||m.d.length>C.part||!/^[A-Za-z0-9+/=]+$/.test(m.d))return false;
 if(m.i===0)w.part={n:m.n,k:m.k,a:[]};const q=w.part;if(!q||q.n!==m.n||q.k!==m.k||q.a.length!==m.i)return true;q.a.push(m.d);if(q.a.length<q.k)return true;w.part=null;const s=q.a.join('');if(s.length>C.MAXB*1.4||!s.startsWith('/9j/'))return false;done(q.n,s);return true}
// only a small JPEG is ever shown; anything else stays a grey print
async function decode(o){try{const b=atob(o.d),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);const im=await createImageBitmap(new Blob([u],{type:'image/jpeg'}));if(im.width>640||im.height>640){im.close();return}const c=canvas(C.w,C.h);c.getContext('2d').drawImage(im,0,0,C.w,C.h);im.close();o.img=c}catch(e){}}
const got=(w,n,s)=>{const o={img:null,d:s};putIn(w,n,o);decode(o)};
const state=(w,m)=>{if(![0,1,2].includes(m.h)||!Number.isInteger(m.n)||m.n<0||m.n>999)return false;w.h=m.h;w.n=m.n;if(w.h)run();return true};
// sending, a part at a time, so that the match itself never waits for a picture. to: a peer of the host, or null for a friend's line to the host
const out=[];let tm=0;const pump=()=>{tm=0;const N=net();if(!N){out.length=0;return}const seen=new Set();for(let i=0;i<out.length;i++){const q=out[i];if(seen.has(q.to))continue;seen.add(q.to);if(q.to&&(q.to.dead||!q.to.ready)){out.splice(i--,1);continue}N.picPut(q.to,q.o());out.splice(i--,1)}if(out.length)tm=setTimeout(pump,C.gap)};
const queue=(to,o)=>{if(out.length>400)return;out.push({to,o});if(!tm)tm=setTimeout(pump,0)};
const send=(to,id,n,s)=>{const k=Math.ceil(s.length/C.part);for(let i=0;i<k;i++){const m={t:'pic',n,i,k,d:s.slice(i*C.part,(i+1)*C.part)};if(id!==null)m.id=id;queue(to,()=>m)}};
// the host: everyone gets the state; the picture itself only who does not have it yet
function spread(id){const N=net(),w=W(id);for(const p of N.peers){if(!p.ready||p.id===id)continue;let h=has.get(p);if(!h)has.set(p,h=new Map());const L=h.get(id)||h.set(id,[]).get(id),o=w.C.get(w.n);const m={t:'pic',id,h:w.h,n:w.n},v=w.h+':'+w.n;if(L.v!==v){L.v=v;queue(p,()=>m)}if(w.h&&o&&!L.includes(w.n)){L.push(w.n);if(L.length>C.keep-2)L.shift();send(p,id,w.n,o.d)}}}
// somebody who joins later sees what is being held right now
if(typeof document!=='undefined'&&!A.HEADLESS)setInterval(()=>{const N=net();if(!N||N.mode!=='host'||!N.peers.some(p=>p.ready&&!has.has(p)))return;if(PR.up&&!lastH)push();let any=false;for(const [id,w]of who)if(w.h){any=true;spread(id)}if(!any)for(const p of N.peers)if(p.ready&&!has.has(p))has.set(p,new Map())},500);
let lastH='',pushing=0;const sent=[];
// your own prints: what you hold, and the picture if the others lack it
async function push(){const N=net();if(!N)return;if(N.mode==='host'&&!N.peers.some(p=>p.ready)){lastH='';return}const p=PR.up&&L()[PR.at],h=p?PR.back?2:1:0,n=p?p.no:0,key=h+':'+n,my=++pushing,host=N.mode==='host';
 // first how you hold it, then the picture itself
 if(key!==lastH){lastH=key;if(host){const w=W(0);w.h=h;w.n=n;spread(0)}else{const m={t:'pic',h,n};queue(null,()=>m)}}
 if(!p||sent.includes(n))return;if(h===1)await new Promise(r=>setTimeout(r,350));if(my!==pushing)return;const s=await small(p);if(!s||my!==pushing||!net())return;sent.push(n);if(sent.length>C.keep-2)sent.shift();if(host){putIn(W(0),n,{img:null,d:s});spread(0)}else send(null,null,n,s)}
// net.js: a longer message than usual is let in only for this
PR.fits=d=>d.length<=C.part+120&&d.startsWith('{"t":"pic",');
// from a friend, on the host. false: a broken message
PR.asked=(p,m)=>{const t=performance.now()/1000;p.pcB=Math.min(90000,(p.pcB===undefined?90000:p.pcB)+(t-(p.pcT||t))*24000);p.pcT=t;const c=60+(typeof m.d==='string'?m.d.length:0);if(p.pcB<c)return true;p.pcB-=c;const w=W(p.id);if(!p.man||!X.is(p.man))return true;if(m.d!==undefined)return part(w,m,(n,s)=>{got(w,n,s);spread(p.id)});if(!state(w,m))return false;spread(p.id);return true};
// from the host, on a friend's computer
PR.told=m=>{if(!Number.isInteger(m.id)||m.id<0||m.id>200||m.id===A.NET.id)return;const w=W(m.id);if(m.d!==undefined)part(w,m,(n,s)=>got(w,n,s));else state(w,m)};
// the print in front of another player: towards him while he looks, towards you when he shows it
const fig=id=>{const N=net();if(!N)return null;if(N.mode==='host'){const p=N.peers.find(p=>p.id===id);return p&&p.man&&p.g&&p.g.of===p.man?p.g:null}const g=N.gh&&N.gh.get(id);return g?g.g:null};
function mesh(){const g=new T.Group(),c=canvas(512,361),t=tex(c),geo=new T.PlaneGeometry(C.ow,C.oh),f=new T.Mesh(geo,new T.MeshBasicMaterial({map:t})),b=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xd9cfb6}));f.position.z=.002;b.position.z=-.002;b.rotation.y=Math.PI;g.add(f,b);g.c=c;g.t=t;g.f=f;g.b=b;g.n=-1;g.k=0;g.rotation.order='YXZ';return g}
// what he does with his prints: 0 nothing, 1 looking, 2 showing. Kevin, 01-02: a huge smile while he shows one (A.grin, made by art direction, when it is there)
const pics=(w,s,h)=>{if(w.s&&w.s!==s){const o=w.s;w.s=null;pics(w,o,0)}w.s=s;if((s.pics||0)===h)return;const a=s.pics===2,b=h===2;s.pics=h;if(a!==b&&A.grin)A.grin(s,b)};
let going=false;const run=()=>{if(!going){going=true;requestAnimationFrame(tick)}};
function tick(){let any=false;const night=A.night&&A.night();for(const [id,w]of who){const g=w.h&&A.scene?fig(id):null,s=g&&g.of,ok=!!(g&&s&&X.is(s)&&g.alive!==false&&s.alive&&!s.car&&!s._car&&g.stance!==2);if(s||w.s)pics(w,s||w.s,ok?w.h:0);if(w.h)any=true;if(!ok){if(w.m)gone(w);continue}
  if(!w.m){w.m=mesh();w.m.k=w.h===2?1:0}const m=w.m;if(m.parent!==A.scene)A.scene.add(m);const o=w.C.get(w.n),key=w.n+(o&&o.img?'+':'-');if(m.n!==key){m.n=key;front(m.c,o&&o.img);m.t.needsUpdate=true}
  m.k+=clamp((w.h===2?1:0)-m.k,-.07,.07);const k=Math.round(m.k*8)/8,lo=g.stance===1,d=.50+.12*k,y=(lo?.92:1.36)-.02*k;m.position.set(g.x+Math.sin(g.yaw)*d,g.y+y,g.z+Math.cos(g.yaw)*d);m.rotation.set(-.35*(1-k),g.yaw+Math.PI*(1-k),0);const l=night?.38:.95;m.f.material.color.setScalar(l);m.b.material.color.setHex(0xd9cfb6).multiplyScalar(l)}
 if(any)requestAnimationFrame(tick);else{going=false;for(const [id,w]of who){gone(w);const g=fig(id);if(g&&g.of)pics(w,g.of,0)}}}
PR._={who,out,has,sent,fig};
// with the prints out, the camera hangs at his side: nothing in his hands but paper
function late(){const R=A.REALGUNS,O=window.OUTGUNS,D=window.CLAYM;if(R&&O&&D&&D.m&&R.of&&!R.prints){R.prints=1;const u=new ArrayBuffer(3*6+6+3+2),s=btoa(String.fromCharCode(...new Uint8Array(u)));D.m.og_cam_none_0=D.m.og_cam_none_1=[3,1,s];O.g.cam_none={m:[1.1,.3],l:[-.02,.16]};const o=R.of;R.of=s=>s.of&&s.of.pics?'cam_none':o(s)}button()}
if(typeof document!=='undefined'&&!A.HEADLESS){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',late);else late()}
if(A.loadFoot){const l0=A.loadFoot;A.loadFoot=function(){const r=l0.apply(this,arguments);return r&&r.then?r.then(v=>{install();return v}):(install(),r)}}
install();
})(window.AH=window.AH||{});
