/* 3D 가상 배치 — 화면 (three.js)
   app.js가 「3D 배치」 화면을 처음 열 때 불러온다. 상태는 state.sim 에 저장되어 다른 기기와 함께 쓴다.
   state.sim = { ceil, face, items:[가구], surf:{방id:{floor, wall, frot}}, mats:{자재id: 자재} } */
import * as T from '../vendor/three-bundle.js';
import { drawPlan, drawCompass } from './sim-plan.js';

const C = window.SIMCORE, D = window.DATA, MM = 0.001;
const ROOMS = D.rooms, OPEN = D.openings, DOORS = C.doors(ROOMS, OPEN);
const FACES = { S: ['남향', 0], E: ['동향', 90], N: ['북향', 180], W: ['서향', -90] }; // 발코니(평면도 왼쪽)가 향하는 방향
let ctx = null, host = null, R = null, scene, camP, camO, cam, controls, shellG, furnG, sun, hemi, lamp, pmremEnv, skyTex, ground, pt = null, ptOn = false;
let pieces = [], piecesFull = [], frameReq = 0, ro = null, lastSig = {}, simCache = null, hit = [];
const ui = { open: {}, mode: 'top', cut: true, tab: 'furn', sel: null, walk: 'r_living', vp: 0, hfov: 82, hinted: {}, time: 13, full: false, ptTarget: 300, kind: 'bed' };
const EYE = 1.5; // 방 안에서 볼 때 눈높이(m)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const st = () => ctx.state;
const sim = () => { const s = st(); s.sim = s.sim || {}; const m = s.sim; m.items = m.items || []; m.surf = m.surf || {}; m.mats = m.mats || {}; m.layouts = m.layouts || []; return m; };
const S0 = () => (st().sim || { items: [], surf: {}, mats: {} });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (q) => host.querySelector(q);
const mm = (v) => `${Math.round(v).toLocaleString()}mm`;
const roomName = (id) => (ROOMS.find((r) => r.id === id) || {}).name || '';
const kindOf = (it) => C.KINDS[it.kind] || C.KINDS.box;
// 되돌리기: 내가 바꾼 가구·바닥·벽만 기록한다(가구별 전/후). 함께 쓰는 사람이 바꾼 다른 가구는 건드리지 않는다.
const hist = { u: [], r: [] }, clone = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));
const snapSt = () => { const s = S0(); return { items: clone(s.items || []), surf: clone(s.surf || {}) }; };
function diffOf(a, b) { const out = { items: {}, surf: {} }; let n = 0; const ia = new Map(a.items.map((x) => [x.id, x])), ib = new Map(b.items.map((x) => [x.id, x]));
  new Set([...ia.keys(), ...ib.keys()]).forEach((id) => { const p = ia.get(id) || null, q = ib.get(id) || null; if (JSON.stringify(p) !== JSON.stringify(q)) { out.items[id] = [p, q]; n++; } });
  new Set([...Object.keys(a.surf), ...Object.keys(b.surf)]).forEach((id) => { const p = a.surf[id] || null, q = b.surf[id] || null; if (JSON.stringify(p) !== JSON.stringify(q)) { out.surf[id] = [p, q]; n++; } });
  return n ? out : null; }
// merge: 같은 키로 잇달아 바꾸면(화살표로 조금씩 옮기기) 한 번으로 묶는다
const commit = (fn, merge) => { const a = snapSt(); ctx.commit(() => fn(sim())); const d = diffOf(a, snapSt());
  if (d) { const last = hist.u[hist.u.length - 1], now = Date.now();
    if (merge && last && last.merge === merge && now - last.t < 1500 && Object.keys(d.items).every((id) => last.items[id]) && !Object.keys(d.surf).length) { Object.entries(d.items).forEach(([id, pr]) => (last.items[id][1] = pr[1])); last.t = now; }
    else { d.merge = merge; d.t = now; hist.u.push(d); if (hist.u.length > 80) hist.u.shift(); } hist.r = []; }
  panel(); };
function travel(back) { const e = (back ? hist.u : hist.r).pop(); if (!e) return ctx.toast(back ? '되돌릴 것이 없습니다' : '다시 할 것이 없습니다'); const i = back ? 0 : 1;
  ctx.commit(() => { const s = sim();
    Object.entries(e.items).forEach(([id, pr]) => { const v = pr[i], k = s.items.findIndex((x) => x.id === id); if (!v) { if (k >= 0) s.items.splice(k, 1); } else if (k >= 0) s.items[k] = clone(v); else s.items.push(clone(v)); });
    Object.entries(e.surf).forEach(([id, pr]) => { if (pr[i]) s.surf[id] = clone(pr[i]); else delete s.surf[id]; }); });
  e.t = 0; (back ? hist.r : hist.u).push(e); if (ui.sel && !S0().items.some((x) => x.id === ui.sel)) ui.sel = null; panel(); }
function histSync() { const u = $('[data-s="undo"]'), r = $('[data-s="redo"]'); if (u) u.disabled = !hist.u.length; if (r) r.disabled = !hist.r.length; }
const HINT = { top: '가구를 눌러 고르고 끌어서 옮기기 · 두 손가락으로 확대', orbit: '끌어서 돌려 보기 · 두 손가락으로 확대 · 가구는 끌어서 옮기기', walk: '끌어서 둘러보기 · 바닥을 누르면 그리로 이동 · 가구는 끌어서 옮기기' };

// ── 재질 ──
const matCache = new Map(), texCache = new Map();
function colorMat(hex, rough, extra) { const k = `${hex}|${rough}|${JSON.stringify(extra || {})}`; if (!matCache.has(k)) matCache.set(k, new T.MeshPhysicalMaterial(Object.assign({ color: new T.Color(hex), roughness: rough, metalness: 0 }, extra || {}))); return matCache.get(k); }
const M = {
  wall: () => colorMat('#f2f0eb', 0.88), wetWall: () => colorMat('#e9ecee', 0.25), floor: () => colorMat('#d6c3a5', 0.5), wetFloor: () => colorMat('#c6cacd', 0.35),
  ceil: () => colorMat('#fafaf8', 0.95, { side: T.BackSide }), side: () => colorMat('#e6e3de', 0.9), top: () => colorMat('#4a4f57', 0.9), frame: () => colorMat('#e7e2d9', 0.6), wframe: () => colorMat('#dcdfe2', 0.45),
  glass: () => colorMat('#ffffff', 0.02, { transmission: 1, thickness: 0.006, ior: 1.5 }), ground: () => colorMat('#a7a49e', 0.95),
  white: () => colorMat('#f3f2ee', 0.9, { sheen: 0.4, sheenRoughness: 0.6, sheenColor: new T.Color('#ffffff') }), dark: () => colorMat('#2b2c2f', 0.5), metal: () => colorMat('#b9bdc3', 0.3, { metalness: 1 }),
  ceramic: () => colorMat('#f6f6f3', 0.08, { clearcoat: 0.6, clearcoatRoughness: 0.08 }), basinIn: () => colorMat('#eceeee', 0.1), frame2: () => colorMat('#d9d4cb', 0.5), tray: () => colorMat('#e3e3e0', 0.4),
  bookA: () => colorMat('#cfc4b2', 0.75), bookB: () => colorMat('#8a9a8c', 0.75), bookC: () => colorMat('#b98d6a', 0.75), bookD: () => colorMat('#e9e4da', 0.8),
  leaf: () => colorMat('#4f6b3a', 0.65, { sheen: 0.3, sheenColor: new T.Color('#a8c08a') }), pot: () => colorMat('#d8cfc2', 0.85), trunk: () => colorMat('#6b5440', 0.8),
  mirror: () => colorMat('#e9eef2', 0.03, { metalness: 1 }), shade: () => colorMat('#f6efe2', 0.85, { emissive: new T.Color('#ffe2b0'), emissiveIntensity: 0.55 }), door: () => colorMat('#eeeae3', 0.5),
  black: () => colorMat('#151618', 0.35), screen: () => colorMat('#0a0b0d', 0.06), soft: (hex) => colorMat(hex, 0.95, { sheen: 0.6, sheenRoughness: 0.5, sheenColor: new T.Color('#ffffff') }),
};
function loadTex(id, srgb, rep) {
  const k = `${id}|${rep[0]}|${rep[1]}`; if (texCache.has(k)) return texCache.get(k);
  const p = ctx.PH.url(id).then((u) => { if (!u) throw new Error('no image'); return new T.TextureLoader().loadAsync(u); }).then((t) => {
    t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = R ? R.capabilities.getMaxAnisotropy() : 4; t.needsUpdate = true; return t; });
  texCache.set(k, p); return p;
}
// 자재 보관함의 자재 → 재질. UV는 미터 단위라 반복 크기는 1/실제 크기(m).
function libMat(key) {
  const m = S0().mats[key]; if (!m || !m.maps) return null;
  const k = `lib|${key}|${m.maps.base}|${m.pearl || 0}`; if (matCache.has(k)) return matCache.get(k);
  const mat = new T.MeshPhysicalMaterial({ color: new T.Color(m.swatch || '#cccccc'), roughness: m.rough0 ?? 0.5, metalness: 0,
    sheen: m.pearl ? 0.25 + 0.6 * m.pearl : 0, sheenRoughness: 0.3, sheenColor: new T.Color('#ffffff'), specularIntensity: m.use === 'wall' ? 0.6 : 1 });
  const rep = [1 / Math.max(0.01, m.tile[0] * MM), 1 / Math.max(0.01, m.tile[1] * MM)];
  Promise.all([loadTex(m.maps.base, true, rep), loadTex(m.maps.normal, false, rep), loadTex(m.maps.rough, false, rep)]).then(([b, n, r]) => {
    mat.map = b; mat.normalMap = n; mat.roughnessMap = r; mat.roughness = 1; mat.color.set('#ffffff'); mat.normalScale.set(1, 1); mat.needsUpdate = true; if (pt && ptOn) pt.updateMaterials(); invalidate();
  }).catch(() => {});
  matCache.set(k, mat); return mat;
}

// ── 장면 ──
function boxUV(g, w, h, d) { const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); } return g; }
function box(w, h, d, mat, x, y, z) { const g = boxUV(new T.BoxGeometry(w, h, d), w, h, d), m = new T.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
function disposeGroup(g) { if (!g) return; g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); scene.remove(g); }
function shapeGeo(pts, rot) {
  const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x * MM, -y * MM))), g = new T.ShapeGeometry(s);
  if (rot) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, -uv.getY(i), uv.getX(i)); }
  g.rotateX(-Math.PI / 2); return g;
}
function wallFaceMesh(f, mat) {
  const len = (f.a1 - f.a0) * MM, hh = (f.t - f.b) * MM, g = new T.PlaneGeometry(len, hh), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, f.a0 * MM + uv.getX(i) * len, f.b * MM + uv.getY(i) * hh); // 벽선 따라 무늬가 이어지게
  const m = new T.Mesh(g, mat), mid = (f.a0 + f.a1) / 2 * MM, y = (f.b + f.t) / 2 * MM;
  if (f.axis === 'h') { m.position.set(mid, y, f.c * MM); m.rotation.y = f.n[1] > 0 ? 0 : Math.PI; } else { m.position.set(f.c * MM, y, mid); m.rotation.y = f.n[0] > 0 ? Math.PI / 2 : -Math.PI / 2; }
  // 무늬 방향: 평면 기본 u는 +x. 뒤집힌 면도 같은 방향으로 보이게 u를 맞춘다
  if ((f.axis === 'h' && f.n[1] < 0) || (f.axis === 'v' && f.n[0] < 0)) { for (let i = 0; i < uv.count; i++) uv.setX(i, (f.a0 + f.a1) * MM - uv.getX(i)); }
  m.receiveShadow = true; return m;
}
function surfMat(roomId, part) { const r = ROOMS.find((x) => x.id === roomId), s = (S0().surf || {})[roomId] || {}, key = s[part];
  const lib = key && libMat(key); if (lib) return lib;
  return part === 'floor' ? (r.wet ? M.wetFloor() : M.floor()) : r.wet && /bath/.test(roomId) ? M.wetWall() : M.wall(); }
function buildShell() {
  disposeGroup(shellG); shellG = new T.Group(); scene.add(shellG);
  const s = S0(), H = +s.ceil || C.CEIL, walk = ui.mode === 'walk', cut = !walk && ui.cut ? 1050 : 0;
  piecesFull = C.wallPieces(ROOMS, OPEN, H); pieces = cut ? C.wallPieces(ROOMS, OPEN, H, cut) : piecesFull;
  const mats = [M.side(), M.side(), M.top(), M.side(), M.side(), M.side()];
  pieces.forEach((p) => { const r = C.pieceRect(p), w = (r.x1 - r.x0) * MM, d = (r.y1 - r.y0) * MM, h = (p.t - p.b) * MM;
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mats); m.position.set((r.x0 + r.x1) / 2 * MM, (p.b + p.t) / 2 * MM, (r.y0 + r.y1) / 2 * MM); m.castShadow = m.receiveShadow = true; shellG.add(m); });
  ROOMS.forEach((r) => {
    const fl = new T.Mesh(shapeGeo(r.pts, (s.surf[r.id] || {}).frot), surfMat(r.id, 'floor')); fl.receiveShadow = true; fl.userData.floor = r.id; shellG.add(fl);
    if (walk) { const ce = new T.Mesh(shapeGeo(r.pts), M.ceil()); ce.position.y = H * MM; shellG.add(ce); }
    const wm = surfMat(r.id, 'wall'), u = s.surf[r.id] || {}, am = u.acc && libMat(u.acc), side = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[u.accSide];
    C.roomFaces(r, OPEN, H, cut).forEach((f) => shellG.add(wallFaceMesh(f, am && side && f.n[0] === side[0] && f.n[1] === side[1] ? am : wm)));
  });
  // 문틀·창틀·유리
  OPEN.filter((o) => o.kind !== 'open').forEach((o) => {
    const top = Math.min(o.t, cut || Infinity), len = o.a1 - o.a0, along = (a, b, wdt, dep, mat, y0, y1) => { if (y1 <= y0) return;
      const cx = (a + b) / 2, h = y1 - y0, m = o.axis === 'h' ? box((b - a) * MM, h * MM, dep * MM, mat, cx * MM, (y0 + h / 2) * MM, o.c * MM) : box(dep * MM, h * MM, (b - a) * MM, mat, o.c * MM, (y0 + h / 2) * MM, cx * MM); shellG.add(m); };
    if (o.kind === 'door') { const fw = 40, dep = C.WALL_T + 24, fm = M.frame(); along(o.a0, o.a0 + fw, fw, dep, fm, 0, top); along(o.a1 - fw, o.a1, fw, dep, fm, 0, top); if (o.t <= top) along(o.a0, o.a1, fw, dep, fm, o.t - fw, o.t); return; }
    const fw = 55, dep = 70, wf = M.wframe(), b = o.b; if (b >= top) return;
    along(o.a0, o.a0 + fw, fw, dep, wf, b, top); along(o.a1 - fw, o.a1, fw, dep, wf, b, top); along(o.a0, o.a1, fw, dep, wf, b, b + fw); if (o.t <= top) along(o.a0, o.a1, fw, dep, wf, o.t - fw, o.t);
    const n = Math.max(2, Math.round(len / 1300)); for (let i = 1; i < n; i++) { const x = o.a0 + (len / n) * i; along(x - 30, x + 30, 60, dep, wf, b, top); }
    const gl = o.axis === 'h' ? new T.Mesh(new T.PlaneGeometry(len * MM, (top - b) * MM), M.glass()) : new T.Mesh(new T.PlaneGeometry(len * MM, (top - b) * MM), M.glass());
    if (o.axis === 'h') gl.position.set((o.a0 + o.a1) / 2 * MM, (b + top) / 2 * MM, o.c * MM); else { gl.position.set(o.c * MM, (b + top) / 2 * MM, (o.a0 + o.a1) / 2 * MM); gl.rotation.y = Math.PI / 2; }
    gl.material = M.glass(); gl.castShadow = false; gl.userData.glass = true; gl.visible = !ptOn; shellG.add(gl);
  });
  // 문짝: 방 안쪽으로 활짝 열린 모습(벽 옆에 붙음). 현관문은 닫힌 모습.
  DOORS.forEach((d) => { const o = d.o, fw = 40, th = 38, lw = d.w - fw * 2, hh = Math.min(o.t - fw, cut || Infinity); if (hh <= 0) return;
    const al = o.axis === 'h' ? [1, 0] : [0, 1], sg = Math.sign((d.closed[0] - d.hinge[0]) + (d.closed[1] - d.hinge[1]));
    let cx, cy, sx, sz;
    if (d.room) { const hx = d.hinge[0] + al[0] * sg * (fw + th / 2) + d.n[0] * C.HALF, hy = d.hinge[1] + al[1] * sg * (fw + th / 2) + d.n[1] * C.HALF;
      cx = hx + (d.n[0] * lw) / 2; cy = hy + (d.n[1] * lw) / 2; sx = o.axis === 'h' ? th : lw; sz = o.axis === 'h' ? lw : th; }
    else { cx = (d.hinge[0] + d.closed[0]) / 2; cy = (d.hinge[1] + d.closed[1]) / 2; sx = o.axis === 'h' ? lw : th; sz = o.axis === 'h' ? th : lw; }
    const m = box(sx * MM, hh * MM, sz * MM, (s.doorMat && libMat(s.doorMat)) || M.door(), cx * MM, (hh / 2) * MM, cy * MM); m.userData.door = d.id; shellG.add(m); });
}
function itemMat(it, role) {
  const k = C.KINDS[it.kind] || C.KINDS.box, softMain = it.kind === 'sofa' || it.kind === 'rug' || it.kind === 'curtain';
  // 가구별로 바꿀 수 있는 색: 상판(counter)·벽타일(splash)·수전·손잡이(metal)·화분(pot)
  if (role === 'upper') { if (!it.upper) role = 'main'; else return colorMat(it.upper, 0.5); } // 상부장 색을 따로 줄 수 있다
  if (role === 'counter') return colorMat(it.counter || '#ecebe7', 0.25, { clearcoat: 0.3, clearcoatRoughness: 0.2 });
  if (role === 'splash') return colorMat(it.splash || '#f3f1ec', 0.18);
  if (role === 'metal' && it.metal) return colorMat(it.metal, it.metalRough ?? 0.28, { metalness: 1 });
  if (role === 'pot' && it.pot) return colorMat(it.pot, 0.85);
  if (role === 'main' || (role === 'soft' && softMain)) { const lib = it.mat && libMat(it.mat); if (lib) return lib; const hex = it.color || k.color; return role === 'soft' ? M.soft(hex) : colorMat(hex, 0.55); }
  if (role === 'soft') return M.soft('#ece8e1');
  return (M[role] || M.dark)();
}
// 가구 부품 모양: 모서리를 둥글린 상자(천은 크게, 나머지는 살짝 — 모서리에 빛이 맺혀 실물처럼 보인다). 얇은 판은 그냥 상자.
function planarUV(g) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i), p.getY(i)); else if (ay >= az) uv.setXY(i, p.getX(i), p.getZ(i)); else uv.setXY(i, p.getX(i), p.getY(i)); }
  uv.needsUpdate = true; return g; }
