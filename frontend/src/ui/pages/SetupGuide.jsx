import { t } from '../../application/i18n.js';
import { openJobForm } from '../../application/jobs.js';
import { getSetupSteps } from '../../application/onboarding.js';
import { useStore } from '../../application/store.js';
import { Icon } from '../components/Icon.jsx';
import { Progress } from '../components/motion.jsx';
import { ScreenReaderText } from '../components/basics.jsx';

const STEPS = {
  resume: {
    title: 'Inclua seu currículo',
    why: 'É com ele que cada vaga é comparada.',
    href: '#curriculo',
    action: 'Incluir',
  },
  roles: {
    title: 'Diga os cargos que você busca',
    why: 'É com eles que a busca procura. Até 4 cargos valem.',
    href: '#curriculo',
    action: 'Preencher',
  },
  jobs: {
    title: 'Adicione a primeira vaga',
    why: 'Pela busca, por um link ou por um alerta do LinkedIn.',
    action: 'Adicionar',
  },
  assistant: {
    title: 'Textos mais elaborados (opcional)',
    why: 'Você não precisa: o JobPulse já faz tudo, de graça. Só conecte algo se quiser textos mais elaborados.',
    href: '#ajustes',
    action: 'Ver opções',
  },
};

const StepAction = ({ href, action, title, isNext }) => {
  const className = isNext ? 'btn p' : 'btn';
  const content = (
    <>
      {t(action)}
      <ScreenReaderText>: {t(title)}</ScreenReaderText>
    </>
  );
  return href ? (
    <a className={className} href={href}>
      {content}
    </a>
  ) : (
    <button className={className} onClick={() => openJobForm()}>
      {content}
    </button>
  );
};

export function SetupGuide() {
  const { loaded } = useStore();
  const steps = getSetupSteps();
  const required = steps.filter((step) => !step.isOptional);
  const done = required.filter((step) => step.isDone).length;
  // O passo opcional não segura o guia: com o essencial pronto, ele some.
  if (!loaded.perfil || !loaded.vagas || done === required.length) return null;
  const next = required.find((step) => !step.isDone).id;
  return (
    <section className="guia" aria-labelledby="h-guia">
      <div>
        <h2 id="h-guia">{t('Primeiros passos')}</h2>
        <p className="s">{t('{done} de {required} prontos', { done, required: required.length })}</p>
        <Progress fraction={done / required.length} />
      </div>
      <ol>
        {steps.map(({ id, isDone }) => (
          <li key={id} className={isDone ? 'feito' : ''}>
            <span className="marcador">{isDone && <Icon name="check" />}</span>
            <div>
              <strong>{t(STEPS[id].title)}</strong>
              {isDone ? <ScreenReaderText>{t(' (pronto)')}</ScreenReaderText> : <p className="s">{t(STEPS[id].why)}</p>}
            </div>
            {!isDone && <StepAction {...STEPS[id]} isNext={id === next} />}
          </li>
        ))}
      </ol>
    </section>
  );
}
