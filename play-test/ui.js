// Renderer, camera, controls (keyboard/mouse + touch), HUD, sights, maps, menus.
(function(A){
const T=THREE,D2R=Math.PI/180;
const $=id=>document.getElementById(id);
const Q={low:{scale:0.62,far:1050,inf:10,fx:340,cr:30},med:{scale:0.78,far:1050,inf:16,fx:340,cr:45},high:{scale:1,far:1050,inf:22,fx:340,cr:60}};
let renderer,scene,camera,hud,hctx,mapCv,mctx,miniCv,nctx,tacImg=null;
const ZOOMS=[1,2,3.5];let zi=0;let quality='med',running=false,last=0,look={yaw:0,pitch:0},lv={yaw:0,pitch:0},sight=false,zoom=1,bigMap=false,mapMark=null;
// binoculars: commander's 6x view from the cupola, looked around on its own (bl), turret stays where it was; marks: enemy tanks you marked, until A.time
let binos=false,binoPrev=null;const bl={yaw:0,pitch:0},marks=new Map(),taps={};const BFOV=2*Math.atan(Math.tan(35*Math.PI/180)/6)*180/Math.PI;
const keys={};let mouseDown=false,locked=false,touch=A.CTRL.touch;
const sel={map:'carentan',team:'US',veh:'m4',q:'med',look:'puppet',ps:'light',era:'ww2',stopmo:true};
const autoQ=()=>A.Q.auto();sel.q=autoQ();sel.sens=1;sel.helper=true;
// qSet: the player picked the quality. Older saves don't say, and PCs with a touchscreen got Low by mistake: what was the default then counts as not picked
try{const s=JSON.parse(localStorage.getItem('ahtank')||'{}')||{};if(s.qSet===undefined)s.qSet=!!s.q&&s.q!==(A.CTRL.hasTouch?'low':'med');if(!s.qSet)delete s.q;if(s.lookV!==1){s.look='puppet';s.stopmo=false;s.lookV=1}Object.assign(sel,s)}catch(e){}
// ---------- volume mixer ----------
const VOLS=[['master','Master',1],['crew','Your crew',1],['radio','Tank radio',1],['vc','Voice chat',1],['inf','Infantry voices',0.9],['guns','Guns and explosions',0.8],['engine','Engines and tracks',0.8],['amb','Weather and distant battle',0.8],['mus','Menu music',0.7],['hmus','Helicopter music',0.7]];
if(sel.vol&&!sel.infUp&&sel.vol.inf===0.8)delete sel.vol.inf;sel.infUp=1;if(sel.vol&&!sel.radUp&&sel.vol.radio===0.8)delete sel.vol.radio;sel.radUp=1; // the old default, saved before it went up
if(sel.vol&&sel.vol.mus!==undefined&&sel.vol.hmus===undefined)sel.vol.hmus=sel.vol.mus; // one slider became two: both start where the old one stood
sel.vol=Object.assign(Object.fromEntries(VOLS.map(v=>[v[0],v[2]])),sel.vol);SFX.setMix(sel.vol);
A.voiceVol=k=>Math.max(0,Math.min(1,sel.vol[k]*sel.vol.master));
{const dT={};A.voiceDuck=(u,who,level)=>{const off=()=>{clearTimeout(dT[who]);SFX.duck(who,null)};u.onstart=()=>{SFX.duck(who,u.volume>0?level:null);clearTimeout(dT[who]);dT[who]=setTimeout(off,6000)};u.onend=u.onerror=off}}
// ---------- key mapping ---------- two slots per action, a key code or Mouse0/1/2...
const ACTS=[['fwd','Drive forward',['KeyW','ArrowUp']],['back','Reverse',['KeyS','ArrowDown']],['left','Turn left',['KeyA','ArrowLeft']],['right','Turn right',['KeyD','ArrowRight']],['fire','Fire',['Mouse0','Space']],['mg','Machine gun (hold)',['Mouse2','KeyG']],
 ['sight','Gun sight on/off',['ShiftLeft','']],['zoom','Zoom',['KeyZ','']],['look','Look around (hold)',['KeyC','']],['binos','Binoculars',['KeyB']],['ap','Load round 1 (AP)',['Digit1']],['he','Load round 2 (HE)',['Digit2']],['wp','Load round 3 (WP, rockets, HEAT, APDS, HVAP)',['Digit3']],['r4','Load round 4, in tanks that carry four',['Digit4']],['repair','Repair',['KeyH']],['ext','Extinguisher',['KeyE']],['smoke','Smoke',['KeyV']],
 ['map','Map',['KeyM','Tab']],['inside','Inside view',['KeyI']],['hatch','Commander: out of the hatch / back in',['KeyQ']],['roof','Commander: take the roof machine gun / let go (the second key where 4 is a round)',['Digit4','Digit5']],['leave','Climb out of the tank (second key in an SPA)',['KeyF','KeyJ']],['light','Patton searchlight: off / white / infrared',['KeyL']],['nv','Night vision on/off (Vietnam)',['KeyN']],['mils','SPA mils on/off',['KeyX']],['up','SPA mils up',['KeyR','PageUp']],['down','SPA mils down',['KeyF','PageDown']],['replay','Kill replay',['KeyP']],['range','Range: change tanks',['KeyT']],['rangeReset','Range: new target',['KeyN']],['gunship','Vietnam: call the AC-130 / leave it',['KeyY']],['paint','Customize your tank',['KeyK','']],['full','Full screen on/off',['Enter','']],['cfg','Sound and controls',['KeyO']],['chat','Text chat, in matches with friends',['KeyT','Slash']],['vc','Voice chat: hold to talk, in matches with friends',['Backquote','']]];
// on foot: a group of its own, so these keys may also do something else in a tank. No Ctrl by default: Ctrl+W closes the browser tab
const FACTS=[['i_fire','Fire, set the satchel',['Mouse0','']],['i_aim','Aim (hold)',['Mouse2','']],['i_sprint','Sprint (hold)',['ShiftLeft','']],['i_breath','In a sniper scope: hold your breath (hold)',['ShiftLeft','']],['i_crouch','Crouch, slide while sprinting',['KeyC','']],['i_jump','Jump',['Space','']],['i_reload','Reload',['KeyR','']],['i_gun','Rifle or machine gun',['Digit1','']],['i_rl','Rocket launcher',['Digit2','']],['i_sat','Satchel',['Digit3','']],['i_use','Drive a jeep, climb into a tank, get out, take the satchel back',['KeyF','KeyE']],['i_zero','Set the sight to a distance (hold and turn the wheel)',['KeyZ','']],['i_roof','Climb to the machine gun on a tank / get down',['Digit4','']],['i_fmode','Fire mode: automatic or single shot',['KeyX','']],['i_order','Squad: hold here or follow',['KeyG','']],['i_bipod','Machine gun: set up the bipod, pick it up',['KeyZ','']],['i_look','In a jeep: look around (hold)',['KeyC','']],['i_medic','Call a medic',['KeyH','']]].concat(A.footKeys||[]);
const HACTS=[['a_up','Throttle up',['KeyW','']],['a_dn','Throttle down',['KeyS','']],['a_yl','Turn the nose left',['KeyA','']],['a_yr','Turn the nose right',['KeyD','']],['a_pd','Nose down (or mouse)',['ArrowUp','']],['a_pu','Nose up (or mouse)',['ArrowDown','']],['a_rl','Lean left (or mouse)',['ArrowLeft','']],['a_rr','Lean right (or mouse)',['ArrowRight','']],['a_fire','Rockets',['Mouse0','']],['a_mg','Miniguns (hold)',['Mouse2','Space']],['a_gl','Cobra: 40 mm grenades (hold)',['KeyX','']],['a_look','Look around, aim the nose turret (hold)',['KeyC','']],['a_lvl','Level out and hover (hold)',['ShiftLeft','']],['a_view','Seat or outside view',['KeyV','']],['a_use','Get out, once landed',['KeyF','KeyE']]];
const ALLACTS=ACTS.concat(FACTS,HACTS),SHARED={fwd:1,back:1,left:1,right:1,range:1,rangeReset:1,cfg:1,map:1,nv:1,paint:1,full:1,chat:1,vc:1},clash=(a,b)=>{const g=grpOf(a),h=grpOf(b);if(a==='roof'&&b==='r4'||a==='r4'&&b==='roof')return false;if(a==='leave'&&b==='down'||a==='down'&&b==='leave')return false;if(a==='i_look'&&b==='i_crouch'||a==='i_crouch'&&b==='i_look')return false;if(a==='i_breath'&&b==='i_sprint'||a==='i_sprint'&&b==='i_breath')return false;if(a==='i_zero'&&b==='i_bipod'||a==='i_bipod'&&b==='i_zero')return false;return g===h||(g===2?HSH.includes(b):h===2?HSH.includes(a):!!(SHARED[a]||SHARED[b]))},grpOf=a=>a.startsWith('i_')?1:a.startsWith('a_')?2:0,HSH=['map','nv','cfg','paint','full','chat','vc'];
const binds={};function resetBinds(){for(const a of ALLACTS)binds[a[0]]=a[2].slice()}resetBinds();for(const a in sel.keys||{})if(binds[a]&&Array.isArray(sel.keys[a]))binds[a]=sel.keys[a].slice(0,2);
// 12-29: right click went from the gun sight to the machine gun. Saved keys move along only where both actions still stand on their old defaults
if(!sel.aimKeys){sel.aimKeys=1;const k=sel.keys;if(k&&String(k.mg)==='KeyG,Mouse1'&&String(k.sight)==='ShiftLeft,Mouse2'){k.mg=['Mouse2','KeyG'];k.sight=['ShiftLeft',''];binds.mg=k.mg.slice();binds.sight=k.sight.slice();try{localStorage.setItem('ahtank',JSON.stringify(sel))}catch(e){}}}
// keys saved before "look around" existed: C was the second zoom key; anything else the player put on C stays there
if(sel.keys&&!sel.keys.look){binds.zoom=binds.zoom.map(c=>c==='KeyC'?'':c);for(const k in binds)if(k!=='look'&&clash(k,'look')&&binds[k].includes('KeyC'))binds.look=['','']}
if(sel.keys&&!sel.keys.i_look)for(const k in binds)if(k!=='i_look'&&clash(k,'i_look')&&binds[k].includes('KeyC'))binds.i_look=['',''];
if(sel.keys&&!sel.keys.i_breath)for(const k in binds)if(k!=='i_breath'&&clash(k,'i_breath')&&binds[k].includes('ShiftLeft'))binds.i_breath=binds.i_sprint.slice(); // Shift does something else for this player: then the sprint key
if(sel.keys&&!sel.keys.i_zero)for(const k in binds)if(k!=='i_zero'&&clash(k,'i_zero')&&binds[k].includes('KeyZ'))binds.i_zero=['',''];
if(sel.keys&&!sel.keys.i_fmode)for(const k in binds)if(k!=='i_fmode'&&clash(k,'i_fmode')&&binds[k].includes('KeyX'))binds.i_fmode=['',''];
if(sel.keys&&!sel.keys.leave)for(const k in binds)if(k!=='leave'&&clash(k,'leave'))binds.leave=binds.leave.map(c=>c&&binds[k].includes(c)?'':c); // a key the player already uses keeps its job
if(sel.keys&&!sel.keys.vc)for(const k in binds)if(k!=='vc'&&clash(k,'vc'))binds.vc=binds.vc.map(c=>c&&binds[k].includes(c)?'':c); // the same
if(sel.keys&&!sel.keys.chat)for(const k in binds)if(k!=='chat'&&k!=='range'&&clash(k,'chat'))binds.chat=binds.chat.map(c=>c&&binds[k].includes(c)?'':c); // the same
if(sel.keys&&!sel.keys.paint)for(const k in binds)if(k!=='paint'&&clash(k,'paint')&&binds[k].includes('KeyK'))binds.paint=['','']; // a player who put something else on K keeps it
for(const q of['roof','i_roof'])if(sel.keys&&!sel.keys[q])for(const k in binds)if(k!==q&&clash(k,q)&&binds[k].includes('Digit4'))binds[q]=['','']; // the same for 4
if(sel.keys&&!sel.keys.r4){const used=(q,c)=>Object.keys(binds).some(k=>k!==q&&clash(k,q)&&binds[k].includes(c));if(used('r4','Digit4'))binds.r4=[used('r4','Digit5')?'':'Digit5',''];if(!sel.keys.roof&&!binds.roof[0])binds.roof=['','Digit5'];
 if(used('roof','Digit5'))binds.roof=binds.roof.map(c=>c==='Digit5'?'':c);else if(binds.roof.includes('Digit4')&&!binds.roof.includes('Digit5')&&binds.roof.some(c=>!c))binds.roof=['Digit4','Digit5']} // keys saved before round 4 existed
const codeOf=e=>e.code==='ShiftRight'?'ShiftLeft':e.code,bound=(a,c)=>binds[a].indexOf(c)>=0,held=a=>binds[a].some(c=>c&&keys[c]);
const keyName=c=>!c?'–':({Backquote:'` (left of 1)',Mouse0:'Left click',Mouse1:'Middle click',Mouse2:'Right click',Mouse3:'Mouse 4',Mouse4:'Mouse 5',ShiftLeft:'Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt'})[c]||c.replace(/^Key|^Digit/,'').replace(/^Arrow/,'Arrow ').replace(/([a-z])([A-Z])/g,'$1 $2');
let capture=null,cfgOpen=false;A.keyBound=(a,c)=>!!c&&bound(a,c);A.voiceKey=()=>{const c=binds.vc[0]||binds.vc[1];return c?keyName(c):''};A.capturing=()=>!!capture;A.chatKey=()=>{const c=binds.chat[0]||binds.chat[1];return c?keyName(c):''};A.menuOpen=()=>!!capture||cfgOpen||!!A.rangeOpen;
// Firefox lets the mouse go when Esc comes up again, and every browser does while Esc is held: a menu that closes on Esc takes the mouse only after the key is up, or the menu would open again
let escT=0,escWant=false;const escHeld=()=>escT>0&&performance.now()-escT<1000,escGrab=()=>{if(!escWant||escHeld())return;escWant=false;if(running&&A.player.alive&&!needPointer())grab()};
addEventListener('keydown',e=>{if(e.code==='Escape')escT=performance.now()},true);addEventListener('keyup',e=>{if(e.code==='Escape'){escT=0;setTimeout(escGrab,90)}},true);setInterval(escGrab,250);
// the sound behind a menu: it stops with the match; with friends, and on the range, the battle goes on, so it only gets quieter
const menuSound=()=>SFX.hold(!running||!(cfgOpen||A.rangeOpen)?0:A.rangeOpen||A.NET&&A.NET.mode?1:2);
function setBind(c){const [a,i]=capture;capture=null;if(c!==undefined){if(c)for(const k in binds)if(clash(k,a))binds[k]=binds[k].map(x=>x===c?'':x);while(binds[a].length<2)binds[a].push('');binds[a][i]=c;sel.keys=JSON.parse(JSON.stringify(binds));save()}cfgUI()}
function cfgUI(){guide();$('vols').innerHTML=VOLS.map(([k,n])=>`<label class="vrow"><span>${n}</span><input type="range" min="0" max="1" step="0.05" value="${sel.vol[k]}" data-vol="${k}"><b>${Math.round(sel.vol[k]*100)}%</b></label>`).join('');
 $('keymap').innerHTML=ALLACTS.map(([a,n])=>`${a==='i_fire'?'<div class="row" style="grid-column:1/-1">On foot</div>':a==='a_up'?'<div class="row" style="grid-column:1/-1">Helicopter</div>':''}<div class="krow"><span>${n}</span>${[0,1].map(i=>{const on=capture&&capture[0]===a&&capture[1]===i;return `<button class="kbtn${on?' on':''}" data-act="${a}" data-slot="${i}" aria-label="${n}, key ${i+1}">${on?'Press…':keyName(binds[a][i])}</button>`}).join('')}</div>`).join('')}
function openCfg(){if(!running||RP)return;if(cfgOpen){closeCfg();return}releaseAll();halt();cfgOpen=true;$('cfgPaint').classList.remove('hide');document.body.classList.add('cfg');$('cfgQuit').classList.remove('hide');show('settings');if(document.exitPointerLock)document.exitPointerLock()}
$('cfgQuit').addEventListener('click',()=>{shutOver();A.toLobby()});
// ---------- the menu during a match: Esc, or the button by the map ----------
let pausing=false,pauseAt=0,askedOut=-1e4;if(document.exitPointerLock){const out=document.exitPointerLock;document.exitPointerLock=function(){askedOut=performance.now();return out.call(document)}}
function openPause(){if(!running||RP||paintOn||A.rangeOpen||cfgOpen)return;if(bigMap)toggleMap();releaseAll();halt();pauseAt=performance.now();cfgOpen=pausing=true;document.body.classList.add('cfg');sureUI(false);
 $('pNote').textContent=A.NET&&A.NET.mode?'Your friends play on while this is open. Your tank stands still.':'The match waits for you.';$('pPaint').querySelector('b').textContent=A.player.fly?'CUSTOMIZE HELICOPTER':A.player.foot?'CUSTOMIZE SOLDIER AND GUNS':'CUSTOMIZE TANK';$('pPaint').querySelector('small').textContent=A.player.foot&&!A.player.fly?'Uniform, face, helmet, gear and gun skins':'Camo, markings, netting and kit';show('pause');$('pResume').focus();if(document.exitPointerLock)document.exitPointerLock()}
let sure=false;const sureUI=v=>{sure=v;$('pQuit').innerHTML=v?'<b>REALLY LEAVE?</b><small>Press again to leave this match</small>':'<b>MAIN MENU</b><small>Leave this match</small>'};
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement),fsCan=()=>!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function toggleFs(){if(fsOn()){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}}else goFs()}
function goFs(){if(fsOn()||!fsCan())return;const el=document.documentElement;try{const p=el.requestFullscreen?el.requestFullscreen():el.webkitRequestFullscreen&&el.webkitRequestFullscreen();if(p&&p.then)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}
 try{navigator.keyboard.lock(['Escape']).catch(()=>{})}catch(e){}}).catch(()=>{})}catch(e){}} // Chrome, Edge, Opera: Esc then opens the menu and full screen stays (holding Esc still leaves it)
function closeCfg(){if(paintOn){endPaint();return}if(pausing&&$('pause').classList.contains('hide')){capture=null;show('pause');return}pausing=false;capture=null;cfgOpen=false;if(!A.rangeOpen)grab();cfgOff();last=performance.now()}
function cfgOff(){document.body.classList.remove('cfg');$('cfgQuit').classList.add('hide');$('cfgPaint').classList.add('hide');show('')}
// with friends the match runs on behind a menu: the tank stands still and stops firing instead of keeping its last orders
function halt(){const p=A.player;if(p&&!p.foot){p.throttle=p.steer=0;p.mg=false}}
// the match ended or is being left with a menu still up
function shutOver(){pausing=false;if(paintOn)endPaint(true);if(cfgOpen){capture=null;cfgOpen=false;cfgOff()}}
// ---------- customize during a match ----------
// In your tank: a panel at the side, the camera walks round your own tank and every change is on it at once. Knocked out, on foot or in a
// helicopter: the full paint shop. One player: the match waits. With friends it runs on, and net.js sends the saved paint to everyone.
let paintOn=null;
function openPaint(){const p=A.player;if(!running||RP||paintOn||A.rangeOpen||!p||!A.custom||!A.custom.menu)return;if(bigMap)toggleMap();if(binos)toggleBinos();releaseAll();halt();
 const live=!!(p.alive&&!p.foot&&p.mesh&&VEH[p.key]&&!(A.ac130&&A.ac130.on)),r=$('custroot'),q=paintOn={live,p,ang:0,z:1,made:new Set(),inside:live&&inside};
 if(q.inside)toggleInside();capture=null;cfgOpen=true;document.body.classList.add('cfg');$('cfgQuit').classList.add('hide');$('cfgPaint').classList.add('hide');r.innerHTML='';$('custom').classList.toggle('live',live);document.body.classList.toggle('painting',live);show('custom');
 const onClose=()=>endPaint();
 if(p.fly&&p.alive&&A.HELI)q.ui=safe('heli.menu',()=>A.HELI.menu(r,{type:p.gunKind,onClose}));
 else q.ui=safe('custom.menu',()=>A.custom.menu(r,{veh:live||VEH[p.key]&&VEH[p.key].dim?p.key:sel.veh,foot:p.foot&&!p.fly,onClose,live:live?(k,look)=>{q.look=look;if(!q.t)q.t=setTimeout(()=>{q.t=0;putPaint(q)},80);clearTimeout(q.s);q.s=setTimeout(()=>keepPaint(q),500)}:null}));
 if(!q.ui){endPaint();return}
 if(live){let best=-1e9;for(let i=0;i<16;i++){const a=p.yaw+0.7+i*Math.PI/8,c=camClear(p.pos.x,p.pos.y+1.2,p.pos.z,a,11,3.6),s=Math.min(1,c.d/11)-0.35*c.veg-i*0.002;if(s>best){best=s;q.ang=a}}}
 if(document.exitPointerLock)document.exitPointerLock()}
// geometries made while a slider moves are let go again, or a long session would fill the graphics memory
function putPaint(q){const p=q.p;if(!q.look||!p.mesh)return;const geo=()=>{const s=new Set();p.mesh.traverse(o=>{if(o.isMesh&&o.geometry)s.add(o.geometry)});return s},was=geo();p.kept=false;
 A.custom.applyLook(p.mesh,p.key,q.look,{tu:p.tu,gp:p.gp});if(A.shadows)p.mesh.traverse(o=>{if(o.isMesh&&o!==p.marker){o.castShadow=true;o.receiveShadow=true}});
 const on=geo();for(const g of q.made)if(!on.has(g)){g.dispose();q.made.delete(g)}for(const g of on)if(!was.has(g))q.made.add(g)}
function keepPaint(q){clearTimeout(q.s);q.s=0;if(q.look)A.custom.set(q.p.key,q.look)}
function endPaint(quiet){const q=paintOn;if(!q)return;paintOn=null;
 if(q.t){clearTimeout(q.t);putPaint(q)}if(q.look)keepPaint(q);
 if(q.ui&&q.ui.close)safe('custom.close',()=>q.ui.close());const r=$('custroot');if(r.firstChild){const b=[...r.querySelectorAll('button')].find(b=>/back/i.test(b.textContent));if(b)b.click();r.innerHTML=''} // the helicopter shop opened from the tank one
 if(q.live){camera.clearViewOffset();document.body.classList.remove('painting');$('custom').classList.remove('live');if(!quiet&&q.inside&&running&&q.p.alive&&A.player===q.p)toggleInside()}
 cfgOpen=false;cfgOff();last=performance.now();if(!quiet&&running&&A.player.alive&&!A.rangeOpen)grab()}
function paintFrame(dt){const q=paintOn,p=q.p;if(A.NET&&A.NET.mode){halt();A.step(dt);if(!running||paintOn!==q)return}if(!p.alive||A.player!==p||!p.mesh){endPaint();return}
 if(!q.drag&&!q.held)q.ang+=dt*0.22;const W=innerWidth,H=innerHeight,pw=Math.min(W*0.7,($('custroot').firstChild||{}).offsetWidth||0),free=1-pw/W,v=p.v,tf=Math.tan(22*D2R);
 const L=v.dim.L+(v.gunL||0)*0.5,rad=Math.max(L*0.95,L*0.66/(tf*(W/H)*free))*q.z,hgt=rad*0.34,x=p.pos.x,y=p.pos.y+v.dim.H*0.55,z=p.pos.z,c=camClear(x,y,z,q.ang,rad,hgt),k=Math.min(1,Math.max(4.5,c.d)/Math.hypot(rad,hgt));
 q.k=q.k===undefined?k:q.k+(k-q.k)*(1-Math.exp(-dt*6));camera.position.set(x+Math.sin(q.ang)*rad*q.k,y+hgt*q.k,z+Math.cos(q.ang)*rad*q.k);const g=A.H(camera.position.x,camera.position.z)+0.8;if(camera.position.y<g)camera.position.y=g;
 camera.fov=44;camera.setViewOffset(W,H,pw/2,0,W,H);camera.lookAt(x,y,z);camera.updateMatrixWorld();A.camPos=camera.position;A._cam=camera;p.mesh.visible=true;SFX.engineSet(0,0,0);
 if(sunL){sunL.target.position.set(x,p.pos.y,z);sunL.position.set(x-130,p.pos.y+120,z+70)}updGrass();A.cullVeg(camera,Q[quality].far);A.nv.restore();
 const hl=A.night&&A.night()&&scene.children.find(o=>o.isHemisphereLight),i0=hl&&hl.intensity;if(hl)hl.intensity=Math.max(i0,0.8);draw3(2);if(hl)hl.intensity=i0;hctx.setTransform(1,0,0,1,0,0);hctx.clearRect(0,0,hud.width,hud.height)}
{const c=$('custom');c.addEventListener('pointerdown',e=>{const q=paintOn;if(!q||!q.live||e.target.closest('.cz-root'))return;q.drag={x:e.clientX,a:q.ang};q.held=true;try{c.setPointerCapture(e.pointerId)}catch(_){}});
 c.addEventListener('pointermove',e=>{const q=paintOn;if(q&&q.drag)q.ang=q.drag.a-(e.clientX-q.drag.x)*0.01});for(const n of['pointerup','pointercancel'])c.addEventListener(n,()=>{if(paintOn)paintOn.drag=null});
 c.addEventListener('wheel',e=>{const q=paintOn;if(q&&q.live&&!e.target.closest('.cz-root'))q.z=A.clamp(q.z*(e.deltaY<0?0.9:1.1),0.55,1.6)},{passive:true})}
$('pResume').addEventListener('click',()=>closeCfg());$('pPaint').addEventListener('click',()=>{shutOver();openPaint()});$('pSet').addEventListener('click',()=>show('settings'));$('pHow').addEventListener('click',()=>show('howto'));
$('pQuit').addEventListener('click',()=>{if(!sure){sureUI(true);return}shutOver();A.toLobby()});
$('mPaint').addEventListener('click',()=>{if(!A.custom||!A.custom.menu)return;show('custom');const r=$('custroot');r.innerHTML='';safe('custom.menu',()=>A.custom.menu(r,{veh:sel.veh,foot:!!sel.foot&&sel.foot!=='huey'&&sel.foot!=='cobra',onClose:()=>show('menu')}))});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.fsb'))toggleFs()});
$('autoFs').addEventListener('click',()=>{sel.autoFs=sel.autoFs===false;fsSync();save()});
$('cfgPaint').addEventListener('click',()=>{shutOver();openPaint()});$('deadPaint').addEventListener('click',()=>openPaint());A.openPaint=openPaint;
// swallow input while a slot waits for its key (Esc cancels, Backspace clears)
addEventListener('keydown',e=>{if(capture){e.preventDefault();e.stopImmediatePropagation();const c=codeOf(e);setBind(c==='Escape'?undefined:c==='Backspace'?'':c)}else if(cfgOpen){e.stopImmediatePropagation();if(!e.repeat&&!(pausing&&performance.now()-pauseAt<250)&&(e.code==='Escape'||bound('cfg',codeOf(e))||paintOn&&bound('paint',codeOf(e)))){e.preventDefault();closeCfg()}}},true);
let ateClick=false;document.addEventListener('mousedown',e=>{ateClick=false;if(!capture)return;e.preventDefault();e.stopImmediatePropagation();ateClick=true;setBind('Mouse'+e.button)},true);
document.addEventListener('click',e=>{if(ateClick){ateClick=false;e.stopImmediatePropagation();e.preventDefault();return}},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#settings'))e.preventDefault()});
document.addEventListener('click',e=>{const b=e.target.closest('.kbtn');if(b){capture=[b.dataset.act,+b.dataset.slot];cfgUI()}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.vol;if(!k)return;sel.vol[k]=+e.target.value;e.target.parentNode.querySelector('b').textContent=Math.round(sel.vol[k]*100)+'%';SFX.setMix(sel.vol);save()});
// let go of a slider: hear that channel
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.vol;if(!k)return;SFX.resume();SFX.peek();if(k==='crew'||k==='inf'){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(k==='crew'?(A.clean.on()?'Loaded! Fire!':'Loaded! Give them hell!'):'Hey, tankers!');u.volume=A.voiceVol(k);if(sel.voice!==false)speechSynthesis.speak(u)}catch(x){}}else if(k==='guns'||k==='master')SFX.cannon(null,75,620,true)});
function save(){try{localStorage.setItem('ahtank',JSON.stringify(sel))}catch(e){}}
const ROSTERS={US:['m4','j75','j76','m5','grey','m105'],GER:['pz4','panther','tiger','luchs','puma','brumm','pz3n']};
const cost=k=>window.vehCost(k);
// ---------- eras: WWII and Vietnam. Team ids stay 'US' and 'GER' (in Vietnam 'GER' is the NVA); only the names on screen change ----------
if(sel.era!=='vn')sel.era='ww2';A.era=sel.era;
const eraOfMap=k=>{const L=window.MAP_LIST;const m=Array.isArray(L)&&L.find(x=>x.key===k);if(m&&m.era)return m.era;const M=window.MAPS&&window.MAPS[k];return M&&M.era?M.era:k==='khesanh'?'vn':'ww2'};
// maps for an era: the manifest when it's there (maps load on demand), else whatever maps.js already holds
function mapList(era){const L=window.MAP_LIST,M=window.MAPS||{};const out=[];
 if(Array.isArray(L))for(const m of L){if(m&&m.key&&(m.era||'ww2')===era&&!out.some(o=>o.key===m.key))out.push({key:m.key,name:m.name||(M[m.key]&&M[m.key].name)||m.key,winter:!!m.winter})}
 for(const k in M)if(!M[k].range&&!out.some(o=>o.key===k)&&eraOfMap(k)===era)out.push({key:k,name:M[k].name||k,winter:!!M[k].winter});
 if(!out.length&&era==='ww2')for(const [k,n] of [['carentan','Carentan'],['sme','Sainte-Mere-Eglise'],['smdm','Sainte-Marie-du-Mont'],['utah','Utah Beach']])if(M[k])out.push({key:k,name:n});
 return out}
