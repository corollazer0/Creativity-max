/* 3D 가상 배치 — 계산 모듈 (화면·WebGL 없이 동작, node로 테스트)
   좌표: 평면도 mm. x는 오른쪽(현관 쪽), y는 아래(주방 쪽), 높이는 바닥에서 mm.
   1) 벽·문·창: 방 다각형과 개구부 목록으로 벽 덩어리와 방별 벽지 면을 만든다.
   2) 가구: 종류별 기본 치수와 부품 모양, 겹침·벽까지 거리 계산.
   3) 자재: 사진에서 조명 얼룩을 걷어 내고, 이음매 없이 반복되는 무늬와 요철·광택 지도를 만든다. */
(function (root) {
  'use strict';
  const WALL_T = 150, HALF = WALL_T / 2, CEIL = 2300;

  // ── 1. 벽 ──
  const edges = (pts) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
  function lineOf([a, b]) { // 수평·수직 벽만 다룬다
    if (a[1] === b[1]) return { axis: 'h', c: a[1], a0: Math.min(a[0], b[0]), a1: Math.max(a[0], b[0]) };
    if (a[0] === b[0]) return { axis: 'v', c: a[0], a0: Math.min(a[1], b[1]), a1: Math.max(a[1], b[1]) };
    throw new Error('기울어진 벽은 지원하지 않습니다');
  }
  function mergeIv(iv) { const out = []; iv.slice().sort((p, q) => p[0] - q[0]).forEach(([s, e]) => { const l = out[out.length - 1]; if (l && s <= l[1]) l[1] = Math.max(l[1], e); else out.push([s, e]); }); return out; }
  function cutIv(iv, s, e) { const out = []; iv.forEach(([a, b]) => { if (e <= a || s >= b) return out.push([a, b]); if (s > a) out.push([a, s]); if (e < b) out.push([e, b]); }); return out; }
  function wallLines(rooms) {
    const m = new Map();
    rooms.forEach((r) => edges(r.pts).forEach((e) => { const l = lineOf(e), k = l.axis + l.c; if (!m.has(k)) m.set(k, { axis: l.axis, c: l.c, iv: [] }); m.get(k).iv.push([l.a0, l.a1]); }));
    return [...m.values()].map((l) => ({ axis: l.axis, c: l.c, iv: mergeIv(l.iv) }));
  }
  const opsOn = (openings, axis, c) => openings.filter((o) => o.axis === axis && o.c === c);
  // 벽 덩어리 {axis, c, a0, a1, b, t}: 문·창 자리에는 창턱(아래)과 인방(위)만 남긴다. 벽선 끝은 두께 절반만큼 늘려 모서리를 막는다.
  function wallPieces(rooms, openings, H, cut) {
    const top = Math.min(H || CEIL, cut || Infinity), out = [];
    wallLines(rooms).forEach((l) => {
      const ops = opsOn(openings, l.axis, l.c), ends = new Set(l.iv.flat());
      let full = l.iv; ops.forEach((o) => (full = cutIv(full, o.a0, o.a1)));
      full.forEach(([a0, a1]) => out.push({ axis: l.axis, c: l.c, a0: a0 - (ends.has(a0) ? HALF : 0), a1: a1 + (ends.has(a1) ? HALF : 0), b: 0, t: top }));
      ops.filter((o) => o.kind !== 'open').forEach((o) => l.iv.forEach(([s, e]) => {
        const a0 = Math.max(s, o.a0), a1 = Math.min(e, o.a1); if (a1 <= a0) return;
        if (o.b > 0) out.push({ axis: l.axis, c: l.c, a0, a1, b: 0, t: Math.min(o.b, top), sill: true });
        if (o.t < top) out.push({ axis: l.axis, c: l.c, a0, a1, b: o.t, t: top });
      }));
    });
    return out;
  }
  const pieceRect = (p) => (p.axis === 'h' ? { x0: p.a0, x1: p.a1, y0: p.c - HALF, y1: p.c + HALF } : { x0: p.c - HALF, x1: p.c + HALF, y0: p.a0, y1: p.a1 });
  const area2 = (pts) => edges(pts).reduce((s, [a, b]) => s + a[0] * b[1] - b[0] * a[1], 0);
  function inNormal(pts) { const sg = area2(pts) > 0 ? 1 : -1; return ([a, b]) => { const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]); return [-dy * sg, dx * sg]; }; }
  function inset(pts, d) { // 직각 다각형을 안쪽으로 d만큼 들인다
    const nr = inNormal(pts), E = edges(pts), n = E.length;
    return pts.map((p, i) => { const a = nr(E[(i - 1 + n) % n]), b = nr(E[i]); return [p[0] + (a[0] + b[0]) * d, p[1] + (a[1] + b[1]) * d]; });
  }
  // 방 하나의 벽 마감 면 {axis, c, a0, a1, b, t, n:[안쪽 법선]} — 벽 덩어리 표면보다 1mm 앞에 둔다
  function roomFaces(room, openings, H, cut) {
    const top = Math.min(H || CEIL, cut || Infinity), nr = inNormal(room.pts), Q = inset(room.pts, HALF + 1), out = [];
    edges(room.pts).forEach((e, i) => {
      const l = lineOf(e), q = lineOf([Q[i], Q[(i + 1) % Q.length]]), n = nr(e), ops = opsOn(openings, l.axis, l.c);
      const add = (a0, a1, b, t) => { if (a1 - a0 > 1 && t - b > 1) out.push({ axis: q.axis, c: q.c, a0, a1, b, t, n }); };
      let iv = [[q.a0, q.a1]]; ops.forEach((o) => (iv = cutIv(iv, o.a0, o.a1)));
      iv.forEach(([a0, a1]) => add(a0, a1, 0, top));
      ops.filter((o) => o.kind !== 'open').forEach((o) => { const a0 = Math.max(q.a0, o.a0), a1 = Math.min(q.a1, o.a1); if (a1 <= a0) return;
        if (o.b > 0) add(a0, a1, 0, Math.min(o.b, top)); if (o.t < top) add(a0, a1, o.t, top); });
    });
    return out;
  }
  function inPoly(x, y, pts) { let c = false; edges(pts).forEach(([a, b]) => { if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }); return c; }
  const roomAt = (rooms, x, y) => rooms.find((r) => inPoly(x, y, r.pts)) || null;
  const bbox = (pts) => ({ x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), y1: Math.max(...pts.map((p) => p[1])) });

  // ── 2. 가구 ──
  // 부품: 가로 x(가운데 0), 높이 y(바닥 0), 깊이 z(가운데 0, -d/2가 벽에 붙는 뒤쪽). m: main(가구 색·자재) soft(천) white dark metal black glass
  const P = (x, y, z, w, h, d, m) => ({ s: 'box', x, y: y + h / 2, z, w: Math.max(1, w), h: Math.max(1, h), d: Math.max(1, d), m: m || 'main' });
  const C = (x, y, z, r, len, m, axis) => ({ s: 'cyl', x, y, z, r, len, m: m || 'main', axis: axis || 'y' });
  const KINDS = {
    bed: { label: '침대', w: 1500, d: 2000, h: 950, color: '#d8cfc2', parts: (w, d, h) => { const mt = Math.min(520, h * 0.55), fr = Math.max(120, mt - 230);
      return [P(0, 0, 40, w, fr, d - 80), P(0, fr, 50, w - 50, mt - fr, d - 110, 'soft'), P(0, 0, -d / 2 + 40, w, h, 80), P(-w / 4, mt, -d / 2 + 280, w * 0.4, 120, 400, 'white'), P(w / 4, mt, -d / 2 + 280, w * 0.4, 120, 400, 'white'), P(0, mt, d * 0.15, w - 20, 45, d * 0.55, 'white')]; } },
    sofa: { label: '소파', w: 2200, d: 900, h: 830, color: '#bdb5a8', parts: (w, d, h) => [P(0, 0, 0, w, 400, d, 'soft'), P(0, 0, -d / 2 + 110, w, h, 220, 'soft'), P(-w / 2 + 100, 0, 0, 200, 600, d, 'soft'), P(w / 2 - 100, 0, 0, 200, 600, d, 'soft'), P(0, 400, 60, w - 420, 110, d - 280, 'soft')] },
    wardrobe: { label: '옷장', w: 1200, d: 600, h: 2300, color: '#efece6', parts: (w, d, h) => { const n = Math.max(1, Math.round(w / 450)), out = [P(0, 0, 0, w, h, d)];
      for (let i = 1; i < n; i++) out.push(P(-w / 2 + (w / n) * i, 20, d / 2 + 1, 5, h - 40, 3, 'dark'));
      for (let i = 0; i < n; i++) out.push(P(-w / 2 + (w / n) * (i + (i % 2 ? 0.12 : 0.88)), h * 0.42, d / 2 + 10, 14, 260, 18, 'metal'));
      return out; } },
    drawer: { label: '서랍장', w: 900, d: 450, h: 1000, color: '#efece6', parts: (w, d, h) => { const n = Math.max(2, Math.round(h / 240)), out = [P(0, 0, 0, w, h, d)];
      for (let i = 1; i < n; i++) out.push(P(0, (h / n) * i, d / 2 + 1, w - 30, 4, 3, 'dark'));
      for (let i = 0; i < n; i++) out.push(P(0, (h / n) * (i + 0.5), d / 2 + 8, w * 0.3, 16, 14, 'metal'));
      return out; } },
    tvstand: { label: 'TV장·거실장', w: 1800, d: 400, h: 450, color: '#e9e5dd', parts: (w, d, h) => [P(0, 60, 0, w, h - 60, d), P(0, 0, 0, w - 60, 60, d - 60, 'dark'), P(0, 75, d / 2 + 1, 4, h - 90, 3, 'dark'), P(-w / 4, 75, d / 2 + 1, 4, h - 90, 3, 'dark'), P(w / 4, 75, d / 2 + 1, 4, h - 90, 3, 'dark')] },
    tv: { label: 'TV', w: 1450, d: 60, h: 830, z: 550, color: '#202226', parts: (w, d, h) => [P(0, 0, 0, w, h, d, 'black'), P(0, 12, d / 2 + 0.5, w - 24, h - 24, 1, 'screen')] },
    desk: { label: '책상', w: 1200, d: 600, h: 740, color: '#e6dfd3', parts: (w, d, h) => [P(0, h - 25, 0, w, 25, d), P(-w / 2 + 12, 0, 0, 25, h - 25, d - 20), P(w / 2 - 12, 0, 0, 25, h - 25, d - 20), P(0, h * 0.45, -d / 2 + 30, w - 50, h * 0.5 - 25, 18)] },
    chair: { label: '의자', w: 460, d: 500, h: 840, color: '#9b8f80', parts: (w, d, h) => [P(0, 420, 10, w, 45, d - 20), P(0, 465, -d / 2 + 20, w, h - 465, 30), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => P(sx * (w / 2 - 25), 0, sz * (d / 2 - 35), 28, 420, 28, 'metal')))] },
    table: { label: '식탁', w: 1400, d: 800, h: 740, color: '#d8c7ac', parts: (w, d, h) => [P(0, h - 30, 0, w, 30, d), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => P(sx * (w / 2 - 60), 0, sz * (d / 2 - 60), 50, h - 30, 50)))] },
    shelf: { label: '책장·선반', w: 800, d: 300, h: 1800, color: '#efece6', parts: (w, d, h) => { const n = Math.max(2, Math.round(h / 360)), out = [P(-w / 2 + 9, 0, 0, 18, h, d), P(w / 2 - 9, 0, 0, 18, h, d), P(0, 0, -d / 2 + 4, w, h, 8)];
      for (let i = 0; i <= n; i++) out.push(P(0, Math.min(h - 18, (h / n) * i), 0, w - 36, 18, d - 8));
      return out; } },
    fridge: { label: '냉장고', w: 912, d: 920, h: 1853, color: '#e7e6e2', parts: (w, d, h) => [P(0, 0, 0, w, h, d), P(0, 30, d / 2 + 1, 4, h - 60, 3, 'dark'), P(-30, h * 0.45, d / 2 + 15, 20, h * 0.3, 25, 'metal'), P(30, h * 0.45, d / 2 + 15, 20, h * 0.3, 25, 'metal')] },
    washer: { label: '세탁기', w: 686, d: 830, h: 990, color: '#f2f2f0', parts: (w, d, h) => [P(0, 0, 0, w, h, d), C(0, h * 0.45, d / 2 + 15, w * 0.3, 30, 'dark', 'z'), C(0, h * 0.45, d / 2 + 31, w * 0.23, 2, 'glass', 'z'), P(0, h - 120, d / 2 + 1, w - 40, 90, 3, 'dark')] },
    dryer: { label: '건조기', w: 686, d: 830, h: 990, color: '#f2f2f0', parts: (w, d, h) => KINDS.washer.parts(w, d, h) },
    aircon: { label: '스탠드 에어컨', w: 400, d: 350, h: 1850, color: '#f4f4f2', parts: (w, d, h) => [P(0, 0, 0, w, h, d), P(0, h * 0.55, d / 2 + 1, w * 0.7, h * 0.35, 3, 'dark')] },
    rug: { label: '러그', w: 2000, d: 1400, h: 12, color: '#cfc7b9', flat: true, parts: (w, d, h) => [P(0, 0, 0, w, h, d, 'soft')] },
    box: { label: '기타(상자)', w: 600, d: 600, h: 600, color: '#c9ccd1', parts: (w, d, h) => [P(0, 0, 0, w, h, d)] },
  };
  const parts = (it) => (KINDS[it.kind] || KINDS.box).parts(+it.w, +it.d, +it.h);
  // 회전한 바닥 사각형 꼭짓점 (rot: 평면도에서 시계 방향 각도)
  function footprint(it) {
    const r = ((+it.rot || 0) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), hw = it.w / 2, hd = it.d / 2;
    return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, y]) => [it.x + x * c - y * s, it.y + x * s + y * c]);
  }
  function satOverlap(A, Bq, eps) { // 두 볼록 사각형이 eps 이상 겹치는가
    for (const poly of [A, Bq]) for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], ax = -(q[1] - p[1]), ay = q[0] - p[0], L = Math.hypot(ax, ay) || 1;
      const pr = (pts) => { const v = pts.map((t) => (t[0] * ax + t[1] * ay) / L); return [Math.min(...v), Math.max(...v)]; };
      const [a0, a1] = pr(A), [b0, b1] = pr(Bq); if (a1 - b0 <= eps || b1 - a0 <= eps) return false;
    }
    return true;
  }
  const vOverlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 1;
  const zOf = (it) => [+it.z || 0, (+it.z || 0) + +it.h];
  const rectPts = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
  // 겹침 검사: 벽(창턱 포함)과 다른 가구. 러그처럼 바닥에 까는 것은 제외. 2mm까지는 맞닿은 것으로 본다.
  function collisions(items, pieces) {
    const bad = {}, fp = {};
    items.forEach((it) => (fp[it.id] = footprint(it)));
    items.forEach((it, i) => { if ((KINDS[it.kind] || {}).flat) return; const [z0, z1] = zOf(it);
      pieces.forEach((p) => { if (vOverlap(z0, z1, p.b, p.t) && satOverlap(fp[it.id], rectPts(pieceRect(p)), 2)) (bad[it.id] = bad[it.id] || []).push('wall'); });
      items.slice(i + 1).forEach((o) => { if ((KINDS[o.kind] || {}).flat) return; const [o0, o1] = zOf(o);
        if (vOverlap(z0, z1, o0, o1) && satOverlap(fp[it.id], fp[o.id], 2)) { (bad[it.id] = bad[it.id] || []).push(o.id); (bad[o.id] = bad[o.id] || []).push(it.id); } }); });
    return bad;
  }
  // 가구 바깥 테두리(축 정렬)에서 사방 벽까지 거리(mm). 같은 높이대의 벽만 본다.
  function clearance(it, pieces) {
    const b = bbox(footprint(it)), [z0, z1] = zOf(it), out = { left: null, right: null, up: null, down: null };
    const near = (k, d) => { if (d >= -2 && (out[k] === null || d < out[k])) out[k] = Math.round(Math.max(0, d)); };
    pieces.forEach((p) => { if (!vOverlap(z0, z1, p.b, p.t)) return; const r = pieceRect(p);
      if (r.y1 > b.y0 + 1 && r.y0 < b.y1 - 1) { if (r.x1 <= b.x0 + 2) near('left', b.x0 - r.x1); if (r.x0 >= b.x1 - 2) near('right', r.x0 - b.x1); }
      if (r.x1 > b.x0 + 1 && r.x0 < b.x1 - 1) { if (r.y1 <= b.y0 + 2) near('up', b.y0 - r.y1); if (r.y0 >= b.y1 - 2) near('down', r.y0 - b.y1); } });
    return out;
  }

  // ── 2-1. 배치 도우미 ──
  function centroid(pts) { let a = 0, x = 0, y = 0; edges(pts).forEach(([p, q]) => { const k = p[0] * q[1] - q[0] * p[1]; a += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k; }); return [x / (3 * a), y / (3 * a)]; }
  const solid = (it) => !(KINDS[it.kind] || {}).flat;
  const sq = (x, y, r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
  // 방 안에서 볼 자리: 문 앞(들어서며 보는 모습)과 네 귀퉁이. 가구 위는 피하고, 방 안 가구 쪽을 바라본다.
  function viewpoints(room, openings, items) {
    const c = centroid(room.pts), mine = (items || []).filter((it) => solid(it) && inPoly(it.x, it.y, room.pts));
    const tgt = mine.length ? [mine.reduce((s, it) => s + it.x, 0) / mine.length, mine.reduce((s, it) => s + it.y, 0) / mine.length] : c;
    const free = (x, y) => inPoly(x, y, room.pts) && !mine.some((it) => satOverlap(sq(x, y, 180), footprint(it), 0));
    // 바라보는 선이 방 밖(ㄱ자 방의 꺾인 벽)으로 나가지 않아야 한다
    const sees = (x, y, t) => { for (let i = 1; i < 24; i++) { const k = i / 24; if (!inPoly(x + (t[0] - x) * k, y + (t[1] - y) * k, room.pts)) return false; } return true; };
    const b = bbox(room.pts), near = Math.min(1400, 0.45 * Math.hypot(b.x1 - b.x0, b.y1 - b.y0)), corners = inset(room.pts, HALF + 380);
    const aim = (x, y) => [tgt, c].find((t) => Math.hypot(t[0] - x, t[1] - y) > near && sees(x, y, t))
      || corners.filter((t) => sees(x, y, t)).sort((p, q) => Math.hypot(q[0] - x, q[1] - y) - Math.hypot(p[0] - x, p[1] - y)).find((t) => Math.hypot(t[0] - x, t[1] - y) > 500) || null;
    const nr = inNormal(room.pts), out = [];
    edges(room.pts).forEach((e) => { const l = lineOf(e), n = nr(e);
      opsOn(openings, l.axis, l.c).filter((o) => (o.kind === 'door' || o.kind === 'open') && o.a0 >= l.a0 - 1 && o.a1 <= l.a1 + 1).forEach((o) => {
        const m = (o.a0 + o.a1) / 2, x = (l.axis === 'h' ? m : l.c) + n[0] * 450, y = (l.axis === 'h' ? l.c : m) + n[1] * 450;
        const t = free(x, y) && aim(x, y); if (t) out.push({ x, y, t, at: 'door' }); }); });
    corners.forEach(([x, y]) => { const t = free(x, y) && aim(x, y); if (t) out.push({ x, y, t, at: 'corner' }); });
    // 점수: 화면(좌우 45°) 안에 가려지지 않고 보이는 가구 수 + 멀리서 넓게 보는지 + 문 앞인지
    const score = (v) => { const a0 = Math.atan2(v.t[1] - v.y, v.t[0] - v.x);
      const seen = mine.filter((it) => { const d = Math.atan2(it.y - v.y, it.x - v.x) - a0, w = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); return w < Math.PI / 4 && sees(v.x, v.y, [it.x, it.y]); }).length;
      // 트인 정도: 화면 안 9방향으로 벽에 닿을 때까지 거리의 평균(가까운 벽이 화면을 막으면 낮다)
      let open = 0; for (let i = -4; i <= 4; i++) { const a = a0 + (i * Math.PI) / 18; let L = 100; while (L < 9000 && inPoly(v.x + Math.cos(a) * L, v.y + Math.sin(a) * L, room.pts)) L += 100; open += L / 9; }
      return seen + open / 1500 + (v.at === 'door' ? 0.5 : 0); };
    out.forEach((v) => (v.s = score(v))); out.sort((p, q) => q.s - p.s);
    if (!out.length) out.push({ x: c[0], y: c[1], t: [c[0] + 1000, c[1]], at: 'center' });
    return out.map((v) => ({ x: Math.round(v.x), y: Math.round(v.y), tx: Math.round(v.t[0]), ty: Math.round(v.t[1]), at: v.at }));
  }
  // 새 가구를 놓을 빈 자리: 방 안에서 벽·다른 가구와 겹치지 않는 곳 중 방 가운데에 가장 가까운 곳. 없으면 null.
  function freeSpot(room, it, items, pieces) {
    const b = bbox(room.pts), c = centroid(room.pts), [z0, z1] = zOf(it), step = 50, cand = [];
    for (let x = b.x0; x <= b.x1; x += step) for (let y = b.y0; y <= b.y1; y += step) cand.push([x, y]);
    cand.sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1]));
    const walls = pieces.filter((p) => vOverlap(z0, z1, p.b, p.t)).map((p) => rectPts(pieceRect(p)));
    const others = (items || []).filter((o) => o.id !== it.id && solid(o) && vOverlap(z0, z1, ...zOf(o))).map(footprint);
    for (const [x, y] of cand) { const f = footprint(Object.assign({}, it, { x, y }));
      if (!f.every(([px, py]) => inPoly(px, py, room.pts))) continue;
      if (!solid(it)) return { x, y };
      if (walls.some((w) => satOverlap(f, w, 2)) || others.some((o) => satOverlap(f, o, 2))) continue;
      return { x, y }; }
    return null;
  }
  // 벽에 붙이기: 뒷면(-깊이 쪽)을 벽에 댄다. 지금 등지고 있는 벽이 1.5m 안에 있으면 그 벽, 아니면 가장 가까운 벽.
  const BACK = { 0: 'up', 90: 'right', 180: 'down', 270: 'left' }, ROT = { up: 0, right: 90, down: 180, left: 270 }, DIR = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
  // 가구 가운데에서 사방으로 처음 만나는 벽 면까지, 가구 테두리 기준 거리(이미 벽에 파묻혀 있으면 음수)
  function wallGap(it, pieces) {
    const b = bbox(footprint(it)), [z0, z1] = zOf(it), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, out = { left: null, right: null, up: null, down: null };
    const set = (k, d) => { if (out[k] === null || d < out[k]) out[k] = Math.round(d); };
    pieces.forEach((p) => { if (!vOverlap(z0, z1, p.b, p.t)) return; const r = pieceRect(p);
      if (r.y1 > b.y0 + 1 && r.y0 < b.y1 - 1) { if (r.x0 >= cx) set('right', r.x0 - b.x1); else if (r.x1 <= cx) set('left', b.x0 - r.x1); }
      if (r.x1 > b.x0 + 1 && r.x0 < b.x1 - 1) { if (r.y0 >= cy) set('down', r.y0 - b.y1); else if (r.y1 <= cy) set('up', b.y0 - r.y1); } });
    return out;
  }
  function wallSnap(it, pieces) {
    let rot = (((Math.round((+it.rot || 0) / 90) * 90) % 360) + 360) % 360;
    const g0 = wallGap(Object.assign({}, it, { rot }), pieces), back = BACK[rot];
    let k = g0[back] !== null && g0[back] <= 1500 ? back : null;
    if (!k) { const near = Object.keys(DIR).filter((d) => g0[d] !== null).sort((a, b) => g0[a] - g0[b])[0]; if (!near) return null; k = near; rot = ROT[k]; }
    const g = wallGap(Object.assign({}, it, { rot }), pieces); if (g[k] === null) return null;
    return { x: Math.round(it.x + DIR[k][0] * g[k]), y: Math.round(it.y + DIR[k][1] * g[k]), rot, wall: k };
  }

  // ── 3. 자재 ──
  // 샘플창고 자재 종류: 1 벽지, 2 장판, 4 마루, 5 필름
  const TYPES = { 1: '벽지', 2: '장판', 4: '마루', 5: '필름' };
  const numIn = (s) => { const m = String(s || '').match(/(?:^|[^0-9])(\d{2,4})(?:스퀘어|mm|$|[^0-9])/); return m ? +m[1] : 0; };
  // 자재 정보로 처음 값을 정한다. 모든 값은 편집 화면에서 바꿀 수 있다.
  function presetFor(it) {
    const t = +it.type, tex = (it.texture || []).join(','), sub = it.subCategory || '', cat = it.mainCategory || '', nm = `${it.name || ''} ${sub}`;
    const has = (k) => !!it[k], first = (...ks) => ks.find(has) || 'thumbnail';
    if (t === 1) return { use: 'wall', mode: 'cont', img: first('mainVideoThumbnail', 'thumbnail'), sheet: true, inner: [0.06, 0.06, 0.94, 0.94], sheetW: 210,
      gloss: cat === '실크' ? 0.32 : 0.1, bump: /직물|회벽/.test(tex) ? 0.75 : 0.5, pearl: /유펄/.test(tex) || it.hasPearl ? 0.6 : 0 };
    if (t === 5) return { use: 'any', mode: 'cont', img: first('subImage3', 'mainVideoThumbnail', 'thumbnail'), sheet: true, inner: [0.12, 0.16, 0.88, 0.78], sheetW: 210,
      gloss: { 수퍼매트: 0.04, 솔리드: 0.35, 우드: 0.3, 스톤마블: 0.55, 솔리드엠보: 0.2 }[sub] ?? 0.3, bump: /엠보/.test(sub) ? 0.6 : sub === '우드' ? 0.3 : 0.12, pearl: 0 };
    const stone = /대리석/.test(tex) || /스톤/.test(nm);
    if (t === 2) { const scan = has('mfrImage1') || !has('subImage1');
      return { use: 'floor', mode: 'cont', img: scan ? first('mfrImage1', 'thumbnail') : first('subImage1', 'thumbnail'), sheet: !scan, inner: [0, 0, 1, 1], realW: scan ? (stone ? 1200 : 1000) : 0, sheetW: 300,
        gloss: 0.45, bump: 0.2, pearl: 0 }; }
    // 판재 폭은 이름의 숫자(165, 190…)로, 길이는 강마루 표준 1220mm로 본다. 스톤 보드는 사진 비율로 세로를 정한다. 「사진 1」의 치수 표시로 확인할 것.
    const w = numIn(it.name) || numIn(sub) || (stone ? 300 : 165), square = /스퀘어/.test(nm);
    return { use: 'floor', mode: stone ? 'tile' : 'plank', img: first('subImage1', 'mainVideoThumbnail', 'thumbnail'), sheet: true, inner: [0, 0, 1, 1],
      unit: { w, l: square ? w : stone ? w * 2 : 1220, fromAspect: stone && !square }, gloss: cat === '무늬목마루' ? 0.3 : stone ? 0.55 : 0.45, bump: 0.35, pearl: 0 };
  }

  // 색 변환 (sRGB 8bit ↔ 선형)
  const S2L = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const l2s = (v) => { v = v <= 0 ? 0 : v >= 1 ? 1 : v; return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
  const L2S = new Uint8ClampedArray(4097).map((_, i) => Math.round(l2s(i / 4096) * 255));
  const enc = (v) => L2S[v <= 0 ? 0 : v >= 1 ? 4096 : Math.round(v * 4096)];
  function fromRGBA(rgba, w, h) { const d = new Float32Array(w * h * 3); for (let i = 0, j = 0; i < w * h; i++, j += 4) { d[i * 3] = S2L[rgba[j]]; d[i * 3 + 1] = S2L[rgba[j + 1]]; d[i * 3 + 2] = S2L[rgba[j + 2]]; } return { w, h, d }; }
  function toRGBA(img) { const { w, h, d } = img, o = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { o[i * 4] = enc(d[i * 3]); o[i * 4 + 1] = enc(d[i * 3 + 1]); o[i * 4 + 2] = enc(d[i * 3 + 2]); o[i * 4 + 3] = 255; } return o; }
  const lum = (d, i) => 0.2126 * d[i * 3] + 0.7152 * d[i * 3 + 1] + 0.0722 * d[i * 3 + 2];
  function meanLin(img) { const m = [0, 0, 0], n = img.w * img.h; for (let i = 0; i < n; i++) { m[0] += img.d[i * 3]; m[1] += img.d[i * 3 + 1]; m[2] += img.d[i * 3 + 2]; } return m.map((v) => v / n); }

  function boxBlur(a, w, h, r, wrap) { // 가로·세로 상자 흐림. wrap이면 이어지는 무늬로 보고 가장자리를 반대편에서 가져온다
    const t = new Float32Array(a.length), at = (i, n) => (wrap ? ((i % n) + n) % n : i < 0 ? 0 : i >= n ? n - 1 : i), k = 2 * r + 1;
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + at(x, w)];
      for (let x = 0; x < w; x++) { t[y * w + x] = s / k; s += a[y * w + at(x + r + 1, w)] - a[y * w + at(x - r, w)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[at(y, h) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = s / k; s += t[at(y + r + 1, h) * w + x] - t[at(y - r, h) * w + x]; } }
    return a;
  }
  // 조명 얼룩(밝기의 큰 흐름)을 추정해 나눈다: 사진 속 그늘·빛 번짐을 걷어 내고 자재 고유의 무늬만 남긴다
  function delight(img, frac) {
    const { w, h, d } = img, k = Math.max(1, Math.floor(Math.max(w, h) / 96)), sw = Math.ceil(w / k), sh = Math.ceil(h / k), s = new Float32Array(sw * sh), n = new Float32Array(sw * sh);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = ((y / k) | 0) * sw + ((x / k) | 0); s[j] += lum(d, y * w + x); n[j]++; }
    for (let j = 0; j < s.length; j++) s[j] /= n[j] || 1;
    const r = Math.max(1, Math.round((frac || 0.18) * Math.max(sw, sh))); for (let p = 0; p < 3; p++) boxBlur(s, sw, sh, r);
    let m = 0; for (let i = 0; i < w * h; i++) m += lum(d, i); m /= w * h;
    const at = (x, y) => { const fx = Math.min(sw - 1, Math.max(0, (x + 0.5) / k - 0.5)), fy = Math.min(sh - 1, Math.max(0, (y + 0.5) / k - 0.5)), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1), ax = fx - x0, ay = fy - y0;
      return (s[y0 * sw + x0] * (1 - ax) + s[y0 * sw + x1] * ax) * (1 - ay) + (s[y1 * sw + x0] * (1 - ax) + s[y1 * sw + x1] * ax) * ay; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = Math.min(2.5, Math.max(0.4, m / Math.max(1e-4, at(x, y)))), i = (y * w + x) * 3; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; }
    return img;
  }
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  // 이음매 없이 반복되게: 반 칸 민 사본과 가장자리에서 섞는다. 분산을 보존해 섞인 곳이 뿌옇게 되지 않게 한다 (Heitz & Neyret 2018).
  function tileAxis(img, axis, band) {
    const { w, h, d } = img, o = new Float32Array(d.length), mu = meanLin(img), N = axis === 'x' ? w : h, half = N >> 1, B = Math.max(2, Math.round(N * (band || 0.2)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = axis === 'x' ? x : y, j = (i + half) % N, a = smooth(0, B, Math.min(i, N - 1 - i)), b = 1 - a, nrm = Math.sqrt(a * a + b * b);
      const p = (y * w + x) * 3, q = (axis === 'x' ? y * w + j : j * w + x) * 3;
      for (let c = 0; c < 3; c++) o[p + c] = Math.max(0, mu[c] + (a * (d[p + c] - mu[c]) + b * (d[q + c] - mu[c])) / nrm);
    }
    return { w, h, d: o };
  }
  const makeTileable = (img, band) => tileAxis(tileAxis(img, 'x', band), 'y', band);
  function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  // 판재(마루)·타일 배치: 한 장의 사진을 뒤집고 밝기를 조금씩 달리해 엇갈려 깐다. 반환 높이맵에 줄눈(홈)이 들어간다.
  function layUnits(unit, o) {
    const uw = unit.w, ul = unit.h, cols = o.cols || 4, rows = o.rows || 1, W = uw * cols, H = ul * rows, r = rng(o.seed || 7), d = new Float32Array(W * H * 3), hgt = new Float32Array(W * H);
    const offs = [...Array(cols)].map((_, c) => Math.round(o.stagger === 'none' ? 0 : o.stagger === 'half' ? (c % 2) * ul / 2 : (0.18 + 0.64 * r()) * ul * (c ? 1 : 0)));
    const vari = [...Array(cols * rows)].map((_, k) => ({ f: (k * 3 + (o.seed || 7)) % 4, g: 1 + (r() - 0.5) * (o.jitter ?? 0.07) }));
    const gw = Math.max(0, o.groove || 0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = (x / uw) | 0, lx = x - c * uw, yy = (y + offs[c]) % H, rr = (yy / ul) | 0, ly = yy - rr * ul, v = vari[c * rows + rr];
      const sx = v.f & 1 ? uw - 1 - lx : lx, sy = v.f & 2 ? ul - 1 - ly : ly, s = (sy * uw + sx) * 3, p = (y * W + x) * 3;
      let dep = 0; if (gw > 0) { const g = Math.min(lx + 0.5, uw - 0.5 - lx, ly + 0.5, ul - 0.5 - ly); if (g < gw) dep = 1 - g / gw; }
      const dark = 1 - 0.38 * dep * dep;
      for (let k = 0; k < 3; k++) d[p + k] = unit.d[s + k] * v.g * dark;
      hgt[y * W + x] = -dep;
    }
    return { img: { w: W, h: H, d }, groove: hgt };
  }
  // 요철: 밝기의 잔무늬(고주파)를 높이로 본다. 어두운 곳이 들어간 곳.
  function heightOf(img, groove, mix) {
    const { w, h, d } = img, L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = Math.log(1e-3 + lum(d, i));
    const lo = boxBlur(boxBlur(L.slice(), w, h, Math.max(2, Math.round(Math.max(w, h) / 160)), true), w, h, Math.max(2, Math.round(Math.max(w, h) / 160)), true);
    let v = 0; for (let i = 0; i < w * h; i++) { L[i] -= lo[i]; v += L[i] * L[i]; } const sd = Math.sqrt(v / (w * h)) || 1;
    for (let i = 0; i < w * h; i++) L[i] = Math.max(-1, Math.min(1, L[i] / (3 * sd))) * (mix ?? 1) + (groove ? groove[i] * 2.2 : 0);
    return L;
  }
  function normalMap(hgt, w, h, strength) { // OpenGL 방식(초록=위), 이어지는 무늬로 가장자리를 처리
    const o = new Uint8ClampedArray(w * h * 4), at = (x, y) => hgt[((y + h) % h) * w + ((x + w) % w)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let nx = -(at(x + 1, y) - at(x - 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength, nz = 1; const L = Math.hypot(nx, ny, nz);
      nx /= L; ny /= L; nz /= L; const i = (y * w + x) * 4; o[i] = (nx * 0.5 + 0.5) * 255; o[i + 1] = (ny * 0.5 + 0.5) * 255; o[i + 2] = (nz * 0.5 + 0.5) * 255; o[i + 3] = 255;
    }
    return o;
  }
  function roughMap(hgt, groove, w, h, base, vary) { // three.js는 초록 채널을 거칠기로 읽는다
    const o = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) { let r = base - vary * hgt[i] * 0.5; if (groove && groove[i] < 0) r = Math.max(r, base + (0.85 - base) * -groove[i]); const v = Math.round(Math.min(1, Math.max(0.03, r)) * 255); o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; o[i * 4 + 3] = 255; }
    return o;
  }
  const glossToRough = (g) => 0.92 - 0.86 * Math.min(1, Math.max(0, g)); // 0 무광 ~ 1 유광
  // 실물 보정: 흰 A4 종이와 함께 찍은 사진에서 종이 대비 샘플의 밝기·색을 재면 조명 색과 노출이 상쇄된다.
  const PAPER = 0.85; // 일반 복사용지의 반사율(선형) 근사
  const calibTarget = (sample, white) => sample.map((v, i) => Math.min(0.92, (v / Math.max(1e-4, white[i])) * PAPER));
  const gainFor = (cur, target) => cur.map((v, i) => Math.min(4, Math.max(0.25, target[i] / Math.max(1e-4, v))));
  function applyGain(img, g) { const d = img.d; for (let i = 0; i < d.length; i += 3) { d[i] = Math.min(0.95, d[i] * g[0]); d[i + 1] = Math.min(0.95, d[i + 1] * g[1]); d[i + 2] = Math.min(0.95, d[i + 2] * g[2]); } return img; }
  // 배경과 다른 영역(샘플 시트·판재)을 찾는다.
  // 1) 배경색과 다른 픽셀의 가장 큰 덩어리로 대략의 중심을 잡고 (치수선·글씨처럼 가는 것은 무시)
  // 2) 그 중심에서 바깥으로 나가며 처음 만나는 곧은 경계(밝기가 한 줄로 바뀌는 곳)를 테두리로 본다.
  //    흰 배경 위 크림색 벽지처럼 색 차이가 거의 없어도 시트 가장자리는 곧은 선으로 남는다. 판재 옆면(두께)도 여기서 걸러진다.
  function blobCrop(rgba, w, h) {
    const px = (x, y) => (y * w + x) * 4, bd = [[], [], []];
    for (let x = 0; x < w; x++) for (const y of [0, 1, h - 2, h - 1]) for (let c = 0; c < 3; c++) bd[c].push(rgba[px(x, y) + c]);
    for (let y = 0; y < h; y++) for (const x of [0, 1, w - 2, w - 1]) for (let c = 0; c < 3; c++) bd[c].push(rgba[px(x, y) + c]);
    const bg = bd.map((a) => a.sort((p, q) => p - q)[a.length >> 1]), diff = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = px(x, y); diff[y * w + x] = Math.max(Math.abs(rgba[i] - bg[0]), Math.abs(rgba[i + 1] - bg[1]), Math.abs(rgba[i + 2] - bg[2])); }
    const hist = new Float64Array(256); diff.forEach((v) => hist[Math.min(255, v | 0)]++);
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let wb = 0, sb = 0, best = 0, th = 12; for (let i = 0; i < 256; i++) { wb += hist[i]; if (!wb) continue; const wf = w * h - wb; if (!wf) break; sb += i * hist[i]; const mb = sb / wb, mf = (sum - sb) / wf, bt = wb * wf * (mb - mf) ** 2; if (bt > best) { best = bt; th = i; } }
    th = Math.max(8, th);
    const run = (cov, lim) => { let bs = -1, bl = 0, s = -1, gap = 0; for (let i = 0; i <= cov.length; i++) { if (i < cov.length && cov[i] > lim) { if (s < 0) s = i; gap = 0; } else if (s >= 0) { if (i < cov.length && ++gap <= 2) continue; const e = i - gap; if (e - s + 1 > bl) { bl = e - s + 1; bs = s; } s = -1; gap = 0; } } return bl ? [bs, bs + bl - 1] : null; };
    const colCov = new Float32Array(w); for (let x = 0; x < w; x++) { let n = 0; for (let y = 0; y < h; y++) if (diff[y * w + x] > th) n++; colCov[x] = n / h; }
    const cx = run(colCov, 0.3); if (!cx || cx[1] - cx[0] < w * 0.08) return null;
    const rowCov = new Float32Array(h); for (let y = 0; y < h; y++) { let n = 0; for (let x = cx[0]; x <= cx[1]; x++) if (diff[y * w + x] > th) n++; rowCov[y] = n / (cx[1] - cx[0] + 1); }
    const cy = run(rowCov, 0.5); if (!cy || cy[1] - cy[0] < h * 0.08) return null;
    return { x0: cx[0], x1: cx[1] + 1, y0: cy[0], y1: cy[1] + 1 };
  }
  function edgeWalk(L, w, h, seed) {
    // 가로·세로 방향 밝기 변화(경계 세기)를 줄 단위로 모은 곡선에서 중심→바깥으로 처음 두드러지는 봉우리를 찾는다
    const prof = (axis, a0, a1) => { const n = axis === 'x' ? w : h, out = new Float32Array(n);
      for (let i = 1; i < n - 1; i++) { let s = 0; for (let j = a0; j < a1; j++) s += axis === 'x' ? Math.abs(L[j * w + i + 1] - L[j * w + i - 1]) : Math.abs(L[(i + 1) * w + j] - L[(i - 1) * w + j]); out[i] = s / Math.max(1, a1 - a0); }
      return out; };
    const find = (pr, c, dir) => { const n = pr.length, lo = Math.max(2, Math.round(n * 0.015)), sorted = Array.from(pr.slice(lo, n - lo)).sort((a, b) => a - b), med = sorted[sorted.length >> 1] || 0;
      let mx = 0; for (let i = c; i > lo && i < n - lo; i += dir) mx = Math.max(mx, pr[i]); const T = Math.max(med * 4, mx * 0.3, 0.6);
      for (let i = c + dir * 2; i > lo && i < n - lo; i += dir) if (pr[i] >= T) { let k = i; while (k + dir > lo && k + dir < n - lo && pr[k + dir] > pr[k]) k += dir; return k; }
      return -1; };
    let { x0, x1, y0, y1 } = seed; const cxm = Math.round((x0 + x1) / 2), cym = Math.round((y0 + y1) / 2);
    const band = (a, b, n) => [Math.max(1, Math.round(a + (b - a) * 0.25)), Math.min(n - 1, Math.round(a + (b - a) * 0.75))];
    let [r0, r1] = band(y0, y1, h); const px = prof('x', r0, r1), l = find(px, cxm, -1), r = find(px, cxm, 1);
    if (l >= 0) x0 = l; if (r >= 0) x1 = r;
    [r0, r1] = band(x0, x1, w); const py = prof('y', r0, r1), t = find(py, cym, -1), b = find(py, cym, 1);
    if (t >= 0) y0 = t; if (b >= 0) y1 = b;
    return { x0, x1, y0, y1, ok: l >= 0 && r >= 0 && t >= 0 && b >= 0 };
  }
  function autoCrop(rgba, w, h) {
    const L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    boxBlur(L, w, h, 1);
    const blob = blobCrop(rgba, w, h), seed = blob || { x0: w * 0.45, x1: w * 0.55, y0: h * 0.45, y1: h * 0.55 }, e = edgeWalk(L, w, h, seed);
    const r = e.ok || blob ? e : null; if (!r || r.x1 - r.x0 < w * 0.06 || r.y1 - r.y0 < h * 0.06) return { x: 0.2, y: 0.2, w: 0.6, h: 0.6, found: false };
    const mx = (r.x1 - r.x0) * 0.015 + 1, my = (r.y1 - r.y0) * 0.015 + 1; // 가장자리 그림자·홈을 피해 조금 안쪽으로
    return { x: (r.x0 + mx) / w, y: (r.y0 + my) / h, w: (r.x1 - r.x0 - 2 * mx) / w, h: (r.y1 - r.y0 - 2 * my) / h, found: true };
  }
  // 자재 지도 만들기. src: 이미 잘라 내고 크기를 맞춘 RGBA (판재·타일은 한 장, 연속 무늬는 반복 단위)
  // p: { mode, gloss, bump, pearl, gain, delight, groovePx, cols, rows, stagger, seed }
  function buildMaps(rgba, w, h, p) {
    let img = fromRGBA(rgba, w, h), groove = null;
    if (p.delight !== false) delight(img, p.mode === 'cont' ? 0.18 : 0.25);
    if (p.mode === 'cont') img = makeTileable(img, 0.2);
    else { const L = layUnits(img, { cols: p.cols || (p.mode === 'plank' ? 4 : 2), rows: p.rows || (p.mode === 'plank' ? 1 : 2), stagger: p.stagger || (p.mode === 'plank' ? 'rand' : 'none'), groove: p.groovePx || 2, seed: p.seed || 7, jitter: p.mode === 'plank' ? 0.08 : 0.04 }); img = L.img; groove = L.groove; }
    // 실물 보정값(target, 선형 RGB)이 있으면 평균 색을 그 값에 맞춘다. 없으면 밝기만 조절.
    if (p.target) applyGain(img, gainFor(meanLin(img), p.target)); else if (p.bright && p.bright !== 1) applyGain(img, [p.bright, p.bright, p.bright]);
    const hg = heightOf(img, groove, 1), rough = glossToRough(p.gloss ?? 0.3);
    return { w: img.w, h: img.h, base: toRGBA(img), normal: normalMap(hg, img.w, img.h, 1.2 + 5 * (p.bump ?? 0.3)), rough: roughMap(hg, groove, img.w, img.h, rough, 0.18 * (p.bump ?? 0.3)), mean: meanLin(img), rough0: rough };
  }

  const api = { WALL_T, HALF, CEIL, wallLines, wallPieces, pieceRect, roomFaces, inset, inPoly, roomAt, bbox, edges, cutIv, mergeIv,
    KINDS, parts, footprint, satOverlap, collisions, clearance, centroid, viewpoints, freeSpot, wallGap, wallSnap,
    TYPES, presetFor, numIn, S2L, l2s, fromRGBA, toRGBA, meanLin, delight, makeTileable, tileAxis, layUnits, heightOf, normalMap, roughMap, glossToRough, calibTarget, gainFor, applyGain, autoCrop, buildMaps, PAPER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SIMCORE = api;
})(this);
