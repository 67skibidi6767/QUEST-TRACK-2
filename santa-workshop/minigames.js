// =====================================================================
// 크리스마스 공장 타이쿤 · 오락실 미니게임 4종
//   굴뚝 배달 / 선물 쌓기 타워 / 눈싸움 / 루돌프 달리기
// index.html 의 게임 코드(SPR, sfx, S, SANTA, ctx 등)를 같이 써요.
// =====================================================================
(() => {
const GW = 960, GH = 540;                       // 미니게임 화면 크기
const AR = { x0: 32, y0: 9, x1: 34, y1: 11 };   // 오락실 건물 (2x2 칸)
const COOLDOWN = 60;                            // 같은 게임 다시 하기까지 (초)
const MULT = { S: 3, A: 2, B: 1.2, C: .5 };     // 등급별 보상 배수 (1분 수입 기준)
const GRADE_COLOR = { S: '#ffd166', A: '#06d6a0', B: '#4cc9f0', C: '#b9a9d6' };
const FONT = '"Tiny5","Galmuri11",sans-serif';
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const lerp = (a, b, f) => a + (b - a) * f;
const GIFTS = ['giftTrain', 'giftBear', 'giftRobot', 'giftStar'];

// ---------------------------------------------------------------------
// 화면 요소 만들기 (스타일 · 오락실 메뉴 · 미니게임 창)
// ---------------------------------------------------------------------
const style = document.createElement('style');
style.textContent = `
#arcadeModal .modal{max-width:780px}
.mgGrid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:12px 0}
.mgCard{background:#1a1230;border:3px solid var(--ink);border-radius:4px;padding:12px;display:flex;gap:12px;align-items:center;text-align:left}
.mgCard img{width:56px;height:56px;flex:none}
.mgInfo{flex:1;display:flex;flex-direction:column;gap:3px;font-size:13px}
.mgInfo b{color:var(--gold);font-size:17px}
.mgInfo small{color:var(--muted)}
.mgCard .btn{margin:0;padding:9px 14px;font-size:15px;min-width:76px}
.mgCard .btn:disabled{background:#4a3d6b;cursor:not-allowed;filter:none}
#mgRewardInfo{color:var(--muted);font-size:14px;margin:0}
#mgRewardInfo b{color:var(--gold)}
#mgOverlay{position:fixed;inset:0;background:#050818f2;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:20;gap:8px}
#mgCanvas{border:3px solid var(--ink);box-shadow:0 0 0 3px #5b4691,0 8px 0 3px #0008;border-radius:4px;touch-action:none;cursor:crosshair;background:#000}
#mgTip{color:var(--muted);font-size:13px}
@media (max-width:700px){.mgGrid{grid-template-columns:1fr}}`;
document.head.appendChild(style);

const dom = document.createElement('div');
dom.innerHTML = `
<div class="overlay hidden" id="arcadeModal"><div class="modal panel">
  <h3>오락실</h3>
  <p id="mgRewardInfo"></p>
  <div class="mgGrid" id="mgGrid"></div>
  <button class="btn gray" id="arcadeClose">나가기 (Esc)</button>
</div></div>
<div id="mgOverlay" class="hidden"><canvas id="mgCanvas"></canvas>
  <div id="mgTip">Esc 나가기 · 게임 도중에 나가면 보상이 없어요</div></div>`;
while (dom.firstElementChild) document.body.appendChild(dom.firstElementChild);

const mgc = document.getElementById('mgCanvas');
const g = mgc.getContext('2d');
let scale = 1, cur = null, menuOpen = false, menuTimer = 0;

// ---------------------------------------------------------------------
// 공통 도구 (그리기 · 소리 · 효과)
// ---------------------------------------------------------------------
function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function box(x, y, w, h, c) { rect(x - 3, y - 3, w + 6, h + 6, K); rect(x, y, w, h, c); }
function bar(x, y, w, h, f, c) { rect(x - 3, y - 3, w + 6, h + 6, K); rect(x, y, w, h, '#1a1230'); rect(x, y, w * clamp(f, 0, 1), h, c); }
function txt(s, x, y, size, color, align = 'center') {
  g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(3, size / 5); g.strokeStyle = K; g.strokeText(s, x, y);
  g.fillStyle = color; g.fillText(s, x, y);
}
function sp(name, x, y, w, flip = false, hs = 1, rot = 0) {
  const s = SPR[name];
  if (!s || !s.img.complete) return;
  const h = w * s.h / s.w * hs;
  g.save(); g.translate(Math.round(x), Math.round(y));
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.drawImage(s.img, -w / 2, -h / 2, w, h);
  g.restore();
}
function circle(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2); g.fill(); }
function snowball(x, y, r) { circle(x, y, r + 3, K); circle(x, y, r, '#ffffff'); circle(x + r * .25, y + r * .25, r * .55, '#dfe8f5'); circle(x - r * .35, y - r * .35, r * .22, '#ffffff'); }
function mix(a, b, f) {
  const p = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * f)).join(',')})`;
}
function sky(top, bottom) { const gr = g.createLinearGradient(0, 0, 0, GH); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, GW, GH); }
const tri = v => 1 - Math.abs(((v % 1) + 1) % 1 * 2 - 1);
function mountains(off, baseY, amp, period, col, cap) {
  for (let sx = 0; sx < GW; sx += 8) {
    const wx = sx + off;
    const h = amp * (.7 * tri(wx / period) + .3 * tri(wx / (period * .43)));
    rect(sx, baseY - h, 8, GH, col);
    if (cap && h > amp * .62) rect(sx, baseY - h, 8, 6, cap);
  }
}
function pine(x, base, h, col) {
  rect(x - h * .05, base - h * .22, h * .1, h * .22, col);
  for (let i = 0; i < 4; i++) { const w = h * .62 * (1 - i * .22); rect(x - w / 2, base - h * .22 - (i + 1) * h * .19, w, h * .2, col); }
}
function stars(list, t, alpha = 1) {
  for (const s of list) { g.globalAlpha = alpha * (.45 + .55 * Math.abs(Math.sin(t * 1.5 + s.s))); rect(s.x, s.y, s.r, s.r, '#ffffff'); }
  g.globalAlpha = 1;
}
const makeStars = (n, h) => Array.from({ length: n }, () => ({ x: rnd(0, GW), y: rnd(0, h), s: rnd(0, 6), r: Math.random() < .2 ? 3 : 2 }));

function tone(f, d = .1, type = 'square', v = .05, delay = 0) { if (AC && sfxOn) osc(f, AC.currentTime + delay, d, type, v, sfxGain); }
function hiss(d = .2, v = .08, hp = 1000) { if (AC && sfxOn) noise(AC.currentTime, d, v, sfxGain, hp); }
const SND = {
  start: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .12, 'square', .05, i * .07)),
  good: n => { tone(784 * Math.pow(2, Math.min(n, 12) / 12), .08, 'square', .045); tone(1175 * Math.pow(2, Math.min(n, 12) / 12), .12, 'triangle', .04, .05); },
  perfect: n => [0, 4, 7, 12].forEach((s, i) => tone(880 * Math.pow(2, (s + Math.min(n, 8)) / 12), .12, 'triangle', .05, i * .04)),
  bad: () => { tone(180, .18, 'sawtooth', .05); hiss(.15, .06, 400); },
  thud: () => { tone(110, .2, 'square', .06); hiss(.2, .08, 200); },
  coin: () => { tone(1568, .05, 'square', .03); tone(2093, .09, 'square', .03, .04); },
  jump: () => { tone(440, .06, 'square', .04); tone(660, .08, 'square', .035, .04); },
  throw: () => hiss(.1, .07, 3000),
  splat: () => { hiss(.25, .12, 600); tone(150, .12, 'triangle', .06); },
  click: () => tone(1200, .03, 'square', .03),
};

function puff(c, x, y, color, n, spd = 160, life = .6, size = 4, grav = 400) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = rnd(spd * .3, spd);
    c.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * .3, life: rnd(life * .6, life), max: life, color, size, grav });
  }
}
function pop(c, x, y, text, color, size = 22) { c.pops.push({ x, y, text, color, size, life: 1 }); }

// ---------------------------------------------------------------------
// 1. 굴뚝 배달
// ---------------------------------------------------------------------
const CH_G = GH - 36;   // 땅 높이
function chAddHouse(c) {
  const w = Math.round(rnd(150, 230)), h = Math.round(rnd(95, 200));
  const gold = c.made > 2 && Math.random() < .17;
  c.houses.push({ x: c.nextX, w, h, gold, chim: Math.round(rnd(22, w - 58)), hit: 0,
    wall: pick(['#8a4b3a', '#5a6b8c', '#7a4a78', '#3f6e5a', '#9a6a3a']),
    win: Array.from({ length: 8 }, () => Math.random() < .7) });
  c.made++;
  c.nextX += w + rnd(50, 150);
}
const chimney = {
  id: 'chimney', name: '굴뚝 배달', icon: 'house', desc: '썰매에서 선물을 떨어뜨려 굴뚝에 쏙!',
  how: ['스페이스 / 클릭: 선물 떨어뜨리기', '선물은 떨어뜨린 자리에 그대로 떨어져요 (굴뚝 위에서!)', '굴뚝 한가운데 = PERFECT · 연속 성공 = 콤보', '금색 굴뚝은 점수 2배! · 제한 시간 60초'],
  grades: [2600, 1600, 800],
  init(c) {
    Object.assign(c, { time: 60, speed: 190, scroll: 0, houses: [], gifts: [], junk: [], combo: 0, cool: 0, nextX: GW * .55, made: 0, sx: 230, sy: 120,
      stars: makeStars(70, 300), snow: Array.from({ length: 60 }, () => ({ x: rnd(0, GW), y: rnd(0, GH), v: rnd(30, 70), w: rnd(0, 6) })) });
    while (c.nextX < GW + 400) chAddHouse(c);
  },
  update(c, dt) {
    c.time -= dt;
    if (c.time <= 0 && !c.ending) { c.time = 0; c.ending = .8; }
    c.speed = Math.min(380, 190 + (60 - c.time) * 3.2);
    const dx = c.speed * dt;
    c.scroll += dx; c.nextX -= dx;
    for (const h of c.houses) { h.x -= dx; if (h.hit > 0) h.hit -= dt; }
    c.houses = c.houses.filter(h => h.x + h.w > -60);
    while (c.nextX < GW + 400) chAddHouse(c);
    c.cool -= dt;
    c.sy = 120 + Math.sin(c.t * 2.2) * 10;
    if (Math.random() < dt * 30) c.parts.push({ x: c.sx - 40, y: c.sy + rnd(-6, 14), vx: -rnd(60, 140), vy: rnd(-10, 10), life: .6, max: .6, color: pick(['#ffd166', '#fff3b0', '#ffffff']), size: 3, grav: 0 });
    for (const f of c.snow) { f.y += f.v * dt; f.x -= (c.speed * .25 + Math.sin(c.t + f.w) * 10) * dt; if (f.y > GH) { f.y = -4; f.x = rnd(0, GW); } if (f.x < 0) f.x = GW; }
    for (const h of c.houses) if (Math.random() < dt * (h.hit > 0 ? 14 : 3)) {
      const cx = h.x + h.chim + 17, top = CH_G - h.h - 66;
      c.parts.push({ x: cx + rnd(-6, 6), y: top, vx: -c.speed * .3 + rnd(-10, 10), vy: -rnd(30, 60), life: 1.2, max: 1.2, color: h.hit > 0 ? '#ff8fb1' : '#9aa6c0', size: h.hit > 0 ? 4 : 6, grav: -10 });
    }
    // 선물 떨어지기
    for (const gf of c.gifts) {
      gf.prevY = gf.y;
      // 떨어뜨린 자리(땅·집 기준)에 그대로 떨어져요. 썰매만 앞으로 가요
      gf.vx = -c.speed;
      gf.vy = Math.min(gf.vy + 980 * dt, 720);
      gf.x += gf.vx * dt; gf.y += gf.vy * dt;
      gf.rot += gf.spin * dt;
      for (const h of c.houses) {
        if (gf.done) break;
        const cx = h.x + h.chim, top = CH_G - h.h - 66, roof = CH_G - h.h - 22;
        if (gf.prevY < top && gf.y >= top && gf.x > cx + 2 && gf.x < cx + 32) {
          gf.done = true; c.combo++;
          const perfect = Math.abs(gf.x - (cx + 17)) < 6;
          let pts = 100 + (c.combo - 1) * 25 + (perfect ? 60 : 0);
          if (h.gold) pts *= 2;
          c.score += pts; h.hit = 1.5;
          pop(c, cx + 17, top - 24, (perfect ? 'PERFECT! ' : '') + '+' + pts, h.gold ? '#ffd166' : perfect ? '#fff3b0' : '#ffffff', perfect ? 26 : 22);
          puff(c, cx + 17, top, h.gold ? '#ffd166' : '#ff8fb1', 18, 180);
          perfect ? SND.perfect(c.combo) : SND.good(c.combo);
          if (perfect) c.flash = .12;
        } else if (gf.y >= top && gf.y <= roof && gf.x > cx - 6 && gf.x < cx + 40) {
          chMiss(c, gf, '굴뚝에 쾅!');
        } else if (gf.y >= roof - 4 && gf.x > h.x - 4 && gf.x < h.x + h.w + 4) {
          chMiss(c, gf, '지붕에 떨어졌다');
        }
      }
      if (!gf.done && gf.y >= CH_G - 8) chMiss(c, gf, '놓쳤다!');
    }
    c.gifts = c.gifts.filter(gf => !gf.done);
    // 놓친 선물: 지붕·땅에 튕기고 미끄러지다가 사라져요
    for (const j of c.junk) {
      j.vy += 980 * dt; j.x += (j.vx - c.speed) * dt; j.y += j.vy * dt; j.rot += j.spin * dt; j.life -= dt;
      if (j.y > j.floor) { j.y = j.floor; j.vy = -Math.abs(j.vy) * .35; j.vx *= .5; j.spin *= .5; }
    }
    c.junk = c.junk.filter(j => j.life > 0);
  },
  key(c, k, down) { if (down && (k === ' ' || k === 'enter' || k === 'arrowdown' || k === 's')) chDrop(c); },
  pointer(c, type) { if (type === 'down') chDrop(c); },
  draw(c) {
    sky('#0a1033', '#5a4f9a');
    stars(c.stars, c.t);
    // 달
    circle(800, 92, 56, 'rgba(255,243,176,.15)'); circle(800, 92, 44, '#fff3b0'); circle(786, 82, 8, '#f1df8c'); circle(812, 104, 6, '#f1df8c'); circle(816, 76, 4, '#f1df8c');
    mountains(c.scroll * .12, CH_G - 90, 120, 420, '#24306e', '#c9d6ea');
    for (let i = -1; i < 14; i++) { const x = i * 90 - (c.scroll * .4) % 90; pine(x, CH_G, 70 + (i * 37 % 30), '#1b2559'); }
    rect(0, CH_G, GW, GH - CH_G, '#dfe8f5'); rect(0, CH_G, GW, 4, '#ffffff');
    for (let i = 0; i < 24; i++) rect((i * 48 - c.scroll) % (GW + 48) + (i * 48 - c.scroll < 0 ? GW + 48 : 0), CH_G + 14 + (i % 3) * 6, 10, 3, '#c9d6ea');
    // 집
    for (const h of c.houses) {
      const x = h.x, top = CH_G - h.h, cx = x + h.chim, ctop = top - 66;
      box(x, top, h.w, h.h, h.wall);
      rect(x, top, h.w, 6, 'rgba(255,255,255,.12)');
      let wi = 0;
      for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
        const wx = x + 18 + col * ((h.w - 60) / 2), wy = top + 22 + row * 52;
        if (wy + 30 > CH_G - 40) continue;
        const lit = h.win[wi++] || h.hit > 0;
        box(wx, wy, 24, 28, lit ? '#ffd166' : '#2a2f55');
        rect(wx + 11, wy, 2, 28, K); rect(wx, wy + 13, 24, 2, K);
        if (lit) { g.globalAlpha = .25; rect(wx - 6, wy - 6, 36, 40, '#ffd166'); g.globalAlpha = 1; }
      }
      box(x + h.w / 2 - 14, CH_G - 44, 28, 44, '#5e3b1a'); rect(x + h.w / 2 + 6, CH_G - 24, 4, 4, '#ffd166');
      // 굴뚝
      const brick = h.gold ? '#e0a526' : '#b5452e', mortar = h.gold ? '#fff3b0' : '#7a2a1c';
      box(cx, ctop, 34, 44, brick);
      for (let r = 0; r < 4; r++) { rect(cx, ctop + 10 + r * 10, 34, 2, mortar); rect(cx + (r % 2 ? 8 : 20), ctop + r * 10, 2, 10, mortar); }
      box(cx - 4, ctop - 6, 42, 8, h.gold ? '#ffd166' : '#8c2f1f');
      rect(cx + 2, ctop - 4, 30, 4, '#140c1c');
      if (h.gold) { g.globalAlpha = .3 + .2 * Math.sin(c.t * 8); rect(cx - 10, ctop - 14, 54, 64, '#ffd166'); g.globalAlpha = 1; }
      // 눈 지붕
      box(x - 10, top - 22, h.w + 20, 18, '#ffffff');
      rect(x - 10, top - 8, h.w + 20, 4, '#c9d6ea');
      for (let i = 0; i < h.w; i += 22) rect(x + i, top - 4, 4, 6 + (i * 7) % 8, '#dfeefc');
      rect(cx - 6, ctop - 12, 46, 6, '#ffffff');
    }
    // 떨어지는 선물
    for (const j of c.junk) { g.globalAlpha = Math.min(1, j.life * 2); sp(j.spr, j.x, j.y, 30, false, 1, j.rot); g.globalAlpha = 1; }
    for (const gf of c.gifts) sp(gf.spr, gf.x, gf.y, 30, false, 1, gf.rot);
    // 썰매와 루돌프
    g.strokeStyle = '#d4a373'; g.lineWidth = 2; g.beginPath(); g.moveTo(c.sx + 30, c.sy - 4); g.lineTo(c.sx + 116, c.sy - 10); g.stroke();
    sp('deer', c.sx + 150, c.sy - 14 + Math.sin(c.t * 9) * 3, 58);
    sp('deer', c.sx + 100, c.sy - 10 + Math.sin(c.t * 9 + 1) * 3, 58);
    sp('sleigh', c.sx, c.sy, 96);
    sp('santa', c.sx - 6, c.sy - 26, 40);
    // 떨어질 자리 안내: 지금 떨어뜨리면 닿는 곳까지 점선 + 표시
    if (c.cool <= 0) {
      const gx = c.sx + 8;
      let land = CH_G - 8, inChim = false;
      for (const h of c.houses) {
        const cx = h.x + h.chim;
        if (gx > cx - 6 && gx < cx + 40) { land = Math.min(land, CH_G - h.h - 66); inChim = gx > cx + 2 && gx < cx + 32; }
        else if (gx > h.x - 4 && gx < h.x + h.w + 4) land = Math.min(land, CH_G - h.h - 26);
      }
      g.globalAlpha = .35;
      for (let y = c.sy + 30; y < land - 6; y += 14) rect(gx - 1, y, 3, 7, '#ffffff');
      g.globalAlpha = .6 + .3 * Math.sin(c.t * 10);
      const col = inChim ? '#06d6a0' : '#ff6b6b';
      rect(gx - 9, land - 2, 18, 4, col); rect(gx - 2, land - 9, 4, 4, col);
      g.globalAlpha = 1;
    }
    for (const f of c.snow) rect(f.x, f.y, 3, 3, 'rgba(255,255,255,.8)');
  },
  hud(c) {
    txt('점수 ' + fmt(c.score), 24, 30, 26, '#ffd166', 'left');
    bar(GW / 2 - 150, 20, 300, 16, c.time / 60, c.time < 10 ? '#e63946' : '#06d6a0');
    txt(Math.ceil(c.time) + '초', GW / 2, 50, 18, '#ffffff');
    if (c.combo > 1) txt('콤보 x' + c.combo, GW - 24, 30, 24, '#ff8fb1', 'right');
  },
};
function chDrop(c) {
  if (c.cool > 0 || c.gifts.length >= 3) return;
  c.cool = .3;
  c.gifts.push({ x: c.sx + 8, y: c.sy + 28, vx: -c.speed, vy: 30, prevY: c.sy + 28, rot: 0, spin: rnd(4, 7), spr: pick(GIFTS) });
  SND.throw();
}
function chMiss(c, gf, why) {
  gf.done = true; c.combo = 0;
  // 지붕(또는 땅)에 닿은 높이에서 튕기기
  c.junk.push({ x: gf.x, y: gf.y, vx: gf.vx + c.speed, vy: -Math.abs(gf.vy) * .4, rot: gf.rot, spin: -gf.spin, life: 1, floor: gf.y, spr: gf.spr });
  pop(c, gf.x, gf.y - 20, why, '#ff6b6b', 18);
  puff(c, gf.x, gf.y, '#ffffff', 12, 140);
  c.shake = 4; SND.bad();
}

// ---------------------------------------------------------------------
// 2. 선물 쌓기 타워
// ---------------------------------------------------------------------
const ST_BASE = GH - 70, ST_BH = 34;
const ST_COLORS = [['#e63946', '#ffd166'], ['#2fa860', '#e63946'], ['#3a86ff', '#ffffff'], ['#7b2cbf', '#ffd166'], ['#ffd166', '#e63946']];
function stMover(c) {
  const top = c.blocks[c.blocks.length - 1], left = c.blocks.length % 2 === 1;
  c.mv = { x: left ? 30 : GW - 30 - top.w, w: top.w, dir: left ? 1 : -1, col: c.blocks.length % 5 };
  c.mvSpeed = Math.min(760, 280 + c.blocks.length * 15);
}
function drawGiftBox(x, y, w, h, col, bow) {
  const [base, rib] = ST_COLORS[col];
  box(x, y, w, h, base);
  rect(x, y, w, 4, 'rgba(255,255,255,.25)');
  rect(x, y + h - 6, w, 6, 'rgba(0,0,0,.25)');
  rect(x + w / 2 - 6, y, 12, h, rib);
  rect(x, y + h / 2 - 3, w, 6, rib);
  if (bow) { box(x + w / 2 - 22, y - 14, 16, 10, rib); box(x + w / 2 + 6, y - 14, 16, 10, rib); box(x + w / 2 - 5, y - 10, 10, 8, rib); }
}
const stack = {
  id: 'stack', name: '선물 쌓기 타워', icon: 'giftGold', desc: '움직이는 선물을 딱 맞춰 높이 쌓아요',
  how: ['스페이스 / 클릭: 선물 내려놓기', '삐져나온 부분은 잘려서 떨어져요', '딱 맞추면 PERFECT! 3번 연속이면 다시 넓어져요', '완전히 빗나가면 끝!'],
  grades: [420, 260, 130],
  init(c) {
    Object.assign(c, { blocks: [{ x: GW / 2 - 120, w: 240, col: 0 }], debris: [], rings: [], streak: 0, cam: 0, camT: 0, stars: makeStars(90, GH),
      clouds: Array.from({ length: 10 }, (_, i) => ({ x: rnd(0, GW), y: 160 - i * 300, w: rnd(90, 170) })) });
    stMover(c);
  },
  update(c, dt) {
    c.cam += (c.camT - c.cam) * Math.min(1, dt * 6);
    if (c.mv && !c.ending) {
      c.mv.x += c.mv.dir * c.mvSpeed * dt;
      if (c.mv.x > GW - 30 - c.mv.w) { c.mv.x = GW - 30 - c.mv.w; c.mv.dir = -1; }
      if (c.mv.x < 30) { c.mv.x = 30; c.mv.dir = 1; }
    }
    for (const d of c.debris) { d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; }
    c.debris = c.debris.filter(d => d.y + c.cam < GH + 200);
    for (const r of c.rings) r.t += dt;
    c.rings = c.rings.filter(r => r.t < .5);
    for (const cl of c.clouds) { cl.x += dt * 14; if (cl.x > GW + 100) cl.x = -200; }
  },
  key(c, k, down) { if (down && (k === ' ' || k === 'enter' || k === 'arrowdown' || k === 's')) stDrop(c); },
  pointer(c, type) { if (type === 'down') stDrop(c); },
  draw(c) {
    const f = clamp(c.cam / 1800, 0, 1);
    sky(mix('#ff9fb8', '#060a2a', f), mix('#8fa8e8', '#26307a', f));
    stars(c.stars, c.t, f);
    for (const cl of c.clouds) {
      const y = cl.y + c.cam * .6;
      if (y < -60 || y > GH + 60) continue;
      g.globalAlpha = .8 - f * .4;
      rect(cl.x, y, cl.w, 20, '#ffffff'); rect(cl.x + 20, y - 12, cl.w - 50, 14, '#ffffff'); rect(cl.x + 10, y + 16, cl.w - 20, 6, '#dfe8f5');
      g.globalAlpha = 1;
    }
    g.save(); g.translate(0, c.cam * .35); mountains(0, ST_BASE + 40, 150, 520, '#5a6fb8', '#ffffff'); g.restore();
    g.save(); g.translate(0, c.cam);
    for (let i = 0; i < 12; i++) if (Math.abs(i * 90 + 40 - GW / 2) > 170) sp('tree', i * 90 + 40, ST_BASE - 20, 64);
    rect(0, ST_BASE, GW, 400, '#eef4ff'); rect(0, ST_BASE, GW, 4, '#ffffff');
    box(GW / 2 - 150, ST_BASE - 6, 300, 30, '#ffffff'); rect(GW / 2 - 150, ST_BASE + 16, 300, 8, '#c9d6ea');
    c.blocks.forEach((b, i) => drawGiftBox(b.x, ST_BASE - (i + 1) * ST_BH, b.w, ST_BH, b.col, false));
    if (c.mv) {
      const y = ST_BASE - (c.blocks.length + 1) * ST_BH;
      g.globalAlpha = .25;
      for (let yy = y + ST_BH; yy < ST_BASE - c.blocks.length * ST_BH; yy += 10) { rect(c.mv.x, yy, 2, 5, '#ffffff'); rect(c.mv.x + c.mv.w - 2, yy, 2, 5, '#ffffff'); }
      g.globalAlpha = 1;
      drawGiftBox(c.mv.x, y, c.mv.w, ST_BH, c.mv.col, true);
    }
    for (const d of c.debris) {
      g.save(); g.translate(d.x + d.w / 2, d.y + d.h / 2); g.rotate(d.rot);
      drawGiftBox(-d.w / 2, -d.h / 2, d.w, d.h, d.col, false);
      g.restore();
    }
    for (const r of c.rings) {
      const e = r.t / .5, pad = e * 30;
      g.globalAlpha = 1 - e; g.strokeStyle = '#ffffff'; g.lineWidth = 4;
      g.strokeRect(r.x - pad, r.y - pad, r.w + pad * 2, ST_BH + pad * 2);
      g.globalAlpha = 1;
    }
    g.restore();
  },
  hud(c) {
    txt('점수 ' + fmt(c.score), 24, 30, 26, '#ffd166', 'left');
    txt((c.blocks.length - 1) + '층', GW - 24, 30, 30, '#ffffff', 'right');
    if (c.streak > 1) txt('PERFECT 연속 x' + c.streak, GW / 2, 30, 22, '#fff3b0');
  },
};
function stDrop(c) {
  const m = c.mv;
  if (!m) return;
  const top = c.blocks[c.blocks.length - 1], y = ST_BASE - (c.blocks.length + 1) * ST_BH;
  const L = Math.max(m.x, top.x), R = Math.min(m.x + m.w, top.x + top.w);
  if (R - L <= 0) {
    c.debris.push({ x: m.x, y, w: m.w, h: ST_BH, vx: m.dir * 160, vy: -120, rot: 0, vr: m.dir * 3, col: m.col });
    c.mv = null; c.ending = 1.2; c.shake = 10;
    pop(c, GW / 2, y + c.cam - 30, '와르르!', '#ff6b6b', 34); SND.thud();
    return;
  }
  let block;
  if (Math.abs(m.x - top.x) <= 6) {
    c.streak++;
    let x = top.x, w = top.w;
    if (c.streak >= 3 && w < 260) { w = Math.min(260, w + 14); x -= 7; }
    block = { x, w, col: m.col };
    c.score += 10 + 5 * Math.min(c.streak, 6);
    c.rings.push({ x, y, w });
    pop(c, x + w / 2, y + c.cam - 26, 'PERFECT' + (c.streak > 1 ? ' x' + c.streak : ''), '#fff3b0', 26);
    SND.perfect(c.streak);
  } else {
    c.streak = 0;
    const piece = m.x < top.x ? { x: m.x, w: top.x - m.x } : { x: R, w: m.x + m.w - R };
    c.debris.push({ x: piece.x, y, w: piece.w, h: ST_BH, vx: (m.x < top.x ? -1 : 1) * 120, vy: -60, rot: 0, vr: (m.x < top.x ? -1 : 1) * 4, col: m.col });
    block = { x: L, w: R - L, col: m.col };
    c.score += 10;
    SND.good(0);
  }
  c.blocks.push(block);
  puff(c, block.x, y + c.cam + ST_BH, '#ffffff', 5, 90); puff(c, block.x + block.w, y + c.cam + ST_BH, '#ffffff', 5, 90);
  c.camT = Math.max(0, c.blocks.length * ST_BH - 250);
  stMover(c);
}

// ---------------------------------------------------------------------
// 3. 눈싸움
// ---------------------------------------------------------------------
const SB_SPOTS = [
  { x: 210, y: 268, s: .8 }, { x: 480, y: 262, s: .8 }, { x: 750, y: 268, s: .8 },
  { x: 330, y: 360, s: 1.15 }, { x: 640, y: 360, s: 1.15 },
];
function sbElfBox(sp_, e) {
  const s = sp_.s, rise = e.st === 'rise' ? e.t / .18 : e.st === 'down' ? 1 - e.t / .18 : 1;
  const feet = sp_.y - 10 * s + (1 - rise) * 64 * s;
  return { x: sp_.x, y: feet - 30 * s, w: 44 * s, h: 60 * s, feet };
}
const snowfight = {
  id: 'snowfight', name: '눈싸움', icon: 'elf', desc: '튀어나오는 엘프를 맞히고 날아오는 눈은 숨어서 피해요',
  how: ['마우스로 조준 · 클릭: 눈덩이 던지기', '스페이스(꾹) / 우클릭: 숨기 → 숨는 동안 눈덩이를 만들어요', '날아오는 눈덩이는 숨거나, 맞혀서 부숴요', '하트 3개 · 제한 시간 60초 · 금색 엘프는 300점!'],
  grades: [2600, 1500, 700],
  init(c) {
    Object.assign(c, { time: 60, hearts: 3, ammo: 6, reload: 0, duck: false, duckAmt: 0, combo: 0, spawnT: .8, shots: [], balls: [], splats: [], hand: 0,
      spots: SB_SPOTS.map(s => ({ ...s, elf: null })), mx: GW / 2, my: GH / 2,
      clouds: Array.from({ length: 5 }, (_, i) => ({ x: i * 220, y: rnd(30, 120), w: rnd(90, 150) })) });
  },
  update(c, dt) {
    const el = 60 - c.time;
    c.time -= dt;
    if (c.time <= 0 && !c.ending) { c.time = 0; c.ending = .8; }
    c.duckAmt = clamp(c.duckAmt + (c.duck ? 6 : -6) * dt, 0, 1);
    if (c.hand > 0) c.hand -= dt;
    if (c.duck && c.duckAmt > .8 && c.ammo < 6 && (c.reload += dt) >= .3) { c.reload = 0; c.ammo++; SND.click(); }
    for (const cl of c.clouds) { cl.x += dt * 10; if (cl.x > GW + 60) cl.x = -180; }
    // 엘프 나오기
    if (!c.ending && (c.spawnT -= dt) <= 0) {
      c.spawnT = Math.max(.42, 1.15 - el * .012) * rnd(.7, 1.3);
      const free = c.spots.filter(s => !s.elf);
      if (free.length) {
        const s = pick(free), gold = Math.random() < .08;
        s.elf = { st: 'rise', t: 0, gold, up: rnd(1, 2) * Math.max(.55, 1 - el / 110) * (gold ? .7 : 1),
          willThrow: !gold && Math.random() < Math.min(.8, .35 + el * .009), threw: false };
      }
    }
    for (const s of c.spots) {
      const e = s.elf;
      if (!e) continue;
      e.t += dt;
      if (e.st === 'rise' && e.t >= .18) { e.st = 'up'; e.t = 0; }
      else if (e.st === 'up') {
        if (e.willThrow && !e.threw && e.t > e.up * .55) {
          e.threw = true;
          c.balls.push({ x0: s.x, y0: sbElfBox(s, e).y - 20 * s.s, tx: rnd(300, 660), ty: rnd(300, 420), t: 0, dur: Math.max(.9, 1.4 - el * .006) });
          SND.throw();
        }
        if (e.t >= e.up) { e.st = 'down'; e.t = 0; }
      } else if ((e.st === 'down' && e.t >= .18) || (e.st === 'hit' && e.t >= .55)) s.elf = null;
    }
    // 내 눈덩이
    for (const sh of c.shots) {
      sh.t += dt / .28;
      if (sh.t < 1) continue;
      sh.done = true;
      let hit = false;
      for (const b of c.balls) {
        const p = sbBallPos(b);
        if (!b.done && Math.hypot(p.x - sh.tx, p.y - sh.ty) < p.r + 22) {
          b.done = true; hit = true; c.score += 30;
          pop(c, p.x, p.y - 20, '격추! +30', '#4cc9f0', 20); puff(c, p.x, p.y, '#ffffff', 18, 220); SND.good(2);
        }
      }
      if (!hit) for (const s of c.spots) {
        const e = s.elf;
        if (!e || e.st === 'hit' || e.st === 'down') continue;
        const bx = sbElfBox(s, e), top = Math.max(bx.y - bx.h / 2, 0);
        if (Math.abs(sh.tx - bx.x) < bx.w / 2 + 6 && sh.ty > top - 6 && sh.ty < s.y - 30 * s.s) {
          hit = true; e.st = 'hit'; e.t = 0; c.combo++;
          const pts = (e.gold ? 300 : 100) + (c.combo - 1) * 10;
          c.score += pts;
          pop(c, s.x, top - 16, '+' + pts, e.gold ? '#ffd166' : '#ffffff', e.gold ? 28 : 22);
          puff(c, sh.tx, sh.ty, '#ffffff', 20, 220); if (e.gold) puff(c, s.x, top, '#ffd166', 24, 260);
          SND.good(c.combo);
          break;
        }
      }
      if (!hit) { c.combo = 0; puff(c, sh.tx, sh.ty, '#ffffff', 8, 100, .4, 3); }
    }
    c.shots = c.shots.filter(s => !s.done);
    // 날아오는 눈덩이
    for (const b of c.balls) {
      if (b.done) continue;
      b.t += dt / b.dur;
      if (b.t < 1) continue;
      b.done = true;
      if (c.duckAmt > .6) { c.score += 10; pop(c, b.tx, GH - 120, '막았다! +10', '#06d6a0', 20); puff(c, b.tx, GH - 100, '#ffffff', 16, 200); SND.thud(); }
      else {
        c.hearts--; c.combo = 0; c.shake = 14;
        for (let i = 0; i < 5; i++) c.splats.push({ x: b.tx + rnd(-90, 90), y: b.ty + rnd(-70, 70), r: rnd(30, 70), life: 1.6 });
        SND.splat();
        if (c.hearts <= 0 && !c.ending) c.ending = .9;
      }
    }
    c.balls = c.balls.filter(b => !b.done);
    for (const s of c.splats) s.life -= dt;
    c.splats = c.splats.filter(s => s.life > 0);
  },
  key(c, k, down) { if (k === ' ' || k === 's' || k === 'arrowdown') c.duck = down; },
  pointer(c, type, x, y, btn) {
    if (type === 'move') { c.mx = x; c.my = y; return; }
    if (btn === 2) { c.duck = type === 'down'; return; }
    if (type !== 'down' || btn !== 0) return;
    if (c.duckAmt > .3) return;
    if (c.ammo <= 0) { pop(c, 150, GH - 90, '눈덩이 없음! 숨어서 만들어요', '#ff6b6b', 18); SND.bad(); return; }
    c.ammo--; c.hand = .2;
    c.shots.push({ sx: GW - 170, sy: GH - 40, tx: x, ty: y, t: 0 });
    SND.throw();
  },
  draw(c) {
    sky('#7fb0ea', '#e8f2ff');
    for (const cl of c.clouds) { rect(cl.x, cl.y, cl.w, 18, '#ffffff'); rect(cl.x + 18, cl.y - 10, cl.w - 44, 12, '#ffffff'); }
    mountains(0, 210, 90, 360, '#b8cdee', '#ffffff');
    for (let i = 0; i < 16; i++) sp('tree', i * 64 + 20, 196 + (i % 2) * 6, 44);
    rect(0, 214, GW, GH, '#eef4ff');
    for (let i = 0; i < 10; i++) rect(0, 230 + i * 34, GW, 2, 'rgba(160,185,225,.25)');
    const order = c.spots.slice().sort((a, b) => a.y - b.y);
    for (const s of order) {
      const e = s.elf, k = s.s;
      if (e) {
        const bx = sbElfBox(s, e);
        if (e.gold) { g.globalAlpha = .35 + .2 * Math.sin(c.t * 10); circle(s.x, bx.y, 34 * k, '#ffd166'); g.globalAlpha = 1; }
        const rot = e.st === 'hit' ? e.t * 12 : 0, dy = e.st === 'hit' ? e.t * e.t * 260 : 0;
        sp('elf', s.x, bx.y + dy, 56 * k, false, 1, rot);
        if (e.st === 'hit') for (let i = 0; i < 3; i++) { const a = c.t * 8 + i * 2.1; rect(s.x + Math.cos(a) * 22 * k, bx.y - 34 * k + Math.sin(a) * 6, 5, 5, '#ffd166'); }
        if (e.willThrow && !e.threw && e.st === 'up' && e.t > e.up * .2) {
          snowball(s.x + 20 * k, bx.y - 30 * k, 7 * k);
          if (Math.sin(c.t * 20) > 0) txt('!', s.x, bx.y - 52 * k, 26 * k, '#e63946');
        }
      }
      // 눈 벽
      const w = 128 * k, h = 42 * k, x = s.x - w / 2, y = s.y - 36 * k;
      rect(x - 3, y + 6, w + 6, h, K); rect(x + 6, y - 3, w - 12, 12, K);
      rect(x, y + 8, w, h - 4, '#ffffff'); rect(x + 9, y, w - 18, 12, '#ffffff');
      rect(x, y + h - 8, w, 6, '#c9d6ea');
      for (let i = 0; i < 4; i++) rect(x + 14 + i * w / 4, y + 14 + (i % 2) * 8, 8, 3, '#dfe8f5');
    }
    // 날아오는 눈덩이
    for (const b of c.balls) { const p = sbBallPos(b); snowball(p.x, p.y, p.r); if (b.t > .55) { g.globalAlpha = .5; g.strokeStyle = '#e63946'; g.lineWidth = 3; g.strokeRect(p.x - p.r - 8, p.y - p.r - 8, p.r * 2 + 16, p.r * 2 + 16); g.globalAlpha = 1; } }
    for (const sh of c.shots) {
      const t = Math.min(1, sh.t), x = lerp(sh.sx, sh.tx, t), y = lerp(sh.sy, sh.ty, t) - Math.sin(Math.PI * t) * 90;
      snowball(x, y, lerp(16, 6, t));
    }
    // 내 앞 눈벽 (숨으면 올라옴)
    const wy = GH - 46 - c.duckAmt * 230;
    rect(0, wy - 3, GW, GH, K);
    rect(0, wy, GW, GH, '#ffffff');
    for (let i = 0; i < GW; i += 40) rect(i, wy - 10 + Math.sin(i) * 3, 30, 12, '#ffffff');
    rect(0, wy + 26, GW, 8, '#dfe8f5');
    for (let i = 0; i < 18; i++) rect((i * 97) % GW, wy + 50 + (i % 4) * 30, 14, 4, '#dfe8f5');
    if (c.duckAmt > .5) txt(c.ammo < 6 ? '눈덩이 만드는 중...' : '눈덩이 가득!', GW / 2, wy + 90, 22, '#5a6fb8');
    if (c.duckAmt < .3) {
      const hy = GH - 30 - (c.hand > 0 ? 40 : 0);
      box(GW - 190, hy - 26, 60, 50, '#e63946'); rect(GW - 190, hy + 14, 60, 10, '#ffffff');
      if (c.ammo > 0 && c.hand <= 0) snowball(GW - 160, hy - 34, 14);
      // 조준점
      g.strokeStyle = K; g.lineWidth = 5; g.beginPath(); g.arc(c.mx, c.my, 16, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#e63946'; g.lineWidth = 3; g.beginPath(); g.arc(c.mx, c.my, 16, 0, Math.PI * 2); g.stroke();
      rect(c.mx - 24, c.my - 1.5, 14, 3, '#e63946'); rect(c.mx + 10, c.my - 1.5, 14, 3, '#e63946');
      rect(c.mx - 1.5, c.my - 24, 3, 14, '#e63946'); rect(c.mx - 1.5, c.my + 10, 3, 14, '#e63946');
    }
    for (const s of c.splats) {
      g.globalAlpha = Math.min(1, s.life);
      circle(s.x, s.y, s.r, '#ffffff'); circle(s.x + s.r * .6, s.y + s.r * .3, s.r * .5, '#ffffff'); circle(s.x - s.r * .5, s.y + s.r * .5, s.r * .4, '#eef4ff');
      rect(s.x - 4, s.y + s.r * .6, 8, s.r * (1.6 - s.life * .5), '#ffffff');
      g.globalAlpha = 1;
    }
  },
  hud(c) {
    txt('점수 ' + fmt(c.score), 24, 30, 26, '#ffd166', 'left');
    for (let i = 0; i < 3; i++) {
      const x = 28 + i * 34, y = 62, col = i < c.hearts ? '#e63946' : '#4a3d6b';
      rect(x - 2, y - 2, 28, 24, K); rect(x, y + 2, 10, 10, col); rect(x + 14, y + 2, 10, 10, col); rect(x + 2, y + 8, 20, 8, col); rect(x + 6, y + 14, 12, 4, col);
    }
    bar(GW / 2 - 150, 20, 300, 16, c.time / 60, c.time < 10 ? '#e63946' : '#06d6a0');
    txt(Math.ceil(c.time) + '초', GW / 2, 50, 18, '#ffffff');
    if (c.combo > 1) txt('콤보 x' + c.combo, GW - 24, 30, 24, '#ff8fb1', 'right');
    for (let i = 0; i < 6; i++) { if (i < c.ammo) snowball(36 + i * 30, GH - 26, 10); else circle(36 + i * 30, GH - 26, 10, 'rgba(27,20,36,.4)'); }
    if (c.t < 6) txt('스페이스(꾹) = 숨기 + 눈덩이 만들기', GW / 2, GH - 24, 18, '#ffffff');
  },
};
function sbBallPos(b) {
  const e = Math.min(1, b.t);
  return { x: lerp(b.x0, b.tx, e), y: lerp(b.y0, b.ty, e) - Math.sin(Math.PI * e) * 60, r: 6 + e * e * 70 };
}

// ---------------------------------------------------------------------
// 4. 루돌프 달리기
// ---------------------------------------------------------------------
const RN_G = 440, RN_X = 170;
const RN_OBS = {
  snowman: { w: 40, h: 60 },
  gifts:   { w: 58, h: 46 },
  ice:     { w: 42, h: 86 },
  ball:    { w: 34, h: 30, fly: true },
};
function rnSpawn(c) {
  const pool = ['snowman', 'snowman', 'gifts', 'ice'];
  if (c.dist > 2500) pool.push('ball', 'ball');
  const type = pick(pool), d = RN_OBS[type];
  const o = { type, x: GW + 60, w: d.w, h: d.h, y: d.fly ? RN_G - 64 - d.h : RN_G - d.h, spr: pick(GIFTS) };
  c.obs.push(o);
  if (c.dist > 5000 && type === 'snowman' && Math.random() < .4) c.obs.push({ ...o, x: o.x + 70 });
  if (Math.random() < .45) {
    const n = 5, peak = type === 'ball' ? RN_G - 40 : RN_G - d.h - 90;
    for (let i = 0; i < n; i++) { const f = i / (n - 1); c.coins.push({ x: o.x - 70 + f * (140 + d.w), y: lerp(RN_G - 40, peak, Math.sin(Math.PI * f)), got: false }); }
  }
  c.nextObs = rnd(380, 640) + c.speed * .45;
}
const runner = {
  id: 'runner', name: '루돌프 달리기', icon: 'deer', desc: '장애물을 뛰어넘고 동전을 모으며 멀리 달려요',
  how: ['스페이스 / W / ↑ / 클릭: 점프 (꾹 누르면 더 높이)', '공중에서 한 번 더 누르면 2단 점프!', 'S / ↓: 숙이기 (날아오는 눈덩이 피하기)', '한 번 부딪히면 끝 · 멀리 갈수록 빨라져요'],
  grades: [1500, 900, 400],
  init(c) {
    Object.assign(c, { y: RN_G, vy: 0, ground: true, jumps: 0, holding: false, holdT: 0, ducking: false, speed: 380, dist: 0, coinN: 0,
      obs: [], coins: [], nextObs: 600, dead: false, rot: 0, dust: 0, stars: makeStars(80, 260),
      flakes: Array.from({ length: 50 }, () => ({ x: rnd(0, GW), y: rnd(0, GH), v: rnd(.6, 1.4) })) });
  },
  update(c, dt) {
    if (!c.dead) {
      c.speed = Math.min(920, 380 + c.dist * .045);
      c.dist += c.speed * dt;
      c.score = Math.floor(c.dist / 10) + c.coinN * 10;
    }
    const spd = c.dead ? c.speed * Math.max(0, 1 - c.t) : c.speed;
    let gr = 2300;
    if (c.holding && c.vy < 0 && c.holdT < .22) { gr = 1100; c.holdT += dt; }
    if (c.ducking && !c.ground) gr = 5200;
    c.vy += gr * dt; c.y += c.vy * dt;
    if (c.y >= RN_G && !c.dead) {
      if (!c.ground) puff(c, RN_X, RN_G, '#ffffff', 6, 90, .4, 3);
      c.y = RN_G; c.vy = 0; c.ground = true; c.jumps = 0;
    }
    if (c.dead) { c.rot += dt * 8; return; }
    if (c.ground && (c.dust -= dt) <= 0) { c.dust = .08; c.parts.push({ x: RN_X - 20, y: RN_G - 4, vx: -rnd(60, 140), vy: -rnd(20, 60), life: .4, max: .4, color: '#ffffff', size: 4, grav: 200 }); }
    if ((c.nextObs -= spd * dt) <= 0) rnSpawn(c);
    for (const o of c.obs) o.x -= (spd + (o.type === 'ball' ? 140 : 0)) * dt;
    for (const k of c.coins) k.x -= spd * dt;
    c.obs = c.obs.filter(o => o.x + o.w > -40);
    c.coins = c.coins.filter(k => k.x > -40 && !k.got);
    for (const f of c.flakes) { f.x -= spd * f.v * .6 * dt; f.y += 40 * f.v * dt; if (f.x < 0) { f.x = GW; f.y = rnd(0, GH); } if (f.y > GH) f.y = 0; }
    // 충돌
    const hh = c.ducking && c.ground ? 34 : 60;
    const me = { x0: RN_X - 22, x1: RN_X + 24, y0: c.y - hh + 6, y1: c.y - 4 };
    for (const o of c.obs) {
      if (me.x1 > o.x + 5 && me.x0 < o.x + o.w - 5 && me.y1 > o.y + 5 && me.y0 < o.y + o.h - 3) {
        c.dead = true; c.vy = -520; c.ground = false; c.ending = 1.1; c.shake = 14; c.t = 0;
        pop(c, RN_X, c.y - 80, '쿵!', '#ff6b6b', 34); puff(c, RN_X + 20, c.y - 30, '#ffffff', 24, 240); SND.thud();
        return;
      }
    }
    for (const k of c.coins) {
      if (!k.got && Math.hypot(k.x - RN_X, k.y - (c.y - 30)) < 34) {
        k.got = true; c.coinN++;
        puff(c, k.x, k.y, '#ffd166', 8, 120, .4, 3); SND.coin();
      }
    }
  },
  key(c, k, down) {
    if (k === ' ' || k === 'w' || k === 'arrowup') { if (down) rnJump(c); else c.holding = false; }
    if (k === 's' || k === 'arrowdown') c.ducking = down;
  },
  pointer(c, type) { if (type === 'down') rnJump(c); else if (type === 'up') c.holding = false; },
  draw(c) {
    sky('#070b24', '#3b4fa0');
    stars(c.stars, c.t);
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = .13;
      const col = ['#06d6a0', '#4cc9f0', '#c77dff'][i];
      for (let x = 0; x < GW; x += 8) rect(x, 70 + i * 22 + Math.sin(x * .008 + c.t * .6 + i * 1.7) * 26, 8, 46, col);
      g.globalAlpha = 1;
    }
    circle(780, 80, 36, '#fff3b0'); circle(768, 72, 6, '#f1df8c');
    mountains(c.dist * .06, RN_G - 70, 140, 460, '#2a3a7a', '#dfe8f5');
    for (let i = -1; i < 16; i++) { const x = i * 70 - (c.dist * .3) % 70; pine(x, RN_G, 80 + (i * 29 % 26), '#1d2a63'); }
    rect(0, RN_G, GW, GH - RN_G, '#eef4ff'); rect(0, RN_G, GW, 5, '#c9d6ea');
    for (let i = 0; i < 22; i++) { const x = ((i * 48 - c.dist) % (GW + 48) + GW + 48) % (GW + 48) - 24; rect(x, RN_G + 16 + (i % 3) * 14, 12, 3, '#c9d6ea'); }
    // 동전
    for (const k of c.coins) sp('coin', k.x, k.y, 26 * Math.max(.2, Math.abs(Math.cos(c.t * 6 + k.x * .02))), false, 1 / Math.max(.2, Math.abs(Math.cos(c.t * 6 + k.x * .02))));
    // 장애물
    for (const o of c.obs) {
      if (o.type === 'snowman') sp('snowman', o.x + o.w / 2, o.y + o.h / 2 - 2, 66);
      else if (o.type === 'gifts') { sp(o.spr, o.x + 16, o.y + o.h - 15, 32); sp(GIFTS[(GIFTS.indexOf(o.spr) + 1) % 4], o.x + 42, o.y + o.h - 15, 32); sp(GIFTS[(GIFTS.indexOf(o.spr) + 2) % 4], o.x + 29, o.y + 15, 30); }
      else if (o.type === 'ice') {
        box(o.x, o.y, o.w, o.h, '#a9def9');
        rect(o.x + 6, o.y + 6, 6, o.h - 20, '#ffffff'); rect(o.x + o.w - 12, o.y + 10, 4, 22, '#dff4ff'); rect(o.x, o.y, o.w, 6, '#ffffff');
      } else {
        for (let i = 1; i < 5; i++) { g.globalAlpha = .5 - i * .1; rect(o.x + o.w / 2 + i * 14, o.y + o.h / 2 - 3, 12, 6, '#ffffff'); }
        g.globalAlpha = 1;
        snowball(o.x + o.w / 2, o.y + o.h / 2, 14);
      }
    }
    // 루돌프
    const bob = c.ground && !c.dead ? Math.abs(Math.sin(c.t * 18)) * 4 : 0;
    const hs = c.ducking && c.ground ? .6 : 1, dw = 78, dh = dw * hs;
    const cy = c.y - dh / 2 - bob + 6;
    const nose = { x: RN_X + 29, y: cy - 16 * hs };
    const gr = g.createRadialGradient(nose.x, nose.y, 2, nose.x, nose.y, 28);
    gr.addColorStop(0, 'rgba(255,70,90,.7)'); gr.addColorStop(1, 'rgba(255,70,90,0)');
    g.fillStyle = gr; g.fillRect(nose.x - 30, nose.y - 30, 60, 60);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(RN_X - 26, RN_G + 2, 52, 6);
    sp('deer', RN_X, cy, dw, false, hs, c.dead ? c.rot : 0);
    for (const f of c.flakes) rect(f.x, f.y, 6 * f.v, 2, 'rgba(255,255,255,.7)');
  },
  hud(c) {
    txt('점수 ' + fmt(c.score), 24, 30, 26, '#ffd166', 'left');
    txt(Math.floor(c.dist / 10) + 'm', GW / 2, 30, 28, '#ffffff');
    sp('coin', GW - 110, 30, 24); txt('x ' + c.coinN, GW - 24, 30, 24, '#ffd166', 'right');
    if (c.t < 5) txt('스페이스: 점프 (공중에서 한 번 더!) · S: 숙이기', GW / 2, GH - 30, 18, '#1b2559');
  },
};
function rnJump(c) {
  if (c.dead) return;
  if (c.ground) { c.vy = -790; c.ground = false; c.jumps = 1; c.holdT = 0; c.holding = true; SND.jump(); }
  else if (c.jumps < 2) { c.vy = -680; c.jumps = 2; c.holdT = 0; c.holding = true; puff(c, RN_X, c.y - 20, '#ffd166', 12, 150, .4, 3); tone(880, .08, 'triangle', .05); tone(1320, .1, 'triangle', .04, .05); }
}

const GAMES = [chimney, stack, snowfight, runner];

// ---------------------------------------------------------------------
// 미니게임 틀 (시작 화면 → 플레이 → 결과)
// ---------------------------------------------------------------------
function mg() { if (!S.mg) S.mg = { best: {}, cd: {} }; return S.mg; }
const cdLeft = id => Math.max(0, Math.ceil(((mg().cd[id] || 0) - Date.now()) / 1000));
const baseReward = () => Math.max(100, Math.round(incomePerMin()));

function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.min((innerWidth - 32) / GW, (innerHeight - 70) / GH);
  mgc.style.width = Math.round(GW * s) + 'px'; mgc.style.height = Math.round(GH * s) + 'px';
  mgc.width = Math.round(GW * s * dpr); mgc.height = Math.round(GH * s * dpr);
  scale = s * dpr;
}
function openGame(def) {
  if (cdLeft(def.id)) return;
  closeArcade();
  cur = { def, st: 'intro', t: 0, score: 0, parts: [], pops: [], shake: 0, flash: 0, ending: 0 };
  def.init(cur);
  document.getElementById('mgOverlay').classList.remove('hidden');
  fitCanvas();
  for (const k in keys) keys[k] = false;
}
function begin(c) {
  if (cdLeft(c.def.id)) return;
  Object.assign(c, { st: 'play', t: 0, score: 0, parts: [], pops: [], shake: 0, flash: 0, ending: 0 });
  c.def.init(c);
  SND.start();
}
function finish(c) {
  c.st = 'over'; c.t = 0;
  const d = c.def, sc = Math.floor(c.score);
  c.grade = sc >= d.grades[0] ? 'S' : sc >= d.grades[1] ? 'A' : sc >= d.grades[2] ? 'B' : 'C';
  c.reward = Math.round(baseReward() * MULT[c.grade]);
  c.final = sc;
  S.money += c.reward;   // 1분 수입 계산에는 안 넣어요 (보상이 부풀지 않게)
  const m = mg();
  c.newBest = sc > (m.best[d.id] || 0);
  if (c.newBest) m.best[d.id] = sc;
  m.cd[d.id] = Date.now() + COOLDOWN * 1000;
  if (window.fxEvent) fxEvent('minigame', { id: d.id, grade: c.grade });
  save();
  if (c.grade === 'S' || c.grade === 'A') sfx('discover'); else sfx('buy');
}
function closeGame() {
  cur = null;
  document.getElementById('mgOverlay').classList.add('hidden');
  openArcade();
}

function drawPanel(w, h) {
  g.fillStyle = 'rgba(5,8,24,.55)'; g.fillRect(0, 0, GW, GH);
  const x = GW / 2 - w / 2, y = GH / 2 - h / 2;
  rect(x - 6, y - 6, w + 12, h + 12, '#5b4691'); box(x, y, w, h, '#241a3a');
  return { x, y };
}
function drawIntro(c) {
  const d = c.def, { y } = drawPanel(620, 400);
  sp(d.icon, GW / 2, y + 52, 64);
  txt(d.name, GW / 2, y + 112, 40, '#ffd166');
  d.how.forEach((s, i) => txt(s, GW / 2, y + 162 + i * 32, 18, '#fff6e6'));
  txt(`S ${fmt(d.grades[0])}점 · A ${fmt(d.grades[1])}점 · B ${fmt(d.grades[2])}점`, GW / 2, y + 302, 16, '#b9a9d6');
  const best = mg().best[d.id];
  if (best) txt('최고 기록 ' + fmt(best), GW / 2, y + 326, 16, '#4cc9f0');
  if (Math.sin(c.t * 5) > -.3) txt('스페이스 / 클릭 → 시작!', GW / 2, y + 366, 24, '#06d6a0');
}
function drawOver(c) {
  const d = c.def, { y } = drawPanel(560, 380);
  txt(c.def.id === 'runner' || c.def.id === 'stack' || (c.hearts !== undefined && c.hearts <= 0) ? '게임 끝!' : '시간 끝!', GW / 2, y + 44, 32, '#ffffff');
  txt('점수 ' + fmt(c.final), GW / 2, y + 96, 40, '#ffd166');
  const pulse = 1 + Math.max(0, .5 - c.t) * 1.2 + Math.sin(c.t * 4) * .03;
  g.save(); g.translate(GW / 2, y + 186); g.scale(pulse, pulse);
  txt(c.grade, 0, 0, 110, GRADE_COLOR[c.grade]);
  g.restore();
  txt('보상 +$' + fmt(c.reward), GW / 2, y + 268, 30, '#06d6a0');
  txt(c.newBest ? '최고 기록 달성!' : '최고 기록 ' + fmt(mg().best[d.id] || 0), GW / 2, y + 306, 18, c.newBest ? '#ff8fb1' : '#b9a9d6');
  if (c.t > .6 && Math.sin(c.t * 5) > -.3) txt('스페이스 / 클릭 → 오락실로', GW / 2, y + 346, 20, '#fff6e6');
}

function frame(dt) {
  if (menuOpen && (menuTimer -= dt) <= 0) { menuTimer = .25; refreshArcade(); }
  const c = cur;
  if (!c) return;
  c.t += dt;
  if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 40);
  if (c.flash > 0) c.flash -= dt;
  if (c.st === 'play') {
    c.def.update(c, dt);
    if (c.ending > 0 && (c.ending -= dt) <= 0) finish(c);
  }
  for (const p of c.parts) { p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  c.parts = c.parts.filter(p => p.life > 0);
  for (const p of c.pops) { p.y -= 40 * dt; p.life -= dt * .9; }
  c.pops = c.pops.filter(p => p.life > 0);

  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.imageSmoothingEnabled = false;
  g.save();
  if (c.shake && !window.xNoShake) g.translate(rnd(-c.shake, c.shake), rnd(-c.shake, c.shake));
  c.def.draw(c);
  for (const p of c.parts) { g.globalAlpha = Math.max(0, p.life / p.max); rect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size, p.color); }
  g.globalAlpha = 1;
  for (const p of c.pops) { g.globalAlpha = Math.min(1, p.life * 2); txt(p.text, p.x, p.y, p.size, p.color); }
  g.globalAlpha = 1;
  g.restore();
  if (c.flash > 0) { g.globalAlpha = c.flash * 2; rect(0, 0, GW, GH, '#ffffff'); g.globalAlpha = 1; }
  if (c.st === 'play') c.def.hud(c);
  else if (c.st === 'intro') drawIntro(c);
  else drawOver(c);
}

// ---------------------------------------------------------------------
// 오락실 메뉴
// ---------------------------------------------------------------------
function openArcade() {
  menuOpen = true;
  for (const k in keys) keys[k] = false;
  document.getElementById('mgGrid').innerHTML = GAMES.map(d => `
    <div class="mgCard"><img src="${SPR[d.icon].url}" alt="">
      <div class="mgInfo"><b>${d.name}</b><small>${d.desc}</small><span id="mgBest_${d.id}"></span></div>
      <button class="btn" id="mgBtn_${d.id}">시작</button></div>`).join('');
  GAMES.forEach(d => document.getElementById('mgBtn_' + d.id).onclick = () => openGame(d));
  refreshArcade();
  document.getElementById('arcadeModal').classList.remove('hidden');
  sfx('place');
}
function closeArcade() { menuOpen = false; document.getElementById('arcadeModal').classList.add('hidden'); }
function refreshArcade() {
  const b = baseReward();
  document.getElementById('mgRewardInfo').innerHTML =
    `점수 등급에 따라 보상! <b>S $${fmt(b * 3)}</b> · A $${fmt(b * 2)} · B $${fmt(b * 1.2)} · C $${fmt(b * .5)}<br>(공장 1분 수입 기준 · 같은 게임은 ${COOLDOWN}초 뒤에 다시 할 수 있어요)`;
  for (const d of GAMES) {
    const left = cdLeft(d.id), btn = document.getElementById('mgBtn_' + d.id);
    if (!btn) continue;
    btn.disabled = left > 0;
    btn.textContent = left > 0 ? left + '초' : '시작';
    const best = mg().best[d.id];
    document.getElementById('mgBest_' + d.id).textContent = best ? '최고 기록 ' + fmt(best) : '아직 기록 없음';
  }
}
document.getElementById('arcadeClose').onclick = closeArcade;
document.getElementById('arcadeModal').onclick = e => { if (e.target.id === 'arcadeModal') closeArcade(); };

// ---------------------------------------------------------------------
// 입력
// ---------------------------------------------------------------------
function toGame(e) { const r = mgc.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * GW, y: (e.clientY - r.top) / r.height * GH }; }
mgc.addEventListener('contextmenu', e => e.preventDefault());
mgc.addEventListener('pointerdown', e => {
  if (!cur) return;
  e.preventDefault();
  mgc.setPointerCapture(e.pointerId);
  const p = toGame(e);
  if (cur.st === 'intro') { if (e.button === 0) begin(cur); }
  else if (cur.st === 'over') { if (cur.t > .6) closeGame(); }
  else if (!cur.ending && cur.def.pointer) cur.def.pointer(cur, 'down', p.x, p.y, e.button);
});
mgc.addEventListener('pointermove', e => { if (cur && cur.def.pointer) { const p = toGame(e); cur.def.pointer(cur, 'move', p.x, p.y, -1); } });
mgc.addEventListener('pointerup', e => { if (cur && cur.st === 'play' && cur.def.pointer) { const p = toGame(e); cur.def.pointer(cur, 'up', p.x, p.y, e.button); } });
window.addEventListener('resize', () => { if (cur) fitCanvas(); });

window.mgHandleKey = (e, down) => {
  const k = e.key.toLowerCase();
  if (cur) {
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
    if (!down) { if (cur.st === 'play' && cur.def.key) cur.def.key(cur, k, false); return true; }
    if (e.repeat) return true;
    if (k === 'escape') { closeGame(); return true; }
    if (cur.st === 'intro' && (k === ' ' || k === 'enter')) begin(cur);
    else if (cur.st === 'over' && (k === ' ' || k === 'enter') && cur.t > .6) closeGame();
    else if (cur.st === 'play' && !cur.ending && cur.def.key) cur.def.key(cur, k, true);
    return true;
  }
  if (menuOpen) {
    if (k === ' ') e.preventDefault();
    if (down && k === 'escape') closeArcade();
    return true;
  }
  return false;
};
window.mgFrame = frame;
window.mgCurrent = () => cur;
window.openArcade = openArcade;

// ---------------------------------------------------------------------
// 공장 세계 쪽: 오락실 건물
// ---------------------------------------------------------------------
window.inArcade = (x, y) => x >= AR.x0 && x < AR.x1 && y >= AR.y0 && y < AR.y1;
// 오락실 둘레와 공장에서 오락실까지 가는 길에는 트리를 안 심어요
window.inArcadeZone = (x, y) => (x >= AR.x0 - 1 && x < AR.x1 + 1 && y >= AR.y0 - 1 && y < AR.y1 + 1) || (x >= 24 && y >= AR.y0 && y < AR.y1);
window.nearArcade = () => mode === 'walk' && Math.hypot(SANTA.x - (AR.x0 + 1) * T, SANTA.y - (AR.y0 + 1) * T) < 92;
window.drawArcade = ts => {
  const c = ctx, x = AR.x0 * T, y = AR.y0 * T, w = 2 * T, h = 2 * T;
  const R = (a, b, cw, ch, col) => { c.fillStyle = col; c.fillRect(a, b, cw, ch); };
  R(x + 4, y + h - 4, w, 8, 'rgba(0,0,0,.18)');
  R(x + 2, y + 30, w - 4, h - 30, K); R(x + 5, y + 33, w - 10, h - 36, '#5a2a8a'); R(x + 5, y + 33, w - 10, 5, '#7b3fb8');
  // 줄무늬 차양 + 눈
  R(x - 2, y + 18, w + 4, 16, K);
  for (let i = 0; i < w; i += 12) { R(x + 1 + i, y + 21, 6, 10, '#e63946'); R(x + 7 + i, y + 21, 6, 10, '#ffffff'); }
  R(x - 3, y + 14, w + 6, 5, '#ffffff');
  // 간판
  const neon = ['#ff4d8d', '#4cc9f0', '#ffd166'][Math.floor(ts * 2) % 3];
  R(x + 8, y - 4, w - 16, 22, K); R(x + 11, y - 1, w - 22, 16, '#1a1230');
  c.save(); c.shadowColor = neon; c.shadowBlur = 10;
  c.font = `13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = neon; c.fillText('오락실', x + w / 2, y + 7);
  c.restore();
  // 전구
  for (let i = 0; i < 8; i++) R(x + 6 + i * 11.5, y + 36, 4, 4, (i + Math.floor(ts * 4)) % 2 ? '#ffd166' : '#ff4d8d');
  // 게임기 창문
  [x + 11, x + w - 35].forEach((wx, i) => {
    R(wx, y + 46, 24, 20, K);
    R(wx + 3, y + 49, 18, 14, ['#06d6a0', '#4cc9f0', '#ff4d8d', '#ffd166'][(Math.floor(ts * 3) + i) % 4]);
    R(wx + 6 + (Math.floor(ts * 6) + i * 3) % 10, y + 54, 3, 3, K);
  });
  // 문
  R(x + w / 2 - 12, y + h - 30, 24, 28, K); R(x + w / 2 - 9, y + h - 27, 18, 25, '#ffd166'); R(x + w / 2 - 9, y + h - 27, 18, 8, '#fff3b0');
  // 안내
  const near = window.nearArcade();
  const label = near ? 'E 키: 오락실 들어가기' : '오락실 (미니게임)';
  const ly = y - 20 + (near ? Math.sin(ts * 5) * 3 - 4 : 0);
  c.font = `${near ? 14 : 12}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 4; c.strokeStyle = K; c.strokeText(label, x + w / 2, ly);
  c.fillStyle = near ? '#ffd166' : '#ffffff'; c.fillText(label, x + w / 2, ly);
};
})();
