// 게임 데이터: 직업, 스킬, 아이템, 퀘스트, 튜토리얼, 업적
'use strict';

const MAX_LEVEL = 100;
const MAX_LEVEL2 = 200;   // 두 번째 세계에 다녀오면
// 레벨업에 필요한 경험치 = 그 레벨 몬스터 1마리 경험치 x 잡아야 할 마릿수 (레벨이 높을수록 많아짐)
const needXp = l => Math.round((7 + l * 4 + l * l * .35) * (l > 100 ? 119 + (l - 100) * .3 : 4 + l * 1.15));
const STAT_PER_LEVEL = 2;
// 레벨 차이가 크면 경험치가 줄어듦 (센 몬스터 얹혀 잡기, 약한 몬스터 반복 잡기 방지)
const xpRate = (my, mon) => mon > my + 8 ? Math.max(.15, 1 - (mon - my - 8) * .06) : my > mon + 8 ? Math.max(.1, 1 - (my - mon - 8) * .08) : 1;
const STAT_NAMES = { str: '힘', dex: '민첩', int: '지능', vit: '체력', luk: '행운' };
const ADV_LEVELS = [5, 20, 50, 70, 100, 100, 125, 150, 175, 200];   // 1차 ~ 최종전직, 그다음 1차 각성 ~ 최종 각성
const ADV_LABEL = ['직업 선택', '2차 전직', '3차 전직', '4차 전직', '최종 전직', '1차 각성', '2차 각성', '3차 각성', '4차 각성', '최종 각성'];
const ADV_COST = [0, 500, 5000, 20000, 100000, 100000, 200000, 400000, 800000, 1500000];

// ---------- 직업 10개 + 모험가 ----------
// basic: 기본 공격 모양 (melee 근접 / arrow / bullet / fire / ice / holy / spirit / dagger)
const CLASSES = {
  novice:  { name: '모험가', tiers: ['모험가'], main: 'str', basic: 'melee', cd: .45, hp: 1, mp: 1, col: '#c8b890', icon: 'sword', look: ['hair', '#8a5a2e', '#d8b25a', '#5a8ad8'], desc: '' },
  warrior: { name: '전사',     tiers: ['전사', '기사', '성기사', '수호 군주', '전쟁의 신'], main: 'str', basic: 'melee', cd: .42, hp: 1.35, mp: .7, col: '#ff6a5a', icon: 'sword', look: ['helm', '#b9c0cc', '#ffd34d', '#c8443a'], desc: '튼튼한 근접 검사' },
  berserk: { name: '광전사',   tiers: ['광전사', '파괴자', '학살자', '혈귀왕', '파멸의 화신'], main: 'str', basic: 'melee', cd: .5, hp: 1.2, mp: .6, col: '#d02a2a', icon: 'axe', look: ['hair', '#d02a2a', '#3a2020', '#5a2a2a'], desc: '큰 도끼, 높은 공격력' },
  fire:    { name: '화염술사', tiers: ['화염술사', '화염 마도사', '홍염 현자', '태양술사', '불꽃의 신'], main: 'int', basic: 'fire', cd: .6, hp: .8, mp: 1.5, col: '#ff8a2a', icon: 'staff', look: ['hat', '#c0302a', '#ffd34d', '#e0602a'], desc: '넓은 폭발 마법' },
  ice:     { name: '빙결술사', tiers: ['빙결술사', '서리 마도사', '한파 현자', '빙하 군주', '겨울의 신'], main: 'int', basic: 'ice', cd: .55, hp: .85, mp: 1.5, col: '#6ad8ff', icon: 'staff', look: ['hat', '#3a7ad8', '#e8f8ff', '#5aa8e8'], desc: '얼음으로 느리게' },
  archer:  { name: '궁수',     tiers: ['궁수', '명사수', '바람 사냥꾼', '폭풍 궁신', '하늘의 화살'], main: 'dex', basic: 'arrow', cd: .36, hp: .95, mp: 1, col: '#5fd068', icon: 'bow', look: ['hood', '#3e9a48', '#d8b25a', '#57b85e'], desc: '멀리서 빠르게' },
  rogue:   { name: '도적',     tiers: ['도적', '암살자', '그림자 칼날', '밤의 군주', '죽음의 그림자'], main: 'luk', basic: 'melee', cd: .25, hp: .95, mp: .9, col: '#b06aff', icon: 'dagger', look: ['hood', '#3a3050', '#b06aff', '#4a3a6a'], desc: '빠른 단검, 치명타' },
  cleric:  { name: '성직자',   tiers: ['성직자', '사제', '대사제', '성자', '빛의 대천사'], main: 'int', basic: 'holy', cd: .5, hp: 1.05, mp: 1.4, col: '#ffe98a', icon: 'staff', look: ['hair', '#ffe98a', '#ffffff', '#f4f0e0'], desc: '회복과 빛의 공격' },
  monk:    { name: '무투가',   tiers: ['무투가', '권법가', '무도가', '권왕', '투신'], main: 'str', basic: 'melee', cd: .24, hp: 1.15, mp: .8, col: '#ffb03a', icon: 'fist', look: ['hair', '#202020', '#e8414f', '#e8a03a'], desc: '맨주먹 연타' },
  summon:  { name: '소환사',   tiers: ['소환사', '정령술사', '정령 군주', '차원술사', '만물의 지배자'], main: 'int', basic: 'spirit', cd: .5, hp: .9, mp: 1.4, col: '#4ae8c8', icon: 'staff', look: ['hood', '#1a8a7a', '#c8fff0', '#2ab8a0'], desc: '정령을 불러 싸움' },
  gunner:  { name: '총사',     tiers: ['총사', '저격수', '포격수', '마탄의 사수', '천벌의 총신'], main: 'dex', basic: 'bullet', cd: .45, hp: .9, mp: 1, col: '#d8d8e8', icon: 'gun', look: ['helm', '#5a4a3a', '#d8b25a', '#3a4a6a'], desc: '강력한 총알' },
};
const JOB_IDS = Object.keys(CLASSES).filter(k => k !== 'novice');

