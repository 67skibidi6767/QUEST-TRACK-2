// 각성: 전직 퀘스트, 전직관 창, 각성 외형과 연출
'use strict';

// ---------- 예전 히든직업 저장 데이터 되돌리기 (골드·비급서·스킬 포인트를 돌려줌) ----------
const OLD_HIDDEN = ['dragon', 'reaper', 'thunder', 'time', 'blood', 'star', 'mecha', 'sakura', 'void', 'beast'];
function dropHidden(s) {
  if (!s || !s.base || !OLD_HIDDEN.includes(s.job)) return s;   // 지금의 숨은 직업은 base 가 비어 있음
  const advs = Math.max(0, s.adv - 5);
  let gold = [200000, 400000, 800000, 1500000, 3000000].slice(0, advs).reduce((a, b) => a + b, 0), books = 0, sp = 0;
  for (const id in s.skills) {
    const m = OLD_HIDDEN.find(h => id.startsWith(h) && /^\d$/.test(id.slice(h.length)));
    if (!m || !s.skills[id]) continue;
    const step = [1, 1, 2, 2, 3, 3, 4, 4, 5][+id.slice(m.length)];
    gold += [0, 50000, 100000, 200000, 400000, 800000][step]; books++; sp += s.skills[id];
    delete s.skills[id];
  }
  s.bar = s.bar.map(id => id && s.skills[id] ? id : null);
  s.job = CLASSES[s.base] ? s.base : 'warrior'; s.base = ''; s.adv = 5; s.advQ = null;
  s.gold += gold; s.sp = Math.max(0, s.sp + sp - advs * 2);
  if (books) { const have = s.inv.find(v => v.id === 'book5'); if (have) have.n += books; else s.inv.push({ id: 'book5', n: books }); }
  return s;
}

// ---------- 전직 퀘스트 ----------
const advQuest = () => me.advQ.hid ? HIDDEN_QUEST : ADV_QUESTS[me.advQ.step];
const advDone = () => { const q = me.advQ && advQuest(); return !!q && me.advQ.kill >= q.kill && me.advQ.elite >= q.elite && me.advQ.boss >= q.boss; };
function advKill(mon, elite) {
  if (!me.advQ) return;
  const q = advQuest(), was = advDone();
  if (mon.boss) { if (mon.lv >= q.lv - 10 && me.advQ.boss < q.boss) me.advQ.boss++; }
  if (mon.lv >= q.lv) {
    if (me.advQ.kill < q.kill) me.advQ.kill++;
    if (elite && me.advQ.elite < q.elite) me.advQ.elite++;
  }
  if (!was && advDone()) { banner('시험 통과!', `${q.name} — ${me.advQ.hid ? '스승에게' : '전직관에게'} 가자`); SFX.play('quest'); }
}

function advance(job) {
  const q = ADV_QUESTS[me.adv], cost = ADV_COST[me.adv];
  if (countItem('relic') < q.relic) { sys(`{excl} 보스의 증표가 ${q.relic}개 필요해요.`); return; }
  if (!pay(cost)) return;
  for (let i = 0; i < q.relic; i++) removeItem('relic');
  me.job = job; me.adv++; me.advQ = null; me.sp += 2; SFX.play('advance');
  const st = stats(); me.hp = st.maxhp; me.mp = st.maxmp;
  closeAll();
  if (me.adv > 5) {
    const stage = me.adv - 5;
    MOTION.ultimate(jobName(job, me.adv));
    skfx('awake' + stage, me.x, me.y - 7, 90 + stage * 30, 0, 1);
  } else effect('nova', me.x, me.y - 7, 90, CLASSES[job].col);
  sys(`{party} ${ADV_LABEL[me.adv - 1]} 완료! 이제 ${jobName(job, me.adv)} 이에요. K 를 눌러 스킬을 배워 봐.`);
  changed();
}

