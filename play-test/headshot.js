// A bullet from a big gun can take the head off (Kevin, 12-31): the body stays on its feet for about a second, folds at the knees, kneels, and falls over.
// Loaded after ragdoll.js and medic.js. The host (or the solo game) decides, friends get one message: man, direction, seed (net.js 'hd').
// Settings: Gore off = heads stay on. Blood off = no spray.
(function(A){'use strict';
if(!A.dollStart||!A.goreHead)return;
// All tuning in one place (Claude's choice). Chances per headshot that kills
const C=A.HEADS={rifle:.45,mg:.45,sniper:.7,tank:.5,fifty:.9,aiRifle:.05,aiMg:.1, // ai: soldiers shooting each other, no aimed headshots there, so per kill
 small:{carbine:1,thompson:1,mp40:1,m16:1,ak:1,rpd:1,f1:1},stand:[.8,1.3],fold:.42,kneel:.55};
const HD=0,SL=1,SR=2,W=3,PL=4,PR=5,EL=6,AL=8,KL=10,FL=12,FR=13,PK=14,G0=15,G1=16,N=17,H=1/120,hyp=Math.hypot,mix=(a,b,k)=>a+(b-a)*k,cl=x=>x<0?0:x>1?1:x,ease=x=>{x=cl(x);return x*x*(3-2*x)};
const UP=[];const cam=q=>A.camPos?hyp(q.x-A.camPos.x,q.z-A.camPos.z):1e9;
const bigAi=(q,mg)=>A.era!=='vn'||q.team==='GER'&&(mg||A.allies==='AUS'); // q was hit; Vietnam: only the M60 and the Australian SLR fire a full rifle round
function bend(X,a,b,c,l1,l2,px,py,pz){const p=a*3,q=b*3,r=c*3;let x=X[r]-X[p],y=X[r+1]-X[p+1],z=X[r+2]-X[p+2],l=hyp(x,y,z)||1e-3;x/=l;y/=l;z/=l;const m=(l1+l2)*.995;if(l>m){l=m;X[r]=X[p]+x*l;X[r+1]=X[p+1]+y*l;X[r+2]=X[p+2]+z*l}
 const k=(l1*l1-l2*l2+l*l)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-k*k)),o=px*x+py*y+pz*z;px-=o*x;py-=o*y;pz-=o*z;const n=hyp(px,py,pz)||1;X[q]=X[p]+x*k+px/n*h;X[q+1]=X[p+1]+y*k+py/n*h;X[q+2]=X[p+2]+z*k+pz/n*h}
