import { useEffect, useRef, useState } from 'react';
import { signOut } from '../../application/account.js';
import { discoverJobs } from '../../application/discovery.js';
import { guarded } from '../../application/feedback.js';
import { t } from '../../application/i18n.js';
import { navigate } from '../../application/navigation.js';
import {
  editProfile,
  finishTutorial,
  getProfileField,
  importResumeFile,
  saveProfile,
  saveTutorialProgress,
} from '../../application/profile.js';
import { setState, useStore } from '../../application/store.js';
import { BrandLogo } from './BrandLogo.jsx';
import { FavoriteButton } from './FavoriteButton.jsx';
import { FilePicker } from './FilePicker.jsx';
import { LanguageSelect } from './LanguageSelect.jsx';
import { Field, Message } from './basics.jsx';

/**
 * Tutorial obrigatório guiado por ação (spec 039): cada passo executa a
 * ação de verdade no app (salvar perfil, incluir currículo, buscar vagas,
 * favoritar) e só avança quando ela acontece. A área da ação de cada
 * passo ganha destaque visual (anel pulsante, sem lib de walkthrough:
 * o avanço continua sendo a ação real, nunca um botão "próximo").
 * Progresso fica salvo no
 * perfil; quem já concluiu não passa por aqui. Admin também faz.
 */
const TITLES = ['Conte quem você é', 'Inclua seu currículo', 'Busque vagas de verdade', 'Revise antes de enviar'];
// Rótulo curto do stepper: cabe em 320 px sem quebrar em três linhas.
const SHORT = ['Perfil', 'Currículo', 'Busca', 'Revisar'];

