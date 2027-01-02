// Team portraits (Kevin, 12-28): your own face, larger, and at the bottom left a group with
// a face for each other tank on YOUR side; on foot, your squad. In a tank (Kevin, 12-29) your face and the crew box sit on top of that group:
// a tank from above whose parts are coloured by their health, with a seat for driver, gunner, loader and commander that lights up while that man talks.
// It takes the place of the old Hull/Turret/Engine/Track panel; the tank's name and points stand on a line between the two rows.
// A friend's username stands under their face.
// The face gets bloodier as the tank is shot up and goes dead when it is knocked out; the little tank under it empties like a gauge.
// Whoever is speaking lights up for as long as the line plays (tank radio, your own crew, your squad). Never shows anything about the enemy.
// A new man also has a new name (Kevin, 12-29): two living men never share a face or a name, and one face with one name never comes twice in a match.
// Cartoon gore (Kevin, 12-29): how a man died decides what is left of his head, see 'how he died'. Only with Blood on; its pictures are not even fetched without it.
// A dead man stays dead (Kevin, 12-29): whoever takes his place has another face, see 'who is who'.
// Self-installing, no hooks in other files: load faces.js and this after ui.js and names.js. It reads the game ten times a second and touches the page
// only when something changes. Switch: Settings, "Team portraits" (A.sel.portraits). Blood follows the Blood switch.
(function(A){'use strict';
if(typeof document==='undefined'||window.__HEADLESS||!A.FACES)return;
const FW=96,FH=112,CALM=0,LEFT=1,RIGHT=2,TALK=3,TEETH=4,SHOUT=5,DEAD=6,DERP=7,GA=8,GB=9,TORN=10,TORNS=11,GRIN=12,ALL=20; // from GA on: gore. ALL+0..6 are the same for every man: 0 spine, 1 fountain, 2 burnt, 3 on fire, 4 duck, 5 cool, 6 flag
const $=i=>document.getElementById(i),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>x<a?a:x>b?b:x;
const css=`#pf,#pfme{position:fixed;left:10px;bottom:8px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:3px;align-items:flex-end;width:max-content;--s:58px;pointer-events:none;z-index:4;padding:4px;background:linear-gradient(180deg,#59643c,#3c4529 45%,#2c331e);border:2px solid;border-color:#76824f #23291a #1b2014 #69744a;border-radius:3px;box-shadow:0 2px 6px rgba(0,0,0,.5)}
#pf.off,#pfme.off{display:none}#pfme{left:50%;transform:translateX(-50%);--s:90px;padding:5px}.pf{width:var(--s);position:relative;background:#12150d;border:2px solid;border-color:#1b2013 #5f6a42 #68744a #1b2013;border-radius:2px;transform-origin:50% 100%;transition:transform .12s,filter .15s}
.pf canvas{display:block;width:100%}.pf canvas.px{image-rendering:pixelated}.pf.me{border-color:#d7c27b}#pf .pf.me{width:calc(var(--s)*1.24)}
.pf b{display:block;font:400 14px/15px VT323,monospace;text-align:center;white-space:nowrap;overflow:hidden;color:#e4ddc3;height:15px}.pf.me b{color:#ffe49a}.pf.pal{border-color:#6fbf58}.pf.pal b{color:#a6f08a}
.pf b.two{white-space:normal;word-break:break-all;line-height:11px;height:23px}#pfme b{line-height:18px;height:18px}#pfme .g{height:17px}#pfme .g canvas{height:15px}.pf .g{height:13px;padding:0 3px 2px}.pf .g canvas{height:11px;width:100%}
.pf[data-n]:before{content:attr(data-n);position:absolute;left:0;top:0;z-index:1;font:400 13px/12px VT323,monospace;padding:0 3px;background:rgba(18,21,13,.78);color:#e8c24a}.pf.dead>canvas{filter:grayscale(1) contrast(1.08) brightness(.8)}.pf.dead.gore>canvas{filter:none}.pf.dead b{color:#c9675a}.pf.fire{border-color:#ff8a2c;animation:pffire .35s steps(2) infinite}@keyframes pffire{50%{border-color:#c93a12}}
.pft .pf:not(.on){filter:brightness(.62) saturate(.8)}.pf.on{border-color:#ffe14a;box-shadow:0 0 0 2px #ffe14a,0 0 16px 3px rgba(255,214,64,.75);transform:scale(1.13);filter:brightness(1.22);z-index:2}#pfme .pf.on{transform:scale(1.06)}.pf.on b{background:#ffe14a;color:#17150d}
body.pfon #bExt{bottom:calc(var(--pfm) + 12px)}body.pfon{--co-bottom:max(118px,21vh,calc(var(--pfm) + 14px))}
#pfst{position:fixed;left:10px;bottom:8px;z-index:4;pointer-events:none;display:flex;flex-direction:column;gap:3px;width:max-content}#pfst.off,body.cfg #pfst,body.painting #pfst,body.range #pfst{display:none}#pfst #pf,#pfst #pfme{position:relative;left:auto;bottom:auto;transform:none}#pftop{display:flex;gap:4px;align-items:stretch}
#pfcrew{flex:1;min-width:0;box-sizing:border-box;padding:5px;background:linear-gradient(180deg,#59643c,#3c4529 45%,#2c331e);border:2px solid;border-color:#76824f #23291a #1b2014 #69744a;border-radius:3px;box-shadow:0 2px 6px rgba(0,0,0,.5);position:relative}#pfcrew>div{position:absolute;inset:5px;background:#12150d;border:2px solid;border-color:#1b2013 #5f6a42 #68744a #1b2013;display:flex;flex-direction:column}#pfcrew svg{flex:1;min-height:0;width:100%;display:block}
#pfcrew b{font:400 14px/16px VT323,monospace;height:16px;text-align:center;color:#8f8a70;white-space:nowrap;overflow:hidden}#pfcrew.on b{background:#ffe14a;color:#17150d}#pfcrew .z{stroke:var(--c);fill:var(--c);fill-opacity:.2;stroke-width:1.6}#pfcrew .tz{fill:#20281a;fill-opacity:1}#pfcrew .ln{stroke:var(--c);stroke-width:1;fill:none}
#pfcrew .s circle.d{fill:#1c2114;stroke:#cfc8a4;stroke-width:1.2}#pfcrew .s .h{fill:#ffe14a;opacity:0}#pfcrew .s .i{stroke:#e4ddc3;fill:none;stroke-width:1.4;stroke-linecap:round}#pfcrew .s .i .f{fill:#e4ddc3;stroke-width:.6}#pfcrew .s.on .h{opacity:.4}#pfcrew .s.on circle.d{fill:#ffe14a;stroke:#fff6b8}#pfcrew .s.on .i{stroke:#17150d}#pfcrew .s.on .i .f{fill:#17150d}#pfcrew.dead .s{opacity:.35}
#pfline{height:18px;font:16px/18px VT323,monospace;color:#e4ddc3;background:rgba(18,18,12,.62);display:flex;justify-content:space-between;gap:8px;padding:0 6px;white-space:nowrap;overflow:hidden;contain:inline-size}#pfline span:first-child{overflow:hidden;text-overflow:ellipsis}#pfline span+span{color:#e8c24a;flex:none}#pfline.bad{background:rgba(120,30,16,.85);justify-content:center}#pfline.bad span{color:#ffe9c8}
body.pfon:not(.foot) #panel{display:none}body.pfon:not(.foot):not(.touch) #radio{bottom:calc(var(--pfh) + 12px)!important}body.pfon.sight:not(.foot) #radio{max-width:var(--pfr)}body.touch.pfon.sight:not(.foot) #prompt{top:34px;bottom:auto;transform:none;max-width:var(--pfr)}body.touch.pfon.sight:not(.foot) #prompt div{font-size:14px;line-height:1.2;padding:3px 6px;white-space:normal}body.pfon.touch #radio{bottom:calc(var(--pfh) + 12px)!important}body.pfon.touch #radio div:nth-last-child(n+3){display:none}@media (max-height:372px){body.pfon.touch #radio{bottom:calc(var(--pfh) + 6px)!important}body.pfon.touch #radio div:nth-last-child(n+2){display:none}}
body.foot.pfon:not(.touch) #radio{bottom:calc(var(--pfh) + 16px)!important}body.foot.pfon:not(.touch) #aiminfo{bottom:calc(var(--pfm) + 12px)}body.touch.foot.pfon #aiminfo{bottom:calc(var(--pfh) + 12px)}body.cfg #pf,body.painting #pf,body.range #pf,body.cfg #pfme,body.painting #pfme,body.range #pfme{display:none}
@media (prefers-reduced-motion:reduce){.pf{transition:none}.pf.fire{animation:none}}`;
{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)}
const on=()=>A.sel&&A.sel.portraits!==false,blood=()=>A.sel&&A.sel.blood!==false,retro=()=>A.sel&&A.sel.look==='retro';
const side=()=>{const vn=A.era==='vn',t=A.playerTeam||'US';return t==='GER'?(vn?'NVA':A.axis==='JPN'?'JPN':'GER'):vn?(A.allies==='AUS'?'AUS':'VUS'):A.allies==='UK'||A.allies==='SOV'?A.allies:'US'};
// ---------- pictures ----------
const sheets={};let done=new Map(),art='';
// one file a side, fetched when that side plays. The one-file download has them all built in
function sheet(k){let s=sheets[k];if(!s){s=sheets[k]=new Image();if(A.FACES[k])s.src=A.FACES[k];else{const e=document.createElement('script');e.src='faces/'+k+'.js';e.async=true;e.onload=()=>{if(A.FACES[k])s.src=A.FACES[k]};e.onerror=()=>{e.remove();setTimeout(()=>{if(sheets[k]===s)delete sheets[k]},8000)};document.head.appendChild(e)}}return s.complete&&s.naturalWidth?s:null}
// calm and dead are whole pictures; of the others only the part that differs is stored: [x,y,w,h in the picture, x,y in the packed row]
const PART={0:[0,0,96,112,0,0],6:[0,0,96,112,96,0],4:[16,32,64,80,192,0],5:[16,32,64,80,256,0],3:[16,68,64,44,320,0],1:[16,44,64,16,320,48],2:[16,44,64,16,320,64],7:[16,32,64,80,384,0],8:[0,0,96,112,0,0],9:[0,0,96,112,96,0],10:[16,32,64,80,192,0],11:[16,32,64,80,256,0]};
const hash=(a,b)=>{let h=Math.imul(a*374761393+b*668265263|0,1274126177);h^=h>>>13;h=Math.imul(h,1103515245);return ((h^h>>>16)>>>0)/4294967296};
const soft=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b};
// blood: cuts on the brow, nose and cheek that run down the face, more of them at each stage. Soot takes its place when Blood is switched off
const CUTS=[[1,37,47,11,2.1],[1,51,72,9,1.5],[2,58,46,30,2.4],[2,44,69,20,2.0],[2,34,62,17,1.5],[2,49,84,10,2.2],[3,41,44,42,3.0],[3,56,66,26,2.6],[3,62,58,22,2.0],[3,47,80,18,3.0]];
function hurt(g,man,stage,dead,cv){const im=g.getImageData(0,0,FW,FH),d=im.data,mask=new Float32Array(FW*FH),wet=blood(),n=dead?3:stage,mir=man%2?1:-1;
 if(wet)for(const c of CUTS){if(c[0]>n)continue;let x=48+(c[1]-48)*mir+(hash(man,c[1])-.5)*6;const y0=c[2]+(hash(man,c[2])-.5)*5|0,L=c[3]*(.8+hash(man,c[3])*.4);
  for(let j=-3;j<L;j++){const y=y0+j;x+=(hash(man*31+c[1],j)-.5)*.9;const r=j<3?c[4]*1.25:c[4]*(.62+.3*hash(j,c[2]))*(1-.45*j/L)+(j>L-3?.7:0);for(let q=Math.floor(x-r-1);q<=x+r+1;q++)if(q>=0&&q<FW&&y>=0&&y<FH){const a=clamp(r+.5-Math.abs(q-x),0,1);if(a>mask[y*FW+q])mask[y*FW+q]=a}}}
 for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const o=(y*FW+x)*4,ex=(x-48)/27,ey=(y-64)/38;let a=ex*ex+ey*ey;if(a>1.15)continue;const l=(d[o]*.5+d[o+1]*.35+d[o+2]*.15)/255;let k=mask[y*FW+x];if(cv&&d[o+1]>=d[o]-2&&l>.13&&l<.5)continue; // carved heads tilt: no blood on the wall behind them
  // spatter and soot
  const bl=hash(x>>1,(y>>1)+man*57);if(wet&&bl>1-.012*n)k=Math.max(k,.8);
  if(!wet){const s=soft(x/11+man*13,y/11)*.62+soft(x/4.5+man*17,y/4.5)*.38;const z=clamp((s-(.74-.12*n))*3.6,0,.74);d[o]*=1-z;d[o+1]*=1-z;d[o+2]*=1-z*.95;continue}
  if(k>0){k*=.9;d[o]=d[o]*(1-k)+(58+l*150)*k;d[o+1]=d[o+1]*(1-k)+(4+l*26)*k;d[o+2]=d[o+2]*(1-k)+(5+l*20)*k}else if(n>1){const z=(n-1)*.09;d[o]*=1-z*.4;d[o+1]*=1-z;d[o+2]*=1-z}}
 g.putImageData(im,0,0)}
