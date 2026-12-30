// Tank interior: the view from the commander's seat inside the player's own tank (Sherman and Panzer IV layouts).
// Original low-poly work after public photos and drawings of the real fighting compartments; no game's assets are used.
// Lighting is baked into vertex colours (a warm dome lamp, daylight from the open hatch, periscope glow), so the
// interior adds no scene lights and stays dim whatever the sun does outside. Unlit materials keep it cheap on phones.
// Group space: origin at the turret ring centre (hull roof level), +z forward, y up, metres. Real handedness: the
// tank's right side is -x (seen from inside looking along +z).
window.AH=window.AH||{};
(function(A){
const T=THREE,PI=Math.PI;
const US=['m26','m4','j75','j76','m5','grey','m105','calliope'],GER=['kingtiger','pz4','panther','tiger','luchs','puma','brumm','pz3n'];
// ---------- builder: triangles + per-triangle baked colour ----------
function B(L){this.p=[];this.c=[];this.L=L;this.M=new T.Matrix4();this.st=[]}
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_n=new T.Vector3(),_o=new T.Vector3();
B.prototype.push=function(x,y,z,rx,ry,rz,sc){this.st.push(this.M.clone());_e.set(rx||0,ry||0,rz||0);_q.setFromEuler(_e);_v.set(x,y,z);_s.setScalar(sc||1);this.M.multiply(_m.compose(_v,_q,_s));return this};
B.prototype.pop=function(){this.M=this.st.pop();return this};
// o: {e:1 emissive (no bake), inw:1 flip faces inward, off:Vector3 rest offset of this mesh in group space (for baking)}
B.prototype.geo=function(g0,col,x,y,z,rx,ry,rz,sx,sy,sz,o){o=o||{};const g=g0.index?g0.toNonIndexed():g0.clone();
 _e.set(rx||0,ry||0,rz||0);_q.setFromEuler(_e);_v.set(x||0,y||0,z||0);_s.set(sx||1,sy||1,sz||1);_m.compose(_v,_q,_s);g.applyMatrix4(_m);g.applyMatrix4(this.M);
 const P=g.attributes.position.array,cc=new T.Color(col);
 for(let i=0;i<P.length;i+=9){_a.fromArray(P,i);_b.fromArray(P,i+3);_c.fromArray(P,i+6);if(o.inw){const t=_b.clone();_b.copy(_c);_c.copy(t)}
  this.p.push(_a.x,_a.y,_a.z,_b.x,_b.y,_b.z,_c.x,_c.y,_c.z);
  if(o.e){for(let k=0;k<3;k++)this.c.push(cc.r,cc.g,cc.b);continue}
  _n.subVectors(_c,_b).cross(_o.subVectors(_a,_b)).normalize();const off=o.off||this.off;
  for(const q of[_a,_b,_c]){_o.copy(q);if(off)_o.add(off);const l=light(this.L,_o,_n);this.c.push(cc.r*l[0],cc.g*l[1],cc.b*l[2])}} // per-vertex light, flat normal
 return this};
const BOX=new T.BoxGeometry(1,1,1),cylC={};
function cylG(n,k,open,ts,tl){const key=n+'_'+k+'_'+(open?1:0)+'_'+(ts||0)+'_'+(tl||0);return cylC[key]||(cylC[key]=new T.CylinderGeometry(k,1,1,n,1,!!open,ts||0,tl||PI*2))}
B.prototype.box=function(w,h,d,col,x,y,z,rx,ry,rz,o){return this.geo(BOX,col,x,y,z,rx,ry,rz,w,h,d,o)};
B.prototype.cyl=function(r,h,n,col,x,y,z,rx,ry,rz,o){o=o||{};return this.geo(cylG(n,o.k===undefined?1:o.k,o.open,o.ts,o.tl),col,x,y,z,rx,ry,rz,r,h,r,o)};
B.prototype.quad=function(w,h,col,x,y,z,rx,ry,rz,o){return this.geo(PLANE,col,x,y,z,rx,ry,rz,w,h,1,o)};
const PLANE=new T.PlaneGeometry(1,1),DISC=new T.CircleGeometry(1,6);
B.prototype.disc=function(r,col,x,y,z,rx,ry,rz,o){return this.geo(DISC,col,x,y,z,rx,ry,rz,r,r,1,o)};
B.prototype.tris=function(){return this.p.length/9};
B.prototype.mesh=function(mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
 const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=1;return m};
// ---------- baked light ----------
function light(L,p,n){let r=L.amb[0],g=L.amb[1],b=L.amb[2];
 for(const s of L.lamps){const dx=s.p[0]-p.x,dy=s.p[1]-p.y,dz=s.p[2]-p.z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1;
  let nl=(n.x*dx+n.y*dy+n.z*dz)/d;nl=s.wrap?(nl+s.wrap)/(1+s.wrap):nl;if(nl<=0)continue;
  if(s.dir&&dy/d<s.dir)nl*=Math.max(0,(dy/d+1)/(s.dir+1))**3; // hatch light comes from above
  const f=s.i*nl/(1+d2*s.k);r+=s.c[0]*f;g+=s.c[1]*f;b+=s.c[2]*f}
 const mx=1.15;return [Math.min(r,mx),Math.min(g,mx),Math.min(b,mx)]}
// ---------- props ----------
function shell(b,col,x,y,z,rx,ry,rz,o,tip){ // 75 mm round along local +y: brass case + projectile
 b.push(x,y,z,rx,ry,rz);b.cyl(0.042,0.36,6,0x9c7f3c,0,0.18,0,0,0,0,o);b.cyl(0.039,0.24,6,col,0,0.48,0,0,0,0,Object.assign({k:0.55},o||{}));if(tip)b.cyl(0.022,0.06,5,tip,0,0.62,0,0,0,0,Object.assign({k:0.2},o||{}));b.pop()}
function rackBases(b,nx,ny,sp,x,y,z,ry,frame){ // rounds stored lying down, bases facing the crew (local +z)
 b.push(x,y,z,0,ry,0);b.box(nx*sp+0.06,ny*sp+0.06,0.5,frame,0,0,-0.26);
 b.box(nx*sp+0.06,ny*sp+0.06,0.02,0x23221d,0,0,-0.012);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)b.disc(0.042,(i+j)%3?0xa8883f:0x8a6d30,(i-(nx-1)/2)*sp,(j-(ny-1)/2)*sp,0.004);
 for(let j=0;j<=ny;j++)b.box(nx*sp+0.06,0.015,0.03,frame,0,(j-ny/2)*sp,0.01);b.pop()}
function scope(b,fx,x,y,z,glass){ // roof periscope: housing hanging under the roof, glowing lower window, light falling below
 b.box(0.17,0.2,0.12,0x3a3a34,x,y-0.1,z);b.quad(0.13,0.07,glass,x,y-0.21,z+0.02,PI/2,0,0,{e:1});b.quad(0.13,0.06,glass,x,y-0.16,z-0.061,0,PI,0,{e:1});
 fx.beam(x,y-0.22,z+0.02,0.06,0.34,0.75,glass)}
// person made of boxes like the game's infantry; local frame at the hip joint, facing +z
function person(b,u,pose,x,y,z,ry,sc){b.push(x,y,z,0,ry||0,0,sc);const U=u.uni,P=u.pants,S=u.skin,H=u.hat;
 if(pose==='seat'){for(const s of[-1,1]){b.box(0.16,0.15,0.44,P,s*0.1,0,0.18);b.box(0.14,0.42,0.15,P,s*0.1,-0.22,0.4);b.box(0.15,0.09,0.26,0x2a2219,s*0.1,-0.45,0.46)}}
 if(pose==='drive'){for(const s of[-1,1]){b.box(0.16,0.15,0.44,P,s*0.1,0,0.18);b.box(0.14,0.46,0.15,P,s*0.1,-0.13,0.6,-1.0,0,0);b.box(0.15,0.09,0.26,0x2a2219,s*0.1,-0.27,0.85)}}
 b.box(0.42,0.5,0.25,U,0,0.3,0,-0.08,0,0);b.box(0.44,0.07,0.27,u.belt,0,0.07,0);
 for(const s of[-1,1]){b.box(0.12,0.3,0.13,U,s*0.27,0.4,0.08,-0.7,0,0);b.box(0.11,0.11,0.3,U,s*0.25,0.33,0.3);b.box(0.09,0.09,0.09,S,s*0.24,0.33,0.47)}
 b.box(0.1,0.08,0.1,S,0,0.59,0);b.box(0.2,0.22,0.22,S,0,0.73,0.01);hat(b,u,0,0.73,0.01);b.pop()}
function hat(b,u,x,y,z){if(u.us){b.box(0.25,0.13,0.27,u.hat,x,y+0.12,z);b.box(0.27,0.05,0.29,u.hat,x,y+0.07,z);for(const s of[-1,1])b.box(0.04,0.13,0.12,u.hat,x+s*0.125,y-0.01,z)} // M1938 tanker helmet + ear flaps
 else{b.box(0.23,0.08,0.25,u.hat,x,y+0.12,z);b.box(0.21,0.05,0.2,u.hat,x,y+0.18,z+0.01);for(const s of[-1,1])b.box(0.03,0.08,0.08,0x2e2e2e,x+s*0.115,y+0.01,z)} // side cap + headphones
}
// ---------- additive light beams (periscopes, vision slits) ----------
function FX(){this.p=[];this.c=[]}
FX.prototype.beam=function(x,y,z,r0,r1,len,col,rx,rz){const g=cylG(6,1,1).toNonIndexed().clone();const P=g.attributes.position.array;const cc=new T.Color(col);
 const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,0,rz||0)),new T.Vector3(1,1,1));
 for(let i=0;i<P.length;i+=3){const t=0.5-P[i+1];const r=r0+(r1-r0)*t;_v.set(P[i]*r,-t*len,P[i+2]*r).applyMatrix4(m);this.p.push(_v.x,_v.y,_v.z);const f=0.16*(1-t)*(1-t);this.c.push(cc.r*f,cc.g*f,cc.b*f)}};
