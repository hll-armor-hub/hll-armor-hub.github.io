// Kursk salient, Ponyri sector, July 1943 (Operation Citadel). Compact tank take on the HLL Kursk layout: Soviets from the south out of Grushki
// village, across the open steppe of ripe wheat with its balka gullies, the anti-tank ditch and dug-in lines, up past the windmills to
// Panzer's End where the German armour is held. Ponyri station on the railway to the east, a kolkhoz to the west, burning tanks in the fields.
// Our own layout and art. allies:'SOV': the Allied side (internal team 'US') is the Red Army. east:true switches world.js to izbas and birches.
window.MAPS=window.MAPS||{};
window.MAPS.kursk={"name":"Kursk","allies":"SOV","east":true,"steppe":true,"wx":"steppe","hedgeK":0.05,"ruinK":0.1,
 "rivers":[],
 "rails":[[[950,1260],[950,800],[955,560],[950,300],[945,-20]]],
 "roads":[[[600,1260],[600,1130],[580,1000],[560,870],[600,750],[640,620],[630,500],[600,370],[610,240],[620,110],[630,-20]], // the main track north through the line
  [[380,880],[560,870],[760,885],[900,900]],          // Grushki village street
  [[640,620],[800,585],[945,560]],                     // track to Ponyri station
  [[580,1000],[420,960],[330,880],[300,720]],          // track to the kolkhoz
  [[600,370],[420,340],[260,300]]],
 "bridges":[],
 "towns":[[560,890,110]],
 "landmarks":[],
 "pois":[[300,700,"Kolkhoz Barns"],[975,560,"Ponyri Station"],[380,430,"Dug-in Position"],[860,410,"Dug-in Position"],[190,1010,"Khutor Village"],[1060,1020,"Kolkhoz Hay Stores"]],
 "points":[["Grushki",560,870],["The Windmills",640,620],["Panzer's End",600,370]],
 "hq_us":[600,1130],"hq_ger":[620,110],
 "bumps":[[300,300,260,4],[950,350,240,5],[250,900,240,3],[980,950,260,4],[640,620,120,3],[600,1130,150,2],[620,110,150,2]],
 "wadis":[{"pts":[[60,520],[240,560],[400,505],[500,540]],"w":26,"d":3},{"pts":[[780,760],[900,720],[1060,780],[1220,740]],"w":24,"d":2.8},{"pts":[[1000,180],[1100,240],[1180,330]],"w":20,"d":2.4}], // balkas
 "atditch":[[[120,782],[380,772],[555,776]],[[700,770],[900,764],[1120,776]]], // the Soviet anti-tank ditch in front of Grushki, open where the main track runs
 "ditchGaps":[[300,775],[1010,770]],
 "wrecks":[[705,425,0.6],[520,445,2.1],[770,690,1.2],[470,640,2.8],[830,520,0.3],[680,820,1.9]], // knocked-out tanks, still burning
 "orchards":[[470,960,80,50,0]],
 "woods":[[150,250,45],[1100,200,40],[200,640,35],[1120,620,40],[900,1150,40],[150,1150,35]],
 "compounds":[],
 "a_side":"us"};
