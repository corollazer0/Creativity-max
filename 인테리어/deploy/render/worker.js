#!/usr/bin/env node
/* 실사 렌더 작업자 — 127.0.0.1:8788에서만 듣는다. 동기화 서버(server.js)가 장면을 넘기면 하나씩 차례로
   Docker 안의 Blender(Cycles)로 렌더한다. 컨테이너는 네트워크 없음·일반 사용자·CPU/메모리 제한, 작업마다 시간 제한.
   환경변수: RENDER_PORT(8788), RENDER_DIR(~/interior-render), RENDER_IMAGE(interior-blender:latest), RENDER_CPUS(3) */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn } = require('child_process');
const PORT = +process.env.RENDER_PORT || 8788, DIR = process.env.RENDER_DIR || path.join(require('os').homedir(), 'interior-render');
const IMAGE = process.env.RENDER_IMAGE || 'interior-blender:latest', CPUS = process.env.RENDER_CPUS || '3', SCRIPT = __dirname, LIMIT_MS = 40 * 60000;
fs.mkdirSync(DIR, { recursive: true });
const jobs = new Map(), queue = []; let busy = null;
const send = (res, code, body, type) => { const b = Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body)); res.writeHead(code, { 'Content-Type': type || 'application/json', 'Content-Length': b.length }); res.end(b); };
const read = (req, max) => new Promise((ok, no) => { const ch = []; let n = 0; req.on('data', (c) => { n += c.length; if (n > max) { no(new Error('too big')); req.destroy(); } else ch.push(c); }); req.on('end', () => ok(Buffer.concat(ch))); req.on('error', no); });
function clean() { const now = Date.now(); for (const [id, j] of jobs) if (j.state !== 'running' && now - j.at > 6 * 3600000) { fs.rmSync(j.dir, { recursive: true, force: true }); jobs.delete(id); } }
function next() {
  if (busy || !queue.length) return; const j = queue.shift(); busy = j; j.state = 'running'; j.started = Date.now();
  const name = 'render-' + j.id, uid = process.getuid(), gid = process.getgid();
  const args = ['run', '--rm', '--name', name, '--network', 'none', '--cpus', CPUS, '--memory', '8g', '--pids-limit', '256', '--security-opt', 'no-new-privileges', '--cap-drop', 'ALL', '--user', `${uid}:${gid}`,
    '-v', `${j.dir}:/job`, '-v', `${SCRIPT}:/opt/render:ro`, IMAGE, 'blender-headless', '-b', '--python', '/opt/render/scene.py', '--', '/job'];
  const p = spawn('nice', ['-n', '15', 'docker', ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); let log = '';
  const t = setTimeout(() => { j.error = '시간 초과'; spawn('docker', ['kill', name]); }, LIMIT_MS);
  const onOut = (d) => { const s = String(d); log = (log + s).slice(-4000); const m = s.match(/Sample (\d+)\/(\d+)/g); if (m) { const [, a, b] = m[m.length - 1].match(/(\d+)\/(\d+)/); j.progress = Math.min(0.99, +a / +b); } };
  p.stdout.on('data', onOut); p.stderr.on('data', onOut);
  p.on('close', (code) => { clearTimeout(t); const out = path.join(j.dir, 'out.jpg');
    if (code === 0 && fs.existsSync(out)) { j.state = 'done'; j.progress = 1; } else { j.state = 'error'; j.error = j.error || `렌더 실패(${code})`; j.log = log.slice(-800); }
    j.at = Date.now(); j.secs = Math.round((Date.now() - j.started) / 1000); busy = null; next(); });
}
http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), m = u.pathname.match(/^\/job\/([a-f0-9]{16})(\/image)?$/);
    if (req.method === 'POST' && u.pathname === '/job') {
      clean(); if (queue.length >= 12) return send(res, 429, { error: '대기 중인 렌더가 많습니다' });
      const params = JSON.parse(Buffer.from(String(req.headers['x-render'] || ''), 'base64url').toString('utf8') || '{}');
      const glb = await read(req, 120 * 1048576); if (glb.length < 20 || glb.toString('latin1', 0, 4) !== 'glTF') return send(res, 400, { error: '장면 파일이 아닙니다' });
      const id = crypto.randomBytes(8).toString('hex'), dir = path.join(DIR, id); fs.mkdirSync(dir);
      fs.writeFileSync(path.join(dir, 'scene.glb'), glb); fs.writeFileSync(path.join(dir, 'params.json'), JSON.stringify(params));
      const px = (+params.w || 1350) * (+params.h || 900), est = 30 + px * (+params.samples || 112) * 5.2e-6 * (3 / Math.max(1, +CPUS));
      const j = { id, dir, state: 'queued', at: Date.now(), progress: 0, est: Math.round(est) }; jobs.set(id, j); queue.push(j); next();
      return send(res, 200, { id });
    }
    if (m && req.method === 'GET') { const j = jobs.get(m[1]); if (!j) return send(res, 404, { error: '없는 작업' });
      if (m[2]) return j.state === 'done' ? send(res, 200, fs.readFileSync(path.join(j.dir, 'out.jpg')), 'image/jpeg') : send(res, 409, { error: '아직 안 끝남' });
      // Blender 5는 렌더 중 진행 로그를 내지 않아, 이 서버에서 잰 속도(픽셀·샘플당 약 5µs, 장면 준비 30초)로 어림한다
      let prog = j.progress; if (j.state === 'running' && !prog) { const e = (Date.now() - j.started) / 1000; prog = Math.min(0.97, e / Math.max(60, j.est || 600)); }
      return send(res, 200, { state: j.state, progress: prog, pos: j.state === 'queued' ? queue.indexOf(j) + 1 : 0, secs: j.secs, est: j.est, error: j.error }); }
    send(res, 404, { error: 'not found' });
  } catch (e) { send(res, 500, { error: String(e.message || e) }); }
}).listen(PORT, '127.0.0.1', () => console.log('render worker on 127.0.0.1:' + PORT));
