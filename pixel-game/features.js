// 거래, 결투, 펫, 탈것, 낚시, 채집, 제작, 시련의 탑, 랭킹, 감정표현
'use strict';
Object.assign(STACK, {
  herb:  { name: '약초',        type: 'mat', price: 8,   icon: 'herb', col: '#5fd068' },
  ore:   { name: '광석',        type: 'mat', price: 12,  icon: 'gem',  col: '#a8a8c0' },
  fish1: { name: '피라미',      type: 'mat', price: 15,  icon: 'fish', col: '#8ac8e8' },
  fish2: { name: '무지개 송어', type: 'mat', price: 60,  icon: 'fish', col: '#ff9ac0' },
  fish3: { name: '황금 잉어',   type: 'mat', price: 600, icon: 'fish', col: '#ffd84a' },
  grill: { name: '생선구이',    type: 'use', hp: .5, food: 1.1, min: 5,  price: 80,   icon: 'fish', col: '#c87a3a' },
  stew:  { name: '모험가 스튜', type: 'use', hp: 1,  food: 1.2, min: 10, price: 500,  icon: 'potion', col: '#e8803a' },
  egg:   { name: '펫 알',       type: 'use', price: 3000, icon: 'egg', col: '#ffe8b0' },
});
ICON_ROWS.herb = ['', '', '', '.......OO.......', '..OOO.OLLO.OOO..', '.OLLLOOLLOOLLLO.', '.OLWLLOLLOLLWLO.', '..OLLLOLLOLLLO..', '...OOLLLLLLOO...', '.....OOLLOO.....', '......OBBO......', '.....OBBBBO.....', '.....OOOOOO.....'];
ICON_ROWS.fish = ['', '', '', '', '.....OOOOO......', '.O..OLLLLLOO....', 'OLOOLLLLLLLLO...', 'OLLOLLLLLLWOLO..', 'OLLLLLLLLLLLLO..', 'OLOOLLWWWWLLO...', '.O..OOLLLLOO....', '......OOOO......'];
ICON_ROWS.egg = ['', '', '......OOOO......', '.....OLLLLO.....', '....OLWLLLLO....', '...OLWLLAALLO...', '...OLLLLAALLO...', '..OLLAALLLLLLO..', '..OLLAALLLLLLO..', '..OLLLLLLLAALO..', '...OLLLLLLLLO...', '....OOLLLLOO....', '......OOOO......'];

// =====================================================================
// 펫
// =====================================================================
const PETS = {
  chick: { name: '삐약이',   shape: 'slime',    c1: '#ffe04a', c2: '#d8a020', bonus: { luk: 3 },  w: 30 },
  mochi: { name: '말랑이',   shape: 'slime',    c1: '#8ae8ff', c2: '#3a9ac8', bonus: { vit: 3 },  w: 30 },
  pup:   { name: '멍뭉이',   shape: 'beast',    c1: '#d8a060', c2: '#fff0d0', bonus: { str: 4 },  w: 15 },
  bat:   { name: '꼬마박쥐', shape: 'bat',      c1: '#8a5ac8', c2: '#ffd0f0', bonus: { dex: 4 },  w: 15 },
  ghost: { name: '유령이',   shape: 'ghost',    c1: '#e8f0ff', c2: '#ff8ac8', bonus: { int: 4 },  w: 8 },
  drake: { name: '아기용',   shape: 'dragon',   c1: '#e8502a', c2: '#ffd84a', bonus: { str: 4, dex: 4, int: 4, vit: 4, luk: 4 }, w: 2 },
};
// 진화: Lv.5 에 1차, Lv.10 에 2차. 모습·이름이 바뀌고 능력치가 더 오름
const PET_EVO = {
  chick: [['불꽃닭', '#ff9a3a', '#e8414f'], ['불사조', '#ff5a2a', '#ffe04a']],
  mochi: [['왕찹쌀', '#ffd0e8', '#ff6aa8'], ['무지개 젤리', '#a8f0ff', '#c060ff']],
  pup:   [['들개', '#a86a3a', '#f0d0a0'], ['은빛 늑대왕', '#e8f0ff', '#6ac8ff']],
  bat:   [['밤날개', '#4a2a6a', '#ff6ab0'], ['흡혈 군주', '#2a1030', '#ff2a4a']],
  ghost: [['도깨비불', '#8ae8ff', '#3a7ad8'], ['영혼 여왕', '#f0e0ff', '#b06aff']],
  drake: [['화룡', '#d8301a', '#ffb02a'], ['황금룡', '#ffd84a', '#ffffff']],
};
const EVO_MUL = [1, 1.25, 1.5];
const petStage = lv => lv >= 10 ? 2 : lv >= 5 ? 1 : 0;
const petName = (id, lv) => petStage(lv) ? PET_EVO[id][petStage(lv) - 1][0] : PETS[id].name;
const petStat = (v, lv) => Math.round(v * lv * EVO_MUL[petStage(lv)]);
const petCache = {};
function petSpr(id, lv = 1) {
  const st = petStage(lv), k = id + st;
  if (!petCache[k]) { const p = PETS[id], [c1, c2] = st ? PET_EVO[id][st - 1].slice(1) : [p.c1, p.c2], c = spr(SHAPES[p.shape], { A: c1, B: c2, W: '#ffffff', N: '#222222' }); petCache[k] = [c, flipC(c)]; }
  return petCache[k];
}
function drawPet(id, lv, x, y, face) {
  const st = petStage(lv), b = Math.abs(Math.sin(now * 6)) * 2, size = [12, 16, 20][st], col = st && PET_EVO[id][st - 1][2];
  shadow(x, y, 4 + st);
  if (st) aura(x, y, col, 6 + st * 2);
  if (st === 2) for (const side of [-1, 1]) {   // 2차 진화는 날개
    const up = Math.sin(now * 8) * 3;
    pxLine(ctx, x + side * 4, y - 9 - b, x + side * 13, y - 16 - b - up, 3, col); pxLine(ctx, x + side * 4, y - 7 - b, x + side * 12, y - 9 - b - up, 2, '#ffffff');
  }
  ctx.drawImage(petSpr(id, lv)[face < 0 ? 1 : 0], Math.round(x - size / 2), Math.round(y - size + 1 - b), size, size);
}
function petBonus() {
  const id = me && me.pet, lv = id && me.petLv[id];
  if (!lv) return {};
  return Object.fromEntries(Object.entries(PETS[id].bonus).map(([k, v]) => [k, petStat(v, lv)]));
}
function hatch() {
  let x = Math.random() * 100, id = 'chick';
  for (const k in PETS) { x -= PETS[k].w; if (x <= 0) { id = k; break; } }
  const was = me.petLv[id] || 0;
  me.petLv[id] = Math.min(10, was + 1);
  if (!me.pet) me.pet = id;
  SFX.play('rare'); ring(me.x, me.y - 8, 30, PETS[id].c1, .6);
  const lv = me.petLv[id];
  ask(was && petStage(lv) > petStage(was) ? `{star} ${petName(id, was)} 이(가) ${petName(id, lv)}(으)로 진화했어! (Lv.${lv})` : `알이 깨지고 ${petName(id, lv)} 이(가) 나왔어! (Lv.${lv})`, null);
}
const follower = { x: 0, y: 0, face: 1 };

