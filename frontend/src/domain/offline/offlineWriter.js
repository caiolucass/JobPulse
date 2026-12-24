// Análise, currículo e candidatura pelo método do career-ops, sem chave: só regras, no próprio aparelho.
// Compara e reorganiza o que a pessoa escreveu. Nunca reescreve um fato.
import { findTechnologies, matchJob } from '../matching.js';
import { groupRequirements, sentencesOf, shorten } from './requirements.js';
import { listStatements, readResume } from './resumeStructure.js';
import { classifySkills } from './skillGap.js';

const MAX_REQUIREMENTS = 12;
const MAX_EVIDENCE = 180;
const SHORT_DESCRIPTION = 500;

const GOOD_SCORE = 4;
const FAIR_SCORE = 3;
const FOREIGN_LANGUAGE_CAP = 2;
const VAGUE_CAP = 3;
const MIN_TECHNOLOGIES = 3;

const listOf = (items) => new Intl.ListFormat('pt-BR').format(items);
/** Evidência: o que o currículo e as tecnologias provam. Cargo buscado (alvo) é vontade, não prova. */
const knownBy = (profile) => [...new Set([...findTechnologies(profile.tecs), ...findTechnologies(profile.cv)])];
const wantedBy = (profile) => findTechnologies(profile.alvo ?? '');

/* ---------- análise ---------- */
function toRequirement({ options, isOptional, isRequired }, known, wanted, statements) {
  const item = options.join(' ou ') + (isOptional ? ' (diferencial)' : isRequired ? ' (obrigatório)' : '');
  const owned = options.find((option) => known.includes(option));
  if (!owned) {
    // Está no cargo que a pessoa busca, mas sem prova: não conta na nota e
    // não é "falta" seco — a lista de cargos e a análise precisam concordar.
    const wantedOnly = options.find((option) => wanted.includes(option));
    return {
      item,
      isOptional,
      isRequired,
      status: 'falta',
      isWantedOnly: !!wantedOnly,
      evidencia: wantedOnly
        ? `${wantedOnly} está nos cargos que você busca, mas sem prova no currículo ou nas tecnologias: cargo buscado não é evidência, então não conta na nota.`
        : '',
    };
  }
  const proof = statements.find((text) => findTechnologies(text).includes(owned));
  return {
    item,
    isOptional,
    isRequired,
    status: 'atende',
    isWantedOnly: false,
    evidencia: shorten(proof ?? 'Está nas suas tecnologias.', MAX_EVIDENCE),
  };
}

function scoreOf(requirements, { foreignLanguage }) {
  const weightOf = ({ isOptional, isRequired }) => (isOptional ? 0.5 : isRequired ? 1.5 : 1);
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
  const wantedOnly = requirements.filter(({ isWantedOnly }) => isWantedOnly).map(({ item }) => item);
  // Só cargo buscado, sem evidência: a nota 0 é falta de prova, não de combinação.
  if (!met && wantedOnly.length)
    return (
      `Você atende 0 de ${requirements.length} requisitos técnicos com evidência. ` +
      `${listOf(wantedOnly)} está nos cargos que você busca, mas ainda sem prova no currículo ou nas tecnologias: ` +
      'a nota conta só a evidência, por isso fica em 0. Acrescente onde você usou para ela contar.'
    );
  const decision =
    score >= GOOD_SCORE
      ? 'Vale se candidatar.'
      : score >= FAIR_SCORE
        ? 'Vale só com um motivo específico.'
        : 'Combina pouco com o seu perfil.';
  const wantedNote = wantedOnly.length
    ? ` ${listOf(wantedOnly)} está nos cargos que você busca, mas sem evidência no currículo, então não contou na nota.`
    : '';
  return `Você atende ${met} de ${requirements.length} requisitos técnicos. ${decision}${wantedNote}`;
}

/** O emprego atual é o primeiro da experiência com período em aberto. */
const currentEntry = (resume) =>
  resume.sections
    .flatMap(({ entries }) => entries)
    .find(({ details }) => details.some((detail) => /atual|present|momento|hoje|now/i.test(detail)));
const companyOf = (entry) => entry?.heading.split(/ [|—–-] /)[0].trim() ?? '';

const fold = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const ENGLISH_LEVELS = [
  ['fluente', 4, /fluente|fluent/],
  ['avançado', 3, /avan[çc]ado|advanced/],
  ['intermediário', 2, /intermedi[áa]rio|intermediate/],
  ['básico', 1, /b[áa]sico|basic/],
];
/** Nível de inglês citado perto da palavra inglês/english, ou null. */
function englishLevel(text) {
  const content = String(text ?? '');
  let best = null;
  for (const match of content.matchAll(/ingl[eê]s|english/gi)) {
    const window = content.slice(Math.max(0, match.index - 25), match.index + 45);
    const level = ENGLISH_LEVELS.find(([, , pattern]) => pattern.test(window));
    if (level && (!best || level[1] > best[1])) best = level;
  }
  return best;
}

