// =====================================================================
// 크리스마스 공장 타이쿤 · PC / 모바일 고르기
//   처음 열면 "PC" / "모바일 · 태블릿" 을 골라요 (설정에서 바꿀 수 있어요)
//   모바일: 화면 조이스틱 · 행동 버튼 · 미니게임 버튼 · 큰 버튼
//   모바일이어도 키보드는 그대로 돼요.
// =====================================================================
(() => {
const $ = id => document.getElementById(id);
const INK = '#1b1424';
const DEV_KEY = 'santaFactory_device';
let device = null;
try { device = localStorage.getItem(DEV_KEY); } catch (e) {}
window.xDevice = () => device || 'pc';

const style = document.createElement('style');
style.textContent = `
#devScreen{z-index:13}
#devScreen .modal{max-width:560px}
.devBtns{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0 6px}
.devBtn{display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 10px 14px;background:#2f2350;border:4px solid ${INK};border-radius:6px;color:var(--text);font-family:inherit;font-weight:900;font-size:20px;cursor:pointer;box-shadow:0 6px 0 #0008}
.devBtn:hover{background:#3d2e66;transform:translateY(-3px)}
.devBtn small{font-size:12px;color:var(--muted);font-weight:700}
.devBtn .pic{width:92px;height:70px;position:relative}
.pic.pc .scr{position:absolute;left:6px;top:0;width:80px;height:50px;background:#4cc9f0;border:4px solid ${INK}}
.pic.pc .base{position:absolute;left:30px;top:54px;width:32px;height:8px;background:#b9a9d6;border:3px solid ${INK}}
.pic.mo .tab{position:absolute;left:8px;top:2px;width:76px;height:62px;background:#ff8fb1;border:4px solid ${INK};border-radius:8px}
.pic.mo .tab::after{content:"";position:absolute;inset:6px;background:#ffd166}
.pic.mo .ph{position:absolute;left:58px;top:18px;width:28px;height:48px;background:#06d6a0;border:4px solid ${INK};border-radius:6px}
/* 모바일 화면 버튼 */
.mob{display:none!important}
body.mobile .mob.on{display:flex!important}
#joy{position:fixed;left:22px;bottom:22px;width:140px;height:140px;border-radius:50%;background:rgba(27,20,36,.55);border:4px solid ${INK};box-shadow:0 0 0 3px #5b4691;z-index:4;touch-action:none;align-items:center;justify-content:center}
#joyKnob{width:62px;height:62px;border-radius:50%;background:#e63946;border:4px solid ${INK};box-shadow:inset 0 -6px 0 rgba(0,0,0,.25),inset 0 6px 0 rgba(255,255,255,.3);pointer-events:none;transform:translate(0,0)}
#actPad{position:fixed;right:18px;bottom:18px;z-index:4;flex-direction:column;gap:10px;align-items:flex-end;touch-action:none}
#actPad .row{display:flex;gap:10px}
.mbtn{width:74px;height:74px;border-radius:50%;border:4px solid ${INK};box-shadow:0 5px 0 #0008,inset 0 -6px 0 rgba(0,0,0,.25),inset 0 6px 0 rgba(255,255,255,.3);color:#fff;font-family:inherit;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;flex-direction:column;line-height:1.1;touch-action:none;user-select:none;-webkit-user-select:none;padding:0}
.mbtn small{font-size:10px;opacity:.85}
.mbtn.big{width:92px;height:92px;font-size:18px}
.mbtn:active,.mbtn.down{transform:translateY(3px);box-shadow:0 2px 0 #0008}
.mbtn.red{background:#e63946}.mbtn.green{background:#2fa860}.mbtn.blue{background:#3a86ff}.mbtn.gold{background:#e0a526}.mbtn.purple{background:#7b2cbf}
.mbtn.cd{filter:grayscale(.8) brightness(.7)}
#mgMobPad{position:fixed;right:22px;bottom:22px;z-index:21;gap:12px}
#buildPad{position:fixed;right:14px;bottom:14px;z-index:4;flex-direction:column;gap:10px;align-items:center}
#buildPad .mbtn{width:68px;height:68px;font-size:13px}
#buildPad .mbtn.sel{box-shadow:0 0 0 4px #ffd166,0 5px 0 #0008}
#modeBack{position:fixed;left:22px;bottom:178px;z-index:4}
#modeBack .mbtn{width:64px;height:64px;font-size:12px}
body.mobile.building #toolbar{max-width:calc(100vw - 190px)}
body.mobile.building #toolRow{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start}
#mgMobExit{position:fixed;left:16px;top:16px;z-index:21}
#mgMobExit button{font-family:inherit;font-weight:900;font-size:15px;padding:8px 16px;background:#4a3d6b;color:#fff;border:3px solid ${INK};border-radius:4px}
body.mobile .hbtn kbd,body.mobile .tool .key{display:none}
body.mobile .hbtn{padding:8px 10px;font-size:13px}
body.mobile #fxAbil{display:none!important}   /* 모바일은 버튼에 상태가 보여요 */
body.mobile.walking #hint{display:none}
body.mobile .tool{min-width:62px}`;
document.head.appendChild(style);

const dom = document.createElement('div');
dom.innerHTML = `
<div class="overlay hidden" id="devScreen"><div class="modal panel">
  <h3 style="font-size:22px">어떤 기기로 하나요?</h3>
  <p style="margin:0;color:var(--muted)">고른 기기에 맞게 조작 버튼이 바뀌어요. 나중에 설정(O)에서 바꿀 수 있어요.</p>
  <div class="devBtns">
    <button class="devBtn" data-dev="pc"><div class="pic pc"><div class="scr"></div><div class="base"></div></div>PC<small>키보드 · 마우스</small></button>
    <button class="devBtn" data-dev="mobile"><div class="pic mo"><div class="tab"></div><div class="ph"></div></div>모바일<small>휴대폰 · 태블릿 (터치)</small></button>
  </div>
</div></div>
<div id="joy" class="mob"><div id="joyKnob"></div></div>
<div id="buildPad" class="mob">
  <button class="mbtn red big" data-b="walk">산타<small>걷기</small></button>
  <button class="mbtn gold" data-b="rot">방향<small>돌리기</small></button>
  <button class="mbtn purple" data-b="del">철거</button>
</div>
<div id="modeBack" class="mob"><button class="mbtn green" data-b="build">설치<small>모드</small></button></div>
<div id="actPad" class="mob">
  <div class="row"><button class="mbtn purple" data-act="cheer">응원<small>엘프</small></button><button class="mbtn blue" data-act="magnet">자석</button><button class="mbtn gold" data-act="dash">대시</button></div>
  <div class="row"><button class="mbtn green big" data-act="act">들기<small>놓기</small></button><button class="mbtn red big" data-act="jump">점프</button></div>
</div>
<div id="mgMobPad" class="mob"><button class="mbtn blue big" id="mgDuck">숨기<small>숙이기</small></button></div>
<div id="mgMobExit" class="mob"><button id="mgExit">나가기</button></div>`;
while (dom.firstElementChild) document.body.appendChild(dom.firstElementChild);

// ---------------------------------------------------------------------
// 기기 고르기
// ---------------------------------------------------------------------
function setDevice(d) {
  device = d;
  try { localStorage.setItem(DEV_KEY, d); } catch (e) {}
  document.body.classList.toggle('mobile', d === 'mobile');
  $('devScreen').classList.add('hidden');
  if (d === 'mobile' && typeof S !== 'undefined' && S && S.running) banner('오른쪽 아래 빨간 "산타 걷기" 버튼으로 돌아다녀요!', true);
  const r = $('devRowVal'); if (r) r.textContent = d === 'mobile' ? '모바일 · 태블릿' : 'PC';
}
$('devScreen').addEventListener('click', e => { const b = e.target.closest('[data-dev]'); if (b) setDevice(b.dataset.dev); });
if (device) document.body.classList.toggle('mobile', device === 'mobile');
else $('devScreen').classList.remove('hidden');   // 처음 열었을 때만 물어봐요

// 설정 창에 '기기' 줄
const setBox = $('setModal') && $('setModal').querySelector('.modal');
if (setBox) {
  const w = document.createElement('div');
  w.innerHTML = `<div class="ssec">기기</div><div class="srow"><span>지금: <b id="devRowVal">${device === 'mobile' ? '모바일 · 태블릿' : 'PC'}</b></span><button class="btn" id="devSwap" style="margin:0;padding:6px 14px;font-size:14px">PC / 모바일 바꾸기</button></div>`;
  const first = setBox.querySelector('.ssec');
  while (w.firstElementChild) setBox.insertBefore(w.firstElementChild, first);
  $('devSwap').onclick = () => setDevice(xDevice() === 'mobile' ? 'pc' : 'mobile');
}

// ---------------------------------------------------------------------
// 조이스틱 → WASD 키처럼 움직여요
// ---------------------------------------------------------------------
const joy = $('joy'), knob = $('joyKnob');
let joyId = null;
function joySet(dx, dy) {
  const d = Math.hypot(dx, dy), max = 46, k = d > max ? max / d : 1;
  knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  const dead = 14;
  keys.a = dx < -dead; keys.d = dx > dead; keys.w = dy < -dead; keys.s = dy > dead;
}
function joyEnd() { joyId = null; knob.style.transform = 'translate(0,0)'; keys.a = keys.d = keys.w = keys.s = false; }
joy.addEventListener('pointerdown', e => { joyId = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch (err) {} joyMove(e); e.preventDefault(); });
function joyMove(e) {
  if (e.pointerId !== joyId) return;
  const r = joy.getBoundingClientRect();
  joySet(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
}
joy.addEventListener('pointermove', joyMove);
joy.addEventListener('pointerup', joyEnd);
joy.addEventListener('pointercancel', joyEnd);

// ---------------------------------------------------------------------
// 행동 버튼 (돌아다니기 모드)
// ---------------------------------------------------------------------
document.querySelectorAll('#actPad [data-act]').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); b.classList.add('down');
    if (!S.running || mode !== 'walk') return;
    const a = b.dataset.act;
    if (a === 'jump') santaJump();
    else if (a === 'act') santaAct();
    else if (a === 'dash') fxKey('shift');
    else if (a === 'magnet') fxKey('g');
    else if (a === 'cheer') fxKey('r');
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => b.classList.remove('down')));
});

