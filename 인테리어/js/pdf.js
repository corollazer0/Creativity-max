/* 아주 작은 PDF 작성기 — 쪽마다 JPEG 한 장을 A4에 꽉 채워 넣는다(외부 라이브러리 없이, 브라우저·node 공용)
   pages: [{ jpeg: Uint8Array, w, h }], opts: { title, author } → Uint8Array(PDF) */
(function (root) {
  'use strict';
  const A4 = [595.28, 841.89]; // pt
  const enc = (s) => new TextEncoder().encode(s);
  // PDF 문자열은 UTF-16BE(+BOM) 16진수로 넣으면 한글 제목도 깨지지 않는다
  const hexText = (s) => { let h = 'FEFF'; for (const ch of String(s)) { const c = ch.codePointAt(0); if (c > 0xffff) { const v = c - 0x10000; h += (0xd800 + (v >> 10)).toString(16).padStart(4, '0') + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, '0'); } else h += c.toString(16).padStart(4, '0'); } return `<${h.toUpperCase()}>`; };
  function makePdf(pages, opts) {
    opts = opts || {};
    const chunks = [], offs = [], push = (b) => { chunks.push(b); size += b.length; };
    let size = 0;
    const obj = (n, body, stream) => { offs[n] = size; push(enc(`${n} 0 obj\n${body}\n`)); if (stream) { push(enc('stream\n')); push(stream); push(enc('\nendstream\n')); } push(enc('endobj\n')); };
    push(enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
    const n = pages.length, pageNo = (i) => 4 + i * 3; // 1 카탈로그, 2 쪽 목록, 3 정보, 그다음 쪽마다 [쪽, 내용, 그림]
    obj(1, '<< /Type /Catalog /Pages 2 0 R /PageMode /UseNone >>');
    obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageNo(i)} 0 R`).join(' ')}] /Count ${n} >>`);
    const d = new Date(), p2 = (x) => String(x).padStart(2, '0');
    obj(3, `<< /Title ${hexText(opts.title || '')} /Author ${hexText(opts.author || '')} /Creator ${hexText('우리집 인테리어 PM')} /CreationDate (D:${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}) >>`);
    pages.forEach((pg, i) => {
      const k = pageNo(i), content = enc(`q ${A4[0]} 0 0 ${A4[1]} 0 0 cm /Im0 Do Q`);
      obj(k, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /XObject << /Im0 ${k + 2} 0 R >> >> /Contents ${k + 1} 0 R >>`);
      obj(k + 1, `<< /Length ${content.length} >>`, content);
      obj(k + 2, `<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpeg.length} >>`, pg.jpeg);
    });
    const total = 4 + n * 3, xref = size;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) x += `${String(offs[i]).padStart(10, '0')} 00000 n \n`;
    push(enc(x + `trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
    const out = new Uint8Array(size); let o = 0; chunks.forEach((c) => { out.set(c, o); o += c.length; }); return out;
  }
  const api = { makePdf, A4 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PDFW = api;
})(typeof self !== 'undefined' ? self : this);
