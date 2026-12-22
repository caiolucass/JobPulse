import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderResumePdf } from '../frontend/src/domain/pdf/resumePdf.js';
import { encodeWinAnsi } from '../frontend/src/domain/pdf/winAnsi.js';

const txt = (b) => Buffer.from(b).toString('latin1');
test('P1 PDF válido, com fonte padrão e texto selecionável', () => {
  const t = txt(renderResumePdf('# Ana\n\n## Experiência\n- Reduziu **30%** (custo)\\fim', { title: 'Currículo', author: 'Ana' }));
  assert.match(t, /^%PDF-1\.7/); assert.match(t, /%%EOF\n$/); assert.match(t, /Experi\\352ncia/); assert.match(t, /\\\(custo\\\)\\\\fim/); assert.ok(!t.includes('**'));
  const x = +/startxref\n(\d+)/.exec(t)[1]; assert.equal(t.slice(x, x + 4), 'xref');
  for (const [i, m] of [...t.matchAll(/^(\d{10}) 00000 n/gm)].entries()) assert.ok(t.slice(+m[1]).startsWith(`${i + 1} 0 obj`));
});
test('P2 texto hostil não vira comando do PDF', () => {
  const t = txt(renderResumePdf('x) Tj ET /JavaScript (app.alert(1)) endstream'));
  assert.match(t, /x\\\) Tj ET/); assert.ok(!/\/OpenAction|\/AA/.test(t));
});
test('P3 currículo longo vira várias páginas; palavra gigante quebra', () => {
  const t = txt(renderResumePdf('- item com texto\n'.repeat(200) + 'x'.repeat(3000)));
  assert.ok(+/\/Count (\d+)/.exec(t)[1] >= 4);
});
test('P4 caracteres fora da fonte são simplificados', () => { assert.deepEqual(encodeWinAnsi('→ 😀ā'), [...Buffer.from('-> a')]); });
