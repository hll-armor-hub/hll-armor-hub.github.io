// Smolensk, September 1943 (Operation Suvorov). Compact tank take on an Eastern Front forest map: Soviets from the south out of the kolkhoz
// village, through the birch forest to the crossing over the Dnieper, up to the church village on the north bank the Germans hold.
// Our own layout and art.
window.MAPS=window.MAPS||{};
window.MAPS.smolensk={"name":"Smolensk","allies":"SOV","east":true,"hedgeK":0.12,"ruinK":0.15,
 "rivers":[{"pts":[[-40,660],[250,650],[620,640],[900,655],[1280,630]],"w":20}], // the Dnieper
 "roads":[[[600,1260],[600,1130],[590,1000],[580,880],[600,760],[620,640],[620,600],[610,480],[600,370],[620,240],[620,110],[620,-20]],
  [[380,890],[580,880],[800,900]],[[420,370],[600,370],[800,360]],[[580,880],[400,780],[300,650],[260,520],[320,400],[420,370]]],
 "bridges":[[620,640,0.0],[300,650,0.2]],
 "towns":[[580,895,110],[610,360,100]],
 "landmarks":[[680,320,"Church of the Assumption"]],
 "pois":[[900,880,"Kolkhoz Barns"],[880,560,"Dug-in Position"],[330,520,"Dug-in Position"],[1000,300,"Sawmill"]],
 "points":[["Kolkhoz",580,880],["Dnieper Crossing",620,600],["Church Village",600,370]],
 "hq_us":[600,1130],"hq_ger":[620,110],
 "bumps":[[620,330,160,6],[200,250,200,5],[1050,1000,200,4]],
 "wrecks":[[700,500,1.2],[520,760,0.4]],
 "woods":[[150,300,110],[1080,300,110],[160,1000,110],[1080,1000,100],[880,700,70],[350,700,60],[900,470,60]],
 "compounds":[],
 "a_side":"us"};
