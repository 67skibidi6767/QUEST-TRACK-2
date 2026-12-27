// 서버 기록(길드·친구·랭킹·우편·경매·이름·관리자)을 무료 외부 저장소(Upstash Redis)에도 저장
// Render 무료 서버는 쉬었다 켜지면 파일이 지워지므로, 켤 때 받아오고 바뀔 때마다 올려 둠
// 주소와 토큰은 서버 설정(환경 변수)에만 넣음: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const FILES = ['guilds.json', 'ranks.json', 'friends.json', 'names.json', 'admins.json', 'mail.json', 'auction.json'];
const URL_ = (process.env.UPSTASH_REDIS_REST_URL || '').trim(), TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
// 길드 파일만 이름을 바꿀 수 있어서(GUILD_FILE) 실제 파일 이름을 따로 구함
const local = f => f === 'guilds.json' && process.env.GUILD_FILE ? path.basename(process.env.GUILD_FILE) : f;
const enabled = () => !!(URL_ && TOKEN);

async function redis(cmd) {
  const res = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(10000) });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || 'HTTP ' + res.status);
  return data.result;
}

async function download(dir) {
  for (const f of FILES) {
    const v = await redis(['GET', 'yurang:' + f]);
    if (typeof v === 'string') fs.writeFileSync(path.join(dir, local(f)), v);
  }
}

// 서버가 파일을 읽기 전에 받아 와야 해서, 따로 띄워서 끝날 때까지 기다림
function restore(dir) {
  if (!enabled()) { console.log('외부 저장소 설정이 없어요. 서버를 다시 켜면 기록이 지워질 수 있어요.'); return false; }
  try { execFileSync(process.execPath, [__filename, 'restore', dir], { stdio: 'inherit', timeout: 60000 }); console.log('저장해 둔 기록을 불러왔어요.'); return true; }
  catch { console.log('기록을 불러오지 못했어요. 저장해 둔 기록을 덮어쓰지 않도록 이번에는 올리지 않아요.'); return false; }
}

function watch(dir) {
  const last = new Map();
  const read = f => { try { const v = fs.readFileSync(path.join(dir, local(f)), 'utf8'); JSON.parse(v); return v; } catch { return null; } };   // 쓰는 중인 파일은 다음에
  for (const f of FILES) last.set(f, read(f));
  let busy = false;
  async function upload() {
    if (busy) return;
    busy = true;
    for (const f of FILES) {
      const v = read(f);
      if (v === null || v === last.get(f)) continue;
      try { await redis(['SET', 'yurang:' + f, v]); last.set(f, v); }
      catch (e) { console.log('외부 저장 실패:', f, e.message); }
    }
    busy = false;
  }
  setInterval(upload, 5000);
  // 서버가 꺼지기 직전에 한 번 더 올림
  process.on('SIGTERM', () => { setTimeout(() => upload().finally(() => process.exit(0)), 3500); });
}

module.exports = { restore, watch };
if (require.main === module && process.argv[2] === 'restore') download(process.argv[3]).catch(e => { console.log('불러오기 실패:', e.message); process.exit(1); });
