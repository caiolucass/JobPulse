// Integração com o career-ops, pelo kit no computador. Os nomes das ferramentas são o contrato do servidor MCP.
import { jobId } from '../domain/jobs.js';
import { nowIso } from '../domain/text.js';
import { describeError } from './errors.js';
import { plural, showError, showMessage, whileBusy } from './feedback.js';
import { t } from './i18n.js';
import { getResumesOf } from './jobList.js';
import { addJobs } from './jobs.js';
import { editProfile } from './profile.js';
import { runtime } from './runtime.js';
import { IS_CLAUDE, getState, setState } from './store.js';

const NO_ANSWER = 'O career-ops não respondeu.';
const MAX_SENT_JOBS = 200;

/** Resultado técnico da última falha, para achar a causa depois. Sem dados pessoais. */
function recordFailure(tool, error) {
  if (!IS_CLAUDE || !runtime.database) return;
  const report = {
    ferramenta: tool,
    ok: false,
    codigo: String(error?.code || 'erro').slice(0, 60),
    mensagem: String(error?.message || '').slice(0, 300),
    em: nowIso(),
  };
  runtime.database
    .doc('diagnostico/chamada')
    .set(report)
    .catch(() => {});
}

async function callKit(tool, input) {
  try {
    const result = await runtime.kit.call(tool, input);
    if (!result) throw { code: 'kit_failed', message: t('Resposta vazia.') };
    return result;
  } catch (error) {
    recordFailure(tool, error);
    throw error;
  }
}

const NOT_ASKED =
  'Na primeira vez, o Claude pede acesso total ao computador. Este app usa esse acesso só para abrir o kit em Projects\\radar-vagas.';
export async function refreshKitStatus() {
  const permission = await runtime.kit.permission();
  let kitStatus = permission === 'granted' ? t('Pronto neste computador.') : t(NOT_ASKED);
  if (!runtime.kit.isDirect) {
    kitStatus = t('Funciona no JobPulse instalado no computador, com o kit radar-vagas.');
  }
  setState({ kitStatus, kitBlocked: permission === 'denied' });
}
export async function managePermissions() {
  try {
    await runtime.desktop.permissions.manage();
  } catch {
    // a pessoa fechou
  }
  refreshKitStatus();
}

/** Traz as vagas de lá e leva as daqui que faltam. */
async function exchangeJobs() {
  const status = await callKit('status');
  if (!status.instalado) {
    throw {
      code: 'tool_error',
      message: t('O kit respondeu, mas não achou o career-ops em {folder}.', { folder: status.pasta }),
    };
  }
  const { vagas: remoteJobs } = await callKit('listar_pipeline', { limite: 500 });
  const remoteIds = new Set(remoteJobs.map(jobId));
  const toSend = getState()
    .jobs.filter((job) => job.status !== 'arquivada' && !remoteIds.has(job.id))
    .slice(0, MAX_SENT_JOBS)
    .map(({ url, empresa, cargo, local }) => ({ url, empresa, cargo, local }));
  const received = await addJobs(remoteJobs);
  const sent = toSend.length ? (await callKit('adicionar_vagas', { vagas: toSend })).adicionadas : 0;
  const total = remoteIds.size + sent;
  return [
    total === 1
      ? t('Sincronizado com o career-ops {version}: 1 vaga lá.', { version: status.versao })
      : t('Sincronizado com o career-ops {version}: {count} vagas lá.', { version: status.versao, count: total }),
    received.count && received.text,
    sent && plural(sent, 'enviada agora', 'enviadas agora') + '.',
  ]
    .filter(Boolean)
    .join(' ');
}

export const syncCareerOps = () =>
  whileBusy('kit', async () => {
    showMessage('kit', t('Conversando com o career-ops…'));
    try {
      showMessage('kit', await exchangeJobs());
    } catch (error) {
      showError('kit', describeError(error, t(NO_ANSWER)));
    }
    refreshKitStatus();
  });

export const scanPortals = () =>
  whileBusy('kit', async () => {
    showMessage('kit', t('Varrendo os portais. Pode levar alguns minutos…'));
    try {
      const { vagas, incompleta } = await callKit('varrer_portais');
      const { text } = await addJobs(vagas);
      showMessage('kit', text + (incompleta ? ' ' + t('Alguns portais não responderam.') : ''));
    } catch (error) {
      const hint = ' ' + t('Se ela demorou, pode ter terminado: sincronize em alguns minutos.');
      showError('kit', describeError(error, t('A varredura falhou.')) + hint);
    }
  });

export const searchGupy = (termo, modalidade) =>
  whileBusy('gupy', async () => {
    showMessage('gupy', t('Buscando…'));
    try {
      const { vagas } = await callKit('buscar_gupy', { termo, limite: 30, ...(modalidade ? { modalidade } : {}) });
      const empty = t('Nenhuma vaga com esse termo. Tente um título mais curto.');
      showMessage('gupy', vagas.length ? (await addJobs(vagas)).text : empty);
    } catch (error) {
      showError('gupy', describeError(error, t('A Gupy não respondeu.')));
    }
  });

export async function importResumeFromCareerOps() {
  showMessage('profile', t('Lendo cv.md…'));
  try {
    const { markdown } = await callKit('ler_curriculo');
    editProfile({ cv: markdown });
    showMessage('profile', t('Trazido do career-ops. Revise e salve.'));
  } catch (error) {
    showMessage('profile', describeError(error, t(NO_ANSWER)));
  }
}

export async function saveResumeToCareerOps(job) {
  showMessage('resume', t('Salvando no career-ops…'));
  try {
    const { markdown } = getResumesOf(job.id)[0];
    const input = { empresa: job.empresa, cargo: job.cargo, markdown };
    const { arquivo, fatos, detalhe } = await callKit('salvar_curriculo', input);
    if (fatos === 'reprovado')
      showError(
        'resume',
        t('Salvo em {file}, mas a conferência achou problemas: {detail}', { file: arquivo, detail: detalhe }),
      );
    else showMessage('resume', t('Salvo em {file}.', { file: arquivo }));
  } catch (error) {
    showError('resume', describeError(error, t(NO_ANSWER)));
  }
}
