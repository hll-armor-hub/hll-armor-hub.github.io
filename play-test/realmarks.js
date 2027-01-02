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
 craft:(x,z,y,big)=>{const o=W.addChunk(A.scene,x,z,y,big?5:3.4,big?4.2:2.3,big?13:10.5,0x5c6563,'landmark',99999,undefined,{bare:1,extra:(b,w,h,d)=>{if(A.dday&&big)return A.ddHulk(b,w,h,d);const C=0x59625f,D=0x49514f;box(b,D,0,-h/2+.5,0,w-.3,.5,d);for(const s of[-1,1]){box(b,C,s*(w/2-.1),0,0,.2,h,d);box(b,D,s*(w/2-.1),h/2,0,.35,.14,d)}box(b,C,0,0,-d/2+.1,w,h,.2);box(b,D,0,.2,-d/2+1.5,w-.5,1.6,1.6);box(b,0x6a5a44,0,-h/2+.25,d/2+1.1,w-.4,.14,2.4,0,.16,0)}});o.chip=true;return o},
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

// Kharkov, Dzerzhinsky Square: 'blk' = one big city block of concrete [w, d, h, kind (0 Gosprom, 1 burnt shell, 2 whole), bridge side], 'kobzar' = the Shevchenko monument
(function(A){const T=THREE,W=A._w,H2=()=>A.HALF;let Q=null;
const box=(b,c,x,y,z,w,h,d,ry,rx,rz)=>b.add(W.bgeo(),c,x,y,z,rx||0,ry||0,rz||0,w,h,d);
A.realChurches.gosprom=()=>{}; // its blocks come from real.feats
A.realFeats.blk=(x,z,y,o)=>{if(!Q)Q=new T.PlaneGeometry(1,1);const [w,h0,d0]=[o[0],o[2],o[1]],K=o[3],br=o[4],C=K===0?0xb9b6ac:K===1?0x7d776d:0xa39a88,G=K===1?0x1b1814:0x46505a;
 const c=W.addChunk(A.scene,x,z,y,w,h0,d0,C,'landmark',99999,undefined,{plain:1,flat:1,extra:(b,w,h,d)=>{const n=Math.max(3,Math.round(h/4)),fh=(h-1.2)/n;
  for(let f=0;f<n;f++){const yy=-h/2+1.7+f*fh;
   if(K===0){for(const s of[-1,1]){b.add(Q,G,0,yy,s*(d/2+.05),0,s>0?0:Math.PI,0,w*.92,fh*.5,1);b.add(Q,G,s*(w/2+.05),yy,0,0,s*Math.PI/2,0,d*.92,fh*.5,1)}} // long bands of glass, split by pillars below
   else{for(const s of[-1,1]){for(let k=0,m=Math.max(2,Math.round(w/4.6));k<m;k++)b.add(Q,G,-w/2+w*(k+.5)/m,yy,s*(d/2+.05),0,s>0?0:Math.PI,0,1.7,fh*.58,1);for(let k=0,m=Math.max(2,Math.round(d/4.6));k<m;k++)b.add(Q,G,s*(w/2+.05),yy,-d/2+d*(k+.5)/m,0,s*Math.PI/2,0,1.7,fh*.58,1)}}}
  if(K===0)for(const s of[-1,1]){for(let k=1,m=Math.max(2,Math.round(w/6));k<m;k++)box(b,0xc6c3b9,-w/2+w*k/m,-.5,s*(d/2+.07),.55,h-1,.22);for(let k=1,m=Math.max(2,Math.round(d/6));k<m;k++)box(b,0xc6c3b9,s*(w/2+.07),-.5,-d/2+d*k/m,.22,h-1,.55)}
  if(K===1&&o[5]){const n=Math.round(h/3.4),s=o[5];for(let k=0;k<n;k++)box(b,k%4===1?0x3a332d:0x14120f,w*.2+((k*37%5)-2)*.7,-h/2+(k+.5)*h/n,s*(d/2-.2),5+(k*53%4)*1.3+k*.35,h/n+.05,.7);for(let k=0;k<4;k++)box(b,0x857f74,w*.2+(k-1.5)*2.2,-h/2+.7,s*(d/2+1),2.4,1.5,2,k,.3,.2)} // the front torn open from roof to street, as on the 1943 photo
  if(K===1)for(let k=0;k<7;k++)box(b,k%2?0x6d675e:0x857f74,-w/2+w*(k+.5)/7,h/2+.3+(k*37%5)*.4,(k%2?1:-1)*(d/2-.4),w/7,1+(k*53%4)*.6,.8);
  else{box(b,0xe3e7ea,0,h/2+.1,0,w-.4,.25,d-.4);if(w>12&&d>12)box(b,C,w*.18,h/2+1.6,0,Math.min(9,w*.3),3,Math.min(8,d*.4))}
  if(br)for(let k=0;k<3;k++){const L=17,yy=-h/2+13+k*7.5;box(b,0xb0ada3,br*(w/2+L/2-.3),yy,(k%2?-1:1)*4.5,L,3.2,3.4);for(const s of[-1,1])b.add(Q,G,br*(w/2+L/2),yy+.2,(k%2?-1:1)*4.5+s*1.75,0,s>0?0:Math.PI,0,L-1,1.4,1)} // glazed walkways over the street
 }});if(c)c.chip=true;return c};
A.realFeats.kobzar=(x,z,y)=>W.addChunk(A.scene,x,z,y,5,9,5,0x5f5a56,'landmark',99999,undefined,{bare:1,extra:(b,w,h,d)=>{const S=0x67615c,B=0x3a332c;box(b,S,0,-h/2+.5,0,9,1,9);box(b,S,0,-h/2+1.4,0,7.4,1,7.4);box(b,0x6f6964,0,0,0,4,h-2,4);box(b,S,0,h/2-.6,0,3,1,3);
 box(b,B,0,h/2+1.9,0,1.5,4,1.2);box(b,B,0,h/2+3,-.15,2,1.6,1.1);box(b,B,0,h/2+4.6,.15,.75,1,.8);for(let k=0;k<9;k++){const a=k*.62+.3,r=3.1;box(b,B,Math.sin(a)*r,-h/2+2.7+k*.28,Math.cos(a)*r,.7,1.9,.7)}}});
})(window.AH);

