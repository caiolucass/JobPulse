import { useEffect } from 'react';
import { openResumeOf } from '../../application/assistant.js';
import {
  askForPage,
  changeJobForm,
  closeJobForm,
  fillFromLink,
  pastePage,
  submitJobForm,
} from '../../application/jobs.js';
import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';
import { Field, hintId } from './basics.jsx';

const MODES = [
  ['single', 'Uma vaga'],
  ['page', 'Vaga do LinkedIn'],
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
  <div role="group" aria-label="Como adicionar" className="segmento">
    {MODES.map(([value, label]) => (
      <button
        key={value}
        type="button"
        aria-pressed={mode === value}
        onClick={() => changeJobForm({ mode: value, error: null, notice: '' })}
      >
        {label}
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
    <div className="dois">
      <Field id="fCargo" label="Cargo (obrigatório)">
        <input autoComplete="off" required {...bind(form, 'cargo', 'fCargo')} />
      </Field>
      <Field id="fEmpresa" label="Empresa">
        <input autoComplete="off" {...bind(form, 'empresa', 'fEmpresa')} />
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

const PageFields = ({ form }) => (
  <>
    <ol className="passos">
      <li>No LinkedIn, abra a vaga e toque em Exibir mais na descrição.</li>
      <li>Selecione a página toda (Ctrl + A) e copie (Ctrl + C).</li>
      <li>Cole abaixo. O app lê na hora e preenche cargo, empresa, local e descrição.</li>
      <li>No celular, copie só a descrição e preencha o resto na próxima tela.</li>
    </ol>
    <Field id="fPagina" label="Página da vaga (obrigatório)">
      <textarea
        rows="7"
        {...bind(form, 'pageText', 'fPagina')}
        onPaste={(event) => {
          if (form.pageText) return;
          event.preventDefault();
          pastePage(event.clipboardData.getData('text/plain'), event.clipboardData.getData('text/html'));
        }}
      />
    </Field>
    <Field id="fLink" label="Link da vaga" hint="Só se o app não achar sozinho no que você colou.">
      <input
        type="url"
        placeholder="https://www.linkedin.com/jobs/view/…"
        autoComplete="off"
        aria-describedby={hintId('fLink')}
        {...bind(form, 'url', 'fLink')}
      />
    </Field>
  </>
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

const FIELDS = { single: SingleJobFields, page: PageFields, alert: AlertField };
const FIRST_FIELD = { single: 'fUrl', page: 'fPagina', alert: 'fTexto' };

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
  const Fields = FIELDS[form.mode];
  return (
    <Dialog id="dlg" aria-labelledby="dlgT" focusOn={form.id ? 'fDesc' : FIRST_FIELD[form.mode]} onClose={closeJobForm}>
      <form id="fVaga" className="pilha" noValidate onSubmit={handleSubmit}>
        <div className="cab">
          <h2 id="dlgT">{form.id ? 'Editar vaga' : 'Adicionar vaga'}</h2>
          <button type="button" className="icone" aria-label="Fechar" onClick={closeJobForm}>
            <Icon name="close" />
          </button>
        </div>
        {!form.id && <ModeSwitch mode={form.mode} />}
        <div className="aviso" role="status">
          {form.notice && <span>{form.notice}</span>}
          {form.needsPage && (
            <button type="button" id="bColarPagina" onClick={askForPage}>
              Colar a página da vaga
            </button>
          )}
        </div>
        <Fields form={form} />
        <p id="msgVaga" className="erro" role="alert">
          {error?.text}
        </p>
        <div className="linha">
          <button className="p">{form.mode === 'page' ? 'Ler vaga' : 'Salvar'}</button>
          {form.mode === 'single' && !form.id && (
            <button id="bSalvarGerar" value="resume">
              Salvar e gerar currículo
            </button>
          )}
          <button type="button" onClick={closeJobForm}>
            Cancelar
          </button>
        </div>
      </form>
    </Dialog>
  );
}
