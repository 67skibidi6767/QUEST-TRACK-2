// 이모지 대신 쓰는 SVG 픽셀 아이콘
'use strict';
const ICONS = (function () {
  const P = { o: '#1b1424', w: '#ffffff', y: '#ffd84a', Y: '#d89a20', r: '#e8414f', g: '#5fd068', b: '#4aa8ff', c: '#8ae8ff', p: '#c060ff', n: '#8a5a2e', N: '#c89050', s: '#b9c0cc', S: '#6a7280', k: '#f6cfa6' };
  const A = {
    star:     ['....y....', '...yyy...', '...ywy...', 'yyyywyyyy', '.yyyyyyy.', '..yyyyy..', '..yyYyy..', '.yyY.Yyy.', '.yY...Yy.'],
    crown:    ['.........', 'y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yyryybyyy', 'yyyyyyyyy', 'YYYYYYYYY', '.........'],
    trophy:   ['.yyyyyyy.', 'yywyyyyyy', 'y.wyyyy.y', 'y.yyyyy.y', '.yyyyyyy.', '...yyy...', '....Y....', '...YYY...', '..YYYYY..'],
    scroll:   ['.nnnnnnn.', 'nNNNNNNNn', '.wwwwwww.', '.wSSSSSw.', '.wwwwwww.', '.wSSSSww.', '.wwwwwww.', 'nNNNNNNNn', '.nnnnnnn.'],
    calendar: ['..S...S..', 'rrrrrrrrr', 'rrrrrrrrr', 'wwwwwwwww', 'wbwbwbwbw', 'wwwwwwwww', 'wbwbwrwww', 'wwwwwwwww'],
    spark:    ['....y....', '....y....', '...yyy...', '..yywyy..', 'yyywwwyyy', '..yywyy..', '...yyy...', '....y....', '....y....'],
    party:    ['b...y...r', '..r...g..', '....y...b', '.y.......', '...NN..p.', '..NnNN...', '.NNNnN...', 'NnNN.....', 'NN.......'],
    cap:      ['....S....', '..SSSSS..', 'SSSSSSSSS', '..SSSSSy.', '..ooooo.y', '..SSSSS.y', '...SSS..y'],
    check:    ['.........', '........g', '.......gg', 'g.....gg.', 'gg...gg..', '.gg.gg...', '..ggg....', '...g.....'],
    sword:    ['.......ss', '......sws', '.....sws.', '....sws..', '.y.sws...', '..ysw....', '..nyy....', '.nn..y...', 'nn.......'],
    globe:    ['..bbbbb..', '.bggbbbb.', 'bgggbbggb', 'bbggbbggb', 'bbbbbgggb', 'bbbbggggb', '.bbbbggb.', '..bbbbb..'],
    ship:     ['....n....', '....nww..', '....nwww.', '..wwnwww.', '.wwwn....', 'NNNNNNNNN', '.nNNNNNn.', 'bbbbbbbbb'],
    castle:   ['s.s...s.s', 'sss...sss', 'sssssssss', 'sSsssssSs', 'sssssssss', 'sssnnnsss', 'sssnnnsss', 'sssnnnsss'],
    crystal:  ['....c....', '...cwc...', '..cwccb..', '.cwccccb.', '.ccccccb.', '..cccbb..', '...cbb...', '....b....'],
    excl:     ['...yyy...', '...ywy...', '...ywy...', '...yyy...', '....y....', '.........', '...yyy...', '...yyy...'],
    ask:      ['..yyyyy..', '.yy...yy.', '......yy.', '....yyy..', '...yy....', '.........', '...yy....', '...yy....'],
    gift:     ['..y...y..', '...y.y...', 'rrrryrrrr', 'rrrryrrrr', '.rrryrrr.', '.rrryrrr.', '.rrryrrr.', '.rrryrrr.'],
    bag:      ['...nnn...', '..n...n..', '.NNNNNNN.', 'NNNNNNNNN', 'NNnnnnnNN', 'NNnyyynNN', 'NNNNNNNNN', '.NNNNNNN.'],
    chart:    ['.......r.', '.......r.', '....g..r.', '....g..r.', '.b..g..r.', '.b..g..r.', '.b..g..r.', 'sssssssss'],
    book:     ['.........', '.bbb.bbb.', 'bwwwbwwwb', 'bwSwbwSwb', 'bwwwbwwwb', 'bwSwbwSwb', 'bwwwbwwwb', 'bbbbbbbbb'],
    map:      ['.........', 'NNgggNNNN', 'NgggNNbbN', 'NNgNNbbbN', 'NNrNrNbNN', 'NNNrNNNNN', 'NNrNrNgNN', 'NNNNNgggN'],
    people:   ['.kk...kk.', '.kk...kk.', '.........', 'bbbb.gggg', 'bbbb.gggg', 'bbbb.gggg', '.bb...gg.'],
    horn:     ['.......r.', '.....rrr.', '.rrrrrrr.', '.rwrrrrrs', '.rrrrrrr.', '..n..rrr.', '..n....r.', '..nn.....'],
    cart:     ['s........', '.s.......', '.sssssss.', '..syyyys.', '..syyyys.', '..sssss..', '...S..S..', '..SS.SS..'],
    hammer:   ['..SSSSS..', '..SssssS.', '..SSSSS..', '....n....', '....n....', '....n....', '....n....', '...nnn...'],
    burst:    ['r...r...r', '.r..y..r.', '..ryyyr..', '...ywy...', 'ryywwwyyr', '...ywy...', '..ryyyr..', '.r..y..r.', 'r...r...r'],
    box:      ['.........', 'NNNNNNNNN', 'nnnnnnnnn', 'NNNNyNNNN', 'NNNNyNNNN', 'NNNNNNNNN', 'NNNNNNNNN', 'nnnnnnnnn'],
    coin:     ['..yyyyy..', '.yywyyYY.', 'yywyYYyYY', 'yywyYyyYY', 'yyyyYyyYY', 'yyyyYYyYY', '.yyyyyyY.', '..YYYYY..'],
    heart:    ['.rr...rr.', 'rwrr.rrrr', 'rrrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
    drop:     ['....b....', '....b....', '...bbb...', '..bwbbb..', '.bwbbbbb.', '.bbbbbbb.', '.bbbbbbb.', '..bbbbb..'],
    sound:    ['....s....', '...ss..c.', '.ssss.c.c', '.ssss.c.c', '.ssss.c.c', '.ssss.c.c', '...ss..c.', '....s....'],
    mute:     ['....s....', '...ss....', '.ssssr.r.', '.ssss.r..', '.ssss.r..', '.ssssr.r.', '...ss....', '....s....'],
    muscle:   ['...kkk...', '...kkkk..', '....kk...', '.kk.kk...', 'kkkkkk...', 'kkkkkkkk.', '.kkkkkkk.', '..kkkkk..'],
    close:    ['r.......r', 'rr.....rr', '.rr...rr.', '..rr.rr..', '...rrr...', '..rr.rr..', '.rr...rr.', 'rr.....rr', 'r.......r'],
    arrow:    ['...y.....', '...yy....', 'yyyyyy...', 'yyyyyyy..', 'yyyyyy...', '...yy....', '...y.....'],
  };
  const out = {};
  for (const name in A) {
    const rows = A[name];
    let rects = '';
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (P[r[x]]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${P[r[x]]}"/>`; });
    out[name] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 ${rows.length}" width="36" height="${rows.length * 4}" shape-rendering="crispEdges">${rects}</svg>`;
  }
  return out;
})();
const ICON_URL = {}, ICON_IMG = {};
for (const k in ICONS) { ICON_URL[k] = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICONS[k]); ICON_IMG[k] = new Image(); ICON_IMG[k].src = ICON_URL[k]; }

// 글 속의 {star} 같은 표시를 아이콘 그림으로 바꿔 줌
const TOKEN = /\{([a-z]+)\}/g;
const hasIcon = t => typeof t === 'string' && t.includes('{');
function rich(text) {
  const frag = document.createDocumentFragment();
  String(text).split(TOKEN).forEach((part, i) => {
    if (i % 2 && ICONS[part]) { const img = document.createElement('img'); img.className = 'ic'; img.src = ICON_URL[part]; img.alt = ''; frag.append(img); }
    else if (part) frag.append(i % 2 ? `{${part}}` : part);
  });
  return frag;
}
// 내용이 바뀔 때만 다시 그림
function setRich(node, text) { if (node.dataset.t === text) return; node.dataset.t = text; node.replaceChildren(rich(text)); }
