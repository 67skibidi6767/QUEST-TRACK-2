// 게임 본체: 캐릭터, 전투, 그리기, 입력, 서버 연결
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rand = (a, b) => a + Math.random() * (b - a);
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const { TILE: TS, W: MW, H: MH, T, MONSTERS: MONS, NPCS, SPAWN, WAYPOINTS } = World;

const cv = $('game'), ctx = cv.getContext('2d');
let S = 3, VW = 0, VH = 0, camX = 0, camY = 0, now = 0;
let state = World.createState();
let playing = false, me = null;
let projs = [], fx = [], parts = [], floats = [], drops = [], timers = [], pets = [], labels = [];
const keys = {}, mouse = { x: 0, y: 0, down: false };
const NET = { ws: null, on: false, id: null, ch: 0, chName: '', others: new Map(), party: null, guild: null, sendT: 0,
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); } };

const miniBase = canvas(MW, MH);
MINI_COL[T.VOID] = '#0c0814'; MINI_COL[T.BLOCK] = '#a86c58';
(function () { const g = miniBase.getContext('2d'); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) px(g, x, y, MINI_COL[state.map[y * MW + x]]); })();

function resize() {
  cv.width = innerWidth; cv.height = innerHeight;
  S = clamp(Math.round(Math.min(innerWidth / (16 * 24), innerHeight / (16 * 15))), 2, 6);
  VW = cv.width / S; VH = cv.height / S;
}
addEventListener('resize', resize); resize();

// =====================================================================
// 캐릭터 · 저장 · 능력치
// =====================================================================
const saveKey = n => 'pxrpg2:' + n;
const loadSave = name => { try { return JSON.parse(localStorage.getItem(saveKey(name))); } catch { return null; } };
function newChar(name) {
  return { ver: 2, track: 'main', name, job: 'novice', base: '', adv: 0, lvl: 1, xp: 0, gold: 100, hp: 99999, mp: 99999,
    stats: { str: 5, dex: 5, int: 5, vit: 5, luk: 5 }, sp: 0, pt: 0,
    inv: [{ id: 'potion', n: 10 }, { id: 'mana', n: 3 }], equip: { weapon: makeGear('weapon', 1, 0) }, storage: [],
    skills: {}, bar: [null, null, null, null, null, null],
    tut: 0, tutN: 0, mq: 0, mqOn: false, mqN: 0, daily: null, attend: { last: '', n: 0 },
    count: { kills: 0, elites: 0, bosses: 0, maxPlus: 0, fish: 0, gather: 0, craft: 0, duelWin: 0 }, pet: null, petLv: {}, mount: null, mounts: [], w2: false, towerBest: 0, escrow: { items: [], gold: 0 }, dex: {}, ach: [], title: '', wp: ['grass'],
    perk: { bag: 0, storage: 0 }, events: {}, look: { dye: '', hat: '' }, dyes: [], hats: [], house: { owned: {}, placed: [], rest: 0 }, pending: {} };
}
function saveGame() {
  if (!me) return;
  const o = {}; for (const k in newChar('')) o[k] = me[k];
  try { localStorage.setItem(saveKey(me.name), JSON.stringify(o)); } catch {}
}
function savedList() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('pxrpg2:')) { const s = loadSave(k.slice(7)); if (s && CLASSES[s.job]) out.push(s); }
  }
  return out.sort((a, b) => b.lvl - a.lvl);
}
function token() {
  let t = localStorage.getItem('pxrpg2token:' + me.name);
  if (!t) { t = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('pxrpg2token:' + me.name, t); }
  return t;
}
const jobName = (job, adv) => job === 'novice' ? '모험가' : CLASSES[job].tiers[Math.max(0, Math.min(4, adv - (CLASSES[job].hidden ? 6 : 1)))];
const baseJob = () => me.base || me.job;   // 히든직업이 되기 전의 직업

function stats() {
  const c = CLASSES[me.job], L = me.lvl, st = { ...me.stats }, add = { atk: 0, def: 0, hp: 0, mp: 0 };
  for (const slot in me.equip) {
    const g = me.equip[slot]; if (!g) continue;
    const s = gearStats(g);
    for (const k in s) if (k in st) st[k] += s[k]; else add[k] += s[k];
  }
  const pb = petBonus(); for (const k in pb) st[k] += pb[k];
  const tierMul = 1 + me.adv * .12;
  const buff = (me.buffT > 0 ? me.buffPow : 1) * (me.foodT > 0 ? me.foodPow : 1);
  const set = setOf(me.equip);
  return {
    ...st,
    maxhp: Math.round((100 + L * 18 + st.vit * 8 + add.hp) * c.hp * tierMul * set.hp),
    maxmp: Math.round((40 + L * 3 + st.int * 2 + add.mp) * c.mp),
    atk: Math.round((8 + L * 2 + st[CLASSES[baseJob()].main] * 1.2 + st.str * .2 + add.atk) * tierMul * buff * set.atk),
    def: Math.round((st.vit * .5 + add.def) * buff * set.def),
    crit: Math.min(.6, .05 + st.luk * .0015 + (baseJob() === 'rogue' ? .1 : 0)),
    haste: Math.min(.35, st.dex * .0008),
  };
}

// =====================================================================
// 전투
// =====================================================================
const liveMons = () => { const list = state.mons.filter(m => !m.dead && m.rx !== undefined && (!NET.on || now - m.seen < .5)); if (tower) list.push(...tower.mons.filter(m => !m.dead)); const d = duelTarget(); if (d) list.push(d); list.push(...raidTargets()); return list; };
const msize = m => MONS[m.type].size * (m.elite ? 1.45 : 1) * (m.grow || 1);
const monCY = m => m.ry - 6 * msize(m);
const monName = m => (m.elite ? '정예 ' : '') + MONS[m.type].name;
function floatText(x, y, text, col, size = 1) { floats.push({ x, y, text, col, size, t: 0 }); if (floats.length > 80) floats.shift(); }
function ring(x, y, r, col, life = .3) { fx.push({ k: 'ring', x, y, r, col, t: 0, life }); }
function sparks(x, y, col, n = 8, sp = 70) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rand(-sp, sp), vy: rand(-sp, sp), life: .4, col, s: i % 3 ? 1 : 2 }); }

function hitMon(m, mult) {
  if (m.dead) return;
  const st = stats();
  let d = st.atk * mult * rand(.85, 1.15);
  const crit = Math.random() < st.crit;
  if (crit) d *= 1.8;
  d = Math.max(1, Math.round(d));
  if (m.duel) return duelHit(m, d, crit);
  if (m.raid) return raidHit(m, d, crit);
  if (!m.local && World.inTown(me.x, me.y)) return;   // 마을 안에서는 몬스터를 못 때림
  m.flash = .12; SFX.play(crit ? 'crit' : 'hit'); MOTION.hit(m, crit);
  floatText(m.rx + rand(-4, 4), m.ry - 16 * msize(m) - 2, fmt(d) + (crit ? '!' : ''), crit ? '#ffd84a' : '#ffffff', crit ? 1.3 : 1);
  sparks(m.rx, monCY(m), '#ffffff', 3, 50);
  m.hp -= d;
  me.combatT = 4;
  if (m.local) { if (m.hp <= 0) { m.dead = true; SFX.play('kill'); sparks(m.rx, monCY(m), MONS[m.type].c1, 16); me.count.kills++; checkAchievements(); } }
  else if (NET.on) { NET.send({ t: 'hit', mid: m.id, dmg: d }); if (m.hp <= 0) m.dead = true; }
  else { m.aggro = 'me'; if (m.hp <= 0) { const el = m.elite; World.killMonster(m); onKill(m.type, m.rx, m.ry, el, 1); } }
}
function hitArea(x, y, r, mult) { for (const m of liveMons()) if (Math.hypot(m.rx - x, monCY(m) - y) < r + 6 * msize(m)) hitMon(m, mult); }
function hitArc(x, y, ax, ay, range, mult) {
  for (const m of liveMons()) {
    const dx = m.rx - x, dy = monCY(m) - y, d = Math.hypot(dx, dy) || 1;
    if (d < range + 6 * msize(m) && (dx * ax + dy * ay) / d > -0.15) hitMon(m, mult);
  }
}
const PROJ = { arrow: { v: 250, life: .7 }, bullet: { v: 340, life: .55 }, fire: { v: 170, life: .9, boom: 26 }, ice: { v: 190, life: .8 }, holy: { v: 210, life: .75 }, spirit: { v: 180, life: .85 }, dagger: { v: 260, life: .6 }, big: { v: 230, life: 1, pierce: true } };
function shoot(kind, x, y, ax, ay, mult, col, own = true) {
  const p = PROJ[kind];
  projs.push({ k: kind, x, y, vx: ax * p.v, vy: ay * p.v, life: p.life, mult, col, own, pierce: p.pierce, boom: p.boom, done: new Set() });
  if (own) NET.on && NET.send({ t: 'shot', k: 'proj', kind, x, y, vx: ax, vy: ay, col });
}
// 직업별 스킬 연출: 내 화면에 그리고 다른 사람에게도 알림
let skJob = '';   // 지금 쓰는 스킬의 직업 (원래 스킬은 원래 연출로)
function skfx(type, x, y, r, ax, ay) {
  const job = skJob || me.job;
  MOTION.add(job, type, x, y, r, ax, ay);
  if (NET.on) NET.send({ t: 'shot', k: 'sk', kind: type, job, x, y, vx: ax, vy: ay, r, col: CLASSES[job].col });
}
function effect(k, x, y, r, col, extra) {
  drawEffect(k, x, y, r, col, extra);
  if (NET.on) NET.send({ t: 'shot', k, x, y, vx: extra ? extra[0] : 0, vy: extra ? extra[1] : 0, r, col });
}
function drawEffect(k, x, y, r, col, extra) {
  if (k === 'swing') fx.push({ k, x, y, r, col, a: Math.atan2(extra[1], extra[0]), t: 0, life: .18 });
  else if (k === 'ring') { ring(x, y, r, col, .35); sparks(x, y, col, 10, r * 2); }
  else if (k === 'bolt') {
    const pts = [[x + rand(-10, 10), y - 130]];
    for (let i = 1; i < 7; i++) pts.push([x + rand(-9, 9), y - 130 + i * 20]);
    pts.push([x, y]);
    fx.push({ k, pts, col, t: 0, life: .25 }); ring(x, y, r, col, .35);
  } else if (k === 'nova') { fx.push({ k, x, y, r, col, t: 0, life: .7 }); ring(x, y, r, col, .6); ring(x, y, r * .6, '#ffffff', .5); sparks(x, y, col, 60, 260); }
}