// ---------- 전직관 창 ----------
function masterWin() {
  if (me.tut < TUTORIAL.length && me.job === 'novice') return ['{spark} 전직관', el('p', { textContent: `먼저 튜토리얼을 끝내고 오렴. (${me.tut}/${TUTORIAL.length})` })];
  if (me.adv >= 10) return ['{spark} 전직관', el('p', { textContent: `${jobName(me.job, me.adv)}... 너는 모든 각성을 마쳤구나.` })];
  const step = me.adv, q = ADV_QUESTS[step], need = ADV_LEVELS[step], cost = ADV_COST[step], awake = step >= 5;
  const title = awake ? '{star} 각성' : '{spark} 전직관';
  const next = me.job === 'novice' ? '직업 선택' : `${jobName(me.job, me.adv)} → ${jobName(me.job, me.adv + 1)} (${ADV_LABEL[step]})`;
  const tasks = [q.kill && `Lv.${q.lv} 이상 몬스터 ${q.kill}마리`, q.elite && `정예 ${q.elite}마리`, q.boss && `보스 ${q.boss}마리`, q.relic && `보스의 증표 ${q.relic}개 내기`, cost && `${fmt(cost)} G`].filter(Boolean);
  const head = [title, el('h3', { textContent: next }), el('p', { textContent: awake ? '각성하면 날개와 마법진이 생기고, 능력치가 크게 오르며, 새 각성기를 배울 수 있어.' : '전직하면 공격력과 HP가 오르고 스킬 포인트 +2, 새 스킬을 배울 수 있어.' })];
  if (!me.advQ || me.advQ.step !== step || me.advQ.hid) return [...head,
    el('p', { textContent: `${q.name}: ${tasks.join(' · ')}` }),
    btn(me.lvl < need ? `Lv.${need} 부터 (지금 ${me.lvl})` : '시험 받기', () => { me.advQ = { step, kill: 0, elite: 0, boss: 0 }; me.track = 'adv'; SFX.play('quest'); sys(`{scroll} ${q.name} 시작!`); changed(); }, 'green', me.lvl < need)];
  const line = (have, n, label) => n ? el('p', { textContent: `${have >= n ? '{check}' : '·'} ${label} ${Math.min(have, n)}/${n}` }) : null;
  const ready = advDone() && me.gold >= cost && countItem('relic') >= q.relic;
  const body = [...head, el('p', { textContent: q.name }),
    line(me.advQ.kill, q.kill, `Lv.${q.lv} 이상 몬스터`), line(me.advQ.elite, q.elite, '정예 몬스터'), line(me.advQ.boss, q.boss, '보스'), line(countItem('relic'), q.relic, '보스의 증표'), line(me.gold, cost, '골드')];
  if (step === 0) return [...body,
    el('p', { textContent: ready ? '시험 통과! 직업을 골라. 한 번 고르면 바꿀 수 없으니 잘 생각하렴!' : '시험을 마치면 직업을 고를 수 있어.' }),
    JOB_IDS.map(j => { const c = CLASSES[j], img = el('img', { src: getChar(j)[0][0].toDataURL() });
      return row(img, info(`${c.name} — ${c.desc}`, c.tiers.join(' → '), c.col), btn('선택', () => ask(`${c.name}(으)로 정할까?`, () => advance(j)), '', !ready)); })];
  return [...body, btn(ADV_LABEL[step], () => advance(me.job), 'green', !ready)];
}

