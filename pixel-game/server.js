// 유랑 온라인 - 게임 서버
// 켜는 법: 이 폴더에서  node server.js   (또는 서버켜기.bat 더블클릭)
// 설치할 것 없음 (Node.js 기본 기능만 사용)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const World = require('./world.js');

const PORT = Number(process.env.PORT) || 3000;
const GUILD_FILE = process.env.GUILD_FILE || path.join(__dirname, 'guilds.json');
// 뒤의 셋(4~6)은 Lv.100 부터 선장을 통해 가는 두 번째 세계
const CHANNEL_NAMES = ['제1서버', '제2서버', '제3서버', '제1-2서버', '제2-2서버', '제3-2서버'];
const MAX_PLAYERS = 20, MAX_PARTY = 6, MAX_GUILD = 30;

const channels = CHANNEL_NAMES.map((name, i) => ({ id: i + 1, name, players: new Map(), state: World.createState() }));
let nextId = 1, nextParty = 1;
const parties = new Map();   // id -> { id, ch, leader, members:Set }

// 외부 저장소에서 기록을 먼저 받아 옴 (store.js)
const store = require('./store.js');
if (store.restore(path.dirname(GUILD_FILE))) store.watch(path.dirname(GUILD_FILE));

// ---------- 길드 (파일에 저장) ----------
let guilds = Object.create(null), guildDirty = false;
try { Object.assign(guilds, JSON.parse(fs.readFileSync(GUILD_FILE, 'utf8'))); } catch {}
setInterval(() => {
  if (!guildDirty) return;
  guildDirty = false;
  fs.writeFile(GUILD_FILE, JSON.stringify(guilds), err => { if (err) console.log('길드 저장 실패:', err.message); });
}, 3000);
const guildLevel = g => Math.min(10, 1 + Math.floor(Math.sqrt(g.xp / 200)));
const allPlayers = () => channels.flatMap(c => [...c.players.values()]).filter(p => p.joined);
const guildOf = uid => Object.keys(guilds).find(n => guilds[n].members[uid]);
// 업그레이드는 편의 기능만 (전투·이동에는 영향 없음)
const UP_COSTS = [100, 250, 500, 900], UP_KEYS = ['bag', 'storage', 'members'];
const upOf = g => Object.fromEntries(UP_KEYS.map(k => [k, (g.up && g.up[k]) || 0]));
const maxMembers = g => MAX_GUILD + upOf(g).members * 5;
const guildPoints = g => g.xp - (g.spent || 0);
const EMBLEMS = 50, JKT_ID = 50;
const validLogo = (id, code) => Number.isInteger(id) && ((id >= 0 && id < EMBLEMS) || (id === JKT_ID && code === 'JKT'));

function sendGuild(name) {
  const g = guilds[name]; if (!g) return;
  const online = new Map(allPlayers().map(p => [p.uid, p]));
  const members = Object.entries(g.members).map(([uid, m]) => ({ uid, name: m.name, lvl: m.lvl, ch: online.has(uid) ? online.get(uid).ch.id : 0 }));
  const requests = Object.entries(g.req || {}).map(([uid, r]) => ({ uid, name: r.name, lvl: r.lvl }));
  for (const uid of Object.keys(g.members)) {
    const p = online.get(uid);
    if (p) send(p, { t: 'guild', g: { name, art: g.art || '', notice: g.notice, level: guildLevel(g), points: guildPoints(g), logo: g.logo || 0, up: upOf(g), costs: UP_COSTS,
      max: maxMembers(g), master: g.master, me: uid, members, requests: g.master === uid ? requests : [] } });
  }
}
const guildList = (uid, q = '') => Object.entries(guilds).filter(([name]) => name.toLowerCase().includes(q.toLowerCase()))
  .map(([name, g]) => ({ name, logo: g.logo || 0, level: guildLevel(g), count: Object.keys(g.members).length, max: maxMembers(g),
    master: (g.members[g.master] || {}).name || '', requested: !!(g.req && g.req[uid]) }))
  .sort((a, b) => b.level - a.level).slice(0, 50);

// ---------- 랭킹 (파일에 저장) ----------
const RANK_FILE = process.env.RANK_FILE || path.join(path.dirname(GUILD_FILE), 'ranks.json');
let ranks = Object.create(null), rankDirty = false;
try { Object.assign(ranks, JSON.parse(fs.readFileSync(RANK_FILE, 'utf8'))); } catch {}
setInterval(() => { if (!rankDirty) return; rankDirty = false; fs.writeFile(RANK_FILE, JSON.stringify(ranks), () => {}); }, 5000);
const rankList = () => Object.values(ranks).sort((a, b) => b.lvl - a.lvl || b.power - a.power).slice(0, 50);