function attack() {
  if (me.atkCd > 0 || me.dead) return;
  const c = CLASSES[me.job], ax = me.aimX, ay = me.aimY, x = me.x, y = me.y - 7;
  me.atkCd = c.cd * (1 - stats().haste);
  me.swingT = SWING; me.swingA = Math.atan2(ay, ax); me.hand ^= 1;
  SFX.play(c.basic === 'melee' ? (me.job === 'monk' ? 'punch' : 'swing') : c.basic === 'bullet' ? 'gun' : c.basic === 'dagger' ? 'swing' : c.basic);
  const dmy = NPCS.find(n => n.id === 'dummy');
  if (Math.hypot(dmy.x - x, dmy.y - 7 - y) < (c.basic === 'melee' ? 30 : 110)) {
    floatText(dmy.x, dmy.y - 22, fmt(stats().atk), '#ffffff'); me.dummyFlash = .15; tutEvent('dummy');
  }
  if (c.basic === 'melee') { effect('basic', x, y, 18, c.col, [ax, ay]); hitArc(x, y, ax, ay, 26, me.job === 'berserk' ? 1.2 : 1); }
  else shoot(c.basic, x, y, ax, ay, c.basic === 'fire' ? 1.1 : 1, c.col);
}

function useSkill(i) {
  const id = me.bar[i], sk = id && SKILLS[id];
  if (!sk || me.dead) return;
  const lv = me.skills[id] || 0;
  if (!lv || (sk.job !== me.job && sk.job !== me.base)) return;
  skJob = sk.job;
  if ((me.cds[id] || 0) > 0) return;
  if (me.mp < sk.mp) { floatText(me.x, me.y - 26, 'MP가 부족해!', '#8ab8ff'); return; }
  me.mp -= sk.mp; me.cds[id] = sk.cd;
  if (mouse.x || mouse.y) aimMouse();   // 스킬은 마우스가 있는 쪽으로 (마우스를 한 번도 안 움직였으면 보는 방향)
  const ax = me.aimX, ay = me.aimY, x = me.x, y = me.y - 7, col = sk.col, st = stats();
  const mult = sk.mult * (1 + .15 * (lv - 1)), rank = Math.min(5, sk.tier), big = 1 + (rank - 1) * .12;   // 히든 스킬(6~10)은 위력 배수가 이미 커서 나머지는 5단계까지
  floatText(me.x, me.y - 34, sk.name + '!', col, 1.1);
  me.swingT = SWING; me.swingA = Math.atan2(ay, ax);
  SFX.play({ arc: 'swing', spin: 'spin', shot: CLASSES[me.job].basic === 'bullet' ? 'gun' : 'fire', multi: CLASSES[me.job].basic === 'bullet' ? 'gun' : 'arrow', target: 'bolt', dash: 'dash', rain: 'bolt', heal: 'heal', buff: 'buff', summon: 'summon', nova: 'nova' }[sk.type]);
  if (sk.type === 'nova') MOTION.ultimate(sk.name);
  switch (sk.type) {
    case 'arc': skfx('arc', x, y, 44 * big, ax, ay); hitArc(x, y, ax, ay, 44 * big, mult); break;
    case 'spin': skfx('spin', x, y, 50 * big, ax, ay); hitArea(x, y, 50 * big, mult); break;
    case 'shot': skfx('shot', x, y, 20, ax, ay); shoot('big', x, y, ax, ay, mult, col); projs[projs.length - 1].job = sk.job; break;
    case 'multi': {
      const n = 2 + Math.min(5, sk.tier + 1);
      skfx('multi', x, y, 20, ax, ay);
      for (let k = 0; k < n; k++) {
        const a = Math.atan2(ay, ax) + (k - (n - 1) / 2) * .17;
        shoot(CLASSES[me.job].basic === 'melee' ? 'dagger' : CLASSES[me.job].basic, x, y, Math.cos(a), Math.sin(a), mult, col);
      }
      break;
    }
    case 'target': { const tx = x + ax * 75, ty = y + ay * 75; skfx('target', tx, ty, 46 * big, ax, ay); hitArea(tx, ty, 46 * big, mult); break; }
    case 'dash': {
      for (let k = 0; k < 9; k++) if (canStand(me.x + ax * 10, me.y + ay * 10)) { me.x += ax * 10; me.y += ay * 10; if (k % 2 === 0) { sparks(me.x, me.y - 7, col, 5); hitArea(me.x, me.y - 7, 24, mult / 2); } }
      me.hurtT = .3; skfx('dash', me.x, me.y - 7, 34, ax, ay); break;
    }
    case 'rain': {
      const tx = x + ax * 70, ty = y + ay * 70, n = 8 + sk.tier;
      for (let k = 0; k < n; k++) timers.push({ t: k * .12, fn: () => { SFX.play('boom'); const bx = tx + rand(-55, 55), by = ty + rand(-45, 45); skfx('drop', bx, by, 26, ax, ay); hitArea(bx, by, 30, mult); } });
      break;
    }
    case 'heal': {
      const amt = Math.round(st.maxhp * (.25 + .05 * rank + .03 * lv));
      healMe(amt); skfx('heal', x, y, 60, ax, ay);
      if (NET.on) NET.send({ t: 'heal', pct: .2 + .05 * rank + .02 * lv });
      break;
    }
    case 'buff': me.buffT = 12 + lv * 2; me.buffPow = 1.2 + .08 * rank + .03 * lv; skfx('buff', x, y, 30, ax, ay); sys(`{muscle} ${sk.name}: ${me.buffT}초 동안 강해져요!`); break;
    case 'summon': if (pets.length >= 3) pets.shift(); pets.push({ name: sk.name, x: x + rand(-16, 16), y: y + rand(-12, 12), life: 18 + lv * 2, cd: 0, mult, col, tier: sk.tier }); skfx('summon', x, y, 26, ax, ay); break;
    case 'nova': skfx('nova', x, y, 200, ax, ay); hitArea(x, y, 210, mult); if (sk.job === 'cleric') healMe(st.maxhp); break;
  }
}
function healMe(n) { if (me.dead) return; me.hp = Math.min(stats().maxhp, me.hp + n); floatText(me.x, me.y - 26, '+' + fmt(n), '#7fe088'); }

function takeHit(dmg) {
  if (!playing || me.dead) return;
  const real = Math.max(1, Math.round(dmg * 100 / (100 + stats().def)));
  me.hp -= real; me.hurtT = .35; me.combatT = 4; SFX.play('hurt');
  floatText(me.x, me.y - 24, '-' + fmt(real), '#ff5a6a');
  if (me.hp <= 0) die();
}
function die() {
  SFX.play('die');
  me.hp = 0; me.dead = true; me.deadT = 4; me.buffT = 0; pets = []; timers = [];
  const lost = Math.floor(me.gold * .05); me.gold -= lost;
  $('deadMsg').innerHTML = `쓰러졌다...<small>잠시 후 마을에서 깨어나요${lost ? ` (골드 -${fmt(lost)})` : ''}</small>`;
  $('deadMsg').classList.remove('hidden');
  closeAll(); saveGame();
}
function respawn() {
  const st = stats();
  Object.assign(me, { dead: false, hp: st.maxhp, mp: st.maxmp, x: home().x, y: home().y, dir: 0 });
  $('deadMsg').classList.add('hidden');
}