function mapName(k){const L=window.MAP_LIST;const m=Array.isArray(L)&&L.find(x=>x.key===k);return (m&&m.name)||(window.MAPS&&window.MAPS[k]&&window.MAPS[k].name)||k}
// vehicles for an era and side: the units helper's per-era rosters when they exist, else VEH filtered by era and team
// the Allied side's nation: 'UK' (or 'SOV', the Soviet Union on the Eastern Front) on maps whose MAP_LIST entry (or map file) says allies:'UK'/'SOV', else 'US'. Team ids stay 'US'/'GER'.
function curAllies(){if(running)return A.allies||'US';const e=A.mapEntry&&A.mapEntry(sel.map),M=window.MAPS&&window.MAPS[sel.map],a=(e&&e.allies)||(M&&M.allies)||'US';if(sel.era==='vn')return a==='AUS'?'AUS':'US';return a} // vn: 'AUS' on Australian maps (anzac.js)
A.curAllies=curAllies;
// 'JPN' on maps whose enemy side is Japan (axis:'JPN'), else null
function curAxis(){return running?A.axis||null:sel.era==='vn'?null:A.axisOf(sel.map)}
A.curAxis=curAxis;
function rosterFor(era,team){const V=window.VEH||{};const R=window.ROSTERS_BY_ERA||A.ROSTERS_BY_ERA;const na=curAllies(),uk=team==='US'&&na!=='US'&&(era==='ww2'||na==='AUS');const jp=era==='ww2'&&curAxis()==='JPN';let r=R&&R[era]&&R[era][jp?(team==='US'?'PAC':'JPN'):uk?na:team];
 if(!Array.isArray(r))r=uk?Object.keys(V).filter(k=>V[k].nat===na):era==='ww2'?ROSTERS[team]:Object.keys(V).filter(k=>V[k].era===era&&V[k].team===team);
 const seen={};return r.filter(k=>{if(seen[k]||!V[k]||(V[k].era||'ww2')!==era||V[k].team!==team||era==='ww2'&&!window.vehFits(k,jp?'JPN':null))return false;seen[k]=1;return true})}
const curEra=()=>running?(A.era||sel.era):sel.era;
// display names: WWII US / Germany, Vietnam US / NVA
function sideName(t,long){const vn=curEra()==='vn';if(t==='US'&&vn&&curAllies()==='AUS')return long?'Australia':'Australian';if(t==='US')return !vn&&curAllies()==='UK'?(long?'Britain':'British'):!vn&&curAllies()==='SOV'?(long?'Soviet Union':'Soviet'):long?'United States':'US';return vn?'NVA':curAxis()==='JPN'?(long?'Japan':'Japanese'):'Germany'}
function sideForces(t){return curEra()==='vn'?(t==='US'?(curAllies()==='AUS'?'Australian forces':'US forces'):'NVA forces'):(t==='US'?(curAllies()==='UK'?'British forces':curAllies()==='SOV'?'Soviet forces':curAxis()==='JPN'?'US Marines':'US forces'):curAxis()==='JPN'?'Japanese forces':'German forces')}
A.sideName=sideName;
if(sel.map==='khesanh_night'){sel.map='khesanh';sel.wx=Object.assign({},sel.wx||{},{khesanh:'vnight'})} // Khe Sanh by night used to be a map of its own
{const ml=mapList(sel.era);if(!ml.some(m=>m.key===sel.map)&&ml.length)sel.map=ml[0].key}
const MAPNAMES=new Proxy({},{get:(o,k)=>typeof k==='string'?mapName(k):undefined}); // older code reads names from here
// settings other modules can read (callouts check A.voiceOn() before speaking)
A.sel=sel;A.voiceOn=()=>sel.voice!==false;
// one bad frame in an optional module (weather, callouts, customization) shouldn't stop the game: log it once and carry on
const modErr={};function safe(tag,f){try{return f()}catch(e){if(!modErr[tag]){modErr[tag]=1;console.error('['+tag+']',e&&e.stack||e)}}}
// ---------- screens: title, settings, how to play, customize, deployment ----------
const SCREENS=['title','settings','howto','credits','custom','soon','menu','pause'];
function show(id){for(const k of SCREENS){const el=$(k);if(el)el.classList.toggle('hide',k!==id)}if(id==='settings'||id==='menu')menu();if(id==='settings')cfgUI()}
A.showScreen=show;
// ---------- menu ----------
function eraUI(){const vn=sel.era==='vn';document.body.classList.toggle('vn',vn);for(const b of document.querySelectorAll('.erab'))b.classList.toggle('on',b.dataset.era===sel.era);
 const t=(id,v)=>{const el=$(id);if(el)el.textContent=v};t('pEra',vn?(curAllies()==='AUS'?'Long Tan · Phuoc Tuy · 1966':'Khe Sanh · Quang Tri · 1968'):curAllies()==='UK'?'Gelderland · September 1944':curAllies()==='SOV'||curAxis()==='JPN'?mapInfo(sel.map).join(' · '):'Normandy · June 1944');t('pForm',vn?'Form DA-68':'Form T-44');t('pFoot',vn?(curAllies()==='AUS'?'5 v 5 · Australia vs NVA':'5 v 5 · US vs NVA'):'5 v 5 · AI crews')}
function menu(){eraUI();
 const ml=mapList(sel.era);if(!ml.some(m=>m.key===sel.map)&&ml.length)sel.map=ml[0].key;
 {const ws=$('wxsel');if(ws){const L=(A.weather&&A.weather.forMap?A.weather.forMap(sel.map):[]).filter(o=>o[0]!=='vnight');const cur=(sel.wx||{})[sel.map]||'',vn=sel.era==='vn',nt=vn&&cur==='vnight';
  $('todrow').classList.toggle('hide',!vn);$('tods').innerHTML=[['','Day'],['night','Night']].map(([k,n])=>`<button class="chip${!!k===nt?' on':''}" data-tod="${k||'day'}" aria-pressed="${!!k===nt}">${n}</button>`).join('');ws.parentNode.classList.toggle('hide',nt);
  ws.innerHTML='<option value="">Random</option>'+L.map(([k,n])=>`<option value="${k}"${cur===k?' selected':''}>${n}</option>`).join('');if(!L.some(o=>o[0]===cur))ws.value=''}}
 if($('eras'))$('eras').innerHTML=[['ww2','WWII'],['vn','Vietnam']].map(([k,n])=>`<button class="chip${sel.era===k?' on':''}" data-era="${k}">${n}</button>`).join('');
 $('maps').innerHTML=ml.map(m=>`<button class="chip${sel.map===m.key?' on':''}" data-map="${m.key}">${m.name}</button>`).join('')||'<span class="note">No maps for this era yet</span>';
 $('teams').innerHTML=['US','GER'].map(k=>`<button class="chip${sel.team===k?' on':''}" data-team="${k}">${sideName(k,true)}</button>`).join('');
 const RO=rosterFor(sel.era,sel.team);
 if(RO.indexOf(sel.veh)<0)sel.veh=RO[0];
 if(sel.veh&&cost(sel.veh)>0)sel.veh=RO.find(k=>!cost(k))||RO[0];
 {const n=$('vnote');if(n){n.classList.toggle('hide',RO.length>0);n.textContent=RO.length?'':'The '+sideName(sel.team,true)+' tanks for this era are still being built.'}}
 $('deploy').disabled=!RO.length||!ml.length;$('deploy').style.opacity=$('deploy').disabled?'.45':'';
 if(!flyOk(sel.era,sel.team)&&isFly(sel.foot)||footKinds(sel.team).indexOf(sel.foot)<0&&!isFly(sel.foot))sel.foot=null;
 $('vehs').innerHTML=(RO.length?FOOTS.filter(q=>footKinds(sel.team).indexOf(q[0])>=0).map(([g,n,t])=>`<button class="veh inf${sel.foot===g?' on':''}" data-footgun="${g}"><b>${n}</b><span>${footGun(sel.team,g)}</span><span>${t}</span><span class="cost">Free</span></button>`).join('')+flyCards('footgun',sel.foot):'')+RO.map(k=>{const v=VEH[k],c=cost(k);return `<button class="veh${sel.veh===k&&!sel.foot?' on':''}${c?' lock':''}" data-veh="${k}" ${c?'disabled':''}><b>${v.name}</b><span>${window.vehClass(v)} · ${v.gun}</span><span>${A.ARC&&A.ARC.card(v)||A.RSTATS.card(v)||`AP ${v.pct?Math.round(75*(v.dmgK||1)):v.ap}${v.apPH?'*':''} · reload ${v.reload}s · hull ${v.hp.hull}`}</span><span class="cost">${c?window.vehClass(v)+' · '+c+' points':'Free'}</span></button>`}).join('');
 $('quals').innerHTML=A.Q.chips();
 {const L=[['puppet','Carved puppets'],['retro','Retro'],['real','Realistic']].map(([k,n])=>`<button class="chip${sel.look===k?' on':''}" data-look="${k}">${n}</button>`).join('');const K=A.ps.modes,PS=sel.look==='retro'?'<span style="flex-basis:100%;height:0"></span>'+Object.keys(K).map(k=>`<button class="chip${(K[sel.ps]?sel.ps:'light')===k?' on':''}" data-ps="${k}">${K[k].n}</button>`).join(''):'';$('looks').innerHTML=L+PS;$('slooks').innerHTML=L+PS}
 A.crowd.ui();$('squals').innerHTML=$('quals').innerHTML;for(const b of $('ctrls').children){const on=b.dataset.ctrl===A.CTRL.pref;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}$('voice').textContent=sel.voice!==false?'Voices: on':'Voices: off';$('voice').classList.toggle('on',sel.voice!==false);
 $('sens').value=sel.sens;$('sensv').textContent=sel.sens.toFixed(1)+'x';$('helper').textContent=sel.helper?'Aim helper: on':'Aim helper: off';$('helper').classList.toggle('on',sel.helper)}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='wxsel'){sel.wx=Object.assign({},sel.wx||{});if(e.target.value)sel.wx[sel.map]=e.target.value;else delete sel.wx[sel.map];save()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tod&&!running){sel.wx=Object.assign({},sel.wx||{});const c=sel.wx[sel.map];if(b.dataset.tod==='night')sel.wx[sel.map]='vnight';else if(c==='vnight')delete sel.wx[sel.map];menu();save();SFX.click&&SFX.ui(0)}
 if(b.dataset.era&&(b.dataset.era==='ww2'||b.dataset.era==='vn')&&!running){if(sel.era!==b.dataset.era){sel.era=b.dataset.era;A.era=sel.era;const ml=mapList(sel.era);if(ml.length)sel.map=ml[0].key}menu();save();SFX.click&&SFX.ui(0)}if(b.dataset.map){sel.map=b.dataset.map;menu();save();if(A.preloadMap)safe('preload',()=>A.preloadMap(sel.map))}if(b.dataset.team){sel.team=b.dataset.team;menu();save()}if(b.dataset.veh){sel.veh=b.dataset.veh;sel.foot=null;menu();save()}if(b.dataset.footgun){sel.foot=b.dataset.footgun;menu();save();A.loadFoot()}if(b.dataset.fly)redeployFoot(-1,b,b.dataset.fly);if(b.dataset.helipaint&&A.HELI){SFX.resume();show('custom');const r=$('custroot');r.innerHTML='';safe('heli.menu',()=>A.HELI.menu(r,{type:isFly(sel.foot)?sel.foot:'huey',onClose:()=>{show('menu');menu()}}))}if(b.dataset.dgun){sel.footGun=b.dataset.dgun;save();showDead()}if(b.dataset.foot)redeployFoot(+b.dataset.foot,b);if(b.dataset.ctrl){sel.ctrl=b.dataset.ctrl;A.CTRL.set(sel.ctrl);save()}if(b.dataset.q){A.Q.pick(b.dataset.q);menu();save()}if(b.dataset.look){sel.look=b.dataset.look;menu();save();if(running)safe('look',relook)}if(b.dataset.ps){sel.ps=b.dataset.ps;menu();save();if(running)safe('look',relook)}if(b.dataset.back){if(cfgOpen)closeCfg();else show('title')}
 if(b.dataset.re)redeploy(b.dataset.re);if(b.dataset.heavy){const k=bestHeavy(A.player.team);if(k)redeploy(k)}});
// one tap: spend the points and spawn in that vehicle
function redeploy(k){if(!running||A.player.alive||!VEH[k])return;const c=cost(k);if(c>A.myPoints)return;grab();A.myPoints-=c;A.nextKey=k;$('dead').classList.add('hide');if(A.player.foot){A.toTank(k);A.infCap=A.crowd.cap()}else A.respawn(A.player);sel.foot=null;onSpawn();co('newtank',{delay:2,ttl:6});SFX.ui(0)}
// ---------- on foot in a match ----------
const FOOTS=[['rifle','ON FOOT · RIFLE','rockets and a satchel against tanks'],['carbine','ON FOOT · CARBINE','light and quick, 15 rounds, weaker hits'],['smg','ON FOOT · SUBMACHINE GUN','fast fire up close, weaker hits, quick to move'],['bar','ON FOOT · AUTOMATIC RIFLE','fires bursts, 20 rounds, lighter than the machine gun'],['mg','ON FOOT · MACHINE GUN','slower, fires without a break'],['sniper','ON FOOT · SNIPER','real scope, one shot at a time'],['cam','ON FOOT · CAMERAMAN','no weapon: go where the fight is, take pictures, keep them at the end']];
const GUNNAMES={US:['M1 Garand','M1919A6'],UK:['Lee-Enfield','Bren'],SOV:['Mosin-Nagant','DP-27'],GER:['Karabiner 98k','MG 42'],JPN:['Arisaka Type 99','Type 99 LMG'],vnUS:['M16A1','M60'],vnGER:['Type 56','RPD']}; // guns.js is only loaded once you go on foot
const footKinds=team=>team==='US'&&curEra()!=='vn'&&curAllies()!=='UK'&&curAllies()!=='SOV'?['rifle','carbine','smg','bar','mg','sniper','cam']:team==='GER'&&curEra()!=='vn'&&curAxis()!=='JPN'?['rifle','smg','mg','sniper','cam']:['rifle','mg','sniper','cam'],footKind=(team,g)=>footKinds(team).indexOf(g)>=0?g:g==='bar'?'mg':'rifle';
function footGun(team,g){if(g==='cam')return A.CAM.name(team,curEra(),curAllies());if(g==='carbine')return 'M1 Carbine';if(g==='bar')return 'BAR';if(g==='smg')return team==='US'?'Thompson M1A1':'MP 40';if(g==='sniper')return curEra()==='vn'?team!=='US'?'Mosin-Nagant, 3.5x PU scope':curAllies()==='AUS'?'Lithgow Lee-Enfield, 3x scope':'M40, 3-9x scope':team!=='US'?curAxis()==='JPN'?'Type 99, 4x scope':'Karabiner 98k, 4x scope':curAllies()==='UK'?'No. 4 Mk I (T), 3x scope':curAllies()==='SOV'?'Mosin-Nagant, 3.5x PU scope':'M1903A4, 2.5x scope';const vn=curEra()==='vn';return GUNNAMES[vn?'vn'+team:team==='US'?curAllies():curAxis()==='JPN'?'JPN':'GER'][g==='mg'?1:0]}
const footCap=()=>A.crowd.cap();
// helicopters: Vietnam, US side. Models and paint are in heli-paint.js, flying in fly.js
const isFly=k=>k==='huey'||k==='cobra',flyOk=(era,team)=>!!A.HELI&&era==='vn'&&team==='US';
function flyCards(attr,on){if(!(attr==='fly'?flyOk(curEra(),A.player.team):flyOk(sel.era,sel.team)))return '';return Object.keys(A.HELI.TYPES).map(k=>{const t=A.HELI.TYPES[k];return `<button class="veh inf${on===k?' on':''}" data-${attr}="${k}"><b>FLY · ${t.name.toUpperCase()}</b><span>${t.sub}</span><span>paint: ${A.HELI.SKINS[A.HELI.get(k).skin].name}</span><span class="cost">Free</span></button>`}).join('')+(attr==='fly'?'':'<button class="veh" data-helipaint="1"><b>HELICOPTER PAINT</b><span>12 skins and a name for the nose</span><span class="cost">Free</span></button>')}
async function redeployFoot(i,b,heli){if(!running||A.player.alive)return;if(!A.footStartWith){const t=b&&b.innerHTML;if(b)b.textContent='Loading…';const ok=await A.loadFoot();if(!ok){if(b)b.textContent='Did not load, try again';return}if(b)b.innerHTML=t;if(!running||A.player.alive)return}
 if(i>=0&&!A.footHold(A.player.team,i)){showDead();flash('The enemy is on that point now','bad');return}grab();$('dead').classList.add('hide');A.infCap=footCap();sel.foot=heli||footKind(A.player.team,sel.footGun);A.toFoot(sel.foot,i);onSpawn();SFX.ui(0)}
// the block on the death screen: which gun, and where to come back
function footDead(){const P=A.M.points,tm=A.player.team,g=footKind(tm,sel.footGun),free=i=>P[i].owner===tm&&!(tm==='US'?P[i].ger:P[i].us);
 $('dFoot').innerHTML=`<div class="dfh"><b>ON FOOT</b><span class="chips">${footKinds(tm).map(k=>`<button class="chip${k===g?' on':''}" data-dgun="${k}">${k==='cam'?'Cameraman':footGun(tm,k)}</button>`).join('')}</span></div><div class="dfs"><button class="veh inf" data-foot="-1"><b>Behind the lines</b><span>140 m from the fight</span></button>${P.map((p,i)=>`<button class="veh inf${free(i)?'':' lock'}" data-foot="${i}" ${free(i)?'':'disabled'}><b>${'ABC'[i]} · ${esc(p.name)}</b><span>${p.owner!==tm?'not held by your side':free(i)?'spawn on the point':'enemy on the point'}</span></button>`).join('')}</div>${flyOk(curEra(),tm)?`<div class="dfs">${flyCards('fly','')}</div>`:''}`}
let deadSig='';const footSig=()=>A.M.points.map(p=>p.owner+(p.us>0?1:0)+(p.ger>0?1:0)).join();
A.footDeadUI=()=>{releaseAll();footAim=false;const p=A.player;setTimeout(()=>{if(running&&A.player===p&&!p.alive)showDead()},p.skipDead?0:1500)};
// your side's best heavy: Jumbo 76 / Tiger I, else any heavy on the roster
function bestHeavy(team){const RO=rosterFor(curEra(),team);const pref=team==='US'?(curAllies()==='UK'?['firefly','churchill7']:curAllies()==='SOV'?['is2','is1','kv1','kv2','kv85']:['j76','j75']):['tiger','panther','kingtiger'];const sup=RO.find(k=>VEH[k].tp&&VEH[k].tp<=A.myPoints);if(sup)return sup;for(const k of pref)if(VEH[k]&&RO.indexOf(k)>=0&&VEH[k].cls==='Heavy')return k;return RO.find(k=>VEH[k]&&VEH[k].cls==='Heavy')||null}
$('tRange').addEventListener('click',()=>{SFX.resume();start(true)});
$('deploy').addEventListener('click',()=>{if($('deploy').disabled)return;if(sel.autoFs!==false&&sel.fsBad!==navigator.userAgent)goFs();SFX.resume();start()});
$('tPlay').addEventListener('click',()=>{SFX.resume();show('menu');if(A.preloadMap)safe('preload',()=>A.preloadMap(sel.map))});$('mBack').addEventListener('click',()=>show('title'));
$('tSet').addEventListener('click',()=>show('settings'));$('tHow').addEventListener('click',()=>show('howto'));$('tCred').addEventListener('click',()=>show('credits'));
$('tCustom').addEventListener('click',()=>{if(A.custom&&A.custom.menu){show('custom');const r=$('custroot');r.innerHTML='';safe('custom.menu',()=>A.custom.menu(r,{onClose:()=>show('title')}))}else show('soon')});
$('voice').addEventListener('click',()=>{sel.voice=sel.voice===false;if(sel.voice===false)try{speechSynthesis.cancel()}catch(e){}menu();save()});
$('sens').addEventListener('input',e=>{sel.sens=+e.target.value;$('sensv').textContent=sel.sens.toFixed(1)+'x';save()});
function guide(){const on=sel.guide!==false,ft=A.player&&A.player.foot;$('guideBtn').textContent='Key guide: '+(on?'on':'off');$('guideBtn').classList.toggle('on',on);$('guide').classList.toggle('hide',!on);
 $('guide').innerHTML=(ft&&A.player.fly?[['a_up a_dn','Throttle'],['a_yl a_yr','Turn the nose'],['!Mouse','Tilt and lean'],['a_fire','Rockets'],['a_mg','Miniguns'],...(A.player.gunKind==='cobra'?[['a_gl','Grenades']]:[]),['a_look','Look / aim turret'],['a_lvl','Hover'],['a_view','View'],['a_use','Get out'],['map','Map'],['paint','Customize'],['!Esc','Menu']]:ft?[...FACTS.map(([a,n])=>[a,({i_fire:'Fire / set satchel',i_crouch:'Crouch / slide',i_gun:'Gun',i_rl:'Launcher',i_use:'Drive / climb in / out',i_roof:'Roof gun of a tank',i_order:'Squad hold / follow',i_fmode:'Single / automatic',i_zero:'Sight (hold + wheel)',i_breath:'Hold breath (in the scope)',i_look:'Look around (jeep)',...A.footKeyShort,i_bipod:'Bipod'})[a]||n]).map(([a,n])=>[a,A.CAM.key(a)||n]).filter(q=>!A.CAM.noKey(q[0])).filter(q=>q[0]==='i_bipod'?!!(A.BIPOD&&A.player.gun&&A.BIPOD.guns[A.player.gun.key]):q[0]==='i_order'||q[0]==='i_roof'?!A.range:q[0]!=='i_rl'||A.player.slots.indexOf('rocket')>=0).filter(q=>q[0]!=='i_fmode'||!!(A.FIREMODE&&A.FIREMODE.of(A.player))).filter(q=>q[0]!=='i_breath'||!!(A.player.gun&&A.player.gun.scope)).filter(q=>q[0]!=='i_zero'||!!(A.ZERO&&A.ZERO.of(A.player))),...(A.range?[['range','Change setup']]:[...(A.nvKind(A.player)&&A.night()?[['nv','Night vision']]:[]),['map','Map']]),['paint','Customize'],['!Esc','Menu']]:[['fire',A.player&&A.player.v.flame?'Flame (hold)':'Fire'],['mg','Machine gun'],['sight','Gun sight'],['zoom','Zoom'],...(A.player&&A.player.v.flame?[]:(A.player?rounds(A.player):[{n:'AP'},{n:'HE'}]).map((r,i)=>[RK[i],r.a==='RKT'?'Rockets (hold)':r.n+' shells'])),['repair','Repair'],['ext','Extinguisher'],['smoke','Smoke'],...(A.player&&A.player.v.rockets?[]:[['hatch','Hatch']]),...(A.RG.has(A.player)?[['roof','Roof gun']]:[]),...(A.range?[]:[[A.player&&A.player.v.spaTable?'!'+keyName(binds.leave.find(c=>c&&!binds.down.includes(c))):'leave','Climb out']]),['look','Look around'],...(A.hasLamp(A.player)?[['light','Searchlight']]:[]),...(A.nvKind(A.player)&&A.night()?[['nv','Night vision']]:[]),['map','Map'],['paint','Customize'],['!Esc','Menu']]).map(([a,n])=>`<b>${a[0]==='!'?a.slice(1):a.split(' ').map(keyOf).join(' ')}</b><span>${n}</span>`).join('')}
const keyOf=a=>a==='roof'?keyName(binds.roof.find(c=>c&&!roundAt(c))):keyName(binds[a][0]||binds[a][1]);
// ---------- the rounds this tank carries, in the order of their keys: AP, HE, then WP or rockets, then the second armor round of Realistic (HEAT, APDS, HVAP) ----------
const RK=['ap','he','wp','r4'];
function rounds(p){if(!p||p.foot||!p.v||p.v.flame)return [];const v=p.v,R=A.REAL&&A.REAL.alt(p)?A.REAL:null,n=R?R.altLeft(p):0,on=R&&p.ammo==='AP'&&R.useAlt(p),L=[{a:'AP',n:'AP',left:p.apLeft-n,on:p.ammo==='AP'&&!on},{a:'HE',n:'HE',left:p.heLeft,on:p.ammo==='HE'}];
 if(A.wp&&A.wp.has(v))L.push({a:'WP',n:'WP',left:A.wp.left(p),on:p.ammo==='WP'});if(v.rockets&&A.RKT)L.push({a:'RKT',n:'ROCKETS',left:A.RKT.left(p),on:p.ammo==='RKT'});if(R)L.push({a:'AP',alt:true,n:R.altName(p),left:n,on});return L}
const roundAt=c=>rounds(A.player)[RK.findIndex(k=>bound(k,c))];
A.altKey=()=>{const i=rounds(A.player).findIndex(r=>r.alt);return touch||i<0?'':keyOf(RK[i])};
let roundSig='';function roundsHud(p){const L=rounds(p),s=p.key+L.map(r=>r.n).join(),c=L.find(r=>r.on);if(s!==roundSig){roundSig=s;guide()}if(c&&$('bAmmo').textContent!==c.a&&!c.alt)$('bAmmo').textContent=c.a;else if(c&&c.alt&&$('bAmmo').textContent!==c.n)$('bAmmo').textContent=c.n;
 return L.map((r,i)=>{const k=touch?'':keyOf(RK[i]);return `<b class="${r.on?'on':''}">${k&&k!=='–'?`<small>${k}</small> `:''}${r.n} ${r.left}</b>`}).join(' ')}