// Ponyri: the round brick water tower by the station, and the wire and minefield signs round the settlement
(function(A){const T=THREE,W=A._w;
A.realChurches.ponyri=c=>{const x=c.x-A.HALF,z=c.y-A.HALF,ST=0x6a625a,LT=0x7a7268; // the station's lattice water tower of the Shukhov type; the brick one that stands there today is from the late 1940s
 const t=W.addChunk(A.scene,x,z,c.yaw||0,5.2,17,5.2,ST,'landmark',99999,undefined,{bare:1,extra:(b,w,h,d)=>{const y0=-h/2+.2,bar=(p,q,r,cl)=>{const a=new T.Vector3(...p),e=new T.Vector3(...q),l=a.distanceTo(e),g=new T.BoxGeometry(r,l,r);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),e.clone().sub(a).normalize()));g.translate((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);b.add(g,cl,0,0,0,0,0,0,1,1,1)};
  const at=(r,a,y)=>[Math.sin(a)*r,y,Math.cos(a)*r],N=14;for(let k=0;k<N;k++)for(const s of[-1,1])bar(at(3.7,k/N*6.2832,y0),at(2.5,k/N*6.2832+s*1.15,h/2),.15,s>0?ST:LT);
  for(const v of[.16,.34,.52,.7,.86,1]){const y=y0+(h/2-y0)*v,p=at(3.7,0,0),q=at(2.5,1.15,0),r=Math.hypot(p[0]+(q[0]-p[0])*v,p[2]+(q[2]-p[2])*v);for(let k=0;k<N;k++)bar(at(r,k/N*6.2832,y),at(r,(k+1)/N*6.2832,y),.13,ST)}
  b.cyl(.28,h,6,0x4c4843,0,0,0);b.cyl(4,.6,14,0x8d877a,0,-h/2+.3,0);b.cyl(3.1,.25,14,0x55504a,0,h/2+.1,0);b.cyl(3.3,1.5,14,0x5c5650,0,h/2+.95,0);for(let k=0;k<14;k++){const a=(k+.5)/14*6.2832,H=[2.9,2.8,3,2.7,1.2,.5,1.5,2.4,2.9,2.6,.9,2.2,3,2.9][k],m=k===4||k===6||k===10?.35:0;b.add(W.bgeo(),k%3?0x5c5650:0x544c45,Math.sin(a)*(3.2+m),h/2+1.6+H/2,Math.cos(a)*(3.2+m),m,a,0,1.5,H,.1)}b.add(W.bgeo(),0x4d4a46,-1,h/2+4.5,-1,.12,.4,-.1,3.4,.1,3.2);b.add(W.bgeo(),0x544c45,3.6,h/2+3.2,1.4,.3,1,.9,2,1.5,.1);for(let k=0;k<4;k++)bar([.25,y0+k*4,-.9],[.25,y0+(k+1)*4,-.9],.09,LT)}});
 W.fallable(t,{stump:6,cuts:[11],axis:'z',kick:2.6})};
