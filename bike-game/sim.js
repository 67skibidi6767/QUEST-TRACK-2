// 자전거 물리: 달리기, 드리프트, 점프, 묘기, 충돌. 1초에 120번 계산한다.
import { clamp, lerp, wrap, PIPE, WEATHER } from './course.js';
const G = 17, PI = Math.PI;
export const DT = 1 / 120;
export const toPhys = s => ({ top: 20.5 + s.top * .62, acc: 7 + s.acc * .6, turn: 1.75 + s.turn * .075, jump: .88 + s.jump * .035 });

export class Sim {
  constructor(course, stats, weather = 'clear') {
    this.c = course; this.p = toPhys(stats);
    this.grip = course.grip * (WEATHER[weather].grip);
    this.ev = []; this.taken = new Set(); this.padT = 0;
    Object.assign(this, { t: 0, coins: 0, boost: 35, score: 0, combo: null, done: false, crashes: 0, gate: 0, maxV: 0, safe: 0, bestCombo: 0 });
    const s = course.park ? { x: 0, z: -46 } : course.at(0);
    this.place(s.x, s.z, course.yawAt(s.z), 0);
  }
  place(x, z, yaw, v) {
    Object.assign(this, { x, z, y: this.c.height(x, z), yaw, dir: yaw, v, vy: 0, vyS: 0, st: 0, mode: 'ground', pitch: 0, flip: 0, spin: 0, flipV: 0, spinV: 0, pose: [0, 0, 0], whip: 0, whipOn: false, drift: 0, charge: 0, slope: 0, air: null, rail: null, revert: 0, roll: 0, turbo: 0, comp: 0 });
  }
  emit(type, d = {}) { this.ev.push({ type, ...d }); }
  slopeAt(x, z, dir) { const e = .35, s = Math.sin(dir), c = Math.cos(dir); return (this.c.height(x, z) - this.c.height(x - s * e, z - c * e)) / e; }
  get heading() { return this.yaw + this.spin + this.revert; }
  get boosting() { return this._b; }

  step(i, dt = DT) {
    if (this.done) { this.coast(dt); return; }
    this.t += dt; this.safe = Math.max(0, this.safe - dt); this.turbo = Math.max(0, this.turbo - dt);
    this.revert *= Math.exp(-dt * 9); this.comp *= Math.exp(-dt * 7);
    if (this.c.park && this.t >= this.c.time) { this.bank(); this.done = true; this.emit('finish'); return; }
    if (this.mode === 'crash') { this.crashT -= dt; if (this.crashT <= 0) this.respawn(); return; }
    this._b = (i.boost && this.boost > 0 && this.mode !== 'rail') || this.turbo > 0;
    if (i.boost && this.boost > 0 && this.mode !== 'rail') { this.boost = Math.max(0, this.boost - 27 * dt); }
    if (this.mode === 'ground') this.ground(i, dt); else if (this.mode === 'air') this.fly(i, dt); else this.grind(i, dt);
    if (this.mode !== 'crash') this.touch(i);
    if (this.combo && this.mode === 'ground') { this.combo.t -= dt; if (this.combo.t <= 0) this.bank(); }
    this.maxV = Math.max(this.maxV, this.v);
    if (!this.c.park && !this.done) {
      const g = this.c.gates[this.gate]; if (g && this.z > g.z) { this.gate++; this.emit('gate', { n: this.gate }); }
      if (this.z >= this.c.len) { this.bank(); this.done = true; this.emit('finish'); }
      else if (Math.abs(this.c.lat(this.x, this.z)) > this.c.hw + 17 && this.mode !== 'crash') { this.emit('lost'); this.respawn(); }
    }
  }
  coast(dt) {
    if (this.c.park) { this.v *= Math.exp(-dt * 2); }
    else { this.v = Math.max(0, this.v - dt * 7); this.dir = this.yaw = lerp(this.yaw, 0, dt * 2); }
    this.flip = lerp(this.flip, Math.round(this.flip / 2 / PI) * 2 * PI, dt * 8); this.spin = lerp(this.spin, Math.round(this.spin / 2 / PI) * 2 * PI, dt * 8);
    this.x += Math.sin(this.dir) * this.v * dt; this.z += Math.cos(this.dir) * this.v * dt;
    const h = this.c.height(this.x, this.z); this.vy -= G * dt; this.y = Math.max(h, this.y + this.vy * dt); if (this.y <= h) this.vy = 0;
    this.pitch = lerp(this.pitch, Math.atan(this.slopeAt(this.x, this.z, this.dir)), dt * 8); this.roll *= 1 - dt * 5; this._b = false;
  }

