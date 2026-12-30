// Dados da conta: grava primeiro no aparelho e depois no servidor. Sem internet, a mudança espera na fila.
import { hash } from '../domain/text.js';
import { fetchMe, requestApi } from './apiClient.js';
import { deleteLocalDatabase, openLocalDatabase } from './localDatabase.js';

const QUEUE = 'queue/';
const MAX_CHANGES = 100;
const MAX_BATCH_CHARS = 3_000_000;
const FIRST_RETRY = 3000;
const LAST_RETRY = 60_000;

const toChange = (path, data) => (data ? { action: 'save', path, data } : { action: 'delete', path });

/** Junta o que cabe num pedido: a Vercel limita o corpo a 4,5 MB. */
function nextBatch(documents) {
  const batch = [];
  let size = 0;
  for (const [key, mark] of Object.entries(documents).filter(([path]) => path.startsWith(QUEUE))) {
    const change = toChange(key.slice(QUEUE.length), documents[key.slice(QUEUE.length)]);
    const length = JSON.stringify(change).length;
    if (batch.length && (batch.length === MAX_CHANGES || size + length > MAX_BATCH_CHARS)) break;
    size += length;
    batch.push({ key, version: mark.version, change });
  }
  return batch;
}

/** Uma operação por vez, na ordem de chegada. A falha de uma não impede a próxima. */
function createLock() {
  let last = Promise.resolve();
  return (action) => {
    const result = last.then(action);
    last = result.catch(() => {});
    return result;
  };
}

export async function openAccountDatabase(email, { onStatus = () => {} } = {}) {
  const name = 'radar-account-' + hash(email);
  const local = await openLocalDatabase(name);
  /** Mudança e marca na fila andam juntas: o que chega do servidor não entra no meio e desfaz uma exclusão. */
  const exclusively = createLock();
  let running = null;
  let runAgain = false;
  let closed = false;
  let retryDelay = FIRST_RETRY;
  let timer;

  const pendingCount = () => Object.keys(local.snapshot()).filter((path) => path.startsWith(QUEUE)).length;

  /** Aba antiga não sincroniza na conta de outra pessoa: o cookie precisa ser do dono desta cópia. */
  async function confirmOwner() {
    const me = await fetchMe();
    if (me?.offline) throw { code: 'offline' };
    if (!me?.user || me.user.email !== email) throw { code: 'sign_in_required' };
  }
  async function push() {
    for (let batch = nextBatch(local.snapshot()); batch.length && !closed; batch = nextBatch(local.snapshot())) {
      const { rejected } =
        (await requestApi('documents', {
          method: 'POST',
          body: { changes: batch.map(({ change }) => change) },
        })) ?? {};
      // Recusada não é enviada: a fila fica como está (o que foi aceito vai de
      // novo sem dano) e o erro aparece, em vez de a mudança sumir em silêncio
      // e a próxima leitura por cima apagar a cópia deste aparelho.
      if (rejected) throw { code: 'sync_rejected' };
      for (const { key, version } of batch) {
        // Se o item mudou durante o envio, a marca é outra e ele vai de novo.
        await exclusively(async () => {
          if (local.snapshot()[key]?.version === version) await local.doc(key).delete();
        });
      }
    }
  }
  async function pull() {
    const incoming = {};
    let after = '';
    do {
      const page = await requestApi('documents?after=' + encodeURIComponent(after));
      Object.assign(incoming, page.documents);
      after = page.next;
    } while (after);
    const isWaiting = (path) => path.startsWith(QUEUE) || !!local.snapshot()[QUEUE + path];
    if (!closed) await exclusively(() => local.replaceAll(incoming, isWaiting));
  }
  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(sync, delay);
  }
  function retryLater(error) {
    // Vale também sem nada na fila: uma leitura (pull) que falhou precisa de
    // nova tentativa sozinha, senão a tela fica velha até a pessoa agir.
    // Recusa do servidor não se resolve repetindo igual: espera a pessoa
    // corrigir e sincronizar, com a fila guardada e o erro na tela.
    if (closed || error?.code === 'sign_in_required' || error?.code === 'sync_rejected') return;
    schedule(runAgain ? 500 : retryDelay);
    retryDelay = Math.min(retryDelay * 2, LAST_RETRY);
  }
  async function run() {
    onStatus('syncing');
    try {
      do {
        runAgain = false;
        await confirmOwner();
        await push();
        await confirmOwner();
        await pull();
      } while (runAgain && !closed);
      retryDelay = FIRST_RETRY;
      onStatus('synced');
      return true;
    } catch (error) {
      onStatus(error?.code || 'server_unavailable');
      retryLater(error);
      return false;
    } finally {
      running = null;
    }
  }
  /** Devolve true quando aparelho e servidor ficaram iguais. */
  function sync() {
    if (running) runAgain = true;
    else running = run();
    return running;
  }
  async function enqueue(path) {
    await local.doc(QUEUE + path).set({ version: crypto.randomUUID() });
    schedule(800);
  }

  const syncWhenVisible = () => document.visibilityState === 'visible' && sync();
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', syncWhenVisible);

  return {
    sync,
    pendingCount,
    collection: local.collection,
    doc(path) {
      const localDoc = local.doc(path);
      const andEnqueue =
        (operation) =>
        (...args) =>
          exclusively(async () => {
            await operation(...args);
            await enqueue(path);
          });
      return {
        onSnapshot: localDoc.onSnapshot,
        set: andEnqueue(localDoc.set),
        update: andEnqueue(localDoc.update),
        delete: andEnqueue(localDoc.delete),
      };
    },
    /** Apaga a cópia deste aparelho. */
    async forget() {
      closed = true;
      removeEventListener('online', sync);
      document.removeEventListener('visibilitychange', syncWhenVisible);
      await running;
      clearTimeout(timer);
      local.close();
      await deleteLocalDatabase(name);
    },
  };
}
