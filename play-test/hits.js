// What a hit did, part by part (Kevin, 12-29: a turret hit "sometimes doesn't hurt the hull until it does over damage. That needs to be more obvious").
// The rule itself lives in units.js and is unchanged: a turret soaks up shells until it is knocked out, only what it can't take goes into the hull.
// 1. Over an enemy tank you hit: a TURRET bar above the HULL bar. What the hit took flashes white and drains, with the number beside it. Tracks show when you hit them.
// 2. The line at the top says which part took it and what happens next.
// 3. Hit yourself: the parts that took it blink on the tank in the crew box, with the numbers under it.
// ui.js calls A.hits.text, .bars and .mine. Never over the crosshair, the gun marker, the line at the top or a button. Online the host sends what was left (net.js, 'R').
(function(A){'use strict';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,NAME={turret:'TURRET',hull:'HULL',track:'TRACKS',engine:'ENGINE'},st=new WeakMap();
// what each part lost, and what the turret and tracks have left. null: nothing got through, or an old host that doesn't say how much spilled
function parts(r){if(!r.pen||!r.dmg||r.kind==='satchel'||r.spill===true&&!r.split)return null;const t=r.target,d={turret:0,track:0,engine:0,hull:0},L=r.left||{turret:t.hp.turret/t.v.hp.turret,track:t.hp.track/t.v.hp.track,hull:t.alive?t.hp.hull/t.v.hp.hull:0};
 if(r.pct&&r.split){for(const z of['turret','track'])d[z]=Math.round(r.split[z]);d.hull=Math.round(r.split.hullDealt===undefined?r.split.hull:r.split.hullDealt)}
 else if(r.zone==='turret'){d.hull=Math.round(+r.spill||0);d.turret=r.dmg-d.hull}else if(r.zone==='track')d.track=r.dmg;else{d.hull=r.dmg;if(r.zone==='engine')d.engine=r.dmg}
 return {d,left:L,u:r.pct?'%':''}}
// [main line, small line under it]
function text(r,mine){const p=parts(r);if(!p)return null;const {d,left,u}=p,F=r.face.toUpperCase(),v=r.target.v,z=r.zone,at=(n,x)=>`${n} −${x}${u}`,your=mine?'your ':'',HULL=mine?'Your hull':'The hull';
 const list=['turret','track','engine','hull'].filter(k=>d[k]>0&&!(k==='engine'&&!u)).map(k=>at((k==='turret'&&left.turret<=0?'TURRET OUT':NAME[k]),d[k]));if(!u&&d.engine)list[0]=at('ENGINE + HULL',d.hull);
 if(!list.length)return null;const through=z==='turret'&&!d.turret?'TURRET ':'',main=mine?`HIT · your ${list.join(', ')}${through?' through the turret,':''} from the ${F}`:`${r.type==='HE'||r.kind==='HE hit'?'HE':z==='track'?'HIT':r.arc&&r.arc.spot?'WEAK SPOT':r.arc&&r.arc.weak?'LIGHT HIT':'PEN'} · ${list.join(', ')}  (${through}${(F+' '+(A.ARC?A.ARC.res(r):r.res+'%')).trim()})`;
 if(r.left?left.hull<=0:!r.target.alive)return mine?[main,'']:[`DESTROYED · ${v.name}`,list.join(', ')+(through?' through the turret':'')];
 let s='';if(z==='turret'){const n=Math.max(1,Math.round(left.turret*v.hp.turret));
   if(!d.turret)s=`${mine?'Your':'Its'} turret was already out, so ${u?'the hit':'it all'} went into the hull.`;
   else if(left.turret<=0)s=(d.hull?'':`${HULL} took nothing. `)+(mine?'Turret hits now hurt your hull until you repair.':'Turret hits now go into the hull.');
   else if(!d.hull)s=`${HULL} took nothing. ${mine?'Your turret':'The turret'} still has ${n}${u} left.`}
 else if(z==='track')s=d.hull?'':`${HULL} took nothing.`+(left.track<=0?' Tracks broken.':'');
 return [main,s]}
// ---------- over the enemy ----------
function note(r){const p=parts(r),t=r.target;if(!p||!t)return;let s=st.get(t);if(!s)st.set(t,s={sh:{},n:{},T:0,trk:0});const now=performance.now();s.T=now;s.n={};
 for(const z of['turret','track','hull']){const f=clamp(p.left[z],0,1);if(p.d[z]>0){s.sh[z]=clamp(Math.max(f+p.d[z]/(t.v.hp[z]||1),s.sh[z]||0),0,1);s.n[z]='−'+p.d[z]+p.u}}
 if(p.d.track>0)s.trk=now;s.zero=r.zone==='turret'||r.zone==='track'?p.d.hull<=0:false}
const V=new (window.THREE.Vector3)(),W0=200;
function bars(c,W,H,dt,cam,g){let R=null;for(const t of A.tanks){if(!(t.barT>0))continue;t.barT-=dt;if(!t.alive)t.barT=Math.min(t.barT,1.2);
  V.set(t.pos.x,t.pos.y+t.v.dim.H+t.v.tur.h+2.2,t.pos.z).project(cam);if(V.z>1||Math.abs(V.x)>1.1||Math.abs(V.y)>1.1)continue;const x=(V.x+1)/2*W,y=(1-V.y)/2*H,s=st.get(t)||{sh:{},n:{},T:0,trk:0},now=performance.now(),age=(now-s.T)/1000;
  const Z=(now-s.trk<4500?['turret','track','hull']:['turret','hull']),k=H<430?0.8:1,w=W0*k,rh=17*k,h=Z.length*rh+4*k,bx=48*k,bw=100*k;
  // the closest free place to the spot above the tank; it keeps the one it has for as long as that is free
  if(!R){R=(A.hudRects||[]).slice();const m=document.getElementById('msg'),q=m&&m.classList.contains('show')&&m.getBoundingClientRect();if(q)R.push({l:q.left,t:q.top,r:q.right,b:q.bottom});const X=[[0,0]];if(g&&Math.abs(g.x)<1.2&&Math.abs(g.y)<1.2)X.push([g.x,g.y]);
   for(const[a,b]of X){const px=(a+1)/2*W,py=(1-b)/2*H;R.push({l:px-30,t:py-30,r:px+30,b:py+30})}
   if(document.body.classList.contains('sight'))R.push({l:0,t:H/2-30,r:W,b:H},{l:W/2-8,t:0,r:W/2+8,b:H})} // in the gun sight the marks run across and down from the middle: always above them, beside the upright line
  const x0=x-(bx+bw/2),y0=y+6-h,free=(X,Y)=>X>2&&X+w<W-2&&Y>2&&Y+h<H-2&&!R.some(q=>X<q.r+4&&q.l-4<X+w&&Y<q.b+4&&q.t-4<Y+h);let at=s.at;
  if(!at||!free(x0+at[0],y0+at[1])){at=null;let best=1e9;for(let j=-14;j<=8;j++)for(let i=-8;i<=8;i++){const D=Math.hypot(i*26,j*14*(j>0?1.5:1));if(D<best&&free(x0+i*26,y0+j*14)){best=D;at=[i*26,j*14]}}}
  if(!at)continue;s.at=at;const X=Math.round(x0+at[0]),Y=Math.round(y0+at[1]);R.push({l:X,t:Y,r:X+w,b:Y+h});
  c.save();c.globalAlpha=clamp(t.barT/0.8,0,1);c.fillStyle='rgba(12,12,8,.66)';c.fillRect(X,Y,age<2.6?w:bx+bw+4*k,h);c.font=`${Math.round(18*k)}px VT323,monospace`;c.textBaseline='middle';c.lineJoin='round';
  Z.forEach((z,i)=>{const yy=Y+3*k+i*rh,mid=yy+rh/2-1,f=t.alive?clamp(t.hp[z]/(t.v.hp[z]||1),0,1):z==='hull'?0:clamp(t.hp[z]/(t.v.hp[z]||1),0,1),hit=s.n[z]&&age<2.6;
   let q=s.sh[z];if(q===undefined||q<f)q=f;else if(age>0.7)q=Math.max(f,q-dt*0.9);s.sh[z]=q;
   c.textAlign='left';c.fillStyle=hit?'#fff':'#cfc79c';c.fillText(NAME[z],X+4*k,mid);c.fillStyle='rgba(255,255,255,.13)';c.fillRect(X+bx,yy+2*k,bw,rh-5*k);
   if(q>f){c.fillStyle=age<0.7&&(age*8|0)%2?'#ffd9a0':'#fff';c.fillRect(X+bx+bw*f,yy+2*k,bw*(q-f),rh-5*k)}
   c.fillStyle=f>0.5?'#8fbf5a':f>0.25?'#d9b13b':'#d0503a';c.fillRect(X+bx,yy+2*k,bw*f,rh-5*k);
   if(f<=0&&q<=0.02){c.textAlign='center';c.fillStyle='#ff9c86';c.fillText(z==='track'?'BROKEN':z==='hull'?'DESTROYED':'KNOCKED OUT',X+bx+bw/2,mid)}
   const n=hit?s.n[z]:z==='hull'&&s.zero&&age<2.6?'no loss':'';if(n){c.textAlign='left';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.8)';c.fillStyle=n==='no loss'?'#d6cfb2':z==='hull'?'#ffb08f':'#ffe49a';const tx=X+bx+bw+8*k;c.strokeText(n,tx,mid);c.fillText(n,tx,mid)}});
  c.restore()}}
// ---------- your own tank: the crew box (portraits.js) ----------
let tag=null,off=0;
{const e=document.createElement('style');e.textContent=`#pfcrew .hitz .z{animation:hitz .3s steps(2) 5;fill-opacity:.95}@keyframes hitz{50%{fill:#fff;stroke:#fff}}#pfcrew>.hitn{inset:auto 7px 7px 7px;height:16px;border:0;background:#a3301c;color:#fff;font:400 14px/16px VT323,monospace;text-align:center;white-space:nowrap;overflow:hidden;display:none}#pfcrew>.hitn.on{display:block}
#msg small{display:block;font-size:.76em;line-height:1.1;color:#efe8cf;text-align:center}@media (prefers-reduced-motion:reduce){#pfcrew .hitz .z{animation:none;fill:#fff}}`;document.head.appendChild(e)}
function mine(r){const p=parts(r),b=document.getElementById('pfcrew');if(!p||!b)return;if(!tag||tag.parentNode!==b){tag=document.createElement('div');b.appendChild(tag)}
 const L=['turret','track','engine','hull'].filter(z=>p.d[z]>0);for(const g of b.querySelectorAll('g[data-z],path[data-z]')){const o=L.includes(g.dataset.z);g.classList.remove('hitz','hitp');if(o){void b.offsetWidth;g.classList.add('hitz')}}
 const S={turret:'TURRET',track:'TRACKS',engine:'ENG',hull:'HULL'};tag.textContent=L.map(z=>S[z]+' −'+p.d[z]+p.u).join(' ')+(p.d.hull>0?'':' · HULL OK');tag.className='hitn on';clearTimeout(off);off=setTimeout(()=>{tag.className='hitn';for(const g of b.querySelectorAll('.hitz'))g.classList.remove('hitz')},2600)}
A.hits={parts,text,note,bars,mine};
})(window.AH=window.AH||{});
