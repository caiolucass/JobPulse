// Formata a descrição crua da vaga em blocos legíveis, sem inventar texto:
// seções conhecidas viram título, listas viram itens, parágrafos longos quebram.
// Texto de fora continua dado: quem mostra é o React, como texto.

const HEADINGS = [
  'Responsabilidades e Atribuições',
  'Responsabilidades',
  'Requisitos e qualificações',
  'Requisitos e Qualificações',
  'Requisitos',
  'Qualificações',
  'O que você vai fazer',
  'O que buscamos',
  'O que esperamos',
  'Sobre a vaga',
  'Sobre a empresa',
  'Sobre nós',
  'Benefícios',
  'Diferenciais',
  'Informações adicionais',
  'Description',
  'Responsibilities',
  'Requirements',
  'Qualifications',
  'Benefits',
  'About the role',
  'About us',
];

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Título de seção colado no bloco: depois de fim de frase ou de quebra, e
// seguido de dois-pontos, quebra ou palavra nova (ex.: "…Tecnologia.
// Responsabilidades e Atribuições Desenvolvimento Desenvolver…").
const GLUED_HEADING = new RegExp(
  String.raw`(?<=[.!?]\s|\n)\s*(${HEADINGS.map(escapeRegExp).join('|')})\s*:?\s+(?=[A-ZÀ-Ú0-9"“'(•\-])`,
  'g',
);

const BULLET = /^\s*(?:[-•*▪·]|\d{1,2}[.)])\s+(.*)$/;
const SOURCE = /^Fonte:\s*([^\n.;]{1,60}?)(?:\s+(#\S+))?\s+(?=[A-ZÀ-Ú])/;
const MAX_SENTENCES = 3;
const LONG_PARAGRAPH = 420;

const splitSentences = (text) =>
  text
    .split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9"“'(#])/)
    .map((part) => part.trim())
    .filter(Boolean);

const paragraphBlocks = (text) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  // Enumeração longa com ponto e vírgula é lista disfarçada de parágrafo.
  const parts = clean.split(/;\s+/).map((part) => part.replace(/[.;]$/, '').trim());
  if (parts.length >= 4 && parts.every((part) => part.length > 12)) {
    return [{ type: 'list', items: parts }];
  }
  if (clean.length <= LONG_PARAGRAPH) return [{ type: 'paragraph', text: clean }];
  const blocks = [];
  const sentences = splitSentences(clean);
  for (let index = 0; index < sentences.length; index += MAX_SENTENCES) {
    blocks.push({ type: 'paragraph', text: sentences.slice(index, index + MAX_SENTENCES).join(' ') });
  }
  return blocks;
};

const lineBlocks = (lines) => {
  const blocks = [];
  let paragraph = [];
  let items = [];
  const flushParagraph = () => {
    blocks.push(...paragraphBlocks(paragraph.join(' ')));
    paragraph = [];
  };
  const flushItems = () => {
    if (items.length) blocks.push({ type: 'list', items });
    items = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushItems();
      continue;
    }
    const bullet = line.match(BULLET);
    if (bullet) {
      flushParagraph();
      items.push(bullet[1].trim());
      continue;
    }
    flushItems();
    const heading = HEADINGS.find(
      (name) => line.toLowerCase() === name.toLowerCase() || line.toLowerCase() === `${name.toLowerCase()}:`,
    );
    if (heading) {
      flushParagraph();
      blocks.push({ type: 'heading', text: heading });
      continue;
    }
    paragraph.push(line);
  }
  flushParagraph();
  flushItems();
  return blocks;
};

/** Descrição crua → [{type: 'meta'|'heading'|'paragraph', text} | {type:'list', items}] */
export function formatJobDescription(description) {
  let text = String(description || '')
    .replace(/\r\n?/g, '\n')
    .trim();
  if (!text) return [];
  const blocks = [];
  const source = text.match(SOURCE);
  if (source) {
    blocks.push({ type: 'meta', text: `Fonte: ${source[1].trim()}${source[2] ? ' ' + source[2] : ''}` });
    text = text.slice(source[0].length);
  }
  text = text.replace(GLUED_HEADING, '\n\n$1\n\n');
  return [...blocks, ...lineBlocks(text.split('\n'))];
}
