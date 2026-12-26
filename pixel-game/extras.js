// 도움말, 날씨, 의상과 염색, 내 집, 캐릭터 백업, 지도에 친구 표시
'use strict';

// =====================================================================
// 지도에 친구와 파티원 표시
// =====================================================================
function drawMarkers(dot, full) {
  const friends = new Set((NET.friends || []).map(f => f.pid).filter(Boolean));
  for (const o of NET.others.values()) {
    const party = NET.party && NET.party.members.includes(o.id);
    if (!party && !friends.has(o.id)) continue;
    dot(o.x, o.y, OUT, full ? 13 : 9);
    dot(o.x, o.y, friends.has(o.id) ? '#ff7ac8' : '#7fe088', full ? 9 : 6);
  }
}

// =====================================================================
// 날씨 (3분마다 바뀌고, 지역마다 다름)
// =====================================================================
function weatherNow() {
  const reg = World.regionAt(me.x, me.y); if (!reg) return '';
  const slot = Math.floor(Date.now() / 180000), k = ((slot * 7919 + reg.id.length * 131 + reg.id.charCodeAt(0) * 37) % 100 + 100) % 100;
  if (reg.id === 'blossom') return 'petal';
  if (reg.id === 'haven') return '';
  if (reg.id === 'swamp' || reg.id === 'chaos') return k < 40 ? 'fog' : '';
  if (reg.id === 'rust') return k < 30 ? 'ash' : '';
  if (reg.id === 'snow') return k < 70 ? 'snow' : '';
  if (reg.id === 'desert') return k < 30 ? 'sand' : '';
  if (reg.id === 'lava') return k < 50 ? 'ash' : '';
  if (reg.id === 'cloud' || reg.id === 'abyss') return k < 30 ? 'fog' : '';
  return k < 20 ? 'rain' : k < 30 ? 'fog' : '';
}
function drawWeather() {
  if (tower || raid) return;
  const w = weatherNow(); if (!w) return;
  const W_ = VW + 60, H_ = VH + 40, mod = (v, m) => ((v % m) + m) % m;
  const each = (n, vx, vy, fn) => { for (let i = 0; i < n; i++) fn(camX - 30 + mod(i * 97.3 + now * vx - camX, W_), camY - 20 + mod(i * 53.7 + now * vy * (1 + (i % 4) * .15) - camY, H_), i); };
  if (w === 'rain') { ctx.fillStyle = 'rgba(30,40,80,.18)'; ctx.fillRect(camX - 2, camY - 2, VW + 4, VH + 4); ctx.fillStyle = 'rgba(180,215,255,.7)'; each(110, -40, 260, (x, y) => { ctx.fillRect(x, y, 1, 3); ctx.fillRect(x - 1, y + 3, 1, 3); }); }
  else if (w === 'snow') { ctx.fillStyle = '#ffffff'; each(90, 8, 24, (x, y, i) => ctx.fillRect(x + Math.sin(now + i) * 6, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2)); }
  else if (w === 'petal') each(60, -22, 20, (x, y, i) => { ctx.fillStyle = i % 3 ? '#ffc0da' : '#ff8ab8'; ctx.fillRect(x + Math.sin(now * 2 + i) * 5, y, 2, 1); ctx.fillRect(x + Math.sin(now * 2 + i) * 5 + 1, y + 1, 1, 1); });
  else if (w === 'sand') { ctx.fillStyle = 'rgba(210,160,80,.16)'; ctx.fillRect(camX - 2, camY - 2, VW + 4, VH + 4); ctx.fillStyle = 'rgba(240,205,130,.7)'; each(80, 190, 14, (x, y) => ctx.fillRect(x, y, 5, 1)); }
  else if (w === 'ash') { ctx.fillStyle = '#b0a0a0'; each(50, -10, 18, (x, y) => ctx.fillRect(x, y, 2, 1)); ctx.fillStyle = '#ff9a3a'; each(18, 6, -22, (x, y) => ctx.fillRect(x, y, 1, 1)); }
  else for (let i = 0; i < 9; i++) { const x = camX - 80 + mod(i * 131 + now * 9 - camX, VW + 160), y = camY + mod(i * 71 - camY, VH); ctx.fillStyle = 'rgba(220,230,245,.11)'; ctx.fillRect(x, y, 90, 22); ctx.fillRect(x + 16, y - 9, 52, 40); }
}

