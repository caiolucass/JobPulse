// Guarda só os arquivos do próprio app. Chamadas à IA nunca passam pelo cache.
const VERSAO = 'radar-1';
const ARQUIVOS = ['./', 'index.html', 'app.css', 'js/app.js', 'js/util.js', 'js/ia.js', 'js/dados.js', 'js/kit.js', 'fontes/schibsted.woff2', 'manifest.webmanifest', 'icones/icone.svg', 'icones/icone-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('radar-') && n !== VERSAO).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  // Rede primeiro, para a atualização chegar logo; sem rede, a cópia guardada.
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && r.type === 'basic') { const c = r.clone(); e.waitUntil(caches.open(VERSAO).then((k) => k.put(e.request, c))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
