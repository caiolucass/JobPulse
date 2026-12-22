// Análise, currículo e candidatura sem IA: só regras, no próprio aparelho.
// Compara e reorganiza o que a pessoa escreveu. Nunca reescreve um fato.
import { findTechnologies, matchJob } from '../matching.js';
import { listStatements, readResume } from './resumeStructure.js';

const MAX_REQUIREMENTS = 12;
const MAX_EVIDENCE = 180;
const SHORT_DESCRIPTION = 500;
const OPTIONAL = /diferencia|desej[aá]ve|ser[aá] um plus|nice to have|b[oô]nus/i;
const ALTERNATIVE_LIST = /\b(?:como|especialmente|preferencialmente|such as|like)\b:?(.+)$/i;

const GOOD_SCORE = 4;
const FAIR_SCORE = 3;
const FOREIGN_LANGUAGE_CAP = 2;
const VAGUE_CAP = 3;
const MIN_TECHNOLOGIES = 3;

const shorten = (text, max) => (text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text);
const listOf = (items) => new Intl.ListFormat('pt-BR').format(items);
const sentencesOf = (text) => text.split(/\n|(?<=[.;!?])\s+|•/).filter((sentence) => sentence.trim());
const knownBy = (profile) => [...new Set([...findTechnologies(profile.tecs), ...findTechnologies(profile.cv)])];

/* ---------- análise ---------- */
/** "ferramentas como Datadog, Grafana ou Kibana": basta uma, então contam como um requisito só. */
function findAlternatives(sentence) {
  const list = ALTERNATIVE_LIST.exec(sentence)?.[1] ?? sentence;
  return /\b(ou|or)\b/i.test(list) ? findTechnologies(list) : [];
}

function groupTechnologies(technologies, sentences) {
  const groups = [];
  const seen = new Set();
  for (const technology of technologies) {
    if (seen.has(technology)) continue;
    const sentence = sentences.find((text) => findTechnologies(text).includes(technology)) ?? '';
    const alternatives = findAlternatives(sentence);
    const options = alternatives.includes(technology)
      ? alternatives.filter((option) => !seen.has(option))
      : [technology];
    options.forEach((option) => seen.add(option));
    groups.push({ options, isOptional: OPTIONAL.test(sentence) });
  }
  return groups;
}

function toRequirement({ options, isOptional }, known, statements) {
  const item = options.join(' ou ') + (isOptional ? ' (diferencial)' : '');
  const owned = options.find((option) => known.includes(option));
  if (!owned) return { item, isOptional, status: 'falta', evidencia: '' };
  const proof = statements.find((text) => findTechnologies(text).includes(owned));
  return {
    item,
    isOptional,
    status: 'atende',
    evidencia: shorten(proof ?? 'Está nas suas tecnologias.', MAX_EVIDENCE),
  };
}

function scoreOf(requirements, { foreignLanguage }) {
  const weightOf = ({ isOptional }) => (isOptional ? 0.5 : 1);
  const total = requirements.reduce((sum, requirement) => sum + weightOf(requirement), 0);
  const met = requirements.reduce(
    (sum, requirement) => sum + weightOf(requirement) * (requirement.status === 'atende'),
    0,
  );
  const score = total ? (5 * met) / total : 0;
  const caps = [foreignLanguage && FOREIGN_LANGUAGE_CAP, requirements.length < MIN_TECHNOLOGIES && VAGUE_CAP].filter(
    Boolean,
  );
  return Math.round(Math.min(score, ...caps) * 10) / 10;
}

function describeDecision(score, requirements) {
  if (!requirements.length)
    return 'A descrição não cita tecnologias que eu reconheça. Leia o anúncio antes de decidir.';
  const met = requirements.filter(({ status }) => status === 'atende').length;
  const decision =
    score >= GOOD_SCORE
      ? 'Vale se candidatar.'
      : score >= FAIR_SCORE
        ? 'Vale só com um motivo específico.'
        : 'Combina pouco com o seu perfil.';
  return `Você atende ${met} de ${requirements.length} requisitos técnicos. ${decision}`;
}

