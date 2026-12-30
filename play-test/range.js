// Shooting range: one parked target, any tank against any other, and a breakdown of every shot from the match's own damage rules.
// A.range is the current choice ({me,tgt,face,dist}) while the range runs and null in a match; ui.js starts it, units.js reports the hits.
window.AH=window.AH||{};
// a flat firing lane along +z: no water, houses or bases; the headquarters sit far off so spawn protection never applies
window.MAPS.range={range:true,name:'Shooting range',points:[],hq_us:[30,620],hq_ger:[1210,620],lane:26,
 bumps:[[620,1190,260,16],[330,700,260,7],[930,640,280,8]],woods:[[480,560,45],[770,760,50],[500,960,50],[760,380,40],[620,1130,80]]};
(function(A){
const T=window.THREE,$=id=>document.getElementById(id),D2R=Math.PI/180;
const LINE=-450,MIN=50,MAX=800,FMIN=10,FMAX=300,FUSES=[10,30,60,120]; // F: on foot
const CLS={R:'recon',L:'light',M:'medium',H:'heavy'},PARTS=[['hull','Hull'],['turret','Turret'],['engine','Engine'],['track','Tracks']];
const FACES=[['Front',0],['Angled',30],['Side',90],['Rear angled',150],['Rear',180]];
let shots=0,total=0,last=null,ring=null,pending=[],deadT=0;
const target=()=>A.tanks.find(t=>!t.isPlayer),onFoot=()=>A.range.foot&&!!A.Soldier,kit=()=>window.KITS[A.range.kit];A.rangeTarget=target;
A.rangeTeam=()=>onFoot()?kit().team:VEH[A.range.me].team;const gap=()=>onFoot()?A.range.fdist:A.range.dist;
// playing on foot comes in its own files, fetched the first time it is picked
let footP=null;A.loadFoot=function(){if(A.CLIMB&&A.CLIMB.ready)return Promise.resolve(true);if(footP)return footP;const get=f=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=f;s.async=true;s.onload=ok;s.onerror=()=>no(new Error(f));document.head.appendChild(s)});
 get('snd/inf.js').catch(()=>{});return footP=get('infantry.js').then(()=>get('guns.js')).then(()=>get('fpg.js')).then(()=>get('fpguns.js')).then(()=>get('fprig.js')).then(()=>get('fpmodels.js')).then(()=>get('fpfit.js')).then(()=>get('footmatch.js')).then(()=>get('snipers.js')).then(()=>get('squad.js')).then(()=>get('jeep.js')).then(()=>get('fly.js')).then(()=>get('climb.js')).then(()=>get('bipod.js')).then(()=>get('zero.js')).then(()=>get('firemode.js')).then(()=>{if(A.REAL)A.REAL.wrapFoot();return !!A.JEEP&&!!A.FLY&&!!A.CLIMB}).catch(e=>{console.warn('[foot]',e);footP=null;return false})};
A.rangeDefaults=r=>{r=Object.assign({me:'m4',tgt:'tiger',face:0,dist:300,foot:false,kit:'bazooka',fdist:60,fuse:30,gun:'rifle'},r);if(['mg','carbine','bar','sniper','smg'].indexOf(r.gun)<0)r.gun='rifle';if(!window.KITS[r.kit])r.kit='bazooka';r.foot=!!r.foot;r.fdist=A.clamp(+r.fdist||60,FMIN,FMAX);if(FUSES.indexOf(r.fuse)<0)r.fuse=30;if(!VEH[r.me])r.me='m4';if(!VEH[r.tgt])r.tgt='tiger';r.dist=A.clamp(+r.dist||300,MIN,MAX);r.face=((+r.face||0)%360+360)%360;return r};

