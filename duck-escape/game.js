// 화면 그리기와 조작
// 화면 크기는 창에 맞춰 320×180 ~ 430×236 사이에서 바뀐다 (점 크기는 늘 정수배)
const BW = 430, BH = 236;
let W = 320, H = 180;
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
const A = makeArt(), BN = makeBack(NIGHT, BW, BH), BD = makeBack(DAWN, BW, BH), WORLD = makeWorld(A);
makeCityArt(A);
const CD = makeCityBack(false, BW, BH), CE = makeCityBack(true, BW, BH);
setStage(2); const CITY = makeCityWorld(A); setStage(1);
const LIT = document.createElement('canvas'); LIT.width = W; LIT.height = H; const lg = LIT.getContext('2d');
let s = newGame(), scene = 'title', cam = { x: 0, y: 40 }, parts = [], shake = 0, frame = 0, bub = [], squash = 0, qT = 0, camY = 60;
const inp = { l: 0, r: 0, d: 0, jump: 0, quack: 0 };

// ── 조작
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyX: 'quack', KeyK: 'quack' };
addEventListener('keydown', e => {
  wake();
  if (KEYS[e.code]) { if (scene === 'play') e.preventDefault(); inp[KEYS[e.code]] = 1; }
  if (e.repeat) return;
  if (e.code === 'KeyM') { mute = !mute; localStorage.setItem('duck-mute', mute ? '1' : '0'); }
  if (e.code === 'Escape' || e.code === 'KeyP') pause(scene === 'play');
  if (e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') { if (scene === 'title') start(1); else if (scene === 'pause') pause(false); }
});
addEventListener('keyup', e => { if (KEYS[e.code]) inp[KEYS[e.code]] = 0; });
addEventListener('blur', () => { for (const k in inp) inp[k] = 0; if (scene === 'play' && s.mode === 'play') pause(true); });
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
const pad = $('pad');
const touch = e => {
  e.preventDefault(); wake(); const on = new Set();
  for (const t of e.touches) { const b = document.elementFromPoint(t.clientX, t.clientY)?.closest?.('[data-k]'); if (b) on.add(b.dataset.k); }
  pad.querySelectorAll('b').forEach(b => { inp[b.dataset.k] = on.has(b.dataset.k) ? 1 : 0; b.classList.toggle('on', on.has(b.dataset.k)); });
};
for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) pad.addEventListener(n, touch, { passive: false });

function start(n = s.stage) { s = newGame(n); parts = []; bub = []; scene = 'play'; cam.x = 0; camY = cam.y; wake(); setSong(n === 2 ? 'city' : 'sneak'); $('title').hidden = $('end').hidden = $('pause').hidden = true; $('num').hidden = false; document.activeElement.blur(); }
function pause(on) { if (on && scene === 'play' && s.mode === 'play') { scene = 'pause'; setSong(null); $('pause').hidden = false; } else if (!on && scene === 'pause') { scene = 'play'; setSong(s.stage === 2 ? 'city' : s.tr ? 'chase' : 'sneak'); $('pause').hidden = true; document.activeElement.blur(); } }
$('go').onclick = () => start(1); $('go2').onclick = $('next').onclick = () => start(2); $('again').onclick = () => start(); $('res').onclick = () => pause(false);
const time = t => `${t / 3600 | 0}분 ${String((t / 60 | 0) % 60).padStart(2, '0')}초`;
const bestKey = () => s.stage === 2 ? 'duck-best2' : 'duck-best';
const best = () => +localStorage.getItem(bestKey()) || 0;
function showBest() { if (best()) $('best').textContent = '최고 기록 ' + time(best()); }
showBest();
function finish() {
  scene = 'end'; $('num').hidden = true; $('end').hidden = false;
  const rec = !best() || s.t0 < best(); if (rec) localStorage.setItem(bestKey(), s.t0); showBest(); $('next').hidden = s.stage === 2;
  $('score').innerHTML = `${time(s.t0)}${rec ? ' · 새 기록!' : ''}<br>${s.stage === 2 ? '빵' : '옥수수'} ${s.corn} / ${LV.corn.length} · ${s.stage === 2 ? '신고당한 횟수 ' + s.reports : '붙잡힌 횟수 ' + s.deaths}`;
}
function fit() {
  const d = devicePixelRatio || 1, z = Math.max(1, Math.floor(Math.min(innerWidth / 320, innerHeight / 180) * d)) / d;
  W = Math.max(320, Math.min(BW, Math.floor(innerWidth / z))); H = Math.max(180, Math.min(BH, Math.floor(innerHeight / z)));
  cv.width = LIT.width = W; cv.height = LIT.height = H; g.imageSmoothingEnabled = false;
  $('box').style.width = W * z + 'px'; $('box').style.height = H * z + 'px'; $('box').style.setProperty('--u', z + 'px');
}
addEventListener('resize', fit); fit();

