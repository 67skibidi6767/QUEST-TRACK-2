// 게임 쪽 온라인 추가 기능: 우편, 경매장, 파티 보스 던전
'use strict';
let raid = null;   // { type, rx, ry, hp, maxhp, tele, phase, room, mobs }
const newRef = () => Math.random().toString(36).slice(2, 10);
const stripK = ({ k, ...it }) => it;
const itemLabel = it => `${itemName(it)}${it.n > 1 ? ' x' + it.n : ''}`;

// 보낸 물건은 서버가 답할 때까지 따로 적어 둠. 실패하거나 끊기면 돌려받음
function hold(item, gold) { const ref = newRef(); me.pending[ref] = { item, gold }; return ref; }
function refund(ref) {
  const h = me.pending[ref]; if (!h) return;
  if (h.item) giveBack(h.item);
  me.gold += h.gold; delete me.pending[ref];
}
function returnPending() { if (me && me.pending) for (const ref in me.pending) refund(ref); }

// ---------- 우편 ----------
let draft = { to: '', gold: '', text: '', idx: -1 };
function sendDraft() {
  const friend = (NET.friends || []).find(f => f.uid === draft.to);
  const gold = clamp(Math.floor(+draft.gold || 0), 0, me.gold), it = me.inv[draft.idx];
  if (!friend) return sys('받을 친구를 골라 줘.');
  if (!gold && !it && !draft.text) return sys('보낼 것이나 편지를 적어 줘.');
  if (it) me.inv.splice(draft.idx, 1);
  me.gold -= gold;
  const item = it ? { ...it } : null, ref = hold(item, gold);
  NET.send({ t: 'm_send', ref, to: friend.uid, gold, item: item && { ...item, k: ref }, text: draft.text });
  draft = { to: draft.to, gold: '', text: '', idx: -1 };
  changed();
}

// ---------- 경매장 ----------
let sellIdx = -1, sellPrice = '';
function auctionSell() {
  const it = me.inv[sellIdx], price = Math.floor(+sellPrice || 0);
  if (!it) return sys('팔 물건을 골라 줘.');
  if (price < 1) return sys('가격을 적어 줘.');
  me.inv.splice(sellIdx, 1); sellIdx = -1; sellPrice = '';
  const ref = hold({ ...it }, 0);
  NET.send({ t: 'a_post', ref, price, item: { ...it, k: ref } });
  changed();
}
function auctionBuy(a) {
  if (me.gold < a.price) return sys('골드가 모자라요.');
  if (me.inv.length >= invCap()) return sys('가방이 꽉 찼어요.');
  me.gold -= a.price;
  NET.send({ t: 'a_buy', ref: hold(null, a.price), id: a.id, price: a.price });
  changed();
}

// ---------- 던전 ----------
const RAID_REWARD = [{ lv: 10, gold: 1500, stone: 3, egg: .15 }, { lv: 40, gold: 8000, stone: 8, egg: .3 }, { lv: 70, gold: 25000, stone: 15, egg: .6 }, { lv: 30, gold: 12000, stone: 10, egg: .4 }];   // 마지막은 길드 보스
function raidTargets() {   // 지금 때릴 수 있는 것: 졸개들 또는 보스
  if (!raid) return [];
  const face = x => me.x < x ? -1 : 1;
  const list = [...raid.mobs.values()].filter(m => m.hp > 0).map(m => Object.assign(m, { face: face(m.rx), seen: now }));
  if (raid.hp > 0) list.push({ raid: true, boss: true, id: -7, type: raid.type, rx: raid.rx, ry: raid.ry, hp: raid.hp, maxhp: raid.maxhp, dead: false, elite: false,
    face: face(raid.rx), mv: 1, flash: raid.flash, seen: now, phase: raid.phase, grow: raid.grow, title: raid.name });
  return list;
}
function raidHit(m, d, crit) {
  NET.send({ t: 'r_hit', dmg: d, mob: m.mob }); SFX.play(crit ? 'crit' : 'hit'); me.combatT = 4;
  if (m.mob) { m.flash = .12; m.hp -= d; MOTION.hit(m, crit); } else raid.flash = .12;
  floatText(m.rx + rand(-8, 8), m.ry - 16 * msize(m) - 2, fmt(d) + (crit ? '!' : ''), crit ? '#ffd84a' : '#ffffff', crit ? 1.3 : 1);
  sparks(m.rx, monCY(m), '#ffffff', 3, 50);
}
function leaveRaid() {
  if (!raid) return;
  raid = null;
  if (me && !me.dead) { me.x = home().x; me.y = home().y; }
}

