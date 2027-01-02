// You are the cameraman (Kevin, 01-01: "legit just be a camera man like we already have and just take pictures the whole game").
// Class 'cam' in classes.js, gun kind 'cam' in ui.js and net.js. No weapon and no squad: the trigger is the shutter, aiming is the viewfinder, the wheel is the lens, reloading is new film.
// Computer soldiers and tanks never aim at a cameraman; shells, mines and other players still hurt. Pictures stay on this computer; only what you hold in your hands goes to friends, small (prints.js).
// Loaded after press.js and classes.js, before ui.js. press.js lends the captions, the darkroom, the viewer and the front page. All tuning in C.
(function(A){'use strict';
const T=window.THREE,D2R=Math.PI/180,clamp=A.clamp,hyp=Math.hypot,now=()=>performance.now();
const C={lens:[28,35,50,90,135,200],start:1,frame:.84,wide:.94,max:150,size:[1200,800],small:[900,600],ring:1800,event:4}; // focal lengths; the frame's height and greatest width on the screen; most pictures a match; picture size on a PC and on a phone; ms a print stays in the corner; seconds an event can still name a picture
// real cameras of the time. mag: pictures on a film or in a film pack
const KIT={speed:{name:'Speed Graphic',mag:12,gap:1.5,reload:3.6},leica:{name:'Leica III',mag:36,gap:.75,reload:3.2},fed:{name:'FED',mag:36,gap:.8,reload:3.2},nikon:{name:'Nikon F',mag:36,gap:.5,reload:2.8}};
const kitFor=(team,era,allies)=>era==='vn'?team==='US'?'nikon':'leica':team==='GER'||allies==='UK'?'leica':allies==='SOV'?'fed':'speed';
const X=A.CAM={C,KIT,kitFor,name:(team,era,allies)=>KIT[kitFor(team,era,allies)].name};
const is=X.is=p=>!!(p&&p.foot&&!p.fly&&p.gun&&p.gun.cam);
X.on=()=>is(A.player)&&!A.range;
const phone=()=>!!(typeof document!=='undefined'&&document.body.classList.contains('touch')),small=()=>phone()||A.sel&&A.sel.q==='low';
const key=a=>A.keyLabel?A.keyLabel(a):'';
// ---------- the album ----------
let L=[],n=0,roll=0,left=0,color=false,want=null,ev=[],ended=null,root=null,job=0;
Object.defineProperty(X,'album',{get:()=>L});
function reset(){for(const p of L)for(const u of[p.thumb])if(u)URL.revokeObjectURL(u);L=[];n=0;roll=0;want=null;ev=[];ended=null;job++;if(root)root.remove();root=null;lastPrint=0;if(print)print.classList.add('hide');button()}
if(A.startMatch){const s0=A.startMatch;A.startMatch=function(){reset();return s0.apply(this,arguments)}}
// ---------- what just happened, told by press.js and by the guns of tanks nearby ----------
X.note=(kind,x,y,z,o)=>{ev.push({kind,x,y,z,o:o||{},t:A.time+((o&&o.delay)||0)});if(ev.length>40)ev.splice(0,10)};
if(A.Tank&&A.Tank.prototype.fireMain){const TP=A.Tank.prototype,f0=TP.fireMain;TP.fireMain=function(){const r=f0.apply(this,arguments);if(r&&X.on()&&this.pos.distanceTo(A.player.pos)<220){const t=this;X.note('tank',t.pos.x,t.pos.y+1.5,t.pos.z,{veh:t.v&&t.v.name,at:()=>t.pos.clone().setY(t.pos.y+1.5)})}return r}}
// ---------- what is in the picture ----------
const _p=new T.Vector3(),PR={civ:100,civS:90,toss:72,cookoff:66,crash:62,napalm:60,wp:50,kill:56,kill2:54,loss:56,tank:52,trap:44,infkill:40,fire:30,vomit:24,candid:20};
function subject(cam){const e=cam.position;let b=null;
 // how much of the frame it fills and how near the middle it is; null when it is outside or behind something
 const see=(x,y,z,size,far,sky)=>{_p.set(x,y,z);const d=_p.distanceTo(e);if(d>far||d<.5)return null;_p.project(cam);if(_p.z>1||Math.abs(_p.x)>1.02||Math.abs(_p.y)>1.05)return null;if(!sky&&A.footClear&&!A.footClear(e.x,e.y,e.z,x,y,z))return null;return Math.min(1,size/(2*d*Math.tan(cam.fov*D2R/2)))*Math.max(.02,1-.75*hyp(_p.x,_p.y))};
 const put=(kind,s,o)=>{if(s>0&&(!b||s>b.s))b={kind,s,o}};
 for(const q of ev){const a=A.time-q.t;if(a<-.2||a>C.event)continue;const p=q.o.at&&q.o.at()||q,sky=!!q.o.sky,k=see(p.x,p.y,p.z,sky?60:6,sky?1e9:260,sky);if(k!==null&&k>.03)put(q.kind,(PR[q.kind]||20)+k*22-a*2,q.o)}
 for(const t of A.tanks){if(t.foot)continue;const k=see(t.pos.x,t.pos.y+1.3,t.pos.z,4,420);if(k===null||k<.02)continue;const en=t.team!==A.player.team;t.alive?put(en?'foe':'road',(en?26:14)+k*30,en?{enemy:t.v&&t.v.name}:{own:t.v&&t.v.name}):put('wreck',20+k*26,{enemy:t.v&&t.v.name})}
 let own=0,foe=0,ok=0,fk=0;for(const s of A.REALGUNS?A.REALGUNS.men():A.inf){if(!s.alive||s.ride)continue;const k=see(s.x,(s.y||0)+1.1,s.z,2,260);if(k===null||k<.05)continue;if(s.team===A.player.team){own++;ok=Math.max(ok,k)}else{foe++;fk=Math.max(fk,k)}}
 if(foe)put('foemen',18+fk*30+Math.min(8,foe*2),{});if(own)put(own>2&&ok<.45?'men':'candid',10+ok*26+Math.min(8,own*2),{});
 return b||{kind:'place',s:4,o:{}}}
const CAP={foe:['A {enemy} near {map}, closer than anyone would like.','The other side: a {enemy} on the move near {map}.'],wreck:['What is left of a {enemy} near {map}.','A {enemy}, knocked out near {map}.'],foemen:['Enemy infantry near {map}, seen from the wrong side of the lines.','The other side of the front near {map}.'],men:['Infantry on the move near {map}.','The men go forward near {map}.'],place:['{map}, {date}.','The front near {map}.','Near {map}. The quiet did not last.']};
const caption=b=>{const P=A.press&&A.press.lab;if(!P)return '';const o=CAP[b.kind]&&A.clean&&A.clean.list?A.clean.list(CAP[b.kind]):CAP[b.kind];let t='';
 // not a line he has just used
 for(let i=0;i<6;i++){t=o&&o.length?P.fill(o[Math.random()*o.length|0],b.o):P.caption(b.kind,b.o);if(!L.slice(-4).some(p=>p.cap===t))break}return t};
// ---------- the picture itself: what stands inside the frame, drawn once more in its own size ----------
function frame(W,H){const w=Math.min(W*C.wide,H*C.frame*1.5);return [w,w/1.5]}
let rt=null,pc=null;const _s=new T.Vector2();
function take(rn){const q=want;want=null;const c=A._cam,S=A.scene;if(!c||!S||!rn.readRenderTargetPixels)return;const [PW,PH]=small()?C.small:C.size;
 if(!rt||rt.width!==PW){if(rt)rt.dispose();rt=new T.WebGLRenderTarget(PW,PH,{samples:rn.capabilities.isWebGL2&&!small()?4:0});pc=pc||new T.PerspectiveCamera(40,1.5,.3,1500)}
 pc.position.copy(c.position);pc.quaternion.copy(c.quaternion);pc.far=c.far;pc.near=Math.min(.3,c.near);pc.aspect=1.5;pc.fov=2*Math.atan(Math.tan(c.fov*D2R/2)*frame(innerWidth,innerHeight)[1]/innerHeight)/D2R;pc.updateProjectionMatrix();pc.updateMatrixWorld();
 const hid=[],hide=o=>{if(o&&o.visible){o.visible=false;hid.push(o)}};for(const t of A.tanks)hide(t.marker);
 // particles are sized in pixels, and the old console look snaps corners to a grid: both follow the size of the print
 const sn=A.snap&&A.snap.value,sx=sn&&sn.x,sy=sn&&sn.y,pts=[];rn.getDrawingBufferSize(_s);for(const o of S.children)if(o.isPoints&&o.material.uniforms)for(const k of['uH','px','h']){const v=o.material.uniforms[k];if(v){pts.push([v,v.value]);v.value*=PH/_s.y}}if(sn)sn.set(PW/2,PH/2);
 const old=rn.getRenderTarget(),sh=rn.shadowMap,au=sh.autoUpdate,ac=rn.autoClear,buf=new Uint8Array(PW*PH*4);
 try{sh.autoUpdate=false;rn.autoClear=true;rn.setRenderTarget(rt);rn.clear();if(A.crowd)A.crowd.redraw(pc);rn.render(S,pc);rn.readRenderTargetPixels(rt,0,0,PW,PH,buf)}
 finally{sh.autoUpdate=au;rn.autoClear=ac;rn.setRenderTarget(old);if(sn)sn.set(sx,sy);for(const [v,a]of pts)v.value=a;if(A.crowd)A.crowd.redraw(c);for(const o of hid)o.visible=true}
 const b=subject(pc),p={film:A.era==='vn'?color?'kodachrome':'trix':'bw',frame:q.no,kind:b.kind,score:b.s,cap:caption(b),mm:q.mm,no:++n,blob:null,out:null,thumb:null};L.push(p);button();
 const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;const g=cv.getContext('2d'),im=g.createImageData(PW,PH);for(let y=0;y<PH;y++)im.data.set(buf.subarray((PH-1-y)*PW*4,(PH-y)*PW*4),y*PW*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;g.putImageData(im,0,0);
 show(cv,p.film==='kodachrome');if(X.onTake)X.onTake(p,cv);const my=job;p.ready=new Promise(ok=>cv.toBlob(b=>{if(my===job)p.blob=b;ok()},'image/jpeg',.93))}
// the print in the corner for a moment
let print=null,lastPrint=0;function show(cv,col){if(!print){print=document.createElement('canvas');print.id='camPrint';print.className='hide';print.width=216;print.height=144;document.body.appendChild(print)}print.getContext('2d').drawImage(cv,0,0,216,144);print.style.filter=col?'saturate(1.15) contrast(1.05)':'grayscale(1) contrast(1.2)';print.classList.remove('hide');lastPrint=now()}
// ---------- at the end: every picture goes through the darkroom, the best one first, for the front page ----------
const pause=()=>new Promise(r=>setTimeout(r,0)),blobOf=(c,t,q)=>new Promise(r=>c.toBlob(r,t||'image/jpeg',q||.92));
async function develop(p){const P=A.press.lab;await p.ready;if(!p.blob)return null;const bm=await createImageBitmap(p.out||p.blob);const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const g=c.getContext('2d',{willReadFrequently:!p.out});g.drawImage(bm,0,0);bm.close();if(p.out){c._crop=p.crop;return c}
 const f=P.develop(g.getImageData(0,0,c.width,c.height).data,p.film,p.frame,c.width,c.height);if(!f)return null;p.crop=f._crop;p.out=await blobOf(f);const t=document.createElement('canvas');t.width=330;t.height=Math.round(330*f.height/f.width);t.getContext('2d').drawImage(f,0,0,t.width,t.height);p.thumb=URL.createObjectURL(await blobOf(t,'image/jpeg',.85));p.blob=p.out;p.ready=null;return f}
const file=p=>`buttoned-up-${(A.press.lab.map||'match').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'match'}-${String(p.no).padStart(3,'0')}.jpg`;
const el=(t,c,x,p)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;if(p)p.appendChild(e);return e};
function build(){if(root)return root;const my=job;root=el('div','calb');const h=el('div','calh',null,root);el('div','dtag',`YOUR PICTURES · ${L.length} EXPOSURE${L.length===1?'':'S'}`,h);const all=el('button','','SAVE ALL',h),box=el('div','pthumbs',null,root),note=el('p','pnone','Developing the film…',root);all.disabled=true;
 const cell=(c,cls)=>{const b=el('button','pth'+(cls?' '+cls:''),null,box);b.title=c||'';b.appendChild(new Image()).alt='';return b};
 const order=L.slice().sort((a,b)=>b.score-a.score),best=order[0];let pb=null;if(ended)pb=cell('','paper');for(const p of L){p.cell=cell(p.cap);p.cell.onclick=async()=>{if(!p.out)return;const c=await develop(p);if(c)A.press.lab.view(c,p.cap,file(p))}}
 (async()=>{let k=0;for(const p of order){const c=await develop(p).catch(()=>null);if(my!==job)return;if(c)p.cell.firstChild.src=p.thumb;else p.cell.remove();
   if(p===best&&pb){let np=null;try{np=c&&A.press.lab.paper(ended,{canvas:c,cap:p.cap})}catch(x){}if(np){pb.firstChild.src=np.toDataURL('image/jpeg',.7);X.paper=np;pb.onclick=()=>A.press.lab.view(np,'','front-page.jpg')}else pb.remove()}
   note.textContent=`Developing the film… ${++k} of ${L.length}`;await pause()}note.remove();all.disabled=false;X.done=true})();X.done=false;
 all.onclick=async()=>{all.disabled=true;const t=all.textContent;all.textContent='PACKING…';try{const F=[];if(X.paper)F.push(['front-page.jpg',await blobOf(X.paper)]);for(const p of L){const c=await develop(p);if(c)F.push([file(p),await blobOf(A.press.lab.print(c,p.cap))]);await pause()}const z=await zip(F);X.zipped=z.size;save(z,file({no:0}).replace('-000.jpg','-pictures.zip'))}catch(x){console.warn('save all',x)}all.textContent=t;all.disabled=false};return root}
function save(b,name){const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},5000)}
// a plain zip file without packing: pictures don't get smaller
const CRC=new Uint32Array(256).map((_,i)=>{for(let k=0;k<8;k++)i=i&1?i>>>1^0xedb88320:i>>>1;return i});
async function zip(F){const P=[],D=[];let at=0;const d=new Date(),tm=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,dt=(d.getFullYear()-1980)<<9|d.getMonth()+1<<5|d.getDate(),enc=new TextEncoder();
 for(const [name,b]of F){const u=new Uint8Array(await b.arrayBuffer()),m=enc.encode(name);let c=-1;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^c>>>8;c=~c>>>0;const head=(sig,central)=>{const v=new DataView(new ArrayBuffer(central?46:30));let o=0;const w=x=>{v.setUint16(o,x,true);o+=2},l=x=>{v.setUint32(o,x,true);o+=4};l(sig);if(central)w(20);w(20);w(0x800);w(0);w(tm);w(dt);l(c);l(u.length);l(u.length);w(m.length);w(0);if(central){w(0);w(0);w(0);l(0);l(at)}return v};
  D.push(head(0x02014b50,1),m);P.push(head(0x04034b50),m,b);at+=30+m.length+u.length}
 const size=D.reduce((a,x)=>a+x.byteLength,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,F.length,true);e.setUint16(10,F.length,true);e.setUint32(12,size,true);e.setUint32(16,at,true);return new Blob([...P,...D,e],{type:'application/zip'})}