  ground(i, dt) {
    const P = this.p, c = this.c;
    this.st += (i.steer - this.st) * Math.min(1, dt * 9);
    const drifting = i.t1 && this.v > 8 && Math.abs(i.steer) > .2, av = Math.abs(this.v);
    let w = this.st * P.turn * Math.min(av / 5, 1) / (.72 + av / 30);
    if (drifting) { w *= 1.65; this.drift += dt; }
    else if (this.drift > 0) {
      if (this.drift > .55) { this.turbo = Math.min(1.3, this.drift * .6); this.emit('turbo', { p: this.drift }); this.boost = Math.min(100, this.boost + this.drift * 14); }
      this.drift = 0;
    }
    this.yaw -= w * dt * (this.v < 0 ? -1 : 1);
    const slip = wrap(this.yaw - this.dir), gr = (drifting ? 2.6 : 9 * this.grip);
    this.dir += slip * Math.min(1, gr * dt);
    this.slip = slip;
    const off = !c.park && Math.abs(c.lat(this.x, this.z)) > c.hw + .4; this.off = off;
    const top = P.top * (this._b ? 1.36 : 1), th = Math.atan(this.slope);
    let a = -G * Math.sin(th) * (c.park ? .92 : .5);
    if (i.gas && this.v < top) a += P.acc * (1 - clamp(this.v / top) ** 2) + 1.2;
    if (this._b) a += 13 * clamp(1.15 - this.v / top, 0, 1);
    if (this.v > top) a -= (this.v - top) * 1.1;
    if (i.brake) a -= this.v > .3 ? 20 : this.v > -3.5 ? 5 : 0;
    a -= .25 * Math.sign(this.v) + Math.abs(slip) * (drifting ? 3 : 7) * clamp(this.v / 10);
    if (!i.gas) a -= this.v * (c.park ? .03 : .06);
    if (off && this.v > 11) a -= (this.v - 11) * 1.5;
    this.v += a * dt; if (!i.gas && !i.brake && av < .3 && Math.abs(this.slope) < .05) this.v = 0;
    // 점프 준비와 점프
    if (i.hop) this.charge = Math.min(.4, this.charge + dt);
    const nx = this.x + Math.sin(this.dir) * this.v * Math.cos(th) * dt, nz = this.z + Math.cos(this.dir) * this.v * Math.cos(th) * dt;
    const h = c.height(nx, nz), s2 = clamp(this.slopeAt(nx, nz, this.dir), -4, 4), gvy = this.v * Math.sin(Math.atan(s2));
    if (h - this.y > .45 + Math.abs(this.v) * dt * 2.5) { // 점프대 옆면 같은 벽
      if (!c.park && h - this.y < 1.3) { this.y = h; this.v *= .8; this.emit('bump'); }
      else if (this.v > 13) this.crash('wall'); else { this.v *= -.35; this.emit('bump'); } return;
    }
    const pvy = this.v * Math.sin(th);
    this.vyS = Math.max(pvy, this.vyS - G * dt);
    if (!i.hop && this.charge > 0) {
      const j = (5.2 + this.charge * 7) * P.jump; this.charge = 0; this.emit('hop');
      this.launch(i, Math.max(pvy, pvy * .5) + j, pvy); return;
    }
    if (this.vyS - gvy > 1.5) { this.launch(i, this.vyS * (pvy > 4 && !c.park ? P.jump : 1), pvy); return; }
    this.x = nx; this.z = nz; this.y = h; this.slope = s2;
    this.pitch += (Math.atan(s2) - this.pitch) * Math.min(1, dt * 16);
    const lean = clamp(w * av / 26, -.75, .75) + (drifting ? this.st * .22 : 0); this.roll += (lean - this.roll) * Math.min(1, dt * 9);
    if (c.park) this.fence();
  }
  fence() {
    const mx = PIPE.X + PIPE.T + PIPE.deck - .6, mz = PIPE.Z + PIPE.T + PIPE.deck - .6;
    if (Math.abs(this.x) > mx || Math.abs(this.z) > mz) { this.x = clamp(this.x, -mx, mx); this.z = clamp(this.z, -mz, mz); if (this.mode === 'ground' && this.v > 2) { this.v = -2; this.emit('bump'); } }
  }
  launch(i, vy, pvy = 0) {
    const th = Math.atan(this.slope), vh = this.v * Math.cos(th);
    this.mode = 'air'; this.vy = vy; this.drift = 0;
    const a = this.air = { vx: Math.sin(this.dir) * vh, vz: Math.cos(this.dir) * vh, t: 0, v0: this.v, held: { l: i.steer < -.2, r: i.steer > .2, u: i.up, d: i.down, t1: i.t1, t2: i.t2, t3: i.t3 }, top: this.y, y0: this.y, tricks: {}, vert: null, yaw0: this.yaw, turn: 0, T: 1 };
    if (this.c.park && pvy > 3) { // 쿼터파이프: 위로 솟았다가 같은 벽으로 돌아온다
      const ox = Math.abs(this.x) - PIPE.X, oz = Math.abs(this.z) - PIPE.Z, sx = Math.sign(this.x), sz = Math.sign(this.z);
      let n = null;
      if (ox > PIPE.T - 1.6 && ox >= oz && a.vx * sx > .5) n = [-sx, 0]; else if (oz > PIPE.T - 1.6 && a.vz * sz > .5) n = [0, -sz];
      if (n) {
        const T = 2 * vy / G; a.T = T; a.vert = n;
        if (n[0]) { a.vx = n[0] * 1.5 / T; this.x = sx * Math.min(Math.abs(this.x), PIPE.X + PIPE.T - .1); } else { a.vz = n[1] * 1.5 / T; this.z = sz * Math.min(Math.abs(this.z), PIPE.Z + PIPE.T - .1); }
        a.exit = n[0] ? Math.atan2(n[0] * Math.abs(Math.sin(this.dir)), Math.cos(this.dir)) : Math.atan2(Math.sin(this.dir), n[1] * Math.abs(Math.cos(this.dir)));
        a.turn = wrap(a.exit - this.yaw); if (Math.abs(a.turn) > 3) a.turn = Math.abs(a.turn) * (i.steer > 0 ? -1 : 1);
        a.p0 = this.pitch;
      }
    }
    this.emit('launch', { vy });
  }
  trick(name, pts, n = 1) { const t = this.air?.tricks ?? (this.railTr ||= {}); t[name] = { pts, n }; }

