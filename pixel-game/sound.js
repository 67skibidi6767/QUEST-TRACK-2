// 효과음: 소리 파일 없이 코드로 8비트 소리를 만듦
'use strict';
const SFX = (function () {
  let ac = null, out = null, noiseBuf = null, muted = false;
  try { muted = localStorage.getItem('pxrpg-mute') === '1'; } catch {}
  const last = {};
  function unlock() {   // 브라우저는 누르거나 키를 친 뒤에만 소리를 낼 수 있음
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  function env(node, t, dur, vol) {
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    node.connect(g); g.connect(out);
  }
  // 음 하나: 시작 높이, 끝 높이, 길이, 파형, 크기, 몇 초 뒤
  function tone(f, f2, dur, type = 'square', vol = .12, wait = 0) {
    const t = ac.currentTime + wait, o = ac.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    env(o, t, dur, vol); o.start(t); o.stop(t + dur + .02);
  }
  // 치이익·퍽 소리
  function hiss(dur, vol, type, f, f2, wait = 0) {
    const t = ac.currentTime + wait, s = ac.createBufferSource(), q = ac.createBiquadFilter();
    s.buffer = noiseBuf; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    s.connect(q); env(q, t, dur, vol); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  const arp = (notes, step, dur, type, vol) => notes.forEach((n, i) => tone(n, n, dur, type, vol, i * step));
  const SOUNDS = {
    swing:  () => hiss(.12, .22, 'bandpass', 2600, 600),
    punch:  () => { hiss(.07, .25, 'lowpass', 900, 200); tone(170, 70, .07, 'square', .08); },
    arrow:  () => { tone(900, 300, .09, 'triangle', .14); hiss(.08, .1, 'highpass', 3000, 5000); },
    gun:    () => { hiss(.16, .4, 'lowpass', 3500, 150); tone(160, 40, .12, 'square', .12); },
    fire:   () => { hiss(.3, .2, 'lowpass', 500, 2200); tone(220, 90, .25, 'sawtooth', .06); },
    ice:    () => arp([1800, 2400, 3100], .035, .12, 'triangle', .08),
    holy:   () => arp([880, 1320], .05, .16, 'sine', .14),
    spirit: () => tone(400, 900, .16, 'sine', .14),
    hit:    () => { hiss(.06, .2, 'lowpass', 1500, 300); tone(240, 110, .06, 'square', .06); },
    crit:   () => { hiss(.1, .3, 'lowpass', 2500, 200); tone(520, 1040, .1, 'square', .1); },
    kill:   () => tone(420, 60, .18, 'square', .1),
    hurt:   () => { tone(200, 80, .18, 'sawtooth', .16); hiss(.08, .15, 'lowpass', 800, 100); },
    die:    () => arp([392, 330, 262, 196], .18, .25, 'square', .12),
    gold:   () => { tone(988, 988, .06, 'square', .08); tone(1319, 1319, .14, 'square', .08, .06); },
    item:   () => arp([660, 990], .06, .1, 'triangle', .14),
    rare:   () => arp([784, 988, 1175, 1568, 1976], .07, .18, 'square', .08),
    potion: () => arp([300, 420, 560], .06, .09, 'sine', .2),
    levelup:() => arp([523, 659, 784, 1047, 784, 1047], .09, .2, 'square', .11),
    quest:  () => arp([659, 784, 1047], .1, .24, 'triangle', .18),
    advance:() => { arp([392, 523, 659, 784, 1047, 1319], .11, .35, 'square', .1); hiss(1, .1, 'highpass', 500, 6000); },
    spin:   () => { hiss(.3, .25, 'bandpass', 500, 3000); hiss(.2, .2, 'bandpass', 3000, 500, .15); },
    bolt:   () => { hiss(.28, .35, 'highpass', 6000, 200); tone(1200, 50, .2, 'sawtooth', .1); },
    dash:   () => hiss(.22, .25, 'bandpass', 400, 4000),
    heal:   () => arp([523, 659, 784, 1047], .07, .25, 'sine', .16),
    buff:   () => tone(220, 880, .35, 'square', .09),
    summon: () => { tone(200, 800, .3, 'sine', .15); arp([600, 900, 1200], .08, .15, 'triangle', .08); },
    nova:   () => { hiss(.8, .4, 'lowpass', 6000, 80); tone(120, 30, .8, 'sawtooth', .18); arp([784, 1175, 1568], .08, .3, 'square', .07); },
    boom:   () => hiss(.25, .3, 'lowpass', 1800, 100),
    forge:  () => { tone(1500, 1200, .08, 'square', .1); tone(1500, 1200, .08, 'square', .1, .16); },
    success:() => arp([1047, 1319, 1568, 2093], .07, .2, 'square', .09),
    fail:   () => arp([300, 220, 150], .1, .18, 'sawtooth', .12),
    portal: () => { tone(200, 1600, .5, 'sine', .16); hiss(.5, .12, 'bandpass', 300, 5000); },
    boss:   () => arp([110, 104, 98], .28, .4, 'sawtooth', .18),
    click:  () => tone(700, 500, .04, 'square', .05),
  };
  function play(name) {
    if (muted || !ac || ac.state !== 'running' || !SOUNDS[name]) return;
    const now = performance.now();
    if (now - (last[name] || 0) < 55) return;   // 같은 소리가 너무 겹치지 않게
    last[name] = now;
    SOUNDS[name]();
  }
  function toggle() { muted = !muted; try { localStorage.setItem('pxrpg-mute', muted ? '1' : '0'); } catch {} unlock(); return muted; }
  return { play, toggle, get muted() { return muted; } };
})();
