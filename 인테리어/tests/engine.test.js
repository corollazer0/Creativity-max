// 실행: node tests/engine.test.js
const assert = require('assert');
const E = require('../js/engine.js');
const DATA = require('../js/data.js');
const base = () => ({ planStart: '2026-11-30', buildStart: '2027-01-11', deadline: '2027-02-04', moveDate: '2027-02-05', satWork: true, sunWork: false, decisions: {}, tasks: {}, customTasks: [] });
const pick = (st, o) => { Object.entries(o).forEach(([k, v]) => (st.decisions[k] = { choice: v })); return st; };
const show = (r) => r.tasks.filter((t) => t.phase !== 'prep').map((t) => `${E.n2d(t.es).slice(5)}~${E.n2d(t.ef).slice(5)} f${t.float}${t.critical ? '*' : ' '} ${t.name}`).join('\n');

let r = E.schedule(base(), DATA);
console.log(show(r), '\n완공', E.n2d(r.end), '여유', r.margin);
assert(r.margin >= 0, '기본안은 기한 내 완료');
r.tasks.forEach((t) => { t.deps.forEach(([d, l]) => assert(r.byId[d].ef + l < t.es, `${d} -> ${t.id} 선후행 위반`)); assert(E.dow(t.es) !== 0 || t.phase !== 'build', '일요일 작업 없음'); });
assert(r.byId.b_inspect.critical && r.byId.b_demo.critical, '크리티컬 패스 추적');

const late = E.schedule(pick(base(), { premeasure: 'no' }), DATA);
console.log('사전실측 불가 → 완공', E.n2d(late.end), '여유', late.margin);
assert(late.end > r.end && late.margin < 0, '사전 실측 불가 시 지연');
assert(!late.byId.p_sash_order, '조건부 공정 제외');

const noSash = E.schedule(pick(base(), { premeasure: 'no', sash: 'none' }), DATA);
assert(noSash.margin >= 0 && !noSash.byId.b_sash, '샷시 제외 시 선후행 연결 유지');
assert(noSash.byId.b_carp.deps.some(([d]) => d === 'b_plumb'));

const im = E.impact(base(), DATA, 'b_carp', 3);
assert(im.moved.length > 3 && im.endAfter > im.endBefore, '목공 지연은 후속 공정에 전파');
const b = E.budget(base(), DATA);
console.log('예산', b.totalLo, '~', b.totalHi);
assert(b.lo > 2000 && b.hi > b.lo);
const st = base(); st.customTasks = [{ id: 'x1', name: '커튼', dur: 1, deps: ['b_wall'] }];
const c = E.schedule(st, DATA); assert(c.byId.b_finish.deps.some(([d]) => d === 'x1'));
const min = E.schedule(pick(base(), { demo: 'min', sash: 'none', plumb: 'none', bath: 'none', kitchen: 'none', floor: 'none', wall: 'none', door: 'none', light: 'min', balcony: 'none', jungmun: 'no', storage: 'none' }), DATA);
assert(min.margin > 10, '최소 범위');
// 업체 공정표 맞추기: 시작일 지정, 공정 제외, 선후행 편집
let a = base(); a.tasks = { b_carp: { fix: '2027-01-21' } };
let ra = E.schedule(a, DATA); assert.strictEqual(E.n2d(ra.byId.b_carp.es), '2027-01-21'); assert(ra.byId.b_film.es > ra.byId.b_carp.ef && ra.end > r.end);
a = base(); a.tasks = { b_carp: { fix: '2027-01-12' } }; ra = E.schedule(a, DATA); assert(ra.byId.b_carp.conflict.includes('b_sash'), '선행보다 이른 지정은 충돌 표시');
a = base(); a.tasks = { b_film: { skip: true } }; ra = E.schedule(a, DATA); assert(!ra.byId.b_film && ra.skipped.some((x) => x.id === 'b_film') && ra.byId.b_wall.deps.some(([d]) => d === 'b_carp'));
a = base(); a.tasks = { b_elec2: { depAdd: ['b_floor'] }, b_wall: { depDel: ['b_tile'] } }; ra = E.schedule(a, DATA);
assert(ra.byId.b_elec2.es > ra.byId.b_floor.ef && !ra.byId.b_wall.deps.some(([d]) => d === 'b_tile'));
a = base(); a.tasks = { b_demo: { depAdd: ['b_carp'] } }; assert(E.schedule(a, DATA).tasks.length > 20, '순환이 생겨도 계산은 계속');
// 소음 공정 토요일 금지
a = base(); a.noiseSat = false; ra = E.schedule(a, DATA);
ra.tasks.filter((t) => t.noise).forEach((t) => { for (let n = t.es; n <= t.ef; n++) if (E.dow(n) === 6) assert(n < t.es || n > t.ef || !ra.cal.isWork(n, 'noise')); assert(E.dow(t.es) !== 6 && E.dow(t.ef) !== 6, t.name + ' 토요일 작업'); });
assert(ra.end >= r.end);
// 동기화 병합
const M = E.merge3;
const b0 = { decisions: { a: { choice: 'x' } }, vendors: [{ id: 'v1', name: 'A' }, { id: 'v2', name: 'B' }], contract: 0 };
const mine = { decisions: { a: { choice: 'x' }, b: { choice: 'm' } }, vendors: [{ id: 'v1', name: 'A', picked: true }, { id: 'v2', name: 'B' }, { id: 'v3', name: 'C' }], contract: 0 };
const theirs = { decisions: { a: { choice: 'y' } }, vendors: [{ id: 'v1', name: 'A', memo: 'hi' }, { id: 'v4', name: 'D' }], contract: 5000 };
const mg = M(b0, mine, theirs);
assert.deepStrictEqual(mg.decisions, { a: { choice: 'y' }, b: { choice: 'm' } });
assert.deepStrictEqual(mg.vendors, [{ id: 'v1', name: 'A', picked: true, memo: 'hi' }, { id: 'v4', name: 'D' }, { id: 'v3', name: 'C' }], '추가·수정은 합치고 상대가 지운 v2는 삭제');
assert.strictEqual(mg.contract, 5000);
assert.deepStrictEqual(M(b0, b0, theirs), theirs); assert.deepStrictEqual(M(b0, mine, b0), mine);
assert.strictEqual(M({ x: 1 }, { x: 2 }, { x: 3 }).x, 2, '같은 값을 둘 다 바꾸면 내 것');
// 담당자: 두 기기가 동시에 사람을 추가·지정해도 합쳐진다
const ob = { members: [{ id: 'm1', name: '나' }], tasks: { p_scope: { owner: 'm1' } } };
const oa = { members: [{ id: 'm1', name: '나' }, { id: 'm2', name: '아내' }], tasks: { p_scope: { owner: 'm1' }, p_move: { owner: 'm2' } } };
const oc = { members: [{ id: 'm1', name: '나' }, { id: 'm3', name: '어머니' }], tasks: { p_scope: { owner: 'm1' }, p_notice: { owner: 'm3' } } };
const om = M(ob, oa, oc);
assert.deepStrictEqual(om.members.map((m) => m.id).sort(), ['m1', 'm2', 'm3'], '구성원 추가 병합');
assert.strictEqual(om.tasks.p_move.owner, 'm2'); assert.strictEqual(om.tasks.p_notice.owner, 'm3');
assert.deepStrictEqual(M({}, { members: [{ id: 'm1', name: 'A' }] }, { members: [{ id: 'm2', name: 'B' }] }).members.length, 2, '처음 만든 목록끼리도 병합');

