// Quality levels (Kevin, 2027-01-02 01:53Z: "if ur on mobile I feel quality should be med to low and pc could be med or high").
// The one place for every number that differs between low, medium and high. Other files ask A.Q, never A.sel.q.
// RULE: what hides or shows a man is the same on every level: smoke, dust, fog, view distance, trees, bushes, walls, holes, tracers.
// Loaded right after controls.js, before everything that asks.
(function(A){'use strict';
const LV={
 // lines: height of the picture on a phone (puppet and clay look). smooth: samples for soft edges. bump: small bumps in the surfaces
 // shade: real shadows, size of their picture, how far they reach. blob: soft dark patch under men and tanks where there are no real shadows
 // full: carved men with every detail, within fullNear metres. men: from here on the simple man. carvedPic, tankFar (pixels of height): pictures and far model
 // grass: share of the small plants and stones near you (scenery.js)
 // near, mid: metres for trim on houses and other decoration that hides nobody
 low:{lines:540,smooth:2,bump:false,shade:0,reach:0,blob:true,full:4,fullNear:9,men:26,carvedPic:512,tankFar:90,near:30,mid:100,grass:.55},
 med:{lines:720,smooth:4,bump:true,shade:1024,reach:50,blob:false,full:6,fullNear:11,men:48,carvedPic:1024,tankFar:60,near:60,mid:220,grass:1},
 high:{lines:1080,smooth:4,bump:true,shade:2048,reach:70,blob:false,full:10,fullNear:14,men:60,carvedPic:1024,tankFar:46,near:110,mid:360,grass:1.25}},
 O=['low','med','high'],NAME={low:'Low',med:'Medium',high:'High'};
// the same for everybody
const SAME={far:1050,wx:'med'};
const sel=()=>A.sel||{};let chip=null;
const Q=A.Q={LV,SAME,names:NAME,order:O};
for(const k of Object.keys(LV.low))Object.defineProperty(Q,k,{get:()=>(LV[sel().q]||LV.med)[k],enumerable:true});
// Phones start on low except with the very newest chips; iPhones don't say which chip they have, so low. Anyone can pick another level.
// ---------- automatic: by the graphics chip, one step lower for the next match when this one couldn't keep up ----------
Q.gpu=()=>{if(chip!==null)return chip;chip='';try{const c=document.createElement('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');if(g){const x=g.getExtension('WEBGL_debug_renderer_info');chip=String(x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER));const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext()}}catch(e){}return chip};
Q.guess=(g,phone)=>phone?(/Adreno.*\b(8[3-9]\d)\b|Immortalis-G9\d\d|Xclipse 9[5-9]\d/i.test(g)?'med':'low')
 :'med'; // no PC starts on High: 19.2 ms against a limit of 16.7 on an RTX 3080 Ti (2027-01-02 03:05Z, busy PC). Look again after a clean run
// a phone or tablet by its chip or name, not by fingers or mouse: a pen, a mouse or "desktop site" doesn't make it a PC
Q.mobile=()=>{const n=navigator,g=Q.gpu();return !!(n.userAgentData&&n.userAgentData.mobile)||/Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent||'')||/\b(Adreno|Mali|Immortalis|Xclipse|PowerVR|Maleoon)\b/i.test(g)&&!/Direct3D|D3D/i.test(g)||/Mac/.test(n.platform||'')&&n.maxTouchPoints>1};
Q.auto=()=>{const k=Q.guess(Q.gpu(),Q.mobile()),i=Math.max(0,O.indexOf(k)-(sel().qDrop|0));return O[i]};
// the player's pick: low, med, high, or auto
Q.pick=k=>{const s=sel();delete s.qDrop;if(k==='auto'){s.qSet=false;s.q=Q.auto()}else{s.qSet=true;s.q=k}bad=0};
Q.chips=()=>{const s=sel();return `<button class="chip${s.qSet?'':' on'}" data-q="auto">Automatic${s.qSet?'':' ('+NAME[s.q]+')'}</button>`+O.map(k=>`<button class="chip${s.qSet&&s.q===k?' on':''}" data-q="${k}">${NAME[k]}</button>`).join('')};
// called about twice a second with the pictures a second and how far the sharpness is already down. Only notes it, the match itself goes on unchanged
let bad=0,hid=false;if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{hid=true;bad=0});
Q.watch=(fps,scale,floor)=>{if(hid){hid=false;return}const s=sel();if(s.qSet||s.q==='low'||A.range||A.crowd&&A.crowd.test)return;if(fps<Q.want()*.9&&scale<=floor+.02){if(++bad===24){s.qDrop=(s.qDrop|0)+1;if(A.saveSel)A.saveSel()}}else if(bad&&bad<24)bad--};
// sharpness goes down under this many pictures a second
Q.want=()=>Q.mobile()?28:42;
// ---------- the ground: only the tiles in sight. The sniper scope's own tiles (snipers.js), so shell holes are in them ----------
Q.ground=cam=>{const f=A.groundTiles;if(!f||!A.scene||!A.terrain)return;const g=f(A.scene);if(!g.big||g.big!==A.terrain||!g.t.length)return;if(!g.main){g.main=true;g.big.visible=false}if(g.big.visible)return;
 for(const t of g.t){if(!t.visible)t.visible=true;if(t.material!==g.big.material)t.material=g.big.material}};
