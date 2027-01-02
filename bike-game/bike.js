// 자전거와 라이더 3D 모델. 팔다리는 손잡이와 페달 위치에 맞춰 매 프레임 계산한다.
import * as THREE from 'three';
import { clamp, lerp } from './course.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), PI = Math.PI;
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .65, ...o });
const CYL = new THREE.CylinderGeometry(1, 1, 1, 8), TAP = new THREE.CylinderGeometry(1, .78, 1, 7), BALL = new THREE.IcosahedronGeometry(1, 1), CUBE = new THREE.BoxGeometry(1, 1, 1);
const _d = new THREE.Vector3();
function span(m, a, b, r) { _d.subVectors(b, a); const l = _d.length() || .001; m.position.copy(a).addScaledVector(_d, .5); m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / l)); }
function mesh(g, m, p) { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; }
function tube(p, m, a, b, r) { const o = mesh(CYL, m, p); span(o, V(...a), V(...b), r); return o; }
function box(p, m, x, y, z, sx, sy, sz) { const o = mesh(CUBE, m, p); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; }

export const BIKES = [
  { id: 'town', name: '동네 자전거', price: 0, desc: '모든 시작은 여기서부터', s: { top: 1, acc: 2, turn: 3, jump: 1 }, tire: .03, wr: .34, basket: true },
  { id: 'mtb', name: '산길 늑대', price: 250, desc: '두툼한 바퀴로 커브를 꽉 잡아', s: { top: 3, acc: 3, turn: 6, jump: 3 }, tire: .06, wr: .35, susp: true },
  { id: 'bmx', name: '파크 프로', price: 600, desc: '작고 가벼워서 제일 높이 떠', s: { top: 3, acc: 6, turn: 5, jump: 8 }, tire: .048, wr: .28, low: true },
  { id: 'race', name: '카본 화살', price: 1200, desc: '곧은 길에서는 아무도 못 따라와', s: { top: 9, acc: 6, turn: 4, jump: 4 }, tire: .026, wr: .36, disc: true },
  { id: 'neon', name: '번개 네온', price: 2500, desc: '바퀴가 빛나는 전설의 자전거', s: { top: 9, acc: 9, turn: 8, jump: 8 }, tire: .045, wr: .35, glow: true, disc: true },
];
export const COLORS = [['빨강', '#e2362b'], ['노랑', '#ffc40c'], ['하늘', '#2aa7e0'], ['초록', '#2fa84f'], ['주황', '#ff7a1a'], ['보라', '#7b4bd6'], ['분홍', '#ff6fa8'], ['검정', '#22262b'], ['하양', '#f2f2ec']];
export const HELMETS = [['half', '기본 헬멧', 0], ['full', '풀페이스', 120], ['mohawk', '모히칸', 180], ['cat', '고양이 귀', 240], ['viking', '바이킹', 320], ['crown', '왕관', 500]];

