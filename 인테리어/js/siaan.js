/* 업체 협의용 시안 — A4 쪽을 canvas에 그려 JPEG로 만들고, 그대로 PDF로 묶는다(화면 미리 보기 = PDF).
   쪽 구성: 표지 → 공사 범위·일정·현장 조건 → 전체 배치도 → 공간마다(3D·평면·공사 내용·마감재·참고 사진·요청 사항) → 자재·품번 → 업체에 확인할 것
   env: app.js가 넘겨주는 데이터와 도우미 함수 */
import { drawPlan, drawCompass } from './sim-plan.js';

const PW = 794, PH = 1123, K = 1.5, M = { l: 52, r: 52, t: 40, b: 54 }, CW = PW - M.l - M.r;
const FF = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
const INK = '#191f28', INK2 = '#4e5968', MUT = '#6b7684', LINE = '#e5e8eb', BRAND = '#1b64da', SOFT = '#f2f4f6', GOOD = '#08764c', GOODBG = '#e4f4ec', WARN = '#8a5300', WARNBG = '#fff2d6';
const font = (s, w) => `${w || 400} ${s}px ${FF}`;

// 업체에 늘 확인할 것(고객 입장에서 협의 때 빠뜨리기 쉬운 것)
const ASK_STD = [
  '견적은 공정별(철거·설비·전기·목공·타일·욕실·도배·바닥·필름·가구)로 나눠 주세요. 「평당 얼마」가 아니라 항목·수량·단가로 부탁드립니다.',
  '철거 폐기물 처리, 보양, 엘리베이터 사용료, 입주청소가 견적에 들어 있나요?',
  '자재는 브랜드·품번으로 적어 주세요. 다른 제품으로 바꿀 때는 미리 알려 주시고 동의를 받아 주세요.',
  '착공~완공 공정표와 공정별 투입 인원, 현장 책임자 연락처를 주세요.',
  '하자 보수 기간과 범위(보통 입주 후 1년), 연락하면 언제까지 와 주시나요?',
  '추가·변경 공사는 단가를 먼저 알려 주시고 문자나 서면으로 합의한 뒤 진행해 주세요.',
  '대금은 계약금·착공·중도금·잔금(하자 확인 후)으로 나눠 지급하고 싶습니다.',
];

function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// 줄바꿈: 띄어쓰기 단위로, 한 낱말이 너무 길면 글자 단위로
export function wrap(g, text, maxW) {
  const out = [];
  String(text ?? '').split('\n').forEach((par) => {
    let line = '';
    par.split(/(\s+)/).forEach((tok) => {
      if (!tok) return; if (!line && /^\s+$/.test(tok)) return;
      if (g.measureText(line + tok).width <= maxW) { line += tok; return; }
      if (line.trim()) { out.push(line.trimEnd()); line = ''; if (/^\s+$/.test(tok)) return; }
      if (g.measureText(tok).width <= maxW) { line = tok; return; }
      for (const ch of tok) { if (line && g.measureText(line + ch).width > maxW) { out.push(line); line = ''; } line += ch; }
    });
    out.push(line.trimEnd());
  });
  return out;
}

