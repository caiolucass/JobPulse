// Espelho da escolha de som e vibração num banco deste aparelho: quem mostra o
// aviso com o app fechado é o service worker, que não lê cookie. Ele lê daqui,
// com a mesma abertura repetida no arquivo dele, que é sozinho, sem imports.
const DATABASE = 'jobpulse-avisos';
const STORE = 'preferencias';
const KEY = 'som-vibracao';

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function writeNotificationPreferences(preferences) {
  const database = await open();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).put(preferences, KEY);
      transaction.oncomplete = resolve;
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}
