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
 * Som e vibração escolhidos em Ajustes, espelhados pelo app num banco deste
 * aparelho (este arquivo não lê cookie). Sem o espelho, vale o padrão: os dois
 * ligados. A regra é a de domain/notificationHealth.js, repetida aqui por este
 * arquivo ser sozinho, sem imports: aviso silencioso não pode pedir vibração,
 * nem vazia, então a chave some nesse caso.
 */
async function notificationPreferences() {
  try {
    const database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('jobpulse-avisos', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('preferencias');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const preferences = await new Promise((resolve, reject) => {
        const request = database.transaction('preferencias').objectStore('preferencias').get('som-vibracao');
        request.onsuccess = () => resolve(request.result ?? {});
        request.onerror = () => reject(request.error);
      });
      return { sound: preferences.sound !== false, vibration: preferences.vibration !== false };
    } finally {
      database.close();
    }
  } catch {
    return { sound: true, vibration: true };
  }
}

/** Mensagem já decifrada pelo navegador: { title, body, route }. */
async function showNotification(event) {
  const { title = 'JobPulse', body = '', route = 'notificacoes' } = event.data?.json() ?? {};
  const { sound, vibration } = await notificationPreferences();
  // Pedimos som e vibração conforme a escolha da pessoa; a palavra final é do aparelho.
  const options = {
    body,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    lang: 'pt-BR',
    tag: route,
    data: { route },
    silent: !sound,
    renotify: true,
  };
  if (sound) options.vibrate = vibration ? [200, 100, 200] : [];
  return self.registration.showNotification(title, options);
}

async function openFromNotification({ data }) {
  const url = new URL('./#' + (data?.route ?? 'notificacoes'), self.registration.scope).href;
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
