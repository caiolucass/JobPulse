// Partida do app: liga eventos, recursos do Claude, banco e a escuta dos dados.
import {
  normalizeAlert,
  normalizeApplication,
  normalizeJob,
  normalizeProfile,
  normalizeResume,
} from '../domain/documents.js';
import { createCareerOpsKit } from '../infrastructure/careerOpsKit.js';
import { openDatabase } from './account.js';
import { notifyNewAlerts } from './alerts.js';
import { applyPreferences, drawAppIcon } from './appearance.js';
import { refreshKitStatus } from './careerOps.js';
import { markInstalled, refreshInstallation, rememberInstallPrompt } from './installation.js';
import { getScore, selectFirstJob } from './jobList.js';
import { loadNotifications } from './notifications.js';
import { receiveSharedJob } from './jobs.js';
import { hasJustSignedIn, navigate, syncRoute } from './navigation.js';
import { runtime } from './runtime.js';
import { IS_CLAUDE, getState, setEntry, setState, wideScreen } from './store.js';

const LOAD_TIMEOUT = IS_CLAUDE ? 12_000 : 60_000;
const finishLoading = (loadingText) => setState({ loadingText });

/* ---------- eventos da janela ---------- */
function exportJobs(event) {
  const rows = getState().jobs.map((job) => ({
    Cargo: job.cargo,
    Empresa: job.empresa,
    Local: job.local,
    Etapa: job.status,
    Nota: getScore(job) ?? '',
    Link: job.url,
  }));
  event.detail.setRows?.('#lista', rows);
}
function handleResize() {
  setState({ isWide: wideScreen.matches });
  if (wideScreen.matches && !getState().selectedJobId) selectFirstJob();
}
function listenToWindow() {
  addEventListener('hashchange', syncRoute);
  addEventListener('beforeinstallprompt', rememberInstallPrompt);
  addEventListener('appinstalled', markInstalled);
  addEventListener('claude:export', exportJobs);
  wideScreen.addEventListener('change', handleResize);
  // Voltou para o app ou chegou notificação com ele aberto: confere a central.
  addEventListener('focus', loadNotifications);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loadNotifications();
  });
  navigator.serviceWorker?.addEventListener('message', (event) => {
    if (event.data?.type !== 'notification') return;
    loadNotifications();
    // O histórico pode gravar um instante depois do envio: confere de novo.
    setTimeout(loadNotifications, 3000);
  });
}

/** Quando o Claude atualiza a página, o que foi digitado não se perde. */
function preserveInputAcrossUpdates() {
  const hot = window.claude?.hot;
  hot?.snapshot(() => {
    const { stageFilter, tab, search, profileDraft, jobForm } = getState();
    return { stageFilter, tab, search, profileDraft, jobForm };
  });
  hot?.ready?.((saved) => {
    if (saved && 'stageFilter' in saved) setState(saved);
  });
}

/* ---------- recursos de cada ambiente ---------- */
const connect = (name) => window.claude.use(name).catch(() => null);

async function connectClaude() {
  connect('downloads').then((downloads) => Object.assign(runtime, { downloads }));
  connect('sample').then((sample) => {
    runtime.sample = sample;
    setEntry('loaded', 'ia', true);
  });
  const [desktop, mcp] = await Promise.all([connect('desktop'), connect('mcp')]);
  Object.assign(runtime, { desktop, mcp, kit: createCareerOpsKit({ desktop, mcp }) });
  desktop?.app?.dock.setIcon(drawAppIcon()).catch(() => {});
  refreshInstallation();
  refreshKitStatus();
  notifyNewAlerts();
}
function connectBrowser() {
  setEntry('loaded', 'ia', true);
  if (import.meta.env.PROD) navigator.serviceWorker?.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}

/* ---------- dados ---------- */
let hasSelected = false;
/** No computador, abre na vaga que mais combina, depois de saber o perfil. */
function selectOnce() {
  const { loaded, selectedJobId, isWide } = getState();
  if (hasSelected || !loaded.vagas || !loaded.perfil) return;
  hasSelected = true;
  if (!selectedJobId && isWide) selectFirstJob();
}

/** O banco do Claude responde primeiro com o que tem em cache, que pode estar vazio. */
const isReliable = (snapshot, hasData) => !snapshot.metadata?.fromCache || hasData;

function watchCollection(name, normalize, receive, onError) {
  runtime.database.collection(name).onSnapshot((snapshot) => {
    receive(
      snapshot.docs.flatMap((document) => {
        const data = normalize(document.data());
        return data ? [{ ...data, id: document.id }] : [];
      }),
    );
    if (isReliable(snapshot, snapshot.docs.length)) setEntry('loaded', name, true);
    selectOnce();
  }, onError);
}
let postLoginDecided = false;
/** Pós-login: primeiro acesso (sem currículo) cai em Currículo; retorno, em Vagas. */
function decidePostLogin() {
  const { profile, loaded } = getState();
  if (postLoginDecided || !hasJustSignedIn() || !loaded.perfil || !profile) return;
  postLoginDecided = true;
  // Se a pessoa já foi para outra tela, não puxa de volta.
  if (!['', '#vagas'].includes(location.hash)) return;
  navigate(profile.cv?.trim() ? 'vagas' : 'curriculo');
}

function watchProfile(onError) {
  runtime.database.doc('config/perfil').onSnapshot((snapshot) => {
    setState({ profile: normalizeProfile(snapshot.exists ? snapshot.data() : {}) });
    if (isReliable(snapshot, snapshot.exists)) setEntry('loaded', 'perfil', true);
    decidePostLogin();
    selectOnce();
  }, onError);
}
function watchData(timer) {
  const onError = () => {
    clearTimeout(timer);
    finishLoading('Perdi a conexão com seus dados. Recarregue a página.');
  };
  const receiveJobs = (jobs) => {
    clearTimeout(timer);
    setState({ jobs, loadingText: '' });
  };
  const receiveApplications = (items) =>
    setState({ applications: Object.fromEntries(items.map((item) => [item.id, item])) });
  const receiveAlerts = (alerts) => {
    setState({ alerts });
    setTimeout(notifyNewAlerts);
  };
  watchProfile(onError);
  watchCollection('vagas', normalizeJob, receiveJobs, onError);
  watchCollection('curriculos', normalizeResume, (resumes) => setState({ resumes }), onError);
  watchCollection('candidaturas', normalizeApplication, receiveApplications, onError);
  watchCollection('avisos', normalizeAlert, receiveAlerts, onError);
}

export async function startApp() {
  applyPreferences();
  listenToWindow();
  preserveInputAcrossUpdates();
  receiveSharedJob();
  syncRoute();
  refreshInstallation();
  refreshKitStatus();
  if (IS_CLAUDE) connectClaude();
  else connectBrowser();

  const timer = setTimeout(() => {
    if (!getState().loaded.vagas) finishLoading('As vagas não carregaram. Confira a conexão e recarregue a página.');
  }, LOAD_TIMEOUT);
  try {
    runtime.database = await (IS_CLAUDE ? connect('db') : openDatabase());
  } catch {
    clearTimeout(timer);
    setState({ checkingEntry: false });
    return finishLoading('Este navegador bloqueou o armazenamento. Saia do modo anônimo e tente de novo.');
  }
  setState({ checkingEntry: false });
  if (runtime.database) {
    loadNotifications();
    return watchData(timer);
  }
  clearTimeout(timer);
  if (!getState().mustSignIn) finishLoading('Entre na sua conta do Claude para ver e salvar suas vagas.');
}
