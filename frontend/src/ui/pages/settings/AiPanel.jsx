import { useState } from 'react';
import { isKeyRemembered, loadModels, saveAiSettings, testAi } from '../../../application/aiSettings.js';
import { t } from '../../../application/i18n.js';
import { IS_CLAUDE, useStore } from '../../../application/store.js';
import { AI_SERVICES, normalizeAiUrl } from '../../../infrastructure/aiProviders.js';
import { Field, Message, Panel, hintId } from '../../components/basics.jsx';

/** Dois caminhos, pelo efeito. Sem conectar nada, o JobPulse usa o método do career-ops, a fonte do projeto. */
const PATHS = [
  {
    id: 'careerops',
    inputId: 'caminhoCareerOps',
    title: 'Deixar como está — grátis, sem conectar nada',
    effect:
      'O padrão, e já resolve: o JobPulse usa o método do career-ops com o seu currículo — compara cada vaga requisito a requisito, mostra o que falta, reorganiza o currículo para a vaga e prepara os textos, sem inventar nada e sem você copiar e colar em outro lugar. No computador, com o programa do JobPulse aberto no computador, ele usa também os arquivos e as conferências do seu career-ops.',
  },
  {
    id: 'key',
    inputId: 'caminhoChave',
    title: IS_CLAUDE ? 'Conectar outro assistente — avançado' : 'Conectar um serviço de textos — avançado',
    effect:
      'Para um assistente responder dentro do app, com textos mais elaborados. Só vale a pena se você já tem uma chave: o uso pode ser cobrado pelo serviço escolhido, à parte da assinatura que você já tem. Sem conectar nada, o JobPulse faz o mesmo trabalho, de graça.',
  },
];

const CLAUDE_OPTIONS = [
  ['claude', 'Claude (já ligado)'],
  ['kit', 'Outro assistente, pelo programa no computador'],
];
const SERVICE_OPTIONS = Object.entries(AI_SERVICES).map(([id, { name }]) => [id, name]);

const BROWSER_OPTION = ['navegador', 'Textos pelo navegador — grátis, neste aparelho'];
function getOptions(account, source) {
  if (IS_CLAUDE) return CLAUDE_OPTIONS;
  if (!account?.features?.assistantModel && source !== 'account') return [BROWSER_OPTION, ...SERVICE_OPTIONS];
  return [['account', 'Assistente já ligado à sua conta'], BROWSER_OPTION, ...SERVICE_OPTIONS];
}

/** Configuração antiga não tem caminho gravado: ele sai da fonte que já estava salva. */
const savedPath = ({ path, source }) =>
  PATHS.some(({ id }) => id === path) ? path : source === 'offline' ? 'careerops' : 'key';

function toConfig(form) {
  if (form.path !== 'key') return { source: 'offline', path: form.path };
  const service = AI_SERVICES[form.source];
  return service
    ? { source: form.source, name: service.name, url: normalizeAiUrl(form.url), model: form.model.trim(), path: 'key' }
    : { source: form.source, path: 'key' };
}

const OTHER_MODEL = '';

/** Lista quando o serviço já respondeu; campo de texto antes disso ou para uma versão fora da lista. */
function ModelField({ form, change }) {
  const { aiModels, busy } = useStore();
  const [isTyping, setIsTyping] = useState(false);
  const url = normalizeAiUrl(form.url);
  const models = aiModels.url === url ? aiModels.models : [];
  const showList = models.length > 0 && !isTyping;
  const isKnown = models.some(({ id }) => id === form.model);
  const choose = (event) => {
    if (event.target.value === OTHER_MODEL) setIsTyping(true);
    else change({ model: event.target.value });
  };
  const load = async () => {
    setIsTyping(false);
    await loadModels({ source: form.source, url }, form.key.trim());
  };
  return (
    <Field
      id="iaModelo"
      label={t('Qual versão usar')}
      hint={t(
        'Já vem uma escolhida, e ela costuma bastar. Para trocar, veja as opções com a sua chave ou escreva o nome que o serviço mostra.',
      )}
    >
      <div className="com-acao">
        {showList ? (
          <select id="iaModelo" aria-describedby={hintId('iaModelo')} value={form.model} onChange={choose}>
            {!isKnown && <option value={form.model}>{form.model || t('Escolha uma opção')}</option>}
            {models.map(({ id, name }) => (
              <option key={id} value={id}>
                {name === id ? id : `${name} (${id})`}
              </option>
            ))}
            {form.model && <option value={OTHER_MODEL}>{t('Escrever outra…')}</option>}
          </select>
        ) : (
          <input
            id="iaModelo"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={hintId('iaModelo')}
            value={form.model}
            onChange={(event) => change({ model: event.target.value })}
          />
        )}
        <button type="button" id="bModelos" disabled={!!busy.models} onClick={load}>
          {models.length ? t('Atualizar opções') : t('Ver opções')}
        </button>
      </div>
    </Field>
  );
}

