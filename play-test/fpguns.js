// The guns and hands you see in first person: clay look, like the team portraits. All code, no pictures: outlines were measured on side photographs of the real guns
// (see build/fps-guns/NOTES.md), the hands are one modelled hand in different finger positions, swapped like the spare hands of a clay puppet.
// Loads right after guns.js, which keeps the numbers and the firing. Tuning: A.FP (frames a second of the hand animation, kick, light).
(function(A){
const T=window.THREE,V3=T.Vector3,D2R=Math.PI/180,clamp=A.clamp,S=A.Soldier.prototype;
const ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k;
const FP=A.FP={fps:16,flash:0.055,hand:.95};
// ---------- the clay material: same lamps and tone curve as the portraits ----------
const U={uN:{value:null},uKey:{value:new T.Color(1.7,1.47,1.14)},uAmb:{value:new T.Color(1,1,1)},uFl:{value:0},uFlP:{value:new V3()},uSh:{value:null},uShM:{value:new T.Matrix4()},uShOn:{value:0},uTx:{value:1/1024},uGr:{value:new T.Matrix3()}};
const L=new V3(-0.55,0.72,0.55).normalize();
const VS=`attribute vec3 aC,aR,aRn;attribute vec2 aK;uniform mat4 uShM;varying vec3 vP,vV,vN,vO,vC,vS;varying vec2 vK;
void main(){vP=aR;vO=aRn;vC=aC;vK=aK;vec4 m=modelMatrix*vec4(position,1.);vec4 v=viewMatrix*m;vV=v.xyz;vN=normalize(normalMatrix*normal);vS=(uShM*(m+vec4(mat3(modelMatrix)*normal*.0025,0.))).xyz;gl_Position=projectionMatrix*v;}`;
// aR, aRn: the place of a point on the resting shape. The pattern of the clay hangs on these, so it stays where it is when a hand closes or a wrist bends
const FS=`#define DIRT .28
precision highp float;precision highp sampler2D;uniform sampler2D uN,uSh;uniform vec3 uKey,uAmb,uFlP;uniform float uFl,uShOn,uTx;uniform mat3 uGr;varying vec3 vP,vV,vN,vO,vC,vS;varying vec2 vK;

#ifdef LOW
vec4 tri(vec3 p,vec3 n){vec3 w=abs(n);vec2 q=w.x>w.y&&w.x>w.z?p.zy:w.y>w.z?p.zx:p.xy;return texture2D(uN,q);}
#else
vec4 tri(vec3 p,vec3 n){vec3 w=abs(n);w=w*w*w*w;w/=w.x+w.y+w.z;return texture2D(uN,p.zy)*w.x+texture2D(uN,p.zx)*w.y+texture2D(uN,p.xy)*w.z;}
#endif
float sh(vec3 n){if(uShOn<.5)return 1.;vec3 q=vS;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;float s=0.,b=.0016;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-.8:.8,(i==0||i==2)?-.8:.8)*uTx;s+=step(q.z-b,texture2D(uSh,q.xy+o).r);}return s*.25;}
void main(){vec3 n0=normalize(vN),o=normalize(vO);float k=vK.x;vec4 a=tri(vP*5.5,o),b=tri(vP*17.,o);
 float N=a.r+a.a/255.,G=b.r+b.a/255.,F=b.g; // blotches, fine grain, finger prints
 float h=N*.0026+G*.0007+F*.00022;vec3 alb=vC;float sp=.2,gl=18.,wrap=0.;
 // worn edges: where the surface bends quickly
 vec3 dn=fwidth(n0),dp=fwidth(vV);float cv=clamp(length(dn)/max(length(dp),1e-5)*.0045-.25,0.,1.);
 if(k<.5){float g=texture2D(uN,vec2(vP.z*1.3+.25*N,(vP.y+vP.x*.7)*15.)).r,g2=texture2D(uN,vec2(vP.z*3.1,(vP.y-vP.x*.6)*40.)).r;alb*=(.55+.42*g+.42*g2)*(.9+.2*N);alb=mix(alb,alb*vec3(.5,.45,.42),smoothstep(.62,.80,a.b)*.55);alb=mix(alb,alb*1.7+.03,cv*.45);h+=g*.0011;sp=.34;gl=20.;}       // wood
 else if(k<1.5){alb*=(.86+.28*N)*(.90+.20*G);alb=mix(alb,vec3(.33,.31,.28),cv*.62*smoothstep(.3,.6,N));alb=mix(alb,vec3(.13,.082,.052),smoothstep(.66,.80,a.b)*.22);h*=.55;sp=.8;gl=30.;} // steel
 else if(k<2.5){alb*=(.74+.5*N)*(.9+.2*G);alb=mix(alb,alb*vec3(.42,.34,.29),smoothstep(.5,.72,a.b)*DIRT);h+=F*.00012;sp=.2;gl=16.;wrap=.35;}                                                 // skin
 else if(k<3.5){vec3 q=vP*vec3(1.);float we=sin(q.z*2400.)*sin((abs(o.x)>.6?q.y:q.x)*2400.);alb*=(.66+.55*N)*(1.+.07*we);alb=mix(alb,alb*.5,smoothstep(.52,.74,a.b)*.6);h*=1.25;sp=.05;gl=8.;} // cloth
 else if(k<4.5){alb*=.8+.4*N;h*=.5;sp=1.2;gl=34.;}                                                                                                                  // brass
 else{alb*=.8+.4*N;h*=.6;sp=.42;gl=26.;}                                                                                                                             // black plastic, bakelite, leather
 // the bumps, from the height above
 vec3 dx=dFdx(vV),dy=dFdy(vV);vec3 r1=cross(dy,n0),r2=cross(n0,dx);float det=dot(dx,r1);vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);vec3 n=abs(det)*n0-gr*.8;float nl=dot(n,n);n=nl>1e-24?n/sqrt(nl):n0;
 vec3 rd=normalize(vV),Lk=vec3(${L.x.toFixed(4)},${L.y.toFixed(4)},${L.z.toFixed(4)}),R=normalize(vec3(.95,.25,-.35)),Fi=normalize(vec3(.6,-.1,.8));float s=sh(n0),A=vK.y*(.62+.38*smoothstep(-.9,.5,n0.y));
 float dl=clamp((dot(n,Lk)+wrap)/(1.+wrap),0.,1.);vec3 li=uKey*dl*mix(s,1.,.07);if(wrap>0.)li+=vec3(.35,.08,.03)*uAmb*smoothstep(0.,.5,dl)*(1.-smoothstep(.3,.8,dl))*s;
 li+=uAmb*(vec3(.24,.27,.30)*A*(.62+.38*n.y)+vec3(.2,.17,.13)*max(dot(n,Fi),0.)*A+vec3(.75,.85,.95)*pow(clamp(dot(n,R),0.,1.),1.6)*A*.6);
 vec3 fv=uFlP-vV;float fd=dot(fv,fv);li+=vec3(5.,2.5,.7)*uFl*(.25+.75*max(dot(n,normalize(fv)),0.))/(1.+fd*14.);
 vec3 col=pow(alb,vec3(1.28))*1.05*li;vec3 hv=normalize(Lk-rd);col+=sp*pow(max(dot(n,hv),0.),gl)*s*uKey*.27;col+=sp*.10*pow(1.-max(dot(n,-rd),0.),3.)*uAmb*A;
 col*=1.12;col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);gl_FragColor=vec4(clamp(uGr*pow(clamp(col,0.,1.),vec3(1./2.2)),0.,1.),1.);}`;
let CLAY=null,DEP=null;
function noise(){const n=256,I={data:new Uint8Array(n*n*4)};let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const lat=[...Array(4)].map(()=>[...Array(4096)].map(rnd)),v=(q,X,Y,f)=>{X*=f/n;Y*=f/n;let i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const g=(u,w)=>lat[q][((w%f+f)%f)*f+((u%f+f)%f)&4095];return mix(mix(g(i,j),g(i+1,j),a),mix(g(i,j+1),g(i+1,j+1),a),b)};
 const pr=[...Array(6)].map(()=>[rnd()*n,rnd()*n,26+rnd()*20,rnd()*6]); // thumb prints in the clay
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4,r=v(0,i,j,8)*.5+v(1,i,j,16)*.27+v(2,i,j,32)*.15+v(3,i,j,64)*.08;let f=0;for(const [px,py,R,a]of pr){let dx=((i-px+n*1.5)%n)-n/2,dy=((j-py+n*1.5)%n)-n/2;const u=dx*Math.cos(a)+dy*Math.sin(a),w=(dy*Math.cos(a)-dx*Math.sin(a))*.7,d=Math.hypot(u,w);if(d<R)f=Math.max(f,(.5+.5*Math.sin(Math.hypot(u,w+9)*1.5))*Math.min(1,(R-d)/8))}
  const R=clamp((r-.5)*1.7+.5,0,1)*255;I.data[k]=Math.floor(R);I.data[k+1]=f*255;I.data[k+2]=clamp((v(2,i+90,j+31,8)*.6+v(3,i,j,16)*.4-.5)*1.4+.5,0,1)*255;I.data[k+3]=(R%1)*255}
 const t=new T.DataTexture(I.data,n,n,T.RGBAFormat);t.magFilter=T.LinearFilter;t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;return t}
const clay=()=>{if(!CLAY){U.uN.value=noise();CLAY=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:U,extensions:{derivatives:true}})}return CLAY};
const rest=(g,p,n)=>{g.setAttribute('aR',p?new T.Float32BufferAttribute(p,3):g.attributes.position);g.setAttribute('aRn',n?new T.Float32BufferAttribute(n,3):g.attributes.normal)};
// ---------- building blocks. Units are metres; -z is the muzzle ----------
// kinds: what the surface is made of
const K={wood:0,steel:1,skin:2,cloth:3,brass:4,black:5};
const COL={walnut:[.27,.125,.058],birch:[.40,.19,.07],dark:[.24,.105,.048],blond:[.34,.165,.066],red:[.29,.120,.052],park:[.098,.100,.096],blue:[.060,.064,.072],steel:[.092,.099,.110],pan:[.050,.053,.059],brown:[.115,.054,.033],bright:[.30,.30,.30],black:[.032,.033,.036],grey:[.12,.125,.13],brass:[.62,.38,.15],copper:[.50,.21,.09],od:[.155,.165,.075],leather:[.16,.075,.03],red2:[.45,.03,.02],white:[.7,.68,.6]};
class Part{constructor(){this.p=[];this.n=[];this.c=[];this.k=[];this.i=[];this.r=null;this.m=[1,0];this.col=COL.park;this.kd=1;this.ao=1}
 use(c,k,ao){this.col=typeof c==='string'?COL[c]:c;this.kd=k===undefined?1:k;this.ao=ao===undefined?1:ao;return this}
 add(P,I,N){const b=this.p.length/3;let nn=N;if(!nn){nn=P.map(()=>[0,0,0]);for(let t=0;t<I.length;t+=3){const [a,q,r]=[P[I[t]],P[I[t+1]],P[I[t+2]]],e=[q[0]-a[0],q[1]-a[1],q[2]-a[2]],f=[r[0]-a[0],r[1]-a[1],r[2]-a[2]],x=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];for(let j=0;j<3;j++)for(let d=0;d<3;d++)nn[I[t+j]][d]+=x[d]}}
  P.forEach((v,i)=>{const l=Math.hypot(...nn[i])||1;this.p.push(...v);this.n.push(nn[i][0]/l,nn[i][1]/l,nn[i][2]/l);this.c.push(...this.col);this.k.push(this.kd,this.ao)});for(const i of I)this.i.push(b+i);return this}
 // stations [z, top, bottom, half width, squareness (2 round .. 6 square), x] joined into one smooth body, ends rounded off
 loft(st,seg=18,rim=0.0022){const E=(s,d)=>{const h=(s[1]-s[2])/2,r=Math.min(rim,h*.5,s[3]*.5);return [[s[0]+d*r*.3,s[1]-r*.35,s[2]+r*.35,s[3]-r*.35,s[4],s[5]],[s[0]+d*r,s[1]-r,s[2]+r,s[3]-r,s[4],s[5]]]};
  const s0=st[0],s1=st[st.length-1],d=Math.sign(s0[0]-s1[0])||1,a=E([...s0],-0),R=[];void a;
  const lo=E([s0[0]-d*rim,...s0.slice(1)],d),hi=E([s1[0]+d*rim,...s1.slice(1)],-d);R.push(lo[1],lo[0],[s0[0]-d*rim,...s0.slice(1)],...st.slice(1,-1),[s1[0]+d*rim,...s1.slice(1)],hi[0],hi[1]);
  const P=[],I=[];for(const q of R){const cy=(q[1]+q[2])/2,h=(q[1]-q[2])/2,e=2/(q[4]||3);for(let i=0;i<seg;i++){const t=(i+.5)/seg*6.28319,c=Math.cos(t),s=Math.sin(t);P.push([(q[5]||0)+q[3]*Math.sign(c)*Math.abs(c)**e,cy+h*Math.sign(s)*Math.abs(s)**e,q[0]])}}
  const n=R.length,f=d>0?1:0;for(let k=0;k<n-1;k++)for(let i=0;i<seg;i++){const j=(i+1)%seg,a=k*seg+i,b=k*seg+j,c=a+seg,e=b+seg;if(f)I.push(a,c,b,b,c,e);else I.push(a,b,c,b,e,c)}
  const cap=(k,z)=>{const b=P.length,q=R[k];for(let i=0;i<seg;i++)P.push([...P[k*seg+i]]);P.push([(q[5]||0),(q[1]+q[2])/2,q[0]]);for(let i=0;i<seg;i++){const j=(i+1)%seg;if(z>0===true)I.push(b+i,b+j,b+seg);else I.push(b+j,b+i,b+seg)}};cap(0,d);cap(n-1,-d);return this.add(P,I)}
 // round bars: stations [z, radius] around the line x,y
 rod(x,y,st,seg=14){return this.loft(st.map(([z,r])=>[z,y+r,y-r,r,2,x]),seg,0.0012)}
 bar(z0,z1,y0,y1,hw,x=0,sq=6,rim=.0016){return this.loft([[z0,y1,y0,hw,sq,x],[(z0+z1)/2,y1,y0,hw,sq,x],[z1,y1,y0,hw,sq,x]],16,rim)}
 // a flat plate cut to an outline of [z,y] points, thickness 2*hw round x
 plate(o,x,hw,bev=.0012,hole){const sh=new T.Shape(o.map(q=>new T.Vector2(q[0],q[1])));if(hole)sh.holes.push(new T.Path(hole.map(q=>new T.Vector2(q[0],q[1]))));const g=new T.ExtrudeGeometry(sh,{depth:2*hw-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev*.8,bevelOffset:-bev*.8,bevelSegments:2,steps:1,curveSegments:8}),p=g.attributes.position,P=[],I=[];
  for(let i=0;i<p.count;i++){P.push([p.getZ(i)-hw+bev+x,p.getY(i),p.getX(i)])}for(let i=0;i<p.count;i+=3)I.push(i,i+2,i+1);g.dispose();return this.add(P,I)}
 // a bent wire or tube through points, radius r
 wire(pts,r,seg=8,close){const c=new T.CatmullRomCurve3(pts.map(q=>new V3(...q)),!!close,'centripetal'),g=new T.TubeGeometry(c,Math.max(6,pts.length*5),r,seg,!!close),p=g.attributes.position,m=g.attributes.normal,P=[],N=[];for(let i=0;i<p.count;i++){P.push([p.getX(i),p.getY(i),p.getZ(i)]);N.push([m.getX(i),m.getY(i),m.getZ(i)])}const I=[...g.index.array];g.dispose();return this.add(P,I,N)}
 ball(x,y,z,rx,ry,rz){const g=new T.SphereGeometry(1,12,9),p=g.attributes.position,P=[],N=[];for(let i=0;i<p.count;i++){const a=[p.getX(i),p.getY(i),p.getZ(i)];P.push([x+a[0]*rx,y+a[1]*(ry||rx),z+a[2]*(rz||rx)]);N.push([a[0]/rx,a[1]/(ry||rx),a[2]/(rz||rx)])}const I=[...g.index.array];g.dispose();return this.add(P,I,N)}
 // a ring facing the eye (rear sights), and a cross pin or screw head on the side
 ring(x,y,z,r,t,d=.004){const P=[],I=[],n=22;for(let i=0;i<n;i++){const a=i/n*6.28319,c=Math.cos(a),s=Math.sin(a);for(const [rr,zz]of[[r,d/2],[r+t*.5,d/2+t*.25],[r+t,d/2],[r+t,-d/2],[r,-d/2]])P.push([x+c*rr,y+s*rr,z+zz])}for(let i=0;i<n;i++)for(let j=0;j<5;j++){const a=i*5+j,b=i*5+(j+1)%5,c=((i+1)%n)*5+j,e=((i+1)%n)*5+(j+1)%5;I.push(a,b,c,b,e,c)}return this.add(P,I)}
 pin(x,y,z,r,w){const P=[],I=[],n=12,s=Math.sign(w);for(const [xx,rr]of[[0,r],[w*.7,r],[w,r*.8]])for(let i=0;i<n;i++){const a=i/n*6.28319;P.push([x+xx,y+Math.cos(a)*rr,z+Math.sin(a)*rr])}P.push([x+w,y,z]);for(let k=0;k<2;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j;s>0?I.push(a,b,a+n,b,b+n,a+n):I.push(a,a+n,b,b,a+n,b+n)}for(let i=0;i<n;i++){const j=(i+1)%n;s>0?I.push(2*n+i,2*n+j,3*n):I.push(2*n+j,2*n+i,3*n)}return this.add(P,I)}
 // a cartridge pointing to -z: brass case, copper bullet
 round(x,y,z,l=.0635,r=.0056,b=.021){this.use('brass',4);this.rod(x,y,[[z+l*.0,r*1.02],[z-.004,r*1.02],[z-.0045,r*.86],[z-.007,r],[z-l*.72,r*.94],[z-l*.84,r*.68],[z-l,r*.68]],10);this.use('copper',4);return this.rod(x,y,[[z-l,r*.64],[z-l-b*.4,r*.6],[z-l-b*.8,r*.32],[z-l-b,r*.12]],10)}
 mesh(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('aC',new T.Float32BufferAttribute(this.c,3));g.setAttribute('aK',new T.Float32BufferAttribute(this.k,2));g.setIndex(this.i);rest(g,this.r&&this.r.p,this.r&&this.r.n);const m=new T.Mesh(g,clay());m.frustumCulled=false;return m}}
