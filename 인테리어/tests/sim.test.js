// 실행: node tests/sim.test.js
const assert = require('assert');
const C = require('../js/sim-core.js');
const D = require('../js/data.js');

// ── 벽 ──
const pieces = C.wallPieces(D.rooms, D.openings, 2300);
assert(pieces.length > 20, '벽 덩어리 생성');
pieces.forEach((p) => { assert(p.a1 > p.a0 && p.t > p.b, `빈 벽 없음 ${JSON.stringify(p)}`); assert(p.axis === 'h' || p.axis === 'v'); });
// 개구부(open)에는 벽이 없다: 복도-거실 사이 y=4200, x 5300~7100
assert(!pieces.some((p) => p.axis === 'h' && p.c === 4200 && p.a0 < 7000 && p.a1 > 5400), '복도-거실 사이는 트여 있다');
// 문 자리에는 문 위 인방만 있다
const door = D.openings.find((o) => o.id === 'o_bed2');
const atDoor = pieces.filter((p) => p.axis === 'h' && p.c === 2700 && p.a0 >= door.a0 && p.a1 <= door.a1);
assert(atDoor.length === 1 && atDoor[0].b === door.t && atDoor[0].t === 2300, '문 위에는 인방만 남는다');
// 창 자리에는 창턱과 인방
const win = D.openings.find((o) => o.id === 'o_bed3_win');
const atWin = pieces.filter((p) => p.axis === 'v' && p.c === 10700 && p.a0 >= win.a0 && p.a1 <= win.a1).sort((a, b) => a.b - b.b);
assert(atWin.length === 2 && atWin[0].t === win.b && atWin[1].b === win.t, '창 자리에는 창턱과 인방');
// 벽 낮추기(잘라 보기)
assert(C.wallPieces(D.rooms, D.openings, 2300, 1000).every((p) => p.t <= 1000), '잘라 보기 높이 적용');

// 방 안쪽 들이기: 안방은 사방 75mm씩 줄어든다
const bed1 = D.rooms.find((r) => r.id === 'r_bed1');
assert.deepStrictEqual(C.inset(bed1.pts, 75), [[1475, 75], [5225, 75], [5225, 4125], [1475, 4125]]);
// ㄱ자 거실: 들어간 모서리도 맞게
const lv = C.inset(D.rooms.find((r) => r.id === 'r_living').pts, 75);
assert.deepStrictEqual(lv[2], [7025, 6975], 'ㄱ자 안쪽 모서리 ' + JSON.stringify(lv));
// 벽지 면: 안쪽을 향하고, 문 자리는 비운다
const f2 = C.roomFaces(D.rooms.find((r) => r.id === 'r_bed2'), D.openings, 2300);
f2.forEach((f) => { const mid = f.axis === 'h' ? [(f.a0 + f.a1) / 2 + f.n[0] * 100, f.c + f.n[1] * 100] : [f.c + f.n[0] * 100, (f.a0 + f.a1) / 2 + f.n[1] * 100]; assert(C.inPoly(mid[0], mid[1], D.rooms.find((r) => r.id === 'r_bed2').pts), '면의 법선은 방 안쪽'); });
assert(f2.some((f) => f.axis === 'h' && f.c > 2600 && f.b === door.t), '침실2 문 위 벽지');
assert(!f2.some((f) => f.axis === 'h' && f.c > 2600 && f.b === 0 && f.a0 < door.a1 - 1 && f.a1 > door.a0 + 1), '침실2 문 자리는 비어 있다');
assert.strictEqual(C.roomAt(D.rooms, 3000, 2000).id, 'r_bed1');
assert.strictEqual(C.roomAt(D.rooms, 8000, 7500).id, 'r_living', 'ㄱ자 거실 아래쪽(주방)');

