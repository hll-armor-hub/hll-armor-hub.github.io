// Map loading (Kevin, 2027-01-02: "the loading just needs to be as fast as possible", "a progress bar on like how far we are"). Load right after looks.js.
// A.LOAD.warm(): while the menu is open: the surface pictures of the carved look and your own tank. Nothing here changes a picture or a rule.
// The bar adds up what is really done: files that arrived, the built map, prepared shaders, the first pictures. It never goes back. ui.js calls begin, step and ready.
(function(A){'use strict';
if(typeof document==='undefined'||window.__HEADLESS)return;
const W={files:.25,build:.35,draw:.25,men:.1,show:.05},SIZE=s=>/1024\.js/.test(s)?1.9:/gear/.test(s)?.2:/^carved/.test(s)?.9:.05,KEY=/^(maps|carved|tankhd)\//;
const S=A.LOAD={at:0,on:false,wait:3000,log:null,done:{}};let need=new Map(),t0=0;
const src=e=>e.tagName==='SCRIPT'&&e.getAttribute('src')||'',paint=()=>{const b=document.getElementById('ldfill'),p=document.getElementById('ldprog');if(b){b.style.transitionDuration='';b.style.transform='scaleX('+S.at.toFixed(3)+')'}if(p)p.textContent=Math.floor(S.at*100+.001)+'%'};
const sum=()=>{if(!S.on)return;let a=0,n=0;for(const q of need.values()){n+=q.w;if(q.ok)a+=q.w}S.done.files=S.done.map?(n?a/n:1):0;let v=0;for(const k in W)v+=W[k]*Math.min(1,S.done[k]||0);if(v>S.at){S.at=Math.min(1,v);paint()}};
// a file counts from the moment the game asks for it until it has arrived (or failed: then today's stand-in is used)
new MutationObserver(l=>{for(const r of l)for(const e of r.addedNodes){const s=src(e);if(KEY.test(s)&&!need.has(s))need.set(s,{w:SIZE(s),ok:false})}}).observe(document.head,{childList:true});
for(const k of['load','error'])document.addEventListener(k,e=>{const t=e.target,q=t&&t.tagName&&need.get(src(t));if(q){q.ok=true;sum()}},true);
S.begin=()=>{for(const[k,q]of need)if(q.ok)need.delete(k);S.on=true;S.at=0;S.done={};S.log=[];t0=performance.now();S.mark('start');paint()};
S.mark=k=>{if(S.log)S.log.push([k,Math.round(performance.now()-t0)])};
S.step=(k,v=1)=>{S.done[k]=v;if(v===1)S.mark(k);sum()};
// the map is built in one go, and the page can't be updated meanwhile: the bar alone glides on, as long as it took last time on this device, and stops short of the next real step
S.glide=(k,to)=>{let ms=0;try{ms=+localStorage.getItem('ahbuild')}catch(e){}if(!(ms>100&&ms<60000))ms=A.CTRL&&A.CTRL.phone?5000:1800;const b=document.getElementById('ldfill');if(b){b.style.transitionDuration=ms+'ms';b.style.transform='scaleX('+(S.at+W[k]*to).toFixed(3)+')'}S.b0=performance.now()};
S.built=()=>{try{localStorage.setItem('ahbuild',Math.round(performance.now()-S.b0))}catch(e){}S.step('build')};
S.end=()=>{if(!S.on)return;S.at=1;paint();S.on=false;S.mark('shown')};
// the men and tanks of this match are complete, or can't come
S.men=()=>{const C=A.CARVED,H=A.SH2;let a=0,n=0;if(C&&C.on&&A.LOOK&&A.LOOK.mode===2&&((C.men||{})[String(A.mapKey||'').replace('_night','')]||[]).some(Boolean)){n++;if(C.load)C.load();if(C.ready)a++}if(H&&H.kinds)for(const k in H.kinds){n++;if(H.kinds[k].ok||H.kinds[k].bad)a++}if(A.LATE&&A.LATE.part()<1){n++;a+=A.LATE.part()}return n?a/n:1};
S.warm=tank=>{const s=A.sel;if(!s||!A.LOOK||!A.LOOK.of(s.look))return;A.LOOK.early();
 if(tank&&s.look==='puppet'&&s.veh&&!s.foot&&A.SH2&&A.SH2.on&&A.SH2.load)try{A.SH2.load(s.veh)}catch(e){}};
addEventListener('load',()=>{const p=A.preloadMap;if(p)A.preloadMap=function(){const r=p.apply(this,arguments);S.warm(1);return r};
 // with friends: the map the host has picked comes while everybody is still in the lobby
 let last='';setInterval(()=>{const N=A.NET;if(!N||N.mode!=='guest'||N.phase!=='lobby'||!N.room||!N.room.map||N.room.map===last)return;last=N.room.map;if((window.MAP_LIST||[]).some(m=>m.key===last))A.preloadMap(last)},1000);
 setTimeout(()=>{if(A.sel&&A.LOOK&&A.LOOK.of(A.sel.look))A.LOOK.early()},300)});
})(window.AH=window.AH||{});
