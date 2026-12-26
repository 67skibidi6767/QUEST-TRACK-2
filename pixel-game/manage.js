// 게임 화면의 관리 창 (버튼만 보여 줌. 실제 권한 검사는 서버의 admin.js)
'use strict';
const adm = (cmd, more) => NET.send({ t: 'adm', cmd, ...more });
const form = { notice: '', name: '특별 이벤트', xp: '2', gold: '2', fall: 'confetti', giveTo: 'all', gGold: '', gItem: 'potion', gN: '', gLvl: '', boss: '' };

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
  const names = owner ? ['접속자', '이벤트', '선물·보스', '밴'] : ['접속자', '밴'];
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
  const bosses = Object.values(MONS).filter(m => m.boss);
  return [...head, el('h3', { textContent: '선물 주기' }),
    row(el('span', { textContent: '받는 사람' }), select('giveTo', [['all', '접속한 모두'], ...d.players.map(p => [p.uid, p.name])])),
    row(input('gGold', { type: 'number', min: 0, placeholder: '골드' }), input('gLvl', { type: 'number', min: 0, max: 99, placeholder: '올릴 레벨' })),
    row(select('gItem', Object.entries(STACK).map(([id, s]) => [id, s.name])), input('gN', { type: 'number', min: 0, max: 999, placeholder: '개수' })),
    btn('주기', () => { adm('give', { uid: form.giveTo, gold: +form.gGold, lvl: +form.gLvl, id: form.gItem, n: +form.gN }); form.gGold = form.gN = form.gLvl = ''; renderWin(); }, 'green'),
    el('h3', { textContent: '보스 불러내기 (지금 내가 선 곳에)' }),
    row(select('boss', bosses.map(m => [m.id, `Lv.${m.lv} ${m.name}`])), btn('불러내기', () => { adm('boss', { type: form.boss }); closeAll(); }))];
};