// the Retro look: half the size, few colours and an ordered dither, like a picture of that time
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const carved=(sd,s,foot)=>sd[0]==='C'?sd:A.LOOK&&A.LOOK.mode===2&&A.CARVED?A.CARVED.sheet(sd,s,foot):'';
// faces with feelings (feel.js): whole pictures in their own files, the torn cheek in one that is only fetched with Blood on
function feel(sd,foot,man,frame,stage){const F=A.FEEL;if(sd[0]!=='C')return null;const j=frame-F.BASE,torn=j===F.I.torn,s=sheet(F.file(sd,foot,torn));if(!s)return null;const k=['F',sd,foot,man,j,stage,blood()?1:0].join();let c=done.get(k);if(c)return c;
 c=document.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s,torn?0:j*FW,man%8*FH,FW,FH,0,0,FW,FH);if(stage>0)hurt(g,man,torn?1:stage,false,true);done.set(k,c);return c}
function picture(sd,foot,man,frame,stage,who){{const c=carved(sd,who,foot);if(c){sd=c;man%=8}}if(man===XM&&sd==='US'){sd='USX';man=0}if(frame>=40){const F=A.FEEL,c=feel(sd,foot,man,frame,stage);if(c)return c;frame=F.BACK[frame-F.BASE]}const re=retro(),k=[sd,foot,man,frame,stage,blood()?1:0,re?1:0].join();let c=done.get(k);if(c)return c;const s=sheet(sd),gs=frame>=GA?sheet(sd+'-gore'):null;if(!s)return null;if(frame>=GA&&frame!==GRIN&&!gs)return picture(sd,foot,man,frame>=ALL||frame<TORN?DEAD:TEETH,stage);
 const n=s.naturalHeight/FH/2;c=document.createElement('canvas');c.width=FW;c.height=FH;let g=c.getContext('2d',{willReadFrequently:true});{const y=(man%n+(foot?n:0))*FH,part=(im,f,y)=>{const[x0,y0,w,h,a,b]=PART[f];g.drawImage(im,a,y+b,w,h,x0,y0,w,h)};
  if(frame>=ALL){const j=frame-ALL+(foot?7:0);g.drawImage(gs,j%3*FW,(gs.naturalHeight/FH-5+(j/3|0))*FH,FW,FH,0,0,FW,FH)}else{if(frame!==DEAD&&frame!==GA&&frame!==GB)part(s,CALM,y);if(frame===GRIN){const t=document.createElement('canvas');t.width=FW;t.height=FH;const h=t.getContext('2d'),[x0,y0,w,q,a,b]=PART[TALK];h.drawImage(c,0,0);h.drawImage(s,a,y+b,w,q,x0,y0,w,q);if(A.grinPic)A.grinPic(c,t)}else if(frame!==CALM)part(frame>=GA?gs:s,frame,y)}}g.setTransform(1,0,0,1,0,0);
 if(frame===TORN||frame===TORNS)stage=1;if((frame<GA||frame===GRIN)&&stage>0||frame===DEAD||frame===TORN||frame===TORNS)hurt(g,man,stage,frame===DEAD,sd[0]==='C');
 if(re){const w=FW/2,h=FH/2,b=document.createElement('canvas');b.width=w;b.height=h;g=b.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h);const im=g.getImageData(0,0,w,h),d=im.data;for(let i=0;i<w*h;i++){const t=(BAY[(i%w&3)+((i/w|0)&3)*4]/16-.47)*17;for(let j=0;j<3;j++)d[i*4+j]=Math.round(clamp(d[i*4+j]*1.06+t,0,255)/17)*17}g.putImageData(im,0,0);c=b}
 done.set(k,c);return c}