function partGeo(p) { const w = p.w * MM, h = p.h * MM, d = p.d * MM, mn = Math.min(p.w, p.h, p.d), soft = p.m === 'soft' || p.m === 'white', r = soft ? Math.min(45, mn * 0.3) : Math.min(7, mn * 0.18);
  return r < 2.5 ? boxUV(new T.BoxGeometry(w, h, d), w, h, d) : planarUV(new T.RoundedBoxGeometry(w, h, d, soft ? 3 : 1, r * MM)); }
// 접지 그림자: 가구 밑이 바닥에 닿은 느낌(실시간 화면용, 사진처럼 렌더에서는 빛 계산이 대신한다). 가운데는 진하고 바깥으로 옅어지는 9칸 판.
let csTex = null;
function contactShadow(it) {
  if (!csTex) { const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N), sm = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = (q) => sm(Math.min(1, Math.min(q, N - 1 - q) / (N * 0.45))); im.data[(y * N + x) * 4 + 3] = Math.round(e(x) * e(y) * 255); }
    g.putImageData(im, 0, 0); csTex = new T.CanvasTexture(cv); }
  const hw = it.w / 2, hd = it.d / 2, mg = clamp(it.h * 0.14, 60, 220), inn = Math.min(hw, hd) * 0.2, xs = [-(hw + mg), -(hw - inn), hw - inn, hw + mg], zs = [-(hd + mg), -(hd - inn), hd - inn, hd + mg], us = [0, 0.45, 0.55, 1];
  const geo = new T.PlaneGeometry(1, 1, 3, 3), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = j * 4 + i; pos.setXYZ(v, xs[i] * MM, 0, zs[j] * MM); uv.setXY(v, us[i], 1 - us[j]); }
  geo.computeVertexNormals(); const op = clamp(0.22 + it.h / 4000, 0.22, 0.5), key = `cs|${op.toFixed(2)}`;
  if (!matCache.has(key)) matCache.set(key, new T.MeshBasicMaterial({ color: 0x000000, map: csTex, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const m = new T.Mesh(geo, matCache.get(key)); m.position.y = 0.002; m.renderOrder = 1; m.userData.cs = true; m.visible = !ptOn; return m;
}
function buildFurn() {
  disposeGroup(furnG); furnG = new T.Group(); scene.add(furnG); hit = [];
  const items = S0().items || [], bad = C.collisions(items, piecesFull), blk = C.doorBlocks(items, DOORS);
  items.forEach((it) => {
    const g = new T.Group(); g.userData.id = it.id;
    if (!kindOf(it).flat && (+it.z || 0) < 30) g.add(contactShadow(it));
    C.parts(it).forEach((p) => { let m;
      if (p.s === 'box') { m = new T.Mesh(partGeo(p), itemMat(it, p.m)); m.position.set(p.x * MM, p.y * MM, p.z * MM); m.castShadow = m.receiveShadow = true; }
      else if (p.s === 'sph') { m = new T.Mesh(new T.IcosahedronGeometry(p.r * MM, 3), itemMat(it, p.m)); m.position.set(p.x * MM, p.y * MM, p.z * MM); m.scale.y = 0.85; m.castShadow = m.receiveShadow = true; }
      else { m = new T.Mesh(new T.CylinderGeometry(p.r * MM, p.r * MM, p.len * MM, 40), itemMat(it, p.m)); m.position.set(p.x * MM, p.y * MM, p.z * MM); if (p.axis === 'z') m.rotation.x = Math.PI / 2; m.castShadow = true; }
      m.userData.id = it.id; hit.push(m); g.add(m); });
    const walk = ui.mode === 'walk', red = (bad[it.id] || blk[it.id]) && !walk;
    if (ui.sel === it.id || red) { const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(it.w * MM + 0.02, it.h * MM + 0.02, it.d * MM + 0.02)), new T.LineBasicMaterial({ color: red ? 0xe5484d : 0x2f74d0 }));
      e.position.y = it.h * MM / 2; g.add(e); g.userData.edge = e; }
    g.position.set(it.x * MM, (+it.z || 0) * MM, it.y * MM); g.rotation.y = -((+it.rot || 0) * Math.PI) / 180; furnG.add(g);
  });
}
function sunDir() { // 발코니 방향과 시간으로 해의 방향(평면 좌표)을 정한다. 겨울(1~2월) 서울 기준 근사.
  const face = (FACES[S0().face || 'S'] || FACES.S)[1], t = ui.time, az = ((t - 12) * 15 + face) * Math.PI / 180, el = Math.max(6, 33 - Math.abs(t - 12) * 5.2) * Math.PI / 180;
  const hx = -Math.cos(az), hy = -Math.sin(az); // 남쪽 = 평면 왼쪽(-x)
  return new T.Vector3(hx * Math.cos(el), Math.sin(el), hy * Math.cos(el)).normalize();
}
function placeSun() { const c = new T.Vector3(5.35, 0, 4.2), d = sunDir(); sun.position.copy(c).addScaledVector(d, 20); sun.target.position.copy(c); sun.target.updateMatrixWorld(); }
function rebuild(force) {
  const s = S0(), sig = { shell: JSON.stringify([s.ceil, s.surf, s.mats, s.doorMat, ui.mode === 'walk', ui.cut]), furn: JSON.stringify([s.items, ui.sel, s.mats, s.ceil, ui.mode === 'walk']) };
  if (force || sig.shell !== lastSig.shell) buildShell();
  if (force || sig.furn !== lastSig.furn || sig.shell !== lastSig.shell) buildFurn();
  lastSig = sig; placeSun(); placeLamp(); if (pt && ptOn) ptScene(); invalidate();
}

// ── 카메라 ──
// 위에서 보기: 집 전체가 들어가게, 위쪽 도구 막대 자리를 남긴다
function fitOrtho() { const el = $('.sim-view'), a = el.clientWidth / Math.max(1, el.clientHeight), vh = Math.max(10.4, 11.9 / a); camO.left = -vh * a / 2; camO.right = vh * a / 2; camO.top = vh / 2; camO.bottom = -vh / 2; camO.updateProjectionMatrix(); }
function setMode(mode) {
  ui.mode = mode; if (controls) controls.dispose();
  cam = mode === 'top' ? camO : camP; controls = new T.OrbitControls(cam, R.domElement); controls.addEventListener('change', () => { if (pt && ptOn) pt.updateCamera(); invalidate(); });
  if (mode === 'top') { camO.position.set(5.35, 30, 3.75); camO.up.set(0, 0, -1); camO.lookAt(5.35, 0, 3.75); controls.target.set(5.35, 0, 3.75); controls.enableRotate = false; controls.screenSpacePanning = true;
    controls.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.PAN }; controls.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_PAN }; controls.minZoom = 0.6; controls.maxZoom = 6; fitOrtho(); }
  else if (mode === 'orbit') { camP.fov = 45; camP.up.set(0, 1, 0); camP.position.set(5.35 + 2, 11.5, 4.2 + 10.5); controls.target.set(5.35, 0.4, 4.2); controls.maxPolarAngle = Math.PI * 0.48; controls.minDistance = 2; controls.maxDistance = 30; }
  else { camP.up.set(0, 1, 0); controls.enableZoom = false; controls.enablePan = false; controls.rotateSpeed = -0.35; walkFov(); walkView(ui.vp); }
  scene.environmentIntensity = ptOn ? 0.9 : mode === 'walk' ? 0.75 : 0.45; hemi.intensity = mode === 'walk' ? 0.8 : 0.55;
  camP.updateProjectionMatrix(); controls.update(); rebuild();
}
const center = (r) => C.centroid(r.pts);
// 방 안에서: 세로 화면에서도 좌우가 넉넉히 보이도록 가로 화각(ui.hfov)을 기준으로 세로 화각을 정한다
function walkFov() { const a = camP.aspect || 1, hmax = (2 * Math.atan(Math.tan((100 * Math.PI) / 360) * a) * 180) / Math.PI; ui.hfov = Math.min(ui.hfov, Math.max(60, hmax));
  const v = (2 * Math.atan(Math.tan((ui.hfov * Math.PI) / 360) / a) * 180) / Math.PI; camP.fov = clamp(v, 40, 100); camP.updateProjectionMatrix(); }
// 문 앞이나 귀퉁이에 서서 방 안 가구 쪽을 본다(사진 찍듯이). i번째 자리, 「다른 각도」로 다음 자리.
function walkView(i) {
  const r = ROOMS.find((x) => x.id === ui.walk) || ROOMS[0], vps = C.viewpoints(r, OPEN, S0().items || []);
  ui.vp = ((i % vps.length) + vps.length) % vps.length; const v = vps[ui.vp]; anim = null;
  camP.position.set(v.x * MM, EYE, v.y * MM); lookAt(v.tx * MM, 1.0, v.ty * MM); placeLamp();
}
function lookAt(x, y, z) { const d = new T.Vector3(x, y, z).sub(camP.position); if (d.lengthSq() < 1e-6) return; d.normalize().multiplyScalar(0.01); controls.target.copy(camP.position).add(d); controls.update(); }
// 천장등: 방 안에서 볼 때 지금 서 있는 방 가운데 천장에 켠다(밤 시간에도 방이 보이게)
function placeLamp() { if (!lamp) return; const on = ui.mode === 'walk'; lamp.intensity = on ? 2.2 : 0; if (!on || !camP) return;
  const r = C.roomAt(ROOMS, camP.position.x / MM, camP.position.z / MM) || ROOMS.find((x) => x.id === ui.walk) || ROOMS[0], c = center(r); lamp.position.set(c[0] * MM, (+S0().ceil || C.CEIL) * MM - 0.25, c[1] * MM); }
// 바닥을 누르면 그 자리로 부드럽게 걸어간다(보는 방향은 그대로)
let anim = null;
function walkTo(x, z, look) { const p0 = camP.position.clone(), d = new T.Vector3(x - p0.x, 0, z - p0.z), L = d.length(); if (L < 0.05) return;
  const stop = L > 0.8 ? 0.35 : 0; anim = { p0, p1: new T.Vector3(p0.x + d.x * (1 - stop / L), EYE, p0.z + d.z * (1 - stop / L)), t0: performance.now(), look }; invalidate(); }
function stepWalk() { const k = Math.min(1, (performance.now() - anim.t0) / 450), e = k * (2 - k), d = anim.p0.clone().lerp(anim.p1, e).sub(camP.position);
  camP.position.add(d); controls.target.add(d); controls.update(); if (k < 1) return invalidate(); const look = anim.look; anim = null; if (look) lookAt(look[0] * MM, 1.0, look[1] * MM);
  arrivedRoom(); }
function arrivedRoom() { const r = C.roomAt(ROOMS, camP.position.x / MM, camP.position.z / MM); if (r && r.id !== ui.walk) { ui.walk = r.id; const sel = $('[data-sc="walk"]'); if (sel) sel.value = r.id; } placeLamp(); }
// 키보드로 걷기·돌아보기(방 안에서). 벽·가구에 부딪히면 미끄러지듯 한 축으로만 움직인다.
function camFwd() { if (cam === camO) return [0, -1]; const x = controls.target.x - camP.position.x, z = controls.target.z - camP.position.z, L = Math.hypot(x, z) || 1; return [x / L, z / L]; }
function walkStep(mv, step) { const [fx, fz] = camFwd(), dx = (fx * mv[1] - fz * mv[0]) * step, dz = (fz * mv[1] + fx * mv[0]) * step, items = S0().items || [];
  const ok = (x, z) => C.walkable((camP.position.x + x) / MM, (camP.position.z + z) / MM, ROOMS, items, piecesFull, 150);
  const [mx, mz] = ok(dx, dz) ? [dx, dz] : ok(dx, 0) ? [dx, 0] : ok(0, dz) ? [0, dz] : [0, 0]; if (!mx && !mz) return;
  anim = null; camP.position.x += mx; camP.position.z += mz; controls.target.x += mx; controls.target.z += mz; controls.update(); arrivedRoom(); invalidate(); }
function turnCam(deg) { const d = controls.target.clone().sub(camP.position); d.applyAxisAngle(new T.Vector3(0, 1, 0), (deg * Math.PI) / 180); controls.target.copy(camP.position).add(d); controls.update(); invalidate(); }
function onKey(e) {
  if (!host || host.hidden || !R || ptOn || ed) return; const t = e.target; if (t && (/INPUT|SELECT|TEXTAREA/.test(t.tagName) || t.isContentEditable)) return; if (host.querySelector('.sim-ov')) return;
  const k = e.key, low = k.length === 1 ? k.toLowerCase() : k, mod = e.ctrlKey || e.metaKey;
  if (mod && low === 'z' && !ctx.readonly) { e.preventDefault(); return travel(!e.shiftKey); }
  if (mod && low === 'y' && !ctx.readonly) { e.preventDefault(); return travel(false); }
  const it = ui.sel && (S0().items || []).find((x) => x.id === ui.sel);
  if (k === 'Escape' && ui.sel) { e.preventDefault(); return ACT.unsel(); }
  if (it && !ctx.readonly) {
    if (mod && low === 'd') { e.preventDefault(); return ACT.dup(); }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return ACT.delItem(); }
    if (low === 'r' && !mod) { e.preventDefault(); return ACT.rot({ d: e.shiftKey ? 15 : 90 }); }
    const dir = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (dir) { e.preventDefault(); const [fx, fy] = camFwd(); let vx = fx * dir[1] - fy * dir[0], vy = fy * dir[1] + fx * dir[0]; // 화면 기준 방향 → 가까운 평면 축
      if (Math.abs(vx) >= Math.abs(vy)) { vx = Math.sign(vx); vy = 0; } else { vy = Math.sign(vy); vx = 0; } const stp = e.shiftKey ? 100 : 10;
      return commit((s) => { const t2 = s.items.find((x) => x.id === it.id); if (t2) { t2.x += vx * stp; t2.y += vy * stp; } }, 'nudge:' + it.id); }
  }
  if (ui.mode === 'walk' && !mod) { const mv = { w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[low], turn = { q: 15, e: -15, ArrowLeft: 15, ArrowRight: -15 }[low];
    if (mv) { e.preventDefault(); hideHint(); walkStep(mv, e.shiftKey ? 0.5 : 0.25); } else if (turn) { e.preventDefault(); turnCam(turn); } }
}
// 배치도 PNG: 벽·창·문 열림·가구(이름·치수)·전체 치수·축척·방위가 들어간 평면도
function exportPlan() {
  const s = S0(), items = s.items || [], H = +s.ceil || C.CEIL, pcs = C.wallPieces(ROOMS, OPEN, H), house = C.bbox(ROOMS.flatMap((r) => r.pts));
  const ext = C.bbox(ROOMS.flatMap((r) => r.pts).concat(DOORS.flatMap((d) => d.zone))), k = 0.16, font = 16, padL = 110, padT = 160, padR = 70, padB = 130;
  const W = Math.round((ext.x1 - ext.x0) * k + padL + padR), Hh = Math.round((ext.y1 - ext.y0) * k + padT + padB), cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const g = cv.getContext('2d'), FF = "Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"; g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh);
  const bad = C.collisions(items, pcs), blocked = C.doorBlocks(items, DOORS);
  drawPlan(g, { C, rooms: ROOMS, openings: OPEN, pieces: pcs, doors: DOORS, items, bx: ext, k, ox: padL, oy: padT, detail: 'full', font, house, bad, blocked });
  const curJ = JSON.stringify(items.map(norm).sort((p, q) => (p.id < q.id ? -1 : 1))), lay = (s.layouts || []).find((L) => JSON.stringify((L.items || []).map(norm).sort((p, q) => (p.id < q.id ? -1 : 1))) === curJ);
  const U = D.unit || {}, today = new Date().toLocaleDateString('ko-KR');
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#191f28'; g.font = `800 30px ${FF}`; g.fillText(`가구 배치도${lay ? ' — ' + lay.name : ''}`, padL - 60, 58);
  g.font = `500 16px ${FF}`; g.fillStyle = '#4e5968'; g.fillText([U.complex, U.dong, U.type, U.exclusive && `전용 ${U.exclusive}㎡`, `천장 ${H.toLocaleString()}`, today, '단위 mm'].filter(Boolean).join(' · '), padL - 60, 88);
  // 축척 막대(1m 칸)
  const sx = padL - 60, sy = Hh - 70, m1 = 1000 * k; for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#fff' : '#2b2f36'; g.fillRect(sx + i * m1, sy, m1, 8); } g.strokeStyle = '#2b2f36'; g.lineWidth = 1; g.strokeRect(sx, sy, m1 * 3, 8);
  g.font = `600 13px ${FF}`; g.fillStyle = '#4e5968'; g.textAlign = 'center'; [0, 1, 2, 3].forEach((i) => g.fillText(`${i}m`, sx + i * m1, sy + 26));
  const az = { S: 180, E: 90, N: 0, W: 270 }[s.face || 'S']; drawCompass(g, W - 70, 62, 22, 180 - az);
  // 확인할 것
  const warn = items.filter((x) => bad[x.id] || blocked[x.id]).map((x) => `${x.name || kindOf(x).label}: ${warnOf(x, items).text}`);
  g.textAlign = 'left'; g.font = `500 14px ${FF}`; g.fillStyle = warn.length ? '#c62828' : '#4e5968';
  g.fillText(warn.length ? `확인할 것 — ${warn.slice(0, 3).join(' / ')}${warn.length > 3 ? ` 외 ${warn.length - 3}건` : ''}` : `가구 ${items.length}개 · 점선 호는 문이 열리는 자리, 가구의 짧은 선은 앞면입니다.`, sx + m1 * 3 + 40, sy + 10);
  cv.toBlob((b) => (b ? download(b, `배치도-${stamp()}.png`) : ctx.toast('저장할 수 없습니다')), 'image/png');
}

