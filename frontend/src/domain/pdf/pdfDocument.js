// Monta o arquivo PDF: objetos, tabela de referências e escapes. Não sabe nada de currículo.
const HEADER = '%PDF-1.7\n';
const FIRST_PAGE_OBJECT = 6;
const ESCAPED = new Set([40, 41, 92]); // ( ) \

/** Códigos WinAnsi → texto literal do PDF. Escapar aqui impede que um currículo vire comando. */
export function literal(codes) {
  const escape = (code) => {
    if (ESCAPED.has(code)) return '\\' + String.fromCharCode(code);
    return code > 126 ? '\\' + code.toString(8).padStart(3, '0') : String.fromCharCode(code);
  };
  return '(' + codes.map(escape).join('') + ')';
}

const utf16 = (text) =>
  '<FEFF' +
  Array.from({ length: text.length }, (_, index) => text.charCodeAt(index).toString(16).padStart(4, '0'))
    .join('')
    .toUpperCase() +
  '>';

const font = (name) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;

/** pages: lista de comandos de desenho por página. As fontes são /F1 (normal) e /F2 (negrito). */
export function buildPdf(pages, { width, height, title, author }) {
  const kids = pages.map((_, index) => `${FIRST_PAGE_OBJECT + index * 2} 0 R`).join(' ');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true >> >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    `<< /Title ${utf16(title)} /Author ${utf16(author)} /Producer (Radar de vagas) >>`,
  ];
  pages.forEach((commands, index) => {
    const content = commands.join('\n');
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width.toFixed(2)} ${height.toFixed(2)}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${FIRST_PAGE_OBJECT + 1 + index * 2} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    );
  });
  return Uint8Array.from(serialize(objects), (character) => character.charCodeAt(0));
}

function serialize(objects) {
  let file = HEADER;
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = file.length;
  const entries = offsets.map((offset) => String(offset).padStart(10, '0') + ' 00000 n \n').join('');
  const count = objects.length + 1;
  return (
    `${file}xref\n0 ${count}\n0000000000 65535 f \n${entries}` +
    `trailer\n<< /Size ${count} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  );
}
