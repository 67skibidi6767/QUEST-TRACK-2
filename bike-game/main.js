// 게임 진행: 화면 전환, 입력, 카메라, 기록 저장
import * as THREE from 'three';
import { Course, COURSES, WEATHER, MEDALS, clamp, lerp, wrap } from './course.js';
import { Sim, DT } from './sim.js';
import { Bot, noInput } from './bot.js';
import { Bike, BIKES, COLORS, HELMETS } from './bike.js';
import { World } from './world.js';
import { Particles, Trail, Post } from './fx.js';
import * as au from './audio.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], KEY = 'bike-game-v1', Q = new URLSearchParams(location.search);
const SN = { top: '최고 속도', acc: '가속', turn: '핸들링', jump: '점프력' };
// ---- 저장 ----
let S = { coins: 0, bike: 'town', bikes: ['town'], up: {}, color: '#e2362b', helmet: 'half', helmets: ['half'], best: {}, course: 'forest', hints: {}, snd: true, mus: true, gfx: 'auto' };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const ghosts = { get: k => { try { return JSON.parse(localStorage.getItem(KEY + '-g-' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(KEY + '-g-' + k, JSON.stringify(v)); } catch { } } };
const stats = id => { const b = BIKES.find(b => b.id === id), u = S.up[id] || {}, o = {}; for (const k in SN) o[k] = Math.min(12, b.s[k] + (u[k] || 0)); return o; };
const look = () => ({ bike: S.bike, color: S.color, helmet: S.helmet });
const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 9.995 ? '0' : '') + s.toFixed(2); };
const num = n => Math.round(n).toLocaleString('ko-KR');

// ---- 화면 ----
const touch0 = matchMedia('(pointer:coarse)').matches || S.gfx === 'low'; let R; try { R = new THREE.WebGLRenderer({ canvas: $('#cv'), antialias: touch0, powerPreference: 'high-performance' }); } catch { $('#err').hidden = false; $('#err').textContent = '이 브라우저에서는 3D 화면을 켤 수 없어요. 크롬이나 엣지로 열어 주세요.'; throw new Error('no webgl'); }
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const touch = Q.has('touch') || matchMedia('(pointer:coarse)').matches; if (touch) { document.body.classList.add('istouch'); $('#touch').hidden = false; }
let low = S.gfx === 'low' || (S.gfx === 'auto' && touch), pr = 1, post = null;
const cam = new THREE.PerspectiveCamera(62, 1, .1, 1600), cm = { p: new THREE.Vector3(), yaw: 0, look: new THREE.Vector3(), fov: 62, shake: 0, roll: 0, snap: true };
function resize() { const w = innerWidth, h = innerHeight; pr = Math.min(devicePixelRatio, low ? 1.25 : 1.75) * (auto.k || 1); R.setPixelRatio(pr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); post?.size(w, h, pr); }
const auto = { k: 1, n: 0, t: 0 };
function gfx() { if (!low && !post) post = new Post(R); if (low) { post?.dispose(); post = null; } resize(); }

// ---- 게임 상태 ----
let mode = 'menu', course, world, sim, bot, bike, ghostBike, ghost = null, rec = [], recT = 0, wx = 'clear', parts, trail, acc = 0, prev = {}, pausedFrom = null, countT = 0, demo = true, endT = 0, hintT = 0, loading = false;
const courses = {};
const def = () => COURSES.find(c => c.id === S.course) || COURSES[0], key = () => S.course + '-' + wx;

function load() { // 코스와 날씨에 맞는 세계를 만든다
  world?.dispose(); course = courses[S.course] ||= new Course(def()); world = new World(course, wx, low);
  bike = new Bike(look()); ghostBike = new Bike({ bike: 'mtb', color: '#8ff3ff', helmet: 'half' }, true); ghostBike.root.visible = false; parts = new Particles(); trail = new Trail(S.color);
  world.scene.add(bike.root, ghostBike.root, parts.m, trail.m);
}
function begin(isDemo) {
  demo = isDemo; sim = new Sim(course, isDemo ? { top: 5, acc: 6, turn: 8, jump: 4 } : stats(S.bike), wx); bot = new Bot(sim); acc = 0; rec = []; recT = 0; cm.snap = true; endT = 0; trail.reset(); prev = {};
  ghost = isDemo ? null : ghosts.get(key()); ghostBike.root.visible = false; combo(null);
  if (isDemo && !course.park) { const z = 120; sim.place(course.cx(z), z, course.yawAt(z), 16); }
}
function fade(fn) { if (loading) return; loading = true; $('#fade').style.opacity = 1; setTimeout(() => { fn(); loading = false; last = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => $('#fade').style.opacity = 0)); }, 360); }
const show = id => { for (const s of ['menu', 'garage', 'hud']) $('#' + s).hidden = s !== id; };
function toMenu(rebuild) { modal(null); const go = () => { mode = 'menu'; show('menu'); if (rebuild) load(); begin(true); menuUI(); au.music('menu'); }; fade(go); }
function startRun() { modal(null); au.start(); fade(() => { bike.build(look()); trail.m.material.uniforms.c.value.set(S.color); begin(false); mode = 'count'; countT = 3.3; show('hud'); $('#score').hidden = !course.park; $('#bar').hidden = course.park; $('#bar u').hidden = !ghost; $('#pop').innerHTML = ''; au.music(course.id); hintT = 0; $('#hint').className = ''; }); }

