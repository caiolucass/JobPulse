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

import { checkResumeAts } from '../frontend/src/domain/pdf/atsCheck.js';
import { cleanInline, parseResumeBlocks } from '../frontend/src/domain/pdf/resumeText.js';
import { escapeLatex, renderResumeLatex } from '../frontend/src/domain/pdf/resumeLatex.js';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { motorLatex, saveResume } from '../kit/career-ops.mjs';

// Currículo fictício e genérico, só para teste.
const CURRICULO = [
  '# Ana Exemplo',
  'ana.exemplo@exemplo.com | +55 11 90000-0000 | linkedin.com/in/ana-exemplo | github.com/ana-exemplo',
  '',
  '## Resumo profissional',
  'Desenvolvedora backend com experiência em Java, Spring Boot e PostgreSQL em produção.',
  '',
  '## Competências técnicas',
  '- Java, Spring Boot, PostgreSQL, Docker, testes automatizados',
  '',
  '## Experiência profissional',
  '### Empresa Exemplo | Desenvolvedora Backend',
  '**jan 2022 - atual**',
  '- Reduziu o tempo de resposta em 30% otimizando consultas SQL e índices no PostgreSQL.',
  '- Publicou o [projeto exemplo](https://exemplo.com/projeto) com testes e integração contínua.',
  '',
  '## Formação acadêmica',
  '- Universidade Exemplo - Ciência da Computação (2018)',
].join('\n');

/** Extrai como um ATS: lê o fluxo de conteúdo na ordem e traduz pelo ToUnicode. */
function extractText(pdf) {
  const text = txt(pdf);
  const unicode = new Map(
    [...text.matchAll(/<00([0-9A-F]{2})> <([0-9A-F]{4})>/g)].map((m) => [parseInt(m[1], 16), parseInt(m[2], 16)]),
  );
  const lines = [];
  for (const stream of text.matchAll(/stream\n([\s\S]*?)\nendstream/g)) {
    if (!stream[1].includes(' Tj')) continue;
    for (const shown of stream[1].matchAll(/\(((?:\\.|[^()\\])*)\) Tj/g)) {
      const codes = [];
      for (let i = 0; i < shown[1].length; i++) {
        if (shown[1][i] !== '\\') codes.push(shown[1].charCodeAt(i));
        else if (/[0-7]/.test(shown[1][i + 1])) { codes.push(parseInt(shown[1].slice(i + 1, i + 4), 8)); i += 3; }
        else codes.push(shown[1].charCodeAt(++i));
      }
      lines.push(codes.map((code) => String.fromCodePoint(unicode.get(code) ?? code)).join(''));
    }
  }
  return lines.join('\n');
}

