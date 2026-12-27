// 픽셀 그림. 모든 그림은 점 하나하나를 칠한 뒤 out() 으로 1칸 검은 테두리를 두른다.
const C = { k: '#15131f', w: '#ffffff', s: '#cfd3e3', s2: '#a9afc9', p: '#ffb3cf', o: '#f28a2e', d: '#c45a1a', r: '#e2414d', R: '#a32640', y: '#ffd84a', Y: '#d99a2b', g: '#5bb548', G: '#2f7d43', b: '#4a78c9', B: '#2f4c93', n: '#9a6238', N: '#6b3f2a', t: '#f2c79b', T: '#d49a72', h: '#e8c35a', H: '#b98a35', m: '#6d7489', M: '#444a60', c: '#8a5a3c' };
class Px {
  constructor(w, h) { this.w = w; this.h = h; this.a = new Array(w * h).fill(null); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.a[y * this.w + x] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  // 빛이 왼쪽 위에서 오는 동그라미: cs = [밝은색, 보통, 그림자]
  ball(cx, cy, rx, ry, cs) {
    if (typeof cs === 'string') cs = [cs, cs, cs];
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
      if (u * u + v * v <= 1) { const l = u * 0.5 + v * 0.8; this.set(x, y, l < -0.42 ? cs[0] : l < 0.4 ? cs[1] : cs[2]); }
    }
    return this;
  }
  line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.set(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); return this; }
  txt(x, y, rows, map = C) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') this.set(x + i, y + j, map[ch]); })); return this; }
  out(c = C.k) { const b = this.a.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => this.get(x + i, y + j))) b[y * this.w + x] = c; this.a = b; return this; }
  cv() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'); this.a.forEach((v, i) => { if (v) { g.fillStyle = v; g.fillRect(i % this.w, Math.floor(i / this.w), 1, 1); } }); return c; }
}
const px = (w, h, f) => { const p = new Px(w, h); f(p); return p.cv(); };
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ── 오리 (28×28, 오른쪽 보기, 발끝이 y=27)
const DUCK = [
  '............wwwww.......', '..........wwwwwwww......', '..........wwwwwwwww.....', '.........wwwwwwwwww.....',
  '.........wwwwwwwwww.....', '.........wwwwwwwwww.....', '.........wwwwwwwwww.....', '.........swwwwwwwww.....',
  '.........swwwwwwww......', '..........swwwwww.......', '..........rrrrrrr.......', '.ww......rrrrrrrr.......',
  '.www....wwwRrrwwww......', '.wwwwwwwwwwwwrwwwww.....', '.wwwwwwwwwwwwwwwwww.....', '..wwwwwwwwwwwwwwwww.....',
  '..wwwwwwwwwwwwwwwww.....', '..swwwwwwwwwwwwwwww.....', '...swwwwwwwwwwwwws......', '....sswwwwwwwwwss.......', '......sssssssss.........'];
