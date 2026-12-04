// 실행: node tests/pdf.test.js — PDF 구조(xref 위치, 쪽 수, 그림 길이) 검사
const assert = require('assert');
const P = require('../js/pdf.js');
const fake = (n) => { const u = new Uint8Array(n); u[0] = 0xff; u[1] = 0xd8; u[n - 2] = 0xff; u[n - 1] = 0xd9; for (let i = 2; i < n - 2; i++) u[i] = (i * 7) & 0xff; return u; };
const pdf = P.makePdf([{ jpeg: fake(500), w: 100, h: 141 }, { jpeg: fake(900), w: 200, h: 283 }], { title: '우리집 시안 😀', author: '나' });
const bin = Buffer.from(pdf).toString('latin1');
assert(bin.startsWith('%PDF-1.4'));
const sx = +bin.match(/startxref\n(\d+)\n%%EOF\n$/)[1]; assert(bin.slice(sx).startsWith('xref\n0 10\n'), 'startxref가 xref를 가리킴');
const rows = bin.slice(sx).split('\n').slice(3, 12);
rows.forEach((r, i) => { const off = +r.slice(0, 10); assert(bin.slice(off).startsWith(`${i + 1} 0 obj`), `${i + 1}번 객체 위치`); });
assert(/\/Count 2/.test(bin) && /\/Kids \[4 0 R 7 0 R\]/.test(bin));
assert(/\/Width 200 \/Height 283 .*\/Length 900/.test(bin), '그림 크기·길이');
const s = bin.indexOf('stream\n', bin.indexOf('/Length 900')) + 7; assert.strictEqual(bin.charCodeAt(s), 0xff); assert.strictEqual(bin.slice(s + 900, s + 910), '\nendstream');
assert(bin.includes('/Title <FEFFC6B0B9ACC9D10020C2DCC5480020D83DDE00>'), '한글·이모지 제목(UTF-16)');
console.log('pdf: 모든 테스트 통과');