// the gauge: a small tank (or helicopter, or a plain bar for a man) that empties as the hull goes
function gauge(c,kind,f){const g=c.getContext('2d'),W=c.width=58,H=c.height=11;g.clearRect(0,0,W,H);const col=f>.7?'#9fbf6a':f>.4?'#e8c24a':'#e0624f';
 const body=()=>{if(kind==='man'){g.fillRect(2,4,54,5);return}if(kind==='heli'){g.fillRect(6,0,38,1.4);g.fillRect(24,1,2,2);g.beginPath();g.ellipse(23,6.5,12,4,0,0,7);g.fill();g.fillRect(32,5,22,2);g.fillRect(52,1,2.5,6);return}
  g.beginPath();g.moveTo(5,7);g.lineTo(9,5);g.lineTo(43,5);g.lineTo(48,7);g.lineTo(44,11);g.lineTo(9,11);g.fill();if(kind==='gun'){g.beginPath();g.moveTo(10,5);g.lineTo(15,1);g.lineTo(33,1);g.lineTo(42,5);g.fill();g.fillRect(36,2.4,16,1.8)}else{g.beginPath();g.moveTo(15,5);g.lineTo(18,.5);g.lineTo(31,.5);g.lineTo(35,5);g.fill();g.fillRect(32,1.8,24,1.6)}};
 g.fillStyle='#4a4838';body();if(f>0){g.save();g.beginPath();g.rect(0,0,2+54*f,H);g.clip();g.fillStyle=col;body();g.restore()}}