// ── 알갱이 효과
const puff = (x, y, n, cs, v = 1.4, up = 0.6) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = Math.random() * v; parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, l: 18 + Math.random() * 22, c: cs[Math.random() * cs.length | 0], z: 1 + Math.random() * 2 | 0 }); } };
const FXS = {
  honk: e => { shake = 5; }, report: e => { bub.push({ x: s.p.x + 6, y: s.p.y - 4, s: 'R', t: 0 }); shake = 8; },
  jump: e => puff(e.x, e.y, 5, ['#e8dcc8', '#b9a08c'], 0.9, 0.1), land: e => { puff(e.x, e.y, 6, ['#e8dcc8', '#b9a08c'], 1.1, 0.1); squash = 6; }, flap: e => puff(e.x, e.y, 1, [C.w, C.s], 0.7, 0),
  corn: e => puff(e.x, e.y, 6, [C.y, '#fff0a0'], 1.2), key: e => { puff(e.x, e.y, 24, [C.y, '#fff0a0', C.w], 2.4); bub.push({ ...e, s: 'KEY', t: 0 }); }, stomp: e => { puff(e.x, e.y, 12, [C.w, C.s, '#e59a55'], 1.8); shake = 3; },
  hurt: e => { puff(e.x, e.y, 14, [C.w, C.s, C.r], 2); shake = 7; }, respawn: e => puff(e.x + 6, e.y + 10, 14, [C.w, C.s], 1.6), hide: e => puff(e.x, e.y, 10, [C.h, C.H], 1.4), boing: e => puff(e.x, e.y, 10, [C.h, C.H], 1.6),
  quack: e => { qT = 14; bub.push({ ...e, s: 'Q', t: 0 }); }, bark: e => bub.push({ ...e, s: '!', t: 0 }), spot: e => bub.push({ ...e, s: '!', t: 0 }), check: e => puff(e.x, e.y, 18, [C.g, C.y, C.w], 2),
  gate: e => { puff(e.x, e.y, 26, [C.n, C.N], 2.6); shake = 14; }, smash: e => { puff(e.x, e.y, 14, [C.n, C.h, C.N], 2.8, 1.4); shake = 4; }, splash: e => { puff(e.x, e.y, 34, ['#d3f1f7', '#6fb7dc', C.w], 2.6, 1.8); },
};
function update() {
  if (scene === 'play' || scene === 'end') {
    step(s, inp);
    for (const e of s.ev) { FXS[e.t]?.(e); SFX[e.t]?.(); if (e.t === 'gate') setSong('chase'); if (e.t === 'win') { s.t0 = s.t; setSong('dawn'); } }
    if (s.mode === 'win' && s.winT === 230) finish();
    const p = s.p, tx = p.x + 6 - W / 2 + (s.stage === 2 ? 40 : s.tr && s.mode === 'play' ? 28 : p.f * 22), ty = p.y + 20 - H * 0.73;
    cam.x += (tx - cam.x) * 0.09;
    // 위아래는 땅을 밟았을 때, 또는 화면 끝에 가까울 때만 따라간다
    if (p.gr) camY = ty; else if (p.y - camY < 34) camY = p.y - 34; else if (p.y > camY + H * 0.73) camY = ty;
    cam.y += (camY - cam.y) * 0.1;
  } else if (scene === 'title') { cam.x = 0; cam.y = 192 - H * 0.73; }
  cam.x = Math.max(0, Math.min(LW * T - W, cam.x)); cam.y = Math.max(0, Math.min(LH * T - H - 8, cam.y));
  if (shake > 0) shake--; if (squash > 0) squash--; if (qT > 0) qT--;
  parts = parts.filter(q => { q.x += q.vx; q.y += q.vy; q.vy += 0.06; return --q.l > 0; });
  bub = bub.filter(b => ++b.t < 34);
}