function englishWarning(job, profile) {
  const wanted = englishLevel(job.descricao);
  if (!wanted) return false;
  const owned = englishLevel(profile.cv);
  if (owned && owned[1] >= wanted[1]) return false;
  return owned
    ? `A vaga pede inglês ${wanted[0]} e o seu currículo cita ${owned[0]}: confira se dá para a rotina.`
    : `A vaga pede inglês ${wanted[0]}, que não está no seu currículo.`;
}

/** Presencial ou híbrida longe da cidade do perfil é decisão, não detalhe. */
function placeWarning(job, profile) {
  const place = fold(job.local);
  const city = fold(profile.cidade).split(/[,/]/)[0].trim();
  if (!place || !city || place.includes(city) || /remoto|remote|home office/.test(place)) return false;
  const modality = /presencial|h[íi]brido|hybrid|on-?site/i.test(`${job.local} ${job.descricao}`);
  return (
    modality &&
    `A vaga é presencial ou híbrida em ${job.local} e o seu perfil diz ${profile.cidade}: confira a mudança ou o deslocamento.`
  );
}

function findWarnings(job, { foreignLanguage }, resume, profile, wanted = []) {
  // Só anos de experiência: "empresa com 10 anos de mercado" não é requisito.
  const years =
    /(?:m[íi]nimo de\s*)?(\d+)\s*(?:\+|ou mais)?\s*anos\s+(?:de\s+)?experi[êe]ncia/i.exec(job.descricao)?.[1] ??
    /(\d+)\s*\+?\s*years?\s+of\s+experience/i.exec(job.descricao)?.[1];
  const company = companyOf(currentEntry(resume));
  return [
    job.descricao.length < SHORT_DESCRIPTION && 'A descrição é curta: a nota pode mudar com o anúncio completo.',
    foreignLanguage &&
      (wanted.includes(foreignLanguage)
        ? `O cargo pede ${foreignLanguage}: ele está nos cargos que você busca, mas ainda sem prova no currículo ou nas tecnologias.`
        : `O cargo pede ${foreignLanguage}, que não está no seu currículo.`),
    company &&
      job.empresa.toLowerCase() === company.toLowerCase() &&
      'É a empresa em que você trabalha: veja a movimentação interna.',
    englishWarning(job, profile),
    placeWarning(job, profile),
    years && `A vaga pede ${years} anos de experiência. Confira se o seu tempo na área atende.`,
    'Análise do career-ops, sem chave: compara tecnologias. Requisitos de comportamento, idioma e formação ficam para você conferir.',
  ].filter(Boolean);
}

