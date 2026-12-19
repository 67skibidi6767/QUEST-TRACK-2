// =====================================================================
// 크리스마스 공장 타이쿤 · 재료 뽑기
//   재료 50종(나무 + 뽑기 49종) · 7등급 · 100번 천장 · 내 재료 보관함 · 재료 도감
// index.html 의 게임 코드(S, SPR, MATS, TOYS 등)를 같이 써요.
// =====================================================================
(() => {
const $ = id => document.getElementById(id);
const PITY = 100;
const GRADES = [
  { id: 'common',   name: '일반',           rate: 55,   price: 9,   time: 2.4, color: '#c9d6ea', box: ['#c9d6ea', '#8d99ae', '#e63946', '#a4161a'] },
  { id: 'uncommon', name: '고급',           rate: 27,   price: 16,  time: 2.6, color: '#2fa860', box: ['#2fa860', '#1e7a44', '#ffd166', '#e0a526'] },
  { id: 'rare',     name: '희귀',           rate: 12,   price: 28,  time: 2.8, color: '#3a86ff', box: ['#3a86ff', '#2361c4', '#ffffff', '#b9c6e0'] },
  { id: 'epic',     name: '영웅',           rate: 4.5,  price: 55,  time: 3.0, color: '#b066ff', box: ['#9d4edd', '#5a189a', '#ffd166', '#e0a526'] },
  { id: 'legend',   name: '전설',           rate: 1.39, price: 110, time: 3.2, color: '#ffd166', box: ['#ffd166', '#e0a526', '#e63946', '#a4161a'] },
  { id: 'myth',     name: '신화',           rate: 0.1,  price: 260, time: 3.4, color: '#ff4d8d', box: ['#ff4d8d', '#c0206a', '#fff3b0', '#ffd166'] },
  { id: 'miracle',  name: '크리스마스 기적', short: '기적', rate: 0.01, price: 700, time: 3.6, color: '#06d6a0', box: ['#06d6a0', '#048a68', '#ff4d8d', '#c0206a'] },
];
const GI = Object.fromEntries(GRADES.map((g, i) => [g.id, i]));

// ----- 재료 모양 (12x12 픽셀) : a 기본색, b 어두운색, c 밝은색, d 강조색 -----
const SHAPES = {
  gem:   ["............","...kkkkkk...","..kcccaaak..",".kccaaaaabk.","kkkkkkkkkkkk","kcaaaaaaabbk",".kcaaaaabbk.","..kcaaaabk..","...kcaabk...","....kcbk....",".....kk.....","............"],
  orb:   ["............","....kkkk....","..kkaaaakk..",".kaccaaaabk.",".kaccaaaabk.","kaacaaaaabbk","kaaaaaaaabbk","kaaaaaaabbbk",".kaaaaabbbk.",".kkaabbbbkk.","...kkkkkk...","............"],
  ingot: ["............","............","............","...kkkkkkkk.","..kccccccak.",".kaaaaaaaabk","kaaaaaaaabbk","kbbbbbbbbbbk","kkkkkkkkkkkk","............","............","............"],
  roll:  ["............",".kkkkkkkkk..","kaaaaaaaakk.","kccccccckcck","kaaaaaaaakdk","kbbbbbbbbkck","kaaaaaaaakk.",".kkkkkkkkk..","....d.......","...d........","............","............"],
  stone: ["............","............","....kkkk....","..kkcaaakk..",".kccaaaaaak.",".kcaaaaaabk.","kaaaaaabaabk","kaabaaaaabbk",".kaaaaabbbk.","..kkbbbbkk..","....kkkk....","............"],
  shard: [".....k......","....kck.....","....kcak..k.","...kccak.kck","...kcaak.kak",".k.kcaabkkab","kckkcaabkcab","kcakcaabkcbk","kcabcabbkcbk",".kabkabkkbk.","..kkkkkkkk..","............"],
  flake: ["............","......c.....","...c..a..c..","....c.a.c...",".....aaa....",".caaaacaaaac",".....aaa....","....c.a.c...","...c..a..c..","......c.....","............","............"],
  cone:  ["......k.....",".....kdk....","....kaaak...","...kabcbak..","...kbcacbk..","..kabcbcbak.","..kbcacacbk.","..kabcbcbak.","...kbcacbk..","...kabcbak..","....kbbbk...",".....kkk...."],
  sheet: ["............","............","..kkkkkkkk..","..kccccccck.","..kcbbbbbck.","..kccccccck.","..kcbbbbcck.",".kkkkkkkkkk.","kaaaaaaaaak.","kbbbbbbbbbk.","kkkkkkkkkkk.","............"],
  bell:  [".....kk.....","....kddk....","....kaak....","...kcaaak...","...kcaaak...","..kcaaaaak..","..kcaaaabk..",".kcaaaaaabk.","kkkkkkkkkkkk","kbbbbbbbbbbk","kkkkkddkkkkk",".....kk....."],
  star:  ["............",".....kk.....","....kcak....","....kcak....","kkkkkcaakkkk","kcccccaaaabk",".kcccaaaabk.","..kcaaaabk..","..kcaakaak..",".kcak..kabk.",".kkk....kkk.","............"],
  scale: ["............","....kkkk....","...kcaaak...","..kcaaaaak..","..kcaaaaak..",".kcaabaaabk.",".kcaabaaabk.",".kaaabaaabk.","..kaabaabk..","...kabaak...","....kbbk....",".....kk....."],
  horn:  ["............",".k..k..k....",".ka.ka.ka...",".kaakaakak..","..kaaaaak...","...kaaak....","....kaak..k.","....kaakkak.","....kaaaak..","....kaaak...","....kbbk....","....kkkk...."],
  sand:  ["..kkkkkkkk..","..kddddddk..","...kc..ak...","...kcaaak...","....kaak....",".....kk.....",".....ka.....","....kcak....","...kc..ak...","...kaaaaak..","..kddddddk..","..kkkkkkkk.."],
  heart: ["............","..kk...kk...",".kcak.kcak..","kccaakkaaak.","kcaaaaaaaak.","kaaaaaaaabk.",".kaaaaaabk..","..kaaaabk...","...kaabk....","....kbk.....",".....k......","............"],
  stalk: ["....kkk.....","....kak.....","....kck.....","....kak.....","...kkkkk....","....kak.....","....kck..k..","....kak.kdk.","...kkkkkkdk.","....kak.kk..","....kck.....","....kkk....."],
  shell: ["............","............","....kkkk....","..kkcaaakk..",".kcacacacak.","kcacacacacak","kaacacacacbk","kaaacacacbbk",".kaaaacabbk.","..kkkaabkk..","....kbbk....",".....kk....."],
  ticket:["............","............","kkkkkkkkkkkk","kaaaaaadaaak","kaccccadcaak",".kaaaaadaak.",".kaccccdcak.","kaaaaaadaaak","kkkkkkkkkkkk","............","............","............"],
};
// ----- 장난감 모양: 재료 색으로 다시 칠해요 -----
const TOY_BASE = {
  train:  { name: '기차',     fam: 'train', keys: { r: 'a', R: 'c' } },
  bear:   { name: '곰인형',   fam: 'bear',  keys: { b: 'a', B: 'c' } },
  robot:  { name: '로봇',     fam: 'robot', keys: { g: 'a', G: 'c' } },
  horse:  { name: '흔들목마', fam: 'bear',  keys: { b: 'a', B: 'c' } },
  rocket: { name: '로켓',     fam: 'train', keys: { r: 'a', b: 'c' } },
  dog:    { name: '강아지',   fam: 'robot', keys: { b: 'a', w: 'c' } },
};
// ----- 재료 49종 : [id, 이름, 등급, 모양, 기본, 어두운, 밝은, 강조, 장난감] -----
const RAW = [
  ['pine', '솔방울', 'common', 'cone', '#8a5a2b', '#5e3b1a', '#c08a4a', '#2fa860', 'horse'],
  ['paper', '종이', 'common', 'sheet', '#f1e3c8', '#b9a98a', '#ffffff', '#e63946', 'train'],
  ['clay', '점토', 'common', 'stone', '#c86b4a', '#8a4430', '#e8956f', '#000000', 'bear'],
  ['pebble', '돌멩이', 'common', 'stone', '#8d99ae', '#5c677d', '#c2cad6', '#000000', 'dog'],
  ['cotton', '솜', 'common', 'orb', '#ffffff', '#c9d6ea', '#ffffff', '#000000', 'bear'],
  ['straw', '지푸라기', 'common', 'stalk', '#e0c060', '#a8862e', '#fff0a0', '#8a5a2b', 'horse'],
  ['cork', '코르크', 'common', 'ingot', '#b07a44', '#7a5230', '#d9a468', '#000000', 'train'],
  ['wax', '왁스', 'common', 'ingot', '#ffe6a8', '#d1b16a', '#fff6d8', '#000000', 'rocket'],
  ['rubber', '고무', 'common', 'orb', '#4a4a66', '#2b2b3c', '#7a7a96', '#000000', 'robot'],
  ['bamboo', '대나무', 'common', 'stalk', '#6fbf5a', '#3f8a3a', '#a8e08a', '#2d6a4f', 'train'],
  ['seashell', '조개껍데기', 'common', 'shell', '#ffd6c8', '#e09a8a', '#ffffff', '#000000', 'dog'],
  ['copper', '구리', 'uncommon', 'ingot', '#d4733a', '#9a4a20', '#f0a070', '#000000', 'robot'],
  ['glass', '유리', 'uncommon', 'shard', '#a9def9', '#5fa8c8', '#ffffff', '#000000', 'rocket'],
  ['leather', '가죽', 'uncommon', 'roll', '#8a4b2a', '#5e3018', '#b07040', '#ffd166', 'horse'],
  ['silk', '비단', 'uncommon', 'roll', '#ff8fb1', '#c05a80', '#ffd0e0', '#ffffff', 'bear'],
  ['amber', '호박', 'uncommon', 'gem', '#ffb020', '#c07010', '#ffe080', '#000000', 'dog'],
  ['pearl', '진주', 'uncommon', 'orb', '#f6f0ff', '#c9bfe0', '#ffffff', '#000000', 'bear'],
  ['silver', '은', 'uncommon', 'ingot', '#c9d1dc', '#8a95a6', '#ffffff', '#000000', 'robot'],
  ['porcelain', '도자기', 'uncommon', 'orb', '#eef4ff', '#6a8fd6', '#ffffff', '#000000', 'dog'],
  ['sugarcane', '사탕수수', 'uncommon', 'stalk', '#e63946', '#a4161a', '#ffffff', '#ffffff', 'train'],
  ['ice', '얼음', 'uncommon', 'shard', '#cdeffc', '#8cc8e8', '#ffffff', '#000000', 'rocket'],
  ['ruby', '루비', 'rare', 'gem', '#e0115f', '#900040', '#ff6a9a', '#000000', 'train'],
  ['sapphire', '사파이어', 'rare', 'gem', '#2f5fe0', '#1b3a99', '#7aa0ff', '#000000', 'robot'],
  ['emerald', '에메랄드', 'rare', 'gem', '#1fae6a', '#0e6b40', '#6fe0a8', '#000000', 'horse'],
  ['amethyst', '자수정', 'rare', 'shard', '#9d4edd', '#5a189a', '#d0a0ff', '#000000', 'dog'],
  ['gold', '황금', 'rare', 'ingot', '#ffd166', '#c99a20', '#fff3b0', '#000000', 'robot'],
  ['stardust', '별가루', 'rare', 'sand', '#ffe066', '#4a3d6b', '#fff8c0', '#4a3d6b', 'rocket'],
  ['aurora', '오로라 실', 'rare', 'roll', '#06d6a0', '#048a68', '#4cc9f0', '#c77dff', 'horse'],
  ['snowcrystal', '눈꽃 결정', 'rare', 'flake', '#ffffff', '#a9def9', '#dff4ff', '#000000', 'bear'],
  ['ginger', '생강쿠키 반죽', 'rare', 'heart', '#c07a3a', '#7a4a20', '#e8a868', '#ffffff', 'bear'],
  ['crystal', '크리스탈', 'rare', 'shard', '#e0f4ff', '#9ac8e8', '#ffffff', '#000000', 'train'],
  ['dragonscale', '용의 비늘', 'epic', 'scale', '#e63946', '#8a1020', '#ff8a6a', '#000000', 'dog'],
  ['unicorn', '유니콘 털', 'epic', 'roll', '#fff0fa', '#c9a0e0', '#ffffff', '#ff8fd8', 'horse'],
  ['moonsilver', '달빛 은', 'epic', 'orb', '#dfe8ff', '#8a9ad6', '#ffffff', '#000000', 'robot'],
  ['flameruby', '불꽃 루비', 'epic', 'gem', '#ff5a1f', '#b02a00', '#ffc060', '#000000', 'rocket'],
  ['antler', '순록 뿔', 'epic', 'horn', '#b07a44', '#7a4a20', '#e0b080', '#000000', 'horse'],
  ['ribbon', '마법 리본', 'epic', 'heart', '#ff4d8d', '#a0205a', '#ffa0c8', '#000000', 'bear'],
  ['timesand', '시간 모래', 'epic', 'sand', '#f0c060', '#5a3d8a', '#fff0b0', '#5a3d8a', 'robot'],
  ['thunder', '번개 구슬', 'epic', 'orb', '#ffe600', '#b08a00', '#ffffa0', '#000000', 'rocket'],
  ['santabell', '산타의 종', 'legend', 'bell', '#ffd166', '#c99a20', '#fff3b0', '#e63946', 'train'],
  ['polaris', '북극성 조각', 'legend', 'star', '#fff3b0', '#e0b040', '#ffffff', '#000000', 'rocket'],
  ['rainbow', '무지개 수정', 'legend', 'shard', '#ff6ad5', '#6a5aff', '#6affd5', '#000000', 'bear'],
  ['elfcrown', '엘프왕 왕관 조각', 'legend', 'gem', '#2fa860', '#1e7a44', '#ffd166', '#000000', 'horse'],
  ['eternal', '영원의 눈송이', 'legend', 'flake', '#a0e8ff', '#4cc9f0', '#ffffff', '#000000', 'dog'],
  ['xmasstar', '크리스마스 별', 'myth', 'star', '#ffd166', '#e63946', '#ffffff', '#000000', 'robot'],
  ['winterheart', '겨울 정령의 심장', 'myth', 'heart', '#4cc9f0', '#1d5c9a', '#dff8ff', '#000000', 'train'],
  ['miracle', '크리스마스 기적', 'miracle', 'star', '#ff4d8d', '#06d6a0', '#ffffff', '#000000', 'rocket'],
];
let POOL = [], ALL = [];

// ---------------------------------------------------------------------
// 등록: index.html 이 MATS · TOYS 를 만든 직후에 불러요
// ---------------------------------------------------------------------
window.gachaRegister = () => {
  SPR.ticket = makeSprite({ p: { k: K, a: '#e63946', c: '#ffffff', d: '#ffd166' }, r: SHAPES.ticket });
  SPR.lticket = makeSprite({ p: { k: K, a: '#ffd166', c: '#fff3b0', d: '#e63946' }, r: SHAPES.ticket });
  for (const g of GRADES) SPR['gift_' + g.id] = makeSprite({ p: { k: K, X: g.box[0], x: g.box[1], Y: g.box[2], y: g.box[3] }, r: GIFT_ROWS });
  Object.assign(MATS.wood, { grade: 'common' });
  Object.assign(MATS.cloth, { grade: 'common' });
  Object.assign(MATS.metal, { grade: 'uncommon' });
  for (const [id, name, grade, shape, a, b, c, d, toy] of RAW) {
    const md = { p: { k: K, a, b, c, d }, r: SHAPES[shape] };
    SPRITE_DATA['m_' + id] = md;
    SPR['m_' + id] = makeSprite(md);
    const base = TOY_BASE[toy], td = SPRITE_DATA[toy], p = Object.assign({}, td.p), col = { a, c };
    for (const key in base.keys) p[key] = col[base.keys[key]];
    SPR['t_' + id] = makeSprite({ p, r: td.r });
    const G = GRADES[GI[grade]];
    MATS[id] = { spr: 'm_' + id, toy: 't_' + id, name, time: G.time, count: 1, grade };
    TOYS['t_' + id] = { spr: 't_' + id, gift: 'gift_' + grade, price: G.price, name: name + ' ' + base.name, fam: base.fam, grade };
  }
  POOL = ['cloth', 'metal', ...RAW.map(r => r[0])];
  ALL = ['wood', ...POOL];
  for (const id of ALL) { const s = MATS[id].spr; SPR[s + '_sil'] = makeSprite(SPRITE_DATA[s], true); }
};

// ---------------------------------------------------------------------
// 상태 · 보관함
// ---------------------------------------------------------------------
function G() {
  if (!S.gacha) S.gacha = { tickets: 3, legend: 0, pity: 0, seen: { wood: 1 }, pulls: 0 };
  if (!S.inv) S.inv = {};
  return S.gacha;
}
const gradeOf = id => GRADES[GI[MATS[id].grade || 'common']];
window.gachaAddTickets = (n, legend = 0) => { const g = G(); g.tickets += n; g.legend += legend; refreshBadge(); };
window.gachaToolDef = id => {
  const mat = id.slice(4), m = MATS[mat];
  if (!m) return null;
  const gr = gradeOf(mat), n = (S.inv && S.inv[mat]) || 0;
  return { id, mat, inv: true, count: n, name: m.name, spr: m.spr, cost: 0, zone: 'in', grade: gr,
    hint: `${gr.name} 재료 상자 · ${TOYS[m.toy].name} ($${TOYS[m.toy].price}) · 보관함 ${n}개 · 철거하면 보관함으로 돌아와요` };
};
window.invTools = () => Object.keys(S.inv || {}).filter(k => S.inv[k] > 0 && MATS[k])
  .sort((a, b) => GI[MATS[b].grade] - GI[MATS[a].grade]).map(k => 'inv_' + k);
window.gachaGrade = id => gradeOf(id);
window.gachaGradeChips = () => GRADES.map(g => `<span style="color:${g.color}">${g.name} ${g.rate}% · $${g.price}</span>`).join('');

// ---------------------------------------------------------------------
// 뽑기
// ---------------------------------------------------------------------
function rollGrade(min) {
  const pool = GRADES.slice(min), tot = pool.reduce((s, g) => s + g.rate, 0);
  let r = Math.random() * tot;
  for (const g of pool) if ((r -= g.rate) < 0) return g;
  return pool[pool.length - 1];
}
function pullOne(force) {
  const g = G();
  g.pity++; g.pulls++;
  const gr = rollGrade(force || g.pity >= PITY ? 4 : 0);
  if (GI[gr.id] >= 4) g.pity = 0;
  const list = POOL.filter(id => MATS[id].grade === gr.id), pk = pickupId();
  // 오늘의 픽업: 같은 등급이 나오면 50% 확률로 픽업 재료
  const id = MATS[pk].grade === gr.id && Math.random() < .5 ? pk : list[Math.floor(Math.random() * list.length)];
  const isNew = !g.seen[id];
  g.seen[id] = (g.seen[id] || 0) + 1;
  S.inv[id] = (S.inv[id] || 0) + 1;
  if (window.fxEvent) fxEvent('gacha', { grade: gr.id, idx: GI[gr.id] });
  return { id, gr, isNew };
}
const price = () => 300;   // 뽑기 값은 고정 (돈을 많이 벌어도 안 올라가요)
function canPull(n, kind) {
  const g = G();
  if (kind === 'legend') return g.legend > 0;
  if (kind === 'daily') return !dailyUsed() && S.money >= dailyPrice();
  return g.tickets >= n || S.money >= (n === 10 ? price() * 9 : price());
}
function pull(n, kind) {
  const g = G();
  if (revealing || !canPull(n, kind)) { sfx('error'); return; }
  if (kind === 'legend') g.legend--;
  else if (kind === 'daily') { g.daily = todayKey(); S.money -= dailyPrice(); }
  else if (g.tickets >= n) g.tickets -= n;
  else S.money -= n === 10 ? price() * 9 : price();
  const res = [];
  for (let i = 0; i < n; i++) res.push(pullOne(kind === 'legend'));
  if (S.admin) { g.tickets = 9999; g.legend = 9999; }   // 관리자: 뽑기권 무한
  save();
  if (typeof renderTools === 'function' && mode === 'build') renderTools();
  reveal(res);
}

// ---------------------------------------------------------------------
// 화면
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
// 오늘의 픽업 · 1일 1회 할인
// ---------------------------------------------------------------------
const pad2 = n => String(n).padStart(2, '0');
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
function pickupId(key = todayKey()) {
  if (window.xIsXmas && xIsXmas()) return xXmasPickup();   // 크리스마스 특별 픽업 (신화)
  const list = POOL.filter(id => GI[MATS[id].grade] === 3 || GI[MATS[id].grade] === 4);
  let h = 7;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
function timeLeft() {
  const n = new Date(), end = new Date(n); end.setHours(23, 59, 59, 999);
  const s = Math.max(0, Math.floor((end - n) / 1000));
  return pad2(Math.floor(s / 3600)) + ':' + pad2(Math.floor(s / 60) % 60) + ':' + pad2(s % 60);
}
const dailyUsed = () => G().daily === todayKey();
const dailyPrice = () => Math.round(price() / 5);
window.gachaPickup = () => pickupId();

// ---------------------------------------------------------------------
// 화면 (픽셀 스타일 · 화면 전체를 채우는 뽑기 배너)
// ---------------------------------------------------------------------
const INK = '#1b1424';
const style = document.createElement('style');
style.textContent = `
.px{border:0!important;border-radius:0!important;box-shadow:0 -4px 0 0 ${INK},0 4px 0 0 ${INK},-4px 0 0 0 ${INK},4px 0 0 0 ${INK},inset 0 -4px 0 0 rgba(0,0,0,.28),inset 0 4px 0 0 rgba(255,255,255,.35);margin:4px}
#gachaModal{position:fixed;inset:0;z-index:10;overflow:hidden;color:var(--text);display:flex;flex-direction:column;background:#120c22}
#gachaModal.hidden{display:none!important}
#gachaModal>*:not(.gbg){position:relative;z-index:1}
.gbg{position:absolute;inset:0;background:linear-gradient(135deg,var(--p1) 0%,var(--p2) 55%,#1a1035 100%);z-index:0;overflow:hidden}
.gbg::before{content:"";position:absolute;inset:-50%;background:repeating-conic-gradient(from 0deg at 30% 55%,rgba(255,255,255,.09) 0 8deg,transparent 8deg 20deg);animation:gSpin 40s linear infinite}
.gbg::after{content:"";position:absolute;inset:0;background-image:radial-gradient(circle,#fff 1.5px,transparent 2px);background-size:46px 46px;opacity:.25;animation:gSnow 6s linear infinite}
@keyframes gSpin{to{transform:rotate(360deg)}}
@keyframes gSnow{to{background-position:23px 46px}}
.gtopbar{display:flex;align-items:center;gap:10px;padding:14px 18px;flex-wrap:wrap}
.gtab{font-family:inherit;font-weight:900;font-size:15px;padding:6px 14px;cursor:pointer;background:#2f2350;color:#b9a9d6}
.gtab.sel{background:#ffd166;color:${INK}}
.gpills{margin-left:auto;display:flex;gap:10px;flex-wrap:wrap}
.gpill{display:flex;align-items:center;gap:6px;background:#1a1230;padding:2px 12px 2px 6px;font-weight:800;font-size:15px}
.gpill img{width:24px;height:24px;image-rendering:pixelated}
.gx{width:40px;height:40px;background:#e63946;color:#fff;font-size:20px;font-weight:900;cursor:pointer;font-family:inherit;padding:0}
#gBody{flex:1;min-height:0;display:flex;flex-direction:column}
.gstage{flex:1;min-height:0;display:grid;grid-template-columns:1.25fr 1fr;gap:16px;padding:0 26px}
.gleft{position:relative;display:flex;flex-direction:column;justify-content:center;min-height:0}
.glimit{position:absolute;top:3%;left:0;font-size:clamp(24px,3.6vw,46px);font-weight:900;color:#fff;line-height:1.15;text-shadow:4px 0 0 #e63946,0 4px 0 #e63946,4px 4px 0 #e63946,8px 8px 0 ${INK};z-index:2}
.ghero{position:relative;align-self:center;width:min(44vh,34vw);aspect-ratio:1}
.ghero .halo{position:absolute;inset:-14%;border-radius:50%;background:radial-gradient(circle,var(--gc) 0%,transparent 62%);opacity:.7;animation:gPulse 2s ease-in-out infinite}
@keyframes gPulse{50%{transform:scale(1.08);opacity:.95}}
.ghero img{position:absolute;left:12%;top:12%;width:76%;image-rendering:pixelated;filter:drop-shadow(0 10px 0 rgba(0,0,0,.35));animation:gBob 2.2s ease-in-out infinite}
@keyframes gBob{50%{transform:translateY(-12px) rotate(3deg)}}
.gtitle{position:absolute;left:0;bottom:17%;background:#fff6e6;color:${INK};padding:8px 18px;z-index:2}
.gtitle small{display:block;color:#e63946;font-weight:900;font-size:13px}
.gtitle b{font-size:clamp(20px,2.6vw,32px)}
.gstars{display:flex;gap:3px;margin-top:4px}
.gstars img{width:18px;height:18px;image-rendering:pixelated}
.gtime{position:absolute;left:0;bottom:6%;background:#1a1230;padding:4px 14px;font-weight:800;font-size:14px;z-index:2}
.gtime b{color:#ffd166}
.gright{display:flex;flex-direction:column;gap:18px;justify-content:center;min-height:0}
.gstrip{position:relative;display:flex;align-items:center;gap:14px;background:#fff6e6;color:${INK};padding:12px 16px}
.gstrip img{width:72px;height:72px;image-rendering:pixelated}
.gstrip small{color:#7b2cbf;font-weight:900}
.gstrip b{font-size:20px;display:block}
.gget{position:absolute;right:-6px;top:-18px;background:#ff4d8d;color:#fff;font-weight:900;font-size:14px;padding:2px 10px;font-style:normal}
.gpolar{position:relative;align-self:flex-end;width:min(270px,90%);background:#fff6e6;padding:10px 10px 12px;color:${INK};text-align:center}
.gpolar .ph{height:120px;display:flex;align-items:center;justify-content:center;gap:8px;background:repeating-linear-gradient(90deg,var(--p1) 0 12px,var(--p2) 12px 24px)}
.gpolar .ph img{width:64px;height:64px;image-rendering:pixelated}
.gpolar b{display:block;margin-top:8px;font-size:14px}
.gnote{font-size:13px;color:#fff;text-shadow:2px 2px 0 ${INK}}
.gbar{display:flex;gap:16px;justify-content:center;align-items:flex-end;padding:14px 16px 6px;flex-wrap:wrap}
.gb{position:relative;min-width:172px;padding:18px 16px 10px;cursor:pointer;font-family:inherit;color:${INK};background:#eef2ff;display:flex;flex-direction:column;align-items:center;gap:6px}
.gb:hover:not(:disabled){transform:translateY(-4px)}
.gb.pink{background:#ff6ba3;color:#fff}
.gb.gold{background:#ffd166}
.gb b{font-size:20px;font-weight:900}
.gb .c{display:flex;align-items:center;gap:6px;background:rgba(27,20,36,.15);padding:2px 12px;font-weight:800;font-size:14px}
.gb .c img{width:20px;height:20px;image-rendering:pixelated}
.gb .tag{position:absolute;top:-16px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#ffd166;color:${INK};font-size:12px;font-weight:900;padding:1px 8px;margin:0}
.gb.pink .tag{background:#fff}
.gb:disabled{background:#6b5f88;color:#b9a9d6;cursor:not-allowed}
.ginfo{display:flex;gap:16px;justify-content:center;align-items:center;padding:6px 16px 16px;flex-wrap:wrap;font-size:13px}
.ginfo .pb{width:220px;height:10px;background:#0b0816;display:inline-block;vertical-align:middle;margin-left:8px;box-shadow:0 0 0 3px ${INK}}
.ginfo .pb i{display:block;height:100%;background:repeating-linear-gradient(90deg,#ffd166 0 8px,#ff4d8d 8px 16px)}
.grates{background:#1a1230;padding:3px 10px}
.gbookwrap{flex:1;min-height:0;padding:0 26px 18px;display:flex;flex-direction:column}
.gbookwrap h3{margin:0 0 12px;text-shadow:3px 3px 0 ${INK}}
.gbook{display:grid;grid-template-columns:repeat(auto-fill,minmax(106px,1fr));gap:12px;overflow:auto;flex:1;min-height:0;padding:6px}
.gcell{background:#1a1230;padding:6px 3px;font-size:11px;display:flex;flex-direction:column;align-items:center;gap:2px;position:relative}
.gcell img{width:40px;height:40px;image-rendering:pixelated}
.gcell b{font-size:12px;text-align:center;line-height:1.2}
.gcell i{font-style:normal;font-size:10px}
.gcell .n{position:absolute;top:2px;right:5px;color:var(--gold);font-size:11px}
.gcell.no{opacity:.5}
#gReveal{position:absolute!important;inset:0;z-index:5!important;background:#120c22;display:flex;align-items:center;justify-content:center}
#gReveal.hidden{display:none!important}
#gRevCv{image-rendering:pixelated;cursor:pointer}
.grbtns{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);display:flex;gap:16px}
.grbtns button{font-family:inherit;font-weight:900;font-size:17px;padding:10px 26px;cursor:pointer;background:#e63946;color:#fff}
.grbtns button.alt{background:#4a3d6b}
.tool.invTool .cost{color:var(--gc)}
#toolRow.scroll{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;max-width:min(980px,calc(100vw - 40px));padding-bottom:4px}
#gachaBtn .tn{color:var(--gold);font-size:11px;margin-left:4px}
#gAd{position:fixed;inset:0;z-index:11;background:rgba(5,8,24,.78);display:flex;align-items:center;justify-content:center;padding:16px}
#gAd.hidden{display:none!important}
.adbox{position:relative;width:min(560px,100%);background:#241a3a;animation:adIn .3s steps(4)}
@keyframes adIn{from{transform:scale(.5);opacity:0}}
.adart{position:relative;height:250px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--p1),var(--p2))}
.adart::before{content:"";position:absolute;inset:-60%;background:repeating-conic-gradient(rgba(255,255,255,.14) 0 10deg,transparent 10deg 24deg);animation:gSpin 18s linear infinite}
.adart img{position:relative;width:150px;image-rendering:pixelated;animation:gBob 1.2s steps(4) infinite;z-index:1}
.adtag{position:absolute;top:14px;left:14px;background:#e63946;color:#fff;font-weight:900;padding:3px 12px;font-size:16px;z-index:1}
.adname{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#fff6e6;color:${INK};padding:3px 16px;font-weight:900;font-size:18px;display:flex;align-items:center;gap:4px;z-index:1}
.adname img{width:16px;height:16px;image-rendering:pixelated}
.adtxt{padding:14px 18px 6px;text-align:center;line-height:1.6}
.adtxt b{color:#ffd166}
.adgo{display:block;margin:8px auto 16px;font-family:inherit;font-weight:900;font-size:22px;padding:12px 40px;background:#ff6ba3;color:#fff;cursor:pointer;animation:adBtn .8s steps(2) infinite}
@keyframes adBtn{50%{transform:translateY(-4px)}}
.adfoot{display:flex;justify-content:space-between;align-items:center;background:#1a1230;padding:10px 16px;font-size:14px;border-top:4px solid ${INK}}
.adfoot label{display:flex;align-items:center;gap:8px;cursor:pointer}
.adfoot input{appearance:none;width:18px;height:18px;background:#fff6e6;box-shadow:0 0 0 3px ${INK};cursor:pointer;margin:0}
.adfoot input:checked{background:#ff4d8d linear-gradient(#fff,#fff) center/6px 6px no-repeat}
.adfoot button{background:none;border:0;color:var(--text);font-family:inherit;font-size:14px;cursor:pointer;font-weight:800}
.adx{position:absolute;top:12px;right:12px;z-index:2}
@media (max-width:820px){.gstage{grid-template-columns:1fr}.gright{display:none}.ghero{width:min(34vh,60vw)}}`;
document.head.appendChild(style);

const btn = document.createElement('button');
btn.className = 'hbtn'; btn.id = 'gachaBtn';
btn.innerHTML = '뽑기<kbd>P</kbd><span class="tn" id="gTicketN"></span>';
$('hudTR').insertBefore(btn, $('helpBtn'));
const dom = document.createElement('div');
dom.innerHTML = `<div id="gachaModal" class="hidden">
  <div class="gbg"></div>
  <div class="gtopbar">
    <button class="gtab px sel" data-gt="0">선물 뽑기</button><button class="gtab px" data-gt="1">재료 도감</button>
    <div class="gpills" id="gPills"></div>
    <button class="gx px" id="gClose" title="닫기 (P)">X</button>
  </div>
  <div id="gBody"></div>
  <div id="gReveal" class="hidden"><canvas id="gRevCv" width="640" height="360"></canvas>
    <div class="grbtns"><button class="px alt" id="gAll">모두 열기</button><button class="px hidden" id="gOk">확인</button></div></div>
</div>
<div id="gAd" class="hidden"><div class="adbox px">
  <button class="gx px adx" id="adX">X</button>
  <div class="adart" id="adArt"></div>
  <div class="adtxt" id="adTxt"></div>
  <button class="adgo px" id="adGo">지금 뽑기하기!</button>
  <div class="adfoot"><label><input type="checkbox" id="adHide">오늘 하루 보지 않기</label><button id="adClose">닫기</button></div>
</div></div>`;
while (dom.firstElementChild) document.body.appendChild(dom.firstElementChild);

// ----- 작은 픽셀 그림: 별 -----
let STAR_URL = '';
function starUrl() {
  if (STAR_URL) return STAR_URL;
  const s = makeSprite({ p: { k: INK, y: '#ffd166', w: '#fff3b0' }, r: [
    "....k....", "...kyk...", "kkkkykkkk", "kwyyyyyyk", ".kyyyyyk.", "..kyyyk..", ".kyykyyk.", ".kyk.kyk.", ".kk...kk." ] });
  STAR_URL = s.url; return STAR_URL;
}
const starsHtml = id => Array.from({ length: GI[MATS[id].grade] + 1 }, () => `<img src="${starUrl()}" alt="">`).join('');

// ----- 테마 색 -----
let theme = { p1: '#ffd166', p2: '#3a2a6a', gc: '#ffd166' };
function setTheme(el, id) {
  const gr = gradeOf(id), m = SPRITE_DATA[MATS[id].spr].p;
  theme = { p1: m.c || gr.color, p2: m.b || '#3a2a6a', gc: gr.color };
  el.style.setProperty('--p1', theme.p1); el.style.setProperty('--p2', theme.p2); el.style.setProperty('--gc', theme.gc);
}

// ----- 빛줄기 (결과 연출 배경) -----
function drawRays(c, w, h, cx, cy, t, a, b, n = 14) {
  c.fillStyle = b; c.fillRect(0, 0, w, h);
  c.fillStyle = a;
  for (let i = 0; i < n; i++) {
    const a0 = t * .15 + i * Math.PI * 2 / n, a1 = a0 + Math.PI / n;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * 400, cy + Math.sin(a0) * 400); c.lineTo(cx + Math.cos(a1) * 400, cy + Math.sin(a1) * 400); c.closePath(); c.fill();
  }
}
function bgLoop(now) {
  const t = now / 1000;
  if (rv) revealFrame(now);
  requestAnimationFrame(bgLoop);
}
requestAnimationFrame(bgLoop);

let gTab = 0, revealing = false, lastSig = '';
function cost(icon, text) { return `<span class="c"><img src="${SPR[icon].url}" alt="">${text}</span>`; }
function render(force = true) {
  if ($('gachaModal').classList.contains('hidden')) return;
  const g = G(), pk = pickupId();
  const sig = [gTab, g.tickets, g.legend, g.pity, canPull(1), canPull(10), canPull(1, 'daily'), price(), pk, Object.keys(g.seen).length, JSON.stringify(S.inv)].join('|');
  document.querySelectorAll('#gachaModal .gtab').forEach(t => t.classList.toggle('sel', +t.dataset.gt === gTab));
  $('gPills').innerHTML = `<span class="gpill px"><img src="${SPR.ticket.url}" alt="">${S.admin ? '∞' : g.tickets}</span><span class="gpill px"><img src="${SPR.lticket.url}" alt="">${S.admin ? '∞' : g.legend}</span><span class="gpill px"><img src="${SPR.coin.url}" alt="">$<em id="gMoney" style="font-style:normal">${fmt(S.money)}</em></span>`;
  const tl = $('gTime'); if (tl) tl.textContent = timeLeft();
  if (!force && sig === lastSig) return;
  lastSig = sig;
  setTheme($('gachaModal'), pk);
  const m = MATS[pk], toy = TOYS[m.toy], gr = gradeOf(pk);
  let h = '';
  if (gTab === 0) {
    const p = price(), one = g.tickets >= 1 ? cost('ticket', '1장') : cost('coin', '$' + fmt(p));
    const ten = g.tickets >= 10 ? cost('ticket', '10장') : cost('coin', '$' + fmt(p * 9));
    h += `<div class="gstage">
      <div class="gleft">
        <div class="glimit">기간 한정<br>픽업 재료 등장!!</div>
        <div class="ghero"><div class="halo"></div><img src="${SPR[m.spr].url}" alt=""></div>
        <div class="gtitle px"><small>오늘의 픽업 · ${gr.name}</small><b>${m.name}</b><span class="gstars">${starsHtml(pk)}</span></div>
        <div class="gtime px">오늘 23:59 까지 · 남은 시간 <b id="gTime">${timeLeft()}</b></div>
      </div>
      <div class="gright">
        <div class="gstrip px"><img src="${SPR[toy.spr].url}" alt=""><div><small>픽업 재료로 만드는 장난감</small><b>${toy.name}</b>한 개에 $${fmt(toy.price)}</div><em class="gget px">GET!</em></div>
        <div class="gpolar px"><div class="ph"><img src="${SPR[toy.gift].url}" alt=""><img src="${SPR[m.spr].url}" alt=""></div>
          <b>${gr.name} 등급이 나오면<br>50% 확률로 ${m.name}!</b><em class="gget px">UP!</em></div>
        <div class="gnote">※ 뽑은 재료는 도구창 <b>내 재료</b> 탭에서 상자로 놓아요</div>
      </div>
    </div>
    <div class="gbar">
      <button class="gb pink px" data-pull="D" ${canPull(1, 'daily') ? '' : 'disabled'}><span class="tag px">1일 1회 한정</span><b>1회 뽑기</b>${dailyUsed() ? '<span class="c">오늘은 끝!</span>' : cost('coin', '$' + fmt(dailyPrice()))}</button>
      <button class="gb px" data-pull="1" ${canPull(1) ? '' : 'disabled'}><b>1회 뽑기</b>${one}</button>
      <button class="gb px" data-pull="10" ${canPull(10) ? '' : 'disabled'}><span class="tag px">${g.tickets >= 10 ? '' : '1회분 할인 · '}전설까지 ${PITY - g.pity}회</span><b>10회 뽑기</b>${ten}</button>
      ${g.legend > 0 ? `<button class="gb gold px" data-pull="L"><span class="tag px">전설 이상 확정!</span><b>확정 뽑기</b>${cost('lticket', '1장')}</button>` : ''}
    </div>
    <div class="ginfo"><span>전설 이상 확정까지 <b>${PITY - g.pity}</b>회<span class="pb"><i style="width:${g.pity / PITY * 100}%"></i></span></span>
      <span class="grates px">${GRADES.map(x => `<b style="color:${x.color}">${x.short || x.name}</b> ${x.rate}%`).join(' · ')}</span></div>`;
  } else {
    const have = ALL.filter(id => g.seen[id]).length;
    h += `<div class="gbookwrap"><h3>재료 도감 · 모은 재료 <span style="color:var(--gold)">${have} / ${ALL.length}</span></h3><div class="gbook">`;
    for (const id of ALL) {
      const mm = MATS[id], gg = gradeOf(id), seen = g.seen[id];
      h += `<div class="gcell px ${seen ? '' : 'no'}" style="${seen ? `background:linear-gradient(${gg.color},${gg.color}) top/100% 4px no-repeat,#1a1230` : ''}">${S.inv[id] ? `<span class="n">×${S.inv[id]}</span>` : ''}
        <img src="${SPR[seen ? mm.spr : mm.spr + '_sil'].url}" alt=""><b>${seen ? mm.name : '???'}</b><i style="color:${gg.color}">${gg.name}${id === pk ? ' · 픽업' : ''}</i></div>`;
    }
    h += '</div></div>';
  }
  $('gBody').innerHTML = h;
}
function refreshBadge() { if (S && S.running && S.gacha) $('gTicketN').textContent = S.admin ? '×∞' : S.gacha.tickets ? '×' + S.gacha.tickets : ''; }
window.toggleGacha = open => {
  if (open === false && !$('gAd').classList.contains('hidden')) { closeAd(); return; }
  const m = $('gachaModal'), show = open === undefined ? m.classList.contains('hidden') : open;
  if (!show && revealing) return;
  m.classList.toggle('hidden', !show);
  if (show) { gTab = 0; render(); }
};
window.gachaOpen = () => !$('gachaModal').classList.contains('hidden') || !$('gAd').classList.contains('hidden');
$('gachaBtn').onclick = () => { if (S.running) toggleGacha(); };
$('gClose').onclick = () => toggleGacha(false);
$('gachaModal').addEventListener('click', e => {
  const t = e.target.closest('[data-gt],[data-pull]');
  if (!t || t.disabled) return;
  if (t.dataset.gt) { gTab = +t.dataset.gt; render(); }
  else if (t.dataset.pull === 'L') pull(1, 'legend');
  else if (t.dataset.pull === 'D') pull(1, 'daily');
  else pull(+t.dataset.pull);
});

// ---------------------------------------------------------------------
// 게임 시작할 때 뜨는 광고 팝업
// ---------------------------------------------------------------------
const AD_KEY = 'santaFactory_adHide';
function adHiddenToday() { try { return localStorage.getItem(AD_KEY) === todayKey(); } catch (e) { return false; } }
function closeAd() {
  if ($('adHide').checked) { try { localStorage.setItem(AD_KEY, todayKey()); } catch (e) {} }
  $('gAd').classList.add('hidden');
}
window.gachaShowAd = () => {
  if (adHiddenToday() || !S.running || (window.xOpt && xOpt().ad === false)) return;
  const pk = pickupId(), m = MATS[pk], gr = gradeOf(pk);
  setTheme($('gAd'), pk);
  $('adArt').innerHTML = `<span class="adtag px">오늘의 픽업!</span><img src="${SPR[m.spr].url}" alt=""><span class="adname px">${starsHtml(pk)} ${m.name}</span>`;
  $('adTxt').innerHTML = `<b>${gr.name}</b> 재료 <b>${m.name}</b>의 등장 확률 UP!<br>오늘 23:59 까지 · 1일 1회 <b>할인 뽑기</b>도 잊지 마세요`;
  $('adHide').checked = false;
  $('gAd').classList.remove('hidden');
  sfx('event');
};
$('adX').onclick = closeAd;
$('adClose').onclick = closeAd;
$('adGo').onclick = () => { closeAd(); toggleGacha(true); };
$('gAd').addEventListener('click', e => { if (e.target.id === 'gAd') closeAd(); });
window.gachaCloseAd = closeAd;

// ---------------------------------------------------------------------
// 결과 연출: 선물 상자가 떨어져 → 리본이 풀리고 뚜껑이 평! → 픽셀 트레이딩 카드
//            전설 이상은 화면 전체 컷신
// ---------------------------------------------------------------------
const RW = 640, RH = 360;
const rc = $('gRevCv'), rg = rc.getContext('2d');
let rv = null;   // 연출 상태
function fitRev() {
  const s = Math.max(1, Math.floor(Math.min(innerWidth / RW, (innerHeight - 70) / RH) * 2) / 2);
  rc.style.width = RW * s + 'px'; rc.style.height = RH * s + 'px';
}
window.addEventListener('resize', fitRev);
function rTone(f, d, type, v, delay = 0) { if (AC && sfxOn) osc(f, AC.currentTime + delay, d, type, v, sfxGain); }
function rNoise(d, v, hp) { if (AC && sfxOn) noise(AC.currentTime, d, v, sfxGain, hp); }
const RS = {
  land: () => { rTone(120, .1, 'square', .05); rNoise(.08, .06, 300); },
  pop: i => { rNoise(.12, .07, 2000); rTone(660 * Math.pow(2, i / 6), .12, 'square', .04); rTone(990 * Math.pow(2, i / 6), .16, 'triangle', .04, .05); },
  shake: () => rTone(300 + Math.random() * 200, .04, 'square', .02),
  fan: i => [0, 4, 7, 12, 16, 19, 24, 28].slice(0, 4 + i).forEach((s, k) => rTone(523 * Math.pow(2, s / 12), .35, 'triangle', .06, k * .08)),
  boom: () => { rNoise(.4, .12, 200); rTone(80, .4, 'sawtooth', .05); },
};
function reveal(res) {
  revealing = true;
  const n = res.length, single = n === 1;
  const cw = single ? 150 : 100, ch = single ? 200 : 134;
  const slots = res.map((r, i) => {
    if (single) return { x: RW / 2, y: RH / 2 + 4 };
    const col = i % 5, row = Math.floor(i / 5);
    return { x: 72 + col * 124, y: 110 + row * 150 };
  });
  rv = { res, n, single, cw, ch, t: 0, last: null, parts: [], cut: null, cutQ: [], done: false,
    items: res.map((r, i) => ({ ...r, gi: GI[r.gr.id], pick: r.id === pickupId(), x: slots[i].x, ty: slots[i].y, y: -60 - i * 26, vy: 0,
      delay: i * .1, st: 'fall', bounced: false, t: 0, lidY: 0, lidVy: 0, lidR: 0, glint: Math.random() * 4 })) };
  $('gReveal').classList.remove('hidden');
  $('gOk').classList.add('hidden'); $('gAll').classList.remove('hidden');
  fitRev();
}
function openItem(it) {
  if (it.st !== 'wait') return;
  it.st = 'open'; it.t = 0; it.lidVy = -260; it.lidR = 0;
  RS.pop(it.gi);
  burstR(it.x, it.ty + rv.ch / 2 - 30, [it.gr.color, '#ffffff', GRADES[it.gi].box[2]], 22, 160);
  if (it.gi >= 4) rv.cutQ.push(it);
}
function burstR(x, y, cols, n, sp, life = .8) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (.3 + Math.random() * .7);
    rv.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, life, max: life, c: cols[i % cols.length], s: Math.random() < .3 ? 3 : 2 });
  }
}
$('gAll').onclick = () => { if (!rv) return; for (const it of rv.items) { if (it.st === 'fall') { it.y = it.ty + rv.ch / 2 - 30; it.st = 'wait'; } openItem(it); } };
$('gOk').onclick = () => { $('gReveal').classList.add('hidden'); rv = null; revealing = false; render(); refreshBadge(); };
rc.addEventListener('click', e => {
  if (!rv) return;
  if (rv.cut) { if (rv.cut.t > .6) endCut(); return; }
  const r = rc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * RW, y = (e.clientY - r.top) / r.height * RH;
  const it = rv.items.find(i => Math.abs(i.x - x) < rv.cw / 2 && Math.abs(i.ty - y) < rv.ch / 2);
  if (it) openItem(it);
});
function endCut() {
  const c = rv.cut; rv.cut = null;
  const best = Math.max(...rv.items.map(i => i.gi));
  if (c && c.it.gi === best) banner(c.it.gr.name + ' 재료 획득! ' + MATS[c.it.id].name, true);
}
// 상자 (12x12 선물 그림을 뚜껑·몸통으로 나눠 그려요)
function drawBox(it, x, y, size, shake) {
  const s = SPR['gift_' + it.gr.id]; if (!s.img.complete) return;
  const k = size / 12, sx = Math.round(x - size / 2 + shake), sy = Math.round(y - size);
  if (it.st !== 'open') { rg.drawImage(s.img, sx, sy, size, size); return; }
  // 몸통 (아래 7줄)
  rg.drawImage(s.img, 0, 5 * 4, 48, 7 * 4, sx, sy + 5 * k, size, 7 * k);
  // 뚜껑 (위 5줄) 날아감
  rg.save(); rg.translate(sx + size / 2, sy + 2.5 * k + it.lidY); rg.rotate(it.lidR);
  rg.drawImage(s.img, 0, 0, 48, 5 * 4, -size / 2, -2.5 * k, size, 5 * k);
  rg.restore();
}
const pxStar = (x, y, c) => { rg.fillStyle = INK; rg.fillRect(x - 1, y - 1, 7, 7); rg.fillStyle = c; rg.fillRect(x + 2, y, 1, 5); rg.fillRect(x, y + 2, 5, 1); rg.fillRect(x + 1, y + 1, 3, 3); };
// 글씨를 안티에일리어싱 없이 또렷한 픽셀로 (갈무리 굵은 글씨 + 테두리)
const PXF = [[22, 'bold 22px Galmuri11'], [11, 'bold 11px Galmuri11'], [9, '9px Galmuri9'], [7, '7px Galmuri7']];
['bold 11px Galmuri11', 'bold 22px Galmuri11', '9px Galmuri9', '7px Galmuri7'].forEach(f => { try { document.fonts.load(f, '가A1'); } catch (e) {} });
let txtCache = new Map();
if (document.fonts) document.fonts.addEventListener('loadingdone', () => { txtCache = new Map(); });
const pxFont = size => (PXF.find(f => size >= f[0]) || PXF[PXF.length - 1]);
function fitText(text, max, size) {
  for (const [sz, font] of PXF) {
    if (sz > size) continue;
    rg.font = font;
    if (rg.measureText(text).width + 2 <= max) return sz;
  }
  return 7;
}
function pxTextCanvas(text, color, size) {
  const key = text + '|' + color + '|' + size;
  if (txtCache.has(key)) return txtCache.get(key);
  const [sz, font] = pxFont(size), o = sz >= 22 ? 2 : 1;
  const m = document.createElement('canvas').getContext('2d');
  m.font = font;
  const w = Math.ceil(m.measureText(text).width) + 2, h = sz + 6;
  m.canvas.width = w; m.canvas.height = h;
  m.font = font; m.textBaseline = 'top'; m.fillStyle = '#000'; m.fillText(text, 1, 2);
  const d = m.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) on[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  const out = document.createElement('canvas'); out.width = w + o * 2; out.height = h + o * 2;
  const c = out.getContext('2d');
  c.fillStyle = INK;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) c.fillRect(x, y, o * 2 + 1, o * 2 + 1);
  c.fillStyle = color;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) c.fillRect(x + o, y + o, 1, 1);
  if (txtCache.size > 400) txtCache = new Map();
  if (document.fonts && document.fonts.check(font, text)) txtCache.set(key, out);
  return out;
}
function outlineText(text, x, y, color, size) {
  const cv = pxTextCanvas(text, color, size);
  rg.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2));
}
// 픽셀 트레이딩 카드
function drawCard(it, cx, cy, w, h, t, scale = 1) {
  const gr = GRADES[it.gi], [bx, bd, br] = gr.box;
  w = Math.round(w * scale); h = Math.round(h * scale);
  const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  const rainbow = it.gi === 6, hue = c => rainbow ? `hsl(${(t * 140 + c) % 360},90%,62%)` : c;
  rg.fillStyle = 'rgba(0,0,0,.35)'; rg.fillRect(x + 4, y + 4, w, h);
  rg.fillStyle = INK; rg.fillRect(x, y, w, h);
  rg.fillStyle = hue(bx); rg.fillRect(x + 2, y + 2, w - 4, h - 4);
  rg.fillStyle = 'rgba(255,255,255,.45)'; rg.fillRect(x + 2, y + 2, w - 4, 2); rg.fillRect(x + 2, y + 2, 2, h - 4);
  rg.fillStyle = 'rgba(0,0,0,.3)'; rg.fillRect(x + 2, y + h - 4, w - 4, 2); rg.fillRect(x + w - 4, y + 2, 2, h - 4);
  // 별
  const n = it.gi + 1, sw = n * 8;
  for (let i = 0; i < n; i++) pxStar(Math.round(cx - sw / 2 + i * 8 + 1), y + 6, '#ffd166');
  // 그림 창 (등급별 무늬)
  const ax = x + 7, ay = y + 17, aw = w - 14, ah = h - 46;
  rg.fillStyle = INK; rg.fillRect(ax - 1, ay - 1, aw + 2, ah + 2);
  rg.fillStyle = hue(bd); rg.fillRect(ax, ay, aw, ah);
  rg.fillStyle = 'rgba(255,255,255,.12)';
  const pat = it.gi % 4;
  for (let yy = 0; yy < ah; yy += 6) for (let xx = 0; xx < aw; xx += 6) {
    if (pat === 0 && (xx + yy) % 12 === 0) rg.fillRect(ax + xx, ay + yy, 3, 3);
    if (pat === 1 && (xx / 6 + yy / 6) % 2 === 0) rg.fillRect(ax + xx, ay + yy, 6, 6);
    if (pat === 2 && xx % 12 === 0) rg.fillRect(ax + xx, ay + yy, 2, 6);
    if (pat === 3 && (xx + yy * 2) % 18 === 0) rg.fillRect(ax + xx, ay + yy, 4, 2);
  }
  if (it.gi >= 4) { // 반짝 띠
    const p = ((t * 60) % (aw + ah * 2)) - ah;
    rg.save(); rg.beginPath(); rg.rect(ax, ay, aw, ah); rg.clip();
    rg.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < ah; i += 2) rg.fillRect(ax + p + i * .6, ay + ah - i - 2, 6, 2);
    rg.restore();
  }
  const ss = SPR[MATS[it.id].spr], isz = Math.min(aw - 10, ah - 8, 72 * scale);
  if (ss.img.complete) rg.drawImage(ss.img, Math.round(cx - isz / 2), Math.round(ay + ah / 2 - isz / 2 + Math.round(Math.sin(t * 4) * 1)), Math.round(isz), Math.round(isz));
  // 등급 · 이름표
  rg.fillStyle = INK; rg.fillRect(x + 5, y + h - 27, w - 10, 22);
  rg.fillStyle = '#241a3a'; rg.fillRect(x + 6, y + h - 26, w - 12, 20);
  const nm = MATS[it.id].name, fs = fitText(nm, w - 16, Math.round(12 * scale));
  outlineText(nm, cx, y + h - 19, '#fff6e6', fs);
  const gs = fitText(gr.name, w - 16, Math.round(9 * scale));
  outlineText(gr.name, cx, y + h - 9, hue(gr.color), gs);
  // 테두리 반짝 (전설 이상)
  if (it.gi >= 4) {
    const per = (w + h) * 2, p = (t * 120 + it.glint * 50) % per;
    const pos = p < w ? [x + p, y] : p < w + h ? [x + w - 2, y + p - w] : p < w * 2 + h ? [x + w - (p - w - h), y + h - 2] : [x, y + h - (p - w * 2 - h)];
    rg.fillStyle = '#ffffff'; rg.fillRect(Math.round(pos[0]) - 1, Math.round(pos[1]) - 1, 4, 4);
  }
  if (it.isNew) { rg.fillStyle = INK; rg.fillRect(x - 3, y - 10, 30, 13); rg.fillStyle = '#e63946'; rg.fillRect(x - 2, y - 9, 28, 11); outlineText('NEW', x + 12, y - 4, '#ffffff', 9); }
  if (it.pick) { rg.fillStyle = INK; rg.fillRect(x + w - 45, y - 10, 48, 13); rg.fillStyle = '#ff4d8d'; rg.fillRect(x + w - 44, y - 9, 46, 11); outlineText('PICK UP', x + w - 21, y - 4, '#ffffff', 9); }
}
function revealFrame(now) {
  if (rv.last === null) rv.last = now;   // 첫 프레임은 시간 0부터
  const dt = Math.max(0, Math.min(.05, (now - rv.last) / 1000)); rv.last = now; rv.t += dt;
  const t = rv.t, R = rv;
  // 컷신 중에는 컷신만
  if (!R.cut && R.cutQ.length && R.cutQ[0].t > .3) {
    const it = R.cutQ.shift(); R.cut = { it, t: 0, fw: 0 }; RS.boom(); setTimeout(() => RS.fan(it.gi), 350);
  }
  $('gAll').style.visibility = R.cut ? 'hidden' : '';
  if (R.cut) { R.cut.t += dt; drawCut(dt); return; }
  // 상자 움직임
  let allWait = true;
  for (const it of R.items) {
    const floor = it.ty + R.ch / 2 - 30;
    if (it.st === 'fall') {
      allWait = false;
      if (t < it.delay) continue;
      it.vy += 1500 * dt; it.y += it.vy * dt;
      if (it.y >= floor) {
        it.y = floor;
        if (!it.bounced) { it.bounced = true; it.vy = -it.vy * .28; RS.land(); burstR(it.x, floor, ['#ffffff', '#dfe8f5'], 8, 60, .4); }
        else { it.st = 'wait'; it.vy = 0; it.t = 0; }
      }
    } else if (it.st === 'wait') {
      it.t += dt;
      if (it.gi >= 3 && Math.random() < dt * 14) rv.parts.push({ x: it.x + (Math.random() - .5) * 40, y: floor - Math.random() * 40, vx: 0, vy: -30, life: .5, max: .5, c: it.gr.color, s: 2 });
      if (it.gi >= 3 && Math.random() < dt * 6) RS.shake();
    } else if (it.st === 'open') {
      it.t += dt; it.lidVy += 900 * dt; it.lidY += it.lidVy * dt; it.lidR += dt * 6;
    }
  }
  // 자동으로 하나씩 열기
  if (allWait && !R.done) {
    R.autoT = (R.autoT || 0) - dt;
    if (R.autoT <= 0) { const nx = R.items.find(i => i.st === 'wait'); if (nx) { openItem(nx); R.autoT = R.single ? .9 : .32; } }
  }
  if (!R.done && R.items.every(i => i.st === 'open' && i.t > .6) && !R.cut && !R.cutQ.length) {
    R.done = true; $('gOk').classList.remove('hidden'); $('gAll').classList.add('hidden');
  }
  for (const p of R.parts) { p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  R.parts = R.parts.filter(p => p.life > 0);
  // 그리기
  rg.imageSmoothingEnabled = false;
  const best = Math.max(...R.items.filter(i => i.st === 'open').map(i => i.gi), 0);
  drawRays(rg, RW, RH, RW / 2, RH / 2, t, best >= 4 ? GRADES[best].box[1] : '#2a1f48', '#160f2c', 18);
  rg.fillStyle = 'rgba(22,15,44,.55)'; rg.fillRect(0, 0, RW, RH);
  outlineText(R.done ? (R.single ? GRADES[R.items[0].gi].name + ' 재료!' : '뽑기 결과') : '두근두근...', RW / 2, 26, R.done && best >= 4 ? GRADES[best].color : '#ffd166', 22);
  for (const it of R.items) {
    const floor = it.ty + R.ch / 2 - 30, bs = R.single ? 72 : 48;
    if (it.st === 'open') {
      // 빛줄기
      const k = Math.max(0, 1 - it.t / .7);
      if (k > 0) { rg.globalAlpha = k * .8; rg.fillStyle = it.gr.color; rg.fillRect(it.x - 10, 0, 20, floor); rg.fillStyle = '#ffffff'; rg.fillRect(it.x - 4, 0, 8, floor); rg.globalAlpha = 1; }
      if (it.t < .45) {
        drawBox(it, it.x, floor, bs, 0);
        const rise = Math.min(1, it.t / .4), ss = SPR[MATS[it.id].spr];
        if (ss.img.complete) rg.drawImage(ss.img, Math.round(it.x - 18 * (1 + rise)), Math.round(floor - 20 - rise * 50 - 18 * (1 + rise)), Math.round(36 * (1 + rise)), Math.round(36 * (1 + rise)));
      } else {
        const f = Math.min(1, (it.t - .45) / .15);
        if (f < 1) { rg.fillStyle = '#ffffff'; rg.globalAlpha = 1 - f; rg.fillRect(it.x - R.cw / 2 * f, it.ty - R.ch / 2 * f, R.cw * f, R.ch * f); rg.globalAlpha = 1; }
        drawCard(it, it.x, it.ty, R.cw, R.ch, t, f < 1 ? .85 + f * .15 : 1);
      }
    } else if (it.st === 'fall' && t < it.delay) {
      continue;
    } else {
      const sh = it.st === 'wait' && it.gi >= 3 ? Math.round(Math.sin(t * 40) * (it.gi - 2)) : 0;
      if (it.st === 'wait') { rg.fillStyle = 'rgba(0,0,0,.3)'; rg.fillRect(it.x - bs / 2 + 4, floor - 2, bs - 8, 4); }
      drawBox(it, it.x, it.y, bs, sh);
    }
  }
  for (const p of R.parts) { rg.globalAlpha = Math.max(0, p.life / p.max); rg.fillStyle = p.c; rg.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  rg.globalAlpha = 1;
}
// 전설 · 신화 · 기적 컷신
function drawCut(dt) {
  const c = rv.cut, it = c.it, t = c.t, gr = GRADES[it.gi];
  const cols = it.gi === 6 ? ['#ff4d8d', '#ffd166', '#06d6a0', '#4cc9f0', '#c77dff'] : it.gi === 5 ? ['#ff4d8d', '#ffa0c8', '#ffffff'] : ['#ffd166', '#fff3b0', '#ffffff'];
  rg.imageSmoothingEnabled = false;
  if (t < .35) { rg.fillStyle = INK; rg.fillRect(0, 0, RW, RH); rg.fillStyle = gr.color; const r = t / .35 * 8; rg.fillRect(RW / 2 - r, RH / 2 - r, r * 2, r * 2); return; }
  const tt = t - .35;
  // 빛줄기
  rg.fillStyle = '#120c22'; rg.fillRect(0, 0, RW, RH);
  for (let i = 0; i < 20; i++) {
    const a0 = tt * .5 + i * Math.PI / 10, a1 = a0 + Math.PI / 20;
    rg.fillStyle = it.gi === 6 ? `hsl(${(i * 36 + tt * 160) % 360},85%,55%)` : i % 2 ? gr.box[1] : gr.color;
    rg.beginPath(); rg.moveTo(RW / 2, RH / 2); rg.lineTo(RW / 2 + Math.cos(a0) * 800, RH / 2 + Math.sin(a0) * 800); rg.lineTo(RW / 2 + Math.cos(a1) * 800, RH / 2 + Math.sin(a1) * 800); rg.fill();
  }
  if (tt < .15) { rg.fillStyle = '#ffffff'; rg.globalAlpha = 1 - tt / .15; rg.fillRect(0, 0, RW, RH); rg.globalAlpha = 1; }
  // 불꽃놀이
  c.fw -= dt;
  if (c.fw <= 0) { c.fw = .35; const fx = 60 + Math.random() * (RW - 120), fy = 40 + Math.random() * 140; burstR(fx, fy, cols, 36, 170, 1.1); rTone(1200 + Math.random() * 600, .06, 'square', .02); }
  for (const p of rv.parts) { p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  rv.parts = rv.parts.filter(p => p.life > 0);
  for (const p of rv.parts) { rg.globalAlpha = Math.max(0, p.life / p.max); rg.fillStyle = p.c; rg.fillRect(Math.round(p.x), Math.round(p.y), 3, 3); }
  rg.globalAlpha = 1;
  // 큰 재료 그림
  const ss = SPR[MATS[it.id].spr], sz = Math.round(Math.min(1, tt / .25) * 144), bob = Math.round(Math.sin(tt * 4) * 4);
  rg.fillStyle = 'rgba(18,12,34,.5)'; rg.fillRect(RW / 2 - 90, RH / 2 - 120, 180, 170);
  if (ss.img.complete && sz > 0) rg.drawImage(ss.img, Math.round(RW / 2 - sz / 2), Math.round(RH / 2 - 40 - sz / 2 + bob), sz, sz);
  // 이름이 쾅!
  if (tt > .3) {
    const k = Math.max(1, 3 - (tt - .3) * 12), shake = tt < .5 ? Math.round((Math.random() - .5) * 6) : 0;
    rg.save(); rg.translate(RW / 2 + shake, RH / 2 + 62); rg.scale(k, k);
    outlineText(MATS[it.id].name, 0, 0, it.gi === 6 ? `hsl(${(tt * 200) % 360},90%,65%)` : '#ffffff', 26);
    rg.restore();
    const n = it.gi + 1;
    for (let i = 0; i < n; i++) pxStar(Math.round(RW / 2 - n * 6 + i * 12), RH / 2 + 86, '#ffd166');
    outlineText(gr.name + (it.pick ? ' · 오늘의 픽업!' : '') + (it.isNew ? ' · NEW' : ''), RW / 2, RH / 2 + 110, gr.color, 14);
  }
  if (tt > 1 && Math.sin(tt * 6) > -.3) outlineText('눌러서 계속', RW / 2, RH - 18, '#fff6e6', 12);
  if (tt > 4.5) endCut();
}
// 테스트용: 연출을 프레임 단위로 진행
window.gachaDebugStep = sec => { for (let i = 0; i < sec * 60 && rv; i++) revealFrame((rv.last === null ? 0 : rv.last) + 1000 / 60); };
setInterval(() => { refreshBadge(); if (!revealing) render(false); const m = $('gMoney'); if (m) m.textContent = fmt(S.money); }, 500);
})();
