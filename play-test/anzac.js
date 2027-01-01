// ANZAC: the Australian Allied side of the Vietnam era (maps with allies:'AUS', e.g. maps/longtan.js). Team id stays 'US'.
// Tanks (centurion, fsv) are in data.js / models.js; the digger and crew looks are keyed on isAUS() in units.js; this file holds the
// Australian voice lines and plays them.
//
// The lines are in auslines.js, one list per chat kind of units.js (idle, panic, medic, ...) plus spawn, dismount, contact and kills:
// {text, clip}. Clips come from vo/inf_aus.js, looked up by the exact text; an entry may also bring its own clip (a file path, data URI or
// base64 mp3). A kind without lines stays silent.
window.AUS_LINES=window.AUS_LINES||{};
(function(A){
'use strict';
const PACK='inf_aus';
// the game's own chat kinds (units.js) mapped to the Australian categories; 'aus_*' kinds are raised by this file
const KIND={aus_spawn:'spawn',aus_dismount:'dismount',aus_contact:'contact',aus_kill:'kills'},FIGHT={aus_contact:1,enemyTank:1,fire:1,ambush:1};
const on=()=>A.era==='vn'&&A.allies==='AUS';
const byText={},decks={};let S={spawn:false,contact:false,t:0},stop=null;
function list(cat){const L=window.AUS_LINES&&window.AUS_LINES[cat];return Array.isArray(L)?L.filter(e=>e&&e.text):[]}
// a shuffled deck per category so lines don't repeat back to back; nothing is said for an empty category
function pick(cat,s){let L=A.clean.list(list(cat));cat+=A.clean.tag();if(s&&A.manHas){L=L.filter(e=>A.manHas(s,e.text));cat+=A.manVoice(s)}if(!L.length)return null;const must=/^(enemyTank|ambush|trap|medic|contact)/.test(cat),t=L.map(e=>e.text);if(!must&&!A.fresh.pace('aus '+cat,t))return null;const x=A.fresh.choose(t,must?30:undefined);if(x)A.fresh.said('aus '+cat);return x?L.find(e=>e.text===x):null}
// units.js draw(): the line for an Australian soldier, or null to use the default lines
A.ausLine=function(kind,s){if(!on())return null;const e=pick(KIND[kind]||kind,s);if(!e)return null;byText[e.text]=e;if(FIGHT[kind])S.contact=true;return e.text};
// clips: base64 / data URI go straight into the pack; a file path is fetched once and converted
function b64of(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function loadClips(){if(!A.voPack||typeof window.fetch!=='function')return;const add={};
 for(const cat in window.AUS_LINES||{})for(const e of list(cat)){const c=(e.clip||'').trim();if(!c)continue;byText[e.text]=e;
  if(/^data:/i.test(c))add[e.text]=c.slice(c.indexOf(',')+1);
  else if(c.length<400&&/\.(mp3|ogg|wav|m4a)$/i.test(c)){if(!e._f){e._f=1;fetch(c).then(r=>r.ok?r.arrayBuffer():null).then(b=>{if(b)A.voPack(PACK,{[e.text]:b64of(b)})}).catch(()=>{e._f=0})}}
  else add[e.text]=c}
 if(Object.keys(add).length)A.voPack(PACK,add)}
// ui.js onChatter: speak an Australian line. true = handled (played, spoken or skipped while busy), false = not ours
A.ausSpeak=function(s,line,d){if(!on()||!s||s.team!=='US')return false;const txt=String(line).trim(),e=byText[txt];if(!e)return false;
 const vol=Math.max(0.3,1-d/120)*(A.voiceVol?A.voiceVol('inf'):1);if(vol<=0)return true;
 if(stop)return true; // one recorded line at a time
 if(A.vo&&A.vo.has(PACK,txt)){if(window.SFX&&SFX.from)SFX.from(s);const st=A.vo.sayInf(PACK,txt,vol,()=>{stop=null;if(window.SFX&&SFX.duck)SFX.duck('inf',null)});if(window.SFX&&SFX.from)SFX.from();if(st){stop=st;if(window.SFX&&SFX.duck)SFX.duck('inf',0.65);return true}}
 try{const ss=window.speechSynthesis;if(!ss||typeof SpeechSynthesisUtterance!=='function')return true;if(ss.speaking||ss.pending)return true;
  const u=new SpeechSynthesisUtterance(txt),all=ss.getVoices()||[],au=all.filter(v=>/^en[-_]AU/i.test(v.lang)),gb=all.filter(v=>/^en[-_]GB/i.test(v.lang)),en=all.filter(v=>/^en/i.test(v.lang));
  const V=au.length?au:gb.length?gb:en;if(V.length)u.voice=V[A.manVoice?A.manVoice(s,V.length):Math.floor(Math.random()*V.length)];u.lang=u.voice?u.voice.lang:'en-AU';
  u.rate=/!$/.test(txt)?A.rand(1.15,1.3):A.rand(1.0,1.15);u.pitch=A.rand(0.8,1.0);u.volume=vol;if(A.voiceDuck)A.voiceDuck(u,'inf',0.65);ss.speak(u)}catch(err){}
 return true};
// nearest live Australian soldier to (x,z) within r metres
function nearUS(x,z,r){let best=null,bd=r;for(const s of A.inf||[]){if(!s.alive||s.team!=='US'||s.ride)continue;const dd=Math.hypot(s.x-x,s.z-z);if(dd<bd){bd=dd;best=s}}return best}
const later=(ms,f)=>setTimeout(()=>{try{if(on())f()}catch(e){}},ms);
// hooks: match start (reset, clips), per-frame tick (spawn line, first contact), APC drop, kills
const sm=A.startMatch;if(sm)A.startMatch=function(){const r=sm.apply(this,arguments);S={spawn:false,contact:false,t:0};if(stop){try{stop()}catch(e){}stop=null}if(on())loadClips();return r};
const uc=A.updateChatter;if(uc)A.updateChatter=function(dt){uc.call(this,dt);if(!on()||!A.camPos)return;S.t+=dt;const P=A.camPos;
 if(!S.spawn&&S.t>3){const s=nearUS(P.x,P.z,75);if(s&&A.sayForce&&A.sayForce(s,'aus_spawn'))S.spawn=true;else if(S.t>25)S.spawn=true}
 if(!S.contact&&S.spawn&&S.t>6&&Math.floor(S.t)!==Math.floor(S.t-dt)){for(const s of A.inf||[])if(s.alive&&s.team==='US'&&!s.ride&&s.hold>0&&Math.hypot(s.x-P.x,s.z-P.z)<65){if(A.sayForce(s,'aus_contact'))S.contact=true;break}}};
A.onApcDrop=function(t,s,n){if(!on()||t.team!=='US'||n!==0)return;later(500,()=>{if(s.alive&&A.sayForce)A.sayForce(s,'aus_dismount')})}; // the first man out
const ki=A.kill;if(ki)A.kill=function(t,by){const was=t&&t.alive;const r=ki.apply(this,arguments);if(was&&on()&&t.team==='GER'&&Math.random()<0.8){const x=t.pos.x,z=t.pos.z;later(1300,()=>{const s=nearUS(x,z,90);if(s&&A.say)A.say(s,'aus_kill',true)})}return r};
const kn=A.killInf;if(kn)A.killInf=function(q,by,how){const was=q&&q.alive;const r=kn.apply(this,arguments);if(was&&on()&&q.team==='GER'&&Math.random()<0.25){const x=q.x,z=q.z;later(700,()=>{const s=nearUS(x,z,60);if(s&&A.say)A.say(s,'aus_kill',true)})}return r};
})(window.AH);
