// =====================================================================
// 크리스마스 공장 타이쿤 · 추가 기능
//   튜토리얼 / 업적 / 일일·주간 퀘스트 / 출석 보상 / 크리스마스이브 미션
//   낮·밤 하늘 / 산타 능력(대시·자석 주머니·엘프 응원) / 시작 화면 연출
// index.html 의 게임 코드(S, SPR, sfx, SANTA 등)를 같이 써요.
// =====================================================================
(() => {
const $ = id => document.getElementById(id);
const FONT = '"Tiny5","Galmuri11",sans-serif';

// ---------------------------------------------------------------------
// 화면 요소
// ---------------------------------------------------------------------
const style = document.createElement('style');
style.textContent = `
#questBtn{position:relative}
#titleTag{font-size:13px;white-space:nowrap}
.tt1{color:#b9a9d6}.tt2{color:#4cc9f0}
.tt3,.tglow{color:#ffd166;animation:tGlow 1.2s steps(3) infinite}
.tt4{background:linear-gradient(90deg,#ff4d8d,#ffd166,#06d6a0,#4cc9f0,#c77dff,#ff4d8d);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:tRain 2s linear infinite}
@keyframes tGlow{50%{text-shadow:0 0 6px #fff3b0}}
@keyframes tRain{to{background-position:200% 0}}
#questBtn .dot{position:absolute;top:-6px;right:-6px;width:14px;height:14px;background:#e63946;border:3px solid var(--ink);border-radius:50%;display:none}
#questBtn.has .dot{display:block}
#hudTR{max-width:calc(100vw - 300px)!important}
#fxMission{position:fixed;top:70px;left:12px;padding:5px 14px;display:flex;align-items:center;gap:10px;font-weight:800;font-size:14px;z-index:3;white-space:nowrap}
#fxMission img{width:30px;height:30px}
#fxMission .mbar{width:130px;height:10px;background:#1a1230;border:2px solid var(--ink)}
#fxMission .mbar i{display:block;height:100%;background:var(--green)}
#fxMission.run{box-shadow:0 0 0 3px var(--gold),0 6px 0 3px #0008}
#fxMission .mt{color:var(--gold)}
#fxAbil{position:fixed;left:12px;bottom:12px;padding:6px;display:flex;gap:6px;z-index:3}
.abil{width:70px;text-align:center;font-size:11px;background:#1a1230;border:3px solid var(--ink);border-radius:4px;padding:4px 2px;position:relative;overflow:hidden;color:var(--muted)}
.abil b{display:block;color:var(--text);font-size:13px}
.abil kbd{font-family:inherit;color:var(--gold)}
.abil .cd{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.65)}
.abil.on{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold)}
#questModal .modal{max-width:660px}
.qtabs{display:flex;gap:6px;justify-content:center;margin-bottom:12px;flex-wrap:wrap}
.qtabs .tab{position:relative}
.qtabs .tab i{position:absolute;top:-5px;right:-5px;width:10px;height:10px;background:#e63946;border-radius:50%;border:2px solid var(--ink)}
.qrow{display:flex;align-items:center;gap:10px;background:#1a1230;border:3px solid var(--ink);border-radius:4px;padding:8px 10px;margin-bottom:8px;text-align:left;font-size:14px}
.qrow .qi{flex:1}
.qrow small{color:var(--muted)}
.qbar{height:8px;background:#0b0816;border:2px solid var(--ink);margin-top:5px}
.qbar i{display:block;height:100%;background:var(--green)}
.qrow .btn{margin:0;padding:7px 12px;font-size:14px;min-width:82px}
.qrow .btn:disabled{background:#4a3d6b;filter:none;cursor:default}
.qrow.done{opacity:.5}
.qnote{color:var(--muted);font-size:13px;margin:4px 0 10px}
.att{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0}
.attc{background:#1a1230;border:3px solid var(--ink);border-radius:4px;padding:6px 2px;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:2px}
.attc img{width:30px;height:30px}
.attc b{color:var(--gold)}
.attc.got{opacity:.4}
.attc.today{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold)}
.ach{display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:8px;text-align:left}
.achc{background:#1a1230;border:3px solid var(--ink);border-radius:4px;padding:8px;font-size:12px;display:flex;gap:8px;align-items:center}
.achc img{width:34px;height:34px;flex:none}
.achc b{color:var(--gold);font-size:14px;display:block}
.achc small{color:var(--muted)}
.achc.lock{opacity:.45}
.achc.lock img{filter:grayscale(1) brightness(.6)}
#fxToast{position:fixed;top:66px;right:12px;padding:10px 14px;display:flex;gap:10px;align-items:center;transform:translateX(140%);transition:transform .35s;z-index:6;max-width:330px;font-size:14px}
#fxToast.show{transform:none}
#fxToast img{width:42px;height:42px}
#fxToast b{color:var(--gold);display:block}
#fxTut{position:fixed;left:12px;top:70px;padding:14px 18px;width:min(400px,calc(100vw - 24px));z-index:31;text-align:left;font-size:15px;line-height:1.6;box-shadow:0 0 0 3px #ffd166,0 8px 0 3px #0008}
#fxTut .tbtns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:8px}
#tutHole{position:fixed;z-index:30;pointer-events:none;border-radius:8px;box-shadow:0 0 0 200vmax rgba(5,8,24,.66);outline:3px solid #ffd166;outline-offset:2px;animation:holeP 1s ease-in-out infinite}
#tutHole.nohole{outline:none;animation:none}
@keyframes holeP{50%{outline-color:#fff;outline-offset:5px}}
#fxTut .tstep{color:var(--gold);font-size:13px;margin-bottom:4px}
#fxTut .btn{padding:6px 14px;font-size:13px;margin:0}
#fxArrow{position:fixed;width:0;height:0;border-left:15px solid transparent;border-right:15px solid transparent;border-top:24px solid var(--gold);filter:drop-shadow(0 4px 0 #1b1424);z-index:31;pointer-events:none;animation:fxBob .5s infinite alternate}
@keyframes fxBob{to{margin-top:-12px}}
#startFx{display:block;margin:-6px auto 4px;width:380px;max-width:100%;height:96px;image-rendering:pixelated}
#startScreen h1{animation:fxTitle 2.4s ease-in-out infinite}
@keyframes fxTitle{0%,100%{transform:translateY(0) rotate(-1.2deg)}50%{transform:translateY(-6px) rotate(1.2deg)}}`;
document.head.appendChild(style);

const qb = document.createElement('button');
qb.className = 'hbtn'; qb.id = 'questBtn';
qb.innerHTML = '퀘스트<kbd>Q</kbd><span class="dot"></span>';
const tt = document.createElement('div');
tt.id = 'titleTag'; tt.className = 's';
$('hudTL').insertBefore(tt, $('hudTL').children[2]);
let lastTitle = '';
function titleUI() {
  if (!S.fx || !window.fxTitle) return;
  const t = fxTitle(), key = t.id;
  if (key === lastTitle) return;
  lastTitle = key;
  tt.className = 's tt' + t.tier;
  tt.textContent = '「' + t.text + '」';
}
$('hudTR').insertBefore(qb, $('helpBtn'));

const dom = document.createElement('div');
dom.innerHTML = `
<div id="fxMission" class="panel hidden"></div>
<div id="fxAbil" class="panel hidden">
  <div class="abil" id="abDash"><b>대시</b><kbd>Shift</kbd><div class="cd"></div></div>
  <div class="abil" id="abMag"><b>자석</b><kbd>G</kbd> <span id="abMagT">꺼짐</span><div class="cd"></div></div>
  <div class="abil" id="abCheer"><b>엘프 응원</b><kbd>R</kbd><div class="cd"></div></div>
</div>
<div class="overlay hidden" id="questModal"><div class="modal panel">
  <div class="qtabs" id="qTabs"></div>
  <div id="qBody"></div>
  <button class="btn gray" id="questClose">닫기 (Q)</button>
</div></div>
<div id="fxToast" class="panel"></div>
<div id="tutHole" class="hidden"></div>
<div id="fxTut" class="panel hidden"></div>
<div id="fxArrow" class="hidden"></div>`;
while (dom.firstElementChild) document.body.appendChild(dom.firstElementChild);
const startCv = document.createElement('canvas');
startCv.id = 'startFx'; startCv.width = 380; startCv.height = 96;
const startModal = document.querySelector('#startScreen .modal');
startModal.insertBefore(startCv, startModal.firstChild);
const sg = startCv.getContext('2d');

// ---------------------------------------------------------------------
// 날짜 · 기본 도구
// ---------------------------------------------------------------------
const pad = n => String(n).padStart(2, '0');
const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dateKey(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); };
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dateKey(d); };   // 월요일 기준
function seeded(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
const stat = k => (S.fx && S.fx.stats[k]) || 0;
const bump = (k, n = 1) => { S.fx.stats[k] = stat(k) + n; };
const income = () => Math.round(incomePerMin());
function give(n) { S.money += n; }   // 보상은 1분 수입 계산에 안 넣어요
function fxSnd(name) {
  if (!AC || !sfxOn) return;
  const t = AC.currentTime, G = sfxGain;
  if (name === 'step') noise(t, .04, .025, G, 2500);
  else if (name === 'jump') { osc(392, t, .07, 'square', .035, G); osc(587, t + .04, .09, 'square', .03, G); }
  else if (name === 'land') noise(t, .08, .05, G, 600);
  else if (name === 'dash') { noise(t, .18, .08, G, 3500); osc(300, t, .12, 'sawtooth', .02, G); }
  else if (name === 'magnet') osc(1400 + Math.random() * 300, t, .05, 'sine', .03, G);
  else if (name === 'claim') [784, 988, 1175, 1568].forEach((f, i) => osc(f, t + i * .06, .14, 'square', .035, G));
  else if (name === 'cheer') [523, 659, 784, 1047, 1319].forEach((f, i) => { osc(f, t + i * .05, .2, 'triangle', .05, G); });
}
window.fxSfx = fxSnd;

// ---------------------------------------------------------------------
// 상태
// ---------------------------------------------------------------------
function defaultFx(fresh) {
  return { tut: fresh ? 0 : -1, tutBase: {}, stats: {}, ach: {}, att: { last: '', streak: 0 },
    daily: null, weekly: null, mis: { state: 'wait', t: 120, need: 0, got: 0, diff: 1 } };
}
let giftLog = [], flyer = null, cheerCD = 0, uiT = 0, achT = 0, stepT = 0, toastQ = [], toastT = 0, qTab = 0, lastTutStep = -2;
const nightStars = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random() * .45, s: Math.random() * 6 }));