/** O emprego atual é o primeiro da experiência com período em aberto. */
const currentEntry = (resume) =>
  resume.sections
    .flatMap(({ entries }) => entries)
    .find(({ details }) => details.some((detail) => /atual|present|momento|hoje|now/i.test(detail)));
const companyOf = (entry) => entry?.heading.split(/ [|—–-] /)[0].trim() ?? '';

function findWarnings(job, { foreignLanguage }, resume) {
  const years = /(\d+)\s*(?:\+|ou mais)?\s*(?:anos|years)\b/i.exec(job.descricao)?.[1];
  const company = companyOf(currentEntry(resume));
  return [
    job.descricao.length < SHORT_DESCRIPTION && 'A descrição é curta: a nota pode mudar com o anúncio completo.',
    foreignLanguage && `O cargo pede ${foreignLanguage}, que não está no seu currículo.`,
    company &&
      job.empresa.toLowerCase() === company.toLowerCase() &&
      'É a empresa em que você trabalha: veja a movimentação interna.',
    /ingl[eê]s (avan[cç]ado|fluente)|(fluent|advanced) english/i.test(job.descricao) &&
      'A vaga pede inglês avançado ou fluente.',
    years && `O anúncio cita ${years} anos. Confira se é de experiência.`,
    'Análise sem IA: compara tecnologias. Requisitos de comportamento, idioma e formação ficam para você conferir.',
  ].filter(Boolean);
}

export function analyzeOffline(job, profile) {
  const match = matchJob(job, knownBy(profile));
  const resume = readResume(profile.cv);
  const sentences = sentencesOf(`${job.cargo}\n${job.descricao}`);
  const requirements = groupTechnologies(match.all, sentences)
    .map((group) => toRequirement(group, match.common, listStatements(resume)))
    .sort((a, b) => a.isOptional - b.isOptional);
  const nota = scoreOf(requirements, match);
  const missing = requirements
    .filter(({ status, isOptional }) => status === 'falta' && !isOptional)
    .map(({ item }) => item);
  return {
    nota,
    resumo: describeDecision(nota, requirements),
    requisitos: requirements
      .slice(0, MAX_REQUIREMENTS)
      .map(({ item, status, evidencia }) => ({ item, status, evidencia })),
    alertas: findWarnings(job, match, resume),
    perguntas: [
      missing.length > 0 && `${listOf(missing.slice(0, 3))}: é obrigatório ou dá para aprender no trabalho?`,
      !/R\$|sal[aá]rio|salary/i.test(job.descricao) && 'Qual é a faixa salarial e o regime de contratação?',
      'Como é a rotina do time e quais são os próximos passos do processo?',
    ].filter(Boolean),
  };
}

/* ---------- currículo ---------- */
/** Resultado com número convence mais. */
const HAS_RESULT = /\d/;
const RESULT_WEIGHT = 2;
const STEM = 7;
const MIN_WORD = 6;
const stemsOf = (text) =>
  new Set(
    (text.toLowerCase().match(/\p{L}+/gu) ?? [])
      .filter((word) => word.length >= MIN_WORD)
      .map((word) => word.slice(0, STEM)),
  );

/** Quanto uma frase fala do que a vaga pede: tecnologia pesa mais que palavra em comum. */
function relevanceTo(job) {
  const content = `${job.cargo}\n${job.descricao}`;
  const technologies = findTechnologies(content);
  const stems = stemsOf(content);
  return (text) =>
    (HAS_RESULT.test(text) ? RESULT_WEIGHT : 0) +
    3 * findTechnologies(text).filter((technology) => technologies.includes(technology)).length +
    [...stemsOf(text)].filter((stem) => stems.has(stem)).length;
}

const HEADINGS = {
  summary: 'Resumo profissional',
  skills: 'Competências técnicas',
  experience: 'Experiência profissional',
  education: 'Formação acadêmica',
  certifications: 'Certificações',
  languages: 'Idiomas',
};
const ORDER = ['summary', 'skills', 'experience', 'other', 'education', 'certifications', 'languages'];