// ---------- who is speaking ----------
let man=null,crewT='';// {s: soldier, until}
function listen(){if(A.onChatter&&!A.onChatter._pf){const f=A.onChatter,w=function(s,line,d){let started=false,ended=false;const V=A.vo,p0=V&&V.play,me={s,until:performance.now()+1000*clamp(String(line||'').length/13,1.4,6)};
   // the clip this line starts tells us when it is over. A line that starts no clip (muted, or the voice is busy) still shows its bubble
   if(p0)V.play=function(list,vol,done,net,rate){const st=p0.call(V,list,vol,()=>{ended=true;me.until=0;done&&done()},net,rate);if(st&&!ended){started=true;me.until=performance.now()+12000}return st};
   try{return f.apply(this,arguments)}finally{if(p0)V.play=p0;if(started||!man||performance.now()>man.until||s.sq)man=me}};
  for(const k in f)w[k]=f[k];w._pf=true;A.onChatter=w}}
function speaker(){const R=A.radio&&A.radio._state&&A.radio._state().cur,C=A.callouts&&A.callouts._state&&A.callouts._state(),c=C&&C.cur;
 return {slot:R?R.slot:-1,shout:!!(R&&R.shout),crew:!!(c&&C.t<c.end),scared:!!(c&&c.scared),s:man&&performance.now()<man.until?man.s:null}}
const SEAT=[['D','DRIVER','FAHRER','МЕХВОД','LÁI XE'],['G','GUNNER','RICHTSCHÜTZE','НАВОДЧИК','PHÁO THỦ'],['L','LOADER','LADESCHÜTZE','ЗАРЯЖАЮЩИЙ','NẠP ĐẠN'],['C','COMMANDER','KOMMANDANT','КОМАНДИР','CHỈ HUY']];
let seat='';// D, G, L or C: who of your crew is talking. The subtitle names him in his own language, sometimes with his name after it
function readCrew(){const r=document.querySelector('.co-role'),t=r?r.textContent.replace(/:\s*$/,'').trim():'',J=A.ROLE_JA||{};seat='';crewT='';for(const S of SEAT)for(const n of[...S.slice(1),J[S[0]]])if(n&&t.startsWith(n)){seat=S[0];crewT=n}}
// ---------- the crew box ----------
let stack=null,crew=null,line=null,crewK='',shape='',lineK='';
const hue=f=>f<=0?'#6b4038':f>.7?'#9fbf6a':f>.4?'#e8c24a':'#e0624f';
const ICON={D:'<circle r="4.6"/><circle r="1"/><path d="M0-1V-4.6M-.9.6-4 2.4M.9.6 4 2.4"/>',G:'<circle r="3.4"/><path d="M0-5.6V-2M0 5.6V2M-5.6 0H-2M5.6 0H2"/>',L:'<path d="M-2.2 4.6V-1C-2.2-3.4 0-5.2 0-5.2S2.2-3.4 2.2-1V4.6ZM-2.2 2.6H2.2"/>',C:'<path class="f" d="M0-5 1.3-1.6 4.8-1.5 2 .7 3 4.2 0 2.1-3 4.2-2 .7-4.8-1.5-1.3-1.6Z"/>'};
function draw(kind){const at=kind==='gun'?{D:[35,31],G:[36,50],L:[54,55],C:[42,67]}:{D:[35,25],G:[53,46],L:[36,54],C:[53,65]},side=x=>kind==='car'?[18,42,72].map(y=>`<rect class="z" x="${x}" y="${y}" width="10" height="17" rx="3"/>`).join(''):`<rect class="z" x="${x}" y="16" width="11" height="78" rx="3"/>`;
 crew.firstChild.innerHTML=`<svg viewBox="0 0 90 98"><g data-z="track">${side(14)}${side(65)}</g><path data-z="hull" class="z" d="M27 20Q45 11 63 20V92H27Z"/><g data-z="engine"><path class="z" d="M30 80H60V90H30Z"/><path class="ln" d="M34 83.5H56M34 86.7H56"/></g><g data-z="turret"><path class="z tz" d="M43.2 ${kind==='gun'?42:34}V3H46.8V${kind==='gun'?42:34}"/><path class="z tz" d="${kind==='gun'?'M29 40 36 36H54L61 40V76H29Z':'M31 41Q45 28 59 41L62 60Q56 74 45 74T28 60Z'}"/></g>${Object.keys(at).map(k=>`<g class="s" data-s="${k}" transform="translate(${at[k]})"><circle class="h" r="11.5"/><circle class="d" r="8"/><g class="i">${ICON[k]}</g></g>`).join('')}</svg><b></b>`}
function crewBox(p,sp){const v=p.v,V=v.hp,kind=v.casemate?'gun':v.wheels?'car':'tank';if(kind!==shape){shape=kind;draw(kind);crewK=''}
 const on=sp.crew&&p.alive?seat:'',C=['track','hull','engine','turret'].map(z=>p.alive?hue(p.hp[z]/(V[z]||1)):'#5a5848'),k=C+on+crewT+p.alive;if(k!==crewK){crewK=k;['track','hull','engine','turret'].forEach((z,i)=>crew.querySelector(`[data-z=${z}]`).style.setProperty('--c',C[i]));
  for(const e of crew.querySelectorAll('.s'))e.classList.toggle('on',e.dataset.s===on);crew.className=(on?'on':'')+(p.alive?'':' dead');crew.querySelector('b').textContent=on?crewT:'CREW'}
 // the line under it: name and points, or what is wrong with the tank right now (how to fix it stands in the big prompt at the top)
 const bad=($('status').textContent||'').split(' · ')[0],w=4*size[0]+9,n=v.name,P=A.myPoints||0,room=w/6.6-2,pts=n.length+13+String(P).length<=room?'Tank points '+P:P+' pts',lk=bad||n+pts;if(lk!==lineK){lineK=lk;line.className=bad?'bad':'';line.children[0].textContent=bad||n;line.children[1].textContent=bad?'':pts}}
// ---------- the row ----------
// ---------- how he died ----------
// 'boom' (shells, mines, satchels), 'burn', or 'shot'. Tanks: always a shell unless it was on fire. Now and then something silly is left
const how=new WeakMap(),end=new WeakMap(),BOOM=/shell|explo|blast|satchel|grenade|artiller|mine|trap|bomb|mortar|rocket|RPG|track|run over|hit on|\bHE\b/i,BURN=/flame|burn|napalm|\bfire$/i;
{const w=(o,k,f)=>{const f0=o&&o[k];if(f0&&!f0._pf){o[k]=function(){try{f.apply(this,arguments)}catch(e){}return f0.apply(this,arguments)};for(const x in f0)o[k][x]=f0[x];o[k]._pf=true}};
 const word=x=>{x=String(x||'');return /small arms/.test(x)?'shot':BURN.test(x)?'burn':BOOM.test(x)?'boom':'shot'};
 w(A,'killInf',(q,by,k)=>{if(q.alive){how.set(q,word(k));bury(q.team,face.get(q))}});w(A,'kill',t=>{if(t.alive){how.set(t,t.engineFire?'burn':'boom');bury(t.team,face.get(t))}});if(A.Soldier)w(A.Soldier.prototype,'die',function(x){if(this.alive)how.set(this,word(x))})}