// ---------- 보상 ----------
function onKill(type, x, y, elite, share) {
  const d = MONS[type], c = me.count;
  c.kills++; if (elite) c.elites++; if (d.boss) c.bosses++;
  SFX.play(d.boss ? 'nova' : 'kill');
  me.dex[type] = (me.dex[type] || 0) + 1;
    const ev = todayEvent();
  gainXp(Math.round(d.xp * (elite ? 4 : 1) * share * xpRate(me.lvl, d.lv) * (ev ? ev.xp : 1)), x, y);
  const drop = o => drops.push({ x: x + rand(-14, 14), y: y + rand(-10, 10), t: 0, ...o });
  drop({ k: 'gold', n: Math.round(d.gold * (elite ? 6 : 1) * rand(.8, 1.2) * (ev ? ev.gold : 1)) });
  if (Math.random() < .35) drop({ k: 'item', id: 'junk' });
  if (Math.random() < .08) drop({ k: 'item', id: d.lv < 25 ? 'potion' : 'bigpotion' });
  if (Math.random() < .05) drop({ k: 'item', id: 'mana' });
  if (Math.random() < (elite ? .7 : .03)) drop({ k: 'item', id: 'stone' });
  const slots = Object.keys(SLOTS), rs = () => slots[Math.random() * slots.length | 0];
  if (Math.random() < .06) drop({ k: 'gear', g: makeGear(rs(), d.lv, rollRarity(0)) });
  if (elite) {
    drop({ k: 'gear', g: makeGear(rs(), d.lv, Math.max(1, rollRarity(3))) });
    if (Math.random() < .35) drop({ k: 'item', id: 'book' + bookTierFor(d.lv) });
  }
  if (d.boss) {
    for (let i = 0; i < 3; i++) drop({ k: 'gear', g: makeGear(rs(), d.lv, Math.max(2, rollRarity(8))) });
    drop({ k: 'item', id: 'relic' }); drop({ k: 'item', id: 'book' + bookTierFor(d.lv) }); drop({ k: 'item', id: 'book' + bookTierFor(d.lv) });
    for (let i = 0; i < 4; i++) drop({ k: 'item', id: 'stone' });
    sys(`{crown} ${d.name} 처치!`);
  }
  if (type === 'slime') tutEvent('kill_slime');
  if (me.mqOn && me.mq < MAIN_QUESTS.length) {
    const q = MAIN_QUESTS[me.mq];
    if (q.mon === type && me.mqN < q.n && ++me.mqN >= q.n) sys(`{scroll} "${q.title}" 완료! 촌장에게 돌아가자.`);
  }
  if (me.daily) for (const q of me.daily.list) {
    const ok = q.kind === 'mon' ? q.mon === type : q.kind === 'elite' ? elite : q.kind === 'boss' ? d.boss : true;
    if (ok && q.have < q.n && ++q.have >= q.n) sys(`{calendar} 일일 퀘스트 완료: ${q.title} (게시판지기에게)`);
  }
  checkAchievements();
}
function gainXp(n, x, y) {
  if (me.lvl >= levelCap()) return;
  me.xp += n;
  floatText(x ?? me.x, (y ?? me.y) - 28, `+${fmt(n)} XP`, '#ffe46a', .9);
  let up = 0;
  while (me.lvl < levelCap() && me.xp >= needXp(me.lvl)) { me.xp -= needXp(me.lvl); me.lvl++; up++; me.pt += STAT_PER_LEVEL; me.sp++; }
  if (me.lvl >= levelCap()) me.xp = 0;
  if (up) {
    SFX.play('levelup');
    const st = stats(); me.hp = st.maxhp; me.mp = st.maxmp;
    floatText(me.x, me.y - 38, 'LEVEL UP!', '#7fe088', 1.6); ring(me.x, me.y - 8, 30, '#7fe088', .5);
    sys(`{party} Lv.${me.lvl}! 스탯 포인트 +${up * STAT_PER_LEVEL}, 스킬 포인트 +${up}`);
    if (me.adv < 10 && me.lvl >= ADV_LEVELS[me.adv] && me.lvl - up < ADV_LEVELS[me.adv]) sys(`{spark} ${ADV_LABEL[me.adv]}을 할 수 있어! 마을의 전직관에게 가자.`);
    checkAchievements(); saveGame();
  }
}
function checkAchievements() {
  const s = { ...me.count, lvl: me.lvl };
  for (const [id, title, desc, get, goal, gold] of ACHIEVEMENTS) if (!me.ach.includes(id) && get(s) >= goal) {
    me.ach.push(id); me.gold += gold; if (!me.title) me.title = title;
    SFX.play('quest');
    sys(`{trophy} 업적 달성: ${title} (${desc}) +${fmt(gold)} G`);
  }
}
function tutEvent(ev, n = 1) {
  if (me.tut >= TUTORIAL.length) return;
  const s = TUTORIAL[me.tut];
  if (s.ev !== ev) return;
  me.tutN += n;
  if (me.tutN >= s.n) {
    me.tut++; me.tutN = 0; SFX.play('quest'); gainXp(s.xp);
    if (me.tut >= TUTORIAL.length) { sys('{cap} 튜토리얼 완료! Lv.5 가 되면 전직관에게 가서 직업을 골라.'); addItem('potion', 10); me.gold += 200; }
    else sys(`{check} 잘했어! 다음: ${TUTORIAL[me.tut].text}`);
    saveGame();
  }
}

// 예전 저장 캐릭터를 새 밸런스에 맞춤: 스탯을 되돌려 다시 찍게 함
function migrate(s) {
  if (!s || s.ver >= 2) return false;
  me.stats = { str: 5, dex: 5, int: 5, vit: 5, luk: 5 };
  me.pt = (me.lvl - 1) * STAT_PER_LEVEL;
  me.xp = Math.min(me.xp, needXp(me.lvl) - 1);
  me.ver = 2;
  return true;
}
// ---------- 가방 ----------
const INV_MAX = 40;
// 길드 업그레이드만큼 가방·창고 칸이 늘어남
const invCap = (box = me.inv) => box === me.storage ? INV_MAX + ((me.perk && me.perk.storage) || 0) * 10 : INV_MAX + ((me.perk && me.perk.bag) || 0) * 5;
function addItem(id, n = 1, box = me.inv) {
  const s = box.find(v => v.id === id);
  if (s) { s.n += n; refreshWins(); return true; }
  if (box.length >= invCap(box)) { floatText(me.x, me.y - 26, '가방이 꽉 찼어!', '#ff7a8a'); return false; }
  box.push({ id, n }); refreshWins(); return true;
}
function addGear(g, box = me.inv) {
  if (box.length >= invCap(box)) { floatText(me.x, me.y - 26, '가방이 꽉 찼어!', '#ff7a8a'); return false; }
  box.push(g); refreshWins(); return true;
}
// 전투력: 내 직업 기준으로 실제 능력치를 계산해서 비교
function power() {
  const st = stats();
  return st.atk * (1 + st.crit * .8) * (1 + st.haste) + st.def * 1.2 + st.maxhp * .08 + st.maxmp * .02;
}
function equipBest() {
  if (me.dead) return;
  const before = power(), changedList = [];
  for (const slot in SLOTS) {
    const old = me.equip[slot];
    let best = old, bp = power();
    for (const it of me.inv) {
      if (!it.gear || it.slot !== slot || it.lv > me.lvl) continue;
      me.equip[slot] = it;
      const p = power();
      if (p > bp + 1e-6) { bp = p; best = it; }
    }
    if (old) me.equip[slot] = old; else delete me.equip[slot];
    if (best && best !== old) {
      me.equip[slot] = best; me.inv.splice(me.inv.indexOf(best), 1);
      if (old) me.inv.push(old);
      changedList.push(SLOTS[slot]);
    }
  }
  me.hp = Math.min(me.hp, stats().maxhp); me.mp = Math.min(me.mp, stats().maxmp);
  if (changedList.length) { SFX.play('rare'); sys(`{sword} ${changedList.join(', ')} 교체! 전투력 ${fmt(before)} → ${fmt(power())}`); }
  else sys('지금 장비가 가장 좋아요!');
  refreshWins(); saveGame();
}
const countItem = id => (me.inv.find(v => v.id === id) || { n: 0 }).n;
function removeItem(id, n = 1) {
  const i = me.inv.findIndex(v => v.id === id); if (i < 0) return;
  me.inv[i].n -= n; if (me.inv[i].n <= 0) me.inv.splice(i, 1);
}
function useItem(idx) {
  const it = me.inv[idx]; if (!it || me.dead) return;
  if (it.gear) {
    if (me.lvl < it.lv) { sys(`Lv.${it.lv} 부터 낄 수 있어요.`); return; }
    const old = me.equip[it.slot];
    me.equip[it.slot] = it; me.inv.splice(idx, 1);
    if (old) me.inv.push(old);
    me.hp = Math.min(me.hp, stats().maxhp);
  } else {
    const d = STACK[it.id];
    if (it.id === 'egg') { removeItem('egg'); hatch(); }
    else if (it.id === 'reset') {
      const spent = Object.values(me.stats).reduce((a, b) => a + b, 0) - 25;
      me.stats = { str: 5, dex: 5, int: 5, vit: 5, luk: 5 }; me.pt += spent; removeItem('reset'); sys('스탯을 처음으로 되돌렸어요.');
    } else if (d.type === 'use') {
      const st = stats();
      if (d.hp) healMe(Math.round(st.maxhp * d.hp));
      if (d.food) { me.foodT = d.min * 60; me.foodPow = d.food; sys(`${d.name}: ${d.min}분 동안 공격력과 방어력이 올라요.`); }
      if (d.mp) { me.mp = Math.min(st.maxmp, me.mp + st.maxmp * d.mp); floatText(me.x, me.y - 34, 'MP 회복', '#8ab8ff'); }
      SFX.play('potion'); removeItem(it.id); tutEvent('potion');
    } else { sys(d.icon === 'fish' || it.id === 'herb' || it.id === 'ore' ? '제작 창(N)에서 써요.' : d.type === 'junk' ? '상인에게 팔 수 있어요.' : it.id === 'stone' ? '대장장이에게 가져가면 강화할 수 있어요.' : '스킬 창(K)에서 스킬을 배울 때 써요.'); return; }
  }
  refreshWins(); saveGame();
}
function quickPotion(kind) {
  const ids = kind === 'hp' ? ['potion', 'bigpotion', 'elixir'] : ['mana', 'elixir'];
  const idx = me.inv.findIndex(v => ids.includes(v.id));
  if (idx < 0) { floatText(me.x, me.y - 26, '포션이 없어!', '#ff7a8a'); return; }
  if ((me.potCd || 0) > 0) return;
  me.potCd = .8; useItem(idx);
}

// =====================================================================
// 서버 연결
// =====================================================================
// 인터넷에 올린 게임 서버 주소 (예: https://이름.onrender.com). 비어 있으면 배포 링크는 혼자 하기만 됨
const SERVER_URL = 'https://yurang-online.onrender.com';
const PAGES = location.hostname.endsWith('.github.io');   // 배포 링크로 들어온 경우
const REMOTE = PAGES ? SERVER_URL : '';

