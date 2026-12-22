import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bytes, pdfDoMarkdown } from '../frontend/src/lib/pdf.js';

const txt = (b) => Buffer.from(b).toString('latin1');
test('P1 PDF válido, com fonte padrão e texto selecionável', () => {
  const t = txt(pdfDoMarkdown('# Ana\n\n## Experiência\n- Reduziu **30%** (custo)\\fim', { titulo: 'Currículo', autor: 'Ana' }));
  assert.match(t, /^%PDF-1\.7/); assert.match(t, /%%EOF\n$/); assert.match(t, /Experi\\352ncia/); assert.match(t, /\\\(custo\\\)\\\\fim/); assert.ok(!t.includes('**'));
  const x = +/startxref\n(\d+)/.exec(t)[1]; assert.equal(t.slice(x, x + 4), 'xref');
  for (const [i, m] of [...t.matchAll(/^(\d{10}) 00000 n/gm)].entries()) assert.ok(t.slice(+m[1]).startsWith(`${i + 1} 0 obj`));
});
test('P2 texto hostil não vira comando do PDF', () => {
  const t = txt(pdfDoMarkdown('x) Tj ET /JavaScript (app.alert(1)) endstream'));
  assert.match(t, /x\\\) Tj ET/); assert.ok(!/\/OpenAction|\/AA/.test(t));
});
test('P3 currículo longo vira várias páginas; palavra gigante quebra', () => {
  const t = txt(pdfDoMarkdown('- item com texto\n'.repeat(200) + 'x'.repeat(3000)));
  assert.ok(+/\/Count (\d+)/.exec(t)[1] >= 4);
});
test('P4 caracteres fora da fonte são simplificados', () => { assert.deepEqual(bytes('→ 😀ā'), [...Buffer.from('-> a')]); });
