// 산, 장애물, 돌과 주인의 움직임. 화면과 분리해서 봇으로 시험할 수 있다. (앞으로 갈수록 z 가 줄어든다, s = -z)
(function(X){
const R=.85,L=6000,DT=1/120,G=23;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g};
const center=s=>(42*Math.sin(s/185)+15*Math.sin(s/82+1)-12.6)*smooth(40,260,s)*(1-smooth(L-300,L-20,s));
// 산 아래 작은 호수 (타원). 1 이면 물가
const LAKE={s:L+27,rx:29,rs:24},lakeR=(x,s)=>Math.hypot(x/LAKE.rx,(s-LAKE.s)/LAKE.rs);
const WATER=(()=>{const q=L-4;return -.3*q*q/(q+14)-1.2})();
const height=(x,z)=>{const s=-z,q=clamp(s-4,0,L-4),d=Math.abs(x-center(s)),e=Math.max(0,d-11);let h=-.3*q*q/(q+14)+(Math.sin(s/31)*1.5+Math.sin(s/90)*4)*smooth(60,220,s)*(1-smooth(L-220,L,s));
 h+=Math.min(26,e*e*.05/(1+e*.03))*(1-.75*smooth(L-60,L+20,s))*(.06+.94*smooth(-8,55,s))+(noise(x*.13,z*.13)-.5)*1.1*smooth(4,20,e+4)+(noise(x*.35,z*.35)-.5)*(.1+.3*smooth(0,6,e));
 if(s<-9)h-=Math.min(60,(-s-9)*(-s-9)*.03);if(s>L-30){const r=lakeR(x,s);h-=smooth(1.16,.55,r)*6.5;if(s>L+62)h+=Math.min(45,(s-L-62)*(s-L-62)*.012)}return h};
const normal=(x,z)=>{const e=.35,a=height(x-e,z)-height(x+e,z),c=height(x,z-e)-height(x,z+e),l=Math.hypot(a,2*e,c);return[a/l,2*e/l,c/l]};
/* 장애물 : 줄마다 지나갈 틈을 꼭 남긴다 */
let seed=5;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const things=[];const put=(type,s,d,r,o={})=>{const x=center(s)+d,z=-s;things.push({type,s,x,z,y:height(x,z),r,rot:rnd()*6.28,k:.85+rnd()*.4,...o})};
for(let s=110;s<L-90;s+=clamp(34+s*.03,34,62)-s/L*12+rnd()*10){const q=rnd();
 if(q<.13)put('ramp',s,(rnd()-.5)*11,2.3,{rot:0});
 else if(q<.25)put('boost',s,(rnd()-.5)*12,2.2,{rot:0});
 else if(q<.34)put('mud',s,(rnd()-.5)*12,3.4);
 else if(q<.47){const side=rnd()<.5?-1:1,n=2+(rnd()*2|0);for(let i=0;i<n;i++)put('fence',s,side*(9.2-i*3.3),1.65,{rot:0})}
 else{const n=1+(rnd()<.35+s/L*.45)+(rnd()<s/L*.4),at=[];for(let i=0,t=0;i<n&&t<30;t++){const d=(rnd()-.5)*19;if(at.some(a=>Math.abs(a-d)<6.2))continue;at.push(d);i++;const y=rnd();put(y<.55?'tree':y<.85?'boulder':'stump',s+rnd()*3,d,y<.55?.6:y<.85?1.35:.8)}}}
const decor=[];for(let s=-25;s<L+165;s+=1.15)for(const side of [-1,1]){if(rnd()<.35)continue;if(s<6&&rnd()<.6)continue;const d=side*((s>L+58?0:s>L-30?15:21.6)+Math.pow(rnd(),1.4)*(s>L+58?70:58));if(s>L-25&&(lakeR(center(s)+d,s)<1.32||(d<-28&&d>-50&&Math.abs(s-L-24)<13)||(d>-14&&d<62&&s>L+40&&s<L+104)))continue;put('tree',s,d,.6);const t=things.pop();t.s=-t.z;(Math.abs(d)<24?things:decor).push(t);if(Math.abs(d)<24)t.side=true}
things.sort((a,b)=>a.s-b.s);things.forEach((t,i)=>t.id=i);
const cells=[];things.forEach(t=>{const c=Math.floor((t.s+40)/10);(cells[c]=cells[c]||[]).push(t)});
// 동전 : 장애물을 피해 다섯 개씩 (장애물 배치와는 다른 난수를 써서 코스는 그대로)
const EDGE=19.5,coins=[],cc=[];{let q=21;const r=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return q/4294967296};for(let s=60;s<L-60;s+=48+r()*34){for(let t=0;t<12;t++){const d=(r()-.5)*17,e=(r()-.5)*7,row=[0,1,2,3,4].map(i=>({s:s+i*6,x:center(s+i*6)+d+e*i/4}));if(row.some(c=>things.some(o=>o.type!='boost'&&Math.abs(o.s-c.s)<7&&Math.abs(o.x-c.x)<o.r+2)))continue;for(const c of row){c.z=-c.s;c.y=height(c.x,c.z)+1.05;c.id=coins.length;coins.push(c);const k=Math.floor(c.s/10);(cc[k]=cc[k]||[]).push(c)}break}}}
// 추격자 : 주인은 그대로, 중간은 개, 어려움은 수색대
const KIND={man:{ramp:1.1,top:19,far:55,pull:.8,acc:24,reach:8,time:.75,cool:3.4,slow:20},
 dog:{ramp:1.9,top:30,far:42,pull:1.1,acc:36,reach:8.5,time:.55,cool:2.9,slow:26},
 team:{ramp:1.5,top:29,far:46,pull:1.1,acc:30,reach:8,time:.7,cool:3.6,slow:22}};