X._={zip,subject,develop,key:()=>({n,left,want})};
// press.js asks at the end of a match: your pictures come first. true when there is something to show
X.debrief=(e,box)=>{ended=e;if(!L.length)return false;box.appendChild(build());return true};
// left before the end, or back on the title page: the pictures of the last match are still there
let tb=null,sheet=null;function button(){if(typeof document==='undefined'||A.HEADLESS)return;const s=document.getElementById('tCustom');if(!s)return;if(!tb){tb=el('button','tbtn hide');tb.id='tPics';tb.innerHTML='<b>YOUR PICTURES</b><small></small>';s.before(tb);tb.onclick=()=>{if(!sheet){sheet=el('div','hide',null,document.body);sheet.id='camSheet';el('button','','BACK',sheet).onclick=()=>sheet.classList.add('hide')}sheet.appendChild(build());sheet.classList.remove('hide')}}tb.classList.toggle('hide',!L.length);tb.querySelector('small').textContent=`${L.length} from your last match`}
// ---------- the soldier with a camera ----------
const lensOf=p=>C.lens[p.lens===undefined?C.start:p.lens],lensFov=p=>{const h=frame(innerWidth,innerHeight)[1]/innerHeight;return 2*Math.atan(12/lensOf(p)/h)/D2R}; // 24 mm of film stands in the height of the frame
X.zoom=(p,d,round)=>{const m=C.lens.length,i=p.lens===undefined?C.start:p.lens,j=round?(i+d+m)%m:clamp(i+d,0,m-1);if(j!==i){p.lens=j;X.lens=j;if(window.SFX)SFX.ui(0)}};
// without classes.js: no launcher, satchel, grenades or squad
X.kit=(k,g)=>g!=='cam'?k:Object.assign({},k,{none:1,name:'Cameraman'});
X.dress=p=>{if(p.gunKind!=='cam')return;p.slots=['gun'];p.satchels=p.rk=p.sqMax=0;p.nF=p.nS=0};
function install(){const S=A.Soldier&&A.Soldier.prototype;if(!S||S.camOn||!A.GUNS||!A.FPK||!A.FPK.H)return;S.camOn=true;const F=A.FPK;
 for(const k in KIT)A.GUNS['cam_'+k]=Object.assign({},A.GUNS.kar98,{key:'cam_'+k,cam:k,name:KIT[k].name,mag:KIT[k].mag,res:KIT[k].mag,gap:KIT[k].gap,reload:KIT[k].reload,bolt:0,clip:0,single:0,dmg:[0,0,0],rise:0,hipS:0,cone:0,fov:40,adsIn:.2,aimV:2.6,mob:1.06,sway:.55,kick:0,shape:'kar98'});
 {const g0=A.gunFor;A.gunFor=function(team,kind,era,allies){return kind==='cam'?A.GUNS['cam_'+kitFor(team,era,allies)]:g0.apply(this,arguments)}}
 const wrap=(k,f)=>{const o=S[k];if(o)S[k]=f(o)};
 const me=p=>p===A.player&&!p.net&&!A.HEADLESS;
 wrap('gunInit',o=>function(){if(is(this)&&X.lens!==undefined)this.lens=X.lens;return o.apply(this,arguments)});
 wrap('gunTrigger',o=>function(){if(!is(this))return o.apply(this,arguments);if(this.gRl>0)return;if(this.gMag<=0){if(window.SFX)SFX.click();return this.gunReload()}this.gQ=.3});
 wrap('gunReload',o=>function(){if(!is(this))return o.apply(this,arguments);if(this.gMag>=this.gun.mag)return;this.gRes=this.gun.res;o.apply(this,arguments)});
 wrap('gunTick',o=>function(){const r=o.apply(this,arguments);if(is(this)&&!(this.gRl>0))this.gRes=this.gun.res;return r}); // film never runs out
 wrap('gunSpread',o=>function(){return is(this)?0:o.apply(this,arguments)});
 wrap('shoot',o=>function(){if(!is(this))return o.apply(this,arguments);
  if(me(this)&&L.length+(want?1:0)>=C.max){this.say(`That was your last picture, ${C.max} is the most in one match`,'bad');return}
  const no=this.gun.mag-this.gMag+1;this.gMag--;this.gN++;this.gE=0;this.gBolt=this.gun.gap*.8;if(window.SFX&&SFX.shutter)SFX.shutter(this.eyePos(new T.Vector3()),this.gun.cam);
  if(me(this)){if(no===1){roll++;color=A.era==='vn'&&Math.random()<.4}want={no,mm:lensOf(this)};X.shut=now()}});
 wrap('fov',o=>function(){if(!is(this))return o.apply(this,arguments);const g=this.gun,f=g.fov;g.fov=lensFov(this);try{return o.apply(this,arguments)}finally{g.fov=f}});
 wrap('wheel',o=>function(d){if(!is(this))return o.apply(this,arguments);X.zoom(this,-d)});
 wrap('swap',o=>function(to){if(!is(this))return o.apply(this,arguments);if(!to)X.zoom(this,1,true)});
 wrap('nearTank',o=>function(){return is(this)?null:o.apply(this,arguments)}); // he stays on his feet; jeeps are fine
 wrap('nadeHtml',o=>function(){return is(this)?'':o.apply(this,arguments)});
 wrap('nadeDown',o=>function(){if(!is(this))return o.apply(this,arguments)});
 wrap('order',o=>function(){if(!is(this))return o.apply(this,arguments)});
 wrap('drawMore',o=>function(c,W,H,cam){if(!is(this)||this.ads<.5)return o.apply(this,arguments);const I=A.inf;A.inf=[];try{return o.apply(this,arguments)}finally{A.inf=I}}); // no marks over the men in the viewfinder
 wrap('gunCross',o=>function(c,x,y){if(!is(this))return o.apply(this,arguments);finder(this,c,x*2,y*2)});
 wrap('hint',o=>function(k){const r=o.apply(this,arguments);if(is(this)&&this.alive&&n<3&&!phone())r.push(['ok',this.ads>.5?`${k('i_fire')} to take the picture, wheel to zoom`:`hold <kbd>${key('i_aim')}</kbd> to look through the camera`]);return r});
 if(A.SEATS&&A.SEATS.pick){const p0=A.SEATS.pick;A.SEATS.pick=function(s){return is(s)?null:p0.apply(this,arguments)}}
 // the hands with the camera leave the picture once it is at your eye
 const h0=A.ps.hands;A.ps.hands=function(rn,p){if(!is(p)){if(X.seen)X.seen=false;const b=document.body.classList;if(b.contains('camrole'))b.remove('camrole','camview');return h0.apply(this,arguments)}if(want)take(rn);if(print&&lastPrint&&now()-lastPrint>C.ring){lastPrint=0;print.classList.add('hide')}if(p.ads>.8){if(p.hands)p.hands.gun.at=p.swayT;return}return h0.apply(this,arguments)};
 models(F)}