// WBS: 모든 공정이 정확히 한 번, 묶음은 하위의 처음~끝, 진척률은 기간 가중
{ const st = base(); st.tasks = { b_demo: { status: 'done' }, p_scope: { status: 'done' } }; const sc = E.schedule(st, DATA, null, E.d2n('2027-01-12'));
  const W = E.wbs(sc, DATA.groups, { b_tile: [{ name: '자재 · 타일', status: 'todo' }] }, E.d2n('2027-01-12')), seen = [];
  const walk = (n) => { if (n.kind === 'task') seen.push(n.id); if (n.kids && n.kids.length && n.kind !== 'task') { assert.strictEqual(n.es, Math.min(...n.kids.map((k) => k.es)), n.no); assert.strictEqual(n.ef, Math.max(...n.kids.map((k) => k.ef)), n.no); assert(n.prog >= 0 && n.prog <= 1); } (n.kids || []).forEach(walk); };
  walk(W.root); assert.deepStrictEqual(seen.slice().sort(), sc.tasks.map((t) => t.id).sort(), 'WBS에 모든 공정이 한 번씩');
  assert.deepStrictEqual(W.phases.map((p) => p.name), ['사전 준비', '공사', '입주']); assert(W.phases[1].kids.every((g) => g.kind === 'group' && /^2\.\d+$/.test(g.no)));
  const demo = W.phases[1].kids.flatMap((g) => g.kids).find((t) => t.id === 'b_demo'); assert.strictEqual(demo.prog, 1); assert(/^2\.\d+\.\d+$/.test(demo.no));
  const tile = W.phases[1].kids.flatMap((g) => g.kids).find((t) => t.id === 'b_tile'); assert.strictEqual(tile.kids[0].kind, 'item'); assert(tile.kids[0].no.endsWith('.a'));
  assert(W.root.prog > 0 && W.root.prog < 1 && W.root.status === 'doing'); }
// 직접 추가한 예산 항목은 합계와 예비비에 들어간다(한쪽만 적으면 같은 값)
{ const st = base(), b0 = E.budget(st, DATA); st.extras = [{ id: 'e1', label: '중문', lo: 150, hi: 200 }, { id: 'e2', label: '커튼', hi: 80 }, { id: 'e3', label: '빈 값' }];
  const b1 = E.budget(st, DATA); assert.strictEqual(b1.lo - b0.lo, 230); assert.strictEqual(b1.hi - b0.hi, 280); assert.strictEqual(b1.lines.filter((l) => l.extra).length, 2); }

// 확정 금액: 확정한 항목은 범위 대신 그 값, 나머지는 예상 범위. 예비비는 전체의 10%.
{ const st = base(), b0 = E.budget(st, DATA), L = b0.lines.find((l) => l.id === 'floor') || b0.lines[0]; st.firm = { [L.id]: { v: 333, src: 'me' }, nope: { v: 5 }, empty: { v: '' } };
  const b1 = E.budget(st, DATA); assert.strictEqual(b1.nFirm, 1); assert.strictEqual(b1.firmSum, 333); assert.strictEqual(b1.lo, b0.lo - L.lo + 333); assert.strictEqual(b1.hi, b0.hi - L.hi + 333);
  assert.strictEqual(b1.lines.find((l) => l.id === L.id).firm, 333); assert.strictEqual(b1.expLo, b0.lo); assert.strictEqual(b1.reserve[0], Math.round(b1.lo * 0.1)); }
console.log('OK');