// ---------------------------------------------------------------------
// 업적
// ---------------------------------------------------------------------
const ACH = [
  { id: 'gift10',   name: '첫 배달',      desc: '선물 10개 팔기',            spr: 'giftBear',  reward: 100,  ok: () => stat('gift') >= 10 },
  { id: 'gift100',  name: '꼬마 산타',    desc: '선물 100개 팔기',           spr: 'giftTrain', reward: 500,  ok: () => stat('gift') >= 100 },
  { id: 'gift1000', name: '배달왕',       desc: '선물 1,000개 팔기',         spr: 'sleigh',    reward: 3000, ok: () => stat('gift') >= 1000 },
  { id: 'hidden1',  name: '비밀 발견',    desc: '히든 장난감 1종 찾기',      spr: 'giftStar',  reward: 300,  ok: () => Object.keys(S.found).length >= 1 },
  { id: 'hidden9',  name: '장난감 박사',  desc: '히든 장난감 9종 모두 찾기', spr: 'mech',      reward: 5000, ok: () => Object.keys(S.found).length >= 9 },
  { id: 'gold10',   name: '금빛 공장',    desc: '금색 선물 10개 팔기',       spr: 'giftGold',  reward: 800,  ok: () => stat('gold') >= 10 },
  { id: 'wrap5',    name: '포장 장인',    desc: '5겹 포장 선물 팔기',        spr: 'wrap',      reward: 1000, ok: () => stat('wrap5') >= 1 },
  { id: 'earn10k',  name: '부자 산타',    desc: '모두 합쳐 $10,000 벌기',    spr: 'coin',      reward: 1500, ok: () => stat('earn') >= 10000 },
  { id: 'elf3',     name: '엘프 마을',    desc: '엘프 집 3채 짓기',          spr: 'house',     reward: 600,  ok: () => S.count.house >= 3 },
  { id: 'elf5',     name: '숙련 엘프',    desc: '엘프 하나를 Lv 5로',        spr: 'elf',       reward: 1200, ok: () => S.grid.some(r => r.some(b => b && b.type === 'house' && elfLv(b) >= 5)) },
  { id: 'land6',    name: '거대 공장',    desc: '공장을 끝까지 넓히기',      spr: 'tree',      reward: 3000, ok: () => S.up.land >= 6 },
  { id: 'mgS',      name: 'S등급!',       desc: '미니게임에서 S등급 받기',   spr: 'giftGold',  reward: 1000, ok: () => stat('mgS') >= 1 },
  { id: 'mgAll',    name: '오락실 단골',  desc: '미니게임 4종 모두 해 보기', spr: 'deer',      reward: 800,  ok: () => ['chimney', 'stack', 'snowfight', 'runner'].every(id => stat('mg_' + id)) },
  { id: 'mis1',     name: '산타 출발!',   desc: '이브 미션 1번 성공',        spr: 'santa',     reward: 500,  ok: () => stat('mission') >= 1 },
  { id: 'gacha1',   name: '첫 뽑기',      desc: '재료 뽑기 1번 하기',        spr: 'ticket',    reward: 100,  ok: () => stat('gacha') >= 1 },
  { id: 'gLegend',  name: '전설을 손에',  desc: '전설 이상 재료 뽑기',       spr: 'lticket',   reward: 2000, ok: () => stat('gLegend') >= 1 },
  { id: 'mat25',    name: '재료 수집가',  desc: '재료 25종 모으기',          spr: 'm_ruby',    reward: 1500, ok: () => matCount() >= 25 },
  { id: 'mat50',    name: '재료 박사',    desc: '재료 50종 모두 모으기',     spr: 'm_miracle', reward: 10000, ok: () => matCount() >= 50 },
  { id: 'goblin1',  name: '고블린 사냥꾼', desc: '선물 도둑 고블린을 산타로 잡기', spr: 'bonusBox', reward: 400, ok: () => stat('goblin') >= 1 },
  { id: 'goblin10', name: '고블린 천적',   desc: '고블린 10번 잡기',          spr: 'giftGold',  reward: 3000, ok: () => stat('goblin') >= 10 },
  { id: 'mis10',    name: '크리스마스 영웅', desc: '이브 미션 10번 성공',     spr: 'santaexp',  reward: 5000, ok: () => stat('mission') >= 10 },
];
const matCount = () => Object.keys((S.gacha && S.gacha.seen) || { wood: 1 }).length;
// 칭호: 업적을 깨면 생겨요. [이름, 등급(1~4)]
const TITLES = {
  base: ['견습 산타', 1], gift10: ['새내기 배달부', 1], gift100: ['꼬마 산타', 1], gift1000: ['배달왕 산타', 3],
  hidden1: ['비밀 탐험가', 1], hidden9: ['장난감 박사', 3], gold10: ['금빛 공장장', 2], wrap5: ['포장의 달인', 2],
  earn10k: ['부자 산타', 2], elf3: ['엘프 마을 촌장', 1], elf5: ['엘프 조련사', 2], land6: ['거대 공장 사장님', 3],
  mgS: ['오락실 고수', 2], mgAll: ['오락실 단골', 1], mis1: ['출발 신호', 1], mis10: ['크리스마스 영웅', 4],
  gacha1: ['뽑기 입문', 1], gLegend: ['전설의 손', 3], mat25: ['재료 수집가', 2], mat50: ['재료 박사', 4],
  goblin1: ['고블린 사냥꾼', 1], goblin10: ['고블린 천적', 3],
};
const TIER_COL = ['', '#b9a9d6', '#4cc9f0', '#ffd166', 'rainbow'];
const hasTitle = id => id === 'base' || !!(S.fx && S.fx.ach[id]);
window.fxTitle = () => {
  const id = S.fx && hasTitle(S.fx.title) && TITLES[S.fx.title] ? S.fx.title : 'base';
  return { id, text: TITLES[id][0], tier: TITLES[id][1] };
};
const elfLv = b => Math.min(5, 1 + Math.floor((b.xp || 0) / 6));
window.fxElfLv = elfLv;
function checkAch() {
  for (const a of ACH) {
    if (S.fx.ach[a.id] || !a.ok()) continue;
    S.fx.ach[a.id] = today();
    give(a.reward);
    toast(a.spr, '업적 달성! ' + a.name, a.desc + ' · +$' + fmt(a.reward) + (TITLES[a.id] ? ' · 칭호 「' + TITLES[a.id][0] + '」' : ''));
    sfx('discover');
    save();
  }
}
function toast(spr, title, text) { toastQ.push({ spr, title, text }); }

