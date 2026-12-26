// 픽셀 그림: 전부 코드로 한 칸씩 찍음
'use strict';
const OUT = '#1b1424';
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function px(g, x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
function spr(rows, pal) {
  const c = canvas(16, 16), g = c.getContext('2d');
  for (let y = 0; y < 16; y++) {
    const r = rows[y] || '';
    for (let x = 0; x < 16; x++) {
      const k = r[x];
      if (!k || k === '.') continue;
      const col = k === 'O' ? (pal.O || OUT) : pal[k];
      if (col) px(g, x, y, col);
    }
  }
  return c;
}
function flipC(c) {
  const n = canvas(c.width, c.height), g = n.getContext('2d');
  g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
  return n;
}

// ---------- 사람 ----------
const HEADS = {
  helm: ['................', '......OOOO......', '....OOHHHHOO....', '...OHHHHHHHHO...', '...OHAAAAAAHO...'],
  hat:  ['........OO......', '.......OHHO.....', '......OHHHHO....', '...OOOHHAHHOOO..', '..OHHHHHHHHHHHO.'],
  hood: ['................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '..OHHHHHHHHHHO..'],
  hair: ['................', '.....OOOOOO.....', '....OHHHHHHO....', '...OHHHHHHHHO...', '...OHHHHHHHHO...'],
};
function charRows(style, face, frame) {
  const wrap = s => style === 'hood' ? '..OH' + s + 'HO..' : '...O' + s + 'O...';
  const f = face === 'up' ? ['HHHHHHHH', 'HHHHHHHH', 'HHHHHHHH']
          : face === 'side' ? ['HHSSSSSS', 'HHSSSSES', 'HHSSSSSS'] : ['SSSSSSSS', 'SESSSSES', 'SSSSSSSS'];
  const legs = frame ? ['....OPPOOPPO....', '...OPPO..OPPO...', '...OBBO..OBBO...'] : ['....OPPOOPPO....', '....OPPOOPPO....', '....OBBOOBBO....'];
  return [...HEADS[style], ...f.map(wrap), '....OOSSSSOO....', '...OCCCCCCCCO...', '..OSCCCAACCCSO..', '..OSCCCCCCCCSO..', '...OCCCCCCCCO...', ...legs];
}
const NPC_LOOK = {
  chief: ['hair', '#e8e8e8', '#d8b25a', '#8b5a2b'], shop: ['hair', '#6b3d1e', '#ffffff', '#e3a32e'], healer: ['hair', '#f4b6cf', '#e8414f', '#f4f4f4'],
  master: ['hat', '#2a2a4a', '#ffd84a', '#4a3a8a'], smith: ['hair', '#3a2a1a', '#ff8a2a', '#6a6a72'], daily: ['hood', '#a05a2a', '#ffe04a', '#c87a3a'],
  keeper: ['helm', '#8a7a5a', '#d8b25a', '#5a6a4a'], captain: ['helm', '#1a2a5a', '#ffd84a', '#24408a'], sailor: ['hair', '#202020', '#ffffff', '#3a8ac8'],
};
const charCache = {};
function getChar(key, tier = 0, dye = '') {
  const ck = key + ':' + tier + ':' + (dye || '');
  if (charCache[ck]) return charCache[ck];
  const look = NPC_LOOK[key] || CLASSES[key].look;
  const pal = { H: look[1], A: tier >= 3 ? '#ffffff' : look[2], C: look[3], S: '#f6cfa6', E: '#20142a', P: '#4a3428', B: '#2a1c16' };
  if (tier >= 4) pal.O = '#4a2a00';
  if (dye) pal.A = dye;
  const mk = (face, fr) => spr(charRows(look[0], face, fr), pal);
  const right = [mk('side', 0), mk('side', 1)];
  return charCache[ck] = [[mk('down', 0), mk('down', 1)], right.map(flipC), right, [mk('up', 0), mk('up', 1)]];
}
const DUMMY_SPR = spr(['................', '.....OOOOOO.....', '....OYYYYYYO....', '....OYOYYOYO....', '....OYYYYYYO....', '....OYOOOOYO....', '.....OOOOOO.....',
  '.OOOOOOWWOOOOOO.', '.OWWWWWWWWWWWWO.', '.OOOOOYRRYOOOOO.', '.....OYYYYO.....', '.....OYRRYO.....', '.....OOOOOO.....', '.......OWO......', '.......OWO......', '.....OOOOOO.....'],
  { Y: '#e8c870', W: '#8a5a2e', R: '#c8443a' });

// ---------- 몬스터 (A: 몸 색, B: 무늬 색) ----------
const SHAPES = {
  slime: ['', '', '', '', '', '......OOOO......', '....OOAAAAOO....', '...OAAWAAAAAO...', '..OAAWWAAAAAAO..', '..OAAAAAAAAAAO..',
    '..OAAOAAAAOAAO..', '..OAAOAAAAOAAO..', '..OAAAAAAAAAAO..', '..OBAAAAAAAABO..', '...OBBBBBBBBO...', '....OOOOOOOO....'],
  mushroom: ['', '', '.....OOOOOO.....', '...OOAAAAAAOO...', '..OAAWWAAAAAAO..', '.OAAWWAAAWWAAAO.', '.OAAAAAAAWWAAAO.', '.OOOOOOOOOOOOOO.',
    '....OBBBBBBO....', '....OBOBBOBO....', '....OBOBBOBO....', '....OBBBBBBO....', '....OBBBBBBO....', '...OOBBOOBBOO...', '...OAAO..OAAO...', '....OO....OO....'],
  beast: ['', '', '', '...........O.O..', '..........OAOAO.', 'O.........OAAAAO', 'OA.......OAAWAAO', '.OAOOOOOOAAAAANO',
    '..OAAAAAAAAAAOO.', '..OAAAAAAAAAAO..', '..OABBBBBBAAAO..', '..OAAOOOOOOAAO..', '..OAO.....OAO...', '..OAO.....OAO...', '..OOO.....OOO...'],
  skeleton: ['', '.....OOOOOO.....', '....OAAAAAAO....', '...OAAAAAAAAO...', '...OAOOAAOOAO...', '...OAOBAAOBAO...', '...OAAAOOAAAO...', '....OAAAAAAO....',
    '.....OAOAOAO....', '....OOOAAOOO....', '...OAOABBAOAO...', '...OAOOAAOOAO...', '....O.OAAO.O....', '.....OAOOAO.....', '.....OAO.OAO....', '.....OO...OO....'],
  golem: ['', '....OOOOOOOO....', '....OAAAAAAO....', '....OAWAAWAO....', '....OAAAAAAO....', '.OOOOOBBBBOOOOO.', 'OAAAOAAAAAAOAAAO', 'OAAAOAABBAAOAAAO',
    'OABAOAABBAAOABAO', 'OAAAOAAAAAAOAAAO', '.OOOOAAAAAAOOOO.', '....OBBBBBBO....', '....OAAOOAAO....', '....OAAOOAAO....', '...OAAAOOAAAO...', '...OOOOOOOOOO...'],
  spider: ['', '', '', '', '..O..........O..', '.OAO.OOOOOO.OAO.', 'OAO.OAAAAAAO.OAO', '.OAOAAABBAAAOAO.', '..OAAAAAAAAAAO..', 'OOOAWOAAAAOWAOOO',
    'OAOAAAAAAAAAAOAO', '...OAAOOOOAAO...', '..OAOOA..AOOAO..', '.OAO.OO..OO.OAO.', '.OO..........OO.'],
  serpent: ['', '', '.........OOOO...', '........OAAAAO..', '........OAWAOAO.', '........OAAAAOBB', '.........OAAO...', '.........OAAO...', '....OOOOOOAAO...',
    '...OAAAAAAAAO...', '..OAABBBBBBO....', '..OAAOOOOOO.....', '..OAAAAAAAAAOO..', '...OBBBBBBBBAAO.', '....OOOOOOOOOO..'],
  fish: ['', '', '', '', '......OOOOO.....', '.O...OAAAAAOO...', 'OAO.OAAAAAAAAO..', 'OAAOAAAAAAAWOAO.', 'OAAAAAAAAAAAAAAO', 'OAAOAAABBBBBBBO.',
    'OAO.OAAABWBWBO..', '.O...OOAAAAOO...', '.......OOOO.....'],
  ghost: ['', '.....OOOOOO.....', '...OOAAAAAAOO...', '..OAAAAAAAAAAO..', '..OAAWWAAWWAAO..', '.OAAAWOAAWOAAAO.', '.OAAAAAAAAAAAAO.', '.OAAAAABBAAAAAO.',
    '.OAAAAAAAAAAAAO.', '.OAAAAAAAAAAAAO.', '.OABAOAABAOABAO.', '.OBO.OBOOBO.OBO.', '..O...O..O...O..'],
  bat: ['', '', '.....O....O.....', '.....OAOOAO.....', '.O...OAAAAO...O.', 'OBO..OWAAWO..OBO', 'OBBOOAAAAAAOOBBO', 'OBBBOAAOOAAOBBBO', 'OBBBBOAAAAOBBBBO',
    'OBOBBOAAAAOBBOBO', 'O.O.OOAAAAOO.O.O', '......OAAO......', '.....OO..OO.....'],
  dragon: ['', '..O.......O.....', '.OBO.....OBO.OO.', '.OBBO...OBBOOAAO', '.OBBBO.OBBBOAWAO', '.OBBBBOBBBBOAAAO', '..OBBBOBBBOAAOOO', '...OOOOOOOAAO...',
    'O....OAAAAAAO...', 'AO..OAABBBAAAO..', 'OAOOAAABBBBAAO..', '.OAAAAAABBBAAO..', '..OOOOAAOOAAO...', '.....OAO..OAO...', '.....OOO..OOO...'],
};
const monCache = {};
function getMonSpr(id) {
  if (monCache[id]) return monCache[id];
  const d = World.MONSTERS[id];
  let rows = SHAPES[d.shape];
  const c = spr(rows, { A: d.c1, B: d.c2, W: '#ffffff', N: '#222222' });
  if (d.boss) { // 보스는 왕관
    const g = c.getContext('2d');
    g.fillStyle = OUT; g.fillRect(4, 0, 8, 4);
    g.fillStyle = '#ffd84a'; g.fillRect(5, 2, 6, 1); g.fillRect(5, 1, 1, 1); g.fillRect(8, 1, 1, 1); g.fillRect(10, 1, 1, 1);
    px(g, 7, 2, '#ff3a4a');
  }
  return monCache[id] = [c, flipC(c)];
}

// ---------- 아이콘 ----------
const ICON_ROWS = {
  scythe: ['', '...OOOOOOO......', '..OLLLLLLLOO....', '.OLLOOOOOLLOOO..', '.OLO.....OOOBO..', '.OO.......OBO...', '.........OBO....', '........OBO.....', '.......OBO......', '......OBO.......', '.....OAO........', '....OBO.........', '...OBO..........', '..OBO...........', '..OO............'],
  potion: ['', '......OOOO......', '......OWWO......', '.......OO.......', '......OLLO......', '.....OLLLLO.....', '....OLLLLLLO....', '....OLWLLLLO....', '....OLWLLLLO....', '....OLLLLLLO....', '.....OLLLLO.....', '......OOOO......'],
  sword: ['', '............OOO.', '...........OLLO.', '..........OLLO..', '.........OLLO...', '........OLLO....', '.......OLLO.....', '..OO..OLLO......', '..OAOOLLO.......', '...OAALO........', '....OAAO........', '...OBOOAO.......', '..OBO..OAO......', '.OBO....OO......', '.OO.............'],
  axe: ['', '.....OOOO.......', '....OLLLLO.OO...', '...OLLLLLLOBO...', '...OLLLLLOBO....', '...OLLLLOBOLO...', '....OLLOBOLLLO..', '.....OOBOLLLLO..', '.....OBO.OLLO...', '....OBO...OO....', '...OBO..........', '..OBO...........', '.OBO............', '.OO.............'],
  dagger: ['', '', '', '..........OOO...', '.........OLLO...', '........OLLO....', '.......OLLO.....', '....OOOLLO......', '....OAOLO.......', '.....OAO........', '....OBOAO.......', '...OBO.OO.......', '...OO...........'],
  staff: ['', '..........OOO...', '.........OLLLO..', '.........OLWLO..', '.........OLLLO..', '........OBOOO...', '.......OBO......', '......OBO.......', '.....OBO........', '....OBO.........', '...OBO..........', '..OBO...........', '.OBO............', '.OO.............'],
  bow: ['', '....OOO.........', '...OLLLO........', '....OOLLO.......', '...W..OLLO......', '...W...OLO......', '...W...OLO......', '...W...OLO......', '...W...OLO......', '...W...OLO......', '...W..OLLO......', '....OOLLO.......', '...OLLLO........', '....OOO.........'],
  gun: ['', '', '', '', '..OOOOOOOOOOOO..', '..OLLLLLLLLLLO..', '..OAAAAAAOOOOO..', '..OBBBOAOO......', '..OBBOOOO.......', '.OBBO...........', '.OBBO...........', '.OOOO...........'],
  fist: ['', '', '', '....OOOOOO......', '...OLOLOLOO.....', '...OLOLOLOLO....', '...OLLLLLLLO....', '..OOLLLLLLLO....', '..OLOLLLLLLO....', '..OLLLLLLLO.....', '...OOAAAAO......', '....OAAAAO......', '....OOOOOO......'],
  armor: ['', '', '...OOO....OOO...', '..OLLLOOOOLLLO..', '..OLLLLLLLLLLO..', '..OOLLLWWLLLOO..', '...OLLLWWLLLO...', '...OLLLLLLLLO...', '...OLLLLLLLLO...', '...OLLLLLLLLO...', '...OLLLLLLLLO...', '...OOOOOOOOOO...'],
  helmet: ['', '', '.....OOOOOO.....', '...OOLLLLLLOO...', '..OLLWLLLLLLLO..', '..OLWLLLLLLLLO..', '..OLLLLLLLLLLO..', '..OAAAAAAAAAAO..', '..OLLOOOOOOLLO..', '..OLO......OLO..', '..OOO......OOO..'],
  boots: ['', '', '', '...OOOO..OOOO...', '...OLLO..OLLO...', '...OLLO..OLLO...', '...OLWO..OLWO...', '...OLLO..OLLO...', '...OLLOO.OLLOO..', '..OLLLLOOLLLLO..', '..OAAAAOOAAAAO..', '..OOOOOOOOOOOO..'],
  ring: ['', '', '.......OO.......', '......OWLO......', '.....OOLLOO.....', '....OAOOOOAO....', '...OAO....OAO...', '...OAO....OAO...', '...OAO....OAO...', '....OAOOOOAO....', '.....OAAAAO.....', '......OOOO......'],
  neck: ['', '..O..........O..', '..AO........OA..', '...AO......OA...', '....AOO..OOA....', '.....AAOOAA.....', '.......OO.......', '......OLLO......', '.....OLWLLO.....', '.....OLLLLO.....', '......OLLO......', '.......OO.......'],
  blob: ['', '', '', '', '', '......OOOO......', '....OOLLLLOO....', '...OLLWLLLLLO...', '...OLWLLLLLLO...', '...OLLLLLLLLO...', '....OOLLLLOO....', '......OOOO......'],
  gem: ['', '', '', '.....OOOOOO.....', '....OLWLLLLO....', '...OLWLLLLLLO...', '...OOOOOOOOOO...', '....OLLLLLLO....', '.....OLLLLO.....', '......OLLO......', '.......OO.......'],
  book: ['', '', '...OOOOOOOOOO...', '...OLLLLLLLLOW..', '...OLAAAAAALOW..', '...OLLLLLLLLOW..', '...OLLAAAALLOW..', '...OLLLLLLLLOW..', '...OLLLLLLLLOW..', '...OLLLLLLLLOW..', '...OOOOOOOOOOW..', '....WWWWWWWWWW..'],
};
const iconCache = {};
function getIcon(name, col) {
  const k = name + col;
  if (!iconCache[k]) { const c = spr(ICON_ROWS[name], { L: col, W: '#ffffff', A: '#ffd34d', B: '#7a4a24' }); iconCache[k] = { c, f: flipC(c), url: c.toDataURL() }; }
  return iconCache[k];
}

// ---------- 땅 타일 ----------
function mkTile(seed, fn) { const c = canvas(16, 16); fn(c.getContext('2d'), World.rng(seed)); return c; }
function noise(g, r, cols, n) { for (let i = 0; i < n; i++) px(g, r() * 16 | 0, r() * 16 | 0, cols[r() * cols.length | 0]); }
const flat = (base, dots, n = 20) => (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 16, 16); noise(g, r, dots, n); };
function disc(g, cx, cy, rad, rim, hi, col) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d < rad) px(g, x, y, d > rad - 1 ? rim : (x - cx) + (y - cy) < -3 ? hi : col);
  }
}
const grassBase = flat('#5fae4e', ['#6cbf58', '#529a43'], 22);
const wallBase = g => {
  g.fillStyle = '#b9844f'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#8b5a2e';
  for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1);
  for (let i = 0; i < 4; i++) g.fillRect(i % 2 ? 4 : 11, i * 4, 1, 3);
};
const T_ = World.T, TILES = [], vary = (id, seeds, fn) => TILES[id] = seeds.map(s => mkTile(s, fn));
vary(T_.GRASS, [1, 2, 3], grassBase);
vary(T_.GRASS2, [4, 5], (g, r) => { grassBase(g, r); for (let i = 0; i < 4; i++) { const x = 1 + r() * 13 | 0, y = 3 + r() * 11 | 0; px(g, x, y, '#3f8535'); px(g, x + 1, y - 1, '#3f8535'); px(g, x + 2, y, '#3f8535'); } });
vary(T_.FOREST, [31, 32, 33], flat('#3c7a3e', ['#478a46', '#2f6434', '#5a5030'], 30));
vary(T_.PATH, [6, 7], flat('#d4b27c', ['#c49c64', '#e2c592']));
for (const [id, base, hi, dots] of [[T_.WATER, '#3b7fd9', '#7cb4f2', '#3573c8'], [T_.SHALLOW, '#6cc4d8', '#c0eef4', '#5fb4ca'], [T_.LAVA, '#e8531a', '#ffd23a', '#c23a10']])
  TILES[id] = [0, 1].map(f => mkTile(8, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 16, 16); noise(g, r, [dots], 14); g.fillStyle = hi; for (let k = 0; k < 3; k++) g.fillRect((k * 6 + f * 3) % 12, (k * 5 + f * 2) % 16, 4, 1); }));
