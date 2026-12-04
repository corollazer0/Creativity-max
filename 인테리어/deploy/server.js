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
const send = (res, code, body, type, cache) => { const b = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': cache || 'no-store' }); res.end(b); };

// 샘플창고(sample.bjchango.com) 자재 목록·사진 중계: 브라우저는 이 서버만 부른다. 목록은 6시간 보관한다.
const BJ = 'https://api.bjchango.com/product/sample-chango/material', UA = 'Mozilla/5.0 (compatible; interior-pm)';
const IMG_HOST = /^(img|image|product-img|nbjc-storage)\.bjchango\.com$/, MAT_TYPES = ['1', '2', '4', '5'];
const MAT_KEYS = ['id', 'type', 'brand', 'mainCategory', 'subCategory', 'model', 'name', 'sampleDisplayName', 'color', 'texture', 'hasPearl', 'maruWidth', 'unit', 'thumbnail', 'subImage1', 'subImage2', 'subImage3', 'mainVideoThumbnail', 'mfrImage1'];
const matCache = new Map();
async function bjList(type) {
  const hit = matCache.get(type); if (hit && Date.now() - hit.at < 6 * 3600e3) return hit.list;
  const list = [];
  for (let page = 1; page <= 20; page++) {
    const r = await fetch(`${BJ}?type=${type}&pageNo=${page}&pageSize=200`, { headers: { 'User-Agent': UA, Accept: 'application/json', Origin: 'https://sample.bjchango.com' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error('upstream ' + r.status);
    const d = ((await r.json()) || {}).data || {}, rows = d.sampleList || [];
    rows.forEach((x) => { const o = {}; MAT_KEYS.forEach((k) => { if (x[k] != null) o[k] = x[k]; }); list.push(o); });
    if (!rows.length || !d.pagination || d.pagination.isLastPage) break;
  }
  matCache.set(type, { at: Date.now(), list }); return list;
}
async function bjImage(u) {
  let url; try { url = new URL(u); } catch (e) { return null; }
  if (url.protocol !== 'https:' || !IMG_HOST.test(url.hostname)) return null; // 샘플창고 사진 주소만 중계한다
  const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'error', signal: AbortSignal.timeout(30000) });
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !/^image\//.test(type)) return { code: 502 };
  const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 25 * 1024 * 1024) return { code: 413 };
  return { code: 200, buf, type };
}
const RENDER = process.env.RENDER_URL || 'http://127.0.0.1:8788', renders = new Map(); // 렌더 작업 id → 결과 사진 id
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
    if (p === '/mat/list' && req.method === 'GET') {
      const t = url.searchParams.get('type'); if (!MAT_TYPES.includes(t)) return send(res, 400, { error: 'bad type' });
      try { return send(res, 200, { list: await bjList(t) }, null, 'private, max-age=3600'); } catch (e) { return send(res, 502, { error: '샘플창고에 연결할 수 없습니다' }); }
    }
    if (p === '/mat/img' && req.method === 'GET') {
      let r; try { r = await bjImage(url.searchParams.get('u') || ''); } catch (e) { return send(res, 502, { error: 'upstream' }); }
      if (!r) return send(res, 400, { error: 'bad url' });
      return r.code === 200 ? send(res, 200, r.buf, r.type, 'private, max-age=604800') : send(res, r.code, { error: 'upstream' });
    }
    // 실사 렌더: 장면을 렌더 작업자(127.0.0.1:8788, Docker 안 Blender)에 넘기고, 끝나면 결과를 사진으로 보관한다
    if (p === '/render' && req.method === 'POST') {
      const hdr = String(req.headers['x-render'] || ''); if (!hdr || hdr.length > 20000) return send(res, 400, { error: 'bad params' });
      const body = await read(req, 80 * 1024 * 1024); let r;
      try { r = await fetch(RENDER + '/job', { method: 'POST', headers: { 'X-Render': hdr, 'Content-Type': 'application/octet-stream' }, body, signal: AbortSignal.timeout(60000) }); } catch (e) { return send(res, 503, { error: '렌더 작업자가 꺼져 있습니다' }); }
      return send(res, r.status, Buffer.from(await r.arrayBuffer()));
    }
    const rj = p.match(/^\/render\/([a-f0-9]{16})$/);
    if (rj && req.method === 'GET') {
      if (renders.has(rj[1])) return send(res, 200, { state: 'done', photo: renders.get(rj[1]) });
      let r; try { r = await fetch(`${RENDER}/job/${rj[1]}`, { signal: AbortSignal.timeout(10000) }); } catch (e) { return send(res, 503, { error: '렌더 작업자가 꺼져 있습니다' }); }
      const j = await r.json(); if (j.state !== 'done') return send(res, r.status, j);
      const img = await fetch(`${RENDER}/job/${rj[1]}/image`, { signal: AbortSignal.timeout(30000) }); if (!img.ok) return send(res, 502, { error: 'no image' });
      const pid = 'r' + crypto.randomBytes(8).toString('hex'); fs.writeFileSync(path.join(PHOTOS, pid), Buffer.from(await img.arrayBuffer())); renders.set(rj[1], pid);
      return send(res, 200, { state: 'done', photo: pid, secs: j.secs });
    }
    const m = p.match(/^\/photo\/([a-z0-9]{6,40})$/);
    if (m && req.method === 'PUT') { fs.writeFileSync(path.join(PHOTOS, m[1]), await read(req, 4 * 1024 * 1024)); return send(res, 200, { ok: true }); }
    if (m && req.method === 'GET') { const f = path.join(PHOTOS, m[1]); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f), 'image/jpeg') : send(res, 404, { error: 'no photo' }); }
    if (m && req.method === 'DELETE') { fs.rmSync(path.join(PHOTOS, m[1]), { force: true }); return send(res, 200, { ok: true }); }
    send(res, 404, { error: 'not found' });
  } catch (e) { send(res, e.message === 'too large' ? 413 : 400, { error: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`interior-pm sync server on 127.0.0.1:${PORT}, data: ${DIR}`));
