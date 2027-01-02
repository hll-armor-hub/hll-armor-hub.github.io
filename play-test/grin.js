// The huge smile (Kevin, 2027-01-02 01:55Z: "your guy in game should have a HUGE smile on his face like happy af" while he shows a photo).
// AH.grin(soldier, true/false). Looks only. Nothing is made or asked per frame until somebody grins; then his own head is copied once, with cheeks, brows and mouth moved.
// Works for the men of clay.js, for own outfits (faceitems.js) and for the carved men (carvedmen-game.js). Loaded after all of those and before portraits.js.
(function(A){'use strict';
const T=window.THREE,X=A.CLAY,{abs,min,max,hypot,exp,sin,cos,round}=Math;let n=0;const on=new Set();
A.grin=(s,yes)=>{if(!s||!!s.grin===!!yes)return;s.grin=!!yes;if(yes)on.add(s);else on.delete(s);n=on.size};
A.grinOff=()=>{for(const s of on)s.grin=false;on.clear();n=0};
const g=(x,s)=>exp(-x*x/(s*s)),ss=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const copy=(q,f)=>{const r=new T.BufferGeometry();for(const k in q.attributes){if(k==='aT')continue;const a=q.attributes[k];r.setAttribute(k,new T.BufferAttribute(a.array.slice(),a.itemSize,a.normalized))}if(q.index)r.setIndex(Array.from(q.index.array));f(r);r.setAttribute('aT',r.attributes.position);r.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3);Object.assign(r.userData,q.userData);return r};
// ---------- clay: the thin painted mouth goes, an open smile full of teeth lies on the face instead ----------
const LIP=[110,54,42],clay=q=>{const c=q.attributes.color,p=q.attributes.position,b=q.attributes.aB;if(!c||!p||!b||!q.index)return null;const M=[];for(let i=0;i<p.count;i++)if(p.getY(i)>1.525&&p.getY(i)<1.545&&p.getZ(i)>.09&&abs(c.array[i*3]-LIP[0])<3&&abs(c.array[i*3+1]-LIP[1])<3&&abs(c.array[i*3+2]-LIP[2])<3)M.push(i);if(M.length<4)return null;
 return copy(q,r=>{const P=r.attributes.position.array,old=P.slice(),I=Array.from(r.index.array),gone=new Set(M),sk=[];
  for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2],ax=abs(x);if(b.array[i/3*3+1]!==2||z<.03||y<1.49||y>1.69)continue;const k=g(ax-.060,.024)*g(y-1.582,.024)*ss(.03,.09,z);P[i+1]+=k*.008;P[i+2]+=k*.010;P[i]+=(x<0?-1:1)*k*.004;if(z>.085&&ax>.014&&ax<.085)P[i+1]+=.007*g(y-1.655,.014)}
  // the face under the mouth: straight lines shot at it, without cigarettes and pipes
  const F=[];for(let t=0;t<I.length;t+=3){if(gone.has(I[t])||gone.has(I[t+1])||gone.has(I[t+2]))continue;const v=[I[t]*3,I[t+1]*3,I[t+2]*3];if(v.every(a=>old[a+2]>.02&&old[a+1]>1.40&&old[a+1]<1.72&&abs(old[a])<.13)&&!v.some(a=>old[a+1]<1.56&&old[a+2]>.183&&abs(old[a])>.02))F.push(v)}
  const ray=(x,y)=>{let z=-9;for(const[a,b,c]of F){const ux=P[b]-P[a],uy=P[b+1]-P[a+1],vx=P[c]-P[a],vy=P[c+1]-P[a+1],d=ux*vy-vx*uy;if(abs(d)<1e-10)continue;const s=((x-P[a])*vy-vx*(y-P[a+1]))/d,w=(ux*(y-P[a+1])-(x-P[a])*uy)/d;if(s<-.001||w<-.001||s+w>1.001)continue;z=max(z,P[a+2]+(P[b+2]-P[a+2])*s+(P[c+2]-P[a+2])*w)}return z};
  const Z=(x,y)=>{const a=ray(x,y),c=ray(-x,y);return max(a,c)};
  let hw=.050;while(hw>.034&&Z(hw,1.556)<.088)hw-=.003;
  const ps=[...P],ns=[...r.attributes.normal.array],cs=[...r.attributes.color.array],bs=[...r.attributes.aB.array];let m=ps.length/3;
  // one smooth bow in front of everything it covers, so that no cheek or chin pokes through
  const N=12,raw=[];for(let i=0;i<=N;i++){const t=i/N*2-1;let z=-9;for(let y=1.492+.068*t*t;y<1.550+.019*t*t;y+=.005)for(const e of[-.5,0,.5])z=max(z,Z(min(1,abs(t+e/N*2))*(hw+.003),y));raw.push(z<0?.07:z)}const bow=raw.map((z,i)=>max(z,((raw[i-1]||z)+(raw[i+1]||z))/2)),col_z=i=>bow[i];
  // lips in his own skin, only darker: never a red or pale rim
  let sr=0,sg=0,sb=0,sn=0;{const c=r.attributes.color.array;for(let i=0;i<P.length;i+=3){const y=old[i+1];if(y>1.47&&y<1.60&&old[i+2]>.08&&abs(old[i])<.07&&!gone.has(i/3)&&b.array[i+1]===2&&c[i]>c[i+1]&&c[i+1]>c[i+2]){sr+=c[i];sg+=c[i+1];sb+=c[i+2];sn++}}}sn=sn||1;const lip=sr?[sr/sn*.74,sg/sn*.62,sb/sn*.62]:[120,70,55],sl=sr?(sr*.3+sg*.59+sb*.11)/sn:150,tk=.42+.58*ss(55,150,sl),tooth=[255*tk,247*tk,224*tk]; // calmer teeth on darker skin

  const strip=(top,bot,w,out,col,rows)=>{const at=m;for(let j=0;j<=rows;j++)for(let i=0;i<=N;i++){const t=i/N*2-1,x=t*w,y=top(t)+(bot(t)-top(t))*j/rows,z=col_z(i)+out;ps.push(x,y,z);const l=hypot(t*.55,.15,1);ns.push(t*.55/l,.15/l,1/l);const e=typeof col==='function'?col(i,j):col;cs.push(...e);bs.push(1,2,1);m++}
   for(let j=0;j<rows;j++)for(let i=0;i<N;i++){const a=at+j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;I.push(a,c,b,b,c,d)}};
  const up=t=>1.541+.021*t*t,lo=t=>1.541+.021*t*t-.046*(1-t*t);
  strip(t=>up(t)+.0015+.0035*(1-t*t),t=>lo(t)-.0015-.0045*(1-t*t),hw+.003,.0020,lip,3); // lips
  strip(t=>up(t)+.0005,t=>lo(t)+.001,hw,.0036,[46,16,14],3); // the dark inside
  strip(t=>up(t)-.0015,t=>{const a=up(t)-.0015,b=lo(t)+.009;return max(b,a-.027*(1-t*t*.7))<a?max(b,a-.027*(1-t*t*.7)):a-.0005},hw*.93,.0052,(i,j)=>tooth,2); // teeth
  for(const i of M)P[i*3+2]-=.05;for(const i of M)ps[i*3+2]-=.05;
  r.setAttribute('position',new T.Float32BufferAttribute(ps,3));r.setAttribute('normal',new T.Float32BufferAttribute(ns,3));r.setAttribute('color',new T.BufferAttribute(Uint8Array.from(cs),3,true));r.setAttribute('aB',new T.Float32BufferAttribute(bs,3));r.setIndex(I)})};