function onlineNet(msg) {
  if (msg.t === 'mail') { NET.mail = msg.list; refreshWins(); }
  else if (msg.t === 'auction') { NET.auction = msg.list; refreshWins(); }
  else if (msg.t === 'done') {
    const h = me.pending[msg.ref];
    if (!msg.ok) refund(msg.ref);
    else { delete me.pending[msg.ref]; if (h && msg.get && validItem(msg.get)) giveBack(stripK(msg.get)); }
    sys(msg.text); saveGame(); refreshWins();
  } else if (msg.t === 'm_got') {
    if (msg.item && validItem(msg.item)) giveBack(stripK(msg.item));
    me.gold += msg.gold; SFX.play('item'); saveGame(); refreshWins();
  } else if (msg.t === 'r_enter') {
    closeAll(); tower = null; me.seat = 0; me.riding = false; me.fishing = null; drops = []; pets = []; projs = []; timers = [];
    me.x = ARENA_C.x + rand(-40, 40); me.y = ARENA_C.y + 70; me.hp = stats().maxhp;
    raid = { rx: ARENA_C.x, ry: ARENA_C.y - 50, hp: 0, maxhp: 1, tele: [], flash: 0, phase: 1, grow: 1, room: msg.guild ? 3 : 0, mobs: new Map(), name: msg.name };
    banner(msg.guild ? '길드 보스' : '보스 던전', msg.name); SFX.play('boss');
  } else if (msg.t === 'r_s' && raid) {
    Object.assign(raid, { type: msg.type, x: msg.x, y: msg.y, hp: msg.hp, maxhp: msg.maxhp, tele: msg.tele, phase: msg.phase, grow: msg.grow });
    const alive = new Set();
    for (const [i, type, x, y, hp, maxhp, elite] of msg.mobs) {
      let m = raid.mobs.get(i);
      if (!m) raid.mobs.set(i, m = { raid: true, mob: i, id: -100 - i, type, rx: x, ry: y, hp, maxhp, elite: !!elite, mv: 1, flash: 0, dead: false });
      Object.assign(m, { x, y, hp }); alive.add(i);
    }
    for (const i of raid.mobs.keys()) if (!alive.has(i)) raid.mobs.delete(i);
  } else if (msg.t === 'r_room' && raid) {
    raid.room = msg.room;
    banner(msg.room === 3 ? '보스 방' : `${msg.room}번 방`, msg.room === 3 ? raid.name : '졸개를 모두 물리쳐!'); SFX.play(msg.room === 3 ? 'boss' : 'success');
  } else if (msg.t === 'r_clear' && raid) { sys('{sword} 방을 정리했어요! 다음 방으로...'); me.hp = Math.min(stats().maxhp, me.hp + Math.round(stats().maxhp * .3)); }
  else if (msg.t === 'r_down' && raid) {
    sparks(msg.x, msg.y - 8, MONS[msg.type].c1, 16); SFX.play('kill'); gainXp(Math.round(needXp(me.lvl) * (msg.elite ? .03 : .01)));
  } else if (msg.t === 'r_phase' && raid) {
    banner(msg.phase === 3 ? '보스가 폭주했어요!' : '보스가 분노했어요!', msg.phase === 3 ? '마지막 힘을 내!' : '공격이 거세져요'); SFX.play('boss'); MOTION.shake(msg.phase * 3, .5);
  }
  else if (msg.t === 'r_boom' && raid && !me.dead) {
    ring(msg.x, msg.y, msg.r, '#ff6a3a', .4); SFX.play('boom');
    if (Math.hypot(me.x - msg.x, me.y - msg.y) < msg.r) {
      const dmg = Math.round(stats().maxhp * msg.pct);
      if (me.god) return;
      me.hp -= dmg; me.hurtT = .35; me.combatT = 4; floatText(me.x, me.y - 24, '-' + fmt(dmg), '#ff5a6a'); SFX.play('hurt');
      if (me.hp <= 0) die();
    }
  } else if (msg.t === 'r_end') { if (raid) { leaveRaid(); if (msg.text) sys(msg.text); } }
  else if (msg.t === 'r_win' && raid) {
    const rw = RAID_REWARD[msg.tier];
    me.gold += rw.gold; addItem('stone', rw.stone); if (Math.random() < rw.egg) { addItem('egg'); sys('{gift} 펫 알이 나왔어요!'); }
    gainXp(Math.round(needXp(me.lvl) * .25));
    sys(`{trophy} ${msg.tier === 3 ? '길드 보스' : '던전 보스'} 처치! ${fmt(rw.gold)} G, 강화석 ${rw.stone}개${msg.tier === 3 ? ', 길드 포인트 +300' : ''}`);
    banner(msg.tier === 3 ? '길드 보스 격파!' : '던전 성공!', `${fmt(rw.gold)} G`); SFX.play('levelup'); saveGame();
  }
}

