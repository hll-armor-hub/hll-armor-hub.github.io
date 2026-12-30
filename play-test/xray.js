// The short look inside after a hit: the tank as an ink drawing on a manual page, the shell's way in, the fragments, and what they hit.
// realdmg.js calls A.REAL.show(view, mine); ui.js calls A.REAL.draw(renderer) after the picture. One small extra picture for a few seconds, nothing otherwise.
(function(A){'use strict';
const T=window.THREE,R=A.REAL;if(!R||!T)return;const V3=T.Vector3,D2R=Math.PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x;
const LIFE=3.7,IN=.55,CUT=.9,INK=0x2a2a22,PAPER=0xe4d9ba,COL={crew:0x5d6b3a,troops:0x5d6b3a,ammo:0xc89a2b,wet:0xc89a2b,mgammo:0xc89a2b,fuel:0xb0622a,diesel:0xb0622a,aux:0xb0622a},HIT=0xd3201a;
let S=null,cam,el,big,small,cur=null,ink={},scene,gl,cv,sw=0,sh=0;
const mb=(c,o)=>new T.MeshBasicMaterial(Object.assign({color:c,fog:false},o||{}));
function dom(){if(el)return;const st=document.createElement('style');st.textContent=`#xr{position:fixed;z-index:14;pointer-events:none;display:none;color:#23231c;font:18px/1.1 VT323,monospace;background:#e4d9ba;border:2px solid #2a2a22;box-shadow:0 0 0 3px #e4d9ba,0 4px 14px rgba(0,0,0,.5)}
#xr canvas{display:block;width:100%;border-bottom:1px solid #2a2a22}#xr u{position:absolute;left:8px;top:3px;text-decoration:none;font-size:18px}#xr i{display:block;font-style:normal;padding:4px 8px 6px}#xr em{display:block;font-style:normal;font-size:23px;line-height:1;color:#a3170f}#xr.bad em{color:#23231c}#xr small{display:block;font-size:16px;color:#4a4838;margin-top:2px}`;
 document.head.appendChild(st);el=document.createElement('div');el.id='xr';el.innerHTML='<canvas></canvas><u></u><i></i>';document.body.appendChild(el);cv=el.children[0];big=el.children[1];small=el.children[2];
 gl=new T.WebGLRenderer({canvas:cv,antialias:true});gl.setClearColor(PAPER,1)} // its own little picture, so it stays sharp under the PS1 look
// the tank's own model as thin glass with ink edges, made once per kind of tank
function glass(key,v){if(ink[key])return ink[key];const m=A.buildTank(key,v),skin=mb(0x6d6a50,{transparent:true,opacity:.1,depthWrite:false}),line=new T.LineBasicMaterial({color:INK,transparent:true,opacity:.34,fog:false}),L=[];m.g.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints)L.push(o)});
 for(const o of L){if(!o.isMesh||o.isInstancedMesh){o.visible=false;continue}o.material=skin;o.castShadow=o.receiveShadow=false;try{const e=new T.LineSegments(new T.EdgesGeometry(o.geometry,38),line);e.raycast=()=>{};o.add(e)}catch(x){}}
 return ink[key]=m}
const bodyG=(()=>{const a=new T.CylinderGeometry(.2,.17,.55,8),b=new T.SphereGeometry(.13,8,6);return {a,b}})();
function partMesh(p,view){const g=new T.Group(),hit=view.parts.has(p.i),crew=p.crew||p.k==='troops',c=new T.Color(crew?COL.crew:COL[p.k]||0x85867a),m=mb(c,{transparent:true,opacity:crew?.95:hit?.9:.5});
 if(crew){const a=new T.Mesh(bodyG.a,m),b=new T.Mesh(bodyG.b,m);b.position.y=.42;g.add(a,b)}else{const G=new T.BoxGeometry(p.b.x*2,p.b.y*2,p.b.z*2);g.add(new T.Mesh(G,m));g.add(new T.LineSegments(new T.EdgesGeometry(G),new T.LineBasicMaterial({color:INK,transparent:true,opacity:.75,fog:false})))}
 g.position.copy(p.c);g.userData={m,c:c.clone(),hit};return g}