// ---- 메뉴 ----
function wallet() { $$('[data-coins]').forEach(e => e.textContent = num(S.coins)); }
function medalOf(id, v) { const m = MEDALS[id]; if (v == null) return 0; for (let i = 0; i < 3; i++) if (id === 'park' ? v >= m[i] : v <= m[i]) return i + 1; return 0; }
const show1 = (id, v) => v == null ? '기록 없음' : id === 'park' ? num(v) + '점' : fmt(v);
function bestAny(id) { const l = Object.entries(S.best).filter(([k]) => k.startsWith(id + '-')).map(e => e[1]); return l.length ? (id === 'park' ? Math.max(...l) : Math.min(...l)) : null; }
function menuUI() {
  wallet(); const d = def(), b = S.best[key()], m = MEDALS[d.id];
  $('#cards').innerHTML = COURSES.map(c => { const v = bestAny(c.id), k = medalOf(c.id, v); return `<button class="card ${c.id === d.id ? 'on' : ''}" data-c="${c.id}"><b>${c.name}</b><span>${k ? `<i class="medal m${k}"></i>` : ''}${show1(c.id, v)}</span></button>`; }).join('');
  $('#info h2').textContent = d.name; $('#info p').textContent = d.desc; $('#info dl').innerHTML = `<dt>내 기록</dt><dd>${show1(d.id, b)}</dd><dt>금메달</dt><dd>${show1(d.id, m[0])}</dd>`;
  $('#wx').innerHTML = ['clear', d.bad, 'night'].map(w => `<button class="${w === wx ? 'on' : ''}" aria-pressed="${w === wx}" data-w="${w}">${WEATHER[w].name}</button>`).join('');
}
$('#cards').onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c; if (!c || loading || c === S.course) return; au.start(); au.play.click(); S.course = c; if (wx !== 'clear' && wx !== 'night') wx = 'clear'; save(); menuUI(); fade(() => { load(); begin(true); }); };
$('#wx').onclick = e => { const w = e.target.closest('[data-w]')?.dataset.w; if (!w || loading || w === wx) return; au.start(); au.play.click(); wx = w; menuUI(); fade(() => { load(); begin(true); }); };
$('#bGo').onclick = startRun;
$('#bHelp').onclick = () => help(); $('#bSet').onclick = () => settings(() => modal(null));

