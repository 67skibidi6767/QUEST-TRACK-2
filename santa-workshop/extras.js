// =====================================================================
// 산타 공장 폭주 · 추가 기능 2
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
window.xStart = () => { gob = null; gobT = 150; announced = false; };
window.xDebugGoblin = () => gob;   // 테스트용
})();
