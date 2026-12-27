// 소리: 파일 없이 그 자리에서 만든다
let AC = null, mute = localStorage.getItem('duck-mute') === '1', song = null;
function wake() { if (!AC) { try { AC = new AudioContext(); setInterval(tune, 60); } catch { return; } } if (AC.state === 'suspended') AC.resume(); }
function tone(f0, f1, d, type = 'square', v = 0.06, at = 0) {
  if (!AC || mute) return;
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
}
function noise(d, v = 0.08, f = 1200) {
  if (!AC || mute) return;
  const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(AC.destination); s.start();
}
const SFX = {
  honk: () => { tone(392, 392, 0.14, 'sawtooth', 0.1); tone(392, 392, 0.2, 'sawtooth', 0.1, 0.18); }, report: () => [880, 660, 880, 660].forEach((f, i) => tone(f, f, 0.15, 'square', 0.07, i * 0.16)),
  jump: () => tone(280, 620, 0.13), flap: () => noise(0.06, 0.05, 700), land: () => noise(0.05, 0.05, 400), corn: () => { tone(880, 880, 0.05); tone(1320, 1320, 0.09, 'square', 0.05, 0.05); },
  key: () => [660, 830, 990, 1320].forEach((f, i) => tone(f, f, 0.12, 'square', 0.06, i * 0.07)), quack: () => { tone(520, 260, 0.13, 'sawtooth', 0.12); tone(480, 210, 0.16, 'sawtooth', 0.12, 0.13); },
  stomp: () => { tone(420, 90, 0.12); noise(0.08, 0.1); }, hurt: () => { tone(500, 110, 0.3, 'sawtooth', 0.09); }, boing: () => tone(160, 760, 0.25, 'triangle', 0.16), hide: () => noise(0.18, 0.1, 2500),
  bark: () => { tone(300, 150, 0.08, 'sawtooth', 0.1); tone(320, 150, 0.09, 'sawtooth', 0.1, 0.13); }, spot: () => { tone(700, 700, 0.06); tone(1050, 1050, 0.14, 'square', 0.06, 0.07); },
  check: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.13, i * 0.09)), locked: () => tone(140, 120, 0.12), gate: () => { noise(0.4, 0.15, 500); tone(120, 60, 0.4, 'triangle', 0.2); },
  horn: () => { tone(233, 233, 0.45, 'sawtooth', 0.09); tone(294, 294, 0.45, 'sawtooth', 0.09); }, smash: () => noise(0.2, 0.18, 900), splash: () => noise(0.4, 0.15, 1800),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.2, 'square', 0.06, i * 0.12)),
};
const SONGS = { // 숫자는 도(0)에서 반음 몇 칸인지, null 은 쉼
  sneak: { bpm: 104, m: [9, null, 12, null, 16, null, 12, 9, 8, null, 11, null, 16, null, null, null, 9, null, 12, null, 17, 16, 12, null, 14, 12, 11, 8, 9, null, null, null], b: [-15, -8, -16, -8, -15, -7, -20, -15] },
  chase: { bpm: 172, m: [9, 9, 12, 9, 16, 9, 12, 14, 8, 8, 11, 8, 16, 8, 11, 12, 9, 12, 16, 21, 20, 16, 12, 9, 14, 17, 21, 17, 16, 14, 11, 8], b: [-15, -15, -20, -20, -15, -15, -10, -8] },
  city: { bpm: 128, m: [16, null, 12, 14, 16, 19, null, 16, 17, null, 14, null, 11, 12, 14, null, 16, null, 12, 14, 16, 19, 21, null, 19, 17, 14, 11, 12, null, null, null], b: [-12, -12, -7, -5, -12, -8, -7, -5] },
  dawn: { bpm: 112, m: [12, null, 16, 19, 24, null, 19, null, 21, null, 17, 21, 19, null, null, null, 17, null, 16, 14, 16, null, 12, null, 14, 16, 14, 11, 12, null, null, null], b: [-12, -12, -7, -12, -7, -12, -5, -12] },
};
let nextT = 0, beat = 0;
function setSong(n) { if (song !== n) { song = n; beat = 0; nextT = 0; } }
function tune() {
  if (!AC || !song || mute || document.hidden) return;
  const S = SONGS[song], d = 30 / S.bpm; if (nextT < AC.currentTime) nextT = AC.currentTime + 0.05;
  while (nextT < AC.currentTime + 0.2) {
    const at = nextT - AC.currentTime, n = S.m[beat % 32], hz = k => 261.6 * 2 ** (k / 12);
    if (n !== null) tone(hz(n), hz(n), d * 0.9, 'square', 0.022, at);
    if (beat % 2 === 0) { const b = S.b[(beat % 32) >> 2] + (beat % 4 ? 12 : 0); tone(hz(b), hz(b), d * 1.5, 'triangle', 0.09, at); }
    beat++; nextT += d;
  }
}
