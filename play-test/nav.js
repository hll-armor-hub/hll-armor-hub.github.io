// Finding the way through a real town: a coarse grid of where a tank fits, and the cheapest path over it. Only on maps with real streets (M.real);
// tanks and riflemen ask for the next spot to head for. Houses that crumple still block, so the grid never changes during a match.
(function(A){
const N=310,CS=4;let G=null,comp=null,F=null,from=null,seen=null,stamp=0,left=0,lastT=-1;const near=[];
const ix=v=>A.clamp(Math.floor((v+A.HALF)/CS),0,N-1),wx=i=>-A.HALF+(i+.5)*CS;
function build(M){G=new Uint8Array(N*N);comp=new Uint8Array(N*N);F=new Float32Array(N*N);from=new Int32Array(N*N);seen=new Uint32Array(N*N);stamp=0;
 const near2=(x,z,r)=>{A.solidsNear(x,z,r+1,near);const g=A.H(x,z);for(const o of near)if(o.kind!=='wall'&&A.circleBox(x,z,r,g,o))return true;return false};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=wx(i),z=wx(j);G[j*N+i]=i<2||j<2||i>N-3||j>N-3||near2(x,z,2.1)?0:A.isWater(x,z)?12:near2(x,z,4.2)?4:A.isMarsh(x,z)?6:2} // 0: no way through, else cost
 for(const r of M.roads)for(let k=0;k<r.length-1;k++){const a=r[k],b=r[k+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<=L;s+=3){const c=ix(a[1]+(b[1]-a[1])*s/L)*N+ix(a[0]+(b[0]-a[0])*s/L);if(G[c]===2)G[c]=1;}}
 const q=[ix(M.hq.US[1])*N+ix(M.hq.US[0])];if(!G[q[0]])q[0]=freeCell(q[0],false);comp[q[0]]=1;while(q.length){const c=q.pop();for(const d of[1,-1,N,-N]){const e=c+d;if(G[e]&&!comp[e]){comp[e]=1;q.push(e)}}}}
function freeCell(c,joined){const ci=c%N,cj=(c/N)|0;if(G[c]&&(!joined||comp[c]))return c;for(let r=1;r<24;r++){let b=-1,bd=1e9;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const x=ci+i,y=cj+j;if(x<0||y<0||x>=N||y>=N)continue;const e=y*N+x;if(G[e]&&(!joined||comp[e])){const d=i*i+j*j;if(d<bd){bd=d;b=e}}}if(b>=0)return b}return -1}
function straight(a,b){const x0=a%N,z0=(a/N)|0,dx=b%N-x0,dz=((b/N)|0)-z0,n=Math.ceil(Math.hypot(dx,dz)*2);for(let k=1;k<n;k++){const c=Math.round(z0+dz*k/n)*N+Math.round(x0+dx*k/n);if(!G[c]||G[c]===12&&G[a]!==12)return false}return true}
const H=[],K=[];function push(c,f){let i=H.length;H.push(c);K.push(f);while(i){const p=(i-1)>>1;if(K[p]<=f)break;H[i]=H[p];K[i]=K[p];i=p}H[i]=c;K[i]=f}
function pop(){const r=H[0],c=H.pop(),f=K.pop(),n=H.length;if(n){let i=0;for(;;){let m=2*i+1;if(m>=n)break;if(m+1<n&&K[m+1]<K[m])m++;if(K[m]>=f)break;H[i]=H[m];K[i]=K[m];i=m}H[i]=c;K[i]=f}return r}
const D8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]];
function route(a,b){stamp++;H.length=K.length=0;const bi=b%N,bj=(b/N)|0;seen[a]=stamp;F[a]=0;from[a]=-1;push(a,0);let n=0;
 while(H.length&&n++<60000){const c=pop();if(c===b)break;const ci=c%N,cj=(c/N)|0,f=F[c];for(const [i,j,l] of D8){const e=c+i+j*N;if(!G[e]||i&&j&&(!G[c+i]||!G[c+j*N]))continue;const g=f+l*G[e];if(seen[e]===stamp&&F[e]<=g)continue;seen[e]=stamp;F[e]=g;from[e]=c;const dx=Math.abs(ci+i-bi),dz=Math.abs(cj+j-bj);push(e,g+Math.max(dx,dz)+.41*Math.min(dx,dz))}}
 if(seen[b]!==stamp)return null;const p=[];for(let c=b;c>=0;c=from[c])p.push(c);return p.reverse()}
// next spot for u (tank or man) on the way to g. A goal inside a yard or a house moves to the nearest place that can be reached
function toward(u,g){if(!G)return g;const px=u.pos?u.pos.x:u.x,pz=u.pos?u.pos.z:u.z;let s=u.navP;if(A.time!==lastT){lastT=A.time;left=3}
 if(!s||s.g!==g||s.x!==g[0]||s.z!==g[1]||A.time>s.re){if(!left)return s&&s.g===g?s.w:g;left--;const c0=ix(g[1])*N+ix(g[0]),b=freeCell(c0,true),a=freeCell(ix(pz)*N+ix(px),true);if(b<0||a<0)return g;if(b!==c0){g[0]=wx(b%N);g[1]=wx((b/N)|0)}
  s=u.navP={g,x:g[0],z:g[1],p:route(a,b),i:0,w:g,re:A.time+A.rand(14,22),t:0}}
 if(!s.p)return g;if(A.time<s.t)return s.w;s.t=A.time+0.25;const P=s.p;
 let bi=s.i,bd=1e9;for(let i=s.i;i<Math.min(P.length,s.i+14);i++){const d=Math.hypot(wx(P[i]%N)-px,wx((P[i]/N)|0)-pz);if(d<bd){bd=d;bi=i}}if(bd>26){s.re=0}s.i=bi;
 const me=freeCell(ix(pz)*N+ix(px),false);let k=Math.min(P.length-1,bi+1);for(let i=Math.min(P.length-1,bi+9);i>k;i--)if(straight(me,P[i])){k=i;break}
 return s.w=k>=P.length-1?g:[wx(P[k]%N),wx((P[k]/N)|0)]}
const b0=A.buildMap;A.buildMap=function(){G=null;const M=b0.apply(this,arguments);if(M.real||M.nav)build(M);return M};
A.nav={toward:(u,g)=>G?toward(u,g):g,on:()=>!!G,grid:()=>[G,comp,N],route:(a,b)=>route(ix(a[1])*N+ix(a[0]),ix(b[1])*N+ix(b[0]))};
})(window.AH);