// ---------------------------------------------------------------------
// 일일 · 주간 퀘스트 · 출석
// ---------------------------------------------------------------------
const DAILY = [
  { k: 'gift',    n: [30, 60, 100],   t: '선물 {n}개 팔기' },
  { k: 'hidden',  n: [2, 5],          t: '히든 장난감 선물 {n}개 팔기' },
  { k: 'gold',    n: [3, 8],          t: '금색 선물 {n}개 팔기' },
  { k: 'earn',    n: [1000, 3000],    t: '${n} 벌기' },
  { k: 'mg',      n: [2, 3],          t: '미니게임 {n}판 하기' },
  { k: 'mgA',     n: [1],             t: '미니게임 A등급 이상 받기' },
  { k: 'wood',    n: [5, 10],         t: '엘프가 나무 {n}번 배달하기' },
  { k: 'deer',    n: [1, 2],          t: '날아가는 루돌프 {n}번 잡기' },
  { k: 'ups',     n: [2, 3],          t: '업그레이드 {n}번 하기' },
  { k: 'place',   n: [15, 30],        t: '물건 {n}개 설치하기' },
  { k: 'mission', n: [1],             t: '이브 미션 1번 성공하기' },
  { k: 'gacha',   n: [1, 3],          t: '재료 뽑기 {n}번 하기' },
];
const WEEKLY = [
  { k: 'gift',    n: [400, 700],      t: '선물 {n}개 팔기' },
  { k: 'hidden',  n: [15, 25],        t: '히든 장난감 선물 {n}개 팔기' },
  { k: 'earn',    n: [20000, 40000],  t: '${n} 벌기' },
  { k: 'mg',      n: [12, 20],        t: '미니게임 {n}판 하기' },
  { k: 'mgS',     n: [2, 3],          t: '미니게임 S등급 {n}번 받기' },
  { k: 'mission', n: [5, 8],          t: '이브 미션 {n}번 성공하기' },
  { k: 'wood',    n: [60, 100],       t: '엘프가 나무 {n}번 배달하기' },
  { k: 'gacha',   n: [15, 25],        t: '재료 뽑기 {n}번 하기' },
];
const ATT = [{ m: 100 }, { t: 1 }, { m: 250 }, { t: 2 }, { m: 500 }, { t: 3 }, { m: 1000, L: 1 }];
const attSpr = r => r.L ? 'lticket' : r.t ? 'ticket' : 'coin';
function makeQuests(pool, key) {
  const r = seeded(key), avail = pool.slice(), out = [];
  while (out.length < 3 && avail.length) {
    const q = avail.splice(Math.floor(r() * avail.length), 1)[0];
    const n = q.n[Math.floor(r() * q.n.length)];
    out.push({ k: q.k, n, text: q.t.replace('{n}', fmt(n)), base: stat(q.k), claimed: false });
  }
  return out;
}
function ensureQuests() {
  const d = today(), w = weekKey();
  if (!S.fx.daily || S.fx.daily.key !== d) S.fx.daily = { key: d, list: makeQuests(DAILY, 'd' + d) };
  if (!S.fx.weekly || S.fx.weekly.key !== w) S.fx.weekly = { key: w, list: makeQuests(WEEKLY, 'w' + w) };
}
const prog = q => Math.max(0, Math.min(q.n, stat(q.k) - q.base));
const qReward = weekly => weekly ? Math.max(800, income() * 6) : Math.max(150, Math.round(income() * 1.5));
const attScale = () => Math.max(1, income() / 100);
const attCan = () => S.fx.att.last !== today();
const attDay = () => attCan() ? (S.fx.att.last === yesterday() ? S.fx.att.streak % 7 + 1 : 1) : S.fx.att.streak;
// 몇 주째 연속인지: 7일을 다 채우고 다음 날도 오면 주차 +1, 하루라도 빠지면 1주차
const attWeek = () => {
  const a = S.fx.att, w = a.week || 1;
  if (!attCan()) return w;
  if (a.last !== yesterday()) return 1;
  return a.streak === 7 ? w + 1 : w;
};
const weekMul = w => Math.min(3, 1 + .5 * (w - 1));
function attGift(day, w) {
  const r = ATT[day - 1], k = weekMul(w) * (window.xIsXmas && xIsXmas() ? 2 : 1);
  return { m: r.m ? Math.round(r.m * k * attScale()) : 0, t: r.t ? Math.round(r.t * k) : 0, L: r.L ? Math.max(1, Math.floor(k)) : 0 };
}
const giftText = g => [g.m ? '$' + fmt(g.m) : '', g.t ? '뽑기권 ' + g.t + '장' : '', g.L ? '전설 확정권 ' + g.L + '장' : ''].filter(Boolean).join(' + ');
function claimQuest(weekly, i) {
  const q = (weekly ? S.fx.weekly : S.fx.daily).list[i];
  if (!q || q.claimed || prog(q) < q.n) return;
  q.claimed = true;
  const r = qReward(weekly);
  give(r); fxSnd('claim');
  if (weekly && window.gachaAddTickets) gachaAddTickets(2);
  banner((weekly ? '주간' : '일일') + ' 퀘스트 완료! +$' + fmt(r) + (weekly ? ' + 뽑기권 2장' : ''));
  save(); renderQuest();
}
function claimAtt() {
  if (!attCan()) return;
  const day = attDay(), w = attWeek(), gift = attGift(day, w);
  S.fx.att = { last: today(), streak: day, week: w };
  give(gift.m);
  if ((gift.t || gift.L) && window.gachaAddTickets) gachaAddTickets(gift.t, gift.L);
  fxSnd('claim');
  banner(w + '주차 출석 ' + day + '일째! ' + giftText(gift), true);
  save(); renderQuest();
}
function claimable() {
  if (!S.fx) return false;
  return attCan() || [S.fx.daily, S.fx.weekly].some(g => g && g.list.some(q => !q.claimed && prog(q) >= q.n));
}

