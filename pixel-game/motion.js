// 직업별 스킬 연출, 타격감, 궁극기 컷인, 전직 외형, 소환수 그림
'use strict';
const MOTION = (function () {
  const TAU = Math.PI * 2;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const out = v => 1 - (1 - clamp01(v)) ** 3;
  const rnd = (seed, i) => { const v = Math.sin(seed * 91.7 + i * 47.3) * 43758.5453; return v - Math.floor(v); };   // 깜빡이지 않는 난수
  const L = (x0, y0, x1, y1, s, c) => pxLine(ctx, x0, y0, x1, y1, s, c);
  const D = (x, y, s, c) => pxDot(ctx, x, y, s, c);
  const R = (x, y, r, s, c, gap, turn) => pxRing(ctx, x, y, r, s, c, gap, turn);

  // ---------- 직업마다 다른 무늬 (x,y 는 바닥 지점, s 크기, j 0→1 진행, a 방향) ----------
  const GLYPH = {
    novice(x, y, s, j) { const r = 7 * s * out(j); L(x - r, y - 6, x + r, y - 6, 2, '#e8d9b0'); L(x, y - 6 - r, x, y - 6 + r, 2, '#e8d9b0'); D(x, y - 6, 3, '#fff'); },
    // 전사: 금빛 대검이 내리꽂히고 땅이 갈라짐
    warrior(x, y, s, j, a, seed) {
      const h = 24 * s, fall = (1 - out(j * 2.2)) * 34, top = y - h - fall;
      L(x, top + 6 * s, x, y - fall, Math.round(4 * s), '#ffd84a'); L(x, top + 6 * s, x, y - 4 * s - fall, Math.max(1, Math.round(s)), '#ffffff');
      L(x - 6 * s, top + 6 * s, x + 6 * s, top + 6 * s, 2, '#c8443a'); L(x, top, x, top + 5 * s, 2, '#8a5a2e'); D(x, top, 3, '#ffd84a');
      if (j > .45) for (let i = 0; i < 5; i++) { const t = i * 1.26 + rnd(seed, i), r = out((j - .45) * 2) * 14 * s; L(x, y, x + Math.cos(t) * r, y + Math.sin(t) * r * .45, 2, i % 2 ? '#ffd84a' : '#8a5a2e'); }
    },
    // 광전사: 핏빛 균열에서 붉은 가시가 솟음
    berserk(x, y, s, j, a, seed) {
      const g = out(j * 1.8);
      for (let i = 0; i < 6; i++) { const t = i * 1.05 + rnd(seed, i), r = g * 13 * s, mx = x + Math.cos(t) * r * .5 + (rnd(seed, i + 9) - .5) * 7, my = y + Math.sin(t) * r * .25; L(x, y, mx, my, 2, '#3a0a0a'); L(mx, my, x + Math.cos(t) * r, y + Math.sin(t) * r * .45, 2, '#e8414f'); }
      for (let i = -2; i <= 2; i++) { const h = g * (18 - Math.abs(i) * 5) * s * (1 - clamp01((j - .7) * 3)), bx = x + i * 5 * s; L(bx - 2, y, bx + i * 2, y - h, Math.round(3 * s), '#a81e2a'); L(bx + 2, y, bx + i * 2, y - h, 2, '#ff6a5a'); D(bx + i * 2, y - h, 2, '#ffd0c0'); }
    },
    // 화염술사: 불기둥
    fire(x, y, s, j, a, seed) {
      const g = out(j * 2), fade = 1 - clamp01((j - .65) * 2.8), f = Math.floor(now * 18);
      for (let i = 0; i < 22; i++) {
        const t = (i / 22 + now * 1.7 + rnd(seed, i)) % 1, w = (1 - t) * 9 * s, px0 = x + (rnd(seed + f, i) - .5) * w * 2;
        D(px0, y - t * 30 * s * g, Math.max(1, Math.round((1 - t) * 6 * s * fade)), t < .2 ? '#fff6c0' : t < .45 ? '#ffd84a' : t < .72 ? '#ff8a2a' : '#c0302a');
      }
      R(x, y, 10 * s * g, 2, '#ff8a2a', 3, now * 6);
    },
    // 빙결술사: 얼음 결정이 솟아남
    ice(x, y, s, j, a, seed) {
      const g = out(j * 2.4);
      for (const [dx, h, w] of [[-7, 14, 3], [7, 16, 3], [0, 25, 5]]) {
        const hh = h * s * g, ww = w * s;
        for (let i = -ww; i <= ww; i += 1.5) L(x + dx * s + i, y, x + dx * s, y - hh, 1, i < 0 ? '#e8fbff' : '#5aa8e8');
        L(x + dx * s - ww, y, x + dx * s, y - hh, 1, '#ffffff'); D(x + dx * s, y - hh, 2, '#ffffff');
      }
      if (j > .5) for (let i = 0; i < 7; i++) { const t = i * .9, r = (j - .5) * 34 * s; D(x + Math.cos(t) * r, y - 10 * s + Math.sin(t) * r * .6, 2, i % 2 ? '#c8f4ff' : '#6ad8ff'); }
    },
    // 궁수: 화살이 박히고 바람과 잎이 휘감음
    archer(x, y, s, j, a, seed) {
      const fall = (1 - out(j * 2.6)) * 40;
      L(x + fall * .5, y - fall - 14 * s, x, y - fall, 2, '#c89050'); D(x, y - fall, 3, '#e8f0ff');
      for (const d of [-3, 3]) L(x + fall * .5, y - fall - 14 * s, x + fall * .5 + d, y - fall - 18 * s, 2, '#5fd068');
      for (let i = 0; i < 6; i++) { const t = now * 9 + i * 1.05, r = (5 + i * 2) * s * out(j); D(x + Math.cos(t) * r, y - i * 4 * s + Math.sin(t) * r * .3, i % 2 ? 2 : 3, i % 3 ? '#5fd068' : '#d8ffd0'); }
    },
    // 도적: 보랏빛 X자 베기와 그림자
    rogue(x, y, s, j, a, seed) {
      const l = out(j * 2.5) * 13 * s, cy = y - 9 * s;
      for (let i = 0; i < 9; i++) D(x + (rnd(seed, i) - .5) * 20 * s, cy + (rnd(seed, i + 5) - .5) * 18 * s - j * 8, Math.round(5 * s * (1 - j)) + 1, i % 2 ? '#1a1030' : '#4a3a6a');
      for (const d of [-1, 1]) { L(x - l, cy - l * d, x + l, cy + l * d, Math.round(3 * s * (1 - j)) + 1, '#b06aff'); if (j < .5) L(x - l * .8, cy - l * .8 * d, x + l * .8, cy + l * .8 * d, 1, '#ffffff'); }
    },
    // 성직자: 빛의 기둥, 십자가, 깃털
    cleric(x, y, s, j, a, seed) {
      const w = Math.round(9 * s * Math.sin(clamp01(j) * Math.PI)), al = ctx.globalAlpha;
      ctx.globalAlpha = al * .4; ctx.fillStyle = '#fff6b0'; ctx.fillRect(Math.round(x - w / 2), Math.round(y - 46 * s), Math.max(1, w), Math.round(46 * s));
      ctx.globalAlpha = al;
      const cy = y - 14 * s - j * 5; L(x, cy - 9 * s, x, cy + 9 * s, Math.round(3 * s), '#ffe98a'); L(x - 6 * s, cy - 3 * s, x + 6 * s, cy - 3 * s, Math.round(3 * s), '#ffe98a'); D(x, cy - 3 * s, 3, '#fff');
      for (let i = 0; i < 4; i++) { const fx0 = x + (rnd(seed, i) - .5) * 30 * s + Math.sin(now * 5 + i) * 3, fy = y - 30 * s + j * 26 * s + i * 4; L(fx0, fy, fx0 + 3, fy + 1, 2, '#ffffff'); }
      R(x, y, 9 * s * out(j), 2, '#ffd84a', 2, now * 3);
    },
    // 무투가: 거대한 기 주먹과 충격파
    monk(x, y, s, j, a) {
      const back = (1 - out(j * 3)) * 20, cx = x - Math.cos(a) * back, cy = y - 9 * s - Math.sin(a) * back, u = Math.max(2, Math.round(2.4 * s));
      const rows = ['.OOOO.', 'OYYOYO', 'OYYOYO', 'OOOOOO', 'OYYYYO', '.OOOO.'];
      rows.forEach((r, ry) => [...r].forEach((c, rx) => { if (c !== '.') D(cx + (rx - 2.5) * u, cy + (ry - 2.5) * u, u, c === 'O' ? '#c85a10' : '#ffd84a'); }));
      if (j > .3) { R(x, y - 9 * s, (j - .3) * 30 * s, 2, '#ffffff', 2, 0); R(x, y - 9 * s, (j - .3) * 22 * s, 3, '#ffb03a', 3, 1); }
    },
    // 소환사: 마법진과 정령불
    summon(x, y, s, j, a, seed) {
      const r = 13 * s * out(j * 2);
      R(x, y, r, 2, '#4ae8c8'); R(x, y, r * .65, 1, '#c8fff0', 2, -now * 4);
      for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + now * 3, u = t + TAU / 3; L(x + Math.cos(t) * r, y + Math.sin(t) * r * .45, x + Math.cos(u) * r, y + Math.sin(u) * r * .45, 1, '#4ae8c8'); }
      for (let i = 0; i < 3; i++) { const t = now * 6 + i * 2.1, yy = y - j * 24 * s - i * 3; D(x + Math.cos(t) * 8 * s, yy, 5, '#4ae8c8'); D(x + Math.cos(t) * 8 * s, yy, 2, '#ffffff'); D(x + Math.cos(t - .5) * 8 * s, yy + 3, 3, '#2ab8a0'); }
    },
    // 총사: 폭발, 연기, 탄피
    gunner(x, y, s, j, a, seed) {
      const cy = y - 7 * s, g = out(j * 2.4);
      if (j < .55) for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + rnd(seed, i), r = g * (i % 2 ? 15 : 9) * s; L(x, cy, x + Math.cos(t) * r, cy + Math.sin(t) * r, Math.round(3 * s), i % 2 ? '#ffb02a' : '#fff6c0'); }
      if (j > .25) for (let i = 0; i < 6; i++) D(x + (rnd(seed, i + 3) - .5) * 22 * s, cy - (j - .25) * 24 * s * rnd(seed, i + 7), Math.round(7 * s * (1 - j)) + 1, i % 2 ? '#6a7280' : '#b9c0cc');
      for (let i = 0; i < 3; i++) { const vx = (rnd(seed, i + 11) - .5) * 50; D(x + vx * j, cy - 26 * j + 42 * j * j, 2, '#d8a020'); }
    },
  };

  // ---------- 스킬 종류마다 무늬를 다르게 배치 ----------
  function add(job, type, x, y, r, ax, ay) {
    const life = /^awake/.test(type) ? 1.4 : type === 'nova' ? 1.15 : type === 'drop' ? .5 : .65;
    fx.push({ k: 'sk', job: GLYPH[job] ? job : 'novice', type, x, y, r, a: Math.atan2(ay, ax), col: CLASSES[job] ? CLASSES[job].col : '#fff', seed: Math.random() * 99, t: 0, life });
    if (me && Math.hypot(x - me.x, y - me.y) < 260) shake(type === 'nova' ? 7 : type === 'target' || type === 'arc' ? 3 : type === 'drop' || type === 'spin' || type === 'dash' ? 2 : 0);
  }
  function draw(f, k) {
    const g = GLYPH[f.job], { x, y, r, a, seed } = f, feet = y + 7;
    const put = (px0, py0, s, delay, i = 0) => { const j = (k - delay) / (1 - delay); if (j > 0) g(px0, py0, s, j, a, seed + i); };
    if (/^awake/.test(f.type)) AWAKE.burst(g, f, k);
    else if (f.type === 'arc') {
      for (let i = 0; i < 5; i++) { const t = a - 1.2 + i * .6; put(x + Math.cos(t) * r * .72, feet + Math.sin(t) * r * .72, .8, i * .07, i); }
      pxSlash(ctx, x, y, r * .9, a - 1.5, a - 1.5 + 3 * out(k * 2.4), f.col);
    } else if (f.type === 'spin') {
      for (let i = 0; i < 8; i++) { const t = i / 8 * TAU + k * 2; put(x + Math.cos(t) * r * .8, feet + Math.sin(t) * r * .6, .75, i * .035, i); }
      R(x, y, r * out(k * 2), 3, f.col, 5, now * 9);
    } else if (f.type === 'target') {
      R(x, feet, r, 2, f.col, 3, now * 5);
      for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + seed; put(x + Math.cos(t) * r * .7, feet + Math.sin(t) * r * .45, .75, .08 + i * .05, i); }
      put(x, feet, 1.9, 0, 9);
    } else if (f.type === 'nova') {
      for (let ring0 = 0; ring0 < 3; ring0++) {
        const n = 6 + ring0 * 5, rr = r * (.22 + ring0 * .25);
        for (let i = 0; i < n; i++) { const t = i / n * TAU + ring0; put(x + Math.cos(t) * rr, feet + Math.sin(t) * rr * .7, .9 + ring0 * .1, .1 + ring0 * .18, i + ring0 * 20); }
      }
      put(x, feet, 3, 0, 77);
      for (let i = 0; i < 3; i++) R(x, y, r * out(k * 1.5 - i * .1), 4 - i, i === 1 ? '#ffffff' : f.col, i + 3, now * (i % 2 ? -4 : 4));
    } else if (f.type === 'dash') {
      for (let i = 0; i < 5; i++) put(x - Math.cos(a) * i * 20, feet - Math.sin(a) * i * 20, 1 - i * .12, i * .05, i);
    } else if (f.type === 'shot' || f.type === 'multi') {
      put(x + Math.cos(a) * 17, feet + Math.sin(a) * 17, .75, 0);
      for (const d of [-.55, .55]) L(x + Math.cos(a + d) * 8, y + Math.sin(a + d) * 8, x + Math.cos(a + d) * (14 + k * 16), y + Math.sin(a + d) * (14 + k * 16), 2, f.col);
    } else if (f.type === 'drop') {
      if (k < .3) L(x + 12 * (1 - k / .3), feet - 70 * (1 - k / .3), x + 4 * (1 - k / .3), feet - 24 * (1 - k / .3), 3, f.col);
      put(x, feet, 1.15, .05);
    } else if (f.type === 'heal' || f.type === 'buff') {
      for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + k * 3; put(x + Math.cos(t) * r * .55, feet + Math.sin(t) * r * .3 - k * 14, .55, i * .06, i); }
      R(x, feet, r * out(k * 2), 2, f.type === 'heal' ? '#7fe088' : f.col, 2, now * 3);
    } else put(x, feet, 1.5, 0);   // 소환
  }

  // ---------- 타격감: 화면 흔들림, 밀려남 ----------
  let power = 0;
  function shake(p) { power = Math.max(power, p); }
  const offset = () => power > .3 ? [(Math.random() - .5) * power, (Math.random() - .5) * power] : [0, 0];
  function hit(m, crit) {
    const d = Math.hypot(m.rx - me.x, m.ry - me.y) || 1, push = MONS[m.type].boss ? 1 : crit ? 7 : 4;
    m.kx = (m.rx - me.x) / d * push; m.ky = (m.ry - me.y) / d * push;
    if (crit) shake(3);
    for (let i = 0; i < (crit ? 8 : 3); i++) { const t = Math.random() * TAU; parts.push({ x: m.rx, y: m.ry - 8, vx: Math.cos(t) * 110, vy: Math.sin(t) * 110, life: .22, col: i % 2 ? '#ffffff' : CLASSES[me.job].col, s: 2 }); }
  }

  // ---------- 궁극기 컷인 ----------
  let cut = null;
  function ultimate(name) { cut = { t: 0, name, job: me.job, adv: me.adv, dye: me.look && me.look.dye }; }
  function drawCutin() {
    if (!cut) return;
    const k = cut.t / 1.1, W = cv.width, H = cv.height, col = CLASSES[cut.job].col;
    const slide = k < .2 ? out(k / .2) : k > .8 ? 1 - (k - .8) / .2 : 1, h = H * .2 * slide, y = H * .27;
    ctx.save();
    ctx.globalAlpha = .82; ctx.fillStyle = '#0c0814'; ctx.fillRect(0, y - h / 2, W, h);
    ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillRect(0, y - h / 2, W, 4); ctx.fillRect(0, y + h / 2 - 4, W, 4);
    ctx.beginPath(); ctx.rect(0, y - h / 2, W, h); ctx.clip();
    for (let i = 0; i < 26; i++) { const sx0 = W - ((now * (900 + i * 37) + i * 211) % (W + 300)); ctx.globalAlpha = .35; ctx.fillStyle = i % 3 ? col : '#ffffff'; ctx.fillRect(sx0, y - h / 2 + rnd(3, i) * h, 60 + rnd(5, i) * 140, 3); }
    ctx.globalAlpha = 1;
    const spr0 = getChar(cut.job, cut.adv >= 4 ? 4 : cut.adv >= 3 ? 3 : 0, cut.dye ? DYES[cut.dye][1] : '')[2][0], z = H * .26 / 16;
    const cx = -z * 16 + (W * .2 + z * 16) * out(k / .3) + k * 30;
    ctx.drawImage(spr0, Math.round(cx), Math.round(y - z * 7), z * 16, z * 16);
    ctx.font = `${Math.round(H * .065)}px Galmuri11, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tx = W * .42 + (1 - out(k / .28)) * W * .6;
    ctx.lineWidth = 8; ctx.strokeStyle = '#1b1424'; ctx.strokeText(cut.name, tx, y); ctx.fillStyle = '#ffffff'; ctx.fillText(cut.name, tx, y);
    ctx.restore();
  }
  function update(dt) {
    power *= Math.pow(.004, dt);
    if (cut && (cut.t += dt) > 1.1) cut = null;
    for (const m of state.mons) if (m.kx || m.ky) { const f = Math.pow(.0005, dt); m.kx *= f; m.ky *= f; if (Math.abs(m.kx) + Math.abs(m.ky) < .2) m.kx = m.ky = 0; }
  }

  // ---------- 전직 외형: 2차 망토, 3차 어깨 장식, 4차 머리 위 문장, 최종 날개 ----------
  function gearBack(job, adv, x, y, dir, mv) {
    if (adv < 2) return;   // 마을 사람(NPC)은 직업 정보가 없음
    const c = CLASSES[job].col, sway = Math.sin(now * (mv ? 12 : 3)) * (mv ? 2 : 1);
    if (adv >= 5) for (const s of [-1, 1]) {
      const flap = Math.sin(now * 4) * 3;
      for (let i = 0; i < 4; i++) { L(x + s * 4, y - 9, x + s * (15 - i * 2), y - 17 + i * 4 + flap * (1 - i * .2), 3, i % 2 ? c : '#ffffff'); }
      D(x + s * 16, y - 18 + flap, 2, '#fff6b0');
    }
    if (adv >= 2 && dir !== 3) { const off = dir === 1 ? 3 : dir === 2 ? -3 : 0; for (let i = -4; i <= 4; i += 2) L(x + i * .8 + off, y - 8, x + i + off * 2 + sway, y - 1, 2, i % 4 ? c : '#3a2040'); }
  }
  function gearFront(job, adv, x, y, dir, mv) {
    if (adv < 2) return;
    const c = CLASSES[job].col;
    if (adv >= 2 && dir === 3) { const sway = Math.sin(now * (mv ? 12 : 3)) * (mv ? 2 : 1); for (let i = -4; i <= 4; i += 2) L(x + i * .8, y - 8, x + i + sway, y - 1, 2, i % 4 ? c : '#3a2040'); }
    if (adv >= 3) for (const s of [-1, 1]) { D(x + s * 5, y - 7, 3, '#ffd84a'); D(x + s * 5, y - 8, 1, '#ffffff'); }
    if (adv >= 4) { const hy = y - 19 + Math.sin(now * 3); D(x, hy, 3, c); D(x, hy, 1, '#ffffff'); for (const s of [-1, 1]) { D(x + s * 3, hy + 1, 2, '#ffd84a'); D(x + s * 5, hy + 2, 1, '#ffd84a'); } }
    if (adv >= 5) R(x, y - 19, 7, 1, '#fff6b0', 2, now * 3);
  }

  // ---------- 소환수 ----------
  const PET_SHAPE = { '불여우 소환': 'beast', '골렘 소환': 'golem', '드래곤 소환': 'dragon', '매 소환': 'bat', '수호 천사': 'ghost', '불의 정령': 'slime', '얼음 정령': 'slime' };
  const PET_COL = { '불여우 소환': ['#ff8a2a', '#ffd84a'], '골렘 소환': ['#8a7a6a', '#4ae8c8'], '드래곤 소환': ['#2ab8a0', '#c8fff0'], '매 소환': ['#8a5a2e', '#e8d9b0'], '수호 천사': ['#fff6d0', '#ffd84a'], '불의 정령': ['#ff6a2a', '#ffd84a'], '얼음 정령': ['#8ae8ff', '#3a7ad8'] };
  const petCache = {};
  function pet(q) {
    // 주인과 겹치면 옆으로 비켜서 그림
    if (q.side === undefined) q.side = Math.random() < .5 ? -1 : 1;
    const p = Math.hypot(q.x - me.x, q.y - me.y) < 16 ? { ...q, x: q.x + q.side * 18, y: q.y + 2 } : q;
    const bob = Math.sin(now * 6 + p.x) * 2;
    shadow(p.x, p.y + 8, 5);
    if (p.name === '분신술') { ctx.globalAlpha = .6; ctx.drawImage(getChar('rogue', 0, '#1a1030')[0][Math.floor(now * 6) % 2], Math.round(p.x - 8), Math.round(p.y - 8 + bob * .3)); ctx.globalAlpha = 1; return; }
    const shape = PET_SHAPE[p.name] || 'ghost';
    if (!petCache[p.name]) { const [A, B] = PET_COL[p.name] || [p.col, '#ffffff']; petCache[p.name] = spr(SHAPES[shape], { A, B, W: '#ffffff', N: '#1b1424' }); }
    const s = shape === 'dragon' || shape === 'golem' ? 20 : 14;
    D(p.x, p.y + 6, 2, p.col); R(p.x, p.y + 7, 7, 1, p.col, 2, now * 4);
    ctx.drawImage(petCache[p.name], Math.round(p.x - s / 2), Math.round(p.y - s + 8 + bob), s, s);
  }

  // 직업 무늬를 단 날아가는 스킬
  function projHead(p) {
    const a = Math.atan2(p.vy, p.vx), x = p.x, y = p.y, ux = Math.cos(a), uy = Math.sin(a), c = CLASSES[p.job].col;
    for (let i = 7; i >= 1; i--) D(x - ux * i * 5 + Math.sin(now * 30 + i) * 2, y - uy * i * 5 + Math.cos(now * 30 + i) * 2, Math.max(1, 8 - i), i % 2 ? c : '#ffffff');
    if (p.job === 'gunner' || p.job === 'mecha') { L(x - ux * 26, y - uy * 26, x, y, 3, '#fff6c0'); D(x, y, 5, '#ffffff'); }
    else GLYPH[p.job](x, y + (p.job === 'monk' ? 14 : 8), p.job === 'monk' ? 1.3 : .8, .55, a, 1);
  }

  // ---------- 전용 무기 (전설 등급): 직업마다 다른 모양 ----------
  const LEGEND = {
    warrior: ['.............OOO', '............OWWO', '...........OWLWO', '..........OWLWO.', '.........OWLWO..', '........OWLWO...', '..OO...OWLWO....', '..OAO.OWLWO.....', '...OAOWLWO......', '....OAALO.......', '....OAAAO.......', '...OBOOAAO......', '..OBO..OOAO.....', '.OBO.....OO.....', 'OAO.............', 'OO..............'],
    berserk: ['....OOO..OOO....', '...OLLLOOLLLO...', '..OLLWLOOLWLLO..', '.OLLWLLOOLLWLLO.', '.OLLLLLBBLLLLLO.', '.OLLLLOBBOLLLLO.', '..OLLOOBBOOLLO..', '...OO.OBBO.OO...', '......OAAO......', '......OBBO......', '......OBBO......', '......OBBO......', '......OBBO......', '......OAAO......', '.......OO.......', '................'],
    fire:    ['.........O..O...', '........OLOOLO..', '.......OLLLLLO..', '......OLLWWLLLO.', '......OLWAAWLO..', '.....OALWAAWLAO.', '......OAOLLOAO..', '.......OBOOOO...', '......OBO.......', '.....OBO........', '....OBO.........', '...OBO..........', '..OBO...........', '.OBO............', 'OAO.............', 'OO..............'],
    ice:     ['...........O....', '..........OWO...', '......O..OWLO...', '.....OWOOWLLO.O.', '.....OLLOWLLOOWO', '......OLLWLLWLLO', '.......OLLWWLLO.', '.......OBOLLOO..', '......OBO.OO....', '.....OBO........', '....OBO.........', '...OBO..........', '..OBO...........', '.OWO............', 'OWLO............', '.OO.............'],
    archer:  ['..OOOO..........', '.OAAAAOO........', '..OOLLAAO.......', '...WOOLLAO......', '...W..OLLAO.....', '...W...OLLO.....', '...W...OLAOOO...', '...W...OWWAAAO..', '...W...OLAOOO...', '...W...OLLO.....', '...W..OLLAO.....', '...WOOLLAO......', '..OOLLAAO.......', '.OAAAAOO........', '..OOOO..........', '................'],
    rogue:   ['.............OO.', '...........OOLWO', '..........OLLWO.', '.........OLLWO..', '.........OLWO...', '........OLWO....', '........OLWO....', '...OO..OLWO.....', '...OAOOLWO......', '....OAAAO.......', '.....OAAO.......', '....OBOOAO......', '...OBO..OO......', '..OBO...........', '.OAO............', '.OO.............'],
    cleric:  ['.........OOOO...', '.......OOAAAAOO.', '.......OAOOOOAO.', '......OAO.WW.OAO', '......OAOWLLWOAO', '......OAO.WW.OAO', '.......OAOOOOAO.', '.......OOAAAAOO.', '......OWOOOOO...', '.....OWO........', '....OWO.........', '...OWO..........', '..OWO...........', '.OWO............', 'OAO.............', 'OO..............'],
    monk:    ['................', '..OO............', '..OAOOOOOOO.....', '..OAALOLOLOOO...', '...OALOLOLOLOO..', '...OLLLLLLLLWLO.', '..OOLLAALLLLLLO.', '..OLOLAWALLLLLO.', '..OLLLLAALLLLO..', '...OOLLLLLLLO...', '....OAAAAAAO....', '....OWAAAAWO....', '....OAAAAAAO....', '....OOOOOOOO....', '................', '................'],
    summon:  ['..........OOOO..', '.....O...OLLLLO.', '....OWO.OLWWLLLO', '.....O..OLWLLLLO', '........OLLLLLLO', '.......OAOLLLLO.', '.......OAAOOOOAO', '........OBOAAAO.', '.......OBOOOO...', '......OBO....O..', '.....OBO....OWO.', '....OBO......O..', '...OBO..........', '..OBO...........', '.OAO............', '.OO.............'],
    gunner:  ['................', '................', '...........OO...', '..OOOOOOOOOAAOO.', '.OAAAAAAAAAAAAAO', '.OLLLLLLLLLLLWLO', '.OLLWWLLLLLLLLLO', '.OAAAAAAAAOOOOO.', '..OBBBOAAOOAO...', '..OBBBOOOO.O....', '.OBBBO..........', '.OBBO...........', '.OAAO...........', '.OOOO...........', '................', '................'],
  };
  const LEGEND_COL = { warrior: ['#ffe04a', '#ffffff'], berserk: ['#d8303a', '#ffb0a0'], fire: ['#ff6a2a', '#ffe04a'], ice: ['#8ae8ff', '#ffffff'], archer: ['#5fd068', '#e8ffd0'],
    rogue: ['#b06aff', '#f0e0ff'], cleric: ['#fff0a0', '#ffffff'], monk: ['#ffb03a', '#fff0c0'], summon: ['#4ae8c8', '#e0fff8'], gunner: ['#c8ccd8', '#ffffff'] };
  const weaponCache = {};
  // 등급이 높을수록 등급 색, 전설은 직업 전용 모양
  function weapon(job, rar) {
    const k = job + rar;
    if (weaponCache[k]) return weaponCache[k];
    const c = CLASSES[job];
    if (rar >= 4 && LEGEND[job]) {
      const [L_, W_] = LEGEND_COL[job], img = spr(LEGEND[job], { L: L_, W: W_, A: '#ffd34d', B: '#5a3418' });
      return weaponCache[k] = { c: img, f: flipC(img) };
    }
    return weaponCache[k] = getIcon(c.icon, rar ? RARITY[rar].col : c.col);
  }
  function weaponGlow(x, y, rar, plus, col, front) {
    if (!front) {
      if (plus < 7 && rar < 4) return;
      ctx.globalAlpha = .22 + Math.sin(now * 5) * .1; ctx.fillStyle = plus >= 10 ? '#ff6a2a' : rar >= 4 ? col : '#6ad8ff';
      ctx.beginPath(); ctx.arc(x, y, plus >= 10 ? 9 : 7, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    } else if (plus >= 10) {
      for (let i = 0; i < 5; i++) { const t = (now * 1.6 + i / 5) % 1; ctx.fillStyle = t < .4 ? '#ffe04a' : '#ff5a2a'; ctx.fillRect(Math.round(x - 5 + (i * 7 % 11)), Math.round(y + 4 - t * 13), t < .5 ? 2 : 1, 2); }
    } else if (plus >= 7 && Math.floor(now * 4) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x + 3), Math.round(y - 6), 1, 3); ctx.fillRect(Math.round(x + 2), Math.round(y - 5), 3, 1); }
  }

  // 숨은 직업의 무늬와 전설 무기를 등록 (hidden.js)
  function register(job, glyph, shape, cols, rows) { GLYPH[job] = glyph; LEGEND[job] = rows || LEGEND[shape]; LEGEND_COL[job] = cols; }

  return { register, weapon, weaponGlow, add, draw, shake, offset, hit, ultimate, drawCutin, update, gearBack, gearFront, pet, projHead };
})();
