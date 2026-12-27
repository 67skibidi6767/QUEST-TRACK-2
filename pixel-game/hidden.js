// 히든직업 10개의 스킬 무늬와 기본 공격 모션 (직업마다 모두 다름)
'use strict';
(function () {
  const TAU = Math.PI * 2;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const out = v => 1 - (1 - clamp01(v)) ** 3;
  const rnd = (seed, i) => { const v = Math.sin(seed * 91.7 + i * 47.3) * 43758.5453; return v - Math.floor(v); };
  const L = (x0, y0, x1, y1, s, c) => pxLine(ctx, x0, y0, x1, y1, s, c);
  const D = (x, y, s, c) => pxDot(ctx, x, y, s, c);
  const R = (x, y, r, s, c, gap, turn) => pxRing(ctx, x, y, r, s, c, gap, turn);
  const { wave, ease, dirv, weapon, held, blade, star, at } = ATTACK.tools;
  const thick = s => Math.max(1, Math.round(s));
  // 꺾인 번개 한 줄기
  function bolt(x0, y0, x1, y1, seed, col, w = 3) {
    let px_ = x0, py = y0;
    for (let i = 1; i <= 5; i++) {
      const t = i / 5, nx = x0 + (x1 - x0) * t + (i < 5 ? (rnd(seed, i) - .5) * 12 : 0), ny = y0 + (y1 - y0) * t;
      L(px_, py, nx, ny, w, col); L(px_, py, nx, ny, 1, '#ffffff'); px_ = nx; py = ny;
    }
  }
  const petal = (x, y, a, col) => { D(x, y, 3, col); D(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 2, '#ffffff'); };
  const crescent = (x, y, r, a0, a1, col, w = 3) => { for (let i = 0; i <= 18; i++) { const t = a0 + (a1 - a0) * i / 18, k = Math.sin(i / 18 * Math.PI); D(x + Math.cos(t) * r, y + Math.sin(t) * r, thick(w * k), col); if (k > .6) D(x + Math.cos(t) * (r - 2), y + Math.sin(t) * (r - 2), 1, '#ffffff'); } };

  // 둥근 점 (큰 pxDot 은 네모라서)
  const disc = (x, y, r, c) => { ctx.fillStyle = c; for (let dy = -Math.floor(r); dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); ctx.fillRect(Math.round(x) - w, Math.round(y) + dy, w * 2 + 1, 1); } };

  // ---------- 스킬 무늬 ----------
  const GLYPHS = {
    // 용기사: 용머리가 솟아 불을 뿜음
    dragon(x, y, s, j, a, seed) {
      const g = out(j * 2), hx = x, hy = y - 22 * s * g;
      for (let i = 0; i < 6; i++) { const t = i / 6; D(x - Math.sin(t * 5) * 6 * s, y - (y - hy) * t, thick((7 - i) * s), i % 2 ? '#a81e1a' : '#e8502a'); }
      D(hx, hy, thick(10 * s), '#e8502a'); D(hx + 6 * s, hy + 2 * s, thick(6 * s), '#e8502a'); D(hx + 2 * s, hy - 2 * s, thick(2 * s), '#ffe04a');
      L(hx - 3 * s, hy - 4 * s, hx - 9 * s, hy - 12 * s, thick(2 * s), '#ffd84a'); L(hx + s, hy - 5 * s, hx - s, hy - 13 * s, thick(2 * s), '#ffd84a');
      if (j > .3) for (let i = 0; i < 14; i++) { const t = (j * 3 + i / 14) % 1; D(hx + 8 * s + t * 20 * s, hy + 4 * s + (rnd(seed, i) - .5) * 14 * s * t, thick((1 - t) * 6 * s), t < .3 ? '#fff6c0' : t < .6 ? '#ffb02a' : '#c0302a'); }
    },
    // 사신: 낫이 반원을 긋고 영혼이 빠져나옴
    reaper(x, y, s, j, a, seed) {
      const sweep = out(j * 2) * 4.4, cy = y - 9 * s;
      crescent(x, cy, 15 * s, -3.6, -3.6 + sweep, '#9a4aff', 5 * s); crescent(x, cy, 11 * s, -3.4, -3.4 + sweep * .9, '#4a1a7a', 3 * s);
      for (let i = 0; i < 4; i++) { const t = clamp01(j * 1.5 - i * .15), sx = x + (rnd(seed, i) - .5) * 26 * s + Math.sin(now * 6 + i) * 3, sy = y - t * 30 * s; D(sx, sy, thick(5 * s * (1 - t * .5)), '#c8fff0'); D(sx, sy + 4, 2, '#4ae8c8'); D(sx - 1, sy - 1, 1, '#1b1424'); D(sx + 2, sy - 1, 1, '#1b1424'); }
    },
    // 뇌술사: 하늘에서 벼락
    thunder(x, y, s, j, a, seed) {
      const f = Math.floor(now * 20);
      if (j < .7) { bolt(x + (rnd(seed, 1) - .5) * 16, y - 56 * s, x, y, seed + f, '#ffe83a', thick(4 * s)); bolt(x + 3, y - 22 * s, x + (rnd(seed + f, 2) - .5) * 30 * s, y, seed + f + 3, '#8ab8ff', 2); }
      R(x, y, 14 * s * out(j * 2), 2, '#ffe83a', 4, now * 10);
      for (let i = 0; i < 6; i++) { const t = i + seed, r = out(j) * 16 * s; D(x + Math.cos(t) * r, y + Math.sin(t) * r * .45 - (1 - j) * 6, 2, i % 2 ? '#ffffff' : '#ffe83a'); }
    },
    // 시공술사: 시계판과 바늘
    time(x, y, s, j, a, seed) {
      const cy = y - 12 * s, r = 13 * s * out(j * 2.5);
      R(x, cy, r, 2, '#4ad8d8'); R(x, cy, r * .72, 1, '#ffd84a', 3, -now * 3);
      for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; L(x + Math.cos(t) * r * .82, cy + Math.sin(t) * r * .82, x + Math.cos(t) * r, cy + Math.sin(t) * r, i % 3 ? 1 : 2, '#ffffff'); }
      const h = -j * TAU * 2 + seed, m = j * TAU * 3; L(x, cy, x + Math.cos(h) * r * .5, cy + Math.sin(h) * r * .5, 2, '#ffd84a'); L(x, cy, x + Math.cos(m) * r * .8, cy + Math.sin(m) * r * .8, 1, '#ffffff'); D(x, cy, 3, '#ffd84a');
    },
    // 혈검사: 핏빛 초승달과 핏방울
    blood(x, y, s, j, a, seed) {
      const cy = y - 9 * s, sweep = out(j * 2.6) * 3;
      crescent(x - 3 * s, cy, 14 * s, a - 1.5, a - 1.5 + sweep, '#ff2a4a', 6 * s); crescent(x + 3 * s, cy, 10 * s, a + 1.6, a + 1.6 + sweep, '#a80a2a', 4 * s);
      for (let i = 0; i < 9; i++) { const t = rnd(seed, i) * TAU, r = out(j) * 18 * s, dx = x + Math.cos(t) * r, dy = cy + Math.sin(t) * r * .6 + j * j * 20 * s; D(dx, dy, thick((1 - j) * 4 * s), '#e8142a'); L(dx, dy - 3, dx, dy, 1, '#ff6a7a'); }
    },
    // 별의 사수: 별자리와 큰 별
    star(x, y, s, j, a, seed) {
      const cy = y - 12 * s, pts = [];
      for (let i = 0; i < 5; i++) { const t = rnd(seed, i) * .8 + i * TAU / 5, r = (9 + rnd(seed, i + 3) * 9) * s * out(j * 2); pts.push([x + Math.cos(t) * r, cy + Math.sin(t) * r * .8]); }
      pts.forEach((p, i) => { const q = pts[(i + 1) % 5]; L(p[0], p[1], q[0], q[1], 1, '#7ab8ff'); star2(p[0], p[1], 3 * s * (1 - j * .5)); });
      star2(x, cy, 12 * s * Math.sin(clamp01(j) * Math.PI));
      function star2(px_, py, r) { if (r < 1) return; L(px_ - r, py, px_ + r, py, thick(r / 4), '#ffe04a'); L(px_, py - r, px_, py + r, thick(r / 4), '#ffe04a'); L(px_ - r * .45, py - r * .45, px_ + r * .45, py + r * .45, 1, '#ffffff'); L(px_ - r * .45, py + r * .45, px_ + r * .45, py - r * .45, 1, '#ffffff'); D(px_, py, thick(r / 3), '#ffffff'); }
    },
    // 기갑병: 조준선 뒤에 위성 광선
    mecha(x, y, s, j, a, seed) {
      const cy = y - 6 * s, r = 14 * s * (1.6 - out(j * 2) * .6);
      if (j < .45) { R(x, cy, r, 1, '#4affd0', 3, now * 4); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L(x + dx * r, cy + dy * r, x + dx * r * .5, cy + dy * r * .5, 2, '#4affd0'); }
      else {
        const w = Math.sin(clamp01((j - .45) * 1.8) * Math.PI) * 10 * s, al = ctx.globalAlpha;
        ctx.fillStyle = '#4affd0'; ctx.globalAlpha = al * .5; ctx.fillRect(Math.round(x - w), Math.round(y - 60 * s), Math.max(1, Math.round(w * 2)), Math.round(60 * s)); ctx.globalAlpha = al;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - w / 3), Math.round(y - 60 * s), Math.max(1, Math.round(w / 1.5)), Math.round(60 * s));
        for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, q = (j - .45) * 30 * s; ctx.fillStyle = i % 2 ? '#8a94a8' : '#ffd84a'; ctx.fillRect(Math.round(x + Math.cos(t) * q), Math.round(y + Math.sin(t) * q * .4), 3, 3); }
      }
    },
    // 벚꽃 검사: 가는 검선과 흩날리는 꽃잎
    sakura(x, y, s, j, a, seed) {
      const cy = y - 10 * s;
      for (let i = 0; i < 3; i++) { const t = rnd(seed, i) * Math.PI, l = out(j * 4 - i * .5) * 20 * s; if (j < .6) L(x - Math.cos(t) * l, cy - Math.sin(t) * l, x + Math.cos(t) * l, cy + Math.sin(t) * l, i ? 1 : 2, i ? '#ffc0e0' : '#ffffff'); }
      for (let i = 0; i < 14; i++) { const t = i * .85 + j * 5 + seed, r = (4 + rnd(seed, i) * 18) * s * out(j * 1.6); petal(x + Math.cos(t) * r, cy + Math.sin(t) * r * .65 + j * 8, t, i % 3 ? '#ff8ac8' : '#ffd0e8'); }
    },
    // 공허술사: 검은 구멍이 빨아들임
    void(x, y, s, j, a, seed) {
      const cy = y - 10 * s, r = 9 * s * Math.sin(clamp01(j) * Math.PI);
      for (let i = 0; i < 16; i++) { const t = (j * 2 + rnd(seed, i)) % 1, q = (1 - t) * 24 * s, ang = i * .9 + t * 4; D(x + Math.cos(ang) * q, cy + Math.sin(ang) * q * .7, thick((1 - t) * 3 * s), i % 2 ? '#ff3a8a' : '#8a3aff'); }
      for (let k = 0; k < 3; k++) R(x, cy, r * (1 + k * .35), 2, ['#ffffff', '#ff3a8a', '#8a3aff'][k], k + 2, now * (k % 2 ? -8 : 8));
      disc(x, cy, r * .9, '#06040c');
    },
    // 야수 전사: 세 줄 발톱 자국과 맹수의 눈
    beast(x, y, s, j, a, seed) {
      const cy = y - 10 * s, l = out(j * 3) * 24 * s, d = rnd(seed, 0) > .5 ? 1 : -1;
      for (const o of [-7, 0, 7]) { const sx = x + o * s - 8 * s * d, sy = cy - 12 * s; L(sx, sy, sx + l * .65 * d, sy + l, thick(4 * s * (1 - j * .6)), '#8ac83a'); L(sx, sy, sx + l * .65 * d, sy + l, 1, '#f0ffd0'); }
      if (j > .25 && j < .8) for (const e of [-1, 1]) { L(x + e * 4 * s, cy - 18 * s, x + e * 9 * s, cy - 21 * s, thick(2 * s), '#ffd84a'); }
      R(x, y, 16 * s * out(j), 2, '#c8a020', 3, 0);
    },
  };

  // ---------- 전설 무기 색 (모양은 무기 종류를 따름, 낫은 전용) ----------
  const SCYTHE = ['....OOOOOOO.....', '..OOWWWWWWWOO...', '.OWLLLLLLLLLWOO.', 'OWLLOOOOOOLLLBO.', 'OLOO.....OOAOBO.', 'OO........OBOOO.', '.........OBO....', '........OBO.....', '.......OAO......', '......OBO.......', '.....OBO........', '....OBO.........', '...OBO..........', '..OAO...........', '..OO............', '................'];
  const LEG = { dragon: ['warrior', ['#ff6a2a', '#ffe04a']], reaper: ['warrior', ['#9a4aff', '#e8d0ff'], SCYTHE], thunder: ['ice', ['#ffe83a', '#ffffff']], time: ['summon', ['#4ad8d8', '#ffffff']],
    blood: ['warrior', ['#ff2a4a', '#ffb0c0']], star: ['archer', ['#7ab8ff', '#ffffff']], mecha: ['gunner', ['#4affd0', '#ffffff']], sakura: ['rogue', ['#ff8ac8', '#ffffff']], void: ['fire', ['#8a3aff', '#ff3a8a']], beast: ['monk', ['#8ac83a', '#f0ffd0']] };
  // 숨은 스승의 겉모습 (NPC_LOOK 은 art.js 에 있어서 여기서 넣는다)
  for (const id of HIDDEN_IDS) NPC_LOOK['h_' + id] = CLASSES[id].look;
  for (const id of HIDDEN_IDS) MOTION.register(id, GLYPHS[id], LEG[id][0], LEG[id][1], LEG[id][2]);

  // ---------- 기본 공격 모션 ----------
  Object.assign(ATTACK, {
    dragon: {   // 큰 검을 돌려 베며 불길
      body: (k, a) => dirv(a).map(v => v * wave(k) * 5),
      front(k, a, x, y, col) {
        const b = a - 2.3 + 4.4 * ease(k);
        held('sword', col, x, y, b, 12, blade(b));
        if (k > .1) { pxSlash(ctx, x, y, 24, a - 2 + Math.max(0, k - .5) * 4, b, '#ff6a2a'); for (let i = 0; i < 10; i++) { const t = a - 1.8 + i * .4, r = 18 + (i % 3) * 5 + k * 6; if (t < b) pxDot(ctx, x + Math.cos(t) * r, y + Math.sin(t) * r - k * 6, 4 - (i % 3), i % 2 ? '#ffd84a' : '#e8401a'); } }
      },
    },
    reaper: {   // 낫을 크게 휘둘러 영혼을 거둠
      body: (k, a) => dirv(a).map(v => v * wave(k) * 3),
      front(k, a, x, y, col) {
        const b = a + 2.4 - 4.6 * ease(k);
        held('scythe', col, x, y, b, 12, blade(b));
        if (k > .15 && k < .85) { crescent(x, y, 23, b, b + 1.9, col, 6); for (let i = 0; i < 3; i++) pxDot(ctx, x + Math.cos(a + i - 1) * (14 + k * 14), y + Math.sin(a + i - 1) * (14 + k * 14) - k * 8, 3, '#c8fff0'); }
      },
    },
    thunder: {   // 지팡이에서 번개가 뻗음
      body: (k) => [0, -wave(k) * 2],
      front(k, a, x, y, col) {
        held('staff', col, x, y, a, 8, blade(a));
        const [tx, ty] = at(x, y, a, 15), [ex, ey] = at(x, y, a, 16 + ease(k) * 22);
        if (k < .65) for (const s of [-1, 0, 1]) bolt(tx, ty, ex - Math.sin(a) * s * 8, ey + Math.cos(a) * s * 8, Math.floor(now * 24) + s, col, s ? 1 : 3);
        pxDot(ctx, tx, ty, 4 + wave(k) * 3, '#ffffff');
      },
    },
    time: {   // 톱니바퀴가 돌며 날아감
      body: (k, a) => dirv(a).map(v => -v * wave(k) * 2),
      front(k, a, x, y, col) {
        held('staff', col, x, y, a, 8, blade(a));
        const [tx, ty] = at(x, y, a, 17), r = 4 + ease(k) * 7;
        pxRing(ctx, tx, ty, r, 2, col, 3, now * 9);
        for (let i = 0; i < 8; i++) { const t = i / 8 * TAU + k * 6; pxLine(ctx, tx + Math.cos(t) * r, ty + Math.sin(t) * r, tx + Math.cos(t) * (r + 3), ty + Math.sin(t) * (r + 3), 2, '#ffd84a'); }
        pxLine(ctx, tx, ty, tx + Math.cos(-k * 9) * r * .8, ty + Math.sin(-k * 9) * r * .8, 1, '#ffffff');
      },
    },
    blood: {   // 좌우로 번갈아 긋는 붉은 검기
      body: (k, a) => dirv(a).map(v => v * wave(k) * 5),
      front(k, a, x, y, col, hand) {
        const d = hand ? 1 : -1, b = a - d * 1.8 + d * 3.6 * ease(k);
        held('sword', col, x, y, b, 10, blade(b));
        if (k > .15) { crescent(x, y, 19 + k * 5, a - d * 1.6, a - d * 1.6 + d * 3 * ease(k), col, 5); for (let i = 0; i < 4; i++) { const t = a + (i - 1.5) * .5; pxDot(ctx, x + Math.cos(t) * (16 + k * 14), y + Math.sin(t) * (16 + k * 14) + k * k * 9, 2, '#e8142a'); } }
      },
    },
    star: {   // 시위에 별이 맺혔다가 터짐
      body: (k, a) => dirv(a).map(v => -v * wave(k) * 2),
      front(k, a, x, y, col) {
        held('bow', col, x, y, a, 9, a);
        const [tx, ty] = at(x, y, a, 12 + ease(k) * 14);
        star(tx, ty, 3 + wave(k) * 6, '#ffe04a');
        for (let i = 0; i < 5; i++) { const [px_, py] = at(x, y, a, 8 + i * 5 * k, (i % 2 ? 1 : -1) * (6 - i) * (1 - k)); pxDot(ctx, px_, py, 2, i % 2 ? col : '#ffffff'); }
      },
    },
    mecha: {   // 총구에서 광선과 총열의 불빛
      body: (k, a) => dirv(a).map(v => -v * (k < .4 ? 3 : 0)),
      front(k, a, x, y, col) {
        held('gun', col, x, y, a, 9 - (k < .35 ? 3 : 0), a);
        const [mx, my] = at(x, y - 2, a, 16);
        if (k < .5) { const [ex, ey] = at(x, y - 2, a, 16 + 34 * ease(k * 2)); pxLine(ctx, mx, my, ex, ey, Math.max(1, Math.round(5 * (1 - k * 2))), col); pxLine(ctx, mx, my, ex, ey, 1, '#ffffff'); }
        pxRing(ctx, mx, my, 2 + k * 9, 2, col, 2, 0);
        for (let i = 0; i < 2; i++) pxDot(ctx, x - Math.cos(a) * (6 + k * 12), y - 4 - k * 8 + i * 6, 3, '#c8ccd8');
      },
    },
    sakura: {   // 순간 발도: 가는 선이 번쩍이고 꽃잎
      body: (k, a) => dirv(a).map(v => v * (k < .3 ? -2 : wave(k) * 7)),
      front(k, a, x, y, col, hand) {
        const d = hand ? 1 : -1;
        if (k < .3) held('sword', col, x, y, a + d * 2.5, 8, blade(a + d * 2.5));
        else {
          held('sword', col, x, y, a - d * .9, 12, blade(a - d * .9));
          const [sx, sy] = at(x, y, a, 16, -14 * d), [ex, ey] = at(x, y, a, 24, 14 * d);
          if (k < .75) { pxLine(ctx, sx, sy, ex, ey, 2, '#ffffff'); pxLine(ctx, sx + 1, sy + 3, ex + 1, ey + 3, 1, col); }
          for (let i = 0; i < 7; i++) { const [px_, py] = at(x, y, a, 16 + k * 16 + (i % 3) * 3, (i - 3) * 5); petal(px_, py + k * k * 8, i + k * 6, i % 2 ? '#ff8ac8' : '#ffd0e8'); }
        }
      },
    },
    void: {   // 손끝에 검은 구체를 모았다가 쏨
      body: (k) => [0, -wave(k) * 3],
      front(k, a, x, y, col) {
        held('staff', col, x, y, a, 7, blade(a));
        const [tx, ty] = at(x, y, a, 15 + ease(k) * 8), r = wave(k) * 8;
        for (let i = 0; i < 8; i++) { const t = i * .8 + now * 9, q = r + 7 * (1 - k); pxDot(ctx, tx + Math.cos(t) * q, ty + Math.sin(t) * q, 2, i % 2 ? '#ff3a8a' : col); }
        pxRing(ctx, tx, ty, r + 1, 2, '#ff3a8a', 2, -now * 8); disc(tx, ty, r * .75, '#06040c');
      },
    },
    beast: {   // 뛰어들며 양손 발톱
      body: (k, a, hand) => { const [c, s] = dirv(a), side = (hand ? 1 : -1) * wave(k) * 3; return [c * wave(k) * 8 - s * side, s * wave(k) * 8 + c * side - wave(k) * 3]; },
      front(k, a, x, y, col, hand) {
        const d = hand ? 1 : -1, [fx, fy] = at(x, y, a, 8 + wave(k) * 8, d * 5);
        weapon('fist', col, fx, fy, a);
        if (k > .2) for (const o of [-5, 0, 5]) { const [sx, sy] = at(x, y, a, 16, o - d * 7), [ex, ey] = at(x, y, a, 16 + 12 * ease(k), o + d * 7 * ease(k)); pxLine(ctx, sx, sy, ex, ey, k < .7 ? 2 : 1, col); pxDot(ctx, ex, ey, 2, '#ffffff'); }
      },
    },
  });
})();