// ---------- carved: the same cuts as express.js 'grin', on the finished head; jaw = bone 16 ----------
const carved=q=>{const b=q.attributes.aB;if(!q.attributes.aK||!b)return null;let jaw=0;for(let i=0;i<b.count&&!jaw;i++)if(b.getY(i)===16&&q.attributes.position.getZ(i)>.08)jaw=1;const far=!jaw,p0=q.attributes.position;let face=0;for(let i=0;i<p0.count&&!face;i++)if(p0.getY(i)>1.6&&p0.getZ(i)>.1)face=1;if(!face)return null;
 return copy(q,r=>{const P=r.attributes.position.array,N=r.attributes.normal.array,B=b.array,pv=(A.CARVED&&A.CARVED.piv)||[0,1.58,-.018],a=.12,ca=cos(a),sa=sin(a);
  for(let i=0;i<P.length;i+=3){let x=P[i],y=P[i+1],z=P[i+2];const X_=abs(x),s=x<0?-1:1,isJ=far?y<1.5225&&X_<.040&&z>.05&&y>1.455:B[i+1]===16;
   if(z>.03&&y>1.45&&y<1.69&&X_<.09){const c=ss(.008,.040,X_)*(1-ss(.046,.074,X_)),m=y>1.5225?g(y-1.5225,.022):g(y-1.5225,.030),mid=1-ss(.012,.042,X_);let dy=c*m*.021*ss(.03,.08,z),dx=s*c*m*.0216,dz=0;
    if(y<1.5225&&y>1.475){if(!isJ&&y<1.5185&&y>1.508&&X_<.034&&z>.08)dy-=.010;else dy-=mid*g(y-1.5215,.018)*.011}
    if(y>=1.5225&&y<1.545)dy+=mid*.003*(1-ss(1.53,1.545,y));const k=g(X_-.053,.020)*g(y-1.585,.022)*.016;dy+=k*.55;dz+=k*.8;if(z>.08&&X_>.008)dy+=.0085*g(y-1.658,.014);x+=dx;y+=dy;z+=dz}
   if(isJ){const u=y-pv[1],v=z-pv[2];y=pv[1]+u*ca-v*sa;z=pv[2]+u*sa+v*ca}
   P[i]=x;P[i+1]=y;P[i+2]=z}
  for(let i=0;i<P.length;i+=9){const ux=P[i+3]-P[i],uy=P[i+4]-P[i+1],uz=P[i+5]-P[i+2],vx=P[i+6]-P[i],vy=P[i+7]-P[i+1],vz=P[i+8]-P[i+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=hypot(x,y,z)||1;for(let j=0;j<9;j+=3){N[i+j]=x/l;N[i+j+1]=y/l;N[i+j+2]=z/l}}})};
const made=new WeakMap(),grinOf=q=>{let r=made.get(q);if(r===undefined){r=q.attributes.aK?carved(q):clay(q);made.set(q,r)}return r||q};
if(T&&X&&X.shape){const s0=X.shape;X.shape=function(r,plain,s,d){const q=s0.apply(this,arguments);if(!n||!s||!q||!(s.grin||s.of&&s.of.grin)||s.alive===false)return q;return q.map(grinOf)};
 const b0=X.begin;X.begin=function(){if(n)for(const s of on)if(s.alive===false){s.grin=false;on.delete(s);n=on.size}return b0.apply(this,arguments)}}
// ---------- his small picture: the smile is painted where his mouth is, found as the part that moves when he talks ----------
A.grinPic=(c,talk)=>{const W=c.width,H=c.height,G=c.getContext('2d'),a=G.getImageData(0,0,W,H).data,b=talk.getContext('2d').getImageData(0,0,W,H).data;let x0=W,x1=0,y0=H,y1=0,k=0;for(let y=round(H*.55);y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4;if(abs(a[o]-b[o])+abs(a[o+1]-b[o+1])+abs(a[o+2]-b[o+2])>70){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);k++}}if(k<12)return;
 const cx=(x0+x1)/2,w=max(11,min(14.5,(x1-x0)/2+2)),y=y0+1,u=w/16,pa=(t,e,d)=>{G.beginPath();G.moveTo(cx-w-e,y-4*u-e*.6);G.quadraticCurveTo(cx,y+5*u-e*1.4+t,cx+w+e,y-4*u-e*.6);G.quadraticCurveTo(cx+w*.72,y+15*u+d,cx,y+16*u+d);G.quadraticCurveTo(cx-w*.72,y+15*u+d,cx-w-e,y-4*u-e*.6);G.closePath()};
 pa(0,2.2,2.6);{const d=G.getImageData(round(cx),min(H-1,round(y+19*u)),1,1).data;G.fillStyle=`rgb(${d[0]*.72|0},${d[1]*.62|0},${d[2]*.62|0})`}G.fill();pa(0,0,0);G.fillStyle='#2a0e0c';G.fill();G.save();G.clip();G.fillStyle='#f6eed8';G.beginPath();G.moveTo(cx-w-1,y-6*u);G.lineTo(cx+w+1,y-6*u);G.lineTo(cx+w*.8,y+6*u);G.quadraticCurveTo(cx,y+13.5*u,cx-w*.8,y+6*u);G.closePath();G.fill();G.restore();
 G.strokeStyle='rgba(70,30,22,.55)';G.lineWidth=1.3;for(const s of[-1,1]){G.beginPath();G.moveTo(cx+s*(w+1),y-9*u);G.quadraticCurveTo(cx+s*(w+6),y-2*u,cx+s*(w+2.5),y+5*u);G.stroke()}};
})(window.AH=window.AH||{});
