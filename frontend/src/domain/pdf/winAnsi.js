// Codificação WinAnsi (Windows-1252), a que a Helvetica do PDF entende.
const TAB = 9;
const SPACE = 32;

/** Caracteres do Windows-1252 que ficam fora do Latin-1, a partir do código 128. Espaço marca os que não existem. */
const HIGH_CHARACTERS = '€ ‚ƒ„…†‡ˆ‰Š‹Œ Ž  ‘’“”•–—˜™š›œ žŸ';
const HIGH_CODES = new Map([...HIGH_CHARACTERS].map((character, index) => [character, 128 + index]));
HIGH_CODES.delete(' ');

const REPLACEMENTS = new Map([
  ['→', '->'],
  ['←', '<-'],
  ['−', '-'],
  ['‑', '-'],
  ['≥', '>='],
  ['≤', '<='],
  ['✓', '-'],
  ['●', '•'],
  ['▪', '•'],
  ['\u00a0', ' '],
  ['\u202f', ' '],
  ['\u2009', ' '],
]);

const isAscii = (code) => code >= SPACE && code < 127;
const isLatin1 = (code) => code >= 160 && code < 256;

function encodeCharacter(character) {
  const code = character.codePointAt(0);
  if (code === TAB) return SPACE;
  if (isAscii(code) || isLatin1(code)) return code;
  if (HIGH_CODES.has(character)) return HIGH_CODES.get(character);
  // Sem lugar na fonte: tenta a letra sem o acento. Emoji some.
  const base = character.normalize('NFD').codePointAt(0);
  return isAscii(base) ? base : null;
}

export const encodeWinAnsi = (text) =>
  [...String(text).normalize('NFC')]
    .flatMap((character) => [...(REPLACEMENTS.get(character) ?? character)])
    .map(encodeCharacter)
    .filter((code) => code !== null);

/** Caminho inverso, para o mapa ToUnicode do PDF: código WinAnsi → código Unicode. */
const UNICODE_OF = new Map([...HIGH_CODES].map(([character, code]) => [code, character.codePointAt(0)]));
export const unicodeOf = (code) => UNICODE_OF.get(code) ?? code;
