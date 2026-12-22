// Uma interface só para qualquer IA: { name, text(prompt, options), json(prompt, options) }.
import { extractJson } from '../domain/prompts.js';

/** Serviços no formato da OpenAI que o navegador pode chamar direto. A política de conteúdo do site só libera estes. */
export const AI_SERVICES = {
  muse: {
    name: 'Muse (Meta)',
    url: 'https://api.meta.ai/v1',
    model: 'muse-spark-1.3',
    help: 'Crie a chave em dev.meta.ai. A Meta não libera a API em todos os países.',
  },
  openrouter: {
    name: 'OpenRouter',
    url: 'https://openrouter.ai/api/v1',
    model: '',
    help: 'Uma chave dá acesso a modelos de várias empresas, inclusive o Muse. Copie o nome do modelo no site.',
  },
  openai: {
    name: 'OpenAI',
    url: 'https://api.openai.com/v1',
    model: '',
    help: 'Crie a chave em platform.openai.com e copie o nome do modelo.',
  },
  local: {
    name: 'IA no seu computador',
    url: 'http://localhost:11434/v1',
    model: '',
    help: 'Para Ollama e parecidos. Não precisa de chave, e nada sai do computador.',
  },
};

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/** Só https, ou http no próprio computador: a chave vai junto do pedido. Devolve '' quando não serve. */
export function normalizeAiUrl(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    return '';
  }
  const isSafe = url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.includes(url.hostname));
  if (!isSafe || url.username || url.password) return '';
  return (url.origin + url.pathname).replace(/\/+$/, '');
}

const ERROR_BY_STATUS = {
  401: 'ai_invalid_key',
  403: 'ai_invalid_key',
  402: 'ai_no_credit',
  404: 'ai_unknown_model',
  429: 'rate_limited',
};

const contentOf = (choice) => {
  const content = choice?.message?.content;
  return Array.isArray(content) ? content.map((part) => part?.text ?? '').join('') : content;
};

export async function callAiService({ url, model, key }, prompt, { signal, fetcher = fetch } = {}) {
  const base = normalizeAiUrl(url);
  if (!base || !model) throw { code: 'ai_not_configured' };
  let response;
  try {
    response = await fetcher(base + '/chat/completions', {
      method: 'POST',
      signal,
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      credentials: 'omit',
      headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }),
    });
  } catch (error) {
    throw { code: error?.name === 'AbortError' ? 'cancelled' : 'ai_unreachable' };
  }
  if (!response.ok) throw { code: ERROR_BY_STATUS[response.status] || 'ai_unavailable', status: response.status };
  const choice = (await response.json().catch(() => null))?.choices?.[0];
  const text = contentOf(choice);
  if (typeof text !== 'string' || !text.trim()) throw { code: 'empty_completion' };
  return { text, truncated: choice.finish_reason === 'length' };
}

/** Transforma "manda um texto, recebe um texto" na interface completa. */
function fromCompletion(name, complete) {
  const text = async (prompt, options = {}) => {
    const result = await complete(prompt, options);
    if (options.signal?.aborted) throw { code: 'cancelled' };
    options.onText?.({ text: result.text });
    return result;
  };
  const json = async (prompt, options) => {
    const result = await text(prompt, options);
    if (result.truncated) throw { code: 'invalid_json' };
    return extractJson(result.text);
  };
  return { name, text, json };
}

export const createServiceAi = ({ name = 'IA', url, model, key }) =>
  normalizeAiUrl(url) && model
    ? fromCompletion(name, (prompt, options) => callAiService({ url, model, key }, prompt, options))
    : null;

export const createAccountAi = (requestApi) =>
  fromCompletion('IA da conta', (prompt) =>
    requestApi('assistant', { method: 'POST', body: { prompt }, timeout: 290_000 }),
  );

export const createKitAi = (callKit) =>
  fromCompletion('IA do kit', async (prompt) => {
    const { texto, cortado } = await callKit('perguntar_ia', { texto: prompt });
    return { text: texto, truncated: cortado };
  });

export const createClaudeAi = (sample) =>
  sample && {
    name: 'Claude',
    text: (prompt, options) => sample(prompt, { cache: false, ...options }),
    json: (prompt, options) => sample.json(prompt, { cache: false, ...options }),
  };
