/* 우리집 인테리어 PM — 화면·상태 관리 */
(function () {
  const E = Engine, D = DATA, KEY = 'interior-pm-v1';
  const $ = (q, el) => (el || document).querySelector(q);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const TODAY = () => E.d2n(todayStr());
  const fd = (n) => { const d = new Date(n * 86400000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WD[d.getUTCDay()]})`; };
  const fdl = (n) => { const d = new Date(n * 86400000); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
  const IC = { home: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>', decide: '<path d="M5 7h9M18 7h1M5 12h2M11 12h8M5 17h7M16 17h3"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="14" cy="17" r="2"/>', schedule: '<path d="M4 6h8M8 12h10M6 18h7" stroke-width="3"/>', budget: '<rect x="3.5" y="6" width="17" height="13" rx="2"/><path d="M3.5 10h17M15 15h2"/>', more: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>' };
  const won = (v) => (Math.abs(v) >= 10000 ? (v / 10000).toFixed(v % 1000 ? 2 : 1).replace(/\.?0+$/, '') + '억' : Math.round(v).toLocaleString() + '만');
  const range = (lo, hi) => (lo === hi ? won(lo) : `${won(lo)}~${won(hi)}`);
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  const download = (name, data, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  // 사진은 용량이 커서 localStorage 대신 IndexedDB에 줄여서 저장한다
  const PH = { urls: {},
    open() { return this.p || (this.p = new Promise((res, rej) => { const r = indexedDB.open('interior-pm-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
    async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('p', mode), q = fn(t.objectStore('p')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); },
    put(id, blob) { return this.tx('readwrite', (o) => o.put(blob, id)); }, get(id) { return this.tx('readonly', (o) => o.get(id)); },
    del(id) { delete this.urls[id]; return this.tx('readwrite', (o) => o.delete(id)); },
    async url(id) { if (!this.urls[id]) { const b = await this.get(id); if (b) this.urls[id] = URL.createObjectURL(b); } return this.urls[id]; } };
  async function shrink(file) { // 긴 변 1400px, JPEG로 줄임 (장당 약 150~300KB)
    try { const bmp = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
      cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      return await new Promise((r) => cv.toBlob((b) => r(b || file), 'image/jpeg', 0.72)); } catch (e) { return file; }
  }
  const b64u = { enc: (u8) => { let t = ''; u8.forEach((c) => (t += String.fromCharCode(c))); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec: (str) => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) };
  async function pack(obj) { const raw = new TextEncoder().encode(JSON.stringify(obj)); if (!window.CompressionStream) return 'j' + b64u.enc(raw);
    return 'z' + b64u.enc(new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); }
  async function unpack(str) { const u8 = b64u.dec(str.slice(1));
    const raw = str[0] === 'z' ? new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : u8;
    return JSON.parse(new TextDecoder().decode(raw)); }
  const blobToData = (b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });

  // ── 상태 ──
  const fresh = () => ({ v: 1, created: todayStr(), lastExport: '', introDone: false, planStart: todayStr() < '2027-01-11' ? todayStr() : '2027-01-11', buildStart: '2027-01-11', deadline: '2027-02-04', moveDate: '2027-02-05',
    satWork: true, sunWork: false, budgetCap: 0, contract: 0, decisions: {}, tasks: {}, materials: {}, checks: {}, vendors: [], payments: [], logs: [], customTasks: [] });
  let mem = null, storageOk = true, shared = false;
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return Object.assign(fresh(), JSON.parse(raw)); } catch (e) { storageOk = false; }
    return fresh();
  }
  function save() { if (shared) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { storageOk = false; mem = state; } }
  let state = load();
  const ui = { vopen: null, photo: null, shareUrl: '', adj: false, view: 'home', sch: 'gantt', sel: null, sheet: null, open: {}, gFilter: 'build', gFit: true, gRange: 'build', sim: 2, logType: 'all', room: null, scroll: {} };
  let S, B;
  const recalc = () => { S = E.schedule(state, D, null, TODAY()); B = E.budget(state, D); };
  const tu = (id) => (state.tasks[id] = state.tasks[id] || {});
  const dec = (id) => D.decisions.find((d) => d.id === id);
  const optOf = (d) => d.opts.find((o) => o.id === S.s[d.id]);
  const confirmed = (id) => !!(state.decisions[id] && state.decisions[id].ok);
  const dueOf = (d) => { const t = S.byId[d.due] || S.byId.p_scope; return { plan: t.ef, last: t.lf }; };
  const matDue = (m) => { if (m.id === 'm_sash' && S.byId.p_sash_order) return S.byId.p_sash_order.es; const t = S.byId[m.task]; return t ? t.es - m.lead : null; };
  const mats = () => D.materials.filter((m) => m.when(S.s) && S.byId[m.task]).map((m) => Object.assign({}, m, { due: matDue(m), st: (state.materials[m.id] || {}).st || 'none', memo: (state.materials[m.id] || {}).memo || '' })).sort((a, b) => a.due - b.due);
  const changes = () => state.logs.filter((l) => l.type === 'change').reduce((a, l) => a + (+l.amount || 0), 0);
  const qLines = () => B.lines.filter((l) => l.id !== 'fee');
  const vTotal = (v) => { const it = Object.values(v.items || {}).reduce((a, x) => a + (+x || 0), 0); return it || v.quote || 0; };
  const photoIds = () => [...Object.values(state.tasks).flatMap((u) => u.photos || []), ...state.logs.flatMap((l) => l.photos || [])];
  const photoStrip = (ids, kind, id) => `<div class="phs">${(ids || []).map((p) => `<button class="ph" data-a="photo" data-p="${p}" data-kind="${kind}" data-id="${id}" aria-label="사진 크게 보기"><img data-ph="${p}" alt=""></button>`).join('')}${shared ? '' : `<label class="ph add">사진 추가<input type="file" accept="image/*" multiple hidden data-c="photo" data-kind="${kind}" data-id="${id}"></label>`}</div>`;
  const marginTxt = (m) => (m >= 0 ? `여유 ${m}일` : `${-m}일 초과`);
  const marginCls = (m) => (m < 0 ? 'bad' : m <= 2 ? 'warn' : 'good');
  const chip = (txt, cls) => `<span class="chip ${cls || ''}">${txt}</span>`;
  let undoSnap = null;
  function toast(msg, undoable) { const t = $('#toast'); t.innerHTML = esc(msg) + (undoable ? '<button data-a="undo">되돌리기</button>' : ''); t.className = 'on' + (undoable ? ' act' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = ''), undoable ? 6000 : 2200); }

  // ── 홈 ──
  function alerts() {
    const a = [], t = TODAY();
    if (!storageOk) a.push(['bad', '이 브라우저에서는 자동 저장이 되지 않습니다. 설정에서 「내보내기」로 수시로 백업하세요.']);
    if (S.margin < 0) a.push(['bad', `현재 계획으로는 완공이 <b>${fd(S.end)}</b>로, 기한(${fd(S.deadline)})을 <b>작업일 ${-S.margin}일 초과</b>합니다. 「결정」에서 범위를 줄이거나 「공정」에서 빨간 공정을 당기세요.`]);
    else if (S.margin <= 2) a.push(['warn', `완공 예정 ${fd(S.end)} — 여유가 작업일 ${S.margin}일뿐입니다. 한 공정만 늦어도 이사일이 위험합니다.`]);
    if (E.HOLIDAYS.has(E.d2n(state.moveDate))) a.push(['warn', `이사일 ${fd(E.d2n(state.moveDate))}은 설 연휴(2027년 설날 2/6)로 보입니다. 이사업체 예약 가능 여부·할증을 지금 확인하세요.`]);
    if (S.s.premeasure === 'no' && S.byId.b_sash) a.push(['bad', '사전 실측 없이 샷시를 교체하면 제작 대기(약 12일) 때문에 뒤 공정이 모두 밀립니다. 세입자 협조를 구하거나 샷시 범위를 재검토하세요.']);
    const pend = D.decisions.filter((d) => !confirmed(d.id));
    if (pend.length) { const due = Math.min(...pend.map((d) => dueOf(d).last)); a.push([due - t <= 7 ? 'warn' : 'info', `미확정 결정 <b>${pend.length}건</b> — 늦어도 ${fd(due)}까지 확정해야 일정이 유지됩니다.`]); }
    const neg = S.tasks.filter((x) => x.float < 0 && x.status !== 'done');
    if (neg.length && S.margin >= 0) a.push(['bad', `마지노선을 넘긴 일: ${neg.slice(0, 3).map((x) => esc(x.name)).join(', ')}`]);
    const md = mats().filter((m) => m.st === 'none' && m.due - t <= 7);
    if (md.length) a.push(['warn', `7일 내 선택·발주 기한인 자재 ${md.length}건: ${md.slice(0, 3).map((m) => m.name).join(', ')}`]);
    if (state.budgetCap && B.totalLo > state.budgetCap) a.push(['bad', `예상 최소 비용(${won(B.totalLo)})이 예산 상한(${won(state.budgetCap)})을 넘습니다.`]);
    else if (state.budgetCap && B.totalHi > state.budgetCap) a.push(['warn', `예상 비용 상단(${won(B.totalHi)})이 예산 상한(${won(state.budgetCap)})을 넘을 수 있습니다.`]);
    const used = Object.keys(state.decisions).length + state.vendors.length + state.logs.length + state.payments.length, since = TODAY() - E.d2n(state.lastExport || state.created || todayStr());
    if (used >= 3 && since >= 7) a.push(['info', `마지막 백업 후 ${since}일이 지났습니다. 기록은 이 기기에만 있으니 <b>설정 › 내보내기</b>로 백업해 두세요.`]);
    if (state.budgetCap && state.contract && state.contract + changes() > state.budgetCap) a.push(['bad', `계약 총액과 추가·변경 합계(${won(state.contract + changes())})가 예산 상한(${won(state.budgetCap)})을 넘었습니다.`]);
    const cf = S.tasks.filter((x) => x.conflict && x.conflict.length);
    if (cf.length) a.push(['warn', `지정한 시작일이 앞 공정과 겹칩니다: ${cf.map((x) => esc(x.name)).join(', ')}`]);
    const open = state.logs.filter((l) => l.type === 'issue' && !l.done).length;
    if (open) a.push(['info', `미해결 하자·이슈 ${open}건`]);
    return a;
  }
  function taskRow(t, extra) {
    const lab = { todo: '예정', doing: '진행 중', done: '완료' };
    return `<div class="row" role="button" tabindex="0" data-a="task" data-id="${t.id}"><button class="st-btn" data-a="cycle" data-id="${t.id}" aria-label="${esc(t.name)} 상태: ${lab[t.status]}. 눌러서 변경"><span class="st ${t.status}"></span></button>
      <span class="row-main"><b>${esc(t.name)}</b><small>${esc(t.who)}${extra || ''}</small></span>
      <span class="row-end"><b>${fd(t.es)}</b>${t.critical && t.status !== 'done' ? '<small class="bad">늦으면 안 됨</small>' : `<small>${t.status === 'todo' ? t.dur + '일' : lab[t.status]}</small>`}</span></div>`;
  }
  function nextAction() {
    const pend = D.decisions.filter((d) => !confirmed(d.id)), doing = S.tasks.filter((x) => x.status === 'doing' && x.phase !== 'ms');
    if (pend.length) return { t: '공사 범위부터 정하세요', s: `${D.decisions.length}개 중 ${pend.length}개 남음 · ${fd(Math.min(...pend.map((d) => dueOf(d).last)))}까지`, b: '결정하러 가기', a: 'go', k: 'v', id: 'decide' };
    if (!state.vendors.length) return { t: '업체 3곳 이상에 견적을 요청하세요', s: `${fd(S.byId.p_quotes.lf)}까지 받아야 일정이 유지됩니다`, b: '견적 기록하기', a: 'go', k: 'v', id: 'vendors' };
    if (!state.vendors.some((v) => v.picked) && S.byId.p_contract.status !== 'done') return { t: '업체를 선정하고 계약하세요', s: `계약 마감 ${fd(S.byId.p_contract.lf)} · 계약서 필수 조항을 확인하세요`, b: '업체 비교하기', a: 'go', k: 'v', id: 'vendors' };
    if (doing.length) return { t: `진행 중: ${doing[0].name}`, s: '끝나면 확인할 항목을 점검하고 완료로 바꾸세요', b: '확인 항목 보기', a: 'task', k: 'id', id: doing[0].id };
    const m = mats().find((x) => x.st === 'none');
    if (m && m.due - TODAY() <= 14) return { t: `자재를 고르세요: ${m.name}`, s: `${fd(m.due)}까지 선택해야 공정이 밀리지 않습니다`, b: '자재 목록 보기', a: 'go', k: 'v', id: 'materials' };
    const n = S.tasks.filter((x) => x.status === 'todo' && x.phase !== 'ms').sort((a, b) => a.es - b.es)[0];
    if (n) return { t: `다음 일정: ${n.name}`, s: `${fd(n.es)} 시작 · 늦어도 ${fd(n.ls)}`, b: '자세히 보기', a: 'task', k: 'id', id: n.id };
    return { t: '모든 일정이 끝났습니다', s: '입주를 축하합니다', b: '일지 보기', a: 'go', k: 'v', id: 'log' };
  }
  function vHome() {
    const t = TODAY(), bs = E.d2n(state.buildStart), mv = E.d2n(state.moveDate), p0 = Math.min(E.d2n(state.planStart), t);
    const done = S.tasks.filter((x) => x.status === 'done').length;
    const dd = (n) => (n > 0 ? `D-${n}` : n === 0 ? 'D-DAY' : `D+${-n}`);
    const now = S.tasks.filter((x) => x.phase !== 'ms' && (x.status === 'doing' || (x.status === 'todo' && x.es <= t + 2))).sort((a, b) => a.ls - b.ls).slice(0, 7);
    const pend = D.decisions.filter((d) => !confirmed(d.id)).length;
    const ms = mats(), upcoming = ms.filter((m) => m.st === 'none' || m.st === 'picked');
    const pc = (d) => Math.max(0, Math.min(100, ((d - p0) / Math.max(1, mv - p0)) * 100));
    const al = alerts();
    const steps = [['decide', '공사 범위 결정', pend ? `${pend}건 남음` : '모두 확정', !pend], ['vendors', '견적 비교·계약', state.vendors.length ? `업체 ${state.vendors.length}곳 등록` : '3곳 이상 견적 받기', state.vendors.some((v) => v.picked)],
      ['materials', '자재 확정·발주', upcoming.length ? `다음 기한 ${upcoming[0].name} ${fd(upcoming[0].due)}` : '모두 발주', ms.length > 0 && !upcoming.length],
      ['schedule', '공사 관리', '매일 상태 갱신, 지연 영향 확인', S.byId.b_inspect && S.byId.b_inspect.status === 'done'], ['checklist', '검수·입주', '공정별 검수, 입주 전 점검', S.byId.move.status === 'done']];
    return `
    <section class="hero">
      <div class="eyebrow">완공 예측</div>
      <div class="hero-main"><b>${fdl(S.end)}<span>${WD[E.dow(S.end)]}요일</span></b><span class="pill ${marginCls(S.margin)}">${S.margin >= 0 ? '기한까지 ' : '기한 '}${marginTxt(S.margin)}</span></div>
      <div class="tl"><i class="tl-prep" style="width:${pc(bs)}%"></i><i class="tl-build" style="left:${pc(bs)}%;width:${pc(E.d2n(state.deadline) + 1) - pc(bs)}%"></i><i class="tl-now" style="left:${pc(t)}%"></i></div>
      <div class="tl-l"><span>준비</span><span class="c" style="left:${pc(bs)}%">착공 ${fd(bs).split("(")[0]}</span><span class="r">이사 ${fd(mv).split("(")[0]}</span></div>
      <div class="hero-k"><div><small>착공까지</small><b>${dd(bs - t)}</b></div><div><small>이사까지</small><b>${dd(mv - t)}</b></div><div><small>진행</small><b>${done}<em>/${S.tasks.length}</em></b></div></div>
    </section>
    ${(() => { const n = nextAction(); return `<section class="card next"><div class="eyebrow">지금 할 일</div><b>${esc(n.t)}</b><small>${esc(n.s)}</small><button class="btn primary wide" data-a="${n.a}" data-${n.k}="${n.id}">${n.b}</button></section>`; })()}
    ${state.introDone ? '' : `<section class="card intro"><b>처음이라면 이것만 기억하세요</b><ol><li><b>지금 할 일</b> 카드가 알려 주는 것 하나만 따라 하면 됩니다.</li><li>모르는 말은 <b>더보기 › 용어 사전</b>에 있습니다.</li><li>입력한 내용은 자동으로 저장됩니다.</li></ol><button class="btn wide" data-a="intro">알겠어요</button></section>`}
    <button class="card cost" data-a="go" data-v="budget"><span><small>예상 비용 (예비비 포함)</small><b>${range(B.totalLo, B.totalHi)}원</b></span><span class="go">예산 ›</span></button>
    ${al.length ? `<h2>확인이 필요해요<small>${al.length}</small></h2><div class="card alerts">${al.map(([c, m]) => `<div class="al ${c}"><i></i><p>${m}</p></div>`).join('')}</div>` : ''}
    <h2>지금 챙길 일</h2>
    <div class="card list">${now.length ? now.map((x) => taskRow(x, x.status === 'todo' ? ` · 늦어도 ${fd(x.ls)}까지 시작` : '')).join('') : '<p class="empty">오늘 기준으로 챙길 일이 없습니다.</p>'}</div>
    <h2>진행 순서</h2>
    <div class="card steps">${steps.map(([v, l, sub, ok], i) => `<button data-a="go" data-v="${v}" class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : i + 1}</i><span><b>${l}</b><small>${sub}</small></span><span class="go">›</span></button>`).join('')}</div>`;
  }

  // ── 결정 ──
  function vDecide() {
    const cats = [...new Set(D.decisions.map((d) => d.cat))];
    const pend = D.decisions.filter((d) => !confirmed(d.id)).length;
    const one = (d) => {
      const cur = optOf(d), ok = confirmed(d.id), open = ui.open[d.id], due = dueOf(d);
      let body = '';
      if (open) {
        body = `<div class="d-body"><p class="why">${esc(d.why)}</p><p class="tip"><b>초보자 팁</b> ${esc(d.tip)}</p>` + d.opts.map((o) => {
          const st2 = Object.assign({}, state, { decisions: Object.assign({}, state.decisions, { [d.id]: { choice: o.id } }) });
          const s2 = E.schedule(st2, D, null, TODAY()), b2 = E.budget(st2, D);
          const dm = s2.margin - S.margin, dc = (b2.totalLo + b2.totalHi - B.totalLo - B.totalHi) / 2;
          const sel = o.id === cur.id;
          const tag = sel ? `<i class="tag on">${ok ? '결정됨' : '임시 적용 중 · 눌러서 결정'}</i>` : `<i class="tag ${dc > 0 ? 'neg' : dc < 0 ? 'pos' : ''}">비용 ${dc === 0 ? '동일' : (dc > 0 ? '+' : '−') + won(Math.abs(Math.round(dc)))}</i><i class="tag ${dm < 0 ? 'neg' : dm > 0 ? 'pos' : ''}">일정 ${dm === 0 ? '동일' : dm > 0 ? `${dm}일 단축` : `${-dm}일 증가`}</i>`;
          return `<button class="opt ${sel ? 'sel' : ''}" data-a="pick" data-id="${d.id}" data-o="${o.id}"><span class="radio"></span><span class="opt-b">
            <span class="opt-h"><b>${esc(o.label)}</b>${o.rec ? chip('추천', 'good') : ''}${o.cost ? `<em>${o.cost[1] ? range(o.cost[0], o.cost[1]) : '0'}</em>` : ''}</span>
            ${o.desc ? `<small>${esc(o.desc)}</small>` : ''}
            <span class="opt-f">${tag}<i class="tag ${s2.margin < 0 ? 'neg' : ''}">완공 ${fd(s2.end)} · ${marginTxt(s2.margin)}</i></span></span></button>`;
        }).join('') + (ok ? `<button class="btn ghost wide" data-a="undecide" data-id="${d.id}">아직 미정으로 되돌리기</button>` : '<small class="muted">선택지를 누르면 바로 결정됩니다. 언제든 바꿀 수 있습니다.</small>') + '</div>';
      }
      return `<div class="card dcard ${ok ? 'ok' : ''}"><button class="d-head" data-a="toggle" data-id="${d.id}">
        <span class="row-main"><b>${esc(d.title)}</b><small>${esc(cur.label)}${cur.cost && cur.cost[1] ? ' · ' + range(cur.cost[0], cur.cost[1]) : ''}</small></span>
        ${ok ? chip('결정됨', 'done') : chip(`${fd(due.last)}까지`, due.last - TODAY() <= 7 ? 'bad' : 'todo')}<span class="caret ${open ? 'up' : ''}">›</span></button>${body}</div>`;
    };
    return `<section class="sticky-sum"><div><small>예상 총액 (예비비 포함)</small><b>${range(B.totalLo, B.totalHi)}원</b></div>
      <div class="${marginCls(S.margin)}"><small>완공 예정</small><b>${fd(S.end)} · ${marginTxt(S.margin)}</b></div></section>
      <div class="prog"><div class="bar"><i style="width:${Math.round(((D.decisions.length - pend) / D.decisions.length) * 100)}%"></i></div><span>${D.decisions.length - pend} / ${D.decisions.length} 결정</span></div>
      <p class="hint">항목을 열고 선택지를 누르면 결정됩니다. 선택지마다 <b>비용과 완공일이 어떻게 달라지는지</b> 보여 드립니다. 금액은 대략적인 시세 범위입니다.</p>
      ${pend ? '<button class="btn wide rec" data-a="confirmAll">잘 모르겠다면 추천안 그대로 전부 결정</button>' : ''}
      ${cats.map((c) => `<h2>${c}</h2>${D.decisions.filter((d) => d.cat === c).map(one).join('')}`).join('')}`;
  }

  // ── 공정 ──
  function vSchedule() {
    const tabs = [['gantt', '공정표'], ['graph', '선후행 관계도'], ['list', '목록']];
    return `<div class="seg">${tabs.map(([k, l]) => `<button class="${ui.sch === k ? 'on' : ''}" data-a="sch" data-k="${k}">${l}</button>`).join('')}</div>
      <div class="sumline"><span class="${marginCls(S.margin)}">완공 ${fd(S.end)} · ${marginTxt(S.margin)}</span><span>기한 ${fd(S.deadline)}</span>
      <span class="lg"><i class="lg-c"></i>늦어지면 완공이 밀리는 공정</span></div>
      ${ui.sch === 'gantt' ? gantt() : ui.sch === 'graph' ? graph() : taskList()}
      <h2>도구</h2><div class="card tools"><button data-a="go" data-v="align"><b>업체 공정표에 맞추기</b><small>시작일·기간을 직접 넣고, 안 하는 공정은 제외</small><span class="go">›</span></button>
      <button data-a="ics"><b>휴대폰 캘린더에 넣기</b><small>일정과 결정·발주·지급 기한을 전날 알림과 함께 저장</small><span class="go">›</span></button>
      <button data-a="go" data-v="print"><b>인쇄·공유</b><small>일정표 인쇄, 가족·업체용 보기 전용 링크</small><span class="go">›</span></button></div>`;
  }
  function gantt() {
    const tasks = S.tasks.filter((t) => ui.gRange === 'all' || t.phase !== 'prep');
    const min = Math.min(...tasks.map((t) => t.es), ui.gRange === 'all' ? TODAY() : E.d2n(state.buildStart)) - 1;
    const max = Math.max(...tasks.map((t) => Math.max(t.ef, t.lf)), E.d2n(state.moveDate)) + 1;
    const n = max - min + 1, dw = 30, rh = 44, nw = 118;
    const idx = {}; tasks.forEach((t, i) => (idx[t.id] = i));
    let head = '', bg = '';
    for (let i = 0; i < n; i++) {
      const d = min + i, dt = new Date(d * 86400000), w = dt.getUTCDay(), off = !S.cal.isWork(d, 'work');
      head += `<span class="${off ? 'off' : ''} ${d === TODAY() ? 'today' : ''}" style="width:${dw}px">${dt.getUTCDate() === 1 || i === 0 ? `<em>${dt.getUTCMonth() + 1}월</em>` : ''}${dt.getUTCDate()}<small>${WD[w]}</small></span>`;
      if (off) bg += `<i class="g-off" style="left:${nw + i * dw}px;width:${dw}px"></i>`;
    }
    const vline = (d, cls, label) => (d >= min && d <= max ? `<i class="g-line ${cls}" style="left:${nw + (d - min + (cls === 'dl' ? 1 : 0.5)) * dw}px"><b>${label}</b></i>` : '');
    const rows = tasks.map((t) => {
      const x = (t.es - min) * dw, w = (t.ef - t.es + 1) * dw, fw = t.status !== 'done' && t.lf > t.ef ? (t.lf - t.ef) * dw : 0;
      return `<div class="g-row ${ui.sel === t.id ? 'sel' : ''}" data-a="task" data-id="${t.id}"><div class="g-name">${esc(t.name)}</div>
        <div class="g-track" style="width:${n * dw}px">${fw ? `<i class="g-float" style="left:${x + w}px;width:${fw}px"></i>` : ''}
        <i class="g-bar ${t.status} ${t.critical ? 'crit' : ''} ${t.float < 0 ? 'neg' : ''}" style="left:${x + 2}px;width:${w - 4}px;background:${D.groups[t.grp].color}">${t.status === 'done' ? '✓' : ''}</i></div></div>`;
    }).join('');
    let arrows = '';
    tasks.forEach((t) => t.deps.forEach(([d]) => {
      if (idx[d] === undefined) return; const p = S.byId[d];
      const x1 = (p.ef - min + 1) * dw - 2, y1 = idx[d] * rh + rh / 2, x2 = (t.es - min) * dw + 2, y2 = idx[t.id] * rh + rh / 2;
      const cr = t.critical && p.critical && t.drivers.includes(d);
      if (!cr && ui.sel !== t.id && ui.sel !== d) return; // 핵심 경로와 선택한 공정의 연결만 그린다
      arrows += `<path class="${cr ? 'crit' : 'selp'}" d="M${x1},${y1} C${x1 + 14},${y1} ${x2 - 14},${y2} ${x2},${y2}"/>`;
    }));
    return `<div class="seg small"><button class="${ui.gRange === 'build' ? 'on' : ''}" data-a="grange" data-k="build">공사 기간</button><button class="${ui.gRange === 'all' ? 'on' : ''}" data-a="grange" data-k="all">준비 포함 전체</button></div>
    <div class="gantt" id="gantt" data-min="${min}" data-dw="${dw}" data-nw="${nw}"><div class="g-inner" style="width:${nw + n * dw}px">
      <div class="g-head"><div class="g-name">공정</div><div class="g-days">${head}</div></div>${bg}
      ${vline(TODAY(), 'td', '오늘')}${vline(E.d2n(state.deadline), 'dl', '완공 기한')}
      <div class="g-rows">${rows}<svg class="g-arrows" style="left:${nw}px" width="${n * dw}" height="${tasks.length * rh}">${arrows}</svg></div>
    </div></div>
    <p class="hint">막대는 계획 기간, 뒤로 이어진 가는 선은 여유(그만큼 늦어져도 완공에 영향 없음), 빨간 테두리는 핵심 경로입니다. 공정을 누르면 상세·검수 항목·지연 영향 분석이 열리고, 그 공정의 앞뒤 연결선이 표시됩니다.</p>
    <div class="legend">${Object.entries(D.groups).map(([, g]) => `<span><i style="background:${g.color}"></i>${g.label}</span>`).join('')}</div>`;
  }
  // 선후행 관계도: 위에서 아래로 흐르는 단계별 배치. 같은 줄은 같은 시기에 진행할 수 있는 일.
  function graph() {
    const tasks = S.tasks.filter((t) => ui.gFilter === 'all' || (ui.gFilter === 'prep' ? t.phase === 'prep' : t.phase !== 'prep'));
    const inSet = new Set(tasks.map((t) => t.id)), anc = {}, deps = {}, succ = {}, layer = {};
    tasks.forEach((t) => { // 건너뛰는 중복 연결은 숨긴다 (A→B→C가 있으면 A→C 생략). 대기 기간이 있는 연결은 유지.
      const ds = t.deps.filter(([d]) => inSet.has(d)), a = new Set();
      ds.forEach(([d]) => { a.add(d); anc[d].forEach((x) => a.add(x)); });
      anc[t.id] = a; succ[t.id] = [];
      deps[t.id] = ds.filter(([d, l]) => l > 0 || !ds.some(([d2]) => d2 !== d && anc[d2].has(d)));
      deps[t.id].forEach(([d]) => succ[d].push(t.id));
      layer[t.id] = Math.max(-1, ...deps[t.id].map(([d]) => layer[d])) + 1;
    });
    const cols = []; tasks.forEach((t) => (cols[layer[t.id]] = cols[layer[t.id]] || []).push(t));
    for (let li = 0; li < cols.length - 1; li++) { // 한 줄에 3개까지: 여유 있는 일은 다음 줄로 내린다
      while (cols[li].length > 3) {
        const c = cols[li].filter((t) => succ[t.id].length && succ[t.id].every((x) => layer[x] > li + 1)).sort((a, b) => b.float - a.float)[0];
        if (!c) break; cols[li] = cols[li].filter((t) => t !== c); cols[li + 1].push(c); layer[c.id] = li + 1;
      }
    }
    const cw = Math.min(window.innerWidth, 920) - (window.innerWidth < 700 ? 0 : 32), LP = 22, GX = 10, H = 62, GY = 46, pos = {};
    cols.forEach((col, li) => {
      const frac = (x) => { const p = deps[x.id].filter(([d]) => pos[d]).map(([d]) => (pos[d].x + pos[d].w / 2) / cw); return p.length ? p.reduce((m, v) => m + v, 0) / p.length : 0.5; };
      col.sort((a, b) => frac(a) - frac(b) || a.es - b.es);
      const n = col.length, w = Math.min(150, (cw - LP * 2 - (n - 1) * GX) / n), x0 = (cw - (n * w + (n - 1) * GX)) / 2;
      col.forEach((t, i) => (pos[t.id] = { x: x0 + i * (w + GX), y: 14 + li * (H + GY), w, i, n }));
    });
    const gh = 28 + cols.length * (H + GY) - GY;
    const rel = ui.sel && inSet.has(ui.sel) ? E.related(S, ui.sel) : null;
    const cls = (id) => (!rel ? '' : id === ui.sel ? 'sel' : rel.up.has(id) ? 'up' : rel.down.has(id) ? 'down' : 'dim');
    const path = (pts) => { // 직각으로 꺾이는 선, 모서리는 둥글게
      const q = pts.filter((p, k) => !k || p[0] !== pts[k - 1][0] || p[1] !== pts[k - 1][1]); let d = `M${q[0][0]},${q[0][1]}`;
      for (let k = 1; k < q.length; k++) {
        const [x, y] = q[k], [px, py] = q[k - 1], nx = q[k + 1];
        if (!nx) { d += `L${x},${y}`; break; }
        const r = Math.min(7, Math.hypot(x - px, y - py) / 2, Math.hypot(nx[0] - x, nx[1] - y) / 2), ux = Math.sign(x - px), uy = Math.sign(y - py), vx = Math.sign(nx[0] - x), vy = Math.sign(nx[1] - y);
        d += `L${x - ux * r},${y - uy * r}Q${x},${y} ${x + vx * r},${y + vy * r}`;
      }
      return d;
    };
    let txt = '';
    const lanes = { L: 0, R: 0 }, out = { '': '', crit: '', dim: '', up: '', down: '' };
    tasks.forEach((t) => {
      const b = pos[t.id], inc = deps[t.id].slice().sort((p, q) => pos[p[0]].x - pos[q[0]].x);
      inc.forEach(([d, lag], k) => {
        const a = pos[d], sx = a.x + a.w / 2, sb = a.y + H, ex = b.x + (b.w * (k + 1)) / (inc.length + 1), tt = b.y - 2;
        const mid = sb + GY * (a.n > 1 ? 0.24 + (0.36 * a.i) / (a.n - 1) : 0.42);
        let pts = [[sx, sb], [sx, mid], [ex, mid], [ex, tt]];
        if (layer[t.id] > layer[d] + 1) { const side = (sx + ex) / 2 < cw / 2 ? 'L' : 'R', n = lanes[side]++ % 3, lx = side === 'L' ? 5 + n * 6 : cw - 5 - n * 6, m2 = b.y - GY * 0.2 - n * 3; pts = [[sx, sb], [sx, mid], [lx, mid], [lx, m2], [ex, m2], [ex, tt]]; }
        let c = t.critical && S.byId[d].critical && t.drivers.includes(d) ? 'crit' : '';
        if (rel) { const ca = cls(d), cb = cls(t.id); c = (ca === 'up' || ca === 'sel') && (cb === 'up' || cb === 'sel') ? 'up' : (ca === 'down' || ca === 'sel') && (cb === 'down' || cb === 'sel') ? 'down' : 'dim'; }
        out[c] += `<path class="${c}" marker-end="url(#ar-${c || 'n'})" d="${path(pts)}"/>`;
        if (lag) txt += `<text class="${c}" x="${ex + 6}" y="${tt - 6}">${lag}일 대기</text>`;
      });
    });
    const mk = ['n', 'crit', 'dim', 'up', 'down'].map((k) => `<marker id="ar-${k}" class="${k}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0.5 L8,4 L0,7.5z"/></marker>`).join('');
    const nodes = tasks.map((t) => `<button class="node ${cls(t.id)} ${t.status} ${t.critical ? 'crit' : ''}" data-a="gsel" data-id="${t.id}" style="left:${pos[t.id].x}px;top:${pos[t.id].y}px;width:${pos[t.id].w}px;height:${H}px">
      <i style="background:${D.groups[t.grp].color}"></i><b>${esc(t.name)}</b><small>${fd(t.es).split('(')[0]} · ${t.dur}일${t.status === 'done' ? ' · 완료' : t.status === 'doing' ? ' · 진행 중' : ''}</small></button>`).join('');
    let info = '';
    if (rel) {
      const t = S.byId[ui.sel], im = E.impact(state, D, t.id, ui.sim, TODAY());
      info = `<div style="height:96px"></div><div class="gpanel"><div><b>${esc(t.name)}</b><small>${fd(t.es)}~${fd(t.ef)} · 여유 ${t.float}일 · <span class="c-up">먼저 ${rel.up.size}</span> · <span class="c-down">다음 ${rel.down.size}</span></small>
        <small class="${marginCls(im.margin)}">${ui.sim}일 늦으면 뒤 일정 ${im.moved.length}개 이동, 완공 ${fd(im.endAfter)} (${marginTxt(im.margin)})</small></div>
        <div class="gp-b"><button class="btn primary small" data-a="task" data-id="${t.id}">상세·영향</button><button class="btn ghost small" data-a="gsel" data-id="">해제</button></div></div>`;
    }
    const f = [['build', '공사'], ['prep', '준비'], ['all', '전체']];
    return `<div class="seg small">${f.map(([k, l]) => `<button class="${ui.gFilter === k ? 'on' : ''}" data-a="gfilter" data-k="${k}">${l}</button>`).join('')}</div>
      <div class="glegend"><span><svg width="26" height="10"><path d="M1,5 H19" /><path class="h" d="M18,1.5 L25,5 L18,8.5z"/></svg>위에서 아래로 진행</span><span><i class="k-row"></i>같은 줄은 같은 시기</span><span><i class="k-crit"></i>늦으면 완공이 밀림</span></div>
      <p class="hint">공정을 누르면 <b class="c-up">먼저 끝나야 하는 일</b>과 <b class="c-down">이 공정이 늦으면 밀리는 일</b>이 색으로 표시됩니다.</p>
      <div class="graph"><div class="graph-in" style="width:${cw}px;height:${gh}px"><svg width="${cw}" height="${gh}"><defs>${mk}</defs>${out.dim}${out['']}${out.crit}${out.up}${out.down}${txt}</svg>${nodes}</div></div>${info}`;
  }
  function simBox(t, im) {
    return `<div class="sim"><b>이 일이 늦어지면?</b><div class="seg small">${[1, 2, 3, 5, 7].map((n) => `<button class="${ui.sim === n ? 'on' : ''}" data-a="sim" data-n="${n}">+${n}일</button>`).join('')}</div>
      <p class="${marginCls(im.margin)}">이 공정이 ${ui.sim}일 늦어지면 → 완공 ${fd(im.endAfter)} (${marginTxt(im.margin)})${im.endAfter === im.endBefore ? ' · 완공일 변동 없음' : ` · 완공 ${im.endAfter - im.endBefore}일 밀림`}</p>
      ${im.moved.length ? `<ul>${im.moved.map((m) => `<li>${esc(m.name)}: ${fd(m.from)} → <b>${fd(m.to)}</b></li>`).join('')}</ul>` : '<small>뒤 공정 일정에 영향이 없습니다(여유 안에서 흡수).</small>'}</div>`;
  }
  function taskList() {
    const ph = [['prep', '사전 준비'], ['build', '공사'], ['ms', '입주']];
    return ph.map(([p, l]) => `<h2>${l}</h2><div class="card list">${S.tasks.filter((t) => t.phase === p).map((t) => taskRow(t, ` · 여유 ${t.float}일`)).join('')}</div>`).join('');
  }

  // ── 공정 상세 시트 ──
  function sheetTask(id) {
    const t = S.byId[id]; if (!t) return '';
    const u = state.tasks[id] || {}, rel = E.related(S, id), im = E.impact(state, D, id, ui.sim, TODAY());
    const link = (x, lag) => `<button class="chip link" data-a="task" data-id="${x}">${esc(S.byId[x].name)}${lag ? ` (+${lag}일 대기)` : ''}</button>`;
    const checks = (t.check || []).map((c, i) => `<label class="chk"><input type="checkbox" data-c="tcheck" data-id="${id}" data-i="${i}" ${u.checks && u.checks[i] ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('');
    const fl = t.status === 'done' ? '' : t.critical ? '<div class="alert bad">이 공정이 하루 늦으면 완공일도 하루 밀립니다. 전날 저녁에 투입 인원과 자재를 꼭 확인하세요.</div>'
      : t.float > 0 ? `<div class="alert">${t.float}일 늦어져도 완공일에는 영향이 없습니다.</div>` : '';
    return `<div class="sheet-h"><div><b>${esc(t.name)}</b><small>${D.groups[t.grp].label} · 담당 ${esc(t.who)}${t.noise ? ' · 소음 공정' : ''}</small></div><button class="x" data-a="close" aria-label="닫기">✕</button></div>
      <div class="kv"><div><small>예정</small><b>${fd(t.es)}${t.ef > t.es ? ' ~ ' + fd(t.ef) : ''}</b></div><div><small>기간</small><b>${t.dur}일</b></div>
      <div class="${t.float < 0 ? 'bad' : t.float <= 1 ? 'warn' : ''}"><small>여유</small><b>${t.float}일</b></div></div>
      <div class="seg">${[['todo', '예정'], ['doing', '진행 중'], ['done', '완료']].map(([k, l]) => `<button class="${t.status === k ? 'on' : ''}" data-a="status" data-id="${id}" data-k="${k}">${l}</button>`).join('')}</div>
      ${fl}<p class="why">${esc(t.desc)}</p>
      ${checks ? `<h3>${t.phase === 'build' ? '끝났을 때 확인할 것' : '할 일'}</h3><div class="checks">${checks}</div>` : ''}
      <h3>먼저 끝나야 하는 일</h3><div class="chips">${t.deps.length ? t.deps.map(([d, l]) => link(d, l)).join('') : '<small>없음. 바로 시작할 수 있습니다.</small>'}</div>
      <h3>이 일이 끝나야 시작되는 일</h3><div class="chips">${t.succ.length ? t.succ.map(([x, l]) => link(x, l)).join('') : '<small>없음</small>'}</div>
      ${rel.down.size > t.succ.length ? `<small class="muted">간접 영향까지 포함하면 뒤따르는 일정 ${rel.down.size}개</small>` : ''}
      ${t.phase !== 'ms' ? simBox(t, im) : ''}
      ${t.phase === 'build' ? `<h3>현장 사진</h3>${photoStrip(u.photos, 'task', id)}<small class="muted">마감재로 덮이기 전의 배관·배선·방수는 꼭 찍어 두세요.</small>` : ''}
      ${t.conflict && t.conflict.length ? `<div class="alert warn">지정한 시작일이 앞 공정(${t.conflict.map((x) => esc(S.byId[x].name)).join(', ')})이 끝나기 전입니다. 실제로 겹쳐서 진행하는 게 아니라면 날짜를 확인하세요.</div>` : ''}
      <h3>메모</h3><textarea data-c="tfield" data-id="${id}" data-k="memo" rows="3" placeholder="업체 연락, 합의 사항, 특이점">${esc(u.memo || '')}</textarea>
      <button class="btn ghost wide" data-a="adj">${ui.adj ? '날짜·기간 조정 닫기' : '날짜·기간 직접 조정'}</button>
      ${ui.adj ? `<div class="form2"><label>실제 시작<input type="date" data-c="tfield" data-id="${id}" data-k="actualStart" value="${u.actualStart || ''}"></label>
      <label>실제 종료<input type="date" data-c="tfield" data-id="${id}" data-k="actualEnd" value="${u.actualEnd || ''}"></label>
      <label>기간 변경(일)<input type="number" min="1" max="60" data-c="tfield" data-id="${id}" data-k="dur" value="${u.dur || ''}" placeholder="${t.baseDur}"></label>
      <label>시작일 지정<input type="date" data-c="tfield" data-id="${id}" data-k="fix" value="${u.fix || ''}"></label></div><small class="muted">업체 공정표와 다르면 여기서 맞추세요. 늦어도 ${fd(t.ls)}에는 시작해야 합니다.</small>
      <h3>먼저 끝나야 하는 일 바꾸기</h3><div class="chips">${t.deps.map(([d]) => `<button class="chip link" data-a="depDel" data-id="${id}" data-dep="${d}">${esc(S.byId[d].name)} ✕</button>`).join('')}</div>
      <label>추가<select data-c="depAdd" data-id="${id}"><option value="">공정 선택</option>${S.tasks.filter((x) => x.id !== id && x.phase !== 'ms' && !rel.down.has(x.id) && !t.deps.some(([d]) => d === x.id)).map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>
      ${u.depAdd || u.depDel ? `<button class="btn ghost wide" data-a="depReset" data-id="${id}">선후행을 기본값으로</button>` : ''}
      ${t.phase === 'build' ? `<button class="btn ghost wide" data-a="skip" data-id="${id}">이 공정은 하지 않음 (일정에서 제외)</button>` : ''}` : ''}
      ${t.custom ? `<button class="btn danger wide" data-a="delCustom" data-id="${id}">이 추가 공정 삭제</button>` : ''}`;
  }

  // ── 예산 ──
  function vBudget() {
    const paid = state.payments.filter((p) => p.paid).reduce((a, p) => a + p.amount, 0), plan = state.payments.reduce((a, p) => a + p.amount, 0);
    const chg = changes(), now = (state.contract || 0) + chg;
    const scale = Math.max(B.totalHi, state.budgetCap || 0, now, 1), pc = (v) => Math.min(100, (v / scale) * 100);
    return `<div class="card"><h3>한눈에</h3>
      <div class="bbar"><i class="est" style="left:${pc(B.totalLo)}%;width:${pc(B.totalHi) - pc(B.totalLo)}%"></i>${state.budgetCap ? `<i class="cap" style="left:${pc(state.budgetCap)}%"></i>` : ''}${now ? `<i class="con" style="left:${pc(now)}%"></i>` : ''}<i class="paid" style="width:${pc(paid)}%"></i></div>
      <div class="legend"><span><i class="est"></i>예상 범위 ${range(B.totalLo, B.totalHi)}</span><span><i class="cap"></i>예산 상한</span><span><i class="con"></i>계약+변경</span><span><i class="paid"></i>지급 ${won(paid)}</span></div>
      <div class="form2"><label>예산 상한(만원)<input type="number" data-c="sfield" data-k="budgetCap" value="${state.budgetCap || ''}" placeholder="예: 5000"></label>
      <label>계약 총액(만원)<input type="number" data-c="sfield" data-k="contract" value="${state.contract || ''}" placeholder="계약 후 입력"></label></div>
      ${state.contract || chg ? `<div class="tr"><span><b>추가·변경 합계</b><small>일지의 「변경 합의」에 적은 금액</small></span><em>${chg >= 0 ? '+' : '−'}${won(Math.abs(chg))}</em></div><div class="tr total"><span><b>현재 총액</b></span><em>${won(now)}</em></div>` : ''}</div>
      <h2>항목별 예상 (결정 탭 선택 기준)</h2>
      <div class="card table">${B.lines.map((l) => `<div class="tr"><span><b>${esc(l.label)}</b><small>${esc(l.opt || '')}</small></span><em>${range(l.lo, l.hi)}</em></div>`).join('')}
        <div class="tr"><span><b>예비비 10%</b><small>철거 후 발견되는 추가 공사 대비 — 구축은 거의 반드시 씁니다</small></span><em>${range(B.reserve[0], B.reserve[1])}</em></div>
        <div class="tr total"><span><b>합계</b></span><em>${range(B.totalLo, B.totalHi)}</em></div></div>
      <p class="hint">금액은 수도권 31평 기준의 대략적인 시세 범위입니다. 실제 견적을 받으면 「업체」 탭에 기록해 비교하고, 계약 후에는 계약 총액을 기준으로 관리하세요.</p>
      <h2>대금 지급 ${plan ? `(계획 ${won(plan)} / 지급 ${won(paid)})` : ''}</h2>
      <div class="card list">${state.payments.length ? state.payments.slice().sort((a, b) => (a.date > b.date ? 1 : -1)).map((p) => `<div class="row"><label class="chk"><input type="checkbox" data-c="paid" data-id="${p.id}" ${p.paid ? 'checked' : ''}><span><b>${esc(p.label)}</b><small>${esc(p.date)} · ${won(p.amount)}원</small></span></label><button class="x" aria-label="삭제" data-a="del" data-l="payments" data-id="${p.id}">✕</button></div>`).join('') : '<p class="empty">지급 내역이 없습니다.</p>'}
      <form data-f="addPay" class="form2"><label>날짜<input type="date" name="date" value="${todayStr()}" required></label><label>금액(만원)<input type="number" name="amount" required></label><label class="full">내용<input name="label" placeholder="예: 계약금, 타일 자재비, 추가 공사" required></label><button class="btn primary full">추가</button></form>
      ${state.contract ? '<button class="btn wide" data-a="payPlan">계약 총액으로 표준 지급 일정 만들기 (10/40/40/10)</button>' : ''}</div>
      <p class="hint">잔금(10% 이상)은 반드시 최종 점검·하자 보수가 끝난 뒤에 지급하세요. 공사 진행보다 돈이 먼저 나가면 협상력이 사라집니다. 추가 공사비는 합의 즉시 여기에 기록하세요.</p>`;
  }

  // ── 자재 ──
  function vMaterials() {
    const st = [['none', '미정'], ['picked', '선택 완료'], ['ordered', '발주'], ['arrived', '입고']];
    return `<p class="hint">결정한 공사 범위에 필요한 자재·사양 목록입니다. 기한은 해당 공정 시작일에서 제작·배송 기간을 거꾸로 계산한 날짜입니다. 턴키라면 업체가 발주하지만 <b>선택은 내가</b> 기한 안에 해 줘야 합니다.</p>
      ${mats().map((m) => `<div class="card mat ${m.st}"><div class="row-main"><b>${esc(m.name)}</b>${chip(`~${fd(m.due)}`, m.st === 'none' && m.due - TODAY() <= 7 ? 'bad' : 'todo')}</div>
        <small>${esc(m.spec)}</small><small class="muted">사용 공정: ${esc(S.byId[m.task].name)} (${fd(S.byId[m.task].es)})</small>
        <div class="seg small">${st.map(([k, l]) => `<button class="${m.st === k ? 'on' : ''}" data-a="mst" data-id="${m.id}" data-k="${k}">${l}</button>`).join('')}</div>
        <input data-c="mmemo" data-id="${m.id}" value="${esc(m.memo)}" placeholder="선택한 브랜드·품번·색상·가격 메모"></div>`).join('')}`;
  }

  // ── 체크리스트 ──
  function vChecklist() {
    return D.checklists.map((g) => { const c = state.checks[g.id] || {}, n = g.items.filter((_, i) => c[i]).length;
      return `<h2>${g.title} <small>${n}/${g.items.length}</small></h2><div class="card">${g.items.map((it, i) => `<label class="chk"><input type="checkbox" data-c="check" data-id="${g.id}" data-i="${i}" ${c[i] ? 'checked' : ''}><span>${esc(it)}</span></label>`).join('')}</div>`; }).join('') +
      '<p class="hint">공정별 검수 항목은 「공정」에서 각 공정을 누르면 나옵니다.</p>';
  }

  // ── 업체 ──
  function quoteTable() {
    const vs = state.vendors.filter((v) => v.items && Object.values(v.items).some((x) => x > 0)); if (!vs.length) return '';
    const lines = qLines();
    return `<h2>항목별 비교</h2><div class="card qt-wrap"><table class="qt"><thead><tr><th>항목<small>참고 시세</small></th>${vs.map((v) => `<th>${esc(v.name)}</th>`).join('')}</tr></thead><tbody>
      ${lines.map((l) => { const vals = vs.map((v) => +v.items[l.id] || 0), pos = vals.filter((x) => x > 0), min = Math.min(...pos);
        return `<tr><th>${esc(l.label)}<small>${range(l.lo, l.hi)}</small></th>${vals.map((x) => (x ? `<td class="${pos.length > 1 && x === min ? 'min' : ''}">${won(x)}</td>` : '<td class="miss">없음</td>')).join('')}</tr>`; }).join('')}
      <tr class="tot"><th>합계</th>${vs.map((v) => `<td>${won(vTotal(v))}</td>`).join('')}</tr></tbody></table></div>
      ${vs.map((v) => { const m = lines.filter((l) => !(v.items[l.id] > 0)); return m.length ? `<div class="alert warn"><b>${esc(v.name)}</b> 견적에 없는 항목 ${m.length}개: ${m.map((l) => esc(l.label)).join(', ')}. 포함인지 꼭 물어보세요. 빠진 항목은 공사 중 추가 비용이 됩니다.</div>` : ''; }).join('')}
      <p class="hint">파란 숫자는 그 항목의 최저가입니다. 턴키 견적은 업체 관리비가 항목마다 나뉘어 들어가 참고 시세보다 15~25% 높게 나오는 것이 보통입니다. 총액이 싸도 빠진 항목이 많으면 싼 것이 아닙니다.</p>`;
  }
  function vVendors() {
    const turn = S.s.mode === 'turnkey', lines = qLines();
    return `<p class="hint">${turn ? '3곳 이상에서 같은 조건의 상세 견적을 받아, 업체마다 「항목별 견적」에 옮겨 적으세요. 빠진 항목과 최저가를 한 표로 보여 드립니다.' : '공정별로 팀을 섭외합니다. 뒤 팀에게는 앞 공정 종료일을 꼭 공유하세요. 견적은 해당 항목에만 적으면 됩니다.'}</p>
      <div class="card list">${state.vendors.length ? state.vendors.map((v) => `<div class="vd ${v.picked ? 'picked' : ''}"><div class="row"><span class="row-main"><b>${esc(v.name)} ${v.picked ? chip('선정', 'done') : ''}</b><small>${esc(v.trade || '')}${v.trade ? ' · ' : ''}${vTotal(v) ? won(vTotal(v)) + '원' : '견적 미정'}${v.phone ? ` · <a href="tel:${esc(v.phone)}">${esc(v.phone)}</a>` : ''}</small>${v.memo ? `<small>${esc(v.memo)}</small>` : ''}</span>
        <button class="btn small" data-a="vpick" data-id="${v.id}">${v.picked ? '해제' : '선정'}</button><button class="x" aria-label="삭제" data-a="del" data-l="vendors" data-id="${v.id}">✕</button></div>
        <button class="btn ghost wide vi-t" data-a="vopen" data-id="${v.id}">${ui.vopen === v.id ? '항목별 견적 닫기' : `항목별 견적 ${Object.values(v.items || {}).filter((x) => x > 0).length}/${lines.length} 입력`}</button>
        ${ui.vopen === v.id ? `<div class="form2 vi">${lines.map((l) => `<label>${esc(l.label)}<input type="number" inputmode="numeric" data-c="vitem" data-id="${v.id}" data-k="${l.id}" value="${(v.items || {})[l.id] || ''}" placeholder="만원"></label>`).join('')}</div><small class="muted">견적서에 없는 항목은 비워 두세요. 묶여 있는 항목은 한쪽에 합쳐 적으면 됩니다.</small>` : ''}</div>`).join('') : '<p class="empty">등록된 업체가 없습니다.</p>'}</div>
      ${quoteTable()}
      <div class="card"><h3>업체 추가</h3><form data-f="addVendor" class="form2"><label>업체명<input name="name" required></label><label>공정/구분<input name="trade" placeholder="${turn ? '턴키' : '예: 목공'}"></label>
        <label>연락처<input name="phone" type="tel"></label><label>총 견적(만원)<input name="quote" type="number" inputmode="numeric"></label><label class="full">메모<input name="memo" placeholder="자재 등급, 포함/불포함, 인상"></label><button class="btn primary full">추가</button></form></div>
      <div class="card"><button class="btn wide" data-a="go" data-v="checklist">견적·계약 체크리스트 보기</button></div>`;
  }

  // ── 일지·하자 ──
  function vLog() {
    const list = state.logs.filter((l) => ui.logType === 'all' || l.type === ui.logType).slice().reverse();
    return `<div class="card"><form data-f="addLog" class="form2"><label>구분<select name="type"><option value="log">현장 일지</option><option value="issue">하자·이슈</option><option value="change">변경·추가 합의</option></select></label><label>날짜<input type="date" name="date" value="${todayStr()}"></label>
      <label class="full">내용<textarea name="text" rows="2" required placeholder="오늘 진행 내용, 발견한 문제, 업체와 합의한 변경 사항"></textarea></label><label class="full">변경 합의 금액(만원, 줄면 음수)<input name="amount" type="number" inputmode="numeric" placeholder="변경 합의일 때만. 예산에 반영됩니다"></label><button class="btn primary full">기록</button></form></div>
      <div class="seg small">${[['all', '전체'], ['log', '일지'], ['issue', '하자·이슈'], ['change', '변경 합의']].map(([k, l]) => `<button class="${ui.logType === k ? 'on' : ''}" data-a="logType" data-k="${k}">${l}</button>`).join('')}</div>
      <div class="card list">${list.length ? list.map((l) => `<div class="vd"><div class="row"><label class="chk">${l.type === 'issue' ? `<input type="checkbox" data-c="logDone" data-id="${l.id}" ${l.done ? 'checked' : ''}>` : ''}<span><b>${{ log: '일지', issue: l.done ? '해결됨' : '하자·이슈', change: '변경 합의' }[l.type]} · ${esc(l.date)}${l.amount ? ` · ${l.amount > 0 ? '+' : '−'}${won(Math.abs(l.amount))}원` : ''}</b><small class="pre">${esc(l.text)}</small></span></label><button class="x" aria-label="삭제" data-a="del" data-l="logs" data-id="${l.id}">✕</button></div>${photoStrip(l.photos, 'log', l.id)}</div>`).join('') : '<p class="empty">기록이 없습니다.</p>'}</div>
      <p class="hint">기록마다 사진을 붙일 수 있습니다. 사진은 줄여서 이 기기에 저장되고, 백업 파일에 함께 들어갑니다. 구두로 합의한 변경은 그날 바로 「변경 합의」로 남기고 업체에도 문자로 확인받으세요.</p>`;
  }

  // ── 평면도 ──
  function vPlan() {
    const k = 0.05, r = ui.room && D.rooms.find((x) => x.id === ui.room);
    const cen = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length * k, p.reduce((a, q) => a + q[1], 0) / p.length * k];
    const floorArea = D.rooms.filter((x) => !x.wet).reduce((a, x) => a + x.area, 0);
    return `<div class="card"><svg class="plan" viewBox="-8 -8 551 436">${D.rooms.map((x) => { const [cx, cy] = cen(x.pts); return `<g data-a="room" data-id="${x.id}" class="${ui.room === x.id ? 'sel' : ''} ${x.wet ? 'wet' : ''}"><polygon points="${x.pts.map((p) => p.map((v) => v * k).join(',')).join(' ')}"/><text x="${x.id === 'r_living' ? 200 : cx}" y="${cy}">${x.name}</text><text class="a" x="${x.id === 'r_living' ? 200 : cx}" y="${cy + 14}">${x.area}㎡</text></g>`; }).join('')}</svg>
      <small class="muted">네이버 부동산 도면 치수 기준 근사치(가로 10.7m × 세로 8.4m). 실측 후 달라질 수 있습니다. 방을 누르면 관련 결정이 나옵니다.</small></div>
      ${r ? `<div class="card"><h3>${r.name} · 약 ${r.area}㎡ (${(r.area / 3.3058).toFixed(1)}평)</h3><div class="list">${r.dec.map((id) => { const d = dec(id), o = optOf(d); return `<button class="row" data-a="openDec" data-id="${id}"><span class="row-main"><b>${esc(d.title)}</b><small>${esc(o.label)}</small></span>${confirmed(id) ? chip('결정됨', 'done') : chip('미정', 'todo')}</button>`; }).join('')}</div></div>` : ''}
      <div class="card"><h3>물량 가늠</h3><div class="tr"><span>바닥재 시공 면적(방·거실·복도)</span><em>약 ${floorArea.toFixed(0)}㎡ (${(floorArea / 3.3058).toFixed(0)}평)</em></div>
      <div class="tr"><span>도배 면적(벽+천장, 대략)</span><em>약 ${Math.round(floorArea * 3.3)}㎡</em></div><div class="tr"><span>욕실 타일(벽+바닥, 대략)</span><em>약 25㎡</em></div>
      <small class="muted">자재는 로스(자투리) 5~10%를 더해 발주합니다. 견적서의 물량이 이 숫자와 크게 다르면 이유를 물어보세요.</small></div>`;
  }

  // ── 용어 ──
  const vGlossary = () => `<input class="search" id="gq" placeholder="용어 검색 (예: 덧방, 몰딩)" data-c="gq"><div class="card" id="glist">${D.glossary.map(([k, v]) => `<div class="tr gl"><span><b>${k}</b><small>${v}</small></span></div>`).join('')}</div>`;

  // ── 업체 공정표에 맞추기 ──
  function vAlign() {
    const rows = S.tasks.filter((t) => t.phase === 'build'), sk = S.skipped.filter((x) => x.phase === 'build');
    const edited = Object.values(state.tasks).some((u) => u.fix || u.dur || u.skip || u.depAdd || u.depDel);
    return `<section class="sticky-sum"><div><small>완공 예정</small><b>${fd(S.end)}</b></div><div class="${marginCls(S.margin)}"><small>기한 ${fd(S.deadline)}</small><b>${marginTxt(S.margin)}</b></div></section>
      <p class="hint">업체가 준 공정표를 보고 <b>시작일과 기간</b>을 그대로 옮겨 적으세요. 적지 않은 공정은 앞 공정에 맞춰 자동으로 계산됩니다. 순서를 바꾸려면 공정 상세의 「날짜·기간 직접 조정」에서 선후행을 고치세요.</p>
      <div class="card list">${rows.map((t) => { const u = state.tasks[t.id] || {}, cf = t.conflict && t.conflict.length;
        return `<div class="ar ${cf ? 'cf' : ''}"><div class="ar-h"><b>${esc(t.name)}</b>${u.fix ? `<button class="btn small ghost" data-a="unfix" data-id="${t.id}">자동으로</button>` : ''}<button class="btn small ghost" data-a="skip" data-id="${t.id}">제외</button></div>
          <div class="ar-f"><label>시작일${u.fix ? ' (지정)' : ' (자동)'}<input type="date" class="${u.fix ? '' : 'auto'}" data-c="tfield" data-id="${t.id}" data-k="fix" value="${u.fix || E.n2d(t.es)}"></label>
          <label>기간(일)<input type="number" inputmode="numeric" min="1" max="60" data-c="tfield" data-id="${t.id}" data-k="dur" value="${u.dur || ''}" placeholder="${t.baseDur}"></label></div>
          <small class="${cf ? 'warn' : ''}">${fd(t.es)} ~ ${fd(t.ef)}${cf ? ` · 앞 공정(${t.conflict.map((x) => esc(S.byId[x].name)).join(', ')})이 끝나기 전입니다` : t.critical ? ' · 늦으면 완공이 밀림' : ` · 여유 ${t.float}일`}</small></div>`; }).join('')}</div>
      ${sk.length ? `<h2>제외한 공정</h2><div class="card list">${sk.map((x) => `<div class="row"><span class="row-main"><b>${esc(x.name)}</b></span><button class="btn small" data-a="unskip" data-id="${x.id}">다시 포함</button></div>`).join('')}</div>` : ''}
      ${edited ? '<button class="btn danger wide" data-a="alignReset">모두 자동 계산으로 되돌리기</button>' : ''}`;
  }

  // ── 인쇄·공유 ──
  function vPrint() {
    const rows = S.tasks.filter((t) => t.phase !== 'prep');
    return `<div class="btns noprint"><button class="btn primary" data-a="print">인쇄 / PDF로 저장</button><button class="btn" data-a="share">보기 전용 링크 만들기</button></div>
      ${ui.shareUrl ? `<div class="card noprint"><h3>보기 전용 링크</h3><textarea id="shareUrl" readonly rows="3">${esc(ui.shareUrl)}</textarea><div class="btns"><button class="btn primary" data-a="copyShare">주소 복사</button></div><small class="muted">받은 사람은 지금 시점의 내용을 볼 수만 있습니다. 내용이 바뀌면 링크를 다시 만들어 보내세요. 사진은 포함되지 않습니다. 링크를 가진 사람은 누구나 볼 수 있으니 필요한 사람에게만 보내세요.</small></div>` : '<p class="hint noprint">링크를 받은 사람은 설치 없이 같은 화면을 볼 수 있습니다. 새 휴대폰으로 옮길 때도 쓸 수 있습니다.</p>'}
      <div class="card paper"><h3>공사 일정표</h3><small>착공 ${fd(E.d2n(state.buildStart))} · 완공 예정 ${fd(S.end)} · 기한 ${fd(S.deadline)} · 이사 ${fd(E.d2n(state.moveDate))}</small>
      <table class="pt"><thead><tr><th>공정</th><th>시작</th><th>종료</th><th>기간</th><th>담당</th></tr></thead><tbody>${rows.map((t) => `<tr class="${t.critical ? 'cr' : ''}"><td>${esc(t.name)}</td><td>${fd(t.es)}</td><td>${fd(t.ef)}</td><td>${t.dur}일</td><td>${esc(t.who)}</td></tr>`).join('')}</tbody></table>
      <small>굵은 줄은 늦어지면 완공이 밀리는 공정입니다.</small>
      <h3>결정 사항</h3><table class="pt"><tbody>${D.decisions.map((d) => `<tr><td>${esc(d.title)}</td><td>${esc(optOf(d).label)}</td><td>${confirmed(d.id) ? '결정' : '미정'}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function ics() {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//interior-pm//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:우리집 인테리어'];
    const enc = new TextEncoder(), ymd = (n) => E.n2d(n).replace(/-/g, ''), ex = (t) => String(t).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const fold = (line) => { let out = '', cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out += cur + '\r\n '; cur = ''; n = 1; } cur += ch; n += b; } return out + cur; };
    const ev = (uid, s, e, title, desc) => L.push('BEGIN:VEVENT', `UID:${uid}@interior-pm`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(s)}`, `DTEND;VALUE=DATE:${ymd(e + 1)}`, `SUMMARY:${ex(title)}`, `DESCRIPTION:${ex(desc || '')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ex(title)}`, 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT');
    S.tasks.filter((t) => t.status !== 'done').forEach((t) => ev(t.id, t.es, t.ef, `[인테리어] ${t.name}`, `${t.desc}\n\n확인할 것:\n- ${(t.check || []).join('\n- ')}`));
    const pend = D.decisions.filter((d) => !confirmed(d.id));
    if (pend.length) { const due = Math.min(...pend.map((d) => dueOf(d).last)); ev('decide', due, due, `[인테리어] 공사 범위 결정 마감 (${pend.length}건)`, pend.map((d) => d.title).join(', ')); }
    mats().filter((m) => m.st === 'none' || m.st === 'picked').forEach((m) => ev(m.id, m.due, m.due, `[자재] ${m.name} 선택·발주 마감`, m.spec));
    state.payments.filter((p) => !p.paid).forEach((p) => ev(p.id, E.d2n(p.date), E.d2n(p.date), `[지급] ${p.label} ${won(p.amount)}원`, ''));
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n');
  }

  // ── 설정 ──
  function vSettings() {
    const opts = S.tasks.filter((t) => t.phase === 'build' && !t.custom).map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
    return `<div class="card"><h3>기본 일정</h3><div class="form2"><label>착공일<input type="date" data-c="sfield" data-k="buildStart" value="${state.buildStart}"></label><label>완공 기한<input type="date" data-c="sfield" data-k="deadline" value="${state.deadline}"></label>
      <label>이사일<input type="date" data-c="sfield" data-k="moveDate" value="${state.moveDate}"></label><span></span>
      <label class="chk"><input type="checkbox" data-c="sbool" data-k="satWork" ${state.satWork ? 'checked' : ''}><span>토요일 작업 가능</span></label><label class="chk"><input type="checkbox" data-c="sbool" data-k="sunWork" ${state.sunWork ? 'checked' : ''}><span>일요일 작업 가능</span></label></div>
      <small class="muted">주말·공휴일 공사 가능 여부는 관리사무소 규정을 확인해 맞추세요. 일정이 즉시 다시 계산됩니다.</small></div>
      <div class="card"><h3>포인트 색</h3><div class="sw">${[['blue', '블루', '#1B64DA'], ['mono', '모노', '#191F28'], ['green', '그린', '#0A7A5A']].map(([k, l, col]) => `<button class="${(state.accent || 'blue') === k ? 'on' : ''}" data-a="accent" data-k="${k}"><i style="background:${col}"></i>${l}</button>`).join('')}</div></div>
      <div class="card"><h3>공정 직접 추가</h3><form data-f="addCustom" class="form2"><label>이름<input name="name" required placeholder="예: 커튼·블라인드 설치"></label><label>기간(일)<input name="dur" type="number" min="1" value="1"></label>
      <label class="full">이 공정이 끝난 뒤에 시작<select name="dep">${opts}</select></label><button class="btn primary full">추가</button></form></div>
      <div class="card"><h3>데이터</h3><p class="muted">모든 내용은 이 기기의 브라우저에만 저장됩니다. 백업 파일에는 사진도 들어갑니다. 가족·업체에게 보여 주려면 공정 › 도구 › 인쇄·공유의 보기 전용 링크를 쓰세요.</p>
      <div class="btns"><button class="btn primary" data-a="export">내보내기(백업)</button><label class="btn">가져오기<input type="file" accept=".json,application/json" data-c="import" hidden></label><button class="btn danger" data-a="reset">전체 초기화</button></div></div>`;
  }

  const MORE = [['materials', '자재·발주', '선택·발주 기한 관리'], ['checklist', '체크리스트', '계약·착공·입주 점검'], ['vendors', '업체·견적', '견적 비교, 연락처'], ['log', '일지·하자', '현장 기록, 변경 합의'], ['plan', '평면도', '방별 결정·물량'], ['glossary', '용어 사전', '현장 용어 풀이'], ['settings', '설정·백업', '일정, 내보내기']];
  const vMore = () => `<p class="hint">입력한 내용은 이 기기에 자동으로 저장됩니다.</p><div class="grid">${MORE.map(([v, l, s]) => `<button class="card tile" data-a="go" data-v="${v}"><b>${l}</b><small>${s}</small><span class="go">›</span></button>`).join('')}</div>`;
  const VIEWS = { home: ['홈', vHome], decide: ['결정', vDecide], schedule: ['공정', vSchedule], budget: ['예산', vBudget], more: ['더보기', vMore], materials: ['자재·발주', vMaterials], checklist: ['체크리스트', vChecklist], align: ['업체 공정표에 맞추기', vAlign], print: ['인쇄·공유', vPrint], vendors: ['업체·견적', vVendors], log: ['일지·하자', vLog], plan: ['평면도', vPlan], glossary: ['용어 사전', vGlossary], settings: ['설정·백업', vSettings] };
  const NAV = ['home', 'decide', 'schedule', 'budget', 'more'];

  // ── 렌더 ──
  function render(keep) {
    recalc();
    document.documentElement.dataset.accent = state.accent || 'blue';
    const g = $('#gantt'), sh = $('#sheet .sheet-in');
    if (g) ui.scroll.gantt = g.scrollLeft;
    const shTop = sh ? sh.scrollTop : 0;
    const sub = !NAV.includes(ui.view), tool = ui.view === 'align' || ui.view === 'print';
    $('#app').innerHTML = (shared ? '<div class="alert warn noprint">공유받은 보기 전용 화면입니다. 여기서 바꾼 내용은 저장되지 않습니다. <button class="btn small" data-a="adopt">내 기기에 저장</button></div>' : '')
      + (sub ? `<button class="back noprint" data-a="go" data-v="${tool ? 'schedule' : 'more'}">‹ ${tool ? '공정' : '더보기'}</button><h1>${VIEWS[ui.view][0]}</h1>` : '') + VIEWS[ui.view][1]();
    $('#nav').innerHTML = NAV.map((v) => `<button class="${ui.view === v || (v === 'more' && sub && !tool) || (v === 'schedule' && tool) ? 'on' : ''}" data-a="go" data-v="${v}"><svg viewBox="0 0 24 24">${IC[v]}</svg>${VIEWS[v][0]}</button>`).join('');
    $('#topTitle').textContent = ui.view === 'home' ? '우리집 인테리어' : VIEWS[tool ? 'schedule' : sub ? 'more' : ui.view][0];
    $('#topInfo').innerHTML = `<span class="pill ${marginCls(S.margin)}">완공 ${fd(S.end)} · ${marginTxt(S.margin)}</span>`;
    $('#sheet').innerHTML = ui.sheet ? `<div class="sheet-bg" data-a="close"></div><div class="sheet-in"><i class="grab"></i>${sheetTask(ui.sheet)}</div>` : '';
    $('#viewer').innerHTML = ui.photo ? `<div class="pv"><img data-ph="${ui.photo.p}" alt="사진"><div class="pv-b">${shared ? '' : '<button class="btn danger" data-a="pvDel">삭제</button>'}<button class="btn" data-a="pvClose">닫기</button></div></div>` : '';
    document.querySelectorAll('img[data-ph]').forEach((im) => PH.url(im.dataset.ph).then((u) => { if (u) im.src = u; }).catch(() => {}));
    document.body.classList.toggle('modal', !!ui.sheet || !!ui.photo);
    if (ui.sheet && keep) $('#sheet .sheet-in').scrollTop = shTop;
    const g2 = $('#gantt');
    if (g2) g2.scrollLeft = ui.scroll.gantt != null ? ui.scroll.gantt : Math.max(0, (Math.max(TODAY(), E.d2n(state.buildStart)) - +g2.dataset.min - 2) * +g2.dataset.dw);
  }
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ui.view === 'schedule' && ui.sch === 'graph') render(true); }, 150); });
  const mutate = (fn, keep) => { fn(); save(); render(keep !== false); };

  // ── 동작 ──
  const A = {
    go: (d) => { ui.view = d.v; ui.sheet = null; ui.scroll = {}; location.hash = d.v; render(); window.scrollTo(0, 0); },
    toggle: (d) => { ui.open[d.id] = !ui.open[d.id]; render(); },
    pick: (d) => { mutate(() => { state.decisions[d.id] = { choice: d.o, ok: true }; }); toast('결정했습니다'); },
    undecide: (d) => mutate(() => { state.decisions[d.id].ok = false; }),
    confirmAll: () => { if (confirm('아직 정하지 않은 항목을 현재 선택(추천안)으로 결정할까요? 나중에 언제든 바꿀 수 있습니다.')) mutate(() => D.decisions.forEach((x) => { state.decisions[x.id] = { choice: S.s[x.id], ok: true }; })); },
    openDec: (d) => { ui.view = 'decide'; ui.open[d.id] = true; render(); const el = $(`[data-a="toggle"][data-id="${d.id}"]`); if (el) el.scrollIntoView({ block: 'center' }); },
    sch: (d) => { ui.sch = d.k; ui.scroll = {}; render(); },
    grange: (d) => { ui.gRange = d.k; ui.scroll = {}; render(); },
    gfilter: (d) => { ui.gFilter = d.k; render(); },
    gfit: () => { ui.gFit = !ui.gFit; render(); },
    gsel: (d) => { ui.sel = d.id || null; render(); },
    sim: (d) => { ui.sim = +d.n; render(true); },
    task: (d) => { ui.sheet = d.id; ui.sel = d.id; render(); $('#sheet .sheet-in').scrollTop = 0; },
    close: () => { ui.sheet = null; render(); },
    accent: (d) => mutate(() => { state.accent = d.k; }),
    adj: () => { ui.adj = !ui.adj; render(true); },
    intro: () => mutate(() => { state.introDone = true; }),
    undo: () => { if (undoSnap) { state = JSON.parse(undoSnap); undoSnap = null; save(); render(); toast('되돌렸습니다'); } },
    cycle: (d) => { const nx = { todo: 'doing', doing: 'done', done: 'todo' }[(state.tasks[d.id] || {}).status || 'todo']; A.status({ id: d.id, k: nx }); toast(`${S.byId[d.id].name}: ${{ todo: '예정', doing: '진행 중', done: '완료' }[nx]}`); },
    status: (d) => mutate(() => { const u = tu(d.id); u.status = d.k; if (d.k === 'doing' && !u.actualStart) u.actualStart = todayStr(); if (d.k === 'done' && !u.actualEnd) u.actualEnd = todayStr(); if (d.k === 'todo') { delete u.actualStart; delete u.actualEnd; } if (d.k === 'doing') delete u.actualEnd; }),
    mst: (d) => mutate(() => { (state.materials[d.id] = state.materials[d.id] || {}).st = d.k; }),
    vpick: (d) => mutate(() => { const v = state.vendors.find((x) => x.id === d.id); v.picked = !v.picked; if (v.picked && !state.contract && vTotal(v)) { state.contract = vTotal(v); toast(`계약 총액을 ${won(state.contract)}원으로 넣었습니다`); } }),
    vopen: (d) => { ui.vopen = ui.vopen === d.id ? null : d.id; render(true); },
    skip: (d) => { undoSnap = JSON.stringify(state); mutate(() => { tu(d.id).skip = true; ui.sheet = null; }); toast('공정을 일정에서 제외했습니다', true); },
    unskip: (d) => mutate(() => { delete tu(d.id).skip; }),
    unfix: (d) => mutate(() => { delete tu(d.id).fix; }),
    alignReset: () => { if (confirm('직접 넣은 시작일·기간·제외·선후행을 모두 지우고 자동 계산으로 되돌릴까요?')) mutate(() => Object.values(state.tasks).forEach((u) => ['fix', 'dur', 'skip', 'depAdd', 'depDel', 'pin'].forEach((k) => delete u[k]))); },
    depDel: (d) => mutate(() => { const u = tu(d.id); if ((u.depAdd || []).includes(d.dep)) u.depAdd = u.depAdd.filter((x) => x !== d.dep); else (u.depDel = u.depDel || []).push(d.dep); }),
    depReset: (d) => mutate(() => { delete tu(d.id).depAdd; delete tu(d.id).depDel; }),
    ics: () => { download('우리집-인테리어-일정.ics', ics(), 'text/calendar'); toast('내려받은 파일을 열면 캘린더에 추가됩니다'); },
    print: () => window.print(),
    share: async () => { const j = JSON.parse(JSON.stringify(state)); Object.values(j.tasks).forEach((u) => delete u.photos); j.logs.forEach((l) => delete l.photos);
      ui.shareUrl = location.origin + location.pathname + '#s=' + (await pack(j)); render(); if (navigator.share) navigator.share({ title: '우리집 인테리어 일정', url: ui.shareUrl }).catch(() => {}); },
    copyShare: async () => { try { await navigator.clipboard.writeText(ui.shareUrl); toast('주소를 복사했습니다'); } catch (e) { const t = $('#shareUrl'); t.focus(); t.select(); toast('주소를 길게 눌러 복사하세요'); } },
    adopt: () => { if (confirm('이 기기에 있던 기존 기록을 지우고, 공유받은 내용으로 바꿉니다. 계속할까요?')) { shared = false; save(); history.replaceState(null, '', location.pathname); render(); toast('이 기기에 저장했습니다'); } },
    photo: (d) => { ui.photo = { p: d.p, kind: d.kind, id: d.id }; render(true); },
    pvClose: () => { ui.photo = null; render(true); },
    pvDel: () => { const { p, kind, id } = ui.photo, o = kind === 'task' ? tu(id) : state.logs.find((l) => l.id === id); if (o) o.photos = (o.photos || []).filter((x) => x !== p); PH.del(p).catch(() => {}); ui.photo = null; save(); render(true); },
    del: (d) => { const gone = state[d.l].find((x) => x.id === d.id); if (gone && gone.photos && gone.photos.length && !confirm('붙어 있는 사진도 함께 지워집니다. 삭제할까요?')) return; undoSnap = JSON.stringify(state); mutate(() => { state[d.l] = state[d.l].filter((x) => x.id !== d.id); }); toast('삭제했습니다', true); },
    delCustom: (d) => mutate(() => { state.customTasks = state.customTasks.filter((x) => x.id !== d.id); delete state.tasks[d.id]; ui.sheet = null; }),
    logType: (d) => { ui.logType = d.k; render(); },
    room: (d) => { ui.room = d.id; render(); },
    payPlan: () => mutate(() => { const c = state.contract, T = (id) => E.n2d((S.byId[id] || S.byId.b_inspect).ef);
      [['계약금 10%', 0.1, T('p_contract')], ['착공금 40%', 0.4, state.buildStart], ['중도금 40% (목공 완료)', 0.4, T('b_carp')], ['잔금 10% (하자 확인 후)', 0.1, T('b_inspect')]].forEach(([label, r, date]) => state.payments.push({ id: uid(), label, amount: Math.round(c * r), date, paid: false })); }),
    export: async () => { const out = JSON.parse(JSON.stringify(state)), ids = photoIds(); if (ids.length) { toast('사진을 모으는 중입니다'); out._photos = {}; for (const id of ids) { try { const b = await PH.get(id); if (b) out._photos[id] = await blobToData(b); } catch (e) { /* 건너뜀 */ } } }
      download(`인테리어PM-${todayStr()}.json`, JSON.stringify(out), 'application/json'); state.lastExport = todayStr(); save(); toast('백업 파일을 내려받았습니다'); },
    reset: () => { if (confirm('모든 결정·기록이 삭제됩니다. 초기화할까요?')) { state = fresh(); save(); render(); } },
  };
  const Cg = {
    tcheck: (d, el) => mutate(() => { const u = tu(d.id); (u.checks = u.checks || {})[d.i] = el.checked; }),
    tfield: (d, el) => mutate(() => { const u = tu(d.id), v = el.value; if (!v) delete u[d.k]; else u[d.k] = d.k === 'dur' ? Math.max(1, Math.min(60, +v)) : v; if (d.k === 'actualEnd' && v) u.status = 'done'; if (d.k === 'actualStart' && v && u.status !== 'done') u.status = 'doing'; }),
    sfield: (d, el) => mutate(() => { if (el.type === 'number') state[d.k] = Math.max(0, +el.value || 0); else if (el.value) state[d.k] = el.value; }),
    sbool: (d, el) => mutate(() => { state[d.k] = el.checked; }),
    check: (d, el) => mutate(() => { (state.checks[d.id] = state.checks[d.id] || {})[d.i] = el.checked; }),
    paid: (d, el) => mutate(() => { state.payments.find((p) => p.id === d.id).paid = el.checked; }),
    logDone: (d, el) => mutate(() => { state.logs.find((p) => p.id === d.id).done = el.checked; }),
    mmemo: (d, el) => { (state.materials[d.id] = state.materials[d.id] || {}).memo = el.value; save(); },
    import: (d, el) => { const f = el.files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { try { const j = JSON.parse(r.result); if (!j.decisions || !j.tasks) throw 0; const ph = j._photos || {}; delete j._photos;
      for (const [id, data] of Object.entries(ph)) { try { await PH.put(id, await (await fetch(data)).blob()); delete PH.urls[id]; } catch (e) { /* 건너뜀 */ } }
      shared = false; state = Object.assign(fresh(), j); save(); render(); toast('가져오기 완료'); } catch (e) { alert('이 앱에서 내보낸 파일이 아닙니다.'); } }; r.readAsText(f); },
    vitem: (d, el) => mutate(() => { const v = state.vendors.find((x) => x.id === d.id); v.items = v.items || {}; if (+el.value > 0) v.items[d.k] = +el.value; else delete v.items[d.k]; }),
    depAdd: (d, el) => { if (el.value) mutate(() => { const u = tu(d.id); if ((u.depDel || []).includes(el.value)) u.depDel = u.depDel.filter((x) => x !== el.value); else (u.depAdd = u.depAdd || []).push(el.value); }); },
    photo: async (d, el) => { const o = d.kind === 'task' ? tu(d.id) : state.logs.find((l) => l.id === d.id); if (!o) return; let n = 0;
      for (const f of el.files) { try { const id = uid(); await PH.put(id, await shrink(f)); (o.photos = o.photos || []).push(id); n++; } catch (e) { toast('이 브라우저에서는 사진을 저장할 수 없습니다'); break; } }
      if (n) { save(); render(true); toast(`사진 ${n}장을 저장했습니다`); } },
  };
  const F = {
    addPay: (f) => state.payments.push({ id: uid(), date: f.date, label: f.label, amount: +f.amount || 0, paid: false }),
    addVendor: (f) => state.vendors.push({ id: uid(), name: f.name, trade: f.trade, phone: f.phone, quote: +f.quote || 0, memo: f.memo }),
    addLog: (f) => state.logs.push({ id: uid(), type: f.type, date: f.date || todayStr(), text: f.text, done: false, amount: f.type === 'change' ? +f.amount || 0 : 0 }),
    addCustom: (f) => state.customTasks.push({ id: uid(), name: f.name, dur: Math.max(1, +f.dur || 1), deps: [f.dep] }),
  };
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el || e.target.closest('input,select,textarea,a')) return; A[el.dataset.a](el.dataset, el); });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('div[data-a][tabindex]')) { e.preventDefault(); A[e.target.dataset.a](e.target.dataset, e.target); } if (e.key === 'Escape') { if (ui.photo) A.pvClose(); else if (ui.sheet) A.close(); } });
  document.addEventListener('change', (e) => { const el = e.target.closest('[data-c]'); if (el && Cg[el.dataset.c]) Cg[el.dataset.c](el.dataset, el); });
  document.addEventListener('input', (e) => { if (e.target.id !== 'gq') return; const q = e.target.value.trim(); document.querySelectorAll('#glist .gl').forEach((r) => (r.hidden = !!q && !r.textContent.includes(q))); });
  document.addEventListener('submit', (e) => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); mutate(() => F[f.dataset.f](Object.fromEntries(new FormData(f)))); });
  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v] && v !== ui.view) { ui.view = v; ui.sheet = null; render(); } });
  (async () => { const h = location.hash.slice(1);
    if (h.startsWith('s=')) { try { state = Object.assign(fresh(), await unpack(h.slice(2))); shared = true; } catch (e) { alert('공유 링크를 읽을 수 없습니다. 주소가 잘렸을 수 있으니 다시 받아 보세요.'); } }
    else if (VIEWS[h]) ui.view = h;
    render(); })();
})();
