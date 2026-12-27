// 직업마다 다른 공격 모션
// k: 0 → 1 로 흘러가는 시간, a: 공격 방향, hand: 왼손/오른손 번갈아
// body: 몸이 움직이는 양 [x, y],  back: 캐릭터 뒤에 그림,  front: 앞에 그림
'use strict';
const ATTACK = (function () {
  const wave = k => Math.sin(Math.min(1, k) * Math.PI);
  const ease = k => 1 - (1 - Math.min(1, k)) ** 3;
  const dirv = a => [Math.cos(a), Math.sin(a)];
  // 무기 그림을 (cx, cy)에 spin 각도로
  let skin = null;   // 전설 무기를 들었으면 { key, icon, img } 를 drawChar 가 넣어 줌
  const weapon = (icon, col, cx, cy, spin) => {
    const s = skin && skin.icon === icon ? skin : null;
    ctx.drawImage(rotated(s ? s.key : icon + col, s ? s.img : getIcon(icon, col).c, angStep(spin)), Math.round(cx - 12), Math.round(cy - 12));
  };
  const held = (icon, col, x, y, a, dist, spin) => weapon(icon, col, x + Math.cos(a) * dist, y + Math.sin(a) * dist, spin);
  const blade = a => a + Math.PI / 4;   // 검·도끼·지팡이 그림은 오른쪽 위를 향해 있음
  const star = (x, y, r, col) => { pxLine(ctx, x - r, y, x + r, y, 2, col); pxLine(ctx, x, y - r, x, y + r, 2, col); pxDot(ctx, x, y, 3, '#ffffff'); };
  // 앞쪽(f)과 옆쪽(s)으로 떨어진 위치
  const at = (x, y, a, f, s = 0) => [x + Math.cos(a) * f - Math.sin(a) * s, y + Math.sin(a) * f + Math.cos(a) * s];

  return {
    setSkin: s => { skin = s; },
    tools: { wave, ease, dirv, weapon, held, blade, star, at },
    // 모험가: 작은 칼질
    novice: {
      body: (k, a) => dirv(a).map(v => v * wave(k) * 2),
      front(k, a, x, y, col) {
        const b = a - 1.1 + 2.2 * ease(k);
        held('sword', col, x, y, b, 8, blade(b));
        if (k > .2 && k < .8) pxSlash(ctx, x, y, 15, a - 1, b, col);
      },
    },
    // 전사: 옆으로 크게 휘두르기
    warrior: {
      body: (k, a) => dirv(a).map(v => v * wave(k) * 4),
      front(k, a, x, y, col) {
        const b = a - 2.1 + 4 * ease(k);
        held('sword', col, x, y, b, 11, blade(b));
        if (k > .12) pxSlash(ctx, x, y, 22, a - 1.9 + Math.max(0, k - .5) * 4, b, col);
      },
    },
    // 광전사: 뛰어올라 내려찍기
    berserk: {
      body: (k, a) => { const [c, s] = dirv(a); return [c * ease(k) * 4, s * ease(k) * 4 - wave(k * 1.6) * 9 * (k < .62 ? 1 : 0)]; },
      front(k, a, x, y, col) {
        const hit = k > .55;
        if (!hit) weapon('axe', col, x - Math.cos(a) * 4, y - 14 + k * 6, blade(-Math.PI / 2 - Math.cos(a) * .8));
        else {
          held('axe', col, x, y + 3, a, 12, blade(a + .5));
          const [hx, hy] = at(x, y + 7, a, 20), r = (k - .55) * 40;
          for (let i = 0; i < 7; i++) { const t = i * 0.9 + 0.3; pxLine(ctx, hx, hy, hx + Math.cos(t) * r, hy + Math.sin(t) * r * .5, 2, i % 2 ? col : '#3a2020'); }
          pxRing(ctx, hx, hy, r * .9, 2, '#ffd0a0', 2);
          star(hx, hy - 2, 7 - r * .2, col);
        }
      },
    },
    // 도적: 쌍단검 X자 베기
    rogue: {
      body: (k, a) => dirv(a).map(v => v * wave(k) * 6),
      back(k, a, x, y, col) {   // 잔상
        ctx.globalAlpha = .3; for (let i = 1; i <= 2; i++) pxDot(ctx, x - Math.cos(a) * i * 7, y - Math.sin(a) * i * 7, 7 - i * 2, col); ctx.globalAlpha = 1;
      },
      front(k, a, x, y, col, hand) {
        for (const s of [-1, 1]) { const [wx, wy] = at(x, y, a, 7 + wave(k + (s === (hand ? 1 : -1) ? .2 : 0)) * 9, s * 5 * (1 - k)); weapon('dagger', col, wx, wy, blade(a - s * .35)); }
        const l = ease(k * 1.6) * 9, [cx, cy] = at(x, y, a, 19);
        for (const s of [-1, 1]) { pxLine(ctx, cx - 7, cy - 7 * s, cx - 7 + l * 1.6, cy - 7 * s + l * 1.6 * s, 2, col); pxDot(ctx, cx - 7 + l * 1.6, cy - 7 * s + l * 1.6 * s, 3, '#ffffff'); }
      },
    },
    // 무투가: 좌우 번갈아 주먹 연타
    monk: {
      body: (k, a, hand) => { const [c, s] = dirv(a), side = (hand ? 1 : -1) * wave(k) * 2; return [c * wave(k) * 4 - s * side, s * wave(k) * 4 + c * side]; },
      front(k, a, x, y, col, hand) {
        const s = hand ? 4 : -4, reach = 6 + wave(k) * 14, [fx, fy] = at(x, y, a, reach, s);
        for (let i = 1; i <= 3; i++) { const [tx, ty] = at(x, y, a, reach - i * 4, s); ctx.globalAlpha = .6 - i * .15; pxDot(ctx, tx, ty, 6 - i, col); }
        ctx.globalAlpha = 1;
        weapon('fist', col, fx, fy, a);
        if (k > .35 && k < .8) { const [ix, iy] = at(x, y, a, 25, s); star(ix, iy, 6, col); pxRing(ctx, ix, iy, k * 11, 2, '#ffffff', 2); }
        const [ox, oy] = at(x, y, a, 3, -s); weapon('fist', col, ox, oy, a);
      },
    },
    // 궁수: 시위를 당겼다가 놓기
    archer: {
      body: (k, a) => dirv(a).map(v => v * -wave(k) * 2),
      front(k, a, x, y, col) {
        held('bow', col, x, y, a, 9, a);
        const pull = k < .35 ? 6 * (1 - k / .35) : Math.sin(k * 40) * 1.5 * (1 - k);
        const [tx, ty] = at(x, y, a, 6, -8), [bx, by] = at(x, y, a, 6, 8), [mx, my] = at(x, y, a, 6 - pull);
        pxLine(ctx, tx, ty, mx, my, 1, '#ffffff'); pxLine(ctx, mx, my, bx, by, 1, '#ffffff');
        if (k < .25) pxLine(ctx, mx, my, ...at(x, y, a, 17 - pull), 1, '#8a5a2e');
        else if (k < .7) for (const s of [-1, 1]) pxLine(ctx, ...at(x, y, a, 16, s * 2), ...at(x, y, a, 16 + k * 12, s * 9), 1, col);   // 바람 가르는 선
      },
    },
    // 총사: 반동, 총구 불꽃, 탄피
    gunner: {
      body: (k, a) => dirv(a).map(v => v * -(1 - ease(k)) * 4),
      front(k, a, x, y, col) {
        const up = Math.cos(a) >= 0 ? -1 : 1, kick = (1 - ease(k)) * .7 * up;
        held('gun', col, x, y, a, 9 - (1 - k) * 3, a + kick);
        const [mx, my] = at(x, y - 2, a, 17);
        if (k < .4) {
          const l = 12 * (1 - k);
          for (const s of [-.7, -.3, 0, .3, .7]) pxLine(ctx, mx, my, mx + Math.cos(a + s) * l * (s ? .7 : 1.4), my + Math.sin(a + s) * l * (s ? .7 : 1.4), 2, s ? '#ff9a3a' : '#ffd84a');
          pxDot(ctx, mx, my, 5, '#ffffff');
        }
        ctx.globalAlpha = .7 * (1 - k); for (let i = 0; i < 4; i++) pxDot(ctx, mx + Math.cos(a) * k * 8 + (i % 2) * 4 - 2, my - k * 12 - i * 2, 3 + i % 2, '#c8c8d0'); ctx.globalAlpha = 1;
        const [sx, sy] = at(x, y, a, 4 - k * 14); pxDot(ctx, sx, sy - 8 * wave(k) + k * 8, 2, '#ffd34d');
      },
    },
    // 화염술사: 지팡이 끝에 불꽃을 모아 던지기
    fire: {
      body: (k, a) => [0, -wave(k) * 3],
      front(k, a, x, y, col) {
        held('staff', col, x, y, a, 8 + wave(k) * 3, blade(a));
        const [tx, ty] = at(x, y, a, 16), r = 3 + wave(k) * 6;
        for (let i = 0; i < 9; i++) { const t = i * .7 + now * 14, h = (i % 3 + 1) * r * .5 * wave(k); pxDot(ctx, tx + Math.cos(t) * r * .6, ty + Math.sin(t) * r * .3 - h, 3 - (i % 3 > 1), ['#ffd84a', '#ff9a3a', '#e8401a'][i % 3]); }
        pxDot(ctx, tx, ty, 4, '#fff6c0');
        pxRing(ctx, x, y + 7, 4 + k * 12, 2, '#ff6a1a', 3, now * 6);
      },
    },
    // 빙결술사: 지팡이 앞에 눈 결정이 피어남
    ice: {
      body: (k, a) => dirv(a).map(v => v * wave(k) * 2),
      front(k, a, x, y, col) {
        held('staff', col, x, y, a, 8, blade(a));
        const [tx, ty] = at(x, y, a, 19), r = 3 + ease(k) * 8;
        for (let i = 0; i < 6; i++) {
          const t = i * Math.PI / 3 + k * 1.5, ex = tx + Math.cos(t) * r, ey = ty + Math.sin(t) * r;
          pxLine(ctx, tx, ty, ex, ey, 1, '#c8f4ff');
          for (const s of [-.8, .8]) pxLine(ctx, tx + Math.cos(t) * r * .6, ty + Math.sin(t) * r * .6, tx + Math.cos(t) * r * .6 + Math.cos(t + s) * r * .35, ty + Math.sin(t) * r * .6 + Math.sin(t + s) * r * .35, 1, col);
          pxDot(ctx, ex, ey, 2, '#ffffff');
        }
        pxDot(ctx, tx, ty, 3, '#ffffff');
      },
    },
    // 성직자: 지팡이를 높이 들면 빛의 십자가
    cleric: {
      body: (k) => [0, -wave(k) * 2],
      back(k, a, x, y, col) {
        ctx.globalAlpha = .55 * wave(k);
        ctx.fillStyle = col; ctx.fillRect(Math.round(x - 2), Math.round(y - 30), 5, 34); ctx.fillRect(Math.round(x - 11), Math.round(y - 20), 23, 5);
        ctx.globalAlpha = 1;
      },
      front(k, a, x, y, col) {
        const s = Math.cos(a) >= 0 ? 1 : -1;
        weapon('staff', col, x + s * 8, y - 5 - wave(k) * 7, blade(-Math.PI / 2));
        pxRing(ctx, x, y - 16, 4 + k * 5, 2, '#fff6b0', 3, now * 5);
        const [tx, ty] = at(x, y, a, 17); star(tx, ty, wave(k) * 7, col);
        for (let i = 0; i < 5; i++) pxDot(ctx, x + Math.cos(i * 2.2) * 13, y + 6 - ((k * 22 + i * 5) % 22), 2, i % 2 ? '#ffffff' : col);
      },
    },
    // 소환사: 발밑 마법진 + 정령이 돌다가 앞으로
    summon: {
      body: (k) => [0, -wave(k) * 2],
      back(k, a, x, y, col) {
        const fy = y + 8, r = 9 + wave(k) * 7;
        for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2 + now * 5; pxDot(ctx, x + Math.cos(t) * r, fy + Math.sin(t) * r * .4, i % 4 ? 1 : 3, i % 4 ? col : '#ffffff'); }
        for (let i = 0; i < 3; i++) { const t = i * 2.094 + now * 5, u = i * 2.094 + 2.094 + now * 5; pxLine(ctx, x + Math.cos(t) * r, fy + Math.sin(t) * r * .4, x + Math.cos(u) * r, fy + Math.sin(u) * r * .4, 1, col); }
      },
      front(k, a, x, y, col) {
        const [tx, ty] = at(x, y, a, 17), m = ease(k);
        for (let i = 0; i < 3; i++) {
          const t = i * 2.094 + k * 7, ox = x + Math.cos(t) * 14, oy = y + Math.sin(t) * 9;
          const px_ = ox + (tx - ox) * m, py_ = oy + (ty - oy) * m;
          pxDot(ctx, px_, py_, 5, col); pxDot(ctx, px_, py_, 2, '#ffffff');
        }
        if (k > .7) pxRing(ctx, tx, ty, (k - .7) * 30, 2, '#ffffff', 2);
      },
    },
  };
})();