export class Bike {
  constructor(look, ghost = false) {
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.tilt = new THREE.Group(); this.tilt.rotation.order = 'XZY'; this.inner = new THREE.Group();
    this.root.add(this.tilt); this.tilt.add(this.inner); this.piv = 0; this.crank = 0; this.wheelA = 0; this.stand = 0; this.crashT = 0;
    this.ghost = ghost; this.build(look);
  }
  build(look) {
    this.inner.clear(); this.look = look;
    const B = BIKES.find(b => b.id === look.bike) || BIKES[0], col = look.color, R = B.wr; this.R = R;
    const paint = mat(col, { roughness: .35, metalness: .15 }), dark = mat('#1d2023'), steel = mat('#b9c0c6', { metalness: .6, roughness: .35 }), tyre = mat('#17181a', { roughness: .95 });
    const neon = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 3 });
    const b = this.bikeG = new THREE.Group(); this.inner.add(b);
    const sy = B.low ? .66 : .84, hy = B.low ? .74 : .8; this.seatY = sy; this.barY = B.low ? 1.0 : B.id === 'race' ? .9 : 1.0;
    const rz = -.52, fz = .55, BB = [0, .32, -.06], HT = [0, hy, .34], HB = [0, hy - .16, .4], ST = [0, sy - .07, -.24];
    const t = B.id === 'mtb' || B.glow ? .034 : .026;
    tube(b, paint, BB, HB, t * 1.25); tube(b, paint, ST, HT, t); tube(b, paint, BB, ST, t); tube(b, paint, HT, HB, t * 1.3);
    for (const s of [-1, 1]) { tube(b, paint, [s * .06, R, rz], [s * .02, BB[1], BB[2]], .014); tube(b, paint, [s * .06, R, rz], [s * .02, ST[1] - .04, ST[2]], .013); }
    tube(b, steel, ST, [0, sy, -.27], .017);
    const seat = box(b, dark, 0, sy + .02, -.27, .13, .05, .27); seat.rotation.x = -.05;
    if (B.id === 'mtb') { tube(b, mat('#ffb400'), [0, .5, -.02], [0, .62, -.2], .03); }
    const wheel = (front) => {
      const g = new THREE.Group(), to = mesh(new THREE.TorusGeometry(R - B.tire, B.tire, 6, 22), tyre, g); to.rotation.y = PI / 2;
      const ri = mesh(new THREE.TorusGeometry(R - B.tire * 2.1, .014, 5, 22), B.glow ? neon : steel, g); ri.rotation.y = PI / 2;
      if (B.disc && !front || B.glow) { const d = mesh(new THREE.CylinderGeometry(R * .74, R * .74, .02, 16), B.glow ? mat('#15171c') : paint, g); d.rotation.z = PI / 2; if (B.glow) for (let k = 0; k < 3; k++) { const q = box(g, neon, 0, 0, 0, .03, R * 1.3, .02); q.rotation.x = k * PI / 3; } }
      else for (let k = 0; k < 6; k++) { const q = box(g, steel, 0, 0, 0, .006, (R - B.tire) * 2, .006); q.rotation.x = k * PI / 6; }
      const h = mesh(CYL, steel, g); h.scale.set(.03, .11, .03); h.rotation.z = PI / 2; return g;
    };
    this.rw = wheel(false); this.rw.position.set(0, R, rz); b.add(this.rw);
    const f = this.fork = new THREE.Group(); f.position.set(0, 0, .42); b.add(f);
    this.fw = wheel(true); this.fw.position.set(0, R, fz - .42); f.add(this.fw);
    for (const s of [-1, 1]) { tube(f, B.susp ? mat('#ffb400') : paint, [s * .065, R, fz - .42], [s * .065, hy - .17, -.02], B.susp ? .027 : .016); }
    box(f, dark, 0, hy - .16, -.02, .17, .035, .06);
    tube(f, steel, [0, hy - .02, -.07], [0, this.barY - .03, -.06], .02);
    tube(f, dark, [-.34, this.barY, -.09], [.34, this.barY, -.09], .014);
    for (const s of [-1, 1]) tube(f, paint, [s * .25, this.barY, -.09], [s * .36, this.barY, -.09], .022);
    box(f, mat('#ffd21f'), 0, this.barY - .09, 0, .17, .14, .015); // 번호판
    if (B.basket) { box(f, mat('#a87844'), 0, this.barY - .13, .14, .3, .2, .2); tube(b, mat('#d8d8d8'), [-.0, .62, -.72], [0, .62, -.3], .012); box(b, mat('#c23a2c'), 0, .6, -.74, .07, .06, .03); }
    if (B.glow) { tube(b, neon, [0, .36, 0], [0, hy - .2, .37], .014); tube(b, neon, [0, sy - .1, -.2], [0, hy - .03, .3], .012); }
    const ck = this.ck = new THREE.Group(); ck.position.set(...BB); b.add(ck);
    const ring = mesh(new THREE.TorusGeometry(.085, .012, 5, 14), steel, ck); ring.rotation.y = PI / 2; ring.position.x = .05;
    box(ck, steel, .085, .085, 0, .02, .19, .03); box(ck, steel, -.085, -.085, 0, .02, .19, .03);
    this.ped = [box(b, dark, 0, 0, 0, .11, .025, .09), box(b, dark, 0, 0, 0, .11, .025, .09)];
    this.BB = V(...BB);

    // 라이더
    const r = this.rider = new THREE.Group(); this.inner.add(r);
    const shirt = mat(look.shirt || '#f4f1e6'), pants = mat('#2c3e57'), skin = mat('#e9b48c'), shoe = mat(col), glove = mat('#20242a');
    this.L = {}; const limb = (n, m, g = TAP) => (this.L[n] = mesh(g, m, r));
    limb('torso', shirt, TAP); limb('hips', pants, BALL);
    for (const s of ['l', 'r']) { limb('th' + s, pants); limb('sh' + s, pants); limb('kn' + s, pants, BALL); limb('ua' + s, shirt); limb('fa' + s, skin); limb('el' + s, shirt, BALL); limb('hd' + s, glove, BALL); limb('ft' + s, shoe, CUBE); }
    const h = this.head = new THREE.Group(); r.add(h);
    mesh(BALL, skin, h).scale.set(.115, .135, .125);
    const hm = mat(col, { roughness: .3 }), kind = look.helmet;
    const shell = mesh(new THREE.SphereGeometry(.16, 9, 6, 0, PI * 2, 0, PI * .56), hm, h); shell.position.y = .025; shell.scale.z = 1.14; shell.rotation.x = -.12;
    box(h, mat('#15191d', { roughness: .1, metalness: .4 }), 0, .015, .115, .19, .065, .045);
    if (kind !== 'crown') { const vis = box(h, dark, 0, .09, .2, .2, .015, .12); vis.rotation.x = -.2; }
    if (kind === 'full') { box(h, hm, 0, -.085, .12, .17, .06, .1); box(h, hm, .11, -.06, .05, .03, .1, .16); box(h, hm, -.11, -.06, .05, .03, .1, .16); }
    if (kind === 'mohawk') for (let k = 0; k < 6; k++) { const q = box(h, mat('#ff3d7f'), 0, .2 - Math.abs(k - 2) * .018, .13 - k * .058, .03, .13, .05); q.rotation.x = .25 - k * .2; }
    const cone = (m, x, y, z, rr, hh, rz2) => { const q = mesh(new THREE.ConeGeometry(rr, hh, 5), m, h); q.position.set(x, y, z); q.rotation.z = rz2; return q; };
    if (kind === 'cat') for (const s of [-1, 1]) { cone(hm, s * .085, .2, .02, .055, .12, -s * .25); cone(mat('#ffb3c7'), s * .083, .195, .04, .032, .08, -s * .25); }
    if (kind === 'viking') for (const s of [-1, 1]) { cone(mat('#f3ead2'), s * .2, .12, 0, .04, .14, -s * 1.1); cone(mat('#f3ead2'), s * .25, .2, 0, .028, .12, -s * .15); }
    if (kind === 'crown') { const g = mat('#ffcf33', { metalness: .7, roughness: .25, emissive: '#5a3c00' }); const q = mesh(new THREE.CylinderGeometry(.14, .125, .07, 8), g, h); q.position.y = .17; for (let k = 0; k < 8; k++) cone(g, Math.cos(k * PI / 4) * .125, .24, Math.sin(k * PI / 4) * .125, .03, .09, 0); }
    if (this.ghost) { const gm = new THREE.MeshBasicMaterial({ color: '#8ff3ff', transparent: true, opacity: .3, depthWrite: false }); this.inner.traverse(o => { if (o.isMesh) { o.material = gm; o.castShadow = false; } }); }
  }
  // s: 시뮬레이션 상태 모양의 값들
  pose(s, dt, t) {
    const air = s.mode === 'air', crash = s.mode === 'crash';
    this.piv += ((air ? .8 : 0) - this.piv) * Math.min(1, dt * 12);
    this.tilt.position.y = this.piv; this.inner.position.y = -this.piv;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.y = s.yaw + (s.spin || 0) + (s.revert || 0);
    this.tilt.rotation.x = -(s.pitch + (s.flip || 0)); this.tilt.rotation.z = s.roll;
    this.wheelA += s.v / this.R * dt; this.rw.rotation.x = this.fw.rotation.x = this.wheelA;
    this.fork.rotation.y = clamp(-(s.st || 0) * .35 + (s.slip ? -s.slip * .7 : 0), -.6, .6) * (air ? .2 : 1);
    if (s.pedal) this.crank += dt * clamp(s.v * .55, 4, 11);
    else if (air || s.v > 3) this.crank += (Math.round(this.crank / PI) * PI - this.crank) * Math.min(1, dt * 8);
    const c = this.crank; this.ck.rotation.x = c + PI / 2;
    const wantStand = air || s.boosting || s.mode === 'rail' || s.v > 15 ? 1 : 0; this.stand += (wantStand - this.stand) * Math.min(1, dt * 7);
    const [nh, su] = s.pose || [0, 0], wh = s.whip || 0, we = wh ? wh * wh * (3 - 2 * wh) : 0;
    // 테일윕: 몸은 그대로 두고 자전거만 핸들 축으로 한 바퀴
    const a = we * PI * 2; this.bikeG.rotation.y = a; this.bikeG.position.set(-Math.sin(a) * .36, 0, .36 - Math.cos(a) * .36);
    const comp = s.comp || 0, st = this.stand, bob = s.pedal ? Math.sin(c * 2) * .018 * (1 + st) : 0;
    const hip = V((s.roll || 0) * -.1, lerp(this.seatY + .11, this.seatY + .27, st) - comp * .2 + bob - (s.hopC || 0) * .35, lerp(-.27, -.34, st));
    hip.lerp(V(0, 1.38, -.72), su); hip.y += Math.sin(Math.min(1, wh) * PI) * .2;
    const neck = V(hip.x * .5, hip.y + lerp(.44, .33, st) - comp * .05, hip.z + lerp(.3, .44, st)); neck.lerp(V(0, 1.5, -.18), su); neck.lerp(V(0, hip.y + .54, hip.z + .12), nh);
    const L = this.L;
    if (crash) { this.crashT += dt; } else { this.crashT = 0; }
    const k = this.crashT, r = this.rider;
    if (crash) { // 데굴데굴
      const q = Math.min(k, 1.1), fv = (s.crashV || 10) * .28; r.position.set(0, Math.max(-.55, 2.6 * q - 5.2 * q * q) + (k > .8 ? Math.max(0, .25 - (k - .95) ** 2 * 11) : 0), fv * (1 - Math.exp(-k * 2.6))); r.rotation.x = Math.min(k, 1.05) * 8.1; r.rotation.z = Math.sin(k * 5) * .4;
      this.inner.position.y = -this.piv; this.bikeG.rotation.z = Math.min(1.35, k * 5); this.bikeG.position.y = Math.max(0, Math.sin(Math.min(k * 3.2, PI)) * .5) + .06; this.bikeG.rotation.y = k * 3 * Math.exp(-k);
    } else { r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); this.bikeG.rotation.z = 0; }
    span(L.torso, hip, neck.clone().add(V(0, .03, .01)), .125); L.torso.scale.x = .165; L.hips.position.copy(hip); L.hips.scale.set(.15, .12, .14);
    this.head.position.copy(neck).add(V(0, .165, .07)); this.head.rotation.x = -.05 + su * -.3; this.head.rotation.y = -(s.st || 0) * .25;
    const sf = Math.sin(this.fork.rotation.y), cf = Math.cos(this.fork.rotation.y);
    for (const [n, sd, ph] of [['l', 1, 0], ['r', -1, PI]]) {
      const px = this.BB.x + sd * .15, py = this.BB.y + Math.cos(c + ph + PI / 2) * .17, pz = this.BB.z + Math.sin(c + ph + PI / 2) * .17;
      this.ped[sd > 0 ? 0 : 1].position.set(px, py, pz);
      const foot = V(px, py + .05, pz); foot.lerp(V(sd * .13, 1.42, -1.52), su); if (wh) foot.lerp(V(sd * .14, .72 + Math.sin(wh * PI) * .15, -.05), Math.sin(wh * PI));
      const gx = sd * .31, hand = V(gx * cf - .09 * sf, this.barY + .025, .42 - gx * sf - .09 * cf); hand.lerp(V(sd * .78, 1.95, -.05), nh);
      if (crash) { foot.add(V(sd * .2, Math.sin(k * 17 + ph) * .2 + .25, Math.cos(k * 13 + ph) * .25)); hand.set(sd * .6, 1.3 + Math.sin(k * 15 + ph) * .35, .2 + Math.cos(k * 12) * .3); }
      const hj = V(hip.x + sd * .085, hip.y - .02, hip.z + .02), sj = V(neck.x + sd * .17, neck.y - .01, neck.z);
      const knee = ik(hj, foot, .43, .43, V(sd * .25, .3, 1)), elb = ik(sj, hand, .29, .28, V(sd * .9, -.15, -.5));
      span(L['th' + n], knee, hj, .075); span(L['sh' + n], foot, knee, .056); L['kn' + n].position.copy(knee); L['kn' + n].scale.setScalar(.062);
      span(L['ua' + n], elb, sj, .05); span(L['fa' + n], hand, elb, .04); L['el' + n].position.copy(elb); L['el' + n].scale.setScalar(.044);
      L['hd' + n].position.copy(hand); L['hd' + n].scale.setScalar(.05); L['ft' + n].position.copy(foot).add(V(0, -.01, .05)); L['ft' + n].scale.set(.085, .07, .23); L['ft' + n].rotation.x = su * 1.2;
    }
  }
}
function ik(a, c, l1, l2, pole) {
  const d = c.clone().sub(a); let L = d.length(); const mx = l1 + l2 - .004; if (L > mx) { c.copy(a).addScaledVector(d, mx / L); L = mx; } L = Math.max(L, .05);
  d.normalize(); const q = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - q * q));
  const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return a.clone().addScaledVector(d, q).addScaledVector(p, h);
}
