// Where the spoken lines stand (Kevin, 12-29: "the dialouge boxes cover half the screen"). Your crew's line (.co-wrap, callouts.js) and the tank radio (#radio) are kept in the free
// strip beside the team faces, never on a button, the crosshair, your own tank or a point marker. Self-installing: load last. It measures what is on the screen five times a second,
// so other buttons and other screen sizes need no change here.
// A.talkRects = the boxes on show (point markers in ui.js move out of their way); A.hudRects = everything a soldier's speech box must not cover (drawBubbles in ui.js)
(function(A){'use strict';
if(typeof document==='undefined'||window.__HEADLESS)return;
A.talkRects=[];A.hudRects=[];
const css=`body .co-wrap{font:400 21px/1.12 VT323,"Courier New",monospace;letter-spacing:0;background:rgba(18,18,12,.62);padding:4px 10px 5px;text-shadow:0 0 2px #000,0 1px 2px #000,0 0 4px #000;box-sizing:border-box;width:max-content;transition:opacity .25s ease;text-wrap:balance}
body .co-wrap.co-scared{background:rgba(58,18,10,.66)}body .co-wrap .co-role{font:inherit;font-size:.86em;color:#cfc79c}body .co-wrap .co-en{font:inherit;font-size:.86em;opacity:1;color:#d6cfb2;margin-top:0}
body.touch .co-wrap{font-size:18px;padding:3px 8px 4px}body.touch .co-wrap.tight{font-size:16px}
body.crewbox .co-wrap .co-role{display:none}
body #radio{box-sizing:border-box;pointer-events:none}body #radio div{background:rgba(16,18,12,.62);text-shadow:0 0 2px #000,0 1px 2px #000}body:not(.touch) #radio div:nth-last-child(n+3){display:none}body.touch #radio{font-size:15px;line-height:1.08}body.touch #radio div{padding:2px 7px 3px}body.touch #radio div:nth-last-child(n+2){display:none!important}`;
{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}
const $=i=>document.getElementById(i),put=(e,k,v)=>{if(e.style.getPropertyValue(k)!==v||e.style.getPropertyPriority(k)!=='important')e.style.setProperty(k,v,'important')};
const rect=e=>{if(!e)return null;const b=e.getBoundingClientRect();if(b.width<3||b.height<3)return null;const c=getComputedStyle(e);return c.visibility==='hidden'||c.display==='none'||+c.opacity===0?null:{l:b.left,t:b.top,r:b.right,b:b.bottom,e}};
const HUD='#tbtn .tb,#bExt,#cfg,#fs,#mini,#pts,#tickets,#clock,#compass,#compassN,#weap,#pfst,#pf,#pfme,#panel,#sightui,#prompt,#rpBtn,#guide,#aiminfo,#chatlog,#chatrow,#bChat';
function tick(){const b=document.body.classList,cw=document.querySelector('.co-wrap'),rad=$('radio'),wrap=$('hudwrap');if(!wrap||wrap.classList.contains('hide')){A.talkRects=[];A.hudRects=[];return}
 const W=innerWidth,H=innerHeight,touch=b.contains('touch'),lens=b.contains('sight')||b.contains('binos'),foot=b.contains('foot'),hud=[...document.querySelectorAll(HUD)].map(rect).filter(Boolean),by=i=>hud.find(q=>q.e.id===i);
 b.toggle('crewbox',!foot&&!!by('pfst')); // the crew box shows who is talking
 const pan=by('panel'),face=by('pfst')||by('pf')||(pan&&pan.b>H*.6?pan:null),fl=face&&face.l<W/2?face:null,left=fl?fl.r+9:10,lx=W/2-H*.47-8;
 // room to the right until the first button in this height
 const until=(l,r,t,bt)=>{for(const q of hud)if(q!==face&&q.l>=l-2&&q.l<r+8&&q.t<bt+4&&q.b>t-4)r=q.l-8;return r};
 if(!(touch&&lens)){if(rad)rad.style.removeProperty('opacity');if($('aimhint'))$('aimhint').style.removeProperty('opacity')}
 let slot=0;const cr=cw?cw.offsetHeight:0,show=!!cw&&cw.classList.contains('co-show');
 const line=(st,mw)=>{for(const k of['left','right','top','bottom','transform'])put(cw,k,st[k]||(k==='transform'?'none':'auto'));put(cw,'max-width',Math.round(mw)+'px')};
 const radio=(l,mw,bot)=>{put(rad,'left',Math.round(l)+'px');put(rad,'bottom',Math.round(bot)+'px');put(rad,'max-width','none');put(rad,'width',Math.round(mw)+'px')};
 if(touch&&!lens||touch&&lx<150){ // a phone: the strip between the faces and the ammunition box
  let base=8,r=until(left,W/2+40,H-62,H);const wp=by('weap');if(r-left<150&&wp){base=H-wp.t+5;r=until(left,W/2+90,H-base-44,H-base)} // the smallest phones have no room beside the ammunition box: just above it
  const w=Math.max(120,r-left);slot=Math.max(base>8?0:44,show?cr:0);if(cw){line({left:Math.round(left)+'px',bottom:Math.round(base)+'px'},w);cw.classList.toggle('tight',w<215)}
  const rw=Math.min(w,Math.max(120,W/2-H*.13-left)),bot=base+slot+4;if(rad)radio(left,until(left,left+rw,H-bot-46,H-bot)-left,bot)}
 else if(touch){ // looking through the sight on a phone: the dark corner left of the round picture, above the faces
  const bot=(fl?H-fl.t:0)+6,w=lx-8;slot=show?cr+4:0;if(cw){line({left:'8px',bottom:Math.round(bot)+'px'},w);cw.classList.toggle('tight',w<215)}if(rad)radio(8,w,bot+slot);
  // a hint in the same corner: it goes before the radio (which is still heard), but not before your crew
  const hint=$('aimhint'),q=hint&&hint.classList.contains('show')&&hint.offsetWidth?hint.getBoundingClientRect():null,pr=by('prompt'),hot=show&&q&&q.left<lx&&q.bottom>cw.getBoundingClientRect().top;
  if(hint)put(hint,'opacity',hot?'0':hint.classList.contains('show')?'1':'0');if(rad){const y=rad.getBoundingClientRect().top;put(rad,'opacity',rad.children.length&&(q&&!hot&&q.left<lx&&q.bottom>y||pr&&pr.l<lx&&pr.b>y)?'0':'1')}}
 else{ // a computer: a subtitle at the bottom edge, under your tank; the radio above the faces
  if(cw)line({left:'50%',bottom:'10px',transform:'translateX(-50%)'},Math.min(620,2*(W/2-left-4),2*(until(W/2,W,H-70,H)-W/2)));
  if(rad)radio(10,lens?Math.max(140,Math.min(290,lx-10)):Math.min(290,W*.3),(fl?H-fl.t:0)+8)}
 A.talkRects=[show?rect(cw):null].concat(rad?[...rad.children].map(rect):[],[...document.querySelectorAll('#chatlog div,#chatrow')].map(rect)).filter(Boolean);A.hudRects=hud.concat(A.talkRects)}
let last=0;const go=()=>{last=performance.now();try{tick()}catch(e){if(!go.err){go.err=1;console.warn('talkbox',e)}}};
setInterval(()=>{if(!document.hidden)go()},200);
// a new line is placed before it is first drawn
new MutationObserver(L=>{for(const m of L)if(m.type==='childList'?m.target.id==='radio'||m.target.className==='co-text':String(m.target.className||'').startsWith('co-wrap')&&!/co-show/.test(m.oldValue||'')){if(performance.now()-last>15)go();return}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});
A.talkbox={tick:go};
})(window.AH=window.AH||{});
