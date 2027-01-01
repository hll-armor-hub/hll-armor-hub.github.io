// Match setup (Kevin, 12-29): how many tickets each side starts with, and how long the clock runs. Chosen at deployment and, with friends, in the
// host's lobby. The normal numbers stay in data.js (PH.tickets.start, PH.matchMin). PH itself must not change: friends compare it when they join.
// Loaded after crowd.js. Saved with the other choices: sel.tix (times the normal tickets) and sel.mins; nothing saved = normal.
(function(A){
const S=A.matchset={tix:[[0.5,'Half'],[1,'Normal'],[2,'Double'],[4,'Huge']],mins:[10,15,20,30,45,60],force:null}; // force: the host's match length, set by net.js while a friend's page loads the match
const sel=()=>A.sel||{},norm=()=>window.PH.matchMin;
S.k=()=>S.tix.some(o=>o[0]===sel().tix)?sel().tix:1;
S.len=()=>S.mins.includes(sel().mins)?sel().mins:norm();
S.okLen=m=>S.mins.includes(m)?m:norm();
S.setK=k=>{if(k===1)delete A.sel.tix;else A.sel.tix=k;S.ui()};
S.setLen=m=>{if(m===norm())delete A.sel.mins;else A.sel.mins=m;S.ui()};
S.base=(era,foot)=>window.PH.tickets.start[era==='vn'?'vn':'ww2'][foot?'foot':'tank'];
S.names=(era,foot)=>S.tix.map(([k,n])=>[k,n+' ('+Math.round(S.base(era,foot)*k)+')']);
A.matchLen=norm(); // minutes on the clock when this match began; dday.js counts from it
{const m0=A.startMatch;A.startMatch=function(){if(A.fresh)A.fresh.reset();A.matchLen=A.range?norm():A.NET&&A.NET.mode==='guest'?S.okLen(S.force):S.len();const r=m0.apply(this,arguments);if(!A.range)A.timeLeft=A.matchLen*60;return r}}
{const r0=A.ticketReset;A.ticketReset=function(){const r=r0.apply(this,arguments),K=A.tickets,k=S.k();if(K&&k!==1&&!(A.NET&&A.NET.mode==='guest'))K.US=K.GER=K.max=Math.round(K.max*k);return r}}
// tanks a side (5 = as always), you included. More tanks: each one costs fewer tickets, so a match lasts as long. With friends at most 10: net.js sends them all 20 times a second
S.bots=[3,5,8,10,15];S.botMax=()=>A.NET&&A.NET.mode?10:15;S.nb=()=>S.bots.includes(sel().bots)?Math.min(S.botMax(),sel().bots):5;S.setNb=n=>{if(n===5)delete A.sel.bots;else A.sel.bots=n;S.ui()};
S.forceN=5;A.tanksASide=()=>A.range?5:A.NET&&A.NET.mode==='guest'?S.forceN:S.nb();A.tankTicket=()=>{let n=0;for(const t of A.tanks)if(!(t.v&&t.v.apc))n++;return n>10?Math.pow(10/n,0.86):1};
// a match that comes back after a reload keeps its own length
{const s0=A.ticketSave,l0=A.ticketLoad;A.ticketSave=()=>{const d=s0();return d&&{...d,len:A.matchLen}};A.ticketLoad=d=>{A.matchLen=S.okLen(d&&d.len);return l0(d)}}
// the two lists on the Deployment screen
S.ui=()=>{const t=document.getElementById('tixsel'),m=document.getElementById('minsel');if(!t||!m)return;const put=(el,L,v)=>{el.innerHTML='';for(const[k,n]of L){const o=document.createElement('option');o.value=k;o.textContent=n;o.selected=k===v;el.appendChild(o)}};
 put(t,S.names(sel().era,!!sel().foot),S.k());put(m,S.mins.map(n=>[n,n+' minutes']),S.len());const rs=document.getElementById('realsel');if(rs&&A.REAL)put(rs,[['0','Arcade'],['1','Realistic']],A.REAL.on?'1':'0');const b=document.getElementById('botsel');if(b)put(b,S.bots.map(n=>[n,n===5?'5 (normal)':String(n)]),S.nb())};
{const u0=A.crowd.ui;A.crowd.ui=function(){const r=u0.apply(this,arguments);S.ui();return r}} // ui.js calls it whenever it draws the menu
document.addEventListener('change',e=>{const id=e.target&&e.target.id;if(id==='tixsel')S.setK(+e.target.value);else if(id==='minsel')S.setLen(+e.target.value);else if(id==='botsel')S.setNb(+e.target.value);else if(id==='realsel'&&A.REAL)A.REAL.set(e.target.value==='1');else return;if(A.saveSel)A.saveSel()});
})(window.AH);
