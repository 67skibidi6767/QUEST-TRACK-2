// =====================================================================
// 크리스마스 공장 타이쿤 · 추가 기능 2
//   설정 창 / 저장 코드 내보내기·불러오기 / 크리스마스 이벤트(12월 24~25일)
//   선물 도둑 고블린
// index.html 의 게임 코드(S, SPR, SANTA, ctx 등)를 같이 써요.
// =====================================================================
(() => {
const $ = id => document.getElementById(id);
const INK = '#1b1424';
const FONT = '"Tiny5","Galmuri11",sans-serif';

// ---------------------------------------------------------------------
// 설정 (브라우저에 따로 저장돼요 · 게임 저장과 별개)
// ---------------------------------------------------------------------
const OPT_KEY = 'santaFactory_opt';
const DEF = { music: 70, sfx: 80, shake: true, night: true, snow: true, ad: true };
let opt = { ...DEF };
try { Object.assign(opt, JSON.parse(localStorage.getItem(OPT_KEY)) || {}); } catch (e) {}
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(opt)); } catch (e) {} };
window.xOpt = () => opt;
function applyOpt() {
  window.xNoShake = !opt.shake;
  window.xNoNight = !opt.night;
  window.xNoSnow = !opt.snow;
  if (typeof AC !== 'undefined' && AC) {
    if (musicGain) musicGain.gain.value = musicOn ? .5 * opt.music / 70 : 0;
    if (sfxGain) sfxGain.gain.value = sfxOn ? opt.sfx / 80 : 0;
  }
}
applyOpt();