// =====================================================================
// 의상과 염색
// =====================================================================
const DYES = { red: ['빨강', '#e8414f', 1000], blue: ['파랑', '#3a7ad8', 1000], green: ['초록', '#4aa84a', 1000], purple: ['보라', '#8a4ac8', 1500], pink: ['분홍', '#ff8ac8', 1500], black: ['검정', '#3a3448', 3000], white: ['하양', '#f4f4ff', 3000], gold: ['황금', '#ffc830', 20000] };
const HATS = { ribbon: ['리본', 800], straw: ['밀짚모자', 1500], santa: ['산타 모자', 2000], wizard: ['마법사 모자', 3000], crown: ['왕관', 30000] };
// 염색 | 모자 | 무기 등급 | 무기 강화 | 세트 6부위
const lookKey = l => { if (!l) return ''; const w = me && me.equip.weapon; return `${l.dye || ''}|${l.hat || ''}|${w ? w.rar : 0}|${w ? w.plus : 0}|${me && setOf(me.equip).count >= 6 ? 1 : 0}`; };
const parseLook = s => { const [dye, hat, wr, wp, set] = String(s || '').split('|'); return { dye: DYES[dye] ? dye : '', hat: HATS[hat] ? hat : '', wr: clamp(wr | 0, 0, 4), wp: clamp(wp | 0, 0, 20), set: set === '1' }; };
// (x, y) 는 발 위치
function drawHat(hat, x, y, g = ctx) {
  const X = Math.round(x), Y = Math.round(y) - 16;
  const R = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(X + dx, Y + dy, w, h); };
  if (hat === 'ribbon') { R(1, 0, 6, 4, OUT); R(2, 1, 2, 2, '#ff5a9a'); R(5, 1, 1, 2, '#ff5a9a'); R(4, 1, 1, 2, '#ffd0e0'); }
  else if (hat === 'straw') { R(-7, 2, 14, 3, OUT); R(-6, 3, 12, 1, '#e8c060'); R(-4, -2, 8, 5, OUT); R(-3, -1, 6, 3, '#f0d070'); R(-3, 1, 6, 1, '#c8483a'); }
  else if (hat === 'santa') { R(-5, 0, 10, 4, OUT); R(-4, 1, 8, 2, '#ffffff'); R(-3, -4, 7, 4, '#d8303a'); R(2, -5, 4, 3, '#d8303a'); R(5, -3, 3, 3, '#ffffff'); }
  else if (hat === 'wizard') { R(-7, 2, 14, 3, OUT); R(-6, 3, 12, 1, '#5a3a9a'); R(-4, -2, 8, 5, '#6a4ab8'); R(-2, -5, 5, 3, '#6a4ab8'); R(0, -8, 3, 3, '#6a4ab8'); R(-1, -1, 2, 2, '#ffe04a'); }
  else if (hat === 'crown') { R(-5, -1, 10, 5, OUT); R(-4, 1, 8, 2, '#ffd84a'); R(-4, -2, 2, 3, '#ffd84a'); R(-1, -3, 2, 4, '#ffd84a'); R(2, -2, 2, 3, '#ffd84a'); R(-1, 1, 2, 1, '#e8414f'); }
}

