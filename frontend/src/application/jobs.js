// Casos de uso de uma vaga: adicionar, editar, mudar de etapa e apagar.
import { normalizeJob } from '../domain/documents.js';
import { parseLinkedinAlert } from '../domain/importers.js';
import { STAGES, jobId } from '../domain/jobs.js';
import { hash, nowIso, safeUrl } from '../domain/text.js';
import { describeError } from './errors.js';
import { confirm, plural, toast } from './feedback.js';
import { getMatch, getResumesOf } from './jobList.js';
import { navigate, openJob } from './navigation.js';
import { documentAt } from './runtime.js';
import { getState, setState } from './store.js';

export const updateJob = (job, change) => documentAt('vagas/' + job.id).update(change);

export async function createAlert(tipo, texto, vagaId) {
  // Um aviso de match por vaga; um de currículo a cada versão.
  const id = hash(tipo + vagaId + (tipo === 'cv' ? nowIso() : ''));
  await documentAt('avisos/' + id).set({ tipo, texto, vagaId, criado: nowIso(), lido: false });
}

/** Grava as que ainda não estão no radar. Devolve { count, lastId, text }. */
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
  return { count: added.length, lastId: added.at(-1)?.id, text: describeAdded(added.length, matches.length) };
}

function describeAdded(count, matches) {
  if (!count) return 'Nenhuma vaga nova: todas já estavam aqui.';
  return plural(count, 'vaga adicionada', 'vagas adicionadas') + (matches ? `, ${matches} com possível match.` : '.');
}

export async function changeStage(job, status) {
  const previous = job.status;
  if (previous === status) return;
  await updateJob(job, { status, ...(status === 'enviada' ? { enviadaEm: nowIso() } : {}) });
  const [, name] = STAGES.find(([key]) => key === status);
  toast(`Movida para ${name}.`, () => updateJob(job, { status: previous }));
}

export async function deleteJob(job) {
  const warning = `${job.cargo}, ${job.empresa}. Os currículos e textos feitos para ela também serão apagados. Não dá para desfazer.`;
  if (!(await confirm('Apagar esta vaga?', warning, 'Apagar'))) return;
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
  toast('Vaga apagada.');
}

/* ---------- formulário ---------- */
export const openJobForm = (job) =>
  setState({
    jobForm: {
      id: job?.id || '',
      mode: 'single',
      alertText: '',
      error: null,
      url: job?.url || '',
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
  const url = safeUrl(form.url.trim());
  const job = {
    cargo: form.cargo.trim(),
    empresa: form.empresa.trim(),
    local: form.local.trim(),
    descricao: form.descricao.trim().slice(0, 20000),
  };
  if (!url) throw invalid('Use um link que comece com https://', 'fUrl');
  if (!job.cargo) throw invalid('Escreva o cargo.', 'fCargo');
  if (!job.empresa) throw invalid('Escreva a empresa.', 'fEmpresa');
  return { url, ...job };
}

async function importAlert(text) {
  const jobs = parseLinkedinAlert(text);
  if (!jobs.length) throw invalid('Não achei links de vagas. Copie o e-mail inteiro, com os links.', 'fTexto');
  const result = await addJobs(jobs);
  closeJobForm();
  toast(result.text + (result.count ? ' Confira cargo e empresa.' : ''));
}

async function saveSingle(form) {
  const { url, ...job } = validate(form);
  if (form.id) {
    await updateJob(form, job);
    closeJobForm();
    toast('Vaga atualizada.');
    return;
  }
  const result = await addJobs([{ url, ...job }]);
  if (!result.count) throw invalid('Essa vaga já está na sua lista.', 'fUrl');
  closeJobForm();
  openJob(result.lastId);
}

export async function submitJobForm() {
  const form = getState().jobForm;
  try {
    await (form.mode === 'alert' ? importAlert(form.alertText) : saveSingle(form));
  } catch (error) {
    changeJobForm({ error: error?.validation ?? { text: describeError(error) } });
  }
}