FX.prototype.mesh=function(mat){if(!this.p.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=2;return m};
// ---------- roof with hatch holes (ShapeGeometry, rotated into the xz plane, facing down) ----------
function roof(b,outline,holes,y,col){const sh=new T.Shape(outline.map(q=>new T.Vector2(q[0],q[1])));
 for(const h of holes){const p=new T.Path();p.absarc(h[0],h[1],h[2],0,PI*2,false);sh.holes.push(p)}
 const g=new T.ShapeGeometry(sh,4);b.geo(g,col,0,y,0,PI/2,0,0)}
// hull roof around the turret ring: grid of plates with the ring hole, plus a collar plate (robust, no triangulation)
function roofGrid(b,x0,x1,z0,z1,cell,hole,y,col){const nx=Math.ceil((x1-x0)/cell),nz=Math.ceil((z1-z0)/cell),dx=(x1-x0)/nx,dz=(z1-z0)/nz;
 const out=(x,z)=>Math.hypot(x-hole[0],z-hole[1])>hole[2];
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const ax=x0+i*dx,az=z0+j*dz;if(out(ax,az)&&out(ax+dx,az)&&out(ax,az+dz)&&out(ax+dx,az+dz))b.quad(dx,dz,col,ax+dx/2,y,az+dz/2,PI/2,0,0)}
 b.geo(new T.RingGeometry(hole[2],hole[2]+cell*1.5,16,1),col,hole[0],y-0.004,hole[1],PI/2,0,0)}
