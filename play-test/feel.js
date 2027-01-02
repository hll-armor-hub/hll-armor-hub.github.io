// Faces with feelings (Kevin, 2027-01-02): what the men in the small pictures feel, from what happens to them. Carved men only.
// Shooting, hit, nearly dead, shells close, got one, lost a friend, just chilling, showing a photo. Wounds and blood stay on top (portraits.js draws them).
// Load after portraits.js' hooks exist, that is after units.js and before portraits.js. Only listens; changes nothing in the match.
(function(A){'use strict';
if(typeof document==='undefined'||window.__HEADLESS)return;
const L=['smile','whistle','bored','yawn','aim','shout','smirk','duck','sad','wince','panic','grin','torn'],I={};L.forEach((n,i)=>I[n]=i);
const M=new WeakMap(),rnd=(a,b)=>a+Math.random()*(b-a),now=()=>performance.now(),of=o=>{let m=M.get(o);if(!m)M.set(o,m={busy:now(),idle:now()+rnd(2500,8000),face:'',was:true});return m};
const set=(o,k,ms,rest)=>{if(!o||typeof o!=='object')return;const m=of(o),t=now();m.busy=t;if(rest&&t<(m[k+'R']||0))return;m[k]=t+ms;if(rest)m[k+'R']=t+ms+rest};
const wrap=(k,f)=>{const f0=A[k];if(!f0)return;A[k]=function(){const r=f0.apply(this,arguments);try{f.apply(this,arguments)}catch(e){}return r};for(const x in f0)A[k][x]=f0[x]};
const before=(k,f)=>{const f0=A[k];if(!f0)return;A[k]=function(){try{f.apply(this,arguments)}catch(e){}return f0.apply(this,arguments)};for(const x in f0)A[k][x]=f0[x]};
let shown=[],fell=null; // the people in the row now; fell: a man just shot by a soldier, whose own shot is reported right after
wrap('spawnShell',o=>{if(shown.includes(o))set(o,'aim',650)});
before('killInf',(q,by)=>{if(!q.alive)return;if(by&&by!==q){if(by.team!==q.team&&shown.includes(by))set(by,'smirk',1900,2500)}else fell=q});
before('kill',(t,by)=>{if(t&&t.alive&&by&&by!==t&&by.team!==t.team&&shown.includes(by))set(by,'smirk',2400,2500)});
before('shotEar',s=>{const q=fell;fell=null;if(s&&s.sq&&shown.includes(s)){set(s,'aim',650);if(q&&q.team!==s.team)set(s,'smirk',1700,2500)}});
wrap('burst',(k,x,y,z)=>{if(k!=='he'&&k!=='kill')return;for(const o of shown){const p=o.pos||o,d=Math.hypot(p.x-x,p.z-z);if(d<(o.v?13:24))set(o,'duck',rnd(1300,1900),4000)}});
// the row: q as portraits.js lists them. A man falls: the others are sad for a while
function row(list){shown=list.map(q=>q.s||q.o);const t=now();for(const q of list){const o=q.s||q.o,m=of(o);if(m.was&&!q.alive)for(const r of list)if(r!==q&&r.alive){const n=of(r.s||r.o);n.busy=t;if(t>(n.sadR||0)){n.sadA=t+rnd(300,1100);n.sad=n.sadA+rnd(3800,5200);n.sadR=n.sad+3000}}m.was=q.alive}}
// the face for now, '' = today's own pictures. talk: his mouth is moving, yell: he is shouting
function face(q,stage,hit,talk,yell,grin){const o=q.s||q.o,m=of(o),t=now();if(!q.alive)return '';if(grin)return 'grin';if(hit){m.busy=t;return 'wince'}if(t<(m.duck||0))return 'duck';
 if(talk)return yell?'shout':'';if(stage===3)return 'panic';if(t<(m.smirk||0))return 'smirk';if(t<(m.aim||0))return 'aim';if(t<(m.sad||0)&&t>(m.sadA||0))return 'sad';
 // nothing going on for a while: he smiles, whistles, looks bored or yawns
 if(stage||t-m.busy<6000){m.face='';m.idle=Math.max(m.idle,t+rnd(500,4000));return ''}
 if(t>m.idle){if(m.face){m.face='';m.idle=t+rnd(4000,11000)}else{const r=Math.random();m.face=r<.34?'smile':r<.58?'bored':r<.80?'whistle':'yawn';m.idle=t+(m.face==='yawn'?1700:rnd(2200,3800))}}return m.face}
// which file holds a uniform's faces: on foot its own, in a tank the one of its army's crews
const KIT={HEER:'GER',HEEROST:'GER',HEERHUE:'GER',MANTEL:'GER',MANTELW:'GER',TARN:'GER',DAKPALE:'DAK',ALAMEIN:'TOBRUK',SOVW:'SOV',POL:'UK',DAKTO:'MARINEVN',ARMYVN:'MARINEVN',NVAKHAKI:'NVA',VC:'NVA'};for(const k of'OMAHA MARINE UTAH HUERTGEN SME FOY FOYCOAT HUERTGENCOAT'.split(' '))KIT[k]='US';
const file=(c,foot,gore)=>(foot?c+'-feel':'C'+(KIT[c.slice(1)]||c.slice(1))+'-tankfeel')+(gore?'gore':'');
A.FEEL={L,I,BASE:40,row,face,file,set,of,BACK:[0,0,1,0,4,5,0,4,0,4,4,12,10]}; // BACK: the frame of portraits.js that stands in until the file is there
})(window.AH=window.AH||{});