// ---------- the hand ----------
// A right hand: wrist at 0,0,0, fingers to -z, back of the hand up, thumb on the left (-x). f = [bend at the knuckle, bend in the middle, sideways] for index..little finger, t = the thumb's three bones as directions
const FL=[[.044,.027,.022],[.049,.031,.023],[.045,.029,.023],[.035,.022,.020]],FR=[[.0118,.0105,.0092],[.0122,.0109,.0095],[.0116,.0103,.0090],[.0102,.0090,.0080]],FB=[[-.0315,.002,-.092],[-.0100,.0045,-.0965],[.0115,.003,-.092],[.0310,-.002,-.083]];
const POSE={
 grip:{f:[[.42,.55,.1],[1.22,1.35,0],[1.28,1.35,-.03],[1.3,1.3,-.08]],t:[[-.42,-.55,-.72],[.35,-.55,-.76],[.75,-.35,-.55]]},   // round the wrist of a stock, finger inside the guard
 grip2:{f:[[.72,.95,.1],[1.22,1.35,0],[1.28,1.35,-.03],[1.3,1.3,-.08]],t:[[-.42,-.55,-.72],[.35,-.55,-.76],[.75,-.35,-.55]]}, // the same, trigger pulled
 hold:{f:[[.62,.72,.10],[.66,.76,.02],[.70,.78,-.05],[.74,.80,-.12]],t:[[-.72,-.42,-.55],[-.25,-.62,-.74],[.05,-.72,-.69]]},     // under a fore-end
 pinch:{f:[[.95,.62,.06],[1.0,.66,0],[1.12,.85,-.03],[1.2,1.0,-.08]],t:[[-.35,-.62,-.70],[.10,-.62,-.78],[.22,-.45,-.86]]},       // a clip or a cartridge between thumb and fingers
 knob:{f:[[1.05,1.15,.05],[1.1,1.15,0],[1.25,1.3,-.03],[1.35,1.35,-.06]],t:[[-.25,-.60,-.76],[.40,-.45,-.80],[.62,-.25,-.74]]},   // a bolt handle
 thumb:{f:[[.75,.95,.05],[.85,1.05,0],[.95,1.1,-.03],[1.05,1.1,-.06]],t:[[-.62,-.35,-.70],[-.30,-.55,-.78],[.02,-.66,-.75]]},     // pressing down with the thumb
 mag:{f:[[.70,.85,.06],[.74,.88,0],[.80,.90,-.04],[.86,.92,-.1]],t:[[-.80,-.38,-.46],[-.42,-.66,-.62],[-.05,-.80,-.60]]},          // round a magazine
 flat:{f:[[.18,.22,.10],[.14,.20,.02],[.18,.24,-.06],[.26,.30,-.14]],t:[[-.80,-.20,-.56],[-.50,-.25,-.83],[-.30,-.30,-.90]]}};
