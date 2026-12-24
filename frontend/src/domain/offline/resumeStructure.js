// Lê o currículo base, em Markdown ou no texto que sai de um PDF, e separa em partes. Não muda nenhuma palavra.

const SECTIONS = [
  ['summary', /^(resumo( profissional)?|sobre( mim)?|perfil( profissional)?|summary|about)$/i],
  ['skills', /^((principais |top )?(compet[eê]ncias|skills|habilidades|tecnologias)( t[eé]cnicas| principais)?)$/i],
  ['experience', /^(experi[eê]ncias?( profissional| profissionais)?|(work |professional )?experience)$/i],
  ['education', /^(forma[cç][aã]o( acad[eê]mica)?|educa[cç][aã]o|education)$/i],
  ['certifications', /^(certifica[cç][oõ]es|certifications|cursos( e certifica[cç][oõ]es)?)$/i],
  ['languages', /^(idiomas|languages)$/i],
  ['contact', /^(contatos?|contact)$/i],
];
const MONTH = '(?:jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[a-zç]*\\.?';
const DATE = `(?:${MONTH}|\\d{1,2})(?: de |/| )\\s*\\d{4}`;
// Período só com anos ("2020 - 2023", "2020 – atual") também marca emprego.
const YEAR = '(?:19|20)\\d{2}';
const SEPARATOR = '(?:\\s*(?:-|–|—|até|to)\\s*|\\s+a\\s+)';
const PRESENT = '(?:atual|presente?|o momento|hoje|now)';
const PERIOD = new RegExp(
  `^(?:${DATE}${SEPARATOR}(?:${DATE}|${PRESENT})|${YEAR}${SEPARATOR}(?:${YEAR}|${PRESENT}))\\b.*$`,
  'i',
);
const DURATION = /^\d+ (anos?|m[eê]s(es)?|years?|yrs?|months?|mos?)\b/i;
const PAGE_NUMBER = /^(page|p[aá]gina) \d+ (of|de) \d+$/i;
const BULLET = /^[-*•]\s+/;
const MAX_PLACE = 70;

const sectionKind = (line) => SECTIONS.find(([, pattern]) => pattern.test(line.replace(/:$/, '')))?.[0];
/** A linha solta é o título de uma seção conhecida do currículo? */
export const isResumeSectionTitle = (line) => !!sectionKind(String(line ?? '').trim());
const isPlace = (line) => !!line && line.length < MAX_PLACE && line.includes(',') && !/[.:]$/.test(line);

/** Uma linha quebrada pelo PDF volta para a frase dela; cada marcador começa um item novo. */
function joinWrapped(lines) {
  const items = [];
  for (const line of lines.filter(Boolean)) {
    const isBullet = BULLET.test(line);
    const text = line.replace(BULLET, '');
    if (isBullet || !items.length) items.push({ isBullet, text });
    else items.at(-1).text += ' ' + text;
  }
  return items;
}

const toEntry = (heading, details, items) => ({
  heading,
  details,
  paragraphs: items.filter(({ isBullet }) => !isBullet).map(({ text }) => text),
  bullets: items.filter(({ isBullet }) => isBullet).map(({ text }) => text),
});

/**
 * No texto do PDF, o período marca o emprego: empresa e cargo vêm antes dele,
 * e o local, depois. Empresa e cargo podem vir em linhas separadas
 * (LinkedIn) ou na mesma linha, "Empresa | Cargo" — nesse formato o primeiro
 * emprego tem só uma linha antes do período, e exigi-la em duas cortava o
 * emprego inteiro do currículo gerado.
 */
