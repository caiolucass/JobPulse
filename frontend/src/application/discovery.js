// Busca de vagas novas: pelo Indeed, dentro do Claude; no servidor, Gupy, Jobicy, Himalayas e ATS das empresas.
import { jobId, safeLogo } from '../domain/jobs.js';
import { parseIndeedResults } from '../domain/importers.js';
import { requestApi } from '../infrastructure/apiClient.js';
import { describeError } from './errors.js';
import { plural, showError, showMessage, whileBusy } from './feedback.js';
import { t } from './i18n.js';
import { getMatch } from './jobList.js';
import { addJobs, findSameJob, updateJob } from './jobs.js';
import { runtime } from './runtime.js';
import { IS_CLAUDE, getState, setState } from './store.js';

const PLACE = 'discovery';
const MAX_TITLES = 3;
const MAX_LOGOS = 10;
const MAX_DESCRIPTIONS = 20;
/** Falhas que não adianta repetir com outra busca. */
const FATAL = [
  'server_not_connected',
  'needs_reauth',
  'not_granted',
  'approval_required',
  'blocked_by_policy',
  'rate_limited',
];

async function callIndeed(tool, input) {
  runtime.mcp ??= await window.claude.use('mcp');
  if (!runtime.mcp) throw { code: 'server_not_connected' };
  const { content = [], payload } = await runtime.mcp.callTool('Indeed', tool, input);
  const text = content.filter((part) => part.type === 'text').map((part) => part.text);
  return text.join('\n') || String(payload?.result ?? payload ?? '');
}

const searchIndeed = async (title, location) =>
  parseIndeedResults(await callIndeed('search_jobs', { search: title, location, country_code: 'BR' }));

async function readDescription(job) {
  try {
    const details = await callIndeed('get_job_details', { job_id: job.indeedId });
    return details
      .replace(/^[\s\S]*?\*\*Compensation:\*\*.*\n/, '')
      .replace(/^[ \t]+/gm, '')
      .trim();
  } catch {
    return ''; // fica só com o título
  }
}

/** Fora do perfil: pede outra linguagem no título ou não cita nada que a pessoa saiba. */
async function describeIfRelevant(job, canRead) {
  if (getMatch({ ...job, descricao: '' }).foreignLanguage) return null;
  if (canRead) showMessage(PLACE, t('Lendo {title}, {company}…', { title: job.cargo, company: job.empresa }));
  const descricao = canRead ? await readDescription(job) : '';
  return descricao && !getMatch({ ...job, descricao }).common.length ? null : { ...job, descricao };
}

async function discoverOnIndeed() {
  const { profile, jobs } = getState();
  const titles = profile.alvo
    .split(',')
    .map((title) => title.trim())
    .filter(Boolean)
    .slice(0, MAX_TITLES);
  const locations = [profile.cidade.trim(), 'remote'].filter(Boolean);
  const searches = titles.flatMap((title) => locations.map((location) => ({ title, location })));
  const knownIds = new Set(jobs.map((job) => job.id));
  const relevant = [];
  const failures = [];
  let ignored = 0;
  for (const { title, location } of searches) {
    showMessage(
      PLACE,
      t('Buscando {title}, {location}…', { title, location: location === 'remote' ? t('remoto') : location }),
    );
    let found;
    try {
      found = await searchIndeed(title, location);
    } catch (error) {
      failures.push(error);
      if (!FATAL.includes(error?.code)) continue;
      if (!relevant.length) throw error;
      break;
    }
    for (const job of found.filter((item) => !knownIds.has(jobId(item)))) {
      knownIds.add(jobId(job));
      const described = await describeIfRelevant(job, relevant.length < MAX_DESCRIPTIONS);
      if (described) relevant.push(described);
      else ignored++;
    }
  }
  if (failures.length === searches.length) throw failures.at(-1);
  const { text } = await addJobs(relevant);
  const ignoredText = !ignored
    ? ''
    : ' ' +
      (ignored === 1
        ? t('1 fora do seu perfil ficou de lado.')
        : t('{count} fora do seu perfil ficaram de lado.', { count: ignored }));
  return text + ignoredText + partialFailure(failures.length);
}

