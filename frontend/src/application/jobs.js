// Casos de uso de uma vaga: adicionar, editar, mudar de etapa e apagar.
import { normalizeJob } from '../domain/documents.js';
import {
  findCompanyLogo,
  findLinkedinUrl,
  normalizeLinkedinUrl,
  parseLinkedinAlert,
  parseLinkedinLink,
  parseLinkedinPage,
} from '../domain/importers.js';
import { STAGES, jobId, isReadableLink } from '../domain/jobs.js';
import { hash, nowIso, safeUrl } from '../domain/text.js';
import { readClipboard } from '../infrastructure/clipboard.js';
import { requestApi } from '../infrastructure/apiClient.js';
import { describeError } from './errors.js';
import { celebrate, confirm, plural, toast } from './feedback.js';
import { t } from './i18n.js';
import { getMatch, getResumesOf } from './jobList.js';
import { navigate, openJob } from './navigation.js';
import { loadNotifications, notificationPreferencesOf } from './notifications.js';
import { documentAt } from './runtime.js';
import { getState, setState } from './store.js';

export const updateJob = (job, change) => documentAt('vagas/' + job.id).update(change);

export async function createAlert(tipo, texto, vagaId) {
  if (tipo === 'cv' && getState().account?.user) {
    // Com conta, currículo pronto tem uma fonte só: o servidor, que guarda na
    // central e avisa fora do app. Tipo desligado, nenhum aviso nasce: nem no
    // sino, nem na central. (Antes nasciam dois, um de cada fonte.)
    if (!notificationPreferencesOf(getState().account).resumeReady) return;
    try {
      await requestApi('notifications/resume-ready', { method: 'POST', body: { jobId: vagaId } });
      await loadNotifications();
      return;
    } catch {
      // Sem servidor agora, o aviso do app abaixo é o único que fica.
    }
  }
  // Um aviso de match por vaga; um de currículo a cada versão.
  const id = hash(tipo + vagaId + (tipo === 'cv' ? nowIso() : ''));
  await documentAt('avisos/' + id).set({ tipo, texto, vagaId, criado: nowIso(), lido: false });
}

/** Grava as que ainda não estão no radar. Devolve { count, last, text }. */
export async function addJobs(candidates) {
  const { loaded, jobs } = getState();
  if (!loaded.vagas || !loaded.perfil) throw { code: 'not_loaded' };
  const knownIds = new Set(jobs.map((job) => job.id));
  const added = [];
  for (const candidate of candidates) {
    const job = normalizeJob({ ...candidate, status: 'nova', analise: null, criada: nowIso() });
    const id = job && jobId(job);
    if (!job || knownIds.has(id)) continue;
    knownIds.add(id);
    await documentAt('vagas/' + id).set(job);
    added.push({ ...job, id });
  }
  const matches = added.filter((job) => getMatch(job).isMatch);
  for (const job of matches) await createAlert('match', `${job.cargo} · ${job.empresa}`, job.id);
  return { count: added.length, last: added.at(-1), text: describeAdded(added.length, matches.length) };
}

function describeAdded(count, matches) {
  if (!count) return t('Nenhuma vaga nova: todas já estavam aqui.');
  return (
    plural(count, 'vaga adicionada', 'vagas adicionadas') +
    (matches ? t(', {matches} com possível match.', { matches }) : '.')
  );
}

/** Favorita é uma marca da pessoa: não muda a etapa nem a nota. */
export const toggleFavorite = (job) => updateJob(job, { favorita: !job.favorita });

export async function changeStage(job, status) {
  const previous = job.status;
  if (previous === status) return;
  await updateJob(job, { status, ...(status === 'enviada' ? { enviadaEm: nowIso() } : {}) });
  const [, name] = STAGES.find(([key]) => key === status);
  // Toda etapa tem pop: enviada mantém o avião; as outras, a trilha acendendo.
  celebrate(status === 'enviada' ? 'sent' : 'stage', name);
  toast(t('Movida para {stage}.', { stage: t(name) }), () => updateJob(job, { status: previous }));
}

export async function deleteJob(job) {
  const warning = t(
    '{title}, {company}. Os currículos e textos feitos para ela também serão apagados. Não dá para desfazer.',
    { title: job.cargo, company: job.empresa },
  );
  if (!(await confirm(t('Apagar esta vaga?'), warning, t('Apagar')))) return;
  const { alerts, applications } = getState();
  const paths = [
    ...getResumesOf(job.id).map((resume) => 'curriculos/' + resume.id),
    ...alerts.filter((alert) => alert.vagaId === job.id).map((alert) => 'avisos/' + alert.id),
    ...(applications[job.id] ? ['candidaturas/' + job.id] : []),
    'vagas/' + job.id,
  ];
  for (const path of paths) await documentAt(path).delete();
  setState({ selectedJobId: null });
  navigate('vagas');
  toast(t('Vaga apagada.'));
}

