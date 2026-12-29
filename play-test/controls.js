// Phone or PC? The one place that decides it; every other file asks here. Loaded right after data.js, before everything that asks.
//  A.CTRL.touch  phone controls right now (buttons on the screen, no mouse capture). Can change at any moment: ask each time, or listen with on()
//  A.CTRL.phone  the device is a phone or tablet: lighter graphics, fewer soldiers. A finger on a laptop's screen never changes this
//  A.CTRL.pref   the player's own choice in Settings: auto, pc or phone
// A touchscreen alone says nothing: many PCs have one. The main pointer decides at the start, after that what the player really uses.
(function(A){
const nav=navigator,ua=nav.userAgent||'',hasTouch=('ontouchstart' in window)||nav.maxTouchPoints>0;
// iPads call themselves Macs; no Mac has a touchscreen
const mobile=hasTouch&&(/Android|iPhone|iPad|iPod|Mobile/i.test(ua)||/Macintosh/.test(ua));
const mq=window.matchMedia?matchMedia('(hover:hover) and (pointer:fine)'):null,guess=()=>hasTouch&&(mobile||!(mq&&mq.matches));
let pref='auto';try{const s=JSON.parse(localStorage.getItem('ahtank')||'{}');if(s&&(s.ctrl==='pc'||s.ctrl==='phone'))pref=s.ctrl}catch(e){}
let touch=pref==='auto'?guess():pref==='phone',mouse=false,first=guess();const L=[];
const C=A.CTRL={hasTouch,mobile,get touch(){return touch},get pref(){return pref},get phone(){return mobile||first&&!mouse&&pref!=='pc'},on(f){L.push(f)},
 set(p){pref=p==='pc'||p==='phone'?p:'auto';to(pref==='auto'?fingers.size>0||(used?used==='touch':guess()):pref==='phone',true)}};
function to(t,tell){if(t===touch&&!tell)return;touch=t;for(const f of L)f(t)}
// ---------- what the player really uses ----------
// Pointer events name their source, so the mouse events a browser makes up after a touch never count as a mouse
const now=()=>performance.now(),fingers=new Set();let used='',touchAt=-1e9,mvAt=0,mvN=0,mvD=0,mobKey=-1e9,mobMouse=-1e9;
const quiet=ms=>!fingers.size&&now()-touchAt>ms;
function pc(from){
 if(mobile){ // a tablet with only a mouse or only a keyboard keeps its buttons on the screen, it can't be played without them; both together is a PC
  if(from==='key')mobKey=now();else mobMouse=now();if(!quiet(4000)||now()-mobKey>2e4||now()-mobMouse>2e4)return}
 const p=C.phone;used='mouse';mouse=true;if(pref==='auto')to(false,p!==C.phone);else if(p!==C.phone)to(touch,true)}
const finger=e=>{if(e.pointerType!=='touch'||!e.isTrusted)return;touchAt=now();if(e.type==='pointerdown'){fingers.add(e.pointerId);used='touch';if(pref==='auto')to(true)}else if(e.type!=='pointermove')fingers.delete(e.pointerId)};
for(const k of['pointerdown','pointermove','pointerup','pointercancel'])addEventListener(k,finger,true);
addEventListener('blur',()=>fingers.clear());
addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.isTrusted&&quiet(700))pc('mouse')},true);
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!e.isTrusted||!touch&&!C.phone||!quiet(700))return;const t=now();if(t-mvAt>800)mvN=mvD=0;mvAt=t;mvN++;mvD+=Math.abs(e.movementX)+Math.abs(e.movementY);if(mvN>=3&&mvD>=12){mvN=mvD=0;pc('mouse')}},true); // a nudge of the table is not a player
addEventListener('keydown',e=>{const t=e.target;if(!e.isTrusted||e.repeat||!touch&&!C.phone||!quiet(1500)||e.isComposing||t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||'')))return;if(/^(Key[A-Z]|Digit\d|Arrow\w+|Space|Shift\w+|Tab|Enter)$/.test(e.code))pc('key')},true); // the keyboard on a phone's screen only types into fields
// a keyboard clipped on or folded away changes the main pointer
if(mq){const f=()=>{if(mobile)return;first=guess();if(pref==='auto'&&!fingers.size){used='';to(first)}};if(mq.addEventListener)mq.addEventListener('change',f);else if(mq.addListener)mq.addListener(f)}
})(window.AH);
