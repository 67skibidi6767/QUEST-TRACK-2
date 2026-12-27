// 관리자 : 코드는 여기 적지 않고, 되돌릴 수 없게 바꾼 값만 비교한다. 내 컴퓨터의 내 게임에만 적용된다.
const ADM={salt:'3aeef50d7ec14653ea8a297c',hash:'fc723f9b096233e75bdb55f2c975e0d71c3034b92e5e8bf99d59ef905b5ae6b7'};
let adminOn=false;try{adminOn=localStorage.getItem('rock-escape-admin')==ADM.hash}catch{}const cheat={god:false,stop:false,fast:false,fly:false};
const hexB=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
async function checkCode(c){c=c.toUpperCase().replace(/[^A-Z0-9]/g,'');const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:hexB(ADM.salt),iterations:300000},k,256);return[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')==ADM.hash}
const admUI=()=>{document.body.classList.toggle('admin',adminOn);$('admform').style.display=adminOn?'none':'flex';document.querySelectorAll('[data-cheat]').forEach(b=>b.classList.toggle('on',cheat[b.dataset.cheat]));const solo=st=='play'&&!X;$('admgo').style.display=solo?'':'none';$('admcoin').textContent=won(store.coin)};
const admOpen=v=>{$('adm').style.display=v&&adminOn?'block':'none';if(v)admUI()};
$('admcode').onkeydown=e=>{e.stopPropagation();if(e.key=='Enter')$('admok').click()};
$('admok').onclick=async()=>{const b=$('admok');b.disabled=true;let ok=false;try{ok=await checkCode($('admcode').value)}catch{}b.disabled=false;$('admcode').value='';$('admcode').placeholder=ok?'':'코드가 달라요';if(!ok)return;adminOn=true;try{localStorage.setItem('rock-escape-admin',ADM.hash)}catch{}admUI();admOpen(true)};
$('admbtn').onclick=e=>{e.currentTarget.blur();admOpen($('adm').style.display!='block')};$('admx').onclick=()=>admOpen(false);
$('admoff').onclick=()=>{adminOn=false;for(const k in cheat)cheat[k]=false;try{localStorage.removeItem('rock-escape-admin')}catch{}admOpen(false);admUI()};
const GIVE={coin1:()=>store.coin+=1000,coin2:()=>store.coin+=10000,skin:()=>store.skins=Object.keys(SKINS),up:()=>{for(const k in UPS)store.up[k]=5},up0:()=>store.up={},shield:()=>store.shield=3};
document.querySelectorAll('[data-give]').forEach(b=>b.onclick=()=>{if(!adminOn)return;GIVE[b.dataset.give]();keep();if(st=='menu')lobby();if($('shop').style.display=='flex')shop();audio();snd(880,1320,.18,.12,'triangle');admUI()});
document.querySelectorAll('[data-cheat]').forEach(b=>b.onclick=()=>{if(!adminOn)return;const k=b.dataset.cheat;cheat[k]=!cheat[k];admUI()});
document.querySelectorAll('[data-warp]').forEach(b=>b.onclick=()=>{if(!adminOn||st!='play'||X)return;const s=+b.dataset.warp;if(o.mode=='cart'){o.mode='run';o.vy=0}if(o.mode!='run')return;o.cheat=true;o.z=-s;o.x=center(s);o.y=height(o.x,o.z)+R+.4;o.vx=o.vy=0;o.vz=-22;o.hs.forEach((h,i)=>{h.z=o.z+45+i*2;h.x=center(-h.z)+h.off;h.dive=0;h.cool=3});pp=null;const sp2=[o.x,o.y+4,o.z+9];cam.e=sp2;cam.t=[o.x,o.y,o.z-7];$('msg').style.opacity=0;admOpen(false);pause(false)});
// 혼자하기에서만 : 같이하기는 공평하게
{const step0=P.step;P.step=(q,d,j)=>{if(adminOn&&!X&&q===o&&q.mode=='run'){q.god=cheat.god;if(cheat.god||cheat.stop||cheat.fast||cheat.fly)q.cheat=true;if(cheat.stop){for(const h of q.hs){h.wait=.05;h.v=0;h.dive=0;h.iced=true}}else for(const h of q.hs)if(h.iced){h.iced=false;h.wait=0}if(cheat.fast&&-q.vz<105)q.vz-=22*P.DT;if(cheat.fly&&j)q.air=0}return step0(q,d,j)}}
{const l0=pause;pause=v=>{l0(v);if(!v)admOpen(false);else admUI()}}
{const s0=start,b0=begin;start=()=>{admOpen(false);s0();admUI()};begin=()=>{admOpen(false);b0()}}
admUI();