// ---------- standing, folding, kneeling: written straight into the ragdoll's joints, which takes over at the end ----------
function stand(d,dx,dz,seed){const q=d.q,X=d.X,low=Math.min(X[FL*3+1],X[FR*3+1]),tall=X[HD*3+1]-low,wx=X[W*3],wz=X[W*3+2],g=A.floorAt?A.floorAt(wx,wz,low+.3):A.H(wx,wz);if(tall<.8||low-g>.55||low-g<-.6)return false;
 const f=k=>{const v=Math.sin(seed*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)},yaw=Math.atan2(-(X[SR*3+2]-X[SL*3+2]),X[SR*3]-X[SL*3]),sy=Math.sin(yaw),cy=Math.cos(yaw),kn=tall<1.25,X0=X.slice(),P0=new Float64Array(N*3);
 let vx=(X[W*3]-d.P[W*3])/H*.1,vz=(X[W*3+2]-d.P[W*3+2])/H*.1;if(A.indoors&&A.indoors(wx+vx,wz+vz,.4))vx=vz=0; // a running man gets half a step further
 // the feet come down where they are, close enough under him
 const feet=[FL,FR].map((j,i)=>{const w=i?1:-1;let R=(X[j*3]-wx)*cy-(X[j*3+2]-wz)*sy,F=(X[j*3]-wx)*sy+(X[j*3+2]-wz)*cy;R=w*Math.max(.1,Math.min(.24,R*w));F=Math.max(-.16,Math.min(.16,F));if(kn)F=-.3;return [R,F]});
 const back=dx*sy+dz*cy,side=dx*cy-dz*sy,T1=kn?C.kneel:mix(C.stand[0],C.stand[1],f(1)),T2=kn?0:C.fold,ph=f(2)*6.283,fall=f(3)<.72?[(f(4)-.5)*.9,1]:f(3)<.86?[1,.35]:[-1,.35];let t=0,blood=0;
 if(q.lie)q.lie.vx=q.lie.vz=q.lie.vy=0;d.sleep=false;
 const end=()=>{const i=UP.indexOf(d);if(i>=0)UP.splice(i,1);d.act=null;d.t=0;d.still=0;d.acc=0;d.sT=0};
 d.act=dt=>{t+=dt;const u=kn?1:cl((t-T1)/T2),e=u*u,s=kn?1:ease(t/.22),far=t+0,jolt=Math.exp(-far*5)*Math.sin(Math.min(far*16,3.1416))*.32,sw=ease(t/.6)*(1-u);
  P0.set(X);const x=wx+vx*ease(t/.35),z=wz+vz*ease(t/.35),put=(j,R,U,F)=>{X[j*3]=x+cy*R+sy*F;X[j*3+1]=g+U;X[j*3+2]=z-sy*R+cy*F};
  const lf=.04+back*jolt+Math.sin(t*3.1+ph)*.045*sw+e*.3,lr=side*jolt+Math.sin(t*2.3+ph*2)*.05*sw+(e*.1)*(f(5)-.5)*2; // lean forward, lean to the right
  const fm=(feet[0][1]+feet[1][1])/2,h=mix(.885-.03*sw,.52,e),pf=mix(0,fm+.37,e),pr=lr*.12;
  put(PL,pr-.132,h,pf);put(PR,pr+.132,h,pf);const w1=h+.22,wf=pf+.22*lf*.5,wr=pr+.22*lr*.5;put(W,wr,w1,wf);
  const c=Math.cos(lf)*Math.cos(lr),up=.396*c,cf=wf+.396*Math.sin(lf),cr=wr+.396*Math.sin(lr);put(PK,mix(wr,cr,.45),w1+up*.5+.22*Math.sin(lf),(wf+cf)/2-.22);
  const sag=.03*s;put(SL,cr-.363,w1+up-sag+lr*.3,cf);put(SR,cr+.363,w1+up-sag-lr*.3,cf);put(HD,cr+lr*.3,w1+up+.33,cf+lf*.3);
  for(let i=0;i<2;i++){const w=i?1:-1;put(FL+i,feet[i][0],.075+.05*e,feet[i][1]-.04*e);bend(X,PL+i,KL+i,FL+i,.451,.385,sy+cy*w*.12,.1,cy-sy*w*.12);const kk=KL+i;X[kk*3+1]=Math.max(X[kk*3+1],g+.1);
   const tw=Math.sin(t*(19+i*4)+ph)*.03*Math.exp(-t*1.4)*s;put(AL+i,cr+w*(.33+.05*e)+tw,w1+up-.61+.03*e,cf+.07+tw+.1*e);bend(X,SL+i,EL+i,AL+i,.33,.33,cy*w*.12-sy*.8,-.2,-sy*w*.12-cy*.8)}
  // the rifle on his back goes with him
  const bx=(X[SL*3]+X[SR*3])/2,by=(X[SL*3+1]+X[SR*3+1])/2,bz=(X[SL*3+2]+X[SR*3+2])/2;for(const[j,o]of[[G0,-.8],[G1,.24]]){X[j*3]=bx+cy*.15-sy*.27;X[j*3+1]=by+o;X[j*3+2]=bz-sy*.15-cy*.27}
  const b=ease(t/(kn?.15:.2));if(b<1){const ox=x-wx,oz=z-wz;for(let j=0;j<N;j++){X[j*3]=mix(X0[j*3]+ox,X[j*3],b);X[j*3+1]=mix(X0[j*3+1],X[j*3+1],b);X[j*3+2]=mix(X0[j*3+2]+oz,X[j*3+2],b)}}
  // blood from the neck, in beats
  if(A.sel&&A.sel.blood!==false&&cam(q)<90){blood+=dt*(18+34*Math.max(0,Math.sin(t*11)));const r=A.rand,a=Math.exp(-t*.7);while(blood>1){blood--;A.fx('blood',bx+r(-.04,.04),by+.14,bz+r(-.04,.04),r(-.7,.7)+sy*.3,r(1.2,3.4)*a,r(-.7,.7)+cy*.3,.7,r(.06,.12),0,10)}}
  if(t>=T1+T2){const k=Math.min(1,H/Math.max(dt,H)),P=d.P;for(let j=0;j<N*3;j++)P[j]=X[j]-(X[j]-P0[j])*k*.6;const F=fall[1]*1.25,R=fall[0]*1.1;for(const[j,m]of[[HD,1.3],[SL,1],[SR,1],[PK,1],[W,.5],[AL,.6],[AL+1,.6]]){P[j*3]-=(cy*R+sy*F)*m*H;P[j*3+2]-=(-sy*R+cy*F)*m*H}const gs=f(6)<.5?-1:1;P[G1*3]-=(cy*gs*1.6-sy*.8)*H;P[G1*3+2]-=(-sy*gs*1.6-cy*.8)*H;end()}};
 d.actEnd=()=>{d.P.set(X);end()};UP.push(d);return true}
