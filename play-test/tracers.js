// Tracers in the look of the film FURY: every shell and machine-gun round is a glowing bolt with a white-hot core, red for the Allied/US side and green for
// the Germans/NVA (who really did use green in Vietnam). Bounced rounds keep glowing as they fly off, and hits throw showers of streaking sparks.
// A tank shell is a burning ember with a short tapering tail, not a beam (Kevin: the first version looked "too lasery").
// Everything is one instanced draw call: a camera-facing capsule per bolt, sized in pixels between a floor (still visible far away) and a ceiling (never fills a gun sight).
(function(A){
const T=window.THREE,r=(a,b)=>A.rand(a,b);
const RED=[1,0.09,0.04],GREEN=[0.12,1,0.28],col=team=>team==='GER'?GREEN:RED;
const N=700,MIN={shell:0.0043,trail:0.0012,mg:0.0027,hmg:0.005,spark:0.0010,mist:-1},MAX={shell:0.0135,trail:0.0035,mg:0.008,hmg:0.011,spark:0.004,mist:0.6}; // half widths as a share of the picture height
let G=null,n=0;const ghosts=[],bolts=[],sparks=[],puffs=[];
const VS=`attribute vec3 iA;attribute vec3 iB;attribute vec3 iC;attribute vec4 iP;uniform vec2 res;varying vec2 vL;varying float vS;varying float vH;varying vec3 vC;varying float vK;varying float vM;
void main(){vM=iP.z<0.0?1.0:iP.w>0.01?2.0:0.0;vec4 a=viewMatrix*vec4(iA,1.0),b=viewMatrix*vec4(iB,1.0);const float nz=-0.3;
 if(a.z>nz&&b.z>nz){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}
 if(a.z>nz)a=mix(b,a,(nz-b.z)/(a.z-b.z));else if(b.z>nz)b=mix(a,b,(nz-a.z)/(b.z-a.z));
 vec4 ca=projectionMatrix*a,cb=projectionMatrix*b;vec2 pa=ca.xy/ca.w*res*0.5,pb=cb.xy/cb.w*res*0.5;vec2 d=pb-pa;float L=length(d);d=L>0.01?d/L:vec2(1.0,0.0);
 float dist=min(-a.z,-b.z);float hw=clamp(iP.x*projectionMatrix[1][1]*res.y*0.5/dist,max(iP.z,0.0)*res.y,iP.w*res.y);
 float e=position.y,x=mix(-hw,L+hw,e);vec2 q=pa+d*x+vec2(-d.y,d.x)*hw*position.x;float z=mix(ca.z/ca.w,cb.z/cb.w,e);
 vL=vec2(x,hw*position.x);vS=L;vH=hw;vC=iC;vK=iP.y;gl_Position=vec4(q/(res*0.5),z,1.0);}`;
const FS=`varying vec2 vL;varying float vS;varying float vH;varying vec3 vC;varying float vK;varying float vM;
void main(){float x=clamp(vL.x,0.0,vS);float d=length(vec2(vL.x-x,vL.y))/vH;if(d>1.0)discard;float t=vS>0.5?x/vS:1.0;
 if(vM>1.5){d/=mix(0.3,1.0,t);if(d>1.0)discard;float h=smoothstep(0.55,1.0,t),g=exp(-d*d*3.4)*(1.0-d*d),c=(1.0-smoothstep(0.05,0.5,d))*h,k=vK*mix(0.08,1.0,t*t); // shell: hot at the front, dying embers behind
  gl_FragColor=vec4((mix(vC,vC+vec3(0.05,0.1,0.02),h)*g*1.1+mix(vC,vec3(1.0,0.88,0.74),0.62)*c)*k,min(1.0,g)*k);return;}
 if(vM>0.5){float a=vK*(1.0-d*d)*(1.0-d*d);gl_FragColor=vec4(vC*a,a);return;} // soft puff: red mist
 float glow=exp(-d*d*3.2)*(1.0-d*d),core=1.0-smoothstep(0.12,0.46,d),k=vK*mix(0.12,1.0,t*t);
 gl_FragColor=vec4((vC*glow*1.25+mix(vC,vec3(1.0),0.7)*core)*k,min(1.0,glow*1.1)*k);}`; // the glow also covers what is behind it, or red would wash out to pale orange against a bright sky
const init0=A.initFX;A.initFX=function(scene){init0(scene);G=null;ghosts.length=bolts.length=sparks.length=puffs.length=0;if(A.HEADLESS)return;
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 const at=(k,s)=>{const b=new T.InstancedBufferAttribute(new Float32Array(N*s),s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b};
 G={a:at('iA',3),b:at('iB',3),c:at('iC',3),p:at('iP',4),g};g.instanceCount=0;
 const m=new T.ShaderMaterial({uniforms:{res:{value:new T.Vector2(1280,720)}},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,toneMapped:false});
 const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=5;me.onBeforeRender=rn=>rn.getDrawingBufferSize(m.uniforms.res.value);scene.add(me)};
function put(ax,ay,az,bx,by,bz,c,w,k,kind){if(n>=N)return;const i=n*3,j=n*4;G.a.array[i]=ax;G.a.array[i+1]=ay;G.a.array[i+2]=az;G.b.array[i]=bx;G.b.array[i+1]=by;G.b.array[i+2]=bz;
 G.c.array[i]=c[0];G.c.array[i+1]=c[1];G.c.array[i+2]=c[2];G.p.array[j]=w;G.p.array[j+1]=k;G.p.array[j+2]=MIN[kind];G.p.array[j+3]=MAX[kind];n++}
function ghost(a,b,c,w,k,life,kind){if(ghosts.length>110)ghosts.shift();ghosts.push({ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,c,w,k,life,max:life,kind})}
const side=s=>col(s.owner&&s.owner.team);
// a round struck something at p: finish its streak right there, even if it was fired this very frame, and start a fresh one from the bounce
A.trace=function(s,p){if(!G||s.dim)return;const a=s.tp||s.org,mg=s.type==='MG';if(a)ghost(a,p,side(s),mg?0.09:0.08,mg?0.75:0.4,mg?0.05:0.08,mg?'mg':'trail');s.tp=p.clone();s.org=s.tp};
// infantry small arms: picture only, the hit is already decided
A.bolt=function(x,y,z,d,len,team,mg){if(!G)return;if(bolts.length>=(A.sel&&A.sel.q==='low'?20:44))bolts.shift();bolts.push({x,y,z,dx:d.x,dy:d.y,dz:d.z,len,t:0,c:col(team),mg})};
function spark(x,y,z,vx,vy,vz,life,w){if(!G)return;if(sparks.length>=(A.sel&&A.sel.q==='low'?80:230))sparks.shift();sparks.push({x,y,z,vx,vy,vz,life,max:life,w})}
A.puff=function(x,y,z,vx,vy,vz,life,size,grow,c,k){if(!G)return;if(puffs.length>=80)puffs.shift();puffs.push({x,y,z,vx,vy,vz,life,max:life,size,grow,c,k})};
function shower(x,y,z,c,lo,hi,up,life){if(A.sel&&A.sel.q==='low')c=Math.ceil(c*0.5);for(let i=0;i<c;i++){const a=r(0,6.283),e=r(-0.15,1),q=Math.sqrt(Math.max(0,1-e*e)),v=r(lo,hi);spark(x,y,z,Math.cos(a)*q*v,e*v*up,Math.sin(a)*q*v,life*r(0.5,1.2),r(0.02,0.05))}}
// sparks thrown along the path a bounced round leaves on
A.sparkFan=function(p,v,c){if(!G)return;const l=Math.hypot(v.x,v.y,v.z)||1;for(let i=0;i<c;i++){const s=r(18,55),k=0.32;spark(p.x,p.y,p.z,(v.x/l+r(-k,k))*s,(v.y/l+r(-k,k))*s,(v.z/l+r(-k,k))*s,r(0.2,0.6),r(0.025,0.06))}};
const burst0=A.burst;A.burst=function(kind,x,y,z,size){
 if(G&&kind==='spark'){A.fx('flash',x,y,z,0,0,0,0.08,1.3);shower(x,y,z,22,7,26,0.9,0.5);A.fx('dust',x,y,z,0,0.8,0,0.8,0.5,1.1);return}
 if(G&&kind==='ping'){shower(x,y,z,4,4,14,0.9,0.2);return}
 burst0(kind,x,y,z,size);if(!G)return;
 if(kind==='pen')shower(x,y,z,30,8,34,0.9,0.6);
 else if(kind==='kill')shower(x,y+1.2,z,44,10,38,1.1,1.1);
 else if(kind==='he')shower(x,y+0.3,z,Math.round(12*(size||1)),14,40,1,0.45);
 else if(kind==='chip')shower(x,y,z,7,5,16,0.9,0.35);
 else if(kind==='divot'){shower(x,y+0.1,z,6,6,18,1,0.35);for(let i=0;i<6;i++)A.fx('dirt',x,y,z,r(-1.6,1.6),r(8,15),r(-1.6,1.6),1.4,r(0.2,0.42),0,16);A.fx('dust',x,y+1,z,0,2.4,0,1.8,1.1,1.6)}};
const fx0=A.updateFX;A.updateFX=function(dt){fx0(dt);if(!G)return;n=0;
 for(let i=puffs.length-1;i>=0;i--){const f=puffs[i];f.life-=dt;if(f.life<=0){puffs.splice(i,1);continue}const q=Math.max(0,1-dt*2.2);f.vx*=q;f.vy=f.vy*q-0.25*dt;f.vz*=q;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.size+=f.grow*dt;const u=f.life/f.max;
  put(f.x,f.y,f.z,f.x,f.y,f.z,f.c,f.size,f.k*Math.min(1,u*1.6),'mist')}
 for(const s of A.shells){if(!s.alive||s.t===s.dt||s.type==='ROCKET'||s.dim&&!s.rico)continue;s.dt=s.t;const mg=s.type==='MG',p=s.p,v=s.v,sp=v.length()||1,o=s.org,far=o?Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z):1e9;
  const len=Math.min(far,sp*(mg?0.016:0.019)),k=len/sp,c=side(s),f=s.rico?0.7+0.3*Math.sin(s.t*70):1; // a tumbling ricochet flickers
  if(!mg&&s.tp)ghost(s.tp,p,c,0.06,0.16*f,0.1,'trail');s.tp=p.clone();
  put(p.x-v.x*k,p.y-v.y*k,p.z-v.z*k,p.x,p.y,p.z,c,mg?(s.hmg?0.24:0.15):0.29+s.cal/850,(mg?(s.hmg?1:0.85):s.type==='HE'?0.85:1)*f,mg?(s.hmg?'hmg':'mg'):'shell')}
 for(let i=ghosts.length-1;i>=0;i--){const g=ghosts[i];g.life-=dt;if(g.life<=0){ghosts.splice(i,1);continue}put(g.ax,g.ay,g.az,g.bx,g.by,g.bz,g.c,g.w,g.k*g.life/g.max,g.kind)}
 for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.t+=dt;const h=b.t*620,e=Math.min(h,b.len),a=Math.max(0,h-9);if(a>=b.len){bolts.splice(i,1);continue}
  put(b.x+b.dx*a,b.y+b.dy*a,b.z+b.dz*a,b.x+b.dx*e,b.y+b.dy*e,b.z+b.dz*e,b.c,b.mg?0.11:0.07,b.mg?0.8:0.5,'mg')}
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.life-=dt;if(s.life<=0){sparks.splice(i,1);continue}s.vy-=13*dt;const q=1-dt*1.2;s.vx*=q;s.vz*=q;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
  if(s.vy<0){const g=A.H(s.x,s.z)+0.03;if(s.y<g){s.y=g;s.vy*=-0.35;s.vx*=0.55;s.vz*=0.55}}
  const k=s.life/s.max;put(s.x-s.vx*0.028,s.y-s.vy*0.028,s.z-s.vz*0.028,s.x,s.y,s.z,[1,0.28+0.5*k,0.05+0.3*k*k],s.w,Math.min(1,k*1.6),'spark')}
 G.g.instanceCount=n;for(const b of[G.a,G.b,G.c,G.p])b.needsUpdate=true};
