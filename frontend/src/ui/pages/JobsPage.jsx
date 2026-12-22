import { canDiscover, discoverJobs } from '../../application/discovery.js';
import { plural } from '../../application/feedback.js';
import { getScore, getVisibleJobs } from '../../application/jobList.js';
import { openJobForm } from '../../application/jobs.js';
import { IS_CLAUDE, setState, useStore } from '../../application/store.js';
import { STAGES } from '../../domain/jobs.js';
import { Icon } from '../components/Icon.jsx';
import { Message } from '../components/basics.jsx';
import { formatDate, formatScore, joinParts } from '../formatting.js';
import { JobDetails } from './JobDetails.jsx';

const GOOD_SCORE = 4;

function JobCard({ job, match, isCurrent }) {
  const score = getScore(job);
  const hasScore = score != null;
  const stands = hasScore ? score >= GOOD_SCORE : match.isMatch;
  return (
    <li>
      <a className="cartao" id={'l-' + job.id} href={'#vaga-' + job.id} aria-current={isCurrent || undefined}>
        <span className="tx">
          <strong>{job.cargo}</strong>
          <span>{job.empresa}</span>
          <span className="s">{joinParts(job.local, job.fonte, formatDate(job.publicada))}</span>
        </span>
        <span className={'selo' + (stands ? ' m' : '')}>
          <b>{hasScore ? formatScore(score) : match.common.length}</b>
          <span>{hasScore ? 'nota de 5' : 'em comum'}</span>
        </span>
      </a>
    </li>
  );
}

const NothingFound = () => (
  <li className="vazio">
    <h2>Nenhuma vaga aqui</h2>
    <p>Mude a etapa ou a busca para ver as outras.</p>
    <button onClick={() => setState({ stageFilter: '', search: '' })}>Ver todas</button>
  </li>
);

function emptyRadarText(account) {
  if (IS_CLAUDE) return 'Busque vagas novas, adicione uma pelo link ou cole um alerta do LinkedIn.';
  if (account?.user) return 'Preencha os cargos em Currículo e toque em Buscar novas, ou adicione uma pelo link.';
  return 'Adicione uma vaga pelo link, cole um alerta do LinkedIn ou importe uma cópia em Ajustes.';
}
const EmptyRadar = ({ account }) => (
  <li className="vazio">
    <h2>Seu radar está vazio</h2>
    <p>{emptyRadarText(account)}</p>
    <button className="p" onClick={() => openJobForm()}>
      Adicionar vaga
    </button>
  </li>
);

function JobList() {
  const { jobs, loaded, selectedJobId, account } = useStore();
  const visible = getVisibleJobs();
  const empty = jobs.length ? <NothingFound /> : <EmptyRadar account={account} />;
  return (
    <ul id="lista" className="cartoes">
      {visible.map(({ job, match }) => (
        <JobCard key={job.id} job={job} match={match} isCurrent={selectedJobId === job.id} />
      ))}
      {!visible.length && loaded.vagas && empty}
    </ul>
  );
}

function StageFilter() {
  const { jobs, stageFilter } = useStore();
  const count = (stage) => jobs.filter((job) => job.status === stage).length;
  const options = [
    ['', 'Todas', jobs.length - count('arquivada')],
    ...STAGES.map(([stage, , name]) => [stage, name, count(stage)]),
  ];
  return (
    <div id="funil" role="group" aria-label="Filtrar por etapa">
      {options.map(([stage, name, total]) => (
        <button key={stage} aria-pressed={stageFilter === stage} onClick={() => setState({ stageFilter: stage })}>
          {name} <b>{total}</b>
        </button>
      ))}
    </div>
  );
}

function Toolbar() {
  const { busy } = useStore();
  const showDiscover = canDiscover();
  return (
    <div className="cab">
      <h1 id="h-vagas" tabIndex={-1}>
        Vagas
      </h1>
      <div className="acoes">
        {showDiscover && (
          <button className="p" id="bBuscar" disabled={!!busy.discovery} onClick={discoverJobs}>
            Buscar novas
          </button>
        )}
        <button id="bNova" className={showDiscover ? '' : 'p'} onClick={() => openJobForm()}>
          Adicionar
        </button>
      </div>
    </div>
  );
}

function SearchField() {
  const { search } = useStore();
  return (
    <div className="campo-busca">
      <Icon name="search" />
      <label className="so-leitor" htmlFor="busca">
        Buscar cargo, empresa ou tecnologia
      </label>
      <input
        id="busca"
        type="search"
        placeholder="Cargo, empresa ou tecnologia"
        autoComplete="off"
        value={search}
        onChange={(event) => setState({ search: event.target.value })}
      />
    </div>
  );
}

function OrderField() {
  const { order, loaded } = useStore();
  const total = getVisibleJobs().length;
  return (
    <div className="linha entre">
      <p className="s" role="status">
        {loaded.vagas && total ? plural(total, 'vaga', 'vagas') : ''}
      </p>
      <label className="ordem" htmlFor="ordem">
        <span className="s">Ordenar</span>
        <select id="ordem" value={order} onChange={(event) => setState({ order: event.target.value })}>
          <option value="match">Mais combinam</option>
          <option value="data">Mais recentes</option>
        </select>
      </label>
    </div>
  );
}

const Filters = () => (
  <>
    <SearchField />
    <StageFilter />
    <OrderField />
  </>
);

export function JobsPage() {
  const hasJobs = useStore().jobs.length > 0;
  return (
    <section id="v-vagas" className={hasJobs ? '' : 'sem-vagas'} aria-labelledby="h-vagas">
      <div className="lado">
        <Toolbar />
        <Message place="discovery" id="msgBusca" />
        {hasJobs && <Filters />}
        <JobList />
      </div>
      <JobDetails />
    </section>
  );
}