function plainEntries(section) {
  const lines = section.filter(Boolean);
  const isHeading = (line) =>
    !!line && !BULLET.test(line) && line.length < 100 && !/[.:;]$/.test(line) && / \| | — | – /.test(line);

  const starts = lines.flatMap((line, index) => {
    if (!PERIOD.test(line) || index < 1) return [];
    if (isHeading(lines[index - 1])) return [{ company: index - 1, period: index, heading: lines[index - 1] }];
    if (index >= 2 && DURATION.test(lines[index - 1]) && isHeading(lines[index - 2]))
      return [{ company: index - 2, period: index, heading: lines[index - 2] }];
    if (index < 2 || BULLET.test(lines[index - 1]) || BULLET.test(lines[index - 2])) return [];
    const company = DURATION.test(lines[index - 2]) && index > 2 ? index - 3 : index - 2;
    return [{ company, period: index, heading: `${lines[company]} | ${lines[periodRole(lines, company, index)]}` }];
  });
  const entries = starts.map(({ company, period, heading }, index) => {
    const hasPlace = isPlace(lines[period + 1]);
    const end = starts[index + 1]?.company ?? lines.length;
    return toEntry(
      heading,
      [
        ...lines.slice(company + 1, period).filter((line) => !heading.includes(line)),
        lines[period],
        ...(hasPlace ? [lines[period + 1]] : []),
      ],
      joinWrapped(lines.slice(period + (hasPlace ? 2 : 1), end)),
    );
  });
  return { entries, preamble: lines.slice(0, starts[0]?.company ?? lines.length) };
}

/** Cargo é a última linha antes do período, pulando a duração quando ela vem depois dele. */
const periodRole = (lines, company, period) =>
  DURATION.test(lines[period - 1]) && period - company > 2 ? period - 2 : period - 1;

function markdownEntries(lines) {
  const starts = lines.flatMap((line, index) => (line.startsWith('### ') ? [index] : []));
  const entries = starts.map((start, index) => {
    const body = lines.slice(start + 1, starts[index + 1]).filter(Boolean);
    const firstBullet = body.findIndex((line) => BULLET.test(line));
    const intro = firstBullet < 0 ? body : body.slice(0, firstBullet);
    const isDetail = (line) => line.startsWith('**') || PERIOD.test(line);
    const paragraphs = intro.filter((line) => !isDetail(line)).map((text) => ({ isBullet: false, text }));
    const bullets = firstBullet < 0 ? [] : joinWrapped(body.slice(firstBullet));
    return toEntry(lines[start].slice(4), intro.filter(isDetail), [...paragraphs, ...bullets]);
  });
  return { entries, preamble: lines.slice(0, starts[0] ?? lines.length).filter(Boolean) };
}

function toSection({ kind, title, lines }, isMarkdown) {
  const { entries, preamble } =
    kind === 'experience' ? (isMarkdown ? markdownEntries : plainEntries)(lines) : { entries: [], preamble: lines };
  // Texto antes do primeiro emprego reconhecido continua na seção: reconhecer
  // os empregos não pode apagar o que ficou fora do padrão.
  return { kind, title, lines: lines.filter(Boolean), entries, items: joinWrapped(preamble) };
}

const EMAIL = /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/;
const PHONE = /\+?\d{0,3}\s?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/;
/** Ancorados: um domínio parecido, como falso-linkedin.com, não passa. */
const LINKEDIN = /^(?:https:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w%-]+\/?$/i;
const GITHUB = /^(?:https:\/\/)?(?:www\.)?github\.com\/[\w-]+\/?$/i;

function readContact(text) {
  const joined = text.replace(/-\n\s*/g, '-');
  const words = joined.split(/[\s|·•()<>[\]]+/).map((word) => word.replace(/[.,;:]+$/, ''));
  const find = (pattern) => words.find((word) => pattern.test(word)) ?? '';
  return [find(EMAIL), PHONE.exec(joined)?.[0].trim() ?? '', find(LINKEDIN), find(GITHUB)].filter(Boolean);
}

const fold = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * O PDF do LinkedIn repete as competências na lateral e o currículo base pode
 * vir colado duas vezes: a cópia some e fica a parte mais completa, no empate
 * a primeira. Cópia é título igual ou conteúdo quase idêntico (o menor quase
 * todo dentro do maior). Seção menor do mesmo tipo com título e conteúdo
 * próprios — Habilidades ao lado de Competências, Cursos ao lado de
 * Certificações — é parte do currículo e fica.
 */
