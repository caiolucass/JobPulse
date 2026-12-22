// Escolha da IA. No site, a chave fica na aba aberta, ou no aparelho se a pessoa pedir.
import { AI_SERVICES, listAiModels } from '../infrastructure/aiProviders.js';
import { deviceStorage, tabStorage } from '../infrastructure/browserStorage.js';
import { getAi } from './assistant.js';
import { describeError } from './errors.js';
import { plural, showError, showMessage, whileBusy } from './feedback.js';
import { IS_CLAUDE, setState } from './store.js';

const PLACE = 'ai';
const UNAVAILABLE = {
  account: 'Entre na sua conta para usar esta IA.',
  kit: 'O kit só responde no app instalado no computador.',
  claude: 'O Claude não está disponível nesta janela.',
};

const WITHOUT_KEY = 'Sem chave, o próprio app faz tudo, de graça.';
const isMissingKey = ({ source }, key) => !!AI_SERVICES[source] && source !== 'local' && !key;

export const isKeyRemembered = () => !!deviceStorage.get('ai-key');

export function saveAiSettings(config, key, rememberKey) {
  if (AI_SERVICES[config.source] && (!config.url || !config.model)) {
    return showError(PLACE, 'Preencha o endereço, com https, e o modelo.');
  }
  setState({ aiConfig: config, aiKey: key, aiFallback: null });
  deviceStorage.set('ai', JSON.stringify(config));
  if (!IS_CLAUDE) {
    tabStorage.set('ai-key', key);
    deviceStorage.set('ai-key', rememberKey ? key : '');
  }
  showMessage(PLACE, isMissingKey(config, key) ? 'Salvo. ' + WITHOUT_KEY : 'Salvo.');
}

/** Os modelos vêm do próprio serviço, com a chave da pessoa. */
export const loadModels = ({ source, url }, key) =>
  whileBusy('models', async () => {
    if (isMissingKey({ source }, key))
      return showMessage(PLACE, 'O serviço só mostra a lista com a chave. ' + WITHOUT_KEY);
    showMessage(PLACE, 'Buscando os modelos…');
    try {
      const models = await listAiModels({ url, key });
      setState({ aiModels: { url, models } });
      if (models.length) showMessage(PLACE, plural(models.length, 'modelo disponível', 'modelos disponíveis') + '.');
      else showError(PLACE, 'O serviço não listou modelos. Escreva o nome do modelo.');
    } catch (error) {
      showError(PLACE, describeError(error, 'Não consegui listar os modelos.'));
    }
  });

export const testAi = (config, key) =>
  whileBusy(PLACE, async () => {
    setState({ aiConfig: config, aiKey: key, aiFallback: null });
    const ai = getAi();
    if (config.source === 'offline')
      return showMessage(PLACE, 'Pronto para usar: não precisa de chave nem de internet.');
    if (isMissingKey(config, key)) return showMessage(PLACE, WITHOUT_KEY);
    if (!ai) return showError(PLACE, UNAVAILABLE[config.source] || 'Preencha o endereço (https), o modelo e a chave.');
    showMessage(PLACE, 'Testando…');
    try {
      const { text } = await ai.text('Responda só com a palavra: funcionando');
      showMessage(PLACE, `${ai.name} respondeu: ${text.trim().slice(0, 80)}`);
    } catch (error) {
      showError(PLACE, describeError(error, 'A IA não respondeu.'));
    }
  });