POSE.belt=POSE.pinch;
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)};
function bones(o){const C=[],N=[],J=[];// capsules [ax,ay,az,bx,by,bz,r0,r1]
 for(let i=0;i<4;i++){let p=FB[i],a=0;const [m,q,s]=o.f[i];const B=[m,q,q*.62];for(let j=0;j<3;j++){a+=B[j];const l=FL[i][j],d=[Math.sin(s)*Math.cos(a)*-1,-Math.sin(a),-Math.cos(a)*Math.cos(s)],e=[p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l];C.push([...p,...e,FR[i][j],j<2?FR[i][j+1]:FR[i][2]*.93]);J.push([...p,FR[i][j]]);if(j===2)N.push({p:[p[0]+d[0]*l*.72,p[1]+d[1]*l*.72,p[2]+d[2]*l*.72],d,u:[0,Math.cos(a),-Math.sin(a)],r:FR[i][2]});p=e}}
 let p=[-.024,-.010,-.028];const TL=[.043,.034,.028],TR=[.0168,.0132,.0118,.0102];for(let j=0;j<3;j++){const d=nrm(o.t[j]),e=p.map((q,i)=>q+d[i]*TL[j]);C.push([...p,...e,TR[j],TR[j+1]]);if(j)J.push([...p,TR[j]]);if(j===2){let u=[-.75,.62,.1];const w=u[0]*d[0]+u[1]*d[1]+u[2]*d[2];u=nrm(u.map((q,i)=>q-w*d[i]));N.push({p:p.map((q,i)=>q+d[i]*TL[j]*.74),d,u,r:TR[3]*1.12})}p=e}
 return {C,N,J}}
