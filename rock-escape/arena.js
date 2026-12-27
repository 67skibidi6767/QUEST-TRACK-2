// 같이하기 규칙 : 같이 탈출(coop) 경주(race) 술래잡기(tag). 화면과 분리해서 봇으로 시험할 수 있다.
// 각자 자기 것만 계산하고(me), 추격자와 승부는 방장(host)이 정한다.
(function(X,P){
const {R,L,DT,EDGE,center,height,clamp,things}=P;
const KINDS=['coop','race','tag'],MODES=['run','held','win'];
function make(c){const S={kind:c.kind,diff:c.diff||0,me:c.me||[true,true],host:c.host!==false,n:c.n||0,t:-3.2,over:null,ev:[],hs:[],roles:c.kind=='tag'?(c.swap?['man','rock']:['rock','man']):['rock','rock']};
 S.ps=S.roles.map((role,i)=>{const o=P.make({}),x=i?1.8:-1.8;Object.assign(o,{ext:true,role,i,mode:'run',hs:[],x,z:-8,vz:0,free:0,seen:0,safe:0,key:null,ft:0,far:[0,0,0],caught:false,gap:99});
  if(role=='man')Object.assign(o,{type:'man',x:0,z:2,v:0,run:0,dive:0,cool:1,stun:0,off:0});o.y=height(o.x,o.z)+(role=='man'?0:R);return o});
 if(S.kind=='coop'){S.hs=P.make({diff:S.diff}).hs;for(const p of S.ps)p.hs=S.hs}
 S.ps.forEach((p,i)=>{p.man=S.ps[1-i];p.hn=S.kind=='coop'?S.hs[0]:S.ps[1-i]});return S}
const TAG={wait:3,base:12,ramp:1.2,top:22,far:26,pull:1,late:.14};
// 술래 : 달리기는 저절로, 좌우는 직접, 점프 키로 덮치기
function runMan(S,p,dir,jump){const o=S.ps[1-p.i],gap=p.z-o.z,rv=Math.max(0,-o.vz);p.t+=DT;p.cool-=DT;p.stun-=DT;
 const w=p.t-TAG.wait;if(w<0){p.y=height(p.x,p.z);p.ground=true;return}let want=TAG.base+Math.min(TAG.top,w*TAG.ramp)+(gap>TAG.far?(gap-TAG.far)*TAG.pull:0)+Math.min(16,w*TAG.late);if(gap<-1)want=Math.min(want,Math.max(4,rv-7));if(p.stun>0)want=Math.min(want,9);
 if(jump&&p.dive<=0&&p.cool<=0&&p.stun<=0){p.dive=.62;p.ev.push(['dive',p])}
 if(p.dive>0){p.dive-=DT;want=Math.max(24,rv+13);if(p.dive<=0){p.cool=1.7;p.ev.push(['miss',p])}}
 p.v+=clamp(want-p.v,-45*DT,(p.dive>0?90:28)*DT);const c0=center(-p.z);p.z-=p.v*DT;const c1=center(-p.z);p.side=(p.side||0)+(dir*(p.dive>0?9:17)-(p.side||0))*Math.min(1,DT*9);p.x+=c1-c0+p.side*DT;p.x=clamp(p.x,c1-EDGE+1,c1+EDGE-1);
 for(const t of near(-p.z)){if(!['tree','boulder','stump'].includes(t.type)||p.stun>-.6)continue;const dx=p.x-t.x,dz=p.z-t.z,rr=t.r+.45;if(dx*dx+dz*dz<rr*rr){p.stun=.55;p.v*=.45;p.x+=Math.sign(dx||1)*.8;p.dive=0;p.ev.push(['hit',t,14])}}
 p.vx=p.side;p.vz=-p.v;p.vy=0;p.run+=clamp(p.v,-14,15)*DT;p.y=height(p.x,p.z);p.ground=true;
 if(o.mode=='run'&&!S.over&&Math.hypot(p.x-o.x,p.z-o.z)<(p.dive>0?2.3:1.7)&&o.y-p.y<3)p.caught=true}
const cells=[];for(const t of things){const c=Math.floor((t.s+40)/10);(cells[c]=cells[c]||[]).push(t)}
const near=s=>{const c=Math.floor((s+40)/10);return[...(cells[c-1]||[]),...(cells[c]||[]),...(cells[c+1]||[])]};
const bump=(a,b)=>{const dx=a.x-b.x,dy=a.y-b.y,dz=a.z-b.z,d=Math.hypot(dx,dy,dz);if(d>=2*R||d<1e-6)return;const n=[dx/d,dy/d,dz/d],v=(a.vx-b.vx)*n[0]+(a.vy-b.vy)*n[1]+(a.vz-b.vz)*n[2],pen=(2*R-d)*.5;const r={x:n[0]*pen,z:n[2]*pen,vx:0,vz:0,h:-v};if(v<0){r.vx=-n[0]*v*.9;r.vz=-n[2]*v*.9}return r};
const newKey=(s)=>{s=Math.min(s,L-70);for(let i=0;i<20;i++){const d=Math.sin(s*1.7+i*2.3)*7,x=center(s)+d;if(!things.some(t=>Math.abs(t.s-s)<7&&Math.abs(t.x-x)<t.r+2.5&&t.type!='boost'))return{s,x}}return{s,x:center(s)}};
function tick(S,inp){S.t+=DT;if(S.t<0)return S;const ps=S.ps;
 if(S.over=='man'){for(const p of ps){p.vx=p.vy=p.vz=0;p.v=0;p.dive=0;if(p.role=='rock'){const m=p.man;p.mode='held';p.x=m.x;p.y=m.y+3.15;p.z=m.z}}return S}
 ps.forEach((p,i)=>{const a=inp[i]||{dir:0,jump:false};
  if(!S.me[i]){remote(p);p.ev.length=0;return}
  if(p.role=='man')runMan(S,p,a.dir,a.jump);
  else if(p.mode=='run'){p.safe-=DT;P.step(p,a.dir,a.jump);if(p.mode=='win')p.ft=S.t}});
 // 돌끼리 부딪히기 : 자기 돌만 밀린다
 if(S.kind!='tag'&&ps[0].mode=='run'&&ps[1].mode=='run'){const a=bump(ps[0],ps[1]),b=bump(ps[1],ps[0]);[a,b].forEach((r,i)=>{if(!r||!S.me[i])return;const p=ps[i];p.x+=r.x;p.z+=r.z;p.vx+=r.vx;p.vz+=r.vz;if(r.h>3)S.ev.push(['bump',i])})}
 if(S.kind=='coop')coop(S);else for(const p of ps)p.gap=S.kind=='tag'&&p.role=='rock'?p.man.z-p.z:99;
 if(S.host&&!S.over)judge(S);return S}
function coop(S){const ps=S.ps,run=ps.filter(p=>p.mode=='run');
 S.hs.forEach((m,h)=>{if(S.host){if(run.length){let t=run[0],b=1e9;for(const p of run){const g=m.z-p.z,a=g>-2?g:60-g;if(a<b){b=a;t=p}}P.hunt(t,m,false);m.sad=false}else{m.v=0;m.dive=0;m.sad=true}}else if(!m.sad){m.z-=m.v*DT;m.run+=clamp(m.v,-14,15)*DT;if(m.dive>0)m.dive-=DT}m.y=height(m.x,m.z)});
 ps.forEach((p,i)=>{const f=ps[1-i];let g=1e9;p.hn=S.hs[0];for(const m of S.hs){if(m.wait>0)continue;const a=Math.abs(m.z-p.z);if(a<g){g=a;p.hn=m}}p.gap=p.hn.z-p.z;
  if(p.mode=='held'&&p.was!='held')for(const m of S.hs){m.cool=3;m.dive=0;m.v=Math.min(m.v,10);if(S.host&&f.mode=='run')m.z=Math.max(m.z,f.z+26)}p.was=p.mode;
  if(!S.me[i])return;
  if(p.mode=='run'&&p.safe<=0){const k=S.hs.findIndex(m=>m.wait<=0&&Math.hypot(m.x-p.x,m.z-p.z)<1.75&&p.y-height(m.x,m.z)<2.5);if(k>=0){p.mode='held';p.by=k;p.seen=f.free;p.key=null;S.ev.push(['held',i])}}
  if(p.mode=='held'){const m=S.hs[p.by||0];p.x=m.x;p.z=m.z;p.y=m.y+3.15;p.vx=p.vy=0;p.vz=-m.v;
   if(f.free>p.seen&&f.mode=='run'){p.seen=f.free;p.mode='run';p.safe=2.5;const c=center(-f.z);p.x=clamp(f.x+(f.x>c?-2.4:2.4),c-15,c+15);p.z=f.z+1;p.y=Math.max(f.y,height(p.x,p.z)+R)+.6;p.vx=f.vx;p.vy=2;p.vz=f.vz;S.ev.push(['free',i])}}
  // 친구가 잡혀 있으면 길 앞에 열쇠가 나온다
  if(p.mode=='run'&&f.mode=='held'&&f.seen>=p.free){const s=-p.z;if(!p.key&&s<L-150){p.key=newKey(s+150);S.ev.push(['key',i])}if(p.key&&Math.abs(p.key.s-s)<2.2&&Math.abs(p.key.x-p.x)<3.1){p.free++;p.key=null;S.ev.push(['got',i])}else if(p.key&&s>p.key.s+3)p.key=s<L-150?newKey(s+150):null}else p.key=null})}
function judge(S){const [a,b]=S.ps,m=[a.mode,b.mode];
 if(S.kind=='coop'){if(m.includes('run'))return;S.over=m[0]=='held'&&m[1]=='held'?'lose':m[0]=='win'&&m[1]=='win'?'all':'one'}
 else if(S.kind=='race'){if(!m.includes('win'))return;S.over=m[0]=='win'&&(m[1]!='win'||a.ft<=b.ft)?'p0':'p1'}
 else{const r=a.role=='rock'?a:b,h=r.man;if(h.caught)S.over='man';else if(r.mode=='win')S.over='rock';else return}
 S.ev.push(['over'])}
/* ---- 인터넷 : 자기 상태를 보내고, 친구 상태를 부드럽게 이어 그린다 ---- */
const r3=v=>Math.round(v*1e3)/1e3;
function snap(S){const i=S.me.indexOf(true),p=S.ps[i],m={n:S.n,i,p:[p.x,p.y,p.z,p.vx,p.vy,p.vz,...p.q].map(r3),m:MODES.indexOf(p.mode),by:p.by||0,f:p.free,e:p.seen,ft:r3(p.ft),k:p.key?[r3(p.key.s),r3(p.key.x)]:0,g:p.ground?1:0};
 if(p.role=='man')m.a=[p.v,p.dive,p.run,p.caught?1:0].map(r3);if(S.host&&S.hs.length)m.h=S.hs.map(h=>[h.x,h.z,h.v,Math.max(0,h.dive),h.run,Math.max(0,h.wait),h.sad?1:0].map(r3));return m}
const nums=(a,n)=>Array.isArray(a)&&a.length==n&&a.every(v=>typeof v=='number'&&isFinite(v)&&Math.abs(v)<1e5),num=v=>typeof v=='number'&&isFinite(v)?v:0;
function apply(S,m){if(!m||m.n!==S.n||(m.i!==0&&m.i!==1)||S.me[m.i]||!nums(m.p,10))return false;const p=S.ps[m.i],v=m.p,far=Math.hypot(v[0]-p.x,v[2]-p.z)>14||MODES[m.m]!=p.mode;
 p.far=far?[0,0,0]:[p.x-v[0],p.y-v[1],p.z-v[2]];[p.bx,p.by0,p.bz,p.vx,p.vy,p.vz]=v;p.q=v.slice(6);p.mode=MODES[m.m]||'run';p.by=clamp(num(m.by)|0,0,Math.max(0,S.hs.length-1));p.free=num(m.f);p.seen=num(m.e);p.ft=num(m.ft);p.ground=!!m.g;p.key=nums(m.k,2)?{s:m.k[0],x:m.k[1]}:null;
 if(p.role=='man'&&nums(m.a,4)){p.v=m.a[0];p.dive=m.a[1];p.run=m.a[2];p.caught=!!m.a[3]}
 if(!S.host&&Array.isArray(m.h)&&m.h.length==S.hs.length)m.h.forEach((a,i)=>{if(!nums(a,7))return;const h=S.hs[i],k=Math.abs(a[1]-h.z)>10?1:.35;h.x+=(a[0]-h.x)*k;h.z+=(a[1]-h.z)*k;h.v=a[2];h.dive=a[3];h.run=a[4];h.wait=a[5];h.sad=!!a[6]});
 place(p);return true}
const place=p=>{p.x=p.bx+p.far[0];p.y=p.by0+p.far[1];p.z=p.bz+p.far[2]};
function remote(p){p.t+=DT;if(p.bx===undefined)return;if(p.mode=='run'){p.bx+=p.vx*DT;p.bz+=p.vz*DT;if(p.role=='man'){p.by0=height(p.bx,p.bz);p.run+=clamp(p.v,-14,15)*DT}else{p.by0+=p.vy*DT;if(!p.ground)p.vy-=23*DT;const y=height(p.bx,p.bz)+R;if(p.ground||p.by0<y){p.by0=y;if(p.vy<0)p.vy=0}P.spin(p,p.vz/R,-p.vx/R,DT)}}const k=Math.exp(-DT*9);for(let i=0;i<3;i++)p.far[i]*=k;place(p)}
Object.assign(X,{KINDS,TAG,make,tick,snap,apply});
})(typeof window!='undefined'?window.A={}:module.exports,typeof window!='undefined'?window.P:require('./world.js'));
