import { useState } from 'react';
import { isKeyRemembered, loadModels, saveAiSettings, testAi } from '../../../application/aiSettings.js';
import { IS_CLAUDE, useStore } from '../../../application/store.js';
import { AI_SERVICES, normalizeAiUrl } from '../../../infrastructure/aiProviders.js';
import { Field, Message, Panel, hintId } from '../../components/basics.jsx';

const OFFLINE_OPTION = ['offline', 'Sem IA (grátis, no próprio app)'];
const CLAUDE_OPTIONS = [['claude', 'Claude'], ['kit', 'Outra IA, pelo kit no computador'], OFFLINE_OPTION];
const SERVICE_OPTIONS = [OFFLINE_OPTION, ...Object.entries(AI_SERVICES).map(([id, { name }]) => [id, name])];

function getOptions(account, source) {
  if (IS_CLAUDE) return CLAUDE_OPTIONS;
  const model = account?.features?.assistantModel;
  if (!model && source !== 'account') return SERVICE_OPTIONS;
  return [['account', 'IA da sua conta' + (model ? ` (${model})` : '')], ...SERVICE_OPTIONS];
}

function toConfig({ source, url, model }) {
  const service = AI_SERVICES[source];
  return service ? { source, name: service.name, url: normalizeAiUrl(url), model: model.trim() } : { source };
}

const OTHER_MODEL = '';

/** Lista quando o serviço já respondeu; campo de texto antes disso ou para um modelo fora da lista. */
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
    <Field id="iaModelo" label="Modelo" hint="Carregue a lista com a sua chave ou escreva o nome.">
      <div className="com-acao">
        {showList ? (
          <select id="iaModelo" aria-describedby={hintId('iaModelo')} value={form.model} onChange={choose}>
            {!isKnown && <option value={form.model}>{form.model || 'Escolha um modelo'}</option>}
            {models.map(({ id, name }) => (
              <option key={id} value={id}>
                {name === id ? id : `${name} (${id})`}
              </option>
            ))}
            {form.model && <option value={OTHER_MODEL}>Escrever outro…</option>}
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
          {models.length ? 'Atualizar lista' : 'Ver modelos'}
        </button>
      </div>
    </Field>
  );
}

const ServiceFields = ({ form, change }) => (
  <>
    <p className="s">{AI_SERVICES[form.source].help}</p>
    <Field id="iaUrl" label="Endereço da API">
      <input
        id="iaUrl"
        type="url"
        placeholder="https://"
        autoComplete="off"
        spellCheck={false}
        value={form.url}
        onChange={(event) => change({ url: event.target.value })}
      />
    </Field>
    <Field
      id="iaChave"
      label="Chave da API (opcional)"
      hint="Não tem? Deixe em branco: o app faz tudo de graça, e em cada vaga dá para usar a sua IA pelo site dela. Se preencher, fica só neste aparelho e vai apenas para o endereço acima. Use uma chave com limite de gasto."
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
      Lembrar a chave neste aparelho
    </label>
    <ModelField key={form.source} form={form} change={change} />
  </>
);

const HELP = {
  offline:
    'Não precisa de conta, chave nem internet, e nada sai do seu aparelho. Compara as tecnologias, dá a nota, reorganiza o currículo e monta um rascunho da candidatura, sempre com as suas palavras.',
  account: 'A chave fica no servidor. Funciona com qualquer serviço, mesmo os que não aceitam chamadas do navegador.',
  kit: (
    <>
      A chave fica no arquivo <code>.env</code> da pasta radar-vagas, no computador. O README do projeto mostra como
      preencher.
    </>
  ),
};

export function AiPanel() {
  const { aiConfig, aiKey, account, busy } = useStore();
  const [draft, setDraft] = useState(null);
  const service = AI_SERVICES[aiConfig.source];
  const saved = {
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
  const handleSubmit = (event) => {
    event.preventDefault();
    saveAiSettings(toConfig(form), form.key.trim(), form.rememberKey);
  };
  return (
    <Panel id="ia" title="Inteligência artificial">
      <p>
        Escolha quem analisa as vagas e escreve os textos. Com uma IA, seu currículo e a vaga são enviados para ela; se
        ela falhar, o app faz a versão sem IA.
      </p>
      <form id="fIA" className="pilha" onSubmit={handleSubmit}>
        <Field id="iaFonte" label="Usar">
          <select id="iaFonte" value={form.source} onChange={(event) => changeSource(event.target.value)}>
            {getOptions(account, aiConfig.source).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        {AI_SERVICES[form.source] && <ServiceFields form={form} change={change} />}
        {HELP[form.source] && <p className="s">{HELP[form.source]}</p>}
        <div className="linha">
          <button className="p">Salvar</button>
          <button
            type="button"
            id="bTestarIA"
            disabled={!!busy.ai}
            onClick={() => testAi(toConfig(form), form.key.trim())}
          >
            Testar
          </button>
        </div>
        <Message place="ai" id="msgIA" />
      </form>
    </Panel>
  );
}