// ── 그리기 ──
function invalidate() { if (!frameReq && R) frameReq = requestAnimationFrame(draw); }
function draw() {
  frameReq = 0; if (!R || !host || host.hidden) return; if (anim) stepWalk();
  if (pt && ptOn) { pt.renderSample(); const n = Math.floor(pt.samples), el = $('.sim-pt b'); if (el) el.textContent = pt.isCompiling ? '준비 중' : `${Math.min(n, ui.ptTarget)} / ${ui.ptTarget}`; if (n < ui.ptTarget) invalidate(); else ptDone(); return; }
  R.render(scene, cam); labels();
}
function labels() {
  const box = $('.sim-labels'), rh = $('.sim-rh'); if (!box) return;
  if (ui.mode === 'walk') mini();
  if (ui.mode !== 'top') { if (box.innerHTML) box.innerHTML = ''; if (rh) rh.hidden = true; return; }
  const w = R.domElement.clientWidth, h = R.domElement.clientHeight, v = new T.Vector3(), scr = (x, y) => { v.set(x * MM, 0, y * MM).project(cam); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]; };
  const pos = ([x, y]) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`, f1 = (n) => n.toFixed(1);
  // 끄는 중·돌리는 중인 가구는 화면 값으로
  const items = (S0().items || []).map((it) => (drag && drag.id === it.id ? Object.assign({}, it, { x: drag.x, y: drag.y }) : rotg && rotg.id === it.id ? Object.assign({}, it, { rot: rotg.rot }) : it));
  const blk = C.doorBlocks(items, DOORS), blocked = new Set(Object.values(blk).flat());
  const mmpx = (((camO.right - camO.left) / camO.zoom) / (w || 1)) * 1000, lkey = JSON.stringify([items.map((t) => [t.x, t.y, t.w, t.d, t.rot, t.kind]), Math.round(mmpx)]);
  if (lkey !== labels.key) { labels.key = lkey; labels.spots = ROOMS.map((r) => { const nm = r.name.replace(/\(.*\)/, ''); return [nm, C.labelSpot(r, items, DOORS.map((d) => d.zone), (nm.length * 12 + 14) * mmpx, 20 * mmpx)]; }); }
  let html = labels.spots.map(([nm, c]) => `<span class="rl" style="${pos(scr(...c))}">${esc(nm)}</span>`).join(''), svg = '';
  // 문 열리는 호(막히면 빨강)
  DOORS.forEach((d) => { const hp = scr(...d.hinge), op = scr(...d.open), cp = scr(...d.closed), r = Math.hypot(op[0] - hp[0], op[1] - hp[1]);
    let da = Math.atan2(cp[1] - hp[1], cp[0] - hp[0]) - Math.atan2(op[1] - hp[1], op[0] - hp[0]); da = Math.atan2(Math.sin(da), Math.cos(da));
    svg += `<path class="door ${blocked.has(d.id) ? 'bad' : ''}" d="M${f1(hp[0])} ${f1(hp[1])} L${f1(op[0])} ${f1(op[1])} A${f1(r)} ${f1(r)} 0 0 ${da > 0 ? 1 : 0} ${f1(cp[0])} ${f1(cp[1])}"/>`; });
  items.forEach((it) => { const f = C.footprint(it).map(([x, y]) => scr(x, y)), xs = f.map((p) => p[0]), ys = f.map((p) => p[1]), sw = Math.max(...xs) - Math.min(...xs), sh = Math.max(...ys) - Math.min(...ys), sel = ui.sel === it.id;
    if (sel || (Math.min(sw, sh) >= 26 && Math.max(sw, sh) >= 46)) html += `<span class="fl ${sel ? 'sel' : ''}" style="${pos(scr(it.x, it.y))}">${esc(it.name || kindOf(it).label)}${sel ? `<small>${it.w}×${it.d}</small>` : ''}</span>`; });
  // 고른 가구: 사방 벽·가구까지 거리선(통로가 600mm보다 좁으면 주황)
  const it = items.find((x) => x.id === ui.sel);
  if (it) { const b = C.bbox(C.footprint(it)), g = C.gaps(it, items, piecesFull), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    [['left', [b.x0, cy], [-1, 0]], ['right', [b.x1, cy], [1, 0]], ['up', [cx, b.y0], [0, -1]], ['down', [cx, b.y1], [0, 1]]].forEach(([k, p, d]) => { const q = g[k]; if (!q || q.d <= 0 || q.d > 4000) return;
      const a = scr(...p), e = scr(p[0] + d[0] * q.d, p[1] + d[1] * q.d), nar = narrow(q.d);
      svg += `<line class="${nar ? 'nar' : ''}" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(e[0])}" y2="${f1(e[1])}"/><circle class="${nar ? 'nar' : ''}" cx="${f1(e[0])}" cy="${f1(e[1])}" r="2.5"/>`;
      html += `<span class="dl ${nar ? 'nar' : ''}" style="${pos([(a[0] + e[0]) / 2, (a[1] + e[1]) / 2])}">${q.d.toLocaleString()}</span>`; }); }
  // 맞춤 안내선
  guides.forEach((gd) => { const a = gd.axis === 'x' ? scr(gd.at, gd.a0) : scr(gd.a0, gd.at), e = gd.axis === 'x' ? scr(gd.at, gd.a1) : scr(gd.a1, gd.at); svg += `<line class="guide" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(e[0])}" y2="${f1(e[1])}"/>`; });
  box.innerHTML = `<svg width="${w}" height="${h}">${svg}</svg>` + html;
  // 돌리기 손잡이: 가구 앞쪽(앞면 바깥 30px)
  if (rh) { const show = !!it && !ctx.readonly && !drag && !ptOn; rh.hidden = !show;
    if (show) { const r = ((+it.rot || 0) * Math.PI) / 180, fx = -Math.sin(r), fy = Math.cos(r), c = scr(it.x, it.y), e = scr(it.x + fx * it.d / 2, it.y + fy * it.d / 2), L = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1;
      const hx = e[0] + ((e[0] - c[0]) / L) * 30, hy = e[1] + ((e[1] - c[1]) / L) * 30; rh.style.left = `${f1(hx)}px`; rh.style.top = `${f1(hy)}px`; rh.style.transform = `translate(-50%,-50%) rotate(${f1((Math.atan2(hy - c[1], hx - c[0]) * 180) / Math.PI + 90)}deg)`; } }
}
// 방 안에서: 작은 평면도에 내 자리와 보는 방향을 보여 준다. 누르면 그 자리로 걸어간다.
let miniT = null;
function mini() {
  const cv = $('.sim-mini'); if (!cv || !cv.clientWidth) return; const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth * dpr, H = cv.clientHeight * dpr;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const bx = C.bbox(ROOMS.flatMap((r) => r.pts)), pad = 6 * dpr, k = Math.min((W - pad * 2) / (bx.x1 - bx.x0), (H - pad * 2) / (bx.y1 - bx.y0)), ox = (W - (bx.x1 - bx.x0) * k) / 2, oy = (H - (bx.y1 - bx.y0) * k) / 2;
  const P = (x, y) => [(x - bx.x0) * k + ox, (y - bx.y0) * k + oy]; miniT = { k, ox, oy, bx, dpr };
  const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
  drawPlan(g, { C, rooms: ROOMS, openings: OPEN, pieces: piecesFull, doors: DOORS, items: S0().items || [], bx, k, ox, oy, detail: 'mini', hiRoom: ui.walk, sel: ui.sel });
  const cp = P(camP.position.x / MM, camP.position.z / MM), yaw = Math.atan2(controls.target.z - camP.position.z, controls.target.x - camP.position.x), half = (ui.hfov * Math.PI) / 360, rad = 1900 * k;
  g.beginPath(); g.moveTo(...cp); g.arc(cp[0], cp[1], rad, yaw - half, yaw + half); g.closePath(); g.fillStyle = 'rgba(47,116,208,.28)'; g.fill();
  g.beginPath(); g.arc(cp[0], cp[1], 4 * dpr, 0, Math.PI * 2); g.fillStyle = '#2f74d0'; g.fill(); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#fff'; g.stroke();
}
// ── 고품질 렌더(경로 추적) ──
async function startPT() {
  if (!pt) { pt = new T.WebGLPathTracer(R); pt.tiles.set(2, 2); pt.minSamples = 1; pt.renderDelay = 0; pt.fadeDuration = 0; pt.bounces = 5; pt.filterGlossyFactor = 1; }
  pt.renderScale = Math.min(1, 1.25 / (window.devicePixelRatio || 1)); ui.ptTarget = matchMedia('(max-width: 700px)').matches ? 160 : 400;
  if (!skyTex) { skyTex = new T.GradientEquirectTexture(); skyTex.topColor.set('#d6e6ff'); skyTex.bottomColor.set('#f4efe6'); skyTex.update(); }
  scene.environment = skyTex; scene.background = skyTex; scene.environmentIntensity = 0.8; hemi.visible = false; sun.intensity = 2.4; R.toneMappingExposure = 0.85;
  glass(false); // 유리는 잡음과 계산 시간을 크게 늘려서, 고품질 렌더에서는 창을 열어 둔 것으로 계산한다
  ptOn = true; hideHint(); panelPT(); await ptScene();
}
// 장면 구조(BVH) 만들기: 일꾼 스레드 없이 바로 만든다. 화면에 「준비 중」이 먼저 보이도록 한 박자 쉬고 시작.
function ptScene() { const el = $('.sim-pt b'); if (el) el.textContent = '준비 중'; return new Promise((ok) => setTimeout(() => { if (ptOn) pt.setScene(scene, cam); invalidate(); ok(); }, 60)); }
function ptDone() { const b = $('.sim-pt'); if (b) b.classList.add('done'); }
function stopPT() { ptOn = false; scene.environment = pmremEnv; scene.background = new T.Color('#dfe6ec'); scene.environmentIntensity = ui.mode === 'walk' ? 0.75 : 0.45; hemi.visible = true; sun.intensity = 2.4; R.toneMappingExposure = 1; glass(true); panelPT(); invalidate(); }
function glass(on) { if (shellG) shellG.children.forEach((m) => { if (m.userData.glass) m.visible = on; }); if (furnG) furnG.traverse((m) => { if (m.userData.cs) m.visible = on; }); }
function panelPT() { selbar(); const el = $('.sim-pt'); if (!el) return; el.hidden = !ptOn; el.classList.remove('done'); }
function savePT(name) { R.domElement.toBlob((b) => { if (!b) return ctx.toast('저장할 수 없습니다'); download(b, `${typeof name === 'string' ? name : '3d-사진'}-${stamp()}.png`); }, 'image/png'); }
const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

// ── 가구 끌기 ──
const ray = new T.Raycaster(), ndc = new T.Vector2(), floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
function pointer(e) { const r = R.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); }
let drag = null, down = null, pinch = null, multi = false;
const touches = new Map(), tdist = () => { const [p, q] = [...touches.values()]; return Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; };
function hideHint() { if (ui.hinted[ui.mode]) return; ui.hinted[ui.mode] = true; const h = $('.sim-hint'); if (h) h.remove(); }
function endDrag() { const d = drag; drag = null; guides = []; controls.enabled = true; const info = $('.sim-drag'); if (info) info.hidden = true; return d; }
let guides = [];
// 맞춤 거리: 위에서 보기는 화면 12px, 그 밖은 60mm
function snapTol() { if (cam !== camO) return 60; const w = R.domElement.clientWidth || 1; return (((camO.right - camO.left) / camO.zoom) / w) * 1000 * 12; }
// 끄는 동안 겹침·문 막음을 바로 빨간 테두리로
function liveWarn(it, g) { if (!g || !g.userData.edge) return; const items = S0().items.map((t) => (t.id === it.id ? it : t)), bad = C.collisions(items, piecesFull)[it.id] || C.doorBlocks([it], DOORS)[it.id];
  g.userData.edge.material.color.set(bad ? 0xe5484d : 0x2f74d0); }
const DIRK = { left: '왼쪽', right: '오른쪽', up: '위', down: '아래' };
// 통로로 보기엔 좁은 틈: 150mm 이상 600mm 미만(그보다 좁으면 일부러 붙인 것으로 본다)
const narrow = (d) => d >= 150 && d < C.AISLE;
const gapName = (by) => { if (by === 'wall') return '벽'; const o = (S0().items || []).find((x) => x.id === by); return o ? o.name || kindOf(o).label : '가구'; };
const gapTxt = (g) => Object.keys(DIRK).filter((k) => g[k]).map((k) => `${DIRK[k]} ${gapName(g[k].by)} ${mm(g[k].d)}${narrow(g[k].d) ? '(좁음)' : ''}`).join(' · ') || '주변에 막는 것 없음';
// 돌리기 손잡이(위에서 보기): 가구 앞쪽 동그라미를 끌면 가구가 손가락 쪽을 보게 돈다. 15° 단위(Shift는 1°).
let rotg = null;
function rotDown(e) { const it = S0().items.find((t) => t.id === ui.sel); if (!it || ctx.readonly) return; e.preventDefault(); e.stopPropagation(); e.target.setPointerCapture(e.pointerId); rotg = { id: it.id, rot: +it.rot || 0, base: it }; hideHint(); }
function rotMove(e) { pointer(e); const p = new T.Vector3(); floorPlane.constant = 0; if (!ray.ray.intersectPlane(floorPlane, p)) return; const it = rotg.base, dx = p.x / MM - it.x, dy = p.z / MM - it.y; if (Math.hypot(dx, dy) < 50) return;
  let a = (Math.atan2(-dx, dy) * 180) / Math.PI; a = e.shiftKey ? Math.round(a) : Math.round(a / 15) * 15; rotg.rot = ((a % 360) + 360) % 360;
  const g = furnG.children.find((c) => c.userData.id === rotg.id); if (g) g.rotation.y = -(rotg.rot * Math.PI) / 180; liveWarn(Object.assign({}, it, { rot: rotg.rot }), g); invalidate(); }