// bright frame, focal length, pictures left; at the hip only the corners of the frame
function finder(p,c,W,H){const a=clamp((p.ads-.55)/.35,0,1);if(!document.body.classList.contains('camrole'))document.body.classList.add('camrole');const [w,h]=frame(W,H),x0=(W-w)/2,y0=(H-h)/2,t=now()-(X.shut||-1e9);c.save();
 if(a>0){c.fillStyle=`rgba(4,4,3,${.9*a})`;c.beginPath();c.rect(0,0,W,H);c.rect(x0,y0,w,h);c.fill('evenodd')}
 if(t<90){c.fillStyle='#000';c.fillRect(x0,y0,w,h)}
 const l=w*.05,ln=(X,Y,i,j)=>{c.beginPath();c.moveTo(X+i*l,Y);c.lineTo(X,Y);c.lineTo(X,Y+j*l);c.stroke()};c.strokeStyle=`rgba(255,244,205,${.45+.45*a})`;c.lineWidth=2;for(const [X,Y,i,j]of[[x0+6,y0+6,1,1],[x0+w-6,y0+6,-1,1],[x0+6,y0+h-6,1,-1],[x0+w-6,y0+h-6,-1,-1]])ln(X,Y,i,j);
 if(a>0){c.globalAlpha=a;c.lineWidth=1.5;c.strokeStyle='rgba(255,244,205,.55)';const r=Math.max(9,h*.022);c.strokeRect(W/2-r*1.3,H/2-r,r*2.6,r*2);c.font=`${Math.round(clamp(h*.036,15,24))}px VT323,monospace`;c.fillStyle='#fff4cd';c.textBaseline='alphabetic';c.textAlign='left';const Y=y0+h*.11;c.shadowColor='#000';c.shadowBlur=4;c.fillText(`${lensOf(p)} mm   ${p.gRl>0?'new film…':p.gMag+' left'}`,x0+20,Y)}
 const v=a>.5;if(v!==X.seen){X.seen=v;document.body.classList.toggle('camview',v)}
 c.restore()}
