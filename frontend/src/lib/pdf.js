// Currículo em PDF com texto de verdade: dá para selecionar, copiar e ler por sistemas de triagem (ATS).
// Usa a Helvetica que todo leitor de PDF tem. Sem dependências.

// Largura de cada caractere (WinAnsi, a partir do 32), em milésimos do tamanho da letra.
const LARGURAS = {
  normal: '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 0 556 0 222 556 333 1000 556 556 333 1000 667 333 1000 0 611 0 0 222 222 333 333 350 556 1000 333 1000 500 333 944 0 500 500 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500',
  negrito: '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 0 556 0 278 556 500 1000 556 556 333 1000 667 333 1000 0 611 0 0 278 278 500 500 350 556 1000 333 1000 556 333 944 0 500 556 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556',
};
const L = Object.fromEntries(Object.entries(LARGURAS).map(([k, v]) => [k, v.split(' ').map(Number)]));

// Caracteres do Windows-1252 que ficam fora do Latin-1.
const EXTRA = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
const TROCA = { '→': '->', '←': '<-', '−': '-', '‑': '-', '≥': '>=', '≤': '<=', '✓': '-', '●': '•', '▪': '•', '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ' };

/** Texto → bytes WinAnsi. O que a fonte não tem é simplificado; emoji some. */
export function bytes(t) {
  const out = [];
  for (const c of String(t).normalize('NFC')) {
    for (const x of TROCA[c] ?? c) {
      const n = x.codePointAt(0);
      if (n === 9) out.push(32); else if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) out.push(n); else if (EXTRA[x]) out.push(EXTRA[x]);
      else { const b = x.normalize('NFD')[0].codePointAt(0); if (b >= 32 && b < 127) out.push(b); }
    }
  }
  return out;
}
const largura = (b, f, tam) => b.reduce((s, x) => s + (L[f][x - 32] || 0), 0) * tam / 1000;
const texto = (b) => '(' + b.map((x) => (x === 40 || x === 41 || x === 92 ? '\\' + String.fromCharCode(x) : x > 126 ? '\\' + x.toString(8).padStart(3, '0') : String.fromCharCode(x))).join('') + ')';

/** "a **b** c" → palavras com o peso de cada uma. */
function palavras(linha, negrito) {
  const out = []; let forte = negrito, cola = false;
  for (const parte of linha.split(/(\*\*)/)) {
    if (parte === '**') { forte = negrito || !forte; continue; }
    const limpo = parte.replace(/(^|\W)\*([^*]+)\*(?=\W|$)/g, '$1$2');
    limpo.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) { cola = false; return; } out.push({ b: bytes(p), f: forte ? 'negrito' : 'normal', cola }); cola = true; });
  }
  return out.filter((p) => p.b.length);
}

const MM = 72 / 25.4, PAG = { w: 210 * MM, h: 297 * MM }, MARGEM = 17 * MM;