function updateRaid(dt) {
  if (!raid) return;
  if (raid.x !== undefined) { raid.rx += (raid.x - raid.rx) * Math.min(1, dt * 10); raid.ry += (raid.y - raid.ry) * Math.min(1, dt * 10); }
  if (raid.flash > 0) raid.flash -= dt;
  for (const m of raid.mobs.values()) {
    if (m.x !== undefined) { m.rx += (m.x - m.rx) * Math.min(1, dt * 10); m.ry += (m.y - m.ry) * Math.min(1, dt * 10); }
    if (m.flash > 0) m.flash -= dt;
  }
  if (me.dead) raid = null;
}
function raidFloor() {   // 터지기 전에 바닥에 뜨는 빨간 원
  if (!raid) return;
  const tint = ['', '#2a6aff', '#8a3aff', raid.phase > 2 ? '#c81a4a' : '#ff6a2a'][raid.room];   // 방마다 바닥 빛깔
  if (tint) { ctx.globalAlpha = .1; ctx.fillStyle = tint; ctx.fillRect(camX, camY, VW + 2, VH + 2); ctx.globalAlpha = 1; }
  for (const [x, y, r, k] of raid.tele) {
    ctx.globalAlpha = .18 + k * .22; ctx.fillStyle = '#ff3a3a';
    ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; pxRing(ctx, x, y, r, 2, k > .7 ? '#ffe04a' : '#ff5a4a', 12, now * 3);
  }
}
function raidEntities(ents) {
  for (const m of raidTargets()) ents.push([m.ry, () => drawMon(m)]);
}

// ---------- 창 ----------
const pickGrid = (selected, pick) => el('div', 'grid', ...me.inv.map((it, i) => { const c = itemCell(it, () => pick(i)); if (i === selected) c.classList.add('picked'); return c; }));
const field = (props, get, set) => { const i = el('input', { ...props, value: get() }); i.oninput = () => set(i.value); return i; };
const needServer = title => [title, el('p', { textContent: '서버에 접속해야 쓸 수 있어요.' })];

