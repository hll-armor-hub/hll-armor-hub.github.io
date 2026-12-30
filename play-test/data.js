// Vehicle data. Numbers marked HUB come from hll-armor-hub.com Tank Database (U20), read Dec 27 2026.
// Anything marked PH is a placeholder: not shown on the hub's public pages yet.
// pen: for each face [front,left,right,rear], which attacker classes can penetrate: R=Recon L=Light M=Medium H=Heavy.
// res: plate resistance % per face [front,left,right,rear] (HUB).
// wp: white phosphorus main-gun rounds, only where the gun really had one (Dec 28 2026 check, Wikipedia gun pages + TM 9-1900):
//  US 75 mm M2-M6 (M4, Jumbo 75): M64 WP smoke shell. British 75 mm QF (Cromwell, Churchill VII) fired the same US 75 mm rounds, M64 included.
//  US 105 mm M4 howitzer (M4A3 105): M60 WP. M48's 90 mm M41: M313 WP-T. NOT the 76 mm M1 (its smoke was M88 HC, no WP), 37 mm, 2-/6-/17-pdr,
//  25-pdr (smoke was base-ejection HC), German guns (Nebelgranate used oleum/FS mixes, not WP) or the T-54's D-10T. Shell counts are PH.
window.CLASSES=['Recon','Light','Medium','Heavy','SPA'];
// trav = turret degrees per second, elev = gun [lowest, highest, degrees per second], heShells: all from the Armor Hub (hll-armor-hub.com data/tanks-wwii.json)
window.VEH={
 m4:{era:'ww2',name:'M4 Sherman',team:'US',cls:'Medium',gun:'75mm M3',wp:{shells:6,name:'M64 WP'},speed:29,reload:6,ap:690,apShells:45,heShells:45,hp:{hull:860,turret:750,engine:500,track:670},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:619,cal:75,
  dim:{L:5.9,W:2.62,H:1.85,tw:0.5},tur:{w:1.75,l:2.0,h:0.85,z:0.35,cast:1},gunL:2.7,col:0x59603a,trav:14,elev:[-10,25,5],sight:'M70'},
 j75:{era:'ww2',name:'Sherman 75 Jumbo',team:'US',cls:'Heavy',gun:'75mm M3',wp:{shells:6,name:'M64 WP'},speed:20,reload:6,ap:710,apShells:25,heShells:65,hp:{hull:1230,turret:1020,engine:600,track:910},
  res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:619,cal:75,
  dim:{L:6.2,W:2.95,H:1.9,tw:0.55},tur:{w:1.95,l:2.15,h:0.95,z:0.35,cast:1},gunL:2.7,col:0x575d38,trav:12,elev:[-10,25,6],sight:'M70'},
 j76:{era:'ww2',name:'Sherman 76 Jumbo',team:'US',cls:'Heavy',gun:'76mm M1A1',speed:20,reload:8,ap:800,apShells:55,heShells:30,hp:{hull:1260,turret:1070,engine:600,track:910},
  res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:792,cal:76,brake:1,
  dim:{L:6.2,W:2.95,H:1.9,tw:0.55},tur:{w:1.95,l:2.15,h:0.95,z:0.35,cast:1},gunL:4.1,col:0x575d38,trav:10,elev:[-8,23,5],sight:'M71'},
 m5:{era:'ww2',name:'M5A1 Stuart',team:'US',cls:'Light',gun:'37mm M6',speed:34,reload:4,ap:425,apShells:50,heShells:50,hp:{hull:580,turret:510,engine:270,track:460},
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:884,cal:37,
  dim:{L:4.85,W:2.3,H:1.55,tw:0.42},tur:{w:1.4,l:1.6,h:0.7,z:0.2},gunL:2.0,col:0x5b6139,trav:14,elev:[-12,20,6],sight:'M70'},
 grey:{era:'ww2',name:'Greyhound',team:'US',cls:'Recon',gun:'37mm M6',speed:40,reload:4,ap:220,apShells:26,heShells:26,hp:{hull:370,turret:330,engine:180,track:190},
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:884,cal:37,wheels:6,
  dim:{L:5.0,W:2.55,H:1.45,tw:0.4},tur:{w:1.5,l:1.55,h:0.6,z:0.0,open:1},gunL:1.9,col:0x5e6340,trav:16,elev:[-5.5,20,8],sight:'M70'},
 m105:{era:'ww2',name:'Sherman M4A3 105',team:'US',cls:'SPA',gun:'105mm M4',wp:{shells:10,name:'M60 WP'},speed:24,reload:10,ap:1025,apShells:20,heShells:50,range:600,hp:{hull:900,turret:790,engine:520,track:710},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:472,cal:105,spaTable:'US',
  dim:{L:5.9,W:2.62,H:1.85,tw:0.5},tur:{w:1.8,l:2.05,h:0.88,z:0.35,cast:1},gunL:2.4,col:0x59603a,trav:7,elev:[-5,30,1],sight:'M70'},
 pz4:{era:'ww2',name:'Panzer IV',team:'GER',cls:'Medium',gun:'75mm KwK 40',speed:27,reload:6,ap:730,apShells:45,heShells:35,hp:{hull:840,turret:770,engine:490,track:660},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:790,cal:75,brake:2,
  dim:{L:5.9,W:2.88,H:1.7,tw:0.45},tur:{w:1.85,l:2.3,h:0.8,z:0.15,skirts:1},gunL:3.7,col:0xb19a5e,camo:1,trav:10,elev:[-8,20,5],sight:'TZF'},
 panther:{era:'ww2',name:'Panther',team:'GER',cls:'Heavy',gun:'75mm KwK 42',speed:26,reload:8,ap:820,apShells:45,heShells:30,hp:{hull:980,turret:900,engine:550,track:780},
  res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:935,cal:75,brake:2,
  dim:{L:6.9,W:3.27,H:1.95,tw:0.66},tur:{w:2.0,l:2.6,h:0.95,z:0.3},gunL:5.2,col:0xb39b5d,camo:1,trav:10,elev:[-8,18,5],sight:'TZF'},
 tiger:{era:'ww2',name:'Tiger I',team:'GER',cls:'Heavy',gun:'88mm KwK 36',speed:23,reload:8,ap:850,apShells:55,heShells:35,hp:{hull:1220,turret:1070,engine:620,track:950},
  res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:773,cal:88,brake:2,
  dim:{L:6.3,W:3.55,H:1.95,tw:0.72},tur:{w:2.3,l:2.6,h:0.95,z:0.1},gunL:4.9,col:0xae975a,trav:7,elev:[-8,15,4.5],sight:'TZF'},
 luchs:{era:'ww2',name:'Luchs',team:'GER',cls:'Light',gun:'20mm KwK 30',speed:37,reload:8,ap:110,apPH:1,mag:10,rof:4,apShells:300,heShells:20,hp:{hull:570,turret:500,engine:270,track:440},
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:780,cal:20,
  dim:{L:4.6,W:2.48,H:1.55,tw:0.4},tur:{w:1.55,l:1.75,h:0.7,z:0.1},gunL:1.7,col:0xb39c60,trav:22,elev:[-9,18,8],sight:'TZF'},
 puma:{era:'ww2',name:'Puma',team:'GER',cls:'Recon',gun:'50mm KwK 39',speed:40,reload:4,ap:260,apShells:26,heShells:26,hp:{hull:370,turret:330,engine:180,track:190},
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:835,cal:50,wheels:8,
  dim:{L:6.0,W:2.4,H:1.45,tw:0.4},tur:{w:1.45,l:1.6,h:0.6,z:-0.2},gunL:2.4,col:0xb09a60,camo:1,trav:12,elev:[-5.5,20,8],sight:'TZF'},
 brumm:{era:'ww2',name:'Sturmpanzer IV Brummbar',team:'GER',cls:'SPA',gun:'150mm StuH 43',speed:24,reload:11,ap:1025,apShells:20,heShells:50,range:500,hp:{hull:910,turret:830,engine:530,track:710},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:240,cal:150,spaTable:'GER',casemate:1,
  dim:{L:5.9,W:2.88,H:1.7,tw:0.45},tur:{w:2.6,l:3.0,h:1.1,z:0.55},gunL:0.9,col:0xb59f62,trav:8,elev:[-5,30,1],sight:'TZF'},
 pz3n:{era:'ww2',name:'Panzer III Ausf.N',team:'GER',cls:'SPA',gun:'75mm KwK 37 L/24',speed:24,reload:7,ap:690,apShells:20,heShells:50,range:500,hp:{hull:910,turret:830,engine:530,track:710},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:450,cal:75,spaTable:'GER',
  dim:{L:5.5,W:2.9,H:1.6,tw:0.42},tur:{w:1.75,l:2.1,h:0.8,z:0.15},gunL:1.3,col:0xb19b5f,trav:9,elev:[-5,30,1],sight:'TZF'},
 // ---- British (Driel). team 'US' internally, nat:'UK'. HUB numbers as given by the owner, Dec 28 2026; dims/mv/trav are real-ish PH. ----
 cromwell:{era:'ww2',nat:'UK',name:'Cromwell',team:'US',cls:'Medium',gun:'75mm QF Mk V',wp:{shells:5,name:'M64 WP'},speed:30,reload:6,crew:3,ap:710,apShells:40,heShells:35,hp:{hull:850,turret:740,engine:500,track:670}, // HUB
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:615,cal:75, // HUB res/pen; mv real (QF 75mm APCBC ~615 m/s)
  dim:{L:6.35,W:2.9,H:1.8,tw:0.4},tur:{w:1.85,l:1.95,h:0.85,z:0.1},gunL:2.7,col:0x4f5236,trav:14,elev:[-12,20,6],sight:'M70'},
 firefly:{era:'ww2',nat:'UK',name:'Sherman Firefly',team:'US',cls:'Heavy',gun:'76.2mm QF 17-pounder',speed:22,reload:6,crew:3,ap:920,apShells:40,heShells:25,hp:{hull:900,turret:830,engine:510,track:710}, // HUB (reload 6: owner's correction)
  res:[32,16,16,8],pen:['MH','LMH','LMH','RLMH'],mv:880,cal:76,brake:1,
  dim:{L:5.9,W:2.62,H:1.85,tw:0.5},tur:{w:1.75,l:2.0,h:0.85,z:0.35,cast:1},gunL:4.2,col:0x50543a,trav:12,elev:[-5,20,6],sight:'M70',cshade:1}, // cshade: the 17-pounder's countershaded barrel (models.js / custom.js)
 churchill7:{era:'ww2',nat:'UK',name:'Churchill Mk.VII',team:'US',cls:'Heavy',gun:'75mm QF Mk V',wp:{shells:5,name:'M64 WP'},speed:18,reload:8,crew:3,ap:830,apShells:35,heShells:50,hp:{hull:1230,turret:1080,engine:660,track:1010}, // HUB
  res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:615,cal:75,turnK:0.72, // HUB res/pen; turnK: slow to turn (PH)
  dim:{L:7.4,W:3.3,H:1.95,tw:0.6},tur:{w:1.95,l:2.0,h:0.9,z:0.55},gunL:2.7,col:0x4d5034,trav:9,elev:[-6,20,5],sight:'M70'},
 daimler:{era:'ww2',nat:'UK',name:'Daimler',team:'US',cls:'Recon',gun:'40mm QF 2-pounder',speed:37,reload:4,crew:3,ap:220,apShells:20,heShells:40,hp:{hull:360,turret:320,engine:170,track:190}, // HUB
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:790,cal:40,wheels:4, // HUB res/pen
  dim:{L:4.0,W:2.45,H:1.4,tw:0.4},tur:{w:1.35,l:1.45,h:0.55,z:-0.1},gunL:2.0,col:0x535539,trav:17,elev:[-5.5,20,8],sight:'M70'},
 // ---- British, the rest of the hub's UK line-up. HUB numbers as given by the owner, Dec 28 2026; dims/mv/trav are real-ish PH. ----
 honey:{era:'ww2',nat:'UK',name:"M3 Stuart 'Honey'",team:'US',cls:'Light',gun:'37mm M6',speed:36,reload:4,crew:3,ap:425,apShells:50,heShells:50,hp:{hull:580,turret:510,engine:270,track:460}, // HUB
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:884,cal:37, // HUB res/pen
  dim:{L:4.53,W:2.24,H:1.75,tw:0.4},tur:{w:1.35,l:1.5,h:0.72,z:0.05},gunL:2.0,col:0x55583a,trav:14,elev:[-12,20,6],sight:'M70'},
 tetrarch:{era:'ww2',nat:'UK',name:'Tetrarch',team:'US',cls:'Light',gun:'40mm QF 2-pounder',speed:39,reload:4,crew:3,ap:380,apShells:40,heShells:40,hp:{hull:550,turret:480,engine:260,track:430}, // HUB
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:792,cal:40, // HUB res/pen
  dim:{L:4.11,W:2.31,H:1.45,tw:0.34},tur:{w:1.4,l:1.55,h:0.62,z:0.15},gunL:2.0,col:0x535539,trav:10,elev:[-10,25,5.5],sight:'M70'},
 crusader:{era:'ww2',nat:'UK',name:'Crusader Mk.III',team:'US',cls:'Medium',gun:'57mm QF 6-pounder',speed:27,reload:6,crew:3,ap:690,apShells:35,heShells:45,hp:{hull:820,turret:720,engine:490,track:640}, // HUB
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:853,cal:57, // HUB res/pen; mv real (6-pdr APCBC ~850 m/s)
  dim:{L:5.97,W:2.77,H:1.6,tw:0.38},tur:{w:1.7,l:1.75,h:0.68,z:0.35},gunL:2.6,col:0x505337,trav:18,elev:[-12,30,6.5],sight:'M70'},
 churchill3:{era:'ww2',nat:'UK',name:'Churchill Mk.III',team:'US',cls:'Heavy',gun:'57mm QF 6-pounder',speed:20,reload:8,crew:3,ap:790,apShells:30,heShells:50,hp:{hull:1250,turret:1080,engine:640,track:1000}, // HUB
  res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:853,cal:57,turnK:0.72, // HUB res/pen; turnK: slow to turn like the Mk.VII (PH)
  dim:{L:7.4,W:3.3,H:1.95,tw:0.6},tur:{w:1.85,l:1.9,h:0.86,z:0.55},gunL:2.6,col:0x4d5034,trav:12,elev:[-6,20,5],sight:'M70'},
 avre:{era:'ww2',nat:'UK',name:'Churchill AVRE',team:'US',cls:'SPA',gun:'290mm Petard mortar',speed:20,reload:16,crew:3,ap:1300,apShells:20,heShells:50,range:250,hp:{hull:1230,turret:1080,engine:630,track:960}, // HUB
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],cal:290,turnK:0.72, // HUB res/pen
  mv:50,lob:1,demo:1, // PH: lobbed demolition charge; 50 m/s reaches ~250 m at 45 deg. lob: gun elevates to 45 deg; demo: bursts like HE on anything it hits
  dim:{L:7.4,W:3.3,H:1.95,tw:0.6},tur:{w:1.85,l:1.9,h:0.86,z:0.55},gunL:1.05,col:0x4d5034,trav:7,elev:[-5,20,1],sight:'M70'},
 bishop:{era:'ww2',nat:'UK',name:'Bishop SP 25pdr',team:'US',cls:'SPA',gun:'25-pounder 87.6mm',speed:21,reload:10,crew:3,ap:1025,apShells:20,heShells:50,range:800,hp:{hull:880,turret:850,engine:500,track:710}, // HUB
  res:[16,8,8,8],pen:['MH','MH','MH','RLMH'],mv:470,cal:88,spaTable:'UK',casemate:1, // HUB res/pen; mv real-ish (25-pdr, charge 3)
  dim:{L:5.64,W:2.77,H:1.6,tw:0.36},tur:{w:2.0,l:2.05,h:1.3,z:-0.05},gunL:1.9,col:0x50533a,trav:4,elev:[-5,15,1],sight:'M70'},
 // ---- Soviet (Kursk, Stalingrad, Kharkov). team 'US' internally, nat:'SOV' (maps with allies:'SOV'). HUB numbers as given by the owner,
 // Dec 28 2026 (speed, crew, reload, AP, shells, HP, res, pen); dims/mv/trav are real-ish PH. No WP: Soviet tank guns had none.
 t34:{era:'ww2',nat:'SOV',name:'T-34',team:'US',cls:'Medium',gun:'76.2mm F-34',speed:31,reload:6,crew:3,ap:710,apShells:40,heShells:45,hp:{hull:830,turret:780,engine:490,track:650}, // HUB
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:662,cal:76, // HUB res/pen; mv real (BR-350A ~662 m/s)
  dim:{L:5.92,W:3.0,H:1.75,tw:0.5},tur:{w:2.0,l:2.05,h:0.72,z:0.85},gunL:3.0,col:0x4a5233,trav:15,elev:[-5,29,6],sight:'TSH'},
 is1:{era:'ww2',nat:'SOV',name:'IS-1',team:'US',cls:'Heavy',gun:'85mm D-5T',speed:21,reload:8,crew:3,ap:830,apShells:40,heShells:45,hp:{hull:1250,turret:1080,engine:630,track:960}, // HUB
  res:[32,16,16,8],pen:['H','MH','MH','RLMH'],mv:792,cal:85, // HUB res/pen; mv real (BR-365 ~792 m/s)
  dim:{L:6.77,W:3.07,H:1.9,tw:0.65},tur:{w:2.15,l:2.45,h:0.85,z:0.25,cast:1},gunL:4.1,col:0x4a5233,trav:8,elev:[-4,22,4.5],sight:'TSH'},
 t70:{era:'ww2',nat:'SOV',name:'T-70',team:'US',cls:'Light',gun:'45mm 20-K',speed:32,reload:4,crew:3,ap:420,apShells:45,heShells:45,hp:{hull:560,turret:490,engine:260,track:440}, // HUB
  res:[8,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:760,cal:45, // HUB res/pen: the front only M/H (not reduced like other lights); mv real (BR-240 ~760 m/s)
  dim:{L:4.29,W:2.32,H:1.5,tw:0.3},tur:{w:1.3,l:1.6,h:0.62,z:0.15,x:-0.22},gunL:2.0,col:0x4a5233,trav:12,elev:[-6,20,5],sight:'TSH'}, // tur.x: turret offset to the left
 ba10:{era:'ww2',nat:'SOV',name:'BA-10',team:'US',cls:'Recon',gun:'45mm 20-K',speed:35,reload:4,crew:3,ap:240,apShells:26,heShells:26,hp:{hull:380,turret:340,engine:180,track:200}, // HUB
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:760,cal:45,wheels:6, // HUB res/pen
  dim:{L:4.65,W:2.07,H:1.85,tw:0.3},tur:{w:1.3,l:1.45,h:0.6,z:-0.45},gunL:1.9,col:0x4a5233,trav:14,elev:[-5.5,20,8],sight:'TSH'},
 kv2:{era:'ww2',nat:'SOV',name:'KV-2',team:'US',cls:'SPA',gun:'152mm M-10T',speed:23,reload:12,crew:3,ap:1025,apShells:20,heShells:50,range:600,hp:{hull:890,turret:830,engine:520,track:700}, // HUB
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:436,cal:152,spaTable:'SOV',turnK:0.75, // HUB res/pen; mv real-ish (OF-530 ~436 m/s); turnK PH
  dim:{L:6.79,W:3.32,H:1.95,tw:0.7},tur:{w:2.45,l:2.75,h:1.6,z:0.1},gunL:2.3,col:0x4a5233,trav:6,elev:[-5,30,1],sight:'TSH'},
 // ---- HLL Vietnam (era 'vn'; team 'GER' = the NVA side). HUB: Armor Hub, HLL Vietnam tank pages, read Dec 27 2026. ----
 // pct:1 = the hub's percent damage model: hp is percent of health (100 = full), ap is the AP base damage in % of hull
 // health, res is the hub's hull damage reduction % per face [front,left,right,rear]. See PH.vn and the 'vn' branch in units.js.
 // engine:100 is a PH placeholder (the hub lists no engine zone for Vietnam; it only feeds engine fires).
 m48:{era:'vn',name:'M48 Patton',team:'US',cls:'Medium',gun:'90mm M41',wp:{shells:8,name:'M313 WP-T'},speed:28,reload:8,crew:3,ap:75,apShells:40,heShells:40,pct:1, // HUB
  hp:{hull:100,turret:100,engine:100,track:100},res:[60,33.3,33.3,0],pen:['RLMH','RLMH','RLMH','RLMH'], // HUB: pens on every face
  mv:823,cal:90,brake:1, // real: M82 APC ~823 m/s, T-shaped blast deflector
  dim:{L:6.82,W:3.63,H:1.85,tw:0.71},tur:{w:2.55,l:3.05,h:0.86,z:-0.05,cast:1},gunL:4.4,col:0x4b4f31,trav:22,sight:'M105', // real dims; trav PH
  fireK:0.11}, // PH: fire drains scaled to the 100-point health (about as long to burn down as a WWII medium)
 t54:{era:'vn',name:'T-54',team:'GER',cls:'Medium',gun:'100mm D-10T',speed:28,reload:8,crew:3,ap:75,apShells:40,heShells:40,pct:1, // HUB
  hp:{hull:100,turret:100,engine:100,track:100},res:[60,33.3,33.3,0],pen:['RLMH','RLMH','RLMH','RLMH'], // HUB
  mv:895,cal:100,evac:1, // real: BR-412 ~895 m/s; bore evacuator near the muzzle (T-54B style)
  dim:{L:6.04,W:3.27,H:1.55,tw:0.58},tur:{w:2.25,l:2.35,h:0.82,z:0.75,dome:1},gunL:5.3,col:0x56603c,trav:18,sight:'TSH',
  fireK:0.11},
 // ---- Vietnam light armour (Dec 28). Not on the Armor Hub's HLL Vietnam list, so these are our own numbers in the same
 // percent model, set between infantry and tanks (Kevin, 12-28); dimensions and weapons are the real vehicles'.
 // take: what it does to this vehicle, % of health: he = HE from a tank gun, rocket / hmg (per 12.7 mm round) = [front, side, rear]. hmg:n = its own gun is a heavy MG, n x 12.7 mm.
 // pt76 is a player-selectable NVA light tank; the APCs (apc:1) are
 // bot-only troop carriers run by A.updateAPC in units.js. dmgK scales the percent damage this vehicle's gun deals to the VN tanks.
 // PT-76: amphibious light tank with the 76.2 mm D-56T. Historically PT-76s of the NVA 202nd Armored Regiment fought US M48A3s
 // at Ben Het on 3 March 1969 (the only US-NVA tank-vs-tank battle of the war): two PT-76s and a BTR-50 were knocked out.
 pt76:{era:'vn',name:'PT-76',team:'GER',cls:'Light',gun:'76mm D-56T',speed:34,reload:6,crew:3,ap:100,apShells:40,heShells:40,pct:1, // own numbers (not on the hub)
  hp:{hull:100,turret:100,engine:100,track:100},res:[45,25,25,0],pen:['RLMH','RLMH','RLMH','RLMH'], // two tank shells from the front or side, one from the rear
  mv:655,cal:76,take:{he:50,rocket:[35,50,50],hmg:[0,0.5,0.8]},dmgK:0.5, // real: BR-350 ~655 m/s; dmgK: half a tank gun, 7 hits on a tank's front, 4 on the side, 3 from the rear
  dim:{L:6.91,W:3.15,H:1.6,tw:0.36},tur:{w:1.9,l:2.05,h:0.72,z:1.05},gunL:3.3,col:0x56603c,trav:20,sight:'TSH',fireK:0.3}, // real dims
 // M113: aluminium box, .50 cal M2 on the commander's hatch; ACAV adds two side M60s with gun shields and a shield on the .50.
 m113:{era:'vn',name:'M113 APC',team:'US',cls:'Recon',apc:1,gun:'.50 cal M2',speed:38,reload:1,crew:2,ap:100,apShells:0,heShells:0,pct:1, // own numbers (not on the hub)
  hp:{hull:100,turret:100,engine:100,track:100},res:[35,0,0,0],pen:['RLMH','RLMH','RLMH','RLMH'],mv:890,cal:12.7,mgSpread:3,mgRof:0.09,take:{he:100,rocket:[50,60,60],hmg:[0,1,1.4]},hmg:1,troops:[5,6],
  dim:{L:4.86,W:2.69,H:2.05,tw:0.38},tur:{w:0.8,l:0.8,h:0.45,z:0.35,x:0.35},gunL:1.15,col:0x4b4f31,trav:60,sight:'M105',fireK:0.35},
 acav:{era:'vn',name:'M113 ACAV',team:'US',cls:'Recon',apc:1,acav:1,sideMG:1,gun:'.50 cal M2 + 2x M60',speed:36,reload:1,crew:4,ap:100,apShells:0,heShells:0,pct:1, // own numbers (not on the hub)
  hp:{hull:100,turret:100,engine:100,track:100},res:[35,0,0,0],pen:['RLMH','RLMH','RLMH','RLMH'],mv:890,cal:12.7,mgSpread:3,mgRof:0.09,take:{he:100,rocket:[50,60,60],hmg:[0,1,1.4]},hmg:1,troops:[5,5],
  dim:{L:4.86,W:2.69,H:2.05,tw:0.38},tur:{w:0.8,l:0.8,h:0.45,z:0.35,x:0.35},gunL:1.15,col:0x4b4f31,trav:60,sight:'M105',fireK:0.35},
 // BTR-50P: tracked amphibious carrier on the PT-76 chassis, boat-like bow, open-topped troop bay, pintle machine gun.
 btr50:{era:'vn',name:'BTR-50',team:'GER',cls:'Recon',apc:1,gun:'12.7mm DShK',speed:34,reload:1,crew:2,ap:100,apShells:0,heShells:0,pct:1, // own numbers (not on the hub)
  hp:{hull:100,turret:100,engine:100,track:100},res:[35,0,0,0],pen:['RLMH','RLMH','RLMH','RLMH'],mv:840,cal:12.7,mgSpread:3,mgRof:0.1,take:{he:100,rocket:[50,60,60],hmg:[0,1,1.4]},hmg:1,troops:[5,6],
  dim:{L:7.08,W:3.14,H:1.95,tw:0.36},tur:{w:0.6,l:0.6,h:0.4,z:1.6},gunL:1.1,col:0x56603c,trav:60,sight:'TSH',fireK:0.35},
 // BTR-60PB: eight-wheeled boat hull with the BPU-1 turret (14.5 mm KPVT heavy MG + 7.62 mm PKT).
 btr60:{era:'vn',name:'BTR-60',team:'GER',cls:'Recon',apc:1,wheels:8,gun:'14.5mm KPVT',speed:40,reload:1,crew:3,ap:100,apShells:0,heShells:0,pct:1, // own numbers (not on the hub)
  hp:{hull:100,turret:100,engine:100,track:100},res:[25,0,0,0],pen:['RLMH','RLMH','RLMH','RLMH'],mv:990,cal:14.5,mgSpread:3,mgRof:0.11,take:{he:100,rocket:[50,60,60],hmg:[0.4,1.4,1.4]},hmg:1.6,troops:[5,6],
  dim:{L:7.56,W:2.83,H:2.05,tw:0.3},tur:{w:1.0,l:1.1,h:0.55,z:1.3},gunL:1.9,col:0x56603c,trav:60,sight:'TSH',fireK:0.35},
 // ---- Australian (ANZAC) side, Vietnam era (Dec 28). team 'US' internally, nat:'AUS'; used on maps with allies:'AUS' (A.allies).
 // Not on the Armor Hub. Owner asked for "the same stats" as the M48 Patton, so the Centurion copies the m48. History note: 1st Armoured Regiment's Centurions reached Vietnam in Feb 1968 and the M113A1 FSV came even later, so
 // neither was at Long Tan (1966); they are here as the Australian armour of the war, the way the owner asked.
 // Centurion Mk 5/1 (Aust): Mk 5 with the extra glacis plate (the "/1"), 20-pounder 84 mm, Australian long-range fuel drum on the back.
 centurion:{era:'vn',nat:'AUS',name:'Centurion Mk 5/1',team:'US',cls:'Medium',gun:'84mm 20-pounder',speed:28,reload:8,crew:3,ap:75,apShells:40,heShells:40,pct:1, // Kevin, 12-28: mirrors the M48 and T-54 (speed, reload, shells, damage)
  hp:{hull:100,turret:100,engine:100,track:100},res:[60,33.3,33.3,0],pen:['RLMH','RLMH','RLMH','RLMH'], // same as m48 / t54
  mv:1020,cal:84,evac:1, // real: 20-pdr APCBC ~1020 m/s; fume extractor mid-barrel
  dim:{L:7.6,W:3.39,H:1.95,tw:0.61},tur:{w:2.6,l:2.9,h:0.8,z:0.0},gunL:4.6,col:0x4d5134,trav:20,sight:'M105', // real-ish dims; trav between the M48 (22) and T-54 (18)
  fireK:0.11},
 // M113A1 Fire Support Vehicle (Aust): M113A1 hull with the Saladin armoured car's turret and its 76 mm L5A1 gun. Light cannon like the
 // PT-76's: dmgK scales its percent damage down against the VN tanks.
 fsv:{era:'vn',nat:'AUS',name:'M113A1 FSV',team:'US',cls:'Light',gun:'76mm L5A1',speed:36,reload:6,crew:3,ap:100,apShells:20,heShells:40,pct:1, // own numbers (not on the hub)
  hp:{hull:100,turret:100,engine:100,track:100},res:[40,20,20,0],pen:['RLMH','RLMH','RLMH','RLMH'], // like the PT-76, slightly thinner
  mv:533,cal:76,take:{he:50,rocket:[35,50,50],hmg:[0,0.5,0.8]},dmgK:0.5, // real: L5A1 HESH ~533 m/s; dmgK: same punch as the PT-76, slower shell
  dim:{L:4.86,W:2.69,H:2.05,tw:0.38},tur:{w:1.75,l:1.85,h:0.62,z:-0.35},gunL:1.9,col:0x4d5134,trav:20,sight:'M105',fireK:0.35}
};
// Iwo Jima (maps with axis:'JPN'). None of these are on the Armor Hub: every number is our own choice (see build/iwo-jima/NOTES.md),
// set so that a match is fair; the sizes, guns, crews and shell speeds are real. pac: only offered on axis:'JPN' maps.
Object.assign(window.VEH,{
 m4a3:{era:'ww2',pac:1,name:'M4A3 Sherman',team:'US',cls:'Medium',gun:'75mm M3',wp:{shells:6,name:'M64 WP'},speed:29,reload:6,ap:690,apShells:45,heShells:45,hp:{hull:860,turret:750,engine:500,track:670},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:619,cal:75,
  dim:{L:5.9,W:2.62,H:1.85,tw:0.5},tur:{w:1.75,l:2.0,h:0.85,z:0.35,cast:1},gunL:2.7,col:0x59603a,trav:14,elev:[-10,25,5],sight:'M70'},
 m4fl:{era:'ww2',pac:1,name:'M4A3 Flame Sherman',team:'US',cls:'Medium',gun:'CB-H1 flamethrower',flame:1,range:88,speed:29,reload:6,ap:10,mag:150,rof:15,apShells:0,heShells:600,hp:{hull:860,turret:750,engine:500,track:670},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:62,cal:75,
  dim:{L:5.9,W:2.62,H:1.85,tw:0.5},tur:{w:1.75,l:2.0,h:0.85,z:0.35,cast:1},gunL:1.9,col:0x59603a,trav:14,elev:[-10,25,5],sight:'M70'},
 shinhoto:{era:'ww2',nat:'JPN',name:'Shinhoto Chi-Ha',team:'GER',cls:'Medium',gun:'47mm Type 1',speed:30,reload:5,ap:560,apShells:52,heShells:52,hp:{hull:800,turret:700,engine:460,track:640},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:810,cal:47,
  dim:{L:5.5,W:2.33,H:1.75,tw:0.33},tur:{w:1.6,l:2.3,h:0.62,z:0.1},gunL:2.1,col:0x77704a,trav:16,elev:[-15,20,5],sight:'JPN'},
 chiha:{era:'ww2',nat:'JPN',name:'Type 97 Chi-Ha',team:'GER',cls:'Medium',gun:'57mm Type 97',speed:30,reload:5.5,ap:590,apShells:40,heShells:80,hp:{hull:800,turret:660,engine:460,track:640},
  res:[16,8,8,8],pen:['MH','LMH','LMH','RLMH'],mv:420,cal:57,
  dim:{L:5.5,W:2.33,H:1.75,tw:0.33},tur:{w:1.45,l:1.6,h:0.6,z:0.25,x:-0.14},gunL:1.05,col:0x77704a,trav:16,elev:[-9,21,5],sight:'JPN'},
 hago:{era:'ww2',nat:'JPN',name:'Type 95 Ha-Go',team:'GER',cls:'Light',gun:'37mm Type 98',speed:36,reload:3.5,crew:3,ap:380,apShells:60,heShells:60,hp:{hull:560,turret:490,engine:260,track:440},
  res:[8,8,8,8],pen:['LMH','LMH','LMH','RLMH'],mv:675,cal:37,
  dim:{L:4.38,W:2.07,H:1.6,tw:0.25},tur:{w:1.2,l:1.3,h:0.58,z:0.2,x:0.16},gunL:1.35,col:0x77704a,trav:18,elev:[-15,20,6],sight:'JPN'}
});
// does this tank belong on a map whose enemy side is axis ('JPN' or null)?
// tank points a vehicle costs, and the class it is shown as
window.vehCost=k=>{const v=window.VEH[k];return v?v.tp||window.PH.cost[v.cls]||0:0};window.vehClass=v=>v.tp?'Super heavy':v.cls;
window.vehFits=(k,axis)=>{const v=window.VEH[k];return !!v&&(axis==='JPN'?v.nat==='JPN'||!!v.pac:v.nat!=='JPN'&&!v.pac)};
// Rosters by era. UI lists (player picks) and bot pools (weighted: repeats = more likely). Team ids stay 'US'/'GER';
// in 'vn' 'GER' is the NVA side. Vietnam is mediums only, so no heavy is ever offered there.
window.ROSTERS_BY_ERA={
 ww2:{US:['m4','j75','j76','m5','grey','m105'],GER:['pz4','panther','tiger','luchs','puma','brumm','pz3n'],UK:['cromwell','crusader','firefly','churchill7','churchill3','honey','tetrarch','daimler','bishop','avre'],SOV:['t34','is1','t70','ba10','kv2'],PAC:['m4a3','m4fl'],JPN:['shinhoto','chiha','hago']}, // PAC / JPN: both sides on maps with axis:'JPN' // UK / SOV: the Allied ('US' team) list on maps with allies:'UK' / 'SOV'
 vn:{US:['m48'],GER:['t54','pt76'],AUS:['centurion','fsv']}}; // AUS: the Allied list on maps with allies:'AUS'