// =====================================================================
// 내 집
// =====================================================================
const FURNITURE = { bed: ['침대', 500], table: ['탁자', 300], chair: ['의자', 150], plant: ['화분', 200], rug: ['양탄자', 400], shelf: ['책장', 700], fire: ['벽난로', 1500], tree: ['장식 나무', 2000], tank: ['어항', 2500], cup: ['트로피', 3000] };
const HOUSE_W = 12, HOUSE_H = 8;
let holding = '';
function drawFurniture(g, id, x, y) {
  const R = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(x + dx * 2, y + dy * 2, w * 2, h * 2); };
  if (id === 'bed') { R(1, 1, 14, 14, OUT); R(2, 2, 12, 12, '#8a5a30'); R(3, 3, 10, 4, '#ffffff'); R(3, 7, 10, 6, '#e8414f'); }
  else if (id === 'table') { R(1, 4, 14, 7, OUT); R(2, 5, 12, 4, '#c8904a'); R(3, 11, 2, 4, '#6a4424'); R(11, 11, 2, 4, '#6a4424'); R(6, 2, 4, 3, '#6ad8ff'); }
  else if (id === 'chair') { R(4, 2, 8, 9, OUT); R(5, 3, 6, 4, '#b47a44'); R(5, 8, 6, 2, '#c8904a'); R(5, 11, 1, 4, '#6a4424'); R(10, 11, 1, 4, '#6a4424'); }
  else if (id === 'plant') { R(3, 2, 10, 8, '#3a9a4a'); R(5, 0, 6, 4, '#5fd068'); R(2, 4, 3, 3, '#5fd068'); R(5, 10, 6, 5, OUT); R(6, 10, 4, 4, '#c86a3a'); }
  else if (id === 'rug') { R(0, 2, 16, 12, '#8a2a4a'); R(1, 3, 14, 10, '#c8485a'); R(4, 5, 8, 6, '#ffd84a'); R(6, 6, 4, 4, '#8a2a4a'); }
  else if (id === 'shelf') { R(2, 0, 12, 16, OUT); R(3, 1, 10, 14, '#8a5a30'); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) R(4 + j * 2, 2 + i * 5, 2, 3, ['#e8414f', '#4aa8ff', '#5fd068', '#ffd84a'][(i + j) % 4]); }
  else if (id === 'fire') { R(1, 1, 14, 15, OUT); R(2, 2, 12, 13, '#8a8a98'); R(4, 6, 8, 9, OUT); const f = Math.floor(now * 6) % 2; R(5, 10 - f, 6, 5 + f, '#ff6a2a'); R(7, 12 - f, 2, 3 + f, '#ffe04a'); }
  else if (id === 'tree') { R(6, 13, 4, 3, '#6a4424'); R(2, 9, 12, 4, '#2a7a3a'); R(4, 5, 8, 4, '#3a9a4a'); R(6, 2, 4, 3, '#3a9a4a'); R(7, 0, 2, 2, '#ffe04a'); R(5, 7, 2, 2, '#e8414f'); R(10, 10, 2, 2, '#4aa8ff'); }
  else if (id === 'tank') { R(1, 3, 14, 11, OUT); R(2, 4, 12, 9, '#6ac8e8'); R(4, 7, 3, 2, '#ff8a3a'); R(9, 10, 3, 2, '#ffd84a'); R(2, 12, 12, 1, '#c8a060'); }
  else if (id === 'cup') { R(4, 2, 8, 6, '#ffd84a'); R(2, 3, 2, 3, '#ffd84a'); R(12, 3, 2, 3, '#ffd84a'); R(7, 8, 2, 4, '#d8a020'); R(4, 12, 8, 3, OUT); R(5, 12, 6, 2, '#8a5a30'); R(6, 3, 2, 3, '#fff6c0'); }
}
function houseView() {
  const c = canvas(HOUSE_W * 32, HOUSE_H * 32 + 24), g = c.getContext('2d'), h = me.house;
  c.className = 'house';
  g.fillStyle = '#e8d4b0'; g.fillRect(0, 0, c.width, 24); g.fillStyle = OUT; g.fillRect(0, 22, c.width, 2);
  for (let x = 40; x < c.width; x += 120) { g.fillStyle = OUT; g.fillRect(x, 3, 26, 17); g.fillStyle = '#8ad4ff'; g.fillRect(x + 2, 5, 22, 13); }
  for (let y = 0; y < HOUSE_H; y++) for (let x = 0; x < HOUSE_W; x++) { g.fillStyle = (x + y) % 2 ? '#a06a3c' : '#96602e'; g.fillRect(x * 32, 24 + y * 32, 32, 32); }
  for (const f of h.placed.slice().sort((a, b) => (a.id !== 'rug') - (b.id !== 'rug') || a.y - b.y)) drawFurniture(g, f.id, f.x * 32, 24 + f.y * 32);
  c.onclick = e => {
    const r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * HOUSE_W), y = Math.floor(((e.clientY - r.top) / r.height * c.height - 24) / 32);
    if (x < 0 || y < 0 || x >= HOUSE_W || y >= HOUSE_H) return;
    const i = h.placed.findIndex(f => f.x === x && f.y === y);
    if (i >= 0) h.placed.splice(i, 1);
    else if (holding && h.placed.filter(f => f.id === holding).length < (h.owned[holding] || 0)) h.placed.push({ id: holding, x, y });
    else return sys('아래에서 남은 가구를 먼저 골라 줘.');
    SFX.play('click'); changed();
  };
  return c;
}
function restAtHome() {
  if (!World.inTown(me.x, me.y)) return sys('집에서 쉬는 건 마을이나 항구에서만 할 수 있어요.');
  if (Date.now() - (me.house.rest || 0) < 300000) return sys('방금 쉬었어요. 5분 뒤에 다시 쉴 수 있어요.');
  const kinds = new Set(me.house.placed.map(f => f.id)).size, pow = 1.03 + Math.min(10, kinds) * .007;
  me.house.rest = Date.now(); const st = stats(); me.hp = st.maxhp; me.mp = st.maxmp;
  me.foodPow = Math.max(me.foodT > 0 ? me.foodPow : 1, pow); me.foodT = 600;
  SFX.play('heal'); sys(`{heart} 푹 쉬었어요! 10분 동안 공격과 방어 +${Math.round((pow - 1) * 100)}%`); changed();
}

