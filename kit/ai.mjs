// Pergunta ao Claude ou a uma IA no formato da OpenAI (Muse, OpenRouter, Ollama...). A chave fica no .env e nunca sai daqui.
import { callAiService, normalizeAiUrl } from '../frontend/src/infrastructure/aiProviders.js';

const TIMEOUT = 5 * 60_000;
const MAX_PROMPT = 300_000;
const REASONS = {
  ai_not_configured: 'Falta configurar RADAR_IA_URL e RADAR_IA_MODELO no .env do kit.',
  ai_invalid_key: 'A IA recusou a chave. Confira RADAR_IA_CHAVE no .env do kit.',
  ai_unknown_model: 'A IA não conhece esse modelo. Confira RADAR_IA_MODELO no .env do kit.',
  ai_no_credit: 'Sua conta nesse serviço de IA está sem saldo.',
  ai_unreachable: 'Não consegui falar com a IA. Confira a internet e o endereço no .env do kit.',
  rate_limited: 'A IA atingiu o limite de uso. Espere alguns minutos.',
  empty_completion: 'A IA respondeu em branco. Tente de novo.',
  cancelled: 'A IA demorou mais de 5 minutos.',
  ai_unavailable: 'A IA respondeu com erro. Tente de novo em alguns minutos.',
};

/** texto e cortado são os nomes que a ferramenta MCP perguntar_ia devolve. */
export async function askAi({ ia }, prompt, fetcher = fetch) {
  if (!String(prompt ?? '').trim() || prompt.length > MAX_PROMPT) throw new Error('Texto vazio ou grande demais.');
  const service = { url: ia.url, model: ia.modelo, key: ia.chave };
  try {
    const { text, truncated } = await callAiService(service, prompt, { signal: AbortSignal.timeout(TIMEOUT), fetcher });
    return { texto: text, cortado: truncated };
  } catch (error) {
    throw new Error(REASONS[error?.code] ?? REASONS.ai_unavailable);
  }
}

/** Para mostrar na tela: nunca inclui a chave. */
export const describeAi = ({ ia }) => ({ ligada: !!(normalizeAiUrl(ia.url) && ia.modelo), modelo: ia.modelo });
