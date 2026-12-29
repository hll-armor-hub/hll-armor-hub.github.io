// Landmarks for the towns laid out after the real place: one church builder per town (realtown.js draws Carentan's), plus small things a map file
// asks for by name in real.feats: ['pump', x, y, yaw]. Plain boxes and flat panels only, merged into the map's tiles: no extra draw calls.
(function(A){
const T=THREE,W=A._w;let Q=null,G=null,RG=null;const H2=()=>A.HALF,DK=0x23252a;
function init(){if(Q)return;Q=new T.PlaneGeometry(1,1);RG=W.roofGeoW();const s=new T.Shape();s.moveTo(-1,0);s.lineTo(1,0);s.lineTo(.72,.6);s.lineTo(0,1);s.lineTo(-.72,.6);s.closePath();G=new T.ShapeGeometry(s)}
const box=(b,c,x,y,z,w,h,d,ry,rx,rz)=>b.add(W.bgeo(),c,x,y,z,rx||0,ry||0,rz||0,w,h,d);
// a pointed window (or door) on a wall: side s of the z faces, or of the x faces when e is given
function win(b,x,y,w,h,z,s){b.add(Q,DK,x,y,s*z,0,s>0?0:Math.PI,0,w,h,1);b.add(G,DK,x,y+h/2,s*z,0,s>0?0:Math.PI,0,w/2,w*.8,1)}
function winX(b,z,y,w,h,x,s){b.add(Q,DK,s*x,y,z,0,s*Math.PI/2,0,w,h,1);b.add(G,DK,s*x,y+h/2,z,0,s*Math.PI/2,0,w/2,w*.8,1)}
function bays(b,w,h,d,n,o){o=o||{};for(const s of[1,-1])for(let k=0;k<n;k++){const u=-w/2+w*(k+.5)/n;win(b,u,h*.02,o.w||1.5,h*(o.h||.42),d/2+.04,s);box(b,o.c||0x9b917d,u-w/n/2,-h*.1,s*(d/2+.35),.75,h*.8,1);}}
// frame: solids placed along the church's own axis. e = toward the choir, s = to its right
function frame(c){const x=c.x-H2(),z=c.y-H2(),yaw=c.yaw||0,cs=Math.cos(yaw),sn=Math.sin(yaw),at=(e,s)=>[x+e*cs+s*sn,z-e*sn+s*cs];
 return{yaw,at,part:(e,s,w,h,d,ridgeX,col,roof,extra,flat)=>{const p=at(e,s),o=W.addChunk(A.scene,p[0],p[1],yaw,w,h,d,col,'landmark',99999,roof,{ridgeX,plain:1,extra,flat});o.chip=true;return o}}}
const CH=A.realChurches={
 // Notre-Dame-de-l'Assomption: low grey church, transept, and a square tower over the crossing with a stone railing and a saddleback roof
 sme(c){const f=frame(c),S=0xaaa08b,R=0x56544f;
  f.part(-15,0,20,8.6,13,1,S,R,(b,w,h,d)=>{winX(b,0,-h/2+1.7,2.4,3.4,w/2+.05,-1);winX(b,0,2,1.8,3,w/2+.06,-1);for(const s of[-1,1])box(b,0x9b917d,-w/2-.3,-.5,s*(d/2-.5),1,h*.95,1)});
  for(const s of[-1,1])f.part(-14.5,s*8.6,19,5,4.6,1,S,R,(b,w,h,d)=>{for(let k=0;k<4;k++){const u=-w/2+w*(k+.5)/4;win(b,u,.1,1.2,2,d/2+.04,s);box(b,0x9b917d,u-w/8,-.4,s*(d/2+.3),.7,h*.85,.9)}});
  f.part(0,0,10,9.6,25,0,S,R,(b,w,h,d)=>{for(const s of[-1,1]){win(b,0,.3,3,4.4,d/2+.04,s);for(const k of[-1,1])box(b,0x9b917d,k*(w/2-.4),-.6,s*(d/2+.35),1,h*.9,1.1)}});
  f.part(15,0,20,9.2,14,1,S,R,(b,w,h,d)=>bays(b,w,h,d,4));f.part(26.4,0,4.5,8.2,9,1,S,R,(b,w,h,d)=>{winX(b,0,.2,2,4,w/2+.05,1);bays(b,w,h,d,1)});
  const p=f.at(0,0),t=W.addChunk(A.scene,p[0],p[1],f.yaw,8.4,23,8.4,0xb0a690,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{
   for(const s of[-1,1])for(const u of[-1.7,1.7]){win(b,u,h*.27,1.25,4.6,d/2+.05,s);winX(b,u,h*.27,1.25,4.6,w/2+.05,s)}
   for(let k=0;k<4;k++){const a=k*Math.PI/2,cs=Math.cos(a),sn=Math.sin(a),o=w/2-.12;box(b,0xbdb29b,sn*o,h/2-.1,cs*o,w+.5,.35,.6,a);box(b,0xc3b8a1,sn*o,h/2+1.1,cs*o,w,.22,.25,a);for(let e=-4;e<=4;e++)box(b,0xc3b8a1,sn*o+cs*e*.98,h/2+.55,cs*o-sn*e*.98,.2,1,.2,a);box(b,0x8f8672,sn*(w/2+.02),h*.05,cs*(w/2+.02),w+.2,.3,.3,a)}
   box(b,0xb0a690,0,h/2+1,0,w-1.8,2.4,d-1.8);b.add(RG,0x55534e,0,h/2+2.1,0,0,0,0,w-1,5.2,d-1.4)}});
  W.fallable(t,{stump:11,cuts:[17],bell:1,axis:'z',kick:3});
  if(A.HEADLESS)return;const b=new A.GB(),P=0xe6e3d6,q=new T.SphereGeometry(1,10,4,0,6.283,0,1.25);b.add(q,P,0,-1.6,0,.5,0,.25,2.5,3.6,1.3);b.add(q,0xcfcab8,.9,-2.4,.2,.8,.5,-.3,1.7,2.8,1);for(let i=0;i<5;i++)b.box(.04,5,.04,0xb9b4a2,-1.4+i*.7,-3.6,.5,.05,0,(i-2)*.09); // the canopy that caught on the tower, on the square's side
  const m=b.mesh();m.material=A.mat(0xffffff,{vc:1});m.position.set(t.x+t.s*4.9,t.y+11,t.z+t.c*4.9);m.rotation.y=f.yaw;A.scene.add(m);t.tower.rig={mesh:m,at:[0,11,4.9]}}
 ,// Sainte-Barbe at the Foy crossroads: a small stone village church with a slate belfry on the ridge (its 1945 look is a guess)
 foy(c){const f=frame(c),S=0x837d6e;f.part(1.5,0,17,6.2,9,1,S,0x44464b,(b,w,h,d)=>bays(b,w,h,d,3,{w:1.1,c:0x6f6a5f}));f.part(11.5,0,3.6,5.2,6.4,1,S,0x44464b);
  const p=f.at(-9,0),t=W.addChunk(A.scene,p[0],p[1],f.yaw,5,12,5,0x8a8474,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{winX(b,0,-h/2+1.6,1.5,2.5,w/2+.05,-1);for(const s of[-1,1]){win(b,0,h*.3,1,1.8,d/2+.05,s);winX(b,0,h*.3,1,1.8,w/2+.05,s)}box(b,0x9a9588,0,h/2,0,w+.4,.3,d+.4);b.add(new T.ConeGeometry(.72,1,4),A.winter?0xcfd4d8:0x44464b,0,h/2+3.2,0,0,Math.PI/4,0,5,6.2,5);box(b,0x2a2a2a,0,h/2+6.9,0,.1,1.3,.1);box(b,0x2a2a2a,0,h/2+7,0,.1,.1,.7)}});
  W.fallable(t,{stump:5,cuts:[8.5],bell:1,axis:'z',kick:2.4})}
 ,// Maria Geboorte in Driel: tall brick village church with buttresses and a slender spire at the west end (its 1944 predecessor stood on the same spot; details are a guess)
 driel(c){const f=frame(c),S=0x875643,R=0x45474c;
  f.part(-3,0,31,11,13,1,S,R,(b,w,h,d)=>bays(b,w,h,d,5,{w:1.4,h:.36,c:0x7a4c3b}));for(const s of[-1,1])f.part(-3,s*8.8,29,5.4,4.8,1,S,R,(b,w,h,d)=>{for(let k=0;k<5;k++){const u=-w/2+w*(k+.5)/5;win(b,u,.2,1.2,2.2,d/2+.04,s);box(b,0x7a4c3b,u-w/10,-.3,s*(d/2+.3),.6,h*.9,.8)}});
  f.part(17,0,9.5,10,10.5,1,S,R,(b,w,h,d)=>{bays(b,w,h,d,2,{c:0x7a4c3b});winX(b,0,.2,1.8,4.4,w/2+.05,1)});
  const p=f.at(-21.5,0),t=W.addChunk(A.scene,p[0],p[1],f.yaw,7,22,7,0x8d5b47,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{winX(b,0,-h/2+2,2.2,3.4,w/2+.05,-1);winX(b,0,-1,1.8,4,w/2+.05,-1);for(const s of[-1,1]){for(const u of[-1.4,1.4]){win(b,u,h*.3,1.1,3.6,d/2+.05,s);winX(b,u,h*.3,1.1,3.6,w/2+.05,s)}for(const u of[-1,1]){box(b,0x7a4c3b,u*(w/2-.2),-h*.12,s*(d/2+.1),1,h*.76,1.1)}}box(b,0xb9ad96,0,h/2,0,w+.5,.4,d+.5);b.add(new T.ConeGeometry(.7,1,4),R,0,h/2+6.7,0,0,Math.PI/4,0,7,13,7);box(b,0x2a2a2a,0,h/2+14,0,.14,2,.14);box(b,0x2a2a2a,0,h/2+14.2,0,.14,.14,1.1)}});
  W.fallable(t,{stump:8,cuts:[15,22],bell:1,axis:'z',kick:3})}
 ,// Notre-Dame in Sainte-Marie-du-Mont: long grey church, and over the crossing the tall square tower with two eight-sided stages, a dome and a lantern
 smdm(c){const f=frame(c),S=0xb0a68f,R=0x4e4d4a;
  f.part(-15,0,22,8.6,12,1,S,R,(b,w,h,d)=>{winX(b,0,-h/2+1.7,2.3,3.4,w/2+.05,-1);winX(b,0,2,1.6,2.6,w/2+.06,-1)});for(const s of[-1,1])f.part(-14.5,s*8,21,4.8,4.4,1,S,R,(b,w,h,d)=>{for(let k=0;k<4;k++){const u=-w/2+w*(k+.5)/4;win(b,u,.1,1.1,1.9,d/2+.04,s);box(b,0x9b917d,u-w/8,-.4,s*(d/2+.3),.7,h*.85,.9)}});
  f.part(0,0,10,9.4,23,0,S,R,(b,w,h,d)=>{for(const s of[-1,1]){win(b,0,.4,2.6,4.2,d/2+.04,s);for(const k of[-1,1])box(b,0x9b917d,k*(w/2-.4),-.6,s*(d/2+.35),1,h*.9,1.1)}});
  f.part(15,0,20,10.4,13,1,S,R,(b,w,h,d)=>{bays(b,w,h,d,4,{h:.5});winX(b,0,.2,2.4,5,w/2+.05,1)});
  const p=f.at(0,0),t=W.addChunk(A.scene,p[0],p[1],f.yaw,7.8,20,7.8,0xb8ae98,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{const C=0xb8ae98,E=0x94897a;
   for(const s of[-1,1])for(const u of[-1.6,1.6]){win(b,u,h*.27,1.2,4,d/2+.05,s);winX(b,u,h*.27,1.2,4,w/2+.05,s)}
   box(b,E,0,h/2,0,w+.6,.4,d+.6);b.cyl(3.5,5,8,C,0,h/2+2.7,0);b.cyl(3.8,.35,8,E,0,h/2+5.3,0);b.cyl(3,3.8,8,C,0,h/2+7.3,0);b.cyl(3.3,.35,8,E,0,h/2+9.3,0);
   for(let k=0;k<8;k++){const a=k*Math.PI/4+Math.PI/8;box(b,DK,Math.sin(a)*3.25,h/2+2.8,Math.cos(a)*3.25,1,2.9,.12,a);box(b,DK,Math.sin(a)*2.8,h/2+7.4,Math.cos(a)*2.8,.85,2.1,.12,a)}
   b.add(new T.SphereGeometry(1,10,5,0,6.283,0,1.571),0x5a5852,0,h/2+9.4,0,0,0,0,2.9,2.8,2.9);b.cyl(.75,1.7,8,C,0,h/2+12.8,0);b.add(new T.ConeGeometry(.95,1.6,8),0x4b4846,0,h/2+14.4,0)}});
  W.fallable(t,{stump:11,cuts:[17,25],bell:1,axis:'z',kick:3})}
 ,// the Ingouf farmhouse by the Madeleine bridge: long, low, stone, two chimneys (Cole's command post after the bayonet charge)
 ingouf(c){const f=frame(c);f.part(0,0,22,6.2,8,1,0x9a907b,0x4e4d4a,(b,w,h,d)=>{for(const s of[-1,1]){for(let k=0;k<5;k++){const u=-w/2+w*(k+.5)/5;if(k===2)b.add(Q,0x4a3b2c,u,-h/2+1.1,s*(d/2+.05),0,s>0?0:Math.PI,0,1.2,2.2,1);else b.add(Q,DK,u,-h/2+1.6,s*(d/2+.05),0,s>0?0:Math.PI,0,1,1.4,1);b.add(Q,DK,u,h/2-1.1,s*(d/2+.05),0,s>0?0:Math.PI,0,.9,1.1,1)}box(b,0x8a7a68,s*(w/2-.6),h/2+3.6,0,.9,2.4,1.3)}})}
 ,// the chapel of La Madeleine behind Utah Beach: one small nave, a bell gable over the door
 madeleine(c){const f=frame(c);f.part(1,0,12,4.6,6.6,1,0xa59b86,0x55534e,(b,w,h,d)=>{for(const s of[-1,1])for(const u of[-3,1,4])win(b,u,.2,.8,1.7,d/2+.04,s);winX(b,0,-h/2+1.3,1.3,2,w/2+.05,-1)});
  const p=f.at(-5.4,0),t=W.addChunk(A.scene,p[0],p[1],f.yaw,1.4,10.5,4,0xaaa08b,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{winX(b,0,-h/2+1.4,1.3,2.2,w/2+.05,-1);for(const s of[-1,1])winX(b,0,h*.3,.9,1.6,w/2+.05,s);box(b,0x8f8672,0,h/2+.1,0,w+.3,.3,d+.3);box(b,0x8f8672,0,h/2+.9,0,.2,1.4,.2);box(b,0x8f8672,0,h/2+1.1,0,.2,.2,.8)}});W.fallable(t,{stump:5,cuts:[7.4],bell:1,axis:'z',kick:1.8})}
 ,// Saint-Andre in Vierville: plain stone nave and choir, tower with a stone spire (naval guns brought it down on D-Day)
 vierville(c){const f=frame(c),S=0xa89e88,R=0x4e4d4a;f.part(-7,0,18,7,9,1,S,R,(b,w,h,d)=>{bays(b,w,h,d,3,{w:1.2});winX(b,0,-h/2+1.5,1.8,2.8,w/2+.05,-1)});f.part(12,0,13,6.4,8,1,S,R,(b,w,h,d)=>{bays(b,w,h,d,2,{w:1.2});winX(b,0,.2,1.6,3.4,w/2+.05,1)});
  const p=f.at(3.6,0),t=W.addChunk(A.scene,p[0],p[1],f.yaw,6.4,15,6.4,0xb0a690,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{for(const s of[-1,1])for(const u of[-1.2,1.2]){win(b,u,h*.28,.9,2.8,d/2+.05,s);winX(b,u,h*.28,.9,2.8,w/2+.05,s)}box(b,0x94897a,0,h/2,0,w+.5,.35,d+.5);b.add(new T.ConeGeometry(.6,1,8),0x9d937d,0,h/2+5.6,0,0,Math.PI/8,0,w*.86,11,w*.86);for(const s of[-1,1])for(const u of[-1,1])b.add(new T.ConeGeometry(.7,1,4),0x9d937d,s*(w/2-.6),h/2+1.4,u*(d/2-.6),0,Math.PI/4,0,1.2,2.6,1.2)}});
  W.fallable(t,{stump:7,cuts:[11,16],bell:1,axis:'z',kick:2.6})}
 ,// the Mestrenger mill on the Kall: stone below, half-timbered above, a wheel on the stream side
 mestrenger(c){const f=frame(c);f.part(0,0,20,7.4,9.5,1,0x857d6d,0x4a4a4c,(b,w,h,d)=>{for(const s of[-1,1]){b.add(Q,0xc3baa6,0,h/4,s*(d/2+.03),0,s>0?0:Math.PI,0,w-.3,h/2-.2,1);for(let k=0;k<=8;k++)box(b,0x3f3024,-w/2+.3+k*(w-.6)/8,h/4,s*(d/2+.06),.24,h/2,.08);for(const y of[.1,h/2-.15])box(b,0x3f3024,0,y,s*(d/2+.06),w,.24,.08);for(let k=0;k<6;k++){const u=-w/2+w*(k+.5)/6;b.add(Q,DK,u,h/4,s*(d/2+.08),0,s>0?0:Math.PI,0,1,1.2,1);if(k!==2)b.add(Q,DK,u,-h/4,s*(d/2+.05),0,s>0?0:Math.PI,0,1,1.3,1);else b.add(Q,0x3b2e22,u,-h/2+1.2,s*(d/2+.05),0,s>0?0:Math.PI,0,1.6,2.4,1)}}
   b.cyl(2.3,.9,12,0x4c3a29,4,-h/2+1.9,d/2+.7,Math.PI/2,0,0);b.cyl(1.7,.96,12,0x2f251c,4,-h/2+1.9,d/2+.7,Math.PI/2,0,0)})}
 ,// Gerhardt's mill in Stalingrad: five floors of red brick, every window out, the roof gone. It still stands as a ruin
 gerhardt(c){const f=frame(c),S=0x7d4032;const g=(L,D)=>(b,w,h,d)=>{for(let r=0;r<5;r++){const y=-h/2+2+r*(h-2.4)/5;for(const s of[-1,1]){for(let k=0,n=Math.round(w/3.3);k<n;k++)b.add(Q,(k*7+r*5)%9===0?0xb9bfc4:0x17130f,-w/2+w*(k+.5)/n,y,s*(d/2+.05),0,s>0?0:Math.PI,0,1.35,2,1);for(let k=0,n=Math.round(d/3.3);k<n;k++)b.add(Q,0x17130f,s*(w/2+.05),y,-d/2+d*(k+.5)/n,0,s*Math.PI/2,0,1.35,2,1)}for(const s of[-1,1])box(b,0x6a3529,0,y+1.6,s*(d/2+.05),w+.2,.3,.25)}
   for(let k=0;k<9;k++)box(b,k%2?S:0x6a3529,-w/2+w*(k+.5)/9,h/2+.5+(k*37%5)*.35,(k%2?1:-1)*(d/2-.4),w/9,1.2+(k*53%4)*.5,.8)};
  f.part(-6,0,26,18,17,1,S,undefined,g(),1);f.part(13,-3,12,15,23,1,0x733a2d,undefined,g(),1);
  const p=f.at(-13,14),t=W.addChunk(A.scene,p[0],p[1],f.yaw,3.4,26,3.4,0x7a4032,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{for(const y of[-h/2+2,h*.1,h/2-1])box(b,0x5f3126,0,y,0,w+.3,.5,d+.3)}});W.fallable(t,{stump:6,cuts:[12,19],axis:'z',kick:2.6})}
};
const FE=A.realFeats={
 // the old Reformed church of Driel: medieval, small, with a square tower and a low spire
 kerkje(x,z,y){const f=frame({x:x+H2(),y:z+H2(),yaw:y}),S=0x9a8a74;f.part(4,0,22,6.6,10,1,S,0x4b4a4c,(b,w,h,d)=>bays(b,w,h,d,4,{w:1.2,c:0x85765f}));const p=f.at(-10,0),t=W.addChunk(A.scene,p[0],p[1],y,6,13,6,0x937f68,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{winX(b,0,-h/2+1.6,1.6,2.6,w/2+.05,-1);for(const s of[-1,1]){win(b,0,h*.3,1.1,2,d/2+.05,s);winX(b,0,h*.3,1.1,2,w/2+.05,s)}b.add(new T.ConeGeometry(.72,1,4),0x4b4a4c,0,h/2+2.6,0,0,Math.PI/4,0,6,5.2,6)}});W.fallable(t,{stump:5,cuts:[9],bell:1,axis:'z',kick:2.4})},
 pump:(x,z,y)=>W.addChunk(A.scene,x,z,y,.9,2.1,.9,0x8f8672,'landmark',99999,undefined,{bare:1,extra:(b,w,h)=>{const o=-h/2+.3;box(b,0x8f8672,0,o+.15,0,2.2,.3,1.6);box(b,0x3f5a48,0,o+1.05,0,.4,1.7,.4);box(b,0x35493c,0,o+2,0,.55,.2,.55);box(b,0x35493c,.45,o+1.3,0,.1,1.2,.1,0,0,.35);box(b,0x35493c,0,o+1.2,.4,.12,.12,.5);box(b,0x9a907b,0,o+.45,.7,.9,.4,.6)}}),
 // beach obstacles: a row of welded steel hedgehogs, and a landing craft left on the sand with its ramp down
 hedgehogs(x,z,y,n){n=n||5;for(let i=0;i<n;i++){const o=(i-(n-1)/2)*7,q=(i*37%5-2)*.9,px=x+Math.cos(y)*o+Math.sin(y)*q,pz=z-Math.sin(y)*o+Math.cos(y)*q;W.addChunk(A.scene,px,pz,y+i*1.3,1.5,1.5,1.5,0x4d4038,'wall',260,undefined,{bare:1,extra:(b)=>{box(b,0x54453b,0,0,0,.16,2.4,.16,0,.85,0);box(b,0x4a3d35,0,0,0,.16,2.4,.16,0,-.5,.8);box(b,0x5d4c40,0,0,0,.16,2.4,.16,0,-.5,-.8)}})}},
 craft:(x,z,y,big)=>{const o=W.addChunk(A.scene,x,z,y,big?5:3.4,big?4.2:2.3,big?13:10.5,0x5c6563,'landmark',99999,undefined,{bare:1,extra:(b,w,h,d)=>{const C=0x59625f,D=0x49514f;box(b,D,0,-h/2+.5,0,w-.3,.5,d);for(const s of[-1,1]){box(b,C,s*(w/2-.1),0,0,.2,h,d);box(b,D,s*(w/2-.1),h/2,0,.35,.14,d)}box(b,C,0,0,-d/2+.1,w,h,.2);box(b,D,0,.2,-d/2+1.5,w-.5,1.6,1.6);box(b,0x6a5a44,0,-h/2+.25,d/2+1.1,w-.4,.14,2.4,0,.16,0)}});o.chip=true;return o},
 wreck:(x,z,y)=>W.wreckTank(x,z,y),
 poi:(x,z,n)=>W.featureFor(A.scene,n,x,z,A.M,13),
 gun:(x,z,y)=>W.gunPit(A.scene,x,z,y,true),aa:(x,z,y)=>W.gunPit(A.scene,x,z,y,false),
 farm:(x,z,y)=>W.farm(A.scene,x,z,y,Math.abs(Math.round(x+z))%7),cemetery:(x,z,y)=>W.cemetery(A.scene,x,z,y),foxholes:(x,z,y)=>W.foxholes(A.scene,x,z,y,2),bunker:(x,z,y)=>W.bunker(A.scene,x,z,y),
 windmill:(x,z,y)=>W.windmill(A.scene,x,z,y),checkpoint:(x,z,y)=>W.checkpoint(A.scene,x,z,y),ferry:(x,z)=>W.ferry(A.scene,x,z,A.M),railbridge:(x,z)=>W.railBridge(A.scene,x,z,A.M),factory:(x,z,y)=>W.factory(A.scene,x,z,y),barnpits:(x,z,y)=>W.dugoutBarn(A.scene,x,z,y,2)};
A.realLandmarks=function(R){init();const c=R.church;if(!CH[c.type])return false;CH[c.type](c);return true};
A.realExtras=function(R){init();for(const f of R.feats||[])if(FE[f[0]])FE[f[0]](f[1]-H2(),f[2]-H2(),f[3]||0,f[4])};
// hedgerows and tree lines that stand where the map file says, with a gateway in the long ones
A.realHedges=function(R,ok,T0,B0){for(const l of R.hedges||[])for(let i=0;i<l.length-1;i++){const a=l[i],b=l[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,gate=L>45?A.rand(12,L-16):-99;
 for(let k=2;k<L;k+=4.4){if(k>gate&&k<gate+9)continue;const x=a[0]-H2()+dx*k,z=a[1]-H2()+dz*k;if(!ok(x,z))continue;B0.push([x,z,A.rand(.95,1.25)]);if(A.sr()<.1)T0.push([x,z,A.rand(.9,1.35)])}}};
})(window.AH);
