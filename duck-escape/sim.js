// 게임 규칙. 화면과 소리는 모르고, 일어난 일은 s.ev 에 담아 알려 준다. (1초에 60번 step)
const FARMLV = buildLevel(), CITYLV = buildCity();
let LV = FARMLV;
const setStage = n => { LV = n === 2 ? CITYLV : FARMLV; };
const SIZE = { chicken: [14, 14], dog: [22, 15], farmer: [14, 34], crow: [14, 10], hedgehog: [16, 10] };
const TR_W = 66;

function newGame(stage = 1) {
  setStage(stage);
  return {
    stage, sus: 0, reports: 0, ph: ROADS.map(() => 0),
    people: (LV.people || []).map(([x, a, b, kind]) => ({ x: x * T, a: a * T, b: b * T, y: 12 * T - 36, kind, f: -1, tm: 0, see: false })),
    t: 0, mode: 'play', ev: [], got: LV.corn.map(() => 0), keys: [0, 0, 0], cp: 0, open: 0, deaths: 0, corn: 0,
    tr: null, prev: {}, winT: 0,
    mv: { x: LV.mover.x0, dx: 0 },
    p: { x: LV.checks[0], y: 12 * T - 20, w: 12, h: 20, vx: 0, vy: 0, f: 1, gr: true, coy: 0, buf: 0, glide: 50, hp: 3, inv: 0, hide: false, q: 0, safe: LV.checks[0], safeY: 12 * T - 20, drop: 0, st: 0, onMv: false },
    foes: LV.foes.map(([k, x, a, b, top]) => {
      const [w, h] = SIZE[k];
      return { k, w, h, x: x * T, y: (top || 12) * T - h, x0: x * T, y0: (top || 12) * T - h, a: (a || x - 4) * T, b: (b || x + 4) * T, f: -1, vy: 0, st: 'walk', tm: 0, dead: 0 };
    }),
  };
}
const tileAt = (x, y) => x < 0 ? 1 : (x >= LW || y < 0 || y >= LH) ? 0 : LV.g[y * LW + x];
function solid(s, x, y) {
  if (s.stage === 1 && x === GATE && !s.open && y < 12) return true;
  const t = tileAt(x, y);
  return t !== 0 && t !== 3;
}
function moveX(s, o, dx) {
  o.x += dx;
  const y0 = Math.floor(o.y / T), y1 = Math.floor((o.y + o.h - 0.01) / T);
  const cx = Math.floor((dx > 0 ? o.x + o.w - 0.01 : o.x) / T);
  for (let y = y0; y <= y1; y++) if (solid(s, cx, y)) { o.x = dx > 0 ? cx * T - o.w : (cx + 1) * T; return true; }
  return false;
}
function moveY(s, o, dy) { // 1 착지, -1 머리 부딪힘
  const old = o.y + o.h; o.y += dy;
  const x0 = Math.floor(o.x / T), x1 = Math.floor((o.x + o.w - 0.01) / T);
  if (dy >= 0) {
    const cy = Math.floor((o.y + o.h) / T);
    for (let x = x0; x <= x1; x++)
      if (solid(s, x, cy) || (tileAt(x, cy) === 3 && old <= cy * T + 0.01 && !o.drop)) { o.y = cy * T - o.h; o.on = tileAt(x, cy); return 1; }
  } else {
    const cy = Math.floor(o.y / T);
    for (let x = x0; x <= x1; x++) if (solid(s, x, cy)) { o.y = (cy + 1) * T; return -1; }
  }
  return 0;
}
const hit = (a, b, m = 2) => a.x + m < b.x + b.w && a.x + a.w - m > b.x && a.y + m < b.y + b.h && a.y + a.h > b.y;
const say = (s, t, x, y) => s.ev.push({ t, x, y });

function startTractor(s) { s.tr = { x: (GATE - 1) * T - TR_W - 70, wait: 50, v: 0 }; }
function respawn(s, full) {
  const p = s.p;
  if (full) { p.hp = 3; s.deaths++; }
  if (s.tr) { p.x = (GATE + 2) * T; p.y = 12 * T - p.h; startTractor(s); }
  else if (full) { p.x = LV.checks[s.cp]; p.y = 12 * T - p.h; }
  else { p.x = p.safe; p.y = p.safeY; }
  p.vx = p.vy = 0; p.inv = 100; p.ride = 0; s.sus = 0; p.hide = false; say(s, 'respawn', p.x, p.y);
}
function hurt(s, from, back) {
  const p = s.p;
  if (p.inv && !back) return;
  p.hp--; say(s, 'hurt', p.x + 6, p.y + 8);
  if (p.hp <= 0) return respawn(s, true);
  if (back) return respawn(s, false);
  p.inv = 90; p.vy = -3; p.vx = p.x < from ? -2.4 : 2.4; p.st = 14; p.hide = false;
}