// a blast throws him like any other body
{const k0=A.dollKick;A.dollKick=function(d,vx,vy,vz,p){if(d&&d.act&&!d.gone){if(p)return;d.actEnd()}return k0.apply(this,arguments)}}
{const s0=A.dollStop;A.dollStop=function(d){const i=UP.indexOf(d);if(i>=0)UP.splice(i,1);d.act=null;return s0.apply(this,arguments)}}
// rounds still hit him where he stands (gore.js looks for bodies on the ground)
{const b0=A.bodyHit;if(b0)A.bodyHit=function(p,d,len){let r=b0.apply(this,arguments);if(r&&r.q.doll&&r.q.doll.act)r=null;for(const D of UP){const X=D.X,x=X[W*3]-p.x,y=X[W*3+1]-.1-p.y,z=X[W*3+2]-p.z,t=x*d.x+y*d.y+z*d.z;if(t<0||t>len)continue;const a=x-d.x*t,b=(y-d.y*t)*.45,c=z-d.z*t;if(a*a+b*b+c*c<.1&&(!r||t<r.t))r={t,q:D.q}}return r}}
// ---------- the head goes. force: also when many bodies are falling already ----------
function behead(q,dx,dz,seed,force){if(A.HEADLESS||!A.sel||A.sel.gore===false||q.gone||!q.mesh)return false;if(!q.doll&&force!==false){if(A.crew.includes(q)){q.dollNo=1;A.dollStart(q,0,0,true)}else if(!q.me)A.dollFor(q,true)}
 if(!A.goreHead(q,{x:dx,y:.15,z:dz})&&!q.me)return false;const d=q.doll;if(!d||d.gone||d.act||d.t>.6)return true;stand(d,dx,dz,seed);return true}
C.go=behead;C.up=UP;
// was this the kind of hit that does it?
function roll(q,kind,p,G){const mg=kind==='MG',high=p.y-q.y>1.42;
 if(G&&G.gun)return G.z===0&&!C.small[G.gun.key]?(G.gun.single||G.gun.scope?C.sniper:G.gun.mg?C.mg:C.rifle):0;
 if(G)return high?C[G]:0;return bigAi(q,mg)?mg?C.aiMg:C.aiRifle:0}
const fresh=q=>A.crew.includes(q)?q.st==='fall'&&!(q.k>0)&&!q.burn:q.team!=='CIV'&&q.deadT===0&&!q.ride&&!q.car&&!q.pc;
{const w0=A.wound;A.wound=function(q,kind,p,d){const G=A.hsGun;A.hsGun=null;const guest=A.NET&&A.NET.mode==='guest';
 if(guest||!q||q.alive||q.gone||q.hdT===A.time||!p||!d||kind!=='MG'&&kind!=='rifle'&&kind!=='AP'||!fresh(q))return w0.apply(this,arguments);q.hdT=A.time;
 const l=hyp(d.x,d.z)||1,dx=d.x/l,dz=d.z/l,seed=1+(Math.random()*250|0),aimed=!!G;let r,off;
 if(kind==='AP'){const had=q.mesh&&(!q.mesh.head||q.mesh.head.visible);r=w0.apply(this,arguments);off=had&&!q.gone&&q.mesh&&q.mesh.head&&!q.mesh.head.visible;if(!off)return r}
 else{off=Math.random()<roll(q,kind,p,G);A.hsHold=G&&G.z===0||off?2:1;try{r=w0.apply(this,arguments)}finally{A.hsHold=0}if(!off||q.gone)return r}
 if(q.down&&A.medicTest)A.medicTest.finish(q);if(!q.st)q.deadT=0;if(A.headTell)A.headTell(q,dx,dz,seed);
 if(kind==='AP'){if(q.doll&&!q.doll.act)stand(q.doll,dx,dz,seed)}else behead(q,dx,dz,seed,aimed);return r}}
// ---------- a friend's page: the word may come just before the man falls ----------
C.told=(q,dx,dz,seed)=>{if(q)q.hdW={dx,dz,seed,t:A.time}};
const due=q=>{const w=q.hdW;if(!w)return;q.hdW=null;if(A.time-w.t<1.5)behead(q,w.dx,w.dz,w.seed)};
{const M=A.medNet,f0=M&&M.fallen;if(f0)M.fallen=function(s,f,dt){if(s.hdW&&!(f&64)&&!s.down)due(s);return f0.apply(this,arguments)}}
C.players=L=>{for(const p of L)if(p&&p.hdW){if(A.time-p.hdW.t>1.5)p.hdW=null;else if(p.body&&!p.alive&&!p.down){p.body.hdW=p.hdW;p.hdW=null;due(p.body)}}};
// a player on foot killed by a player: net.js calls this on the host
C.player=(p,gun,z,d)=>{if(!p.body||p.alive||p.down||z!==0)return;const b=p.body,l=hyp(d.x,d.z)||1;if(Math.random()>=roll(b,'rifle',{y:0},{gun,z}))return;const s=1+(Math.random()*250|0);if(A.headTell)A.headTell(b,d.x/l,d.z/l,s);behead(b,d.x/l,d.z/l,s)};
})(window.AH);
