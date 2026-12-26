// 화면 창들: 시작 화면, 가방, 능력치, 스킬, 퀘스트, 지도, 파티, 길드, 상점, 대장간, 전직, 채팅
'use strict';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

// 태그를 쉽게 만드는 도우미 (글자는 항상 textContent 로 넣어서 안전하게)
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (typeof props === 'string') e.className = props; else if (props) Object.assign(e, props);
  if (props && hasIcon(props.textContent)) e.replaceChildren(rich(props.textContent));
  for (const k of kids.flat(Infinity)) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
}
const btn = (text, fn, cls = '', disabled = false) => el('button', { className: 'btn ' + cls, textContent: text, onclick: e => { SFX.play('click'); fn(e); }, disabled });
const small = t => el('small', { textContent: t });
const row = (...kids) => el('div', 'row', ...kids);
const info = (title, sub, col) => el('div', 'info', el('span', { textContent: title, style: col ? 'color:' + col : '' }), sub ? small(sub) : null);
const icon = (name, col) => el('img', { src: getIcon(name, col).url });
const itemIcon = it => it.gear ? icon(it.slot === 'weapon' ? CLASSES[me.job].icon : SLOT_ICON[it.slot], RARITY[it.rar].col) : icon(STACK[it.id].icon, STACK[it.id].col);
const itemName = it => it.gear ? `[${RARITY[it.rar].name}] ${gearName(it)}` : STACK[it.id].name;
const itemSub = it => {
  if (it.gear) return `Lv.${it.lv} · ${statText(gearStats(it))}`;
  const d = STACK[it.id];
  if (d.type === 'use') return it.id === 'reset' ? '스탯 포인트를 돌려받아요' : [d.hp && `HP ${d.hp * 100}%`, d.mp && `MP ${d.mp * 100}%`].filter(Boolean).join(' · ') + ' 회복';
  return d.type === 'junk' ? '상점에 팔 수 있어요' : it.id === 'stone' ? '장비 강화 재료' : '스킬 배우기에 필요';
};

