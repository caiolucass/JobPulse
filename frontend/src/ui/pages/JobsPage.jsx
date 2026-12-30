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
import { PulseArt } from '../components/Editorial.jsx';
import { ListItem, Ring } from '../components/motion.jsx';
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
  const stageName = STAGES.find(([stage]) => stage === job.status)?.[1] ?? '';
  return (
    <ListItem index={index}>
      <a className="cartao" id={'l-' + job.id} href={'#vaga-' + job.id} aria-current={isCurrent || undefined}>
        <CompanyLogo job={job} />
        <span className="tx">
          <strong>{job.cargo}</strong>
          <span>{job.empresa}</span>
          <span className="s">{joinParts(job.local, job.fonte, formatAge(job.publicada))}</span>
          <span className="so-leitor">{t('Etapa: {name}', { name: t(stageName) })}</span>
        </span>
        {/* Anel é nota, sempre. Sem nota, chip quadrado: forma e rótulo
            distinguem as duas métricas, sem precisar de legenda. */}
        <span className={'selo ' + (hasScore ? 'com-nota' : 'sem-nota') + (stands ? ' m' : '')}>
          {hasScore ? (
            <b className="medidor">
              <Ring fraction={score / MAX_SCORE} />
              <span>{formatScore(score)}</span>
            </b>
          ) : (
            <b className="medidor chip">{match.common.length}</b>
          )}
          <span className="unidade">{hasScore ? t('nota de 5') : t('em comum')}</span>
        </span>
      </a>
      <JobSiteLink job={job} className="externo" />
      <span className="etapa-cartao" aria-hidden="true">
        {t(stageName)}
      </span>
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
  // Etapa vazia some da tela: contador zero só ocupa espaço e desanima.
  // Ficam a principal (Todas), a selecionada e Favoritas sempre
  // (spec 037/042: a estrela amarela é o caminho para guardar vaga,
  // mesmo antes da primeira favoritada — sem contador 0).
  const visible = options.filter(
    ([stage, , total]) => total > 0 || stage === '' || stage === FAVORITES || stage === stageFilter,
  );
  const biggest = Math.max(1, jobs.length);
  const kind = (stage) =>
    stage === FAVORITES
      ? 'vista favoritas-filtro'
      : stage === ''
        ? 'vista'
        : stage === 'arquivada'
          ? 'arquivada'
          : 'etapa';
  return (
    <div id="funil" role="group" aria-label={t('Filtrar vagas')}>
      {visible.map(([stage, name, total]) => (
        <button
          key={stage}
          className={kind(stage)}
          aria-pressed={stageFilter === stage}
          onClick={() => setState({ stageFilter: stage })}
        >
          {kind(stage) === 'etapa' && (
            <span className="funil-barra" aria-hidden="true" style={{ '--parte': total / biggest }} />
          )}
          <span className="funil-nome">{t(name)}</span>
          {total > 0 && <b>{total}</b>}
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
  const { account, jobs, discoveryDetails } = useStore();
  const matches = countMatches();
  const favorites = jobs.filter((job) => job.favorita).length;
  const total = jobs.filter((job) => job.status !== 'arquivada').length;
  return (
    <header className="destaque">
      <div className="pilha">
        <div>
          <p className="saudacao">{formatGreeting(account?.user?.name)}</p>
          <h1 id="h-vagas" tabIndex={-1} data-editorial={t('para você')}>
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
      </div>
      <div className="destaque-lado">
        <PulseArt blips={Math.min(matches, 6)} className="destaque-arte" />
        <dl className="destaque-numeros">
          <div>
            <dt>{t('Vagas')}</dt>
            <dd>{total}</dd>
          </div>
          <div>
            <dt>{t('Combinam')}</dt>
            <dd>{matches}</dd>
          </div>
          <div>
            <dt>{t('Favoritas')}</dt>
            <dd>{favorites}</dd>
          </div>
        </dl>
      </div>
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
        {loaded.vagas
          ? total === 1
            ? t('1 vaga na lista')
            : t('{total} vagas na lista', { total })
          : t('Carregando vagas…')}
      </p>
      <label className="ordem" htmlFor="ordem">
        <span className="s">{t('Ordenar')}</span>
        <select
          id="ordem"
          aria-label={t('Ordenar')}
          value={order}
          onChange={(event) => setState({ order: event.target.value })}
        >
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
