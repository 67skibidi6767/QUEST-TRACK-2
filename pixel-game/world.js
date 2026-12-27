// 유랑 온라인 - 서버와 게임 화면이 같이 쓰는 "세계" 코드
// (지도 만들기, 지역, 몬스터 정보, 몬스터 움직이기)
(function (root) {
  'use strict';

  const TILE = 16, W = 760, H = 180;
  const W1 = 438, W2 = 480;   // 첫 세계는 0~W1 칸, 두 번째 세계(1-2)는 W2 칸부터. 사이는 먼 바다
  const T = { GRASS: 0, GRASS2: 1, PATH: 2, WATER: 3, TREE: 4, WALL: 5, ROOF: 6, FLOWER: 7,
              SAND: 8, FENCE: 9, ROCK: 10, DOOR: 11, DARK: 12, STONE: 13,
              SNOW: 14, ICE: 15, PINE: 16, ASH: 17, LAVA: 18, BASALT: 19, DUNE: 20, CACTUS: 21,
              SHALLOW: 22, CORAL: 23, CLOUD: 24, SKY: 25, PILLAR: 26, PLANK: 27, ABYSS: 28, CRYSTAL: 29, FOREST: 30, VOID: 31, BLOCK: 32, PETAL: 33, SAKURA: 34, STARGRASS: 35, RUST: 36, SWAMP: 37, CHAOS: 38 };
  const SOLID = new Set([T.WATER, T.TREE, T.WALL, T.ROOF, T.FENCE, T.ROCK, T.DOOR, T.PINE, T.LAVA, T.CACTUS, T.CORAL, T.SKY, T.PILLAR, T.CRYSTAL, T.VOID, T.BLOCK, T.SAKURA]);

  // 지역. seed: [x, y, 크기] 대륙에서의 중심, from: 들어오는 입구
  const REGIONS = [
    { id: 'snow', name: '설원지대', lv: '52~65', ground: T.SNOW, alt: T.ICE, block: T.PINE, road: T.STONE, seed: [120, 30, 1.1] },
    { id: 'lava', name: '용암지대', lv: '66~79', ground: T.ASH, alt: T.BASALT, block: T.LAVA, road: T.BASALT, seed: [184, 140, 1.05] },
    { id: 'cloud', name: '구름왕국', lv: '80~92', ground: T.CLOUD, alt: T.CLOUD, block: T.SKY, road: T.STONE, from: [292, 74] },
    { id: 'forest', name: '어둠의 숲', lv: '13~22', ground: T.FOREST, alt: T.FOREST, block: T.TREE, road: T.PATH, seed: [52, 80, 1.05] },
    { id: 'grass', name: '초원지대', lv: '1~12', ground: T.GRASS, alt: T.GRASS2, block: T.TREE, road: T.PATH, seed: [120, 90, 1.05] },
    { id: 'water', name: '물의 지대', lv: '37~50', ground: T.SHALLOW, alt: T.SHALLOW, block: T.CORAL, road: T.SAND, seed: [192, 78, 1.1] },
    { id: 'desert', name: '사막지대', lv: '23~36', ground: T.DUNE, alt: T.DUNE, block: T.CACTUS, road: T.SAND, seed: [60, 136, 1.05] },
    { id: 'harbor', name: '항구', lv: '안전', ground: T.SAND, alt: T.SAND, block: T.ROCK, road: T.PATH, seed: [124, 140, .5] },
    { id: 'abyss', name: '심연', lv: '93~100', ground: T.ABYSS, alt: T.ABYSS, block: T.CRYSTAL, road: T.DARK, from: [292, 162] },
    { id: 'blossom', name: '벚꽃섬', lv: '26~40', ground: T.PETAL, alt: T.PETAL, block: T.SAKURA, road: T.PATH, from: [356, 90] },
    // ----- 두 번째 세계: 별의 대륙 (seed2 = 그 대륙에서의 중심) -----
    { id: 'haven', name: '별빛 항구', lv: '안전', ground: T.SAND, alt: T.SAND, block: T.ROCK, road: T.PATH, seed2: [620, 150, .55], from: [620, 150] },
    { id: 'crystal', name: '수정 평원', lv: '101~125', ground: T.STARGRASS, alt: T.STARGRASS, block: T.CRYSTAL, road: T.STONE, seed2: [560, 118, 1.05], from: [620, 150] },
    { id: 'rust', name: '기계 폐허', lv: '126~150', ground: T.RUST, alt: T.RUST, block: T.ROCK, road: T.STONE, seed2: [690, 118, 1.05], from: [620, 150] },
    { id: 'swamp', name: '유령 늪', lv: '151~175', ground: T.SWAMP, alt: T.SWAMP, block: T.TREE, road: T.PATH, seed2: [558, 52, 1.05], from: [620, 150] },
    { id: 'chaos', name: '혼돈의 끝', lv: '176~200', ground: T.CHAOS, alt: T.CHAOS, block: T.CRYSTAL, road: T.DARK, seed2: [690, 50, 1.05], from: [620, 150] },
  ];

  const TOWN = { x0: 106, y0: 78, x1: 134, y1: 102 };
  const HARBOR = { x0: 106, y0: 123, x1: 134, y1: 140 };
  const HAVEN = { x0: 604, y0: 138, x1: 636, y1: 162 };   // 두 번째 세계의 마을
  const SAFE = [TOWN, HARBOR, HAVEN];
  const PLAZA = { x0: 111, y0: 84, x1: 129, y1: 99 };
  const ARENA = { x0: 6, y0: 156, x1: 34, y1: 176 };   // 시련의 탑 (바다 구석의 돌 경기장)
  // 광장의 물건들 (w x h 칸, solid 면 지나갈 수 없음)
  const PROPS = [];
  const prop = (k, x, y, w = 1, h = 1, solid = true) => PROPS.push({ k, x, y, w, h, solid });
  prop('house', 108, 80, 7, 5); prop('house', 126, 80, 7, 5); prop('house', 108, 97, 6, 4); prop('house', 127, 97, 6, 4);
  prop('fountain', 119, 87, 4, 3);
  for (const [x, y] of [[113, 85], [128, 85], [113, 93], [128, 93], [118, 99], [123, 99], [118, 80], [123, 80]]) prop('lamp', x, y);
  for (const [x, y] of [[107, 87], [134, 87], [107, 94], [134, 94], [116, 79], [125, 79]]) prop('tree', x, y);
  prop('bench', 116, 88, 2, 1, false); prop('bench', 124, 88, 2, 1, false);
  for (const [x, y] of [[113, 89], [127, 89], [116, 101], [124, 101], [115, 83], [125, 83]]) prop('flowers', x, y, 2, 1, false);
  prop('banner', 118, 84, 1, 1, false); prop('banner', 123, 84, 1, 1, false);

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- 몬스터 ----------
  const MONSTERS = {};
  // [지역, id, 이름, 레벨, 생김새, 색1, 색2, 속도]
  const LIST = [
    ['grass', 'slime', '슬라임', 1, 'slime', '#5fd068', '#38994a', 26],
    ['grass', 'mushroom', '버섯돌이', 5, 'mushroom', '#e0483a', '#f3e2c4', 32],
    ['grass', 'boar', '멧돼지', 9, 'beast', '#9a6a44', '#e8c9a0', 46],
    ['grass', 'king', '슬라임 킹', 12, 'slime', '#5a7cff', '#3a4fc0', 30],
    ['forest', 'wolf', '회색 늑대', 13, 'beast', '#8a8f9c', '#d0d4dc', 55],
    ['forest', 'treant', '나무 정령', 17, 'golem', '#7a5030', '#4aa851', 28],
    ['forest', 'spider', '독거미', 20, 'spider', '#5a3a7a', '#c060e0', 50],
    ['forest', 'eldwood', '고목의 왕', 22, 'golem', '#4a3520', '#c8e04a', 30],
    ['desert', 'scorpion', '모래 전갈', 24, 'spider', '#c88a3a', '#8a4a1a', 45],
    ['desert', 'mummy', '미라', 29, 'skeleton', '#d8cba0', '#8a7a50', 34],
    ['desert', 'snake', '방울뱀', 33, 'serpent', '#c8b040', '#7a5a20', 52],
    ['desert', 'pharaoh', '파라오', 36, 'skeleton', '#ffd84a', '#3a6ad8', 36],
    ['water', 'crab', '집게게', 38, 'spider', '#e8604a', '#ffd0b0', 34],
    ['water', 'piranha', '식인 물고기', 43, 'fish', '#4a8ac8', '#e85a5a', 58],
    ['water', 'jelly', '전기 해파리', 47, 'ghost', '#8ad8ff', '#ff8ae0', 36],
    ['water', 'kraken', '크라켄', 50, 'ghost', '#c04a7a', '#ffd84a', 34],
    ['snow', 'snowslime', '눈 슬라임', 53, 'slime', '#dff4ff', '#8ac0e0', 34],
    ['snow', 'icewolf', '서리 늑대', 58, 'beast', '#b8d8f0', '#ffffff', 60],
    ['snow', 'yeti', '설인', 62, 'golem', '#e8f0ff', '#6a8ac0', 36],
    ['snow', 'icedragon', '빙룡', 65, 'dragon', '#6ac8ff', '#e8f8ff', 40],
    ['lava', 'imp', '불꽃 임프', 67, 'bat', '#e8502a', '#ffd84a', 58],
    ['lava', 'magma', '마그마 골렘', 72, 'golem', '#4a2a2a', '#ff6a1a', 30],
    ['lava', 'hound', '지옥 사냥개', 76, 'beast', '#7a1a1a', '#ff9a2a', 62],
    ['lava', 'firedragon', '화염룡', 79, 'dragon', '#d8301a', '#ffb02a', 42],
    ['cloud', 'harpy', '하피', 81, 'bat', '#f0a8c8', '#ffffff', 62],
    ['cloud', 'stormspirit', '폭풍 정령', 86, 'ghost', '#b8a8ff', '#fff06a', 46],
    ['cloud', 'knight', '타락 천사병', 90, 'skeleton', '#f0f0ff', '#d8b02a', 46],
    ['cloud', 'thunderbird', '뇌신조', 92, 'dragon', '#ffe04a', '#8a6aff', 46],
    ['abyss', 'shade', '심연의 그림자', 94, 'ghost', '#3a2a5a', '#ff3a6a', 52],
    ['abyss', 'voidbeast', '공허 마수', 97, 'beast', '#2a1a3a', '#b04aff', 64],
    ['abyss', 'reaper', '사신', 99, 'skeleton', '#8a3ac8', '#ff3a3a', 50],
    ['abyss', 'overlord', '심연의 지배자', 100, 'dragon', '#3a1a4a', '#ff2a6a', 44],
    ['blossom', 'petal', '꽃잎 정령', 26, 'ghost', '#ffb8d8', '#ff5a9a', 40],
    ['blossom', 'panda', '대나무 판다', 31, 'golem', '#f4f4f4', '#2a2a34', 30],
    ['blossom', 'kitsune', '여우 요괴', 36, 'beast', '#ffffff', '#ff6a3a', 56],
    ['blossom', 'gumiho', '구미호', 40, 'beast', '#ff9a3a', '#fff0e0', 44],
    ['crystal', 'starling', '별똥 정령', 102, 'ghost', '#8ae8ff', '#ffe04a', 46],
    ['crystal', 'shardling', '수정 골렘', 110, 'golem', '#6a8aff', '#c0f4ff', 34],
    ['crystal', 'prism', '무지개 뱀', 118, 'serpent', '#ff8ae0', '#8affc0', 56],
    ['crystal', 'prismking', '수정 여왕', 125, 'ghost', '#c0f4ff', '#c04aff', 42],
    ['rust', 'gearbug', '톱니 거미', 127, 'spider', '#a8763a', '#ffd84a', 52],
    ['rust', 'scrapdog', '고철 사냥개', 135, 'beast', '#7a7a8c', '#ff8a2a', 64],
    ['rust', 'rustknight', '녹슨 기사', 143, 'skeleton', '#b86a3a', '#4ae8c8', 46],
    ['rust', 'titan', '고대 병기', 150, 'golem', '#5a5a6a', '#ff3a4a', 34],
    ['swamp', 'wisp', '늪 도깨비불', 152, 'ghost', '#6affb0', '#2a8a6a', 52],
    ['swamp', 'toad', '독버섯 괴물', 160, 'mushroom', '#7a3ac8', '#c8ff6a', 40],
    ['swamp', 'drowned', '늪의 망령', 168, 'skeleton', '#6a9a8a', '#1a3a3a', 48],
    ['swamp', 'hydra', '히드라', 175, 'serpent', '#3a9a4a', '#ff4a8a', 44],
    ['chaos', 'chaosbat', '혼돈 박쥐', 177, 'bat', '#c81a4a', '#2a0a1a', 68],
    ['chaos', 'devourer', '포식자', 186, 'beast', '#2a0a1a', '#ff2a2a', 66],
    ['chaos', 'herald', '파멸의 사도', 194, 'skeleton', '#1a1a2a', '#ff3a3a', 56],
    ['chaos', 'chaoslord', '혼돈의 군주', 200, 'dragon', '#14060e', '#ff1a3a', 48],
  ];
  const BOSSES = new Set(['prismking', 'titan', 'hydra', 'chaoslord', 'gumiho', 'king', 'eldwood', 'pharaoh', 'kraken', 'icedragon', 'firedragon', 'thunderbird', 'overlord']);
  // Lv.100 을 넘으면 완만하게 올라감 (두 번째 세계)
  const hpFor = L => L > 100 ? hpFor(100) + (L - 100) * 180 : Math.round(25 + L * 12 + L * L * 0.8);
  const atkFor = L => L > 100 ? atkFor(100) + (L - 100) * 9 : Math.round(4 + L * 3.5 + L * L * 0.045);
  const xpFor = L => Math.round(7 + L * 4 + L * L * 0.35);
  for (const [region, id, name, lv, shape, c1, c2, spd] of LIST) {
    const boss = BOSSES.has(id);
    MONSTERS[id] = {
      id, region, name, lv, shape, c1, c2, spd, boss,
      hp: boss ? hpFor(lv) * 30 : hpFor(lv),
      atk: boss ? Math.round(atkFor(lv) * 2.2) : atkFor(lv),
      xp: boss ? xpFor(lv) * 10 : xpFor(lv),
      gold: boss ? lv * 60 : 2 + lv * 2,
      aggro: boss ? 120 : 70,
      size: boss ? 2.8 : 1,
      respawn: boss ? 90 : 9,
    };
  }

  const inRect = (r, tx, ty) => tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1;
  // ---------- 땅 모양: 바다에 둘러싸인 대륙 + 하늘섬 + 심연 ----------
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise(x, y, s) {   // 부드러운 얼룩무늬 (0~1)
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const byId = Object.fromEntries(REGIONS.map((r, i) => [r.id, i]));
  const SEA = 255;
  // 칸마다 어느 지역인지 (경계는 구불구불하게)
  const regionMap = (function () {
    const out = new Uint8Array(W * H).fill(SEA);
    const land = REGIONS.map((r, i) => [r, i]).filter(([r]) => r.seed);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = x + (noise(x / 22, y / 22, 1) - .5) * 20 + (noise(x / 7, y / 7, 2) - .5) * 7;
      const wy = y + (noise(x / 22, y / 22, 3) - .5) * 20 + (noise(x / 7, y / 7, 4) - .5) * 7;
      let id = SEA;
      if (x >= W2) {   // 별의 대륙
        if (Math.hypot((wx - 620) / 128, (wy - 92) / 82) < 1) {
          let best = Infinity;
          for (const [r, i] of REGIONS.map((r, i) => [r, i]).filter(([r]) => r.seed2)) { const d = Math.hypot(wx - r.seed2[0], wy - r.seed2[1]) / r.seed2[2]; if (d < best) { best = d; id = i; } }
        }
        if (x >= HAVEN.x0 - 3 && x <= HAVEN.x1 + 3 && y >= HAVEN.y0 - 3 && y <= HAVEN.y1 + 3) id = byId.haven;
      } else if (x < 240) {   // 본대륙
        const coast = Math.hypot((wx - 120) / 114, (wy - 90) / 82);
        const bay = Math.hypot((x - 122 + (noise(x / 9, y / 9, 5) - .5) * 8) / 44, (y - 176) / 33);
        if (coast < 1 && bay > 1) {
          let best = Infinity;
          for (const [r, i] of land) { const d = Math.hypot(wx - r.seed[0], wy - r.seed[1]) / r.seed[2]; if (d < best) { best = d; id = i; } }
        }
        // 마을과 항구 둘레는 항상 땅
        if (x >= TOWN.x0 - 5 && x <= TOWN.x1 + 5 && y >= TOWN.y0 - 5 && y <= TOWN.y1 + 5) id = byId.grass;
        if (x >= HARBOR.x0 - 4 && x <= HARBOR.x1 + 4 && y >= HARBOR.y0 - 2 && y <= HARBOR.y1 + 1) id = byId.harbor;
      } else {
        for (const [name, cx, cy] of [['cloud', 292, 46], ['abyss', 292, 134], ['blossom', 388, 90]]) {
          const d = Math.hypot((x - cx + (wx - x) * .7) / 43, (y - cy + (wy - y) * .7) / 38);
          if (d < 1) id = byId[name];
        }
      }
      if (x > 1 && y > 1 && x < W - 2 && y < H - 2) out[y * W + x] = id;
    }
    // 본체에서 떨어져 나간 조각은 옆 지역에 합침 (설원 안에 다른 땅이 섞이지 않게)
    for (let pass = 0; pass < 2; pass++) {
      const seen = new Uint8Array(W * H), comps = [], biggest = {};
      const near = i => [i - 1, i + 1, i - W, i + W].filter(j => j >= 0 && j < W * H);
      for (let i = 0; i < W * H; i++) {
        if (seen[i] || out[i] === SEA) continue;
        const id = out[i], cells = [i]; seen[i] = 1;
        for (let k = 0; k < cells.length; k++) for (const j of near(cells[k])) if (!seen[j] && out[j] === id) { seen[j] = 1; cells.push(j); }
        comps.push({ id, cells });
        if (!biggest[id] || cells.length > biggest[id].cells.length) biggest[id] = comps[comps.length - 1];
      }
      for (const c of comps) {
        if (c === biggest[c.id]) continue;
        const count = {};
        for (const i of c.cells) for (const j of near(i)) if (out[j] !== c.id && out[j] !== SEA) count[out[j]] = (count[out[j]] || 0) + 1;
        const to = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
        for (const i of c.cells) out[i] = to === undefined ? SEA : +to;
      }
    }
    return out;
  })();
  const regionIdx = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? SEA : regionMap[y * W + x];
  function regionAt(px, py) {
    const i = regionIdx(Math.floor(px / TILE), Math.floor(py / TILE));
    return i === SEA ? null : REGIONS[i];
  }

  // ---------- 몬스터 나오는 곳 (레벨이 낮을수록 마을 가까이) ----------
  const SPAWNERS = [];   // [몬스터, x칸, y칸, 반경, 마리 수]
  (function () {
    const r = rng(777);
    for (const reg of REGIONS) {
      const types = Object.values(MONSTERS).filter(m => m.region === reg.id);
      if (!types.length) continue;
      const ri = byId[reg.id], from = reg.from || [120, 90];
      const cand = [];
      for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) {
        if (regionIdx(x, y) !== ri || regionIdx(x - 5, y) !== ri || regionIdx(x + 5, y) !== ri || regionIdx(x, y - 5) !== ri || regionIdx(x, y + 5) !== ri) continue;
        if (x > TOWN.x0 - 14 && x < TOWN.x1 + 14 && y > TOWN.y0 - 10 && y < TOWN.y1 + 10) continue;
        if (x > HAVEN.x0 - 10 && x < HAVEN.x1 + 10 && y > HAVEN.y0 - 10) continue;
        cand.push([x, y]);
      }
      const dist = p => Math.hypot(p[0] - from[0], p[1] - from[1]);
      const picked = [];
      // 서로 떨어진 자리 10곳 고르기
      while (picked.length < 10 && cand.length) {
        let best = null, bs = -1;
        for (let i = 0; i < 60; i++) {
          const c = cand[r() * cand.length | 0];
          const s = picked.length ? Math.min(...picked.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) : r() * 10;
          if (s > bs) { bs = s; best = c; }
        }
        picked.push(best);
      }
      picked.sort((a, b) => dist(a) - dist(b));
      const boss = picked.pop();
      const normal = types.filter(m => !m.boss);
      picked.forEach((p, i) => SPAWNERS.push([normal[Math.min(normal.length - 1, i / 3 | 0)].id, p[0], p[1], 6, 5]));
      SPAWNERS.push([types.find(m => m.boss).id, boss[0], boss[1], 3, 1]);
    }
  })();

  // ---------- 마을 사람 ----------
  const P = (x, y) => ({ x: x * TILE + 8, y: y * TILE + 12 });
  const NPCS = [
    { id: 'chief',   name: '촌장',        ...P(117, 85) },
    { id: 'master',  name: '전직관',      ...P(123, 85) },
    { id: 'shop',    name: '상인',        ...P(129, 87) },
    { id: 'smith',   name: '대장장이',    ...P(111, 87) },
    { id: 'healer',  name: '치료사',      ...P(111, 96) },
    { id: 'daily',   name: '게시판지기',  ...P(129, 96) },
    { id: 'keeper',  name: '창고지기',    ...P(116, 98) },
    { id: 'dummy',   name: '허수아비',    ...P(126, 96) },
    { id: 'captain', name: '선장',        ...P(120, 137) },
    { id: 'sailor',  name: '항구 상인',   ...P(112, 130) },
    // 두 번째 세계 (같은 id 는 같은 일을 함)
    { id: 'chief',   name: '별의 촌장',   ...P(616, 143) },
    { id: 'shop',    name: '별빛 상인',   ...P(624, 143) },
    { id: 'smith',   name: '별빛 대장장이', ...P(611, 148) },
    { id: 'healer',  name: '별의 치료사', ...P(611, 154) },
    { id: 'daily',   name: '별빛 게시판지기', ...P(629, 154) },
    { id: 'keeper',  name: '별빛 창고지기', ...P(629, 148) },
    { id: 'captain', name: '별바다 선장', ...P(620, 158) },
    { id: 'master',  name: '별의 전직관', ...P(624, 148) },
    // 숨은 스승: 지도에 표시되지 않음
    { id: 'h_time', name: '멈춘 회중시계 노인', secret: 'time', ...P(155, 102) },
    { id: 'h_beast', name: '늑대와 사는 사람', secret: 'beast', ...P(5, 79) },
    { id: 'h_reaper', name: '검은 두건의 묘지기', secret: 'reaper', ...P(67, 70) },
    { id: 'h_blood', name: '붉은 눈의 떠돌이', secret: 'blood', ...P(66, 108) },
    { id: 'h_void', name: '물가의 그림자', secret: 'void', ...P(225, 96) },
    { id: 'h_star', name: '별을 세는 사람', secret: 'star', ...P(100, 11) },
    { id: 'h_dragon', name: '비늘 갑옷의 노병', secret: 'dragon', ...P(202, 135) },
    { id: 'h_mecha', name: '괴짜 발명가', secret: 'mecha', ...P(136, 142) },
    { id: 'h_sakura', name: '꽃그늘의 검객', secret: 'sakura', ...P(428, 102) },
    { id: 'h_thunder', name: '벼락 맞은 도사', secret: 'thunder', ...P(141, 76) },
  ];
  const SPAWN = { x: 120 * TILE + 8, y: 92 * TILE };
  const SPAWN2 = { x: 620 * TILE + 8, y: 150 * TILE };
  const at = (x, y) => ({ x, y, px: x * TILE + 8, py: y * TILE + 8 });
  const WAYPOINTS = [
    { id: 'grass', name: '새싹마을', ...at(120, 94) }, { id: 'harbor', name: '항구', ...at(120, 128) },
    { id: 'forest', name: '어둠의 숲', ...at(52, 82) }, { id: 'desert', name: '사막지대', ...at(62, 132) },
    { id: 'water', name: '물의 지대', ...at(190, 80) }, { id: 'snow', name: '설원지대', ...at(120, 36) },
    { id: 'lava', name: '용암지대', ...at(178, 134) }, { id: 'cloud', name: '구름왕국', ...at(292, 70) },
    { id: 'abyss', name: '심연', ...at(292, 158) },
    { id: 'blossom', name: '벚꽃섬', ...at(362, 93) },
    { id: 'haven', name: '별빛 항구', ...at(620, 146) }, { id: 'crystal', name: '수정 평원', ...at(560, 118) },
    { id: 'rust', name: '기계 폐허', ...at(690, 118) }, { id: 'swamp', name: '유령 늪', ...at(558, 52) },
    { id: 'chaos', name: '혼돈의 끝', ...at(688, 52) },
  ];
  // 관문: 하늘섬과 심연은 여기로 들어감
  const PORTALS = [
    { name: '하늘 관문', col: '#bfe8ff', ...at(136, 22), to: at(292, 74) },
    { name: '땅으로 내려가기', col: '#bfe8ff', ...at(286, 74), to: at(136, 26) },
    { name: '심연의 균열', col: '#c04aff', ...at(198, 148), to: at(292, 162) },
    { name: '지상으로 올라가기', col: '#c04aff', ...at(286, 162), to: at(196, 146) },   // 균열 바로 옆 땅 (바다에 떨어지지 않게)
    { name: '벚꽃 나루', col: '#ff9ac8', ...at(30, 90), to: at(362, 90) },
    { name: '숲으로 돌아가기', col: '#ff9ac8', ...at(356, 90), to: at(34, 90) },
  ];

  function makeMap() {
    const r = rng(20261228);
    const m = new Uint8Array(W * H), ground = new Uint8Array(W * H);
    const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) m[y * W + x] = t; };
    const get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? T.WATER : m[y * W + x];
    const rect = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t); };

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, ri = regionMap[i];
      let t, g;
      if (ri === SEA) {
        t = g = x < 240 || x >= 342 ? T.WATER : y < 90 ? T.SKY : T.VOID;
      } else {
        const id = REGIONS[ri].id, reg = REGIONS[ri];
        const patch = noise(x / 8, y / 8, 11), grove = noise(x / 10, y / 10, 12);
        g = patch > .72 ? reg.alt : reg.ground;
        t = g;
        const some = p => r() < p;
        if (id === 'grass') { if (grove > .77 && some(.3)) t = T.TREE; else if (some(.002)) t = T.ROCK; }
        else if (id === 'forest') { if (grove > .62 && some(.3)) t = T.TREE; else if (some(.012)) t = T.TREE; }
        else if (id === 'desert') { if (grove > .7 && some(.1)) t = T.CACTUS; else if (some(.003)) t = T.ROCK; }
        else if (id === 'snow') { if (grove > .7 && some(.3)) t = T.PINE; }
        else if (id === 'lava') { const l = noise(x / 9, y / 9, 13); if (l > .73) t = g = T.LAVA; else if (l > .68) t = g = T.BASALT; else if (some(.003)) t = T.ROCK; }
        else if (id === 'water') { const d = noise(x / 8, y / 8, 14); if (d > .76) t = g = T.WATER; else if (d < .33) t = g = T.SAND; else if (some(.006)) t = T.CORAL; }
        else if (id === 'cloud') { if (noise(x / 8, y / 8, 15) > .78) t = g = T.SKY; else if (some(.006)) t = T.PILLAR; }
        else if (id === 'abyss') { if (grove > .7 && some(.18)) t = T.CRYSTAL; }
        else if (id === 'blossom') { if (grove > .66 && some(.22)) t = T.SAKURA; else if (some(.008)) t = T.SAKURA; }
        else if (id === 'crystal' || id === 'chaos') { if (grove > .72 && some(.16)) t = T.CRYSTAL; }
        else if (id === 'rust') { if (grove > .68 && some(.18)) t = T.ROCK; else if (some(.006)) t = T.PILLAR; }
        else if (id === 'swamp') { const l = noise(x / 8, y / 8, 16); if (l > .76) t = g = T.SHALLOW; else if (grove > .66 && some(.22)) t = T.TREE; }
        else if (some(.004)) t = T.ROCK;
      }
      // 바닷가는 모래밭
      if (ri !== SEA && (x < 240 || x >= 342) && t !== T.WATER) {
        for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]])
          if (regionIdx(x + dx, y + dy) === SEA) { t = g = REGIONS[ri].id === 'snow' ? T.ICE : REGIONS[ri].id === 'lava' ? T.BASALT : T.SAND; break; }
      }
      m[i] = t; ground[i] = g;
    }

    // 구불구불한 길
    const road = (pts, width = 1) => {
      for (let k = 0; k + 1 < pts.length; k++) {
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1], len = Math.hypot(bx - ax, by - ay);
        for (let s = 0; s <= len; s += .5) {
          const f = s / len, bend = Math.sin(f * Math.PI);
          const x = Math.round(ax + (bx - ax) * f + (noise(s / 9, k, 21) - .5) * 9 * bend);
          const y = Math.round(ay + (by - ay) * f + (noise(s / 9, k, 22) - .5) * 9 * bend);
          for (let dy = 0; dy <= width; dy++) for (let dx = 0; dx <= width; dx++) {
            const ri = regionIdx(x + dx, y + dy);
            const cur = get(x + dx, y + dy);
            const bridge = cur === T.WATER || cur === T.LAVA || cur === T.SKY;
            const t = bridge ? T.PLANK : ri === SEA ? cur : REGIONS[ri].road;
            set(x + dx, y + dy, t); ground[(y + dy) * W + x + dx] = t;
          }
        }
      }
    };
    road([[120, 90], [88, 84], [52, 82], [30, 90]]);
    road([[52, 82], [50, 110], [62, 132], [44, 144]]);
    road([[120, 90], [152, 86], [190, 80], [212, 72]]);
    road([[120, 90], [118, 62], [120, 36], [136, 22]]);
    road([[190, 80], [200, 106], [178, 134], [198, 148]]);
    road([[120, 102], [118, 114], [121, 126]]);
    road([[292, 74], [286, 74]], 1); road([[292, 70], [292, 46], [306, 30]]);
    road([[30, 90], [33, 90]], 1); road([[356, 90], [362, 90]], 1); road([[362, 90], [388, 90], [410, 70]]); road([[388, 90], [404, 112]]);
    road([[620, 156], [620, 140], [560, 118], [558, 52], [690, 50], [690, 118], [620, 140]], 1);
    road([[292, 162], [286, 162]], 1); road([[292, 158], [292, 134], [308, 118]]);

    // 마을 (네모난 울타리 대신 드문드문)
    for (let y = TOWN.y0; y <= TOWN.y1; y++) for (let x = TOWN.x0; x <= TOWN.x1; x++) {
      const t = r() < .06 ? T.GRASS2 : r() < .03 ? T.FLOWER : T.GRASS;
      set(x, y, t); ground[y * W + x] = t;
      const edge = x === TOWN.x0 || x === TOWN.x1 || y === TOWN.y0 || y === TOWN.y1;
      const corner = (x < TOWN.x0 + 7 || x > TOWN.x1 - 7) && (y < TOWN.y0 + 5 || y > TOWN.y1 - 5);
      if (edge && corner) set(x, y, T.FENCE);
    }
    const paint = (x0, y0, x1, y1, t) => { rect(x0, y0, x1, y1, t); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ground[y * W + x] = t; };
    paint(TOWN.x0, 90, TOWN.x1, 91, T.PATH); paint(120, TOWN.y0, 121, TOWN.y1, T.PATH);
    paint(114, 86, 127, 97, T.STONE);
    paint(PLAZA.x0, PLAZA.y0, PLAZA.x1, PLAZA.y1, T.STONE);
    for (const p of PROPS) if (p.solid) rect(p.x, p.y, p.x + p.w - 1, p.y + p.h - 1, T.BLOCK);
    for (let y = ARENA.y0; y <= ARENA.y1; y++) for (let x = ARENA.x0; x <= ARENA.x1; x++) {
      const edge = x === ARENA.x0 || x === ARENA.x1 || y === ARENA.y0 || y === ARENA.y1;
      set(x, y, edge ? T.PILLAR : T.DARK); ground[y * W + x] = T.DARK;
    }
    const house = (hx, hy, w, h) => {
      for (let y = hy; y < hy + h; y++) for (let x = hx; x < hx + w; x++) set(x, y, y < hy + 2 ? T.ROOF : T.WALL);
      set(hx + (w >> 1), hy + h - 1, T.DOOR);
    };

    // 항구 (부두와 배)
    paint(114, 126, 127, 138, T.PLANK); paint(120, 122, 121, 126, T.PATH);
    paint(117, 139, 123, 160, T.PLANK); paint(124, 150, 135, 154, T.PLANK);
    rect(126, 146, 133, 149, T.WALL); rect(128, 143, 131, 145, T.ROOF);
    house(107, 124, 6, 4); house(128, 124, 6, 4);

    // 별빛 항구 (두 번째 세계의 마을)
    paint(HAVEN.x0 + 6, 140, HAVEN.x1 - 6, 156, T.STONE); paint(618, 156, 622, 172, T.PLANK);
    house(605, 139, 6, 4); house(630, 139, 6, 4); house(605, 157, 6, 4); house(630, 157, 6, 4);

    // 몬스터·비석·관문 자리 비우기
    const clear = (cx, cy, rad) => {
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        const x = cx + dx, y = cy + dy, ri = regionIdx(x, y);
        if (Math.hypot(dx, dy) > rad + .5 || !SOLID.has(get(x, y)) || ri === SEA) continue;
        set(x, y, REGIONS[ri].ground); ground[y * W + x] = REGIONS[ri].ground;
      }
    };
    for (const s of SPAWNERS) clear(s[1], s[2], MONSTERS[s[0]].boss ? 6 : 3);
    for (const w of WAYPOINTS) if (w.id !== 'grass' && w.id !== 'harbor' && w.id !== 'haven') clear(w.x, w.y, 3);
    for (const p of PORTALS) clear(p.x, p.y, 3);
    for (const n of NPCS) if (n.secret) clear(Math.floor(n.x / TILE), Math.floor(n.y / TILE), 2);
    World.ground = ground;
    return m;
  }

  function tileAt(map, px, py) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return T.WATER;
    return map[ty * W + tx];
  }
  const walkable = (map, px, py) => !SOLID.has(tileAt(map, px, py));
  const inTown = (px, py) => SAFE.some(r => inRect(r, Math.floor(px / TILE), Math.floor(py / TILE)));

  function pickSpot(map, m) {
    for (let i = 0; i < 25; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * m.r;
      const x = m.sx + Math.cos(a) * d, y = m.sy + Math.sin(a) * d;
      if (walkable(map, x, y) && !inTown(x, y)) return { x, y };
    }
    return { x: m.sx, y: m.sy };
  }

  // 몬스터를 (다시) 태어나게: 가끔 "정예"가 나옴
  function spawnMon(map, m) {
    const d = MONSTERS[m.type], p = pickSpot(map, m);
    m.x = m.tx = p.x; m.y = m.ty = p.y;
    m.elite = !d.boss && Math.random() < 0.1;
    m.maxhp = m.elite ? d.hp * 4 : d.hp;
    m.hp = m.maxhp; m.dead = false; m.aggro = null; m.hitters = new Set();
  }

  function createState() {
    const map = makeMap();
    const mons = [];
    for (const [type, cx, cy, rad, n] of SPAWNERS) {
      for (let i = 0; i < n; i++) {
        const m = { id: mons.length, type, sx: cx * TILE + 8, sy: cy * TILE + 8, r: rad * TILE,
                    respawn: 0, cd: 0, wait: Math.random() * 2, face: 1, mv: 0 };
        spawnMon(map, m);
        mons.push(m);
      }
    }
    return { map, mons };
  }

  // 원래 자리로 순간이동 (깎인 체력과 때린 사람 기록은 그대로)
  function resetMonster(map, m) {
    const p = pickSpot(map, m);
    m.x = m.tx = p.x; m.y = m.ty = p.y; m.aggro = null; m.stuck = 0; m.wait = 1; m.mv = 0;
  }

  function killMonster(m) {
    m.dead = true; m.hp = 0; m.respawn = MONSTERS[m.type].respawn; m.aggro = null;
  }

  function step(map, m, vx, vy, dt) {
    let moved = false;
    const nx = m.x + vx * dt, ny = m.y + vy * dt;
    if (walkable(map, nx, m.y) && !inTown(nx, m.y)) { m.x = nx; moved = true; }
    if (walkable(map, m.x, ny) && !inTown(m.x, ny)) { m.y = ny; moved = true; }
    return moved;
  }

  // players: [{id, x, y, dead}], onHurt(playerId, damage, monsterId)
  function updateMonsters(state, players, dt, onHurt) {
    for (const m of state.mons) {
      const d = MONSTERS[m.type];
      if (m.dead) {
        m.respawn -= dt;
        if (m.respawn <= 0) spawnMon(state.map, m);
        continue;
      }
      // 근처에 아무도 없으면 쉬게 함 (컴퓨터가 덜 힘들게)
      if (!players.some(p => Math.abs(p.x - m.x) < 600 && Math.abs(p.y - m.y) < 500)) { if (m.aggro) resetMonster(state.map, m); m.mv = 0; continue; }
      if (m.cd > 0) m.cd -= dt;

      // 쫓던 사람이 마을이나 다른 구역으로 가면, 또는 너무 멀리 끌려 나오면 원래 자리로
      const home = regionAt(m.sx, m.sy);
      const away = p => p.dead || inTown(p.x, p.y) || (regionAt(p.x, p.y) !== home && regionAt(p.x, p.y) !== regionAt(m.x, m.y));
      const chased = m.aggro && players.find(p => p.id === m.aggro);
      if ((m.aggro && (!chased || away(chased))) || Math.hypot(m.x - m.sx, m.y - m.sy) > m.r + 160) { resetMonster(state.map, m); continue; }

      let tgt = null, best = Infinity;
      const aggro = m.elite ? d.aggro * 1.4 : d.aggro;
      for (const p of players) {
        if (away(p)) continue;
        const dist = Math.hypot(p.x - m.x, p.y - m.y);
        const mine = m.aggro === p.id;
        if (dist < (mine ? aggro * 3 : aggro)) {
          const score = mine ? -1 : dist;
          if (score < best) { best = score; tgt = p; }
        }
      }

      if (tgt) {
        m.aggro = tgt.id;
        const dx = tgt.x - m.x, dy = tgt.y - m.y, dist = Math.hypot(dx, dy) || 1;
        const reach = 10 + 6 * d.size;
        if (dist > reach) {
          const ox = m.x, oy = m.y;
          step(state.map, m, dx / dist * d.spd * 1.2, dy / dist * d.spd * 1.2, dt); m.mv = 1;
          // 벽이나 물에 막혀서 1.2초 넘게 제자리면 원래 자리로
          m.stuck = Math.hypot(m.x - ox, m.y - oy) < d.spd * 1.2 * dt * .3 ? (m.stuck || 0) + dt : 0;
          if (m.stuck > 1.2) { resetMonster(state.map, m); continue; }
        }
        else { m.mv = 0; if (m.cd <= 0) { m.cd = 1.2; onHurt(tgt.id, Math.round(d.atk * (m.elite ? 1.4 : 1)), m.id); } }
        if (Math.abs(dx) > 2) m.face = dx > 0 ? 1 : -1;
      } else {
        m.aggro = null;
        if (m.wait > 0) { m.wait -= dt; m.mv = 0; }
        else {
          const dx = m.tx - m.x, dy = m.ty - m.y, dist = Math.hypot(dx, dy);
          if (dist < 3) {
            m.wait = 1 + Math.random() * 2.5;
            const p = pickSpot(state.map, m); m.tx = p.x; m.ty = p.y; m.mv = 0;
          } else {
            const moved = step(state.map, m, dx / dist * d.spd * 0.5, dy / dist * d.spd * 0.5, dt);
            m.mv = 1;
            if (!moved) { m.wait = 0.5; const p = pickSpot(state.map, m); m.tx = p.x; m.ty = p.y; }
            if (Math.abs(dx) > 1) m.face = dx > 0 ? 1 : -1;
          }
        }
      }
    }
  }

  const World = { TILE, W, W1, W2, H, SPAWN2, HAVEN, T, SOLID, REGIONS, TOWN, HARBOR, MONSTERS, SPAWNERS, NPCS, SPAWN, WAYPOINTS, PLAZA, ARENA, PROPS, PORTALS, regionMap,
                  rng, makeMap, tileAt, walkable, inTown, regionAt, createState, killMonster, updateMonsters };
  if (typeof module !== 'undefined' && module.exports) module.exports = World;
  else root.World = World;
})(typeof window !== 'undefined' ? window : this);
