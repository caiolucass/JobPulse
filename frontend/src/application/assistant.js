// O que o app faz por uma vaga, com ou sem IA: analisar, escrever o currículo e preparar a candidatura.
import { normalizeAnalysis, normalizeApplication } from '../domain/documents.js';
import {
  findExternalInstructions,
  guardAnalysis,
  guardApplication,
  isValidAnalysisAnswer,
  isValidApplicationAnswer,
  jobExternalText,
  resumeAlerts,
} from '../domain/guardrails.js';
import { findUnsupportedClaims } from '../domain/matching.js';
import { analyzeOffline, prepareOffline, tailorResume } from '../domain/offline/offlineWriter.js';
import { checkResumeAts } from '../domain/pdf/atsCheck.js';
import { renderResumeLatex } from '../domain/pdf/resumeLatex.js';
import { renderResumePdf } from '../domain/pdf/resumePdf.js';
import { analysisPrompt, applicationPrompt, resumePrompt } from '../domain/prompts.js';
import { hash, nowIso, slug } from '../domain/text.js';
import {
  createAccountAi,
  createBrowserAi,
  createClaudeAi,
  createKitAi,
  createServiceAi,
} from '../infrastructure/aiProviders.js';
import { requestApi, requestApiBinary } from '../infrastructure/apiClient.js';
import { describeError } from './errors.js';
import { saveFile } from './files.js';
import { celebrate, confirm, showError, showMessage, toast } from './feedback.js';
import { t } from './i18n.js';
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
    case 'navegador':
      return createBrowserAi();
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
/** Resposta cortada ou fora do formato conta como falha da IA. */
const accept = (answer, isValid) => {
  if (!isValid) throw { code: 'invalid_json' };
  return answer;
};
const MAX_RESUME = 60_000;
const createAiWriter = (ai) => ({
  async analyze(job, profile) {
    const answer = await ai.json(analysisPrompt(job, profile));
    // Formato estrito primeiro; depois os fatos, com lacuna registrada como lacuna.
    accept(answer, isValidAnalysisAnswer(answer));
    return guardAnalysis(normalizeAnalysis(answer), profile, job);
  },
  async writeResume(job, profile, options) {
    const answer = await ai.text(resumePrompt(job, profile), options);
    return accept(answer, !answer.truncated && answer.text?.trim() && answer.text.length <= MAX_RESUME);
  },
  async prepare(job, profile) {
    const answer = await ai.json(applicationPrompt(job, profile));
    accept(answer, isValidApplicationAnswer(answer));
    return guardApplication(normalizeApplication(answer), profile, job);
  },
});

/** Só a pessoa resolve: até ela mudar algo em Ajustes, não adianta chamar a IA de novo. */
const NEEDS_THE_PERSON = ['ai_no_credit', 'ai_invalid_key', 'ai_unknown_model'];

/** Nenhuma falha da IA impede o resultado: o app escreve a própria versão e guarda o motivo, que a tela conta. */
async function write(task, job, options) {
  const { profile, aiFallback } = getState();
  const ai = NEEDS_THE_PERSON.includes(aiFallback) ? null : getAi();
  if (!ai) return offlineWriter[task](job, profile);
  try {
    const answer = await createAiWriter(ai)[task](job, profile, options);
    setState({ aiFallback: null });
    return answer;
  } catch (error) {
    if (error?.code === 'cancelled') throw error;
    setState({ aiFallback: error?.code || 'ai_unavailable' });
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
    toast(t(DONE[task]));
  } catch (error) {
    if (error?.code !== 'cancelled')
      setEntry('failures', job.id, describeError(error, t('A resposta foi interrompida. Tente de novo.')));
  } finally {
    abortControllers.delete(job.id);
    setEntry('running', job.id, undefined);
    setEntry('partialResumes', job.id, undefined);
  }
}

/* ---------- sem chave: o career-ops trabalha dentro do app ----------
   O método dele (comparar requisito a requisito, reorganizar só fatos,
   lacuna como lacuna) já roda aqui com o currículo da conta. No computador,
   com o programa do JobPulse aberto no computador, os scripts reais dele entram no mesmo botão: a nota do
   prescore na análise e o currículo salvo e conferido lá. No site, o app
   não alcança os arquivos do computador — e nada disso bloqueia o resultado. */
