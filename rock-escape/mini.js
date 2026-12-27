// 미니게임 규칙 : 돌 볼링(bowl) 멀리 날기(fly) 올라가기(climb). 화면과 분리되어 있다.
(function(X,P){
const {R,L,DT,center,height,clamp,smooth,hash}=P;
const ball=(x,y,z)=>{const o=P.make({});Object.assign(o,{x,y,z,vx:0,vy:0,vz:0,mode:'mini',hs:[],man:null,ev:[],ext:true});return o};
/* ---- 돌 볼링 : 기울어진 나무 레인, 핀 10개, 5판 ---- */
const B={s:5560,len:78,w:4.6,pin:56,slope:.07};B.x=center(B.s+40);B.y0=height(B.x,-B.s-30)+30;B.y=s=>B.y0-(s-B.s)*B.slope;
const PIN=[];for(let r=0;r<4;r++)for(let i=0;i<=r;i++)PIN.push([(i-r/2)*2.15,B.s+B.pin+r*1.9]);
const pins=()=>PIN.map(([x,s])=>({x:B.x+x,z:-s,y:B.y(s),vx:0,vz:0,vy:0,a:0,ax:0,az:-1,down:false,gone:false}));
const bowl=()=>{const S={kind:'bowl',t:0,frame:1,ball:1,score:0,log:[],pins:pins(),ph:'aim',pw:0,wait:0,aim:0,over:null,ev:[],o:null};lay(S);return S};
const lay=S=>{S.o=ball(B.x+S.aim,B.y(B.s+3)+R,-(B.s+3));S.ph='aim';S.pt=0};
function stepBowl(S,i){const o=S.o;S.t+=DT;
 if(S.ph=='aim'){S.pt+=DT;S.aim=clamp(S.aim+i.x*4.5*DT,-3.4,3.4);o.x=B.x+S.aim;S.pw=.5-.5*Math.cos(S.pt*3.1);if(i.jump&&S.pt>.15){S.ph='roll';S.rt=0;o.vz=-(17+S.pw*24);S.ev.push(['throw',S.pw])}return}
 if(S.ph=='roll'){S.rt+=DT;const s=-o.z,on=Math.abs(o.x-B.x)<B.w+.2&&s<B.s+B.len;o.vx+=i.x*(on?6.5:0)*DT;o.vy-=23*DT;o.x+=o.vx*DT;o.y+=o.vy*DT;o.z+=o.vz*DT;const y=B.y(s)+R;if(on&&o.y<y&&o.y>y-1.2){o.y=y;if(o.vy<0)o.vy=0;if(o.vz>-9)o.vz-=6*DT}else if(!on&&!S.fell){S.fell=true;if(s<B.s+B.pin-1)S.ev.push(['fall'])}P.spin(o,o.vz/R,-o.vx/R,DT);
  hitPins(S,o);const still=S.pins.every(p=>p.gone||!p.down||p.a>=1.5&&Math.hypot(p.vx,p.vz)<.5);if(S.rt>2.6&&(s>B.s+B.len+3||o.y<B.y(s)-9)&&(still||S.rt>7)||S.rt>9){S.fell=false;const down=S.pins.filter(p=>p.down).length,fresh=down-(S.was||0);const last=S.ball==2||down==10,pts=down==10?(S.ball==1?20:15):last?down:0;S.ph='show';S.wait=1.9;S.say=down==10?(S.ball==1?'strike':'spare'):fresh?'n':'zero';S.cnt=fresh;S.last=last;S.was=down;if(last){S.score+=pts;S.log.push(down==10?(S.ball==1?'X':'/'):String(down))}S.ev.push(['score',S.say,fresh])}return}
 if(S.ph=='show'){movePins(S);if((S.wait-=DT)<=0){if(S.last){if(S.frame==5){S.ph='over';S.over={score:S.score};S.ev.push(['over']);return}S.frame++;S.ball=1;S.was=0;S.pins=pins()}else{S.ball=2;for(const p of S.pins)if(p.down)p.gone=true}lay(S)}}}
function hitPins(S,o){for(const p of S.pins){if(p.gone)continue;const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),rr=R+.42;if(d<rr&&d>0&&Math.abs(o.y-p.y-R)<2){const nx=dx/d,nz=dz/d,v=(o.vx-p.vx)*nx+(o.vz-p.vz)*nz;if(v>0){const j=v*1.5;p.vx+=nx*j*.86;p.vz+=nz*j*.86;o.vx-=nx*j*.1;o.vz-=nz*j*.1;fell(S,p)}p.x=o.x+nx*rr;p.z=o.z+nz*rr}}movePins(S)}
const fell=(S,p)=>{if(p.down)return;p.down=true;const v=Math.hypot(p.vx,p.vz)||1;p.ax=p.vx/v;p.az=p.vz/v;S.ev.push(['pin',p])};
function movePins(S){const a=S.pins;for(let i=0;i<10;i++){const p=a[i];if(p.gone||!p.down)continue;p.a=Math.min(1.5,p.a+DT*(3+Math.hypot(p.vx,p.vz)*.35));p.x+=p.vx*DT;p.z+=p.vz*DT;const f=Math.max(0,1-(p.a<1.5?1.1:2.6)*DT);p.vx*=f;p.vz*=f;if(Math.abs(p.x-B.x)>B.w+.3||-p.z>B.s+B.len){p.vy-=23*DT;p.y+=p.vy*DT}
  // 넘어진 핀은 넘어지는 쪽으로 길게 닿는다
  const reach=p.a*1.05,cx=p.x+p.ax*reach,cz=p.z+p.az*reach;for(let j=0;j<10;j++){const q=a[j];if(j==i||q.gone||q.down||p.y<B.y(-p.z)-1)continue;for(const [x,z] of [[p.x,p.z],[cx,cz]]){const dx=q.x-x,dz=q.z-z,d=Math.hypot(dx,dz);if(d<.9&&d>0){const v=Math.max(2.4,Math.hypot(p.vx,p.vz)*.75);q.vx+=dx/d*v*.8+p.vx*.15;q.vz+=dz/d*v*.8+p.vz*.15;p.vx*=.72;p.vz*=.72;fell(S,q);break}}}}}
/* ---- 멀리 날기 : 점프대에서 뛰어 산 아래로 활공, 3번 중 최고 ---- */
const F={run:95,top:50};{let b=1e9;for(let s=1500;s<4200;s+=10){let e=0;for(let u=0;u<=95;u+=10)e=Math.max(e,Math.abs(center(s-u)-center(s)));if(e<b){b=e;F.s=s}}}F.x=center(F.s);F.h=height(F.x,-F.s)+15;F.y=s=>{const u=clamp((s-F.s+F.run)/F.run,0,1);return F.h+F.top*(1-u)*(1-u)+smooth(.93,1,u)*.9};
const RING=[];for(let i=0;i<14;i++){const s=F.s+85+i*78;RING.push({s,x:center(s)+Math.sin(i*2.1)*5,y:height(F.x,-F.s-85)-(s-F.s-85)*.3+44+Math.sin(i*1.9)*3.5-i*.9,r:5.2-i*.13})}
const fly=()=>{const S={kind:'fly',t:0,try:1,best:0,log:[],over:null,ev:[],got:{}};up(S);return S};
const up=S=>{S.o=ball(F.x,F.y(F.s-F.run+3)+R,-(F.s-F.run+3));S.ph='ready';S.v=0;S.gas=1;S.got={};S.q=null;S.glide=false};
function stepFly(S,i){const o=S.o;S.t+=DT;const s=-o.z;
 if(S.ph=='ready'){if(i.jump){S.ph='run';S.v=3;S.ev.push(['go'])}return}
 if(S.ph=='run'){const e=.5,sl=(F.y(s+e)-F.y(s-e))/(2*e),c=1/Math.hypot(1,sl);S.v+=(-23*sl*c-.0016*S.v*S.v)*DT;S.v=Math.max(S.v,4);o.vz=-S.v*c;o.vy=S.v*sl*c;o.vx=0;o.z+=o.vz*DT;o.y=F.y(-o.z)+R;P.spin(o,-S.v/R,0,DT);if(i.jump&&S.q===null&&s>F.s-26)S.q=clamp(1-(F.s-s)/16,0,1);if(-o.z>=F.s){S.ph='air';S.q=S.q===null?0:S.q;o.vy=2.5+S.q*8;S.ev.push(['off',S.q])}return}
 if(S.ph=='air'){S.glide=!!i.hold&&S.gas>0;if(S.glide)S.gas=Math.max(0,S.gas-DT/3);const g=S.glide?2.6:10;o.vy-=g*DT;o.vx+=(i.x*24-o.vx*.9)*DT;o.vz*=1-.02*DT;o.x+=o.vx*DT;o.y+=o.vy*DT;o.z+=o.vz*DT;P.spin(o,-9,-o.vx/R*.4,DT);
  RING.forEach((r,k)=>{if(S.got[k]||Math.abs(-o.z-r.s)>1)return;if(Math.hypot(o.x-r.x,o.y-r.y)<r.r){S.got[k]=1;o.vy=Math.max(o.vy,-2.5);o.vz=Math.max(o.vz-4,-46);S.gas=Math.min(1,S.gas+.4);S.ev.push(['ring',r])}});
  if(o.y<height(o.x,o.z)+R){o.y=height(o.x,o.z)+R;const d=Math.max(0,Math.round(-o.z-F.s));S.d=d;S.log.push(d);S.rec=d>S.best;S.best=Math.max(S.best,d);S.ph='land';S.wait=2.6;S.ev.push(['down',d])}return}
 if(S.ph=='land'){o.vy-=23*DT;o.x+=o.vx*DT;o.y+=o.vy*DT;o.z+=o.vz*DT;const y=height(o.x,o.z)+R;if(o.y<y){o.y=y;o.vy=Math.abs(o.vy)*.35}o.vx*=1-1.6*DT;o.vz*=1-1.6*DT;P.spin(o,o.vz/R,-o.vx/R,DT);if((S.wait-=DT)<=0){if(S.try==3){S.ph='over';S.over={score:S.best};S.ev.push(['over'])}else{S.try++;up(S)}}}}
/* ---- 올라가기 : 발판을 밟고 하늘 꼭대기까지, 깃발에서 다시 시작 ---- */
const K={s:L-230,n:50};K.x=center(K.s);K.y=height(K.x,-K.s+10);
const PL=[];{let a=0,y=K.y+.6;for(let i=0;i<K.n;i++){const cp=i%8==7,end=i==K.n-1,rr=9.5+Math.sin(i*1.7)*1.6,h=hash(i,4),type=end?'goal':cp?'flag':i%8==3&&i>8?'bounce':i>5&&i%8==5?'move':h<.5?'wood':'stone';const w=end?6:cp?4.6:type=='bounce'?3:Math.max(2.5,3.9-i*.022);PL.push({i,type,x:K.x+Math.sin(a)*rr,z:-K.s+Math.cos(a)*rr,y,w,d:w,h:.6,a,mx:type=='move'?1.7:0,ph:i,dx:0,dz:0});a+=type=='bounce'?.62:.56+h*.05;y+=type=='bounce'?3.1:1.25+hash(i,9)*.35}}
const climb=()=>({kind:'climb',t:0,run:false,cp:-1,falls:0,over:null,ev:[],top:0,on:-1,o:ball(K.x,height(K.x,-K.s+24)+R,-K.s+24),coy:0,buf:0,pl:PL.map(p=>({...p,bx:p.x,bz:p.z}))});
function stepClimb(S,i){const o=S.o;if(i.x||i.y||i.jump)S.run=true;if(S.run&&!S.over)S.t+=DT;S.clk=(S.clk||0)+DT;
 for(const p of S.pl)if(p.mx){const q=Math.sin(S.clk*1.15+p.ph)*p.mx,nx=p.bx+Math.cos(p.a)*q,nz=p.bz-Math.sin(p.a)*q;p.dx=nx-p.x;p.dz=nz-p.z;p.x=nx;p.z=nz}
 const l=Math.hypot(i.x,i.y)||1,g=o.ground,ac=g?46:26,mv=9;const wx=i.x/l*mv,wz=i.y/l*mv,on=i.x||i.y;const k=ac*DT,ex=(on?wx:0)-o.vx,ez=(on?wz:0)-o.vz,el=Math.hypot(ex,ez),lim=on?k:(g?26:5)*DT;if(el>0){const f=Math.min(1,lim/el);o.vx+=ex*f;o.vz+=ez*f}
 S.coy=g?.12:S.coy-DT;S.buf=i.jump?.14:S.buf-DT;if(S.buf>0&&S.coy>0){o.vy=11;S.buf=S.coy=0;S.ev.push(['jump']);o.ground=false}
 if(g&&S.on>=0){const p=S.pl[S.on];o.x+=p.dx;o.z+=p.dz}
 o.vy-=23*DT;o.x+=o.vx*DT;o.y+=o.vy*DT;o.z+=o.vz*DT;P.spin(o,o.vz/R,-o.vx/R,DT);const was=o.ground,vy=o.vy;o.ground=false;S.on=-1;
 const y=height(o.x,o.z)+R;if(o.y<=y){o.y=y;if(o.vy<0)o.vy=0;o.ground=true}
 for(const p of S.pl){if(Math.abs(p.y-o.y)>3)continue;const cx=clamp(o.x,p.x-p.w/2,p.x+p.w/2),cy=clamp(o.y,p.y-p.h/2,p.y+p.h/2),cz=clamp(o.z,p.z-p.d/2,p.z+p.d/2);let dx=o.x-cx,dy=o.y-cy,dz=o.z-cz;const d=Math.hypot(dx,dy,dz);if(d>=R||d<1e-6)continue;dx/=d;dy/=d;dz/=d;const v=o.vx*dx+o.vy*dy+o.vz*dz;o.x=cx+dx*R;o.y=cy+dy*R;o.z=cz+dz*R;if(v<0){o.vx-=dx*v;o.vy-=dy*v;o.vz-=dz*v}
  if(dy>.55){o.ground=true;S.on=p.i;if(p.type=='bounce'){o.vy=15.5;o.ground=false;p.sq=S.clk;S.ev.push(['bounce'])}if((p.type=='flag'||p.type=='goal')&&p.i>S.cp){S.cp=p.i;S.ev.push([p.type=='goal'?'goal':'flag',p]);if(p.type=='goal'){S.over={score:S.t};S.ev.push(['over'])}}}}
 if(o.ground&&!was&&vy<-9)S.ev.push(['land',-vy]);S.top=Math.max(S.top,o.y-K.y-R);
 const dx=o.x-K.x,dz=o.z+K.s,q=Math.hypot(dx,dz);if(q>34){o.x=K.x+dx/q*34;o.z=-K.s+dz/q*34}
 const c=S.cp>=0?S.pl[S.cp]:null;if(c&&o.y<c.y-7&&!S.over){S.falls++;o.x=c.x;o.y=c.y+2;o.z=c.z;o.vx=o.vy=o.vz=0;S.ev.push(['back'])}}
/* ---- 올라가기 : 호수에서 산꼭대기까지 다시 굴러 올라간다. 위에서 바위가 굴러온다 ---- */
const HI={s:L-60,top:14,gap:500},cel=(a,k)=>{const c=[];for(const t of a){const i=Math.floor((t.s+40)/k);(c[i]=c[i]||[]).push(t)}return s=>{const i=Math.floor((s+40)/k);return[...(c[i-1]||[]),...(c[i]||[]),...(c[i+1]||[])]}},nearT=cel(P.things,10),nearC=cel(P.coins,10);
const hill=()=>{const x=center(HI.s);return{kind:'hill',t:0,run:false,over:null,ev:[],fl:0,rk:[],next:1,hits:0,safe:0,sd:Math.random()*2147483646|0||7,wall:-9,o:ball(x,height(x,-HI.s)+R,-HI.s)}};
function stepHill(S,i){const o=S.o,r=()=>(S.sd=S.sd*16807%2147483647)/2147483647;if(S.over)i={x:0,y:0};if(i.x||i.y||i.jump)S.run=true;if(!S.run)return;if(!S.over)S.t+=DT;o.t+=DT;S.safe-=DT;
 const l=Math.hypot(i.x,i.y),on=l>0,g=o.ground,ix=on?i.x/l:0,iz=on?i.y/l:0,ac=g?21:8;o.vx+=ix*ac*DT;o.vz+=iz*ac*DT;const h=Math.hypot(o.vx,o.vz);
 if(on&&g){const p=o.vx*-iz+o.vz*ix,q=p*Math.min(1,2.6*DT);o.vx-=-iz*q;o.vz-=ix*q}{const dr=1-(.0105*h+(on?0:.35))*DT;o.vx*=dr;o.vz*=dr}
 o.buf=i.jump?.14:Math.max(0,o.buf-DT);if(o.buf>0&&o.air<.11&&!S.over){o.vy=Math.max(0,o.vy)*.5+9.5;o.buf=0;o.air=1;S.ev.push(['jump'])}
 o.vy-=23*DT;o.x+=o.vx*DT;o.y+=o.vy*DT;o.z+=o.vz*DT;o.air+=DT;o.ground=false;const y=height(o.x,o.z)+R;
 if(o.y<=y+.02){const n=P.normal(o.x,o.z),v=o.vx*n[0]+o.vy*n[1]+o.vz*n[2];if(v<0){if(v<-9)S.ev.push(['land',-v]);o.vx-=n[0]*v;o.vy-=n[1]*v;o.vz-=n[2]*v}o.y=Math.max(o.y,y);o.ground=true;o.air=0}else if(g&&o.y<y+.4&&o.vy<5){o.y=y;o.ground=true;o.air=0}
 P.spin(o,o.vz/R,-o.vx/R,DT);const s=-o.z;
 for(const t of nearT(s)){if(o.broken[t.id])continue;const dx=o.x-t.x,dz=o.z-t.z,up=o.y-R-t.y;
  if(t.type=='ramp'){if(Math.abs(dx)<t.r+.3&&Math.abs(dz)<2&&o.ground){o.vy=11;o.air=1;o.ground=false;S.ev.push(['bounce'])}}
  else if(t.type=='boost'){if(o.vz>1&&Math.abs(dx)<t.r+.5&&Math.abs(dz)<2.5&&up<1.2&&!(o.bst>o.t-.6)){const k=1+13/Math.max(18,h);o.vx*=k;o.vz*=k;o.bst=o.t;S.ev.push(['boost'])}}
  else if(t.type=='mud'){if(Math.hypot(dx,dz)<t.r&&o.ground){o.vx*=1-1.3*DT;o.vz*=1-1.3*DT}}
  else if(t.type=='fence'){if(Math.abs(dx)<t.r+R*.6&&Math.abs(dz)<.5+R*.5&&up<1.15){o.broken[t.id]=o.t;o.vx*=.7;o.vz*=.7;S.ev.push(['fence',t])}}
  else{const rr=t.r*(t.type=='tree'?1:t.k)+R,d=Math.hypot(dx,dz),top=t.type=='tree'?9:t.type=='boulder'?1.5*t.k:.9;if(d<rr&&up<top){const nx=dx/(d||1),nz=dz/(d||1),v=o.vx*nx+o.vz*nz;o.x=t.x+nx*rr;o.z=t.z+nz*rr;if(v<0){o.vx-=nx*v*1.3;o.vz-=nz*v*1.3;if(v<-5)S.ev.push(['hit',t,-v])}}}}
 {const c=center(-o.z),d=o.x-c,m=P.EDGE-R;if(Math.abs(d)>m){o.x=c+Math.sign(d)*m;if(o.vx*d>0)o.vx*=-.2}}
 for(const c of nearC(s))if(!o.got[c.id]&&Math.abs(c.x-o.x)<1.8&&Math.abs(c.z-o.z)<1.7&&Math.abs(c.y-o.y)<2.4){o.got[c.id]=o.t||.001;o.coin++;S.ev.push(['coin',c])}
 // 굴러 내려오는 바위 : 위로 갈수록 많고 빨라진다
 const pr=clamp(1-s/L,0,1);if((S.next-=DT)<=0&&!S.over){S.next=(2.1-pr*1.05)*(.7+r()*.6);const a=s-150;if(a>40)S.rk.push({s:a,d:(r()-.5)*(r()<.3?33:17),v:11+pr*11+r()*5,r:1+r()*(.7+pr*.6),a:0})}
 for(const k of S.rk){k.s+=k.v*DT;k.a-=k.v/k.r*DT;k.x=center(k.s)+k.d;k.z=-k.s;k.y=height(k.x,k.z)+k.r*.9;if(S.safe<=0&&!S.over&&Math.hypot(k.x-o.x,k.y-o.y,k.z-o.z)<k.r+R-.15){k.dead=true;S.safe=1.1;S.hits++;o.vz=-(5+k.v*.3);o.vx=(o.x-k.x)*3;o.vy=6;o.ground=false;S.ev.push(['bonk',k])}}S.rk=S.rk.filter(k=>!k.dead&&k.s<s+30);
 // 깃발 : 지나온 깃발 아래로는 밀려 내려가지 않는다
 const nf=HI.s-HI.gap*(S.fl+1);if(s<nf&&nf>200){S.fl++;S.ev.push(['flag',{x:o.x,y:o.y,z:o.z}])}const low=HI.s-HI.gap*S.fl+(S.fl?3:12);if(-o.z>low){o.z=-low;if(o.vz<0)o.vz=0}
 if(s<HI.top&&!S.over){S.over={score:S.t};S.ev.push(['goal',{x:o.x,y:o.y,z:o.z}]);S.ev.push(['over'])}}
const make=k=>({bowl,fly,climb,hill})[k](),step=(S,i)=>{({bowl:stepBowl,fly:stepFly,climb:stepClimb,hill:stepHill})[S.kind](S,i);return S};
Object.assign(X,{make,step,B,F,K,HI,RING});
})(typeof window!='undefined'?window.MG={}:module.exports,typeof window!='undefined'?window.P:require('./world.js'));