function withoutRepeated(sections) {
  const sizeOf = ({ lines }) => lines.join(' ').length;
  const wordsOf = ({ lines }) => new Set(fold(lines.join(' ')).split(' ').filter(Boolean));
  const isCopyOf = (section, other) => {
    if (section.kind !== other.kind) return false;
    if (fold(section.title) === fold(other.title)) return true;
    if (section.kind === 'other') return false;
    const words = wordsOf(section);
    if (!words.size) return true;
    const otherWords = wordsOf(other);
    return [...words].filter((word) => otherWords.has(word)).length / words.size >= 0.9;
  };
  return sections.filter(
    (section, index) =>
      !sections.some(
        (other, otherIndex) =>
          otherIndex !== index &&
          isCopyOf(section, other) &&
          (sizeOf(other) > sizeOf(section) || (sizeOf(other) === sizeOf(section) && otherIndex < index)),
      ),
  );
}

/**
 * Segunda cópia do currículo colada dentro da última seção (a importação
 * incluía o texto no fim do que já existia): o recomeço — separador, nome de
 * novo ou título de seção que já passou — corta a seção ali. Sem isso, a
 * cópia inteira saía de novo depois de Certificações.
 */
function withoutRestartedCopy(sections, name, head) {
  const seenKinds = new Set();
  const wordsOf = (lines) => new Set(fold(lines.join(' ')).split(' ').filter(Boolean));
  const earlier = wordsOf(head);
  for (const section of sections) {
    // Só corta quando o resto repete o que já passou: um subtítulo solto
    // ("Cursos" dentro de Certificações) não apaga o que vem depois dele.
    const repeatsEarlier = (index) => {
      const rest = wordsOf(section.lines.slice(index));
      if (rest.size < 4) return false;
      const shared = [...rest].filter((word) => earlier.has(word)).length;
      return shared / rest.size >= 0.5;
    };
    const isRestart = (line, index) => {
      if (/^#\s+/.test(line)) return true;
      if (/^-{3,}$/.test(line))
        return section.lines
          .slice(index + 1)
          .some((later) => /^#\s+/.test(later) || (name && fold(later) === fold(name)) || sectionKind(later));
      if (name && fold(line) === fold(name)) return repeatsEarlier(index);
      const kind = sectionKind(line);
      return !!kind && (kind === section.kind || seenKinds.has(kind)) && repeatsEarlier(index);
    };
    const cut = section.lines.findIndex(isRestart);
    if (cut >= 0) section.lines = section.lines.slice(0, cut);
    seenKinds.add(section.kind);
    for (const word of wordsOf([section.title, ...section.lines])) earlier.add(word);
  }
  return sections;
}

/** { name, intro, contact, sections: [{ kind, title, lines, entries, items }] } */
export function readResume(text, { keepsRepeated = false } = {}) {
  const source = String(text).replace(/\r/g, '');
  const isMarkdown = /^## /m.test(source);
  // Se o PDF usa •, um traço no começo da linha é só o resto de uma frase quebrada.
  const usesDots = !isMarkdown && source.includes('•');
  const lines = (usesDots ? source.replace(/^[-*] /gm, '– ').replace(/\s*•\s*/g, '\n• ') : source)

    .replace(/([.!?]) ?((?:Principais )?Compet[eê]ncias t[eé]cnicas)\n(?=•)/gi, '$1\n$2\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => !PAGE_NUMBER.test(line));
  const head = [];
  const sections = [];
  for (const line of lines) {
    const title = isMarkdown ? /^## (.+)/.exec(line)?.[1] : line;
    const kind = title && sectionKind(title);
    if (kind || (isMarkdown && title))
      sections.push({ kind: kind ?? 'other', title: title.replace(/:$/, ''), lines: [] });
    else (sections.at(-1)?.lines ?? head).push(line);
  }
  const [name = '', ...intro] = head.filter(Boolean).map((line) => line.replace(/^# /, ''));
  const parsed = withoutRestartedCopy(sections, name, head).map((section) => toSection(section, isMarkdown));
  return {
    name,
    intro,
    contact: readContact(source),
    sections: keepsRepeated ? parsed : withoutRepeated(parsed),
  };
}

/** Toda frase do currículo, para achar a prova de cada requisito: o que foi feito num emprego vem primeiro. */
export const listStatements = ({ sections }) => [
  ...sections.flatMap(({ entries }) => entries.flatMap(({ paragraphs, bullets }) => [...bullets, ...paragraphs])),
  ...sections.flatMap(({ items }) => items.map(({ text }) => text)),
];