// ---------- the loader: animated parts ----------
function makeLoader(u,o){ // returns {g,torso,arms,shell}; o: feet pos, idle yaw (to breech), rack yaw
 const g=new T.Group();g.position.set(o.x,o.y,o.z);g.rotation.y=o.yaw;g.scale.setScalar(o.sc||1);const L=o.L;const off=new T.Vector3(o.x,o.y+1,o.z);
 const lb=new B(L);lb.off=off;for(const s of[-1,1]){lb.box(0.16,0.85,0.18,u.pants,s*0.11,0.43,0,0,0,0,{off});lb.box(0.16,0.1,0.28,0x2a2219,s*0.11,0.05,0.05,0,0,0,{off})}
 g.add(lb.mesh(o.mat));
 const torso=new T.Group();torso.position.y=0.9;g.add(torso);const tb=new B(L);tb.off=off;
 tb.box(0.44,0.55,0.26,u.uni,0,0.3,0,0,0,0,{off});tb.box(0.46,0.07,0.28,u.belt,0,0.05,0,0,0,0,{off});tb.box(0.1,0.08,0.1,u.skin,0,0.6,0,0,0,0,{off});tb.box(0.2,0.22,0.22,u.skin,0,0.73,0.01,0,0,0,{off});
 hat(tb,u,0,0.73,0.01);torso.add(tb.mesh(o.mat));
 const arms=new T.Group();arms.position.set(0,0.48,0.02);torso.add(arms);const ab=new B(L);ab.off=off;
 for(const s of[-1,1]){ab.box(0.12,0.12,0.5,u.uni,s*0.25,0,0.22,0,0,0,{off});ab.box(0.1,0.1,0.1,u.skin,s*0.21,-0.01,0.5,0,0,0,{off})}
 arms.add(ab.mesh(o.mat));
 const sd=o.sd||1,sb=new B(L);sb.off=off;shell(sb,o.proj,0,0,0,0,0,-sd*PI/2,null,o.tip); // along local +x (sd=-1: -x) so it points down the bore
 const sm=sb.mesh(o.mat);sm.position.set(-0.45*sd,-0.02,0.52);sm.visible=false;arms.add(sm);
 return {g,torso,arms,shell:sm,sd,tris:lb.tris()+tb.tris()+ab.tris()+sb.tris()}}
// ---------- layouts ----------
const UNI={US:{us:1,uni:0x6b6448,pants:0x5a5a40,belt:0x4a4030,skin:0xb98d6c,hat:0x3e3123},
 GER:{us:0,uni:0x2c2d31,pants:0x2a2b2f,belt:0x1e1c1a,skin:0xb98d6c,hat:0x26272b}};
