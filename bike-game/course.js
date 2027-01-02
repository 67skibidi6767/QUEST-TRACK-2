// 코스: 땅 높이, 길, 점프대, 장애물, 코인 위치를 정한다. (화면과 상관없는 계산만)
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
export function rng(s) {
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
}

export const COURSES = [
  { id: 'forest', name: '노을 숲', desc: '처음 타기 좋은 숲길. 통나무와 점프대가 이어져.', kind: 'downhill', len: 1700, seed: 11, slope: .13, a: [.42, .24], l: [80, 37], hw: 6.2, gap: [40, 66], grip: 1, bad: 'rain' },
  { id: 'snow', name: '하얀 설산', desc: '미끄러운 눈길과 큰 낙차. 일찍 꺾어야 해.', kind: 'downhill', len: 2000, seed: 27, slope: .16, a: [.52, .3], l: [82, 36], hw: 6, gap: [34, 56], grip: .72, bad: 'snow' },
  { id: 'desert', name: '붉은 협곡', desc: '절벽 옆 급커브와 초대형 점프대.', kind: 'downhill', len: 2300, seed: 52, slope: .15, a: [.6, .42], l: [78, 34], hw: 5.6, gap: [30, 48], grip: .95, bad: 'sand' },
  { id: 'park', name: 'BMX 파크', desc: '90초 동안 묘기를 이어 점수를 쌓아.', kind: 'park', seed: 5, grip: 1, bad: 'rain', time: 90 },
];
export const WEATHER = { clear: { name: '맑음', grip: 1 }, rain: { name: '비', grip: .62 }, snow: { name: '눈보라', grip: .75 }, sand: { name: '모래바람', grip: .85 }, night: { name: '밤', grip: 1 } };
// 기준 기록: 자동 주행 시험으로 맞춘 값
export const MEDALS = { forest: [70, 79, 95], snow: [85, 96, 114], desert: [107, 121, 143], park: [30000, 15000, 6000] };

export const PIPE = { X: 36, Z: 54, R: 6.5, T: 6.5 * Math.sin(65 * Math.PI / 180), H: 6.5 * (1 - Math.cos(65 * Math.PI / 180)), deck: 4 };
const pipeH = t => t <= 0 ? 0 : t >= PIPE.T ? PIPE.H : PIPE.R - Math.sqrt(PIPE.R * PIPE.R - t * t);
export const BOX = { ax: 5, az: 4, L: 4.6, H: 1.8 };

export class Course {
  constructor(def) {
    Object.assign(this, def);
    this.park = def.kind === 'park';
    this.ramps = []; this.rocks = []; this.logs = []; this.trees = []; this.coins = []; this.pads = []; this.rails = []; this.gates = [];
    this.rollers = []; this.drops = [];
    const R = rng(def.seed);
    this.park ? this.buildPark() : this.buildTrail(R);
    this.buckets = new Map();
    const put = (o, k) => { const b = Math.floor(o.z / 10); for (let i = b - 1; i <= b + 1; i++) { if (!this.buckets.has(i)) this.buckets.set(i, { rocks: [], logs: [], trees: [], coins: [], pads: [] }); this.buckets.get(i)[k].push(o); } };
    for (const k of ['rocks', 'logs', 'coins', 'pads']) this[k].forEach((o, i) => { o.i = i; put(o, k); });
    this.trees.forEach(o => o.solid && put(o, 'trees'));
  }
  near(z) { return this.buckets.get(Math.floor(z / 10)); }