  fly(i, dt) {
    const a = this.air, H = a.held;
    a.t += dt; this.vy -= G * dt;
    // 땅에서부터 누르고 있던 키는 뗐다가 다시 눌러야 묘기가 된다
    if (i.steer >= -.2) H.l = false; if (i.steer <= .2) H.r = false; if (!i.up) H.u = false; if (!i.down) H.d = false;
    for (const k of ['t1', 't2', 't3']) if (!i[k]) H[k] = false;
    const sp = (i.steer < -.2 && !H.l ? 1 : 0) - (i.steer > .2 && !H.r ? 1 : 0), fl = (i.down && !H.d ? 1 : 0) - (i.up && !H.u ? 1 : 0);
    const turnTo = (ang, vel, inp, rate, mod) => {
      if (inp) vel += (inp * rate - vel) * Math.min(1, dt * 12);
      else { const e = Math.round((ang + vel * .12) / mod) * mod - ang; vel += (clamp(e * 9, -5.5, 5.5) - vel) * Math.min(1, dt * 14); }
      return vel;
    };
    this.spinV = turnTo(this.spin, this.spinV, sp, 6.6, PI); this.spin += this.spinV * dt;
    this.flipV = turnTo(this.flip, this.flipV, fl, 7.6, 2 * PI); this.flip += this.flipV * dt;
    const nf = Math.floor((Math.abs(this.flip) + .7) / (2 * PI)), ns = Math.floor((Math.abs(this.spin) + .5) / PI);
    if (nf) this.trick(this.flip > 0 ? '백플립' : '프론트플립', 600, nf);
    if (ns) this.trick(ns * 180 + '도 회전', 180, ns);
    const want = [i.t1 && !H.t1, i.t2 && !H.t2];
    want.forEach((on, k) => { this.pose[k] += ((on ? 1 : 0) - this.pose[k]) * Math.min(1, dt * 10); if (on && this.pose[k] > .7) { a['h' + k] = (a['h' + k] || 0) + dt; this.trick(k ? '슈퍼맨' : '노핸드', k ? 700 : 450, +(.5 + a['h' + k]).toFixed(1)); } });
    if (i.t3 && !H.t3 && !this.whipOn) { this.whipOn = true; this.whip = 0; }
    if (this.whipOn) { this.whip += dt / .5; if (this.whip >= 1) { a.nw = (a.nw || 0) + 1; this.trick('테일윕', 550, a.nw); this.whip = 0; this.whipOn = false; } }
    if (a.vert) {
      const k = clamp(a.t / a.T), e = k * k * (3 - 2 * k); this.yaw = a.yaw0 + a.turn * e; this.pitch = lerp(a.p0, -.95, e); this.roll *= 1 - dt * 5;
    } else {
      if (!this.c.park && this.c.len) { // 길을 너무 벗어나지 않게 살짝 도와준다
        const vh = Math.hypot(a.vx, a.vz), want = this.c.yawAt(this.z + vh * .3) - clamp(this.c.lat(this.x, this.z) * .035, -.3, .3), d = wrap(want - this.dir) * Math.min(1, dt * 1.5);
        this.dir += d; this.yaw += d; a.vx = Math.sin(this.dir) * vh; a.vz = Math.cos(this.dir) * vh;
      }
      const vh = Math.hypot(a.vx, a.vz); this.yaw += wrap(this.dir - this.yaw) * Math.min(1, dt * 5);
      this.pitch += (clamp(Math.atan2(this.vy, Math.max(vh, 4)), -.6, .6) - this.pitch) * Math.min(1, dt * 4); this.roll *= 1 - dt * 4;
    }
    if (this._b && !a.vert) { const k = 1 + dt * .35; if (Math.hypot(a.vx, a.vz) < this.p.top * 1.3) { a.vx *= k; a.vz *= k; } }
    this.x += a.vx * dt; this.z += a.vz * dt; this.y += this.vy * dt; a.top = Math.max(a.top, this.y);
    this.v = Math.hypot(a.vx, a.vz); if (a.vert) this.v = Math.abs(this.vy);
    if (this.c.park) this.fence();
    if (this.vy < 2) this.tryRail();
    if (this.mode !== 'air') return;
    const h = this.c.height(this.x, this.z);
    if (this.y <= h) {
      if (h - this.y > .9 && !a.vert && this.c.park) { this.crash('wall'); return; }
      this.land(h);
    }
  }
  settle() { this.spin = 0; this.flip = 0; this.spinV = this.flipV = 0; this.pose = [0, 0, 0]; this.whip = 0; this.whipOn = false; }
  land(h) {
    const a = this.air, fe = Math.abs(wrap(this.flip)), se = Math.abs(wrap(this.spin * 2) / 2);
    this.y = h;
    if (fe > 1.05 || se > 1.0 || Math.max(...this.pose) > .8 || (this.whipOn && this.whip > .25 && this.whip < .7)) { this.crash('land'); return; }
    if (a.vert) this.dir = this.yaw = a.exit;
    this.revert = wrap(this.spin); this.pitch += wrap(this.flip);
    const s = clamp(this.slopeAt(this.x, this.z, this.dir), -2.2, 2.2), th = Math.atan(s), vh = a.vert ? Math.max(0, Math.hypot(a.vx, a.vz)) : a.vx * Math.sin(this.dir) + a.vz * Math.cos(this.dir);
    const imp = Math.max(0, -(this.vy - vh * s) * Math.cos(th)); // 땅에 부딪히는 세기
    this.v = vh * Math.cos(th) + this.vy * Math.sin(th);
    this.v = a.vert ? Math.max(this.v, a.v0 * .9) : Math.max(this.v, vh * .86);
    this.slope = s; this.vyS = this.v * Math.sin(th); this.mode = 'ground'; this.comp = clamp(imp / 13); this.charge = 0;
    const list = Object.entries(a.tricks), perfect = list.length > 0 && fe < .22 && se < .22;
    if (a.t > .9) list.push(['체공 ' + a.t.toFixed(1) + '초', { pts: 100 * a.t, n: 1 }]);
    this.settle(); this.air = null;
    this.emit('land', { imp, perfect, t: a.t, tricks: list.length });
    if (list.length && (Object.keys(a.tricks).length || this.c.park)) this.addCombo(list, perfect);
  }
  addCombo(list, perfect) {
    const C = this.combo ||= { pts: 0, mul: 0, names: [], t: 0, seen: {} }; let add = 0;
    for (const [n, k] of list) { const base = n.startsWith('체공') ? '체공' : n, r = C.seen[base] || 0; C.seen[base] = r + 1; add += k.pts * k.n * .7 ** r; if (base !== '체공') { C.mul++; C.names.push(k.n > 1 && Number.isInteger(k.n) && !n.includes('도 회전') ? n + ' x' + k.n : n); } }
    C.mul = Math.max(1, C.mul); if (perfect) add *= 1.25;
    C.pts += Math.round(add); C.t = this.c.park ? 2.6 : 1.2;
    this.boost = Math.min(100, this.boost + 10 + add / 28);
    this.emit('combo', { names: list.map(l => l[0]), add: Math.round(add), perfect });
  }
  bank() { const C = this.combo; if (!C) return; const s = C.pts * C.mul; this.score += s; this.bestCombo = Math.max(this.bestCombo, s); this.emit('bank', { s, mul: C.mul }); this.combo = null; }

