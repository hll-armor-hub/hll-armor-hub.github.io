// Driel, Gelderland, September 1944 (Market Garden). Compact take on the HLL Driel layout: British from the south (Driel village),
// across the flat polder fields with their drainage ditches, dykes and orchards, to the Lower Rhine bank by the Driel ferry, with the big
// Nijmegen-Arnhem railway bridge over the Rhine on the east side. Germans hold the river bank. Our own layout and art.
// allies:'UK': the Allied side (internal team 'US') is British on this map.
window.MAPS=window.MAPS||{};
(function(){
const bumps=[];
const line=(x0,z0,x1,z1,step,r,h)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/step));for(let i=0;i<=n;i++)bumps.push([+(x0+(x1-x0)*i/n).toFixed(1),+(z0+(z1-z0)*i/n).toFixed(1),r,h])};
line(-30,168,1270,160,9,9,2.2);     // Rhine winter dyke (Rijndijk) along the south bank
line(1000,175,1000,1270,9,10,2.6);  // railway embankment running south from the bridge
line(60,520,1180,512,10,8,1.3);     // polder dyke with the road on top
// HQ ground, the church knoll, a little rise at the windmill
bumps.push([600,1130,180,2.5],[640,235,140,1.2],[590,905,120,1.2],[690,615,40,1]);
// drainage ditches: straight cuts across the fields, stopping short of the roads
const ditches=[];
for(const z of[600,680,830,1000])for(const [a,b] of[[90,230],[330,560],[690,900],[1030,1180]])ditches.push([[a,z],[b,z+(z%3)]]);
for(const z of[300,380,440])for(const [a,b] of[[90,260],[720,850],[1040,1180]])ditches.push([[a,z],[b,z]]);
window.MAPS.driel={"name":"Driel","allies":"UK","hedgeK":0.18,
 "rivers":[{"pts":[[-60,80],[200,72],[420,86],[640,78],[860,70],[1060,76],[1300,68]],"w":64}, // Neder-Rijn (Lower Rhine)
  {"pts":[[-40,760],[220,752],[420,768],[610,760],[800,754],[960,764],[1280,756]],"w":9}],    // Linge-style wetering (drainage canal)
 "flood":[[[360,190],[500,185],[520,230],[470,255],[380,250]]],                                         // wet uiterwaard meadow west of the ferry road
 "rails":[[[1000,175],[1000,600],[1002,1000],[1000,1280]]],
 "roads":[[[600,1280],[600,1130],[596,1000],[592,905],[606,760],[620,640],[640,520],[652,400],[646,300],[640,235],[600,160],[560,120]], // main road: Driel to the ferry
  [[600,1130],[420,1080],[300,1000],[252,880],[250,760],[262,640],[290,520],[320,420],[460,300],[640,235]],                         // west road through the orchards
  [[600,1130],[780,1080],[930,1040],[955,880],[952,760],[945,640],[930,520],[900,400],[790,290],[640,235]],                          // east road along the embankment
  [[60,912],[300,910],[592,905],[800,902],[1180,895]],                                                                                // Driel village street
  [[60,520],[290,520],[640,520],[930,516],[1180,512]]],                                                                               // dyke road
 "bridges":[[607,760,0.05],[250,758,0],[952,760,0],[1001,760,0]],
 "towns":[[592,912,135]],
 "landmarks":[[560,880,"Church"]],
 "pois":[[690,610,"Driel Windmill"],[1000,78,"Rhine Railway Bridge"],[560,118,"Driel Ferry"],[310,250,"Brickworks"],[300,700,"Honingveld Farm"],[905,640,"Polder Farm"],[820,1000,"Baarskamp Farm"],[180,420,"Dyke House"]],
 "orchards":[[430,830,130,90,0.05],[780,830,120,80,0],[400,600,120,80,0.1],[380,1050,110,70,0],[840,660,90,70,0.05],[180,620,100,80,0]],
 "points":[["Driel Church",600,880],["Polder Windmill",624,640],["Rhine Ferry",650,395]],
 "hq_us":[600,1130],
 "hq_ger":[640,235],
 "bumps":bumps,
 "ditches":ditches,
 "compounds":[[1080,1100]],
 "woods":[[140,300,40],[1130,1160,45],[120,1120,40],[1150,320,35]],
 "a_side":"us"};
})();