// ---------- 친구 (파일에 저장) ----------
const FRIEND_FILE = process.env.FRIEND_FILE || path.join(path.dirname(GUILD_FILE), 'friends.json');
const MAX_FRIENDS = 30;
let people = Object.create(null), friendDirty = false;
try { Object.assign(people, JSON.parse(fs.readFileSync(FRIEND_FILE, 'utf8'))); } catch {}
setInterval(() => { if (!friendDirty) return; friendDirty = false; fs.writeFile(FRIEND_FILE, JSON.stringify(people), () => {}); }, 3000);
const person = p => people[p.uid] || (people[p.uid] = { name: p.name, lvl: p.lvl, list: [] });
function sendFriends(p) {
  const me = people[p.uid], online = new Map(allPlayers().map(q => [q.uid, q]));
  const list = (me ? me.list : []).filter(uid => people[uid]).map(uid => {
    const q = online.get(uid);
    return { uid, name: q ? q.name : people[uid].name, lvl: q ? q.lvl : people[uid].lvl, ch: q ? q.ch.id : 0, pid: q && q.ch === p.ch ? q.id : 0 };
  });
  send(p, { t: 'friends', list });
}
// 나를 친구로 둔 접속 중인 사람들의 목록을 새로 보냄
function tellFriends(p, text) {
  const me = people[p.uid]; if (!me) return;
  for (const q of allPlayers()) if (q !== p && me.list.includes(q.uid)) { sendFriends(q); if (text) send(q, { t: 'sys', text }); }
}