  // ---- 길의 중심선 ----
  slopeX(z) {
    const e = smooth(15, 110, z) * (1 - smooth(this.len - 70, this.len, z));
    return e * (this.a[0] * Math.sin(z / this.l[0] + this.seed) + this.a[1] * Math.sin(z / this.l[1] + this.seed * 2.3));
  }
  cx(z) {
    if (this.park) return 0;
    const i = Math.floor(z) + 100, n = this.cxA.length;
    if (i < 0) return this.cxA[0]; if (i >= n - 1) return this.cxA[n - 1];
    const t = z - Math.floor(z), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * this.cxA[i] + (t3 - 2 * t2 + t) * this.pA[i] + (3 * t2 - 2 * t3) * this.cxA[i + 1] + (t3 - t2) * this.pA[i + 1];
  }
  yawAt(z) { return this.park ? 0 : Math.atan(this.slopeX(z)); }
  bend(z) { return this.slopeX(z + 1) - this.slopeX(z - 1); } // 2 x 곡률
  cy(z) {
    let y = -this.slope * z - this.slope * .35 * 60 * Math.sin(z / 60);
    for (const d of this.drops) y -= d.h * smooth(d.z, d.z + d.len, z);
    for (const r of this.rollers) if (z > r.z && z < r.z + r.n * r.lam) y += r.amp * (.5 - .5 * Math.cos((z - r.z) / r.lam * Math.PI * 2));
    return y;
  }
  lat(x, z) { return (x - this.cx(z)) * Math.cos(this.yawAt(z)); }

  terrain(x, z) {
    if (this.park) {
      const ax = Math.abs(x), az = Math.abs(z);
      let h = Math.max(pipeH(ax - PIPE.X), pipeH(az - PIPE.Z));
      h = Math.max(h, BOX.H * Math.min(clamp((BOX.ax + BOX.L - ax) / BOX.L), clamp((BOX.az + BOX.L - az) / BOX.L)));
      if (ax > 22 && ax < 30 && az < 18) h = Math.max(h, .75 * (.5 - .5 * Math.cos((z + 18) / 9 * Math.PI * 2)) * smooth(22, 23.5, ax) * smooth(30, 28.5, ax));
      return h;
    }
    const d = this.lat(x, z), ad = Math.abs(d), off = ad - this.hw;
    let y = this.cy(z) + .012 * Math.min(ad, 9) ** 2 - this.bend(z) * 5.5 * clamp(d, -8, 8);
    if (off > 0) {
      const side = Math.sign(d) * Math.sin(z / 150 + this.seed), s = lerp(-.85, .6, .5 + .5 * clamp(side * 1.6, -1, 1));
      const g = s * off * off / (off + 5);
      y += 60 * Math.tanh(g / 60) + noise(x / 17, z / 17) * 5 * smooth(2, 26, off) + noise(x / 60, z / 60) * 16 * smooth(12, 70, off) + noise(x / 4, z / 4) * .5 * smooth(0, 5, off);
    }
    return y;
  }
  rampAdd(x, z) {
    let m = 0;
    for (const r of this.ramps) {
      const dx = x - r.x, dz = z - r.z; if (Math.abs(dz) > 16 || Math.abs(dx) > 16) continue;
      const u = dx * r.s + dz * r.c; if (u <= 0 || u >= r.len) continue;
      if (Math.abs(dx * r.c - dz * r.s) > r.w / 2) continue;
      m = Math.max(m, r.h * (u / r.len) ** 1.7);
    }
    return m;
  }
  height(x, z) { return this.terrain(x, z) + this.rampAdd(x, z); }

  // 길 기준 좌표 -> 월드 좌표 (d: +면 왼쪽)
  at(z, d = 0) { return { x: this.cx(z) + d / Math.cos(this.yawAt(z)), z }; }
  addRamp(x, z, yaw, w, len, h) { this.ramps.push({ x, z, yaw, s: Math.sin(yaw), c: Math.cos(yaw), w, len, h }); }
  coin(x, z, up) { this.coins.push({ x, z, y: this.height(x, z) + up }); }

