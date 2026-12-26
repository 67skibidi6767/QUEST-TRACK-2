// 배경 음악: 음악 파일 없이 코드로 8비트 곡을 연주함 (직접 만든 가락)
'use strict';
(function () {
  let ac = null, gain = null, step = 0, nextAt = 0, scene = '';
  let on = true;
  try { on = localStorage.getItem('pxrpg-bgm') !== '0'; } catch {}
  // 숫자는 음 높이(미디 번호), 0 은 쉼. bpm 은 빠르기
  const SONGS = {
    title:  { bpm: 96,  lead: [72,0,76,79, 81,0,79,0, 77,0,76,74, 72,0,0,0, 74,0,77,81, 79,0,76,0, 74,76,77,74, 72,0,0,0], bass: [48,55,53,55, 50,57,53,48] },
    town:   { bpm: 108, lead: [76,79,81,0, 79,76,72,0, 74,77,79,0, 76,0,0,0, 76,79,84,0, 83,81,79,0, 77,76,74,71, 72,0,0,0], bass: [48,52,50,55, 48,57,53,55] },
    field:  { bpm: 120, lead: [67,0,72,74, 76,0,74,72, 69,0,72,76, 74,0,0,0, 67,0,72,74, 76,0,79,76, 77,74,71,74, 72,0,0,0], bass: [48,48,45,43, 48,52,53,48] },
    dark:   { bpm: 80,  lead: [69,0,0,72, 71,0,68,0, 69,0,0,64, 0,0,0,0, 69,0,0,74, 72,0,71,0, 68,0,71,0, 69,0,0,0], bass: [45,44,45,40, 38,45,40,45] },
    sea:    { bpm: 100, lead: [72,0,0,76, 79,0,76,0, 77,0,0,81, 79,0,0,0, 74,0,0,77, 81,0,79,0, 76,0,74,0, 72,0,0,0], bass: [48,48,53,48, 50,53,55,48] },
    battle: { bpm: 152, lead: [69,69,72,69, 76,0,74,72, 71,71,74,71, 77,0,76,74, 72,72,76,72, 81,0,79,76, 77,76,74,71, 69,0,68,0], bass: [45,45,43,43, 41,41,40,40] },
  };
  const freq = n => 440 * Math.pow(2, (n - 69) / 12);
  function note(n, t, dur, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq(n);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(gain); o.start(t); o.stop(t + dur + .02);
  }
  function pick() {
    if (!playing) return 'title';
    if (voyage) return 'sea';
    if (tower || raid) return 'battle';
    if (state.mons.some(m => !m.dead && MONS[m.type].boss && m.rx !== undefined && Math.hypot(m.rx - me.x, m.ry - me.y) < 150)) return 'battle';
    if (World.inTown(me.x, me.y)) return 'town';
    const r = World.regionAt(me.x, me.y);
    return r && ['forest', 'lava', 'abyss', 'swamp', 'chaos'].includes(r.id) ? 'dark' : 'field';
  }
  setInterval(() => {
    if (!ac || ac.state !== 'running') return;
    if (!on || SFX.muted) { gain.gain.value = 0; return; }
    gain.gain.value = .5;
    const s = pick();
    if (s !== scene) { scene = s; step = 0; nextAt = ac.currentTime + .1; }
    const song = SONGS[scene], len = 30 / song.bpm;
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05;
    while (nextAt < ac.currentTime + .4) {
      const i = step % song.lead.length;
      if (song.lead[i]) note(song.lead[i], nextAt, len * 1.6, 'square', .045);
      if (i % 2 === 0) { const b = song.bass[(i >> 2) % song.bass.length]; note(i % 4 ? b + 7 : b, nextAt, len * 1.8, 'triangle', .11); }
      step++; nextAt += len;
    }
  }, 100);
  function unlock() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); gain = ac.createGain(); gain.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
  }
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
  window.musicOn = () => on;
  window.musicScene = () => scene;
  window.toggleMusic = () => { on = !on; try { localStorage.setItem('pxrpg-bgm', on ? '1' : '0'); } catch {} unlock(); };
})();