// ── 가구 ──
const bed = { id: 'a', kind: 'bed', x: 3350, y: 1000, w: 1500, d: 2000, h: 950, rot: 0 };
let cl = C.clearance(bed, pieces);
assert.deepStrictEqual([cl.left, cl.right], [3350 - 750 - 1475, 5225 - (3350 + 750)], '침대에서 벽까지 거리 ' + JSON.stringify(cl));
assert(C.collisions([bed], pieces).a, '침대가 위쪽 벽(y=0)에 박혀 있음');
bed.y = 75 + 1000; assert(!C.collisions([bed], pieces).a, '벽에 딱 붙이면 겹치지 않음');
cl = C.clearance(bed, pieces); assert.strictEqual(cl.up, 0);
const tbl = { id: 'b', kind: 'table', x: 3350, y: 1900, w: 800, d: 600, h: 740, rot: 0 };
assert.deepStrictEqual(C.collisions([bed, tbl], pieces).b, ['a'], '가구끼리 겹침');
tbl.z = 960; assert(!C.collisions([bed, tbl], pieces).b, '높이가 다르면 겹치지 않음(벽걸이 등)');
const rug = { id: 'c', kind: 'rug', x: 3350, y: 1900, w: 2000, d: 1400, h: 12 }; assert(!C.collisions([bed, rug], pieces).c, '러그는 겹쳐도 된다');
// 회전: 90도 돌리면 가로·세로가 바뀐다
const fp = C.bbox(C.footprint({ x: 0, y: 0, w: 1000, d: 400, rot: 90 })); assert(Math.abs(fp.x1 - fp.x0 - 400) < 1e-6 && Math.abs(fp.y1 - fp.y0 - 1000) < 1e-6);
// 창턱 아래 낮은 가구는 창 앞에 둘 수 있고, 키 큰 가구는 창턱과 겹친다
const low = { id: 'd', kind: 'drawer', x: 10700 - 75 - 225, y: 5500, w: 900, d: 450, h: 800, rot: 90 }; assert(!C.collisions([low], pieces).d, '창 아래 낮은 서랍장');
low.h = 1200; assert(!C.collisions([low], pieces).d, '창 자리는 벽이 없다(창턱 높이 위)');
low.x = 10700 - 75 - 225 + 100; assert(C.collisions([low], pieces).d, '벽에 박히면 겹침');
Object.entries(C.KINDS).forEach(([k, v]) => { const ps = v.parts(v.w, v.d, v.h); assert(ps.length > 0, k); ps.forEach((p) => { if (p.s === 'box') assert(p.y - p.h / 2 >= -0.01 && p.y + p.h / 2 <= v.h + 0.01, `${k} 부품이 높이 안에 있다`); }); });

// ── 자재 ──
assert.strictEqual(C.numIn('그랜드본오크165'), 165); assert.strictEqual(C.numIn('무이네라이트_600스퀘어'), 600); assert.strictEqual(C.numIn('강165_데이라이트'), 165); assert.strictEqual(C.numIn('이모션블랑3'), 0);
let pr = C.presetFor({ type: 4, mainCategory: '강마루', subCategory: '그랜드텍스쳐_165', name: '그랜드본오크165', texture: ['오크'], subImage1: 'x' });
assert(pr.mode === 'plank' && pr.unit.w === 165 && pr.unit.l === 1220 && !pr.unit.fromAspect && pr.img === 'subImage1');
pr = C.presetFor({ type: 4, mainCategory: '보드마루', subCategory: 'SB스톤 스퀘어', name: '무이네라이트_600스퀘어', texture: ['대리석'] });
assert(pr.mode === 'tile' && pr.unit.w === 600 && pr.unit.l === 600 && !pr.unit.fromAspect);
pr = C.presetFor({ type: 1, mainCategory: '실크', texture: ['페인트', '유펄'], mainVideoThumbnail: 'x' }); assert(pr.pearl > 0 && pr.mode === 'cont' && pr.img === 'mainVideoThumbnail');
pr = C.presetFor({ type: 5, subCategory: '수퍼매트', subImage3: 'x' }); assert(pr.gloss < 0.1);