function free(o){o.traverse(q=>{if(q.geometry&&q.geometry!==bodyG.a&&q.geometry!==bodyG.b)q.geometry.dispose();if(q.material)q.material.dispose()})}
R.show=function(view,mine){if(!A.renderer||A.HEADLESS)return;dom();if(cur&&!cur.off&&cur.t<1.1&&cur.good&&!view.good)return;end();
 scene=scene||new T.Scene();cam=cam||new T.PerspectiveCamera(30,1.6,.5,60);const G=R.geo({key:view.key,v:view.v,Z:A.tanks.length?(A.tanks.find(t=>t.key===view.key)||{}).Z:null}),m=glass(view.key,view.v),Z=(A.tanks.find(t=>t.key===view.key)||A.player).Z;
 const g=new T.Group(),live=new T.Group(),tu=new T.Group();m.tu.rotation.set(0,view.tur,0);if(m.gp)m.gp.rotation.x=0;tu.position.set(0,Z.turY,Z.turZ);tu.rotation.y=view.tur;live.add(tu);const P=[];for(const p of G.parts){const q=partMesh(p,view);(p.f==='hull'?live:tu).add(q);P.push(q)}
 const d=view.ld.clone().normalize(),at=view.lp.clone();
 // shell and its line, fragments
 const cal=.11,shell=new T.Group();{const a=new T.Mesh(new T.CylinderGeometry(cal,cal,.42,10),mb(0x33332c)),b=new T.Mesh(new T.ConeGeometry(cal,.28,10),mb(HIT));b.position.y=.35;shell.add(a,b);shell.quaternion.setFromUnitVectors(new V3(0,1,0),d)}live.add(shell);
 const way=new T.Line(new T.BufferGeometry().setFromPoints([at,at]),new T.LineBasicMaterial({color:HIT,fog:false,depthTest:false}));live.add(way);const n=view.rays.length,fa=new Float32Array(n*6),fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fa,3));const frag=new T.LineSegments(fg,new T.LineBasicMaterial({color:0xe0541a,transparent:true,opacity:.95,fog:false,depthTest:false}));frag.frustumCulled=way.frustumCulled=false;live.add(frag);
 const ring=new T.Mesh(new T.RingGeometry(.16,.24,20),mb(HIT,{side:T.DoubleSide,depthTest:false}));ring.position.copy(at);live.add(ring);
 const boom=view.burst?new T.Mesh(new T.SphereGeometry(.32,10,8),mb(0xff9a2e,{transparent:true,opacity:0,depthTest:false})):null;if(boom){boom.position.copy(view.burst);live.add(boom)}
 g.add(m.g,live);m.g.position.set(0,0,0);m.g.rotation.set(0,0,0);scene.add(g);
 // looked at from the side the shell came from
 const a=Math.atan2(-d.x,-d.z),s=Math.sin(a)>=0?1:-1,c=new V3(0,Z.turY*.72,0),L=view.v.dim.L,ya=a+(Math.abs(Math.sin(a))<.75?s*.95:(Math.cos(a)>=0?-1:1)*s*.45);
 cur={view,g,live,m,P,shell,way,frag,fa,ring,boom,d,at,t:0,good:view.good,ya,c,dist:L*1.8,mine};{const me=cur;setTimeout(()=>{if(cur===me)end()},LIFE*1000+250)} // gone after about 4 seconds, whatever draws the picture

 el.className=view.good?'':'bad';big.textContent=`${mine?'YOUR ':''}${view.name.toUpperCase()}`;small.innerHTML='';const e=document.createElement('em');e.textContent=view.big;small.append(e);if(view.small&&view.small!==view.sum){const q=document.createElement('span');q.textContent=view.small;small.append(q)}if(view.sum){const q=document.createElement('small');q.textContent=view.sum;small.append(q)}el.style.display='block'};
