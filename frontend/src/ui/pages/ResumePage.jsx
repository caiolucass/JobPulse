import { useMemo, useRef, useState } from 'react';
import {
  importResumeFromCareerOps,
  pushProfileToCareerOps,
  sendProfileToCareerOps,
} from '../../application/careerOps.js';
import {
  editProfile,
  getProfileField,
  importResumeFile,
  markProfileUnsaved,
  saveProfile,
} from '../../application/profile.js';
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

/** Balões de um campo: o gravado continua texto separado por vírgula; cidade é um balão só, com a vírgula dela. */
const dedupeItems = (items) => {
  const seen = new Set();
  return items
    .map((item) => item.trim())
    .filter((item) => item && !seen.has(item.toLowerCase()) && seen.add(item.toLowerCase()));
};
const parseItems = (value, single) => (single ? (value.trim() ? [value.trim()] : []) : dedupeItems(value.split(',')));

function ChipField({ name, label, hint, placeholder, single = false, autoComplete }) {
  const [pending, setPending] = useState('');
  const [announced, setAnnounced] = useState('');
  const inputRef = useRef(null);
  const items = parseItems(getProfileField(name), single);
  const currentItems = () => parseItems(getProfileField(name), single);
  const write = (next) => editProfile({ [name]: next.join(', ') });

  /** Confirma o texto pendente como balão(ões), sem salvar o formulário. */
  const commit = (raw = pending) => {
    const additions = single ? (raw.trim() ? [raw.trim()] : []) : dedupeItems(raw.split(/[,\n]+/));
    setPending('');
    if (!additions.length) return;
    const next = single ? additions : dedupeItems([...currentItems(), ...additions]);
    if (next.join(', ') !== currentItems().join(', ')) {
      write(next);
      setAnnounced(t('{item} incluído.', { item: additions.join(', ') }));
    }
  };
  const remove = (item) => {
    write(currentItems().filter((current) => current !== item));
    setAnnounced(t('{item} removido.', { item }));
    inputRef.current?.focus();
  };
  const handleKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' || (event.key === ',' && !single)) {
      event.preventDefault();
      commit();
    }
    // Backspace com o campo vazio não apaga balão: remover é só pelo × dele.
  };
  const handlePaste = (event) => {
    if (single) return; // "Recife, PE" colado fica inteiro no campo
    const text = event.clipboardData.getData('text/plain');
    if (!/[,\n]/.test(text)) return;
    event.preventDefault();
    commit(pending + text);
  };
  return (
    <Field id={name} label={label} hint={hint}>
      <div className="baloes" onClick={(event) => event.target === event.currentTarget && inputRef.current?.focus()}>
        {!!items.length && (
          <ul>
            {items.map((item) => (
              <li className="balao" key={item.toLowerCase()}>
                <span>{item}</span>
                <button type="button" aria-label={t('Remover {item}', { item })} onClick={() => remove(item)}>
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          id={name}
          ref={inputRef}
          aria-describedby={hintId(name)}
          autoComplete={autoComplete}
          placeholder={items.length ? undefined : placeholder}
          value={pending}
          onChange={(event) => {
            setPending(event.target.value);
            markProfileUnsaved();
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => commit()}
        />
        <span className="so-leitor" role="status">
          {announced}
        </span>
      </div>
    </Field>
  );
}

const CHIP_HINT = 'Digite e aperte Enter para virar balão. Vírgula também separa.';

const Preferences = () => (
  <div className="dois">
    <ChipField
      name="alvo"
      label={t('Cargos que você busca')}
      hint={t('Digite e aperte Enter para virar balão. A busca usa até 4 cargos: os primeiros da lista valem.')}
      placeholder={t('Desenvolvedor Java Sênior')}
    />
    <ChipField name="tecs" label={t('Suas tecnologias principais')} hint={t(CHIP_HINT)} placeholder={t('Java')} />
    <ChipField
      name="cidade"
      label={t('Cidade')}
      hint={t(
        'Digite e aperte Enter para confirmar. A cidade ajuda a preparar textos e a busca do Indeed no Claude; na busca deste site, vagas remotas e presenciais de qualquer lugar entram — confira o local em cada vaga.',
      )}
      autoComplete="address-level2"
      single
    />
    <ChipField
      name="pref"
      label={t('Preferências')}
      hint={t(
        'Digite e aperte Enter para virar balão. Preferências ajudam a preparar textos; elas não escondem vagas da busca.',
      )}
      placeholder={t('Remoto')}
    />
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
          'Cole seu currículo como texto puro; o app organiza sem mudar suas palavras. Se quiser, # é título, ## é seção, ### é emprego e - é item.',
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
const Tags = ({ label, value, empty, single = false }) => {
  const items = parseItems(value || '', single);
  return (
    <div className="perfil-grupo">
      <p className="rotulo">{t(label)}</p>
      {items.length ? (
        <ul className="etiquetas">
          {items.map((item) => (
            <li key={item.toLowerCase()}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="s">{t(empty)}</p>
      )}
    </div>
  );
};

function ProfileInEffect() {
  const { profile, profileDraft } = useStore();
  return (
    <section className="perfil-valendo" role="status" aria-label={t('Valendo agora na busca e na análise:')}>
      <p className="rotulo">{t('Valendo agora na busca e na análise:')}</p>
      <div className="perfil-grupos">
        <Tags label="Cargos" value={profile?.alvo?.trim()} empty="nenhum cargo salvo ainda" />
        <Tags label="Tecnologias" value={profile?.tecs?.trim()} empty="nenhuma tecnologia salva ainda" />
        <Tags label="Cidade" value={profile?.cidade?.trim()} empty="nenhuma cidade salva ainda" single />
        <Tags label="Preferências" value={profile?.pref?.trim()} empty="nenhuma preferência salva ainda" />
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
        <Preferences />
        <ResumeText isViewing={resume.isViewing} formatted={resume.formatted} />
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
          <Message place="profile" id="msgPerfil" />
        </div>
      </form>
    </section>
  );
}