function sherman(v,mats){const S=-1; // right side sign
 const tr=0.86,th=0.84,piv=new T.Vector3(0,0.42,1.0),hx=-0.36,hz=-0.22;
 const LT={amb:[0.13,0.125,0.11],lamps:[{p:[0.15,0.78,-0.42],c:[1,0.78,0.5],i:0.5,k:2.2,wrap:0.5},{p:[hx,1.15,hz],c:[0.85,0.9,1],i:1.15,k:1.3,wrap:0.15,dir:0.2},{p:[0,-0.12,1.25],c:[1,0.8,0.55],i:0.35,k:2.5,wrap:0.5}]};
 const LH={amb:LT.amb,lamps:[{p:[0,-0.12,1.25],c:[1,0.8,0.55],i:0.4,k:2.2,wrap:0.5},{p:[0,0.9,-0.2],c:[0.85,0.9,1],i:0.5,k:0.6,wrap:0.2},{p:[0.15,0.6,-0.4],c:[1,0.78,0.5],i:0.3,k:1.5,wrap:0.5}]};
 const WALL=0xa29c8a,FLOOR=0x3c3a33,OD=0x4b4f36,STEEL=0x47463f,DK=0x26251f,GL=0xbfd0d4;
 const t=new B(LT),h=new B(LH),fx=new FX(),fxh=new FX(),u=UNI.US;
 // --- hull (stays put while the turret turns) ---
 h.box(1.8,0.04,3.5,FLOOR,0,-1.08,0.42);for(const s of[-1,1]){h.box(0.04,0.56,3.5,WALL,s*0.9,-0.8,0.42);h.box(0.36,0.04,3.0,WALL,s*1.07,-0.52,0.3);h.box(0.04,0.52,3.0,WALL,s*1.25,-0.26,0.3)}
 roofGrid(h,-1.27,1.27,-1.32,1.02,0.4,[0,0,0.9],0.0,WALL); // hull roof around the turret ring
 h.box(1.84,0.04,1.42,WALL,0,-0.36,1.56,0.56,0,0);h.box(1.84,0.4,0.04,WALL,0,-0.9,2.12); // glacis (inside), lower nose
 h.box(2.5,1.1,0.04,0x8e8a7c,0,-0.54,-1.32);h.box(0.6,0.5,0.03,0x77736a,0.3,-0.6,-1.29); // engine firewall + access door
 for(const s of[-1,1])h.cyl(0.07,0.55,6,0xa0382c,s*0.75,-0.8,-1.2); // CO2 bottles
 h.box(0.62,0.5,0.62,OD,0,-0.82,1.78);h.cyl(0.3,0.62,8,OD,0,-0.57,1.78,0,0,PI/2,{k:1}); // transmission + final drive housing
 h.box(0.26,0.22,2.6,OD,0,-0.96,0.2); // propeller shaft tunnel
 // driver (left) and bow gunner (right)
 for(const s of[1,-1]){const x=s*0.5;h.box(0.4,0.1,0.4,0x3a3328,x,-0.92,0.98);h.box(0.4,0.42,0.08,0x3a3328,x,-0.58,0.76);
  h.box(0.36,0.04,0.42,0x5a5648,x,0.01,0.9);scope(h,fxh,x,0.0,0.93,GL)}
 for(const s of[-1,1])h.box(0.04,0.5,0.04,DK,0.5+s*0.12,-0.85,1.35,-0.4,0,0); // steering levers
 h.box(0.06,0.32,0.5,0x2e2d28,0.86,-0.45,1.3);for(let i=0;i<4;i++)h.cyl(0.035,0.02,8,0xd8d2b8,0.83,-0.4-(i%2)*0.12,1.15+Math.floor(i/2)*0.22,0,0,PI/2,{e:1}); // instrument panel
 person(h,u,'drive',0.5,-0.82,0.95,0,0.92);person(h,u,'drive',-0.5,-0.82,0.95,0,0.92);
 h.box(0.1,0.12,0.5,DK,-0.5,-0.35,1.6,0.25,0,0);h.box(0.05,0.05,0.5,DK,-0.5,-0.33,1.95,0.25,0,0);h.box(0.12,0.16,0.22,OD,-0.5,-0.52,1.5); // bow .30 cal + ammo box
 rackBases(h,3,4,0.1,1.1,-0.28,-0.3,-PI/2,OD);rackBases(h,3,4,0.1,1.1,-0.28,0.25,-PI/2,OD);rackBases(h,3,4,0.1,-1.1,-0.28,-0.5,PI/2,OD); // sponson racks
 h.box(0.12,0.06,0.12,0xffe2a0,0,-0.03,1.28,0,0,0,{e:1});
 // --- turret ---
 t.cyl(tr,th,12,WALL,0,th/2,0,0,0,0,{open:1,inw:1,ts:PI+0.62,tl:2*PI-1.24}); // turret wall, rear opening into the bustle
 t.cyl(tr+0.03,0.08,14,DK,0,0.02,0,0,0,0,{open:1,inw:1}); // turret ring
 for(const s of[-1,1])t.box(0.04,th,0.42,WALL,s*0.5,th/2,-0.9);t.box(1.04,th,0.04,WALL,0,th/2,-1.1);t.box(1.04,0.04,0.42,WALL,0,0.03,-0.9); // bustle
 roof(t,[...Array(13)].map((_,i)=>{const a=PI+0.62+i*(2*PI-1.24)/12;return [Math.sin(a)*tr*1.01,Math.cos(a)*tr*1.01]}).concat([[0.52,-1.12],[-0.52,-1.12]]),[[hx,hz,0.29]],th,WALL);
 t.cyl(0.31,0.16,10,0x58564c,hx,th+0.08,hz,0,0,0,{open:1,inw:1}); // hatch rim
 t.cyl(0.3,0.04,10,0x59603a,hx,th+0.2,hz-0.32,PI/2-0.25,0,0); // open hatch lid, standing up behind
 t.box(0.5,0.03,0.5,0x5a5648,0.4,th-0.02,-0.1);scope(t,fx,0.42,th,0.32,GL);scope(t,fx,-0.38,th,0.42,GL); // loader hatch, loader + gunner periscopes
 t.box(0.7,0.32,0.3,OD,0,0.24,-0.92);t.box(0.7,0.03,0.34,DK,0,0.07,-0.92);for(let i=0;i<5;i++)t.box(0.06,0.04,0.02,i<2?0xe0c070:0xcfcab0,-0.22+i*0.11,0.3,-0.765,0,0,0,{e:i<2}); // SCR-508 radio + dials
 t.box(0.12,0.05,0.12,0xffe2a0,0.15,th-0.03,-0.42,0,0,0,{e:1}); // dome lamp
 // turret basket
 t.cyl(tr-0.02,0.04,14,0x34322c,0,-1.0,0);for(let i=0;i<6;i++){const a=(i+0.5)/6*PI*2;t.box(0.03,1.0,0.03,DK,Math.sin(a)*(tr-0.04),-0.5,Math.cos(a)*(tr-0.04))}
 for(const y of[-0.45,-0.05])t.cyl(tr-0.04,0.025,10,DK,0,y,0,0,0,0,{open:1,inw:1,ts:PI/2.6,tl:2*PI-PI/1.3});
 t.cyl(tr-0.04,0.4,14,0x5d5b50,0,-0.78,0,0,0,0,{open:1,inw:1,ts:PI*0.6,tl:PI*0.8}); // rear guard screen
 // commander, gunner seats; gunner
 t.box(0.3,0.06,0.3,0x3a3328,hx,0.0,-0.4);t.box(0.04,1.0,0.04,DK,hx,-0.5,-0.4);t.box(0.3,0.06,0.28,0x3a3328,-0.42,-0.56,0.22);t.box(0.04,0.44,0.04,DK,-0.42,-0.8,0.22);
 person(t,u,'seat',-0.42,-0.47,0.28,0);
 t.cyl(0.1,0.03,8,DK,-0.25,-0.05,0.38,0,0,PI/2);t.cyl(0.09,0.03,8,DK,-0.55,0.0,0.5,PI/2,0,0); // elevation, traverse wheels
 // ready rack on the basket floor (behind the loader) + MG ammo, Thompson
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){t.cyl(0.039,0.18,5,0x3c3f34,0.36+i*0.1,-0.5,-0.48-j*0.1,0,0,0,{k:0.5});t.disc(0.04,0x9c7f3c,0.36+i*0.1,-0.595,-0.48-j*0.1,-PI/2,0,0)}t.box(0.46,0.4,0.26,OD,0.51,-0.8,-0.53);
 t.box(0.1,0.18,0.28,OD,0.82,0.28,0.2,0,0.3,0);t.box(0.05,0.08,0.6,0x3a2c20,0.8,0.55,-0.2,0,0.25,0);
 // --- gun (elevates with the barrel) ---
 const gun=new T.Group();gun.position.copy(piv);const gb=new B(LT),rb=new B(LT),off=piv;
 gb.box(0.62,0.5,0.26,OD,0,0,0.0,0,0,0,{off});gb.box(0.1,0.12,0.46,DK,-0.23,0.02,-0.3,0,0,0,{off});gb.box(0.1,0.14,0.2,OD,-0.23,-0.14,-0.25,0,0,0,{off}); // gun shield, coax .30 + ammo can
 for(const s of[-1,1])gb.box(0.03,0.26,0.75,0x55534a,s*0.25,-0.04,-0.75,0,0,0,{off});gb.box(0.53,0.03,0.03,0x55534a,0,0.08,-1.1,0,0,0,{off});gb.box(0.02,0.32,0.55,0x4a4a42,0.27,-0.06,-0.75,0,0,0,{off}); // recoil guard + deflector
 gb.cyl(0.032,0.6,6,DK,-0.3,0.08,-0.15,PI/2,0,0,{off});gb.box(0.07,0.07,0.08,DK,-0.3,0.08,-0.48,0,0,0,{off}); // M70 telescope
 rb.box(0.34,0.34,0.46,STEEL,0,0,-0.36,0,0,0,{off});rb.quad(0.12,0.12,0x0b0a09,0,0,-0.595,0,PI,0,{e:1});rb.box(0.06,0.06,0.3,STEEL,0.2,-0.12,-0.45,0,0,0,{off});
 for(const s of[-1,1])rb.cyl(0.05,0.62,6,0x3e3d37,s*0.1,0.21,-0.2,PI/2,0,0,{off});
 const gm=gb.mesh(mats.b);gun.add(gm);const rec=new T.Group();gun.add(rec);rec.add(rb.mesh(mats.b));
 const cb=new B(LT);cb.cyl(0.042,0.36,6,0x9c7f3c,0,0,0,0,0,0,{off});const casing=cb.mesh(mats.b);casing.visible=false;gun.add(casing);
 const ld=makeLoader(u,{sc:0.97,x:0.5,y:-1.0,z:0.2,yaw:-PI/2,L:LT,mat:mats.b,proj:0x3c3f34,tip:0x151515});
 return {t,h,fx,fxh,gun,rec,casing,ld,eye:new T.Vector3(hx,0.66,hz-0.02),piv,rackYaw:-PI,breechZ:-0.6,trisX:gb.tris()+rb.tris()+cb.tris()+ld.tris}}
