// 코스를 3D 풍경으로 만든다: 땅, 나무, 하늘, 빛, 날씨.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, noise, rng, PIPE, BOX } from './course.js';
const C = c => new THREE.Color(c), PI = Math.PI;
const THEME = {
  forest: { top: '#34509c', mid: '#e88f78', hor: '#ffc98f', fog: '#eeb48c', sun: '#ffbe7d', si: 3.1, hemi: ['#a9b4ee', '#7d6345', 1.25], dir: [.75, .42, .62], ground: ['#7b9440', '#5d7f38', '#a3a047'], rock: '#8a7460', track: ['#c4976a', '#a97a50'], mt: '#8d6f96', fd: .0042 },
  snow: { top: '#1f6bc9', mid: '#86bdf0', hor: '#dcefff', fog: '#cfe4f7', sun: '#fff1d6', si: 2.7, hemi: ['#bcd9ff', '#a9b7cf', 1.3], dir: [-.7, .6, .5], ground: ['#f2f7fd', '#dfeaf7', '#ffffff'], rock: '#76808e', track: ['#bfd2e6', '#a9c1da'], mt: '#8fb0d6', fd: .004 },
  desert: { top: '#2f7fc4', mid: '#9ecbe0', hor: '#ffe2b4', fog: '#f6cf9f', sun: '#ffe6b8', si: 3.2, hemi: ['#cfe0f2', '#b0683c', 1.15], dir: [.7, .68, -.25], ground: ['#d88a50', '#c8743f', '#e6a265'], rock: '#b24f2c', track: ['#eec58c', '#deac70'], mt: '#c9764f', fd: .0036 },
  park: { top: '#2c2f7c', mid: '#c9688c', hor: '#ffae7c', fog: '#d98a86', sun: '#ffc08a', si: 2.9, hemi: ['#a7a5f2', '#64586e', 1.35], dir: [.6, .5, .6], ground: ['#5d8a52', '#4d7a48', '#6c9a58'], rock: '#888', track: ['#c8c3bd', '#b9b4b0'], mt: '#7a5a8c', fd: .0032 },
};
function theme(id, w) {
  const t = structuredClone(THEME[id]), mix = (c, d, k) => '#' + C(c).lerp(C(d), k).getHexString();
  const all = (d, k) => { for (const q of ['top', 'mid', 'hor', 'fog', 'mt']) t[q] = mix(t[q], d, k); };
  if (w === 'rain') { all('#6f8090', .72); t.si *= .42; t.sun = '#c9d6e4'; t.hemi[2] *= 1.1; t.fd *= 1.9; }
  if (w === 'snow') { all('#c3cfdd', .75); t.si *= .55; t.fd *= 3; }
  if (w === 'sand') { all('#d99a5b', .7); t.si *= .7; t.fd *= 3; }
  if (w === 'night') { Object.assign(t, { top: '#050a20', mid: '#14224e', hor: '#31457e', fog: '#1d2b55', mt: '#16234a', sun: '#9db9ff', si: .95, night: true }); t.hemi = ['#4a62b0', '#1a1f33', .85]; }
  return t;
}
const paint = (g, c, c2, y0 = 0, y1 = 1) => { // 꼭짓점에 색을 칠한다
  g = g.index ? g.toNonIndexed() : g; const a = C(c), b = C(c2 || c), p = g.attributes.position, col = new Float32Array(p.count * 3), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { q.copy(a).lerp(b, c2 ? clamp((p.getY(i) - y0) / (y1 - y0)) : 0); col.set([q.r, q.g, q.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
};
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const cyl = (a, b, h, n = 6) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d), bx = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const jit = (g, k, s) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + noise(p.getX(i) * 9 + s, p.getY(i) * 9 + p.getZ(i) * 7) * k; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } return g; };

