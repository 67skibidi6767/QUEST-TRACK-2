// 소리: 파일 없이 전부 코드로 만든다
let A, master, sfx, mus, wind, windF, grind, grindG, buf, next = 0, beat = 0, song = null, last = 0;
export const vol = { sound: true, music: true };
export function start() {
  if (A) { A.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; A = new AC();
  master = A.createDynamicsCompressor(); master.connect(A.destination); sfx = A.createGain(); sfx.connect(master); mus = A.createGain(); mus.connect(master); apply();
  buf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f) => { const s = A.createBufferSource(), q = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.loop = true; q.type = type; q.frequency.value = f; g.gain.value = 0; s.connect(q).connect(g).connect(sfx); s.start(); return [g, q]; };
  [wind, windF] = loop('bandpass', 500);[grindG, grind] = loop('bandpass', 2400);
  setInterval(seq, 60);
}
export function apply() { if (!A) return; sfx.gain.value = vol.sound ? .9 : 0; mus.gain.value = vol.music ? .3 : 0; }
export function hush(on) { if (A) on ? A.suspend() : A.resume(); }
function tone(f, d, { type = 'sine', g = .2, to, t = 0, out = sfx } = {}) { if (!A) return; const o = A.createOscillator(), e = A.createGain(), n = A.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d); e.gain.setValueAtTime(g, n); e.gain.exponentialRampToValueAtTime(.0008, n + d); o.connect(e).connect(out); o.start(n); o.stop(n + d + .02); }
function hiss(d, f, g, { type = 'bandpass', to, t = 0, out = sfx } = {}) { if (!A) return; const s = A.createBufferSource(), q = A.createBiquadFilter(), e = A.createGain(), n = A.currentTime + t; s.buffer = buf; q.type = type; q.frequency.setValueAtTime(f, n); if (to) q.frequency.exponentialRampToValueAtTime(to, n + d); e.gain.setValueAtTime(g, n); e.gain.exponentialRampToValueAtTime(.0008, n + d); s.connect(q).connect(e).connect(out); s.start(n, Math.random()); s.stop(n + d); }
let cs = 0, ct = 0;
export const play = {
  coin() { const n = performance.now(); cs = n - ct < 700 ? Math.min(cs + 1, 9) : 0; ct = n; const f = 880 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][cs] / 12); tone(f, .1, { type: 'square', g: .05 }); tone(f * 1.5, .22, { type: 'square', g: .045, t: .06 }); },
  hop() { tone(190, .16, { to: 420, g: .13, type: 'triangle' }); hiss(.1, 1400, .08); }, land(i) { tone(95, .22, { to: 38, g: Math.min(.6, .14 + i * .03) }); hiss(.16, 500, Math.min(.5, .1 + i * .025), { type: 'lowpass' }); },
  crash() { hiss(.5, 1500, .6, { to: 200, type: 'lowpass' }); tone(140, .4, { to: 35, g: .5 }); for (let i = 0; i < 5; i++) tone(700 + Math.random() * 1600, .12, { type: 'square', g: .05, t: .08 + i * .11 }); },
  bump() { tone(130, .12, { to: 60, g: .3 }); hiss(.08, 900, .2); }, turbo() { hiss(.7, 500, .35, { to: 3200 }); tone(160, .5, { to: 640, type: 'sawtooth', g: .07 }); },
  trick(n) { [0, 4, 7, 12].slice(0, Math.min(4, 1 + n)).forEach((s, i) => tone(523 * 2 ** (s / 12), .2, { type: 'triangle', g: .13, t: i * .06 })); }, bank() { [0, 7, 12].forEach((s, i) => tone(659 * 2 ** (s / 12), .3, { type: 'triangle', g: .12, t: i * .07 })); },
  gate() { tone(660, .12, { type: 'square', g: .06 }); tone(990, .25, { type: 'square', g: .06, t: .1 }); }, count(go) { tone(go ? 880 : 440, go ? .6 : .18, { type: 'square', g: .1 }); },
  click() { tone(520, .05, { type: 'square', g: .05 }); }, buy() { [0, 4, 7, 12, 16].forEach((s, i) => tone(587 * 2 ** (s / 12), .22, { type: 'square', g: .05, t: i * .05 })); }, win() { [0, 0, 0, 5, 9, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), i === 5 ? .9 : .2, { type: 'square', g: .08, t: [0, .13, .26, .39, .55, .72][i] })); hiss(1.6, 1800, .12, { t: .3 }); },
};
export function ride(v, mode, slip, off, pedal) { // 매 프레임: 바람, 바닥 소리
  if (!A) return; const n = A.currentTime; wind.gain.setTargetAtTime(Math.min(.34, (v / 34) ** 2 * .34), n, .1); windF.frequency.setTargetAtTime(300 + v * 32, n, .1);
  const g = mode === 'rail' ? .22 : mode === 'ground' ? Math.min(.22, Math.abs(slip) * .35 + (off ? .08 : .018) * Math.min(1, v / 10)) : 0; grindG.gain.setTargetAtTime(g, n, .04); grind.frequency.setTargetAtTime(mode === 'rail' ? 3300 : Math.abs(slip) > .15 ? 1100 : 520, n, .05);
  if (!pedal && v > 3 && mode !== 'crash' && n - last > Math.max(.035, .5 / v)) { last = n; hiss(.012, 4200, .05); } // 페달을 멈추면 나는 차르르 소리
}
export function music(id) { song = id; }
const SONG = { menu: [96, [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-2, 2, 5]], 57], forest: [126, [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], 57], snow: [132, [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], 60], desert: [138, [[0, 3, 7], [0, 3, 7], [1, 5, 8], [-2, 1, 5]], 52], park: [112, [[0, 3, 7], [5, 8, 12], [-4, 0, 3], [7, 11, 14]], 55] };
function seq() {
  if (!A || !song || A.state !== 'running') return; const [bpm, ch, root] = SONG[song], s = 60 / bpm / 4; if (next < A.currentTime) next = A.currentTime + .05;
  while (next < A.currentTime + .18) {
    const i = beat % 16, c = ch[Math.floor(beat / 16) % 4], t = next - A.currentTime, hz = n => 440 * 2 ** ((root + n - 69) / 12), sec = Math.floor(beat / 64) % 4, o = { t, out: mus };
    if (i % 4 === 0 && (song !== 'park' || i === 0 || i === 8) || song === 'park' && i === 10) tone(125, .2, { ...o, to: 42, g: .85 }); if (i % 8 === 4) { hiss(.15, 1900, .42, o); tone(190, .09, { ...o, g: .25 }); } if (i % 2 === 0) hiss(i % 4 === 2 ? .07 : .03, 8000, .17, { ...o, type: 'highpass' });
    if ([0, 3, 6, 8, 11, 14].includes(i)) tone(hz(c[0] - 12), s * 2, { ...o, type: 'sawtooth', g: .2 }); if (i === 0) for (const n of c) tone(hz(n), s * 15, { ...o, type: 'triangle', g: .14 });
    if (sec > 0) { const pat = sec % 2 ? [0, 1, 2, 1] : [2, 0, 1, 2]; if (i % 2 === 0 || sec === 3 && i % 4 === 3) tone(hz(c[pat[(i >> 1) % 4]] + 12 + (i > 11 ? 12 : 0)), s * 1.7, { ...o, type: 'square', g: .055 }); }
    next += s; beat++;
  }
}