// ---------------------------------------------------------------------
// 크리스마스 이벤트 (12월 24~25일 · 컴퓨터 날짜 기준)
// ---------------------------------------------------------------------
window.xIsXmas = () => {
  if (window.xForceXmas) return true;
  const d = new Date();
  return d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25);
};
window.xXmasPickup = () => (new Date().getDate() === 25 ? 'winterheart' : 'xmasstar');
const daysToXmas = () => { const n = new Date(), x = new Date(n.getFullYear(), 11, 24); return Math.ceil((x - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000); };

// ---------------------------------------------------------------------
// 화면 요소
// ---------------------------------------------------------------------
const style = document.createElement('style');
style.textContent = `
#setModal .modal{max-width:560px;text-align:left}
#setModal h3{text-align:center}
.srow{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#1a1230;border:3px solid var(--ink);border-radius:4px;padding:8px 12px;margin-bottom:8px;font-size:14px}
.srow input[type=range]{width:180px;accent-color:#ffd166}
.sw{width:58px;height:28px;background:#4a3d6b;border:3px solid var(--ink);border-radius:4px;position:relative;cursor:pointer;flex:none}
.sw::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;background:#fff6e6;border:2px solid var(--ink);transition:left .15s}
.sw.on{background:#2fa860}
.sw.on::after{left:30px}
.ssec{color:var(--gold);margin:14px 0 6px;font-size:15px}
#codeBox{width:100%;height:90px;resize:vertical;background:#0b0816;color:#fff6e6;border:3px solid var(--ink);border-radius:4px;font-family:monospace;font-size:11px;padding:6px;word-break:break-all}
.sbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.sbtns .btn{margin:0;padding:8px 14px;font-size:14px}
#codeMsg{font-size:13px;margin-top:6px;min-height:18px}
#xmasTag{position:fixed;top:118px;left:12px;padding:5px 12px;font-weight:800;font-size:13px;z-index:3;display:flex;align-items:center;gap:8px}
#xmasTag img{width:24px;height:24px}
#xmasTag.on{background:#a4161a;box-shadow:0 0 0 3px #ffd166,0 6px 0 3px #0008;animation:xmasGlow 1s steps(2) infinite}
@keyframes xmasGlow{50%{box-shadow:0 0 0 3px #fff,0 6px 0 3px #0008}}`;
document.head.appendChild(style);

const sb = document.createElement('button');
sb.className = 'hbtn'; sb.id = 'setBtn'; sb.innerHTML = '설정<kbd>O</kbd>';
$('hudTR').insertBefore(sb, $('resetBtn'));
const dom = document.createElement('div');
dom.innerHTML = `
<div class="overlay hidden" id="setModal"><div class="modal panel">
  <h3>설정</h3>
  <div class="ssec">소리</div>
  <div class="srow"><span>배경음악 크기</span><input type="range" min="0" max="100" id="sMusic"><b id="sMusicV"></b></div>
  <div class="srow"><span>효과음 크기</span><input type="range" min="0" max="100" id="sSfx"><b id="sSfxV"></b></div>
  <div class="ssec">화면</div>
  <div class="srow"><span>화면 흔들림</span><div class="sw" data-k="shake"></div></div>
  <div class="srow"><span>낮 · 밤 바뀌기</span><div class="sw" data-k="night"></div></div>
  <div class="srow"><span>눈 내리기</span><div class="sw" data-k="snow"></div></div>
  <div class="srow"><span>시작할 때 뽑기 광고</span><div class="sw" data-k="ad"></div></div>
  <div class="ssec">저장 코드 (다른 컴퓨터에서 이어 하기)</div>
  <p style="font-size:13px;color:var(--muted);margin:0 0 6px">코드를 만들어 복사해 두고, 다른 컴퓨터에서 붙여 넣고 불러오면 이어서 할 수 있어요.</p>
  <textarea id="codeBox" placeholder="여기에 저장 코드가 나와요. 다른 곳에서 만든 코드를 붙여 넣어도 돼요."></textarea>
  <div class="sbtns"><button class="btn alt" id="codeMake">코드 만들기</button><button class="btn gray" id="codeCopy">복사</button><button class="btn" id="codeLoad">이 코드 불러오기</button></div>
  <div id="codeMsg"></div>
  <div style="text-align:center"><button class="btn gray" id="setClose">닫기 (O)</button></div>
</div></div>
<div id="xmasTag" class="panel hidden"></div>`;
while (dom.firstElementChild) document.body.appendChild(dom.firstElementChild);

function renderSet() {
  $('sMusic').value = opt.music; $('sMusicV').textContent = opt.music;
  $('sSfx').value = opt.sfx; $('sSfxV').textContent = opt.sfx;
  document.querySelectorAll('#setModal .sw').forEach(s => s.classList.toggle('on', !!opt[s.dataset.k]));
}
window.xToggleSettings = open => {
  const m = $('setModal'), show = open === undefined ? m.classList.contains('hidden') : open;
  m.classList.toggle('hidden', !show);
  if (show) { renderSet(); $('codeMsg').textContent = ''; }
};
window.xSettingsOpen = () => !$('setModal').classList.contains('hidden');
$('setBtn').onclick = () => xToggleSettings();
$('setClose').onclick = () => xToggleSettings(false);
$('setModal').addEventListener('click', e => { if (e.target.id === 'setModal') xToggleSettings(false); });
$('sMusic').oninput = e => { opt.music = +e.target.value; $('sMusicV').textContent = opt.music; applyOpt(); saveOpt(); };
$('sSfx').oninput = e => { opt.sfx = +e.target.value; $('sSfxV').textContent = opt.sfx; applyOpt(); saveOpt(); if (typeof sfx === 'function') sfx('coin'); };
document.querySelectorAll('#setModal .sw').forEach(s => s.onclick = () => { opt[s.dataset.k] = !opt[s.dataset.k]; renderSet(); applyOpt(); saveOpt(); });

// ----- 저장 코드 -----
const PREFIX = 'SANTA1-';
function sum(str) { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h.toString(36); }
function makeCode() {
  if (S.running) save();
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  const b64 = btoa(unescape(encodeURIComponent(raw)));
  return PREFIX + sum(raw) + '-' + b64;
}
function readCode(code) {
  code = code.trim().replace(/\s+/g, '');
  if (!code.startsWith(PREFIX)) return null;
  const rest = code.slice(PREFIX.length), i = rest.indexOf('-');
  try {
    const raw = decodeURIComponent(escape(atob(rest.slice(i + 1))));
    if (sum(raw) !== rest.slice(0, i)) return null;
    const d = JSON.parse(raw);
    return d && d.v === 3 && d.g ? raw : null;
  } catch (e) { return null; }
}
const msg = (t, ok) => { $('codeMsg').textContent = t; $('codeMsg').style.color = ok ? '#06d6a0' : '#ff6b6b'; };
$('codeMake').onclick = () => {
  const c = makeCode();
  if (!c) return msg('아직 저장된 게임이 없어요. 게임을 시작하고 다시 눌러 주세요.');
  $('codeBox').value = c; $('codeBox').select();
  msg('저장 코드를 만들었어요! 복사해서 메모장 같은 곳에 보관하세요.', true);
};
$('codeCopy').onclick = () => {
  const c = $('codeBox').value;
  if (!c) return msg('먼저 코드를 만들어 주세요.');
  $('codeBox').select();
  (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(() => msg('복사했어요!', true), () => { try { document.execCommand('copy'); msg('복사했어요!', true); } catch (e) { msg('복사가 안 돼요. 직접 선택해서 복사해 주세요.'); } });
};
$('codeLoad').onclick = () => {
  const raw = readCode($('codeBox').value);
  if (!raw) return msg('코드가 올바르지 않아요. 처음부터 끝까지 빠짐없이 붙여 넣었는지 확인해 주세요.');
  if (S.running && !confirmLoad) { confirmLoad = true; return msg('지금 공장이 이 코드의 공장으로 바뀌어요. 한 번 더 누르면 불러와요.'); }
  confirmLoad = false;
  try { localStorage.setItem(SAVE_KEY, raw); } catch (e) { return msg('이 브라우저는 저장을 막고 있어요.'); }
  xToggleSettings(false);
  startGame(true);
  banner('저장 코드를 불러왔어요! 이어서 해요', true);
};
let confirmLoad = false;
$('codeBox').oninput = () => { confirmLoad = false; };

// ---------------------------------------------------------------------
// 선물 도둑 고블린
// ---------------------------------------------------------------------
let gob = null, gobT = 150, gobSpr = null;
function gobSprite() {
  if (gobSpr) return gobSpr;
  gobSpr = makeSprite({ p: { k: INK, g: '#5fbf4a', h: '#6a3d9a', H: '#9d6ad6', e: '#ffd166', s: '#a0703a', S: '#c89050' }, r: [
    "....kkkk....",
    "...khhhhk...",
    "..khHhhhhk..",
    ".kkhhhhhhkk.",
    "kgkggggggkgk",
    ".kgegggeggk.",
    "..kggkkggk..",
    "..kssskhhk..",
    ".kssSsskhhk.",
    ".ksSsssskhk.",
    "..kssssk.kk.",
    "..kkkk.kgk..",
  ] });
  return gobSpr;
}
const giftValue = it => it.kind === 'gift' ? Math.round(TOYS[it.type].price * priceMul() * (it.gold ? 2 : 1) * (1 + .5 * ((it.wraps || 1) - 1))) : 2;
function spawnGoblin() {
  const items = [];
  S.grid.forEach((r, y) => r.forEach((b, x) => { if (b && b.type === 'conv' && b.item && b.item.kind !== 'raw') items.push({ x, y }); }));
  if (!items.length) { gobT = 30; return; }
  const left = Math.random() < .5, [, cy] = tc(0, 4 + Math.floor(Math.random() * 14));
  gob = { x: left ? -30 : WCOLS * T + 30, y: cy, st: 'sneak', sack: [], tries: 0, t: 0, face: left ? 1 : -1, target: null, spd: 95 };
  banner('선물 도둑 고블린 등장! 산타로 부딪혀서 잡으면 보너스!');
  if (typeof sfx === 'function') sfx('event');
}
function pickTarget() {
  let best = null, bd = 1e9;
  S.grid.forEach((r, y) => r.forEach((b, x) => {
    if (!b || b.type !== 'conv' || !b.item || b.item.kind === 'raw') return;
    const [cx, cy] = tc(x, y), d = Math.hypot(cx - gob.x, cy - gob.y);
    if (d < bd) { bd = d; best = { x, y }; }
  }));
  return best;
}
function gobMove(tx, ty, dt) {
  const dx = tx - gob.x, dy = ty - gob.y, d = Math.hypot(dx, dy), st = gob.spd * dt;
  if (dx) gob.face = dx > 0 ? 1 : -1;
  if (d <= st) { gob.x = tx; gob.y = ty; return true; }
  gob.x += dx / d * st; gob.y += dy / d * st; return false;
}
function catchGoblin(bySanta) {
  const val = gob.sack.reduce((s, it) => s + giftValue(it), 0);
  const pay = Math.round(val * (bySanta ? 1.5 : 1)) + (bySanta ? 50 : 0);
  S.money += pay;
  floatText(gob.x, gob.y - 34, (bySanta ? '잡았다! ' : '쫓아냈다! ') + '+$' + fmt(pay), '#06d6a0');
  burst(gob.x, gob.y, '#5fbf4a', 20); burst(gob.x, gob.y, '#ffd166', 14);
  banner(bySanta ? `고블린을 잡았어요! 선물 ${gob.sack.length}개 되찾고 보너스까지 +$${fmt(pay)}` : `고블린을 쫓아냈어요! 선물 값 +$${fmt(pay)}`, true);
  if (typeof sfx === 'function') sfx(bySanta ? 'discover' : 'buy');
  if (bySanta && window.fxEvent) fxEvent('goblin');
  gob = null; gobT = 180 + Math.random() * 120;
}
function updateGoblin(dt) {
  if (!gob) {
    if (S.fx && S.fx.tut >= 0) return;
    if ((gobT -= dt) <= 0) spawnGoblin();
    return;
  }
  gob.t += dt;
  if (gob.st === 'sneak') {
    if (!gob.target || !getB(gob.target.x, gob.target.y) || !getB(gob.target.x, gob.target.y).item) gob.target = pickTarget();
    if (!gob.target || gob.sack.length >= 5 || gob.t > 18) gob.st = 'flee';
    else {
      const [tx, ty] = tc(gob.target.x, gob.target.y);
      if (gobMove(tx, ty, dt)) {
        const b = getB(gob.target.x, gob.target.y);
        if (b && b.item && b.item.kind !== 'raw') {
          gob.sack.push(b.item); b.item = null;
          floatText(tx, ty - 20, '슬쩍!', '#9d6ad6');
          if (typeof sfx === 'function') sfx('error');
        }
        gob.target = null;
        if (++gob.tries >= 4) gob.st = 'flee';
      }
    }
  } else if (gob.st === 'flee') {
    gob.spd = 105;
    const ex = gob.x < WCOLS * T / 2 ? -60 : WCOLS * T + 60;
    if (gobMove(ex, gob.y, dt)) {
      if (gob.sack.length) banner(`고블린이 선물 ${gob.sack.length}개를 훔쳐 달아났어요...`);
      gob = null; gobT = 180 + Math.random() * 120;
      return;
    }
  }
  if (Math.random() < dt * 10) parts.push({ x: gob.x - gob.face * 10, y: gob.y + 12, vx: -gob.face * 20, vy: -10, life: .4, max: .4, color: '#c9d6ea', size: 3 });
  // 산타와 부딪히면 잡아요
  if (mode === 'walk' && SANTA.placed && Math.hypot(SANTA.x - gob.x, SANTA.y - gob.y) < 30) catchGoblin(true);
}
window.xClick = e => {
  if (!gob || !S.running) return false;
  const w = screenToWorld(e.clientX, e.clientY);
  if (Math.hypot(w.x - gob.x, w.y - gob.y) > 30) return false;
  catchGoblin(false);
  return true;
};
window.xDrawWorld = ts => {
  if (!gob) return;
  const bob = Math.abs(Math.sin(ts * 14)) * 3, s = gobSprite();
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(gob.x - 11, gob.y + 14, 22, 5);
  ctx.save(); ctx.translate(Math.round(gob.x), Math.round(gob.y - bob));
  if (gob.face < 0) ctx.scale(-1, 1);
  if (s.img.complete) ctx.drawImage(s.img, -18, -20, 36, 36);
  ctx.restore();
  if (gob.sack.length) {
    ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText('선물 ' + gob.sack.length, gob.x, gob.y - 30);
    ctx.fillStyle = '#ff8fb1'; ctx.fillText('선물 ' + gob.sack.length, gob.x, gob.y - 30);
  }
  // 어디 있는지 알려 주는 화살표 (도망 중)
  if (gob.st === 'flee' && Math.sin(ts * 8) > 0) {
    ctx.fillStyle = '#e63946'; ctx.fillRect(gob.x - 3, gob.y - 52, 6, 10); ctx.fillRect(gob.x - 3, gob.y - 40, 6, 4);
  }
};

// ---------------------------------------------------------------------
// 크리스마스 눈 폭풍 · 이벤트 표시
// ---------------------------------------------------------------------
const storm = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), v: .4 + Math.random() * .6, s: Math.random() < .25 ? 4 : 2 }));
window.xDrawOverlay = ts => {
  if (!xIsXmas() || !opt.snow) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const f of storm) {
    f.y += f.v / 160; f.x += f.v / 300;
    if (f.y > 1) { f.y = 0; f.x = Math.random(); }
    if (f.x > 1) f.x = 0;
    ctx.fillRect(Math.round(f.x * W), Math.round(f.y * H), f.s, f.s);
  }
  ctx.globalAlpha = .08; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
};
let tagT = 0, announced = false;
window.xFrame = dt => {
  applyOpt();
  if (!S.running) { $('xmasTag').classList.add('hidden'); return; }
  updateGoblin(dt);
  if ((tagT -= dt) > 0) return;
  tagT = 1;
  const tag = $('xmasTag'), d = new Date(), on = xIsXmas();
  const show = on || (d.getMonth() === 11 && d.getDate() < 24);
  tag.classList.toggle('hidden', !show || (S.fx && S.fx.tut >= 0));
  tag.classList.toggle('on', on);
  tag.innerHTML = on
    ? `<img src="${SPR.giftStar.url}" alt="">크리스마스 이벤트! 선물 값 2배 · 특별 픽업 · 출석 2배`
    : `<img src="${SPR.tree.url}" alt="">크리스마스 이벤트까지 ${daysToXmas()}일`;
  if (on && !announced && !(S.fx && S.fx.tut >= 0)) { announced = true; banner('메리 크리스마스! 오늘은 선물 값 2배 이벤트!', true); }
};
window.xStart = () => { gob = null; gobT = 150; announced = false; renderAdmin(); };

