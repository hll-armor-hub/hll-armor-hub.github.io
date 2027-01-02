// The puppet village: crooked roofs, leaning chimneys, timber frames, small panes and wall lamps, built over the town houses for the puppet look only.
// Walking and driving keep the boxes of world.js. Shots and sight also stop at the new roofs, gables, chimneys, the lean-to and the cart, in the puppet look only.
// All shapes are our own, made from the numbers the map keeps per house (o.hb in realtown.js). A house that is torn open or falls loses its dress.
(function(A){'use strict';
const T=window.THREE,L=A.LOOK;if(!T||!L||A.HEADLESS)return;const{floor,sin,cos,max,min,hypot,abs,round}=Math;
const all=new Set(),hash=(x,z,k)=>{const v=sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-floor(v)};
const WOODS=[0x4a382a,0x54402f,0x3f3128],SLATE=[0x4b525b,0x545b62,0x434a53,0x565650],STONES=[0x8f8878,0x857c6b,0x999080],POT=0xa0583a,IRON=0x1c1b1a;
// one house may be dressed when it stands whole
// ---------- what the houses of each area are made of and how they are roofed (sources and guesses: build/buildings/NOTES.md) ----------
// t share of timber framing, lamp wall lamps, dorm dormers, crook how bent the roof is, lift how much steeper than the plain box, rk roof: 4 slate or tile,
// 13.4 painted sheet iron, sh shutters, pk plaster: 1 over field stone, .75 over brick, 14 whole; chim new chimney, pots clay pots on it
const PR={fr:{t:.66,lamp:.42,dorm:1,crook:1,lift:1,rk:4,sh:1,pk:1,quoin:1,ivy:.2,anch:1,plate:1,chim:1,pots:1},
 foy:{hh:.35,t:0,lamp:0,dorm:0,crook:.35,lift:.45,rk:4,sh:.5,pk:1,quoin:1,ivy:0,anch:1,chim:1},
 hurtgen:{t:.08,lamp:0,dorm:0,crook:.4,lift:.6,rk:4,sh:.5,pk:1,quoin:1,ivy:.1,chim:1},
 nl:{t:0,lamp:0,dorm:0,crook:.15,lift:.7,rk:4,own:1,thatch:.45,hh:.75,tar:1,sh:.75,pk:.75,quoin:0,ivy:.12,anch:1,chim:1},
 east:{soft:1,t:0,lamp:0,dorm:0,crook:.05,lift:.10,rk:13.4,own:1,sh:0,pk:.75,quoin:0,ivy:0},
 rus:{soft:1,t:0,lamp:0,dorm:0,crook:.2,lift:.25,rk:13.4,own:1,sh:0,pk:.75,quoin:0,ivy:0},
 south:{t:0,lamp:0,dorm:0,crook:0,lift:0,rk:4,own:1,sh:0,pk:14,quoin:0,ivy:0}};
PR.smolensk={...PR.rus,rec:1,deb:1};PR.kharkov={...PR.east,rec:1};PR.stalingrad={...PR.rus,rec:1,deb:1}; // rec: frames and mouldings in the wall's own plaster, pilasters, moulded cornice, thin sheet-metal edge (photos of 1941 to 1943: build/references/smolensk.md)
const mul=(c,k)=>min(255,(c>>16)*k|0)<<16|min(255,(c>>8&255)*k|0)<<8|min(255,(c&255)*k|0);
PR.carentan=PR.fr;PR.fr={...PR.carentan,t:0,calm:1};PR.hue={...PR.south,sh:1,crook:0,lift:.2,chim:0,hip:1,rec:1,trim:0xd6cdb6,louv:1,arch:1};PR.hurtgen.shot=1;const FR=P=>!!P.pots; // the farms and villages round Carentan are stone: timber framing stays in Carentan only, where Kevin wants it
let pm=null,pv=null;const prof=()=>{if(pm===A.M&&pv)return pv;pm=A.M;const k=A.M&&A.M.real&&A.M.real.look;return pv=PR[A.mapKey]||PR[k]||(k==='ard'?PR.foy:k?PR.east:A.east?PR.east:A.desert||A.tropical||A.iwo?PR.south:PR.fr)};
const MAT=new Map(),mt=(k,a)=>a.forEach(c=>MAT.set(c,k));
mt(3,[0x875643,0x7a4c3b,0x8d5b47,0x7d4032,0x6a3529,0x733a2d,0x7a4032,0x5f3126,0x8a5a44,0x9a6a50,0x7e5240,0x6e5a46,0x584636]);
mt(2,[0x86806f,0x7a7467,0x918a79,0x6f6a5f,0xa69780,0x9a8c74,0xb3a487,0x9d907a,0x8a7e6a,0xb0a28a,0x8d8878,0x9a9484]);
mt(14,[0xf1ece0,0xa88e6a,0xd8c8a6,0xc9b48e,0xb8a27c,0xd2bf9a,0xb49874,0xa68c69,0xbfa27b,0x9d8462,0xc2ab86,0xe8e2d4,0xdfd8c6,0xece7da,0xd9d0bd,0xe3dccb,0xddd5c3,0xeee8da,0xb09572,0x9e8564,0xb9b6ac,0x7d776d,0x77736a,0x8c8a84,0xd8cfb4,0xcdbf9e,0x7b7466,0x71695c]);
mt(14,[0xb7a786,0xa99a7c,0xc2b391,0x76603f,0xbfb6a2,0xcfc6b2,0xc9bd98,0x34352e]);mt(14,[0xc9bfae,0xc6bba8]);
mt(8.25,[0x6b5238,0x5c4630,0x7a5f42,0x68503a,0x5e4430,0x6b4c33,0x56402e,0x725238,0x8f7857,0x857252,0x9a8766,0x8a7f6c,0x6f604c,0x7a6a54,0x665a4a,0x76705f,0x6d6a4e,0x7d6847,0x1000001]);
mt(8,[0x9a8455,0x8c7748,0xa38d5e,0x7d6a44,0x9a8964,0x8a7a4a,0x5d4f30,0x6e5f38,0x47372a,0x5a4630,0x5e4c30,0x4d3e2d,0x3a2a1e,0x4a3624,0x4c3a29,0x8d7d5e,0x6a4a34]);
mt(8,[0x9a8159,0x887250]);mt(14,[0x5f5b54,0x54504a,0x666159]);mt(10,[0x66733a,0x76803f]);mt(5,[0x342c25,0xa38c63,0x423629,0x917b55]);mt(7,[0xb8a074]);mt(8.35,[0x8f8159,0x766a4a,0x5d533a,0x4a4132]);mt(8,[0x3a3129]);mt(9,[0xd2bd92]);mt(14,[0xc8b184]);mt(8.35,[0xa7976a,0xaea077,0x9d8f66,0xaba388]);mt(.75,[0x9e9580,0x91897a,0x9e9377,0x8c8880,0x827a61]);mt(2,[0x8f7c66,0x867562]);mt(8.45,[0x8d7746,0x9b844f,0x7f6c40,0xb9a572,0xa99768,0x9f9270,0xc2ae7a,0x968b72,0x7d7258,0x8a7f60,0xa8935a,0xb7a264,0x9a8658,0x8a774c,0xa08d60]);mt(8,[0x36312b,0x2f2b27,0x3d372f]);mt(5,[0x5a7a86,0x4a3a2a,0x6e8a5a,0x3e5a74,0x7a4a2e]);mt(4,[0x8f5946,0x9a614b,0x7d4d3a]);mt(3,[0x7c5042,0x734a3d,0x84584a,0x5f4036]);mt(8,[0x75694f,0xd8cfb4,0xcdc3a2,0x8f9f98,0xc4b27c,0xcdbd8c,0xb9a878,0xc9c0a0,0x9a8a5c,0xa89a76,0x8a8276]);mt(13.25,[0x7f7e78,0x86664a,0x6e6d68,0x7a5a40,0x5e5a50,0x5a564c]);mt(13.4,[0x5b4a42,0x565a52,0x5a5856,0x6a4a3e,0x7a4a3c,0x66705f,0x6b6964,0x6a4038]);
mt(6,[0x2a2016,0x24201a,0x22201c,0x1c1a18,0x1b1a19,0x17130f,0x2a2622,0x24211e,0x14110d,0x2a2420,0x23231e]);mt(9,[0x8f7c55,0x6a6847,0x857150,0x7d7050,0xb9a47a,0x9a855e]);
const wallK=c=>(c>>16)-(c>>8&255)>40?3:prof().pk;
// houses outside the real street plans stand as two linked boxes: both whole, they get one front and one roof
const sound=o=>!!(o.kind==='house'&&o.alive&&!o.stage&&!o.rubble&&!o.cracked&&!o.mesh&&o.m4),hz2=(o,k)=>hash(o.x,o.z,k);
function qOf(o){if(o.qn!==undefined)return o.qn;let q=null;const w=o.hx*2,h=o.hy*2,d=o.hz*2,s=o.style;
 if(o.kind!=='house')return null;
 if(o.eu)q=o.eu.q||(o.eu.q={w:o.eu.w,h,d,fl:h>5.5?2:1,st:o.eu.st==='barn'?'barn':'house',h1:.1,h2:hz2(o,1),h3:hz2(o,2),col:o.sk?o.sk.col:0xb0a48c,roof:o.rc});
 else if(o.hs)q={w,h,d,fl:o.hs,st:'shell',out:1,h1:hz2(o,1),h2:hz2(o,2),h3:0,col:o.sk?o.sk.col:0x8f8a80,roof:0};
 else if((s==='izba'||s==='shed')&&o.iz&&!A.winter)q={w,h,d,fl:1,st:'izba',out:1,h1:hz2(o,1),h2:hz2(o,2),h3:hz2(o,3),col:o.sk.col,roof:0,...o.iz};
 else if(s==='desert'||s==='tin'||s==='hooch'||o.gap&&A.tropical)q={w,h,d,fl:1,st:s||'stilt',out:1,h1:0,h2:hz2(o,2),h3:hz2(o.link&&o.half===1?o.link:o,3),col:s==='desert'&&o.sk&&o.sk.col||0x8c7748,roof:0};
 else if(o.roof&&!o.roof.hip&&o.sk&&!s&&MAT.get(o.sk.col)!==8.25&&o.hx>o.hz*.6)q={w,h,d,fl:1,st:'plain',h1:.1,h2:hz2(o,1),h3:0,col:o.sk.col,roof:o.rc||0x47484c};
 return o.qn=q}
// burnt-out shells, flat-roofed desert houses, huts of bamboo, tin and boards
const TRIM=[0xcfc8b6,0xb9ad96,0xd8d2c4],LOUV=[0x5f7f78,0x5a7a86,0x6e8a5a,0x7d6a50,0x8a8f84];
function outDress(K){const{o,q,low,w,h,dp,hx,hz,y0,bar,S,N,F,quad,tube2}=K,st=q.st,P=(sd,u,y,z)=>sd===0?[u,y,z]:sd===1?[-u,y,-z]:sd===2?[z,y,-u]:[-z,y,u],flat=(D,sd,u,y,a,b,z,c,k,uv)=>quad(D,P(sd,u-a,y-b,z),P(sd,u+a,y-b,z),P(sd,u+a,y+b,z),P(sd,u-a,y+b,z),c,k,uv),fine=!low,room=!!o.room,br=(q.col>>16)-(q.col>>8&255)>40;
 if(st==='shell'){const pr=prof(),kw=L.kindOf(o,L.kind(q.col),q.col),Y=y0+.3,trim=pr.rec?mul(q.col,br?.9:1.07):br?0x9a8a78:TRIM[floor(q.h2*3)];for(const sd of[0,1,2,3]){const L=sd<2?w:dp,z=sd<2?hz:hx,n=max(2,round(L/3.1)),main=sd<2;
   for(let f=0;f<q.fl;f++){const y=Y+3.25*(f+.52);if(y+.8>h/2)break;if(f)bar(N,-L/2,Y+3.25*f+.02,L/2,Y+3.25*f+.02,.09,z,.12,sd,trim,14);
    for(let k=0;k<n;k++){if(!main&&k%2)continue;const u=-L/2+L*(k+.5)/n,g=hash(o.x+k+sd*7,o.z+f*3,91);if(sd===0&&f===0&&abs(u)<1.3)continue;bar(N,u-.72,y-.94,u+.72,y-.94,.07,z,.2,sd,trim,14);bar(N,u-.72,y+.97,u+.72,y+.97,.13,z,.1,sd,br?0x94604c:trim,br?3:14);
     for(const s of[-1,1])bar(N,u+s*.66,y-.87,u+s*.66,y+.84,.09,z,.07,sd,br?0x8a5542:trim,br?3:14);
     if(fine&&g<.5){bar(F,u+(g<.25?-.5:.5),y-.85,u+(g<.25?-.5:.5),y+.85,.045,z,.13,sd,0x2b2420,8);if(g<.3)bar(F,u-.5,y+.3,u+.45,y+.12+g,.04,z,.13,sd,0x2b2420,8)}}}
   // soot above the openings: the wall's own colour and stuff, darkest over the lintel and gone a metre up
   for(let f=0;f<q.fl;f++){const y=Y+3.25*(f+.52);if(y+.8>h/2)break;for(let k=0;k<n;k++){if(!main&&k%2)continue;const u=-L/2+L*(k+.5)/n,g=hash(o.x+k*3+sd*11,o.z+f*5,93);if(g>.62)continue;const t=y+.9,H=min(1.1+g*.9,h/2-t-.05);if(H<.3)continue;const X=[-.95,-.42,.42,.95],V=[0,H*.35,H],dk=[[.72,.2,.2,.72],[.95,.38,.38,.95],[1,1,1,1]],cl=(i,j)=>mul(q.col,dk[j][i]);
     for(let j=0;j<2;j++)for(let i=0;i<3;i++)quad(N,P(sd,u+X[i],t+V[j],z+.03),P(sd,u+X[i+1],t+V[j],z+.03),P(sd,u+X[i+1],t+V[j+1],z+.03),P(sd,u+X[i],t+V[j+1],z+.03),[cl(i,j),cl(i+1,j),cl(i+1,j+1),cl(i,j+1)],kw)}}
   bar(N,-L/2,h/2-.12,L/2,h/2-.12,.13,z,.2,sd,trim,14)}
  if(pr.rec){const n=max(2,round(w/3.1));if(!br)for(const sd of[0,1])for(let k=1;k<n;k++)bar(N,-w/2+w*k/n,Y+.5,-w/2+w*k/n,h/2-.3,.2,hz,.05,sd,trim,14);
   // the roof's sheet metal: one strip hangs over the wall, more lies crumpled in front
   const M=[0x5b4a42,0x5a5856,0x6a4a3e];for(let i=0;i<(low?1:3);i++){const g=hash(o.x+i,o.z,95),u=(g-.5)*w*.8;if(i===0){const z=hz+.16;quad(N,P(0,u-.7,h/2-1.5,z+.16),P(0,u+.5,h/2-1.1-g,z+.1),P(0,u+.65,h/2+.1,z),P(0,u-.6,h/2+.15,z),M[floor(g*3)],13.4);quad(N,P(0,u-.6,h/2+.15,z),P(0,u+.65,h/2+.1,z),P(0,u+.5,h/2-1.1-g,z+.1),P(0,u-.7,h/2-1.5,z+.16),0x3a3430,13.4);continue}
    if(pr.deb&&i===2){const a=1.5+g,c=br?q.col:g<.5?0x7c5042:0x9a8f7c,T0=[-1,-.5,.5,1,.5,-.5].map((t,j)=>P(0,u+.9+t*a,Y-.15,hz+.15+(j===0||j===3?.5:j<3?1.25:.0))),T1=[-1,-.5,.5,1,.5,-.5].map((t,j)=>P(0,u+.9+t*a*.35,Y+.4+.25*g,hz+.15+(j===0||j===3?.35:j<3?.6:.1)));if(abs(u+.9)>2.6){tube2(S,T0,T1,c,br||g<.5?3:2);quad(S,T1[0],T1[1],T1[2],T1[3],c,br||g<.5?3:2);quad(S,T1[0],T1[3],T1[4],T1[5],c,br||g<.5?3:2);bar(F,u+.4,Y+.1,u+2.1,Y+.95,.05,hz+.5,.1,0,0x3a2d22,8)}}
    if(abs(u)<1.9)continue;const Z=hz+.5,c=M[floor(g*3)],a=P(0,u-1.1,Y+.05,Z+.35),b=P(0,u+1,Y+.12,Z+.5),m1=P(0,u-.9,Y+.5,Z-.05),m2=P(0,u+1.1,Y+.38+g*.3,Z),e=P(0,u-.8,Y+.12,Z-.4),f=P(0,u+.9,Y+.1,Z-.42);quad(F,a,b,m2,m1,c,13.4);quad(F,m1,m2,f,e,c,13.4)}}
  for(const s of[-1,1])bar(N,s*.86,Y,s*.86,Y+2.45,.13,hz,.14,0,trim,14);bar(N,-1.05,Y+2.5,1.05,Y+2.5,.13,hz,.26,0,trim,14);return}
 // a log house of the Kursk country: one thick rounded mass of thatch, and logs that cross and stand out at the corners (build/references/kursk.md)
 if(st==='izba'){if(q.hip){const X=hx+.5,Z=hz+.5,e0=h/2-.16,yr=h/2+q.rise+.3,L=max(.5,X-q.hip-.4),c=[0x8f8058,0x9a8a60,0x7f7350,0x857a5a][floor(q.h3*4)],cn=low?0:.38,ring=(a,b,y)=>{const k=min(cn,a*.5,b*.5);return k?[[-a,y,b-k],[-a+k,y,b],[a-k,y,b],[a,y,b-k],[a,y,-b+k],[a-k,y,-b],[-a+k,y,-b],[-a,y,-b+k]]:[[-a,y,b],[a,y,b],[a,y,-b],[-a,y,-b]]},at=(t,b)=>ring(L+(X-L)*(1-t),max(.3,Z*(1-t)),e0+.4+(yr-e0-.4)*t+(b||0));
    const G=low?[ring(X-.3,Z-.3,e0),ring(X,Z,e0+.1),at(.5,.12),at(.93)]:[ring(X-.3,Z-.3,e0),ring(X,Z,e0+.05),ring(X-.03,Z-.03,e0+.34),at(.42,.13),at(.8,.08),at(.95)];for(let i=0;i<G.length-1;i++)tube2(S,G[i],G[i+1],c,8.45);const t=G[G.length-1];if(t.length===4)quad(S,t[0],t[1],t[2],t[3],c,8.45);else{quad(S,t[0],t[1],t[2],t[3],c,8.45);quad(S,t[0],t[3],t[4],t[7],c,8.45);quad(S,t[4],t[5],t[6],t[7],c,8.45)}}
  if(q.log){const E=.32,T=.26,a=y0+.3,b=h/2-.02;for(const i of[-1,1])for(const j of[-1,1]){const x=i*hx,z=j*hz,B=(x0,x1,z0,z1)=>tube2(N,[[x0,a,z1],[x1,a,z1],[x1,a,z0],[x0,a,z0]],[[x0,b,z1],[x1,b,z1],[x1,b,z0],[x0,b,z0]],q.col,8.25);B(min(x,x+i*E),max(x,x+i*E),min(z,z-j*T),max(z,z-j*T));B(min(x,x-i*T),max(x,x-i*T),min(z,z+j*E),max(z,z+j*E))}}
  return}
 // a flat-roofed block of the 1930s: long bands of windows, a glazed stair, a plain porch
 if(st==='block'){const t=mul(q.col,1.08),Y=y0+.3,fh=(h-.9)/q.fl,nb=max(2,round(w/5)),bw=(w-3)/nb;for(const sd of[0,1]){const m=sd?-1:1;for(let f=0;f<q.fl;f++){const y=Y+fh*(f+.55),b=fh*.3;bar(N,-hx,y-b-.1,hx,y-b-.1,.08,hz,.16,sd,t,14);bar(N,-hx,y+b+.1,hx,y+b+.1,.08,hz,.12,sd,t,14);
    for(let k=0;k<nb;k++){const u=m*(-hx+3+bw*(k+.5));flat(N,sd,u,y,bw*.45,b,hz+.05,GLASS,12,[max(4,round(bw*.9/.7)),3]);for(const s of[-1,1])bar(N,u+s*bw*.46,y-b,u+s*bw*.46,y+b,.07,hz,.1,sd,t,14)}}
   const u=m*(-hx+1.5);flat(N,sd,u,Y+fh*.5+h*.5,.75,h*.5-fh*.62,hz+.05,GLASS,12,[3,max(6,round(h/1.1))]);for(const s of[-1,1])bar(N,u+s*.82,Y+.1,u+s*.82,h/2-.5,.1,hz,.16,sd,t,14);
   flat(N,sd,u,Y+1.05,.62,1.05,hz+.08,0x4a3a2c,8);bar(N,u-1.1,Y+2.35,u+1.1,Y+2.35,.1,hz,.5,sd,t,14);bar(N,-hx,h/2-.1,hx,h/2-.1,.12,hz,.18,sd,t,14)}
  for(const sd of[2,3]){const n=max(1,round(dp/5));for(let f=0;f<q.fl;f++)for(let k=0;k<n;k++){const u=-hz+dp*(k+.5)/n,y=Y+fh*(f+.55);flat(N,sd,u,y,.75,fh*.3,hx+.05,GLASS,12,[3,3]);bar(N,u-.85,y-fh*.3-.08,u+.85,y-fh*.3-.08,.07,hx,.14,sd,t,14)}bar(N,-hz,h/2-.1,hz,h/2-.1,.12,hx,.18,sd,t,14)}return}
 if(st==='desert'){const two=h>5.5,wh=(q.col&255)>0xb0,tr=wh?0xd8d0bc:0x9a8360,kt=wh?14.2:14,sh=LOUV[floor(q.h3*5)],Y=y0+.3,inn=o.half===1?-1:1,nic=A.mapKey==='tobruk'&&wh&&!two&&q.h3<.6;
  for(const sd of[0,1])for(let f=0;f<(two?2:1);f++){const y=-h/2+h*(two?.3+f*.42:.55),a=w*.1,b=h*(two?.06:.08);for(const s of[-1,1]){const u=(sd?-1:1)*s*w*.2,g=hash(o.x+s,o.z+f+sd*5,92);if(sd===0&&f===0&&o.half<0&&s>0)continue;
    const X0=sd?-u:u,op=room&&(o.room.holes||[]).some(H=>H.ax===2&&H.s===(sd?-1:1)&&abs((H.a0+H.a1)/2-X0)<.35&&H.y0<y&&H.y1>y);if(nic){const A0=a+.3,y1=y+b*.4,V=[[-1,0],[-.9,.44],[-.62,.78],[-.22,.975],[.22,.975],[.62,.78],[.9,.44],[1,0]],nc=mul(q.col,.8);if(!op){flat(N,sd,u,(Y+.55+y1)/2,A0,(y1-Y-.55)/2,hz+.02,nc,14);for(const[i,j,k,l]of[[0,7,6,1],[1,6,5,2],[2,5,4,3]])quad(N,...[i,j,k,l].map(m=>P(sd,u+V[m][0]*A0,y1+V[m][1]*A0,hz+.02)),nc,14);flat(N,sd,u,y,a*.8,b,hz+.095,0x2a2c2c,12,[3,3]);if(fine)for(let i=-2;i<=2;i++)flat(F,sd,u+a*i*.3,y,.014,b,hz+.11,0x1d1c1b,13)}for(const e of[-1,1])bar(N,u+e*(A0+.05),Y+.5,u+e*(A0+.05),y1,.07,hz,.1,sd,q.col,kt);for(let i=0;i<7;i++)bar(N,u+V[i][0]*(A0+.05),y1+V[i][1]*(A0+.05),u+V[i+1][0]*(A0+.05),y1+V[i+1][1]*(A0+.05),.07,hz,.1,sd,q.col,kt);continue}
    if(!op){flat(N,sd,u,y,a+.13,b+.13,hz*1+.075,tr,kt);if(g<.55){flat(N,sd,u,y,a,b,hz+.095,sh,5);if(fine){flat(F,sd,u,y,.025,b,hz+.105,0x2a2622,8);for(let i=-3;i<=3;i++)flat(F,sd,u,y+b*i/3.6,a*.92,.018,hz+.103,0x3a3a34,8)}}
     else{flat(N,sd,u,y,a,b,hz+.095,GLASS,12,[2,3]);for(const t of[-1,1])flat(N,sd,u+t*(a+a*.5+.03),y,a*.48,b+.02,hz+.1,sh,5)}}
    else for(const t of[-1,1])flat(N,sd,u+t*(a*1.55+.1),y,a*.46,b+.05,hz+.09,sh,5);
    bar(N,u-a-.18,y-b-.1,u+a+.18,y-b-.1,.06,hz,.17,sd,tr,kt)}
   if(fine&&f===(two?1:0))for(let i=0;i<3;i++){const u=-hx+w*(i+.5)/3,c=h/2-.38;if(A.mapKey==='tobruk');else if(wh){if(i===1)bar(F,u,c,u,c+.12,.06,hz,.45,sd,0x8a7a62,14)}else bar(F,u,c,u,c+.14,.07,hz,.28,sd,0x5f4c36,8)}}
  if(o.half<0){const x=w*.1;for(const s of[-1,1])bar(N,x+s*.62,Y-.25,x+s*.62,Y+1.95,.12,hz,.14,0,tr,kt);bar(N,x-.78,Y+2.02,x+.78,Y+2.02,.13,hz,.2,0,tr,kt);if(fine)bar(F,x-.85,Y-.2,x+.85,Y-.2,.1,hz,.45,0,0x9c8d72,14)}
  // the joint between the two halves, and a band of splashed earth along the foot
  for(const sd of[0,1])bar(N,(sd?-1:1)*inn*hx,y0+.1,(sd?-1:1)*inn*hx,h/2+.02,.16,hz-.02,.04,sd,q.col,kt);
  for(const sd of[0,1])flat(N,sd,0,y0+.5,hx,.3,hz+.018,wh?0xb5a88e:0x8a7453,kt);return}
 const Y=y0,wb=st==='hooch'?0x6b5c42:0x6e5a38;
 if(st==='stilt'){const z=dp*.44,b=Y+1.7;const s0=[0,1];for(const sd of s0){for(const s of[-1,1])bar(N,s*(hx-.1),b,s*(hx-.1),b+2.3,.06,z,.09,sd,wb,8);for(const t of[.75,1.95])bar(N,-hx,b+t,hx,b+t,.035,z,.07,sd,wb,8);if(fine)for(let i=1;i<5;i++)bar(F,-hx+w*i/5,b+.1,-hx+w*i/5,b+2.2,.025,z,.05,sd,0x8f7d50,8);
   const u=(sd?1:-1)*w*.15,a=w*.17,y=b+1.62,p=[[u-a,y],[u+a,y]];const A1=P(sd,p[0][0],y,z+.06),B1=P(sd,p[1][0],y,z+.06),C=P(sd,p[1][0],y-.22,z+.75),D=P(sd,p[0][0],y-.22,z+.75);quad(N,D,C,B1,A1,0x8a7645,8);quad(N,A1,B1,C,D,0x6a5a36,8);if(fine)bar(F,u+a*.8,y-.9,u+a*.8,y-.28,.02,z+.68,.04,sd,wb,8);bar(N,u-a-.06,y-.68,u+a+.06,y-.68,.05,z,.1,sd,wb,8)}
  if(fine&&o.door&&o.door.length)for(let i=1;i<5;i++)bar(F,w*.2-.35,Y+i*.36,w*.2+.35,Y+i*.36,.03,dp*.55+.95-i*.15,.05,0,wb,8);return}
 if(st==='tin'){for(const sd of[0,1]){const u=(sd?1:-1)*w*.18,a=w*.14,y=Y+1.6,c=[0x6f7f74,0x7d6a50,0x6a7a86][floor(q.h3*3)];for(const t of[-1,1]){if(!room)flat(N,sd,u+t*a*1.48,y,a*.46,.42,hz+.05,c,5);bar(N,u+t*(a+.04),y-.44,u+t*(a+.04),y+.44,.05,hz,.09,sd,wb,8)}bar(N,u-a-.1,y-.46,u+a+.1,y-.46,.05,hz,.14,sd,wb,8);bar(N,u-a-.1,y+.46,u+a+.1,y+.46,.05,hz,.11,sd,wb,8);if(fine&&!room)for(let i=-2;i<=2;i++)bar(F,u+i*a*.38,y-.4,u+i*a*.38,y+.4,.018,hz,.06,sd,0x5a4a34,8)}
  if(o.half<0){for(const s of[-1,1])bar(N,w*.18+s*.56,Y,w*.18+s*.56,Y+2.05,.06,hz,.1,0,wb,8);bar(N,w*.18-.62,Y+2.08,w*.18+.62,Y+2.08,.06,hz,.1,0,wb,8)}
  if(fine&&o.half===1){const u=hx-.5,g=(y,a)=>Array.from({length:8},(_,i)=>{const t=i/8*6.283;return P(0,u+cos(t)*a,y,hz+.4-sin(t)*a)});tube2(F,g(Y+.2,.2),g(Y+.6,.33),0x7a5a42,14);tube2(F,g(Y+.6,.33),g(Y+.95,.2),0x7a5a42,14);const c=g(Y+.9,.2);for(let i=1;i<7;i+=2)quad(F,c[0],c[i],c[i+1],c[(i+2)%8],0x1d2422,12,[1,1])}return}
 // hooch: the studs and rails that hold the boards and the fly screen
 {const sd=o.half<0?3:2;for(let i=0;i<=3;i++)bar(N,-hz+dp*i/3,Y+1.2,-hz+dp*i/3,Y+2.6,.05,hx,.1,sd,wb,8);bar(N,-hz,Y+1.5,hz,Y+1.5,.045,hx,.1,sd,wb,8);bar(N,-hz,Y+2.55,hz,Y+2.55,.06,hx,.12,sd,wb,8);if(fine)for(let i=1;i<9;i++)flat(F,sd,-hz+dp*i/9,Y+2.05,.012,.48,hx+.012,0x2a2118,8);for(const e of[0,1])bar(N,-hx,Y+2.62,hx,Y+2.62,.035,hz+.02,.4,e,0x6e6d68,13.25)}
 for(const sd of[0,1]){const m=low?2:4;for(let i=0;i<=m;i++)bar(N,-hx+w*i/m,Y+1.2,-hx+w*i/m,Y+2.6,.045,hz,.11,sd,wb,8);for(const t of[1.55,2.15])bar(N,-hx,Y+t,hx,Y+t,.04,hz,.1,sd,wb,8)}}
const hb=o=>o.hb||o.hq||o.hwl||qOf(o);
const torn=o=>!!(o.kind==='house'&&(o.hb||o.hq)&&o.alive&&o.stage===1&&!o.rubble&&!o.mesh&&o.m4&&o.tops);
const whole=o=>sound(o)&&!!hb(o)&&(!o.eu||!!o.link&&sound(o.link));
const look=o=>{if(o.dr)return o.dr;const q=hb(o),r=k=>hash(o.x,o.z,k),town=q.col,brick=(town>>16)-(town>>8&255)>40;return o.dr={r,brick,timber:q.fl>=2&&(q.st==='house'||q.st==='shop')&&!brick&&q.h1>=.3&&r(3)<prof().t,fh:q.h/q.fl,far:!!A.M.centre&&hypot(o.x-A.M.centre[0],o.z-A.M.centre[1])>260}};
const FARMS=[];L.farms=()=>FARMS;L.findFarm=()=>{const F=A.solids.filter(o=>o.kind==='house'&&o.alive&&!o.stage&&farm(o));return F.find(o=>farmWall(o)===2)||F[0]};
function farm(o){if(o.fm!==undefined)return o.fm;const q=o.hb;if(!q||q.st!=='house'||q.fl!==2||q.w<11.9||q.d>9.6)return o.fm=false;for(const p of A.M.points||[])if(hypot(p.x-o.x,p.z-o.z)<75)return o.fm=false;
 const R=q.w/2+5.5;for(const t of A.solids)if(t!==o&&t.kind==='house'&&hypot(t.x-o.x,t.z-o.z)<R+min(t.hx,t.hz))return o.fm=false;FARMS.push(o);return o.fm=true}
const isFarm=o=>!o.room&&farm(o),stoneWall=o=>o.kind==='wall'&&o.alive&&!o.rubble&&!o.cracked&&!o.stage&&!o.mesh&&o.m4&&abs(o.hx-2)<.05&&abs(o.hz-.3)<.03&&abs(o.hy-.7)<.05;
const farmWall=o=>look(o).brick?3:o.hb.h2<.6?2:1;
// world.js asks for the number beside each corner: the old roof steps aside (4.25), a framed house has rubble up to its first floor (1.x)
const lit=o=>{const q=hb(o);return !!q&&!q.out};
L.kindOf=function(o,k,c){const m=MAT.get(c),wc=o.sk&&o.sk.col,P=prof();if(o.hs&&c===0x1b1a19)return 6.4;if(c===0x35302d&&o.hs)return 4.25;if(o.hs&&(m||wallK(c))===3&&c!==wc&&c!==0x7a5648)return 4.25;if(P.rec&&c===0xbfb6a2&&o.kind==='house'&&whole(o))return 4.25;if(o.room&&o.room.dim&&c!==wc&&o.room.dim.has(c))return 14.4;if(A.desert&&o.kind==='house'&&(c&255)>0xb0&&m===14)return 14.2;if(!k||m&&!FR(P))k=m||(c===wc&&o.kind==='house'||(c>>16)-(c>>8&255)>40&&(c>>16)<0xb8&&!A.tropical?wallK(c):0);if(k===1&&P.pk!==1&&!A.desert)k=P.pk;if(k===1&&L.calm(o))k=.55;
 if(!whole(o)){return o.rc===c&&k!==14?(P.rk===13.4||m?m||P.rk:4):k}if(isFarm(o))return k>3&&k<7?k+.25:k===1||k===3?farmWall(o):k;
 const q=hb(o);if(q.st==='izba'&&(q.hip&&c===o.rc||q.log&&c===0x4c3a29))return 4.25;if(q.out)return k===6&&!(q.st==='shell'||q.st==='izba'||q.st==='stilt'||q.st==='hooch')&&(!o.room||q.st==='desert')?6.25:k;
 if(k===4||c===o.rc||A.winter&&c===0x3f3b38)return 4.25;if(o.dw&&k===6&&c===0x2a2826||o.eu&&(k===6||c===0x6e6660))return 6.25;if(o.eu&&c===0x4a3a2a)return 6.25;if(k===1){const d=look(o);if(d.timber)return 1+min(.44,max(.06,(d.fh-2)/5))}return k};
// for rubble and dust (VFX): wall and roof color, what they are made of (shader kind: 1 plaster on stone, .75 plaster on brick, 2 stone, 3 brick, 8 wood, 8.25 logs, 14 smooth plaster), timber framing
// nobody fought over most houses: their plaster is whole but for the foot of the wall
L.calm=o=>!!(prof().calm&&o.kind==='house'&&!o.tops&&!o.stage&&!o.tear&&hash(o.x,o.z,77)<.72);
L.madeOf=function(o){if(!o||o.kind!=='house'||!o.sk)return null;const q=hb(o),c=o.sk.col,t=q&&!q.out?!!look(o).timber:false;let k=L.kindOf(o,L.kind?L.kind(c):0,c)||MAT.get(c)||wallK(c);if((k>=1&&k<1.5)||k===.55)k=1;if(k>4.2&&k<8)k=wallK(c);return{wall:c,wallIs:k,roof:o.rc===undefined?0x59606a:o.rc,roofIs:MAT.get(o.rc)||prof().rk,timber:t}};
function sink(){return{p:[],n:[],c:[],k:[],u:[]}}
function build(o,S,N,G,low,F){const q=hb(o),d=look(o),{w,h,d:dp,fl,st}=q,r=d.r,e=o.m4.elements,y0=-h/2,foot=e[13]+y0+.3,OX=o.eu?w/4:0,hx=w/2,hz=dp/2,fh=d.fh;
 const W=(p)=>[e[0]*(p[0]+OX)+e[4]*p[1]+e[8]*p[2]+e[12],p[1]+e[13],e[2]*(p[0]+OX)+e[6]*p[1]+e[10]*p[2]+e[14]];
 // four corners, seen anticlockwise from outside
 const quad=(D,a,b,c,f,col,kd,uv)=>{const P=[W(a),W(b),W(c),W(f)],ux=P[1][0]-P[0][0],uy=P[1][1]-P[0][1],uz=P[1][2]-P[0][2],vx=P[2][0]-P[0][0],vy=P[2][1]-P[0][1],vz=P[2][2]-P[0][2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const m=1/(hypot(nx,ny,nz)||1);nx*=m;ny*=m;nz*=m;const cs=col.length?col:null;if(cs)col=cs[0];let R=(col>>16)/255,g=(col>>8&255)/255,B=(col&255)/255;
  for(const i of[0,1,2,0,2,3]){const t=P[i];if(cs){R=(cs[i]>>16)/255;g=(cs[i]>>8&255)/255;B=(cs[i]&255)/255}D.p.push(t[0],t[1],t[2]);D.n.push(nx,ny,nz);D.c.push(R,g,B);if(uv)D.k.push(kd,i===1||i===2?uv[0]:0,i>1?uv[1]:0);else D.k.push(kd,max(0,t[1]-foot),2)}};
 // a bar from a to b, half sizes s (along v) and t (along n). front n is always drawn, the back never
 const bar=(D,ax,ay,bx,by,s,z,t,side,col,kd)=>{let dx=bx-ax,dy=by-ay;const l=hypot(dx,dy)||1;dx/=l;dy/=l;const px=-dy*s,py=dx*s,f=side===0?(x,y,o)=>[x,y,o]:side===1?(x,y,o)=>[-x,y,-o]:side===2?(x,y,o)=>[o,y,-x]:(x,y,o)=>[-o,y,x],Z=z+t;
  const a=[ax-px,ay-py],b=[bx-px,by-py],c=[bx+px,by+py],g=[ax+px,ay+py];quad(D,f(...a,Z),f(...b,Z),f(...c,Z),f(...g,Z),col,kd);if(t<.05)return;
  const post=abs(dy)>.2;if(post||dx<0||ay<y0+2.6)quad(D,f(...g,Z),f(...c,Z),f(...c,z),f(...g,z),col,kd);if(post||dx>0||ay<y0+2.6)quad(D,f(...a,z),f(...b,z),f(...b,Z),f(...a,Z),col,kd);if(post)return; // hid
  quad(D,f(...b,Z),f(...b,z),f(...c,z),f(...c,Z),col,kd);quad(D,f(...a,z),f(...a,Z),f(...g,Z),f(...g,z),col,kd)};
 function lampAt(x,y){const z=hz,B=(x0,y0,z0,x1,y1,z1,c)=>{const p=[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],b=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]];quad(N,p[0],p[1],p[2],p[3],c,13);quad(N,p[1],b[1],b[2],p[2],c,13);quad(N,b[0],p[0],p[3],b[3],c,13);quad(N,p[3],p[2],b[2],b[3],c,13);quad(N,b[0],b[1],p[1],p[0],c,13)};
  B(x-.03,y+.02,z,x+.03,y+.08,z+.80,IRON);B(x-.03,y-.42,z,x+.03,y+.2,z+.05,IRON);quad(N,[x-.02,y-.40,z+.04],[x+.02,y-.40,z+.04],[x+.02,y+.02,z+.52],[x-.02,y+.02,z+.52],IRON,13);
  const c=z+.66,a=.11,b=.17,y1=y-.52,y2=y-.10,R=(g,yy)=>[[x-g,yy,c+g],[x+g,yy,c+g],[x+g,yy,c-g],[x-g,yy,c-g]],A1=R(a,y1),B1=R(b,y2),C1=R(b+.05,y2),D1=R(.03,y+.03);for(let i=0;i<4;i++){const j=(i+1)&3;quad(N,A1[i],A1[j],B1[j],B1[i],0x3a4148,12,[1,1]);quad(N,C1[i],C1[j],D1[j],D1[i],IRON,13)}quad(N,A1[3],A1[2],A1[1],A1[0],IRON,13);
}
 const tri=(D,a,b,c,col,kd)=>quad(D,a,b,c,c,col,kd),tube2=(D,A1,B1,c,k)=>{for(let i=0;i<4;i++){const j=(i+1)&3;quad(D,A1[i],A1[j],B1[j],B1[i],c,k)}},lid2=(D,R,c,k)=>quad(D,R[0],R[1],R[2],R[3],c,k),rng=(x,y,z,a,b)=>[[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b]],
  box=(D,x0,x1,ya,yb,z0,z1,c,k)=>{const P=[[x0,ya,z1],[x1,ya,z1],[x1,ya,z0],[x0,ya,z0]],Q=P.map(p=>[p[0],yb,p[2]]);tube2(D,P,Q,c,k);lid2(D,Q,c,k);lid2(D,[P[3],P[2],P[1],P[0]],c,k)};
 const all4={o,q,d,r,low,w,h,dp,fl,st,hx,hz,fh,y0,W,quad,bar,S,N,F,rng,tube2:(D,A1,B1,c,k)=>{for(let i=0;i<A1.length;i++){const j=(i+1)%A1.length;quad(D,A1[i],A1[j],B1[j],B1[i],c,k)}}};
 if(torn(o)){finish(all4,0,0);return}
 if(q.out){outDress(all4);return}
 if(q.wall){wallDress(o,N,low,{quad,bar,box,tube2,lid2,rng,r,w,h,hz,hx,y0});o.dx=N.p;return}
 if(isFarm(o)){finish(all4,0,0,1);farmDress(o,S,N,G,low,{quad,tri,bar,box,tube2,lid2,rng,r,w,h,hx,hz,y0,W,q,glow:lampAt});return}
 // ---- roof: steeper than the old one, its ridge hanging and crooked, the foot kicked out ----
 const HP=prof().hip&&!o.eub&&st!=='plain'?min(dp*.5+.5,w*.42):0,H=o.roof&&o.roof.h||h*.45,pf=prof(),thatch=pf.thatch&&!q.out&&fl<3&&r(19)<pf.thatch&&!A.winter,lift=(.55+min(1.1,dp*.09)+r(11)*.5)*(thatch?1.25:pf.lift),ck=pf.crook,sag=(.28+r(12)*.35)*ck,tilt=(r(13)-.5)*.5*ck,rk=A.winter?14:thatch?8.45:pf.rk,slate=A.winter?[0xdfe3e6,0xd6dbdf,0xe6e8ea,0xd0d6da][floor(r(14)*4)]:thatch?[0x8f8058,0x9a8a60,0x7f7350][floor(r(14)*3)]:pf.own&&q.roof?q.roof:q.roof&&!(q.roof===0x6e4436)?SLATE[floor(r(14)*4)]:0x7d4c38,X=w*.5+(HP?.62:.16),Z=dp*.54+(HP?.5:.28),nx=d.far||ck<.1?2:low?3:4,V=[0,.22,.62,1],top=(i,v)=>{const u=i/nx*2-1;return h/2+H*v+lift*(.10+.90*v*v)+(u*u*sag+(u*tilt+.25*ck)*.7+sin(i*2.1+r(15)*6)*.07*ck)*v-.02+(1-v)*.02},skew=(r(16)-.5)*.3*ck,EV=pf.rec?.07:.2,EC=pf.rec?mul(slate,.8):0x39322b,EK=pf.rec?rk:8,HH=!o.eub&&pf.hh&&dp>5&&r(61)<pf.hh?min(1.5,hx*.4):0; // HH: the ridge stops short of a half-hipped end
 const pt=(i,v,s)=>[(-X+2*X*i/nx)*(HP?1-HP*v/X:v===1?1-HH/X:1),top(i,v),s*Z*(1-v)*(1+.06*(1-v))+skew*v];
 for(let i=0;i<nx;i++)for(const s of[1,-1]){for(let j=0;j<3;j++){const a=pt(i,V[j],s),b=pt(i+1,V[j],s),c=pt(i+1,V[j+1],s),f=pt(i,V[j+1],s);s>0?quad(S,a,b,c,f,slate,rk):quad(S,b,a,f,c,slate,rk)}
  {const a=pt(i,0,s),b=pt(i+1,0,s),dn=p=>[p[0],p[1]-EV,p[2]-s*.02];s>0?quad(S,dn(a),dn(b),b,a,EC,EK):quad(S,dn(b),dn(a),a,b,EC,EK)}
  {const a=pt(i,0,s),b=pt(i+1,0,s),y=h/2-.02,I=p=>[p[0],y,s*hz];s>0?quad(S,I(a),I(b),[b[0],b[1]-EV,b[2]],[a[0],a[1]-EV,a[2]],EC,EK):quad(S,I(b),I(a),[a[0],a[1]-EV,a[2]],[b[0],b[1]-EV,b[2]],EC,EK)}}
 const wood=WOODS[floor(r(17)*3)];
 if(HP)for(const s of[1,-1]){const i=s>0?nx:0,Q=(a,b,c,f,cl,k)=>s>0?quad(S,a,b,c,f,cl,k):quad(S,b,a,f,c,cl,k);for(let j=0;j<3;j++)Q(pt(i,V[j],1),pt(i,V[j],-1),pt(i,V[j+1],-1),pt(i,V[j+1],1),slate,rk);const a=pt(i,0,1),b=pt(i,0,-1),y=h/2-.02,dn=p=>[p[0],p[1]-EV,p[2]];Q(dn(a),dn(b),b,a,EC,EK);Q([s*hx,y,hz],[s*hx,y,-hz],dn(b),dn(a),EC,EK)}
 else for(const s of[1,-1]){const i=s>0?nx:0;for(const t of[1,-1])for(let j=0;j<3;j++){const a=pt(i,V[j],t),b=pt(i,V[j+1],t),g=s*hx;
   // the gable wall under the curve, and the board along its edge
   const wa=[g,h/2,min(hz,abs(a[2]))*t],wb=[g,h/2,min(hz,abs(b[2]))*t],ua=[g,max(h/2,a[1]-.05),wa[2]],ub=[g,b[1]-.05,wb[2]];
   if(j===2){wb[2]=ub[2]=skew;if(HH){ub[1]=ua[1];if(t>0){const p1=pt(i,V[2],1),p2=pt(i,V[2],-1);s>0?quad(S,p1,p2,b,b,slate,rk):quad(S,p2,p1,b,b,slate,rk)}}}s*t>0?quad(S,wa,wb,ub,ua,q.col,d.brick?3:L.calm(o)?.55:pf.pk):quad(S,wb,wa,ua,ub,q.col,d.brick?3:L.calm(o)?.55:pf.pk);
   if(HH&&j===2)continue;const la=[a[0],a[1]-.26,a[2]],lb=[b[0],b[1]-.26,b[2]];s*t>0?quad(S,la,lb,b,a,wood,8):quad(S,lb,la,a,b,wood,8)}}
 // ---- chimney: taller, bent and leaning, two clay pots ----
 if(pf.chim&&(q.h1<.8||d.timber)&&st!=='barn'){const s=q.h2<.5?-1:1,cx=s*(hx-.48-(HH?HH+.5:0)),cs=min(1,max(.58,w/10.5)),ty=h/2+H+lift+(1.25+r(21)*.9)*cs,by=h/2-.4,lx=(r(22)-.5)*.55,lz=(r(23)-.5)*.7,kd=d.brick||pf.tar||r(24)<.4?3:2,cc=kd===3?0x80503e:STONES[floor(r(25)*3)],ring=(y,a0,b0,f)=>{const a=a0*cs,b=b0*cs;return[[cx+lx*f-a,y,lz*f+b],[cx+lx*f+a,y,lz*f+b],[cx+lx*f+a,y,lz*f-b],[cx+lx*f-a,y,lz*f-b]]},tube=(A1,B1,c,k)=>{for(let i=0;i<4;i++){const j=(i+1)&3;quad(S,A1[i],A1[j],B1[j],B1[i],c,k)}},lid=(R,c,k)=>quad(S,R[0],R[1],R[2],R[3],c,k);
  const m=by+(ty-by)*.62,R0=ring(by,.52,.78,0),R1=ring(m,.45,.66,.35),R2=ring(ty,.40,.56,1),R3=ring(ty,.54,.70,1),R4=ring(ty+.24,.52,.68,1.02);tube(R0,R1,cc,kd);tube(R1,R2,cc,kd);tube(R3,R4,0x6f695d,2);lid(R4,0x6f695d,2);lid([R3[3],R3[2],R3[1],R3[0]],0x6f695d,2);
  if(pf.pots)for(const z of[-.30,.30]){const P=(y,a)=>{const c=ring(y,a,a,1.03);return c.map(p=>[p[0],p[1],p[2]+z*cs])},a=P(ty+.24,.17),b=P(ty+.78+(z>0?.12:0),.125);tube(a,b,POT,1);lid(b,0x1a1614,1)}}
 if(pf.shot&&!q.out){const m=w>20?7:w>9?4:2;for(let k=0;k<m;k++){const s=hash(o.x+k,o.z,180)<.5?1:-1,cu=-X*.8+1.6*X*(k+.2+.6*hash(o.x,o.z+k,181))/m,cv=.28+.4*hash(o.x-k,o.z,182),ru=.55+hash(o.x,o.z-k,183)*(w>20?1.2:.6),rv=ru/hypot(Z,H+lift)*1.1,at=(u,v,e)=>{const f=min(nx-.001,max(0,(u+X)/(2*X)*nx)),i=floor(f),t=f-i,a=pt(i,v,s),b=pt(i+1,v,s);let y=a[1]+(b[1]-a[1])*t;for(const[g0,g1]of[[0,.22],[.22,.62],[.62,1]])if(v>=g0&&v<=g1){const c=(v-g0)/(g1-g0),y0=pt(i,g0,s)[1]*(1-t)+pt(i+1,g0,s)[1]*t,y1=pt(i,g1,s)[1]*(1-t)+pt(i+1,g1,s)[1]*t;y=max(y,y0+(y1-y0)*c)}return[u,y+e,a[2]+(b[2]-a[2])*t+s*e*.7]},R=[];for(let i=0;i<8;i++){const g=i/8*6.283,j=.7+.5*hash(i+k,o.x,184);R.push(at(cu+cos(g)*ru*j,min(.96,max(.03,cv+sin(g)*rv*j)),.05))}const hq=(a,b,c,f,cl,kk)=>s>0?quad(S,a,b,c,f,cl,kk):quad(S,b,a,f,c,cl,kk);hq(R[0],R[1],R[2],R[3],0x1b1917,6);hq(R[0],R[3],R[4],R[7],0x1b1917,6);hq(R[4],R[5],R[6],R[7],0x1b1917,6);for(const e of[-.45,.15,.6]){const u=cu+e*ru,a=at(u-.05,max(.03,cv-rv*.75),.07),b=at(u+.05,max(.03,cv-rv*.75),.07),c=at(u+.05,min(.95,cv+rv*.7),.07),f=at(u-.05,min(.95,cv+rv*.7),.07);hq(a,b,c,f,0x4a3a2c,8)}}}
 const gw=finish(all4,HP?0:H,HP?0:lift);
 if(d.far)return;
 // ---- dormers: a small house on the roof, with its own pointed top ----
 if(pf.dorm&&st!=='plain'&&st!=='barn'&&(fl>2||dp>7&&r(26)<.4))for(const s of fl>2?[-1,1]:[r(27)<.5?-.5:.6]){const x=s*w*.24,a=.74,z1=hz-.42,z0=hz-min(3.4,dp*.45),yb=h/2+.1,yt=h/2+2.15,yr=yt+.95,c=d.brick?q.col:q.col,k=d.brick?3:1,lx=(hash(s,o.x,28)-.5)*.12;
  quad(S,[x-a,yb,z1],[x+a,yb,z1],[x+a+lx,yt,z1],[x-a+lx,yt,z1],c,k);quad(S,[x-a+lx,yt,z1],[x+a+lx,yt,z1],[x+lx,yr,z1],[x+lx,yr,z1],c,k);quad(S,[x+a,yb,z1],[x+a,yb,z0],[x+a+lx,yt,z0],[x+a+lx,yt,z1],c,k);quad(S,[x-a,yb,z0],[x-a,yb,z1],[x-a+lx,yt,z1],[x-a+lx,yt,z0],c,k);
  const e=.26,zf=z1+.24,X0=x+lx;quad(S,[X0+a+e,yt-.22,zf],[X0+a+e,yt-.22,z0],[X0,yr+.10,z0],[X0,yr+.10,zf],slate,4);quad(S,[X0-a-e,yt-.22,z0],[X0-a-e,yt-.22,zf],[X0,yr+.10,zf],[X0,yr+.10,z0],slate,4);
  quad(S,[X0,yr-.14,zf],[X0+a+e,yt-.46,zf],[X0+a+e,yt-.22,zf],[X0,yr+.10,zf],wood,8);quad(S,[X0-a-e,yt-.46,zf],[X0,yr-.14,zf],[X0,yr+.10,zf],[X0-a-e,yt-.22,zf],wood,8);
  const on=hash(o.x+s,o.z,29)<.3,wy=h/2+1.42;quad(N,[X0-.42,wy-.55,z1+.03],[X0+.42,wy-.55,z1+.03],[X0+.42,wy+.55,z1+.03],[X0-.42,wy+.55,z1+.03],0x3a4148,12,[2,3]);bar(N,X0-.6,wy-.64,X0+.6,wy-.64,.07,z1,.13,0,wood,8);if(d.timber)for(const g of[-1,1])bar(N,X0+g*.63,yb,X0+g*.63,yt,.08,z1,.06,0,wood,8)}
 // ---- the timber ----
 const n=max(2,round(w/3.1)),fine=!low;
 if(d.timber){const t=.11,frame=(sd,W2,z,main)=>{const m=main?n:sd===1?max(1,n-1):max(2,round(W2/2.6)),hw=W2/2;
   for(let f=1;f<fl;f++){const a=y0+fh*f,b=f===fl-1?h/2-.1:a+fh;bar(N,-hw,a,hw,a,.17,z,main?.30:.14,sd,wood,8);if(f===fl-1)bar(N,-hw,b,hw,b,.12,z,.12,sd,wood,8);
    for(let k=0;k<=m;k++){const x=-hw+.1+(W2-.2)*k/m;bar(N,x,a+.15,x+(hash(o.x+k,o.z+f,41)-.5)*.10,b-.08,t,z,.11,sd,wood,8)}
    const ya=a+.17,yb=main?a+fh*.24:b-.1;for(let k=0;k<m;k++){const x0=-hw+.2+(W2-.2)*k/m,x1=-hw+(W2-.2)*(k+1)/m,g=hash(o.x-k,o.z+f*3,42);
     if(main){bar(N,x0,ya,x1,yb,.07,z,.07,sd,wood,8);if(g<.6)bar(N,x0,yb,x1,ya,.07,z,.06,sd,wood,8)}else if((fine||g<.5)&&!gw[sd+'_'+f+'_'+k])g<.5?bar(N,x0,ya,x1,yb,.085,z,.08,sd,wood,8):bar(N,x0,yb,x1,ya,.085,z,.08,sd,wood,8)}
    if(main&&f===1){const c=max(3,round(W2/(low?1.5:.85)));for(let k=0;k<=c;k++){const x=-hw+.12+(W2-.24)*k/c;bar(N,x,a-.34,x,a-.16,.085,z,.27,sd,wood,8)}}}
   if(sd>1){const H2=H+lift;bar(N,-hw*.52,h/2+H2*.42,hw*.52,h/2+H2*.42,.09,z,.09,sd,wood,8);bar(N,0,h/2,skew*(sd===2?-1:1),h/2+H2*.84,.10,z,.10,sd,wood,8)}};
  frame(0,w,hz,1);frame(2,dp,hx,0);frame(3,dp,hx,0);frame(1,w,hz,0)}
 // ---- a lamp on its bracket, lit, with the glow it throws on the wall ----
 const door=floor(q.h1*n);if((st==='house'||st==='shop')&&r(51)<pf.lamp)lampAt(-hx+w*(1+floor(r(52)*(n-1)))/n,y0+fh*.86);
 // paper on the wall, nothing written on it
 if(!low&&!d.timber&&st!=='plain'&&r(61)<.35){const x=-hx+w*(1+floor(r(62)*(n-1)))/n,y=y0+1.75;bar(N,x-.3,y,x+.02,y+.03,.24,hz+.03,.012,0,0xb9ad8c,14);bar(N,x+.1,y-.12,x+.36,y-.14,.2,hz+.03,.010,0,0x9c8f74,14)}}
// ---------- the farmhouse of the plan sheet: house with two end chimneys, a lower barn beside it, an open lean-to, and the small things round it ----------
// House and barn share the solid box the house has in every look; the lean-to and the things under it are only to look at.
function farmDress(o,S,N,G,low,K){const{quad,tri,bar,box,tube2,lid2,rng,r,w,h,hx,hz,y0,q}=K,Y=y0+.3,xs=-hx+w*.62,ye=h/2+.75,yb=h/2-.05,wall=q.col,wk=farmWall(o),ST=0xa39b8a,WD=WOODS[floor(r(71)*3)],SH=[0x66766f,0x6c6f76,0x7a6a55][floor(r(72)*3)],slate=SLATE[floor(r(73)*3)],ZN=0x666b6c;
 const roof=(x0,x1,yv,H,ov,n,sg)=>{const V=[0,.3,1],Z=hz+ov,cx=(x0+x1)/2,hl=(x1-x0)/2,pt=(i,v,s)=>{const u=i/n*2-1;return[cx+hl*u,yv-.18*(1-v)+H*(v*.86+.14*v*v)+(u*u*sg+(r(74+sg*9)-.5)*.3*u)*v,s*Z*(1-v)]};
  for(let i=0;i<n;i++)for(const s of[1,-1]){for(let j=0;j<2;j++){const a=pt(i,V[j],s),b=pt(i+1,V[j],s),c=pt(i+1,V[j+1],s),f=pt(i,V[j+1],s);s>0?quad(S,a,b,c,f,slate,4):quad(S,b,a,f,c,slate,4)}
   const a=pt(i,0,s),b=pt(i+1,0,s),d=p=>[p[0],p[1]-.16,p[2]],I=p=>[p[0],yv-.2,s*hz];if(s>0){quad(S,d(a),d(b),b,a,ZN,13);quad(S,I(a),I(b),d(b),d(a),WD,8)}else{quad(S,d(b),d(a),a,b,ZN,13);quad(S,I(b),I(a),d(a),d(b),WD,8)}}
  for(const e of[1,-1]){const g=e>0?x1-.16:x0+.16,i=e>0?n:0,P=[1,-1].map(s=>V.map(v=>{const p=pt(i,v,s);return[g,p[1]-.05,max(-hz,min(hz,p[2]))]}));
   for(const s of[1,-1]){const R=P[s>0?0:1];for(let j=0;j<2;j++){const a=[g,yv-.25,R[j][2]],b=[g,yv-.25,R[j+1][2]];e*s>0?quad(S,a,b,R[j+1],R[j],wall,wk):quad(S,b,a,R[j],R[j+1],wall,wk);const u=pt(i,V[j],s),t=pt(i,V[j+1],s),ud=[u[0],u[1]-.2,u[2]],td=[t[0],t[1]-.2,t[2]];e*s>0?quad(S,ud,td,t,u,WD,8):quad(S,td,ud,u,t,WD,8)}}}};
 const Hm=hz*1.02+.5,Hb=hz*.86;roof(-hx-.16,xs+.16,ye,Hm,.34,low?2:3,.16);roof(xs-.1,hx+.18,h/2,Hb,.30,2,.1);
 box(S,-hx,xs,yb,ye,-hz,hz,wall,wk);
 for(const x of[-hx+.5,xs-.5]){const l=(r(x>0?81:82)-.5)*.3,t=ye+Hm+1.15+r(83)*.4,A1=rng(x,ye+.6,0,.44,.72),B1=rng(x+l,t,l*.6,.37,.60);tube2(S,A1,B1,ST,2);const C=rng(x+l,t,l*.6,.47,.70),D=rng(x+l,t+.2,l*.6,.45,.68);tube2(S,C,D,ST,2);lid2(S,D,ST,2);for(const z of[-.3,.3]){const a=rng(x+l,t+.2,l*.6+z,.16,.16),b=rng(x+l,t+.82,l*.6+z,.12,.12);tube2(S,a,b,POT,1);lid2(S,b,0x1a1614,1)}}
 // openings. sd 0 front, 1 back
 const pane=(sd,x,y,a,b,c,k,uv,z)=>{const f=sd?(x,y)=>[-x,y,-z]:(x,y)=>[x,y,z];quad(N,f(x-a,y-b),f(x+a,y-b),f(x+a,y+b),f(x-a,y+b),c,k,uv)};
 const win=(sd,x,y,a,b,i,shut)=>{const on=r(90+i+sd*20)<.22;pane(sd,x,y,a+.17,b+.17,ST,2,null,hz+.03);pane(sd,x,y,a,b,0x3a4148,12,[2,3],hz+.06);bar(N,x-a-.24,y-b-.13,x+a+.24,y-b-.13,.08,hz,.2,sd,ST,2);if(!low)bar(N,x-a-.2,y+b+.14,x+a+.2,y+b+.14,.11,hz,.1,sd,ST,2);
  if(shut)for(const s of[-1,1]){const c=x+s*(a+.18+a*.52);bar(N,c,y-b,c,y+b,a*.5,hz,.07,sd,SH,5);if(!low&&y<0){bar(N,c-a*.4,y-b*.7,c+a*.4,y+b*.7,.05,hz+.07,.03,sd,WD,8)}}};
 const door=(sd,x,a,t,c,two)=>{pane(sd,x,Y+t/2,a+.2,t/2+.1,ST,2,null,hz+.03);bar(N,x-a-.2,Y+t+.14,x+a+.2,Y+t+.14,.14,hz,.1,sd,ST,2);bar(N,x,Y,x,Y+t,a,hz,.06,sd,c,8);if(two)bar(N,x,Y,x,Y+t,.03,hz+.06,.02,sd,0x1f1813,8);for(const g of[.2,.75])if(!low||two)bar(N,x-a,Y+t*g,x+a,Y+t*g,.07,hz+.06,.03,sd,WD,8)};
 const mw=xs+hx,mc=(xs-hx)/2,c=mw*.31,y1=Y+1.55,y2=Y+4.35,bc=(xs+hx)/2;
 for(const k of[-1,0,1])win(0,mc+k*c,y2,.5,.66,k+1,1);for(const k of[-1,1])win(0,mc+k*c,y1,.5,.66,k+5,1);door(0,mc,.52,2.1,0x4f4a3e);K.glow(mc+.02,Y+3.15);
 door(0,bc+.1,min(1.5,(hx-xs)*.30),2.75,0x5a4836,1);win(0,bc+.1,Y+4.3,.42,.5,9,0);
 for(const k of[-1,1]){win(1,-mc+k*mw*.27,y2,.5,.66,k+2,1);win(1,-mc+k*mw*.27,y1,.5,.66,k+6,0)}door(1,-bc+.2,.5,2.05,0x5a4836);win(1,-bc,Y+4.3,.42,.5,12,0);
 // cut corner stones, gutters' pipes
 const m=low?7:floor((h-.3)/.5),st=(h-.3)/m;for(const sd of[0,1])for(const e of[-1,1])for(let k=0;k<m;k++){const l=k&1?.34:.56,x=(sd?-1:1)*(e<0?-hx+l/2-.03:0);if(e<0)bar(N,x-l/2,Y+st*(k+.5),x+l/2,Y+st*(k+.5),st*.45,hz,.06,sd,ST,2);else{const X=(sd?-1:1)*(xs-l/2);bar(N,X-l/2,Y+st*(k+.5),X+l/2,Y+st*(k+.5),st*.45,hz,.06,sd,ST,2)}}
 for(const sd of[0,1])for(const x of[xs+.16,hx-.12]){const X=sd?-x:x;bar(N,X,Y+.15,X,h/2-.1,.055,hz+.03,.09,sd,ZN,13);if(!low)for(const t of[.25,.6])bar(N,X-.09,y0+h*t,X+.09,y0+h*t,.03,hz,.14,sd,IRON,13)}
 // the lean-to: open, two posts, bent iron sheets
 const L2=2.7,z0=-hz*.82,z1=hz*.82,ya=Y+3.05,yc=Y+2.35,xe=hx+L2;let free=true;const e=o.m4.elements;for(const z of[z0,0,z1])for(const x of[hx+1,xe+.4]){const X=e[0]*x+e[8]*z+e[12],Z=e[2]*x+e[10]*z+e[14];if(A.indoors(X,Z,.3))free=false}
 const plank=(D,x,z,t,l,dx,dz,c)=>{const A1=rng(x,Y-.05,z,t,.03),B1=rng(x+dx,Y+l,z+dz,t,.03);tube2(D,A1,B1,c,8);lid2(D,B1,c,8)};
 if(free){const nS=low?8:18,RU=0x6e6257;for(let i=0;i<nS;i++){const a=z1+.2+(z0-z1-.4)*i/nS,b=z1+.2+(z0-z1-.4)*(i+1)/nS,p=i&1?.05:-.03,t=i&1?-.03:.05;quad(S,[hx,ya+p,a],[xe+.15,yc+p,a],[xe+.15,yc+t,b],[hx,ya+t,b],RU,5);quad(S,[hx,ya+t-.02,b],[xe+.15,yc+t-.02,b],[xe+.15,yc+p-.02,a],[hx,ya+p-.02,a],0x4a423a,8)}
  for(const z of[z0+.1,z1-.1]){box(N,xe-.16,xe,Y-.2,yc-.05,z-.08,z+.08,WD,8);tube2(N,rng(hx+.04,ya-.14,z,.05,.06).map((p,i)=>p),rng(xe-.08,yc-.10,z,.05,.06),WD,8);const s=z>0?-1:1;tube2(N,rng(xe-.08,yc-.75,z,.05,.05),rng(xe-.08,yc-.06,z+s*.62,.05,.05),WD,8)}box(N,xe-.15,xe-.01,yc-.14,yc-.02,z0,z1,WD,8);
  // bench and planks against the wall, a handcart under the roof
  const bz=z0+1.1;box(N,hx+.12,hx+.5,Y+.40,Y+.47,bz-.75,bz+.75,WD,8);for(const z of[bz-.55,bz+.55])tube2(N,rng(hx+.31,Y-.05,z,.19,.05),rng(hx+.31,Y+.41,z,.11,.05),WD,8);
  plank(N,hx+.75,z1-.55,.11,2.1,-.62,.05,0x7d6a50);plank(N,hx+.85,z1-.85,.11,1.8,-.68,-.12,0x6c5a44);if(!low)plank(N,hx+.7,z1-1.15,.1,2.3,-.58,.1,0x85725a);
  {const n0=N.p.length,cx=hx+1.25,cz=.25,V=0x6f5a40,A1=rng(cx,Y+.55,cz,.38,.62),B1=rng(cx,Y+.98,cz,.52,.78);tube2(S,A1,B1,V,8);tube2(S,[B1[3],B1[2],B1[1],B1[0]].map(p=>[cx+(p[0]-cx)*.93,p[1],cz+(p[2]-cz)*.95]),[A1[3],A1[2],A1[1],A1[0]],0x4b3c2b,8);lid2(S,rng(cx,Y+.6,cz,.38,.62),0x574632,8);for(const s of[-1,1]){const X=cx+s*.34;box(N,X-.03,X+.03,Y+.5,Y+.56,cz-1.0,cz+1.5,V,8);tube2(N,rng(X,Y-.05,cz-.55,.03,.03),rng(X,Y+.5,cz-.5,.03,.03),V,8);
    const wx=cx+s*.58,wr=.44,wy=Y+wr,nn=low?8:12;for(let i=0;i<nn;i++){const a=i/nn*6.283,b=(i+1)/nn*6.283,p=(t,R,x)=>[x,wy+sin(t)*R,cz+.2+cos(t)*R];for(const g of[1,-1]){const x=wx+g*.03;g>0?quad(N,p(b,wr,x),p(a,wr,x),p(a,wr-.08,x),p(b,wr-.08,x),V,8):quad(N,p(a,wr,x),p(b,wr,x),p(b,wr-.08,x),p(a,wr-.08,x),V,8)}quad(N,p(a,wr,wx-.03),p(a,wr,wx+.03),p(b,wr,wx+.03),p(b,wr,wx-.03),IRON,13);if(i%2===0)for(const g of[1,-1]){const d=.022,q1=[wx,wy+sin(a+1.57)*d,cz+.2+cos(a+1.57)*d],q2=[wx,wy-sin(a+1.57)*d,cz+.2-cos(a+1.57)*d],q3=[wx,q2[1]+sin(a)*(wr-.06),q2[2]+cos(a)*(wr-.06)],q4=[wx,q1[1]+sin(a)*(wr-.06),q1[2]+cos(a)*(wr-.06)];g>0?quad(N,q1,q2,q3,q4,V,8):quad(N,q2,q1,q4,q3,V,8)}}}o.dx=N.p.slice(n0)}}
 // stones and grass at the foot of the walls, never higher than a boot
 const rock=(x,z,a,k)=>{const P=[];for(let i=0;i<5;i++){const t=i/5*6.283+k;P.push([x+cos(t)*a*(.8+hash(x+i,z,7)*.4),Y+a*(.15+hash(z,i+x,8)*.25),z+sin(t)*a*(.8+hash(i,z-x,9)*.4)])}const t=[x+a*.1,Y+a*.72,z];for(let i=0;i<5;i++){const u=P[i],v=P[(i+1)%5],d=p=>[p[0],Y-.15,p[2]];tri(N,v,u,t,0x7d7a70,2);quad(N,d(v),d(u),u,v,0x757268,2)}};
 for(let i=0;i<(low?3:6);i++)rock(-hx-.45-hash(i,o.x,60)*.5,(hash(i,o.z,61)-.5)*hz*1.6,.16+hash(i,o.x+o.z,62)*.18,i);
 if(!low)for(let i=0;i<26;i++){const f=i%3,x=f===0?-hx-.25-hash(i,o.x,63)*.5:-hx+w*hash(i,o.x,64),z=f===0?(hash(i,o.z,65)-.5)*hz*2:(f===1?1:-1)*(hz+.15+hash(i,o.z,66)*.25);if(f===1&&(abs(x-mc)<.9||abs(x-bc)<1.9)||f===2&&abs(x-bc)<1)continue;for(let b=0;b<4;b++){const a=b*1.7+i,c=.05,H=.18+hash(i,b,67)*.2,u=[x+cos(a)*.08-sin(a)*c,Y-.05,z+sin(a)*.08+cos(a)*c],v=[x+cos(a)*.08+sin(a)*c,Y-.05,z+sin(a)*.08-cos(a)*c],t=[x+cos(a)*.24,Y+H,z+sin(a)*.24];tri(N,u,v,t,0x5f6b3c,14);tri(N,v,u,t,0x56623a,14)}}}
// ---------- the four walls: what photographs of Carentan from June 1944 show on them ----------
// Pale stone round every window, a small window high in the gable, a zinc pipe from the gutter, brackets for the wires, cut stones up the corners,
// windows walled up long ago, the mark of a roof that is gone, iron anchors at the floors, a plain yard side with a back door and things leaning on it.
// Sides: 0 front, 1 back, 2 and 3 the gables; u runs to the right when you look at the side. Nothing here is more than half a metre deep or solid.
const PALE=[0xc4bba6,0xb9b09c,0xcdc4ae],ZINC=0x7d8180,GLASS=0x3a4148,LIT=0x3a4148,SHUTS=[0x6d7f88,0x7a5a48,0x5f7058,0x9a9484,0x66758a];
let hl=null,hn=-1,hs0=null;const houses=()=>{if(hs0!==A.solids||hn!==A.solids.length){hs0=A.solids;hn=hs0.length;hl=hs0.filter(t=>t.kind==='house')}return hl};
function finish(K,H,lift,only){const{o,q,d,r,low,w,h,dp,fl,st,hx,hz,fh,y0,W,quad,bar,S,N,F,rng,tube2}=K,pr0=prof(),gw={},tr=o.stage===1,room=!!o.room,hall=room&&!!o.room.hall,far=d.far,fine=!low&&!far,top=h/2,pale=pr0.trim?pr0.trim:pr0.rec?mul(q.col,d.brick?.86:1.07):pr0.soft?[0x8f8978,0x878071,0x95907f][floor(r(101)*3)]:PALE[floor(r(101)*3)],shut=pr0.louv?LOUV[floor(r(102)*5)]:SHUTS[floor(r(102)*5)],pr=prof(),plain=r(119)>=pr.sh,wood=WOODS[floor(r(17)*3)];
 const P=(sd,u,y,z)=>sd===0?[u,y,z]:sd===1?[-u,y,-z]:sd===2?[z,y,-u]:[-z,y,u],base=sd=>sd<2?hz:hx,flat=(D,sd,u,y,a,b,z,c,k,uv)=>quad(D,P(sd,u-a,y-b,z),P(sd,u+a,y-b,z),P(sd,u+a,y+b,z),P(sd,u-a,y+b,z),c,k,uv);
 // the houses next door: no windows where a neighbour's wall stands against ours
 const nb=[];{const R=hypot(hx,hz)+1+(o.eu?w/4:0);for(const t of houses())if(t!==o&&t!==o.link&&abs(t.x-o.x)<R+13&&abs(t.z-o.z)<R+13)nb.push(t)}
 const shutIn=(sd,u,y)=>{const p=W(P(sd,u,y,base(sd)+.7));for(const t of nb){const x=p[0]-t.x,z=p[2]-t.z,a=abs(x*t.c-z*t.s),b=abs(x*t.s+z*t.c);if(a<t.hx+.1&&b<t.hz+.1&&p[1]<t.y+(t.h0||t.hy)+max(0,(t.hx>t.hz?1-b/t.hz:1-a/t.hx))*3)return true}return false};
 // a house torn open keeps only what fits under the broken edge
 const tops=o.tops,cut=(sd,u,a,y)=>{if(!tr)return true;const m=tops.length,at=x=>tops[max(0,min(m-1,floor((x/w+.5)*m)))],x=sd===0?u:sd===1?-u:sd===2?hx-.1:-hx+.1;return y<min(at(x-a),at(x+a),at(x))-.1};
 const win=(sd,u,y,a,b,i,o2)=>{o2=o2||{};const z=base(sd),f=fine?F:N,fr=o2.fr===undefined?pale:o2.fr,wd=d.timber&&y>y0+fh;if(!cut(sd,u,a+.15,y+b+.15))return;
  if(o2.open){for(const s of[-1,1])flat(N,sd,u+s*(a+.075),y,.085,b+.1,z+.045,fr,14);flat(N,sd,u,y+b+.09,a+.16,.1,z+.05,fr,14)}
  else{if(!o2.bare)flat(N,sd,u,y,a+.16,b+.16,z+.055,wd?wood:fr,wd?8:14);const h1=hash(o.x*3+i+sd*17,o.z+y*7,31);
   if(tr&&h1<.55){flat(N,sd,u,y,a,b,z+.105,0x25272a,6);if(!far){flat(N,sd,u,y,.035,b,z+.12,0x8d8676,8);flat(N,sd,u+(h1<.3?a*.5:-a*.5),y+b*.3,a*.5,.03,z+.12,0x8d8676,8)}}
   else flat(N,sd,u,y,a,b,z+.13,h1>1-(sd?.05:far?.08:.2)&&!tr?LIT:GLASS,12,[a<.4?2:2,b>.7?4:3])}
  if(pr.arch&&!far&&sd===0&&y<y0+fh&&q.h2<.6){const R=a+.14,y1=y+b+.06,A0=[0,.52,1.05,1.571,2.09,2.62,3.142].map(t=>[u+cos(t)*R,y1+sin(t)*R]);for(let i=0;i<6;i++)bar(N,A0[i+1][0],A0[i+1][1],A0[i][0],A0[i][1],.075,z,.14,sd,fr,14);for(const[i,j,k,l]of[[0,1,5,6],[1,2,4,5],[2,3,3,4]])quad(N,...[i,j,k,l].map(m=>P(sd,A0[m][0],A0[m][1],z+.05)),GLASS,6)}
  if(far)return;bar(f,u-a-.17,y-b-.1,u+a+.17,y-b-.1,.07,z,sd?.15:.22,sd,wd?wood:fr,wd?8:14);if(fine)bar(f,u-a-.13,y+b+.11,u+a+.13,y+b+.11,.09,z,.13,sd,wd?wood:fr,wd?8:14);
  if(o2.shut)for(const s of[-1,1]){const c=u+s*(a*1.5+.08);if(!o2.have)flat(N,sd,c,y,a*.48,b+.03,z+.11,shut,5);if(fine){if(pr.louv)for(let i=-4;i<=4;i++)flat(F,sd,c,y+b*i/4.8,a*.4,b*.035,z+.135,mul(shut,.62),5);else for(const t of[-.62,0,.62])flat(F,sd,c,y+b*t,a*.44,.045,z+.135,0x4a4238,8)}}};
 // a window walled up long ago, for the window tax or for the warmth
 const walled=(sd,u,y,a,b)=>{if(!cut(sd,u,a+.15,y+b+.15))return;const z=base(sd);flat(N,sd,u,y,a+.15,b+.15,z+.035,pale,14);flat(N,sd,u,y,a,b,z+.05,d.brick?0x8f887a:0x8a5a48,d.brick?2:3);if(fine)bar(F,u-a-.16,y-b-.09,u+a+.16,y-b-.09,.065,z,.14,sd,pale,14)};
 const plank=(sd,u,y,a,b,c,f2)=>{if(!cut(sd,u,a+.15,y+b+.15))return;const z=base(sd);flat(N,sd,u,y+.07,a+.17,b+.1,z+.055,pale,14);flat(N,sd,u,y,a,b,z+.11,c,f2||5);if(far||low)return;for(const s of[-.34,0,.34])flat(F,sd,u+a*2*s,y,.014,b*.97,z+.118,0x241d17,8);for(const t of[-.6,.55])bar(F,u-a*.94,y+b*t,u+a*.94,y+b*t,.06,z+.11,.03,sd,0x4a3a2a,8);flat(F,sd,u+a*.74,y-.05,.035,.06,z+.15,IRON,13);bar(F,u-a-.22,y-b+.05,u+a+.22,y-b+.05,.1,z,.34,sd,0x8f897b,14)};
 const kd=d.brick?3:pr.pk,stoneW=!d.brick&&!d.timber,n=max(2,round(w/(st==='market'?4.2:3.1))),town=st!=='plain'&&st!=='barn';
 // ---- front ----
 if(town&&!only){const door=floor(q.h1*n);for(let f=0;f<fl;f++){if(f===0&&st==='market'&&!tr){for(let k=0;k<n;k++){const x=-hx+w*(k+.5)/n,a=w/n*.34;flat(N,0,x,y0+3.9,a+.1,.2,hz+.1,q.col,kd);bar(N,x-a-.22,y0+3.56,x+a+.22,y0+3.56,.2,hz,.2,0,pale,14);if(!far)for(const s of[-1,1])bar(N,x+s*(a+.1),y0+.2,x+s*(a+.1),y0+3.38,.12,hz,.18,0,pale,14)}}
   if(f===0&&st==='market'&&!room&&!tr)for(let k=0;k<n;k++){const x=-hx+w*(k+.5)/n,a=w/n*.34;flat(N,0,x,y0+1.7,a,1.68,hz+.12,0x5a4a38,8);if(fine){for(let i=-3;i<=3;i++)flat(F,0,x+a*i/3.5,y0+1.7,i?.014:.03,1.66,hz+.13,0x1d1712,8);for(const t of[.6,2.7])flat(F,0,x,y0+t,a*.96,.08,hz+.135,0x3f3226,8)}}
   // under the arches: cut stones round each arch, and in the shade behind it the shop wall with a door and a window
   if(f===0&&st==='arcade'&&!tr){const m=q.arches||2,aw=w/m,a=aw*.36,t=min(a*1.25,fh-2.5),V=pr.trim?[[-1,0],[-.9,.44],[-.62,.78],[-.22,.975],[.22,.975],[.62,.78],[.9,.44],[1,0]].map(p=>[p[0],p[1]*a/t]):[[-1,0],[-.72,.6],[0,1],[.72,.6],[1,0]];for(let k=0;k<m;k++){const x=-hx+aw*(k+.5);if(!room){flat(N,0,x,y0+1.3,a,1.0,hz+.11,0x5a5346,14);flat(N,0,x-a*.45,y0+1.25,min(.5,a*.4),.95,hz+.12,0x4a3a2a,8);flat(N,0,x+a*.42,y0+1.5,min(.7,a*.42),.55,hz+.12,0x2a3036,12,[3,3]);if(fine)flat(F,0,x+a*.42,y0+.9,min(.75,a*.46),.05,hz+.13,0x77705f,14)}
     if(far)continue;for(let i=0;i<V.length-1;i++)bar(N,x+V[i][0]*a,y0+2.3+V[i][1]*t,x+V[i+1][0]*a,y0+2.3+V[i+1][1]*t,.11,hz+.05,.12,0,pale,14);for(const e of[-1,1])bar(N,x+e*(a+.02),y0+.2,x+e*(a+.02),y0+2.32,.11,hz+.05,.12,0,pale,14)}}
   if(f===0&&(st==='arcade'||st==='market'))continue;
   if(f===0&&st==='shop'){const m=w>9?2:1,sw=w/m;for(let k=0;k<m;k++){const x0=-hx+sw*(k+.5),x=x0-sw*.14,a=sw*.25,y=y0+1.45,on=hash(o.x*3+k,o.z,31)<.22&&!tr;
      if(!cut(0,x0,sw*.4,y0+3.1))continue;if(!room)flat(N,0,x,y,a,.95,hz+.16,GLASS,12,[max(2,round(sw*.5/.42)),tr?3:4]);if(far)continue;
      const c=q.shop||0x5b4a30;bar(N,x0-sw*.45,y0+3.06,x0+sw*.45,y0+3.06,.07,hz,.3,0,c,5);if(fine){for(const s of[-1,1])bar(F,x0+s*sw*.43,y0+.35,x0+s*sw*.43,y0+2.98,.085,hz+.05,.13,0,c,5);bar(F,x-a,y0+.42,x+a,y0+.42,.06,hz+.1,.14,0,c,5);if(!room){bar(F,x+sw*.41,y0+2.2,x+sw*.41-sw*.17,y0+2.2,.04,hz+.13,.03,0,c,5);flat(F,0,x+sw*.41-sw*.05,y0+1.2,.03,.09,hz+.16,0x8a7440,13)}}}continue}
   const small=fl<2,y=small?y0+1.8:y0+fh*(f+.52),b=small?.7:fh*(f===fl-1&&fl>2?.42:.52)/2;if(small&&pr.tar&&w>10&&n>3&&!room&&!far){plank(0,hx-w/n*(door>=n-2?n-1:1),y0+1.55,1.25,1.28,0x2f2b27,8)}for(let k=0;k<n;k++){const x=-hx+w*(k+.5)/n,a=small?.5:min(1.15,w/n*.42)/2;if(small&&pr.tar&&w>10&&n>3&&!room&&(door>=n-2?k<2:k>n-3))continue;
    if(f===0&&k===door){if(o.eu){plank(0,-w/4,y0+1.28,.52,1.05,[0x5b6a62,0x6a5a44,0x6d4c3a][floor(q.h3*3)]);continue}if(!cut(0,x,.8,y0+2.5)||far)continue;const op=room;for(const s of[-1,1])bar(N,x+s*.71,y0+.25,x+s*.71,y0+2.42,.1,hz,.16,0,pale,14);bar(N,x-.86,y0+2.5,x+.86,y0+2.5,.12,hz,.22,0,pale,14);if(!op){if(fine){for(const t of[.62,1.55])for(const s of[-1,1])bar(F,x+s*.28,y0+t,x+s*.28,y0+t+(t<1?.55:.5),.2,hz+.1,.03,0,q.h3<.5?0x4a4438:0x5c5040,5);flat(F,0,x+.47,y0+1.28,.035,.05,hz+.15,0x8a7440,13)}bar(F,x-.8,y0+.38,x+.8,y0+.38,.1,hz,.42,0,0x8f897b,14)}continue}
    const sh=!plain&&st!=='townhall'&&st!=='hospital'&&hash(q.h2*40,k+f*7,1)<.8;const lo=hall&&f===0?max(y-b,o.room.F0+(A.HALLS&&A.HALLS.sill||1.1)):y-b;win(0,x,(y+b+lo)/2,a,(y+b-lo)/2,k,{open:room&&f<2&&!(hall&&f),shut:sh,have:!far&&!o.eu})}}
  if(!tr&&!far&&fl>1&&!d.timber&&st!=='townhall')bar(N,-hx,top-.36,hx,top-.36,.13,hz,.1,0,pale,14);
  // flat pilasters between the windows and a cornice in three steps
  if(!tr&&pr.rec&&!o.eu){for(const sd of[0,1]){bar(N,-hx,top-.10,hx,top-.10,.09,hz,.34,sd,pale,14);if(!far)bar(N,-hx,top-.26,hx,top-.26,.08,hz,.2,sd,pale,14)}if(!d.brick&&!far)for(let k=0;k<=n;k++){const u=max(-hx+.2,min(hx-.2,-hx+w*k/n));bar(N,u,y0+(st==='shop'?fh:.55),u,top-.45,.19,hz,.055,0,pale,14)}}}
 if(o.eu&&st==='barn'&&!only){plank(0,0,y0+1.75,1.35,1.5,0x5a4836,8);for(const s of[-1,1])win(0,s*w*.32,y0+h*.3,.3,.3,s+4,{shut:false});plank(0,w*.3,y0+h*.74,.5,.6,0x5a4836,8);plank(1,w*.2,y0+1.3,.55,1.02,0x6a5a44,8);win(1,-w*.22,y0+h*.36,.34,.4,7,{shut:false})}
 if(st==='barn'&&!o.eu&&!only&&!tr){const bk=d.brick,tar=!bk&&(q.col>>16)<0x50,hit=(sd,u,y)=>room&&(o.room.holes||[]).some(H=>H.ax===2&&H.s===(sd?-1:1)&&abs((H.a0+H.a1)/2-(sd?-u:u))<1.1+(H.a1-H.a0)/2&&H.y0<y+.5&&H.y1>y-.5),bc=tar?0x8a4f3c:mul(q.col,.72);
  for(const sd of[0,1]){const dw=sd?[]:[0],z=base(sd);if(sd===0){for(const s of[-1,1])flat(N,0,s*(hx+.85)/2,y0+.5,(hx-.85)/2,.22,hz+.03,bc,tar||bk?3:2)}else flat(N,1,0,y0+.5,hx,.22,hz+.03,bc,tar||bk?3:2);
   for(const s of[-1,1]){const u=s*hx*.62,y=y0+h*.46;if(!hit(sd,u,y)&&!shutIn(sd,u,y))win(sd,u,y,.38,.44,s+6+sd*2,{shut:!plain&&!tar&&sd===0})}
   if(sd===0&&w>10&&!hit(0,-hx*.34,y0+h*.46))win(0,-hx*.34,y0+h*.46,.38,.44,3,{shut:!plain&&!tar});
   if(sd===1&&!hit(1,hx*.12,y0+1.2)&&!shutIn(1,hx*.12,y0+1.2))plank(1,hx*.12,y0+1.3,.52,1.02,0x6a5a44,8);
   if(!far&&bk){const g=r(170+sd),u=(g-.5)*w*.5,y=y0+h*(.66+g*.1);if(!hit(sd,u,y)){flat(N,sd,u,y,.9+g*.5,.42,z+.018,mul(q.col,.84),3);flat(N,sd,u+.45,y+.34,.6,.3,z+.02,mul(q.col,.86),3)}}}
  if(!far)bar(N,-1.05,y0+2.86,1.05,y0+2.86,.11,hz,.07,0,tar?0x3a2f25:pale,tar?8:14)}
 // works and sheds: wide iron windows with many small panes, some knocked out
 if(st==='plain'&&o.dw&&!only)for(const sd of[0,1])for(let f=0;f<(w>29?7:h>5.5?2:1);f++)for(const s of w>29?[0]:[-1,1]){const fac=w>29,u=fac?(f-3)*4:s*w*.22,y=fac?h*.1:-h/2+h*(h>5.5?.3+f*.4:.45),a=fac?1.1:w*.1,b=fac?1.3:h*.075,z=base(sd);if(shutIn(sd,u,y))continue;flat(N,sd,u,y,a+.12,b+.12,z+.06,pale,14);if(pr.shot){flat(N,sd,u,y,a,b,z+.1,0x25272a,6);for(let i=0;i<5;i++){const e=hash(o.x+i+f*7,o.z+s+sd*3,185),g=hash(o.z+i,o.x+f+s,186);flat(N,sd,u+(e-.5)*a*1.7,y+(g-.5)*b*1.7,a*.14,b*.15,z+.108,GLASS,12,[1,1])}for(let i=1;i<4;i++)flat(N,sd,u-a+a*i/2,y,.03,b,z+.112,0x3a3430,13);for(const t of[-.34,.34])flat(N,sd,u,y+b*t,a,.03,z+.112,0x3a3430,13)}else flat(N,sd,u,y,a,b,z+.1,GLASS,12,[max(2,round(a*3.2)),max(2,round(b*3.4))]);if(!far){bar(N,u-a-.18,y-b-.1,u+a+.18,y-b-.1,.07,z,.18,sd,pale,14);for(let i=0;i<2;i++)if(r(150+i+f*3+s+sd*7)<.5)flat(N,sd,u+(r(160+i+f+s)-.5)*a*1.5,y+(i-.5)*b*.9,a*.14,b*.3,z+.108,0x25272a,6)}}
 // ---- the yard side: fewer windows than the street, a back door ----
 if(town&&!only){const bn=max(1,n-1),bh=fh*.21;let gap=-1;for(let f=room&&!hall?2:0;f<fl;f++)for(let k=0;k<bn;k++){const x=-hx+w*(k+.5)/bn,y=y0+fh*(f+.5);if(hash(q.h3*60,k+f*5,2)>=.75){if(f===0)gap=k;else if(!d.timber&&hash(o.x+k,o.z+f,33)<.4&&!shutIn(1,-x,y))walled(1,-x,y,.42,bh*.9);continue}if(shutIn(1,-x,y))continue;gw['1_'+f+'_'+(bn-1-k)]=1;win(1,-x,y,.475,bh,k+f*3,{open:hall&&f===0,shut:!plain&&hash(o.z+k,o.x+f,34)<.4})}
  if(room&&!hall){const R=o.room;for(let f=1;f<2;f++)for(let k=0;k<bn;k++)if(hash(q.h3*60,k+f*5,2)<.75)gw['1_1_'+(bn-1-k)]=1;for(const v of R.win)if(v.s<0)win(1,-v.x,(v.ya+v.yb)/2,v.w/2,(v.yb-v.ya)/2,0,{open:1,shut:!plain&&hash(v.x,o.z,35)<.5});for(const v of R.door)if(v.s<0&&cut(1,-v.x,.9,R.F0+v.h)&&!far){for(const s of[-1,1])bar(N,-v.x+s*(v.w/2+.1),y0+.2,-v.x+s*(v.w/2+.1),v.h,.1,hz,.1,1,pale,14);bar(N,-v.x-v.w/2-.2,v.h+.1,-v.x+v.w/2+.2,v.h+.1,.1,hz,.14,1,pale,14)}}
  else if(!room){const x=gap>=0?-hx+w*(gap+.5)/bn:bn>1?-hx+w/bn:hx-1;if(!shutIn(1,-x,y0+1.2)){plank(1,-x,y0+1.3,.5,1.02,[0x6a5a44,0x5b6a62,0x6d4c3a][floor(r(103)*3)]);K.bd=-x}}}
 // ---- gables ----
 const HT=H+lift;for(const sd of only?[]:[2,3]){const R=k=>r(k+sd*50),open=!shutIn(sd,0,y0+1.5),openUp=!shutIn(sd,0,top-.8),attic=!tr&&H>1.2&&!shutIn(sd,0,top+1.2),m=max(2,round(dp/2.6)),bay=k=>d.timber?-hz+.2+(dp-.2)*(k+.5)/m:(k-(m-1)/2)*min(2.6,dp*.27);
  if(!open&&!openUp&&!attic)continue;
  // the wall of a house that stood here once: its plaster and the line of its roof
  if(open&&openUp&&!d.timber&&!far&&st!=='townhall'&&!pr.trim&&R(110)<.3){const a=dp*(.27+R(111)*.1),c=(R(112)-.5)*dp*.16,y1=y0+h*(.38+R(113)*.14),y2=min(y1+a*.95,top-.1),z=base(sd)+.022,col=[0x9c8f78,0x8d8a82,0xa08c74,0x84908f][floor(R(114)*4)];if(cut(sd,0,0,y2+.2)){quad(N,P(sd,c-a,y0+.25,z),P(sd,c+a,y0+.25,z),P(sd,c+a,y1,z),P(sd,c-a,y1,z),col,pr.pk);quad(N,P(sd,c-a,y1,z),P(sd,c+a,y1,z),P(sd,c,y2,z),P(sd,c,y2,z),col,pr.pk);for(const s of[-1,1])bar(N,c+s*a*1.03,y1-.06,c,y2+.04,.075,base(sd),.07,sd,0x77716a,14)}}
  // openings, floor by floor
  for(let f=0;f<fl;f++){const y=y0+fh*(f+.52),k=floor(R(120+f)*m),u=bay(k);if(!shutIn(sd,u,y)){const t=R(125+f);
     if(f===0){if(room||hall){if(t<.45)walled(sd,u,y,.42,.62)}else if(t<.3)plank(sd,u,y0+1.3,.52,1.02,0x6a5a44);else if(t<.62)win(sd,u,y,.48,.7,f,{shut:R(129)<.4&&!plain});else if(t<.8)walled(sd,u,y,.42,.62)}
     else if(t<.55&&!(room&&f<2)){gw[sd+'_'+f+'_'+k]=1;win(sd,u,y,.47,min(.68,fh*.25),f,{shut:!plain&&!d.timber&&R(130+f)<.45})}
     else if(t<.85&&!d.timber)walled(sd,u,y,.42,min(.62,fh*.24))}}
  if(attic){const lim=v=>hz*(1-v/HT)-.75,v=st==='barn'?.95:min(1.15,HT*.33),u=d.timber?(R(140)<.5?-.85:.85):(R(140)-.5)*max(0,lim(v+.6))*1.1;
   if(st==='barn'||R(141)<.16)plank(sd,u*.4,top+v,.5,.72,0x5a4836,8);else if(R(141)<.9)win(sd,u,top+v,.34,.46,9,{shut:false})}
  if(far)continue;
  // iron anchors that tie the floor beams to the wall
  if(fine&&!d.timber&&openUp&&pr.anch)for(let f=1;f<fl;f++)for(const s of[-1,1]){const u=s*dp*.33,y=y0+fh*f+.05;if(shutIn(sd,u,y)||!cut(sd,u,.3,y+.5))continue;bar(F,u,y-.26,u,y+.26,.024,base(sd),.04,sd,0x40362e,13);for(const t of[-1,1])bar(F,u,y+t*.26,u+t*.12,y+t*.19,.02,base(sd),.04,sd,0x40362e,13)}
  if(open)foot(sd,-hz,hz)}
 // the foot of the wall: a band of harder, darker render against the splashing rain
 function foot(sd,a,b){if(far||stoneW&&q.h1<.3)return;if(!cut(sd,0,0,y0+1.1))return;flat(N,sd,(a+b)/2,y0+.55,(b-a)/2+(sd>1?.03:0),.42+r(104)*.12,base(sd)+.03,pr.tar?0x24211f:[0x7f786a,0x8a8272,0x6f6b62][floor(r(105)*3)],14)}
 if(far||only)return gw;
 if(town&&!room&&st!=='arcade'&&st!=='market')foot(1,-hx,hx);if(d.brick&&pr.soft&&!room&&!tr&&town&&st!=='shop'&&st!=='arcade'&&st!=='market')foot(0,-hx,hx);
 // cut stones up the corners, on every side that can be seen
 if(stoneW&&town&&pr.quoin){const c=STONES[floor(r(18)*3)],m=floor((h-.4)/.52);for(const sd of low?[0]:[0,1,2,3])for(const s of[1,-1]){const e=sd<2?hx:hz;if(shutIn(sd,s*(e-.2),0))continue;for(let k=0;k<m;k+=low?2:1){const l=(k&1)!==(sd>1?1:0)?.34:.56,y=y0+.46+k*.52;if(!cut(sd,s*(e-.3),0,y+.3))break;if(sd===0&&!low)bar(F,s*(e-l/2+.02)-l/2,y,s*(e-l/2+.02)+l/2,y,.225,base(sd),.055,sd,c,14);else flat(F,sd,s*(e-l/2+.03),y,l/2,.225,base(sd)+.05,c,14)}}}
 // rain pipes: down the street side at one end, down the yard side at the other, with the bend under the gutter
 const pipe=(sd,u,y1)=>{if(!cut(sd,u,.1,y1)&&tr)return;const z=base(sd)+.02;bar(N,u,y0+.2,u,y1,.05,z,.1,sd,ZINC,13);if(!tr){const a=.05,A1=[P(sd,u-a,y1,z+.1),P(sd,u+a,y1,z+.1),P(sd,u+a,y1,z),P(sd,u-a,y1,z)],g=min(.3,dp*.04+.2),B1=[P(sd,u-a,top+.1,z+g+.1),P(sd,u+a,top+.1,z+g+.1),P(sd,u+a,top+.1,z+g),P(sd,u-a,top+.1,z+g)];tube2(N,A1,B1,ZINC,13)}if(fine)for(const t of[.25,.5,.75])flat(F,sd,u,y0+h*t,.085,.03,z+.11,IRON,13)};
 const ps=r(106)<.5?-1:1;if(town){if(!shutIn(0,ps*(hx-.16),0))pipe(0,ps*(hx-.16),top-.45);if(!shutIn(1,ps*(hx-.3),0))pipe(1,ps*(hx-.3),top-.45)}
 if(!fine)return gw;
 // the bracket that carries the wires along the street, with its china insulators
 if(town&&!tr&&r(107)<.3){const s=-ps,u=s*(hx-.75),y=top-.95,z=hz;if(!d.timber){for(const t of[0,.42]){bar(F,u-.03,y+t,u+.03,y+t,.03,z,.62,0,IRON,13)}bar(F,u,y-.1,u,y+.55,.03,z+.5,.05,0,IRON,13);for(const t of[.04,.46])for(const e of[.28,.56]){const c=(y1,a)=>[[u-a,y1,z+e+a],[u+a,y1,z+e+a],[u+a,y1,z+e-a],[u-a,y1,z+e-a]];tube2(F,c(y+t,.05),c(y+t+.13,.035),0xcfcabb,14)}}}
 // the blue plate with the street's name, too small to read, and the stone that keeps cartwheels off the corner
 if(town&&pr.plate&&r(108)<.3&&!shutIn(2,hz-.6,y0+2.6)&&!tr){flat(F,2,-hz+.75,y0+2.75,.33,.17,hx+.05,0xc8c6ba,14);flat(F,2,-hz+.75,y0+2.75,.30,.14,hx+.06,0x2f4468,14)}
 if(town&&r(109)<.35){const s=ps,c=[s*(hx+.02),hz+.02],g=(y,a)=>Array.from({length:6},(_,i)=>{const t=-i/6*6.283;return[c[0]+cos(t)*a,y,c[1]+sin(t)*a]});tube2(F,g(y0+.1,.25),g(y0+.85,.2),0x8f897b,14);tube2(F,g(y0+.85,.2),g(y0+.98,.02),0x8f897b,14)}
 // ivy: leaves in a climbing fan, thick at the foot and thin at the top
 if(r(112)<pr.ivy&&!tr&&!d.timber){const sd=r(113)<.5?1:r(113)<.75?2:3,e=sd<2?hx:hz,u0=(r(114)<.5?-1:1)*(e-.8);if(!shutIn(sd,u0,y0+1)&&!shutIn(sd,u0,y0+h*.5)){const Y=h*(.5+r(115)*.4),m=150,GR=[0x3f4f2b,0x4d5d33,0x35452a,0x5a673a];for(let i=0;i<m;i++){const t=Math.pow(hash(i,o.x,70),1.35),sp=(.25+1.35*sin(min(1,t*1.5+.25)*2.2))*(1-t*.55),u=max(-e+.1,min(e-.1,u0+(hash(i,o.z,71)-.5)*2*sp+sin(t*5+r(116)*6)*.35)),y=y0+.2+t*Y,a=.13+hash(i,o.x,72)*.15,g=hash(i,o.z,73)*6.28,z=base(sd)+.06+hash(i,o.x,74)*.16,k=.06;quad(N,P(sd,u+cos(g)*a,y+sin(g)*a,z),P(sd,u+cos(g+1.3)*a*.8,y+sin(g+1.3)*a*.8,z+k),P(sd,u+cos(g+3.1)*a,y+sin(g+3.1)*a,z),P(sd,u+cos(g+4.8)*a*.8,y+sin(g+4.8)*a*.8,z+k),GR[i&3],10)}}}
 // what stands against the yard side: a water butt under the pipe, split logs, a bench, a ladder on its hooks, hutches
 if(town&&!tr){const Y=y0+.3,busy=u=>shutIn(1,u,y0+1)||K.bd!==undefined&&abs(u-K.bd)<1.5||room&&(o.room.door||[]).some(v=>v.s<0&&abs(-v.x-u)<1.6),B=(u0,u1,ya,yb,z0,z1,c,k)=>{const p=(u,y,z)=>P(1,u,y,hz+z),a=[p(u0,ya,z1),p(u1,ya,z1),p(u1,ya,z0),p(u0,ya,z0)],b=[p(u0,yb,z1),p(u1,yb,z1),p(u1,yb,z0),p(u0,yb,z0)];const D=c===0x4b3a28||c===0x6f5b42?S:F;tube2(D,a,b,c,k);quad(D,b[0],b[1],b[2],b[3],c,k)};
  const u1=ps*(hx-.62);if(!busy(u1)&&r(160)<.6){const g=(y,a)=>Array.from({length:8},(_,i)=>{const t=i/8*6.283;return P(1,u1+cos(t)*a,y,hz+.34-sin(t)*a)});for(const[a,b,c,e]of[[0,.3,.25,.3],[.3,.62,.3,.3],[.62,.92,.3,.25]])tube2(S,g(Y+a-.05,c),g(Y+b-.05,e),0x6a5238,8);for(const t of[.2,.68])tube2(F,g(Y+t,.305),g(Y+t+.05,.305),IRON,13);const c=g(Y+.84,.26);for(let i=1;i<7;i+=2)quad(F,c[0],c[i],c[i+1],c[(i+2)%8],0x1d2422,12,[1,1])}
  const s2=r(161),u2=-ps*hx*(.25+r(162)*.35);if(!busy(u2)&&!busy(u2+.9)&&!busy(u2-.9)){if(s2<.3){const L=.9;B(u2-L,u2+L,Y-.1,Y+.98,0,.4,0x4b3a28,8);for(let j=0;j<5;j++)for(let i=0;i<9;i++){const u=u2-L+.1+i*.2+(j&1?.1:0),y=Y+.1+j*.2,a=.095;if(u>u2+L)continue;const p=k=>{const t=k*1.047+i;return P(1,u+cos(t)*a,y+sin(t)*a,hz+.425)};const c=[0xb08f62,0x9a7a50,0xc0a074][(i+j*2)%3];quad(F,p(0),p(1),p(2),p(3),c,8);quad(F,p(0),p(3),p(4),p(5),c,8)}}
   else if(s2<.5){B(u2-.8,u2+.8,Y+.4,Y+.46,.06,.42,0x7d6a50,8);for(const s of[-1,1])B(u2+s*.6-.04,u2+s*.6+.04,Y-.1,Y+.4,.1,.38,0x5f4c36,8)}
   else if(s2<.7){for(const j of[0,1]){B(u2-.85,u2+.85,Y+.25+j*.62,Y+.8+j*.62,0,.46,0x6f5b42,8);for(const s of[-1,0,1]){flat(F,1,u2+s*.55,Y+.53+j*.62,.22,.19,hz+.47,0x2a2826,8);for(const t of[-.11,0,.11])flat(F,1,u2+s*.55+t,Y+.53+j*.62,.008,.19,hz+.475,0x9a9a92,13)}}for(const s of[-1,1])B(u2+s*.78-.04,u2+s*.78+.04,Y-.1,Y+.25,.04,.42,0x5f4c36,8)}
   else if(s2<.85){const y=y0+fh*.97;for(const t of[0,.36])bar(F,u2-1.5,y+t,u2+1.5,y+t,.035,hz+.08,.06,1,0x8a7453,8);for(let i=0;i<10;i++)flat(F,1,u2-1.35+i*.3,y+.18,.02,.16,hz+.12,0x8a7453,8)}}}
 return gw}
// the yard walls: coping stones a hand high, rough end piers, and here and there a picket gate swung back against the wall
function wallDress(o,N,low,K){if(prof().tar)return;const{bar,box,tube2,lid2,rng,r,w,h,hz,hx,y0}=K,t=h/2,n=low?3:5,C=[0x8f897b,0x857f72,0x9a9485];let x=-hx-.04;for(let i=0;i<n;i++){const l=(w+.08)/n*(i===n-1?1:.85+hash(o.x+i,o.z,3)*.3),e=i===n-1?hx+.04:min(hx,x+l),d=.035*(hash(o.x,o.z+i,4)-.5);tube2(N,rng((x+e)/2,t+.02,0,(e-x)/2-.012,hz+.07),rng((x+e)/2+d,t+.17+d,0,(e-x)/2-.04,hz+.02),C[i%3],2);lid2(N,rng((x+e)/2+d,t+.17+d,0,(e-x)/2-.04,hz+.02),C[i%3],2);x=e}
 if(r(5)<.14){const P=0x75644c,z=hz+.05,x0=-hx+.3;for(let i=0;i<7;i++){const X=x0+i*.17;bar(N,X,-t+.38,X,t-.18+(i%2)*.05,.055,z,.03,0,P,8)}for(const y of[-t+.55,t-.42])bar(N,x0-.1,y,x0+1.12,y,.05,z+.03,.03,0,P,8)}}
let gm=null;const glowMat=()=>{if(gm)return gm;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#777');g.addColorStop(.6,'#1c1c1c');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,64,64);return gm=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide})};
// numbers of one house: p places, n directions, c colours, k what it is made of; for the lamps' glow c and u (place in the picture)
const i8=a=>{const n=a.length,r=new Int8Array(n);for(let i=0;i<n;i++)r[i]=round(a[i]*127);return r},u8=a=>{const n=a.length,r=new Uint8Array(n);for(let i=0;i<n;i++)r[i]=a[i]*255+.5;return r};
const pack=D=>D.p.length?D.u.length?{p:new Float32Array(D.p),c:new Float32Array(D.c),u:new Float32Array(D.u)}:{p:new Float32Array(D.p),n:i8(D.n),c:u8(D.c),k:new Float32Array(D.k)}:null;
// puts the houses of a tile behind each other; afterwards each house points into the tile's own numbers, so nothing is stored twice
const mesh=(t,L,i,m)=>{let n=0;for(const q of L)if(q[i])n+=q[i].p.length/3;if(!n)return null;const g=new T.BufferGeometry(),glow=i===3,at=(name,key,Arr,size,nrm)=>{const a=new Arr(n*size);let o=0;for(const q of L)if(q[i]){const v=q[i][key];a.set(v,o);q[i][key]=a.subarray(o,o+v.length);o+=v.length}g.setAttribute(name,new T.BufferAttribute(a,size,nrm))};
 at('position','p',Float32Array,3);if(glow){at('color','c',Float32Array,3);at('uv','u',Float32Array,2)}else{at('color','c',Uint8Array,3,true);at('normal','n',Int8Array,3,true);at('aK','k',Float32Array,3)}
 const q=new T.Mesh(g,m);q.raycast=()=>{};q.userData.dress=1;q.renderOrder=-3+(i===0?1:0);t.mesh.add(q);t.dress.push(q);return q};
function strip(t){if(!t.dress)return;for(const q of t.dress){if(q.parent)q.parent.remove(q);q.geometry.dispose()}t.dress=null}
function make(t){strip(t);t.dress=[];if(!t.mesh)return;const low=false,L=[];t.at=[0,0];
 for(const o of t.list){if(!o.geo)continue;if(o.eu&&o.link){const s=whole(o);if((o.pk===undefined?true:o.pk)!==s){o.pk=s;if((o.link.pk===undefined?true:o.link.pk)!==s)A._w.dirty(o.link)}}if(o.eub&&whole(o)){o.dc=null;o.dq=null;continue}const wh=whole(o),tn=!wh&&torn(o);if(!wh&&!tn&&!(stoneWall(o)&&(o.hwl=o.hwl||{wall:1,w:o.hx*2,h:o.hy*2,d:o.hz*2,fl:1,st:'plain',h1:0,h2:0,h3:0,col:0x9a9282}))){o.dc=null;continue}
  const key=(wh?1:tn?2:3)+(low?'l':'')+(o.room?'r':'')+(o.tops?o.tops.join():'');if(!o.dc||o.dc.key!==key){const S=sink(),N=sink(),G=sink(),F=sink();o.dx=null;build(o,S,N,G,low,F);solidify(o,S.p,o.dx);o.dc=[pack(S),pack(N),pack(F),pack(G)];o.dc.key=key}
  L.push(o.dc);t.at[0]+=o.x;t.at[1]+=o.z}
 const n=L.length;if(!n)return;t.at[0]/=n;t.at[1]/=n;const m=A.mat(0xffffff,{vc:1});let b=mesh(t,L,0,m);if(b)b.castShadow=b.receiveShadow=A.shadows;
 b=mesh(t,L,1,m);if(b){b.receiveShadow=A.shadows;b.userData.near=1}b=mesh(t,L,2,m);if(b){b.receiveShadow=A.shadows;b.userData.near=2}b=mesh(t,L,3,glowMat());if(b){b.renderOrder=3;b.userData.near=1}}
// what a round meets on a dressed house: its own triangles, with a box round them so that shots along the street skip them
function solidify(o,a,b){const p=b?a.concat(b):a,n=p.length/9,V=new Float32Array(n*9),B=[1e9,1e9,1e9,-1e9,-1e9,-1e9];let R=0;
 for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){const v=p[i+k];if(v<B[k])B[k]=v;if(v>B[k+3])B[k+3]=v}
 for(let i=0;i<n;i++){const j=i*9;for(let k=0;k<3;k++){V[j+k]=p[j+k];V[j+3+k]=p[j+3+k]-p[j+k];V[j+6+k]=p[j+6+k]-p[j+k]}}
 if(!n){o.dq=null;return}for(const x of[B[0],B[3]])for(const z of[B[2],B[5]])R=max(R,hypot(x-o.x,z-o.z));o.dq={V,B,n};if(A.reach)A.reach(o,R)}
const rb0=A.rayBox;A.rayBox=function(px,py,pz,dx,dy,dz,o,maxT,nOut){const t=rb0(px,py,pz,dx,dy,dz,o,maxT,nOut),q=o.dq;if(!q||L.mode!==2&&!mp()||!whole(o)&&!stoneWall(o))return t;
 let best=t>=0?t:maxT,t0=0,t1=best;const B=q.B;
 for(let k=0;k<3;k++){const p=k===0?px:k===1?py:pz,d=k===0?dx:k===1?dy:dz;if(abs(d)<1e-9){if(p<B[k]||p>B[k+3])return t;continue}let a=(B[k]-p)/d,b=(B[k+3]-p)/d;if(a>b){const c=a;a=b;b=c}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)return t}
 const V=q.V;let hit=-1;for(let i=0,e=q.n*9;i<e;i+=9){const ax=V[i+3],ay=V[i+4],az=V[i+5],bx=V[i+6],by=V[i+7],bz=V[i+8],hx=dy*bz-dz*by,hy=dz*bx-dx*bz,hz=dx*by-dy*bx,D=ax*hx+ay*hy+az*hz;if(D<1e-9)continue; // from the front only: what is inside gets out
  const sx=px-V[i],sy=py-V[i+1],sz=pz-V[i+2],u=sx*hx+sy*hy+sz*hz;if(u<0||u>D)continue;const qx=sy*az-sz*ay,qy=sz*ax-sx*az,qz=sx*ay-sy*ax,v=dx*qx+dy*qy+dz*qz;if(v<0||u+v>D)continue;const w=(bx*qx+by*qy+bz*qz)/D;if(w>=0&&w<best){best=w;hit=i}}
 if(hit<0)return t;
 if(nOut){const a=hit,X=V[a+4]*V[a+8]-V[a+5]*V[a+7],Y=V[a+5]*V[a+6]-V[a+3]*V[a+8],Z=V[a+3]*V[a+7]-V[a+4]*V[a+6],l=hypot(X,Y,Z)||1;nOut.set((X*o.c-Z*o.s)/l,Y/l,(X*o.s+Z*o.c)/l)}return best};
