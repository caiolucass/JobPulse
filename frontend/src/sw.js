// Guarda só os arquivos do próprio app. A API e a IA nunca passam pelo cache.
const VERSAO = 'radar-__VERSAO__';
const ARQUIVOS = ['__ARQUIVOS__'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('radar-') && n !== VERSAO).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // Rede primeiro, para a atualização chegar logo; sem rede, a cópia guardada.
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && r.type === 'basic') { const c = r.clone(); e.waitUntil(caches.open(VERSAO).then((k) => k.put(e.request, c))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true, ignoreVary: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
