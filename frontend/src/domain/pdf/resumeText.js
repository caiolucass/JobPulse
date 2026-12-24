// Markdown do currículo → blocos de texto puro, na ordem de leitura.
// Só mexe na forma: nenhuma palavra some nem é inventada. Link vira texto + URL
// visível (o ATS lê a URL; a pessoa clica na anotação), tabela vira linha de
// texto, imagem vira o texto alternativo e HTML sai mantendo as palavras.

const IMAGE = /!\[([^\]]*)\]\([^)]*\)/g;
const LINK = /\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const REFERENCE_LINK = /\[([^\]]+)\]\[[^\]]*\]/g;
const AUTOLINK = /<((?:https?:\/\/|mailto:)[^>\s]+)>/g;

/**
 * Tira as tags HTML varrendo o texto, sem regex de substituição: tag aninhada ou
 * quebrada no meio (ex.: "<scr<script>ipt>") não se recompõe depois da limpeza.
 */
function stripHtmlTags(value) {
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const next = value[i + 1] ?? '';
    const afterSlash = value[i + 2] ?? '';
    const opensTag = value[i] === '<' && (/[a-zA-Z]/.test(next) || (next === '/' && /[a-zA-Z]/.test(afterSlash)));
    if (opensTag) {
      const end = value.indexOf('>', i + 1);
      if (end !== -1) {
        i = end;
        continue;
      }
    }
    out += value[i];
  }
  return out;
}

/** Limpa as marcações de uma linha, mantendo **negrito** e *itálico* para quem desenha. */
export function cleanInline(line) {
  let value = String(line);
  let previous;
  do {
    previous = value;
    value = stripHtmlTags(
      value
        .replace(IMAGE, '$1')
        .replace(LINK, (_, text, url) => {
          const cleanUrl = url.replace(/^mailto:/, '');
          return !text.trim() || text.trim() === cleanUrl ? cleanUrl : `${text.trim()} (${cleanUrl})`;
        })
        .replace(REFERENCE_LINK, '$1')
        .replace(AUTOLINK, (_, url) => url.replace(/^mailto:/, ''))
        .replace(/`([^`]+)`/g, '$1')
        .replace(/~~([^~]+)~~/g, '$1'),
    );
  } while (value !== previous);

  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
}

const TABLE_SEPARATOR = /^\|?[\s:|-]+\|?$/;
const isTableRow = (line) => line.startsWith('|') || line.endsWith('|');
const tableCells = (line) =>
  line
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cleanInline(cell))
    .filter(Boolean)
    .join(' · ');

const fold = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** A seção de destaques para a vaga não entra no documento nem na prévia dele. */
export function stripHighlightsSection(markdown) {
  const lines = [];
  let skipping = false;
  for (const raw of String(markdown ?? '').split('\n')) {
    const heading = /^(#{1,6})\s+(.*)/.exec(raw.trim());
    if (heading) {
      const level = heading[1].length;
      if (level <= 2) skipping = fold(cleanInline(heading[2])) === 'destaques para esta vaga';
    }
    if (!skipping) lines.push(raw);
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

/**
 * [{ kind, text }] com kind: name | section | entry | bullet | paragraph.
 * Linha de contato com barras ("e-mail | telefone") não é tabela: fica como está.
 */
export function parseResumeBlocks(markdown) {
  const blocks = [];
  for (const raw of stripHighlightsSection(markdown).split('\n')) {
    const line = raw.trim();
    if (!line || /^```/.test(line) || /^-{3,}$/.test(line) || /^={3,}$/.test(line)) continue;
    if (TABLE_SEPARATOR.test(line) && line.includes('-')) continue;
    const heading = /^(#{1,6})\s+(.*)/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const text = cleanInline(heading[2].replace(/\s+#+\s*$/, '')).replace(/\*\*/g, '');
      if (text) blocks.push({ kind: level === 1 ? 'name' : level === 2 ? 'section' : 'entry', text });
      continue;
    }
    const item = /^(?:[-*•]|\d+[.)])\s+(.*)/.exec(line);
    if (item) {
      const text = cleanInline(item[1]);
      if (text) blocks.push({ kind: 'bullet', text });
      continue;
    }
    const text = isTableRow(line) ? tableCells(line) : cleanInline(line.replace(/^>\s?/, ''));
    if (text) blocks.push({ kind: 'paragraph', text });
  }
  return withoutDuplicatedBlocks(blocks);
}