// =====================================================================
// 탈것
// =====================================================================
const MOUNTS = {
  horse: { name: '갈색 말', price: 2000,   lv: 10, speed: 130, body: '#9a6a3a', mane: '#4a2a1a' },
  white: { name: '백마',    price: 15000,  lv: 30, speed: 150, body: '#f0f0f8', mane: '#c8b0ff' },
  drake: { name: '비룡',    price: 100000, lv: 60, speed: 180, body: '#c8402a', mane: '#ffd84a', wings: true },
  wolf:  { name: '은늑대',  price: 6000,   lv: 20, speed: 140, body: '#8a92a8', mane: '#e8f0ff', ears: true, fang: true },
  tiger: { name: '백호',    price: 40000,  lv: 45, speed: 165, body: '#f4f4f4', mane: '#6ad8ff', ears: true, stripes: '#2a2a3a' },
  unicorn: { name: '유니콘', price: 180000, lv: 70, speed: 190, body: '#ffffff', mane: '#ff8ae0', horn: '#ffd84a', sparkle: '#ffd0f0' },
  phoenix: { name: '불사조', price: 500000, lv: 85, speed: 210, body: '#ff7a2a', mane: '#ffe04a', wings: true, sparkle: '#ffb02a', horn: '#ffe04a' },
};
function drawMount(id, x, y, face, moving) {
  const m = MOUNTS[id]; if (!m) return;
  const X = Math.round(x), Y = Math.round(y), f = face, step = moving ? Math.floor(now * 12) % 2 : 0;
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? X + dx : X - dx - w, Y + dy, w, h); };
  if (m.wings) { const up = Math.floor(now * 6) % 2 ? -6 : 0; R(-13, -13 + up, 10, 8, OUT); R(-12, -12 + up, 8, 6, m.mane); }
  R(-11, -9, 21, 9, OUT); R(-10, -8, 19, 7, m.body);
  R(5, -17, 8, 12, OUT); R(6, -16, 6, 10, m.body); R(10, -16, 6, 6, OUT); R(10, -15, 5, 4, m.body); R(12, -14, 1, 1, OUT);
  R(4, -17, 3, 9, m.mane); R(-14, -8, 4, 7, m.mane);
  if (m.ears) { R(6, -19, 3, 4, OUT); R(7, -18, 1, 3, m.body); R(10, -19, 3, 4, OUT); R(11, -18, 1, 3, m.body); }
  if (m.fang) R(14, -12, 1, 2, '#ffffff');
  if (m.horn) { R(9, -20, 3, 5, OUT); R(10, -23, 2, 6, m.horn); R(12, -25, 1, 3, '#ffffff'); }
  if (m.stripes) for (const dx of [-7, -3, 1]) { R(dx, -8, 2, 4, m.stripes); R(dx + 1, -4, 1, 2, m.stripes); }
  if (m.sparkle && Math.random() < .3) parts.push({ x: x - f * rand(6, 14), y: y - rand(0, 12), vx: -f * 15, vy: -14, life: .5, col: m.sparkle, s: Math.random() < .5 ? 2 : 1 });
  for (const [i, lx] of [-9, -5, 3, 7].entries()) { const h = 6 - ((i + step) % 2 ? 2 : 0) * (moving ? 1 : 0); R(lx, -1, 3, h, OUT); R(lx + 1, -1, 1, h - 1, m.body); }
}
function toggleMount() {
  if (me.dead || leaveSeat()) return;
  if (me.riding) { if (me.mount === 'ski' && onWater()) return sys('땅 가까이에서 내려 줘.'); me.riding = false; return; }
  if (!me.mount) { openWin('pet'); sys('먼저 탈것을 사야 해요.'); return; }
  if (me.combatT > 0) { sys('싸우는 중에는 탈 수 없어요.'); return; }
  me.riding = true; me.fishing = null; SFX.play('dash');
}