// ---------- 시작 화면 ----------
const MAX_CHARS = 2;   // 이 브라우저에서 만들 수 있는 캐릭터 수
function buildTitle() {
  const sv = $('saved'); sv.replaceChildren();
  $('delAsk').classList.add('hidden'); $('titleMsg').textContent = '';
  for (const s of savedList()) sv.append(el('span', 'save',
    el('button', { textContent: `${s.name} · Lv.${s.lvl} ${jobName(s.job, s.adv)}`, onclick: () => { $('nameIn').value = s.name; onName(); } }),
    el('button', { className: 'del', textContent: '삭제', onclick: () => askDelete(s) })));
  onName(); refreshServers();
}
// 캐릭터 삭제: 되돌릴 수 없으니 한 번 더 물어봄
function askDelete(s) {
  const box = $('delAsk');
  box.replaceChildren(
    el('div', { textContent: `정말 "${s.name}" (Lv.${s.lvl} ${jobName(s.job, s.adv)}) 캐릭터를 지울까요? 장비와 골드까지 모두 사라지고 되돌릴 수 없어요.` }),
    row(btn('지우기', () => deleteChar(s.name)), btn('취소', () => box.classList.add('hidden'), 'gray')));
  box.classList.remove('hidden');
}
function deleteChar(name) {
  const token = localStorage.getItem('pxrpg2token:' + name);
  if (token && location.protocol.startsWith('http')) fetch(REMOTE + '/release', { method: 'POST', body: JSON.stringify({ name, token }) }).catch(() => {});
  localStorage.removeItem(saveKey(name)); localStorage.removeItem('pxrpg2token:' + name);
  if ($('nameIn').value.trim() === name) $('nameIn').value = '';
  buildTitle();
}
function onName() {
  const n = $('nameIn').value.trim(), s = n && loadSave(n);
  $('saveInfo').textContent = s ? `저장된 캐릭터: Lv.${s.lvl} ${jobName(s.job, s.adv)} — 이어서 할게요!` : (!n ? '' : savedList().length >= MAX_CHARS ? `새 캐릭터는 더 못 만들어요. (최대 ${MAX_CHARS}개)` : `새 캐릭터! (${savedList().length + 1}/${MAX_CHARS}) 모험가로 시작해서 Lv.5 에 직업을 골라요.`);
}
async function fetchChannels() {
  if (!location.protocol.startsWith('http')) return null;
  try {
    if (PAGES && !REMOTE) return null;
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), REMOTE ? 70000 : 2000);   // 쉬던 인터넷 서버는 깨어나는 데 1분쯤 걸림
    const r = await fetch(REMOTE + '/channels', { signal: ctl.signal, cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function refreshServers() {
  if (playing) return;
  if (REMOTE && !$('servers').children.length) { $('servers').append(btn('혼자 하기', () => start(null), 'gray')); $('srvNote').textContent = '서버를 깨우는 중이에요. 1분쯤 걸릴 수 있어요.'; }
  const list = await fetchChannels();
  if (playing) return;
  const box = $('servers'); box.replaceChildren();
  for (const c of (list || []).filter(c => c.id <= 3)) box.append(btn(`${c.name}  (${c.count}/${c.max}명)`, () => start(c), '', c.count >= c.max));
  box.append(btn('혼자 하기', () => start(null), 'gray'));
  $('srvNote').textContent = list ? '같은 서버를 골라야 친구가 보여요. 게임 안에서는 항구의 선장에게 말하면 서버를 옮길 수 있어요.'
    : PAGES ? '혼자 하기로 모험을 시작해 보세요!'
    : '지금은 서버가 꺼져 있어서 혼자 하기만 돼요. 친구랑 하려면 pixel-game/서버켜기.bat 을 켜고 http://localhost:3000 으로 들어와요.';
}
async function start(ch) {
  if (playing || me) return;
  const name = $('nameIn').value.trim();
  if (!name) { $('titleMsg').textContent = '이름을 먼저 적어 줘!'; $('nameIn').focus(); return; }
  const saved = loadSave(name);
  if (!saved && savedList().length >= MAX_CHARS) { $('titleMsg').textContent = `캐릭터는 ${MAX_CHARS}개까지만 만들 수 있어요. 위의 저장된 캐릭터를 골라 줘!`; return; }
  me = Object.assign(newChar(name), saved || {});
  const redo = migrate(saved);
  me.count = { ...newChar('').count, ...me.count };
  returnEscrow();   // 거래 중에 꺼졌다면 돌려받음
  returnPending();
  const st = stats();
  me.hp = clamp(me.hp, 1, st.maxhp); me.mp = clamp(me.mp, 0, st.maxmp);
  me.world = 1; me.seat = 0;
  Object.assign(me, { x: SPAWN.x, y: SPAWN.y, dir: 0, mv: 0, anim: 0, aimX: 0, aimY: 1, atkCd: 0, hurtT: 0, combatT: 0, buffT: 0, buffPow: 1,
    potCd: 0, dummyFlash: 0, foodT: 0, foodPow: 1, emote: '', emoteT: 0, riding: false, fishing: null, cds: {}, dead: false, deadT: 0, bubble: '', bubbleT: 0, region: 'grass', talkNpc: null });
  projs = []; fx = []; drops = []; floats = []; parts = []; pets = []; timers = [];
  $('chatLog').replaceChildren();
  if (ch) {
    $('titleMsg').textContent = `${ch.name}에 들어가는 중...`;
    try { await connect(ch); }
    catch (e) { me = null; NET.ws = null; $('titleMsg').textContent = e.message === 'taken' ? '이미 있는 이름이에요. 다른 이름을 써 줘!' : e.message === 'banned' ? '관리자가 접속을 막았어요.' : e.message === 'full' ? '그 서버는 꽉 찼어요.' : '서버에 못 들어갔어요. 서버가 켜져 있는지 확인해 줘!'; return; }
  } else { state = World.createState(); sys('혼자 하기 모드예요.'); }
  $('titleMsg').textContent = '';
  playing = true;
  if (redo) sys('밸런스가 바뀌어서 스탯을 되돌렸어요. C 를 눌러 다시 찍어 주세요.');
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden');
  updateSrvBtn();
  if (me.tut < TUTORIAL.length) sys(`{cap} 튜토리얼 시작! ${TUTORIAL[me.tut].text}`);
  if (me.attend.last !== today()) sys('{gift} 오늘의 출석 보상이 있어요! 마을의 게시판지기에게 가 봐.');
  saveGame(); updateHud();
}
function backToTitle() {
  saveGame(); goOffline();
  tower = null; trade = null; duel = null; voyage = null; raid = null; playing = false; me = null; closeAll();
  $('ask').classList.add('hidden'); $('deadMsg').classList.add('hidden');
  $('hud').classList.add('hidden'); $('title').classList.remove('hidden');
  buildTitle();
}

// ---------- 창 관리 ----------
let curWin = null, curTab = 0, smithSel = null;
function openWin(name, tab = 0) {
  if (curWin === 'trade' && name !== 'trade') closeAll();
  if (name === 'rank' && NET.on) NET.send({ t: 'rank_get' });
  if (name === 'mail' && NET.on) NET.send({ t: 'm_list' });
  if (name === 'auction' && NET.on) NET.send({ t: 'a_list' });
  if (name === 'admin' && NET.on) adm('list');
  curWin = name; curTab = tab; smithSel = null;
  $('win').classList.remove('hidden'); renderWin(); $('winBody').scrollTop = 0;
  if (name === 'inv') tutEvent('open_inv');
  if (name === 'guild' && NET.on && !NET.guild) NET.send({ t: 'g_list' });
}
function toggleWin(name) { if (curWin === name) closeAll(); else openWin(name); }
function closeAll() { if (curWin === 'trade' && trade) { NET.send({ t: 'tr_cancel' }); trade = null; returnEscrow(); sys('거래를 취소했어요.'); } curWin = null; $('win').classList.add('hidden'); }
function refreshWins() { if (curWin && me) renderWin(); }
function renderWin() {
  const box = $('winBody'), top = box.scrollTop;
  const [title, ...nodes] = WINDOWS[curWin]();
  $('winTitle').replaceChildren(rich(title));
  box.replaceChildren(...nodes.flat(Infinity).filter(Boolean));
  box.scrollTop = top;
}
const tabs = names => el('div', 'tabs', ...names.map((n, i) => btn(n, () => { curTab = i; smithSel = null; renderWin(); $('winBody').scrollTop = 0; }, i === curTab ? '' : 'gray')));
const changed = () => { saveGame(); refreshWins(); updateHud(); };
const pay = g => { if (me.gold < g) { sys('골드가 부족해요.'); return false; } me.gold -= g; return true; };

function invList(box, onClick) {
  return el('div', 'grid', ...Array.from({ length: Math.max(invCap(box), box.length) }, (_, i) => {
    const it = box[i], d = el('div', 'slot');
    if (it) {
      d.append(itemIcon(it));
      if (it.n > 1) d.append(el('span', { textContent: it.n }));
      if (it.gear && it.plus) d.append(el('span', { textContent: '+' + it.plus }));
      if (it.gear) d.style.borderColor = RARITY[it.rar].col;
      d.onclick = () => onClick(i);
      d.onmouseenter = () => { const tip = $('tip'); if (tip) tip.textContent = `${itemName(it)} — ${itemSub(it)}`; };
    }
    return d;
  }));
}
const tipBox = text => el('div', { id: 'tip', textContent: text });

const WINDOWS = {
  inv: () => ['{bag} 가방',
    el('div', 'equip', ...Object.entries(SLOTS).map(([slot, label]) => {
      const g = me.equip[slot];
      const d = el('div', 'eq', g ? itemIcon(g) : null, el('span', { textContent: g ? gearName(g) : label + ' 없음', style: g ? 'color:' + RARITY[g.rar].col : 'color:#776e88' }));
      if (g) { d.title = `${itemName(g)}\n${itemSub(g)}\n(누르면 벗기)`; d.onclick = () => { if (addGear(g)) { delete me.equip[slot]; changed(); } }; }
      return d;
    })),
    el('div', 'tabs', btn('{sword} 가장 좋은 장비 장착', () => { equipBest(); updateHud(); }, 'green'), el('span', { textContent: `전투력 ${fmt(power())}`, style: 'align-self:center;font-size:13px;color:#ffd84a' })),
    invList(me.inv, i => { useItem(i); updateHud(); }),
    tipBox(`골드 ${fmt(me.gold)} G · 아이템을 누르면 쓰거나 장착해요.`)],

  char: () => {
    const st = stats(), c = CLASSES[me.job];
    const add = (k, n) => { const v = Math.min(n, me.pt); if (!v) return; me.stats[k] += v; me.pt -= v; tutEvent('stat'); changed(); };
    return ['{chart} 캐릭터',
      el('p', { textContent: `${me.name} · Lv.${me.lvl} ${jobName(me.job, me.adv)}${me.job !== 'novice' ? ` (주 능력치: ${STAT_NAMES[CLASSES[baseJob()].main]})` : ''}` }),
      el('p', { textContent: `공격 ${fmt(st.atk)} · 방어 ${fmt(st.def)} · HP ${fmt(st.maxhp)} · MP ${fmt(st.maxmp)} · 치명타 ${(st.crit * 100).toFixed(1)}%` }),
      el('p', { textContent: (() => { const s = setOf(me.equip); return s.count >= 2 ? `{star} ${s.name} 세트 ${s.count}부위: ${SET_STEPS.filter(x => s.count >= x[0]).map(x => x[1]).join(' · ')}` : `세트 효과: 같은 이름의 장비를 2 · 4 · 6개 입으면 ${SET_STEPS.map(x => x[1]).join(' / ')}`; })() }),
      el('p', { textContent: `남은 스탯 포인트: ${me.pt}` }),
      Object.entries(STAT_NAMES).map(([k, n]) => row(info(`${n}  ${me.stats[k]}${st[k] > me.stats[k] ? ` (+${st[k] - me.stats[k]})` : ''}`,
        { str: '공격력', dex: '공격 속도 (궁수·총사 공격력)', int: 'MP (마법 직업 공격력)', vit: 'HP와 방어력', luk: '치명타 (도적 공격력)' }[k]),
        btn('+1', () => add(k, 1), '', !me.pt), btn('+10', () => add(k, 10), '', !me.pt))),
      btn('자동 분배', () => { while (me.pt > 0) { const n = me.pt % 5; me.stats[n === 0 || n === 1 ? 'vit' : CLASSES[baseJob()].main]++; me.pt--; } tutEvent('stat'); changed(); }, 'green', !me.pt),
      el('h3', { textContent: '{trophy} 업적과 칭호' }),
      ACHIEVEMENTS.map(([id, title, desc, get, goal]) => {
        const done = me.ach.includes(id), have = Math.min(goal, get({ ...me.count, lvl: me.lvl }));
        return row(info(title, `${desc} (${fmt(have)}/${fmt(goal)})`, done ? '#ffd84a' : '#8a82a0'),
          done ? btn(me.title === title ? '착용 중' : '칭호 달기', () => { me.title = me.title === title ? '' : title; changed(); }, me.title === title ? 'green' : '') : null);
      })];
  },

  skill: () => {
    if (me.job === 'novice') return ['{spark} 스킬', el('p', { textContent: 'Lv.5 에 직업을 고르면 스킬을 배울 수 있어요.' })];
    const list = Object.values(SKILLS).filter(s => s.job === me.job || s.job === me.base).sort((a, b) => !!CLASSES[b.job].hidden - !!CLASSES[a.job].hidden);
    return ['{spark} 스킬',
      el('p', { textContent: `스킬 포인트 ${me.sp} · 전직해도 스킬은 직접 배워야 해요. 2차부터는 비급서가 필요해요 (정예·보스가 떨어뜨림).` }),
      list.map(s => {
        const lv = me.skills[s.id] || 0, locked = me.adv < s.tier;
        const need = lv ? '' : [s.book && `${STACK[s.book].name} 1개 (보유 ${countItem(s.book)})`, s.learnGold && `${fmt(s.learnGold)} G`].filter(Boolean).join(', ');
        const can = !locked && me.sp > 0 && lv < 5 && (lv || ((!s.book || countItem(s.book)) && me.gold >= s.learnGold));
        const learn = () => {
          if (!lv) { if (s.book) removeItem(s.book); me.gold -= s.learnGold; const f = me.bar.indexOf(null); if (f >= 0) me.bar[f] = s.id; }
          SFX.play('quest'); me.sp--; me.skills[s.id] = lv + 1; sys(`{spark} ${s.name} ${lv ? 'Lv.' + (lv + 1) : '습득'}!`); changed();
        };
        return row(info(`[${ADV_LABEL[s.tier - 1]}] ${s.name} ${lv ? 'Lv.' + lv : ''}`,
          `${SKILL_DESC[s.type]} · MP ${s.mp} · ${s.cd}초${need ? ' · 필요: ' + need : ''}`, locked ? '#776e88' : lv ? s.col : '#fff'),
          lv ? el('select', { title: '스킬 칸', onchange: e => { const i = +e.target.value; me.bar = me.bar.map(v => v === s.id ? null : v); if (i >= 0) me.bar[i] = s.id; changed(); } },
            ...[-1, 0, 1, 2, 3, 4, 5].map(i => el('option', { value: i, textContent: i < 0 ? '빼기' : (i + 1) + '번 칸', selected: me.bar.indexOf(s.id) === i }))) : null,
          btn(locked ? '전직 필요' : lv >= 5 ? '최대' : lv ? '강화' : '배우기', learn, '', !can));
      })];
  },

  quest: () => {
    const list = questList(), cur = trackedQuest(list);
    const guide = id => btn(cur && cur.id === id ? '안내 중' : '길 안내', () => { me.track = id; changed(); }, cur && cur.id === id ? 'green' : 'blue');
    const all = MAIN_QUESTS.length;
    return ['{scroll} 퀘스트',
      el('h3', { textContent: `메인 퀘스트 전체 진행도  ${me.mq}/${all}` }), qbar(me.mq, all),
      el('h3', { textContent: '지금 하는 퀘스트' }),
      list.map(q => row(el('div', 'info', el('span', { textContent: `{${q.icon}} ${q.title}` }), small(`${q.text}${q.count ? '  ' + q.count : ''}`), qbar(q.have, q.need)), guide(q.id))),
      el('h3', { textContent: '메인 퀘스트 목록' }),
      MAIN_QUESTS.map((q, i) => row(info(`${i < me.mq ? '{check} ' : i === me.mq ? '{arrow} ' : ''}${i + 1}. ${q.title}`, `권장 Lv.${q.lv} · ${fmt(q.gold)} G · ${i < me.mq ? '완료' : i === me.mq ? '진행할 차례' : '아직'}`, i < me.mq ? '#7fe088' : i === me.mq ? '#ffd84a' : '#8a82a0')))];
  },

  dex: () => ['{book} 몬스터 도감', World.REGIONS.filter(r => r.id !== 'harbor').slice().sort((a, b) => parseInt(a.lv) - parseInt(b.lv)).map(r => [
    el('h3', { textContent: `${r.name} (Lv.${r.lv})` }),
    Object.values(MONS).filter(m => m.region === r.id).map(m => row(
      el('img', { src: me.dex[m.id] ? getMonSpr(m.id)[0].toDataURL() : '', className: me.dex[m.id] ? '' : 'unknown' }),
      info(me.dex[m.id] ? `${m.boss ? '{crown} ' : ''}${m.name}  Lv.${m.lv}` : '???', me.dex[m.id] ? `HP ${fmt(m.hp)} · 공격 ${fmt(m.atk)} · 처치 ${fmt(me.dex[m.id])}` : '아직 잡은 적 없음')))])],

  map: () => {
    const [bx, bw] = worldBox(worldNo(me.x));
    const c = canvas(bw * 2, World.H * 2); c.className = 'bigmap'; drawMap(c.getContext('2d'), c.width, c.height, true);
    const g = c.getContext('2d'); g.font = '12px Galmuri11, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = OUT; g.fillStyle = '#fff';
    for (const r of World.REGIONS.filter(r => !!r.seed2 === (worldNo(me.x) === 2))) { const p = r.seed2 || r.seed || { cloud: [292, 40], abyss: [292, 128], blossom: [388, 90] }[r.id]; const x = (p[0] - bx) * 2, y = p[1] * 2, t = `${r.name} ${r.lv}`; g.strokeText(t, x, y); g.fillText(t, x, y); }
    return ['{map} 세계 지도', c,
      el('p', { textContent: '발견한 순간이동 비석 (싸우는 중에는 못 써요)' }),
      el('div', 'tabs', ...WAYPOINTS.filter(w => worldNo(w.px) === (me.world || 1)).map(w => btn(w.name, () => {
        if (me.combatT > 0 || me.dead) { sys('싸우는 중에는 순간이동할 수 없어요.'); return; }
        tower = null; me.seat = 0; SFX.play('portal'); me.x = w.px; me.y = w.py + 14; if (!canStand(me.x, me.y)) me.y = w.py; pets = []; drops = []; closeAll();
      }, 'blue', !me.wp.includes(w.id))))];
  },

  party: () => {
    if (!NET.on) return ['{people} 파티', el('p', { textContent: '파티는 서버에 접속했을 때만 만들 수 있어요.' })];
    const p = NET.party, meLead = p && p.leader === NET.id;
    const who = id => id === NET.id ? { name: me.name, lvl: me.lvl, job: me.job, adv: me.adv } : NET.others.get(id);
    return ['{people} 파티 (최대 6명)',
      el('p', { textContent: '파티원이 가까이 있으면 사냥 보상을 같이 받고 경험치 보너스가 있어요. 파티 채팅: /p 할 말' }),
      p ? p.members.map(id => { const o = who(id); return o && row(info(`${p.leader === id ? '{star} ' : ''}${o.name}`, `Lv.${o.lvl} ${jobName(o.job, o.adv)}`), meLead && id !== NET.id ? btn('내보내기', () => NET.send({ t: 'p_kick', id }), 'gray') : null); }) : el('p', { textContent: '아직 파티가 없어요.' }),
      p ? btn('파티 나가기', () => NET.send({ t: 'p_leave' }), 'gray') : null,
      el('h3', { textContent: '이 서버의 사람들' }),
      NET.others.size ? [...NET.others.values()].map(o => row(info(o.name, `Lv.${o.lvl} ${jobName(o.job, o.adv)}`),
        p && p.members.includes(o.id) ? small('파티원') : btn('초대', () => { NET.send({ t: 'p_inv', id: o.id }); sys(`${o.name}님을 초대했어요.`); }))) : el('p', { textContent: '아직 다른 사람이 없어요.' })];
  },

  shop: () => {
    const buyIds = ['potion', 'bigpotion', 'mana', 'elixir', 'stone', 'egg', 'reset'];
    if (curTab === 0) {
      const lv = Math.max(1, Math.floor(me.lvl / 5) * 5);
      return ['{cart} 상점', tabs(['물약·재료', '장비', '팔기']),
        buyIds.map(id => { const d = STACK[id]; const buy = n => { if (pay(d.price * n)) { if (!addItem(id, n)) me.gold += d.price * n; changed(); } };
          return row(itemIcon({ id }), info(d.name, `${itemSub({ id })} · 보유 ${countItem(id)}`), el('div', 'price', `${fmt(d.price)} G`), btn('1개', () => buy(1), '', me.gold < d.price), btn('10개', () => buy(10), '', me.gold < d.price * 10)); })];
    }
    if (curTab === 1) {
      const lv = Math.max(1, Math.floor(me.lvl / 5) * 5);
      return ['{cart} 상점', tabs(['물약·재료', '장비', '팔기']), el('p', { textContent: `내 레벨에 맞는 일반 장비 (Lv.${lv})` }),
        Object.entries(SLOTS).map(([slot, label]) => { const price = 60 + lv * 30;
          return row(icon(slot === 'weapon' ? CLASSES[me.job].icon : SLOT_ICON[slot], '#c8c8d0'), info(`${prefixFor(lv)} ${label}`, `Lv.${lv}`), el('div', 'price', `${fmt(price)} G`),
            btn('사기', () => { const g = makeGear(slot, lv, 0); if (pay(price)) { if (!addGear(g)) me.gold += price; else sys(`${gearName(g)} 구입!`); changed(); } }, '', me.gold < price)); })];
    }
    const price = it => it.gear ? gearPrice(it) : STACK[it.id].type === 'junk' ? STACK[it.id].price * it.n : Math.floor(STACK[it.id].price / 2) * it.n;
    const sellIf = (label, pred) => { const t = me.inv.filter(pred), sum = t.reduce((a, b) => a + price(b), 0); return btn(`${label} (+${fmt(sum)} G)`, () => { me.inv = me.inv.filter(v => !pred(v)); me.gold += sum; changed(); }, 'green', !t.length); };
    return ['{cart} 상점', tabs(['물약·재료', '장비', '팔기']),
      el('div', 'tabs', sellIf('전리품 모두 팔기', v => v.id === 'junk' || v.id === 'relic'), sellIf('일반·고급 장비 모두 팔기', v => v.gear && v.rar <= 1)),
      me.inv.map((it, i) => row(itemIcon(it), info(`${itemName(it)}${it.n > 1 ? ' ×' + it.n : ''}`, itemSub(it), it.gear ? RARITY[it.rar].col : ''), el('div', 'price', `${fmt(price(it))} G`),
        btn('팔기', () => { const go = () => { me.gold += price(it); me.inv.splice(me.inv.indexOf(it), 1); changed(); }; if (it.gear && it.rar >= 3) ask(`${itemName(it)} 를 정말 팔까?`, go); else go(); })))];
  },

  smith: () => {
    const all = [...Object.values(me.equip).filter(Boolean), ...me.inv.filter(v => v.gear)];
    const g = all.includes(smithSel) ? smithSel : null;
    let panel = el('p', { textContent: '강화할 장비를 골라 줘. +1 마다 능력치가 10% 올라요. 최대 +15.' });
    if (g) {
      const stones = 1 + Math.floor(g.plus / 3), gold = Math.round((50 + g.lv * 15) * (g.plus + 1));
      const rate = [1, 1, 1, .9, .8, .7, .6, .55, .5, .45, .4, .35, .3, .25, .2][g.plus] || 0;
      const go = () => {
        if (countItem('stone') < stones || !pay(gold)) return;
        removeItem('stone', stones);
        if (Math.random() < rate) { SFX.play('success'); g.plus++; me.count.maxPlus = Math.max(me.count.maxPlus, g.plus); sys(`{hammer} 강화 성공! ${gearName(g)}`); ring(me.x, me.y - 7, 30, '#8ae8ff', .5); checkAchievements(); }
        else { SFX.play('fail'); if (g.plus >= 10) g.plus--; sys(`{burst} 강화 실패... ${gearName(g)}`); }
        changed();
      };
      panel = el('div', 'forge', row(itemIcon(g), info(itemName(g), itemSub(g), RARITY[g.rar].col)),
        g.plus >= 15 ? el('p', { textContent: '최대 강화!' }) : [el('p', { textContent: `성공 확률 ${rate * 100}% · 강화석 ${stones}개 (보유 ${countItem('stone')}) · ${fmt(gold)} G${g.plus >= 10 ? ' · 실패하면 1단계 내려감' : ''}` }),
          btn('{hammer} 강화하기', go, 'green', countItem('stone') < stones || me.gold < gold)].reduce((f, n) => (f.append(n), f), el('div')));
    }
    return ['{hammer} 대장간', panel, all.map(it => row(itemIcon(it), info(itemName(it), itemSub(it), RARITY[it.rar].col), btn('고르기', () => { smithSel = it; renderWin(); $('winBody').scrollTop = 0; }, it === g ? 'green' : '')))];
  },

  storage: () => ['{box} 창고',
    el('p', { textContent: '가방 (누르면 맡기기)' }),
    invList(me.inv, i => { const it = me.inv[i]; if (it.gear ? addGear(it, me.storage) : addItem(it.id, it.n, me.storage)) { me.inv.splice(me.inv.indexOf(it), 1); changed(); } }),
    el('p', { textContent: '창고 (누르면 찾기)' }),
    invList(me.storage, i => { const it = me.storage[i]; if (it.gear ? addGear(it) : addItem(it.id, it.n)) { me.storage.splice(me.storage.indexOf(it), 1); changed(); } }),
    tipBox(`가방 ${invCap()}칸 · 창고 ${invCap(me.storage)}칸`)],

  daily: () => {
    ensureDaily();
    const got = me.attend.last === today();
    return ['{calendar} 게시판',
      el('h3', { textContent: `출석 보상 (${me.attend.n}번 받음)` }),
      ATTEND.map((a, i) => { const cur = i === (got ? me.attend.n - 1 : me.attend.n) % 7;
        return row(info(`${i + 1}일째`, `${fmt(a.gold)} G, ${a.items.map(([id, n]) => `${STACK[id].name} ×${n}`).join(', ')}`, cur ? '#ffd84a' : ''), cur ? btn(got ? '받음' : '받기', () => {
          me.gold += a.gold; for (const [id, n] of a.items) addItem(id, n);
          me.attend.last = today(); me.attend.n++; sys('{gift} 출석 보상을 받았어요!'); changed();
        }, 'green', got) : null); }),
      el('h3', { textContent: '일일 퀘스트' }),
      me.daily.list.map(d => row(info(d.title, `${d.have}/${d.n} · ${fmt(d.gold)} G, 강화석 ${d.stone}, 경험치`),
        btn(d.done ? '받음' : '보상 받기', () => { d.done = true; me.gold += d.gold; addItem('stone', d.stone); gainXp(d.xp); changed(); }, 'green', d.done || d.have < d.n)))];
  },

  master: () => {
    if (me.tut < TUTORIAL.length && me.job === 'novice') return ['{spark} 전직관', el('p', { textContent: `먼저 튜토리얼을 끝내고 오렴. (${me.tut}/${TUTORIAL.length})` })];
    if (me.adv >= 10) return ['{spark} 전직관', el('p', { textContent: `${jobName(me.job, me.adv)}... 너는 정점에 섰구나.` })];
    const need = ADV_LEVELS[me.adv], cost = ADV_COST[me.adv];
    const advance = job => {
      if (!pay(cost)) return;
      if (me.adv === 5) me.base = me.job;
      me.job = job; me.adv++; me.sp += 2; SFX.play('advance');
      const st = stats(); me.hp = st.maxhp; me.mp = st.maxmp;
      effect('nova', me.x, me.y - 7, 90, CLASSES[job].col);
      sys(`{party} ${ADV_LABEL[me.adv - 1]} 완료! 이제 ${jobName(job, me.adv)} 이에요. K 를 눌러 스킬을 배워 봐.`);
      closeAll(); changed();
    };
    if (me.adv === 0) return ['{spark} 직업 선택 (10개)',
      el('p', { textContent: me.lvl < need ? `Lv.${need} 가 되면 고를 수 있단다. (지금 Lv.${me.lvl})` : '한 번 고르면 바꿀 수 없으니 잘 생각하렴!' }),
      JOB_IDS.map(j => { const c = CLASSES[j], img = el('img', { src: getChar(j)[0][0].toDataURL() });
        return row(img, info(`${c.name} — ${c.desc}`, c.tiers.join(' → '), c.col), btn('선택', () => ask(`${c.name}(으)로 정할까?`, () => advance(j)), '', me.lvl < need)); })];
    if (me.adv === 5) return ['{star} 히든직업 선택 (10개)',
      el('p', { textContent: me.lvl < need ? `Lv.${need} 가 되면 고를 수 있단다.` : `원래 스킬은 그대로 쓰고, 히든 스킬 9개가 새로 생겨. ${fmt(cost)} G. 한 번 고르면 바꿀 수 없으니 잘 생각하렴!` }),
      HIDDEN_IDS.map(j => { const c = CLASSES[j], img = el('img', { src: getChar(j)[0][0].toDataURL() });
        return row(img, info(`${c.name} — ${c.desc}`, c.tiers.join(' → '), c.col), btn('선택', () => ask(`히든직업 ${c.name}(으)로 정할까?`, () => advance(j)), '', me.lvl < need || me.gold < cost)); })];
    return ['{spark} 전직관',
      el('p', { textContent: `${jobName(me.job, me.adv)} → ${jobName(me.job, me.adv + 1)} (${ADV_LABEL[me.adv]})` }),
      el('p', { textContent: `필요: Lv.${need} (지금 ${me.lvl}) · ${fmt(cost)} G` }),
      el('p', { textContent: '전직하면 공격력과 HP가 오르고 스킬 포인트 +2, 새 스킬을 배울 수 있어요.' }),
      btn(ADV_LABEL[me.adv], () => advance(me.job), 'green', me.lvl < need || me.gold < cost)];
  },

  harbor: () => {
    const list = NET.channels;
    const here = me.world === 2, other = here ? 1 : 2;
    const same = c => c.id > 3 === here;
    // 다른 세계로: 지금 서버와 짝이 되는 서버로 (1 ↔ 1-2)
    const pair = list && list.find(c => c.id === (NET.on ? (here ? NET.ch - 3 : NET.ch + 3) : here ? 1 : 4));
    return ['{ship} 항구 — 서버 이동',
      el('p', { textContent: NET.on ? `지금은 ${NET.chName}. 어디로 갈까?` : '지금은 혼자 하기 중이에요.' }),
      !here && me.lvl < MAX_LEVEL && !me.w2 ? el('p', { textContent: '{star} Lv.100 이 되면 다른 세계 "별의 대륙"으로 데려다줄게.' })
        : btn(here ? '{star} 원래 세계로 돌아가기' : '{star} 별의 대륙으로 (다른 세계 · Lv.101~200)', () => travel(NET.on ? pair : null, other), 'green', NET.on && (!pair || pair.count >= pair.max)),
      !list ? el('p', { textContent: '서버를 찾는 중이거나 서버가 꺼져 있어요.' }) : list.filter(same).map(c => row(info(c.name, `${c.count}/${c.max}명`), btn(NET.on && c.id === NET.ch ? '여기' : '출항', () => travel(c), 'blue', (NET.on && c.id === NET.ch) || c.count >= c.max))),
      NET.on ? btn('혼자만의 바다로', () => travel(null, me.world), 'gray') : null];
  },
};

// ---------- 일일 퀘스트 ----------
function ensureDaily() {
  if (me.daily && me.daily.date === today()) return;
  const near = Object.values(MONS).filter(m => !m.boss && m.lv <= Math.min(me.lvl + 4, levelCap())).sort((a, b) => a.lv - b.lv);
  const mon = near[near.length - 1] || MONS.slime, L = Math.max(5, me.lvl);
  const q = (kind, title, n, mul) => ({ kind, title, n, have: 0, done: false, gold: Math.round(L * 60 * mul), stone: Math.ceil(2 * mul), xp: Math.round(needXp(L) * .5 * mul) });
  me.daily = { date: today(), list: [{ ...q('mon', `${mon.name} 20마리 잡기`, 20, 1), mon: mon.id }, q('elite', '정예 몬스터 3마리 잡기', 3, 1.5), q('boss', '보스 1마리 잡기', 1, 2)] };
  saveGame();
}

// ---------- NPC ----------
function talkTo(npc) {
  if (npc.id === 'dummy') return;
  me.talkNpc = npc;
  if (npc.id === 'shop' || npc.id === 'sailor') openWin('shop');
  else if (npc.id === 'smith') openWin('smith');
  else if (npc.id === 'keeper') openWin('storage');
  else if (npc.id === 'daily') openWin('daily');
  else if (npc.id === 'master') openWin('master');
  else if (npc.id === 'captain') { NET.channels = null; openWin('harbor'); fetchChannels().then(l => { NET.channels = l; refreshWins(); }); }
  else if (npc.id === 'healer') { const st = stats(); me.hp = st.maxhp; me.mp = st.maxmp; ring(me.x, me.y - 8, 24, '#ff9ad0', .5); ask('치료사: 반짝반짝~ 다 나았단다!', null); }
  else if (npc.id === 'chief') {
    tutEvent('talk_chief');
    const q = MAIN_QUESTS[me.mq];
    if (!q) ask('촌장: 너는 세상을 구한 영웅이야!', null);
    else if (!me.mqOn) ask(`촌장: [${q.title}]\n${MONS[q.mon].name} ${q.n}마리를 부탁한다. (권장 Lv.${q.lv})`, () => { me.mqOn = true; me.mqN = 0; sys(`{scroll} 퀘스트 시작: ${q.title}`); changed(); });
    else if (me.mqN < q.n) ask(`촌장: ${MONS[q.mon].name}을(를) ${q.n - me.mqN}마리 더 부탁한다.`, null);
    else ask(`촌장: 정말 고맙다! (${fmt(q.gold)} G, ${fmt(q.xp)} XP)`, () => {
      me.gold += q.gold; me.mq++; me.mqOn = false; me.mqN = 0;
      addGear(makeGear(Object.keys(SLOTS)[me.mq % 6], q.lv, MONS[q.mon].boss ? 3 : 1)); addItem('potion', 3);
      SFX.play('quest'); gainXp(q.xp); sys('{gift} 퀘스트 보상을 받았어요!'); changed();
    });
  }
}

// ---------- 알림 ----------
let askYes = null, askNo = null;
function ask(text, yes, no) {
  askYes = yes; askNo = no;
  $('askText').textContent = text;
  $('askBtns').replaceChildren(...(yes ? [btn('좋아!', () => { $('ask').classList.add('hidden'); askYes && askYes(); }, 'green'), btn('아니', () => { $('ask').classList.add('hidden'); askNo && askNo(); }, 'gray')]
    : [btn('확인', () => $('ask').classList.add('hidden'))]));
  $('ask').classList.remove('hidden');
}
let bannerTimer = 0;
function banner(title, sub) {
  if (sub.startsWith('권장') && me && me.lvl < parseInt(sub.slice(6))) SFX.play('boss');
  const b = $('banner'); b.replaceChildren(el('b', { textContent: title }), el('small', { textContent: sub }));
  b.classList.remove('hidden'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.add('hidden'), 2500);
}

// ---------- 채팅 ----------
function logLine(node) {
  const log = $('chatLog'); log.append(node);
  while (log.children.length > 60) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
function addChat(name, text, mine, scope) {
  const tag = scope === 'p' ? '[파티] ' : scope === 'g' ? '[길드] ' : scope === 'w' ? '[귓속말] ' : '';
  logLine(el('div', (mine ? 'me ' : '') + (scope || ''), el('b', { textContent: tag + name + ': ' }), text));
}
function sys(text) { logLine(el('div', { className: 'sys', textContent: '{star} ' + text })); }
function sendChat() {
  const inp = $('chatIn'); let text = inp.value.trim().slice(0, 80), scope = '';
  inp.value = '';
  if (!text) return;
  const w = text.match(/^\/w\s+(.+)/);
  if (w) { if (NET.on) NET.send({ t: 'whisper', text: w[1] }); else sys('귓속말은 서버에서만 돼요.'); return; }
  const m = text.match(/^\/([pg])\s+(.*)/);
  if (m) { scope = m[1]; text = m[2]; }
  if (NET.on) NET.send({ t: 'chat', text, scope });
  else { addChat(me.name, text, true); me.bubble = text; me.bubbleT = 4; }
}

// ---------- 항상 보이는 화면 ----------
function updateHud() {
  if (!me) return;
  const st = stats();
  $('hName').textContent = me.name; $('hLv').textContent = 'Lv.' + me.lvl; $('hJob').textContent = jobName(me.job, me.adv);
  const bar = (id, v, max, text) => { $(id + 'Fill').style.width = clamp(v / max * 100, 0, 100) + '%'; $(id + 'Txt').textContent = text || `${fmt(Math.ceil(v))} / ${fmt(max)}`; };
  bar('hp', me.hp, st.maxhp); bar('mp', me.mp, st.maxmp);
  bar('xp', me.lvl >= levelCap() ? 1 : me.xp, me.lvl >= levelCap() ? 1 : needXp(me.lvl), me.lvl >= levelCap() ? '최대 레벨!' : `${(me.xp / needXp(me.lvl) * 100).toFixed(1)}%`);
  setRich($('goldTxt'), `{coin} ${fmt(me.gold)} G`);
  setRich($('atkTxt'), [me.pt && `스탯+${me.pt}(C)`, me.sp && me.job !== 'novice' && `스킬+${me.sp}(K)`, me.buffT > 0 && `{muscle}${Math.ceil(me.buffT)}초`].filter(Boolean).join(' '));

  renderQuestBox();

  $('party').replaceChildren(...(NET.party ? NET.party.members.filter(id => id !== NET.id).map(id => { const o = NET.others.get(id); if (!o) return null;
    return el('div', 'pm win', el('span', { textContent: `${o.name} Lv.${o.lvl}` }), el('div', 'bar hp', el('i', { style: `width:${clamp(o.hp / o.maxhp * 100, 0, 100)}%` }))); }).filter(Boolean) : []));

  // 스킬 칸 (칸은 한 번만 만들고 내용만 바꿈)
  const hot = $('hotbar');
  if (!hot.children.length) {
    for (let i = 0; i < 8; i++) hot.append(el('div', { className: 'hs', onmousedown: e => { e.preventDefault(); if (i < 6) useSkill(i); else quickPotion(i === 6 ? 'hp' : 'mp'); } }, el('kbd', { textContent: i < 6 ? i + 1 : i === 6 ? 'Q' : 'R' }), el('span'), el('i')));
  }
  for (let i = 0; i < 8; i++) {
    const d = hot.children[i], [, label, cool] = d.children;
    if (i < 6) {
      const sk = SKILLS[me.bar[i]];
      setRich(label, sk ? sk.name : ''); d.style.borderColor = sk ? sk.col : ''; d.title = sk ? `${sk.name}: ${SKILL_DESC[sk.type]} (MP ${sk.mp})` : '비어 있음 (K 에서 스킬 배우기)';
      cool.style.height = sk && me.cds[sk.id] > 0 ? (me.cds[sk.id] / sk.cd * 100) + '%' : '0';
    } else {
      const n = (i === 6 ? ['potion', 'bigpotion', 'elixir'] : ['mana']).reduce((a, id) => a + countItem(id), 0);
      setRich(label, `${i === 6 ? '{heart}' : '{drop}'} ${n}`);
    }
  }
}

// =====================================================================
// 시작
// =====================================================================
$('nameIn').addEventListener('input', onName);
$('nameIn').addEventListener('submitname', () => start(null));
$('srvBtn').onclick = backToTitle;
$('winX').onclick = closeAll;
const soundLabel = () => { delete $('soundBtn').dataset.t; setRich($('soundBtn'), SFX.muted ? '{mute} 소리 꺼짐' : '{sound} 소리 켜짐'); };
$('winX').replaceChildren(rich('{close}'));
$('soundBtn').onclick = () => { $('soundBtn').blur(); SFX.toggle(); soundLabel(); SFX.play('click'); };
soundLabel();
document.querySelectorAll('[data-win]').forEach(b => b.onclick = () => { b.blur(); toggleWin(b.dataset.win); });
setInterval(refreshServers, 4000);
setInterval(() => { if (curWin === 'party' || curWin === 'map') renderWin(); }, 2000);

let last = performance.now(), saveT = 0, hudT = 0;
function loop(t) {
  const dt = clamp((t - last) / 1000, 0, .05); last = t;
  update(dt);
  render();
  if (playing) {
    hudT -= dt; if (hudT <= 0) { hudT = .1; updateHud(); }
    saveT -= dt; if (saveT <= 0) { saveT = 5; saveGame(); }
  }
  requestAnimationFrame(loop);
}
addEventListener('beforeunload', saveGame);
addEventListener('load', () => { buildTitle(); last = performance.now(); requestAnimationFrame(loop); });