// ---------- 스킬 (직업마다 9개: 1차 2개, 2차 2개, 3차 2개, 4차 2개, 최종 1개) ----------
// 종류: arc 베기 / spin 주위 / shot 관통탄 / multi 여러 발 / target 지정 폭발 / dash 돌진
//       rain 비처럼 / heal 회복 / buff 강화 / summon 소환 / nova 화면 전체
const SKILL_LIST = {
  warrior: ['강타:arc', '회전베기:spin', '방패 돌진:dash', '전투 함성:buff', '성검기:shot', '대지 가르기:target', '수호의 맹세:buff', '심판의 검:rain', '신들의 전쟁:nova'],
  berserk: ['도끼 휘두르기:arc', '광폭화:buff', '분쇄:target', '소용돌이:spin', '피의 돌진:dash', '흡혈 일격:arc', '지옥 도끼:multi', '학살의 비:rain', '세계 파괴:nova'],
  fire:    ['파이어볼:shot', '불기둥:target', '화염 파동:multi', '불의 고리:spin', '메테오:rain', '불의 정령:summon', '홍염 폭발:target', '태양 광선:shot', '초신성:nova'],
  ice:     ['얼음 창:shot', '서리 고리:spin', '눈보라:rain', '얼음 갑옷:buff', '빙결 지대:target', '얼음 파편:multi', '빙룡의 숨결:shot', '얼음 정령:summon', '절대 영도:nova'],
  archer:  ['세 갈래 화살:multi', '관통 화살:shot', '화살비:rain', '바람 걸음:buff', '폭발 화살:target', '매 소환:summon', '폭풍 사격:multi', '유성 화살:shot', '하늘 가르기:nova'],
  rogue:   ['연속 찌르기:arc', '그림자 이동:dash', '표창 던지기:multi', '맹독 안개:target', '은밀한 집중:buff', '칼날 폭풍:spin', '분신술:summon', '암살:shot', '죽음의 무도:nova'],
  cleric:  ['치유의 빛:heal', '빛의 창:shot', '신성 지대:target', '축복:buff', '대치유:heal', '빛의 비:rain', '수호 천사:summon', '천벌:target', '부활의 광휘:nova'],
  monk:    ['정권 지르기:arc', '돌려차기:spin', '장풍:shot', '기 모으기:buff', '비룡각:dash', '백열권:multi', '기공 치유:heal', '천지 붕괴:target', '우주 일권:nova'],
  summon:  ['불여우 소환:summon', '정령 탄환:multi', '골렘 소환:summon', '생명의 샘:heal', '차원 균열:target', '정령의 비:rain', '드래곤 소환:summon', '차원 광선:shot', '만물 소환:nova'],
  gunner:  ['더블 샷:multi', '저격:shot', '수류탄:target', '긴급 회피:dash', '산탄:multi', '속사 준비:buff', '포격 요청:rain', '마탄:shot', '천벌의 포화:nova'],
};
const SKILL_TIERS = [1, 1, 2, 2, 3, 3, 4, 4, 5];
const SKILL_BASE = {
  arc:    { mult: 2.2, cd: 3,  mp: 8 },  spin:  { mult: 1.8, cd: 4,  mp: 12 }, shot: { mult: 2.4, cd: 4, mp: 12 },
  multi:  { mult: 1.1, cd: 3,  mp: 12 }, target:{ mult: 2.6, cd: 6,  mp: 18 }, dash: { mult: 2.0, cd: 5, mp: 10 },
  rain:   { mult: 1.3, cd: 10, mp: 28 }, heal:  { mult: 0,   cd: 12, mp: 25 }, buff: { mult: 0,   cd: 25, mp: 20 },
  summon: { mult: .9,  cd: 30, mp: 35 }, nova:  { mult: 7,   cd: 45, mp: 60 },
};
const SKILL_DESC = { arc: '앞을 크게 벤다', spin: '주위를 공격', shot: '뚫고 지나가는 강한 한 발', multi: '여러 발을 한꺼번에', target: '바라보는 곳에 폭발',
  dash: '앞으로 돌진하며 공격', rain: '넓은 곳에 연속 공격', heal: '나와 파티원 회복', buff: '잠시 공격력·방어력 상승', summon: '같이 싸우는 친구 소환', nova: '화면 전체를 휩쓴다' };
