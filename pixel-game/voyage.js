// 출항 장면: 배 타고 나가기 → 바다 건너기 → 도착해서 항구 앞에 내리기
'use strict';
let voyage = null;   // { step: 'out' | 'sea' | 'in', t, all, title, ready }
// 내리는 곳 (선장 바로 앞)
const dock = () => me.world === 2 ? { x: 620 * 16 + 8, y: 156 * 16 } : { x: 120 * 16 + 8, y: 135 * 16 };
const VOY = { out: 3, sea: 2.2, in: 3, fade: .45 };

function startVoyage(title) {
  voyage = { step: 'out', t: 0, all: 0, title, ready: false };
  Object.assign(me, { ...dock(), dir: 0, mv: 0, riding: false, fishing: null, emoteT: 0, swingT: 0 });
  mouse.down = false; for (const k in keys) keys[k] = false;
  $('hud').classList.add('hidden'); $('tip') && ($('tip').textContent = '');
  SFX.play('portal');
}

function updateVoyage(dt) {
  const v = voyage; if (!v) return;
  v.t += dt; v.all += dt;
  if (v.step === 'out' && v.t >= VOY.out) { v.step = 'sea'; v.t = 0; }
  else if (v.step === 'sea' && v.t >= VOY.sea && v.ready) { v.step = 'in'; v.t = 0; SFX.play('buff'); }   // 서버에 붙을 때까지는 바다에서 기다림
  else if (v.step === 'in' && v.t >= VOY.in) {
    voyage = null;
    if (!playing) return;
    Object.assign(me, { ...dock(), dir: 0, mv: 0 });
    $('hud').classList.remove('hidden'); updateHud();
    banner('항구 도착', NET.on ? NET.chName : '혼자만의 바다');
  }
}