/* ---------- formulário ---------- */
export const openJobForm = (job) =>
  setState({
    jobForm: {
      id: job?.id || '',
      mode: 'single',
      alertText: '',
      notice: '',
      autofilled: {}, // o que o app preencheu pelo link
      showsPageField: false, // o navegador não deixou ler a área de transferência
      error: null,
      url: job?.url || '',
      logo: '',
      cargo: job?.cargo || '',
      empresa: job?.empresa || '',
      local: job?.local || '',
      descricao: job?.descricao || '',
    },
  });
export const changeJobForm = (change) => setState(({ jobForm }) => ({ jobForm: jobForm && { ...jobForm, ...change } }));
export const closeJobForm = () => setState({ jobForm: null });

const invalid = (text, field) => ({ validation: { text, field } });

function validate(form) {
  const url = normalizeLinkedinUrl(form.url) || safeUrl(form.url.trim());
  const job = {
    cargo: form.cargo.trim(),
    empresa: form.empresa.trim(),
    local: form.local.trim(),
    descricao: form.descricao.trim().slice(0, 20000),
  };
  if (!url) throw invalid(t('Use um link que comece com https://'), 'fUrl');
  if (!job.cargo && needsLinkedinPage(form))
    throw invalid(t('Falta trazer a vaga: siga os 3 passos acima.'), 'bPreencher');
  if (!job.cargo) throw invalid(t('Escreva o cargo.'), 'fCargo');
  if (!job.empresa) throw invalid(t('Escreva a empresa.'), 'fEmpresa');
  return { url, ...job, ...(form.logo ? { logo: form.logo } : {}) };
}

const isLinkedinJob = (url) => !!normalizeLinkedinUrl(url) || /^https:\/\/lnkd\.in\//.test(url);

/** O link é do LinkedIn e ainda falta a descrição, que só vem da página copiada pela pessoa. */
export const needsLinkedinPage = (form) => !form.id && !form.descricao && isLinkedinJob(form.url.trim());

/** Preenche o formulário com a página que a pessoa copiou. Devolve false se o texto não for de uma vaga. */
export function fillFromCopiedPage(text, html) {
  const job = parseLinkedinPage(text);
  if (!job.descricao) return false;
  const form = getState().jobForm;
  const known = {
    cargo: job.cargo || form.cargo,
    empresa: job.empresa || form.empresa,
    local: job.local || form.local,
  };
  const url = normalizeLinkedinUrl(form.url) || findLinkedinUrl(html, job.cargo) || form.url;
  const missing = [!url && 'o link', !known.cargo && 'o cargo', !known.empresa && 'a empresa'].filter(Boolean);
  changeJobForm({
    ...job,
    ...known,
    url,
    logo: findCompanyLogo(html, known.empresa) || form.logo,
    mode: 'single',
    notice: missing.length
      ? t('Vaga lida. Falta preencher {missing}.', { missing: missing.map((item) => t(item)).join(t(' e ')) })
      : t('Vaga lida. Confira os campos antes de salvar.'),
    error: null,
  });
  return true;
}

const NOT_A_JOB =
  'O que está copiado não é a página da vaga. Na página do LinkedIn, aperte Ctrl + A, depois Ctrl + C, e volte aqui.';
const CLIPBOARD_BLOCKED = 'O navegador não deixou ler o que você copiou. Cole no campo abaixo com Ctrl + V.';

/** Um clique no lugar de colar. Se o navegador não deixar, aparece o campo para colar. */
export async function fillFromClipboard() {
  changeJobForm({ error: null });
  let copied;
  try {
    copied = await readClipboard();
  } catch {
    return changeJobForm({ showsPageField: true, error: { text: t(CLIPBOARD_BLOCKED), field: 'fPagina' } });
  }
  if (!fillFromCopiedPage(copied.text, copied.html)) changeJobForm({ error: { text: t(NOT_A_JOB) } });
}

const FOUND = 'Achei a mesma vaga na Gupy e preenchi os campos. Confira antes de salvar.';
const ONLY_FROM_LINK = 'Preenchi cargo e empresa pelo link. A descrição vem da página da vaga.';

export const findSameJob = ({ cargo, empresa }) =>
  cargo && getState().account?.user
    ? requestApi('jobs/lookup', { method: 'POST', body: { title: cargo, company: empresa } }).catch(() => null)
    : null;

