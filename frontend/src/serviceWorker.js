// Guarda só os arquivos do próprio app. A API e a IA nunca passam pelo cache.
const PREFIX = 'radar-';
const CACHE = PREFIX + '__VERSION__';
const FILES = ['__FILES__'];

async function install() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })));
  await self.skipWaiting();
}

async function removeOldVersions() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)),
  );
  await self.clients.claim();
}

async function fromCache(request) {
  const cached = await caches.match(request, { ignoreSearch: true, ignoreVary: true });
  return cached || (request.mode === 'navigate' && (await caches.match('index.html'))) || Response.error();
}

/** Rede primeiro, para a atualização chegar logo; sem rede, a cópia guardada. */
async function respond(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
    }
    return response;
  } catch {
    return fromCache(event.request);
  }
}

const isAppFile = ({ method, url }) => {
  const { origin, pathname } = new URL(url);
  return method === 'GET' && origin === location.origin && !pathname.startsWith('/api/');
};

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(removeOldVersions()));
self.addEventListener('fetch', (event) => {
  if (isAppFile(event.request)) event.respondWith(respond(event));
});
