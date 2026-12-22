import { useEffect } from 'react';
import { changeJobForm, closeJobForm, submitJobForm } from '../../application/jobs.js';
import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';
import { Field, hintId } from './basics.jsx';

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
  <div role="group" aria-label="Como adicionar" className="segmento">
    {MODES.map(([value, label]) => (
      <button
        key={value}
        type="button"
        aria-pressed={mode === value}
        onClick={() => changeJobForm({ mode: value, error: null })}
      >
        {label}
      </button>
    ))}
  </div>
);

const SingleJobFields = ({ form }) => (
  <>
    <Field id="fUrl" label="Link da vaga (obrigatório)">
      <input
        type="url"
        placeholder="https://"
        autoComplete="off"
        required
        readOnly={!!form.id}
        {...bind(form, 'url', 'fUrl')}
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

const AlertField = ({ form }) => (
  <Field
    id="fTexto"
    label="Texto do alerta"
    hint="Abra o e-mail de alerta de vagas, selecione tudo, copie e cole aqui."
  >
    <textarea rows="10" aria-describedby={hintId('fTexto')} {...bind(form, 'alertText', 'fTexto')} />
  </Field>
);

export function JobFormDialog() {
  const { jobForm: form } = useStore();
  const error = form?.error;
  useEffect(() => {
    if (error?.field) document.getElementById(error.field)?.focus();
  }, [error]);
  if (!form) return null;
  const handleSubmit = (event) => {
    event.preventDefault();
    submitJobForm();
  };
  return (
    <Dialog id="dlg" aria-labelledby="dlgT" focusOn={form.id ? 'fDesc' : 'fUrl'} onClose={closeJobForm}>
      <form id="fVaga" className="pilha" noValidate onSubmit={handleSubmit}>
        <div className="cab">
          <h2 id="dlgT">{form.id ? 'Editar vaga' : 'Adicionar vaga'}</h2>
          <button type="button" className="icone" aria-label="Fechar" onClick={closeJobForm}>
            <Icon name="close" />
          </button>
        </div>
        {!form.id && <ModeSwitch mode={form.mode} />}
        {form.mode === 'single' ? <SingleJobFields form={form} /> : <AlertField form={form} />}
        <p id="msgVaga" className="erro" role="alert">
          {error?.text}
        </p>
        <div className="linha">
          <button className="p">Salvar</button>
          <button type="button" onClick={closeJobForm}>
            Cancelar
          </button>
        </div>
      </form>
    </Dialog>
  );
}