const usingCareerOps = () => {
  const { aiConfig } = getState();
  return aiConfig.source === 'offline' || aiConfig.path === 'careerops';
};
const kitDirect = () => !!runtime.kit?.isDirect;

async function careerOpsScore(job) {
  if (!usingCareerOps() || !kitDirect()) return null;
  try {
    const { url, cargo, empresa, descricao } = job;
    const result = await runtime.kit.call('pontuar_vaga', { url, cargo, empresa, descricao });
    const nota = Number(result?.nota);
    return Number.isFinite(nota) && nota >= 0 && nota <= 5 ? { nota, motivo: String(result.motivo ?? '') } : null;
  } catch {
    return null; // kit fora do ar: a análise do app continua valendo
  }
}

async function saveResumeInCareerOps(job, markdown) {
  if (!usingCareerOps() || !kitDirect()) return;
  try {
    const { arquivo, fatos } = await runtime.kit.call('salvar_curriculo', {
      empresa: job.empresa,
      cargo: job.cargo,
      markdown: withoutCodeFence(markdown),
      formato: 'latex',
    });
    if (fatos === 'reprovado')
      showError(
        'resume',
        t(
          'Currículo pronto aqui e salvo no seu career-ops ({file}), mas a conferência de fatos de lá achou problemas: confira antes de usar.',
          { file: arquivo },
        ),
      );
    else
      showMessage(
        'resume',
        t('Currículo pronto e salvo no seu career-ops ({file}), com os fatos conferidos lá.', { file: arquivo }),
      );
  } catch {
    showMessage(
      'resume',
      t(
        'Currículo pronto aqui. Não consegui salvar no seu career-ops agora; tente “Salvar no career-ops” quando o programa do JobPulse estiver aberto no computador.',
      ),
    );
  }
}

export const analyzeJob = (job) =>
  run(job, 'analysis', async () => {
    const [answer, careerOps] = await Promise.all([write('analyze', job), careerOpsScore(job)]);
    const normalized = normalizeAnalysis({ ...answer, em: nowIso() });
    if (!normalized) throw { code: 'invalid_json' };
    // Ordem escondida na vaga vira alerta também no caminho sem IA.
    const analise = {
      ...normalized,
      ...(careerOps ? { nota: Math.round(careerOps.nota * 10) / 10 } : {}),
      alertas: [
        ...new Set([
          ...findExternalInstructions(jobExternalText(job)),
          ...(careerOps
            ? [`Nota conferida pelo career-ops no seu computador${careerOps.motivo ? `: ${careerOps.motivo}` : '.'}`]
            : []),
          ...normalized.alertas,
        ]),
      ].slice(0, 8),
    };
    celebrate(analise.nota >= GOOD_SCORE ? 'match' : 'noMatch');
    await updateJob(job, { analise, ...(job.status === 'nova' ? { status: 'analisada' } : {}) });
    const hasAlert = getState().alerts.some((alert) => alert.tipo === 'match' && alert.vagaId === job.id);
    if (analise.nota >= GOOD_SCORE && !hasAlert) {
      const score = analise.nota.toFixed(1).replace('.', ',');
      await createAlert('match', `${job.cargo} · ${job.empresa} (nota ${score})`, job.id);
    }
  });

const withoutCodeFence = (text) => text.replace(/^```(?:markdown)?\n?|\n?```\s*$/g, '').trim();

/** Todo currículo passa por aqui: confere os fatos contra o currículo base e avisa que ficou pronto. */
async function storeResume(job, text) {
  const markdown = withoutCodeFence(text);
  const conferir = findUnsupportedClaims(markdown, getState().profile.cv).slice(0, MAX_CLAIMS);
  await documentAt('curriculos/' + hash(job.id + nowIso())).set({
    vagaId: job.id,
    markdown,
    conferir,
    alertas: resumeAlerts(job, markdown),
    criado: nowIso(),
  });
  celebrate('resume');
  if (['nova', 'analisada'].includes(job.status)) await updateJob(job, { status: 'curriculo' });
  await createAlert('cv', `${job.cargo} · ${job.empresa}`, job.id);
}