function duck({ leg = 0, bob = 0, wing = 0, eye = 0, beak = 0, swim = 0 }) {
  return px(28, 28, p => {
    const y = 2 + bob;
    if (!swim) { // 발: leg 0 서기, 1·2 걷기, 3 공중
      const L = { 0: [[8, 0], [13, 0]], 1: [[5, -1], [15, 0]], 2: [[8, 0], [12, -1]], 3: [[6, -1], [11, -1]] }[leg];
      for (const [x, u] of L) { p.rect(x, 22 + u, 2, 3, C.d); if (leg === 3) p.rect(x - 2, 25 + u, 3, 1, C.o); else p.rect(x, 25 + u, 4, 1, C.o).set(x + 1, 24 + u, C.o); }
    }
    p.txt(2, y, DUCK);
    // 부리
    if (beak) p.rect(20, y + 4, 4, 2, C.o).set(24, y + 4, C.o).rect(20, y + 6, 2, 2, C.R).rect(20, y + 8, 4, 1, C.d);
    else p.rect(20, y + 5, 4, 1, C.o).rect(20, y + 6, 5, 1, C.o).rect(20, y + 7, 4, 1, C.d);
    p.out();
    p.set(20, y + 5, C.k).set(20, y + 7, beak ? C.R : C.d);
    // 눈과 볼
    if (eye === 0) p.rect(17, y + 4, 1, 2, C.k);
    else if (eye === 1) p.rect(16, y + 5, 3, 1, C.k);
    else p.set(16, y + 3, C.k).set(18, y + 3, C.k).set(17, y + 4, C.k).set(16, y + 5, C.k).set(18, y + 5, C.k);
    p.rect(14, y + 6, 3, 2, C.p);
    p.line(12, y + 11, 15, y + 11, C.R);
    // 날개
    if (wing === 0) p.txt(6, y + 13, ['wwwwwwww', 'kwwwwwwwk', '.kwwwswk', '..kkwkk', '....k'], C);
    if (wing === 1) p.txt(3, y + 5, ['..kk', '.kwwk', '.kwwwk', 'kwwwwwk', 'kwwwwwwk', '.kwwwwwwk', '.kswwwwwwk', '..kswwwwwk', '...kkwwwwk', '.....kkkk']);
    if (wing === 2) p.txt(3, y + 13, ['....kkkkkk', '..kkwwwwwk', '.kwwwwwwwk', 'kwwwwwwwk', 'kwwwwwwk', 'kswwwkk', '.kkkk']);
  });
}
const flip = c => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };

function chicken(f, dizzy) {
  return px(22, 21, p => {
    p.rect(f ? 7 : 8, 16, 1, 4, C.o).rect(f ? 13 : 11, 16, 1, 4, C.o).rect(f ? 7 : 8, 19, 2, 1, C.o).rect(f ? 13 : 11, 19, 2, 1, C.o);
    p.ball(9.5, 12, 7, 5, ['#e59a55', '#c87437', '#96502c']).rect(2, 6, 3, 6, '#96502c').rect(3, 5, 2, 3, '#c87437');
    p.ball(14, 7, 3.6, 4.4, ['#f0ad68', '#d8853f', '#c87437']).rect(12, 1, 1, 2, C.r).rect(14, 1, 1, 2, C.r).rect(12, 2, 4, 1, C.r);
    p.rect(17, 7, 3, 1, C.y).rect(17, 8, 2, 1, C.Y).rect(16, 9, 2, 2, C.r).out();
    dizzy ? p.set(14, 5, C.k).set(16, 5, C.k).set(15, 6, C.k).set(14, 7, C.k).set(16, 7, C.k) : p.rect(15, 5, 1, 2, C.k);
    p.txt(5, 11, ['kwwwwk', '.kwwk', '..kk'], { k: '#6d3520', w: '#e59a55' });
  });
}
function dog(f, open) {
  const a = ['#d9a25e', '#b97a3e', '#8b5530'];
  return px(32, 24, p => {
    for (const x of f ? [5, 9, 17, 21] : [7, 10, 16, 19]) p.rect(x, 16, 3, 7, a[1]).rect(x, 21, 3, 2, '#fff1d6');
    p.ball(13, 13.5, 10, 5, a).rect(1, f ? 5 : 7, 2, 5, a[1]).rect(2, 9, 3, 3, a[1]);
    p.ball(22, 8.5, 5.5, 5.5, a).rect(25, 9, 5, 3, '#fff1d6').rect(29, 8, 2, 2, C.k);
    if (open) p.rect(25, 12, 4, 2, C.R).rect(25, 14, 3, 1, '#fff1d6');
    p.rect(17, 13, 6, 2, C.r).out();
    p.rect(23, 6, 1, 2, C.k).txt(17, 4, ['kkk', 'kNNk', 'kNNk', 'kNNk', '.kk']).set(20, 15, C.y).ball(9, 11, 3, 2, a[2]);
  });
}
function farmer(f, mad) {
  return px(34, 42, p => {
    const l = f ? 3 : 0;
    p.rect(9 - l, 30, 5, 9, C.B).rect(15 + l, 30, 5, 9, C.b).rect(8 - l, 37, 7, 4, C.N).rect(15 + l, 37, 7, 4, C.n);
    p.rect(8, 18, 13, 14, C.b).rect(8, 18, 3, 14, C.B).rect(9, 17, 11, 3, C.r).rect(6, 19, 4, 8, C.R);
    p.rect(18, 20, 6, 4, C.r).rect(23, 20, 3, 4, C.t);
    p.rect(9, 8, 12, 10, C.t).rect(9, 8, 3, 10, C.T).rect(20, 11, 3, 3, C.T);
    p.rect(13, 14, 9, 2, C.N).rect(12, 15, 3, 2, C.N).rect(8, 8, 2, 5, C.N);
    p.rect(3, 6, 25, 2, C.h).rect(5, 8, 20, 1, C.H).rect(8, 1, 14, 5, C.h).rect(8, 5, 14, 1, C.R).rect(9, 1, 5, 2, '#fbe08b');
    p.out();
    p.rect(17, 10, 1, 3, C.k); if (mad) p.line(15, 8, 19, 10, C.k);
    p.rect(11, 20, 2, 5, C.B).rect(17, 20, 1, 5, C.B).set(12, 25, C.y).set(17, 25, C.y).rect(13, 27, 5, 3, C.B);
    p.txt(23, 24, ['..kkk..', '.k...k.', '.kkkkk.', 'kyywyyk', 'kywwwyk', 'kyywyyk', '.kkkkk.']); // 등불
  });
}
function hog(f) {
  return px(24, 17, p => {
    p.rect(f ? 6 : 7, 13, 3, 3, C.n).rect(f ? 15 : 14, 13, 3, 3, C.n);
    p.ball(10, 9, 8, 5.5, ['#8a6b5c', '#6a4d45', '#4d3538']).ball(18, 11, 4, 3.2, [C.t, C.t, C.T]);
    for (let i = 0; i < 6; i++) p.line(3 + i * 3, 6 - (i === 2 || i === 3 ? 2 : i % 5 ? 1 : 0), 2 + i * 3, 3 - (i === 2 || i === 3 ? 2 : i % 5 ? 1 : 0), '#8a6b5c');
    p.out(); p.set(18, 10, C.k).set(18, 9, C.k).rect(21, 10, 2, 2, C.k);
    for (const [x, y] of [[6, 7], [10, 6], [13, 9], [8, 10], [4, 10]]) p.set(x, y, '#c9a992').set(x + 1, y + 1, '#c9a992');
  });
}
function crow(f) {
  const a = ['#5a5f8a', '#3b3e63', '#2a2b48'];
  return px(28, 24, p => {
    p.ball(13, 13, 7, 4.5, a).ball(20, 10, 4, 4, a).rect(23, 10, 4, 2, C.Y).rect(3, 12, 5, 3, a[2]);
    if (f) p.txt(7, 2, ['aa', 'aaa', 'aaaa', 'aaaaa', '.aaaaa', '.aaaaaa', '..aaaaa', '..aaaaa'], { a: a[0] }); else p.txt(6, 14, ['.aaaaaaa', '.aaaaaa', 'aaaaaa', 'aaaa', 'aaa', 'aa'], { a: a[0] });
    p.out('#0d0c18'); p.rect(20, 8, 2, 2, C.w).set(21, 9, C.r);
  });
}
function wheel(p, x, y, r, f) {
  p.ball(x, y, r, r, [C.M, '#343848', '#252838']).ball(x, y, r * 0.55, r * 0.55, [C.y, C.y, C.Y]).ball(x, y, 2, 2, C.M);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + (f ? 0.39 : 0); p.rect(Math.round(x + Math.cos(a) * (r - 1)) - 1, Math.round(y + Math.sin(a) * (r - 1)) - 1, 2, 2, C.m); }
}
function tractor(f) {
  return px(84, 66, p => {
    p.rect(14, 4, 30, 3, C.R).rect(12, 6, 34, 2, C.r).rect(16, 8, 2, 22, C.M).rect(41, 8, 2, 22, C.M);
    p.rect(18, 8, 23, 20, '#8fc7dd').line(20, 24, 32, 9, '#d3f1f7').line(21, 25, 34, 9, '#d3f1f7');
    p.rect(12, 28, 34, 20, C.r).rect(44, 26, 30, 20, C.r).rect(44, 26, 30, 3, '#ff7a72').rect(12, 28, 32, 3, '#ff7a72').rect(12, 42, 62, 6, C.R).rect(74, 28, 3, 17, C.m);
    p.rect(60, 10, 3, 16, C.m).rect(59, 9, 5, 2, C.M).rect(75, 30, 4, 5, C.y).out();
    for (let i = 0; i < 4; i++) p.rect(52, 32 + i * 3, 16, 1, C.R);
    p.line(44, 27, 44, 47, C.k);
    // 화난 농부
    p.rect(24, 15, 12, 10, C.t).rect(21, 12, 19, 2, C.h).rect(25, 8, 11, 4, C.h).rect(32, 16, 2, 2, C.k).line(29, 14, 34, 16, C.k).rect(28, 20, 9, 2, C.N).rect(31, 22, 4, 2, C.R).rect(24, 25, 13, 3, C.b);
    const q = new Px(84, 66); wheel(q, 23, 47, 17, f); wheel(q, 66, 54, 10, f); q.out(); q.a.forEach((v, i) => { if (v) p.a[i] = v; });
  });
}