function drop(t){if(!t)return;if(t.mesh)A.scene.remove(t.mesh);if(t.flyTur){A.scene.remove(t.flyTur);A.flying=A.flying.filter(f=>f.o!==t.flyTur)}}
function clearRing(){if(ring){A.scene.remove(ring);ring.material.map.dispose();ring.material.dispose();ring=null}}
// a fresh target, or the same one moved: new armour, no holes
function placeTarget(){const r=A.range,team=A.rangeTeam()==='US'?'GER':'US',old=target();drop(old);if(old)A.tanks.splice(A.tanks.indexOf(old),1);clearRing();for(const c of A.crew)if(c.mesh)A.freeMesh(c.mesh);A.crew=[];A.crewQ=[];if(A.clearClip)A.clearClip();A.shells=A.shells.filter(s=>s.type==='MG');pending=[];
 {const t=new A.Tank(r.tgt,team,false,0,LINE+gap(),Math.PI+r.face*D2R);if(A.aiPaint)A.aiPaint(t);if(A.nameTank)A.nameTank(t);A.tanks.push(t)}shots=0;total=0;last=null;deadT=0;shoot=0;if($('rshot'))$('rshot').classList.add('hide');card()}
function placeMe(){const r=A.range,team=A.rangeTeam(),i=A.tanks.findIndex(t=>t.isPlayer);if(i>=0){drop(A.tanks[i]);A.tanks.splice(i,1)}if(A.player&&A.player.foot)A.player.dispose();A.playerTeam=team;
 if(onFoot()){const K=kit();A.player=new A.Soldier(K,0,LINE,0,r.fuse,A.gunFor(team,r.gun,K.era,K.key==='piat'?'UK':'US'));A.player.slot=0;return} // on foot you are not in the list of tanks
 const t=new A.Tank(r.me,team,true,0,LINE,0);t.slot=0;if(A.nameTank)A.nameTank(t);A.tanks.unshift(t);A.player=t}
A.rangeSetup=function(){for(const t of A.tanks)drop(t);A.tanks=[];placeMe();placeTarget();posts()};
A.rangeReset=function(){if(!A.range)return;placeTarget();SFX.click()};
// distance boards every 100 m beside the lane
function posts(){if(A.HEADLESS)return;for(let d=100;d<=MAX;d+=100){const z=LINE+d,x=-15,y=A.H(x,z);const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#e9e2c6';g.fillRect(0,0,128,64);g.fillStyle='#1d1c16';g.font='bold 50px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(d,64,35);
  const s=0.8+d/500,m=new T.Mesh(new T.PlaneGeometry(2.4*s,1.2*s),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));m.position.set(x,y+1.6+0.6*s,z);m.rotation.y=Math.PI;A.scene.add(m);
  const p=new T.Mesh(new T.BoxGeometry(0.15,1.8,0.15),A.mat(0x5a4a38));p.position.set(x,y+0.8,z+0.1);A.scene.add(p)}}
// where the last shell struck: a small ring that stays the same size on screen
function mark(at,col){clearRing();if(A.HEADLESS)return;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');for(const [w,s] of[[11,'#111'],[6,col]]){g.lineWidth=w;g.strokeStyle=s;g.beginPath();g.arc(32,32,24,0,7);g.stroke()}
 ring=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,depthWrite:false,fog:false,sizeAttenuation:false,transparent:true}));ring.position.copy(at);ring.renderOrder=19;A.scene.add(ring)}

