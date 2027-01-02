// Gear for the detailed tanks, brought over from our Unreal version: every piece was fitted to its tank (build/sherman-hd, gear/fit.py), here it only gets put in place.
// Files: tankhd/gear.js (pieces all tanks share) and tankhd/<tank>.gear.js (places, nets, snow, white sheets, wading stacks). Load after tankhd.js.
(function(A){'use strict';
const S=A.SH2;if(!S)return;const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),i16=s=>new Int16Array(bytes(s).buffer),u16=s=>new Uint16Array(bytes(s).buffer);
const ONE=[1,1,1],PIECE={},SET={},SNOWMAP={foy:1,stalingrad:1,kharkov:1},SAND=/^(ukstone|caunter|ukslate|ukpink|ukgreen|dak)/;let shared;
const js=(src,ok)=>ok()?Promise.resolve():new Promise((r,x)=>{const s=document.createElement('script');s.src=(S.path||'tankhd/')+src;s.onload=()=>{s.remove();r()};s.onerror=x;document.head.appendChild(s)});
S.loadGear=f=>Promise.all([shared||(shared=js('gear.js',()=>window.TGEAR)),js(f+'.gear.js',()=>window.TGEARS&&TGEARS[f])]).then(()=>{SET[f]=TGEARS[f]}).catch(()=>{}); // without them custom.js's own simple gear is used
const piece=k=>{let p=PIECE[k];if(!p&&TGEAR[k])p=PIECE[k]={p:i16(TGEAR[k][0]),c:bytes(TGEAR[k][1])};return p};
// which gear this tank has places for (the customize screen); null until its files are in
const OF={};S.gearOf=key=>{const M=window.TANKHD[key],G=M&&SET[M.f];if(!G)return null;if(!OF[M.f]){const o=OF[M.f]={};for(const i of G.items)o[i[0]==='desert'?'cans':i[0]]=1;if(Object.keys(G.nets||{}).length)o.net=1}return OF[M.f]};
S.gear=function(key,s,winter,K){const M=window.TANKHD[key],G=M&&SET[M.f];if(!G)return null;const db=[new K.DB(),new K.DB(),new K.DB()],r=K.rng(key.length*971+(+s.seed||1)*31),dc=s.deco,sand=SAND.test(s.scheme),snow=winter&&(SNOWMAP[A.mapKey]||!A.mapKey||A.range);
 const has=g=>G.items.some(i=>i[0]===g),want={};for(const k in dc)if(dc[k])want[k]=1;if(want.cans&&sand&&has('desert')){delete want.cans;want.desert=1}if(s.num)want.noLinksT=1;
 const put=(d,P,C,it,tint)=>{const R=it.slice(6);for(let i=0;i<P.length;i++){const j=i%3;if(j)continue;const a=P[i]/5000,b=P[i+1]/5000,c=P[i+2]/5000;d.p.push(R[0]*a+R[1]*b+R[2]*c+it[3],R[3]*a+R[4]*b+R[5]*c+it[4],R[6]*a+R[7]*b+R[8]*c+it[5]);if(C){const t=(i/9|0)*3,y=DYE[it[1]]||ONE;d.c.push(C[t]/255*y[0],C[t+1]/255*y[1],C[t+2]/255*y[2])}else{const q=.85+((i/9|0)%3)*.13;d.c.push(tint[0]*q,tint[1]*q,tint[2]*q)}}};
 const skin=(d,V,I,col,drop)=>{const P=i16(V),T=u16(I);for(let i=0;i<T.length;i+=3){if(drop&&r()<drop)continue;const c=col(i);for(let j=0;j<3;j++){const o=T[i+j]*3;d.p.push(P[o]/5000,P[o+1]/5000,P[o+2]/5000);d.c.push(c[0],c[1],c[2])}}};
 // the star, the cross and the number stay free: nothing hangs over them
 const spot=[];const num=s.num&&M.tm;if(s.mark!=='none'&&M.hm)spot.push([0,M.hm[0],M.hm[1],M.hm[2]+.16]);if(M.tm&&(num||s.mark!=='none'&&!M.hm))spot.push([1,M.tm[0]-M.tu[2],M.tm[1]-M.tu[1],num?.48:M.tm[2]+.16]);
 const over=it=>spot.some(q=>q[0]===it[2]&&Math.abs(it[3])>((q[0]?M.tm:M.hm)[3]-.25)&&Math.hypot(it[5]-q[1],(it[4]-q[2])*(num&&q[0]?.9:1))<q[3]);
 // nothing lies on the commander's hatch or the loader's beside it
 const hh=A.HATCH&&A.HATCH[key],lid=it=>hh&&it[2]===1&&it[4]>M.roof-M.tu[1]-.12&&Math.hypot(Math.abs(it[3])-Math.abs(hh[0]),it[5]-hh[1])<.55;
 // cloth and cans in the army's own shades
 const DYE={Tarp:[.93,.97,.74],TarpDark:[.9,.95,.72],Bedroll:[.95,.95,.8],BedrollGreen:[.95,1.05,.78],Duffel:[.72,.76,.52],CanShelf:[.95,1.12,.9],CanTray:[1.05,1.25,1]};
 const skip={brumm:/^(AmmoBox|Duffel)$/}[M.f]; // nothing to stand on there: sloping walls
 const link=G.link?i16(G.link):null,leaf=winter?K.SNOWLEAF:K.LEAF;
 for(const it of G.items){if(!want[it[0]]||it[0]==='stow'&&it[1]!=='Bucket'&&it[11]<.5/* against a wall with nothing to hold it */||skip&&skip.test(it[1])||it[0]==='links'&&it[2]&&want.noLinksT||it[0]==='foliage'&&dc.net||it[0]!=='foliage'&&over(it)||lid(it))continue;const d=db[it[2]];
  if(it[1]==='TrackLink'){if(link)put(d,link,null,it,K.TRKC)}else if(it[1]==='Foliage')K.branch(d,[it[3],it[4],it[5]],[it[8],it[11],it[14]],r,.55+r()*.3,leaf);else{const q=piece(sand?it[1].replace(/Grey$/,'Sand'):it[1]);if(q)put(d,q.p,q.c,it)}}
 // on snow the net makes way for white bed sheets, as crews did
 const ex=G.ex||{},white=i=>{const q=.66+((i*7)%5)*.022;return[q,q*.985,q*.94]},snowy=i=>{const q=.72+((i*5)%4)*.02;return[q*.97,q*.985,q]};
 if(dc.net&&winter&&ex.ClothTurret)for(const k in ex){if(/^Cloth/.test(k))skin(db[ex[k][0]],ex[k][1],ex[k][2],white)}else if(dc.net)for(const k in G.nets){if(k==='Bow'&&dc.sandbags||dc.links&&k==='Bow')continue;const n=G.nets[k];skin(db[n[0]],n[1],n[2],()=>{const c=K.NETC[r()*K.NETC.length|0],q=.85+r()*.3;return[c[0]*q,c[1]*q,c[2]*q]},.1)}
 /* lying snow is painted on by tankhd.js */
 if((A.mapKey==='omaha'||A.mapKey==='utah')&&!A.range&&ex.WadeIntake)for(const k of['WadeExhaust','WadeIntake','WadeBase'])if(ex[k])skin(db[ex[k][0]],ex[k][1],ex[k][2],i=>{const q=.9+((i/3)%3)*.06;return[.29*q,.295*q,.195*q]});
 return{h:db[0],t:db[1],g:db[2]}};
})(window.AH);