// ---------- 그림 ----------
const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
function box(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

function drawSky(horizon, scroll) {
  ['#5ab0ee', '#76c2f4', '#94d4f8', '#b8e6fa', '#dcf4fc'].forEach((c, i) => box(0, horizon * i / 5, VW, horizon / 5 + 1, c));
  for (let r = 9; r > 0; r -= 3) pxDot(ctx, VW - 60, 36, r * 3, r > 6 ? '#ffe89a' : r > 3 ? '#fff2b8' : '#fffbe0');
  for (let i = 0; i < 5; i++) {   // 구름
    const x = ((i * 157 - scroll * (.15 + i % 3 * .06)) % (VW + 120) + VW + 120) % (VW + 120) - 60, y = 18 + (i * 29) % Math.max(20, horizon - 60);
    box(x, y + 6, 46, 8, '#ffffff'); box(x + 8, y, 22, 8, '#ffffff'); box(x + 22, y + 3, 18, 6, '#ffffff'); box(x + 4, y + 14, 38, 2, '#cfe8f8');
  }
  for (let i = 0; i < 3; i++) {   // 갈매기
    const x = ((i * 211 + now * 26 - scroll * .2) % (VW + 40)) - 20, y = 34 + i * 17 + Math.sin(now * 2 + i) * 4, f = Math.floor(now * 5 + i) % 2 ? -2 : 1;
    pxLine(ctx, x - 5, y + f, x, y, 1, '#ffffff'); pxLine(ctx, x, y, x + 5, y + f, 1, '#ffffff');
  }
}

function drawSea(horizon, scroll, from, to) {
  if (from === horizon) { box(0, horizon, VW, VH - horizon, '#2f7ec4'); box(0, horizon, VW, 3, '#bfe6f8'); }
  for (let y = from; y < to; y += 9) {
    const depth = (y - horizon) / Math.max(1, VH - horizon), sp = .3 + depth * 1.2;
    for (let i = -1; i < VW / 46 + 1; i++) {
      const x = i * 46 + (((y * 13) % 46) - (scroll * sp + now * 8) % 46);
      box(x, y + Math.sin(now * 2 + y + i) * 1.5, 10 + depth * 12, 2, depth > .5 ? '#4a9ada' : '#6ab4e8');
    }
  }
}

function drawDock(x, y) {   // x: 부두의 오른쪽 끝, y: 갑판 높이
  for (let px = x - 14; px > -20; px -= 34) { box(px - 1, y, 9, 44, OUT); box(px, y, 7, 43, '#6a4424'); }
  box(-10, y - 2, x + 10, 12, OUT); box(-10, y, x + 8, 8, '#b47a44');
  for (let px = x - 16; px > -10; px -= 16) box(px, y, 2, 8, '#8a5a30');
  // 창고와 등대
  const hx = x - 170; box(hx - 2, y - 44, 58, 42, OUT); box(hx, y - 42, 54, 40, '#e8d4b0'); box(hx - 8, y - 56, 70, 16, OUT); box(hx - 6, y - 54, 66, 12, '#c8483a');
  box(hx + 20, y - 24, 14, 22, '#6a4424'); box(hx + 6, y - 32, 9, 9, '#8ad4ff'); box(hx + 39, y - 32, 9, 9, '#8ad4ff');
  const lx = x - 230; box(lx - 2, y - 92, 24, 90, OUT); for (let i = 0; i < 6; i++) box(lx, y - 90 + i * 15, 20, 15, i % 2 ? '#e8414f' : '#ffffff');
  box(lx - 3, y - 106, 26, 14, OUT); box(lx, y - 104, 20, 10, Math.floor(now * 2) % 2 ? '#ffe04a' : '#fff6c0');
  box(x - 30, y - 16, 13, 14, OUT); box(x - 28, y - 14, 9, 10, '#a06a38'); box(x - 8, y - 12, 6, 12, OUT); box(x - 7, y - 11, 4, 10, '#4a3420');
}

// 배: cx 가운데, y 갑판 높이, sail 0(접힘)~1(펼침). rider 는 갑판 위에서 배와 함께 그릴 것
function drawShip(cx, y, sail, rider) {
  box(cx - 3, y - 90, 7, 90, OUT); box(cx - 2, y - 89, 5, 89, '#8a5a30');
  const fl = Math.sin(now * 6) * 2;
  box(cx + 3, y - 90, 18, 10, OUT); box(cx + 4, y - 89 + fl * .5, 16, 8, '#e8414f');
  const h = 8 + sail * 46, bulge = sail * (6 + Math.sin(now * 3) * 2);
  box(cx - 34, y - 80, 68, 4, OUT);
  for (let r = 0; r < h; r += 2) {
    const b = Math.sin(Math.PI * r / h) * bulge;
    box(cx - 31, y - 76 + r, 62 + b, 3, OUT); box(cx - 29, y - 76 + r, 58 + b, 2, Math.floor(r / 10) % 2 ? '#e8414f' : '#fff6e0');
  }
  if (rider) rider();
  for (let r = 0; r < 26; r += 2) {   // 선체
    const in1 = r * .9, in2 = r * .45;
    box(cx - 56 + in2 - 2, y - 2 + r, 112 - in2 - in1 + 4, 3, OUT);
    box(cx - 56 + in2, y - 2 + r, 112 - in2 - in1, 2, r < 4 ? '#d8a060' : r % 8 === 0 ? '#6a4020' : '#96602c');
  }
  box(cx + 52, y - 12, 4, 12, '#6a4020'); box(cx - 58, y - 16, 5, 16, '#6a4020');
  for (let i = -2; i <= 2; i++) { box(cx + i * 17 - 4, y + 7, 8, 8, OUT); box(cx + i * 17 - 2, y + 9, 4, 4, '#8ad4ff'); }
}

function foam(cx, y, dir) {
  for (let i = 0; i < 16; i++) {
    const k = (now * 1.6 + i / 16) % 1;
    box(cx - dir * (40 + k * 60) + Math.sin(i * 7) * 5, y + 20 + Math.sin(i * 3 + now * 5) * 3 - k * 4, 6 - k * 4, 3, '#ffffff');
  }
}

function drawVoyage() {
  const v = voyage, t = v.t;
  ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false;
  const horizon = Math.round(VH * .46), deck = Math.round(VH * .72), mid = VW / 2, dockEnd = Math.round(VW * .42), berth = dockEnd + 62;
  const scroll = v.all * (v.step === 'sea' ? 90 : 20);
  drawSky(horizon, scroll);
  drawSea(horizon, scroll, horizon, deck + 14);
  const bob = Math.sin(now * 2.4) * 2.5;
  const walker = (x, y, moving, dir) => drawChar(me.job, me.adv, x, y, dir, moving ? 1 : 0, moving ? now : 0, 1, false, 0, 0, 0, me.look);
  let shipX = berth, sail = 0, aboard = true, ashore = null;
  if (v.step === 'out') {   // 부두를 걸어 배에 타고 → 돛을 펴고 → 떠남
    const walk = t / 1.1;
    if (walk < 1) { aboard = false; ashore = { x: dockEnd - 90 + (berth - 24 - (dockEnd - 90)) * walk, moving: true, dir: 2 }; }
    sail = ease((t - 1) / .7);
    shipX = berth + ease((t - 1.5) / 1.5) ** 2 * (VW - berth + 90);
  } else if (v.step === 'sea') { shipX = mid + Math.sin(now * .8) * 10; sail = 1; }
  else {   // 배가 들어와 서고 → 돛을 접고 → 걸어서 내림
    const come = ease(t / 1.5);
    shipX = VW + 90 + (berth - VW - 90) * come;
    sail = 1 - ease((t - 1) / .6);
    const walk = (t - 1.7) / 1.2;
    if (walk > 0) { aboard = false; ashore = { x: berth - 24 + (dockEnd - 70 - (berth - 24)) * clamp(walk, 0, 1), moving: walk < 1, dir: walk < 1 ? 1 : 0 }; }
  }
  const sy = deck + bob;
  if (v.step !== 'sea') drawDock(dockEnd, deck);
  const moving = v.step === 'sea' || (v.step === 'out' && t > 1.6) || (v.step === 'in' && t < 1.4);
  if (moving) foam(shipX, sy, v.step === 'in' ? -1 : 1);
  drawShip(shipX, sy, sail, aboard ? () => walker(shipX - 24, sy + 1, false, v.step === 'in' ? 1 : 2) : null);
  drawSea(horizon, scroll, deck + 30, VH);
  if (ashore) walker(ashore.x, deck + 1, ashore.moving, ashore.dir);

  const dark = v.step === 'out' && v.all < VOY.fade ? 1 - v.all / VOY.fade : v.step === 'in' && t > VOY.in - VOY.fade ? (t - (VOY.in - VOY.fade)) / VOY.fade : 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const msg = v.step === 'out' ? '출항!' : v.step === 'sea' ? `${v.title}(으)로 항해 중` + '.'.repeat(1 + Math.floor(now * 3) % 3) : '항구에 도착했어요';
  ctx.font = `${Math.round(S * 6) + 4}px Galmuri11, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.strokeText(msg, cv.width / 2, cv.height * .16); ctx.fillStyle = '#ffffff'; ctx.fillText(msg, cv.width / 2, cv.height * .16);
  if (dark > 0) { ctx.globalAlpha = clamp(dark, 0, 1); ctx.fillStyle = OUT; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  labels = []; parts = [];
}
