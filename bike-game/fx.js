// 효과: 입자, 부스터 빛줄기, 화면 번짐과 속도 흐림
import * as THREE from 'three';

export class Particles {
  constructor(n = 700) {
    this.n = n; this.i = 0; this.P = Array.from({ length: n }, () => ({ l: 0 }));
    const g = this.g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['col', 4], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 900 } }, vertexShader: 'attribute vec4 col; attribute float size; varying vec4 c; uniform float px; void main(){ c=col; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=size*px/max(.5,-v.z); }', fragmentShader: 'varying vec4 c; void main(){ float r=length(gl_PointCoord-.5); if(r>.5||c.a<.01) discard; gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.08,r)); }' }));
    this.m.frustumCulled = false; this.c = new THREE.Color();
  }
  emit(x, y, z, n, o) {
    for (let k = 0; k < n; k++) { const p = this.P[this.i = (this.i + 1) % this.n], s = o.spread ?? 1, r = () => Math.random() - .5; this.c.set(Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : o.color); const b = o.bright || 1;
      Object.assign(p, { x: x + r() * (o.area ?? .3), y: y + r() * (o.area ?? .3) * .5, z: z + r() * (o.area ?? .3), vx: (o.vx || 0) + r() * s * 2, vy: (o.vy || 0) + Math.random() * (o.up ?? 1), vz: (o.vz || 0) + r() * s * 2, g: o.g ?? 4, l: 1, d: 1 / ((o.life ?? .7) * (.6 + Math.random() * .7)), s: (o.size ?? .3) * (.6 + Math.random() * .8), gr: o.grow ?? 0, a: o.alpha ?? .7, r: this.c.r * b, gg: this.c.g * b, b: this.c.b * b }); }
  }
  update(dt) {
    const A = this.g.attributes, p = A.position.array, c = A.col.array, s = A.size.array;
    this.P.forEach((q, i) => { if (q.l > 0) { q.l -= dt * q.d; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.s += q.gr * dt; p[i * 3] = q.x; p[i * 3 + 1] = q.y; p[i * 3 + 2] = q.z; c[i * 4] = q.r; c[i * 4 + 1] = q.gg; c[i * 4 + 2] = q.b; c[i * 4 + 3] = Math.max(0, q.l) * q.a; s[i] = q.s; } else c[i * 4 + 3] = 0; });
    for (const k in A) A[k].needsUpdate = true; this.m.material.uniforms.px.value = innerHeight;
  }
}
export class Trail { // 부스터를 쓸 때 뒤에 남는 빛줄기
  constructor(color, n = 20) {
    this.n = n; this.h = []; const g = this.g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n * 2), 1)); for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'attribute float a; varying float v; void main(){ v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; uniform vec3 c; void main(){ gl_FragColor=vec4(c*1.1+.1,v*v*.42); }' })); this.m.frustumCulled = false;
  }
  update(x, y, z, yaw, on) {
    this.h.unshift({ x, y, z, s: Math.cos(yaw), c: -Math.sin(yaw), on: on ? 1 : 0 }); if (this.h.length > this.n) this.h.pop();
    const p = this.g.attributes.position.array, a = this.g.attributes.a.array;
    for (let i = 0; i < this.n; i++) { const q = this.h[Math.min(i, this.h.length - 1)], w = .075 * (1 - i / this.n); p.set([q.x - q.s * w, q.y, q.z - q.c * w, q.x + q.s * w, q.y + .03, q.z + q.c * w], i * 6); a[i * 2] = a[i * 2 + 1] = q.on * (1 - i / this.n); }
    this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true;
  }
  reset() { this.h = []; }
}
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post { // 장면 -> 밝은 곳만 작게 줄여 번지게 -> 한 번에 합치기 (가볍게 직접 만듦)
  constructor(r) {
    this.r = r; const T = { type: THREE.HalfFloatType, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); this.mips = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, T));
    const M = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec2 px;' + fs, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, ...u }, depthTest: false, depthWrite: false, ...o });
    const four = k => `vec3 c=(texture2D(t,u+px*vec2(-${k},-${k})).rgb+texture2D(t,u+px*vec2(${k},-${k})).rgb+texture2D(t,u+px*vec2(-${k},${k})).rgb+texture2D(t,u+px*vec2(${k},${k})).rgb)*.25;`;
    this.bright = M(`void main(){ ${four('1.')} c=min(c,vec3(12.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.95,1.7,l),1.); }`, {}, { toneMapped: false });
    this.down = M(`void main(){ ${four('1.')} gl_FragColor=vec4(c,1.); }`, {}, { toneMapped: false }); this.up = M(`void main(){ ${four('.75')} gl_FragColor=vec4(c*.8,1.); }`, {}, { toneMapped: false, blending: THREE.AdditiveBlending, transparent: true });
    this.fin = M(`uniform sampler2D b; uniform float blur; void main(){ vec2 d=u-vec2(.5,.52); float r=dot(d,d),k=blur*smoothstep(.03,.4,r); vec3 c=texture2D(t,u).rgb;
      if(k>.0015){ float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5); c=vec3(0.); for(int i=0;i<7;i++) c+=texture2D(t,u-d*k*(float(i)+j)/7.).rgb; c/=7.; }
      c+=texture2D(b,u).rgb*.3; float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.1); c*=1.-.3*smoothstep(.12,.62,r); gl_FragColor=vec4(max(c,0.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, { b: { value: null }, blur: { value: 0 } });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fin); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  size(w, h, pr) { w = Math.round(w * pr); h = Math.round(h * pr); this.main.setSize(w, h); this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))); }
  pass(m, from, to) { this.q.material = m; m.uniforms.t.value = from.texture; m.uniforms.px.value.set(1 / from.width, 1 / from.height); this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  render(scene, cam, blur) {
    const r = this.r, m = this.mips; r.setRenderTarget(this.main); r.render(scene, cam); const au = r.shadowMap.autoUpdate, ac = r.autoClear; r.shadowMap.autoUpdate = false; r.autoClear = false;
    this.pass(this.bright, this.main, m[0]); for (let i = 1; i < 4; i++) this.pass(this.down, m[i - 1], m[i]); for (let i = 3; i > 0; i--) this.pass(this.up, m[i], m[i - 1]);
    this.fin.uniforms.b.value = m[0].texture; this.fin.uniforms.blur.value = blur; this.pass(this.fin, this.main, null); r.shadowMap.autoUpdate = au; r.autoClear = ac;
  }
  dispose() { this.main.dispose(); this.mips.forEach(m => m.dispose()); }
}