// ---- 창 ----
function modal(html, on = {}) { $('#modal').hidden = !html; if (!html) return; $('#box').innerHTML = html; for (const b of $$('#box [data-a]')) b.onclick = () => { au.start(); au.play.click(); on[b.dataset.a]?.(); }; $('#box .pri')?.focus({ preventScroll: true }); }
function help(back = () => modal(null)) {
  const k = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, K = s => s.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ');
  modal(`<h2>조작법</h2><table>${touch ? k('방향', '왼쪽 버튼') + k('점프', '길게 눌렀다 떼면 더 높이') + k('드리프트', '돌면서 누르기 (공중에서는 노핸드)') + k('플립', '공중에서 앞으로 / 뒤로') : k('페달 / 브레이크', K('W S') + ' ' + K('↑ ↓')) + k('방향', K('A D') + ' ' + K('← →')) + k('점프 (길게 누르면 높이)', K('Space')) + k('부스터', K('Shift')) + k('드리프트 (돌면서)', K('J') + ' ' + K('Z')) + k('공중 플립 / 회전', K('↑ ↓') + ' / ' + K('← →')) + k('노핸드 / 슈퍼맨 / 테일윕', K('J K L') + ' ' + K('Z X C')) + k('다시 시작 / 멈춤', K('R') + ' ' + K('Esc'))}</table><p>묘기 키는 땅을 떠난 뒤에 새로 눌러야 해. 착지할 때 바퀴가 아래로 오면 성공, 그러면 부스터가 차.</p><div class="row"><button class="pri" data-a="x">알겠어</button></div>`, { x: back });
}
function settings(back) {
  modal(`<h2>설정</h2><table><tr><td>그래픽</td><td>${{ auto: '자동', high: '높음', low: '낮음' }[S.gfx]}</td></tr></table><div class="row"><button data-a="s">효과음 ${S.snd ? '켜짐' : '꺼짐'}</button><button data-a="m">음악 ${S.mus ? '켜짐' : '꺼짐'}</button><button data-a="g">그래픽 바꾸기</button></div><div class="row"><button class="pri" data-a="x">닫기</button></div>`, {
    s() { S.snd = au.vol.sound = !S.snd; au.apply(); save(); settings(back); }, m() { S.mus = au.vol.music = !S.mus; au.apply(); save(); settings(back); },
    g() { S.gfx = { auto: 'high', high: 'low', low: 'auto' }[S.gfx]; auto.k = 1; auto.n = auto.t = 0; low = S.gfx === 'low' || (S.gfx === 'auto' && touch); save(); gfx(); settings(back); }, x: back });
}
function pause() { if (mode !== 'play' && mode !== 'count') return; pausedFrom = mode; mode = 'pause'; au.hush(true); pauseUI(); }
function pauseUI() { modal(`<h2>잠깐 멈춤</h2><div class="row"><button class="pri" data-a="go">계속 달리기</button></div><div class="row"><button data-a="re">처음부터</button><button data-a="h">조작법</button><button data-a="s">설정</button><button data-a="m">메뉴로</button></div>`, { go: resume, re() { au.hush(false); startRun(); }, h: () => help(pauseUI), s: () => settings(pauseUI), m() { au.hush(false); toMenu(); } }); }
function resume() { modal(null); mode = pausedFrom; au.hush(false); last = performance.now(); }
$('#bPause').onclick = pause;
function finish() {
  mode = 'result'; const park = course.park, v = park ? sim.score : sim.t, k = key(), old = S.best[k], nb = v > 0 && (old == null || (park ? v > old : v < old)), md = medalOf(course.id, v), prevM = medalOf(course.id, old);
  const pay = sim.coins * 2, bonus = [0, 150, 90, 50][md] * (md && (!prevM || md < prevM) ? 1 : .3), tr = Math.min(300, sim.score / (park ? 120 : 90)), tot = Math.round(pay + bonus + tr); S.coins += tot;
  if (nb) { S.best[k] = v; ghosts.set(k, { t: sim.t, d: rec }); } save();
  const i = COURSES.findIndex(c => c.id === course.id), nx = COURSES[(i + 1) % COURSES.length], m = MEDALS[course.id], next = md === 1 ? '' : `<tr><td>다음 메달까지</td><td>${park ? num(m[md ? md - 2 : 2] - v) + '점' : (v - m[md ? md - 2 : 2]).toFixed(2) + '초'}</td></tr>`;
  modal(`<div class="hd"><h2>${nb ? '새 기록!' : md === 1 ? '금메달!' : '도착!'}</h2><div class="big">${md ? `<i class="medal m${md}"></i>` : ''}${park ? num(v) + '점' : fmt(v)}</div></div><table>${old != null ? `<tr><td>이전 최고</td><td>${show1(course.id, old)}</td></tr>` : ''}${next}<tr><td>최고 속도</td><td>${Math.round(sim.maxV * 3.6)} km/h</td></tr><tr><td>가장 큰 콤보</td><td>${num(sim.bestCombo)}점</td></tr><tr><td>넘어진 횟수</td><td>${sim.crashes}번</td></tr><tr><td>번 코인</td><td>+${num(tot)}</td></tr></table><div class="row end"><button class="pri" data-a="re">한 번 더</button></div><div class="row end"><button data-a="nx">${nx.name}</button><button data-a="g">차고</button><button data-a="m">메뉴</button></div>`, {
    re: startRun, nx() { S.course = nx.id; wx = 'clear'; save(); toMenu(true); }, m: () => toMenu(), g() { modal(null); garage(); } });
  if (nb || md) au.play.win();
}

