// Map list, loaded up front (tiny). Each map's data lives in its own file and loads only when picked (AH.loadMap in maploader.js).
// era: 'ww2' or 'vn'. In the 'vn' era the internal team id 'GER' means the NVA side.
window.MAP_LIST=[
 {key:'carentan',name:'Carentan',era:'ww2',file:'maps/carentan.js'},
 {key:'sme',name:'Sainte-Mère-Église',era:'ww2',file:'maps/sme.js'},
 {key:'smdm',name:'Sainte-Marie-du-Mont',era:'ww2',file:'maps/smdm.js'},
 {key:'utah',name:'Utah Beach',era:'ww2',file:'maps/utah.js'},
 {key:'foy',name:'Foy',era:'ww2',file:'maps/foy.js',winter:true},
 {key:'omaha',name:'Omaha Beach',era:'ww2',file:'maps/omaha.js'},
 {key:'iwojima',name:'Iwo Jima',era:'ww2',file:'maps/iwojima.js',axis:'JPN',biome:'volcanic',wx:'iwo',date:'19 February 1945'}, // axis:'JPN': US Marines vs Japan
 {key:'hurtgen',name:'Hürtgen Forest',era:'ww2',file:'maps/hurtgen.js'},
 {key:'phl',name:'Purple Heart Lane',era:'ww2',file:'maps/phl.js'},
 {key:'driel',name:'Driel',era:'ww2',file:'maps/driel.js',allies:'UK'}, // allies:'UK': British vs Germany
 {key:'elalamein',name:'El Alamein',era:'ww2',file:'maps/elalamein.js',allies:'UK',biome:'desert',date:'October 1942'},
 {key:'tobruk',name:'Tobruk',era:'ww2',file:'maps/tobruk.js',allies:'UK',biome:'desert',date:'November 1941'},
 // Eastern Front (allies:'SOV': Soviet Union vs Germany; east:true maps build izbas, onion domes, birches and ruins; wx picks the weather pool)
 {key:'kursk',name:'Kursk',era:'ww2',file:'maps/kursk.js',allies:'SOV',wx:'steppe',date:'July 1943'},
 {key:'stalingrad',name:'Stalingrad',era:'ww2',file:'maps/stalingrad.js',allies:'SOV',winter:true,wx:'stal',date:'November 1942'},
 {key:'kharkov',name:'Kharkov',era:'ww2',file:'maps/kharkov.js',allies:'SOV',winter:true,wx:'eastw',date:'March 1943'},
 {key:'smolensk',name:'Smolensk',era:'ww2',file:'maps/smolensk.js',allies:'SOV',date:'September 1943'},
 {key:'khesanh',name:'Khe Sanh',era:'vn',file:'maps/khesanh.js',biome:'tropical',date:'February 1968'},
 {key:'hue',name:'Huế',era:'vn',file:'maps/hue.js',biome:'tropical',date:'February 1968'},
 {key:'dakto',name:'Đắk Tô',era:'vn',file:'maps/dakto.js',biome:'tropical',date:'November 1967'},
 {key:'thanhhoa',name:'Thanh Hóa Bridge',era:'vn',file:'maps/thanhhoa.js',biome:'tropical',date:'April 1965'},
 {key:'longtan',name:'Long Tan',era:'vn',file:'maps/longtan.js',biome:'tropical',date:'18 August 1966',allies:'AUS',wxDefault:'monsoon'} // allies:'AUS': Australia (1 ATF) vs NVA/VC, anzac.js
];
