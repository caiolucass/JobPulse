import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findUnsupportedClaims } from '../frontend/src/domain/matching.js';
import { analyzeOffline, prepareOffline, tailorResume } from '../frontend/src/domain/offline/offlineWriter.js';
import { formatResume, isSameResumeText, normalizeResumeFormatting } from '../frontend/src/domain/offline/resumeFormat.js';
import { parseResumeBlocks } from '../frontend/src/domain/pdf/resumeText.js';
import { classifySkills } from '../frontend/src/domain/offline/skillGap.js';
import { resumePrompt } from '../frontend/src/domain/prompts.js';
import { readResume } from '../frontend/src/domain/offline/resumeStructure.js';

const PDF_TEXT = `Ana Souza
Engenheira de Software
Recife, Pernambuco, Brasil
Resumo
Trabalho com sistemas de pagamento em
Java. Competências técnicas•
Linguagens: Java, Kotlin.• Mensageria: Kafka,
SQS.
Experiência
Banco Azul
Engenheira de software plena
janeiro de 2023 - Present (3 anos)
Page 1 of 2

Recife, Pernambuco, Brasil
• Organizei a festa do time.
• Migrei filas para Kafka, com 40% menos
atraso.
Loja Verde
Desenvolvedora
março de 2020 - janeiro de 2023 (2 anos 11 meses)
• APIs em Spring.
Contato
81999990000 (Mobile)
ana@exemplo.com
www.linkedin.com/in/ana-
souza-1
Principais competências
Java`;
const MARKDOWN = '# Ana Souza\n\nEngenheira\n\n## Experiência\n\n### Banco Azul\n\n**Plena**\njan/2023 – atual\n\nPagamentos.\n\n- Festa do time\n- Filas em Kafka\n\n## Projetos\n\n- Blog';
const profile = { cv: PDF_TEXT, tecs: 'Spring' };
const job = { cargo: 'Dev Java', empresa: 'Acme', descricao: 'Java e Kafka.\nMonitoramento com ferramentas como Datadog, Grafana ou Kibana.\nDocker.\nSerá um diferencial: Terraform.\n' + 'Mais detalhes da rotina. '.repeat(25) };