const mp=()=>!!(A.NET&&A.NET.mode);A.dressOf=o=>o.dq&&(L.mode===2||mp())&&(whole(o)||stoneWall(o))?o.dq:null; // for the player's eye (hitshape.js)
L.tile=function(t){all.add(t);if(!t.mesh){strip(t);return}if(L.mode===2||mp())make(t);else strip(t);if(L.mode!==2&&t.dress)for(const q of t.dress)q.visible=false};
L.dressUp=function(){const on=L.mode===2;for(const t of all){if(!t.mesh||!t.mesh.parent){strip(t);if(t.mesh&&t.mesh.parent===null)all.delete(t);continue}if((on||mp())&&!t.dress)make(t);if(t.dress)for(const q of t.dress)q.visible=on}};
// far tiles keep roofs and chimneys, the small woodwork waits until you are nearer
L.cull=function(cam){if(L.mode!==2)return;const far=A.Q&&A.Q.mid||330,close=A.Q&&A.Q.near||105;for(const t of all)if(t.dress&&t.dress.length>1){if(!t.box||t.boxOf!==t.dress[0]){t.box=new T.Box3();t.boxOf=t.dress[0];for(const q of t.dress)t.box.expandByObject(q)}const X=cam.matrixWorld.elements[12],Z=cam.matrixWorld.elements[14],b=t.box,v=hypot(max(0,b.min.x-X,X-b.max.x),max(0,b.min.z-Z,Z-b.max.z))/((cam.zoom>1?cam.zoom:1)*max(1,50/cam.fov));for(const q of t.dress)if(q.userData.near)q.visible=v<(q.userData.near===2?close:far)}};
L.dressCount=()=>{let n=0,v=0;for(const t of all)if(t.dress)for(const q of t.dress){n++;v+=q.geometry.attributes.position.count/3}return[n,v]};
})(window.AH);
