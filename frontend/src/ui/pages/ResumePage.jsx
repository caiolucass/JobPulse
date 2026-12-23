import { useMemo, useState } from 'react';
import { importResumeFromCareerOps } from '../../application/careerOps.js';
import {
  editProfile,
  getProfileField,
  importResumeFile,
  organizeResume,
  saveProfile,
} from '../../application/profile.js';
import { t } from '../../application/i18n.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';
import { formatResume } from '../../domain/offline/resumeFormat.js';
import { FilePicker } from '../components/FilePicker.jsx';
import { Markdown } from '../components/Markdown.jsx';
import { Field, Message, hintId } from '../components/basics.jsx';

const bind = (field) => ({
  id: field,
  value: getProfileField(field),
  onChange: (event) => editProfile({ [field]: event.target.value }),
});

const TextField = ({ name, label, hint, ...props }) => (
  <Field id={name} label={label} hint={hint}>
    <input aria-describedby={hintId(name)} {...props} {...bind(name)} />
  </Field>
);

const Preferences = () => (
  <div className="dois">
    <TextField
      name="alvo"
      label={t('Cargos que você busca')}
      hint={t('Separe por vírgula')}
      placeholder={t('Desenvolvedor Java Sênior, Backend Sênior')}
    />
    <TextField
      name="tecs"
      label={t('Suas tecnologias principais')}
      hint={t('Separe por vírgula')}
      placeholder={t('Java, Spring, AWS')}
    />
    <TextField
      name="cidade"
      label={t('Cidade')}
      hint={t('Vagas remotas entram sempre')}
      autoComplete="address-level2"
    />
    <TextField name="pref" label={t('Preferências')} hint={t('Modelo de trabalho, idioma, setor')} />
    <Field id="minimo" label={t('Avisar a partir de quantas tecnologias em comum')}>
      <input type="number" inputMode="numeric" min="1" max="15" {...bind('minimo')} />
    </Field>
  </div>
);

const ResumeEditor = () => (
  <Field
    id="cv"
    label={t('Currículo completo')}
    hint={t('Título com #, parte com ##, emprego com ### e item com -. Quanto mais resultados com número, melhor.')}
  >
    <textarea rows="22" aria-describedby={hintId('cv')} {...bind('cv')} />
  </Field>
);

const ResumeView = ({ text }) => (
  <div className="pilha">
    <h2 id="h-cv">{t('Currículo completo')}</h2>
    <div className="cv" tabIndex={0} role="region" aria-labelledby="h-cv">
      <Markdown text={text} />
    </div>
  </div>
);

/** Abre formatado quando já existe um currículo salvo ou importado; vazio, abre para escrever. */
function ResumeText() {
  const { profile, profileDraft } = useStore();
  const [chosen, setChosen] = useState(null);
  const text = getProfileField('cv');
  const isViewing = !!text.trim() && (chosen ?? (profile?.cv ? 'view' : 'edit')) === 'view';
  const formatted = useMemo(() => (isViewing ? formatResume(text) : ''), [isViewing, text]);
  const toggle = () => {
    if (isViewing) organizeResume();
    setChosen(isViewing ? 'edit' : 'view');
  };
  return (
    <div className="pilha">
      {isViewing ? <ResumeView text={formatted} /> : <ResumeEditor />}
      {(text.trim() || profileDraft) && (
        <div className="linha">
          <button type="button" id="bVerCv" onClick={toggle}>
            {isViewing ? t('Editar texto') : t('Ver formatado')}
          </button>
        </div>
      )}
    </div>
  );
}

export function ResumePage() {
  useStore(); // redesenha a cada mudança do rascunho
  const handleSubmit = (event) => {
    event.preventDefault();
    saveProfile();
  };
  return (
    <section className="pagina" aria-labelledby="h-curriculo">
      <h1 id="h-curriculo" tabIndex={-1}>
        {t('Seu currículo base')}
      </h1>
      <p className="abre">
        {t(
          'Todo currículo gerado aqui sai só deste texto. O que não estiver nele aparece como lacuna, nunca como experiência.',
        )}
      </p>
      <form id="fPerfil" className="perfil" onSubmit={handleSubmit}>
        <FilePicker
          id="pdf"
          label={t('Enviar arquivo')}
          hint={t('PDF, .md ou .txt. No LinkedIn, abra seu perfil, toque em Mais e em Salvar como PDF.')}
          action={t('Escolher arquivo')}
          accept=".pdf,.md,.txt"
          onChoose={importResumeFile}
        />
        <ResumeText />
        <Preferences />
        <div className="fixa">
          <button className="p">{t('Salvar currículo')}</button>
          {IS_CLAUDE && (
            <button type="button" onClick={importResumeFromCareerOps}>
              {t('Trazer do career-ops')}
            </button>
          )}
          <Message place="profile" id="msgPerfil" className="s" />
        </div>
      </form>
    </section>
  );
}
