// Leitura das vagas: o que aparece, em que ordem e o quanto cada uma combina.
import { findTechnologies, matchJob } from '../domain/matching.js';
import { clearMissingJobSelection } from './navigation.js';
import { getState, setState } from './store.js';

/** Filtro que junta as favoritas de todas as etapas, inclusive as arquivadas. */
export const FAVORITES = 'favoritas';

let cache = { key: null };

/** Compatibilidade com o perfil atual. Guarda o resultado: a lista inteira é recalculada a cada tecla da busca. */
export function getMatch(job) {
  const { alvo = '', tecs = '', cv = '', minimo = 3 } = getState().profile || {};
  const key = [alvo, tecs, cv, minimo].join('|');
  if (cache.key !== key) {
    // A tecnologia do cargo buscado conta, igual ao servidor: "Desenvolvedor Java"
    // procura Java mesmo sem currículo ou tecnologias salvas.
    const known = [...findTechnologies(alvo), ...findTechnologies(tecs), ...findTechnologies(cv)];
    cache = { key, results: new Map(), known: [...new Set(known)] };
  }
  const content = job.cargo + '\n' + job.descricao;
  if (!cache.results.has(content)) cache.results.set(content, matchJob(job, cache.known, minimo));
  return cache.results.get(content);
}

export const getScore = (job) => job.analise?.nota;

const byDate = (a, b) => (b.job.publicada || b.job.criada).localeCompare(a.job.publicada || a.job.criada);
const byMatch = (a, b) =>
  (getScore(b.job) ?? -1) - (getScore(a.job) ?? -1) ||
  b.match.isMatch - a.match.isMatch ||
  !!a.match.foreignLanguage - !!b.match.foreignLanguage ||
  b.match.common.length - a.match.common.length ||
  b.job.publicada.localeCompare(a.job.publicada);

/** Sem acento e sem caixa: "senior" acha "Sênior", "acucar" acha "Açúcar". */
const fold = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function getVisibleJobs() {
  // A lista é a primeira a saber que as vagas carregaram: link de vaga
  // inexistente se resolve aqui, fora do render.
  queueMicrotask(clearMissingJobSelection);
  const { jobs, search, stageFilter, order } = getState();
  const query = fold(search.trim());
  const isInStage = (job) => {
    if (stageFilter === FAVORITES) return !!job.favorita;
    return stageFilter ? job.status === stageFilter : job.status !== 'arquivada';
  };
  const matchesQuery = (job) =>
    !query || fold([job.cargo, job.empresa, job.local, job.descricao].join(' ')).includes(query);
  return jobs
    .filter((job) => isInStage(job) && matchesQuery(job))
    .map((job) => ({ job, match: getMatch(job) }))
    .sort(order === 'data' ? byDate : byMatch);
}

export const countMatches = () =>
  getState().jobs.filter((job) => job.status !== 'arquivada' && getMatch(job).isMatch).length;

export const getResumesOf = (jobId) =>
  getState()
    .resumes.filter((resume) => resume.vagaId === jobId)
    .sort((a, b) => b.criado.localeCompare(a.criado));

export const selectFirstJob = () => setState({ selectedJobId: getVisibleJobs()[0]?.job.id ?? null });
