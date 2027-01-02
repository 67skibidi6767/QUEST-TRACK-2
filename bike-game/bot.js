// 자동 주행: 첫 화면의 시범 주행과 코스 시험에 쓴다.
import { clamp, wrap } from './course.js';
export const noInput = () => ({ steer: 0, gas: false, brake: false, hop: false, boost: false, up: false, down: false, t1: false, t2: false, t3: false });
export class Bot {
  constructor(sim, tricks = true) { this.s = sim; this.tr = tricks; this.w = 0; this.n = 0; }
  input() {
    const s = this.s, c = s.c, i = noInput(); i.gas = true; this.n++;
    let tx, tz;
    if (c.park) {
      const W = [[0, 62], [15, 0], [15, -62], [-20, 0], [-44, 10], [15, -5], [15, 62], [-15, 0], [-15, -62], [20, 0], [44, -10]];
      const p = W[this.w % W.length]; tx = p[0]; tz = p[1];
      if (Math.hypot(tx - s.x, tz - s.z) < 9 || this.n > 900) { this.w++; this.n = 0; }
      if (s.v < 4 && s.mode === 'ground') i.boost = true;
    } else {
      const la = 7 + s.v * .5, z = s.z + la; let best = -1e9, bd = 0;
      for (let d = -4.4; d <= 4.41; d += .8) {
        let q = -Math.abs(d - (this.d || 0)) * .5 - Math.abs(d) * .15;
        for (const k of ['rocks', 'logs', 'ramps']) for (const o of c[k]) {
          const a = o.z - s.z; if (a < -1 || a > 42) continue;
          const g = Math.abs(c.lat(o.x, o.z) - d);
          if (k === 'rocks' && g < o.r + 1.2) q -= 20; if (k === 'logs' && g < o.half + .7) q -= 9; if (k === 'ramps') q += g < o.w / 2 - .9 ? 8 : g < o.w / 2 + .8 ? -14 : 0;
        }
        if (q > best) { best = q; bd = d; }
      }
      this.d = bd; const p = c.at(z, bd); tx = p.x; tz = p.z;
      for (const o of c.logs) { const a = o.z - s.z; if (a > s.v * .2 && a < s.v * .5 && Math.abs(c.lat(s.x, s.z) - c.lat(o.x, o.z)) < o.half + .5) i.hop = true; }
      i.boost = s.boost > 60 || (this.wasB && s.boost > 8); this.wasB = i.boost;
    }
    const e = wrap(Math.atan2(tx - s.x, tz - s.z) - s.yaw);
    if (s.mode === 'ground') i.steer = clamp(-e * 2.6, -1, 1);
    else if (s.mode === 'air' && this.tr) {
      const a = s.air, big = s.vy > 6 || a.go; if (a.t > .06 && big) { a.go = true; if (Math.abs(s.flip) < 4.6 && a.t < .9) i.down = true; else if (c.park && Math.abs(s.spin) < 1) i.steer = 0; }
    }
    return i;
  }
}