function connect(ch) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket((REMOTE ? REMOTE.replace(/^http/, 'ws') : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host) + '/ws?ch=' + ch.id);
    let ok = false;
    NET.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', name: me.name, token: token(), lvl: me.lvl }));
    ws.onmessage = e => {
      let msg; try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.t === 'welcome') {
        ok = true; NET.on = true; NET.id = msg.id; NET.ch = msg.ch; NET.chName = msg.name; NET.others.clear(); NET.party = null;
        state = World.createState(); for (const m of state.mons) m.seen = -9;
        sys(`${msg.name}에 들어왔어요! 지금 ${msg.count}명이 놀고 있어요.`);
        updateSrvBtn(); resolve();
      } else if (msg.t === 'full') reject(new Error('full'));
      else if (msg.t === 'banned') reject(new Error('banned'));
      else if (msg.t === 'locked') reject(new Error('locked'));
      else if (msg.t === 'taken') reject(new Error('taken'));
      else if (ok && NET.ws === ws) onNet(msg);
    };
    ws.onclose = () => {
      if (!ok) { reject(new Error('fail')); return; }
      if (NET.ws === ws) { goOffline(); if (playing) reconnect(ch); }
    };
    setTimeout(() => { if (!ok) { reject(new Error('fail')); try { ws.close(); } catch {} } }, 5000);
  });
}
// 연결이 끊기면 혼자 하기로 바꾸지 않고, 같은 서버에 될 때까지 다시 접속
async function reconnect(ch) {
  const job = NET.retry = {};
  sys('서버 연결이 끊겼어요. 다시 접속하는 중...');
  setRich($('srvBtn'), '{globe} 다시 접속 중 (나가기)'); delete $('srvBtn').dataset.t;
  for (let n = 0; NET.retry === job && playing; n++) {
    await new Promise(r => setTimeout(r, Math.min(15000, 2000 + n * 2000)));
    if (NET.retry !== job || !playing) return;
    try { await connect(ch); return; }
    catch (e) {
      if (e.message === 'banned' || e.message === 'taken') { NET.retry = null; updateSrvBtn(); sys('서버에 다시 들어갈 수 없어서 혼자 모드로 계속해요.'); return; }
    }
  }
}
// 화면을 안 보고 있으면 게임이 멈추므로, 서버 소식을 받을 때 내 위치를 보내서 연결을 유지
function sendPos() {
  NET.sentAt = Date.now();
  NET.send({ t: 'pos', x: Math.round(me.x), y: Math.round(me.y), dir: me.dir, mv: me.mv, lvl: me.lvl, job: me.job, adv: me.adv,
    hp: Math.ceil(me.hp), maxhp: stats().maxhp, dead: me.dead, title: me.title, mount: me.riding ? me.mount : '', look: lookKey(me.look), ride: me.seat || 0 });
}
function goOffline() {
  NET.retry = null;
  endTrade(); duel = null; if (me) { leaveRaid(); returnPending(); saveGame(); } raid = null; NET.mail = []; NET.auction = []; NET.role = ''; NET.event = null; NET.adm = null; showRole();
  const ws = NET.ws; NET.ws = null; NET.on = false; NET.party = null; NET.guild = null; NET.friends = []; NET.others.clear();
  if (ws) try { ws.close(); } catch {}
  state = World.createState();
  updateSrvBtn(); refreshWins();
}
function updateSrvBtn() { delete $('srvBtn').dataset.t; setRich($('srvBtn'), NET.on ? `{globe} ${NET.chName} (나가기)` : '{globe} 혼자 하기 (나가기)'); }
async function travel(ch, world = ch ? (ch.id > 3 ? 2 : 1) : me.world) {
  if (world === 2 && !me.w2 && me.lvl < MAX_LEVEL) return sys('별의 대륙은 Lv.100 부터 갈 수 있어요.');
  if (voyage) return;
  closeAll(); saveGame();
  goOffline(); tower = null; projs = []; drops = []; pets = []; timers = [];
  me.world = world; me.seat = 0; if (world === 2) me.w2 = true;
  startVoyage(ch ? ch.name : world === 2 ? '별의 대륙' : '혼자만의 바다');   // 항해 장면 (voyage.js)
  const trip = voyage;
  if (ch) {
    sys(`{ship} ${ch.name}(으)로 항해 중...`);
    try { await connect(ch); } catch (e) { sys(e.message === 'taken' ? '그 이름은 다른 사람이 쓰고 있어요.' : e.message === 'banned' ? '그 서버에는 들어갈 수 없어요.' : e.message === 'full' ? '그 서버는 꽉 찼어요.' : e.message === 'locked' ? '별의 대륙은 Lv.100 부터 갈 수 있어요.' : '항해에 실패했어요. 혼자 모드로 계속해요.'); }
  } else sys('{ship} 혼자만의 바다로 왔어요.');
  trip.ready = true;
}

function onNet(msg) {
  featureNet(msg); onlineNet(msg); manageNet(msg);
  if (msg.t === 's' && playing && me && Date.now() - (NET.sentAt || 0) > 5000) sendPos();
  if (msg.t === 's') {
    const seen = new Set();
    for (const a of msg.p) {
      const [id, name, job, adv, x, y, dir, mv, lvl, hp, maxhp, dead, title, guild, mount, look, ride] = a;
      if (id === NET.id) continue;
      seen.add(id);
      let o = NET.others.get(id);
      if (!o) { o = { id, rx: x, ry: y, anim: 0, bubble: '', bubbleT: 0 }; NET.others.set(id, o); }
      if (Math.hypot(o.rx - x, o.ry - y) > 300) { o.rx = x; o.ry = y; }
      Object.assign(o, { name, job: CLASSES[job] ? job : 'novice', adv, x, y, dir, mv, lvl, hp, maxhp, dead: !!dead, title, guild, mount, look, ride });
    }
    for (const id of [...NET.others.keys()]) if (!seen.has(id)) NET.others.delete(id);
    for (const a of msg.m) {
      const m = state.mons[a[0]]; if (!m) continue;
      const fresh = now - m.seen > .5 || (m.dead && !a[4]);
      m.x = a[1]; m.y = a[2]; m.hp = a[3]; m.dead = !!a[4]; m.face = a[5]; m.mv = a[6]; m.elite = !!a[7]; m.maxhp = a[8];
      if (fresh || m.rx === undefined) { m.rx = m.x; m.ry = m.y; }
      m.seen = now;
    }
  } else if (msg.t === 'hurt') { monStrike(msg.mid); takeHit(msg.n); }
  else if (msg.t === 'kill') onKill(msg.type, msg.x, msg.y, msg.elite, msg.share);
  else if (msg.t === 'dmg') { const m = state.mons[msg.mid]; if (m) m.flash = .12; }
  else if (msg.t === 'shot') {
    const from = NET.others.get(msg.id);
    if (msg.k === 'proj') { if (PROJ[msg.kind]) { shoot(msg.kind, msg.x, msg.y, msg.vx, msg.vy, 0, msg.col, false); if (msg.kind === 'big' && from) projs[projs.length - 1].job = from.job; } }
    else if (msg.k === 'sk') { if (from) MOTION.add(CLASSES[msg.job] ? msg.job : from.job, msg.kind, msg.x, msg.y, msg.r, msg.vx, msg.vy); }
    else drawEffect(msg.k, msg.x, msg.y, msg.r, msg.col, [msg.vx, msg.vy]);
    const o = NET.others.get(msg.id); if (o && Math.hypot(msg.vx, msg.vy) > .1) { o.hand ^= 1; o.swingT = SWING; o.swingA = Math.atan2(msg.vy, msg.vx); }
  } else if (msg.t === 'heal') { healMe(Math.round(stats().maxhp * msg.pct)); ring(me.x, me.y - 7, 30, '#7fe088'); }
  else if (msg.t === 'chat') {
    addChat(msg.name, msg.text, msg.id === NET.id, msg.scope);
    const who = msg.id === NET.id ? me : NET.others.get(msg.id);
    if (who && !msg.scope) { who.bubble = msg.text; who.bubbleT = 4; }
  } else if (msg.t === 'sys') sys(msg.text);
  else if (msg.t === 'p_ask') ask(`${msg.name}님이 파티에 초대했어요.`, () => NET.send({ t: 'p_ans', from: msg.from, ok: true }), () => NET.send({ t: 'p_ans', from: msg.from, ok: false }));
  else if (msg.t === 'party') { NET.party = msg.members.length ? msg : null; refreshWins(); }
  else if (msg.t === 'guild') { NET.guild = msg.g; me.perk = msg.g ? { bag: msg.g.up.bag, storage: msg.g.up.storage } : { bag: 0, storage: 0 }; refreshWins(); }
  else if (msg.t === 'g_created') { me.gold -= 1000; sys(`{castle} 길드 "${msg.name}" 를 만들었어요!`); saveGame(); }
  else if (msg.t === 'g_art_ok') { if (msg.charge) me.gold -= ART_PRICE; gForm.drawing = false; gForm.art = null; sys('{castle} 직접 그린 그림을 길드 로고로 정했어요!'); changed(); }
  else if (msg.t === 'glist') { NET.glist = msg.list; refreshWins(); }
}

