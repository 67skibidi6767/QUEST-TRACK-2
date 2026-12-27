// 게임 화면의 관리 창 (버튼만 보여 줌. 실제 권한 검사는 서버의 admin.js)
'use strict';
const adm = (cmd, more) => NET.send({ t: 'adm', cmd, ...more });
const form = { notice: '', name: '특별 이벤트', xp: '2', gold: '2', fall: 'confetti', giveTo: 'all', gGold: '', gItem: 'potion', gN: '', gLvl: '', boss: '',
  to: '', lvl: '', gold: '', pt: '', sp: '', stat: '', adv: '0', job: 'warrior', slot: 'weapon', glv: '', rar: '4', plus: '0', count: '1', guild: '', gxp: '' };

function showRole() {
  $('adminBtn').classList.toggle('hidden', !NET.role);
  if (!NET.role && curWin === 'admin') closeAll();
}

function manageNet(msg) {
  if (msg.t === 'role') { NET.role = msg.role; showRole(); refreshWins(); }
  else if (msg.t === 'event') { NET.event = msg.e; eventT = 0; }
  else if (msg.t === 'adm_list') { NET.adm = msg; if (curWin === 'admin') renderWin(); }
  else if (msg.t === 'notice') { banner('공지', msg.text); sys(`{excl} [공지] ${msg.text}`); SFX.play('quest'); }
  else if (msg.t === 'kicked') { backToTitle(); $('titleMsg').textContent = msg.text; }
  else if (msg.t === 'adm_tp') {
    if (me.dead) return;
    leaveRaid(); tower = null; me.fishing = null; drops = []; pets = []; me.x = msg.x; me.y = msg.y; SFX.play('portal');
  } else if (msg.t === 'adm_edit') {
    admApply(msg.op, msg.a || {});
  } else if (msg.t === 'adm_give') {
    const got = [];
    if (msg.gold) { me.gold += msg.gold; got.push(`${fmt(msg.gold)} G`); }
    if (STACK[msg.id] && msg.n) { giveBack({ id: msg.id, n: msg.n }); got.push(`${STACK[msg.id].name} x${msg.n}`); }
    if (msg.lvl) {
      const up = Math.min(msg.lvl, levelCap() - me.lvl);
      if (up > 0) { me.lvl += up; me.pt += up * STAT_PER_LEVEL; me.sp += up; me.xp = 0; got.push(`레벨 +${up}`); matchQuestsToLevel(); }
    }
    if (got.length) { sys(`{gift} 관리자 선물: ${got.join(', ')}`); SFX.play('rare'); changed(); }
  }
}

