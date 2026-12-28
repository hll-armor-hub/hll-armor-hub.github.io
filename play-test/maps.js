// Compatibility stub: map data now lives in maps/<key>.js (list in maps/manifest.js) and loads on demand via AH.loadMap (maploader.js).
// Headless node tests that require('./site/maps.js') still get every map in window.MAPS.
window.MAPS=window.MAPS||{};
if(window.__HEADLESS&&typeof require==='function'){
 if(!window.MAP_LIST)require('./maps/manifest.js');
 for(const m of window.MAP_LIST){if(window.MAPS[m.key])continue;try{require('./'+m.file)}catch(e){if(!/Cannot find module/.test(e.message))throw e}}}