test('P5 extração ATS: texto completo, na ordem de leitura, com acento e link visível', () => {
  const pdf = renderResumePdf(CURRICULO, { title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo' });
  const extracted = extractText(pdf);
  const order = ['Ana Exemplo', 'ana.exemplo@exemplo.com', 'Resumo profissional', 'Competências técnicas',
    'Experiência profissional', 'Empresa Exemplo | Desenvolvedora Backend', 'jan 2022 - atual',
    'Reduziu o tempo de resposta em 30%', 'projeto exemplo (https://exemplo.com/projeto)',
    'Formação acadêmica', 'Universidade Exemplo'].map((part) => extracted.indexOf(part));
  assert.ok(order.every((index) => index >= 0), extracted);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(!extracted.includes('**') && !extracted.includes(']('));
  const raw = txt(pdf);
  assert.match(raw, /\/ToUnicode \d+ 0 R/);
  assert.match(raw, /\/Subtype \/XML/);
  assert.match(raw, /pdf:Keywords/);
  for (const uri of ['mailto:ana.exemplo@exemplo.com', 'https://www.linkedin.com/in/ana-exemplo', 'https://exemplo.com/projeto'])
    assert.ok(raw.includes(`(${uri})`) || raw.includes(uri.replace('www.', '')), uri);
});

test('P6 tabela, imagem e HTML viram texto; nada de barra ou marcação no PDF', () => {
  const extracted = extractText(renderResumePdf(
    '# Ana Exemplo\n\n| Tecnologia | Nível |\n|---|---|\n| Java | Avançado |\n\n![Foto da Ana](foto.png)\n\n<p>Texto <b>importante</b></p>',
  ));
  assert.match(extracted, /Tecnologia · Nível/);
  assert.match(extracted, /Java · Avançado/);
  assert.match(extracted, /Foto da Ana/);
  assert.match(extracted, /Texto importante/);
  assert.ok(!extracted.includes('|') && !extracted.includes('<'));
  // Tag quebrada no meio não se recompõe: sobra só texto, sem "<script" nem "<".
  assert.equal(cleanInline('<scr<script>ipt>alert(1)'), 'iptalert(1)');
  assert.equal(cleanInline('<<b>b>texto'), 'texto');
  assert.equal(cleanInline('<p>Texto <b>importante</b></p>'), 'Texto importante');
});

test('P7 conferência ATS aprova o padrão e aponta a lacuna sem inventar', () => {
  assert.deepEqual(checkResumeAts(CURRICULO), { aprovado: true, problemas: [], avisos: [] });
  const fraco = checkResumeAts('# Ana Exemplo\n\n## Minha jornada\nTrabalhei com Java.');
  assert.equal(fraco.aprovado, false);
  assert.ok(fraco.problemas.some((p) => p.includes('contato')));
  assert.ok(fraco.problemas.some((p) => p.includes('experiência')));
  assert.ok(fraco.avisos.some((a) => a.includes('Minha jornada')));
});

test('P8 LaTeX: coluna única, sem tabela, escape, metadados e URL visível', () => {
  const tex = renderResumeLatex(CURRICULO + '\n- Custo de 100% & lucro $ alto_em #tag', {
    title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo',
  });
  assert.match(tex, /\\documentclass\[11pt,a4paper\]\{article\}/);
  assert.match(tex, /\\pdfgentounicode=1/);
  assert.match(tex, /pdftitle=\{Currículo de Ana Exemplo\}/);
  assert.ok(!/tabular|multicol|includegraphics/.test(tex));
  assert.match(tex, /\\cvsection\{Experiência profissional\}/);
  assert.match(tex, /\\href\{https:\/\/exemplo\.com\/projeto\}/);
  assert.match(tex, /100\\% \\& lucro \\\$ alto\\_em \\#tag/);
  assert.equal(escapeLatex('a\\b{c}'), 'a\\textbackslash{}b\\{c\\}');
});

function kitFake({ comMotor = false } = {}) {
  const home = mkdtempSync(join(tmpdir(), 'radar-home-'));
  const dados = mkdtempSync(join(tmpdir(), 'radar-dados-'));
  mkdirSync(join(home, 'modes'));
  writeFileSync(join(home, 'AGENTS.md'), '# fake');
  writeFileSync(join(home, 'package.json'), '{"version":"0.0.0"}');
  mkdirSync(join(home, 'node_modules'));
  writeFileSync(join(dados, 'cv.md'), CURRICULO);
  writeFileSync(join(home, 'verify-cv-facts.mjs'), 'process.exit(0);\n');
  if (comMotor) {
    // Motor falso do career-ops: grava um PDF qualquer no destino e registra os argumentos.
    writeFileSync(join(home, 'generate-latex.mjs'),
      "import { writeFileSync } from 'node:fs';\nwriteFileSync(process.argv[3], '%PDF-falso');\nwriteFileSync(process.argv[3] + '.args', process.argv.slice(2).join(' '));\n");
  }
  return { home, dados };
}

test('P9 kit LaTeX sem motor: entrega .tex + PDF padrão com aviso, fatos conferidos', async () => {
  const cfg = kitFake();
  const antes = process.env.PATH;
  process.env.PATH = '';
  try {
    assert.equal(motorLatex(cfg), null);
    const r = await saveResume(cfg, { empresa: 'Empresa Exemplo', cargo: 'Backend', markdown: CURRICULO, formato: 'latex' });
    assert.equal(r.formatoUsado, 'pdf');
    assert.match(r.aviso, /motor LaTeX/);
    assert.equal(r.fatos, 'ok');
    assert.equal(r.ats.aprovado, true);
    assert.ok(existsSync(join(cfg.dados, r.latex)));
    assert.match(readFileSync(join(cfg.dados, r.arquivo), 'latin1'), /^%PDF-1\.7/);
  } finally { process.env.PATH = antes; }
});

test('P10 kit LaTeX com motor do career-ops: compila por ele, sem desligar a trava de fatos', async () => {
  const cfg = kitFake({ comMotor: true });
  assert.equal(motorLatex(cfg), 'career-ops');
  const r = await saveResume(cfg, { empresa: 'Empresa Exemplo', cargo: 'Backend', markdown: CURRICULO, formato: 'latex' });
  assert.equal(r.formatoUsado, 'latex');
  assert.equal(r.aviso, undefined);
  assert.equal(readFileSync(join(cfg.dados, r.arquivo), 'utf8'), '%PDF-falso');
  const args = readFileSync(join(cfg.dados, r.arquivo) + '.args', 'utf8');
  assert.match(args, /--compile-only/);
  assert.ok(!args.includes('--skip-fact-check'));
  assert.ok(readdirSync(join(cfg.dados, 'output', 'radar')).some((n) => n.endsWith('.tex')));
});

test('P11 kit entrega os bytes do PDF compilado para o app baixar', async () => {
  const cfg = kitFake({ comMotor: true });
  const r = await saveResume(cfg, { empresa: 'Empresa Exemplo', cargo: 'Backend', markdown: CURRICULO, formato: 'latex', entregar: true });
  assert.equal(r.formatoUsado, 'latex');
  assert.equal(Buffer.from(r.pdfBase64, 'base64').toString('utf8'), '%PDF-falso');
});

test('P13 currículo duplicado no Markdown sai uma vez só no PDF e no LaTeX', () => {
  const duplicado = CURRICULO + '\n\n' + CURRICULO;
  const conta = (texto, trecho) => texto.split(trecho).length - 1;
  const pdfText = extractText(renderResumePdf(duplicado, { title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo' }));
  for (const trecho of ['Ana Exemplo', 'Resumo profissional', 'Experiência profissional', 'Formação acadêmica',
    'Reduziu o tempo de resposta em 30%'])
    assert.equal(conta(pdfText, trecho), 1, trecho + '\n' + pdfText);
  const tex = renderResumeLatex(duplicado, { title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo' });
  for (const trecho of ['\\cvsection{Resumo profissional}', '\\cvsection{Experiência profissional}',
    '\\cvsection{Formação acadêmica}', 'Reduziu o tempo de resposta em 30\\%'])
    assert.equal(conta(tex, trecho), 1, trecho);
});

test('P12 sem seção de destaques para a vaga no PDF nem no LaTeX', () => {
  const markdown = CURRICULO + '\n\n## Destaques para esta vaga\n\nJava · Spring Boot\n\n## Idiomas\n\n- Português nativo';
  const pdfText = extractText(renderResumePdf(markdown, { title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo' }));
  assert.ok(!pdfText.includes('Destaques para esta vaga'), pdfText);
  assert.ok(pdfText.includes('Idiomas') && pdfText.includes('Português nativo'), pdfText);
  const tex = renderResumeLatex(markdown, { title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo' });
  assert.ok(!tex.includes('Destaques para esta vaga'), tex);
  assert.ok(tex.includes('Idiomas') && tex.includes('Português nativo'), tex);
});

test('P14 mesmo emprego com períodos diferentes não some do PDF nem do LaTeX', () => {
  const markdown = [
    '# Ana Exemplo', '',
    '## Experiência profissional',
    '### Empresa Exemplo | Desenvolvedora Backend',
    '**2020 - 2022**',
    '- Reduziu o tempo de resposta em 30% otimizando consultas SQL e índices no PostgreSQL.', '',
    '### Empresa Exemplo | Desenvolvedora Backend',
    '**2022 - atual**',
    '- Liderou a migração dos serviços de pagamento para microsserviços em Spring Boot.',
  ].join('\n');
  const blocks = parseResumeBlocks(markdown);
  assert.equal(blocks.filter(({ kind }) => kind === 'entry').length, 2);
  assert.deepEqual(
    blocks.filter(({ kind, text }) => kind === 'paragraph' && text.includes(' - ')).map(({ text }) => text),
    ['**2020 - 2022**', '**2022 - atual**'],
  );
  const tex = renderResumeLatex(markdown, { title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo' });
  assert.equal(tex.split('Empresa Exemplo').length - 1, 2, tex);
  assert.ok(tex.includes('2020 - 2022') && tex.includes('2022 - atual'), tex);
  const pdfText = extractText(renderResumePdf(markdown, { title: 'Currículo de Ana Exemplo', author: 'Ana Exemplo' }));
  assert.equal(pdfText.split('Empresa Exemplo').length - 1, 2, pdfText);
  // Duplicata contígua verdadeira e bloco idêntico colado de novo somem.
  const contigua = markdown.replace('**2020 - 2022**', '### Empresa Exemplo | Desenvolvedora Backend\n**2020 - 2022**');
  assert.equal(parseResumeBlocks(contigua).filter(({ kind }) => kind === 'entry').length, 2);
  const bloco = '### Empresa Exemplo | Desenvolvedora Backend\n**2020 - 2022**\n- Reduziu o tempo de resposta em 30% otimizando consultas SQL e índices no PostgreSQL.';
  const repetido = '# Ana Exemplo\n\n## Experiência profissional\n' + bloco + '\n\n' + bloco;
  const repetidos = parseResumeBlocks(repetido);
  assert.equal(repetidos.filter(({ kind }) => kind === 'entry').length, 1);
  assert.equal(repetidos.filter(({ text }) => text.includes('2020 - 2022')).length, 1);
});