window.BOT_ROSTERS_BY_ERA={
 ww2:{US:['m4','m4','m4','j76','j75','m5','grey','m105'],GER:['pz4','pz4','pz4','panther','tiger','luchs','puma','brumm','pz3n'],UK:['cromwell','cromwell','cromwell','crusader','crusader','firefly','churchill7','churchill3','honey','tetrarch','daimler','bishop','avre'],SOV:['t34','t34','t34','t70','t70','is1','ba10','kv2'],PAC:['m4a3','m4a3','m4a3','m4a3','m4fl'],JPN:['shinhoto','shinhoto','shinhoto','chiha','chiha','hago']},
 vn:{US:['m48'],GER:['t54','t54','t54','t54','t54','pt76'],AUS:['centurion','centurion','centurion','centurion','centurion','fsv']}}; // APCs are not in the pools: A.apcStep keeps 1-2 a side
window.APC_BY_ERA={vn:{US:['m113','acav'],GER:['btr50','btr60']}};
window.ERA_DEFAULT={ww2:{US:'m4',GER:'pz4',UK:'cromwell',SOV:'t34',PAC:'m4a3',JPN:'shinhoto'},vn:{US:'m48',GER:'t54',AUS:'centurion'}}; // free fallback tank per side
window.ERA_SIDES={ww2:{US:'United States',GER:'Germany',UK:'Britain',SOV:'Soviet Union',JPN:'Japan'},vn:{US:'United States',GER:'North Vietnam (NVA)',AUS:'Australia'}};
// SPA mil tables (HUB Calcs & Sights > SPA calculator, flat ground, no pitch).
// US/Soviet 200-600 m: 200=100, 400=233, 600=366. Germany 200-500 m: 200=100, 500=366. Linear between.
window.SPA_TABLE={US:{min:200,max:600,m0:100,k:0.665},GER:{min:200,max:500,m0:100,k:0.8867},
 UK:{min:200,max:800,m0:100,k:0.665},
 SOV:{min:200,max:600,m0:100,k:0.665}}; // SOV (KV-2): HUB, the Soviet table is the US one (200=100, 600=366) // UK (Bishop, 800 m): PH, the US slope carried on to 800 m (= 499 mils); not on the hub's public pages