const PALM=[[-.022,.000,-.030,-.0290,.001,-.088,.0165,.0145],[-.004,.001,-.022,-.0080,.0030,-.092,.0180,.0150],[.013,.000,-.022,.0120,.0015,-.088,.0175,.0145],[.026,-.003,-.026,.0290,-.0025,-.080,.0160,.0135],[-.0105,-.002,.010,-.010,-.001,-.024,.0195,.0200],[.0115,-.002,.010,.012,-.001,-.024,.0195,.0200],[-.020,-.010,-.022,-.026,-.012,-.060,.0185,.0140]];
const cdist=(c,x,y,z)=>{const dx=c[3]-c[0],dy=c[4]-c[1],dz=c[5]-c[2],qx=x-c[0],qy=y-c[1],qz=z-c[2];let h=(qx*dx+qy*dy+qz*dz)/(dx*dx+dy*dy+dz*dz);h=h<0?0:h>1?1:h;return Math.hypot(qx-dx*h,qy-dy*h,qz-dz*h)-(c[6]+(c[7]-c[6])*h)};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function handSdf(B){const bx=[0,1,2,3].map(i=>{const c=B.C.slice(i*3,i*3+3),m=[0,1,2].map(a=>(c[0][a]+c[2][a+3])/2);let r=0;for(const q of c)for(const o of[0,3])r=Math.max(r,Math.hypot(q[o]-m[0],q[o+1]-m[1],q[o+2]-m[2])+q[6]);return [...m,r]});return(x,y,z)=>{let d=9;for(const c of PALM)d=smin(d,cdist(c,x,y,z),.016);let t=9;for(let j=0;j<3;j++)t=smin(t,cdist(B.C[12+j],x,y,z),.006);d=smin(d,t,.015);
  for(let i=0;i<4;i++){const s=bx[i];if(Math.hypot(x-s[0],y-s[1],z-s[2])-s[3]>d+.006)continue;let f=9;for(let j=0;j<3;j++)f=smin(f,cdist(B.C[i*3+j],x,y,z),.005);d=smin(d,f,.0052)}
  if(d<.02&&d>-.02)for(const q of B.J){const e=Math.hypot(x-q[0],y-q[1],z-q[2]);if(e<.03)d-=.0011*Math.exp(-((e-q[3])**2)/.00003)} // knuckles
  return d}}