// ---------- soft dark patches where there are no real shadows, so nobody floats ----------
let B=null;function blob(){const T=window.THREE,n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x-31.5,y-31.5)/31.5,k=Math.max(0,1-r);d[(y*n+x)*4+3]=k*k*(3-2*k)*255}
 const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);
 const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:t,color:0,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),160);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.renderOrder=0.5;m.count=0;m.raycast=()=>{};return{m,M:new T.Matrix4(),q:new T.Quaternion(),q2:new T.Quaternion(),p:new T.Vector3(),s:new T.Vector3(),up:new T.Vector3(0,1,0),n:new T.Vector3(),sc:null}}
Q.patches=cam=>{const on=Q.blob&&A.LOOK&&A.LOOK.mode>0&&!A.HEADLESS;if(!on){if(B)B.m.count=0;return}if(!B)B=blob();if(B.sc!==A.scene){B.sc=A.scene;A.scene.add(B.m)}
 const c=cam.matrixWorld.elements,cx=c[12],cz=c[14];let n=0;const put=(x,z,w,l,yaw)=>{if(n>=160)return;const e=.35,h=A.H(x,z),a=A.H(x+e,z)-h,b=A.H(x,z+e)-h;B.n.set(-a/e,1,-b/e).normalize();B.q.setFromUnitVectors(B.up,B.n);B.q2.setFromAxisAngle(B.up,yaw);B.q.multiply(B.q2);B.p.set(x,h+.05,z);B.s.set(w,1,l);B.M.compose(B.p,B.q,B.s);B.m.setMatrixAt(n++,B.M)};
 for(const t of A.tanks){if(t.foot||!t.mesh||!t.pos||Math.hypot(t.pos.x-cx,t.pos.z-cz)>160)continue;const d=t.v&&t.v.dim||{L:6,W:3};put(t.pos.x,t.pos.z,d.W*1.55,d.L*1.35,t.mesh.rotation.y)}
 for(const s of A.inf){if(!s.mesh||!s.alive||s.ride||s.car||(s.lift||0)>.1||Math.hypot(s.x-cx,s.z-cz)>45||Math.abs((s.y||0)-A.H(s.x,s.z))>.35)continue;const f=s.engT>0&&!s.cov&&s.stance===2;put(s.x,s.z,f?1.1:.95,f?2.1:.95,s.mesh.rotation?s.mesh.rotation.y:0)}
 B.m.count=n;B.m.instanceMatrix.needsUpdate=true};
Q.frame=cam=>{Q.ground(cam);Q.patches(cam)};
})(window.AH=window.AH||{});