const MIN_DEDUPE_LENGTH = 30;
const HEADING_KINDS = new Set(['name', 'section', 'entry']);
const keyOf = ({ kind, text }) => kind + ':' + fold(text.replace(/\*\*/g, ''));

/**
 * Bloco de emprego (título + período + itens) colado de novo, idêntico, sai
 * uma vez só. O mesmo título com período ou itens diferentes é outro emprego
 * na mesma empresa — promoção, retorno — e fica inteiro.
 */
function withoutDuplicatedEntries(blocks) {
  const seen = new Set();
  const kept = [];
  for (let index = 0; index < blocks.length; index++) {
    if (blocks[index].kind !== 'entry') {
      kept.push(blocks[index]);
      continue;
    }
    let end = index + 1;
    while (end < blocks.length && !HEADING_KINDS.has(blocks[end].kind)) end++;
    const segment = blocks.slice(index, end);
    const key = segment.map(keyOf).join('\n');
    if (!seen.has(key)) {
      seen.add(key);
      kept.push(...segment);
    }
    index = end - 1;
  }
  return kept;
}

/**
 * Currículo colado duas vezes no Markdown (importação repetida, resposta da IA
 * duplicada) sai uma vez só no documento. Nome e seção repetidos somem;
 * parágrafo ou item longo idêntico ao que já saiu também. Título de emprego
 * repetido só some na duplicata contígua verdadeira (o mesmo título duas
 * vezes seguidas) ou no bloco idêntico acima — repetido com outro período é
 * legítimo. Item curto pode repetir de verdade (a mesma tecnologia em
 * competências e certificações), então fica.
 */
function withoutDuplicatedBlocks(blocks) {
  const seenHeadings = new Set();
  const seenLong = new Set();
  const kept = [];
  for (const block of withoutDuplicatedEntries(blocks)) {
    const key = fold(block.text.replace(/\*\*/g, ''));
    if (!key) continue;
    const previous = kept.at(-1);
    if (previous && HEADING_KINDS.has(block.kind) && keyOf(previous) === keyOf(block)) continue;
    if (block.kind === 'name' || block.kind === 'section') {
      if (seenHeadings.has(key)) continue;
      seenHeadings.add(key);
      seenLong.add(key);
    } else if (block.kind !== 'entry') {
      if (seenHeadings.has(key)) continue;
      if (key.length >= MIN_DEDUPE_LENGTH) {
        if (seenLong.has(key)) continue;
        seenLong.add(key);
      }
    }
    kept.push(block);
  }
  return kept;
}

const EMAIL = /^[\w.+-]+@[\w-]+(?:\.[a-z]{2,})+$/i;
const DOMAIN = /^(?:www\.)?[\w-]+(?:\.[\w-]+)+(?:\/\S*)?$/i;

/**
 * Uma palavra da linha é link? Devolve o endereço clicável ou ''.
 * Só https e e-mail: o que não dá para confirmar fica só como texto.
 */
export function linkOf(word) {
  const clean = String(word)
    .replace(/^[([{<]+/, '')
    .replace(/[)\]}>.,;:]+$/, '');
  if (EMAIL.test(clean)) return `mailto:${clean}`;
  const candidate = /^https?:\/\//i.test(clean)
    ? clean
    : DOMAIN.test(clean) && clean.includes('/')
      ? `https://${clean}`
      : '';
  if (!candidate) return '';
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}
