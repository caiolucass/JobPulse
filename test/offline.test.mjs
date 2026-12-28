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

test('currículo: empresa e cargo na mesma linha não cortam o primeiro emprego', () => {
  // Formato comum de PDF gerado: "Empresa | Cargo" numa linha e o período na seguinte.
  const cv = [
    'Ana Souza', 'Engenheira', 'Resumo profissional', 'Backend Java.',
    'Competências técnicas', '• Java e Spring.',
    'Experiência profissional',
    'Banco Exemplo | Engenheira de software plena',
    'janeiro de 2025 - atual (1 ano) · Belo Horizonte, Minas Gerais, Brasil',
    'Serviços de backend do banco.',
    '• Construí microsserviços em Spring Boot.',
    '• Reduzi incidentes em produção.',
    'Outra Empresa | Engenheira de software plena',
    'novembro de 2023 - janeiro de 2025 (1 ano) · São Paulo, Brasil',
    'Backend financeiro.',
    '• Serviços em Java.',
    'Certificações', '• Certificação Java',
  ].join('\n');
  const entries = readResume(cv).sections.find(({ kind }) => kind === 'experience').entries;
  assert.deepEqual(entries.map(({ heading }) => heading), [
    'Banco Exemplo | Engenheira de software plena',
    'Outra Empresa | Engenheira de software plena',
  ]);
  assert.deepEqual(entries[0].bullets, [
    'Construí microsserviços em Spring Boot.',
    'Reduzi incidentes em produção.',
  ]);
  const text = tailorResume(job, { cv, tecs: '' });
  assert.match(text, /### Banco Exemplo \| Engenheira de software plena/);
  assert.match(text, /- Construí microsserviços em Spring Boot\./);
  assert.match(text, /### Outra Empresa \| Engenheira de software plena/);
  // O PDF lê os mesmos blocos do Markdown gerado: o emprego entra nos dois.
  const blocks = parseResumeBlocks(text);
  assert.ok(blocks.some(({ kind, text: block }) => kind === 'entry' && block.startsWith('Banco Exemplo')));
  assert.ok(blocks.some(({ text: block }) => block.includes('Construí microsserviços')));
  const saved = normalizeResumeFormatting(cv);
  assert.match(saved, /### Banco Exemplo \| Engenheira de software plena/);
  assert.equal(normalizeResumeFormatting(saved), saved);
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
  // Linha solta antes do primeiro emprego não some: fica na seção, antes dele.
  const partial = 'Ana\nExperiência\nlinha solta\noutra\nBanco\nDev\nmaio de 2020 - junho de 2021';
  assert.equal(
    formatResume(partial),
    '# Ana\n\n## Experiência\n\nlinha solta outra\n\n### Banco | Dev\n\n**maio de 2020 - junho de 2021**',
  );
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

test('currículo: seção menor do mesmo tipo com título próprio não some do gerado', () => {
  const cv = [
    '# Ana Souza', '',
    '## Competências técnicas',
    '- Java, Spring Boot, PostgreSQL, Docker, Kafka e testes automatizados em produção', '',
    '## Habilidades',
    '- Comunicação com o time e mentoria de pessoas juniores', '',
    '## Experiência profissional',
    '### Banco Azul | Desenvolvedora',
    '**2020 - 2023**',
    '- APIs em Java.', '',
    '## Certificações',
    '- Certificação Java da Oracle, nível profissional', '',
    '## Cursos',
    '- Curso de arquitetura de microsserviços e mensageria',
  ].join('\n');
  const text = tailorResume(job, { cv, tecs: '' });
  for (const trecho of ['## Competências técnicas', '## Habilidades', 'mentoria de pessoas juniores',
    '## Certificações', '## Cursos', 'arquitetura de microsserviços'])
    assert.ok(text.includes(trecho), trecho + '\n' + text);
  // Cópia quase idêntica continua saindo uma vez só (lateral do LinkedIn).
  const lateral = cv.replace('## Habilidades\n- Comunicação com o time e mentoria de pessoas juniores',
    '## Principais competências\n- Java');
  assert.equal(readResume(lateral).sections.filter(({ kind }) => kind === 'skills').length, 1);
});

test('currículo: atualizado com 90% em comum não é recusado como o mesmo', () => {
  const palavras = Array.from({ length: 100 }, (_, i) => 'palavra' + i);
  const base = palavras.join(' ');
  const atualizado = [...palavras.slice(0, 90), ...Array.from({ length: 10 }, (_, i) => 'nova' + i)].join(' ');
  assert.equal(isSameResumeText(base, atualizado), false);
  // Duplicado exato e quase exato continuam reconhecidos.
  assert.equal(isSameResumeText(base, base), true);
  assert.equal(isSameResumeText(base, [...palavras.slice(0, 99), 'nova'].join(' ')), true);
});

test('currículo: cópia nova colada no fim da antiga sai ao salvar, valendo a nova', () => {
  const antigo = [
    '# Ana Exemplo', '', '## Resumo profissional',
    'Desenvolvedora backend com experiência em Java, Spring Boot, PostgreSQL, Docker e testes em produção.', '',
    '## Experiência profissional', '### Empresa Antiga | Desenvolvedora', '**jan 2020 - dez 2023**',
    '- APIs em Java com Spring Boot e PostgreSQL para pagamentos e filas de mensagens.', '',
    '## Certificações', '- Certificação Exemplo de Java',
  ].join('\n');
  const novo = antigo
    .replace('Empresa Antiga', 'Empresa Nova')
    .replace('jan 2020 - dez 2023', 'jan 2024 - atual')
    .replace('Certificação Exemplo de Java', 'Certificação Exemplo de Nuvem');
  for (const colado of [`${antigo}\n\n---\n\n${novo}`]) {
    const saved = normalizeResumeFormatting(colado);
    assert.equal(saved.split('# Ana Exemplo').length - 1, 1, saved);
    assert.match(saved, /Empresa Nova/);
    assert.doesNotMatch(saved, /Empresa Antiga/);
    assert.equal(normalizeResumeFormatting(saved), saved);
  }
  // Sem o separador da importação antiga, nada é apagado.
  assert.match(normalizeResumeFormatting(`${antigo}\n\n${novo}`), /Empresa Antiga/);
  // Anexo com palavras próprias depois de separador não é cópia e fica.
  const comAnexo = `${antigo}\n\n---\n\n## Projetos\n\n- Blog sobre jardinagem, fotografia analógica e trilhas de bicicleta aos fins de semana.`;
  assert.match(normalizeResumeFormatting(comAnexo), /jardinagem/);
  // Nome repetido depois de separador, sem espelhar as seções, não apaga nada.
  const assinatura = `${antigo}\n\n---\n\n# Ana Exemplo\n\nJava Spring Boot PostgreSQL Docker testes produção APIs pagamentos filas mensagens certificação experiência resumo profissional desenvolvedora backend`;
  assert.match(normalizeResumeFormatting(assinatura), /Empresa Antiga/);
});

test('currículo: período só com anos marca o emprego', () => {
  const cv = [
    'Ana Souza', 'Desenvolvedora', 'Experiência',
    'Banco Azul', 'Desenvolvedora', '2020 - 2023',
    '• APIs em Java e Spring.',
    'Loja Verde', 'Desenvolvedora sênior', '2023 - atual',
    '• Filas com Kafka.',
  ].join('\n');
  const entries = readResume(cv).sections.find(({ kind }) => kind === 'experience').entries;
  assert.deepEqual(entries.map(({ heading }) => heading), [
    'Banco Azul | Desenvolvedora',
    'Loja Verde | Desenvolvedora sênior',
  ]);
  assert.deepEqual(entries.map(({ details }) => details[0]), ['2020 - 2023', '2023 - atual']);
  const text = tailorResume(job, { cv, tecs: '' });
  assert.match(text, /### Banco Azul \| Desenvolvedora/);
  assert.match(text, /2020 - 2023/);
  assert.match(formatResume(cv), /### Loja Verde \| Desenvolvedora sênior/);
});

test('sem chave: candidatura usa parágrafos da experiência, não só itens', () => {
  const cv = [
    '# Ana Souza', '',
    '## Experiência profissional',
    '### Banco Azul | Desenvolvedora',
    '**jan 2022 - atual**',
    'Migrei filas para Kafka, com 40% menos atraso nos pagamentos.', '',
    '### Loja Verde | Desenvolvedora',
    '**jan 2020 - dez 2021**',
    'Construí APIs em Java e Spring para o catálogo da loja.',
  ].join('\n');
  const { carta, respostas } = prepareOffline(job, { cv, tecs: '' });
  assert.match(carta, /Banco Azul: Migrei filas para Kafka, com 40% menos atraso nos pagamentos\./);
  assert.ok(respostas.length >= 1);
  assert.match(respostas[0].resposta, /Kafka/);
});

test('sem chave: só cargo buscado Java não vira falta seca nem nota 0 sem explicação', () => {
  const vagaJava = {
    cargo: 'Desenvolvedora Java', empresa: 'Acme', local: 'Remoto',
    descricao: 'Java e Spring Boot no dia a dia. ' + 'Detalhes da rotina do time. '.repeat(25),
  };
  const { nota, resumo, requisitos, alertas, perguntas } = analyzeOffline(vagaJava, {
    cv: 'Ana Souza', tecs: '', alvo: 'Desenvolvedora Java', cidade: '',
  });
  assert.equal(nota, 0);
  assert.match(resumo, /cargos que você busca/);
  assert.match(resumo, /nota conta só a evidência/);
  assert.doesNotMatch(resumo, /Combina pouco/);
  const java = requisitos.find(({ item }) => item === 'Java');
  assert.equal(java.status, 'falta');
  assert.match(java.evidencia, /sem prova no currículo/);
  assert.ok(alertas.some((alerta) => /cargos que você busca/.test(alerta)), alertas.join(' | '));
  assert.ok(!alertas.includes('O cargo pede Java, que não está no seu currículo.'));
  assert.ok(!perguntas.some((pergunta) => pergunta.startsWith('Java')), perguntas.join(' | '));
  // Cargo Java no título do currículo é evidência e a prova é ele mesmo.
  const comTitulo = analyzeOffline(vagaJava, { cv: 'Ana Souza\nDesenvolvedora Java', tecs: '', alvo: '', cidade: '' });
  const javaComProva = comTitulo.requisitos.find(({ item }) => item === 'Java');
  assert.equal(javaComProva.status, 'atende');
  assert.equal(javaComProva.evidencia, 'Desenvolvedora Java');
  assert.ok(comTitulo.nota > 0);
});