A.realFeats.eastwire=()=>W.eastWire(A.M);
})(window.AH);

// Smolensk (land_smolensk.js): the Assumption Cathedral with its bell tower, the fortress wall of 1602, its towers and the blown Dnieper bridge
(function(A){
const T=THREE,W=A._w,H2=()=>A.HALF,CH=A.realChurches,FE=A.realFeats,GN=0x86ab98,WH=0xd9d8cc,DK=0x23272a,RF=0x4f5653,BR=0x8a4a38,BD=0x74402f;let Q=null,ON=null;
const box=(b,c,x,y,z,w,h,d,ry,rx,rz)=>b.add(W.bgeo(),c,x,y,z,rx||0,ry||0,rz||0,w,h,d);
let RD=null;function init(){if(Q)return;Q=new T.PlaneGeometry(1,1);RD=new T.CircleGeometry(.5,14);ON=new T.LatheGeometry([[.62,0],[.98,.32],[1,.6],[.72,1],[.3,1.35],[.1,1.7],[.0,2.1]].map(p=>new T.Vector2(p[0],p[1])),10)}
const fr=(b,x,y,z,s,w,h,c)=>b.add(Q,c||DK,x,y,z,0,s>0?0:Math.PI,0,w,h,1),sd=(b,x,y,z,s,w,h,c)=>b.add(Q,c||DK,x,y,z,0,s*Math.PI/2,0,w,h,1);
function dome(b,x,y,z,r,h){b.cyl(r,h,10,GN,x,y+h/2,z);b.cyl(r+.25,.4,10,WH,x,y+h,z);for(let k=0;k<6;k++){const a=k*Math.PI/3+.3;box(b,DK,x+Math.sin(a)*r*.96,y+h*.55,z+Math.cos(a)*r*.96,r*.34,h*.6,.2,a)}b.add(ON,RF,x,y+h+.2,z,0,0,0,r*1.12,r*1.05,r*1.12);box(b,0xc9a94a,x,y+h+r*2.6,z,.2,2.6,.2);box(b,0xc9a94a,x,y+h+r*2.6+.5,z,1.1,.2,.2)}
CH.uspensky=function(c){init();const x=c.x-H2(),z=c.y-H2(),yaw=c.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw),at=(e,s)=>[x+e*cs+s*sn,z-e*sn+s*cs];
 const wall=(b,w,h,d,n,m)=>{for(const s of[-1,1]){for(let k=0;k<n;k++){const u=-w/2+w*(k+.5)/n;for(const y of[-.28,.02,.29]){if(y>.2){b.add(RD,WH,u,h*y,s*(d/2+.05),0,s>0?0:Math.PI,0,4,4,1);b.add(RD,DK,u,h*y,s*(d/2+.09),0,s>0?0:Math.PI,0,3,3,1);continue}fr(b,u,h*y,s*(d/2+.05),s,2.5,h*.17,WH);fr(b,u,h*y,s*(d/2+.09),s,1.6,h*.14)}}for(let k=0;k<=n;k++)box(b,WH,-w/2+w*k/n,0,s*(d/2+.1),1,h,.7);
   for(let k=0;k<m;k++){const u=-d/2+d*(k+.5)/m;for(const y of[-.28,.02,.29]){if(y>.2){b.add(RD,WH,s*(w/2+.05),h*y,u,0,s*Math.PI/2,0,4,4,1);b.add(RD,DK,s*(w/2+.09),h*y,u,0,s*Math.PI/2,0,3,3,1);continue}sd(b,s*(w/2+.05),h*y,u,s,2.5,h*.17,WH);sd(b,s*(w/2+.09),h*y,u,s,1.6,h*.14)}}for(let k=0;k<=m;k++)box(b,WH,s*(w/2+.1),0,-d/2+d*k/m,.7,h,1)}
   box(b,WH,0,h/2,0,w+1.8,.8,d+1.8);box(b,WH,0,-h/2+.8,0,w+1.2,1.6,d+1.2)};
 const part=(e,s,w,h,d,f,flat)=>{const p=at(e,s),o=W.addChunk(A.scene,p[0],p[1],yaw,w,h,d,GN,'landmark',99999,undefined,{plain:1,extra:f,flat});o.chip=true;return o};
 part(0,0,40,27,30,(b,w,h,d)=>{wall(b,w,h,d,5,4);box(b,RF,0,h/2+.7,0,w-1,.9,d-1);dome(b,0,h/2+1,0,5.2,8.5);for(const i of[-1,1])for(const j of[-1,1])dome(b,i*13,h/2+1,j*9.5,2.7,5.5);
  fr(b,0,-h/2+3,d/2+.5,1,3.4,5.4,0x3a2a1e)},1);
 part(-23,0,8,11,22,(b,w,h,d)=>{box(b,WH,0,h/2,0,w+1,.5,d+1);sd(b,-w/2-.06,-h/2+2.8,0,-1,3.4,5,0x3a2a1e);for(const u of[-7,7])sd(b,-w/2-.06,0,u,-1,1.6,4)},1);
 part(23,0,7,18,16,(b,w,h,d)=>{box(b,WH,0,h/2,0,w+1,.6,d+1);for(const u of[-4,0,4])sd(b,w/2+.06,1,u,1,1.6,7)},1);
 const q=[556.7+200,-412+1250]; // the bell tower, on its own, west of the cathedral
 const t=W.addChunk(A.scene,q[0]-H2(),q[1]-H2(),yaw,10,30,10,GN,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{for(const y of[-h/2+9,-h/2+19,h/2])box(b,WH,0,y,0,w+1.2,.7,d+1.2);for(const i of[-1,1])for(const j of[-1,1])box(b,WH,i*w/2,0,j*d/2,1.2,h,1.2);for(const s of[-1,1])for(const y of[-h/2+4.5,-h/2+14,h/2-5]){fr(b,0,y,s*(d/2+.08),s,2.6,5.4);sd(b,s*(w/2+.08),y,0,s,2.6,5.4)}dome(b,0,h/2,0,3,4)}});W.fallable(t,{stump:9,cuts:[15,23],bell:1,axis:'z',kick:3})};