export function Tutorial() {
  const { profile, tutorialReaberto, jobs, busy } = useStore();
  const review = tutorialReaberto;
  const [step, setStep] = useState(() => (review ? 0 : Math.min(3, profile?.tutorialPasso || 0)));
  const [searched, setSearched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const headingRef = useRef(null);
  // Sem o scrollTo, o tutorial abria na altura em que a tela anterior estava.
  useEffect(() => {
    scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const advance = async (next) => {
    if (!review) await saveTutorialProgress(next);
    setStep(next);
  };
  const saveAndAdvance = async (next) => {
    setSaving(true);
    try {
      if (await saveProfile()) await advance(next);
    } finally {
      setSaving(false);
    }
  };
  const finish = async () => {
    await finishTutorial();
    navigate(review ? 'guia' : 'vagas');
    setTimeout(() => document.querySelector('main h1')?.focus({ preventScroll: true }), 50);
  };
  const alvo = getProfileField('alvo');
  const tecs = getProfileField('tecs');
  const cv = getProfileField('cv');
  const searching = !!busy.discovery;
  // Favorito vale pelo estado real da vaga (já favoritada conta; desfavoritar volta a faltar).
  const favorited = jobs.slice(0, 3).some((job) => job.favorita);
  const falta =
    step === 0 && (!alvo.trim() || !tecs.trim())
      ? t('Falta preencher cargos e tecnologias para continuar.')
      : step === 1 && cv.trim().length < 80
        ? t('Falta o currículo completo — ou toque em “Incluo depois”.')
        : step === 2 && !searched
          ? t('Falta fazer a busca para continuar.')
          : step === 3 && jobs.length > 0 && !favorited
            ? t('Falta favoritar uma vaga e confirmar a regra do envio.')
            : step === 3 && !confirmed
              ? t('Falta confirmar a regra do envio para concluir.')
              : '';

  return (
    <div className="tutorial-porta">
      <header className="barra-topo tutorial-topo">
        <p className="marca" aria-label="JobPulse">
          <BrandLogo />
        </p>
        <span className="tutorial-topo-acoes">
          <LanguageSelect />
          {review ? (
            <button
              type="button"
              onClick={() => {
                setState({ tutorialReaberto: false });
                navigate('guia');
              }}
            >
              {t('Voltar ao guia')}
            </button>
          ) : (
            <button type="button" onClick={guarded(signOut)}>
              {t('Sair')}
            </button>
          )}
        </span>
      </header>
      <main className="tutorial-main" id="conteudo" tabIndex={-1}>
        <section className="tutorial-cartao" aria-labelledby="h-tutorial">
          <p className="rotulo">{t(review ? 'Tutorial rápido' : 'Primeiro acesso: tutorial obrigatório')}</p>
          <p className="s" role="status">
            {t('Passo {atual} de {total}', { atual: step + 1, total: TITLES.length })}
            {!review && step > 0 ? ' · ' + t('progresso salvo, você retoma daqui') : ''}
          </p>
          <div
            className="tutorial-barra"
            role="progressbar"
            aria-label={t('Progresso do tutorial')}
            aria-valuemin={1}
            aria-valuemax={TITLES.length}
            aria-valuenow={step + 1}
            aria-valuetext={t('Passo {atual} de {total}', { atual: step + 1, total: TITLES.length })}
            data-passo={step + 1}
          >
            <span aria-hidden="true" />
          </div>
          <ol className="tutorial-progresso" aria-label={t('Progresso do tutorial')}>
            {TITLES.map((title, index) => (
              <li
                key={title}
                className={index < step ? 'feito' : index === step ? 'ativo' : ''}
                aria-current={index === step ? 'step' : undefined}
              >
                <span aria-hidden="true">{index < step ? '✓' : index + 1}</span>
                <span className="tutorial-progresso-nome">{t(SHORT[index])}</span>
              </li>
            ))}
          </ol>
          {!review && step === 0 && (
            <p className="s">
              {t('4 passos curtos, um de cada vez. Pode sair e retomar de onde parou: o progresso fica salvo.')}
            </p>
          )}
          <h1 id="h-tutorial" ref={headingRef} tabIndex={-1} data-editorial={t('passo a passo')}>
            {t(TITLES[step])}
          </h1>

          {step === 0 && (
            <>
              <p>{t('A busca usa isto para separar vagas que combinam com você. Separe por vírgula.')}</p>
              <div className="tutorial-destaque">
                <Field
                  id="tutorialAlvo"
                  label={t('Cargos que você busca')}
                  hint={t('Exemplo: Desenvolvedor Java Sênior, Backend Pleno')}
                >
                  <input
                    id="tutorialAlvo"
                    value={alvo}
                    autoComplete="off"
                    aria-required="true"
                    aria-describedby="d-tutorialAlvo"
                    onChange={(event) => editProfile({ alvo: event.target.value })}
                  />
                </Field>
                <Field
                  id="tutorialTecs"
                  label={t('Suas tecnologias principais')}
                  hint={t('Exemplo: Java, Spring, AWS')}
                >
                  <input
                    id="tutorialTecs"
                    value={tecs}
                    autoComplete="off"
                    aria-required="true"
                    aria-describedby="d-tutorialTecs"
                    onChange={(event) => editProfile({ tecs: event.target.value })}
                  />
                </Field>
              </div>
              <Message place="profile" id="msgTutorialPerfil" />
              <div className="tutorial-acoes tutorial-rodape">
                <button
                  type="button"
                  className="p"
                  disabled={!alvo.trim() || !tecs.trim() || saving}
                  aria-describedby={falta ? 'tutorial-falta' : undefined}
                  aria-busy={saving}
                  onClick={() => saveAndAdvance(1)}
                >
                  {saving ? t('Salvando…') : t('Salvar e continuar')}
                </button>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p>
                {t('Envie o arquivo ou cole o texto. Nada é inventado: o que não estiver nele aparece como lacuna.')}
              </p>
              <div className="tutorial-destaque">
                <FilePicker
                  id="tutorialPdf"
                  label={t('Enviar arquivo')}
                  hint={t('PDF, .md ou .txt. No LinkedIn, abra seu perfil, toque em Mais e em Salvar como PDF.')}
                  action={t('Escolher arquivo')}
                  accept=".pdf,.md,.txt"
                  onChoose={importResumeFile}
                />
                <Field id="tutorialCv" label={t('Currículo completo')}>
                  <textarea
                    id="tutorialCv"
                    className="markdown"
                    rows="10"
                    spellCheck="false"
                    value={cv}
                    onChange={(event) => editProfile({ cv: event.target.value })}
                  />
                </Field>
              </div>
              <Message place="profile" id="msgTutorialCv" />
              {cv.trim().length > 0 && cv.trim().length < 80 && (
                <p className="s" role="status">
                  {t('Cole o currículo inteiro para valer: este texto está curto demais.')}
                </p>
              )}
              {cv.trim().length >= 80 && (
                <p className="tutorial-sucesso" role="status">
                  ✓ {t('Currículo pronto para salvar.')}
                </p>
              )}
              <div className="tutorial-acoes tutorial-rodape">
                <button type="button" onClick={() => setStep(0)}>
                  {t('Voltar')}
                </button>
                <span>
                  <button type="button" onClick={() => advance(2)}>
                    {t('Incluo depois')}
                  </button>
                  <button
                    type="button"
                    className="p"
                    disabled={cv.trim().length < 80 || saving}
                    aria-describedby={falta ? 'tutorial-falta' : undefined}
                    aria-busy={saving}
                    onClick={() => saveAndAdvance(2)}
                  >
                    {saving ? t('Salvando…') : t('Salvar currículo e continuar')}
                  </button>
                </span>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p>
                {t(
                  'Busca real com o seu perfil. Pode demorar e pode não vir vaga nova: o passo vale pela busca feita.',
                )}
              </p>
              <div className={`tutorial-acoes tutorial-acoes-busca${searched ? '' : ' tutorial-destaque'}`}>
                <button
                  type="button"
                  className="p"
                  disabled={searching}
                  aria-busy={searching}
                  onClick={async () => {
                    await discoverJobs();
                    setSearched(true);
                  }}
                >
                  {searching ? t('Buscando…') : t('Buscar vagas agora')}
                </button>
              </div>
              <Message place="discovery" id="msgTutorialBusca" />
              {searched && (
                <p className="tutorial-sucesso" role="status">
                  {jobs.length
                    ? t('Pronto: você tem {count} vagas na lista para revisar no próximo passo.', {
                        count: jobs.length,
                      })
                    : t('Busca feita. Nenhuma vaga na lista agora: você pode buscar de novo depois, em Vagas.')}
                </p>
              )}
              <div className="tutorial-acoes tutorial-rodape">
                <button type="button" onClick={() => setStep(1)}>
                  {t('Voltar')}
                </button>
                <button
                  type="button"
                  className={`p${searched ? ' tutorial-destaque' : ''}`}
                  disabled={!searched}
                  aria-describedby={falta ? 'tutorial-falta' : undefined}
                  onClick={() => advance(3)}
                >
                  {t('Continuar')}
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <p>{t('O JobPulse prepara e para antes do envio. Quem confere e envia no site da vaga é você.')}</p>
              {jobs.length > 0 ? (
                <>
                  <p className="s">{t('Guarde uma vaga nos favoritos para praticar:')}</p>
                  <ul className={`tutorial-vagas${favorited ? '' : ' tutorial-destaque'}`}>
                    {jobs.slice(0, 3).map((job) => (
                      <li key={job.id}>
                        <span>
                          <strong>{job.cargo}</strong>
                          <span className="s">{job.empresa}</span>
                        </span>
                        <FavoriteButton job={job} />
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="tutorial-vazio">
                  {t('Sem vagas na lista agora. Você busca de novo depois, em Vagas — aqui falta só a regra do envio.')}
                </p>
              )}
              <ul className="tutorial-checklist" aria-label={t('O que falta neste passo')}>
                {jobs.length > 0 && (
                  <li className={favorited ? 'feito' : ''}>
                    <span aria-hidden="true">{favorited ? '✓' : '○'}</span>
                    {t('Favoritar uma vaga')}
                    <span className="so-leitor">{favorited ? t(' (pronto)') : t(' (falta)')}</span>
                  </li>
                )}
                <li className={confirmed ? 'feito' : ''}>
                  <span aria-hidden="true">{confirmed ? '✓' : '○'}</span>
                  {t('Confirmar quem envia sou eu')}
                  <span className="so-leitor">{confirmed ? t(' (pronto)') : t(' (falta)')}</span>
                </li>
              </ul>
              <label className={`tutorial-confirma${favorited || jobs.length === 0 ? ' tutorial-destaque' : ''}`}>
                <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
                {t('Entendi: o JobPulse prepara, e quem envia a candidatura sou eu.')}
              </label>
              <div className="tutorial-acoes tutorial-rodape">
                <button type="button" onClick={() => setStep(2)}>
                  {t('Voltar')}
                </button>
                <button
                  type="button"
                  className="p"
                  disabled={!confirmed || (jobs.length > 0 && !favorited)}
                  aria-describedby={falta ? 'tutorial-falta' : undefined}
                  onClick={finish}
                >
                  {t('Concluir e entrar')}
                </button>
              </div>
            </>
          )}
          {falta && (
            <p className="tutorial-falta" id="tutorial-falta">
              {falta}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
