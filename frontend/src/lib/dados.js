// Armazenamento da versão instalável: IndexedDB com a mesma forma do banco usado dentro do Claude.
export async function abrirLocal(nome = 'radar-vagas') {
  const idb = await new Promise((ok, no) => { const r = indexedDB.open(nome, 1); r.onupgradeneeded = () => r.result.createObjectStore('docs'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('bloqueado')); });
  const mem = new Map(), ouvintes = new Set();
  const ler = () => new Promise((ok, no) => { const t = idb.transaction('docs').objectStore('docs'), k = t.getAllKeys(), v = t.getAll(); v.onsuccess = () => { mem.clear(); k.result.forEach((x, i) => mem.set(x, v.result[i])); ok(); }; v.onerror = () => no(v.error); });
  const gravar = (f) => new Promise((ok, no) => { const t = idb.transaction('docs', 'readwrite'); f(t.objectStore('docs')); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  await ler();
  const canal = 'BroadcastChannel' in self ? new BroadcastChannel(nome) : null;
  const avisar = () => ouvintes.forEach((f) => f());
  if (canal) canal.onmessage = () => ler().then(avisar);
  const mudou = () => { avisar(); canal?.postMessage(1); };
  const doc = (p) => ({
    async set(d) { const c = structuredClone(d); await gravar((s) => s.put(c, p)); mem.set(p, c); mudou(); },
    async update(d) { if (!mem.has(p)) throw new Error('não existe'); const c = { ...mem.get(p), ...structuredClone(d) }; await gravar((s) => s.put(c, p)); mem.set(p, c); mudou(); },
    async delete() { await gravar((s) => s.delete(p)); mem.delete(p); mudou(); },
    onSnapshot(f) { const g = () => f({ exists: mem.has(p), data: () => mem.get(p), metadata: { fromCache: false } }); ouvintes.add(g); queueMicrotask(g); return () => ouvintes.delete(g); },
  });
  /** Troca tudo pelo que veio da conta, menos o que `manter` disser. */
  async function trocarTudo(novos, manter) {
    const fica = [...mem].filter(([k]) => manter(k)), todos = new Map([...Object.entries(novos).filter(([k]) => !manter(k)), ...fica]);
    await gravar((s) => { s.clear(); for (const [k, v] of todos) s.put(v, k); }); mem.clear(); for (const [k, v] of todos) mem.set(k, v); mudou();
  }
  return { trocarTudo, tudo: () => Object.fromEntries(mem), fechar: () => { canal?.close(); idb.close(); }, doc, collection: (c) => ({ onSnapshot(f) { const g = () => f({ docs: [...mem].filter(([k]) => k.startsWith(c + '/')).map(([k, v]) => ({ id: k.slice(c.length + 1), data: () => v })), metadata: { fromCache: false } }); ouvintes.add(g); queueMicrotask(g); return () => ouvintes.delete(g); } }) };
}