// 결정적인 의사 난수 무늬
const noise = (w, h, seed) => { let s = seed; const o = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { s = (s * 1103515245 + 12345) >>> 0; const v = 90 + (s >>> 24) % 80; o[i * 4] = v; o[i * 4 + 1] = v * 0.9; o[i * 4 + 2] = v * 0.7; o[i * 4 + 3] = 255; } return o; };
// 이음매: 반복할 때 맞닿는 가장자리의 차이가 내부 이웃 픽셀 차이 수준이어야 한다
const W = 64, Hh = 48, src = noise(W, Hh, 3);
const tl = C.makeTileable(C.fromRGBA(src, W, Hh), 0.2);
const px = (im, x, y) => im.d[(y * im.w + x) * 3];
let edge = 0, inner = 0; for (let y = 0; y < Hh; y++) { edge += Math.abs(px(tl, W - 1, y) - px(tl, 0, y)); inner += Math.abs(px(tl, 10, y) - px(tl, 11, y)); }
assert(edge <= inner * 1.3, `가로 이음매 ${edge.toFixed(3)} vs 내부 ${inner.toFixed(3)}`);
// 가장 밝기 차이가 큰 원본 가장자리(그대로 반복하면 생기는 단차)보다 작아야 한다
const raw = C.fromRGBA(src, W, Hh); let rawEdge = 0; for (let y = 0; y < Hh; y++) rawEdge += Math.abs(px(raw, W - 1, y) - px(raw, 0, y));
// 분산 보존: 섞은 뒤에도 대비가 크게 줄지 않는다
const sd = (im) => { const m = C.meanLin(im)[0]; let v = 0; for (let i = 0; i < im.w * im.h; i++) v += (im.d[i * 3] - m) ** 2; return Math.sqrt(v / (im.w * im.h)); };
assert(sd(tl) > sd(raw) * 0.85, `대비 유지 ${sd(tl)} / ${sd(raw)}`);
assert(Math.abs(C.meanLin(tl)[0] - C.meanLin(raw)[0]) < 0.01, '평균 색 유지');

// 조명 얼룩 제거: 왼쪽이 어둡고 오른쪽이 밝은 사진 → 평평해진다
const grad = new Uint8ClampedArray(80 * 40 * 4); for (let y = 0; y < 40; y++) for (let x = 0; x < 80; x++) { const v = 60 + x * 2, i = (y * 80 + x) * 4; grad[i] = grad[i + 1] = grad[i + 2] = v; grad[i + 3] = 255; }
const dl = C.delight(C.fromRGBA(grad, 80, 40), 0.18); assert(px(dl, 70, 20) / px(dl, 10, 20) < 1.6, '밝기 흐름 완화 ' + (px(dl, 70, 20) / px(dl, 10, 20)).toFixed(2));

// 판재 배치: 세로로 이어 붙여도 맞고, 홈이 있다
const plank = C.fromRGBA(noise(16, 100, 9), 16, 100);
const L = C.layUnits(plank, { cols: 4, rows: 1, stagger: 'rand', groove: 2, seed: 5 });
assert(L.img.w === 64 && L.img.h === 100);
assert(L.groove[0 * 64 + 0] < -0.5 && L.groove[50 * 64 + 8] === 0, '판재 테두리에 홈');
// 열마다 이음매 위치가 다르다
const joints = [0, 1, 2, 3].map((c) => [...Array(100).keys()].filter((y) => L.groove[y * 64 + c * 16 + 8] < -0.5));
assert(new Set(joints.map((j) => j.join())).size >= 3, '엇갈려 깔기 ' + JSON.stringify(joints));
// 평평한 높이 → 노멀은 위(0.5, 0.5, 1)
const nm = C.normalMap(new Float32Array(16), 4, 4, 3); assert(Math.abs(nm[0] - 127.5) <= 1 && Math.abs(nm[1] - 127.5) <= 1 && nm[2] === 255);
// 광택 → 거칠기
assert(C.glossToRough(0) > 0.85 && C.glossToRough(1) < 0.1);
const maps = C.buildMaps(noise(32, 32, 1), 32, 32, { mode: 'cont', gloss: 0.5, bump: 0.5 }); assert(maps.base.length === 32 * 32 * 4 && maps.normal.length === maps.base.length && maps.rough.length === maps.base.length);
const pm = C.buildMaps(noise(20, 120, 2), 20, 120, { mode: 'plank', gloss: 0.4, bump: 0.3 }); assert(pm.w === 80 && pm.h === 120);
// 실물 보정: 흰 종이가 노랗게 찍혀도(조명색) 샘플의 원래 색을 되찾는다
const white = [0.8, 0.7, 0.5], sample = [0.4, 0.35, 0.25]; const tg = C.calibTarget(sample, white);
assert(tg.every((v) => Math.abs(v - 0.5 * C.PAPER) < 1e-9), '조명색 상쇄');
const g = C.gainFor([0.2, 0.2, 0.2], tg); assert(Math.abs(g[0] - 0.5 * C.PAPER / 0.2) < 1e-9);