function goreUI(){for(const k of['gore','blood']){const on=sel[k]!==false,b=$(k+'Btn');b.textContent=(k==='gore'?'Gore: ':'Blood: ')+(on?'on':'off');b.classList.toggle('on',on)}}
{const b=$('stopmoBtn'),f=()=>{const on=!!sel.stopmo;b.textContent='Stop-motion movement: '+(on?'on':'off');b.classList.toggle('on',on)};b.addEventListener('click',()=>{sel.stopmo=!sel.stopmo;f();save()});f();A.__smf=f}
for(const k of['gore','blood'])$(k+'Btn').addEventListener('click',()=>{sel[k]=sel[k]===false;goreUI();save()});goreUI();
function ringUI(){const on=sel.ring!==false,b=$('ringBtn');b.textContent='Tinnitus: '+(on?'on':'off');b.classList.toggle('on',on)}
$('ringBtn').addEventListener('click',()=>{sel.ring=sel.ring===false;ringUI();save()});ringUI();
function curseUI(){const on=sel.curse!==false,b=$('curseBtn');b.textContent='Cursing: '+(on?'on':'off');b.classList.toggle('on',on)}
$('curseBtn').addEventListener('click',()=>{sel.curse=sel.curse===false;curseUI();save();if(sel.curse===false){if(infStop)infStop();for(const k of['callouts','radio'])if(A[k]&&A[k].hush)A[k].hush();if(A.vo&&A.vo.hush)A.vo.hush();if(SFX.hushVoices)SFX.hushVoices();try{speechSynthesis.cancel()}catch(e){}}});curseUI();
$('guideBtn').addEventListener('click',()=>{sel.guide=sel.guide===false;guide();save()});
const flyUI=()=>{const i=!!sel.flyInv,h=sel.flyHelp!==false;$('flyInv').textContent=i?'Mouse forward: nose down':'Mouse back: nose down';$('flyInv').classList.toggle('on',i);$('flyHelp').textContent='Flight help: '+(h?'on':'off');$('flyHelp').classList.toggle('on',h)};flyUI();
$('flyInv').addEventListener('click',()=>{sel.flyInv=!sel.flyInv;flyUI();save()});$('flyHelp').addEventListener('click',()=>{sel.flyHelp=sel.flyHelp===false;flyUI();save()});
$('helper').addEventListener('click',()=>{sel.helper=!sel.helper;menu();save()});
function stopMatch(){shutOver();if(A.oobHide)A.oobHide();cutLoad();if(A.player&&A.player.foot&&!A.range)A.player.dispose();if(A.footOverlay)A.footOverlay(0);document.body.classList.remove('foot');if(A.range)A.rangeUI(false);if(A.ambience)A.ambience.dispose();if(A.weather)safe('weather.dispose',()=>A.weather.dispose());if(RP)endReplay(true);clip=null;$('rpBtn').classList.add('hide');running=false;if(A.ac130)safe('ac130',()=>A.ac130.reset());SFX.engineStop()}
$('again').addEventListener('click',()=>{stopMatch();$('end').classList.add('hide');SFX.resume();start()});
const toLobby=()=>{stopMatch();if(A.dropMatch)A.dropMatch();if(document.exitPointerLock)document.exitPointerLock();if(A.callouts)A.callouts.reset();if(A.radio)A.radio.reset();try{speechSynthesis.cancel()}catch(e){}$('end').classList.add('hide');$('dead').classList.add('hide');$('hudwrap').classList.add('hide');show('title');if(A.menuMusic)A.menuMusic(true)};
A.toLobby=toLobby;A.flash=(t,c)=>flash(t,c);A.isRunning=()=>running;A.getStats=()=>ST;A.setStats=s=>{Object.assign(ST,s)};A.uiSpawn=()=>onSpawn();A.saveSel=save;A.fxShow=v=>{for(const m of fxMeshes)m.visible=v};A.clearClip=()=>{clip=null;buf.length=0};A.grabMouse=()=>grab();A.keyLabel=a=>touch?'':keyOf(a);
$('endMenu').addEventListener('click',toLobby);$('deadMenu').addEventListener('click',toLobby);
$('cfg').addEventListener('click',()=>openPause());$('kreset').addEventListener('click',()=>{capture=null;resetBinds();delete sel.keys;save();cfgUI()});
// ---------- start ----------
// Realistic or Retro: all that differs between them, so it can also be switched in the middle of a match
let sunR=null;
function setLook(){real=sel.look!=='retro';const cr=A.LOOK.of(sel.look);A.LOOK.set(sel.look);A.LOOK.css();A.retro.value=real?0:1;A.real.value=real&&!cr?1:0;A.ps.set(sel.ps,!real)}
function lookLights(){const s=real&&A.shadows;renderer.shadowMap.enabled=s;sunR.castShadow=s;sunL=s?sunR:null;if(!s){sunR.target.position.set(0,0,0);sunR.target.updateMatrixWorld()}for(const m of A.allMats())m.needsUpdate=true}
function relook(){if(!running||!scene||!sunR)return;setLook();if(A.LOOK.at!==A.LOOK.mode){A.LOOK.at=A.LOOK.mode;resize()}lookLights();{const q=A.LOOK.light();if(A.weather&&A.weather.relight)A.weather.relight(q?q[0]:real?0.72:0.84,q?q[1]:real?0.7:0.5)}if(real&&!A.LOOK.mode&&!grass)makeGrass(quality);if(grass)grass.im.visible=real&&!A.LOOK.mode;
 if(cfgOpen&&!(A.ac130&&A.ac130.on)&&!A.nv.on){draw3();if(A.player.foot&&A.player.alive)A.ps.hands(renderer,A.player)}} // the game stands still behind the settings: show the new look right away
function buildMatch(range){if(A.menuMusic)A.menuMusic(false);if(running)stopMatch();A.footStart=!range&&sel.foot&&A.footStartWith?A.footStartWith(sel.foot):null;if(A.footOverlay)A.footOverlay(0);A.range=range?sel.range=A.rangeDefaults(sel.range):null;const mapK=range?'range':sel.map;if(!range)grab();if(!sel.qSet)sel.q=autoQ();quality=sel.q;dynScale=1;const q=Q[quality];setLook();A.shadows=A.Q.shade>0;
 $('gl').classList.add('smooth');A.infCap=range?0:A.crowd.cap();A.fxCap=q.fx;A.craterCap=q.cr;
 scene=new T.Scene();scene.background=new T.Color(0xa9b1ab);scene.fog=new T.Fog(0xa9b1ab,q.far*0.5,q.far);
 const realL=real;scene.add(new T.HemisphereLight(0xd0d8d4,0x55574a,A.LOOK.light()?A.LOOK.light()[0]:realL?0.72:0.84));const sun=new T.DirectionalLight(0xe6e8e0,A.LOOK.light()?A.LOOK.light()[1]:realL?0.7:0.5);sun.position.set(-0.4,1,0.3);scene.add(sun);
 flashL=new T.PointLight(0xffc070,0,60,2);scene.add(flashL);bubbles.length=0;
 camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,0.3,q.far+60);
 if(!renderer){renderer=new T.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.debug.checkShaderErrors=!!A.shaderCheck;A.renderer=renderer}
 renderer.shadowMap.type=T.PCFShadowMap;sunR=sun;lookLights();
 if(A.shadows){const sz=A.Q.shade,rc=A.Q.reach;sun.shadow.mapSize.set(sz,sz);const c=sun.shadow.camera;c.left=c.bottom=-rc;c.right=c.top=rc;c.near=1;c.far=400;sun.shadow.bias=-0.0008;sun.shadow.normalBias=0.4;scene.add(sun.target)}
 {const n0=scene.children.length;A.initFX(scene);fxMeshes=scene.children.slice(n0)}A.startMatch(mapK,range?A.rangeTeam():sel.team,range?sel.range.me:sel.veh,scene);A.scene=scene;if(A.sndLoad)A.sndLoad(range?'ww2':A.era);if(A.vo)safe('vo.loadFor',()=>A.vo.loadFor(A.playerTeam||(range?A.rangeTeam():sel.team),A.era,A.allies));if(real&&!A.LOOK.mode)makeGrass(quality);else grass=null;
 let wx=null;if(A.weather){safe('weather.dispose',()=>A.weather.dispose());wx=safe('weather.init',()=>A.weather.init(scene,mapK,quality,range?'overcast':(A.resumeWx||(sel.wx||{})[mapK]||undefined)))}if(A.ambience){A.ambience.dispose();A.ambience.init(scene,mapK,quality)}if(A.callouts)safe('callouts.reset',()=>A.callouts.reset());if(A.radio)safe('radio.reset',()=>A.radio.reset());safe('night.init',()=>A.initNight(scene));safe('lamp.init',()=>A.initLamp(scene));resetStats();if(A.iwo)safe('iwo.init',()=>A.iwoInit(scene,camera,quality,A.resuming));if(A.ENT)safe('entrance.init',()=>A.ENT.begin(scene));if(A.dday)safe('dday.init',()=>A.ddInit(scene,camera,quality));if(A.applyResume)A.applyResume();
 tacImg=null;mapMark=null;marks.clear();for(const k of SCREENS)$(k).classList.add('hide');$('end').classList.add('hide');$('dead').classList.add('hide');$('hudwrap').classList.remove('hide');document.body.classList.toggle('touch',touch);
 guide();resize();onSpawn();running=true;last=performance.now();if(!rafOn){rafOn=true;requestAnimationFrame(loop)}
 A.rangeUI(!!range);brief(range?'SHOOTING RANGE':mapName(sel.map).toUpperCase(),wx&&(wx.label||wx.name)||'')}
// ---------- deploy: themed loading screen while the map file loads, the match is built and the shaders compile ----------
// WWII: a typed operations order with the map sheet beside it. Vietnam: a radio operator's map under acetate with grease-pencil marks.
// No artificial delay: each step paints once, then the next starts; the screen lifts after the first two frames have rendered behind it.
const MAPINFO={iwojima:['Iwo Jima, Volcano Islands','19 February 1945'],carentan:['Carentan, Normandy','12 June 1944'],sme:['Sainte-Mère-Église','6 June 1944'],smdm:['Sainte-Marie-du-Mont','6 June 1944'],utah:['Utah Beach, Normandy','6 June 1944'],
 foy:['Foy, Belgium','January 1945'],omaha:['Omaha Beach, Normandy','6 June 1944'],hurtgen:['Hürtgen Forest, Germany','November 1944'],phl:['Purple Heart Lane, Carentan','10 June 1944'],driel:['Driel, Gelderland','September 1944'],purpleheart:['Purple Heart Lane, Carentan','10 June 1944'],
 khesanh:['Khe Sanh, Quảng Trị','February 1968'],longtan:['Long Tan · Phuoc Tuy','18 August 1966'],driel:['Driel, the Netherlands','September 1944'],elalamein:['El Alamein, Egypt','October 1942'],tobruk:['Tobruk, Libya','November 1941'],
 hue:['Huế, Thừa Thiên','February 1968'],kursk:['Kursk salient, Ponyri','July 1943'],stalingrad:['Stalingrad, the Volga','November 1942'],kharkov:['Kharkov, Ukraine','March 1943'],smolensk:['Smolensk, the Dnieper','September 1943'],dakto:['Đắk Tô, Kon Tum','November 1967'],thanhhoa:['Hàm Rồng, Thanh Hóa','April 1965']};
function mapInfo(k){if(MAPINFO[k])return MAPINFO[k];const n=mapName(k),L=window.MAP_LIST,m=Array.isArray(L)&&L.find(x=>x.key===k);if(m&&m.date)return [n,m.date];
 if(/omaha/i.test(n))return MAPINFO.omaha;if(/h[uü]rtgen/i.test(n))return MAPINFO.hurtgen;if(/purple/i.test(n))return MAPINFO.phl;if(/khe ?sanh/i.test(n))return MAPINFO.khesanh;return [n,eraOfMap(k)==='vn'?'1968':'1944']}
const STEPS={ww2:['Map sheet','Ground and villages','Crews and vehicles','Gun sights','Last checks'],vn:['Map overlay','Valley and hills','Crews and vehicles','Gun sights','Last checks']};
let LD=null,loadTok=0,ldFrames=0;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function showLoading(key){const era=eraOfMap(key)==='vn'?'vn':'ww2',vn=era==='vn',box=$('ldbox');const [place,date0]=mapInfo(key),team=sel.team,date=vn&&(A.resumeWx||(sel.wx||{})[key])==='vnight'?date0+', 0300 hours':date0;
 const call=vn?(team==='US'?(curAllies()==='AUS'?'1 ATF HQ · 6 RAR / 1 APC SQN':'TANGO SIX · 3RD TANK BN, USMC'):'ĐÀI 1 · TIỂU ĐOÀN XE TĂNG'):(team==='US'?(curAllies()==='UK'?'HQ · GUARDS ARMOURED DIVISION':curAllies()==='SOV'?'HQ · 5TH GUARDS TANK ARMY':curAxis()==='JPN'?'HQ · 5TH TANK BN, USMC':'HQ · COMBAT COMMAND B'):curAxis()==='JPN'?'戦車第二十六連隊 本部':'HQ · PANZER-ABTEILUNG');
 box.className='ld'+(vn?' vn':'');
 if(!vn)box.innerHTML=`<div class="ldcard"><div class="ldhd"><span>Operations order</span><span>${team==='US'?'SECRET':curAxis()==='JPN'?'軍事極秘':'GEHEIM'}</span></div>
  <h2 class="stencil">${esc(mapName(key))}</h2><div class="lddate">${esc(place)} · ${esc(date)}</div><div class="ldtype" id="ldtype"></div>
  <div class="ldbar"><span id="ldstep">${STEPS.ww2[0]}</span><b id="ldprog">0%</b></div><div class="ldtrack" role="progressbar" aria-label="Loading"><i id="ldfill"></i></div><div class="ldst">${team==='US'?'Copy 3 of 5':curAxis()==='JPN'?'第三号':'Ausfertigung 3'}</div></div>
  <div class="ldsheet"><i></i><canvas id="ldcv"></canvas></div>`;
 else box.innerHTML=`<div class="vnmap"><canvas id="ldcv"></canvas></div><div class="vnlog"><div class="dim">${team==='US'?'PRC-25 · NET 46.50 · SECURE':'Đài PRC-25 · tần số 46.50'}</div>
  <h2>${esc(mapName(key))}</h2><div class="dim">${esc(place)} · ${esc(date)}</div><div class="cs">${esc(call)}</div><div class="ldtype" id="ldtype"></div>
  <div class="ldbar"><span id="ldstep">${STEPS.vn[0]}</span><b id="ldprog">0%</b></div><div class="ldtrack" role="progressbar" aria-label="Loading"><i id="ldfill"></i></div></div>`;
 $('loading').classList.remove('hide');for(const k of SCREENS)$(k).classList.add('hide');
 LD={key,era,team,txt:'',shown:0,step:0,timer:null};typeLines(ordersFor(key,era,team,null));drawSheet(key,era)}
function ordersFor(key,era,team,M){const pts=M&&M.points?M.points.map(p=>Array.isArray(p)?p[0]:p.name):null;const P=pts?pts.join(', '):'A, B and C';const me=sideName(team),them=sideName(team==='US'?'GER':'US');
 if(era==='vn')return team==='US'?`Tango Six, this is Lima. ${them} armor reported in the valley. Hold ${P}. Five tracks a side. Over.`:`Đài 2, đây Đài 1. Thiết giáp Mỹ trong thung lũng. Giữ ${P}. Năm xe mỗi bên. Hết.`;
 return `1. SITUATION: ${them} armor holds the ground ahead.\n2. MISSION: ${me} tanks take and hold ${P}.\n3. FIVE TANKS A SIDE. Kills and captures earn tank points.`}
// typewriter: runs alongside the loading, never holds it up
function typeLines(t){if(!LD)return;LD.txt=t;clearInterval(LD.timer);const el=$('ldtype');if(!el)return;if(LD.shown>t.length)LD.shown=0;
 const tick=()=>{if(!LD||!$('ldtype'))return;LD.shown=Math.min(LD.txt.length,LD.shown+3);el.textContent=LD.txt.slice(0,LD.shown);if(LD.shown>=LD.txt.length)clearInterval(LD.timer)};tick();LD.timer=setInterval(tick,28)}
function ldStep(i){if(!LD)return;LD.step=i;const n=STEPS[LD.era].length,el=$('ldstep');if(el)el.textContent=i>=n?(LD.era==='vn'?(LD.team==='US'?'Roger, moving. Out.':'Rõ. Xuất phát. Hết.'):'Ready. Move out.'):STEPS[LD.era][i];}
// one paint between steps: a frame, then a task (a timer fallback for hidden tabs and the tests)
function paint(){return new Promise(r=>{let d=false;const f=()=>{if(!d){d=true;r()}};try{requestAnimationFrame(()=>setTimeout(f,0))}catch(e){}setTimeout(f,60)})}
function hideLoading(){ldFrames=0;if(LD)A.LOAD.end();if(LD){clearInterval(LD.timer);LD=null}$('loading').classList.add('hide')}
function loadFail(msg){if(!LD)return;const el=$('ldstep');if(el)el.textContent=msg;const box=$('ldbox');const b=document.createElement('button');b.className='back';b.textContent='‹ BACK';b.style.cssText='position:absolute;left:12px;top:12px;z-index:3';
 b.onclick=()=>{hideLoading();show('menu')};box.appendChild(b)}
