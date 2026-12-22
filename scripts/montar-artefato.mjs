// Gera dist/artefato: a mesma app, sem o que só vale na versão instalável (service worker, manifesto, CSP própria).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), de = join(raiz, 'docs'), para = join(raiz, 'dist', 'artefato');
rmSync(para, { recursive: true, force: true }); mkdirSync(para, { recursive: true });
const html = readFileSync(join(de, 'index.html'), 'utf8'), limpo = html.replace(/<!-- pwa -->[\s\S]*?<!-- \/pwa -->\n?/, '');
if (limpo === html) throw new Error('Marca pwa não encontrada em docs/index.html');
writeFileSync(join(para, 'index.html'), limpo);
for (const p of ['app.css', 'js', 'lib', 'fontes']) cpSync(join(de, p), join(para, p), { recursive: true });
console.log('Pronto em dist/artefato.');