function deathOf(o,foot){let d=end.get(o);if(d!=null)return d;const k=how.get(o)||(foot?'shot':o.engineFire?'burn':'boom'),x=Math.random(),any=(...L)=>L[Math.random()*L.length|0];
 d=x<.05?ALL+any(4,5,6):x<.11?DEAD:k==='burn'?any(ALL+2,ALL+3,ALL+3):k==='boom'?(x<.36?ALL+any(0,1):foot?GA:any(GA,GB)):foot?(x<.85?GB:GA):any(GA,GB);end.set(o,d);return d}
// ---------- who is who ----------
// Thirty men a side, shuffled every match. A man keeps his face for as long as he lives; whoever takes a dead man's place is the next one from the deck,
// and nobody who died comes back until all thirty have been used. A new tank, a new soldier in your squad and you (or a friend) after dying are new men;
// climbing out of a tank and back in is still the same man. With friends the host deals for tanks and players and sends the list ('Y' in net.js), so
// everybody sees the same face on the same man. Squad soldiers are only ever seen by their own player.
const MEN=30,XM=30,ODDNAME='Kevin';let ODD=.012,oddSeen=false;let deck={},dealtTo={},face=new WeakMap(),me={},pal=new Map(),table=null,sentK='',sentT=0,dealt=null;
const mp=()=>{const N=A.NET;return N&&N.mode&&N.phase==='play'?N.mode:''};
function inUse(team){const u=new Set();for(const s of A.inf||[])if(s.team===team&&s.alive&&face.has(s))u.add(face.get(s));const p=A.player;if(p&&p.team===team&&me.n!=null)u.add(me.n);for(const t of A.tanks)if(t.team===team&&face.has(t))u.add(face.get(t));for(const q of squad)if(q&&p&&p.team===team)u.add(face.get(q.s));for(const q of pal.values())if(q.team===team)u.add(q.n);if(table&&mp()==='guest')for(const k in table)if(table[k][1]===(team==='US'?0:1))u.add(table[k][0]);return u}
const bury=(team,n)=>{if(n!=null)(dealtTo[team]=(dealtTo[team]||[]).filter(x=>x!==n)).push(n)}; // dealt or died last: at the end of the list
const nameOf=o=>{try{return A.names?A.names.of(o):''}catch(e){return ''}},pairs=new Set(); // face|name, everything there has been in this match
// the faces beside him: his squad, or the other tanks, and you
function beside(team,tank){const u=new Set(),p=A.player;if(!p||p.team!==team)return u;if(me.n!=null&&!me.dead)u.add(me.n%8);if(tank){for(const t of A.tanks)if(t.team===team&&t.alive&&face.has(t))u.add(face.get(t)%8)}else for(const q of squad)if(q)u.add(q.face%8);for(const q of pal.values())if(q.team===team&&!q.dead)u.add(q.n%8);return u}
function next(team,name,tank){let d=deck[team];const u=inUse(team),b=beside(team,tank),tag=n=>team+n+'|'+name;for(let go=0;go<3;go++){if(d)for(const strict of[1,0])for(let i=d.length;i--;)if(!u.has(d[i])&&!(strict&&b.has(d[i]%8))&&(go>1||!pairs.has(tag(d[i])))){pairs.add(tag(d[i]));const n=d.splice(i,1)[0];bury(team,n);return n}
  if(go>1)break;d=deck[team]=[...Array(MEN).keys()].filter(x=>!u.has(x));for(let i=d.length;i--;){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}
  const late=(dealtTo[team]||[]).slice(-18);d.sort((a,b)=>late.includes(b)-late.includes(a))} // the latest dead come back last
 return Math.random()*MEN|0}
// a player lives through a change of body (tank, on foot, helicopter); only dying makes the next one a new man
function life(q,o,name){if(q.n==null||q.team!==o.team||q.dead&&(o.alive!==false||o.down&&!o.fly)){q.n=next(o.team,name,!o.foot);q.team=o.team;q.dead=false}if(o.alive===false&&!(o.down&&!o.fly)&&!q.dead){q.dead=true;bury(o.team,q.n)}return q.n}
// the odd one out: a WWII American who seldom turns up, once a match at most. His name is always the same
const odd=o=>!oddSeen&&o.team==='US'&&A.era!=='vn'&&A.allies!=='UK'&&A.allies!=='SOV'&&A.names&&A.names.set&&!A.names.has(o)&&Math.random()<ODD;
function body(o){let n=face.get(o);if(n==null&&o.alive!==false&&odd(o)){oddSeen=true;face.set(o,n=XM);A.names.set(o,ODDNAME)}if(n==null){face.set(o,n=next(o.team,nameOf(o),!!o.v))}return n}
const keyOf=o=>o.nid!=null&&!o.foot&&!o.v?'S'+o.nid:o.foot||o.fly?'P'+(o.gid==null?'':o.gid):'T'+o.gen;
const seen={}; // guest: the last face known in a place, kept for the moment until the host's list has the new man
function manOf(o,place){if(mp()==='guest'){const N=A.NET,k=o===A.player?'P'+N.id:keyOf(o),t=table&&table[k];if(t)return seen[place]=t[0];return seen[place]!=null?seen[place]:seen[place]=body(o)}
 if(o===A.player){let c='';try{A.crewWho('C');c=A.names.crew.C}catch(e){}return life(me,o,c)}if(o.net){let q=pal.get(o.net.id);if(!q)pal.set(o.net.id,q={});return life(q,o,o.net.name)}return body(o)}