/** Vagas guardadas antes dos logotipos ganham o delas, poucas por busca. */
async function fillMissingLogos() {
  const missing = getState().jobs.filter((job) => !job.logo && job.empresa && job.fonte === 'Gupy');
  for (const job of missing.slice(0, MAX_LOGOS)) {
    const found = await findSameJob(job);
    if (safeLogo(found?.logo)) await updateJob(job, { logo: found.logo });
  }
}

async function discoverOnServer() {
  showMessage(PLACE, t('Buscando vagas novas…'));
  if (!(await runtime.database.sync())) throw { code: 'offline' };
  const result = await requestApi('jobs/discover', { method: 'POST', body: {}, timeout: 120_000 });
  if (result.searches && result.failedSearches === result.searches) throw { code: 'server_unavailable' };
  await runtime.database.sync();
  await fillMissingLogos();
  const text = result.newJobs
    ? `${plural(result.newJobs, 'vaga nova', 'vagas novas')}.`
    : t('Nenhuma vaga nova desta vez — tudo bem. As vagas que você já tem continuam aqui; tente de novo mais tarde.');
  const hint =
    !result.newJobs && result.outsideProfile
      ? ' ' + t('Confira os cargos e as tecnologias em Currículo: é com eles que a busca filtra.')
      : '';
  // O funil fica recolhido: quem quer o detalhe abre, quem não quer lê só a frase.
  setState({ discoveryDetails: funnelText(result).trim() });
  return text + hint + partialFailure(result.failedSearches);
}

const funnelText = (result) => {
  const parts = [];
  if (result.found) parts.push(plural(result.found, 'encontrada', 'encontradas'));
  if (result.alreadyKnown) parts.push(plural(result.alreadyKnown, 'já estava aqui', 'já estavam aqui'));
  if (result.tooOld) parts.push(plural(result.tooOld, 'antiga ou expirada', 'antigas ou expiradas'));
  if (result.outsideProfile) parts.push(plural(result.outsideProfile, 'fora do seu perfil', 'fora do seu perfil'));
  if (result.removedExpired) parts.push(plural(result.removedExpired, 'expirada removida', 'expiradas removidas'));
  if (result.capped)
    parts.push(
      result.capped === 1
        ? t('1 ficou para a próxima busca, pelo limite de cada fonte')
        : t('{count} ficaram para a próxima busca, pelo limite de cada fonte', { count: result.capped }),
    );
  return parts.length ? ' ' + t('Busca: {parts}.', { parts: parts.join(', ') }) : '';
};

const partialFailure = (count) => (count ? ' ' + t('Uma parte da busca falhou; tente de novo mais tarde.') : '');

const describeDiscoveryError = (error) =>
  IS_CLAUDE && error?.code === 'server_not_connected'
    ? t('O Indeed não está ligado na sua conta Claude. Ligue em Conectores e tente de novo.')
    : describeError(error, t('A busca falhou. Tente de novo em alguns minutos.'));

export const canDiscover = () => IS_CLAUDE || !!getState().account?.user;

export const discoverJobs = () =>
  whileBusy(PLACE, async () => {
    const { profile, loaded } = getState();
    if (!profile || !loaded.perfil) return showError(PLACE, t('Espere seu perfil carregar e tente de novo.'));
    if (!profile.alvo.trim()) return showError(PLACE, t('Preencha os cargos que você busca, em Currículo.'));
    try {
      showMessage(PLACE, await (IS_CLAUDE ? discoverOnIndeed() : discoverOnServer()));
    } catch (error) {
      showError(PLACE, describeDiscoveryError(error));
    }
  });
