/* 3D 가상 배치 — 2D 평면도 그리기 (canvas 2D)
   「방 안에서」의 작은 평면도와 「배치도 저장(PNG)」이 함께 쓴다. 좌표는 평면도 mm, 화면은 축척 k(px/mm).
   o = { C(SIMCORE), rooms, openings, pieces, doors, items, bx(그릴 범위 mm), k, ox, oy, detail: 'mini'|'full', hiRoom, bad, blocked } */
const INK = '#2b2f36', ROOM = '#f6f3ed', WET = '#e8edf0', OUT = '#eeeeec';

export function drawPlan(g, o) {
  const { C, k } = o, full = o.detail === 'full';
  const P = (x, y) => [(x - o.bx.x0) * k + o.ox, (y - o.bx.y0) * k + o.oy];
  const poly = (pts) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p[0], p[1]))); g.closePath(); };
  const rect = (x0, y0, x1, y1) => { const a = P(x0, y0), b = P(x1, y1); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; };
  const px = (mm) => mm * k;

  // 방 바닥
  o.rooms.forEach((r) => { poly(r.pts); g.fillStyle = r.id === o.hiRoom ? '#fff3dc' : /balc|store/.test(r.id) ? OUT : r.wet ? WET : ROOM; g.fill(); });

  // 가구(바닥에 까는 것 먼저)
  const items = (o.items || []).slice().sort((a, b) => (C.KINDS[b.kind] || {}).flat - (C.KINDS[a.kind] || {}).flat || (+a.z || 0) - (+b.z || 0));
  items.forEach((it) => {
    const flat = (C.KINDS[it.kind] || {}).flat, warn = (o.bad && o.bad[it.id]) || (o.blocked && o.blocked[it.id]);
    poly(C.footprint(it));
    if (o.sel === it.id) g.fillStyle = '#2f74d0'; else g.fillStyle = flat ? 'rgba(170,160,140,.22)' : full ? '#e9e1d3' : '#b9ad99';
    g.fill();
    if (full || flat) { g.lineWidth = Math.max(1, px(14)); g.strokeStyle = warn ? '#e5484d' : flat ? '#a89f8e' : '#8a7f6e'; g.setLineDash(flat ? [px(60), px(40)] : []); g.stroke(); g.setLineDash([]); }
    if (full && !flat) { // 앞쪽 표시: 앞면 가운데에 짧은 선
      const r = ((+it.rot || 0) * Math.PI) / 180, fx = -Math.sin(r), fy = Math.cos(r), hd = it.d / 2, L = Math.min(it.w, it.d) * 0.18;
      const a = P(it.x + fx * (hd - L), it.y + fy * (hd - L)), b = P(it.x + fx * hd, it.y + fy * hd);
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineWidth = Math.max(1, px(12)); g.strokeStyle = '#8a7f6e'; g.stroke();
    }
  });

  // 벽(창턱은 창 기호로 따로 그린다)
  g.fillStyle = INK;
  o.pieces.forEach((p) => { if (p.b > 0 || p.sill) return; const r = C.pieceRect(p); g.fillRect(...rect(r.x0, r.y0, r.x1, r.y1)); });
  // 창: 흰 틀 + 유리선
  o.openings.filter((w) => w.kind === 'window' || w.kind === 'slide').forEach((w) => {
    const H = C.HALF, r = w.axis === 'h' ? [w.a0, w.c - H, w.a1, w.c + H] : [w.c - H, w.a0, w.c + H, w.a1];
    g.fillStyle = '#fff'; g.fillRect(...rect(...r)); g.lineWidth = Math.max(1, px(10)); g.strokeStyle = INK; g.strokeRect(...rect(...r));
    g.beginPath(); if (w.axis === 'h') { g.moveTo(...P(w.a0, w.c)); g.lineTo(...P(w.a1, w.c)); } else { g.moveTo(...P(w.c, w.a0)); g.lineTo(...P(w.c, w.a1)); } g.stroke();
  });
  // 문: 문짝과 열리는 호
  (o.doors || []).forEach((d) => {
    const h = P(...d.hinge), e = P(...d.open);
    g.beginPath(); g.moveTo(...h); g.lineTo(...e); g.lineWidth = Math.max(1.2, px(30)); g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(h[0], h[1], px(d.w), d.a0, d.a0 + d.da, d.da < 0); g.lineWidth = Math.max(0.8, px(9)); g.setLineDash(full ? [px(50), px(35)] : []); g.strokeStyle = '#6b7380'; g.stroke(); g.setLineDash([]);
  });
  if (!full) return;

  // 글자: 흰 테두리를 둘러 바닥·가구 위에서도 읽히게
  const text = (s, x, y, size, color, weight, align) => { g.font = `${weight || 600} ${size}px Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`; g.textAlign = align || 'center'; g.textBaseline = 'middle';
    g.lineWidth = Math.max(2, size * 0.28); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineJoin = 'round'; g.strokeText(s, x, y); g.fillStyle = color || INK; g.fillText(s, x, y); };
  const fit = (s, size, maxW, weight) => { g.font = `${weight || 600} ${size}px sans-serif`; return g.measureText(s).width <= maxW; };
  items.forEach((it) => {
    const flat = (C.KINDS[it.kind] || {}).flat, b = C.bbox(C.footprint(it)), w = px(b.x1 - b.x0), h = px(b.y1 - b.y0), c = flat ? [P(it.x, b.y0)[0], P(it.x, b.y0)[1] + o.font * 1.6] : P(it.x, it.y), name = it.name || (C.KINDS[it.kind] || C.KINDS.box).label, dims = `${it.w}×${it.d}`;
    let size = o.font; while (size > 9 && !fit(name, size, w - 6)) size -= 1;
    if (size < 9 || h < size * 1.2) return;
    const two = h > size * 2.7 && fit(dims, size * 0.82, w - 6, 500);
    text(name, c[0], c[1] - (two ? size * 0.55 : 0), size, '#3a3127', 700);
    if (two) text(dims, c[0], c[1] + size * 0.6, Math.round(size * 0.82), '#6b6052', 500);
  });
  // 방 이름·넓이: 가구와 문 열림을 피한 빈 자리에
  const zones = (o.doors || []).map((d) => d.zone), fs = Math.round(o.font * 0.86);
  o.rooms.forEach((r) => { const area = Math.abs(r.pts.reduce((s, p, i) => { const q = r.pts[(i + 1) % r.pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2e6, label = `${r.name.replace(/\(.*\)/, '')} ${area.toFixed(1)}㎡`;
    g.font = `650 ${fs}px sans-serif`; const wmm = (g.measureText(label).width + 8) / k, hmm = (fs * 1.5) / k, c = C.labelSpot(r, o.items, zones, wmm, hmm), a = P(c[0], c[1]);
    text(label, a[0], a[1], fs, '#5b6470', 650); });

  // 전체 치수(위·왼쪽)
  const B = o.house, dim = (x0, y0, x1, y1, label, vertical) => {
    g.lineWidth = 1; g.strokeStyle = '#7a828d'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    const t = 6; g.beginPath(); if (vertical) { g.moveTo(x0 - t, y0); g.lineTo(x0 + t, y0); g.moveTo(x1 - t, y1); g.lineTo(x1 + t, y1); } else { g.moveTo(x0, y0 - t); g.lineTo(x0, y0 + t); g.moveTo(x1, y1 - t); g.lineTo(x1, y1 + t); } g.stroke();
    if (vertical) { g.save(); g.translate(x0 - 4, (y0 + y1) / 2); g.rotate(-Math.PI / 2); text(label, 0, -10, Math.round(o.font * 0.86), '#4e5968', 600); g.restore(); } else text(label, (x0 + x1) / 2, y0 - 12, Math.round(o.font * 0.86), '#4e5968', 600);
  };
  if (B) { const a = P(B.x0, B.y0), b = P(B.x1, B.y1), off = o.font * 2.2;
    dim(a[0], a[1] - off, b[0], a[1] - off, `${(B.x1 - B.x0).toLocaleString()}`, false);
    dim(a[0] - off, a[1], a[0] - off, b[1], `${(B.y1 - B.y0).toLocaleString()}`, true); }
}

// 나침반: northDeg = 화면에서 북쪽 방향 각도(캔버스 기준, 0 = 오른쪽, 시계 방향)
export function drawCompass(g, x, y, r, northDeg) {
  const a = (northDeg * Math.PI) / 180; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#9aa1ab'; g.stroke();
  g.beginPath(); g.moveTo(0, -r * 0.8); g.lineTo(r * 0.32, r * 0.35); g.lineTo(0, r * 0.15); g.lineTo(-r * 0.32, r * 0.35); g.closePath(); g.fillStyle = '#e5484d'; g.fill();
  g.rotate(-(a + Math.PI / 2)); g.font = `700 ${Math.round(r * 0.55)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK;
  g.fillText('N', Math.cos(a) * (r + r * 0.55), Math.sin(a) * (r + r * 0.55)); g.restore();
}