function renderQuest() {
  if ($('questModal').classList.contains('hidden') || !S.fx) return;
  ensureQuests();
  const dot = on => on ? '<i></i>' : '';
  const qDone = g => g.list.some(q => !q.claimed && prog(q) >= q.n);
  $('qTabs').innerHTML = ['출석', '일일', '주간', '업적', '칭호'].map((n, i) =>
    `<button class="tab ${i === qTab ? 'sel' : ''}" data-qt="${i}">${n}${dot([attCan(), qDone(S.fx.daily), qDone(S.fx.weekly), false, false][i])}</button>`).join('');
  let h = '';
  if (qTab === 0) {
    const day = attDay(), can = attCan(), w = attWeek();
    h += `<h3>출석 보상 · ${w}주차 <span style="color:var(--green)">(보상 ×${weekMul(w)})</span></h3>
      <p class="qnote">매일 한 번! 7일을 다 채우면 다음 주차로 넘어가고 보상이 커져요 (최대 ×3).<br>하루라도 빠지면 1주차 1일째부터 다시 시작해요.</p><div class="att">`;
    for (let i = 1; i <= 7; i++) {
      const cls = i < day || (i === day && !can) ? 'got' : i === day ? 'today' : '', gf = attGift(i, w);
      h += `<div class="attc ${cls}"><span>${i}일</span><img src="${SPR[attSpr(ATT[i - 1])].url}" alt=""><b>${giftText(gf).replace(' + ', '<br>+ ')}</b></div>`;
    }
    h += `</div><button class="btn" data-att="1" ${can ? '' : 'disabled'}>${can ? day + '일째 보상 받기' : '오늘은 이미 받았어요'}</button>`;
  } else if (qTab === 1 || qTab === 2) {
    const weekly = qTab === 2, g = weekly ? S.fx.weekly : S.fx.daily;
    h += `<h3>${weekly ? '주간' : '일일'} 퀘스트</h3><p class="qnote">${weekly ? '매주 월요일에 바뀌어요' : '매일 자정에 바뀌어요'} · 보상 $${fmt(qReward(weekly))}${weekly ? ' + 뽑기권 2장' : ''} (공장이 클수록 커져요)</p>`;
    g.list.forEach((q, i) => {
      const p = prog(q), ok = p >= q.n;
      h += `<div class="qrow ${q.claimed ? 'done' : ''}"><div class="qi">${q.text}<br><small>${fmt(p)} / ${fmt(q.n)}</small>
        <div class="qbar"><i style="width:${p / q.n * 100}%"></i></div></div>
        <button class="btn" data-q="${weekly ? 'w' : 'd'}${i}" ${ok && !q.claimed ? '' : 'disabled'}>${q.claimed ? '완료' : ok ? '받기' : '진행 중'}</button></div>`;
    });
  } else if (qTab === 4) {
    const cur = fxTitle().id, ids = Object.keys(TITLES), have = ids.filter(hasTitle).length;
    h += `<h3>칭호 ${have} / ${ids.length}</h3><p class="qnote">업적을 깨면 칭호가 생겨요. 고른 칭호는 왼쪽 위와 산타 머리 위에 보여요</p><div class="ach">`;
    for (const id of ids) {
      const [name, tier] = TITLES[id], got = hasTitle(id), col = tier === 4 ? '#ff8fd8' : TIER_COL[tier];
      const ach = ACH.find(a => a.id === id);
      h += `<div class="achc ${got ? '' : 'lock'}" style="flex-direction:column;align-items:flex-start;gap:4px">
        <b style="color:${col}" class="${tier >= 3 && got ? 'tglow' : ''}">${'★'.repeat(tier)} ${name}</b>
        <small>${id === 'base' ? '처음부터 있어요' : ach ? ach.desc : ''}</small>
        ${got ? `<button class="btn ${id === cur ? 'gray' : ''}" data-title="${id}" style="margin:0;padding:4px 10px;font-size:12px" ${id === cur ? 'disabled' : ''}>${id === cur ? '다는 중' : '달기'}</button>` : '<small>잠김</small>'}</div>`;
    }
    h += '</div>';
  } else {
    const n = ACH.filter(a => S.fx.ach[a.id]).length;
    h += `<h3>업적 ${n} / ${ACH.length}</h3><p class="qnote">달성하면 자동으로 보상을 받아요</p><div class="ach">`;
    for (const a of ACH) {
      const got = S.fx.ach[a.id];
      h += `<div class="achc ${got ? '' : 'lock'}"><img src="${SPR[a.spr].url}" alt=""><div><b>${a.name}</b><small>${a.desc}<br>$${fmt(a.reward)}</small></div></div>`;
    }
    h += '</div>';
  }
  $('qBody').innerHTML = h;
}
function toggleQuest(open) {
  const m = $('questModal');
  const show = open === undefined ? m.classList.contains('hidden') : open;
  m.classList.toggle('hidden', !show);
  if (show) { if (attCan()) qTab = 0; renderQuest(); }
}
$('questBtn').onclick = () => { if (S.running) toggleQuest(); };
$('questClose').onclick = () => toggleQuest(false);
$('questModal').addEventListener('click', e => {
  const t = e.target.closest('button');
  if (e.target.id === 'questModal') return toggleQuest(false);
  if (!t) return;
  if (t.dataset.qt) { qTab = +t.dataset.qt; renderQuest(); }
  else if (t.dataset.att) claimAtt();
  else if (t.dataset.q) claimQuest(t.dataset.q[0] === 'w', +t.dataset.q.slice(1));
  else if (t.dataset.title) { S.fx.title = t.dataset.title; fxSnd('claim'); save(); renderQuest(); titleUI(); }
});

// ---------------------------------------------------------------------
// 크리스마스이브 미션 (3분 안에 선물 N개)
// ---------------------------------------------------------------------
function updateMission(dt) {
  const m = S.fx.mis;
  if (S.fx.tut >= 0) return;
  m.t -= dt;
  if (m.state === 'wait' && m.t <= 0) {
    const rate = giftLog.filter(t => S.clock - t < 60).length;
    Object.assign(m, { state: 'run', t: 180, got: 0, need: Math.max(8, Math.round(Math.max(rate, 3) * 3 * m.diff)) });
    banner('이브 미션! 3분 안에 선물 ' + m.need + '개를 썰매에 실어요', true);
    sfx('event');
  } else if (m.state === 'run') {
    if (m.got >= m.need) {
      const r = Math.max(300, income() * 4);
      give(r); bump('mission');
      Object.assign(m, { state: 'wait', t: 150, diff: Math.min(2.5, m.diff * 1.1) });
      flyer = { t: 0, trail: [] };
      banner('산타 출발! 이브 미션 성공 +$' + fmt(r), true);
      sfx('discover'); save();
    } else if (m.t <= 0) {
      Object.assign(m, { state: 'wait', t: 150, diff: Math.max(.5, m.diff * .85) });
      banner('산타가 기다리다 그냥 출발했어요... 다음엔 꼭 성공!');
      sfx('error');
    }
  }
}
function missionUI() {
  const el = $('fxMission'), m = S.fx && S.fx.mis;
  const show = S.running && m && S.fx.tut < 0;
  el.classList.toggle('hidden', !show);
  if (!show) return;
  const tm = Math.max(0, Math.ceil(m.t)), mmss = Math.floor(tm / 60) + ':' + pad(tm % 60);
  el.classList.toggle('run', m.state === 'run');
  el.innerHTML = m.state === 'run'
    ? `<img src="${SPR.sleigh.url}" alt=""><span>산타 출발까지 <span class="mt">${mmss}</span></span><div class="mbar"><i style="width:${Math.min(100, m.got / m.need * 100)}%"></i></div><span>${m.got} / ${m.need}</span>`
    : `<img src="${SPR.sleigh.url}" alt=""><span>다음 이브 미션까지 ${mmss}</span>`;
}