const SKILLS = {};
for (const job in SKILL_LIST) SKILL_LIST[job].forEach((s, i) => {
  const [name, type] = s.split(':'), tier = SKILL_TIERS[i], b = SKILL_BASE[type], id = job + i;
  SKILLS[id] = { id, job, name, type, tier, mult: b.mult * (1 + (tier - 1) * .4), cd: b.cd, mp: Math.round(b.mp * (1 + (tier - 1) * .6)),
    learnGold: [0, 0, 500, 3000, 15000, 80000][tier], book: tier >= 2 ? 'book' + tier : null, col: CLASSES[job].col };
});

// ---------- 각성 (최종 전직 뒤 1차 ~ 최종 각성 = adv 6 ~ 10) ----------
// 직업마다 각성 이름 5개와 각성기 5개
const AWAKEN = {
  warrior: { names: ['각성 검투사', '황금 기사', '천상의 성기사', '신검의 주인', '불멸의 전신'], skills: ['황금 참격:arc', '왕의 돌격:dash', '천검 강림:rain', '불멸의 맹세:buff', '만신의 일격:nova'] },
  berserk: { names: ['각성 광전사', '피의 폭군', '아수라', '혈신', '종말의 마왕'], skills: ['아수라 난무:spin', '폭군의 돌진:dash', '지옥문 개방:target', '혈신의 분노:buff', '세상의 끝:nova'] },
  fire:    { names: ['각성 화염술사', '불사조의 사도', '겁화의 현자', '태양의 화신', '창세의 불꽃'], skills: ['불사조 날개:multi', '겁화 기둥:target', '태양 낙하:rain', '창염의 창:shot', '창세의 불:nova'] },
  ice:     { names: ['각성 빙결술사', '빙룡의 사도', '만년설의 현자', '절대영도의 왕', '태초의 겨울'], skills: ['빙룡 강림:shot', '만년 빙벽:spin', '얼음 감옥:target', '유성 빙우:rain', '태초의 겨울:nova'] },
  archer:  { names: ['각성 궁수', '폭풍의 눈', '하늘 지배자', '신궁', '창공의 신'], skills: ['폭풍 화살비:rain', '질풍 일섬:shot', '백발백중:multi', '신궁의 눈:buff', '창공 붕괴:nova'] },
  rogue:   { names: ['각성 도적', '월영 암살자', '심야의 사신', '그림자 황제', '무영신'], skills: ['월영참:arc', '그림자 도약:dash', '천 개의 칼날:multi', '무영 분신:summon', '종야:nova'] },
  cleric:  { names: ['각성 성직자', '세라핌의 사도', '신탁의 성녀단장', '대천사장', '창조의 빛'], skills: ['천사의 날개:heal', '심판의 창:shot', '성역 선포:target', '세라핌의 가호:buff', '천지창조:nova'] },
  monk:    { names: ['각성 무투가', '용권의 달인', '금강야차', '무신', '우주의 주먹'], skills: ['용권풍:spin', '금강불괴:buff', '백만 연타:multi', '야차 강림:dash', '빅뱅 권:nova'] },
  summon:  { names: ['각성 소환사', '신수의 계약자', '성좌의 군주', '창세 소환사', '만신의 주인'], skills: ['신수 청룡:summon', '신수 주작:rain', '신수 백호:target', '신수 현무:summon', '만신 강림:nova'] },
  gunner:  { names: ['각성 총사', '섬광의 사수', '철의 폭풍', '파멸의 포신', '신살의 총'], skills: ['섬광탄:target', '강철 폭우:multi', '궤도 포격:rain', '파멸포:shot', '신살탄:nova'] },
};
JOB_IDS.forEach(job => AWAKEN[job].skills.forEach((s, i) => {
  const [name, type] = s.split(':'), step = i + 1, b = SKILL_BASE[type], id = job + '_a' + step;
  SKILLS[id] = { id, job, name, type, tier: 5 + step, mult: b.mult * (2.6 + .3 * step), cd: b.cd, mp: Math.round(b.mp * 3.4),
    learnGold: [0, 50000, 100000, 200000, 400000, 800000][step], book: 'book5', col: CLASSES[job].col };
}));