  buildTrail(R) {
    this.pA = []; this.cxA = []; let x = 0;
    for (let z = -100; z < this.len + 420; z++) {
      this.pA.push(this.slopeX(z)); this.cxA.push(x);
      x += (this.slopeX(z) + 4 * this.slopeX(z + .5) + this.slopeX(z + 1)) / 6;
    }
    const L = this.len, rr = (a, b) => a + R() * (b - a);
    // 구간을 차례로 깔기
    const busy = []; let z = 100, last = '';
    const calm = (a, b) => { let m = 0; for (let q = a; q < b; q += 4) m = Math.max(m, Math.abs(this.bend(q)) / 2); return m; };
    const plan = [];
    while (z < L - 130) {
      const straight = calm(z, z + 45);
      let k = R();
      if (straight < (this.id === 'desert' ? .0125 : .0105) && last !== 'ramp') { const big = k > .66 && z > 400; plan.push({ k: 'ramp', z, big }); busy.push([z - 6, z + (big ? 74 : 58)]); z += big ? 80 : 62; last = 'ramp'; }
      else if (k < .2 && last !== 'roll') { const lam = rr(13, 17), n = 3; this.rollers.push({ z, n, lam, amp: rr(.55, .85) }); busy.push([z, z + n * lam + 12]); z += n * lam + 16; last = 'roll'; }
      else if (k < .38 && straight < .016 && last !== 'drop') { this.drops.push({ z, len: 9, h: rr(3, 4.6) }); busy.push([z - 4, z + 34]); z += 40; last = 'drop'; }
      else if (k < .72) { plan.push({ k: 'log', z }); z += rr(...this.gap) * .8; last = 'log'; }
      else { plan.push({ k: 'rock', z }); z += rr(...this.gap) * .8; last = 'rock'; }
    }
    for (const p of plan) {
      const yaw = this.yawAt(p.z);
      if (p.k === 'ramp') {
        const len = p.big ? 11 : 8, h = p.big ? 3.3 : 2.1, d = p.big ? 0 : rr(-1.8, 1.8), a = this.at(p.z, d);
        this.addRamp(a.x, a.z, yaw, p.big ? 6.4 : 4.6, len, h);
        for (let i = 0; i < 5; i++) { const u = len + 3 + i * 4, t = i / 4, px = a.x + Math.sin(yaw) * u, pz = a.z + Math.cos(yaw) * u; this.coins.push({ x: px, z: pz, y: this.height(a.x + Math.sin(yaw) * (len - .1), a.z + Math.cos(yaw) * (len - .1)) + 1.2 + (p.big ? 2.4 : 1.7) * (1 - (1.5 * t - .75) ** 2 * 1.6) - u * this.slope * .5 }); }
        if (!p.big && R() < .6) { const b = this.at(p.z - 16, d); this.pads.push({ ...b, yaw: this.yawAt(p.z - 16) }); }
      } else if (p.k === 'log') {
        const s = R() < .5 ? -1 : 1, full = R() < .3 && p.z > 350, c = full ? 0 : s * this.hw * .48, a = this.at(p.z, c);
        this.logs.push({ ...a, yaw, half: full ? this.hw + .6 : this.hw * .52, r: .42, y: this.terrain(a.x, a.z) });
        for (let i = 0; i < 4; i++) { const q = this.at(p.z - 6 + i * 4, full ? 0 : -c); this.coin(q.x, q.z, full ? 1 + 1.3 * Math.sin(Math.PI * (i + .3) / 3.4) : 1); }
      } else {
        const n = 1 + Math.floor(R() * 2.6); const side = R() < .5 ? -1 : 1;
        for (let i = 0; i < n; i++) { const a = this.at(p.z + i * 9, side * (i % 2 ? -1 : 1) * rr(1.2, this.hw - 1.4)); this.rocks.push({ ...a, r: rr(.7, 1.15), y: this.terrain(a.x, a.z), rot: R() * 6 }); }
        for (let i = 0; i < 5; i++) { const q = this.at(p.z + 14 + n * 6 + i * 3, side * -2.2); this.coin(q.x, q.z, 1); }
      }
    }
    // 통나무 레일 (뛰어서 올라타면 미끄러짐)
    for (let q = 220; q < L - 200; q += 15) {
      if (this.rails.length && q - this.rails.at(-1).z0 < 330) continue;
      if (calm(q, q + 22) > .0125 || busy.some(b => q + 24 > b[0] && q - 8 < b[1])) continue;
      const a = this.at(q, 3.6), yaw = this.yawAt(q + 9), ln = 18, b = { x: a.x + Math.sin(yaw) * ln, z: a.z + Math.cos(yaw) * ln };
      if (this.rocks.some(o => o.z > q - 6 && o.z < q + 26) || this.logs.some(o => o.z > q - 6 && o.z < q + 26)) continue;
      this.rails.push({ a: [a.x, this.terrain(a.x, a.z) + .95, a.z], b: [b.x, this.terrain(b.x, b.z) + .95, b.z], z0: q });
    }
    for (let i = 1; i <= 4; i++) { const q = this.at(L * i / 5); this.gates.push({ ...q, yaw: this.yawAt(q.z) }); }
    for (let q = 170; q < L - 60; q += rr(170, 260)) { const d = rr(-3, 3), a = this.at(q, d); if (!this.ramps.some(r => q > r.z - 4 && q < r.z + 45)) this.pads.push({ ...a, yaw: this.yawAt(q) }); }
    // 나무
    const dens = this.id === 'desert' ? .85 : 1.9;
    for (let q = -45; q < L + 230; q += 1 / dens) {
      const s = R() < .5 ? -1 : 1, o = R() ** 1.7 * 75 + 4.2, d = s * (this.hw + o), a = this.at(q, d);
      if (this.id !== 'desert' && noise(a.x / 25, a.z / 25) < -.25 && o > 8) continue;
      this.trees.push({ ...a, y: this.terrain(a.x, a.z), k: R(), s: rr(.75, 1.45), rot: R() * 6.3, solid: o < 18, r: .5, tint: R() });
    }
  }

