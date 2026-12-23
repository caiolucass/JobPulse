// Escolha do assistente. No site, a chave fica na aba aberta, ou no aparelho se a pessoa pedir.
import { AI_SERVICES, listAiModels, normalizeAiUrl, prepareBrowserAi } from '../infrastructure/aiProviders.js';
import { deviceStorage, tabStorage } from '../infrastructure/browserStorage.js';
import { getAi } from './assistant.js';
import { describeError } from './errors.js';
import { plural, showError, showMessage, whileBusy } from './feedback.js';
import { IS_CLAUDE, setState } from './store.js';

const PLACE = 'ai';
const UNAVAILABLE = {
  account: 'Entre na sua conta para usar o assistente já ligado a ela.',
  kit: 'O programa no computador não respondeu. Abra o JobPulse por lá ou escolha outro caminho acima.',
  claude: 'O Claude não está disponível nesta janela. Escolha outro caminho acima.',
  navegador:
    'Este navegador não tem assistente próprio pronto. Ele existe no Chrome de computador atualizado; nos outros, o career-ops faz, sem chave.',
};

/** Toda falha nesse fluxo termina com a saída simples: o app continua resolvendo, de graça. */
const EXIT = 'Enquanto isso, o career-ops continua fazendo tudo de graça, sem chave.';
const WITHOUT_KEY = 'Sem chave, quem trabalha é o career-ops: os mesmos botões, dentro do app, de graça.';
const isMissingKey = ({ source }, key) => !!AI_SERVICES[source] && source !== 'local' && !key;

/**
 * O que falta para conectar, em ordem, dizendo onde arrumar. Devolve '' quando está tudo pronto.
 * Endereço e versão já vêm preenchidos: só faltam se a pessoa apagou ou colou algo que não serve.
 */
function whatIsMissing(config, key) {
  if (!AI_SERVICES[config.source]) return '';
  if (!normalizeAiUrl(config.url ?? ''))
    return 'Esse endereço não parece certo: ele precisa começar com https://. Confira o campo “Endereço do serviço” — ou volte para “Usar o career-ops”, que já funciona de graça.';
  if (!config.model?.trim())
    return 'Falta dizer qual versão usar. Toque em “Ver opções” e escolha uma, ou escreva o nome que o serviço mostra.';
  if (isMissingKey(config, key))
    return 'Falta a sua chave: cole a que o serviço te deu no campo “Sua chave”. Não tem chave? ' + WITHOUT_KEY;
  return '';
}

export const isKeyRemembered = () => !!deviceStorage.get('ai-key');

const SAVED = {
  careerops: 'Salvo. Sem chave, quem trabalha é o career-ops: os mesmos botões em cada vaga, dentro do app.',
};

export function saveAiSettings(config, key, rememberKey) {
  const missing = whatIsMissing(config, key);
  const onlyKeyMissing = missing.startsWith('Falta a sua chave');
  if (onlyKeyMissing)
    // Sem chave não é erro: a escolha fica salva e o app faz a própria versão, de graça.
    showMessage(PLACE, 'Salvo. ' + WITHOUT_KEY);
  else if (missing) return showError(PLACE, missing);
  else showMessage(PLACE, SAVED[config.path] ?? 'Salvo. Toque em “Testar a conexão” para conferir se responde.');
  setState({ aiConfig: config, aiKey: key, aiFallback: null });
  deviceStorage.set('ai', JSON.stringify(config));
  if (!IS_CLAUDE) {
    tabStorage.set('ai-key', key);
    deviceStorage.set('ai-key', rememberKey ? key : '');
  }
}

/** As versões vêm do próprio serviço, com a chave da pessoa. */
export const loadModels = ({ source, url }, key) =>
  whileBusy('models', async () => {
    if (!normalizeAiUrl(url ?? ''))
      return showError(PLACE, 'Confira o campo “Endereço do serviço”: ele precisa começar com https://. ' + EXIT);
    if (isMissingKey({ source }, key))
      return showMessage(PLACE, 'O serviço só mostra as opções com a sua chave. ' + WITHOUT_KEY);
    showMessage(PLACE, 'Buscando as opções…');
    try {
      const models = await listAiModels({ url, key });
      setState({ aiModels: { url, models } });
      if (models.length) showMessage(PLACE, plural(models.length, 'opção disponível', 'opções disponíveis') + '.');
      else
        showError(PLACE, 'O serviço não mostrou opções. Escreva o nome da versão que ele mostra no site dele. ' + EXIT);
    } catch (error) {
      showError(PLACE, describeError(error, 'Não consegui buscar as opções. ' + EXIT));
    }
  });

export const testAi = (config, key) =>
  whileBusy(PLACE, async () => {
    const missing = whatIsMissing(config, key);
    if (missing) return showMessage(PLACE, missing);
    setState({ aiConfig: config, aiKey: key, aiFallback: null });
    if (config.source === 'navegador') {
      // Único momento em que o modelo do navegador pode baixar: a pessoa pediu o teste.
      showMessage(
        PLACE,
        'Preparando o assistente do navegador. Na primeira vez, ele pode baixar o assistente (alguns GB) e demorar.',
      );
      try {
        const { text } = await prepareBrowserAi();
        showMessage(
          PLACE,
          `Pronto: o assistente do navegador respondeu “${text.trim().slice(0, 80)}”. Nada sai deste aparelho. Pode salvar a escolha.`,
        );
      } catch (error) {
        showError(PLACE, describeError(error, UNAVAILABLE.navegador + ' ' + EXIT));
      }
      return;
    }
    const ai = getAi();
    if (!ai) return showError(PLACE, (UNAVAILABLE[config.source] || 'Confira os campos acima.') + ' ' + EXIT);
    showMessage(PLACE, 'Testando a conexão…');
    try {
      const { text } = await ai.text('Responda só com a palavra: funcionando');
      showMessage(PLACE, `Pronto: ${ai.name} respondeu “${text.trim().slice(0, 80)}”. Pode salvar a escolha.`);
    } catch (error) {
      const localHint =
        config.source === 'local' && error?.code === 'ai_unreachable'
          ? `Não consegui falar com o assistente do seu computador. Confira se ele está aberto e, usando o JobPulse pelo site, libere só este endereço nele (no Ollama: OLLAMA_ORIGINS=${globalThis.location?.origin ?? 'o endereço deste site'}, nunca *) e reinicie o assistente. ` +
            EXIT
          : null;
      showError(PLACE, localHint ?? describeError(error, 'O assistente não respondeu. ' + EXIT));
    }
  });