const ServiceFields = ({ form, change }) => (
  <>
    <p className="s">{t(AI_SERVICES[form.source].help)}</p>
    <Field
      id="iaChave"
      label={form.source === 'local' ? t('Sua chave (se tiver)') : t('Sua chave')}
      hint={t(
        'Cole a chave que o serviço te deu. Ela fica só neste aparelho e só é usada para falar com esse serviço. Prefira uma chave com limite de gasto. Não tem chave? Volte para o career-ops, aqui em cima: funciona do mesmo jeito, de graça.',
      )}
    >
      <input
        id="iaChave"
        type="password"
        autoComplete="off"
        aria-describedby={hintId('iaChave')}
        value={form.key}
        onChange={(event) => change({ key: event.target.value })}
      />
    </Field>
    <label className="marca-caixa" htmlFor="iaLembrar">
      <input
        id="iaLembrar"
        type="checkbox"
        checked={form.rememberKey}
        onChange={(event) => change({ rememberKey: event.target.checked })}
      />{' '}
      {t('Lembrar a chave neste aparelho')}
    </label>
    <ModelField key={form.source} form={form} change={change} />
    <Field
      id="iaUrl"
      label={t('Endereço do serviço')}
      hint={t('Já vem preenchido. Só mude se o serviço tiver te passado outro endereço.')}
    >
      <input
        id="iaUrl"
        type="url"
        placeholder="https://"
        autoComplete="off"
        spellCheck={false}
        aria-describedby={hintId('iaUrl')}
        value={form.url}
        onChange={(event) => change({ url: event.target.value })}
      />
    </Field>
  </>
);

const HELP = {
  account:
    'Já está ligado à sua conta: você não precisa colar chave nenhuma. Se um dia não responder, o JobPulse faz, de graça, e te avisa.',
  claude:
    'Já está ligado aqui dentro: você não precisa colar chave nenhuma. Se um dia não responder, o JobPulse faz, de graça, e te avisa.',
  kit: 'Funciona pelo programa do JobPulse no seu computador. Se ele não estiver aberto, o JobPulse faz, de graça, e te avisa.',
  navegador:
    'Sem conectar nada e sem enviar nada para fora: usa o recurso que já vem no Chrome de computador atualizado, quando o aparelho tem espaço e memória de sobra. Toque em “Testar a conexão” para preparar (na primeira vez ele pode baixar o assistente, alguns GB). O português dele é mais simples que o de um assistente com chave e, se não estiver pronto, o JobPulse faz e te avisa.',
};

const CareerOpsSteps = () => (
  <div className="pilha">
    <p className="s">{t('Nada para preencher aqui. Quando abrir uma vaga, os botões já trabalham pelo career-ops:')}</p>
    <ol className="passos">
      <li>{t('Analisar vaga compara cada requisito com o seu currículo e mostra o que falta.')}</li>
      <li>{t('Gerar currículo reorganiza só fatos que já estão no seu currículo.')}</li>
      <li>{t('Preparar candidatura deixa os textos prontos e para antes do envio: quem envia é você.')}</li>
    </ol>
    <p className="s">
      {IS_CLAUDE
        ? t(
            'Neste computador, com o programa do JobPulse aberto no computador, a análise usa também a nota do seu career-ops e o currículo gerado é salvo e conferido lá.',
          )
        : t(
            'Aqui no site, o JobPulse não alcança os arquivos do seu computador: ele usa o método do career-ops com o currículo salvo na sua conta. Sincronizar as vagas e salvar o currículo no seu career-ops é a parte que só roda no computador, com o programa do JobPulse aberto no computador.',
          )}
    </p>
  </div>
);

