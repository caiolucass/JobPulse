import { useMemo, useState } from 'react';
import {
  importResumeFromCareerOps,
  pushProfileToCareerOps,
  sendProfileToCareerOps,
} from '../../application/careerOps.js';
import { editProfile, getProfileField, importResumeFile, saveProfile } from '../../application/profile.js';
import { t } from '../../application/i18n.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';
import { normalizeResumeFormatting } from '../../domain/offline/resumeFormat.js';
import { FilePicker } from '../components/FilePicker.jsx';
import { Markdown } from '../components/Markdown.jsx';
import { ResumeFlow } from '../components/ResumeFlow.jsx';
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

const ResumeEditor = () => {
  const text = getProfileField('cv');
  const formatted = useMemo(() => normalizeResumeFormatting(text), [text]);
  return (
    <div className="cv-editor">
      <Field
        id="cv"
        label={t('Currículo completo')}
        hint={t(
          'Markdown: # título, ## seção, ### emprego e - item. Pode colar texto puro; o app gera o Markdown sem mudar suas palavras.',
        )}
      >
        <textarea className="markdown" rows="22" spellCheck="false" aria-describedby={hintId('cv')} {...bind('cv')} />
      </Field>
      {text.trim() && (
        <div className="cv-previa">
          <p className="rotulo">{t('Prévia formatada')}</p>
          <div className="cv" tabIndex={0} role="region" aria-label={t('Prévia formatada')}>
            <Markdown text={formatted} />
          </div>
        </div>
      )}
    </div>
  );
};

const ResumeView = ({ text }) => (
  <div className="pilha">
    <h2 id="h-cv">{t('Currículo completo')}</h2>
    <div className="cv" tabIndex={0} role="region" aria-labelledby="h-cv">
      <Markdown text={text} />
    </div>
  </div>
);

/** Abre formatado quando já existe um currículo salvo ou importado; vazio, abre para escrever. */
function useResumeText() {
  const { profile, profileDraft } = useStore();
  const [chosen, setChosen] = useState(null);
  const text = getProfileField('cv');
  const isViewing = !!text.trim() && (chosen ?? (profile?.cv ? 'view' : 'edit')) === 'view';
  // A prévia é exatamente o que salvar vai gravar.
  const formatted = useMemo(() => normalizeResumeFormatting(text), [text]);
  const toggle = () => {
    // Abrir para editar já mostra o Markdown gerado no campo, não o texto
    // cru que veio do PDF: é esse texto que a pessoa confere e salva.
    if (isViewing && formatted !== text) editProfile({ cv: formatted });
    setChosen(isViewing ? 'edit' : 'view');
  };
  return { text, formatted, isViewing, toggle, canToggle: !!(text.trim() || profileDraft) };
}

const ResumeText = ({ isViewing, formatted }) => (
  <div className="pilha">{isViewing ? <ResumeView text={formatted} /> : <ResumeEditor />}</div>
);

/** O que a busca e a análise estão usando agora, e de onde veio. */
const Tags = ({ label, value, empty }) => (
  <div className="perfil-grupo">
    <p className="rotulo">{t(label)}</p>
    {value ? (
      <ul className="etiquetas">
        {value.split(',').map((item) => (
          <li key={item.trim()}>{item.trim()}</li>
        ))}
      </ul>
    ) : (
      <p className="s">{t(empty)}</p>
    )}
  </div>
);

function ProfileInEffect() {
  const { profile, profileDraft } = useStore();
  return (
    <section className="perfil-valendo" role="status" aria-label={t('Valendo agora na busca e na análise:')}>
      <p className="rotulo">{t('Valendo agora na busca e na análise:')}</p>
      <div className="perfil-grupos">
        <Tags label="Cargos" value={profile?.alvo?.trim()} empty="nenhum cargo salvo ainda" />
        <Tags label="Tecnologias" value={profile?.tecs?.trim()} empty="nenhuma tecnologia salva ainda" />
        <div className="perfil-grupo">
          <p className="rotulo">{t('Currículo')}</p>
          <p className="perfil-estado">
            {profile?.cv?.trim() ? t('com o currículo salvo abaixo.') : t('sem currículo salvo ainda.')}
          </p>
        </div>
      </div>
      {profileDraft && (
        <p className="perfil-alerta">{t('Suas alterações na tela ainda não valem: salve para valer.')}</p>
      )}
      {!IS_CLAUDE && (
        <p className="perfil-nota">
          {t(
            'Este perfil é a cópia salva na sua conta e acompanha você nos aparelhos. Os arquivos do seu career-ops ficam no seu computador e não atualizam esta cópia sozinhos: a conversa entre os dois acontece no JobPulse instalado no computador, com o kit ligado, ao salvar aqui ou sincronizar em Ajustes.',
          )}
        </p>
      )}
    </section>
  );
}

export function ResumePage() {
  useStore(); // redesenha a cada mudança do rascunho
  const resume = useResumeText();
  const handleSubmit = async (event) => {
    event.preventDefault();
    const saved = await saveProfile();
    if (saved && IS_CLAUDE) pushProfileToCareerOps(saved);
  };
  return (
    <section className="pagina pagina-curriculo" aria-labelledby="h-curriculo">
      <div className="pagina-cabecalho">
        <h1 id="h-curriculo" tabIndex={-1}>
          {t('Seu currículo base')}
        </h1>
        <p className="abre">
          {t(
            'Todo currículo gerado aqui sai só deste texto. O que não estiver nele aparece como lacuna, nunca como experiência.',
          )}
        </p>
      </div>
      <ResumeFlow />
      <ProfileInEffect />
      <form id="fPerfil" className="perfil" onSubmit={handleSubmit}>
        <FilePicker
          id="pdf"
          label={t('Enviar arquivo')}
          hint={t('PDF, .md ou .txt. No LinkedIn, abra seu perfil, toque em Mais e em Salvar como PDF.')}
          action={t('Escolher arquivo')}
          accept=".pdf,.md,.txt"
          onChoose={importResumeFile}
        />
        <ResumeText isViewing={resume.isViewing} formatted={resume.formatted} />
        <Preferences />
        <div className="fixa acoes-curriculo">
          <button className="p">{t('Salvar currículo')}</button>
          {resume.canToggle && (
            <button type="button" id="bVerCv" onClick={resume.toggle}>
              {resume.isViewing ? t('Editar texto') : t('Ver formatado')}
            </button>
          )}
          {IS_CLAUDE && (
            <>
              <button type="button" onClick={importResumeFromCareerOps}>
                {t('Trazer do career-ops')}
              </button>
              <button type="button" onClick={sendProfileToCareerOps}>
                {t('Enviar para o career-ops')}
              </button>
            </>
          )}
          <Message place="profile" id="msgPerfil" className="s" />
        </div>
      </form>
    </section>
  );
}
