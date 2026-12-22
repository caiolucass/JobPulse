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
  ai: { title: 'Escolha uma IA', why: 'Ela dá a nota e escreve os textos.', href: '#ajustes', action: 'Escolher' },
  jobs: {
    title: 'Adicione a primeira vaga',
    why: 'Pela busca, por um link ou por um alerta do LinkedIn.',
    action: 'Adicionar',
  },
};

const StepAction = ({ href, action, title, isNext }) => {
  const className = isNext ? 'btn p' : 'btn';
  const content = (
    <>
      {action}
      <ScreenReaderText>: {title}</ScreenReaderText>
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
  const done = steps.filter((step) => step.isDone).length;
  if (!loaded.perfil || !loaded.vagas || !loaded.ia || done === steps.length) return null;
  const next = steps.find((step) => !step.isDone).id;
  return (
    <section className="guia" aria-labelledby="h-guia">
      <div>
        <h2 id="h-guia">Primeiros passos</h2>
        <p className="s">
          {done} de {steps.length} prontos
        </p>
        <Progress fraction={done / steps.length} />
      </div>
      <ol>
        {steps.map(({ id, isDone }) => (
          <li key={id} className={isDone ? 'feito' : ''}>
            <span className="marcador">{isDone && <Icon name="check" />}</span>
            <div>
              <strong>{STEPS[id].title}</strong>
              {isDone ? <ScreenReaderText> (pronto)</ScreenReaderText> : <p className="s">{STEPS[id].why}</p>}
            </div>
            {!isDone && <StepAction {...STEPS[id]} isNext={id === next} />}
          </li>
        ))}
      </ol>
    </section>
  );
}
