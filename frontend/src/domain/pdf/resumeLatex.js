// Markdown do currículo → LaTeX completo, pronto para compilar com tectonic
// ou pdflatex. Coluna única, sem tabela nem caixa lateral: a ordem de leitura
// do PDF é a ordem do texto, que é o que o ATS lê. Só pacotes básicos
// (fontenc, lmodern, hyperref) para compilar em qualquer instalação, e o
// motor embute as fontes no PDF.
import { linkOf, parseResumeBlocks } from './resumeText.js';

const REPLACEMENTS = new Map([
  ['→', '->'],
  ['←', '<-'],
  ['≥', '>='],
  ['≤', '<='],
  ['✓', '-'],
  ['●', '•'],
  ['\u00a0', ' '],
]);
const ESCAPES = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  $: '\\$',
  '&': '\\&',
  '#': '\\#',
  '^': '\\textasciicircum{}',
  _: '\\_',
  '~': '\\textasciitilde{}',
  '%': '\\%',
};

/** Texto seguro para LaTeX: especial vira comando escapado, nada do currículo vira instrução. */
export function escapeLatex(text) {
  const plain = [...String(text)]
    .map((character) => REPLACEMENTS.get(character) ?? character)
    // Fora do latim e da pontuação comum o pdflatex não tem glifo: some, como no PDF padrão.
    .filter((character) => character.codePointAt(0) < 0x250 || '–—“”‘’…·•'.includes(character))
    .join('');
  return plain.replace(/[\\{}$&#^_~%]/g, (character) => ESCAPES[character]);
}

const href = (url, visible) =>
  `\\href{${String(url).replace(/[\\%#]/g, (character) =>
    character === '\\' ? '\\textbackslash{}' : character === '%' ? '\\%' : '\\#',
  )}}{${escapeLatex(visible)}}`;

/** Negrito/itálico do Markdown e links clicáveis com a URL visível. */
function inline(text) {
  const linked = String(text)
    .split(/(\s+)/)
    .map((word) => {
      const url = linkOf(word.replace(/\*\*/g, ''));
      return url ? href(url, word) : escapeLatex(word);
    })
    .join('');
  return linked.replace(/\*\*([^*]+)\*\*/g, '\\textbf{$1}').replace(/(^|\W)\*([^*]+)\*(?=\W|$)/g, '$1\\textit{$2}');
}

const PREAMBLE = (title, author) => `% Currículo gerado pelo JobPulse a partir do Markdown conferido contra o cv.md.
% Compile com tectonic ou pdflatex. Coluna única, texto extraível na ordem de leitura.
\\documentclass[11pt,a4paper]{article}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}
\\usepackage[hidelinks,unicode=true]{hyperref}
\\hypersetup{pdftitle={${escapeLatex(title)}},pdfauthor={${escapeLatex(author)}},pdfsubject={Currículo},pdfkeywords={currículo, CV}}
% Mapa glifo → Unicode no pdflatex: copiar e o ATS leem o acento certo.
\\ifdefined\\pdfgentounicode\\input{glyphtounicode}\\pdfgentounicode=1\\fi
\\setlength{\\oddsidemargin}{-0.4in}
\\setlength{\\evensidemargin}{-0.4in}
\\setlength{\\textwidth}{7.1in}
\\setlength{\\topmargin}{-0.6in}
\\setlength{\\textheight}{10.2in}
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{4pt}
\\pagestyle{empty}
\\raggedright
\\newcommand{\\cvsection}[1]{\\vspace{10pt}{\\large\\bfseries #1}\\par\\vspace{2pt}\\hrule\\vspace{6pt}}
\\newcommand{\\cventry}[1]{\\vspace{6pt}{\\bfseries #1}\\par}
\\begin{document}
`;

/** Markdown do currículo → texto .tex completo. */
export function renderResumeLatex(markdown, { title = 'Currículo', author = '' } = {}) {
  const lines = [PREAMBLE(title, author)];
  let inList = false;
  const closeList = () => {
    if (inList) lines.push('\\end{itemize}');
    inList = false;
  };
  for (const block of parseResumeBlocks(markdown)) {
    if (block.kind !== 'bullet') closeList();
    if (block.kind === 'name') lines.push(`{\\LARGE\\bfseries ${inline(block.text)}}\\par\\vspace{4pt}`);
    else if (block.kind === 'section') lines.push(`\\cvsection{${inline(block.text)}}`);
    else if (block.kind === 'entry') lines.push(`\\cventry{${inline(block.text)}}`);
    else if (block.kind === 'bullet') {
      if (!inList) lines.push('\\begin{itemize}\\setlength{\\itemsep}{1pt}\\setlength{\\parskip}{0pt}');
      inList = true;
      lines.push(`\\item ${inline(block.text)}`);
    } else lines.push(`${inline(block.text)}\\par`);
  }
  closeList();
  lines.push('\\end{document}', '');
  return lines.join('\n');
}