function panzer4(v,mats){
 const th=0.8,piv=new T.Vector3(0,0.4,1.15),hx=0,hz=-0.82,tw=0.86;
 const LT={amb:[0.13,0.125,0.105],lamps:[{p:[-0.35,0.74,-0.1],c:[1,0.8,0.52],i:0.5,k:2.2,wrap:0.5},{p:[hx,1.15,hz],c:[0.85,0.9,1],i:1.15,k:1.3,wrap:0.15,dir:0.2},{p:[0,-0.12,1.4],c:[1,0.8,0.55],i:0.3,k:2.5,wrap:0.5}]};
 const LH={amb:LT.amb,lamps:[{p:[0,-0.12,1.4],c:[1,0.8,0.55],i:0.4,k:2.2,wrap:0.5},{p:[0,0.9,-0.6],c:[0.85,0.9,1],i:0.5,k:0.6,wrap:0.2},{p:[0.5,-0.2,2.1],c:[0.9,0.92,0.95],i:0.35,k:3,wrap:0.2}]};
 const WALL=0xaba283,FLOOR=0x3a3832,FG=0x55594f,STEEL=0x45443e,DK=0x24231f,GL=0xc6d2d2;
 const t=new B(LT),h=new B(LH),fx=new FX(),fxh=new FX(),u=UNI.GER;
 // --- hull ---
 h.box(2.0,0.04,3.7,FLOOR,0,-0.98,0.38);for(const s of[-1,1]){h.box(0.04,0.45,3.7,WALL,s*1.0,-0.76,0.38);h.box(0.26,0.04,3.4,WALL,s*1.12,-0.54,0.4);h.box(0.04,0.54,3.4,WALL,s*1.25,-0.27,0.4)}
 roofGrid(h,-1.27,1.27,-1.42,2.22,0.4,[0,0,0.88],0.0,WALL);
 h.box(2.5,1.0,0.04,WALL,0,-0.5,2.2); // vertical driver's plate
 h.box(2.5,1.0,0.04,0x8f8770,0,-0.5,-1.42); // firewall
 h.box(0.66,0.42,0.6,FG,0,-0.77,1.85);h.cyl(0.3,0.66,8,FG,0,-0.55,1.85,0,0,PI/2); // gearbox
 h.box(0.5,0.22,0.3,FG,-0.05,-0.24,1.85);h.box(0.5,0.18,0.28,FG,-0.05,-0.04,1.85);for(let i=0;i<4;i++)h.box(0.05,0.04,0.02,i%2?0xe8d090:0xd0c8b0,-0.22+i*0.12,-0.2,1.695,0,0,0,{e:1}); // FuG 5 radios + dials
 h.box(0.22,0.2,2.6,FG,0,-0.88,0.2); // shaft tunnel
 for(const s of[1,-1]){const x=s*0.52;h.box(0.4,0.1,0.38,0x2b2a26,x,-0.88,1.3);h.box(0.4,0.42,0.08,0x2b2a26,x,-0.5,1.1);h.box(0.4,0.04,0.45,0x5b5546,x,0.0,1.6)}
 h.quad(0.24,0.05,GL,0.52,-0.2,2.175,0,PI,0,{e:1});fxh.beam(0.52,-0.2,2.17,0.05,0.3,0.9,GL,PI/2,0); // driver's visor
 h.quad(0.12,0.05,GL,0.52,-0.02,1.6,PI/2,0,0,{e:1});fxh.beam(-0.52,-0.05,2.16,0.04,0.22,0.7,GL,PI/2,0);
 for(const s of[-1,1])h.box(0.04,0.5,0.04,DK,0.52+s*0.12,-0.75,1.62,-0.4,0,0);
 h.box(0.06,0.3,0.45,0x262622,0.95,-0.42,1.55);for(let i=0;i<4;i++)h.cyl(0.035,0.02,8,0xd8d2b8,0.92,-0.37-(i%2)*0.12,1.42+Math.floor(i/2)*0.22,0,0,PI/2,{e:1});
 person(h,u,'drive',0.52,-0.8,1.27,0,0.9);person(h,u,'drive',-0.52,-0.8,1.27,0,0.9);
 h.cyl(0.13,0.1,8,FG,-0.52,-0.25,2.15,PI/2,0,0);h.box(0.09,0.12,0.5,DK,-0.52,-0.27,1.85);h.box(0.12,0.12,0.12,0x5a4a30,-0.52,-0.4,1.75); // ball-mounted MG34
 rackBases(h,4,4,0.1,1.12,-0.3,-0.5,-PI/2,FG);rackBases(h,4,4,0.1,-1.12,-0.3,-0.6,PI/2,FG);rackBases(h,3,4,0.1,1.12,-0.3,0.45,-PI/2,FG); // hull side bins
 h.box(0.4,0.4,0.4,0x4f4b40,0.75,-0.76,-1.1);h.cyl(0.08,0.2,6,DK,0.75,-0.46,-1.1); // auxiliary traverse engine
 h.box(0.12,0.06,0.12,0xffe2a0,0,-0.03,1.4,0,0,0,{e:1});
 // --- turret ---
 for(const s of[-1,1]){t.box(0.04,th,2.3,WALL,s*tw,th/2,0,0,0,s*0.18);
  t.box(0.03,0.6,0.62,0x8f8670,s*(tw-0.06),0.4,0.15,0,0,s*0.18);t.quad(0.1,0.03,GL,s*(tw-0.085),0.52,0.15,0,-s*PI/2,0,{e:1})} // sloped sides, side hatch doors + vision ports
 t.box(1.75,th,0.04,WALL,0,th/2,-1.15);t.box(1.75,th,0.04,0x9a917a,0,th/2,1.17); // rear, front plate
 roof(t,[[-0.95,-1.17],[0.95,-1.17],[0.95,1.18],[-0.95,1.18]],[[hx,hz,0.29]],th,WALL);
 t.cyl(0.3,0.22,10,0x5a564a,hx,th+0.11,hz,0,0,0,{open:1,inw:1});for(let i=0;i<5;i++){const a=PI*0.15+i*PI*0.35;t.quad(0.12,0.06,GL,hx+Math.sin(a)*0.285,th+0.13,hz+Math.cos(a)*0.285,0,a+PI,0,{e:1})} // cupola + vision blocks
 t.cyl(0.29,0.04,10,0xb19a5e,hx,th+0.28,hz-0.3,PI/2-0.2,0,0); // open cupola hatch
 t.cyl(tw-0.02,0.07,14,DK,0,0.02,0,0,0,0,{open:1,inw:1});t.cyl(tw-0.04,0.04,14,0x34322c,0,-0.95,0); // ring, turret platform
 for(let i=0;i<6;i++){const a=(i+0.5)/6*PI*2;t.box(0.03,0.95,0.03,DK,Math.sin(a)*(tw-0.06),-0.48,Math.cos(a)*(tw-0.06))}
 t.box(0.3,0.06,0.3,0x2b2a26,hx,0.02,hz+0.1);t.box(0.04,0.98,0.04,DK,hx,-0.47,hz+0.1); // commander's seat
 t.box(0.3,0.06,0.28,0x2b2a26,0.38,-0.36,0.25);t.box(0.04,0.6,0.04,DK,0.38,-0.66,0.25);person(t,u,'seat',0.38,-0.26,0.3,0); // gunner
 t.cyl(0.1,0.03,8,DK,0.2,-0.02,0.62,0,0,PI/2);t.cyl(0.09,0.03,8,DK,0.55,0.0,0.65,PI/2,0,0);
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){t.cyl(0.039,0.18,5,0x2a2a2a,-0.62+i*0.1,-0.45,-0.42-j*0.1,0,0,0,{k:0.5});t.disc(0.04,0x9c7f3c,-0.62+i*0.1,-0.545,-0.42-j*0.1,-PI/2,0,0)}t.box(0.46,0.4,0.26,FG,-0.47,-0.75,-0.47); // ready rounds
 t.box(0.12,0.06,0.12,0xffe2a0,-0.35,th-0.03,-0.1,0,0,0,{e:1});t.box(0.05,0.07,0.55,0x2a2a28,-0.78,0.45,-0.55,0,0.18,0);t.cyl(0.06,0.4,6,0x8a2a22,0.78,0.3,-0.6,0,0,0.18); // lamp, MP40, extinguisher
 t.box(0.4,0.3,0.12,FG,0.5,0.5,-1.08);t.cyl(0.07,0.06,8,0x5a564a,-0.3,0.45,-1.12,PI/2,0,0);t.box(0.3,0.22,0.1,0x3a3a30,-0.45,0.2,-1.09);t.box(0.05,0.3,0.05,DK,0.2,0.62,-1.1); // stowage, pistol port, gas mask tin, binocular hookt.box(0.12,0.2,0.1,0x5a4a30,-0.62,0.3,0.6); // stowage, MG belt bag
 // --- gun ---
 const gun=new T.Group();gun.position.copy(piv);const gb=new B(LT),rb=new B(LT),off=piv;
 gb.box(0.7,0.55,0.2,0x7a6c48,0,0,0.0,0,0,0,{off});gb.box(0.1,0.13,0.55,DK,-0.24,0.02,-0.3,0,0,0,{off});gb.box(0.1,0.12,0.16,0x5a4a30,-0.24,-0.13,-0.35,0,0,0,{off}); // inner mantlet, coax MG34 + belt bag
 for(const s of[-1,1])gb.box(0.03,0.32,0.9,0x6a6450,s*0.27,-0.05,-0.88,0,0,0,{off});gb.box(0.56,0.03,0.03,0x6a6450,0,0.1,-1.32,0,0,0,{off});gb.box(0.5,0.35,0.5,0x8a7b5a,0,-0.38,-0.95,0,0,0,{off}); // recoil guard, casing bag
 gb.cyl(0.032,0.7,6,DK,0.27,0.06,-0.2,PI/2,0,0,{off});gb.box(0.07,0.07,0.08,DK,0.27,0.06,-0.57,0,0,0,{off}); // TZF telescope
 rb.box(0.38,0.4,0.55,STEEL,0,0,-0.42,0,0,0,{off});rb.quad(0.13,0.13,0x0b0a09,0,0,-0.701,0,PI,0,{e:1});rb.box(0.06,0.3,0.06,STEEL,-0.22,0.05,-0.5,0,0,0,{off});
 for(const s of[-1,1])rb.cyl(0.055,0.75,6,0x3c3b35,s*0.12,0.24,-0.25,PI/2,0,0,{off});
 gun.add(gb.mesh(mats.b));const rec=new T.Group();gun.add(rec);rec.add(rb.mesh(mats.b));
 const cb=new B(LT);cb.cyl(0.042,0.36,6,0x9c7f3c,0,0,0,0,0,0,{off});const casing=cb.mesh(mats.b);casing.visible=false;gun.add(casing);
 const ld=makeLoader(u,{sd:-1,sc:0.92,x:-0.5,y:-0.95,z:0.3,yaw:PI/2,L:LT,mat:mats.b,proj:0x2a2a2a,tip:0xb0b0b0});
 return {t,h,fx,fxh,gun,rec,casing,ld,eye:new T.Vector3(hx,0.64,hz),piv,rackYaw:PI,breechZ:-0.7,trisX:gb.tris()+rb.tris()+cb.tris()+ld.tris}}
