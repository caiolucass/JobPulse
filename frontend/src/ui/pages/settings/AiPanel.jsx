import { useState } from 'react';
import { isKeyRemembered, loadModels, saveAiSettings, testAi } from '../../../application/aiSettings.js';
import { IS_CLAUDE, useStore } from '../../../application/store.js';
import { AI_SERVICES, normalizeAiUrl } from '../../../infrastructure/aiProviders.js';
import { Field, Message, Panel, hintId } from '../../components/basics.jsx';

/** Os três caminhos, pelo efeito. Só o avançado pede chave; os outros dois já funcionam. */
const PATHS = [
  {
    id: 'solo',
    inputId: 'caminhoSolo',
    title: 'Só o JobPulse — grátis',
    effect:
      'O padrão, e já resolve: compara cada vaga com o seu currículo, mostra o que falta, reorganiza o currículo para a vaga e prepara os textos com as suas palavras. Sem conta, sem chave, e nada sai do seu aparelho.',
  },
  {
    id: 'own',
    inputId: 'caminhoProprio',
    title: 'Usar o assistente que já tenho — sem chave',
    effect:
      'Para quem já usa o Muse, o Claude, o ChatGPT ou outro assistente. Você não configura nada aqui: em cada vaga, copia o pedido pronto, cola lá e traz a resposta de volta. Sem custo extra além do que você já paga lá.',
  },
  {
    id: 'key',
    inputId: 'caminhoChave',
    title: IS_CLAUDE ? 'Conectar outro assistente — avançado' : 'Conectar com uma chave — avançado',
    effect:
      'Para o assistente responder dentro do app, sem copiar e colar. Só vale a pena se você já tem uma chave: o uso pode ser cobrado pelo serviço escolhido, à parte da assinatura que você já tem.',
  },
];

const CLAUDE_OPTIONS = [
  ['claude', 'Claude (já ligado)'],
  ['kit', 'Outro assistente, pelo programa no computador'],
];
const SERVICE_OPTIONS = Object.entries(AI_SERVICES).map(([id, { name }]) => [id, name]);

function getOptions(account, source) {
  if (IS_CLAUDE) return CLAUDE_OPTIONS;
  if (!account?.features?.assistantModel && source !== 'account') return SERVICE_OPTIONS;
  return [['account', 'Assistente já ligado à sua conta'], ...SERVICE_OPTIONS];
}

/** Configuração antiga não tem caminho gravado: ele sai da fonte que já estava salva. */
const savedPath = ({ path, source }) =>
  PATHS.some(({ id }) => id === path) ? path : source === 'offline' ? 'solo' : 'key';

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
      label="Qual versão usar"
      hint="Já vem uma escolhida, e ela costuma bastar. Para trocar, veja as opções com a sua chave ou escreva o nome que o serviço mostra."
    >
      <div className="com-acao">
        {showList ? (
          <select id="iaModelo" aria-describedby={hintId('iaModelo')} value={form.model} onChange={choose}>
            {!isKnown && <option value={form.model}>{form.model || 'Escolha uma opção'}</option>}
            {models.map(({ id, name }) => (
              <option key={id} value={id}>
                {name === id ? id : `${name} (${id})`}
              </option>
            ))}
            {form.model && <option value={OTHER_MODEL}>Escrever outra…</option>}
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
          {models.length ? 'Atualizar opções' : 'Ver opções'}
        </button>
      </div>
    </Field>
  );
}

const ServiceFields = ({ form, change }) => (
  <>
    <p className="s">{AI_SERVICES[form.source].help}</p>
    <Field
      id="iaChave"
      label={form.source === 'local' ? 'Sua chave (se tiver)' : 'Sua chave'}
      hint="Cole a chave que o serviço te deu. Ela fica só neste aparelho e só é usada para falar com esse serviço. Prefira uma chave com limite de gasto. Não tem chave? Volte para um dos caminhos de cima: funciona do mesmo jeito, de graça."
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
    <Field
      id="iaUrl"
      label="Endereço do serviço"
      hint="Já vem preenchido. Só mude se o serviço tiver te passado outro endereço."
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
    'Já está ligado à sua conta: você não precisa colar chave nenhuma. Se um dia não responder, o JobPulse faz a própria versão, de graça, e te avisa.',
  claude:
    'Já está ligado aqui dentro: você não precisa colar chave nenhuma. Se um dia não responder, o JobPulse faz a própria versão, de graça, e te avisa.',
  kit: 'Funciona pelo programa do JobPulse no seu computador. Se ele não estiver aberto, o app faz a própria versão, de graça, e te avisa.',
};

const OwnPathSteps = () => (
  <div className="pilha">
    <p className="s">Nada para preencher aqui. Quando abrir uma vaga:</p>
    <ol className="passos">
      <li>Na vaga, abra “Usar o assistente que já tenho, sem chave”.</li>
      <li>Copie o pedido pronto e cole no assistente que você já usa.</li>
      <li>Copie a resposta e cole de volta na vaga. O app confere tudo com o seu currículo.</li>
    </ol>
    <p className="s">
      O pedido leva a vaga e o seu currículo para o assistente que você escolher — é você quem cola, então você vê
      exatamente o que vai.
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
    <Panel id="ia" title="Meu assistente (opcional)">
      <p>
        Você não precisa conectar nada para usar o JobPulse: ele já compara as vagas com o seu currículo e prepara os
        textos, de graça. Se quiser textos mais elaborados, escolha um caminho abaixo. Em todos eles, quem envia a
        candidatura é sempre você.
      </p>
      {/* noValidate: quem explica o erro é a validação guiada, em português simples, não o navegador. */}
      <form id="fIA" className="pilha" noValidate onSubmit={handleSubmit}>
        <fieldset className="caminhos">
          <legend>Como você quer ajuda com os textos?</legend>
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
                <strong>{title}</strong>
                <span className="s">{effect}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {form.path === 'own' && <OwnPathSteps />}
        {form.path === 'key' && (
          <div className="pilha">
            <Field id="iaFonte" label="Qual assistente?">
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
            <p className="s">
              Com o assistente conectado, o seu currículo e a vaga são enviados para ele quando você pede um texto. Se
              ele falhar, o JobPulse faz a própria versão, de graça, e te avisa o motivo.
            </p>
          </div>
        )}
        <div className="linha">
          <button className="p">Salvar escolha</button>
          {form.path === 'key' && (
            <button
              type="button"
              id="bTestarIA"
              disabled={!!busy.ai}
              onClick={() => testAi(toConfig(form), form.key.trim())}
            >
              Testar a conexão
            </button>
          )}
        </div>
        <Message place="ai" id="msgIA" />
      </form>
    </Panel>
  );
}
