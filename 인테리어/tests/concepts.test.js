// 실행: node tests/concepts.test.js — 디자인 제안 3안이 평면·결정 항목과 맞는지
const assert = require('assert');
const C = require('../js/sim-core.js'), D = require('../js/data.js'), K = require('../js/concepts.js'), E = require('../js/engine.js');
const P = C.wallPieces(D.rooms, D.openings, 2300), DS = C.doors(D.rooms, D.openings);
assert.strictEqual(K.list.length, 3);
K.list.forEach((c) => {
  const items = c.items.map((it, i) => Object.assign({ id: c.id + i }, it));
  assert.deepStrictEqual(C.collisions(items, P), {}, `${c.id}안 가구가 벽·서로 겹침`);
  assert.deepStrictEqual(C.doorBlocks(items, DS), {}, `${c.id}안 가구가 문 열림을 막음`);
  items.forEach((it) => { assert(C.KINDS[it.kind], `${c.id} 종류 ${it.kind}`); assert(C.roomAt(D.rooms, it.x, it.y), `${c.id} ${it.kind} 집 밖`); });
  D.decisions.forEach((d) => assert(d.opts.some((o) => o.id === c.decisions[d.id]), `${c.id}안 결정 ${d.id}`)); // 모든 결정 항목을 정함
  c.views.forEach((v) => { assert(C.walkable(v.pos[0], v.pos[1], D.rooms, items, P, 150), `${c.id} 시점 ${v.key} 자리`); assert(C.roomAt(D.rooms, ...v.pos).id === v.room, `${c.id} 시점 ${v.key} 방`); });
  Object.values(c.products).forEach((p) => assert(+p.bj > 0 && /\(.+\)/.test(p.label), `${c.id} 제품 품번`));
  Object.values(c.tiles).forEach((t) => assert(t.w > 0 && t.l > 0 && /^#[0-9a-f]{6}$/i.test(t.color), `${c.id} 타일 사양`));
  Object.entries(c.accent || {}).forEach(([rid, side]) => assert(D.rooms.some((r) => r.id === rid) && ['up', 'down', 'left', 'right'].includes(side)));
  assert(c.specs.length >= 15 && c.palette.length >= 4 && c.views.length >= 5);
  const st = { planStart: '2026-12-05', buildStart: '2027-01-11', deadline: '2027-02-04', moveDate: '2027-02-05', satWork: true, sunWork: false, tasks: {}, materials: {}, customTasks: [], decisions: Object.fromEntries(Object.entries(c.decisions).map(([k, v]) => [k, { choice: v }])) };
  const b = E.budget(st, D); assert(b.totalLo > 3000 && b.totalHi > b.totalLo, `${c.id} 예산`);
});
// 세 안은 서로 다른 바닥·벽 제품
assert.strictEqual(new Set(K.list.map((c) => c.products.floor.bj)).size, 3); assert.strictEqual(new Set(K.list.map((c) => c.products.wall.bj)).size, 3);
console.log('concepts: 모든 테스트 통과');
