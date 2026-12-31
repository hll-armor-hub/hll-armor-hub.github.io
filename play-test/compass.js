// Compass (Kevin, 12-31: "super super super simple compass", then "bearings on there too so you can call out those in between ... think normal milsim compass").
// One strip under the clock: N NE E SE S SW W NW, a number every 15 degrees, a tick every 5, and the exact bearing you look at below the middle mark.
// North is the top of the map, the same as on the small map. It reads the game camera (A._cam), so it works in a tank, in the sight, with binoculars and on foot. Self-installing.
(function(A){'use strict';
if(typeof document==='undefined'||window.__HEADLESS)return;
const H=39,BAR=23,PX=2.1; // height, height of the strip itself, pixels per degree
// a phone has the HATCH button to the right of the clock: the strip gets narrower there, and the bearing stands left of it, and with no room at all only the bearing is left
const css=`#compass{position:fixed;top:80px;left:50%;transform:translateX(-50%);width:300px;height:${H}px;pointer-events:none}
body.touch #compass{top:68px;height:23px;width:clamp(44px,calc(100vw - 2*(min(34vh,210px) + 216px)),300px)}
#compassN{position:fixed;top:68px;right:calc(50vw + clamp(44px,calc(100vw - 2*(min(34vh,210px) + 216px)),300px)/2 + 3px);width:34px;height:23px;background:rgba(18,18,12,.6);color:#ffd84a;font:20px/23px VT323,monospace;text-align:center;pointer-events:none}#compassN[hidden]{display:none}
#prompt{top:122px}body.touch #prompt{top:95px}#hold{top:122px}.msg{top:max(22%,124px)}#mouseTip{top:calc(max(22%,124px) + 46px)}
body.range #compass,body.ac130 #compass,body.painting #compass,body.range #compassN,body.ac130 #compassN,body.painting #compassN{display:none}`; // the lines below the clock move down to make room
const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);
const cv=document.createElement('canvas');cv.id='compass';cv.setAttribute('aria-hidden','true');document.getElementById('hudwrap').appendChild(cv);
const num=document.createElement('div');num.id='compassN';num.hidden=true;num.setAttribute('aria-hidden','true');cv.after(num);
const c=cv.getContext('2d'),NAME=['N','NE','E','SE','S','SW','W','NW'],pad=d=>String(d).padStart(3,'0');let last=-1,lastR=0,lastW=0;
// 0 = north (top of the map), 90 = east
A.heading=()=>{const m=A._cam&&A._cam.matrixWorld.elements;return m?(Math.atan2(-m[8],m[10])*180/Math.PI+360)%360:0};
function draw(h,r,W,hh){const phone=hh<H,strip=W>=80;cv.width=Math.round(W*r);cv.height=Math.round(hh*r);c.scale(r,r);c.textAlign='center';c.textBaseline='middle';const mid=W/2;
 if(strip){c.fillStyle='rgba(18,18,12,.6)';c.fillRect(0,0,W,BAR);
  for(let d=0;d<360;d+=5){const o=((d-h+540)%360)-180,x=mid+o*PX,e=mid-Math.abs(x-mid);if(e<0)continue;const big=d%15===0;c.globalAlpha=Math.min(1,e/14);
   c.fillStyle='#e9e3cc';c.fillRect(x-.5,0,1,big?6:3);if(!big||e<9)continue;
   if(d%45===0){c.font='20px VT323,monospace';c.fillStyle=d?'#fff':'#ffd84a';c.fillText(NAME[d/45],x,15)}else{c.font='15px VT323,monospace';c.fillStyle='#d6cfb2';c.fillText(pad(d),x,15)}}
  c.globalAlpha=1;c.fillStyle='#ffd84a';c.beginPath();c.moveTo(mid-4,0);c.lineTo(mid+4,0);c.lineTo(mid,6);c.fill()}
 if(num.hidden!==!(phone&&strip))num.hidden=!(phone&&strip);const n=pad(Math.round(h)%360);if(phone&&strip){num.textContent=n;return}
 const y=phone?0:BAR;c.fillStyle='rgba(18,18,12,.6)';c.fillRect(mid-17,y,34,phone?hh:H-BAR);c.fillStyle='#ffd84a';c.font='20px VT323,monospace';c.fillText(n,mid,y+(phone?12:8))}
(function loop(){requestAnimationFrame(loop);const W=cv.clientWidth;if(!A._cam||!W)return;const h=A.heading(),r=Math.min(3,window.devicePixelRatio||1);if(Math.abs(h-last)<.1&&r===lastR&&W===lastW)return;last=h;lastR=r;lastW=W;draw(h,r,W,cv.clientHeight)})();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{last=-1});
})(window.AH=window.AH||{});
