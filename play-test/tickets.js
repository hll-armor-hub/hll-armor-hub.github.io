// Tickets (Kevin, 12-28): each side starts a match with a pile of them. The side that holds more points drains the other side's pile, faster the
// more points it holds, and every death costs the side that lost the man, tank or helicopter. Out of tickets = lost. All numbers: PH.tickets in data.js.
// Loaded after units.js, whose A.step calls A.ticketStep and A.ticketWin. The host decides in multiplayer; a friend's browser only shows A.tickets.
(function(A){
const P=()=>window.PH.tickets,other=t=>t==='US'?'GER':'US';
const mine=()=>!A.range&&!!A.tickets&&!A.ended&&!(A.NET&&A.NET.mode==='guest'); // does this browser do the counting?
A.tickets=null; // {US, GER, max, foot, low:{US,GER}, lost:{US:{...},GER:{...}}}
A.ticketReset=function(foot){if(A.range){A.tickets=null;return}const S=P().start[A.era==='vn'?'vn':'ww2'],n=S[foot?'foot':'tank'];A.tickets={US:n,GER:n,max:n,burn:P().burn[A.era==='vn'?'vn':'ww2'][foot?'foot':'tank'],low:{US:0,GER:0},lost:{US:{},GER:{}}}};
// a side loses what a death costs. kind: a key of PH.tickets.cost
A.ticketLoss=function(team,kind,k){const K=A.tickets,c=P().cost[kind]*(k||1);if(!mine()||!c||!(team==='US'||team==='GER'))return;K[team]=Math.max(0,K[team]-c*K.burn);K.lost[team][kind]=(K.lost[team][kind]||0)+1};
// tickets per second each side loses to the points right now (at most one side does)
A.ticketBleed=function(){const o={US:0,GER:0};if(!A.M||!A.M.points||A.range)return o;let u=0,g=0;for(const p of A.M.points)if(p.owner==='US')u++;else if(p.owner==='GER')g++;if(u!==g)o[u>g?'GER':'US']=(P().perMin[Math.max(u,g)]||0)/60;return o};
{const m0=A.startMatch;A.startMatch=function(){A.tickets=null;const r=m0.apply(this,arguments);A.ticketReset(!!(A.player&&A.player.foot));return r}}
{const k0=A.kill;A.kill=function(t){const was=t&&t.alive,r=k0.apply(this,arguments);if(was&&!t.alive)A.ticketLoss(t.team,t.v&&t.v.apc?'apc':'tank',t.v&&t.v.apc||!A.tankTicket?1:A.tankTicket());return r}}
{const k0=A.killInf;A.killInf=function(s){const was=s&&s.alive,r=k0.apply(this,arguments);if(was&&!s.alive)A.ticketLoss(s.team,'man',A.crowd?A.crowd.ticket():1);return r}}
const seen=new WeakSet();let plane=null;
A.ticketStep=function(dt){if(!mine())return;const K=A.tickets,b=A.ticketBleed();for(const t of['US','GER'])K[t]=Math.max(0,K[t]-b[t]*K.burn*dt);
 // deaths no single function reports: you on foot or in a helicopter, the Hueys, the AC-130
 const p=A.player;if(p&&p.foot&&!p.alive&&!(p.down&&!p.fly)&&!seen.has(p)){seen.add(p);if(p.gunKind!=='cam')A.ticketLoss(p.team,p.fly?'heli':'man')}
 const L=A.helis&&A.helis.state&&A.helis.state.list;if(L)for(const h of L)if((h.st==='fall'||h.st==='wreck')&&!seen.has(h)){seen.add(h);A.ticketLoss('US','heli')}
 const f=A.ac130&&A.ac130.far,dn=f&&f.ph==='down'?f:null;if(dn&&plane!==dn)A.ticketLoss('US','plane');plane=dn;
 A.ticketWarn()};
A.ticketWarn=function(){const K=A.tickets;for(const t of['US','GER']){const L=P().warn;while(K.low[t]<L.length&&K[t]<=K.max*L[K.low[t]]){K.low[t]++;if(K[t]>0&&A.onTicketsLow)A.onTicketsLow(t,Math.ceil(K[t]),K.low[t])}}};
// multiplayer: what the host sends (three whole numbers under 65536), and a friend's browser taking it over
A.ticketRow=()=>A.tickets?[Math.ceil(A.tickets.US),Math.ceil(A.tickets.GER),A.tickets.max]:[0,0,0];
A.ticketShow=function(us,ger,max){if(!(max>0)){A.tickets=null;return}if(!A.tickets||A.tickets.max!==max)A.ticketReset();A.tickets.US=us;A.tickets.GER=ger;A.tickets.max=max;A.ticketWarn()};
// null while the match goes on, else what A.ended becomes
A.ticketWin=function(){const K=A.tickets;if(!mine())return null;if(K.US<=0||K.GER<=0)return {win:K.US>0?'US':K.GER>0?'GER':'draw',why:'ran out of tickets'};
 if(A.timeLeft<=0){const u=Math.ceil(K.US),g=Math.ceil(K.GER);return {win:u>g?'US':g>u?'GER':'draw',why:'time ran out'}}return null};
// for resume.js: what a saved match needs, and putting it back. A match saved before tickets existed starts with a full pile
A.ticketSave=()=>A.tickets&&{US:Math.round(A.tickets.US*100)/100,GER:Math.round(A.tickets.GER*100)/100,max:A.tickets.max,burn:A.tickets.burn,low:A.tickets.low,lost:A.tickets.lost};
A.ticketLoad=d=>{const n=v=>typeof v==='number'&&isFinite(v);if(!A.tickets||!d||!n(d.US)||!n(d.GER)||!(d.max>0))return;A.tickets={US:Math.max(1,d.US),GER:Math.max(1,d.GER),max:d.max,burn:d.burn>0?d.burn:1,low:{US:0,GER:0,...d.low},lost:{US:{},GER:{},...d.lost}};plane=null};
// the two counters beside the clock: your side on the left, a bar under each, an arrow while the points drain it
let key='';A.ticketHud=function(el,p,name){const K=A.tickets;if(!K){if(key!=='-'){key='-';el.textContent=''}return}const b=A.ticketBleed(),T=[p.team,other(p.team)],k=T.map(t=>[t,Math.ceil(K[t]),b[t]>0,name(t)]).join()+K.max;if(k===key&&el.firstChild)return;key=k;
 el.innerHTML=T.map(t=>{const v=Math.ceil(K[t]),f=Math.max(0,Math.min(1,K[t]/K.max));return `<div class="tk ${t==='US'?'us':'ger'}${f<=0.25?' low':''}${b[t]>0?' drain':''}" aria-label="${name(t)} tickets ${v}"><b>${v}</b><i><u style="width:${Math.round(f*100)}%"></u></i></div>`}).join('')};
})(window.AH);
