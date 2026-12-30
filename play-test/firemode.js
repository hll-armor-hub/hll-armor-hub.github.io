// Fire mode on foot: X (remappable) or the button on a phone switches the guns that had a selector between automatic and single shot. Loaded last in A.loadFoot, after zero.js.
// guns.js reads two things from the soldier: fmOne (one shot a press) and fmGap (seconds between shots, 0 = the gun's own). Computer soldiers never come here.
(function(A){
const S=A.Soldier.prototype,F=A.FPK;
const AUTO={k:'auto',n:'AUTO',pips:3},ONE={k:'one',n:'SINGLE',pips:1,one:1};
// The first mode is what the gun did before this and what it starts in; at most four a gun (two bits online). gap: seconds between shots
const M=A.FIREMODE={guns:{
 bar:[{k:'fast',n:'FAST AUTO',pips:3},ONE,{k:'slow',n:'SLOW AUTO',pips:2,gap:.16}], // the M1918A2 had 300-450 and 500-650 a minute and no single shot, the M1918 had single and fast; all three is Kevin's wish
 bren:[AUTO,ONE],m16:[AUTO,ONE],ak:[AUTO,ONE],
 f1:[AUTO,ONE],thompson:[AUTO,ONE]}, // the F1 had no lever: half a pull on the trigger gave single shots
 last:{},glow:1.4};
const of=M.of=p=>p&&p.foot&&!p.fly&&!p.roof&&p.gun?M.guns[p.gun.key]||null:null;
const can=p=>p.alive&&p.cur==='gun'&&!p.next&&!p.car&&!p.climb&&!p.inTank&&!p.fly&&!p.roof;
S.setFire=function(i){const L=tab(this);i=L&&L[i]?i:0;if(this.fm===i)return;const m=L?L[i]:null;this.fm=i;this.fmOne=!!(m&&m.one);this.fmGap=m&&m.gap||0;this.gQ=0};
const tab=p=>p.gun?M.guns[p.gun.key]||null:null;
// a new man keeps what you last chose for this gun
{const f=S.gunInit;S.gunInit=function(){const r=f.apply(this,arguments);this.fm=-1;this.setFire(M.last[this.gun.key]||0);return r}}
S.fireMode=function(){const L=of(this);if(!can(this))return;if(!L){this.say(`The ${this.gun.name} fires ${this.gun.auto?'automatic':'single shots'} only`,'bad');return}
 this.setFire((this.fm+1)%L.length);M.last[this.gun.key]=this.fm;M.known=1;this.fmT=performance.now();if(F&&F.snd)F.snd('click:'+(L[this.fm].one?1.25:1.05)+':1',this);else if(window.SFX)SFX.click()};
// the gun gives a little under the thumb
{const f=S.gunPose;S.gunPose=function(){const q=f.apply(this,arguments),t=(performance.now()-(this.fmT||-9e9))/170;if(t<1){const k=Math.sin(Math.PI*t)*(1-.6*this.ads)*(this.bp?.3:1);q[5]+=.05*k;q[1]-=.004*k}return q}}
// ---------- the sign beside the rounds left: one, two or three bullets and the word ----------
const css=document.createElement('style');css.textContent='.fmode{display:inline-block;color:#d8d0b4;margin-left:10px;white-space:nowrap}.fmode i{display:inline-block;width:4px;height:11px;margin-right:2px;border-radius:2px 2px 0 0;background:#d8b45a;vertical-align:-1px}.fmode i.o{opacity:.25}.fmode u{text-decoration:none;opacity:.6}.fmode.new{color:#ffe14a}#bMode{right:196px;bottom:166px;width:54px;height:54px;font-size:12px;line-height:1.05;display:none}';document.head.appendChild(css);
M.sign=p=>{const L=of(p);if(!L||p.cur!=='gun')return '';const m=L[p.fm]||L[0],hot=performance.now()-(p.fmT||-9e9)<M.glow*1000,key=!M.known&&!document.body.classList.contains('touch')&&A.keyLabel?A.keyLabel('i_fmode'):'';
 return `<span class="fmode${hot?' new':''}">${[1,2,3].map(i=>`<i${i>m.pips?' class="o"':''}></i>`).join('')} ${m.n}${key&&key!=='–'?` <u>[${key}]</u>`:''}</span>`};
// ---------- phones: a button of its own, only with a gun that has a choice ----------
let b=null,shown='';setInterval(()=>{const p=A.player,on=document.body.classList.contains('touch')&&p&&p.foot&&of(p)&&can(p)&&!A.rangeOpen,t=on?(of(p)[p.fm]||of(p)[0]).n:'';if(t===shown)return;shown=t;
 if(!b){const box=document.getElementById('tbtn');if(!box)return;b=document.createElement('button');b.className='tb';b.id='bMode';b.setAttribute('aria-label','Fire mode');b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();const q=A.player;if(q&&q.fireMode)q.fireMode()},{passive:false});box.appendChild(b)}
 b.style.display=on?'block':'none';if(on)b.textContent=t},120);
M.ready=1;
})(window.AH);
