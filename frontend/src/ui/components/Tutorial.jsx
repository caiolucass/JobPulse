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
 * favoritar) e só avança quando ela acontece. Progresso fica salvo no
 * perfil; quem já concluiu não passa por aqui. Admin também faz.
 */
const TITLES = ['Conte quem você é', 'Inclua seu currículo', 'Busque vagas de verdade', 'Revise antes de enviar'];

export function Tutorial() {
  const { profile, tutorialReaberto, jobs, busy } = useStore();
  const review = tutorialReaberto;
  const [step, setStep] = useState(() => (review ? 0 : Math.min(3, profile?.tutorialPasso || 0)));
  const [searched, setSearched] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const headingRef = useRef(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const advance = async (next) => {
    if (!review) await saveTutorialProgress(next);
    setStep(next);
  };
  const saveAndAdvance = async (next) => {
    if (await saveProfile()) await advance(next);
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
          <ol className="tutorial-progresso" aria-label={t('Progresso do tutorial')}>
            {TITLES.map((title, index) => (
              <li
                key={title}
                className={index < step ? 'feito' : index === step ? 'ativo' : ''}
                aria-current={index === step ? 'step' : undefined}
              >
                <span aria-hidden="true">{index < step ? '✓' : index + 1}</span>
                <span className="tutorial-progresso-nome">{t(title)}</span>
              </li>
            ))}
          </ol>
          <h1 id="h-tutorial" ref={headingRef} tabIndex={-1}>
            {t(TITLES[step])}
          </h1>

          {step === 0 && (
            <>
              <p>
                {t(
                  'Preencha de verdade: é isto que a busca usa para separar vagas que combinam com você. Separe por vírgula.',
                )}
              </p>
              <Field id="tutorialAlvo" label={t('Cargos que você busca')}>
                <input
                  id="tutorialAlvo"
                  value={alvo}
                  placeholder={t('Desenvolvedor Java Sênior')}
                  onChange={(event) => editProfile({ alvo: event.target.value })}
                />
              </Field>
              <Field id="tutorialTecs" label={t('Suas tecnologias principais')}>
                <input
                  id="tutorialTecs"
                  value={tecs}
                  placeholder={t('Java, Spring, AWS')}
                  onChange={(event) => editProfile({ tecs: event.target.value })}
                />
              </Field>
              <Message place="profile" id="msgTutorialPerfil" />
              <div className="tutorial-acoes">
                <button
                  type="button"
                  className="p"
                  disabled={!alvo.trim() || !tecs.trim()}
                  onClick={() => saveAndAdvance(1)}
                >
                  {t('Salvar e continuar')}
                </button>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p>
                {t(
                  'Cole seu currículo ou envie o arquivo. Todo texto gerado depois sai só dele: nada é inventado, lacuna aparece como lacuna.',
                )}
              </p>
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
              <Message place="profile" id="msgTutorialCv" />
              {cv.trim().length > 0 && cv.trim().length < 80 && (
                <p className="s">{t('Cole o currículo inteiro para valer: este texto está curto demais.')}</p>
              )}
              <div className="tutorial-acoes">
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
                    disabled={cv.trim().length < 80}
                    onClick={() => saveAndAdvance(2)}
                  >
                    {t('Salvar currículo e continuar')}
                  </button>
                </span>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p>
                {t(
                  'Agora a busca de verdade, com os cargos e tecnologias que você salvou. Pode demorar um pouco e pode não vir vaga nova: o passo vale pela busca feita.',
                )}
              </p>
              <div className="tutorial-acoes tutorial-acoes-busca">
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
                <p role="status">
                  {jobs.length
                    ? t('Pronto: você tem {count} vagas na lista para revisar no próximo passo.', {
                        count: jobs.length,
                      })
                    : t('Busca feita. Nenhuma vaga na lista agora: você pode buscar de novo depois, em Vagas.')}
                </p>
              )}
              <div className="tutorial-acoes">
                <button type="button" onClick={() => setStep(1)}>
                  {t('Voltar')}
                </button>
                <button type="button" className="p" disabled={!searched} onClick={() => advance(3)}>
                  {t('Continuar')}
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <p>
                {t(
                  'Abra uma vaga, veja o que combina e o que falta, e prepare a candidatura com calma. O JobPulse para antes do envio: quem confere e clica em enviar no site da vaga é você.',
                )}
              </p>
              {jobs.length > 0 ? (
                <>
                  <p className="s">{t('Guarde uma vaga nos favoritos para praticar:')}</p>
                  <ul className="tutorial-vagas">
                    {jobs.slice(0, 3).map((job) => (
                      <li key={job.id}>
                        <span>
                          <strong>{job.cargo}</strong>
                          <span className="s">{job.empresa}</span>
                        </span>
                        <span onClickCapture={() => setFavorited(true)}>
                          <FavoriteButton job={job} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="s">{t('Sem vagas na lista agora, este passo é só a regra do envio abaixo.')}</p>
              )}
              <label className="tutorial-confirma">
                <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
                {t('Entendi: o JobPulse prepara, e quem envia a candidatura sou eu.')}
              </label>
              <div className="tutorial-acoes">
                <button type="button" onClick={() => setStep(2)}>
                  {t('Voltar')}
                </button>
                <button
                  type="button"
                  className="p"
                  disabled={!confirmed || (jobs.length > 0 && !favorited)}
                  onClick={finish}
                >
                  {t('Concluir e entrar')}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