// ---------- 거래 · 결투 ----------
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 400;
const emptyOffer = () => ({ items: [], gold: 0 });
function cleanItem(it) {
  if (!it || typeof it !== 'object') return null;
  const k = str(it.k, 10);
  if (it.gear) {
    const st = {};
    for (const s of ['atk', 'def', 'hp', 'mp', 'str', 'dex', 'int', 'vit', 'luk']) if (it.st && it.st[s]) st[s] = num(it.st[s], 0, 5000) | 0;
    return { k, gear: 1, slot: str(it.slot, 8), lv: num(it.lv, 1, 200) | 0, rar: num(it.rar, 0, 4) | 0, plus: num(it.plus, 0, 15) | 0, st };
  }
  return { k, id: str(it.id, 12), n: num(it.n, 1, 9999) | 0 };
}
function sendTrade(tr) {
  for (const [p, q] of [[tr.a, tr.b], [tr.b, tr.a]]) send(p, { t: 'tr_state', theirs: q.offer, lockMe: p.lock, lockThem: q.lock, okMe: p.ok });
}
function endTrade(p, silent) {
  const tr = p.trade; if (!tr) return;
  for (const q of [tr.a, tr.b]) { q.trade = null; if (q !== silent) send(q, { t: 'tr_end' }); }
}
function endDuel(loser) {
  const w = loser.duel; if (!w) return;
  loser.duel = null; w.duel = null;
  send(loser, { t: 'duel_end', win: false }); send(w, { t: 'duel_end', win: true });
}
function social(p, msg) {
  const ch = p.ch, other = () => { const q = ch.players.get(msg.id); return q && q !== p && q.joined ? q : null; };
  switch (msg.t) {
    case 'tr_ask': case 'duel_ask': {
      const q = other(), tradeReq = msg.t === 'tr_ask'; if (!q) return;
      if (!near(p, q)) return send(p, { t: 'sys', text: '너무 멀어요. 가까이 가 주세요.' });
      if (tradeReq ? q.trade || p.trade : q.duel || p.duel) return send(p, { t: 'sys', text: '지금은 할 수 없어요.' });
      (tradeReq ? q.trInv : q.duelInv).add(p.id);
      send(q, { t: msg.t, from: p.id, name: p.name });
      return;
    }
    case 'tr_ans': case 'duel_ans': {
      const tradeReq = msg.t === 'tr_ans', set = tradeReq ? p.trInv : p.duelInv;
      if (!set.delete(msg.from)) return;
      const q = ch.players.get(msg.from); if (!q) return;
      if (!msg.ok) return send(q, { t: 'sys', text: `${p.name}님이 거절했어요.` });
      if (tradeReq) {
        if (p.trade || q.trade) return;
        const tr = { a: q, b: p };
        for (const [x, y] of [[p, q], [q, p]]) { x.trade = tr; x.offer = emptyOffer(); x.lock = x.ok = false; send(x, { t: 'tr_open', name: y.name }); }
        sendTrade(tr);
      } else {
        if (p.duel || q.duel) return;
        p.duel = q; q.duel = p;
        send(p, { t: 'duel_start', id: q.id, name: q.name }); send(q, { t: 'duel_start', id: p.id, name: p.name });
      }
      return;
    }
    case 'f_ask': {
      const q = other(); if (!q || q.uid === p.uid) return;
      const mine = people[p.uid], theirs = people[q.uid];
      if (mine && mine.list.includes(q.uid)) return send(p, { t: 'sys', text: `${q.name}님은 이미 친구예요.` });
      if ((mine && mine.list.length >= MAX_FRIENDS) || (theirs && theirs.list.length >= MAX_FRIENDS)) return send(p, { t: 'sys', text: '친구 목록이 꽉 찼어요.' });
      q.frInv.add(p.id); send(q, { t: 'f_ask', from: p.id, name: p.name });
      return;
    }
    case 'f_ans': {
      if (!p.frInv.delete(msg.from)) return;
      const q = ch.players.get(msg.from); if (!q) return;
      if (!msg.ok) return send(q, { t: 'sys', text: `${p.name}님이 거절했어요.` });
      for (const [x, y] of [[p, q], [q, p]]) { const a = person(x); person(y); if (!a.list.includes(y.uid)) a.list.push(y.uid); }
      friendDirty = true;
      for (const [x, y] of [[p, q], [q, p]]) { sendFriends(x); send(x, { t: 'sys', text: `{people} ${y.name}님과 친구가 됐어요!` }); }
      return;
    }
    case 'f_del': {
      const uid = str(msg.uid, 16), mine = people[p.uid];
      if (!mine || !mine.list.includes(uid)) return;
      mine.list = mine.list.filter(x => x !== uid);
      if (people[uid]) people[uid].list = people[uid].list.filter(x => x !== p.uid);
      friendDirty = true; sendFriends(p);
      for (const q of allPlayers()) if (q.uid === uid) sendFriends(q);
      return;
    }
    case 'tr_offer': {
      const tr = p.trade; if (!tr) return;
      p.offer = { items: (Array.isArray(msg.items) ? msg.items : []).slice(0, 8).map(cleanItem).filter(Boolean), gold: num(msg.gold, 0, 1e9) | 0 };
      for (const x of [tr.a, tr.b]) x.lock = x.ok = false;
      return sendTrade(tr);
    }
    case 'tr_lock': if (p.trade) { p.lock = true; sendTrade(p.trade); } return;
    case 'tr_ok': {
      const tr = p.trade; if (!tr || !tr.a.lock || !tr.b.lock) return;
      p.ok = true;
      if (!(tr.a.ok && tr.b.ok)) return sendTrade(tr);
      for (const [x, y] of [[tr.a, tr.b], [tr.b, tr.a]]) { send(x, { t: 'tr_done', gave: x.offer, get: y.offer }); x.trade = null; }
      return;
    }
    case 'tr_cancel': return endTrade(p, p);
    case 'duel_hit': if (p.duel && near(p, p.duel)) send(p.duel, { t: 'duel_hit', dmg: num(msg.dmg, 0, 1e6) | 0 }); return;
    case 'duel_lose': return endDuel(p);
    case 'emote': { const e = str(msg.e, 8); if (/^[a-z]+$/.test(e)) broadcast(ch, { t: 'emote', id: p.id, e }); return; }
    case 'rank':
      ranks[p.uid] = { name: p.name, lvl: num(msg.lvl, 1, 200) | 0, job: str(msg.job, 12), power: num(msg.power, 0, 1e8) | 0, floor: num(msg.floor, 0, 9999) | 0 };
      rankDirty = true; return;
    case 'rank_get': return send(p, { t: 'rank', list: rankList() });
  }
}

// ---------- 귓속말 · 우편 · 경매장 · 던전 (market.js) ----------
const market = require('./market.js')({ World, channels, people, send: (p, o) => send(p, o), allPlayers, str: (v, n) => str(v, n), num: (v, a, b, d) => num(v, a, b, d), cleanItem, dir: path.dirname(GUILD_FILE), guildOf,
  guildReward: (name, pts) => { const g = guilds[name]; if (g) { g.xp += pts; guildDirty = true; sendGuild(name); } } });

// ---------- 캐릭터 이름은 한 사람만 (파일에 저장) ----------
const NAME_FILE = path.join(path.dirname(GUILD_FILE), 'names.json');
let names = Object.create(null);
try { Object.assign(names, JSON.parse(fs.readFileSync(NAME_FILE, 'utf8'))); } catch {}
const saveNames = () => fs.writeFile(NAME_FILE, JSON.stringify(names), err => { if (err) console.log('이름 저장 실패:', err.message); });
// 띄어쓰기와 대소문자만 다른 이름도 같은 이름으로 봄
const nameKey = n => n.normalize('NFC').replace(/\s+/g, '').toLowerCase();
const uidOf = token => crypto.createHash('sha256').update(token).digest('hex').slice(0, 16);

