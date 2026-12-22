// IndexedDB com a mesma interface do banco usado dentro do Claude: doc().set/update/delete/onSnapshot e collection().
const STORE = 'docs';

const promisify = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function openIndexedDb(name) {
  const request = indexedDB.open(name, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return promisify(request);
}

export const deleteLocalDatabase = (name) =>
  new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = request.onerror = request.onblocked = resolve;
  });

export async function openLocalDatabase(name = 'radar-vagas') {
  const idb = await openIndexedDb(name);
  const documents = new Map();
  const listeners = new Set();
  const channel = 'BroadcastChannel' in self ? new BroadcastChannel(name) : null;

  async function load() {
    const store = idb.transaction(STORE).objectStore(STORE);
    const [keys, values] = await Promise.all([promisify(store.getAllKeys()), promisify(store.getAll())]);
    documents.clear();
    keys.forEach((key, index) => documents.set(key, values[index]));
  }
  const write = (change) =>
    new Promise((resolve, reject) => {
      const transaction = idb.transaction(STORE, 'readwrite');
      change(transaction.objectStore(STORE));
      transaction.oncomplete = resolve;
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  const notifyHere = () => listeners.forEach((listener) => listener());
  const notifyEveryTab = () => {
    notifyHere();
    channel?.postMessage(1);
  };
  function subscribe(emit) {
    listeners.add(emit);
    queueMicrotask(emit);
    return () => listeners.delete(emit);
  }

  await load();
  if (channel) channel.onmessage = () => load().then(notifyHere);

  async function save(path, data) {
    const copy = structuredClone(data);
    await write((store) => store.put(copy, path));
    documents.set(path, copy);
    notifyEveryTab();
  }

  return {
    doc: (path) => ({
      set: (data) => save(path, data),
      async update(data) {
        if (!documents.has(path)) throw new Error('Documento não existe');
        await save(path, { ...documents.get(path), ...data });
      },
      async delete() {
        await write((store) => store.delete(path));
        documents.delete(path);
        notifyEveryTab();
      },
      onSnapshot: (listener) =>
        subscribe(() => listener({ exists: documents.has(path), data: () => documents.get(path) })),
    }),
    collection: (collectionName) => ({
      onSnapshot: (listener) =>
        subscribe(() => {
          const prefix = collectionName + '/';
          const docs = [...documents].filter(([path]) => path.startsWith(prefix));
          listener({ docs: docs.map(([path, data]) => ({ id: path.slice(prefix.length), data: () => data })) });
        }),
    }),
    snapshot: () => Object.fromEntries(documents),
    /** Troca tudo pelo que chegou, menos os caminhos que `keep` disser para manter. */
    async replaceAll(incoming, keep) {
      const next = new Map([
        ...Object.entries(incoming).filter(([path]) => !keep(path)),
        ...[...documents].filter(([path]) => keep(path)),
      ]);
      await write((store) => {
        store.clear();
        for (const [path, data] of next) store.put(data, path);
      });
      documents.clear();
      for (const [path, data] of next) documents.set(path, data);
      notifyEveryTab();
    },
    close() {
      channel?.close();
      idb.close();
    },
  };
}
