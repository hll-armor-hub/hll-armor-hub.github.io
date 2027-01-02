// Which camo, markings and kit every computer tank wears, map by map. ONE table (A.CAMOS); the paints themselves are in custom.js (A.custom.schemes).
// A tank's look is worked out from the match seed, map, side, place in the team and vehicle, never from A.rand or an unseeded Math.random, so everyone in a
// multiplayer match sees the same paint on the same tank (net.js already sends the seed: A.mapSeed). The player's own tank keeps the player's own choice.
// Unreal uses the same table: /mnt/project-files/unreal/camos-per-map.md and .json (test/export.js writes the .json; update the .md to match).
(function(){
const A=window.AH=window.AH||{};
// paint: {scheme: weight}; the FIRST one is also the default for a player who never picked a paint. mark / kit: weights and chances (0-1).
// num: chance of a turret number, its colours (one per side and match) and style. sign: British squadron sign. wear: [least, most] dirt.
/* Germans: fuel cans outside only in the desert (history check) */const KIT={us:{stow:.45,cans:.3,net:.12,tarp:.2,links:.2},usH:{stow:.4,cans:.25,logs:.3,sandbags:.35,links:.2,foliage:.2},ger:{foliage:.45,links:.45,stow:.3,net:.1},gerW:{links:.45,stow:.35,tarp:.2},
 uk:{net:.3,stow:.45,cans:.2,links:.2,tarp:.2},des:{stow:.6,cans:.6,tarp:.45,links:.25},sov:{logs:.45,stow:.25,tarp:.35,cans:.15},vus:{stow:.65,cans:.4,links:.3,tarp:.2},nva:{foliage:.6,logs:.25,net:.12,stow:.2,tarp:.2}};
const N={us:{p:.35,col:['white','yellow'],st:'US'},ger:{p:.8,col:['white','black','red'],st:'GER'},uk:{p:.4,col:['white'],st:'US'},sov:{p:.75,col:['white'],st:'SOV'},sovW:{p:.6,col:['red','black'],st:'SOV'},gerW:{p:.8,col:['red','black'],st:'GER'},
 mar:{p:.8,col:['yellow'],st:'US'},vus:{p:.45,col:['white','yellow'],st:'US'},nva:{p:.85,col:['white'],st:'GER'},aus:{p:.5,col:['white'],st:'US'},no:{p:0,col:['white'],st:'US'}};
const CROSS={cross:9,none:1};
const G={
 normandy:{when:'June 1944',maps:['carentan','sme','smdm','utah','omaha','phl'],
  US:{paint:{od:3,odfade:3,odmud:3,oddark:2},mark:{circle:5,star:4,none:1},num:N.us,kit:KIT.us,wear:[.15,.6]},
  GER:{paint:{dg:2,tri_soft:4,dggr:3,dgbr:2},mark:CROSS,num:N.ger,kit:KIT.ger,wear:[.15,.55]}},
 hurtgen:{when:'autumn 1944, before the snow',maps:['hurtgen'],
  US:{paint:{odmud:4,us44:3,od:1,oddark:2},mark:{star:4,none:4,circle:1},num:N.us,kit:KIT.usH,wear:[.45,.9]},
  GER:{paint:{tri_soft:3,tri_hard:3,disc:2,dg:1},mark:CROSS,num:N.ger,kit:KIT.ger,wear:[.4,.8]}},
 driel:{when:'September 1944',maps:['driel'],
  UK:{paint:{scc15:4,scc2:2,scc2b:1,ukmud:2},mark:{star:3,none:3},sign:.7,num:N.uk,kit:KIT.uk,wear:[.2,.65]},
  GER:{paint:{tri_soft:3,tri_hard:3,disc:2,dg:1},mark:CROSS,num:N.ger,kit:KIT.ger,wear:[.2,.6]}},
 foy:{when:'January 1945, deep snow',maps:['foy'],
  US:{paint:{ussnow:3,uswin:4,oddark:1},mark:{star:5,none:3},num:{p:0,col:['white'],st:'US'},kit:{stow:.45,cans:.3,tarp:.25,links:.25},wear:[.1,.5]},
  GER:{paint:{gerwin3:4,gerwin:3,tri_hard:1},mark:CROSS,num:N.gerW,kit:KIT.gerW,wear:[.1,.5]}},
 tobruk:{when:'November 1941',maps:['tobruk'],
  UK:{paint:{ukstone:3,caunter:4,ukslate:2},mark:{flash:1},sign:.7,num:N.no,kit:KIT.des,wear:[.2,.6]},
  GER:{paint:{dak:3,dak2:2,dakgrey:3},mark:CROSS,num:N.ger,kit:KIT.des,wear:[.2,.6]}},
 alamein:{when:'October 1942',maps:['elalamein'],
  UK:{paint:{ukstone:3,ukpink:2,ukpinkg:3,ukgreen:2},mark:{none:1},sign:.8,num:N.uk,kit:KIT.des,wear:[.2,.6]},
  GER:{paint:{dak:2,dak42:4,dak42b:3},mark:CROSS,num:N.ger,kit:KIT.des,wear:[.2,.6]}},
 stalingrad:{when:'November 1942, first snow',maps:['stalingrad'],
  SOV:{paint:{sovwin:4,sovpatch:3,sov4bo:1},mark:{none:1},num:N.sovW,kit:KIT.sov,wear:[.15,.6]},
  GER:{paint:{gerwing:5,gerpatch:2,gergrey:1},mark:CROSS,num:N.gerW,kit:KIT.gerW,wear:[.15,.6]}},
 kharkov:{when:'March 1943, late winter',maps:['kharkov'],
  SOV:{paint:{sovwin:3,sovpatch:3,sov4bo:1},mark:{none:1},num:N.sovW,kit:KIT.sov,wear:[.35,.85]},
  GER:{paint:{gerwing:4,gerwin:2,gerpatch:2},mark:CROSS,num:N.gerW,kit:KIT.gerW,wear:[.35,.85]}},
 east43:{when:'summer 1943',maps:['kursk','smolensk'],
  SOV:{paint:{sov4bo:4,sov43:3,sov43s:2,sovmud:2},mark:{none:1},num:N.sov,kit:KIT.sov,wear:[.15,.6]},
  GER:{paint:{dg:2,dggr:3,tri_soft:3,dgbr:2},mark:CROSS,num:N.ger,kit:KIT.ger,wear:[.15,.6]}},
 marines:{when:'early 1968, US Marine Corps tanks',maps:['khesanh','hue'],
  VUS:{paint:{usmc:4,vnred:3,usmcfade:2},mark:{none:1},num:N.mar,kit:KIT.vus,wear:[.3,.75]},
  NVA:{paint:{nva:3,nvafade:2,nvamud:3,nvadark:2},mark:{none:1},num:N.nva,kit:KIT.nva,wear:[.2,.7]}},
 army:{when:'1965 to 1967, US Army',maps:['dakto','thanhhoa'],
  VUS:{paint:{vnod:4,vnred:3,vnfade:2},mark:{star:5,starb:2,none:2},num:N.vus,kit:KIT.vus,wear:[.3,.8]},
  NVA:{paint:{nva:3,nvafade:2,nvamud:3,nvadark:2},mark:{none:1},num:N.nva,kit:KIT.nva,wear:[.2,.7]}},
 longtan:{when:'August 1966, monsoon mud',maps:['longtan'],
  AUS:{paint:{ausod:4,ausred:4,ausfade:2},mark:{none:1},num:N.aus,kit:KIT.vus,wear:[.4,.85]},
  VUS:{paint:{vnod:3,vnred:4,vnfade:2},mark:{none:1},num:N.aus,kit:KIT.vus,wear:[.4,.85]}, // the M113s here are Australian: no star
  NVA:{paint:{nva:3,nvamud:4,nvadark:2},mark:{none:1},num:N.nva,kit:KIT.nva,wear:[.4,.85]}},
 iwo:{when:'February 1945, volcanic ash',maps:['iwojima','iwo'], // ready for the Iwo Jima map
  US:{paint:{usiwo:4,od:2,odfade:2},mark:{none:4,star:1},num:N.mar,kit:{sandbags:.5,logs:.35,stow:.4,links:.4},wear:[.3,.75]},
  JPN:{paint:{jpn3:3,jpn2:2,jpny:2},mark:{none:1},num:N.no,kit:{foliage:.4,stow:.2},wear:[.3,.7]}}};
A.CAMOS=G;
// a nation the map does not list (shooting range, new maps): its own row for that kind of country
const ELSE={US:'normandy',GER:'normandy',UK:'driel',SOV:'east43',VUS:'army',NVA:'army',AUS:'longtan',JPN:'iwo'},SNOW={US:'foy',GER:'foy',SOV:'stalingrad'},SAND={UK:'alamein',GER:'alamein'};
const UKSNOW={paint:{ukwin:1},mark:{none:1},sign:.5,num:N.no,kit:KIT.uk,wear:[.1,.5]},USSAND={paint:{odmud:3,odfade:3},mark:{star:1},num:N.us,kit:KIT.des,wear:[.4,.8]};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const mapKey=()=>A.isRunning&&A.isRunning()?A.camoMap:(A.sel&&A.sel.map)||A.camoMap; // in the paint shop: the map picked in the menu
function row(nat,map){for(const g in G)if(G[g].maps.includes(map)&&own(G[g],nat))return G[g][nat];
 const e=(window.MAP_LIST||[]).find(m=>m.key===map)||{};if(e.winter)return nat==='UK'?UKSNOW:G[SNOW[nat]||ELSE[nat]][nat];if(e.biome==='desert'){if(nat==='US')return USSAND;if(SAND[nat])return G[SAND[nat]][nat]}return G[ELSE[nat]||'normandy'][nat]||G.normandy.US}
A.camoRow=row;
const EARLY={honey:1,tetrarch:1,crusader:1}; // on the 1941 map these get the banded Caunter scheme by default
A.camoDefault=(key,nat)=>{const m=mapKey(),r=row(nat,m);return m==='tobruk'&&EARLY[key]?'caunter':Object.keys(r.paint)[0]};
// ---------- the look, from the match seed ----------
function rng(str){let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);let s=h>>>0;return()=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function draw(w,r,used){let sum=0;const L=Object.keys(w).map(k=>{const v=w[k]/(1+4*(used&&used[k]||0));sum+=v;return[k,v]});let x=r()*sum;for(const[k,v]of L)if((x-=v)<0)return k;return L[0][0]}
A.camoLook=function(key,team,slot,seed,map){const nat=A.custom.side(key),R=row(nat,map),v=window.VEH[key]||{},tag=seed+'|'+map+'|'+team+'|'+nat;
 let i=(slot|0)>=10?6+(slot|0)%4:(slot|0)+(v.apc?5:0); // carriers start as slot 10 and up and are renamed 1 + slot % 4 (units.js): both give the same look
 const side=rng(tag),numCol=R.num.col[side()*R.num.col.length|0],co=1+(side()*8|0),pl=1+(side()*3|0),regt=['red','yellow','blue'][side()*3|0],used={};let scheme;
 for(let k=0;k<=i;k++){scheme=draw(R.paint,side,used);used[scheme]=(used[scheme]||0)+1} // dealt out down the team, so one side does not get five of the same
 const r=rng(tag+'|'+i+'|'+key),s={auto:0,scheme,cov:.3+r()*.45,wear:R.wear[0]+r()*(R.wear[1]-R.wear[0]),seed:1+(r()*9998|0),mark:draw(R.mark,r),num:'',numCol,signCol:regt,deco:{}};
 const n=(i%10)+1,a=r(),b=r(),c=r();if(a<R.num.p&&!v.apc)s.num=R.num.st==='GER'?''+co+pl+n:R.num.st==='SOV'?''+co+(20+pl*10+n):''+(co*10+n);
 if(R.sign&&b<R.sign&&s.mark!=='star')s.sign=['tri','sq','cir'][c*3|0];
 for(const k of ['net','foliage','sandbags','logs','links','cans','stow','tarp']){const x=r();if(x<(R.kit[k]||0)&&!(k==='foliage'&&s.deco.net)&&!((v.apc||v.wheels)&&(k==='sandbags'||k==='logs'||k==='links'||k==='tarp'||k==='net')))s.deco[k]=1}
 return s};
// a player's tank in what was worn in this battle: number n of 60 looks, the same in the menu, in the match and after coming back
A.camoFit=(key,n)=>{const m=mapKey();n=(n|0)-1;let s;for(let i=0;i<8;i++){s=A.camoLook(key,'own',n%6,'fit'+(n/6|0)+(i||''),m);if(Object.keys(s.deco).length)break} // one with something on it, where the army carried anything
 if(n===0&&m==='tobruk'&&EARLY[key])s.scheme='caunter';return s};
// which of our tanks really fought there, map by map: the historian's list (2027-01-02, sources in build/tank-custom/NOTES.md). Doubtful ones are left out.
// A tank that is not named is never called "used in this battle"
A.camoBeen={carentan:'m4 m5 pz4',sme:'m4',smdm:'m4',utah:'m4',omaha:'m4',hurtgen:'m4 m5 pz4 panther',driel:'daimler firefly',foy:'m4 panther pz4',tobruk:'pz4',elalamein:'crusader honey churchill3 bishop pz4',
 stalingrad:'t34 t70 pz4',kharkov:'t34 t70 pz4 tiger',kursk:'t34 t70 tiger brumm pz4',smolensk:'tiger t34 t70 pz4',iwojima:'m4a3 m4fl chiha hago',iwo:'m4a3 m4fl chiha hago',khesanh:'m48',hue:'m48',longtan:'m113'};
A.camoHere=key=>{const nat=A.custom.side(key),m=mapKey(),g=Object.keys(G).find(g=>G[g].maps.includes(m)),there=!!(g&&own(G[g],nat)),here=there&&(' '+(A.camoBeen[m]||'')+' ').includes(' '+key+' '),e=(window.MAP_LIST||[]).find(x=>x.key===m);return{here,paints:Object.keys(row(nat,m).paint),text:(e?e.name:'No map picked yet')+(g?', '+G[g].when:'')+(!e||here?'':there?(key==='kingtiger'&&/194[123]/.test(G[g].when)?'. The King Tiger came in 1944, so only the paint fits':'. No record of this tank here'):'. This army was not there')}};
A.camoSeed=()=>A.mapSeed!=null?A.mapSeed:A._camoSeed;
{const b0=A.buildMap;if(b0)A.buildMap=function(key){A.camoMap=key;const s=A.resumeCamo;A.resumeCamo=null;A._camoSeed=Number.isInteger(s)?s:Math.floor(Math.random()*4294967296);return b0.apply(this,arguments)}}
const jobs=[];function work(){const j=jobs[0];if(!j)return;const t=j.t;if(t.isPlayer||!t.mesh||!t.mesh.parent||!t.alive)jobs.shift();else if(j.i<3)A.custom.warm(t.mesh,t.key,t.look,{tu:t.tu,gp:t.gp},j.i++);else{jobs.shift();wear(t)}if(jobs.length)requestAnimationFrame(work)}
function wear(t){A.custom.applyLook(t.mesh,t.key,t.look,{tu:t.tu,gp:t.gp});if(A.shadows)t.mesh.traverse(o=>{if(o.isMesh&&o!==t.marker){o.castShadow=true;o.receiveShadow=true}})}
// called for every new tank (units.js spawnTank, range.js). At the start of a match at once, later spread over a few frames
A.aiPaint=function(t){if(A.HEADLESS||!t||t.isPlayer||!t.mesh||!A.custom||!A.custom.applyLook)return;
 t.look=A.camoLook(t.key,t.team,t.slot,A.camoSeed(),A.camoMap);if(!(A.isRunning&&A.isRunning())||A.range){wear(t);return}
 jobs.push({t,i:0});if(jobs.length===1)requestAnimationFrame(work)};
})();