// ---- 차고 ----
let gs, gBike, gSel, gTurn = .6;
function garage() {
  if (!gs) {
    gs = new THREE.Scene(); gs.background = new THREE.Color('#2b4a44'); gs.fog = new THREE.Fog('#2b4a44', 7, 17); gs.add(new THREE.HemisphereLight('#dff3ea', '#3b3a2e', 1.5));
    const l = new THREE.DirectionalLight('#ffe2b0', 3.4); l.position.set(3, 5, 3); l.castShadow = true; l.shadow.mapSize.setScalar(2048); l.shadow.camera.left = l.shadow.camera.bottom = -3; l.shadow.camera.right = l.shadow.camera.top = 3; l.shadow.bias = -.0005; l.shadow.normalBias = .02; gs.add(l); const r = new THREE.DirectionalLight('#7fd0ff', 1.6); r.position.set(-4, 3, -4); gs.add(r);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshStandardMaterial({ color: '#3a6159', roughness: .9 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.14; fl.receiveShadow = true; const st = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, .14, 40), new THREE.MeshStandardMaterial({ color: '#22403a', roughness: .5 })); st.position.y = -.07; st.receiveShadow = true; const rim = new THREE.Mesh(new THREE.TorusGeometry(1.46, .018, 6, 60), new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ffb400', emissiveIntensity: .7 })); rim.rotation.x = Math.PI / 2; gs.add(fl, st, rim);
  }
  fade(() => { mode = 'garage'; gSel = S.bike; show('garage'); if (gBike) gs.remove(gBike.root); gBike = new Bike(look()); gs.add(gBike.root); garageUI(); au.music('menu'); });
}
$('#bGarage').onclick = () => { au.start(); au.play.click(); garage(); }; $('#bBack').onclick = () => { au.play.click(); toMenu(); bike.build(look()); };
const upCost = l => 60 * (l + 1);
function garageUI() {
  wallet(); const b = BIKES.find(x => x.id === gSel), own = S.bikes.includes(gSel), u = S.up[gSel] || {}; gBike.build({ bike: gSel, color: S.color, helmet: S.helmet });
  $('#gl').innerHTML = BIKES.map(x => `<button class="bk ${x.id === gSel ? 'on' : ''}" data-b="${x.id}">${x.name}<small>${x.id === S.bike ? '타는 중' : S.bikes.includes(x.id) ? '있음' : num(x.price)}</small></button>`).join('');
  $('#gr h2').textContent = b.name; $('#gr p').textContent = b.desc;
  $('#stats').innerHTML = Object.entries(SN).map(([k, n]) => { const l = u[k] || 0; return `<div class="st"><span>${n.replace('최고 ', '')}</span><div>${Array.from({ length: 14 }, (_, i) => `<i class="${i < b.s[k] ? 'a' : i < b.s[k] + l ? 'b' : ''}"></i>`).join('')}</div>${own ? `<button data-u="${k}" ${l >= 5 || S.coins < upCost(l) ? 'disabled' : ''}>${l >= 5 ? '최대' : '+1 · ' + upCost(l)}</button>` : ''}</div>`; }).join('');
  const bb = $('#bBuy'); bb.textContent = own ? (gSel === S.bike ? '타는 중' : '이걸로 타기') : S.coins >= b.price ? `${num(b.price)} 코인에 사기` : `${num(b.price - S.coins)} 코인 부족`; bb.disabled = own ? gSel === S.bike : S.coins < b.price;
  $('#cols').innerHTML = COLORS.map(([n, c]) => `<button style="background:${c}" class="${c === S.color ? 'on' : ''}" aria-label="${n}" title="${n}" data-c="${c}"></button>`).join('');
  $('#hels').innerHTML = HELMETS.map(([id, n, p]) => { const o = S.helmets.includes(id); return `<button class="${id === S.helmet ? 'on' : ''}" data-h="${id}">${n}${o ? '' : ' · ' + p}</button>`; }).join('');
}
$('#garage').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset;
  if (d.b) { gSel = d.b; au.play.click(); } else if (d.c) { S.color = d.c; au.play.click(); }
  else if (d.h) { const [id, , p] = HELMETS.find(h => h[0] === d.h); if (!S.helmets.includes(id)) { if (S.coins < p) { t.textContent = `${num(p - S.coins)} 코인 부족`; return; } S.coins -= p; S.helmets.push(id); au.play.buy(); } else au.play.click(); S.helmet = id; }
  else if (d.u) { const u = S.up[gSel] ||= {}, l = u[d.u] || 0, c = upCost(l); if (l >= 5 || S.coins < c) return; S.coins -= c; u[d.u] = l + 1; au.play.buy(); }
  else if (t.id === 'bBuy') { const b = BIKES.find(x => x.id === gSel); if (!S.bikes.includes(gSel)) { if (S.coins < b.price) return; S.coins -= b.price; S.bikes.push(gSel); au.play.buy(); } else au.play.click(); S.bike = gSel; } else return;
  save(); garageUI();
});