// the line in the corner of the screen, the touch buttons and the key guide (ui.js)
X.hud=p=>`<b class="on">${p.gun.name}</b> ${p.gRl>0?'NEW FILM…':p.gMag+' LEFT'}<br>${lensOf(p)} mm${A.era==='vn'&&roll?color?', color film':', black and white':''}<br><b>Pictures</b> ${L.length}`;
X.labels=$=>{if(X.on()){$('bFire').textContent='PICTURE';$('bSight').textContent='VIEW';$('bAmmo').textContent='ZOOM'}};
X.key=a=>X.on()?{i_fire:'Take a picture',i_aim:'Viewfinder (hold)',i_reload:'New film',i_use:'Drive / get out'}[a]:null;
X.noKey=a=>X.on()&&/^(i_rl|i_sat|i_roof|i_order|i_fmode|i_bipod|i_zero|i_gun|i_nade|i_smk)$/.test(a);
// ---------- what you hold: the same clay as the guns, drawn in code from the real cameras' sizes ----------
function models(F){const {Part,H}=F;
 const body={
  speed(b){b.use('black',5).bar(.045,-.045,-.085,.085,.098,0,7,.004);b.use('leather',5).bar(.047,-.047,-.07,.07,.0985,0,8,.002);b.use('grey',1).bar(.046,-.046,.085,.092,.07,0,6,.002);
   b.use('black',5);for(let i=0;i<7;i++){const s=.064-i*.0045;b.bar(-.045-i*.011,-.054-i*.011,-s,s,s,0,7,.002)}b.use('grey',1).bar(-.118,-.126,-.046,.05,.046,0,6,.002);b.bar(-.04,-.15,-.078,-.07,.05,0,6,.002);
   b.use('bright',1).rod(0,0,[[-.12,.029],[-.15,.029],[-.153,.024]],22);b.use('black',5).rod(0,0,[[-.15,.021],[-.1545,.021]],20);
   b.use('grey',1).bar(.03,.022,.092,.128,.022,.02,6,.001);b.use('bright',1).wire([[-.045,.05,-.122],[-.045,.118,-.122],[.045,.118,-.122],[.045,.05,-.122]],.0016,6);
   // the flash: a battery tube with black ends and a polished dish. From behind you see the dish's metal back, its rolled rim and the socket of the bulb
   b.use('grey',1).loft([[.0165,.185,-.085,.017,2,-.122],[-.0165,.185,-.085,.017,2,-.122]],20,.002);b.use('black',5);for(const [y,h]of[[-.10,.022],[.168,.034],[.02,.006],[.075,.006]])b.loft([[.0182,y+h,y,.0187,2,-.122],[-.0182,y+h,y,.0187,2,-.122]],20,.002);b.bar(.008,-.014,.20,.235,.008,-.122,4,.001);
   b.rod(-.122,.238,[[.014,.011],[-.004,.0125],[-.016,.0125]],16);b.use('grey',1).rod(-.122,.238,[[-.012,.013],[-.016,.024],[-.022,.037],[-.031,.050],[-.042,.0585]],28);b.use('bright',1).rod(-.122,.238,[[-.041,.0605],[-.046,.0615],[-.048,.060]],28);b.use('white',1).rod(-.122,.238,[[-.047,.056],[-.0485,.055]],26)},
  leica(b,c){b.use('black',5).loft([[.016,.027,-.033,.066,5],[-.016,.027,-.033,.066,5]],26,.003);b.use(c||'bright',1).loft([[.0155,.037,.026,.0655,5],[-.0155,.037,.026,.0655,5]],26,.002);b.loft([[.014,.047,.036,.034,5,-.006],[-.014,.047,.036,.034,5,-.006]],20,.002);b.loft([[.016,-.031,-.036,.0655,5],[-.016,-.031,-.036,.0655,5]],26,.001);
   const knob=(x,r,y)=>b.add(...disc(x,.036,.0,r,y));b.use('bright',1);knob(.052,.0095,.047);knob(-.052,.0095,.049);knob(.034,.0055,.043);b.use('black',5).bar(.0165,.0145,.0385,.0445,.005,-.012,4,.0006);b.bar(.0165,.0145,.0385,.0445,.005,.004,4,.0006);
   b.use('bright',1).rod(.006,-.003,[[-.014,.025],[-.021,.025],[-.022,.018],[-.044,.0175],[-.045,.021],[-.053,.021]],24);b.use('black',5).rod(.006,-.003,[[-.052,.0145],[-.0542,.0145]],20)},
  nikon(b){b.use('black',5).loft([[.019,.03,-.045,.073,6],[-.019,.03,-.045,.073,6]],26,.003);b.use('bright',1).loft([[.0185,.043,.028,.0725,6],[-.0185,.043,.028,.0725,6]],26,.002);b.loft([[.0185,-.043,-.049,.0725,6],[-.0185,-.043,-.049,.0725,6]],26,.001);b.loft([[.022,.073,.04,.019,5],[.0,.082,.04,.022,4],[-.024,.07,.04,.02,4]],20,.002);b.use('black',5).bar(.0235,.0215,.047,.066,.0105,0,5,.001);
   const knob=(x,r,y)=>b.add(...disc(x,.042,0,r,y));b.use('bright',1);knob(.05,.011,.051);knob(-.053,.0105,.052);knob(.031,.007,.05);b.bar(.012,.006,.047,.051,.016,.062,5,.001);
   b.use('black',5).rod(0,-.004,[[-.018,.031],[-.03,.031],[-.031,.029],[-.06,.029],[-.061,.027],[-.066,.027]],26);b.use('bright',1).rod(0,-.004,[[-.035,.0316],[-.041,.0316]],26);b.use('black',5).rod(0,-.004,[[-.065,.019],[-.0668,.019]],20)}};
 body.fed=b=>body.leica(b,'grey');
 const SH={speed:{hip:[.25,-.43,-.78],sight:[.02,.11,.03,.06],R:[[.105,-.02,.02],[-.28,.12,-.95],[.96,.10,-.25]],L:[[-.05,-.095,-.01],[.45,.2,-.87],[-.1,-.98,-.18]]},leica:{hip:[.005,-.135,-.31],sight:[.004,.042,.016,.05],R:[[.072,-.012,.014],[-.5,.22,-.84],[.84,.38,-.38]],L:[[-.062,-.03,.004],[.52,.3,-.8],[-.72,-.66,.2]]}};SH.fed=SH.leica;SH.nikon={...SH.leica,hip:[.005,-.15,-.33],sight:[0,.057,.022,.05],L:[[-.05,-.052,-.02],[.52,.3,-.8],[-.5,-.84,.2]]};
 for(const k in KIT){const s=SH[k];A.GUNS['cam_'+k].hipAt=s.hip;F.GUN['cam_'+k]={fit:'cam_'+k,hip:s.hip,lean:[.03,.02,0],sight:s.sight,muz:[0,0,-.06],flash:.0001,noShell:1,kick:[.002,.004],val:['seen'],
  make(){const b=new Part();body[k](b);return {body:b}},R:H('grip',...s.R),L:H('hold',...s.L),pose(){},
  // the thumb winds the film on: the camera dips and turns a little
  cycle(){return {g:[[0,0,0,0,0,0,0],[.35,.004,-.008,.006,.10,-.05,-.05],[.6,-.002,-.005,.004,.07,.04,.03],[1,0,0,0,0,0,0]],ev:[]}},
  reload(){return {g:[[0,0,0,0,0,0,0],[.18,-.01,-.03,.03,.45,.05,.55],[.5,.0,-.05,.04,.55,.1,.9],[.8,-.01,-.03,.03,.4,.05,.5],[1,0,0,0,0,0,0]],ev:[[.06,'rattle:1.3:.3'],[.22,'cover:1.5:.5'],[.5,'clipin:1.5:.5'],[.78,'cover:1.8:.5'],[.92,'click:1.3:.8']]}}}}}