// map sheet / overlay drawn from the raw map file (0..1240 m): roads, rivers, woods, villages, the three points and both HQs
function drawSheet(key,era){const cv=$('ldcv');if(!cv)return;const M=window.MAPS&&window.MAPS[key];const s=Math.max(120,Math.round((cv.clientWidth||300)*Math.min(2,window.devicePixelRatio||1)));cv.width=cv.height=s;
 const c=cv.getContext('2d');if(!c||!c.fillRect)return;const vn=era==='vn',k=s/1240,X=v=>v*k;
 c.fillStyle=vn?'#a3ab8c':'#d9d0b1';c.fillRect(0,0,s,s);
 if(M&&M.biome==='volcanic')A.iwoTac(c,s);
 // grid: 1 km squares numbered like a military sheet
 c.strokeStyle=vn?'rgba(40,52,36,.35)':'rgba(70,60,40,.28)';c.lineWidth=Math.max(1,s/600);c.font=`${Math.round(s/40)}px monospace`;c.fillStyle=vn?'rgba(30,40,28,.6)':'rgba(60,50,30,.6)';
 for(let g=0;g<=1240;g+=155){c.beginPath();c.moveTo(X(g),0);c.lineTo(X(g),s);c.moveTo(0,X(g));c.lineTo(s,X(g));c.stroke();if(g<1240){c.fillText(String(41+g/155),X(g)+3,s/36);c.fillText(String(88-g/155),3,X(g)+s/30)}}
 if(!M){c.fillStyle=vn?'#2b3826':'#4a4430';c.font=`bold ${Math.round(s/14)}px monospace`;c.textAlign='center';c.fillText(vn?'RECEIVING…':'SHEET IN TRANSIT',s/2,s/2);c.textAlign='left';return}
 const line=(P,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();P.forEach((p,i)=>i?c.lineTo(X(p[0]),X(p[1])):c.moveTo(X(p[0]),X(p[1])));c.stroke()};
 c.fillStyle=vn?'rgba(58,84,48,.45)':'rgba(74,98,48,.32)';for(const w of M.woods||[]){c.beginPath();c.arc(X(w[0]),X(w[1]),X(w[2]),0,7);c.fill()}
 if(M.real)A.realSheet(c,M,k);
 for(const r of M.rivers||[])line(r.pts,Math.max(2,X(r.w||8)),vn?'#5d7f86':'#6f8f9b');
 for(const r of M.roads||[]){line(r,Math.max(2,X(9)),vn?'#6b5a3c':'#6f5a3e');line(r,Math.max(1,X(5)),vn?'#c2a874':'#b39a6c')}
 c.fillStyle=vn?'rgba(60,50,40,.55)':'rgba(70,58,44,.5)';for(const t of M.towns||[]){for(let i=0;i<14;i++){const a=i*2.4,r=t[2]*0.12*(1+(i%5)*0.6);c.fillRect(X(t[0]+Math.cos(a)*r)-2,X(t[1]+Math.sin(a)*r)-2,Math.max(3,X(9)),Math.max(3,X(7)))}}
 const pts=M.points||[],hu=M.start_us||M.hq_us,hg=M.start_ger||M.hq_ger;const R=Math.max(8,X(34));
 if(vn){ // grease pencil: red rings for objectives, black arrows from our HQ, blue box for friendlies
  const mine=sel.team==='US'?hu:hg,their=sel.team==='US'?hg:hu;c.lineWidth=Math.max(2,s/170);c.lineCap='round';
  pts.forEach((p,i)=>{const x=X(p[1]),y=X(p[2]);c.strokeStyle='rgba(176,40,30,.85)';c.beginPath();for(let a=0;a<=6.6;a+=0.3){const rr=R*(1+0.08*Math.sin(a*3+i));c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*0.92)}c.stroke();
   c.fillStyle='rgba(176,40,30,.9)';c.font=`bold ${Math.round(s/18)}px 'Courier New',monospace`;c.fillText('OBJ '+'ABC'[i],x+R*0.9,y-R*0.9)});
  if(mine&&pts[1]){c.strokeStyle='rgba(20,22,18,.85)';const x0=X(mine[0]),y0=X(mine[1]),x1=X(pts[1][1]),y1=X(pts[1][2]);c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo((x0+x1)/2+R,(y0+y1)/2-R,x1,y1+R*1.2);c.stroke();
   const a=Math.atan2(R*1.2,0);c.beginPath();c.moveTo(x1-R*0.5,y1+R*1.9);c.lineTo(x1,y1+R*1.2);c.lineTo(x1+R*0.5,y1+R*1.9);c.stroke();
   c.strokeStyle='rgba(30,60,140,.85)';c.strokeRect(x0-R*0.6,y0-R*0.4,R*1.2,R*0.8);c.beginPath();c.moveTo(x0-R*0.6,y0-R*0.4);c.lineTo(x0+R*0.6,y0+R*0.4);c.moveTo(x0+R*0.6,y0-R*0.4);c.lineTo(x0-R*0.6,y0+R*0.4);c.stroke()}
  if(their){c.strokeStyle='rgba(176,40,30,.85)';const x=X(their[0]),y=X(their[1]);c.beginPath();c.moveTo(x,y-R*0.6);c.lineTo(x+R*0.6,y);c.lineTo(x,y+R*0.6);c.lineTo(x-R*0.6,y);c.closePath();c.stroke()}
  // acetate sheen
  const g=c.createLinearGradient&&c.createLinearGradient(0,0,s,s);if(g&&g.addColorStop){g.addColorStop(0,'rgba(255,255,255,.14)');g.addColorStop(0.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,.08)');c.fillStyle=g;c.fillRect(0,0,s,s)}}
 else{pts.forEach((p,i)=>{const x=X(p[1]),y=X(p[2]);c.strokeStyle='#2a2a1d';c.lineWidth=Math.max(1.5,s/260);c.beginPath();c.arc(x,y,R*0.7,0,7);c.stroke();c.fillStyle='#2a2a1d';c.font=`bold ${Math.round(s/16)}px 'Courier New',monospace`;c.textAlign='center';c.textBaseline='middle';c.fillText('ABC'[i],x,y);c.textAlign='left';c.textBaseline='alphabetic'});
  for(const [h,col] of [[hu,'#3d6fbf'],[hg,'#8e3b2b']])if(h){c.fillStyle=col;c.fillRect(X(h[0])-R*0.35,X(h[1])-R*0.35,R*0.7,R*0.7)}
  c.fillStyle='rgba(60,50,30,.75)';c.font=`${Math.round(s/34)}px 'Courier New',monospace`;c.fillText('SHEET '+String(key).toUpperCase().slice(0,8)+' · 1:25,000',s*0.03,s*0.97)}}
// one frame rendered in the background before the screen lifts, after compiling every material in the scene
function warm(){if(!renderer||!scene||!camera)return;safe('warm',()=>{const p=A.player;if(p&&p.pos){camera.position.set(p.pos.x-Math.sin(p.yaw)*12,p.pos.y+5,p.pos.z-Math.cos(p.yaw)*12);camera.lookAt(p.pos.x,p.pos.y+1.5,p.pos.z);camera.updateMatrixWorld()}if(renderer.compile)renderer.compile(scene,camera)})}
// shaders: all asked for at once, then the bar follows how many the graphics driver has finished. Meanwhile the men and tanks arrive; on a slow line they may follow after the start, as before
async function prepare(alive){const G=renderer.getContext(),x=G.getExtension('KHR_parallel_shader_compile'),P=renderer.info.programs,t0=performance.now();let men=0,t1=0;warm();
 const left=()=>{if(!x)return 0;let n=0;for(const p of P)if(!p.ldOk){if(G.getProgramParameter(p.program,x.COMPLETION_STATUS_KHR))p.ldOk=1;else n++}return n};
 for(;;){if(!alive())return;const n=left(),m=A.LOAD.men(),t=performance.now();A.LOAD.step('men',m);A.LOAD.step('draw',Math.min(.99,1-n/Math.max(1,P.length)));
  if(!men&&(m>=1||t-t0>A.LOAD.wait)){men=1;if(m<1)A.LOAD.step('men',1);ldStep(3);warm();t1=t;continue} /* their materials too */
  if(men&&!n||t-t0>20000)break;await new Promise(r=>setTimeout(r,16))}
 A.LOAD.step('draw',1)}
function start(range){if(range){const tok=++loadTok;hideLoading();A.era='ww2';if(sel.range&&sel.range.foot&&!A.footStartWith)return A.starting=A.loadFoot().then(()=>{if(tok!==loadTok)return false;buildMatch(true);return true});buildMatch(true);A.starting=Promise.resolve(true);return A.starting}
 if(A.menuMusic)A.menuMusic(false);const tok=++loadTok;const key=sel.map;A.era=eraOfMap(key)==='vn'?'vn':sel.era;if(running)stopMatch();showLoading(key);
 const pr=(async()=>{const alive=()=>tok===loadTok;
  try{LD.hold=true;A.LOAD.begin();A.LOAD.warm();ldStep(0);if(A.loadMap){let to=null;try{await Promise.race([A.loadMap(key),new Promise((r,j)=>{const t0=performance.now();to=setTimeout(()=>{if(performance.now()-t0>25000)j(new Error('map load timed out'))},30000)})])}catch(e){if(!(window.MAPS&&window.MAPS[key]))throw e}finally{clearTimeout(to)}}
   if(!alive())return false;if(!(window.MAPS&&window.MAPS[key]))throw new Error('map file missing');
   drawSheet(key,LD&&LD.era);typeLines(ordersFor(key,LD?LD.era:'ww2',sel.team,window.MAPS[key]));ldStep(1);A.LOAD.step('map');await paint();if(A.LOOK.of(sel.look))await A.LOOK.have();if(A.LATE)await A.LATE.first();if(!alive())return false;
   if(sel.foot){if(!await A.loadFoot())sel.foot=null;if(!alive())return false}
   A.LOAD.glide('build',.9);await paint();if(!alive())return false;buildMatch(false);ldStep(2);A.LOAD.built();await paint();if(!alive())return false;
   await prepare(alive);if(!alive())return false;
   ldStep(4);await paint();if(!alive())return false;ldStep(5);LD.hold=false;ldFrames=1;setTimeout(()=>{if(running&&!A.range)A.loadFoot()},6000);return true}
  catch(e){console.error('[deploy]',e&&e.stack||e);if(alive())loadFail(LD&&LD.era==='vn'?'No signal: the map did not load. Check the connection, then try again.':'The map sheet did not arrive. Check the connection, then try again.');return false}})();
 A.starting=pr;return pr}
A.deploy=()=>start();
let rafOn=false,fxMeshes=[];
let othT=null,envT=0,flashL=null,flashT2=0;const bubbles=[];let real=true,sunL=null,grass=null;
// near grass for the realistic look: a ring of instanced tufts that follows the camera
function makeGrass(q){const n=Math.round((q==='high'?7600:q==='med'?5000:2800)*(A.desert?0.35:1));const g=new T.BufferGeometry();const P=[],C=[];for(let b=0;b<6;b++){const a=b*1.05+Math.random()*0.6,w=0.045,h=0.22+Math.random()*0.26,ox=Math.cos(a)*0.1,oz=Math.sin(a)*0.1;const lean=0.1+Math.random()*0.08;
  P.push(ox-w*Math.cos(a+1.57),0,oz-w*Math.sin(a+1.57), ox+w*Math.cos(a+1.57),0,oz+w*Math.sin(a+1.57), ox+lean*Math.cos(a),h,oz+lean*Math.sin(a));{const wn=A.winter;if(A.desert)C.push(0.55,0.48,0.32, 0.55,0.48,0.32, 0.72,0.64,0.45);else if(wn)C.push(0.52,0.48,0.36, 0.52,0.48,0.36, 0.80,0.77,0.66);else C.push(0.24,0.28,0.14, 0.24,0.28,0.14, 0.45,0.49,0.27)}}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();
 const im=new T.InstancedMesh(g,A.mat(0xffffff,{vc:1,side:1}),n);im.frustumCulled=false;scene.add(im);A.grassIm=im;grass={im,n,R:q==='high'?55:42,cx:1e9,cz:1e9,pts:[]};for(let i=0;i<n;i++)grass.pts.push([Math.random(),Math.random(),Math.random()*6.283,0.7+Math.random()*0.7])}
const _gm=new T.Matrix4(),_gq=new T.Quaternion(),_gs=new T.Vector3(),_gp=new T.Vector3(),_gy=new T.Vector3(0,1,0);
function updGrass(){if(!grass)return;const c=camera.position;const R=grass.R,S=R*2;if(Math.hypot(c.x-grass.cx,c.z-grass.cz)<0.8)return;grass.cx=c.x;grass.cz=c.z;let k=0;const hs=A.rooms?A.rooms.near(c.x,c.z,R):[];
 // each tuft has a fixed spot on a repeating 2R tile, so tufts stay put as you move and only wrap at the far edge, where they've already shrunk to nothing
 for(const [u,v,r,s] of grass.pts){let x=u*S,z=v*S;x=c.x+(((x-c.x)%S+S*1.5)%S)-R;z=c.z+(((z-c.z)%S+S*1.5)%S)-R;const d=Math.hypot(x-c.x,z-c.z);if(d>R)continue;
  const f=Math.min(1,(R-d)/(R*0.35));const sc=s*f*f*(3-2*f);if(sc<0.05||A.isWater(x,z)||A.holeAt&&A.holeAt(x,z)!==0||hs.length&&A.rooms.on(hs,x,z)||A.iwo&&A.iwoGrass(x,z)||A.beachOn&&A.beachOn(A.M.real,x,z))continue;
  _gp.set(x,A.H(x,z),z);_gq.setFromAxisAngle(_gy,r);_gs.set(sc,sc*(A.isMarsh(x,z)?1.4:1),sc);_gm.compose(_gp,_gq,_gs);grass.im.setMatrixAt(k++,_gm)}grass.im.count=k;grass.im.instanceMatrix.needsUpdate=true}
A.grassAgain=()=>{if(grass)grass.cx=1e9};
A.onMuzzle=(p,cal)=>{if(!flashL||!A.camPos||p.distanceTo(A.camPos)>220)return;flashL.position.copy(p);flashL.intensity=Math.min(4,cal/22);flashT2=0.09;A.nv.kick(cal/140*Math.max(0,1-p.distanceTo(A.camPos)/60))};
function smoke(){const p=A.player;if(!running||!p.alive)return;if(p.fireSmoke())flash('Smoke out','good');else flash('No smoke left')}
// infantry chatter bubbles (and a voice where the phone has one)
const bubLines={};function bubbleLines(text){if(bubLines[text])return bubLines[text];const lines=[];let cur='';for(const w of text.split(' ')){if((cur+' '+w).trim().length>26){lines.push(cur.trim());cur=w}else cur+=' '+w}if(cur.trim())lines.push(cur.trim());return bubLines[text]=lines}
let voices=[],infStop=null;try{const ld=()=>{voices=speechSynthesis.getVoices()};ld();speechSynthesis.onvoiceschanged=ld}catch(e){}
A.onChatter=(s,line,d)=>{if(A.CHUTE&&A.CHUTE.quiet())return;if(!scene||!s.mesh||!A.clean.ok(line)||!A.clean.ok(s.sayTxt))return;bubbles.push({s,team:s.team,lines:bubbleLines(line)});
 while(bubbles.length>2)bubbles.shift();
 if(A.ausSpeak&&sel.voice!==false)try{if(A.ausSpeak(s,line,d))return}catch(e){} // Australian lines: recorded clip or en-AU phone voice (anzac.js)
 // a generated clip (vopack.js) in a native voice, quieter with distance; else the phone's own voice
 try{if(A.vo&&sel.voice!==false&&window.SFX&&SFX.voice){if(infStop)return;const vn=curEra()==='vn',ip='inf_'+(s.team==='GER'?(vn?'nva':curAxis()==='JPN'?'jpn':'ger'):(vn?(!A.manLines&&A.vo.has('inf_vus',(s.sayTxt||line).trim())?'vus':'us'):A.allies==='UK'?'uk':A.allies==='SOV'?'sov':'us')),vol=Math.max(0.3,1-d/120)*A.voiceVol('inf');
  if(vol>0&&A.vo.has(ip,(s.sayTxt||line).trim())){if(SFX.from)SFX.from(s);const st=A.vo.sayInf(ip,(s.sayTxt||line).trim(),vol,()=>{infStop=null;SFX.duck('inf',null)});if(SFX.from)SFX.from();if(st){infStop=st;SFX.duck('inf',0.65);return}}}}catch(e){}
 try{if(window.speechSynthesis&&sel.voice!==false&&!s.vMute){if(speechSynthesis.speaking||speechSynthesis.pending)return;const uk=s.team==='US'&&A.allies==='UK'&&curEra()!=='vn',u=new SpeechSynthesisUtterance(s.sayTxt||line);u.rate=/!$/.test(line)?A.rand(1.2,1.4):A.rand(1.0,1.2);u.pitch=A.manVoice?0.75+0.05*A.manVoice(s,6):A.rand(0.75,1.0);u.volume=Math.max(0.3,1-d/120)*A.voiceVol('inf');
  const sov=s.team==='US'&&A.allies==='SOV'&&curEra()!=='vn';let want=s.team==='GER'?(curEra()==='vn'?'vi':curAxis()==='JPN'?'ja':'de'):sov?'ru':'en';let vs=voices.filter(v=>v.lang&&v.lang.toLowerCase().startsWith(want));if(uk){const gb=vs.filter(v=>/gb/i.test(v.lang));if(gb.length)vs=gb} /* British infantry: an en-GB voice when there is one */if(vs.length)u.voice=vs[A.manVoice?A.manVoice(s,vs.length):Math.floor(Math.random()*vs.length)];else if(want!=='en'&&(voices.length||want!=='de'&&want!=='ru'))return; /* no foreign line in an English voice */u.lang=u.voice?u.voice.lang:(want==='de'?'de-DE':want==='ru'?'ru-RU':uk?'en-GB':'en-US');A.voiceDuck(u,'inf',0.65);speechSynthesis.speak(u)}}catch(e){}};
function updBubbles(dt){bubDt=dt;for(let i=bubbles.length-1;i>=0;i--){const s=bubbles[i].s;if(!A.clean.ok(bubbles[i].lines.join(' '))||!s.alive||!(s.sayT>0))bubbles.splice(i,1)}}
// drawn on the sharp layer with the sights: readable in every look, at every distance and zoom, through night vision and on small screens
let bubDt=0;function drawBubbles(c,W,H){if(!bubbles.length||A.rangeOpen)return;camera.updateMatrixWorld();const fs=Math.round(A.clamp(H*0.0195,14,30)),pad=Math.round(fs*0.45),lh=Math.round(fs*1.2);c.save();c.font='bold '+fs+'px monospace';c.textBaseline='middle';c.textAlign='left';const put=[];
 for(const o of bubbles){_bb.set(o.s.x,o.s.y+2.9,o.s.z).project(camera);if(!(_bb.z<1))continue;
  let w=0;for(const l of o.lines)w=Math.max(w,c.measureText(l).width);w=Math.ceil(w+pad*2+4);const h=o.lines.length*lh+pad*2,hh=h/H,hw=w/W;let up=0;
  // one that would cover the crosshair or gun marker slides up clear of it
  for(const g of binos?[{x:0,y:0}]:[{x:0,y:0},gunM]){const gap=sight||binos?0.2:0.1;if(Math.abs(_bb.x-g.x)<hw+0.06&&Math.abs(_bb.y-g.y)<hh+gap+0.02)up=Math.max(up,g.y+gap+hh-_bb.y)}
  o.up=o.up===undefined?up:o.up+(up-o.up)*(1-Math.exp(-bubDt/0.08));
  // the nearest free place: not on a button, the faces, a spoken line, a point marker, the crosshair or another man's box. None free: only his voice
  const x0=Math.round((_bb.x+1)/2*W-w/2),y0=Math.round((1-_bb.y-o.up)/2*H-h/2);if(x0>W||x0+w<0||y0>H||y0+h<0)continue;
  const free=(x,y)=>{if(x<2||x+w>W-2||y<2||y+h>H-2)return false;const hit=(l,t,r,b)=>x<r&&l<x+w&&y<b&&t<y+h;for(const q of put)if(hit(q[0],q[1],q[0]+q[2],q[1]+q[3]))return false;for(const q of A.hudRects||[])if(hit(q.l-3,q.t-3,q.r+3,q.b+3))return false;
   if(!sight&&!binos)for(const q of ptBox)if(hit(q[0]-q[2]-16,q[1]-q[2]-6,q[0]+q[2]+16,q[1]+q[2]+24))return false;return !hit(W/2-34,H/2-34,W/2+34,H/2+34)};
  let at=o.at&&free(x0+o.at[0],y0+o.at[1])?o.at:null;if(!at){let best=1e9;for(let j=-12;j<=6;j++)for(let i=-8;i<=8;i++){const d=Math.hypot(i*24,j*16*(j>0?1.5:1));if(d<best&&free(x0+i*24,y0+j*16)){best=d;at=[i*24,j*16]}}if(!at){o.at=null;continue}if(o.at===undefined)o.sh=at;o.at=at}
  {const k=1-Math.exp(-bubDt/0.07),s=o.sh||(o.sh=at);o.sh=[s[0]+(at[0]-s[0])*k,s[1]+(at[1]-s[1])*k]}let x=Math.round(x0+o.sh[0]),y=Math.round(y0+o.sh[1]);if(!free(x,y)){o.sh=at;x=x0+at[0];y=y0+at[1]}put.push([x,y,w,h]); // two men talking: one box above the other
  // see-through, so the battle shows behind it: a dark pane with light, dark-edged letters stays readable on snow, sand and night alike
  c.fillStyle='rgba(18,18,13,.42)';c.fillRect(x,y,w,h);c.fillStyle=o.team==='US'?'rgba(150,166,84,.75)':'rgba(122,150,164,.75)';c.fillRect(x,y,4,h);c.lineJoin='round';c.lineWidth=Math.max(2.5,fs*0.2);c.strokeStyle='rgba(0,0,0,.72)';c.fillStyle='#f4efdc';o.lines.forEach((l,i)=>{const X=x+pad+4,Y=y+pad+lh*(i+0.5);c.strokeText(l,X,Y);c.fillText(l,X,Y)})}c.restore()}
const _bb=new T.Vector3(),gunM={x:0,y:0};
// health bar over an enemy tank you hit: shows for a few seconds, then fades
const _bp=new T.Vector3();function drawBars(c,W,H,dt){if(A.REAL&&A.REAL.on){for(const t of A.tanks)t.barT=0;return}if(A.hits)return A.hits.bars(c,W,H,dt,camera,A.player.foot||inside||binos?null:gunM);for(const t of A.tanks){if(!(t.barT>0))continue;t.barT-=dt;if(!t.alive){t.barT=Math.min(t.barT,0.6)}
  _bp.set(t.pos.x,t.pos.y+t.v.dim.H+t.v.tur.h+2.2,t.pos.z).project(camera);if(_bp.z>1||Math.abs(_bp.x)>1.1||Math.abs(_bp.y)>1.1)continue;const x=(_bp.x+1)/2*W,y=(1-_bp.y)/2*H;
  const f=Math.max(0,t.hp.hull/t.v.hp.hull);const a=Math.min(1,t.barT/0.8);const w=64,h=7;c.globalAlpha=a;c.fillStyle='rgba(0,0,0,.65)';c.fillRect(x-w/2-2,y-h/2-2,w+4,h+4);
  c.fillStyle=f>0.5?'#8fbf5a':f>0.25?'#d9b13b':'#d0503a';c.fillRect(x-w/2,y-h/2,w*f,h);c.globalAlpha=1}}
function onSpawn(){A.nv.off();lightUI();guide();hatchOn=false;hatch=0;cdrGone=false;A.hatchHead=null;roofOn=roofTg=false;roofK=0;A.RG.leave();A.uiRoof();dropCdr();$('bHatch').classList.remove('on');binos=false;binoPrev=null;wasFire=false;if(typeof binoUI==='function')binoUI();if(inside&&A.interior){A.interior.exit();inside=false;$('bInside').classList.remove('on')}const p=A.player;document.body.classList.toggle('foot',!!p.foot);if(p.foot){footSpawn();return}for(const k in TB)$(k).textContent=TB[k];look.yaw=p.yaw;look.pitch=0;snapLook();sight=false;zi=0;zoom=1;$('bZoom').textContent='ZOOM 1';SFX.engineStop();SFX.engineStart(({Heavy:27,Medium:33,Light:41,Recon:47,SPA:31})[p.v.cls],null,p.team==='GER',!!p.v.wheels);
 $('vname').textContent=p.v.name;$('vcls').textContent=window.vehClass(p.v)+' · '+p.v.gun;$('spa').classList.toggle('hide',!p.v.spaTable);buildTicks();prevRel=0;relMax=0;wasTrack=true;wasEng=true;
 {const I=A.interior;const has=!!I&&(typeof I.layoutFor!=='function'||!!safe('interior.layout',()=>I.layoutFor(p.key)));$('bInside').classList.toggle('hide',!has)}
 if(A.custom&&A.custom.apply&&p.mesh&&!p.kept)safe('custom.apply',()=>A.custom.apply(p.mesh,p.key,p.team))}
let dynScale=1,reszT=false;
// ---------- on foot (infantry.js) ----------
// touch buttons keep their places and get new jobs
const TB={bFire:'FIRE',bSight:'SIGHT',bAmmo:'AP',bRepair:'REPAIR'};let footAim=false;
const FB={bFire:p=>{keys.FT=true;p.trigger()},bSight:()=>{footAim=!footAim;$('bSight').classList.toggle('on',footAim)},bAmmo:p=>p.swap(),bZoom:p=>p.bp||p.crouched&&p.canBipod&&p.canBipod()?p.bipod():p.crouch(),bSmoke:p=>p.jump(),bRepair:p=>p.car||p.nearCharge()||p.nearJeep&&p.nearJeep()||p.nearTank&&p.nearTank()?p.use():p.reload()};
function footSpawn(){sight=false;footAim=false;hitMarker=0;SFX.engineStop();document.body.classList.remove('sight');$('sightui').classList.add('hide');$('spa').classList.add('hide');$('aiminfo').textContent='';
 $('bFire').textContent='FIRE';$('bSight').textContent='AIM';$('bAmmo').textContent='SWAP';A.CAM.labels($);$('bZoom').textContent='CROUCH';$('bSmoke').textContent='JUMP';$('bRepair').textContent='RELOAD';if(A.player.fly)A.player.labels($);for(const b of['bSmoke','bRepair'])$(b).classList.remove('dim');gunM.x=gunM.y=0}
function footAct(c,e){const p=A.player;if(!p.fly&&p.zDown&&!e.zTap&&bound('i_zero',c)){if(!e.repeat)p.zDown(()=>footAct(c,{zTap:1}));return true}if(p.fly){if(!e.repeat){if(bound('paint',c)){openPaint();return true}if(bound('map',c))toggleMap();if(bound('nv',c))toggleNV();if(bound('cfg',c))openCfg();p.act(c,bound)}return HACTS.some(a=>bound(a[0],c))||HSH.some(a=>bound(a,c))||c==='Tab'}if(A.footAct&&A.footAct(c,e,bound,p))return true;if(!e.repeat){if(bound('i_fire',c))p.trigger();if(bound('i_crouch',c))p.crouch();if(bound('i_jump',c))p.jump();if(bound('i_reload',c))p.reload();if(bound('i_fmode',c)&&p.fireMode)p.fireMode();if(bound('i_bipod',c)&&p.bipod)p.bipod();if(bound('i_gun',c))p.swap('gun');if(bound('i_rl',c))p.swap('rocket');if(bound('i_sat',c))p.swap('satchel');if(!A.range){if(bound('map',c))toggleMap();if(bound('nv',c))toggleNV()}if(bound('i_medic',c)&&p.callMedic)p.callMedic();if(bound('i_use',c))p.use();if(bound('i_roof',c)&&!A.range&&p.roofUse)p.roofUse();if(bound('i_order',c)&&!A.range&&p.order)p.order();if(bound('gunship',c)&&A.ac130)A.ac130.call();if(bound('cfg',c))openCfg();if(bound('paint',c))openPaint()}
 return FACTS.some(a=>bound(a[0],c))||Object.keys(SHARED).some(a=>bound(a,c))||c==='Tab'}
function fpsTick(){if(fpsN>30){const fps=fpsN/fpsA;$('fps').textContent=Math.round(fps)+' fps';fpsA=0;fpsN=0;A.crowd.fps(fps,dynScale);A.Q.watch(fps,dynScale,A.LOOK.floor());
  // keep phones smooth: drop the render resolution when the frame rate sags, raise it back when there's room
  if(fps<A.Q.want()-1&&dynScale>A.LOOK.floor()){dynScale=Math.max(A.LOOK.floor(),dynScale*0.9);reszT=true}else if(fps>(A.CTRL.phone?48:56)&&dynScale<1){dynScale=Math.min(1,dynScale*1.08);reszT=true}}}
let infoT=0;function footLoop(dt,p){const I=p.inp;let f=0,s=0,run=held('i_sprint');
 if(held('fwd'))f+=1;if(held('back'))f-=1;if(held('right'))s+=1;if(held('left'))s-=1;
 if(joy.id!==null){f=A.clamp(-(joy.y-joy.y0)/45,-1,1);s=A.clamp((joy.x-joy.x0)/45,-1,1);if(Math.hypot(f,s)<0.15)f=s=0;run=joy.y-joy.y0<-62}
 if(A.rangeOpen||bigMap){f=s=0;run=false}I.fire=!A.rangeOpen&&!bigMap&&(held('i_fire')||!!keys.FT);I.f=f;I.s=s;I.sprint=run;I.hb=!A.rangeOpen&&!bigMap&&!cfgOpen&&held('i_breath');I.ads=!A.rangeOpen&&!bigMap&&(footAim||!p.fly&&held('i_aim'));if(A.PRINTS)A.PRINTS.input(I);if(p.fly)p.input(held,{open:A.rangeOpen||bigMap||cfgOpen,FT:!!keys.FT,joy:joy.id===null?null:[(joy.x-joy.x0)/55,(joy.y-joy.y0)/55]});
 if(p.zTick)p.zTick(held('i_zero')&&!cfgOpen&&!bigMap&&!A.rangeOpen);
 if(!A.rangeOpen)p.tick(dt);if(!A.range)p.tickRockets();A.step(dt);if(!running)return;A.shake=Math.max(0,(A.shake||0)-dt*1.8);
 const q=A.rangeOpen&&A.rangeTarget();if(q)lookOver(q.pos,p.pos);else{camera.fov=p.fov();camera.updateProjectionMatrix();p.cam(camera)}
 A.camPos=camera.position;SFX.setListener(camera.position,camera);envTick(p,dt);drawWorld(dt);if(ldFrames>0&&--ldFrames===0)hideLoading();if(!q)A.ps.hands(renderer,p);
 hctx.setTransform(1,0,0,1,0,0);hctx.clearRect(0,0,hud.width,hud.height);hctx.setTransform(DPR,0,0,DPR,0,0);const W=innerWidth,H=innerHeight;
 if(!q){camera.updateMatrixWorld();if(!A.range&&p.alive&&p.ads<0.5)drawPoints(hctx,W,H,dt);drawBubbles(hctx,W,H);p.draw(hctx,W,H,camera)}drawBars(hctx,W,H,dt);
 if(flashT>0){flashT-=dt;if(flashT<=0)$('msg').className='msg'}
 if((infoT-=dt)<=0){infoT=0.1;const el=$('aiminfo'),h=q||!sel.helper||!p.alive?'':p.aimText(camera);if(el._h!==h)el.innerHTML=el._h=h}
 hudT-=dt;if(hudT<=0){hudT=0.1;const st=p.status(),L=q?[]:p.hint(a=>touch?`tap <kbd>${a==='i_fire'?'FIRE':a==='i_bipod'?(p.bp?'PICK UP':p.crouched?'BIPOD':'CROUCH twice'):'RELOAD'}</kbd>`:`press <kbd>${keyOf(a)}</kbd>`),h=L.map(([c,t])=>`<div class="${c}">${t}</div>`).join('');if(h!==promptH)$('prompt').innerHTML=promptH=h;
  if(touch)A.uiRoof();$('ammo').innerHTML=p.fly?p.ammoHtml():A.CAM.is(p)?A.CAM.hud(p):p.roof?A.RG.text(p.roof):(p.gun?`<b class="${p.cur==='gun'?'on':''}">${p.gun.name}</b> ${p.gRl>0?'RELOADING':p.gMag+(p.rng?'':' / '+p.gRes)}${A.FIREMODE?A.FIREMODE.sign(p):''}<br>`:'')+(p.kit.none?'':`<b class="${p.cur==='rocket'?'on':''}">${p.kit.name}</b> ${st.rocket}<br>`)+`<b class="${p.cur==='satchel'?'on':''}">Satchel</b> ${p.satchels?p.rng?'READY':p.satchels:p.charges.length?'SET':'NONE'}`+(p.nadeHtml&&!p.fly&&!p.roof?p.nadeHtml():'');$('rel').style.width=Math.round((p.cur==='gun'?p.gRl>0?1-p.gRl/p.gRlM:p.gMag/p.gun.mag:st.rel)*100)+'%';$('spd').textContent=p.fly?p.speedText():A.range?'':'HEALTH '+Math.max(0,Math.ceil(p.hp.hull))+(p.car?' · '+Math.round(Math.abs(p.car.v)*3.6)+' km/h':'')+(p.sqN===undefined||p.sqMax===0?'':' · SQUAD '+p.sqN+(p.sqHold?' HOLDING':''));if(p.canBipod){const b=$('bZoom'),t=p.bp?'PICK UP':p.crouched&&p.canBipod()?'BIPOD':'CROUCH';if(b.textContent!==t)b.textContent=t}if(!A.range){if(p.nearJeep){const b=$('bRepair'),t=p.medLab&&p.medLab()||(p.car?'GET OUT':p.nearJeep()?'DRIVE':p.nearTank&&p.nearTank()?'CLIMB IN':A.CAM.is(p)?'NEW FILM':'RELOAD');if(b.textContent!==t)b.textContent=t}matchHud(p);if(!p.alive&&!$('dead').classList.contains('hide')&&(deadPts!==A.myPoints||deadSig!==footSig()))showDead()}blitMaps();fpsTick()}}
// choosing tanks: a close look at the target
function lookOver(q,p){const s=Math.min(16,(q.z-p.z)*0.6);camera.position.set(q.x-3,q.y+4.6,q.z-Math.max(8,s));camera.fov=52;camera.updateProjectionMatrix();camera.lookAt(q.x-3.2,q.y+1,q.z)}
function resize(){if(!renderer)return;const s=A.LOOK.scale(Math.min(1,Q[quality].scale*1.25),dynScale,quality);renderer.setSize(Math.round(innerWidth*s),Math.round(innerHeight*s),false);
 A.snap.value.set(Math.round(innerWidth*s/1.3),Math.round(innerHeight*s/1.3));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 hud.width=Math.round(innerWidth*DPR);hud.height=Math.round(innerHeight*DPR);miniCv.width=Math.round(miniCv.clientWidth*DPR);miniCv.height=Math.round(miniCv.clientHeight*DPR);if(bigMap){mapCv.width=Math.round(mapCv.clientWidth*DPR);mapCv.height=Math.round(mapCv.clientHeight*DPR)}tacImg=null;tacSmall=null;
 $('turn').classList.toggle('hide',!(touch&&innerHeight>innerWidth))}
addEventListener('resize',resize);
// ---------- input: keyboard and mouse ----------
addEventListener('keydown',e=>{const c=codeOf(e);keys[c]=true;if(!running)return;if(act(c,e))e.preventDefault()});
// one press, one action: held-down key repeats are ignored (they used to flicker the sight), except stepping the mils
function act(c,e){SFX.resume();const rep=e.repeat;
 if(RP){if(!rep&&(bound('replay',c)||c==='Escape'||c==='Space'||c==='Enter'))endReplay();keys[c]=false;return true}
 if(A.range&&!rep){if(bound('range',c)||A.rangeOpen&&(c==='Escape'||c==='Enter')){A.rangePanel();return true}if(bound('rangeReset',c)){A.rangeReset();return true}}
 if(A.rangeOpen&&c.startsWith('Mouse'))return false;
 if(c==='Escape'&&!rep){if(binos)toggleBinos();else if(bigMap)toggleMap();else if(A.range)A.rangePanel(true);else if(A.player.alive)openPause();return true}
 if(bound('full',c)&&A.player.alive&&!bigMap&&!A.rangeOpen){if(!rep)toggleFs();return true}
 if(A.player.foot)return A.rangeOpen?bound('cfg',c)?(openCfg(),true):false:footAct(c,e);
 if(bound('up',c))adjMils(e.shiftKey?10:1);if(bound('down',c))adjMils(e.shiftKey?-10:-1);
 if(bound('fire',c)){if(binos){if(!rep)markAt(locked||e.clientX===undefined?null:e.clientX,locked||e.clientX===undefined?null:e.clientY)}else if(roofOn);else if(!rep||!(A.player.reloadT>0))fireMain()}
 if(!rep){
  if(bound('sight',c))toggleSight();if(bound('binos',c))toggleBinos();if(bound('ext',c))extinguish();const rd=roundAt(c);if(rd)setAmmo(rd);if(bound('map',c))toggleMap();
  if(bound('zoom',c))cycleZoom(1);if(bound('mils',c))toggleMils();if(bound('repair',c))repair();if(bound('smoke',c))smoke();if(bound('inside',c))toggleInside();if(bound('hatch',c))toggleHatch();if(bound('roof',c)&&!rd)toggleRoof();if(bound('leave',c)&&!(A.player.v.spaTable&&bound('down',c)))leaveTank();if(bound('light',c))toggleLight();if(bound('nv',c))toggleNV();if(bound('gunship',c)&&A.ac130)A.ac130.call();if(bound('cfg',c))openCfg();if(bound('paint',c))openPaint();if(bound('replay',c))startReplay()}
 return ACTS.some(a=>bound(a[0],c))}
addEventListener('keyup',e=>{keys[codeOf(e)]=false});
const gl=()=>$('gl');
// ---------- the mouse ----------
// Browsers differ in how they say no: Chrome, Edge, Opera and new Safari reject a promise, Safari before 18.4 and older Firefox only send an event, some say nothing.
// All of it ends in refused(). A no to a real click turns on the free mouse (noLock): moving the pointer aims and the edge of the screen keeps turning. Every click still asks again.
let noLock=sel.freeMouse===true,mouseAsk=0,ask=null,lostAt=-1e4,fsTried=false,fsAt=-1e4,tipT=0;
const isClick=()=>!!mouseAsk||!!(window.event&&window.event.type==='mousedown');
// any screen with buttons on it gives the pointer back, even when a capture only comes through after that screen is up
const needPointer=()=>!running||A.rangeOpen||RP||cfgOpen||bigMap||!$('dead').classList.contains('hide')||!$('end').classList.contains('hide');
function freeMouse(){if(document.pointerLockElement&&needPointer())document.exitPointerLock()}
setInterval(freeMouse,250);
function grab(again){if(touch||locked||sel.freeMouse||ask&&!isClick())return;if(escHeld()&&!isClick()){escWant=true;return}escWant=false;const c=gl(),my={click:isClick(),again:!!again},done=()=>{if(ask!==my)return false;clearTimeout(my.t);ask=null;return true},no=()=>{if(done())refused(my)};if(ask)clearTimeout(ask.t);ask=my;
 try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();window.focus();if(!c.requestPointerLock){my.click=true;no();return}
  my.t=setTimeout(no,1500);const r=c.requestPointerLock();my.old=!(r&&r.then);if(!my.old)r.then(()=>{},no)}catch(x){no()}}
document.addEventListener('pointerlockerror',()=>{const my=ask;if(my){clearTimeout(my.t);ask=null;refused(my)}});
function refused(my){if(locked||!running)return;const fresh=performance.now()-lostAt<1900; // for about a second after Esc a browser says no to everyone
 if(!my.click||fresh){if(!my.again)setTimeout(()=>{if(running&&A.player.alive&&!needPointer()&&!noLock)grab(true)},1300);return}
 // Safari 17 on macOS 14.4 and 14.5 never holds the mouse in full screen: leave it once, the next click then works
 if(my.old&&fsOn()&&!fsTried){fsTried=true;fsAt=performance.now();try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}}
 if(!noLock){noLock=true;freeTip()}}
function tip(t,sub){const el=$('mouseTip');if(el.dataset.t!==t){el.dataset.t=t;el.textContent=t;if(sub)el.appendChild(document.createElement('small')).textContent=sub}el.classList.toggle('show',!!t)}
function freeTip(){tipT=performance.now()+8000}
// until the mouse is held or free, the screen says what to do; it used to say so for 2.6 seconds, or in Safari never
setInterval(()=>{const on=running&&!touch&&!locked&&!escWant&&!needPointer()&&!(A.ac130&&A.ac130.on&&!noLock&&A.ac130.state&&A.ac130.state.intro>0);if(!on)tip('');else if(!noLock)tip('CLICK TO AIM WITH THE MOUSE');else if(performance.now()<tipT)tip('MOVE THE MOUSE TO AIM','At the edge of the screen you keep turning');else tip('')},200);
function freeUI(){const on=!sel.freeMouse;$('freeBtn').textContent='Hold the mouse: '+(on?'on':'off');$('freeBtn').classList.toggle('on',on)}freeUI();
$('freeBtn').addEventListener('click',()=>{sel.freeMouse=!sel.freeMouse;noLock=sel.freeMouse;if(noLock)freeTip();freeUI();save()});
// the free mouse: where the pointer is, and turning on while it rests at the edge
const ptr={x:0,y:0,in:false,ui:false};let px=null,py=null,shiftAt=-1e4,edgeAt=0;
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;ptr.x=e.clientX;ptr.y=e.clientY;ptr.in=e.clientX>=0&&e.clientY>=0&&e.clientX<innerWidth&&e.clientY<innerHeight;ptr.ui=!!(e.target.closest&&e.target.closest('button'))},true);
document.documentElement.addEventListener('mouseleave',()=>{ptr.in=false;px=null});addEventListener('blur',()=>{ptr.in=false;px=null});
const shifted=()=>{shiftAt=performance.now();px=null};for(const k of['resize','fullscreenchange','webkitfullscreenchange'])addEventListener(k,shifted,true); // the window moved, not the mouse
const edgeK=(v,m)=>{const z=Math.max(24,m*0.13);return v<z?-Math.min(1,(z-v)/z):v>m-1-z?Math.min(1,(v-m+1+z)/z):0};
function edgeTurn(t){requestAnimationFrame(edgeTurn);const dt=Math.min(0.05,(t-edgeAt)/1000);edgeAt=t;if(!noLock||locked||touch||!ptr.in||ptr.ui||!running||needPointer()||!A.player.alive||dt<=0)return;const a=edgeK(ptr.x,innerWidth),b=edgeK(ptr.y,innerHeight);if(!a&&!b)return;const dx=a*Math.abs(a)*900*dt,dy=b*Math.abs(b)*450*dt;if(A.ac130&&A.ac130.on)A.ac130.aim(dx,dy);else moveBy(dx,dy)}
requestAnimationFrame(edgeTurn);
document.addEventListener('mousedown',e=>{if(!running||RP||cfgOpen||touch||e.target.closest('button')||bigMap)return;if(A.rangeOpen){if(!e.target.closest('#rsetup,#rcard')){e.preventDefault();A.rangePanel(false)}return}SFX.resume();const c='Mouse'+e.button;
 if(!locked){e.preventDefault();mouseAsk=1;if(A.player.alive)grab();mouseAsk=0;if(!noLock)return} // this click only takes the mouse; with a free mouse it also fires
 keys[c]=true;mouseDown=true;
 if(act(c,e))e.preventDefault()});