// 관리자가 보낸 조정을 내 캐릭터에 적용
function admApply(op, a) {
  const v = a.v | 0, clampV = (lo, hi) => Math.max(lo, Math.min(hi, v));
  let done = '';
  if (op === 'level') {   // 올리기도 내리기도 됨. 내리면 스탯을 다시 찍게 됨
    const to = clampV(1, MAX_LEVEL2), diff = to - me.lvl;
    if (to > MAX_LEVEL) me.w2 = true;
    if (diff > 0) { me.pt += diff * STAT_PER_LEVEL; me.sp += diff; }
    else if (diff < 0) { for (const k in me.stats) me.stats[k] = 5; me.pt = (to - 1) * STAT_PER_LEVEL; me.sp = Math.max(0, me.sp + diff); }
    me.lvl = to; me.xp = 0; done = `레벨 ${to}`; matchQuestsToLevel();
  } else if (op === 'gold') { me.gold = clampV(0, 999999999); done = `골드 ${fmt(me.gold)} G`; }
  else if (op === 'pt') { me.pt += clampV(0, 9999); done = `스탯 포인트 +${v}`; }
  else if (op === 'sp') { me.sp += clampV(0, 999); done = `스킬 포인트 +${v}`; }
  else if (op === 'stats') { for (const k in me.stats) me.stats[k] = clampV(1, 9999); done = `모든 능력치 ${v}`; }
  else if (op === 'resetstat') { for (const k in me.stats) me.stats[k] = 5; me.pt = (me.lvl - 1) * STAT_PER_LEVEL; done = '스탯 초기화'; }
  else if (op === 'adv') {   // 직업과 전직·각성 단계 바꾸기
    const adv = clampV(0, 10);
    if (adv && !ALL_JOBS.includes(a.job)) return;
    const job = adv ? a.job : 'novice';
    if (job !== me.job) { for (const id in me.skills) if (SKILLS[id] && SKILLS[id].job !== job) { me.sp += me.skills[id]; delete me.skills[id]; } me.bar = me.bar.map(id => id && me.skills[id] ? id : null); }
    me.job = job; me.adv = adv; me.advQ = null; pets = []; done = `직업 ${jobName(job, adv)}`;
  } else if (op === 'gear') {
    if (!SLOTS[a.slot]) return;
    let n = 0;
    for (let i = 0; i < Math.max(1, Math.min(20, a.n | 0)); i++) {
      const g = makeGear(a.slot, Math.max(1, Math.min(MAX_LEVEL2, a.lv || me.lvl)), Math.max(0, Math.min(4, a.rar | 0)));
      g.plus = Math.max(0, Math.min(15, a.plus | 0));
      if (addGear(g)) n++;
    }
    if (n) done = `[${RARITY[Math.min(4, a.rar | 0)].name}] ${SLOTS[a.slot]} ${n}개`;
  } else if (op === 'items') {
    for (const id in STACK) { const s = me.inv.find(x => x.id === id); if (s) s.n = Math.max(s.n, 99); else addItem(id, 99); }
    done = '모든 소비·재료 아이템 99개';
  } else if (op === 'collect') {
    for (const id in MOUNTS) if (!me.mounts.includes(id)) me.mounts.push(id);
    for (const id in PETS) me.petLv[id] = 10;
    for (const id in DYES) if (!me.dyes.includes(id)) me.dyes.push(id);
    for (const id in HATS) if (!me.hats.includes(id)) me.hats.push(id);
    for (const w of WAYPOINTS) if (!me.wp.includes(w.id)) me.wp.push(w.id);
    done = '탈것·펫·염색·모자·비석 전부';
  } else if (op === 'skills') {
    let n = 0;
    for (const s of Object.values(SKILLS)) if (s.job === me.job && me.adv >= s.tier) { me.skills[s.id] = 5; n++; if (!me.bar.includes(s.id)) { const f = me.bar.indexOf(null); if (f >= 0) me.bar[f] = s.id; } }
    done = `스킬 ${n}개 최대 레벨`;
  } else if (op === 'quest') {
    if (me.advQ) { const q = ADV_QUESTS[me.advQ.step]; Object.assign(me.advQ, { kill: q.kill, elite: q.elite, boss: q.boss }); if (q.relic) addItem('relic', q.relic); }
    if (me.mqOn && MAIN_QUESTS[me.mq]) me.mqN = MAIN_QUESTS[me.mq].n;
    if (me.daily) for (const q of me.daily.list) q.have = q.n;
    if (me.tut < TUTORIAL.length) { me.tut = TUTORIAL.length; me.tutN = 0; }
    done = '진행 중인 퀘스트 완료';
  } else if (op === 'heal') { const st = stats(); me.hp = st.maxhp; me.mp = st.maxmp; me.cds = {}; done = '체력·마나·재사용 대기 회복'; }
  else if (op === 'god') { me.god = !me.god; done = `무적 ${me.god ? '켜짐' : '꺼짐'}`; }
  else if (op === 'fast') { me.fast = !me.fast; done = `빠른 이동 ${me.fast ? '켜짐' : '꺼짐'}`; }
  else return;
  if (done) { sys(`{gift} 관리자 조정: ${done}`); SFX.play('rare'); changed(); }
}