// 자동 자르기: 밝은 배경 위 어두운 판재 + 가는 치수선
const AW = 120, AH = 160, a = new Uint8ClampedArray(AW * AH * 4).fill(235);
for (let y = 20; y < 140; y++) for (let x = 40; x < 60; x++) { const i = (y * AW + x) * 4; a[i] = 170; a[i + 1] = 130; a[i + 2] = 90; }
for (let y = 20; y < 140; y++) { const i = (y * AW + 70) * 4; a[i] = a[i + 1] = a[i + 2] = 60; } // 치수선
const ac = C.autoCrop(a, AW, AH);
assert(ac.found && Math.abs(ac.x * AW - 40) < 3.5 && Math.abs((ac.x + ac.w) * AW - 60) < 3.5 && Math.abs(ac.y * AH - 20) < 4 && (ac.x + ac.w) * AW < 66, '판재만 잡히고 치수선은 빠진다 ' + JSON.stringify(ac));
// 배경과 색이 거의 같은 시트(크림색 종이 on 밝은 회색)도 곧은 가장자리로 찾는다
const sh = new Uint8ClampedArray(AW * AH * 4); for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) { const i = (y * AW + x) * 4, inS = x >= 25 && x < 95 && y >= 30 && y < 130, v = inS ? 228 + ((x * 7 + y * 13) % 5) : 222 + Math.round(y / 40); sh[i] = v; sh[i + 1] = v; sh[i + 2] = inS ? v - 6 : v; sh[i + 3] = 255; }
const sc = C.autoCrop(sh, AW, AH); assert(sc.found && Math.abs(sc.x * AW - 25) < 4 && Math.abs((sc.x + sc.w) * AW - 95) < 4 && Math.abs(sc.y * AH - 30) < 4 && Math.abs((sc.y + sc.h) * AH - 130) < 4, '연한 시트 ' + JSON.stringify(sc));

