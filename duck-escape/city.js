// 스테이지 2: 도시. 맵 크기와 연못 위치는 농장과 같다.
const ROADS = [
  { a: 42, b: 74, v: 1.3, gap: 200, kinds: ['sedan', 'taxi'] },
  { a: 121, b: 156, v: 2.0, gap: 190, kinds: ['taxi', 'bus', 'sedan'], light: true },
  { a: 201, b: 224, v: 2.0, gap: 180, kinds: ['sedan', 'truck', 'taxi'] },
];
const CARS = { sedan: [44, 20], taxi: [44, 21], truck: [58, 30], bus: [76, 32] };
const LOOK = { walker: { v: 0.45, range: 88 }, phone: { v: 0, range: 76 }, guard: { v: 0.6, range: 112 }, kid: { v: 0.8, range: 68 } };
const red = t => t % 420 < 180; // 차에게 빨간불 = 오리는 건너도 되는 시간

function buildCity() {
  const g = new Uint8Array(LW * LH);
  for (let x = 0; x <= 226; x++) for (let y = 12; y < LH; y++) g[y * LW + x] = 1;
  for (const [a, b] of [[96, 97], [181, 182]]) for (let x = a; x <= b; x++) for (let y = 12; y < LH; y++) g[y * LW + x] = 0;
  const row = (a, b, y) => { for (let x = a; x <= b; x++) g[y * LW + x] = 3; };
  // 가게 차양과 간판 (위로 지나가면 아무도 못 본다)
  row(22, 26, 9); row(86, 90, 9); row(93, 100, 9); row(103, 106, 6); row(108, 113, 9); row(170, 174, 9); row(177, 185, 9); row(188, 192, 6);
  const corn = [];
  const line = (a, b, y) => { for (let x = a; x <= b; x++) corn.push([x * T + 8, y * T + 8]); };
  line(10, 13, 10); line(23, 25, 7); line(33, 35, 10); line(50, 52, 8); line(62, 64, 8); line(87, 89, 7); line(94, 99, 7); line(104, 105, 4);
  line(109, 112, 7); line(130, 132, 8); line(144, 146, 8); line(171, 173, 7); line(178, 184, 7); line(189, 191, 4); line(209, 212, 8);
  return {
    g, corn, keys: [], foes: [['dog', 116, 114, 119], ['dog', 196, 193, 199]],
    checks: [3, 77, 118, 160, 198].map(x => x * T),
    hay: [17, 30, 37, 82, 101, 164, 175, 194].map(x => x * T),
    mover: { x0: -999, x1: -999, y: -999, w: 0 },
    people: [ // [칸, 왼쪽 끝, 오른쪽 끝, 종류]
      [27, 21, 32, 'walker'], [39, 39, 39, 'phone'], [91, 84, 95, 'walker'], [107, 100, 113, 'kid'],
      [168, 162, 174, 'walker'], [180, 176, 180, 'phone'], [188, 184, 193, 'guard'],
    ],
    signs: [
      [6, '도시다! 사람 눈앞의 노란 빛에 오래 있으면 신고당해요'],
      [15, '상자와 덤불 앞에서 ↓ 를 누르면 숨어요'],
      [21, '가게 차양 위로 가면 아무도 못 봐요'],
      [40, '차다! 뛰어넘거나 지붕에 올라타요'],
      [80, '꽥! 하면 사람들이 쳐다봐요. 조용히!'],
      [119, '신호등이 초록불이면 차가 멈춰요'],
      [161, '보안관은 멀리까지 봐요'],
      [199, '마지막 큰길! 저 너머에 공원 호수가 있어요'],
    ].map(([x, t]) => ({ x: x * T, t })),
  };
}

// 지금 도로 위에 있는 차들. 위치는 움직인 시간(ph)만으로 정해진다
function carsNow(s) {
  const out = [];
  ROADS.forEach((r, i) => {
    const n = Math.ceil(((r.b - r.a) * T + 90) / r.gap), cyc = n * r.gap;
    for (let k = 0; k < n; k++) {
      const kind = r.kinds[k % r.kinds.length], [w, h] = CARS[kind];
      const x = r.b * T - ((s.ph[i] * r.v + k * r.gap) % cyc);
      if (x < r.b * T && x + w > r.a * T) out.push({ id: i * 100 + k + 1, i, kind, x, y: 12 * T - h, w, h, v: r.light && red(s.t) ? 0 : r.v });
    }
  });
  return out;
}

function cityStep(s, pq) {
  const p = s.p, L = ROADS;
  L.forEach((r, i) => { if (!(r.light && red(s.t))) s.ph[i]++; });
  const cars = carsNow(s);
  // 차 지붕에 타기, 부딪히기
  let ride = 0;
  for (const c of cars) {
    const r = L[c.i], x0 = Math.max(c.x, r.a * T), x1 = Math.min(c.x + c.w, r.b * T);
    if (p.x + p.w <= x0 || p.x >= x1) continue;
    const feet = p.y + p.h;
    if (p.vy >= 0 && feet >= c.y && feet <= c.y + Math.max(5, p.vy + 1)) {
      p.y = c.y - p.h; p.vy = 0; p.gr = true; p.coy = 7; p.glide = 50; p.on = 0; p.boing = false; ride = c.id;
    } else if (feet > c.y + 3 && p.x + p.w > x0 + 3 && p.x < x1 - 3) {
      if (c.v) { if (!p.inv) { say(s, 'honk', p.x, p.y); hurt(s, c.x + c.w / 2); } }
      else moveX(s, p, p.x + 6 < (x0 + x1) / 2 ? x0 - p.x - p.w : x1 - p.x);
    }
  }
  p.ride = ride;
  // 사람들
  let seen = false;
  const feet = p.y + p.h;
  for (const e of s.people) {
    const K = LOOK[e.kind], dx = p.x + 6 - e.x - 7;
    const see = !p.hide && p.inv === 0 && Math.abs(feet - 12 * T) < 44 && (Math.abs(dx) < 11 || (dx * e.f > 0 && Math.abs(dx) < K.range));
    if (see) {
      if (!e.see) say(s, 'spot', e.x + 7, e.y);
      s.sus += Math.max(1.6, 3.6 - 2 * Math.abs(dx) / K.range); seen = true;
    } else if (K.v) {
      e.x += K.v * e.f;
      if ((e.x <= e.a && e.f < 0) || (e.x >= e.b && e.f > 0)) e.f = -e.f;
    } else if (++e.tm % 160 === 0) e.f = -e.f;
    e.see = see;
  }
  if (pq) {
    let heard = false;
    for (const e of s.people) if (Math.abs(e.x - p.x) < 100) { e.f = p.x < e.x ? -1 : 1; heard = true; }
    if (heard) s.sus += 30;
  }
  if (!seen) s.sus = Math.max(0, s.sus - 0.25);
  if (s.sus >= 100) { s.sus = 0; s.reports++; say(s, 'report', p.x, p.y); respawn(s, true); }
  if (p.x > POND * T) { s.mode = 'win'; say(s, 'win', p.x, p.y); }
}