function rotUp() { const r = rotg; rotg = null; if (!r) return; if (r.rot !== (+r.base.rot || 0)) commit((s) => { const t = s.items.find((x) => x.id === r.id); if (t) t.rot = r.rot; }); else invalidate(); }
function onDown(e) {
  if (e.pointerType === 'mouse') touches.clear(); touches.set(e.pointerId, [e.clientX, e.clientY]); hideHint();
  if (touches.size > 1) { multi = true; down = null; if (drag) { endDrag(); buildFurn(); invalidate(); } if (ui.mode === 'walk' && touches.size === 2) pinch = { d: tdist(), f: ui.hfov }; return; }
  multi = false; if (ptOn || e.button > 0) return; down = { x: e.clientX, y: e.clientY };
  if (ctx.readonly || anim) return;
  pointer(e); const h = ray.intersectObjects(hit, false)[0]; if (!h) return;
  const id = h.object.userData.id, it = S0().items.find((x) => x.id === id); if (!it) return;
  e.stopImmediatePropagation(); e.preventDefault(); R.domElement.setPointerCapture(e.pointerId); controls.enabled = false;
  floorPlane.constant = -((+it.z || 0) * MM); const p = new T.Vector3(); if (!ray.ray.intersectPlane(floorPlane, p)) p.set(it.x * MM, 0, it.y * MM);
  drag = { id, dx: it.x - p.x / MM, dy: it.y - p.z / MM, moved: false, x: it.x, y: it.y, rx: it.x, ry: it.y };
  if (ui.sel !== id) { ui.sel = id; ui.tab = 'furn'; panel(); buildFurn(); invalidate(); }
}
function onMove(e) {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && touches.size === 2) { ui.hfov = clamp((pinch.f * pinch.d) / tdist(), 45, 100); walkFov(); invalidate(); return; }
  if (!drag) return; pointer(e); const p = new T.Vector3(); if (!ray.ray.intersectPlane(floorPlane, p) || (cam === camP && ray.ray.origin.distanceTo(p) > 14)) return; // 방 안에서 수평선 가까이를 누르면 너무 멀리 튀지 않게
  const rx = Math.round((p.x / MM + drag.dx) / 10) * 10, ry = Math.round((p.z / MM + drag.dy) / 10) * 10; if (Math.abs(rx - drag.rx) + Math.abs(ry - drag.ry) < 1) return;
  if (!drag.moved && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return; // 손가락 떨림은 옮기기로 보지 않는다
  drag.rx = rx; drag.ry = ry; const items = S0().items, base = items.find((t) => t.id === drag.id);
  // 벽·다른 가구에 맞대기, 줄 맞추기(Alt를 누르고 끌면 끔)
  const sn = e.altKey ? { x: rx, y: ry, guides: [] } : C.snapMove(base, rx, ry, items, piecesFull, snapTol());
  drag.x = sn.x; drag.y = sn.y; drag.moved = true; guides = sn.guides; const g = furnG.children.find((c) => c.userData.id === drag.id); if (g) { g.position.x = drag.x * MM; g.position.z = drag.y * MM; }
  liveWarn(Object.assign({}, base, { x: drag.x, y: drag.y }), g);
  const info = $('.sim-drag'); if (info && ui.mode !== 'top') { const it = Object.assign({}, base, { x: drag.x, y: drag.y }); info.hidden = false; info.textContent = gapTxt(C.gaps(it, items, piecesFull)); }
  invalidate();
}
function onUp(e) {
  touches.delete(e.pointerId); if (touches.size < 2) pinch = null;
  if (multi) { if (!touches.size) multi = false; return; }
  const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6; down = null;
  if (drag) { const d = endDrag(); if (d.moved) commit((s) => { const it = s.items.find((t) => t.id === d.id); if (it) { it.x = d.x; it.y = d.y; } }); return; }
  if (!tap || ptOn) return; pointer(e);
  if (ui.mode === 'walk') { // 바닥을 누르면 걸어간다(벽·가구 너머의 바닥은 안 된다). 가구를 고른 상태면 먼저 고르기만 푼다.
    const h = ray.intersectObjects(shellG.children.filter((m) => !m.userData.glass).concat(hit), false)[0];
    if (ui.sel) { ui.sel = null; panel(); buildFurn(); invalidate(); return; }
    if (h && h.object.userData.floor) walkTo(h.point.x, h.point.z); return; }
  if (ui.sel && !ray.intersectObjects(hit, false)[0]) { ui.sel = null; panel(); buildFurn(); invalidate(); }
}

