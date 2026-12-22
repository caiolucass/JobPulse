// Pergunta a uma IA no formato da OpenAI (Muse, OpenRouter, Ollama...). A chave fica no .env e nunca sai daqui.
import { chamarServico, urlDaIA } from '../frontend/src/lib/ia.js';

const MOTIVO = {
  ia_config: 'Falta configurar RADAR_IA_URL e RADAR_IA_MODELO no .env do kit.', ia_chave: 'A IA recusou a chave. Confira RADAR_IA_CHAVE no .env do kit.', ia_modelo: 'A IA não conhece esse modelo. Confira RADAR_IA_MODELO no .env do kit.',
  ia_saldo: 'Sua conta nesse serviço de IA está sem saldo.', ia_rede: 'Não consegui falar com a IA. Confira a internet e o endereço no .env do kit.', rate_limited: 'A IA atingiu o limite de uso. Espere alguns minutos.', empty_completion: 'A IA respondeu em branco. Tente de novo.', cancelled: 'A IA demorou mais de 5 minutos.', ia_erro: 'A IA respondeu com erro. Tente de novo em alguns minutos.',
};
export async function perguntarIA(cfg, texto, buscar = fetch) {
  if (!String(texto ?? '').trim() || texto.length > 300_000) throw new Error('Texto vazio ou grande demais.');
  try {
    const r = await chamarServico(cfg.ia, texto, { signal: AbortSignal.timeout(5 * 60_000), buscar });
    return { texto: r.text, cortado: r.truncated };
  } catch (e) { throw new Error(MOTIVO[e?.code] ?? MOTIVO.ia_erro); }
}
/** Para mostrar na tela: nunca inclui a chave. */
export const resumoIA = (cfg) => ({ ligada: !!(urlDaIA(cfg.ia.url) && cfg.ia.modelo), modelo: cfg.ia.modelo });