function makeArt() {
  const A = {};
  const both = c => [c, flip(c)]; // [오른쪽, 왼쪽]
  A.duck = { idle: both(duck({})), idle2: both(duck({ bob: 1 })), blink: both(duck({ eye: 1 })), w1: both(duck({ leg: 1, bob: 1 })), w2: both(duck({ leg: 0 })), w3: both(duck({ leg: 2, bob: 1 })), jump: both(duck({ leg: 3, wing: 2 })), fall: both(duck({ leg: 3, wing: 1 })), quack: both(duck({ beak: 1 })), hurt: both(duck({ leg: 3, wing: 1, eye: 2, beak: 1 })), swim: both(duck({ swim: 1 })) };
  A.chicken = [both(chicken(0)), both(chicken(1)), both(chicken(0, 1))];
  A.dog = [both(dog(0)), both(dog(1)), both(dog(0, 1)), both(dog(1, 1))];
  A.farmer = [both(farmer(0)), both(farmer(1)), both(farmer(0, 1)), both(farmer(1, 1))];
  A.hedgehog = [both(hog(0)), both(hog(1))];
  A.crow = [both(crow(0)), both(crow(1))];
  A.tractor = [tractor(0), tractor(1)];
  A.corn = px(12, 15, p => { p.ball(6, 6, 3.2, 5.2, ['#fff0a0', C.y, C.Y]).txt(1, 7, ['g.......g', 'gg.....gg', 'ggg...ggG', '.gGg.gGG.', '..ggGGG', '...GG']).out(); for (let y = 3; y < 9; y += 2) p.set(5, y, C.Y).set(7, y, C.Y); });
  A.key = px(13, 21, p => { p.ball(6.5, 6, 5, 5, ['#fff0a0', C.y, C.Y]).rect(6, 10, 2, 9, C.y).rect(7, 10, 1, 9, C.Y).rect(8, 14, 2, 1, C.Y).rect(8, 17, 3, 2, C.Y); p.rect(5, 5, 3, 3, null); for (const [x, y] of [[4, 4], [8, 4], [4, 8], [8, 8]]) p.get(x, y); p.out(); });
  A.keyOff = tintC(A.key, '#3a3850');
  A.heart = px(13, 12, p => p.txt(1, 1, ['.rrr.rrr', 'rwwrrrrrr', 'rwrrrrrrR', 'rrrrrrrrR', '.rrrrrrR', '..rrrrR', '...rrR', '....R']).out());
  A.heartOff = tintC(A.heart, '#3a3850');
  A.crate = px(16, 16, p => { p.rect(0, 0, 16, 16, C.k).rect(1, 1, 14, 14, C.n).rect(1, 1, 14, 1, '#c98a55').rect(3, 3, 10, 10, C.N); for (let i = 0; i < 10; i++) p.set(3 + i, 3 + i, C.n).set(4 + i, 3 + i, '#c98a55').set(3 + i, 4 + i, C.n); p.rect(13, 1, 2, 14, C.c).rect(1, 13, 14, 2, C.c).set(2, 2, C.k).set(13, 2, C.k).set(2, 13, C.k).set(13, 13, C.k); });
  const straw = (p, x, y, w, h, s) => { const r = rnd(s); for (let i = 0; i < w * h / 9; i++) { const a = x + r() * w, b = y + r() * h, c = r() < 0.5 ? '#f7de83' : C.H; if (p.get(a | 0, b | 0)) p.set(a, b, c).set(a + 1, b, c); } };
  A.hayb = px(16, 16, p => { p.rect(0, 0, 16, 16, C.k).rect(1, 1, 14, 14, C.h); straw(p, 1, 1, 13, 14, 7); p.rect(4, 1, 1, 14, C.R).rect(11, 1, 1, 14, C.R).rect(1, 14, 14, 1, C.H); });
  A.roll = [16, 11].map(h => px(20, 18, p => { p.ball(10, 17 - h / 2, 9, h / 2, ['#f7de83', C.h, C.H]).out(); p.ball(10, 17 - h / 2, 5, h / 3.2, C.H).ball(10, 17 - h / 2, 3, h / 5, C.h); }));
  A.plank = px(16, 8, p => { p.rect(0, 0, 16, 1, C.k).rect(0, 1, 16, 4, C.n).rect(0, 1, 16, 1, '#c98a55').rect(0, 4, 16, 1, C.N).rect(0, 5, 16, 1, C.k).rect(0, 1, 1, 4, C.N).set(3, 2, C.k).set(12, 2, C.k).rect(5, 3, 5, 1, C.c); });
  A.stack = px(40, 28, p => { p.ball(20, 27, 18, 24, ['#f7de83', C.h, C.H]); for (let x = 0; x < 40; x++) p.set(x, 27, null); straw(p, 2, 4, 36, 22, 31); p.out(); });
  A.sign = px(20, 22, p => p.rect(9, 11, 3, 11, C.N).rect(2, 2, 16, 10, C.n).rect(2, 2, 16, 1, '#c98a55').out().rect(5, 5, 8, 1, C.N).rect(5, 8, 10, 1, C.N));
  // 저장 지점: 바람개비 풍향계 대신 허수아비
  A.scare = [0, 1].map(on => px(32, 42, p => {
    p.rect(15, 14, 2, 27, C.N).rect(3, 19, 26, 2, C.n).rect(9, 17, 14, 13, on ? C.g : C.m).rect(9, 17, 4, 13, on ? C.G : C.M).rect(5, 17, 5, 5, on ? C.g : C.m).rect(22, 17, 5, 5, on ? C.g : C.m);
    p.rect(1, 18, 3, 3, C.h).rect(28, 18, 3, 3, C.h).rect(10, 30, 3, 2, C.h).rect(19, 30, 3, 2, C.h).ball(16, 12, 5.5, 5.5, ['#fbe3b0', '#eac98d', '#c99f63']).rect(6, 7, 20, 2, C.n).rect(11, 1, 10, 6, C.n).rect(11, 5, 10, 1, on ? C.y : C.M).out();
    p.set(14, 11, C.k).set(18, 11, C.k).line(14, 14, 18, 14, C.k); if (on) p.set(13, 13, C.k).set(19, 13, C.k).rect(12, 12, 1, 1, C.p).rect(20, 12, 1, 1, C.p); p.rect(18, 24, 4, 4, C.r).set(18, 24, C.y).set(21, 27, C.y);
  }));
  A.gate = px(20, 66, p => { p.rect(1, 1, 18, 64, C.n); for (let x = 1; x < 19; x += 6) p.rect(x, 1, 1, 64, C.N); p.rect(1, 6, 18, 4, C.c).rect(1, 54, 18, 4, C.c).out().rect(5, 27, 10, 9, C.y).rect(5, 34, 10, 2, C.Y).rect(9, 29, 2, 4, C.k); p.rect(6, 22, 1, 5, C.m).rect(13, 22, 1, 5, C.m).rect(6, 22, 8, 1, C.m); });
  A.friend = [0, 1].map(i => flip(px(28, 28, p => {
    const y = 3; p.txt(2, y, DUCK.map(r => r.replace(/[rR]/g, 'w'))); const c = i ? { w: '#ffe37a', s: '#e0ae3e' } : { w: '#fff', s: C.s };
    p.a = p.a.map(v => v === C.w ? c.w : v === C.s ? c.s : v); p.rect(20, y + 5, 4, 1, C.o).rect(20, y + 6, 5, 1, C.o).rect(20, y + 7, 4, 1, C.d).out().rect(17, y + 4, 1, 2, C.k).rect(14, y + 6, 3, 2, C.p).txt(6, y + 13, ['........', 'k.......k', '.k....k', '..kk.kk', '....k']);
  })));
  A.tiny = A.friend.map(c => { const o = document.createElement('canvas'); o.width = o.height = 14; const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(px(14, 14, p => { p.ball(8, 9, 5, 3.6, ['#fff0a0', C.y, C.Y]).ball(5, 5, 3.2, 3.2, ['#fff0a0', C.y, C.y]).rect(0, 5, 2, 1, C.o).out().set(4, 4, C.k); }), 0, 0); return o; });
  return A;
}
function tintC(c, col) { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 99, 99); return o; }

