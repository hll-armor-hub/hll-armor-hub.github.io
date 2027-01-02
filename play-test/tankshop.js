// The tank customize screen, after the one in our Unreal version: the tank fills the screen, every paint is a square to tap, gear is switched on and off,
// and one button puts on what tanks really wore in this battle (camos.js). Takes the place of custom.js's own menu; the saved looks stay the same.
// Load after custom.js and camos.js, before heli-paint.js and skins.js (they add their doors to it).
(function(){
const A=window.AH;if(!A||!A.custom||A.HEADLESS||typeof document==='undefined')return;const T=window.THREE,CU=A.custom;
const ARMY={US:'United States',UK:'Britain',SOV:'Soviet Union',GER:'Germany',JPN:'Japan',VUS:'US, Vietnam',AUS:'Australia',NVA:'North Vietnam'};
const GEAR={net:'Camo net',foliage:'Branches',sandbags:'Sandbags',logs:'Logs',links:'Spare track links',cans:'Jerry cans',stow:'Packs and crates',tarp:'Tarps and rolls'};
const CSS=`.ts-root{position:absolute;inset:0;overflow:hidden;color:#efe6cb;font:15px/1.25 'Archivo Narrow','Arial Narrow',sans-serif;user-select:none;-webkit-user-select:none;background:linear-gradient(#77746a 0,#a39a85 46%,#6b6350 47%,#3b3629 100%)}
.ts-root canvas.ts-cv{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;background:#000;filter:sepia(.16) saturate(.86)}/* black behind: the tank's paint leaves the canvas see-through, and anything lighter would shine through it */
.ts-root .cz-top{position:absolute;left:0;right:0;top:0;z-index:2;gap:6px;padding:6px max(8px,env(safe-area-inset-right)) 6px max(8px,env(safe-area-inset-left));background:rgba(18,17,12,.78);border:0;flex-wrap:nowrap}
.ts-root .cz-btn,.ts-root select{min-height:40px;font-size:15px}.ts-root .ts-gap{flex:1}
.ts-root select{background:#2c2a1f;color:#efe6cb;border:1px solid #6a6243;border-radius:3px;padding:0 6px;font-family:inherit;min-width:0;flex:0 1 auto;max-width:240px}
.ts-panel{position:absolute;right:0;top:52px;bottom:0;width:min(47vw,430px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:rgba(18,17,12,.78);padding:10px max(12px,env(safe-area-inset-right)) 14px 12px;box-sizing:border-box}
.ts-fit{display:block;width:100%;text-align:left;background:#3a3522;color:#efe6cb;border:1px solid #8c7c4a;border-radius:3px;padding:8px 12px;font:inherit;cursor:pointer;min-height:54px}
.ts-fit b{display:block;font-size:17px;color:#ffe9ad}.ts-fit i{font-style:normal;font-size:13px;color:#cdc3a2}.ts-fit.on{background:#5b5028;border-color:#f0d88c}
.ts-h{margin:12px 0 5px;font-size:13px;color:#cdc3a2}.ts-name{margin:12px 0 0;font-size:17px;font-weight:700;color:#ffe9ad;min-height:21px}.ts-name small{font-weight:400;font-size:13px;color:#cdc3a2;margin-left:8px}
.ts-sq{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:5px}
.ts-c{position:relative;height:46px;padding:0;border:2px solid rgba(0,0,0,.6);border-radius:3px;background-size:cover;cursor:pointer}.ts-c:hover,.ts-c:focus-visible{border-color:#efe6cb;outline:0}.ts-c.on{border-color:#ffe08a;box-shadow:0 0 0 2px #ffe08a}
.ts-two{display:grid;grid-template-columns:1fr 1fr;gap:5px}.ts-k{display:flex;align-items:center;gap:8px;min-height:44px;text-align:left;background:rgba(255,255,255,.06);border:1px solid transparent;border-radius:3px;color:#cdc3a2;font:inherit;padding:0 9px;cursor:pointer}
.ts-k b{flex:0 0 16px;height:16px;border:1px solid #a8996a;border-radius:2px}.ts-k.on{color:#fff6dc;border-color:#8c7c4a}.ts-k.on b{background:#ffe08a}
.ts-f{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:44px;margin-top:8px;background:none;border:0;border-top:1px solid rgba(255,255,255,.16);color:#efe6cb;font:inherit;text-align:left;cursor:pointer;padding:0 2px}
.ts-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}.ts-row>span{flex:0 0 100%;font-size:13px;color:#cdc3a2}.ts-row input[type=range]{flex:1;height:32px;accent-color:#e0c070}.ts-row .cz-num{min-height:40px;box-sizing:border-box;font-size:16px}
.ts-edge{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 30% 50%,transparent 52%,rgba(20,15,6,.5))}#custom:has(.ts-root) .vign,#custom:has(.ts-root) .grain{display:none}
.ts-hint{position:absolute;left:10px;bottom:10px;font-size:13px;color:#efe6cb;background:rgba(0,0,0,.6);border-radius:3px;padding:3px 8px;pointer-events:none}
.ts-root.cz-live{left:auto;right:0;width:min(47vw,430px);min-width:300px;background:none;border:0}.ts-root.cz-live .ts-panel{width:100%}.ts-root.cz-live .cz-title{flex:1;overflow:hidden;text-overflow:ellipsis}
body.painting [class^=co-],body.painting #entr{visibility:hidden}
@media (max-width:900px){.ts-root:not(.cz-live) .cz-title{display:none}.ts-root .cz-btn{padding:5px 8px}}
@media (orientation:portrait){.ts-root:not(.cz-live) .ts-panel{top:auto;left:0;width:100%;height:56%}.ts-root:not(.cz-live) .cz-title{display:none}}`;
const el=(tag,cls,txt,par)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(par)par.appendChild(e);return e};
// a square shows the paint itself: a piece of hull side 4 m wide, worked out by the scheme, not a drawing of it
const PIC={},hash=(a,b)=>{const q=Math.sin(a*12.9898+b*78.233)*43758.5453;return q-Math.floor(q)};
function pic(id){if(PIC[id])return PIC[id];const n=30,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),m=g.createImageData(n,n),sc=CU.schemes[id],x={cov:.75,wear:.1,seed:7945,rnd:Math.random,dot:.5,hd:1};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){x.dot=hash(i>>1,j>>1);const q=sc.fn([1.4,3.2-j/n*3,i/n*4-2],[1,0,0],x),o=(j*n+i)*4;for(let k=0;k<3;k++)m.data[o+k]=Math.min(255,q[k]*255*1.12);m.data[o+3]=255}
 g.putImageData(m,0,0);return PIC[id]='url('+c.toDataURL()+')'}