function host(){const N=A.NET,T={},put=(k,o,named)=>{T[k]=[manOf(o,k),o.team==='US'?0:1];if(named)T[k].push(nameOf(o))};if(!A.player||!N.ev)return;put('P0',A.player);const ids=new Set();
 for(const q of N.peers||[]){ids.add(q.id);const o=q.ready&&(q.man||A.tanks[q.idx]);if(o&&o.net===q){put('P'+q.id,o)}}for(const id of pal.keys())if(!ids.has(id))pal.delete(id);
 for(const t of A.tanks)if(t.gen!=null&&!(t.v&&t.v.apc))put('T'+t.gen,t,!t.net&&t!==A.player);
 // the squads of all players, and other soldiers who have been called by name
 let room=55;for(const s of A.inf||[]){if(!s.nid||s.team!=='US'&&s.team!=='GER')continue;if(s.sq&&s.sq!=='other'){put('S'+s.nid,s,1);room--}}
 for(const s of A.inf||[])if(room>0&&s.nid&&s.alive&&!T['S'+s.nid]&&A.names&&A.names.has&&A.names.has(s)){T['S'+s.nid]=[0,s.team==='US'?0:1,nameOf(s)];room--}
 const k=JSON.stringify(T);if(k!==sentK&&performance.now()-sentT>300||performance.now()-sentT>4000){sentK=k;sentT=performance.now();if((N.peers||[]).length)N.ev.push(['Y',Object.keys(T).map(k=>[k,...T[k]])])}}