// =====================================================================
// 업데이트
// =====================================================================
function canStand(x, y) {
  if (worldNo(x) !== worldNo(me.x) || (worldNo(x) === 1 && x > World.W1 * TS - 8)) return false;   // 헤엄쳐서 다른 세계로는 못 감
  const ski = me.riding && me.mount === 'ski';
  for (const [ox, oy] of [[-5, -4], [5, -4], [-5, 0], [5, 0]]) if (!World.walkable(state.map, x + ox, y + oy) && !(ski && onWater(x + ox, y + oy))) return false;
  return true;
}
function aimMouse() {
  const dx = mouse.x / S + camX - me.x, dy = mouse.y / S + camY - (me.y - 7), l = Math.hypot(dx, dy) || 1;
  me.aimX = dx / l; me.aimY = dy / l;
  me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
}
function updatePlayer(dt) {
  const st = stats();
  me.atkCd -= dt; me.hurtT -= dt; me.combatT -= dt; me.bubbleT -= dt; me.buffT -= dt; me.potCd -= dt; me.dummyFlash -= dt; me.swingT -= dt;
  for (const k in me.cds) me.cds[k] -= dt;
  if (voyage) { me.mv = 0; return; }
  if (me.dead) { me.deadT -= dt; if (me.deadT <= 0) respawn(); return; }
  let vx = 0, vy = 0;
  if (keys.KeyA || keys.ArrowLeft) vx--;
  if (keys.KeyD || keys.ArrowRight) vx++;
  if (keys.KeyW || keys.ArrowUp) vy--;
  if (keys.KeyS || keys.ArrowDown) vy++;
  if (me.seat) vx = vy = 0;   // 얻어 탄 동안은 운전자를 따라감
  me.mv = vx || vy ? 1 : 0;
  if (me.mv) {
    const l = Math.hypot(vx, vy); vx /= l; vy /= l;
    me.aimX = vx; me.aimY = vy;
    me.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 1 : 2) : (vy < 0 ? 3 : 0);
    const wading = World.tileAt(state.map, me.x, me.y) === T.SHALLOW;
    const ride = me.riding && MOUNTS[me.mount];
    const sp = ride && ride.water ? (onWater() ? ride.speed : ride.land) : (ride ? ride.speed : me.buffT > 0 ? 100 : 82) * (wading ? .8 : 1);
    if (canStand(me.x + vx * sp * dt, me.y)) me.x += vx * sp * dt;
    if (canStand(me.x, me.y + vy * sp * dt)) me.y += vy * sp * dt;
    me.anim += dt;
    tutEvent('move', sp * dt);
  }
  updateRide();
  if (mouse.down) { aimMouse(); attack(); }
  else if (keys.Space || keys.KeyJ) attack();

  const safe = World.inTown(me.x, me.y);
  if (me.combatT <= 0 || safe) me.hp = Math.min(st.maxhp, me.hp + st.maxhp * (safe ? .08 : .02) * dt);
  me.mp = Math.min(st.maxmp, me.mp + (1.5 + st.maxmp * .02) * dt);

  if (me.talkNpc && Math.hypot(me.talkNpc.x - me.x, me.talkNpc.y - me.y) > 60) { closeAll(); me.talkNpc = null; }

  for (const w of WAYPOINTS) if (!me.wp.includes(w.id) && Math.hypot(w.px - me.x, w.py - me.y) < 40) {
    me.wp.push(w.id); sys(`{crystal} 순간이동 비석 발견: ${w.name}! 지도(M)에서 언제든 올 수 있어요.`); saveGame();
  }
  const reg = World.regionAt(me.x, me.y);
  if (reg && reg.id !== me.region) { me.region = reg.id; banner(`${reg.name}`, reg.lv === '안전' ? '안전지대' : `권장 Lv.${reg.lv}`); }

  for (const d of drops) {
    if (d.gone || d.t < .35) continue;
    const dist = Math.hypot(d.x - me.x, d.y - me.y + 4);
    if (dist < 44) { d.x += (me.x - d.x) * dt * 6; d.y += (me.y - 4 - d.y) * dt * 6; }
    if (dist < 14) {
      if (d.k === 'gold') { SFX.play('gold'); me.gold += d.n; floatText(d.x, d.y - 10, `+${fmt(d.n)} G`, '#ffd84a', .9); d.gone = true; }
      else if (d.k === 'gear') { if (addGear(d.g)) { SFX.play(d.g.rar >= 2 ? 'rare' : 'item'); floatText(d.x, d.y - 12, gearName(d.g), RARITY[d.g.rar].col, .9); if (d.g.rar >= 3) sys(`{spark} ${RARITY[d.g.rar].name} 장비 획득: ${gearName(d.g)}`); d.gone = true; } else d.t = -2; }
      else if (addItem(d.id)) { SFX.play('item'); floatText(d.x, d.y - 10, STACK[d.id].name, '#8fd8ff', .9); d.gone = true; }
      else d.t = -2;
    }
  }

  for (const p of pets) {
    p.life -= dt; p.cd -= dt;
    let best = null, bd = 130;
    for (const m of liveMons()) { const d = Math.hypot(m.rx - p.x, monCY(m) - p.y); if (d < bd) { bd = d; best = m; } }
    const tx = best ? best.rx : me.x - 14, ty = best ? monCY(best) : me.y - 14, d = Math.hypot(tx - p.x, ty - p.y);
    if (d > (best ? 36 : 14)) { p.x += (tx - p.x) / d * 100 * dt; p.y += (ty - p.y) / d * 100 * dt; }
    if (best && bd < 70 && p.cd <= 0) { p.cd = .9; const dx = best.rx - p.x, dy = monCY(best) - p.y, l = Math.hypot(dx, dy) || 1; shoot('spirit', p.x, p.y, dx / l, dy / l, p.mult, p.col); }
  }
  pets = pets.filter(p => p.life > 0);
}

function update(dt) {
  now += dt;
  MOTION.update(dt);
  if (!NET.on) {
    const players = playing && !me.dead ? [{ id: 'me', x: me.x, y: me.y, dead: false }] : [];
    World.updateMonsters(state, players, dt, (pid, dmg, mid) => { monStrike(mid); takeHit(dmg); });
    for (const m of state.mons) { m.rx = m.x; m.ry = m.y; }
  } else {
    const k = Math.min(1, dt * 10);
    for (const m of state.mons) if (m.rx !== undefined) {
      if (Math.hypot(m.x - m.rx, m.y - m.ry) > 48) { m.rx = m.x; m.ry = m.y; }   // 순간이동
      else { m.rx += (m.x - m.rx) * k; m.ry += (m.y - m.ry) * k; }
    }
    for (const o of NET.others.values()) {
      o.rx += (o.x - o.rx) * Math.min(1, dt * 12); o.ry += (o.y - o.ry) * Math.min(1, dt * 12);
      if (o.mv) o.anim += dt; o.bubbleT -= dt;
    }
  }
  for (const m of state.mons) { if (m.flash > 0) m.flash -= dt; if (m.atkT > 0) m.atkT -= dt; }
  for (const o of NET.others.values()) if (o.swingT > 0) o.swingT -= dt;
  if (playing) { updatePlayer(dt); updateFeatures(dt); updateVoyage(dt); updateEvent(dt); updateRaid(dt); }

  for (const t of timers) { t.t -= dt; if (t.t <= 0) t.fn(); }
  timers = timers.filter(t => t.t > 0);
  const mons = projs.length ? liveMons() : [];
  for (const p of projs) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const t = World.tileAt(state.map, p.x, p.y);
    const boom = () => { SFX.play('boom'); ring(p.x, p.y, p.boom, p.col); sparks(p.x, p.y, p.col, 10); if (p.own) hitArea(p.x, p.y, p.boom, p.mult); };
    if (World.SOLID.has(t) && t !== T.WATER && t !== T.LAVA && t !== T.SKY && t !== T.VOID && !p.pierce) { if (p.boom) boom(); p.life = -1; continue; }
    if ((p.k === 'fire' || p.pierce) && Math.random() < .7) parts.push({ x: p.x, y: p.y, vx: rand(-15, 15), vy: rand(-25, 0), life: .3, col: p.col, s: p.pierce ? 2 : 1 });
    for (const m of mons) {
      if (m.dead || p.done.has(m.id) || Math.hypot(m.rx - p.x, monCY(m) - p.y) >= (p.pierce ? 11 : 7) + 6 * msize(m)) continue;
      p.done.add(m.id);
      if (p.boom) boom(); else if (p.own) hitMon(m, p.mult);
      if (!p.pierce) { p.life = -1; break; }
    }
    if (p.life <= 0 && p.boom && !p.done.size) boom();
  }
  projs = projs.filter(p => p.life > 0);
  for (const f of fx) f.t += dt;
  fx = fx.filter(f => f.t < f.life);
  for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; }
  parts = parts.filter(p => p.life > 0).slice(-400);
  for (const f of floats) { f.t += dt; f.y -= 22 * dt; }
  floats = floats.filter(f => f.t < 1);
  for (const d of drops) d.t += dt;
  drops = drops.filter(d => !d.gone && d.t < 90);

  if (playing && NET.on) {
    NET.sendT -= dt;
    if (NET.sendT <= 0) {
      NET.sendT = .1;
      sendPos();
    }
  }
}