// a close-up of the hit for the card: one extra frame per shot, drawn before the real one and without smoke
let shoot=0,snapC=null,distT=0;const gapNow=()=>{const t=target(),p=A.player;return Math.round(Math.hypot(t.pos.x-p.pos.x,t.pos.z-p.pos.z))};
function closeUp(){const cv=$('rshot'),R=A.renderer,t=target();if(!cv||!R||!ring||!A._cam)return;const p=A.player.pos,q=ring.position,d=new T.Vector3(p.x-t.pos.x,0,p.z-t.pos.z).normalize();
 snapC=snapC||new T.PerspectiveCamera(34,1,0.3,900);snapC.aspect=A._cam.aspect;snapC.updateProjectionMatrix();const c=t.pos.clone().lerp(q,0.5);c.y=t.pos.y+1.5;snapC.position.set(c.x+d.x*9.5+d.z*1.5,c.y+2.4,c.z+d.z*9.5-d.x*1.5);snapC.lookAt(c);
 ring.scale.setScalar(0.15*Math.tan(17*D2R));const my=A.player.mesh,was=my&&my.visible;if(my)my.visible=false;A.fxShow(false);if(!(A.ps&&A.ps.on&&A.ps.draw(R,A.scene,snapC)))R.render(A.scene,snapC);A.fxShow(true);if(my)my.visible=was;
 const s=R.domElement,h=s.height*0.72,w=Math.min(s.width,h*cv.width/cv.height);cv.getContext('2d').drawImage(s,(s.width-w)/2,(s.height-h)/2,w,h,0,0,cv.width,cv.height);cv.classList.remove('hide')}
A.rangeTick=function(dt){if(shoot){shoot=0;closeUp()}const p=A.player,t=target();p.apLeft=p.v.apShells;p.heLeft=p.v.heShells||p.v.munitions||30; // shells never run out
 if(p.foot){p.tickRockets();if((distT-=dt)<=0){distT=0.2;const el=$('rdist');if(el)el.textContent=gapNow()+' m'}}
 for(const s of A.shells)if(s.owner===p&&s.type!=='MG'&&!s._seen){s._seen=true;pending.push(s)}
 for(let i=pending.length-1;i>=0;i--){const s=pending[i];if(s.alive)continue;pending.splice(i,1);if(!s._hit&&t.alive){shots++;last={miss:true,type:s.type,n:shots};card()}}
 if(ring&&A._cam){const f=Math.tan(A._cam.fov*D2R/2);ring.scale.setScalar(0.05*f)}
 if(!t.alive){deadT+=dt;if(deadT>8&&!(A.cook&&A.cook.busy(t)))placeTarget()}else if(t.engineFire)card()};
// how many more of the same hit finish the target: the match's own sums, run on a copy
function more(r){const t=target();if(!r.dmg||!t.alive||r.type==='SATCHEL')return '';const h={...t.hp};let n=0;const what=r.type==='ROCKET'?'rocket':'shot';
 if(t.v.pct&&!r.arc){const f={v:t.v,hp:h,alive:true,dry:true},i=A.dmg.FACES.indexOf(r.face);while(f.alive&&n<40){A.vnHit(f,r.zone,i,r.shooter,r.scale,r.type);n++}}
 else{const z=r.zone;if(z==='track')return "Hits on the tracks alone won't destroy it.";while(h.hull>0&&n<40){n++;if(z==='turret'){const s=r.dmg-h.turret;h.turret=Math.max(0,-s);if(s>0)h.hull-=s;if(window.PH.turretZeroKills&&h.turret<=0)h.hull=0}else h.hull-=r.dmg}}
 return `<b>${n} more ${what}${n>1?'s':''}</b> like that to destroy it.${r.type==='ROCKET'&&n+r.n>2?' A man carries 2 in the game.':''}`}
// a.k.a. the game's own hit report, kept with what the target had before the shot
A.rangeReport=function(r){if(!A.range||!r.shooter||!r.shooter.isPlayer||r.target!==target())return;const s=r.shell,again=s&&s._hit;if(again&&!r.dmg)return; // a bounce that grazes the same tank twice counts once
 if(s)s._hit=true;if(!again)shots++;total+=r.dmg;const now=r.target.hp;last=Object.assign({n:shots},r,{now:{...now},dead:!r.target.alive});mark(r.at,r.dmg?'#8fe05a':r.kind.startsWith('ricochet')?'#ffc53d':'#ff5a45');shoot=1;card()};

