// 새싹마을 광장 꾸미기: 무늬 바닥, 분수, 집, 가로등, 가게, 낮과 밤
'use strict';
const PLAZA = (function () {
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const box = (g, x, y, w, h, c) => { R(g, x, y, w, h, OUT); R(g, x + 1, y + 1, w - 2, h - 2, c); };
  const make = (w, h, fn) => { const c = canvas(w, h); fn(c.getContext('2d'), World.rng(w * 7 + h)); return c; };

  // ---------- 바닥: 분수를 중심으로 한 원형 돌 무늬 ----------
  const P = World.PLAZA, FW = (P.x1 - P.x0 + 1) * 16, FH = (P.y1 - P.y0 + 1) * 16;
  const floor = make(FW, FH, (g, r) => {
    const cx = 121 * 16 - P.x0 * 16, cy = 88.5 * 16 - P.y0 * 16;
    for (let y = 0; y < FH; y += 2) for (let x = 0; x < FW; x += 2) {
      const d = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
      let c;
      if (d < 86) { const ring = d / 12 | 0, seg = Math.floor((a + Math.PI) / (Math.PI / (6 + ring * 2)) + ring * .5);
        c = d % 12 < 2 ? '#8a7f72' : (ring + seg) % 2 ? '#d9cbb0' : '#c9b898'; if (ring === 3) c = d % 12 < 2 ? '#7a4a3a' : seg % 2 ? '#c4785a' : '#b0684c'; }
      else { const row = y / 8 | 0, bx = (x + (row % 2) * 8) % 16; c = y % 8 < 2 || bx < 2 ? '#918c98' : ((x + (row % 2) * 8) / 16 + row) % 3 < 1 ? '#c2bec8' : '#b4b0bc'; }
      R(g, x, y, 2, 2, c);
    }
    for (let i = 0; i < 500; i++) R(g, r() * FW | 0, r() * FH | 0, 1, 1, r() < .5 ? '#ffffff55' : '#00000022');
    // 가장자리 테두리와 별 무늬
    R(g, 0, 0, FW, 4, '#7a6a8a'); R(g, 0, FH - 4, FW, 4, '#7a6a8a'); R(g, 0, 0, 4, FH, '#7a6a8a'); R(g, FW - 4, 0, 4, FH, '#7a6a8a');
    for (let x = 8; x < FW; x += 16) { R(g, x - 1, 1, 2, 2, '#ffd84a'); R(g, x - 1, FH - 3, 2, 2, '#ffd84a'); }
  });

  // ---------- 집 ----------
  const house = (w, h, roof, roofD, wall) => make(w, h + 14, g => {
    const top = 14, rh = Math.round(h * .48);
    box(g, 4, top + rh - 2, w - 8, h - rh + 2, wall);
    for (let x = 6; x < w - 6; x += 18) R(g, x, top + rh, 2, h - rh - 2, '#7a5030');
    R(g, 5, top + h - 7, w - 10, 6, '#8d8c98'); for (let x = 8; x < w - 8; x += 9) R(g, x, top + h - 7, 1, 6, '#6a6a78');
    box(g, w - 26, 2, 11, 20, '#a85a4a'); R(g, w - 27, 1, 13, 3, OUT);
    for (let i = 0; i < rh; i++) { const inset = Math.max(0, 9 - i); R(g, inset, top + i, w - inset * 2, 1, i % 5 === 4 ? roofD : roof);
      if (i % 5 !== 4) for (let x = inset + ((i / 5 | 0) % 2) * 5 + 4; x < w - inset; x += 10) R(g, x, top + i, 1, 1, roofD);
      R(g, inset, top + i, 1, 1, OUT); R(g, w - inset - 1, top + i, 1, 1, OUT); }
    R(g, 9, top, w - 18, 2, OUT); R(g, 0, top + rh, w, 2, OUT); R(g, 10, top + 2, w - 20, 1, '#ffffff66');
    const dx = (w >> 1) - 8, dy = top + h - 22;
    box(g, dx, dy, 16, 22, '#6a3f22'); R(g, dx + 3, dy + 3, 4, 8, '#8a5a32'); R(g, dx + 9, dy + 3, 4, 8, '#8a5a32'); R(g, dx + 11, dy + 13, 2, 2, '#ffd84a');
    for (const wx of [12, w - 27]) { box(g, wx, top + rh + 6, 15, 14, '#8ad8ff'); R(g, wx + 7, top + rh + 7, 1, 12, OUT); R(g, wx + 1, top + rh + 12, 13, 1, OUT); R(g, wx + 2, top + rh + 8, 3, 2, '#ffffff');
      box(g, wx - 1, top + rh + 19, 17, 5, '#8a5a2e'); for (let i = 1; i < 15; i += 3) R(g, wx + i, top + rh + 17, 2, 3, ['#ff6a8a', '#ffe04a', '#ffffff'][i % 9 / 3 | 0]); }
  });
  const HOUSES = [house(112, 80, '#c4463a', '#8e2e26', '#efe0c0'), house(112, 80, '#3a6ac4', '#26448e', '#efe0c0'),
                  house(96, 64, '#3e9a48', '#26682e', '#e8d4b0'), house(96, 64, '#8a4ac4', '#5a2e8e', '#e8d4b0')];

  // ---------- 소품 ----------
  const lamp = make(12, 34, g => { box(g, 4, 10, 4, 22, '#4a4a5a'); box(g, 2, 30, 8, 4, '#6a6a7a'); box(g, 1, 1, 10, 11, '#ffe890'); R(g, 0, 0, 12, 3, OUT); R(g, 4, 4, 3, 4, '#ffffff'); });
  const bench = make(30, 16, g => { box(g, 1, 1, 28, 6, '#b57c45'); box(g, 0, 7, 30, 5, '#8a5a2e'); box(g, 3, 11, 4, 5, '#4a4a5a'); box(g, 23, 11, 4, 5, '#4a4a5a'); });
  const flowerbed = make(32, 14, (g, r) => { box(g, 0, 4, 32, 10, '#8a8a98'); R(g, 2, 6, 28, 4, '#3e8a3a'); for (let i = 0; i < 16; i++) { const x = 2 + r() * 27 | 0, y = 2 + r() * 6 | 0, c = ['#ff6a8a', '#ffe04a', '#ffffff', '#c08aff'][i % 4]; R(g, x - 1, y, 3, 1, c); R(g, x, y - 1, 1, 3, c); R(g, x, y, 1, 1, '#ffb020'); } });
  const banner = c => make(14, 40, g => { box(g, 1, 0, 3, 40, '#b9c0cc'); box(g, 3, 3, 11, 22, c); R(g, 7, 9, 3, 7, '#ffd84a'); R(g, 5, 11, 7, 3, '#ffd84a'); R(g, 6, 22, 5, 4, '#00000000'); });
  const BANNERS = [banner('#c4463a'), banner('#3a6ac4')];
  const stall = (c1, c2) => make(40, 36, g => { box(g, 3, 8, 3, 26, '#7a5030'); box(g, 34, 8, 3, 26, '#7a5030'); for (let x = 0; x < 40; x++) R(g, x, 2, 1, 10 + (x % 8 < 4 ? 2 : 0), (x / 8 | 0) % 2 ? c1 : c2); R(g, 0, 1, 40, 2, OUT); R(g, 0, 8, 40, 1, '#00000033'); });
  const STALL = { shop: stall('#e8414f', '#fff0d0'), daily: stall('#f0b43c', '#fff0d0'), healer: stall('#ff9ac8', '#ffffff'), keeper: stall('#5a8a4a', '#e8e0c0'), smith: stall('#4a4a5a', '#8a8a98'), sailor: stall('#3a8ac8', '#ffffff') };
  const anvil = make(16, 12, g => { box(g, 1, 0, 14, 5, '#8a8a9a'); box(g, 5, 4, 6, 4, '#6a6a7a'); box(g, 2, 7, 12, 5, '#5a5a6a'); });
  const crates = make(24, 18, g => { box(g, 0, 6, 12, 12, '#b57c45'); box(g, 11, 8, 11, 10, '#c89050'); box(g, 6, 0, 11, 9, '#a86c38'); R(g, 2, 11, 8, 1, '#7a4a24'); R(g, 13, 12, 7, 1, '#7a4a24'); });
  const board = make(24, 24, g => { box(g, 2, 12, 3, 12, '#7a5030'); box(g, 19, 12, 3, 12, '#7a5030'); box(g, 0, 2, 24, 15, '#a86c38'); box(g, 3, 5, 7, 8, '#ffffff'); box(g, 12, 4, 8, 6, '#fff0b0'); R(g, 4, 7, 4, 1, '#6a7280'); R(g, 4, 9, 4, 1, '#6a7280'); });

  function fountain(t) {
    const c = canvas(64, 60), g = c.getContext('2d');
    const oval = (cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); R(g, 32 - w, cy + y, w * 2, 1, col); } };
    oval(43, 31, 16, OUT); oval(43, 30, 15, '#c8c4d8'); oval(40, 30, 14, '#e8e4f4'); oval(41, 26, 11, OUT); oval(41, 25, 10, '#3b8fd9'); oval(43, 22, 7, '#56a8ea');
    for (let i = 0; i < 12; i++) { const x = 10 + (i * 17 + Math.floor(t * 8) * 5) % 44, y = 36 + (i * 7) % 11; R(g, x, y, 3, 1, '#c8f0ff'); }
    box(g, 27, 18, 10, 24, '#d8d4e8'); oval(20, 13, 5, OUT); oval(19, 12, 4, '#e8e4f4'); oval(19, 9, 2, '#56a8ea'); box(g, 29, 8, 6, 11, '#d8d4e8'); box(g, 28, 3, 8, 7, '#ffd84a'); R(g, 30, 5, 2, 2, '#ffffff');
    for (let i = 0; i < 28; i++) { const k = (t * 1.3 + i * .137) % 1, side = i % 2 ? 1 : -1, sp = 8 + i % 5 * 4;
      R(g, Math.round(32 + side * sp * k), Math.round(9 - 20 * k * (1 - k) + 30 * k * k), 2, 2, i % 3 ? '#a8e4ff' : '#ffffff'); }
    return c;
  }

  // ---------- 낮과 밤 (8분이 하루) ----------
  const darkness = () => { const k = (Date.now() / 480000) % 1; return Math.max(0, Math.min(1, -Math.sin(k * Math.PI * 2) * 2)) * .42; };
  function glow(x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.3);
    g.addColorStop(0, `rgba(255,190,80,${a * .34})`); g.addColorStop(.45, `rgba(255,170,60,${a * .14})`); g.addColorStop(1, 'rgba(255,160,50,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6); ctx.globalCompositeOperation = 'source-over';
  }

  return {
    darkness,
    floor(vis) { if (vis(P.x0 * 16 + FW / 2, P.y0 * 16 + FH / 2, 320)) ctx.drawImage(floor, P.x0 * 16, P.y0 * 16); },
    entities(ents, vis) {
      let hn = 0;
      for (const p of World.PROPS) {
        const x = p.x * 16, y = p.y * 16, w = p.w * 16, h = p.h * 16, idx = p.k === 'house' ? hn++ : 0;
        if (!vis(x + w / 2, y + h / 2, 140)) continue;
        const bottom = y + h, put = (img, dy = 0) => ents.push([bottom + dy, () => ctx.drawImage(img, Math.round(x + w / 2 - img.width / 2), bottom - img.height)]);
        if (p.k === 'house') { put(HOUSES[idx], -2); if (Math.random() < .06) parts.push({ x: x + w - 20, y: y - 12, vx: rand(2, 10), vy: -38, life: 1.1, col: '#d8d8e0', s: 2 }); }
        else if (p.k === 'fountain') ents.push([bottom - 4, () => ctx.drawImage(fountain(now), x, bottom - 60)]);
        else if (p.k === 'lamp') put(lamp);
        else if (p.k === 'tree') put(DECO[World.T.TREE][(p.x + p.y) % 3]);
        else if (p.k === 'bench') put(bench);
        else if (p.k === 'flowers') put(flowerbed, -6);
        else if (p.k === 'banner') put(BANNERS[p.x % 2]);
      }
      for (const n of World.NPCS) if (STALL[n.id] && vis(n.x, n.y)) {
        ents.push([n.y - 12, () => ctx.drawImage(STALL[n.id], n.x - 20, n.y - 32)]);
        const extra = n.id === 'smith' ? anvil : n.id === 'keeper' || n.id === 'sailor' || n.id === 'shop' ? crates : n.id === 'daily' ? board : null;
        if (extra) ents.push([n.y - 1, () => ctx.drawImage(extra, n.x + 12, n.y - extra.height)]);
        if (n.id === 'smith' && Math.random() < .08) parts.push({ x: n.x + 20, y: n.y - 12, vx: rand(-25, 25), vy: rand(-45, -15), life: .4, col: '#ffb02a', s: 1 });
      }
    },
    night(vis) {
      const d = darkness(), t = World.TOWN;
      // 나비
      if (d < .1) for (let i = 0; i < 6; i++) { const x = (109 + i * 4.3) * 16 + Math.sin(now * .7 + i * 2) * 30, y = (86 + (i * 5) % 12) * 16 + Math.cos(now * .9 + i) * 24;
        if (vis(x, y)) { const f = Math.floor(now * 8 + i) % 2 ? 3 : 1, c = ['#ff8ac8', '#ffe04a', '#8ae8ff'][i % 3]; ctx.fillStyle = c; ctx.fillRect(x - f, y, f, 2); ctx.fillRect(x + 1, y, f, 2); ctx.fillStyle = OUT; ctx.fillRect(x, y, 1, 3); } }
      if (d <= 0) return;
      ctx.fillStyle = `rgba(16,12,60,${d})`; ctx.fillRect(camX - 2, camY - 2, VW + 4, VH + 4);
      const k = d / .42;
      for (const p of World.PROPS) { const x = (p.x + p.w / 2) * 16, y = (p.y + p.h) * 16;
        if (!vis(x, y, 100)) continue;
        if (p.k === 'lamp') glow(x, y - 28, 46, k); else if (p.k === 'house') { glow(x - 25, y - 20, 22, k); glow(x + 25, y - 20, 22, k); } else if (p.k === 'fountain') glow(x, y - 26, 40, k * .6); }
      if (playing) glow(me.x, me.y - 8, 34, k * .7);
    },
  };
})();
