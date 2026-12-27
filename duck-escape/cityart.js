// 도시 그림
function person(kind, f, shock) {
  const col = { walker: ['#4a9c8c', '#35766b', '#4b5372', '#5a3a2a'], phone: ['#c96fa8', '#98517f', '#3b4266', '#2b2233'], guard: ['#3f5fae', '#2c447f', '#27304f', '#1d2a57'], kid: ['#f2a93a', '#c47f22', '#4a78c9', '#6b3f2a'] }[kind];
  const small = kind === 'kid' ? 6 : 0;
  return px(24, 40, p => {
    const l = f ? 2 : 0;
    p.rect(7 - l, 27 + small / 2, 4, 10 - small / 2, col[2]).rect(12 + l, 27 + small / 2, 4, 10 - small / 2, col[2]).rect(7 - l, 37, 5, 2, C.N).rect(12 + l, 37, 5, 2, C.N);
    p.rect(6, 17 + small, 11, 11 - small / 2, col[0]).rect(6, 17 + small, 3, 11 - small / 2, col[1]);
    p.ball(11.5, 11 + small, 6, 6.5, [C.t, C.t, C.T]);
    if (kind === 'guard') p.rect(5, 3, 13, 4, col[0]).rect(5, 6, 16, 1, col[3]).rect(10, 4, 3, 2, C.y);
    else if (kind === 'kid') p.rect(5, 4 + small, 13, 4, C.r).rect(15, 7 + small, 6, 1, C.r);
    else p.ball(10.5, 8, 6.5, 4.5, col[3]).rect(5, 8, 3, kind === 'phone' ? 10 : 5, col[3]);
    if (shock || kind === 'phone') p.rect(15, 19 + small, 5, 3, col[0]).rect(19, 15 + small, 3, 6, '#22232f').rect(19, 16 + small, 2, 3, '#9fe0ff');
    else p.rect(10, 19 + small, 3, 7 - small / 2, col[1]).rect(10, 26 + small / 2, 3, 2, C.t);
    p.out();
    p.rect(14, 10 + small, 1, shock ? 3 : 2, C.k); if (shock) p.rect(15, 14 + small, 2, 2, C.R); else p.set(9, 13 + small, C.p);
  });
}
function car(kind, f) {
  const [w, h] = CARS[kind];
  const col = { sedan: ['#5aa0e0', '#3a72ad', '#8cc4f2'], taxi: [C.y, C.Y, '#fff0a0'], truck: [C.r, C.R, '#ff7a72'], bus: [C.g, C.G, '#9be068'] }[kind];
  return px(w + 2, h + 2, p => { // 왼쪽을 보고 달린다
    if (kind === 'bus') { p.rect(1, 1, w, h - 5, col[0]).rect(1, 1, w, 3, col[2]).rect(1, h - 11, w, 4, col[1]); for (let x = 5; x < w - 10; x += 13) p.rect(x, 6, 10, 10, '#bfe6f5').rect(x, 6, 3, 10, '#e6f8ff'); p.rect(w - 9, 6, 7, h - 11, col[1]); }
    else if (kind === 'truck') { p.rect(18, 1, w - 18, h - 8, '#e8e4dc').rect(18, 1, w - 18, 3, C.w).rect(18, h - 13, w - 18, 3, col[0]).rect(1, 9, 17, h - 14, col[0]).rect(4, 11, 9, 7, '#bfe6f5'); }
    else { p.rect(1, h - 12, w, 8, col[0]).rect(1, h - 12, w, 2, col[2]).rect(1, h - 6, w, 2, col[1]).rect(9, 2, w - 18, h - 14, col[0]).rect(9, 2, w - 18, 2, col[2]).rect(12, 5, 11, h - 17, '#bfe6f5').rect(26, 5, w - 38, h - 17, '#bfe6f5'); if (kind === 'taxi') p.rect(19, 0, 8, 2, C.w); }
    p.out();
    p.rect(1, h - 10, 2, 3, '#fff6d0').rect(w - 1, h - 10, 2, 3, C.r);
    for (const x of [10, w - 9]) p.ball(x, h - 4, 5.5, 5.5, '#22232f').ball(x, h - 4, 2.5, 2.5, C.s).set(x + (f ? 1 : -1), h - 4, C.M);
    if (kind === 'taxi') for (let x = 14; x < w - 14; x += 4) p.rect(x, h - 9, 2, 2, C.k);
  });
}
function makeCityArt(A) {
  A.people = {};
  for (const k in LOOK) A.people[k] = [0, 1, 2].map(i => { const c = person(k, i === 1, i === 2); return [c, flip(c)]; });
  A.cars = {}; for (const k in CARS) A.cars[k] = [car(k, 0), car(k, 1)];
  A.bread = px(12, 11, p => p.ball(6, 6, 5, 4, ['#ffe2a8', '#e0a55a', '#a86b34']).out().rect(4, 3, 1, 3, '#fff0c8').rect(7, 3, 1, 3, '#fff0c8'));
  A.hides = [
    px(36, 28, p => { p.rect(2, 4, 32, 24, '#b98552').rect(2, 4, 32, 4, '#d8a870').rect(2, 8, 5, 20, '#8f6238').rect(17, 4, 4, 24, '#d8c08a').out().rect(23, 18, 8, 1, C.N).rect(26, 14, 2, 4, C.N); }),
    px(36, 28, p => { p.ball(10, 20, 9, 9, ['#8fd86a', C.g, C.G]).ball(26, 20, 9, 9, ['#8fd86a', C.g, C.G]).ball(18, 15, 12, 12, ['#9be068', C.g, C.G]).rect(2, 25, 32, 3, C.G).out(); for (const [x, y] of [[9, 16], [22, 9], [27, 19], [15, 21]]) p.set(x, y, C.p).set(x + 1, y, C.w); }),
  ];
  A.awning = px(16, 8, p => { p.rect(0, 1, 16, 5, C.r).rect(0, 1, 8, 5, C.w).rect(0, 1, 16, 1, '#ffd0c0').rect(0, 0, 16, 1, C.k); for (let x = 0; x < 16; x += 8) p.rect(x + 1, 6, 6, 1, x ? C.r : C.w).rect(x + 2, 7, 4, 1, x ? C.R : C.s); });
}
function makeCityBack(dusk, W, H) {
  const P = dusk ? { sky: ['#3b3f86', '#7a5a9e', '#e8808a', '#ffc98a'], far: '#8a6a9e', near: '#55487c', win: '#ffd87a' } : { sky: ['#5aa9ee', '#7dc2f5', '#a9daf8', '#d9f1fb'], far: '#a9c4e2', near: '#7f9cc4', win: '#dcefff' };
  const B = makeBack(P, W, H);
  const mk = (seed, col, lo, hi, w) => { const c = document.createElement('canvas'); c.width = 512; c.height = H; const g = c.getContext('2d'), q = rnd(seed); for (let x = 0; x < 512;) { const bw = Math.min(512 - x, w + (q() * 18 | 0)), h = lo + q() * (hi - lo) | 0; g.fillStyle = col; g.fillRect(x, H - h, bw - 2, h); if (q() < 0.4) g.fillRect(x + 4, H - h - 6, 2, 6); g.fillStyle = P.win; for (let j = H - h + 4; j < H - 6; j += 8) for (let i = x + 3; i < x + bw - 6; i += 7) if (q() < (dusk ? 0.45 : 0.7)) g.fillRect(i, j, 3, 4); x += bw; } return c; };
  return { sky: B.sky, layers: [[mk(11, P.far, 60, 110, 26), 0.1], [mk(23, P.near, 36, 78, 34), 0.3]] };
}
function makeCityWorld(A) {
  const c = document.createElement('canvas'); c.width = LW * T; c.height = LH * T;
  const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w, h); }, q = rnd(321), GY = 12 * T;
  const onRoad = x => ROADS.some(r => x >= r.a && x < r.b);
  // 가게들
  const shops = ['#e8a07a', '#8fc1a9', '#e6cf82', '#a9a0d0', '#d98a8a', '#8db4d8'];
  let n = 0;
  for (const [a, b] of [[2, 40], [78, 118], [160, 199]]) for (let x = a * T; x + 70 < b * T; x += 92) {
    const col = shops[n++ % 6], h = 68 + (q() * 30 | 0), y = GY - h;
    R(x, y, 80, h, C.k); R(x + 1, y + 1, 78, h - 1, col); R(x - 2, y - 4, 84, 6, C.k); R(x - 1, y - 3, 82, 4, '#6d6480');
    for (let i = 0; i < 3; i++) { const wx = x + 8 + i * 24; R(wx, y + 9, 17, 18, C.k); R(wx + 1, y + 10, 15, 16, '#8fc7dd'); R(wx + 2, y + 11, 4, 10, '#d3f1f7'); R(wx + 1, y + 26, 15, 2, C.w); }
    R(x + 8, GY - 30, 40, 24, C.k); R(x + 9, GY - 29, 38, 22, '#bfe6f5'); R(x + 27, GY - 29, 2, 22, C.k); R(x + 56, GY - 34, 16, 34, C.k); R(x + 57, GY - 33, 14, 33, '#7a4a3c'); R(x + 59, GY - 18, 2, 2, C.y);
    for (let i = 0; i < 46; i += 8) R(x + 5 + i, GY - 37, 8, 7, i % 16 ? C.w : C.r);
  }
  // 도로 끝의 터널
  for (const r of ROADS) for (const x of [r.a * T, r.b * T]) {
    const x0 = x - 6; R(x0, GY - 58, 12, 58, C.k); R(x0 + 1, GY - 57, 10, 57, C.m); for (let y = GY - 57; y < GY; y += 9) R(x0 + 1, y, 10, 1, C.M); for (let i = 0; i < 5; i++) R(x0 + 1, GY - 55 + i * 5, 10, 2, i % 2 ? C.y : C.k);
  }
  // 바닥
  for (let y = 12; y < LH; y++) for (let x = 0; x < LW; x++) {
    if (LV.g[y * LW + x] !== 1) continue;
    const X = x * T, Y = y * T, road = onRoad(x);
    if (road) { R(X, Y, 16, 16, '#4a4d5e'); for (let i = 0; i < 4; i++) R(X + q() * 14, Y + q() * 14, 2, 1, q() < 0.5 ? '#3b3e4d' : '#62667a'); if (y === 12) { R(X, Y, 16, 1, C.k); R(X, Y + 1, 16, 2, '#7a7f94'); } if (y === 13 && x % 3) R(X + 2, Y + 4, 12, 3, C.w); }
    else {
      R(X, Y, 16, 16, y === 12 ? '#b9b6c4' : '#7a6a72'); R(X, Y, 1, 16, y === 12 ? '#8d899c' : '#5c4f58');
      if (y === 12) { R(X, Y, 16, 1, C.k); R(X, Y + 1, 16, 1, '#e6e3ee'); R(X, Y + 7, 16, 1, '#8d899c'); R(X, Y + 13, 16, 3, '#6d6880'); }
      else { R(X, Y + 15, 16, 1, '#5c4f58'); if (q() < 0.2) R(X + q() * 10, Y + q() * 10, 4, 2, '#95848c'); }
    }
    if (LV.g[y * LW + x - 1] !== 1 && x) R(X, Y, 2, 16, C.k); if (LV.g[y * LW + x + 1] !== 1) R(X + 14, Y, 2, 16, C.k);
  }
  // 공사 표지
  for (const a of [96, 181]) for (const x of [a * T - 7, (a + 2) * T + 1]) { R(x, GY - 12, 6, 12, C.k); R(x + 1, GY - 11, 4, 11, C.o); R(x + 1, GY - 7, 4, 3, C.w); }
  // 차양
  for (let y = 0; y < 12; y++) for (let x = 0; x < LW; x++) if (LV.g[y * LW + x] === 3) {
    if (LV.g[y * LW + x - 1] !== 3 || LV.g[y * LW + x + 1] !== 3) R(x * T + 7, y * T + 6, 2, GY - y * T - 6, '#6d6880');
    g.drawImage(A.awning, x * T, y * T);
  }
  // 공원과 호수
  for (let x = 224 * T; x < LW * T; x += 44) { R(x + 8, GY - 40, 5, 40, C.N); g.fillStyle = C.G; g.beginPath(); g.arc(x + 10, GY - 44, 17, 0, 7); g.fill(); g.fillStyle = C.g; g.beginPath(); g.arc(x + 7, GY - 48, 11, 0, 7); g.fill(); }
  for (let y = 5; y < 70; y++) R((POND - 1) * T, GY + y, (LW - POND + 1) * T, 1, y < 7 ? '#d3f1f7' : y < 22 ? '#6fb7dc' : '#4a8cc4');
  for (const s of LV.signs) g.drawImage(A.sign, s.x, GY - A.sign.height);
  return c;
}