  tryRail() {
    for (const r of this.c.rails) {
      if (Math.abs(r.a[2] - this.z) > 30) continue;
      const dx = r.b[0] - r.a[0], dz = r.b[2] - r.a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = this.x - r.a[0], pz = this.z - r.a[2], u = px * ux + pz * uz;
      if (u < -.3 || u > L - 1 || Math.abs(px * uz - pz * ux) > 1.15) continue;
      const ry = lerp(r.a[1], r.b[1], u / L); if (this.y > ry + .35 || this.y < ry - .55) continue;
      const along = this.air.vx * ux + this.air.vz * uz; if (Math.abs(along) < 3 || Math.abs(along) < .6 * Math.hypot(this.air.vx, this.air.vz)) continue;
      if (Math.abs(wrap(this.flip)) > 1.1) { this.crash('land'); return; }
      const list = Object.entries(this.air.tricks); if (list.length) this.addCombo(list, false);
      this.settle(); this.rail = { r, u: Math.max(0, u), L, ux, uz, s: Math.sign(along), v: Math.max(Math.abs(along), 10), t: 0 }; this.mode = 'rail'; this.air = null; this.charge = 0; this.hopWas = false;
      this.dir = this.yaw = Math.atan2(ux * this.rail.s, uz * this.rail.s); this.emit('rail'); return;
    }
  }
  grind(i, dt) {
    const k = this.rail, r = k.r; k.t += dt; k.u += k.s * k.v * dt; this.v = k.v; this.boost = Math.min(100, this.boost + 16 * dt);
    const q = clamp(k.u / k.L); this.x = r.a[0] + k.ux * k.u; this.z = r.a[2] + k.uz * k.u; this.y = lerp(r.a[1], r.b[1], q);
    const sl = (r.b[1] - r.a[1]) / k.L * k.s; this.pitch = Math.atan(sl); this.roll = Math.sin(k.t * 9) * .07; this.revert = .5;
    if (i.hop) this.charge = Math.min(.4, this.charge + dt);
    const out = !i.hop && this.charge > 0;
    if (out || k.u < 0 || k.u > k.L) {
      this.mode = 'ground'; this.slope = sl; this.rail = null; const j = out ? 5 + this.charge * 6 : 2.2; this.charge = 0;
      this.addCombo([['그라인드', { pts: 380, n: +(k.t + .4).toFixed(1) }]], false); this.launch(i, this.v * sl + j); this.emit('hop');
    }
  }

