// Long Tan, Phuoc Tuy province, South Vietnam, 18 August 1966. Australian side (allies:'AUS', anzac.js) against the NVA/VC (team 'GER').
// D Company 6 RAR fought in the Long Tan rubber plantation, east of the 1 ATF base at Nui Dat, in a monsoon downpour; 3 Troop of
// 1 APC Squadron brought relief in M113s at dusk. Our own compact layout and art: 1 ATF HQ to the west (Nui Dat side), the enemy from
// the east beyond Nui Dat 2, three points in a line through the rubber. Rubber blocks (M.rubber [x,z,w,d,yaw]) are built by world.js as
// a regular grid of slim trees in straight rows with wide lanes; the floor under them is red mud. Weather: monsoon rain unless chosen.
window.MAPS=window.MAPS||{};
window.MAPS.longtan={"name":"Long Tan","era":"vn","biome":"tropical","allies":"AUS","wxDefault":"monsoon",
 "rivers":[{"pts":[[1280,1020],[1080,1060],[900,1130],[760,1280]],"w":10}],
 "flood":[[[180,980],[330,960],[350,1080],[200,1110]]],
 "roads":[
  [[-40,700],[120,690],[260,676],[380,660],[520,640],[640,620],[780,610],[900,600],[1040,590],[1160,580],[1320,572]],
  [[640,620],[630,760],[612,900],[600,1050],[590,1280]],
  [[380,660],[360,520],[330,360],[300,180],[280,-40]],
  [[900,600],[930,450],[960,300],[990,-40]]],
 "bridges":[],
 "towns":[[605,955,85]],
 "landmarks":[],
 "pois":[[600,975,"Long Tan (abandoned)"],[120,720,"1 ATF HQ · Nui Dat"],[900,560,"Nui Dat 2"],[520,700,"11 Platoon position"],
  [700,560,"D Company stand"],[1100,640,"Enemy approach"],[300,1030,"Paddy"]],
 "points":[["Plantation Edge",380,660],["Long Tan Rubber",640,620],["Nui Dat 2",900,600]],
 "hq_us":[120,690],"hq_ger":[1160,580],
 "bumps":[[900,600,150,14],[1100,520,180,6],[120,690,200,3],[600,980,160,-2],[300,300,220,5],[1000,1150,200,4]],
 "compounds":[],
 "woods":[[1060,380,110],[1080,800,110],[1200,300,80],[240,330,90],[170,1000,80],[880,1080,90],[1220,1000,70],[60,420,70],[760,1180,70],[430,1180,70],[960,180,90]],
 "airstrips":[],
 "trenches":[[[860,575],[885,560],[915,562],[935,585],[925,618],[895,632]],[[95,665],[140,660],[150,712],[100,720]]],
 "clearings":[[120,690,90],[380,660,34],[640,620,30],[900,600,40],[1160,580,80],[605,955,70]],
 "grass":[[250,820,50],[1000,700,40],[480,880,45],[800,420,40],[200,520,45]],
 "palms":[[605,955,110,16],[320,1040,70,8]],
 "plantations":[],
 "rubber":[[610,630,460,340,0.06]],
 "a_side":"us"};
