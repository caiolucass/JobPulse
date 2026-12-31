import { useEffect } from 'react';
import { openResumeOf } from '../../application/assistant.js';
import { t } from '../../application/i18n.js';
import {
  changeJobForm,
  closeJobForm,
  fillFromClipboard,
  fillFromCopiedPage,
  fillFromLink,
  needsLinkedinPage,
  submitJobForm,
} from '../../application/jobs.js';
import { useStore } from '../../application/store.js';
import { isLinkedinPage } from '../../domain/importers.js';
import { safeUrl } from '../../domain/text.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';
import { Field, ScreenReaderText, hintId } from './basics.jsx';

const MODES = [
  ['single', 'Uma vaga'],
  ['alert', 'Alerta do LinkedIn'],
];

/** O erro fica ligado ao campo: o leitor de tela diz qual é e por quê. */
const bind = (form, field, id) => ({
  id,
  value: form[field],
  ...(form.error?.field === id && { 'aria-invalid': true, 'aria-errormessage': 'msgVaga' }),
  onChange: (event) => changeJobForm({ [field]: event.target.value }),
});

const ModeSwitch = ({ mode }) => (
  <div role="group" aria-label={t('Como adicionar')} className="segmento">
    {MODES.map(([value, label]) => (
      <button
        key={value}
        type="button"
        aria-pressed={mode === value}
        onClick={() => changeJobForm({ mode: value, error: null, notice: '' })}
      >
        {t(label)}
      </button>
    ))}
  </div>
);

const SingleJobFields = ({ form }) => (
  <>
    <Field id="fUrl" label="Link da vaga (obrigatório)" hint="Cole primeiro: o app preenche os outros campos sozinho.">
      <input
        aria-describedby={hintId('fUrl')}
        type="url"
        placeholder="https://"
        autoComplete="off"
        required
        readOnly={!!form.id}
        {...bind(form, 'url', 'fUrl')}
        onChange={(event) => fillFromLink(event.target.value)}
      />
    </Field>
    {needsLinkedinPage(form) && <LinkedinGuide form={form} />}
    <div className="dois">
      <Field id="fCargo" label="Cargo (obrigatório)">
        <input autoComplete="off" required {...bind(form, 'cargo', 'fCargo')} />
      </Field>
      <Field id="fEmpresa" label="Empresa (obrigatório)">
        <input autoComplete="off" required {...bind(form, 'empresa', 'fEmpresa')} />
      </Field>
    </div>
    <Field id="fLocal" label="Local e modelo de trabalho">
      <input autoComplete="off" {...bind(form, 'local', 'fLocal')} />
    </Field>
    <Field id="fDesc" label="Descrição completa" hint="Copie do anúncio. Sem ela, a análise fica superficial.">
      <textarea rows="7" aria-describedby={hintId('fDesc')} {...bind(form, 'descricao', 'fDesc')} />
    </Field>
  </>
);

const LINKEDIN_NOTICE =
  'O LinkedIn não deixa nenhum app abrir a vaga pelo link. Copie a página, e o app preenche tudo:';
const focusFirstField = () => document.getElementById('fCargo')?.focus();

function PageField() {
  const handlePaste = (event) => {
    const { clipboardData } = event;
    if (!fillFromCopiedPage(clipboardData.getData('text/plain'), clipboardData.getData('text/html'))) return;
    event.preventDefault();
    focusFirstField();
  };
  return (
    <Field id="fPagina" label="Página da vaga">
      <textarea id="fPagina" rows="4" onPaste={handlePaste} />
    </Field>
  );
}

/** Três passos no lugar de digitar tudo. Some quando a descrição chega. */
const LinkedinGuide = ({ form }) => (
  <div className="guia-linkedin">
    <ol className="passos">
      <li>
        <a className="btn" href={safeUrl(form.url.trim())} target="_blank" rel="noopener noreferrer">
          {t('Abrir a vaga')}
          <Icon name="external" />
          <ScreenReaderText>{t('em outra janela')}</ScreenReaderText>
        </a>
      </li>
      <li>
        {t('Lá, aperte Ctrl + A e depois Ctrl + C. No celular, segure um texto e toque em Selecionar tudo e Copiar.')}
      </li>
      <li>
        <button type="button" id="bPreencher" className="p" onClick={fillFromClipboard}>
          {t('Preencher com o que copiei')}
        </button>
      </li>
    </ol>
    {form.showsPageField && <PageField />}
  </div>
);

const AlertField = ({ form }) => (
  <Field
    id="fTexto"
    label="Texto do alerta"
    hint="Abra o e-mail de alerta de vagas, selecione tudo, copie e cole aqui."
  >
    <textarea rows="10" aria-describedby={hintId('fTexto')} {...bind(form, 'alertText', 'fTexto')} />
  </Field>
);

const FIELDS = { single: SingleJobFields, alert: AlertField };
const FIRST_FIELD = { single: 'fUrl', alert: 'fTexto' };

export function JobFormDialog() {
  const { jobForm: form } = useStore();
  const error = form?.error;
  useEffect(() => {
    if (error?.field) document.getElementById(error.field)?.focus();
  }, [error]);
  if (!form) return null;
  const handleSubmit = async (event) => {
    event.preventDefault();
    const wantsResume = event.nativeEvent.submitter?.value === 'resume';
    const job = await submitJobForm();
    if (job && wantsResume) openResumeOf(job);
  };
  /** Ctrl + V em qualquer campo também serve, quando o que foi copiado é a página inteira da vaga. */
  const handlePaste = (event) => {
    const text = event.clipboardData.getData('text/plain');
    if (form.mode !== 'single' || form.id || event.target.id === 'fPagina' || !isLinkedinPage(text)) return;
    if (!fillFromCopiedPage(text, event.clipboardData.getData('text/html'))) return;
    event.preventDefault();
    focusFirstField();
  };
  const isWaiting = form.mode === 'single' && needsLinkedinPage(form);
  const notice = [t(form.notice), isWaiting && t(LINKEDIN_NOTICE)].filter(Boolean).join(' ');
  const Fields = FIELDS[form.mode];
  return (
    <Dialog id="dlg" aria-labelledby="dlgT" focusOn={form.id ? 'fDesc' : FIRST_FIELD[form.mode]} onClose={closeJobForm}>
      <form id="fVaga" className="pilha" noValidate onSubmit={handleSubmit} onPaste={handlePaste}>
        <div className="cab-dialogo">
          <h2 id="dlgT">{t(form.id ? 'Editar vaga' : 'Adicionar vaga')}</h2>
          <button
            type="button"
            className="icone dica-direita"
            data-dica={t('Fechar')}
            aria-label={t('Fechar')}
            onClick={closeJobForm}
          >
            <Icon name="close" />
          </button>
        </div>
        {!form.id && <ModeSwitch mode={form.mode} />}
        <div className="aviso" role="status">
          {notice && <span>{notice}</span>}
        </div>
        <Fields form={form} />
        <p id="msgVaga" className="erro" role="alert">
          {t(error?.text)}
        </p>
        <div className="linha">
          <button className="p">{t('Salvar')}</button>
          {form.mode === 'single' && !form.id && (
            <button id="bSalvarGerar" value="resume">
              {t('Salvar e gerar currículo')}
            </button>
          )}
          <button type="button" onClick={closeJobForm}>
            {t('Cancelar')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