document.addEventListener('mouseup',e=>{keys['Mouse'+e.button]=false;mouseDown=false});
document.addEventListener('contextmenu',e=>{if(running)e.preventDefault()});
document.addEventListener('pointerlockchange',()=>{const was=locked;locked=document.pointerLockElement===gl();if(locked){if(ask){clearTimeout(ask.t);ask=null}noLock=false;px=null;if(fsTried&&!fsOn()&&performance.now()-fsAt<6e4&&sel.fsBad!==navigator.userAgent){sel.fsBad=navigator.userAgent;save()}}else if(was){px=null;if(performance.now()-askedOut>600)lostAt=performance.now()}freeMouse();if(was&&!locked&&A.CHAT&&A.CHAT.typing()){A.CHAT.close();escWant=true;return}if(was&&!locked&&!needPointer()){if(A.range)A.rangePanel(true);else if(A.player.alive&&performance.now()-askedOut>600)openPause()}}); // Esc in the range brings up its menu
document.addEventListener('mousemove',e=>{if(!running||RP||cfgOpen||touch||bigMap)return;if(!locked&&!mouseDown&&!noLock)return;let dx=e.movementX,dy=e.movementY;if(performance.now()-shiftAt<250){px=null;return}
 if(!locked){const x=px,y=py;px=e.clientX;py=e.clientY;if(x===null)return;dx=px-x;dy=py-y}moveBy(dx,dy)});
function moveBy(dx,dy){if(A.player.foot){if(!A.rangeOpen)A.player.look(dx,dy,0.0022*Math.tan(camera.fov*D2R/2)/Math.tan(32.5*D2R)*sel.sens);return}if(freeLook()){const k=sens();fl.yaw-=dx*k;fl.pitch=A.clamp(look.pitch+fl.pitch-dy*k,-35*D2R,40*D2R)-look.pitch;return}const k=binos?binoSens()*0.8:sens(),L=binos?bl:look;L.yaw-=dx*k;L.pitch=A.clamp(L.pitch-dy*k,-25*D2R,(roofOn?60:40)*D2R)}
document.addEventListener('wheel',e=>{if(!running||binos)return;const p=A.player;if(p.foot){if(!A.rangeOpen&&!cfgOpen)p.wheel(e.deltaY<0?-1:1);return}if(sight&&p.milsMode)adjMils(e.deltaY<0?1:-1);else{const d=e.deltaY*(e.deltaMode?33:1),t=performance.now();if(!d)return;if(t-whT>200||d*whA<0)whA=Math.sign(d)*100;else whA+=d;whT=t;if(Math.abs(whA)>=100){whA=0;cycleZoom(d<0?1:-1,true)}}},{passive:true});let whA=0,whT=0;
function cycleZoom(d,clamp){zi=clamp?A.clamp(zi+d,0,2):(zi+d+3)%3;zoom=ZOOMS[zi];$('bZoom').textContent='ZOOM '+(zi+1);SFX.ui(0)}
// binoculars: drag 1:1 with what's on screen
function binoSens(){return BFOV*D2R/Math.max(200,innerHeight)*1.3*sel.sens}
// a mouse count moves the picture the same distance at every zoom (it used to jump further the more you zoomed in)
function sens(){return 0.0028*Math.tan(camera.fov*D2R/2)/Math.tan(35*D2R)*sel.sens}
// the view follows the raw input over ~12 ms, so single mouse counts and uneven event timing don't show as steps
// look around: only the camera turns, on top of where you aim; it swings back when the key is let go
const fl={yaw:0,pitch:0},freeLook=()=>{const p=A.player;return !!(held('look')&&!sight&&!binos&&!inside&&p&&p.alive&&!p.foot)};A.keyHeld=held;
function lookDir(dir,dt){if(!freeLook()){fl.yaw=Math.atan2(Math.sin(fl.yaw),Math.cos(fl.yaw));const k=sight||binos||inside?0:Math.exp(-dt/0.06);fl.yaw*=k;fl.pitch*=k;if(Math.abs(fl.yaw)+Math.abs(fl.pitch)<0.002)fl.yaw=fl.pitch=0}
 if(!fl.yaw&&!fl.pitch)return dir;const y=lv.yaw+fl.yaw,q=lv.pitch+fl.pitch;return new T.Vector3(Math.sin(y)*Math.cos(q),Math.sin(q),Math.cos(y)*Math.cos(q))}
const blv={yaw:0,pitch:0};function snapLook(){lv.yaw=look.yaw;lv.pitch=look.pitch}
function followLook(dt){const k=1-Math.exp(-dt/0.012);lv.yaw+=(look.yaw-lv.yaw)*k;lv.pitch+=(look.pitch-lv.pitch)*k;
 if(binos){if(!blv.on){blv.on=true;blv.yaw=bl.yaw;blv.pitch=bl.pitch}blv.yaw+=(bl.yaw-blv.yaw)*k;blv.pitch+=(bl.pitch-blv.pitch)*k}else blv.on=false}
// ---------- input: touch ----------
const joy={id:null,x0:0,y0:0,x:0,y:0},aimT={id:null,x:0,y:0};
// buttons light up while held and always let go, also when the system cancels the touch (notification shade, gesture bar) or the mouse slides off
// drag: the finger holding the button also aims (slide off FIRE or MG to swing the turret); every touch is tracked by its own identifier so a held button never blocks the aim finger
function bindHold(id,on0,off,drag){const b=$(id),on=()=>{if(running&&A.player&&A.player.foot){if(FB[id])FB[id](A.player)}else on0()};let held=0,tid=null,tx=0,ty=0;const dn=()=>{held=1;b.classList.add('down')},up=()=>{tid=null;if(!held)return;held=0;b.classList.remove('down');off&&off()};
 b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();SFX.resume();const t=e.changedTouches[0];if(tid!==null&&held)return;if(t){tid=t.identifier;tx=t.clientX;ty=t.clientY}dn();on()},{passive:false});
 if(drag)b.addEventListener('touchmove',e=>{e.preventDefault();e.stopPropagation();for(const t of e.changedTouches)if(t.identifier===tid){if(aimT.id===null)aimBy(t.clientX-tx,t.clientY-ty);tx=t.clientX;ty=t.clientY}},{passive:false});
 const te=e=>{e.preventDefault();e.stopPropagation();let mine=false;for(const t of e.changedTouches)if(t.identifier===tid)mine=true;if(mine||!e.targetTouches||!e.targetTouches.length)up()};b.addEventListener('touchend',te,{passive:false});b.addEventListener('touchcancel',te,{passive:false});
 b.addEventListener('mousedown',e=>{e.stopPropagation();dn();on()});b.addEventListener('mouseup',e=>{e.stopPropagation();up()});b.addEventListener('mouseleave',up);holdUps.push(up)}
const holdUps=[];
bindHold('bRoof',()=>toggleRoof());FB.bRoof=p=>p.roofUse&&p.roofUse();bindHold('bFire',()=>{if(binos)markAt();else if(roofOn)keys.RF=true;else{if(A.player.v.flame||A.player.v.rockets)keys.FT=true;fireMain()}},()=>{keys.FT=keys.RF=false},1);bindHold('bBino',()=>toggleBinos());bindHold('bExt',()=>extinguish());bindHold('bMG',()=>{keys.MG=true},()=>{keys.MG=false},1);bindHold('bSight',()=>toggleSight());
bindHold('bAmmo',()=>{const L=rounds(A.player),i=L.findIndex(r=>r.on);for(let k=1;k<L.length;k++){const r=L[(i+k)%L.length];if(r.left>0){setAmmo(r);break}}});bindHold('bMap',()=>toggleMap());FB.bMap=()=>toggleMap();FB.bNV=()=>toggleNV();bindHold('bZoom',()=>cycleZoom(1));bindHold('bRepair',()=>repair());bindHold('bSmoke',()=>smoke());bindHold('bInside',()=>toggleInside());bindHold('bHatch',()=>toggleHatch());bindHold('bLight',()=>toggleLight());bindHold('bOut',()=>leaveTank());bindHold('bNV',()=>toggleNV());
bindHold('mUp',()=>adjMils(1));bindHold('mDn',()=>adjMils(-1));bindHold('mUp10',()=>adjMils(10));bindHold('mDn10',()=>adjMils(-10));bindHold('mMode',()=>toggleMils());
const tz=$('touchzone');
// left of 42% drives, the rest aims; a second finger on the same side is ignored instead of hijacking the other control
tz.addEventListener('touchstart',e=>{SFX.resume();for(const t of e.changedTouches){taps[t.identifier]={x:t.clientX,y:t.clientY,t:performance.now()};const left=t.clientX<innerWidth*0.42;if(left&&joy.id===null){joy.id=t.identifier;joy.x0=joy.x=t.clientX;joy.y0=joy.y=t.clientY;showJoy()}else if(!left&&aimT.id===null){aimT.id=t.identifier;aimT.x=t.clientX;aimT.y=t.clientY}}e.preventDefault()},{passive:false});
tz.addEventListener('touchmove',e=>{
 // aim finger lifted while another right-side finger is still down: hand aim to that finger from where it is now (no jump)
 if(aimT.id===null)for(const t of e.changedTouches){if(t.identifier!==joy.id&&taps[t.identifier]&&t.clientX>=innerWidth*0.42){aimT.id=t.identifier;aimT.x=t.clientX;aimT.y=t.clientY;break}}
 for(const t of e.changedTouches){if(t.identifier===joy.id){joy.x=t.clientX;joy.y=t.clientY;showJoy()}else if(t.identifier===aimT.id){aimBy(t.clientX-aimT.x,t.clientY-aimT.y);aimT.x=t.clientX;aimT.y=t.clientY}}e.preventDefault()},{passive:false});
function aimBy(ddx,ddy){if(A.player&&A.player.foot){const v=0.0042*Math.tan(camera.fov*D2R/2)/Math.tan(32.5*D2R)*sel.sens,q=x=>x*Math.min(1.7,0.6+Math.abs(x)/16);A.player.look(q(ddx),q(ddy),v);return}if(binos){const k=binoSens();bl.yaw-=ddx*k;bl.pitch=A.clamp(bl.pitch-ddy*k,-25*D2R,40*D2R);return}const k=0.0030*Math.tan(camera.fov*D2R/2)/Math.tan(35*D2R)*(sight?1.25:1)*sel.sens;const cur=v=>v*Math.min(1.6,0.55+Math.abs(v)/18);look.yaw-=cur(ddx)*k;look.pitch=A.clamp(look.pitch-cur(ddy)*k,-25*D2R,40*D2R)}
const tend=e=>{for(const t of e.changedTouches){const tp=taps[t.identifier];delete taps[t.identifier];
  // in binoculars a quick tap (not a drag) marks the tank under your finger
  if(binos&&tp&&e.type==='touchend'&&Math.hypot(t.clientX-tp.x,t.clientY-tp.y)<14&&performance.now()-tp.t<380){markAt(t.clientX,t.clientY)}if(t.identifier===joy.id){joy.id=null;$('joy').style.display='none'}if(t.identifier===aimT.id)aimT.id=null}};
tz.addEventListener('touchend',tend);tz.addEventListener('touchcancel',tend);
// app switch, notification, alt-tab: drop every held input so the tank doesn't keep driving or the MG keep firing
function releaseAll(){for(const k in keys)keys[k]=false;mouseDown=false;joy.id=null;aimT.id=null;$('joy').style.display='none';for(const u of holdUps)u()}
addEventListener('blur',releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()});
// every full screen button says what it does now
const fsSync=()=>{const on=fsOn(),can=fsCan();for(const b of document.querySelectorAll('.fsb')){b.classList.toggle('hide',!can);const s=b.querySelector('span');if(s)s.textContent=on?' Leave full screen':' Full screen'}$('fs').querySelector('kbd').textContent=touch?'':keyOf('full');const k=$('autoFs'),a=sel.autoFs!==false;k.textContent='Full screen when a match starts: '+(a?'on':'off');k.classList.toggle('on',a)};fsSync();document.addEventListener('fullscreenchange',fsSync);document.addEventListener('webkitfullscreenchange',fsSync);
function showJoy(){const j=$('joy');j.style.display='block';j.style.left=(joy.x0-55)+'px';j.style.top=(joy.y0-55)+'px';const dx=A.clamp(joy.x-joy.x0,-50,50),dy=A.clamp(joy.y-joy.y0,-50,50);$('knob').style.transform=`translate(${dx}px,${dy}px)`}
// big map: tap to place a ranging marker
$('mapcv').addEventListener('pointerdown',e=>{const r=mapCv.getBoundingClientRect();const s=Math.min(r.width,r.height)-8/DPR,ox=(r.width-s)/2,oy=(r.height-s)/2;
 const mx=(e.clientX-r.left-ox)/s*A.SIZE-A.HALF,mz=(e.clientY-r.top-oy)/s*A.SIZE-A.HALF;if(Math.abs(mx)<A.HALF&&Math.abs(mz)<A.HALF)mapMark=[mx,mz]});
$('closemap').addEventListener('click',()=>toggleMap());
// ---------- actions ----------
// hammering the trigger while the loader works: he has opinions
let nagN=0,nagT=-9;function nag(){nagN=A.time-nagT<1.6?nagN+1:1;nagT=A.time;if(nagN>=3){nagN=1;co('spam')}}
function fireMain(){if(!running||RP||!A.player.alive||binos)return;const p=A.player;if(!p.canFireMain()){if(p.reloadT>0.5)nag();if(p.v.cls==='SPA'&&Math.abs(p.speed)>2.2)flash('SPA fires only when stopped or in first gear');return}const shot=p.fireMain();if(shot&&SFX.loadSeq&&p.reloadT>=0.9){if(stopLoad)stopLoad();stopLoad=SFX.loadSeq(p.reloadT,p.v.cal,!!p.v.mag)}if(shot&&inside&&A.interior&&!((p.v.flame||p.ammo==='RKT')&&p.reloadT<0.9)){A.interior.onFire();A.interior.onReloadStart(p.reloadT)}}
let stopLoad=null;function cutLoad(){if(stopLoad){stopLoad();stopLoad=null}}
function repair(){const p=A.player;if(!running||!p.alive)return;if(p.repairT>0)return;
 if(!p.damaged()){flash('Nothing to repair');return}if(p.repairCd>0){flash(`Repair ready in ${Math.ceil(p.repairCd)} s`);return}
 if(p.startRepair()){flash(`Repairing · ${window.PH.repairTime} s`,'good');SFX.reload('fix')}}
A.onRepair=w=>{if(w==='done'){flash('Repaired','good');co('repaired')}};
function setAmmo(r){const p=A.player,a=r.a;if(r.on)return;if(r.alt&&!(r.left>0)){flash('No '+r.n+' left');return}if(a==='AP')p.altOn=!!r.alt;p.ammo=a;if(p.v.rockets||p.v.heMv)buildTicks();p.reloadT=Math.max(p.reloadT,a==='RKT'?A.RKT.gap:p.v.reload*0.5);SFX.reload();$('bAmmo').textContent=r.alt?r.n:a}
function toggleSight(){const p=A.player;if(roofOn&&!binos&&!inside){roofTg=!roofTg;SFX.ui(0);return}if(binos){binos=false;binoPrev=null;sight=true;binoUI();SFX.ui(0);return}const same=!inside&&p.alive&&!p.foot&&!p.milsMode;if(inside)toggleInside();
 if(same){const o=look.yaw,d=dirOf(look.yaw,look.pitch),at=new T.Vector3();if(sight){const e=sightEye(p);at.copy(e).addScaledVector(d,camHit(e,d,1400));for(let i=0;i<4;i++){const c=camBack(p,d);d.copy(at).sub(c).normalize()}}else{aimPoint(p,d,at);d.copy(at).sub(sightEye(p)).normalize()}
  look.yaw=o+Math.atan2(Math.sin(Math.atan2(d.x,d.z)-o),Math.cos(Math.atan2(d.x,d.z)-o));look.pitch=A.clamp(Math.asin(d.y),-25*D2R,40*D2R);snapLook()}
 sight=!sight;SFX.ui(0)}
const dirOf=(y,q)=>new T.Vector3(Math.sin(y)*Math.cos(q),Math.sin(q),Math.cos(y)*Math.cos(q));
// the sight sits on the gun, a little above the bore; where it looks is up to the mouse
function sightEye(p){const m=p.muzzleWorld(),e=m.p.clone().addScaledVector(m.d,-(p.v.gunL+0.4));e.y+=0.15;return e}
// what the middle of the screen covers outside the sight, never nearer than 8 m in front of the tank. Returns the distance from the camera
function aimPoint(p,dir,out,dt){const cp=camPos(p,dir),b=Math.max(0,(p.pos.x-cp.x)*dir.x+(p.pos.y+2.6-cp.y)*dir.y+(p.pos.z-cp.z)*dir.z);out.copy(cp).addScaledVector(dir,b);let t=b+Math.max(8,camHit(out,dir,1400));if(dt!==undefined)t=aimD=ease(aimD,t,dt);out.copy(cp).addScaledVector(dir,t);return t}
// the pivot the bore turns about (see muzzleWorld in units.js): aiming from it is exact, aiming from the moving muzzle made the gun hunt for a near target
function gunBase(p){const v=p.v,m=p.muzzleWorld();return m.p.addScaledVector(m.d,-((v.casemate?v.tur.l/2+0.1:v.tur.l/2)+v.gunL+0.2))}
// ---------- binoculars and marking ----------
function binoUI(){$('bBino').classList.toggle('on',binos);$('bFire').textContent=binos?'MARK':'FIRE';$('bFire').classList.toggle('mark',binos);document.body.classList.toggle('binos',binos)}
function toggleBinos(){const p=A.player;if(!running||RP)return;
 if(!binos){if(!p.alive)return;binoPrev={sight,inside};if(inside&&A.interior){A.interior.exit();inside=false;$('bInside').classList.remove('on')}sight=false;binos=true;bl.yaw=look.yaw;bl.pitch=Math.max(look.pitch,-8*D2R);keys.MG=false}
 else{binos=false;const pv=binoPrev||{};binoPrev=null;sight=!!pv.sight;if(pv.inside&&p.alive)toggleInside()}
 binoUI();SFX.ui(0)}
const _mk=new T.Vector3(),_mc=new T.Vector3();
// mark the enemy tank nearest the given screen spot (default: the centre), if you can actually see it
function markAt(sx,sy){const p=A.player;if(!binos||!p.alive||!camera)return false;if(sx==null){sx=innerWidth/2;sy=innerHeight/2}
 camera.updateMatrixWorld();let best=null,bd=Math.max(56,innerHeight*0.13);_mc.copy(camera.position);
 for(const t of A.tanks){if(!t.alive||t.team===p.team)continue;_mk.set(t.pos.x,t.pos.y+1.4,t.pos.z).project(camera);if(_mk.z>1||Math.abs(_mk.x)>1||Math.abs(_mk.y)>1)continue;
  const x=(_mk.x+1)/2*innerWidth,y=(1-_mk.y)/2*innerHeight,d=Math.hypot(x-sx,y-sy);if(d>=bd)continue;_mk.set(t.pos.x,t.pos.y+1.6,t.pos.z);if(A.los&&!A.los(_mc,_mk))continue;best=t;bd=d}
 if(!best){flash('No tank there to mark');return false}
 marks.set(best,A.time+20);flash(`MARKED · ${best.v.name} · ${Math.round(best.pos.distanceTo(p.pos))} m`,'good');SFX.ui(0);return true}
A.marks=marks;A.markAt=markAt;A.toggleBinos=toggleBinos;A.isBinos=()=>binos;
// red marker over each marked tank in the 3D view, with its range
function drawMarks(c,W,H){if(!marks.size)return;const me=A.player;for(const [t,until] of marks){if(!t.alive||A.time>until){marks.delete(t);continue}
  _mk.set(t.pos.x,t.pos.y+t.v.dim.H+((t.v.tur&&t.v.tur.h)||0)+3.2,t.pos.z).project(camera);if(_mk.z>1||Math.abs(_mk.x)>1.05||Math.abs(_mk.y)>1.05)continue;
  const x=Math.round((_mk.x+1)/2*W),y=Math.round((1-_mk.y)/2*H);const left=until-A.time;c.globalAlpha=left<3&&(A.time*4|0)%2?0.35:1;
  c.fillStyle='#e0281c';c.strokeStyle='rgba(0,0,0,.75)';c.lineWidth=2;c.beginPath();c.moveTo(x-9,y-14);c.lineTo(x+9,y-14);c.lineTo(x,y);c.closePath();c.fill();c.stroke();
  c.font='bold 14px monospace';c.textAlign='center';c.lineJoin='round';c.lineWidth=3;const tx=Math.round(t.pos.distanceTo(me.pos))+' m';c.strokeText(tx,x,y-19);c.fillStyle='#ffd8d0';c.fillText(tx,x,y-19);c.globalAlpha=1}}
// ---------- engine fire ----------
function extCharges(p){for(const k of['extLeft','extCharges','extinguishers','ext'])if(typeof p[k]==='number')return p[k];return null}
function extinguish(){const p=A.player;if(!running||RP||!p||!p.alive||!p.engineFire)return;if(typeof p.extinguish!=='function'){flash('No extinguisher on this tank','bad');return}
 const ok=safe('extinguish',()=>p.extinguish());SFX.ui(0);if(ok){flash('Fire out','good')}else{const n=extCharges(p);flash(n===0?'Extinguisher empty':'Still burning · try again','bad')}}
A.onEngineFire=t=>{if(t&&t.isPlayer)flash('ENGINE FIRE · '+(touch?'tap EXTINGUISH':'press '+keyName(binds.ext[0]||binds.ext[1])),'bad')};
A.onFireOut=t=>{if(t&&t.isPlayer&&t.alive)flash('Fire out','good')};
// ---------- the commander, head and shoulders out of the hatch: an open view all round, but he can be shot ----------
let hatch=0,hatchOn=false,cdrMesh=null,cdrT=0; // hatch: 0 inside .. 1 fully out
const hatchXZ=A.hatchXZ,hatchEye=A.hatchTop;A.cdrBody=()=>cdrMesh; // positions: commander.js
function toggleLight(){const p=A.player;if(!running||RP||!p||!p.alive)return;const k=A.cycleLamp(p);
 if(k===-1){flash('Only the Patton has a searchlight','bad');return}if(k===-2){flash('The searchlight is broken','bad');return}
 SFX.ui(k?1:0);lightUI();flash(['Searchlight off','White light on. Enemies can see it','Infrared on. Only night vision shows it'][k],'good');if(k===2&&A.night()&&!A.nv.on)toggleNV(true)}
// night vision: Starlight for the Americans, an infrared sight for the T-54
function toggleNV(quiet){const p=A.player;if(!running||RP||!p||!p.alive)return;if(p.foot&&A.nvKind(p)!=='star'){flash('No night vision for your side on foot','bad');return}const k=A.nv.toggle(p);if(k===null){flash('No night vision in this war','bad');return}
 SFX.ui(k==='off'?0:1);lightUI();if(quiet)return;if(k!=='off'&&!A.night())flash('Too bright for night vision','bad');else flash(k==='off'?'Night vision off':k==='ir'?'Infrared sight on':'Starlight scope on','good')}
function lightUI(){const p=A.player,b=$('bLight');b.classList.toggle('hide',!A.hasLamp(p));b.classList.toggle('on',!!p.sl);b.textContent=p.slDead?'BROKEN':['LIGHT','WHITE','IR'][p.sl||0];const n=$('bNV');n.classList.toggle('hide',!(A.nvKind(p)&&A.night()&&(!p.foot||A.nvKind(p)==='star')));n.classList.toggle('on',A.nv.on)}
A.onLamp=(t,by)=>{if(t.isPlayer){lightUI();flash('Searchlight shot out!','bad')}else if(by&&by.isPlayer)flash('You shot out their searchlight','good')};
function toggleHatch(quiet){const p=A.player;if(!running||RP||!p)return;if(p.v.rockets&&!hatchOn){if(!quiet)flash('The rocket launcher is over the hatch');return}if(hatchOn){hatchOn=false;$('bHatch').classList.remove('on');if(!quiet)SFX.ui(1);return}
 if(!p.alive||!p.tu)return;if(p.cdrDead){flash('The commander is dead. Nobody can turn out in this tank','bad');return}
 if(binos)toggleBinos();if(inside)toggleInside();sight=false;hatchOn=true;if(p.rider&&A.RG.has(p))A.RG.free(p);$('bHatch').classList.add('on');SFX.ui(1);if(!quiet&&!touch&&A.RG.useable(p)&&keyOf('roof')!=='–')flash(keyOf('roof')+': '+A.RG.has(p).name,'good')}
// climbing in and out: climb.js does the work
function leaveTank(){const p=A.player;if(!running||RP||A.range||!p||p.foot||!p.alive||A.ac130&&A.ac130.on)return;if(A.leaveTank)safe('leaveTank',()=>A.leaveTank());else{flash('Loading…');A.loadFoot().then(ok=>{if(ok)leaveTank();else flash('Did not load, try again','bad')})}}
A.uiLeave=()=>{if(A.callouts)safe('callouts.reset',()=>A.callouts.reset(A.player.team));if(binos)toggleBinos();if(inside)toggleInside();sight=false;hatchOn=false;hatch=0};
A.uiGuide=guide;A.uiSwap=foot=>{A.infCap=A.crowd.cap();sel.foot=foot?A.player.gunKind:null;onSpawn()};
// the machine gun on the roof (roofgun.js): the key turns him out if he is not yet, and gives him the gun once he stands
let roofOn=false,roofK=0,roofTg=false;const roofAim=()=>roofOn&&(roofTg!==(held('mg')&&!bigMap&&!A.rangeOpen)); // zoom: hold the machine gun button (right mouse) or press the sight key; the wheel goes closer still
A.hatchOpen=t=>t===A.player&&hatchOn;
function toggleRoof(){const p=A.player;if(!running||RP||!p||p.foot||!p.alive)return;if(roofOn){roofOff();SFX.ui(1);return}
 if(!A.RG.has(p)){flash('This tank has no roof machine gun','bad');return}if(!A.RG.useable(p)){flash('The roof gun is gone with the turret','bad');return}
 if(!hatchOn){toggleHatch(true);if(!hatchOn)return}roofOn=true;roofTg=false;A.uiRoof();SFX.ui(1);flash(A.RG.has(p).name+(touch?'':': '+keyOf('roof')+' to let go, '+keyOf('mg')+' to zoom'),'good')}
function roofOff(){if(!roofOn)return;roofOn=roofTg=false;keys.RF=false;A.RG.leave();look.pitch=A.clamp(look.pitch,-25*D2R,40*D2R);A.uiRoof()}
function roofTick(p,dir,dt){roofK=A.clamp(roofK+(roofOn&&hatch>0.9?dt:-dt)/0.22,0,1);if(!roofOn)return;if(!hatchOn||!p.alive){roofOff();return}if(!A.RG.mine(p,dir,hatch>0.9&&!A.rangeOpen&&!bigMap&&!freeLook()&&(held('fire')||!!keys.MG||!!keys.RF),dt))roofOff()}
A.uiRoof=()=>{const p=A.player,b=$('bRoof');if(!p)return;b.classList.toggle('hide',p.foot?!(p.roof||A.RG.near4&&A.RG.near4(p)):!A.RG.has(p));b.classList.toggle('on',p.foot?!!p.roof:roofOn);b.textContent=p.foot&&p.roof?'GET DOWN':'ROOF GUN'};
function dropCdr(){if(cdrMesh){A.freeMesh(cdrMesh);cdrMesh=null}}
function hatchTick(dt){const p=A.player;if(hatchOn&&(!p.alive||sight||binos||inside)){hatchOn=false;$('bHatch').classList.remove('on');if(!p.alive||sight||binos||inside)hatch=0}
 hatch=A.clamp(hatch+(hatchOn?dt:-dt)/0.6,0,1);if(!hatch||!p.alive||!p.tu){A.hatchHead=null;dropCdr();return}
 A.hatchHead=hatch>0.5?hatchEye(p,A.hatchHead||new T.Vector3()):null;
 // you see him climb out before the view moves into his eyes
 if(!cdrMesh&&A.poseMesh){cdrMesh=A.poseMesh(p.team,'crew');if(cdrMesh){A.setPose(cdrMesh,0.82,0.05,-0.9,-0.9,0,0)}}
 if(cdrMesh){if(cdrMesh.parent!==p.tu)p.tu.add(cdrMesh);const [x,z,h]=hatchXZ(p);cdrMesh.position.set(x,p.v.tur.h+(h||0)-1.75+0.95*Math.min(1,hatch*1.8),z);cdrMesh.visible=hatch<0.8&&!cdrGone;if(p.cdrDead)A.slump(cdrMesh,cdrT+=dt)}}