const gun=r=>{const l=r.cls;return (r.shooter.v.cls==='SPA'?'This SPA counts as a ':'A ')+CLS[l]+' tank'+(r.shooter.v.cls==='SPA'?', which':"'s AP")};
const side=f=>/^(left|right)$/i.test(f)?f+' side':f;
function why(r){const F=r.cheek?'turret cheek':side(r.face),sq=r.ob!==undefined?`Hit at ${r.ob}° (0° is square on). `:'',lim=window.PH.autoRicochetDeg,band=window.PH.ricoBandDeg||0;
 if(r.arc){const q=r.arc,at=`Hit at ${q.ob}° (0° is square on). `;if(r.kind==='track hit')return q.zone==='hull'?'The tracks were already broken, so half the damage went into the hull.':'Any hit damages the tracks.';
  if(r.type==='HE')return q.chip?'HE only scratches armor this thick. Use AP.':'HE breaks through armor this thin.';if(!q.f)return q.flat?`${at}Too flat an angle, it glanced off.`:q.mm>=95&&r.face==='front'?`${at}${q.mm} mm at the ${F} bounces a gun that gets through ${q.punch} mm here. Aim for a weak spot, or for the side.`:`${at}${q.mm} mm at the ${F} is too much for a gun that gets through ${q.punch} mm here.`;
  if(q.spot)return `Right through a weak spot: the ${q.spot}.`;return `${at}Punch ${q.punch} mm against ${q.mm} mm at the ${F}: ${q.weak?'just enough for a light hit':'a full hit'}.`}
 if(r.type==='SATCHEL')return 'One satchel destroys any tank it is set on, whatever health it has left.';
 if(r.type==='ROCKET'){const vn=!!r.target.v.pct;if(r.kind==='track hit')return 'Rockets always damage the tracks.';if(r.kind==='no pen')return vn?"Rockets can't get through the front of the hull. Go for the turret, side or rear.":`${sq}Rockets count as a medium tank's AP, and that can't get through the ${F}. Try the side or rear.`;
  if(r.kind.startsWith('ricochet'))return `${sq}Too sharp an angle, the rocket glanced off.`;return vn&&r.zone==='turret'?'Rockets get through the turret from any angle.':`${sq}The rocket gets through the ${F}.`}
 if(r.type==='HE')return r.dmg?'HE hurts recon vehicles.':"HE can't get through this armor. It only hurts recon vehicles.";
 if(r.kind==='track hit')return 'Tracks take damage from any AP hit.';
 const need=(r.need||'').split('').map(l=>CLS[l]);const list=need.length>1?need.slice(0,-1).join(', ')+' or '+need[need.length-1]:need[0];
 if(r.kind==='no pen')return `${sq}${gun(r)} can't get through the ${F}. It takes a ${list} tank.`;
 if(r.kind.startsWith('ricochet'))return `${sq}Too sharp an angle: AP always bounces at ${lim}° or more, and sometimes from ${lim-band}°.`;
 return `${sq}${gun(r)} gets through the ${F}.`}
