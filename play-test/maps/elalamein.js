// El Alamein, Egypt, October 1942 (Second Battle of El Alamein, Operation Lightfoot). Compact tank take on the open rocky desert south of
// the coast: British (Eighth Army) from the east by El Alamein halt on the coastal railway, west across the minefield belts to the
// Miteiriya Ridge and Kidney Ridge, held by the Afrika Korps. Layout follows the real battle's names and their order; our own art.
// allies:'UK': the Allied side (internal team 'US') is British on this map. biome:'desert' switches world.js to sand, scrub and flat roofs.
// Desert-only fields (world.js): wadis [{pts,w,d}] dry stream beds (dips, not water), atditch (anti-tank ditch polylines), ditchGaps [x,z],
// minefields (belt centre lines: wire both sides and warning signs, cosmetic), wire (cosmetic wire lines), sangars [x,z] (stone rings),
// outcrops [x,z,r] (low rocks), gravel [x,z,r] (dark gravel patches), scrub [x,z,r] (thicker camel thorn), wrecks [x,z,yaw] (burnt-out tanks),
// palms [x,z,r,count]; whitewash:true makes town houses whitewashed instead of mud brick.
window.MAPS=window.MAPS||{};
(function(){
const bumps=[];
const line=(x0,z0,x1,z1,step,r,h)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/step));for(let i=0;i<=n;i++)bumps.push([+(x0+(x1-x0)*i/n).toFixed(1),+(z0+(z1-z0)*i/n).toFixed(1),r,h])};
const arc=(P,step,r,h)=>{for(let i=0;i<P.length-1;i++)line(P[i][0],P[i][1],P[i+1][0],P[i+1][1],step,r,h)};
line(540,560,720,735,18,36,1.3);                                          // Miteiriya Ridge: long, low, running SW-NE
arc([[228,640],[270,662],[322,668],[348,705],[322,746],[268,752]],16,30,1.1); // Kidney Ridge: a kidney-shaped rise
line(900,560,920,780,18,26,0.85);line(420,580,400,820,18,26,0.85);       // low folds for hull-down
line(1000,380,1100,440,18,24,0.8);line(180,800,320,880,18,26,0.8);line(720,940,860,990,18,26,0.7);
bumps.push([1135,610,170,1.8],[105,640,170,1.8],                         // HQ ground
 [700,1080,200,3.5],[300,1110,160,3],[1050,1010,180,3.2],[200,250,160,2.2],[850,220,180,2],[500,240,140,1.4],[620,900,120,1.6],[1000,760,120,-1.2],[780,420,90,-0.8]);
window.MAPS.elalamein={"name":"El Alamein","allies":"UK","biome":"desert",
 "rails":[[[-40,470],[400,462],[800,472],[1280,478]]],                                                  // the coastal railway
 "roads":[[[-40,300],[300,292],[620,285],[960,300],[1280,296]],                                         // the coast road
  [[1135,610],[1060,570],[965,520]],                                                                     // HQ track to the halt
  [[965,520],[860,560],[740,610],[620,640]],                                                             // track west to Miteiriya
  [[620,640],[480,670],[380,690],[285,700]],                                                             // on to Kidney Ridge
  [[285,700],[190,670],[105,640]],
  [[620,640],[605,520],[600,400],[620,285]],                                                             // ridge track north to the coast road
  [[965,520],[970,400],[960,300]],
  [[1135,610],[1060,760],[900,880],[700,920],[500,900],[330,840],[200,760],[105,640]],                   // southern supply track
  [[105,640],[140,480],[180,300]]],
 "towns":[[1015,500,72]],
 "landmarks":[],
 "pois":[[1095,380,"Fuel Depot"],[770,470,"Desert Rat Trenches"],[460,540,"Artillery Guns"],[480,935,"Ambushed Convoy"],[820,860,"Quarry"],
  [190,450,"Vehicle Depot"],[1060,950,"Hamlet Ruins"],[640,330,"Watchtower"]],
 "points":[["El Alamein Halt",965,520],["Miteiriya Ridge",620,640],["Kidney Ridge",285,700]],
 "hq_us":[1135,610],
 "hq_ger":[105,640],
 "bumps":bumps,
 "compounds":[],
 "woods":[],
 "wadis":[{"pts":[[-40,1060],[250,1020],[520,1060],[760,1030],[1000,1070],[1280,1040]],"w":26,"d":2.4}],
 "minefields":[[[805,330],[795,500],[780,690],[790,880],[810,1120]],[[455,330],[445,560],[440,770],[460,1000],[470,1150]]], // the 'devil's gardens'
 "wire":[[[560,590],[660,560],[730,600]],[[230,640],[300,630],[350,660]],[[890,600],[900,700]]],
 "sangars":[[600,590],[668,690],[556,662],[706,652],[332,664],[248,738],[302,748],[238,668],[922,582],[1000,578],[934,642],[760,500],[420,640]],
 "outcrops":[[820,860,38],[350,980,40],[700,400,26],[150,900,36],[1010,1110,40],[1160,240,34],[560,1150,30],[420,180,30]],
 "gravel":[[600,700,90],[300,720,80],[950,700,100],[700,1000,120],[200,1000,90],[1100,200,90],[450,400,80],[880,350,70]],
 "scrub":[[400,1000,120],[1000,1000,100],[150,300,100],[900,250,90],[640,800,80]],
 "wrecks":[[700,560,0.6],[380,640,2.1],[1000,700,1.2],[540,800,2.8],[860,760,0.3]],
 "palms":[[1015,500,70,4]],
 "a_side":"us"};
})();