// ---------- 숨은 스승 창 ----------
function secretWin() {
  const npc = me.talkNpc, job = npc && npc.secret, c = CLASSES[job];
  if (!c) return ['{spark} ???', el('p', { textContent: '......' })];
  const title = '{star} ' + npc.name;
  if (me.job !== 'novice') return [title, el('p', { textContent: me.job === job ? '잘 지내느냐, 제자야.' : '......너는 이미 다른 길을 걷고 있구나. 아직 아무 길도 고르지 않은 자만 받는다.' })];
  if (me.lvl < ADV_LEVELS[0]) return [title, el('p', { textContent: `아직 어리구나. Lv.${ADV_LEVELS[0]} 가 되면 다시 오너라. (지금 Lv.${me.lvl})` })];
  const q = HIDDEN_QUEST, head = [title, el('p', { textContent: `여기까지 찾아오다니. 나는 ${c.name}의 길을 가르친다. ${c.desc}.` }), el('h3', { textContent: c.tiers.join(' → ') })];
  if (!me.advQ || me.advQ.hid !== job) return [...head,
    el('p', { textContent: `시험: 몬스터 ${q.kill}마리, 정예 ${q.elite}마리` }),
    btn('시험 받기', () => { me.advQ = { step: 0, hid: job, kill: 0, elite: 0, boss: 0 }; me.track = 'adv'; SFX.play('quest'); sys(`{scroll} ${q.name} 시작!`); changed(); }, 'green')];
  return [...head, el('p', { textContent: `몬스터 ${me.advQ.kill}/${q.kill} · 정예 ${me.advQ.elite}/${q.elite}` }),
    btn(`${c.name} 되기`, () => ask(`숨은 직업 ${c.name}(으)로 정할까? 한 번 고르면 바꿀 수 없어.`, () => advance(job)), 'green', !advDone())];
}