// ---------- light that travels with the rounds ----------
// At night and at dusk the brightest rounds near the camera each carry a small light over the ground. A few lights only, made before the first frame,
// because the number of lights in a scene can't change without rebuilding every material.
let SL=[];
A.initShellLights=function(scene){SL=[];if(A.HEADLESS||!A.weather||A.range||!/night|dusk/.test(A.weather.name))return;const q=A.sel&&A.sel.q,c=q==='low'?1:q==='high'?3:2,dk=/night/.test(A.weather.name)?1:0.6;
 for(let i=0;i<c;i++){const l=new T.PointLight(0xffffff,0,60,1.3);scene.add(l);SL.push({l,s:null,k:0,dk})}};
const lw=(s,cam)=>{if(!s.alive||s.type==='ROCKET')return 0;const o=s.org0||s.org,f=o?Math.hypot(s.p.x-o.x,s.p.y-o.y,s.p.z-o.z):99;if(f<14)return 0;return (s.type==='MG'?0.3:0.8+s.cal/200)/(1+cam.distanceTo(s.p)/120)};
function shellLights(dt){const cam=A.camPos;if(!SL.length||!cam)return;const used=new Set();for(const q of SL)if(q.s&&!q.s.alive)q.s=null;else if(q.s)used.add(q.s);
 let best=null,bw=0.04;for(const s of A.shells){if(used.has(s))continue;const w=lw(s,cam);if(w>bw){bw=w;best=s}}
 if(best){let q=SL.find(q=>!q.s);if(!q){q=SL.reduce((a,b)=>lw(a.s,cam)<lw(b.s,cam)?a:b);if(lw(q.s,cam)*1.5>bw)q=null}if(q){q.s=best;q.k=0}}
 for(const q of SL){const l=q.l,s=q.s;if(s){const mg=s.type==='MG',c=side(s);q.k=Math.min(1,q.k+dt*14);l.position.copy(s.p);l.position.y=Math.max(l.position.y,A.H(s.p.x,s.p.z)+(s.type==='MG'?2.2:5));l.color.setRGB(Math.min(1,c[0]+0.12),c[1]*0.8+0.16,c[2]*0.7+0.07);l.distance=mg?26:80;l.intensity=q.k*q.dk*(mg?1.3:3.2)}
  else l.intensity=l.intensity<0.03?0:l.intensity*Math.exp(-dt*12)}} // the glow lingers for a moment where the round struck
A.shellLights=()=>SL.map(q=>[q.l.intensity,q.l.position.x,q.l.position.z]);
{const u0=A.updateFX;A.updateFX=function(dt){u0(dt);shellLights(dt)}}
A.tracerState=()=>({n,puffs:puffs.length,ghosts:ghosts.length,bolts:bolts.length,sparks:sparks.length});
})(window.AH);