// ── 배경: 밤과 새벽 두 벌을 만들어 두고 진행할수록 새벽으로 섞는다
const NIGHT = { sky: ['#12122e', '#1a1d47', '#262f66', '#36488a'], far: '#27346b', hill: '#1d2a57', tree: '#152047', edge: '#33488a' };
const DAWN = { sky: ['#5c78c9', '#a48fd0', '#f0a0ac', '#ffd59a'], far: '#b583ab', hill: '#7f6a9e', tree: '#4d5788', edge: '#ffc48f' };
function makeBack(P, W, H) {
  const mk = (w, f) => { const c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'); f(g, (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, a, b); }); return c; };
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const sky = mk(W, (g, r) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.min(2.999, y / (H * 0.76) * 3), i = v | 0; r(x, y, 1, 1, P.sky[(v - i) * 16 > bayer[(y % 4) * 4 + x % 4] + 0.5 ? i + 1 : i]); } });
  const TW = 512, ridge = (g, r, col, edge, base, A) => { for (let x = 0; x < TW; x++) { const h = Math.round(base + A.reduce((s, [k, a, o]) => s + Math.sin(x / TW * Math.PI * 2 * k + o) * a, 0)); r(x, H - h, 1, h, col); if (edge) r(x, H - h, 1, 1, edge); } };
  const far = mk(TW, (g, r) => ridge(g, r, P.far, P.edge, 74, [[2, 12, 0], [5, 6, 1], [11, 2, 2]]));
  const hill = mk(TW, (g, r) => { ridge(g, r, P.hill, null, 52, [[1, 9, 2], [3, 7, 0], [7, 2, 1]]); r(330, H - 82, 5, 40, P.tree); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; for (let k = 2; k < 20; k++) r(332 + Math.cos(a) * k, H - 82 + Math.sin(a) * k, k > 6 ? 3 : 2, 3, P.tree); } r(120, H - 78, 34, 30, P.tree); for (let i = 0; i < 12; i++) r(118 + i, H - 79 - i, 38 - i * 2, 1, P.tree); r(134, H - 70, 5, 6, '#ffd87a'); });
  const tree = mk(TW, (g, r) => { const q = rnd(5); for (let i = 0; i < 26; i++) { const x = i * TW / 26, R = 9 + q() * 9, y = H - 26 - q() * 10; for (const o of [-TW, 0, TW]) for (let j = -R; j < R; j++) { const w = Math.sqrt(R * R - j * j) | 0; r(x + o - w, y + j, w * 2, 1, P.tree); } } r(0, H - 28, TW, 28, P.tree); });
  return { sky, layers: [[far, 0.08], [hill, 0.2], [tree, 0.38]] };
}