// ---------------------------------------------------------------------
// 관리자 코드 (설정 창) : 모든 아이템 · 업그레이드 조절 · 뽑기권 무한 · 돈 조절
// ---------------------------------------------------------------------
const ADMIN_CODE = 'jws';
const as = document.createElement('style');
as.textContent = `
#adminBox .srow{flex-wrap:wrap}
#adminBox input[type=text],#adminBox input[type=number]{font-family:inherit;font-size:14px;padding:6px 8px;background:#fff6e6;color:${INK};border:3px solid ${INK};border-radius:4px;width:150px}
.abtns{display:flex;gap:6px;flex-wrap:wrap}
.abtns .btn,.uprow .btn{margin:0;padding:4px 10px;font-size:13px}
.uprow{display:flex;align-items:center;gap:8px;background:#1a1230;border:3px solid ${INK};border-radius:4px;padding:5px 10px;margin-bottom:6px;font-size:13px}
.uprow span{flex:1}
.uprow b{min-width:58px;text-align:center;color:var(--gold)}
.admTag{color:#ff4d8d;font-weight:900}`;
document.head.appendChild(as);
const ab = document.createElement('div');
ab.id = 'adminBox';
const codeSec = [...$('setModal').querySelectorAll('.ssec')].find(e => e.textContent.startsWith('저장 코드'));
codeSec.parentNode.insertBefore(ab, codeSec);
function renderAdmin() {
  if (!S || !S.running) { ab.innerHTML = ''; return; }
  if (!S.admin) {
    ab.innerHTML = `<div class="ssec">관리자</div>
      <div class="srow"><span>관리자 코드</span><input type="text" id="admCode" autocomplete="off" placeholder="코드 입력"><button class="btn" id="admGo" style="margin:0;padding:6px 14px;font-size:14px">확인</button></div>
      <div id="admMsg" style="font-size:13px;color:#ff6b6b;min-height:16px"></div>`;
    $('admGo').onclick = tryAdmin;
    $('admCode').addEventListener('keydown', e => { if (e.key === 'Enter') tryAdmin(); });
    return;
  }
  ab.innerHTML = `<div class="ssec">관리자 <span class="admTag">켜짐</span></div>
    <div class="srow"><span>돈</span><input type="number" id="admMoney" min="0" value="${Math.floor(S.money)}"><button class="btn alt" id="admSet" style="margin:0;padding:6px 12px;font-size:13px">이 금액으로</button></div>
    <div class="srow"><span>빨리 더하기</span><div class="abtns">${[1000, 10000, 100000, 1000000].map(v => `<button class="btn gray" data-add="${v}">+$${fmt(v)}</button>`).join('')}</div></div>
    <div class="srow"><span>뽑기권 · 전설 확정권</span><b style="color:var(--gold)">무한 ∞</b></div>
    <div class="srow"><span>모든 재료 · 도감 · 히든 장난감</span><button class="btn alt" id="admAll" style="margin:0;padding:6px 12px;font-size:13px">다시 채우기</button></div>
    <div class="ssec" style="font-size:13px">업그레이드 조절</div>
    ${UPS.map(u => `<div class="uprow"><span>${u.name}</span><button class="btn gray" data-up="${u.id}" data-d="-1">-</button><b>Lv ${S.up[u.id] || 0} / ${u.max}</b><button class="btn gray" data-up="${u.id}" data-d="1">+</button><button class="btn gray" data-up="${u.id}" data-d="99">최대</button></div>`).join('')}
    <div class="srow"><span>관리자 모드 끄기</span><button class="btn gray" id="admOff" style="margin:0;padding:6px 12px;font-size:13px">끄기</button></div>`;
  $('admSet').onclick = () => { const v = Math.max(0, Math.floor(+$('admMoney').value || 0)); S.money = v; save(); renderAdmin(); };
  ab.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { S.money += +b.dataset.add; save(); renderAdmin(); });
  ab.querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
    const u = UPS.find(x => x.id === b.dataset.up), d = +b.dataset.d;
    S.up[u.id] = Math.max(0, Math.min(u.max, (S.up[u.id] || 0) + (d === 99 ? u.max : d)));
    if (typeof renderTools === 'function') renderTools();
    refreshUI(); save(); renderAdmin();
  });
  $('admAll').onclick = () => { giveAll(); banner('관리자: 모든 재료를 다시 채웠어요', true); };
  $('admOff').onclick = () => { S.admin = false; S.gacha.tickets = 10; S.gacha.legend = 1; save(); renderAdmin(); banner('관리자 모드를 껐어요'); };
}
// 모든 재료 99개씩 · 재료 도감 전부 · 히든 장난감 전부 · 합성 기계 열기
function giveAll() {
  for (const id in MATS) { S.inv[id] = 99; S.gacha.seen[id] = Math.max(1, S.gacha.seen[id] || 0); }
  delete S.inv.wood;   // 나무는 상점에서 사요
  for (const k in TOYS) if (TOYS[k].hidden) S.found[k] = true;
  S.up.comb = 1;
  S.gacha.tickets = 9999; S.gacha.legend = 9999;
  if (typeof buildBook === 'function') buildBook();
  if (typeof renderTools === 'function') renderTools();
  save();
}
function tryAdmin() {
  if ($('admCode').value.trim().toLowerCase() !== ADMIN_CODE) { $('admMsg').textContent = '코드가 틀렸어요.'; $('admCode').value = ''; return; }
  S.admin = true;
  giveAll();
  renderAdmin();
  banner('관리자 모드 켜짐! 모든 재료 · 뽑기권 무한 · 돈 · 업그레이드 조절', true);
  if (typeof sfx === 'function') sfx('discover');
}
const _toggleSet = window.xToggleSettings;
window.xToggleSettings = open => { _toggleSet(open); if (xSettingsOpen()) renderAdmin(); };

