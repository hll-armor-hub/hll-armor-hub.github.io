// Main menu: sky camera battle footage behind the title and deployment screens, one film per era (menu/ww2.mp4, menu/vn.mp4).
// The films were recorded in this game's own maps (build/menu-overhaul/film/). New films 2027-01-02 in the carved look: build/menu-art/ (film.js, jobs.js).
// Only the chosen era's film loads at first; the other follows once it plays. Nothing plays or decodes during a match.
window.AH=window.AH||{};
(function(A){
const $=id=>document.getElementById(id),title=$('title'),menu=$('menu'),box=$('mbg');if(!title||!menu||!box)return;
const SRC=window.MENU_VIDEO||{},src=(e,x)=>SRC[e+x]||'menu/'+e+x,V={},still=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
const era=()=>document.body.classList.contains('vn')?'vn':'ww2',open=el=>!el.classList.contains('hide');
function make(e){if(V[e])return V[e];const v=V[e]=document.createElement('video');v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.disablePictureInPicture=true;v.tabIndex=-1;v.setAttribute('aria-hidden','true');
 v.poster=src(e,'.jpg');v.preload=still?'none':'auto';let tried=false;
 v.onerror=()=>{if(tried||!v.getAttribute('src'))return;tried=true;fetch(src(e,'.mp4')).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{v.src=URL.createObjectURL(new Blob([b],{type:'video/mp4'}));sync()}).catch(()=>{})}; // some hosts refuse to stream: take the whole file instead; failing that, the still picture stays
 v.addEventListener('playing',()=>{if(e===era())setTimeout(()=>{if(on)make(e==='vn'?'ww2':'vn')},1500)},{once:true});
 if(!still)v.src=src(e,'.mp4');box.appendChild(v);return v}
let on=false;
function sync(){const t=open(title),m=open(menu),e=era();on=(t||m)&&!(A.isRunning&&A.isRunning());box.classList.toggle('hide',!on);box.classList.toggle('dim',m);document.documentElement.style.setProperty('--menupic','url("'+new URL(src(e,'.jpg'),document.baseURI).href+'")');
 if(on)make(e);
 for(const k in V){const v=V[k],me=k===e;v.classList.toggle('on',me);if(on&&me&&!document.hidden&&!still){if(v.paused){const p=v.play();if(p)p.catch(()=>{})}}else if(!on||document.hidden)v.pause();else if(!me)setTimeout(()=>{if(!v.classList.contains('on'))v.pause()},700)}} // the old era plays on while it fades out
// ---- deployment: one small panel. The game keeps drawing its own buttons (#maps, #teams, #vehs ...); this only rearranges them, and the map list and
// the three tabs press those buttons for you. So new maps, vehicles and options show up here by themselves
{const mk=(t,c,html,p)=>{const e=document.createElement(t);if(c)e.className=c;if(html)e.innerHTML=html;if(p)p.appendChild(e);return e};
 const maps=$('maps'),teams=$('teams'),vehs=$('vehs'),bar=menu.querySelector('.dbot2'),grp=id=>{const e=$(id);return e&&e.closest('.grp')};
 if(maps&&teams&&vehs&&bar){
  const P=mk('div','dp'),body=mk('div','dpb','',P),A1=mk('div','dpc','',body),A2=mk('div','dpc','',body);
  const h=menu.querySelector('h1');P.insertBefore(h,body);
  const mr=mk('div','dpr','<div class="row" id="dpMapL">Map</div><div class="dpm"><button class="dpa" data-d="-1" aria-label="Previous map">&#8249;</button><select id="dpMap" aria-labelledby="dpMapL"></select><button class="dpa" data-d="1" aria-label="Next map">&#8250;</button></div>',A1);
  const gm=$('gmodes');if(gm)A1.appendChild(gm);
  A1.appendChild(grp('teams'));
  const more=mk('details','dpo','<summary>More options</summary>');
  const fr=mk('div','dpr','<div class="row">Fight as</div>',A2),tabs=mk('div','chips dpt','',fr);fr.appendChild(vehs);if($('vnote'))fr.appendChild($('vnote'));
  const mapGrp=grp('maps'),eraGrp=grp('eras');maps.classList.add('hide');mapGrp.querySelector('.row').classList.add('hide');
  if(eraGrp)eraGrp.classList.add('hide'); // the era is picked on the title screen
  more.appendChild(mapGrp);for(const g of[...menu.querySelectorAll('.opts>.grp')])if(!P.contains(g)||g===eraGrp)more.appendChild(g);A1.appendChild(more);
  for(const c of[...menu.children])if(c!==bar)c.remove();
  menu.append(P);P.appendChild(bar);
  const sel=$('dpMap'),btns=()=>[...maps.querySelectorAll('button[data-map]')];
  const drawMaps=()=>{const b=btns();sel.innerHTML='';for(const x of b){const o=document.createElement('option');o.value=x.dataset.map;o.textContent=x.textContent;o.selected=x.classList.contains('on');sel.appendChild(o)}};
  const pick=k=>{const b=btns().find(x=>x.dataset.map===k);if(b)b.click()};
  sel.addEventListener('change',()=>pick(sel.value));
  mr.addEventListener('click',e=>{const a=e.target.closest('.dpa');if(!a)return;const b=btns(),i=b.findIndex(x=>x.classList.contains('on'));if(b.length)b[(i+ +a.dataset.d+b.length)%b.length].click()});
  const FLY=/^(huey|cobra)$/,kind=b=>b.dataset.veh?'tank':b.dataset.helipaint||FLY.test(b.dataset.footgun)?'fly':'foot',last={},NAME={tank:'Tank',foot:'On foot',fly:'Helicopter'};
  const drawVehs=()=>{const all=[...vehs.querySelectorAll('button.veh')],on=all.find(b=>b.classList.contains('on')),g=on?kind(on):'tank';if(on)last[g]=on.dataset.veh||on.dataset.footgun;vehs.dataset.g=g;
   for(const b of all){const n=b.querySelector('b'),t=n&&n.textContent.replace(/^(ON FOOT|FLY) · /,'');if(n&&t!==n.textContent)n.textContent=t}
   const free=k=>all.filter(b=>kind(b)===k&&!b.disabled&&!b.dataset.helipaint);tabs.innerHTML='';
   for(const k of['tank','foot','fly'])if(free(k).length){const t=mk('button','chip'+(k===g?' on':''),NAME[k],tabs);t.setAttribute('aria-pressed',k===g);t.onclick=()=>{const f=free(k);if(k!==g)(f.find(b=>(b.dataset.veh||b.dataset.footgun)===last[k])||f[0]).click()}}
   vehs.classList.toggle('lk',g==='tank'&&all.some(b=>b.dataset.veh&&b.disabled))};
  new MutationObserver(drawMaps).observe(maps,{childList:true});new MutationObserver(drawVehs).observe(vehs,{childList:true});drawMaps();drawVehs()}}
const mo=new MutationObserver(sync);for(const el of[title,menu,document.body])mo.observe(el,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',sync);addEventListener('pointerdown',()=>{if(on)sync()},true);addEventListener('keydown',()=>{if(on)sync()},true); // a browser that blocks autoplay starts it at the first touch
A.menuFilm={sync,V};sync();
})(window.AH);