// one piece of the fortress wall: white stone foot, red brick, a walk with swallow-tail battlements
FE.fortwall=function(x,z,y,L){init();const h=9.5+((Math.abs(Math.round(x*3+z))%5)-2)*.35;const o=W.addChunk(A.scene,x,z,y,L+.2,h,4.6,BR,'landmark',99999,undefined,{plain:1,flat:1,extra:(b,w,h,d)=>{for(const s of[-1,1]){box(b,0xb9b3a2,0,-h/2+1,s*(d/2+.08),w,2,.3);box(b,BD,0,-h/2+4.3,s*(d/2+.06),w,.35,.25);for(let k=0;k<3;k++)fr(b,-w/2+w*(k+.5)/3,-h/2+6.2,s*(d/2+.04),s,.7,1.2)}
  const n=Math.max(2,Math.round(w/2.9));for(let k=0;k<n;k++){if((k*7+Math.round(x))%6===0)continue;const u=-w/2+w*(k+.5)/n;for(const e of[-.5,.5])box(b,BR,u+e*.95,h/2+1+Math.abs(e)*.2,d/2-.5,.8,2.1,.8,0,0,-e*.22)}}});o.chip=true};
FE.forttower=function(x,z,y,h){init();const o=W.addChunk(A.scene,x,z,y,12,h,12,BR,'landmark',99999,undefined,{plain:1,flat:1,extra:(b,w,h,d)=>{for(const s of[-1,1]){box(b,0xb9b3a2,0,-h/2+1.1,s*(d/2+.08),w,2.2,.3);box(b,0xb9b3a2,s*(w/2+.08),-h/2+1.1,0,.3,2.2,d);for(const y of[-.12,.14,.36])for(const u of[-3.2,3.2]){fr(b,u,h*y,s*(d/2+.05),s,1,1.7);sd(b,s*(w/2+.05),h*y,u,s,1,1.7)}}for(const y of[-.25,.02,.27])box(b,BD,0,h*y,0,w+.4,.4,d+.4);
  for(let k=0;k<4;k++)for(const s of[-1,1]){box(b,BR,-w/2+w*(k+.5)/4,h/2+.9,s*(d/2-.4),1.7,1.8,.8);box(b,BR,s*(w/2-.4),h/2+.9,-d/2+d*(k+.5)/4,.8,1.8,1.7)}b.add(new T.ConeGeometry(.72,1,4),0x4a3a30,0,h/2+4,0,0,Math.PI/4,0,w,7,d)}});o.chip=true};
