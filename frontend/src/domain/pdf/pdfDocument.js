// Monta o arquivo PDF: objetos, tabela de referências e escapes. Não sabe nada de currículo.
import { encodeWinAnsi, unicodeOf } from './winAnsi.js';

const HEADER = '%PDF-1.7\n%\xE2\xE3\xCF\xD3\n';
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

const hex4 = (code) => code.toString(16).toUpperCase().padStart(4, '0');

/**
 * Mapa código WinAnsi → Unicode. É o que garante que copiar, buscar e o ATS
 * leiam "Experiência" e "•" certos, sem depender da tabela do leitor.
 */
function toUnicodeStream() {
  const codes = Array.from({ length: 224 }, (_, index) => 32 + index);
  const chunks = [];
  for (let start = 0; start < codes.length; start += 100) {
    const part = codes.slice(start, start + 100);
    chunks.push(
      `${part.length} beginbfchar\n` +
        part.map((code) => `<${hex4(code)}> <${hex4(unicodeOf(code))}>`).join('\n') +
        '\nendbfchar',
    );
  }
  const cmap =
    '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n' +
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n' +
    '/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n' +
    '1 begincodespacerange\n<0020> <00FF>\nendcodespacerange\n' +
    chunks.join('\n') +
    '\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  return `<< /Length ${cmap.length} >>\nstream\n${cmap}\nendstream`;
}

const font = (name, toUnicode) =>
  `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding /ToUnicode ${toUnicode} 0 R >>`;

/** XML só com ASCII: acento vira entidade numérica, para o arquivo seguir byte a byte. */
const xmlText = (text) =>
  String(text)
    .replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c])
    .replace(/[^\x20-\x7E]/g, (c) => `&#${c.codePointAt(0)};`);

function xmpStream({ title, author, subject, keywords }) {
  const xmp =
    '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>\n' +
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">\n<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n' +
    '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" ' +
    'xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">\n' +
    `<dc:title><rdf:Alt><rdf:li xml:lang="pt-BR">${xmlText(title)}</rdf:li></rdf:Alt></dc:title>\n` +
    `<dc:creator><rdf:Seq><rdf:li>${xmlText(author)}</rdf:li></rdf:Seq></dc:creator>\n` +
    `<dc:subject><rdf:Bag><rdf:li>${xmlText(subject)}</rdf:li></rdf:Bag></dc:subject>\n` +
    `<pdf:Keywords>${xmlText(keywords)}</pdf:Keywords>\n<pdf:Producer>JobPulse</pdf:Producer>\n` +
    '<xmp:CreatorTool>JobPulse</xmp:CreatorTool>\n</rdf:Description>\n</rdf:RDF>\n</x:xmpmeta>\n<?xpacket end="w"?>';
  // O BOM do xpacket vai como bytes UTF-8; o resto já é ASCII.
  const body = xmp.replace('\uFEFF', '\xEF\xBB\xBF');
  return `<< /Type /Metadata /Subtype /XML /Length ${body.length} >>\nstream\n${body}\nendstream`;
}

const linkAnnotation = ({ url, rect }) =>
  `<< /Type /Annot /Subtype /Link /Rect [${rect.map((value) => value.toFixed(2)).join(' ')}] ` +
  `/Border [0 0 0] /A << /S /URI /URI ${literal(encodeWinAnsi(url))} >> >>`;

/**
 * pages: [{ commands, links }] por página; links são { url, rect } clicáveis.
 * As fontes são /F1 (normal) e /F2 (negrito), as padrão de todo leitor de PDF.
 */
export function buildPdf(pages, { width, height, title, author, subject = '', keywords = '' }) {
  const TO_UNICODE = 5;
  const INFO = 6;
  const METADATA = 7;
  const objects = [
    `<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /Metadata ${METADATA} 0 R ` +
      '/ViewerPreferences << /DisplayDocTitle true >> >>',
    '', // /Pages, preenchido abaixo quando os números das páginas existirem
    font('Helvetica', TO_UNICODE),
    font('Helvetica-Bold', TO_UNICODE),
    toUnicodeStream(),
    `<< /Title ${utf16(title)} /Author ${utf16(author)} /Subject ${utf16(subject)} ` +
      `/Keywords ${utf16(keywords)} /Creator (JobPulse) /Producer (JobPulse) >>`,
    xmpStream({ title, author, subject, keywords }),
  ];
  const pageObjects = [];
  for (const page of pages) {
    const pageObject = objects.length + 1;
    const contentObject = pageObject + 1;
    const annotations = (page.links ?? []).map((_, index) => contentObject + 1 + index);
    pageObjects.push(pageObject);
    const content = page.commands.join('\n');
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width.toFixed(2)} ${height.toFixed(2)}] ` +
        '/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> ' +
        (annotations.length ? `/Annots [${annotations.map((n) => `${n} 0 R`).join(' ')}] ` : '') +
        `/Contents ${contentObject} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      ...(page.links ?? []).map(linkAnnotation),
    );
  }
  objects[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${pageObjects.map((n) => `${n} 0 R`).join(' ')}] >>`;
  return Uint8Array.from(serialize(objects, INFO), (character) => character.charCodeAt(0));
}

function serialize(objects, infoObject) {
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
    `trailer\n<< /Size ${count} /Root 1 0 R /Info ${infoObject} 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  );
}