// ---------------------------------------------------------------------
// 로그인 (이 컴퓨터 안 계정: 닉네임 + 비밀번호 4자리)
//   계정마다 저장 칸이 따로예요. 다른 컴퓨터로는 저장 코드로 옮겨요.
//   ※ 이 컴퓨터 브라우저 안에만 있는 간단한 잠금이라 진짜 보안은 아니에요.
// ---------------------------------------------------------------------
const ACC_KEY = 'santaFactory_accounts', LAST_KEY = 'santaFactory_lastUser', GUEST_KEY = 'santaFactory_v3';
let user = null;   // null = 손님
const accounts = () => { try { return JSON.parse(localStorage.getItem(ACC_KEY)) || {}; } catch (e) { return {}; } };
const setAccounts = a => { try { localStorage.setItem(ACC_KEY, JSON.stringify(a)); return true; } catch (e) { return false; } };
const pinHash = (name, pin) => { let h = 5381; for (const ch of 'santa:' + name + ':' + pin) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return h.toString(36); };
const userKey = name => GUEST_KEY + '_u_' + encodeURIComponent(name);
window.xUser = () => user;

const ls = document.createElement('style');
ls.textContent = `
#loginScreen{z-index:12}
#loginScreen .modal{max-width:460px}
#loginScreen input[type=text],#loginScreen input[type=password]{width:100%;font-family:inherit;font-size:16px;padding:10px 12px;margin:6px 0;background:#fff6e6;color:${INK};border:3px solid ${INK};border-radius:4px}
.lgtabs{display:flex;gap:6px;justify-content:center;margin:6px 0 10px}
#lgUsers{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:6px}
#lgUsers button{font-family:inherit;font-weight:800;font-size:13px;padding:5px 10px;background:#2f2350;color:var(--text);border:3px solid ${INK};border-radius:4px;cursor:pointer}
#lgUsers button.sel{background:#ffd166;color:${INK}}
#lgMsg{min-height:20px;font-size:13px;margin-top:6px}
#lgMoveWrap{display:flex;align-items:center;gap:8px;font-size:13px;justify-content:center;margin:4px 0;cursor:pointer}
.lgnote{font-size:12px;color:var(--muted);margin:10px 0 0}
#userTag{color:#fff6e6;font-size:14px;white-space:nowrap}
#stUser a{color:var(--muted);font-size:13px;cursor:pointer;text-decoration:underline;margin-left:6px}`;
document.head.appendChild(ls);
const ld = document.createElement('div');
ld.innerHTML = `<div class="overlay" id="loginScreen"><div class="modal panel">
  <h1 style="font-size:34px">크리스마스 공장 타이쿤</h1>
  <div class="lgtabs"><button class="tab sel" data-lt="in">로그인</button><button class="tab" data-lt="new">새 계정 만들기</button></div>
  <div id="lgUsers"></div>
  <input type="text" id="lgName" maxlength="10" placeholder="닉네임 (2~10글자)" autocomplete="off">
  <input type="password" id="lgPin" maxlength="4" inputmode="numeric" placeholder="비밀번호 (숫자 4자리)" autocomplete="off">
  <label id="lgMoveWrap" class="hidden"><input type="checkbox" id="lgMove" checked>지금 이 컴퓨터에 있는 공장을 이 계정으로 가져오기</label>
  <button class="btn alt" id="lgGo">로그인</button>
  <div id="lgMsg"></div>
  <button class="btn gray" id="lgGuest" style="font-size:14px;padding:8px 18px">로그인 없이 하기 (손님)</button>
  <p class="lgnote">계정은 이 컴퓨터(브라우저)에만 저장돼요. 다른 컴퓨터에서 이어 하려면 설정(O)의 저장 코드를 써요.</p>
</div></div>`;
document.body.appendChild(ld.firstElementChild);
const ut = document.createElement('div');
ut.id = 'userTag'; ut.className = 's';
$('hudTL').insertBefore(ut, $('hudTL').firstChild);
// 설정 창에 로그아웃 버튼
const lo = document.createElement('div');
lo.innerHTML = `<div class="ssec">계정</div><div class="srow"><span id="setUser"></span><button class="btn" id="logoutBtn" style="margin:0;padding:6px 14px;font-size:14px">로그아웃 · 계정 바꾸기</button></div>`;
const setBox = $('setModal').querySelector('.modal');
setBox.insertBefore(lo, setBox.querySelector('.ssec'));
while (lo.firstElementChild) setBox.insertBefore(lo.firstElementChild, lo);
lo.remove();

