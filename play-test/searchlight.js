// The Patton's xenon searchlight, above the gun and lined up with it. One key: off, white light, infrared.
// White lights the ground and gives you away. Infrared shows only through night vision (night.js), and nobody else notices it.
// The T-54's infrared lamp has no white light: it comes on with its night sight.
// A bullet or a shell on the lamp breaks it for good in that tank.
(function(A){
const T=window.THREE,LAMP=[0,0.76,0.3],HD=[0,0.82,1.55],REACH=430,HALF=0.19;
let spot=null,beams=[],mat=null,glowT=null,lensG=null;
const LC={0:0x23231f,1:0xfff6dc,2:0x2a0806,dead:0x090908};const lensM={};
const hd=t=>{const r=t.mesh&&t.mesh.userData&&t.mesh.userData.sh2;return r&&r.k?r:null}; // the detailed model, once its file is in
const has=t=>!!t&&t.key==='m48'&&!(t.v&&t.v.noLight);
A.hasLamp=has;A.night=()=>!!(A.weather&&/night/.test(A.weather.name))&&!A.range;
const dim=()=>A.night()||!!(A.weather&&/dusk/.test(A.weather.name));
// how far a crew sees at night, and how much sooner it notices a tank with its white light on
A.sightK=t=>!A.night()?1:t.sl===1?1:0.62+0.26*(A.flareLight?A.flareLight():0);A.litK=o=>o.sl===1?(dim()?0.5:0.75):1;
A.lampAt=(t,out)=>{if(!has(t)||t.slDead||!t.alive||!t.gp)return null;const r=hd(t),o=r?r.tu:t.gp,p=r?HD:LAMP;o.updateWorldMatrix(true,false);return o.localToWorld(out.set(p[0],p[1],p[2]))};
A.lampHit=function(t,hp,by){t.slDead=true;const was=t.sl;t.sl=0;A.burst('puff',hp.x,hp.y,hp.z);if(A.fx)for(let i=0;i<8;i++)A.fx('spark',hp.x,hp.y,hp.z,A.rand(-4,4),A.rand(1,5),A.rand(-4,4),0.12,0.5,1);if(A.onLamp)A.onLamp(t,by,was)};
A.cycleLamp=t=>{if(!has(t))return -1;if(t.slDead)return -2;return t.sl=((t.sl||0)+1)%3};
function glowTex(){const s=64,d=new Uint8Array(s*s*4);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const r=Math.hypot((x+0.5)/s*2-1,(y+0.5)/s*2-1),v=Math.min(1,Math.max(0,1-r*4)*1.5+Math.pow(Math.max(0,1-r),2.4)*0.7),i=(y*s+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(v*255)}
 const x=new T.DataTexture(d,s,s,T.RGBAFormat);x.needsUpdate=true;x.magFilter=x.minFilter=T.LinearFilter;return x}
// The light is made with the match and only turned up or down, because adding one later would rebuild every material and stall the game
A.initLamp=function(scene){spot=null;beams=[];if(A.HEADLESS||!(A.era==='vn'||A.tanks.some(has)))return;
 spot=new T.SpotLight(0xfff4de,0,REACH,HALF,0.75,0.7);scene.add(spot,spot.target);
 if(!mat){mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{k:{value:1}},
  vertexShader:'varying float z;varying float rim;void main(){z=position.z;vec4 m=modelViewMatrix*vec4(position,1.0);vec3 n=normalize(normalMatrix*normal);rim=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float k;varying float z;varying float rim;void main(){float f=1.0-z;gl_FragColor=vec4(vec3(1.0,0.96,0.86)*k*0.13*f*f*smoothstep(0.0,0.3,rim),1.0);}'});glowT=glowTex()}
 const g=new T.CylinderGeometry(9,0.32,1,20,8,true);g.translate(0,0.5,0);g.rotateX(Math.PI/2);
 for(let i=0;i<5;i++){const m=new T.Mesh(g,mat);m.scale.set(1,1,85);m.frustumCulled=false;m.renderOrder=6;m.visible=false;
  const s=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xfff3d6,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));s.renderOrder=7;s.visible=false;scene.add(m,s);beams.push({m,s})}};