class Doc {
  constructor(head, foot, onPage) { this.head = head; this.foot = foot; this.onPage = onPage; this.jobs = []; this.n = 0; this.add(); }
  add(cont) {
    if (this.cv) this.close();
    const cv = (this.cv = document.createElement('canvas')); cv.width = Math.round(PW * K); cv.height = Math.round(PH * K);
    const g = (this.g = cv.getContext('2d')); g.scale(K, K); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH); this.n++;
    g.font = font(10.5, 600); g.fillStyle = MUT; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(this.head, M.l, M.t + 8);
    g.textAlign = 'right'; g.fillText(cont && this.sect ? `${this.sect} (이어서)` : '', PW - M.r, M.t + 8); g.textAlign = 'left';
    g.fillStyle = LINE; g.fillRect(M.l, M.t + 16, CW, 1); this.y = M.t + 36;
  }
  close() { const g = this.g, n = this.n; g.fillStyle = LINE; g.fillRect(M.l, PH - M.b + 8, CW, 1); g.font = font(10, 500); g.fillStyle = MUT; g.textAlign = 'left'; g.fillText(this.foot, M.l, PH - M.b + 26);
    g.textAlign = 'right'; g.font = font(10, 700); g.fillText(`${n}`, PW - M.r, PH - M.b + 26); g.textAlign = 'left';
    const cv = this.cv; this.jobs.push(new Promise((ok) => cv.toBlob((b) => { ok({ blob: b, w: cv.width, h: cv.height }); if (this.onPage) this.onPage(n); }, 'image/jpeg', 0.86))); this.cv = null; }
  get bottom() { return PH - M.b - 6; }
  need(h) { if (this.y + h > this.bottom) { this.add(true); return true; } return false; }
  async done() { if (this.cv) this.close(); return Promise.all(this.jobs); }
  // 글자 한 덩어리(쪽을 넘기며 줄 단위로 이어 쓴다)
  para(text, o) { o = o || {}; const g = this.g, s = o.size || 12.5, lh = s * (o.lh || 1.6), x = o.x ?? M.l, w = o.w ?? CW; g.font = font(s, o.weight); const lines = wrap(g, text, w);
    lines.forEach((ln) => { if (this.need(lh)) g.font = font(s, o.weight); this.g.font = font(s, o.weight); this.g.fillStyle = o.color || INK; this.g.fillText(ln, x, this.y + s); this.y += lh; }); this.y += o.after ?? 4; return lines.length; }
  h1(t, sub) { this.need(90); const g = this.g; g.font = font(22, 800); g.fillStyle = INK; g.fillText(t, M.l, this.y + 22); this.y += 32; if (sub) { this.para(sub, { size: 12.5, color: INK2, after: 10 }); } else this.y += 8; }
  h2(t, keep) { this.need(30 + (keep || 60)); const g = this.g; g.font = font(14.5, 750); g.fillStyle = INK; g.fillText(t, M.l, this.y + 15); this.y += 26; }
  tag(x, y, t, ok) { const g = this.g; g.font = font(10.5, 700); const w = g.measureText(t).width + 12; rr(g, x, y - 12, w, 18, 5); g.fillStyle = ok ? GOODBG : WARNBG; g.fill(); g.fillStyle = ok ? GOOD : WARN; g.fillText(t, x + 6, y + 1); return w; }
  // 표: cols [{t, w(비율)}], rows [[{t, sub, bold, tag:[글, ok], color}]]. 쪽을 넘기면 머리줄을 다시 그린다.
  table(cols, rows, o) {
    o = o || {}; const g = this.g, s = o.size || 12, pad = 6, ws = cols.map((c) => c.w * CW), xs = ws.map((_, i) => M.l + ws.slice(0, i).reduce((a, b) => a + b, 0));
    const head = () => { this.g.font = font(10.5, 700); this.g.fillStyle = MUT; cols.forEach((c, i) => this.g.fillText(c.t, xs[i] + pad, this.y + 12)); this.y += 20; this.g.fillStyle = INK; this.g.fillRect(M.l, this.y - 2, CW, 1.4); this.y += 4; };
    this.need(60); head();
    rows.forEach((row) => {
      const lay = row.map((c, i) => { const cell = typeof c === 'object' && c ? c : { t: c }; g.font = font(s, cell.bold ? 700 : 400); const L = wrap(g, cell.t || '', ws[i] - pad * 2); g.font = font(s - 1.5); const SL = cell.sub ? wrap(g, cell.sub, ws[i] - pad * 2) : []; return { cell, L, SL, h: L.length * s * 1.45 + SL.length * (s - 1.5) * 1.45 + (cell.tag ? 20 : 0) }; });
      const h = Math.max(...lay.map((l) => l.h)) + 12;
      if (this.need(h)) head();
      const y0 = this.y + 6; lay.forEach((l, i) => { let y = y0; const x = xs[i] + pad;
        if (l.cell.tag) { this.tag(x, y + 12, l.cell.tag[0], l.cell.tag[1]); y += 20; }
        this.g.font = font(s, l.cell.bold ? 700 : 400); this.g.fillStyle = l.cell.color || INK; l.L.forEach((ln) => { this.g.fillText(ln, x, y + s); y += s * 1.45; });
        this.g.font = font(s - 1.5); this.g.fillStyle = MUT; l.SL.forEach((ln) => { this.g.fillText(ln, x, y + s - 1.5); y += (s - 1.5) * 1.45; }); });
      this.y += h; this.g.fillStyle = LINE; this.g.fillRect(M.l, this.y - 1, CW, 1);
    });
    this.y += 10;
  }
  // 그림: 둥근 모서리로 잘라 꽉 채움(cover)
  pic(im, x, y, w, h, r) { const g = this.g; g.save(); rr(g, x, y, w, h, r ?? 8); g.clip();
    if (im) { const k = Math.max(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k; g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); } else { g.fillStyle = SOFT; g.fillRect(x, y, w, h); }
    g.restore(); }
  box(x, y, w, h, dash) { const g = this.g; rr(g, x, y, w, h, 8); g.lineWidth = 1.4; g.strokeStyle = '#c4cad2'; g.setLineDash(dash ? [5, 4] : []); g.stroke(); g.setLineDash([]); }
  lines(n, gap) { const g = this.g; for (let i = 0; i < n; i++) { this.need(gap); g.fillStyle = '#d5dae0'; g.fillRect(M.l, this.y + gap - 6, CW, 0.8); this.y += gap; } this.y += 6; }
}

async function img(PHS, id) { if (!id) return null; try { const u = await PHS.url(id); if (!u) return null; const im = new Image(); im.src = u; await im.decode(); return im; } catch (e) { return null; } }

