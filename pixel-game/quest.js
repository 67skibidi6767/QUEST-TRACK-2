// 퀘스트 진행도, 길 안내 화살표
'use strict';
function questList() {
  const out = [];
  if (me.tut < TUTORIAL.length) {
    const s = TUTORIAL[me.tut];
    out.push({ id: 'tut', icon: 'cap', title: `튜토리얼 ${me.tut + 1}/${TUTORIAL.length}`, text: s.text,
      have: me.tut + (s.n > 1 ? me.tutN / s.n : 0), need: TUTORIAL.length, count: s.n > 1 && s.ev !== 'move' ? `${Math.floor(me.tutN)}/${s.n}` : '' });
  } else if (me.job === 'novice' && !me.advQ) {
    out.push({ id: 'job', icon: 'spark', title: '직업 고르기', text: me.lvl >= 5 ? '전직관에게 가자' : 'Lv.5 까지 키우자', have: Math.min(5, me.lvl), need: 5, count: `Lv.${me.lvl}/5` });
  }
  if (me.advQ) {
    const q = advQuest(), done = advDone();
    const left = [['kill', `Lv.${q.lv}+ 사냥`], ['elite', '정예'], ['boss', '보스']].filter(([k]) => q[k]).map(([k, t]) => `${t} ${me.advQ[k]}/${q[k]}`).join(' · ');
    const have = ['kill', 'elite', 'boss'].reduce((n, k) => n + me.advQ[k], 0), need = q.kill + q.elite + q.boss;
    out.push({ id: 'adv', icon: 'spark', title: q.name, text: done ? (me.advQ.hid ? '숨은 스승에게 돌아가자' : '전직관에게 가자') : left, have, need, count: '' });
  }
  if (me.tut >= TUTORIAL.length) {
    const q = MAIN_QUESTS[me.mq];
    if (q) {
      const done = me.mqOn && me.mqN >= q.n;
      out.push({ id: 'main', icon: done ? 'ask' : 'scroll', title: q.title, text: !me.mqOn ? `촌장에게 받기 (권장 Lv.${q.lv})` : done ? '촌장에게 돌아가자' : `${MONS[q.mon].name} 잡기`,
        have: me.mqOn ? me.mqN : 0, need: q.n, count: me.mqOn ? `${me.mqN}/${q.n}` : '' });
    }
    ensureDaily();
    me.daily.list.forEach((d, i) => { if (!d.done) out.push({ id: 'd' + i, icon: 'calendar', title: d.title, text: d.have >= d.n ? '게시판지기에게 보상 받기' : '일일 퀘스트', have: d.have, need: d.n, count: `${d.have}/${d.n}` }); });
  }
  return out;
}
const trackedQuest = list => list.find(q => q.id === me.track) || list[0];

// ---------- 어디로 가야 하는지 ----------
const worldOf = (x, y) => x >= World.W2 * TS ? 4 : x < 240 * TS ? 0 : x >= 342 * TS ? 3 : y < 90 * TS ? 1 : 2;   // 대륙, 하늘섬, 심연, 벚꽃섬
function npcTarget(id) { const all = NPCS.filter(n => n.id === id), n = all.find(n => worldNo(n.x) === worldNo(me.x)) || all[0]; return { x: n.x, y: n.y, name: n.name }; }
function monTarget(pred, name) {
  let best = null, bd = Infinity;
  for (const m of state.mons) {
    if (!pred(m)) continue;
    const seen = !m.dead && m.rx !== undefined && (!NET.on || now - m.seen < .5);
    const x = seen ? m.rx : m.sx, y = seen ? m.ry : m.sy, d = Math.hypot(x - me.x, y - me.y) + (worldOf(x, y) !== worldOf(me.x, me.y) ? 1e6 : 0);
    if (d < bd) { bd = d; best = { x, y, name: name || MONS[m.type].name }; }
  }
  return best;
}
function questTarget(q) {
  if (!q) return null;
  if (q.id === 'tut') {
    const ev = TUTORIAL[me.tut].ev;
    return ev === 'dummy' ? npcTarget('dummy') : ev === 'talk_chief' ? npcTarget('chief') : ev === 'kill_slime' ? monTarget(m => m.type === 'slime') : null;
  }
  if (q.id === 'adv') {
    const a = advQuest();
    if (advDone()) return npcTarget(me.advQ.hid ? 'h_' + me.advQ.hid : 'master');
    if (me.advQ.kill < a.kill) return monTarget(m => !MONS[m.type].boss && MONS[m.type].lv >= a.lv) || monTarget(m => MONS[m.type].lv >= a.lv);
    if (me.advQ.elite < a.elite) return monTarget(m => m.elite && MONS[m.type].lv >= a.lv && !m.dead, '정예 몬스터') || monTarget(m => !MONS[m.type].boss && MONS[m.type].lv >= a.lv);
    return monTarget(m => MONS[m.type].boss && MONS[m.type].lv >= a.lv - 10, '보스');
  }
  if (q.id === 'job') return me.lvl >= 5 ? npcTarget('master') : monTarget(m => m.type === 'slime');
  if (q.id === 'main') {
    const mq = MAIN_QUESTS[me.mq];
    return !me.mqOn || me.mqN >= mq.n ? npcTarget('chief') : monTarget(m => m.type === mq.mon);
  }
  const d = me.daily.list[+q.id.slice(1)];
  if (d.have >= d.n) return npcTarget('daily');
  if (d.kind === 'mon') return monTarget(m => m.type === d.mon);
  if (d.kind === 'boss') return monTarget(m => MONS[m.type].boss && MONS[m.type].lv <= me.lvl + 5, '보스') || monTarget(m => m.type === 'king');
  return monTarget(m => m.elite && MONS[m.type].lv <= me.lvl + 5 && !m.dead, '정예 몬스터');
}
// 다른 세계에 있으면 관문을 먼저 가리킴
function guideTarget() {
  if (!playing || !me || me.dead) return null;
  const t = questTarget(trackedQuest(questList()));
  if (!t) return null;
  const from = worldOf(me.x, me.y), to = worldOf(t.x, t.y);
  if (from === to) return t;
  if (from === 4 || to === 4) { const c = npcTarget('captain'); return worldNo(c.x) === worldNo(me.x) ? c : null; }   // 다른 세계는 선장에게
  const p = World.PORTALS.find(p => worldOf(p.px, p.py) === from && worldOf(p.to.px, p.to.py) === (from ? 0 : to));
  return p ? { x: p.px, y: p.py, name: p.name } : null;
}