// ── 그리기
function layer(B, cx) { g.drawImage(B.sky, 0, 0, BW, BH, 0, H - BH, BW, BH); for (const [im, k] of B.layers) { const o = -Math.floor(cx * k) % 512; g.drawImage(im, o, H - BH); g.drawImage(im, o + 512, H - BH); } }
function glow(x, y, r, a) { for (const k of [1, 0.72, 0.45]) { lg.globalAlpha = a; lg.beginPath(); lg.arc(Math.round(x), Math.round(y), Math.round(r * k), 0, 7); lg.fill(); } }
function draw() {
  frame++;
  const jig = shake ? (frame % 2 ? 1 : -1) * Math.min(3, shake / 2) : 0, cx = Math.round(cam.x + jig), cy = Math.round(cam.y), p = s.p;
  const day = Math.max(0, Math.min(1, (cam.x / T - 100) / 100));
  if (s.stage === 2) return drawCity(cx, cy);
  layer(BN, cam.x);
  for (let i = 0; i < 46; i++) { const x = (i * 73 + 9) % W, y = (i * 37 + 5) % 84; if ((frame + i * 29) % 180 > 14) { g.fillStyle = i % 5 ? '#8f9fd8' : '#fff'; g.fillRect(x, y, 1, 1); if (i % 11 === 0) g.fillRect(x - 1, y, 3, 1), g.fillRect(x, y - 1, 1, 3); } }
  if (day) { g.globalAlpha = day; layer(BD, cam.x); g.globalAlpha = 1; }
  // 달이 지고 해가 뜬다
  const disc = (x, y, r, c, c2) => { for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j + r * 0.6) | 0; g.fillStyle = c; g.fillRect(x - w, y + j | 0, w * 2, 1); if (c2 && j > -r / 2) { g.fillStyle = c2; g.fillRect(x - w, y + j | 0, Math.max(2, w * 0.4), 1); } } };
  if (day < 0.7) { const y = 32 + day * 130 | 0; disc(W - 58, y, 14, '#fff6d0', '#e5d9ae'); g.fillStyle = '#e5d9ae'; g.fillRect(W - 56, y - 6, 5, 4); g.fillRect(W - 63, y + 2, 3, 3); g.fillRect(W - 52, y + 4, 3, 2); }
  if (day > 0.45) disc(W - 84, H - 30 - (day - 0.45) * 150 | 0, 17, '#fff0b8', null);
  if (day > 0.45 || day < 0.7) for (const [im, k] of (day > 0.5 ? BD : BN).layers) { const o = -Math.floor(cam.x * k) % 512; g.drawImage(im, o, H - BH); g.drawImage(im, o + 512, H - BH); }
  g.save(); g.translate(-cx, -cy);
  g.drawImage(WORLD, cx, cy, W, H, cx, cy, W, H);
  const see = x => x > cx - 90 && x < cx + W + 40;
  // 추격전 상자 (트랙터가 지나가면 부서짐)
  for (let x = GATE; x < POND; x++) if (see(x * T) && !(s.tr && x * T < s.tr.x + TR_W)) for (const y of [10, 11]) { const t = tileAt(x, y); if (t === 2) g.drawImage(A.crate, x * T, y * T); if (t === 4) g.drawImage(A.hayb, x * T, y * T); }
  const pad5 = 142 * T; g.drawImage(A.roll[Math.abs(p.x + 6 - pad5 - 8) < 16 && p.vy < -6 ? 1 : 0], pad5 - 2, 12 * T - 17);
  const mx = Math.round(s.mv.x), my = LV.mover.y; for (let i = 0; i < 3; i++) g.drawImage(A.plank, mx + i * 16, my); g.fillStyle = C.k; g.fillRect(mx, my, 1, 6); g.fillRect(mx + 47, my, 1, 6);
  LV.checks.forEach((x, n) => { if (n) g.drawImage(A.scare[s.cp >= n ? 1 : 0], x - 8, 12 * T - 41); });
  if (s.open) { g.fillStyle = C.N; g.fillRect(GATE * T - 1, 12 * T - 66, 4, 66); } else g.drawImage(A.gate, GATE * T - 2, 12 * T - 66);
  // 밤 색 입히기
  const N = 1 - day; if (N > 0) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = N * 0.5; g.fillStyle = '#5a68c0'; g.fillRect(cx, cy, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // 불빛
  lg.globalAlpha = 1; lg.clearRect(0, 0, W, H); lg.fillStyle = '#ffd070';
  if (N > 0) { const f = Math.sin(frame / 9) * 1.5; glow(61 - cx, 12 * T - 27 - cy, 34 + f, 0.13 * N); for (const e of s.foes) if (e.k === 'farmer' && !e.dead) glow(e.x + 7 + e.f * 13 - cx, e.y + 24 - cy, 46 + f, 0.13); }
  if (s.tr) { const x = Math.round(s.tr.x) + 70 - cx, y = 12 * T - 33 - cy; lg.globalAlpha = 0.07; for (const n of [40, 64, 84, 100]) for (let i = 0; i < n; i++) lg.fillRect(x + i, y - 2 - (i >> 2), 1, 6 + (i >> 1)); }
  g.drawImage(LIT, cx, cy);

  LV.corn.forEach(([x, y], n) => { if (!s.got[n] && see(x)) g.drawImage(A.corn, x - 6, y - 7 + Math.round(Math.sin(frame / 18 + n) * 1.5)); });
  LV.keys.forEach(([x, y], n) => { if (!s.keys[n] && see(x)) { const o = Math.round(Math.sin(frame / 16) * 2); g.drawImage(A.key, x - 6, y - 10 + o); if (frame % 24 < 8) { g.fillStyle = C.w; const a = [[-8, -8], [8, -3], [-6, 8]][(frame / 24 | 0) % 3]; g.fillRect(x + a[0] - 1, y + a[1] + o, 3, 1); g.fillRect(x + a[0], y + a[1] - 1 + o, 1, 3); } } });
  for (const e of s.foes) if (see(e.x)) drawFoe(e);
  pond(cx, p, WORLD);
  for (const h of LV.hay) if (see(h)) g.drawImage(A.stack, h - 4, 12 * T - 27 + (p.hide && Math.abs(p.x - h) < 34 && frame % 40 < 4 ? 1 : 0));
  if (p.hide) eyes(p);
  if (s.tr) { const x = Math.round(s.tr.x), on = !s.tr.wait; g.drawImage(A.tractor[on ? (frame >> 2) & 1 : 0], x - 10, 12 * T - 65 + (frame % 8 < 4 ? 1 : 0)); if (scene === 'play' && s.mode === 'play' && frame % 5 === 0) { parts.push({ x: x + 51, y: 12 * T - 58, vx: -0.4, vy: -0.7, l: 32, c: '#8c8ca3', z: 3 }); if (on) puff(x + 6, 12 * T, 2, ['#b9a08c', '#8a5a3c'], 1.6, 1); } }
  for (const q of parts) { g.fillStyle = q.c; g.fillRect(q.x | 0, q.y | 0, q.z, q.z); }
  for (const b of bub) drawBub(b);
  g.restore();
  if (scene === 'title') { g.fillStyle = '#0b0b1c'; g.globalAlpha = 0.25; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } else if (s.mode === 'play') hud();
}
function pond(cx, p, world) {
  if (cx + W > POND * T) { [[236, 0], [239, 1]].forEach(([x, k], i) => g.drawImage(A.friend[k], x * T, 12 * T - 20 + Math.round(Math.sin(frame / 22 + i * 2)))); for (let i = 0; i < 3; i++) g.drawImage(A.tiny[0], 237 * T + 8 + i * 13 - 22, 12 * T - 4 + Math.round(Math.sin(frame / 18 + i))); }
  drawDuck(p);
  if (cx + W > (POND - 1) * T) { // 물결 앞쪽
    g.globalAlpha = 0.62; g.drawImage(world, POND * T, 12 * T + 8, 288, 40, POND * T, 12 * T + 8, 288, 40); g.globalAlpha = 1;
    g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) g.fillRect(POND * T + ((i * 41 + frame * 0.15) % 280 | 0), 12 * T + 9 + (i * 7) % 26, 5 + i % 4, 1);
  }
}
function drawCity(cx, cy) {
  const p = s.p, dusk = Math.max(0, Math.min(1, (cam.x / T - 90) / 110)), see = x => x > cx - 100 && x < cx + W + 60;
  layer(CD, cam.x); if (dusk) { g.globalAlpha = dusk; layer(CE, cam.x); g.globalAlpha = 1; }
  g.save(); g.translate(-cx, -cy);
  g.drawImage(CITY, cx, cy, W, H, cx, cy, W, H);
  // 신호등
  for (const r of ROADS) if (r.light) for (const x of [r.a * T - 16, r.b * T + 10]) if (see(x)) {
    const stop = red(s.t), soon = stop && s.t % 420 > 130;
    g.fillStyle = C.k; g.fillRect(x + 2, 12 * T - 74, 3, 74); g.fillRect(x - 3, 12 * T - 94, 13, 24);
    g.fillStyle = stop ? '#3a2b36' : C.r; g.fillRect(x, 12 * T - 91, 7, 7);
    g.fillStyle = stop && !(soon && frame % 16 < 8) ? '#6dff6a' : '#24382c'; g.fillRect(x, 12 * T - 80, 7, 7);
  }
  // 사람 시야
  for (const e of s.people) if (see(e.x)) {
    const R = LOOK[e.kind].range, x = Math.round(e.x) + 7;
    g.fillStyle = e.see ? '#ff5a4a' : '#ffe27a';
    for (const [n, a] of [[R, 0.16], [R * 0.66, 0.1], [R * 0.33, 0.1]]) { g.globalAlpha = a; for (let i = 6; i < n; i++) { const h = 6 + i * 0.3 | 0; g.fillRect(x + i * e.f, 12 * T - Math.min(30, h), 1, Math.min(30, h)); } }
    g.globalAlpha = 1;
  }
  LV.corn.forEach(([x, y], n) => { if (!s.got[n] && see(x)) g.drawImage(A.bread, x - 6, y - 5 + Math.round(Math.sin(frame / 18 + n) * 1.5)); });
  for (const e of s.people) if (see(e.x)) {
    const k = e.see ? 2 : LOOK[e.kind].v ? (frame >> 3) & 1 : 0, x = Math.round(e.x) - 4;
    g.drawImage(A.people[e.kind][k][e.f > 0 ? 0 : 1], x, 12 * T - 39);
    if (e.see) drawBub({ x: e.x + 7, y: e.y + 6, s: '!', t: 5 });
  }
  for (const e of s.foes) if (see(e.x)) drawFoe(e);
  pond(cx, p, CITY);
  LV.hay.forEach((h, i) => { if (see(h)) g.drawImage(A.hides[i % 2], h - 2, 12 * T - 27 + (p.hide && Math.abs(p.x - h) < 34 && frame % 40 < 4 ? 1 : 0)); });
  if (p.hide) eyes(p);
  // 차 (도로 구간 안에서만 보인다)
  const cars = carsNow(s);
  for (const c of cars) if (see(c.x)) {
    const r = ROADS[c.i];
    g.save(); g.beginPath(); g.rect(r.a * T, 0, (r.b - r.a) * T, LH * T); g.clip();
    g.drawImage(A.cars[c.kind][c.v ? (frame >> 2) & 1 : 0], Math.round(c.x) - 1, c.y - 1);
    g.restore();
  }
  for (const q of parts) { g.fillStyle = q.c; g.fillRect(q.x | 0, q.y | 0, q.z, q.z); }
  for (const b of bub) drawBub(b);
  g.restore();
  if (scene === 'title' || s.mode !== 'play') return;
  // 화면 밖에서 다가오는 차 알림
  if (cars.some(c => c.v && c.x > cx + W && c.x < cx + W + 130 && p.x > ROADS[c.i].a * T - 40 && p.x < ROADS[c.i].b * T) && frame % 20 < 12) {
    const y = 12 * T - 14 - cy; g.fillStyle = C.k; g.fillRect(W - 24, y - 9, 20, 18); g.fillStyle = C.y; g.fillRect(W - 22, y - 7, 16, 14);
    g.fillStyle = C.k; g.fillRect(W - 15, y - 5, 3, 6); g.fillRect(W - 15, y + 3, 3, 3);
  }
  hud();
}
function eyes(p) { const x = Math.round(p.x) + 2, y = 12 * T - 16; g.fillStyle = C.k; g.fillRect(x - 2, y - 1, 12, 5); g.fillStyle = C.w; g.fillRect(x, y, 3, 3); g.fillRect(x + 5, y, 3, 3); g.fillStyle = C.k; if (frame % 90 > 5) { g.fillRect(x + 1, y + 1, 1, 2); g.fillRect(x + 6, y + 1, 1, 2); } }
function drawDuck(p) {
  if (p.hide || (p.inv && s.mode === 'play' && !p.st && frame % 8 < 3)) return;
  const D = A.duck; let k = 'idle';
  if (s.mode === 'win') k = p.y > 12 * T - p.h ? 'swim' : 'fall';
  else if (p.st) k = 'hurt'; else if (qT) k = 'quack';
  else if (!p.gr) k = p.gl ? (frame % 10 < 5 ? 'fall' : 'jump') : p.vy < 0 ? 'jump' : 'fall';
  else if (Math.abs(p.vx) > 0.3) k = ['w1', 'w2', 'w3', 'w2'][(frame / 5 | 0) % 4];
  else if (frame % 170 < 7) k = 'blink'; else if (frame % 60 < 30) k = 'idle2';
  const im = D[k][p.f > 0 ? 0 : 1], q = squash && p.gr ? 2 : 0, x = Math.round(p.x) - 8 + (p.f > 0 ? 0 : 0), y = Math.round(p.y + p.h) - 27;
  g.drawImage(im, x - q / 2, y + q, 28 + q, 28 - q);
}
function drawFoe(e) {
  const d = e.f > 0 ? 0 : 1, w = (frame >> (e.st === 'chase' ? 2 : 3)) & 1, stun = e.st === 'stun', mv = !stun && e.st !== 'alert' && e.st !== 'tired';
  let im;
  if (e.k === 'chicken') im = A.chicken[e.dead || stun ? 2 : w][d];
  else if (e.k === 'dog') im = A.dog[(mv ? w : 0) + (e.st === 'chase' || e.st === 'alert' || e.dead ? 2 : 0)][d];
  else if (e.k === 'farmer') im = A.farmer[(mv ? w : 0) + (e.st === 'chase' || e.st === 'alert' ? 2 : 0)][d];
  else im = A[e.k][(e.k === 'crow' ? frame >> 3 : w) & 1][d];
  const x = Math.round(e.x + e.w / 2 - im.width / 2), y = Math.round(e.y + e.h - im.height + 1 + (e.k === 'crow' ? 6 : 0));
  if (e.dead) { g.save(); g.translate(0, y * 2 + im.height); g.scale(1, -1); g.drawImage(im, x, y); g.restore(); } else g.drawImage(im, x, y);
  if (stun) for (let i = 0; i < 3; i++) { const a = frame / 10 + i * 2.1; g.fillStyle = C.k; g.fillRect(e.x + e.w / 2 + Math.cos(a) * 10 - 1 | 0, y - 5 + Math.sin(a) * 3 | 0, 4, 4); g.fillStyle = C.y; g.fillRect((e.x + e.w / 2 + Math.cos(a) * 10 | 0), (y - 4 + Math.sin(a) * 3 | 0), 2, 2); }
  if (e.st === 'tired') { g.fillStyle = '#9fe0ff'; g.fillRect(x + im.width / 2, y - 5 + (frame >> 3) % 4, 2, 3); }
}
function drawBub(b) {
  const x = Math.round(b.x), y = Math.round(b.y - 14 - Math.min(5, b.t));
  if (b.s === '!') { g.fillStyle = C.k; g.fillRect(x - 3, y - 7, 7, 15); g.fillStyle = C.r; g.fillRect(x - 1, y - 5, 3, 7); g.fillRect(x - 1, y + 4, 3, 2); }
  if (b.s === 'R') { g.fillStyle = C.k; g.fillRect(x - 15, y - 9, 30, 18); g.fillStyle = frame % 16 < 8 ? C.r : C.b; g.fillRect(x - 13, y - 7, 26, 14); g.fillStyle = C.w; g.fillRect(x - 8, y - 2, 16, 4); g.fillRect(x - 2, y - 5, 4, 10); }
  if (b.s === 'Q') { const r = 6 + b.t * 3; g.fillStyle = '#fff'; g.globalAlpha = Math.max(0, 1 - b.t / 26); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; g.fillRect(b.x + Math.cos(a) * r | 0, b.y + Math.sin(a) * r | 0, 2, 2); } g.globalAlpha = 1; }
}
let tipT = '';
function hud() {
  for (let i = 0; i < 3; i++) { g.drawImage(i < s.p.hp ? A.heart : A.heartOff, 6 + i * 14, 6); if (s.stage === 1) g.drawImage(s.keys[i] ? A.key : A.keyOff, 56 + i * 13, 3); }
  g.drawImage(s.stage === 2 ? A.bread : A.corn, W - 44, s.stage === 2 ? 6 : 4);
  if (s.stage === 2) { // 신고 게이지
    g.fillStyle = C.k; g.fillRect(56, 7, 64, 10); g.fillStyle = '#3a3850'; g.fillRect(58, 9, 60, 6);
    g.fillStyle = s.sus > 65 && frame % 12 < 6 ? C.w : s.sus > 40 ? C.r : C.y; g.fillRect(58, 9, Math.round(60 * s.sus / 100), 6);
    g.fillStyle = C.w; g.fillRect(123, 8, 2, 5); g.fillRect(123, 14, 2, 2);
  }
  $('num').textContent = s.corn;
  if (!s.p.gr && s.p.glide < 50) { const x = Math.round(s.p.x - cam.x) - 3, y = Math.round(s.p.y - cam.y) - 12; g.fillStyle = C.k; g.fillRect(x, y, 20, 4); g.fillStyle = '#9fe0ff'; g.fillRect(x + 1, y + 1, 18 * s.p.glide / 50, 2); }
}
function tip() {
  let t = '';
  if (scene === 'play' && s.mode === 'play') {
    if (s.sus > 65) t = '들키겠어! 숨거나 멀리 가요';
    else if (s.stage === 1 && s.tr && s.p.x < 182 * T) t = '달려! 상자는 뛰어넘어!';
    else if (s.stage === 1 && !s.open && s.p.x > (GATE - 3) * T && !s.keys.every(Boolean)) t = `잠겼어요. ${s.keys.map((k, i) => k ? '' : ['마당', '헛간 2층', '옥수수밭'][i]).filter(Boolean).join(', ')}에서 열쇠를 찾아요!`;
    else t = LV.signs.find(q => Math.abs(q.x + 4 - s.p.x) < 40)?.t || '';
  }
  if (t !== tipT) $('tip').textContent = tipT = t;
}
let last = 0, acc = 0;
function loop(t) { acc += Math.min(100, t - last); last = t; let n = 0; while (acc >= 1000 / 60 - 0.5) { acc -= 1000 / 60; if (scene !== 'pause') update(); n++; } if (n) { draw(); tip(); } if (!window.__hold) requestAnimationFrame(loop); }
requestAnimationFrame(loop);