// ---------- module state + API ----------
const I={group:null,camOffset:new T.Vector3(),tris:0};let S=null;
// British tanks have no fighting compartment of their own yet: the Sherman's is the closest (the Firefly and Honey are US hulls; Cromwell,
// Crusader and the Churchills share its layout of a three-man turret with the driver forward). SPAs use it too, like the M4 105.
const UK=['cromwell','crusader','firefly','churchill7','churchill3','honey','tetrarch','daimler','bishop','avre'];
// Soviet tanks: the Sherman's layout too (driver forward, turret crew around a breech-loaded gun, no German fittings); the KV-2 like the other SPAs.
const SOV=['t34','is1','t70','ba10','kv2'];
I.layoutFor=function(key){if(key==='m4'||key==='pz4')return key;if(US.includes(key))return 'm4';if(GER.includes(key))return 'pz4';if(UK.includes(key)||SOV.includes(key))return 'm4';
 const v=window.VEH&&VEH[key];if(v&&v.team)return v.team==='US'||v.nat==='JPN'?'m4':'pz4';return null};
I.build=function(key,v){I.dispose();const lay=I.layoutFor(key);if(!lay)return null;
 const mk=A.mat||((c,o)=>new T.MeshBasicMaterial({color:c,vertexColors:true,side:T.DoubleSide}));
 const mats={b:mk(0xfffffe,{basic:1,vc:1,side:1}),fx:mk(0xfffffd,{basic:1,vc:1,add:1,side:1})};
 const L=lay==='m4'?sherman(v,mats):panzer4(v,mats);
 const g=new T.Group();g.name='interior';const tm=L.t.mesh(mats.b);g.add(tm);
 const hull=new T.Group();hull.add(L.h.mesh(mats.b));g.add(hull);const fm=L.fx.mesh(mats.fx),fh=L.fxh.mesh(mats.fx);if(fm)g.add(fm);if(fh)hull.add(fh); // light beams
 g.add(L.gun);g.add(L.ld.g);
 I.tris=L.t.tris()+L.h.tris()+(L.fx.p.length+L.fxh.p.length)/9+L.trisX;I.group=g;I.camOffset.copy(L.eye);
 S={L,g,hull,mats,lay,col0:mats.b.color.clone(),rec:0,recT:9,load:null,pitch:0,flash:0,cas:null};g.userData.tris=I.tris;g.userData.layout=lay;return g};