// =====================================================================
// 채집 · 낚시
// =====================================================================
const NODES = [];
(function () {
  const r = World.rng(5150), m = state.map;
  for (let i = 0; i < 40000 && NODES.length < 260; i++) {
    const x = 6 + r() * (World.W - 12) | 0, y = 6 + r() * (World.H - 12) | 0, px_ = x * 16 + 8, py = y * 16 + 10;
    const reg = World.regionAt(px_, py);
    if (!reg || reg.id === 'harbor' || World.SOLID.has(m[y * World.W + x]) || World.inTown(px_, py)) continue;
    if (NODES.some(n => Math.abs(n.x - px_) < 90 && Math.abs(n.y - py) < 90)) continue;
    NODES.push({ x: px_, y: py, kind: r() < .5 ? 'herb' : 'ore', back: 0 });
  }
})();
const nearNode = () => NODES.find(n => n.back <= now && Math.hypot(n.x - me.x, n.y - me.y) < 20);
function waterAhead() {
  for (const d of [20, 36, 52]) for (const a of [0, .6, -.6]) {
    const base = [Math.PI / 2, Math.PI, 0, -Math.PI / 2][me.dir] + a, x = me.x + Math.cos(base) * d, y = me.y + Math.sin(base) * d, t = World.tileAt(state.map, x, y);
    if (t === T.WATER || (t === T.SHALLOW && d > 30)) return { x, y };
  }
  return null;
}
// E 를 눌렀을 때 (NPC, 관문이 없으면)
function interact() {
  if (me.fishing) {
    const f = me.fishing; me.fishing = null;
    if (f.bite > 0) {
      const x = Math.random(), id = x < .04 ? 'fish3' : x < .3 ? 'fish2' : 'fish1';
      addItem(id); me.count.fish++; SFX.play(id === 'fish3' ? 'rare' : 'item'); floatText(me.x, me.y - 28, `${STACK[id].name}!`, STACK[id].col, 1.2);
      gainXp(Math.round(needXp(me.lvl) * .004) + 3); saveGame();
    } else floatText(me.x, me.y - 28, '너무 일찍 당겼어', '#c9bfe0');
    return;
  }
  if (leaveSeat() || boardSeat()) return;
  if (me.riding && me.mount === 'ski' && onWater()) return sys('낚시는 수상스키에서 내려서 해 줘.');
  const n = nearNode();
  if (n) {
    n.back = now + 45; const q = 1 + (Math.random() < .35 ? 1 : 0);
    addItem(n.kind, q); me.count.gather++; SFX.play(n.kind === 'ore' ? 'forge' : 'item'); sparks(n.x, n.y - 4, STACK[n.kind].col, 10);
    floatText(n.x, n.y - 16, `${STACK[n.kind].name} +${q}`, STACK[n.kind].col); gainXp(Math.round(needXp(me.lvl) * .002) + 2); saveGame(); return;
  }
  const w = waterAhead();
  if (w) { me.riding = false; me.fishing = { x: w.x, y: w.y, wait: rand(2, 5), bite: 0 }; SFX.play('swing'); floatText(me.x, me.y - 28, '낚시 시작', '#8ae8ff'); }
}

