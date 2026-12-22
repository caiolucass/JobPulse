// Lê o texto de um PDF no próprio aparelho. Carregado só quando a pessoa envia um arquivo.
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

const MAX_PAGES = 20;
const MIN_COLUMN_ITEMS = 4;
const SAFE_OPTIONS = { isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: false };

const left = (item) => item.transform[4];
const top = (item) => item.transform[5];

function joinLines(items) {
  let text = '';
  let previous = null;
  for (const item of items) {
    if (previous) text += Math.abs(top(item) - top(previous)) > 3 ? '\n' : ' ';
    text += item.str;
    previous = item;
  }
  return text;
}

/** O PDF do LinkedIn tem uma coluna lateral estreita: a principal vem primeiro. */
async function readColumns(page) {
  const { width } = page.getViewport({ scale: 1 });
  const items = (await page.getTextContent()).items.filter((item) => item.str?.trim());
  const side = items.filter((item) => left(item) < width * 0.33);
  const main = items.filter((item) => left(item) >= width * 0.33);
  const hasSideColumn =
    side.length > MIN_COLUMN_ITEMS &&
    main.length > MIN_COLUMN_ITEMS &&
    side.every((item) => left(item) + item.width < width * 0.37);
  return hasSideColumn ? { main: joinLines(main), side: joinLines(side) } : { main: joinLines(items), side: '' };
}

export async function readPdfText(file) {
  const pdf = await getDocument({ data: await file.arrayBuffer(), ...SAFE_OPTIONS }).promise;
  const pages = [];
  for (let number = 1; number <= Math.min(pdf.numPages, MAX_PAGES); number++) {
    pages.push(await readColumns(await pdf.getPage(number)));
  }
  await pdf.destroy();
  return [...pages.map((page) => page.main), ...pages.map((page) => page.side)]
    .filter(Boolean)
    .join('\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