// the Dnieper Gate with the small church on top: two solid piers and an archway high enough for a tank
FE.fortgate=function(x,z,y){init();const c=Math.cos(y),s=Math.sin(y);for(const k of[-1,1]){const o=W.addChunk(A.scene,x+c*k*13.5,z-s*k*13.5,y,13,13,13,WH,'landmark',99999,undefined,{plain:1,flat:1,extra:(b,w,h,d)=>{for(const e of[-1,1]){for(const u of[-3,3])for(const q of[-3,2.6]){fr(b,u,q,e*(d/2+.05),e,1.5,2.8)}box(b,0xb8604a,0,0,e*(d/2+.1),w,.5,.3);box(b,0xb8604a,0,h/2,e*(d/2+.1),w,.5,.5)}
   box(b,0x5a6660,0,h/2+.6,0,w-.5,.8,d-.5);if(k>0){box(b,WH,-13.5,2.6,0,14.2,7.6,12);for(const e of[-1,1])for(const u of[-4,0,4])fr(b,-13.5+u,2.8,e*6.06,e,1.6,3.2);box(b,0x5a6660,-13.5,7,0,14,1,12);b.cyl(2.7,4,8,WH,-13.5,9.4,0);b.add(ON,RF,-13.5,11.4,0,0,0,0,3,2.6,3);box(b,0xc9a94a,-13.5,18,0,.2,2.2,.2)}}});o.chip=true}};
