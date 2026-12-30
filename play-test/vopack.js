// Generated voices: crew callouts, tank radio and infantry chatter pre-rendered so they sound native on every device: German, Vietnamese,
// Australian, the WW2 US and Soviet infantry and net with ElevenLabs; US crew, British and Vietnam-era US with the free Piper TTS. Each pack in vo/ calls AH.voPack(name,{key: mp3 in base64}).
// Packs load lazily at match start, only the ones that match needs (your side's crew and radio, both sides' infantry), so the
// first page load stays light. A line without a clip falls back to the phone's own voice (speechSynthesis), and the owner's
// recorded takes (voices.js) always win over generated ones.
//   crew keys  'R|piece' or 'R!|piece' (R = C/G/L/D, ! = scared), pieces from callouts voChunks(); packs us ger uk vus nva
//   radio keys 'R0|text' / 'R1|text' (two voices on the net, by slot); packs us_radio uk_radio ger_radio sov_radio
//              (us and sov: a longer list is split between the two voices, radio.js picks a line the speaker has)
//   us_talk / vus_talk / ger_talk add the lines of talk.js to the us / vus / ger packs
//   infantry   the spoken text itself; packs inf_us inf_uk inf_ger inf_sov inf_vus inf_nva
window.AH=window.AH||{};
(function(A){
'use strict';
const P={},loading={};
A.voPack=(name,data)=>{P[name]=Object.assign(P[name]||{},data)};
function load(names){if(typeof document==='undefined'||window.__HEADLESS)return;
 for(const n of names){if(P[n]||loading[n])continue;loading[n]=1;
  try{const s=document.createElement('script');s.src='vo/'+n+'.js';s.async=true;s.onerror=()=>{loading[n]=0};(document.head||document.body).appendChild(s)}catch(e){loading[n]=0}}}
// the packs a match needs: team 'US'|'GER', era 'ww2'|'vn', allies 'UK' on British maps, 'SOV' on Soviet ones
function packsFor(team,era,allies){if(era!=='vn'&&A.axis==='JPN')return (team==='GER'?[]:['us','us_talk','us_loader','us_radio']).concat('inf_us');const vn=era==='vn',aus=vn&&allies==='AUS',uk=!vn&&allies==='UK',sov=!vn&&allies==='SOV';
 // SOV (allies:'SOV'): net and infantry have packs; no Soviet crew pack yet, so the crew uses the phone's ru-RU voice
 const crew=team==='GER'?(vn?'nva':'ger'):(vn?(aus?'aus':'vus'):uk?'uk':sov?null:'us');
 const radio=team==='GER'?(vn?null:'ger_radio'):(aus?'aus_radio':uk?'uk_radio':sov?'sov_radio':'us_radio'); // Vietnam-era US tanks use the US net; NVA has no radio lines
 const inf=vn?(aus?['inf_aus','inf_nva']:['inf_vus','inf_nva','inf_us']):sov?['inf_sov','inf_ger']:[uk?'inf_uk':'inf_us','inf_ger'];
 return (crew?[crew]:[]).concat(crew==='us'||crew==='vus'||crew==='ger'?[crew+'_talk']:[],crew==='us'||crew==='vus'||crew==='uk'?[crew+'_loader']:[],radio?[radio]:[],inf)}
function loadFor(team,era,allies){load(packsFor(team,era,allies))}
function has(pack,key){const p=P[pack];return !!(p&&p[key])}
// all clips for these keys, or null when any is missing (the caller then uses the phone's voice for the whole line)
function clips(pack,keys){const p=P[pack];if(!p||!keys||!keys.length)return null;const out=[];for(const k of keys){const b=p[k];if(!b)return null;out.push({b,k})}return out}
// plays clips one after another through SFX.voice (decoded once and kept), with a short breath after commas and full stops.
// onNet: with the tank radio sound: true, or the link SFX.radio() made for this line (audio.js). Returns a stop function, or null when audio can't play (then speak with the phone's voice instead).
const running=new Set();function hush(){for(const f of [...running])f()} // the no-cursing switch: lines made of several clips stop too
function play(list,vol,done,onNet,rate){if(!list||!list.length||!window.SFX||!SFX.voice)return null;let i=0,stopCur=null,dead=false,tm=0;const at=SFX.from?SFX.from():null; // a soldier's place, or null for crew and radio
 const end=()=>{if(!dead){dead=true;running.delete(halt);clearTimeout(tm);done&&done()}};
 const next=()=>{if(dead)return;if(i>=list.length){end();return}const c=list[i++];
  const s=SFX.voice(c.b,vol,()=>{if(dead)return;stopCur=null;const last=c.k.slice(-1),gap=/[.!?]/.test(last)?150:/[,;:]/.test(last)?70:25;tm=setTimeout(next,i<list.length?gap/(rate||1):0)},onNet,rate,at);
  if(!s){if(i===1){dead=true;return}end();return}stopCur=s};
 const halt=()=>{if(dead)return;dead=true;running.delete(halt);clearTimeout(tm);if(stopCur)try{stopCur()}catch(e){}done&&done()};
 next();if(dead&&!stopCur)return null;if(!dead)running.add(halt);
 return halt}
// infantry: one clip at a distance volume; returns a stop function or null
function sayInf(pack,text,vol,done){const c=clips(pack,[text]);return c?play(c,vol,done):null}
A.vo={hush,load,loadFor,packsFor,has,clips,play,sayInf,packs:P};
})(window.AH);