export function analyzeOffline(job, profile) {
  const match = matchJob(job, knownBy(profile));
  const wanted = wantedBy(profile);
  const resume = readResume(profile.cv);
  const sentences = sentencesOf(`${job.cargo}\n${job.descricao}`);
  // A prova pode estar no título do currículo ("Desenvolvedora Java"), fora das seções.
  const statements = [...listStatements(resume), ...resume.intro];
  const requirements = groupRequirements(match.all, sentences, findTechnologies)
    .map((group) => toRequirement(group, match.common, wanted, statements))
    .sort((a, b) => a.isOptional - b.isOptional || b.isRequired - a.isRequired);
  const nota = scoreOf(requirements, match);
  const missing = requirements
    .filter(({ status, isOptional, isWantedOnly }) => status === 'falta' && !isOptional && !isWantedOnly)
    .map(({ item }) => item);
  return {
    nota,
    resumo: describeDecision(nota, requirements),
    requisitos: requirements
      .slice(0, MAX_REQUIREMENTS)
      .map(({ item, status, evidencia }) => ({ item, status, evidencia })),
    alertas: findWarnings(job, match, resume, profile, wanted),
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
// Palavra que toda vaga e todo currículo têm não prova combinação nenhuma.
const GENERIC_STEMS = new Set([
  'experi',
  'desenv',
  'trabal',
  'sistem',
  'aplica',
  'utiliz',
  'realiz',
  'respon',
  'conhec',
  'tecnol',
  'projet',
  'equipe',
  'empres',
  'profis',
  'softwa',
  'soluçã',
  'soluca',
  'ambien',
  'proces',
  'ferram',
  'plataf',
  'serviç',
  'servic',
  'gestão',
  'gestao',
  'qualid',
  'melhor',
  'result',
  'ativid',
  'funçõe',
  'funcoe',
]);
const stemsOf = (text) =>
  new Set(
    (text.toLowerCase().match(/\p{L}+/gu) ?? [])
      .filter((word) => word.length >= MIN_WORD)
      .map((word) => word.slice(0, STEM))
      .filter((stem) => !GENERIC_STEMS.has(stem)),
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
const EXTRA_SKILLS = 'Também nas experiências: ';
const ORDER = ['summary', 'skills', 'experience', 'other', 'education', 'certifications', 'languages'];

export function tailorResume(job, profile) {
  const resume = readResume(profile.cv);
  const relevance = relevanceTo(job);
  const byRelevance = (items) => items.toSorted((a, b) => relevance(b) - relevance(a));
  const bullet = (text) => '- ' + text;
  // A vaga pede, uma experiência conta, e faltava estar na lista. Certificado não prova uso.
  const supported = classifySkills(job, profile)
    .supported.filter(({ isFromExperience }) => isFromExperience)
    .map(({ name }) => name);
  const renderEntry = ({ heading, details, paragraphs, bullets }) =>
    [`### ${heading}`, details.join(' · '), ...paragraphs, byRelevance(bullets).map(bullet).join('\n')]
      .filter(Boolean)
      .join('\n\n');
  const renderSection = ({ kind, title, entries, items }, keepTitle) => {
    const bullets = items.filter(({ isBullet }) => isBullet).map(({ text }) => text);
    const paragraphs = items.filter(({ isBullet }) => !isBullet).map(({ text }) => text);
    const withExtras = kind === 'skills' && supported.length > 0;
    return [
      // Duas seções do mesmo tipo mantêm o título de cada uma (Habilidades
      // não vira outra Competências técnicas, Cursos não vira Certificações).
      `## ${keepTitle ? title : (HEADINGS[kind] ?? title)}`,
      ...paragraphs,
      [
        ...(kind === 'skills' ? byRelevance(bullets) : bullets),
        ...(withExtras ? [EXTRA_SKILLS + listOf(supported)] : []),
      ]
        .map(bullet)
        .join('\n'),
      ...entries.map(renderEntry),
    ]
      .filter(Boolean)
      .join('\n\n');
  };
  const isNew = (contact) => !resume.intro.some((line) => line.includes(contact));
  const visible = resume.sections
    .filter(({ kind, entries, items }) => kind !== 'contact' && entries.length + items.length > 0)
    .toSorted((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  const kindCounts = new Map();
  for (const { kind } of visible) kindCounts.set(kind, (kindCounts.get(kind) ?? 0) + 1);
  const sections = visible.map((section) => ({
    kind: section.kind,
    text: renderSection(section, kindCounts.get(section.kind) > 1),
  }));
  const summaries = sections.filter(({ kind }) => kind === 'summary');
  const others = sections.filter(({ kind }) => kind !== 'summary');
  return [
    `# ${resume.name}`,
    ...resume.intro,
    resume.contact.filter(isNew).join(' · '),
    ...summaries.map(({ text }) => text),
    ...others.map(({ text }) => text),
  ]
    .filter(Boolean)
    .join('\n\n');
}

/* ---------- candidatura ---------- */

/** Desafio de verdade tem ação de resolver ou resultado; o resto é exemplo, e é chamado de exemplo. */
const LOOKS_LIKE_CHALLENGE =
  /\d|reduz|melhor|migr|resolv|otimiz|automat|corrig|lider|criou|criei|implement|refator|escal/i;

export function prepareOffline(job, profile) {
  const resume = readResume(profile.cv);
  const { common } = matchJob(job, knownBy(profile));
  const relevance = relevanceTo(job);
  const seen = new Set();
  // Exemplo pode estar em parágrafo, não só em item: experiência descrita em
  // texto corrido também é prova para a carta e as respostas.
  const examples = resume.sections
    .flatMap(({ entries }) => entries)
    .flatMap((entry) => [...entry.bullets, ...entry.paragraphs].map((text) => ({ text, company: companyOf(entry) })))
    .filter(({ text }) => {
      const key = fold(text)
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
      return key && !seen.has(key) && seen.add(key);
    })
    .toSorted((a, b) => relevance(b.text) - relevance(a.text));
  const best = examples[0];
  // Segundo exemplo de outra empresa mostra amplitude; sem outra, vale o próximo.
  const second = examples.find((item) => item !== best && item.company !== best?.company) ?? examples[1];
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
  // Lacuna pelo mesmo agrupador da análise: diferencial e requisito negado não entram.
  const gaps = groupRequirements(
    findTechnologies(`${job.cargo}\n${job.descricao}`),
    sentencesOf(`${job.cargo}\n${job.descricao}`),
    findTechnologies,
  )
    .filter(({ options, isOptional }) => !isOptional && !options.some((option) => common.includes(option)))
    .map(({ options }) => options.join(' ou '))
    .slice(0, 3);
  return {
    carta: carta
      .filter(Boolean)
      .join('\n\n')
      .replace('Dois exemplos', second ? 'Dois exemplos' : 'Um exemplo'),
    respostas: [
      best && { pergunta: 'Qual é a sua experiência mais relevante para esta vaga?', resposta: quote(best) },
      second && {
        pergunta: LOOKS_LIKE_CHALLENGE.test(second.text)
          ? 'Conte um desafio técnico que você resolveu.'
          : 'Conte outro exemplo do seu trabalho que combine com esta vaga.',
        resposta: quote(second),
      },
    ].filter(Boolean),
    confirmar: [
      `Por que você quer trabalhar na ${job.empresa || 'empresa'}: escreva com as suas palavras.`,
      gaps.length > 0 &&
        `Não afirme experiência com ${listOf(gaps)}: não está no seu currículo. Se tiver, acrescente ao currículo base primeiro.`,
      'Pretensão salarial',
      'Disponibilidade para começar',
      'Regime de contratação: CLT ou PJ',
    ].filter(Boolean),
  };
}