function treeKinds(id) {
  if (id === 'forest') {
    const pine = (a, b) => mergeGeometries([paint(at(cyl(.16, .26, 1.6), 0, .5, 0), '#5d3f2a'), paint(at(cone(1.7, 2.6), 0, 2.2, 0), a, b, .9, 3.5), paint(at(cone(1.35, 2.3), 0, 3.6, 0, 0, .5), a, b, 2.3, 5), paint(at(cone(.95, 2.1), 0, 5, 0, 0, 1), a, b, 4, 6)]);
    const leaf = (a, b) => mergeGeometries([paint(at(cyl(.17, .28, 2.6), 0, 1, 0), '#6b4a31'), paint(at(jit(ico(1.55, 1), .16, 1), 0, 3.5, 0), a, b, 2.2, 4.8), paint(at(jit(ico(1.05, 1), .16, 4), .9, 2.7, .4), a, b, 1.9, 3.8), paint(at(jit(ico(.95, 1), .16, 7), -.85, 2.9, -.3), a, b, 2, 3.9)]);
    return [pine('#27512f', '#4c8040'), pine('#1f4a3a', '#3b7350'), leaf('#a3501f', '#f0a034'), leaf('#6b7d24', '#c9bb3e')];
  }
  if (id === 'snow') {
    const p = (w) => mergeGeometries([paint(at(cyl(.15, .24, 1.6), 0, .5, 0), '#4f3b2f'), ...[[1.7, 2.5, 2.1], [1.35, 2.2, 3.5], [.95, 2.1, 4.9]].flatMap(([r, h, y], i) => [paint(at(cone(r, h), 0, y, 0, 0, i * .5), '#24505a', '#3c7272', y - 1, y + 1), paint(at(cone(r * w, h * w), 0, y + h * (1 - w) / 2 + .09, 0, 0, i * .5), '#eef6ff')])]);
    return [p(.72), p(.58), p(.8), mergeGeometries([paint(at(jit(ico(1.2, 1), .2, 3), 0, .5, 0), '#7c8797', '#ffffff', .6, 1)])];
  }
  const g1 = '#3f7a45', g2 = '#6aa356';
  return [
    mergeGeometries([paint(at(cyl(.3, .34, 3.6, 7), 0, 1.7, 0), g1, g2, 0, 3.5), paint(at(ico(.3), 0, 3.5, 0), g2), paint(at(cyl(.2, .2, 1, 6), .6, 1.9, 0, 0, 0, PI / 2), g1), paint(at(cyl(.19, .2, 1.3, 6), 1.05, 2.4, 0), g1, g2, 1.8, 3), paint(at(cyl(.18, .18, .8, 6), -.5, 1.4, 0, 0, 0, PI / 2), g1), paint(at(cyl(.17, .18, 1, 6), -.85, 1.8, 0), g1, g2, 1.4, 2.3)]),
    mergeGeometries([paint(at(jit(cyl(.9, 1.5, 3.2, 7), .12, 2), 0, 1.3, 0), '#9a4427', '#cf7040', 0, 3), paint(at(jit(cyl(1.15, .95, 1, 7), .1, 5), .1, 3.2, 0), '#d98350')]),
    mergeGeometries([paint(at(jit(ico(1.3, 1), .25, 8), 0, .4, 0), '#a24a2b', '#d27c49', -.5, 1.4)]),
    mergeGeometries([0, 1, 2, 3, 4, 5].map(k => paint(at(cone(.1, 1.3, 4), Math.cos(k) * .25, .45, Math.sin(k) * .25, Math.sin(k) * .5, 0, -Math.cos(k) * .5), '#8f8a3f', '#c9b65a', 0, 1)))];
}
function sign(draw, w = 512, h = 128) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export class World {
  constructor(course, weather, low) {
    this.c = course; this.w = weather; this.low = low; this.time = 0;
    const s = this.scene = new THREE.Scene(), t = this.t = theme(course.id, weather);
    s.fog = new THREE.FogExp2(t.fog, t.fd); s.background = C(t.fog);
    this.std = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92 });
    this.hemi = new THREE.HemisphereLight(t.hemi[0], t.hemi[1], t.hemi[2] * 1.5); s.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(t.sun, t.si); this.sd = new THREE.Vector3(...t.dir).normalize();
    sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); const k = sun.shadow.camera; k.left = k.bottom = -34; k.right = k.top = 34; k.near = 1; k.far = 190; sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; s.add(sun, sun.target);
    this.spot = new THREE.SpotLight('#fff0c8', t.night ? 260 : 0, 75, .55, .6, 1.5); this.spot.visible = !!t.night; s.add(this.spot, this.spot.target);
    this.sky(); this.far(); course.park ? this.park() : this.trail(); this.common(); this.weather();
  }
  add(g, m = this.std, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; this.scene.add(o); return o; }
  inst(g, m, list, cast = true) { // list: [x,y,z,rotY,scale,color?]
    if (!list.length) return null; const o = new THREE.InstancedMesh(g, m, list.length), q = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((e, i) => { q.position.set(e[0], e[1], e[2]); q.rotation.set(0, e[3], 0); q.scale.setScalar(e[4]); q.updateMatrix(); o.setMatrixAt(i, q.matrix); if (e[5] !== undefined) o.setColorAt(i, c.set(e[5])); });
    o.castShadow = cast; o.receiveShadow = true; this.scene.add(o); return o;
  }
  sky() {
    const t = this.t;
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { top: { value: C(t.top) }, mid: { value: C(t.mid) }, hor: { value: C(t.hor) }, low: { value: C(t.fog) }, sun: { value: this.sd }, sc: { value: C(t.sun) }, n: { value: t.night ? 1 : 0 }, g: { value: this.w === 'clear' ? 1 : t.night ? .35 : .15 } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,low,sun,sc; uniform float n,g;
        float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
        void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(low,hor,smoothstep(-.06,.05,y)); c=mix(c,mid,smoothstep(.03,.26,y)); c=mix(c,top,smoothstep(.16,.72,y));
        float a=max(0.,dot(v,sun)); c+=sc*(pow(a,7.)*.28+pow(a,60.)*.45)*g; c+=sc*smoothstep(.9986,.9992,a)*(n>.5?2.6:7.)*step(.14,g+.0)*smoothstep(.1,.3,g);
        if(n>.5){ vec3 q=floor(v*170.); float s=h(q); c+=vec3(.9,.95,1.)*step(.9974,s)*smoothstep(.05,.4,y)*(.5+s*.6)*1.4; }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    const o = this.skyM = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; this.scene.add(o);
  }
  far() { // 멀리 있는 산과 구름은 카메라를 따라다닌다
    const t = this.t, R = rng(this.c.seed + 3), g = this.farG = new THREE.Group(), L = [], base = C(t.fog);
    const ring = (n, r, h, k) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + R() * .1, hh = h * (.5 + R()), w = hh * (1 + R() * .5), c = base.clone().lerp(C(t.mt), k), q = this.c.id === 'desert' ? cyl(w * .5, w * .8, hh, 6) : cone(w, hh, 5 + Math.floor(R() * 3)), top = this.c.id === 'snow' ? c.clone().lerp(C('#fff'), t.night ? .2 : .55) : c; L.push(paint(at(q, Math.cos(a) * r, hh / 2 - 45, Math.sin(a) * r, 0, R() * 3, 0), '#' + base.getHexString(), '#' + top.getHexString(), -25, hh * .75 - 45)); } };
    ring(26, 560, 190, .35); ring(30, 430, 120, .62);
    const m = new THREE.Mesh(mergeGeometries(L), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.frustumCulled = false; m.renderOrder = -8; m.material.depthWrite = false; m.material.depthTest = false; g.add(m);
    if (this.c.park) this.city(g, R);
    const cl = [], white = C(t.night ? '#26345f' : this.w === 'clear' ? '#fff4ea' : '#aab4bf').lerp(C(t.hor), .25);
    for (let i = 0; i < 16; i++) { const a = R() * PI * 2, r = 330 + R() * 120, y = 110 + R() * 110, s = 10 + R() * 14; for (let j = 0; j < 4; j++) cl.push(paint(at(jit(ico(s * (.6 + R() * .5), 1), .12, j), Math.cos(a) * r + (j - 1.5) * s * .95 * -Math.sin(a), y + R() * s * .35, Math.sin(a) * r + (j - 1.5) * s * .95 * Math.cos(a)), '#' + white.clone().lerp(C(t.mid), .45).getHexString(), '#' + white.getHexString(), y - s * .6, y + s * .5)); }
    const cm = this.clouds = new THREE.Mesh(mergeGeometries(cl), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: .85 })); cm.frustumCulled = false; cm.renderOrder = -7; g.add(cm); this.scene.add(g);
  }
  city(g, R) {
    const tex = sign((x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) for (let j = 0; j < 32; j++) if (R() < (this.t.night ? .5 : .28)) { x.fillStyle = R() < .7 ? '#ffd58a' : '#a8d8ff'; x.fillRect(i * 16 + 4, j * 16 + 4, 8, 9); } }, 256, 512); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const col = C(this.t.fog).lerp(C(this.t.night ? '#0b1230' : '#3d3566'), .72), L = [];
    for (let i = 0; i < 64; i++) { const a = i / 64 * PI * 2, r = 190 + R() * 110, h = 28 + R() ** 2 * 95, w = 14 + R() * 14, b = bx(w, h, w), uv = b.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 26, uv.getY(k) * h / 52); L.push(at(b, Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r, 0, R(), 0)); }
    const m = new THREE.Mesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ color: col, emissive: '#fff', emissiveMap: tex, emissiveIntensity: this.t.night ? 1.1 : .75, roughness: 1, fog: false })); g.add(m);
  }

  trail() {
    const c = this.c, t = this.t, hw = c.hw, off = [0, .7, 1.6, 2.8, 4.4, 6.6, 9.5, 13.5, 19, 27, 38, 54, 78, 115, 170], cols = [];
    for (let i = off.length - 1; i >= 0; i--) cols.push(-hw - off[i]); const n = 10; for (let i = 1; i < n; i++) cols.push(-hw + 2 * hw * i / n); for (const o of off) cols.push(hw + o);
    const G = t.ground.map(C), T = t.track.map(C), rock = C(t.rock), q = new THREE.Color(), step = this.low ? 3 : 2;
    const W = cols.length, color = (x, z, d, slope) => {
      const a = Math.abs(d), nn = noise(x / 9, z / 9), edge = hw + noise(x / 2.5, z / 2.5) * .7;
      if (a < edge) { q.copy(T[0]).lerp(T[1], clamp(.5 + noise(x / 3, z / 5) * .7)); const r = Math.min(Math.abs(a - 1.5)); if (r < .75) q.multiplyScalar(.93); }
      else { q.copy(G[0]).lerp(nn > 0 ? G[1] : G[2], Math.abs(nn) * 1.1); q.lerp(rock, smooth(.75, 1.15, slope)); q.multiplyScalar(.95 + noise(x * 1.7, z * 1.7) * .08); if (a < edge + 1.2) q.lerp(T[1], .35); }
      return q;
    };
    for (let z0 = -70; z0 < c.len + 270; z0 += 120) {
      const rows = 120 / step, pos = [], P = [], colr = [];
      for (let i = 0; i <= rows; i++) { const z = z0 + i * step, k = Math.cos(c.yawAt(z)), cx = c.cx(z); for (const d of cols) { const x = cx + d / k; P.push([x, c.terrain(x, z), z, d]); } }
      const tri = (a, b, d) => { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; color((a[0] + b[0] + d[0]) / 3, (a[2] + b[2] + d[2]) / 3, (a[3] + b[3] + d[3]) / 3, Math.hypot(nx, nz) / (Math.abs(ny) + 1e-6)); for (const v of [a, b, d]) { pos.push(v[0], v[1], v[2]); colr.push(q.r, q.g, q.b); } };
      for (let i = 0; i < rows; i++) for (let j = 0; j < W - 1; j++) { const a = P[i * W + j], b = P[i * W + j + 1], d = P[(i + 1) * W + j], e = P[(i + 1) * W + j + 1]; if ((i + j) & 1) { tri(a, d, b); tri(b, d, e); } else { tri(a, d, e); tri(a, e, b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals(); this.add(g);
    }
    const kinds = treeKinds(c.id), ch = new Map();
    for (const o of c.trees) { const des = c.id === 'desert', k = des ? (o.k < .3 ? 0 : o.k < .42 ? 1 : o.k < .66 ? 2 : 3) : c.id === 'snow' ? (o.k < .38 ? 0 : o.k < .68 ? 1 : o.k < .9 ? 2 : 3) : (o.k < .42 ? 0 : o.k < .72 ? 1 : o.k < .88 ? 2 : 3), id = k + '_' + Math.floor(o.z / 110); if (!ch.has(id)) ch.set(id, []); ch.get(id).push([o.x, o.y - .15, o.z, o.rot, o.s, new THREE.Color().setScalar(.85 + o.tint * .3)]); }
    for (const [id, l] of ch) this.inst(kinds[+id[0]], this.std, l);
    // 풀, 꽃, 조약돌
    const R = rng(c.seed + 9), snow = c.id === 'snow', tuft = snow ? paint(ico(.3), '#fff') : mergeGeometries([0, 1, 2, 3].map(k => paint(at(cone(.05, .5, 3), Math.cos(k * 1.7) * .1, .2, Math.sin(k * 1.7) * .1, Math.sin(k * 1.7) * .35, 0, -Math.cos(k * 1.7) * .35), c.id === 'desert' ? '#a8853f' : '#55752e', c.id === 'desert' ? '#e2c069' : '#b0bb52', 0, .45))), peb = paint(jit(ico(.22), .3, 2), t.rock), flo = mergeGeometries([paint(at(cyl(.015, .015, .35, 3), 0, .17, 0), '#4d6d2c'), paint(at(ico(.09), 0, .38, 0), '#fff')]);
    for (let z = -40; z < c.len + 60; z += 100) { const a = [], b = [], f = []; for (let i = 0; i < (this.low ? 110 : 260); i++) { const zz = z + R() * 100, d = (R() < .5 ? -1 : 1) * (hw + .3 + R() ** 2 * 16), p = c.at(zz, d), e = [p.x, c.terrain(p.x, zz), zz, R() * 6, .6 + R() * .9]; const k = R(); if (k < .74) a.push(e); else if (k < .88 || c.id !== 'forest') b.push(e); else f.push([...e, ['#ffe14d', '#ff8fb0', '#ffffff', '#c79bff'][Math.floor(R() * 4)]]); } this.inst(tuft, this.std, a, false); this.inst(peb, this.std, b, false); this.inst(flo, this.std, f, false); }
    const bits = paint(jit(ico(.13), .3, 5).scale(1.3, .45, 1), snow ? '#dbe8f5' : '#' + C(t.track[1]).multiplyScalar(.72).getHexString(), '#' + C(t.track[0]).lerp(C('#fff'), .25).getHexString(), -.05, .07); // 길 위의 잔돌: 속도감을 살려 준다
    for (let z = 0; z < c.len; z += 100) { const a = []; for (let i = 0; i < (this.low ? 120 : 280); i++) { const zz = z + R() * 100, p = c.at(zz, (R() * 2 - 1) * hw); a.push([p.x, c.terrain(p.x, zz) + .01, zz, R() * 6, .35 + R() * 1.1]); } this.inst(bits, this.std, a, false); }
    // 장애물
    const rk = jit(ico(1, 1), .2, 3), rg = paint(rk, t.rock, snow ? '#ffffff' : '#' + C(t.rock).lerp(C('#fff'), .25).getHexString(), .2, .9); this.inst(rg, this.std, c.rocks.map(o => [o.x, o.y + o.r * .2, o.z, o.rot, o.r]));
    for (const o of c.logs) { const g = mergeGeometries([paint(at(cyl(o.r, o.r, o.half * 2, 9), 0, 0, 0, 0, 0, PI / 2), '#6e4a2e', '#96683f', -.3, .4), ...[-1, 1].map(s => paint(at(cyl(o.r * .82, o.r * .82, .03, 9), s * (o.half + .01), 0, 0, 0, 0, PI / 2), '#e3ba82'))]), m = this.add(g); const s = Math.sin(o.yaw), k = Math.cos(o.yaw), l = c.terrain(o.x + k * o.half, o.z - s * o.half), r = c.terrain(o.x - k * o.half, o.z + s * o.half); m.position.set(o.x, (l + r) / 2 + o.r * .55, o.z); m.rotation.order = 'YXZ'; m.rotation.y = o.yaw; m.rotation.z = Math.atan2(l - r, o.half * 2); }
    // 길 표시 막대와 커브 화살표
    const pole = [], tip = [], arrows = [];
    for (let z = -12; z < c.len; z += 13) for (const s of [-1, 1]) { const p = c.at(z, s * (hw + .9)), y = c.terrain(p.x, z); pole.push([p.x, y + .45, z, 0, 1]); tip.push([p.x, y + .95, z, 0, 1]); }
    this.inst(paint(cyl(.045, .05, 1, 5), '#f4f1e6'), this.std, pole); this.inst(paint(cyl(.065, .065, .24, 5), '#ff4a2e'), this.std, tip, false);
    const arr = sign((x, w, h) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h); x.fillStyle = '#16201b'; for (let i = 0; i < 2; i++) { const a = 40 + i * 110; x.beginPath(); x.moveTo(a, 20); x.lineTo(a + 50, 20); x.lineTo(a + 105, 64); x.lineTo(a + 50, 108); x.lineTo(a, 108); x.lineTo(a + 55, 64); x.fill(); } }, 256, 128), am = new THREE.MeshStandardMaterial({ map: arr, side: THREE.DoubleSide, roughness: .6 }), pm = paint(at(bx(.1, 1.7, .1), 0, .6, .06), '#5a4a3a');
    for (let z = 90, last = 0; z < c.len - 40; z += 5) { const b = c.bend(z) / 2; if (Math.abs(b) < .0115 || z - last < 13) continue; last = z; const s = -Math.sign(b), p = c.at(z, s * (hw + 2.3)), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), am); m.position.set(p.x, c.terrain(p.x, z) + 1.7, z); m.rotation.y = c.yawAt(z) + PI - s * .3; m.scale.x = b > 0 ? -1 : 1; m.castShadow = true; this.scene.add(m); const q = this.add(pm); q.position.copy(m.position); q.position.y -= 1.3; }
    // 출발, 중간, 도착 문
    this.arch(c.at(3), c.yawAt(3), '출발', '#16201b', '#ffd21f'); this.arch(c.at(c.len), c.yawAt(c.len), '도착', '#ffd21f', '#16201b', true);
    c.gates.forEach((g, i) => this.arch(g, g.yaw, (i + 1) + ' / 5', '#f4f1e6', '#e2362b'));
    const crowd = []; for (const [a, b] of [[-14, 14], [c.len - 40, c.len + 26]]) for (let z = a; z < b; z += .95) for (const s of [-1, 1]) for (let r = 0; r < 2; r++) if (R() < .72) { const p = c.at(z + R() * .5, s * (hw + 2 + r * 1.1 + R() * .4)); crowd.push([p.x, c.terrain(p.x, p.z), p.z, -s * PI / 2 + c.yawAt(z), .9 + R() * .25]); }
    for (const r of c.ramps) if (r.h > 3) for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, p = c.at(r.z + 8 + i * 1.3, s * (hw + 2 + R() * 1.4)); crowd.push([p.x, c.terrain(p.x, p.z), p.z, -s * PI / 2, .9 + R() * .25]); }
    this.people(crowd, R);
  }
  people(list, R) {
    const body = mergeGeometries([paint(at(cyl(.2, .24, .75, 6), 0, .95, 0), '#ffffff'), paint(at(ico(.16, 1), 0, 1.5, 0), '#f0c09a'), paint(at(bx(.3, .6, .2), 0, .3, 0), '#39445a'), paint(at(bx(.08, .5, .08), .27, 1.45, 0, 0, 0, -.3), '#ffffff'), paint(at(bx(.08, .5, .08), -.27, 1.45, 0, 0, 0, .3), '#ffffff')]), cs = ['#e2362b', '#ffc40c', '#2aa7e0', '#2fa84f', '#ff7a1a', '#f4f1e6', '#7b4bd6'];
    this.crowd = list; this.crowdM = this.inst(body, this.std, list.map(p => [...p, cs[Math.floor(R() * cs.length)]]), false); if (this.crowdM) this.crowdM.frustumCulled = false;
  }
  arch(p, yaw, text, bg, fg, check) {
    const c = this.c, W = c.hw + 1.2, g = new THREE.Group(); g.position.set(p.x, c.terrain(p.x, p.z), p.z); g.rotation.y = yaw; this.scene.add(g);
    const post = paint(bx(.5, 6.4, .5), bg); for (const s of [-1, 1]) { const m = new THREE.Mesh(post, this.std); m.position.set(s * W, 2.4, 0); m.castShadow = true; g.add(m); }
    const tx = sign((x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); if (check) for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) if ((i + j) & 1) { x.fillStyle = fg; x.fillRect(i * 16, j * 16, 16, 16); x.fillRect(i * 16, h - 32 + j * 16, 16, 16); } x.fillStyle = fg; x.font = `${h * .56}px "Black Han Sans", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h * .53); }, 1024, 128);
    const side = new THREE.MeshStandardMaterial({ color: bg, roughness: .7 }), face = new THREE.MeshStandardMaterial({ map: tx, roughness: .7, emissive: '#fff', emissiveMap: tx, emissiveIntensity: this.t.night ? .6 : .1 });
    const b = new THREE.Mesh(bx(W * 2 + .6, 1.5, .5), [side, side, side, side, face, face]); b.position.y = 5.6; b.castShadow = true; g.add(b);
  }

  park() {
    const c = this.c, t = this.t, P = PIPE, mx = P.X + P.T + P.deck, mz = P.Z + P.T + P.deck;
    const axis = (F, M, extra) => { const s = new Set([0, ...extra]); for (let v = 1.5; v < F; v += 1.5) s.add(v); for (let k = 0; k <= 9; k++) s.add(F + P.T * k / 9); s.add(F + P.T + .02); s.add(M); const a = [...s].sort((x, y) => x - y); return [...a.slice(1).reverse().map(v => -v), ...a]; };
    const X = axis(P.X, mx, [BOX.ax, BOX.ax + BOX.L, 22, 23.5, 28.5, 30]), Z = axis(P.Z, mz, [BOX.az, BOX.az + BOX.L]), pos = [], col = [], q = new THREE.Color();
    const H = (x, z) => c.terrain(x, z), T = t.track.map(C), cA = C('#1f9aa8'), cB = C('#f2643c'), deck = C('#8a6a4f'), yel = C('#ffcb2e');
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
      const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1], mxx = (x0 + x1) / 2, mzz = (z0 + z1) / 2, ax = Math.abs(mxx), az = Math.abs(mzz), h = H(mxx, mzz);
      if (ax > P.X + P.T || az > P.Z + P.T) q.copy(deck).multiplyScalar(Math.floor(mxx + mzz) & 1 ? .95 : 1); else if (ax > P.X || az > P.Z) q.copy(cA).lerp(cB, smooth(.3, 3.3, h)); else if (ax < BOX.ax + BOX.L && az < BOX.az + BOX.L) q.copy(h > BOX.H - .05 ? yel : cB); else if (ax > 22 && ax < 30 && az < 18) q.copy(yel).lerp(cB, h / .75 * .5); else q.copy(T[0]).lerp(T[1], (Math.floor(x0 / 6) + Math.floor(z0 / 6)) & 1 ? .9 : .1).multiplyScalar(.97 + noise(mxx, mzz) * .05);
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) { pos.push(x, H(x, z), z); col.push(q.r, q.g, q.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); this.add(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: this.w === 'rain' ? .25 : .8 }));
    const steel = new THREE.MeshStandardMaterial({ color: '#e6ebee', metalness: .5, roughness: .3 }), lx = P.X + P.T, lz = P.Z + P.T;
    for (const s of [-1, 1]) { this.add(at(cyl(.07, .07, lz * 2, 8), s * lx, P.H + .02, 0, PI / 2), steel); this.add(at(cyl(.07, .07, lx * 2, 8), 0, P.H + .02, s * lz, 0, 0, PI / 2), steel); }
    // 바깥: 받침, 잔디, 난간, 조명탑, 관중석
    const outer = []; for (const s of [-1, 1]) outer.push(paint(at(bx(.4, P.H + 1.5, mz * 2 + .8), s * (mx + .2), P.H / 2 + .45, 0), '#2b3340', '#3d4a5c', 0, 5), paint(at(bx(mx * 2 + .8, P.H + 1.5, .4), 0, P.H / 2 + .45, s * (mz + .2)), '#2b3340', '#3d4a5c', 0, 5));
    this.add(mergeGeometries(outer)); const gr = new THREE.PlaneGeometry(900, 900, 40, 40); gr.rotateX(-PI / 2); this.add(at(paint(gr, t.ground[0]), 0, -.6, 0), this.std, false);
    const words = [['내리꽂아!', '#ffd21f', '#16201b'], ['BMX 파크', '#e2362b', '#fff8e0'], ['한 바퀴 더!', '#1f9aa8', '#fff8e0'], ['날아올라', '#16201b', '#ffd21f']];
    words.forEach(([w, bg, fg], i) => { const tx = sign((x, W, h) => { x.fillStyle = bg; x.fillRect(0, 0, W, h); x.fillStyle = fg; x.font = `${h * .66}px "Black Han Sans", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(w, W / 2, h * .54); }, 1024, 200), a = i * PI / 2, r = i % 2 ? mx : mz, m = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.9), new THREE.MeshStandardMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: t.night ? .5 : .12, side: THREE.DoubleSide })); m.position.set(Math.sin(a) * (r + .3), P.H + 3.6, Math.cos(a) * (r + .3)); m.rotation.y = a + PI; m.castShadow = true; this.scene.add(m); });
    const lampM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff2cc', emissiveIntensity: t.night ? 6 : 1.6 });
    for (const sx of [-1, 1]) for (const z of [-40, 40]) { this.add(paint(at(cyl(.22, .34, 19, 6), sx * (mx + 2.5), 9, z), '#3a4250')); const l = this.add(at(bx(.5, 2, 3.4), sx * (mx + 2.1), 18.3, z, 0, 0, -sx * .35), lampM, false); if (t.night) { const p = new THREE.SpotLight('#ffe9c4', 1500, 130, .85, .7, 1.45); p.position.copy(l.position); p.position.set(sx * mx, 18, z); p.target.position.set(-sx * 4, 0, z * .3); this.scene.add(p, p.target); } }
    const R = rng(4), crowd = []; const st = [];
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) { st.push(paint(at(bx(1.5, .5, 64), s * (mx + 1.6 + r * 1.5), P.H + .6 + r * .9, 0), '#56617a', '#7f8ba6', 4, 8)); for (let z = -31; z < 31; z += 1) if (R() < .68) crowd.push([s * (mx + 1.6 + r * 1.5), P.H + .85 + r * .9, z + R() * .3, -s * PI / 2, .95 + R() * .2]); }
    this.add(mergeGeometries(st)); this.people(crowd, R);
    const palm = mergeGeometries([paint(at(cyl(.2, .34, 9, 6), 0, 4.5, 0), '#7a5a40'), ...[0, 1, 2, 3, 4, 5, 6].map(k => paint(at(at(cone(.55, 4, 4).scale(1, 1, .25), 0, 1.9, 0), 0, 9, 0, 1.75, k * .9), '#2f7a4a'))]); const pl = []; for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; pl.push([Math.cos(a) * (72 + R() * 12), -.5, Math.sin(a) * (88 + R() * 12), R() * 6, .9 + R() * .5]); } this.inst(palm, this.std, pl);
  }

  common() {
    const c = this.c, planks = ['#c98f56', '#b97d46', '#d8a067'].map(C), L = [];
    for (const r of c.ramps) { // 나무 점프대
      const pos = [], col = [], n = 10, q = new THREE.Color(), pt = (u, v, top) => { const x = r.x + r.s * u + r.c * v, z = r.z + r.c * u - r.s * v, b = c.terrain(x, z); return [x, top ? b + r.h * (u / r.len) ** 1.7 + .03 : b - .3, z]; }, quad = (a, b, d, e, cc) => { for (const p of [a, b, d, a, d, e]) { pos.push(...p); col.push(cc.r, cc.g, cc.b); } }, w = r.w / 2;
      for (let i = 0; i < n; i++) { const u = r.len * i / n, v = r.len * (i + 1) / n; q.copy(i === n - 1 ? C('#e2362b') : planks[i % 3]); quad(pt(u, -w, 1), pt(v, -w, 1), pt(v, w, 1), pt(u, w, 1), q); const s = C('#7c5433'); quad(pt(u, w, 1), pt(v, w, 1), pt(v, w, 0), pt(u, w, 0), s); quad(pt(v, -w, 1), pt(u, -w, 1), pt(u, -w, 0), pt(v, -w, 0), s); }
      quad(pt(r.len, -w, 0), pt(r.len, w, 0), pt(r.len, w, 1), pt(r.len, -w, 1), C('#5c3d25'));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); L.push(g);
    }
    if (L.length) { const m = this.add(mergeGeometries(L), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85, side: THREE.DoubleSide })); }
    for (const r of c.rails) { // 레일
      const a = new THREE.Vector3(...r.a), b = new THREE.Vector3(...r.b), d = b.clone().sub(a), l = d.length(), m = this.add(cyl(c.park ? .07 : .17, c.park ? .07 : .17, l, 8), new THREE.MeshStandardMaterial(c.park ? { color: '#ffd21f', metalness: .4, roughness: .3 } : { color: '#8f6238', flatShading: true }));
      m.position.copy(a).addScaledVector(d, .5); m.position.y -= c.park ? .07 : .17; m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      for (let i = 0; i <= 3; i++) { const p = a.clone().lerp(b, .04 + i * .306), y = c.height(p.x, p.z), h = p.y - y; this.add(paint(at(cyl(.06, .07, h, 5), p.x, y + h / 2 - .08, p.z), c.park ? '#39424f' : '#6b4628')); }
    }
    this.coinM = new THREE.InstancedMesh(at(cyl(.36, .36, .09, 10), 0, 0, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#ffc928', emissive: '#ffae00', emissiveIntensity: this.t.night ? 1.3 : .85, metalness: .3, roughness: .25, flatShading: true }), Math.max(1, c.coins.length)); this.coinM.frustumCulled = false; this.scene.add(this.coinM);
    const pt = sign((x, w, h) => { x.fillStyle = '#16201b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd21f'; for (let i = 0; i < 3; i++) { const y = 14 + i * 82; x.beginPath(); x.moveTo(128, y); x.lineTo(236, y + 56); x.lineTo(236, y + 88); x.lineTo(128, y + 34); x.lineTo(20, y + 88); x.lineTo(20, y + 56); x.fill(); } }, 256, 256);
    const pm = this.padM = new THREE.MeshStandardMaterial({ map: pt, emissive: '#fff', emissiveMap: pt, emissiveIntensity: .7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    for (const p of c.pads) { const g = new THREE.PlaneGeometry(2.6, 3.4, 4, 5); g.rotateX(-PI / 2); g.rotateY(p.yaw + PI); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) + p.x, z = a.getZ(i) + p.z; a.setXYZ(i, x, c.height(x, z) + .07, z); } g.computeVertexNormals(); this.add(g, pm, false); }
  }
  weather() {
    const w = this.w; if (w === 'clear') return; const night = w === 'night', rain = w === 'rain', n = (night ? 90 : this.low ? 900 : 2200), R = rng(1), pos = [], k = [], B = 36;
    for (let i = 0; i < n; i++) { const p = [R() * B, R() * B, R() * B], s = R(); for (let j = 0; j < (rain ? 2 : 1); j++) { pos.push(...p); k.push(j, s); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 2));
    const u = this.wu = { off: { value: new THREE.Vector3() }, cam: { value: new THREE.Vector3() }, px: { value: 1 } }, vel = rain ? '0.02,-.9,0.02' : '0.,0.,0.';
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec2 k; uniform vec3 off,cam; uniform float px; varying float a; void main(){ vec3 p=mod(position+off-cam,${B}.)-${B / 2}.+cam; p+=k.x*vec3(${vel}); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float d=-v.z; a=smoothstep(18.,9.,d)*smoothstep(.4,2.,d); gl_PointSize=px*(${night ? '30.' : w === 'sand' ? '34.' : '52.'}+40.*k.y)/max(d,1.); }`,
      fragmentShader: rain ? 'varying float a; void main(){ gl_FragColor=vec4(.78,.87,1.,a*.38); }' : `varying float a; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(${night ? '2.2,2.4,.7' : w === 'sand' ? '.93,.66,.38' : '1.,1.,1.'},a*${w === 'sand' ? '.5' : '.85'}*smoothstep(.5,.25,r)); }` });
    const o = rain ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; this.scene.add(o);
    this.wv = rain ? [1, -30, 1] : w === 'snow' ? [7, -5, -5] : w === 'sand' ? [20, -1.5, 3] : [.5, .25, .4];
  }
  update(dt, focus, cam, yaw, taken) {
    const t = this.time += dt; this.skyM.position.copy(cam.position); this.farG.position.set(cam.position.x, this.c.park ? 0 : cam.position.y - 12, cam.position.z); this.clouds.rotation.y = t * .002;
    const s = 68 / this.sun.shadow.mapSize.x, fx = Math.round((focus.x + Math.sin(yaw) * 14) / s) * s, fz = Math.round((focus.z + Math.cos(yaw) * 14) / s) * s;
    this.sun.target.position.set(fx, focus.y, fz); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sd, 95);
    if (this.t.night) { const S = Math.sin(yaw), K = Math.cos(yaw); this.spot.position.set(focus.x + S * .9, focus.y + 1.15, focus.z + K * .9); this.spot.target.position.set(focus.x + S * 15, focus.y - 1.2 - 15 * this.c.slope * .6, focus.z + K * 15); }
    const q = this._q ||= new THREE.Object3D(); q.rotation.order = 'YXZ';
    this.c.coins.forEach((o, i) => { const on = !taken?.has(i); q.position.set(o.x, o.y + Math.sin(t * 2.5 + i) * .08, o.z); q.rotation.set(0, t * 3 + i * .4, 0); q.scale.setScalar(on ? 1 : 0); q.updateMatrix(); this.coinM.setMatrixAt(i, q.matrix); }); this.coinM.instanceMatrix.needsUpdate = true;
    if (this.crowdM) { let ch = false; this.crowd.forEach((p, i) => { if (Math.abs(p[2] - focus.z) > 90) return; ch = true; q.position.set(p[0], p[1] + Math.abs(Math.sin(t * (4 + i % 3) + i * 1.7)) * .28, p[2]); q.rotation.set(0, p[3], 0); q.scale.setScalar(p[4]); q.updateMatrix(); this.crowdM.setMatrixAt(i, q.matrix); }); if (ch) this.crowdM.instanceMatrix.needsUpdate = true; }
    this.padM.emissiveIntensity = .6 + Math.sin(t * 8) * .3;
    if (this.wu) { this.wu.off.value.x += this.wv[0] * dt; this.wu.off.value.y += this.wv[1] * dt; this.wu.off.value.z += this.wv[2] * dt; this.wu.cam.value.copy(cam.position); this.wu.px.value = innerHeight / 900; }
  }
  dispose() { this.scene.traverse(o => { o.geometry?.dispose(); if (o.material) for (const m of [].concat(o.material)) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } o.dispose?.(); }); }
}
