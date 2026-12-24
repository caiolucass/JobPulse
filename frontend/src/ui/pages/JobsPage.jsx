import { canDiscover, discoverJobs } from '../../application/discovery.js';
import { t } from '../../application/i18n.js';
import { FAVORITES, countMatches, getScore, getVisibleJobs } from '../../application/jobList.js';
import { openJobForm } from '../../application/jobs.js';
import { setState, useStore } from '../../application/store.js';
import { STAGES } from '../../domain/jobs.js';
import { CompanyLogo } from '../components/CompanyLogo.jsx';
import { FavoriteButton } from '../components/FavoriteButton.jsx';
import { JobSiteLink } from '../components/JobSiteLink.jsx';
import { Icon } from '../components/Icon.jsx';
import { ListItem, Ring } from '../components/motion.jsx';
import { Radar } from '../components/Radar.jsx';
import { Message } from '../components/basics.jsx';
import { formatAge, formatGreeting, formatScore, joinParts } from '../formatting.js';
import { JobDetails } from './JobDetails.jsx';
import { SetupGuide } from './SetupGuide.jsx';

const GOOD_SCORE = 4;
const MAX_SCORE = 5;

function JobCard({ job, match, isCurrent, index }) {
  const score = getScore(job);
  const hasScore = score != null;
  const stands = hasScore ? score >= GOOD_SCORE : match.isMatch;
  const fraction = hasScore ? score / MAX_SCORE : match.common.length / (match.all.length || 1);
  return (
    <ListItem index={index}>
      <a className="cartao" id={'l-' + job.id} href={'#vaga-' + job.id} aria-current={isCurrent || undefined}>
        <CompanyLogo job={job} />
        <span className="tx">
          <strong>{job.cargo}</strong>
          <span>{job.empresa}</span>
          <span className="s">{joinParts(job.local, job.fonte, formatAge(job.publicada))}</span>
        </span>
        <span className={'selo' + (stands ? ' m' : '')}>
          <b className="medidor">
            <Ring fraction={fraction} />
            <span>{hasScore ? formatScore(score) : match.common.length}</span>
          </b>
          <span className="unidade">{hasScore ? t('nota de 5') : t('em comum')}</span>
        </span>
      </a>
      <JobSiteLink job={job} className="externo" />
      <FavoriteButton job={job} className="no-cartao" />
    </ListItem>
  );
}

const NothingFound = ({ hint }) => (
  <li className="vazio">
    <h2>{t('Nenhuma vaga aqui')}</h2>
    <p>{t(hint)}</p>
    <button onClick={() => setState({ stageFilter: '', search: '' })}>{t('Ver todas')}</button>
  </li>
);

const LoadingCards = () => (
  <>
    {[1, 2, 3].map((card) => (
      <li key={card} className="cartao esqueleto" aria-hidden="true">
        <span className="tx">
          <i />
          <i />
        </span>
      </li>
    ))}
  </>
);

function JobList() {
  const { jobs, loaded, busy, selectedJobId, stageFilter } = useStore();
  const isWaiting = !loaded.vagas || !!busy.discovery;
  const visible = getVisibleJobs();
  const hasFavorites = jobs.some((job) => job.favorita);
  const hint =
    stageFilter === FAVORITES && !hasFavorites
      ? 'Toque na estrela de uma vaga para guardar aqui.'
      : 'Mude a etapa ou a busca para ver as outras.';
  return (
    <ul id="lista" className="cartoes">
      {visible.map(({ job, match }, index) => (
        <JobCard key={job.id} index={index} job={job} match={match} isCurrent={selectedJobId === job.id} />
      ))}
      {isWaiting && !jobs.length && <LoadingCards />}
      {!isWaiting && !jobs.length && (
        <li className="vazio">
          <h2>{t('Nenhuma vaga ainda')}</h2>
          <p>{t('Toque em Buscar novas ou adicione uma vaga pelo link. As que combinam com você aparecem aqui.')}</p>
        </li>
      )}
      {!visible.length && jobs.length > 0 && <NothingFound hint={hint} />}
    </ul>
  );
}

