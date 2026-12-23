// Organiza o texto que sai de um PDF em títulos e listas. Só mexe na forma: as palavras são as mesmas.
import { readResume } from './resumeStructure.js';

const TITLES = {
  summary: 'Resumo profissional',
  skills: 'Competências técnicas',
  experience: 'Experiência profissional',
  education: 'Formação acadêmica',
  certifications: 'Certificações',
  languages: 'Idiomas',
  contact: 'Contato',
};
const ENGLISH_TITLE =
  /^(summary|about|(top )?skills|(work |professional )?experience|education|certifications|languages|contact)$/i;
/** Primeiro vem a escola, numa linha; o curso termina no ano de conclusão, entre parênteses. */
const COURSE_END = /(?<=\d{4}\))\s+/;
const CONTINUES = /^([-–\p{Ll}]|\S+$)/u;

const bullet = (text) => '- ' + text;

function joinIf(lines, isContinuation, glue = ' ') {
  const joined = [];
  for (const line of lines) {
    if (joined.length && isContinuation(line, joined.at(-1))) joined.push(joined.pop() + glue + line);
    else joined.push(line);
  }
  return joined;
}

/** Listas sem marcador no PDF: cada tipo de parte quebra as linhas do seu jeito. */
const LISTS = {
  contact: (lines) => joinIf(lines, (line, previous) => previous.endsWith('-'), ''),
  education: (lines) =>
    lines
      .join('\n')
      .split(COURSE_END)
      .map((course) => {
        const [school, ...rest] = course.split('\n');
        return [school, rest.join(' ')].filter(Boolean).join(' · ');
      }),
  certifications: (lines) => joinIf(lines, (line) => CONTINUES.test(line)),
  skills: (lines) => lines,
  languages: (lines) => lines,
};

const formatEntry = ({ heading, details, paragraphs, bullets }) => [
  `### ${heading}`,
  `**${details.join(' · ')}**`,
  ...paragraphs,
  bullets.map(bullet).join('\n'),
];

function formatBody({ kind, lines, entries, items }) {
  if (entries.length) return entries.flatMap(formatEntry);
  const isPlainList = LISTS[kind] && !items.some(({ isBullet }) => isBullet);
  if (isPlainList) return [LISTS[kind](lines).map(bullet).join('\n')];
  return [
    ...items.filter(({ isBullet }) => !isBullet).map(({ text }) => text),
    items
      .filter(({ isBullet }) => isBullet)
      .map(({ text }) => bullet(text))
      .join('\n'),
  ];
}

const formatSection = (section) => [
  `## ${ENGLISH_TITLE.test(section.title) ? TITLES[section.kind] : section.title}`,
  ...formatBody(section),
];

const wordsOf = (lines) => (lines.join('\n').match(/[\p{L}\p{N}]+/gu) ?? []).sort().join(' ');

/** Se a leitura deixou alguma palavra de fora, é melhor o texto torto do que incompleto. */
function keepsEveryWord({ name, intro, sections }, blocks) {
  const original = [name, ...intro, ...sections.flatMap(({ lines }) => lines)];
  return wordsOf(original) === wordsOf(blocks.filter((block) => !block.startsWith('## ')));
}

/** Acerta o que o PDF estraga: frase colada na anterior e "Present" no meio do português. */
const polish = (text) =>
  text
    .replace(/(\p{Ll}{3}[.!?])(?=\p{Lu}\p{Ll}+ )/gu, '$1 ')
    .replace(/(\d{4}) - (?:Present|o momento)\b/g, '$1 - atual');

const wordCounts = (text) => {
  const counts = new Map();
  for (const word of String(text ?? '')
    .toLowerCase()
    .match(/[\p{L}\p{N}]+/gu) ?? [])
    counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
};

/**
 * O texto importado é o mesmo currículo que já está salvo (só mudou a forma:
 * Markdown de um lado, texto puro do PDF do outro)? Comparar palavra a
 * palavra evita colar a segunda cópia no fim da primeira.
 */
export function isSameResumeText(current, imported) {
  const a = wordCounts(current);
  const b = wordCounts(imported);
  const total = (counts) => [...counts.values()].reduce((sum, count) => sum + count, 0);
  const [totalA, totalB] = [total(a), total(b)];
  if (Math.min(totalA, totalB) < 40) return false;
  let shared = 0;
  for (const [word, count] of a) shared += Math.min(count, b.get(word) ?? 0);
  return shared / Math.max(totalA, totalB) >= 0.9;
}

/** Devolve Markdown. O que já está organizado, ou não dá para reconhecer, volta como veio. */
export function formatResume(text) {
  if (/^## /m.test(text)) return text;
  const resume = readResume(text, { keepsRepeated: true });
  if (!resume.sections.length) return text;
  const blocks = [`# ${resume.name}`, ...resume.intro, ...resume.sections.flatMap(formatSection)].filter(Boolean);
  return keepsEveryWord(resume, blocks) ? polish(blocks.join('\n\n')) : text;
}

const HEADING_LINE = /^(#{1,6})\s*(.+?)\s*#*\s*$/;
const BULLET_LINE = /^(\s*)[-*•]\s+(.*)$/;
const ORDERED_LINE = /^\s*\d+[.)]\s+/;

/**
 * Acerta só a forma do Markdown que a pessoa escreveu: quebras de linha do
 * Windows, espaços no fim da linha, linhas em branco repetidas, título sem
 * espaço depois do # e marcador de lista variado viram o padrão. Palavras,
 * ordem, subitens e listas numeradas ficam como estão.
 */
function tidyMarkdown(text) {
  const lines = [];
  for (const raw of String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) {
      if (lines.length && lines.at(-1) !== '') lines.push('');
      continue;
    }
    const heading = HEADING_LINE.exec(line.trim());
    const bullet = BULLET_LINE.exec(line);
    const tidy = heading
      ? `${heading[1]} ${heading[2].trim()}`
      : bullet
        ? `${bullet[1].replace(/\t/g, '  ')}- ${bullet[2].trim()}`
        : line.trimStart() === line
          ? line
          : line.trim();
    const previous = lines.at(-1);
    const startsBlock =
      heading ||
      ((bullet || ORDERED_LINE.test(line)) && !BULLET_LINE.test(previous ?? '') && !ORDERED_LINE.test(previous ?? ''));
    if (previous && previous !== '' && (startsBlock || HEADING_LINE.test(previous))) lines.push('');
    lines.push(tidy);
  }
  while (lines.at(-1) === '') lines.pop();
  return lines.join('\n');
}

/**
 * A formatação que vale ao salvar o currículo completo: texto puro é
 * organizado em títulos e listas; Markdown da pessoa só é acertado na forma.
 * Idempotente — salvar a versão formatada devolve a mesma versão.
 */
export function normalizeResumeFormatting(text) {
  const tidy = tidyMarkdown(text);
  return tidyMarkdown(formatResume(tidy));
}