function end(){if(!cur)return;scene.remove(cur.g);cur.g.remove(cur.m.g);free(cur.live);cur=null;if(el)el.style.display='none'}R.hide=end;
let last=0;const hot=new T.Color(HIT),dk=new T.Color(0x7a120d);
R.draw=function(r){const now=performance.now()/1000,dt=Math.min(.2,now-last);last=now;if(!cur)return;const q=cur,W=innerWidth,H=innerHeight;q.t+=dt;if(q.t>LIFE||!R.on){end();return}
 const w=Math.round(clamp(W*.29,220,460)),h=Math.round(w*.6);if(w!==sw||h!==sh){sw=w;sh=h;gl.setPixelRatio(Math.min(2,devicePixelRatio||1));gl.setSize(w,h,false);cv.style.height=h+'px'}
 el.style.width=w+'px';el.style.left=W-w-14+'px';el.style.top=Math.max(8,Math.min(Math.min(H*.34,210)+72,H-h-96))+'px'; // under the small map and the replay button
 // the story: the shell flies in, goes through slowly, fragments spread, the struck parts light up
 const t=q.t,vw=q.view,k=clamp(t/IN,0,1),thru=!!vw.path,j=clamp((t-IN)/(CUT-IN+.35),0,1),end3=thru?vw.path[1]:null,p=q.shell.position;
 if(k<1)p.copy(q.at).addScaledVector(q.d,-(1-k)*6-.3);else if(thru)p.copy(q.at).lerp(end3,j);else if(vw.off)p.copy(q.at).addScaledVector(vw.off,j*5);else p.copy(q.at).addScaledVector(q.d,-.3);
 if(k>=1&&!thru&&vw.off)q.shell.quaternion.setFromUnitVectors(new V3(0,1,0),vw.off);q.shell.visible=!(thru&&vw.burst&&j>=1);
 {const a=q.way.geometry.attributes.position;const b=q.at.clone().addScaledVector(q.d,-5);a.setXYZ(0,b.x,b.y,b.z);a.setXYZ(1,p.x,p.y,p.z);if(k>=1&&vw.off){a.setXYZ(0,q.at.x,q.at.y,q.at.z)}a.needsUpdate=true}
 const f=clamp((t-IN-.12)/.55,0,1),e=1-(1-f)*(1-f);for(let i=0;i<vw.rays.length;i++){const a=vw.rays[i],o=i*6;q.fa[o]=a[0];q.fa[o+1]=a[1];q.fa[o+2]=a[2];q.fa[o+3]=a[0]+(a[3]-a[0])*e;q.fa[o+4]=a[1]+(a[4]-a[1])*e;q.fa[o+5]=a[2]+(a[5]-a[2])*e}q.frag.geometry.attributes.position.needsUpdate=true;q.frag.visible=f>0;q.frag.material.opacity=.8-.45*clamp((t-1.8)/1,0,1);
 q.ring.visible=k>=1;if(q.boom)q.boom.material.opacity=f>0?Math.max(0,.75-(t-IN-.12)*1.3):0;
 for(const m of q.P){const u=m.userData;if(u.hit&&t>IN+.45){const b=Math.max(0,1-(t-IN-.45)*.8)*(.5+.5*Math.sin(t*16));u.m.color.copy(dk).lerp(hot,.45+.55*b);u.m.opacity=.97}}
 const ya=q.ya+Math.sin(t*.5)*.12;cam.position.set(q.c.x+Math.sin(ya)*q.dist,q.c.y+q.dist*.34,q.c.z+Math.cos(ya)*q.dist);cam.lookAt(q.c);cam.aspect=w/h;cam.updateProjectionMatrix();q.ring.lookAt(cam.position);
 gl.render(scene,cam)};
{const l=A.toLobby;if(l)A.toLobby=function(){end();return l.apply(this,arguments)}}
})(window.AH);
