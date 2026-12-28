// Battle sound packs per era (snd/vn.js, snd/ww2.js): only the one a match needs is loaded, when the match starts.
// Until it has arrived, or if it fails, every sound falls back to what the game played before. {name:[[gain, mp3 in base64],...]}
window.AH=window.AH||{};
(function(A){
const P=A.sndPacks={},busy={};
A.sndPack=(era,data)=>{P[era]=data;if(window.SFX&&SFX.usePack)SFX.usePack(null)};
A.sndLoad=era=>{era=era==='vn'?'vn':'ww2';if(window.SFX&&SFX.usePack)SFX.usePack(era);if(P[era]||busy[era]||typeof document==='undefined'||window.__HEADLESS)return;busy[era]=1;
 const s=document.createElement('script');s.src='snd/'+era+'.js';s.async=true;s.onerror=()=>{busy[era]=0};(document.head||document.body).appendChild(s)};
})(window.AH);
