// 친구와 인터넷으로 연결 : 만날 때만 무료 PeerJS 서버를 쓰고, 그다음은 두 컴퓨터가 직접 주고받는다 (WebRTC)
const Net=(()=>{const PRE='rock-escape-v1-',ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]};
 const id=n=>{const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789',b=crypto.getRandomValues(new Uint8Array(n));return[...b].map(v=>a[v%a.length]).join('')};
 function open(host,code,on){const N={host,code,ok:false,dead:false,seen:0},me=PRE+(host?code:'G'+id(12));let ws,pc,fast,sure,beat,wait,friend=host?null:PRE+code,cid='dc_'+id(10).toLowerCase(),ice=[];
  const say=(type,payload)=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify({type,dst:friend,payload}))};
  const end=why=>{if(N.dead)return;N.dead=true;clearInterval(beat);clearTimeout(wait);try{sure&&sure.readyState=='open'&&sure.send('{"a":"bye"}')}catch{}setTimeout(()=>{try{pc&&pc.close()}catch{}},150);try{ws&&ws.close()}catch{}if(why)on.end(why)};
  const ready=()=>{if(N.ok||N.dead||!fast||!sure||fast.readyState!='open'||sure.readyState!='open')return;N.ok=true;N.seen=Date.now();clearTimeout(wait);on.open();if(ws){ws.close();ws=null}};
  const chan=c=>{if(c.label=='fast')fast=c;else sure=c;c.onopen=ready;c.onclose=()=>end('친구와 연결이 끊겼어요.');c.onmessage=e=>{if(typeof e.data!='string'||e.data.length>6000)return;let m;try{m=JSON.parse(e.data)}catch{return}if(!m||typeof m!='object')return;N.seen=Date.now();if(m.a=='bye')return end('친구가 나갔어요.');on.msg(m)};ready()};
  const peer=()=>{pc=new RTCPeerConnection(ICE);pc.onicecandidate=e=>e.candidate&&say('CANDIDATE',{candidate:e.candidate,type:'data',connectionId:cid});pc.onconnectionstatechange=()=>{if(pc.connectionState=='failed')end(N.ok?'친구와 연결이 끊겼어요.':'서로 연결하지 못했어요. 다른 와이파이에서 다시 해 보세요.')};pc.ondatachannel=e=>chan(e.channel)};
  const flush=async()=>{for(const c of ice.splice(0))try{await pc.addIceCandidate(c)}catch{}};
  const lim=(ms,why)=>{clearTimeout(wait);wait=setTimeout(()=>end(why),ms)};
  try{ws=new WebSocket(`wss://0.peerjs.com/peerjs?key=peerjs&id=${me}&token=${id(10)}&version=1.5.4`)}catch{setTimeout(()=>end('인터넷에 연결하지 못했어요.'));return N}
  lim(12000,'연결 서버가 대답하지 않아요. 잠시 뒤에 다시 해 보세요.');
  ws.onclose=ws.onerror=()=>{if(!N.ok&&!N.dead&&!(pc&&pc.connectionState=='connecting'))end('연결 서버와 끊겼어요. 다시 해 보세요.')};
  ws.onmessage=async e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(N.dead)return;const p=m.payload||{};try{
   if(m.type=='OPEN'){clearTimeout(wait);beat=setInterval(()=>ws&&ws.readyState==1&&ws.send('{"type":"HEARTBEAT"}'),5000);on.room&&on.room();if(!host){lim(20000,'방에 들어가지 못했어요. 코드를 다시 확인해 보세요.');peer();chan(pc.createDataChannel('fast',{ordered:false,maxRetransmits:0}));chan(pc.createDataChannel('sure'));await pc.setLocalDescription(await pc.createOffer());say('OFFER',{sdp:pc.localDescription,type:'data',connectionId:cid,label:cid,reliable:false,serialization:'json',browser:'chrome'})}}
   else if(m.type=='ID-TAKEN')end('이미 쓰고 있는 방 코드예요. 다시 만들어 주세요.');else if(m.type=='ERROR')end('연결 서버에 문제가 있어요. 다시 해 보세요.');
   else if(m.type=='EXPIRE'&&!host)end('그 코드의 방이 없어요. 코드를 다시 확인해 보세요.');
   else if(m.type=='OFFER'&&host&&!pc){friend=m.src;cid=p.connectionId;peer();lim(20000,'친구와 연결하지 못했어요. 방을 다시 만들어 주세요.');await pc.setRemoteDescription(p.sdp);await pc.setLocalDescription(await pc.createAnswer());say('ANSWER',{sdp:pc.localDescription,type:'data',connectionId:cid,browser:'chrome'});await flush()}
   else if(m.type=='ANSWER'&&!host&&pc){await pc.setRemoteDescription(p.sdp);await flush()}
   else if(m.type=='CANDIDATE'&&m.src==friend&&p.candidate){ice.push(p.candidate);if(pc&&pc.remoteDescription)await flush()}}catch{end('친구와 연결하지 못했어요.')}};
  N.fast=m=>{if(N.ok&&!N.dead&&fast.bufferedAmount<20000)try{fast.send(JSON.stringify(m))}catch{}};N.sure=m=>{if(N.ok&&!N.dead)try{sure.send(JSON.stringify(m))}catch{}};N.close=()=>end();return N}
 return{open,code:()=>id(5)}})();