// surface nets: the skin over the distance field
function*skinSteps(f,lo,hi,h){const nx=Math.ceil((hi[0]-lo[0])/h),ny=Math.ceil((hi[1]-lo[1])/h),nz=Math.ceil((hi[2]-lo[2])/h),V=new Float32Array((nx+1)*(ny+1)*(nz+1)).fill(1),id=(i,j,k)=>i+(nx+1)*(j+(ny+1)*k),b=4;
 for(let k=0;k<=nz;k+=b){yield;for(let j=0;j<=ny;j+=b)for(let i=0;i<=nx;i+=b){const c=f(lo[0]+(i+1.5)*h,lo[1]+(j+1.5)*h,lo[2]+(k+1.5)*h),far=Math.abs(c)>h*3.6;for(let kk=k;kk<Math.min(k+b,nz+1);kk++)for(let jj=j;jj<Math.min(j+b,ny+1);jj++)for(let ii=i;ii<Math.min(i+b,nx+1);ii++)V[id(ii,jj,kk)]=far?c:f(lo[0]+ii*h,lo[1]+jj*h,lo[2]+kk*h)}}yield;
 const P=[],I=[],M=new Int32Array(V.length).fill(-1);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let s=0,x=0,y=0,z=0,n=0;const v=[];for(let c=0;c<8;c++){v[c]=V[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(v[c]<0)s|=1<<c}if(s===0||s===255)continue;
  for(let a=0;a<8;a++)for(const e of[1,2,4]){if(a&e)continue;const q=a|e;if(v[a]<0===v[q]<0)continue;const t=v[a]/(v[a]-v[q]);x+=(a&1)+(e===1?t:0);y+=(a>>1&1)+(e===2?t:0);z+=(a>>2)+(e===4?t:0);n++}
  M[id(i,j,k)]=P.length;P.push([lo[0]+(i+x/n)*h,lo[1]+(j+y/n)*h,lo[2]+(k+z/n)*h])}
 const q=(a,b,c,d,w)=>{if(a<0||b<0||c<0||d<0)return;w?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
 for(let k=1;k<nz;k++)for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){const s=V[id(i,j,k)]<0;if(s!==V[id(i+1,j,k)]<0)q(M[id(i,j-1,k-1)],M[id(i,j,k-1)],M[id(i,j,k)],M[id(i,j-1,k)],s);if(s!==V[id(i,j+1,k)]<0)q(M[id(i-1,j,k-1)],M[id(i-1,j,k)],M[id(i,j,k)],M[id(i,j,k-1)],s);if(s!==V[id(i,j,k+1)]<0)q(M[id(i-1,j-1,k)],M[id(i,j-1,k)],M[id(i,j,k)],M[id(i-1,j,k)],s)}
 const e=h*.6,N=[];for(let i=0;i<P.length;i++){const p=P[i];if(i%300===299)yield;N.push(nrm([f(p[0]+e,p[1],p[2])-f(p[0]-e,p[1],p[2]),f(p[0],p[1]+e,p[2])-f(p[0],p[1]-e,p[2]),f(p[0],p[1],p[2]+e)-f(p[0],p[1],p[2]-e)]))}return {P,N,I}}