// =====================================================================
// 그리기
// =====================================================================
const SWING = .24;
const AURA = [null, null, '#5fd068', '#4aa8ff', '#c060ff', '#ffb02a', '#ff5a5a', '#ff5ad0', '#8a5aff', '#5ad8ff', '#ffffff'];
function shadow(x, y, rx, a = .28) {
  ctx.globalAlpha = a; ctx.fillStyle = '#000';
  const w = Math.round(rx), X = Math.round(x), Y = Math.round(y), h = Math.max(1, Math.round(rx / 3));
  ctx.fillRect(X - w + 2, Y - h, w * 2 - 4, 1); ctx.fillRect(X - w, Y - h + 1, w * 2, Math.max(1, h * 2 - 1)); ctx.fillRect(X - w + 2, Y + h, w * 2 - 4, 1);
  ctx.globalAlpha = 1;
}
function aura(x, y, col, r) {
  ctx.globalAlpha = .55 + Math.sin(now * 4) * .2;
  for (let i = 0; i < 14; i++) if (i % 2) { const a = i / 14 * Math.PI * 2 + now * 2; pxDot(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r / 2.6, 1, col); }
  ctx.globalAlpha = 1;
}
// swing: 남은 시간(SWING → 0), ang: 공격 방향, hand: 왼손/오른손
function drawChar(job, adv, x, y, dir, mv, anim, alpha = 1, armed = true, swing = 0, ang = 0, hand = 0, look = null) {
  const motion = swing > 0 && ATTACK[job], k = motion ? 1 - swing / SWING : 0;   // 0 → 1
  const c = CLASSES[job];
  shadow(x, y, 6);
  if (adv >= 2) aura(x, y, AURA[adv], 9);
  if (adv >= 6 && c && c.hidden) for (let i = 0; i < adv - 4; i++) {   // 히든직업: 단계마다 늘어나는 도는 빛
    const a = now * 2.2 + i / (adv - 4) * Math.PI * 2;
    pxDot(ctx, x + Math.cos(a) * 13, y - 8 + Math.sin(a) * 6, i % 2 ? 2 : 3, i % 2 ? '#ffffff' : c.col);
  }
  if (look && look.set) aura(x, y, '#6aff9a', 13);
  const dead = alpha === .35;
  if (!dead) MOTION.gearBack(job, adv, x, y, dir, mv);
  if (mv && Math.random() < .08) parts.push({ x: x + rand(-4, 4), y: y - 1, vx: rand(-12, 12), vy: -18, life: .3, col: '#d8c8a8', s: 1 });
  if (adv >= 5 && Math.random() < .3) parts.push({ x: x + rand(-7, 7), y: y - rand(0, 14), vx: 0, vy: -50, life: .5, col: '#ffd84a', s: 1 });
  let bx = x, by = y;
  if (motion) {
    const [ox, oy] = motion.body(k, ang, hand); bx += ox; by += oy;
    dir = Math.abs(Math.cos(ang)) > Math.abs(Math.sin(ang)) ? (Math.cos(ang) < 0 ? 1 : 2) : (Math.sin(ang) < 0 ? 3 : 0);
  }
  ctx.globalAlpha = alpha;
  const fr = motion ? (k < .6 ? 1 : 0) : mv ? Math.floor(anim * 8) % 2 : 0;
  const sp = getChar(job, adv >= 4 ? 4 : adv >= 3 ? 3 : 0, look && look.dye ? DYES[look.dye][1] : '')[dir][fr];
  const wr = look && look.wr || 0, wp = look && look.wp || 0;
  const ic = armed && c && MOTION.weapon(job, wr), big = wr >= 4 ? 16 : 12;
  if (motion) ATTACK.setSkin(wr >= 4 && ic ? { key: 'legend' + job, icon: c.icon, img: ic.c } : null);
  const idle = () => { if (!ic || motion) return; const wx = Math.round(dir === 1 ? x - 1 - big : dir === 3 ? x - 11 : x + 1), wy = Math.round(y - 2 - big);
    MOTION.weaponGlow(wx + big / 2, wy + big / 2, wr, wp, c.col, false); ctx.drawImage(dir === 1 ? ic.f : ic.c, wx, wy, big, big); MOTION.weaponGlow(wx + big / 2, wy + big / 2, wr, wp, c.col, true); ctx.globalAlpha = alpha; };
  if (dir === 3) idle();
  if (motion && motion.back) { motion.back(k, ang, bx, by - 7, c.col, hand); ctx.globalAlpha = alpha; }
  const breathe = !mv && !motion && Math.sin(now * 2.6 + x * .1) > .3 ? 1 : 0;   // 가만히 서면 숨쉬기
  const body = () => {
    if (dead) { ctx.save(); ctx.translate(Math.round(x), Math.round(y - 5)); ctx.rotate(Math.PI / 2); ctx.drawImage(sp, -8, -8); ctx.restore(); }
    else ctx.drawImage(sp, Math.round(bx - 8), Math.round(by - 16 - (fr ? 1 : 0) + breathe), 16, 16 - breathe);
  };
  const up = motion && Math.sin(ang) < -.5;   // 위를 공격할 땐 모션이 몸 뒤로
  if (!up) body();
  if (motion) { motion.front(k, ang, bx, by - 7, c.col, hand); ctx.globalAlpha = alpha; }
  if (up) body();
  if (look && look.hat) drawHat(look.hat, bx, by - (fr ? 1 : 0));
  if (dir !== 3) idle();
  ctx.globalAlpha = 1;
  if (!dead) MOTION.gearFront(job, adv, bx, by - (fr ? 1 : 0), dir, mv);
}
function monStrike(mid) {
  const m = state.mons[mid]; if (!m || !playing) return;
  m.atkT = .25; m.atkA = Math.atan2(me.y - m.ry, me.x - m.rx);
  fx.push({ k: 'claw', x: me.x + rand(-3, 3), y: me.y - 8, col: MONS[m.type].c1, t: 0, life: .22 });
}
function drawMon(m) {
  const d = MONS[m.type], size = msize(m), s = 16 * size;
  const float = d.shape === 'ghost' || d.shape === 'bat' ? 3 + Math.sin(now * 3 + m.id) * 2 : 0;
  const bob = m.mv ? Math.abs(Math.sin(now * 10 + m.id)) * 1.5 : 0;
  const lunge = m.atkT > 0 ? Math.sin((1 - m.atkT / .25) * Math.PI) * 7 : 0, lx = lunge * Math.cos(m.atkA || 0), ly = lunge * Math.sin(m.atkA || 0);
  shadow(m.rx, m.ry, 6 * size);
  if (m.elite) aura(m.rx, m.ry, '#ffd84a', 9 * size);
  if (m.phase > 1) aura(m.rx, m.ry, m.phase > 2 ? '#b23aff' : '#ff3a2a', 9 * size + m.phase * 2);
  if (m.phase > 2 && Math.random() < .5) parts.push({ x: m.rx + rand(-8, 8) * size, y: m.ry - rand(0, 16) * size, vx: 0, vy: -36, life: .5, col: Math.random() < .5 ? '#b23aff' : '#ff5a2a', s: 2 });
  if (m.type === 'gumiho') for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) {   // 아홉 꼬리: 바깥부터 하나씩 테두리를 두르고 부채꼴로
    const a = -Math.PI / 2 + (i - 4) * .3 + Math.sin(now * 2.4 + i) * .05, seg = [];
    for (let k = 2; k <= 9; k++) {
      const r = k * 2.2 * size, bend = Math.sin(now * 3 + k * .5 + i) * k * .25 - (i - 4) * k * k * .07;
      seg.push([m.rx + Math.cos(a) * r - Math.sin(a) * bend, m.ry - s * .45 + Math.sin(a) * r + Math.cos(a) * bend, Math.max(2, Math.round([3, 4, 5, 6, 7, 7, 5, 3][k - 2] * size * .55)), k > 7 ? '#fff6e8' : i % 2 ? '#ff9a3a' : '#ffbc62']);
    }
    for (const [x, y, w] of seg) { ctx.fillStyle = OUT; ctx.fillRect(Math.round(x - w / 2) - 1, Math.round(y - w / 2) - 1, w + 2, w + 2); }
    for (const [x, y, w, col] of seg) { ctx.fillStyle = col; ctx.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w); }
  }
  ctx.globalAlpha = m.flash > 0 && Math.floor(now * 40) % 2 ? .4 : 1;
  ctx.drawImage(getMonSpr(m.type)[m.face < 0 ? 1 : 0], Math.round(m.rx - s / 2 + lx + (m.kx || 0)), Math.round(m.ry - s + 1 - bob - float + ly + (m.ky || 0)), s, s);
  ctx.globalAlpha = 1;
  if (m.hp < m.maxhp || d.boss || m.elite) {
    const w = 14 * size, y = m.ry - s - 4 - float;
    ctx.fillStyle = OUT; ctx.fillRect(Math.round(m.rx - w / 2) - 1, Math.round(y) - 1, w + 2, 4);
    ctx.fillStyle = m.elite ? '#ffb02a' : '#e8414f'; ctx.fillRect(Math.round(m.rx - w / 2), Math.round(y), w * clamp(m.hp / m.maxhp, 0, 1), 2);
  }
  if (playing && (d.boss || m.elite || Math.hypot(m.rx - me.x, m.ry - me.y) < 60)) {
    const diff = d.lv - me.lvl;
    labels.push({ x: m.rx, y: m.ry - s - 5 - float, text: `${d.boss ? '{crown} ' : ''}${m.title || `Lv.${d.lv} ${monName(m)}`}`, col: d.boss || m.elite ? '#ffd84a' : diff > 8 ? '#ff7a6a' : diff < -10 ? '#9a9aa8' : '#ffffff', small: !d.boss });
  }
}