// ---------- 각성 외형과 연출 ----------
const AWAKE = (function () {
  const TAU = Math.PI * 2;
  const L = (x0, y0, x1, y1, s, c) => pxLine(ctx, x0, y0, x1, y1, s, c);
  const D = (x, y, s, c) => pxDot(ctx, x, y, s, c);
  const R = (x, y, r, s, c, gap, turn) => pxRing(ctx, x, y, r, s, c, gap, turn);
  const hue = o => `hsl(${Math.round((now * 90 + o) % 360)},100%,68%)`;
  // 땅에 눕힌 고리
  const flat = (x, y, r, c, turn, n, s = 1) => { for (let i = 0; i < n; i++) { const t = i / n * TAU + turn; D(x + Math.cos(t) * r, y + Math.sin(t) * r * .38, s, c); } };

  // 캐릭터 뒤에 그리는 것 (stage 1~5)
  function back(job, stage, x, y) {
    const col = CLASSES[job].col, main = stage >= 5 ? hue(0) : col;
    // 마법진: 단계가 오를수록 겹이 늘어남
    flat(x, y, 13 + stage, main, now * 1.5, 30);
    if (stage >= 2) flat(x, y, 9, '#ffffff', -now * 2.5, 14);
    if (stage >= 3) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + now * 1.5, b = i + 2, c = b / 6 * TAU + now * 1.5; L(x + Math.cos(a) * 17, y + Math.sin(a) * 6.5, x + Math.cos(c) * 17, y + Math.sin(c) * 6.5, 1, main); }
    if (stage >= 4) flat(x, y, 23, stage >= 5 ? hue(180) : '#ffd84a', -now, 40);
    // 솟아오르는 기운
    for (let i = 0; i < 4 + stage * 3; i++) {
      const t = (now * (.7 + i % 3 * .25) + i * .37) % 1, a = i * 2.4;
      D(x + Math.cos(a) * (6 + i % 4 * 3), y - t * (18 + stage * 4), Math.max(1, Math.round(3 * (1 - t))), i % 3 ? (stage >= 5 ? hue(i * 40) : col) : '#ffffff');
    }
    // 빛의 깃털 날개: 2차 1쌍, 4차 2쌍, 최종 3쌍
    const pairs = stage >= 5 ? 3 : stage >= 4 ? 2 : stage >= 2 ? 1 : 0, flap = Math.sin(now * 3.5);
    for (let p = 0; p < pairs; p++) for (const s of [-1, 1]) {
      const base = [-.65, .15, -1.2][p] + flap * .12, len = [20, 15, 16][p] + stage;
      for (let f = 0; f < 6; f++) {
        const a = base + f * .17, l = len - f * 2, c = stage >= 5 ? hue(p * 90 + f * 25) : f % 2 ? col : '#ffffff';
        const ex = x + s * (4 + Math.cos(a) * l), ey = y - 10 + Math.sin(a) * l;
        L(x + s * 4, y - 10, ex, ey, 2, c); D(ex, ey, 2, '#ffffff');
      }
    }
    // 3차부터 직업 무기가 주위를 돎
    if (stage >= 3) {
      const ic = MOTION.weapon(job, 4).c, n = stage === 5 ? 6 : stage === 4 ? 4 : 2;
      for (let i = 0; i < n; i++) { const a = now * 1.6 + i / n * TAU; ctx.drawImage(ic, Math.round(x + Math.cos(a) * 22 - 5), Math.round(y - 14 + Math.sin(a) * 8 - 5 + Math.sin(now * 4 + i) * 2), 10, 10); }
    }
    // 4차 후광, 최종은 빛기둥
    if (stage >= 4) { R(x, y - 17, 10, 1, '#fff6b0', 2, now * 2); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + now * .8; L(x + Math.cos(a) * 11, y - 17 + Math.sin(a) * 11, x + Math.cos(a) * (14 + i % 2 * 3), y - 17 + Math.sin(a) * (14 + i % 2 * 3), 1, '#ffd84a'); } }
    if (stage >= 5) { const al = ctx.globalAlpha; ctx.globalAlpha = al * (.14 + Math.sin(now * 3) * .05); ctx.fillStyle = hue(40); ctx.fillRect(Math.round(x - 9), Math.round(y - 70), 18, 70); ctx.globalAlpha = al; }
  }

  // 각성기와 각성 순간의 큰 연출. g 는 직업 무늬, k 는 0 → 1
  function burst(g, f, k) {
    const stage = +f.type.slice(5) || 1, { x, y, r, col, seed } = f, feet = y + 7, e = 1 - (1 - k) ** 3;
    const al = ctx.globalAlpha;
    // 하늘에서 내려오는 빛기둥
    const w = Math.sin(Math.min(1, k * 1.6) * Math.PI) * (8 + stage * 4);
    if (w > 1) { ctx.globalAlpha = al * .35; ctx.fillStyle = col; ctx.fillRect(Math.round(x - w), Math.round(feet - 220), Math.round(w * 2), 220); ctx.globalAlpha = al * .8; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - w / 4), Math.round(feet - 220), Math.max(1, Math.round(w / 2)), 220); ctx.globalAlpha = al; }
    for (let i = 0; i <= stage; i++) flat(x, feet, r * e * (1 - i * .14), stage >= 5 ? hue(i * 60) : i % 2 ? '#ffffff' : col, now * (i % 2 ? -3 : 3), 44, 2);
    // 사방으로 뻗는 빛살
    for (let i = 0; i < 6 + stage * 2; i++) { const a = i / (6 + stage * 2) * TAU + seed, d0 = r * e * .5, d1 = r * e * (.8 + (i % 2) * .35); L(x + Math.cos(a) * d0, y + Math.sin(a) * d0 * .7, x + Math.cos(a) * d1, y + Math.sin(a) * d1 * .7, k < .5 ? 3 : 1, stage >= 5 ? hue(i * 30) : col); }
    // 거대한 직업 문양과 그 주위를 도는 작은 문양
    const j = Math.min(1, k * 1.15);
    for (let i = 0; i < 3 + stage; i++) { const a = i / (3 + stage) * TAU + k * 2.5; g(x + Math.cos(a) * r * .7 * e, feet + Math.sin(a) * r * .42 * e, .9, j, a, seed + i); }
    g(x, feet - stage * 3, 2 + stage * .35, j, -Math.PI / 2, seed + 50);
    for (let i = 0; i < stage * 8; i++) { const t = (k * 1.5 + i * .083) % 1, a = i * 2.1 + seed; D(x + Math.cos(a) * r * t, y + Math.sin(a) * r * t * .6 - t * 30, Math.max(1, Math.round(3 * (1 - t))), i % 3 ? col : '#ffffff'); }
  }
  return { back, burst };
})();
