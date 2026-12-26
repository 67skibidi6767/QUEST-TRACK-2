// 서버 쪽 추가 기능: 귓속말, 우편, 경매장, 파티 보스 던전
'use strict';
const fs = require('fs');
const path = require('path');

module.exports = function ({ World, channels, people, send, allPlayers, str, num, cleanItem, dir, guildOf, guildReward }) {
  // ---------- 우편 · 경매장 (파일에 저장) ----------
  const MAIL_FILE = path.join(dir, 'mail.json'), AUCTION_FILE = path.join(dir, 'auction.json');
  let mail = Object.create(null), auction = { next: 1, list: [] }, dirty = false;
  try { Object.assign(mail, JSON.parse(fs.readFileSync(MAIL_FILE, 'utf8'))); } catch {}
  try { auction = JSON.parse(fs.readFileSync(AUCTION_FILE, 'utf8')); } catch {}
  setInterval(() => {
    if (!dirty) return; dirty = false;
    fs.writeFile(MAIL_FILE, JSON.stringify(mail), () => {}); fs.writeFile(AUCTION_FILE, JSON.stringify(auction), () => {});
  }, 3000);
  let mailId = Date.now();
  const online = uid => allPlayers().filter(q => q.uid === uid);
  const sendMail = p => send(p, { t: 'mail', list: mail[p.uid] || [] });
  function post(uid, m) {
    (mail[uid] || (mail[uid] = [])).push({ id: ++mailId, gold: 0, item: null, text: '', ...m });
    dirty = true;
    for (const q of online(uid)) { sendMail(q); send(q, { t: 'sys', text: '{gift} 새 우편이 왔어요! (X)' }); }
  }
  const auctionList = p => send(p, { t: 'auction', list: auction.list.slice(-60).reverse().map(a => ({ id: a.id, name: a.name, item: a.item, price: a.price, mine: a.uid === p.uid })) });

  // ---------- 파티 보스 던전 · 길드 보스 ----------
  const A = World.ARENA, CX = (A.x0 + A.x1 + 1) * 8, CY = (A.y0 + A.y1 + 1) * 8;
  const all = Object.values(World.MONSTERS);
  const bosses = all.filter(m => m.boss).sort((a, b) => a.lv - b.lv);
  const closest = lv => bosses.slice().sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv))[0];
  // 공격 무늬: 보통은 first 만, 체력이 2/3 아래면 second, 1/3 아래면 third 가 더해짐
  const GUILD_TIER = 3;
  const TIERS = [
    { lv: 10, boss: closest(10), first: ['feet', 'burst', 'feet', 'rain'], second: ['cross'], third: ['charge'] },
    { lv: 40, boss: closest(40), first: ['feet', 'cross', 'burst', 'charge'], second: ['rain', 'ring'], third: ['spiral'] },
    { lv: 70, boss: closest(70), first: ['ring', 'feet', 'cross', 'charge'], second: ['spiral'], third: ['rain', 'burst'] },
    { lv: 30, boss: bosses[bosses.length - 1], name: '길드 수호룡', hp: 150000, grow: 1.5,
      first: ['cross', 'feet', 'ring', 'charge'], second: ['spiral', 'burst'], third: ['rain', 'storm'] },
  ];
  const raids = new Set(), cooldown = new Map(), guildCool = new Map();
  const inArena = q => q.x > A.x0 * 16 && q.x < (A.x1 + 1) * 16 && q.y > A.y0 * 16 && q.y < (A.y1 + 1) * 16;
  const raidOf = p => [...raids].find(r => r.ids.has(p.id));
  const members = r => [...r.ids.keys()].map(id => r.ch.players.get(id)).filter(Boolean);
  const tell = (r, o) => { for (const q of members(r)) send(q, o); };
  const clampX = x => Math.max(A.x0 * 16 + 24, Math.min((A.x1 + 1) * 16 - 24, x));
  const clampY = y => Math.max(A.y0 * 16 + 28, Math.min((A.y1 + 1) * 16 - 16, y));

  function enter(r, q) {
    r.ids.set(q.id, r.age);   // 들어온 시각 (잠깐은 자리 검사를 안 함)
    send(q, { t: 'r_enter', name: r.name, guild: r.tierNo === GUILD_TIER });
  }

  function startRaid(p, tierNo) {
    const tier = TIERS[tierNo]; if (!tier || raidOf(p) || p.dead) return;
    const no = text => send(p, { t: 'sys', text });
    const isGuild = tierNo === GUILD_TIER, guild = isGuild ? guildOf(p.uid) : '';
    if (isGuild) {
      if (!guild) return no('길드에 들어야 길드 보스에 갈 수 있어요.');
      if (p.lvl < tier.lv) return no(`길드 보스는 Lv.${tier.lv} 부터예요.`);
      if ((guildCool.get(p.uid) || 0) > Date.now()) return no(`길드 보스는 잠시 뒤에 다시 갈 수 있어요. (${Math.ceil((guildCool.get(p.uid) - Date.now()) / 60000)}분)`);
      const open = [...raids].find(r => r.guild === guild && r.ch === p.ch);
      if (open) {   // 이미 열린 길드 보스에 합류: 사람이 늘면 보스 체력도 늘어남
        const more = Math.round(tier.hp * .5);
        if (!open.seen.has(p.uid)) { open.hp += more; open.maxhp += more; open.seen.add(p.uid); }
        return enter(open, p);
      }
    } else if (p.party && p.party.leader !== p.id) return no('파티장만 던전을 열 수 있어요.');
    const team = !isGuild && p.party ? [...p.party.members].map(id => p.ch.players.get(id)).filter(q => q && !q.dead && !raidOf(q)) : [p];
    if (!team.includes(p)) return;
    if (!isGuild) {
      const low = team.find(q => q.lvl < tier.lv); if (low) return no(`${low.name}님의 레벨이 모자라요. (Lv.${tier.lv} 필요)`);
      const wait = team.find(q => (cooldown.get(q.uid) || 0) > Date.now()); if (wait) return no(`${wait.name}님은 조금 쉬어야 해요. (던전은 1분에 한 번)`);
    }
    const hp = isGuild ? tier.hp : Math.round(tier.boss.hp * (1 + .7 * (team.length - 1)));
    const r = { ch: p.ch, tierNo, tier, guild, name: tier.name || tier.boss.name, ids: new Map(), seen: new Set(team.map(q => q.uid)), dealt: new Set(),
      room: isGuild ? 3 : 1, gap: 2, x: CX, y: CY - 50, hp, maxhp: hp, phase: 1, age: 0, next: 3, n: 0, tele: [], mobs: [], mobId: 0 };
    raids.add(r);
    for (const q of team) enter(r, q);
    if (isGuild) for (const q of allPlayers()) if (q !== p && guildOf(q.uid) === guild)
      send(q, { t: 'sys', text: q.ch === p.ch ? `{castle} ${p.name}님이 길드 보스를 열었어요! (G 길드 창에서 참가)` : `{castle} ${p.name}님이 ${p.ch.name}에서 길드 보스를 열었어요!` });
  }

  // 1·2번 방의 졸개: 보스가 사는 지역의 몬스터
  function spawnRoom(r) {
    const kinds = all.filter(m => !m.boss && m.region === r.tier.boss.region), team = r.ids.size;
    const count = (r.room === 1 ? 5 : 6) + Math.min(6, team - 1), elites = r.room === 2 ? 2 : 0;
    for (let i = 0; i < count; i++) {
      const d = kinds[Math.floor(Math.random() * kinds.length)], elite = i < elites;
      const hp = Math.round(d.hp * (elite ? 3 : 1) * (1 + .4 * (team - 1))), a = i / count * Math.PI * 2;
      r.mobs.push({ i: ++r.mobId, type: d.id, x: clampX(CX + Math.cos(a) * 150), y: clampY(CY - 30 + Math.sin(a) * 90), hp, maxhp: hp, elite, cd: 1.5 + Math.random() * 2 });
    }
    tell(r, { t: 'r_room', room: r.room });
  }

  function endRaid(r, text, won) {
    raids.delete(r);
    for (const q of members(r)) {
      if (r.guild) guildCool.set(q.uid, Date.now() + (won ? 600000 : 60000)); else cooldown.set(q.uid, Date.now() + 60000);
      send(q, { t: 'r_end', text });
    }
  }

  const PATTERNS = {
    feet: (r, team, add) => { for (const q of team) add(q.x, q.y, 36, 1.1, .2); },
    burst: (r, team, add) => add(r.x, r.y, r.phase > 1 ? 100 : 80, 1.4, .3),
    rain: (r, team, add) => { for (let i = 0; i < 6 + r.phase * 3; i++) add(CX + (Math.random() - .5) * 420, CY + (Math.random() - .5) * 280, 30, 1.1 + Math.random() * .8, .15); },
    cross: (r, team, add) => {   // 네 방향(분노하면 여덟 방향)으로 퍼져 나감
      const n = r.phase > 2 ? 8 : 4, turn = r.n % 2 ? Math.PI / n : 0;
      for (let d = 0; d < n; d++) for (let i = 1; i <= 6; i++) add(r.x + Math.cos(turn + d / n * Math.PI * 2) * i * 36, r.y + Math.sin(turn + d / n * Math.PI * 2) * i * 36, 20, .9 + i * .14, .18);
    },
    ring: (r, team, add) => { for (const [rad, count, time] of [[64, 9, 1.1], [132, 18, 1.7]]) for (let i = 0; i < count; i++) add(r.x + Math.cos(i / count * Math.PI * 2) * rad, r.y + Math.sin(i / count * Math.PI * 2) * rad, 23, time, .18); },
    spiral: (r, team, add) => { for (let i = 0; i < 22; i++) add(r.x + Math.cos(i * .62) * (34 + i * 8), r.y + Math.sin(i * .62) * (34 + i * 8), 26, .8 + i * .09, .16); },
    storm: (r, team, add) => { for (const q of team) for (let i = 0; i < 4; i++) add(q.x + (i ? (Math.random() - .5) * 90 : 0), q.y + (i ? (Math.random() - .5) * 90 : 0), 30, .9 + i * .3, .14); },
    charge: (r, team, add) => {   // 바닥에 길이 그려진 뒤 보스가 그 끝으로 돌진
      const q = team[Math.floor(Math.random() * team.length)], a = Math.atan2(q.y - r.y, q.x - r.x);
      const len = Math.hypot(q.x - r.x, q.y - r.y) + 70;
      for (let d = 30; d <= len; d += 30) add(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, 26, 1.1, .22);
      r.dash = { x: clampX(r.x + Math.cos(a) * len), y: clampY(r.y + Math.sin(a) * len), left: 1.1 };
    },
  };

  function bossAct(r, team, add, dt) {
    const t = team.slice().sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y))[0];
    const d = Math.hypot(t.x - r.x, t.y - r.y) || 1;
    if (r.dash) {
      if ((r.dash.left -= dt) <= 0) { r.x = r.dash.x; r.y = r.dash.y; r.dash = null; }
    } else if (d > 30) { const sp = 18 + r.phase * 7; r.x += (t.x - r.x) / d * sp * dt; r.y += (t.y - r.y) / d * sp * dt; }
    const phase = r.hp < r.maxhp / 3 ? 3 : r.hp < r.maxhp * 2 / 3 ? 2 : 1;
    if (phase > r.phase) { r.phase = phase; r.next = 1.5; tell(r, { t: 'r_phase', phase }); }
    if ((r.next -= dt) <= 0 && !r.dash) {
      r.next = [3, 2.6, 2.2][r.phase - 1];
      const list = [...r.tier.first, ...(r.phase > 1 ? r.tier.second : []), ...(r.phase > 2 ? r.tier.third : [])];
      const kind = list[r.n++ % list.length];
      PATTERNS[kind](r, team, add);
      if (r.phase > 2 && kind !== 'feet') PATTERNS.feet(r, team, add);   // 마지막엔 발밑도 같이
    }
  }

  function mobsAct(r, team, add, dt) {
    for (const m of r.mobs) {
      const t = team.slice().sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
      const d = Math.hypot(t.x - m.x, t.y - m.y) || 1;
      if (d > 22) { const sp = m.elite ? 34 : 28; m.x += (t.x - m.x) / d * sp * dt; m.y += (t.y - m.y) / d * sp * dt; }
      if ((m.cd -= dt) <= 0 && d < 40) { m.cd = m.elite ? 1.8 : 2.4; add(t.x, t.y, m.elite ? 24 : 18, .8, m.elite ? .1 : .05); }
    }
  }

  function tick(dt) {
    for (const r of raids) {
      r.age += dt;
      for (const [id, since] of [...r.ids]) {
        const q = r.ch.players.get(id);
        if (!q || (r.age - since > 3 && (q.dead || !inArena(q)))) { r.ids.delete(id); if (q) send(q, { t: 'r_end', text: '던전에서 나왔어요.' }); }
      }
      const team = members(r);
      if (!team.length) { raids.delete(r); continue; }
      if (r.age > (r.guild ? 600 : 420)) { endRaid(r, '시간이 다 됐어요. 보스가 도망갔어요.'); continue; }
      const add = (x, y, rad, time, pct) => r.tele.push({ x: Math.round(x), y: Math.round(y), r: rad, left: time, all: time, pct });
      if (r.room < 3) {
        if (r.gap > 0) { if ((r.gap -= dt) <= 0) spawnRoom(r); }
        else if (r.mobs.length) mobsAct(r, team, add, dt);
        else if (r.room === 1) { r.room = 2; r.gap = 2.5; tell(r, { t: 'r_clear' }); }
        else { r.room = 3; r.next = 3; r.tele = []; tell(r, { t: 'r_room', room: 3 }); }
      } else bossAct(r, team, add, dt);
      for (const z of r.tele) if ((z.left -= dt) <= 0) tell(r, { t: 'r_boom', x: z.x, y: z.y, r: z.r, pct: z.pct });
      r.tele = r.tele.filter(z => z.left > 0);
      tell(r, { t: 'r_s', type: r.tier.boss.id, x: Math.round(r.x), y: Math.round(r.y), hp: r.room < 3 ? 0 : Math.ceil(r.hp), maxhp: r.maxhp,
        phase: r.phase, grow: r.tier.grow || 1,
        mobs: r.mobs.map(m => [m.i, m.type, Math.round(m.x), Math.round(m.y), Math.ceil(m.hp), m.maxhp, m.elite ? 1 : 0]),
        tele: r.tele.map(z => [z.x, z.y, z.r, Math.round((1 - z.left / z.all) * 100) / 100]) });
    }
  }

  function raidHit(p, msg) {
    const r = raidOf(p); if (!r) return;
    if (msg.mob) {
      const i = r.mobs.findIndex(m => m.i === msg.mob), m = r.mobs[i];
      if (!m) return;
      m.hp -= num(msg.dmg, 0, m.maxhp) | 0; r.dealt.add(p.uid);
      if (m.hp <= 0) { r.mobs.splice(i, 1); tell(r, { t: 'r_down', type: m.type, x: Math.round(m.x), y: Math.round(m.y), elite: m.elite }); }
      return;
    }
    if (r.room < 3) return;
    r.hp -= num(msg.dmg, 0, r.maxhp * .04) | 0; r.dealt.add(p.uid);
    if (r.hp > 0) return;
    for (const q of members(r)) if (!r.guild || r.dealt.has(q.uid)) send(q, { t: 'r_win', tier: r.tierNo, type: r.tier.boss.id });
    if (r.guild) guildReward(r.guild, 300);
    endRaid(r, '', true);
  }

  // ---------- 받은 메시지 ----------
  function message(p, msg) {
    switch (msg.t) {
      case 'whisper': {
        const line = str(msg.text, 100);
        const q = allPlayers().filter(q => q !== p && line.startsWith(q.name + ' ')).sort((a, b) => b.name.length - a.name.length)[0];
        const text = q && line.slice(q.name.length + 1).trim();
        if (!text) return send(p, { t: 'sys', text: '귓속말: /w 이름 할말 (접속 중인 사람에게만 가요)' });
        send(q, { t: 'chat', id: p.id, name: p.name, text, scope: 'w' });
        send(p, { t: 'chat', id: p.id, name: `→ ${q.name}`, text, scope: 'w' });
        return;
      }
      case 'm_list': return sendMail(p);
      case 'm_send': {
        const ref = str(msg.ref, 12), to = str(msg.to, 16), mine = people[p.uid];
        const item = msg.item ? cleanItem(msg.item) : null, gold = num(msg.gold, 0, 1e9) | 0;
        const ok = !!(mine && mine.list.includes(to) && (mail[to] || []).length < 30);
        if (ok) post(to, { from: p.name, gold, item, text: str(msg.text, 60) });
        return send(p, { t: 'done', ref, ok, text: ok ? '우편을 보냈어요.' : '보낼 수 없어요. (친구가 아니거나 우편함이 가득)' });
      }
      case 'm_take': {
        const box = mail[p.uid] || [], i = box.findIndex(m => m.id === msg.id);
        if (i < 0) return;
        const [m] = box.splice(i, 1); dirty = true;
        send(p, { t: 'm_got', gold: m.gold, item: m.item });
        return sendMail(p);
      }
      case 'a_list': return auctionList(p);
      case 'a_post': {
        const ref = str(msg.ref, 12), item = cleanItem(msg.item), price = num(msg.price, 1, 1e9, 0) | 0;
        const ok = !!(item && price && auction.list.filter(a => a.uid === p.uid).length < 8 && auction.list.length < 500);
        if (ok) { auction.list.push({ id: auction.next++, uid: p.uid, name: p.name, item, price }); dirty = true; }
        send(p, { t: 'done', ref, ok, text: ok ? '경매장에 올렸어요.' : '올릴 수 없어요. (한 사람당 8개까지)' });
        return auctionList(p);
      }
      case 'a_buy': {
        const ref = str(msg.ref, 12), i = auction.list.findIndex(a => a.id === msg.id), a = auction.list[i];
        if (!a || a.uid === p.uid || a.price !== msg.price) { send(p, { t: 'done', ref, ok: false, text: '이미 팔렸거나 내려간 물건이에요.' }); return auctionList(p); }
        auction.list.splice(i, 1); dirty = true;
        send(p, { t: 'done', ref, ok: true, get: a.item, text: '샀어요!' });
        post(a.uid, { from: '경매장', gold: Math.floor(a.price * .95), text: `${p.name}님이 물건을 샀어요 (수수료 5%)` });
        return auctionList(p);
      }
      case 'a_cancel': {
        const i = auction.list.findIndex(a => a.id === msg.id && a.uid === p.uid);
        if (i >= 0) { const [a] = auction.list.splice(i, 1); dirty = true; send(p, { t: 'm_got', gold: 0, item: a.item }); }
        return auctionList(p);
      }
      case 'r_start': return startRaid(p, msg.tier | 0);
      case 'r_hit': return raidHit(p, msg);
    }
  }
  return { message, tick, join: sendMail };
};
