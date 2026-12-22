// Currículo em PDF com texto de verdade: dá para selecionar, copiar e ler por sistemas de triagem (ATS).
import { measure } from './fontMetrics.js';
import { buildPdf, literal } from './pdfDocument.js';
import { encodeWinAnsi } from './winAnsi.js';

const MM = 72 / 25.4;
const PAGE = { width: 210 * MM, height: 297 * MM };
const MARGIN = 17 * MM;
const LINE_HEIGHT = 1.36;
const SPACE = 32;
const BULLET = '(\\225)';
const FONTS = { regular: 'F1', bold: 'F2' };

const STYLES = {
  name: { size: 19, bold: true, after: 2 },
  section: { size: 12, bold: true, before: 11, after: 5, rule: true, keepWithNext: 34 },
  entry: { size: 10.5, bold: true, before: 6, after: 1, keepWithNext: 16 },
  bullet: { size: 10, indent: 12, bullet: true, after: 1.6 },
  paragraph: { size: 10, after: 2 },
};
const HEADING_STYLES = [STYLES.name, STYLES.section, STYLES.entry];

const point = (value) => value.toFixed(2);

/** "a **b** c" → palavras com o peso de cada uma. attached: colada na anterior, sem espaço. */
function toWords(line, isBold) {
  const words = [];
  let bold = isBold;
  let attached = false;
  for (const part of line.split(/(\*\*)/)) {
    if (part === '**') {
      bold = isBold || !bold;
      continue;
    }
    const withoutItalics = part.replace(/(^|\W)\*([^*]+)\*(?=\W|$)/g, '$1$2');
    for (const token of withoutItalics.split(/(\s+)/).filter(Boolean)) {
      const isSpace = !token.trim();
      if (!isSpace) words.push({ codes: encodeWinAnsi(token), weight: bold ? 'bold' : 'regular', attached });
      attached = !isSpace;
    }
  }
  return words.filter((word) => word.codes.length);
}

/** Uma palavra maior que a linha, como um link longo, quebra onde couber. */
function splitWord(word, size, width) {
  const pieces = [];
  let { codes } = word;
  while (measure(codes, word.weight, size) > width) {
    let end = codes.length;
    while (end > 1 && measure(codes.slice(0, end), word.weight, size) > width) end--;
    pieces.push({ ...word, codes: codes.slice(0, end) });
    codes = codes.slice(end);
  }
  return [...pieces, { ...word, codes }];
}

/** Distribui as palavras em linhas e guarda a posição de cada uma. */
function wrap(words, size, width) {
  const lines = [[]];
  let x = 0;
  for (const word of words.flatMap((item) => splitWord(item, size, width))) {
    const wordWidth = measure(word.codes, word.weight, size);
    const isFirst = !lines.at(-1).length;
    const gap = isFirst || word.attached ? 0 : measure([SPACE], word.weight, size);
    if (!isFirst && x + gap + wordWidth > width) {
      lines.push([]);
      x = 0;
    } else {
      x += gap;
    }
    lines.at(-1).push({ ...word, x });
    x += wordWidth;
  }
  return lines;
}

/** Junta palavras seguidas do mesmo peso, com os espaços dentro: quem copia recebe as palavras separadas. */
function toRuns(line) {
  const runs = [];
  for (const word of line) {
    const previous = runs.at(-1);
    if (previous && !word.attached) previous.codes.push(SPACE);
    if (previous?.weight === word.weight) previous.codes.push(...word.codes);
    else runs.push({ weight: word.weight, x: word.x, codes: [...word.codes] });
  }
  return runs;
}

const drawText = (font, size, x, y, text) => `BT /${font} ${size} Tf ${point(x)} ${point(y)} Td ${text} Tj ET`;

class ResumeLayout {
  pages = [];

  constructor() {
    this.addPage();
  }

  addPage() {
    this.pages.push([]);
    this.y = PAGE.height - MARGIN;
  }

  draw(command) {
    this.pages.at(-1).push(command);
  }

  addBlock(text, { size, bold = false, indent = 0, before = 0, after = 0, bullet, rule, keepWithNext = 0 }) {
    const lineHeight = size * LINE_HEIGHT;
    const left = MARGIN + indent;
    const lines = wrap(toWords(text, bold), size, PAGE.width - MARGIN - left);
    if (!lines[0].length) return;
    const isAtTop = this.y === PAGE.height - MARGIN;
    if (!isAtTop) this.y -= before;
    // Título nunca fica sozinho no pé da página.
    if (this.y - lineHeight * Math.min(lines.length, 2) - keepWithNext < MARGIN) this.addPage();
    lines.forEach((line, index) => {
      if (this.y - lineHeight < MARGIN) this.addPage();
      this.y -= lineHeight;
      const baseline = this.y + size * 0.3;
      if (bullet && index === 0) this.draw(drawText(FONTS.regular, size, left - 10, baseline, BULLET));
      for (const run of toRuns(line)) {
        this.draw(drawText(FONTS[run.weight], size, left + run.x, baseline, literal(run.codes)));
      }
    });
    if (rule) this.addRule();
    this.y -= after;
  }

  addRule() {
    this.y -= 3;
    this.draw(`0.6 G 0.6 w ${point(MARGIN)} ${point(this.y)} m ${point(PAGE.width - MARGIN)} ${point(this.y)} l S`);
  }

  numberPages() {
    if (this.pages.length < 2) return;
    this.pages.forEach((commands, index) => {
      const codes = encodeWinAnsi(`${index + 1} de ${this.pages.length}`);
      const x = PAGE.width - MARGIN - measure(codes, 'regular', 8);
      commands.push('0.4 g', drawText(FONTS.regular, 8, x, MARGIN / 2, literal(codes)));
    });
  }
}

function styleOf(line) {
  const heading = /^(#{1,6})\s+(.*)/.exec(line);
  if (heading) return [heading[2], HEADING_STYLES[Math.min(heading[1].length, HEADING_STYLES.length) - 1]];
  const item = /^[-*•]\s+(.*)/.exec(line);
  return item ? [item[1], STYLES.bullet] : [line, STYLES.paragraph];
}

/** Markdown do currículo → Uint8Array de um PDF A4. */
export function renderResumePdf(markdown, { title = 'Currículo', author = '' } = {}) {
  const layout = new ResumeLayout();
  const lines = String(markdown ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^-{3,}$/.test(line));
  for (const line of lines) layout.addBlock(...styleOf(line));
  layout.numberPages();
  return buildPdf(layout.pages, { ...PAGE, title, author });
}
