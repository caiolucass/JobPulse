// Lê o texto de um PDF no próprio aparelho. Carregado só quando a pessoa envia um arquivo.
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export async function lerPdf(f) {
  const d = await getDocument({ data: await f.arrayBuffer(), isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: false }).promise, pags = [];
  for (let i = 1; i <= Math.min(d.numPages, 20); i++) {
    const p = await d.getPage(i), w = p.getViewport({ scale: 1 }).width, it = (await p.getTextContent()).items.filter((x) => x.str?.trim());
    // O PDF do LinkedIn tem uma coluna lateral estreita: a principal vem primeiro.
    const lado = it.filter((x) => x.transform[4] < w * .33), resto = it.filter((x) => x.transform[4] >= w * .33), duas = lado.length > 4 && resto.length > 4 && lado.every((x) => x.transform[4] + x.width < w * .37);
    const txt = (l) => { let o = '', y = null; for (const x of l) { const ny = x.transform[5]; o += y === null ? '' : Math.abs(ny - y) > 3 ? '\n' : ' '; o += x.str; y = ny; } return o; };
    pags.push(duas ? [txt(resto), txt(lado)] : [txt(it), '']);
  }
  await d.destroy();
  return [...pags.map((p) => p[0]), ...pags.map((p) => p[1])].filter(Boolean).join('\n\n').replace(/[ \t]{2,}/g, ' ').trim();
}