// ---------------------------------------------------------------------
// 설치 모드 버튼 (산타 걷기 · 방향 돌리기 · 철거) / 설치 모드로 돌아가기
// ---------------------------------------------------------------------
let lastTool = 'conv';
document.querySelectorAll('[data-b]').forEach(b => b.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (!S.running) return;
  const k = b.dataset.b;
  if (k === 'walk') setMode('walk');
  else if (k === 'build') setMode('build');
  else if (k === 'rot') mobileRotate();   // 선택한 물건이 있으면 그걸 돌려요
  else if (k === 'del') {
    if (tool === 'del') selectTool(lastTool);
    else { lastTool = tool; if (!tabTools(tab).includes('del')) setTab(0); selectTool('del'); }
  }
}));

// ---------------------------------------------------------------------
// 미니게임 버튼 (숨기·숙이기 / 나가기)
// ---------------------------------------------------------------------
const fire = (key, down) => document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key }));
const duck = $('mgDuck');
duck.addEventListener('pointerdown', e => { e.preventDefault(); duck.classList.add('down'); fire('s', true); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => duck.addEventListener(ev, () => { if (duck.classList.contains('down')) { duck.classList.remove('down'); fire('s', false); } }));
$('mgExit').onclick = () => fire('Escape', true);

// ---------------------------------------------------------------------
// 접었다 펴기: 상단 메뉴 · 도구창 · 왼쪽 알림 (PC · 모바일 모두, 브라우저에 기억)
// ---------------------------------------------------------------------
const FOLD_KEY = 'santaFactory_fold';
let fold = { menu: false, tb: false, ev: false };
try { Object.assign(fold, JSON.parse(localStorage.getItem(FOLD_KEY)) || {}); } catch (e) {}
const fs = document.createElement('style');
fs.textContent = `
.fold{font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;color:var(--ink);background:#ffd166;border:3px solid ${INK};border-radius:4px;padding:3px 8px;white-space:nowrap}
#menuTgl{align-self:flex-start}
#tbTgl{position:absolute;top:-16px;right:10px;z-index:2;box-shadow:0 3px 0 #0008}
#evTgl{margin-left:2px}
body.hideMenu #hudTR>:not(#menuTgl){display:none!important}
#fxToast:not(.show){visibility:hidden;transition:transform .35s,visibility 0s .35s}
body.hideTB #tabs,body.hideTB #toolRow,body.hideTB #hint{display:none!important}
body.hideTB #toolbar{padding:12px 60px 4px}
body.hideEv #fxMission,body.hideEv #xmasTag{display:none!important}
/* 모바일: 화면을 덜 가리게 작게 */
body.mobile #hudTL{font-size:12px;padding:3px 8px;gap:8px;top:6px;left:6px}
body.mobile #hudTL img{width:16px;height:16px}
body.mobile #hudTL .rate,body.mobile #saveInd{display:none}
body.mobile #hudTR{top:6px;right:6px;gap:4px}
body.mobile .hbtn{padding:4px 7px!important;font-size:11px!important;border-width:2px;box-shadow:0 0 0 1px #5b4691,0 2px 0 1px #0008}
body.mobile #toolbar{padding:4px 6px 5px;bottom:4px}
body.mobile #tabs{margin-bottom:3px}
body.mobile .tab{font-size:11px;padding:2px 8px}
body.mobile .tool{min-width:48px!important;font-size:9px;padding:2px 3px 1px}
body.mobile .tool img{width:20px;height:20px}
body.mobile #hint{font-size:10px;padding:3px 8px}
body.mobile #fxMission{top:38px;left:6px;font-size:11px;padding:2px 8px;gap:6px}
body.mobile #fxMission img{width:18px;height:18px}
body.mobile #fxMission .mbar{width:70px}
body.mobile #xmasTag{top:70px;left:6px;font-size:10px;padding:2px 8px}
body.mobile #xmasTag img{width:16px;height:16px}
body.mobile #fxTut{width:min(300px,calc(100vw - 20px));font-size:12px;padding:8px 12px;line-height:1.45}
body.mobile #fxTut .btn{padding:3px 10px;font-size:11px;margin-top:4px}
body.mobile #banner{font-size:12px;padding:5px 12px;top:40px;white-space:normal;max-width:70vw;text-align:center}
body.mobile #fxToast{top:40px;font-size:11px;padding:6px 8px;max-width:230px}
body.mobile #fxToast img{width:26px;height:26px}
body.mobile .fold{font-size:10px;padding:2px 6px}
body.mobile #tbTgl{top:-13px}
body.mobile #buildPad .mbtn{width:56px;height:56px;font-size:11px}
body.mobile #buildPad .mbtn.big{width:64px;height:64px}
body.mobile .mbtn{width:62px;height:62px;font-size:13px}
body.mobile .mbtn.big{width:76px;height:76px;font-size:15px}
body.mobile #joy{width:118px;height:118px}
body.mobile #joyKnob{width:52px;height:52px}
body.mobile #modeBack{bottom:150px}`;
document.head.appendChild(fs);
const mk = (id, parent, first) => { const b = document.createElement('button'); b.id = id; b.className = 'fold'; first ? parent.insertBefore(b, parent.firstChild) : parent.appendChild(b); return b; };
const menuTgl = mk('menuTgl', $('hudTR'));
const tbTgl = mk('tbTgl', $('toolbar'), true);
const evTgl = mk('evTgl', $('hudTL'));
function applyFold() {
  document.body.classList.toggle('hideMenu', fold.menu);
  document.body.classList.toggle('hideTB', fold.tb);
  document.body.classList.toggle('hideEv', fold.ev);
  menuTgl.textContent = fold.menu ? '메뉴 ▼' : '메뉴 접기 ▲';
  tbTgl.textContent = fold.tb ? '도구창 열기 ▲' : '도구창 접기 ▼';
  evTgl.textContent = fold.ev ? '알림 ▼' : '알림 접기 ▲';
  try { localStorage.setItem(FOLD_KEY, JSON.stringify(fold)); } catch (e) {}
  if (typeof layoutHud === 'function') requestAnimationFrame(() => { try { layoutHud(); } catch (e) {} });
}
menuTgl.onclick = () => { fold.menu = !fold.menu; applyFold(); };
tbTgl.onclick = () => { fold.tb = !fold.tb; applyFold(); };
evTgl.onclick = () => { fold.ev = !fold.ev; applyFold(); };
applyFold();
window.xUnfoldAll = () => { fold = { menu: false, tb: false, ev: false }; applyFold(); };

// '튜토리얼 다시 보기' 버튼 (만드는 법 · 설정)
const replay = () => { if (window.fxStartTutorial) fxStartTutorial(); };
const hb = document.createElement('button');
hb.className = 'btn alt'; hb.textContent = '튜토리얼 다시 보기'; hb.onclick = replay;
$('helpClose').parentNode.insertBefore(hb, $('helpClose'));
const sm = $('setModal') && $('setModal').querySelector('.modal');
if (sm) {
  const w = document.createElement('div');
  w.innerHTML = `<div class="ssec">도움말</div><div class="srow"><span>모든 기능을 다시 알려 줘요</span><button class="btn alt" id="tutReplay" style="margin:0;padding:6px 14px;font-size:14px">튜토리얼 다시 보기</button></div>`;
  const first = sm.querySelector('.ssec');
  while (w.firstElementChild) sm.insertBefore(w.firstElementChild, first);
  $('tutReplay').onclick = replay;
}

// ---------------------------------------------------------------------
// 언제 어떤 버튼을 보여 줄지
// ---------------------------------------------------------------------
const anyModal = () => [...document.querySelectorAll('.overlay')].some(o => !o.classList.contains('hidden')) ||
  ($('gachaModal') && !$('gachaModal').classList.contains('hidden')) || ($('gAd') && !$('gAd').classList.contains('hidden'));
let told = false;
setInterval(() => {
  const mob = device === 'mobile', run = typeof S !== 'undefined' && S && S.running;
  if (mob && run && !told && !anyModal()) { told = true; setTimeout(() => banner('모바일: 오른쪽 아래 빨간 "산타 걷기" 버튼을 누르면 돌아다녀요!', true), 1500); }
  const mgOpen = $('mgOverlay') && !$('mgOverlay').classList.contains('hidden');
  const cur = mgOpen && window.mgCurrent ? mgCurrent() : null;
  const walk = run && typeof mode !== 'undefined' && mode === 'walk' && !mgOpen && !anyModal();
  document.body.classList.toggle('walking', !!walk);
  joy.classList.toggle('on', mob && walk);
  $('actPad').classList.toggle('on', mob && walk);
  $('modeBack').classList.toggle('on', mob && walk);
  const build = run && typeof mode !== 'undefined' && mode === 'build' && !mgOpen && !anyModal();
  document.body.classList.toggle('building', !!(mob && build));
  $('buildPad').classList.toggle('on', mob && build);
  if (mob && build) { const d = document.querySelector('#buildPad [data-b="del"]'); d.classList.toggle('sel', tool === 'del'); d.innerHTML = tool === 'del' ? '철거<small>끄기</small>' : '철거'; }
  if (!(mob && walk) && joyId === null && (keys.a || keys.d || keys.w || keys.s) && mob) joyEnd();
  $('mgMobExit').classList.toggle('on', mob && mgOpen);
  $('mgMobPad').classList.toggle('on', mob && mgOpen && cur && cur.st === 'play' && (cur.def.id === 'snowfight' || cur.def.id === 'runner'));
  if (mob && walk && window.SANTA) {
    const cd = (sel, on) => { const el = document.querySelector(sel); if (el) el.classList.toggle('cd', on); };
    cd('#actPad [data-act="dash"]', SANTA.dashCD > 0);
    const mg = document.querySelector('#actPad [data-act="magnet"]');
    if (mg) mg.innerHTML = '자석<small>' + (SANTA.magnet ? '켜짐 ' + (SANTA.bag ? SANTA.bag.length : 0) : '꺼짐') + '</small>';
  }
}, 120);
})();