// =====================================================================
// 캐릭터 백업: 긴 글자(백업 코드)로 바꿔서 보관하고 불러오기
// =====================================================================
function backupCode() {
  saveGame();
  const data = { save: loadSave(me.name), token: localStorage.getItem('pxrpg2token:' + me.name) || '' };
  return 'PX1.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data))));
}
function readBackup(code) {
  try {
    code = code.trim(); if (!code.startsWith('PX1.')) return null;
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.slice(4)), c => c.charCodeAt(0))));
    const s = d.save;
    if (!s || typeof s.name !== 'string' || !s.name.trim() || s.name.length > 10 || !CLASSES[s.job] || !(s.lvl >= 1 && s.lvl <= MAX_LEVEL2) || !Array.isArray(s.inv)) return null;
    return d;
  } catch { return null; }
}
let importArmed = '';
function importBackup() {
  const msg = t => { $('titleMsg').textContent = t; };
  const d = readBackup($('codeIn').value);
  if (!d) return msg('백업 코드가 올바르지 않아요.');
  const name = d.save.name, old = loadSave(name);
  if (!old && savedList().length >= MAX_CHARS) return msg(`캐릭터는 ${MAX_CHARS}개까지예요. 하나를 지우고 불러와 줘.`);
  if (old && importArmed !== name) { importArmed = name; return msg(`"${name}" (Lv.${old.lvl}) 가 이미 있어요. 덮어쓰려면 한 번 더 눌러 줘.`); }
  localStorage.setItem(saveKey(name), JSON.stringify(d.save));
  if (/^[0-9a-f]{32}$/.test(d.token)) localStorage.setItem('pxrpg2token:' + name, d.token);
  importArmed = ''; $('codeIn').value = ''; $('importBox').classList.add('hidden');
  buildTitle(); $('nameIn').value = name; onName(); msg(`"${name}" 캐릭터를 불러왔어요!`);
}
$('importOpen').onclick = () => $('importBox').classList.toggle('hidden');
$('importBtn').onclick = importBackup;

// =====================================================================
// 창
// =====================================================================
const HELP = [
  ['움직이기와 싸우기', ['WASD / 방향키: 걷기 · 마우스 클릭 / Space: 공격', '1~6: 스킬 · Q: 빨간 포션 · R: 파란 포션', 'E: 말 걸기, 관문, 채집, 낚시 · V: 탈것']],
  ['창 열기', ['I 가방 · C 캐릭터 · K 스킬 · L 퀘스트 · M 지도 · B 도감', 'P 파티 · G 길드 · U 교류(친구, 거래, 결투) · H 펫', 'N 제작 · T 탑 · O 랭킹 · Z 감정 · X 우편 · Y 경매장 · F 꾸미기 · J 도움말']],
  ['처음이라면', ['광장의 촌장(!)에게 퀘스트를 받고, 노란 화살표를 따라가요.', 'Lv.5 가 되면 전직관에게 가서 직업을 골라요.', '마을 안은 안전해요. 마을에서는 몬스터를 때릴 수 없어요.']],
  ['친구랑 놀기', ['U 창에서 친구, 거래, 결투, 파티를 신청해요.', '채팅: /p 파티 · /g 길드 · /w 이름 할말 (귓속말)', '지도에서 분홍 점은 친구, 초록 점은 파티원이에요.', '친구가 다른 서버에 있으면 U 창의 "따라가기"를 눌러요.']],
  ['거래 · 우편 · 경매장', ['거래: 둘 다 올리고 잠금 → 거래 확정.', '우편: 친구에게 골드와 물건 보내기 (접속 안 해도 돼요).', '경매장: 물건을 올려 팔기. 팔리면 골드가 우편으로 와요.']],
  ['관리자', ['서버를 켠 사람이 서버 창에 "관리자 이름" 을 치면 관리자가 돼요.', '관리자와 부관리자에게는 메뉴에 "관리" 버튼이 보여요.']],
  ['탑 · 던전 · 낚시', ['시련의 탑(T): 혼자 층을 올라가요. 5층마다 보스.', '보스 던전(메뉴의 던전): 파티가 같이 잡아요. 빨간 원을 피해!', '낚시: 물을 보고 E, "지금 E!" 가 뜨면 다시 E.', '항구의 선장에게 말하면 배를 타고 서버를 옮겨요.']],
];
let lookTab = 0;
function preview() {
  const c = canvas(96, 96), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const dye = me.look.dye && DYES[me.look.dye][1];
  g.drawImage(getChar(me.job, me.adv >= 4 ? 4 : me.adv >= 3 ? 3 : 0, dye)[0][0], 16, 24, 64, 64);
  if (me.look.hat) { const t = canvas(24, 28); drawHat(me.look.hat, 12, 24, t.getContext('2d')); g.drawImage(t, 0, 0, 24, 28, 0, -8, 96, 112); }
  c.className = 'preview';
  return c;
}
const shopItem = (owned, on, price, buy, use) => btn(on ? '벗기' : owned ? '입기' : `${fmt(price)} G`, () => { if (!owned) { if (!pay(price)) return; buy(); SFX.play('success'); } else use(); changed(); }, on ? 'green' : '', !owned && me.gold < price);