function render() {
  if (voyage && playing) return drawVoyage();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = OUT; ctx.fillRect(0, 0, cv.width, cv.height);
  const cx = playing ? me.x : SPAWN.x + Math.sin(now * .05) * 1400, cy = playing ? me.y - 8 : SPAWN.y + Math.cos(now * .037) * 900;
  const [bx, bw] = worldBox(worldNo(cx));
  camX = clamp(cx - VW / 2, bx * TS, Math.max(bx * TS, (bx + bw) * TS - VW));
  camY = clamp(cy - VH / 2, 0, Math.max(0, MH * TS - VH));
  if (playing) { const [qx, qy] = MOTION.offset(); camX += qx; camY += qy; }
  camX = Math.round(camX * S) / S; camY = Math.round(camY * S) / S;
  ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S);

  const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(MW - 1, Math.ceil((camX + VW) / TS));
  const y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(MH - 1, Math.ceil((camY + VH) / TS));
  const wf = Math.floor(now * 2) % 2;
  const ground = World.ground;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * MW + x, t = state.map[i], g = DECO[t] || t === T.BLOCK ? ground[i] : t, v = TILES[g], h = Math.abs((x * 7 + y * 13) ^ (x * y));
    ctx.drawImage(g === T.WATER || g === T.LAVA || g === T.SHALLOW ? v[wf] : v[h % v.length], x * TS, y * TS);
    const mine = BLEND[g];
    if (mine === undefined) continue;
    for (let d = 0; d < 4; d++) {
      const nx = x + [0, 1, 0, -1][d], ny = y + [-1, 0, 1, 0][d];
      if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
      const j = ny * MW + nx, n = DECO[state.map[j]] || state.map[j] === T.BLOCK ? ground[j] : state.map[j];
      if (n !== g && BLEND[n] > mine) ctx.drawImage(getEdge(n, d, h % 3), x * TS, y * TS);
    }
  }
  const vis = (x, y, m = 60) => x > camX - m && x < camX + VW + m && y > camY - m && y < camY + VH + m;
  PLAZA.floor(vis);
  if (tower || raid) {   // 탑 안에서는 경기장 바깥(바다)이 안 보이게 덮음
    const R = World.ARENA, x0 = R.x0 * 16, y0 = R.y0 * 16, x1 = (R.x1 + 1) * 16, y1 = (R.y1 + 1) * 16;
    ctx.fillStyle = '#0c0916';
    ctx.fillRect(camX - 2, camY - 2, VW + 4, y0 - camY + 2); ctx.fillRect(camX - 2, y1, VW + 4, camY + VH + 2 - y1);
    ctx.fillRect(camX - 2, y0, x0 - camX + 2, y1 - y0); ctx.fillRect(x1, y0, camX + VW + 2 - x1, y1 - y0);
  }

  for (const w of WAYPOINTS) if (vis(w.px, w.py)) {
    const on = playing && me.wp.includes(w.id), b = Math.sin(now * 3) * 2;
    shadow(w.px, w.py + 6, 8);
    ctx.fillStyle = OUT; ctx.fillRect(w.px - 5, w.py - 14 + b, 10, 16);
    ctx.fillStyle = on ? '#6ad8ff' : '#6a6a7a'; ctx.fillRect(w.px - 4, w.py - 13 + b, 8, 14);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(w.px - 2, w.py - 11 + b, 2, 5);
    labels.push({ x: w.px, y: w.py - 17, text: '순간이동 비석', col: '#8fd8ff', small: true });
  }
  for (const d of drops) {
    if (!vis(d.x, d.y)) continue;
    const b = Math.sin(now * 4 + d.x) * 1.5;
    if (d.k === 'gold') {
      ctx.fillStyle = OUT; ctx.fillRect(Math.round(d.x - 3), Math.round(d.y - 6 + b), 6, 6);
      ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(d.x - 2), Math.round(d.y - 5 + b), 4, 4);
    } else {
      let ic;
      if (d.k === 'gear') { ic = getIcon(d.g.slot === 'weapon' ? CLASSES[me.job].icon : SLOT_ICON[d.g.slot], RARITY[d.g.rar].col); if (d.g.rar >= 2) { ctx.globalAlpha = .35; ctx.fillStyle = RARITY[d.g.rar].col; ctx.fillRect(Math.round(d.x) - 1, Math.round(d.y) - 40, 2, 34); ctx.globalAlpha = 1; } }
      else ic = getIcon(STACK[d.id].icon, STACK[d.id].col);
      ctx.drawImage(ic.c, Math.round(d.x - 6), Math.round(d.y - 11 + b), 12, 12);
    }
  }

  raidFloor();

  const ents = [];
  PLAZA.entities(ents, vis); featureEntities(ents, vis); raidEntities(ents);
  for (let y = y0; y <= Math.min(MH - 1, y1 + 2); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(MW - 1, x1 + 1); x++) {
    const t = state.map[y * MW + x], set = DECO[t];
    if (!set) continue;
    const h = Math.abs((x * 31) ^ (y * 17)), img = set[h % set.length], ox = (h % 5) - 2, oy = (h % 3) - 1;
    ents.push([y * TS + 14 + oy, () => ctx.drawImage(img, x * TS + 8 - (img.width >> 1) + ox, y * TS + 15 - img.height + oy)]);
  }
  for (const p of World.PORTALS) if (vis(p.px, p.py)) ents.push([p.py - 6, () => {
    ctx.fillStyle = OUT; ctx.fillRect(p.px - 13, p.py - 26, 6, 30); ctx.fillRect(p.px + 7, p.py - 26, 6, 30); ctx.fillRect(p.px - 10, p.py - 31, 20, 8);
    ctx.fillStyle = '#c8c4d8'; ctx.fillRect(p.px - 12, p.py - 25, 4, 28); ctx.fillRect(p.px + 8, p.py - 25, 4, 28); ctx.fillRect(p.px - 9, p.py - 30, 18, 6);
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + now * 3, r = (i * 3 + now * 14) % 8; pxDot(ctx, p.px + Math.cos(a) * r, p.py - 11 + Math.sin(a) * r * 1.5, 2, i % 3 ? p.col : '#ffffff'); }
    labels.push({ x: p.px, y: p.py - 32, text: p.name, col: p.col, small: true });
    if (playing && Math.hypot(p.px - me.x, p.py - me.y) < 26) labels.push({ x: p.px, y: p.py - 40, text: '[E] 들어가기', col: '#ffffff', small: true });
  }]);
  for (const m of state.mons) if (!m.dead && m.rx !== undefined && (!NET.on || now - m.seen < .5) && vis(m.rx, m.ry)) ents.push([m.ry, () => drawMon(m)]);
  for (const n of NPCS) if (vis(n.x, n.y)) ents.push([n.y, () => {
    if (n.id === 'dummy') { shadow(n.x, n.y, 7); ctx.drawImage(DUMMY_SPR, n.x - 8 + (playing && me.dummyFlash > 0 ? Math.sin(now * 80) * 1.5 : 0), n.y - 16); }
    else drawChar(n.id, 0, n.x, n.y, 0, 0, 0, 1, false);
    let mark = '';
    if (playing) {
      if (n.id === 'chief') mark = !me.mqOn && me.mq < MAIN_QUESTS.length ? ' {excl}' : me.mqOn && me.mqN >= MAIN_QUESTS[me.mq].n ? ' {ask}' : '';
      if (n.id === 'master' && me.adv < 10 && me.lvl >= ADV_LEVELS[me.adv] && (me.adv || me.tut >= TUTORIAL.length)) mark = ' {excl}';
      if (n.id === 'daily' && me.attend.last !== today()) mark = ' {gift}';
    }
    labels.push({ x: n.x, y: n.y - 18, text: n.name + mark, col: '#ffe066' });
  }]);
  const nameLabel = (o, x, y, col, hp) => {
    labels.push({ x, y: y - 18, text: `Lv.${o.lvl} ${o.name}`, col, hp });
    const sub = [o.title, o.guild && `<${o.guild}>`].filter(Boolean).join(' ');
    if (sub) labels.push({ x, y: y - 24, text: sub, col: '#c9a8ff', small: true });
    if (o.bubbleT > 0) labels.push({ x, y: y - 33, bubble: o.bubble });
  };
  for (const o of NET.others.values()) if (vis(o.rx, o.ry)) ents.push([o.ry, () => {
    const driver = o.ride && (o.ride === NET.id ? me : NET.others.get(o.ride));
    if (driver) { labels.push({ x: o.rx, y: o.ry - 30 - 8 * (passengersOf(o.ride).indexOf(o.id) + 1), text: o.name, col: '#8fd8ff', small: true }); return; }   // 그림은 운전자 쪽에서
    if (isVehicle(o.mount)) drawRidden(o, o.mount, o.rx, o.ry);
    else {
      if (o.mount) drawMount(o.mount, o.rx, o.ry, o.dir === 1 ? -1 : 1, o.mv);
      drawChar(o.job, o.adv, o.rx, o.ry - (o.mount ? 9 : 0), o.dir, o.mount ? 0 : o.mv, o.anim, o.dead ? .35 : 1, !o.mount, o.swingT, o.swingA, o.hand, parseLook(o.look));
    }
    const inParty = NET.party && NET.party.members.includes(o.id);
    nameLabel(o, o.rx, o.ry, inParty ? '#7fe088' : '#8fd8ff', o.hp / (o.maxhp || 1));
  }]);
  if (playing) ents.push([me.y, () => {
    if (me.seat) { labels.push({ x: me.x, y: me.y - 30 - 8 * (passengersOf(me.seat).indexOf(NET.id) + 1), text: me.name, col: '#ffffff', small: true }); return; }
    const car = me.riding && isVehicle(me.mount);
    if (car) drawRidden(me, me.mount, me.x, me.y);
    else if (me.riding) drawMount(me.mount, me.x, me.y, me.dir === 1 ? -1 : 1, me.mv);
    if (!car) drawChar(me.job, me.adv, me.x, me.y - (me.riding ? 9 : 0), me.dir, me.riding ? 0 : me.mv, me.anim, me.dead ? .35 : me.hurtT > 0 && Math.floor(now * 20) % 2 ? .45 : 1, !me.riding && !me.fishing, me.swingT, me.swingA, me.hand, parseLook(lookKey(me.look)));
    nameLabel({ lvl: me.lvl, name: me.name, title: me.title, guild: NET.guild && NET.guild.name, bubble: me.bubble, bubbleT: me.bubbleT }, me.x, me.y, '#ffffff');
    const seat = boardable();
    if (seat) labels.push({ x: seat.rx, y: seat.ry - 40, text: '[E] 같이 타기', col: '#ffffff', small: true });
    const n = !me.dead && nearNpc();
    if (n && n.id !== 'dummy') labels.push({ x: n.x, y: n.y - 30, text: '[E] 말 걸기', col: '#ffffff', small: true });
  }]);
  ents.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());

  for (const p of pets) MOTION.pet(p);
  for (const p of projs) {
    if (p.job) { MOTION.projHead(p); continue; }
    const a = Math.atan2(p.vy, p.vx);
    if (p.k === 'arrow' || p.k === 'dagger' || p.k === 'bullet') {
      const step = p.k === 'dagger' ? Math.floor(now * 30) % 16 : angStep(a);
      ctx.drawImage(rotated('p' + p.k + p.col, projSprite(p.k, p.col), step), Math.round(p.x - 12), Math.round(p.y - 12));
    } else {
      const big = p.pierce ? 2 : 1, ux = Math.cos(a), uy = Math.sin(a), f = Math.floor(now * 16) % 2;
      for (let i = 5; i >= 1; i--) pxDot(ctx, p.x - ux * i * 3 * big + rand(-1, 1), p.y - uy * i * 3 * big + rand(-1, 1), Math.max(1, (6 - i) >> 1) * big, p.col);
      if (p.k === 'ice' || p.pierce) { pxLine(ctx, p.x - ux * 5 * big, p.y - uy * 5 * big, p.x + ux * 6 * big, p.y + uy * 6 * big, 3 * big, p.col); pxLine(ctx, p.x - ux * 3, p.y - uy * 3, p.x + ux * 5 * big, p.y + uy * 5 * big, big, '#ffffff'); }
      else { pxDot(ctx, p.x, p.y, 4, p.col); pxDot(ctx, p.x, p.y, 6 - f * 4, p.col); pxDot(ctx, p.x + (f ? 3 : 0), p.y + (f ? 0 : 3), 2, p.col); pxDot(ctx, p.x - (f ? 3 : 0), p.y - (f ? 0 : 3), 2, p.col); pxDot(ctx, p.x, p.y, 2, '#ffffff'); }
    }
  }
  for (const f of fx) {
    const k = f.t / f.life, q = Math.floor(k * 6) / 6;   // 뚝뚝 끊기는 픽셀 애니메이션
    ctx.globalAlpha = k < .6 ? 1 : 1 - (k - .6) / .4;
    if (f.k === 'swing') {
      const a0 = f.a - 1.4, sweep = Math.min(1, k * 1.8);
      pxSlash(ctx, f.x, f.y, f.r + 4 + q * 5, a0 + Math.max(0, k - .4) * 2.4, a0 + 2.8 * sweep, f.col);
    } else if (f.k === 'ring') {
      const r = f.r * (.35 + q * .65);
      pxRing(ctx, f.x, f.y, r, 3, f.col, 6, now * 4); pxRing(ctx, f.x, f.y, r - 3, 2, '#ffffff', 2, -now * 6);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pxLine(ctx, f.x + Math.cos(a) * r * .65, f.y + Math.sin(a) * r * .65, f.x + Math.cos(a) * r * .85, f.y + Math.sin(a) * r * .85, 2, f.col); }
    } else if (f.k === 'nova') {
      for (let j = 0; j < 4; j++) pxRing(ctx, f.x, f.y, f.r * q - j * 14, 5 - j, j % 2 ? '#ffffff' : f.col, j + 3, now * 3 * (j % 2 ? 1 : -1));
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = f.r * q; pxLine(ctx, f.x + Math.cos(a) * r * .5, f.y + Math.sin(a) * r * .5, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, i % 2 ? 2 : 4, f.col); }
    } else if (f.k === 'bolt') {
      for (let i = 0; i + 1 < f.pts.length; i++) pxLine(ctx, f.pts[i][0], f.pts[i][1], f.pts[i + 1][0], f.pts[i + 1][1], 4, f.col);
      for (let i = 0; i + 1 < f.pts.length; i++) pxLine(ctx, f.pts[i][0], f.pts[i][1], f.pts[i + 1][0], f.pts[i + 1][1], 2, '#ffffff');
    } else if (f.k === 'sk') {
      MOTION.draw(f, k);
    } else if (f.k === 'claw') {
      for (let i = -1; i <= 1; i++) { const l = Math.min(1, k * 2) * 12; pxLine(ctx, f.x + i * 4 - 5, f.y - 6, f.x + i * 4 - 5 + l * .7, f.y - 6 + l, 2, f.col); pxDot(ctx, f.x + i * 4 - 5 + l * .7, f.y - 6 + l, 2, '#ffffff'); }
    }
    ctx.globalAlpha = 1;
  }
  for (const p of parts) { ctx.globalAlpha = clamp(p.life * 3, 0, 1); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  ctx.globalAlpha = 1;

  if (playing) drawFishing();
  PLAZA.night(vis);
  if (playing) { drawWeather(); drawEvent(); }
  if (playing) drawGuide();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const fs = Math.round(S * 3) + 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
  const sx = x => (x - camX) * S, sy = y => (y - camY) * S;
  for (const l of labels) {
    if (l.text && l.text.includes('{')) { const m = l.text.match(/\{([a-z]+)\}/); l.icon = m && m[1]; l.text = l.text.replace(/\s*\{[a-z]+\}\s*/g, ''); }
    if (l.bubble) {
      ctx.font = `${fs}px Galmuri11, sans-serif`;
      const w = ctx.measureText(l.bubble).width + 14, h = fs + 10, X = sx(l.x), Y = sy(l.y);
      ctx.fillStyle = OUT; ctx.fillRect(X - w / 2 - 2, Y - h - 2, w + 4, h + 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(X - w / 2, Y - h, w, h);
      ctx.fillStyle = OUT; ctx.fillText(l.bubble, X, Y - 4);
      continue;
    }
    ctx.font = `${l.small ? fs - 3 : fs - 1}px Galmuri11, sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.strokeText(l.text, sx(l.x), sy(l.y));
    ctx.fillStyle = l.col; ctx.fillText(l.text, sx(l.x), sy(l.y));
    if (l.icon && ICON_IMG[l.icon]) { const s = fs + 2, w = ctx.measureText(l.text).width; ctx.drawImage(ICON_IMG[l.icon], Math.round(sx(l.x) - w / 2 - s - 3), Math.round(sy(l.y) - s), s, s); }
    if (l.hp !== undefined) {
      const w = 12 * S;
      ctx.fillStyle = OUT; ctx.fillRect(sx(l.x) - w / 2 - 1, sy(l.y) + 1, w + 2, 5);
      ctx.fillStyle = '#7fe088'; ctx.fillRect(sx(l.x) - w / 2, sy(l.y) + 2, w * clamp(l.hp, 0, 1), 3);
    }
  }
  labels = [];
  for (const f of floats) {
    ctx.globalAlpha = clamp(2 - f.t * 2, 0, 1);
    ctx.font = `bold ${Math.round((fs + 2) * f.size * (1 + Math.max(0, .14 - f.t) * (f.size > 1 ? 6 : 3)))}px Galmuri11, sans-serif`;
    ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.strokeText(f.text, sx(f.x), sy(f.y));
    ctx.fillStyle = f.col; ctx.fillText(f.text, sx(f.x), sy(f.y));
  }
  ctx.globalAlpha = 1;
  if (playing) MOTION.drawCutin();
  if (playing) drawMini();
}

function drawMap(g, w, h, full) {
  const [bx, bw] = worldBox(worldNo(me.x));
  const sw = full ? bw : 96, sh = full ? MH : 72, k = w / sw;
  const ox = full ? bx : clamp(me.x / TS - sw / 2, bx, bx + bw - sw), oy = full ? 0 : clamp(me.y / TS - sh / 2, 0, MH - sh);
  g.imageSmoothingEnabled = false; g.fillStyle = OUT; g.fillRect(0, 0, w, h);
  g.drawImage(miniBase, ox, oy, sw, sh, 0, 0, w, h);
  const dot = (x, y, col, s) => { g.fillStyle = col; g.fillRect((x / TS - ox) * k - s / 2, (y / TS - oy) * k - s / 2, s, s); };
  for (const way of WAYPOINTS) dot(way.px, way.py, me.wp.includes(way.id) ? '#6ad8ff' : '#55556a', full ? 8 : 6);
  for (const p of World.PORTALS) dot(p.px, p.py, p.col, full ? 8 : 6);
  for (const m of state.mons) if (MONS[m.type].boss && !m.dead && (!NET.on || now - m.seen < .5)) dot(m.x, m.y, '#ff3a4a', full ? 9 : 7);
  for (const o of NET.others.values()) dot(o.x, o.y, NET.party && NET.party.members.includes(o.id) ? '#7fe088' : '#8fd8ff', full ? 6 : 5);
  drawMarkers(dot, full);
  const gt = guideTarget();
  if (gt) { const gx = clamp((gt.x / TS - ox) * k, 5, w - 5), gy = clamp((gt.y / TS - oy) * k, 5, h - 5); g.fillStyle = OUT; g.fillRect(gx - 5, gy - 5, 10, 10); g.fillStyle = Math.floor(now * 4) % 2 ? '#ffe04a' : '#ffffff'; g.fillRect(gx - 3, gy - 3, 6, 6); }
  dot(me.x, me.y, OUT, full ? 10 : 8); dot(me.x, me.y, '#ffffff', full ? 6 : 5);
}
function drawMini() { drawMap($('mini').getContext('2d'), 176, 132, false); }

// =====================================================================
// 입력
// =====================================================================
function usePortal() {
  const p = World.PORTALS.find(p => Math.hypot(p.px - me.x, p.py - me.y) < 26);
  if (!p) return false;
  tower = null; SFX.play('portal'); closeAll(); me.x = p.to.px; me.y = p.to.py; pets = []; drops = []; projs = []; timers = [];
  ring(me.x, me.y - 8, 34, p.col, .6);
  return true;
}
function nearNpc() {
  let best = null, bd = 30;
  for (const n of NPCS) { const d = Math.hypot(n.x - me.x, n.y - me.y); if (d < bd) { bd = d; best = n; } }
  return best;
}
addEventListener('keydown', e => {
  const chatIn = $('chatIn');
  if (e.target === chatIn) {
    if (e.key === 'Enter') { sendChat(); chatIn.blur(); }
    else if (e.key === 'Escape') chatIn.blur();
    return;
  }
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') e.target.dispatchEvent(new Event('submitname')); return; }
  if (!playing) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (voyage) return;
  keys[e.code] = true;
  if (e.repeat) return;
  const win = { KeyI: 'inv', KeyC: 'char', KeyK: 'skill', KeyL: 'quest', KeyM: 'map', KeyP: 'party', KeyG: 'guild', KeyB: 'dex', KeyH: 'pet', KeyN: 'craft', KeyU: 'social', KeyT: 'tower', KeyO: 'rank', KeyZ: 'emote', KeyJ: 'help', KeyX: 'mail', KeyY: 'auction', KeyF: 'look' }[e.code];
  if (win) toggleWin(win);
  else if (e.key === 'Enter') { e.preventDefault(); chatIn.focus(); }
  else if (e.key === 'Escape') closeAll();
  else if (e.code === 'KeyE') { if (!me.dead && !usePortal()) { const n = nearNpc(); if (n && !me.fishing) talkTo(n); else interact(); } }
  else if (/^Digit[1-6]$/.test(e.code)) useSkill(+e.code.slice(5) - 1);
  else if (e.code === 'KeyV') toggleMount();
  else if (e.code === 'KeyQ') quickPotion('hp');
  else if (e.code === 'KeyR') quickPotion('mp');
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });
$('chatIn').addEventListener('focus', () => { for (const k in keys) keys[k] = false; });
cv.addEventListener('mousedown', e => { if (playing && e.button === 0) mouse.down = true; });
addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('contextmenu', e => e.preventDefault());