// =====================================================================
// 제작
// =====================================================================
const RECIPES = [
  { out: 'potion',    n: 3, need: { herb: 3 } }, { out: 'mana', n: 3, need: { herb: 4 } }, { out: 'bigpotion', n: 2, need: { herb: 8 } },
  { out: 'grill',     n: 1, need: { fish1: 2 } }, { out: 'stew', n: 1, need: { fish2: 2, herb: 5 } }, { out: 'elixir', n: 1, need: { fish3: 1, herb: 10 } },
  { out: 'stone',     n: 1, need: { ore: 6 } }, { out: 'egg', n: 1, need: { ore: 30, herb: 30 } },
];
const hasAll = need => Object.entries(need).every(([id, n]) => countItem(id) >= n);
const needText = need => Object.entries(need).map(([id, n]) => `${STACK[id].name} ${countItem(id)}/${n}`).join(', ');
function craft(need, make) {
  if (!hasAll(need)) return;
  if (make() === false) return;
  for (const id in need) removeItem(id, need[id]);
  me.count.craft++; SFX.play('forge'); changed();
}

// =====================================================================
// 시련의 탑 (내 화면에서만 나오는 몬스터)
// =====================================================================
let tower = null;
const ARENA_C = { x: (World.ARENA.x0 + World.ARENA.x1 + 1) * 8, y: (World.ARENA.y0 + World.ARENA.y1 + 1) * 8 };
function towerWave(floor) {
  const lv = Math.min(100, Math.max(1, floor * 2)), list = Object.values(MONS).filter(m => !!m.boss === (floor % 5 === 0));
  const d = list.slice().sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv))[0];
  const boost = 1 + Math.max(0, floor - 50) * .08, n = floor % 5 ? Math.min(9, 3 + (floor / 4 | 0)) : 1;
  tower = { floor, pause: 0, mons: Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2, x = ARENA_C.x + Math.cos(a) * 120, y = ARENA_C.y + Math.sin(a) * 90, hp = Math.round((floor % 5 ? d.hp : d.hp * .4) * boost);
    return { id: 100000 + i, local: true, type: d.id, x, y, rx: x, ry: y, sx: ARENA_C.x, sy: ARENA_C.y, r: 120, tx: x, ty: y, hp, maxhp: hp, elite: false, dead: false, respawn: 1e9, cd: 1, wait: 0, face: 1, mv: 0, aggro: 'me', seen: now }; }) };
  banner(`시련의 탑 ${floor}층`, floor % 5 ? d.name : `보스: ${d.name}`); SFX.play('boss');
}
function enterTower() {
  if (me.dead) return;
  closeAll(); me.riding = false; me.fishing = null; drops = []; pets = []; me.x = ARENA_C.x; me.y = ARENA_C.y + 60;
  towerWave(Math.max(1, me.towerBest - 2));
}
function leaveTower(msg) {
  if (!tower) return;
  tower = null; drops = []; if (!me.dead) { me.x = home().x; me.y = home().y; }
  if (msg) sys(msg);
}
function updateTower(dt) {
  if (!tower) return;
  if (me.dead) { leaveTower(`시련의 탑: ${tower.floor}층에서 멈췄어요. 최고 기록 ${me.towerBest}층`); return; }
  if (me.x > (World.ARENA.x1 + 2) * 16 || me.y < (World.ARENA.y0 - 1) * 16) { tower = null; return; }   // 순간이동으로 나감
  World.updateMonsters({ map: state.map, mons: tower.mons }, [{ id: 'me', x: me.x, y: me.y }], dt, (pid, dmg, mid) => { const m = tower.mons.find(m => m.id === mid); if (m) { m.atkT = .25; m.atkA = Math.atan2(me.y - m.y, me.x - m.x); } takeHit(dmg); });
  for (const m of tower.mons) { m.rx = m.x; m.ry = m.y; m.seen = now; if (m.flash > 0) m.flash -= dt; if (m.atkT > 0) m.atkT -= dt; }
  if (tower.mons.every(m => m.dead)) {
    if (!tower.pause) {
      tower.pause = 2.5;
      const f = tower.floor, gold = 40 * f, first = f > me.towerBest;
      me.gold += gold; if (first) { me.towerBest = f; addItem('stone', f % 5 ? 1 : 5); if (f % 5 === 0) addItem('egg'); gainXp(Math.round(needXp(me.lvl) * .08)); }
      sys(`${f}층 돌파! ${fmt(gold)} G${first ? ' · 첫 돌파 보상 획득' : ''}`); SFX.play('quest'); saveGame();
    }
    tower.pause -= dt;
    if (tower.pause <= 0) towerWave(tower.floor + 1);
  }
}

// =====================================================================
// 결투
// =====================================================================
let duel = null;   // { id }
function duelTarget() {
  if (!duel) return null;
  const o = NET.others.get(duel.id);
  return o && !o.dead ? { duel: true, id: -5, type: 'slime', rx: o.rx, ry: o.ry, hp: 1e9, maxhp: 1e9, dead: false, elite: false } : null;
}
function duelHit(m, d, crit) {
  const dmg = Math.max(1, Math.round(d));
  NET.send({ t: 'duel_hit', dmg }); SFX.play(crit ? 'crit' : 'hit'); sparks(m.rx, m.ry - 8, '#ffffff', 4);
}
function duelHurt(dmg) {
  if (!duel || me.dead) return;
  const max = stats().maxhp;   // 한 대에 최대 HP의 4~12% (너무 빨리도, 안 끝나지도 않게)
  const real = Math.max(1, Math.round(Math.min(max * .12, Math.max(max * .04, dmg * .6 * 100 / (100 + stats().def)))));
  if (me.god) return;
  me.hp -= real; me.hurtT = .3; me.combatT = 4; floatText(me.x, me.y - 24, '-' + fmt(real), '#ff5a6a'); SFX.play('hurt');
  if (me.hp <= 0) { me.hp = 1; NET.send({ t: 'duel_lose' }); }
}