I.onFire=function(){if(!S)return;S.recT=0;S.flash=1;S.cas={t:0};const c=S.L.casing;c.visible=true;c.position.set(0,0,S.L.breechZ);c.rotation.set(PI/2,0,0)};
I.onReloadStart=function(sec){if(!S)return;S.load={t:0,T:Math.max(0.3,sec||4)}};
// update(dt, pitch?, turretYaw?): pitch = the tank's gun pitch (gp.rotation.x is -pitch), turretYaw = tu.rotation.y so the hull stays put
I.update=function(dt,pitch,tur){if(!S)return;const L=S.L;
 if(pitch!==undefined)L.gun.rotation.x=-pitch;if(tur!==undefined)S.hull.rotation.y=-tur;
 // recoil: back 0.25 m in 0.06 s, home over 0.4 s
 S.recT+=dt;const r=S.recT<0.06?S.recT/0.06:S.recT<0.46?1-ease((S.recT-0.06)/0.4):0;L.rec.position.z=-0.25*r;
 if(S.flash>0){S.flash=Math.max(0,S.flash-dt*4);const c0=S.col0;S.mats.b.color.setRGB(c0.r*(1+S.flash*0.9),c0.g*(1+S.flash*0.6),c0.b*(1+S.flash*0.25))}
 if(S.cas){const c=S.cas;c.t+=dt;const cm=L.casing;if(c.t<0.7){cm.position.z=L.breechZ-0.3-c.t*1.6;cm.position.y=-c.t*0.5-c.t*c.t*3.2;cm.rotation.x=PI/2+c.t*5}else{cm.visible=false;S.cas=null}}
 // loader
 const ld=L.ld,y0=ld.g.userData.y0===undefined?(ld.g.userData.y0=ld.g.rotation.y):ld.g.userData.y0;let yaw=y0,bend=0,arm=0,push=0,show=false,sz=-0.32;
 if(S.load){const o=S.load;o.t+=dt;const T0=o.T,q=o.t/T0;
  if(T0<1.2){show=q<0.9;push=Math.min(1,q/0.9);arm=0} // quick: hand-feed only
  else if(q<0.18){yaw=lerpA(y0,y0+(L.rackYaw-y0),ease(q/0.18))}
  else if(q<0.42){yaw=L.rackYaw+y0*0;yaw=L.rackYaw;const k=ease((q-0.18)/0.24);bend=0.85*k;arm=0.9*k;show=k>0.8}
  else if(q<0.62){const k=ease((q-0.42)/0.2);yaw=lerpA(L.rackYaw,y0,k);bend=0.85*(1-k);arm=0.9*(1-k);show=true}
  else if(q<0.86){show=true}
  else if(q<1){show=q<0.97;push=ease((q-0.86)/0.11)}
  if(o.t>=T0)S.load=null}
 ld.g.rotation.y=yaw;ld.torso.rotation.x=bend;ld.arms.rotation.x=arm;ld.arms.position.z=0.02+push*0.25;ld.shell.visible=show;ld.shell.position.x=ld.sd*(-0.45+push*0.55)};
