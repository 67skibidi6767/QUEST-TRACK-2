// 서버 쪽 추가 기능: 귓속말, 우편, 경매장, 파티 보스 던전
'use strict';
const fs = require('fs');
const path = require('path');

module.exports = function ({ World, channels, people, send, allPlayers, str, num, cleanItem, dir, files }) {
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

  // ---------- 파티 보스 던전 ----------
  const A = World.ARENA, CX = (A.x0 + A.x1 + 1) * 8, CY = (A.y0 + A.y1 + 1) * 8;
  const bosses = Object.values(World.MONSTERS).filter(m => m.boss).sort((a, b) => a.lv - b.lv);
  const closest = lv => bosses.slice().sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv))[0];
  const TIERS = [10, 40, 70].map(lv => ({ lv, boss: closest(lv) }));
  const raids = new Set(), cooldown = new Map();
  const inArena = q => q.x > A.x0 * 16 && q.x < (A.x1 + 1) * 16 && q.y > A.y0 * 16 && q.y < (A.y1 + 1) * 16;
  const raidOf = p => [...raids].find(r => r.ids.has(p.id));
  const members = r => [...r.ids].map(id => r.ch.players.get(id)).filter(Boolean);

  function startRaid(p, tierNo) {
    const tier = TIERS[tierNo]; if (!tier) return;
    const no = text => send(p, { t: 'sys', text });
    if (p.party && p.party.leader !== p.id) return no('파티장만 던전을 열 수 있어요.');
    const team = (p.party ? [...p.party.members].map(id => p.ch.players.get(id)) : [p]).filter(q => q && !q.dead && !raidOf(q));
    if (!team.includes(p)) return;
    const low = team.find(q => q.lvl < tier.lv); if (low) return no(`${low.name}님의 레벨이 모자라요. (Lv.${tier.lv} 필요)`);
    const wait = team.find(q => (cooldown.get(q.uid) || 0) > Date.now()); if (wait) return no(`${wait.name}님은 조금 쉬어야 해요. (던전은 1분에 한 번)`);
    const hp = Math.round(tier.boss.hp * (1 + .7 * (team.length - 1)));
    raids.add({ ch: p.ch, tierNo, tier, ids: new Set(team.map(q => q.id)), x: CX, y: CY - 50, hp, maxhp: hp, age: 0, next: 3, n: 0, tele: [] });
    for (const q of team) send(q, { t: 'r_enter', name: tier.boss.name });
  }

  function endRaid(r, text) {
    raids.delete(r);
    for (const q of members(r)) { cooldown.set(q.uid, Date.now() + 60000); send(q, { t: 'r_end', text }); }
  }

  function tick(dt) {
    for (const r of raids) {
      r.age += dt;
      for (const id of [...r.ids]) {
        const q = r.ch.players.get(id);
        if (!q || (r.age > 3 && (q.dead || !inArena(q)))) { r.ids.delete(id); if (q) send(q, { t: 'r_end', text: '던전에서 나왔어요.' }); }
      }
      const team = members(r);
      if (!team.length) { raids.delete(r); continue; }
      if (r.age > 300) { endRaid(r, '시간이 다 됐어요. 보스가 도망갔어요.'); continue; }
      const rage = r.hp < r.maxhp / 2;
      const t = team.slice().sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y))[0];
      const d = Math.hypot(t.x - r.x, t.y - r.y) || 1;
      if (d > 30) { const sp = rage ? 34 : 22; r.x += (t.x - r.x) / d * sp * dt; r.y += (t.y - r.y) / d * sp * dt; }
      // 공격 무늬: 발밑 원 → 보스 둘레 폭발 → 발밑 원 → 여기저기 떨어짐
      if ((r.next -= dt) <= 0) {
        r.next = rage ? 1.9 : 2.7;
        const add = (x, y, rad, time, pct) => r.tele.push({ x: Math.round(x), y: Math.round(y), r: rad, left: time, all: time, pct });
        const kind = r.n++ % 4;
        if (kind === 1) add(r.x, r.y, rage ? 100 : 80, 1.4, .3);
        else if (kind === 3) for (let i = 0; i < (rage ? 12 : 8); i++) add(CX + (Math.random() - .5) * 340, CY + (Math.random() - .5) * 230, 30, 1.2 + Math.random() * .5, .15);
        else for (const q of team) add(q.x, q.y, 36, 1.1, .2);
      }
      for (const z of r.tele) if ((z.left -= dt) <= 0) for (const q of team) send(q, { t: 'r_boom', x: z.x, y: z.y, r: z.r, pct: z.pct });
      r.tele = r.tele.filter(z => z.left > 0);
      for (const q of team) send(q, { t: 'r_s', type: r.tier.boss.id, x: Math.round(r.x), y: Math.round(r.y), hp: Math.ceil(r.hp), maxhp: r.maxhp,
        tele: r.tele.map(z => [z.x, z.y, z.r, Math.round((1 - z.left / z.all) * 100) / 100]) });
    }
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
      case 'r_hit': {
        const r = raidOf(p); if (!r) return;
        r.hp -= num(msg.dmg, 0, r.maxhp * .04) | 0;
        if (r.hp > 0) return;
        for (const q of members(r)) send(q, { t: 'r_win', tier: r.tierNo, type: r.tier.boss.id });
        return endRaid(r, '');
      }
    }
  }
  return { message, tick, join: sendMail };
};
