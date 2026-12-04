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
  const won = (v) => (Math.abs(v) >= 10000 ? (v / 10000).toFixed(v % 1000 ? 2 : 1).replace(/\.?0+$/, '') + '억' : (Math.round(v * 10) / 10).toLocaleString() + '만');
  const range = (lo, hi) => (lo === hi ? won(lo) : `${won(lo)}~${won(hi)}`);
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  const download = (name, data, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  // 사진은 용량이 커서 localStorage 대신 IndexedDB에 줄여서 저장한다
  const PH = { urls: {},
    open() { return this.p || (this.p = new Promise((res, rej) => { const r = indexedDB.open('interior-pm-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
    async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('p', mode), q = fn(t.objectStore('p')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); },
    put(id, blob) { return this.tx('readwrite', (o) => o.put(blob, id)); }, get(id) { return this.tx('readonly', (o) => o.get(id)); },
    del(id) { delete this.urls[id]; return this.tx('readwrite', (o) => o.delete(id)); },
    async up(id, blob) { if (NET.on) { try { await fetch('api/photo/' + id, { method: 'PUT', headers: NET.h(), body: blob }); } catch (e) { /* 다음 기회에 */ } } },
    async url(id) { if (!this.urls[id]) { let b = await this.get(id).catch(() => null);
      if (!b && NET.on) { try { const r = await fetch('api/photo/' + id, { headers: NET.h() }); if (r.ok) { b = await r.blob(); this.put(id, b).catch(() => {}); } } catch (e) { /* 오프라인 */ } }
      if (b) this.urls[id] = URL.createObjectURL(b); } return this.urls[id]; } };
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
    satWork: true, sunWork: false, budgetCap: 0, contract: 0, decisions: {}, tasks: {}, materials: {}, checks: {}, vendors: [], payments: [], logs: [], customTasks: [], members: [], extras: [], customMats: [], checkAdd: [], sim: { items: [], surf: {}, mats: {} } });
  let mem = null, storageOk = true, shared = false;
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return Object.assign(fresh(), JSON.parse(raw)); } catch (e) { storageOk = false; }
    return fresh();
  }
  function save() { if (shared) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { storageOk = false; mem = state; } if (NET.on) NET.queue(); }
  let state = load();
  // 이 기기를 쓰는 사람(이름)과 비밀번호. 기록마다 누가 했는지 남긴다.
  const AUTH = 'interior-pm-auth'; let auth = null; try { auth = JSON.parse(localStorage.getItem(AUTH)); } catch (e) { /* 없음 */ }
  const ME = () => (auth && auth.name) || '';
  const act = (text) => { (state.activity = state.activity || []).unshift({ id: uid(), t: Date.now(), by: ME(), text }); if (state.activity.length > 60) state.activity.length = 60; };
  const hasData = (st) => Object.keys(st.decisions || {}).length + (st.vendors || []).length + (st.logs || []).length + (st.payments || []).length > 0;
  // 서버(api/)가 있으면 여러 기기가 같은 기록을 본다. 없으면(GitHub Pages 등) 이 기기에만 저장한다.
  const NET = { on: false, online: false, rev: 0, base: null, timer: 0, busy: false, again: false, first: null,
    get known() { try { return localStorage.getItem(KEY + '-net') === '1'; } catch (e) { return false; } },
    h() { return { 'X-Pass': auth.pass }; },
    meta() { try { localStorage.setItem(KEY + '-net', '1'); localStorage.setItem(KEY + '-rev', this.rev); localStorage.setItem(KEY + '-base', JSON.stringify(this.base)); localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족 */ } },
    async probe(pass) { if (!location.protocol.startsWith('http')) return 'none'; try { const r = await fetch('api/state', { headers: { 'X-Pass': pass }, cache: 'no-store' });
      if (r.status === 401) return 'bad'; if (r.status === 429) return 'lock'; if (!r.ok) return 'none';
      const j = await r.json(); if (typeof j.rev !== 'number') return 'none'; this.first = j; return 'ok'; } catch (e) { return 'none'; } },
    start(j) { this.on = true; try { this.rev = +localStorage.getItem(KEY + '-rev') || 0; this.base = JSON.parse(localStorage.getItem(KEY + '-base')); } catch (e) { this.base = null; }
      if (j) { this.online = true; this.take(j); } },
    take(j) { // 서버에서 받은 상태를 반영. 내가 아직 못 올린 변경이 있으면 합친다.
      if (!j.state) { if (!j.rev) { this.rev = 0; this.base = null; this.queue(); } return; } // 서버가 비어 있으면 내 기록으로 시작
      const remote = Object.assign(fresh(), j.state);
      if (this.base) state = Object.assign(fresh(), E.merge3(this.base, state, remote));
      else if (hasData(state) && confirm('이 기기에 있던 기록을 함께 쓰는 기록에 합칠까요?\n「취소」를 누르면 이 기기의 기존 기록은 쓰지 않습니다.')) state = Object.assign(fresh(), E.merge3({}, state, remote));
      else state = remote;
      this.base = JSON.parse(JSON.stringify(remote)); this.rev = j.rev; this.meta();
      if (JSON.stringify(state) !== JSON.stringify(this.base)) this.queue(); },
    queue() { clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 400); },
    async push() { if (this.busy) { this.again = true; return; } this.busy = true;
      try { const sent = JSON.stringify(state), r = await fetch('api/state', { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, this.h()), body: `{"baseRev":${this.rev},"state":${sent}}` });
        if (r.status === 200) { this.rev = (await r.json()).rev; this.base = JSON.parse(sent); this.online = true; this.meta(); }
        else if (r.status === 409) { this.take(await r.json()); render(true); } // 그사이 다른 사람이 저장함
        else if (r.status === 401) gate('비밀번호가 바뀌었습니다. 다시 입력해 주세요.');
      } catch (e) { this.online = false; } finally { this.busy = false; if (this.again) { this.again = false; this.queue(); } } },
    async pull() { if (this.busy || shared || document.body.classList.contains('locked') || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return; // 입력 중에는 화면을 바꾸지 않는다
      try { const r = await fetch('api/state?rev=' + this.rev, { headers: this.h(), cache: 'no-store' }); if (r.status === 401) return gate('비밀번호가 바뀌었습니다. 다시 입력해 주세요.'); if (!r.ok) return;
        const j = await r.json(), was = this.online; this.online = true;
        if (j.state !== undefined) { this.take(j); render(true); } else if (JSON.stringify(state) !== JSON.stringify(this.base)) this.queue(); else if (!was) render(true);
      } catch (e) { if (this.online) { this.online = false; render(true); } } },
    loop() { setInterval(() => { if (!document.hidden) this.pull(); }, 12000); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.pull(); }); } };
  const ui = { mopen: null, logForm: 'log', vopen: null, photo: null, shareUrl: '', adj: false, view: 'home', sch: 'gantt', sel: null, sheet: null, open: {}, gFilter: 'build', gFit: true, gRange: 'build', sim: 2, logType: 'all', room: null, scroll: {} };
  let S, B;
  const recalc = () => { S = E.schedule(state, D, null, TODAY()); B = E.budget(state, D); };
  const tu = (id) => (state.tasks[id] = state.tasks[id] || {});
  const dec = (id) => D.decisions.find((d) => d.id === id);
  const optOf = (d) => d.opts.find((o) => o.id === S.s[d.id]);
  const confirmed = (id) => !!(state.decisions[id] && state.decisions[id].ok);
  const dueOf = (d) => { const t = S.byId[d.due] || S.byId.p_scope; return { plan: t.ef, last: t.lf }; };
  const matDue = (m) => { if (m.id === 'm_sash' && S.byId.p_sash_order) return S.byId.p_sash_order.es; const t = S.byId[m.task]; return t ? t.es - m.lead : null; };
  const MST = { none: '미정', picked: '선택 완료', ordered: '발주', arrived: '입고' };
  const mats = () => D.materials.filter((m) => m.when(S.s) && S.byId[m.task]).concat((state.customMats || []).filter((m) => S.byId[m.task]).map((m) => Object.assign({ custom: true }, m))).map((m) => Object.assign({}, m, { due: matDue(m), st: (state.materials[m.id] || {}).st || 'none', memo: (state.materials[m.id] || {}).memo || '' })).sort((a, b) => a.due - b.due);
  const changes = () => state.logs.filter((l) => l.type === 'change').reduce((a, l) => a + (+l.amount || 0), 0);
  const qLines = () => B.lines.filter((l) => l.id !== 'fee');
  const vTotal = (v) => { const it = Object.values(v.items || {}).reduce((a, x) => a + (+x || 0), 0); return it || v.quote || 0; };
  const photoIds = () => [...Object.values(state.tasks).flatMap((u) => u.photos || []), ...((state.sim || {}).renders || []).map((r) => r.photo), ...state.logs.flatMap((l) => l.photos || []), ...Object.values((state.siaan || {}).rooms || {}).flatMap((r) => r.photos || []), ...Object.values((state.siaan || {}).shots || {}).flat(), ...Object.values((state.sim || {}).mats || {}).flatMap((m) => [m.maps && m.maps.base, m.maps && m.maps.normal, m.maps && m.maps.rough, m.srcPhoto]).filter(Boolean)];
  const photoStrip = (ids, kind, id) => `<div class="phs">${(ids || []).map((p) => `<button class="ph" data-a="photo" data-p="${p}" data-kind="${kind}" data-id="${id}" aria-label="사진 크게 보기"><img data-ph="${p}" alt=""></button>`).join('')}${shared ? '' : `<label class="ph add">사진 추가<input type="file" accept="image/*" multiple hidden data-c="photo" data-kind="${kind}" data-id="${id}"></label>`}</div>`;
  function surveyRecs() { // 우리집 진단 답변 → 결정 항목 추천
    const v = state.survey || {}, r = {}, age = v.year ? 2027 - v.year : 0;
    if (v.sash === 'old') r.sash = ['all', '기존 창이 낡았거나 알루미늄입니다. 살면서는 바꾸기 어려운 공정입니다.'];
    if (v.sash === 'ok') r.sash = ['none', '창 상태가 양호합니다. 유지하면 예산과 일정이 크게 줄어듭니다.'];
    if (v.mold === 'y') r.insul = ['yes', '곰팡이·결로 자국이 있습니다. 단열을 보강하지 않으면 도배 후 다시 생깁니다.'];
    if (v.mold === 'n') r.insul = ['no', '곰팡이·결로 흔적이 없습니다.'];
    if (v.rust === 'y') r.plumb = ['full', '녹물이 나옵니다. 수도 배관 교체가 필요합니다.'];
    else if (v.dist === 'y' || (v.dist === 'u' && age >= 20)) r.plumb = ['dist', v.dist === 'y' ? '분배기에 녹·누수 흔적이 있습니다.' : `준공 ${age}년차로 분배기 수명이 다했을 가능성이 높습니다.`];
    else if (v.dist === 'n' && v.rust === 'n') r.plumb = ['none', '분배기와 수도 상태가 양호합니다.'];
    if (v.overlay === 'y') r.bath = ['full', '이미 덧방한 욕실입니다. 다시 덧방하면 문턱·하중 문제가 생겨 전체 철거가 원칙입니다.'];
    else if (v.overlay === 'n' && age && age < 15) r.bath = ['overlay', '비교적 새 욕실이라 덧방으로도 충분합니다.'];
    else if (age >= 20) r.bath = ['full', `준공 ${age}년차라 방수층 수명을 믿기 어렵습니다.`];
    if (v.door === 'bad') r.door = ['replace', '문틀이 뒤틀렸거나 문이 처졌습니다. 필름으로는 해결되지 않습니다.'];
    if (v.door === 'ok') r.door = ['film', '문과 문틀이 멀쩡합니다. 필름 리폼이 비용 대비 효과가 좋습니다.'];
    if (v.door === 'ok' && r.sash && r.sash[0] === 'none') r.demo = ['part', '문틀과 창을 살리므로 부분 철거로 충분합니다.'];
    return r;
  }
  const recOf = (d) => { const r = surveyRecs()[d.id]; return r ? r[0] : (d.opts.find((o) => o.rec) || {}).id; };
  const vendorOf = (id) => state.vendors.find((v) => v.id === (state.tasks[id] || {}).vendor);
  // 할 일 담당자: 함께하는 사람(members)은 {id, name} 목록이라 여러 기기에서 동시에 추가해도 합쳐진다. 공정별 담당은 tasks[id].owner(사람 id)
  const memberOf = (id) => (state.members || []).find((m) => m.id === (state.tasks[id] || {}).owner);
  const personal = (t) => /나/.test(t.who || ''); // 우리 쪽이 직접 해야 하는 일('나', '나+업체'). 나머지는 업체 작업이고 담당자는 확인·연락을 맡는다
  const unassigned = (t) => !memberOf(t.id) && t.status !== 'done';
  const workBy = (t) => (vendorOf(t.id) ? vendorOf(t.id).name : /업체/.test(t.who || '') ? '업체' : '');
  const whoTxt = (t) => [memberOf(t.id) ? memberOf(t.id).name : personal(t) ? '담당 미지정' : '', workBy(t)].filter(Boolean).join(' · ');
  const whoHtml = (t) => [memberOf(t.id) ? esc(memberOf(t.id).name) : personal(t) ? '<span class="bad">담당 미지정</span>' : '', esc(workBy(t))].filter(Boolean).join(' · ');
  const ownerSel = (t) => { const m = memberOf(t.id); return `<select data-c="towner" data-id="${t.id}" aria-label="${esc(t.name)} 담당자"><option value="">${personal(t) ? '담당 미지정' : '지정 안 함'}</option>${(state.members || []).map((x) => `<option value="${x.id}" ${m && m.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="__new">+ 새 사람 추가</option></select>`; };
  const ensureMe = () => { const n = ME(); if (!n || shared) return false; const ms = (state.members = state.members || []); if (ms.some((m) => m.name === n)) return false; ms.push({ id: uid(), name: n }); return true; };
  const by = (x) => (x && x.by ? ` · ${esc(x.by)}` : '');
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
    if (!NET.on && used >= 3 && since >= 7) a.push(['info', `마지막 백업 후 ${since}일이 지났습니다. 기록은 이 기기에만 있으니 <b>설정 › 내보내기</b>로 백업해 두세요.`]);
    if (state.budgetCap && state.contract && state.contract + changes() > state.budgetCap) a.push(['bad', `계약 총액과 추가·변경 합계(${won(state.contract + changes())})가 예산 상한(${won(state.budgetCap)})을 넘었습니다.`]);
    const cf = S.tasks.filter((x) => x.conflict && x.conflict.length);
    if (cf.length) a.push(['warn', `지정한 시작일이 앞 공정과 겹칩니다: ${cf.map((x) => esc(x.name)).join(', ')}`]);
    const un = S.tasks.filter((x) => personal(x) && unassigned(x));
    if (un.length) a.push([un.some((x) => x.es - t <= 7) ? 'warn' : 'info', `담당자가 정해지지 않은 할 일 <b>${un.length}건</b> — 더보기 › 역할 분배에서 나눠 맡으세요.`]);
    const open = state.logs.filter((l) => l.type === 'issue' && !l.done).length;
    if (open) a.push(['info', `미해결 하자·이슈 ${open}건`]);
    return a;
  }
  function taskRow(t, extra) {
    const lab = { todo: '예정', doing: '진행 중', done: '완료' };
    return `<div class="row" role="button" tabindex="0" data-a="task" data-id="${t.id}"><button class="st-btn" data-a="cycle" data-id="${t.id}" aria-label="${esc(t.name)} 상태: ${lab[t.status]}. 눌러서 변경"><span class="st ${t.status}"></span></button>
      <span class="row-main"><b>${esc(t.name)}</b><small>${whoHtml(t)}${extra || ''}</small></span>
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
    <button class="card cost" data-a="go" data-v="budget"><span><small>${B.nFirm ? `예상 비용 (확정 ${B.nFirm}개 항목 반영, 예비비 포함)` : '예상 비용 (예비비 포함)'}</small><b>${range(B.totalLo, B.totalHi)}원</b></span><span class="go">예산 ›</span></button>
    ${al.length ? `<h2>확인이 필요해요<small>${al.length}</small></h2><div class="card alerts">${al.map(([c, m]) => `<div class="al ${c}"><i></i><p>${m}</p></div>`).join('')}</div>` : ''}
    <h2>지금 챙길 일</h2>
    <div class="card list">${now.length ? now.map((x) => taskRow(x, x.status === 'todo' ? ` · 늦어도 ${fd(x.ls)}까지 시작` : '')).join('') : '<p class="empty">오늘 기준으로 챙길 일이 없습니다.</p>'}</div>
${(() => { const me = (state.members || []).find((m) => m.name === ME()); if (!me) return '';
      const my = S.tasks.filter((x) => (state.tasks[x.id] || {}).owner === me.id && x.status !== 'done').sort((a, b) => a.es - b.es); if (!my.length) return '';
      return `<h2>내가 맡은 일<small>${my.length}</small></h2><div class="card list">${my.slice(0, 5).map((x) => taskRow(x)).join('')}${my.length > 5 ? '<button class="btn ghost wide" data-a="go" data-v="assign">전체 보기</button>' : ''}</div>`; })()}
${(() => { const tm = S.tasks.filter((x) => x.phase === 'build' && x.status === 'todo' && x.es > t && x.es <= t + 2); if (!tm.length) return '';
      return `<h2>미리 확인 전화</h2><div class="card list">${tm.map((x) => { const v = vendorOf(x.id); return `<div class="row"><span class="row-main"><b>${fd(x.es)} ${esc(x.name)}</b><small>${v ? esc(v.name) : '담당 업체 미지정'} · 투입 인원, 자재 도착, 시작 시간을 확인하세요</small></span>${v && v.phone ? `<a class="btn small" href="tel:${esc(v.phone)}">전화</a>` : ''}</div>`; }).join('')}</div>`; })()}
    ${(state.activity || []).length ? `<h2>최근 활동</h2><div class="card list">${state.activity.slice(0, 5).map((a) => `<div class="row"><span class="row-main"><b>${esc(a.text)}</b><small>${esc(a.by || '이름 없음')} · ${fd(Math.floor((a.t + 9 * 3600000) / 86400000))}</small></span></div>`).join('')}</div>` : ''}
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
            <span class="opt-h"><b>${esc(o.label)}</b>${o.id === recOf(d) ? chip(surveyRecs()[d.id] ? '진단 추천' : '추천', 'good') : ''}${o.cost ? `<em>${o.cost[1] ? range(o.cost[0], o.cost[1]) : '0'}</em>` : ''}</span>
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
      <p class="hint">항목을 열고 선택지를 누르면 결정됩니다. 선택지마다 <b>비용과 완공일이 어떻게 달라지는지</b> 보여 드립니다. 금액은 대략적인 시세 범위입니다. <button class="lnk" data-a="go" data-v="survey">우리집 진단</button>을 하면 추천이 집 상태에 맞게 바뀝니다.</p>
      ${pend ? '<button class="btn wide rec" data-a="confirmAll">잘 모르겠다면 추천안 그대로 전부 결정</button>' : ''}
      ${cats.map((c) => `<h2>${c}</h2>${D.decisions.filter((d) => d.cat === c).map(one).join('')}`).join('')}`;
  }

  // ── 공정 ──
  function vSchedule() {
    const tabs = [['gantt', '공정표'], ['wbs', 'WBS'], ['graph', '관계도'], ['list', '목록']];
    return `<div class="seg">${tabs.map(([k, l]) => `<button class="${ui.sch === k ? 'on' : ''}" data-a="sch" data-k="${k}">${l}</button>`).join('')}</div>
      <button class="btn wide edit" data-a="go" data-v="align">일정 수정</button>
      <div class="sumline"><span class="${marginCls(S.margin)}">완공 ${fd(S.end)} · ${marginTxt(S.margin)}</span><span>기한 ${fd(S.deadline)}</span>
      <span class="lg"><i class="lg-c"></i>늦어지면 완공이 밀리는 공정</span></div>
      ${ui.sch === 'gantt' ? gantt() : ui.sch === 'wbs' ? vWbs() : ui.sch === 'graph' ? graph() : taskList()}
      <h2>도구</h2><div class="card tools"><button data-a="go" data-v="align"><b>일정 수정</b><small>착공·완공일, 공정별 시작일·기간, 안 하는 공정 제외</small><span class="go">›</span></button>
      <button data-a="ics"><b>휴대폰 캘린더에 넣기</b><small>일정과 결정·발주·지급 기한을 전날 알림과 함께 저장</small><span class="go">›</span></button>
      <button data-a="shareText" data-k="week"><b>이번 주 일정 보내기</b><small>앞으로 7일 할 일·공사 일정을 문자·카톡으로 공유</small><span class="go">›</span></button>
      <button data-a="go" data-v="print"><b>인쇄·공유</b><small>일정표 인쇄, 가족·업체용 보기 전용 링크</small><span class="go">›</span></button></div>`;
  }
  // ── WBS: 단계 → 공정 묶음 → 공정 → 자재·결정. 진척률은 기간 가중. ──
  function wbsItems() { const it = {}, t0 = TODAY();
    mats().forEach((m) => (it[m.task] = it[m.task] || []).push({ name: `자재 · ${m.name}`, sub: `${MST[m.st]} · ${fd(m.due)}까지`, status: m.st === 'arrived' ? 'done' : m.st === 'none' ? 'todo' : 'doing', a: 'go', v: 'materials', warn: m.st === 'none' && m.due - t0 <= 7, es: m.due, ef: m.due }));
    D.decisions.forEach((d) => { const t = S.byId[d.due] ? d.due : 'p_scope', due = dueOf(d).last; (it[t] = it[t] || []).push({ name: `결정 · ${d.title}`, sub: `${optOf(d).label}${confirmed(d.id) ? '' : ` · 미정, ${fd(due)}까지`}`, status: confirmed(d.id) ? 'done' : 'todo', a: 'openDec', id: d.id, warn: !confirmed(d.id) && due - t0 <= 7, es: due, ef: due }); });
    return it; }
  const wbsData = () => E.wbs(S, D.groups, ui.wbsItems ? wbsItems() : {}, TODAY());
  function vWbs() {
    const W = wbsData(), root = W.root, closed = ui.wbsClosed || {}, pct = (v) => Math.round((v || 0) * 100), lab = { todo: '예정', doing: '진행 중', done: '완료' };
    const all = S.tasks.length, nd = S.tasks.filter((t) => t.status === 'done').length, ng = S.tasks.filter((t) => t.status === 'doing').length;
    const row = (n, depth) => {
      if (n.kind === 'item') return `<div class="wb item l${depth} ${n.status} ${n.warn ? 'warn' : ''}" data-a="${n.a}" ${n.v ? `data-v="${n.v}"` : ''} ${n.id ? `data-id="${n.id}"` : ''} role="button" tabindex="0"><span class="wb-no">${n.no}</span><span class="wb-n"><b>${esc(n.name)}</b><small>${esc(n.sub)}</small></span><span class="wb-d">${n.es != null ? fd(n.es) : ''}</span><span class="wb-k"></span><span class="wb-p"><span class="st ${n.status}"></span></span></div>`;
      const t = n.kind === 'task' && S.byId[n.id], kids = n.kids || [], open = n.kind === 'task' ? true : !closed[n.id];
      const u = t ? state.tasks[t.id] || {} : {}, ck = t && t.check && t.check.length ? ` · 확인 ${(t.check || []).filter((_, i) => u.checks && u.checks[i]).length}/${t.check.length}` : '';
      const sub = t ? '' : `공정 ${n.count}개 · ${n.status === 'done' ? '완료' : `${pct(n.prog)}% 진행`}${n.critical && n.status !== 'done' ? ' · 핵심 경로 포함' : ''}`;
      const head = `<div class="wb ${n.kind} l${depth} ${n.status} ${n.critical && n.status !== 'done' ? 'crit' : ''}" data-a="${t ? 'task' : 'wbsT'}" data-id="${n.id}" role="button" tabindex="0">
        <span class="wb-no">${n.no}</span><span class="wb-n">${t ? '' : `<i class="caret ${open ? 'up' : ''}">›</i>`}${n.color ? `<i class="dot" style="background:${n.color}"></i>` : ''}<b>${esc(n.name)}</b><small>${t ? whoHtml(t) + (t.status === 'done' ? '' : t.critical ? ' · <span class="bad">늦으면 안 됨</span>' : ` · 여유 ${t.float}일`) + ck : sub}</small></span>
        <span class="wb-d">${fd(n.es)}<br>~${fd(n.ef)}</span><span class="wb-k">${t ? `${n.dur}일` : `${n.dur}일간`}</span>
        <span class="wb-p"><i class="pb"><i style="width:${pct(n.prog)}%"></i></i><em>${t ? lab[n.status] : pct(n.prog) + '%'}</em></span></div>`;
      return head + (open ? kids.map((k) => row(k, depth + 1)).join('') : '');
    };
    return `<div class="card wbs-sum"><div class="wbs-k"><div><small>전체 진척</small><b>${pct(root.prog)}%</b></div><div><small>완료</small><b>${nd}<em>/${all}</em></b></div><div><small>진행 중</small><b>${ng}</b></div><div><small>완공 예정</small><b class="${marginCls(S.margin)}">${fd(S.end)}</b></div></div>
      <i class="pb big"><i style="width:${pct(root.prog)}%"></i></i>
      <div class="btns"><button class="btn small" data-a="wbsAll" data-k="open">모두 펼치기</button><button class="btn small" data-a="wbsAll" data-k="close">묶음만 보기</button><button class="btn small ${ui.wbsItems ? 'on' : ''}" data-a="wbsItems">자재·결정 ${ui.wbsItems ? '숨기기' : '함께 보기'}</button><button class="btn small" data-a="wbsCsv">엑셀(CSV) 저장</button></div></div>
      <div class="card wbs"><div class="wb hd"><span class="wb-no">번호</span><span class="wb-n">작업</span><span class="wb-d">기간</span><span class="wb-k">일수</span><span class="wb-p">진척</span></div>${W.phases.map((ph) => row(ph, 0)).join('')}</div>
      <p class="hint">WBS는 전체 일을 단계 → 공정 묶음 → 공정으로 나눈 표입니다. 묶음을 누르면 접고 펼치고, 공정을 누르면 상세가 열립니다. 진척률은 완료한 공정의 기간 비율이고, 진행 중인 공정은 지난 날수만큼 반영합니다. 「자재·결정 함께 보기」를 켜면 공정마다 골라야 할 자재와 결정이 기한과 함께 붙습니다.</p>`;
  }
  function wbsCsv() {
    const W = E.wbs(S, D.groups, wbsItems(), TODAY()), rows = [['WBS', '수준', '이름', '시작', '종료', '일수', '진척률(%)', '상태', '담당', '여유(일)', '핵심 경로']], lab = { todo: '예정', doing: '진행 중', done: '완료' };
    const walk = (n, lv) => { const t = n.kind === 'task' && S.byId[n.id];
      rows.push([n.no, { phase: '단계', group: '묶음', task: '공정', item: '항목' }[n.kind], n.name + (n.kind === 'item' && n.sub ? ` (${n.sub})` : ''), n.es != null ? E.n2d(n.es) : '', n.ef != null ? E.n2d(n.ef) : '', n.kind === 'item' ? '' : n.dur, n.kind === 'item' ? '' : Math.round(n.prog * 100), lab[n.status] || '', t ? whoTxt(t) : '', t ? t.float : n.kind === 'item' ? '' : n.float, n.critical ? 'O' : '']);
      (n.kids || []).forEach((k) => walk(k, lv + 1)); };
    W.phases.forEach((p) => walk(p, 0));
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => { const x = String(v ?? ''); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(',')).join('\r\n');
    download(`우리집-인테리어-WBS-${todayStr()}.csv`, csv, 'text/csv;charset=utf-8');
  }
  // 문자·카톡으로 보낼 글: 이번 주 공사 일정, 남은 하자 목록
  function shareTextOf(k) { const t = TODAY(), title = '[우리집 인테리어]';
    if (k === 'week') { const ts = S.tasks.filter((x) => x.status !== 'done' && x.es <= t + 7 && x.ef >= t).sort((a, b) => a.es - b.es);
      return ts.length ? `${title} ${fd(t)}부터 7일 일정\n` + ts.map((x) => `• ${fd(x.es)}${x.ef > x.es ? '~' + fd(x.ef) : ''} ${x.name}${whoTxt(x) ? ' (' + whoTxt(x) + ')' : ''}${x.status === 'doing' ? ' — 진행 중' : ''}`).join('\n') + `\n완공 예정 ${fd(S.end)} · 이사 ${fd(E.d2n(state.moveDate))}` : ''; }
    const is = state.logs.filter((l) => l.type === 'issue' && !l.done);
    return is.length ? `${title} 하자·보수 요청 ${is.length}건 (${fd(t)})\n` + is.map((l, i) => `${i + 1}. ${l.room ? '[' + l.room + '] ' : ''}${l.text.replace(/\s+/g, ' ')}${l.task && S.byId[l.task] ? ' / ' + S.byId[l.task].name : ''}${l.due ? ' / ' + fd(E.d2n(l.due)) + '까지' : ''}`).join('\n') + '\n사진은 따로 보내 드립니다. 확인 부탁드립니다.' : ''; }
  function gantt() {
    const tasks = S.tasks.filter((t) => ui.gRange === 'all' || t.phase !== 'prep');
    const min = Math.min(...tasks.map((t) => t.es), ui.gRange === 'all' ? TODAY() : E.d2n(state.buildStart)) - 1;
    const max = Math.max(...tasks.map((t) => Math.max(t.ef, t.lf)), E.d2n(state.moveDate)) + 1;
    const n = max - min + 1, dw = { S: 18, M: 30, L: 46 }[ui.gZoom || 'M'], rh = 44, nw = 118;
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
        ${t.phase === 'ms' ? `<i class="g-ms" style="left:${x + w / 2 - 8}px" title="${esc(t.name)}"></i>` : `<i class="g-bar ${t.status} ${t.critical ? 'crit' : ''} ${t.float < 0 ? 'neg' : ''}" style="left:${x + 2}px;width:${w - 4}px;background:${D.groups[t.grp].color}">${t.status === 'done' ? '✓' : ''}</i>`}</div></div>`;
    }).join('');
    let arrows = '';
    tasks.forEach((t) => t.deps.forEach(([d]) => {
      if (idx[d] === undefined) return; const p = S.byId[d];
      const x1 = (p.ef - min + 1) * dw - 2, y1 = idx[d] * rh + rh / 2, x2 = (t.es - min) * dw + 2, y2 = idx[t.id] * rh + rh / 2;
      const cr = t.critical && p.critical && t.drivers.includes(d);
      if (!cr && ui.sel !== t.id && ui.sel !== d) return; // 핵심 경로와 선택한 공정의 연결만 그린다
      arrows += `<path class="${cr ? 'crit' : 'selp'}" d="M${x1},${y1} C${x1 + 14},${y1} ${x2 - 14},${y2} ${x2},${y2}"/>`;
    }));
    return `<div class="g-ctl"><div class="seg small"><button class="${ui.gRange === 'build' ? 'on' : ''}" data-a="grange" data-k="build">공사 기간</button><button class="${ui.gRange === 'all' ? 'on' : ''}" data-a="grange" data-k="all">준비 포함 전체</button></div>
      <div class="g-z"><button class="btn small" data-a="gzoom" data-k="-" aria-label="축소" ${ui.gZoom === 'S' ? 'disabled' : ''}>−</button><button class="btn small" data-a="gzoom" data-k="+" aria-label="확대" ${ui.gZoom === 'L' ? 'disabled' : ''}>+</button><button class="btn small" data-a="gtoday">오늘</button></div></div>
    <div class="gantt gz-${ui.gZoom || 'M'}" id="gantt" data-min="${min}" data-dw="${dw}" data-nw="${nw}"><div class="g-inner" style="width:${nw + n * dw}px">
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
    const adjBox = `<div class="form2"><label>실제 시작<input type="date" data-c="tfield" data-id="${id}" data-k="actualStart" value="${u.actualStart || ''}"></label>
      <label>실제 종료<input type="date" data-c="tfield" data-id="${id}" data-k="actualEnd" value="${u.actualEnd || ''}"></label>
      <label>기간 변경(일)<input type="number" min="1" max="60" data-c="tfield" data-id="${id}" data-k="dur" value="${u.dur || ''}" placeholder="${t.baseDur}"></label>
      <label>시작일 지정<input type="date" data-c="tfield" data-id="${id}" data-k="fix" value="${u.fix || ''}"></label></div><small class="muted">업체 공정표와 다르면 여기서 맞추세요. 늦어도 ${fd(t.ls)}에는 시작해야 합니다.</small>
      <h3>먼저 끝나야 하는 일 바꾸기</h3><div class="chips">${t.deps.map(([d]) => `<button class="chip link" data-a="depDel" data-id="${id}" data-dep="${d}">${esc(S.byId[d].name)} ✕</button>`).join('')}</div>
      <label>추가<select data-c="depAdd" data-id="${id}"><option value="">공정 선택</option>${S.tasks.filter((x) => x.id !== id && x.phase !== 'ms' && !rel.down.has(x.id) && !t.deps.some(([d]) => d === x.id)).map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>
      ${u.depAdd || u.depDel ? `<button class="btn ghost wide" data-a="depReset" data-id="${id}">선후행을 기본값으로</button>` : ''}
      ${t.phase === 'build' ? `<button class="btn ghost wide" data-a="skip" data-id="${id}">이 공정은 하지 않음 (일정에서 제외)</button>` : ''}`;
    return `<div class="sheet-h"><div><b>${esc(t.name)}</b><small>${D.groups[t.grp].label} · 담당 ${esc(whoTxt(t))}${t.noise ? ' · 소음 공정' : ''}</small></div><button class="x" data-a="close" aria-label="닫기">✕</button></div>
      <div class="kv"><div><small>예정</small><b>${fd(t.es)}${t.ef > t.es ? ' ~ ' + fd(t.ef) : ''}</b></div><div><small>기간</small><b>${t.dur}일</b></div>
      <div class="${t.float < 0 ? 'bad' : t.float <= 1 ? 'warn' : ''}"><small>여유</small><b>${t.float}일</b></div></div>
      <div class="seg">${[['todo', '예정'], ['doing', '진행 중'], ['done', '완료']].map(([k, l]) => `<button class="${t.status === k ? 'on' : ''}" data-a="status" data-id="${id}" data-k="${k}">${l}</button>`).join('')}</div>
      <button class="btn wide edit" data-a="adj">${ui.adj ? '일정 수정 닫기' : '이 공정 일정 수정'}</button>
      ${ui.adj ? `<div class="adj">${adjBox}</div>` : ''}
      ${fl}<p class="why">${esc(t.desc)}</p>
      <label>${personal(t) ? '담당자' : '현장 확인 담당 (일정 확인·연락·검수)'}${ownerSel(t)}</label>
      ${t.phase === 'build' && state.vendors.length ? `<label>담당 업체<select data-c="tvendor" data-id="${id}"><option value="">지정 안 함</option>${state.vendors.map((v) => `<option value="${v.id}" ${u.vendor === v.id ? 'selected' : ''}>${esc(v.name)}${v.trade ? ' (' + esc(v.trade) + ')' : ''}</option>`).join('')}</select></label>${vendorOf(id) && vendorOf(id).phone ? `<a class="btn wide" href="tel:${esc(vendorOf(id).phone)}">${esc(vendorOf(id).name)}에 전화</a>` : ''}` : ''}
      ${checks ? `<h3>${t.phase === 'build' ? '끝났을 때 확인할 것' : '할 일'}</h3><div class="checks">${checks}</div>` : ''}
      <h3>먼저 끝나야 하는 일</h3><div class="chips">${t.deps.length ? t.deps.map(([d, l]) => link(d, l)).join('') : '<small>없음. 바로 시작할 수 있습니다.</small>'}</div>
      <h3>이 일이 끝나야 시작되는 일</h3><div class="chips">${t.succ.length ? t.succ.map(([x, l]) => link(x, l)).join('') : '<small>없음</small>'}</div>
      ${rel.down.size > t.succ.length ? `<small class="muted">간접 영향까지 포함하면 뒤따르는 일정 ${rel.down.size}개</small>` : ''}
      ${t.phase !== 'ms' ? simBox(t, im) : ''}
      ${t.phase === 'build' ? `<h3>현장 사진</h3>${photoStrip(u.photos, 'task', id)}<small class="muted">마감재로 덮이기 전의 배관·배선·방수는 꼭 찍어 두세요.</small>` : ''}
      ${t.conflict && t.conflict.length ? `<div class="alert warn">지정한 시작일이 앞 공정(${t.conflict.map((x) => esc(S.byId[x].name)).join(', ')})이 끝나기 전입니다. 실제로 겹쳐서 진행하는 게 아니라면 날짜를 확인하세요.</div>` : ''}
      <h3>메모</h3><textarea data-c="tfield" data-id="${id}" data-k="memo" rows="3" placeholder="업체 연락, 합의 사항, 특이점">${esc(u.memo || '')}</textarea>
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
      <h2>항목별 예상·확정 <small>${B.nFirm ? `확정 ${B.nFirm}/${B.lines.length}` : '결정 탭 선택 기준'}</small></h2>
      <div class="card table">${(() => { const mx = Math.max(1, ...B.lines.map((l) => Math.max(l.hi, l.firm || 0)));
        const srcOf = (l) => (l.firmSrc === 'me' ? '직접 입력' : (state.vendors.find((v) => v.id === l.firmSrc) || {}).name ? `${state.vendors.find((v) => v.id === l.firmSrc).name} 견적` : '');
        const diff = (l) => l.firm == null ? '' : l.id === 'fee' && l.firm === 0 && l.firmSrc !== 'me' ? '<small class="good">견적 항목에 포함</small>' : l.firm < l.lo ? `<small class="good">예상보다 ${won(l.lo - l.firm)} 낮음</small>` : l.firm > l.hi ? `<small class="bad">예상보다 ${won(l.firm - l.hi)} 높음</small>` : '<small>예상 범위 안</small>';
        return B.lines.slice().sort((a, b) => b.hi + b.lo - a.hi - a.lo).map((l) => `<div class="tr bl-row ${l.firm != null ? 'firm' : ''}"><span><b>${esc(l.label)}${l.extra ? ' ' + chip('직접 추가') : ''}</b><small>${esc(l.opt || '')}</small>
          <i class="bl"><i style="left:${(l.lo / mx) * 100}%;width:${Math.max(1.5, ((l.hi - l.lo) / mx) * 100)}%"></i><i class="lo" style="width:${(l.lo / mx) * 100}%"></i>${l.firm != null ? `<i class="fm" style="left:${(l.firm / mx) * 100}%"></i>` : ''}</i>
          <span class="firm-f"><label>확정<input type="number" inputmode="decimal" step="any" min="0" data-c="firm" data-id="${l.id}" value="${l.firm != null ? l.firm : ''}" placeholder="만원" ${shared ? 'disabled' : ''} aria-label="${esc(l.label)} 확정 금액(만원)"></label>${diff(l)}${l.firm != null && srcOf(l) ? `<small class="muted">${esc(srcOf(l))}</small>` : ''}</span></span>
          <em>${l.firm != null ? `<b>${won(l.firm)}</b><s>${range(l.lo, l.hi)}</s>` : range(l.lo, l.hi)}</em>${l.extra && !shared ? `<button class="x" aria-label="삭제" data-a="del" data-l="extras" data-id="${l.id}">✕</button>` : ''}</div>`).join(''); })()}
        ${B.nFirm ? `<div class="tr"><span><b>확정 금액 합계</b><small>${B.nFirm}개 항목</small></span><em>${won(B.firmSum)}</em></div><div class="tr"><span><b>아직 확정 안 된 항목</b><small>예상 범위로 계산</small></span><em>${range(B.lo - B.firmSum, B.hi - B.firmSum)}</em></div>` : ''}
        <div class="tr"><span><b>예비비 10%</b><small>철거 후 발견되는 추가 공사 대비 — 구축은 거의 반드시 씁니다</small></span><em>${range(B.reserve[0], B.reserve[1])}</em></div>
        <div class="tr total"><span><b>합계</b>${B.nFirm ? `<small>확정 + 나머지 예상 + 예비비 · 모두 예상일 때 ${range(Math.round(B.expLo * 1.1), Math.round(B.expHi * 1.1))}</small>` : ''}</span><em>${range(B.totalLo, B.totalHi)}</em></div>
        ${B.nFirm && state.contract && Math.abs(B.firmSum - state.contract) >= 1 && B.nFirm === B.lines.length ? `<div class="alert warn">모든 항목의 확정 금액 합계(${won(B.firmSum)})가 계약 총액(${won(state.contract)})과 ${won(Math.abs(B.firmSum - state.contract))} 다릅니다. 계약서 금액을 다시 확인하세요.</div>` : ''}</div>
      ${shared ? '' : `<div class="card"><h3>공사·구입 항목 추가</h3><form data-f="addExtra" class="form2"><label class="full">항목<input name="label" required maxlength="40" placeholder="예: 커튼·블라인드, 가전 교체, 줄눈 시공"></label>
        <label>최소(만원)<input name="lo" type="number" inputmode="numeric" min="0"></label><label>최대(만원)<input name="hi" type="number" inputmode="numeric" min="0"></label><label class="full">메모<input name="note" maxlength="60" placeholder="견적처, 포함 내용"></label><button class="btn primary full">추가</button></form>
        <small class="muted">결정 목록에 없는 공사나 따로 사는 물건을 넣으면 예상 합계·예비비에 함께 계산되고, 업체 견적 비교표에도 나옵니다.</small></div>`}
      <p class="hint">예상 금액은 수도권 31평 기준의 대략적인 시세 범위입니다(막대의 진한 부분은 최소, 옅은 부분은 최대까지). 업체와 협의해 정해진 금액은 항목마다 <b>확정</b> 칸에 적으세요. 업체·견적에서 업체를 「선정」하면 그 업체의 항목별 견적이 확정 칸에 자동으로 들어가고, 직접 적은 값은 덮어쓰지 않습니다. 확정한 항목은 예상 범위 대신 확정 금액으로 합계에 들어갑니다.</p>
      <h2>대금 지급 ${plan ? `(계획 ${won(plan)} / 지급 ${won(paid)})` : ''}</h2>
      <div class="card list">${state.payments.length ? state.payments.slice().sort((a, b) => (a.date > b.date ? 1 : -1)).map((p) => ui.edit === p.id ? `<form data-f="editPay" class="form2 edit-f"><input type="hidden" name="id" value="${p.id}"><label>날짜<input type="date" name="date" value="${esc(p.date)}" required></label><label>금액(만원)<input type="number" name="amount" value="${p.amount}" required></label><label class="full">내용<input name="label" value="${esc(p.label)}" required></label><div class="btns full"><button class="btn primary">저장</button><button type="button" class="btn" data-a="edit" data-id="">취소</button></div></form>`
        : `<div class="row"><label class="chk"><input type="checkbox" data-c="paid" data-id="${p.id}" ${p.paid ? 'checked' : ''}><span><b>${esc(p.label)}</b><small>${esc(p.date)} · ${won(p.amount)}원${by(p)}</small></span></label>${shared ? '' : `<button class="x" aria-label="고치기" data-a="edit" data-id="${p.id}">✎</button><button class="x" aria-label="삭제" data-a="del" data-l="payments" data-id="${p.id}">✕</button>`}</div>`).join('') : '<p class="empty">지급 내역이 없습니다.</p>'}
      <form data-f="addPay" class="form2"><label>날짜<input type="date" name="date" value="${todayStr()}" required></label><label>금액(만원)<input type="number" name="amount" required></label><label class="full">내용<input name="label" placeholder="예: 계약금, 타일 자재비, 추가 공사" required></label><button class="btn primary full">추가</button></form>
      ${state.contract ? '<button class="btn wide" data-a="payPlan">계약 총액으로 표준 지급 일정 만들기 (10/40/40/10)</button>' : ''}</div>
      <p class="hint">잔금(10% 이상)은 반드시 최종 점검·하자 보수가 끝난 뒤에 지급하세요. 공사 진행보다 돈이 먼저 나가면 협상력이 사라집니다. 추가 공사비는 합의 즉시 여기에 기록하세요.</p>`;
  }

  // ── 자재 ──
  function vMaterials() {
    const st = [['none', '미정'], ['picked', '선택 완료'], ['ordered', '발주'], ['arrived', '입고']];
    return `<p class="hint">결정한 공사 범위에 필요한 자재·사양 목록입니다. 기한은 해당 공정 시작일에서 제작·배송 기간을 거꾸로 계산한 날짜입니다. 턴키라면 업체가 발주하지만 <b>선택은 내가</b> 기한 안에 해 줘야 합니다.</p>
      ${mats().map((m) => `<div class="card mat ${m.st}"><div class="row-main"><b>${esc(m.name)}${m.custom ? ' ' + chip('직접 추가') : ''}</b>${chip(`~${fd(m.due)}`, m.st === 'none' && m.due - TODAY() <= 7 ? 'bad' : 'todo')}${m.custom && !shared ? `<button class="x" aria-label="삭제" data-a="del" data-l="customMats" data-id="${m.id}">✕</button>` : ''}</div>
        <small>${esc(m.spec)}</small><small class="muted">사용 공정: ${esc(S.byId[m.task].name)} (${fd(S.byId[m.task].es)})</small>
        <div class="seg small">${st.map(([k, l]) => `<button class="${m.st === k ? 'on' : ''}" data-a="mst" data-id="${m.id}" data-k="${k}">${l}</button>`).join('')}</div>
        <input data-c="mmemo" data-id="${m.id}" value="${esc(m.memo)}" placeholder="메모">
        ${(() => { const it = (state.materials[m.id] || {}).items || [], sum = it.reduce((a, x) => a + (x.qty || 1) * (x.price || 0), 0);
          return `<button class="btn ghost wide vi-t" data-a="mopen" data-id="${m.id}">${ui.mopen === m.id ? '상세 닫기' : `상세 ${it.length}건${sum ? ' · ' + won(sum) + '원' : ''}`}</button>${ui.mopen === m.id ? `${it.map((x) => `<div class="row"><span class="row-main"><b>${esc(x.where || '공통')} · ${esc(x.name)}</b><small>${x.qty ? esc(x.qty) + (x.unit ? esc(x.unit) : '') : ''}${x.price ? ` × ${won(x.price)}원` : ''}${by(x)}</small></span><button class="x" aria-label="삭제" data-a="mdel" data-id="${m.id}" data-i="${x.id}">✕</button></div>`).join('')}
            <form data-f="addMat" class="form2"><input type="hidden" name="mid" value="${m.id}"><label>위치<input name="where" placeholder="예: 안방, 거실"></label><label>제품·품번·색상<input name="name" required></label><label>수량<input name="qty" type="number" step="any" inputmode="decimal"></label><label>단위<input name="unit" placeholder="㎡, 롤, 개"></label><label class="full">단가(만원)<input name="price" type="number" step="any" inputmode="decimal"></label><button class="btn primary full">추가</button></form>` : ''}`; })()}</div>`).join('')}
      ${shared ? '' : `<div class="card"><h3>자재 직접 추가</h3><form data-f="addCMat" class="form2"><label>자재 이름<input name="name" required maxlength="40" placeholder="예: 커튼·블라인드, 식탁등"></label>
        <label>사용 공정<select name="task">${S.tasks.filter((t) => t.phase === 'build').map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
        <label>공정 며칠 전까지 정하나요<input name="lead" type="number" inputmode="numeric" min="0" max="60" value="7"></label><label>사양·메모<input name="spec" maxlength="120" placeholder="색상, 크기, 구입처"></label><button class="btn primary full">추가</button></form>
        <small class="muted">목록에 없는 자재도 넣을 수 있습니다. 기한은 사용 공정 시작일에서 거꾸로 계산되고, 홈 알림·캘린더·WBS에 함께 나옵니다.</small></div>`}`;
  }

  // ── 체크리스트 ──
  function vChecklist() {
    return D.checklists.map((g) => { const c = state.checks[g.id] || {}, add = (state.checkAdd || []).filter((x) => x.g === g.id), n = g.items.filter((_, i) => c[i]).length + add.filter((x) => c['c_' + x.id]).length;
      return `<h2>${g.title} <small>${n}/${g.items.length + add.length}</small></h2><div class="card">${g.items.map((it, i) => `<label class="chk"><input type="checkbox" data-c="check" data-id="${g.id}" data-i="${i}" ${c[i] ? 'checked' : ''}><span>${esc(it)}</span></label>`).join('')}
        ${add.map((x) => `<div class="chk-row"><label class="chk"><input type="checkbox" data-c="check" data-id="${g.id}" data-i="c_${x.id}" ${c['c_' + x.id] ? 'checked' : ''}><span>${esc(x.text)}<small class="muted">${x.by ? ' · ' + esc(x.by) : ''}</small></span></label>${shared ? '' : `<button class="x" aria-label="삭제" data-a="del" data-l="checkAdd" data-id="${x.id}">✕</button>`}</div>`).join('')}
        ${shared ? '' : `<form data-f="addCheck" class="inline-add"><input type="hidden" name="g" value="${g.id}"><input name="text" maxlength="100" placeholder="우리 집에 맞는 항목 추가" required><button class="btn small">추가</button></form>`}</div>`; }).join('') +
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
      <div class="card list">${state.vendors.length ? state.vendors.map((v) => ui.edit === v.id ? `<form data-f="editVendor" class="form2 edit-f"><input type="hidden" name="id" value="${v.id}"><label>업체명<input name="name" value="${esc(v.name)}" required></label><label>공정/구분<input name="trade" value="${esc(v.trade || '')}"></label>
        <label>연락처<input name="phone" type="tel" value="${esc(v.phone || '')}"></label><label>총 견적(만원)<input name="quote" type="number" inputmode="numeric" value="${v.quote || ''}"></label><label class="full">메모<input name="memo" value="${esc(v.memo || '')}"></label><div class="btns full"><button class="btn primary">저장</button><button type="button" class="btn" data-a="edit" data-id="">취소</button></div></form>` : `<div class="vd ${v.picked ? 'picked' : ''}"><div class="row"><span class="row-main"><b>${esc(v.name)} ${v.picked ? chip('선정', 'done') : ''}</b><small>${esc(v.trade || '')}${v.trade ? ' · ' : ''}${v.by ? esc(v.by) + ' 등록 · ' : ''}${vTotal(v) ? won(vTotal(v)) + '원' : '견적 미정'}${v.phone ? ` · <a href="tel:${esc(v.phone)}">${esc(v.phone)}</a>` : ''}</small>${v.memo ? `<small>${esc(v.memo)}</small>` : ''}</span>
        <button class="btn small" data-a="vpick" data-id="${v.id}">${v.picked ? '해제' : '선정'}</button><button class="x" aria-label="고치기" data-a="edit" data-id="${v.id}">✎</button><button class="x" aria-label="삭제" data-a="del" data-l="vendors" data-id="${v.id}">✕</button></div>
        <button class="btn ghost wide vi-t" data-a="vopen" data-id="${v.id}">${ui.vopen === v.id ? '항목별 견적 닫기' : `항목별 견적 ${Object.values(v.items || {}).filter((x) => x > 0).length}/${lines.length} 입력`}</button>
        ${ui.vopen === v.id ? `<div class="form2 vi">${lines.map((l) => `<label>${esc(l.label)}<input type="number" inputmode="numeric" data-c="vitem" data-id="${v.id}" data-k="${l.id}" value="${(v.items || {})[l.id] || ''}" placeholder="만원"></label>`).join('')}</div><small class="muted">견적서에 없는 항목은 비워 두세요. 묶여 있는 항목은 한쪽에 합쳐 적으면 됩니다.</small>` : ''}</div>`).join('') : '<p class="empty">등록된 업체가 없습니다.</p>'}</div>
      ${quoteTable()}
      <div class="card"><h3>업체 추가</h3><form data-f="addVendor" class="form2"><label>업체명<input name="name" required></label><label>공정/구분<input name="trade" placeholder="${turn ? '턴키' : '예: 목공'}"></label>
        <label>연락처<input name="phone" type="tel"></label><label>총 견적(만원)<input name="quote" type="number" inputmode="numeric"></label><label class="full">메모<input name="memo" placeholder="자재 등급, 포함/불포함, 인상"></label><button class="btn primary full">추가</button></form></div>
      <div class="card"><button class="btn wide" data-a="go" data-v="checklist">견적·계약 체크리스트 보기</button></div>`;
  }

  // ── 일지·하자 ──
  function vLog() {
    const list = state.logs.filter((l) => ui.logType === 'all' || l.type === ui.logType).slice().reverse(), ft = ui.logForm;
    const wEnd = E.d2n(state.moveDate) + 365, late = (l) => l.type === 'issue' && !l.done && l.due && E.d2n(l.due) < TODAY();
    return `<div class="card"><form data-f="addLog" class="form2"><label>구분<select name="type" data-c="logForm"><option value="log" ${ft === 'log' ? 'selected' : ''}>현장 일지</option><option value="issue" ${ft === 'issue' ? 'selected' : ''}>하자·이슈</option><option value="change" ${ft === 'change' ? 'selected' : ''}>변경·추가 합의</option></select></label><label>날짜<input type="date" name="date" value="${todayStr()}"></label>
      <label class="full">내용<textarea name="text" rows="2" required placeholder="${{ log: '오늘 진행한 내용, 현장에서 본 것', issue: '어디가 어떻게 잘못됐는지', change: '무엇을 어떻게 바꾸기로 했는지' }[ft]}"></textarea></label>
      ${ft === 'issue' ? `<label>위치<select name="room"><option value="">선택</option>${D.rooms.map((r) => `<option>${r.name}</option>`).join('')}</select></label><label>관련 공정<select name="task"><option value="">선택</option>${S.tasks.filter((t) => t.phase === 'build').map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label><label class="full">언제까지 고치기로 했나요<input type="date" name="due"></label>` : ''}
      ${ft === 'change' ? '<label class="full">금액(만원, 줄면 음수)<input name="amount" type="number" inputmode="numeric" placeholder="예산의 현재 총액에 반영됩니다"></label>' : ''}
      <button class="btn primary full">기록</button></form></div>
      <div class="seg small">${[['all', '전체'], ['log', '일지'], ['issue', '하자·이슈'], ['change', '변경 합의']].map(([k, l]) => `<button class="${ui.logType === k ? 'on' : ''}" data-a="logType" data-k="${k}">${l}</button>`).join('')}</div>
      ${state.logs.some((l) => l.type === 'issue' && !l.done) ? `<button class="btn wide" data-a="shareText" data-k="issues">남은 하자 ${state.logs.filter((l) => l.type === 'issue' && !l.done).length}건을 업체에 보내기</button>` : ''}
      <div class="card list">${list.length ? list.map((l) => ui.edit === l.id ? `<form data-f="editLog" class="form2 edit-f"><input type="hidden" name="id" value="${l.id}"><label>날짜<input type="date" name="date" value="${esc(l.date)}"></label>${l.type === 'change' ? `<label>금액(만원)<input name="amount" type="number" inputmode="numeric" value="${l.amount || ''}"></label>` : '<span></span>'}
        <label class="full">내용<textarea name="text" rows="3" required>${esc(l.text)}</textarea></label>
        ${l.type === 'issue' ? `<label>위치<select name="room"><option value="">선택</option>${D.rooms.map((r) => `<option ${l.room === r.name ? 'selected' : ''}>${r.name}</option>`).join('')}</select></label><label>관련 공정<select name="task"><option value="">선택</option>${S.tasks.filter((t) => t.phase === 'build').map((t) => `<option value="${t.id}" ${l.task === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label><label class="full">언제까지 고치기로 했나요<input type="date" name="due" value="${esc(l.due || '')}"></label>` : ''}
        <div class="btns full"><button class="btn primary">저장</button><button type="button" class="btn" data-a="edit" data-id="">취소</button></div></form>` : `<div class="vd"><div class="row"><label class="chk">${l.type === 'issue' ? `<input type="checkbox" data-c="logDone" data-id="${l.id}" ${l.done ? 'checked' : ''}>` : ''}<span><b>${{ log: '일지', issue: l.done ? '해결됨' : '하자·이슈', change: '변경 합의' }[l.type]} · ${esc(l.date)}${l.amount ? ` · ${l.amount > 0 ? '+' : '−'}${won(Math.abs(l.amount))}원` : ''}${by(l)}</b><small class="pre">${esc(l.text)}</small>
        ${l.type === 'issue' && (l.room || l.task || l.due) ? `<small class="${late(l) ? 'bad' : ''}">${[l.room, l.task && S.byId[l.task] ? S.byId[l.task].name : '', l.due ? `${fd(E.d2n(l.due))}까지${late(l) ? ' (기한 지남)' : ''}` : ''].filter(Boolean).map(esc).join(' · ')}</small>` : ''}</span></label>${shared ? '' : `<button class="x" aria-label="고치기" data-a="edit" data-id="${l.id}">✎</button><button class="x" aria-label="삭제" data-a="del" data-l="logs" data-id="${l.id}">✕</button>`}</div>${photoStrip(l.photos, 'log', l.id)}</div>`).join('') : '<p class="empty">기록이 없습니다.</p>'}</div>
      <p class="hint">하자보수 보증은 보통 입주 후 1년입니다. 이 집은 <b>${fd(wEnd)}</b>까지로 보고, 입주 후 발견한 하자도 사진과 함께 여기에 남겨 업체에 전달하세요. 구두로 합의한 변경은 그날 바로 「변경 합의」로 남기고 문자로도 확인받으세요.</p>`;
  }

  // ── 평면도 ──
  function vPlan() {
    const k = 0.05, r = ui.room && D.rooms.find((x) => x.id === ui.room);
    const cen = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length * k, p.reduce((a, q) => a + q[1], 0) / p.length * k];
    const floorArea = D.rooms.filter((x) => !x.wet).reduce((a, x) => a + x.area, 0);
    return `<div class="card"><svg class="plan" viewBox="-8 -8 551 436">${D.rooms.map((x) => { const [cx, cy] = cen(x.pts); return `<g data-a="room" data-id="${x.id}" class="${ui.room === x.id ? 'sel' : ''} ${x.wet ? 'wet' : ''}"><polygon points="${x.pts.map((p) => p.map((v) => v * k).join(',')).join(' ')}"/><text x="${x.id === 'r_living' ? 200 : cx}" y="${cy}">${x.name}</text><text class="a" x="${x.id === 'r_living' ? 200 : cx}" y="${cy + 14}">${x.area}㎡</text></g>`; }).join('')}</svg>
      <small class="muted">네이버 부동산 도면 치수 기준 근사치(가로 10.7m × 세로 8.4m). ${D.unit.dong} ${D.unit.type}: 공급 ${D.unit.supply}㎡ · 전용 ${D.unit.exclusive}㎡ — 도면 실내 합계(약 78㎡)와 2% 이내로 맞습니다. 정확한 치수는 관리사무소 준공도면으로 확인하세요. 방을 누르면 관련 결정이 나옵니다.</small>
      <button class="btn wide" data-a="go" data-v="sim">3D로 보기 · 가구 배치 · 자재 입혀 보기</button></div>
      ${r ? `<div class="card"><h3>${r.name} · 약 ${r.area}㎡ (${(r.area / 3.3058).toFixed(1)}평)</h3><div class="list">${r.dec.map((id) => { const d = dec(id), o = optOf(d); return `<button class="row" data-a="openDec" data-id="${id}"><span class="row-main"><b>${esc(d.title)}</b><small>${esc(o.label)}</small></span>${confirmed(id) ? chip('결정됨', 'done') : chip('미정', 'todo')}</button>`; }).join('')}</div></div>` : ''}
      <div class="card"><h3>물량 가늠</h3><div class="tr"><span>바닥재 시공 면적(방·거실·복도)</span><em>약 ${floorArea.toFixed(0)}㎡ (${(floorArea / 3.3058).toFixed(0)}평)</em></div>
      <div class="tr"><span>도배 면적(벽+천장, 대략)</span><em>약 ${Math.round(floorArea * 3.3)}㎡</em></div><div class="tr"><span>욕실 타일(벽+바닥, 대략)</span><em>약 25㎡</em></div>
      <small class="muted">자재는 로스(자투리) 5~10%를 더해 발주합니다. 견적서의 물량이 이 숫자와 크게 다르면 이유를 물어보세요.</small></div>`;
  }

  // ── 용어 ──
  const vGlossary = () => `<input class="search" id="gq" placeholder="용어 검색 (예: 덧방, 몰딩)" data-c="gq"><div class="card" id="glist">${D.glossary.map(([k, v]) => `<div class="tr gl"><span><b>${k}</b><small>${v}</small></span></div>`).join('')}</div>`;

  // ── 우리집 진단 ──
  const SURVEY = [['sash', '창(샷시) 상태', [['old', '알루미늄이거나 낡음'], ['ok', 'PVC 이중창, 양호'], ['u', '모름']]], ['mold', '벽 모서리·창 주변 곰팡이나 결로 자국', [['y', '있음'], ['n', '없음'], ['u', '모름']]],
    ['dist', '싱크대 아래 난방 분배기의 녹·누수 흔적', [['y', '있음'], ['n', '없음'], ['u', '모름']]], ['rust', '수돗물을 틀면 녹물', [['y', '나옴'], ['n', '안 나옴'], ['u', '모름']]],
    ['overlay', '욕실 타일을 이미 한 번 덧방함', [['y', '했음'], ['n', '안 했음'], ['u', '모름']]], ['door', '방문·문틀 상태', [['bad', '뒤틀리거나 처짐'], ['ok', '멀쩡함'], ['u', '모름']]]];
  function vSurvey() {
    const v = state.survey || {}, recs = surveyRecs();
    return `<p class="hint">실측이나 사전 방문 때 확인한 내용을 고르면, 「결정」의 추천이 이 집 상태에 맞게 바뀝니다. 모르는 항목은 관리사무소나 세입자에게 물어보세요.</p>
      <div class="card"><label>준공연도<input type="number" inputmode="numeric" data-c="survey" data-k="year" value="${v.year || ''}" placeholder="예: 1994 (등기부·관리사무소에서 확인)"></label>
      ${SURVEY.map(([k, q, opts]) => `<h3>${q}</h3><div class="seg small">${opts.map(([o, l]) => `<button class="${v[k] === o ? 'on' : ''}" data-a="survey" data-k="${k}" data-o="${o}">${l}</button>`).join('')}</div>`).join('')}
      <h3>관리규약상 소음 공사(철거·샷시·목공·타일)의 토요일 작업</h3><div class="seg small"><button class="${state.noiseSat !== false ? 'on' : ''}" data-a="noise" data-k="y">가능</button><button class="${state.noiseSat === false ? 'on' : ''}" data-a="noise" data-k="n">불가</button></div>
      <small class="muted">불가로 바꾸면 소음 공정이 토요일을 건너뛰도록 일정이 다시 계산됩니다.</small></div>
      <h2>이 집에 맞는 추천</h2>
      ${Object.keys(recs).length ? `<div class="card list">${Object.entries(recs).map(([id, [o, why]]) => { const d = dec(id), cur = S.s[id], lab = d.opts.find((x) => x.id === o).label;
        return `<div class="row"><span class="row-main"><b>${esc(d.title)}: ${esc(lab)}</b><small>${esc(why)}</small></span>${cur === o && confirmed(id) ? chip('적용됨', 'done') : `<button class="btn small" data-a="pick" data-id="${id}" data-o="${o}">적용</button>`}</div>`; }).join('')}</div>` : '<p class="hint">위 질문에 답하면 추천이 여기에 나옵니다.</p>'}`;
  }

  // ── 역할 분배 ──
  function vAssign() {
    const ms = state.members || [], flt = ui.aFilter || 'person';
    const un = S.tasks.filter((t) => (flt === 'all' || personal(t)) && unassigned(t)).sort((a, b) => a.es - b.es);
    const mine = (m) => S.tasks.filter((t) => (state.tasks[t.id] || {}).owner === m.id).sort((a, b) => a.es - b.es);
    const row = (t) => `<div class="row" role="button" tabindex="0" data-a="task" data-id="${t.id}"><span class="row-main"><b>${esc(t.name)}</b><small>${fd(t.es)} · ${D.groups[t.grp].label}${personal(t) ? '' : ' · 업체 작업'}${t.critical ? ' · <span class="bad">늦으면 안 됨</span>' : ''}</small></span><span class="row-end as">${ownerSel(t)}</span></div>`;
    return `<p class="hint">할 일마다 맡을 사람을 정하면 홈·공정표·인쇄물에 이름으로 표시되고, 각자 홈에서 <b>내가 맡은 일</b>을 볼 수 있습니다. 업체 공정은 업체가 작업하고, 여기서 정한 사람은 일정 확인·연락·검수를 맡습니다.</p>
      <div class="card"><h3>함께하는 사람</h3><div class="chips">${ms.length ? ms.map((m) => `<button class="chip link" data-a="memDel" data-id="${m.id}" aria-label="${esc(m.name)} 빼기">${esc(m.name)} · ${mine(m).filter((x) => x.status !== 'done').length}건 ✕</button>`).join('') : '<small class="muted">아직 없습니다. 아래에서 추가하세요.</small>'}</div>
        <form data-f="addMember" class="form2"><label>이름<input name="name" required maxlength="12" placeholder="예: 아내, 남편, 어머니"></label><button class="btn primary">추가</button></form>
        <small class="muted">앱에 들어온 사람은 이름이 자동으로 추가됩니다.</small></div>
      <div class="seg small"><button class="${flt === 'person' ? 'on' : ''}" data-a="aFilter" data-k="person">직접 할 일</button><button class="${flt === 'all' ? 'on' : ''}" data-a="aFilter" data-k="all">업체 공정 포함 전체</button></div>
      <h2>지정 필요<small>${un.length}</small></h2>
      ${un.length && ms.length ? `<div class="card"><form data-f="bulkAssign" class="form2"><label>남은 ${un.length}건을 한 사람에게<select name="m">${ms.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label><button class="btn">한 번에 지정</button></form></div>` : ''}
      <div class="card list">${un.length ? un.map(row).join('') : '<p class="empty">모든 할 일에 담당자가 있습니다.</p>'}</div>
      ${ms.map((m) => { const l = mine(m), open = l.filter((x) => x.status !== 'done');
        return `<h2>${esc(m.name)}<small>${open.length}건${l.length > open.length ? ` · 완료 ${l.length - open.length}건` : ''}</small></h2><div class="card list">${open.length ? open.map((t) => taskRow(t)).join('') : '<p class="empty">맡은 일이 없습니다.</p>'}</div>`; }).join('')}`;
  }

  // ── 업체 공정표에 맞추기 ──
  function vAlign() {
    const rows = S.tasks.filter((t) => t.phase === 'build'), sk = S.skipped.filter((x) => x.phase === 'build');
    const edited = Object.values(state.tasks).some((u) => u.fix || u.dur || u.skip || u.depAdd || u.depDel);
    return `<section class="sticky-sum"><div><small>완공 예정</small><b>${fd(S.end)}</b></div><div class="${marginCls(S.margin)}"><small>기한 ${fd(S.deadline)}</small><b>${marginTxt(S.margin)}</b></div></section>
      <div class="card"><h3>전체 일정</h3><div class="form2"><label>착공일<input type="date" data-c="sfield" data-k="buildStart" value="${state.buildStart}"></label><label>완공 기한<input type="date" data-c="sfield" data-k="deadline" value="${state.deadline}"></label><label>이사일<input type="date" data-c="sfield" data-k="moveDate" value="${state.moveDate}"></label></div></div>
      <h2>공정별 일정</h2><p class="hint">업체가 준 공정표를 보고 <b>시작일과 기간</b>을 그대로 옮겨 적으세요. 적지 않은 공정은 앞 공정에 맞춰 자동으로 계산됩니다. 순서를 바꾸려면 공정 상세의 「날짜·기간 직접 조정」에서 선후행을 고치세요.</p>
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
    return `<div class="btns noprint"><button class="btn primary" data-a="print">인쇄 / PDF로 저장</button><button class="btn" data-a="share">보기 전용 링크 만들기</button></div>
      ${ui.shareUrl ? `<div class="card noprint"><h3>보기 전용 링크</h3><textarea id="shareUrl" readonly rows="3">${esc(ui.shareUrl)}</textarea><div class="btns"><button class="btn primary" data-a="copyShare">주소 복사</button></div><small class="muted">받은 사람은 지금 시점의 내용을 볼 수만 있습니다. 내용이 바뀌면 링크를 다시 만들어 보내세요. 사진은 포함되지 않습니다. 링크를 가진 사람은 누구나 볼 수 있으니 필요한 사람에게만 보내세요.</small></div>` : '<p class="hint noprint">링크를 받은 사람은 설치 없이 같은 화면을 볼 수 있습니다. 새 휴대폰으로 옮길 때도 쓸 수 있습니다.</p>'}
      <div class="card paper"><h3>공사 일정표</h3><small>착공 ${fd(E.d2n(state.buildStart))} · 완공 예정 ${fd(S.end)} · 기한 ${fd(S.deadline)} · 이사 ${fd(E.d2n(state.moveDate))}</small>
      <table class="pt wbs-pt"><thead><tr><th>WBS</th><th>작업</th><th>시작</th><th>종료</th><th>일수</th><th>진척</th><th>담당</th></tr></thead><tbody>${(() => { const out = [], walk = (n) => { const t = n.kind === 'task' && S.byId[n.id];
        out.push(`<tr class="${n.kind} ${t && t.critical && t.status !== 'done' ? 'cr' : ''}"><td>${n.no}</td><td>${esc(n.name)}</td><td>${fd(n.es)}</td><td>${fd(n.ef)}</td><td>${n.dur}일</td><td>${n.status === 'done' ? '완료' : Math.round(n.prog * 100) + '%'}</td><td>${t ? esc(whoTxt(t)) : ''}</td></tr>`); (n.kids || []).forEach(walk); };
        E.wbs(S, D.groups, {}, TODAY()).phases.forEach(walk); return out.join(''); })()}</tbody></table>
      <small>굵은 줄은 늦어지면 완공이 밀리는 공정, 회색 줄은 단계·공정 묶음(하위 공정의 합)입니다.</small>
      <h3>결정 사항</h3><table class="pt"><tbody>${D.decisions.map((d) => `<tr><td>${esc(d.title)}</td><td>${esc(optOf(d).label)}</td><td>${confirmed(d.id) ? '결정' : '미정'}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function ics() {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//interior-pm//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:우리집 인테리어'];
    const enc = new TextEncoder(), ymd = (n) => E.n2d(n).replace(/-/g, ''), ex = (t) => String(t).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const fold = (line) => { let out = '', cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out += cur + '\r\n '; cur = ''; n = 1; } cur += ch; n += b; } return out + cur; };
    const ev = (uid, s, e, title, desc) => L.push('BEGIN:VEVENT', `UID:${uid}@interior-pm`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(s)}`, `DTEND;VALUE=DATE:${ymd(e + 1)}`, `SUMMARY:${ex(title)}`, `DESCRIPTION:${ex(desc || '')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ex(title)}`, 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT');
    S.tasks.filter((t) => t.status !== 'done').forEach((t) => ev(t.id, t.es, t.ef, `[인테리어] ${t.name}`, `${whoTxt(t) ? '담당: ' + whoTxt(t) + '\n\n' : ''}${t.desc}\n\n확인할 것:\n- ${(t.check || []).join('\n- ')}`));
    const pend = D.decisions.filter((d) => !confirmed(d.id));
    if (pend.length) { const due = Math.min(...pend.map((d) => dueOf(d).last)); ev('decide', due, due, `[인테리어] 공사 범위 결정 마감 (${pend.length}건)`, pend.map((d) => d.title).join(', ')); }
    mats().filter((m) => m.st === 'none' || m.st === 'picked').forEach((m) => ev(m.id, m.due, m.due, `[자재] ${m.name} 선택·발주 마감`, m.spec));
    state.payments.filter((p) => !p.paid).forEach((p) => ev(p.id, E.d2n(p.date), E.d2n(p.date), `[지급] ${p.label} ${won(p.amount)}원`, ''));
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n');
  }

  // ── 시안: 업체 협의용 A4 문서(PDF) ──
  const SIA = () => (state.siaan = state.siaan || {}), siaRoom = (id) => { const s = SIA(); s.rooms = s.rooms || {}; return (s.rooms[id] = s.rooms[id] || {}); };
  function vSiaan() {
    const sa = state.siaan || {}, rs = sa.rooms || {}, shots = sa.shots || {}, on = D.rooms.filter((r) => !(rs[r.id] || {}).off), nShot = Object.values(shots).flat().length, ro = shared ? 'disabled' : '';
    const thumb = (id, del) => `<span class="sia-th"><img data-ph="${id}" alt="">${del && !shared ? `<button class="x" aria-label="사진 빼기" data-a="siaPhDel" data-id="${del[0]}" data-p="${id}">✕</button>` : ''}</span>`;
    const scope = (r) => (r.dec || []).map((id) => { const d = dec(id); return d ? `${d.title.split(' (')[0]} ${optOf(d).label.split(' (')[0]}` : ''; }).filter(Boolean).join(' · ');
    return `<p class="hint">인테리어 업체와 협의할 때 보여 줄 <b>시안 문서(A4 PDF)</b>를 만듭니다. 공사 범위·일정·전체 배치도에 이어 <b>공간마다 한 장씩</b> 3D 장면, 평면·가구, 공사 내용, 마감재, 참고 사진 3장, 요청 사항이 들어가고, 마지막에 자재 목록과 <b>업체에 확인할 것</b>(답변 적는 줄 포함)이 붙습니다.</p>
      <div class="card sia-top"><div class="sia-k"><div><small>포함 공간</small><b>${on.length}<em>/${D.rooms.length}</em></b></div><div><small>3D 장면</small><b>${nShot}<em>장</em></b></div><div><small>참고 사진</small><b>${on.reduce((a, r) => a + ((rs[r.id] || {}).photos || []).length, 0)}<em>장</em></b></div></div>
        <div class="form2"><label>시안 차수<input type="number" inputmode="numeric" min="1" max="99" data-c="sia" data-k="ver" value="${sa.ver || 1}" ${ro}></label><label>문의(이름·연락처)<input data-c="sia" data-k="contact" value="${esc(sa.contact || '')}" placeholder="${esc(ME() || '이름')} · 010-0000-0000" maxlength="40" ${ro}></label></div>
        <label class="chk"><input type="checkbox" data-c="siaB" ${sa.budget ? 'checked' : ''} ${ro}><span>예산을 시안에 넣기 <small class="muted">— 기본은 빼 둡니다. 상한을 먼저 알리면 견적이 그 금액에 맞춰 나오기 쉽습니다.</small></span></label>
        <div class="btns"><button class="btn primary" data-a="siaPdf" ${ui.siaBusy ? 'disabled' : ''}>PDF 만들어 보내기</button><button class="btn" data-a="siaPrev" ${ui.siaBusy ? 'disabled' : ''}>미리 보기</button></div>
        <p class="sia-st" id="siaSt">${esc(ui.siaBusy || (ui.siaDone ? `완성: ${ui.siaDone}` : ''))}</p>
        <small class="muted">휴대폰에서는 PDF가 만들어지면 바로 카톡·문자로 보낼 수 있는 공유 창이 뜹니다. 카톡 안에서 이 앱을 열었다면 공유·저장이 막힐 수 있으니 오른쪽 위 메뉴에서 「다른 브라우저로 열기」를 눌러 주세요.</small></div>
      ${ui.siaPages && ui.siaPages.length ? `<h2>미리 보기 <small>${ui.siaPages.length}쪽</small></h2><div class="sia-pv">${ui.siaPages.map((u, i) => `<a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${i + 1}쪽" loading="lazy"><small>${i + 1}</small></a>`).join('')}</div><button class="btn ghost wide" data-a="siaPvClose">미리 보기 닫기</button>` : ''}
      <div class="card"><h3>원하는 분위기</h3><textarea data-c="sia" data-k="mood" rows="3" maxlength="400" placeholder="예: 화이트와 밝은 우드 톤, 몰딩·문선은 얇고 단순하게, 거실 천장 간접조명, 수납은 붙박이로 숨기기" ${ro}>${esc(sa.mood || '')}</textarea><small class="muted">표지에 들어갑니다. 업체가 전체 방향을 잡는 데 가장 중요합니다.</small></div>
      <div class="card"><h3>3D 장면</h3><p class="muted">공간마다 2장을 「3D 배치」의 가구·바닥·벽 자재 그대로 찍습니다. 가구나 자재를 바꿨으면 다시 찍으세요.${sa.shotAt ? ` 마지막으로 찍은 때: ${new Date(sa.shotAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''}</p>
        <div class="btns"><button class="btn" data-a="siaShots" ${ui.siaBusy || shared ? 'disabled' : ''}>${nShot ? '포함 공간 3D 장면 다시 찍기' : '포함 공간 3D 장면 찍기'}</button><button class="btn ghost" data-a="go" data-v="sim">3D 배치 열기</button></div></div>
      <h2>공간별 내용 <small>${on.length}곳 포함</small></h2>
      <div class="btns"><button class="btn small" data-a="siaAll" data-k="on" ${ro}>모두 포함</button><button class="btn small" data-a="siaAll" data-k="off" ${ro}>모두 빼기</button></div>
      ${D.rooms.map((r) => { const x = rs[r.id] || {}, inc = !x.off, ph = x.photos || [], sh = shots[r.id] || [];
        return `<div class="card sia-room ${inc ? '' : 'off'}"><label class="chk"><input type="checkbox" data-c="siaOn" data-id="${r.id}" ${inc ? 'checked' : ''} ${ro}><span><b>${esc(r.name)}</b> <small class="muted">${r.area}㎡ · ${esc(scope(r) || '공사 항목 없음')}</small></span></label>
          ${inc ? `${sh.length ? `<div class="sia-ths">${sh.map((id) => thumb(id)).join('')}<small class="muted">3D 장면</small></div>` : ''}
          <h4>참고 사진 <small>${ph.length}/3</small></h4><div class="sia-ths">${ph.map((id) => thumb(id, [r.id])).join('')}${ph.length < 3 && !shared ? `<label class="sia-add">+ 사진<input type="file" accept="image/*" multiple hidden data-c="siaPhoto" data-id="${r.id}"></label>` : ''}</div>
          <label>요청 사항 <small class="muted">한 줄에 하나씩</small><textarea data-c="siaRoom" data-id="${r.id}" data-k="memo" rows="3" maxlength="600" placeholder="${esc({ r_living: '예: TV 벽 콘센트 2구 + 매립 배관, 식탁 위 펜던트 조명 자리', r_bath: '예: 젠다이 선반, 수건장 위치, 바닥 미끄럼 방지 타일', r_bed1: '예: 침대 양옆 콘센트, 붙박이장 안 조명', r_ent: '예: 신발장 아래 간접조명, 중문 원슬라이딩' }[r.id] || '예: 콘센트·조명 위치, 수납, 원하는 마감')}" ${ro}>${esc(x.memo || '')}</textarea></label>` : ''}</div>`; }).join('')}
      <div class="card"><h3>업체에 확인할 것</h3><textarea data-c="sia" data-k="ask" rows="4" maxlength="1200" placeholder="한 줄에 하나씩. 예: 거실 확장 없이 단열만 보강하면 얼마나 드나요?" ${ro}>${esc(sa.ask || '')}</textarea>
        <small class="muted">적은 질문 뒤에 일정 가능 여부, 「검토 중」인 결정, 아직 안 고른 자재, 견적·계약 때 꼭 확인할 것(포함 범위·품번·공정표·하자 보수·추가 공사·지급 단계)이 자동으로 붙고, 질문마다 답을 적을 줄이 생깁니다.</small></div>`;
  }
  const siaEnv = () => ({ state, D, E, S, B, C: window.SIMCORE, PH, fd, won, range, optOf, confirmed, mats, ME: ME(), today: TODAY() });
  const siaSt = (t) => { ui.siaBusy = t; const el = $('#siaSt'); if (el) el.textContent = t; };
  async function siaBuild() {
    if (ui.siaBusy) return null; siaSt('시안 준비 중'); render(true);
    try { const m = await import('./siaan.js'), res = await m.build(siaEnv(), siaSt); (ui.siaPages || []).forEach((u) => URL.revokeObjectURL(u)); ui.siaPages = res.pages.map((p) => URL.createObjectURL(p.blob)); return { m, res }; }
    catch (e) { console.error(e); toast('시안을 만들지 못했습니다. 다시 시도해 주세요.'); return null; } finally { ui.siaBusy = ''; }
  }
  async function siaShots() {
    const on = D.rooms.filter((r) => !((SIA().rooms || {})[r.id] || {}).off).map((r) => r.id); if (!on.length) return toast('포함한 공간이 없습니다');
    siaSt('3D 화면 준비 중'); render(true);
    try { const m = SIM || (SIM = await import('./sim3d.js')), total = on.length * 2;
      const res = await m.capture($('#sim'), simCtx, on, 2, (k) => siaSt(`3D 장면 찍는 중 ${k}/${total}`));
      const old = Object.assign({}, SIA().shots || {}), next = Object.assign({}, old);
      for (const [rid, blobs] of Object.entries(res)) { const ids = []; for (const b of blobs) { if (!b) continue; const id = uid(); await PH.put(id, b); PH.up(id, b); ids.push(id); } (old[rid] || []).forEach(phDel); next[rid] = ids; }
      mutate(() => { SIA().shots = next; SIA().shotAt = Date.now(); act(`시안 3D 장면 ${Object.values(res).flat().length}장 찍음`); }); toast('3D 장면을 찍었습니다');
    } catch (e) { console.error(e); toast('이 기기에서는 3D 장면을 찍을 수 없습니다'); } finally { siaSt(''); render(true); }
  }
  const phDel = (id) => { PH.del(id).catch(() => {}); if (NET.on) fetch('api/photo/' + id, { method: 'DELETE', headers: NET.h() }).catch(() => {}); };

  // ── 디자인 제안 3안 ──
  const KS = () => (window.CONCEPTS || { list: [] }).list;
  const kCalc = (K) => { const st2 = Object.assign({}, state, { decisions: Object.fromEntries(Object.entries(K.decisions).map(([k, v]) => [k, { choice: v }])), tasks: {} }); return { S2: E.schedule(st2, D, null, TODAY()), B2: E.budget(Object.assign({}, st2, { firm: {}, extras: [] }), D) }; };
  // 렌더 사진: 집에서 직접 렌더한 것(같은 안·시점의 최신)을 먼저, 없으면 제안서에 들어 있는 기본 렌더
  const kShot = (K, key) => { const r = ((state.sim || {}).renders || []).filter((x) => x.concept === K.id && x.view === key).sort((a, b) => b.at - a.at)[0]; return r ? { ph: r.photo } : { src: `assets/concepts/${K.id}-${key}.jpg` }; };
  const kImg = (K, key, cls) => { const s = kShot(K, key); return s.ph ? `<img class="${cls || ''}" data-ph="${s.ph}" alt="" loading="lazy">` : `<img class="${cls || ''}" src="${s.src}" alt="" loading="lazy" data-fb="1">`; };
  function vConcepts() {
    const cur = (state.sim || {}).concept, open = ui.kOpen || 'A';
    return `<p class="hint">이 집 평면(107동 104타입)에 맞춰 만든 <b>세 가지 인테리어 안</b>입니다. 안마다 가구 배치, 바닥·벽지·문·주방·욕실·조명까지 <b>결정이 필요한 항목 전부</b>와 샘플창고의 <b>실제 제품 품번</b>, 그 자재 사진으로 만든 <b>실사 렌더</b>를 담았습니다. 마음에 드는 안을 「적용」하면 결정 탭·3D 배치·시안에 그대로 들어가고(적용 전 배치는 배치안으로 보관), 업체에는 「3안 비교 제안서」를 보내 견적을 받으세요.</p>
      <div class="btns"><button class="btn primary" data-a="kPdf" ${ui.kBusy ? 'disabled' : ''}>3안 비교 제안서 PDF</button></div><p class="sia-st" id="kSt">${esc(ui.kBusy || '')}</p>
      <div class="seg kseg">${KS().map((K) => `<button class="${open === K.id ? 'on' : ''}" data-a="kOpen" data-k="${K.id}"><b>${K.id}안${cur === K.id ? ' ✓' : ''}</b><small>${esc(K.name)}</small></button>`).join('')}</div>
      ${KS().filter((K) => K.id === open).map((K) => { const { S2, B2 } = kCalc(K);
        return `<section class="kc"><div class="kc-hero">${kImg(K, K.views[0].key)}<div class="kc-cap"><small>${esc(K.views[0].label)}</small></div></div>
          <h2 class="kc-t">${esc(K.title)}</h2><p class="kc-tag">${esc(K.tagline)}</p>
          <div class="kc-pal">${K.palette.map(([n, c]) => `<span><i style="background:${c}"></i>${esc(n)}</span>`).join('')}</div>
          <div class="kc-k"><div><small>예상 비용(예비비 포함)</small><b>${range(B2.totalLo, B2.totalHi)}원</b></div><div class="${marginCls(S2.margin)}"><small>완공 예정</small><b>${fd(S2.end)} · ${marginTxt(S2.margin)}</b></div></div>
          <p>${esc(K.story)}</p>
          <div class="kc-grid">${K.views.slice(1).map((v) => `<figure><div class="kc-im">${kImg(K, v.key)}</div><figcaption>${esc(v.label)}${shared ? '' : ` <button class="lnk" data-a="kRender" data-k="${K.id}" data-v="${v.key}" ${ui.kBusy ? 'disabled' : ''}>실사 렌더</button>`}</figcaption></figure>`).join('')}</div>
          <h3>트렌드 근거</h3><ul>${K.trends.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <h3>공간 쓰는 법</h3><ul>${K.layout.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <h3>실제 제품(샘플창고 품번)</h3><div class="chips">${Object.values(K.products).map((p) => `<span class="chip">${esc(p.label)}</span>`).join('')}</div>
          <h3>결정·사양 전체</h3><div class="card table">${K.specs.map(([a, b, c]) => `<div class="tr"><span><b>${esc(a)}${b ? ` · ${esc(b)}` : ''}</b><small>${esc(c)}</small></span></div>`).join('')}</div>
          ${shared ? '' : `<div class="btns"><button class="btn primary" data-a="kApply" data-k="${K.id}" ${ui.kBusy ? 'disabled' : ''}>${cur === K.id ? '이 안 다시 적용' : '이 안으로 적용'}</button><button class="btn" data-a="kRender" data-k="${K.id}" data-v="${K.views[0].key}" ${ui.kBusy ? 'disabled' : ''}>대표 장면 실사 렌더</button></div>
          <small class="muted">「적용」은 결정 항목(검토 중으로), 바닥·벽·포인트 벽·타일·문 필름, 가구 배치를 이 안으로 바꿉니다. 「실사 렌더」는 적용한 안의 장면을 서버에서 빛 계산(Blender Cycles)해 사진처럼 만듭니다 — 한 장에 수 분~십여 분 걸리고, 끝나면 이 화면과 시안에 자동으로 들어갑니다.</small>`}</section>`; }).join('')}`;
  }
  const kSt = (t) => { ui.kBusy = t; const el = $('#kSt'); if (el) el.textContent = t; };
  async function kApply(id) { const K = KS().find((x) => x.id === id); if (!K || ui.kBusy) return;
    if (!confirm(`${K.title}을 적용할까요?\n결정 항목·바닥·벽·가구 배치가 이 안으로 바뀝니다. 지금 가구 배치는 「적용 전」 배치안으로 보관됩니다.`)) return;
    kSt('적용 준비 중'); render(true);
    try { const m = SIM || (SIM = await import('./sim3d.js')); const r = await m.applyConcept($('#sim'), simCtx, K, kSt); act(`디자인 제안 적용: ${K.title}`); save(); toast(`${K.title}을 적용했습니다(자재 ${r.mats}개, 가구 ${r.items}개)`); }
    catch (e) { console.error(e); toast(e.message || '적용하지 못했습니다'); } finally { kSt(''); render(true); } }
  async function kRender(id, key) { const K = KS().find((x) => x.id === id), v = K && K.views.find((x) => x.key === key); if (!v || ui.kBusy) return;
    if ((state.sim || {}).concept !== id) return toast(`먼저 ${K.id}안을 적용해야 그 안의 장면을 렌더할 수 있습니다`);
    kSt('실사 렌더 준비 중'); render(true);
    try { const m = SIM || (SIM = await import('./sim3d.js')); const r = await m.requestRender($('#sim'), simCtx, v, { time: K.sunTime }, kSt);
      mutate(() => { const sm = (state.sim = state.sim || {}); (sm.renders = sm.renders || []).push({ id: uid(), photo: r.photo, concept: id, view: key, room: v.room, label: v.label, at: Date.now(), by: ME(), secs: r.secs }); act(`실사 렌더: ${K.id}안 ${v.label}`); });
      toast(`렌더가 끝났습니다(${Math.round((r.secs || 0) / 60)}분)`); }
    catch (e) { console.error(e); toast(e.message || '렌더하지 못했습니다'); } finally { kSt(''); render(true); } }

  async function kPdf() { if (ui.kBusy) return; kSt('제안서 준비 중'); render(true);
    try { const m = await import('./siaan.js'), res = await m.buildProposal(Object.assign(siaEnv(), { K: KS(), kShot, kCalc }), kSt), blob = await m.toPdf(res, ME());
      const name = `디자인제안서-3안-${todayStr().replace(/-/g, '')}.pdf`, file = new File([blob], name, { type: 'application/pdf' }); act('3안 비교 제안서 PDF 만듦'); save();
      kSt(''); render(true);
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: res.title }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      download(name, blob); toast('제안서 PDF를 내려받았습니다'); }
    catch (e) { console.error(e); toast('제안서를 만들지 못했습니다'); } finally { kSt(''); render(true); } }

  // ── 설정 ──
  function vSettings() {
    const opts = S.tasks.filter((t) => t.phase === 'build' && !t.custom).map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
    return `<div class="card"><h3>사용자</h3><div class="form2"><label>내 이름<input data-c="myname" value="${esc(ME())}" maxlength="12"></label>${NET.on ? '' : `<label>비밀번호 변경(6자리)<input data-c="newpass" inputmode="numeric" maxlength="6" placeholder="현재 ${esc(state.pass || '000000')}"></label>`}</div>
      <p class="muted">${NET.on ? `함께 쓰는 중입니다(${NET.online ? '연결됨' : '연결 끊김, 다시 연결되면 자동으로 맞춥니다'}). 같은 주소와 비밀번호로 들어온 사람은 모두 같은 기록을 봅니다. 비밀번호는 서버 설정에서 바꿉니다.` : '이 주소에서는 기록이 이 기기에만 저장됩니다. 비밀번호는 화면 잠금용입니다. 가족과 같은 기록을 보려면 동기화 서버가 있는 주소(내 서버)로 접속하세요.'}</p>
      <div class="btns"><button class="btn" data-a="lock">잠그기</button></div></div>
      <div class="card"><h3>기본 일정</h3><div class="form2"><label>착공일<input type="date" data-c="sfield" data-k="buildStart" value="${state.buildStart}"></label><label>완공 기한<input type="date" data-c="sfield" data-k="deadline" value="${state.deadline}"></label>
      <label>이사일<input type="date" data-c="sfield" data-k="moveDate" value="${state.moveDate}"></label><span></span>
      <label class="chk"><input type="checkbox" data-c="sbool" data-k="satWork" ${state.satWork ? 'checked' : ''}><span>토요일 작업 가능</span></label><label class="chk"><input type="checkbox" data-c="sbool" data-k="sunWork" ${state.sunWork ? 'checked' : ''}><span>일요일 작업 가능</span></label><label class="chk full"><input type="checkbox" data-c="sbool" data-k="noiseSat" ${state.noiseSat !== false ? 'checked' : ''}><span>소음 공정(철거·샷시·목공·타일)도 토요일 가능</span></label></div>
      <small class="muted">주말·공휴일 공사 가능 여부는 관리사무소 규정을 확인해 맞추세요. 일정이 즉시 다시 계산됩니다.</small></div>
      <div class="card"><h3>포인트 색</h3><div class="sw">${[['blue', '블루', '#1B64DA'], ['mono', '모노', '#191F28'], ['green', '그린', '#0A7A5A']].map(([k, l, col]) => `<button class="${(state.accent || 'blue') === k ? 'on' : ''}" data-a="accent" data-k="${k}"><i style="background:${col}"></i>${l}</button>`).join('')}</div></div>
      <div class="card"><h3>공정 직접 추가</h3><form data-f="addCustom" class="form2"><label>이름<input name="name" required placeholder="예: 커튼·블라인드 설치"></label><label>기간(일)<input name="dur" type="number" min="1" value="1"></label>
      <label class="full">이 공정이 끝난 뒤에 시작<select name="dep">${opts}</select></label><button class="btn primary full">추가</button></form></div>
      <div class="card"><h3>데이터</h3><p class="muted">${NET.on ? '기록은 서버에 저장되어 함께 쓰는 사람과 공유되고, 서버가 날짜별로 자동 보관합니다. 내 기기에도 파일로 받아 두려면 내보내기를 쓰세요.' : '모든 내용은 이 기기의 브라우저에만 저장됩니다.'} 백업 파일에는 사진도 들어갑니다. 가족·업체에게 보여 주려면 공정 › 도구 › 인쇄·공유의 보기 전용 링크를 쓰세요.</p>
      <div class="btns"><button class="btn primary" data-a="export">내보내기(백업)</button><label class="btn">가져오기<input type="file" accept=".json,application/json" data-c="import" hidden></label><button class="btn danger" data-a="reset">전체 초기화</button></div></div>`;
  }

  const MORE = [['concepts', '디자인 제안 3안', '배치·마감·실사 렌더 비교'], ['siaan', '시안 (업체 협의용)', '공간별 3D·자재·요청 사항 PDF'], ['sim', '3D 배치', '가구 배치, 자재 입혀 보기'], ['assign', '역할 분배', '할 일 담당자 나누기'], ['survey', '우리집 진단', '집 상태에 맞는 추천'], ['materials', '자재·발주', '선택·발주 기한 관리'], ['checklist', '체크리스트', '계약·착공·입주 점검'], ['vendors', '업체·견적', '견적 비교, 연락처'], ['log', '일지·하자', '현장 기록, 변경 합의'], ['plan', '평면도', '방별 결정·물량'], ['glossary', '용어 사전', '현장 용어 풀이'], ['settings', '설정·백업', '일정, 내보내기']];
  const vMore = () => `<p class="hint">입력한 내용은 이 기기에 자동으로 저장됩니다.</p><div class="grid">${MORE.map(([v, l, s]) => `<button class="card tile" data-a="go" data-v="${v}"><b>${l}</b><small>${s}</small><span class="go">›</span></button>`).join('')}</div>`;
  const VIEWS = { home: ['홈', vHome], decide: ['결정', vDecide], schedule: ['공정', vSchedule], budget: ['예산', vBudget], more: ['더보기', vMore], materials: ['자재·발주', vMaterials], checklist: ['체크리스트', vChecklist], align: ['일정 수정', vAlign], assign: ['역할 분배', vAssign], sim: ['3D 배치', () => ''], siaan: ['시안 (업체 협의용)', vSiaan], concepts: ['디자인 제안 3안', vConcepts], survey: ['우리집 진단', vSurvey], print: ['인쇄·공유', vPrint], vendors: ['업체·견적', vVendors], log: ['일지·하자', vLog], plan: ['평면도', vPlan], glossary: ['용어 사전', vGlossary], settings: ['설정·백업', vSettings] };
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
    $('#topSub').textContent = `금호현대 31평${ME() ? ' · ' + ME() : ''}${shared ? ' · 보기 전용' : NET.on ? (NET.online ? ' · 함께 쓰는 중' : ' · 연결 끊김') : ''}`;
    $('#topTitle').textContent = ui.view === 'home' ? '우리집 인테리어' : VIEWS[tool ? 'schedule' : sub ? 'more' : ui.view][0];
    $('#topInfo').innerHTML = `<span class="pill ${marginCls(S.margin)}">완공 ${fd(S.end)} · ${marginTxt(S.margin)}</span>`;
    $('#sheet').innerHTML = ui.sheet ? `<div class="sheet-bg" data-a="close"></div><div class="sheet-in"><i class="grab"></i>${sheetTask(ui.sheet)}</div>` : '';
    $('#viewer').innerHTML = ui.copyText ? `<div class="pv"><div class="card copybox"><h3>아래 글을 길게 눌러 복사하세요</h3><textarea readonly rows="10">${esc(ui.copyText)}</textarea><button class="btn primary wide" data-a="copyClose">닫기</button></div></div>` : ui.photo ? `<div class="pv"><img data-ph="${ui.photo.p}" alt="사진"><div class="pv-b">${shared ? '' : '<button class="btn danger" data-a="pvDel">삭제</button>'}<button class="btn" data-a="pvClose">닫기</button></div></div>` : '';
    document.querySelectorAll('img[data-ph]').forEach((im) => PH.url(im.dataset.ph).then((u) => { if (u) im.src = u; }).catch(() => {}));
    document.body.classList.toggle('modal', !!ui.sheet || !!ui.photo || !!ui.copyText);
    if (ui.sheet && keep) $('#sheet .sheet-in').scrollTop = shTop;
    simSync();
    const g2 = $('#gantt');
    if (g2) g2.scrollLeft = ui.scroll.gantt != null ? ui.scroll.gantt : Math.max(0, (Math.max(TODAY(), E.d2n(state.buildStart)) - +g2.dataset.min - 2) * +g2.dataset.dw);
  }
  // 3D 배치: 처음 열 때 three.js 묶음을 받는다. 화면(캔버스)은 #sim에 두고 다시 그리지 않는다.
  let SIM = null, simOn = false;
  const simCtx = { get state() { return state; }, commit: (fn) => mutate(fn), PH, NET, toast, uid, ME, get readonly() { return shared; } };
  function simSync() {
    const el = $('#sim'), want = ui.view === 'sim';
    if (!want) { if (simOn && SIM) SIM.hide(); simOn = false; el.hidden = true; return; }
    if (simOn) { if (SIM) SIM.update(); return; }
    simOn = true;
    if (!SIM) el.innerHTML = '<p class="empty">3D 화면을 준비하는 중입니다…</p>', el.hidden = false;
    (SIM ? Promise.resolve(SIM) : import('./sim3d.js').then((m) => (SIM = m))).then((m) => { if (ui.view === 'sim') m.show(el, simCtx); })
      .catch((e) => { console.error(e); simOn = false; el.hidden = false; el.innerHTML = '<p class="alert bad">이 브라우저에서는 3D 화면을 열 수 없습니다. 최신 크롬·사파리에서 열어 주세요.</p>'; });
  }
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ui.view === 'schedule' && ui.sch === 'graph') render(true); }, 150); });
  const mutate = (fn, keep) => { fn(); save(); render(keep !== false); };

  // ── 동작 ──
  const A = {
    go: (d) => { ui.view = d.v; ui.sheet = null; ui.scroll = {}; location.hash = d.v; render(); window.scrollTo(0, 0); },
    toggle: (d) => { ui.open[d.id] = !ui.open[d.id]; render(); },
    pick: (d) => { mutate(() => { state.decisions[d.id] = { choice: d.o, ok: true, by: ME() }; const x = dec(d.id); act(`결정: ${x.title} → ${x.opts.find((o) => o.id === d.o).label}`); }); toast('결정했습니다'); },
    undecide: (d) => mutate(() => { state.decisions[d.id].ok = false; }),
    confirmAll: () => { if (confirm('아직 정하지 않은 항목을 현재 선택(추천안)으로 결정할까요? 나중에 언제든 바꿀 수 있습니다.')) mutate(() => D.decisions.forEach((x) => { state.decisions[x.id] = { choice: S.s[x.id], ok: true }; })); },
    openDec: (d) => { ui.view = 'decide'; ui.open[d.id] = true; render(); const el = $(`[data-a="toggle"][data-id="${d.id}"]`); if (el) el.scrollIntoView({ block: 'center' }); },
    sch: (d) => { ui.sch = d.k; ui.scroll = {}; render(); },
    grange: (d) => { ui.gRange = d.k; ui.scroll = {}; render(); },
    gfilter: (d) => { ui.gFilter = d.k; render(); },
    gfit: () => { ui.gFit = !ui.gFit; render(); },
    gsel: (d) => { ui.sel = d.id || null; render(); },
    wbsT: (d) => { ui.wbsClosed = ui.wbsClosed || {}; ui.wbsClosed[d.id] = !ui.wbsClosed[d.id]; render(true); },
    wbsAll: (d) => { ui.wbsClosed = {}; if (d.k === 'close') wbsData().phases.forEach((p) => { if (!(p.kids || []).some((g) => g.kind === 'group')) ui.wbsClosed[p.id] = true; (p.kids || []).forEach((g) => { if (g.kind === 'group') ui.wbsClosed[g.id] = true; }); }); render(true); },
    wbsItems: () => { ui.wbsItems = !ui.wbsItems; render(true); },
    wbsCsv: () => { wbsCsv(); toast('엑셀에서 열 수 있는 CSV 파일을 내려받았습니다'); },
    gzoom: (d) => { const g = $('#gantt'), Z = ['S', 'M', 'L'], i = Z.indexOf(ui.gZoom || 'M'), j = Math.max(0, Math.min(2, i + (d.k === '+' ? 1 : -1))); if (!g || i === j) return;
      const nw = +g.dataset.nw, c = +g.dataset.min + (g.scrollLeft + (g.clientWidth - nw) / 2) / +g.dataset.dw; ui.gZoom = Z[j]; render(true);
      const g2 = $('#gantt'); if (g2) { g2.scrollLeft = Math.max(0, (c - +g2.dataset.min) * +g2.dataset.dw - (g2.clientWidth - nw) / 2); ui.scroll.gantt = g2.scrollLeft; } },
    gtoday: () => { const g = $('#gantt'); if (g) g.scrollTo({ left: Math.max(0, (TODAY() - +g.dataset.min - 2) * +g.dataset.dw), behavior: 'smooth' }); },
    shareText: async (d) => { const txt = shareTextOf(d.k); if (!txt) return toast(d.k === 'week' ? '앞으로 7일 안에 잡힌 일정이 없습니다' : '남은 하자가 없습니다');
      if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(txt); toast('글을 복사했습니다. 문자·카톡에 붙여 넣으세요'); } catch (e) { ui.copyText = txt; render(true); } },
    copyClose: () => { ui.copyText = ''; render(true); },
    edit: (d) => { ui.edit = d.id || null; render(true); },
    siaShots: () => siaShots(),
    kOpen: (d) => { ui.kOpen = d.k; render(true); }, kApply: (d) => kApply(d.k), kRender: (d) => kRender(d.k, d.v), kPdf: () => kPdf(),
    siaPrev: async () => { const r = await siaBuild(); render(true); if (r) { const el = $('.sia-pv'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
    siaPvClose: () => { (ui.siaPages || []).forEach((u) => URL.revokeObjectURL(u)); ui.siaPages = null; render(true); },
    siaPdf: async () => { const r = await siaBuild(); if (!r) return render(true); siaSt('PDF로 묶는 중'); const blob = await r.m.toPdf(r.res, ME()), U = D.unit || {};
      const name = `시안${r.res.ver}차-${(U.complex || '우리집').replace(/\s+/g, '')}${U.dong || ''}-${todayStr().replace(/-/g, '')}.pdf`, file = new File([blob], name, { type: 'application/pdf' });
      ui.siaDone = `${name} · ${r.res.pages.length}쪽 · ${(blob.size / 1048576).toFixed(1)}MB`; siaSt(''); render(true); act(`시안 ${r.res.ver}차 PDF 만듦`); save();
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: r.res.title }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      download(name, blob); toast('PDF를 내려받았습니다. 카톡·문자로 보내세요'); },
    siaAll: (d) => mutate(() => D.rooms.forEach((r) => { const x = siaRoom(r.id); if (d.k === 'off') x.off = true; else delete x.off; })),
    siaPhDel: (d) => { if (!confirm('이 참고 사진을 뺄까요?')) return; mutate(() => { const x = siaRoom(d.id); x.photos = (x.photos || []).filter((p) => p !== d.p); }); phDel(d.p); },
    sim: (d) => { ui.sim = +d.n; render(true); },
    task: (d) => { ui.sheet = d.id; ui.sel = d.id; render(); $('#sheet .sheet-in').scrollTop = 0; },
    close: () => { ui.sheet = null; render(); },
    accent: (d) => mutate(() => { state.accent = d.k; }),
    adj: () => { ui.adj = !ui.adj; render(true); },
    intro: () => mutate(() => { state.introDone = true; }),
    undo: () => { if (undoSnap) { state = JSON.parse(undoSnap); undoSnap = null; save(); render(); toast('되돌렸습니다'); } },
    cycle: (d) => { const nx = { todo: 'doing', doing: 'done', done: 'todo' }[(state.tasks[d.id] || {}).status || 'todo']; A.status({ id: d.id, k: nx }); toast(`${S.byId[d.id].name}: ${{ todo: '예정', doing: '진행 중', done: '완료' }[nx]}`); },
    status: (d) => mutate(() => { const u = tu(d.id); u.status = d.k; u.by = ME(); act(`${S.byId[d.id].name}: ${{ todo: '예정', doing: '진행 중', done: '완료' }[d.k]}`); if (d.k === 'doing' && !u.actualStart) u.actualStart = todayStr(); if (d.k === 'done' && !u.actualEnd) u.actualEnd = todayStr(); if (d.k === 'todo') { delete u.actualStart; delete u.actualEnd; } if (d.k === 'doing') delete u.actualEnd; }),
    mst: (d) => mutate(() => { (state.materials[d.id] = state.materials[d.id] || {}).st = d.k; act(`자재 ${(mats().find((m) => m.id === d.id) || {}).name || ''}: ${MST[d.k]}`); }),
    mopen: (d) => { ui.mopen = ui.mopen === d.id ? null : d.id; render(true); },
    mdel: (d) => mutate(() => { const m = state.materials[d.id]; m.items = m.items.filter((x) => x.id !== d.i); }),
    survey: (d) => mutate(() => { (state.survey = state.survey || {})[d.k] = d.o; }),
    noise: (d) => mutate(() => { state.noiseSat = d.k === 'y'; }),
    lock: () => { try { localStorage.removeItem(AUTH); } catch (e) { /* 무시 */ } auth = auth ? { name: auth.name } : null; gate(); },
    vpick: (d) => mutate(() => { const v = state.vendors.find((x) => x.id === d.id); v.picked = !v.picked; const fm = (state.firm = state.firm || {}); let n = 0;
      if (v.picked) { Object.entries(v.items || {}).forEach(([k, x]) => { if (+x > 0 && !(fm[k] && fm[k].src === 'me')) { fm[k] = { v: +x, src: v.id }; n++; } });
        if (n && S.s.mode === 'turnkey' && !(fm.fee && fm.fee.src === 'me')) fm.fee = { v: 0, src: v.id }; } // 턴키 견적은 관리비가 항목에 녹아 있다
      else Object.keys(fm).forEach((k) => { if (fm[k].src === v.id) delete fm[k]; });
      act(`업체 ${v.picked ? '선정' : '선정 해제'}: ${v.name}`);
      if (v.picked && !state.contract && vTotal(v)) { state.contract = vTotal(v); toast(`계약 총액을 ${won(state.contract)}원으로 넣었습니다${n ? ` · 항목 ${n}개 확정 금액 반영` : ''}`); } else if (v.picked && n) toast(`${v.name} 견적으로 항목 ${n}개의 확정 금액을 채웠습니다`); }),
    vopen: (d) => { ui.vopen = ui.vopen === d.id ? null : d.id; render(true); },
    skip: (d) => { undoSnap = JSON.stringify(state); mutate(() => { tu(d.id).skip = true; ui.sheet = null; act(`일정에서 제외: ${S.byId[d.id].name}`); }); toast('공정을 일정에서 제외했습니다', true); },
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
    aFilter: (d) => { ui.aFilter = d.k; render(); },
    memDel: (d) => { const m = (state.members || []).find((x) => x.id === d.id); if (!m) return; const n = Object.values(state.tasks).filter((u) => u.owner === m.id).length;
      if (!confirm(`${m.name}님을 목록에서 뺄까요?${n ? `\n맡은 일 ${n}건은 담당 미지정으로 돌아갑니다.` : ''}`)) return;
      mutate(() => { state.members = state.members.filter((x) => x.id !== m.id); Object.values(state.tasks).forEach((u) => { if (u.owner === m.id) delete u.owner; }); act(`함께하는 사람에서 뺌: ${m.name}`); }); },
    room: (d) => { ui.room = d.id; render(); },
    payPlan: () => mutate(() => { const c = state.contract, T = (id) => E.n2d((S.byId[id] || S.byId.b_inspect).ef);
      [['계약금 10%', 0.1, T('p_contract')], ['착공금 40%', 0.4, state.buildStart], ['중도금 40% (목공 완료)', 0.4, T('b_carp')], ['잔금 10% (하자 확인 후)', 0.1, T('b_inspect')]].forEach(([label, r, date]) => state.payments.push({ id: uid(), label, amount: Math.round(c * r), date, paid: false })); }),
    export: async () => { const out = JSON.parse(JSON.stringify(state)), ids = photoIds(); if (ids.length) { toast('사진을 모으는 중입니다'); out._photos = {}; for (const id of ids) { try { const b = await PH.get(id); if (b) out._photos[id] = await blobToData(b); } catch (e) { /* 건너뜀 */ } } }
      download(`인테리어PM-${todayStr()}.json`, JSON.stringify(out), 'application/json'); state.lastExport = todayStr(); save(); toast('백업 파일을 내려받았습니다'); },
    reset: () => { if (confirm('모든 결정·기록이 삭제됩니다. 초기화할까요?')) { state = fresh(); save(); render(); } },
  };
  const Cg = {
    tcheck: (d, el) => mutate(() => { const u = tu(d.id); (u.checks = u.checks || {})[d.i] = el.checked; }),
    tfield: (d, el) => mutate(() => { const u = tu(d.id), v = el.value; if ((d.k === 'fix' || d.k === 'dur') && S.byId[d.id]) act(`일정 수정: ${S.byId[d.id].name} ${d.k === 'fix' ? '시작일 ' + (v || '자동') : '기간 ' + (v || '기본') + (v ? '일' : '')}`); if (!v) delete u[d.k]; else u[d.k] = d.k === 'dur' ? Math.max(1, Math.min(60, +v)) : v; if (d.k === 'actualEnd' && v) u.status = 'done'; if (d.k === 'actualStart' && v && u.status !== 'done') u.status = 'doing'; }),
    sfield: (d, el) => mutate(() => { if (el.type === 'number') state[d.k] = Math.max(0, +el.value || 0); else if (el.value) state[d.k] = el.value; }),
    sbool: (d, el) => mutate(() => { state[d.k] = el.checked; }),
    check: (d, el) => mutate(() => { (state.checks[d.id] = state.checks[d.id] || {})[d.i] = el.checked; }),
    firm: (d, el) => mutate(() => { const fm = (state.firm = state.firm || {}), v = el.value.trim(); if (v === '') delete fm[d.id]; else fm[d.id] = { v: Math.max(0, Math.round(+v * 10) / 10 || 0), src: 'me', by: ME() }; }),
    sia: (d, el) => mutate(() => { const v = el.value; if (d.k === 'ver') SIA().ver = Math.max(1, Math.min(99, Math.round(+v) || 1)); else SIA()[d.k] = v.slice(0, 1200); }),
    siaB: (d, el) => mutate(() => { SIA().budget = el.checked; }),
    siaOn: (d, el) => mutate(() => { const x = siaRoom(d.id); if (el.checked) delete x.off; else x.off = true; }),
    siaRoom: (d, el) => mutate(() => { siaRoom(d.id)[d.k] = el.value.slice(0, 600); }),
    siaPhoto: async (d, el) => { const x = siaRoom(d.id), room = (x.photos = x.photos || []); let n = 0;
      for (const f of [...el.files].slice(0, 3 - room.length)) { try { const id = uid(), blob = await shrink(f); await PH.put(id, blob); PH.up(id, blob); room.push(id); n++; } catch (e) { toast('이 브라우저에서는 사진을 저장할 수 없습니다'); break; } }
      if (el.files.length > n && room.length >= 3) toast('공간마다 3장까지 넣을 수 있습니다'); if (n) { save(); render(true); } },
    paid: (d, el) => mutate(() => { const p = state.payments.find((x) => x.id === d.id); p.paid = el.checked; if (p.paid) act(`지급 완료: ${p.label} ${won(p.amount)}원`); }),
    towner: (d, el) => { let v = el.value;
      if (v === '__new') { const n = (prompt('맡을 사람 이름') || '').trim().slice(0, 12); if (!n) return render(true);
        const ms = (state.members = state.members || []), ex = ms.find((m) => m.name === n); if (ex) v = ex.id; else { v = uid(); ms.push({ id: v, name: n }); } }
      mutate(() => { const u = tu(d.id), m = (state.members || []).find((x) => x.id === v); if (m) u.owner = m.id; else delete u.owner; act(`담당 ${m ? '지정' : '해제'}: ${S.byId[d.id].name}${m ? ' → ' + m.name : ''}`); }); },
    tvendor: (d, el) => mutate(() => { const u = tu(d.id); if (el.value) u.vendor = el.value; else delete u.vendor; }),
    survey: (d, el) => mutate(() => { (state.survey = state.survey || {})[d.k] = +el.value || 0; }),
    logForm: (d, el) => { const f = el.form, keep = { text: f.text.value, date: f.date.value }; ui.logForm = el.value; render(true); const n = $('[data-f="addLog"]'); n.text.value = keep.text; n.date.value = keep.date; }, // 구분을 바꿔도 쓰던 글은 유지
    myname: (d, el) => { const n = el.value.trim(); if (n) { const old = ME(); auth = Object.assign({}, auth, { name: n }); try { localStorage.setItem(AUTH, JSON.stringify(auth)); } catch (e) { /* 무시 */ }
      mutate(() => { const ms = (state.members = state.members || []), m = ms.find((x) => x.name === old); if (m && !ms.some((x) => x.name === n)) m.name = n; else ensureMe(); }); toast('이름을 바꿨습니다'); } }, // 맡은 일은 그대로 새 이름으로 이어진다
    newpass: (d, el) => { if (!/^\d{6}$/.test(el.value)) return toast('숫자 6자리로 입력하세요'); mutate(() => { state.pass = el.value; }); auth.pass = el.value; try { localStorage.setItem(AUTH, JSON.stringify(auth)); } catch (e) { /* 무시 */ } toast('비밀번호를 바꿨습니다'); },
    logDone: (d, el) => mutate(() => { state.logs.find((p) => p.id === d.id).done = el.checked; }),
    mmemo: (d, el) => { (state.materials[d.id] = state.materials[d.id] || {}).memo = el.value; save(); },
    import: (d, el) => { const f = el.files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { try { const j = JSON.parse(r.result); if (!j.decisions || !j.tasks) throw 0; const ph = j._photos || {}; delete j._photos;
      for (const [id, data] of Object.entries(ph)) { try { await PH.put(id, await (await fetch(data)).blob()); delete PH.urls[id]; } catch (e) { /* 건너뜀 */ } }
      shared = false; state = Object.assign(fresh(), j); save(); render(); toast('가져오기 완료'); } catch (e) { alert('이 앱에서 내보낸 파일이 아닙니다.'); } }; r.readAsText(f); },
    vitem: (d, el) => mutate(() => { const v = state.vendors.find((x) => x.id === d.id); v.items = v.items || {}; if (+el.value > 0) v.items[d.k] = +el.value; else delete v.items[d.k]; }),
    depAdd: (d, el) => { if (el.value) mutate(() => { const u = tu(d.id); if ((u.depDel || []).includes(el.value)) u.depDel = u.depDel.filter((x) => x !== el.value); else (u.depAdd = u.depAdd || []).push(el.value); }); },
    photo: async (d, el) => { const o = d.kind === 'task' ? tu(d.id) : state.logs.find((l) => l.id === d.id); if (!o) return; let n = 0;
      for (const f of el.files) { try { const id = uid(); const blob = await shrink(f); await PH.put(id, blob); PH.up(id, blob); (o.photos = o.photos || []).push(id); n++; } catch (e) { toast('이 브라우저에서는 사진을 저장할 수 없습니다'); break; } }
      if (n) { save(); render(true); toast(`사진 ${n}장을 저장했습니다`); } },
  };
  const F = {
    addPay: (f) => state.payments.push({ id: uid(), date: f.date, label: f.label, amount: +f.amount || 0, paid: false, by: ME() }),
    addMat: (f) => { const m = (state.materials[f.mid] = state.materials[f.mid] || {}); (m.items = m.items || []).push({ id: uid(), where: f.where, name: f.name, qty: +f.qty || 0, unit: f.unit, price: +f.price || 0, by: ME() }); },
    addVendor: (f) => { state.vendors.push({ id: uid(), name: f.name, trade: f.trade, phone: f.phone, quote: +f.quote || 0, memo: f.memo, by: ME() }); act(`업체 추가: ${f.name}`); },
    addLog: (f) => { state.logs.push({ id: uid(), type: f.type, date: f.date || todayStr(), text: f.text, done: false, amount: f.type === 'change' ? +f.amount || 0 : 0, room: f.room || '', task: f.task || '', due: f.due || '', by: ME() }); act(`${{ log: '일지', issue: '하자·이슈', change: '변경 합의' }[f.type]}: ${f.text.slice(0, 30)}`); },
    addMember: (f) => { const n = (f.name || '').trim().slice(0, 12), ms = (state.members = state.members || []); if (!n) return; if (ms.some((m) => m.name === n)) return toast('이미 있는 이름입니다'); ms.push({ id: uid(), name: n }); act(`함께하는 사람 추가: ${n}`); },
    bulkAssign: (f) => { const m = (state.members || []).find((x) => x.id === f.m); if (!m) return; const flt = ui.aFilter || 'person';
      const list = S.tasks.filter((t) => (flt === 'all' || personal(t)) && unassigned(t)); list.forEach((t) => (tu(t.id).owner = m.id)); act(`담당 일괄 지정: ${list.length}건 → ${m.name}`); toast(`${list.length}건을 ${m.name}님에게 맡겼습니다`); },
    addCustom: (f) => state.customTasks.push({ id: uid(), name: f.name, dur: Math.max(1, +f.dur || 1), deps: [f.dep] }),
    addExtra: (f) => { const lo = Math.max(0, +f.lo || 0), hi = Math.max(0, +f.hi || 0); if (!lo && !hi) return toast('금액을 적어 주세요');
      (state.extras = state.extras || []).push({ id: uid(), label: f.label.trim().slice(0, 40), lo: Math.min(lo || hi, hi || lo), hi: Math.max(lo, hi), note: (f.note || '').trim().slice(0, 60), by: ME() }); act(`예산 항목 추가: ${f.label}`); },
    addCMat: (f) => { (state.customMats = state.customMats || []).push({ id: uid(), name: f.name.trim().slice(0, 40), spec: (f.spec || '').trim().slice(0, 120), task: f.task, lead: Math.max(0, Math.min(60, +f.lead || 0)), by: ME() }); act(`자재 추가: ${f.name}`); },
    addCheck: (f) => { const t = (f.text || '').trim().slice(0, 100); if (t) (state.checkAdd = state.checkAdd || []).push({ id: uid(), g: f.g, text: t, by: ME() }); },
    editVendor: (f) => { const v = state.vendors.find((x) => x.id === f.id); if (v) Object.assign(v, { name: f.name.trim() || v.name, trade: f.trade, phone: f.phone, quote: +f.quote || 0, memo: f.memo }); ui.edit = null; },
    editLog: (f) => { const l = state.logs.find((x) => x.id === f.id); if (!l) return; Object.assign(l, { date: f.date || l.date, text: f.text.trim() || l.text }); if (l.type === 'change') l.amount = +f.amount || 0; if (l.type === 'issue') Object.assign(l, { room: f.room || '', task: f.task || '', due: f.due || '' }); ui.edit = null; },
    editPay: (f) => { const p = state.payments.find((x) => x.id === f.id); if (p) Object.assign(p, { date: f.date || p.date, label: f.label.trim() || p.label, amount: +f.amount || 0 }); ui.edit = null; },
  };
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (!el || e.target.closest('input,select,textarea,a')) return; A[el.dataset.a](el.dataset, el); });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('div[data-a][tabindex]')) { e.preventDefault(); A[e.target.dataset.a](e.target.dataset, e.target); } if (e.key === 'Escape') { if (ui.photo) A.pvClose(); else if (ui.sheet) A.close(); } });
  document.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.dataset.fb) t.classList.add('none'); }, true); // 제안서 기본 렌더가 아직 없을 때
  document.addEventListener('change', (e) => { const el = e.target.closest('[data-c]'); if (el && Cg[el.dataset.c]) Cg[el.dataset.c](el.dataset, el); });
  document.addEventListener('input', (e) => { if (e.target.id !== 'gq') return; const q = e.target.value.trim(); document.querySelectorAll('#glist .gl').forEach((r) => (r.hidden = !!q && !r.textContent.includes(q))); });
  function gate(msg) {
    document.body.classList.add('locked');
    $('#gate').innerHTML = `<form class="gate" data-f="gate"><div class="eyebrow">금호현대 31평</div><h1>우리집 인테리어</h1><p>함께 쓰는 사람을 구분하도록 이름을 적어 주세요. 기록마다 누가 했는지 남습니다.</p>
      <label>이름<input name="name" required maxlength="12" value="${esc(ME())}" autocomplete="name"></label>
      <label>비밀번호 (숫자 6자리)<input name="pass" required type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off"></label>
      ${msg ? `<div class="alert bad">${msg}</div>` : ''}<button class="btn primary wide">들어가기</button></form>`;
    const el = $('#gate input[name=' + (ME() ? 'pass' : 'name') + ']'); if (el) el.focus();
  }
  function enter(net) { document.body.classList.remove('locked'); $('#gate').innerHTML = ''; if (net) { NET.start(NET.first); NET.loop(); } if (ensureMe()) save(); render(); }
  async function gateSubmit(f) {
    const name = f.name.trim(), pass = f.pass, r = await NET.probe(pass);
    if (r === 'bad') return gate('비밀번호가 맞지 않습니다.');
    if (r === 'lock') return gate('여러 번 틀려 잠겼습니다. 10분 뒤에 다시 시도하세요.');
    if (r === 'none' && NET.known) return gate('서버에 연결할 수 없습니다. 인터넷 연결을 확인하고 다시 시도하세요.');
    if (r === 'none' && pass !== (state.pass || '000000')) return gate('비밀번호가 맞지 않습니다.');
    auth = { name, pass }; try { localStorage.setItem(AUTH, JSON.stringify(auth)); } catch (e) { /* 무시 */ }
    enter(r === 'ok');
  }
  document.addEventListener('submit', (e) => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); if (f.dataset.f === 'gate') return gateSubmit(Object.fromEntries(new FormData(f))); mutate(() => F[f.dataset.f](Object.fromEntries(new FormData(f)))); });
  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v] && v !== ui.view) { ui.view = v; ui.sheet = null; render(); } });
  (async () => { const h = location.hash.slice(1);
    if (h.startsWith('s=')) { try { state = Object.assign(fresh(), await unpack(h.slice(2))); shared = true; } catch (e) { alert('공유 링크를 읽을 수 없습니다. 주소가 잘렸을 수 있으니 다시 받아 보세요.'); } return render(); }
    if (VIEWS[h]) ui.view = h;
    if (auth && auth.name && auth.pass) { // 이미 들어온 적 있는 기기
      const r = await NET.probe(auth.pass);
      if (r === 'ok') return enter(true);
      if (r === 'none' && NET.known) { NET.start(null); NET.loop(); return enter(false); } // 서버에 못 닿음: 저장해 둔 기록으로 열고, 연결되면 맞춘다
      if (r === 'none' && auth.pass === (state.pass || '000000')) return enter(false);
    }
    gate(); })();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