function ease(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
function lerpA(a,b,k){return a+(b-a)*k}
I.dispose=function(){if(!S)return;if(S.g.parent)S.g.parent.remove(S.g);S.g.traverse(o=>{if(o.geometry)o.geometry.dispose()});S.mats.b.color.copy(S.col0);S=null;I.group=null};
// ---------- convenience wiring ----------
// enter(p): build for the player's tank p (A.Tank), parent it to p.tu and hide the tank's own exterior meshes
// (from inside, their caps and the cupola would block the hatch and leak daylight). exit(p) undoes it.
I.enter=function(p){I.exit();const g=I.build(p.key,p.v);if(!g)return null;p.tu.add(g);const hid=[];
 for(const o of[p.mesh,p.tu,p.gp])if(o)for(const c of o.children)if(c.isMesh&&c!==p.marker&&c.visible){c.visible=false;hid.push(c)}
 S.hid=hid;S.p=p;return g};
I.exit=function(){if(S&&S.hid)for(const c of S.hid)c.visible=true;I.dispose()};
// tick(dt): update from the tank entered (gun pitch, turret yaw so the hull stays put)
I.tick=function(dt){if(S&&S.p)I.update(dt,S.p.pitch,S.p.tur)};
// aim(cam, yaw, pitch): put a camera (anywhere in the scene graph) at the commander's eye, looking yaw/pitch (radians)
// relative to the turret's forward. yaw>0 turns left (toward +x), pitch>0 looks up.
const _wq=new T.Quaternion(),_lq=new T.Quaternion(),_le=new T.Euler(0,0,0,'YXZ'),_pq=new T.Quaternion(),_wp=new T.Vector3();
I.aim=function(cam,yaw,pitch){if(!S)return;const g=S.g;g.updateWorldMatrix(true,false);_wp.copy(I.camOffset);g.localToWorld(_wp);
 g.getWorldQuaternion(_wq);_le.set(pitch||0,(yaw||0)+PI,0,'YXZ');_lq.setFromEuler(_le);_wq.multiply(_lq);
 if(cam.parent){cam.parent.updateWorldMatrix(true,false);cam.parent.getWorldQuaternion(_pq).invert();cam.parent.worldToLocal(_wp);_wq.premultiply(_pq)}
 cam.position.copy(_wp);cam.quaternion.copy(_wq);if(cam.near>0.05){S.near0=cam.near;cam.near=0.04;cam.updateProjectionMatrix()};S.cam=cam};
const disp0=I.dispose;I.dispose=function(){if(S&&S.cam&&S.near0){S.cam.near=S.near0;S.cam.updateProjectionMatrix()}disp0()};
A.interior=I;
})(window.AH);