export const writeResume = (job) =>
  run(job, 'resume', async () => {
    const controller = new AbortController();
    abortControllers.set(job.id, controller);
    const answer = await write('writeResume', job, {
      signal: controller.signal,
      onText: ({ text }) => setEntry('partialResumes', job.id, text),
    });
    await storeResume(job, answer.text);
    await saveResumeInCareerOps(job, answer.text);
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
    const normalized = normalizeApplication({ ...answer, criado: nowIso() });
    if (!normalized.carta) throw { code: 'invalid_json' };
    const application = {
      ...normalized,
      alertas: [...new Set([...findExternalInstructions(jobExternalText(job)), ...normalized.alertas])].slice(0, 8),
    };
    await documentAt('candidaturas/' + job.id).set(application);
  });

export const editApplication = (job, change) => documentAt('candidaturas/' + job.id).update(change);

const resumeAuthor = (markdown) => /^#\s+(.+)/m.exec(markdown)?.[1].replace(/\*/g, '').trim() || '';

const isPdf = (bytes) =>
  bytes?.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;

const fromBase64 = (base64) => Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));

/**
 * O PDF entregue é o compilado do LaTeX: no site, quem compila é o servidor
 * da própria conta; no computador, o kit pelo motor do career-ops. Se a
 * compilação falhar, entrega o PDF padrão e avisa, sem fingir que é LaTeX.
 */
async function compileResumePdf(job, markdown, title, author) {
  const latex = renderResumeLatex(markdown, { title, author });
  if (kitDirect()) {
    const result = await runtime.kit.call('salvar_curriculo', {
      empresa: job.empresa,
      cargo: job.cargo,
      markdown,
      formato: 'latex',
      entregar: true,
    });
    if (result.formatoUsado !== 'latex' || !result.pdfBase64) throw { code: 'latex_failed' };
    return fromBase64(result.pdfBase64);
  }
  if (!getState().account?.user) throw { code: 'latex_failed' };
  return requestApiBinary('resume/pdf', { body: { latex } });
}

/** Trecho sem prova no currículo base exige confirmação explícita antes de baixar. */
async function confirmUnsupported(job) {
  const { conferir = [] } = getResumesOf(job.id)[0] ?? {};
  if (!conferir.length) return true;
  return confirm(
    'Confira antes de baixar',
    t('Não achei no seu currículo base: {claims}. Baixar mesmo assim?', { claims: conferir.join(', ') }),
    'Baixar mesmo assim',
  );
}

export async function downloadResume(job) {
  if (!(await confirmUnsupported(job))) return;
  const { markdown } = getResumesOf(job.id)[0];
  const author = resumeAuthor(markdown);
  const title = author ? 'Currículo de ' + author : 'Currículo';
  const name = `curriculo-${slug([author, job.empresa, job.cargo].join(' ')).slice(0, 80)}.pdf`;
  let bytes;
  let compiled = true;
  try {
    bytes = await compileResumePdf(job, markdown, title, author);
    if (!isPdf(bytes)) throw { code: 'latex_failed' };
  } catch {
    compiled = false;
    bytes = renderResumePdf(markdown, { title, author });
  }
  try {
    const saved = await saveFile(name, bytes, 'application/pdf');
    if (!saved) return;
    const ats = checkResumeAts(markdown);
    const base = compiled
      ? 'PDF em LaTeX baixado, com fonte embutida e texto que o sistema de triagem (ATS) lê na ordem certa.'
      : 'Não consegui compilar o LaTeX agora, então baixei o PDF padrão, com texto que o sistema de triagem (ATS) lê na ordem certa.';
    showMessage(
      'resume',
      ats.aprovado
        ? t(base)
        : `${t(base)} ${t('Atenção para o sistema de triagem (ATS): {problem}', { problem: ats.problemas[0] })}`,
    );
    celebrate('downloaded');
  } catch {
    showError('resume', t('Não consegui baixar aqui. Use Copiar.'));
  }
}

/** O .tex, para quem quiser compilar por conta própria. */
export async function downloadResumeLatex(job) {
  if (!(await confirmUnsupported(job))) return;
  const { markdown } = getResumesOf(job.id)[0];
  const author = resumeAuthor(markdown);
  const title = author ? 'Currículo de ' + author : 'Currículo';
  const name = `curriculo-${slug([author, job.empresa, job.cargo].join(' ')).slice(0, 80)}.tex`;
  try {
    const saved = await saveFile(name, renderResumeLatex(markdown, { title, author }), 'text/x-tex');
    if (!saved) return;
    showMessage('resume', t('Arquivo LaTeX baixado. O botão Baixar PDF já entrega o PDF compilado dele.'));
  } catch {
    showError('resume', t('Não consegui baixar aqui. Use Copiar.'));
  }
}