// ---- 입력 ----
const held = new Set(), MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hop', ShiftLeft: 'boost', ShiftRight: 'boost', KeyJ: 't1', KeyZ: 't1', KeyK: 't2', KeyX: 't2', KeyL: 't3', KeyC: 't3' }, down = new Set();
addEventListener('keydown', e => {
  if (!$('#modal').hidden) { if (e.code === 'Escape' && mode === 'pause') resume(); return; }
  if (mode === 'play' || mode === 'count') { if (MAP[e.code]) { e.preventDefault(); held.add(e.code); } if (!e.repeat) { if (e.code === 'Escape') pause(); if (e.code === 'KeyR') startRun(); } }
  else if (mode === 'menu' && e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') startRun();
});
addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => { held.clear(); down.clear(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
$$('#touch button').forEach(b => { const k = b.dataset.k, off = () => { down.delete(k); b.classList.remove('dn'); }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); down.add(k); b.classList.add('dn'); }; b.onpointerup = b.onpointercancel = off; }); document.addEventListener('contextmenu', e => e.preventDefault());
function input() { if (window.G?.auto) return bot.input(); const a = new Set(down); for (const c of held) a.add(MAP[c]); const i = noInput(); i.steer = (a.has('right') ? 1 : 0) - (a.has('left') ? 1 : 0); i.up = a.has('up'); i.down = a.has('down'); i.gas = touch ? !i.down : i.up; i.brake = i.down; for (const k of ['hop', 'boost', 't1', 't2', 't3']) i[k] = a.has(k); return i; }

// ---- 알림 ----
function pop(t, c = '') { const d = document.createElement('div'); d.textContent = t; if (c) d.style.color = c; const p = $('#pop'); while (p.children.length > 1) p.firstChild.remove(); p.append(d); setTimeout(() => d.remove(), 1250); }
function hint(id, t) { if (demo || S.hints[id] || hintT > 0) return; S.hints[id] = 1; save(); $('#hint').textContent = t; $('#hint').className = 'on'; hintT = 4.5; }
function combo(C) { const e = $('#combo'); e.className = C ? 'on' : ''; if (!C) return; e.children[0].textContent = num(C.pts) + (C.mul > 1 ? ' × ' + C.mul : ''); e.children[1].textContent = C.names.slice(-4).join(' + '); }
const DUST = { forest: '#b98a5c', snow: '#ffffff', desert: '#e0ad72', park: '#d8d2cc' };
function events() {
  for (const e of sim.ev) {
    const s = sim, d = !demo, dust = DUST[course.id], f = [Math.sin(s.dir) * s.v, Math.cos(s.dir) * s.v];
    if (e.type === 'coin') { parts.emit(e.o.x, e.o.y, e.o.z, 7, { color: '#ffd84a', bright: 2.5, size: .13, spread: 2.5, up: 3, life: .45 }); if (d) au.play.coin(); }
    if (e.type === 'land') { parts.emit(s.x, s.y + .35, s.z, Math.min(26, 4 + e.imp * 1.6), { color: dust, size: .45, grow: 1, spread: 2.4, up: 1.6, life: .7, vx: f[0] * .3, vz: f[1] * .3, alpha: .5 }); cm.shake = Math.max(cm.shake, clamp(e.imp / 16) * .5); if (d) au.play.land(e.imp); }
    if (e.type === 'crash') { parts.emit(s.x, s.y + .5, s.z, 34, { color: dust, size: .6, grow: 1, spread: 4, up: 4, life: 1, alpha: .6 }); cm.shake = 1; if (d) { au.play.crash(); pop(e.why === 'land' ? '착지 실패' : '꽈당!', '#ff9a86'); combo(null); } }
    if (!d) continue;
    if (e.type === 'hop') au.play.hop(); if (e.type === 'bump') { au.play.bump(); cm.shake = Math.max(cm.shake, .3); }
    if (e.type === 'turbo' || e.type === 'pad') { au.play.turbo(); if (e.type === 'turbo') pop('드리프트 터보!', '#ffb454'); }
    if (e.type === 'combo') { combo(s.combo); const real = e.names.filter(n => !n.startsWith('체공')); if (real.length) { if (!e.perfect) pop(real.at(-1), '#ffd21f'); else pop(real.at(-1) + ' 퍼펙트!', '#7dff9b'); au.play.trick(s.combo.mul); } }
    if (e.type === 'bank') { combo(null); if (course.park && e.s > 1500) { pop('+' + num(e.s)); au.play.bank(); } }
    if (e.type === 'gate') { au.play.gate(); const g = gDelta(); pop(g == null ? fmt(s.t) : (g <= 0 ? '−' : '+') + Math.abs(g).toFixed(2) + '초', g == null ? '' : g <= 0 ? '#7dff9b' : '#ff9a86'); }
    if (e.type === 'lost') pop('길을 벗어났어');
    if (e.type === 'launch' && e.vy > 7) hint('flip', touch ? '공중에서 "뒤로"를 누르면 백플립' : '공중에서 키를 뗐다가 ↓ 를 누르면 백플립');
    if (e.type === 'finish') { endT = 1.7; au.play.gate(); parts.emit(s.x, s.y + 4, s.z + 4, 150, { color: ['#ffd21f', '#ef3f2c', '#2aa7e0', '#ffffff', '#2fa84f'], area: 9, spread: 3, up: 4, size: .22, life: 2.4, g: 3, alpha: 1 }); }
  }
  sim.ev.length = 0;
}

// ---- 고스트: 내 최고 기록 ----
function gState(t) { const d = ghost.d, i = Math.min(Math.floor(t * 12), d.length / 6 - 2); if (i < 0) return null; const k = Math.min(1, t * 12 - i), a = i * 6, v = j => lerp(d[a + j], d[a + 6 + j], k) / 100, w = j => d[a + j] / 100 + wrap((d[a + 6 + j] - d[a + j]) / 100) * k; return { x: v(0), y: v(1), z: v(2), yaw: w(3), pitch: w(4), roll: w(5), v: 18, mode: 'ground', pedal: true, st: 0 }; }
function gDelta() { if (!ghost || course.park) return null; const d = ghost.d; let lo = 0, hi = d.length / 6 - 1; const z = sim.z * 100; if (z > d[hi * 6 + 2]) return null; while (lo < hi) { const m = (lo + hi) >> 1; d[m * 6 + 2] < z ? lo = m + 1 : hi = m; } const a = d[Math.max(0, lo - 1) * 6 + 2], b = d[lo * 6 + 2]; return sim.t - (lo - (b > a ? (b - z) / (b - a) : 0)) / 12; }

// ---- 매 프레임 ----
function tick(dt) {
  const play = mode === 'play' || (mode === 'menu' && demo) || mode === 'result';
  if (mode === 'count') { const a = Math.ceil(countT - .3); countT -= dt; const b = Math.ceil(countT - .3); if (a !== b && b > 0 && b < 4 || a === 4) { $('#count').innerHTML = `<span>${b}</span>`; au.play.count(); } if (b <= 0) { $('#count').innerHTML = '<span>출발!</span>'; $('#count').style.fontSize = '18vw'; setTimeout(() => { $('#count').innerHTML = ''; $('#count').style.fontSize = ''; }, 900); au.play.count(true); mode = 'play'; hint('go', touch ? '페달은 저절로 밟아. 점프 버튼으로 통나무를 넘어!' : 'W 로 달리고 Space 를 눌렀다 떼면 점프!'); } }
  let inp = noInput();
  if (play) {
    acc = Math.min(acc + dt, .1);
    while (acc >= DT) { acc -= DT; prev.x = sim.x; prev.y = sim.y; prev.z = sim.z; inp = demo ? bot.input() : input(); sim.step(inp); if (!demo && !sim.done && sim.t >= recT) { recT += 1 / 12; rec.push(...[sim.x, sim.y, sim.z, sim.heading, sim.pitch + sim.flip, sim.roll].map(v => Math.round(v * 100))); } }
    events();
    if (demo && (sim.done || sim.t > 75)) begin(true);
    if (!demo && mode === 'play' && sim.done) { endT -= dt; if (endT <= 0) finish(); }
  }
  const s = sim, k = acc / DT, far = prev.x === undefined || Math.hypot(s.x - prev.x, s.z - prev.z) > 2, px = far ? s.x : lerp(prev.x, s.x, k), py = far ? s.y : lerp(prev.y, s.y, k), pz = far ? s.z : lerp(prev.z, s.z, k);
  const ped = inp.gas && s.mode === 'ground' && !s.done;
  bike.pose({ x: px, y: py, z: pz, yaw: s.yaw, spin: s.spin, revert: s.revert, pitch: s.pitch, flip: s.flip, roll: s.roll, v: s.mode === 'crash' ? 0 : s.v, st: s.st, slip: s.mode === 'ground' ? s.slip : 0, mode: s.mode, pedal: ped, pose: s.pose, whip: s.whipOn ? s.whip : 0, comp: s.comp, hopC: s.charge, boosting: s.boosting, crashV: s.crashV }, play ? dt : 0, 0);
  bike.root.visible = !(s.safe > 0 && s.safe < 1.5 && Math.floor(s.safe * 12) % 2 && !demo);
  // 입자
  if (play && s.mode === 'ground' && s.v > 6) { const sl = Math.abs(s.slip || 0), n = s.drift > 0 ? 2 : s.off || sl > .2 ? 1 : Math.random() < .25 ? 1 : 0; if (n && dt) parts.emit(px - Math.sin(s.yaw) * .55, py + .32, pz - Math.cos(s.yaw) * .55, n, { color: s.drift > .55 ? ['#ffb454', DUST[course.id]] : DUST[course.id], size: s.drift > 0 ? .5 : .32, grow: 1.1, spread: .8, up: 1.3, life: .6, alpha: .45, g: 1 }); }
  if (play && s.mode === 'rail') parts.emit(px, py, pz, 4, { color: course.park ? ['#ffd37a', '#fff2c0'] : '#d9a566', bright: course.park ? 4 : 1, size: .09, spread: 2.5, up: 2.5, life: .35, g: 9, alpha: 1 });
  if (play) trail.update(px - Math.sin(s.yaw) * .5, py + .36 + (s.mode === 'air' ? .2 : 0), pz - Math.cos(s.yaw) * .5, s.yaw, s.boosting);
  parts.update(play ? dt : 0);
  if (ghost && (mode === 'play' || mode === 'count')) { const g = gState(Math.max(0, s.t)); const on = g && s.t < ghost.t; ghostBike.root.visible = !!on && Math.hypot(g.x - px, g.z - pz) > 1.2; if (on) { ghostBike.pose(g, dt, 0); $('#bar u').style.left = clamp(g.z / course.len) * 100 + '%'; } } else ghostBike.root.visible = false;
  camera(dt, px, py, pz, play); world.update(mode === 'pause' ? 0 : dt, { x: px, y: py, z: pz }, cam, s.dir, s.taken); hud(dt);
  au.ride(mode === 'play' ? s.v : 0, mode === 'play' ? s.mode : 'air', s.slip || 0, s.off, ped);
}
function camera(dt, x, y, z, play) {
  const s = sim, t = world.time, vert = s.mode === 'air' && s.air?.vert, sn = cm.snap; cm.snap = false; const e = r => sn ? 1 : 1 - Math.exp(-dt * r);
  const spd = clamp(s.v / 32), b = s.boosting ? 1 : 0, side = mode === 'menu' ? Math.sin(t * .23) * .75 + .35 : 0;
  if (!vert && s.mode !== 'crash') cm.yaw += wrap(s.dir - cm.yaw) * e(course.park ? 3.4 : 5.5);
  const narrow = clamp(1.25 / cam.aspect, 1, 1.5), dist = (5 + spd * 1 + (s.mode === 'air' ? 1.1 : 0)) * narrow * (mode === 'menu' ? .95 : 1), h = 2.15 + (s.mode === 'air' ? .5 : 0) + (vert ? 3.6 : 0), a = cm.yaw + side;
  const tx = x - Math.sin(a) * dist, tz = z - Math.cos(a) * dist, ty = y + h;
  const r = 17; cm.p.x += (tx - cm.p.x) * e(r + 14); cm.p.z += (tz - cm.p.z) * e(r + 14); cm.p.y += (ty - cm.p.y) * e(s.mode === 'air' ? 7 : 11); cm.p.y = Math.max(cm.p.y, course.height(cm.p.x, cm.p.z) + .9, course.terrain(lerp(cm.p.x, x, .5), lerp(cm.p.z, z, .5)) + .8);
  const ah = mode === 'menu' ? 1.5 : 4; cm.look.set(x + Math.sin(a) * ah, lerp(cm.look.y, y + 1.15, e(14)), z + Math.cos(a) * ah); if (course.park && s.mode === 'air') cm.look.set(x, lerp(cm.look.y, y + (vert ? -.6 : .8), e(14)), z);
  cm.shake *= Math.exp(-dt * 5); const q = cm.shake * .22 + (play ? spd ** 3 * .012 + b * .012 : 0); cam.position.copy(cm.p).add(new THREE.Vector3(Math.sin(t * 61) * q, Math.sin(t * 73 + 1) * q, 0)); cam.lookAt(cm.look);
  cm.roll += ((s.mode === 'ground' ? s.roll * .13 : 0) - cm.roll) * e(6); cam.rotateZ(-cm.roll); cm.fov += (56 + spd * 20 + b * 9 - cm.fov) * e(5); if (Math.abs(cam.fov - cm.fov) > .02) { cam.fov = cm.fov; cam.updateProjectionMatrix(); }
  cm.blur = play && mode !== 'menu' ? clamp((s.v - 20) / 16) * .045 + b * .04 : 0;
}
const el = { t: $('#clock b'), d: $('#clock i'), me: $('#bar s'), sp: $('#speed b'), bo: $('#boost i'), bw: $('#boost'), mo: $('#money'), sc: $('#score'), ci: $('#combo i') };
function hud(dt) {
  if ($('#hud').hidden) return; const s = sim; el.t.textContent = course.park ? Math.max(0, course.time - s.t).toFixed(1) : fmt(s.t); el.sp.textContent = Math.round(Math.abs(s.mode === 'crash' ? 0 : s.v) * 3.6); el.bo.style.width = s.boost + '%'; el.bw.className = s.boosting ? 'hot' : ''; el.mo.textContent = s.coins; if (course.park) el.sc.textContent = num(s.score) + '점'; else el.me.style.left = clamp(s.z / course.len) * 100 + '%';
  const g = s.t > 2 ? gDelta() : null; el.d.textContent = g == null ? '' : (g <= 0 ? '−' : '+') + Math.abs(g).toFixed(2); el.d.className = g <= 0 ? 'ahead' : 'late';
  if (s.combo) el.ci.style.transform = `scaleX(${clamp(s.mode === 'ground' ? s.combo.t / (course.park ? 2.6 : 1.2) : 1)})`;
  if (mode !== 'play') return; if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('#hint').className = ''; }
  if (s.t > 8 && s.boost > 45) hint('boost', touch ? '부스터 버튼을 꾹 누르면 확 빨라져' : 'Shift 를 꾹 누르면 부스터');
  if (s.t > 18) hint('drift', touch ? '돌면서 드리프트를 누르면 터보가 모여' : '돌면서 J 를 누르면 드리프트, 떼면 터보'); if (course.park && s.t > 4) hint('park', '벽을 타고 올라가면 높이 떠. 착지하고 바로 이어 가면 콤보!');
}
function draw() {
  if (mode === 'garage') { const k = cam.aspect < .9; cam.position.set(0, k ? 1.7 : 1.35, k ? 5.6 : 3.9); cam.lookAt(0, k ? .35 : .72, 0); if (cam.fov !== 40) { cam.fov = 40; cam.updateProjectionMatrix(); } post ? post.render(gs, cam, 0) : R.render(gs, cam); }
  else post ? post.render(world.scene, cam, cm.blur || 0) : R.render(world.scene, cam);
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = clamp(raw, 0, .05); last = now; if (loading && mode !== 'garage') return;
  if (mode === 'garage') { gTurn += dt * .5; gBike.pose({ x: 0, y: 0, z: 0, yaw: gTurn, pitch: 0, roll: 0, v: 3, mode: 'ground', pedal: true, st: 0 }, dt, 0); } else if (mode === 'pause') return; else tick(dt);
  draw();
  // 느린 컴퓨터면 해상도를 낮추고, 그래도 느리면 효과를 끈다
  if (S.gfx === 'auto' && raw < .25 && !Q.has('debug') && mode === 'play') { auto.n++; auto.t += raw; if (auto.n >= 100) { const a = auto.t / auto.n; auto.n = auto.t = 0; if (a > .0195) { if (auto.k > .7) { auto.k -= .15; resize(); } else if (!low) { low = true; gfx(); } } } }
}
addEventListener('resize', resize);
au.vol.sound = S.snd; au.vol.music = S.mus;
function boot() { gfx(); load(); begin(true); menuUI(); tick(0); draw(); au.music('menu'); $('#fade').style.opacity = 0; last = performance.now(); if (!Q.has('debug')) requestAnimationFrame(frame); }
Promise.race([document.fonts?.load('40px "Black Han Sans"', '내리꽂아출발도착파크한바퀴더날올라BMX!') ?? 0, new Promise(r => setTimeout(r, 2500))]).then(boot, boot);
if (Q.has('debug')) window.G = { THREE, R, get sim() { return sim; }, get S() { return S; }, get mode() { return mode; }, set mode(m) { mode = m; }, get world() { return world; }, get course() { return course; }, get bike() { return bike; }, cam, cm, draw, tick, load, begin, show, finish, garageUI, frame1(dt) { last = performance.now(); if (mode === 'garage') { gTurn += dt * .5; gBike.pose({ x: 0, y: 0, z: 0, yaw: gTurn, pitch: 0, roll: 0, v: 3, mode: 'ground', pedal: true, st: 0 }, dt, 0); } else tick(dt); draw(); }, set(c, w) { S.course = c; wx = w; }, get bot() { return bot; }, useBot() { demo = true; }, startRun, held };
