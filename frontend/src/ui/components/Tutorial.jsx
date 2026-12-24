import { useState } from 'react';
import { t } from '../../application/i18n.js';
import { finishTutorial } from '../../application/profile.js';
import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';

const STEPS = [
  ['Bem-vindo ao JobPulse', 'Aqui você separa vagas que combinam com você e prepara cada candidatura com calma.'],
  [
    '1. Conte quem você é',
    'Em Currículo, inclua seu currículo, cargos, tecnologias, cidade e preferências. Aperte Enter para cada item virar um balão.',
  ],
  [
    '2. Encontre vagas',
    'Em Vagas, toque em Buscar novas ou cole o link de uma vaga. Cada vaga mostra quanto combina com você.',
  ],
  [
    '3. Prepare e revise',
    'Abra uma vaga para ver o que combina, o que falta e gerar um currículo para ela. Nada é inventado.',
  ],
  ['Você envia', 'O JobPulse prepara e para antes do envio. Você confere tudo e clica em enviar no site da vaga.'],
];

/** Primeiro acesso de cada usuário: aparece uma vez por conta, dá para pular e rever no Guia rápido. */
export function Tutorial() {
  const { profile, loaded, tutorialReaberto } = useStore();
  const [step, setStep] = useState(0);
  const open = tutorialReaberto || (!!profile && !!loaded.perfil && !profile.tutorialVisto);
  if (!open) return null;
  const [title, text] = STEPS[step];
  const last = step === STEPS.length - 1;
  const close = () => {
    setStep(0);
    finishTutorial();
  };
  return (
    <Dialog className="tutorial" aria-labelledby="h-tutorial" onClose={close}>
      <p className="rotulo">{t('Tutorial rápido')}</p>
      <h2 id="h-tutorial">{t(title)}</h2>
      <p>{t(text)}</p>
      <div
        className="tutorial-progresso"
        aria-label={t('Passo {atual} de {total}', { atual: step + 1, total: STEPS.length })}
      >
        {STEPS.map((_, index) => (
          <span key={index} className={index <= step ? 'ativo' : ''} />
        ))}
      </div>
      <div className="tutorial-acoes">
        <button type="button" onClick={close}>
          {t('Pular tutorial')}
        </button>
        <span>
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)}>
              {t('Voltar')}
            </button>
          )}
          <button type="button" className="p" autoFocus onClick={() => (last ? close() : setStep(step + 1))}>
            {t(last ? 'Começar' : 'Próximo')}
          </button>
        </span>
      </div>
    </Dialog>
  );
}