let cdrGone=false;A.onCommanderHit=mist=>{hatchOn=false;cdrGone=mist;cdrT=0;$('bHatch').classList.remove('on');A.shake=Math.max(A.shake||0,0.6);flash('Commander killed! Nobody can turn out in this tank now','bad');co('near_miss',{scared:true})};
A.onCdrKill=(t,mist)=>flash(mist?'Enemy commander: red mist':'Enemy commander shot','good');
let inside=false;function toggleInside(){const p=A.player;if(!running||!A.interior)return;if(!inside&&!p.alive)return;
 if(!inside){if(binos){binos=false;binoPrev=null;binoUI()}sight=false;if(!A.interior.enter(p)){flash('No interior for this vehicle yet');return}inside=true;look.yaw=p.yaw+p.tur;look.pitch=0;snapLook()}
 else{A.interior.exit();inside=false;look.yaw=p.yaw+p.tur;look.pitch=0;snapLook();if(p.mesh)p.mesh.visible=true}$('bInside').classList.toggle('on',inside);SFX.ui(0)}
function toggleMap(){bigMap=!bigMap;if(!bigMap)grab();$('bigmap').classList.toggle('hide',!bigMap);if(bigMap){mapCv.width=Math.round(mapCv.clientWidth*DPR);mapCv.height=Math.round(mapCv.clientHeight*DPR);tacImg=null;blitMaps();if(document.exitPointerLock)document.exitPointerLock()}}
function toggleMils(){const p=A.player;if(!p.v.spaTable)return;p.milsMode=!p.milsMode;SFX.ui(0);if(p.milsMode&&!sight)sight=true}
function adjMils(n){const p=A.player;if(!p.v.spaTable||!p.milsMode)return;p.mils=A.RSTATS.clampMils(p,p.mils+n);SFX.ui(0)}
let wasFire=false,flashT=0;function flash(t,cls,sub){const el=$('msg');el.textContent=t;if(sub)el.appendChild(document.createElement('small')).textContent=sub;el.className='msg show '+(cls||'');flashT=2.6}
// ---------- first-time aiming hints: one line each, shown once per player ----------
let hintT=0,hintA=null;function aimHint(p){const el=$('aimhint'),k=sight?'h2':'h1';if(hintA){if(performance.now()>hintT||!p.alive||inside||binos||(hintA==='h1')===sight){hintA=null;el.classList.remove('show')}return}
 if(!p.alive||inside||binos||A.rangeOpen||(sel.aimSeen||{})[k])return;const b=t=>`<b>${t}</b>`;if(!sight&&(touch||Math.abs(look.yaw-p.yaw)<0.03&&Math.abs(look.pitch)<0.03))return;
 const zk=binds.zoom[0]||binds.zoom[1];el.innerHTML=sight?(touch?'':'The mouse moves the picture. ')+'Fire when the black marks reach the middle.':`${b(keyOf('fire'))} ${p.v.flame?'flame':'cannon'} · ${b(keyOf('mg'))} machine gun · ${b('Wheel')} zoom · ${b(keyOf('sight'))} gun sight`;
 hintA=k;hintT=performance.now()+9000;el.classList.add('show');sel.aimSeen=Object.assign({},sel.aimSeen,{[k]:1});save()}
// ---------- reports: hub terms on screen, so it trains you for HLL ----------
A.onReport=r=>{if(r.shooter&&r.shooter.isPlayer&&r.target&&r.target.team!==A.player.team){r.target.barT=4.5;if(A.hits)A.hits.note(r)}const HT=A.hits&&A.hits.text(r,!(r.shooter&&r.shooter.isPlayer));const F=r.face.toUpperCase(),Z=(r.zone||'').toUpperCase();
 if(r.shooter&&r.shooter.isPlayer){
  if(HT)flash(HT[0],HT[2]||'good',HT[1]);else if(r.kind==='penetration')flash(`PEN · ${Z}${r.zone==='engine'||r.spill?' + HULL':''} −${r.dmg}  (${F} ${A.ARC?A.ARC.res(r):r.res+"%"})`,'good');
  else if(r.kind==='track hit')flash(`TRACKS −${r.dmg}  (${F} ${A.ARC?A.ARC.res(r):r.res+"%"})`,'good');
  else if(r.kind==='no pen'&&A.ARC&&A.ARC.on())flash(`BOUNCED · ${F} of ${r.target.v.name}: ${A.ARC.res(r)} is too thick for your ${r.shooter.foot?'rocket':'gun'}${A.ARC.S[r.target.key]&&r.face==='front'?', find a weak spot':''}`,'bad');
  else if(r.kind==='no pen')flash(`NO PEN · ${F} of ${r.target.v.name}: ${r.shooter.foot?'rockets':r.shooter.v.cls==='SPA'?PH.spaClass:r.shooter.v.cls} can't pen it`,'bad');
  else if(r.kind.startsWith('ricochet'))flash(`RICOCHET · ${r.ob}° too flat`,'bad');
  else if(r.kind==='satchel')flash(`SATCHEL · ${r.target.v.name} blown up`,'good');
  else if(r.kind==='HE hit')flash(`HE · ${Z} −${r.dmg} (recon)`,'good');else flash('HE · no effect on armour','bad');hitMarker=0.4}
 if(r.target&&r.target.isPlayer){if(A.hits)A.hits.mine(r);if(HT)flash(HT[0],'bad',HT[1]);else if(r.pen)flash(`HIT · your ${Z}${r.zone==='engine'||r.spill?' + HULL':''} −${r.dmg} from the ${F}`,'bad');else flash(`Bounced off your ${F}`,'');A.shake=Math.max(A.shake||0,0.35)}};
let hitMarker=0;
A.onKill=(t,by)=>{if(t.isPlayer)cutLoad();if(by&&by.isPlayer&&t!==by)t.team===by.team?flash(`FRIENDLY DESTROYED · ${t.v.name}`,'bad'):flash(`DESTROYED · ${t.v.name}`,'good');if(t.isPlayer){setTimeout(()=>{if(!A.player.alive&&!(A.ac130&&A.ac130.on))showDead()},2500)}};
A.onPoint=(p,was)=>{const i=A.M.points.indexOf(p);const L='ABC'[i];if(p.owner)flash(`${sideName(p.owner)} captured ${L}: ${p.name}`+(A.M.points.filter(q=>q.owner===p.owner).length===2?' · hold all three for 2 minutes to win':''),p.owner===A.player.team?'good':'bad')};
A.onTicketsLow=(t,n)=>{const me=t===A.player.team;flash(me?`Only ${n} tickets left. Hold more points!`:`${sideName(t)}: only ${n} tickets left`,me?'bad':'good')};
A.onEnd=e=>{running=false;shutOver();if(A.footOverlay)A.footOverlay(0);if(A.ambience)A.ambience.dispose();if(inside&&A.interior){A.interior.exit();inside=false}SFX.engineStop();if(document.exitPointerLock)document.exitPointerLock();$('end').classList.remove('hide');
 $('endt').textContent=e.win==='draw'?'Draw':e.win===A.player.team?'Victory':'Defeat';$('endw').textContent=(e.win==='draw'?'Points split, ':'')+(e.win==='US'||e.win==='GER'?sideName(e.win)+' ':'')+e.why+'. Kills: '+sideName('US')+' '+(A.score.US||0)+', '+sideName('GER')+' '+(A.score.GER||0)+'.';if(A.press)try{A.press.debrief(e)}catch(x){console.warn('press debrief',x)}};
let deadPts=-1;function showDead(){const d=$('dead'),was=!d.classList.contains('hide'),fi=was?[...d.querySelectorAll('button')].indexOf(document.activeElement):-1;releaseAll();d.classList.remove('hide');setTimeout(()=>{const b=[...d.querySelectorAll('button')].filter(x=>!x.disabled&&x.offsetParent);const f=was?d.querySelectorAll('button')[fi]:b[0];if(f&&(!was||fi>=0))f.focus()},0);deadPts=A.myPoints;deadSig=footSig();footDead();$('dpts').textContent=`You have ${A.myPoints} tank points. Kills and captures earn more.`;
 {const hb=$('dHeavy'),hk=bestHeavy(A.player.team);if(hb){if(!hk)hb.classList.add('hide');else{const c=cost(hk),ok=A.myPoints>=c;hb.classList.remove('hide');hb.disabled=!ok;hb.classList.toggle('lock',!ok);
  hb.innerHTML=`<b>${VEH[hk].tp?'SUPER HEAVY TANK':'HEAVY TANK'}</b><span>${VEH[hk].name} · ${ok?'tap to spawn now':'need '+(c-A.myPoints)+' more'}</span><span class="cost">${c} points · you have ${A.myPoints}</span>`}}}$('dvehs').innerHTML=rosterFor(curEra(),A.player.team).map(k=>{const c=cost(k),ok=c<=A.myPoints;return `<button class="veh${ok?'':' lock'}" data-re="${k}" ${ok?'':'disabled'}><b>${VEH[k].name}</b><span>${window.vehClass(VEH[k])}</span><span class="cost">${c?c+' points':'Free'}</span></button>`}).join('');if(document.exitPointerLock)document.exitPointerLock()}
// ---------- sight range ticks from the real ballistics (drop below the bore line) ----------
let ticks=[];
function buildTicks(){const v=A.player.v;ticks=[];const mv=v.rockets&&A.player.ammo==='RKT'?A.RKT.mv:v.heMv?A.RSTATS.mv(A.player,A.player.ammo):v.mv;for(let r=200;r<=1600;r+=200){let x=0,y=0,vx=mv,vy=0,t=0;while(x<r&&t<8){const h=0.005;vy-=9.81*h;vx*=1-0.02*h;vy*=1-0.02*h;x+=vx*h;y+=vy*h;t+=h}ticks.push({r,ang:Math.atan2(-y,r)})}}
let fovNow=0,fovMode=0;function fovFor(){const v=A.player.v;return (v.sight==='TZF'?28:v.sight==='TSH'?18:24)/zoom}
// crisp reticle: everything in device pixels, snapped to whole pixels, the same thin line at every zoom; a faint halo under lines and numbers
// so the black reticle still reads on dark grass, trees and smoke. Only main range marks: labelled every 400 m, short unlabelled ones between.
function reticle(c,DW,DH,lw,halo){const G=[];const hw=Math.floor(lw/2);
 const api={
  rect:(x,y,w,h)=>G.push(['r',Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))]),
  hl:(x0,x1,y)=>api.rect(Math.min(x0,x1),Math.round(y)-hw,Math.abs(x1-x0),lw),
  vl:(x,y0,y1)=>api.rect(Math.round(x)-hw,Math.min(y0,y1),lw,Math.abs(y1-y0)),
  poly:(P,fill)=>G.push(['p',P.map(q=>[Math.round(q[0])+(lw%2?0.5:0),Math.round(q[1])+(lw%2?0.5:0)]),fill]),
  dot:(x,y,r)=>G.push(['d',Math.round(x),Math.round(y),r]),
  text:(t,x,y,al)=>G.push(['t',t,Math.round(x),Math.round(y),al||'left']),
  draw:(ink,font)=>{c.font=font;c.textBaseline='middle';c.lineJoin='round';c.lineCap='butt';
   for(const pass of[0,1]){const h=pass===0;if(h&&!halo)continue;c.fillStyle=h?halo:ink;c.strokeStyle=h?halo:ink;
    for(const g of G){if(g[0]==='r'){const e=h?Math.max(1,Math.round(lw*0.75)):0;c.fillRect(g[1]-e,g[2]-e,g[3]+2*e,g[4]+2*e)}
     else if(g[0]==='p'){c.lineWidth=h?lw+2*Math.max(1,Math.round(lw*0.75)):lw;c.beginPath();g[1].forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));if(g[2]){c.closePath();c.fill()}c.stroke()}
     else if(g[0]==='d'){c.beginPath();c.arc(g[1],g[2],g[3]+(h?lw*0.75:0),0,7);c.fill()}
     else{c.textAlign=g[4];if(h){c.lineWidth=Math.max(2,lw*2);c.strokeText(g[1],g[2],g[3])}else c.fillText(g[1],g[2],g[3])}}}}};return api}
const SIGHT_INK='#0c0c0a',SIGHT_HALO='rgba(232,226,204,.42)';
function drawSight(c,W,H){const v=A.player.v,p=A.player;const u=DPR;
 c.save();c.setTransform(1,0,0,1,0,0);const DW=Math.round(W*u),DH=Math.round(H*u);
 const R=Math.round(Math.min(DW,DH)*0.46),cx=Math.round(DW/2),cy=Math.round(DH/2);
 c.fillStyle='#000';c.beginPath();c.rect(0,0,DW,DH);c.arc(cx,cy,R,0,Math.PI*2,true);c.fill();
 c.strokeStyle='#111';c.lineWidth=6*u;c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.stroke();
 c.beginPath();c.arc(cx,cy,R-1,0,7);c.clip();
 const k=(DH/2)/Math.tan(camera.fov*D2R/2);const px=a=>Math.tan(a)*k;const mil=px(2*Math.PI/6400);
 camera.updateMatrixWorld();const ex=cx,ey=cy,gd=_mk.copy(p.muzzleWorld().d).transformDirection(camera.matrixWorldInverse),ahead=gd.z<-0.2;let ox=gd.x,oy=-gd.y;if(ahead){ox*=k/-gd.z;oy*=k/-gd.z}else{const n=Math.hypot(ox,oy)||1;ox*=R*9/n;oy*=R*9/n}
 const off=Math.hypot(ox,oy);gunM.x=ahead?ox/(DW/2):9;gunM.y=ahead?-oy/(DH/2):9;drawMarksAt(Math.round(ex+ox),Math.round(ey+oy),ahead&&off<R*2.2);
 // still swinging round: a small ring where you aim, and an arrow at the edge once the gun is out of the picture
 const show=A.clamp((off/u-5)/12,0,1);if(show>0){for(const [w,s] of [[4,`rgba(0,0,0,${0.35*show})`],[1.8,`rgba(140,255,140,${0.95*show})`]]){c.strokeStyle=s;c.lineWidth=w*u;c.beginPath();c.arc(ex,ey,7*u,0,7);c.stroke()}}
 if(off>R*0.85){const dx=ox/off,dy=oy/off,x=ex+dx*R*0.93,y=ey+dy*R*0.93,a=15*u,b=12*u;for(const [w,s] of [[7,'rgba(0,0,0,.6)'],[3.5,'#ffcc4d']]){c.strokeStyle=s;c.lineWidth=w*u;c.lineJoin='round';c.beginPath();c.moveTo(x-dx*a-dy*b,y-dy*a+dx*b);c.lineTo(x,y);c.lineTo(x-dx*a+dy*b,y-dy*a-dx*b);c.stroke()}}
 function drawMarksAt(cx,cy,seen){if(!seen)return;
 const lw=Math.max(1,Math.round(1.5*u)),fs=Math.round(16*u),g=reticle(c,DW,DH,lw,SIGHT_HALO),U=n=>Math.round(n*u);
 // range marks from the ballistic drop: 400/800/1200/1600 m long and labelled, 200/600/1000/1400 m short; skip any that would crowd the one above
 const rangeMarks=(x0,long,short,mode,clear)=>{const drawn=[];let lastLab=-1e9;
  for(const pass of[0,1])for(const t of ticks){const y=cy+px(t.ang),major=t.r%400===0;if(major!==(pass===0)||y>ey+R-fs||y-cy<clear)continue;
   if(drawn.some(d=>Math.abs(d-y)<U(major?5:7)))continue;drawn.push(y);const L=major?long:short;const c0=mode==='center'?Math.round(x0-L/2):x0;g.hl(c0,c0+L,y);
   if(major&&y-lastLab>fs*1.15&&y-cy>U(6)){g.text(String(t.r/100),(mode==='center'?x0+long/2:x0+long)+U(5),y,'left');lastLab=y}}};
 if(v.sight==='TZF'){ // German-style: pointed triangles, lead triangles at 4 mil steps, range scale at left
  const tri=(x,y,s2)=>g.poly([[x,y],[x-s2,y+s2*2],[x+s2,y+s2*2]],true);
  tri(cx,cy,U(9));const st=4*mil>=U(14)?1:8*mil>=U(14)?2:12*mil>=U(18)?3:4;for(let i=st;i<=3;i+=st){tri(cx-i*4*mil,cy,U(5));tri(cx+i*4*mil,cy,U(5))}
  const bar=Math.max(4*mil*3.6,U(30));g.hl(ex-R,cx-bar,cy+U(18));g.hl(cx+bar,ex+R,cy+U(18));if(ey+R>cy+U(26))g.vl(cx,cy+U(26),ey+R);
  const sx=Math.round(cx-R*0.62);rangeMarks(sx,U(16),U(8),'left',U(3));g.text('m×100',sx,cy-U(14),'left')}
 else if(v.sight==='TSH'){ // Soviet TSh-style: centre chevron, lead chevrons on the horizontal, drop marks under it, a range scale up left and a stadia curve down left
  const chev=(x,y,s2,f)=>g.poly([[x-s2,y+s2*1.25],[x,y],[x+s2,y+s2*1.25]],f);
  chev(cx,cy,U(12),false);g.vl(cx,cy+U(17),cy+U(24));
  const st=4*mil>=U(16)?1:8*mil>=U(16)?2:0;if(st)for(let i=st;i<=4;i+=st){for(const sg of[-1,1]){const x=cx+sg*i*4*mil;if(Math.abs(x-cx)>R*0.8)continue;chev(x,cy,U(i%2?4:6),false)}}
  const gap=Math.max(4*mil*4.6,U(64));g.hl(ex-R,cx-gap,cy);g.hl(cx+gap,ex+R,cy);g.vl(cx-gap,cy-U(5),cy+U(5));g.vl(cx+gap,cy-U(5),cy+U(5));
  rangeMarks(cx,U(14),U(6),'center',U(28));
  // fixed range scale (hundreds of metres), two columns like the AP / HE scales on the real sight
  const sx=Math.round(cx-R*0.5),sy=Math.round(cy-R*0.62),sh=Math.round(R*0.42);g.vl(sx,sy,sy+sh);g.vl(sx+U(30),sy,sy+sh);
  for(let i=0;i<=10;i++){const y=sy+sh*i/10;g.hl(sx-U(i%2?3:6),sx,y);g.hl(sx+U(30),sx+U(30)+U(i%2?3:6),y);if(i%2===0&&i){g.text(String(i*2),sx-U(9),y,'right')}}
  g.text('БР',sx,sy-U(10),'center');g.text('ОФ',sx+U(30),sy-U(10),'center');
  // stadiametric rangefinder for a 2.7 m tall target: the gap between the base line and the curve is the target's height at that range
  const bx0=Math.round(cx-R*0.6),bx1=Math.round(cx-R*0.1),by=Math.round(cy+R*0.5);g.hl(bx0,bx1,by);const curve=[];
  for(let r=400;r<=2000;r+=100){const x=bx0+(bx1-bx0)*(r-400)/1600,h=Math.min(R*0.4,px(2.7/r));curve.push([x,by-h]);if(r%400===0){g.vl(x,by,by+U(4));if(r%800===400)g.text(String(r/100),x,by+U(13),'center')}}
  g.poly(curve,false)}
 else{ // US-style: crosshair with range marks below centre and lead ticks every 4 mils
  g.hl(ex-R,ex+R,cy);if(cy-R*0.15>ey-R)g.vl(cx,ey-R,cy-R*0.15);
  g.poly([[cx-U(11),cy+U(14)],[cx,cy],[cx+U(11),cy+U(14)]],false);g.dot(cx,cy,Math.max(2,2.4*u));
  // lead ticks every 4 mils (every 8 when the low zoom would crowd them), long ones every 8
  const st=4*mil>=U(10)?1:8*mil>=U(10)?2:0;if(st)for(let i=-4;i<=4;i+=st){if(!i)continue;const x=cx+i*4*mil;if(Math.abs(x-cx)>R)continue;const big=i%2===0;g.vl(x,cy-U(big?7:4),cy+U(big?7:4))}
  rangeMarks(cx,U(22),U(10),'center',U(17))}
 g.draw(SIGHT_INK,`bold ${fs}px monospace`)}
 c.restore();
 if(p.v.spaTable){const pm=Math.round(p.pitchH*6400/(2*Math.PI));const r=Math.round(A.RSTATS.range(p,p.mils));
  $('milsread').innerHTML=p.milsMode?`<b>${p.mils}</b> mils → ${r} m<br><small>hull pitch ${pm>0?'+':''}${pm} mils</small>`:'Direct fire<br><small>tap MILS for indirect</small>'}}
// binocular view: two overlapping round fields with soft edges, a simple mil scale (5 mil steps, numbered every 10)
function drawBinos(c,W,H){const u=DPR;c.save();c.setTransform(1,0,0,1,0,0);const DW=Math.round(W*u),DH=Math.round(H*u);
 const r=Math.round(Math.min(DH*0.5,DW*0.29)),cy=Math.round(DH/2),o=Math.round(r*0.74),cx=Math.round(DW/2);
 c.fillStyle='#000';c.fillRect(0,0,DW,DH);c.globalCompositeOperation='destination-out';
 for(const x of[cx-o,cx+o]){const gr=c.createRadialGradient&&c.createRadialGradient(x,cy,r*0.86,x,cy,r);if(gr&&gr.addColorStop){gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr}else c.fillStyle='#000';c.beginPath();c.arc(x,cy,r,0,7);c.fill()}
 c.globalCompositeOperation='source-over';
 const k=(DH/2)/Math.tan(camera.fov*D2R/2);const mil=Math.tan(2*Math.PI/6400)*k;const lw=Math.max(1,Math.round(1.25*u)),fs=Math.round(15*u),U=n=>Math.round(n*u);
 const g=reticle(c,DW,DH,lw,SIGHT_HALO);const span=Math.min(50,Math.floor((o+r*0.8)/mil/10)*10);
 g.hl(cx-span*mil,cx+span*mil,cy);for(let m=-span;m<=span;m+=5){const x=cx+m*mil,big=m%10===0;g.vl(x,cy-U(big?(m?9:14):5),cy);if(big&&m&&Math.abs(m)%20===0)g.text(String(Math.abs(m)/10),x,cy-U(19),'center')}
 g.vl(cx,cy,cy+20*mil);for(let m=5;m<=20;m+=5)g.hl(cx-U(m%10?4:7),cx+U(m%10?4:7),cy+m*mil);
 g.draw(SIGHT_INK,`bold ${fs}px monospace`);
 c.font=`${U(17)}px VT323,monospace`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=U(3);c.strokeStyle='rgba(0,0,0,.6)';const hint='6× · '+(touch?'tap a tank or MARK':'click or Space to mark')+' · '+(touch?'BINOCS':'B')+' to close';c.strokeText(hint,cx,cy+Math.round(r*0.74));c.fillStyle='rgba(240,234,212,.9)';c.fillText(hint,cx,cy+Math.round(r*0.74));
 c.restore()}
// ---------- maps ----------
// tac map in the HLL style: paper, fields, roads, rivers, buildings, grid A1-F6, points; drawn once per size and cached
const DPR=Math.min(2,window.devicePixelRatio||1);
function line(c,P,X,Z){c.beginPath();P.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1])));c.stroke()}
function drawTac(c,S,full){const M=A.M,k=S/A.SIZE,X=x=>(x+A.HALF)*k,Z=z=>(z+A.HALF)*k,u=S/600;
 c.fillStyle='#d9d0b1';c.fillRect(0,0,S,S);
 // field patchwork, like the terrain
 for(let fx=0;fx<A.SIZE;fx+=68)for(let fz=0;fz<A.SIZE;fz+=58){const r=((Math.floor(fx/68)*73856093)^(Math.floor(fz/58)*19349663))>>>0;c.fillStyle=['#d3cba9','#cfc9a1','#dad2b2','#c9c59b','#d6ccab'][r%5];c.fillRect(fx*k,fz*k,68*k+1,58*k+1)}
 if(A.iwo)A.iwoTac(c,S);
 for(const P of M.flood){c.fillStyle='#aeb48c';c.beginPath();P.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1])));c.fill()}
 c.fillStyle='rgba(74,98,48,.45)';for(const t of A.trees){if(!t.down){c.beginPath();c.arc(X(t.x),Z(t.z),Math.max(1,2.6*k),0,7);c.fill()}}
 c.lineCap='round';c.lineJoin='round';
 for(const P of M.pools||[]){c.fillStyle='#6f8f9b';c.beginPath();P.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1])));c.fill()}
 for(const r of M.rivers){c.strokeStyle='#6f8f9b';c.lineWidth=Math.max(2,r.w*k);line(c,r.pts,X,Z)}
 for(const r of M.roads){c.strokeStyle='#6f5a3e';c.lineWidth=Math.max(2,8*k)+1.5*u;line(c,r,X,Z);c.strokeStyle='#b39a6c';c.lineWidth=Math.max(1,8*k);line(c,r,X,Z)}
 for(const r of M.rails){c.strokeStyle='#2f2a25';c.lineWidth=2*u;line(c,r,X,Z);c.strokeStyle='#d9d0b1';c.setLineDash([4*u,4*u]);c.lineWidth=1*u;line(c,r,X,Z);c.setLineDash([])}
 for(const o of A.solids){if(!o.alive&&!o.rubble)continue;c.fillStyle=o.rubble?'#9a9080':o.kind==='landmark'?'#4a4039':o.kind==='bunker'?'#5d5d58':o.kind==='wall'?'#7d7466':'#6d6152';
  const bw=Math.max(o.kind==='wall'?1:2.6*u,o.hx*2*k),bh=Math.max(o.kind==='wall'?1:2.6*u,o.hz*2*k);c.save();c.translate(X(o.x),Z(o.z));c.rotate(-o.yaw);c.fillRect(-bw/2,-bh/2,bw,bh);c.restore()}
 if(full){c.strokeStyle='rgba(30,26,20,.55)';c.lineWidth=1.2*u;for(let i=1;i<6;i++){c.beginPath();c.moveTo(i*S/6,0);c.lineTo(i*S/6,S);c.stroke();c.beginPath();c.moveTo(0,i*S/6);c.lineTo(S,i*S/6);c.stroke()}
  c.fillStyle='rgba(30,26,20,.85)';c.font=`bold ${Math.round(15*u)}px monospace`;c.textAlign='left';
  for(let i=0;i<6;i++)for(let j=0;j<6;j++)c.fillText('ABCDEF'[i]+(j+1),i*S/6+5*u,j*S/6+17*u);
  c.font=`${Math.round(13*u)}px sans-serif`;c.textAlign='center';
  for(const p of M.pois){c.fillStyle='rgba(255,250,235,.7)';const w=c.measureText(p[2]).width+8*u;c.fillRect(X(p[0])-w/2,Z(p[1])-12*u,w,16*u);c.fillStyle='#2a251d';c.fillText(p[2],X(p[0]),Z(p[1]))}}
 c.strokeStyle='#2a251d';c.lineWidth=2*u;c.strokeRect(0,0,S,S)}
