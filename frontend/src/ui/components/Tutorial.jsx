import { useState } from 'react';
import { t } from '../../application/i18n.js';
import { navigate } from '../../application/navigation.js';
import { finishTutorial } from '../../application/profile.js';
import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';

// Cada passo aponta para a tela de verdade; o último leva ao currículo.
const STEPS = [
  ['Bem-vindo ao JobPulse', 'Aqui você separa vagas que combinam com você e prepara cada candidatura com calma.', null],
  [
    '1. Conte quem você é',
    'Em Currículo, inclua seus cargos, tecnologias, cidade, preferências e o currículo. Aperte Enter para cada item virar um balão.',
    ['curriculo', 'Ir para Currículo'],
  ],
  [
    '2. Encontre vagas',
    'Em Vagas, toque em Buscar novas ou cole o link de uma vaga. Cada vaga mostra as tecnologias em comum com você.',
    ['vagas', 'Ir para Vagas'],
  ],
  [
    '3. Prepare e revise',
    'Abra uma vaga para ver o que combina, o que falta e gerar um currículo para ela. Nada é inventado.',
    ['vagas', 'Ir para Vagas'],
  ],
  [
    'Você envia',
    'O JobPulse prepara e para antes do envio. Você confere tudo e clica em enviar no site da vaga.',
    ['curriculo', 'Incluir meu currículo'],
  ],
];

/** Primeiro acesso de cada usuário: aparece uma vez por conta, dá para pular e rever no Guia rápido. */
export function Tutorial() {
  const { profile, loaded, tutorialReaberto } = useStore();
  const [step, setStep] = useState(0);
  const open = tutorialReaberto || (!!profile && !!loaded.perfil && !profile.tutorialVisto);
  if (!open) return null;
  const [title, text, link] = STEPS[step];
  const last = step === STEPS.length - 1;
  const close = (route) => {
    setStep(0);
    finishTutorial();
    // Revendo pelo Guia, fechar fica no Guia; no primeiro acesso, vai à tela do passo.
    if (route && !tutorialReaberto) navigate(route);
    // Foco de volta ao título da tela, não perdido no corpo da página.
    setTimeout(() => document.querySelector('main h1')?.focus({ preventScroll: true }), 50);
  };
  return (
    <Dialog className="tutorial" aria-labelledby="h-tutorial" focusOn="h-tutorial" onClose={() => close('vagas')}>
      <p className="rotulo">{t('Tutorial rápido')}</p>
      <h2 id="h-tutorial" tabIndex={-1}>
        {t(title)}
      </h2>
      <p>{t(text)}</p>
      {link && !last && (
        <p>
          <a href={'#' + link[0]} onClick={() => close(link[0])}>
            {t(link[1])}
          </a>
        </p>
      )}
      <p className="s" role="status">
        {t('Passo {atual} de {total}', { atual: step + 1, total: STEPS.length })}
      </p>
      <div className="tutorial-progresso" aria-hidden="true">
        {STEPS.map((_, index) => (
          <span key={index} className={index <= step ? 'ativo' : ''} />
        ))}
      </div>
      <div className="tutorial-acoes">
        <button type="button" onClick={() => close('vagas')}>
          {t('Pular tutorial')}
        </button>
        <span>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)}>
              {t('Voltar')}
            </button>
          )}
          <button type="button" className="p" onClick={() => (last ? close('curriculo') : setStep(step + 1))}>
            {t(last ? 'Incluir meu currículo' : 'Próximo')}
          </button>
        </span>
      </div>
    </Dialog>
  );
}