// 관리자가 레벨을 올려 주면 퀘스트도 그 레벨에 맞춤 (건너뛴 퀘스트 보상은 없음)
function matchQuestsToLevel() {
  if (me.lvl >= 5 && me.tut < TUTORIAL.length) { me.tut = TUTORIAL.length; me.tutN = 0; }
  let i = MAIN_QUESTS.findIndex(q => q.lv >= me.lvl - 3);
  if (i < 0) i = MAIN_QUESTS.length - 1;
  if (i > me.mq) { me.mq = i; me.mqOn = false; me.mqN = 0; sys(`{scroll} 새 퀘스트: ${MAIN_QUESTS[i].title} (촌장에게)`); }
  const old = me.daily;
  me.daily = null; ensureDaily();
  if (old && old.date === me.daily.date) me.daily.list = me.daily.list.map((q, k) => old.list[k].done ? old.list[k] : q);   // 이미 받은 보상은 다시 못 받음
  me.track = null;
  const st = stats(); me.hp = st.maxhp; me.mp = st.maxmp;
  if (me.adv < 10 && me.lvl >= ADV_LEVELS[me.adv]) sys(`{spark} ${ADV_LABEL[me.adv]}을 할 수 있어! 마을의 전직관에게 가자.`);
}

const input = (key, props) => { const i = el('input', { ...props, value: form[key] }); i.oninput = () => form[key] = i.value; return i; };
const select = (key, options) => {
  const s = el('select', null, ...options.map(([v, t]) => el('option', { value: v, textContent: t })));
  s.value = form[key]; if (s.selectedIndex < 0) { s.selectedIndex = 0; form[key] = s.value; }
  s.onchange = () => form[key] = s.value; return s;
};

