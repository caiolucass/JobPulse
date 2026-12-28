// Organiza o texto que sai de um PDF em títulos e listas. Só mexe na forma: as palavras são as mesmas.
import { isResumeSectionTitle, readResume } from './resumeStructure.js';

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
  if (entries.length)
    return [
      ...items.filter(({ isBullet }) => !isBullet).map(({ text }) => text),
      items
        .filter(({ isBullet }) => isBullet)
        .map(({ text }) => bullet(text))
        .join('\n'),
      ...entries.flatMap(formatEntry),
    ];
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
 * palavra evita colar a segunda cópia no fim da primeira. A comparação é na
 * forma organizada dos dois lados — texto puro contra Markdown organizado
 * difere em títulos e marcadores e caía para ~94% sendo o mesmo currículo —
 * e o limiar é alto: currículo atualizado, com emprego ou curso novo, passa
 * fácil de 90% de palavras em comum e não pode ser recusado como repetido.
 * Só o duplicado exato, ou quase (98%+), é reconhecido como o mesmo.
 */
export function isSameResumeText(current, imported) {
  const exact = (text) =>
    String(text ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  if (exact(current) && exact(current) === exact(imported)) return true;
  const a = wordCounts(formatResume(String(current ?? '')));
  const b = wordCounts(formatResume(String(imported ?? '')));
  const total = (counts) => [...counts.values()].reduce((sum, count) => sum + count, 0);
  const [totalA, totalB] = [total(a), total(b)];
  if (Math.min(totalA, totalB) < 40) return false;
  let shared = 0;
  for (const [word, count] of a) shared += Math.min(count, b.get(word) ?? 0);
  return shared / Math.max(totalA, totalB) >= 0.98;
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

const SUMMARY_TITLE = /^(resumo( profissional)?|sobre( mim)?|perfil( profissional)?|summary|about)$/i;
const EXPERIENCE_TITLE = /^(experi[eê]ncias?( profissional| profissionais)?|(work |professional )?experience)$/i;
const DATE_LINE =
  /^(?:jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[a-zç]*\.?\s+(?:de\s+)?\d{4}\b|^\d{4}\b/i;
const CONNECTOR_END = /\b(e|a|o|de|do|da|dos|das|com|para|em|no|na|nos|nas|ao|à|aos|às)$/i;

/**
 * Texto salvo meio Markdown, meio PDF: uma seção já tem ##, outra ficou com o
 * título solto e as frases quebradas linha a linha. Sem isto, o formatador
 * via o ## e devolvia tudo como estava — o campo nunca virava Markdown.
 * Aqui só a forma muda: título conhecido ganha ##, o nome ganha # e a quebra
 * de linha do PDF volta para a frase. Nenhuma palavra muda nem sai do lugar.
 */
function completeMixedMarkdown(text) {
  if (!/^## /m.test(text)) return text;
  const lines = text.split('\n');
  const hasName = lines.some((line) => /^# /.test(line));
  // Markdown puro da pessoa fica como ela escreveu: só completa quando há
  // sinal de mistura — título de seção solto, marcador de PDF ou nome sem #.
  const firstContent = lines.find((line) => line.trim()) ?? '';
  const isMixed =
    lines.some((line) => isResumeSectionTitle(line) || /^\s*•\s+/.test(line)) ||
    (!hasName && !!firstContent && !/^#/.test(firstContent));
  if (!isMixed) return text;
  const out = [];
  let section = '';
  let isFirstLine = true;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const heading = /^#{1,6} (.+)$/.exec(trimmed);
    if (heading) {
      section = heading[1].trim();
      out.push(trimmed);
      isFirstLine = false;
      continue;
    }
    if (isResumeSectionTitle(trimmed)) {
      section = trimmed.replace(/:$/, '');
      out.push(`## ${section}`);
      isFirstLine = false;
      continue;
    }
    if (isFirstLine && !hasName && trimmed.split(/\s+/).length <= 6 && !/[@.:;]$/.test(trimmed)) {
      out.push(`# ${trimmed}`);
      isFirstLine = false;
      continue;
    }
    isFirstLine = false;
    const previous = out.at(-1);
    const isBullet = /^(\s*)(- |\d+[.)] )/.test(line);
    const canJoin =
      previous &&
      previous !== '' &&
      !/^#{1,6} /.test(previous) &&
      !isBullet &&
      (previous.startsWith('- ') ||
        SUMMARY_TITLE.test(section) ||
        (!EXPERIENCE_TITLE.test(section) &&
          !DATE_LINE.test(trimmed) &&
          !/[.!?:;]$/.test(previous) &&
          (/^[\p{Ll}\d]/u.test(trimmed) || CONNECTOR_END.test(previous))));
    if (canJoin) out[out.length - 1] = `${previous} ${trimmed}`;
    else out.push(line);
  }
  return out.join('\n');
}

const foldWords = (text) =>
  new Set(
    String(text ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? [],
  );

/**
 * Currículo já salvo com a cópia nova colada no fim da antiga (a importação
 * incluía o texto em vez de substituir): o campo duplicava e quem valia na
 * geração era a cópia antiga, porque a leitura corta o recomeço. Aqui o
 * recomeço é reconhecido — o nome da pessoa de novo, com ou sem separador
 * antes, 70%+ das palavras em comum e tamanho parecido — e fica só a
 * cópia mais recente, a do fim. Anexo ou seção nova com palavras próprias
 * não é cópia e fica.
 */
function withoutAppendedCopy(text) {
  // Teto de trabalho: texto gigante não trava a aba ao salvar.
  if (text.length > 200_000) return text;
  let current = text;
  for (let removals = 0; removals < 4; removals++) {
    const lines = current.split('\n');
    const first =
      lines
        .find((line) => line.trim())
        ?.trim()
        .replace(/^#\s+/, '') ?? '';
    const restartAt = lines.findIndex((line, index) => {
      if (!index || !line.trim()) return false;
      const trimmed = line.trim();
      if (/^-{3,}$/.test(trimmed)) {
        const next =
          lines
            .slice(index + 1)
            .find((later) => later.trim())
            ?.trim() ?? '';
        return next.replace(/^#\s+/, '') === first;
      }
      // Sem o separador que a importação antiga punha, nada é apagado:
      // nome repetido pode ser texto legítimo da pessoa.
      return false;
    });
    if (restartAt < 0) return current;
    const cut = /^-{3,}$/.test(lines[restartAt].trim()) ? restartAt + 1 : restartAt;
    const before = lines.slice(0, restartAt).join('\n');
    const after = lines.slice(cut).join('\n').trim();
    const [wordsBefore, wordsAfter] = [foldWords(before), foldWords(after)];
    const shared = [...wordsAfter].filter((word) => wordsBefore.has(word)).length;
    const sectionsOf = (part) =>
      new Set([...part.matchAll(/^##\s+(.+)$/gm)].map((match) => match[1].trim().toLowerCase()));
    const [sectionsBefore, sectionsAfter] = [sectionsOf(before), sectionsOf(after)];
    const mirrored =
      sectionsBefore.size < 2 ||
      [...sectionsBefore].filter((title) => sectionsAfter.has(title)).length >= sectionsBefore.size / 2;
    const isCopy =
      wordsBefore.size >= 20 &&
      wordsAfter.size >= 20 &&
      wordsAfter.size >= wordsBefore.size * 0.6 &&
      wordsAfter.size <= wordsBefore.size * 1.4 &&
      shared / Math.max(wordsBefore.size, wordsAfter.size) >= 0.6 &&
      mirrored;
    if (!isCopy) return current;
    current = after;
  }
  return current;
}

/**
 * A formatação que vale ao salvar o currículo completo: texto puro é
 * organizado em títulos e listas; Markdown da pessoa só é acertado na forma,
 * e o texto misto (Markdown + quebras de PDF) é completado até virar
 * Markdown de verdade. Cópia colada no fim da antiga sai, ficando a mais
 * recente. Idempotente — salvar a versão formatada devolve a mesma versão.
 */
export function normalizeResumeFormatting(text) {
  const tidy = withoutAppendedCopy(tidyMarkdown(text));
  return tidyMarkdown(completeMixedMarkdown(formatResume(tidy)));
}

/** O texto traz uma cópia colada no fim da outra, que salvar vai remover? */
export const hasAppendedResumeCopy = (text) => {
  const tidy = tidyMarkdown(text);
  return withoutAppendedCopy(tidy) !== tidy;
};