function disc(x,y0,z,r,y1){const P=[],I=[],n=16;for(const [y,q]of[[y0,r],[y1-.0008,r],[y1,r*.9]])for(let i=0;i<n;i++){const a=i/n*6.28319;P.push([x+Math.cos(a)*q,y,z+Math.sin(a)*q])}P.push([x,y1,z]);for(let k=0;k<2;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j;I.push(a,a+n,b,b,a+n,b+n)}for(let i=0;i<n;i++)I.push(2*n+i,3*n,2*n+(i+1)%n);return [P,I]}
// what the others see in his hands (realguns.js and clay.js draw it): a few blocks between his two hands
function outside(){const O=window.OUTGUNS,D=window.CLAYM;if(O&&D&&D.m){const near=(r,g,b)=>{let k=0,m=1e9;O.pal.forEach((c,i)=>{const d=hyp((c>>16&255)-r,(c>>8&255)-g,(c&255)-b);if(d<m){m=d;k=i}});return k},BK=near(28,28,32),ME=near(150,150,150),WH=near(215,210,195);
 const B={speed:[[.09,.092,.05,.13,1.10,.14,BK],[.05,.05,.045,.13,1.10,.23,BK],[.032,.032,.02,.13,1.10,.285,ME],[.016,.12,.016,.245,1.14,.14,ME],[.05,.05,.014,.245,1.285,.175,WH]],leica:[[.072,.032,.02,.14,1.10,.16,BK],[.07,.01,.02,.14,1.138,.16,ME],[.024,.024,.028,.14,1.10,.205,ME]]};B.fed=B.leica;B.nikon=[[.078,.042,.022,.14,1.10,.16,BK],[.076,.01,.022,.14,1.148,.16,ME],[.022,.016,.022,.14,1.17,.16,BK],[.032,.032,.034,.14,1.096,.215,BK]];
 const FC=[[1,5,7,3],[4,0,2,6],[2,3,7,6],[4,5,1,0],[4,6,7,5],[0,1,3,2]];
 for(const k in B){const L=B[k],v=L.length*8,f=L.length*12,u=new ArrayBuffer(v*6+f*6+v+f),w=new DataView(u);let p=0,q=v*6,sh=v*6+f*6;
  L.forEach(([a,b,c,x,y,z,col],n)=>{for(let i=0;i<8;i++){for(const g of[x+(i&1?a:-a),y+(i&2?b:-b),z+(i&4?-c:c)]){w.setInt16(p,Math.round(g*16000),true);p+=2}w.setUint8(sh+n*8+i,178)}FC.forEach(([a,b,c,d],s)=>{for(const i of[a,b,c,a,c,d]){w.setUint16(q,n*8+i,true);q+=2}w.setUint8(sh+v+n*12+s*2,col);w.setUint8(sh+v+n*12+s*2+1,col)})});
  const s=btoa(String.fromCharCode(...new Uint8Array(u))),m=[v,f,s];D.m['og_cam_'+k+'_0']=m;D.m['og_cam_'+k+'_1']=m;O.g['cam_'+k]={m:[1.1,.3],l:[-.01,.14]}}}}