// where every point of a closed hand sits on the open hand (pose 'flat'), so the skin keeps its marks in every pose
const frame=(c,u)=>{const d=nrm([c[3]-c[0],c[4]-c[1],c[5]-c[2]]),k=u[0]*d[0]+u[1]*d[1]+u[2]*d[2],v=nrm(u.map((q,i)=>q-k*d[i]));return [d,v,[d[1]*v[2]-d[2]*v[1],d[2]*v[0]-d[0]*v[2],d[0]*v[1]-d[1]*v[0]]]};
const frames=o=>{const B=bones(o),F=[];for(let i=0;i<4;i++){const [m,q]=o.f[i],e=[m,q,q*.62];let a=0;for(let j=0;j<3;j++){a+=e[j];F.push(frame(B.C[i*3+j],[0,Math.cos(a),-Math.sin(a)]))}}for(let j=0;j<3;j++)F.push(frame(B.C[12+j],[-.75,.62,.1]));return {C:B.C,F}};let OPEN=null;
function*restOf(o,P,N){OPEN=OPEN||frames(POSE.flat);const A0=frames(o),p=[],n=[];for(let i=0;i<P.length;i++){if(i%300===299)yield;const v=P[i],w=N[i];let pd=9;for(const c of PALM)pd=Math.min(pd,cdist(c,v[0],v[1],v[2]));const D=A0.C.map(c=>cdist(c,v[0],v[1],v[2])),lo=Math.min(pd,...D);let s=Math.exp(-(pd-lo)/.0025);const a=[v[0]*s,v[1]*s,v[2]*s],b=[w[0]*s,w[1]*s,w[2]*s];
  for(let k=0;k<D.length;k++){const e=Math.exp(-(D[k]-lo)/.0025);if(e<.02)continue;s+=e;const c=A0.C[k],f=A0.F[k],g=OPEN.F[k],h=OPEN.C[k],q=[v[0]-c[0],v[1]-c[1],v[2]-c[2]];for(let j=0;j<3;j++){a[j]+=h[j]*e;for(let t=0;t<3;t++){a[j]+=e*g[t][j]*(q[0]*f[t][0]+q[1]*f[t][1]+q[2]*f[t][2]);b[j]+=e*g[t][j]*(w[0]*f[t][0]+w[1]*f[t][1]+w[2]*f[t][2])}}}
  p.push(a.map(x=>x/s));n.push(nrm(b))}return {p,n}}