// 시안 만들기. onStep(글) 진행 상황. 결과 { pages: [{blob, w, h}], title }
export async function build(env, onStep) {
  const { state, D, E, S, B, C, PH: PHS, fd, won, range, optOf, confirmed, mats } = env, U = D.unit || {}, sia = state.siaan || {}, sim = state.sim || {};
  try { await Promise.race([document.fonts.load(`700 16px "Pretendard Variable"`), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* 기본 글꼴로 */ }
  const ver = Math.max(1, +sia.ver || 1), today = new Date(), ds = `${today.getFullYear()}.${today.getMonth() + 1}.${today.getDate()}`;
  const contact = (sia.contact || env.ME || '').trim();
  const doc = new Doc(`${U.complex || ''} ${U.dong || ''} · 인테리어 시안 ${ver}차`, `${ds} 작성 · 시안 ${ver}차${contact ? ' · 문의 ' + contact : ''}`, (n) => onStep && onStep(`${n}쪽 완성`));
  const rooms = D.rooms.filter((r) => !((sia.rooms || {})[r.id] || {}).off), shots = sia.shots || {};
  const dec = (id) => D.decisions.find((d) => d.id === id), py = (a) => (a / 3.3058).toFixed(1);
  const short = (s) => String(s || '').split(' (')[0];
  const firstSent = (s) => String(s || '').split(/\.\s|\. ?$/)[0];
  onStep && onStep('사진 불러오는 중');
  const lr = (sim.renders || []).filter((x) => x.room === 'r_living').sort((a, b) => b.at - a.at)[0];
  const heroId = (lr && lr.photo) || (shots.r_living || [])[0] || Object.values(shots).flat()[0], hero = await img(PHS, heroId);

  // ── 1. 표지 ──
  let g = doc.g; doc.sect = '';
  g.font = font(11.5, 800); g.fillStyle = BRAND; g.fillText(`INTERIOR PROPOSAL · 시안 ${ver}차`, M.l, doc.y + 10); doc.y += 26;
  g.font = font(32, 800); g.fillStyle = INK; g.fillText(`${U.complex || '우리집'} ${U.dong || ''}`, M.l, doc.y + 32); g.fillText('리모델링 시안', M.l, doc.y + 74); doc.y += 92;
  doc.para([U.type, U.exclusive && `전용 ${U.exclusive}㎡(약 ${py(U.exclusive)}평)`, U.built && `${U.built.replace('-', '년 ')}월 준공`, U.stair, U.heat].filter(Boolean).join(' · '), { size: 13, color: INK2, after: 14 });
  if (hero) { doc.pic(hero, M.l, doc.y, CW, 360, 12); doc.y += 366; g.font = font(10.5); g.fillStyle = MUT; g.fillText('거실 3D 시안 — 고른 바닥·벽 자재를 입혀 만든 장면(실제 색·질감은 샘플로 확인)', M.l, doc.y + 10); doc.y += 24; }
  else { doc.box(M.l, doc.y, CW, 200, true); g.font = font(12.5); g.fillStyle = MUT; g.textAlign = 'center'; g.fillText('3D 장면이 아직 없습니다 — 시안 화면에서 「3D 장면 찍기」를 누르세요', PW / 2, doc.y + 104); g.textAlign = 'left'; doc.y += 214; }
  const f = [['공사 기간', `${fd(E.d2n(state.buildStart))} ~ ${fd(E.d2n(state.deadline))}`], ['이사', fd(E.d2n(state.moveDate))], ['진행 방식', short(optOf(dec('mode')).label)],
    ['철거', short(optOf(dec('demo')).label)], ['샷시', short(optOf(dec('sash')).label)], ['욕실', short(optOf(dec('bath')).label)]];
  const fw = (CW - 20) / 3; f.forEach(([k, v], i) => { const x = M.l + (i % 3) * (fw + 10), y = doc.y + Math.floor(i / 3) * 58; rr(g, x, y, fw, 50, 10); g.fillStyle = SOFT; g.fill(); g.font = font(10.5, 600); g.fillStyle = MUT; g.fillText(k, x + 12, y + 18); g.font = font(14, 750); g.fillStyle = INK; g.fillText(wrap(g, v, fw - 20)[0], x + 12, y + 38); });
  doc.y += 124;
  if ((sia.mood || '').trim()) { doc.h2('원하는 분위기', 30); const y0 = doc.y; doc.para(sia.mood.trim(), { size: 13, x: M.l + 14, w: CW - 14, color: '#333d4b' }); g = doc.g; if (doc.y > y0) { g.fillStyle = BRAND; g.fillRect(M.l, y0 + 2, 3, doc.y - y0 - 6); } doc.y += 6; }
  if (sia.budget) { const cap = +state.budgetCap || 0; doc.h2('예산', 24); doc.para(cap ? `희망 예산 ${won(cap)}원 이내(예비비 포함). 넘는 항목은 대안을 같이 제안해 주세요.` : `예상 ${range(B.totalLo, B.totalHi)}원(예비비 포함) 범위에서 검토하고 있습니다.`, { size: 13 }); }
  if (contact) { doc.need(40); g = doc.g; g.font = font(12, 600); g.fillStyle = INK2; g.fillText(`요청자 ${contact} · ${ds} 작성`, M.l, doc.y + 14); doc.y += 24; }

  // ── 2. 공사 범위·일정·현장 조건 ──
  doc.add(); doc.sect = '공사 범위'; onStep && onStep('공사 범위');
  doc.h1('공사 범위', '「확정」은 정한 것, 「검토 중」은 업체 의견을 듣고 정할 것입니다.');
  const cats = [...new Set(D.decisions.map((d) => d.cat))];
  doc.table([{ t: '구분', w: 0.14 }, { t: '항목', w: 0.24 }, { t: '선택', w: 0.47 }, { t: '상태', w: 0.15 }],
    cats.flatMap((c) => D.decisions.filter((d) => d.cat === c).map((d, i) => { const o = optOf(d), ok = confirmed(d.id); return [{ t: i ? '' : c, bold: true, color: INK2 }, d.title, { t: o.label, bold: true, sub: firstSent(o.desc) }, { t: '', tag: [ok ? '확정' : '검토 중', ok] }]; })));
  doc.h2('일정', 120);
  const W = E.wbs(S, D.groups, {}, env.today);
  doc.table([{ t: '단계·공정 묶음', w: 0.34 }, { t: '기간', w: 0.36 }, { t: '공정', w: 0.3 }],
    W.phases.flatMap((p) => [[{ t: `${p.no}. ${p.name}`, bold: true }, { t: `${fd(p.es)} ~ ${fd(p.ef)}`, bold: true }, `${p.count}개`]].concat(p.kids.filter((k) => k.kind === 'group').map((k) => [`   ${k.no} ${k.name}`, `${fd(k.es)} ~ ${fd(k.ef)}`, k.kids.map((t) => short(t.name)).join(', ')]))), { size: 11.5 });
  doc.para(`완공 기한 ${fd(E.d2n(state.deadline))}, 이사 ${fd(E.d2n(state.moveDate))}로 고정입니다. 위 일정은 저희가 잡은 예상이니, 업체 공정표와 맞춰 조정하겠습니다.`, { size: 12, color: INK2, after: 10 });
  doc.h2('현장 조건', 90);
  const workDays = `${state.satWork ? '월~토' : '월~금'}${state.sunWork ? '·일' : ''} 작업${state.satWork && state.noiseSat === false ? ' (소음 공정은 토요일 불가)' : ''}, 공휴일 쉼`;
  [`세대: ${U.complex || ''} ${U.dong || ''} ${U.floors ? `(${U.floors}층 건물)` : ''} ${U.type || ''}, ${U.stair || ''}, ${U.heat || ''}`, `작업 요일: ${workDays}`, '관리사무소 공사 신고·입주민 동의, 엘리베이터 보양은 착공 전에 같이 챙기겠습니다.',
    `도면 치수는 평면도 기준 근사치입니다(가로 10.7m × 세로 8.4m). 실측 후 바뀔 수 있습니다.`].forEach((t) => doc.para('· ' + t.replace(/\s+/g, ' '), { size: 12, after: 2 }));

  // ── 3. 전체 배치도 ──
  doc.add(); doc.sect = '전체 배치도'; onStep && onStep('배치도');
  doc.h1('전체 평면·가구 배치', '벽·창·문 열림과 가구 위치입니다. 콘센트·조명 위치를 정할 때 참고해 주세요.');
  const H = +sim.ceil || C.CEIL, pcs = C.wallPieces(D.rooms, D.openings, H), DOORS = C.doors(D.rooms, D.openings), items = sim.items || [];
  const house = C.bbox(D.rooms.flatMap((r) => r.pts)), ext = C.bbox(D.rooms.flatMap((r) => r.pts).concat(DOORS.flatMap((d) => d.zone)));
  { const avail = Math.min(560, doc.bottom - doc.y - 180), k = Math.min((CW - 40) / (ext.x1 - ext.x0), avail / (ext.y1 - ext.y0)), ox = M.l + 34 + (CW - 34 - (ext.x1 - ext.x0) * k) / 2, oy = doc.y + 30;
    g = doc.g; g.save(); drawPlan(g, { C, rooms: D.rooms, openings: D.openings, pieces: pcs, doors: DOORS, items, bx: ext, k, ox, oy, detail: 'full', font: 9.5, house, bad: C.collisions(items, pcs), blocked: C.doorBlocks(items, DOORS) }); g.restore();
    const az = { S: 180, E: 90, N: 0, W: 270 }[sim.face || 'S']; g.save(); drawCompass(g, PW - M.r - 16, doc.y + 10, 12, 180 - az); g.restore();
    const sy = oy + (ext.y1 - ext.y0) * k + 16, m1 = 1000 * k; for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#fff' : '#2b2f36'; g.fillRect(M.l + i * m1, sy, m1, 5); } g.strokeStyle = '#2b2f36'; g.lineWidth = 0.8; g.strokeRect(M.l, sy, 3 * m1, 5);
    g.font = font(9.5, 600); g.fillStyle = MUT; [0, 1, 2, 3].forEach((i) => g.fillText(`${i}m`, M.l + i * m1 - 4, sy + 17)); doc.y = sy + 30; }
  doc.table([{ t: '공간', w: 0.24 }, { t: '면적', w: 0.16 }, { t: '이 공간의 주요 공사', w: 0.6 }],
    rooms.map((r) => [{ t: r.name, bold: true }, `${r.area}㎡ (${py(r.area)}평)`, (r.dec || []).map((id) => { const d = dec(id); return d ? `${short(d.title)} ${short(optOf(d).label)}` : ''; }).filter(Boolean).join(' · ') || '-']), { size: 11 });

  // ── 4. 공간별 ──
  const mlist = mats(), byWhere = (r) => { const nm = r.name.replace(/\(.*\)/, ''); return mlist.flatMap((m) => ((state.materials[m.id] || {}).items || []).filter((x) => x.where && (x.where.includes(nm) || nm.includes(x.where.trim()))).map((x) => ({ m, x }))); };
  for (const r of rooms) {
    onStep && onStep(`${r.name} 쪽`);
    doc.add(); doc.sect = r.name; const rs = (sia.rooms || {})[r.id] || {}, bb = C.bbox(r.pts);
    doc.h1(`${r.name}`, `${r.area}㎡ (약 ${py(r.area)}평) · 도면 기준 ${(bb.x1 - bb.x0).toLocaleString()} × ${(bb.y1 - bb.y0).toLocaleString()}mm${r.wet ? ' · 물 쓰는 공간' : ''}`);
    // 3D 장면
    const rend = (sim.renders || []).filter((x) => x.room === r.id).sort((a, b) => b.at - a.at).slice(0, 2).map((x) => x.photo); // 실사 렌더가 있으면 그걸 먼저
    const ims = (await Promise.all((rend.length ? rend : shots[r.id] || []).slice(0, 2).map((id) => img(PHS, id)))).filter(Boolean);
    // 3D 장면: 찍은 비율(3:2) 그대로
    if (ims.length) { const w = ims.length === 1 ? Math.round(CW * 0.68) : (CW - 12) / 2, h = Math.round(w * (ims[0].height / ims[0].width)); doc.need(h + 24); ims.forEach((im, i) => doc.pic(im, M.l + i * (w + 12), doc.y, w, h, 10)); doc.y += h + 6; g = doc.g; g.font = font(10.5); g.fillStyle = MUT; g.fillText('3D 시안 — 방 안에서 본 모습', M.l, doc.y + 10); doc.y += 22; }
    // 평면(왼쪽)과 공사 내용(오른쪽)
    { const PWd = 250, PHd = 210; doc.need(PHd + 30); const y0 = doc.y; g = doc.g;
      const bx = { x0: bb.x0 - 350, y0: bb.y0 - 350, x1: bb.x1 + 350, y1: bb.y1 + 350 }, k = Math.min(PWd / (bx.x1 - bx.x0), PHd / (bx.y1 - bx.y0)), ox = M.l + (PWd - (bx.x1 - bx.x0) * k) / 2, oy = y0 + (PHd - (bx.y1 - bx.y0) * k) / 2;
      g.save(); rr(g, M.l, y0, PWd, PHd, 8); g.clip(); g.fillStyle = '#fafafa'; g.fillRect(M.l, y0, PWd, PHd);
      drawPlan(g, { C, rooms: D.rooms, openings: D.openings, pieces: pcs, doors: DOORS, items, bx, k, ox, oy, detail: 'full', font: 9, hiRoom: r.id }); g.restore();
      rr(g, M.l, y0, PWd, PHd, 8); g.strokeStyle = LINE; g.lineWidth = 1; g.stroke();
      const mine = items.filter((it) => C.inPoly(it.x, it.y, r.pts)), save = doc.y; doc.y = y0;
      const x = M.l + PWd + 18, w = CW - PWd - 18; g.font = font(13, 750); g.fillStyle = INK; g.fillText('이 공간 공사 내용', x, doc.y + 13); doc.y += 22;
      (r.dec || []).forEach((id) => { const d = dec(id); if (!d) return; const o = optOf(d), ok = confirmed(id); g = doc.g; g.font = font(11.5, 700); g.fillStyle = INK; const t = `${d.title}`; g.fillText(t, x, doc.y + 12); const tw = g.measureText(t).width; doc.tag(x + tw + 8, doc.y + 11, ok ? '확정' : '검토 중', ok); doc.y += 17; doc.para(o.label, { size: 11.5, x, w, color: INK2, after: 3 }); });
      if (mine.length) { doc.para(`배치 가구: ${mine.map((it) => `${it.name || (C.KINDS[it.kind] || C.KINDS.box).label} ${it.w}×${it.d}`).join(', ')}`, { size: 10.5, x, w, color: MUT, after: 2 }); }
      doc.y = Math.max(doc.y, y0 + PHd) + 14; void save; }
    // 마감재
    const surf = (sim.surf || {})[r.id] || {}, cards = [];
    for (const [part, lab] of [['floor', '바닥'], ['wall', '벽·천장']]) { const m = surf[part] && (sim.mats || {})[surf[part]]; if (m) cards.push({ t: `${lab} · ${m.name}`, s: [m.brand, m.model].filter(Boolean).join(' '), im: await img(PHS, m.maps && m.maps.base) }); }
    byWhere(r).slice(0, 8 - cards.length).forEach(({ m, x }) => cards.push({ t: `${m.name} · ${x.name}`, s: [x.qty ? `${x.qty}${x.unit || ''}` : '', x.price ? `${won(x.price)}원` : ''].filter(Boolean).join(' · ') }));
    if (cards.length) { doc.h2('마감재·제품', 110); const n = 4, cw = (CW - 30) / n;
      for (let i = 0; i < cards.length; i += n) { const row = cards.slice(i, i + n), hasIm = row.some((c) => c.im), h = (hasIm ? 80 : 0) + 56; doc.need(h + 8); g = doc.g;
        row.forEach((c, j) => { const x = M.l + j * (cw + 10), y = doc.y; rr(g, x, y, cw, h, 8); g.strokeStyle = LINE; g.lineWidth = 1; g.stroke(); if (hasIm) doc.pic(c.im, x + 1, y + 1, cw - 2, 78, 7);
          g.font = font(11, 700); g.fillStyle = INK; const L = wrap(g, c.t, cw - 16); L.slice(0, 2).forEach((ln, k2) => g.fillText(ln, x + 8, y + (hasIm ? 80 : 0) + 17 + k2 * 14)); g.font = font(10); g.fillStyle = MUT; if (c.s) g.fillText(wrap(g, c.s, cw - 16)[0], x + 8, y + h - 9); });
        doc.y += h + 10; } }
    // 참고 사진
    const ref = (await Promise.all((rs.photos || []).slice(0, 3).map((id) => img(PHS, id)))).filter(Boolean);
    if (ref.length) { doc.h2('참고 사진', 180); const w = (CW - 20) / 3, h = 170; doc.need(h + 8); ref.forEach((im, i) => doc.pic(im, M.l + i * (w + 10), doc.y, w, h, 8)); doc.y += h + 6; g = doc.g; g.font = font(10.5); g.fillStyle = MUT; g.fillText('이런 느낌을 원합니다(참고용 사진)', M.l, doc.y + 10); doc.y += 22; }
    // 요청 사항 + 협의 메모 줄
    doc.h2('요청 사항', 60);
    if ((rs.memo || '').trim()) rs.memo.trim().split('\n').filter((l) => l.trim()).forEach((l) => doc.para('· ' + l.trim().replace(/^[·•\-*]\s*/, ''), { size: 12.5, after: 2 }));
    else doc.para('따로 적은 요청 사항이 없습니다. 아래 칸에 협의 내용을 적어 주세요.', { size: 12, color: MUT });
    doc.y += 4; g = doc.g; g.font = font(10.5, 600); g.fillStyle = MUT; if (doc.y + 30 < doc.bottom) { g.fillText('협의 메모', M.l, doc.y + 12); doc.y += 16; doc.lines(Math.max(2, Math.min(5, Math.floor((doc.bottom - doc.y) / 26))), 26); }
  }

  // ── 5. 자재·품번 ──
  doc.add(); doc.sect = '자재·품번'; onStep && onStep('자재 목록');
  doc.h1('자재·품번', '정한 제품은 진하게, 아직 정하지 않은 것은 고를 사양을 적었습니다. 기한은 해당 공정 시작일에서 제작·배송 기간을 거꾸로 계산한 날입니다.');
  const MST = { none: '미정', picked: '선택 완료', ordered: '발주', arrived: '입고' };
  doc.table([{ t: '자재', w: 0.19 }, { t: '제품·품번 / 고를 사양', w: 0.45 }, { t: '사용 공정', w: 0.2 }, { t: '선택 기한', w: 0.16 }],
    mlist.map((m) => { const its = (state.materials[m.id] || {}).items || [], st = m.st || 'none'; const used = Object.entries(sim.surf || {}).flatMap(([rid, u]) => ['floor', 'wall'].map((p) => u[p]).filter(Boolean).map((id) => ({ rid, m: (sim.mats || {})[id] }))).filter((x) => x.m && ((m.id === 'm_floor' && x.m.use === 'floor') || (m.id === 'm_wall' && x.m.use === 'wall')));
      const prod = its.length ? its.map((x) => `${x.where ? x.where + ': ' : ''}${x.name}${x.qty ? ` ${x.qty}${x.unit || ''}` : ''}`).join(' / ') : [...new Set(used.map((u) => [u.m.brand, u.m.name, u.m.model].filter(Boolean).join(' ')))].join(' / ');
      return [{ t: m.name, bold: true }, prod ? { t: prod, bold: true, sub: m.custom ? m.spec : '' } : { t: m.spec, color: MUT }, S.byId[m.task] ? short(S.byId[m.task].name) : '', { t: fd(m.due), tag: [MST[st], st !== 'none'] }]; }), { size: 11.5 });

  // ── 6. 업체에 확인할 것 ──
  doc.add(); doc.sect = '업체에 확인할 것'; onStep && onStep('확인할 것');
  doc.h1('업체에 확인할 것', '협의 때 하나씩 답을 받아 아래 줄에 적어 두세요. 견적서·계약서에도 같은 내용이 들어가야 합니다.');
  const qs = [];
  (sia.ask || '').split('\n').map((l) => l.trim().replace(/^[·•\-*\d.)]+\s*/, '')).filter(Boolean).forEach((l) => qs.push(['우리 질문', l]));
  qs.push(['일정', `착공 ${fd(E.d2n(state.buildStart))}, 완공 ${fd(E.d2n(state.deadline))}(이사 ${fd(E.d2n(state.moveDate))}) 일정이 가능한가요? 어려운 공정이 있으면 알려 주세요.`]);
  const pend = D.decisions.filter((d) => !confirmed(d.id));
  if (pend.length) qs.push(['검토 중', `아직 정하지 않은 ${pend.length}개 항목의 추천과 비용 차이를 알려 주세요.\n${pend.map((d) => `${d.title.split(' (')[0]}(지금 생각: ${short(optOf(d).label)})`).join(', ')}`, Math.min(6, 2 + Math.ceil(pend.length / 3))]);
  const unpicked = mlist.filter((m) => (m.st || 'none') === 'none');
  if (unpicked.length) qs.push(['자재', `골라야 할 자재의 추천 제품과 샘플을 보여 주세요(괄호 안은 고를 기한).\n${unpicked.map((m) => `${m.name}(${fd(m.due)})`).join(', ')}`, 3]);
  ASK_STD.forEach((t) => qs.push(['견적·계약', t]));
  qs.forEach(([k, t, nl], i) => { doc.need(78); g = doc.g; g.font = font(11, 800); g.fillStyle = BRAND; g.fillText(`${i + 1}`, M.l, doc.y + 29); g.font = font(10, 700); g.fillStyle = MUT; g.fillText(k, M.l + 22, doc.y + 12); doc.y += 17;
    const [first, ...rest] = t.split('\n'); doc.para(first, { size: 12.5, x: M.l + 22, w: CW - 22, weight: 650, after: 0 }); if (rest.length) doc.para(rest.join(' '), { size: 11.5, x: M.l + 22, w: CW - 22, color: INK2, after: 0 });
    for (let j = 0; j < (nl || 1); j++) { doc.need(26); g = doc.g; if (!j) { g.font = font(10.5); g.fillStyle = '#b0b8c1'; g.fillText('답변', M.l + 22, doc.y + 18); } g.fillStyle = '#d5dae0'; g.fillRect(M.l + 52, doc.y + 20, CW - 52, 0.8); doc.y += 24; } doc.y += 10; });

  const pages = await doc.done(); onStep && onStep('PDF로 묶는 중');
  return { pages, title: `${U.complex || ''} ${U.dong || ''} 인테리어 시안 ${ver}차`, ver };
}

// 쪽 그림 → PDF 파일(Blob)
export async function toPdf(res, author) {
  const pages = await Promise.all(res.pages.map(async (p) => ({ jpeg: new Uint8Array(await p.blob.arrayBuffer()), w: p.w, h: p.h })));
  return new Blob([window.PDFW.makePdf(pages, { title: res.title, author: author || '' })], { type: 'application/pdf' });
}

// ── 디자인 제안서(3안 비교) ──
async function imgSrc(u) { try { const im = new Image(); im.src = u; await im.decode(); return im; } catch (e) { return null; } }
const shotImg = async (env, K, key) => { const s = env.kShot(K, key); return s.ph ? img(env.PH, s.ph) : imgSrc(s.src); };
function swatches(doc, pal, x, y, w) { const g = doc.g, n = pal.length, sw = Math.min(110, (w - (n - 1) * 8) / n);
  pal.forEach(([name, c], i) => { const xx = x + i * (sw + 8); rr(g, xx, y, sw, 30, 6); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.stroke(); g.font = font(9.5, 600); g.fillStyle = INK2; g.fillText(wrap(g, name, sw)[0], xx, y + 44); }); return 52; }
export async function buildProposal(env, onStep) {
  const { state, D, E, C, fd, range, K: KS } = env, U = D.unit || {}, today = new Date(), ds = `${today.getFullYear()}.${today.getMonth() + 1}.${today.getDate()}`, sia = state.siaan || {}, contact = (sia.contact || env.ME || '').trim();
  try { await Promise.race([document.fonts.load(`700 16px "Pretendard Variable"`), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* 기본 글꼴 */ }
  const doc = new Doc(`${U.complex || ''} ${U.dong || ''} · 디자인 제안서(3안)`, `${ds} 작성${contact ? ' · 문의 ' + contact : ''} · 렌더 색·질감은 샘플창고 제품 사진 기준 참고용, 실물 샘플로 최종 확인`, (n) => onStep && onStep(`${n}쪽 완성`));
  const calc = Object.fromEntries(KS.map((K) => [K.id, env.kCalc(K)])), spec = (K, key) => (K.specs.find((r) => r[0] === key) || [])[2] || '-';
  onStep && onStep('렌더 사진 불러오는 중');
  const heroes = await Promise.all(KS.map((K) => shotImg(env, K, K.views[0].key)));
  // 1. 표지
  let g = doc.g; g.font = font(11.5, 800); g.fillStyle = BRAND; g.fillText('INTERIOR DESIGN PROPOSAL', M.l, doc.y + 10); doc.y += 26;
  g.font = font(30, 800); g.fillStyle = INK; g.fillText('우리집 디자인 제안서', M.l, doc.y + 30); g.fillText('세 가지 안', M.l, doc.y + 70); doc.y += 88;
  doc.para([`${U.complex || ''} ${U.dong || ''}`, U.type, U.exclusive && `전용 ${U.exclusive}㎡`, `공사 ${fd(E.d2n(state.buildStart))} ~ ${fd(E.d2n(state.deadline))}`, `이사 ${fd(E.d2n(state.moveDate))}`].filter(Boolean).join(' · '), { size: 12.5, color: INK2, after: 14 });
  KS.forEach((K, i) => { doc.need(190); const y = doc.y, w = 250; doc.pic(heroes[i], M.l, y, w, 168, 10); g = doc.g; const x = M.l + w + 18, tw = CW - w - 18;
    g.font = font(17, 800); g.fillStyle = INK; g.fillText(K.title, x, y + 20); doc.y = y + 30; doc.para(K.tagline, { size: 12, x, w: tw, color: INK2, after: 6 });
    swatches(doc, K.palette, x, doc.y, tw); doc.y += 56; g = doc.g; g.font = font(11.5, 700); g.fillStyle = INK; g.fillText(`예상 ${range(calc[K.id].B2.totalLo, calc[K.id].B2.totalHi)}원 · 완공 ${fd(calc[K.id].S2.end)}`, x, doc.y + 10);
    doc.y = y + 186; });
  doc.para('세 안 모두 같은 평면(107동 104타입)에 가구 배치·마감재·조명·욕실·주방까지 정해 두었습니다. 마음에 드는 안을 기준으로, 또는 안별로 공정별 상세 견적을 부탁드립니다. 렌더는 샘플창고 실제 제품 사진으로 만든 재질을 써서 물리 기반 빛 계산(Blender Cycles)으로 만든 참고 이미지입니다.', { size: 12, color: INK2 });
  // 2. 한눈 비교
  doc.add(); doc.sect = '3안 비교'; onStep && onStep('비교표');
  doc.h1('세 안 한눈에 비교', '같은 집, 다른 방향. 금액은 결정 항목 기준 예상 범위(예비비 10% 포함)입니다.');
  { const y = doc.y, cw = (CW - 110) / 3; g = doc.g; KS.forEach((K, i) => { const x = M.l + 110 + i * cw; g.font = font(13, 800); g.fillStyle = INK; g.fillText(`${K.id}안 ${K.name}`, x, y + 14); swatches(doc, K.palette.slice(0, 4), x, y + 24, cw - 10); }); doc.y = y + 86; }
  const row = (lab, f) => [{ t: lab, bold: true, color: INK2 }, ...KS.map((K) => f(K))];
  doc.table([{ t: '항목', w: 0.16 }, ...KS.map((K) => ({ t: `${K.id}안`, w: 0.28 }))], [
    row('콘셉트', (K) => K.tagline), row('공간 활용', (K) => K.layout[0]), row('바닥', (K) => spec(K, '바닥')), row('벽·천장', (K) => spec(K, '벽·천장')), row('포인트 벽', (K) => spec(K, '포인트 벽')),
    row('문·몰딩', (K) => `${spec(K, '문·문틀')} / ${spec(K, '몰딩')}`), row('주방', (K) => spec(K, '주방')), row('욕실', (K) => `${spec(K, '욕실')} · ${spec(K, '욕실 도기·수전')}`), row('조명', (K) => spec(K, '조명')),
    row('에어컨·수납', (K) => `${spec(K, '에어컨')} / ${spec(K, '수납')}`), row('발코니', (K) => spec(K, '발코니·다용도실')),
    row('예상 비용', (K) => ({ t: `${range(calc[K.id].B2.totalLo, calc[K.id].B2.totalHi)}원`, bold: true })), row('완공 예정', (K) => ({ t: `${fd(calc[K.id].S2.end)} (${calc[K.id].S2.margin >= 0 ? `여유 ${calc[K.id].S2.margin}일` : `${-calc[K.id].S2.margin}일 초과`})`, bold: true })),
  ], { size: 10.5 });
  // 3. 안마다
  for (const [i, K] of KS.entries()) {
    onStep && onStep(`${K.id}안`);
    doc.add(); doc.sect = K.title; g = doc.g;
    g.font = font(11.5, 800); g.fillStyle = BRAND; g.fillText(`${K.id}안`, M.l, doc.y + 10); doc.y += 18; doc.h1(K.title, K.tagline);
    doc.pic(heroes[i], M.l, doc.y, CW, 400, 12); doc.y += 406; g = doc.g; g.font = font(10.5); g.fillStyle = MUT; g.fillText(K.views[0].label + ' — 실사 렌더', M.l, doc.y + 10); doc.y += 22;
    doc.y += swatches(doc, K.palette, M.l, doc.y, CW) + 6;
    doc.para(K.story, { size: 12.5, after: 10 });
    { const y0 = doc.y, half = (CW - 20) / 2; doc.h2('트렌드 근거', 80); K.trends.forEach((t) => doc.para('· ' + t, { size: 11.5, w: half, after: 1 })); const y1 = doc.y; doc.y = y0;
      g = doc.g; g.font = font(14.5, 750); g.fillStyle = INK; g.fillText('공간 쓰는 법', M.l + half + 20, doc.y + 15); doc.y += 26; K.layout.forEach((t) => doc.para('· ' + t, { size: 11.5, x: M.l + half + 20, w: half, after: 1 })); doc.y = Math.max(doc.y, y1) + 6; }
    { const c = calc[K.id]; doc.need(56); g = doc.g; [[`예상 비용(예비비 포함)`, `${range(c.B2.totalLo, c.B2.totalHi)}원`], ['완공 예정', `${fd(c.S2.end)} · ${c.S2.margin >= 0 ? `기한까지 여유 ${c.S2.margin}일` : `${-c.S2.margin}일 초과`}`]].forEach(([k, v], j) => { const x = M.l + j * (CW / 2 + 5), w = CW / 2 - 5; rr(g, x, doc.y, w, 48, 10); g.fillStyle = SOFT; g.fill(); g.font = font(10.5, 600); g.fillStyle = MUT; g.fillText(k, x + 12, doc.y + 18); g.font = font(14, 800); g.fillStyle = INK; g.fillText(v, x + 12, doc.y + 38); }); doc.y += 58; }
    // 렌더 모음
    doc.add(); doc.sect = K.title; doc.h1(`${K.id}안 장면`, '방마다 물리 기반 빛 계산으로 만든 렌더입니다. 바닥·벽·필름은 실제 제품 사진에서 만든 재질, 타일은 사양(크기·색·광택) 기준입니다.');
    const rest = K.views.slice(1), ims = await Promise.all(rest.map((v) => shotImg(env, K, v.key))), w2 = (CW - 14) / 2, h2 = Math.round(w2 * 2 / 3);
    rest.forEach((v, j) => { if (j % 2 === 0) doc.need(h2 + 30); const x = M.l + (j % 2) * (w2 + 14), y = doc.y; doc.pic(ims[j], x, y, w2, h2, 10); g = doc.g; g.font = font(10.5, 600); g.fillStyle = INK2; g.fillText(v.label, x, y + h2 + 14); if (j % 2 === 1 || j === rest.length - 1) doc.y += h2 + 26; });
    // 사양·제품·배치
    doc.add(); doc.sect = K.title; doc.h1(`${K.id}안 결정·사양`, '결정이 필요한 항목 전부입니다. 제품 품번은 샘플창고 기준이고, 타일·도기·수전은 사양으로 적었으니 업체 샘플로 골라 주세요.');
    doc.table([{ t: '항목', w: 0.17 }, { t: '선택', w: 0.2 }, { t: '사양·제품', w: 0.63 }], K.specs.map(([a, b, c]) => [{ t: a, bold: true }, b || '-', c]), { size: 10.5 });
    doc.h2('가구 배치', 330);
    { const items = K.items.map((it, j) => Object.assign({ id: K.id + j }, it)), pcs = C.wallPieces(D.rooms, D.openings, 2300), DOORS = C.doors(D.rooms, D.openings), ext = C.bbox(D.rooms.flatMap((r) => r.pts).concat(DOORS.flatMap((d) => d.zone)));
      const avail = Math.min(320, doc.bottom - doc.y - 10), k = Math.min(CW / (ext.x1 - ext.x0), avail / (ext.y1 - ext.y0)), ox = M.l + (CW - (ext.x1 - ext.x0) * k) / 2, oy = doc.y;
      g = doc.g; g.save(); drawPlan(g, { C, rooms: D.rooms, openings: D.openings, pieces: pcs, doors: DOORS, items, bx: ext, k, ox, oy, detail: 'full', font: 8 }); g.restore(); doc.y = oy + (ext.y1 - ext.y0) * k + 10; }
  }
  // 4. 요청
  doc.add(); doc.sect = '업체에 요청드리는 것'; onStep && onStep('요청 사항');
  doc.h1('업체에 요청드리는 것', '아래 순서로 견적과 의견을 받고 싶습니다. 답을 적을 줄을 남겨 두었습니다.');
  ['세 안 각각(또는 추천하시는 한 안) 기준으로 공정별 상세 견적(항목·수량·단가)을 부탁드립니다.', '안마다 공사 기간과 착공 ' + fd(E.d2n(state.buildStart)) + ' · 완공 ' + fd(E.d2n(state.deadline)) + ' 일정이 가능한지 알려 주세요.', '적힌 제품(품번)으로 시공할 때와 같은 급 대체품을 쓸 때의 차이, 대체 시에는 미리 협의 부탁드립니다.',
    '타일·도기·수전·조명은 사양을 적었습니다. 추천 제품과 샘플을 보여 주세요.', '렌더의 색·질감은 참고용입니다. 바닥·벽지·필름은 실물 샘플로 최종 확인하겠습니다.', '예산을 줄이거나 공기를 당길 수 있는 대안(예: B안 문 필름 리폼, 조명 단순화)도 제안해 주세요.', '하자 보수 기간·범위, 추가 공사 합의 방식(서면), 대금 지급 단계를 견적서에 함께 적어 주세요.']
    .forEach((t, i) => { doc.need(70); g = doc.g; g.font = font(11, 800); g.fillStyle = BRAND; g.fillText(`${i + 1}`, M.l, doc.y + 15); doc.para(t, { size: 12.5, x: M.l + 22, w: CW - 22, weight: 650, after: 0 }); for (let j = 0; j < 2; j++) { g = doc.g; g.fillStyle = '#d5dae0'; g.fillRect(M.l + 22, doc.y + 20, CW - 22, 0.8); doc.y += 24; } doc.y += 8; });
  const pages = await doc.done(); onStep && onStep('PDF로 묶는 중');
  return { pages, title: `${U.complex || ''} ${U.dong || ''} 디자인 제안서(3안)` };
}
