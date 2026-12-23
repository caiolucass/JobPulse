// Uma interface só para qualquer IA: { name, text(prompt, options), json(prompt, options) }.
import { SYSTEM_GUARDRAILS } from '../domain/guardrails.js';
import { extractJson } from '../domain/prompts.js';

/** Serviços que o navegador pode chamar direto. A política de conteúdo do site só libera estes. */
export const AI_SERVICES = {
  anthropic: {
    name: 'Claude (Anthropic)',
    url: 'https://api.anthropic.com/v1',
    model: 'claude-sonnet-5-6',
    help: 'Pegue a chave em platform.claude.com. O uso é cobrado à parte: a assinatura do Claude não cobre esse caminho. Sem chave, use o caminho do meio, com o Claude que você já tem.',
  },
  muse: {
    name: 'Muse (Meta)',
    url: 'https://api.meta.ai/v1',
    model: 'muse-spark-1.3',
    help: 'Pegue a chave em dev.meta.ai. Esse caminho não está liberado em todos os países. Sem chave, use o caminho do meio, com o Muse que você já tem.',
  },
  openrouter: {
    name: 'OpenRouter',
    url: 'https://openrouter.ai/api/v1',
    model: '',
    help: 'Uma chave só serve para vários assistentes, inclusive o Muse. Depois de colar a chave, toque em “Ver opções” para escolher.',
  },
  openai: {
    name: 'OpenAI',
    url: 'https://api.openai.com/v1',
    model: '',
    help: 'Pegue a chave em platform.openai.com. Depois de colar, toque em “Ver opções” para escolher a versão. Sem chave, use o caminho do meio, com o ChatGPT que você já tem.',
  },
  local: {
    name: 'Assistente no seu computador',
    url: 'http://localhost:11434/v1',
    model: '',
    help: 'Para quem já roda um assistente no próprio computador, como o Ollama. Não precisa de chave, e nada sai do computador. Se o JobPulse estiver num site, o Ollama precisa liberar só o endereço desse site: configure OLLAMA_ORIGINS com o endereço exato do site (nunca *) e reinicie o Ollama.',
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

const MAX_DETAIL = 300;
/** Sem saldo, a Anthropic responde 400, e a OpenAI, 429: só o texto diferencia de outras falhas. */
const NO_CREDIT = /credit balance|insufficient_quota|billing/i;

function parseError(body) {
  try {
    return JSON.parse(body)?.error;
  } catch {
    return undefined; // página de erro de um proxy, por exemplo
  }
}

/** Código da falha e o que o serviço explicou, para a pessoa saber o que fazer. */
async function readFailure(response) {
  const body = await Promise.resolve(response.text?.()).catch(() => '');
  const error = parseError(body);
  const detail = String(error?.message ?? '').slice(0, MAX_DETAIL);
  const hasNoCredit = NO_CREDIT.test([error?.type, error?.code, detail].join(' '));
  return {
    code: hasNoCredit ? 'ai_no_credit' : ERROR_BY_STATUS[response.status] || 'ai_unavailable',
    status: response.status,
    detail,
  };
}

/* ---------- cada formato sabe montar o pedido e ler a resposta ---------- */
const joinText = (parts) => parts.map((part) => part?.text ?? '').join('');

const openAiProtocol = {
  path: '/chat/completions',
  headers: (key) => (key ? { authorization: 'Bearer ' + key } : {}),
  // A regra vai como instrução de sistema, separada do pedido com o texto de fora.
  body: (model, prompt) => ({
    model,
    messages: [
      { role: 'system', content: SYSTEM_GUARDRAILS },
      { role: 'user', content: prompt },
    ],
  }),
  read(data) {
    const choice = data?.choices?.[0];
    const content = choice?.message?.content;
    return {
      text: Array.isArray(content) ? joinText(content) : content,
      truncated: choice?.finish_reason === 'length',
    };
  },
};

const MAX_ANSWER_TOKENS = 16_000;
const anthropicProtocol = {
  path: '/messages',
  headers: (key) => ({
    'x-api-key': key,
    'anthropic-version': '2023-06-01',
    // Sem isto a Anthropic recusa chamadas do navegador. A chave é da própria pessoa e só ela a usa.
    'anthropic-dangerous-direct-browser-access': 'true',
  }),
  body: (model, prompt) => ({
    model,
    system: SYSTEM_GUARDRAILS,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: MAX_ANSWER_TOKENS,
  }),
  read: (data) => ({ text: joinText(data?.content ?? []), truncated: data?.stop_reason === 'max_tokens' }),
};

const protocolOf = (url) => (new URL(url).hostname === 'api.anthropic.com' ? anthropicProtocol : openAiProtocol);

async function request(address, options, fetcher) {
  let response;
  try {
    response = await fetcher(address, {
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      credentials: 'omit',
      ...options,
    });
  } catch (error) {
    throw { code: error?.name === 'AbortError' ? 'cancelled' : 'ai_unreachable' };
  }
  if (!response.ok) throw await readFailure(response);
  return response.json().catch(() => null);
}

const MAX_MODELS = 1000;
/** Modelos que esta chave pode usar, na ordem do serviço: [{ id, name }]. O endereço /models é igual nos dois formatos. */
export async function listAiModels({ url, key }, { signal, fetcher = fetch } = {}) {
  const base = normalizeAiUrl(url);
  if (!base) throw { code: 'ai_not_configured' };
  const protocol = protocolOf(base);
  const address = base + '/models' + (protocol === anthropicProtocol ? '?limit=' + MAX_MODELS : '');
  const data = await request(address, { signal, headers: protocol.headers(key ?? '') }, fetcher);
  return (Array.isArray(data?.data) ? data.data : [])
    .filter((model) => typeof model?.id === 'string' && model.id)
    .slice(0, MAX_MODELS)
    .map(({ id, display_name: displayName, name }) => ({ id, name: String(displayName || name || id) }));
}

export async function callAiService({ url, model, key }, prompt, { signal, fetcher = fetch } = {}) {
  const base = normalizeAiUrl(url);
  if (!base || !model) throw { code: 'ai_not_configured' };
  const protocol = protocolOf(base);
  const options = {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', ...protocol.headers(key ?? '') },
    body: JSON.stringify(protocol.body(model, prompt)),
  };
  const { text, truncated } = protocol.read(await request(base + protocol.path, options, fetcher));
  if (typeof text !== 'string' || !text.trim()) throw { code: 'empty_completion' };
  return { text, truncated };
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

export const createServiceAi = ({ name = 'Assistente', url, model, key }) =>
  normalizeAiUrl(url) && model
    ? fromCompletion(name, (prompt, options) => callAiService({ url, model, key }, prompt, options))
    : null;

export const createAccountAi = (requestApi) =>
  fromCompletion('Assistente da conta', (prompt) =>
    requestApi('assistant', { method: 'POST', body: { prompt }, timeout: 290_000 }),
  );

export const createKitAi = (callKit) =>
  fromCompletion('Assistente do computador', async (prompt) => {
    const { texto, cortado } = await callKit('perguntar_ia', { texto: prompt });
    return { text: texto, truncated: cortado };
  });

export const createClaudeAi = (sample) =>
  sample && {
    name: 'Claude',
    text: (prompt, options) => sample(prompt, { cache: false, ...options }),
    json: (prompt, options) => sample.json(prompt, { cache: false, ...options }),
  };

/* ---------- modelo do próprio navegador (Prompt API), sem chave e sem sair do aparelho ---------- */
/**
 * Só usa o modelo se ele já estiver pronto neste aparelho. Baixar o modelo
 * (alguns GB) nunca acontece escondido num clique de analisar: o preparo é
 * explícito, pelo "Testar a conexão" (prepareBrowserAi).
 */
export function createBrowserAi(languageModel = globalThis.LanguageModel) {
  if (!languageModel?.availability || !languageModel?.create) return null;
  return fromCompletion('Assistente do navegador', async (prompt, options = {}) => {
    if ((await languageModel.availability()) !== 'available') throw { code: 'ai_browser_not_ready' };
    let session;
    try {
      session = await languageModel.create({
        initialPrompts: [{ role: 'system', content: SYSTEM_GUARDRAILS }],
      });
    } catch {
      session = await languageModel.create();
      prompt = SYSTEM_GUARDRAILS + '\n\n' + prompt;
    }
    try {
      const text = await session.prompt(prompt, { signal: options.signal }).catch((error) => {
        if (options.signal?.aborted || error?.name === 'AbortError') throw { code: 'cancelled' };
        throw { code: 'ai_unavailable' };
      });
      if (typeof text !== 'string' || !text.trim()) throw { code: 'empty_completion' };
      return { text, truncated: false };
    } finally {
      session.destroy?.();
    }
  });
}

/** Preparo explícito: pode baixar o modelo do navegador, porque a pessoa pediu o teste. */
export async function prepareBrowserAi(languageModel = globalThis.LanguageModel) {
  const ai = createBrowserAi(languageModel);
  if (!ai) throw { code: 'ai_browser_not_ready' };
  const availability = await languageModel.availability();
  if (availability === 'unavailable') throw { code: 'ai_browser_not_ready' };
  if (availability !== 'available') {
    const session = await languageModel.create();
    try {
      const text = await session.prompt('Responda só com a palavra: funcionando');
      return { text: String(text ?? ''), truncated: false };
    } finally {
      session.destroy?.();
    }
  }
  return ai.text('Responda só com a palavra: funcionando');
}