// ── 맵 전체를 한 장으로 미리 그린다
function makeWorld(A) {
  const c = document.createElement('canvas'); c.width = LW * T; c.height = LH * T;
  const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w, h); }, q = rnd(99), GY = 12 * T;
  const at = (im, x, y) => g.drawImage(im, x | 0, (y - im.height) | 0);
  // 울타리
  const fence = (a, b, y = GY) => { for (let x = a * T; x < b * T; x += 16) { R(x + 4, y - 22, 7, 22, C.k); R(x + 5, y - 21, 5, 21, '#8a6a58'); R(x + 5, y - 21, 1, 21, '#b08c70'); } for (const h of [17, 9]) { R(a * T, y - h, (b - a) * T, 5, C.k); R(a * T, y - h + 1, (b - a) * T, 3, '#8a6a58'); R(a * T, y - h + 1, (b - a) * T, 1, '#b08c70'); } };
  fence(8, 14); fence(30, 42); fence(172, 186); fence(190, 198); fence(204, 214);
  // 오리장
  at(px(74, 72, p => { p.rect(6, 26, 60, 45, '#a8483f'); for (let x = 6; x < 66; x += 7) p.rect(x, 26, 1, 45, '#7c2f36'); for (let i = 0; i < 24; i++) p.rect(1 + i * 1.3, 26 - i, 70 - i * 2.6, 1, i % 4 ? '#5d6488' : '#444a6b'); p.rect(20, 44, 22, 27, '#241a2b').rect(18, 42, 26, 2, C.w).rect(18, 42, 2, 29, C.w).rect(42, 42, 2, 29, C.w).rect(49, 40, 11, 11, C.y).rect(54, 40, 1, 11, C.w).rect(49, 45, 11, 1, C.w).out(); }), 6, GY);
  // 헛간 안
  const bx = BARN0 * T, bw = (BARN1 - BARN0 + 1) * T, by = 2 * T;
  R(bx, by, bw, GY - by, '#4a2c33'); for (let x = 0; x < bw; x += 12) { R(bx + x, by, 1, GY - by, '#35202a'); R(bx + x + 1, by, 1, GY - by, '#5a3839'); R(bx + x + 5, by + 20 + q() * 100, 1, 9, '#35202a'); }
  for (let x = 40; x < bw; x += 128) { R(bx + x, by, 10, GY - by, C.k); R(bx + x + 1, by, 8, GY - by, '#6b4038'); R(bx + x + 1, by, 2, GY - by, '#8a5747'); for (let i = 0; i < 22; i++) { R(bx + x + 9 + i, by + 34 - i, 4, 2, '#6b4038'); R(bx + x - 3 - i, by + 34 - i, 4, 2, '#6b4038'); } }
  for (let x = 90; x < bw - 40; x += 128) { R(bx + x, by + 34, 30, 26, C.k); R(bx + x + 2, by + 36, 26, 22, '#5d7ab8'); R(bx + x + 2, by + 48, 26, 10, '#7f9ad0'); R(bx + x + 14, by + 36, 2, 22, C.k); R(bx + x + 2, by + 46, 26, 2, C.k); }
  R(bx - 12, by - 12, bw + 24, 14, C.k); R(bx - 11, by - 11, bw + 22, 12, '#a33a3f'); R(bx - 11, by - 11, bw + 22, 2, '#d9625a'); for (let x = 0; x < bw + 22; x += 9) R(bx - 11 + x, by - 9, 1, 10, '#73263a');
  for (const x of [bx - 6, bx + bw]) { R(x, by, 6, 56, C.k); R(x + 1, by, 4, 55, '#a33a3f'); }
  // 옥수수
  const stalk = (x, y) => { const h = 34 + q() * 20 | 0, d = q() < 0.5; R(x, y - h, 2, h, d ? '#3d8a48' : '#4f9f4c'); for (let i = 6; i < h; i += 7) { const s = i / 7 & 1 ? 1 : -1; for (let k = 1; k < 8; k++) R(x + s * k, y - i - (k < 5 ? k : 9 - k), 2, 2, d ? '#2f7440' : '#3d8a48'); } if (q() < 0.6) { R(x + 2, y - h * 0.6, 4, 8, C.G); R(x + 3, y - h * 0.6 - 1, 2, 6, C.y); } R(x, y - h - 4, 1, 5, C.h); R(x + 2, y - h - 3, 1, 4, C.h); };
  for (const [a, b, t] of [[113, 118, 12], [121, 128, 12], [128, 135, 10], [139, 150, 12], [153, 156, 12], [163, 165, 12]]) for (let x = a * T + 4; x < b * T - 4; x += 9 + q() * 4) stalk(x, t * T);
  // 정문 기둥과 간판
  for (const x of [GATE * T - 9, GATE * T + 17]) { R(x, GY - 80, 9, 80, C.k); R(x + 1, GY - 79, 7, 79, C.m); for (let y = 0; y < 78; y += 8) R(x + 1, GY - 79 + y, 7, 1, C.M); }
  R(GATE * T - 14, GY - 92, 45, 14, C.k); R(GATE * T - 13, GY - 91, 43, 12, C.n); R(GATE * T - 13, GY - 91, 43, 2, '#c98a55');
  // 연못
  for (let y = 0; y < 70; y++) for (let x = 0; x < (LW - POND + 1) * T; x++) if (y > 4) R((POND - 1) * T + x, GY + y, 1, 1, y < 7 ? '#d3f1f7' : (y + (x % 2)) < 22 ? '#6fb7dc' : '#4a8cc4');
  // 타일
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const t = LV.g[y * LW + x], X = x * T, Y = y * T; if (t !== 1) continue;
    const up = tileAt(x, y - 1) === 1, lf = tileAt(x - 1, y) === 1 || x === 0, rt = tileAt(x + 1, y) === 1, barn = x >= BARN0 && x <= BARN1;
    R(X, Y, 16, 16, '#8a5a3c'); for (let i = 0; i < 5; i++) { const a = q() * 14, b = q() * 14; R(X + a, Y + b, 2, 1, q() < 0.5 ? '#6f4633' : '#a8724a'); }
    if (q() < 0.18) { const a = 3 + q() * 7, b = 6 + q() * 5; R(X + a, Y + b, 5, 3, '#6f4633'); R(X + a, Y + b - 1, 4, 3, '#b9a08c'); R(X + a, Y + b - 1, 3, 1, '#ddc9b0'); }
    if (y > 12) for (let j = 0; j < 16; j++) for (let i = (j + y) % 2; i < 16; i += y > 13 ? 2 : 4) R(X + i, Y + j, 1, 1, '#6f4633');
    if (!lf) { R(X, Y, 1, 16, C.k); R(X + 1, Y, 2, 16, '#a8724a'); } if (!rt) { R(X + 15, Y, 1, 16, C.k); R(X + 13, Y, 2, 16, '#6f4633'); }
    if (!up && barn) { R(X, Y, 16, 7, '#9a6a4a'); R(X, Y, 16, 1, C.k); R(X, Y + 1, 16, 1, '#c79468'); R(X, Y + 6, 16, 1, C.k); R(X + (x % 2) * 8, Y + 1, 1, 5, '#6b4038'); }
    else if (!up) { R(X, Y, 16, 5, C.g); R(X, Y, 16, 1, C.k); R(X, Y + 1, 16, 1, '#9be068'); for (let i = 0; i < 16; i += 2) R(X + i, Y + 5, 2, q() * 4, C.G); R(X, Y + 4, 16, 1, '#469a45');
      if (q() < 0.6) { const a = 2 + q() * 11; R(X + a, Y - 3, 1, 4, C.G); R(X + a + 2, Y - 4, 1, 5, C.g); R(X + a + 4, Y - 2, 1, 3, C.G); }
      if (q() < 0.2) { const a = 3 + q() * 9, k = [C.p, C.y, C.w][q() * 3 | 0]; R(X + a, Y - 5, 1, 6, C.G); R(X + a - 1, Y - 7, 3, 3, k); R(X + a, Y - 6, 1, 1, C.o); } }
  }
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const t = LV.g[y * LW + x]; if (t === 3) g.drawImage(A.plank, x * T, y * T); if (t === 2 && x < GATE) g.drawImage(A.crate, x * T, y * T); if (t === 4 && x < GATE) g.drawImage(A.hayb, x * T, y * T); }
  for (const s of LV.signs) at(A.sign, s.x, GY - (s.x / T >= 15 && s.x / T < 20 ? T : 0));
  return c;
}
