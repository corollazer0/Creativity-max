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
console.log('OK');