// the road bridge the Germans blew up on 24 September: piers and dropped spans beside the crossing the engineers laid
FE.blownbridge=function(x,z,y){init();const c=Math.cos(y),s=Math.sin(y);for(let i=0;i<4;i++){const e=(i-1.5)*21,px=x+c*e,pz=z-s*e,o=W.addChunk(A.scene,px,pz,y,3,5.5,11,0x8f8a7e,'landmark',99999,undefined,{plain:1,extra:(b,w,h,d)=>{box(b,0x6d6a62,0,h/2,0,w+.6,.6,d+.6);const S=0x3f4441,r=(i%2?1:-1)*.3;box(b,0x77736a,10,h/2-2.6,0,17,.5,9,0,0,r);for(const q of[-1,1]){box(b,S,10,h/2-1.6,q*4.6,17,1.7,.25,0,0,r);box(b,S,10,h/2-2.2,q*4.4,17,.4,.4,0,0,r)}}});o.chip=true}};
})(window.AH);

// Tobruk: the harbour water, quay, jetties, sunken ships and the Italian church (called from world.js on maps with M.quay / M.pools in the desert)
(function(A){const T=THREE,H2=()=>A.HALF,W=()=>A._w;
A.tobruk={
sea(scene,M){const S=10,H=A.HALF;for(const P of M.pools){const v=[],ix=[];const y=()=>-.95; // level sea: the ground under it is below -1.05
  
  for(let x=-H-4;x<H;x+=S)for(let z=-H-4;z<H;z+=S){let h=false;for(const i of[0,.5,1])for(const j of[0,.5,1])if(A.inPoly(x+i*S,z+j*S,P))h=true;if(!h)continue;const k=v.length/3;for(const [i,j] of[[0,0],[S,0],[0,S],[S,S]])v.push(Math.min(x+i,H),y(),Math.min(z+j,H));ix.push(k,k+2,k+1,k+1,k+2,k+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();scene.add(new T.Mesh(g,A.mat(0x335f6e,{water:1})))}},
quay(scene,M){const w=W(),q=M.quay.map(p=>[p[0]-H2(),p[1]-H2()]);let n=0;
 for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,yaw=Math.atan2(-uz,ux);
  for(let s=2.6;s<L;s+=5.1){const x=a[0]+ux*s,z=a[1]+uz*s,k=n++;w.addChunk(null,x,z,yaw,5.1,1.3,2.6,0x9c968a,'wall',2500,undefined,{extra:(b,W1,h,d)=>{b.box(W1*1.01,.15,.4,0xb3ad9f,0,h/2,d/2-.2);if(k%3===0)b.cyl(.22,.6,8,0x2a2826,0,h/2+.3,.5)}});
   const cx=x+uz*8,cz=z-ux*8;if(k%4===1&&w.nearestRoad(cx,cz,M.roads)[0]>5.2)[w.drums,w.jerrycans][k%8===1?0:1](cx,cz,yaw);else if(k%4===3&&w.nearestRoad(cx,cz,M.roads)[0]>5.2&&w.free(cx,cz,2))w.dcrates(scene,cx,cz,yaw)}}
 for(const j of M.jetties||[]){const ax=j[0]-H2(),az=j[1]-H2(),bx=j[2]-H2(),bz=j[3]-H2(),L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bx-ax,bz-az);
  for(let s=8;s<L;s+=12){const x=ax+(bx-ax)*s/L,z=az+(bz-az)*s/L;w.tchunk(x,z,yaw,6,3.1,12.1,'bunker',6000,(b,W1,h,d,y0)=>{b.box(W1,.5,d,0x8f897c,0,y0+h-.25,0);for(const sx of[-1,1])for(const sz of[-1,1])b.box(.5,h,.5,0x5a5348,sx*2.4,y0+h/2,sz*4)},true)}}
 // dockside crane
 const c=q[Math.floor(q.length/2)],cx=c[0]+26,cz=c[1]-4;if(w.free(cx,cz,2.5))w.tchunk(cx,cz,.2,3.6,13,3.6,'landmark',99999,(b,W1,h,d,y0)=>{const K=0x4a4640;for(const sx of[-1,1])for(const sz of[-1,1])b.box(.28,11,.28,K,sx*1.5,y0+5.5,sz*1.5);for(let k=1;k<4;k++)b.box(3.2,.15,3.2,K,0,y0+k*2.8,0);b.box(3.4,2,3,0x6a5e4c,0,y0+12,0);b.box(.5,.5,15,K,0,y0+12.4,6,.25,0,0);b.cyl(.03,6,4,0x222222,0,y0+9.5,12.5)},true);
 // freighters sunk in the harbour (about 28 could be counted from the road early in 1942)
 for(const s of M.ships||[]){const x=s[0]-H2(),z=s[1]-H2(),L=s[4],R=0x51483f,K=0x2e2b28;if(!A.isWater(x,z))continue;
  w.tchunk(x,z,s[2],8,7,L,'bunker',99999,(b,W1,h,d,y0)=>{const r=s[3];b.box(7,6.5,d*.8,R,0,y0+1.4,0,0,0,r);b.add(new T.CylinderGeometry(3.5,3.5,6.5,3),R,0,y0+1.4,d*.42,0,Math.PI,r*.8);b.box(6.6,.3,d*.78,0x3a3631,-Math.sin(r)*3.2,y0+4.7,0,0,0,r);b.box(5.4,3.6,d*.2,0x7d766a,-Math.sin(r)*5,y0+6.4,-d*.12,0,0,r);b.cyl(1,4.4,8,K,-Math.sin(r)*8,y0+9.6,-d*.12,0,0,r);for(const q of[.24,-.32])b.box(.3,11,.3,K,-Math.sin(r)*8,y0+9,d*q,0,0,r)},true)}},
church(scene,x,z){const w=W(),C=0xe9e2d2,P=0xf2ede1,yaw=.3; // plain Italian parish church of the 1930s, one square tower: our own drawing
 const hall=w.addChunk(scene,x,z,yaw,11,9,20,C,'landmark',99999,undefined,{extra:(b,W1,h,d)=>{b.add(new T.CylinderGeometry(6.6,6.6,d*1.02,3,1),0xb0664a,0,h/2+1.6,0,Math.PI/2,Math.PI,0,1,1,.6);b.box(2.2,3.8,.1,0x3a2f24,0,-h/2+1.9,d/2+.04);b.cyl(1.1,.12,12,0x2a2826,0,h*.22,d/2+.04,Math.PI/2,0,0);for(let i=-2;i<=2;i++)for(const s of[-1,1])b.box(.08,3,1,0x2a2826,s*(W1/2+.02),h*.08,i*3.6);for(const s of[-1,1])b.box(.7,h,.5,P,s*(W1/2-.3),0,d/2+.1)}});hall.chip=true;
 const c=Math.cos(yaw),s=Math.sin(yaw),tx=x+c*8+s*6,tz=z-s*8+c*6,t=w.addChunk(scene,tx,tz,yaw,4.2,20,4.2,C,'landmark',99999,undefined,{extra:(b,W1,h,d)=>{for(const q of[-1,1]){b.box(1.3,2.6,.1,0x2a2622,0,h*.36,q*(d/2+.02));b.box(.1,2.6,1.3,0x2a2622,q*(W1/2+.02),h*.36,0)}b.box(W1*1.12,.4,d*1.12,P,0,h*.25,0);b.box(W1*1.12,.4,d*1.12,P,0,h/2,0);b.add(new T.ConeGeometry(3.1,2.4,4),0xb0664a,0,h/2+1.4,0,0,Math.PI/4,0);b.box(.12,1.6,.12,0x3a3631,0,h/2+3.2,0);b.box(.8,.12,.12,0x3a3631,0,h/2+3.4,0)}});t.chip=true;w.fallable(t,{stump:5,cuts:[10,15],col:C,avoid:[(x-t.x)/10,(z-t.z)/10]})}};
})(window.AH);