function lens(t){if(!lensG)lensG=new T.CircleGeometry(0.27,20);let l=t.slLens;if(!l){l=t.slLens=new T.Mesh(lensG,null);}
 const r=hd(t),o=r?r.tu:t.gp;if(l.parent!==o){o.add(l);if(r){l.position.set(HD[0],HD[1],HD[2]);l.scale.setScalar(.9)}else{l.position.set(LAMP[0],LAMP[1],0.545);l.scale.setScalar(1)}}
 const k=t.slDead||!t.alive?'dead':t.sl||0;l.visible=!r||k!==0; // switched off: you see the mirror
 l.material=lensM[k]||(lensM[k]=new T.MeshBasicMaterial({color:LC[k],fog:false}))}
const _p=new T.Vector3(),_v=new T.Vector3();let aiT=0,reach=170;
// every frame, after the weather has set its lights. eye: 'sight', 'inside', 'out', or null while a replay runs
A.lampTick=function(dt,cam,eye){if(!spot)return;const me=A.player,night=A.night();let n=0,src=null,sd=1e9;
 if((aiT-=dt)<=0){aiT=0.5;for(const t of A.tanks)if(!t.isPlayer&&has(t)&&!(A.NET&&(A.NET.mode==='guest'||t.net))){const o=t.bot&&t.bot.target;t.sl=night&&t.alive&&!t.slDead&&o&&o.alive?1:0}}
 for(const t of A.tanks){if(!has(t)||!t.gp)continue;if(!t.alive)t.sl=0;lens(t);if(t.sl!==1||!eye)continue;
  const d=t===me?-1:t.pos.distanceTo(cam.position);if(d<sd){sd=d;src=t}
  const b=beams[n];if(!b)continue;if(t===me&&eye!=='out')continue; // never across your own sight
  if(!A.lampAt(t,_p))continue;n++;const q=t.muzzleWorld();b.m.position.copy(_p).addScaledVector(q.d,0.3);b.m.lookAt(_v.copy(b.m.position).add(q.d));b.m.visible=dim();
  _v.copy(cam.position).sub(_p).normalize();const f=Math.max(0,_v.dot(q.d));b.s.position.copy(_p).addScaledVector(q.d,0.35);b.s.material.opacity=Math.min(1,0.15+f*f*f);const z=1+f*f*f*f*(4+d*0.03);b.s.scale.set(z,z,1);b.s.visible=f>0}
 for(;n<beams.length;n++)beams[n].m.visible=beams[n].s.visible=false;
 const nv=A.nv&&A.nv.on&&(eye==='sight'||eye==='out')&&me.alive,t54=nv&&A.nv.kind==='ir',ir=nv&&(t54||me.sl===2&&has(me)&&!me.slDead);if(ir)src=me;
 if(src){const q=src.muzzleWorld(),d=q.d; // the light itself stands a little higher than the lamp, so that flat ground is lit too
  let D=15;while(D<170&&A.H(q.p.x+d.x*D,q.p.z+d.z*D)<q.p.y+d.y*D)D+=10;reach+=(D-reach)*Math.min(1,dt*6);
  spot.position.set(q.p.x-d.x*src.v.gunL,q.p.y+Math.max(2,reach*0.07),q.p.z-d.z*src.v.gunL);spot.target.position.set(q.p.x+d.x*reach,q.p.y+d.y*reach,q.p.z+d.z*reach);spot.intensity=t54?4.5:ir?3.6:dim()?5:0.8}
 else spot.intensity=0;
 mat.uniforms.k.value=night?1:0.6;};
})(window.AH);
