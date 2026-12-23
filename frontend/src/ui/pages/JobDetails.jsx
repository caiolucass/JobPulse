import { useEffect, useRef } from 'react';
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

const JobActions = ({ job }) => (
  <div className="linha">
    <JobSiteLink job={job} className="btn" />
    <FavoriteButton job={job} />
    <span className="etapa">
      <label htmlFor="etapa">{t('Etapa')}</label>
      <select id="etapa" value={job.status} onChange={guarded((event) => changeStage(job, event.target.value))}>
        {STAGES.map(([stage, name]) => (
          <option key={stage} value={stage}>
            {t(name)}
          </option>
        ))}
      </select>
    </span>
  </div>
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