/** Troca só o que está vazio ou o que o próprio app preencheu antes: o que a pessoa escreveu fica. */
function autofill(values, changes) {
  const form = getState().jobForm;
  const autofilled = {};
  for (const field of ['cargo', 'empresa', 'local', 'descricao', 'logo']) {
    if (!form[field] || form[field] === form.autofilled[field]) autofilled[field] = values[field] ?? '';
  }
  changeJobForm({ ...autofilled, autofilled, ...changes });
}

const TYPING_PAUSE = 400;
const READ = 'Preenchi os campos com os dados do anúncio. Confira antes de salvar.';
const NOT_READ = 'Não consegui ler este anúncio. Preencha os campos abaixo.';
const UNKNOWN_SITE = 'O app ainda não lê vagas deste site. Copie os dados do anúncio para os campos abaixo.';

/** O servidor abre o anúncio; o que ele publica vai para os campos. */
async function fillFromPage(link) {
  await new Promise((resolve) => setTimeout(resolve, TYPING_PAUSE)); // quem digita não dispara uma leitura por letra
  const isCurrent = () => getState().jobForm?.url === link;
  if (!isCurrent()) return;
  if (!isReadableLink(link) || !getState().account?.user) return changeJobForm({ notice: t(UNKNOWN_SITE) });
  changeJobForm({ notice: t('Lendo o anúncio…') });
  const found = await requestApi('jobs/read', { method: 'POST', body: { url: link.trim() } }).catch(() => null);
  if (!isCurrent()) return;
  if (!found) return changeJobForm({ notice: t(NOT_READ) });
  const { title: cargo, company: empresa, location: local, description: descricao, logo } = found;
  autofill({ cargo, empresa, local, descricao, logo }, { notice: t(READ) });
}

/** Link do LinkedIn colado: usa o que o endereço diz e procura a mesma vaga na Gupy. O LinkedIn não é acessado. */
async function fillFromLinkedin(link, parsed) {
  autofill(parsed, { notice: parsed.cargo ? t('Procurando os detalhes da vaga…') : '' });
  const found = await findSameJob(parsed);
  if (getState().jobForm?.url !== link) return; // fechou ou trocou o link enquanto procurava
  if (found?.description) {
    const { title: cargo, company: empresa, location: local, description: descricao, logo } = found;
    autofill({ cargo, empresa, local, descricao, logo }, { notice: t(FOUND) });
    return;
  }
  changeJobForm({ notice: parsed.cargo ? t(ONLY_FROM_LINK) : '' });
}
/** Link colado ou digitado em Adicionar vaga: preenche sozinho o que der. */
export async function fillFromLink(link) {
  changeJobForm({ url: link, notice: '', error: null });
  const linkedin = parseLinkedinLink(link);
  if (linkedin) return fillFromLinkedin(link, linkedin);
  if (new URL(safeUrl(link.trim()) || 'https://x').pathname.length > 1) return fillFromPage(link);
}

async function importAlert(text) {
  const jobs = parseLinkedinAlert(text);
  if (!jobs.length) throw invalid(t('Não achei links de vagas. Copie o e-mail inteiro, com os links.'), 'fTexto');
  const result = await addJobs(jobs);
  closeJobForm();
  toast(result.text + (result.count ? ' ' + t('Confira cargo e empresa.') : ''));
}

async function saveSingle(form) {
  const { url, ...job } = validate(form);
  if (form.id) {
    await updateJob(form, job);
    closeJobForm();
    toast(t('Vaga atualizada.'));
    return;
  }
  const result = await addJobs([{ url, ...job }]);
  if (!result.count) throw invalid(t('Essa vaga já está na sua lista.'), 'fUrl');
  closeJobForm();
  openJob(result.last.id);
  return result.last;
}

const SUBMIT = { single: saveSingle, alert: ({ alertText }) => importAlert(alertText) };

/** Devolve a vaga quando uma nova foi salva. */
export async function submitJobForm() {
  const form = getState().jobForm;
  try {
    return await SUBMIT[form.mode](form);
  } catch (error) {
    changeJobForm({ error: error?.validation ?? { text: describeError(error) } });
  }
}

/** No celular, o LinkedIn compartilha o link da vaga com o app instalado. Nada é salvo sem a pessoa conferir. */
export function receiveSharedJob() {
  const shared = new URLSearchParams(location.search);
  if (!shared.has('text') && !shared.has('url')) return;
  const [link = ''] = `${shared.get('url') ?? ''} ${shared.get('text') ?? ''}`.match(/https:\/\/\S+/) ?? [];
  history.replaceState(null, '', location.pathname + '#vagas');
  openJobForm();
  fillFromLink(normalizeLinkedinUrl(link) || safeUrl(link));
}
