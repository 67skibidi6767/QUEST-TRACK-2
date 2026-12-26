// 길드: 내 길드 / 길드 검색, 가입 신청과 수락, 길드 로고, 편의 업그레이드
'use strict';

// ---------- 로고 50개 + 전용 로고 1개 (픽셀 그림, # 는 그림색) ----------
const EMBLEM_ART = [
  '....#..../...###.../...###.../#########/.#######./..#####../..##.##../.##...##.',   // 별
  '........./#...#...#/##.###.##/#########/#########/#########/#########/.........',   // 왕관
  '.......##/......###/.....###./#...###../##.###.../.####..../..##...../.#.##....',   // 검
  '##.....##/###...###/.###.###./..#####../...###.../..#####../###...###/##.....##',   // 쌍검
  '.#######./#########/###.#.###/##..#..##/#########/.###.###./..#####../...###...',   // 해골
  '.##...##./####.####/#########/#########/.#######./..#####../...###.../....#....',   // 하트
  '....#..../....##.../..#.###../.##.####./.########/##.######/##..####./.#####...',   // 불꽃
  '....#..../...###.../..#####../.##.####./##.######/##.######/.#######./..#####..',   // 물방울
  '.....###./....###../...###.../..######./....###../...###.../..##...../.#.......',   // 번개
  '..#####../.###...../###....../###....../###....../###....../.###...../..#####..',   // 초승달
  '....#..../.#..#..#./..#####../..#####../###...###/..#####../..#####../.#..#..#.',   // 해
  '....#..../.#..#..#./..#.#.#../...###.../#########/...###.../..#.#.#../.#..#..#.',   // 눈송이
  '.......##/.....####/...#####./..####.../.###.#.../.##.#..../.#.#...../#........',   // 잎
  '...###.../..#####../.#######./#########/.#######./....#..../...###.../..#####..',   // 나무
  '........./....#..../...###.../..##.##../.##...#../##..#..##/#..###..#/#########',   // 산
  '........./..##...../.#..#..##/#....##../..##...../.#..#..##/#....##../.........',   // 파도
  '...###.../....#..../..#####../....#..../....#..../#...#...#/##..#..##/.#######.',   // 닻
  '....#..../....##.../....###../....####./....#..../#########/.#######./..#####..',   // 돛단배
  '##.....##/###...###/#########/#.#####.#/##..#..##/.#######./..##.##../...###...',   // 여우
  '#.......#/##.....##/###...###/#########/##.###.##/.#######./..#####../...#.#...',   // 늑대
  '##......./.###...##/..###.###/...######/..#####../.##.###../##...##../#....#...',   // 용
  '#.......#/###...###/####.####/.#######./..#####../...###.../..#.#.#../.........',   // 날개
  '.##...##./.##...##./........./##.###.##/##.###.##/..#####../.#######./..##.##..',   // 발자국
  '....##.../...####../..##..##./..#....#./.##..####/.#...###./##...##../#........',   // 낚싯바늘
  '.#######./#########/##.###.##/#########/###...###/.#######./..#.#.#../.........',   // 도깨비
  '..#####../.#######./##..#..##/##..#..##/#########/#########/#########/#.##.##.#',   // 유령
  '........./..#####../.##...##./##..#..##/##.###.##/##..#..##/.##...##./..#####..',   // 과녁
  '....#..../...#.#.../..#...#../.#..#..#./#..###..#/.#..#..#./..#...#../...###...',   // 마름모 보석
  '..#####../.#.#.#.#./##.#.#.##/.#######./..#.#.#../...###.../....#..../.........',   // 다이아
  '.#######./##.###.##/#..###..#/##.###.##/.#######./...###.../....#..../..#####..',   // 우승컵
  '..#####../..#...#../..#...#../..#####../...###.../....#..../....##.../....###..',   // 열쇠
  '..#####../.#.....#./.#.....#./#########/####.####/###...###/####.####/#########',   // 자물쇠
  '#########/.#.....#./..#...#../...#.#.../....#..../...###.../..#####../#########',   // 모래시계
  '.#..#..#./.#..#..#./.#######./....#..../....#..../....#..../....#..../....#....',   // 삼지창
  '.######../########./###.#.##./...##..../...##..../...##..../...##..../...##....',   // 망치
  '.##.#..../####.#.../#####..../.####..../..#.#..../.....#.../......#../.......#.',   // 도끼
  '.##....../.#.#...../.#..#..../########./.#..#..../.#.#...../.##....../.........',   // 활
  '.#######./.#######./.#######./.#######./..#####../..#####../...###.../....#....',   // 방패
  '...###.../...###.../....#..../...###.../..#...#../.#..##.#./.#.####.#/..#####..',   // 물약
  '#########/#...#...#/#...#...#/#...#...#/#...#...#/#...#...#/#########/.........',   // 책
  '....#####/....#...#/....#...#/....#...#/....#...#/.####.###/##### ###/.##...#..',   // 음표
  '.##...##./####.####/.###.###./..##.##../....#..../.###.###./####.####/.##...##.',   // 클로버
  '...#.#.../.#.###.#./..#####../###.#.###/..#####../.#.###.#./...#.#.../.........',   // 꽃
  '...#...../..##...../..###..#./.####.##./.#######./##.######/##...###./.##.###..',   // 큰 불
  '#...#...#/.#..#..#./..#.#.#../...###.../#########/...###.../..#.#.#../.#..#..#.',   // 빛
  '........./..#####../.#.....#./#..###..#/#..#.#..#/#..###..#/.#.....#./..#####..',   // 눈동자
  '....#..../...###.../..#.#.#../.#..#..#./....#..../....#..../...###.../..##.##..',   // 화살
  '..##.##../.#..#..#./#...#...#/#.......#/.#.....#./..#...#../...#.#.../....#....',   // 빈 하트
  '#########/##.....##/#.#...#.#/#..#.#..#/#...#...#/#..#.#..#/#.#...#.#/#########',   // 편지
  '....#..../..#.#.#../...###.../.#######./...###.../..#.#.#../.#..#..#./....#....',   // 수리검
];
const EMBLEM_COL = ['#e8414f', '#3a78d8', '#2f9e5a', '#8a4fd0', '#d8862a', '#1f8f98', '#c04088', '#5a6478', '#8a5a2e', '#2a2448'];
const EMBLEM_SHAPE = [
  'M1 1h14v9l-7 6-7-6z',                  // 방패
  'M4 0h8l4 4v8l-4 4H4l-4-4V4z',          // 팔각
  'M8 0l8 8-8 8-8-8z',                    // 마름모
  'M1 1h14v14H1z',                        // 네모
  'M5 0h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1H5v-1H3v-2H1v-2H0V5h1V3h2V1h2z',   // 동그라미
];
const JKT_ID = 50;   // 코드를 넣어야 나오는 전용 로고
const JKT_ART = '..#.#.#.###/..#.##...#./..#.#....#./#.#.##...#./.#..#.#..#.';
const emblemCache = {};
// 직접 그린 로고: 16x16 칸을 글자 256개로 (0 은 빈칸)
const ART_PRICE = 1000000, ART_SIZE = 16;
const ART_COL = ['', '#1b1424', '#ffffff', '#b9c0cc', '#6a7280', '#e8414f', '#ff9ad0', '#d8862a', '#ffd84a', '#5fd068', '#2f7a46', '#8ae8ff', '#3a78d8', '#8a4fd0', '#8a5a2e', '#f0c8a0'];
const isArt = v => typeof v === 'string' && /^[0-9a-f]{256}$/.test(v);
const artSVG = art => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">${[...art].map((c, i) => c === '0' ? '' : `<rect x="${i % 16}" y="${i >> 4}" width="1" height="1" fill="${ART_COL[parseInt(c, 16)]}"/>`).join('')}</svg>`);
function emblemURL(id) {
  if (isArt(id)) return artSVG(id);
  id = id === JKT_ID || (id >= 0 && id < EMBLEM_ART.length) ? id : 0;
  if (emblemCache[id]) return emblemCache[id];
  const jkt = id === JKT_ID, rows = (jkt ? JKT_ART : EMBLEM_ART[id]).split('/');
  const dots = (col, dx, dy) => rows.map((r, y) => [...r].map((c, x) => c === '#' ? `<rect x="${x + dx}" y="${y + dy}" width="1" height="1" fill="${col}"/>` : '').join('')).join('');
  const body = jkt
    ? `<path d="M1 1h14v9l-7 6-7-6z" fill="#15121f" stroke="#ffd84a" stroke-width="1"/><path d="M4 3h2v1h1v-2h2v2h1v-1h2v2H4z" fill="#ffd84a"/>${dots('#000000', 3, 7)}${dots('#ffd84a', 2.5, 6.5)}`
    : `<path d="${EMBLEM_SHAPE[(id * 3 + Math.floor(id / 5)) % 5]}" fill="${EMBLEM_COL[(id * 7) % 10]}" stroke="#1b1424" stroke-width="1"/>${dots('#1b1424', 4, 4.5)}${dots(id % 3 ? '#ffffff' : '#ffe27a', 3.5, 4)}`;
  return emblemCache[id] = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">${body}</svg>`);
}

