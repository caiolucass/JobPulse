import { useEffect, useRef, useState } from 'react';
import { guarded } from '../../application/feedback.js';
import { t } from '../../application/i18n.js';
import { changeStage } from '../../application/jobs.js';
import { getSelectedJob } from '../../application/navigation.js';
import { setState, useStore } from '../../application/store.js';
import { STAGES } from '../../domain/jobs.js';
import { CompanyLogo } from '../components/CompanyLogo.jsx';
import { FavoriteButton } from '../components/FavoriteButton.jsx';
import { JobSiteLink } from '../components/JobSiteLink.jsx';
import { Icon } from '../components/Icon.jsx';
import { CurrentMarker, Entrance } from '../components/motion.jsx';
import { formatDate, joinParts } from '../formatting.js';
import { AnalysisTab } from './jobTabs/AnalysisTab.jsx';
import { ApplicationTab } from './jobTabs/ApplicationTab.jsx';
import { JobTab } from './jobTabs/JobTab.jsx';
import { ResumeTab } from './jobTabs/ResumeTab.jsx';

const TABS = [
  { id: 'analysis', label: 'Análise', Content: AnalysisTab },
  { id: 'resume', label: 'Currículo', Content: ResumeTab },
  { id: 'application', label: 'Candidatura', Content: ApplicationTab },
  { id: 'job', label: 'Vaga', Content: JobTab },
];
const tabId = (id) => 't-' + id;

function JobHeader({ job }) {
  const { isWide } = useStore();
  const Title = isWide ? 'h2' : 'h1'; // no celular a lista some e este vira o título da tela
  return (
    <div className="topo com-logo">
      <CompanyLogo job={job} />
      <div className="topo">
        <Title id="tituloVaga" tabIndex={-1}>
          {job.cargo}
        </Title>
        <p>{joinParts(job.empresa, job.local)}</p>
        <p className="s">
          {[job.fonte, job.publicada && t('publicada em {date}', { date: formatDate(job.publicada) })]
            .filter(Boolean)
            .join(', ')}
        </p>
      </div>
    </div>
  );
}

const FLOW = STAGES.filter(([stage]) => stage !== 'arquivada');

/**
 * Etapa da vaga: stepper de 5 pontos (feito, atual, futura) com trilha.
 * Arquivar é saída, não etapa de progresso: botão próprio abaixo.
 */
function StagePicker({ job }) {
  const index = FLOW.findIndex(([stage]) => stage === job.status);
  const current = STAGES.find(([stage]) => stage === job.status);
  const archived = job.status === 'arquivada';
  const [confirmed, setConfirmed] = useState(null); // { jobId, stage }
  const choose = (stage) =>
    guarded(async () => {
      await changeStage(job, stage);
      setConfirmed({ jobId: job.id, stage });
    })();
  return (
    <div className={'etapas-bloco' + (archived ? ' arquivada' : '')}>
      <div className="etapas-topo">
        <span className="etapas-rotulo">{t('Etapa')}</span>
        {!archived && current && (
          <strong className="etapas-atual" aria-hidden="true">
            {t(current[1])}
          </strong>
        )}
        {confirmed?.jobId === job.id && confirmed.stage === job.status && (
          <span key={job.status} className="etapa-confirmacao" role="status">
            ✓ {t('Etapa: {name}', { name: t(current?.[1] ?? '') })}
          </span>
        )}
      </div>
      {archived && (
        <p className="etapa-arquivada" role="status">
          {t('Esta vaga está arquivada. Toque numa etapa para trazê-la de volta.')}
        </p>
      )}
      <div className="etapas" role="group" aria-label={t('Etapa')}>
        <span className="etapas-trilha" aria-hidden="true">
          <span
            className="etapas-progresso"
            style={{ transform: `scaleX(${index < 0 ? 0 : index / (FLOW.length - 1)})` }}
          />
        </span>
        {FLOW.map(([stage, name], position) => {
          const state = archived || position > index ? 'futura' : position === index ? 'atual' : 'feito';
          return (
            <button
              key={stage}
              type="button"
              className={'etapa-chip ' + state}
              aria-pressed={job.status === stage}
              aria-label={t(name)}
              onClick={() => choose(stage)}
            >
              <span className="etapa-ponto" aria-hidden="true">
                {state === 'feito' ? '✓' : position + 1}
              </span>
              <span className="etapa-nome">{t(name)}</span>
            </button>
          );
        })}
      </div>
      {!archived && (
        <button type="button" className="etapa-arquivar" aria-pressed={false} onClick={() => choose('arquivada')}>
          {t('Arquivar vaga')}
        </button>
      )}
    </div>
  );
}

const JobActions = ({ job }) => (
  <>
    <div className="linha">
      <JobSiteLink job={job} className="btn" />
      <FavoriteButton job={job} />
    </div>
    <StagePicker job={job} />
  </>
);

/** Padrão de abas da WAI-ARIA: setas, Home e End trocam de aba. */
function TabList({ current }) {
  const handleKeyDown = (event) => {
    const index = TABS.findIndex((tab) => tab.id === current);
    const target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const { id } = TABS[(target + TABS.length) % TABS.length];
    setState({ tab: id });
    document.getElementById(tabId(id)).focus();
  };
  return (
    <div role="tablist" aria-label={t('Partes da vaga')} onKeyDown={handleKeyDown}>
      {TABS.map(({ id, label }) => (
        <button
          key={id}
          role="tab"
          id={tabId(id)}
          aria-controls="painel"
          aria-selected={current === id}
          tabIndex={current === id ? 0 : -1}
          onClick={() => setState({ tab: id })}
        >
          {t(label)}
          {current === id && <CurrentMarker group="abas" />}
        </button>
      ))}
    </div>
  );
}

const NoSelection = () => (
  <article id="detalhe" aria-label={t('Detalhes da vaga')}>
    <div className="vazio">
      <h2>{t('Escolha uma vaga')}</h2>
      <p>{t('Aqui aparecem a análise, o currículo e a candidatura.')}</p>
    </div>
  </article>
);

export function JobDetails() {
  const { jobs, tab, selectedJobId } = useStore();
  const job = getSelectedJob();
  const isOpen = !!job;
  const ref = useRef(null);
  useEffect(() => {
    document.body.classList.toggle('aberta', isOpen);
    return () => document.body.classList.remove('aberta');
  }, [isOpen]);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [selectedJobId]);

  if (!job) return jobs.length > 0 && <NoSelection />;
  const { Content } = TABS.find(({ id }) => id === tab);
  return (
    <article id="detalhe" ref={ref} aria-label={t('Detalhes da vaga')}>
      <a className="btn volta" href="#vagas">
        <Icon name="back" />
        {t('Vagas')}
      </a>
      <JobHeader job={job} />
      <JobActions job={job} />
      <TabList current={tab} />
      <div role="tabpanel" id="painel" aria-labelledby={tabId(tab)} key={job.id + tab}>
        <Entrance className="pilha">
          <Content job={job} />
        </Entrance>
      </div>
    </article>
  );
}
