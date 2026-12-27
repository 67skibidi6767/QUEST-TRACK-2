// 맵: 한 칸은 16픽셀. 0 빈칸, 1 땅, 2 나무상자, 3 널빤지(위로만 밟힘), 4 건초 블록, 5 통통 건초(튕김)
const T = 16, LW = 246, LH = 16;
const GATE = 170, POND = 228, BARN0 = 59, BARN1 = 108;

function buildLevel() {
  const g = new Uint8Array(LW * LH);
  const put = (x, y, t) => { g[y * LW + x] = t; };
  const ground = (a, b, top = 12) => { for (let x = a; x <= b; x++) for (let y = top; y < LH; y++) put(x, y, 1); };
  const row = (a, b, y, t = 3) => { for (let x = a; x <= b; x++) put(x, y, t); };
  // 1. 오리장 마당
  ground(0, 14); ground(15, 19, 11); ground(20, 26); ground(30, 51); ground(55, 117);
  row(33, 36, 9); row(38, 42, 6);
  put(23, 11, 2); put(48, 11, 4); put(49, 11, 4); put(49, 10, 4);
  // 2. 헛간
  put(66, 11, 2); put(67, 11, 2); put(67, 10, 2);
  row(74, 78, 9); row(80, 90, 6); row(93, 97, 9);
  put(101, 11, 4); put(102, 11, 4); put(102, 10, 4);
  // 3. 옥수수밭
  ground(121, 127); ground(128, 134, 10); ground(139, 149); ground(153, 155); ground(163, 226);
  put(142, 11, 5); row(144, 148, 5); row(136, 137, 8);
  // 4. 추격전
  for (const x of [181, 196, 210, 211]) put(x, 11, 2);
  put(211, 10, 2); put(203, 11, 4);
  for (const [a, b] of [[187, 188], [199, 201], [215, 217]])
    for (let x = a; x <= b; x++) for (let y = 12; y < LH; y++) put(x, y, 0);
  ground(222, 226, 11);

  const corn = [];
  const line = (a, b, y) => { for (let x = a; x <= b; x++) corn.push([x * T + 8, y * T + 8]); };
  line(9, 12, 10); line(16, 18, 9); line(27, 29, 8); line(33, 36, 8); line(44, 46, 10); line(52, 54, 8);
  line(62, 64, 10); line(75, 77, 8); line(81, 83, 5); line(88, 90, 5); line(94, 96, 8); line(104, 106, 10);
  line(118, 120, 8); line(130, 133, 8); line(136, 137, 6); line(144, 144, 4); line(148, 148, 4); line(150, 152, 8); line(157, 160, 8);
  line(176, 179, 10); line(187, 188, 8); line(191, 194, 10); line(199, 201, 8); line(206, 208, 10); line(215, 217, 8); line(223, 225, 9);

  return {
    g, corn,
    keys: [[40, 5], [86, 5], [146, 4]].map(([x, y]) => [x * T + 8, y * T + 6]),
    checks: [3, 57, 112, 166].map(x => x * T),
    hay: [71, 81, 91, 45].map(x => x * T),
    mover: { x0: 156 * T, x1: 160 * T, y: 12 * T, w: 48 },
    signs: [
      [6, '← → 로 걷고, 스페이스로 점프!'],
      [21, '공중에서 점프를 꾹 누르면 파닥파닥 날아요'],
      [31, '열쇠 3개를 모으면 정문이 열려요. 첫 열쇠는 위쪽에!'],
      [43, 'X 를 누르면 꽥! 동물들이 깜짝 놀라 멈춰요'],
      [69, '쉿, 농부다! 건초더미에서 ↓ 를 누르면 숨어요'],
      [123, '고슴도치는 밟으면 따가워요. 뛰어넘어요!'],
      [140, '동그란 건초를 밟으면 통통 튀어요'],
      [164, '정문이다! 문을 열면 뒤도 보지 말고 달려!'],
    ].map(([x, t]) => ({ x: x * T, t })),
    foes: [
      ['chicken', 37], ['dog', 41], ['farmer', 79, 73, 98], ['chicken', 85, 0, 0, 6], ['chicken', 105],
      ['crow', 119, 0, 0, 8], ['hedgehog', 125], ['chicken', 132, 0, 0, 10], ['crow', 137, 0, 0, 6],
      ['dog', 147], ['crow', 158, 0, 0, 8], ['hedgehog', 192], ['hedgehog', 207],
    ],
  };
}
