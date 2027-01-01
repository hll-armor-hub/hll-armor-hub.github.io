// A voice line is heard once in a round (Kevin, 12-31: "almost never hear the same voice line twice in a round"). One memory for every speaker: the crew, the tank
// net, soldiers, medics, door gunners. choose() gives a line nobody has said yet this round; of those, the ones longest unheard in earlier rounds come first.
// When a moment has none left: a clear warning or order comes again, the one heard longest ago (pass its shortest gap in seconds), anything else stays quiet.
// pace(): when half of a small stock is gone, the rest is spread over the time left, so the end of a round isn't silent. Load right after clean.js.
(function(A){
'use strict';
const F=A.fresh={stats:{first:0,again:0,quiet:0}};let round=new Map(),before=new Map(),n=0,paced={};
const key=x=>{x=String(x).split('^')[0];const i=x.indexOf('~');if(i>=0)x=x.slice(i+1);return x.replace(/^[CGLD]\|/,'').trim().toLowerCase()};
const now=()=>A.time||0;
F.used=x=>round.has(key(x));
F.age=x=>{const t=round.get(key(x));return t===undefined?1e9:now()-t};
F.mark=x=>{const k=key(x);F.stats[round.has(k)?'again':'first']++;round.set(k,now());before.set(k,++n)};
F.left=L=>L.reduce((a,x)=>a+!round.has(key(x)),0);
// again: undefined = never twice; a number = may return after that many seconds. peek: don't count it as said
F.choose=(L,again,peek)=>{if(!L||!L.length)return null;let c=L.filter(x=>!round.has(key(x))),r;
 if(c.length){const o=x=>before.get(key(x))||0;c.sort((a,b)=>o(a)-o(b));const fresh=c.filter(x=>!o(x)),p=fresh.length?fresh:c.slice(0,Math.ceil(c.length/2));r=p[Math.random()*p.length|0]}
 else{if(again===undefined){F.stats.quiet++;return null}r=L.slice().sort((a,b)=>F.age(b)-F.age(a))[0];if(F.age(r)<again){F.stats.quiet++;return null}}
 if(!peek)F.mark(r);return r};
F.pace=(id,L)=>{const left=F.left(L);if(!left||left>L.length/2||!(A.timeLeft>0))return true;const t=paced[id];return t===undefined||now()-t>=0.5*A.timeLeft/left};
F.said=id=>{paced[id]=now()};
F.reset=()=>{round=new Map();paced={};F.stats.first=F.stats.again=F.stats.quiet=0};
})(window.AH=window.AH||{});
