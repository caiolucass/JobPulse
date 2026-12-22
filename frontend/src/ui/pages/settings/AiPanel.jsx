import { useState } from 'react';
import { isKeyRemembered, saveAiSettings, testAi } from '../../../application/aiSettings.js';
import { IS_CLAUDE, useStore } from '../../../application/store.js';
import { AI_SERVICES, normalizeAiUrl } from '../../../infrastructure/aiProviders.js';
import { Field, Message, Panel, hintId } from '../../components/basics.jsx';

const CLAUDE_OPTIONS = [
  ['claude', 'Claude'],
  ['kit', 'Outra IA, pelo kit no computador (Muse e outras)'],
];
const SERVICE_OPTIONS = Object.entries(AI_SERVICES).map(([id, { name }]) => [id, name]);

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

const ServiceFields = ({ form, change }) => (
  <>
    <p className="s">{AI_SERVICES[form.source].help}</p>
    <div className="dois">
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
      <Field id="iaModelo" label="Modelo">
        <input
          id="iaModelo"
          autoComplete="off"
          spellCheck={false}
          value={form.model}
          onChange={(event) => change({ model: event.target.value })}
        />
      </Field>
    </div>
    <Field
      id="iaChave"
      label="Chave da API"
      hint="Fica só neste aparelho e vai apenas para o endereço acima. Use uma chave com limite de gasto."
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
  </>
);

const HELP = {
  account: 'A chave fica no servidor. Funciona com qualquer serviço, mesmo os que não aceitam chamadas do navegador.',
  kit: (
    <>
      A chave fica no arquivo <code>.env</code> da pasta radar-vagas, no computador. O README do projeto mostra como
      preencher, com o exemplo do Muse.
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
      <p>Escolha quem analisa as vagas e escreve os textos. Seu currículo e a vaga são enviados para essa IA.</p>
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