function StageFilter() {
  const { jobs, stageFilter } = useStore();
  const count = (stage) => jobs.filter((job) => job.status === stage).length;
  const options = [
    ['', 'Todas', jobs.length - count('arquivada')],
    [FAVORITES, 'Favoritas', jobs.filter((job) => job.favorita).length],
    ...STAGES.map(([stage, , name]) => [stage, name, count(stage)]),
  ];
  return (
    <div id="funil" role="group" aria-label={t('Filtrar vagas')}>
      {options.map(([stage, name, total]) => (
        <button key={stage} aria-pressed={stageFilter === stage} onClick={() => setState({ stageFilter: stage })}>
          {t(name)} <b>{total}</b>
        </button>
      ))}
    </div>
  );
}

function describeMatches(jobs) {
  if (!jobs.length) return t('As vagas que combinam com você aparecem aqui.');
  const total = countMatches();
  if (!total) return t('Nenhuma vaga combina com o seu perfil por enquanto.');
  if (total === 1) return t('1 vaga combina com o seu perfil.');
  return t('{total} vagas combinam com o seu perfil.', { total });
}

function Actions() {
  const { busy } = useStore();
  const showDiscover = canDiscover();
  const isSearching = !!busy.discovery;
  return (
    <div className="acoes">
      {showDiscover && (
        <button className="p" id="bBuscar" disabled={isSearching} onClick={discoverJobs}>
          <Icon name="search" />
          {isSearching ? t('Buscando…') : t('Buscar novas')}
        </button>
      )}
      <button id="bNova" className={showDiscover ? '' : 'p'} onClick={() => openJobForm()}>
        {t('Adicionar')}
      </button>
    </div>
  );
}

function Header() {
  const { account, jobs, busy, discoveryDetails } = useStore();
  return (
    <header className="destaque">
      <div className="pilha">
        <div>
          <p className="saudacao">{formatGreeting(account?.user?.name)}</p>
          <h1 id="h-vagas" tabIndex={-1}>
            {t('Vagas')}
          </h1>
          <p>{describeMatches(jobs)}</p>
        </div>
        <Actions />
        <Message place="discovery" id="msgBusca" />
        {discoveryDetails && (
          <details className="detalhes-busca">
            <summary>{t('Detalhes da busca')}</summary>
            <p className="s">{discoveryDetails}</p>
          </details>
        )}
        {!!jobs.length && (
          <p className="s legenda-cartao">
            {t(
              'No cartão, o número é a nota de 5 quando a vaga já foi analisada, ou quantas tecnologias suas ela pede. Abra a vaga para analisar com calma.',
            )}
          </p>
        )}
      </div>
      <Radar blips={countMatches()} isSearching={!!busy.discovery} />
    </header>
  );
}

function SearchField() {
  const { search } = useStore();
  return (
    <div className="campo-busca">
      <Icon name="search" />
      <label className="so-leitor" htmlFor="busca">
        {t('Buscar cargo, empresa ou tecnologia')}
      </label>
      <input
        id="busca"
        type="search"
        placeholder={t('Cargo, empresa ou tecnologia')}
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
        {loaded.vagas ? (total === 1 ? t('1 vaga') : t('{total} vagas', { total })) : t('Carregando vagas…')}
      </p>
      <label className="ordem" htmlFor="ordem">
        <span className="s">{t('Ordenar')}</span>
        <select id="ordem" value={order} onChange={(event) => setState({ order: event.target.value })}>
          <option value="match">{t('Mais combinam')}</option>
          <option value="data">{t('Mais recentes')}</option>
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
      <Header />
      <div className="lado">
        <SetupGuide />
        {hasJobs && <Filters />}
        <JobList />
      </div>
      <JobDetails />
    </section>
  );
}