  touch(i) {
    const c0 = this.c, n = c0.near(this.z); if (!n) return;
    for (const o of n.coins) if (!this.taken.has(o.i) && (o.x - this.x) ** 2 + (o.z - this.z) ** 2 < 3.2 && Math.abs(o.y - this.y - .9) < 1.9) { this.taken.add(o.i); this.coins++; this.boost = Math.min(100, this.boost + 1.5); this.emit('coin', { o }); }
    if (this.mode === 'ground' && this.t > this.padT) for (const o of n.pads) if ((o.x - this.x) ** 2 + (o.z - this.z) ** 2 < 4.5) { this.padT = this.t + 1; this.v = Math.min(this.v + 6, this.p.top * 1.4); this.turbo = 1.1; this.emit('pad'); }
    if (this.safe > 0 || this.mode === 'rail') return;
    for (const o of n.logs) {
      const dx = this.x - o.x, dz = this.z - o.z, s = Math.sin(o.yaw), c = Math.cos(o.yaw);
      if (Math.abs(dx * s + dz * c) < o.r + .25 && Math.abs(dx * c - dz * s) < o.half && this.y - c0.terrain(this.x, this.z) < o.r * .95) { if (this.v > 7) { this.crash('log'); return; } this.v = -3; this.x -= Math.sin(this.dir) * .4; this.z -= Math.cos(this.dir) * .4; this.emit('bump'); }
    }
    for (const l of [n.rocks, n.trees]) for (const o of l) {
      const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), R = (o.solid ? o.r * o.s : o.r * .85) + .3; if (d > R || this.y > o.y + (o.solid ? 5 : o.r * .9)) continue;
      const nx = dx / (d || 1), nz = dz / (d || 1), into = -(Math.sin(this.dir) * nx + Math.cos(this.dir) * nz);
      if (into > .62 && this.v > 9) { this.crash('hit'); return; }
      this.x = o.x + nx * R; this.z = o.z + nz * R; // 스치면 밀려나고 느려진다
      const sd = Math.sign(Math.cos(this.dir) * nx - Math.sin(this.dir) * nz) || 1; this.dir += sd * .12; this.yaw = this.dir;
      if (this.mode === 'ground') this.v *= into > .5 ? -.3 : .8; this.emit('bump');
    }
  }
  crash(why) {
    this.mode = 'crash'; this.crashT = 1.5; this.crashes++; this.combo = null; this.crashV = Math.min(this.v, 22); this.boost *= .6; this.drift = 0; this._b = false;
    this.y = Math.max(this.y, this.c.height(this.x, this.z)); this.emit('crash', { why });
  }
  respawn() {
    const c = this.c;
    if (c.park) { const x = clamp(this.x, -33, 33), z = clamp(this.z, -50, 50), b = c.rampAdd(x, z) > 0 || (Math.abs(x) < 11 && Math.abs(z) < 10); this.place(b ? 0 : x, b ? -44 : z, Math.atan2(-x, -z || 1), 5); if (b) this.yaw = this.dir = 0; }
    else {
      let z = clamp(this.z - 7, 2, c.len - 5);
      const bad = q => c.ramps.some(r => q > r.z - 5 && q < r.z + r.len + 1) || c.logs.some(o => o.z > q - 2 && o.z < q + 9) || c.rocks.some(o => Math.abs(c.lat(o.x, o.z)) < 1.9 && o.z > q - 3 && o.z < q + 11);
      for (let k = 0; k < 50 && bad(z) && z > 4; k++) z -= 2;
      const p = c.at(z); this.place(p.x, p.z, c.yawAt(z), 9);
    }
    this.safe = 1.6; this.emit('respawn');
  }
}