const HG={},SK={},run=g=>{let q;do q=g.next();while(!q.done);return q.value};
const handPart=(name,left,skin)=>HG[name+(left?'L':'R')+skin]||run(handSteps(name,left,skin));
// a hand is made in small steps, so that it can be made between two frames without a hitch
function*handSteps(name,left,skin){const key=name+(left?'L':'R')+skin;if(HG[key])return HG[key];const o=POSE[name],B=bones(o),f=handSdf(B),lo=[9,9,9],hi=[-9,-9,-9];for(const c of[...B.C,...PALM])for(let i=0;i<3;i++)for(const j of[0,3]){lo[i]=Math.min(lo[i],c[i+j]-.026);hi[i]=Math.max(hi[i],c[i+j]+.026)}
 const q=SK[name]||(SK[name]=yield*skinSteps(f,lo,hi,.0036)),P=new Part();P.use(skin.split(',').map(Number),2);const b=q.P.length,m=left?-1:1;P.add(q.P.map(v=>[v[0]*m,v[1],v[2]]),left?q.I.map((v,i)=>q.I[i%3===1?i+1:i%3===2?i-1:i]):q.I,q.N.map(v=>[v[0]*m,v[1],v[2]]));
 // redder knuckles and finger tips, dirt in the creases between the fingers
 for(let i=0;i<b;i++){if(i%300===299)yield;const p=q.P[i];let r=0;for(const j of B.J)r=Math.max(r,1-Math.hypot(p[0]-j[0],p[1]-j[1],p[2]-j[2])/.017);for(const j of B.N)r=Math.max(r,1-Math.hypot(p[0]-j.p[0],p[1]-j.p[1],p[2]-j.p[2])/.02);r=clamp(r,0,1)*.55;P.c[i*3]*=1+.10*r;P.c[i*3+1]*=1-.30*r;P.c[i*3+2]*=1-.34*r;const n=q.N[i],c=f(p[0]+n[0]*.009,p[1]+n[1]*.009,p[2]+n[2]*.009);P.k[i*2+1]=clamp(.25+c/.009*.75,.25,1)}
 P.use(P.col.map((v,i)=>v*[1.25,1.2,1.15][i]),5);for(const n of B.N){const x=[n.d[1]*n.u[2]-n.d[2]*n.u[1],n.d[2]*n.u[0]-n.d[0]*n.u[2],n.d[0]*n.u[1]-n.d[1]*n.u[0]],g=new T.SphereGeometry(1,8,6),p=g.attributes.position,V=[],W=[];for(let i=0;i<p.count;i++){const a=[p.getX(i)*n.r*.62,p.getY(i)*n.r*.22,p.getZ(i)*n.r*.85],b0=[0,1,2].map(j=>n.p[j]+x[j]*a[0]+n.d[j]*a[2]),at=h=>f(b0[0]+n.u[0]*h,b0[1]+n.u[1]*h,b0[2]+n.u[2]*h);let c=n.r*.2;while(c<n.r*2&&at(c)<0)c+=.0004;const v=[0,1,2].map(j=>b0[j]+n.u[j]*(c+a[1]*.5+.0003)),w=[0,1,2].map(j=>{const q=v.slice(),e=v.slice();q[j]+=.0015;e[j]-=.0015;return (f(...q)-f(...e))/.003*2+x[j]*p.getX(i)*.6+n.d[j]*p.getZ(i)*.5});V.push([v[0]*m,v[1],v[2]]);W.push([w[0]*m,w[1],w[2]])}const I=[...g.index.array];if(left)for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}P.add(V,I,W);g.dispose()}
 const V0=[],N0=[];for(let i=0;i<P.p.length;i+=3){V0.push([P.p[i]*m,P.p[i+1],P.p[i+2]]);N0.push([P.n[i]*m,P.n[i+1],P.n[i+2]])}const rs=yield*restOf(o,V0,N0);P.r={p:rs.p.flatMap(v=>[v[0]*m,v[1],v[2]]),n:rs.n.flatMap(v=>[v[0]*m,v[1],v[2]])};
 return HG[key]=P.mesh().geometry}