function drawMapLayer(c,S,full){const M=A.M,k=S/A.SIZE,X=x=>(x+A.HALF)*k,Z=z=>(z+A.HALF)*k,u=S/600;const me=A.player;
 if(A.EDGE&&A.EDGE.on&&!A.range){const w=X(-A.EDGE.line),L=S-2*w;c.fillStyle='rgba(60,14,10,.34)';c.fillRect(0,0,S,w);c.fillRect(0,S-w,S,w);c.fillRect(0,w,w,L);c.fillRect(S-w,w,w,L);c.strokeStyle='#b3261a';c.lineWidth=(full?2:1.4)*u;c.strokeRect(w,w,L,L)}
 M.points.forEach((p,i)=>{const r=Math.max(full?16*u:7,45*k);c.fillStyle=p.owner==='US'?'rgba(60,110,200,.6)':p.owner==='GER'?'rgba(200,64,52,.6)':'rgba(240,238,228,.65)';
  c.strokeStyle='#1d1a15';c.lineWidth=(full?2.5:1.5)*u;c.beginPath();c.arc(X(p.x),Z(p.z),r,0,7);c.fill();c.stroke();
  c.fillStyle='#14120e';c.textAlign='center';c.font=`bold ${Math.round(full?24*u:Math.max(11,S/14))}px monospace`;c.fillText('ABC'[i],X(p.x),Z(p.z)+(full?8:4)*u);
  if(full){c.font=`bold ${Math.round(14*u)}px sans-serif`;const t=p.name;const w=c.measureText(t).width+10*u;c.fillStyle='rgba(20,18,14,.75)';c.fillRect(X(p.x)-w/2,Z(p.z)+r+4*u,w,19*u);c.fillStyle='#fff';c.fillText(t,X(p.x),Z(p.z)+r+18*u)}});
 for(const tm of['US','GER']){const h=M.hq[tm];const s=(full?9:4)*u;c.fillStyle=tm==='US'?'#3d6fbf':'#bf4637';c.fillRect(X(h[0])-s,Z(h[1])-s,2*s,2*s);
  if(full){c.fillStyle='#14120e';c.font=`bold ${Math.round(13*u)}px sans-serif`;c.fillText(tm==='US'?(curAllies()==='AUS'?'1 ATF HQ':curAllies()==='UK'?'UK HQ':curAllies()==='SOV'?'SOV HQ':'US HQ'):curAxis()==='JPN'?'JPN HQ':'GER HQ',X(h[0]),Z(h[1])-s-4*u)}}
 for(const t of A.tanks){if(!t.alive)continue;let show=t.team===me.team||marks.has(t);if(!show){for(const f of A.tanks)if(f.alive&&f.team===me.team&&f.pos.distanceTo(t.pos)<260){show=true;break}}if(!show)continue;
  const s=(t===me?(full?13:7):(full?9:5))*u;c.save();c.translate(X(t.pos.x),Z(t.pos.z));c.rotate(-t.yaw+Math.PI);
  c.fillStyle=t===me?'#ffd21f':t.team===me.team?'#2f66c4':'#d0392b';c.strokeStyle='#111';c.lineWidth=1.5*u;c.beginPath();c.moveTo(0,-s);c.lineTo(s*0.7,s*0.8);c.lineTo(-s*0.7,s*0.8);c.closePath();c.fill();c.stroke();c.restore()}
 if(me.foot){const s=(full?12:7)*u;c.save();c.translate(X(me.pos.x),Z(me.pos.z));c.rotate(-me.yaw+Math.PI);c.fillStyle='#ffd21f';c.strokeStyle='#111';c.lineWidth=1.5*u;c.beginPath();c.moveTo(0,-s);c.lineTo(s*0.7,s*0.8);c.lineTo(0,s*0.35);c.lineTo(-s*0.7,s*0.8);c.closePath();c.fill();c.stroke();c.restore();
  for(const q of A.inf){if(!q.alive||q.team!==me.team)continue;c.fillStyle='#2f66c4';c.beginPath();c.arc(X(q.x),Z(q.z),(full?3.4:2.4)*u,0,7);c.fill()}}
 for(const [t] of marks){if(!t.alive)continue;const s=full?15*u:Math.max(6*DPR,S/24);c.strokeStyle='#e0281c';c.lineWidth=(full?3:2)*u;c.beginPath();c.arc(X(t.pos.x),Z(t.pos.z),s,0,7);c.stroke()}
 if(full){// where you're looking
  const a=me.foot?me.yaw:look.yaw;c.strokeStyle='rgba(255,210,31,.8)';c.lineWidth=2*u;c.beginPath();c.moveTo(X(me.pos.x),Z(me.pos.z));c.lineTo(X(me.pos.x+Math.sin(a)*200),Z(me.pos.z+Math.cos(a)*200));c.stroke()}
 if(full&&mapMark){const d=Math.hypot(mapMark[0]-me.pos.x,mapMark[1]-me.pos.z);c.strokeStyle='#111';c.lineWidth=2*u;c.setLineDash([6*u,5*u]);c.beginPath();c.moveTo(X(me.pos.x),Z(me.pos.z));c.lineTo(X(mapMark[0]),Z(mapMark[1]));c.stroke();c.setLineDash([]);
  c.fillStyle='#111';c.beginPath();c.arc(X(mapMark[0]),Z(mapMark[1]),6*u,0,7);c.fill();let txt=Math.round(d)+' m';
  if(me.v.spaTable){const s2=A.RSTATS.span(me);txt+=d<s2[0]||d>s2[1]?' (out of SPA range)':' = '+Math.round(A.RSTATS.mils(me,d))+' mils'}
  const gx=Math.floor((mapMark[0]+A.HALF)/(A.SIZE/6)),gz=Math.floor((mapMark[1]+A.HALF)/(A.SIZE/6));$('range').textContent=txt+' · '+'ABCDEF'[A.clamp(gx,0,5)]+(A.clamp(gz,0,5)+1)}
 else if(full)$('range').textContent='Tap the map to range a spot'}
let tacSmall=null,tacKey='';
function blitMaps(){const S=miniCv.width;if(S<10)return;
 if(!tacSmall||tacKey!==S+'|'+A.mapKey){tacSmall=document.createElement('canvas');tacSmall.width=tacSmall.height=S;drawTac(tacSmall.getContext('2d'),S,false);tacKey=S+'|'+A.mapKey}
 nctx.drawImage(tacSmall,0,0);drawMapLayer(nctx,S,false);
 if(bigMap&&mapCv.width>10){const W=mapCv.width,H=mapCv.height,s=Math.min(W,H)-8;if(!tacImg||tacImg.width!==s)rebuildBig(s);
  mctx.fillStyle='#24231e';mctx.fillRect(0,0,W,H);mctx.save();mctx.translate((W-s)/2,(H-s)/2);mctx.drawImage(tacImg,0,0);drawMapLayer(mctx,s,true);mctx.restore()}}
function rebuildBig(s){tacImg=document.createElement('canvas');tacImg.width=tacImg.height=s;drawTac(tacImg.getContext('2d'),s,true)}
// refresh the cached map now and then so destroyed buildings and fallen trees show
setInterval(()=>{if(running){tacSmall=null;if(bigMap)tacImg=null}},8000);
// ---------- HUD ----------
// big prompts for what needs doing right now, with the key that does it
let promptH='';function prompts(p){const L=[],k=(a,t)=>touch?`tap <kbd>${t}</kbd>`:`press <kbd>${keyOf(a)}</kbd>`,H=p.hp,V=p.v.hp;if(p.alive&&!RP){
  if(p.engineFire){const n=extCharges(p);L.push(['fire',n===0?'FIRE! No extinguisher left':p.extCd>0?`FIRE! Extinguisher ready in ${Math.ceil(p.extCd)} s`:`FIRE! ${k('ext','EXTINGUISH')} for the extinguisher`])}
  if(p.repairT<=0){const w=H.track<=0?'TRACKS BROKEN':H.engine<=0?'ENGINE KNOCKED OUT':p.immobile?'CAN\'T MOVE':p.turretOut?'TURRET KNOCKED OUT':'';const hurt=w||['engine','track','turret'].some(z=>H[z]<V[z]*0.5)&&'DAMAGED';
   if(hurt&&(w||p.repairCd<=0))L.push([w?'':'low',`${hurt}: ${p.repairCd>0?`repair ready in ${Math.ceil(p.repairCd)} s`:k('repair','REPAIR')+' to repair'}`])}
  if(sight&&p.v.casemate&&Math.abs(Math.atan2(Math.sin(p.aimYaw-p.yaw),Math.cos(p.aimYaw-p.yaw)))>10.5*D2R)L.push(['low','GUN AT ITS STOP: turn the tank']);
 const mh=p.v.heShells||p.v.munitions||30;if(p.v.flame){if(p.restock)L.push(['ok','REFUELLING THE FLAMETHROWER']);else if(p.heLeft<=mh*0.2)L.push(['low','LOW ON FUEL: refill at a base you hold'])}
  else if(p.restock)L.push(['ok',`RESTOCKING SHELLS · AP ${p.apLeft}/${p.v.apShells} · HE ${p.heLeft}/${mh}`]);
  else if(p.apLeft<=p.v.apShells*0.2||p.heLeft===0&&p.ammo==='HE')L.push(['low','LOW ON SHELLS: restock at a base you hold'])}
 if(A.ac130&&A.ac130.canCall()&&!RP)L.push(['ok',`AC-130 GUNSHIP READY: ${k('gunship','AC-130')} (${A.ac130.cost} points)`]);
 const h=L.map(([c,t])=>`<div class="${c}">${t}</div>`).join('');if(h!==promptH)$('prompt').innerHTML=promptH=h}
A.onRestock=()=>{flash('Shells restocked','good');SFX.reload();co('restocked')};
A.onInfKill=s=>{if(!s||!A.player||s.team!==A.player.team)co('inf_kill')}; // no cheering for one of your own (tk.js)
function bars(){const p=A.player,v=p.v;prompts(p);let h='';for(const z of['hull','turret','engine','track']){const f=p.hp[z]/v.hp[z];h+=`<div class="bar"><span>${z[0].toUpperCase()+z.slice(1)}</span><i style="width:${Math.round(f*100)}%" class="${f<0.35?'lo':''}"></i><em>${Math.round(p.hp[z])}</em></div>`}
 if(A.REAL&&A.REAL.on&&p.v.hp.turret!==undefined&&!p.fly)h=A.REAL.state(p);if(A.REAL)A.REAL.seats(p);$('bars').innerHTML=h;$('status').textContent=!p.alive?'DESTROYED':p.engineFire?'ENGINE FIRE'+(touch?' · EXTINGUISH':' · press '+keyName(binds.ext[0]||binds.ext[1])):p.repairT>0?`REPAIRING ${Math.ceil(p.repairT)} s`:p.immobile?'IMMOBILISED · press REPAIR':p.v.pct&&p.hp.track<=0?'TRACKS BROKEN · first gear only · press REPAIR':p.turretOut?(p.v.pct?'TURRET DAMAGED · slow traverse, no coax':'TURRET KNOCKED OUT'):'';
 $('pts2').textContent=`Tank points ${A.myPoints}`;{const eb=$('bExt');if(eb){const on=!!(p.alive&&p.engineFire);eb.classList.toggle('hide',!on);if(on){const n=extCharges(p);eb.textContent='EXTINGUISH'+(n!=null?' '+n:'')}}}
 if(!p.alive&&(deadPts!==A.myPoints||deadSig!==footSig())&&!$('dead').classList.contains('hide'))showDead();$('bRepair').classList.toggle('dim',!p.damaged()||p.repairCd>0);$('bSmoke').textContent='SMOKE '+p.smokeLeft;$('bSmoke').classList.toggle('dim',p.smokeLeft<=0);
 $('ammo').innerHTML=roofOn?A.RG.text(p):v.flame?`<b class="on">FUEL ${p.heLeft<=0?'EMPTY':p.reloadT>0.5?'REFILLING':Math.ceil(Math.min(p.mag,p.heLeft)/v.mag*100)+'%'}</b> <small>spare ${Math.max(0,Math.ceil((p.heLeft-p.mag)/v.mag))}</small>`:`${roundsHud(p)}${v.mag?` <small>mag ${p.mag}/${v.mag}</small>`:''}`;
 $('rel').style.width=Math.round((v.flame&&p.reloadT<=0.5?Math.min(p.mag,p.heLeft)/v.mag:1-p.reloadT/(v.mag&&p.mag!==v.mag?1/v.rof:v.reload))*100)+'%';$('spd').textContent=Math.round(Math.abs(p.speed)*3.6)+' km/h';matchHud(p)}
// points, clock, hold countdown and kill feed: the same in a tank and on foot
function matchHud(p){const P=A.M.points;$('pts').innerHTML=P.map((q,i)=>`<div class="pt ${q.owner==='US'?'us':q.owner==='GER'?'ger':''}"><b>${'ABC'[i]}</b><i style="width:${Math.round(Math.abs(q.prog)*100)}%;background:${q.prog>0?'#5b8fd8':'#d8574a'}"></i></div>`).join('');
 const tl=Math.max(0,A.timeLeft);$('clock').textContent=Math.floor(tl/60)+':'+String(Math.floor(tl%60)).padStart(2,'0');
 A.ticketHud($('tickets'),p,sideName);
 {const h=A.hold,el=$('hold'),mine=h&&h.team===p.team;el.classList.toggle('hide',!h);if(h){const s=Math.ceil(Math.max(0,h.left));el.className=mine?'good':'bad';el.textContent=(mine?'Hold A, B and C to win: ':'Take a point back or lose: ')+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}}
 $('feed').innerHTML=A.feed.filter(f=>A.time-f.t<9).map(f=>`<div class="${f.team==='US'?'us':'ger'}">${f.txt}</div>`).join('')}
// how fast the turret really turns, for the motor sound
let tsYaw=0,tsF=0;function turretSnd(p,dt){if(!SFX.turret||!(dt>0))return;const d=Math.atan2(Math.sin(p.tur-tsYaw),Math.cos(p.tur-tsYaw));tsYaw=p.tur;const f=p.alive?Math.min(1.2,Math.abs(d)/dt/(p.v.trav*D2R)):0;tsF+=(f-tsF)*(1-Math.exp(-dt/0.08));SFX.turret(tsF,p.v.cls==='Heavy')}
// a badge floating over each point: letter, holder's color (blue Allies, red Germans/NVA, white nobody), capture ring and distance. The next one
// your side can take is bigger with a pulsing outline. Off screen it waits at the edge with an arrow. Never drawn in the gun sight or
// binoculars, and one near the crosshair or the gun marker slides up out of the way
const _pp=new T.Vector3(),_pv=new T.Vector3(),ptUp=[0,0,0],ptBox=[];
function drawPoints(c,W,H,dt){const M=A.M,me=A.player;if(!M||!M.points||A.range)return;ptBox.length=0;if(me&&me.medJ&&me.medJ.st==='last')return;camera.updateMatrixWorld();const top=touch?106:140,gx=(gunM.x+1)/2*W,gy=(1-gunM.y)/2*H;c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 M.points.forEach((p,i)=>{const go=A.canCapture(me.team,i),r=go?17:13,y0=p.y===undefined?A.H(p.x,p.z):p.y;_pp.set(p.x,y0+14,p.z);_pv.copy(_pp).applyMatrix4(camera.matrixWorldInverse);const back=_pv.z>-1;_pp.project(camera);
  let x=(_pp.x+1)/2*W,y=(1-_pp.y)/2*H,edge=0;const mx=r+14;if(back||x<mx||x>W-mx){edge=(back?_pv.x:x-W/2)<0?-1:1;x=edge<0?mx:W-mx;y=H*0.36}
  let up=0;if(!edge)for(const [qx,qy] of [[W/2,H/2],[gx,gy]])if(Math.abs(x-qx)<r+42&&y+r+22>qy-40&&y-r<qy+40)up=Math.max(up,y+r+22-(qy-40));
  ptUp[i]+=(up-ptUp[i])*(1-Math.exp(-dt/0.1));y=Math.max(top,Math.min(H*0.7,y-ptUp[i]));for(let k=0;k<3;k++)for(const q of ptBox)if(Math.abs(q[0]-x)<q[2]+r+6&&Math.abs(q[1]-y)<q[2]+r+(edge?30:16)){if(q[1]-q[2]-r-17>=top&&!edge)y=q[1]-q[2]-r-17;else if(edge)y=q[1]+q[2]+r+31;else x=q[0]+(x<q[0]?-1:1)*(q[2]+r+7)}
  for(const q of A.talkRects||[])if(x+r+20>q.l&&x-r-20<q.r&&y+r+24>q.t&&y-r-6<q.b)y=Math.max(top,q.t-r-26); // clear of the spoken lines (talkbox.js)
  ptBox.push([x,y,r]);const col=p.owner==='US'?'#3f74c4':p.owner==='GER'?'#c8433a':'#e9e6da',ink=p.owner?'#fff':'#23251f',d=Math.hypot(p.x-me.pos.x,p.z-me.pos.z);
  c.globalAlpha=go?0.95:0.72;c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=col;c.fill();c.lineWidth=4;c.strokeStyle='rgba(12,14,10,.8)';c.stroke();
  if(Math.abs(p.prog)>0.01&&Math.abs(p.prog)<1){c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.abs(p.prog)*6.283);c.strokeStyle=p.prog>0?'#8dbcff':'#ff8d80';c.lineWidth=3;c.stroke()}
  if(go){c.globalAlpha=0.55+0.35*Math.sin(A.time*3.5);c.beginPath();c.arc(x,y,r+5,0,7);c.strokeStyle='#ffd34d';c.lineWidth=2.5;c.stroke();c.globalAlpha=0.95}
  c.fillStyle=ink;c.font='bold '+(go?21:16)+'px "Archivo Narrow",sans-serif';c.fillText('ABC'[i],x,y+1);
  if(edge){const ax=x+edge*(r+9);c.beginPath();c.moveTo(ax+edge*4,y);c.lineTo(ax-edge*4,y-6);c.lineTo(ax-edge*4,y+6);c.closePath();c.fillStyle=go?'#ffd34d':'#e9e6da';c.fill()}
  c.font='bold 13px "Archivo Narrow",sans-serif';const tx=d<45?'ON POINT':Math.round(d)+' m';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.75)';const ty=y+r+(go?15:12),lx=d<45?Math.max(34,Math.min(W-34,x)):x;c.strokeText(tx,lx,ty);c.fillStyle='#f4f1e4';c.fillText(tx,lx,ty)});c.restore()}
// ---------- main loop ----------
const ray=new T.Vector3(),tmpS=[];let hudT=0,fpsA=0,fpsN=0;
// aim distance eases (on a log scale) when the crosshair crosses from a near thing to a far one, so the gun doesn't snap
let aimD=200,gunD=200;function ease(a,b,dt){return a*Math.pow(b/a,1-Math.exp(-dt/0.06))}
function camHit(o,d,maxD){let t=4;while(t<maxD){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(A.H(x,z)>y){let a=Math.max(0,t-(t<=100?3:8)),b=t;for(let i=0;i<9;i++){const c=(a+b)/2;if(A.H(o.x+d.x*c,o.z+d.z*c)>o.y+d.y*c)b=c;else a=c}return b} // refine: the bare march returned 3-8 m steps, which made the gun tick
  if((t|0)%12<6){A.solidsNear(x,z,6,tmpS);for(const s of tmpS){const h=A.rayBox(o.x,o.y,o.z,d.x,d.y,d.z,s,maxD,null);if(h>=0)return h}}
  for(const k of A.tanks){if(k===A.player)continue;const dx=k.pos.x-x,dz=k.pos.z-z,dy=k.pos.y+1.2-y;if(dx*dx+dz*dz+dy*dy<9)return Math.max(1,t+dx*d.x+dy*d.y+dz*d.z)}t+=t<100?3:8}return maxD}
// everything around the player, then the picture itself: the same in a tank and on foot
function drawWorld(dt){const p=A.player;{const n=!p||p.foot||p.fly||roofOn?0.3:Math.max(0.3,Math.min(3,0.21/Math.tan(camera.fov*D2R/2)));if(!inside){const m=A.eyeNear?A.eyeNear(camera,p&&!p.foot?p:null,n):n;if(Math.abs(m-camera.near)>0.004){camera.near=m;camera.updateProjectionMatrix()}}} // zoomed in, the near edge moves out: depth stays fine enough for far windows
 
 A.cullVeg(camera,Q[quality].far);
 if(flashL){flashT2-=dt;if(flashT2<=0)flashL.intensity=0}updBubbles(dt);updGrass();if(A.ambience)A.ambience.update(dt,camera);if(sunL){const pp=A.player.pos;sunL.target.position.set(pp.x,pp.y,pp.z);sunL.position.set(pp.x-130,pp.y+120,pp.z+70)}if(A.weather)safe('weather.update',()=>A.weather.update(dt,camera));safe('night',()=>{A.nightTick(dt,camera);A.nv.light()});if(A.ac130)safe('ac130',()=>A.ac130.ambient(dt,camera));safe('lamp',()=>A.lampTick(dt,camera,inside?'inside':sight||binos?(sight&&!binos?'sight':'inside'):'out'));A._cam=camera;if(A.nv.on&&p.alive&&!binos&&!inside&&!A.rangeOpen){if(real||!A.ps.tube(renderer,scene,camera,{dt,sight}))A.nv.render(renderer,scene,camera,{dt,sight});if(A.REAL&&A.REAL.draw)A.REAL.draw(renderer)}else{A.nv.restore();draw3()}}
A.__draw=()=>draw3();A.setView=a=>{ly=a};A.__relook=()=>relook();function draw3(){A.Q.frame(camera);if(!A.LOOK.draw(renderer,scene,camera)&&(real||!A.ps.draw(renderer,scene,camera)))renderer.render(scene,camera);if(A.REAL&&A.REAL.draw)A.REAL.draw(renderer)}
function loop(now){menuSound();if(!running){rafOn=false;return}requestAnimationFrame(loop);if(LD&&LD.hold){last=now;return} /* behind the loading screen nothing is drawn until everything is prepared */if(reszT){reszT=false;resize()}if(cfgOpen){const d=Math.max(0,Math.min(0.05,(now-last)/1000));last=now;if(paintOn&&paintOn.live)safe('paint',()=>paintFrame(d));return}let dt=Math.max(0,Math.min(0.05,(now-last)/1000));last=now;if(RP){replayFrame(dt);return}fpsA+=dt;fpsN++;
 const p=A.player;if(A.ac130&&A.ac130.on){A.ac130.frame(dt);return} // aboard the gunship: ac130.js flies, shoots and draws
 if(p.foot){footLoop(dt,p);return}
 // drive input
 let th=0,st=0;if(held('fwd'))th+=1;if(held('back'))th-=1;if(held('left'))st+=1;if(held('right'))st-=1;
 if(joy.id!==null){th=A.clamp(-(joy.y-joy.y0)/45,-1,1);st=A.clamp(-(joy.x-joy.x0)/45,-1,1);if(Math.abs(th)<0.15)th=0;if(Math.abs(st)<0.15)st=0}
 p.throttle=th;p.steer=st;p.mg=!binos&&!roofOn&&(!!keys.MG||held('mg'));if((p.v.flame||p.v.rockets&&p.ammo==='RKT')&&!binos&&!roofOn&&(keys.FT||held('fire'))&&p.canFireMain())fireMain(); // the flamethrower burns for as long as the trigger is held
 if(binos&&!p.alive){binos=false;binoPrev=null;binoUI()}
 // aim: third person converges the bore on what the crosshair covers (no drop help); in the sight the gun lines up with the view, and the marks show how far it has got
 {const w=binos?BFOV:sight?fovFor():(roofAim()?40:70)/Math.sqrt(zoom),m=binos?2:sight?1:0;fovNow=m===fovMode&&fovNow?ease(fovNow,w,dt*1.5):w;if(Math.abs(fovNow-w)<0.02)fovNow=w;fovMode=m;camera.fov=fovNow;camera.updateProjectionMatrix()}
 aimHint(p);
 hatchTick(dt);followLook(dt);const ly=lv.yaw,lp=lv.pitch;const dir=new T.Vector3(Math.sin(ly)*Math.cos(lp),Math.sin(lp),Math.cos(ly)*Math.cos(lp));
 roofTick(p,dir,dt);if(roofOn){p.aimYaw=p.yaw+p.tur;p.aimPitch=p.pitch}else if(p.alive&&!inside&&!binos){if(sight){p.aimYaw=ly;p.aimPitch=lp}else{aimPoint(p,dir,ray,dt);const m=gunBase(p);p.aimYaw=Math.atan2(ray.x-m.x,ray.z-m.z);p.aimPitch=Math.atan2(ray.y-m.y,Math.hypot(ray.x-m.x,ray.z-m.z))}}
 A.step(dt);safe('tick',()=>gameTick(dt));
 // camera
 const sh=(A.shake||0);A.shake=Math.max(0,sh-dt*1.8);
 if(inside&&!p.alive){A.interior.exit();inside=false;$('bInside').classList.remove('on')}
 if(A.rangeOpen&&A.rangeTarget())lookOver(A.rangeTarget().pos,p.pos)
 else if(inside){A.interior.tick(dt);A.interior.aim(camera,lv.yaw-(p.yaw+p.tur),lv.pitch)}
 else if(binos){// commander's cupola, a little behind and above the gun
  const ty=p.yaw+p.tur,h=p.v.dim.H+((p.v.tur&&p.v.tur.h)||0)+0.55;camera.position.set(p.pos.x-Math.sin(ty)*0.4,p.pos.y+h,p.pos.z-Math.cos(ty)*0.4);
  _mk.set(Math.sin(blv.yaw)*Math.cos(blv.pitch),Math.sin(blv.pitch),Math.cos(blv.yaw)*Math.cos(blv.pitch));camera.lookAt(camera.position.clone().add(_mk))}
 else if(sight&&p.alive){if(p.milsMode)look.pitch=lv.pitch=p.pitch+p.pitchH; // indirect fire: the mils set the height, the mouse only turns
  camera.position.copy(sightEye(p));camera.lookAt(camera.position.clone().add(dirOf(lv.yaw,lv.pitch)))}
 else{const vd=lookDir(dir,dt),cp=camPos(p,vd);camera.position.copy(cp);camera.lookAt(cp.clone().add(vd))}
 if(sight||binos||inside)fl.yaw=fl.pitch=0;
 if(A.climbCam)A.climbCam(camera);
 if(sh>0&&roofOn&&roofK>0.5){const q=Math.min(0.5,sh)*0.012;camera.rotateX(A.rand(-1,1)*q);camera.rotateY(A.rand(-1,1)*q)}else if(sh>0){camera.position.x+=A.rand(-1,1)*sh*0.25;camera.position.y+=A.rand(-1,1)*sh*0.25}
 A.camPos=camera.position;SFX.setListener(camera.position,camera);SFX.engineSet(Math.min(1,Math.abs(p.speed)/p.maxV),Math.abs(p.throttle),p.steer);turretSnd(p,dt);envTick(p,dt);
 if(p.mesh&&!inside)p.mesh.visible=!sight&&!binos;
 drawWorld(dt);if(ldFrames>0&&--ldFrames===0)hideLoading();
 // overlay
 // HUD canvas is at device resolution; draw in CSS pixels through the transform (the sight and binoculars draw in device pixels themselves)
 hctx.setTransform(1,0,0,1,0,0);hctx.clearRect(0,0,hud.width,hud.height);hctx.setTransform(DPR,0,0,DPR,0,0);const W=innerWidth,H=innerHeight;if(sight||binos)drawBubbles(hctx,W,H);
 if(A.rangeOpen);
 else if(binos&&p.alive)drawBinos(hctx,W,H);
 else if(sight&&p.alive)drawSight(hctx,W,H);
 else if(roofOn&&p.alive&&hatch>0.9)A.RG.cross(hctx,W,H,p,camera);
 else if(p.alive&&!inside){hctx.lineWidth=2;if(!fl.yaw&&!fl.pitch){hctx.strokeStyle='rgba(255,255,255,.85)';hctx.beginPath();hctx.arc(W/2,H/2,3,0,7);hctx.stroke()}
  // gun marker: where the bore points right now
  const m=p.muzzleWorld();const gp=m.p.clone().addScaledVector(m.d,gunD=ease(gunD,Math.max(30,camHit(m.p,m.d,1400)),dt)).project(camera);
  gunM.x=gp.x;gunM.y=gp.y;if(gp.z<1){const x=(gp.x+1)/2*W,y=(1-gp.y)/2*H;hctx.strokeStyle=p.reloadT>0?'rgba(255,120,90,.9)':'rgba(140,255,140,.95)';hctx.beginPath();hctx.arc(x,y,9,0,7);hctx.stroke();hctx.beginPath();hctx.moveTo(x-14,y);hctx.lineTo(x-9,y);hctx.moveTo(x+9,y);hctx.lineTo(x+14,y);hctx.stroke()}}
 if(A.rangeOpen)$('aiminfo').textContent='';else aimInfo(dir);if(!inside&&!sight&&!binos&&p.alive)drawPoints(hctx,W,H,dt);if(!sight&&!binos)drawBubbles(hctx,W,H);drawBars(hctx,W,H,dt);if(!inside)drawMarks(hctx,W,H);
 if(hitMarker>0){hitMarker-=dt;hctx.strokeStyle='#fff';hctx.lineWidth=2;const c=12;hctx.beginPath();hctx.moveTo(W/2-c,H/2-c);hctx.lineTo(W/2-5,H/2-5);hctx.moveTo(W/2+c,H/2-c);hctx.lineTo(W/2+5,H/2-5);hctx.moveTo(W/2-c,H/2+c);hctx.lineTo(W/2-5,H/2+5);hctx.moveTo(W/2+c,H/2+c);hctx.lineTo(W/2+5,H/2+5);hctx.stroke()}
 if(flashT>0){flashT-=dt;if(flashT<=0)$('msg').className='msg'}
 hudT-=dt;if(hudT<=0){hudT=0.12;bars();blitMaps();fpsTick()}
 $('sightui').classList.toggle('hide',!sight||binos);document.body.classList.toggle('sight',sight&&!binos&&p.alive)}
// echo of the place around you and the nearest engine that isn't yours
// where you are, for the echo: [how built-up 0..1, place]. It takes a clear change to leave a street or a wood, so it doesn't flip back and forth at the edge
let atPl='field';function placeOf(p,c){if(c.y-A.H(c.x,c.z)>40)return [0,atPl='air'];const h=p&&p.foot&&A.inHouse?A.inHouse(c.x,c.y,c.z):null;if(h&&!h.open)return [1,atPl='room'];
 A.solidsNear(c.x,c.z,40,tmpS);let n=0,w=0;for(const o of tmpS)if(o.hy>2&&o.kind!=='wall')n++;if(n>=(atPl==='street'?3:5))return [Math.min(1,n/10),atPl='street'];
 for(const t of A.trees)if(!t.down&&(t.x-c.x)*(t.x-c.x)+(t.z-c.z)*(t.z-c.z)<2500)w++;return [n/10,atPl=w>=(atPl==='woods'?9:14)?'woods':'field']}
function envTick(p,dt){envT-=dt;if(envT<=0){envT=0.3;const c=camera.position;SFX.setEnv(...placeOf(p,c));let ob=null,od=150;for(const t of A.tanks){const was=t===othT;if(t===p||!t.alive||(!was&&Math.abs(t.speed)<0.5))continue;const d=t.pos.distanceTo(c)*(was?0.7:1);if(d<od){od=d;ob=t}}othT=ob;SFX.otherEngine(ob?ob.pos:null,ob?Math.min(1,Math.abs(ob.speed)/ob.maxV):0,ob?({Heavy:27,Medium:33,Light:41,Recon:47,SPA:31})[ob.v.cls]:33,null,!!ob&&ob.team==='GER',!!ob&&!!ob.v.wheels)}}
let aimT2=0;function aimInfo(dir){const el=$('aiminfo');aimT2-=1/30;if(aimT2>0)return;aimT2=0.1;const p=A.player;if(!sel.helper||!p.alive){el.textContent='';return}
 const o=camera.position;let best=null;for(const t of A.tanks){if(t===p||!t.alive||t.team===p.team)continue;const h=A.tankRay(t,o.x,o.y,o.z,dir.x,dir.y,dir.z,1500);if(h&&(!best||h.t<best.h.t))best={t,h}}
 if(!best){el.textContent='';return}const {t,h}=best;if(A.REAL&&A.REAL.on){el.innerHTML=A.REAL.aim(t,h,p);return}{const x=A.ARC&&A.ARC.on()&&A.ARC.aim(t,h,p);if(x){el.innerHTML=x;return}}const f=A.faceOf(h);let zone=h.zone;if(zone==='hull'&&h.lp.z<t.Z.engZ)zone='engine';
 const can=A.penFor(t,h,f).indexOf(p.classLetter())>=0||zone==='track';if(h.cheek)zone='turret cheek';const F=['front','left side','right side','rear'][f];const d=Math.round(t.pos.distanceTo(p.pos));
 el.innerHTML=`${t.v.name} · ${d} m<br><b class="${can?'ok':'no'}">${zone.toUpperCase()} · ${F} ${t.v.res[f]}% · ${can?'you can pen':'no pen for '+(p.v.cls==='SPA'?PH.spaClass:p.v.cls)}</b>`}
const _eye=new T.Vector3();
function camPos(p,dir){if(hatch>0&&p.alive&&p.tu&&p===A.player){const c=camBack(p,dir),k=A.clamp((hatch-0.35)/0.65,0,1);c.lerp(hatchEye(p,_eye),k*k*(3-2*k));if(roofK>0&&p.tu.rg)c.lerp(A.RG.eye(p,dir,_eye),roofK*roofK*(3-2*roofK));return c}return camBack(p,dir)}
function camBack(p,dir){let back=Math.max(9,p.v.dim.L*1.9);const head=new T.Vector3(p.pos.x,p.pos.y+2.6+p.v.dim.H*0.5,p.pos.z);
 // keep the camera out of walls: pull it in front of any building between it and the tank
 const bd=dir.clone().negate();A.solidsNear(head.x+bd.x*back/2,head.z+bd.z*back/2,back/2+6,tmpS);for(const s of tmpS){if(s.hy<1.2)continue;const h=A.rayBox(head.x,head.y,head.z,bd.x,bd.y,bd.z,s,back,null);if(h>=0)back=Math.max(2.5,h-0.6)}
 // and out of tree canopies and bushes (they flickered right in front of the lens)
 for(let pass=0;pass<4;pass++){const cx=head.x-dir.x*back,cz=head.z-dir.z*back;let hit=false;
  for(const i of A.vegNear(A.tb,cx,cz)){const t=A.trees[i];if(t.down)continue;if(Math.hypot(t.x-cx,t.z-cz)<3.4*t.s){hit=true;break}}if(!hit||back<3)break;back-=2.5}
 const c=head.addScaledVector(dir,-back);c.y+=1.2*back/Math.max(9,p.v.dim.L*1.9);let g=A.H(c.x,c.z)+1.2;
 for(const i of A.vegNear(A.bb,c.x,c.z)){const b=A.bushes[i];if(!b.flat&&Math.hypot(b.x-c.x,b.z-c.z)<1.8)g=Math.max(g,b.y+2.4)}if(c.y<g)c.y=g;return c}
// ---------- match stats for the debrief ----------
let jobN=5,wasTur=false,wasLowAp=false,alone=false,mine=[],hitAt=-9,wasLow=false,ST=null,lastThreat=-99,prevRel=0,relMax=0,wasTrack=true,wasEng=true,spotT=0;
function resetStats(){ST={shots:0,hits:0,pens:0,ricos:0,nopen:0,taken:0,kills:0,dmg:0,crews:{}};lastThreat=-99;wasTur=wasLowAp=alone=false;mine=[];hitAt=-9;spotT=1;sampT=0;buf.length=0;clip=null;$('rpBtn').classList.add('hide')}
// one entry per crew slot (a respawned bot keeps its slot), so the MVP is the crew, whatever it drove last
function crew(t){const k=t.team+':'+(t.slot!=null?t.slot:t.isPlayer?'P':t.id);let c=ST.crews[k];if(!c)c=ST.crews[k]={team:t.team,kills:0,dmg:0,name:t.v.name,me:false};c.name=t.foot?'Infantry':t.v.name;if(t.isPlayer)c.me=true;return c}
function co(kind,data){if(kind&&A.callouts&&running&&!A.player.foot)safe('callouts.event',()=>A.callouts.event(kind,data||{}))}
function statReport(r){if(!ST||!A.player)return;const me=A.player,sh=r.shooter,tg=r.target,k=r.kind||'';
 if(sh&&tg&&r.dmg>0&&sh.team!==tg.team)crew(sh).dmg+=r.dmg;
 if(sh&&sh.isPlayer&&tg&&tg.team!==me.team){ST.hits++;hitAt=A.time;if(r.dmg>0)ST.dmg+=r.dmg;const ric=k.startsWith('ricochet');if(k==='penetration')ST.pens++;else if(ric)ST.ricos++;else if(k==='no pen')ST.nopen++;
  co(k==='penetration'?'pen_given':(ric||k==='no pen')?'ricochet_given':null)}
 if(tg&&tg.isPlayer){ST.taken++;lastThreat=A.time;co(r.pen||r.dmg>0?'hit_taken':'ricochet_taken',{zone:r.zone,face:r.face})}}
{const rep0=A.onReport;A.onReport=r=>{rep0(r);safe('stats',()=>statReport(r));safe('radio',()=>{const g=r.target;if(A.radio&&running&&g&&g.team===A.player.team&&!g.isPlayer&&g.alive&&r.dmg>0)A.radio.event(Math.random()<0.4?'xhit':'hit',g)})}}
{const pt0=A.onPoint;A.onPoint=(p,was)=>{if(pt0)pt0(p,was);if(A.radio&&running)safe('radio',()=>{if(p.owner===A.player.team){A.radio.event('cap');co('cap',{delay:2.5,ttl:8})}else if(was===A.player.team){A.radio.event('lost');co('cap_lost',{delay:2.5,ttl:8})}})}}
A.onPlayerFire=()=>{if(ST)ST.shots++};
{const kill0=A.onKill;A.onKill=(t,by)=>{kill0(t,by);safe('radio',()=>{const R=A.radio,me=A.player.team;if(!R||!running||A.player.foot)return;if(t.team===me){if(t.isPlayer)R.event('leaddown');else{const said=R.event('down',t);co('friendly_lost',{veh:t.v.name,delay:said?2.5:0,ttl:8})}}else if(by&&by.isPlayer){if(Math.random()<0.4)R.event('nice')}else if(by&&by.team===me){R.event('kill',by);co('friend_kill',{delay:2.5,ttl:7})}});safe('stats',()=>{if(ST&&by&&by.team!==t.team)crew(by).kills++;
  if(by&&by.isPlayer&&t.team!==A.player.team){if(ST)ST.kills++;co(--jobN<=0?(jobN=6+Math.floor(Math.random()*5),'bestjob'):'kill',{veh:t.v.name});if(!by.foot)startClip(t)}})}}
// keep each tank's live paint before units.js chars it, so the kill cam can show it intact before the hit
{const k0=A.kill;A.kill=function(t){if(t&&t.alive&&t.mesh&&!t._liveMats){const L=[];t.mesh.traverse(o=>{if(o.isMesh)L.push([o,o.material])});t._liveMats=L}return k0.apply(this,arguments)}}
{const end0=A.onEnd;A.onEnd=e=>{end0(e);if(RP)endReplay(true);$('rpBtn').classList.add('hide');if(A.weather)safe('weather.dispose',()=>A.weather.dispose());safe('debrief',()=>debrief(e))}}
function debrief(e){const me=A.player.team,won=e.win===me,draw=e.win==='draw';$('endt').className=draw?'':won?'win':'loss';
 const side=sideForces;
 $('endw').textContent=(draw?'Neither side broke through: both had the same number of tickets at the end.':e.why==='time ran out'?`Time ran out and ${side(e.win)} had more tickets left.`:e.why==='ran out of tickets'?`${side(e.win==='US'?'GER':'US')} ran out of tickets.`:`${side(e.win)} held A, B and C for 2 minutes, which wins the match, with ${Math.floor(A.timeLeft/60)}:${String(Math.floor(A.timeLeft%60)).padStart(2,'0')} left on the clock.`)+(A.tickets?` Tickets left: ${sideName('US')} ${Math.ceil(A.tickets.US)}, ${sideName('GER')} ${Math.ceil(A.tickets.GER)}.`:'')+` Tanks destroyed: ${sideName('US')} ${A.score.US||0}, ${sideName('GER')} ${A.score.GER||0}.`;
 const s=ST||{shots:0,hits:0,pens:0,ricos:0,taken:0,kills:0,dmg:0,crews:{}};const acc=s.shots?Math.min(100,Math.round(100*s.hits/s.shots))+'%':'–';
 $('stats').innerHTML=[[s.kills,'Kills'],[s.shots,'Shots fired'],[s.hits,'Hits'],[acc,'Accuracy'],[s.pens,'Penetrations'],[s.ricos,'Ricochets'],[s.taken,'Hits taken'],[Math.round(s.dmg),'Damage dealt']].map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('');
 const C=Object.values(s.crews).sort((a,b)=>b.kills-a.kills||b.dmg-a.dmg)[0];
 $('mvp').innerHTML=C&&(C.kills||C.dmg)?`MVP TANK<b>${C.name}</b><span class="${C.team==='US'?'us':'ger'}">${sideName(C.team,true)}</span>${C.me?' · that was you':''}<br>${C.kills} kill${C.kills===1?'':'s'} · ${Math.round(C.dmg)} damage`:'MVP TANK<b>None</b>No tank scored a kill this time.';
 $('estamp').textContent='PASSED BY CENSOR';$('estamp').style.color=won?'#3d5427':'#8e3b2b'}
// ---------- per-frame: callouts (spotting, reload, damage), under-fire check, replay buffer ----------
const _sa=new T.Vector3(),_sb=new T.Vector3();
const CLOCK=['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven'];
function spot(p){_sa.set(p.pos.x,p.pos.y+2.4,p.pos.z);let best=null,bd=401;
 for(const t of A.tanks){if(!t.alive||t.team===p.team||t._spot)continue;const d=t.pos.distanceTo(p.pos);if(d>=bd)continue;_sb.set(t.pos.x,t.pos.y+1.8,t.pos.z);if(A.los&&!A.los(_sa,_sb))continue;best=t;bd=d}
 if(best){best._spot=true;const rel=Math.atan2(best.pos.x-p.pos.x,best.pos.z-p.pos.z)-p.yaw;const h=((Math.round(-rel/(Math.PI/6))%12)+12)%12;co('spotted',{veh:best.v.name,clock:CLOCK[h]+" o'clock",range:Math.round(bd)});if(/Tiger|Panther/.test(best.v.name)&&p.team==='US'&&Math.random()<0.6)co('big_cat',{delay:2.5,ttl:6})}}
// our own shells: how close each one passed to an enemy tank, so the crew can call a miss and which way it went
function watchShots(p){for(const s of A.shells)if(s.owner===p&&s.type!=='MG'&&s.type!=='smoke'&&!s.flame&&!s.rkt&&!s._w){s._w=1;mine.push({s,o:s.org.clone(),x:s.org.clone(),d:1e9})}
 for(const m of mine){const a=m.x,b=m.s.p,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=dx*dx+dy*dy+dz*dz||1e-6;
  for(const t of A.tanks){if(!t.alive||t.team===p.team)continue;const c=t.pos,k=Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.y+1.4-a.y)*dy+(c.z-a.z)*dz)/l)),x=a.x+dx*k-c.x,y=a.y+dy*k-c.y-1.4,z=a.z+dz*k-c.z,d=Math.hypot(x,y,z);if(d<m.d){m.d=d;m.off=[x,y,z];m.tk=t}}
  a.copy(b);if(m.s.alive)continue;m.done=true;if(A.time-hitAt<0.2||m.d>16||!m.tk||!m.tk.alive)continue;
  const c=m.tk.pos,fx=c.x-m.o.x,fz=c.z-m.o.z,f=Math.hypot(fx,fz)||1,side=(-fz*m.off[0]+fx*m.off[2])/f,long=(fx*m.off[0]+fz*m.off[2])/f;
  co('miss',{dir:Math.abs(side)>2.2&&Math.abs(side)>Math.abs(m.off[1])?(side>0?'right':'left'):long<-2.5?'short':m.off[1]>1?'over':undefined})}
 mine=mine.filter(m=>!m.done)}