test('career-ops, sem chave: separa o texto do PDF do LinkedIn em partes', () => {
  const resume = readResume(PDF_TEXT);
  assert.equal(resume.name, 'Ana Souza');
  assert.deepEqual(resume.sections.map(({ kind }) => kind), ['summary', 'skills', 'experience', 'contact']);
  assert.deepEqual(resume.contact, ['ana@exemplo.com', '81999990000', 'www.linkedin.com/in/ana-souza-1']);
  const [bank, shop] = resume.sections[2].entries;
  assert.equal(bank.heading, 'Banco Azul | Engenheira de software plena');
  assert.deepEqual(bank.details, ['janeiro de 2023 - Present (3 anos)', 'Recife, Pernambuco, Brasil']);
  assert.deepEqual(bank.bullets, ['Organizei a festa do time.', 'Migrei filas para Kafka, com 40% menos atraso.']);
  assert.deepEqual(shop.bullets, ['APIs em Spring.']);
});
test('career-ops, sem chave: contato só com endereço verdadeiro', () => {
  assert.deepEqual(readResume('Ana\nhttps://falso-linkedin.com/in/ana https://mau.com/github.com/ana (github.com/ana).').contact, ['github.com/ana']);
});
test('career-ops, sem chave: o currículo sobe o que a vaga pede e não inventa nada', () => {
  for (const cv of [PDF_TEXT, MARKDOWN]) {
    const text = tailorResume(job, { cv, tecs: '' });
    assert.match(text, /^# Ana Souza/);
    assert.ok(text.indexOf('Kafka') < text.search(/festa/i));
    assert.deepEqual(findUnsupportedClaims(text, cv), []);
    assert.ok(!text.includes('Destaques para esta vaga'), text);
  }
  assert.match(tailorResume(job, { cv: MARKDOWN, tecs: '' }), /## Projetos\n\n- Blog/);
});
test('career-ops, sem chave: currículo base duplicado não duplica o currículo gerado', () => {
  const markdown = [
    '# Ana Exemplo', 'ana@exemplo.com | +55 11 90000-0000', '',
    '## Resumo profissional', 'Desenvolvedora backend com experiência em Java e Spring Boot em produção há anos.', '',
    '## Competências técnicas', '- Java, Spring Boot, PostgreSQL, Docker e testes automatizados em produção', '',
    '## Experiência profissional', '### Empresa Exemplo | Desenvolvedora Backend', '**jan 2022 - atual**',
    '- Reduziu o tempo de resposta em 30% otimizando consultas SQL no PostgreSQL.', '',
    '## Certificações', '- Certificação Exemplo de Java',
  ].join('\n');
  const plain = markdown.replace(/^#{1,3} /gm, '').replace(/\*\*/g, '');
  const conta = (texto, trecho) => texto.split(trecho).length - 1;
  // Como a importação deixava: organizado + separador + o mesmo texto puro colado no fim.
  for (const cv of [markdown + '\n\n---\n\n' + plain, markdown + '\n\n' + markdown, plain + '\n\n' + plain]) {
    const text = tailorResume(job, { cv, tecs: '' });
    for (const trecho of ['Ana Exemplo', 'ana@exemplo.com', '## Resumo profissional', '## Experiência profissional',
      '## Certificações', 'Reduziu o tempo de resposta em 30%'])
      assert.equal(conta(text, trecho), 1, trecho + '\n' + text);
  }
});

test('career-ops, sem chave: texto fora do padrão não se perde', () => {
  const text = tailorResume(job, { cv: 'Ana Souza\nExperiência\nFiz de tudo um pouco na Loja Verde', tecs: '' });
  assert.match(text, /Fiz de tudo um pouco na Loja Verde/);
  assert.doesNotThrow(() => tailorResume({ cargo: '', empresa: '', descricao: '' }, { cv: '', tecs: '' }));
});
test('career-ops, sem chave: cada requisito com prova, alternativas contam uma vez', () => {
  const { nota, requisitos, perguntas } = analyzeOffline(job, profile);
  assert.deepEqual(requisitos.map(({ item, status }) => [item, status]), [
    ['Java', 'atende'], ['Docker', 'falta'], ['Kafka', 'atende'], ['Datadog ou Grafana', 'falta'], ['Terraform (diferencial)', 'falta'],
  ]);
  assert.equal(requisitos[2].evidencia, 'Migrei filas para Kafka, com 40% menos atraso.');
  assert.equal(nota, 2.2);
  assert.match(perguntas[0], /Docker/);
});
test('career-ops, sem chave: avisos de empregador atual, outra linguagem e descrição curta', () => {
  const { nota, alertas } = analyzeOffline({ cargo: 'Dev Python', empresa: 'Banco Azul', descricao: 'Kafka' }, profile);
  assert.ok(nota <= 2);
  for (const warning of [/Python/, /empresa em que você trabalha/, /curta/, /career-ops, sem chave/]) assert.ok(alertas.some((text) => warning.test(text)), String(warning));
});
test('career-ops, sem chave: candidatura só com frases do currículo', () => {
  const { carta, confirmar } = prepareOffline(job, profile);
  assert.match(carta, /Banco Azul: Migrei filas para Kafka, com 40% menos atraso\./);
  assert.ok(confirmar.includes('Pretensão salarial'));
});

test('currículo: organiza o texto do PDF sem perder nem inventar palavra', () => {
  const text = formatResume(PDF_TEXT + '\nCertifications\nAcme Certified: Cloud\nFundamentals\nRedis para devs');
  assert.match(text, /^# Ana Souza\n\nEngenheira de Software\n/);
  assert.match(text, /## Resumo\n\nTrabalho com sistemas de pagamento em Java\.\n\n## Competências técnicas\n\n- Linguagens: Java, Kotlin\.\n- Mensageria: Kafka, SQS\./);
  assert.match(text, /### Banco Azul \| Engenheira de software plena\n\n\*\*janeiro de 2023 - atual \(3 anos\) · Recife, Pernambuco, Brasil\*\*/);
  assert.match(text, /- www\.linkedin\.com\/in\/ana-souza-1/);
  assert.match(text, /## Principais competências\n\n- Java\n/);
  assert.match(text, /## Certificações\n\n- Acme Certified: Cloud Fundamentals\n- Redis para devs$/);
  assert.equal(formatResume(text), text);
  assert.deepEqual(readResume(text).sections.find(({ kind }) => kind === 'experience').entries.map(({ bullets }) => bullets.length), [2, 1]);
  assert.equal(formatResume('Dev com 5 anos de Java'), 'Dev com 5 anos de Java');
  const partial = 'Ana\nExperiência\nlinha solta\noutra\nBanco\nDev\nmaio de 2020 - junho de 2021';
  assert.equal(formatResume(partial), partial);
});

test('currículo: importar o mesmo texto de novo é reconhecido, texto novo não', () => {
  const organized = formatResume(PDF_TEXT);
  assert.equal(isSameResumeText(organized, PDF_TEXT), true);
  assert.equal(isSameResumeText(organized, organized), true);
  assert.equal(isSameResumeText(organized, 'Outra pessoa com outra história e outros empregos bem diferentes. '.repeat(8)), false);
  assert.equal(isSameResumeText('', organized), false);
});

test('habilidades: já tem, dá para destacar e falta', () => {
  const cv = 'Ana\nDev\nCompetências\nJava\nExperiência\nBanco Azul\nDev\nmaio de 2020 - junho de 2021\n• Filas com Kafka e Twilio.';
  const wanted = {
    cargo: 'Dev Java',
    empresa: 'Acme',
    descricao: 'Kafka e Twilio.\nRedis.\nMonitoramento com ferramentas como Datadog, Grafana ou Kibana.\nSerá um diferencial: Terraform.',
  };
  const skills = classifySkills(wanted, { cv, tecs: 'Redis' });
  assert.deepEqual(skills.listed, ['Java']);
  assert.deepEqual(skills.supported, [
    { name: 'Kafka', isFromExperience: true, evidence: 'Filas com Kafka e Twilio.' },
    { name: 'Redis', isFromExperience: false, evidence: '' },
    { name: 'Twilio', isFromExperience: true, evidence: 'Filas com Kafka e Twilio.' },
  ]);
  assert.deepEqual(skills.gaps, [
    { name: 'Terraform', isOptional: true },
    { name: 'Datadog ou Grafana ou Kibana', isOptional: false },
  ].sort((a, b) => skills.gaps.findIndex(({ name }) => name === a.name) - skills.gaps.findIndex(({ name }) => name === b.name)));
  // no currículo entra só o que o texto prova
  const text = tailorResume(wanted, { cv, tecs: 'Redis' });
  assert.match(text, /- Também nas experiências: Kafka e Twilio/);
  assert.doesNotMatch(text.split('## Competências')[1], /Redis|Terraform|Datadog/);
  assert.match(resumePrompt(wanted, { cv, tecs: '' }), /não cite: .*Redis/);
  const certified = classifySkills({ cargo: 'Dev', descricao: 'Redis' }, { cv: cv + '\nCertificações\nRedis para devs', tecs: '' });
  assert.deepEqual(certified.supported, [{ name: 'Redis', isFromExperience: false, evidence: 'Redis para devs' }]);
  // uma alternativa já atende; vaga sem nada reconhecido não vira "não falta nada"
  assert.deepEqual(classifySkills({ cargo: '', descricao: 'Datadog ou Grafana' }, { cv: 'Uso Grafana', tecs: '' }).gaps, []);
  assert.deepEqual(classifySkills({ cargo: 'Dev', descricao: '' }, { cv, tecs: '' }), { listed: [], supported: [], gaps: [] });
});

test('sem chave: requisito negado não conta como falta, obrigatório pesa mais', () => {
  const vaga = {
    cargo: 'Dev Java', empresa: 'Acme',
    descricao: 'Java é obrigatório. Não exigimos Kafka, mas Spring é essencial. Docker não é necessário. Será um diferencial: Terraform. ' + 'Rotina do time. '.repeat(30),
  };
  const { requisitos, nota } = analyzeOffline(vaga, profile);
  assert.deepEqual(requisitos.map(({ item, status }) => [item, status]), [
    ['Java (obrigatório)', 'atende'], ['Spring (obrigatório)', 'atende'], ['Terraform (diferencial)', 'falta'],
  ]);
  assert.equal(nota, 4.3); // (1,5+1,5) de (1,5+1,5+0,5)
  const { confirmar } = prepareOffline(vaga, profile);
  assert.ok(!confirmar.some((item) => /Kafka|Docker/.test(item)), confirmar.join(' | '));
});

test('sem chave: avisos de anos, inglês e lugar só quando são de verdade', () => {
  const base = { cargo: 'Dev Java', empresa: 'Acme', local: 'São Paulo, SP' };
  const empresaVelha = analyzeOffline({ ...base, descricao: 'Empresa com 10 anos de mercado. Java, Spring e Kafka. Inglês avançado. ' + 'Detalhes. '.repeat(60) },
    { cv: PDF_TEXT + '\nIdiomas\nInglês fluente', tecs: 'Spring', cidade: 'São Paulo' });
  assert.ok(!empresaVelha.alertas.some((a) => /anos de experiência|inglês|presencial/.test(a)), empresaVelha.alertas.join(' | '));
  const exigente = analyzeOffline({ ...base, descricao: 'Pedimos 5 anos de experiência. Java, Spring e Kafka. Inglês fluente. Trabalho presencial. ' + 'Detalhes. '.repeat(60) },
    { cv: PDF_TEXT + '\nIdiomas\nInglês intermediário', tecs: 'Spring', cidade: 'Recife' });
  for (const trecho of [/5 anos de experiência/, /inglês fluente.*intermediário/, /presencial ou híbrida em São Paulo.*Recife/])
    assert.ok(exigente.alertas.some((a) => trecho.test(a)), trecho + ' em ' + exigente.alertas.join(' | '));
});

test('sem chave: candidatura não vende exemplo comum como desafio nem repete frase', () => {
  const cv = '# Ana\n\n## Experiência\n\n### Banco Azul\n\n- Migrei filas para Kafka, com 40% menos atraso.\n- Organizei a festa do time.\n\n### Loja Verde\n\n- Organizei a festa do time.\n- APIs em Spring.';
  const { carta, respostas } = prepareOffline(job, { cv, tecs: '' });
  assert.equal(carta.split('festa do time').length - 1, carta.includes('festa') ? 1 : 0);
  assert.ok(respostas.every(({ pergunta }) => !/desafio/.test(pergunta) || /Kafka|Spring/.test(respostas[1].resposta)));
});

test('currículo: salvar formata sem perder palavra e salvar de novo não muda', () => {
  const plain =
    'Ana Souza\nDev Java\n\nResumo\nTrabalho com pagamentos em\nJava.\n\nExperiência\nBanco Azul\nDev pleno\njaneiro de 2023 - atual\n• Migrei filas\npara Kafka.';
  const saved = normalizeResumeFormatting(plain);
  assert.match(saved, /^# Ana Souza\n\nDev Java\n\n## Resumo\n\nTrabalho com pagamentos em Java\./);
  assert.match(saved, /### Banco Azul \| Dev pleno\n\n\*\*janeiro de 2023 - atual\*\*\n\n- Migrei filas para Kafka\.$/);
  assert.equal(normalizeResumeFormatting(saved), saved);
  // O PDF lê a versão salva uma vez só, com seção e item no lugar.
  const blocks = parseResumeBlocks(saved);
  assert.deepEqual(blocks.filter(({ kind }) => kind === 'section').map(({ text }) => text), ['Resumo', 'Experiência']);
  assert.deepEqual(blocks.filter(({ kind }) => kind === 'bullet').map(({ text }) => text), ['Migrei filas para Kafka.']);
});

test('currículo: Markdown da pessoa mantém títulos, listas e ordem ao salvar', () => {
  const written =
    '# Ana\r\n\r\n##Resumo   \r\n\r\n\r\nTexto **forte** aqui.\r\nSegunda linha.\r\n### Banco Azul — Dev\r\n* item um\r\n  • subitem\r\n1. primeiro\r\n2. segundo\r\n\r\n\r\n';
  const saved = normalizeResumeFormatting(written);
  assert.equal(
    saved,
    '# Ana\n\n## Resumo\n\nTexto **forte** aqui.\nSegunda linha.\n\n### Banco Azul — Dev\n\n- item um\n  - subitem\n1. primeiro\n2. segundo',
  );
  assert.equal(normalizeResumeFormatting(saved), saved);
  assert.equal(normalizeResumeFormatting('Dev com 5 anos de Java'), 'Dev com 5 anos de Java');
  assert.equal(normalizeResumeFormatting(''), '');
});

test('currículo: texto misto de Markdown e PDF vira Markdown de verdade', () => {
  const mixed =
    'Ana Souza\nEngenheira\nResumo profissional\nTexto longo em\nduas linhas e\ncontinua aqui.\n' +
    'Competências técnicas\n• Backend: Java, Spring, Clean\nArchitecture e testes\n' +
    '## Experiência profissional\n\n### Banco Azul | Dev\n\n**janeiro de 2023 - atual**\n\n- Migrei filas\npara Kafka.';
  const saved = normalizeResumeFormatting(mixed);
  assert.match(saved, /^# Ana Souza\n\nEngenheira\n\n## Resumo profissional\n\nTexto longo em duas linhas e continua aqui\./);
  assert.match(saved, /## Competências técnicas\n\n- Backend: Java, Spring, Clean Architecture e testes/);
  assert.match(saved, /- Migrei filas para Kafka\.$/);
  assert.equal(normalizeResumeFormatting(saved), saved);
});
