// Stalingrad, November 1942. Compact tank take on the HLL Stalingrad layout: the Soviets hold the river side with the Volga at their backs
// (east edge), the Germans push in from the west along the main avenue: Nail Factory, the Train Station on the railway, Pavlov's House by
// the river. Shattered brick and concrete blocks on a street grid, the grain elevator, the ruined tractor factory, an onion-dome cathedral,
// the city burning on every horizon. The avenue runs straight through all three points so the tank routes stay open. Our own layout and art.
window.MAPS=window.MAPS||{};
window.MAPS.stalingrad={"name":"Stalingrad","allies":"SOV","east":true,"winter":true,"wx":"stal","hedgeK":0,"ruinK":1,"skyline":true,
 "rivers":[{"pts":[[1200,-40],[1192,400],[1205,800],[1196,1280]],"w":110}], // the Volga
 "rails":[[[600,-20],[602,400],[598,800],[600,1260]]],
 "roads":[[[1130,620],[1060,620],[860,620],[620,620],[380,620],[130,620],[-20,620]], // the main avenue, river to steppe
  [[960,180],[960,1060]],[[740,180],[740,1060]],[[500,180],[500,1060]],[[280,180],[280,1060]],
  [[150,380],[1100,380]],[[150,860],[1100,860]]],
 "bridges":[],
 "towns":[[860,620,200],[400,620,210]],
 "landmarks":[[680,470,"Grain Elevator"],[390,965,"Kazan Cathedral"]],
 "pois":[[380,290,"Tractor Factory"],[860,480,"House of the Workers"],[850,760,"L-Shaped House"],[1040,965,"Univermag Store"],[190,910,"Dug-in Position"],[180,330,"Dug-in Position"]],
 "points":[["Pavlov's House",860,620],["Train Station",620,620],["Nail Factory",380,620]],
 "hq_us":[1060,620],"hq_ger":[130,620],
 "bumps":[[240,170,170,12],[1110,250,60,3],[1110,1000,60,3],[1060,620,110,1.5]], // Mamayev Kurgan to the north-west, the bluff above the Volga
 "wrecks":[[700,560,0.3],[540,690,1.4],[930,700,2.2],[460,545,0.9],[300,700,2.6]],
 "woods":[[620,1000,28],[620,240,28]],
 "compounds":[],
 "a_side":"us"};