function card(){const el=$('rcard');if(!el||!A.range)return;const t=target(),r=last,k=a=>A.keyLabel?A.keyLabel(a):'';let h=`<h4>${t.v.name} · <span id="rdist">${gapNow()} m</span></h4>`;const ty={ROCKET:'Rocket',SATCHEL:'Satchel'};
 if(!r)h+='<p>Fire at the target to see the damage.</p>';
 else if(r.miss)h+=`<div class="res bad">MISSED</div><p>Shot ${r.n} · ${ty[r.type]||r.type}</p>`;
 else{const zone={hull:'hull',turret:'turret',engine:'engine',track:'tracks'}[r.zone]||r.zone;
  if(r.real){h+=`<div class="res ${r.real.good?'good':'bad'}">${r.real.big}</div><p>Shot ${r.n} · ${r.real.ammo||ty[r.type]||r.type} · ${r.dist} m</p>${r.sum?`<p>${r.sum}</p>`:''}${r.real.good||!r.sum?`<p class="out">${r.real.small}</p>`:''}`}else{
  h+=`<div class="res ${r.dmg?'good':'bad'}">${r.type==='SATCHEL'?'BLOWN UP':r.dmg?(r.type==='HE'?'DAMAGED':r.kind==='track hit'?'TRACK HIT':'PENETRATED'):r.kind.startsWith('ricochet')?'BOUNCED':r.type==='HE'?'NO DAMAGE':'NO PENETRATION'}${r.dmg?` <b>−${r.dmg}</b>`:''}</div>`;
  h+=`<p>Shot ${r.n} · ${ty[r.type]||r.type}${r.type==='SATCHEL'?'':` · ${r.dist} m · ${zone}, ${side(r.face)}`}</p><p>${why(r)}</p>`;
  if(r.split&&(r.pct||r.arc)){const q=r.split,un=r.pct?'%':'',L=[['turret','turret'],['track','tracks'],['hullDealt','hull']].filter(([z])=>q[z]>=0.5).map(([z,n])=>`${Math.round(q[z])}${un} off the ${n}`);if(L.length)h+=`<p>${L.join(', ')}</p>`}
  else if(r.dmg&&r.type!=='SATCHEL')h+=`<p>${r.base} damage, less ${r.res}% for ${side(r.face)} armor = ${r.dmg}</p>`;
  if(r.spill)h+='<p>The turret had less than that left, so the rest went into the hull.</p>';else if(r.zone==='engine'&&r.dmg)h+='<p>Engine hits also hurt the hull.</p>';
  const out=PARTS.filter(([z])=>z!=='hull'&&r.hp0[z]>0&&r.now[z]<=0).map(([,n])=>n==='Tracks'?'Tracks broken':n+' knocked out');if(r.fire)out.push('Engine on fire');
  {const m=more(r);if(m)h+=`<p class="more">${m}</p>`}
  if(r.dead)out.unshift(`DESTROYED in ${r.n} shot${r.n>1?'s':''}`);if(out.length)h+=`<p class="out">${out.join(' · ')}</p>`}}
 h+=A.REAL&&A.REAL.on&&!t.fly?A.REAL.state(t):PARTS.map(([z,n])=>{const v=t.v.hp[z],a=Math.max(0,t.hp[z]),b=r&&!r.miss?Math.max(a,r.hp0[z]):a;return `<div class="rb"><span>${n}</span><i><u style="width:${b/v*100}%"></u><s style="width:${a/v*100}%"></s></i><em>${b>a?Math.round(b)+' → ':''}${Math.round(a)}</em></div>`}).join('');
 if(t.alive&&t.engineFire&&!(A.REAL&&A.REAL.on))h+='<p class="out">On fire, still losing health</p>';
 $('rinfo').innerHTML=h;$('rOpen').textContent=`${onFoot()?'Change setup':'Change tanks'}${k('range')?' ('+k('range')+')':''}`;$('rNew').textContent=`New target${k('rangeReset')?' ('+k('rangeReset')+')':''}`}

