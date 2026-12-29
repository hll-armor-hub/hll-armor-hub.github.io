// Bipods on foot: lie down behind the machine gun or rest it on a wall, sandbags or the edge of a trench. Loaded last in A.loadFoot, after climb.js.
// The gun turns round one fixed point under the barrel and your eye swings round it, so the feet stay where they stand.
// Also for guns that stand fixed (bunkers): p.mount({x,y,z,yaw,arc,up,down,why,ok}) with x,y,z the point the gun turns round and ok() false when it is gone; p.unmount(); p.bp is set while mounted.
(function(A){
const T=window.THREE,V3=T.Vector3,D2R=Math.PI/180,clamp=A.clamp,S=A.Soldier.prototype,M=A.FOOT_FEEL,F=A.FPK,hyp=Math.hypot;
const ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// All tuning in one place. rise: share of the climb that is left, side: of the drift, view: of the shake; arc, up, down in degrees
const C=A.BIPOD={rise:.22,side:.3,view:.4,spread:.35,sway:.3,lie:.6,rest:.4,arcLie:40,arcRest:45,upLie:13,downLie:14,upRest:22,downRest:24,low:.4,high:1.3,reach:1,
 // only guns that really had one: y,z = where the legs hang on the gun, l = their length, h = the left hand on the butt [height, distance behind the trigger], r = the right hand with the elbow down on straight stocks (else it stays as it is). Same numbers as in fpmodels.js
 guns:{bar:{y:-.0454,z:-.740,l:.311,h:[-.114,.195],r:[[.017,-.062,.095],[-.20,-.10,-.97],[.93,.30,-.15]]},m1919:{y:-.034,z:-.90,l:.450,h:[-.078,.150]},mg42:{y:-.0539,z:-.6272,l:.427,h:[-.111,.353]},bren:{y:-.0835,z:-.5046,l:.272,h:[-.101,.213]},dp:{y:-.0482,z:-.6261,l:.338,h:[-.075,.175],r:[[.017,-.070,.095],[-.30,.02,-.95],[.90,.35,-.2]]},type99:{y:-.0470,z:-.6064,l:.292,h:[-.122,.202]},m60:{y:-.0540,z:-.6660,l:.299,h:[-.113,.270]},rpd:{y:-.0559,z:-.6668,l:.311,h:[-.109,.180]}}};
const SP=.42,FW=.20,DROP=Math.cos(SP)*Math.cos(FW),LEG=[-1,1].map(s=>new T.Quaternion().setFromUnitVectors(new V3(0,0,1),new V3(s*Math.sin(SP),-Math.cos(SP)*Math.cos(FW),-Math.cos(SP)*Math.sin(FW)).normalize()));
const of=p=>p.gun&&C.guns[p.gun.key]||null;
// ---------- where the eye is, seen from the gun: aiming, and looking over the sights ----------
const eyeAt=(G,a)=>{const s=(F.GUN[G.key]||{}).sight||[0,.05,0,.2];return [-(s[0]||0),-s[1]-.055*(1-a),-(s[3]||.13)-s[2]-.03*(1-a)]};
const _f=new V3(),_u=new V3();
function place(p,b,out){const g=of(p)||C.guns.m1919,e=eyeAt(p.gun,ease(p.ads)),fx=e[0],fy=e[1]+g.y,fz=-(e[2]+g.z),y=p.yaw,q=p.pitch,sy=Math.sin(y),cy=Math.cos(y),sq=Math.sin(q),cq=Math.cos(q);
 _f.set(sy*cq,sq,cy*cq);_u.set(-sy*sq,cq,-cy*sq);return out.set(b.x+cy*fx-_u.x*fy-_f.x*fz,b.y-_u.y*fy-_f.y*fz,b.z-sy*fx-_u.z*fy-_f.z*fz)}
// ---------- finding a place for the feet ----------
const near=[],w={x:0,z:0,lift:0};
const floorAt=(x,z)=>{w.x=x;w.z=z;A.walk(w,x,z);return hyp(w.x-x,w.z-z)>.06?null:A.H(x,z)+(w.lift||0)};
// the top of whatever stands at x,z, looked at from h above the ground g; 99 = a wall goes up past that
function topAt(x,z,g,h){let t=A.H(x,z),o1=null;A.solidsNear(x,z,.4,near);for(const o of near){if(o.alive===false)continue;const rx=x-o.x,rz=z-o.z,lx=rx*o.c-rz*o.s,lz=rx*o.s+rz*o.c;if(Math.abs(lx)>o.hx||Math.abs(lz)>o.hz)continue;const q=A.rayBox(x,g+h,z,0,-1,0,o,h+1,null);if(q<0){if(!o.tops&&!o.gap&&!o.room&&o.y+o.hy>=g+h&&o.y-o.hy<g+h)return {t:99};continue}if(g+h-q>t){t=g+h-q;o1=o}}return {t,o:o1}}
const open=(ax,ay,az,bx,by,bz)=>{if(A.wallHit(ax,ay,az,bx,by,bz)>=0)return false;for(let i=1;i<=4;i++){const k=i/4;if(A.H(ax+(bx-ax)*k,az+(bz-az)*k)>ay+(by-ay)*k-.1)return false}return true};
function spot(p,only){const g=of(p);if(!g)return null;const s=(F.GUN[p.gun.key]||{}).sight||[0,.05,0,.2],r=s[2]+(s[3]||.13)-g.z,up=(w.y=p.pos.y,g.l*DROP),sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),X=p.pos.x,Z=p.pos.z,eY=p.pos.y+p.eye;let best=null;
 const test=(d,lie)=>{const qx=X+sy*d,qz=Z+cy*d,bx=qx-sy*r,bz=qz-cy*r,gB=floorAt(bx,bz);if(gB===null||A.isWater(qx,qz)&&!(A.onBridge&&A.onBridge(qx,qz))||A.isWater(bx,bz)&&!(A.onBridge&&A.onBridge(bx,bz)))return;const a=topAt(qx,qz,gB,1.6),h=a.t-gB;if(lie?Math.abs(h)>.36:h<C.low||h>C.high)return;
  for(const e of[-.14,.14]){const t=topAt(qx+cy*e,qz-sy*e,gB,1.6).t;if(Math.abs(t-a.t)>.13)return}
  const ey=a.t+up+s[1]-g.y,cost=Math.abs(d-r);if(best&&best.cost<=cost)return;if(!open(bx,ey,bz,qx+sy*.9,ey,qz+cy*.9)||A.wallHit(X,Math.max(eY,ey),Z,bx,Math.max(eY,ey),bz)>=0)return;
  best={cost,x:qx,y:a.t+up,z:qz,top:a.t,o:a.o,lie,slope:lie?clamp(Math.atan2(h,r),-.3,.3):0}};
 for(let d=Math.max(.2,r-C.reach);d<=r+C.reach*.8;d+=.06)test(d,false);if(!best&&!only)for(const d of[.55,.4,.75,.2,.95,0,-.2])test(d,true);return best}
// ---------- down and up ----------
S.canBipod=function(){return !!(this.alive&&!this.roof&&!this.ride&&!this.entry&&this.cur==='gun'&&!this.next&&!this.car&&!this.climb&&!this.inTank&&!this.fly&&of(this))};
S.mount=function(o){if(!this.alive||!this.gun)return false;const rad=(v,d)=>(v===undefined?d:v)*D2R;this.bp={...o,arc:rad(o.arc,45),up:rad(o.up,22),down:rad(o.down,24),mid:o.mid||0,k:0,T:o.lie?C.lie:C.rest,gun:this.gun,was:this.crouched,mv:0,c:.2,e:0,from:new V3(this.pos.x,this.pos.y+this.eye,this.pos.z)};this.vel.set(0,0,0);this.slideT=0;this.sprT=0;this.ground=true;return true};
S.unmount=function(stand){const b=this.bp;if(!b)return;this.bp=null;this.crouched=stand?false:b.lie?true:b.was;this.eye=clamp(this.eye,.2,1.75);if(b.sound!==false&&F.snd&&this.alive)F.snd('tap:1.15:.5',this)};
S.bipod=function(){if(!this.alive||this.roof||this.ride||this.entry||this.car||this.climb||this.inTank||this.fly)return;if(this.bp)return this.unmount();if(this.cur!=='gun'||this.next||this.swT>0){return}
 if(!of(this)){if(this.gun)this.say(`The ${this.gun.name} has no bipod`,'bad');return}if(this.plant||!this.ground||this.slideT>0)return;const s=spot(this);if(!s){this.say('No place for the bipod here','bad');return}
 const top=s.top,x=s.x,z=s.z;this.mount({x,y:s.y,z,yaw:this.yaw,lie:s.lie,arc:s.lie?C.arcLie:C.arcRest,up:s.lie?C.upLie:C.upRest,down:s.lie?C.downLie:C.downRest,mid:s.slope,why:s.lie?'ground':'rest',ok:()=>Math.abs(topAt(x,z,top-.8,2).t-top)<.15});
 if(F.snd)F.snd('rattle:.85:.6',this)};
const hold=p=>{const b=p.bp,d=wrap(p.yaw-b.yaw),q=p.pitch-b.mid,e=Math.abs(d)>b.arc+1e-4||q>b.up+1e-4||q<-b.down-1e-4;p.yaw=b.yaw+clamp(d,-b.arc,b.arc);p.pitch=b.mid+clamp(q,-b.down,b.up);if(e)b.e=.8};
const run=p=>A.tanks.some(t=>{if(t===p||!t.pos||t.foot||t.fly)return false;const v=t.v.dim,c=Math.cos(t.yaw),s=Math.sin(t.yaw),dx=p.pos.x-t.pos.x,dz=p.pos.z-t.pos.z;return Math.abs(dx*c-dz*s)<v.W/2+.4&&Math.abs(dx*s+dz*c)<v.L/2+.4&&Math.abs(p.pos.y-t.pos.y)<3});
const E=new V3(),stand=(p,b)=>{place(p,b,E);if(b.k<1)E.lerpVectors(b.from,E,ease(b.k));p.pos.x=E.x;p.pos.z=E.z;w.lift=0;w.x=E.x;w.z=E.z;w.y=p.pos.y;A.walk(w,E.x,E.z);const g=A.H(E.x,E.z)+(w.lift||0);p.floor=p.pos.y=Math.min(g,E.y-.12);p.eye=E.y-p.pos.y;p.crouched=p.eye<1.3};
{const t0=S.tick;S.tick=function(dt){let b=this.bp;
 if(b){const I=this.inp;if(!this.alive||this.car||this.climb||this.inTank||this.cur!=='gun'||this.next||b.gun!==this.gun)this.unmount();
  else{b.mv=hyp(I.f,I.s)>.5?b.mv+dt:0;b.e=Math.max(0,b.e-dt);if(b.mv>.14)this.unmount(!!I.sprint);else if((b.c-=dt)<=0){b.c=.2;if(b.ok&&!b.ok()||run(this)){this.unmount();this.say('The gun lost its rest','bad')}}}b=this.bp}
 if(!b){if(this.bv>0)this.bv=Math.max(0,this.bv-dt/.28);return t0.call(this,dt)}
 const I=this.inp,G=this.gun,k={f:I.f,s:I.s,fire:I.fire,sprint:I.sprint,ads:I.ads},m=[M.eye,M.eyeCrouch,G.sway];b.k=Math.min(1,b.k+dt/b.T);this.bv=b.k;hold(this);stand(this,b);
 this.vel.set(0,0,0);this.ground=true;this.slideT=0;I.f=I.s=0;I.sprint=false;if(b.k<1)I.fire=false;if(b.k<.5)I.ads=false;M.eye=M.eyeCrouch=this.eye;G.sway=m[2]*C.sway;
 try{t0.call(this,dt)}finally{[M.eye,M.eyeCrouch,G.sway]=m;Object.assign(I,k)}
 if(this.bp===b&&this.alive){hold(this);stand(this,b)}}}
{const l0=S.look;S.look=function(dx,dy,k){const r=l0.call(this,dx,dy,k);if(this.bp&&this.alive){hold(this);this.lagX*=.2;this.lagY*=.2}return r}}
for(const k of['swap','use']){const f=S[k];S[k]=function(){if(this.bp)this.unmount();return f.apply(this,arguments)}}
{const f=S.crouch;S.crouch=function(){if(!this.bp)return f.call(this);this.unmount();this.crouched=true}}
{const f=S.jump;S.jump=function(){if(!this.bp)return f.call(this);this.unmount(true)}}
{const f=S.gunTrigger;S.gunTrigger=function(){if(this.bp&&this.bp.k<1)return;return f.call(this)}}
{const f=S.gunSpread;S.gunSpread=function(){const v=f.call(this);return this.bp?v*C.spread:v}}
// the kick: the legs and the shoulder take most of the climb
{const f=S.shoot;S.shoot=function(){const b=this.bp;if(!b)return f.apply(this,arguments);const t=this.rcT,s=this.rcS,v=this.kickV,q=this.punch;f.apply(this,arguments);this.rcT=t+(this.rcT-t)*C.rise;this.rcS=s+(this.rcS-s)*C.side;this.kickV=v+(this.kickV-v)*C.view;this.punch=q+(this.punch-q)*C.view}}
// a man lying down is hit along his body, not above it (friends shooting at friends)
A.prone=p=>!!(p&&(p.lying||p.bp&&p.bp.lie&&p.bp.k>.6));
{const seg=(p,d,L,ax,ay,az,bx,by,bz,r)=>{const ux=bx-ax,uy=by-ay,uz=bz-az,x=p.x-ax,y=p.y-ay,z=p.z-az,b=d.x*ux+d.y*uy+d.z*uz,c=ux*ux+uy*uy+uz*uz,e=d.x*x+d.y*y+d.z*z,f=ux*x+uy*y+uz*z,D=c-b*b;let s=D>1e-6?clamp((f-b*e)/D,0,1):0;const t=clamp(s*b-e,0,L);s=clamp((f+b*t)/c,0,1);const X=x+d.x*t-ux*s,Y=y+d.y*t-uy*s,Z=z+d.z*t-uz*s;return X*X+Y*Y+Z*Z<r*r?t:-1};
 const f=A.manHit;A.manHit=function(q,p0,d,len){if(!q.foot||!A.prone(q))return f.apply(this,arguments);const sx=Math.sin(q.yaw),sz=Math.cos(q.yaw),y=q.pos.y,at=l=>[q.x-sx*l,y+.2,q.z-sz*l];let b=null;const put=(t,z)=>{if(t>=0&&(!b||t<b.t-(z<b.z?.3:0)))b={t,z}};put(seg(p0,d,len,q.x,y+q.eye-.1,q.z,q.x,y+q.eye+.03,q.z,.17),0);put(seg(p0,d,len,...at(.2),...at(.75),.27),1);put(seg(p0,d,len,...at(.85),...at(1.6),.2),2);return b}}
// ---------- the picture: legs, the left hand on the butt, the gun straight behind its feet ----------
const Q1=new T.Quaternion(),Q2=new T.Quaternion(),X1=new V3(1,0,0),Y1=new V3(0,1,0),ID=new T.Quaternion(),ELB=new V3(-.22,-.42,.20),ERB=new V3(.62,-.42,.12);
{const f=A.gunBuild;A.gunBuild=function(p){f.apply(this,arguments);const n=p.hands&&p.hands.gun,g=of(p);if(!n||!n.fp||!g)return;const L=n.def._m.body.legs;if(!L)return;const G=new T.Group();G.position.set(...L.at);n.leg=L.p.map((q,i)=>{const m=q.mesh();m.position.set((i?1:-1)*L.w*.6,.008,0);G.add(m);return m});p.hands.N.add(G);n.legs=G;
 n.dL0=n.dL;n.dLb=F.fitHand(F.H('butt',[-.004,g.h[0],g.h[1]],[.80,.16,-.58],[-.10,-.98,-.10]),n.def,'L');if(!F.POSE[n.dLb.pose])n.dLb=n.dL0;n.dLm={pose:'',at:new V3(),q:new T.Quaternion()};n.dR0=n.dR;n.dRb=null;if(g.r){const w=F.fitHand(F.H('wrap',...g.r),n.def,'R');if(F.POSE[w.pose]){n.dRb=w;n.dRm={pose:'',at:new V3(),q:new T.Quaternion()}}}}}
{const f=S.gunPose;S.gunPose=function(h){const n=h.gun,v=this.bv||0;if(!n||!n.legs)return f.apply(this,arguments);
 if(v>0){const t=ease(v),m=n.dLm;m.pose=(t>.5?n.dLb:n.dL0).pose;m.at.lerpVectors(n.dL0.at,n.dLb.at,t);m.q.slerpQuaternions(n.dL0.q,n.dLb.q,t);n.dL=m;if(n.dRb){const r=n.dRm;r.pose=(t>.5?n.dRb:n.dR0).pose;r.at.lerpVectors(n.dR0.at,n.dRb.at,t);r.q.slerpQuaternions(n.dR0.q,n.dRb.q,t);n.dR=r}n.elB=v>.4?ELB:null;n.eR=ERB}else{n.dL=n.dL0;n.dR=n.dR0;n.elB=null}
 const q=f.apply(this,arguments),k=ease(v*1.5);for(let i=0;i<2;i++)n.leg[i].quaternion.slerpQuaternions(ID,LEG[i],k);
 if(this.bp){const b=this.bp;Q1.setFromAxisAngle(X1,-this.pitch).multiply(Q2.setFromAxisAngle(Y1,wrap(b.yaw-this.yaw)));n.legs.quaternion.slerpQuaternions(ID,Q1,k)}else n.legs.quaternion.slerp(ID,.3);
 if(v>0){const t=ease(v),i=1-ease(this.ads),l=n.lean,g=n.g,r=.4*t,d=Math.sin(Math.PI*v);for(let j=0;j<6;j++)q[j]-=g[j]*r;q[3]-=(.02+l[0])*i*t;q[4]-=(.07+l[1])*i*t;q[5]-=l[2]*i*t;q[1]-=.05*d;q[3]-=.10*d}
 return q}}
{const f=S.render;S.render=function(){const v=this.bv||0,G=this.gun;if(!(v>0)||this.cur!=='gun'||!G||!G.hip||!G.hip.length)return f.apply(this,arguments);const a=G.hip,e=eyeAt(G,0),t=ease(v);G.hip=[0,1,2].map(i=>a[i]+(e[i]-a[i])*t);try{return f.apply(this,arguments)}finally{G.hip=a}}}
// ---------- short hints ----------
{const f=S.hint;S.hint=function(key){const L=f.apply(this,arguments);if(!this.canBipod())return L;const b=this.bp;if(b)L.push([b.e>0?'':'low',b.e>0?`No further. ${key('i_bipod')} to pick it up`:`${key('i_bipod')} to pick the gun up`]);
 else{const t=A.time;if(!(this.bhT>t-.3&&this.bhT<=t)){this.bhT=t;this.bh=this.ground&&this.speed<3?spot(this,true):null}if(this.bh)L.push(['low',`${key('i_bipod')} to rest the gun here`]);else if(this.crouched&&this.speed<.6)L.push(['low',`${key('i_bipod')} to lie down behind the bipod`])}return L}}
C.spot=spot;C.ready=1;
})(window.AH);
