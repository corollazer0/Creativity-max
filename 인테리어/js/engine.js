/* 일정(CPM)·예산 계산 엔진 — 브라우저와 Node 양쪽에서 동작 */
(function (root) {
  const DAY = 86400000;
  const d2n = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
  const n2d = (n) => new Date(n * DAY).toISOString().slice(0, 10);
  const dow = (n) => new Date(n * DAY).getUTCDay();
  // 공사 불가 공휴일 (2027 설 연휴: 2/5~2/7, 대체공휴일 2/8 — 달력 재확인 권장)
  const HOLIDAYS = new Set(['2026-12-25', '2027-01-01', '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08'].map(d2n));

  function mkCal(state) {
    const isWork = (n, c) => {
      if (c === 'all') return true;
      const w = dow(n);
      if (w === 0 && !state.sunWork) return false;
      if (w === 6 && !state.satWork) return false;
      if (c === 'noise' && w === 6 && state.noiseSat === false) return false; // 소음 공정만 토요일 금지
      return !HOLIDAYS.has(n);
    };
    const next = (n, c) => { while (!isWork(n, c)) n++; return n; };
    const prev = (n, c) => { while (!isWork(n, c)) n--; return n; };
    const add = (start, dur, c) => { let d = next(start, c); for (let i = 1; i < dur; i++) d = next(d + 1, c); return d; };
    const sub = (end, dur, c) => { let d = prev(end, c); for (let i = 1; i < dur; i++) d = prev(d - 1, c); return d; };
    // (a, b] 구간의 작업일 수 (부호 있음)
    const diff = (a, b, c) => { let k = 0; if (b >= a) { for (let n = a + 1; n <= b; n++) if (isWork(n, c)) k++; } else { for (let n = b + 1; n <= a; n++) if (isWork(n, c)) k--; } return k; };
    return { isWork, next, prev, add, sub, diff };
  }

  function choices(state, DATA) {
    const s = {};
    DATA.decisions.forEach((d) => {
      const u = state.decisions[d.id];
      s[d.id] = (u && u.choice) || d.def;
    });
    return s;
  }

  // 의사결정 결과에 따라 실제 공정 목록 생성 (제외된 공정의 선행관계는 건너뛰어 연결)
  function buildTasks(state, DATA, s) {
    const tpl = {};
    DATA.tasks.forEach((t) => (tpl[t.id] = t));
    (state.customTasks || []).forEach((c) => {
      tpl[c.id] = { id: c.id, name: c.name, phase: 'build', grp: 'custom', who: c.who || '업체', custom: true,
        desc: '직접 추가한 공정', dur: () => c.dur || 1, deps: () => (c.deps || []).map((d) => [d, 0]), check: [] };
    });
    const active = {}, ut = state.tasks || {}, skipped = [];
    Object.values(tpl).forEach((t) => {
      if (t.when && !t.when(s)) return;
      if (ut[t.id] && ut[t.id].skip && t.phase !== 'ms') skipped.push({ id: t.id, name: t.name, phase: t.phase }); // 사용자가 제외한 공정
      else active[t.id] = true;
    });
    const resolve = (id, lag, depth) => {
      if (depth > 30 || !tpl[id]) return [];
      if (active[id]) return [[id, lag]];
      return tpl[id].deps(s).flatMap(([d]) => resolve(d, 0, depth + 1)); // 제외된 공정의 제작·양생 대기는 승계하지 않음
    };
    const customIds = (state.customTasks || []).map((c) => c.id);
    const list = Object.values(tpl).filter((t) => active[t.id]).map((t) => {
      let raw = t.deps(s);
      const u = ut[t.id] || {};
      if (u.depDel) raw = raw.filter(([d]) => !u.depDel.includes(d));
      if (u.depAdd) raw = raw.concat(u.depAdd.filter((d) => tpl[d]).map((d) => [d, 0]));
      if (t.id === 'b_finish') raw = raw.concat(customIds.map((id) => [id, 0]));
      const m = {};
      raw.flatMap(([d, l]) => resolve(d, l || 0, 0)).forEach(([d, l]) => { if (d !== t.id) m[d] = Math.max(m[d] ?? 0, l); });
      return Object.assign({}, t, { baseDur: Math.max(1, t.dur(s)), deps: Object.entries(m) });
    });
    list.skipped = skipped;
    return list;
  }

  function schedule(state, DATA, sim, today) {
    const s = choices(state, DATA);
    const cal = mkCal(state);
    const list = buildTasks(state, DATA, s);
    const byId = {};
    list.forEach((t) => (byId[t.id] = t));
    // 위상 정렬 (순환이 생기면 해당 선행관계 제거)
    const indeg = {}, succ = {};
    list.forEach((t) => { indeg[t.id] = t.deps.length; succ[t.id] = []; });
    list.forEach((t) => t.deps.forEach(([d, l]) => succ[d].push([t.id, l])));
    const order = [];
    let q = list.filter((t) => !indeg[t.id]).map((t) => t.id);
    while (order.length < list.length) {
      if (!q.length) { // 순환: 남은 것 중 하나의 선행을 끊는다
        const stuck = list.find((t) => !order.includes(t.id) && indeg[t.id] > 0);
        stuck.deps = stuck.deps.filter(([d]) => order.includes(d));
        list.forEach((t) => (succ[t.id] = succ[t.id].filter(([x]) => x !== stuck.id || stuck.deps.some(([d]) => d === t.id))));
        indeg[stuck.id] = 0; q = [stuck.id];
      }
      const id = q.shift(); order.push(id);
      succ[id].forEach(([x]) => { if (--indeg[x] === 0) q.push(x); });
    }
    const planStart = d2n(state.planStart), buildStart = d2n(state.buildStart), deadline = d2n(state.deadline), move = d2n(state.moveDate);
    const calOf = (t) => (t.phase === 'build' ? (t.noise ? 'noise' : 'work') : 'all');
    order.forEach((id) => {
      const t = byId[id], c = calOf(t), u = (state.tasks && state.tasks[id]) || {};
      let st = t.phase === 'prep' ? planStart : t.phase === 'build' ? buildStart : move;
      if (u.pin) st = Math.max(st, d2n(u.pin));
      t.deps.forEach(([d, l]) => { st = Math.max(st, byId[d].ef + 1 + l); });
      t.status = u.status || 'todo';
      if (today && t.status === 'todo' && t.phase !== 'ms') st = Math.max(st, today); // 아직 시작 안 한 일은 오늘 이후로 재예측
      t.es = cal.next(st, c);
      t.conflict = [];
      if (u.fix) { // 업체 공정표에 맞춰 시작일을 직접 지정
        t.es = cal.next(d2n(u.fix), c);
        t.conflict = t.deps.filter(([d, l]) => byId[d].ef + 1 + l > t.es).map(([d]) => d);
      }
      t.dur = Math.max(1, u.dur || t.baseDur) + (u.delay || 0) + ((sim && sim[id]) || 0);
      t.ef = cal.add(t.es, t.dur, c);
      if (t.status === 'done' && u.actualEnd) { t.ef = d2n(u.actualEnd); t.es = u.actualStart ? d2n(u.actualStart) : Math.min(t.es, t.ef); }
      else if (u.actualStart) { t.es = d2n(u.actualStart); t.ef = Math.max(t.es, cal.add(t.es, t.dur, c)); }
      if (today && t.status === 'doing') t.ef = Math.max(t.ef, cal.next(today, c));
      t.drivers = t.deps.filter(([d, l]) => cal.next(byId[d].ef + 1 + l, c) >= t.es).map(([d]) => d);
      t.succ = succ[id];
    });
    order.slice().reverse().forEach((id) => {
      const t = byId[id], c = calOf(t);
      let lf = t.phase === 'ms' ? move : t.phase === 'build' ? deadline : buildStart - 1;
      t.succ.forEach(([x, l]) => { lf = Math.min(lf, byId[x].ls - 1 - l); });
      t.lf = cal.prev(lf, c);
      t.ls = cal.sub(t.lf, t.dur, c);
      t.float = cal.diff(t.ef, t.lf, c);
    });
    const tasks = order.map((id) => byId[id]);
    const build = tasks.filter((t) => t.phase === 'build');
    const last = build.reduce((a, b) => (b.ef >= a.ef ? b : a), build[0]);
    const critical = new Set();
    (function trace(id) { if (critical.has(id)) return; critical.add(id); byId[id].drivers.forEach(trace); })(last.id);
    tasks.forEach((t) => (t.critical = critical.has(t.id)));
    return { skipped: list.skipped, tasks, byId, end: last.ef, deadline, margin: cal.diff(last.ef, deadline, 'work'), critical, s, cal };
  }

  // 특정 공정이 n일 늦어질 때의 영향 분석
  function impact(state, DATA, id, n, today) {
    const a = schedule(state, DATA, null, today), b = schedule(state, DATA, { [id]: n }, today);
    const moved = b.tasks.filter((t) => t.id !== id && a.byId[t.id] && t.es !== a.byId[t.id].es)
      .map((t) => ({ id: t.id, name: t.name, from: a.byId[t.id].es, to: t.es, delta: t.es - a.byId[t.id].es }));
    return { moved, endBefore: a.end, endAfter: b.end, margin: b.margin, floatBefore: a.byId[id] ? a.byId[id].float : 0 };
  }

  // 모든 선행(위) / 후행(아래) 공정 집합
  function related(sch, id) {
    const up = new Set(), down = new Set();
    (function u(x) { sch.byId[x].deps.forEach(([d]) => { if (!up.has(d)) { up.add(d); u(d); } }); })(id);
    (function d(x) { sch.byId[x].succ.forEach(([y]) => { if (!down.has(y)) { down.add(y); d(y); } }); })(id);
    return { up, down };
  }

  function budget(state, DATA, sOverride) {
    const s = sOverride || choices(state, DATA);
    const lines = [];
    DATA.decisions.forEach((d) => {
      const o = d.opts.find((x) => x.id === s[d.id]);
      if (o && o.cost && (o.cost[0] || o.cost[1])) lines.push({ id: d.id, label: d.title, opt: o.label, lo: o.cost[0], hi: o.cost[1] });
    });
    DATA.fixedCosts.forEach((f) => lines.push({ id: f.id, label: f.label, opt: f.note, lo: f.cost[0], hi: f.cost[1] }));
    let lo = lines.reduce((a, l) => a + l.lo, 0), hi = lines.reduce((a, l) => a + l.hi, 0);
    if (s.mode === 'turnkey') {
      const f = { id: 'fee', label: '턴키 업체 관리비·이윤', opt: '공사비의 약 15~25%', lo: Math.round(lo * 0.15), hi: Math.round(hi * 0.25) };
      lines.push(f); lo += f.lo; hi += f.hi;
    }
    // 직접 추가한 공사·구입 항목(만원): 내가 직접 알아본 값이라 턴키 관리비는 붙이지 않는다. 한쪽만 적으면 같은 값으로 본다.
    (state.extras || []).forEach((x) => { const a = Math.max(0, +x.lo || 0), b = Math.max(0, +x.hi || 0), lo2 = Math.min(a || b, b || a), hi2 = Math.max(a, b);
      if (hi2) { lines.push({ id: x.id, label: x.label, opt: x.note || '직접 추가', lo: lo2, hi: hi2, extra: true }); lo += lo2; hi += hi2; } });
    // 확정 금액(state.firm[항목id] = {v, src}): 계약·협의로 정해진 값이 있으면 그 항목은 예상 범위 대신 확정 금액으로 센다
    const firm = state.firm || {}, expLo = lo, expHi = hi; let firmSum = 0, nFirm = 0; lo = 0; hi = 0;
    lines.forEach((l) => { const f = firm[l.id], v = f && f.v !== '' && f.v != null ? +f.v : NaN;
      if (Number.isFinite(v) && v >= 0) { l.firm = v; l.firmSrc = f.src || ''; firmSum += v; nFirm++; lo += v; hi += v; } else { lo += l.lo; hi += l.hi; } });
    const reserve = [Math.round(lo * 0.1), Math.round(hi * 0.1)];
    return { lines, lo, hi, reserve, totalLo: lo + reserve[0], totalHi: hi + reserve[1], expLo, expHi, firmSum, nFirm };
  }

  // WBS(작업 분류 체계): 단계 → 공정 묶음 → 공정 → (자재·결정 등 딸린 항목). 진척률은 기간 가중 평균.
  // groups: DATA.groups(순서대로), items: {공정id: [{name, sub, status, due}]} 공정 아래에 붙일 항목
  function wbs(sch, groups, items, today) {
    const prog = (t) => { if (t.status === 'done') return 1; if (t.status !== 'doing' || today == null) return 0;
      const k = (sch.cal.diff(t.es - 1, Math.min(today, t.ef), 'all') ) / Math.max(1, t.ef - t.es + 1); return Math.max(0.1, Math.min(0.9, k)); };
    const leaf = (t, no) => ({ kind: 'task', id: t.id, no, name: t.name, es: t.es, ef: t.ef, dur: t.dur, prog: prog(t), status: t.status, critical: t.critical, float: t.float, grp: t.grp,
      kids: (items[t.id] || []).map((x, i) => Object.assign({ kind: 'item', no: `${no}.${String.fromCharCode(97 + i)}` }, x)) });
    const roll = (n) => { const ts = n.kids; if (!ts.length) return n; const w = ts.reduce((a, k) => a + Math.max(1, k.dur || 1), 0);
      n.es = Math.min(...ts.map((k) => k.es)); n.ef = Math.max(...ts.map((k) => k.ef)); n.dur = sch.cal.diff(n.es - 1, n.ef, 'all');
      n.prog = ts.reduce((a, k) => a + k.prog * Math.max(1, k.dur || 1), 0) / w; n.status = ts.every((k) => k.status === 'done') ? 'done' : ts.some((k) => k.status !== 'todo') ? 'doing' : 'todo';
      n.critical = ts.some((k) => k.critical); n.float = Math.min(...ts.map((k) => k.float)); n.count = ts.reduce((a, k) => a + (k.count || 1), 0); return n; };
    const byEs = (a, b) => a.es - b.es || a.ef - b.ef;
    const phase = (no, name, list, grouped) => {
      if (!grouped) return roll({ kind: 'phase', id: 'ph' + no, no: String(no), name, kids: list.sort(byEs).map((t, i) => leaf(t, `${no}.${i + 1}`)) });
      const gs = Object.keys(groups).filter((g) => list.some((t) => t.grp === g));
      return roll({ kind: 'phase', id: 'ph' + no, no: String(no), name, kids: gs.map((g, gi) => roll({ kind: 'group', id: 'g_' + g, no: `${no}.${gi + 1}`, name: groups[g].label, color: groups[g].color,
        kids: list.filter((t) => t.grp === g).sort(byEs).map((t, i) => leaf(t, `${no}.${gi + 1}.${i + 1}`)) })) });
    };
    const T = sch.tasks, out = [];
    const pre = T.filter((t) => t.phase === 'prep'), bld = T.filter((t) => t.phase === 'build'), ms = T.filter((t) => t.phase === 'ms');
    if (pre.length) out.push(phase(out.length + 1, '사전 준비', pre, false));
    if (bld.length) out.push(phase(out.length + 1, '공사', bld, true));
    if (ms.length) out.push(phase(out.length + 1, '입주', ms, false));
    const all = roll({ kind: 'root', kids: out });
    return { root: all, phases: out };
  }

  // 세 방향 병합: base(마지막으로 맞춘 상태)에서 내 변경(l)과 서버 변경(r)을 합친다. 같은 값을 둘 다 바꿨으면 내 것 우선.
  function merge3(b, l, r) {
    const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    if (eq(l, b)) return r;
    if (eq(r, b) || eq(l, r)) return l;
    const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
    const isRecs = (x) => Array.isArray(x) && x.every((i) => i && typeof i === 'object' && 'id' in i);
    if (isObj(l) && isObj(r)) {
      const bb = isObj(b) ? b : {}, out = {};
      new Set([...Object.keys(l), ...Object.keys(r)]).forEach((k) => {
        const inL = k in l, inR = k in r, inB = k in bb;
        if (inL && inR) out[k] = merge3(bb[k], l[k], r[k]);
        else if (inL) { if (!inB || !eq(l[k], bb[k])) out[k] = l[k]; } // 서버에서 지웠고 나는 안 건드렸으면 삭제 유지
        else if (!inB || !eq(r[k], bb[k])) out[k] = r[k];
      });
      return out;
    }
    if (isRecs(l) && isRecs(r)) { // id가 있는 목록(업체·일지·지급 등)은 항목 단위로 합친다
      const m = (a) => Object.fromEntries((Array.isArray(a) ? a : []).map((i) => [i.id, i]));
      const mo = merge3(m(b), m(l), m(r)), ids = [...r.map((i) => i.id), ...l.map((i) => i.id).filter((id) => !r.some((x) => x.id === id))];
      return ids.filter((id) => id in mo).map((id) => mo[id]);
    }
    return l;
  }

  const api = { merge3, d2n, n2d, dow, mkCal, choices, buildTasks, schedule, impact, related, budget, wbs, HOLIDAYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
