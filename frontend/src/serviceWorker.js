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

/** O nome destes arquivos muda quando o conteúdo muda: a cópia guardada nunca fica velha. */
const isVersioned = ({ url }) => new URL(url).pathname.includes('/assets/');

/** Arquivo com versão: cópia primeiro, abre na hora. O resto: rede primeiro, para a atualização chegar logo. */
async function respond(event) {
  if (isVersioned(event.request)) {
    const cached = await caches.match(event.request, { ignoreVary: true });
    if (cached) return cached;
  }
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

/**
 * Som e vibração escolhidos em Ajustes, espelhados pelo app numa cópia guardada
 * (este arquivo não lê cookie). Sem a cópia, vale o padrão: os dois ligados.
 * A regra é a de domain/notificationHealth.js, repetida aqui por este arquivo
 * ser sozinho, sem imports: aviso silencioso não pode pedir vibração.
 */
async function notificationPreferences() {
  try {
    const cache = await caches.open('jobpulse-avisos');
    const saved = await cache.match('jobpulse-preferencias-avisos');
    const preferences = saved ? await saved.json() : {};
    return { sound: preferences.sound !== false, vibration: preferences.vibration !== false };
  } catch {
    return { sound: true, vibration: true };
  }
}

/** Mensagem já decifrada pelo navegador: { title, body, route }. */
async function showNotification(event) {
  const { title = 'JobPulse', body = '', route = 'avisos' } = event.data?.json() ?? {};
  const { sound, vibration } = await notificationPreferences();
  return self.registration.showNotification(title, {
    body,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    lang: 'pt-BR',
    tag: route,
    data: { route },
    // Pedimos som e vibração conforme a escolha da pessoa; a palavra final é do aparelho.
    silent: !sound,
    vibrate: sound && vibration ? [200, 100, 200] : [],
    renotify: true,
  });
}

async function openFromNotification({ data }) {
  const url = new URL('./#' + (data?.route ?? 'avisos'), self.registration.scope).href;
  const [open] = await self.clients.matchAll({ type: 'window' });
  if (!open) return self.clients.openWindow(url);
  await open.focus();
  return open.navigate(url);
}

async function tellOpenPages() {
  const open = await self.clients.matchAll({ type: 'window' });
  open.forEach((client) => client.postMessage({ type: 'notification' }));
}

self.addEventListener('push', (event) => event.waitUntil(Promise.all([showNotification(event), tellOpenPages()])));
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openFromNotification(event.notification));
});
self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(removeOldVersions()));
self.addEventListener('fetch', (event) => {
  if (isAppFile(event.request)) event.respondWith(respond(event));
});