// guest: the host's list. Everything in it is checked, a friend's computer sent it
function told(L){if(mp()!=='guest'||!Array.isArray(L)||L.length>140)return;const T={};for(const q of L){if(!Array.isArray(q)||!/^(?:[PT]\d{1,3}|S\d{1,5})$/.test(q[0])||!Number.isInteger(q[1])||q[1]<0||q[1]>=MEN&&!(q[1]===XM&&!q[2]))return;T[q[0]]=[q[1],q[2]?1:0,typeof q[3]==='string'&&/^[\p{L} .'-]{1,16}$/u.test(q[3])?q[3]:'']}table=T}
// guest: the host's name for this man, when it has sent one (names.js asks)
if(A.names)A.names.from=o=>{if(!table||mp()!=='guest')return '';const t=table[keyOf(o)];return t&&t[2]||''};
function deal(){pairs.clear();oddSeen=false;deck={};dealtTo={};face=new WeakMap();me={};pal=new Map();sentK='';for(const k in seen)delete seen[k];if(mp()!=='guest')table=null}
let row=null,solo=null,cells=[],match=null,squad=[],lay='';
function cell(){const e=document.createElement('div'),c=document.createElement('canvas'),b=document.createElement('b'),g=document.createElement('div'),q=document.createElement('canvas');e.className='pf';g.className='g';g.appendChild(q);e.append(c,b,g);return {e,c,b,q,look:CALM,lookT:rnd(1,4),hitT:0,hull:null,key:'',cls:'',lab:'',ga:''}}
function build(){const bar=id=>{const d=document.createElement('div');d.id=id;d.className='off';d.setAttribute('aria-hidden','true');$('hudwrap').appendChild(d);return d};stack=bar('pfst');const top=document.createElement('div');top.id='pftop';crew=document.createElement('div');crew.id='pfcrew';crew.appendChild(document.createElement('div'));line=document.createElement('div');line.id='pfline';line.append(document.createElement('span'),document.createElement('span'));top.appendChild(crew);stack.append(top,line);row=bar('pf');solo=bar('pfme');for(let i=0;i<5;i++){cells.push(cell());(i?row:solo).appendChild(cells[i].e)}}
const signOf=(sd,o)=>{const n=o.slot||6,S=A.radio&&A.radio.signs,l=S&&(S[sd]||(sd==='VUS'?S.US:null));return sd==='NVA'?'XE '+n:sd==='JPN'?n+'号車':((l&&l[1]?l[1].split(/[ -]/)[0]:'TANK')+' '+n).toUpperCase()}; // no radio call signs yet for the last two: vehicle 1, 2 ...
const frac=o=>o.foot?clamp(o.hp.hull/100,0,1):clamp(o.hp.hull/((o.v&&o.v.hp&&o.v.hp.hull)||o.hp.hull||1),0,1);
const kindOf=o=>o.fly?'heli':o.foot?'man':o.v&&o.v.casemate?'gun':'tank';
function people(){const p=A.player,sd=side(),out=[],N=A.NET,pals=new Map();if(N&&N.mode&&N.players)try{for(const[n,t,mine]of N.players())if(mine)pals.set(t,n)}catch(e){}
 const add=(o,x)=>out.push(Object.assign({o,sd,f:frac(o),alive:o.alive!==false||!!o.down&&!o.fly,kind:kindOf(o),foot:!!o.foot,fire:!!o.engineFire},x)),own=()=>add(p,{me:1,man:manOf(p,'me'),lab:'YOU',slot:p.foot?-2:p.slot||0});
 if(p.foot){const rest=[];for(const[t,n]of pals)rest.push(()=>add(t,{pal:1,man:manOf(t,'pal'+n),lab:n,slot:t.foot?-2:t.slot||0}));
  const L=A.squadOf?A.squadOf(p):[];for(const s of L){const n=manOf(s,'s'+s.nid);squad[s.slot]={s,face:n}}
  for(let k=0;k<4;k++){const q=squad[k];if(!q)continue;const s=q.s;let nm='';try{nm=A.names?A.names.of(s):''}catch(e){}if(s.sq!==p&&s.alive){squad[k]=null;continue}
   rest.push(()=>out.push({s,sd,man:q.face,lab:String(nm||'').toUpperCase(),f:s.alive?1:s.down?.12:0,alive:s.alive||!!s.down,kind:'man',foot:true,busy:s.engT>0}))}
  own();rest.slice(0,4).forEach(f=>f());return out}
 const by=[];for(const t of A.tanks){if(t===p||t.team!==p.team||t.v&&t.v.apc||t.foot)continue;const k=t.slot||0;if(!by[k]||!by[k].alive&&t.alive)by[k]=t}
 const T=by.filter((t,k)=>t&&k<9).slice(0,4);for(const[t,n]of pals)if(!T.includes(t)){if(T.length<4)T.push(t);else{let i=T.findIndex(x=>!pals.has(x)&&!x.alive);if(i<0)for(let k=3;k>=0&&i<0;k--)if(!pals.has(T[k]))i=k;if(i>=0)T[i]=t}}
 const put=t=>{const m=manOf(t,'t'+(pals.has(t)?pals.get(t):t.slot||0)),x=m===XM&&!pals.has(t);add(t,{pal:pals.has(t)?1:0,man:m,lab:pals.has(t)?pals.get(t):x?ODDNAME.toUpperCase():signOf(sd,t),tag:x&&t.slot>0?String(t.slot):'',slot:t.slot||0})};own();T.forEach(put);return out}
function show(c,q,now,sp){c.e.style.display='';const talk=q.me?sp.crew&&(seat==='C'||q.foot)||sp.slot===q.slot&&!sp.crew||!!sp.s&&sp.s===q.o:q.s?sp.s===q.s:sp.slot===q.slot&&!q.o.foot;
 if(c.who!==(q.s||q.slot+'|'+q.me)){c.who=q.s||q.slot+'|'+q.me;c.hull=null}if(c.hull!=null&&q.f<c.hull-.004)c.hitT=now+850;c.hull=q.f;
 if((c.lookT-=.1)<=0){if(c.look===CALM){c.look=Math.random()<.006?DERP:Math.random()<.5?LEFT:RIGHT;c.lookT=rnd(.5,1.1)+(c.look===DERP?.8:0)}else{c.look=CALM;c.lookT=rnd(2.5,7)}}
 const stage=q.f>.7?0:q.f>.4?1:q.f>.18?2:3,bad=stage>1||now<c.hitT||q.busy;
 const wet=blood(),grin=q.alive&&q.foot&&(q.s?q.s.grin:q.o&&(q.o.grin||q.o.man&&q.o.man.grin||q.me&&A.PRINTS&&A.PRINTS.up&&A.PRINTS.back));let fr=grin?GRIN:!q.alive?(wet?deathOf(q.o||q.s,q.foot):DEAD):wet&&stage===3?(talk&&(now/130|0)%2?TORNS:TORN):talk&&(now/130|0)%2?(bad||sp.shout||q.me&&sp.scared?SHOUT:TALK):now<c.hitT||stage===3||q.busy&&c.look===CALM?TEETH:talk?(bad?TEETH:CALM):c.look;
 const FE=A.FEEL,cm=carved(q.sd,q.s||q.o,q.foot);if(FE&&cm){const open=(now/130|0)%2,n=FE.face(q,stage,now<c.hitT,talk,talk&&open&&(sp.shout||bad),grin);if(n)fr=FE.BASE+FE.I[n==='panic'&&wet?'torn':n]}
 const k=[q.sd,q.foot?1:0,q.man,fr,q.alive?stage:3,blood(),retro(),fr>=40&&!!sheet(FE.file(cm,q.foot,fr===52)),carved(q.sd,q.s||q.o,q.foot),fr>=GA&&!sheet((carved(q.sd,q.s||q.o,q.foot)||(q.man===XM&&q.sd==='US'?'USX':q.sd))+'-gore')].join();if(k!==c.key){const im=picture(q.sd,q.foot,q.man,fr,q.alive?stage:3,q.s||q.o);if(im){c.key=k;if(c.c.width!==im.width){c.c.width=im.width;c.c.height=im.height}c.c.getContext('2d').drawImage(im,0,0);c.c.className=im.width<FW?'px':''}}
 const cl='pf'+(q.me?' me':'')+(q.pal?' pal':'')+(q.alive?'':fr>=GA?' dead gore':' dead')+(q.fire&&q.alive?' fire':'')+(talk&&q.alive?' on':'');if(cl!==c.cls)c.e.className=c.cls=cl;
 // your own crew: the name plate says which of them is talking
 let lab=q.lab;if(q.me&&talk&&sp.crew&&q.foot)lab=crewT||lab;const ls=lab+size+(document.fonts?document.fonts.status:'');if(ls!==c.ls){c.ls=ls;tall=true;c.b.textContent=c.lab=lab;const w=(q.me?(joined?1.24:size[1]/size[0]):1)*size[0]-6;let u=0;for(const ch of lab)u+=ch<'\u0250'||ch>='\u1e00'&&ch<'\u2000'?.41:ch<'\u2e80'?.61:1;const fs=w/Math.max(u,.1),two=(fs<8.6||lab.length>10)&&!q.me;c.b.className=two?'two':'';c.b.style.fontSize=(two?clamp(w/(u*.5+.45),7.5,13):clamp(fs,8,q.me&&!joined?20:16)).toFixed(1)+'px';if(!two&&c.b.clientWidth&&c.b.scrollWidth>c.b.clientWidth)c.b.style.fontSize=Math.max(7,parseFloat(c.b.style.fontSize)*c.b.clientWidth/c.b.scrollWidth-.2).toFixed(1)+'px'}
 if((q.tag||'')!==c.tag){c.tag=q.tag||'';if(c.tag)c.e.dataset.n=c.tag;else delete c.e.dataset.n}
 const f=q.alive?Math.max(.04,Math.round(q.f*40)/40):0,ga=q.kind+f;if(ga!==c.ga){c.ga=ga;gauge(c.q,q.kind,f)}c.q.style.visibility=A.REAL&&A.REAL.on&&!q.foot&&!(q.o&&q.o.fly)?'hidden':'';return talk&&q.alive}
// where they sit: the group at the bottom left with the tank panel moved up above it. In a tank you are on top of it, a third larger, so your own tank
// stays in full view: the crew box beside you, both on top of the group. On foot you are big at the bottom centre. In a sight all of it stays left of the round picture
let size=[58,90],joined=false,stacked=false,tall=true;
function place(){const b=document.body.classList,W=innerWidth,H=innerHeight,touch=b.contains('touch'),foot=b.contains('foot'),p=A.player,aim=b.contains('sight')||b.contains('binos'),ads=foot&&!!p.ads&&!p.fly;
 const wr=$('weap').getBoundingClientRect(),k=[W,H,touch,aim,foot,ads,Math.round(wr.left/8)].join();if(k===lay)return;lay=k;const free=W/2-H*.47-20,mini=Math.min(H*.34,210)+20,set=(e,st)=>{for(const x of['left','right','top','bottom','transform','maxWidth'])e.style[x]=st[x]||(x==='transform'||x==='maxWidth'?'none':'auto')};
 let s=clamp(H*.08,40,64),big=clamp(H*.12,58,140),g={left:touch?'8px':'10px',bottom:'8px'},m={left:'50%',bottom:'8px',transform:'translateX(-50%)'},side=false,left=false;joined=false;
 const tank=!foot&&!!p.v;
 const beside=(room,x)=>{s=Math.min(s,(room-50)/5.3);big=s*1.3;m={left:x+4*s+27+'px',bottom:'8px'}}; // you right of the group, a third larger
 if(tank){if(touch)s=Math.min(s,46,H*.102);const wide=q=>4*q+(touch?29:31)+(aim?10:0),high=q=>q*FH/FW*2.3+36+44+(touch?40:42);
  // in a sight the corner nearest the round picture has to stay clear of it; otherwise the row stays short of your tank and of the phone's buttons
  if(aim)while(s>24&&(()=>{const dx=W/2-wide(s),dy=Math.max(0,H-high(s)-H/2);return dx<0||Math.hypot(dx,dy)<H*.47})())s-=.5;else s=Math.min(s,(W/2-90)/4);big=s*1.3;g=m={}}
 else if(touch&&ads){joined=true;s=clamp((wr.left-46)/5.24,22,44)}
 else if(aim&&(free-50)/5.3<(touch?24:32)){joined=true;const one=(free-30)/5.24;if(touch||one>30)s=clamp(one,22,s);else{s=clamp((free-22)/3.24,22,44);g.maxWidth=Math.max(100,free)+'px'}if(!touch){g={right:'8px',top:mini+'px',maxWidth:g.maxWidth};side=true}}
 else if(!foot){if(touch)s=Math.min(s,46);beside(aim?free:touch?(wr.left>120?wr.left:W-400)-12:W/2-60,touch?8:10);left=true} // no vehicle data yet
 else if(touch){const lim=wr.left>120?wr.left:W-400;big=Math.min(big,62);s=clamp((lim-big-58)/4,24,46);m={left:Math.min(W/2-big/2-7,lim-big-22)+'px',bottom:'8px'}}
 else{s=Math.min(s,(W/2-big/2-60)/4);if(ads){beside(W/2-60,10);left=true}} // on foot: the middle, but beside the squad while aiming a rifle
 if(tank!==stacked){stacked=tank;const h=$('hudwrap');if(tank){stack.firstChild.prepend(solo);stack.appendChild(row)}else{h.appendChild(row);h.appendChild(solo)}}stack.classList.toggle('off',!tank||!shown);stack.style.left=touch?'8px':'10px';tall=true;lineK='';
 const box=joined?row:solo;if(cells[0].e.parentNode!==box)joined?row.insertBefore(cells[0].e,cells[3].e):solo.appendChild(cells[0].e);solo.classList.toggle('off',joined||!shown);
 row.style.setProperty('--s',s+'px');solo.style.setProperty('--s',big+'px');set(row,g);set(solo,m);size=[s,big];
 const ph=side?0:Math.round((left&&!foot&&4*s+37<(touch?215:245)?big:s*(joined?1.24:1))*FH/FW+44),pm=joined||left||tank?0:Math.round(big*FH/FW+56),R=document.documentElement.style;R.setProperty('--pfh',(tank?stack.offsetHeight:ph)+'px');R.setProperty('--pfr',Math.max(140,free)+'px');R.setProperty('--pfm',Math.max(pm,70)+'px')}
let shown=false;function vis(v){if(v===shown)return;shown=v;row.classList.toggle('off',!v);solo.classList.toggle('off',!v);if(!v)stack.classList.add('off');document.body.classList.toggle('pfon',v);lay=''}
function tick(){listen();const p=A.player;if(mp()==='host'&&A.isRunning&&A.isRunning()&&A.tanks&&p){if(dealt!==A.M){dealt=A.M;deal()}if(!on()||A.range||A.ac130&&A.ac130.on)host()}
 if(!on()||!A.isRunning||!A.isRunning()||!p||!p.hp||A.range||A.ac130&&A.ac130.on||!A.tanks){if(row)vis(false);return}
 if(!row)build();if(match!==A.M||art!==side()){match=A.M;art=side();if(dealt!==A.M){dealt=A.M;deal()}done=new Map();squad=[];man=null;for(const k in sheets)if(k.split('-')[0].replace('USX','US')!==art&&k.split('-')[0]!==carved(art)&&k.split('-')[0]!==carved(art,null,1)&&!(A.CARVED&&A.CARVED.sheetsOf(art).includes(k.split('-')[0])))delete sheets[k];{const a=carved(art)||art;sheet(a);if(blood())sheet(a+'-gore')}for(const c of cells)c.key=c.ga=''}
 if(mp()==='host')host();else if(!mp())table=null;
 vis(true);place();const now=performance.now(),sp=speaker(),L=people();if(A.FEEL)A.FEEL.row(L);
 if(sp.crew)readCrew();if(!p.foot)crewBox(p,sp);
 let any=false;cells.forEach((c,i)=>{if(L[i])any=show(c,L[i],now,sp)||any;else{c.e.style.display='none';c.who=null}});row.classList.toggle('pft',any);solo.classList.toggle('pft',any);
 if(tall&&stacked){tall=false;document.documentElement.style.setProperty('--pfh',stack.offsetHeight+'px')}}
setInterval(()=>{if(document.hidden)return;try{tick()}catch(e){if(!tick.err){tick.err=1;console.warn('portraits',e)}}},100);
// ---------- the switch in Settings ----------
{const g=$('goreBtn'),box=g&&g.closest('.sgrid');if(box){const d=document.createElement('div');d.innerHTML='<div class="row">Team portraits</div><div class="chips"><button class="chip" id="pfBtn"></button></div><div class="hint">The faces of your team, or your squad on foot. Whoever is talking lights up.</div>';g.closest('.sgrid > div').after(d);const b=d.querySelector('button'),up=()=>{b.classList.toggle('on',on());b.textContent=on()?'On':'Off'};up();
 b.onclick=()=>{A.sel.portraits=!on();try{const s=JSON.parse(localStorage.getItem('ahtank')||'{}');s.portraits=A.sel.portraits;localStorage.setItem('ahtank',JSON.stringify(s))}catch(e){}up()}}}
A.portraits={faceOf(s){const t=mp()==='guest'&&table&&s.nid!=null?table['S'+s.nid]:null;return t?t[0]:face.get(s)},set odd(x){ODD=x},tick,people,picture,speaker,told,manOf,deathOf,how,end,cells,get table(){return table},_man:()=>man};
})(window.AH=window.AH||{});