// ---------------------------------------------------------------------
// 튜토리얼
// ---------------------------------------------------------------------
function anyB(fn) { for (let y = 0; y < WROWS; y++) for (let x = 0; x < WCOLS; x++) { const b = S.grid[y][x]; if (b && fn(b, x, y)) return true; } return false; }
function elTop(el) { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top } : null; }
function toolTarget(id) {
  const btn = document.querySelector(`#toolRow .tool[data-id="${id}"]`);
  if (btn) return elTop(btn);
  const ti = TABS.findIndex(t => t.tools.includes(id));
  return elTop(document.querySelectorAll('#tabs .tab')[ti]);
}
function sleighTarget() {
  let p = null;
  anyB((b, x, y) => { if (b.type === 'sleigh') { p = { x: (x * T + T / 2 - cam.x) * cam.z + W / 2, y: (y * T - cam.y) * cam.z + H / 2 - 4 }; return true; } });
  return p;
}
// ----- 스포트라이트 튜토리얼: 누를 곳만 밝고 나머지는 어둡게 -----
const mob = () => window.xDevice && xDevice() === 'mobile';
function elRect(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width && r.height ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
}
const byId = id => elRect($(id));
function toolRect(id) {
  const btn = document.querySelector(`#toolRow .tool[data-id="${id}"]`);
  if (btn && elRect(btn)) return elRect(btn);
  const ti = TABS.findIndex(t => t.tools.includes(id));
  return elRect(document.querySelectorAll('#tabs .tab')[ti]);
}
const tabRect = i => elRect(document.querySelectorAll('#tabs .tab')[i]);
function worldRect(x0, y0, x1, y1) {
  const a = { x: (x0 * T - cam.x) * cam.z + W / 2, y: (y0 * T - cam.y) * cam.z + H / 2 };
  const b = { x: (x1 * T - cam.x) * cam.z + W / 2, y: (y1 * T - cam.y) * cam.z + H / 2 };
  return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
}
function findB(fn) { let r = null; anyB((b, x, y) => { if (fn(b, x, y)) { r = { b, x, y }; return true; } }); return r; }
const sleighRect = () => { const s = findB(b => b.type === 'sleigh'); return s ? worldRect(s.x - .2, s.y - .2, s.x + 1.2, s.y + 1.2) : null; };
const factoryRect = () => { const b = bounds(); return worldRect(b.x0, b.y0, b.x1, b.y1); };
const fedToy = () => findB((b, x, y) => b.type === 'toy' && DIRS.some(d => { const n = getB(x - d[0], y - d[1]); return n && n.type === 'src' && feeds(x - d[0], y - d[1], x, y); }));
const placeTip = () => mob() ? '(빈 칸을 <b>한 번 탭</b>해서 고르고, <b>한 번 더 탭</b>하면 설치돼요)' : '(원하는 칸을 <b>클릭</b>하면 설치돼요)';
const ensureTab = i => { if (tab !== i) setTab(i); };
const TUT = [
  // ---------- 시작 ----------
  { text: '<b>크리스마스 공장 타이쿤</b>에 온 걸 환영해요!<br>레일과 기계로 <b>자동 선물 공장</b>을 만들어 돈을 버는 게임이에요.<br>필요한 건 전부 하나씩 알려 줄게요.', next: true },
  { text: '여기는 <b>내 정보</b>예요. 닉네임, <b>돈</b>, 판 선물 개수, 단 <b>칭호</b>가 보여요.', target: () => byId('hudTL'), next: true },
  // ---------- 공장 만들기 (직접 해 보기) ----------
  { text: '먼저 <b>나무 상자</b>를 골라 보세요.<br>상점에서 살 수 있는 유일한 재료 상자예요.', target: () => toolRect('src_wood'), before: () => ensureTab(0), done: () => tool === 'src_wood' || anyB(b => b.type === 'src') },
  { text: () => '<b>갈색 공장 바닥</b>에 나무 상자를 놓아요. 노란 화살표 쪽으로 나무가 나와요.<br>' + placeTip(), target: factoryRect, done: () => anyB(b => b.type === 'src') },
  { text: '이번엔 <b>장난감 기계</b>를 골라요. 재료가 들어가면 장난감이 나와요.', target: () => toolRect('toy'), before: () => ensureTab(0), done: () => tool === 'toy' || !!fedToy() },
  { text: () => '상자의 <b>화살표가 가리키는 칸</b>에 장난감 기계를 놓아요.<br>' + placeTip(),
    target: () => { const s = findB(b => b.type === 'src'); if (!s) return factoryRect(); const d = DIRS[s.b.dir]; return worldRect(s.x - .3, s.y - .3, s.x + 1.3 + Math.max(0, d[0]), s.y + 1.3 + Math.max(0, d[1])); }, done: () => !!fedToy() },
  { text: () => mob() ? '놓인 물건은 <b>탭해서 고른 뒤</b> 오른쪽 <b>방향 돌리기</b> 버튼으로 돌려요.<br>기계와 상자는 대각선까지 8방향으로 돌아가요.' : '놓인 물건은 <b>클릭</b>하거나, 마우스를 올리고 <b>R</b> 키를 누르면 돌아가요.<br>이 버튼(R)은 다음에 놓을 방향을 바꿔요. 기계는 대각선까지 8방향!',
    target: () => mob() ? elRect(document.querySelector('#buildPad [data-b="rot"]')) || byId('rotBtn') : byId('rotBtn'), next: true },
  { text: '<b>레일</b>을 골라요. 물건을 옮겨 주는 컨베이어 벨트예요.', target: () => toolRect('conv'), before: () => ensureTab(0), done: () => tool === 'conv' || stat('sold') > (S.fx.tutBase.sold || 0) },
  { text: '장난감 기계 앞에서 <b>빨간 썰매</b>까지 <b>드래그</b>해서 레일을 이어요.<br>꺾으면 곡선 레일이 돼요. 장난감이 썰매에 닿으면 팔려요!',
    target: () => { const t = fedToy(), s = findB(b => b.type === 'sleigh'); if (!t || !s) return factoryRect(); return worldRect(Math.min(t.x, s.x) - .3, Math.min(t.y, s.y) - .3, Math.max(t.x, s.x) + 1.3, Math.max(t.y, s.y) + 1.3); },
    done: () => stat('sold') > (S.fx.tutBase.sold || 0) },
  { text: '<b>레일 장치</b> 탭을 눌러요. 레일 위에 얹는 장치들이 있어요.', target: () => tabRect(1), done: () => tab === 1 || anyB(b => b.over === 'wrap') },
  { text: '<b>포장 기계</b>를 골라요. 장난감을 선물로 포장하면 훨씬 비싸요!', target: () => toolRect('wrap'), before: () => ensureTab(1), done: () => tool === 'wrap' || anyB(b => b.over === 'wrap') },
  { text: () => '<b>레일 위</b>에 포장 기계를 놓아요.<br>' + placeTip(), target: () => { const c = findB(b => b.type === 'conv'); return c ? worldRect(c.x - 2, c.y - 1, c.x + 3, c.y + 2) : factoryRect(); }, done: () => anyB(b => b.over === 'wrap') },
  { text: '포장된 선물이 <b>썰매</b>에 도착할 때까지 기다려요!', target: sleighRect, done: () => stat('gift') > (S.fx.tutBase.gift || 0), reward: true },
  // ---------- 설치할 수 있는 것들 ----------
  { text: '<b>포장 기계</b>를 여러 번 지나가면 <b>여러 겹 포장</b>! 한 겹마다 값 +50% (최대 5겹)<br><b>페인트 기계</b>는 선물을 금색으로 칠해서 값이 2배예요.', target: () => toolRect('paint'), before: () => ensureTab(1), next: true },
  { text: '<b>보너스 상자</b>: 선물을 받아 팔고, 10개마다 받은 값의 절반을 보너스로 줘요.', target: () => toolRect('bonus'), before: () => ensureTab(1), next: true },
  { text: '<b>합성 기계</b>: 업그레이드의 <b>합성 연구</b>($600) 후에 쓸 수 있어요.<br>장난감 2개, 또는 나무·털실·금속 중 2개를 넣으면 <b>비밀 장난감</b>이 나와요!', target: () => toolRect('comb'), before: () => ensureTab(0), next: true },
  { text: '<b>썰매</b>를 더 놓으면 파는 곳이 늘어나요. 기계 하나에 상자를 여러 개 붙이면 <b>설치한 순서대로</b> 돌아가며 들어가요.', target: () => toolRect('sleigh'), before: () => ensureTab(0), next: true },
  { text: '<b>엘프 집</b>: 엘프가 공장 밖 트리를 베어 가까운 <b>나무 상자</b>에 넣어 줘요.<br>일할수록 <b>레벨업</b>해서 빨라져요 (최대 Lv5).', target: () => toolRect('house'), before: () => ensureTab(0), next: true },
  { text: () => '<b>철거</b>: 고른 뒤 물건을 누르면 지워지고 반값을 돌려받아요.' + (mob() ? '' : '<br>PC에서는 <b>우클릭</b>으로도 바로 철거해요.'), target: () => toolRect('del'), before: () => ensureTab(0), next: true },
  { text: '<b>내 재료</b> 탭: 뽑기로 얻은 재료 상자를 여기서 꺼내 놓아요.<br>철거하면 다시 보관함으로 돌아와요.', target: () => tabRect(2), next: true },
  { text: '도구창이 화면을 가리면 이 버튼으로 <b>접었다 펼</b> 수 있어요.', target: () => byId('tbTgl'), next: true },
  // ---------- 위쪽 메뉴 ----------
  { text: '<b>업그레이드</b>: 레일 속도 · 재료 생산 · 기계 속도 · 선물 가격 · <b>공장 넓히기</b> · 합성 연구', target: () => byId('upBtn'), next: true },
  { text: '<b>재료 뽑기</b>: 재료 49종, 7등급(일반 ~ 크리스마스 기적)!<br>날마다 바뀌는 <b>오늘의 픽업</b>, 하루 한 번 <b>할인 뽑기</b>, 100번 뽑으면 전설 이상 확정이에요.', target: () => byId('gachaBtn'), next: true },
  { text: '<b>퀘스트</b>: 매일 <b>출석 보상</b>(7일 연속이면 주차 보너스), <b>일일·주간 퀘스트</b>, <b>업적</b>, 달 수 있는 <b>칭호</b>가 있어요.<br>받을 게 있으면 빨간 점이 떠요.', target: () => byId('questBtn'), next: true },
  { text: '<b>장난감 도감</b>: 만든 장난감과 아직 못 찾은 <b>히든 장난감 9종</b>을 볼 수 있어요.', target: () => byId('bookBtn'), next: true },
  { text: '<b>만드는 법</b>: 조작법과 기능 설명을 언제든 다시 볼 수 있어요. 이 튜토리얼도 여기서 다시 볼 수 있어요!', target: () => byId('helpBtn'), next: true },
  { text: '<b>음악</b>과 <b>효과음</b>을 켜고 꺼요.', target: () => { const a = byId('musicBtn'), b = byId('sfxBtn'); return a && b ? { x: a.x, y: Math.min(a.y, b.y), w: b.x + b.w - a.x, h: Math.max(a.h, b.h) } : a; }, next: true },
  { text: '<b>설정</b>: 소리 크기, 화면 흔들림·낮밤·눈 끄기, <b>PC / 모바일</b> 바꾸기,<br>다른 컴퓨터로 옮기는 <b>저장 코드</b>, 로그아웃이 있어요.', target: () => byId('setBtn'), next: true },
  { text: '<b>새로 시작</b>: 공장을 처음부터 다시 해요. (한 번 더 물어보니까 안심!)', target: () => byId('resetBtn'), next: true },
  { text: '위쪽 메뉴도 <b>접었다 펼</b> 수 있어요.', target: () => byId('menuTgl'), next: true },
  { text: '왼쪽 알림(이브 미션 · 이벤트)도 여기서 <b>접었다 펼</b> 수 있어요.', target: () => byId('evTgl'), next: true },
  // ---------- 더 벌기 ----------
  { text: '<b>이브 미션</b>: 2분 30초마다 왼쪽 위에 "3분 안에 선물 N개" 미션이 떠요.<br>성공하면 산타 썰매가 하늘로 날아가며 큰 보상! 실패해도 잃는 건 없어요.', next: true },
  { text: '<b>돌아다니기 모드</b>: 산타를 직접 움직여요. 다시 누르면 설치 모드로 돌아와요.', target: () => mob() ? elRect(document.querySelector('#buildPad [data-b="walk"]')) || byId('modeBtn') : byId('modeBtn'), next: true },
  { text: () => mob()
      ? '돌아다니기 모드 조작: 왼쪽 <b>조이스틱</b>으로 이동, <b>점프</b>로 레일·울타리 넘기,<br><b>들기/놓기</b>로 물건 옮기기, <b>대시</b>, <b>자석</b>(근처 선물을 모아 썰매 옆에서 +20%), <b>엘프 응원</b>(10초 기계 2배)'
      : '돌아다니기 모드 조작: <b>WASD</b> 이동 · <b>스페이스</b> 점프(레일·울타리 넘기) · <b>E</b> 들기/놓기<br><b>Shift</b> 대시 · <b>G</b> 자석 주머니(근처 선물을 모아 썰매 옆에서 +20%) · <b>R</b> 엘프 응원(10초 기계 2배)', next: true },
  { text: '<b>오락실</b>: 산타로 걸어가서 <b>E</b>(또는 건물 클릭)! 미니게임 4종의 점수 등급만큼 돈을 받아요.', target: () => worldRect(31.6, 8.4, 34.4, 11.2), next: true },
  { text: '<b>선물 도둑 고블린</b>이 가끔 레일 위 선물을 훔쳐 달아나요!<br>산타로 부딪히면 되찾고 보너스, 클릭하면 쫓아내요.<br>하늘을 나는 <b>루돌프</b>를 클릭해도 보너스!', next: true },
  { text: '8분마다 <b>낮과 밤</b>이 바뀌고, <b>12월 24~25일</b>엔 크리스마스 이벤트(선물 값 2배 · 특별 픽업)가 열려요.', next: true },
  { text: '튜토리얼 끝! 이제 공장을 크게 키워 보세요.<br>모르는 게 있으면 언제든 <b>만드는 법</b>을 열어요.', next: true, last: true },
];
let tutRect = null;
function tutEnd(skipped) {
  const f = S.fx;
  f.tut = -1; lastTutStep = -2;
  $('fxTut').classList.add('hidden'); $('fxArrow').classList.add('hidden'); $('tutHole').classList.add('hidden');
  if (!skipped && !f.tutDone) { f.tutDone = true; toast('giftGold', '튜토리얼 완료!', '퀘스트(Q)와 뽑기(P)도 해 보세요'); }
  save();
}
window.fxStartTutorial = () => {
  if (!S.running || !S.fx) return;
  ['helpModal', 'setModal', 'questModal', 'upPanel', 'bookModal'].forEach(id => $(id) && $(id).classList.add('hidden'));
  if (mode !== 'build') setMode('build');
  if (window.xUnfoldAll) xUnfoldAll();
  S.fx.tut = 0; S.fx.tutBase = { sold: stat('sold'), gift: stat('gift') }; lastTutStep = -2;
};
function tutAdvance() {
  const f = S.fx, st = TUT[f.tut];
  if (st.reward && !f.tutReward) { f.tutReward = true; give(200); banner('공장 완성! 튜토리얼 보상 +$200', true); }
  fxSnd('claim');
  f.tut++;
  f.tutBase = { sold: stat('sold'), gift: stat('gift') };
  if (f.tut >= TUT.length) tutEnd(false);
}
function tutUpdate() {
  const box = $('fxTut'), arrow = $('fxArrow'), hole = $('tutHole'), f = S.fx;
  const active = S.running && f && f.tut >= 0 && mode === 'build' && $('startScreen').classList.contains('hidden') && $('loginScreen').classList.contains('hidden');
  box.classList.toggle('hidden', !active); hole.classList.toggle('hidden', !active);
  if (!active) { arrow.classList.add('hidden'); return; }
  if (f.tut >= TUT.length) { tutEnd(false); return; }
  const st = TUT[f.tut];
  if (st.done && st.done()) { tutAdvance(); return; }
  if (lastTutStep !== f.tut) {
    lastTutStep = f.tut;
    if (st.before) st.before();
    const txt = typeof st.text === 'function' ? st.text() : st.text;
    box.innerHTML = `<div class="tstep">튜토리얼 ${f.tut + 1} / ${TUT.length}${st.done ? ' · 직접 해 보세요' : ''}</div><div>${txt}</div>
      <div class="tbtns">${st.next ? `<button class="btn alt" id="tutNext">${st.last ? '끝내기' : '다음 ▶'}</button>` : ''}<button class="btn gray" id="tutSkip">튜토리얼 건너뛰기</button></div>`;
    if (st.next) $('tutNext').onclick = () => tutAdvance();
    $('tutSkip').onclick = () => tutEnd(true);
  }
  // 밝게 비출 곳
  const r = st.target ? st.target() : null, pad = 6;
  if (r) { hole.style.left = (r.x - pad) + 'px'; hole.style.top = (r.y - pad) + 'px'; hole.style.width = (r.w + pad * 2) + 'px'; hole.style.height = (r.h + pad * 2) + 'px'; hole.classList.remove('nohole'); }
  else { hole.style.left = (W / 2) + 'px'; hole.style.top = (H / 2) + 'px'; hole.style.width = '0px'; hole.style.height = '0px'; hole.classList.add('nohole'); }
  // 설명 상자 위치: 비춘 곳 위나 아래, 없으면 가운데
  const bw = box.offsetWidth, bh = box.offsetHeight;
  let bx, by;
  if (!r) { bx = W / 2 - bw / 2; by = H / 2 - bh / 2; }
  else {
    bx = r.x + r.w / 2 - bw / 2;
    by = r.y + r.h / 2 > H / 2 ? r.y - pad - bh - 26 : r.y + r.h + pad + 26;
    if (by < 8) by = Math.min(H - bh - 8, r.y + r.h + pad + 26);
    if (by + bh > H - 8) by = Math.max(8, r.y - pad - bh - 26);
  }
  bx = Math.max(8, Math.min(W - bw - 8, bx)); by = Math.max(8, Math.min(H - bh - 8, by));
  // 설명 상자가 비춘 곳을 가리면 옆으로 비켜요 (좁은 휴대폰 화면)
  if (r && bx < r.x + r.w + pad && bx + bw > r.x - pad && by < r.y + r.h + pad && by + bh > r.y - pad) {
    const leftX = r.x - pad - bw - 14, rightX = r.x + r.w + pad + 14;
    if (leftX >= 8) bx = leftX; else if (rightX + bw <= W - 8) bx = rightX;
    by = Math.max(8, Math.min(H - bh - 8, r.y + r.h / 2 - bh / 2));
  }
  box.style.left = Math.round(bx) + 'px';
  box.style.top = Math.round(by) + 'px';
  // 직접 해야 하는 단계엔 화살표
  const showArrow = !!(r && st.done);
  arrow.classList.toggle('hidden', !showArrow);
  if (showArrow) {
    const below = r.y + r.h / 2 > H / 2;
    arrow.style.left = (r.x + r.w / 2 - 15) + 'px';
    arrow.style.top = (below ? r.y - pad - 30 : r.y + r.h + pad + 6) + 'px';
    arrow.style.transform = below ? '' : 'rotate(180deg)';
  }
}
function burstScreen() { if (typeof sfx === 'function') sfx('buy'); }

