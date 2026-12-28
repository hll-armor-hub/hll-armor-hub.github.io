// On-demand map loader: AH.loadMap(key) -> Promise that resolves (with the map object) once window.MAPS[key] exists.
// The browser injects <script src="maps/<key>.js"> the first time a map is picked; headless node tests require() the file instead.
window.AH=window.AH||{};
(function(A){
const pending={};
function entry(key){const L=window.MAP_LIST||[];for(const m of L)if(m.key===key)return m;return null}
A.mapEntry=entry;
A.mapFile=key=>{const e=entry(key);return (e&&e.file)||('maps/'+key+'.js')};
A.mapLoaded=key=>!!(window.MAPS&&window.MAPS[key]);
A.loadMap=function(key){window.MAPS=window.MAPS||{};
 if(window.MAPS[key])return Promise.resolve(window.MAPS[key]);
 if(pending[key])return pending[key];
 const file=A.mapFile(key);
 if(window.__HEADLESS&&typeof require==='function'){
  try{require('./'+file)}catch(e){return Promise.reject(e)}
  return window.MAPS[key]?Promise.resolve(window.MAPS[key]):Promise.reject(new Error('map '+key+' not defined in '+file))}
 if(typeof document==='undefined')return Promise.reject(new Error('no document to load '+file));
 const p=new Promise((res,rej)=>{const s=document.createElement('script');s.src=file;s.async=true;
  s.onload=()=>{delete pending[key];if(window.MAPS[key])res(window.MAPS[key]);else rej(new Error('map '+key+' not defined in '+file))};
  s.onerror=()=>{delete pending[key];s.remove();rej(new Error('could not load '+file))};
  document.head.appendChild(s)});
 pending[key]=p;return p};
// warm the cache in the background (e.g. while the menu is open); errors are ignored
A.preloadMap=key=>{A.loadMap(key).catch(()=>{})};
})(window.AH);
