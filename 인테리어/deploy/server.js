#!/usr/bin/env node
/* 우리집 인테리어 PM — 공유용 동기화 서버 (의존성 없음, Node 18+)
   여러 사람이 같은 기록을 보도록 상태(JSON 1개)와 사진을 파일로 저장한다.
   환경변수: PORT(8787), PASSCODE(000000, 숫자 6자리), DATA_DIR(./data)
   nginx 뒤에서 127.0.0.1 로만 열어 쓴다. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = +process.env.PORT || 8787, PASS = process.env.PASSCODE || '000000';
const DIR = process.env.DATA_DIR || path.join(__dirname, 'data'), PHOTOS = path.join(DIR, 'photos'), BACKUP = path.join(DIR, 'backup');
const FILE = path.join(DIR, 'state.json');
[DIR, PHOTOS, BACKUP].forEach((d) => fs.mkdirSync(d, { recursive: true }));

let doc = { rev: 0, state: null };
try { doc = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { /* 첫 실행 */ }
function persist() {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(doc)); fs.renameSync(tmp, FILE); // 쓰다 죽어도 파일이 깨지지 않게
  fs.copyFileSync(FILE, path.join(BACKUP, `state-${new Date().toISOString().slice(0, 10)}.json`)); // 날짜별 마지막 상태 보관
}

// 비밀번호가 6자리뿐이므로 무작위 대입을 막는다: IP당 10회 틀리면 10분 잠금
const fails = new Map();
const ipOf = (req) => req.headers['x-real-ip'] || req.socket.remoteAddress || '?';
function gate(req) {
  const ip = ipOf(req), f = fails.get(ip), now = Date.now();
  if (f && f.until > now) return 429;
  const got = Buffer.from(String(req.headers['x-pass'] || '')), want = Buffer.from(PASS);
  if (got.length === want.length && crypto.timingSafeEqual(got, want)) { fails.delete(ip); return 0; }
  const n = ((f && now - f.at < 600000 && f.n) || 0) + 1;
  fails.set(ip, { n, at: now, until: n >= 10 ? now + 600000 : 0 });
  return 401;
}
const send = (res, code, body, type) => { const b = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': 'no-store' }); res.end(b); };
const read = (req, max) => new Promise((ok, no) => { const chunks = []; let n = 0;
  req.on('data', (c) => { n += c.length; if (n > max) { no(new Error('too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => ok(Buffer.concat(chunks))); req.on('error', no); });

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x'), p = url.pathname.replace(/^.*\/api\//, '/');
    const g = gate(req);
    if (g) return send(res, g, { error: g === 429 ? 'locked' : 'bad passcode' });
    if (p === '/state' && req.method === 'GET') return send(res, 200, url.searchParams.has('rev') && +url.searchParams.get('rev') === doc.rev ? { rev: doc.rev } : doc);
    if (p === '/state' && req.method === 'PUT') {
      const j = JSON.parse((await read(req, 2 * 1024 * 1024)).toString('utf8'));
      if (!j || typeof j.state !== 'object' || !j.state || !j.state.decisions) return send(res, 400, { error: 'bad state' });
      if (j.baseRev !== doc.rev) return send(res, 409, doc); // 그사이 다른 사람이 저장함 → 클라이언트가 합쳐서 다시 보낸다
      doc = { rev: doc.rev + 1, state: j.state }; persist();
      return send(res, 200, { rev: doc.rev });
    }
    const m = p.match(/^\/photo\/([a-z0-9]{6,40})$/);
    if (m && req.method === 'PUT') { fs.writeFileSync(path.join(PHOTOS, m[1]), await read(req, 4 * 1024 * 1024)); return send(res, 200, { ok: true }); }
    if (m && req.method === 'GET') { const f = path.join(PHOTOS, m[1]); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f), 'image/jpeg') : send(res, 404, { error: 'no photo' }); }
    if (m && req.method === 'DELETE') { fs.rmSync(path.join(PHOTOS, m[1]), { force: true }); return send(res, 200, { ok: true }); }
    send(res, 404, { error: 'not found' });
  } catch (e) { send(res, e.message === 'too large' ? 413 : 400, { error: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`interior-pm sync server on 127.0.0.1:${PORT}, data: ${DIR}`));