// ---------- 창 ----------
const gForm = { name: '', logo: 0, code: '', jkt: false, q: '', picking: false, notice: null, drawing: false, art: null, color: 8, paying: 0 };
const emblemImg = id => el('img', { src: emblemURL(id), alt: '' });
const gInput = (key, props) => { const i = el('input', { ...props, value: gForm[key] }); i.oninput = () => gForm[key] = i.value; return i; };
const jktCode = () => gForm.jkt ? 'JKT' : '';
function emblemPicker(current, owned, pick) {
  const ids = [...Array(EMBLEM_ART.length).keys()];
  if (gForm.jkt || owned) ids.push(JKT_ID);
  return [
    el('div', 'grid', ...ids.map(id => el('div', { className: 'slot' + (id === current ? ' picked' : ''), onclick: () => { SFX.play('click'); pick(id); } }, emblemImg(id)))),
    row(gInput('code', { maxLength: 10, placeholder: '로고 코드' }), btn('코드 입력', () => {
      if (gForm.code.trim().toUpperCase() !== 'JKT') { sys('맞는 코드가 아니에요.'); return; }
      gForm.jkt = true; gForm.code = ''; SFX.play('rare'); sys('{spark} 전용 로고가 열렸어요!'); pick(JKT_ID);
    })),
  ];
}
// 도트 그림판: 누르거나 끌어서 칠함
function artEditor(g) {
  if (!gForm.art) gForm.art = [...(g.art || '0'.repeat(256))];
  const cv2 = el('canvas', { width: 256, height: 256 });
  cv2.style.cssText = 'width:256px;height:256px;image-rendering:pixelated;touch-action:none;cursor:crosshair;border:2px solid #4a3d66;align-self:center';
  const c = cv2.getContext('2d'), preview = emblemImg(0);
  preview.style.cssText = 'width:48px;height:48px';
  const draw = () => {
    gForm.art.forEach((v, i) => {
      const x = i % ART_SIZE, y = i >> 4;
      c.fillStyle = v === '0' ? ((x + y) % 2 ? '#2e2542' : '#1a1428') : ART_COL[parseInt(v, 16)];
      c.fillRect(x * 16, y * 16, 16, 16);
    });
    preview.src = artSVG(gForm.art.join(''));
  };
  const paint = e => {
    const r = cv2.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * ART_SIZE), y = Math.floor((e.clientY - r.top) / r.height * ART_SIZE);
    if (x < 0 || y < 0 || x >= ART_SIZE || y >= ART_SIZE) return;
    gForm.art[y * ART_SIZE + x] = gForm.color.toString(16); draw();
  };
  cv2.onpointerdown = e => { e.preventDefault(); cv2.setPointerCapture(e.pointerId); paint(e); };
  cv2.onpointermove = e => { if (e.buttons & 1) paint(e); };
  const palette = el('div', 'tabs', ...ART_COL.map((col, i) => {
    const b = el('div', { className: 'slot' + (i === gForm.color ? ' picked' : ''), title: i ? '' : '지우개', textContent: i ? '' : '지움', onclick: () => { gForm.color = i; renderWin(); } });
    b.style.cssText = `width:30px;height:30px;font-size:10px;${i ? 'background:' + col : ''}`;
    return b;
  }));
  draw();
  const price = g.art ? 0 : ART_PRICE;   // 처음 한 번만 냄
  return [
    el('h3', { textContent: '직접 그리기' }),
    palette, cv2,
    row(preview, info('미리 보기', price ? `처음 한 번만 ${fmt(price)} G (보유 ${fmt(me.gold)} G)` : '값을 이미 냈어요. 다시 그려도 무료예요.'),
      btn('모두 지우기', () => { gForm.art.fill('0'); draw(); }, 'gray'),
      btn('저장하기', () => {
        const art = gForm.art.join('');
        if (/^0+$/.test(art)) { sys('그림을 먼저 그려 줘.'); return; }
        if (me.gold < price) { sys(`골드가 부족해요. ${fmt(ART_PRICE)} G 가 필요해요.`); return; }
        if (Date.now() - gForm.paying < 3000) return;
        ask(price ? `${fmt(price)} G 를 내고 이 그림을 길드 로고로 할까?` : '이 그림을 길드 로고로 할까?', () => { gForm.paying = Date.now(); NET.send({ t: 'g_art', art }); });
      }, 'green', me.gold < price)),
  ];
}
const UPGRADE_TEXT = { bag: ['가방 칸', n => `길드원 가방 ${40 + n * 5}칸`], storage: ['창고 칸', n => `길드원 창고 ${40 + n * 10}칸`], members: ['길드 인원', n => `최대 ${30 + n * 5}명`] };

