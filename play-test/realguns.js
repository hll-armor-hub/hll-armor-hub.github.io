// Every soldier holds the gun he really fires (Kevin, 12-29 22:32Z). Shapes come from outguns.js, loaded between claymesh.js and clay.js.
// Only looks: clay.js draws them, gait.js puts the left hand and the muzzle flash where each gun has them. Hits, sounds and damage don't change.
(function(A){'use strict';
const O=window.OUTGUNS,D=window.CLAYM;if(!O||!D)return;Object.assign(D.m,O.m);
const R=A.REALGUNS={pal:O.pal,near:22},PLAIN={m:[1.12,.79],l:[-.02,.30]};
// near: metres (zoom counted in) up to which the detailed shape is drawn
R.has=k=>!!O.g[k];R.spot=k=>O.g[k]||PLAIN; // m: muzzle [y,z] on the figure, l: left hand [y,z] from the right
// what each side carries now: rifle, machine gun, sniper rifle
// (the same guns as A.gunFor in guns.js and A.sniperFor in snipers.js; those files load only once you go on foot, so the list stands here too)
const SIDE=R.side={US:['garand','m1919','a4s'],UK:['enfield','bren','no4t'],SOV:['mosin','dp','pus'],GER:['kar98','mg42','kar98s'],JPN:['arisaka','type99','t99s'],vnUS:['m16','m60','m40'],AUS:['slr','m60','hts'],NVA:['ak','rpd','pus']};
const table=t=>t==='GER'?A.era==='vn'?SIDE.NVA:A.axis==='JPN'?SIDE.JPN:SIDE.GER:A.era==='vn'?A.allies==='AUS'?SIDE.AUS:SIDE.vnUS:A.allies==='UK'?SIDE.UK:A.allies==='SOV'?SIDE.SOV:SIDE.US;
R.rifle=t=>table(t)[0];
// s.of: another player, with the gun he picked. s.snp: a computer sniper; in a friend's game that mark comes and goes, so it is remembered
R.of=s=>{const g=s.of&&s.of.gun;if(g)return R.has(g.key)?g.key:R.has(g.shape)?g.shape:R.rifle(s.team);if(s.snp)s._sn=1;else if(s._sn&&!(A.NET&&A.NET.mode==='guest'))s._sn=0;return table(s.team)[s.mg?1:s._sn?2:0]};
// everybody gait.js draws: the soldiers, and in the host's game also the friends on foot (net.js keeps those apart from A.inf; until now they stood there stiff, with their side's rifle)
R.men=()=>{const N=A.NET;if(!N||N.mode!=='host'||!N.peers)return A.inf;let L=null;for(const p of N.peers)if(p.g&&p.g.mesh)(L=L||A.inf.slice()).push(p.g);return L||A.inf};
})(window.AH);