// ---------- 전직 퀘스트 (전직·각성 전에 통과해야 하는 시험, 순서 = 지금 adv) ----------
// kill: lv 이상 몬스터 마릿수, elite: 정예, boss: 보스, relic: 내야 하는 보스의 증표
const ADV_QUESTS = [
  { name: '첫 걸음의 시험', lv: 1,   kill: 15,  elite: 0,  boss: 0, relic: 0 },
  { name: '2차 전직 시험',  lv: 13,  kill: 30,  elite: 1,  boss: 0, relic: 0 },
  { name: '3차 전직 시험',  lv: 40,  kill: 50,  elite: 3,  boss: 0, relic: 0 },
  { name: '4차 전직 시험',  lv: 60,  kill: 60,  elite: 3,  boss: 1, relic: 0 },
  { name: '최종 전직 시험', lv: 88,  kill: 80,  elite: 5,  boss: 1, relic: 0 },
  { name: '1차 각성 시련',  lv: 93,  kill: 100, elite: 5,  boss: 2, relic: 1 },
  { name: '2차 각성 시련',  lv: 115, kill: 120, elite: 8,  boss: 2, relic: 2 },
  { name: '3차 각성 시련',  lv: 140, kill: 150, elite: 10, boss: 3, relic: 3 },
  { name: '4차 각성 시련',  lv: 165, kill: 180, elite: 12, boss: 3, relic: 3 },
  { name: '최종 각성 시련', lv: 190, kill: 200, elite: 15, boss: 5, relic: 5 },
];