// ---------- 관리자 (admin.js) ----------
const admin = require('./admin.js')({ World, channels, allPlayers, send: (p, o) => send(p, o), str: (v, n) => str(v, n), num: (v, a, b, d) => num(v, a, b, d), leave: p => leave(p), dir: path.dirname(GUILD_FILE),
  records: {
    rankReset: () => { for (const k in ranks) delete ranks[k]; rankDirty = true; },
    guildXp: (name, v) => { const g = Object.prototype.hasOwnProperty.call(guilds, name) && guilds[name]; if (!g) return false; g.xp += v; guildDirty = true; sendGuild(name); return true; },
    guildDelete: name => {
      const g = Object.prototype.hasOwnProperty.call(guilds, name) && guilds[name]; if (!g) return false;
      const members = Object.keys(g.members); delete guilds[name]; guildDirty = true;
      for (const q of allPlayers()) if (members.includes(q.uid)) { send(q, { t: 'guild', g: null }); send(q, { t: 'sys', text: '관리자가 길드를 해산시켰어요.' }); }
      return true;
    },
  } });

// ---------- 웹페이지 보내기 (정해진 파일만) ----------
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/world.js': 'world.js', '/data.js': 'data.js', '/art.js': 'art.js', '/game.js': 'game.js', '/ui.js': 'ui.js', '/sound.js': 'sound.js', '/attack.js': 'attack.js', '/icons.js': 'icons.js', '/quest.js': 'quest.js', '/plaza.js': 'plaza.js', '/features.js': 'features.js', '/voyage.js': 'voyage.js', '/events.js': 'events.js', '/online.js': 'online.js', '/extras.js': 'extras.js', '/music.js': 'music.js', '/manage.js': 'manage.js', '/guild.js': 'guild.js', '/ride.js': 'ride.js', '/motion.js': 'motion.js', '/awaken.js': 'awaken.js', '/hidden.js': 'hidden.js' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const countJoined = ch => { let n = 0; for (const p of ch.players.values()) if (p.joined) n++; return n; };

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/channels' || url === '/release') res.setHeader('Access-Control-Allow-Origin', '*');
  if (url === '/release' && req.method === 'POST') {   // 캐릭터를 지우면 그 이름을 풀어 줌
    let body = '';
    req.on('data', d => { body += d; if (body.length > 500) req.destroy(); });
    req.on('end', () => {
      try {
        const m = JSON.parse(body), key = nameKey(str(m.name, 10));
        if (names[key] && names[key] === uidOf(str(m.token, 64))) { delete names[key]; saveNames(); }
      } catch {}
      res.writeHead(204); res.end();
    });
    return;
  }
  if (url === '/channels') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(channels.map(c => ({ id: c.id, name: c.name, count: countJoined(c), max: MAX_PLAYERS }))));
    return;
  }
  const file = Object.prototype.hasOwnProperty.call(FILES, url) && FILES[url];
  if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('없는 페이지예요'); return; }
  fs.readFile(path.join(__dirname, file), (err, data) => {
    if (err) { res.writeHead(500); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

// ---------- 웹소켓 (실시간 연결) ----------
server.on('upgrade', (req, socket) => {
  socket.on('error', () => {});
  const u = new URL(req.url, 'http://localhost');
  const ch = channels.find(c => c.id === Number(u.searchParams.get('ch')));
  const key = req.headers['sec-websocket-key'];
  if (u.pathname !== '/ws' || !ch || !key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  if (countJoined(ch) >= MAX_PLAYERS) { writeFrame(socket, JSON.stringify({ t: 'full' })); socket.end(); return; }

  const p = { id: nextId++, socket, ch, joined: false, buf: Buffer.alloc(0), last: Date.now(), name: '모험가', uid: '', party: null, invites: new Set(), trInv: new Set(), duelInv: new Set(), frInv: new Set(), trade: null, duel: null, mount: '',
              job: 'novice', adv: 0, x: World.SPAWN.x, y: World.SPAWN.y, dir: 0, mv: 0, lvl: 1, hp: 1, maxhp: 1, dead: false, title: '', healAt: 0 };
  p.ip = (process.env.RENDER && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || socket.remoteAddress;
  ch.players.set(p.id, p);
  socket.on('data', d => { p.buf = Buffer.concat([p.buf, d]); p.last = Date.now(); readFrames(p); });
  socket.on('close', () => leave(p));
  socket.on('error', () => leave(p));
});

function readFrames(p) {
  for (;;) {
    const b = p.buf;
    if (b.length < 2) return;
    const op = b[0] & 0x0f, masked = b[1] & 0x80;
    let len = b[1] & 0x7f, off = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { p.socket.destroy(); return; }
    const ml = masked ? 4 : 0;
    if (b.length < off + ml + len) return;
    const payload = Buffer.from(b.subarray(off + ml, off + ml + len));
    if (masked) for (let i = 0; i < payload.length; i++) payload[i] ^= b[off + (i & 3)];
    p.buf = b.subarray(off + ml + len);
    if (op === 8) { p.socket.end(); return; }
    if (op === 9) { writeFrame(p.socket, payload, 0xA); continue; }
    if (op === 1) {
      try { const msg = JSON.parse(payload.toString('utf8')); if (msg && typeof msg === 'object') onMessage(p, msg); }
      catch (e) { console.log('이상한 메시지:', e.message); }
    }
  }
}

function writeFrame(socket, data, op = 1) {
  if (socket.destroyed || socket.writableEnded) return;
  const payload = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const len = payload.length;
  let head;
  if (len < 126) head = Buffer.from([0x80 | op, len]);
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
  socket.write(Buffer.concat([head, payload]));
}
const send = (p, obj) => writeFrame(p.socket, JSON.stringify(obj));
function broadcast(ch, obj, exceptId) {
  const s = JSON.stringify(obj);
  for (const q of ch.players.values()) if (q.joined && q.id !== exceptId) writeFrame(q.socket, s);
}

// ---------- 파티 ----------
function sendParty(party) {
  const msg = { t: 'party', leader: party.leader, members: [...party.members] };
  for (const id of party.members) { const q = party.ch.players.get(id); if (q) send(q, msg); }
}
function leaveParty(p) {
  const party = p.party; if (!party) return;
  p.party = null; party.members.delete(p.id);
  send(p, { t: 'party', leader: 0, members: [] });
  if (party.members.size < 2) {
    for (const id of party.members) { const q = party.ch.players.get(id); if (q) { q.party = null; send(q, { t: 'party', leader: 0, members: [] }); send(q, { t: 'sys', text: '파티가 해산됐어요.' }); } }
    parties.delete(party.id);
  } else { if (party.leader === p.id) party.leader = [...party.members][0]; sendParty(party); }
}

function leave(p) {
  if (!p.ch.players.has(p.id)) return;
  leaveParty(p);
  endTrade(p, p); endDuel(p);
  p.ch.players.delete(p.id);
  if (p.joined) {
    broadcast(p.ch, { t: 'sys', text: `${p.name}님이 나갔어요.` }); console.log(`[${p.ch.name}] - ${p.name}`);
    const g = guildOf(p.uid); if (g) sendGuild(g);
    if (people[p.uid]) { people[p.uid].lvl = p.lvl; friendDirty = true; p.joined = false; tellFriends(p); }
  }
  if (!p.socket.destroyed) p.socket.destroy();
}

const num = (v, a, b, d = a) => (typeof v === 'number' && isFinite(v)) ? Math.min(b, Math.max(a, v)) : d;
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const color = v => /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#ffffff';

// ---------- 받은 메시지 처리 ----------
function onMessage(p, msg) {
  const ch = p.ch;
  if (msg.t === 'join' && !p.joined) {
    p.name = str(msg.name, 10) || '모험가';
    // 비밀 토큰은 그대로 저장하지 않고 해시만 저장
    p.uid = crypto.createHash('sha256').update(str(msg.token, 64) || String(Math.random())).digest('hex').slice(0, 16);
    p.lvl = num(msg.lvl, 1, 200) | 0;
    if (ch.id > 3 && p.lvl < 100) { send(p, { t: 'locked' }); p.socket.end(); return; }
    if (admin.blocked(p)) { send(p, { t: 'banned' }); p.socket.end(); return; }
    const key = nameKey(p.name);
    if (names[key] && names[key] !== p.uid) { send(p, { t: 'taken' }); p.socket.end(); return; }
    if (!names[key]) { names[key] = p.uid; saveNames(); }
    // 같은 캐릭터로 두 곳에서 접속하면 먼저 있던 쪽을 끊음
    for (const q of allPlayers()) if (q.uid === p.uid) { send(q, { t: 'kicked', text: '다른 창에서 접속해서 끊겼어요.' }); leave(q); }
    p.joined = true;
    send(p, { t: 'welcome', id: p.id, ch: ch.id, name: ch.name, count: countJoined(ch) });
    broadcast(ch, { t: 'sys', text: `${p.name}님이 ${ch.name}에 들어왔어요!` }, p.id);
    console.log(`[${ch.name}] + ${p.name}`);
    const g = guildOf(p.uid);
    if (g) { guilds[g].members[p.uid] = { name: p.name, lvl: p.lvl }; guildDirty = true; sendGuild(g); }
    else send(p, { t: 'guild', g: null });
    if (people[p.uid]) { Object.assign(people[p.uid], { name: p.name, lvl: p.lvl }); friendDirty = true; tellFriends(p, `{people} 친구 ${p.name}님이 접속했어요!`); }
    sendFriends(p);
    market.join(p);
    admin.join(p);
    return;
  }
  if (!p.joined) return;
  if (admin.message(p, msg)) return;

  social(p, msg);
  market.message(p, msg);
  switch (msg.t) {
    case 'pos':
      p.x = num(msg.x, 0, World.W * World.TILE, p.x); p.y = num(msg.y, 0, World.H * World.TILE, p.y);
      p.dir = num(msg.dir, 0, 3) | 0; p.mv = msg.mv ? 1 : 0;
      p.lvl = num(msg.lvl, 1, 200) | 0; p.hp = num(msg.hp, 0, 1e7) | 0; p.maxhp = num(msg.maxhp, 1, 1e7) | 0;
      p.job = str(msg.job, 10); p.adv = num(msg.adv, 0, 10) | 0; p.dead = !!msg.dead; p.title = str(msg.title, 14); p.mount = str(msg.mount, 8); p.look = str(msg.look, 24); p.ride = num(msg.ride, 0, 1e9, 0) | 0;
      break;
    case 'hit': {
      const m = ch.state.mons[msg.mid | 0];
      if (!m || m.dead || World.inTown(p.x, p.y)) return;
      const dmg = num(msg.dmg, 0, 1e6) | 0;
      m.hp -= dmg; m.aggro = p.id; m.hitters.add(p.id);
      broadcast(ch, { t: 'dmg', mid: m.id }, p.id);
      if (m.hp <= 0) killed(ch, m, p);
      break;
    }
    case 'shot':
      if (!['proj', 'basic', 'swing', 'ring', 'bolt', 'nova', 'sk'].includes(msg.k)) return;
      broadcast(ch, { t: 'shot', id: p.id, k: msg.k, kind: str(msg.kind, 8), job: str(msg.job, 10), x: num(msg.x, 0, 13000), y: num(msg.y, 0, 3000),
                      vx: num(msg.vx, -1, 1, 0), vy: num(msg.vy, -1, 1, 0), r: num(msg.r, 0, 220), col: color(msg.col) }, p.id);
      break;
    case 'heal': {
      if (!p.party || Date.now() - p.healAt < 5000) return;
      p.healAt = Date.now();
      for (const id of p.party.members) {
        const q = ch.players.get(id);
        if (q && q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 250) send(q, { t: 'heal', pct: num(msg.pct, 0, .6) });
      }
      break;
    }
    case 'chat': {
      const text = str(msg.text, 80); if (!text) return;
      const out = { t: 'chat', id: p.id, name: p.name, text };
      if (msg.scope === 'p') {
        if (!p.party) return send(p, { t: 'sys', text: '파티가 없어요.' });
        out.scope = 'p';
        for (const id of p.party.members) { const q = ch.players.get(id); if (q) send(q, out); }
      } else if (msg.scope === 'g') {
        const g = guildOf(p.uid); if (!g) return send(p, { t: 'sys', text: '길드가 없어요.' });
        out.scope = 'g';
        for (const q of allPlayers()) if (guilds[g].members[q.uid]) send(q, q.ch === ch ? out : { ...out, id: -1, name: `${p.name}(${ch.name})` });
      } else broadcast(ch, out);
      break;
    }
    case 'p_inv': {
      const q = ch.players.get(msg.id);
      if (!q || q === p || !q.joined) return;
      if (q.party) return send(p, { t: 'sys', text: `${q.name}님은 이미 파티가 있어요.` });
      if (p.party && p.party.leader !== p.id) return send(p, { t: 'sys', text: '파티장만 초대할 수 있어요.' });
      q.invites.add(p.id);
      send(q, { t: 'p_ask', from: p.id, name: p.name });
      break;
    }
    case 'p_ans': {
      if (!p.invites.delete(msg.from)) return;
      const q = ch.players.get(msg.from); if (!q) return;
      if (!msg.ok) return send(q, { t: 'sys', text: `${p.name}님이 초대를 거절했어요.` });
      if (p.party) return;
      if (!q.party) { q.party = { id: nextParty++, ch, leader: q.id, members: new Set([q.id]) }; parties.set(q.party.id, q.party); }
      if (q.party.members.size >= MAX_PARTY) return send(p, { t: 'sys', text: '파티가 꽉 찼어요.' });
      p.party = q.party; p.party.members.add(p.id);
      sendParty(p.party);
      for (const id of p.party.members) { const m = ch.players.get(id); if (m) send(m, { t: 'sys', text: `{people} ${p.name}님이 파티에 들어왔어요!` }); }
      break;
    }
    case 'p_leave': leaveParty(p); break;
    case 'p_kick': {
      const q = ch.players.get(msg.id);
      if (q && p.party && p.party.leader === p.id && q.party === p.party && q !== p) { leaveParty(q); send(q, { t: 'sys', text: '파티에서 나가게 됐어요.' }); }
      break;
    }
    case 'g_list': send(p, { t: 'glist', list: guildList(p.uid, str(msg.q, 10)) }); break;
    case 'g_create': {
      const name = str(msg.name, 10);
      if (!name || guildOf(p.uid)) return;
      if (name in guilds || name === '__proto__') return send(p, { t: 'sys', text: '이미 있는 길드 이름이에요.' });
      for (const g of Object.values(guilds)) if (g.req) delete g.req[p.uid];
      guilds[name] = { master: p.uid, notice: '', xp: 0, spent: 0, up: {}, req: {}, logo: validLogo(msg.logo, msg.code) ? msg.logo : 0, members: { [p.uid]: { name: p.name, lvl: p.lvl } } };
      guildDirty = true; send(p, { t: 'g_created', name }); sendGuild(name);
      break;
    }
    case 'g_join': case 'g_cancel': {   // 가입은 바로 안 되고 신청이 쌓임
      const name = str(msg.name, 10), g = Object.prototype.hasOwnProperty.call(guilds, name) && guilds[name];
      if (!g || guildOf(p.uid)) return;
      g.req = g.req || {};
      if (msg.t === 'g_cancel') delete g.req[p.uid];
      else {
        if (Object.keys(g.members).length >= maxMembers(g)) return send(p, { t: 'sys', text: '길드가 꽉 찼어요.' });
        if (!g.req[p.uid] && Object.keys(g.req).length >= 100) return send(p, { t: 'sys', text: '그 길드는 신청이 너무 많이 쌓였어요.' });
        g.req[p.uid] = { name: p.name, lvl: p.lvl };
        send(p, { t: 'sys', text: `${name} 길드에 가입을 신청했어요. 길드장이 수락하면 들어가요.` });
        for (const q of allPlayers()) if (q.uid === g.master) send(q, { t: 'sys', text: `{castle} ${p.name}님이 길드 가입을 신청했어요.` });
      }
      guildDirty = true; sendGuild(name);
      send(p, { t: 'glist', list: guildList(p.uid, str(msg.q, 10)) });
      break;
    }
    case 'g_accept': case 'g_reject': {
      const name = guildOf(p.uid), g = name && guilds[name], uid = str(msg.uid, 16);
      if (!g || g.master !== p.uid || !g.req || !Object.prototype.hasOwnProperty.call(g.req, uid)) return;
      const r = g.req[uid];
      if (msg.t === 'g_accept') {
        if (guildOf(uid)) send(p, { t: 'sys', text: '이미 다른 길드에 들어갔어요.' });
        else if (Object.keys(g.members).length >= maxMembers(g)) return send(p, { t: 'sys', text: '길드가 꽉 찼어요.' });
        else {
          g.members[uid] = { name: r.name, lvl: r.lvl };
          for (const other of Object.values(guilds)) if (other !== g && other.req) delete other.req[uid];
          for (const q of allPlayers()) if (q.uid === uid) send(q, { t: 'sys', text: `{castle} ${name} 길드에 가입됐어요!` });
        }
      }
      delete g.req[uid]; guildDirty = true; sendGuild(name);
      break;
    }
    case 'g_logo': {
      const name = guildOf(p.uid), g = name && guilds[name];
      const art = msg.logo === 'art' && g && g.art;   // 전에 그려 둔 그림은 다시 무료
      if (!g || g.master !== p.uid || !(art || validLogo(msg.logo, msg.code) || (msg.logo === JKT_ID && g.logo === JKT_ID))) return;
      g.logo = art || msg.logo; guildDirty = true; sendGuild(name);
      break;
    }
    case 'g_art': {
      const name = guildOf(p.uid), g = name && guilds[name], art = String(msg.art || '');
      if (!g || g.master !== p.uid || !/^[0-9a-f]{256}$/.test(art) || /^0+$/.test(art)) return;
      const first = !g.art;   // 값은 길드에서 처음 한 번만
      g.art = g.logo = art; guildDirty = true; send(p, { t: 'g_art_ok', charge: first }); sendGuild(name);
      break;
    }
    case 'g_up': {
      const name = guildOf(p.uid), g = name && guilds[name];
      if (!g || g.master !== p.uid || !UP_KEYS.includes(msg.key)) return;
      const n = upOf(g)[msg.key], cost = UP_COSTS[n];
      if (!cost || guildPoints(g) < cost) return send(p, { t: 'sys', text: '길드 포인트가 부족해요.' });
      g.spent = (g.spent || 0) + cost; g.up = { ...upOf(g), [msg.key]: n + 1 }; guildDirty = true; sendGuild(name);
      break;
    }
    case 'g_leave': case 'g_kick': {
      const name = guildOf(p.uid); if (!name) return;
      const g = guilds[name], uid = msg.t === 'g_leave' ? p.uid : str(msg.uid, 16);
      if (msg.t === 'g_kick' && (g.master !== p.uid || uid === p.uid)) return;
      if (!Object.prototype.hasOwnProperty.call(g.members, uid)) return;
      delete g.members[uid];
      for (const q of allPlayers()) if (q.uid === uid) send(q, { t: 'guild', g: null });
      const rest = Object.keys(g.members);
      if (!rest.length) delete guilds[name];
      else { if (g.master === uid) g.master = rest[0]; sendGuild(name); }
      guildDirty = true;
      send(p, { t: 'glist', list: guildList(p.uid) });
      break;
    }
    case 'g_notice': {
      const name = guildOf(p.uid);
      if (name && guilds[name].master === p.uid) { guilds[name].notice = str(msg.text, 60); guildDirty = true; sendGuild(name); }
      break;
    }
  }
}

// 몬스터를 잡았을 때: 때린 사람 + 가까이 있는 파티원이 보상을 받음
function killed(ch, m, by) {
  const d = World.MONSTERS[m.type], x = Math.round(m.x), y = Math.round(m.y), elite = m.elite;
  const got = new Set();
  for (const id of m.hitters) {
    const q = ch.players.get(id); if (!q) continue;
    got.add(q);
    if (q.party) for (const mid of q.party.members) { const r = ch.players.get(mid); if (r && Math.hypot(r.x - x, r.y - y) < 450) got.add(r); }
  }
  World.killMonster(m);
  m.hitters = new Set();
  const changedGuilds = new Set();
  for (const q of got) {
    const nearParty = q.party ? [...got].filter(r => r.party === q.party).length : 1;
    send(q, { t: 'kill', mid: m.id, type: m.type, x, y, elite, share: 1 + .1 * (nearParty - 1) });
    const g = guildOf(q.uid);
    if (g) {
      const before = guildLevel(guilds[g]);
      guilds[g].xp += d.boss ? 50 : elite ? 5 : 1; guildDirty = true;
      if (guildLevel(guilds[g]) !== before || d.boss || elite || guilds[g].xp % 10 === 0) changedGuilds.add(g);
    }
  }
  changedGuilds.forEach(sendGuild);
  if (d.boss) broadcast(ch, { t: 'sys', text: `{crown} ${by.name}님 일행이 ${d.name}을(를) 쓰러뜨렸어요!` });
}

// ---------- 1초에 10번 세상 움직이기 ----------
setInterval(() => {
  market.tick(0.1);
  admin.tick();
  const now = Date.now();
  for (const ch of channels) {
    for (const p of ch.players.values()) if (now - p.last > 45000) leave(p);
    const list = [...ch.players.values()].filter(p => p.joined);
    if (!list.length) continue;
    World.updateMonsters(ch.state, list, 0.1, (pid, dmg, mid) => { const q = ch.players.get(pid); if (q) send(q, { t: 'hurt', n: dmg, mid }); });
    const players = list.map(q => { const g = guildOf(q.uid); return [q.id, q.name, q.job, q.adv, Math.round(q.x), Math.round(q.y), q.dir, q.mv, q.lvl, q.hp, q.maxhp, q.dead ? 1 : 0, q.title, g || '', q.mount, q.look || '', q.ride || 0]; });
    // 몬스터는 각 사람 근처에 있는 것만 보냄
    for (const p of list) {
      const mons = [];
      for (const m of ch.state.mons)
        if (Math.abs(m.x - p.x) < 520 && Math.abs(m.y - p.y) < 420) mons.push([m.id, Math.round(m.x), Math.round(m.y), Math.ceil(m.hp), m.dead ? 1 : 0, m.face, m.mv, m.elite ? 1 : 0, m.maxhp]);
      send(p, { t: 's', p: players, m: mons });
    }
  }
}, 100);

server.listen(PORT, '0.0.0.0', () => {
  console.log('==========================================');
  console.log(' 유랑 온라인 서버가 켜졌어요!');
  console.log(` 내 컴퓨터에서:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(` 같은 와이파이 친구:  http://${a.address}:${PORT}`);
  console.log(' 끄려면 이 창에서 Ctrl + C');
  console.log(' 관리자 정하기: 게임에 들어간 뒤 여기에  관리자 캐릭터이름');
  console.log('==========================================');
});
