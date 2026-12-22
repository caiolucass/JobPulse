// Escolha da IA. No site, a chave fica na aba aberta, ou no aparelho se a pessoa pedir.
import { AI_SERVICES } from '../infrastructure/aiProviders.js';
import { deviceStorage, tabStorage } from '../infrastructure/browserStorage.js';
import { getAi } from './assistant.js';
import { describeError } from './errors.js';
import { showError, showMessage, whileBusy } from './feedback.js';
import { IS_CLAUDE, setState } from './store.js';

const PLACE = 'ai';
const UNAVAILABLE = {
  account: 'Entre na sua conta para usar esta IA.',
  kit: 'O kit só responde no app instalado no computador.',
  claude: 'O Claude não está disponível nesta janela.',
};

export const isKeyRemembered = () => !!deviceStorage.get('ai-key');

export function saveAiSettings(config, key, rememberKey) {
  if (AI_SERVICES[config.source] && (!config.url || !config.model)) {
    return showError(PLACE, 'Preencha o endereço, com https, e o modelo.');
  }
  setState({ aiConfig: config, aiKey: key });
  deviceStorage.set('ai', JSON.stringify(config));
  if (!IS_CLAUDE) {
    tabStorage.set('ai-key', key);
    deviceStorage.set('ai-key', rememberKey ? key : '');
  }
  showMessage(PLACE, 'Salvo.');
}

export const testAi = (config, key) =>
  whileBusy(PLACE, async () => {
    setState({ aiConfig: config, aiKey: key });
    const ai = getAi();
    if (!ai) return showError(PLACE, UNAVAILABLE[config.source] || 'Preencha o endereço (https), o modelo e a chave.');
    showMessage(PLACE, 'Testando…');
    try {
      const { text } = await ai.text('Responda só com a palavra: funcionando');
      showMessage(PLACE, `${ai.name} respondeu: ${text.trim().slice(0, 80)}`);
    } catch (error) {
      showError(PLACE, describeError(error, 'A IA não respondeu.'));
    }
  });