// ── 패널 ──
function shell() {
  const walk = ui.mode === 'walk';
  host.innerHTML = `<div class="sim-wrap ${ui.full ? 'full' : ''}"><div class="sim-view ${walk ? 'walk' : ''}"><div class="sim-labels"></div>
    <div class="sim-tools"><div class="seg small">${[['top', '위에서'], ['orbit', '둘러보기'], ['walk', '방 안에서']].map(([k, l]) => `<button data-s="mode" data-k="${k}" class="${ui.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${walk ? '' : `<button class="btn small ${ui.cut ? 'on' : ''}" data-s="cut" title="벽을 허리 높이로 잘라 보기">벽 낮추기</button>`}<button class="btn small" data-s="full" aria-label="크게 보기">${ui.full ? '작게' : '크게'}</button></div>
    ${walk ? '<canvas class="sim-mini" data-s="mini" aria-label="작은 평면도: 누르면 그 자리로 갑니다"></canvas>' : ''}
    <button class="sim-rh" hidden aria-label="끌어서 돌리기" title="끌어서 돌리기(15° 단위, Shift는 1°)">↻</button>
    ${ctx.readonly ? '' : '<div class="sim-hist"><button data-s="undo" aria-label="되돌리기" title="되돌리기 (Ctrl+Z)">↶</button><button data-s="redo" aria-label="다시 하기" title="다시 하기 (Ctrl+Shift+Z)">↷</button></div>'}
    <div class="sim-drag" hidden></div>${ui.hinted[ui.mode] ? '' : `<div class="sim-hint">${HINT[ui.mode]}</div>`}<div class="sim-selbar" hidden></div>
    <div class="sim-pt" hidden><span>사진처럼 계산하는 중 <b></b></span><button class="btn small" data-s="ptSave">사진 저장</button><button class="btn small" data-s="ptStop">닫기</button></div></div>
    <div class="sim-bar">${walk ? `<select data-sc="walk" aria-label="방">${ROOMS.map((r) => `<option value="${r.id}" ${ui.walk === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select><button class="btn small" data-s="vp">다른 각도</button>` : ''}
      <label class="sim-time">햇빛 ${ui.time}시<input type="range" min="8" max="18" step="1" value="${ui.time}" data-si="time"></label><button class="btn small" data-s="shot">화면 저장</button><button class="btn small primary" data-s="pt">사진처럼 렌더</button></div>
    <div class="seg">${[['furn', '가구'], ['surf', '바닥·벽'], ['lib', '자재 보관함']].map(([k, l]) => `<button data-s="tab" data-k="${k}" class="${ui.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="sim-panel"></div></div><div class="sim-modal"></div>`;
}
const doorName = (id) => { const d = DOORS.find((x) => x.id === id); return !d ? '문' : d.room ? `${roomName(d.room).replace(/\(.*\)/, '')} 문` : '현관문'; };
function warnOf(it, items) { const bad = C.collisions(items, piecesFull)[it.id] || [], blk = C.doorBlocks([it], DOORS)[it.id] || [], out = [];
  if (bad.includes('wall')) out.push('벽에 걸립니다');
  const others = bad.filter((x) => x !== 'wall').map((x) => (items.find((o) => o.id === x) || {}).name || kindOf(items.find((o) => o.id === x) || {}).label);
  if (others.length) out.push(`${others.join(', ')}와(과) 겹칩니다`);
  if (blk.length) out.push(`${blk.map(doorName).join(', ')}이 열리는 자리를 막습니다`);
  return { bad, blk, text: out.join(' · ') }; }
// 고른 가구: 3D 화면 위에 바로 쓰는 도구를 띄운다(아래 패널까지 내려가지 않아도 되게)
function selbar() {
  const el = $('.sim-selbar'), view = $('.sim-view'); if (!el) return; const items = S0().items || [], it = items.find((x) => x.id === ui.sel), on = !!it && !ptOn;
  el.hidden = !on; view.classList.toggle('has-sel', on); if (!on) return;
  const wn = warnOf(it, items), tag = wn.bad.includes('wall') ? '벽에 걸림' : wn.bad.length ? '겹침' : wn.blk.length ? '문 막음' : '';
  el.innerHTML = `<div class="sb-h"><b>${esc(it.name || kindOf(it).label)}</b><small>${it.w}×${it.d}×${it.h}</small>${tag ? `<i class="tag neg" title="${esc(wn.text)}">${tag}</i>` : ''}<button class="sb-x" data-s="unsel" aria-label="선택 해제">✕</button></div>
    <div class="sb-b">${ctx.readonly ? '' : '<button data-s="rot" data-d="90">↻ 90°</button><button data-s="snap">벽에 붙이기</button><button data-s="dup">복제</button><button data-s="delItem" class="neg">삭제</button>'}<button data-s="more">치수·색</button></div>`;
}

const libOpts = (sel, use) => { const ms = Object.values(S0().mats || {}).filter((m) => !use || m.use === 'any' || m.use === use || !m.use); return ms.map((m) => `<option value="${m.id}" ${sel === m.id ? 'selected' : ''}>${esc(m.name)}${m.brand ? ' · ' + esc(m.brand) : ''}</option>`).join(''); };
// 배치안 비교용: 누가 놓았는지는 빼고 모양·자리만
const norm = (x) => ({ id: x.id, kind: x.kind, x: x.x, y: x.y, z: +x.z || 0, w: x.w, d: x.d, h: x.h, rot: +x.rot || 0, name: x.name || '', color: x.color || '', mat: x.mat || '' });
function panel() {
  selbar(); histSync(); const el = $('.sim-panel'); if (!el) return; const s = S0(), items = s.items || [], bad = C.collisions(items, piecesFull);
  if (ui.tab === 'furn') {
    const it = items.find((x) => x.id === ui.sel), k = it && kindOf(it), ro = ctx.readonly ? 'disabled' : '', blkAll = C.doorBlocks(items, DOORS);
    const sizeOpts = (kind, cur) => (C.SIZES[kind] || []).map((z, i) => `<option value="${i}" ${cur && cur.w === z[1] && cur.d === z[2] && cur.h === z[3] ? 'selected' : ''}>${z[0]} (${z[1]}×${z[2]}×${z[3]})</option>`).join('');
    let sel = '';
    if (it) { const wn = warnOf(it, items), sz = sizeOpts(it.kind, it);
      sel = `<div class="card sim-sel"><div class="row-main"><b>${esc(it.name || k.label)}</b><small>${esc(k.label)} · ${esc(roomName((C.roomAt(ROOMS, it.x, it.y) || {}).id))}</small></div>
      ${wn.text ? `<div class="alert bad">${esc(wn.text)}.</div>` : ''}
      <p class="sim-clr">${gapTxt(C.gaps(it, items, piecesFull))}</p>
      <div class="form2"><label class="full">이름<input data-sc="f" data-k="name" value="${esc(it.name || '')}" placeholder="${esc(k.label)}" ${ro}></label>
      ${sz ? `<label class="full">표준 크기<select data-sc="fsize" ${ro}><option value="">직접 입력</option>${sz}</select></label>` : ''}
      <label>가로(mm)<input type="number" inputmode="numeric" data-sc="f" data-k="w" value="${it.w}" ${ro}></label><label>깊이(mm)<input type="number" inputmode="numeric" data-sc="f" data-k="d" value="${it.d}" ${ro}></label>
      <label>높이(mm)<input type="number" inputmode="numeric" data-sc="f" data-k="h" value="${it.h}" ${ro}></label><label>바닥에서(mm)<input type="number" inputmode="numeric" data-sc="f" data-k="z" value="${+it.z || 0}" ${ro}></label>
      <label>X 위치(mm)<input type="number" inputmode="numeric" data-sc="f" data-k="x" value="${Math.round(it.x)}" ${ro}></label><label>Y 위치(mm)<input type="number" inputmode="numeric" data-sc="f" data-k="y" value="${Math.round(it.y)}" ${ro}></label>
      <label>방향(°)<input type="number" inputmode="numeric" data-sc="f" data-k="rot" value="${Math.round(+it.rot || 0)}" step="15" ${ro}></label>
      <label>색<input type="color" data-sc="f" data-k="color" value="${it.color || k.color}" ${ro}></label><label class="full">자재(필름 등)<select data-sc="f" data-k="mat" ${ro}><option value="">색만 쓰기</option>${libOpts(it.mat)}</select></label></div>
      ${ro ? '' : `<div class="sim-btns"><button class="btn small" data-s="rot" data-d="-15">↺ 15°</button><button class="btn small" data-s="rot" data-d="15">↻ 15°</button><button class="btn small" data-s="rot" data-d="90">↻ 90°</button>
      <button class="btn small" data-s="snap">벽에 붙이기</button><button class="btn small" data-s="dup">복제</button><button class="btn small danger" data-s="delItem">삭제</button></div>`}</div>`; }
    const kd = C.KINDS[ui.kind] || C.KINDS.bed;
    const add = ro ? '' : `<div class="card"><h3>가구 추가</h3><form data-sf="addItem" class="form2">
      <label>종류<select name="kind" data-sc="kind">${C.GROUPS.map(([g, ks]) => `<optgroup label="${g}">${ks.map((x) => `<option value="${x}" ${ui.kind === x ? 'selected' : ''}>${C.KINDS[x].label}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label>놓을 곳<select name="room">${ROOMS.map((r) => `<option value="${r.id}" ${(ui.mode === 'walk' ? ui.walk : ui.addRoom || 'r_living') === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
      <label class="full">표준 크기<select data-sc="size"><option value="">직접 입력</option>${sizeOpts(ui.kind, { w: kd.w, d: kd.d, h: kd.h })}</select></label>
      <label>가로(mm)<input name="w" type="number" inputmode="numeric" value="${kd.w}" required></label><label>깊이(mm)<input name="d" type="number" inputmode="numeric" value="${kd.d}" required></label>
      <label>높이(mm)<input name="h" type="number" inputmode="numeric" value="${kd.h}" required></label><label>이름(선택)<input name="name" placeholder="예: 안방 침대"></label>
      <button class="btn primary full">추가</button></form><small class="muted">표준 크기로 먼저 놓고, 줄자로 잰 실제 치수로 고치세요. 가로는 정면에서 본 폭, 깊이는 벽에서 앞쪽까지입니다.</small></div>`;
    // 방별로 묶은 목록 + 문제 요약
    const groups = new Map(); items.forEach((x) => { const r = (C.roomAt(ROOMS, x.x, x.y) || { id: '_out' }).id; if (!groups.has(r)) groups.set(r, []); groups.get(r).push(x); });
    const nBad = items.filter((x) => bad[x.id]).length, nBlk = Object.keys(blkAll).length;
    const order = ROOMS.map((r) => r.id).concat('_out').filter((id) => groups.has(id));
    // 방별로 접고 펼친다(가구가 많으면 고른 가구가 있는 방만 펼침)
    const selRoom = it && (C.roomAt(ROOMS, it.x, it.y) || { id: '_out' }).id, isOpen = (rid) => (ui.open[rid] !== undefined ? ui.open[rid] : items.length <= 12 || rid === selRoom);
    const list = items.length ? order.map((rid) => `<details class="card list sim-group" data-room="${rid}" ${isOpen(rid) || rid === selRoom ? 'open' : ''}><summary><b>${esc(rid === '_out' ? '집 밖' : roomName(rid))}</b> <small>${groups.get(rid).length}개${groups.get(rid).some((x) => bad[x.id] || blkAll[x.id]) ? ' · <i class="neg">확인 필요</i>' : ''}</small></summary>${groups.get(rid).map((x) => {
      const tg = bad[x.id] ? (bad[x.id].includes('wall') ? '벽에 걸림' : '겹침') : blkAll[x.id] ? '문 막음' : '';
      return `<button class="row ${ui.sel === x.id ? 'on' : ''}" data-s="pick" data-id="${x.id}"><span class="row-main"><b>${esc(x.name || kindOf(x).label)}</b><small>${x.name ? esc(kindOf(x).label) + ' · ' : ''}${x.w}×${x.d}×${x.h}</small></span>${tg ? `<i class="tag neg">${tg}</i>` : ''}</button>`; }).join('')}</details>`).join('') : '<div class="card"><p class="empty">아직 없습니다. 위에서 종류와 크기를 골라 추가하세요.</p></div>';
    // 배치안
    const lays = s.layouts || [], curJ = JSON.stringify(items.map(norm).sort((p, q) => (p.id < q.id ? -1 : 1)));
    const same = (L) => JSON.stringify((L.items || []).map(norm).sort((p, q) => (p.id < q.id ? -1 : 1))) === curJ;
    const layCard = `<div class="card"><h3>배치안 · 도면</h3>${lays.length ? `<div class="list">${lays.map((L) => `<div class="row sim-lay"><span class="row-main"><b>${esc(L.name)}</b><small>가구 ${(L.items || []).length}개 · ${new Date(L.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}${L.by ? ' · ' + esc(L.by) : ''}</small></span>${same(L) ? '<i class="tag">지금 배치</i>' : ro ? '' : `<button class="btn small" data-s="loadLay" data-id="${L.id}">불러오기</button>`}${ro ? '' : `<button class="btn small ghost" data-s="delLay" data-id="${L.id}" aria-label="삭제">✕</button>`}</div>`).join('')}</div>` : '<p class="muted">여러 배치를 저장해 두고 바꿔 가며 비교할 수 있습니다.</p>'}
      ${ro ? '' : `<form data-sf="saveLay" class="sim-layf"><input name="name" maxlength="30" placeholder="예: 소파를 창가로" required><button class="btn small primary">지금 배치 저장</button></form>`}
      <div class="sim-btns"><button class="btn small" data-s="exportPlan">배치도 저장(PNG)</button></div><small class="muted">배치도는 치수·문 열림·가구 이름이 들어간 평면도입니다. 업체에 보내거나 인쇄하세요.</small></div>`;
    el.innerHTML = `${sel}${add}<h2>배치한 가구 ${items.length ? `<small>${items.length}개</small>` : ''}</h2>
      ${nBad || nBlk ? `<p class="alert warn">${[nBad ? `겹치거나 벽에 걸린 가구 ${nBad}개` : '', nBlk ? `문 열림을 막는 가구 ${nBlk}개` : ''].filter(Boolean).join(' · ')}</p>` : ''}
      ${list}${layCard}
      <p class="hint">가구를 눌러 고르고 끌어 옮깁니다(어느 보기에서나). 끌면 벽과 다른 가구에 자동으로 맞춰지고(Alt를 누르면 끔), 위에서 보기의 동그라미 손잡이로 돌립니다. 파란 선은 벽·가구까지 거리(mm), 주황은 600mm보다 좁은 통로, 빨강은 겹침·문 막음입니다.<br>PC: 화살표 10mm(Shift 100mm) 옮기기 · R 돌리기 · Delete 삭제 · Ctrl+D 복제 · Ctrl+Z 되돌리기 · 방 안에서 W/A/S/D 걷기, Q/E 돌아보기</p>`;
  } else if (ui.tab === 'surf') {
    el.innerHTML = `<div class="card form2"><label>천장 높이(mm)<input type="number" inputmode="numeric" data-sc="ceil" value="${+s.ceil || C.CEIL}"></label>
      <label>발코니 방향<select data-sc="face">${Object.entries(FACES).map(([k, [l]]) => `<option value="${k}" ${(s.face || 'S') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <small class="muted full">천장 높이는 실측 전 일반값(2.3m)입니다. 발코니 방향은 햇빛이 들어오는 방향을 정합니다.</small></div>
      <div class="card"><h3>한 번에 바꾸기</h3><div class="form2"><label>모든 방 바닥<select data-sc="allFloor"><option value="">선택</option><option value="-">기본</option>${libOpts('', 'floor')}</select></label>
      <label>모든 방 벽<select data-sc="allWall"><option value="">선택</option><option value="-">기본</option>${libOpts('', 'wall')}</select></label></div><small class="muted">욕실·발코니·다용도실은 제외하고 바꿉니다.</small></div>
      <div class="card list">${ROOMS.map((r) => { const u = s.surf[r.id] || {}; return `<div class="sim-room"><b>${esc(r.name)}</b><div class="form2">
        <label>바닥<select data-sc="surf" data-id="${r.id}" data-k="floor"><option value="">기본</option>${libOpts(u.floor, 'floor')}</select></label>
        <label>벽<select data-sc="surf" data-id="${r.id}" data-k="wall"><option value="">기본</option>${libOpts(u.wall, 'wall')}</select></label></div>
        ${u.floor ? `<button class="btn small ghost" data-s="frot" data-id="${r.id}">바닥 결 방향 돌리기 (${u.frot ? '가로' : '세로'})</button>` : ''}</div>`; }).join('')}</div>
      ${Object.keys(s.mats).length ? '' : '<p class="hint">먼저 「자재 보관함」에서 샘플창고 자재를 골라 담으세요.</p>'}`;
  } else {
    const ms = Object.values(s.mats || {});
    el.innerHTML = `<div class="sim-btns"><button class="btn primary" data-s="browse" ${ctx.NET.on ? '' : 'disabled'}>샘플창고에서 찾기</button><button class="btn" data-s="ownPhoto">내 사진으로 만들기</button></div>
      ${ctx.NET.on ? '' : '<p class="alert warn">샘플창고 검색은 서버에 연결된 상태에서만 됩니다.</p>'}
      <div class="sim-lib">${ms.length ? ms.map((m) => `<div class="card sim-mat"><img data-ph="${m.maps.base}" alt=""><div class="row-main"><b>${esc(m.name)}</b><small>${esc([m.brand, m.model, C.TYPES[m.type] || (m.src === 'photo' ? '내 사진' : '')].filter(Boolean).join(' · '))}</small>
        <small class="muted">${m.tile ? `무늬 한 칸 ${Math.round(m.tile[0])}×${Math.round(m.tile[1])}mm` : ''}${m.target ? ' · 실물 보정됨' : ''}</small></div>
        <div class="sim-btns"><button class="btn small" data-s="editMat" data-id="${m.id}">편집</button><button class="btn small danger" data-s="delMat" data-id="${m.id}">삭제</button></div></div>`).join('') : '<p class="empty">담은 자재가 없습니다.</p>'}</div>
      <p class="hint">샘플창고 사진에서 무늬를 떼어 와 실제 크기로 반복해 입힙니다. 사진에 찍힌 조명은 걷어 내고, 광택과 요철은 자재 종류에 맞춰 만듭니다. 샘플을 받았다면 「편집 → 실물 보정」으로 흰 종이와 함께 찍은 사진을 올려 색을 맞추세요.</p>`;
    el.querySelectorAll('img[data-ph]').forEach((im) => ctx.PH.url(im.dataset.ph).then((u) => { if (u) im.src = u; }).catch(() => {}));
  }
}
function toolsSync() { host.querySelectorAll('[data-s="mode"]').forEach((b) => b.classList.toggle('on', b.dataset.k === ui.mode)); }

// ── 동작 ──
const ACT = {
  mode: (d) => { if (ptOn) stopPT(); setMode(d.k); shell(); attachCanvas(); panel(); },
  cut: () => { ui.cut = !ui.cut; shell(); attachCanvas(); panel(); rebuild(); },
  full: () => { ui.full = !ui.full; shell(); attachCanvas(); panel(); },
  tab: (d) => { ui.tab = d.k; host.querySelectorAll('[data-s="tab"]').forEach((b) => b.classList.toggle('on', b.dataset.k === d.k)); panel(); },
  pick: (d) => { ui.sel = ui.sel === d.id ? null : d.id; if (ui.sel && ui.mode === 'walk') faceItem(ui.sel); panel(); buildFurn(); invalidate(); },
  unsel: () => { ui.sel = null; panel(); buildFurn(); invalidate(); },
  more: () => { ui.tab = 'furn'; host.querySelectorAll('[data-s="tab"]').forEach((b) => b.classList.toggle('on', b.dataset.k === 'furn')); panel(); const c = $('.sim-sel'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  vp: () => { walkView(ui.vp + 1); invalidate(); },
  mini: (d, el, e) => { if (!miniT || !e || ptOn) return; const bb = el.getBoundingClientRect(), x = ((e.clientX - bb.left) * miniT.dpr - miniT.ox) / miniT.k + miniT.bx.x0, y = ((e.clientY - bb.top) * miniT.dpr - miniT.oy) / miniT.k + miniT.bx.y0;
    const r = C.roomAt(ROOMS, x, y); if (!r) return; hideHint(); anim = null;
    // 다른 방으로 가면 그 방 가구 쪽을 본다
    const cur = C.roomAt(ROOMS, camP.position.x / MM, camP.position.z / MM), v = r !== cur && C.viewpoints(r, OPEN, S0().items || [])[0], look = v && Math.hypot(v.tx - x, v.ty - y) > 600 ? [v.tx, v.ty] : null;
    walkTo(x * MM, y * MM, look); },
  rot: (d) => commit((s) => { const it = s.items.find((x) => x.id === ui.sel); if (it) it.rot = (((+it.rot || 0) + +d.d) % 360 + 360) % 360; }),
  // 복제: 옆(오른쪽→앞→왼쪽→뒤) 빈 자리에 놓는다
  dup: () => { const items = S0().items, it = items.find((x) => x.id === ui.sel); if (!it) return; const id = ctx.uid(), r = ((+it.rot || 0) * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
    const cand = [[it.w + 60, 0], [0, it.d + 60], [-(it.w + 60), 0], [0, -(it.d + 60)]].map(([lx, ly]) => Object.assign({}, it, { id, x: Math.round(it.x + lx * c - ly * sn), y: Math.round(it.y + lx * sn + ly * c) }));
    const ok = cand.find((t) => C.roomAt(ROOMS, t.x, t.y) && !C.collisions(items.concat([t]), piecesFull)[id]) || Object.assign({}, it, { id, x: it.x + 200, y: it.y + 200 });
    ui.sel = id; commit((s) => s.items.push(Object.assign(ok, { name: it.name ? it.name + ' 2' : '', by: ctx.ME() }))); },
  undo: () => travel(true), redo: () => travel(false),
  loadLay: (d) => { const L = (S0().layouts || []).find((x) => x.id === d.id); if (!L) return; ui.sel = null; commit((s) => { s.items = clone(L.items || []); }); ctx.toast(`「${L.name}」을 불러왔습니다 · ↶로 되돌릴 수 있습니다`); },
  delLay: (d) => { const L = (S0().layouts || []).find((x) => x.id === d.id); if (!L || !confirm(`배치안 「${L.name}」을 삭제할까요?`)) return; commit((s) => { s.layouts = s.layouts.filter((x) => x.id !== d.id); }); },
  exportPlan: () => exportPlan(), shot: () => { R.render(scene, cam); savePT('3d-화면'); },
  delItem: () => { const id = ui.sel; ui.sel = null; commit((s) => { s.items = s.items.filter((x) => x.id !== id); }); },
  snap: () => { const it = S0().items.find((x) => x.id === ui.sel); if (!it) return; const p = C.wallSnap(it, piecesFull); if (!p) return ctx.toast('가까운 벽이 없습니다');
    commit((s) => { const t = s.items.find((x) => x.id === it.id); if (t) Object.assign(t, { x: p.x, y: p.y, rot: p.rot }); }); },
  pt: () => { if (ptOn) return; startPT().catch((e) => { ctx.toast('이 기기에서는 고품질 렌더를 할 수 없습니다'); console.error(e); stopPT(); }); },
  ptStop: () => stopPT(), ptSave: () => savePT(),
  frot: (d) => commit((s) => { const u = (s.surf[d.id] = s.surf[d.id] || {}); u.frot = u.frot ? 0 : 1; }),
  browse: () => openBrowser(), ownPhoto: () => openEditor({ src: 'photo' }),
  editMat: (d) => openEditor({ edit: S0().mats[d.id] }),
  delMat: (d) => { const s = S0(), used = Object.values(s.surf).some((u) => u.floor === d.id || u.wall === d.id) || s.items.some((x) => x.mat === d.id); if (!confirm(used ? '이 자재를 쓰는 바닥·벽·가구는 기본 마감으로 돌아갑니다. 삭제할까요?' : '이 자재를 삭제할까요?')) return;
    const m = s.mats[d.id]; commit((x) => { delete x.mats[d.id]; Object.values(x.surf).forEach((u) => { if (u.floor === d.id) delete u.floor; if (u.wall === d.id) delete u.wall; }); x.items.forEach((t) => { if (t.mat === d.id) delete t.mat; }); });
    if (m) [m.maps.base, m.maps.normal, m.maps.rough, m.srcPhoto].filter(Boolean).forEach(delPhoto); },
};
const CHG = {
  walk: (d, el) => { ui.walk = el.value; ui.vp = 0; walkView(0); invalidate(); },
  kind: (d, el) => { ui.kind = el.value; const f = el.form, k = C.KINDS[el.value]; f.w.value = k.w; f.d.value = k.d; f.h.value = k.h;
    const zs = f.querySelector('[data-sc="size"]'); if (zs) zs.innerHTML = '<option value="">직접 입력</option>' + (C.SIZES[el.value] || []).map((z, i) => `<option value="${i}" ${z[1] === k.w && z[2] === k.d && z[3] === k.h ? 'selected' : ''}>${z[0]} (${z[1]}×${z[2]}×${z[3]})</option>`).join(''); },
  size: (d, el) => { const z = (C.SIZES[ui.kind] || [])[+el.value]; if (!z || el.value === '') return; const f = el.form; f.w.value = z[1]; f.d.value = z[2]; f.h.value = z[3]; },
  fsize: (d, el) => { const it = S0().items.find((x) => x.id === ui.sel), z = it && (C.SIZES[it.kind] || [])[+el.value]; if (!z || el.value === '') return; commit((s) => { const t = s.items.find((x) => x.id === ui.sel); if (t) Object.assign(t, { w: z[1], d: z[2], h: z[3] }); }); },
  f: (d, el) => commit((s) => { const it = s.items.find((x) => x.id === ui.sel); if (!it) return; const num = ['w', 'd', 'h', 'z', 'x', 'y', 'rot'].includes(d.k);
    if (num) { const v = +el.value; if (!isFinite(v) || (['w', 'd', 'h'].includes(d.k) && v < 10)) return; it[d.k] = d.k === 'rot' ? ((Math.round(v) % 360) + 360) % 360 : Math.round(v); } else if (el.value) it[d.k] = el.value.slice(0, 30); else delete it[d.k]; }),
  ceil: (d, el) => { const v = +el.value; if (v >= 2000 && v <= 3500) commit((s) => { s.ceil = Math.round(v); }); },
  face: (d, el) => commit((s) => { s.face = el.value; }),
  surf: (d, el) => commit((s) => { const u = (s.surf[d.id] = s.surf[d.id] || {}); if (el.value) u[d.k] = el.value; else delete u[d.k]; }),
  allFloor: (d, el) => setAll('floor', el.value), allWall: (d, el) => setAll('wall', el.value),
};
function setAll(part, v) { if (!v) return; commit((s) => ROOMS.filter((r) => !r.wet).forEach((r) => { const u = (s.surf[r.id] = s.surf[r.id] || {}); if (v === '-') delete u[part]; else u[part] = v; })); }
const FORM = {
  addItem: (f) => { const k = C.KINDS[f.kind] || C.KINDS.box, r = ROOMS.find((x) => x.id === f.room) || ROOMS[0], c = center(r), id = ctx.uid(); ui.addRoom = r.id; ui.sel = id;
    const items = S0().items || [], it = { id, kind: f.kind, name: (f.name || '').trim().slice(0, 30), x: Math.round(c[0] / 10) * 10, y: Math.round(c[1] / 10) * 10, z: k.z || 0, w: Math.max(10, +f.w || k.w), d: Math.max(10, +f.d || k.d), h: Math.max(5, +f.h || k.h), rot: 0, by: ctx.ME() };
    // 빈 자리를 찾고, 벽에 두는 가구는 등을 벽에 붙인다. 붙였더니 다른 것과 겹치면 빈 자리에 그대로 둔다.
    const zones = DOORS.map((d) => d.zone), spot = C.freeSpot(r, it, items, piecesFull, zones); if (spot) Object.assign(it, spot); else ctx.toast('빈 자리가 없어 방 가운데에 놓았습니다. 끌어서 옮기세요');
    if (spot && !['rug', 'table', 'chair', 'box', 'coffee', 'lamp'].includes(f.kind)) { const p = C.wallSnap(it, piecesFull), t = p && Object.assign({}, it, { x: p.x, y: p.y, rot: p.rot });
      if (t && C.roomAt(ROOMS, t.x, t.y) === r && !C.collisions(items.concat([t]), piecesFull)[id] && !C.doorBlocks([t], DOORS)[id]) Object.assign(it, { x: t.x, y: t.y, rot: t.rot }); }
    commit((s) => s.items.push(it)); if (ui.mode === 'walk') faceItem(id);
  },
  saveLay: (f) => { const name = (f.name || '').trim().slice(0, 30); if (!name) return; const items = clone(S0().items || []);
    commit((s) => { s.layouts.push({ id: ctx.uid(), name, at: Date.now(), by: ctx.ME(), items }); }); ctx.toast(`배치안 「${name}」을 저장했습니다`); },
};
// 방 안에서 가구를 고르면 그쪽을 본다. 다른 방에 있으면 그 방으로 간다.
function faceItem(id) { const it = (S0().items || []).find((x) => x.id === id); if (!it) return; const r = C.roomAt(ROOMS, it.x, it.y);
  if (r && r !== C.roomAt(ROOMS, camP.position.x / MM, camP.position.z / MM)) { ui.walk = r.id; walkView(0); const sel = $('[data-sc="walk"]'); if (sel) sel.value = r.id; }
  lookAt(it.x * MM, Math.min(1.1, ((+it.z || 0) + it.h / 2) * MM), it.y * MM); invalidate(); }
function delPhoto(id) { ctx.PH.del(id).catch(() => {}); if (ctx.NET.on) fetch('api/photo/' + id, { method: 'DELETE', headers: ctx.NET.h() }).catch(() => {}); }

// ── 샘플창고 둘러보기 ──
const bj = { lists: {}, blobs: new Map(), type: '1', q: '', color: '', page: 1 };
async function bjBlob(url) { if (bj.blobs.has(url)) return bj.blobs.get(url);
  const p = fetch('api/mat/img?u=' + encodeURIComponent(url), { headers: ctx.NET.h() }).then((r) => { if (!r.ok) throw new Error('img ' + r.status); return r.blob(); });
  bj.blobs.set(url, p); p.catch(() => bj.blobs.delete(url)); return p; }
const blobUrls = new Map();
async function bjUrl(url) { if (!blobUrls.has(url)) blobUrls.set(url, bjBlob(url).then((b) => URL.createObjectURL(b))); return blobUrls.get(url); }
async function bjList(t) { if (!bj.lists[t]) bj.lists[t] = fetch('api/mat/list?type=' + t, { headers: ctx.NET.h() }).then((r) => { if (!r.ok) throw new Error('list'); return r.json(); }).then((j) => j.list); bj.lists[t].catch(() => delete bj.lists[t]); return bj.lists[t]; }
let io = null;
function lazyImgs(root) { if (!io) io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); bjUrl(e.target.dataset.bj).then((u) => (e.target.src = u)).catch(() => e.target.classList.add('err')); }), { rootMargin: '200px' });
  root.querySelectorAll('img[data-bj]').forEach((im) => io.observe(im)); }
async function openBrowser() {
  const box = $('.sim-modal'); box.innerHTML = `<div class="sim-ov"><div class="sim-ov-in"><div class="sim-ov-h"><b>샘플창고 자재</b><button class="btn small" data-s2="close">닫기</button></div>
    <div class="seg small">${Object.entries(C.TYPES).map(([k, l]) => `<button data-s2="btype" data-k="${k}" class="${bj.type === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <input class="search" data-s2i="q" placeholder="이름·브랜드·품번 검색" value="${esc(bj.q)}"><div class="sim-colors"></div><div class="sim-grid"><p class="empty">불러오는 중…</p></div></div></div>`;
  document.body.classList.add('modal'); renderGrid();
}
async function renderGrid() {
  const grid = $('.sim-grid'), cl = $('.sim-colors'); if (!grid) return; let list;
  try { list = await bjList(bj.type); } catch (e) { grid.innerHTML = '<p class="alert bad">샘플창고 목록을 불러오지 못했습니다. 잠시 뒤 다시 시도하세요.</p>'; return; }
  const colors = [...new Set(list.flatMap((x) => x.color || []))];
  cl.innerHTML = ['', ...colors].map((c) => `<button class="chip ${bj.color === c ? 'on' : ''}" data-s2="bcolor" data-k="${esc(c)}">${c || '전체'}</button>`).join('');
  const q = bj.q.trim().toLowerCase(), f = list.filter((x) => (!bj.color || (x.color || []).includes(bj.color)) && (!q || [x.name, x.brand, x.model, x.subCategory, x.sampleDisplayName].join(' ').toLowerCase().includes(q)));
  const shown = f.slice(0, bj.page * 24);
  grid.innerHTML = shown.length ? shown.map((x) => `<button class="sim-it" data-s2="bpick" data-id="${x.id}"><img data-bj="${esc(x.thumbnail)}" alt=""><b>${esc(x.name)}</b><small>${esc(x.brand)} · ${esc(x.model || '')}</small></button>`).join('')
    + (f.length > shown.length ? `<button class="btn wide" data-s2="bmore">더 보기 (${f.length - shown.length}개 남음)</button>` : '') : '<p class="empty">조건에 맞는 자재가 없습니다.</p>';
  lazyImgs(grid);
}
const ACT2 = {
  close: () => { $('.sim-modal').innerHTML = ''; document.body.classList.remove('modal'); edDispose(); },
  btype: (d) => { bj.type = d.k; bj.page = 1; bj.color = ''; host.querySelectorAll('[data-s2="btype"]').forEach((b) => b.classList.toggle('on', b.dataset.k === d.k)); renderGrid(); },
  bcolor: (d) => { bj.color = d.k; bj.page = 1; renderGrid(); }, bmore: () => { bj.page++; renderGrid(); },
  bpick: async (d) => { const it = (await bjList(bj.type)).find((x) => String(x.id) === d.id); if (it) openEditor({ bj: it }); },
};

// ── 자재 편집기 ──
let ed = null;
function edDispose() { if (ed && ed.pr) { ed.pr.R.dispose(); ed.pr = null; } if (ed && ed.raf) cancelAnimationFrame(ed.raf); ed = null; }
const IMG_KEYS = [['thumbnail', '대표'], ['subImage1', '사진 1'], ['subImage2', '사진 2'], ['subImage3', '사진 3'], ['mainVideoThumbnail', '샘플'], ['mfrImage1', '제조사']];
async function openEditor(o) {
  edDispose();
  const m = o.edit, it = o.bj || (m && m.bj) || null, pre = it ? C.presetFor(it) : { use: 'any', mode: 'cont', gloss: 0.3, bump: 0.3, pearl: 0, inner: [0, 0, 1, 1] };
  ed = { it, m, src: m ? m.src : it ? 'bj' : 'photo', imgKey: m ? m.imgKey : pre.img, crop: m ? m.crop : null, mode: m ? m.mode : pre.mode, realW: m ? m.realW : pre.realW || 0, unit: m ? Object.assign({}, m.unit) : pre.unit ? Object.assign({}, pre.unit) : { w: 600, l: 600 },
    gloss: m ? m.gloss : pre.gloss, bump: m ? m.bump : pre.bump, pearl: m ? m.pearl : pre.pearl, bright: m ? m.bright || 1 : 1, target: m ? m.target : null, use: m ? m.use : pre.use, pre, name: m ? m.name : it ? it.name : '', bmp: null, blob: null, cal: null };
  const box = $('.sim-modal'); document.body.classList.add('modal');
  const imgs = it ? IMG_KEYS.filter(([k]) => it[k]) : [];
  box.innerHTML = `<div class="sim-ov"><div class="sim-ov-in ed"><div class="sim-ov-h"><b>${esc(it ? `${it.brand} ${it.name}` : '내 사진으로 자재 만들기')}</b><button class="btn small" data-s2="close">닫기</button></div>
    ${it ? `<small class="muted">${esc([it.model, it.mainCategory, it.subCategory].filter(Boolean).join(' · '))}</small>` : ''}
    <div class="sim-src">${imgs.map(([k, l]) => `<button data-s3="img" data-k="${k}" class="${ed.imgKey === k ? 'on' : ''}">${l}</button>`).join('')}<label class="btn small">내 사진<input type="file" accept="image/*" data-s3f="own" hidden></label></div>
    <div class="sim-crop"><canvas class="ed-cv"></canvas><div class="ed-rect"><i class="h tl"></i><i class="h br"></i></div></div>
    <small class="muted ed-tip"></small>
    <div class="form2 ed-f"></div>
    <div class="ed-pv"><canvas></canvas><small class="muted">미리보기: 빛을 비스듬히 돌려 광택·요철을 보여 줍니다</small></div>
    <div class="card ed-cal"></div>
    <div class="sim-btns"><button class="btn primary wide" data-s3="save">자재 보관함에 담기</button></div></div></div>`;
  edFields(); edCal(); edPreviewInit();
  if (m && m.srcPhoto) { const u = await ctx.PH.url(m.srcPhoto); if (u) await edLoad(await (await fetch(u)).blob(), true); }
  else if (it) await edPickImg(ed.imgKey);
  else edTip('「내 사진」으로 자재 사진을 올리세요. 자재가 화면을 가득 채우게, 정면에서, 그늘 없이 찍은 사진이 좋습니다.');
}
const edTip = (t) => { const el = $('.ed-tip'); if (el) el.textContent = t; };
async function edPickImg(k) { if (!ed || !ed.it || !ed.it[k]) return; ed.imgKey = k; ed.src = 'bj'; ed.blobChanged = true; host.querySelectorAll('[data-s3="img"]').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); edTip('사진을 받는 중…');
  try { await edLoad(await bjBlob(ed.it[k]), false); } catch (e) { edTip('사진을 받지 못했습니다. 다른 사진을 골라 보세요.'); } }
async function edLoad(blob, keepCrop) {
  if (!ed) return; ed.blob = blob; ed.bmp = await createImageBitmap(blob);
  const cv = $('.ed-cv'), wrap = $('.sim-crop'), W = wrap.clientWidth || 320, k = Math.min(W / ed.bmp.width, 420 / ed.bmp.height); cv.width = Math.round(ed.bmp.width * k); cv.height = Math.round(ed.bmp.height * k);
  cv.getContext('2d').drawImage(ed.bmp, 0, 0, cv.width, cv.height);
  if (!keepCrop || !ed.crop) {
    // 배경 위 샘플을 찾아 자르고, 종류별로 클립·글씨가 없는 안쪽만 쓴다
    const sm = document.createElement('canvas'), s = Math.min(1, 256 / Math.max(ed.bmp.width, ed.bmp.height)); sm.width = Math.round(ed.bmp.width * s); sm.height = Math.round(ed.bmp.height * s);
    const sx = sm.getContext('2d'); sx.drawImage(ed.bmp, 0, 0, sm.width, sm.height); const ac = ed.pre.sheet ? C.autoCrop(sx.getImageData(0, 0, sm.width, sm.height).data, sm.width, sm.height) : { x: 0, y: 0, w: 1, h: 1, found: false };
    const inn = ed.src === 'bj' && ed.imgKey === ed.pre.img ? ed.pre.inner : [0.05, 0.05, 0.95, 0.95];
    ed.crop = ac.found ? { x: ac.x + ac.w * inn[0], y: ac.y + ac.h * inn[1], w: ac.w * (inn[2] - inn[0]), h: ac.h * (inn[3] - inn[1]) } : ed.src === 'bj' && !ed.pre.sheet ? { x: 0, y: 0, w: 1, h: 1 } : { x: 0.2, y: 0.2, w: 0.6, h: 0.6 };
    if (ed.mode === 'cont' && ed.src === 'bj' && ac.found && ed.pre.sheetW) ed.realW = Math.round(ed.pre.sheetW * (inn[2] - inn[0]));
    if (ed.mode !== 'cont' && ed.unit.fromAspect) { const a = (ed.crop.h * ed.bmp.height) / (ed.crop.w * ed.bmp.width); ed.unit.l = Math.round(ed.unit.w * Math.max(a, 1 / a)); }
    if (!ed.realW) ed.realW = 300;
    edTip(ac.found ? '샘플을 찾아 잘랐습니다. 사각형을 끌어 자재만 담기도록 맞추세요.' : '사각형을 끌어 자재만 담기도록 맞추세요.');
  }
  edRect(); edFields(); edPreview();
}
function edRect() { const r = $('.ed-rect'), cv = $('.ed-cv'); if (!r || !ed.crop) return; Object.assign(r.style, { left: `${cv.offsetLeft + ed.crop.x * cv.width}px`, top: `${cv.offsetTop + ed.crop.y * cv.height}px`, width: `${ed.crop.w * cv.width}px`, height: `${ed.crop.h * cv.height}px`, display: 'block' }); }
function edFields() {
  const f = $('.ed-f'); if (!f || !ed) return; const u = ed.unit;
  f.innerHTML = `<label class="full">이름<input data-s3c="name" value="${esc(ed.name)}"></label>
    <label>배치 방식<select data-s3c="mode"><option value="cont" ${ed.mode === 'cont' ? 'selected' : ''}>연속 무늬(벽지·필름·장판)</option><option value="plank" ${ed.mode === 'plank' ? 'selected' : ''}>판재(마루)</option><option value="tile" ${ed.mode === 'tile' ? 'selected' : ''}>타일·스톤</option></select></label>
    <label>쓰는 곳<select data-s3c="use">${[['floor', '바닥'], ['wall', '벽'], ['any', '어디든(가구·문 포함)']].map(([k, l]) => `<option value="${k}" ${ed.use === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${ed.mode === 'cont' ? `<label class="full">자른 영역의 실제 가로(mm)<input type="number" inputmode="numeric" data-s3c="realW" value="${Math.round(ed.realW)}"><small class="muted">샘플창고 샘플 시트는 A4(가로 210mm) 크기로 보고 계산했습니다. 실물을 받았다면 자로 재서 고치세요.</small></label>`
    : `<label>${ed.mode === 'plank' ? '판재' : '타일'} 한 장 가로(mm)<input type="number" inputmode="numeric" data-s3c="uw" value="${u.w}"></label><label>세로(mm)<input type="number" inputmode="numeric" data-s3c="ul" value="${u.l}"></label>
      <small class="muted full">사각형 안에 ${ed.mode === 'plank' ? '판재 한 장 전체' : '타일 한 장'}가 꼭 맞게 들어가야 합니다. 샘플창고 「사진 1」에 적힌 치수를 확인하세요.</small>`}
    <label class="full">광택 <small class="muted">무광 ↔ 유광</small><input type="range" min="0" max="100" value="${Math.round(ed.gloss * 100)}" data-s3c="gloss"></label>
    <label class="full">요철(질감 깊이)<input type="range" min="0" max="100" value="${Math.round(ed.bump * 100)}" data-s3c="bump"></label>
    ${ed.mode === 'cont' ? `<label class="full">펄(은은한 반짝임)<input type="range" min="0" max="100" value="${Math.round((ed.pearl || 0) * 100)}" data-s3c="pearl"></label>` : ''}
    ${ed.target ? '' : `<label class="full">밝기<input type="range" min="70" max="130" value="${Math.round(ed.bright * 100)}" data-s3c="bright"></label>`}`;
}
function edCal() {
  const el = $('.ed-cal'); if (!el || !ed) return; const c = ed.cal;
  el.innerHTML = `<h3>실물 보정 ${ed.target ? '<i class="tag pos">적용됨</i>' : ''}</h3><p class="muted">받은 샘플 옆에 흰 A4 종이를 두고, 낮의 창가에서 그늘 없이 위에서 찍어 올리세요. 종이를 기준으로 조명 색과 밝기를 상쇄해 샘플의 실제 색을 잽니다.</p>
    <label class="btn">실물 사진 올리기<input type="file" accept="image/*" data-s3f="cal" hidden></label>
    ${c ? `<div class="sim-cal"><canvas class="cal-cv"></canvas><small class="muted">${c.step === 'white' ? '① 사진에서 <b>흰 종이</b>를 누르세요' : c.step === 'sample' ? '② 이제 <b>샘플</b> 위를 누르세요' : '다시 누르면 처음부터 고릅니다'}</small></div>` : ''}
    ${ed.target ? `<div class="sim-sw"><span><i style="background:${hex(ed.target)}"></i>실물 색</span><button class="btn small ghost" data-s3="calOff">보정 해제</button>${c && c.step === 'done' ? '<button class="btn small" data-s3="calUse">이 사진의 무늬로 만들기</button>' : ''}</div>` : ''}`;
  if (c) { const cv = el.querySelector('.cal-cv'), W = el.clientWidth - 24 || 300, k = Math.min(W / c.bmp.width, 360 / c.bmp.height); cv.width = Math.round(c.bmp.width * k); cv.height = Math.round(c.bmp.height * k); const g = cv.getContext('2d'); g.drawImage(c.bmp, 0, 0, cv.width, cv.height);
    [['white', '#2f74d0'], ['sample', '#e5484d']].forEach(([k2, col]) => { if (c[k2]) { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(c[k2].x * cv.width, c[k2].y * cv.height, c.r * cv.width, 0, 7); g.stroke(); } }); }
}
const hex = (lin) => '#' + lin.map((v) => Math.round(C.l2s(v) * 255).toString(16).padStart(2, '0')).join('');
function avgLin(bmp, nx, ny, nr) { // 사진의 한 점 둘레 평균 색(선형)
  const s = Math.max(4, Math.round(nr * bmp.width)), cv = document.createElement('canvas'); cv.width = cv.height = 2 * s; const g = cv.getContext('2d'); g.drawImage(bmp, nx * bmp.width - s, ny * bmp.height - s, 2 * s, 2 * s, 0, 0, 2 * s, 2 * s);
  const d = g.getImageData(0, 0, 2 * s, 2 * s).data, m = [0, 0, 0]; let n = 0; for (let y = 0; y < 2 * s; y++) for (let x = 0; x < 2 * s; x++) { if ((x - s) ** 2 + (y - s) ** 2 > s * s) continue; const i = (y * 2 * s + x) * 4; m[0] += C.S2L[d[i]]; m[1] += C.S2L[d[i + 1]]; m[2] += C.S2L[d[i + 2]]; n++; }
  return m.map((v) => v / Math.max(1, n)); }
// 자른 영역 → 처리용 RGBA. scale: 1 저장용, 0.5 미리보기
function edSource(scale) {
  const b = ed.bmp, c = ed.crop, sx = c.x * b.width, sy = c.y * b.height, sw = c.w * b.width, sh = c.h * b.height; let ow, oh, rot = false, cols = 1, rows = 1;
  if (ed.mode === 'cont') { const k = Math.min(1, (1024 * scale) / Math.max(sw, sh)); ow = Math.max(8, Math.round(sw * k)); oh = Math.max(8, Math.round(sh * k)); }
  else { rot = sw > sh && ed.mode === 'plank'; cols = ed.mode === 'plank' ? 4 : 2; rows = ed.mode === 'plank' ? 1 : 2; const u = ed.unit, k = Math.min((1024 * scale) / (cols * u.w), ((ed.mode === 'plank' ? 2048 : 1024) * scale) / (rows * u.l)); ow = Math.max(4, Math.round(u.w * k)); oh = Math.max(4, Math.round(u.l * k)); }
  const cv = document.createElement('canvas'); cv.width = ow; cv.height = oh; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
  if (rot) { g.translate(ow, 0); g.rotate(Math.PI / 2); g.drawImage(b, sx, sy, sw, sh, 0, 0, oh, ow); } else g.drawImage(b, sx, sy, sw, sh, 0, 0, ow, oh);
  const pxPerMm = ed.mode === 'cont' ? ow / Math.max(1, ed.realW) : ow / ed.unit.w;
  return { rgba: g.getImageData(0, 0, ow, oh).data, w: ow, h: oh, cols, rows, groovePx: Math.max(1, (ed.mode === 'plank' ? 1.6 : 2.2) * pxPerMm) };
}
function edParams(src) { return { mode: ed.mode, gloss: ed.gloss, bump: ed.bump, pearl: ed.pearl, target: ed.target, bright: ed.bright, cols: src.cols, rows: src.rows, groovePx: src.groovePx, seed: 7 }; }
function tileMm() { if (ed.mode === 'cont') { const a = (ed.crop.h * ed.bmp.height) / (ed.crop.w * ed.bmp.width); return [ed.realW, ed.realW * a]; } return ed.mode === 'plank' ? [ed.unit.w * 4, ed.unit.l] : [ed.unit.w * 2, ed.unit.l * 2]; }
function toCanvas(px, w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); return cv; }
const toBlob = (cv, q) => new Promise((r) => cv.toBlob(r, 'image/jpeg', q || 0.9));
// 미리보기: 같은 지도를 작은 패널에 입히고 빛을 돌린다
function edPreviewInit() {
  const cv = host.querySelector('.ed-pv canvas'); if (!cv) return; const w = cv.parentElement.clientWidth || 320, h = 190;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(w, h); r.toneMapping = T.NeutralToneMapping; r.outputColorSpace = T.SRGBColorSpace;
  const sc = new T.Scene(); sc.background = new T.Color('#e9e7e3'); const pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.35;
  const cm = new T.PerspectiveCamera(35, w / h, 0.01, 10); cm.position.set(0, 0.42, 0.62); cm.lookAt(0, 0, 0);
  const mat = new T.MeshPhysicalMaterial({ color: 0xcccccc, roughness: 0.6 }), pl = new T.Mesh(new T.PlaneGeometry(0.6, 0.6), mat); pl.rotation.x = -Math.PI / 2; sc.add(pl);
  const L = new T.PointLight(0xffffff, 1.4, 0, 1.2); sc.add(L); sc.add(new T.AmbientLight(0xffffff, 0.25));
  ed.pr = { R: r, sc, cm, mat, L, t0: performance.now() };
  const loop = () => { if (!ed || !ed.pr) return; const t = (performance.now() - ed.pr.t0) / 1000; L.position.set(Math.cos(t * 0.8) * 0.5, 0.18, Math.sin(t * 0.8) * 0.5); r.render(sc, cm); ed.raf = requestAnimationFrame(loop); }; loop();
}
let pvTimer = 0;
function edPreview() { clearTimeout(pvTimer); pvTimer = setTimeout(() => { if (!ed || !ed.bmp || !ed.pr) return; const s = edSource(0.5), mp = C.buildMaps(s.rgba, s.w, s.h, edParams(s)), tm = tileMm();
  const mk = (px, srgb) => { const t = new T.CanvasTexture(toCanvas(px, mp.w, mp.h)); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(0.6 / (tm[0] * MM), 0.6 / (tm[1] * MM)); t.anisotropy = 8; return t; };
  const mat = ed.pr.mat; ['map', 'normalMap', 'roughnessMap'].forEach((k) => mat[k] && mat[k].dispose()); mat.map = mk(mp.base, true); mat.normalMap = mk(mp.normal, false); mat.roughnessMap = mk(mp.rough, false); mat.roughness = 1; mat.color.set('#ffffff');
  mat.sheen = ed.mode === 'cont' && ed.pearl ? 0.25 + 0.6 * ed.pearl : 0; mat.sheenColor = new T.Color('#ffffff'); mat.sheenRoughness = 0.3; mat.needsUpdate = true; }, 250); }
async function edSave() {
  if (!ed || !ed.bmp) return ctx.toast('먼저 사진을 고르세요');
  const btn = host.querySelector('[data-s3="save"]'); btn.disabled = true; btn.textContent = '만드는 중…';
  try {
    await new Promise((r) => setTimeout(r, 30));
    const s = edSource(1), mp = C.buildMaps(s.rgba, s.w, s.h, edParams(s)), id = (ed.m && ed.m.id) || ctx.uid(), put = async (cv, q) => { const b = await toBlob(cv, q), pid = ctx.uid(); await ctx.PH.put(pid, b); await ctx.PH.up(pid, b); return pid; };
    const maps = { base: await put(toCanvas(mp.base, mp.w, mp.h), 0.9), normal: await put(toCanvas(mp.normal, mp.w, mp.h), 0.92), rough: await put(toCanvas(mp.rough, mp.w, mp.h), 0.9) };
    let srcPhoto = ed.m && ed.m.srcPhoto;
    if (!srcPhoto || ed.blobChanged) { const k = Math.min(1, 2048 / Math.max(ed.bmp.width, ed.bmp.height)), cv = document.createElement('canvas'); cv.width = Math.round(ed.bmp.width * k); cv.height = Math.round(ed.bmp.height * k); cv.getContext('2d').drawImage(ed.bmp, 0, 0, cv.width, cv.height); srcPhoto = await put(cv, 0.88); }
    const old = ed.m ? [ed.m.maps.base, ed.m.maps.normal, ed.m.maps.rough].concat(ed.m.srcPhoto !== srcPhoto ? [ed.m.srcPhoto] : []) : [];
    const it = ed.it, rec = { id, name: (ed.name || (it && it.name) || '내 자재').slice(0, 40), brand: it ? it.brand : '', model: it ? it.model : '', type: it ? it.type : 0, src: ed.src, imgKey: ed.imgKey || '', bj: it ? { id: it.id, type: it.type, brand: it.brand, name: it.name, model: it.model, mainCategory: it.mainCategory, subCategory: it.subCategory, texture: it.texture, hasPearl: it.hasPearl, [ed.imgKey]: it[ed.imgKey] } : null,
      srcPhoto, crop: ed.crop, mode: ed.mode, realW: ed.realW, unit: ed.unit, gloss: ed.gloss, bump: ed.bump, pearl: ed.mode === 'cont' ? ed.pearl || 0 : 0, bright: ed.bright, target: ed.target || null, use: ed.use,
      maps, tile: tileMm(), swatch: hex(mp.mean), rough0: mp.rough0, by: ctx.ME(), at: Date.now() };
    if (it) IMG_KEYS.forEach(([k]) => { if (it[k]) rec.bj[k] = it[k]; });
    commit((x) => { x.mats[id] = rec; }); old.forEach(delPhoto);
    ctx.toast(`「${rec.name}」을 자재 보관함에 담았습니다`); ACT2.close(); ui.tab = 'surf'; shell(); attachCanvas(); panel();
  } catch (e) { console.error(e); ctx.toast('자재를 만들지 못했습니다'); btn.disabled = false; btn.textContent = '자재 보관함에 담기'; }
}
const ACT3 = {
  img: (d) => edPickImg(d.k), save: () => edSave(),
  calOff: () => { ed.target = null; ed.cal = null; edCal(); edFields(); edPreview(); },
  calUse: () => { const c = ed.cal; if (!c) return; ed.src = 'photo'; ed.bmp = c.bmp; ed.blob = c.blob; ed.blobChanged = true; ed.crop = { x: Math.max(0, c.sample.x - 0.15), y: Math.max(0, c.sample.y - 0.15), w: 0.3, h: 0.3 }; ed.pre = Object.assign({}, ed.pre, { sheet: false });
    edLoad(c.blob, true).then(() => edTip('사각형을 샘플 위에 맞추고, 자른 영역의 실제 가로(mm)를 자로 재서 넣으세요.')); },
};
// 자르기 사각형 끌기
function cropPointer(e) {
  const r = e.target.closest('.ed-rect'); if (!r || !ed || !ed.crop) return; e.preventDefault(); const cv = $('.ed-cv'), h = e.target.classList.contains('h') ? (e.target.classList.contains('tl') ? 'tl' : 'br') : 'move', s = Object.assign({}, ed.crop), x0 = e.clientX, y0 = e.clientY;
  r.setPointerCapture(e.pointerId);
  const mv = (ev) => { const dx = (ev.clientX - x0) / cv.width, dy = (ev.clientY - y0) / cv.height, c = ed.crop;
    if (h === 'move') { c.x = Math.min(1 - s.w, Math.max(0, s.x + dx)); c.y = Math.min(1 - s.h, Math.max(0, s.y + dy)); }
    else if (h === 'br') { c.w = Math.min(1 - s.x, Math.max(0.03, s.w + dx)); c.h = Math.min(1 - s.y, Math.max(0.03, s.h + dy)); }
    else { const nx = Math.min(s.x + s.w - 0.03, Math.max(0, s.x + dx)), ny = Math.min(s.y + s.h - 0.03, Math.max(0, s.y + dy)); c.w = s.w + s.x - nx; c.h = s.h + s.y - ny; c.x = nx; c.y = ny; }
    edRect(); };
  const up = () => { r.removeEventListener('pointermove', mv); r.removeEventListener('pointerup', up); r.removeEventListener('pointercancel', up);
    if (ed.mode !== 'cont' && ed.unit.fromAspect) { const a = (ed.crop.h * ed.bmp.height) / (ed.crop.w * ed.bmp.width); ed.unit.l = Math.round(ed.unit.w * Math.max(a, 1 / a)); edFields(); } edPreview(); };
  r.addEventListener('pointermove', mv); r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up);
}
function calTap(e) {
  const cv = e.target.closest('.cal-cv'); if (!cv || !ed || !ed.cal) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, c = ed.cal;
  if (c.step === 'white') { c.white = { x, y }; c.step = 'sample'; }
  else if (c.step === 'sample') { c.sample = { x, y }; c.step = 'done'; ed.target = C.calibTarget(avgLin(c.bmp, x, y, c.r), avgLin(c.bmp, c.white.x, c.white.y, c.r)); }
  else { c.white = { x, y }; c.sample = null; c.step = 'sample'; ed.target = null; }
  edCal(); edFields(); edPreview();
}

// ── 연결 ──
function onClick(e) {
  const a = e.target.closest('[data-s]'); if (a && host.contains(a) && ACT[a.dataset.s]) { e.preventDefault(); return ACT[a.dataset.s](a.dataset, a, e); }
  const b = e.target.closest('[data-s2]'); if (b && ACT2[b.dataset.s2]) return ACT2[b.dataset.s2](b.dataset, b);
  const c = e.target.closest('[data-s3]'); if (c && ACT3[c.dataset.s3]) return ACT3[c.dataset.s3](c.dataset, c);
  if (e.target.closest('.cal-cv')) calTap(e);
}
function onChange(e) {
  const a = e.target.closest('[data-sc]'); if (a && CHG[a.dataset.sc]) return CHG[a.dataset.sc](a.dataset, a);
  const f = e.target.closest('[data-s3f]'); if (f && f.files[0] && ed) { const file = f.files[0]; f.value = '';
    if (f.dataset.s3f === 'own') { ed.src = 'photo'; ed.imgKey = ''; ed.blobChanged = true; ed.pre = Object.assign({}, ed.pre, { sheet: false }); host.querySelectorAll('[data-s3="img"]').forEach((x) => x.classList.remove('on')); edLoad(file, false); }
    else createImageBitmap(file).then((bmp) => { ed.cal = { bmp, blob: file, step: 'white', r: 0.025 }; edCal(); }).catch(() => ctx.toast('사진을 읽을 수 없습니다')); return; }
  const g = e.target.closest('[data-s3c]'); if (g && ed) edSet(g);
}
function edSet(g) {
  const k = g.dataset.s3c, v = g.value;
  if (k === 'name') ed.name = v; else if (k === 'use') ed.use = v;
  else if (k === 'mode') { ed.mode = v; if (v !== 'cont' && !ed.unit.w) ed.unit = { w: 600, l: 600 }; edFields(); }
  else if (k === 'realW') ed.realW = Math.max(10, +v || 10);
  else if (k === 'uw') { ed.unit.w = Math.max(10, +v || 10); ed.unit.fromAspect = false; } else if (k === 'ul') { ed.unit.l = Math.max(10, +v || 10); ed.unit.fromAspect = false; }
  else if (['gloss', 'bump', 'pearl'].includes(k)) ed[k] = +v / 100; else if (k === 'bright') ed.bright = +v / 100;
  edPreview();
}
function onInput(e) {
  const a = e.target.closest('[data-si]'); if (a && a.dataset.si === 'time') { ui.time = +a.value; const l = a.closest('label'); if (l) l.firstChild.textContent = `햇빛 ${ui.time}시`; placeSun(); if (pt && ptOn) pt.updateLights(); invalidate(); return; }
  const b = e.target.closest('[data-s2i]'); if (b) { bj.q = b.value; bj.page = 1; clearTimeout(onInput.t); onInput.t = setTimeout(renderGrid, 200); return; }
  const g = e.target.closest('input[type=range][data-s3c]'); if (g && ed) edSet(g);
}
function onSubmit(e) { const f = e.target.closest('[data-sf]'); if (!f || !host.contains(f)) return; e.preventDefault(); FORM[f.dataset.sf](Object.fromEntries(new FormData(f))); }
function attachCanvas() { const v = $('.sim-view'); if (v && R.domElement.parentElement !== v) v.prepend(R.domElement); resize(); }
function resize() { const v = $('.sim-view'); if (!v || !R) return; const w = v.clientWidth, h = v.clientHeight; R.setSize(w, h, false); R.domElement.style.width = w + 'px'; R.domElement.style.height = h + 'px'; camP.aspect = w / Math.max(1, h); camP.updateProjectionMatrix(); if (ui.mode === 'walk') walkFov(); fitOrtho(); invalidate(); }

function init() {
  R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  R.domElement.className = 'sim-cv';
  scene = new T.Scene(); scene.background = new T.Color('#dfe6ec'); const pm = new T.PMREMGenerator(R); pmremEnv = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; scene.environment = pmremEnv; scene.environmentIntensity = 0.45;
  hemi = new T.HemisphereLight(0xffffff, 0xd9d1c6, 0.55); scene.add(hemi);
  sun = new T.DirectionalLight(0xfff4e5, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  lamp = new T.PointLight(0xfff0dc, 0, 0, 2); scene.add(lamp); // 천장등(방 안에서만 켬)
  ground = new T.Mesh(new T.PlaneGeometry(60, 60), M.ground()); ground.rotation.x = -Math.PI / 2; ground.position.set(5.35, -0.02, 4.2); ground.receiveShadow = true; scene.add(ground);
  camP = new T.PerspectiveCamera(45, 1, 0.05, 200); camO = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 100);
  R.domElement.addEventListener('pointerdown', onDown, { capture: true }); R.domElement.addEventListener('pointermove', onMove); R.domElement.addEventListener('pointerup', onUp); R.domElement.addEventListener('pointercancel', onUp);
  R.domElement.addEventListener('wheel', (e) => { if (ui.mode !== 'walk') return; e.preventDefault(); ui.hfov = clamp(ui.hfov + e.deltaY * 0.04, 45, 100); walkFov(); invalidate(); }, { passive: false });
  R.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ctx.toast('3D 화면을 다시 그리는 중입니다'); });
  host.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('.sim-rh')) rotDown(e); });
  host.addEventListener('pointermove', (e) => { if (rotg) rotMove(e); }); host.addEventListener('pointerup', () => { if (rotg) rotUp(); }); host.addEventListener('pointercancel', () => { if (rotg) rotUp(); });
  window.addEventListener('keydown', onKey);
  host.addEventListener('toggle', (e) => { const d = e.target; if (d.matches && d.matches('details[data-room]')) ui.open[d.dataset.room] = d.open; }, true);
  host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('input', onInput); host.addEventListener('submit', onSubmit); host.addEventListener('pointerdown', cropPointer);
  ro = new ResizeObserver(() => resize()); ro.observe(host);
}

// app.js에서 부르는 함수
export function show(el, c) {
  ctx = c; if (host === el && !host.hidden && R) return update();
  if (host !== el) { host = el; init(); }
  host.hidden = false; shell(); attachCanvas(); if (!controls) setMode(ui.mode); else rebuild(true); panel(); invalidate();
}
export function hide() { if (!host) return; if (ptOn) stopPT(); host.hidden = true; ACT2.close(); }
export function update() { // 다른 기기에서 바뀐 내용 반영. 입력 중인 칸이 있으면 패널은 그대로 둔다.
  if (!host || host.hidden || !R) return; rebuild(); const f = document.activeElement; if (!(f && /INPUT|SELECT|TEXTAREA/.test(f.tagName) && f.closest('.sim-panel'))) panel(); }
// 시안용 장면 찍기: 방마다 「방 안에서」 시점 n개를 고해상도로 찍어 JPEG로 돌려준다. 3D 화면을 연 적이 없어도 된다.
// rooms: 방 id 목록, per: 방마다 장수. 결과 { 방id: [Blob] }. 끝나면 원래 화면 상태로 되돌린다.
export async function capture(el, c, rooms, per, onStep) {
  ctx = c; if (ptOn) stopPT();
  if (!R) { host = el; init(); shell(); attachCanvas(); }
  const prev = { mode: ui.mode, walk: ui.walk, vp: ui.vp, sel: ui.sel, hfov: ui.hfov }, pr = R.getPixelRatio(), W = 1440, H = 960;
  ui.sel = null; ui.hfov = 80; setMode('walk'); rebuild(true);
  await Promise.allSettled([...texCache.values()]); await new Promise((r) => setTimeout(r, 120)); // 자재 사진이 다 올라올 때까지
  R.setPixelRatio(1); R.setSize(W, H, false); camP.aspect = W / H; walkFov();
  const out = {}, items = S0().items || []; let k = 0;
  try {
    for (const id of rooms) {
      const r = ROOMS.find((x) => x.id === id); if (!r) continue; ui.walk = id; out[id] = [];
      // 4.5㎡보다 작은 공간은 안에 서면 벽·바닥만 보여서 옆 공간에서 들여다본 장면을 쓴다
      const out2 = r.area < 4.5 ? C.outsideViews(r, OPEN, ROOMS, items) : [], vps = (out2.length ? out2 : C.viewpoints(r, OPEN, items)).slice(0, per); // 작은 공간은 들여다본 장면만
      for (const v of vps) { anim = null; camP.position.set(v.x * MM, EYE, v.y * MM); lookAt(v.tx * MM, 1.0, v.ty * MM); placeLamp(); R.render(scene, camP); out[id].push(await new Promise((ok) => R.domElement.toBlob(ok, 'image/jpeg', 0.88))); if (onStep) onStep(++k); }
    }
  } finally { Object.assign(ui, prev); R.setPixelRatio(pr); setMode(prev.mode); resize(); }
  return out;
}

// ── 디자인 제안 적용 ──
const MATV = 3; // 자동 자재 만드는 방식 판(벽지 사진 고르기·A4 흰 종이 보정)
// 샘플창고 제품 하나를 화면 없이 자재로 만든다(편집기와 같은 계산: 샘플 찾기 → 자르기 → 조명 걷기 → 반복 무늬·요철·광택 지도)
async function matFromBj(it, name) {
  const pre = C.presetFor(it), key = it[pre.img] ? pre.img : 'thumbnail', blob = await bjBlob(it[key]), bmp = await createImageBitmap(blob);
  ed = { it, m: null, src: 'bj', imgKey: key, mode: pre.mode, realW: pre.realW || 0, unit: pre.unit ? Object.assign({}, pre.unit) : { w: 600, l: 600 }, gloss: pre.gloss, bump: pre.bump, pearl: pre.pearl, bright: 1, target: null, use: pre.use, pre, name: name || it.name, bmp, blob };
  try {
    const sm = document.createElement('canvas'), k = Math.min(1, 256 / Math.max(bmp.width, bmp.height)); sm.width = Math.round(bmp.width * k); sm.height = Math.round(bmp.height * k); const sx = sm.getContext('2d'); sx.drawImage(bmp, 0, 0, sm.width, sm.height);
    const ac = pre.sheet ? C.autoCrop(sx.getImageData(0, 0, sm.width, sm.height).data, sm.width, sm.height) : { found: false }, inn = key === pre.img ? pre.inner : [0.05, 0.05, 0.95, 0.95];
    ed.crop = pre.fixed && key === pre.img ? Object.assign({}, pre.fixed) : ac.found ? { x: ac.x + ac.w * inn[0], y: ac.y + ac.h * inn[1], w: ac.w * (inn[2] - inn[0]), h: ac.h * (inn[3] - inn[1]) } : pre.sheet ? { x: 0.2, y: 0.2, w: 0.6, h: 0.6 } : { x: 0, y: 0, w: 1, h: 1 };
    if (pre.fixed && key === pre.img && pre.imgW) ed.realW = Math.round(pre.imgW * pre.fixed.w);
    else if (ed.mode === 'cont' && ac.found && pre.sheetW) ed.realW = Math.round(pre.sheetW * (inn[2] - inn[0]));
    // A4 백색 용지 위 견본: 견본 위쪽 종이 띠를 흰색 기준으로 삼아 색을 맞춘다(앱의 「실물 보정」과 같은 계산)
    if (pre.paper && ac.found && ac.y > 0.06) { const d = sx.getImageData(0, 0, sm.width, sm.height).data, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const avg = (x0, y0, x1, y1) => { const a = [0, 0, 0]; let n = 0; for (let y = Math.round(y0 * sm.height); y < Math.round(y1 * sm.height); y++) for (let x = Math.round(x0 * sm.width); x < Math.round(x1 * sm.width); x++) { const i = (y * sm.width + x) * 4; a[0] += lin(d[i]); a[1] += lin(d[i + 1]); a[2] += lin(d[i + 2]); n++; } return a.map((v) => v / Math.max(1, n)); };
      const yA = ac.y + ac.h * 0.15, yB = ac.y + ac.h * 0.6, L = ac.x > 0.06 ? avg(ac.x - 0.05, yA, ac.x - 0.015, yB) : [0, 0, 0], Rr = ac.x + ac.w < 0.94 ? avg(ac.x + ac.w + 0.015, yA, ac.x + ac.w + 0.05, yB) : [0, 0, 0]; // 글자 없는 견본 좌우 종이
      const lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, white = lum(L) >= lum(Rr) ? L : Rr, samp = avg(ed.crop.x, ed.crop.y, ed.crop.x + ed.crop.w, ed.crop.y + ed.crop.h);
      if (Math.min(...white) > 0.25) ed.target = C.calibTarget(samp, white).map((v) => Math.min(0.88, v)); }
    if (ed.mode !== 'cont' && ed.unit.fromAspect) { const a = (ed.crop.h * bmp.height) / (ed.crop.w * bmp.width); ed.unit.l = Math.round(ed.unit.w * Math.max(a, 1 / a)); }
    if (!ed.realW) ed.realW = 300;
    const src = edSource(1), mp = C.buildMaps(src.rgba, src.w, src.h, edParams(src)), tile = tileMm();
    const rec = await saveMaps(mp, { v: MATV, target: ed.target || null, name: (name || it.name).slice(0, 40), brand: it.brand || '', model: it.model || '', type: it.type, src: 'bj', imgKey: key, crop: ed.crop, mode: ed.mode, realW: ed.realW, unit: ed.unit, gloss: ed.gloss, bump: ed.bump, pearl: ed.mode === 'cont' ? ed.pearl || 0 : 0, bright: 1, use: pre.use, tile,
      bj: Object.assign({ id: it.id, type: it.type, brand: it.brand, name: it.name, model: it.model, mainCategory: it.mainCategory, subCategory: it.subCategory }, Object.fromEntries(IMG_KEYS.filter(([k2]) => it[k2]).map(([k2]) => [k2, it[k2]]))) });
    return rec;
  } finally { ed = null; }
}
async function saveMaps(mp, rec) {
  const put = async (px, q) => { const b = await toBlob(toCanvas(px, mp.w, mp.h), q), id = ctx.uid(); await ctx.PH.put(id, b); await ctx.PH.up(id, b); return id; };
  return Object.assign({ id: ctx.uid(), maps: { base: await put(mp.base, 0.9), normal: await put(mp.normal, 0.92), rough: await put(mp.rough, 0.9) }, swatch: hex(mp.mean), rough0: mp.rough0, by: ctx.ME(), at: Date.now() }, rec);
}
// 타일은 제품 사진 대신 사양(크기·색·광택·결)으로 만든다(polished: 광택 포세린 — 요철은 줄눈만): 타일 한 장의 잔잔한 얼룩(+ 대리석 결)에 줄눈을 넣어 2×2장 반복
async function matFromTile(t) {
  const k = Math.min(512 / t.w, 512 / t.l), W = Math.max(16, Math.round(t.w * k)), H = Math.max(16, Math.round(t.l * k)), px = new Uint8ClampedArray(W * H * 4), base = new T.Color(t.color);
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), grid = [...Array(17 * 17)].map(rnd), noise = (x, y) => { const gx = (x / W) * 16, gy = (y / H) * 16, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, a = grid[iy * 17 + ix], b = grid[iy * 17 + ix + 1], c = grid[(iy + 1) * 17 + ix], d = grid[(iy + 1) * 17 + ix + 1]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = (noise(x, y) - 0.5) * 0.07 + (rnd() - 0.5) * 0.025;
    if (t.vein) v += Math.pow(Math.abs(Math.sin((x * 0.006 + y * 0.011 + noise(x * 2 % W, y * 2 % H) * 3) * Math.PI)), 24) * 0.09;
    const i = (y * W + x) * 4; px[i] = Math.round(base.r * 255 * (1 + v)); px[i + 1] = Math.round(base.g * 255 * (1 + v)); px[i + 2] = Math.round(base.b * 255 * (1 + v)); px[i + 3] = 255; }
  const mp = C.buildMaps(px, W, H, { mode: 'tile', cols: 2, rows: 2, groovePx: Math.max(1.5, 2.5 * k), gloss: t.gloss, bump: t.polished ? -0.21 : t.bump, pearl: 0, bright: 1, seed: 5, delight: false });
  return saveMaps(mp, { name: t.name.slice(0, 40), brand: '사양(타일)', model: `${t.w}×${t.l}`, type: 0, src: 'spec', mode: 'tile', unit: { w: t.w, l: t.l }, use: 'any', tile: [t.w * 2, t.l * 2], spec: t });
}
const near = (a, b) => { const x = new T.Color(a), y = new T.Color(b); return Math.abs(x.r - y.r) + Math.abs(x.g - y.g) + Math.abs(x.b - y.b) < 0.12; };
// 한 안을 지금 집에 적용: 결정 항목, 바닥·벽·포인트 벽·타일·문 필름, 가구 배치. 이미 담긴 같은 제품 자재는 다시 만들지 않는다.
// 지금 배치는 「적용 전」 배치안으로 저장해 두어 언제든 되돌릴 수 있다.
export async function applyConcept(el, c, K, onStep) {
  ctx = c; const step = (t) => onStep && onStep(t), mats = Object.assign({}, S0().mats || {}), have = (bjId) => Object.values(mats).find((m) => m.bj && +m.bj.id === +bjId && m.v === MATV); // 만드는 방식이 바뀌면 다시 만든다
  const lists = {}, findItem = async (bjId) => { for (const t of ['4', '2', '1', '5']) { lists[t] = lists[t] || (await bjList(t)); const it = lists[t].find((x) => +x.id === +bjId); if (it) return it; } return null; };
  const made = {};
  for (const [key, p] of Object.entries(K.products || {})) { step(`자재 준비: ${p.label}`); const ex = have(p.bj); if (ex) { made[key] = ex; continue; }
    const it = await findItem(p.bj); if (!it) throw new Error('샘플창고에서 제품을 찾지 못했습니다: ' + p.label); const rec = await matFromBj(it); mats[rec.id] = rec; made[key] = rec; }
  // 타일은 사양이 같을 때만 이미 만든 것을 다시 쓴다
  for (const [key, t] of Object.entries(K.tiles || {})) { step(`타일 만들기: ${t.name}`); const ex = Object.values(mats).find((m) => m.src === 'spec' && JSON.stringify(m.spec) === JSON.stringify(t)); if (ex) { made[key] = ex; continue; } const rec = await matFromTile(t); mats[rec.id] = rec; made[key] = rec; }
  step('배치·자재 적용');
  const surf = {}, dry = ROOMS.filter((r) => !r.wet && !/balc|store/.test(r.id));
  dry.forEach((r) => (surf[r.id] = { floor: made.floor.id, wall: made.wall.id }));
  if (made.bathFloor) surf.r_bath = { floor: made.bathFloor.id, wall: made.bathWall.id };
  if (made.entFloor) surf.r_ent = Object.assign(surf.r_ent || {}, { floor: made.entFloor.id });
  if (made.balcFloor) surf.r_balc = { floor: made.balcFloor.id };
  if (made.accent) Object.entries(K.accent || {}).forEach(([rid, side]) => Object.assign((surf[rid] = surf[rid] || {}), { acc: made.accent.id, accSide: side }));
  const film = made.film, filmHex = film && film.swatch, today = new Date().toLocaleDateString('ko-KR');
  const items = K.items.map((it) => { const x = Object.assign({ id: ctx.uid(), by: ctx.ME() }, JSON.parse(JSON.stringify(it)));
    if (film && ['kitchen', 'wardrobe', 'cabinet', 'tvstand', 'shelf'].includes(x.kind) && x.color && (near(x.color, filmHex) || near(x.color, (K.palette.find((q) => /오크|월넛|티크|화이트/.test(q[0])) || [])[1] || '#000'))) x.mat = film.id;
    return x; });
  ctx.commit(() => { const st = ctx.state, sm = sim();
    if ((sm.items || []).length) sm.layouts.push({ id: ctx.uid(), name: `적용 전 (${today})`, at: Date.now(), by: ctx.ME(), items: JSON.parse(JSON.stringify(sm.items)) });
    sm.mats = mats; sm.surf = surf; sm.items = items; sm.doorMat = (made.doorFilm || made.film || {}).id || null; sm.concept = K.id;
    sm.layouts.push({ id: ctx.uid(), name: K.title, at: Date.now(), by: ctx.ME(), items: JSON.parse(JSON.stringify(items)) });
    Object.entries(K.decisions).forEach(([id, o]) => (st.decisions[id] = { choice: o, ok: false, by: ctx.ME() }));
  });
  ui.time = K.sunTime || ui.time; ui.sel = null; if (R && host && !host.hidden) { rebuild(true); panel(); }
  return { mats: Object.keys(made).length, items: items.length };
}

// ── 실사 렌더(서버의 Blender Cycles) ──
// 지금 집·가구·자재(사진에서 만든 PBR 지도 그대로)를 glb로 내보내고, 카메라·해·바깥 창(포털)·천장등은 따로 적는다.
// view: { pos:[x,y], tgt:[x,y], eye(mm), th(바라보는 높이 mm), hfov }  o: { w, h, samples, lamps(저녁), time }
export async function exportRender(el, c, view, o) {
  ctx = c; o = o || {}; if (ptOn) stopPT(); if (!R) { host = el; init(); shell(); attachCanvas(); }
  const prev = { mode: ui.mode, sel: ui.sel, time: ui.time }; ui.sel = null; if (o.time) ui.time = o.time;
  try {
    setMode('walk'); rebuild(true); await Promise.allSettled([...texCache.values()]);
    const root = new T.Group();
    for (const g of [shellG, furnG]) { const cl = g.clone(true), drop = []; cl.traverse((x) => { if (x.userData.glass || x.userData.cs || x.isLineSegments) drop.push(x); }); drop.forEach((x) => x.parent && x.parent.remove(x)); root.add(cl); }
    root.traverse((x) => { if (x.material) [].concat(x.material).forEach((m) => ['map', 'normalMap', 'roughnessMap'].forEach((k) => { if (m[k]) m[k].userData.mimeType = 'image/jpeg'; })); });
    const glb = await new T.GLTFExporter().parseAsync(root, { binary: true, maxTextureSize: 2048 });
    const H = (+S0().ceil || C.CEIL) * MM, eye = (view.eye || 1350) * MM, th = (view.th || 1150) * MM, w = o.w || 1350, h = o.h || 900, hf = ((view.hfov || 74) * Math.PI) / 180;
    const fov = (2 * Math.atan(Math.tan(hf / 2) / (w / h)) * 180) / Math.PI, s = sunDir();
    const windows = OPEN.filter((x) => x.kind === 'window' || x.kind === 'slide').map((x) => { const m = (x.a0 + x.a1) / 2, px = x.axis === 'h' ? m : x.c, py = x.axis === 'h' ? x.c : m, d = x.axis === 'h' ? [0, 1] : [1, 0];
      const a = C.roomAt(ROOMS, px + d[0] * 300, py + d[1] * 300), b = C.roomAt(ROOMS, px - d[0] * 300, py - d[1] * 300); if (!!a === !!b) return null; const sg = a ? 1 : -1;
      return { c: [px * MM, ((x.b + x.t) / 2) * MM, py * MM], w: (x.a1 - x.a0) * MM, h: (x.t - x.b) * MM, n: [d[0] * sg, 0, d[1] * sg] }; }).filter(Boolean);
    // 천장등: 낮에는 은은하게, 창이 없는 공간(욕실·복도·현관)은 실제처럼 밝게 켠다
    const inner = new Set(['r_bath', 'r_hall', 'r_ent']);
    const lamps = ROOMS.filter((r) => !/balc|store/.test(r.id)).map((r) => { const cc = center(r), k = Math.max(0.6, Math.min(2, r.area / 10)); return { c: [cc[0] * MM, H - 0.02, cc[1] * MM], s: r.area > 12 ? 0.9 : 0.5, e: (inner.has(r.id) ? 70 : o.lamps ? 90 : 16) * k }; });
    const params = { cam: [view.pos[0] * MM, eye, view.pos[1] * MM], tgt: [view.tgt[0] * MM, th, view.tgt[1] * MM], fov, w, h, samples: o.samples || 112, sun: [s.x, s.y, s.z], windows, lamps,
      exposure: o.exposure ?? (o.lamps ? 0.6 : 1.0), sky: o.lamps ? 0.06 : 0.35, sunPower: o.lamps ? 0 : 3.2, straight: true, threads: 3 };
    return { glb, params };
  } finally { Object.assign(ui, prev); setMode(prev.mode); }
}
const b64u = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// 렌더 요청 → 끝날 때까지 기다림(onStep 진행). 결과 사진 id를 돌려준다.
export async function requestRender(el, c, view, o, onStep) {
  const step = (t) => onStep && onStep(t); step('장면 내보내는 중'); o = Object.assign({}, o, window.RENDER_OPTS || {}); // RENDER_OPTS: 시험용 덮어쓰기
  const { glb, params } = await exportRender(el, c, view, o); step(`장면 보내는 중 (${(glb.byteLength / 1048576).toFixed(1)}MB)`);
  const r = await fetch('api/render', { method: 'POST', headers: Object.assign({ 'X-Render': b64u(JSON.stringify(params)), 'Content-Type': 'application/octet-stream' }, c.NET.h()), body: glb });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || '렌더 요청 실패');
  const t0 = Date.now();
  for (;;) { await new Promise((ok) => setTimeout(ok, 4000));
    const q = await fetch('api/render/' + j.id, { headers: c.NET.h() }), s = await q.json().catch(() => ({}));
    if (s.state === 'done') return { photo: s.photo, secs: s.secs, params };
    if (s.state === 'error' || (!q.ok && q.status !== 409)) throw new Error(s.error || '렌더 실패');
    const el2 = Math.round((Date.now() - t0) / 1000); step(s.state === 'queued' ? `차례 기다리는 중 (${s.pos}번째)` : `빛 계산 중 ${Math.round((s.progress || 0) * 100)}% · ${Math.floor(el2 / 60)}분 ${el2 % 60}초`); }
}