// ---------------------------------------------------------------------
// 산타 능력
// ---------------------------------------------------------------------
const pulls = [];   // 산타 능력 값(SANTA.dashT 등)은 게임 시작할 때 채워요
function dash() {
  if (SANTA.dashCD > 0) return;
  SANTA.dashT = .22; SANTA.dashCD = 3;
  burst(SANTA.x, SANTA.y + 8, '#ffffff', 10); fxSnd('dash');
}
function cheer() {
  if (cheerCD > 0) return;
  S.cheer = 10; cheerCD = 60;
  banner('엘프 응원! 10초 동안 모든 기계가 2배 빨라져요', true);
  fxSnd('cheer');
  anyB((b, x, y) => { if (b.type === 'toy' || b.type === 'comb' || b.type === 'house') { const [cx, cy] = tc(x, y); burst(cx, cy, '#2fa860', 8); burst(cx, cy, '#ffd166', 6); } });
}
function updateAbilities(dt) {
  SANTA.dashT = Math.max(0, SANTA.dashT - dt); SANTA.dashCD = Math.max(0, SANTA.dashCD - dt);
  cheerCD = Math.max(0, cheerCD - dt);
  if (S.cheer > 0) S.cheer = Math.max(0, S.cheer - dt);
  for (const p of pulls) p.t += dt * 4;
  for (let i = pulls.length - 1; i >= 0; i--) if (pulls[i].t >= 1) pulls.splice(i, 1);
  if (mode !== 'walk') return;
  // 발소리
  if (SANTA.walk > 0 && SANTA.z <= 0 && (stepT -= dt) <= 0) { stepT = SANTA.dashT > 0 ? .1 : .27; fxSnd('step'); }
  if (SANTA.dashT > 0 && Math.random() < dt * 40) burst(SANTA.x, SANTA.y + 12, '#dfe8f5', 1);
  // 자석 주머니: 가까운 레일 위 선물을 끌어와요
  if (SANTA.magnet && SANTA.bag.length < 12) {
    const c = { x: Math.floor(SANTA.x / T), y: Math.floor(SANTA.y / T) };
    for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) {
      const b = getB(x, y);
      if (!b || b.type !== 'conv' || !b.item || b.item.kind !== 'gift' || SANTA.bag.length >= 12) continue;
      const [cx, cy] = tc(x, y);
      if (Math.hypot(cx - SANTA.x, cy - SANTA.y) > T * 2.3) continue;
      SANTA.bag.push(b.item); b.item = null;
      pulls.push({ x: cx, y: cy, t: 0, spr: TOYS[SANTA.bag[SANTA.bag.length - 1].type].gift });
      fxSnd('magnet');
    }
  }
  // 썰매·보너스 상자 옆에 가면 주머니를 비워요 (+20%)
  if (SANTA.bag.length) {
    let tgt = null;
    anyB((b, x, y) => {
      if (b.type !== 'sleigh' && b.type !== 'bonus') return false;
      const [cx, cy] = tc(x, y);
      if (Math.hypot(cx - SANTA.x, cy - SANTA.y) < T * 1.5) { tgt = { b, x, y }; return true; }
    });
    if (tgt) {
      let sum = 0;
      for (const it of SANTA.bag) sum += sell(it, tgt.x, tgt.y) || 0;
      const bonus = Math.round(sum * .2), [cx, cy] = tc(tgt.x, tgt.y);
      give(bonus);
      floatText(cx, cy - 46, '주머니 ' + SANTA.bag.length + '개 · 보너스 +$' + fmt(bonus), '#06d6a0');
      burst(cx, cy, '#ffd166', 24);
      SANTA.bag = []; fxSnd('claim');
    }
  }
}
function abilUI() {
  const show = S.running && mode === 'walk';
  $('fxAbil').classList.toggle('hidden', !show);
  if (!show) return;
  const cdH = (id, left, total) => { $(id).querySelector('.cd').style.height = (left / total * 100) + '%'; };
  cdH('abDash', SANTA.dashCD, 3); cdH('abCheer', cheerCD, 60); cdH('abMag', 0, 1);
  $('abMag').classList.toggle('on', SANTA.magnet);
  $('abCheer').classList.toggle('on', S.cheer > 0);
  $('abMagT').textContent = SANTA.magnet ? '켜짐 ' + SANTA.bag.length + '/12' : '꺼짐';
}