// =====================================================================
// 거래: 올린 물건은 가방에서 빼서 따로 보관하고, 끝나면 주고받음
// =====================================================================
let trade = null;
const offerSend = () => NET.send({ t: 'tr_offer', items: me.escrow.items, gold: me.escrow.gold });
function tradeAdd(idx) {
  if (!trade || me.escrow.items.length >= 8) return;
  const it = me.inv[idx]; if (!it) return;
  me.inv.splice(idx, 1);
  me.escrow.items.push({ ...it, k: Math.random().toString(36).slice(2, 10) });
  offerSend(); changed();
}
const fromOffer = ({ k, ...it }) => it;
function giveBack(it) {   // 가방이 꽉 차 있어도 잃어버리지 않게 그냥 넣음
  const s = !it.gear && me.inv.find(v => v.id === it.id);
  if (s) s.n += it.n; else me.inv.push(it);
}
function tradeRemove(k) {
  const i = me.escrow.items.findIndex(e => e.k === k); if (i < 0) return;
  giveBack(fromOffer(me.escrow.items.splice(i, 1)[0])); offerSend(); changed();
}
function tradeGold(v) {
  const g = clamp(Math.floor(+v || 0), 0, me.gold + me.escrow.gold);
  me.gold += me.escrow.gold - g; me.escrow.gold = g; offerSend(); changed();
}
function returnEscrow() {
  if (!me || !me.escrow) return;
  for (const e of me.escrow.items) giveBack(fromOffer(e));
  me.gold += me.escrow.gold; me.escrow = { items: [], gold: 0 };
}
function endTrade(msg) {
  if (!trade) return;
  trade = null; returnEscrow(); if (curWin === 'trade') closeAll(); if (msg) sys(msg); saveGame();
}
const validItem = it => it && (it.gear ? SLOTS[it.slot] && RARITY[it.rar] : STACK[it.id] && it.n > 0);
function tradeDone(msg) {
  const gave = new Set(msg.gave.items.map(e => e.k));
  for (const e of me.escrow.items) if (!gave.has(e.k)) giveBack(fromOffer(e));
  me.gold += me.escrow.gold - msg.gave.gold;
  me.escrow = { items: [], gold: 0 };
  for (const it of msg.get.items) if (validItem(it)) giveBack(fromOffer(it));
  me.gold += msg.get.gold; trade = null; if (curWin === 'trade') closeAll(); SFX.play('success'); sys('거래가 끝났어요!'); saveGame();
}

// ---------- 서버에서 온 소식 ----------
function featureNet(msg) {
  const yes = (t) => () => NET.send({ t, from: msg.from, ok: true }), no = t => () => NET.send({ t, from: msg.from, ok: false });
  if (msg.t === 'tr_ask') ask(`${msg.name}님이 거래를 신청했어요.`, yes('tr_ans'), no('tr_ans'));
  else if (msg.t === 'tr_open') { trade = { name: msg.name, mine: null, theirs: { items: [], gold: 0 } }; openWin('trade'); }
  else if (msg.t === 'tr_state' && trade) { Object.assign(trade, msg); refreshWins(); }
  else if (msg.t === 'tr_done') tradeDone(msg);
  else if (msg.t === 'tr_end') endTrade('거래가 취소됐어요.');
  else if (msg.t === 'duel_ask') ask(`${msg.name}님이 결투를 신청했어요. (져도 잃는 것은 없어요)`, yes('duel_ans'), no('duel_ans'));
  else if (msg.t === 'f_ask') ask(`${msg.name}님이 친구를 신청했어요.`, yes('f_ans'), no('f_ans'));
  else if (msg.t === 'friends') { NET.friends = msg.list; refreshWins(); }
  else if (msg.t === 'duel_start') { duel = { id: msg.id }; me.hp = stats().maxhp; closeAll(); banner('결투 시작!', `상대: ${msg.name}`); SFX.play('boss'); }
  else if (msg.t === 'duel_hit') duelHurt(msg.dmg);
  else if (msg.t === 'duel_end') { duel = null; me.hp = stats().maxhp; if (msg.win) { me.count.duelWin++; banner('승리!', ''); SFX.play('levelup'); } else banner('패배', '다음엔 이길 수 있어'); saveGame(); }
  else if (msg.t === 'emote') { const who = msg.id === NET.id ? me : NET.others.get(msg.id); if (who) { who.emote = msg.e; who.emoteT = 3; } }
  else if (msg.t === 'rank') { NET.ranks = msg.list; refreshWins(); }
}
const EMOTES = { heart: '하트', star: '반짝', excl: '놀람', ask: '궁금', party: '축하', muscle: '힘내', drop: '슬픔', sound: '노래' };
function emote(e) { closeAll(); if (NET.on) NET.send({ t: 'emote', e }); else { me.emote = e; me.emoteT = 3; } }