export function tailorResume(job, profile) {
  const resume = readResume(profile.cv);
  const relevance = relevanceTo(job);
  const byRelevance = (items) => items.toSorted((a, b) => relevance(b) - relevance(a));
  const bullet = (text) => '- ' + text;
  const renderEntry = ({ heading, details, paragraphs, bullets }) =>
    [`### ${heading}`, details.join(' · '), ...paragraphs, byRelevance(bullets).map(bullet).join('\n')]
      .filter(Boolean)
      .join('\n\n');
  const renderSection = ({ kind, title, entries, items }) => {
    const bullets = items.filter(({ isBullet }) => isBullet).map(({ text }) => text);
    const paragraphs = items.filter(({ isBullet }) => !isBullet).map(({ text }) => text);
    return [
      `## ${HEADINGS[kind] ?? title}`,
      ...paragraphs,
      (kind === 'skills' ? byRelevance(bullets) : bullets).map(bullet).join('\n'),
      ...entries.map(renderEntry),
    ]
      .filter(Boolean)
      .join('\n\n');
  };
  const { common } = matchJob(job, knownBy(profile));
  const isNew = (contact) => !resume.intro.some((line) => line.includes(contact));
  const sections = resume.sections
    .filter(({ kind, entries, items }) => kind !== 'contact' && entries.length + items.length > 0)
    .toSorted((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
    .map((section) => ({ kind: section.kind, text: renderSection(section) }));
  const highlight = common.length > 0 && `## Destaques para esta vaga\n\n${common.join(' · ')}`;
  const summaries = sections.filter(({ kind }) => kind === 'summary');
  const others = sections.filter(({ kind }) => kind !== 'summary');
  return [
    `# ${resume.name}`,
    ...resume.intro,
    resume.contact.filter(isNew).join(' · '),
    ...summaries.map(({ text }) => text),
    highlight,
    ...others.map(({ text }) => text),
  ]
    .filter(Boolean)
    .join('\n\n');
}

/* ---------- candidatura ---------- */

export function prepareOffline(job, profile) {
  const resume = readResume(profile.cv);
  const { common } = matchJob(job, knownBy(profile));
  const relevance = relevanceTo(job);
  const bullets = resume.sections
    .flatMap(({ entries }) => entries)
    .flatMap((entry) => entry.bullets.map((text) => ({ text, company: companyOf(entry) })))
    .toSorted((a, b) => relevance(b.text) - relevance(a.text));
  const [best, second] = bullets;
  const quote = ({ company, text }) => `${company}: ${text.replace(/\.$/, '')}.`;
  const skills = common.length ? `A vaga pede ${listOf(common.slice(0, 5))}, que fazem parte do meu currículo.` : '';
  const carta = [
    `Olá, time da ${job.empresa || 'empresa'}!`,
    `Tenho interesse na vaga de ${job.cargo}. ${skills}`.trim(),
    best &&
      ['Dois exemplos do que já fiz:', ...[best, second].filter(Boolean).map((item) => '- ' + quote(item))].join('\n'),
    'Fico à disposição para conversar e contar mais sobre esses trabalhos.',
    `Obrigado pela atenção.\n${resume.name}`,
  ];
  return {
    carta: carta
      .filter(Boolean)
      .join('\n\n')
      .replace('Dois exemplos', second ? 'Dois exemplos' : 'Um exemplo'),
    respostas: [
      best && { pergunta: 'Qual é a sua experiência mais relevante para esta vaga?', resposta: quote(best) },
      second && { pergunta: 'Conte um desafio técnico que você resolveu.', resposta: quote(second) },
    ].filter(Boolean),
    confirmar: [
      `Por que você quer trabalhar na ${job.empresa || 'empresa'}: escreva com as suas palavras.`,
      'Pretensão salarial',
      'Disponibilidade para começar',
      'Regime de contratação: CLT ou PJ',
    ],
  };
}
