import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** O bloco pwa do index.html só vale no site: o artefato do Claude tem regras próprias, e o modo dev precisa de script embutido. */
const semPwa = () => ({ name: 'sem-pwa', transformIndexHtml: { order: 'pre', handler: (h) => h.replace(/<!-- pwa -->[\s\S]*?<!-- \/pwa -->\n?/, '') } });

/** Gera o service worker com a lista exata de arquivos desta versão. */
const comSw = () => ({
  name: 'sw', apply: 'build',
  generateBundle(_, pacote) {
    const arquivos = ['./', ...Object.keys(pacote).filter((f) => !/pdfjs|pdf\.worker|\.map$/.test(f)), 'manifest.webmanifest', 'icones/icone.svg', 'icones/icone-192.png'];
    const versao = createHash('sha256').update(Object.values(pacote).map((x) => x.code ?? x.source).join()).digest('hex').slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('src/sw.js', 'utf8').replace('__VERSAO__', versao).replace("'__ARQUIVOS__'", arquivos.map((a) => JSON.stringify(a)).join(', ')) });
  },
});

export default defineConfig(({ mode, command }) => {
  const artefato = mode === 'artefato';
  return {
    base: './',
    plugins: [react(), ...(artefato || command === 'serve' ? [semPwa()] : [comSw()])],
    publicDir: artefato ? false : 'public',
    build: { outDir: artefato ? '../dist/artefato' : 'dist', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0, modulePreload: { polyfill: false } },
    server: { proxy: { '/api': 'http://localhost:8080' } },
    preview: { proxy: { '/api': 'http://localhost:8080' } },
  };
});
