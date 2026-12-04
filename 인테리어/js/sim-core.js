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
      // 책: 칸마다 한두 묶음(결정적 무늬라 매번 같은 모습)
      for (let i = 0; i < n; i++) { const y0 = (h / n) * i + 18, ch = h / n - 18, seed = (i * 7 + Math.round(w)) % 5; if (seed === 3) continue; let x = -w / 2 + 30 + (seed * 37) % Math.max(1, w * 0.3), k = 0;
        const end = x + Math.min(w * (0.35 + (seed % 3) * 0.15), w - 80); while (x < end) { const bw = 22 + ((k * 13 + seed * 5) % 4) * 8, bh = Math.min(ch - 20, ch * (0.62 + ((k * 7 + seed) % 5) * 0.07)); out.push(P(x + bw / 2, y0, 6, bw, bh, d * 0.72, ['bookA', 'bookB', 'bookC', 'bookD'][(k + seed) % 4])); x += bw + 2; k++; }
        if (seed % 2) out.push(P(w / 2 - 90, y0, 0, 90, Math.min(ch - 40, 160), 90, 'pot')); }
      return out; } },
    fridge: { label: '냉장고', w: 912, d: 920, h: 1853, color: '#e7e6e2', parts: (w, d, h) => [P(0, 0, 0, w, h, d), P(0, 30, d / 2 + 1, 4, h - 60, 3, 'dark'), P(-30, h * 0.45, d / 2 + 15, 20, h * 0.3, 25, 'metal'), P(30, h * 0.45, d / 2 + 15, 20, h * 0.3, 25, 'metal')] },
    washer: { label: '세탁기', w: 686, d: 830, h: 990, color: '#f2f2f0', parts: (w, d, h) => [P(0, 0, 0, w, h, d), C(0, h * 0.45, d / 2 + 15, w * 0.3, 30, 'dark', 'z'), C(0, h * 0.45, d / 2 + 31, w * 0.23, 2, 'glass', 'z'), P(0, h - 120, d / 2 + 1, w - 40, 90, 3, 'dark')] },
    dryer: { label: '건조기', w: 686, d: 830, h: 990, color: '#f2f2f0', parts: (w, d, h) => KINDS.washer.parts(w, d, h) },
    aircon: { label: '스탠드 에어컨', w: 400, d: 350, h: 1850, color: '#f4f4f2', parts: (w, d, h) => [P(0, 0, 0, w, h, d), P(0, h * 0.55, d / 2 + 1, w * 0.7, h * 0.35, 3, 'dark')] },
    rug: { label: '러그', w: 2000, d: 1400, h: 12, color: '#cfc7b9', flat: true, parts: (w, d, h) => [P(0, 0, 0, w, h, d, 'soft')] },
    box: { label: '기타(상자)', w: 600, d: 600, h: 600, color: '#c9ccd1', parts: (w, d, h) => [P(0, 0, 0, w, h, d)] },
  };
  // 더 많은 종류(부품 역할 mirror: 거울, shade: 빛나는 갓)
  Object.assign(KINDS, {
    nightstand: { label: '협탁', w: 450, d: 400, h: 500, color: '#e8e2d8', parts: (w, d, h) => [P(0, 60, 0, w, h - 60, d), P(0, 0, 0, w - 40, 60, d - 40, 'dark'), P(0, h * 0.55, d / 2 + 1, w - 30, 4, 3, 'dark'), P(0, h * 0.78, d / 2 + 8, w * 0.3, 14, 12, 'metal')] },
    coffee: { label: '거실 테이블', w: 1000, d: 500, h: 380, color: '#cdb89a', parts: (w, d, h) => [P(0, h - 30, 0, w, 30, d), P(0, 80, 0, w - 120, 18, d - 120), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => P(sx * (w / 2 - 40), 0, sz * (d / 2 - 40), 40, h - 30, 40)))] },
    vanity: { label: '화장대', w: 800, d: 400, h: 1450, color: '#ece6dc', parts: (w, d, h) => { const t = Math.min(750, h * 0.55), m = h - t;
      return [P(0, t - 25, 0, w, 25, d), P(-w / 2 + 15, 0, 0, 30, t - 25, d - 20), P(w / 2 - 15, 0, 0, 30, t - 25, d - 20), P(0, t - 170, 0, w - 60, 145, d - 30),
        P(0, t, -d / 2 + 30, w * 0.7, m, 25), P(0, t + 25, -d / 2 + 44, w * 0.7 - 50, Math.max(10, m - 50), 3, 'mirror')]; } },
    cabinet: { label: '수납장', w: 800, d: 400, h: 900, color: '#efece6', parts: (w, d, h) => { const n = Math.max(1, Math.round(w / 450)), out = [P(0, 50, 0, w, h - 50, d), P(0, 0, 0, w - 40, 50, d - 40, 'dark')];
      for (let i = 1; i < n; i++) out.push(P(-w / 2 + (w / n) * i, 70, d / 2 + 1, 4, h - 90, 3, 'dark'));
      for (let i = 0; i < n; i++) out.push(P(-w / 2 + (w / n) * (i + (i % 2 ? 0.15 : 0.85)), h * 0.55, d / 2 + 8, 12, 140, 14, 'metal'));
      return out; } },
    kimchi: { label: '김치냉장고', w: 795, d: 810, h: 1855, color: '#e9e7e2', parts: (w, d, h) => [P(0, 0, 0, w, h, d), P(0, h * 0.5, d / 2 + 1, w - 20, 4, 3, 'dark'), P(0, h * 0.25, d / 2 + 1, w - 20, 4, 3, 'dark'), P(0, h * 0.5, d / 2 + 1, 4, h * 0.5 - 20, 3, 'dark'),
      P(0, h * 0.92, d / 2 + 12, w * 0.4, 18, 20, 'metal'), P(0, h * 0.46, d / 2 + 12, w * 0.4, 18, 20, 'metal'), P(0, h * 0.21, d / 2 + 12, w * 0.4, 18, 20, 'metal')] },
    styler: { label: '스타일러', w: 445, d: 585, h: 1850, color: '#eceae6', parts: (w, d, h) => [P(0, 0, 0, w, h, d), P(0, 30, d / 2 + 1, w - 30, h - 60, 4, 'screen'), P(w / 2 - 40, h * 0.5, d / 2 + 8, 12, 200, 12, 'metal')] },
    lamp: { label: '스탠드 조명', w: 450, d: 450, h: 1600, color: '#2b2c2f', parts: (w, d, h) => [C(0, 12, 0, Math.min(w, d) * 0.32, 24, 'dark'), C(0, h * 0.42, 0, 12, h * 0.8, 'metal'), C(0, h - 170, 0, Math.min(w, d) / 2, 320, 'shade')] },
    piano: { label: '피아노', w: 1500, d: 600, h: 1250, color: '#1d1d20', parts: (w, d, h) => [P(0, 0, -d / 2 + 160, w, h, 320), P(0, 650, 40, w, 120, d - 80), P(0, 700, d / 2 - 140, w - 160, 25, 150, 'white'), P(-w / 2 + 40, 0, 40, 80, 650, d - 80), P(w / 2 - 40, 0, 40, 80, 650, d - 80)] },
  });
  // 구(화분 잎 등): s:'sph'
  const SPH = (x, y, z, r, m) => ({ s: 'sph', x, y, z, r, m: m || 'leaf' });
  // 3안 제안용: 주방·욕실 설비, 조명, 식물, 커튼, 그림. 색은 가구별로 바꿀 수 있다(it.counter 상판, it.splash 벽타일, it.metal 수전·손잡이).
  Object.assign(KINDS, {
    kitchen: { label: '주방가구(일자)', w: 2800, d: 600, h: 2200, color: '#f1efea', wall: true, parts: (w, d, h) => { const out = [P(0, 0, 25, w - 20, 100, d - 70, 'dark'), P(0, 100, 0, w, 740, d), P(0, 840, 10, w + 10, 30, d + 20, 'counter'),
      P(0, 870, -d / 2 + 6, w, Math.max(10, h - 760 - 870), 10, 'splash'), P(0, h - 760, -d / 2 + 175, w, 760, 350, 'upper')];
      const n = Math.max(2, Math.round(w / 600)); for (let i = 1; i < n; i++) { out.push(P(-w / 2 + (w / n) * i, 110, d / 2 + 1, 3, 720, 2, 'dark')); out.push(P(-w / 2 + (w / n) * i, h - 750, -d / 2 + 351, 3, 740, 2, 'dark')); }
      out.push(P(-w * 0.22, 835, 20, Math.min(780, w * 0.28), 8, 420, 'black'), C(-w * 0.22, 1000, -d / 2 + 90, 14, 330, 'metal'), C(-w * 0.22, 1150, -d / 2 + 160, 12, 150, 'metal', 'z'));
      out.push(P(w * 0.22, 868, 30, 580, 6, 500, 'screen')); return out; } },
    toilet: { label: '양변기', w: 380, d: 700, h: 780, color: '#f7f7f5', parts: (w, d, h) => [P(0, 0, 60, w * 0.62, 380, d * 0.55, 'ceramic'), P(0, 340, 70, w, 60, d * 0.78, 'ceramic'), P(0, 0, -d / 2 + 90, w * 0.95, h, 170, 'ceramic'), P(0, 405, 80, w * 0.96, 20, d * 0.72, 'ceramic')] },
    basin: { label: '세면대·거울', w: 800, d: 470, h: 1900, color: '#e9e3d8', wall: true, parts: (w, d, h) => [P(0, 330, 0, w, 470, d), P(0, 800, 10, w + 10, 90, d + 20, 'ceramic'), P(0, 840, 40, w * 0.55, 52, d * 0.6, 'basinIn'),
      C(0, 960, -d / 2 + 70, 12, 220, 'metal'), C(0, 1060, -d / 2 + 130, 10, 120, 'metal', 'z'), P(0, 1050, -d / 2 + 10, w * 0.9, Math.max(300, h - 1100), 20, 'frame2'), P(0, 1070, -d / 2 + 21, w * 0.9 - 40, Math.max(260, h - 1140), 3, 'mirror'), P(0, 560, d / 2 + 1, w - 30, 4, 3, 'dark')] },
    shower: { label: '샤워 부스', w: 900, d: 900, h: 2000, color: '#cfd8dc', parts: (w, d, h) => [P(0, 0, d / 2 - 15, w, h, 10, 'glass'), P(-w / 2 + 10, 0, d / 2 - 15, 20, h, 22, 'metal'), P(w / 2 - 10, 0, d / 2 - 15, 20, h, 22, 'metal'), P(0, h - 20, d / 2 - 15, w, 20, 22, 'metal'),
      C(w / 2 - 120, h * 0.55, -d / 2 + 60, 14, h * 0.9, 'metal'), C(w / 2 - 120, h - 60, -d / 2 + 180, 110, 12, 'metal'), P(0, 0, 0, w - 20, 8, d - 20, 'tray')] },
    // 욕조: 바닥 + 네 벽(안이 실제로 오목하게)
    bathtub: { label: '욕조', w: 1500, d: 750, h: 550, color: '#f7f7f5', wall: true, parts: (w, d, h) => { const t = 70, b = h - 330;
      return [P(0, 0, 0, w, b, d, 'ceramic'), P(0, b, -d / 2 + t / 2, w, h - b, t, 'ceramic'), P(0, b, d / 2 - t / 2, w, h - b, t, 'ceramic'), P(-w / 2 + t / 2, b, 0, t, h - b, d - 2 * t, 'ceramic'), P(w / 2 - t / 2, b, 0, t, h - b, d - 2 * t, 'ceramic'),
        C(w / 2 - 160, h + 60, -d / 2 + 35, 12, 140, 'metal'), C(w / 2 - 160, h + 120, -d / 2 + 95, 10, 120, 'metal', 'z')]; } },
    pendant: { label: '펜던트 조명', w: 380, d: 380, h: 700, z: 1600, color: '#e9e2d3', parts: (w, d, h) => [C(0, h - (h - 200) / 2, 0, 4, h - 200, 'black'), C(0, 100, 0, Math.min(w, d) / 2, 200, 'shade')] },
    plant: { label: '화분 식물', w: 520, d: 520, h: 1400, color: '#e5ddd0', parts: (w, d, h) => { const r = Math.min(w, d) / 2, ph = Math.min(380, h * 0.3), out = [C(0, ph / 2, 0, r * 0.62, ph, 'pot'), C(0, ph + (h - ph) * 0.3, 0, 18, (h - ph) * 0.6, 'trunk')];
      [[0, 0.78, 0, 0.62], [-0.32, 0.62, 0.18, 0.46], [0.34, 0.66, -0.12, 0.5], [0.1, 0.92, 0.25, 0.42], [-0.15, 0.88, -0.28, 0.44]].forEach(([x, y, z, k]) => out.push(SPH(x * r, ph + (h - ph) * y, z * r, r * k, 'leaf'))); return out; } },
    // 커튼: 레일은 창 폭 전체, 천은 양쪽으로 걷어 둔 모습(창 빛이 들어오게)
    curtain: { label: '커튼', w: 3000, d: 120, h: 2250, color: '#ece6dc', parts: (w, d, h) => { const pw = Math.min(750, w * 0.19), n = Math.max(3, Math.round(pw / 95)), fw = pw / n, out = [P(0, h - 40, -d / 2 + 15, w, 40, 30, 'frame2')];
      [-1, 1].forEach((sd) => { for (let i = 0; i < n; i++) out.push(P(sd * (w / 2 - pw + fw * (i + 0.5)), 0, (i % 2 ? 1 : -1) * d * 0.15, fw * 1.15, h - 40, d * 0.55, 'soft')); }); return out; } },
    art: { label: '그림·액자', w: 800, d: 30, h: 1000, z: 1150, color: '#b9a58a', parts: (w, d, h) => [P(0, 0, 0, w, h, d, 'black'), P(0, 40, d / 2 - 4, w - 80, h - 80, 6, 'white'), P(0, 110, d / 2 + 0.5, w - 220, h - 220, 2)] },
  });
  // 표준 크기(가로×깊이×높이 mm). 침대는 매트리스, 가전은 대표 모델 기준. 실제 가구는 줄자로 재서 고치면 된다.
  const SIZES = {
    bed: [['싱글', 1000, 2000, 900], ['슈퍼싱글', 1100, 2000, 900], ['퀸', 1500, 2000, 950], ['킹', 1600, 2000, 950], ['라지킹', 1800, 2000, 950]],
    sofa: [['1인', 900, 850, 800], ['2인', 1600, 900, 830], ['3인', 2200, 950, 830], ['4인', 2800, 950, 830]],
    wardrobe: [['1칸', 600, 600, 2300], ['2칸', 1200, 600, 2300], ['3칸', 1800, 600, 2300], ['4칸', 2400, 600, 2300]],
    drawer: [['4단', 800, 450, 900], ['5단', 900, 450, 1100], ['와이드', 1200, 450, 750]],
    tvstand: [['1500', 1500, 400, 450], ['1800', 1800, 400, 450], ['2400', 2400, 400, 450]],
    tv: [['55인치', 1230, 60, 710], ['65인치', 1450, 60, 830], ['75인치', 1670, 60, 960], ['85인치', 1900, 60, 1090]],
    desk: [['1000', 1000, 600, 740], ['1200', 1200, 600, 740], ['1400', 1400, 700, 740], ['1600', 1600, 800, 740]],
    table: [['2인', 800, 800, 740], ['4인', 1400, 800, 740], ['6인', 1800, 900, 740], ['원형 4인', 1100, 1100, 740]],
    kitchen: [['2400', 2400, 600, 2200], ['2800', 2800, 600, 2200], ['3200', 3200, 600, 2200]],
    bathtub: [['1500', 1500, 750, 550], ['1700', 1700, 750, 550]],
    curtain: [['거실 창', 3600, 120, 2250], ['방 창', 2000, 120, 2250]],
    shelf: [['600', 600, 300, 1800], ['800', 800, 300, 1800], ['1200', 1200, 300, 1800]],
    fridge: [['양문형', 912, 920, 1853], ['4도어', 912, 930, 1853], ['일반형', 700, 750, 1800]],
    kimchi: [['스탠드형', 795, 810, 1855], ['뚜껑형', 950, 680, 860]],
    washer: [['드럼 21kg', 686, 830, 990], ['드럼 24kg', 700, 850, 1000], ['통돌이', 690, 740, 1050]],
    dryer: [['건조기 19kg', 686, 830, 990], ['건조기 22kg', 700, 850, 1000]],
    styler: [['기본', 445, 585, 1850], ['대형', 465, 600, 1960]],
    rug: [['1400×2000', 2000, 1400, 12], ['1600×2300', 2300, 1600, 12], ['2000×3000', 3000, 2000, 12]],
    coffee: [['1000', 1000, 500, 380], ['1200', 1200, 600, 400]],
    cabinet: [['800', 800, 400, 900], ['1200', 1200, 400, 900]],
    piano: [['업라이트', 1500, 600, 1250], ['디지털', 1350, 400, 850]],
  };
  const GROUPS = [['침실', ['bed', 'wardrobe', 'drawer', 'nightstand', 'vanity']], ['거실', ['sofa', 'tvstand', 'tv', 'coffee', 'rug', 'shelf', 'lamp', 'piano']],
    ['주방·식사', ['kitchen', 'table', 'chair', 'fridge', 'kimchi', 'pendant']], ['욕실', ['toilet', 'basin', 'shower', 'bathtub']], ['공부·작업', ['desk']], ['가전', ['washer', 'dryer', 'styler', 'aircon']], ['꾸밈', ['curtain', 'plant', 'art']], ['기타', ['cabinet', 'box']]];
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
  // 의자는 식탁·책상·화장대 밑으로 밀어 넣을 수 있다(겹침으로 보지 않음)
  const UNDER = { table: 1, desk: 1, vanity: 1, coffee: 0 }, tucks = (a, b) => (a.kind === 'chair' && UNDER[b.kind]) || (b.kind === 'chair' && UNDER[a.kind]);
  // 겹침 검사: 벽(창턱 포함)과 다른 가구. 러그처럼 바닥에 까는 것은 제외. 2mm까지는 맞닿은 것으로 본다.
  function collisions(items, pieces) {
    const bad = {}, fp = {};
    items.forEach((it) => (fp[it.id] = footprint(it)));
    items.forEach((it, i) => { if ((KINDS[it.kind] || {}).flat) return; const [z0, z1] = zOf(it);
      pieces.forEach((p) => { if (vOverlap(z0, z1, p.b, p.t) && satOverlap(fp[it.id], rectPts(pieceRect(p)), 2)) (bad[it.id] = bad[it.id] || []).push('wall'); });
      items.slice(i + 1).forEach((o) => { if ((KINDS[o.kind] || {}).flat || tucks(it, o)) return; const [o0, o1] = zOf(o);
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
    // 벽 가운데(귀퉁이가 가구로 막혔을 때도 다른 각도가 나오게)
    const Q = inset(room.pts, HALF + 380); edges(Q).forEach(([a, b]) => { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1600) return; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, t = free(x, y) && aim(x, y); if (t) out.push({ x, y, t, at: 'side' }); });
    // 점수: 화면(좌우 45°) 안에 가려지지 않고 보이는 가구 수 + 멀리서 넓게 보는지 + 문 앞인지
    const score = (v) => { const a0 = Math.atan2(v.t[1] - v.y, v.t[0] - v.x);
      const seen = mine.filter((it) => { const d = Math.atan2(it.y - v.y, it.x - v.x) - a0, w = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); return w < Math.PI / 4 && sees(v.x, v.y, [it.x, it.y]); }).length;
      // 트인 정도: 화면 안 9방향으로 벽에 닿을 때까지 거리의 평균(가까운 벽이 화면을 막으면 낮다)
      let open = 0; for (let i = -4; i <= 4; i++) { const a = a0 + (i * Math.PI) / 18; let L = 100; while (L < 9000 && inPoly(v.x + Math.cos(a) * L, v.y + Math.sin(a) * L, room.pts)) L += 100; open += L / 9; }
      return seen + open / 1500 + (v.at === 'door' ? 0.5 : v.at === 'corner' ? 0.2 : 0); };
    out.forEach((v) => (v.s = score(v))); out.sort((p, q) => q.s - p.s);
    // 1m 안에 있는 자리는 같은 장면이라 점수 높은 것 하나만 남긴다
    for (let i = 0; i < out.length; i++) for (let j = out.length - 1; j > i; j--) if (Math.hypot(out[j].x - out[i].x, out[j].y - out[i].y) < 1000) out.splice(j, 1);
    if (!out.length) out.push({ x: c[0], y: c[1], t: [c[0] + 1000, c[1]], at: 'center' });
    return out.map((v) => ({ x: Math.round(v.x), y: Math.round(v.y), tx: Math.round(v.t[0]), ty: Math.round(v.t[1]), at: v.at }));
  }
  // 작은 공간(현관·다용도실 등)은 안에 서면 벽만 보인다. 옆 공간에서 문 너머로 들여다보는 자리.
  function outsideViews(room, openings, rooms, items) {
    const nr = inNormal(room.pts), c = centroid(room.pts), out = [], tall = (items || []).filter((it) => solid(it) && (+it.z || 0) < 1400 && (+it.z || 0) + +it.h > 900).map(footprint);
    const clear = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 80); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (tall.some((f) => inPoly(x, y, f))) return false; } return true; };
    edges(room.pts).forEach((e) => { const l = lineOf(e), n = nr(e);
      opsOn(openings, l.axis, l.c).filter((o) => (o.kind === 'door' || o.kind === 'open') && o.a0 >= l.a0 - 1 && o.a1 <= l.a1 + 1).forEach((o) => {
        const m = (o.a0 + o.a1) / 2, px = l.axis === 'h' ? m : l.c, py = l.axis === 'h' ? l.c : m;
        for (const back of [1600, 1300, 1000, 700]) { const x = px - n[0] * back, y = py - n[1] * back, r2 = roomAt(rooms, x, y); if (r2 && r2 !== room && clear(x, y, px + n[0] * 300, py + n[1] * 300)) { out.push({ x: Math.round(x), y: Math.round(y), tx: Math.round(c[0]), ty: Math.round(c[1]), at: 'outside', w: o.a1 - o.a0 }); break; } } }); });
    return out.sort((a, b) => b.w - a.w);
  }
  // 새 가구를 놓을 빈 자리: 방 안에서 벽·다른 가구와 겹치지 않는 곳 중 방 가운데에 가장 가까운 곳. 없으면 null.
  function freeSpot(room, it, items, pieces, avoid) {
    const b = bbox(room.pts), c = centroid(room.pts), [z0, z1] = zOf(it), step = 50, cand = [];
    for (let x = b.x0; x <= b.x1; x += step) for (let y = b.y0; y <= b.y1; y += step) cand.push([x, y]);
    cand.sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1]));
    const walls = pieces.filter((p) => vOverlap(z0, z1, p.b, p.t)).map((p) => rectPts(pieceRect(p)));
    const others = (items || []).filter((o) => o.id !== it.id && solid(o) && vOverlap(z0, z1, ...zOf(o))).map(footprint);
    for (const [x, y] of cand) { const f = footprint(Object.assign({}, it, { x, y }));
      if (!f.every(([px, py]) => inPoly(px, py, room.pts))) continue;
      if (!solid(it)) return { x, y };
      if (walls.some((w) => satOverlap(f, w, 2)) || others.some((o) => satOverlap(f, o, 2)) || (avoid || []).some((z) => satOverlap(f, z, 2))) continue;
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

  // ── 2-2. 문 열림 · 통로 · 맞춤 ──
  // 문짝: o.into = 문이 열려 들어가는 방 id, 'out' = 붙은 방의 바깥쪽(현관문). o.hinge('a0'|'a1')가 없으면 가까운 벽 모서리 쪽에 경첩을 둔다.
  function doors(rooms, openings) {
    const out = [];
    openings.filter((o) => o.kind === 'door' && o.into).forEach((o) => {
      const host = o.into === 'out' ? rooms.find((r) => edges(r.pts).some((e) => { const l = lineOf(e); return l.axis === o.axis && l.c === o.c && o.a0 >= l.a0 && o.a1 <= l.a1; })) : rooms.find((r) => r.id === o.into);
      if (!host) return; const e = edges(host.pts).find((q) => { const l = lineOf(q); return l.axis === o.axis && l.c === o.c && o.a0 >= l.a0 - 1 && o.a1 <= l.a1 + 1; }); if (!e) return;
      const l = lineOf(e), n0 = inNormal(host.pts)(e), n = o.into === 'out' ? [-n0[0], -n0[1]] : n0;
      const end = o.hinge || (o.a0 - l.a0 <= l.a1 - o.a1 ? 'a0' : 'a1'), ha = o[end], fa = end === 'a0' ? o.a1 : o.a0, w = o.a1 - o.a0;
      const pt = (a) => (o.axis === 'h' ? [a, o.c] : [o.c, a]), hinge = pt(ha), closed = pt(fa), open = [hinge[0] + n[0] * w, hinge[1] + n[1] * w];
      const a0 = Math.atan2(closed[1] - hinge[1], closed[0] - hinge[0]), a1 = Math.atan2(open[1] - hinge[1], open[0] - hinge[0]);
      let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const zone = [hinge];
      for (let i = 0; i <= 8; i++) { const a = a0 + (da * i) / 8; zone.push([hinge[0] + Math.cos(a) * w, hinge[1] + Math.sin(a) * w]); }
      out.push({ id: o.id, o, w, hinge, closed, open, n, a0, da, zone, room: o.into === 'out' ? null : o.into });
    });
    return out;
  }
  // 문이 열리는 자리를 막는 가구 {가구id: [문id]}. 바닥에 까는 것과 문 위(2m 넘는 높이)에 단 것은 뺀다.
  function doorBlocks(items, doorList) {
    const out = {};
    (items || []).forEach((it) => { if (!solid(it) || (+it.z || 0) >= 1900) return; const f = footprint(it);
      doorList.forEach((d) => { if (satOverlap(f, d.zone, 5)) (out[it.id] = out[it.id] || []).push(d.id); }); });
    return out;
  }
  // 사방으로 가장 가까운 벽이나 가구까지 거리 {left:{d, by:'wall'|가구id}, ...}. 통로 폭을 볼 때 쓴다.
  function gaps(it, items, pieces) {
    const b = bbox(footprint(it)), [z0, z1] = zOf(it), out = { left: null, right: null, up: null, down: null };
    const obs = pieces.filter((p) => vOverlap(z0, z1, p.b, p.t)).map((p) => ({ r: pieceRect(p), by: 'wall' }))
      .concat(solid(it) ? (items || []).filter((o) => o.id !== it.id && solid(o) && vOverlap(z0, z1, ...zOf(o))).map((o) => ({ r: bbox(footprint(o)), by: o.id })) : []);
    const set = (k, d, by) => { if (d >= -2 && (out[k] === null || d < out[k].d)) out[k] = { d: Math.round(Math.max(0, d)), by }; };
    obs.forEach(({ r, by }) => {
      if (r.y1 > b.y0 + 1 && r.y0 < b.y1 - 1) { if (r.x1 <= b.x0 + 2) set('left', b.x0 - r.x1, by); if (r.x0 >= b.x1 - 2) set('right', r.x0 - b.x1, by); }
      if (r.x1 > b.x0 + 1 && r.x0 < b.x1 - 1) { if (r.y1 <= b.y0 + 2) set('up', b.y0 - r.y1, by); if (r.y0 >= b.y1 - 2) set('down', r.y0 - b.y1, by); } });
    return out;
  }
  const AISLE = 600; // 사람이 지나가는 통로 최소 폭(mm). 150mm 이상 이보다 좁으면 「좁음」으로 알린다(화면 쪽에서 판단).
  // 끌어 옮길 때 맞춤: 벽 면에 맞대기, 다른 가구에 맞대기, 가장자리·가운데 줄 맞추기. tol(mm) 안이면 붙인다.
  function snapMove(it, x, y, items, pieces, tol) {
    const m = Object.assign({}, it, { x, y }), b = bbox(footprint(m)), [z0, z1] = zOf(it), best = { x: null, y: null };
    const E = { x: [b.x0, (b.x0 + b.x1) / 2, b.x1], y: [b.y0, (b.y0 + b.y1) / 2, b.y1] }, rank = { wall: 0, flush: 1, align: 2 };
    const offer = (ax, d, at, span, kind) => { if (Math.abs(d) > tol) return; const c = best[ax];
      if (!c || Math.abs(d) < Math.abs(c.d) - 1 || (Math.abs(Math.abs(d) - Math.abs(c.d)) <= 1 && rank[kind] < rank[c.kind])) best[ax] = { d, at, span, kind }; };
    pieces.forEach((p) => { if (!vOverlap(z0, z1, p.b, p.t)) return; const r = pieceRect(p);
      if (r.y1 > b.y0 && r.y0 < b.y1) { const sp = [Math.max(r.y0, b.y0 - 400), Math.min(r.y1, b.y1 + 400)]; if (r.x1 <= b.x0 + tol) offer('x', r.x1 - b.x0, r.x1, sp, 'wall'); if (r.x0 >= b.x1 - tol) offer('x', r.x0 - b.x1, r.x0, sp, 'wall'); }
      if (r.x1 > b.x0 && r.x0 < b.x1) { const sp = [Math.max(r.x0, b.x0 - 400), Math.min(r.x1, b.x1 + 400)]; if (r.y1 <= b.y0 + tol) offer('y', r.y1 - b.y0, r.y1, sp, 'wall'); if (r.y0 >= b.y1 - tol) offer('y', r.y0 - b.y1, r.y0, sp, 'wall'); } });
    (items || []).forEach((o) => { if (o.id === it.id) return; const q = bbox(footprint(o)), Q = { x: [q.x0, (q.x0 + q.x1) / 2, q.x1], y: [q.y0, (q.y0 + q.y1) / 2, q.y1] };
      if (Math.hypot(o.x - x, o.y - y) > 5000) return; const both = solid(o) && solid(it) && vOverlap(z0, z1, ...zOf(o));
      [['x', 'y'], ['y', 'x']].forEach(([ax, ot]) => { const sp = [Math.min(Q[ot][0], E[ot][0]), Math.max(Q[ot][2], E[ot][2])];
        if (both && Q[ot][2] > E[ot][0] - 50 && Q[ot][0] < E[ot][2] + 50) { offer(ax, Q[ax][2] - E[ax][0], Q[ax][2], sp, 'flush'); offer(ax, Q[ax][0] - E[ax][2], Q[ax][0], sp, 'flush'); }
        for (let i = 0; i < 3; i++) offer(ax, Q[ax][i] - E[ax][i], Q[ax][i], sp, 'align'); }); });
    const g = (ax) => best[ax] && { axis: ax, at: Math.round(best[ax].at), a0: Math.round(best[ax].span[0]), a1: Math.round(best[ax].span[1]), kind: best[ax].kind };
    return { x: Math.round(x + (best.x ? best.x.d : 0)), y: Math.round(y + (best.y ? best.y.d : 0)), guides: [g('x'), g('y')].filter(Boolean) };
  }
  // 방 안에서 걸어갈 수 있는 자리: 방 안이고, 벽과 가구에서 r(mm) 떨어진 곳
  function walkable(x, y, rooms, items, pieces, r) {
    r = r || 180; if (!roomAt(rooms, x, y)) return false; const s = sq(x, y, r);
    if (pieces.some((p) => p.b < 1500 && satOverlap(s, rectPts(pieceRect(p)), 0))) return false;
    return !(items || []).some((it) => solid(it) && (+it.z || 0) < 1500 && satOverlap(s, footprint(it), 0));
  }

  // 방 이름표 자리: 이름표(w×h mm)가 방 안에 들어가고 가구·문 열림 자리와 겹치지 않는 곳 중 방 가운데에 가까운 곳
  function labelSpot(room, items, zones, w, h) {
    const b = bbox(room.pts), c = centroid(room.pts), m = HALF + 40, cand = [];
    for (let x = b.x0 + m + w / 2; x <= b.x1 - m - w / 2; x += 125) for (let y = b.y0 + m + h / 2; y <= b.y1 - m - h / 2; y += 125) cand.push([x, y]);
    cand.sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1]));
    const blocks = (items || []).filter(solid).map(footprint).concat(zones || []);
    for (const [x, y] of cand) { const r = [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
      if (r.every(([px, py]) => inPoly(px, py, room.pts)) && !blocks.some((f) => satOverlap(r, f, 0))) return [x, y]; }
    return c;
  }

  // ── 3. 자재 ──
  // 샘플창고 자재 종류: 1 벽지, 2 장판, 4 마루, 5 필름
  const TYPES = { 1: '벽지', 2: '장판', 4: '마루', 5: '필름' };
  const numIn = (s) => { const m = String(s || '').match(/(?:^|[^0-9])(\d{2,4})(?:스퀘어|mm|$|[^0-9])/); return m ? +m[1] : 0; };
  // 자재 정보로 처음 값을 정한다. 모든 값은 편집 화면에서 바꿀 수 있다.
  function presetFor(it) {
    const t = +it.type, tex = (it.texture || []).join(','), sub = it.subCategory || '', cat = it.mainCategory || '', nm = `${it.name || ''} ${sub}`;
    const has = (k) => !!it[k], first = (...ks) => ks.find(has) || 'thumbnail';
    // 벽지 사진 고르기: 「사진 2」가 A4 백색 용지 위 견본이면 그 사진(평평하고 흰 종이로 색 보정 가능), 없으면 평평한 전체 견본 「사진 1」의
    // 왼쪽 위(오른쪽 아래 비교 칩을 피해서), 둘 다 없을 때만 휘어진 근접 사진
    if (t === 1) { const a4 = /_sub2\./.test(it.subImage2 || ''), flat = !a4 && has('subImage1');
      return { use: 'wall', mode: 'cont', img: a4 ? 'subImage2' : flat ? 'subImage1' : first('mainVideoThumbnail', 'thumbnail'), sheet: !flat, paper: a4, inner: a4 ? [0.1, 0.1, 0.9, 0.9] : [0.06, 0.06, 0.94, 0.94], sheetW: a4 ? 170 : 210,
        fixed: flat ? { x: 0.05, y: 0.05, w: 0.55, h: 0.38 } : null, imgW: flat ? 233 : 0,
      gloss: cat === '실크' ? 0.32 : 0.1, bump: /직물|회벽/.test(tex) ? 0.75 : 0.5, pearl: /유펄/.test(tex) || it.hasPearl ? 0.6 : 0 }; }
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
    KINDS, SIZES, GROUPS, parts, footprint, satOverlap, collisions, clearance, centroid, viewpoints, outsideViews, freeSpot, wallGap, wallSnap, doors, doorBlocks, gaps, AISLE, snapMove, walkable, labelSpot,
    TYPES, presetFor, numIn, S2L, l2s, fromRGBA, toRGBA, meanLin, delight, makeTileable, tileAxis, layUnits, heightOf, normalMap, roughMap, glossToRough, calibTarget, gainFor, applyGain, autoCrop, buildMaps, PAPER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SIMCORE = api;
})(this);