WINDOWS.admin = () => {
  if (!NET.on || !NET.role) return ['{crown} 관리', el('p', { textContent: '관리자만 쓸 수 있어요.' })];
  const d = NET.adm || { players: [], bans: [], subs: [], event: { mode: 'auto' } }, owner = NET.role === 'owner';
  const names = owner ? ['접속자', '조정', '장비', '선물·보스', '이벤트', '기록', '밴'] : ['접속자', '밴'];
  const page = names[Math.min(curTab, names.length - 1)];
  const head = [owner ? '{crown} 관리자' : '{crown} 부관리자', tabs(names)];
  if (page === '접속자') return [...head,
    row(input('notice', { maxLength: 80, placeholder: '전체 공지' }), btn('공지 보내기', () => { adm('notice', { text: form.notice }); form.notice = ''; renderWin(); })),
    d.players.map(p => {
      const mine = p.name === me.name && p.role === NET.role, can = !mine && p.role !== 'owner' && (owner || p.role !== 'sub');
      const act = (label, cmd, cls) => btn(label, () => adm(cmd, { uid: p.uid }), cls);
      return row(info(`${p.name}${p.role ? p.role === 'owner' ? ' (관리자)' : ' (부관리자)' : ''}`, `Lv.${p.lvl} · ${chLabel(p.ch)}${p.muted ? ' · 채팅 금지' : ''}`),
        owner && !mine ? act('가기', 'goto', 'blue') : null, owner && !mine ? act('부르기', 'bring', 'blue') : null,
        can ? act(p.muted ? '채팅 풀기' : '채팅 금지', p.muted ? 'unmute' : 'mute', 'gray') : null,
        can ? btn('킥', () => ask(`${p.name}님을 내보낼까요?`, () => adm('kick', { uid: p.uid })), 'gray') : null,
        can ? btn('밴', () => ask(`${p.name}님을 밴할까요? 다시 들어올 수 없어요. (밴 목록에서 풀 수 있어요)`, () => adm('ban', { uid: p.uid })), '') : null,
        owner && p.role !== 'owner' ? act(p.role === 'sub' ? '해임' : '부관리자', p.role === 'sub' ? 'unsub' : 'sub', 'green') : null);
    }),
    btn('새로고침', () => adm('list'), 'gray'),
    owner && d.subs.length ? [el('h3', { textContent: '부관리자 목록' }), d.subs.map(s => row(info(s.name), btn('해임', () => adm('unsub', { uid: s.uid }), 'gray')))] : null];
  if (page === '밴') return [...head, d.bans.length ? d.bans.map(b => row(info(b.name), btn('밴 풀기', () => adm('unban', { uid: b.uid }), 'green'))) : el('p', { textContent: '밴한 사람이 없어요.' })];
  if (page === '이벤트') {
    const e = d.event, now_ = e.mode === 'on' ? `${e.name} (경험치 ${e.xp}배, 골드 ${e.gold}배)` : e.mode === 'off' ? '모두 꺼짐' : '날짜에 맞춰 자동';
    return [...head, el('p', { textContent: `지금: ${now_}` }),
      el('div', 'tabs', btn('자동 (날짜대로)', () => adm('event', { e: { mode: 'auto' } }), 'green'), btn('모두 끄기', () => adm('event', { e: { mode: 'off' } }), 'gray')),
      el('h3', { textContent: '직접 만들기' }),
      row(input('name', { maxLength: 16, placeholder: '이벤트 이름' })),
      row(el('span', { textContent: '경험치 배수' }), input('xp', { type: 'number', min: 1, max: 10 })),
      row(el('span', { textContent: '골드 배수' }), input('gold', { type: 'number', min: 1, max: 10 })),
      row(el('span', { textContent: '하늘에서' }), select('fall', [['confetti', '꽃가루'], ['snow', '눈'], ['leaf', '낙엽'], ['heart', '하트']])),
      btn('시작하기', () => adm('event', { e: { mode: 'on', id: 'custom', name: form.name, xp: +form.xp, gold: +form.gold, fall: form.fall } })),
      el('h3', { textContent: '기념일 이벤트 지금 열기 (선물 포함)' }),
      EVENTS.map(ev => row(info(ev.name, eventBonus(ev)), btn('열기', () => adm('event', { e: { mode: 'on', id: ev.id, name: ev.name, xp: ev.xp, gold: ev.gold, fall: ev.fall } }), 'blue')))];
  }
  const targets = [['', `나 (${me.name})`], ...d.players.filter(p => p.name !== me.name).map(p => [p.uid, p.name]), ['all', '접속한 모두']];
  const who = () => row(el('span', { textContent: '대상' }), select('to', targets));
  const edit = (op, a) => adm('edit', { uid: form.to || (d.players.find(p => p.name === me.name) || {}).uid, op, a });
  const num_ = (label, key, op, hint) => row(el('span', { textContent: label }), input(key, { type: 'number', min: 0, placeholder: hint }), btn('적용', () => { if (form[key] !== '') edit(op, { v: +form[key] }); }, 'green'));
  const acts = list => el('div', 'tabs', ...list.map(([label, op, cls]) => btn(label, () => edit(op, {}), cls || 'blue')));
  if (page === '조정') return [...head, who(),
    num_('레벨 정하기', 'lvl', 'level', '1~200'), num_('골드 정하기', 'gold', 'gold', '골드'),
    num_('스탯 포인트 주기', 'pt', 'pt', '포인트'), num_('스킬 포인트 주기', 'sp', 'sp', '포인트'), num_('능력치 전부', 'stat', 'stats', '힘·민첩·지능·체력·행운'),
    el('h3', { textContent: '직업 · 전직 · 각성' }),
    row(select('job', ALL_JOBS.map(j => [j, CLASSES[j].name + (CLASSES[j].hidden ? ' (숨은 직업)' : '')])), select('adv', [['0', '모험가'], ...ADV_LABEL.map((t, i) => [String(i + 1), i ? t : '1차 직업'])]),
      btn('바꾸기', () => edit('adv', { job: form.job, v: +form.adv }), 'green')),
    el('h3', { textContent: '바로 하기' }),
    acts([['전부 회복', 'heal'], ['퀘스트 완료', 'quest'], ['스킬 모두 최대', 'skills'], ['스탯 초기화', 'resetstat', 'gray']]),
    acts([['무적 켜기/끄기', 'god'], ['빠른 이동 켜기/끄기', 'fast']]),
    el('h3', { textContent: '순간이동 (나)' }),
    el('div', 'tabs', ...WAYPOINTS.filter(w => worldNo(w.px) === (me.world || 1)).map(w => btn(w.name, () => { leaveRaid(); tower = null; me.x = w.px; me.y = w.py; drops = []; SFX.play('portal'); closeAll(); }, 'gray'))),
    btn('내 주위 몬스터 모두 치우기', () => { adm('wipe'); closeAll(); }, 'gray')];
  if (page === '장비') return [...head, who(),
    el('h3', { textContent: '장비 주기' }),
    row(select('slot', Object.entries(SLOTS)), select('rar', RARITY.map((r, i) => [String(i), r.name]))),
    row(input('glv', { type: 'number', min: 1, max: 200, placeholder: '장비 레벨 (비우면 대상 레벨)' }), input('plus', { type: 'number', min: 0, max: 15, placeholder: '강화 +0~15' }), input('count', { type: 'number', min: 1, max: 20, placeholder: '개수' })),
    el('div', 'tabs', btn('주기', () => edit('gear', { slot: form.slot, rar: +form.rar, lv: +form.glv, plus: +form.plus, n: +form.count }), 'green'),
      btn('전 부위 한 벌', () => Object.keys(SLOTS).forEach(slot => edit('gear', { slot, rar: +form.rar, lv: +form.glv, plus: +form.plus, n: 1 })), 'blue')),
    el('h3', { textContent: '한꺼번에' }),
    acts([['아이템 전부 99개', 'items'], ['탈것·펫·꾸미기 전부', 'collect']])];
  if (page === '기록') return [...head,
    el('p', { textContent: '서버에 저장된 길드와 랭킹을 관리해요. 지우면 되돌릴 수 없어요.' }),
    row(input('guild', { maxLength: 10, placeholder: '길드 이름' }), input('gxp', { type: 'number', min: 0, placeholder: '길드 경험치' })),
    el('div', 'tabs', btn('길드 경험치 주기', () => adm('guildxp', { name: form.guild, v: +form.gxp }), 'green'),
      btn('길드 해산시키기', () => ask(`${form.guild} 길드를 해산시킬까요? 되돌릴 수 없어요.`, () => adm('guilddel', { name: form.guild })), '')),
    btn('랭킹 전부 지우기', () => ask('랭킹을 전부 지울까요? 되돌릴 수 없어요.', () => adm('rankreset')), '')];
  const bosses = Object.values(MONS).filter(m => m.boss);
  return [...head, el('h3', { textContent: '선물 주기' }),
    row(el('span', { textContent: '받는 사람' }), select('giveTo', [['all', '접속한 모두'], ...d.players.map(p => [p.uid, p.name])])),
    row(input('gGold', { type: 'number', min: 0, placeholder: '골드' }), input('gLvl', { type: 'number', min: 0, max: 199, placeholder: '올릴 레벨' })),
    row(select('gItem', Object.entries(STACK).map(([id, s]) => [id, s.name])), input('gN', { type: 'number', min: 0, max: 999, placeholder: '개수' })),
    btn('주기', () => { adm('give', { uid: form.giveTo, gold: +form.gGold, lvl: +form.gLvl, id: form.gItem, n: +form.gN }); form.gGold = form.gN = form.gLvl = ''; renderWin(); }, 'green'),
    el('h3', { textContent: '보스 불러내기 (지금 내가 선 곳에)' }),
    row(select('boss', bosses.map(m => [m.id, `Lv.${m.lv} ${m.name}`])), btn('불러내기', () => { adm('boss', { type: form.boss }); closeAll(); }))];
};