/** Markdown do currículo → Uint8Array de um PDF A4. */
export function pdfDoMarkdown(md, { titulo = 'Currículo', autor = '' } = {}) {
  const paginas = []; let ops, y;
  const nova = () => { ops = []; paginas.push(ops); y = PAG.h - MARGEM; };
  const n = (x) => x.toFixed(2);
  nova();
  function bloco(linha, { tam, negrito = false, recuo = 0, antes = 0, depois = 0, marcador = false, risco = false, junto = 0, cinza = 0 }) {
    const alt = tam * 1.36, larg = PAG.w - 2 * MARGEM - recuo, linhas = [[]]; let x = 0;
    for (const p of palavras(linha, negrito)) {
      let w = largura(p.b, p.f, tam); const esp = p.cola || !linhas.at(-1).length ? 0 : largura([32], p.f, tam);
      if (x + esp + w > larg && linhas.at(-1).length) { linhas.push([]); x = 0; } else x += esp;
      // Palavra maior que a linha (um link longo): quebra onde couber.
      while (w > larg) { let i = p.b.length; while (i > 1 && largura(p.b.slice(0, i), p.f, tam) > larg) i--; linhas.at(-1).push({ ...p, b: p.b.slice(0, i), x: 0 }); linhas.push([]); p.b = p.b.slice(i); w = largura(p.b, p.f, tam); x = 0; }
      linhas.at(-1).push({ ...p, x }); x += w;
    }
    if (!linhas[0].length) return;
    if (y < PAG.h - MARGEM) y -= antes;
    // Título nunca fica sozinho no pé da página.
    if (y - alt * Math.min(linhas.length, 2) - junto < MARGEM) nova();
    linhas.forEach((l, i) => {
      if (y - alt < MARGEM) nova();
      y -= alt; const base = y + tam * 0.3;
      if (marcador && !i) ops.push(`BT /F1 ${tam} Tf ${n(MARGEM + recuo - 10)} ${n(base)} Td (\\225) Tj ET`);
      // Um BT por trecho de mesmo peso, com os espaços dentro: quem copia recebe as palavras separadas.
      for (let k = 0; k < l.length;) { let j = k, b = []; while (j < l.length && l[j].f === l[k].f) { if (j > k && !l[j].cola) b.push(32); b = b.concat(l[j].b); j++; } if (j < l.length && !l[j].cola) b.push(32); ops.push(`BT ${cinza} g /${l[k].f === 'negrito' ? 'F2' : 'F1'} ${tam} Tf ${n(MARGEM + recuo + l[k].x)} ${n(base)} Td ${texto(b)} Tj ET`); k = j; }
    });
    if (risco) { y -= 3; ops.push(`0.6 G 0.6 w ${n(MARGEM)} ${n(y)} m ${n(PAG.w - MARGEM)} ${n(y)} l S`); }
    y -= depois;
  }
  let primeiro = true;
  for (const l of String(md ?? '').split('\n')) {
    const t = l.trim(), h = /^(#{1,6})\s+(.*)/.exec(t), b = /^[-*•]\s+(.*)/.exec(t);
    if (!t || /^-{3,}$/.test(t)) continue;
    if (h) { const k = h[1].length; if (k === 1) bloco(h[2], { tam: 19, negrito: true, depois: 2 }); else if (k === 2) bloco(h[2], { tam: 12, negrito: true, antes: 11, depois: 5, risco: true, junto: 34 }); else bloco(h[2], { tam: 10.5, negrito: true, antes: 6, depois: 1, junto: 16 }); primeiro = false; }
    else if (b) bloco(b[1], { tam: 10, recuo: 12, marcador: true, depois: 1.6 });
    else bloco(t, { tam: 10, depois: 2, cinza: primeiro ? 0 : 0.12 });
  }
  if (paginas.length > 1) paginas.forEach((o, i) => { const b = bytes(`${i + 1} de ${paginas.length}`); o.push(`BT 0.4 g /F1 8 Tf ${n(PAG.w - MARGEM - largura(b, 'normal', 8))} ${n(MARGEM / 2)} Td ${texto(b)} Tj ET`); });

  const obj = [], add = (s) => obj.push(s), info = (s) => '<FEFF' + [...String(s)].flatMap((c) => c.length > 1 ? [c.charCodeAt(0), c.charCodeAt(1)] : [c.charCodeAt(0)]).map((x) => x.toString(16).padStart(4, '0')).join('').toUpperCase() + '>';
  add('<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true >> >>');
  add(`<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`);
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  add(`<< /Title ${info(titulo)} /Author ${info(autor)} /Producer (Radar de vagas) >>`);
  paginas.forEach((o, i) => { const c = o.join('\n'); add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PAG.w)} ${n(PAG.h)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`); add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`); });
  let s = '%PDF-1.7\n'; const pos = obj.map((o, i) => { const p = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), x = s.length;
  s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