let lgMode = 'in';
const lgMsg = (t, ok) => { $('lgMsg').textContent = t; $('lgMsg').style.color = ok ? '#06d6a0' : '#ff6b6b'; };
const guestHasSave = () => { try { return !!localStorage.getItem(GUEST_KEY); } catch (e) { return false; } };
function renderLogin() {
  const accs = Object.keys(accounts());
  document.querySelectorAll('#loginScreen [data-lt]').forEach(b => b.classList.toggle('sel', b.dataset.lt === lgMode));
  $('lgGo').textContent = lgMode === 'in' ? '로그인' : '계정 만들고 시작';
  $('lgUsers').innerHTML = lgMode === 'in' && accs.length
    ? accs.map(n => `<button data-u="${encodeURIComponent(n)}" class="${$('lgName').value === n ? 'sel' : ''}">${n.replace(/</g, '&lt;')}</button>`).join('') : '';
  $('lgMoveWrap').classList.toggle('hidden', !(lgMode === 'new' && guestHasSave()));
  if (lgMode === 'in' && !accs.length) lgMsg('아직 계정이 없어요. "새 계정 만들기"를 눌러 주세요.', true);
}
function refreshStart() {
  const has = hasSave(), c = $('contBtn'), n = $('newBtn');
  c.classList.toggle('hidden', !has);
  n.classList.toggle('gray', has);
  n.style.fontSize = has ? '14px' : ''; n.style.padding = has ? '8px 18px' : '';
  c.style.fontSize = '22px'; c.style.padding = '14px 44px';
  const who = user ? user + '님' : '손님';
  c.textContent = '이어하기 (' + who + '의 공장)';
  $('stUser').innerHTML = `${who}, 어서 와요!<a id="stSwitch">계정 바꾸기</a>`;
  $('stSwitch').onclick = () => logout();
  $('userTag').textContent = who;
  $('setUser').textContent = user ? user + ' 로그인 중' : '손님으로 하는 중 (로그인 안 함)';
}
function enter(name) {
  user = name;
  SAVE_KEY = name ? userKey(name) : GUEST_KEY;
  try { if (name) localStorage.setItem(LAST_KEY, name); } catch (e) {}
  $('loginScreen').classList.add('hidden');
  refreshStart();
}
function logout() {
  if (S.running) save();
  location.reload();
}
$('logoutBtn').onclick = logout;
$('loginScreen').addEventListener('click', e => {
  const t = e.target.closest('[data-lt],[data-u]');
  if (!t) return;
  if (t.dataset.lt) { lgMode = t.dataset.lt; lgMsg(''); renderLogin(); }
  else { $('lgName').value = decodeURIComponent(t.dataset.u); renderLogin(); $('lgPin').focus(); }
});
$('lgGo').onclick = () => {
  const name = $('lgName').value.trim(), pin = $('lgPin').value.trim(), accs = accounts();
  if (name.length < 2) return lgMsg('닉네임은 2글자 이상이에요.');
  if (!/^\d{4}$/.test(pin)) return lgMsg('비밀번호는 숫자 4자리예요.');
  if (lgMode === 'new') {
    if (accs[name]) return lgMsg('이미 있는 닉네임이에요. 다른 닉네임을 써 주세요.');
    accs[name] = { h: pinHash(name, pin), t: Date.now() };
    if (!setAccounts(accs)) return lgMsg('이 브라우저는 저장을 막고 있어요.');
    if (guestHasSave() && $('lgMove').checked) {
      try { localStorage.setItem(userKey(name), localStorage.getItem(GUEST_KEY)); } catch (e) {}
    }
    enter(name);
    banner(name + '님 계정을 만들었어요!', true);
  } else {
    if (!accs[name]) return lgMsg('그런 닉네임이 없어요. 새 계정을 만들어 주세요.');
    if (accs[name].h !== pinHash(name, pin)) { $('lgPin').value = ''; return lgMsg('비밀번호가 틀렸어요.'); }
    enter(name);
  }
  $('lgPin').value = '';
};
['lgName', 'lgPin'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') $('lgGo').click(); }));
$('lgPin').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
$('lgGuest').onclick = () => enter(null);
// 처음 화면: 계정이 있으면 마지막 사람 이름을 미리 넣어 둬요
(() => {
  const accs = Object.keys(accounts());
  lgMode = accs.length ? 'in' : 'new';
  try { const last = localStorage.getItem(LAST_KEY); if (last && accs.includes(last)) $('lgName').value = last; } catch (e) {}
  renderLogin();
})();
window.xDebugGoblin = () => gob;   // 테스트용
})();