window.milsToRange=(t,m)=>{const s=SPA_TABLE[t];return s.min+(m-s.m0)/s.k};
window.rangeToMils=(t,r)=>{const s=SPA_TABLE[t];return s.m0+(r-s.min)*s.k};
// PLACEHOLDERS (not on the hub's public pages):
window.PH={
 heDmgFrac:0.9,      // HE damage vs Recon = 90% of the gun's AP damage
 heDmgVsStruct:1.6,  // HE vs buildings/walls = 160% of AP damage; AP vs structures = 25%
 apDmgVsStruct:0.25,
 heRadius:c=>Math.max(3,c/12), // HE blast radius in metres by calibre (infantry, structures)
 // a tank gun's HE (Kevin, 12-30: "HE needs to splash like crazy"), metres by calibre. sure: everyone inside dies unless a wall is between; from there to sure x far the chance falls to edge
 // (lying down: x low). own: your own side only dies within the old, smaller radius. house, wall: share of a direct hit that reaches what stands beside it. car: the same for armoured cars
 he:{sure:c=>Math.min(28,Math.max(4.8,c*0.19)),far:1.8,farMax:45,edge:0.2,low:0.6,demo:24,house:0.35,wall:1,car:0.4},
 spaClass:'Heavy',   // which pen column SPA AP uses
 trackNoPenCheck:true,// tracks/wheels take damage from any AP hit (face resist still applies)
 turretZeroKills:false,// turret at 0 = turret knocked out (no traverse), not a kill
 autoRicochetDeg:60,ricoBandDeg:5, // impact this oblique (deg from the plate normal) always bounces
 skipDeg:12,         // AP hitting the ground flatter than this skips back up
 heVel:0.85,         // HE muzzle velocity vs AP
 matchMin:10,        // match length
 holdAll:120,        // seconds one side must hold A, B and C to win early (starts over when a point is lost)
 // Tickets, tickets.js. start: by era, for a match begun in a tank or on foot (more men fall there). burn: every loss below times this, so 100 last about 10 minutes. perMin: what the side holding fewer points loses
 // a minute while the other holds 1, 2 or 3. cost: what one death costs its own side. warn: messages at these shares of the start
 tickets:{start:{ww2:{tank:100,foot:100},vn:{tank:100,foot:100}},burn:{ww2:{tank:0.5,foot:0.3},vn:{tank:0.45,foot:0.3}},perMin:{1:6,2:12,3:30},cost:{man:1,apc:3,tank:5,heli:10,plane:15},warn:[0.25,0.1]},
 respawn:12,         // seconds
 repairTime:10,      // seconds to repair, standing still
 botRepairWait:10,   // computer vehicles: seconds without being shot before they may repair (players are free)
 repairCd:40,        // seconds before you can repair again
 repairHullCap:0.6,cookoffChance:0.4,  // hull repairs back to 70% at most
 cost:{Heavy:3,SPA:2,Medium:0,Light:0,Recon:0}, // tank points to spawn; 1 point per kill, 1 per capture
 // --- PLACEHOLDERS added for engine fires, MG riders (not from the hub) ---
 fireChanceEngine:0.25, // chance a penetration on the engine zone starts an engine fire
 fireChanceOther:0.05,  // chance any other penetration starts one
 fireEngineDrain:14,    // engine HP lost per second while burning
 fireHullDrain:7,       // hull HP lost per second while burning
 fireSpreadT:12,        // seconds unextinguished before the fire spreads
 fireSpreadMult:2.5,    // drain multiplier once spread
 fireCookoffRate:0.035, // chance per second of an ammo cook-off once spread
 fireSpeedMult:0.6,     // top speed while burning
 extinguishers:1,       // extinguisher charges per life
 extinguishCd:4,        // seconds between extinguisher uses
 botExtinguish:[3,8],   // bots pull the extinguisher after this many seconds (random)
 riderMgRange:200,riderTankRange:350, // roof-MG riders: infantry / armour engage ranges (m)
 riderPenKill:0.5,      // chance a penetrating hit on the tank kills its MG rider
 riderHeKillFrac:0.6,   // HE kills an MG rider only inside this fraction of its blast radius
 // --- HLL Vietnam percent damage model (M48 / T-54 share it). These constants reproduce the hub's Tankulator
 // shot sequences exactly (percent of health):
 //  hull AP: 75% base minus face reduction -> front 30 (4 shots), side 50 (2), rear 75 (2)
 //  turret: 86% to turret; on the breaking shot the leftover spills to hull x turretSpill -> 86 | 14 turret + 62 hull | 38 hull = 3 shots
 //  tracks: 75% to tracks; breaking shot spills leftover x trackSpill -> 75 | 25 + 48 hull | 40 hull | 12 hull = 4 shots
 vn:{
  turretDmg:86,          // HUB
  turretSpill:62/72,     // HUB sequence: 72 leftover -> 62 to hull
  turretDeadSpill:62/86, // HUB: 62 hull for each hit on a broken turret
  engineDmg:75,          // PH: the video names an engine pool, neither it nor the hub gives a number
  firstGear:0.2,         // PH speed: broken tracks leave first gear only (video)
  turretOutTrav:0.3,     // PH speed: a broken turret turns slowly and loses the coax (video)
  trackDmg:75,           // HUB
  trackSpill:48/50,      // HUB sequence: 50 leftover -> 48 to hull
  trackDeadHull:40,      // HUB: each further track shot after the tracks break
  faceToTracks:false,    // HUB: track and turret hits ignore the hull face reduction
  lightK:0.75,           // a 76 mm (dmgK gun) against a light vehicle: 3/4 of a tank gun
  trackHull:0.5,         // light vehicles: a track or wheel hit does half its damage to the hull as well
  thinTurret:50,         // light vehicles: hull damage of a shell in the turret, which it also breaks
  frontSlope:45          // PH effective glacis slope for the ricochet rule (real ~60 deg would bounce every head-on shot; hub says fronts pen)
 },
 // Vietnam APCs: per side 1-2, never more than max on the map; respawn s after a wreck; fire = chance a shell that leaves one alive sets it alight
 apc:{perSide:[1,2],max:4,respawn:75,fire:0.35,mgRange:260,dropBack:[70,110]}
};
// ---------- on foot (infantry.js): launchers and satchels ----------
// ap 420 and two rockets a man: Armor Hub. vn 30 (% of hull): Kevin's Vietnam video, 4 rockets from the rear, 5 from the side.
// mv: real muzzle velocities, HLL's own are not published. reload: RPG-2 from the Vietnam wiki (4-5 s), the others PLACEHOLDERS.
window.KITS={
 bazooka:{name:'Bazooka',who:'United States',era:'ww2',team:'US',shape:'bazooka',ap:420,vn:30,mv:81,cal:60,reload:5,carry:2,blast:1,snd:'inf_bazooka',vol:2.2,rate:1,kick:3,punch:1.6,shake:0.3,hip:[0.2,-0.17,-0.42],sight:[0.105,-0.07,-0.36]},
 psch:{name:'Panzerschreck',who:'Germany',era:'ww2',team:'GER',shape:'psch',ap:420,vn:30,mv:105,cal:88,reload:5.5,carry:2,blast:1,snd:'inf_bazooka',vol:2.5,rate:0.82,kick:3.6,punch:2,shake:0.4,hip:[0.22,-0.19,-0.42],sight:[0.125,-0.085,-0.36]},
 piat:{name:'PIAT',who:'Britain',era:'ww2',team:'US',shape:'piat',ap:420,vn:30,mv:76,cal:83,reload:5.5,carry:2,snd:'inf_piat',vol:2.4,rate:1,kick:7,punch:3,shake:0.4,hip:[0.19,-0.18,-0.42],sight:[0.1,-0.085,-0.38]},
 law:{name:'M72 LAW',who:'United States, Vietnam',era:'vn',team:'US',shape:'law',toss:1,ap:420,vn:30,mv:145,cal:66,reload:4,carry:2,blast:1,snd:'inf_rpg',vol:2.1,rate:1.12,kick:2.6,punch:1.4,shake:0.3,hip:[0.19,-0.17,-0.44],sight:[0.095,-0.08,-0.4]},
 rpg2:{name:'RPG-2',who:'North Vietnam',era:'vn',team:'GER',shape:'rpg2',front:1,ap:420,vn:30,mv:84,cal:80,reload:4.5,carry:2,blast:1,snd:'inf_rpg',vol:2.2,rate:0.94,kick:3,punch:1.6,shake:0.3,hip:[0.18,-0.16,-0.4],sight:[0.085,-0.075,-0.38]}};
for(const k in window.KITS)window.KITS[k].key=k;