// outguns.js and claymesh.js come after this file
if(window.OUTGUNS)outside();else if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',outside);
// ---------- loading ----------
if(A.loadFoot){const l0=A.loadFoot;A.loadFoot=function(){const r=l0.apply(this,arguments);return r&&r.then?r.then(v=>{install();return v}):(install(),r)}}
install();
if(typeof document!=='undefined'&&!A.HEADLESS){const s=document.createElement('style');s.textContent=`body.camrole #bNade,body.camrole #bSmk{display:none!important}body.camview #guide,body.camview #pfst,body.camview #pf,body.camview #pfme{opacity:0}#camPrint{position:fixed;left:max(18px,env(safe-area-inset-left));top:22%;width:clamp(104px,14vw,190px);aspect-ratio:3/2;border:6px solid #ece5d2;transform:rotate(-3deg);box-shadow:0 4px 14px rgba(0,0,0,.6);z-index:3;pointer-events:none}#camPrint.hide{display:none}
.calh{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.calh button,#camSheet>button{min-height:44px;min-width:110px;padding:0 16px;border:0;border-radius:3px;background:#454b2c;color:#f4edd6;font-weight:700;letter-spacing:.06em;cursor:pointer}.calb .pthumbs{max-height:46vh;overflow:auto;padding:6px 4px}
#camSheet{position:fixed;inset:0;z-index:30;background:#171610;color:#e9e3d4;padding:18px;overflow:auto}#camSheet.hide{display:none}#camSheet>button{margin-bottom:12px}#camSheet .pthumbs{max-height:none}#camSheet .dtag{color:#e9e3d4}`;document.head.appendChild(s);button()}
})(window.AH=window.AH||{});
