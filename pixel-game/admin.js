// 관리자 기능 (서버에서만 돌아감. 권한 검사는 전부 여기서 함)
// 관리자 정하기: 서버를 켠 검은 창에  관리자 캐릭터이름  을 입력
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

module.exports = function ({ World, channels, allPlayers, send, str, num, leave, dir, records }) {
  const FILE = path.join(dir, 'admins.json');
  let data = { owners: [], subs: [], names: {}, bans: {}, event: { mode: 'auto' } };
  try { Object.assign(data, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch {}
  const save = () => fs.writeFile(FILE, JSON.stringify(data), err => { if (err) console.log('관리 정보 저장 실패:', err.message); });
  const muted = new Map();      // uid -> 풀리는 시각
  const summoned = new Set();   // 불러낸 보스
  const roleOf = uid => data.owners.includes(uid) ? 'owner' : data.subs.includes(uid) ? 'sub' : '';
  const online = uid => allPlayers().filter(q => q.uid === uid);
  const sys = (p, text) => send(p, { t: 'sys', text });
  const everyone = obj => allPlayers().forEach(q => send(q, obj));
  const isLocal = ip => !ip || /^(::1|::ffff:127\.|127\.)/.test(ip);
  const sendRole = p => send(p, { t: 'role', role: roleOf(p.uid) });

  // 밴 검사: 캐릭터 또는 접속 주소
  const blocked = p => !roleOf(p.uid) && (!!data.bans[p.uid] || (!isLocal(p.ip) && Object.values(data.bans).some(b => b.ip === p.ip)));

  function join(p) { sendRole(p); send(p, { t: 'event', e: data.event }); }

  function sendList(p) {
    send(p, { t: 'adm_list', event: data.event,
      players: allPlayers().map(q => ({ uid: q.uid, name: q.name, lvl: q.lvl, ch: q.ch.id, role: roleOf(q.uid), muted: (muted.get(q.uid) || 0) > Date.now() })),
      bans: Object.entries(data.bans).map(([uid, b]) => ({ uid, name: b.name })),
      subs: data.subs.map(uid => ({ uid, name: data.names[uid] || '?' })) });
  }

  function kick(uid, reason) { for (const q of online(uid)) { send(q, { t: 'kicked', text: reason }); setTimeout(() => leave(q), 200); } }

  function command(p, msg) {
    const role = roleOf(p.uid);
    if (!role) return;
    if (msg.cmd === 'list') return sendList(p);
    if (msg.cmd === 'notice') {
      const text = str(msg.text, 80);
      if (text) everyone({ t: 'notice', text, from: p.name });
      return;
    }
    const uid = str(msg.uid, 16), target = online(uid)[0];
    if (msg.cmd === 'unban') { if (data.bans[uid]) { delete data.bans[uid]; save(); } return sendList(p); }
    if (['kick', 'mute', 'unmute', 'ban'].includes(msg.cmd)) {
      // 관리자는 아무도 못 건드리고, 부관리자는 관리자만 건드릴 수 있음
      if (!uid || uid === p.uid || data.owners.includes(uid) || (role === 'sub' && data.subs.includes(uid))) return sys(p, '그 사람에게는 쓸 수 없어요.');
      if (!target) return sys(p, '접속 중이 아니에요.');
      if (msg.cmd === 'kick') { kick(uid, '관리자가 내보냈어요.'); sys(p, `${target.name}님을 내보냈어요.`); }
      else if (msg.cmd === 'mute') { muted.set(uid, Date.now() + 600000); sys(target, '10분 동안 채팅할 수 없어요.'); sys(p, `${target.name}님의 채팅을 10분 막았어요.`); }
      else if (msg.cmd === 'unmute') { muted.delete(uid); sys(target, '이제 채팅할 수 있어요.'); }
      else {
        data.bans[uid] = { name: target.name, ip: target.ip }; data.subs = data.subs.filter(x => x !== uid); save();
        kick(uid, '관리자가 접속을 막았어요.'); sys(p, `${target.name}님을 밴했어요.`);
      }
      return sendList(p);
    }
    if (role !== 'owner') return sys(p, '관리자만 할 수 있어요.');
    if (msg.cmd === 'sub' || msg.cmd === 'unsub') {
      if (!uid || data.owners.includes(uid)) return;
      data.subs = data.subs.filter(x => x !== uid);
      if (msg.cmd === 'sub') { if (!target) return sys(p, '접속 중이 아니에요.'); data.subs.push(uid); data.names[uid] = target.name; }
      save();
      for (const q of online(uid)) { sendRole(q); sys(q, msg.cmd === 'sub' ? '{crown} 부관리자가 됐어요! 메뉴의 "관리"를 눌러 보세요.' : '부관리자에서 해임됐어요.'); }
      return sendList(p);
    }
    if (msg.cmd === 'event') {
      const e = msg.e || {};
      data.event = e.mode === 'on' ? { mode: 'on', id: str(e.id, 12), name: str(e.name, 16) || '특별 이벤트', xp: num(e.xp, 1, 10, 1), gold: num(e.gold, 1, 10, 1), fall: ['snow', 'confetti', 'leaf', 'heart'].includes(e.fall) ? e.fall : 'confetti' }
        : { mode: e.mode === 'off' ? 'off' : 'auto' };
      save(); everyone({ t: 'event', e: data.event });
      if (data.event.mode === 'on') everyone({ t: 'notice', text: `${data.event.name} 시작!`, from: p.name });
      return sendList(p);
    }
    if (msg.cmd === 'give') {
      const targets = uid === 'all' ? allPlayers() : online(uid);
      const gift = { t: 'adm_give', gold: num(msg.gold, 0, 1e8, 0) | 0, id: str(msg.id, 12), n: num(msg.n, 0, 999, 0) | 0, lvl: num(msg.lvl, 0, 199, 0) | 0 };
      targets.forEach(q => send(q, gift));
      return sys(p, `${targets.length}명에게 보냈어요.`);
    }
    if (msg.cmd === 'edit') {   // 레벨·스탯·장비 조정 (값은 게임 화면이 적용)
      const targets = uid === 'all' ? allPlayers().filter(q => q.joined) : online(uid);
      const op = str(msg.op, 12), a = msg.a && typeof msg.a === 'object' ? msg.a : {}, clean = {};
      for (const k of ['v', 'lv', 'rar', 'plus', 'n']) if (a[k] !== undefined) clean[k] = num(a[k], 0, 1e9, 0) | 0;
      for (const k of ['slot', 'job', 'id']) if (a[k] !== undefined) clean[k] = str(a[k], 12);
      targets.forEach(q => send(q, { t: 'adm_edit', op, a: clean }));
      return sys(p, targets.length ? `${targets.length}명에게 적용했어요.` : '접속 중이 아니에요.');
    }
    if (msg.cmd === 'rankreset') { records.rankReset(); return sys(p, '랭킹을 지웠어요.'); }
    if (msg.cmd === 'guildxp' || msg.cmd === 'guilddel') {
      const name = str(msg.name, 10);
      const ok = msg.cmd === 'guildxp' ? records.guildXp(name, num(msg.v, 0, 1e6, 0) | 0) : records.guildDelete(name);
      return sys(p, ok ? '적용했어요.' : '그런 길드가 없어요.');
    }
    if (msg.cmd === 'wipe') {   // 내 주위 몬스터 모두 쓰러뜨리기
      let n = 0;
      for (const m of p.ch.state.mons) if (!m.dead && Math.hypot(m.x - p.x, m.y - p.y) < 320) { World.killMonster(m); n++; }
      return sys(p, `주위 몬스터 ${n}마리를 치웠어요.`);
    }
    if (msg.cmd === 'goto' || msg.cmd === 'bring') {
      if (!target) return sys(p, '접속 중이 아니에요.');
      if (target.ch !== p.ch) return sys(p, `제${target.ch.id}서버에 있어요. 항구에서 같은 서버로 가 주세요.`);
      const [who, to] = msg.cmd === 'goto' ? [p, target] : [target, p];
      send(who, { t: 'adm_tp', x: to.x, y: to.y });
      return;
    }
    if (msg.cmd === 'boss') {
      if (World.inTown(p.x, p.y) || !World.walkable(p.ch.state.map, p.x, p.y)) return sys(p, '마을 밖의 걸어 다닐 수 있는 곳에서 불러 주세요.');
      const m = p.ch.state.mons.find(m => m.type === str(msg.type, 16) && World.MONSTERS[m.type].boss);
      if (!m) return;
      if (!m.home) m.home = [m.sx, m.sy];
      m.sx = m.x = m.tx = p.x; m.sy = m.y = m.ty = p.y;
      m.dead = false; m.elite = false; m.hp = m.maxhp = World.MONSTERS[m.type].hp; m.aggro = null; m.hitters = new Set(); summoned.add(m);
      for (const q of p.ch.players.values()) if (q.joined) sys(q, `{crown} ${World.MONSTERS[m.type].name}이(가) 나타났어요!`);
    }
  }

  // true 를 돌려주면 서버가 그 메시지를 더 처리하지 않음
  const tries = new Map();   // 접속 주소 -> 틀린 횟수
  function login(p, given) {
    const key = process.env.ADMIN_KEY || '';
    if (key.length < 8) return sys(p, '이 서버는 비밀번호로 관리자를 정하지 않아요.');
    if ((tries.get(p.ip) || 0) >= 5) return sys(p, '너무 많이 틀렸어요. 서버를 다시 켜야 해요.');
    const hash = v => crypto.createHash('sha256').update(v).digest();
    if (!crypto.timingSafeEqual(hash(given), hash(key))) { tries.set(p.ip, (tries.get(p.ip) || 0) + 1); return sys(p, '비밀번호가 달라요.'); }
    if (!data.owners.includes(p.uid)) data.owners.push(p.uid);
    data.subs = data.subs.filter(x => x !== p.uid); data.names[p.uid] = p.name; delete data.bans[p.uid]; save();
    sendRole(p); sys(p, '{crown} 관리자가 됐어요! 메뉴의 "관리"를 눌러 보세요.');
  }

  function message(p, msg) {
    // 비밀번호가 다른 사람에게 보이지 않게, /관리자 로 시작하는 채팅은 여기서 끝냄
    const cmd = msg.t === 'chat' && /^\/(관리자|admin)(\s+|$)(.*)/.exec(String(msg.text || ''));
    if (cmd) { login(p, cmd[3].trim()); return true; }
    if (msg.t === 'adm') { command(p, msg); return true; }
    if (['chat', 'whisper', 'm_send', 'g_notice'].includes(msg.t) && (muted.get(p.uid) || 0) > Date.now()) { sys(p, '지금은 채팅이 막혀 있어요.'); return true; }
    return false;
  }

  // 불러낸 보스는 죽거나 주위에 아무도 없으면 원래 자리로
  function tick() {
    for (const m of summoned) {
      const near = channels.some(c => c.state.mons.includes(m) && [...c.players.values()].some(q => q.joined && Math.hypot(q.x - m.sx, q.y - m.sy) < 600));
      if (!m.dead && near) continue;
      [m.sx, m.sy] = m.home; delete m.home; summoned.delete(m);
      if (!m.dead) { m.x = m.tx = m.sx; m.y = m.ty = m.sy; }
    }
  }

  // ---------- 서버 창에 치는 명령 ----------
  if (process.stdin.isTTY || process.env.ADMIN_STDIN) {
    readline.createInterface({ input: process.stdin }).on('line', line => {
      const [cmd, ...rest] = line.trim().split(/\s+/), arg = rest.join(' ');
      if (cmd === '관리자' || cmd === 'admin') {
        const found = allPlayers().filter(q => q.name === arg);
        if (!found.length) return console.log(`"${arg}" 캐릭터가 접속해 있지 않아요. 게임에 먼저 들어가 주세요.`);
        if (new Set(found.map(q => q.uid)).size > 1) return console.log('같은 이름이 여러 명이에요. 다른 사람이 나간 뒤 다시 해 주세요.');
        const q = found[0];
        if (!data.owners.includes(q.uid)) data.owners.push(q.uid);
        data.subs = data.subs.filter(x => x !== q.uid); data.names[q.uid] = q.name; delete data.bans[q.uid]; save();
        found.forEach(x => { sendRole(x); sys(x, '{crown} 관리자가 됐어요! 메뉴의 "관리"를 눌러 보세요.'); });
        console.log(`${arg} 님이 관리자가 됐어요.`);
      } else if (cmd === '관리자해제') {
        const uid = data.owners.find(u => data.names[u] === arg);
        if (!uid) return console.log('그런 관리자가 없어요.');
        data.owners = data.owners.filter(u => u !== uid); save(); online(uid).forEach(sendRole); console.log('해제했어요.');
      } else if (cmd === '밴해제') {
        const uid = Object.keys(data.bans).find(u => data.bans[u].name === arg);
        if (!uid) return console.log('그런 밴이 없어요.');
        delete data.bans[uid]; save(); console.log('밴을 풀었어요.');
      } else if (cmd) console.log('명령:  관리자 이름  |  관리자해제 이름  |  밴해제 이름');
    });
  }

  return { blocked, join, message, tick };
};