function myGuildPage(g) {
  if (!g) return [
    el('p', { textContent: '아직 길드가 없어요. 새로 만들거나 [길드 검색]에서 가입을 신청해요.' }),
    el('h3', { textContent: '새 길드 만들기' }),
    row(emblemImg(gForm.logo), gInput('name', { maxLength: 10, placeholder: '새 길드 이름' }), btn('만들기 (1,000 G)', () => {
      const name = gForm.name.trim(); if (!name) return;
      if (me.gold < 1000) { sys('골드가 부족해요.'); return; }
      NET.send({ t: 'g_create', name, logo: gForm.logo, code: jktCode() });
    })),
    el('p', { textContent: '길드 로고를 골라요.' }),
    emblemPicker(gForm.logo, false, id => { gForm.logo = id; renderWin(); }),
  ];
  const master = g.master === g.me;
  return [
    row(emblemImg(g.logo), info(g.name, `Lv.${g.level} · ${g.members.length}/${g.max}명 · 길드 포인트 ${fmt(g.points)}`),
      master ? btn(gForm.picking ? '로고 닫기' : '로고 바꾸기', () => { gForm.picking = !gForm.picking; renderWin(); }, 'gray') : null),
    master && gForm.picking ? [
      emblemPicker(g.logo, g.logo === JKT_ID, id => NET.send({ t: 'g_logo', logo: id, code: jktCode() })),
      row(btn(gForm.drawing ? '그림판 닫기' : g.art ? '직접 그리기' : `직접 그리기 (${fmt(ART_PRICE)} G)`, () => { gForm.drawing = !gForm.drawing; gForm.art = null; renderWin(); }),
        g.art && g.logo !== g.art ? btn('내가 그린 그림으로 (무료)', () => NET.send({ t: 'g_logo', logo: 'art' }), 'gray') : null),
      gForm.drawing ? artEditor(g) : null,
    ] : null,
    master ? (() => {
      const i = el('input', { maxLength: 60, value: gForm.notice ?? g.notice, placeholder: '길드 공지' }); i.oninput = () => gForm.notice = i.value;
      return row(i, btn('공지 바꾸기', () => { NET.send({ t: 'g_notice', text: i.value }); gForm.notice = null; }));
    })() : el('p', { textContent: '{horn} ' + (g.notice || '공지 없음') }),
    el('p', { textContent: '길드 채팅: /g 할 말' }),
    el('h3', { textContent: '길드 보스' }),
    el('p', { textContent: `길드 수호룡 (Lv.${RAID_REWARD[3].lv} 부터). 같은 서버의 길드원은 싸우는 중에도 참가할 수 있어요. 때린 사람 모두 ${fmt(RAID_REWARD[3].gold)} G, 강화석 ${RAID_REWARD[3].stone}개 · 길드 포인트 +300 · 잡으면 10분 뒤에 다시.` }),
    raid ? btn('던전에서 나가기', () => { closeAll(); leaveRaid(); }, 'gray')
      : btn('길드 보스 열기 · 참가', () => { closeAll(); NET.send({ t: 'r_start', tier: 3 }); }, 'green', me.lvl < RAID_REWARD[3].lv),
    master ? [
      el('h3', { textContent: `가입 신청 ${g.requests.length}건` }),
      g.requests.length ? g.requests.map(r => row(info(r.name, `Lv.${r.lvl}`),
        btn('수락', () => NET.send({ t: 'g_accept', uid: r.uid }), 'green'), btn('거절', () => NET.send({ t: 'g_reject', uid: r.uid }), 'gray'))) : el('p', { textContent: '새 신청이 없어요.' }),
    ] : null,
    el('h3', { textContent: '업그레이드' }),
    Object.entries(UPGRADE_TEXT).map(([key, [title, desc]]) => {
      const n = g.up[key], cost = g.costs[n];
      return row(info(`${title} ${n}/${g.costs.length}단계`, cost ? `${desc(n)} → ${desc(n + 1)} · ${fmt(cost)} 포인트` : `${desc(n)} · 최대`),
        master && cost ? btn('올리기', () => NET.send({ t: 'g_up', key }), 'green', g.points < cost) : null);
    }),
    el('p', { textContent: '길드 포인트는 길드원이 몬스터를 잡으면 모여요. 업그레이드는 길드장만 할 수 있어요.' }),
    el('h3', { textContent: '길드원' }),
    g.members.map(m => row(info(`${g.master === m.uid ? '{crown} ' : ''}${m.name}`, `Lv.${m.lvl} · ${m.ch ? `접속 중 (${chLabel(m.ch)})` : '오프라인'}`),
      master && m.uid !== g.me ? btn('내보내기', () => NET.send({ t: 'g_kick', uid: m.uid }), 'gray') : null)),
    btn('길드 탈퇴', () => ask('정말 길드를 나갈까?', () => NET.send({ t: 'g_leave' })), 'gray'),
  ];
}
const searchGuilds = () => NET.send({ t: 'g_list', q: gForm.q.trim() });
function searchPage(g) {
  const input = gInput('q', { maxLength: 10, placeholder: '길드 이름 검색' });
  input.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') searchGuilds(); };
  return [
    row(input, btn('검색', searchGuilds)),
    (NET.glist || []).length ? NET.glist.map(x => row(emblemImg(x.logo), info(x.name, `Lv.${x.level} · ${x.count}/${x.max}명 · 길드장 ${x.master}`),
      g ? null
        : x.requested ? btn('신청 취소', () => NET.send({ t: 'g_cancel', name: x.name, q: gForm.q.trim() }), 'gray')
          : btn('가입 신청', () => NET.send({ t: 'g_join', name: x.name, q: gForm.q.trim() }), 'green', x.count >= x.max)))
      : el('p', { textContent: gForm.q.trim() ? '그런 이름의 길드가 없어요.' : '아직 길드가 없어요.' }),
    el('p', { textContent: g ? '이미 길드가 있어요.' : '길드장이 수락하면 가입돼요.' }),
  ];
}
WINDOWS.guild = () => {
  if (!NET.on) return ['{castle} 길드', el('p', { textContent: '길드는 서버에 접속했을 때만 쓸 수 있어요.' })];
  const g = NET.guild, page = curTab === 1 ? 1 : 0;
  const tabBar = el('div', 'tabs', ...['내 길드', '길드 검색'].map((n, i) => btn(n, () => { curTab = i; if (i) searchGuilds(); renderWin(); $('winBody').scrollTop = 0; }, i === page ? '' : 'gray')));
  return ['{castle} 길드', tabBar, ...(page ? searchPage(g) : myGuildPage(g))];
};