CU.menu=function(rootEl,opt){opt=opt||{};if(!rootEl)return{close(){}};CU.css();if(!document.getElementById('ts-css')){const st=el('style',null,CSS);st.id='ts-css';document.head.appendChild(st)}
 rootEl.innerHTML='';const V=window.VEH||{},live=!!opt.live,R=el('div','cz-root ts-root'+(live?' cz-live':''),null,rootEl),keys=Object.keys(V).filter(k=>V[k].dim&&(!live||k===opt.veh)),side=CU.side;
 let cur=opt.veh&&V[opt.veh]?opt.veh:keys.find(k=>side(k)===opt.team)||keys[0],closed=false,need=true,hover='',ready=false;const drafts={},open={};
 const W=()=>drafts[cur]||(drafts[cur]=CU.get(cur)),was=JSON.stringify(W());
 const top=el('div','cz-top',null,R);el('div','cz-title',live?V[cur].name:'Customize',top);let army,veh;
 if(!live){army=el('select',null,null,top);army.setAttribute('aria-label','Army');for(const a in ARMY)if(keys.some(k=>side(k)===a))el('option',null,ARMY[a],army).value=a;
  veh=el('select',null,null,top);veh.setAttribute('aria-label','Tank');army.onchange=()=>{cur=keys.find(k=>side(k)===army.value);show(1)};veh.onchange=()=>{cur=veh.value;show(1)};el('div','ts-gap',null,top)}
 const bBack=el('button','cz-btn cz-keep',live?'Undo':'Back',top),bDone=el('button','cz-btn cz-pri cz-keep','Done',top);
 const cv=live?null:el('canvas','ts-cv');if(cv){R.insertBefore(cv,top);el('div','ts-edge',null,R);el('div','ts-hint','Drag to turn',R)}
 const P=el('div','ts-panel',null,R);
 const dirty=()=>{need=true;if(live&&ready)opt.live(cur,W())};
 // from the first change of one's own the look no longer follows the battle
 const edit=f=>{const s=W();delete s.fit;s.auto=0;f(s);dirty();show()};
 const fold=(id,txt,fill)=>{const b=el('button','ts-f',txt,P);el('span',null,open[id]?'−':'+',b);b.setAttribute('aria-expanded',!!open[id]);b.onclick=()=>{open[id]=!open[id];show()};if(open[id])fill()};
 const nameEl=()=>P.querySelector('.ts-name'),label=id=>{const n=nameEl(),sc=CU.schemes[id];if(n){n.textContent=sc.name;el('small',null,sc.sub,n)}};
 function squares(ids){const s=W(),g=el('div','ts-sq',null,P);for(const id of ids){const b=el('button','ts-c'+(s.scheme===id?' on':''),null,g),sc=CU.schemes[id];b.style.backgroundImage=pic(id);b.title=sc.name;b.dataset.id=id;b.setAttribute('aria-label',sc.name);b.setAttribute('aria-pressed',s.scheme===id);
   b.onpointerenter=e=>{if(e.pointerType==='mouse')label(id)};b.onpointerleave=()=>label(W().scheme);b.onclick=()=>edit(s=>{s.scheme=id})}}
 const pick=(txt,list,on,f)=>{const r=el('div','ts-row',null,P);el('span',null,txt,r);for(const[id,t]of list){const b=el('button','cz-btn'+(on===id?' cz-on':''),t,r);b.onclick=()=>edit(s=>f(s,id))}return r};
 const slide=(txt,val,f)=>{const r=el('div','ts-row',null,P);el('span',null,txt,r);const i=el('input',null,null,r);i.type='range';i.min=0;i.max=1;i.step=.01;i.value=val;i.setAttribute('aria-label',txt);i.oninput=()=>{const s=W();delete s.fit;s.auto=0;f(s,+i.value);dirty()};i.onchange=()=>show()};
 function show(fresh){const s=W(),me=side(cur),SC=CU.schemes,sc=SC[s.scheme],H=A.camoHere(cur),at=fresh?0:P.scrollTop,foc=document.activeElement&&document.activeElement.dataset.id;P.innerHTML='';
  if(!live){army.value=me;veh.innerHTML='';for(const k of keys)if(side(k)===me)el('option',null,V[k].name,veh).value=k;veh.value=cur}
  const f=el('button','ts-fit'+(s.fit?' on':''),null,P);el('b',null,H.here?'Used in this battle':'What fits this battle',f);el('i',null,H.text+(s.fit?'. Tap for another one.':''),f);f.onclick=()=>{const n=s.fit?s.fit%60+1:1;drafts[cur]=CU.look(cur,{fit:n,cs:s.cs});dirty();show()};
  el('div','ts-name',null,P);label(s.scheme);
  const mine=Object.keys(SC).filter(i=>SC[i].team===me),here=H.paints.filter(i=>SC[i]),rest=mine.filter(i=>!here.includes(i));
  el('div','ts-h',H.here?'Seen in this battle':'Fits this battle',P);squares(here);if(rest.length){el('div','ts-h','More from this army',P);squares(rest)}
  if(sc.team!==me)open.all=true;fold('all','Paints of other armies',()=>{for(const a in ARMY){const l=Object.keys(SC).filter(i=>SC[i].team===a);if(a===me||!l.length)continue;el('div','ts-h',ARMY[a],P);squares(l)}});
  const has=A.SH2&&A.SH2.gearOf&&A.SH2.gearOf(cur),list=CU.decos.map(d=>d[0]).filter(k=>!has||has[k]);
  if(list.length){el('div','ts-h','Gear',P);const g=el('div','ts-two',null,P);for(const k of list){const b=el('button','ts-k'+(s.deco[k]?' on':''),null,g);el('b',null,null,b);el('span',null,k==='net'&&has&&sc.winter?'White sheets':GEAR[k]||k,b);b.setAttribute('aria-pressed',!!s.deco[k]);b.onclick=()=>edit(s=>{if(s.deco[k])delete s.deco[k];else s.deco[k]=1})}
   if(Object.keys(s.deco).length){const b=el('button','ts-k','Take all gear off',g);b.onclick=()=>edit(s=>{s.deco={}})}}
  fold('mark','Markings and numbers',()=>{const nat=me==='GER'?[['none','None'],['cross','Cross']]:me==='US'||me==='VUS'?[['none','None'],['star','White star'],['circle','Star in circle']].concat(me==='VUS'?[['starb','Black star']]:[]):me==='UK'?[['none','None'],['star','White star'],['flash','White and red flash']]:null;
   if(nat)pick('National mark',nat,s.mark,(s,v)=>{s.mark=v;if(v==='star'&&me==='UK')s.sign=''});
   if(me==='UK')pick('Squadron sign',[['','None'],['tri','Triangle'],['sq','Square'],['cir','Circle']],s.sign||'',(s,v)=>{s.sign=v;if(v&&s.mark==='star')s.mark='none'});
   if(s.sign)pick('Sign color',[['red','Red'],['yellow','Yellow'],['blue','Blue'],['white','White']],s.signCol,(s,v)=>{s.signCol=v});
   const r=el('div','ts-row',null,P);el('span',null,'Turret number',r);const i=el('input','cz-num',null,r);i.inputMode='numeric';i.maxLength=3;i.placeholder='none';i.value=s.num;i.setAttribute('aria-label','Turret number');i.onkeydown=e=>e.stopPropagation();i.oninput=()=>{i.value=i.value.replace(/[^0-9]/g,'').slice(0,3);const s=W();delete s.fit;s.auto=0;s.num=i.value;dirty()};
   for(const[v,t]of[['white','White'],['black','Black'],['red','Red'],['yellow','Yellow']]){const b=el('button','cz-btn'+(s.numCol===v?' cz-on':''),t,r);b.onclick=()=>edit(s=>{s.numCol=v})}});
  fold('wear','Dirt and pattern',()=>{slide('Dirt and wear',s.wear,(s,v)=>{s.wear=v});if(!sc.flat){slide(sc.winter?'How much white is left':'How much pattern',s.cov,(s,v)=>{s.cov=v});const r=el('div','ts-row',null,P),b=el('button','cz-btn','Move the pattern',r);b.onclick=()=>edit(s=>{s.seed=1+(Math.random()*9998|0)})}
   if(V[cur].cshade)pick('Gun barrel, painted to look short from far away',[[1,'Short look'],[0,'Plain']],s.cs,(s,v)=>{s.cs=v})});
  P.scrollTop=at;if(foc){const b=P.querySelector('.ts-c[data-id="'+foc+'"]');if(b)b.focus()}if(fresh)need=true}
 // arrow keys go to the nearest square that way, and put it on
 P.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],b=e.target.closest&&e.target.closest('.ts-c');if(!d||!b)return;e.preventDefault();e.stopPropagation();const p=b.getBoundingClientRect();let best=1e9,to=null;
  for(const c of P.querySelectorAll('.ts-c')){if(c===b)continue;const q=c.getBoundingClientRect(),x=q.left-p.left,y=q.top-p.top,al=x*d[0]+y*d[1],as=Math.abs(x*d[1]-y*d[0]);if(al>1&&al+as*3<best){best=al+as*3;to=c}}if(to){to.focus();to.click()}});
 // the tank itself
 let rn=null,scene,cam,tank=null,raf=0,ang=.75,tilt=.3,zoom=1,drag=null,last=0,ground,shade,hadGear=null;
 if(cv){try{rn=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false});rn.setPixelRatio(Math.min(window.devicePixelRatio||1,2));scene=new T.Scene();scene.background=new T.Color(0x6f6a5b);scene.add(new T.HemisphereLight(0xd8dee2,0x5b5a48,.95));const dl=new T.DirectionalLight(0xffe9c8,.8);dl.position.set(-.5,1,.6);scene.add(dl);
   ground=new T.Mesh(new T.CircleGeometry(60,40).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x6b6350}));scene.add(ground);{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,10,32,32,32);q.addColorStop(0,'rgba(0,0,0,.72)');q.addColorStop(.55,'rgba(0,0,0,.5)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64);shade=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,fog:false}));shade.position.y=.02;scene.add(shade)}scene.fog=new T.Fog(0x6f6a5b,16,46);cam=new T.PerspectiveCamera(30,1,.3,120)}catch(e){rn=null}}
 function build(){need=false;if(!rn)return;const v=V[cur];if(!tank||tank.k!==cur){if(tank)scene.remove(tank.g);tank=A.buildTank(cur,v);tank.k=cur;scene.add(tank.g);shade.scale.set(v.dim.W*1.5,1,v.dim.L*1.35)}CU.applyLook(tank.g,cur,W(),{tu:tank.tu,gp:tank.gp});
  const sc=CU.schemes[W().scheme],c=sc.winter?0x7c7f7d:sc.desert?0x76603d:0x4c4536;ground.material.color.setHex(c)}
 function frame(t){if(closed||!rn)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,last?(t-last)/1000:0);last=t;if(need)build();
  const g=A.SH2&&A.SH2.gearOf&&A.SH2.gearOf(cur);if(g&&g!==hadGear){hadGear=g;show()}
  const w=R.clientWidth||300,h=R.clientHeight||200,pr=rn.getPixelRatio(),tall=h>w,px=tall?0:P.offsetWidth,py=tall?P.offsetHeight:0;if(cv.width!==Math.floor(w*pr)||cv.height!==Math.floor(h*pr)){rn.setSize(w,h,false);cam.aspect=w/h}
  if(!drag)ang+=dt*.2;const v=V[cur],L=v.dim.L+(v.gunL||0)*.5,tf=Math.tan(15*Math.PI/180),d=Math.max(L*.62/(tf*(w/h)*(1-px/w)),v.dim.H*1.25/(tf*(1-py/h)))*zoom,y=v.dim.H*.5;
  cam.fov=30;cam.position.set(Math.sin(ang)*d*Math.cos(tilt),y+d*Math.sin(tilt),Math.cos(ang)*d*Math.cos(tilt));cam.setViewOffset(w,h,px/2,py/2-(tall?0:22),w,h);cam.lookAt(0,y,0);scene.fog.near=d*1.5;scene.fog.far=d*1.5+40;rn.render(scene,cam)}
 if(cv){cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,a:ang,t:tilt};try{cv.setPointerCapture(e.pointerId)}catch(_){}});cv.addEventListener('pointermove',e=>{if(drag){ang=drag.a-(e.clientX-drag.x)*.01;tilt=Math.max(.04,Math.min(1.2,drag.t+(e.clientY-drag.y)*.006))}});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{drag=null});cv.addEventListener('wheel',e=>{zoom=Math.max(.5,Math.min(1.7,zoom*(e.deltaY<0?.9:1.1)))},{passive:true})}
 function close(){if(closed)return;closed=true;cancelAnimationFrame(raf);if(rn){try{rn.dispose();rn.forceContextLoss&&rn.forceContextLoss()}catch(e){}rn=null}rootEl.innerHTML='';if(opt.onClose)opt.onClose()}
 const save=()=>{for(const k in drafts)CU.set(k,drafts[k]);close()};
 if(live){bBack.onclick=()=>{drafts[cur]=JSON.parse(was);dirty();show()};bDone.onclick=close}else{bBack.onclick=close;bDone.onclick=save}
 show(1);ready=true;if(rn)raf=requestAnimationFrame(frame);
 return{close,save,_state:()=>({cur,side:side(cur),draft:W()}),_go:(k,a,t)=>{if(k)cur=k;if(a!=null)ang=a;if(t!=null)tilt=t;show(1)},_open:o=>{Object.assign(open,o);show()}}};
})();