const hunter=(type,x,z,wait,off=0)=>({type,x,z,y:height(x,z),v:0,wait,dive:0,cool:2,run:off*3,off,k:type=='team'?.96+Math.abs(off)*.012:1});
const link=o=>{o.man=o.hs[0];return o};
const make=(c={})=>link({t:0,x:0,y:height(0,-3)+R+.75,z:-3,vx:0,vy:0,vz:0,q:[0,0,0,1],mode:'cart',wiggle:0,ground:false,air:0,buf:0,broken:{},hits:0,ev:[],gap:5,near:99,coin:0,got:{},wall:-9,lastDive:-9,
 diff:c.diff||0,up:Object.assign({speed:0,steer:0,jump:0,tough:0,boost:0,magnet:0},c.up),shield:c.shield||0,
 hs:[hunter('man',1.9,1.5,1.1),...(c.diff==1?[hunter('dog',3.4,.4,2.6,-2)]:c.diff==2?[-5.5,-2.8,2.8,5.5].map((f,i)=>hunter('team',f*.62+1.6,3.6+(i%2)*1.2,1.5+i*.22,f)):[])]});
const copy=o=>link({...o,sim:true,broken:{...o.broken},ev:[],hs:o.hs.map(h=>({...h}))});
const spin=(o,wx,wz,dt)=>{const l=Math.hypot(wx,wz)*dt;if(l<1e-6)return;const s=Math.sin(l/2)/l*dt,ax=wx*s,az=wz*s,c=Math.cos(l/2),[x,y,z,w]=o.q;const n=[ax*w+c*x-az*y,c*y+az*x-ax*z,az*w+c*z+ax*y,c*w-ax*x-az*z],k=Math.hypot(...n);o.q=n.map(v=>v/k)};
// 추격자 한 명이 돌 하나를 쫓는 규칙 (solo 가 아니면 잡는 판정은 arena.js 가 한다)
function hunt(o,m,solo){const s=-o.z;const K=KIND[m.type];if(m.wait>0){m.wait-=DT;if(m.wait<=0&&m!==o.hs[0])o.ev.push(['release',m])}else{m.cool-=DT;const gap=m.z-o.z;let want=(15+Math.min(K.top,o.t*K.ramp)+Math.min(5,o.t*.05))*m.k+(gap>K.far?(gap-K.far)*K.pull:0);if(gap<-1&&m.dive<=0)want=-7;
  if(m.dive>0){m.dive-=DT;want=Math.max(22,-o.vz+8);if(m.dive<=0){m.cool=K.cool;m.v=12;o.ev.push(['miss',m])}}
  else if(gap>0&&gap<K.reach&&m.cool<=0&&o.t-o.lastDive>.9){m.dive=K.time;o.lastDive=o.t;o.ev.push(['dive',m])}else if(m.cool>K.cool-1.2&&o.t>4)want=Math.min(want,K.slow);
  m.v+=clamp(want-m.v,-45*DT,(m.dive>0?80:K.acc)*DT);m.z-=m.v*DT;const c=center(-m.z),tx=(gap>14?c+(o.x-center(s))*.6:o.x)+(m.dive>0?0:m.off*clamp((gap-3)/8,.25,1));m.x+=clamp((tx-m.x)*3,-24,24)*DT;m.x=clamp(m.x,c-EDGE+1,c+EDGE-1);m.run+=clamp(m.v,-14,15)*DT;
  if(solo&&!o.god&&o.mode=='run'&&Math.hypot(m.x-o.x,m.z-o.z)<1.75&&o.y-height(m.x,m.z)<(m.type=='dog'?2.4:2.6)){if(o.shield>0){o.shield--;o.lastDive=o.t+1;for(const h of o.hs){h.z=Math.max(h.z,o.z+34);h.v=8;h.dive=0;h.cool=2}o.vz-=12;o.ev.push(['shield'])}else{o.mode='caught';o.by=m;o.ev.push(['caught',m])}}}}
