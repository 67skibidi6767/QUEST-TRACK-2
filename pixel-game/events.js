// 특별한 날 이벤트: 날짜를 보고 보너스, 선물, 꽃잎/눈 같은 효과를 켬
'use strict';
// 음력 명절은 해마다 날짜가 달라서 표로 적어 둠 [월, 일]
const LUNAR = { seollal: { 2027: [2, 7], 2028: [1, 27], 2029: [2, 13], 2030: [2, 3] }, chuseok: { 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12] } };
const EVENTS = [
  { id: 'newyear', name: '새해 이벤트',     from: [1, 1],   to: [1, 3],   xp: 2,   gold: 1.5, fall: 'confetti', gift: { gold: 5000, items: [['elixir', 3], ['stone', 5]] } },
  { id: 'seollal', name: '설날 이벤트',     lunar: 'seollal',             xp: 1.5, gold: 2,   fall: 'confetti', gift: { gold: 8000, items: [['stew', 3], ['stone', 5]] } },
  { id: 'valentine', name: '발렌타인 이벤트', from: [2, 14], to: [2, 14], xp: 1.5, gold: 1.2, fall: 'heart',    gift: { gold: 1000, items: [['elixir', 2]] } },
  { id: 'white',   name: '화이트데이 이벤트', from: [3, 14], to: [3, 14], xp: 1.2, gold: 1.5, fall: 'heart',    gift: { gold: 1000, items: [['bigpotion', 10]] } },
  { id: 'arbor',   name: '식목일 이벤트',   from: [4, 5],   to: [4, 5],   xp: 1.5, gold: 1.2, fall: 'leaf',     gift: { gold: 1000, items: [['stone', 3]] } },
  { id: 'kids',    name: '어린이날 이벤트', from: [5, 5],   to: [5, 5],   xp: 2,   gold: 2,   fall: 'confetti', gift: { gold: 5000, items: [['egg', 1], ['elixir', 3]] } },
  { id: 'chuseok', name: '추석 이벤트',     lunar: 'chuseok',             xp: 1.5, gold: 2,   fall: 'leaf',     gift: { gold: 8000, items: [['stew', 3], ['egg', 1]] } },
  { id: 'hangul',  name: '한글날 이벤트',   from: [10, 9],  to: [10, 9],  xp: 1.5, gold: 1.5, fall: 'confetti', gift: { gold: 2000, items: [['stone', 5]] } },
  { id: 'halloween', name: '핼러윈 이벤트', from: [10, 25], to: [10, 31], xp: 1.5, gold: 1.5, fall: 'leaf',     gift: { gold: 2000, items: [['egg', 1]] } },
  { id: 'xmas',    name: '크리스마스 이벤트', from: [12, 24], to: [12, 26], xp: 2,  gold: 1.5, fall: 'snow',    gift: { gold: 5000, items: [['egg', 1], ['elixir', 3]] } },
  { id: 'yearend', name: '연말 이벤트',     from: [12, 31], to: [12, 31], xp: 2,   gold: 2,   fall: 'snow',     gift: { gold: 3000, items: [['stone', 5]] } },
];

function eventOn(date) {
  const y = date.getFullYear(), md = (date.getMonth() + 1) * 100 + date.getDate();
  return EVENTS.find(e => {
    if (!e.lunar) return md >= e.from[0] * 100 + e.from[1] && md <= e.to[0] * 100 + e.to[1];
    const day = LUNAR[e.lunar][y];   // 명절은 앞뒤 하루까지
    return !!day && Math.abs(new Date(y, date.getMonth(), date.getDate()) - new Date(y, day[0] - 1, day[1])) <= 86400000 * 1.2;
  }) || null;
}
// 서버의 관리자가 정한 것이 있으면 그것을 따르고, 없으면 날짜대로
function todayEvent() {
  const set = NET.on && NET.event;
  if (!set || set.mode === 'auto') return eventOn(new Date());
  if (set.mode === 'off') return null;
  const preset = EVENTS.find(e => e.id === set.id);
  return { ...set, gift: preset ? preset.gift : null };
}
const eventBonus = e => `경험치 ${e.xp}배 · 골드 ${e.gold}배`;

let eventT = 0, eventWarned = '';
function updateEvent(dt) {
  if ((eventT -= dt) > 0 || voyage) return;
  eventT = 1;
  const e = todayEvent(), box = $('eventBox');
  box.classList.toggle('hidden', !e);
  if (!e) return;
  setRich(box, `{gift} ${e.name} · ${eventBonus(e)}`);
  // 선물은 캐릭터마다 이벤트 한 번에 한 번
  const key = e.id + '-' + new Date().getFullYear();
  me.events = me.events || {};
  if (!e.gift || me.events[key]) return;
  if (me.inv.length + e.gift.items.length > invCap()) { if (eventWarned !== key) { eventWarned = key; sys('{gift} 가방을 비우면 이벤트 선물을 받을 수 있어요!'); } return; }
  me.events[key] = true;
  me.gold += e.gift.gold;
  for (const [id, n] of e.gift.items) addItem(id, n);
  banner(e.name + '!', eventBonus(e));
  sys(`{gift} 이벤트 선물: ${fmt(e.gift.gold)} G, ${e.gift.items.map(([id, n]) => `${STACK[id].name} x${n}`).join(', ')}`);
  SFX.play('levelup'); saveGame();
}

// 하늘에서 눈, 꽃가루, 낙엽, 하트가 내림
function drawEvent() {
  const e = todayEvent();
  if (!e || tower || raid) return;
  const cols = { snow: ['#ffffff', '#dff2ff'], confetti: ['#ff6a8a', '#ffe04a', '#6ad8ff', '#8aff9a'], leaf: ['#e8803a', '#c8483a', '#f0b43c'], heart: ['#ff6a9a', '#ffa8c8'] }[e.fall];
  const W_ = VW + 40, H_ = VH + 20;
  for (let i = 0; i < 70; i++) {
    const sp = 14 + (i % 5) * 6;
    const x = camX - 20 + (((i * 97.3 + Math.sin(now * .8 + i) * 14 - camX + now * (i % 3) * 3) % W_) + W_) % W_;
    const y = camY - 10 + (((i * 53.7 + now * sp - camY) % H_) + H_) % H_;
    ctx.fillStyle = cols[i % cols.length];
    const px = Math.round(x), py = Math.round(y);
    if (e.fall === 'heart') { ctx.fillRect(px, py, 2, 2); ctx.fillRect(px + 3, py, 2, 2); ctx.fillRect(px, py + 1, 5, 2); ctx.fillRect(px + 1, py + 3, 3, 1); ctx.fillRect(px + 2, py + 4, 1, 1); }
    else if (e.fall === 'snow') ctx.fillRect(px, py, i % 4 ? 1 : 2, i % 4 ? 1 : 2);
    else ctx.fillRect(px, py, Math.floor(now * 6 + i) % 2 ? 3 : 1, 2);
  }
}

// 시작 화면에도 오늘 이벤트를 알려 줌
if (todayEvent()) setRich($('eventNote'), `{gift} 지금은 ${todayEvent().name} 중! ${eventBonus(todayEvent())}, 선물도 있어요`);