// ---------------------------------------------------------------------
// 그리기: 세계 위 (자석 끌림, 엘프 응원) / 화면 위 (낮·밤, 미션 썰매)
// ---------------------------------------------------------------------
window.fxDrawWorld = ts => {
  if (!S.fx) return;
  if (window.xDrawWorld) xDrawWorld(ts);
  if (mode === 'walk' && SANTA.placed) {
    const ti = fxTitle(), col = ti.tier === 4 ? `hsl(${(ts * 120) % 360},90%,65%)` : TIER_COL[ti.tier];
    ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ty = SANTA.y - 46 - SANTA.z * .25 - (SANTA.carry ? 22 : 0);
    ctx.lineWidth = 4; ctx.strokeStyle = K; ctx.strokeText(ti.text, SANTA.x, ty);
    ctx.fillStyle = col; ctx.fillText(ti.text, SANTA.x, ty);
    if (ti.tier >= 3 && Math.random() < .3) { ctx.fillStyle = '#fff'; ctx.fillRect(SANTA.x + (Math.random() - .5) * 60, ty + (Math.random() - .5) * 10, 2, 2); }
  }
  for (const p of pulls) {
    const x = p.x + (SANTA.x - p.x) * p.t, y = p.y + (SANTA.y - 20 - p.y) * p.t;
    spr(p.spr, x, y, 22 * (1 - p.t * .5));
  }
  if (mode === 'walk' && SANTA.magnet) {
    ctx.strokeStyle = `rgba(76,201,240,${.25 + .15 * Math.sin(ts * 6)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(SANTA.x, SANTA.y, T * 2.3, 0, Math.PI * 2); ctx.stroke();
    if (SANTA.bag.length) {
      ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = K; ctx.strokeText('주머니 ' + SANTA.bag.length, SANTA.x, SANTA.y + 30);
      ctx.fillStyle = '#4cc9f0'; ctx.fillText('주머니 ' + SANTA.bag.length, SANTA.x, SANTA.y + 30);
    }
  }
  if (S.cheer > 0 && Math.random() < .5) anyB((b, x, y) => {
    if ((b.type === 'toy' || b.type === 'comb') && Math.random() < .15) {
      const [cx, cy] = tc(x, y);
      parts.push({ x: cx + (Math.random() - .5) * 30, y: cy - 20, vx: (Math.random() - .5) * 40, vy: -60, life: .6, max: .6, color: Math.random() < .5 ? '#2fa860' : '#ffd166', size: 3 });
    }
  });
};
function nightAmount() {
  const p = (S.clock % 480) / 480;   // 8분에 하루
  if (p < .45) return 0;
  if (p < .55) return (p - .45) / .1;
  if (p < .9) return 1;
  return 1 - (p - .9) / .1;
}
window.fxDrawOverlay = ts => {
  if (!S.running) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const n = window.xNoNight ? 0 : nightAmount(), p = (S.clock % 480) / 480;
  const dusk = Math.max(0, 1 - Math.abs(p - .5) / .06) + Math.max(0, 1 - Math.abs(p - .95) / .05);
  if (dusk > 0 && !window.xNoNight) { ctx.fillStyle = `rgba(255,140,90,${dusk * .16})`; ctx.fillRect(0, 0, W, H); }
  if (n > 0) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(${Math.round(255 - n * 110)},${Math.round(255 - n * 95)},${Math.round(255 - n * 35)},1)`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    for (const s of nightStars) { ctx.globalAlpha = n * (.4 + .6 * Math.abs(Math.sin(ts * 1.4 + s.s))); ctx.fillStyle = '#ffffff'; ctx.fillRect(s.x * W, s.y * H, 2, 2); }
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = n * .09;
      ctx.fillStyle = ['#06d6a0', '#4cc9f0', '#c77dff'][i];
      for (let x = 0; x < W; x += 10) ctx.fillRect(x, H * .06 + i * 18 + Math.sin(x * .006 + ts * .5 + i * 1.7) * 24, 10, 40);
    }
    ctx.globalAlpha = 1;
  }
  if (flyer) {
    flyer.t += 1 / 60;
    const e = flyer.t / 3, x = -200 + (W + 400) * e, y = H * .78 - H * .62 * e - Math.sin(e * Math.PI) * 40;
    flyer.trail.push({ x: x - 50, y: y + 6, l: 1 });
    for (const tr of flyer.trail) { tr.l -= 1 / 50; ctx.globalAlpha = Math.max(0, tr.l); ctx.fillStyle = Math.random() < .5 ? '#ffd166' : '#fff3b0'; ctx.fillRect(tr.x + (Math.random() - .5) * 10, tr.y + (Math.random() - .5) * 10, 4, 4); }
    ctx.globalAlpha = 1;
    flyer.trail = flyer.trail.filter(tr => tr.l > 0);
    const img = (name, ix, iy, w) => { const s = SPR[name]; if (s.img.complete) ctx.drawImage(s.img, ix - w / 2, iy - w * s.h / s.w / 2, w, w * s.h / s.w); };
    img('deer', x + 150, y - 10 + Math.sin(flyer.t * 14) * 4, 64);
    img('deer', x + 96, y - 6 + Math.sin(flyer.t * 14 + 1) * 4, 64);
    img('sleigh', x, y, 100);
    img('santa', x - 4, y - 28, 40);
    if (e > 1.1) flyer = null;
  }
  if (window.xDrawOverlay) xDrawOverlay(ts);
};