function step(o,dir,jump){o.t+=DT;
 if(o.mode=='cart'){o.t=0;if(jump&&++o.wiggle>=6){o.mode='run';o.vz=-9;o.vy=6.5;o.ev.push(['escape'])}else if(jump)o.ev.push(['wiggle']);return o}
 if(o.mode!='run')return o;
 o.buf=jump?.13:Math.max(0,o.buf-DT);const h=Math.hypot(o.vx,o.vz),fw=h>2&&o.vz<-.4*h,fx=fw?o.vx/h:0,fz=fw?o.vz/h:-1;
 // 좌우 : 진행 방향에 직각으로 밀기
 const U=o.up,st=dir*(o.ground?30+h*.32:15)*(1+U.steer*.09);o.vx+=-fz*st*DT;o.vz+=fx*st*DT;
 o.vz-=(o.vz>-3?12:o.ground?5+U.speed*.7:0)*DT;                                   // 멈춰도 아래로 다시 구르기
 const dr=.0026*(1-U.speed*.05)*h*DT;o.vx*=1-dr;o.vz*=1-dr;
 if(o.buf>0&&o.air<.1){o.vy=Math.max(o.vy,0)*.4+9.5*(1+U.jump*.07);o.buf=0;o.air=1;o.ev.push(['jump'])}
 o.vy-=G*DT;o.x+=o.vx*DT;o.y+=o.vy*DT;o.z+=o.vz*DT;o.air+=DT;
 const y=height(o.x,o.z)+R,was=o.ground;o.ground=false;
 if(o.y<=y+.02){const n=normal(o.x,o.z),vn=o.vx*n[0]+o.vy*n[1]+o.vz*n[2];if(vn<0){if(vn<-8)o.ev.push(['land',-vn]);const e=vn<-13?1.15:1;o.vx-=n[0]*vn*e;o.vy-=n[1]*vn*e;o.vz-=n[2]*vn*e}o.y=Math.max(o.y,y);o.ground=true;o.air=0}
 else if(was&&o.y<y+.45&&o.vy<4){o.y=y;o.ground=true;o.air=0}
 if(-o.z>L-110)o.vx+=(-o.x*1.6-o.vx*1.1)*DT; // 마지막은 호수 쪽으로 모이는 골짜기
 spin(o,o.vz/R,-o.vx/R,DT);
 const s=-o.z,c=Math.floor((s+40)/10);for(let i=c-1;i<=c+1;i++)for(const t of cells[i]||[]){if(o.broken[t.id]||o.god&&t.type!='ramp'&&t.type!='boost')continue;const dx=o.x-t.x,dz=o.z-t.z,up=o.y-R-t.y;
  if(t.type=='ramp'){if(Math.abs(dx)<t.r+.3&&Math.abs(dz)<2&&o.ground){o.vy=11.5;o.vz-=4;o.air=1;o.ground=false;o.ev.push(['ramp'])}}
  else if(t.type=='boost'){if(Math.abs(dx)<t.r+.4&&Math.abs(dz)<2.4&&up<1.2&&!(o.bst>o.t-.5)){const k=1+(Math.min(1.6,1+17/Math.max(20,h))-1)*(1+U.boost*.2);o.vx*=k;o.vz*=k;o.bst=o.t;o.ev.push(['boost'])}}
  else if(t.type=='mud'){if(Math.hypot(dx,dz)<t.r&&o.ground){o.vx*=1-1.5*DT;o.vz*=1-1.5*DT;if(!o.mud||o.t-o.mud>.6)o.ev.push(['mud']);o.mud=o.t}}
  else if(t.type=='fence'){if(Math.abs(dx)<t.r+R*.6&&Math.abs(dz)<.5+R*.5&&up<1.15){o.broken[t.id]=o.t;{const k=1-.26*(1-U.tough*.12);o.vx*=k;o.vz*=k}o.hits++;o.ev.push(['fence',t])}}
  else{const rr=t.r*(t.type=='tree'?1:t.k)+R,d=Math.hypot(dx,dz),top=t.type=='tree'?9:t.type=='boulder'?1.5*t.k:.9;if(d<rr&&up<top){const nx=dx/(d||1),nz=dz/(d||1),vn=o.vx*nx+o.vz*nz;o.x=t.x+nx*rr;o.z=t.z+nz*rr;if(vn<0){const p=Math.min(1,-vn/16),hold=.45*(1-U.tough*.12);o.vx-=nx*vn*1.35;o.vz-=nz*vn*1.35;o.vx*=1-hold*p;o.vz*=1-hold*p;if(-vn>4){o.hits++;o.vy+=2.5*p;o.ev.push(['hit',t,-vn])}}}}}
 // 맵 밖으로 못 나가게 : 길 양쪽 울타리와 산꼭대기 뒤쪽
 {const c0=center(-o.z),d=o.x-c0,sd=Math.sign(d);if(Math.abs(d)>EDGE-R){const cv=(center(-o.z+1)-c0)*-o.vz,rel=(o.vx-cv)*sd;o.x=c0+sd*(EDGE-R);if(rel>0){o.vx=cv-sd*Math.min(5,rel*.35);if(rel>5&&o.t-o.wall>.7){o.wall=o.t;o.ev.push(['wall'])}}}if(o.z>1){o.z=1;o.vz=Math.min(o.vz,-2)}}
 // 동전
 if(!o.sim){const rr=1.75+U.magnet*1.1,k=Math.floor(-o.z/10);for(let i=k-1;i<=k+1;i++)for(const c of cc[i]||[])if(!o.got[c.id]&&Math.abs(c.x-o.x)<rr&&Math.abs(c.z-o.z)<Math.max(1.6,rr*.8)&&Math.abs(c.y-o.y)<2.4+U.magnet*.5){o.got[c.id]=o.t||.001;o.coin++;o.ev.push(['coin',c])}}
 if(o.ext){if(s>L+8){o.mode='win';o.ev.push(['win'])}return o}
 // 추격자들
 let ng=1e9,nh=o.hs[0];for(const m of o.hs){hunt(o,m,true);
  m.y=height(m.x,m.z);const g=m.z-o.z,a=g<-3?50-g:Math.abs(g);if(a<ng&&m.wait<=0){ng=a;nh=m}}
 o.hn=nh;o.gap=nh.z-o.z;if(o.t>4)o.near=Math.min(o.near,o.gap);
 if(s>L+8){o.mode='win';o.ev.push(['win'])}
 return o}
Object.assign(X,{R,L,DT,WATER,LAKE,lakeR,KIND,center,height,normal,noise,hash,smooth,clamp,things,decor,coins,EDGE,make,copy,step,hunt,spin});
})(typeof window!='undefined'?window.P={}:module.exports);