function step(s, i) {
  s.t++; s.ev = [];
  const p = s.p, pj = i.jump && !s.prev.jump, pq = i.quack && !s.prev.quack;
  s.prev = { jump: i.jump, quack: i.quack };
  if (s.mode === 'win') { // 연못에서 헤엄
    s.winT++; const wy = 12 * T - p.h + 7;
    if (p.y < wy) { p.vy += 0.2; p.y = Math.min(wy, p.y + p.vy); if (p.y === wy) say(s, 'splash', p.x + 6, wy + 14); }
    p.f = 1; p.gr = true; p.vx = 0; if (p.x < (POND + 6) * T) p.x += 0.7;
    return s;
  }
  // 움직이는 널빤지
  const m = LV.mover, c = (1 - Math.cos(s.t / 70)) / 2, nx = m.x0 + (m.x1 - m.x0) * c;
  s.mv.dx = nx - s.mv.x; s.mv.x = nx;
  if (p.onMv) moveX(s, p, s.mv.dx);
  if (p.ride) { const c = carsNow(s).find(c => c.id === p.ride); if (c) moveX(s, p, -c.v); }

  for (const k of ['inv', 'q', 'st', 'drop', 'coy', 'buf']) if (p[k] > 0) p[k]--;
  // 숨기
  const stack = LV.hay.some(h => p.x + 6 > h + 2 && p.x + 6 < h + 30);
  const wasHide = p.hide;
  p.hide = !!(i.d && p.gr && stack && !p.st);
  if (p.hide && !wasHide) say(s, 'hide', p.x + 6, p.y + 10);
  if (i.d && p.gr && p.on === 3 && !p.onMv) { p.drop = 10; p.gr = false; }

  const dir = p.hide || p.st ? 0 : (i.r ? 1 : 0) - (i.l ? 1 : 0);
  if (dir) { p.f = dir; p.vx += (dir * 1.75 - p.vx) * 0.22; } else p.vx *= p.st ? 0.96 : 0.74;
  if (Math.abs(p.vx) < 0.05) p.vx = 0;
  if (pj) p.buf = 7;
  if (p.buf && p.coy && !p.hide) { p.vy = -5.15; p.buf = p.coy = 0; p.gr = false; p.boing = false; say(s, 'jump', p.x + 6, p.y + 20); }
  if (p.vy < -2.2 && !i.jump && !p.boing) p.vy = -2.2;
  p.vy = Math.min(p.vy + 0.24, 5);
  p.gl = false;
  if (i.jump && p.vy > 0.6 && p.glide > 0 && !p.gr) { p.vy = 0.6; p.glide--; p.gl = true; if (s.t % 9 === 0) say(s, 'flap', p.x + 6, p.y + 12); }
  moveX(s, p, p.vx);
  const oldB = p.y + p.h, fall = p.vy, r = moveY(s, p, p.vy), was = p.gr;
  p.gr = r === 1; p.onMv = false;
  if (!p.gr && p.vy >= 0 && oldB <= m.y + 1 && p.y + p.h >= m.y && p.x + p.w > s.mv.x && p.x < s.mv.x + m.w) { p.y = m.y - p.h; p.gr = p.onMv = true; p.on = 3; }
  if (r === -1) p.vy = 0;
  if (p.gr) {
    if (!was && fall > 1.5) say(s, 'land', p.x + 6, p.y + p.h);
    p.vy = 0; p.coy = 7; p.glide = 50; p.boing = false;
    const cy = Math.floor((p.y + p.h) / T), c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + p.w - 0.01) / T);
    if (tileAt(c0, cy) === 5 || tileAt(c1, cy) === 5) { p.vy = -7.6; p.gr = false; p.coy = 0; p.boing = true; say(s, 'boing', p.x + 6, p.y + p.h); }
    else if (!p.onMv && solid(s, c0, cy) && solid(s, c1, cy) && solid(s, c0 - 1, cy) && solid(s, c1 + 1, cy)) { p.safe = p.x; p.safeY = p.y; }
  }
  if (p.y > LH * T + 10) { hurt(s, 0, true); return s; }
  // 꽥!
  if (pq && !p.q && !p.hide) {
    p.q = 50; say(s, 'quack', p.x + 6 + p.f * 10, p.y + 4);
    for (const e of s.foes) {
      if (e.dead || Math.hypot(e.x + e.w / 2 - p.x - 6, e.y - p.y) > 85) continue;
      if (e.k === 'farmer') { if (e.st === 'walk') { e.f = p.x < e.x ? -1 : 1; e.st = 'alert'; e.tm = 35; say(s, 'spot', e.x + 7, e.y); } }
      else if (e.k !== 'hedgehog') { e.st = 'stun'; e.tm = 130; }
    }
  }
  // 줍기
  LV.corn.forEach(([x, y], n) => { if (!s.got[n] && Math.abs(x - p.x - 6) < 13 && Math.abs(y - p.y - 10) < 16) { s.got[n] = 1; s.corn++; say(s, 'corn', x, y); } });
  LV.keys.forEach(([x, y], n) => { if (!s.keys[n] && Math.abs(x - p.x - 6) < 14 && Math.abs(y - p.y - 10) < 17) { s.keys[n] = 1; say(s, 'key', x, y); } });
  LV.checks.forEach((x, n) => { if (n > s.cp && p.gr && Math.abs(x - p.x) < 14) { s.cp = n; p.hp = 3; say(s, 'check', x + 8, 11 * T); } });
  // 정문
  if (s.stage === 1 && !s.open && p.x + p.w > GATE * T - 6) {
    if (s.keys.every(Boolean)) { s.open = 1; startTractor(s); say(s, 'gate', GATE * T + 8, 10 * T); }
    else if (s.t % 60 === 0) say(s, 'locked', GATE * T, 10 * T);
  }
  for (const e of s.foes) if (Math.abs(e.x - p.x) < 340) foe(s, e);
  if (s.stage === 2) cityStep(s, s.ev.some(e => e.t === 'quack'));
  // 트랙터
  if (s.tr) {
    const tr = s.tr;
    if (tr.wait) { if (--tr.wait === 20) say(s, 'horn', tr.x + 40, 10 * T); }
    else {
      const d = p.x - tr.x - TR_W, v = d > 130 ? 2.1 : d > 70 ? 1.6 : 1.4, o = Math.floor((tr.x + TR_W) / T);
      tr.v += (v - tr.v) * 0.05; tr.x += tr.v;
      const n = Math.floor((tr.x + TR_W) / T);
      if (n !== o) for (const y of [10, 11]) if ([2, 4].includes(tileAt(n, y))) say(s, 'smash', n * T + 8, y * T + 8);
      if (d < 0) { hurt(s, 0, true); return s; }
    }
    if (p.x > POND * T) { s.mode = 'win'; say(s, 'win', p.x, p.y); }
  }
  return s;
}