vary(T_.TREE, [9, 10], (g, r) => { grassBase(g, r); g.fillStyle = '#6b4426'; g.fillRect(7, 11, 2, 4); disc(g, 7.5, 6.5, 6.8, '#1f5424', '#4aa851', '#2e7432'); });
vary(T_.PINE, [24], (g, r) => { flat('#eef4fa', ['#dbe6f2'])(g, r); g.fillStyle = '#6b4426'; g.fillRect(7, 12, 2, 3);
  for (let i = 0; i < 12; i++) { const w = (i % 4) + 1 + (i / 4 | 0); g.fillStyle = i % 4 === 0 ? '#ffffff' : '#2a6a52'; g.fillRect(8 - w, i + 1, w * 2, 1); } });
TILES[T_.WALL] = [mkTile(11, wallBase)];
vary(T_.ROOF, [12], g => { g.fillStyle = '#c4463a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#8e2e26'; for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1);
  for (let row = 0; row < 4; row++) for (let x = row % 2 ? 2 : 6; x < 16; x += 8) g.fillRect(x, row * 4, 1, 3); });
vary(T_.FLOWER, [13, 14], (g, r) => { grassBase(g, r); for (let i = 0; i < 3; i++) { const x = 2 + r() * 11 | 0, y = 2 + r() * 11 | 0, c = ['#ffffff', '#ff8ac8', '#ffe04a'][i];
  px(g, x, y - 1, c); px(g, x - 1, y, c); px(g, x + 1, y, c); px(g, x, y + 1, c); px(g, x, y, '#ffb020'); } });