Object.assign(WINDOWS, {
  help: () => ['{book} 도움말',
    el('div', 'tabs', btn(musicOn() ? '배경 음악 끄기' : '배경 음악 켜기', () => { toggleMusic(); renderWin(); }, musicOn() ? 'gray' : 'green'), btn('던전', () => openWin('raid'), 'blue'), btn('백업', () => openWin('backup'), 'blue')),
    HELP.map(([title, lines]) => [el('h3', { textContent: title }), lines.map(t => el('p', { textContent: t }))])],
  look: () => {
    const head = ['{heart} 꾸미기', el('div', 'tabs', ...['염색', '모자', '내 집'].map((n, i) => btn(n, () => { lookTab = i; renderWin(); }, i === lookTab ? '' : 'gray')))];
    if (lookTab === 0) return [...head, preview(), Object.entries(DYES).map(([id, [name, col, price]]) => row(el('span', { className: 'swatch', style: 'background:' + col }), info(name, '옷 색깔'),
      shopItem(me.dyes.includes(id), me.look.dye === id, price, () => { me.dyes.push(id); me.look.dye = id; }, () => me.look.dye = me.look.dye === id ? '' : id)))];
    if (lookTab === 1) return [...head, preview(), Object.entries(HATS).map(([id, [name, price]]) => row(info(name, '모자'),
      shopItem(me.hats.includes(id), me.look.hat === id, price, () => { me.hats.push(id); me.look.hat = id; }, () => me.look.hat = me.look.hat === id ? '' : id)))];
    const h = me.house;
    return [...head, houseView(),
      el('p', { textContent: '가구를 고르고 바닥을 누르면 놓여요. 놓인 가구를 누르면 치워요.' }),
      btn('집에서 쉬기 (HP·MP 회복 + 10분 버프)', restAtHome, 'green'),
      Object.entries(FURNITURE).map(([id, [name, price]]) => { const own = h.owned[id] || 0, used = h.placed.filter(f => f.id === id).length;
        return row(info(name, `가진 것 ${own}개 · 놓은 것 ${used}개`), own > used ? btn(holding === id ? '고른 상태' : '고르기', () => { holding = id; renderWin(); }, holding === id ? 'green' : '') : null,
          btn(`${fmt(price)} G`, () => { if (!pay(price)) return; h.owned[id] = own + 1; holding = id; SFX.play('success'); changed(); }, 'gray', me.gold < price || own >= 6)); })];
  },
  backup: () => {
    const area = el('textarea', { readOnly: true, rows: 6, value: backupCode() });
    area.onclick = () => area.select();
    return ['{book} 캐릭터 백업',
      el('p', { textContent: '이 백업 코드를 메모장에 복사해 두면, 방문 기록이 지워져도 시작 화면에서 다시 불러올 수 있어요. 남에게 주면 그 사람이 내 캐릭터를 쓸 수 있으니 보여 주지 마.' }),
      area,
      btn('복사하기', () => { area.select(); navigator.clipboard ? navigator.clipboard.writeText(area.value).then(() => sys('백업 코드를 복사했어요.'), () => sys('Ctrl+C 로 복사해 줘.')) : sys('Ctrl+C 로 복사해 줘.'); }, 'green')];
  },
});