// ---------- 아이템 ----------
const RARITY = [
  { name: '일반', col: '#c8c8d0', mul: 1,   lines: 0 },
  { name: '고급', col: '#5fd068', mul: 1.2, lines: 1 },
  { name: '희귀', col: '#4aa8ff', mul: 1.45, lines: 2 },
  { name: '영웅', col: '#c060ff', mul: 1.8, lines: 3 },
  { name: '전설', col: '#ffb02a', mul: 2.3, lines: 4 },
];
const SLOTS = { weapon: '무기', helmet: '투구', armor: '갑옷', boots: '신발', ring: '반지', neck: '목걸이' };
const GEAR_PREFIX = [[1, '낡은'], [10, '튼튼한'], [20, '강철'], [35, '미스릴'], [50, '서리'], [65, '화염'], [80, '천공'], [93, '심연'], [105, '별빛'], [130, '강철심장'], [155, '영혼'], [180, '혼돈']];
const prefixFor = lv => GEAR_PREFIX.filter(p => lv >= p[0]).pop()[1];
const STACK = {
  potion:   { name: '빨간 포션',     type: 'use', hp: .3,  price: 20,  icon: 'potion', col: '#ff4040' },
  bigpotion:{ name: '큰 빨간 포션',  type: 'use', hp: .7,  price: 150, icon: 'potion', col: '#ff2a8a' },
  mana:     { name: '파란 포션',     type: 'use', mp: .4,  price: 30,  icon: 'potion', col: '#3a8aff' },
  elixir:   { name: '엘릭서',        type: 'use', hp: 1, mp: 1, price: 600, icon: 'potion', col: '#ffd84a' },
  stone:    { name: '강화석',        type: 'mat', price: 100, icon: 'gem', col: '#8ae8ff' },
  junk:     { name: '몬스터 전리품', type: 'junk', price: 10, icon: 'blob', col: '#c8a878' },
  relic:    { name: '보스의 증표',   type: 'junk', price: 2000, icon: 'gem', col: '#ffd84a' },
  book2:    { name: '2차 비급서',    type: 'mat', price: 300,  icon: 'book', col: '#5fd068' },
  book3:    { name: '3차 비급서',    type: 'mat', price: 1500, icon: 'book', col: '#4aa8ff' },
  book4:    { name: '4차 비급서',    type: 'mat', price: 6000, icon: 'book', col: '#c060ff' },
  book5:    { name: '최종 비급서',   type: 'mat', price: 20000, icon: 'book', col: '#ffb02a' },
  reset:    { name: '스탯 초기화 물약', type: 'use', price: 1000, icon: 'potion', col: '#ffffff' },
};
const SLOT_ICON = { helmet: 'helmet', armor: 'armor', boots: 'boots', ring: 'ring', neck: 'neck' };

function makeGear(slot, lv, rar) {
  const r = RARITY[rar], v = () => .9 + Math.random() * .2;
  const g = { gear: 1, slot, lv, rar, plus: 0, st: {} };
  if (slot === 'weapon') g.st.atk = Math.round((5 + lv * 2.2) * r.mul * v());
  else if (slot === 'armor') g.st.def = Math.round((3 + lv * 1.2) * r.mul * v());
  else if (slot === 'helmet') { g.st.def = Math.round((1 + lv * .7) * r.mul * v()); g.st.hp = Math.round(lv * 3 * r.mul); }
  else if (slot === 'boots') { g.st.def = Math.round((1 + lv * .5) * r.mul * v()); g.st.mp = Math.round(lv * 2 * r.mul); }
  else if (slot === 'ring') g.st.atk = Math.round((1 + lv * .5) * r.mul * v());
  else g.st.hp = Math.round((10 + lv * 8) * r.mul * v());
  const keys = Object.keys(STAT_NAMES);
  for (let i = 0; i < r.lines; i++) {
    const k = keys[Math.random() * keys.length | 0];
    g.st[k] = (g.st[k] || 0) + Math.max(1, Math.round((1 + lv * .25) * v()));
  }
  return g;
}
function gearName(g) {
  const base = g.slot === 'weapon' ? '무기' : SLOTS[g.slot];
  return `${prefixFor(g.lv)} ${base}${g.plus ? ' +' + g.plus : ''}`;
}
const gearPrice = g => Math.round((20 + g.lv * 8) * RARITY[g.rar].mul * RARITY[g.rar].mul * (1 + g.plus * .3));
// 세트 효과: 같은 이름(낡은, 튼튼한 ...)의 장비를 여러 개 입으면 붙음
const SET_STEPS = [[2, 'HP +6%'], [4, '공격력 +8%'], [6, '공격력 10% 더 · 방어력 +15%']];
function setOf(equip) {
  const n = {};
  for (const slot in equip) if (equip[slot]) { const p = prefixFor(equip[slot].lv); n[p] = (n[p] || 0) + 1; }
  const [name, count] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ['', 0];
  return { name, count, hp: count >= 2 ? 1.06 : 1, atk: (count >= 4 ? 1.08 : 1) * (count >= 6 ? 1.1 : 1), def: count >= 6 ? 1.15 : 1 };
}
function gearStats(g) {
  const out = {};
  for (const k in g.st) out[k] = (k === 'atk' || k === 'def' || k === 'hp' || k === 'mp') ? Math.round(g.st[k] * (1 + g.plus * .1)) : g.st[k];
  return out;
}
const statText = s => Object.entries(s).map(([k, v]) => `${{ atk: '공격', def: '방어', hp: 'HP', mp: 'MP' }[k] || STAT_NAMES[k]} +${v}`).join(' · ');
const rollRarity = bonus => { const x = Math.random() / (1 + bonus); return x < .008 ? 4 : x < .04 ? 3 : x < .13 ? 2 : x < .38 ? 1 : 0; };
const bookTierFor = lv => lv < 37 ? 2 : lv < 66 ? 3 : lv < 80 ? 4 : 5;