function foe(s, e) {
  const p = s.p;
  if (e.dead) { e.dead++; e.vy += 0.22; e.y += e.vy; return; }
  if (e.tm > 0) e.tm--;
  const dx = p.x + 6 - e.x - e.w / 2, see = !p.hide && Math.abs(p.y + p.h - e.y - e.h) < 26 && dx * e.f > 0;
  let v = 0;
  if (e.st === 'stun') { if (!e.tm) e.st = 'walk'; }
  else if (e.k === 'chicken') v = 0.45;
  else if (e.k === 'hedgehog') v = 0.28;
  else if (e.k === 'crow') { e.x = e.x0 + Math.sin(s.t / 60) * 40; e.y = e.y0 + Math.sin(s.t / 23) * 14; e.f = Math.cos(s.t / 60) > 0 ? 1 : -1; }
  else { // 개와 농부: 보면 놀라고 쫓아온다
    const dog = e.k === 'dog', range = dog ? 88 : 105;
    if (e.st === 'walk') { v = dog ? 0.5 : 0.55; if (see && Math.abs(dx) < range) { e.st = 'alert'; e.tm = dog ? 26 : 34; say(s, dog ? 'bark' : 'spot', e.x + e.w / 2, e.y); } }
    else if (e.st === 'alert') { if (!e.tm) { e.st = see ? 'chase' : 'walk'; e.tm = dog ? 75 : 130; } }
    else if (e.st === 'chase') { v = dog ? 1.95 : 1.4; if (!dog && !p.hide && Math.abs(dx) > 12) e.f = Math.sign(dx); if (!e.tm || (p.hide && Math.abs(dx) < 60)) { e.st = 'tired'; e.tm = 70; } }
    else if (!e.tm) { e.st = 'walk'; e.f = -e.f; }
  }
  if (e.k !== 'crow') {
    if (v) {
      const wall = moveX(s, e, v * e.f), ax = Math.floor((e.f > 0 ? e.x + e.w : e.x) / T), ay = Math.floor((e.y + e.h + 2) / T);
      const far = (e.x < e.a && e.f < 0) || (e.x + e.w > e.b && e.f > 0);
      if (wall || !tileAt(ax, ay) || (far && e.st === 'walk')) { if (!wall) e.x -= v * e.f; e.f = -e.f; }
    }
    e.vy = Math.min(e.vy + 0.24, 5); if (moveY(s, e, e.vy)) e.vy = 0;
  }
  if (p.hide || !hit(p, e)) return;
  if (p.vy > 0.3 && p.y + p.h < e.y + 9 && e.k !== 'hedgehog') {
    p.vy = -4; p.glide = 50; p.boing = true; say(s, 'stomp', e.x + e.w / 2, e.y);
    if (e.k === 'farmer') { e.st = 'stun'; e.tm = 150; } else { e.dead = 1; e.vy = -2.5; }
  } else if (e.st !== 'stun') hurt(s, e.x + e.w / 2);
}
if (typeof module !== 'undefined') module.exports = { newGame, step, T, get LV() { return LV; } };
