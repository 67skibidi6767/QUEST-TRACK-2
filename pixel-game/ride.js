// 코드로 여는 탈것(자전거·자동차·수상스키, 여럿이 타기)과 1-2 세계 관련 도우미
'use strict';

// ---------- 세계 ----------
const chLabel = ch => ch > 3 ? `제${ch - 3}-2서버` : `제${ch}서버`;
const levelCap = () => me && me.w2 ? MAX_LEVEL2 : MAX_LEVEL;
const worldNo = px => px >= World.W2 * 16 ? 2 : 1;                   // 지도에서 그 자리가 몇 번째 세계인지
const worldBox = n => n === 2 ? [World.W2, World.W - World.W2] : [0, World.W1];   // [왼쪽 끝 칸, 너비]
const home = () => me.world === 2 ? World.SPAWN2 : World.SPAWN;      // 쓰러지면 깨어나는 곳

// ---------- 탈것 ----------
// 코드 글자는 적지 않고 숫자(해시)만 적어 둠
const codeHash = s => { let h = 2166136261; for (const c of String(s).replace(/\s+/g, '')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const VEHICLES = {
  bike: { name: '자전거',   vehicle: true, seats: 2, speed: 150, code: 2874460609, info: '둘이 타기' },
  car:  { name: '자동차',   vehicle: true, seats: 4, speed: 220, code: 2432898973, info: '넷이 타기' },
  ski:  { name: '수상스키', vehicle: true, seats: 3, speed: 200, land: 60, water: true, code: 27976469, info: '셋이 타기 · 바다를 달림 (땅에서는 느려요)' },
};
Object.assign(MOUNTS, VEHICLES);
const isVehicle = id => Object.prototype.hasOwnProperty.call(VEHICLES, id);
const onWater = (x = me.x, y = me.y) => { const t = World.tileAt(state.map, x, y); return t === World.T.WATER || t === World.T.SHALLOW; };

function redeemCode(text) {
  const id = Object.keys(VEHICLES).find(k => VEHICLES[k].code === codeHash(text));
  if (!id) return sys('그런 코드는 없어요.');
  if (me.mounts.includes(id)) return sys('이미 가지고 있는 탈것이에요.');
  me.mounts.push(id); me.mount = id; SFX.play('rare');
  sys(`{star} ${VEHICLES[id].name}을(를) 얻었어! V 키로 타요.`); changed();
}
function vehicleSection() {
  const input = el('input', { maxLength: 20, placeholder: '탈것 코드' });
  const use = () => { redeemCode(input.value); input.value = ''; };
  input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') use(); };
  return [el('h3', { textContent: '특별한 탈것 (코드로 열기)' }),
    el('p', { textContent: '여럿이 탈 수 있어요. 친구가 타고 있으면 옆에 가서 E, 내릴 때도 E.' }),
    row(input, btn('코드 입력', use)),
    Object.entries(VEHICLES).map(([id, v]) => me.mounts.includes(id)
      ? row(info(v.name, v.info), btn(me.mount === id ? '선택됨' : '선택', () => { if (me.riding && onWater()) return sys('땅 가까이에서 바꿔 줘.'); me.mount = id; changed(); }, me.mount === id ? 'green' : ''))
      : row(info('???', '코드가 있어야 열려요', '#8a82a0')))];
}

// ---------- 같이 타기 ----------
// me.seat = 내가 얻어 탄 사람의 접속 번호 (0 이면 안 탐)
const passengersOf = id => [...(me.seat === id ? [NET.id] : []), ...[...NET.others.values()].filter(o => o.ride === id).map(o => o.id)].sort((a, b) => a - b);
function boardable() {
  if (!NET.on || me.dead || me.seat || me.riding || tower || raid) return null;
  return [...NET.others.values()].find(o => isVehicle(o.mount) && !o.dead && Math.hypot(o.rx - me.x, o.ry - me.y) < 40 && passengersOf(o.id).length < VEHICLES[o.mount].seats - 1) || null;
}
function boardSeat() {
  const o = boardable(); if (!o) return false;
  me.seat = o.id; me.fishing = null; SFX.play('dash'); sys(`${o.name}님의 ${VEHICLES[o.mount].name}에 탔어요! (E 또는 V 로 내리기)`);
  return true;
}
function leaveSeat() {
  if (!me.seat) return false;
  me.seat = 0;
  return true;
}
function updateRide() {
  if (me.seat) {
    const o = NET.others.get(me.seat);
    if (!o || !isVehicle(o.mount) || o.dead || me.dead || tower || raid || passengersOf(o.id).indexOf(NET.id) >= VEHICLES[o.mount].seats - 1) me.seat = 0;
    else { me.x = o.rx; me.y = o.ry; me.dir = o.dir; me.riding = false; }
  }
  // 물 위에서 탈것이 없어지면 가장 가까운 땅으로
  if (!me.seat && !(me.riding && me.mount === 'ski') && !me.dead && World.tileAt(state.map, me.x, me.y) === World.T.WATER) {
    for (let r = 8; r < 900; r += 8) for (let a = 0; a < 24; a++) {
      const x = me.x + Math.cos(a / 24 * Math.PI * 2) * r, y = me.y + Math.sin(a / 24 * Math.PI * 2) * r;
      if (worldNo(x) === worldNo(me.x) && canStand(x, y)) { me.x = x; me.y = y; return; }
    }
    Object.assign(me, { x: home().x, y: home().y });
  }
}

// ---------- 그림 ----------
const SEATS = { bike: [[1, -10], [-9, -9]], car: [[9, -8], [0, -8], [-9, -8], [-17, -8]], ski: [[5, -7], [-5, -7], [-15, -7]] };
function vehicleBody(id, x, y, f, moving) {
  const X = Math.round(x), Y = Math.round(y);
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? X + dx : X - dx - w, Y + dy, w, h); };
  const wheel = (dx, dy, r) => {
    const cx = X + dx * f, cy = Y + dy, a = moving ? now * 14 * f : 0;
    pxDot(ctx, cx, cy, r * 2 + 2, OUT); pxDot(ctx, cx, cy, r * 2 - 2, '#c8ccd8'); pxDot(ctx, cx, cy, Math.max(2, r - 1), OUT);
    for (let i = 0; i < 2; i++) pxLine(ctx, cx - Math.cos(a + i * 1.57) * (r - 1), cy - Math.sin(a + i * 1.57) * (r - 1), cx + Math.cos(a + i * 1.57) * (r - 1), cy + Math.sin(a + i * 1.57) * (r - 1), 1, '#6a6a7a');
  };
  if (id === 'bike') {
    wheel(-10, -2, 5); wheel(10, -2, 5);
    const L = (a, b, c, d, col) => pxLine(ctx, X + a * f, Y + b, X + c * f, Y + d, 2, col);
    L(-10, -2, -3, -9, '#e8414f'); L(-3, -9, 7, -9, '#e8414f'); L(7, -9, 0, -2, '#e8414f'); L(0, -2, -10, -2, '#e8414f'); L(10, -2, 6, -13, '#e8414f');
    R(3, -15, 6, 2, OUT); R(-9, -10, 8, 2, OUT); R(-1, -3, 3, 3, '#ffd84a');
  } else if (id === 'car') {
    R(-23, -9, 47, 10, OUT); R(-22, -8, 45, 8, '#3a7ad8'); R(-22, -8, 45, 2, '#7ab0f4');
    R(12, -15, 2, 7, OUT); R(14, -13, 2, 5, '#bfe8ff'); R(-22, -11, 4, 3, OUT); R(-21, -10, 3, 2, '#2a5ab0');
    R(21, -6, 3, 3, '#ffe04a'); R(-23, -6, 2, 3, '#ff4a4a');
    wheel(-13, 1, 4); wheel(14, 1, 4);
  } else {
    R(-24, -5, 46, 6, OUT); R(-23, -4, 44, 4, '#f4f4ff'); R(-23, -2, 44, 2, '#e8414f');
    R(20, -7, 6, 5, OUT); R(20, -6, 4, 3, '#f4f4ff'); R(9, -10, 3, 7, OUT); R(10, -9, 1, 5, '#8a92a8'); R(7, -11, 7, 2, OUT);
    if (moving) for (let i = 0; i < 12; i++) { const k = (now * 2 + i / 12) % 1; R(-26 - k * 26, -1 + Math.sin(i * 5) * 4 - k * 3, 5 - k * 3, 2, onWater(x, y) ? '#ffffff' : '#d8c8a8'); }
  }
}
// 운전자와 함께 탄 사람들을 한 번에 그림 (driver: me 또는 다른 사람)
function drawRidden(driver, mount, x, y) {
  const f = driver.dir === 1 ? -1 : 1, v = VEHICLES[mount], id = driver === me ? NET.id : driver.id;
  const riders = [driver, ...passengersOf(id).slice(0, v.seats - 1).map(pid => pid === NET.id ? me : NET.others.get(pid)).filter(Boolean)];
  const draw = () => {
    for (let i = riders.length - 1; i >= 0; i--) {
      const o = riders[i], [dx, dy] = SEATS[mount][i];
      drawChar(o.job, o.adv, x + dx * f, y + dy, driver.dir, 0, 0, o.dead ? .35 : 1, false, 0, 0, 0, o === me ? parseLook(lookKey(me.look)) : parseLook(o.look));
    }
  };
  if (mount === 'bike') { vehicleBody(mount, x, y, f, driver.mv); draw(); }
  else { draw(); vehicleBody(mount, x, y, f, driver.mv); }
}