Object.assign(WINDOWS, {
  mail: () => {
    if (!NET.on) return needServer('{gift} 우편함');
    const friends = NET.friends || [], box = NET.mail || [];
    if (curTab === 0) return ['{gift} 우편함', tabs([`받은 우편 ${box.length}`, '보내기']),
      box.length ? box.map(m => row(m.item && validItem(m.item) ? itemIcon(m.item) : null,
        info(`${m.from}${m.text ? ' : ' + m.text : ''}`, [m.gold ? `${fmt(m.gold)} G` : '', m.item && validItem(m.item) ? itemLabel(m.item) : ''].filter(Boolean).join(' · ') || '편지'),
        btn('받기', () => { if (m.item && me.inv.length >= invCap()) return sys('가방이 꽉 찼어요.'); NET.send({ t: 'm_take', id: m.id }); }, 'green'))) : el('p', { textContent: '우편이 없어요.' })];
    const sel = el('select', null, el('option', { value: '', textContent: '받을 친구' }), ...friends.map(f => el('option', { value: f.uid, textContent: f.name })));
    sel.value = draft.to; sel.onchange = () => draft.to = sel.value;
    const it = me.inv[draft.idx];
    return ['{gift} 우편함', tabs([`받은 우편 ${box.length}`, '보내기']),
      el('p', { textContent: '친구에게는 접속 안 해도 보낼 수 있어요.' }),
      row(sel, field({ type: 'number', placeholder: '골드', min: 0 }, () => draft.gold, v => draft.gold = v)),
      row(field({ maxLength: 60, placeholder: '편지' }, () => draft.text, v => draft.text = v), btn('보내기', sendDraft, 'green')),
      el('p', { textContent: it ? `같이 보낼 물건: ${itemLabel(it)} (다시 누르면 빼요)` : '아래 가방에서 같이 보낼 물건을 누를 수 있어요.' }),
      pickGrid(draft.idx, i => { draft.idx = draft.idx === i ? -1 : i; renderWin(); })];
  },
  auction: () => {
    if (!NET.on) return needServer('{coin} 경매장');
    const list = (NET.auction || []).filter(a => validItem(a.item)), head = ['{coin} 경매장', tabs(['사기', '팔기', '내가 올린 것'])];
    const line = (a, button) => row(itemIcon(a.item), info(itemLabel(a.item), `${itemSub(a.item)} · ${a.name}`), el('div', 'price', fmt(a.price) + ' G'), button);
    if (curTab === 0) { const l = list.filter(a => !a.mine); return [...head, l.length ? l.map(a => line(a, btn('사기', () => ask(`${itemLabel(a.item)}을(를) ${fmt(a.price)} G 에 살까요?`, () => auctionBuy(a)), 'green', me.gold < a.price))) : el('p', { textContent: '팔고 있는 물건이 없어요.' }), btn('새로고침', () => NET.send({ t: 'a_list' }), 'gray')]; }
    if (curTab === 2) { const l = list.filter(a => a.mine); return [...head, l.length ? l.map(a => line(a, btn('내리기', () => NET.send({ t: 'a_cancel', id: a.id }), 'gray'))) : el('p', { textContent: '올린 물건이 없어요.' })]; }
    const it = me.inv[sellIdx];
    return [...head, el('p', { textContent: '팔리면 수수료 5%를 뺀 골드가 우편으로 와요.' }),
      row(el('span', { textContent: it ? itemLabel(it) : '아래에서 물건을 골라 줘' }), field({ type: 'number', placeholder: '가격', min: 1 }, () => sellPrice, v => sellPrice = v), btn('올리기', auctionSell, 'green')),
      pickGrid(sellIdx, i => { sellIdx = i; renderWin(); })];
  },
  raid: () => {
    if (!NET.on) return needServer('{crown} 파티 보스 던전');
    return ['{crown} 파티 보스 던전',
      el('p', { textContent: '파티장이 열면 파티원이 같이 들어가요. 혼자서도 돼요. 졸개 방 두 곳을 지나면 보스 방! 바닥의 빨간 원이 터지기 전에 피해. 보스는 체력이 줄면 더 사나워져요.' }),
      raid ? btn('던전에서 나가기', () => { closeAll(); leaveRaid(); }, 'gray') : RAID_REWARD.slice(0, 3).map((rw, i) => {
        const boss = Object.values(MONS).filter(m => m.boss).sort((a, b) => Math.abs(a.lv - rw.lv) - Math.abs(b.lv - rw.lv))[0];
        return row(info(`${['쉬움', '보통', '어려움'][i]}: ${boss.name}`, `Lv.${rw.lv} 부터 · ${fmt(rw.gold)} G, 강화석 ${rw.stone}개, 경험치, 가끔 펫 알`),
          btn('들어가기', () => { closeAll(); NET.send({ t: 'r_start', tier: i }); }, 'green', me.lvl < rw.lv)); })];
  },
});