function gameTick(dt){const p=A.player;if(!ST||!p)return;
 for(const s of A.shells){if(!s.alive||s.type==='MG'||!s.owner||s.owner.team===p.team)continue;const dx=s.p.x-p.pos.x,dy=s.p.y-p.pos.y,dz=s.p.z-p.pos.z;if(dx*dx+dy*dy+dz*dz<225){lastThreat=A.time;if(!s.near){s.near=1;co('near_miss')}break}}
 if(p.alive){if(p.reloadT>prevRel+0.3)relMax=p.reloadT;if(prevRel>0&&p.reloadT<=0&&relMax>=1.5){co('reloaded',{ammo:p.v.flame?undefined:p.ammo});relMax=0}prevRel=p.reloadT;
  const tr=p.hp.track>0,en=p.hp.engine>0;if(wasTrack&&!tr)co('track_out');if(wasEng&&!en)co('engine_out');wasTrack=tr;wasEng=en;
  const low=p.hp.hull<p.v.hp.hull*0.3;if(low&&!wasLow){co('low_health');if(A.radio)A.radio.event('warn')}wasLow=low;
  const fi=!!p.engineFire;if(fi&&!wasFire)co('on_fire');if(!fi&&wasFire)co('fire_out');wasFire=fi;
  const tu=!!p.turretOut;if(tu&&!wasTur)co('turret_out');wasTur=tu;const la=!A.range&&!p.v.flame&&p.apLeft<=4;if(la&&!wasLowAp)co('ammo_low',{ttl:6});wasLowAp=la;watchShots(p);
  spotT-=dt;if(spotT<=0){spotT=0.5;spot(p);const m=A.tanks.filter(o=>o.team===p.team&&o!==p),al=m.length>1&&!m.some(o=>o.alive);if(al&&!alone)co('last_one',{delay:2,ttl:8});alone=al}}
 if(A.callouts)safe('callouts.update',()=>A.callouts.update(dt,{player:p,underFire:A.time-lastThreat<4,moving:Math.abs(p.speed||0)>1.5,bad:p.immobile||alone||p.hp.hull<p.v.hp.hull*0.4}));
 if(A.radio)safe('radio.update',()=>A.radio.update(dt));
 sample(dt)}
// ---------- kill cam: rolling 8 s buffer of every tank (hull, turret, gun, thrown turret), replayed in slow motion ----------
const buf=[];let sampT=0,clip=null,RP=null;
const pk=o=>[o.position.x,o.position.y,o.position.z,o.quaternion.x,o.quaternion.y,o.quaternion.z,o.quaternion.w];
function takeSample(){const E=[];for(const t of A.tanks){const m=t.mesh;if(!m)continue;const tu=t.tu;const det=!!(tu&&tu.parent===A.scene);if(tu&&!det&&tu.parent)t._tuPar=tu.parent;
  E.push({T:t,alive:t.alive,m:pk(m),det,u:tu?pk(tu):null,g:t.gp?t.gp.rotation.x:0})}return {t:A.time,E}}
function sample(dt){sampT-=dt;if(sampT<=0){sampT=0.05;const s=takeSample();buf.push(s);while(buf.length&&buf[0].t<A.time-8)buf.shift();if(clip&&A.time<=clip.until)clip.s.push(s)}
 const age=clip?A.time-clip.killT:99;const want=age>0.8&&age<7.5&&A.player.alive&&!RP;const b=$('rpBtn');if(b.classList.contains('hide')===want)b.classList.toggle('hide',!want);if(clip&&age>=7.5)clip=null}
function startClip(t){if(!running)return;const s=takeSample();buf.push(s);clip={v:t,killT:A.time,until:A.time+3.6,s:buf.filter(x=>x.t>=A.time-2.6)}}
function objsOf(t,set){if(t.mesh)set.add(t.mesh);if(t.tu)set.add(t.tu);if(t.gp)set.add(t.gp)}
const _q1=new T.Quaternion(),_q2=new T.Quaternion(),_rc=new T.Vector3(),_rd=new T.Vector3();
function setTr(o,a,b,f){o.position.set(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f);_q1.set(a[3],a[4],a[5],a[6]);_q2.set(b[3],b[4],b[5],b[6]);o.quaternion.copy(_q1).slerp(_q2,f)}
// how far the lens can sit from the target along an orbit direction before a wall, the ground or a canopy gets in the way
function camClear(tx,ty,tz,ang,rad,hgt){const cx=tx+Math.sin(ang)*rad,cz=tz+Math.cos(ang)*rad,cy=ty+hgt;let dx=cx-tx,dy=cy-ty,dz=cz-tz;const L=Math.hypot(dx,dy,dz);dx/=L;dy/=L;dz/=L;let d=L;
 for(let t=3;t<L;t+=2){const x=tx+dx*t,z=tz+dz*t;if(A.H(x,z)+0.6>ty+dy*t){d=t-1;break}}
 A.solidsNear((tx+cx)/2,(tz+cz)/2,L/2+6,tmpS);for(const s of tmpS){if(s.hy<1)continue;const h=A.rayBox(tx,ty,tz,dx,dy,dz,s,d,null);if(h>=0&&h<d)d=h-0.8}
 let veg=0;const px=tx+dx*d,pz=tz+dz*d,py=ty+dy*d;
 if(A.vegNear&&A.tb)for(const i of A.vegNear(A.tb,px,pz)){const t=A.trees[i];if(!t.down&&Math.hypot(t.x-px,t.z-pz)<4*t.s)veg++}
 if(A.vegNear&&A.bb)for(const i of A.vegNear(A.bb,px,pz)){const b=A.bushes[i];if(!b.flat&&Math.hypot(b.x-px,b.z-pz)<2.5&&py<b.y+2.6)veg++}
 return {d:Math.max(0,d),veg}}
function startReplay(){if(!clip||RP||!running||!A.player.alive)return;const S=clip.s;if(S.length<4)return;
 if(bigMap)toggleMap();const wasInside=inside;if(inside)toggleInside();releaseAll();
 const objs=new Set(),tset=new Set(A.tanks);for(const s of S)for(const e of s.E)tset.add(e.T);for(const t of tset)objsOf(t,objs);
 const snap=[];for(const o of objs)snap.push({o,par:o.parent,p:o.position.clone(),q:o.quaternion.clone(),vis:o.visible});
 const nowMats=new Map();for(const t of tset)if(t._liveMats)nowMats.set(t,t._liveMats.map(([o])=>[o,o.material]));
 const v=clip.v,p=A.player;
 // pick the start of the orbit with the clearest view (no walls, terrain or tree canopies between lens and tank), leaning toward your own side
 const base=Math.atan2(p.pos.x-v.pos.x,p.pos.z-v.pos.z);let bestA=base,bestS=-1e9;const rad0=12+v.v.dim.L*0.9;
 for(let a=0;a<16;a++){const an=base+a*Math.PI/8;let sc=Math.cos(an-base)*0.4;for(let k=0;k<6;k++){const c=camClear(v.pos.x,v.pos.y+1.4,v.pos.z,an+k*0.42,rad0,4.6);sc+=Math.min(1,c.d/rad0)-0.35*c.veg}if(sc>bestS){bestS=sc;bestA=an}}
 RP={S,i:0,rt:S[0].t,t1:S[S.length-1].t,killT:clip.killT,v,tset,snap,nowMats,ms:new Map(),wasInside,el:0,boom:false,spd:0,
  ang0:bestA,tg:null,rad:rad0,hgt:4.6,dist:Math.hypot(rad0,4.6)};
 // smoke and fire already in the air belong to after the kill: keep them hidden until the replay reaches it
 for(const m of fxMeshes)m.visible=false;
 $('rpv').textContent='KILL CAM · '+v.v.name+(v.cooked?' · turret blown off':v.brew?' · ammo cook-off':'');clip=null;$('rpBtn').classList.add('hide');$('hudwrap').classList.add('hide');$('rp').classList.remove('hide');hctx.clearRect(0,0,hud.width,hud.height);
 if(document.exitPointerLock)document.exitPointerLock()}
function setMats(R,t,live){if(!t._liveMats||R.ms.get(t)===live)return;R.ms.set(t,live);const src=live?t._liveMats:R.nowMats.get(t);if(src)for(const [o,m] of src)o.material=m}
function applyAt(R,rt){const S=R.S;while(R.i<S.length-2&&S[R.i+1].t<=rt)R.i++;const a=S[R.i],b=S[R.i+1]||a;const f=b.t>a.t?A.clamp((rt-a.t)/(b.t-a.t),0,1):0;
 if(!b.map)b.map=new Map(b.E.map(e=>[e.T,e]));const seen=new Set();
 for(const e of a.E){const t=e.T,m=t.mesh;if(!m)continue;seen.add(t);if(m.parent!==scene)scene.add(m);m.visible=true;const eb=b.map.get(t)||e;setTr(m,e.m,eb.m,f);setMats(R,t,e.alive);
  if(t.tu&&e.u){const tu=t.tu;if(e.det){if(tu.parent!==scene)scene.add(tu)}else if(t._tuPar&&tu.parent!==t._tuPar)t._tuPar.add(tu);tu.visible=true;setTr(tu,e.u,eb.det===e.det?eb.u:e.u,f)}
  if(t.gp)t.gp.rotation.x=e.g+(eb.g-e.g)*f}
 for(const t of R.tset)if(!seen.has(t)&&t.mesh){t.mesh.visible=false;if(t.tu&&t.tu.parent===scene)t.tu.visible=false}}
function replayFrame(dt){const R=RP;const k=R.rt-R.killT;const spd=k<-0.7?0.6:k<2.6?0.35:0.55;const gdt=dt*spd;R.rt+=gdt;R.el+=dt;
 if(R.rt>=R.t1){endReplay();return}
 if(spd!==R.spd){R.spd=spd;$('rps').textContent=spd.toFixed(2)+'x'}
 applyAt(R,R.rt);const v=R.v,vp=v.mesh.position;
 if(!R.boom&&R.rt>=R.killT){R.boom=true;for(const m of fxMeshes)m.visible=true;if(A.burst){const b=()=>A.burst('kill',vp.x,vp.y+1.5,vp.z);v.brew&&A.cook?A.cook.soft(b):b()}if(window.SFX)SFX.heBurst({x:vp.x,y:vp.y,z:vp.z},v.cooked?3.2:2.2);A.shake=0}
 if(R.boom&&v.cooked&&k<6&&Math.random()<gdt*18&&A.fx)A.fx('fire',vp.x+A.rand(-0.6,0.6),vp.y+1.8,vp.z+A.rand(-0.6,0.6),A.rand(-.3,.3),A.rand(4,7),A.rand(-.3,.3),1.1,1,1);
 if(A.cook)safe('cook replay',()=>A.cook.replay(v,gdt,R.boom));
 // camera: slow orbit round the victim, pulling back and up to follow a thrown turret
 const tg=_rc.set(vp.x,vp.y+1.4,vp.z);let rad=12+v.v.dim.L*0.9,hgt=4.6;
 if(v.tu&&v.tu.parent===scene){const up=A.clamp(v.tu.position.y-vp.y,0,20);if(up>1){tg.y+=up*0.5;rad+=up*0.55;hgt+=up*0.3}if(k<1.2&&Math.random()<gdt*25&&A.fx)A.fx('fire',v.tu.position.x,v.tu.position.y-0.5,v.tu.position.z,0,-1,0,0.5,1,1)}
 rad*=1-0.12*Math.min(1,R.el/8);const sm=1-Math.exp(-dt*3);
 if(!R.tg){R.tg=tg.clone();R.rad=rad;R.hgt=hgt}else{R.tg.lerp(tg,sm);R.rad+=(rad-R.rad)*sm;R.hgt+=(hgt-R.hgt)*sm}
 const ang=R.ang0+R.el*0.17;const c=camClear(R.tg.x,R.tg.y,R.tg.z,ang,R.rad,R.hgt);const L=Math.hypot(R.rad,R.hgt);
 const want=c.d<L-0.5?Math.max(6,c.d):L;R.dist+=(want-R.dist)*(want<R.dist?Math.min(1,sm*4):sm);const kk=R.dist/L;
 camera.position.set(R.tg.x+Math.sin(ang)*R.rad*kk,R.tg.y+R.hgt*kk,R.tg.z+Math.cos(ang)*R.rad*kk);const gy=A.H(camera.position.x,camera.position.z)+1.6;if(camera.position.y<gy)camera.position.y=gy;
 camera.fov=50;camera.updateProjectionMatrix();camera.lookAt(R.tg);
 A.camPos=camera.position;SFX.setListener(camera.position,camera);SFX.engineSet(0,0,0);
 if(R.boom&&A.updateFX)A.updateFX(gdt);updBubbles(dt);updGrass();if(A.ambience)A.ambience.update(gdt,camera);if(A.weather)safe('weather.update',()=>A.weather.update(gdt,camera));safe('night',()=>{A.nv.restore();A.nightTick(gdt,camera)});if(A.ac130)safe('ac130',()=>A.ac130.ambient(gdt,camera));safe('lamp',()=>A.lampTick(gdt,camera,null));
 if(sunL){sunL.target.position.copy(vp);sunL.position.set(vp.x-130,vp.y+120,vp.z+70)}A.cullVeg(camera,Q[quality].far);A._cam=camera;draw3();hctx.clearRect(0,0,hud.width,hud.height);drawBubbles(hctx,innerWidth,innerHeight)}
function endReplay(silent){const R=RP;if(!R)return;RP=null;if(A.cook)safe('cook replay',()=>A.cook.replayEnd());
 for(const [,ms] of R.nowMats)for(const [o,m] of ms)o.material=m;
 for(const s of R.snap){const o=s.o;if(o.parent!==s.par){if(s.par)s.par.add(o);else if(o.parent)o.parent.remove(o)}o.position.copy(s.p);o.quaternion.copy(s.q);o.visible=s.vis}
 for(const m of fxMeshes)m.visible=true;$('rp').classList.add('hide');if(!silent){$('hudwrap').classList.remove('hide');if(R.wasInside&&A.player.alive)toggleInside()}last=performance.now()}
A.replay={start:startReplay,stop:()=>endReplay(),get active(){return !!RP},get ready(){return !!clip},get buffer(){return buf}};
$('rpBtn').addEventListener('click',e=>{e.stopPropagation();startReplay()});$('rp').addEventListener('click',()=>endReplay());
function brief(t,sub){const el=$('brief');el.innerHTML=t+(sub?'<small>'+sub+'</small>':'');el.classList.add('show');clearTimeout(brief.t);brief.t=setTimeout(()=>el.classList.remove('show'),3800)}
// ---------- AC-130 (ac130.js) ----------
if(A.ac130)A.ac130.hook({renderer:()=>renderer,bound,grab:()=>grab(),resize:()=>resize(),flash,tick:dt=>safe('tick',()=>gameTick(dt)),
 prep(){if(bigMap)toggleMap();if(inside)toggleInside();if(binos)toggleBinos();if(hatchOn)toggleHatch(true);sight=false;releaseAll();hctx.setTransform(1,0,0,1,0,0);hctx.clearRect(0,0,hud.width,hud.height)},
 back(){const p=A.player;releaseAll();clip=null;look.yaw=p.yaw+p.tur;look.pitch=0;snapLook();last=performance.now();if(p.alive)grab();else showDead()}});
// ---------- boot ----------
hud=$('hud');hctx=hud.getContext('2d');mapCv=$('mapcv');mctx=mapCv.getContext('2d');miniCv=$('mini');nctx=miniCv.getContext('2d');
// phone or PC, also when it changes in the middle of a match (controls.js)
function ctrlUI(){touch=A.CTRL.touch;document.body.classList.toggle('touch',touch);$('rpBtn').textContent=touch?'▶ REPLAY':'▶ REPLAY (P)';$('turn').classList.toggle('hide',!(touch&&innerHeight>innerWidth))}
A.CTRL.on(()=>{const was=touch;ctrlUI();if(!running&&!sel.qSet)sel.q=autoQ();menu();fsSync();if(touch===was)return;hintT=0;releaseAll();footAim=false;$('bSight').classList.remove('on');if(running&&!touch&&!locked&&!needPointer())flash('Click once to aim with the mouse','')});
menu();ctrlUI();resize=resize;$('turn').classList.toggle('hide',!(touch&&innerHeight>innerWidth));
addEventListener('orientationchange',()=>setTimeout(()=>{if(renderer)resize();else $('turn').classList.toggle('hide',!(touch&&innerHeight>innerWidth))},300));
})(window.AH);
