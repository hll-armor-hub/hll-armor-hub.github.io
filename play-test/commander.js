// The commander, head and shoulders out of the hatch. AI tanks drive with him up and he drops inside when a tank fight starts.
// He can be shot: the tank is not harmed, but nobody turns out in that tank again. A tank shell turns him to red mist (gore.js, under its switches).
(function(A){
const T=window.THREE,r=(a,b)=>A.rand(a,b);
// where he stands, in the turret's frame [x,z, extra height]; anything not listed stands at the back of the turret roof
A.HATCH={m26:[-.52,-.43,.3],kingtiger:[.447,-.16,.2],calliope:[-.35,-.2],m4a3:[-.35,-.2],m4fl:[-.35,-.2],hago:[-.12,-.16,.1],chiha:[.2,-.2,.1],shinhoto:[.32,-.25,.08],m4:[-.35,-.2],j75:[-.35,-.2],j76:[-.35,-.2],m105:[-.35,-.2],panther:[.32,-.6],tiger:[.45,-.55],m5:[.25,-.1],grey:[0,-.1],puma:[0,-.4],luchs:[0,-.3],brumm:[.4,-.6],firefly:[-.35,-.2],cromwell:[-.4,-.25],churchill7:[-.45,-.3],churchill3:[-.45,-.3],avre:[-.45,-.3],honey:[-.22,-.12],crusader:[-.3,-.2],tetrarch:[-.42,-.3],
 t34:[-.36,-.25],is1:[-.42,-.45],t70:[0,-.15],ba10:[-.18,-.1],kv2:[.3,-.35],m48:[.55,-.45,.22],t54:[.5,-.3],centurion:[.55,-.4,.2],fsv:[.3,-.25]};
A.hatchXZ=t=>A.HATCH[t.key]||[0,-t.v.tur.l/2+.35];
A.hatchTop=(t,out)=>{const [x,z,h]=A.hatchXZ(t);out.set(x,t.v.tur.h+0.98+(h||0),z);t.tu.updateWorldMatrix(true,false);return t.tu.localToWorld(out)};
function drop(c){if(c.mesh){A.freeMesh(c.mesh);c.mesh=null}}
// is this tank in a fight: hit or shot at lately, firing its gun, or an enemy tank it has seen close by
function fight(t,c){const b=t.bot,o=b&&b.target;if(c.scare!==undefined&&A.time-c.scare<14)return true;if(t.recoil>0||t.engineFire){c.scare=A.time;return true}return !!(o&&o.alive&&t.pos.distanceTo(o.pos)<280)}
A.updateCdr=function(dt){if(A.range)return;const cam=A.camPos,far=A.sel&&A.sel.q==='low'?200:380;
 for(const t of A.tanks){if(t.isPlayer||t.v.rockets)continue;const c=t.cdr||(t.cdr={k:0,out:false,will:Math.random()<0.85,wait:r(0.5,4),ph:r(0,6)});
  if(!t.alive||!t.tu){drop(c);t.cdrHead=null;continue}
  if(!t.cdrDead){const f=!c.will||fight(t,c);if(f!==c.f){c.f=f;c.wait=f?r(0.7,2.4):r(3,8)}c.wait-=dt;if(c.wait<=0)c.out=!f&&!t.rider;if(t.rgMan||t.rider)c.out=false;if(t.net)c.out=A.time-(t.rgOut===undefined?-9:t.rgOut)<1}
  else if(c.dead>0){c.dead-=dt;if(c.dead<=0)c.out=false}
  c.k=A.clamp(c.k+(c.out?dt:-dt)/(t.cdrDead?1.6:0.7),0,1);
  t.cdrHead=c.k>0.5&&!t.cdrDead?A.hatchTop(t,t.cdrHead||new T.Vector3()):null;
  if(c.k<=0||c.gone||(cam&&Math.hypot(cam.x-t.pos.x,cam.z-t.pos.z)>far)){drop(c);continue}
  if(!c.mesh){c.mesh=A.poseMesh(t.team,'crew');if(!c.mesh)continue}
  const m=c.mesh;if(m.parent!==t.tu)t.tu.add(m);const [x,z,h]=A.hatchXZ(t);m.position.set(x,t.v.tur.h+(h||0)-1.75+0.95*Math.min(1,c.k*1.1),z);
  if(t.cdrDead)A.slump(m,c.t=(c.t||0)+dt);else{A.setPose(m,0.82,0.05,-0.9,-0.9,0,0);m.head.rotation.y=Math.sin(A.time*0.5+c.ph)*0.8}}};
// shot dead in the hatch: he folds forward over the rim, arms hanging
A.slump=(m,s)=>{const k=Math.min(1,s/0.45),e=k*k;m.head.rotation.y=0;A.setPose(m,0.82-0.12*e,0.05+1.15*e,-0.9-0.5*e,-0.9-0.3*e,0,0)};
// he is hit at p by round s flying along d. splash: an HE burst close by rather than the shell itself
A.cdrHit=function(t,s,p,d,splash){if(t.cdrDead||!t.alive)return;t.cdrDead=true;const c=t.cdr,h=t.isPlayer?A.hatchHead:t.cdrHead,mesh=t.isPlayer?A.cdrBody&&A.cdrBody():c&&c.mesh;
 const q={x:h.x,y:h.y-1.75,z:h.z,team:t.team,yaw:t.yaw+t.tur,mesh,deadT:0},shell=s.type!=='MG'&&!splash;t.cdrHead=null;
 if(shell&&A.redMist&&A.redMist(q,p,d));else if(A.wound)A.wound(q,'MG',{x:p.x,y:h.y-0.3,z:p.z},d,0);
 if(c){c.gone=!!q.gone;c.dead=6;c.out=true;if(c.gone)drop(c)}
 if(t.isPlayer){if(A.onCommanderHit)A.onCommanderHit(!!q.gone)}else if(s.owner&&s.owner.isPlayer&&A.onCdrKill)A.onCdrKill(t,!!q.gone)};
})(window.AH);
