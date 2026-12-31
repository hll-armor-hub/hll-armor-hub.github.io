// Zeroing on foot: hold Z (remappable) and turn the wheel to set the sight to a distance; on a phone tap - and + while aiming. Loaded last in A.loadFoot.
// Bullets already dropped before this (units.js, stepShell). The sight only turns the shot up by what the bullet falls over the set distance, and only while aiming.
// Tuning and the settings of every gun: A.ZERO. A short tap on the same key goes on to whatever else is on it (the bipod).
(function(A){
const S=A.Soldier.prototype,F=A.FPK,clamp=A.clamp,YD=.9144;
const seq=(a,b,s)=>{const o=[];for(let i=a;i<=b;i+=s||100)o.push(i);return o};
// u: what the real sight is marked in. set: its marks, stopped at 1000 because the maps are 1240 m wide. z: rear sight, front: front sight, leaf: where a rising ramp hinges (metres on the gun, see fpmodels.js). how: S stretches up, T slides up its ramp, L slides up in its ladder
const Z=A.ZERO={front:1.5,tap:250,idle:500,show:2.5,def:200,guns:{
 garand:{u:'yd',set:seq(100,1000),z:.012,front:-.716,how:'S'},
 carbine:{u:'yd',set:[150,300],z:.014,front:-.543,how:'S'},
 bar:{u:'yd',set:seq(300,1000),z:.041,front:-.727,how:'L'},
 m1919:{u:'yd',set:seq(200,1000),z:-.0185,front:-.3435,how:'L'},
 enfield:{u:'yd',set:seq(200,1000),z:-.2406,front:-.733,how:'T',leaf:-.344},
 bren:{u:'yd',set:seq(200,1000),z:.1148,front:-.693,how:'S'},
 kar98:{u:'m',set:seq(100,1000),z:-.2455,front:-.734,how:'T',leaf:-.317},
 mg42:{u:'m',set:seq(200,1000),z:-.2254,front:-.623,how:'T',leaf:-.32},
 mosin:{u:'m',set:seq(100,1000),z:-.2473,front:-.839,how:'T',leaf:-.305},
 dp:{u:'m',set:seq(100,1000),z:-.0091,front:-.635,how:'T',leaf:-.103},
 arisaka:{u:'m',set:seq(300,1000),z:-.2321,front:-.750,how:'S'},
 type99:{u:'m',set:seq(200,1000),z:-.0718,front:-.617,how:'S'},
 m16:{u:'m',set:[250,375],z:.0158,front:-.469,how:'S'},
 m60:{u:'m',set:seq(300,1000),z:-.0963,front:-.650,how:'L'},
 ak:{u:'m',set:seq(100,800),z:-.150,front:-.524,how:'T',leaf:-.209},
 rpd:{u:'m',set:seq(100,1000),z:-.1132,front:-.7167,how:'T',leaf:-.1753},
 mp40:{u:'m',set:[100,200],z:-.100,front:-.457,how:'S'},
 slr:{u:'yd',set:seq(200,600),z:.1064,front:-.4497,how:'S'},
 // telescopes: the drum on top. Like before, they start at 200
 a4s:{u:'yd',set:seq(100,1000)},m40:{u:'yd',set:seq(100,1000)},no4t:{u:'yd',set:seq(100,1000)},hts:{u:'yd',set:seq(200,1000)},kar98s:{u:'m',set:seq(100,1000)},pus:{u:'m',set:seq(100,1000)}},
 none:{thompson:'The sights of the Thompson are fixed',f1:'The sights of the F1 are fixed',t99s:'This scope cannot be adjusted. It is set for 200 m'}};
const of=Z.of=p=>p&&p.foot&&!p.fly&&p.gun?Z.guns[p.gun.key]||null:null;
// how far the shot has to point up (tangent) to come back to the line of sight at m metres: the game's own bullet, 820 m/s
const memo={};Z.up=m=>{if(memo[m]!==undefined)return memo[m];let x=.4,y=0,v=820,w=0;const h=1/480,k=1-.12*h;while(x<m){w=(w-9.81*h)*k;v*=k;x+=v*h;y+=w*h}return memo[m]=-y/m};
const ix=p=>{const g=of(p);if(!g)return 0;const d=p.gun.scope?Math.max(0,g.set.indexOf(Z.def)):0;return clamp(p.zi===undefined?d:p.zi|0,0,g.set.length-1)};
Z.metres=p=>{const g=of(p);return g?g.set[ix(p)]*(g.u==='yd'?YD:1):0};
const aimUp=p=>of(p)?Z.up(Z.metres(p)):0;
S.zeroStep=function(d){const g=of(this);if(!g||!this.alive||this.cur!=='gun')return;const i=ix(this),j=clamp(i+d,0,g.set.length-1);this.zUsed=Z.known=1;this.zi=j;if(j!==i&&window.SFX)SFX.ui(0)};
// ---------- the shot ----------
{const s0=S.shoot,SC=A.SCOPE,z0=SC.zero;S.shoot=function(){const g=of(this);if(this.gun.scope){SC.zero=g?aimUp(this):z0;try{return s0.apply(this,arguments)}finally{SC.zero=z0}}
 const k=g?clamp((this.ads-.5)/.4,0,1):0;if(!k)return s0.apply(this,arguments);const d0=this.dir,up=aimUp(this)*k,own=Object.prototype.hasOwnProperty.call(this,'dir');this.dir=function(o){const r=d0.call(this,o);r.y+=up*Math.hypot(r.x,r.z);return r.normalize()};
 try{return s0.apply(this,arguments)}finally{if(own)this.dir=d0;else delete this.dir}}}
// ---------- the key ----------
const can=p=>p.alive&&p.cur==='gun'&&!p.car&&!p.climb&&!p.inTank&&!p.fly;
S.zDown=function(tap){this.zT=performance.now();this.zTap=tap;this.zUsed=0;this.zTold=0};
S.zTick=function(on){if(this.zT===undefined)return;const t=performance.now()-this.zT;if(!on){const f=this.zTap;this.zT=this.zTap=undefined;this.zOn=false;if(f&&!this.zUsed&&t<Z.tap)f();return}
 this.zOn=can(this)&&!!of(this);if(t>Z.tap&&!this.zTold&&can(this)&&!this.zOn){this.zTold=1;this.say(Z.none[this.gun.key]||'These sights cannot be adjusted','bad')}};
{const w0=S.wheel;S.wheel=function(d){if(this.zOn)return this.zeroStep(d<0?1:-1);if(this.zT!==undefined&&can(this))return;return w0.apply(this,arguments)}}
// ---------- the sight itself: the peep or notch climbs and the muzzle comes up with it. Shown Z.show times as large as it is, a real one moves a few millimetres ----------
if(F&&F.Part&&A.gunBuild){const P=F.Part.prototype,a0=P.add;P.add=function(){const b=this.p.length/3,r=a0.apply(this,arguments);(this.sg||(this.sg=[])).push([b,this.p.length/3]);return r};
 // which pieces move, found by place: [part, first, last, y at the foot, height, 1 = ramp]
 const pieces=(def,g)=>{if(def.zp)return def.zp;const L=def.zp=[],[sx,sy]=def.sight;for(const k in def._m){const q=def._m[k];if(!(q instanceof F.Part)||!q.sg)continue;for(const[i,j]of q.sg){let x0=9,x1=-9,y0=9,y1=-9,z0=9,z1=-9;for(let v=i*3;v<j*3;v+=3){const x=q.p[v],y=q.p[v+1],z=q.p[v+2];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)}
   const zc=(z0+z1)/2,hw=(x1-x0)/2;if(Math.abs((x0+x1)/2-sx)>.002||hw>.0145||hw<.004)continue;if(Math.abs(zc-g.z)<.003&&z1-z0<.007&&y1>=sy-.0012&&y0<sy){if(!(g.how==='L'&&y1>sy+.02))L.push([k,i,j,y0,g.how==='S'?y1-y0:0,0])}
   else if(g.how==='T'&&y1>sy-.024&&y1<=sy+.001){if(z1-z0<.0125&&Math.abs(zc-g.z)<.012)L.push([k,i,j,y0,0,0]);else if(hw<.0087&&z0>g.leaf-.004&&z1<g.z+.003&&z1-z0>.03)L.push([k,i,j,z0,z1-z0,1])}}}return L};
 const grow=def=>{if(def.fs)return;def.fs=[];const[sx,sy,sz]=def.sight,K=Z.front;for(const k in def._m){const q=def._m[k];if(!(q instanceof F.Part)||!q.sg)continue;for(const[i,j]of q.sg){let x0=9,x1=-9,y1=-9,z0=9,z1=-9;for(let v=i*3;v<j*3;v+=3){const x=q.p[v],y=q.p[v+1],z=q.p[v+2];x0=Math.min(x0,x);x1=Math.max(x1,x);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  if(z1>sz-.1||z1-z0>.06||y1<sy-.003||y1>sy+.022||Math.abs((x0+x1)/2-sx)>.014||x1-x0>.04)continue;def.fs.push([k,z1,x1-x0,y1-sy]);for(let v=i*3;v<j*3;v+=3){q.p[v]=sx+(q.p[v]-sx)*K;q.p[v+1]=sy+(q.p[v+1]-sy)*K}}}};
 const b0=A.gunBuild;A.gunBuild=function(p){const G=p.gun,def=F.GUN[G.key]||F.GUN[G.shape]||F.GUN.garand;if(!G.scope&&def.make){if(!def._m)def._m=def.make();grow(def)}b0.apply(this,arguments);const n=p.hands&&p.hands.gun;p.zU=0;if(n)n.zU=0};
 const pose=(p,n,g,u)=>{const d=n.def,seen=new Set();for(const[k,i,j,o,l,ramp]of pieces(d,g)){const m=n.pt[k];if(!m)continue;const a=m.geometry.attributes.position,q=d._m[k].p;for(let v=i;v<j;v++){const y=q[v*3+1];a.array[v*3+1]=y+u*(ramp?clamp((q[v*3+2]-o)/l,0,1):l?clamp((y-o)/(l*.3),0,1):1)}seen.add(a)}for(const a of seen)a.needsUpdate=true};
 const g0=S.gunPose;S.gunPose=function(h){const q=g0.apply(this,arguments),g=of(this),n=h.gun;if(!g||!g.how||!n||!n.pt)return q;const w=(aimUp(this)-Z.up(g.set[0]*(g.u==='yd'?YD:1)))*Z.show;this.zU=(this.zU||0)+(w-(this.zU||0))*.3;if(Math.abs(w-this.zU)<2e-5)this.zU=w;
  const u=this.zU*(g.z-g.front);if(n.zU!==u){n.zU=u;pose(this,n,g,u)}if(this.zU){const a=this.ads*this.ads*(3-2*this.ads);q[1]+=g.front*this.zU*a;q[3]+=this.zU*a}return q}}
// ---------- on the screen ----------
let el=null,last=0,shown='';const touch=()=>document.body.classList.contains('touch');
function make(){const st=document.createElement('style');st.textContent='#zero{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:8px;font:20px/1 VT323,monospace;color:#e9e2c8;pointer-events:none;white-space:nowrap}#zero.hide{display:none}#zero>span{background:rgba(18,18,12,.72);padding:6px 12px;border-radius:3px;text-align:center}#zero b{color:#ffe14a;font-weight:400;font-size:24px}#zero i{font-style:normal;opacity:.55;margin:0 7px}#zero small{display:block;font-size:16px;opacity:.85;margin-top:4px}#zero button{display:none;width:46px;height:46px;border-radius:8px;background:rgba(30,30,20,.7);border:2px solid rgba(230,220,180,.55);color:#f1e9cf;font:700 24px "Archivo Narrow",sans-serif;pointer-events:auto}body.touch #zero button{display:block}body.touch #zero{bottom:12px;gap:5px;font-size:17px}body.touch #zero b{font-size:20px}body.touch #zero small{font-size:14px;margin-top:2px}body.touch #zero>span{padding:5px 8px;min-width:62px}body.cfg #zero{display:none}body.touch.zeroing #weap{bottom:62px;height:20px;padding-bottom:0;box-sizing:content-box;overflow:hidden}';document.head.appendChild(st);
 el=document.createElement('div');el.id='zero';el.className='hide';el.innerHTML='<button aria-label="Sight nearer">−</button><span></span><button aria-label="Sight farther">+</button>';document.body.appendChild(el);const b=el.querySelectorAll('button');
 [-1,1].forEach((d,i)=>{const f=e=>{e.preventDefault();e.stopPropagation();const p=A.player;if(p&&p.zeroStep)p.zeroStep(d)};b[i].addEventListener('touchstart',f,{passive:false});b[i].addEventListener('mousedown',f)});
 setInterval(()=>{if(performance.now()-last>Z.idle&&shown){shown='';el.classList.add('hide');document.body.classList.remove('zeroing')}},150)}
{const d0=S.draw;S.draw=function(){const r=d0.apply(this,arguments);if(A.HEADLESS)return r;const g=of(this),hold=this.zOn&&performance.now()-this.zT>150;if(!g||!can(this)||A.rangeOpen||!(hold||this.ads>.6&&!(this.gRl>0)))return r;if(!el)make();last=performance.now();
 const i=ix(this),s=g.set,m=Math.round(s[i]*YD),t=touch(),key=A.keyLabel?A.keyLabel('i_zero'):'';let h=`<b>${s[i]} ${g.u}</b>`;if(hold&&!t)h=`${i?`<i>${s[i-1]}</i>`:''}${h}${i<s.length-1?`<i>${s[i+1]}</i>`:''}`;else if(!t)h='Sight '+h;
 const sm=[];if(g.u==='yd')sm.push(m+' m');if(!t&&hold)sm.push('wheel up: farther');else if(!t&&!Z.known&&key)sm.push(`hold ${key} + wheel`);if(sm.length)h+=`<small>${sm.join(' · ')}</small>`;
 if(h!==shown){if(!shown){el.classList.remove('hide');document.body.classList.add('zeroing')}el.querySelector('span').innerHTML=shown=h}return r}}
Z.ready=1;
})(window.AH);