const SG={};
function sleeveGeo(hex){if(SG[hex])return SG[hex];const c=new T.Color(hex),P=new Part();{const l=c.r*.3+c.g*.6+c.b*.1;c.r+=(l-c.r)*.38;c.g+=(l-c.g)*.38;c.b+=(l-c.b)*.38}P.use([c.r**1.9*1.15,c.g**1.9*1.15,c.b**1.9*1.15],3);const V=[],I=[],n=22,R=[];// cuff first, then folds up to the elbow
 R.push([.018,.027],[.014,.0315],[.012,.0365],[.016,.0395],[.028,.0400],[.040,.0395],[.046,.0372],[.050,.0368]);for(let i=1;i<=26;i++)R.push([.05+i*.0175,.0372+.020*Math.min(1,i/16)]);
 R.forEach(([z,r],k)=>{for(let i=0;i<n;i++){const t=i/n*6.28319,w=k<8?0:Math.min(1,(k-7)/3),f=w*(.0042*Math.sin(z*95+1.7*Math.sin(t+z*9)+.8*Math.sin(2*t))+.0022*Math.sin(z*210+3*Math.sin(t*2+1)));V.push([Math.cos(t)*(r+f),Math.sin(t)*(r+f)*.97,z])}});
 for(let k=0;k<R.length-1;k++)for(let i=0;i<n;i++){const j=(i+1)%n,a=k*n+i,b=k*n+j;I.push(a,b,a+n,b,b+n,a+n)}P.add(V,I);return SG[hex]=P.mesh().geometry}
A.FPK={rest,hasHand:(name,left,skin)=>!!HG[name+(left?'L':'R')+skin],handSteps,Part,K,COL,POSE,clay,handPart,sleeveGeo,U,V3,L,ease,mix,bones};
})(window.AH);