// 도면 실내 합계가 건축물대장 전용면적과 맞는다 (발코니·창고 제외)
const ar = (pts) => Math.abs(pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2e6;
const innerArea = D.rooms.filter((r) => !['r_balc', 'r_store'].includes(r.id)).reduce((sum, r) => sum + ar(r.pts), 0);
assert(Math.abs(innerArea / D.unit.exclusive - 1) < 0.03, `실내 ${innerArea}㎡ vs 전용 ${D.unit.exclusive}㎡`);
// 모든 개구부는 실제 벽선 위에 있다
const lines = C.wallLines(D.rooms); D.openings.forEach((o) => assert(lines.some((l) => l.axis === o.axis && l.c === o.c && l.iv.some(([s0, e0]) => o.a0 >= s0 && o.a1 <= e0)), `${o.id}가 벽선 위에 없음`));
assert.strictEqual(D.openings.find((o) => o.id === 'o_bed2_win').c, 10700, '침실2 창은 현관 쪽 바깥벽');

// ── 배치 도우미 ──
{
  const P = C.wallPieces(D.rooms, D.openings, 2300), room = (id) => D.rooms.find((r) => r.id === id);
  // 방 안에서 볼 자리: 모든 방에 하나 이상, 자리는 방 안, 바라보는 선은 방 밖으로 나가지 않는다
  D.rooms.forEach((r) => { const v = C.viewpoints(r, D.openings, []); assert(v.length >= 1, r.id);
    v.forEach((p) => { assert(C.inPoly(p.x, p.y, r.pts), `${r.id} 자리가 방 밖`); for (let k = 0.05; k < 1; k += 0.05) assert(C.inPoly(p.x + (p.tx - p.x) * k, p.y + (p.ty - p.y) * k, r.pts), `${r.id} 시선이 벽을 지남`); }); });
  // 가구 위에는 서지 않고, 가구가 화면 안에 들어오는 자리를 먼저 고른다
  const bed = { id: 'b', kind: 'bed', x: 3350, y: 1075, w: 1500, d: 2000, h: 950, rot: 0 };
  const vb = C.viewpoints(room('r_bed1'), D.openings, [bed]);
  vb.forEach((p) => assert(!C.satOverlap([[p.x - 1, p.y - 1], [p.x + 1, p.y - 1], [p.x + 1, p.y + 1], [p.x - 1, p.y + 1]], C.footprint(bed), 0), '침대 위에 섬'));
  const a0 = Math.atan2(vb[0].ty - vb[0].y, vb[0].tx - vb[0].x), d0 = Math.atan2(bed.y - vb[0].y, bed.x - vb[0].x);
  assert(Math.abs(Math.atan2(Math.sin(d0 - a0), Math.cos(d0 - a0))) < Math.PI / 4, '첫 자리에서 침대가 화면 안');
  // ㄱ자 거실: 꺾인 벽 너머를 보지 않는다(위 시선 검사로 확인), 자리가 여러 개
  assert(C.viewpoints(room('r_living'), D.openings, []).length >= 4);
  // 빈 자리: 빈 방이면 겹치지 않는 자리, 이미 있는 가구와 겹치지 않음
  const dr = { id: 'n', kind: 'drawer', x: 0, y: 0, w: 900, d: 450, h: 1000, rot: 0 };
  const sp = C.freeSpot(room('r_bed1'), dr, [bed], P); assert(sp, '빈 자리 있음');
  const placed = Object.assign({}, dr, sp); assert(!C.collisions([bed, placed], P).n, '빈 자리는 겹치지 않음');
  assert(C.roomAt(D.rooms, sp.x, sp.y).id === 'r_bed1');
  const huge = Object.assign({}, dr, { w: 6000, d: 6000 }); assert.strictEqual(C.freeSpot(room('r_bed1'), huge, [], P), null, '안 들어가면 null');
  // 벽에 붙이기: 등지고 있는 벽에 뒷면을 댄다(이미 벽에 파묻혀 있어도 밖으로 뺀다)
  const sofa = { id: 's', kind: 'sofa', x: 4250, y: 7900, w: 2200, d: 900, h: 830, rot: 180 };
  const s1 = C.wallSnap(sofa, P); assert.deepStrictEqual([s1.x, s1.y, s1.rot, s1.wall], [4250, 8400 - 75 - 450, 180, 'down']);
  assert(!C.collisions([Object.assign({}, sofa, s1)], P).s, '붙인 뒤 벽에 걸리지 않음');
  // 등진 벽이 멀면 가장 가까운 벽으로 돌려서 붙인다
  const b2 = C.wallSnap({ id: 'b2', kind: 'bed', x: 3000, y: 3000, w: 1500, d: 2000, h: 950, rot: 0 }, P); assert.deepStrictEqual([b2.y, b2.rot, b2.wall], [4200 - 75 - 1000, 180, 'down']);
  // 기울어진 가구는 가까운 90° 단위로 바로 세운다
  assert.strictEqual(C.wallSnap(Object.assign({}, bed, { rot: 10 }), P).rot, 0);
}

// ── 문 열림 · 통로 · 맞춤 · 표준 크기 ──
{
  const P = C.wallPieces(D.rooms, D.openings, 2300), DS = C.doors(D.rooms, D.openings);
  assert.strictEqual(DS.length, 7, '문 7개');
  DS.forEach((d) => { // 경첩은 문 끝, 열린 문짝은 벽과 직각, 문짝 길이 = 문 폭
    assert(Math.abs(Math.hypot(d.open[0] - d.hinge[0], d.open[1] - d.hinge[1]) - d.w) < 1, d.id);
    if (d.room) { const r = D.rooms.find((x) => x.id === d.room); const m = [(d.hinge[0] + d.open[0]) / 2, (d.hinge[1] + d.open[1]) / 2]; assert(C.inPoly(m[0], m[1], r.pts), `${d.id} 문짝이 ${d.room} 안으로 열림`); }
    assert(Math.abs(Math.abs(d.da) - Math.PI / 2) < 1e-6, '90° 열림'); });
  const front = DS.find((d) => d.id === 'o_front'); assert(front.open[0] > 10700, '현관문은 바깥으로');
  const bed1 = DS.find((d) => d.id === 'o_bed1'); assert.deepStrictEqual(bed1.hinge, [5300, 4100], '안방 문 경첩은 모서리 쪽');
  // 문 앞 옷장은 막음, 멀리 있으면 안 막음, 러그는 괜찮음
  const ward = { id: 'w', kind: 'wardrobe', x: 4900, y: 3700, w: 600, d: 800, h: 2300, rot: 0 };
  assert.deepStrictEqual(C.doorBlocks([ward], DS), { w: ['o_bed1'] });
  assert.deepStrictEqual(C.doorBlocks([Object.assign({}, ward, { x: 2500, y: 600 })], DS), {});
  assert.deepStrictEqual(C.doorBlocks([{ id: 'r', kind: 'rug', x: 4900, y: 3700, w: 1000, d: 1000, h: 12 }], DS), {});
  // 통로: 가구와 가구 사이 거리, 벽까지 거리
  const bed = { id: 'b', kind: 'bed', x: 3350, y: 1075, w: 1500, d: 2000, h: 950, rot: 0 }, ns = { id: 'n', kind: 'nightstand', x: 4600, y: 300, w: 450, d: 400, h: 500, rot: 0 };
  const g = C.gaps(bed, [bed, ns], P); assert.deepStrictEqual(g.right, { d: 4375 - 4100, by: 'n' }); assert.strictEqual(g.up.by, 'wall'); assert.strictEqual(g.up.d, 0);
  // 맞춤: 벽 가까이 끌면 벽 면에 붙고, 다른 가구와 줄이 맞는다
  const dr = { id: 'd', kind: 'drawer', x: 2000, y: 500, w: 900, d: 450, h: 1000, rot: 0 };
  const s1 = C.snapMove(dr, 2000, 330, [], P, 40); assert.strictEqual(s1.y, 75 + 225, '위 벽에 붙음'); assert.strictEqual(s1.guides[0].kind, 'wall');
  const s2 = C.snapMove(dr, 3070, 2310, [dr, bed], P, 40); // 침대 발치 아래, 왼쪽 끝을 침대 왼쪽(2600)에 맞춤
  assert.strictEqual(s2.x - 450, 2600, '침대 왼쪽 가장자리와 줄 맞춤'); assert.strictEqual(s2.y - 225, 2075, '침대 발치에 맞대기');
  assert.deepStrictEqual(C.snapMove(dr, 2000, 2000, [], P, 40), { x: 2000, y: 2000, guides: [] }, '멀면 그대로');
  // 걸을 수 있는 자리
  assert(C.walkable(3000, 3000, D.rooms, [], P)); assert(!C.walkable(1450, 3000, D.rooms, [], P), '벽 속'); assert(!C.walkable(3350, 1075, D.rooms, [bed], P), '침대 위');
  // 빈 자리는 문 열림 자리를 피한다
  const big = { id: 'x', kind: 'wardrobe', x: 0, y: 0, w: 1200, d: 600, h: 2300, rot: 0 };
  const sp = C.freeSpot(D.rooms.find((r) => r.id === 'r_bed1'), big, [], P, DS.map((d) => d.zone)); assert(sp && !C.doorBlocks([Object.assign({}, big, sp)], DS).x);
  // 표준 크기·종류: 모든 종류는 무리 안에 있고 부품을 만든다
  Object.entries(C.SIZES).forEach(([k, zs]) => { assert(C.KINDS[k], k); zs.forEach((z) => assert(z.length === 4 && z.slice(1).every((v) => v > 0), `${k} ${z[0]}`)); });
  const grouped = C.GROUPS.flatMap((g2) => g2[1]); assert.deepStrictEqual(grouped.slice().sort(), Object.keys(C.KINDS).sort(), '모든 종류가 무리에 한 번씩');
  Object.keys(C.KINDS).forEach((k) => { const v = C.KINDS[k], ps = C.parts({ kind: k, w: v.w, d: v.d, h: v.h }); assert(ps.length > 0, k);
    ps.forEach((p) => { if (p.s === 'box') { assert(p.y - p.h / 2 >= -1 && p.y + p.h / 2 <= v.h + 1, `${k} 부품이 높이를 넘음`); } }); });
}
// 의자는 식탁 밑으로 들어가도 겹침이 아니다. 의자끼리는 겹침.
{ const P = C.wallPieces(D.rooms, D.openings, 2300), t = { id: 't', kind: 'table', x: 3000, y: 6000, w: 1400, d: 800, h: 740 }, c1 = { id: 'c1', kind: 'chair', x: 3000, y: 6500, w: 460, d: 500, h: 840 }, c2 = Object.assign({}, c1, { id: 'c2', x: 3200 });
  const b = C.collisions([t, c1, c2], P); assert(!b.t, '의자 밀어 넣기'); assert.deepStrictEqual(b.c1, ['c2']); }
// 「다른 각도」 자리끼리는 1m 이상 떨어져 있다
D.rooms.forEach((r) => { const v = C.viewpoints(r, D.openings, []); v.forEach((a, i) => v.slice(i + 1).forEach((b) => assert(Math.hypot(a.x - b.x, a.y - b.y) >= 1000, `${r.id} 시점이 겹침`))); });
// 가구가 시야를 막으면 그 자리는 쓰지 않는다(다용도실 문 앞 냉장고)
{ const r = D.rooms.find((x) => x.id === 'r_util'), fridge = { id: 'f', kind: 'fridge', x: 8350, y: 7435, w: 912, d: 920, h: 1853, rot: 0 }, v = C.outsideViews(r, D.openings, D.rooms, [fridge]);
  v.forEach((p) => assert(!C.inPoly(p.x, p.y, C.footprint(fridge)) && !(p.x < 8806 && p.x > 7000), '냉장고 뒤에 서지 않음')); }
// 작은 공간은 옆 공간에서 문 너머로 본다(자리는 다른 방, 바라보는 곳은 그 공간 가운데)
['r_ent', 'r_util', 'r_store'].forEach((id) => { const r = D.rooms.find((x) => x.id === id), v = C.outsideViews(r, D.openings, D.rooms); assert(v.length, id);
  assert(!C.inPoly(v[0].x, v[0].y, r.pts) && C.roomAt(D.rooms, v[0].x, v[0].y), `${id} 자리는 옆 공간`); const c = C.centroid(r.pts); assert.deepStrictEqual([v[0].tx, v[0].ty], [Math.round(c[0]), Math.round(c[1])]); });
console.log('sim-core: 모든 테스트 통과');
