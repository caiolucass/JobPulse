// Conta no servidor (opcional). Grava primeiro no aparelho e depois na conta: funciona sem internet e envia quando ela volta.
import { hash } from './util.js';
import { abrirLocal } from './dados.js';

export async function api(caminho, corpo, metodo = corpo === undefined ? 'GET' : 'POST', espera = 60_000) {
  if (metodo !== 'GET' && !document.cookie.includes('XSRF-TOKEN=')) await api('eu');
  // O servidor só aceita gravação que devolva, no cabeçalho, o token que ele pôs no cookie.
  const csrf = decodeURIComponent(/(?:^|; )XSRF-TOKEN=([^;]*)/.exec(document.cookie)?.[1] || '');
  let r; try { r = await fetch('/api/' + caminho, { method: metodo, credentials: 'same-origin', signal: AbortSignal.timeout(espera), headers: { ...(metodo === 'GET' ? {} : { 'x-xsrf-token': csrf }), ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) }, body: corpo === undefined ? undefined : JSON.stringify(corpo) }); } catch { throw { code: 'sem_rede' }; }
  const j = /json/.test(r.headers.get('content-type') || '') ? await r.json().catch(() => null) : null;
  if (!r.ok || !j) throw { code: { entre: 'conta_expirou', limite: 'rate_limited' }[j?.erro] || j?.erro || 'servidor_erro' };
  return j;
}
/** null = esta cópia do app não tem servidor . */
export async function quemSou(espera = 40_000) { try { const j = await api('eu', undefined, 'GET', espera); return j.servidor === true ? j : null; } catch (e) { return e.code === 'sem_rede' ? { semRede: true } : null; } }

export const nomeDoBanco = (email) => 'radar-conta-' + hash(email);
const FILA = 'fila/';

export async function abrirConta(email, { aoMudar = () => {} } = {}) {
  const loc = await abrirLocal(nomeDoBanco(email)); let rodando = null, denovo = false, fim = false, espera = 3000, t;
  const fila = () => Object.entries(loc.tudo()).filter(([k]) => k.startsWith(FILA));
  async function enviar() {
    for (let l = fila(); l.length && !fim; l = fila()) {
      const dados = loc.tudo(), ops = [], indo = []; let peso = 0;
      for (const [k, m] of l) {
        const caminho = k.slice(FILA.length), op = dados[caminho] ? { op: 'gravar', caminho, dados: dados[caminho] } : { op: 'apagar', caminho }, n = JSON.stringify(op).length;
        if (ops.length && (ops.length >= 100 || peso + n > 3_000_000)) break; peso += n; ops.push(op); indo.push([k, m.v]);
      }
      await api('dados', { ops });
      // Se o item mudou durante o envio, a marca é outra e ele vai de novo.
      for (const [k, v] of indo) if (loc.tudo()[k]?.v === v) await loc.doc(k).delete();
    }
  }
  async function receber() {
    const docs = {}; let apos = '';
    do { const p = await api('dados?apos=' + encodeURIComponent(apos)); Object.assign(docs, p.docs); apos = p.proximo; } while (apos);
    if (!fim) await loc.trocarTudo(docs, (k) => k.startsWith(FILA) || !!loc.tudo()[FILA + k]);
  }
  function sincronizar() {
    if (rodando) { denovo = true; return rodando; }
    rodando = (async () => { aoMudar('indo'); try { do { denovo = false; await enviar(); await receber(); } while (denovo && !fim); espera = 3000; aoMudar('ok'); return true; } catch (e) {
      aoMudar(e?.code || 'servidor_erro');
      // Falhou com algo na fila: tenta de novo sozinho, cada vez com mais intervalo. Sessão vencida só volta com login.
      if (!fim && fila().length && e?.code !== 'conta_expirou') { clearTimeout(t); t = setTimeout(sincronizar, denovo ? 500 : espera); espera = Math.min(espera * 2, 60_000); }
      return false;
    } finally { rodando = null; } })();
    return rodando;
  }
  const logo = () => { clearTimeout(t); t = setTimeout(sincronizar, 800); };
  const marcar = async (p) => { await loc.doc(FILA + p).set({ v: crypto.randomUUID() }); logo(); };
  const ver = () => { if (document.visibilityState === 'visible') sincronizar(); };
  addEventListener('online', sincronizar); document.addEventListener('visibilitychange', ver);
  return {
    collection: loc.collection, sincronizar, pendentes: () => fila().length,
    doc: (p) => { const d = loc.doc(p); return { onSnapshot: d.onSnapshot, set: async (x) => { await d.set(x); await marcar(p); }, update: async (x) => { await d.update(x); await marcar(p); }, delete: async () => { await d.delete(); await marcar(p); } }; },
    async esquecer() { fim = true; clearTimeout(t); removeEventListener('online', sincronizar); document.removeEventListener('visibilitychange', ver); await rodando; clearTimeout(t); loc.fechar(); await new Promise((ok) => { const r = indexedDB.deleteDatabase(nomeDoBanco(email)); r.onsuccess = r.onerror = r.onblocked = ok; }); },
  };
}