// =====================================================================
// 업데이트 · 그리기
// =====================================================================
let rankT = 3;
function updateFeatures(dt) {
  me.foodT -= dt; me.emoteT -= dt;
  for (const o of NET.others.values()) if (o.emoteT > 0) o.emoteT -= dt;
  updateTower(dt);
  const f = me.fishing;
  if (f) {
    if (me.mv || me.dead || me.combatT > 0) me.fishing = null;
    else if (f.bite > 0) { f.bite -= dt; if (f.bite <= 0) { f.wait = rand(2, 5); floatText(f.x, f.y - 8, '놓쳤다', '#c9bfe0'); } }
    else { f.wait -= dt; if (f.wait <= 0) { f.bite = 1.1; SFX.play('potion'); } }
  }
  if (me.riding && (me.swingT > 0 || me.combatT > 0 || me.dead) && !(me.mount === 'ski' && onWater())) me.riding = false;
  if (me.pet) {
    const tx = me.x - (me.aimX >= 0 ? 16 : -16), ty = me.y + 2, d = Math.hypot(tx - follower.x, ty - follower.y);
    if (d > 260) { follower.x = tx; follower.y = ty; }
    else if (d > 3) { const sp = Math.min(d * 4, 200); follower.face = tx > follower.x ? 1 : -1; follower.x += (tx - follower.x) / d * sp * dt; follower.y += (ty - follower.y) / d * sp * dt; }
    for (const d2 of drops) if (!d2.gone && d2.t > .8 && Math.hypot(d2.x - me.x, d2.y - me.y) < 130) { d2.x += (me.x - d2.x) * dt * 4; d2.y += (me.y - 4 - d2.y) * dt * 4; }   // 펫이 물건을 가져다 줌
  }
  if (NET.on && (rankT -= dt) <= 0) { rankT = 15; NET.send({ t: 'rank', lvl: me.lvl, job: jobName(me.job, me.adv), power: Math.round(power()), floor: me.towerBest }); }
}
function featureEntities(ents, vis) {
  for (const n of NODES) if (n.back <= now && vis(n.x, n.y)) ents.push([n.y, () => {
    if (n.kind === 'ore') { ctx.drawImage(DECO[T.ROCK][0], n.x - 8, n.y - 11); ctx.fillStyle = '#8ae8ff'; ctx.fillRect(n.x - 4, n.y - 6, 2, 2); ctx.fillRect(n.x + 2, n.y - 4, 2, 2); ctx.fillStyle = '#ffd84a'; ctx.fillRect(n.x, n.y - 8, 2, 2); }
    else ctx.drawImage(getIcon('herb', '#5fd068').c, n.x - 8, n.y - 13);
    if (Math.floor(now * 2 + n.x) % 5 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(n.x + 5, n.y - 11, 1, 3); ctx.fillRect(n.x + 4, n.y - 10, 3, 1); }
    if (playing && Math.hypot(n.x - me.x, n.y - me.y) < 20) labels.push({ x: n.x, y: n.y - 16, text: n.kind === 'ore' ? '[E] 광석 캐기' : '[E] 약초 뜯기', col: '#ffffff', small: true });
  }]);
  if (tower) for (const m of tower.mons) if (!m.dead) ents.push([m.ry, () => drawMon(m)]);
  if (playing && me.pet) ents.push([follower.y, () => drawPet(me.pet, me.petLv[me.pet], follower.x, follower.y, follower.face)]);
  if (playing) for (const who of [me, ...NET.others.values()]) if (who.emoteT > 0) labels.push({ x: who === me ? me.x : who.rx, y: (who === me ? me.y : who.ry) - 36 - Math.sin(now * 5) * 2, text: `{${who.emote}} `, col: '#ffffff' });
}
function drawFishing() {
  const f = me.fishing; if (!f) return;
  const b = f.bite > 0 ? 3 : Math.sin(now * 3);
  pxLine(ctx, me.x, me.y - 12, me.x + (f.x - me.x) * .3, me.y - 20, 1, '#8a5a2e');
  pxLine(ctx, me.x + (f.x - me.x) * .3, me.y - 20, f.x, f.y + b, 1, '#e8f0ff');
  pxDot(ctx, f.x, f.y + b, 4, '#e8414f'); pxDot(ctx, f.x, f.y + b - 2, 3, '#ffffff'); pxRing(ctx, f.x, f.y + 3, 5 + (now * 6) % 5, 1, '#c8f0ff', 2);
  if (f.bite > 0) labels.push({ x: me.x, y: me.y - 30, text: '{excl} 지금 E!', col: '#ffe04a' });
}

