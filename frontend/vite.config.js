import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { appIconPng } from './iconPng.js';

/** O bloco pwa do index.html só vale no site: o Claude tem regras próprias, e o modo dev precisa de script embutido. */
const removePwaBlock = () => ({
  name: 'remove-pwa-block',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/<!-- pwa -->[\s\S]*?<!-- \/pwa -->\n?/, ''),
  },
});

const PUBLIC_FILES = ['manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];
/** O leitor de PDF é grande e só faz falta com internet: fica fora da cópia guardada. */
const isOnDemand = (file) => /pdfReader|pdf\.worker/.test(file);

/** Gera o service worker com a lista exata de arquivos desta versão. */
const serviceWorker = () => ({
  name: 'service-worker',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = ['./', ...Object.keys(bundle).filter((file) => !isOnDemand(file)), ...PUBLIC_FILES];
    const contents = Object.values(bundle).map((file) => file.code ?? file.source);
    const version = createHash('sha256').update(contents.join()).digest('hex').slice(0, 10);
    const source = readFileSync('src/serviceWorker.js', 'utf8')
      .replace('__VERSION__', version)
      .replace("'__FILES__'", files.map((file) => JSON.stringify(file)).join(', '));
    this.emitFile({ type: 'asset', fileName: 'sw.js', source });
  },
});

/** Manifesto, favicon e PNGs do ícone saem do build, nas cores atuais. */
const appIcons = () => ({
  name: 'app-icons',
  apply: 'build',
  generateBundle() {
    const files = [
      ['manifest.webmanifest', readFileSync('public/manifest.webmanifest')],
      ['icons/icon.svg', readFileSync('public/icons/icon.svg')],
      ['icons/icon-192.png', appIconPng(192)],
      ['icons/icon-512.png', appIconPng(512)],
      ['icons/maskable-512.png', appIconPng(512, true)],
      ['icons/apple-180.png', appIconPng(180, true)],
    ];
    for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source });
  },
});

export default defineConfig(({ mode, command }) => {
  const isForClaude = mode === 'claude';
  const proxy = { '/api': 'http://localhost:8080' };
  return {
    base: './',
    plugins: [react(), isForClaude || command === 'serve' ? removePwaBlock() : [serviceWorker(), appIcons()]].flat(),
    publicDir: isForClaude || command === 'build' ? false : 'public',
    build: {
      outDir: isForClaude ? '../dist/claude' : 'dist',
      emptyOutDir: true,
      target: 'es2022',
      assetsInlineLimit: 0,
      modulePreload: { polyfill: false },
    },
    server: { proxy },
    preview: { proxy },
  };
});