// ---------------------------------------------------------------------
// 시작 화면 연출
// ---------------------------------------------------------------------
const sStars = Array.from({ length: 40 }, () => ({ x: Math.random() * 380, y: Math.random() * 60, s: Math.random() * 6 }));
function drawStart(ts) {
  const w = 380, h = 96, gr = sg.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0a1033'); gr.addColorStop(1, '#3b4fa0');
  sg.imageSmoothingEnabled = false;
  sg.fillStyle = gr; sg.fillRect(0, 0, w, h);
  for (const s of sStars) { sg.globalAlpha = .4 + .6 * Math.abs(Math.sin(ts * 1.6 + s.s)); sg.fillStyle = '#fff'; sg.fillRect(s.x, s.y, 2, 2); }
  sg.globalAlpha = 1;
  sg.fillStyle = '#fff3b0'; sg.beginPath(); sg.arc(330, 22, 12, 0, Math.PI * 2); sg.fill();
  const img = (name, x, y, wd, flip) => { const s = SPR[name]; if (!s.img.complete) return; const hh = wd * s.h / s.w; sg.save(); sg.translate(x, y); if (flip) sg.scale(-1, 1); sg.drawImage(s.img, -wd / 2, -hh / 2, wd, hh); sg.restore(); };
  const e = (ts % 5) / 5, x = -90 + (w + 200) * e, y = 62 - e * 30 + Math.sin(ts * 3) * 4;
  for (let i = 1; i < 14; i++) { sg.globalAlpha = 1 - i / 14; sg.fillStyle = i % 2 ? '#ffd166' : '#fff3b0'; sg.fillRect(x - 30 - i * 9, y + 4 + Math.sin(ts * 9 + i) * 3, 3, 3); }
  sg.globalAlpha = 1;
  img('deer', x + 72, y - 6 + Math.sin(ts * 12) * 2, 34); img('deer', x + 44, y - 4 + Math.sin(ts * 12 + 1) * 2, 34);
  img('sleigh', x, y, 54); img('santa', x - 2, y - 14, 22);
  sg.fillStyle = '#eef4ff'; sg.fillRect(0, h - 14, w, 14);
  for (let i = 0; i < 9; i++) img('tree', 14 + i * 44 + (i % 2) * 8, h - 24, 26);
}

// ---------------------------------------------------------------------
// 연결 (index.html 에서 불러요)
// ---------------------------------------------------------------------
window.fxEvent = (type, d) => {
  if (type === 'start') {
    if (!S.fx) S.fx = defaultFx(d.fresh);
    S.fx = Object.assign(defaultFx(false), S.fx);
    ensureQuests(); giftLog = []; flyer = null; lastTutStep = -2;
    Object.assign(SANTA, { bag: [], magnet: false, dashT: 0, dashCD: 0 });
    cheerCD = 0; S.cheer = 0;
    if (window.xStart) xStart();
    titleUI();
    if (window.gachaAddTickets) gachaAddTickets(0);   // 뽑기 상태 준비 (처음이면 뽑기권 3장)
    if (S.fx.tut < 0 && window.gachaShowAd) setTimeout(gachaShowAd, 700);   // 시작 광고 (튜토리얼 중엔 안 띄워요)
    if (attCan()) setTimeout(() => { if (S.running && S.fx.tut < 0) toast('coin', '출석 보상을 받을 수 있어요!', '퀘스트(Q) → 출석'); }, 1500);
    return;
  }
  if (!S.fx) return;
  switch (type) {
    case 'sold': bump('sold'); break;
    case 'gift':
      bump('gift'); giftLog.push(S.clock);
      if (TOYS[d.type].hidden) bump('hidden');
      if (d.gold) bump('gold');
      if ((d.wraps || 1) >= 5) bump('wrap5');
      if (S.fx.mis.state === 'run') S.fx.mis.got++;
      break;
    case 'earn': bump('earn', d); break;
    case 'upgrade': bump('ups'); break;
    case 'place': bump('place'); break;
    case 'deer': bump('deer'); break;
    case 'goblin': bump('goblin'); break;
    case 'wood': bump('wood'); break;
    case 'gacha': bump('gacha'); if (d.idx >= 4) bump('gLegend'); break;
    case 'minigame':
      bump('mg'); S.fx.stats['mg_' + d.id] = 1;
      if (d.grade === 'S' || d.grade === 'A') bump('mgA');
      if (d.grade === 'S') bump('mgS');
      break;
  }
};
window.fxKey = k => {
  if (!S.running) return false;
  if (window.xSettingsOpen && xSettingsOpen()) { if (k === 'escape' || k === 'o') xToggleSettings(false); return true; }
  if (k === 'o') { xToggleSettings(); return true; }
  if (window.gachaOpen && gachaOpen()) { if (k === 'escape' || k === 'p') toggleGacha(false); return true; }
  if (k === 'p') { toggleGacha(); return true; }
  if (k === 'q') { toggleQuest(); return true; }
  if (!$('questModal').classList.contains('hidden')) { if (k === 'escape') toggleQuest(false); return true; }
  if (mode !== 'walk') return false;
  if (k === 'shift') { dash(); return true; }
  if (k === 'g') { SANTA.magnet = !SANTA.magnet; fxSnd('magnet'); floatText(SANTA.x, SANTA.y - 40, SANTA.magnet ? '자석 켜짐' : '자석 꺼짐', '#4cc9f0'); return true; }
  if (k === 'r') { cheer(); return true; }
  return false;
};
window.fxFrame = dt => {
  if (window.xFrame) xFrame(dt);
  const now = performance.now() / 1000;
  if (!$('startScreen').classList.contains('hidden')) drawStart(now);
  if (!S.running || !S.fx) return;
  updateAbilities(dt);
  updateMission(dt);
  tutUpdate();
  giftLog = giftLog.filter(t => S.clock - t < 60);
  if ((achT -= dt) <= 0) { achT = .5; checkAch(); ensureQuests(); }
  if ((uiT -= dt) <= 0) { uiT = .2; missionUI(); abilUI(); titleUI(); $('questBtn').classList.toggle('has', claimable()); renderQuest(); }
  // 알림 (한 번에 하나씩)
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('fxToast').classList.remove('show'); }
  else if (toastQ.length && toastT <= 0) {
    const t = toastQ.shift();
    $('fxToast').innerHTML = `<img src="${SPR[t.spr].url}" alt=""><div><b>${t.title}</b>${t.text}</div>`;
    $('fxToast').classList.add('show'); toastT = 3.2;
  }
};
})();