// =====================================================================
// 창
// =====================================================================
const itemCell = (it, onclick) => { const d = el('div', 'slot', itemIcon(it)); if (it.n > 1) d.append(el('span', { textContent: it.n })); d.title = `${itemName(it)}\n${itemSub(it)}`; if (it.gear) d.style.borderColor = RARITY[it.rar].col; d.onclick = onclick || null; return d; };
Object.assign(WINDOWS, {
  social: () => {
    if (!NET.on) return ['{people} 교류', el('p', { textContent: '서버에 접속하면 다른 사람과 거래, 결투, 파티를 할 수 있어요.' })];
    const friends = NET.friends || [], isFriend = o => friends.some(x => x.pid === o.id);
    return ['{people} 교류', el('h3', { textContent: `친구 (${friends.length}/30)` }),
      friends.length ? friends.slice().sort((a, b) => !a.ch - !b.ch).map(x => row(info(x.name, `Lv.${x.lvl} · ${x.ch ? `${chLabel(x.ch)}에 접속 중` : '접속 안 함'}`, x.ch ? '#7fe088' : '#8a82a0'),
        x.ch ? btn('귓속말', () => { closeAll(); const inp = $('chatIn'); inp.value = `/w ${x.name} `; inp.focus(); }) : null,
        x.ch && x.ch !== NET.ch && (x.ch <= 3 || me.w2) ? btn('따라가기', () => travel({ id: x.ch, name: chLabel(x.ch) }), 'blue') : null,
        btn('삭제', () => ask(`${x.name}님을 친구에서 지울까요?`, () => NET.send({ t: 'f_del', uid: x.uid })), 'gray'))) : el('p', { textContent: '아직 친구가 없어요. 아래에서 친구를 신청해 봐.' }),
      el('h3', { textContent: '이 서버에 있는 사람' }), el('p', { textContent: '가까이(광장 정도 거리) 있어야 거래와 결투를 할 수 있어요.' }),
      NET.others.size ? [...NET.others.values()].map(o => row(info(o.name, `Lv.${o.lvl} ${jobName(o.job, o.adv)}`),
        isFriend(o) ? null : btn('친구', () => { NET.send({ t: 'f_ask', id: o.id }); sys(`${o.name}님에게 친구를 신청했어요.`); }, 'green'),
        btn('거래', () => { NET.send({ t: 'tr_ask', id: o.id }); sys(`${o.name}님에게 거래를 신청했어요.`); }),
        btn('결투', () => { NET.send({ t: 'duel_ask', id: o.id }); sys(`${o.name}님에게 결투를 신청했어요.`); }, 'gray'),
        btn('파티', () => { NET.send({ t: 'p_inv', id: o.id }); sys(`${o.name}님을 파티에 초대했어요.`); }, 'blue'))) : el('p', { textContent: '아직 다른 사람이 없어요.' })];
  },
  trade: () => {
    if (!trade) return ['거래', el('p', { textContent: '거래 중이 아니에요.' })];
    const theirs = trade.theirs.items.filter(validItem);
    const gold = el('input', { type: 'number', min: 0, value: me.escrow.gold, style: 'width:130px' });
    gold.onchange = () => tradeGold(gold.value);
    return [`{gift} ${trade.name}님과 거래`,
      el('h3', { textContent: `내가 주는 것 ${trade.lockMe ? '(잠금)' : ''}` }),
      el('div', 'grid', ...me.escrow.items.map(e => itemCell(e, () => tradeRemove(e.k)))), row(el('span', { textContent: '골드' }), gold, btn('골드 올리기', () => tradeGold(gold.value))),
      el('h3', { textContent: `${trade.name}님이 주는 것 ${trade.lockThem ? '(잠금)' : ''}` }),
      el('div', 'grid', ...theirs.map(e => itemCell(e))), el('p', { textContent: `골드 ${fmt(trade.theirs.gold)} G` }),
      theirs.map(e => el('p', { textContent: `${itemName(e)}${e.n > 1 ? ' x' + e.n : ''} — ${itemSub(e)}` })),
      el('div', 'tabs', btn('1. 잠금', () => NET.send({ t: 'tr_lock' }), trade.lockMe ? 'green' : '', !!trade.lockMe),
        btn(trade.okMe ? '상대 기다리는 중' : '2. 거래 확정', () => NET.send({ t: 'tr_ok' }), 'green', !(trade.lockMe && trade.lockThem) || trade.okMe),
        btn('취소', () => { NET.send({ t: 'tr_cancel' }); endTrade('거래를 취소했어요.'); }, 'gray')),
      el('p', { textContent: '둘 다 잠그고 확정해야 거래돼요. 물건이 바뀌면 잠금이 풀려요. 아래 가방에서 눌러 올려요.' }),
      invList(me.inv, tradeAdd)];
  },
  pet: () => ['{heart} 펫과 탈것',
    el('h3', { textContent: `펫 (알 ${countItem('egg')}개)` }),
    btn('알 부화하기', () => { if (countItem('egg')) { removeItem('egg'); hatch(); changed(); } }, 'green', !countItem('egg')),
    el('p', { textContent: '알은 상점에서 사거나 제작해요. 펫은 따라다니며 물건을 가져오고 능력치를 올려 줘요. 같은 펫이 또 나오면 레벨이 올라요.' }),
    Object.entries(PETS).map(([id, p]) => { const lv = me.petLv[id] || 0;
      return row(el('img', { src: petSpr(id, lv || 1)[0].toDataURL(), className: lv ? '' : 'unknown' }), info(lv ? `${petName(id, lv)} Lv.${lv}` : '???', Object.entries(p.bonus).map(([k, v]) => `${STAT_NAMES[k]} +${petStat(v, lv || 1)}`).join(' · ') + (lv && petStage(lv) < 2 ? ` · Lv.${petStage(lv) ? 10 : 5} 에 진화` : ''), lv ? '#ffd84a' : '#8a82a0'),
        lv ? btn(me.pet === id ? '함께 하는 중' : '데려가기', () => { me.pet = me.pet === id ? null : id; changed(); }, me.pet === id ? 'green' : '') : null); }),
    el('h3', { textContent: '탈것 (V 키로 타고 내리기)' }),
    Object.entries(MOUNTS).filter(([, m]) => !m.vehicle).map(([id, m]) => { const own = me.mounts.includes(id);
      return row(info(m.name, `이동 속도 ${m.speed} · Lv.${m.lv} 부터${own ? '' : ` · ${fmt(m.price)} G`}`),
        btn(own ? (me.mount === id ? '선택됨' : '선택') : '사기', () => { if (!own) { if (me.lvl < m.lv || !pay(m.price)) return; me.mounts.push(id); SFX.play('success'); } me.mount = id; changed(); }, own && me.mount === id ? 'green' : '', !own && (me.lvl < m.lv || me.gold < m.price))); }), vehicleSection()],
  craft: () => ['{hammer} 제작',
    el('p', { textContent: '약초와 광석은 필드에서 E 로 모으고, 물고기는 물가를 보고 E 로 낚아요.' }),
    RECIPES.map(r => row(itemIcon({ id: r.out }), info(`${STACK[r.out].name} x${r.n}`, needText(r.need)), btn('만들기', () => craft(r.need, () => addItem(r.out, r.n)), '', !hasAll(r.need)))),
    el('h3', { textContent: '장비 제작 (희귀 이상 확정)' }),
    Object.entries(SLOTS).map(([slot, label]) => { const lv = Math.max(1, Math.floor(me.lvl / 5) * 5), need = { ore: 15 };
      return row(icon(slot === 'weapon' ? CLASSES[me.job].icon : SLOT_ICON[slot], '#4aa8ff'), info(`Lv.${lv} ${label}`, needText(need)), btn('만들기', () => craft(need, () => { const g = makeGear(slot, lv, Math.max(2, rollRarity(3))); if (!addGear(g)) return false; sys(`[${RARITY[g.rar].name}] ${gearName(g)} 완성!`); }), '', !hasAll(need))); })],
  tower: () => ['{castle} 시련의 탑',
    el('p', { textContent: `층마다 몰려오는 몬스터를 모두 잡으면 다음 층으로 가요. 5층마다 보스. 최고 기록 ${me.towerBest}층.` }),
    el('p', { textContent: '처음 돌파한 층은 강화석과 경험치, 5층마다 펫 알을 줘요. 쓰러지면 마을로 돌아가요.' }),
    tower ? btn('탑에서 나가기', () => { closeAll(); leaveTower('탑에서 나왔어요.'); }, 'gray') : btn(`${Math.max(1, me.towerBest - 2)}층부터 도전`, enterTower, 'green')],
  rank: () => ['{trophy} 랭킹',
    !NET.on ? el('p', { textContent: '서버에 접속하면 볼 수 있어요.' }) : el('div', null, tabs(['레벨', '전투력', '시련의 탑']),
      ...(NET.ranks || []).slice().sort((a, b) => curTab === 0 ? b.lvl - a.lvl : curTab === 1 ? b.power - a.power : b.floor - a.floor).slice(0, 20)
        .map((r, i) => row(el('span', { textContent: i === 0 ? '{crown} 1' : String(i + 1), style: 'width:34px' }), info(r.name, `${r.job} · Lv.${r.lvl}`), el('div', 'price', curTab === 0 ? 'Lv.' + r.lvl : curTab === 1 ? fmt(r.power) : r.floor + '층'))),
      btn('새로고침', () => NET.send({ t: 'rank_get' }), 'gray'))],
  emote: () => ['{party} 감정표현', el('div', 'tabs', ...Object.entries(EMOTES).map(([k, n]) => btn(`{${k}} ${n}`, () => emote(k))))],
});