export function AiPanel() {
  const { aiConfig, aiKey, account, busy } = useStore();
  const [draft, setDraft] = useState(null);
  const service = AI_SERVICES[aiConfig.source];
  const saved = {
    path: savedPath(aiConfig),
    source: aiConfig.source,
    url: aiConfig.url ?? service?.url ?? '',
    model: aiConfig.model ?? service?.model ?? '',
    key: aiKey,
    rememberKey: isKeyRemembered(),
  };
  const form = draft ?? saved;
  const change = (values) => setDraft({ ...form, ...values });
  const changeSource = (source) => {
    const { url = '', model = '' } = AI_SERVICES[source] ?? {};
    change({ source, url, model, key: '' });
  };
  const choosePath = (path) => {
    if (path !== 'key' || form.source !== 'offline') return change({ path });
    // Abrindo o avançado pela primeira vez: já deixa o primeiro serviço preenchido.
    const [source] = getOptions(account, form.source)[0];
    const { url = '', model = '' } = AI_SERVICES[source] ?? {};
    change({ path, source, url, model, key: '' });
  };
  const handleSubmit = (event) => {
    event.preventDefault();
    saveAiSettings(toConfig(form), form.path === 'key' ? form.key.trim() : '', form.rememberKey);
  };
  return (
    <Panel id="ia" title={t('Textos mais elaborados (opcional)')}>
      <p>
        {t(
          'Você não precisa conectar nada para usar o JobPulse: ele já analisa cada vaga, monta o currículo e prepara os textos, de graça. Conectar um serviço é opcional, só para textos mais elaborados. Em todos os caminhos, quem envia a candidatura é sempre você.',
        )}
      </p>
      {/* noValidate: quem explica o erro é a validação guiada, em português simples, não o navegador. */}
      <form id="fIA" className="pilha" noValidate onSubmit={handleSubmit}>
        <fieldset className="caminhos">
          <legend>{t('Como você quer ajuda com os textos?')}</legend>
          {PATHS.map(({ id, inputId, title, effect }) => (
            <label key={id} className="caminho" htmlFor={inputId}>
              <input
                id={inputId}
                type="radio"
                name="caminhoAssistente"
                value={id}
                checked={form.path === id}
                onChange={() => choosePath(id)}
              />
              <span>
                <strong>{t(title)}</strong>
                <span className="s">{t(effect)}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {form.path === 'careerops' && <CareerOpsSteps />}
        {form.path === 'key' && (
          <div className="pilha">
            <Field id="iaFonte" label={t('Qual serviço?')}>
              <select id="iaFonte" value={form.source} onChange={(event) => changeSource(event.target.value)}>
                {getOptions(account, aiConfig.source).map(([id, name]) => (
                  <option key={id} value={id}>
                    {t(name)}
                  </option>
                ))}
              </select>
            </Field>
            {AI_SERVICES[form.source] && <ServiceFields form={form} change={change} />}
            {HELP[form.source] && <p className="s">{t(HELP[form.source])}</p>}
            <p className="s">
              {t(
                'Com o assistente conectado, o seu currículo e a vaga são enviados para ele quando você pede um texto. Se ele falhar, o JobPulse faz, de graça, e te avisa o motivo.',
              )}
            </p>
          </div>
        )}
        <div className="linha">
          <button className="p">{t('Salvar escolha')}</button>
          {form.path === 'key' && (
            <button
              type="button"
              id="bTestarIA"
              disabled={!!busy.ai}
              onClick={() => testAi(toConfig(form), form.key.trim())}
            >
              {t('Testar a conexão')}
            </button>
          )}
        </div>
        <Message place="ai" id="msgIA" />
      </form>
    </Panel>
  );
}