// ---------- 튜토리얼 (끝내고 Lv.5 가 되면 직업 선택) ----------
const TUTORIAL = [
  { text: '움직여 보기: WASD 나 방향키로 걸어 다녀', ev: 'move', n: 120, xp: 60 },
  { text: '허수아비(광장 오른쪽 아래)를 Space 로 5번 때리기', ev: 'dummy', n: 5, xp: 80 },
  { text: '촌장에게 다가가 E 를 눌러 인사하기', ev: 'talk_chief', n: 1, xp: 90 },
  { text: 'I 를 눌러 가방 열어 보기', ev: 'open_inv', n: 1, xp: 60 },
  { text: 'Q 를 눌러 빨간 포션 마시기', ev: 'potion', n: 1, xp: 70 },
  { text: '마을 밖에서 슬라임 3마리 잡기 (서쪽 풀밭)', ev: 'kill_slime', n: 3, xp: 110 },
  { text: 'C 를 눌러 스탯 올리기', ev: 'stat', n: 1, xp: 130 },
];

// ---------- 메인 퀘스트 (지역마다 3개) ----------
const MAIN_QUESTS = [];
(function () {
  const order = ['grass', 'forest', 'desert', 'water', 'snow', 'lava', 'cloud', 'abyss', 'crystal', 'rust', 'swamp', 'chaos'];
  for (const reg of order) {
    const mons = Object.values(World.MONSTERS).filter(m => m.region === reg);
    const rn = World.REGIONS.find(r => r.id === reg).name;
    const [a, b, c] = mons.filter(m => !m.boss), boss = mons.find(m => m.boss);
    const q = (mon, n, title) => MAIN_QUESTS.push({ mon: mon.id, n, title, lv: mon.lv,
      gold: mon.boss ? mon.lv * 100 : mon.lv * 25, xp: Math.round(needXp(mon.lv) * (mon.boss ? .5 : .35)) });
    q(a, 8, `${rn}: ${a.name} 퇴치`); q(c, 8, `${rn}: ${b.name}을(를) 지나 ${c.name} 퇴치`); q(boss, 1, `${rn}의 주인, ${boss.name}`);
    MAIN_QUESTS[MAIN_QUESTS.length - 2].title = `${rn}: ${c.name} 퇴치`;
  }
})();

const ATTEND = [
  { gold: 200, items: [['potion', 10]] }, { gold: 300, items: [['mana', 10]] }, { gold: 500, items: [['stone', 3]] },
  { gold: 700, items: [['bigpotion', 5]] }, { gold: 1000, items: [['stone', 5]] }, { gold: 1500, items: [['elixir', 3]] },
  { gold: 3000, items: [['stone', 10], ['book2', 1]] },
];

// ---------- 업적 (받으면 칭호를 달 수 있음) ----------
const ACHIEVEMENTS = [
  ['k100', '풋내기 사냥꾼', '몬스터 100마리', s => s.kills, 100, 500],
  ['k1000', '사냥의 달인', '몬스터 1,000마리', s => s.kills, 1000, 5000],
  ['k5000', '몬스터의 악몽', '몬스터 5,000마리', s => s.kills, 5000, 30000],
  ['e10', '정예 추적자', '정예 10마리', s => s.elites, 10, 1500],
  ['e100', '정예 학살자', '정예 100마리', s => s.elites, 100, 20000],
  ['b1', '보스 도전자', '보스 1번 처치', s => s.bosses, 1, 1000],
  ['b50', '전설의 영웅', '보스 50번 처치', s => s.bosses, 50, 50000],
  ['l20', '어엿한 모험가', 'Lv.20 달성', s => s.lvl, 20, 1000],
  ['l50', '베테랑', 'Lv.50 달성', s => s.lvl, 50, 10000],
  ['l100', '정점에 선 자', 'Lv.100 달성', s => s.lvl, 100, 100000],
  ['p10', '대장간 단골', '+10 강화 성공', s => s.maxPlus, 10, 10000],
];