vary(T_.SAND, [15, 16], flat('#e0cc98', ['#c8b07a', '#eedcae']));
vary(T_.DUNE, [34, 35], (g, r) => { flat('#e8c070', ['#d8a858', '#f4d490'])(g, r); g.fillStyle = '#d4a250'; for (let i = 0; i < 2; i++) { const x = r() * 8 | 0, y = 3 + r() * 10 | 0; g.fillRect(x, y, 5, 1); g.fillRect(x + 5, y + 1, 3, 1); } });
vary(T_.FENCE, [17], (g, r) => { grassBase(g, r); g.fillStyle = '#8a5a2e'; g.fillRect(0, 6, 16, 2); g.fillRect(0, 11, 16, 2); g.fillRect(2, 3, 2, 12); g.fillRect(12, 3, 2, 12); });
vary(T_.ROCK, [18], (g, r) => { flat('#e0cc98', ['#c8b07a'])(g, r); disc(g, 7.5, 9, 6.5, '#4a4a58', '#b8b8c8', '#88889a'); });
vary(T_.DOOR, [19], g => { wallBase(g); g.fillStyle = '#3a2210'; g.fillRect(3, 2, 10, 14); g.fillStyle = '#5a3519'; g.fillRect(4, 3, 8, 13); g.fillStyle = '#ffd34d'; g.fillRect(10, 10, 1, 1); });
vary(T_.DARK, [20, 21], (g, r) => { flat('#3b3050', ['#46395e'], 14)(g, r); g.fillStyle = '#2b2240'; g.fillRect(0, 7, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(5, 0, 1, 7); g.fillRect(12, 8, 1, 7); });
vary(T_.STONE, [22, 23], (g, r) => { flat('#b0afb8', ['#c6c5cd'], 10)(g, r); g.fillStyle = '#8d8c98'; for (let y = 4; y < 16; y += 5) g.fillRect(0, y, 16, 1); for (let row = 0; row < 4; row++) for (let x = row % 2 ? 3 : 9; x < 16; x += 12) g.fillRect(x, row * 5, 1, 4); });
vary(T_.SNOW, [25, 26, 27], flat('#eef4fa', ['#dbe6f2', '#ffffff']));
vary(T_.ICE, [28], (g, r) => { flat('#b8e0f4', ['#d8f2ff'])(g, r); g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { g.fillRect(3 + i, 8 - i, 1, 1); g.fillRect(9 + i, 13 - i, 1, 1); } });
vary(T_.ASH, [36, 37, 38], flat('#5a4a4a', ['#6a5858', '#463838', '#8a4a30'], 26));
vary(T_.BASALT, [39], (g, r) => { flat('#38303a', ['#443a48'])(g, r); g.fillStyle = '#c84a1a'; for (let i = 0; i < 3; i++) g.fillRect(r() * 12 | 0, r() * 15 | 0, 3, 1); });
vary(T_.CACTUS, [40], (g, r) => { flat('#e8c070', ['#d8a858'])(g, r); g.fillStyle = OUT; g.fillRect(6, 1, 4, 14); g.fillRect(2, 4, 3, 6); g.fillRect(11, 6, 3, 6); g.fillStyle = '#3a9a4a'; g.fillRect(7, 2, 2, 13); g.fillRect(3, 5, 1, 4); g.fillRect(3, 8, 4, 1); g.fillRect(12, 7, 1, 4); g.fillRect(9, 10, 4, 1); });
vary(T_.CORAL, [41], (g, r) => { flat('#6cc4d8', ['#5fb4ca'])(g, r); disc(g, 7.5, 8.5, 6.5, '#8a2a5a', '#ff9ac0', '#e0608a'); noise(g, r, ['#ffd0e0'], 6); });
vary(T_.CLOUD, [42, 43], (g, r) => { flat('#f4f2ff', ['#ffffff', '#e0dcf8'], 16)(g, r); g.fillStyle = '#e4e0fa'; for (let i = 0; i < 2; i++) { const x = r() * 9 | 0, y = 3 + r() * 10 | 0; g.fillRect(x + 1, y - 1, 4, 1); g.fillRect(x, y, 7, 1); } });
vary(T_.SKY, [44, 45], flat('#5a94e8', ['#72a8f0', '#8abcf8'], 8));
vary(T_.PILLAR, [46], g => { g.fillStyle = '#c8c4d8'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#ffffff'; g.fillRect(3, 0, 3, 16); });
vary(T_.PLANK, [47], g => { g.fillStyle = '#b88850'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#8a5a2e'; for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1); g.fillRect(2, 1, 1, 1); g.fillRect(13, 9, 1, 1); });
vary(T_.ABYSS, [48, 49, 50], flat('#241a38', ['#38285a', '#140c24', '#8a3ac8'], 22));
vary(T_.CRYSTAL, [51], (g, r) => { flat('#241a38', ['#38285a'])(g, r); for (let i = 0; i < 13; i++) { const w = i < 5 ? i : Math.max(0, 12 - i) / 1.4 | 0; g.fillStyle = OUT; g.fillRect(7 - w, i + 1, w * 2 + 2, 1); g.fillStyle = '#c04aff'; g.fillRect(8 - w, i + 1, w, 1); g.fillStyle = '#ff8ad8'; g.fillRect(8, i + 1, w, 1); } });
const MINI_COL = ['#5fae4e', '#529a43', '#d4b27c', '#3b7fd9', '#2e7432', '#b9844f', '#c4463a', '#7cc46a', '#e0cc98', '#8a5a2e', '#88889a', '#5a3519', '#3b3050', '#b0afb8',
  '#eef4fa', '#b8e0f4', '#2a6a52', '#5a4a4a', '#e8531a', '#38303a', '#e8c070', '#3a9a4a', '#6cc4d8', '#e0608a', '#f4f2ff', '#5a94e8', '#ffffff', '#b88850', '#241a38', '#c04aff', '#3c7a3e'];
MINI_COL[World.T.STARGRASS] = '#4a5ab0'; MINI_COL[World.T.RUST] = '#9a6a4a'; MINI_COL[World.T.SWAMP] = '#3a6a52'; MINI_COL[World.T.CHAOS] = '#4a1a2a';
MINI_COL[World.T.PETAL] = '#a8d488'; MINI_COL[World.T.SAKURA] = '#ff9ac8';

// =====================================================================
// 장애물 그림 (바닥 위에 올려 그려서 네모나 보이지 않게)
// =====================================================================
function mkDeco(w, h, fn) { const c = canvas(w, h); fn(c.getContext('2d'), World.rng(w * 31 + h)); return c; }
function blob(g, cx, cy, rx, ry, rim, mid, hi) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
    if (d <= 1) px(g, x, y, d > .82 ? rim : (x - cx) / rx + (y - cy) / ry < -.45 ? hi : mid);
  }
}
const tree = (rim, mid, hi) => mkDeco(22, 26, g => { g.fillStyle = OUT; g.fillRect(8, 17, 6, 9); g.fillStyle = '#7a5030'; g.fillRect(9, 17, 4, 8); blob(g, 10.5, 10, 10, 9.5, rim, mid, hi); blob(g, 7, 8, 4, 3.5, mid, hi, hi); });
const pine = mkDeco(18, 26, g => { g.fillStyle = '#6b4426'; g.fillRect(7, 21, 4, 5);
  for (let i = 0; i < 21; i++) { const w = 1 + (i % 7) * .9 + (i / 7 | 0) * 2 | 0; g.fillStyle = OUT; g.fillRect(9 - w - 1, i + 1, w * 2 + 2, 1); g.fillStyle = i % 7 < 2 ? '#ffffff' : '#2a6a52'; g.fillRect(9 - w, i + 1, w * 2, 1); } });
const DECO = {
  [T_.TREE]: [tree('#1f5424', '#2e7432', '#4aa851'), tree('#1c4a2a', '#27683c', '#3f944c'), tree('#2a5a1a', '#43802a', '#6cb040')],
  [T_.PINE]: [pine],
  [T_.CACTUS]: [mkDeco(16, 20, g => { g.fillStyle = OUT; g.fillRect(5, 1, 6, 19); g.fillRect(1, 6, 5, 7); g.fillRect(10, 8, 5, 7); g.fillStyle = '#3a9a4a'; g.fillRect(6, 2, 4, 17); g.fillRect(2, 7, 2, 5); g.fillRect(2, 10, 5, 2); g.fillRect(12, 9, 2, 5); g.fillRect(9, 12, 5, 2); g.fillStyle = '#6cc86a'; g.fillRect(6, 2, 1, 17); })],
  [T_.ROCK]: [mkDeco(16, 14, g => blob(g, 7.5, 8, 7, 5.5, OUT, '#88889a', '#c0c0d0')), mkDeco(16, 14, g => { blob(g, 6, 8, 5.5, 5, OUT, '#7a7a8c', '#b0b0c0'); blob(g, 12, 10, 3.5, 3, OUT, '#88889a', '#c0c0d0'); })],
  [T_.CORAL]: [mkDeco(16, 16, g => { blob(g, 7.5, 9, 6, 5.5, '#8a2a5a', '#e0608a', '#ff9ac0'); noise(g, World.rng(4), ['#ffd0e0'], 5); })],
  [T_.PILLAR]: [mkDeco(14, 24, g => { g.fillStyle = OUT; g.fillRect(1, 1, 12, 23); g.fillStyle = '#d8d4e8'; g.fillRect(3, 3, 8, 19); g.fillRect(2, 2, 10, 3); g.fillRect(2, 20, 10, 3); g.fillStyle = '#ffffff'; g.fillRect(4, 4, 2, 17); })],
  [T_.CRYSTAL]: [mkDeco(16, 22, g => { for (let i = 0; i < 20; i++) { const w = i < 7 ? i : Math.max(1, (20 - i) / 2.2 | 0); g.fillStyle = OUT; g.fillRect(7 - w, i + 1, w * 2 + 2, 1); g.fillStyle = '#c04aff'; g.fillRect(8 - w, i + 1, w, 1); g.fillStyle = '#ff8ad8'; g.fillRect(8, i + 1, w, 1); } })],
};
vary(T_.PETAL, [61, 62, 63], (g, r) => { flat('#8cc870', ['#9cd880', '#7ab862'], 20)(g, r); noise(g, r, ['#ffc0da', '#ffe0ee', '#ff9ac8'], 9); });
DECO[T_.SAKURA] = [tree('#a83a6a', '#f07aa8', '#ffc0da'), tree('#b0487a', '#ff90bc', '#ffe0ee')];
vary(T_.SAKURA, [64], (g, r) => { flat('#8cc870', ['#9cd880'])(g, r); disc(g, 7.5, 6.5, 6.8, '#a83a6a', '#ffc0da', '#f07aa8'); });
vary(T_.STARGRASS, [71, 72, 73], (g, r) => { flat('#3a4a90', ['#46589e', '#2e3c7a'], 20)(g, r); noise(g, r, ['#ffffff', '#8ae8ff', '#ffe04a'], 4); });
vary(T_.RUST, [74, 75, 76], (g, r) => { flat('#8a5c44', ['#9a6a4a', '#6a4434', '#c8803a'], 26)(g, r); g.fillStyle = '#5a5a6a'; g.fillRect(r() * 12 | 0, r() * 14 | 0, 3, 2); });
vary(T_.SWAMP, [77, 78, 79], flat('#355a48', ['#406a54', '#28463a', '#6a8a3a'], 28));
vary(T_.CHAOS, [80, 81, 82], (g, r) => { flat('#2e1420', ['#3c1a2a', '#1c0a12'], 22)(g, r); g.fillStyle = '#c81a3a'; const x = r() * 10 | 0, y = r() * 12 | 0; g.fillRect(x, y, 3, 1); g.fillRect(x + 3, y + 1, 2, 1); });
vary(T_.VOID, [52, 53], flat('#0c0814', ['#1a1030', '#4a2a6a'], 7));

// =====================================================================
// 지형 경계: 다른 땅과 만나는 가장자리를 울퉁불퉁하게 섞기
// =====================================================================
const BLEND = {   // 숫자가 큰 땅이 작은 땅 위로 번짐
  [T_.WATER]: 1, [T_.LAVA]: 1, [T_.SKY]: 1, [T_.VOID]: 1, [T_.SHALLOW]: 2, [T_.ICE]: 3, [T_.BASALT]: 3, [T_.SAND]: 4, [T_.DUNE]: 5,
  [T_.ASH]: 6, [T_.ABYSS]: 6, [T_.DARK]: 6, [T_.STARGRASS]: 7.2, [T_.RUST]: 6.5, [T_.SWAMP]: 8, [T_.CHAOS]: 6.8, [T_.GRASS]: 7, [T_.PETAL]: 7.5, [T_.GRASS2]: 7, [T_.FLOWER]: 7, [T_.FOREST]: 8, [T_.SNOW]: 9, [T_.CLOUD]: 9, [T_.PATH]: 4.5,
};
const edgeCache = {};
function getEdge(type, dir, v) {   // dir: 0 위, 1 오른쪽, 2 아래, 3 왼쪽
  const k = type + ':' + dir + ':' + v;
  if (edgeCache[k]) return edgeCache[k];
  const c = canvas(16, 16), g = c.getContext('2d'), src = TILES[type][0].getContext('2d').getImageData(0, 0, 16, 16).data, r = World.rng(type * 97 + dir * 13 + v + 1);
  let depth = 3;
  for (let i = 0; i < 16; i++) {
    depth = Math.max(1, Math.min(6, depth + (r() * 3 | 0) - 1));
    for (let d = 0; d < depth + (r() < .25 ? 2 : 0); d++) {
      const x = dir === 0 ? i : dir === 2 ? i : dir === 3 ? d : 15 - d, y = dir === 0 ? d : dir === 2 ? 15 - d : i, o = (y * 16 + x) * 4;
      px(g, x, y, `rgb(${src[o]},${src[o + 1]},${src[o + 2]})`);
    }
    // 물가에는 하얀 물거품
    if (type === T_.SAND && r() < .5) { const x = dir === 0 || dir === 2 ? i : dir === 3 ? depth : 15 - depth, y = dir === 0 ? depth : dir === 2 ? 15 - depth : i; px(g, x, y, '#e8f8ff'); }
  }
  return edgeCache[k] = c;
}

// =====================================================================
// 공격 모션용 픽셀 도형
// =====================================================================
function pxDot(g, x, y, s, col) { g.fillStyle = col; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
function pxLine(g, x0, y0, x1, y1, s, col) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) pxDot(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, s, col);
}
function pxRing(g, x, y, r, s, col, gap = 0, turn = 0) {
  if (r < 1) return;
  const n = Math.max(8, Math.floor(Math.PI * 2 * r / s));
  for (let i = 0; i < n; i++) if (!gap || i % gap) { const a = i / n * Math.PI * 2 + turn; pxDot(g, x + Math.cos(a) * r, y + Math.sin(a) * r, s, col); }
}
// 초승달 모양 베기: a0 에서 a1 까지, 가운데가 두껍게
function pxSlash(g, x, y, r, a0, a1, col) {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r / 1.5));
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = a0 + (a1 - a0) * t, th = 1 + Math.round(Math.sin(t * Math.PI * .8) * 4 * t);
    for (let k = 0; k < th; k += 1) pxDot(g, x + Math.cos(a) * (r - k), y + Math.sin(a) * (r - k), 2, k === 0 ? '#ffffff' : col);
  }
}
// 방향이 있는 그림(화살·총알·검)은 16방향으로 미리 돌려 둠 (픽셀이 뭉개지지 않게)
const rotCache = new Map();
function rotated(key, src, step) {
  const k = key + ':' + step;
  let c = rotCache.get(k);
  if (c) return c;
  c = canvas(24, 24); const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.translate(12, 12); g.rotate(step * Math.PI / 8); g.drawImage(src, -Math.floor(src.width / 2), -Math.floor(src.height / 2));
  rotCache.set(k, c); return c;
}
const angStep = a => ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16;
const projCache = {};
function projSprite(kind, col) {   // 오른쪽(→)을 보는 모양
  const k = kind + col;
  if (projCache[k]) return projCache[k];
  const c = canvas(14, 7), g = c.getContext('2d'), R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  if (kind === 'arrow') { R(2, 3, 9, 1, '#8a5a2e'); R(10, 2, 2, 3, '#e8e8f0'); R(12, 3, 1, 1, '#ffffff'); R(0, 1, 3, 2, col); R(0, 4, 3, 2, col); }
  else if (kind === 'dagger') { R(1, 3, 3, 1, '#7a4a24'); R(4, 1, 1, 5, '#ffd34d'); R(5, 2, 6, 3, col); R(5, 3, 8, 1, '#ffffff'); }
  else { R(0, 3, 6, 1, '#ff9a3a'); R(5, 2, 6, 3, '#ffd84a'); R(9, 3, 4, 1, '#ffffff'); }
  return projCache[k] = c;
}
