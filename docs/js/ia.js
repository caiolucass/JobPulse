// Uma porta só para qualquer IA: Claude, o kit local ou um serviço no formato da OpenAI.
import { extrairJson } from './util.js';

export const SERVICOS = {
  muse: { nome: 'Muse (Meta)', url: 'https://api.meta.ai/v1', modelo: 'muse-spark-1.3', ajuda: 'Crie a chave em dev.meta.ai. A Meta não libera a API em todos os países.' },
  openrouter: { nome: 'OpenRouter', url: 'https://openrouter.ai/api/v1', modelo: '', ajuda: 'Uma chave dá acesso a modelos de várias empresas, inclusive o Muse. Copie o nome do modelo no site.' },
  openai: { nome: 'OpenAI', url: 'https://api.openai.com/v1', modelo: '', ajuda: 'Crie a chave em platform.openai.com e copie o nome do modelo.' },
  local: { nome: 'IA no seu computador', url: 'http://localhost:11434/v1', modelo: '', ajuda: 'Para Ollama e parecidos. Não precisa de chave, e nada sai do computador.' },
  outro: { nome: 'Outro serviço', url: '', modelo: '', ajuda: 'Qualquer serviço compatível com o formato da OpenAI.' },
};

export function urlDaIA(u) {
  let x; try { x = new URL(String(u).trim()); } catch { return ''; }
  const casa = ['localhost', '127.0.0.1', '[::1]'].includes(x.hostname);
  if (x.username || x.password || !(x.protocol === 'https:' || (casa && x.protocol === 'http:'))) return '';
  return (x.origin + x.pathname).replace(/\/+$/, '');
}

export async function chamarServico({ url, modelo, chave }, texto, { signal, buscar = fetch } = {}) {
  const base = urlDaIA(url);
  if (!base || !modelo) throw { code: 'ia_config' };
  let r;
  try {
    r = await buscar(base + '/chat/completions', { method: 'POST', signal, redirect: 'error', referrerPolicy: 'no-referrer', credentials: 'omit', headers: { 'content-type': 'application/json', ...(chave ? { authorization: 'Bearer ' + chave } : {}) }, body: JSON.stringify({ model: modelo, messages: [{ role: 'user', content: texto }] }) });
  } catch (e) { throw { code: e?.name === 'AbortError' ? 'cancelled' : 'ia_rede' }; }
  if (!r.ok) throw { code: r.status === 401 || r.status === 403 ? 'ia_chave' : r.status === 404 ? 'ia_modelo' : r.status === 429 ? 'rate_limited' : r.status === 402 ? 'ia_saldo' : 'ia_erro', status: r.status };
  let j; try { j = await r.json(); } catch { throw { code: 'ia_erro' }; }
  const c = j?.choices?.[0], t = c?.message?.content, text = Array.isArray(t) ? t.map((p) => p?.text ?? '').join('') : t;
  if (typeof text !== 'string' || !text.trim()) throw { code: 'empty_completion' };
  return { text, truncated: c.finish_reason === 'length' };
}

/** cfg.fonte: 'claude' | 'kit' | 'servico'. Devolve null quando a fonte escolhida não existe aqui. */
export function criarIA({ cfg, sample, kit, chave }) {
  if (cfg.fonte === 'servico') {
    if (!urlDaIA(cfg.url) || !cfg.modelo) return null;
    const p = (t, o = {}) => chamarServico({ ...cfg, chave }, t, o).then((r) => { o.onText?.({ text: r.text }); return r; });
    return { nome: cfg.nome || 'IA', texto: p, json: async (t, o) => { const r = await p(t, o); if (r.truncated) throw { code: 'invalid_json' }; return extrairJson(r.text); } };
  }
  if (cfg.fonte === 'kit') {
    if (!kit) return null;
    const p = async (t, o = {}) => { const r = await kit('perguntar_ia', { texto: t }); if (o.signal?.aborted) throw { code: 'cancelled' }; o.onText?.({ text: r.texto }); return { text: r.texto, truncated: r.cortado }; };
    return { nome: 'IA do kit', texto: p, json: async (t, o) => { const r = await p(t, o); if (r.truncated) throw { code: 'invalid_json' }; return extrairJson(r.text); } };
  }
  return sample ? { nome: 'Claude', texto: (t, o = {}) => sample(t, { cache: false, ...o }), json: (t, o = {}) => sample.json(t, { cache: false, ...o }) } : null;
}