// ---------- the setup panel: every choice applies at once, with the range still visible beside it ----------
function options(cur){return ['US','GER','JPN'].map(tm=>`<optgroup label="${tm==='US'?'United States':tm==='JPN'?'Japan':'Germany'}">${Object.keys(VEH).filter(k=>(VEH[k].nat==='JPN'?'JPN':VEH[k].team)===tm).map(k=>`<option value="${k}"${k===cur?' selected':''}>${VEH[k].name} (${window.vehClass(VEH[k])})</option>`).join('')}</optgroup>`).join('')}
function panel(){const r=A.range;$('rMe').innerHTML=options(r.me);$('rTgt').innerHTML=options(r.tgt);$('rFace').value=r.face;labels()}
function labels(){const r=A.range,f=onFoot(),chip=(on,d,v,t)=>`<button class="chip${on?' on':''}" data-${d}="${v}">${t}</button>`;
 $('rMode').innerHTML=chip(!f,'rmode','tank','In a tank')+chip(f,'rmode','foot','On foot');if(A.REAL&&$('rReal'))$('rReal').innerHTML=chip(A.REAL.on,'rreal',1,'Realistic')+chip(!A.REAL.on,'rreal',0,'Arcade');$('rTankBox').classList.toggle('hide',f);$('rFootBox').classList.toggle('hide',!f);
 if(f){$('rKits').innerHTML=Object.entries(window.KITS).map(([k,v])=>`<button class="chip kit${k===r.kit?' on':''}" data-rkit="${k}"><b>${v.name}</b><small>${v.who}</small></button>`).join('');$('rGun').innerHTML=(r.kit==='bazooka'?['rifle','carbine','smg','bar','mg','sniper']:kit().team==='GER'&&kit().era!=='vn'?['rifle','smg','mg','sniper']:['rifle','mg','sniper']).map(g=>chip(r.gun===g,'rgun',g,A.gunFor(kit().team,g,kit().era,r.kit==='piat'?'UK':'US').name)).join('');$('rFuse').innerHTML=FUSES.map(s=>chip(r.fuse===s,'rfuse',s,s+' s')).join('')}
 {const D=$('rDist');D.min=f?FMIN:MIN;D.max=f?FMAX:MAX;D.step=f?10:50;D.value=gap()}$('rDistV').textContent=gap()+' m';$('rFaceV').textContent=r.face+'°';$('rFaces').innerHTML=FACES.map(([n,d])=>`<button class="chip${r.face===d?' on':''}" data-rface="${d}">${n}</button>`).join('')}
A.rangeOpen=false;
A.rangePanel=function(on){if(!A.range)return;A.rangeOpen=on===undefined?!A.rangeOpen:on;$('rsetup').classList.toggle('hide',!A.rangeOpen);if(A.rangeOpen){panel();if(document.exitPointerLock)document.exitPointerLock()}else{if(document.activeElement)document.activeElement.blur();A.grabMouse()}};
A.rangeUI=function(on){document.body.classList.toggle('range',on);$('rcard').classList.toggle('hide',!on);if(!on){$('rsetup').classList.add('hide');A.rangeOpen=false;last=null;pending=[];ring=null;if(A.player&&A.player.rng){A.player.dispose();document.body.classList.remove('foot')}}else{card();A.rangePanel(true)}};
// moving the target puts a man on foot back on the line too, or he could end up inside it
function changed(me){A.saveSel();labels();if(me||A.player.foot){placeMe();A.uiSpawn()}placeTarget()}
if($('rsetup')){
 $('rMe').addEventListener('change',e=>{A.range.me=e.target.value;changed(true)});$('rTgt').addEventListener('change',e=>{A.range.tgt=e.target.value;changed()});
 $('rDist').addEventListener('input',e=>{A.range[onFoot()?'fdist':'dist']=+e.target.value;changed()});$('rFace').addEventListener('input',e=>{A.range.face=+e.target.value%360;changed()});
 $('rFaces').addEventListener('click',e=>{const b=e.target.closest('button');if(b){A.range.face=+b.dataset.rface;$('rFace').value=A.range.face;changed()}});
 $('rsetup').addEventListener('click',async e=>{const b=e.target.closest('button'),r=A.range;if(!b||!r)return;const d=b.dataset;
  if(d.rreal){A.REAL.set(d.rreal==='1');changed();return}
  if(d.rmode){const f=d.rmode==='foot';if(f&&!A.Soldier){b.textContent='Loading…';if(!await A.loadFoot()){b.textContent='Did not load, try again';return}if(A.range!==r)return}if(r.foot===f)return;r.foot=f;changed(true)}
  else if(d.rkit){r.kit=d.rkit;changed(true)}else if(d.rgun){r.gun=d.rgun;changed(true)}else if(d.rfuse){r.fuse=+d.rfuse;changed(true)}});
 $('rGo').addEventListener('click',()=>A.rangePanel(false));$('rMenu').addEventListener('click',()=>A.toLobby());$('rQuit').addEventListener('click',()=>A.toLobby());
 $('rOpen').addEventListener('click',()=>A.rangePanel());$('rNew').addEventListener('click',()=>A.rangeReset());
}
})(window.AH);