// ---------- 화살표 그리기 ----------
const guideSpr = (function () {
  const c = canvas(13, 13), g = c.getContext('2d');
  const rows = ['......O......', '......OO.....', '......OyO....', 'OOOOOOOyyO...', 'OyyyyyyyyyO..', 'OyyyyyyyyyyO.', 'OyyyyyyyyyyyO', 'OYYYYYYYYYYO.', 'OYYYYYYYYYO..', 'OOOOOOOYYO...', '......OYO....', '......OO.....', '......O......'];
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = { O: '#1b1424', y: '#ffe04a', Y: '#e8a020' }[r[x]]; if (col) px(g, x, y, col); } });
  return c;
})();
function drawGuide() {
  const t = guideTarget();
  if (!t) return;
  const dx = t.x - me.x, dy = t.y - me.y, d = Math.hypot(dx, dy), bob = Math.sin(now * 6) * 2;
  if (d > 56) {
    const a = Math.atan2(dy, dx), r = 30 + bob, x = me.x + Math.cos(a) * r, y = me.y - 8 + Math.sin(a) * r;
    ctx.drawImage(rotated('guide', guideSpr, angStep(a)), Math.round(x - 12), Math.round(y - 12));
    labels.push({ x, y: y + 15, text: `${t.name} ${Math.round(d / TS)}m`, col: '#ffe04a', small: true });
  }
  if (d < 400 && d > 20) ctx.drawImage(rotated('guide', guideSpr, 4), Math.round(t.x - 12), Math.round(t.y - 46 + bob));
}

// ---------- 오른쪽 퀘스트 칸 ----------
const qbar = (have, need) => el('div', 'qbar', el('i', { style: `width:${clamp(have / need * 100, 0, 100)}%` }), el('b', { textContent: `${Math.floor(clamp(have / need * 100, 0, 100))}%` }));
function renderQuestBox() {
  const box = $('questBox'), list = questList(), cur = trackedQuest(list);
  const sig = JSON.stringify([list.map(q => [q.id, q.title, q.text, q.count, Math.floor(q.have / q.need * 100)]), cur && cur.id]);
  if (box.dataset.sig === sig) return;   // 바뀐 게 없으면 그대로 (누르기가 씹히지 않게)
  box.dataset.sig = sig;
  box.replaceChildren(...list.map(q => el('div', { className: 'qi' + (q === cur ? ' on' : ''), title: '누르면 화살표가 안내해요', onclick: () => { me.track = q.id; SFX.play('click'); saveGame(); renderQuestBox(); } },
    el('b', { textContent: `{${q === cur ? 'arrow' : q.icon}} ${q.title}` }), el('div', { textContent: `${q.text}${q.count ? '  ' + q.count : ''}` }), qbar(q.have, q.need))));
}