  buildPark() {
    this.len = 0; this.slope = 0; this.hw = 30;
    for (const sx of [-1, 1]) {
      const x = sx * 15;
      this.addRamp(x, -33, 0, 6, 7, 2); this.addRamp(x, -14, Math.PI, 6, 7, 2);
      this.addRamp(x, 14, 0, 6, 7, 2); this.addRamp(x, 33, Math.PI, 6, 7, 2);
      this.rails.push({ a: [sx * 8, .95, -38], b: [sx * 8, .95, -20] }, { a: [sx * 8, .95, 20], b: [sx * 8, .95, 38] });
    }
    this.rails.push({ a: [0, BOX.H + .75, -5.5], b: [0, BOX.H + .75, 5.5] });
    const P = (x, z, y) => this.coins.push({ x, z, y });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) { P(s * 15, -23.5 + (i - 1) * 3, 4.6 - Math.abs(i - 1) * .5); P(s * 15, 23.5 + (i - 1) * 3, 4.6 - Math.abs(i - 1) * .5); }
      for (let z = -40; z <= 40; z += 16) P(s * 41, z, 6.6);
      for (let x = -24; x <= 24; x += 16) P(x, s * 59, 6.6);
      for (let i = 0; i < 5; i++) { P(s * 8, -37 + i * 4, 2.1); P(s * 8, 21 + i * 4, 2.1); }
      for (let i = 0; i < 4; i++) P(s * 26, -13.5 + i * 9, 2.3);
    }
    for (let i = -1; i <= 1; i++) P(0, i * 4, 3.9);
    this.pads.push({ x: 0, z: -24, yaw: 0 }, { x: 0, z: 24, yaw: Math.PI }, { x: 32, z: 26, yaw: Math.PI / 2 }, { x: -32, z: -26, yaw: -Math.PI / 2 });
  }
}
