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
#fxTut{position:fixed;left:12px;top:70px;padding:12px 16px;width:min(330px,calc(100vw - 24px));z-index:4;text-align:left;font-size:15px;line-height:1.55}
#fxTut .tstep{color:var(--gold);font-size:13px;margin-bottom:4px}
#fxTut .btn{padding:6px 14px;font-size:13px;margin-top:8px}
#fxArrow{position:fixed;width:0;height:0;border-left:15px solid transparent;border-right:15px solid transparent;border-top:24px solid var(--gold);filter:drop-shadow(0 4px 0 #1b1424);z-index:4;pointer-events:none;animation:fxBob .5s infinite alternate}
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
const TUT = [
  { text: '먼저 <b>나무 상자</b>를 골라서 공장 바닥(갈색)에 놓아 보세요.<br>상자의 노란 화살표 쪽으로 나무가 나와요.',
    target: () => toolTarget('src_wood'), done: () => anyB(b => b.type === 'src') },
  { text: '<b>장난감 기계</b>를 골라 상자 화살표가 가리키는 칸에 놓으세요.<br>(놓인 기계를 클릭(탭)하거나, 마우스를 올리고 R 키를 누르면 방향이 돌아가요)',
    target: () => toolTarget('toy'),
    done: () => anyB((b, x, y) => b.type === 'toy' && DIRS.some(d => { const n = getB(x - d[0], y - d[1]); return n && n.type === 'src' && feeds(x - d[0], y - d[1], x, y); })) },
  { text: '<b>레일</b>을 골라 장난감 기계 앞에서 <b>빨간 썰매</b>까지 드래그해서 이어 주세요.<br>장난감이 썰매에 닿으면 팔려요!',
    target: () => tool === 'conv' ? sleighTarget() : toolTarget('conv'), done: () => stat('sold') > (S.fx.tutBase.sold || 0) },
  { text: '<b>레일 장치</b> 탭에서 <b>포장 기계</b>를 골라 레일 위에 놓아요.<br>포장된 선물은 훨씬 비싸게 팔려요!',
    target: () => toolTarget('wrap'), done: () => anyB(b => b.type === 'conv' && b.over === 'wrap') },
  { text: '포장된 선물이 썰매에 도착할 때까지 기다려 보세요!',
    target: () => sleighTarget(), done: () => stat('gift') > (S.fx.tutBase.gift || 0) },
];
function tutUpdate() {
  const box = $('fxTut'), arrow = $('fxArrow'), f = S.fx;
  const active = S.running && f && f.tut >= 0 && mode === 'build' && $('startScreen').classList.contains('hidden');
  box.classList.toggle('hidden', !active); arrow.classList.toggle('hidden', !active);
  if (!S.running || !f || f.tut < 0) return;
  const st = TUT[f.tut];
  if (st.done()) {
    f.tut++;
    f.tutBase = { sold: stat('sold'), gift: stat('gift') };
    burstScreen();
    if (f.tut >= TUT.length) {
      f.tut = -1; give(200); fxSnd('claim');
      banner('튜토리얼 완료! +$200 · 이제 이브 미션과 퀘스트에 도전해요', true);
      toast('giftGold', '공장장 입문!', '튜토리얼을 끝냈어요. 퀘스트(Q)도 확인해 보세요');
      box.classList.add('hidden'); arrow.classList.add('hidden');
      save(); return;
    }
    fxSnd('claim');
  }
  if (!active) return;
  if (lastTutStep !== f.tut) {
    lastTutStep = f.tut;
    box.innerHTML = `<div class="tstep">튜토리얼 ${f.tut + 1} / ${TUT.length}</div>${TUT[f.tut].text}<br><button class="btn gray" id="tutSkip">건너뛰기</button>`;
    $('tutSkip').onclick = () => { S.fx.tut = -1; lastTutStep = -2; box.classList.add('hidden'); arrow.classList.add('hidden'); save(); };
  }
  const p = TUT[f.tut].target();
  arrow.classList.toggle('hidden', !p);
  if (p) { arrow.style.left = (p.x - 15) + 'px'; arrow.style.top = (p.y - 34) + 'px'; }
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
