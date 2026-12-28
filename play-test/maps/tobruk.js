// Tobruk, Libya, November 1941 (the siege, and the garrison's break-out during Operation Crusader). Compact tank take: the British garrison
// holds the whitewashed harbour town on the Mediterranean (north edge), the Via Balbia coast road and the escarpment; the Afrika Korps
// comes from the south, through the fortress perimeter with its anti-tank ditch and the concrete 'R' posts, up the El Adem road to
// King's Cross. Names and order follow the real fortress; our own layout and art. Field notes for the desert biome: see maps/elalamein.js.
window.MAPS=window.MAPS||{};
(function(){
const bumps=[];
const line=(x0,z0,x1,z1,step,r,h)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/step));for(let i=0;i<=n;i++)bumps.push([+(x0+(x1-x0)*i/n).toFixed(1),+(z0+(z1-z0)*i/n).toFixed(1),r,h])};
line(-40,600,1280,585,20,44,1.15);  // the escarpment south of the town
line(80,980,1180,990,22,60,0.5);    // the low rise the perimeter was dug along
bumps.push([640,880,520,2.6],        // the plateau above the escarpment
 [630,265,150,0.8],[664,1150,170,1.5],[200,1000,90,3.2],[1100,760,140,2.4],[150,420,120,1.6],[420,820,110,1.4],[860,820,110,1.6]);
window.MAPS.tobruk={"name":"Tobruk","allies":"UK","biome":"desert","whitewash":true,
 "rivers":[{"pts":[[-80,40],[250,35],[430,70],[540,120],[700,125],[820,95],[960,45],[1320,40]],"w":130,"sea":true}], // the Mediterranean and the harbour
 "roads":[[[-40,300],[220,290],[430,300],[630,320],[840,300],[1040,270],[1280,262]],                   // Via Balbia
  [[630,265],[628,320],[622,420],[630,560],[640,700],[652,850],[660,985],[664,1150]],                    // El Adem road, town to the perimeter
  [[640,700],[850,690],[1060,650],[1280,620]],                                                           // Bardia road
  [[640,700],[430,720],[220,760],[-40,800]],                                                             // Derna road
  [[470,420],[622,420],[790,430]],[[530,320],[540,520]],[[730,310],[740,510]],                           // town streets
  [[120,960],[400,940],[660,985],[900,950],[1150,960]],                                                   // perimeter road behind the posts
  [[430,300],[500,215],[640,205],[780,210],[840,300]]],                                                   // harbour road along the quay
 "towns":[[630,410,130]],
 "landmarks":[[548,478,"Mosque"]],
 "pois":[[640,200,"Harbour"],[360,520,"Fort Pilastrino"],[900,540,"Fort Solaro"],[380,985,"Post R5"],[900,975,"Post R9"],
  [930,820,"Tank Graveyard"],[250,380,"Derna Road Checkpoint"],[800,600,"Escarpment Dugouts"]],
 "points":[["Tobruk Town",622,430],["King's Cross",640,700],["Perimeter Post R7",660,975]],
 "hq_us":[630,265],"start_us":[830,330],
 "hq_ger":[664,1150],
 "bumps":bumps,
 "compounds":[],
 "woods":[],
 "wadis":[{"pts":[[180,1240],[200,1000],[230,800],[270,600],[300,420],[330,220],[350,110]],"w":24,"d":3},   // Wadi Sehel side
  {"pts":[[1110,1240],[1070,950],[1010,700],[1000,480],[1030,250],[1050,90]],"w":26,"d":3.2}],               // Wadi Auda side
 "atditch":[[[-40,1040],[200,1030],[420,1045],[600,1040],[760,1048],[980,1035],[1280,1045]]],
 "ditchGaps":[[300,1037],[880,1040],[120,1033],[1150,1042]],
 "wire":[[[-40,1018],[200,1008],[420,1022],[600,1018],[760,1026],[980,1013],[1280,1023]]],
 "sangars":[[560,600],[720,612],[600,645],[700,750],[580,748],[610,920],[720,930]],
 "outcrops":[[150,560,35],[1150,560,35],[420,840,30],[860,820,28],[1150,1180,40],[130,1160,35]],
 "gravel":[[640,760,110],[300,700,90],[980,720,90],[640,1000,100],[200,880,80],[1100,900,90]],
 "scrub":[[300,900,120],[950,900,120],[150,450,90],[1100,450,90],[480,640,70]],
 "wrecks":[[560,800,0.4],[780,620,2.0],[480,1000,1.0],[820,900,2.6]],
 "palms":[[630,410,140,26],[560,240,70,8]],
 "a_side":"us"};
})();
