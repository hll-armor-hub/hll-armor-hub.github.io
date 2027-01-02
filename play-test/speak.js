// The robot voice of the text chat (Kevin, 2027-01-02: "I really want the text to speech to sound like that horror game that went viral"). All our own code: a small formant
// synthesizer after D. Klatt, "Software for a cascade/parallel formant synthesizer" (1980). No recordings, no service, nothing of another game in it.
// Pronunciation (say-data.js) comes from the CMU Pronouncing Dictionary. SPEAK.job(text, voice) works in small steps, so that no picture is late.
(function(A){'use strict';
const S=A.SPEAK={};const{sin,cos,exp,PI,max,min,abs,floor,round,pow}=Math;
// ---------- voices. f0 pitch, form how long the throat is (1 = a man), flat 0..1 how little the pitch moves, rate, breath, buzz 0..1 hard edge, sr sound quality ----------
S.VOICES={
 robot:{name:'Robot',f0:112,form:1,flat:.55,rate:1,breath:.05,buzz:.55,sr:16000},
 toy:{name:'Small robot',f0:196,form:1.17,flat:.35,rate:1.06,breath:.08,buzz:.45,sr:16000},
 tin:{name:'Old computer',f0:98,form:.97,flat:1,rate:.94,breath:0,buzz:1,sr:11025,step:20}};
// ---------- sounds: F1 F2 F3, length in ms, then where a gliding sound ends ----------
const VO={IY:[300,2150,2950,150],IH:[400,1850,2560,105],EY:[480,1800,2520,165,330,2100,2650],EH:[550,1720,2490,120],AE:[670,1640,2430,165],AA:[720,1160,2540,165],AO:[610,930,2560,165],AH:[600,1290,2550,112],AX:[520,1320,2450,62],OW:[540,1080,2350,170,430,840,2300],UH:[450,1120,2340,110],UW:[330,1150,2230,150,310,900,2200],ER:[480,1280,1600,165],AY:[690,1220,2550,190,390,1980,2550],AW:[690,1280,2500,195,430,900,2350],OY:[550,900,2420,210,360,1900,2480]};
// kind: g glide, n nose, f hiss, v voiced hiss, s stop, z voiced stop, h breath. fr: noise [centre, width, level]..., loc = where the vowels beside it start from
const CO={W:['g',300,640,2200,70],Y:['g',270,2150,2950,65],R:['g',330,1080,1450,75],L:['g',340,1080,2750,70],M:['n',300,1000,2200,75],N:['n',300,1650,2600,70],NG:['n',300,2150,2800,85],HH:['h',0,0,0,60],
 F:['f',340,1050,2100,95,[[1400,2500,.05],[4800,4000,.10]]],V:['v',260,1050,2100,62,[[1400,2500,.03],[4800,4000,.06]]],TH:['f',330,1300,2540,90,[[1600,2400,.04],[5600,2600,.10]]],DH:['v',280,1300,2540,48,[[5400,3000,.035]]],
 S:['f',320,1500,2560,110,[[4900,900,.27],[6300,1600,.28]]],Z:['v',260,1500,2560,80,[[4900,900,.15],[6300,1600,.15]]],SH:['f',310,1850,2650,110,[[2600,420,.38],[3700,900,.32]]],ZH:['v',260,1850,2650,75,[[2600,420,.20],[3700,900,.16]]],
 P:['s',350,1000,2150,82,[[900,1500,.20]]],T:['s',350,1750,2650,78,[[4200,1400,.50],[5800,1800,.42]]],K:['s',320,1950,2600,86,[[1900,500,.50],[3600,1400,.18]]],CH:['s',320,1850,2650,125,[[2700,500,.42],[3800,1000,.34]]],
 B:['z',240,1000,2150,68,[[900,1400,.13]]],D:['z',240,1700,2650,60,[[3900,1600,.24]]],G:['z',240,1950,2500,68,[[1900,500,.28]]],JH:['z',250,1850,2650,92,[[2700,500,.26],[3800,1000,.20]]]};
const HS=.2,base=q=>q.replace(/[01]$/,'');
// ---------- writing to sounds ----------
let D=null;function data(){if(D)return D;const q=window.SAYD;if(!q)return null;const ch={},R=new Map(),X=new Map();q.ph.split(' ').forEach((p,i)=>{ch[q.ch[i]]=p});for(const[s,m]of[[q.r,R],[q.x,X]])for(const e of s.split(' ')){const i=e.indexOf('=');m.set(e.slice(0,i),e.slice(i+1))}return D={ch,R,X}}
const CT=[[4,4],[3,4],[2,4],[3,3],[3,2],[3,1],[2,3],[1,3],[2,2],[0,2],[2,1],[1,2],[1,1],[1,0],[0,1],[0,0]];
const un=s=>Array.from(s,c=>D.ch[c]);
function rules(w){const x='____'+w+'____';let o='';for(let i=4;i<w.length+4;i++)for(const[a,b]of CT){const r=D.R.get(x.slice(i-a,i)+x[i].toUpperCase()+x.slice(i+1,i+1+b));if(r!==undefined){o+=r;break}}return un(o)}
const AB={a:'EY1',b:'B IY1',c:'S IY1',d:'D IY1',e:'IY1',f:'EH1 F',g:'JH IY1',h:'EY1 CH',i:'AY1',j:'JH EY1',k:'K EY1',l:'EH1 L',m:'EH1 M',n:'EH1 N',o:'OW1',p:'P IY1',q:'K Y UW1',r:'AA1 R',s:'EH1 S',t:'T IY1',u:'Y UW1',v:'V IY1',w:'D AH1 B AH0 L Y UW0',x:'EH1 K S',y:'W AY1',z:'Z IY1'};
const OWN={a:'AH0',the:'DH AH0',lol:'L AO1 L',panzer:'P AE1 N Z ER0',garand:'G ER0 AE1 N D',respawn:'R IY0 S P AO1 N',flak:'F L AE1 K',bazooka:'B AH0 Z UW1 K AH0',kevin:'K EH1 V AH0 N',noob:'N UW1 B',kar:'K AA1 R'};
const SAY={u:'you',ur:'your',r:'are',y:'why',omw:'on my way',brb:'be right back',idk:"i don't know",ty:'thank you',thx:'thanks',np:'no problem',pls:'please',plz:'please',rn:'right now',gj:'good job',nvm:'never mind',afk:'a f k',btw:'by the way',cuz:'because',im:"i'm",dont:"don't",cant:"can't",wont:"won't",didnt:"didn't",ok:'okay',k:'okay',mg:'m g',vs:'versus',mr:'mister',lmao:'l m a o',bc:'because',tmrw:'tomorrow',ill:"i'll",ive:"i've",thats:"that's",whats:"what's",theres:"there's",lets:"let's",gonna:'gonna',hq:'h q',wtf:'what the fuck',omfg:'oh my fucking god',omg:'oh my god',stfu:'shut the fuck up',ffs:"for fuck's sake"};
const N1='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),N10='  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const num=n=>n<20?N1[n]:n<100?N10[floor(n/10)]+(n%10?' '+N1[n%10]:''):n<1000?N1[floor(n/100)]+' hundred'+(n%100?' '+num(n%100):''):n<1e6?num(floor(n/1000))+' thousand'+(n%1000?' '+num(n%1000):''):String(n).split('').map(c=>N1[+c]).join(' ');
function word(w){const d=data();if(OWN[w])return OWN[w].split(' ');const x=d.X.get(w);if(x!==undefined)return un(x);const q=w.replace(/'/g,'');if(q.length===1)return AB[q]?AB[q].split(' '):[];
 if(q.length<5&&!/[aeiouy]/.test(q))return q.split('').flatMap(c=>AB[c]?AB[c].split(' '):[]);
 let m; // 's, plurals and the like of a word it knows
 if((m=/^(.{2,})'(s|d|ll|re|ve|m)$/.exec(w)))return end(word(m[1]),m[2]);
 if((m=/^(.{3,}[^s])s$/.exec(q))&&(d.X.has(m[1])||OWN[m[1]]))return end(word(m[1]),'s');
 return rules(q)}
function end(p,e){const l=p[p.length-1]||'',b=base(l);if(e==='s')return p.concat(/^(S|Z|SH|ZH|CH|JH)$/.test(b)?['AH0','Z']:/^(P|T|K|F|TH)$/.test(b)?['S']:['Z']);return p.concat(e==='d'?['D']:e==='ll'?['AH0','L']:e==='re'?['ER0']:e==='ve'?['V']:['M'])}
// text -> list of words with their sounds; {gap} = a pause in ms, ask = a question ends here
S.sounds=text=>{if(!data())return[];const o=[];let t=' '+text.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[\u2018\u2019]/g,"'").toLowerCase()+' ';
 t=t.replace(/(\d),(\d{3})/g,'$1$2').replace(/(\d)\.(\d)/g,'$1 point $2').replace(/\*{2,}/g,' ~ ').replace(/&/g,' and ').replace(/%/g,' percent ').replace(/\+/g,' plus ').replace(/@/g,' at ').replace(/(\d+)/g,(m,a)=>' '+num(a.length>9?+a.slice(0,9):+a)+' ');
 for(const m of t.matchAll(/[a-z']+|[.,!?;:~]+/g)){const w=m[0];if(w[0]==='~'){o.push({beep:1});continue}if(/^[.,!?;:]/.test(w)){const l=o[o.length-1];if(l&&!l.gap)o.push({gap:/[.!?]/.test(w)?230:130,ask:w.includes('?'),bang:w.includes('!')});continue}
  const q=w.replace(/^'+|'+$/g,'').replace(/(.)\1{2,}/g,'$1$1');if(!q)continue;for(const z of(SAY[q]||q).split(' ')){const p=word(z);if(p.length)o.push({w:z,p})}}return o};
const WEAK=new Set('a an the and or but of to in on at for is are was it its he she we you i my your his her our their this that with as be been do does from by if can will would could should have has had them him us me so than'.split(' '));
// ---------- sounds -> a plan: one row every 5 ms ----------
const H=5;
function plan(text,v,shout){const W=S.sounds(text),P=[];let n=0;W.forEach((q,i)=>{if(q.gap){P.push({k:'_',d:i===W.length-1?60:q.gap,ask:q.ask,bang:q.bang});return}if(q.beep){P.push({k:'!',d:260});return}
   const weak=WEAK.has(q.w),vs=q.p.filter(p=>/\d$/.test(p)).length;q.p.forEach((p,j)=>{const b=base(p),st=/1$/.test(p)&&!weak;if(/\d$/.test(p)){const t=VO[p==='AH0'?'AX':b];P.push({k:'V',n:b,t,d:t[3]*(st?1.12:weak?.78:p==='AH0'?1:.84)*(vs>2?.88:1),st,v:1,last:j>=q.p.length-2})}else{const t=CO[b];P.push({k:t[0],n:b,t:t.slice(1,4),d:t[4]*(j===0?1.05:.92),fr:t[5],first:j===0,next:q.p[j+1]})}})});
 if(!P.length)return null;if(P[P.length-1].k!=='_')P.push({k:'_',d:60});
 P.forEach((p,i)=>{const a=P[i+1],b=P[i+2];if(p.k==='V'&&(a&&a.k==='_'||b&&b.k==='_'&&a.k!=='V'))p.d*=1.38;if(p.k==='V'&&a&&'sf'.includes(a.k))p.d*=.86;if(p.k!=='V'&&p.k!=='_'&&a&&a.k!=='V'&&a.k!=='_'&&a.k!=='g')p.d*=.86;
  if(p.k==='s'){const bf=P[i-1]&&P[i-1].n==='S'&&!p.first;p.asp=bf?6:a&&a.k==='V'?(a.st?46:30):a&&a.k==='g'?38:14;p.d+=p.asp;if(!a||a.k==='_')p.d+=20}});
 const R=1/v.rate*(shout?.94:1);for(const p of P){p.n5=max(2,round(p.d*R/H));p.at=n;n+=p.n5}
 // pitch: sinks along the phrase, a push on every stressed vowel, up at a question
 const F=new Float32Array(n*3),f0=new Float32Array(n),av=new Float32Array(n),ah=new Float32Array(n),nz=new Float32Array(n),fl=new Float32Array(n),fi=new Int16Array(n).fill(-1),bw=new Float32Array(n).fill(1);
 let a=0;while(a<P.length){let b=a;while(b<P.length-1&&P[b].k!=='_')b++;const s=P[a].at,e=P[b].at+P[b].n5,ask=P[b].ask,mv=1-v.flat;let vl=-1;for(let i=a;i<=b;i++)if(P[i].v)vl=i;
  for(let i=s;i<e;i++){const x=(i-s)/max(1,e-s);f0[i]=1+mv*(ask?.02:.10-.24*x)}
  for(let i=a;i<=b;i++){const p=P[i];if(p.v&&p.st)for(let j=-6;j<p.n5+6;j++){const k=p.at+j;if(k>=s&&k<e)f0[k]+=mv*.17*sin(PI*(j+6)/(p.n5+12))}
   if(i===vl)for(let j=0;j<p.n5;j++)f0[p.at+j]+=ask?(.12+.3*mv)*j/p.n5:-.1*mv*j/p.n5}
  a=b+1}
 // throat shapes: hold, then glide across each border
 const tg=i=>{const p=P[i];if(!p||p.k==='_'||p.k==='h'||p.k==='!')return null;return p.t};
 P.forEach((p,i)=>{let s=tg(i),e=s;if(s&&p.k==='V'&&s.length>4)e=s.slice(4);if(!s){const r=tg(i+1),l=tg(i-1);if(p.k==='h'){s=e=r||l||[500,1500,2500]}else{s=l?(P[i-1].k==='V'&&l.length>4?l.slice(4):l):r||[500,1500,2500];e=r||s}}p.s=s;p.e=e;
  for(let j=0;j<p.n5;j++){const x=j/max(1,p.n5-1),g=x<.25?0:x>.85?1:(x-.25)/.6;for(let c=0;c<3;c++)F[(p.at+j)*3+c]=s[c]+(e[c]-s[c])*g}});
 const ob=p=>p&&'fvsz'.includes(p.k);
 for(let i=1;i<P.length;i++){const p=P[i-1],q=P[i],hv=x=>x.k==='V',tp=min(p.n5*.5,hv(p)?(ob(q)||q.k==='n'?9:11):p.k==='g'?6:2),tq=min(q.n5*.5,hv(q)?(ob(p)||p.k==='n'?9:12):q.k==='g'?6:2);if(p.k==='_'&&q.k!=='V')continue;
  for(let c=0;c<3;c++){const x=p.e[c],y=q.s[c];let m;if(hv(p)&&ob(q)||hv(p)&&q.k==='n')m=c===0?y*.75+x*.25:y*.55+x*.45;else if(hv(q)&&(ob(p)||p.k==='n'))m=c===0?x*.75+y*.25:x*.55+y*.45;else m=(x+y)/2;
   const n1=floor(tp),n2=floor(tq);for(let j=1;j<=n1;j++){const k=(q.at-j)*3+c,w=1-j/(n1+1);F[k]+=(m-F[k])*w}for(let j=0;j<n2;j++){const k=(q.at+j)*3+c,w=1-(j+1)/(n2+1);F[k]+=(m-F[k])*w}}}
 // loudness of voice, breath and hiss
 P.forEach((p,i)=>{const nx=P[i+1],pv=P[i-1];for(let j=0;j<p.n5;j++){const k=p.at+j,l=p.n5-1-j;let V=0,Hh=0,N=0;
   if(p.k==='V'){V=p.st?1:.8;if(nx&&nx.k==='_')V*=min(1,(l+2)/9)}else if(p.k==='g')V=.62;else if(p.k==='n'){V=.5;nz[k]=1}else if(p.k==='h'){Hh=.5;V=pv&&pv.k!=='_'?.12:0}
   else if(p.k==='f')N=min(1,(j+1)/5,(l+2)/4);else if(p.k==='v'){V=.36;N=min(1,(j+1)/3,(l+1)/3)}
   else if(p.k==='s'||p.k==='z'){const af='CH JH'.includes(p.n),as=p.k==='s'?round(p.asp/H):0,bu=af?round(p.n5*.52):p.k==='s'?3:2,t0=max(1,p.n5-as*(af?0:1)-bu);if(j<t0)V=p.k==='z'?.16:0;else if(j<t0+bu){N=af?min(1,(l+2)/4):1;if(p.k==='z')V=.3}else{Hh=.42;N=.12}}
   av[k]=V;ah[k]=Hh;fl[k]=N;fi[k]=i;if(p.k==='!')fi[k]=-2}});
 return{P,n,F,f0,av,ah,nz,fl,fi}}
// ---------- the plan -> sound ----------
function res(f,b,T){const r=exp(-PI*b*T),c=-r*r,B=2*r*cos(2*PI*f*T);return[1-B-c,B,c]}
function eq(x,sr,k,f,Q,db){const w=2*PI*f/sr,c=cos(w),al=sin(w)/(2*Q),G=pow(10,db/40),q=2*Math.sqrt(G)*al;let b0,b1,b2,a0,a1,a2;
 if(k==='hp'){b0=b2=(1+c)/2;b1=-1-c;a0=1+al;a1=-2*c;a2=1-al}else if(k==='bell'){b0=1+al*G;b1=a1=-2*c;b2=1-al*G;a0=1+al/G;a2=1-al/G}
 else{b0=G*(G+1+(G-1)*c+q);b1=-2*G*(G-1+(G+1)*c);b2=G*(G+1+(G-1)*c-q);a0=G+1-(G-1)*c+q;a1=2*(G-1-(G+1)*c);a2=G+1-(G-1)*c-q}
 b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;let s=0,t=0;for(let i=0;i<x.length;i++){const u=x[i],y=b0*u+s;s=b1*u-a1*y+t;t=b2*u-a2*y;x[i]=y}}
// a job: step(ms) works that long and answers true when it is done; then pcm, rate, env (mouth opening 0..1, 50 a second)
S.job=(text,vo,o)=>{o=o||{};const v=Object.assign({},typeof vo==='string'?S.VOICES[vo]||S.VOICES.robot:vo);if(o.pitch)v.f0*=o.pitch;const sr=v.sr,T=1/sr,p=plan(text,v,o.shout);if(!p)return null;
 const spf=round(sr*H/1000),pcm=new Float32Array(p.n*spf),env=new Float32Array(Math.ceil(p.n/4)+1),J={pcm,rate:sr,env,dur:pcm.length/sr,done:false,words:p.P.length};
 const st=new Float64Array(16),sN=[],fm=v.form,nyq=sr*.47,F4=3350*fm,F5=3950*fm;let i=0,ph=0,per=1,noise=0,tl=0,V=0,Hh=0,N=0,last=0,hp=0,seed=12345,hold=null,bp=0;const open=.62-.14*v.buzz,tilt=.72-.62*v.buzz;
 const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x3fffffff-1};
 const C4=res(min(F4,nyq),260,T),C5=res(min(F5,nyq),320,T),Np=res(270,110,T);
 J.step=ms=>{const t0=performance.now();while(i<p.n){const k=v.step?i-i%round(v.step/H):i,f=p.f0[k]*v.f0*(o.shout?1.14:1),nas=p.nz[i],f1=max(200,p.F[k*3]*fm*(o.shout?1.06:1)),C1=res(f1,nas?110:55+.04*f1,T),C2=res(p.F[k*3+1]*fm,nas?170:85,T),C3=res(min(p.F[k*3+2]*fm,nyq),nas?220:130,T);
   // the nose: a dip beside its own hum
   const z0=nas?res(480,110,T):Np,za=1/z0[0],zb=-z0[1]*za,zc=-z0[2]*za;const q=p.fi[i]>=0?p.P[p.fi[i]]:null,fr=q&&q.fr;if(fr&&fr!==hold){hold=fr;sN.length=0;for(const[fc,w,l]of fr)if(fc*fm**.5<nyq+900)sN.push([res(min(fc*fm**.5,nyq),w,T),l,0,0])}
   let pk=0;const tv=p.av[i],th=p.ah[i],tn=p.fl[i],dv=(tv-V)/spf,dh=(th-Hh)/spf,dn=(tn-N)/spf;
   for(let s=0,w=i*spf;s<spf;s++,w++){V+=dv;Hh+=dh;N+=dn;ph+=f*T;if(ph>=1)ph-=1;let g=0;if(ph<open){const x=ph/open;g=(2*x-3*x*x)}tl+=(g-tl)*(1-tilt);g=tl; // the vocal cords
    const r=rnd();noise=r*.75+noise*.25;let x=g*V+noise*(Hh*.34+V*v.breath*(ph<open?1:.4));
    const y0=za*x+zb*st[0]+zc*st[1];st[1]=st[0];st[0]=x;x=y0; // dip
    let y=Np[0]*x+Np[1]*st[2]+Np[2]*st[3];st[3]=st[2];st[2]=y;
    x=C1[0]*y+C1[1]*st[4]+C1[2]*st[5];st[5]=st[4];st[4]=x;y=C2[0]*x+C2[1]*st[6]+C2[2]*st[7];st[7]=st[6];st[6]=y;x=C3[0]*y+C3[1]*st[8]+C3[2]*st[9];st[9]=st[8];st[8]=x;y=C4[0]*x+C4[1]*st[10]+C4[2]*st[11];st[11]=st[10];st[10]=y;x=C5[0]*y+C5[1]*st[12]+C5[2]*st[13];st[13]=st[12];st[12]=x;
    let h=0;if(N>.001){const u=r*N;for(const q of sN){const c=q[0],z=c[0]*u+c[1]*q[2]+c[2]*q[3];q[3]=q[2];q[2]=z;h+=(z-(q[4]||0))*q[1]*HS;q[4]=z}}
    if(p.fi[i]===-2){bp+=2*PI*880*T;x=(sin(bp)>0?.12:-.12)}
    const out=x*.9+h;const d=out-last;last=out;hp=d+.985*hp;pcm[w]=hp;const a=abs(x);if(a>pk)pk=a}
   const e=floor(i/4);if(q&&(q.v||q.k==='g'||q.k==='h'))env[e]=max(env[e],pk);i++;if(ms&&(i&7)===0&&performance.now()-t0>ms)return false}
  // the sound engineer's numbers (02:42Z): nothing below 140 Hz, the middle where words live up, the hiss down
  for(const[k,f,Q,db]of[['hp',140,.707,0],['bell',2400,.8,5],['shelf',min(4500,sr*.4),.707,v.step?-4:-3]])eq(pcm,sr,k,f,Q,db);
  // even loudness, soft limit
  let m=1e-6,sm=0,c=0;for(let w=0;w<pcm.length;w++){const a=abs(pcm[w]);if(a>m)m=a;if(a>.01){sm+=a*a;c++}}const g=min(.2/Math.sqrt(sm/max(1,c)),3/m);for(let w=0;w<pcm.length;w++){const x=pcm[w]*g;pcm[w]=x/pow(1+pow(abs(x),3),1/3)*.8}
  let em=1e-6;for(const x of env)if(x>em)em=x;for(let w=0;w<env.length;w++)env[w]=min(1,pow(env[w]/em,.6)*1.05);J.done=true;return true};
 return J};
S.all=(t,v,o)=>{const j=S.job(t,v,o);if(j)j.step(0);return j};
})(window.AH=window.AH||{});
