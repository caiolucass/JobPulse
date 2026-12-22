// O que o app faz por uma vaga, com ou sem IA: analisar, escrever o currículo e preparar a candidatura.
import { normalizeAnalysis, normalizeApplication } from '../domain/documents.js';
import { findUnsupportedClaims } from '../domain/matching.js';
import { analyzeOffline, prepareOffline, tailorResume } from '../domain/offline/offlineWriter.js';
import { renderResumePdf } from '../domain/pdf/resumePdf.js';
import { analysisPrompt, applicationPrompt, resumePrompt } from '../domain/prompts.js';
import { hash, nowIso, slug } from '../domain/text.js';
import { createAccountAi, createClaudeAi, createKitAi, createServiceAi } from '../infrastructure/aiProviders.js';
import { requestApi } from '../infrastructure/apiClient.js';
import { describeError } from './errors.js';
import { saveFile } from './files.js';
import { celebrate, showError, showMessage, toast } from './feedback.js';
import { getResumesOf } from './jobList.js';
import { createAlert, updateJob } from './jobs.js';
import { documentAt, runtime } from './runtime.js';
import { getState, setEntry, setState } from './store.js';

const GOOD_SCORE = 4;
const MAX_CLAIMS = 20;
const abortControllers = new Map();

/** A IA escolhida em Ajustes, ou null quando não há nenhuma ou ela não pode ser usada agora. */
export function getAi() {
  const { aiConfig, aiKey, account } = getState();
  switch (aiConfig.source) {
    case 'claude':
      return createClaudeAi(runtime.sample);
    case 'kit':
      return runtime.kit.isDirect ? createKitAi(runtime.kit.call) : null;
    case 'offline':
      return null;
    case 'account':
      return account?.user && account.features?.assistantModel ? createAccountAi(requestApi) : null;
    default:
      if (!aiKey && aiConfig.source !== 'local') return null;
      return createServiceAi({ ...aiConfig, key: aiKey });
  }
}

/* ---------- quem escreve: a IA ou as regras do próprio app ---------- */
const offlineWriter = {
  analyze: (job, profile) => analyzeOffline(job, profile),
  writeResume: (job, profile) => ({ text: tailorResume(job, profile) }),
  prepare: (job, profile) => prepareOffline(job, profile),
};
const createAiWriter = (ai) => ({
  analyze: (job, profile) => ai.json(analysisPrompt(job, profile)),
  writeResume: (job, profile, options) => ai.text(resumePrompt(job, profile), options),
  prepare: (job, profile) => ai.json(applicationPrompt(job, profile)),
});

/** Falhas que não dependem da vaga: sem saldo, sem chave válida, fora do ar. */
const AI_DOWN = [
  'ai_no_credit',
  'ai_invalid_key',
  'ai_unknown_model',
  'ai_unreachable',
  'ai_unavailable',
  'rate_limited',
  'limit_exceeded',
  'server_unavailable',
  'offline',
];

/** Se a IA não puder responder, o app faz a própria versão e conta o motivo. */
async function write(task, job, options) {
  const { profile } = getState();
  const ai = getAi();
  if (!ai) return offlineWriter[task](job, profile);
  try {
    return await createAiWriter(ai)[task](job, profile, options);
  } catch (error) {
    if (!AI_DOWN.includes(error?.code)) throw error;
    setEntry('failures', job.id, `${describeError(error)} Fiz esta versão sem IA.`);
    return offlineWriter[task](job, profile);
  }
}

const DONE = { analysis: 'Análise pronta.', resume: 'Currículo pronto.', application: 'Candidatura preparada.' };

/** Uma tarefa por vaga de cada vez, com a falha mostrada na própria vaga. */
async function run(job, task, action) {
  if (getState().running[job.id]) return;
  setEntry('failures', job.id, undefined);
  setEntry('running', job.id, task);
  try {
    await action();
    toast(DONE[task]);
  } catch (error) {
    if (error?.code !== 'cancelled')
      setEntry('failures', job.id, describeError(error, 'A resposta foi interrompida. Tente de novo.'));
  } finally {
    abortControllers.delete(job.id);
    setEntry('running', job.id, undefined);
    setEntry('partialResumes', job.id, undefined);
  }
}

export const analyzeJob = (job) =>
  run(job, 'analysis', async () => {
    const answer = await write('analyze', job);
    const analise = normalizeAnalysis({ ...answer, em: nowIso() });
    if (!analise) throw { code: 'invalid_json' };
    celebrate(analise.nota >= GOOD_SCORE ? 'match' : 'noMatch');
    await updateJob(job, { analise, ...(job.status === 'nova' ? { status: 'analisada' } : {}) });
    const hasAlert = getState().alerts.some((alert) => alert.tipo === 'match' && alert.vagaId === job.id);
    if (analise.nota >= GOOD_SCORE && !hasAlert) {
      const score = analise.nota.toFixed(1).replace('.', ',');
      await createAlert('match', `${job.cargo} · ${job.empresa} (nota ${score})`, job.id);
    }
  });

const withoutCodeFence = (text) => text.replace(/^```(?:markdown)?\n?|\n?```\s*$/g, '').trim();

export const writeResume = (job) =>
  run(job, 'resume', async () => {
    const { profile } = getState();
    const controller = new AbortController();
    abortControllers.set(job.id, controller);
    const answer = await write('writeResume', job, {
      signal: controller.signal,
      onText: ({ text }) => setEntry('partialResumes', job.id, text),
    });
    if (answer.truncated) throw { code: 'invalid_json' };
    const markdown = withoutCodeFence(answer.text);
    const conferir = findUnsupportedClaims(markdown, profile.cv).slice(0, MAX_CLAIMS);
    await documentAt('curriculos/' + hash(job.id + nowIso())).set({
      vagaId: job.id,
      markdown,
      conferir,
      criado: nowIso(),
    });
    celebrate('resume');
    if (['nova', 'analisada'].includes(job.status)) await updateJob(job, { status: 'curriculo' });
    await createAlert('cv', `${job.cargo} · ${job.empresa}`, job.id);
  });

/** Vaga recém-salva: abre na aba do currículo e já começa a escrever, se houver currículo base. */
export function openResumeOf(job) {
  setState({ selectedJobId: job.id, tab: 'resume' });
  if (getState().profile?.cv) return writeResume(job);
}

export const stopWriting = (job) => abortControllers.get(job.id)?.abort();

export const prepareApplication = (job) =>
  run(job, 'application', async () => {
    const answer = await write('prepare', job);
    const application = normalizeApplication({ ...answer, criado: nowIso() });
    if (!application.carta) throw { code: 'invalid_json' };
    await documentAt('candidaturas/' + job.id).set(application);
  });

export const editApplication = (job, change) => documentAt('candidaturas/' + job.id).update(change);

export async function downloadResume(job) {
  const { markdown } = getResumesOf(job.id)[0];
  const author = /^#\s+(.+)/m.exec(markdown)?.[1].replace(/\*/g, '').trim() || '';
  const title = author ? 'Currículo de ' + author : 'Currículo';
  const name = `curriculo-${slug([author, job.empresa, job.cargo].join(' ')).slice(0, 80)}.pdf`;
  try {
    const saved = await saveFile(name, renderResumePdf(markdown, { title, author }), 'application/pdf');
    if (!saved) return;
    showMessage('resume', 'PDF baixado.');
    celebrate('downloaded');
  } catch {
    showError('resume', 'Não consegui baixar aqui. Use Copiar.');
  }
}
